"""Fabrique coureur/vie-….gz : les bêtes du décor.   python atelier/vie_betes.py [vache …]   (quelques secondes chacune)

Une espèce = une fonction plus bas : ses os, ses volumes (vie_sculpture.py), ses couleurs (ROBES), ses postures et ses allures (vie_gestes.py). Pour en regarder une : python outils/vie_photo.py vache."""
import sys, time
from pathlib import Path
import numpy as np
import emballage
from adversaires import serrer
from vie_gestes import PATTE, allure, cote, pied, plier, ranger, tendre
from vie_sculpture import Sculpture, un

SORTIE = Path(__file__).resolve().parent.parent / "coureur"; ESPECES = {}
espece = lambda f: ESPECES.update({f.__name__: f}) or f; sys.modules.setdefault('vie_betes', sys.modules[__name__])


def ecrire(nom, s, robes, postures, allures, **plus):
    """robes : {nom: {pièce: couleur}} ; postures : {nom: posture} ; allures : {nom: (postures, mètres par cycle)}"""
    F = s.fabriquer(plus.pop("doux", None)); Q = emballage.Paquet(); pas = max(np.abs(f[0]).max() for f in F.values()) / 32000; formes = {}
    for k, (P, N, O, W, C, I) in F.items():
        d = np.c_[np.round(P / pas), np.round(W * 16384)].astype("i2"), np.c_[np.round(N * 127), np.zeros(len(N))].astype("i1"), np.c_[O, C, np.zeros(len(C))].astype("u1")
        T = np.concatenate(d, 1).astype("i8"); _, a, i = np.unique(T, axis=0, return_index=True, return_inverse=True); i = i.ravel()[I]; h = np.floor((P[a][i].mean(1) - P.min(0)) / (np.ptp(P, 0).max() / 40)).astype("i8"); r = np.zeros(len(i), "i8")
        for b in range(6): r |= sum(((h[:, x] >> b & 1) << 3 * b + x) for x in range(3))
        i = i[np.argsort(r, kind="stable")]; _, p, q = np.unique(i.ravel(), return_index=True, return_inverse=True); o = np.argsort(p); place = np.empty_like(o); place[o] = np.arange(len(o)); i = place[q.ravel()].reshape(-1, 3); a = a[np.unique(np.unique(T, axis=0, return_index=True, return_inverse=True)[2].ravel()[I])[o]]
        formes[k] = {"a": {n: [serrer(Q, v[a], v.shape[1]), v.shape[1]] for n, v in zip(("aP", "aN", "aOs"), d)}, "i": serrer(Q, i.astype("u2").ravel())}
    nombres = lambda L: np.round(np.stack([ranger(s.os, q) for q in L]) * 4096).astype("i2")
    A = {k: {"n": len(L), ("pas" if m > 0 else "hz"): round(abs(m), 4), "q": serrer(Q, (v := nombres(L)), v.shape[1])} for k, (L, m) in allures.items()}   # mètres par cycle ; négatif : des cycles par seconde
    poids = Q.ecrire(SORTIE / f"vie-{nom}.gz", os=[[k, p, list(map(float, q))] for k, (p, q) in s.os.items()], pas=pas, formes=formes, pieces=s.pieces, robes=robes, postures={k: Q.tableau(nombres([q])[0]) for k, q in postures.items()}, allures=A, **plus)
    assert len(robes) * len(s.pieces) <= 48, "trop de couleurs"; inconnues = {p for r in robes.values() for p in r} - set(s.pieces); assert not inconnues, f"pièces inconnues : {inconnues}"
    print(f"{nom:12} {poids / 1024:5.1f} Ko   " + "   ".join(f"{k} {len(f[5])} triangles" for k, f in F.items()) + f"   {len(s.pieces)} pièces")


def quadrupede(corps, bassin, cou1, cou2, tete, machoire, oreille, queue, av, ar):
    """les os d'une bête à quatre pattes ; av, ar : (épaule, coude, genou), à gauche"""
    O = {"corps": (None, corps), "bassin": ("corps", bassin), "cou1": ("corps", cou1), "cou2": ("cou1", cou2), "tete": ("cou2", tete), "machoire": ("tete", machoire)}
    for s in (0, 1): O["oreille" + cote(s)] = ("tete", (oreille[0] * (1 - 2 * s), *oreille[1:]))
    for i, p in enumerate(queue): O[f"queue{i + 1}"] = ("bassin" if i == 0 else f"queue{i}", p)
    for bout, L in (("av", av), ("ar", ar)):
        for s in (0, 1):
            for i, p in enumerate(L): O[PATTE[bout][i] + cote(s)] = (("corps" if bout == "av" else "bassin") if i == 0 else PATTE[bout][i - 1] + cote(s), (p[0] * (1 - 2 * s), *p[1:]))
    return O


def pattes(s, OS, PIEDS, av, ar, dehors=(0, 0), fond=.05, orteil=None):
    """les quatre pattes, le long des os. av, ar : des (largeur, hauteur) : en haut, au milieu, au coude ; en dessous, au genou ; milieu du canon, boulet, pied. orteil : (largeur, hauteur, longueur) d'une patte à griffes"""
    for bout, R, ou in (("av", av, "corps"), ("ar", ar, "bassin")):
        a, b, c = (np.array(OS[n + "_g"][1], float) for n in PATTE[bout]); d = np.array(PIEDS[bout], float); m = lambda p, q, k: p + (q - p) * k; e = np.array([dehors[bout == "ar"], 0, 0]); n = [f"{x}_g" for x in PATTE[bout]]; pt = lambda p, r: (*p, *r)
        s.tube(n[0], [pt(a, R[0]), pt(m(a, b, .55) + e, R[1]), pt(b, R[2])], miroir=True, fond=fond * 1.6)
        s.tube(n[1], [pt(b, R[2]), pt(m(b, c, .5), R[3]), pt(c, R[4])], miroir=True, fond=fond)
        s.tube(n[2], [pt(c, R[4]), pt(m(c, d, .4), R[5]), pt(m(c, d, .8), R[6]), pt(d + [0, R[7][1] * .6, 0], R[7])], miroir=True, fond=fond * .6)
        if orteil: s.boule(n[2], d + [0, orteil[1] * .9, orteil[2] * .45], orteil, miroir=True, fond=fond * .5)


def tete_basse(OS, PIEDS, museau, cible, angle, av=(.12, -.10), ar=(-.07, .06), corps=4., place=(0, -.02, 0)):
    """brouter : le museau au sol, les pattes un peu écartées, comme on se tient sans y penser"""
    q = tendre(OS, {"corps": (corps, 0, 0), "place": place}, ("cou1", "cou2", "tete"), museau, cible, angle)
    for bout, Z in (("av", av), ("ar", ar)):
        for s in (0, 1): q = pied(OS, PIEDS, q, bout, s, Z[s])
    return q


