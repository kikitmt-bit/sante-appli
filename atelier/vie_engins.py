"""Ce qui passe au loin, et que l'on ne voit pas à chaque sortie : l'autorail du viaduc, le tracteur, les rameurs du club, les montgolfières, les parapentes. Aucune marque, aucun numéro.
    python atelier/vie_betes.py autorail tracteur aviron rameur ballon parapente
Même pâte que les bêtes, avec des boîtes et des roues en plus. Un engin avance vers +z ; les rameurs aussi avancent vers +z, en regardant vers l'arrière, comme en vrai."""
import numpy as np
from scipy.optimize import least_squares
from vie_betes import ecrire, espece
from vie_gestes import plier
from vie_sculpture import Sculpture

RIEN = {"debout": {}}


@espece
def autorail():
    """un vieil autorail rouge et crème, son poste de conduite en bosse sur le toit : 21 m ; y = 0 : le dessus des rails"""
    s = Sculpture("autorail", {"corps": (None, (0, 1, 0))}, pas=.085, triangles=(900, 480, 260), lisse=.12); s.boite("corps", (0, 2.13, 0), (1.48, 1.30, 10.6), .34); s.boite("corps", (0, 3.30, 0), (1.18, .30, 10.1), .26, fond=.25)
    s.boite("corps", (0, 3.78, 3.4), (.98, .42, 1.25), .22, fond=.06); b = s.part("chassis", .07, (420, 220, 120)); s.boite("corps", (0, .62, 0), (1.25, .26, 9.6), .08, part=b)
    for z in (-7.2, 7.2): s.boite("corps", (0, .46, z), (1.22, .34, 1.55), .10, part=b)
    Z = np.r_[-9.35:-4.55:4j, -1.95:9.35:8j]; X = [((0, 1, 0), 2.22), ((0, 1, 0), 3.02), ((0, 1, 0), 3.67), ((0, 1, 0), 4.05)] + [((0, 0, 1), z + e, lambda p: (p[:, 1] > 2.22) & (p[:, 1] < 3.02) & (np.abs(p[:, 0]) > 1.3)) for z in Z for e in (-.58, .58)] + [((1, 0, 0), x, lambda p: (p[:, 1] > 2.22) & (p[:, 1] < 3.02) & (np.abs(p[:, 2]) > 10.3)) for x in (-1.12, -.06, .06, 1.12)]
    VITRES = (X, lambda p: np.where(p[:, 1] < 3.1, (p[:, 1] > 2.22) & (p[:, 1] < 3.02) & np.where(np.abs(p[:, 2]) > 10.3, (np.abs(p[:, 0]) < 1.12) & (np.abs(p[:, 0]) > .06), (np.abs(p[:, 2, None] - Z) < .58).any(1) & (np.abs(p[:, 0]) > 1.3)), (p[:, 1] > 3.67) & (p[:, 1] < 4.05) & (np.hypot(p[:, 0] / .9, (p[:, 2] - 3.4) / 1.15) > .85)))
    f = s.part("feu", .04, (90, 40, 16)); [s.boite("corps", (x, 1.45, z), (.13, .13, .05), .05, part=f) for x in (-.95, .95) for z in (-10.6, 10.6)]
    for n, a, o in (("bas", 1.98, -1), ("jupe", 1.02, -1), ("toit", 3.28, 1)): s.decoupe(n, [((0, 1, 0), a)], lambda p, a=a, o=o: (p[:, 1] - a) * o > 0)
    s.decoupe("lampe", *VITRES)
    ecrire("autorail", s, {"creme": dict(robe="#E9DDBE", bas="#A63A31", toit="#8E9296", jupe="#4A4540", chassis="#2F2E33", lampe="#3C4C5C", feu="#F6EBC4")}, RIEN, {"roule": ([{}, {}], 10.)}, long=0, large=0, vue=8, rayon=11)


