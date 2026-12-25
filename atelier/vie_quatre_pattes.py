"""Les bêtes à quatre pattes, dessinées par leur silhouette (deuxième passe, 25/12 : Kiki trouvait les premières mal faites : arrière-train trop gros, têtes et pattes bizarres).

Le dos et le ventre se donnent en stations (z, haut, bas, demi-largeur), la tête une fois pour toutes dans son repère à elle, et ce qui se tient assis ou dressé est sculpté assis ou dressé :
une bête debout qu'on plie en deux n'a plus de cuisses ni de pieds. Le jeu passe d'une forme à l'autre quand elle s'en va (vie.js : `forme`)."""
import numpy as np
from vie_betes import ecrire, espece, pattes, quadrupede, tete_basse
from vie_gestes import PATTE, allure, cote, pied, tendre
from vie_sculpture import Sculpture, rotation, un


class Repere:
    """un morceau (une tête) fait une fois, posé où l'on veut : o, sa place ; tangage, en degrés (+ : le nez vers le bas)"""
    def __init__(r, s, o, tangage=0., k=1., borne=((0, 0, .03), (9, 9, 9))): r.s, r.o, r.R, r.k, r.borne = s, np.array(o, float), rotation(tangage), k, borne   # borne : une ellipse d'où les couleurs de ce morceau ne sortent pas
    def p(r, q): return tuple(r.R @ (np.array(q, float) * r.k) + r.o)
    def v(r, P): return (np.asarray(P) - r.o) @ r.R / r.k   # du monde à lui
    def profil(r, os, S, **k): return r.tube(os, [(0, (h + b) / 2, z, l, (h - b) / 2) for z, h, b, l in S], **k)
    def tube(r, os, A, **k): r.s.tube(os, [(*r.p(a[:3]), *(np.array(a[3:]) * r.k)) for a in A], **k); return r
    def boule(r, os, c, d, tourne=(0, 0, 0), **k): r.s.boule(os, r.p(c), np.array(d if np.ndim(d) else (d,) * 3, float) * r.k, tourne=r.R @ rotation(*tourne), **k); return r
    def oeil(r, os, c, d, *a, **k): return r.s.oeil(os, r.p(c), d * r.k, *a, **k)
    def nez(r, os, c, d, piece="truffe", triangles=(70, 30, 0), sort=.25): P, _ = r.s.peau(r.p(c)); d = np.array(d, float) * r.k; r.s.boule(os, P + r.R @ [0, 0, d[2] * sort], d, tourne=r.R, part=r.s.part(piece, min(d) * .22, triangles)); return r
    def trait(r, os, P, d, **k): r.s.trait(os, [r.p(q) for q in P], d * r.k, **k); return r
    def zone(r, piece, g, parts=()): c, d = r.borne; r.s.zone(piece, lambda p: (lambda q: np.minimum(g(q), loin(q, c, d) * min(d)))(r.v(p)) * r.k, parts); return r


def profil(s, os, S, **k):
    """un volume par sa ligne du haut et sa ligne du bas : (z, haut, bas, demi-largeur)"""
    s.tube(os, [(0, (h + b) / 2, z, l, (h - b) / 2) for z, h, b, l in S], **k)


loin = lambda p, c, r: 1 - np.sqrt((((p - np.array(c)) / np.array(r)) ** 2).sum(1))   # positif dans une ellipse


# ---------------------------------------------------------------- le lièvre
def tete_lievre(s, r, couche=0.):
    """haute et courte, le nez rond, l'œil énorme sur le côté, cerné de clair ; couche : les oreilles en arrière, en degrés"""
    r.profil("tete", [(-.018, .022, -.026, .020), (.006, .036, -.032, .029), (.032, .036, -.036, .031), (.058, .024, -.036, .0265), (.080, .008, -.033, .020), (.092, -.006, -.028, .013)], fond=.012)
    r.boule("machoire", (.012, -.022, .052), (.016, .015, .024), miroir=True, fond=.012)
    o = s.part("oreille", .0022, (420, 170, 60)); r.tube("oreille_g", [(.012, .028, -.004, .0085, .008), (.019, .062, -.014, .0150, .0070), (.026, .104, -.026, .0155, .0055), (.030, .142, -.036, .0085, .0035), (.0305, .156, -.040, .002, .0015)], miroir=True, part=o)
    r.oeil("tete", (.030, .010, .034), .0108, .92)
    r.trait("tete", [(.0, -.021, .0925), (.008, -.0235, .084), (.015, -.0215, .070)], .0013, miroir=True)
    r.zone("cerne", lambda p: loin(np.c_[np.abs(p[:, 0]), p[:, 1:]], (.028, .009, .034), (.022, .0165, .0200)) * .018); r.zone("menton", lambda p: np.minimum(-.0225 - p[:, 1] + .16 * (p[:, 2] - .05), loin(p, (0, -.030, .060), (.040, .022, .048)) * .02)); r.zone("nez", lambda p: loin(p, (0, -.006, .094), (.0085, .0075, .010)) * .008)
    r.zone("pointe", lambda p: p[:, 1] - .128, ["oreille"]); r.zone("pavillon", lambda p: np.minimum(np.minimum(p[:, 2] + .001 + .27 * p[:, 1], .0098 - np.abs(np.abs(p[:, 0]) - .012 - .13 * (p[:, 1] - .03))), np.minimum(p[:, 1] - .045, .122 - p[:, 1])), ["oreille"])


ROBES_LIEVRE = {"brun": dict(robe="#A8825A", ventre="#EFE4D2", houppe="#F6F0E4", nez="#5A3C32", oreille="#9E7A54", pavillon="#D8BDA0", pointe="#231B19", oeil="#1C120C", reflet="#FFFFFF", cerne="#DCC6A6", menton="#EADCC6", trait="#5E4430", nuque="#8E6A48"),
                "lapin": dict(robe="#8C7B69", ventre="#E6DCCB", houppe="#F6F0E4", nez="#4A3A34", oreille="#7F6D5B", pavillon="#C9AE9C", pointe="#6E5E4E", oeil="#130D0B", reflet="#FFFFFF", cerne="#C2B29C", menton="#DDD0BC", trait="#4A3D34", nuque="#A07C5C")}


@espece
def lievre_assis():
    """assis dans l'herbe : le dos rond, la cuisse repliée, le long pied à plat, les pattes de devant droites et serrées"""
    H = (0, .322, .070); OS = {"corps": (None, (0, .10, -.08)), "cou1": ("corps", (0, .235, .035)), "cou2": ("cou1", (0, .295, .062)), "tete": ("cou2", H), "machoire": ("tete", (0, .30, .09))}
    s = Sculpture("lievre_assis", OS, pas=.0026, triangles=(3800, 1200, 330), lisse=1.8); r = Repere(s, H, 6)
    for c, x in (("_g", 1), ("_d", -1)): OS["oreille" + c] = ("tete", tuple(np.array(r.p((.013 * x, .030, -.004)))))
    s.noms = list(OS)
    s.tube("corps", [(0, .062, -.150, .036, .040), (0, .096, -.118, .060, .076), (0, .128, -.070, .063, .086), (0, .170, -.022, .055, .076), (0, .216, .016, .046, .060), (0, .250, .038, .037, .046)])
    s.tube("cou1", [(0, .240, .032, .036, .046), (0, .280, .052, .029, .037), (0, .315, .066, .025, .031)], fond=.03); s.boule("corps", (0, .205, .055), (.034, .050, .030), fond=.03)   # le poitrail
    s.boule("corps", (.044, .082, -.070), (.030, .066, .074), tourne=(18, 0, 0), miroir=True, fond=.012)   # la cuisse
    s.tube("corps", [(.052, .030, -.110, .017, .020), (.055, .016, -.060, .0165, .0145), (.056, .013, .000, .0155, .0125), (.055, .011, .038, .0135, .0105)], miroir=True, fond=.010)   # le long pied
    s.tube("corps", [(.024, .215, .042, .020, .032), (.026, .160, .050, .0165, .022), (.0255, .105, .058, .0118, .0140), (.024, .055, .066, .0100, .0112), (.0235, .020, .070, .0105, .0115), (.0235, .010, .080, .0120, .0098)], miroir=True, fond=.012)
    s.boule("corps", (0, .050, -.190), (.022, .026, .024), fond=.012)
    tete_lievre(s, r)
    s.trait("corps", [(.075, .046, .000), (.078, .092, .010), (.076, .134, -.020), (.070, .152, -.064)], .0016, miroir=True)
    s.zone("ventre", lambda p: np.where((p[:, 2] < .058) & (p[:, 1] < .20), np.minimum(.017 - np.abs(p[:, 0]), p[:, 2] + .02), -1)); s.zone("houppe", lambda p: .030 - np.linalg.norm((p - [0, .044, -.196]) * [1, .85, 1], axis=1)); s.zone("nuque", lambda p: loin(p, (0, .275, .010), (.030, .05, .026)) * .03)
    ecrire("lievre_assis", s, ROBES_LIEVRE, {"assis": {}, "ecoute": {"cou1": (-6, 0, 0), "tete": (5, 0, 0), "oreille_g": (4, 0, -4), "oreille_d": (4, 0, 4)}}, {}, long=.40, large=.15, vue=.32, doux=.014)


def courir(pas, leve, place=.035, amorce=.05):
    """la course en bonds d'une petite bête : le corps se plie et se détend, la tête reste presque immobile"""
    def f(u): c = np.cos(2 * np.pi * (u - amorce)); return {"place": (0, place * (1 + np.sin(4 * np.pi * u)), 0), "corps": (-3 - 12 * c, 0, 0), "bassin": (28 * c + 5, 0, 0), "cou1": (5 + 9 * c, 0, 0), "tete": (-2 * c, 0, 0)}
    return f


@espece
def lievre():
    """debout, pour détaler : la croupe haute, le ventre rentré, le long pied arrière"""
    H = (0, .290, .166); OS = quadrupede((0, .20, 0), (0, .215, -.05), (0, .225, .115), (0, .26, .145), H, (0, .27, .19), (.013, .32, .162), [(0, .235, -.175), (0, .235, -.20), (0, .23, -.22)],
        [(.029, .195, .105), (.033, .125, .072), (.028, .055, .094)], [(.034, .215, -.110), (.046, .135, -.035), (.037, .058, -.165)]); PIEDS = {"av": (.028, 0, .100), "ar": (.037, 0, -.075)}
    s = Sculpture("lievre", OS, pas=.0028, triangles=(3400, 1100, 330), lisse=1.8)
    profil(s, "bassin", [(-.180, .246, .196, .024), (-.150, .270, .172, .040), (-.100, .284, .152, .050), (-.030, .281, .142, .052)]); profil(s, "corps", [(-.030, .281, .142, .052), (.040, .272, .140, .050), (.095, .268, .146, .043), (.140, .272, .172, .031)], fond=.02)
    s.tube("cou1", [(0, .220, .105, .034, .048), (0, .254, .138, .028, .038)], fond=.025); s.tube("cou2", [(0, .248, .140, .027, .034), (0, .280, .160, .024, .029)], fond=.02)
    pattes(s, OS, PIEDS, [(.019, .032), (.0155, .023), (.0115, .0145), (.0100, .0110), (.0095, .0100), (.0090, .0092), (.0098, .0100), (.0110, .0115)], [(.028, .048), (.027, .043), (.0185, .026), (.0125, .0180), (.0110, .0135), (.0115, .0112), (.0120, .0110), (.0125, .0110)], fond=.012, orteil=(.0120, .0085, .0200))
    s.boule("queue1", (0, .240, -.190), (.018, .023, .022), fond=.012); tete_lievre(s, Repere(s, H, 4))
    s.trait("bassin", [(.060, .165, -.052), (.066, .205, -.048), (.062, .245, -.075)], .0015, miroir=True)
    s.zone("ventre", lambda p: np.where(p[:, 2] < .115, .170 - p[:, 1] - 1.6 * np.maximum(0, np.abs(p[:, 0]) - .024) - 2 * np.maximum(0, np.abs(p[:, 2]) - .085) - 3 * np.maximum(0, .135 - p[:, 1]), -1)); s.zone("houppe", lambda p: .027 - np.linalg.norm((p - [0, .234, -.200]) * [1, .9, 1], axis=1)); s.zone("nuque", lambda p: loin(p, (0, .285, .118), (.028, .04, .026)) * .03)
    f = courir(.26, 0); course = allure(OS, PIEDS, 20, .26, .26, (.07, .055), {"av_g": .42, "av_d": .50, "ar_g": .92, "ar_d": .96}, {}, av=(-30, 46, 90), ar=(20, 92, 112), corps=lambda u: dict(f(u), oreille_g=(-34 - 8 * np.cos(2 * np.pi * u), 0, 0), oreille_d=(-34 - 8 * np.cos(2 * np.pi * u), 0, 0)))
    ecrire("lievre", s, ROBES_LIEVRE, {"debout": {}}, {"course": course}, long=.45, large=.13, vue=.32)