@espece
def vache():
    """La vache : carrée, lourde, l'encolure courte et le mufle large. Salers (rouge acajou, cornes en lyre) sur les hauteurs, charolaise (crème) dans la vallée."""
    OS = quadrupede((0, 1.0, 0), (0, 1.10, -.25), (0, 1.10, .46), (0, 1.27, .78), (0, 1.44, .97), (0, 1.36, 1.05), (.10, 1.485, .95), [(0, 1.31, -.84), (0, 1.02, -.93), (0, .74, -.93)],
        [(.17, 1.0, .50), (.18, .76, .40), (.17, .42, .44)], [(.15, 1.08, -.52), (.20, .76, -.36), (.165, .50, -.66)]); PIEDS = {"av": (.17, 0, .45), "ar": (.165, 0, -.61)}; MUFLE = (0, 1.12, 1.40)
    s = Sculpture("vache", OS, pas=.011, triangles=(4600, 1700, 480))
    # le tronc : ligne du dos presque plate, hanches saillantes, ventre rond
    s.tube("bassin", [(0, 1.15, -.84, .10, .13), (0, 1.10, -.70, .22, .245), (0, 1.045, -.48, .285, .325), (0, .965, -.18, .345, .395)], carre=2.5)
    s.tube("corps", [(0, .965, -.18, .345, .395), (0, .95, .10, .35, .405), (0, .985, .36, .30, .39), (0, 1.02, .56, .22, .325), (0, 1.01, .70, .14, .22)], carre=2.4, fond=.05)
    s.boule("bassin", (.225, 1.30, -.42), (.055, .05, .09), miroir=True, fond=.09); s.boule("bassin", (.10, 1.20, -.86), (.045, .06, .06), miroir=True, fond=.08)   # les hanches, les ischions
    s.boule("corps", (0, 1.34, .42), (.10, .08, .20), fond=.10)   # le garrot
    # l'encolure et le fanon
    s.tube("cou1", [(0, 1.08, .54, .17, .27), (0, 1.17, .68, .145, .235), (0, 1.27, .82, .115, .185)], fond=.10); s.tube("cou2", [(0, 1.27, .80, .117, .188), (0, 1.38, .93, .10, .145)], fond=.07)
    s.tube("cou1", [(0, .80, .66, .035, .09), (0, .92, .80, .03, .09), (0, 1.08, .90, .03, .08)], fond=.09)
    # la tête : le front large, le chanfrein droit, le mufle carré
    s.tube("tete", [(0, 1.485, .96, .115, .11), (0, 1.43, 1.06, .130, .138), (0, 1.345, 1.17, .104, .118), (0, 1.25, 1.29, .086, .094), (0, 1.185, 1.375, .098, .090), (0, 1.16, 1.41, .088, .072)], carre=2.5, fond=.05)
    s.tube("machoire", [(0, 1.29, 1.02, .080, .085), (0, 1.19, 1.15, .066, .062), (0, 1.115, 1.30, .058, .040)], fond=.06); s.boule("tete", (0, 1.53, .955), (.085, .045, .06), fond=.05)   # la joue ; le chignon
    # les pattes
    s.tube("av1_g", [(.185, 1.05, .50, .10, .20), (.21, .88, .44, .105, .175), (.20, .74, .41, .086, .125)], miroir=True, fond=.09); s.tube("av2_g", [(.195, .75, .41, .082, .112), (.18, .60, .42, .064, .078), (.17, .46, .435, .057, .064), (.17, .41, .44, .058, .066)], miroir=True, fond=.05)
    s.tube("av3_g", [(.17, .41, .44, .054, .060), (.17, .30, .435, .042, .046), (.17, .17, .43, .043, .048), (.17, .115, .435, .052, .058), (.17, .065, .455, .056, .066), (.17, .02, .47, .066, .086)], miroir=True, fond=.03)
    s.tube("ar1_g", [(.15, 1.08, -.56, .13, .24), (.19, .92, -.49, .125, .225), (.215, .76, -.42, .095, .15)], miroir=True, fond=.09); s.tube("ar2_g", [(.21, .78, -.42, .092, .155), (.19, .64, -.54, .070, .098), (.17, .53, -.64, .052, .068)], miroir=True, fond=.06)
    s.boule("ar3_g", (.165, .53, -.695), (.032, .055, .035), miroir=True, fond=.04); s.tube("ar3_g", [(.165, .51, -.655, .052, .066), (.165, .38, -.64, .044, .051), (.165, .18, -.625, .044, .050), (.165, .115, -.615, .053, .060), (.165, .065, -.595, .056, .066), (.165, .02, -.58, .066, .086)], miroir=True, fond=.03)
    s.boule("bassin", (0, .66, -.42), (.13, .105, .15), fond=.05)   # la mamelle
    # la queue
    s.tube("queue1", [(0, 1.30, -.83, .035, .035), (0, 1.22, -.915, .026, .026), (0, 1.02, -.935, .021, .021)], fond=.03); s.tube("queue2", [(0, 1.02, -.935, .021, .021), (0, .74, -.935, .018, .018)], fond=.01)
    s.tube("queue3", [(0, .74, -.935, .019, .019), (0, .62, -.935, .040, .036), (0, .50, -.93, .036, .032), (0, .41, -.925, .014, .014)], part=s.part("toupet", triangles=(110, 50, 20)))
    # les oreilles, les cornes, les yeux
    s.boule("oreille_g", (.215, 1.475, .925), (.125, .030, .058), tourne=(18, 14, -10), miroir=True, part=s.part("oreille", .005, (220, 90, 28)))
    c = s.part("corne", .005, (300, 140, 44)); s.tube("tete", [(.06, 1.555, .95, .036, .036), (.16, 1.575, .95, .033, .033), (.27, 1.595, .99, .029, .029), (.345, 1.655, 1.045, .024, .024), (.375, 1.75, 1.07, .018, .018), (.43, 1.84, 1.04, .008, .008)], miroir=True, part=c)
    s.boule("tete", (.121, 1.445, 1.085), (.018, .026, .028), tourne=(35, 0, 0), miroir=True, part=s.part("oeil", .003, (70, 30, 0)))
    # les couleurs
    axe = un(np.array([0, -.62, .78])); s.zone("mufle", lambda p: np.minimum((p - [0, 1.225, 1.325]) @ axe, p[:, 1] - .8)); s.zone("naseau", lambda p: .021 - np.sqrt((np.abs(p[:, 0]) - .052) ** 2 + (p[:, 1] - 1.205) ** 2 + (p[:, 2] - 1.455) ** 2))
    s.zone("sabot", lambda p: .072 - p[:, 1]); s.zone("pis", lambda p: 1 - np.sqrt((p[:, 0] / .15) ** 2 + ((p[:, 1] - .60) / .10) ** 2 + ((p[:, 2] + .42) / .18) ** 2)); s.zone("pointe", lambda p: p[:, 1] - 1.755, ["corne"])
    s.zone("creux", lambda p: 1 - (((np.abs(p[:, 0]) - .22) / .092) ** 2 + ((p[:, 1] - 1.468) / .040) ** 2) - 9 * np.clip(.94 - p[:, 2], 0, 1), ["oreille"])
    robes = {"salers": dict(robe="#8A3B1E", mufle="#D9A183", naseau="#3A1C14", sabot="#3B2A22", pis="#C98B6E", toupet="#5C2714", oreille="#7E351B", creux="#C98B6E", corne="#EADBB8", pointe="#4A3A30", oeil="#1A1210"),
             "charolaise": dict(robe="#EDE0C4", mufle="#E7B79C", naseau="#8A5B4A", sabot="#6B5A48", pis="#E9BFA6", toupet="#F4EBD6", oreille="#E3D3B2", creux="#E7B79C", corne="#F1E6CB", pointe="#B79F7C", oeil="#1E1614"),
             "limousine": dict(robe="#B8692F", mufle="#EBC5A2", naseau="#7A4630", sabot="#5A4030", pis="#DDA67E", toupet="#D79A5C", oreille="#AA5E29", creux="#E3B48C", corne="#EADBB8", pointe="#8A745A", oeil="#1E1410")}
    basse = tendre(OS, {"corps": (4.5, 0, 0), "place": (0, -.03, 0)}, ("cou1", "cou2", "tete"), MUFLE, (.09, 1.30), 34); basse = pied(OS, PIEDS, pied(OS, PIEDS, basse, "av", 0, .16), "av", 1, -.14); basse = pied(OS, PIEDS, pied(OS, PIEDS, basse, "ar", 0, -.10), "ar", 1, .08)
    marche = allure(OS, PIEDS, 24, .60, .66, (.055, .05), {"ar_g": 0, "av_g": .24, "ar_d": .5, "av_d": .74}, {}, av=(-10, 20, 36), ar=(-8, 22, 34), corps=lambda u: {"place": (0, -.020 + .008 * np.cos(4 * np.pi * u), 0), "cou1": (14 + 3 * np.cos(4 * np.pi * u), 0, 0), "tete": (-4 - 2 * np.cos(4 * np.pi * u), 0, 0), "bassin": (0, 0, 2 * np.sin(2 * np.pi * u)), "queue1": (0, 0, 5 * np.sin(2 * np.pi * u))})
    couche = {"place": (0, -.54, 0), "corps": (1, 0, 7), "bassin": (0, 0, 9), "cou1": (-8, 0, -7), "tete": (6, 0, 0), "queue1": (2, 0, 8), "queue2": (8, 0, 14), "queue3": (72, 0, 0)}
    couche.update({"av1_g": (-6, 0, 0), "av2_g": (-66, 0, 10), "av3_g": (164, 0, 0), "av1_d": (-10, 0, 0), "av2_d": (-66, 0, -10), "av3_d": (168, 0, 0), "ar1_g": (-58, 0, -26), "ar2_g": (92, 0, 0), "ar3_g": (-112, 0, 0), "ar1_d": (-52, 0, 26), "ar2_d": (92, 0, 0), "ar3_d": (-108, 0, 0)})
    ecrire("vache", s, robes, {"debout": {}, "brouter": basse, "couche": couche}, {"marche": marche}, long=2.2, large=.62)


