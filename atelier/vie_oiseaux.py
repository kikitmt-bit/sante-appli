"""Les oiseaux du décor : les mêmes outils que les bêtes (vie_betes.py), avec des ailes. Chacune existe deux fois, repliée sur le corps (pli) et ouverte (aile) ; le jeu n'en montre qu'une (« caches »)."""
import numpy as np
from vie_betes import cote, ecrire, espece, un
from vie_gestes import tendre
from vie_sculpture import Sculpture


def oiseau(corps, cou, tete, epaule, ailes, queue, hanche, cheville):
    """cou : une à trois articulations ; ailes : où l'aile se plie (x), à partir de l'épaule"""
    O = {"corps": (None, corps)}
    for i, p in enumerate(cou): O[f"cou{i + 1}"] = (f"cou{i}" if i else "corps", p)
    O["tete"] = (f"cou{len(cou)}", tete)
    for s in (0, 1):
        m = 1 - 2 * s; O["pli" + cote(s)] = ("corps", (epaule[0] * m, *epaule[1:]))
        for i, x in enumerate((epaule[0], *ailes)): O[f"aile{i + 1}{cote(s)}"] = ("corps" if i == 0 else f"aile{i}{cote(s)}", (x * m, *epaule[1:]))
        O["patte1" + cote(s)] = ("corps", (hanche[0] * m, *hanche[1:])); O["patte2" + cote(s)] = ("patte1" + cote(s), (cheville[0] * m, *cheville[1:]))
    O["queue"] = ("corps", queue); return O


PLIS, AILES = ["pli_g", "pli_d"], [f"aile{i}{c}" for i in (1, 2, 3) for c in ("_g", "_d")]


def aile(part, OS, L):
    """l'aile ouverte ; L : (x, y, z, demi-corde, demi-épaisseur) de l'épaule au bout, coupée là où elle se plie"""
    L = np.array(L, float); X = [OS[f"aile{i}_g"][1][0] for i in (1, 2, 3)] + [L[-1, 0]]
    for i in range(3):
        a, b = max(X[i], L[0, 0]), X[i + 1]; x = np.unique(np.r_[a, L[(L[:, 0] > a) & (L[:, 0] < b), 0], b]); part_i = [(q, *(np.interp(q, L[:, 0], L[:, k]) for k in range(1, 5))) for q in x]; v = dict(miroir=True, fond=.004, part=part, courber=False); SC.tube(f"aile{i + 1}_g", part_i, **v)


def battre(n, haut, amp, plie=.8, retard=.10, corps=.02, tangage=0., **reste):
    """un battement : l'aile descend tendue et remonte un peu repliée ; le corps va à l'opposé"""
    R = []
    for k in range(n):
        u = k / n; a = lambda d: np.cos(2 * np.pi * (u - d)); f = max(0, np.sin(2 * np.pi * (u - .52))); q = {"place": (0, -corps * a(.12), 0), "corps": (tangage + 2 * a(.2), 0, 0), **reste}
        for s in (0, 1): m = 1 - 2 * s; q["aile1" + cote(s)] = (4 * a(.25), 0, m * (haut + amp * a(0))); q["aile2" + cote(s)] = (6 * a(.25), -m * 16 * f * plie, m * (-haut * .5 + amp * .42 * a(retard) - 26 * f * plie)); q["aile3" + cote(s)] = (0, -m * 10 * f * plie, m * (amp * .46 * a(retard * 2) - 12 * f * plie))
        R.append(q)
    return R


def ouvertes(haut, coude=0, main=0, fleche=0, **reste):
    q = dict(reste)
    for s in (0, 1): m = 1 - 2 * s; q["aile1" + cote(s)] = (0, m * fleche, m * haut); q["aile2" + cote(s)] = (0, -m * fleche * 2.2, m * coude); q["aile3" + cote(s)] = (0, -m * fleche * .6, m * main)
    return q


def des_deux(q, nom, x, y=0, z=0):
    for s in (0, 1): m = 1 - 2 * s; q[nom + cote(s)] = (x, y * m, z * m)
    return q


SC = None
def sculpter(*a, **k):
    global SC; SC = Sculpture(*a, **k); return SC