# ---------------------------------------------------------------- le renard
ROBES_RENARD = {"roux": dict(robe="#CB6830", blanc="#F4EBDE", botte="#2E2322", truffe="#171111", queue="#BF5C27", bout="#F6EEE2", oreille="#2E2322", pavillon="#EADBC8", oeil="#1B100B", reflet="#FFFFFF", trait="#7E3A18"),
                "charbonnier": dict(robe="#96512F", blanc="#D6C6B4", botte="#241C1C", truffe="#171111", queue="#7C4126", bout="#EFE6D9", oreille="#241C1C", pavillon="#C9B49F", oeil="#150C09", reflet="#FFFFFF", trait="#552A17")}


def tete_renard(s, r):
    """large entre les oreilles, de grosses joues blanches, puis un museau fin"""
    r.borne = ((0, -.010, .040), (.12, .14, .12))
    r.profil("tete", [(-.034, .026, -.036, .036), (-.006, .044, -.040, .047), (.022, .042, -.036, .044), (.045, .024, -.031, .0300), (.068, .010, -.0265, .0215), (.095, .001, -.0235, .0155), (.110, -.005, -.0205, .0105)], fond=.02)
    r.boule("tete", (.035, -.016, .000), (.026, .027, .032), tourne=(0, 0, -20), miroir=True, fond=.022)
    r.boule("tete", (0, -.0035, .1115), (.0088, .0076, .0078), part=s.part("truffe", .0014, (120, 50, 18)))
    r.tube("oreille_g", [(.029, .024, -.010, .0245, .0110), (.038, .060, -.014, .0195, .0085), (.048, .098, -.018, .0080, .0042), (.0515, .112, -.020, .0015, .0015)], miroir=True, part=s.part("oreille", .003, (240, 100, 36)))
    r.oeil("tete", (.034, .0135, .036), .0125, .74, 18)
    r.trait("tete", [(.004, -.0190, .106), (.0135, -.0170, .092), (.0205, -.0155, .072), (.0260, -.0110, .055)], .0015, miroir=True)
    r.zone("blanc", lambda p: np.minimum(-.0045 - p[:, 1] + .10 * np.maximum(0, .05 - p[:, 2]) - .4 * np.maximum(0, .012 - np.abs(p[:, 0])) * (p[:, 2] > .05), p[:, 2] + .030)); r.zone("pavillon", lambda p: np.minimum(np.minimum(p[:, 2] + .0085 + .10 * (p[:, 1] - .03), .0125 - .13 * (p[:, 1] - .03) - np.abs(np.abs(p[:, 0]) - .028 - .25 * (p[:, 1] - .026))), p[:, 1] - .035), ["oreille"])


@espece
def renard():
    """bas sur pattes mais fin ; il trotte en ligne droite, la queue à l'horizontale"""
    H = (0, .462, .292); OS = quadrupede((0, .30, 0), (0, .32, -.07), (0, .335, .165), (0, .395, .225), H, (0, .44, .33), (.034, .495, .283), [(0, .345, -.235), (0, .30, -.36), (0, .245, -.48)],
        [(.043, .325, .155), (.050, .212, .118), (.042, .098, .138)], [(.043, .330, -.165), (.056, .222, -.092), (.043, .128, -.222)]); PIEDS = {"av": (.042, 0, .146), "ar": (.043, 0, -.196)}; MUSEAU = (0, .455, .413)
    s = Sculpture("renard", OS, pas=.0042, triangles=(3800, 1300, 380), lisse=1.8)
    profil(s, "bassin", [(-.235, .362, .285, .036), (-.200, .380, .258, .053), (-.130, .386, .232, .061), (-.040, .380, .216, .064)]); profil(s, "corps", [(-.040, .380, .216, .064), (.040, .378, .202, .067), (.115, .386, .194, .065), (.170, .392, .212, .055), (.215, .390, .250, .040)], fond=.03)
    s.tube("cou1", [(0, .312, .150, .061, .090), (0, .368, .210, .060, .080), (0, .412, .245, .055, .068)], fond=.045); s.tube("cou2", [(0, .405, .240, .055, .068), (0, .450, .283, .048, .052)], fond=.03)
    pattes(s, OS, PIEDS, [(.031, .054), (.026, .040), (.0195, .0250), (.0165, .0190), (.0148, .0165), (.0135, .0142), (.0142, .0155), (.0162, .0172)], [(.035, .064), (.033, .053), (.0235, .034), (.0165, .0240), (.0138, .0178), (.0132, .0145), (.0142, .0155), (.0162, .0172)], fond=.02, orteil=(.0165, .0125, .0245))
    q = s.part("queue", .0045, (560, 230, 80)); s.tube("queue1", [(0, .350, -.225, .020, .021), (0, .332, -.29, .030, .031), (0, .305, -.36, .043, .044)], part=q); s.tube("queue2", [(0, .305, -.36, .043, .044), (0, .278, -.42, .052, .053), (0, .245, -.48, .053, .054)], part=q, fond=.01); s.tube("queue3", [(0, .245, -.48, .053, .054), (0, .212, -.55, .040, .041), (0, .190, -.61, .012, .012)], part=q, fond=.01)
    tete_renard(s, Repere(s, H, 8, 1.13)); s.trait("bassin", [(.064, .235, -.112), (.066, .290, -.108), (.062, .335, -.135)], .0018, miroir=True)
    s.zone("blanc", lambda p: np.where((p[:, 2] < .335) & (p[:, 1] < .440), np.minimum(.044 - np.abs(p[:, 0]), p[:, 2] - .165 - .60 * (p[:, 1] - .22)), -1)); s.zone("blanc", lambda p: .226 - p[:, 1] - 1.4 * np.maximum(0, np.abs(p[:, 0]) - .030) - 2 * np.maximum(0, np.abs(p[:, 2] + .005) - .10) - 3 * np.maximum(0, .195 - p[:, 1]))
    s.zone("botte", lambda p: .150 - p[:, 1] - .12 * (p[:, 2] < 0) * np.maximum(0, -.18 - p[:, 2])); s.zone("bout", lambda p: -.540 - p[:, 2] + .008 * np.sin(np.arctan2(p[:, 0], p[:, 1] - .2) * 6), ["queue"])
    guette = tete_basse(OS, PIEDS, MUSEAU, (.27, .43), 24, av=(.03, -.02), ar=(-.03, .02), corps=2, place=(0, -.015, 0))
    def saut(corps, y, z, av, ar): return {"place": (0, y, z), "corps": (corps, 0, 0), "bassin": (corps * .25, 0, 0), "cou1": (10, 0, 0), "tete": (10, 0, 0), "av1_g": (av, 0, 0), "av1_d": (av, 0, 0), "av2_g": (-av * .4, 0, 0), "av2_d": (-av * .4, 0, 0), "ar1_g": (ar, 0, 0), "ar1_d": (ar, 0, 0), "ar2_g": (30, 0, 0), "ar2_d": (30, 0, 0), "queue1": (30, 0, 0)}
    trot = allure(OS, PIEDS, 20, .20, .46, (.045, .04), {"ar_g": 0, "av_d": .02, "ar_d": .5, "av_g": .52}, {}, av=(-16, 34, 70), ar=(-12, 34, 52), corps=lambda u: {"place": (0, .002 - .007 * np.cos(4 * np.pi * u), 0), "cou1": (16, 0, 0), "tete": (-10, 0, 0), "queue1": (-8 + 2 * np.cos(4 * np.pi * u), 0, 0), "queue2": (4, 0, 0), "queue3": (8, 0, 0)})
    marche = allure(OS, PIEDS, 20, .19, .62, (.028, .025), {"ar_g": 0, "av_g": .23, "ar_d": .5, "av_d": .73}, {}, av=(-12, 26, 50), ar=(-8, 26, 44), corps=lambda u: {"place": (0, -.006, 0), "cou1": (22, 0, 0), "tete": (-6, 0, 0)})
    ecrire("renard", s, ROBES_RENARD, {"debout": {}, "guette": guette, "saut": saut(-34, .26, .12, -40, 60), "pique": saut(48, .20, .42, -50, 44), "tombe": dict(saut(40, -.03, .62, -20, 10), ar2_g=(10, 0, 0), ar2_d=(10, 0, 0))}, {"trot": trot, "marche": marche}, long=.75, large=.17, vue=.5)


@espece
def renard_assis():
    """assis comme un chien, la queue ramenée autour de lui"""
    H = (0, .468, .070); OS = {"corps": (None, (0, .15, -.08)), "cou1": ("corps", (0, .330, .020)), "cou2": ("cou1", (0, .410, .050)), "tete": ("cou2", H), "machoire": ("tete", (0, .44, .10)), "queue1": ("corps", (.02, .06, -.18)), "queue2": ("queue1", (.13, .045, -.17)), "queue3": ("queue2", (.155, .045, -.08))}
    s = Sculpture("renard_assis", OS, pas=.0042, triangles=(4200, 1350, 380), lisse=1.8); r = Repere(s, H, 4, 1.13)
    for c, x in (("_g", 1), ("_d", -1)): OS["oreille" + c] = ("tete", r.p((.030 * x, .032, -.012)))
    s.noms = list(OS)
    s.tube("corps", [(0, .070, -.165, .046, .052), (0, .118, -.128, .063, .083), (0, .190, -.072, .066, .092), (0, .268, -.022, .060, .080), (0, .330, .012, .053, .066)])
    s.tube("cou1", [(0, .320, .010, .054, .068), (0, .380, .035, .051, .060), (0, .420, .052, .047, .053)], fond=.04); s.tube("cou2", [(0, .415, .050, .047, .053), (0, .455, .066, .043, .046)], fond=.03); s.boule("corps", (0, .285, .048), (.046, .080, .040), fond=.04)
    s.boule("corps", (.045, .098, -.092), (.034, .074, .080), tourne=(20, 0, 0), miroir=True, fond=.016); s.tube("corps", [(.055, .034, -.135, .017, .020), (.057, .018, -.080, .0150, .0145), (.058, .014, -.010, .0145, .0130), (.058, .012, .024, .0165, .0120)], miroir=True, fond=.012)
    s.tube("corps", [(.033, .290, .030, .026, .044), (.036, .215, .044, .0195, .029), (.0355, .135, .055, .0145, .0175), (.034, .060, .062, .0125, .0140), (.034, .022, .066, .0135, .0145), (.034, .013, .080, .0165, .0125)], miroir=True, fond=.018)
    q = s.part("queue", .005, (560, 230, 80)); s.tube("queue1", [(.005, .070, -.175, .024, .024), (.060, .056, -.205, .036, .036), (.125, .050, -.175, .043, .043)], part=q); s.tube("queue2", [(.125, .050, -.175, .043, .043), (.157, .048, -.120, .045, .045), (.158, .046, -.060, .042, .042)], part=q, fond=.01); s.tube("queue3", [(.158, .046, -.060, .042, .042), (.146, .040, .000, .032, .032), (.130, .034, .045, .010, .010)], part=q, fond=.01)
    tete_renard(s, r); s.trait("corps", [(.076, .050, -.022), (.083, .105, -.010), (.080, .155, -.040), (.070, .178, -.085)], .0020, miroir=True)
    s.zone("blanc", lambda p: np.where((p[:, 1] > .175) & (p[:, 1] < .455) & (p[:, 2] < .115), np.minimum(.043 - np.abs(p[:, 0]) - .10 * np.maximum(0, .30 - p[:, 1]), p[:, 2] - .030 - .10 * (p[:, 1] - .30)), -1)); s.zone("botte", lambda p: np.where((p[:, 2] > .025) & (np.abs(p[:, 0]) < .056), .165 - p[:, 1], np.where((p[:, 2] < .040) & (np.abs(p[:, 0]) > .030), .026 - p[:, 1], -1))); s.zone("bout", lambda p: p[:, 2] - .002 + .006 * np.sin(np.arctan2(p[:, 0] - .15, p[:, 1] - .04) * 6), ["queue"])
    ecrire("renard_assis", s, ROBES_RENARD, {"assis": {}}, {}, long=.60, large=.20, vue=.5, doux=.03)