@espece
def veau():
    """Le veau : pas une petite vache. Hautes pattes, corps étroit, encolure courte, front large, grandes oreilles, et pas de cornes. Mêmes robes, dans le même ordre que la vache."""
    OS = quadrupede((0, .64, 0), (0, .70, -.15), (0, .71, .26), (0, .83, .43), (0, .945, .535), (0, .895, .585), (.07, .975, .53), [(0, .80, -.485), (0, .65, -.54), (0, .50, -.54)],
        [(.095, .64, .27), (.10, .50, .215), (.095, .285, .24)], [(.085, .71, -.30), (.11, .51, -.20), (.095, .345, -.38)]); PIEDS = {"av": (.095, 0, .245), "ar": (.095, 0, -.35)}; MUFLE = (0, .76, .80)
    s = Sculpture("veau", OS, pas=.0066, triangles=(3400, 1200, 420))
    s.tube("bassin", [(0, .735, -.475, .055, .075), (0, .715, -.40, .112, .130), (0, .685, -.28, .138, .165), (0, .655, -.10, .146, .176)], carre=2.4)
    s.tube("corps", [(0, .655, -.10, .146, .176), (0, .650, .06, .148, .184), (0, .660, .21, .136, .182), (0, .675, .32, .108, .160), (0, .670, .40, .068, .112)], carre=2.3, fond=.03)
    s.boule("bassin", (.105, .825, -.27), (.028, .026, .048), miroir=True, fond=.05); s.boule("corps", (0, .835, .24), (.05, .04, .10), fond=.05)
    s.tube("cou1", [(0, .715, .31, .085, .130), (0, .78, .39, .073, .108), (0, .84, .455, .062, .088)], fond=.05); s.tube("cou2", [(0, .84, .445, .063, .090), (0, .91, .515, .060, .076)], fond=.04)
    s.tube("tete", [(0, .968, .525, .068, .064), (0, .948, .585, .080, .082), (0, .898, .65, .064, .070), (0, .840, .715, .051, .055), (0, .800, .762, .056, .051), (0, .788, .783, .050, .041)], carre=2.4, fond=.03)
    s.tube("machoire", [(0, .868, .565, .050, .050), (0, .808, .635, .040, .036), (0, .766, .718, .034, .023)], fond=.035); s.boule("tete", (0, .998, .528), (.050, .026, .036), fond=.03)
    s.tube("av1_g", [(.100, .68, .27, .055, .105), (.112, .58, .235, .055, .085), (.108, .49, .22, .046, .062)], miroir=True, fond=.05); s.tube("av2_g", [(.105, .50, .22, .044, .056), (.10, .40, .23, .036, .042), (.095, .31, .238, .036, .039), (.095, .28, .24, .037, .041)], miroir=True, fond=.03)
    s.tube("av3_g", [(.095, .28, .24, .034, .037), (.095, .20, .238, .025, .028), (.095, .115, .235, .026, .029), (.095, .078, .237, .031, .035), (.095, .045, .248, .034, .040), (.095, .014, .256, .040, .052)], miroir=True, fond=.02)
    s.tube("ar1_g", [(.085, .72, -.32, .070, .125), (.105, .61, -.285, .068, .112), (.118, .51, -.235, .052, .078)], miroir=True, fond=.05); s.tube("ar2_g", [(.115, .52, -.235, .050, .080), (.105, .435, -.305, .040, .054), (.095, .36, -.365, .031, .040)], miroir=True, fond=.035)
    s.boule("ar3_g", (.093, .365, -.400), (.019, .033, .021), miroir=True, fond=.025); s.tube("ar3_g", [(.093, .35, -.375, .030, .038), (.093, .26, -.366, .026, .030), (.093, .125, -.357, .026, .029), (.093, .078, -.351, .031, .035), (.093, .045, -.340, .034, .040), (.093, .014, -.332, .040, .052)], miroir=True, fond=.02)
    s.tube("queue1", [(0, .80, -.475, .021, .021), (0, .75, -.525, .016, .016), (0, .65, -.54, .013, .013)], fond=.02); s.tube("queue2", [(0, .65, -.54, .013, .013), (0, .50, -.54, .011, .011)], fond=.008)
    s.tube("queue3", [(0, .50, -.54, .012, .012), (0, .43, -.54, .024, .022), (0, .37, -.537, .021, .019), (0, .32, -.534, .009, .009)], part=s.part("toupet", .0045, (90, 40, 16)))
    s.boule("oreille_g", (.150, .957, .515), (.090, .023, .044), tourne=(18, 8, -14), miroir=True, part=s.part("oreille", .004, (220, 90, 28))); s.boule("tete", (.074, .957, .602), (.012, .019, .021), tourne=(35, 0, 0), miroir=True, part=s.part("oeil", .002, (70, 30, 0)))
    axe = un(np.array([0, -.62, .78])); s.zone("mufle", lambda p: np.minimum((p - [0, .824, .737]) @ axe, p[:, 1] - .60)); s.zone("naseau", lambda p: .0125 - np.sqrt((np.abs(p[:, 0]) - .031) ** 2 + (p[:, 1] - .814) ** 2 + (p[:, 2] - .812) ** 2))
    s.zone("sabot", lambda p: .042 - p[:, 1]); s.zone("creux", lambda p: 1 - (((np.abs(p[:, 0]) - .155) / .064) ** 2 + ((p[:, 1] - .953) / .030) ** 2) - 14 * np.clip(.525 - p[:, 2], 0, 1), ["oreille"])
    robes = {"salers": dict(robe="#9A4524", mufle="#E0AC90", naseau="#3A1C14", sabot="#3B2A22", toupet="#6B3019", oreille="#8C3E20", creux="#D39A7C", oeil="#1A1210"),
             "charolaise": dict(robe="#F2E7CE", mufle="#EBC0A6", naseau="#8A5B4A", sabot="#6B5A48", toupet="#F6EFDC", oreille="#E8DABC", creux="#EBC0A6", oeil="#1E1614"),
             "limousine": dict(robe="#C47838", mufle="#EFCBAA", naseau="#7A4630", sabot="#5A4030", toupet="#DCA468", oreille="#B76E30", creux="#E8BC96", oeil="#1E1410")}
    basse = tendre(OS, {"corps": (6, 0, 0), "place": (0, -.03, 0)}, ("cou1", "cou2", "tete"), MUFLE, (.06, .74), 34); basse = pied(OS, PIEDS, pied(OS, PIEDS, basse, "av", 0, .13), "av", 1, -.10); basse = pied(OS, PIEDS, pied(OS, PIEDS, basse, "ar", 0, -.06), "ar", 1, .05)
    marche = allure(OS, PIEDS, 24, .38, .66, (.035, .032), {"ar_g": 0, "av_g": .24, "ar_d": .5, "av_d": .74}, {}, av=(-10, 20, 36), ar=(-8, 22, 34), corps=lambda u: {"place": (0, -.012 + .006 * np.cos(4 * np.pi * u), 0), "cou1": (10 + 3 * np.cos(4 * np.pi * u), 0, 0), "tete": (-3 - 2 * np.cos(4 * np.pi * u), 0, 0), "queue1": (0, 0, 6 * np.sin(2 * np.pi * u))})
    couche = {"place": (0, -.405, 0), "corps": (1, 0, 7), "bassin": (0, 0, 9), "cou1": (-6, 0, -7), "tete": (6, 0, 0), "queue1": (2, 0, 8), "queue2": (8, 0, 14), "queue3": (72, 0, 0)}
    couche.update({"av1_g": (-6, 0, 0), "av2_g": (-66, 0, 10), "av3_g": (164, 0, 0), "av1_d": (-10, 0, 0), "av2_d": (-66, 0, -10), "av3_d": (168, 0, 0), "ar1_g": (-58, 0, -26), "ar2_g": (92, 0, 0), "ar3_g": (-112, 0, 0), "ar1_d": (-52, 0, 26), "ar2_d": (92, 0, 0), "ar3_d": (-108, 0, 0)})
    ecrire("veau", s, robes, {"debout": {}, "brouter": basse, "couche": couche}, {"marche": marche}, long=1.25, large=.34, vue=.6)


@espece
def mouton():
    """Le mouton : une boule de laine sur quatre pattes fines. Les races d'ici : la rava, blanche ; la bizet, à tête noire ; la noire du Velay."""
    OS = quadrupede((0, .50, 0), (0, .52, -.12), (0, .56, .27), (0, .64, .40), (0, .72, .49), (0, .665, .53), (.055, .745, .475), [(0, .60, -.42), (0, .50, -.47), (0, .42, -.47)],
        [(.10, .48, .24), (.10, .34, .20), (.095, .185, .215)], [(.09, .50, -.26), (.11, .34, -.20), (.095, .215, -.33)]); PIEDS = {"av": (.095, 0, .215), "ar": (.095, 0, -.305)}; MUSEAU = (0, .60, .69)
    s = Sculpture("mouton", OS, pas=.0075, triangles=(3600, 1300, 380), lisse=2.2)
    s.tube("bassin", [(0, .53, -.40, .13, .15), (0, .52, -.24, .185, .20), (0, .505, -.08, .20, .215)], carre=2.3); s.tube("corps", [(0, .505, -.08, .20, .215), (0, .505, .10, .195, .215), (0, .535, .26, .15, .19)], carre=2.3, fond=.05)
    s.tube("cou1", [(0, .56, .28, .125, .15), (0, .64, .40, .095, .115)], fond=.07); s.tube("cou2", [(0, .64, .40, .09, .11), (0, .70, .47, .07, .08)], fond=.05)
    i = np.arange(90) + .5; h = 1 - 2 * i / 90; a = np.pi * (1 + 5 ** .5) * i; r = np.sqrt(1 - h * h)   # la laine : des boucles semées sur tout le corps
    for x, y, z in zip(r * np.cos(a), r * np.sin(a), h):
        if x < -.02: continue
        w = .195 - .05 * abs(z) ** 3; p = (x * w, .515 + y * (w + .025) + .02 * z, z * .43 - .07); s.boule("corps" if p[2] > -.12 else "bassin", p, .062, miroir=x > .02, fond=.028)
    for x, y, z in ((.06, .68, .36), (.0, .745, .40), (.085, .60, .36), (.0, .53, .42), (.05, .755, .455)): s.boule("cou1" if z < .42 else "cou2", (x, y, z), .05, miroir=x > 0, fond=.03)
    s.boule("tete", (0, .785, .47), (.05, .035, .045), fond=.02)   # la houppe
    pattes(s, OS, PIEDS, [(.07, .10), (.055, .075), (.036, .045), (.027, .032), (.025, .028), (.018, .021), (.022, .025), (.026, .032)], [(.08, .11), (.07, .10), (.045, .055), (.030, .038), (.024, .030), (.018, .021), (.022, .025), (.026, .032)], fond=.03)
    t = s.part("tete", .005, (420, 200, 70)); s.tube("tete", [(0, .735, .47, .056, .058), (0, .715, .53, .056, .062), (0, .665, .605, .041, .048), (0, .618, .67, .034, .036), (0, .605, .69, .027, .026)], part=t); s.tube("machoire", [(0, .665, .52, .036, .034), (0, .60, .635, .024, .018)], fond=.03, part=t)
    s.boule("oreille_g", (.115, .735, .468), (.062, .016, .026), tourne=(20, 10, -14), miroir=True, part=s.part("oreille", .004, (150, 60, 20))); s.boule("tete", (.052, .722, .545), (.008, .012, .013), miroir=True, part=s.part("oeil", .002, (50, 24, 0)))
    s.tube("queue1", [(0, .60, -.42, .035, .035), (0, .50, -.47, .034, .034), (0, .40, -.465, .026, .026)], fond=.03)
    s.zone("patte", lambda p: .30 - p[:, 1] - .25 * np.maximum(0, .13 - np.abs(np.abs(p[:, 2] + .05) - .27)) * 4); s.zone("sabot", lambda p: .034 - p[:, 1]); s.zone("nez", lambda p: .016 - np.linalg.norm((p - [0, .612, .712]) * [.7, 1, 1], axis=1), ["tete"])
    robes = {"rava": dict(robe="#EFE4CB", tete="#F2EADA", oreille="#E6D8BC", patte="#E6D8BC", sabot="#5A4A3C", nez="#6B4A44", oeil="#1A1412"), "bizet": dict(robe="#D9C8A8", tete="#43332C", oreille="#3A2C26", patte="#4A3830", sabot="#2C2220", nez="#231A18", oeil="#0E0A0A"),
             "noire": dict(robe="#5A463C", tete="#33261F", oreille="#2E221C", patte="#33261F", sabot="#231A16", nez="#1C1412", oeil="#0E0A0A"), "agneau": dict(robe="#F6EFDF", tete="#F6EFDF", oreille="#EBDDC4", patte="#EFE4CF", sabot="#6B5A4A", nez="#C98F86", oeil="#1A1412")}
    basse = tete_basse(OS, PIEDS, MUSEAU, (.03, .62), 38, av=(.06, -.05), ar=(-.04, .03), corps=5)
    marche = allure(OS, PIEDS, 20, .30, .64, (.035, .03), {"ar_g": 0, "av_g": .24, "ar_d": .5, "av_d": .74}, {}, av=(-10, 22, 40), ar=(-8, 22, 36), corps=lambda u: {"place": (0, -.008 + .004 * np.cos(4 * np.pi * u), 0), "cou1": (6 + 3 * np.cos(4 * np.pi * u), 0, 0)})
    couche = {"place": (0, -.265, 0), "corps": (0, 0, 4), "cou1": (-6, 0, 0), "av1_g": (-4, 0, 0), "av2_g": (-70, 0, 8), "av3_g": (166, 0, 0), "av1_d": (-8, 0, 0), "av2_d": (-70, 0, -8), "av3_d": (166, 0, 0), "ar1_g": (-58, 0, -20), "ar2_g": (92, 0, 0), "ar3_g": (-112, 0, 0), "ar1_d": (-54, 0, 16), "ar2_d": (92, 0, 0), "ar3_d": (-110, 0, 0)}
    ecrire("mouton", s, robes, {"debout": {}, "brouter": basse, "couche": couche}, {"marche": marche}, long=1.1, large=.42, vue=.65, doux=.05)