@espece
def heron():
    """Le héron cendré : planté au bord de l'eau, le cou en S ; il s'envole lentement, le cou rentré, les pattes derrière."""
    OS = oiseau((0, .56, 0), [(0, .60, .13), (0, .73, .205), (0, .86, .165)], (0, .985, .175), (.055, .615, .07), (.36, .62), (0, .53, -.20), (.032, .50, -.02), (.034, .27, -.055))
    s = sculpter("heron", OS, pas=.006, triangles=(1700, 700, 240)); s.tube("corps", [(0, .50, -.22, .035, .035), (0, .525, -.13, .068, .072), (0, .56, 0, .080, .092), (0, .59, .10, .058, .072)], fond=.03)
    s.tube("cou1", [(0, .60, .12, .040, .052), (0, .665, .185, .027, .034), (0, .73, .205, .022, .026)], fond=.03); s.tube("cou2", [(0, .73, .205, .022, .026), (0, .80, .190, .019, .022), (0, .86, .165, .018, .021)], fond=.01); s.tube("cou3", [(0, .86, .165, .018, .021), (0, .93, .158, .018, .020), (0, .985, .175, .021, .022)], fond=.01)
    s.tube("tete", [(0, .990, .172, .023, .024), (0, .997, .205, .024, .024), (0, .990, .240, .016, .016)], fond=.012)
    s.tube("tete", [(0, .990, .235, .011, .013), (0, .980, .30, .007, .009), (0, .968, .375, .002, .002)], part=s.part("bec", .003, (90, 40, 18))); h = s.part("huppe", .003, (110, 50, 0)); s.tube("tete", [(0, 1.012, .20, .012, .010), (0, 1.012, .16, .013, .010), (0, .985, .10, .007, .006), (0, .955, .045, .002, .002)], part=h)
    s.boule("tete", (.0215, .999, .222), (.004, .006, .006), miroir=True, part=s.part("oeil", .0015, (40, 18, 0)))
    P = s.part("patte", .004, (420, 190, 70)); s.tube("patte1_g", [(.032, .52, -.02, .022, .030), (.033, .42, -.04, .011, .013), (.034, .27, -.055, .0085, .0085)], miroir=True, part=P); s.tube("patte2_g", [(.034, .27, -.055, .0085, .0085), (.034, .12, -.035, .0062, .0062), (.034, .012, -.02, .0065, .0065)], miroir=True, part=P, fond=.004); s.tube("patte2_g", [(.034, .008, -.06, .0055, .005), (.034, .010, -.02, .0065, .006), (.036, .008, .055, .005, .0045)], miroir=True, part=P, fond=.006); s.tube("patte2_g", [(.034, .010, -.02, .005, .005), (.060, .008, .035, .0045, .0045)], miroir=True, part=P, fond=.004)
    s.tube("pli_g", [(.050, .60, .085, .022, .045), (.070, .57, .0, .026, .072), (.055, .515, -.13, .020, .058), (.022, .465, -.25, .008, .020)], miroir=True, part=s.part("pli", .005, (320, 140, 50))); s.tube("queue", [(0, .53, -.19, .040, .016), (0, .505, -.30, .038, .009)], part=s.part("robe", .005, (70, 30, 12)))
    aile(s.part("aile", .0065, (620, 280, 100)), OS, [(.055, .615, .0, .115, .015), (.20, .615, -.005, .135, .013), (.36, .615, .0, .130, .012), (.50, .615, -.025, .115, .010), (.62, .615, -.05, .095, .009), (.76, .615, -.085, .062, .008), (.86, .615, -.12, .022, .007)])
    s.zone("cou", lambda p: p[:, 1] - .62 - .9 * np.maximum(0, .16 - p[:, 2])); s.zone("remige", lambda p: np.maximum(np.abs(p[:, 0]) - .60, -.055 + .06 * np.abs(p[:, 0]) - p[:, 2]), ["aile"]); s.zone("remige", lambda p: .505 + .18 * (p[:, 2] + .13) - p[:, 1], ["pli"]); s.zone("epaule", lambda p: p[:, 2] - .068, ["pli"])
    robes = {"cendre": dict(robe="#A3AFBC", cou="#E8E9E6", bec="#E0A03C", huppe="#23262E", oeil="#1A1714", patte="#8A7A5C", pli="#8593A3", remige="#343A46", epaule="#23262E", aile="#97A4B2"), "aigrette": dict(robe="#F5F4EE", cou="#F8F7F2", bec="#2C2A2C", huppe="#F5F4EE", oeil="#1A1714", patte="#2C2A2C", pli="#F2F1EA", remige="#ECEAE2", epaule="#F2F1EA", aile="#F5F4EE")}
    bout = (0, .968, .375); chaine = ("cou1", "cou2", "cou3")
    guette = {"corps": (16, 0, 0), "cou1": (24, 0, 0), "cou2": (22, 0, 0), "cou3": (-26, 0, 0), "tete": (-10, 0, 0), "patte1_g": (-16, 0, 0), "patte1_d": (-16, 0, 0)}
    pique = {"corps": (44, 0, 0), "place": (0, -.03, 0), "cou1": (50, 0, 0), "cou2": (34, 0, 0), "cou3": (-6, 0, 0), "tete": (-20, 0, 0), "patte1_g": (-44, 0, 0), "patte1_d": (-44, 0, 0)}
    repos = {"corps": (-14, 0, 0), "cou1": (-40, 0, 0), "cou2": (-46, 0, 0), "cou3": (96, 0, 0), "tete": (8, 0, 0), "patte1_g": (14, 0, 0), "patte1_d": (-52, 0, 0), "patte2_d": (118, 0, 0)}
    vol = dict(cou1=(46, 0, 0), cou2=(-96, 0, 0), cou3=(84, 0, 0), tete=(-32, 0, 0), patte1_g=(80, 0, 0), patte1_d=(80, 0, 0), patte2_g=(14, 0, 0), patte2_d=(14, 0, 0)); posees = ["debout", "guette", "pique", "repos"]
    ecrire("heron", s, robes, {"debout": {}, "guette": guette, "pique": pique, "repos": repos, "plane": ouvertes(6, -8, -4, 4, **vol)}, {"vol": (battre(20, 10, 34, corps=.05, **vol), -1.9)}, long=.7, large=.2, vue=.7, caches={**{k: AILES for k in posees}, "plane": PLIS})