@espece
def tracteur():
    """un tracteur, sa cabine au toit clair, et un plateau de balles rondes derrière (Kiki, 25/12 : le premier était « à revoir »)"""
    Zb = (-3.50, -4.72, -5.94); OS = {"corps": (None, (0, .8, 0)), "roue_ar": ("corps", (0, .88, -.95)), "roue_av": ("corps", (0, .56, 1.42)), "remorque": ("corps", (0, .8, -2.1)), "roue_re": ("remorque", (0, .46, -5.2))}; s = Sculpture("tracteur", OS, pas=.032, triangles=(1100, 520, 220), lisse=.12); OS["roue_rf"] = ("remorque", (0, .46, -4.15)); s.noms = list(OS)
    s.boite("corps", (0, 1.38, 1.12), (.40, .33, 1.08), .15, tourne=(4, 0, 0)); s.boite("corps", (0, 1.24, -.62), (.52, .30, .78), .10, fond=.04)
    for x in (-1, 1): s.tube("corps", [(x * .93, 1.12, -1.86, .25, .035), (x * .93, 1.66, -1.58, .27, .035), (x * .93, 1.84, -1.02, .27, .035), (x * .93, 1.74, -.46, .27, .035), (x * .93, 1.42, -.08, .25, .035)], carre=6, fond=.02)
    m = s.part("montant", .03, (900, 420, 130)); s.boite("corps", (0, .92, .75), (.26, .24, 1.15), .06, part=m); s.boite("corps", (0, .56, 1.42), (.72, .06, .07), .03, part=m)
    v = s.part("vitre", .035, (260, 130, 50)); s.boite("corps", (0, 2.02, -.62), (.66, .54, .74), .07, part=v)
    for x in (-.66, .66):
        for z, d in ((-1.34, 0), (-.50, 0), (.10, -7)): s.boite("corps", (x, 2.02, z), (.055, .56, .05), .02, tourne=(d, 0, 0), part=m)
    s.tube("corps", [(.27, 1.6, 1.30, .06, .06), (.27, 2.18, 1.30, .06, .06), (.27, 2.36, 1.20, .05, .05)], part=m); o = s.part("toit", .03, (240, 120, 50)); s.boite("corps", (0, 2.62, -.60), (.78, .085, .92), .07, part=o)
    f = s.part("feu", .025, (120, 50, 0)); [s.boite("corps", (x, 1.45, 2.17), (.09, .07, .05), .03, part=f) for x in (-.24, .24)]; p = s.part("pneu", .04, (800, 380, 150)); j = s.part("jante", .032, (420, 190, 70))
    for x in (-1, 1):
        s.roue("roue_ar", (x * .94, .88, -.95), .24, .88, .10, part=p); s.roue("roue_av", (x * .80, .56, 1.42), .17, .56, .07, part=p); s.roue("roue_ar", (x * 1.00, .88, -.95), .21, .47, .05, part=j); s.roue("roue_av", (x * .84, .56, 1.42), .15, .29, .04, part=j); [(s.roue(o, (x * .86, .46, z), .13, .46, .05, part=p), s.roue(o, (x * .89, .46, z), .12, .25, .04, part=j)) for o, z in (("roue_re", -5.2), ("roue_rf", -4.15))]
    # le plateau : un plancher mince sur deux longerons, une ridelle à barreaux à chaque bout, un timon en flèche ; six balles rondes, quatre par-dessus
    b = s.part("bois", .036, (260, 130, 60)); s.boite("remorque", (0, 1.05, -4.72), (1.10, .045, 2.16), .02, part=b); c = s.part("chassis", .030, (900, 400, 130)); [s.boite("remorque", (x, .93, -4.72), (.05, .075, 2.10), .02, part=c) for x in (-.55, .55)]
    for x in (-1, 1): s.tube("remorque", [(x * .50, .90, -2.75, .045, .045), (x * .05, .74, -1.95, .045, .045)], part=c, carre=6)
    for z in (-6.84, -2.60):
        for x in (-1.0, 0, 1.0): s.boite("remorque", (x, 1.62, z), (.035, .60, .035), .015, part=c)
        for y in (1.40, 1.80, 2.19): s.boite("remorque", (0, y, z), (1.03, .035, .03), .015, part=c)
    g = s.part("foin", .040, (2100, 760, 230)); [s.roue("remorque", (x * .515, 1.70, z), .485, .60, .09, part=g) for x in (-1, 1) for z in Zb]; [s.roue("remorque", (x * .515, 2.74, z), .485, .60, .09, part=g) for x in (-1, 1) for z in (-4.11, -5.33)]
    s.zone("calandre", lambda q: np.minimum(q[:, 2] - 2.06, .30 - np.abs(q[:, 0]))); s.zone("filet", lambda q: np.minimum(np.minimum(.035 - np.abs(q[:, 1] - 1.33 + (q[:, 2] - 1.1) * .07), np.abs(q[:, 0]) - .36), q[:, 2] - .15))
    s.zone("paille", lambda q: np.abs(np.abs(q[:, 0]) - .515) - .435, ("foin",))
    ecrire("tracteur", s, {k: dict(robe=c, calandre="#2B2C31", filet="#EFE6D2", toit="#EFE6D2", vitre="#4E7186", montant="#2C2C32", feu="#F7EBC2", pneu="#2F2E33", jante=d, bois="#8A6B4A", chassis="#5C5A5E", foin="#C9A24C", paille="#E2C679") for k, c, d in (("rouge", "#B5392B", "#EADFC6"), ("bleu", "#2F68AC", "#EADFC6"), ("orange", "#CF7329", "#EFE6D2"))}, RIEN, {"roule": ([{}, {}], 10.)}, long=0, large=0, vue=2.2, rayon=4)