@espece
def cheval():
    """Le cheval : comtois et auvergnat, l'encolure forte, la crinière et la queue pleines. L'âne partage sa façon de se tenir, pas sa forme."""
    OS = quadrupede((0, 1.15, 0), (0, 1.22, -.22), (0, 1.22, .52), (0, 1.48, .78), (0, 1.72, .96), (0, 1.60, 1.02), (.055, 1.80, .94), [(0, 1.38, -.80), (0, 1.12, -.92), (0, .80, -.93)],
        [(.16, 1.12, .50), (.17, .86, .38), (.155, .50, .43)], [(.15, 1.20, -.52), (.19, .90, -.34), (.155, .60, -.66)]); PIEDS = {"av": (.155, 0, .45), "ar": (.155, 0, -.60)}; MUSEAU = (0, 1.34, 1.42)
    s = Sculpture("cheval", OS, pas=.011, triangles=(4600, 1700, 480))
    s.tube("bassin", [(0, 1.20, -.78, .15, .17), (0, 1.20, -.62, .245, .27), (0, 1.18, -.42, .28, .31), (0, 1.12, -.12, .285, .315)], carre=2.2); s.tube("corps", [(0, 1.12, -.12, .285, .315), (0, 1.11, .12, .29, .335), (0, 1.15, .36, .25, .345), (0, 1.17, .54, .20, .29), (0, 1.14, .66, .13, .19)], carre=2.2, fond=.05)
    s.boule("corps", (0, 1.47, .34), (.07, .07, .20), fond=.09); s.tube("cou1", [(0, 1.20, .52, .155, .27), (0, 1.34, .66, .125, .225), (0, 1.48, .78, .10, .185)], fond=.10); s.tube("cou2", [(0, 1.48, .78, .10, .185), (0, 1.61, .87, .086, .155), (0, 1.70, .94, .078, .125)], fond=.06)
    s.tube("tete", [(0, 1.725, .965, .080, .095), (0, 1.67, 1.04, .092, .115), (0, 1.57, 1.16, .076, .098), (0, 1.46, 1.29, .062, .074), (0, 1.385, 1.375, .064, .066), (0, 1.35, 1.41, .054, .050)], carre=2.4, fond=.05)
    s.boule("machoire", (0, 1.575, 1.055), (.072, .105, .090), fond=.05); s.tube("machoire", [(0, 1.51, 1.12, .05, .055), (0, 1.36, 1.33, .043, .032)], fond=.05)
    pattes(s, OS, PIEDS, [(.11, .20), (.10, .165), (.082, .115), (.060, .075), (.056, .066), (.040, .046), (.056, .064), (.074, .088)], [(.13, .25), (.125, .22), (.095, .16), (.066, .095), (.054, .074), (.043, .052), (.058, .066), (.074, .088)], dehors=(.02, .03), fond=.055); s.boule("ar3_g", (.155, .62, -.70), (.032, .05, .035), miroir=True, fond=.04)
    c = s.part("crin", .008, (520, 230, 70))   # la crinière, tombée du côté gauche, le toupet, la queue
    s.tube("cou1", [(.02, 1.50, .40, .030, .06), (.045, 1.52, .55, .040, .13), (.050, 1.62, .69, .038, .15)], part=c); s.tube("cou2", [(.050, 1.62, .69, .038, .15), (.045, 1.76, .81, .034, .135), (.02, 1.84, .90, .03, .07)], part=c, fond=.02); s.tube("tete", [(0, 1.84, .96, .034, .035), (.01, 1.79, 1.06, .030, .028), (.01, 1.70, 1.11, .012, .012)], part=c, fond=.02)
    s.tube("queue1", [(0, 1.38, -.78, .04, .04), (0, 1.34, -.87, .055, .055), (0, 1.12, -.94, .075, .075)], part=c); s.tube("queue2", [(0, 1.12, -.94, .075, .075), (0, .80, -.955, .085, .08)], part=c, fond=.02); s.tube("queue3", [(0, .80, -.955, .085, .08), (0, .55, -.94, .065, .06), (0, .38, -.93, .015, .015)], part=c, fond=.02)
    s.tube("oreille_g", [(.055, 1.79, .945, .030, .024), (.060, 1.86, .955, .032, .020), (.054, 1.945, .975, .008, .006)], miroir=True, part=s.part("oreille", .005, (160, 70, 24))); s.boule("tete", (.088, 1.665, 1.075), (.013, .021, .022), miroir=True, part=s.part("oeil", .003, (60, 26, 0)))
    s.zone("balzane", lambda p: .30 - p[:, 1]); s.zone("sabot", lambda p: .085 - p[:, 1]); axe = un(np.array([0, -.62, .78])); s.zone("nez", lambda p: np.minimum((p - [0, 1.425, 1.335]) @ axe, p[:, 1] - 1))
    s.zone("liste", lambda p: np.minimum(np.minimum(.030 - np.abs(p[:, 0]), (p - [0, 1.63, 1.13]) @ [0, .75, .66] - .035), np.minimum(1.72 - p[:, 1], p[:, 2] - 1)))
    robes = {"comtois": dict(robe="#9A5A2C", crin="#EAD9AE", balzane="#C99A62", sabot="#3E3028", nez="#6E4630", liste="#F2E8D4", oreille="#8E5128", oeil="#17100E"), "bai": dict(robe="#6A3820", crin="#1F1816", balzane="#2A1F1B", sabot="#1E1816", nez="#2F211C", liste="#6A3820", oreille="#5E311C", oeil="#0E0A0A"),
             "gris": dict(robe="#D3CFC6", crin="#8F8C88", balzane="#8D8983", sabot="#4A4644", nez="#7A7572", liste="#D3CFC6", oreille="#C4C0B8", oeil="#151213"), "noir": dict(robe="#3A3234", crin="#1D191B", balzane="#EDE6D8", sabot="#4A3F38", nez="#221C1D", liste="#EFE8DA", oreille="#332C2E", oeil="#0B090A")}
    basse = tete_basse(OS, PIEDS, MUSEAU, (.05, 1.30), 40, av=(.26, -.16), corps=5, place=(0, -.05, 0))
    marche = allure(OS, PIEDS, 24, .80, .63, (.09, .07), {"ar_g": 0, "av_g": .23, "ar_d": .5, "av_d": .73}, {}, av=(-12, 24, 44), ar=(-8, 24, 38), corps=lambda u: {"place": (0, -.03 + .012 * np.cos(4 * np.pi * u), 0), "cou1": (12 + 4 * np.cos(4 * np.pi * u), 0, 0), "tete": (-2, 0, 0), "queue1": (4, 0, 4 * np.sin(2 * np.pi * u))})
    repos = pied(OS, PIEDS, {"cou1": (16, 0, 0), "cou2": (8, 0, 0), "tete": (-4, 0, 0), "bassin": (0, 0, -3)}, "ar", 0, .06, .015, 34)   # il dort debout, un pied levé
    trot = allure(OS, PIEDS, 20, .78, .42, (.20, .15), {"ar_g": 0, "av_d": 0, "ar_d": .5, "av_g": .5}, {}, av=(-16, 34, 78), ar=(-10, 34, 58), corps=lambda u: {"place": (0, .02 - .035 * np.cos(4 * np.pi * u), 0), "cou1": (-6, 0, 0), "queue1": (30, 0, 0), "queue2": (8, 0, 0)})
    ecrire("cheval", s, robes, {"debout": {}, "brouter": basse, "repos": repos}, {"marche": marche, "trot": trot}, long=2.2, large=.6)