@espece
def canard():
    """Le colvert : il flotte (y = 0 : la surface de l'eau), se tourne, plonge la tête, la queue en l'air."""
    OS = oiseau((0, .05, 0), [(0, .085, .13), (0, .135, .165)], (0, .185, .175), (.050, .105, .06), (.17, .30), (0, .085, -.17), (.035, .02, -.04), (.035, -.03, -.05))
    s = sculpter("canard", OS, pas=.0036, triangles=(1500, 620, 220)); s.tube("corps", [(0, .085, -.20, .022, .014), (0, .070, -.13, .062, .046), (0, .055, -.03, .080, .066), (0, .055, .07, .074, .066), (0, .070, .135, .046, .046)], fond=.02)
    s.tube("cou1", [(0, .080, .125, .036, .040), (0, .135, .165, .025, .027)], fond=.02); s.tube("cou2", [(0, .135, .165, .025, .027), (0, .185, .175, .026, .028)], fond=.01); s.boule("tete", (0, .200, .185), (.029, .030, .036), fond=.012)
    s.tube("tete", [(0, .196, .212, .013, .013), (0, .187, .245, .014, .007), (0, .184, .272, .012, .004)], part=s.part("bec", .002, (80, 36, 14))); s.boule("tete", (.0255, .208, .198), (.004, .0055, .0055), miroir=True, part=s.part("oeil", .0012, (40, 18, 0)))
    s.tube("pli_g", [(.056, .100, .085, .018, .026), (.074, .088, .0, .018, .040), (.052, .092, -.12, .016, .030), (.012, .108, -.21, .006, .010)], miroir=True, part=s.part("pli", .003, (300, 130, 50))); s.tube("queue", [(0, .088, -.17, .034, .012), (0, .100, -.25, .022, .006)], part=s.part("queue", .003, (70, 30, 12)))
    aile(s.part("aile", .0036, (420, 190, 70)), OS, [(.045, .105, .02, .058, .010), (.17, .105, .015, .062, .008), (.30, .105, .0, .050, .007), (.40, .105, -.02, .030, .006), (.46, .105, -.035, .009, .005)])
    s.zone("poitrail", lambda p: p[:, 2] - .062 - .5 * (p[:, 1] - .06)); s.zone("collier", lambda p: p[:, 1] - .118 - .35 * (.165 - p[:, 2])); s.zone("tete", lambda p: p[:, 1] - .134 - .35 * (.165 - p[:, 2])); s.zone("cul", lambda p: -.125 - p[:, 2])
    s.zone("miroir", lambda p: np.minimum(.030 - np.abs(p[:, 2] + .050), .078 - .10 * p[:, 2] - p[:, 1]), ["pli"]); s.zone("miroir", lambda p: np.minimum(-.012 - p[:, 2], .30 - np.abs(p[:, 0])), ["aile"])
    robes = {"male": dict(robe="#B9B7B0", poitrail="#6B3E2A", collier="#F0EEE6", tete="#1F6B4A", cul="#2A2728", bec="#D9B93C", oeil="#141110", pli="#9A938A", queue="#EDEAE2", aile="#9A8F82", miroir="#3C5FA8"), "femelle": dict(robe="#A5835C", poitrail="#94714C", collier="#94714C", tete="#A98A64", cul="#8A6946", bec="#C08A4A", oeil="#141110", pli="#7E5F41", queue="#B49872", aile="#84664A", miroir="#3C5FA8")}
    barbote = {"corps": (78, 0, 0), "place": (0, -.045, .02), "cou1": (20, 0, 0), "queue": (-20, 0, 0)}; boit = {"cou1": (44, 0, 0), "cou2": (24, 0, 0), "tete": (-24, 0, 0)}; dort = {"cou1": (-22, 0, 0), "cou2": (-30, 90, 0), "tete": (0, 78, 0)}
    vol = dict(cou1=(34, 0, 0), cou2=(26, 0, 0), tete=(-50, 0, 0)); ecrire("canard", s, robes, {"nage": {}, "barbote": barbote, "boit": boit, "dort": dort, "plane": ouvertes(8, -6, 0, 3, **vol)}, {"vol": (battre(14, 8, 44, corps=.012, tangage=-8, **vol), -6.5)}, long=.42, large=.2, vue=.35, caches={**{k: AILES for k in ("nage", "barbote", "boit", "dort")}, "plane": PLIS})


