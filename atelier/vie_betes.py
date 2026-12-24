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
espece = lambda f: ESPECES.setdefault(f.__name__, f)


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
    A = {k: {"n": len(L), "pas": round(m, 4), "q": serrer(Q, (v := nombres(L)), v.shape[1])} for k, (L, m) in allures.items()}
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
def mouton():
    """Le mouton : une boule de laine sur quatre pattes fines. Les races d'ici : la rava, blanche ; la bizet, à tête noire ; la noire du Velay."""
    OS = quadrupede((0, .50, 0), (0, .52, -.12), (0, .56, .27), (0, .64, .40), (0, .72, .49), (0, .665, .53), (.055, .745, .475), [(0, .60, -.42), (0, .50, -.47), (0, .42, -.47)],
        [(.10, .48, .24), (.10, .34, .20), (.095, .185, .215)], [(.09, .50, -.26), (.11, .34, -.20), (.095, .215, -.33)]); PIEDS = {"av": (.095, 0, .215), "ar": (.095, 0, -.305)}; MUSEAU = (0, .60, .69)
    s = Sculpture("mouton", OS, pas=.0075, triangles=(3600, 1300, 380))
    s.tube("bassin", [(0, .53, -.40, .13, .15), (0, .52, -.24, .185, .20), (0, .505, -.08, .20, .215)], carre=2.3); s.tube("corps", [(0, .505, -.08, .20, .215), (0, .505, .10, .195, .215), (0, .535, .26, .15, .19)], carre=2.3, fond=.05)
    s.tube("cou1", [(0, .56, .28, .125, .15), (0, .64, .40, .095, .115)], fond=.07); s.tube("cou2", [(0, .64, .40, .09, .11), (0, .70, .47, .07, .08)], fond=.05)
    i = np.arange(90) + .5; h = 1 - 2 * i / 90; a = np.pi * (1 + 5 ** .5) * i; r = np.sqrt(1 - h * h)   # la laine : des boucles semées sur tout le corps
    for x, y, z in zip(r * np.cos(a), r * np.sin(a), h):
        if x < -.02: continue
        w = .195 - .05 * abs(z) ** 3; p = (x * w, .525 + y * (w + .015) + .02 * z, z * .43 - .07); s.boule("corps" if p[2] > -.12 else "bassin", p, .062, miroir=x > .02, fond=.028)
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
    ecrire("mouton", s, robes, {"debout": {}, "brouter": basse, "couche": couche}, {"marche": marche}, long=1.1, large=.42, doux=.05)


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
    s.zone("liste", lambda p: np.minimum(np.minimum(.030 - np.abs(p[:, 0]), (p - [0, 1.63, 1.13]) @ [0, .75, .66] - .035), 1.72 - p[:, 1]) * (p[:, 2] > 1))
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
    s.zone("ventre", lambda p: .475 - p[:, 1] + .10 * np.clip(.35 - np.abs(p[:, 2]), -.2, .1) - 3 * np.maximum(0, np.abs(p[:, 2] + .02) - .20)); s.zone("miroir", lambda p: 1 - np.sqrt((p[:, 0] / .075) ** 2 + ((p[:, 1] - .635) / .095) ** 2 + ((p[:, 2] + .455) / .085) ** 2)); s.zone("sabot", lambda p: .030 - p[:, 1])
    s.zone("truffe", lambda p: .021 - np.linalg.norm((p - [0, .866, .708]) * [.8, 1, .8], axis=1)); s.zone("menton", lambda p: .016 - np.linalg.norm((p - [0, .838, .672]) * [.6, 1, .5], axis=1))
    robes = {"ete": dict(robe="#B4662E", ventre="#D9AE7E", miroir="#F4EBDA", sabot="#2A2020", truffe="#1E1716", menton="#F1E6D4", oreille="#9A5628", bois="#7A5A3E", oeil="#120D0C"), "hiver": dict(robe="#83684F", ventre="#B09A80", miroir="#F6F0E4", sabot="#2A2220", truffe="#1E1716", menton="#EFE6D8", oreille="#6E5844", bois="#6E5846", oeil="#120D0C")}
    basse = tete_basse(OS, PIEDS, MUSEAU, (.04, .62), 42, av=(.10, -.06), ar=(-.03, .04), corps=5); alerte = {"cou1": (-10, 0, 0), "cou2": (-6, 0, 0), "tete": (12, 0, 0)}
    marche = allure(OS, PIEDS, 20, .36, .62, (.06, .05), {"ar_g": 0, "av_g": .23, "ar_d": .5, "av_d": .73}, {}, av=(-12, 26, 50), ar=(-8, 26, 44), corps=lambda u: {"place": (0, -.012 + .006 * np.cos(4 * np.pi * u), 0), "cou1": (10 + 5 * np.cos(4 * np.pi * u), 0, 0), "tete": (-6 - 4 * np.cos(4 * np.pi * u), 0, 0)})
    def vole(u): h = np.sin(np.pi * np.clip((u - .30) / .52, 0, 1)); return {"place": (0, -.03 + .26 * h, 0), "corps": (-10 * np.cos(2 * np.pi * (u - .30)), 0, 0), "bassin": (10 * np.sin(2 * np.pi * (u - .15)), 0, 0), "cou1": (6 + 8 * np.cos(2 * np.pi * (u - .30)), 0, 0), "oreille_g": (-20, 0, 0), "oreille_d": (-20, 0, 0)}
    bond = allure(OS, PIEDS, 24, .52, .24, (.34, .36), {"av_g": .82, "av_d": .90, "ar_g": .08, "ar_d": .12}, {}, av=(-20, 40, 96), ar=(-20, 44, 74), corps=vole)
    ecrire("chevreuil", s, robes, {"debout": {}, "brouter": basse, "alerte": alerte}, {"marche": marche, "bond": bond}, long=1.05, large=.3)


if __name__ == "__main__":
    for n in sys.argv[1:] or ESPECES: t = time.time(); ESPECES[n](); print(f"{'':12} {time.time() - t:.1f} s")