@espece
def aviron():
    """la coque : 9,6 m, très fine, ses portants ; y = 0 : la surface de l'eau"""
    s = Sculpture("aviron", {"corps": (None, (0, .05, 0))}, pas=.026, triangles=(420, 220, 110), lisse=.5); s.tube("corps", [(0, .16, -4.8, .02, .03), (0, .10, -3.6, .13, .11), (0, .09, -1.6, .25, .16), (0, .09, 0, .28, .17), (0, .09, 1.6, .25, .16), (0, .10, 3.6, .13, .11), (0, .17, 4.8, .015, .025)], carre=2.6)
    s.zone("pont", lambda p: p[:, 1] - .175); s.zone("liston", lambda p: np.minimum(p[:, 1] - .125, .175 - p[:, 1])); b = s.part("boule", .012, (50, 20, 0)); s.boule("corps", (0, .18, 4.86), .045, part=b)
    ecrire("aviron", s, {"club": dict(robe="#F1ECDD", pont="#F6F2E6", liston="#B23A34", boule="#F2F0EA"), "bois": dict(robe="#B5763E", pont="#E4C48E", liston="#7A4A28", boule="#F2F0EA"), "bleu": dict(robe="#2F5C8E", pont="#E9EEF0", liston="#F1ECDD", boule="#F2F0EA")}, RIEN, {"glisse": ([{}, {}], 10.)}, long=0, large=0, vue=3, rayon=5)