@espece
def cygne():
    """Le cygne : tout blanc sur l'Allier, le cou en S."""
    OS = oiseau((0, .10, 0), [(0, .17, .32), (0, .37, .40), (0, .57, .34)], (0, .73, .37), (.13, .24, .14), (.45, .80), (0, .19, -.42), (.08, .04, -.10), (.08, -.06, -.12))
    s = sculpter("cygne", OS, pas=.008, triangles=(1800, 740, 260)); s.tube("corps", [(0, .20, -.50, .035, .025), (0, .165, -.33, .145, .115), (0, .13, -.08, .195, .155), (0, .13, .16, .170, .150), (0, .155, .32, .085, .095)], fond=.05)
    s.tube("cou1", [(0, .16, .30, .072, .085), (0, .26, .395, .050, .058), (0, .37, .40, .040, .045)], fond=.05); s.tube("cou2", [(0, .37, .40, .040, .045), (0, .47, .365, .036, .040), (0, .57, .34, .034, .038)], fond=.01); s.tube("cou3", [(0, .57, .34, .034, .038), (0, .67, .335, .034, .037), (0, .73, .365, .037, .040)], fond=.01); s.tube("tete", [(0, .735, .37, .039, .041), (0, .735, .42, .037, .037), (0, .720, .465, .024, .023)], fond=.02)
    b = s.part("bec", .004, (110, 50, 18)); s.tube("tete", [(0, .722, .455, .022, .021), (0, .700, .505, .019, .013), (0, .684, .552, .017, .008)], part=b); s.boule("tete", (0, .745, .458), (.014, .016, .016), part=s.part("front", .003, (40, 20, 0))); s.boule("tete", (.032, .742, .432), (.0055, .0065, .0065), miroir=True, part=s.part("oeil", .002, (40, 18, 0)))
    s.tube("pli_g", [(.12, .22, .19, .045, .06), (.165, .235, .0, .050, .095), (.115, .27, -.25, .042, .075), (.03, .30, -.45, .012, .020)], miroir=True, part=s.part("robe", .007, (360, 160, 60))); s.tube("queue", [(0, .20, -.42, .07, .03), (0, .235, -.58, .045, .012)], part=s.part("robe", .007, (70, 30, 12)))
    aile(s.part("aile", .009, (460, 200, 80)), OS, [(.12, .24, .04, .15, .022), (.45, .24, .03, .16, .018), (.80, .24, -.03, .125, .015), (1.05, .24, -.09, .07, .012), (1.17, .24, -.13, .02, .010)]); s.zone("bas", lambda p: .035 - p[:, 1])
    vol = dict(cou1=(52, 0, 0), cou2=(24, 0, 0), cou3=(-14, 0, 0), tete=(-58, 0, 0)); plonge = {"cou1": (56, 0, 0), "cou2": (62, 0, 0), "cou3": (34, 0, 0), "tete": (-6, 0, 0)}
    ecrire("cygne", s, {"blanc": dict(robe="#F6F4ED", bas="#DAD9CF", bec="#E0803A", front="#23201F", oeil="#1A1716", aile="#F6F4ED"), "jeune": dict(robe="#CFC3B2", bas="#B5AA9A", bec="#8E7A74", front="#4A4240", oeil="#1A1716", aile="#CFC3B2")}, {"nage": {}, "plonge": plonge, "plane": ouvertes(6, -4, 0, 2, **vol)}, {"vol": (battre(16, 6, 34, corps=.05, **vol), -2.8)}, long=1.0, large=.45, vue=.8, caches={"nage": AILES, "plonge": AILES, "plane": PLIS})