@espece
def chevreuil():
    """Le chevreuil : fin, la croupe plus haute que le garrot, le miroir blanc. Il lève la tête, écoute, et s'en va en longs bonds."""
    OS = quadrupede((0, .58, 0), (0, .62, -.12), (0, .64, .30), (0, .78, .42), (0, .93, .49), (0, .885, .52), (.045, .975, .465), [(0, .70, -.42), (0, .66, -.45), (0, .63, -.46)],
        [(.085, .60, .28), (.09, .45, .22), (.075, .26, .25)], [(.08, .64, -.28), (.10, .46, -.18), (.075, .33, -.38)]); PIEDS = {"av": (.075, 0, .26), "ar": (.075, 0, -.34)}; MUSEAU = (0, .845, .70)
    s = Sculpture("chevreuil", OS, pas=.0065, triangles=(3400, 1250, 380))
    s.tube("bassin", [(0, .63, -.40, .085, .10), (0, .625, -.28, .125, .145), (0, .60, -.08, .135, .15)]); s.tube("corps", [(0, .60, -.08, .135, .15), (0, .575, .10, .135, .16), (0, .60, .25, .105, .15), (0, .60, .35, .06, .09)], fond=.04)
    s.tube("cou1", [(0, .635, .30, .072, .115), (0, .71, .37, .056, .085), (0, .79, .43, .048, .068)], fond=.06); s.tube("cou2", [(0, .79, .43, .048, .068), (0, .90, .48, .045, .058)], fond=.03)
    s.tube("tete", [(0, .935, .485, .048, .050), (0, .925, .535, .053, .056), (0, .895, .60, .038, .044), (0, .865, .665, .026, .030), (0, .855, .69, .021, .022)], fond=.02); s.tube("machoire", [(0, .895, .54, .034, .030), (0, .85, .645, .020, .016)], fond=.025)
    pattes(s, OS, PIEDS, [(.055, .095), (.045, .07), (.030, .040), (.021, .026), (.021, .025), (.0135, .016), (.018, .021), (.020, .027)], [(.065, .115), (.060, .10), (.040, .060), (.024, .034), (.019, .026), (.0145, .018), (.018, .021), (.020, .027)], dehors=(.01, .012), fond=.03)
    s.tube("oreille_g", [(.050, .972, .470, .020, .013), (.085, 1.025, .465, .032, .014), (.118, 1.085, .462, .006, .005)], miroir=True, part=s.part("oreille", .004, (180, 80, 26))); s.boule("tete", (.050, .935, .553), (.009, .015, .017), miroir=True, part=s.part("oeil", .0025, (60, 26, 0)))
    b = s.part("bois", .004, (260, 110, 40)); s.tube("tete", [(.028, .975, .50, .011, .011), (.040, 1.05, .485, .010, .010), (.050, 1.12, .490, .008, .008), (.048, 1.18, .475, .003, .003)], miroir=True, part=b); s.tube("tete", [(.044, 1.075, .487, .008, .008), (.048, 1.115, .53, .003, .003)], miroir=True, part=b, fond=.006)
    s.zone("ventre", lambda p: .475 - p[:, 1] + .10 * np.clip(.35 - np.abs(p[:, 2]), -.2, .1) - 3 * np.maximum(0, np.abs(p[:, 2] + .03) - .15)); s.zone("miroir", lambda p: 1 - np.sqrt((p[:, 0] / .075) ** 2 + ((p[:, 1] - .635) / .095) ** 2 + ((p[:, 2] + .455) / .085) ** 2)); s.zone("sabot", lambda p: .030 - p[:, 1])
    s.zone("truffe", lambda p: .021 - np.linalg.norm((p - [0, .866, .708]) * [.8, 1, .8], axis=1)); s.zone("menton", lambda p: .016 - np.linalg.norm((p - [0, .838, .672]) * [.6, 1, .5], axis=1))
    robes = {"ete": dict(robe="#B4662E", ventre="#D9AE7E", miroir="#F4EBDA", sabot="#2A2020", truffe="#1E1716", menton="#F1E6D4", oreille="#9A5628", bois="#7A5A3E", oeil="#120D0C"), "hiver": dict(robe="#83684F", ventre="#B09A80", miroir="#F6F0E4", sabot="#2A2220", truffe="#1E1716", menton="#EFE6D8", oreille="#6E5844", bois="#6E5846", oeil="#120D0C")}
    basse = tete_basse(OS, PIEDS, MUSEAU, (.04, .62), 42, av=(.10, -.06), ar=(-.03, .04), corps=5); alerte = {"cou1": (-10, 0, 0), "cou2": (-6, 0, 0), "tete": (12, 0, 0)}
    marche = allure(OS, PIEDS, 20, .36, .62, (.06, .05), {"ar_g": 0, "av_g": .23, "ar_d": .5, "av_d": .73}, {}, av=(-12, 26, 50), ar=(-8, 26, 44), corps=lambda u: {"place": (0, -.012 + .006 * np.cos(4 * np.pi * u), 0), "cou1": (10 + 5 * np.cos(4 * np.pi * u), 0, 0), "tete": (-6 - 4 * np.cos(4 * np.pi * u), 0, 0)})
    def vole(u): h = np.sin(np.pi * np.clip((u - .30) / .52, 0, 1)); return {"place": (0, -.03 + .26 * h, 0), "corps": (-10 * np.cos(2 * np.pi * (u - .30)), 0, 0), "bassin": (10 * np.sin(2 * np.pi * (u - .15)), 0, 0), "cou1": (6 + 8 * np.cos(2 * np.pi * (u - .30)), 0, 0), "oreille_g": (-20, 0, 0), "oreille_d": (-20, 0, 0)}
    bond = allure(OS, PIEDS, 24, .44, .24, (.34, .20), {"av_g": .82, "av_d": .90, "ar_g": .08, "ar_d": .12}, {}, av=(-20, 40, 96), ar=(-14, 44, 62), corps=vole)
    ecrire("chevreuil", s, robes, {"debout": {}, "brouter": basse, "alerte": alerte}, {"marche": marche, "bond": bond}, long=1.05, large=.3, vue=.75)


def assis(OS, PIEDS, leve, bas, z_av=0., canon=-78, z_ar=.03, **plus):
    """assis : le corps se redresse de `leve` degrés, l'arrière-train descend de `bas` mètres, les pieds de devant ne bougent pas"""
    q = {"corps": (-leve, 0, 0), "place": (0, -bas, 0), **plus}
    for i in (0, 1): q = pied(OS, PIEDS, pied(OS, PIEDS, q, "av", i, z_av, 0, 4), "ar", i, z_ar, 0, canon)
    return q


@espece
def renard():
    """Le renard : bas sur pattes, le museau pointu, la queue aussi longue que le dos. Il trotte en ligne droite, s'assoit pour regarder, et saute à pieds joints sur les mulots."""
    OS = quadrupede((0, .32, 0), (0, .33, -.08), (0, .35, .18), (0, .41, .26), (0, .465, .32), (0, .44, .35), (.036, .505, .315), [(0, .355, -.255), (0, .30, -.37), (0, .235, -.49)],
        [(.05, .33, .17), (.054, .215, .135), (.046, .105, .15)], [(.05, .34, -.17), (.058, .225, -.105), (.046, .135, -.215)]); PIEDS = {"av": (.046, 0, .155), "ar": (.046, 0, -.19)}; MUSEAU = (0, .425, .475)
    s = Sculpture("renard", OS, pas=.0045, triangles=(3200, 1200, 360))
    s.tube("bassin", [(0, .345, -.245, .048, .055), (0, .34, -.17, .070, .082), (0, .325, -.05, .072, .084)]); s.tube("corps", [(0, .325, -.05, .072, .084), (0, .312, .08, .080, .100), (0, .33, .18, .068, .095), (0, .345, .235, .042, .06)], fond=.03)
    s.tube("cou1", [(0, .35, .19, .060, .085), (0, .40, .25, .054, .070)], fond=.04); s.tube("cou2", [(0, .40, .25, .052, .068), (0, .455, .31, .048, .052)], fond=.03)
    s.tube("tete", [(0, .475, .315, .050, .046), (0, .472, .350, .056, .050), (0, .455, .392, .036, .034), (0, .438, .44, .019, .021), (0, .428, .478, .012, .013)], fond=.02); s.boule("tete", (.036, .452, .345), (.024, .024, .032), miroir=True, fond=.02); s.tube("machoire", [(0, .445, .37, .024, .018), (0, .418, .45, .010, .009)], fond=.015)
    pattes(s, OS, PIEDS, [(.036, .058), (.030, .042), (.023, .028), (.018, .021), (.017, .019), (.015, .016), (.016, .018), (.019, .020)], [(.042, .070), (.040, .062), (.028, .040), (.019, .026), (.016, .021), (.015, .016), (.016, .018), (.019, .020)], fond=.022, orteil=(.020, .016, .030))
    q = s.part("queue", .0045, (520, 220, 70)); s.tube("queue1", [(0, .358, -.245, .022, .022), (0, .335, -.31, .030, .032), (0, .30, -.37, .046, .048)], part=q); s.tube("queue2", [(0, .30, -.37, .046, .048), (0, .268, -.43, .055, .056), (0, .235, -.49, .054, .055)], part=q, fond=.01); s.tube("queue3", [(0, .235, -.49, .054, .055), (0, .205, -.56, .040, .040), (0, .19, -.62, .010, .010)], part=q, fond=.01)
    s.tube("oreille_g", [(.034, .498, .318, .030, .012), (.043, .538, .314, .023, .010), (.053, .584, .312, .003, .003)], miroir=True, part=s.part("oreille", .003, (170, 70, 26))); s.boule("tete", (.031, .478, .388), (.007, .009, .009), miroir=True, part=s.part("oeil", .0018, (50, 24, 0)))
    s.zone("blanc", lambda p: np.where(p[:, 2] > .29, .452 - p[:, 1] - .35 * np.maximum(0, .045 - np.abs(p[:, 0])) + .10 * np.minimum(0, p[:, 2] - .36), .022 * (p[:, 2] > .12) + .285 - p[:, 1] + .9 * np.maximum(0, p[:, 2] - .13) - 2. * np.maximum(0, np.abs(p[:, 0]) - .035) - 3 * np.maximum(0, .225 - p[:, 1])))
    s.zone("botte", lambda p: .150 - p[:, 1]); s.zone("truffe", lambda p: .0125 - np.linalg.norm(p - [0, .432, .487], axis=1)); s.zone("bout", lambda p: -.545 - p[:, 2] + .008 * np.sin(np.arctan2(p[:, 0], p[:, 1] - .2) * 6), ["queue"]); s.zone("pavillon", lambda p: np.minimum(p[:, 2] - .3225, p[:, 1] - .512), ["oreille"])
    robes = {"roux": dict(robe="#C9642C", blanc="#F3E9DB", botte="#2B2120", truffe="#1A1313", queue="#BF5C27", bout="#F6EEE2", oreille="#2B2120", pavillon="#EADBC8", oeil="#17100C"), "charbonnier": dict(robe="#8E4B2A", blanc="#CDBBA8", botte="#241C1C", truffe="#171111", queue="#7C4126", bout="#EFE6D9", oreille="#241C1C", pavillon="#C9B49F", oeil="#120D0B")}
    pose = assis(OS, PIEDS, 36, .105, -.055, z_ar=.055, cou1=(14, 0, 0), cou2=(8, 0, 0), tete=(12, 0, 0), queue1=(26, 0, 0), queue2=(34, 24, 0), queue3=(8, 34, 0))
    guette = tete_basse(OS, PIEDS, MUSEAU, (.30, .47), 26, av=(.03, -.02), ar=(-.03, .02), corps=2, place=(0, -.015, 0))
    def saut(corps, y, z, av, ar): return {"place": (0, y, z), "corps": (corps, 0, 0), "bassin": (corps * .25, 0, 0), "cou1": (10, 0, 0), "tete": (10, 0, 0), "av1_g": (av, 0, 0), "av1_d": (av, 0, 0), "av2_g": (-av * .4, 0, 0), "av2_d": (-av * .4, 0, 0), "ar1_g": (ar, 0, 0), "ar1_d": (ar, 0, 0), "ar2_g": (30, 0, 0), "ar2_d": (30, 0, 0), "queue1": (30, 0, 0)}
    trot = allure(OS, PIEDS, 20, .20, .46, (.045, .04), {"ar_g": 0, "av_d": .02, "ar_d": .5, "av_g": .52}, {}, av=(-16, 34, 70), ar=(-12, 34, 52), corps=lambda u: {"place": (0, .002 - .007 * np.cos(4 * np.pi * u), 0), "cou1": (12, 0, 0), "tete": (-6, 0, 0), "queue1": (-6 + 2 * np.cos(4 * np.pi * u), 0, 0), "queue2": (4, 0, 0), "queue3": (8, 0, 0)})
    marche = allure(OS, PIEDS, 20, .19, .62, (.028, .025), {"ar_g": 0, "av_g": .23, "ar_d": .5, "av_d": .73}, {}, av=(-12, 26, 50), ar=(-8, 26, 44), corps=lambda u: {"place": (0, -.006, 0), "cou1": (22, 0, 0), "tete": (-2, 0, 0)})
    ecrire("renard", s, robes, {"debout": {}, "assis": pose, "guette": guette, "saut": saut(-34, .26, .12, -40, 60), "pique": saut(48, .20, .42, -50, 44), "tombe": dict(saut(40, -.03, .62, -20, 10), ar2_g=(10, 0, 0), ar2_d=(10, 0, 0))}, {"trot": trot, "marche": marche}, long=.75, large=.17, vue=.5)