# ---------------------------------------------------------------- le chat
ROBES_CHAT = {"tigre": dict(robe="#9A8D7E", raie="#5E524A", plastron="#F0EADF", chaussette="#F0EADF", truffe="#C07A70", oreille="#8A7E71", pavillon="#D9AFA0", oeil="#B4C25A", pupille="#14100D", reflet="#FFFFFF", trait="#3E342E"), "roux": dict(robe="#DB954F", raie="#B96C2C", plastron="#F6ECDC", chaussette="#F6ECDC", truffe="#D08478", oreille="#CC8743", pavillon="#EBC0A8", oeil="#CDBB4C", pupille="#14100D", reflet="#FFFFFF", trait="#7E4518"),
              "noir": dict(robe="#443E46", raie="#3A343C", plastron="#443E46", chaussette="#443E46", truffe="#17110F", oreille="#383239", pavillon="#6A5A60", oeil="#DCC74E", pupille="#0B0908", reflet="#FFFFFF", trait="#1E1A20"), "blanc": dict(robe="#F0EBE1", raie="#F0EBE1", plastron="#F7F3EB", chaussette="#F7F3EB", truffe="#DDA098", oreille="#E6DAD0", pavillon="#EBC4B8", oeil="#7FAFC2", pupille="#14100D", reflet="#FFFFFF", trait="#9A8C82")}


def tete_chat(s, r):
    """ronde, le museau court, de grands yeux devant"""
    r.boule("tete", (0, .005, .000), (.0420, .0370, .0400), fond=.012); r.boule("tete", (.0190, -.0095, .0170), (.0235, .0195, .0215), miroir=True, fond=.014); r.boule("tete", (.0075, -.0125, .0350), (.0120, .0100, .0115), miroir=True, fond=.009); r.boule("tete", (0, .002, .0335), (.0100, .0135, .0130), fond=.012); r.boule("machoire", (0, -.0225, .0300), (.0115, .0080, .0120), fond=.009)
    r.tube("oreille_g", [(.0245, .026, -.003, .0165, .0085), (.0300, .044, -.006, .0110, .0060), (.0360, .063, -.009, .0014, .0014)], miroir=True, part=s.part("oreille", .0022, (170, 70, 28)))
    P, n, R = r.oeil("tete", (.0180, .0050, .0400), .0098, .92, 8, .20, 0); s.boule("tete", P + n * .0026, (.0016, .0074, .0036), tourne=R, miroir=True, part=s.part("pupille", .0008, (60, 20, 0))); s.boule("tete", P + n * .0040 + [-.0028, .0036, 0], .0017, miroir=True, part=s.part("reflet", .0007, (24, 0, 0)))
    r.boule("tete", (0, -.0060, .0468), (.0046, .0032, .0030), part=s.part("truffe", .0008, (60, 24, 0)))
    r.trait("tete", [(0, -.0135, .0470), (.0050, -.0185, .0440), (.0120, -.0170, .0400)], .0010, miroir=True)
    r.zone("plastron", lambda p: np.minimum(-.0015 - p[:, 1] - .22 * np.maximum(0, np.abs(p[:, 0]) - .014), p[:, 2] - .012)); [r.trait("tete", q, .0022, piece="raie", miroir=m, triangles=(40, 16, 0), creux=.5) for q, m in (([(0, .040, .006), (0, .034, .022), (0, .024, .031)], False), ([(.009, .040, .006), (.0085, .033, .021), (.008, .024, .030)], True), ([(.036, .006, .020), (.041, .001, .008), (.041, -.004, -.004)], True))]
    r.zone("pavillon", lambda p: np.minimum(np.minimum(p[:, 2] + .0005 + .16 * (p[:, 1] - .03), .0088 - .24 * (p[:, 1] - .030) - np.abs(np.abs(p[:, 0]) - .0255 - .30 * (p[:, 1] - .028))), p[:, 1] - .031), ["oreille"])


@espece
def chat_assis():
    """assis, les pattes de devant bien droites, la queue enroulée autour des pieds"""
    H = (0, .300, .036); OS = {"corps": (None, (0, .10, -.05)), "cou1": ("corps", (0, .220, .004)), "cou2": ("cou1", (0, .262, .022)), "tete": ("cou2", H), "machoire": ("tete", (0, .28, .05)), "queue1": ("corps", (0, .03, -.13)), "queue2": ("queue1", (.095, .016, -.11)), "queue3": ("queue2", (.095, .016, -.02))}
    s = Sculpture("chat_assis", OS, pas=.0027, triangles=(3800, 1250, 360), lisse=1.8); r = Repere(s, H, 2)
    for c, x in (("_g", 1), ("_d", -1)): OS["oreille" + c] = ("tete", r.p((.0265 * x, .030, -.004)))
    s.noms = list(OS)
    s.tube("corps", [(0, .052, -.112, .038, .044), (0, .088, -.088, .053, .066), (0, .140, -.045, .053, .069), (0, .192, -.010, .046, .057), (0, .230, .008, .039, .046)]); s.tube("cou1", [(0, .222, .004, .038, .046), (0, .262, .020, .032, .037), (0, .285, .030, .030, .033)], fond=.025); s.boule("corps", (0, .190, .026), (.032, .048, .024), fond=.026)
    s.boule("corps", (.036, .070, -.060), (.027, .054, .060), tourne=(18, 0, 0), miroir=True, fond=.011); s.tube("corps", [(.043, .022, -.090, .013, .015), (.045, .013, -.050, .0125, .0115), (.045, .011, .004, .0120, .0100), (.045, .010, .022, .0130, .0095)], miroir=True, fond=.009)
    s.tube("corps", [(.0215, .195, .016, .0185, .030), (.0225, .145, .028, .0140, .020), (.0205, .085, .037, .0110, .0128), (.0190, .035, .041, .0105, .0110), (.0190, .013, .044, .0115, .0110), (.0190, .010, .054, .0132, .0100)], miroir=True, fond=.011)
    q = s.part("robe", .0032, (420, 170, 56)); s.tube("queue1", [(.004, .036, -.138, .016, .016), (.045, .020, -.158, .0155, .0155), (.085, .016, -.128, .0150, .0150)], part=q); s.tube("queue2", [(.085, .016, -.128, .015, .015), (.103, .0155, -.075, .0148, .0148), (.097, .015, -.020, .0145, .0145)], part=q, fond=.004); s.tube("queue3", [(.097, .015, -.020, .0145, .0145), (.078, .0145, .030, .0135, .0135), (.050, .014, .062, .0110, .0110), (.040, .013, .070, .0060, .0060)], part=q, fond=.004)
    tete_chat(s, r); s.trait("corps", [(.060, .030, -.008), (.066, .072, .000), (.063, .108, -.022), (.056, .126, -.056)], .0014, miroir=True)
    for q in ([(.004, .212, -.048), (.030, .196, -.036), (.044, .168, -.020)], [(.004, .184, -.082), (.036, .164, -.070), (.052, .132, -.050)], [(.004, .148, -.112), (.038, .130, -.104), (.056, .098, -.086)], [(.004, .108, -.136), (.034, .092, -.132), (.052, .064, -.114)]): s.trait("corps", q, .0052, piece="raie", miroir=True, triangles=(64, 26, 0), creux=.55)
    s.zone("raie", lambda p: .008 - np.abs(((np.arctan2(p[:, 0], p[:, 2] + .05) * .09) % .034) - .017), ["robe_"])
    s.zone("plastron", lambda p: np.where((p[:, 1] > .120) & (p[:, 1] < .272), np.minimum(.024 - np.abs(p[:, 0]) - .16 * np.maximum(0, .19 - p[:, 1]), p[:, 2] - .022), -1)); s.zone("chaussette", lambda p: np.where((p[:, 2] > .020) & (np.abs(p[:, 0]) < .036), .034 - p[:, 1], np.where((np.abs(p[:, 0]) > .030) & (p[:, 2] > -.010), .024 - p[:, 1], -1)))
    ecrire("chat_assis", s, ROBES_CHAT, {"assis": {}}, {}, long=.38, large=.15, vue=.32, doux=.014)


# ---------------------------------------------------------------- la marmotte
ROBES_MARMOTTE = {"brune": dict(robe="#94714E", ventre="#C99C66", truffe="#1C1413", museau="#BBA68C", calotte="#5E4634", bout="#3A2A22", oreille="#7A5A40", patte="#AD8054", oeil="#150D0A", reflet="#FFFFFF", trait="#543A28")}


def tete_marmotte(s, r):
    """un bloc : le crâne plat, le nez rond et court, les joues pleines, de toutes petites oreilles"""
    r.profil("tete", [(-.040, .030, -.040, .040), (-.010, .044, -.044, .049), (.024, .043, -.042, .046), (.052, .030, -.036, .034), (.072, .016, -.030, .024), (.080, .004, -.024, .015)], fond=.02, carre=2.3); r.boule("tete", (.030, -.014, .010), (.028, .030, .036), miroir=True, fond=.02)
    r.boule("oreille_g", (.043, .036, -.016), (.0135, .0145, .0060), miroir=True, part=s.part("oreille", .002, (80, 34, 0))); r.oeil("tete", (.040, .020, .034), .0085, .95); r.nez("tete", (0, .0130, .0900), (.0130, .0092, .0070))
    r.trait("tete", [(0, -.0100, .080), (.008, -.0165, .074), (.018, -.0150, .062)], .0014, miroir=True)
    r.zone("museau", lambda p: loin(p, (0, -.012, .078), (.029, .024, .030)) * .02); r.zone("calotte", lambda p: np.minimum(p[:, 1] - .036 + .20 * np.maximum(0, np.abs(p[:, 0]) - .022), .046 - p[:, 2]))


@espece
def marmotte_debout():
    """dressée devant son terrier : une bouteille aux épaules rondes, assise sur ses pieds, les petites mains sur le ventre"""
    H = (0, .425, .010); OS = {"corps": (None, (0, .10, -.03)), "cou1": ("corps", (0, .330, -.008)), "cou2": ("cou1", (0, .375, .000)), "tete": ("cou2", H), "machoire": ("tete", (0, .40, .04))}
    s = Sculpture("marmotte_debout", OS, pas=.0038, triangles=(3600, 1200, 340), lisse=2.); r = Repere(s, H, 2)
    for c, x in (("_g", 1), ("_d", -1)): OS["oreille" + c] = ("tete", r.p((.040 * x, .032, -.014)))
    s.noms = list(OS)
    s.tube("corps", [(0, .040, -.045, .070, .066), (0, .095, -.045, .091, .082), (0, .165, -.036, .090, .080), (0, .235, -.024, .078, .070), (0, .300, -.014, .066, .060), (0, .345, -.008, .056, .052)]); s.tube("cou1", [(0, .335, -.008, .057, .053), (0, .395, .002, .049, .047)], fond=.03)
    s.boule("corps", (.052, .072, .008), (.038, .058, .046), miroir=True, fond=.018); s.tube("corps", [(.056, .022, .020, .021, .018), (.060, .016, .058, .020, .014), (.062, .013, .082, .017, .011)], miroir=True, fond=.012)
    s.tube("corps", [(.056, .315, .012, .024, .027), (.070, .262, .036, .0185, .0195), (.054, .232, .070, .0150, .0150), (.036, .240, .084, .0135, .0125), (.028, .236, .088, .0125, .0110)], miroir=True, fond=.010)
    s.tube("corps", [(0, .030, -.110, .028, .024), (0, .022, -.165, .029, .020), (0, .020, -.215, .021, .016)], fond=.02); tete_marmotte(s, r)
    s.trait("corps", [(.086, .110, .000), (.078, .124, .034), (.066, .100, .054)], .0020, miroir=True)
    s.zone("ventre", lambda p: np.where((p[:, 1] < .345) & (p[:, 2] > -.02), p[:, 2] - .018 - .55 * np.maximum(0, np.abs(p[:, 0]) - .034) + .10 * np.maximum(0, .15 - p[:, 1]), -1)); s.zone("patte", lambda p: np.where((p[:, 2] > .055) & (p[:, 1] > .20) & (p[:, 1] < .27), .050 - np.abs(p[:, 0]), np.where((p[:, 2] > .02) & (np.abs(p[:, 0]) > .03), .030 - p[:, 1], -1))); s.zone("bout", lambda p: -.180 - p[:, 2])
    ecrire("marmotte_debout", s, ROBES_MARMOTTE, {"guet": {}, "siffle": {"cou1": (-5, 0, 0), "tete": (-9, 0, 0)}}, {}, long=.30, large=.22, vue=.35, doux=.03)