@espece
def milan():
    """Le milan royal : il tourne sans battre des ailes, et tourne sa longue queue échancrée comme un gouvernail."""
    OS = oiseau((0, 0, 0), [(0, .012, .14)], (0, .018, .185), (.045, .02, .06), (.32, .56), (0, .0, -.17), (.02, -.04, -.10), (.02, -.05, -.16))
    s = sculpter("milan", OS, pas=.006, triangles=(700, 300, 110)); s.tube("corps", [(0, .0, -.20, .030, .024), (0, -.004, -.08, .055, .052), (0, .0, .06, .060, .060), (0, .010, .15, .040, .042)], fond=.02); s.tube("tete", [(0, .015, .16, .036, .037), (0, .018, .205, .033, .033), (0, .008, .240, .014, .016)], fond=.015); s.tube("tete", [(0, .010, .232, .010, .012), (0, .002, .258, .006, .009), (0, -.012, .266, .002, .002)], part=s.part("bec", .0025, (40, 18, 0)))
    a = s.part("aile", .0065, (900, 380, 130)); aile(a, OS, [(.04, .02, .015, .125, .016), (.18, .02, .02, .118, .013), (.32, .02, .045, .108, .011), (.44, .02, .040, .105, .010), (.56, .02, .015, .088, .009), (.66, .02, -.01, .058, .008)])
    for k in range(5): t = k / 4; s.tube("aile3_g", [(.60, .02, .045 - .085 * t, .020, .008), (.835 - .10 * t - .05 * (t > .9), .02, .035 - .165 * t, .009, .007)], courber=False, miroir=True, fond=.004, part=a)
    q = s.part("queue", .006, (300, 130, 50)); s.tube("queue", [(0, 0, -.16, .035, .010), (0, 0, -.30, .072, .008)], part=q, courber=False); s.tube("queue", [(.018, 0, -.22, .030, .008), (.072, 0, -.37, .034, .007), (.128, 0, -.49, .008, .006)], miroir=True, part=q, fond=.01, courber=False)
    s.zone("tete", lambda p: p[:, 2] - .125); s.zone("main", lambda p: np.abs(p[:, 0]) - .585 - .5 * np.maximum(0, p[:, 2] - .02), ["aile"]); s.zone("remige", lambda p: -.035 + .10 * np.abs(p[:, 0]) - p[:, 2], ["aile"]); s.zone("fenetre", lambda p: np.where(p[:, 1] < .02, .085 - np.linalg.norm((p - [0, .02, .0]) * [1, 0, 1] - np.c_[np.sign(p[:, 0]) * .50, p[:, 0] * 0, p[:, 0] * 0], axis=1), -1.), ["aile"])
    robes = {"royal": dict(robe="#9A4F2A", tete="#D9D0C2", bec="#C9A24A", aile="#A65A30", remige="#4A3128", main="#2A2224", fenetre="#EDE4D6", queue="#D07A3C"), "noir": dict(robe="#5E4636", tete="#A89A88", bec="#8A7A4A", aile="#6A4E3A", remige="#3E2E28", main="#2A2224", fenetre="#8E7A66", queue="#6E5442")}
    ecrire("milan", s, robes, {"plane": ouvertes(7, -5, 3, 5)}, {"vol": (battre(16, 8, 24, corps=.03, plie=.5), -2.2)}, long=0, large=0, vue=.9)


@espece
def effraie():
    """La dame blanche : la nuit, posée sur un piquet, elle tourne la tête pour te suivre ; puis elle s'en va sans un bruit."""
    OS = oiseau((0, .13, 0), [(0, .215, .01)], (0, .235, .012), (.045, .195, .01), (.20, .33), (0, .09, -.045), (.022, .065, .01), (.022, .030, .012))
    s = sculpter("effraie", OS, pas=.0032, triangles=(1300, 560, 200)); s.tube("corps", [(0, .060, -.022, .030, .030), (0, .115, .0, .056, .052), (0, .180, .006, .056, .052), (0, .225, .008, .044, .040)], fond=.02); s.boule("tete", (0, .262, .012), (.056, .052, .046), fond=.012); s.boule("tete", (.020, .262, .045), (.030, .036, .014), tourne=(0, 14, 0), miroir=True, fond=.006)
    s.tube("tete", [(0, .262, .054, .006, .007), (0, .245, .064, .004, .005), (0, .236, .063, .0012, .0012)], part=s.part("bec", .0014, (40, 18, 0))); s.boule("tete", (.020, .264, .0575), (.0075, .009, .004), miroir=True, part=s.part("oeil", .0014, (60, 26, 10)))
    P = s.part("patte", .0025, (180, 80, 24)); s.tube("patte1_g", [(.022, .075, .010, .015, .016), (.022, .030, .012, .009, .009)], miroir=True, part=P); s.tube("patte2_g", [(.022, .030, .012, .008, .008), (.022, .008, .012, .007, .007), (.023, .006, .036, .004, .004)], miroir=True, part=P, fond=.004)
    s.tube("pli_g", [(.050, .195, .012, .016, .034), (.060, .135, -.008, .017, .040), (.034, .065, -.045, .013, .028), (.010, .015, -.068, .005, .010)], miroir=True, part=s.part("pli", .003, (260, 110, 40))); s.tube("queue", [(0, .08, -.045, .030, .010), (0, .03, -.075, .024, .006)], part=s.part("robe", .003, (60, 26, 10)))
    aile(s.part("aile", .004, (460, 200, 70)), OS, [(.04, .195, -.01, .066, .010), (.20, .195, .0, .075, .008), (.33, .195, .002, .070, .007), (.43, .195, -.012, .045, .006), (.48, .195, -.025, .014, .005)])
    s.zone("ventre", lambda p: np.where(p[:, 1] < .222, p[:, 2] - .010 + .10 * np.abs(p[:, 0]), -1)); s.zone("face", lambda p: np.minimum(p[:, 2] - .036, .044 - np.linalg.norm((np.c_[np.abs(p[:, 0]) - .012, p[:, 1] - .264]) * [1., .95], axis=1))); s.zone("dessous", lambda p: .195 - p[:, 1], ["aile"])
    robes = {"dame": dict(robe="#D3A463", ventre="#F6EFE2", face="#FAF6EE", bec="#D9B7A6", oeil="#120E10", patte="#E6D9C6", pli="#C08E50", aile="#C99A5A", dessous="#F6EFE2"), "hulotte": dict(robe="#7A5A40", ventre="#CDB595", face="#B59A7C", bec="#C9B26A", oeil="#120E10", patte="#A58A6C", pli="#644832", aile="#6E503A", dessous="#BFA686")}
    vol = des_deux(des_deux({}, "patte1", 60), "patte2", 20); vol.update(corps=(66, 0, 0), cou1=(-30, 0, 0), tete=(-36, 0, 0))
    def voler(q): q = dict(q); a = q["corps"]; q["corps"] = (a[0] + 66, 0, 0); return {**{k: v for k, v in vol.items() if k != "corps"}, **q}
    A = ouvertes(10, -8, -2, 0); plane = {**vol, **{k: (v[0] - 66, v[1], v[2]) if k.startswith("aile1") else v for k, v in A.items()}}
    B = [{**vol, **{k: ((v[0] - 66, v[1], v[2]) if k.startswith("aile1") else (66 + v[0], 0, 0) if k == "corps" else v) for k, v in q.items()}} for q in battre(16, 12, 36, corps=.018)]
    ecrire("effraie", s, robes, {"perchee": {}, "plane": plane}, {"vol": (B, -2.6)}, long=.12, large=.12, vue=.35, caches={"perchee": AILES, "plane": PLIS})