@espece
def lievre():
    """Le lièvre : tapi dans l'herbe, puis debout sur ses fesses, les oreilles droites ; il détale en repliant tout son corps."""
    OS = quadrupede((0, .20, 0), (0, .215, -.06), (0, .22, .11), (0, .25, .145), (0, .285, .175), (0, .27, .19), (.018, .315, .165), [(0, .225, -.175), (0, .22, -.20), (0, .215, -.22)],
        [(.032, .20, .10), (.036, .125, .075), (.030, .065, .09)], [(.034, .21, -.11), (.046, .13, -.045), (.036, .075, -.155)]); PIEDS = {"av": (.030, 0, .095), "ar": (.036, 0, -.13)}; MUSEAU = (0, .265, .25)
    s = Sculpture("lievre", OS, pas=.003, triangles=(2600, 1000, 320))
    s.tube("bassin", [(0, .205, -.165, .040, .046), (0, .215, -.11, .060, .072), (0, .215, -.03, .052, .066)]); s.tube("corps", [(0, .215, -.03, .052, .066), (0, .20, .05, .050, .062), (0, .21, .115, .036, .050)], fond=.02); s.tube("cou1", [(0, .215, .115, .034, .046), (0, .25, .150, .030, .036)], fond=.02); s.boule("cou2", (0, .262, .160), (.028, .032, .030), fond=.015)
    s.tube("tete", [(0, .290, .170, .027, .029), (0, .288, .200, .029, .031), (0, .274, .232, .021, .024), (0, .265, .250, .014, .017)], fond=.012); s.boule("machoire", (0, .264, .215), (.020, .014, .026), fond=.012)
    pattes(s, OS, PIEDS, [(.022, .036), (.018, .026), (.013, .016), (.011, .012), (.010, .011), (.010, .010), (.011, .011), (.012, .013)], [(.032, .056), (.034, .056), (.024, .036), (.014, .022), (.011, .015), (.011, .012), (.012, .013), (.013, .014)], fond=.014, orteil=(.013, .010, .024))
    s.tube("oreille_g", [(.016, .312, .166, .011, .008), (.022, .355, .150, .015, .008), (.025, .405, .135, .011, .006), (.026, .440, .126, .003, .003)], miroir=True, part=s.part("oreille", .0025, (190, 80, 30))); s.boule("tete", (.0245, .298, .207), (.006, .0085, .0085), miroir=True, part=s.part("oeil", .0015, (50, 24, 0))); s.boule("queue1", (0, .235, -.185), (.018, .024, .022), fond=.01)
    s.zone("ventre", lambda p: np.where(p[:, 2] > .15, -1, .165 - p[:, 1] - 2.2 * np.maximum(0, np.abs(p[:, 0]) - .022) - 2 * np.maximum(0, np.abs(p[:, 2] + .01) - .09) - 3 * np.maximum(0, .135 - p[:, 1]))); s.zone("houppe", lambda p: .026 - np.linalg.norm((p - [0, .222, -.196]) * [1, .9, 1], axis=1)); s.zone("nez", lambda p: .010 - np.linalg.norm(p - [0, .270, .266], axis=1)); s.zone("pointe", lambda p: p[:, 1] - .405, ["oreille"])
    robes = {"brun": dict(robe="#A9845A", ventre="#EFE3CF", houppe="#F6F0E4", nez="#4A332A", oreille="#A07C56", pointe="#231B19", oeil="#1A110C"), "lapin": dict(robe="#8D7A66", ventre="#E6DCCB", houppe="#F6F0E4", nez="#4A3A34", oreille="#7F6D5B", pointe="#7F6D5B", oeil="#130D0B")}
    pose = assis(OS, PIEDS, 40, .055, -.035, z_ar=.075, canon=-84, cou1=(24, 0, 0), tete=(14, 0, 0), oreille_g=(24, 0, 0), oreille_d=(24, 0, 0)); chandelle = {"place": (0, .015, -.05), "corps": (-72, 0, 0), "cou1": (34, 0, 0), "cou2": (16, 0, 0), "tete": (20, 0, 0), "av1_g": (70, 0, 0), "av1_d": (66, 0, 0), "av2_g": (-46, 0, 0), "av2_d": (-42, 0, 0), "av3_g": (50, 0, 0), "av3_d": (50, 0, 0), "oreille_g": (18, 0, -6), "oreille_d": (18, 0, 6)}
    for i in (0, 1): chandelle = pied(OS, PIEDS, chandelle, "ar", i, .045, 0, -84)
    tapi = assis(OS, PIEDS, 4, .085, .03, z_ar=.085, canon=-86, cou1=(-4, 0, 0), tete=(4, 0, 0), oreille_g=(-62, 0, 0), oreille_d=(-62, 0, 0))
    def file(u): c = np.cos(2 * np.pi * (u - .05)); return {"place": (0, .035 + .035 * np.sin(4 * np.pi * u), 0), "corps": (-4 - 14 * c, 0, 0), "bassin": (30 * c + 6, 0, 0), "cou1": (6 + 10 * c, 0, 0), "oreille_g": (-34 - 8 * c, 0, 0), "oreille_d": (-34 - 8 * c, 0, 0)}
    course = allure(OS, PIEDS, 20, .26, .26, (.07, .06), {"av_g": .42, "av_d": .50, "ar_g": .92, "ar_d": .96}, {}, av=(-30, 46, 90), ar=(-24, 56, 74), corps=file)
    ecrire("lievre", s, robes, {"assis": pose, "chandelle": chandelle, "tapi": tapi}, {"course": course}, long=.45, large=.13, vue=.32)