@espece
def marmotte():
    """à quatre pattes : large, basse, le dos rond ; elle trottine vers son terrier"""
    H = (0, .195, .196); OS = quadrupede((0, .12, 0), (0, .13, -.05), (0, .15, .115), (0, .165, .155), H, (0, .175, .23), (.040, .23, .180), [(0, .125, -.205), (0, .10, -.28), (0, .09, -.34)],
        [(.052, .130, .095), (.064, .085, .070), (.056, .038, .092)], [(.052, .130, -.125), (.072, .085, -.070), (.060, .040, -.150)]); PIEDS = {"av": (.056, 0, .100), "ar": (.060, 0, -.115)}
    s = Sculpture("marmotte", OS, pas=.0038, triangles=(3000, 1050, 320), lisse=2.)
    profil(s, "bassin", [(-.205, .170, .080, .050), (-.170, .212, .055, .078), (-.100, .236, .045, .094), (-.020, .236, .045, .094)]); profil(s, "corps", [(-.020, .236, .045, .094), (.060, .226, .052, .084), (.120, .218, .070, .066)], fond=.03); s.tube("cou1", [(0, .150, .105, .060, .066), (0, .180, .165, .052, .054)], fond=.03)
    pattes(s, OS, PIEDS, [(.030, .042), (.026, .033), (.021, .025), (.0185, .0205), (.0170, .0180), (.0160, .0165), (.0165, .0175), (.0180, .0190)], [(.038, .054), (.037, .050), (.028, .036), (.0205, .0260), (.0175, .0200), (.0165, .0175), (.0175, .0185), (.0190, .0200)], fond=.02, orteil=(.0195, .0125, .0300))
    s.tube("queue1", [(0, .135, -.190, .030, .028), (0, .100, -.280, .031, .028)], fond=.02); s.tube("queue2", [(0, .100, -.280, .031, .028), (0, .088, -.350, .022, .020)], fond=.01); tete_marmotte(s, Repere(s, H, 6)); s.trait("bassin", [(.094, .075, -.058), (.098, .125, -.052), (.090, .170, -.080)], .0020, miroir=True)
    s.zone("ventre", lambda p: np.where(p[:, 2] < .14, .072 - p[:, 1] - .5 * np.maximum(0, np.abs(p[:, 0]) - .06), -1)); s.zone("patte", lambda p: .055 - p[:, 1]); s.zone("bout", lambda p: -.29 - p[:, 2])
    course = allure(OS, PIEDS, 16, .16, .36, (.035, .03), {"av_g": .42, "av_d": .52, "ar_g": .92, "ar_d": .98}, {}, av=(-24, 40, 70), ar=(-18, 42, 56), corps=lambda u: {"place": (0, .012, 0), "corps": (-8 * np.cos(2 * np.pi * (u - .05)), 0, 0), "bassin": (14 * np.cos(2 * np.pi * (u - .05)), 0, 0)})
    ecrire("marmotte", s, ROBES_MARMOTTE, {"debout": {}, "broute": {"cou1": (20, 0, 0), "tete": (20, 0, 0)}}, {"course": course}, long=.5, large=.2, vue=.35)


# ---------------------------------------------------------------- l'écureuil
ROBES_ECUREUIL = {"roux": dict(robe="#BC5A2E", ventre="#F5EBDC", nez="#3A2420", queue="#AE4C20", oreille="#8E3E1E", oeil="#150D0A", reflet="#FFFFFF", trait="#6A2C14", noisette="#8A5A2E"), "brun": dict(robe="#74503A", ventre="#EADFCE", nez="#2A1C18", queue="#5E3A28", oreille="#4E3022", oeil="#0E0A08", reflet="#FFFFFF", trait="#3A2418", noisette="#8A5A2E")}


def tete_ecureuil(s, r):
    """ronde et courte, l'œil très grand, de longs pinceaux aux oreilles"""
    r.borne = ((0, -.004, .012), (.040, .0235, .034))
    r.profil("tete", [(-.018, .010, -.016, .015), (-.004, .0195, -.0180, .0205), (.010, .0190, -.0170, .0205), (.022, .0100, -.0150, .0150), (.031, .0010, -.0125, .0085), (.0345, -.0030, -.0100, .0045)], fond=.008)
    r.tube("oreille_g", [(.0115, .0145, -.004, .0070, .0042), (.0150, .0280, -.007, .0052, .0032), (.0175, .0400, -.010, .0024, .0018), (.0190, .0500, -.013, .0006, .0006)], miroir=True, part=s.part("oreille", .0013, (130, 54, 20))); r.oeil("tete", (.0195, .0040, .0125), .0062, .95); r.boule("tete", (0, -.0045, .0345), (.0030, .0024, .0022), part=s.part("nez", .0005, (40, 16, 0)))
    r.zone("ventre", lambda p: -.0075 - p[:, 1] + .10 * p[:, 2])


@espece
def ecureuil_assis():
    """assis sur ses cuisses, une noisette entre les mains, le panache remonté dans le dos"""
    H = (0, .158, .026); OS = {"corps": (None, (0, .040, -.012)), "cou1": ("corps", (0, .115, .008)), "cou2": ("cou1", (0, .135, .014)), "tete": ("cou2", H), "machoire": ("tete", (0, .15, .04)), "queue1": ("corps", (0, .030, -.045)), "queue2": ("queue1", (0, .090, -.082)), "queue3": ("queue2", (0, .150, -.075))}
    s = Sculpture("ecureuil_assis", OS, pas=.0016, triangles=(3000, 1050, 320), lisse=1.8); r = Repere(s, H, 10)
    for c, x in (("_g", 1), ("_d", -1)): OS["oreille" + c] = ("tete", r.p((.0125 * x, .016, -.004)))
    s.noms = list(OS)
    s.tube("corps", [(0, .024, -.026, .024, .024), (0, .044, -.022, .0315, .032), (0, .074, -.012, .0285, .029), (0, .104, .000, .0225, .0225), (0, .122, .008, .0185, .0185)]); s.tube("cou1", [(0, .118, .006, .0185, .019), (0, .144, .016, .0160, .0160)], fond=.010)
    s.boule("corps", (.0205, .034, -.004), (.0165, .0275, .0270), tourne=(20, 0, 0), miroir=True, fond=.006); s.tube("corps", [(.0235, .0085, -.014, .0075, .0075), (.0250, .0060, .010, .0072, .0056), (.0255, .0050, .030, .0062, .0046)], miroir=True, fond=.005)
    s.tube("corps", [(.0185, .108, .012, .0085, .0105), (.0230, .092, .026, .0066, .0076), (.0165, .096, .044, .0052, .0056), (.0080, .108, .050, .0050, .0046)], miroir=True, fond=.004); s.boule("corps", (0, .1125, .0530), (.0085, .0080, .0080), part=s.part("noisette", .0013, (80, 34, 0)))
    q = s.part("queue", .0021, (620, 250, 80)); s.tube("queue1", [(0, .026, -.040, .009, .009), (0, .034, -.066, .017, .017), (0, .062, -.084, .023, .022), (0, .090, -.086, .0265, .025)], part=q); s.tube("queue2", [(0, .090, -.086, .0265, .025), (0, .122, -.078, .0275, .026), (0, .150, -.074, .026, .025)], part=q, fond=.004); s.tube("queue3", [(0, .150, -.074, .026, .025), (0, .180, -.086, .022, .021), (0, .192, -.108, .015, .015), (0, .184, -.126, .004, .004)], part=q, fond=.004)
    tete_ecureuil(s, r); s.trait("corps", [(.036, .018, .012), (.038, .042, .018), (.036, .060, .002), (.033, .066, -.018)], .0009, miroir=True)
    s.zone("ventre", lambda p: np.where(p[:, 1] < .148, np.minimum(p[:, 2] - .012 + .16 * np.maximum(0, .08 - p[:, 1]) - .10 * np.maximum(0, p[:, 1] - .10), .0150 - np.abs(p[:, 0])), -1))
    ecrire("ecureuil_assis", s, ROBES_ECUREUIL, {"assis": {}, "ronge": {"cou1": (6, 0, 0), "tete": (8, 0, 0)}}, {}, long=.20, large=.085, vue=.2, doux=.009)


@espece
def ecureuil():
    """en bonds, le corps allongé, la queue qui flotte derrière"""
    H = (0, .112, .094); OS = quadrupede((0, .072, 0), (0, .078, -.02), (0, .086, .050), (0, .098, .074), H, (0, .108, .10), (.012, .128, .090), [(0, .082, -.078), (0, .092, -.115), (0, .108, -.165)],
        [(.016, .074, .046), (.020, .049, .034), (.017, .024, .044)], [(.018, .078, -.046), (.026, .050, -.014), (.021, .024, -.066)]); PIEDS = {"av": (.017, 0, .048), "ar": (.021, 0, -.040)}
    s = Sculpture("ecureuil", OS, pas=.0017, triangles=(2600, 900, 300), lisse=1.8)
    profil(s, "bassin", [(-.078, .092, .068, .012), (-.060, .102, .056, .022), (-.030, .106, .050, .0265), (-.004, .104, .050, .0260)]); profil(s, "corps", [(-.004, .104, .050, .0260), (.030, .101, .051, .0235), (.056, .104, .060, .0180)], fond=.01); s.tube("cou1", [(0, .082, .046, .0185, .0215), (0, .104, .078, .0155, .0165)], fond=.010)
    pattes(s, OS, PIEDS, [(.0095, .016), (.0080, .0115), (.0062, .0075), (.0055, .0060), (.0052, .0054), (.0050, .0052), (.0054, .0056), (.0060, .0062)], [(.0145, .024), (.0145, .022), (.0100, .0140), (.0070, .0095), (.0060, .0068), (.0058, .0058), (.0060, .0060), (.0066, .0062)], fond=.007, orteil=(.0070, .0048, .0120))
    q = s.part("queue", .0021, (520, 210, 70)); s.tube("queue1", [(0, .084, -.072, .008, .008), (0, .090, -.098, .016, .015), (0, .096, -.122, .021, .020)], part=q); s.tube("queue2", [(0, .096, -.122, .021, .020), (0, .106, -.165, .0225, .0215)], part=q, fond=.004); s.tube("queue3", [(0, .106, -.165, .0225, .0215), (0, .116, -.210, .0165, .0155), (0, .120, -.240, .004, .004)], part=q, fond=.004)
    tete_ecureuil(s, Repere(s, H, 8)); s.zone("ventre", lambda p: np.where(p[:, 2] < .085, .062 + .20 * np.maximum(0, p[:, 2] - .02) - p[:, 1] - 1.4 * np.maximum(0, np.abs(p[:, 0]) - .014) - 2 * np.maximum(0, -.05 - p[:, 2]) - 3 * np.maximum(0, .046 - p[:, 1]), -1))
    def file(u): c = np.cos(2 * np.pi * (u - .05)); return {"place": (0, .014 + .012 * np.sin(4 * np.pi * u), 0), "corps": (-3 - 12 * c, 0, 0), "bassin": (24 * c + 4, 0, 0), "cou1": (4 + 8 * c, 0, 0), "queue1": (4 - 10 * c, 0, 0), "queue2": (-6 - 8 * c, 0, 0), "queue3": (-6 - 8 * c, 0, 0)}
    bond = allure(OS, PIEDS, 16, .10, .30, (.022, .020), {"av_g": .44, "av_d": .48, "ar_g": .94, "ar_d": .97}, {}, av=(-28, 44, 80), ar=(18, 86, 104), corps=file)
    robes = {k: {p: c for p, c in v.items() if p not in ("noisette", "trait")} for k, v in ROBES_ECUREUIL.items()}
    ecrire("ecureuil", s, robes, {"debout": {}}, {"bond": bond}, long=.24, large=.07, vue=.2, doux=.009)