def petit(nom, robes, longue=0., pas=.0013, k=1., **plus):
    """un petit oiseau posé ; k : sa taille ; longue : une longue queue (la pie)"""
    z = lambda *p: tuple(np.array(p, float) * k); OS = oiseau(z(0, .045, 0), [z(0, .066, .022)], z(0, .076, .030), z(.014, .060, .012), (.048 * k, .078 * k), z(0, .044, -.034), z(.010, .030, 0), z(.011, .016, -.006))
    s = sculpter(nom, OS, pas=pas * k, triangles=(800, 360, 140)); T = lambda os, L, **o: s.tube(os, [z(*p) for p in L], **o)
    T("corps", [(0, .040, -.036, .010, .010), (0, .044, -.014, .020, .020), (0, .051, .008, .022, .023), (0, .062, .020, .017, .018)], fond=.01 * k); s.boule("tete", z(0, .078, .030), z(.0165, .0160, .0180), fond=.010 * k); T("tete", [(0, .076, .044, .0050, .0055), (0, .0745, .054 + longue * .05, .0032, .0036), (0, .073, .062 + longue * .11, .0008, .0008)], part=s.part("bec", .0009 * k, (40, 18, 6)))
    s.boule("tete", z(.0140, .081, .0385), z(.0026, .0034, .0034), miroir=True, part=s.part("oeil", .0007 * k, (36, 16, 0))); P = s.part("patte", .0011 * k, (130, 60, 0)); T("patte1_g", [(.010, .032, 0, .005, .006), (.011, .016, -.006, .0020, .0020)], miroir=True, part=P); T("patte2_g", [(.011, .016, -.006, .0018, .0018), (.011, .0025, .001, .0018, .0018), (.012, .0018, .012, .0014, .0012)], miroir=True, part=P, fond=.002 * k)
    T("pli_g", [(.0165, .061, .014, .0060, .0125), (.0205, .051, -.006, .0060, .0145), (.0120, .043, -.032, .0045, .0085), (.0035, .040, -.050, .0015, .0025)], miroir=True, part=s.part("pli", .0012 * k, (180, 80, 26))); T("queue", [(0, .043, -.032, .0085, .0045), (0, .040, -.062 - longue * .35, .0105, .0024), (0, .038, -.078 - longue, .0065 if longue else .0100, .0016)], part=s.part("queue", .0012 * k, (80, 36, 12)))
    aile(s.part("aile", .0014 * k, (300, 130, 46)), OS, [z(.012, .060, .0, .0235, .0030), z(.048, .060, .002, .0245, .0026), z(.078, .060, -.004, .0190, .0024), z(.102, .060, -.014, .0085, .0020), z(.112, .060, -.020, .0030, .0018)])
    s.zone("ventre", lambda p: (.050 + .25 * np.maximum(0, p[:, 2] / k - .0) - p[:, 1] / k) * k); s.zone("gorge", lambda p: k * np.minimum(p[:, 2] / k - .012 - .30 * np.maximum(0, p[:, 1] / k - .070), np.minimum(p[:, 1] / k - .046, .083 - p[:, 1] / k + .9 * (p[:, 2] / k - .040)))); s.zone("calotte", lambda p: k * (p[:, 1] / k - .0855 + .06 * np.abs(p[:, 2] / k - .03) * 0)); s.zone("barre", lambda p: k * (.0035 - np.abs(p[:, 1] / k - .0565 - .5 * (p[:, 2] / k - .005))), ["pli"]); s.zone("bout", lambda p: np.abs(p[:, 0]) - .070 * k, ["aile"])
    picore = {"corps": (46, 0, 0), "place": (0, -.004 * k, 0), "cou1": (14, 0, 0), "queue": (-10, 0, 0)}; des_deux(picore, "patte1", -46); chante = {"corps": (-14, 0, 0), "cou1": (-14, 0, 0), "tete": (-12, 0, 0)}; des_deux(chante, "patte1", 14); vol = des_deux(dict(corps=(18, 0, 0), tete=(-12, 0, 0)), "patte1", 70)
    B = [{**vol, **q, "corps": (18 + q["corps"][0], 0, 0)} for q in battre(10, 10, 58, corps=.006 * k, plie=1.)]
    ecrire(nom, s, robes, {"perche": {}, "picore": picore, "chante": chante, "file": {**vol, "corps": (24, 0, 0)}, "plane": {**vol, **ouvertes(8, -4, 0, 3)}}, {"vol": (B, -plus.pop("hz", 11))}, long=0, large=0, caches={**{k_: AILES for k_ in ("perche", "picore", "chante", "file")}, "plane": PLIS}, **plus)