@espece
def chat():
    """Le chat : assis sur un mur, la queue qui bat ; il regarde passer les vélos de haut."""
    OS = quadrupede((0, .20, 0), (0, .205, -.05), (0, .225, .12), (0, .255, .155), (0, .285, .185), (0, .268, .20), (.026, .325, .180), [(0, .225, -.175), (0, .215, -.27), (0, .205, -.36)],
        [(.032, .205, .105), (.035, .13, .085), (.030, .062, .098)], [(.033, .21, -.115), (.038, .135, -.07), (.030, .078, -.145)]); PIEDS = {"av": (.030, 0, .10), "ar": (.030, 0, -.128)}
    s = Sculpture("chat", OS, pas=.003, triangles=(2800, 1050, 330))
    s.tube("bassin", [(0, .212, -.165, .036, .042), (0, .210, -.115, .050, .057), (0, .200, -.03, .051, .056)]); s.tube("corps", [(0, .200, -.03, .051, .056), (0, .197, .06, .050, .058), (0, .210, .125, .038, .050)], fond=.02); s.tube("cou1", [(0, .215, .12, .036, .044), (0, .25, .155, .034, .036)], fond=.02); s.boule("cou2", (0, .262, .165), (.032, .032, .032), fond=.015)
    s.boule("tete", (0, .292, .192), (.045, .040, .040), fond=.012); s.boule("tete", (.022, .278, .208), (.022, .018, .022), miroir=True, fond=.012); s.boule("tete", (0, .275, .226), (.017, .013, .016), fond=.012); s.boule("machoire", (0, .262, .215), (.016, .011, .018), fond=.01)
    pattes(s, OS, PIEDS, [(.022, .036), (.019, .027), (.015, .018), (.0125, .014), (.012, .0125), (.0115, .012), (.012, .013), (.014, .014)], [(.028, .046), (.028, .042), (.020, .028), (.014, .019), (.012, .015), (.0115, .012), (.012, .013), (.014, .014)], fond=.015, orteil=(.0155, .012, .020))
    q = s.part("robe", .003, (260, 110, 40)); s.tube("queue1", [(0, .222, -.168, .017, .017), (0, .215, -.27, .015, .015)], part=q); s.tube("queue2", [(0, .215, -.27, .015, .015), (0, .205, -.36, .0145, .0145)], part=q, fond=.005); s.tube("queue3", [(0, .205, -.36, .0145, .0145), (0, .20, -.43, .012, .012), (0, .20, -.445, .006, .006)], part=q, fond=.005)
    s.tube("oreille_g", [(.024, .322, .184, .016, .009), (.029, .342, .182, .010, .007), (.032, .362, .181, .002, .002)], miroir=True, part=s.part("oreille", .002, (110, 50, 20))); s.boule("tete", (.019, .298, .2275), (.0085, .0095, .005), tourne=(-8, 20, 0), miroir=True, part=s.part("oeil", .0015, (60, 26, 0))); s.boule("tete", (.0195, .298, .2315), (.0028, .0075, .003), tourne=(-8, 20, 0), miroir=True, part=s.part("pupille", .001, (40, 0, 0)))
    s.zone("raie", lambda p: np.where(p[:, 2] < .14, np.cos((p[:, 2] + .25 * np.abs(p[:, 0])) * 2 * np.pi / .043) - .42 - 14 * np.maximum(0, .192 - p[:, 1]) * (p[:, 1] > .14) - 2 * (p[:, 1] < .14) * 0, np.where((p[:, 1] > .318) & (p[:, 2] > .16), np.cos(p[:, 0] * 2 * np.pi / .020) - .3, -1)))
    s.zone("raie", lambda p: np.cos(p[:, 2] * 2 * np.pi / .045) - .45, ["robe_"]); s.zone("plastron", lambda p: np.where(p[:, 2] > .10, np.minimum(np.minimum(.292 - p[:, 1], .030 - np.abs(p[:, 0]) + .15 * (p[:, 2] - .17)), p[:, 2] - .125 - .75 * (p[:, 1] - .19)), -1)); s.zone("chaussette", lambda p: .030 - p[:, 1]); s.zone("truffe", lambda p: .0062 - np.linalg.norm(p - [0, .281, .243], axis=1))
    robes = {"tigre": dict(robe="#93877A", raie="#5A4F48", plastron="#EDE6DA", chaussette="#EDE6DA", truffe="#B4736A", oreille="#857A6E", oeil="#B9C25A", pupille="#16120F"), "roux": dict(robe="#D9934E", raie="#B96C2C", plastron="#F5EBDB", chaussette="#F5EBDB", truffe="#C97B70", oreille="#CC8743", oeil="#C9B64A", pupille="#16120F"),
             "noir": dict(robe="#4A444C", raie="#3E3840", plastron="#524C55", chaussette="#4A444C", truffe="#17110F", oreille="#3C363E", oeil="#D8C24A", pupille="#0B0908"), "blanc": dict(robe="#EFEAE0", raie="#EFEAE0", plastron="#F6F2EA", chaussette="#F6F2EA", truffe="#D79A92", oreille="#E3D6CC", oeil="#7FA8B8", pupille="#16120F")}
    pose = assis(OS, PIEDS, 44, .062, -.045, z_ar=.065, canon=-82, cou1=(26, 0, 0), cou2=(8, 0, 0), tete=(10, 0, 0), queue1=(44, 34, 0), queue2=(2, 58, 0), queue3=(0, 62, 0))
    couche = assis(OS, PIEDS, 2, .128, .06, z_ar=.09, canon=-86, cou1=(-12, 0, 0), tete=(8, 0, 0), queue1=(-14, 30, 0), queue2=(-2, 56, 0), queue3=(0, 62, 0))
    for c in "gd": couche[f"av3_{c}"] = (0, 0, 0); couche[f"av2_{c}"] = (-92, 0, 0); couche[f"av1_{c}"] = (10, 0, 0)
    marche = allure(OS, PIEDS, 20, .15, .62, (.018, .016), {"ar_g": 0, "av_g": .23, "ar_d": .5, "av_d": .73}, {}, av=(-12, 28, 54), ar=(-8, 26, 44), corps=lambda u: {"place": (0, -.004 + .002 * np.cos(4 * np.pi * u), 0), "cou1": (12, 0, 0), "queue1": (58, 0, 5 * np.sin(2 * np.pi * u)), "queue2": (22, 0, 6 * np.sin(2 * np.pi * u)), "queue3": (-40, 0, 0)})
    ecrire("chat", s, robes, {"assis": pose, "couche": couche, "debout": {"queue1": (58, 0, 0), "queue2": (22, 0, 0), "queue3": (-40, 0, 0)}}, {"marche": marche}, long=.42, large=.12, vue=.32)


@espece
def ecureuil():
    """L'écureuil roux : la queue en panache au-dessus du dos, les pinceaux aux oreilles ; il file au tronc."""
    OS = quadrupede((0, .080, 0), (0, .082, -.02), (0, .092, .055), (0, .102, .075), (0, .115, .092), (0, .108, .10), (.012, .136, .086), [(0, .088, -.078), (0, .125, -.115), (0, .175, -.120)],
        [(.017, .080, .048), (.021, .052, .036), (.018, .026, .046)], [(.019, .082, -.045), (.028, .052, -.012), (.022, .030, -.060)]); PIEDS = {"av": (.018, 0, .050), "ar": (.022, 0, -.046)}
    s = Sculpture("ecureuil", OS, pas=.0016, triangles=(2200, 850, 280))
    s.tube("bassin", [(0, .082, -.072, .020, .023), (0, .084, -.045, .029, .033), (0, .080, -.005, .027, .029)]); s.tube("corps", [(0, .080, -.005, .027, .029), (0, .083, .035, .024, .027), (0, .092, .058, .018, .022)], fond=.01); s.boule("cou1", (0, .100, .068), (.018, .020, .020), fond=.01); s.boule("cou2", (0, .108, .078), (.017, .018, .017), fond=.008)
    s.boule("tete", (0, .118, .092), (.0205, .0205, .0225), fond=.008); s.boule("tete", (0, .112, .112), (.0115, .011, .014), fond=.010); s.boule("machoire", (0, .105, .104), (.010, .007, .012), fond=.006)
    pattes(s, OS, PIEDS, [(.010, .017), (.0085, .012), (.0068, .008), (.0055, .0062), (.0052, .0056), (.005, .0055), (.0055, .006), (.006, .0065)], [(.016, .027), (.0165, .026), (.011, .016), (.0072, .010), (.006, .007), (.0056, .006), (.006, .0065), (.0066, .007)], fond=.008, orteil=(.0072, .005, .012))
    q = s.part("queue", .0018, (420, 180, 60)); s.tube("queue1", [(0, .086, -.072, .009, .009), (0, .100, -.100, .017, .017), (0, .125, -.116, .023, .024)], part=q); s.tube("queue2", [(0, .125, -.116, .023, .024), (0, .150, -.122, .026, .027), (0, .175, -.120, .026, .026)], part=q, fond=.004); s.tube("queue3", [(0, .175, -.120, .026, .026), (0, .205, -.122, .022, .022), (0, .222, -.142, .014, .014), (0, .222, -.160, .004, .004)], part=q, fond=.004)
    s.tube("oreille_g", [(.011, .134, .086, .0065, .004), (.0135, .147, .084, .004, .003), (.0150, .163, .081, .0008, .0008)], miroir=True, part=s.part("oreille", .0012, (90, 40, 16))); s.boule("tete", (.0175, .122, .101), (.004, .0055, .0055), miroir=True, part=s.part("oeil", .0009, (50, 24, 0)))
    s.zone("ventre", lambda p: np.where(p[:, 2] > .088, .108 - p[:, 1], .070 + .30 * np.maximum(0, p[:, 2] - .02) - p[:, 1] - 1.6 * np.maximum(0, np.abs(p[:, 0]) - .011) - 2 * np.maximum(0, -.05 - p[:, 2]) - 3 * np.maximum(0, .055 - p[:, 1]))); s.zone("nez", lambda p: .0042 - np.linalg.norm(p - [0, .1145, .1265], axis=1))
    robes = {"roux": dict(robe="#B5532A", ventre="#F2E7D6", nez="#3A2420", queue="#A9491F", oreille="#8E3E1E", oeil="#120C0A"), "brun": dict(robe="#6E4632", ventre="#EADFCE", nez="#2A1C18", queue="#5E3A28", oreille="#4E3022", oeil="#0E0A08")}
    pose = assis(OS, PIEDS, 52, .003, 0, z_ar=.078, canon=-54, cou1=(28, 0, 0), tete=(18, 0, 0), queue1=(38, 0, 0), queue2=(4, 0, 0), queue3=(-4, 0, 0))
    for c in "gd": pose[f"av1_{c}"] = (34, 0, 0); pose[f"av2_{c}"] = (-78, 0, 14 if c == "d" else -14); pose[f"av3_{c}"] = (-24, 0, 0)
    def file(u): c = np.cos(2 * np.pi * (u - .05)); return {"place": (0, .014 + .012 * np.sin(4 * np.pi * u), 0), "corps": (-3 - 12 * c, 0, 0), "bassin": (24 * c + 4, 0, 0), "cou1": (4 + 8 * c, 0, 0), "queue1": (-46 - 8 * c, 0, 0), "queue2": (-12 - 10 * c, 0, 0), "queue3": (10 - 10 * c, 0, 0)}
    bond = allure(OS, PIEDS, 16, .10, .30, (.022, .020), {"av_g": .44, "av_d": .48, "ar_g": .94, "ar_d": .97}, {}, av=(-28, 44, 80), ar=(-22, 50, 66), corps=file)
    ecrire("ecureuil", s, robes, {"assis": pose, "debout": {"queue1": (-34, 0, 0), "queue2": (-10, 0, 0)}}, {"bond": bond}, long=.24, large=.07, vue=.2, doux=.009)