@espece
def chat():
    """debout ou qui marche, la queue en point d'interrogation ; couché, les pattes devant"""
    H = (0, .288, .176); OS = quadrupede((0, .20, 0), (0, .205, -.05), (0, .215, .115), (0, .250, .150), H, (0, .268, .20), (.0265, .318, .172), [(0, .230, -.165), (0, .215, -.265), (0, .205, -.355)],
        [(.029, .195, .105), (.032, .128, .080), (.027, .060, .096)], [(.030, .205, -.110), (.038, .132, -.060), (.029, .078, -.152)]); PIEDS = {"av": (.027, 0, .098), "ar": (.029, 0, -.132)}
    s = Sculpture("chat", OS, pas=.0028, triangles=(3400, 1150, 340), lisse=1.8)
    profil(s, "bassin", [(-.166, .238, .190, .026), (-.135, .251, .163, .039), (-.070, .251, .147, .047), (0, .245, .140, .048)]); profil(s, "corps", [(0, .245, .140, .048), (.070, .246, .136, .044), (.125, .252, .152, .033)], fond=.02)
    s.tube("cou1", [(0, .205, .110, .034, .046), (0, .240, .145, .030, .038)], fond=.02); s.tube("cou2", [(0, .240, .145, .030, .038), (0, .270, .166, .028, .032)], fond=.015)
    pattes(s, OS, PIEDS, [(.020, .034), (.0165, .024), (.0125, .0155), (.0112, .0128), (.0108, .0114), (.0102, .0106), (.0110, .0116), (.0125, .0130)], [(.025, .042), (.024, .035), (.0170, .0240), (.0118, .0165), (.0104, .0130), (.0102, .0106), (.0110, .0116), (.0125, .0130)], fond=.012, orteil=(.0138, .0105, .0190))
    q = s.part("robe", .0032, (300, 120, 44)); s.tube("queue1", [(0, .232, -.158, .016, .016), (0, .215, -.265, .0148, .0148)], part=q); s.tube("queue2", [(0, .215, -.265, .0148, .0148), (0, .205, -.355, .0142, .0142)], part=q, fond=.005); s.tube("queue3", [(0, .205, -.355, .0142, .0142), (0, .200, -.425, .0120, .0120), (0, .200, -.442, .006, .006)], part=q, fond=.005)
    tete_chat(s, Repere(s, H, 2))
    for q in ([(.004, .247, .050), (.034, .226, .052), (.046, .196, .046)], [(.004, .248, .005), (.036, .226, .004), (.049, .188, -.002)], [(.004, .252, -.040), (.036, .230, -.040), (.049, .190, -.042)], [(.004, .254, -.085), (.036, .232, -.086), (.048, .192, -.084)], [(.004, .250, -.125), (.032, .226, -.130), (.043, .186, -.124)]): s.trait("corps" if q[0][2] > -.02 else "bassin", q, .0050, piece="raie", miroir=True, triangles=(64, 26, 0), creux=.55)
    s.zone("raie", lambda p: .008 - np.abs(((p[:, 2]) % .034) - .017), ["robe_"]); s.zone("plastron", lambda p: np.where((p[:, 2] > .10) & (p[:, 1] < .262), np.minimum(.022 - np.abs(p[:, 0]), p[:, 2] - .118 - .62 * (p[:, 1] - .165)), -1)); s.zone("chaussette", lambda p: .030 - p[:, 1])
    couche = tete_basse(OS, PIEDS, (0, .28, .22), (.16, .20), 0, corps=0) if False else {"place": (0, -.128, 0), "cou1": (-12, 0, 0), "tete": (8, 0, 0), "queue1": (-14, 30, 0), "queue2": (-2, 56, 0), "queue3": (0, 62, 0)}
    for i, c in enumerate("gd"): couche = pied(OS, PIEDS, couche, "ar", i, .09, 0, -86); couche[f"av3_{c}"] = (0, 0, 0); couche[f"av2_{c}"] = (-92, 0, 0); couche[f"av1_{c}"] = (10, 0, 0)
    haut = {"queue1": (58, 0, 0), "queue2": (22, 0, 0), "queue3": (-40, 0, 0)}
    marche = allure(OS, PIEDS, 20, .15, .62, (.018, .016), {"ar_g": 0, "av_g": .23, "ar_d": .5, "av_d": .73}, {}, av=(-12, 28, 54), ar=(-8, 26, 44), corps=lambda u: {"place": (0, -.004 + .002 * np.cos(4 * np.pi * u), 0), "cou1": (10, 0, 0), "tete": (-6, 0, 0), "queue1": (58, 0, 5 * np.sin(2 * np.pi * u)), "queue2": (22, 0, 6 * np.sin(2 * np.pi * u)), "queue3": (-40, 0, 0)})
    ecrire("chat", s, ROBES_CHAT, {"debout": haut, "couche": couche}, {"marche": marche}, long=.42, large=.12, vue=.32)


# ---------------------------------------------------------------- le chevreuil
ROBES_CHEVREUIL = {"ete": dict(robe="#B96C34", ventre="#DDB488", miroir="#F6EEDF", sabot="#2A2020", truffe="#1E1716", menton="#F3E9DA", masque="#8E4F26", oreille="#A05C2C", pavillon="#EBD3B6", bois="#7E5E42", oeil="#160E0B", reflet="#FFFFFF", trait="#6E3A1A"),
                   "hiver": dict(robe="#86705A", ventre="#B5A08A", miroir="#F6F0E4", sabot="#2A2220", truffe="#1E1716", menton="#EFE6D8", masque="#5E4C3E", oreille="#726050", pavillon="#CDBBA6", bois="#6E5846", oeil="#120D0C", reflet="#FFFFFF", trait="#4A3A2E")}


def tete_chevreuil(s, r, bois):
    """fine, le front bombé, le nez noir et mouillé, l'œil grand et sombre, de larges oreilles"""
    r.borne = ((0, 0, .06), (.2, .3, .16))
    r.profil("tete", [(-.036, .030, -.036, .034), (.000, .046, -.045, .045), (.038, .042, -.044, .045), (.076, .024, -.037, .0335), (.114, .011, -.031, .0250), (.142, .005, -.028, .0215), (.155, -.002, -.023, .0130)], fond=.02)
    r.tube("oreille_g", [(.032, .026, -.012, .015, .010), (.062, .056, -.018, .0255, .0105), (.092, .094, -.022, .0240, .0085), (.112, .128, -.024, .0060, .0040)], miroir=True, part=s.part("oreille", .004, (240, 100, 34))); r.oeil("tete", (.044, .012, .042), .0145, .86, 10); r.boule("tete", (0, .0005, .1545), (.0125, .0100, .0080), part=s.part("truffe", .0018, (90, 40, 14)))
    if bois: b = s.part("bois", .004, (320, 130, 44)); r.tube("tete", [(.019, .040, .010, .0115, .0115), (.027, .090, .004, .0100, .0100), (.040, .145, .006, .0080, .0080), (.042, .195, -.006, .0025, .0025)], miroir=True, part=b); r.tube("tete", [(.031, .108, .004, .0075, .0075), (.038, .142, .036, .0025, .0025)], miroir=True, part=b, fond=.006); r.tube("tete", [(.040, .150, .004, .0070, .0070), (.044, .178, -.026, .0025, .0025)], miroir=True, part=b, fond=.006)
    r.trait("tete", [(.004, -.0165, .153), (.014, -.0160, .140), (.022, -.0140, .118)], .0018, miroir=True)
    r.zone("menton", lambda p: np.minimum(-.0150 - p[:, 1], p[:, 2] - .098)); r.zone("masque", lambda p: np.minimum(np.minimum(p[:, 2] - .118, .150 - p[:, 2]), p[:, 1] + .013)); r.zone("menton", lambda p: np.minimum(p[:, 2] - .140, p[:, 1] - .001) * .5 if False else np.full(len(p), -1.)); r.zone("pavillon", lambda p: np.minimum(p[:, 2] + .0165 + .10 * (p[:, 1] - .05), np.minimum(p[:, 1] - .040, .112 - p[:, 1])), ["oreille"])


def _chevreuil(nom, bois):
    H = (0, .918, .452); OS = quadrupede((0, .58, 0), (0, .62, -.12), (0, .62, .28), (0, .76, .375), H, (0, .89, .50), (.032, .95, .448), [(0, .665, -.41), (0, .63, -.44), (0, .60, -.45)],
        [(.058, .60, .250), (.066, .455, .192), (.055, .250, .224)], [(.056, .640, -.300), (.078, .470, -.196), (.055, .305, -.405)]); PIEDS = {"av": (.054, 0, .232), "ar": (.054, 0, -.362)}; MUSEAU = (0, .872, .60)
    s = Sculpture(nom, OS, pas=.0062, triangles=(3800, 1300, 380), lisse=1.8)
    profil(s, "bassin", [(-.415, .665, .560, .040), (-.385, .706, .512, .074), (-.310, .726, .462, .099), (-.190, .716, .434, .108), (-.040, .697, .413, .112)]); profil(s, "corps", [(-.040, .697, .413, .112), (.090, .688, .398, .110), (.190, .694, .400, .095), (.270, .694, .440, .070), (.310, .680, .490, .048)], fond=.03)
    s.tube("cou1", [(0, .585, .245, .062, .120), (0, .680, .320, .049, .086), (0, .770, .378, .041, .064)], fond=.05); s.tube("cou2", [(0, .770, .378, .041, .064), (0, .850, .420, .037, .052), (0, .900, .445, .035, .046)], fond=.03)
    pattes(s, OS, PIEDS, [(.035, .074), (.029, .052), (.0205, .030), (.0155, .0195), (.0168, .0190), (.0112, .0135), (.0148, .0170), (.0165, .0225)], [(.044, .098), (.042, .080), (.0285, .046), (.0175, .0285), (.0150, .0220), (.0118, .0148), (.0148, .0170), (.0165, .0225)], fond=.028)
    tete_chevreuil(s, Repere(s, H, 16), bois); s.trait("bassin", [(.098, .470, -.205), (.110, .560, -.200), (.104, .650, -.245)], .0026, miroir=True); s.trait("corps", [(.092, .470, .165), (.098, .560, .165), (.084, .640, .200)], .0022, miroir=True)
    s.zone("ventre", lambda p: np.where(p[:, 2] < .24, .438 - p[:, 1] + .02 * np.clip(-p[:, 2] * 4, 0, 1) - 1.2 * np.maximum(0, np.abs(p[:, 0]) - .060) - 2 * np.maximum(0, np.abs(p[:, 2] + .03) - .13) - 3 * np.maximum(0, .392 - p[:, 1]), -1)); s.zone("miroir", lambda p: loin(p, (0, .610, -.425), (.072, .088, .070)) * .07); s.zone("sabot", lambda p: .034 - p[:, 1])
    robes = {k: {q: c for q, c in v.items() if bois or q != "bois"} for k, v in ROBES_CHEVREUIL.items()}
    basse = tete_basse(OS, PIEDS, MUSEAU, (.04, .63), 44, av=(.11, -.07), ar=(-.03, .04), corps=5); alerte = {"cou1": (-8, 0, 0), "cou2": (-4, 0, 0), "tete": (10, 0, 0)}
    marche = allure(OS, PIEDS, 20, .38, .62, (.06, .05), {"ar_g": 0, "av_g": .23, "ar_d": .5, "av_d": .73}, {}, av=(-12, 26, 50), ar=(-8, 26, 44), corps=lambda u: {"place": (0, -.012 + .006 * np.cos(4 * np.pi * u), 0), "cou1": (12 + 4 * np.cos(4 * np.pi * u), 0, 0), "tete": (-8 - 3 * np.cos(4 * np.pi * u), 0, 0)})
    def vole(u): h = np.sin(np.pi * np.clip((u - .30) / .52, 0, 1)); return {"place": (0, -.03 + .26 * h, 0), "corps": (-9 * np.cos(2 * np.pi * (u - .30)), 0, 0), "bassin": (8 * np.sin(2 * np.pi * (u - .15)), 0, 0), "cou1": (8 + 7 * np.cos(2 * np.pi * (u - .30)), 0, 0), "oreille_g": (-20, 0, 0), "oreille_d": (-20, 0, 0)}
    bond = allure(OS, PIEDS, 24, .46, .24, (.36, .21), {"av_g": .82, "av_d": .90, "ar_g": .08, "ar_d": .12}, {}, av=(-20, 40, 96), ar=(-14, 44, 62), corps=vole)
    ecrire(nom, s, robes, {"debout": {}, "brouter": basse, "alerte": alerte}, {"marche": marche, "bond": bond}, long=1.05, large=.28, vue=.75)