@espece
def passereau():
    """Les petits oiseaux des haies : rouge-gorge, mésange bleue, pinson, moineau. Même forme, d'autres couleurs."""
    N = "#1C1716"; petit("passereau", {
        "rougegorge": dict(robe="#8A6E50", ventre="#EDE3D2", gorge="#D9622B", calotte="#8A6E50", bec=N, oeil=N, patte="#7A5A44", pli="#7C6248", barre="#7C6248", queue="#7A5F46", aile="#7C6248", bout="#5E4A38"),
        "mesange": dict(robe="#8FA35A", ventre="#F0CE4A", gorge="#F0CE4A", calotte="#3F7FC4", bec=N, oeil=N, patte="#5A6A7C", pli="#4A84C0", barre="#EFEDE4", queue="#4A84C0", aile="#5B8FC2", bout="#3A5E86"),
        "pinson": dict(robe="#8E5A3E", ventre="#D99A7C", gorge="#D08464", calotte="#7A8FA6", bec="#8A8E98", oeil=N, patte="#8A6A54", pli="#3E3532", barre="#F1ECE0", queue="#3A3230", aile="#4A3E3A", bout="#2C2624"),
        "moineau": dict(robe="#A07B54", ventre="#CFC2AE", gorge="#4A3A32", calotte="#7E7268", bec="#4A3E38", oeil=N, patte="#A5806A", pli="#8A5E3C", barre="#E8DCC6", queue="#7A5C42", aile="#8A6648", bout="#6A4E38")}, vue=.16)


@espece
def pie():
    """La pie, et la corneille : au milieu du pré ou au bord de la route ; elle s'envole quand on arrive."""
    N = "#1B1C24"; petit("pie", {"pie": dict(robe=N, ventre="#F3F1EA", gorge=N, calotte=N, bec=N, oeil="#0C0B0C", patte=N, pli=N, barre="#F3F1EA", queue="#1F4A4A", aile="#23262F", bout="#F3F1EA")}, longue=.055, k=2.5, vue=.4, hz=6)


@espece
def corneille():
    N = "#24232A"; petit("corneille", {"noire": dict(robe=N, ventre=N, gorge=N, calotte=N, bec="#17161A", oeil="#0C0B0C", patte="#17161A", pli="#1F1E25", barre="#1F1E25", queue="#1F1E25", aile="#24232A", bout="#1B1A20")}, longue=.012, k=2.9, vue=.5, hz=4)


@espece
def hirondelle():
    """L'hirondelle : jamais posée ; elle rase le pré, remonte, plonge."""
    OS = oiseau((0, 0, 0), [(0, .003, .026)], (0, .004, .034), (.010, .004, .016), (.058, .100), (0, .0, -.032), (.006, -.006, -.016), (.006, -.007, -.022)); s = sculpter("hirondelle", OS, pas=.0013, triangles=(420, 200, 90))
    s.tube("corps", [(0, 0, -.040, .005, .004), (0, 0, -.012, .0125, .0115), (0, .001, .016, .0135, .0130), (0, .003, .032, .0115, .0115), (0, .002, .044, .005, .005)]); s.tube("tete", [(0, .002, .043, .003, .003), (0, .001, .050, .0007, .0007)], part=s.part("bec", .0007, (20, 0, 0)))
    aile(s.part("aile", .0013, (380, 170, 70)), OS, [(.008, .004, .012, .0145, .0026), (.034, .004, .016, .0140, .0024), (.058, .004, .012, .0125, .0022), (.100, .004, -.012, .0085, .0020), (.135, .004, -.040, .0045, .0018), (.158, .004, -.064, .0014, .0014)])
    q = s.part("aile", .0012, (160, 80, 34)); s.tube("queue", [(0, 0, -.034, .006, .0022), (.0085, 0, -.058, .0050, .0018), (.0190, 0, -.092, .0022, .0014), (.0235, 0, -.118, .0009, .0009)], miroir=True, part=q, fond=.003); s.zone("ventre", lambda p: -.0015 - p[:, 1]); s.zone("gorge", lambda p: np.minimum(p[:, 2] - .026, .004 - p[:, 1]))
    ecrire("hirondelle", s, {"rustique": dict(robe="#26365E", ventre="#F1E6D4", gorge="#B5472A", bec="#17161A", aile="#222B46")}, {"plane": ouvertes(5, -6, -2, 8)}, {"vol": (battre(10, 8, 38, corps=.004, plie=.8), -7)}, long=0, large=0, vue=.2)