@espece
def rameur():
    """un rameur et ses deux avirons, à asseoir dans la coque (z : là où il se trouve). Il regarde vers l'arrière, pousse sur les jambes, se redresse, tire ; puis il revient en glissant"""
    B = 40.   # le siège glisse : il tourne autour d'un point très loin dessous
    OS = {"corps": (None, (0, 0, 0)), "siege": ("corps", (0, -B, 0)), "dos": ("siege", (0, .30, 0)), "tete": ("dos", (0, .84, 0))}
    for c, x in (("_g", 1), ("_d", -1)): OS |= {"bras1" + c: ("dos", (.17 * x, .76, 0)), "bras2" + c: ("bras1" + c, (.17 * x, .49, 0)), "jambe1" + c: ("siege", (.08 * x, .29, 0)), "jambe2" + c: ("jambe1" + c, (.08 * x, .29, -.44)), "rame" + c: ("corps", (.80 * x, .34, -.42))}
    s = Sculpture("rameur", OS, pas=.012, triangles=(700, 340, 150), lisse=.8); s.tube("dos", [(0, .30, 0, .15, .11), (0, .48, 0, .135, .10), (0, .68, 0, .17, .115), (0, .79, 0, .13, .08)]); s.boule("siege", (0, .29, 0), (.165, .11, .14), fond=.05)
    p = s.part("peau", .010, (620, 300, 130)); s.tube("tete", [(0, .80, 0, .05, .05), (0, .90, -.005, .05, .05)], part=p); s.boule("tete", (0, 1.00, -.01), (.082, .115, .10), part=p, fond=.02)
    s.tube("bras1_g", [(.17, .76, 0, .048, .048), (.17, .49, 0, .038, .038)], miroir=True, part=p, courber=False, fond=.02); s.tube("bras2_g", [(.17, .49, 0, .038, .036), (.17, .24, 0, .028, .026)], miroir=True, part=p, courber=False, fond=.02)
    s.tube("jambe1_g", [(.08, .29, 0, .075, .075), (.08, .29, -.44, .052, .052)], miroir=True, part=p, courber=False, fond=.03); s.tube("jambe2_g", [(.08, .29, -.44, .052, .052), (.08, .29, -.86, .036, .036)], miroir=True, part=p, courber=False, fond=.02)
    k = s.part("casquette", .010, (120, 60, 30)); s.boule("tete", (0, 1.055, -.008), (.092, .075, .108), part=k); s.boule("tete", (0, 1.035, -.115), (.065, .010, .055), part=k); r = s.part("rame", .011, (160, 90, 44)); u = s.part("pelle", .012, (90, 44, 22))
    s.tube("rame_g", [(.09, .40, -.42, .018, .018), (.80, .34, -.42, .021, .021), (2.35, .10, -.42, .019, .019)], miroir=True, part=r, courber=False); s.tube("rame_g", [(2.30, .108, -.42, .03, .012), (2.45, .085, -.42, .09, .013), (2.78, .03, -.42, .10, .012)], miroir=True, part=u, courber=False)
    s.tube("corps", [(-.80, .30, -.42, .013, .013), (-.27, .20, -.32, .013, .013), (.27, .20, -.32, .013, .013), (.80, .30, -.42, .013, .013)], courber=False, part=r); s.zone("short", lambda q: .37 - q[:, 1]); s.zone("bande", lambda q: np.minimum(q[:, 1] - .56, .63 - q[:, 1])); s.zone("short", lambda q: np.where((q[:, 1] > .1) & (q[:, 1] < .42) & (np.abs(q[:, 0]) < .165), q[:, 2] + .26, -1), ["peau"])
    lie = lambda t: t * t * (3 - 2 * t); f = lambda t, a, b: lie(np.clip((t - a) / (b - a), 0, 1)); poses = []; x0 = np.zeros(8)
    for i in range(24):   # t : 0 à .42, dans l'eau ; puis le retour, plus lent
        t = i / 24; tire = f(t, 0, .34) if t < .42 else 1 - f(t, .56, 1.); buste = f(t, .12, .40) if t < .44 else 1 - f(t, .50, .74); bras = f(t, .25, .42) if t < .45 else 1 - f(t, .46, .60); angle = -(52 - 88 * (f(t, 0, .42) if t < .42 else 1 - f(t, .44, 1.)))
        recul = .10 - .50 * tire if False else -.34 + .44 * tire; haut = 0. if t < .42 else 9 * np.sin(np.pi * (t - .42) / .58) ** .7; plat = 0. if t < .42 else 84 * (f(t, .42, .48) - f(t, .90, 1.))
        q = {"siege": (np.degrees(recul / (B + .3)), 0, 0), "dos": (-26 + 46 * buste - np.degrees(0), 0, 0), "tete": (16 - 30 * buste, 0, 0)}
        for c, x in (("_g", 1), ("_d", -1)): q["rame" + c] = (0, x * angle, x * haut)
        def erreur(v, c="_g", x=1):
            w = dict(q); w["bras1" + c] = (v[0] * 60, v[1] * 60, v[2] * 60); w["bras2" + c] = (v[3] * 60, 0, 0); w["jambe1" + c] = (v[4] * 60, 0, 0); w["jambe2" + c] = (v[5] * 60, 0, 0); M = plier(OS, w); au = lambda o, p: (M[o] @ np.r_[p, 1.])[:3]
            main, poignee = au("bras2" + c, (.17 * x, .22, 0)), au("rame" + c, (.13 * x, .397, -.42)); pied, cale = au("jambe2" + c, (.08 * x, .29, -.86)), np.array([.08 * x, .20, -.66]); return np.r_[(main - poignee) * 6, (pied - cale)[1:] * 6, .06 * v[:3], .5 * min(0, v[3]), .5 * max(0, v[5]), .2 * v[2]]
        def faire(v, c, x): q["bras1" + c] = tuple(v[:3] * 60 * np.array([1, x, x])); q["bras2" + c] = (v[3] * 60, 0, 0); q["jambe1" + c] = (v[4] * 60, 0, 0); q["jambe2" + c] = (v[5] * 60, 0, 0)
        if i == 0: x0 = np.array([1., 0, 0, .2, .8, -1.8, 0, 0.])
        S = least_squares(erreur, x0); x0 = S.x; [faire(S.x, c, x) for c, x in (("_g", 1), ("_d", -1))]; poses.append(q); print(f"  {t:.2f} écart {np.abs(S.fun[:5]).max() / 6 * 100:.1f} cm", {k: round(v[0]) for k, v in q.items() if k.endswith("_g") or k == "dos"}) if i % 4 == 0 else None
    R = lambda m, b, c, p: dict(robe=m, bande=b, short="#24344F", peau=p, casquette=c, rame="#D9D2C2", pelle=b)
    ecrire("rameur", s, {"club": R("#F3EFE4", "#B23A34", "#F3EFE4", "#E3AE86"), "club2": R("#F3EFE4", "#B23A34", "#24344F", "#8C5A3C"), "marine": R("#2D466E", "#F3EFE4", "#F3EFE4", "#EBC09C")}, {"debout": poses[14]}, {"rame": (poses, -.40)}, long=0, large=0, vue=1.1, rayon=2.6)