@espece
def chevreuil():
    """le brocard : fin, la croupe plus haute que le garrot, le miroir blanc, de petits bois"""
    _chevreuil("chevreuil", True)


@espece
def chevrette():
    """la chevrette : la même, sans bois"""
    _chevreuil("chevrette", False)


# ---------------------------------------------------------------- la vache et son veau
ROBES_VACHE = {"salers": dict(robe="#8E3E20", mufle="#D9A183", naseau="#3A1C14", sabot="#3B2A22", pis="#C98B6E", toupet="#5C2714", oreille="#7E351B", creux="#C98B6E", corne="#EFE2C2", pointe="#4A3A30", oeil="#160D0A", reflet="#FFFFFF", trait="#4E1E0E"),
               "charolaise": dict(robe="#F0E4CA", mufle="#E9BBA0", naseau="#8A5B4A", sabot="#6B5A48", pis="#E9BFA6", toupet="#F6EEDC", oreille="#E6D8BA", creux="#E7B79C", corne="#F1E6CB", pointe="#B79F7C", oeil="#1E1614", reflet="#FFFFFF", trait="#A8916E"),
               "limousine": dict(robe="#BC6E34", mufle="#EDC9A8", naseau="#7A4630", sabot="#5A4030", pis="#DDA67E", toupet="#D79A5C", oreille="#AA5E29", creux="#E3B48C", corne="#EADBB8", pointe="#8A745A", oeil="#1A100C", reflet="#FFFFFF", trait="#74401A")}


def tete_vache(s, r, veau=False):
    """longue et large, le front plat, l'œil doux sur le côté, le mufle humide, les naseaux bien ouverts"""
    r.profil("tete", [(-.060, .070, -.090, .088), (.015, .104, -.128, .116), (.095, .098, -.134, .121), (.185, .076, -.116, .099), (.275, .060, -.098, .083), (.350, .054, -.092, .084), (.405, .046, -.086, .090), (.440, .026, -.066, .072)], fond=.05, carre=2.5)
    r.boule("machoire", (0, -.096, .335), (.062, .028, .080), fond=.03); r.boule("tete", (.086, .058, .100), (.036, .034, .055), miroir=True, fond=.04)   # la lèvre ; l'arcade au-dessus de l'œil
    r.boule("oreille_g", (.200, .028, -.012), (.112, .046, .026), tourne=(0, 14, -10), miroir=True, part=s.part("oreille", .005, (260, 110, 34))); r.oeil("tete", (.125, .030, .110), .0270, .78, 8); r.boule("tete", (.0400, -.008, .4380), (.0165, .0125, .0110), tourne=(0, 24, 24), miroir=True, part=s.part("naseau", .003, (90, 36, 0)))
    r.trait("tete", [(0, -.066, .444), (.040, -.074, .425), (.074, -.068, .372), (.086, -.058, .318)], .0042, miroir=True)
    r.zone("mufle", lambda p: p[:, 2] - .345 - .35 * np.maximum(0, p[:, 1] - .03)); r.zone("creux", lambda p: np.minimum(p[:, 2] + .012 + .24 * (np.abs(p[:, 0]) - .20) * -1, .034 - np.abs(p[:, 1] - .028 + .176 * (np.abs(p[:, 0]) - .20)) - .18 * np.abs(np.abs(p[:, 0]) - .21)), ["oreille"])


def _vache(nom, robes, lyre):
    """carrée, profonde, le dos droit, les hanches saillantes, le fanon sous l'encolure, le jarret bien dessiné. Salers : rouge acajou, frisée, les cornes en lyre"""
    H = (0, 1.335, .975); OS = quadrupede((0, 1.0, 0), (0, 1.10, -.25), (0, 1.12, .50), (0, 1.26, .78), H, (0, 1.28, 1.06), (.10, 1.36, .97), [(0, 1.32, -.86), (0, 1.02, -.955), (0, .74, -.955)],
        [(.185, 1.00, .520), (.200, .765, .430), (.180, .425, .462)], [(.165, 1.09, -.560), (.215, .775, -.400), (.180, .510, -.690)]); PIEDS = {"av": (.178, 0, .470), "ar": (.178, 0, -.625)}; MUFLE = (0, 1.06, 1.33)
    s = Sculpture(nom, OS, pas=.0105, triangles=(5200, 1800, 480), lisse=1.6)
    profil(s, "bassin", [(-.870, 1.310, 1.060, .110), (-.810, 1.365, .940, .195), (-.660, 1.378, .800, .262), (-.440, 1.368, .690, .312), (-.140, 1.348, .620, .350)], carre=2.6); profil(s, "corps", [(-.140, 1.348, .620, .350), (.140, 1.346, .595, .352), (.380, 1.372, .605, .312), (.560, 1.368, .655, .245), (.690, 1.320, .750, .165)], carre=2.5, fond=.05)
    s.boule("bassin", (.225, 1.325, -.440), (.055, .050, .090), miroir=True, fond=.09); s.boule("bassin", (.100, 1.235, -.870), (.045, .060, .050), miroir=True, fond=.07)
    s.tube("cou1", [(0, 1.080, .560, .165, .280), (0, 1.170, .710, .130, .222), (0, 1.235, .840, .108, .178)], fond=.09); s.tube("cou2", [(0, 1.230, .830, .110, .180), (0, 1.310, .940, .096, .140)], fond=.06); s.tube("cou1", [(0, .720, .640, .032, .090), (0, .860, .800, .028, .090), (0, 1.030, .900, .026, .080)], fond=.09)
    pattes(s, OS, PIEDS, [(.100, .185), (.098, .160), (.076, .108), (.058, .070), (.063, .068), (.0415, .0495), (.0540, .0610), (.0680, .0880)], [(.128, .245), (.122, .225), (.088, .145), (.0600, .0900), (.0505, .0720), (.0425, .0530), (.0550, .0630), (.0680, .0880)], fond=.06); s.boule("ar3_g", (.180, .535, -.735), (.030, .052, .034), miroir=True, fond=.04); s.boule("bassin", (0, .690, -.440), (.130, .105, .150), fond=.05)
    s.tube("queue1", [(0, 1.330, -.845, .036, .036), (0, 1.240, -.935, .026, .026), (0, 1.020, -.958, .021, .021)], fond=.03); s.tube("queue2", [(0, 1.020, -.958, .021, .021), (0, .740, -.958, .018, .018)], fond=.01); s.tube("queue3", [(0, .740, -.958, .020, .020), (0, .620, -.958, .044, .040), (0, .500, -.953, .040, .036), (0, .400, -.948, .012, .012)], part=s.part("toupet", triangles=(130, 56, 20)))
    r = Repere(s, H, 34); r.borne = ((0, 0, .19), (.42, .24, .34)); s.boule("tete", r.p((0, .100, .010)), (.080, .042, .070), fond=.04); tete_vache(s, r)
    c = s.part("corne", .005, (320, 140, 44) if lyre else (170, 74, 26)); s.tube("tete", [(.052, 1.440, .975, .038, .038), (.150, 1.468, .970, .034, .034), (.262, 1.492, 1.005, .030, .030), (.338, 1.556, 1.060, .0245, .0245), (.366, 1.650, 1.085, .018, .018), (.418, 1.738, 1.055, .007, .007)] if lyre else [(.052, 1.440, .975, .036, .036), (.140, 1.458, .975, .031, .031), (.218, 1.462, 1.020, .025, .025), (.258, 1.482, 1.082, .016, .016), (.262, 1.505, 1.118, .006, .006)], miroir=True, part=c)
    s.trait("bassin", [(.300, .800, -.420), (.335, .930, -.380), (.330, 1.080, -.420), (.290, 1.200, -.520)], .0065, miroir=True); s.trait("corps", [(.300, .780, .350), (.325, .930, .330), (.300, 1.080, .380), (.250, 1.200, .460)], .0055, miroir=True)
    s.zone("sabot", lambda p: .078 - p[:, 1]); s.zone("pis", lambda p: loin(p, (0, .620, -.44), (.155, .090, .18)) * .09); s.zone("pointe", (lambda p: p[:, 1] - 1.655) if lyre else (lambda p: p[:, 2] - 1.075), ["corne"])
    basse = tendre(OS, {"corps": (4.5, 0, 0), "place": (0, -.03, 0)}, ("cou1", "cou2", "tete"), MUFLE, (.07, 1.32), 30); basse = pied(OS, PIEDS, pied(OS, PIEDS, basse, "av", 0, .16), "av", 1, -.14); basse = pied(OS, PIEDS, pied(OS, PIEDS, basse, "ar", 0, -.10), "ar", 1, .08)
    marche = allure(OS, PIEDS, 24, .60, .66, (.055, .05), {"ar_g": 0, "av_g": .24, "ar_d": .5, "av_d": .74}, {}, av=(-10, 20, 36), ar=(-8, 22, 34), corps=lambda u: {"place": (0, -.020 + .008 * np.cos(4 * np.pi * u), 0), "cou1": (10 + 3 * np.cos(4 * np.pi * u), 0, 0), "tete": (-4 - 2 * np.cos(4 * np.pi * u), 0, 0), "bassin": (0, 0, 2 * np.sin(2 * np.pi * u)), "queue1": (0, 0, 5 * np.sin(2 * np.pi * u))})
    ecrire(nom, s, robes, {"debout": {}, "brouter": basse, "couche": couchee(-.555)}, {"marche": marche}, long=2.2, large=.62)


@espece
def vache(): _vache("vache", {"salers": ROBES_VACHE["salers"]}, True)


@espece
def charolaise(): _vache("charolaise", {k: ROBES_VACHE[k] for k in ("charolaise", "limousine")}, False)


def couchee(bas):
    """couchée, les pattes repliées dessous, la tête haute : elle rumine"""
    q = {"place": (0, bas, 0), "corps": (1, 0, 7), "bassin": (0, 0, 9), "cou1": (-10, 0, -7), "tete": (4, 0, 0), "queue1": (2, 0, 8), "queue2": (8, 0, 14), "queue3": (72, 0, 0)}
    q.update({"av1_g": (-6, 0, 0), "av2_g": (-66, 0, 10), "av3_g": (164, 0, 0), "av1_d": (-10, 0, 0), "av2_d": (-66, 0, -10), "av3_d": (168, 0, 0), "ar1_g": (-58, 0, -26), "ar2_g": (92, 0, 0), "ar3_g": (-112, 0, 0), "ar1_d": (-52, 0, 26), "ar2_d": (92, 0, 0), "ar3_d": (-108, 0, 0)}); return q