@espece
def herisson():
    """Le hérisson : la nuit, au bord du chemin ; un dôme de piquants qui trottine, le nez au sol."""
    OS = quadrupede((0, .07, 0), (0, .072, -.03), (0, .068, .06), (0, .062, .08), (0, .058, .095), (0, .048, .10), (.020, .082, .092), [(0, .06, -.11), (0, .05, -.118), (0, .045, -.12)],
        [(.032, .055, .045), (.034, .038, .038), (.032, .020, .044)], [(.034, .055, -.055), (.036, .038, -.045), (.034, .022, -.062)]); PIEDS = {"av": (.032, 0, .048), "ar": (.034, 0, -.055)}
    s = Sculpture("herisson", OS, pas=.0018, triangles=(1100, 420, 160)); s.tube("corps", [(0, .060, -.09, .038, .032), (0, .062, -.03, .052, .042), (0, .058, .04, .046, .038), (0, .056, .075, .032, .030)])
    s.tube("tete", [(0, .060, .085, .029, .029), (0, .054, .112, .020, .021), (0, .049, .138, .0095, .010), (0, .049, .150, .006, .006)], fond=.012); pattes(s, OS, PIEDS, [(.012, .014), (.011, .013), (.010, .011), (.009, .009), (.008, .008), (.0075, .0075), (.0075, .008), (.008, .009)], [(.013, .016), (.012, .015), (.010, .012), (.009, .010), (.008, .009), (.0075, .0075), (.0075, .008), (.008, .009)], fond=.008, orteil=(.009, .005, .013))
    d = s.part("piquants", .0018, (2100, 800, 200)); s.tube("corps", [(0, .070, -.105, .034, .030), (0, .078, -.05, .056, .050), (0, .078, .015, .056, .050), (0, .074, .065, .040, .036)], part=d)
    i = np.arange(150) + .5; h = 1 - 2 * i / 150; a = np.pi * (1 + 5 ** .5) * i; r = np.sqrt(1 - h * h)
    for x, y, z in zip(r * np.cos(a), r * np.sin(a), h):
        if x < -.05 or y < -.30: continue
        c = np.array([x * .052, .078 + y * .048, z * .095 - .02]); n = un(np.array([x, y * 1.1, z * .6 - .55])); s.tube("corps", [(*(c - n * .004), .0062, .0062), (*(c + n * .021), .0008, .0008)], courber=False, miroir=x > .05, fond=.002, part=d)
    s.boule("oreille_g", (.021, .082, .096), (.009, .009, .004), miroir=True, part=s.part("oreille", .0014, (60, 26, 0))); s.boule("tete", (.0155, .063, .118), (.0035, .0045, .0045), miroir=True, part=s.part("oeil", .0009, (40, 20, 0))); s.boule("tete", (0, .051, .155), (.0055, .0050, .0050), part=s.part("truffe", .001, (50, 24, 0)))
    s.zone("masque", lambda p: np.minimum(p[:, 2] - .092, p[:, 1] - .030)); robes = {"brun": dict(robe="#B79A78", masque="#9A7756", piquants="#957B5C", oreille="#8A6A4E", oeil="#0E0A09", truffe="#1A1313")}
    marche = allure(OS, PIEDS, 16, .055, .6, (.008, .008), {"ar_g": 0, "av_g": .25, "ar_d": .5, "av_d": .75}, {}, av=(-10, 20, 40), ar=(-8, 20, 36), corps=lambda u: {"corps": (0, 0, 3 * np.sin(2 * np.pi * u)), "tete": (6 + 3 * np.cos(4 * np.pi * u), 0, 0)})
    ecrire("herisson", s, robes, {"debout": {}, "renifle": {"cou1": (14, 0, 0), "tete": (12, 0, 0)}}, {"marche": marche}, long=.26, large=.13, vue=.2, doux=.012)


@espece
def marmotte():
    """La marmotte : là-haut, près du col, debout devant son terrier ; elle siffle, et disparaît."""
    OS = quadrupede((0, .13, 0), (0, .135, -.05), (0, .15, .125), (0, .165, .165), (0, .18, .195), (0, .165, .21), (.034, .215, .185), [(0, .13, -.20), (0, .11, -.27), (0, .095, -.33)],
        [(.05, .13, .10), (.058, .085, .08), (.052, .040, .095)], [(.05, .13, -.12), (.068, .085, -.07), (.056, .045, -.14)]); PIEDS = {"av": (.052, 0, .10), "ar": (.056, 0, -.115)}
    s = Sculpture("marmotte", OS, pas=.0036, triangles=(2400, 900, 300)); s.tube("bassin", [(0, .13, -.175, .055, .058), (0, .135, -.11, .092, .088), (0, .135, -.02, .092, .088)]); s.tube("corps", [(0, .135, -.02, .092, .088), (0, .135, .07, .078, .080), (0, .148, .13, .058, .064)], fond=.03); s.tube("cou1", [(0, .150, .13, .056, .060), (0, .172, .175, .050, .052)], fond=.03)
    s.boule("tete", (0, .187, .20), (.047, .044, .052), fond=.02); s.boule("tete", (0, .172, .245), (.028, .026, .028), fond=.02); s.boule("machoire", (0, .158, .222), (.030, .018, .032), fond=.015)
    pattes(s, OS, PIEDS, [(.032, .044), (.027, .034), (.021, .025), (.018, .020), (.016, .017), (.015, .016), (.016, .017), (.018, .019)], [(.040, .058), (.040, .054), (.030, .038), (.020, .026), (.017, .020), (.016, .017), (.017, .018), (.019, .020)], fond=.022, orteil=(.020, .013, .030))
    s.tube("queue1", [(0, .13, -.185, .026, .026), (0, .11, -.27, .030, .030)], fond=.02); s.tube("queue2", [(0, .11, -.27, .030, .030), (0, .095, -.35, .024, .024)], fond=.01); s.boule("oreille_g", (.040, .220, .186), (.014, .013, .006), miroir=True, part=s.part("oreille", .002, (60, 26, 0))); s.boule("tete", (.036, .200, .232), (.007, .0095, .0095), miroir=True, part=s.part("oeil", .0018, (50, 24, 0)))
    s.zone("ventre", lambda p: np.where(p[:, 2] > .17, .165 - p[:, 1], .11 - p[:, 1] - 1.0 * np.maximum(0, np.abs(p[:, 0]) - .05))); s.zone("truffe", lambda p: .012 - np.linalg.norm(p - [0, .184, .273], axis=1)); s.zone("museau", lambda p: .034 - np.linalg.norm(p - [0, .170, .262], axis=1)); s.zone("bout", lambda p: -.29 - p[:, 2])
    robes = {"brune": dict(robe="#8C6A49", ventre="#C79A62", truffe="#1C1413", museau="#D9CDBB", bout="#3A2A22", oreille="#6E5138", oeil="#120C0A")}
    guet = {"place": (0, .080, -.06), "corps": (-78, 0, 0), "cou1": (38, 0, 0), "cou2": (18, 0, 0), "tete": (22, 0, 0), "av1_g": (82, 0, 0), "av1_d": (82, 0, 0), "av2_g": (-76, 0, 0), "av2_d": (-76, 0, 0), "av3_g": (50, 0, 0), "av3_d": (50, 0, 0), "queue1": (62, 0, 0), "queue2": (14, 0, 0)}
    for i in (0, 1): guet = pied(OS, PIEDS, guet, "ar", i, .135, .004, -52)
    course = allure(OS, PIEDS, 16, .16, .36, (.035, .03), {"av_g": .42, "av_d": .52, "ar_g": .92, "ar_d": .98}, {}, av=(-24, 40, 70), ar=(-18, 42, 56), corps=lambda u: {"place": (0, .012, 0), "corps": (-8 * np.cos(2 * np.pi * (u - .05)), 0, 0), "bassin": (14 * np.cos(2 * np.pi * (u - .05)), 0, 0)})
    ecrire("marmotte", s, robes, {"debout": {}, "guet": guet, "broute": {"cou1": (22, 0, 0), "tete": (22, 0, 0)}}, {"course": course}, long=.5, large=.2, vue=.35)


import vie_quatre_pattes, vie_oiseaux, vie_engins  # noqa: E402,F401

if __name__ == "__main__":
    for n in sys.argv[1:] or ESPECES: t = time.time(); ESPECES[n](); print(f"{'':12} {time.time() - t:.1f} s")