@espece
def grue():
    """Les grues cendrées : à l'automne et à la fin de l'hiver, un grand V très haut, qui passe en appelant."""
    OS = oiseau((0, 0, 0), [(0, .02, .20), (0, .02, .38)], (0, .02, .55), (.06, .03, .08), (.42, .76), (0, .0, -.20), (.02, -.03, -.18), (.02, -.03, -.42)); s = sculpter("grue", OS, pas=.011, triangles=(320, 160, 80)); s.tube("corps", [(0, 0, -.26, .035, .030), (0, -.01, -.06, .085, .085), (0, 0, .12, .070, .072), (0, .02, .22, .036, .036)]); s.tube("cou1", [(0, .02, .20, .036, .036), (0, .02, .38, .022, .022)], fond=.02); s.tube("cou2", [(0, .02, .38, .022, .022), (0, .02, .56, .024, .024)], fond=.01); s.tube("tete", [(0, .02, .55, .024, .026), (0, .012, .62, .012, .012), (0, .0, .72, .004, .004)], fond=.01)
    s.tube("patte1_g", [(.02, -.02, -.20, .020, .020), (.02, -.02, -.42, .011, .011), (.02, -.02, -.72, .009, .009)], miroir=True, part=s.part("patte", .008, (60, 30, 16)), courber=False); aile(s.part("aile", .011, (300, 150, 70)), OS, [(.05, .03, .0, .15, .018), (.42, .03, .01, .155, .016), (.76, .03, .0, .135, .014), (.98, .03, -.04, .085, .012), (1.12, .03, -.09, .025, .011)])
    s.zone("cou", lambda p: p[:, 2] - .21); s.zone("bout", lambda p: np.maximum(np.abs(p[:, 0]) - .74, -.075 - p[:, 2]), ["aile"]); ecrire("grue", s, {"cendree": dict(robe="#9AA2AA", cou="#3E4249", patte="#2E2C2E", aile="#A5ACB4", bout="#33353C")}, {"plane": ouvertes(6, -5, 0, 2)}, {"vol": (battre(16, 8, 28, corps=.05, plie=.7), -2.4)}, long=0, large=0, vue=1.6)


@espece
def papillon():
    """Un papillon du bord du chemin : deux ailes peintes, qui battent sans régularité ; il ne se pose pas, il hésite."""
    OS = {"corps": (None, (0, 0, 0)), "aile_g": ("corps", (.0016, .001, 0)), "aile_d": ("corps", (-.0016, .001, 0))}; s = sculpter("papillon", OS, pas=.0007, triangles=(60, 36, 20)); s.tube("corps", [(0, 0, -.012, .0014, .0014), (0, 0, .002, .0019, .0019), (0, .001, .010, .0013, .0013)])
    a = s.part("aile", .0007, (190, 100, 50)); s.tube("aile_g", [(.001, .001, .004, .003, .0009), (.012, .001, .009, .0085, .0009), (.023, .001, .013, .0075, .0008), (.028, .001, .014, .003, .0008)], miroir=True, part=a, courber=False, fond=.002); s.tube("aile_g", [(.001, .001, -.003, .003, .0009), (.010, .001, -.009, .0085, .0009), (.016, .001, -.014, .0060, .0008)], miroir=True, part=a, courber=False, fond=.002)
    s.zone("bord", lambda p: np.maximum(np.abs(p[:, 0]) - .0235, np.maximum(p[:, 2] - .0195, -.0195 - p[:, 2])), ["aile"]); N = "#2B2622"; B = []
    for i in range(12): t = i / 12; x = 34 + 44 * np.sin(2 * np.pi * t); B.append({"aile_g": (0, 0, x), "aile_d": (0, 0, -x), "corps": (-6 + 5 * np.cos(2 * np.pi * t), 0, 0)})
    ecrire("papillon", s, {"citron": dict(robe=N, aile="#F2DC5A", bord="#E3C23F"), "blanc": dict(robe=N, aile="#F5F2E6", bord="#4A4A4A"), "azur": dict(robe=N, aile="#6E9BD8", bord="#F2F0E6"), "orange": dict(robe=N, aile="#E58A3A", bord="#3A2A22")}, {"plane": {"aile_g": (0, 0, 40), "aile_d": (0, 0, -40)}}, {"vol": (B, -5.5)}, long=0, large=0, vue=.05)