@espece
def veau():
    """tout en pattes, le corps étroit, la tête courte au front bombé, de grandes oreilles, pas de cornes"""
    H = (0, .905, .548); OS = quadrupede((0, .64, 0), (0, .70, -.15), (0, .72, .285), (0, .81, .435), H, (0, .875, .60), (.062, .925, .545), [(0, .815, -.495), (0, .655, -.548), (0, .50, -.548)],
        [(.098, .620, .285), (.110, .490, .228), (.098, .285, .250)], [(.092, .700, -.330), (.122, .515, -.236), (.098, .350, -.425)]); PIEDS = {"av": (.096, 0, .255), "ar": (.096, 0, -.382)}; MUFLE = (0, .775, .755)
    s = Sculpture("veau", OS, pas=.0068, triangles=(3800, 1300, 420), lisse=1.6)
    profil(s, "bassin", [(-.500, .805, .690, .052), (-.455, .848, .620, .100), (-.350, .862, .548, .134), (-.180, .848, .508, .147), (-.040, .842, .494, .149)], carre=2.4); profil(s, "corps", [(-.040, .842, .494, .149), (.120, .846, .486, .146), (.245, .858, .496, .126), (.340, .842, .536, .094), (.400, .812, .590, .064)], carre=2.3, fond=.03)
    s.boule("bassin", (.105, .836, -.290), (.028, .026, .048), miroir=True, fond=.05); s.tube("cou1", [(0, .710, .310, .082, .138), (0, .785, .415, .067, .104), (0, .830, .470, .060, .090)], fond=.05); s.tube("cou2", [(0, .830, .465, .061, .090), (0, .885, .525, .056, .076)], fond=.035)
    pattes(s, OS, PIEDS, [(.054, .104), (.051, .082), (.041, .055), (.0330, .0385), (.0370, .0400), (.0245, .0285), (.0315, .0355), (.0400, .0510)], [(.068, .128), (.066, .112), (.047, .074), (.0335, .0480), (.0300, .0405), (.0250, .0305), (.0320, .0365), (.0400, .0510)], fond=.035); s.boule("ar3_g", (.098, .362, -.452), (.018, .031, .020), miroir=True, fond=.025)
    s.tube("queue1", [(0, .815, -.485, .022, .022), (0, .760, -.532, .0165, .0165), (0, .655, -.548, .0135, .0135)], fond=.02); s.tube("queue2", [(0, .655, -.548, .0135, .0135), (0, .50, -.548, .0115, .0115)], fond=.008); s.tube("queue3", [(0, .50, -.548, .0125, .0125), (0, .43, -.548, .025, .023), (0, .37, -.545, .022, .020), (0, .32, -.542, .009, .009)], part=s.part("toupet", .0045, (100, 44, 16)))
    r = Repere(s, H, 30, borne=((0, 0, .10), (.30, .16, .19))); r.profil("tete", [(-.036, .046, -.050, .053), (.010, .072, -.074, .074), (.060, .068, -.077, .075), (.110, .046, -.064, .058), (.158, .035, -.055, .048), (.196, .030, -.051, .049), (.222, .016, -.038, .037)], fond=.03, carre=2.4); r.boule("machoire", (0, -.056, .165), (.036, .017, .045), fond=.02)
    r.boule("oreille_g", (.138, .012, -.012), (.082, .036, .019), tourne=(0, 14, -16), miroir=True, part=s.part("oreille", .004, (260, 110, 34))); r.oeil("tete", (.078, .018, .070), .0205, .84, 6); r.boule("tete", (.0225, -.006, .2200), (.0092, .0070, .0062), tourne=(0, 24, 24), miroir=True, part=s.part("naseau", .0018, (80, 32, 0))); r.trait("tete", [(0, -.037, .224), (.022, -.042, .212), (.041, -.038, .182), (.048, -.032, .152)], .0026, miroir=True)
    r.zone("mufle", lambda p: p[:, 2] - .166 - .35 * np.maximum(0, p[:, 1] - .015)); r.zone("creux", lambda p: np.minimum(p[:, 2] + .012 - .24 * (np.abs(p[:, 0]) - .138), .026 - np.abs(p[:, 1] - .012 + .287 * (np.abs(p[:, 0]) - .138)) - .2 * np.abs(np.abs(p[:, 0]) - .143)), ["oreille"])
    s.trait("bassin", [(.128, .560, -.250), (.142, .650, -.235), (.136, .745, -.270)], .0036, miroir=True); s.zone("sabot", lambda p: .044 - p[:, 1])
    robes = {k: {q: c for q, c in v.items() if q not in ("pis", "corne", "pointe")} for k, v in ROBES_VACHE.items()}; robes["salers"]["robe"] = "#9E4826"
    basse = tendre(OS, {"corps": (6, 0, 0), "place": (0, -.03, 0)}, ("cou1", "cou2", "tete"), MUFLE, (.06, .76), 30); basse = pied(OS, PIEDS, pied(OS, PIEDS, basse, "av", 0, .13), "av", 1, -.10); basse = pied(OS, PIEDS, pied(OS, PIEDS, basse, "ar", 0, -.06), "ar", 1, .05)
    marche = allure(OS, PIEDS, 24, .38, .66, (.035, .032), {"ar_g": 0, "av_g": .24, "ar_d": .5, "av_d": .74}, {}, av=(-10, 20, 36), ar=(-8, 22, 34), corps=lambda u: {"place": (0, -.012 + .006 * np.cos(4 * np.pi * u), 0), "cou1": (8 + 3 * np.cos(4 * np.pi * u), 0, 0), "tete": (-3 - 2 * np.cos(4 * np.pi * u), 0, 0), "queue1": (0, 0, 6 * np.sin(2 * np.pi * u))})
    ecrire("veau", s, robes, {"debout": {}, "brouter": basse, "couche": couchee(-.415)}, {"marche": marche}, long=1.25, large=.34, vue=.6)


# ---------------------------------------------------------------- le cheval
ROBES_CHEVAL = {"comtois": dict(robe="#9E5E2E", crin="#EEDDB2", balzane="#C99A62", sabot="#3E3028", nez="#6E4630", liste="#F4EBD8", oreille="#8E5128", naseau="#2C1A12", oeil="#17100E", reflet="#FFFFFF", trait="#5E3416"), "bai": dict(robe="#703C22", crin="#1F1816", balzane="#2A1F1B", sabot="#1E1816", nez="#2F211C", liste="#703C22", oreille="#5E311C", naseau="#120B09", oeil="#0E0A0A", reflet="#FFFFFF", trait="#3A1C0E"),
                "gris": dict(robe="#D6D2C9", crin="#8F8C88", balzane="#8D8983", sabot="#4A4644", nez="#7A7572", liste="#D6D2C9", oreille="#C4C0B8", naseau="#3A3634", oeil="#151213", reflet="#FFFFFF", trait="#8A867E")}


@espece
def cheval():
    """le comtois : l'encolure forte et arquée, la croupe ronde, la crinière et la queue claires, une tête longue"""
    H = (0, 1.700, .945); OS = quadrupede((0, 1.15, 0), (0, 1.22, -.22), (0, 1.24, .52), (0, 1.50, .78), H, (0, 1.62, 1.03), (.050, 1.80, .955), [(0, 1.395, -.82), (0, 1.12, -.95), (0, .80, -.96)],
        [(.165, 1.10, .500), (.175, .845, .390), (.155, .478, .438)], [(.158, 1.20, -.540), (.205, .885, -.350), (.158, .590, -.700)]); PIEDS = {"av": (.152, 0, .455), "ar": (.154, 0, -.625)}; MUSEAU = (0, 1.33, 1.31)
    s = Sculpture("cheval", OS, pas=.0108, triangles=(5200, 1800, 480), lisse=1.7)
    profil(s, "bassin", [(-.850, 1.360, 1.120, .110), (-.780, 1.440, 1.000, .205), (-.600, 1.482, .880, .280), (-.360, 1.448, .795, .298), (-.080, 1.402, .765, .302)], carre=2.2); profil(s, "corps", [(-.080, 1.402, .765, .302), (.180, 1.402, .752, .298), (.390, 1.452, .765, .268), (.560, 1.440, .825, .212), (.680, 1.350, .925, .140)], carre=2.2, fond=.05)
    s.tube("cou1", [(0, 1.215, .520, .150, .300), (0, 1.385, .690, .116, .238), (0, 1.520, .800, .096, .190)], fond=.09); s.tube("cou2", [(0, 1.515, .795, .096, .190), (0, 1.620, .875, .084, .150), (0, 1.690, .930, .076, .118)], fond=.06)
    r = Repere(s, H, 46, borne=((0, 0, .24), (.25, .24, .34))); r.profil("tete", [(-.050, .062, -.078, .060), (.020, .092, -.138, .086), (.100, .088, -.158, .091), (.200, .068, -.120, .074), (.310, .052, -.086, .058), (.400, .048, -.078, .056), (.462, .038, -.070, .057), (.492, .014, -.048, .040)], fond=.05, carre=2.4)
    r.oeil("tete", (.090, .044, .110), .0225, .82, 8); r.boule("tete", (.036, .000, .470), (.0140, .0150, .0110), tourne=(0, 28, 30), miroir=True, part=s.part("naseau", .003, (80, 32, 0))); r.trait("tete", [(0, -.056, .488), (.030, -.060, .468), (.050, -.055, .420), (.057, -.046, .380)], .0036, miroir=True); r.tube("oreille_g", [(.040, .080, -.018, .026, .020), (.050, .128, -.050, .030, .018), (.044, .182, -.082, .006, .005)], miroir=True, part=s.part("oreille", .005, (170, 74, 24)))
    pattes(s, OS, PIEDS, [(.104, .200), (.100, .165), (.080, .112), (.0560, .0710), (.0590, .0670), (.0385, .0465), (.0550, .0630), (.0750, .0900)], [(.132, .255), (.128, .220), (.093, .150), (.0620, .0930), (.0525, .0760), (.0415, .0530), (.0570, .0670), (.0750, .0900)], dehors=(.015, .02), fond=.06); s.boule("ar3_g", (.158, .612, -.742), (.030, .050, .034), miroir=True, fond=.04)
    c = s.part("crin", .008, (620, 260, 80))   # la crinière tombe à gauche ; le toupet ; la queue, longue et pleine
    s.tube("cou1", [(.020, 1.475, .420, .030, .050), (.060, 1.500, .560, .040, .130), (.070, 1.590, .690, .038, .165), (.066, 1.660, .770, .036, .160)], part=c); s.tube("cou2", [(.066, 1.660, .770, .036, .160), (.055, 1.755, .855, .034, .130), (.025, 1.825, .920, .030, .060)], part=c, fond=.02); r.tube("tete", [(0, .088, -.050, .032, .034), (.010, .104, .020, .034, .026), (.012, .096, .100, .016, .012)], part=c, fond=.02)
    s.tube("queue1", [(0, 1.390, -.810, .042, .042), (0, 1.350, -.900, .058, .058), (0, 1.120, -.970, .080, .080)], part=c); s.tube("queue2", [(0, 1.120, -.970, .080, .080), (0, .800, -.985, .090, .084)], part=c, fond=.02); s.tube("queue3", [(0, .800, -.985, .090, .084), (0, .540, -.965, .068, .062), (0, .360, -.950, .014, .014)], part=c, fond=.02)
    s.trait("bassin", [(.270, .900, -.400), (.300, 1.020, -.350), (.295, 1.170, -.390)], .0060, miroir=True); s.trait("corps", [(.262, .890, .320), (.285, 1.020, .305), (.262, 1.180, .350)], .0052, miroir=True)
    s.zone("balzane", lambda p: .300 - p[:, 1]); s.zone("sabot", lambda p: .085 - p[:, 1]); r.zone("nez", lambda p: p[:, 2] - .395); r.zone("liste", lambda p: np.minimum(np.minimum(.028 - np.abs(p[:, 0]), p[:, 1] - .036), np.minimum(p[:, 2] - .085, .400 - p[:, 2])))
    basse = tete_basse(OS, PIEDS, MUSEAU, (.05, 1.30), 34, av=(.26, -.16), corps=5, place=(0, -.05, 0))
    marche = allure(OS, PIEDS, 24, .80, .63, (.09, .07), {"ar_g": 0, "av_g": .23, "ar_d": .5, "av_d": .73}, {}, av=(-12, 24, 44), ar=(-8, 24, 38), corps=lambda u: {"place": (0, -.03 + .012 * np.cos(4 * np.pi * u), 0), "cou1": (12 + 4 * np.cos(4 * np.pi * u), 0, 0), "tete": (-4, 0, 0), "queue1": (4, 0, 4 * np.sin(2 * np.pi * u))})
    repos = pied(OS, PIEDS, {"cou1": (16, 0, 0), "cou2": (8, 0, 0), "tete": (-6, 0, 0), "bassin": (0, 0, -3)}, "ar", 0, .06, .015, 34)
    trot = allure(OS, PIEDS, 20, .78, .42, (.20, .15), {"ar_g": 0, "av_d": 0, "ar_d": .5, "av_g": .5}, {}, av=(-16, 34, 78), ar=(-10, 34, 58), corps=lambda u: {"place": (0, .02 - .035 * np.cos(4 * np.pi * u), 0), "cou1": (-4, 0, 0), "queue1": (30, 0, 0), "queue2": (8, 0, 0)})
    ecrire("cheval", s, ROBES_CHEVAL, {"debout": {}, "brouter": basse, "repos": repos}, {"marche": marche, "trot": trot}, long=2.2, large=.6)