@espece
def ballon():
    """une montgolfière : 24 m de haut, ses fuseaux de couleur, sa nacelle ; y = 0 : le fond de la nacelle"""
    s = Sculpture("ballon", {"corps": (None, (0, 0, 0))}, pas=.42, triangles=(700, 420, 230), lisse=.6); s.tube("corps", [(0, 6.4, 0, 1.5, 1.5), (0, 9.0, 0, 3.5, 3.5), (0, 12.0, 0, 6.3, 6.3), (0, 15.6, 0, 8.4, 8.4), (0, 17.2, 0, 8.2, 8.2)], fond=2.); s.boule("corps", (0, 16.0, 0), (8.7, 8.2, 8.7), fond=2.5)
    n = s.part("nacelle", .10, (60, 40, 24)); s.boite("corps", (0, .62, 0), (.75, .60, .75), .12, part=n); c = s.part("corde", .05, (90, 60, 0)); [s.tube("corps", [(x * .7, 1.2, z * .7, .045, .045), (x * 1.0, 5.4, z * 1.0, .045, .045)], part=c) for x in (-1, 1) for z in (-1, 1)]
    a = lambda p: np.arctan2(p[:, 0], p[:, 2]); s.decoupe("fuseau", [((np.cos(k * np.pi / 6), 0, -np.sin(k * np.pi / 6)), 0) for k in range(6)], lambda p: np.sin(6 * a(p)) > 0)
    s.decoupe("ceinture", [((0, 1, 0), 13.3), ((0, 1, 0), 15.1)], lambda p: np.abs(p[:, 1] - 14.2) < .9); s.decoupe("sommet", [((0, 1, 0), 22.4)], lambda p: p[:, 1] > 22.4); s.decoupe("jupe", [((0, 1, 0), 7.)], lambda p: p[:, 1] < 7)
    R = lambda a, b, c: dict(robe=a, fuseau=b, ceinture=c, sommet=b, jupe=c, nacelle="#8A6240", corde="#6B5A48"); ecrire("ballon", s, {"rouge": R("#D8543C", "#F2D9A2", "#8E2F2B"), "bleue": R("#3E79B4", "#F3EBD6", "#234A78"), "jaune": R("#EBB63F", "#D96B34", "#7C3A2A"), "verte": R("#5B9A6E", "#F0E2B4", "#2F5C4C")}, RIEN, {"vole": ([{}, {}], 10.)}, long=0, large=0, vue=11, rayon=13)


@espece
def parapente():
    """une aile de parapente et son pilote, minuscules près du sommet"""
    s = Sculpture("parapente", {"corps": (None, (0, 0, 0))}, pas=.10, triangles=(320, 180, 90), lisse=.5); s.tube("corps", [(-5.4, 6.25, -.15, .45, .09), (-4.2, 6.80, -.05, .95, .17), (-2.2, 7.42, .05, 1.2, .22), (0, 7.65, .1, 1.3, .24), (2.2, 7.42, .05, 1.2, .22), (4.2, 6.80, -.05, .95, .17), (5.4, 6.25, -.15, .45, .09)])
    p = s.part("pilote", .05, (120, 60, 30)); s.tube("corps", [(0, -.05, .30, .2, .16), (0, .0, -.15, .24, .24), (0, .5, -.25, .2, .18), (0, .85, -.2, .11, .12)], part=p); f = s.part("fil", .03, (90, 50, 0)); [s.tube("corps", [(x * .25, .5, -.05, .018, .018), (x * 3.6, 6.5, .05, .018, .018)], part=f) for x in (-1, 1)]
    s.zone("bout", lambda q: np.abs(q[:, 0]) - 2.9); ecrire("parapente", s, {"rouge": dict(robe="#E05A3F", bout="#F4EAD2", pilote="#30384A", fil="#5B6470"), "bleue": dict(robe="#3F86C0", bout="#F0C04E", pilote="#30384A", fil="#5B6470"), "jaune": dict(robe="#EFC24B", bout="#D9623B", pilote="#30384A", fil="#5B6470")}, RIEN, {"vole": ([{}, {}], 10.)}, long=0, large=0, vue=6, rayon=8)