# ---------------------------------------------------------------- le mouton
ROBES_MOUTON = {"rava": dict(robe="#EFE4CB", tete="#F2EADA", oreille="#E6D8BC", creux="#E2B9A2", patte="#E6D8BC", sabot="#5A4A3C", nez="#8A5E54", oeil="#1A1412", reflet="#FFFFFF", trait="#8E7A60"), "bizet": dict(robe="#D9C8A8", tete="#4A3931", oreille="#3F3029", creux="#7A5E50", patte="#4A3830", sabot="#2C2220", nez="#231A18", oeil="#0E0A0A", reflet="#FFFFFF", trait="#1E1512"),
                "noire": dict(robe="#5A463C", tete="#3A2C24", oreille="#32251E", creux="#6A5044", patte="#33261F", sabot="#231A16", nez="#1C1412", oeil="#0E0A0A", reflet="#FFFFFF", trait="#1A120E"), "agneau": dict(robe="#F6EFDF", tete="#F6EFDF", oreille="#EBDDC4", creux="#E8BFAE", patte="#EFE4CF", sabot="#6B5A4A", nez="#C98F86", oeil="#1A1412", reflet="#FFFFFF", trait="#A8947A")}


@espece
def mouton():
    """une toison ronde et bouclée sur quatre pattes fines, la tête lisse, les oreilles à l'horizontale. Les races d'ici : la rava, blanche ; la bizet, à tête noire ; la noire du Velay"""
    H = (0, .735, .475); OS = quadrupede((0, .50, 0), (0, .52, -.12), (0, .56, .25), (0, .63, .37), H, (0, .69, .51), (.052, .765, .462), [(0, .60, -.42), (0, .50, -.47), (0, .42, -.47)],
        [(.090, .480, .235), (.096, .345, .195), (.088, .190, .212)], [(.088, .500, -.255), (.108, .345, -.185), (.088, .218, -.325)]); PIEDS = {"av": (.086, 0, .212), "ar": (.086, 0, -.298)}; MUSEAU = (0, .650, .672)
    s = Sculpture("mouton", OS, pas=.0072, triangles=(4000, 1450, 420), lisse=2.2)
    s.tube("bassin", [(0, .530, -.400, .120, .135), (0, .528, -.250, .172, .182), (0, .520, -.080, .188, .196)], carre=2.2); s.tube("corps", [(0, .520, -.080, .188, .196), (0, .522, .100, .182, .194), (0, .545, .240, .140, .172)], carre=2.2, fond=.05); s.tube("cou1", [(0, .565, .260, .118, .145), (0, .650, .385, .084, .105)], fond=.06); s.tube("cou2", [(0, .645, .380, .080, .100), (0, .715, .455, .058, .070)], fond=.04)
    i = np.arange(74) + .5; h = 1 - 2 * i / 74; a = np.pi * (1 + 5 ** .5) * i; r = np.sqrt(1 - h * h)   # la laine : des boucles semées sur tout le corps
    for x, y, z in zip(r * np.cos(a), r * np.sin(a), h):
        if x < -.02: continue
        w = .182 - .045 * abs(z) ** 3; p = (x * w, .525 + y * (w + .018) + .015 * z, z * .415 - .075); s.boule("corps" if p[2] > -.12 else "bassin", p, .064, miroir=x > .02, fond=.030)
    for x, y, z in ((.062, .680, .330), (0, .752, .372), (.078, .590, .345), (0, .535, .390), (.048, .620, .420), (.040, .770, .430)): s.boule("cou1" if z < .40 else "cou2", (x, y, z), .048, miroir=x > 0, fond=.03)
    pattes(s, OS, PIEDS, [(.062, .092), (.050, .070), (.0330, .0420), (.0250, .0300), (.0255, .0285), (.0175, .0205), (.0225, .0250), (.0265, .0320)], [(.074, .106), (.066, .094), (.0420, .0540), (.0275, .0370), (.0235, .0295), (.0178, .0212), (.0225, .0250), (.0265, .0320)], fond=.03)
    t = s.part("tete", .0045, (560, 250, 84)); q = Repere(s, H, 26, borne=((0, 0, .09), (.2, .16, .2)))
    q.profil("tete", [(-.038, .040, -.040, .042), (.006, .054, -.056, .054), (.052, .050, -.058, .053), (.100, .036, -.046, .041), (.148, .024, -.038, .0325), (.182, .018, -.033, .0315), (.202, .006, -.024, .022)], part=t, fond=.02, carre=2.2); vol, s.volumes = s.volumes, t   # l'œil et la bouche se posent sur la tête, pas sur la laine
    q.oeil("tete", (.054, .014, .052), .0130, .86, 6); q.trait("tete", [(0, -.021, .203), (.014, -.026, .192), (.028, -.023, .165), (.033, -.019, .142)], .0020, miroir=True); q.nez("tete", (0, .002, .200), (.0175, .0105, .0075), "nez"); s.volumes = vol
    s.boule("tete", q.p((0, .056, -.012)), (.046, .030, .044), fond=.03); q.boule("oreille_g", (.112, .016, -.018), (.062, .024, .015), tourne=(0, 12, -12), miroir=True, part=s.part("oreille", .0032, (190, 80, 26))); q.zone("creux", lambda p: np.minimum(p[:, 2] + .012 - .21 * (np.abs(p[:, 0]) - .112), .015 - np.abs(p[:, 1] - .016 + .21 * (np.abs(p[:, 0]) - .112)) - .12 * np.abs(np.abs(p[:, 0]) - .115)), ["oreille"])
    s.tube("queue1", [(0, .600, -.420, .034, .034), (0, .500, -.468, .034, .034), (0, .400, -.463, .026, .026)], fond=.03); s.zone("patte", lambda p: .290 - p[:, 1] - .25 * np.maximum(0, .13 - np.abs(np.abs(p[:, 2] + .05) - .27)) * 4); s.zone("sabot", lambda p: .034 - p[:, 1])
    basse = tete_basse(OS, PIEDS, MUSEAU, (.03, .62), 38, av=(.06, -.05), ar=(-.04, .03), corps=5)
    marche = allure(OS, PIEDS, 20, .30, .64, (.035, .03), {"ar_g": 0, "av_g": .24, "ar_d": .5, "av_d": .74}, {}, av=(-10, 22, 40), ar=(-8, 22, 36), corps=lambda u: {"place": (0, -.008 + .004 * np.cos(4 * np.pi * u), 0), "cou1": (6 + 3 * np.cos(4 * np.pi * u), 0, 0)})
    ecrire("mouton", s, ROBES_MOUTON, {"debout": {}, "brouter": basse, "couche": dict(couchee(-.265), queue1=(0, 0, 0), corps=(0, 0, 4), bassin=(0, 0, 0))}, {"marche": marche}, long=1.1, large=.42, vue=.65, doux=.05)


# ---------------------------------------------------------------- le hérisson
@espece
def herisson():
    """la nuit, au bord du chemin : un dôme de piquants couchés vers l'arrière, une frange claire, un petit museau pointu, l'œil rond"""
    OS = quadrupede((0, .07, 0), (0, .072, -.03), (0, .068, .06), (0, .062, .08), (0, .058, .092), (0, .048, .10), (.022, .080, .094), [(0, .06, -.11), (0, .05, -.118), (0, .045, -.12)],
        [(.030, .055, .045), (.032, .038, .040), (.030, .020, .046)], [(.032, .055, -.055), (.034, .038, -.045), (.032, .022, -.062)]); PIEDS = {"av": (.030, 0, .050), "ar": (.032, 0, -.055)}
    s = Sculpture("herisson", OS, pas=.0016, triangles=(1500, 560, 190), lisse=1.8); s.tube("corps", [(0, .056, -.090, .038, .030), (0, .055, -.030, .054, .038), (0, .053, .040, .047, .036), (0, .054, .075, .034, .030)])
    s.tube("tete", [(0, .058, .080, .0315, .0300), (0, .054, .106, .0235, .0225), (0, .049, .130, .0125, .0125), (0, .0475, .146, .0075, .0075)], fond=.012); pattes(s, OS, PIEDS, [(.012, .014), (.011, .013), (.0095, .0105), (.0080, .0085), (.0075, .0078), (.0070, .0072), (.0072, .0076), (.0078, .0084)], [(.013, .016), (.012, .015), (.0100, .0120), (.0085, .0095), (.0078, .0085), (.0072, .0074), (.0074, .0078), (.0080, .0086)], fond=.008, orteil=(.0088, .0052, .0140))
    d = s.part("piquants", .0018, (2100, 800, 200)); s.tube("corps", [(0, .070, -.105, .034, .030), (0, .078, -.050, .056, .050), (0, .080, .012, .057, .051), (0, .078, .060, .044, .038)], part=d)
    i = np.arange(230) + .5; h = 1 - 2 * i / 230; a = np.pi * (1 + 5 ** .5) * i; r = np.sqrt(1 - h * h)
    for x, y, z in zip(r * np.cos(a), r * np.sin(a), h):
        if x < -.05 or y < -.30: continue
        c = np.array([x * .052, .078 + y * .048, z * .094 - .020]); n = un(np.array([x, y * 1.05, z * .55 - .75])); s.tube("corps", [(*(c - n * .004), .0050, .0050), (*(c + n * .017), .0007, .0007)], courber=False, miroir=x > .05, fond=.002, part=d)
    s.boule("oreille_g", (.0245, .078, .096), (.0095, .0095, .0040), tourne=(0, 24, 0), miroir=True, part=s.part("oreille", .0013, (70, 30, 0))); s.oeil("tete", (.020, .064, .113), .0050, .95, piece="oeil", triangles=(70, 30, 0)); s.boule("tete", (0, .0485, .1510), (.0062, .0056, .0056), part=s.part("truffe", .001, (60, 26, 0)))
    s.trait("tete", [(.002, .0425, .148), (.0085, .0420, .134), (.0165, .0435, .118)], .0008, miroir=True); s.zone("masque", lambda p: np.where(p[:, 2] > .092, .0125 - np.abs(p[:, 1] - .064 + .10 * (p[:, 2] - .113)) - .10 * np.maximum(0, p[:, 2] - .125), -1))
    robes = {"brun": dict(robe="#C2A583", masque="#8E6C4C", piquants="#8C7253", oreille="#8A6A4E", oeil="#0E0A09", reflet="#FFFFFF", truffe="#1A1313", trait="#5A422E")}
    marche = allure(OS, PIEDS, 16, .055, .6, (.008, .008), {"ar_g": 0, "av_g": .25, "ar_d": .5, "av_d": .75}, {}, av=(-10, 20, 40), ar=(-8, 20, 36), corps=lambda u: {"corps": (0, 0, 3 * np.sin(2 * np.pi * u)), "tete": (6 + 3 * np.cos(4 * np.pi * u), 0, 0)})
    ecrire("herisson", s, robes, {"debout": {}, "renifle": {"cou1": (14, 0, 0), "tete": (12, 0, 0)}}, {"marche": marche}, long=.26, large=.13, vue=.2, doux=.012)
