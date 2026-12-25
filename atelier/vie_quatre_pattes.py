"""Les bêtes à quatre pattes, dessinées par leur silhouette (deuxième passe, 25/12 : Kiki trouvait les premières mal faites : arrière-train trop gros, têtes et pattes bizarres).

Le dos et le ventre se donnent en stations (z, haut, bas, demi-largeur), la tête une fois pour toutes dans son repère à elle, et ce qui se tient assis ou dressé est sculpté assis ou dressé :
une bête debout qu'on plie en deux n'a plus de cuisses ni de pieds. Le jeu passe d'une forme à l'autre quand elle s'en va (vie.js : `forme`)."""
import numpy as np
from vie_betes import ecrire, espece, pattes, quadrupede, tete_basse
from scipy.optimize import least_squares
from vie_gestes import PATTE, allure, cote, pied, plier, tendre
from vie_marche import BOND, PAS, TROT, Pattes, au_galop, au_pas, au_trot, membre, onde, squelette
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
    r.zone("cerne", lambda p: loin(np.c_[np.abs(p[:, 0]), p[:, 1:]], (.028, .009, .034), (.022, .0135, .0168)) * .018); r.zone("menton", lambda p: np.minimum(-.0225 - p[:, 1] + .16 * (p[:, 2] - .05), loin(p, (0, -.030, .060), (.040, .022, .048)) * .02)); r.zone("nez", lambda p: loin(p, (0, -.006, .094), (.0085, .0075, .010)) * .008)
    r.zone("pointe", lambda p: p[:, 1] - .128, ["oreille"]); r.zone("pavillon", lambda p: np.minimum(np.minimum(p[:, 2] + .001 + .27 * p[:, 1], .0098 - np.abs(np.abs(p[:, 0]) - .012 - .13 * (p[:, 1] - .03))), np.minimum(p[:, 1] - .045, .122 - p[:, 1])), ["oreille"])


ROBES_LIEVRE = {"brun": dict(robe="#A8825A", ventre="#EFE4D2", houppe="#F6F0E4", nez="#5A3C32", oreille="#9E7A54", pavillon="#D8BDA0", pointe="#231B19", oeil="#1C120C", reflet="#FFFFFF", cerne="#C6A97F", menton="#EADCC6", trait="#5E4430", nuque="#8E6A48"),
                "lapin": dict(robe="#8C7B69", ventre="#E6DCCB", houppe="#F6F0E4", nez="#4A3A34", oreille="#7F6D5B", pavillon="#C9AE9C", pointe="#6E5E4E", oeil="#130D0B", reflet="#FFFFFF", cerne="#A99781", menton="#DDD0BC", trait="#4A3D34", nuque="#A07C5C")}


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
    """debout, pour détaler : le dos en arc, le ventre rentré, de longues cuisses et de longs pieds derrière"""
    H = (0, .288, .152); PIEDS = {"av": (.024, 0, .112), "ar": (.034, 0, -.045)}
    OS = squelette((0, .20, 0), (0, .225, -.03), (0, .222, .100), (0, .258, .132), H, (0, .268, .176), (.013, .318, .148), [(0, .232, -.158), (0, .235, -.18), (0, .23, -.20)],
        [(.023, .215, .088), (.030, .135, .062), (.026, .058, .086), (.025, .017, .094)], [(.027, .215, -.105), (.041, .138, -.030), (.036, .062, -.128), (.034, .017, -.068)])
    s = Sculpture("lievre", OS, pas=.0027, triangles=(3500, 1100, 330), lisse=1.8); s.souples = {"ar1_g": .026, "ar1_d": .026, "av1_g": .018, "av1_d": .018}
    profil(s, "bassin", [(-.158, .246, .212, .018), (-.138, .264, .194, .030), (-.090, .280, .176, .039), (-.030, .279, .160, .043)]); profil(s, "corps", [(-.030, .279, .160, .043), (.030, .271, .148, .044), (.080, .267, .150, .039), (.122, .270, .172, .029)], fond=.02)
    s.tube("cou1", [(0, .220, .092, .031, .045), (0, .252, .125, .026, .036)], fond=.025); s.tube("cou2", [(0, .246, .127, .025, .033), (0, .278, .146, .0225, .028)], fond=.02)
    membre(s, PIEDS, "av", [(.019, .222, .080, .0125, .023), (.027, .180, .088, .0145, .026), (.030, .150, .074, .0120, .019), (.030, .136, .063, .0100, .0140)], [(.030, .138, .062, .0102, .0140), (.028, .098, .074, .0084, .0100), (.026, .066, .084, .0078, .0084), (.026, .058, .086, .0080, .0086)], [(.026, .058, .086, .0080, .0086), (.025, .036, .091, .0076, .0078), (.025, .018, .094, .0084, .0082)], [(.025, .013, .095, .0088, .0084), (.024, .009, .105, .0094, .0078), (.024, .0075, .114, .0078, .0064)], fond=.011)
    membre(s, PIEDS, "ar", [(.020, .236, -.112, .018, .034), (.034, .200, -.100, .0245, .046), (.040, .165, -.080, .0235, .043), (.041, .130, -.066, .0170, .031), (.039, .102, -.082, .0110, .0185)], [(.041, .140, -.034, .0165, .0225), (.039, .108, -.072, .0120, .0180), (.036, .078, -.110, .0092, .0118), (.036, .062, -.128, .0094, .0104)], [(.036, .061, -.128, .0096, .0104), (.035, .038, -.098, .0092, .0092), (.034, .018, -.068, .0100, .0088)], [(.034, .014, -.066, .0104, .0088), (.034, .010, -.052, .0104, .0080), (.034, .0075, -.040, .0084, .0064)], fond=.011)
    s.boule("queue1", (0, .240, -.166), (.016, .021, .020), fond=.012); tete_lievre(s, Repere(s, H, 4)); s.trait("ar1_g", [(.058, .146, -.026), (.064, .182, -.032), (.058, .222, -.062)], .0014, miroir=True)
    s.zone("ventre", lambda p: np.where(p[:, 2] < .100, .176 - p[:, 1] - 1.6 * np.maximum(0, np.abs(p[:, 0]) - .020) - 2 * np.maximum(0, np.abs(p[:, 2] - .010) - .070) - 3 * np.maximum(0, .143 - p[:, 1]), -1)); s.zone("houppe", lambda p: .024 - np.linalg.norm((p - [0, .234, -.177]) * [1, .9, 1], axis=1)); s.zone("nuque", lambda p: loin(p, (0, .283, .104), (.026, .04, .024)) * .03)
    P = Pattes(OS, PIEDS, 1.0); O = lambda u: {"oreille_g": (-38 - 9 * onde(u, .40), 0, 0), "oreille_d": (-38 - 9 * onde(u, .46), 0, 0)}
    course = P.allure(26, .33, .130, BOND, au_galop(.27, 23, -2, 7, .26, .05, (.30, .80), (6, 0, -2), plus=O), leve=(.085, .046), genou=88, talon=(48, 84), place=(.012, .002), serre=(.008, -.004), pointe=.40, traine=.3)
    ecrire("lievre", s, ROBES_LIEVRE, {"debout": {}}, {"course": course}, long=.45, large=.12, vue=.32, doux=.012)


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
    """bas sur pattes mais fin, le ventre rentré ; il trotte en ligne droite, les pieds presque sur une seule ligne, la queue à l'horizontale"""
    H = (0, .458, .275); PIEDS = {"av": (.038, 0, .172), "ar": (.040, 0, -.150)}; MUSEAU = (0, .452, .396)
    OS = squelette((0, .30, 0), (0, .32, -.07), (0, .335, .150), (0, .392, .210), H, (0, .436, .31), (.034, .490, .266), [(0, .350, -.205), (0, .305, -.33), (0, .250, -.45)],
        [(.036, .345, .140), (.046, .222, .110), (.040, .100, .134), (.039, .028, .146)], [(.036, .345, -.150), (.050, .247, -.088), (.042, .118, -.205), (.040, .026, -.186)])
    s = Sculpture("renard", OS, pas=.0040, triangles=(4000, 1350, 390), lisse=1.8); s.souples = {"ar1_g": .034, "ar1_d": .034, "av1_g": .028, "av1_d": .028}
    profil(s, "bassin", [(-.205, .366, .305, .024), (-.182, .381, .284, .038), (-.125, .388, .256, .048), (-.040, .383, .226, .058)]); profil(s, "corps", [(-.040, .383, .226, .058), (.040, .380, .206, .062), (.105, .385, .197, .060), (.155, .390, .214, .050), (.195, .388, .250, .038)], fond=.03)
    s.tube("cou1", [(0, .314, .136, .056, .086), (0, .366, .196, .055, .076), (0, .408, .230, .051, .066)], fond=.045); s.tube("cou2", [(0, .402, .225, .051, .066), (0, .446, .266, .046, .050)], fond=.03)
    membre(s, PIEDS, "av", [(.028, .368, .125, .019, .034), (.041, .305, .142, .025, .044), (.046, .255, .126, .0215, .033), (.046, .224, .112, .0165, .024)], [(.046, .226, .111, .0168, .0240), (.043, .165, .123, .0132, .0165), (.040, .116, .132, .0114, .0130), (.040, .100, .134, .0118, .0132)], [(.040, .100, .134, .0117, .0130), (.039, .060, .141, .0106, .0112), (.039, .032, .146, .0124, .0124)], [(.039, .026, .148, .0128, .0125), (.038, .015, .160, .0150, .0125), (.038, .0115, .172, .0130, .0102)], fond=.018)
    membre(s, PIEDS, "ar", [(.028, .365, -.162, .024, .040), (.042, .316, -.155, .030, .053), (.046, .264, -.142, .0265, .049), (.046, .214, -.146, .0180, .033), (.043, .172, -.172, .0122, .021)], [(.048, .238, -.100, .0182, .029), (.045, .186, -.154, .0138, .0225), (.042, .142, -.192, .0110, .0145), (.042, .118, -.206, .0118, .0138)], [(.042, .121, -.208, .0118, .0138), (.041, .075, -.197, .0104, .0115), (.040, .032, -.186, .0124, .0124)], [(.040, .026, -.184, .0128, .0125), (.040, .015, -.166, .0150, .0125), (.040, .0115, -.152, .0130, .0102)], fond=.018)
    q = s.part("queue", .0045, (560, 230, 80)); s.tube("queue1", [(0, .355, -.195, .019, .020), (0, .338, -.26, .029, .030), (0, .310, -.33, .042, .043)], part=q); s.tube("queue2", [(0, .310, -.33, .042, .043), (0, .283, -.39, .050, .051), (0, .250, -.45, .051, .052)], part=q, fond=.01); s.tube("queue3", [(0, .250, -.45, .051, .052), (0, .217, -.52, .038, .039), (0, .195, -.58, .012, .012)], part=q, fond=.01)
    tete_renard(s, Repere(s, H, 8, 1.13)); s.trait("ar1_g", [(.062, .232, -.078), (.068, .280, -.076), (.064, .328, -.100)], .0016, miroir=True)
    s.zone("blanc", lambda p: np.where((p[:, 2] < .318) & (p[:, 1] < .436), np.minimum(.042 - np.abs(p[:, 0]), p[:, 2] - .152 - .60 * (p[:, 1] - .22)), -1)); s.zone("blanc", lambda p: .228 - p[:, 1] - 1.4 * np.maximum(0, np.abs(p[:, 0]) - .028) - 2 * np.maximum(0, np.abs(p[:, 2] - .015) - .09) - 3 * np.maximum(0, .195 - p[:, 1]))
    s.zone("botte", lambda p: .150 - p[:, 1] - .10 * (p[:, 2] < 0) * np.maximum(0, -.16 - p[:, 2])); s.zone("bout", lambda p: -.510 - p[:, 2] + .008 * np.sin(np.arctan2(p[:, 0], p[:, 1] - .2) * 6), ["queue"]); P = Pattes(OS, PIEDS, 1.05); TIENT = dict(av=(.025, -.02), ar=(-.025, .025)); T = {"queue1": (-6, 0, 0), "queue2": (5, 0, 0), "queue3": (8, 0, 0)}
    guette = P.debout(tendre(OS, {"corps": (2, 0, 0), "place": (0, -.012, 0)}, ("cou1", "cou2", "tete"), MUSEAU, (.27, .41), 24), **TIENT)
    def saut(corps, y, z, av, ar): return {"place": (0, y, z), "corps": (corps, 0, 0), "bassin": (corps * .25, 0, 0), "cou1": (10, 0, 0), "tete": (10, 0, 0), "av1_g": (av, 0, 0), "av1_d": (av, 0, 0), "av2_g": (-av * .4, 0, 0), "av2_d": (-av * .4, 0, 0), "ar1_g": (ar, 0, 0), "ar1_d": (ar, 0, 0), "ar2_g": (30, 0, 0), "ar2_d": (30, 0, 0), "queue1": (30, 0, 0)}
    galop = P.allure(24, .32, .180, BOND, au_galop(.39, 17, -2, 7, .15, .06, (.31, .82), (15, 2, -8), tenue=T, plus=lambda u: {"queue1": (-4 - 7 * onde(u, .40), 0, 0), "queue2": (4 - 6 * onde(u, .52), 0, 0), "oreille_g": (-14, 0, 0), "oreille_d": (-14, 0, 0)}), leve=(.095, .070), genou=86, talon=(42, 80), place=(.012, -.012), serre=(.014, .010), pointe=.40, traine=.2)
    trot = P.allure(20, .25, .38, TROT, au_trot(.39, 1.6, cou=(17, 2, -10), bas=.035, saute=.016, tenue=T), leve=(.058, .045), genou=82, talon=(38, 62), place=(.012, -.026), serre=(.026, .028)); marche = P.allure(20, .21, .63, PAS, au_pas(.39, 3., cou=(22, 2, -8), bas=.03, queue=3, tenue=T), leve=(.036, .030), genou=64, talon=(34, 58), place=(.005, -.015), serre=(.022, .024))
    ecrire("renard", s, ROBES_RENARD, {"debout": P.debout({}, **TIENT), "guette": guette, "saut": saut(-34, .26, .12, -40, 60), "pique": saut(48, .20, .42, -50, 44), "tombe": dict(saut(40, -.03, .62, -20, 10), ar2_g=(10, 0, 0), ar2_d=(10, 0, 0))}, {"trot": trot, "marche": marche, "galop": galop}, long=.72, large=.15, vue=.5, doux=.016)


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
ROBES_ECUREUIL = {"roux": dict(robe="#BC5A2E", ventre="#F5EBDC", nez="#3A2420", queue="#AE4C20", oreille="#A34A24", joue="#E9C9A6", oeil="#150D0A", reflet="#FFFFFF", trait="#6A2C14", noisette="#8A5A2E"), "brun": dict(robe="#74503A", ventre="#EADFCE", nez="#2A1C18", queue="#5E3A28", oreille="#5E3C2A", joue="#C9AC8C", oeil="#0E0A08", reflet="#FFFFFF", trait="#3A2418", noisette="#8A5A2E")}


def tete_ecureuil(s, r):
    """le crâne rond, un petit museau bien détaché, le bout du nez noir, l'œil grand cerclé de clair ; des oreilles en feuille, un pinceau au bout"""
    r.borne = ((0, -.002, .014), (.040, .0260, .040))
    r.profil("tete", [(-.018, .010, -.0145, .0150), (-.004, .0205, -.0170, .0205), (.009, .0200, -.0165, .0202), (.0195, .0118, -.0145, .0150), (.0265, .0055, -.0128, .0108), (.0318, .0020, -.0108, .0080), (.0350, -.0012, -.0082, .0048)], fond=.008)
    r.boule("tete", (.0062, -.0058, .0285), (.0062, .0054, .0068), miroir=True, fond=.004)   # les babines
    r.tube("oreille_g", [(.0110, .0150, -.0040, .0084, .0036), (.0138, .0230, -.0062, .0078, .0030), (.0160, .0300, -.0090, .0044, .0022), (.0172, .0350, -.0115, .0021, .0016), (.0182, .0425, -.0150, .0005, .0005)], miroir=True, part=s.part("oreille", .0012, (150, 60, 20)))
    r.oeil("tete", (.0190, .0045, .0135), .0064, .92, 6, sort=.20, reflet=.28); r.boule("tete", (0, -.0004, .0353), (.0034, .0026, .0024), part=s.part("nez", .0005, (50, 20, 0)))
    r.trait("tete", [(0, -.0036, .0355), (.0010, -.0070, .0350), (.0055, -.0090, .0310), (.0095, -.0080, .0255)], .00052, miroir=True)
    E = s.peau(r.p((.0190, .0045, .0135)))[0]; E = r.v(E[None])[0]
    r.zone("joue", lambda p: .0084 - np.linalg.norm(np.c_[np.abs(p[:, 0]), p[:, 1:]] - E, axis=1)); r.zone("ventre", lambda p: np.minimum(-.0088 - p[:, 1] - .05 * p[:, 2], .031 - p[:, 2]))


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
    s.zone("ventre", lambda p: np.where(p[:, 1] < .141, np.minimum(p[:, 2] - .012 + .16 * np.maximum(0, .08 - p[:, 1]) - .10 * np.maximum(0, p[:, 1] - .10), .0150 - np.abs(p[:, 0])), -1))
    ecrire("ecureuil_assis", s, ROBES_ECUREUIL, {"assis": {}, "ronge": {"cou1": (6, 0, 0), "tete": (8, 0, 0)}}, {}, long=.20, large=.085, vue=.2, doux=.009)


@espece
def ecureuil():
    """en bonds, le dos rond, la queue qui ondule derrière"""
    H = (0, .108, .084); PIEDS = {"av": (.016, 0, .066), "ar": (.020, 0, -.018)}
    OS = squelette((0, .072, 0), (0, .080, -.012), (0, .084, .044), (0, .096, .066), H, (0, .104, .090), (.012, .124, .080), [(0, .084, -.068), (0, .094, -.108), (0, .110, -.158)],
        [(.013, .080, .042), (.018, .050, .028), (.016, .024, .044), (.016, .0085, .054)], [(.015, .080, -.042), (.023, .052, -.008), (.021, .024, -.052), (.020, .0085, -.028)])
    s = Sculpture("ecureuil", OS, pas=.0016, triangles=(2700, 920, 300), lisse=1.8); s.souples = {"ar1_g": .013, "ar1_d": .013, "av1_g": .009, "av1_d": .009}
    profil(s, "bassin", [(-.070, .092, .074, .009), (-.056, .101, .064, .0165), (-.030, .107, .057, .0215), (-.004, .105, .054, .0225)]); profil(s, "corps", [(-.004, .105, .054, .0225), (.026, .101, .053, .0210), (.050, .102, .061, .0165)], fond=.01); s.tube("cou1", [(0, .082, .040, .0170, .0200), (0, .101, .070, .0148, .0158)], fond=.010)
    membre(s, PIEDS, "av", [(.011, .084, .040, .0068, .0110), (.016, .064, .040, .0070, .0110), (.018, .051, .029, .0056, .0074)], [(.018, .051, .028, .0056, .0074), (.017, .037, .037, .0050, .0056), (.016, .024, .044, .0047, .0050)], [(.016, .024, .044, .0047, .0050), (.016, .009, .054, .0050, .0048)], [(.016, .0070, .055, .0052, .0048), (.016, .0050, .062, .0054, .0044), (.016, .0042, .068, .0044, .0036)], fond=.006)
    membre(s, PIEDS, "ar", [(.011, .090, -.046, .0100, .0180), (.019, .074, -.038, .0135, .0235), (.022, .058, -.026, .0115, .0200), (.022, .042, -.030, .0072, .0115)], [(.023, .053, -.010, .0090, .0120), (.022, .040, -.030, .0066, .0095), (.021, .024, -.052, .0054, .0060)], [(.021, .024, -.052, .0055, .0060), (.020, .009, -.028, .0056, .0052)], [(.020, .0070, -.027, .0058, .0050), (.020, .0050, -.019, .0058, .0044), (.020, .0042, -.012, .0046, .0036)], fond=.006)
    q = s.part("queue", .0021, (520, 210, 70)); s.tube("queue1", [(0, .086, -.062, .008, .008), (0, .092, -.090, .016, .015), (0, .098, -.114, .021, .020)], part=q); s.tube("queue2", [(0, .098, -.114, .021, .020), (0, .108, -.158, .0225, .0215)], part=q, fond=.004); s.tube("queue3", [(0, .108, -.158, .0225, .0215), (0, .118, -.202, .0165, .0155), (0, .122, -.232, .004, .004)], part=q, fond=.004)
    tete_ecureuil(s, Repere(s, H, 8)); s.zone("ventre", lambda p: np.where(p[:, 2] < .078, .064 + .20 * np.maximum(0, p[:, 2] - .02) - p[:, 1] - 1.4 * np.maximum(0, np.abs(p[:, 0]) - .012) - 2.5 * np.maximum(0, .000 - p[:, 2]) - 3 * np.maximum(0, .049 - p[:, 1]), -1))
    P = Pattes(OS, PIEDS, 1.0); Q = lambda u: {"queue1": (6 - 12 * onde(u, .42), 0, 0), "queue2": (-4 - 13 * onde(u, .54), 0, 0), "queue3": (-4 - 13 * onde(u, .66), 0, 0)}
    bond = P.allure(22, .115, .150, {"ar_g": .99, "ar_d": .02, "av_g": .50, "av_d": .54}, au_galop(.10, 22, -1, 8, .42, -.04, (.32, .82), (4, 0, 0), plus=Q), leve=(.026, .014), genou=70, talon=(46, 84), place=(.002, .004), pointe=.42); robes = {k: {p: c for p, c in v.items() if p != "noisette"} for k, v in ROBES_ECUREUIL.items()}
    ecrire("ecureuil", s, robes, {"debout": {}}, {"bond": bond}, long=.24, large=.065, vue=.2, doux=.007)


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
    """fin : le ventre remonte vers la cuisse, la cuisse descend en pente jusqu'au jarret, la croupe à peine plus haute que le garrot"""
    H = (0, .905, .420); PIEDS = {"av": (.048, 0, .236), "ar": (.048, 0, -.283)}; MUSEAU = (0, .860, .565)
    OS = squelette((0, .56, 0), (0, .60, -.12), (0, .60, .25), (0, .745, .345), H, (0, .87, .47), (.032, .94, .415), [(0, .650, -.345), (0, .62, -.37), (0, .59, -.38)],
        [(.052, .600, .222), (.060, .425, .180), (.051, .245, .206), (.049, .070, .200)], [(.050, .605, -.270), (.068, .455, -.182), (.051, .300, -.336), (.049, .078, -.322)])
    s = Sculpture(nom, OS, pas=.0056, triangles=(4000, 1350, 400), lisse=1.6); s.souples = {"ar1_g": .05, "ar1_d": .05, "av1_g": .045, "av1_d": .045}
    profil(s, "bassin", [(-.350, .652, .580, .026), (-.322, .690, .545, .050), (-.255, .712, .505, .074), (-.150, .707, .462, .089), (-.040, .690, .428, .096)]); profil(s, "corps", [(-.040, .690, .428, .096), (.080, .681, .404, .097), (.170, .686, .400, .084), (.240, .680, .440, .061), (.285, .655, .500, .040)], fond=.03)
    s.tube("cou1", [(0, .575, .222, .054, .108), (0, .665, .292, .044, .078), (0, .752, .348, .037, .058)], fond=.05); s.tube("cou2", [(0, .752, .348, .037, .058), (0, .835, .388, .033, .047), (0, .885, .412, .032, .043)], fond=.03)
    membre(s, PIEDS, "av", [(.036, .655, .205, .024, .046), (.054, .560, .236, .031, .066), (.061, .480, .208, .029, .050), (.061, .428, .184, .021, .036)], [(.061, .430, .182, .0215, .036), (.056, .340, .197, .0155, .0235), (.052, .270, .205, .0135, .0170), (.051, .245, .206, .0155, .0180)], [(.051, .245, .206, .0152, .0176), (.050, .190, .204, .0108, .0132), (.049, .120, .202, .0100, .0122), (.049, .074, .200, .0128, .0148)], [(.049, .070, .200, .0126, .0145), (.048, .044, .212, .0122, .0142), (.048, .022, .222, .0155, .0195), (.048, .008, .228, .0160, .0225)], fond=.026)
    membre(s, PIEDS, "ar", [(.036, .650, -.285, .034, .064), (.056, .580, -.268, .042, .086), (.063, .505, -.244, .039, .084), (.062, .430, -.240, .027, .058), (.057, .372, -.278, .0175, .036)], [(.065, .468, -.196, .025, .046), (.060, .396, -.256, .0185, .036), (.054, .334, -.310, .0138, .0225), (.051, .300, -.336, .0148, .0200)], [(.051, .306, -.340, .0148, .0200), (.050, .240, -.336, .0112, .0158), (.049, .150, -.329, .0102, .0134), (.049, .084, -.322, .0130, .0152)], [(.049, .078, -.322, .0128, .0148), (.048, .046, -.309, .0122, .0142), (.048, .022, -.299, .0155, .0195), (.048, .008, -.293, .0160, .0225)], fond=.026)
    r = Repere(s, H, 20); tete_chevreuil(s, r, bois); s.trait("ar1_g", [(.080, .440, -.180), (.094, .510, -.172), (.092, .585, -.205)], .0022, miroir=True); s.trait("av1_g", [(.078, .470, .165), (.086, .545, .170), (.072, .615, .200)], .0019, miroir=True)
    s.zone("ventre", lambda p: np.where(p[:, 2] < .20, .436 - p[:, 1] + .03 * np.clip(-p[:, 2] * 5, 0, 1.5) - 1.2 * np.maximum(0, np.abs(p[:, 0]) - .050) - 2 * np.maximum(0, np.abs(p[:, 2] + .01) - .12) - 3 * np.maximum(0, .392 - p[:, 1]), -1)); s.zone("miroir", lambda p: loin(p, (0, .585, -.358), (.056, .078, .048)) * .05); s.zone("sabot", lambda p: .030 - p[:, 1])
    robes = {k: {q: c for q, c in v.items() if bois or q != "bois"} for k, v in ROBES_CHEVREUIL.items()}; P = Pattes(OS, PIEDS, 1.1); TIENT = dict(av=(.045, -.035), ar=(-.045, .035)); O = {"oreille_g": (-16, 0, 0), "oreille_d": (-16, 0, 0)}
    basse = P.debout(tendre(OS, {"corps": (5, 0, 0), "place": (0, -.012, 0)}, ("cou1", "cou2", "tete"), MUSEAU, (.04, .59), 44), **TIENT); alerte = P.debout({"cou1": (-9, 0, 0), "cou2": (-4, 0, 0), "tete": (11, 0, 0)}, **TIENT)
    marche = P.allure(24, .42, .64, PAS, au_pas(.68, 4., cou=(15, 3, -11), bas=.028, queue=0), leve=(.075, .06), genou=68, talon=(34, 62), place=(.01, -.035), serre=(.022, .024))
    bond = P.allure(26, .48, .145, {"ar_g": .98, "ar_d": .02, "av_g": .57, "av_d": .64}, au_galop(.68, 14, -3, 8, .36, .05, (.34, .88), (4, 0, -2), plus=lambda u: O), leve=(.20, .19), genou=112, talon=(42, 80), place=(.02, -.03), pointe=.40, traine=.35)
    ecrire(nom, s, robes, {"debout": P.debout({}, **TIENT), "brouter": basse, "alerte": alerte}, {"marche": marche, "bond": bond}, long=1.0, large=.24, vue=.75, doux=.022)


@espece
def chevreuil():
    """le brocard : fin, la croupe plus haute que le garrot, le miroir blanc, de petits bois"""
    _chevreuil("chevreuil", True)


@espece
def chevrette():
    """la chevrette : la même, sans bois"""
    _chevreuil("chevrette", False)


# ---------------------------------------------------------------- la vache et son veau
ROBES_VACHE = {"salers": dict(robe="#8E3E20", mufle="#D9A183", naseau="#3A1C14", sabot="#3B2A22", pis="#C98B6E", toupet="#5C2714", oreille="#7E351B", paupiere="#7E351B", menton="#A4583A", creux="#C98B6E", corne="#EFE2C2", pointe="#4A3A30", oeil="#160D0A", reflet="#FFFFFF", trait="#4E1E0E"),
               "charolaise": dict(robe="#F0E4CA", mufle="#E9BBA0", naseau="#8A5B4A", sabot="#6B5A48", pis="#E9BFA6", toupet="#F6EEDC", oreille="#E6D8BA", paupiere="#E6D8BA", menton="#F2DCC2", creux="#E7B79C", corne="#F1E6CB", pointe="#B79F7C", oeil="#1E1614", reflet="#FFFFFF", trait="#A8916E"),
               "limousine": dict(robe="#BC6E34", mufle="#EDC9A8", naseau="#7A4630", sabot="#5A4030", pis="#DDA67E", toupet="#D79A5C", oreille="#AA5E29", paupiere="#AA5E29", menton="#DDA872", creux="#E3B48C", corne="#EADBB8", pointe="#8A745A", oeil="#1A100C", reflet="#FFFFFF", trait="#74401A")}


def paupiere(s, os, oeil, d, haut=.70):
    """le bord d'une paupière sur un œil déjà posé (ce que rend oeil), d son rayon : le regard devient doux, au lieu d'une bille noire. Sa couleur : « paupiere »"""
    P, n, R = oeil; s.boule(os, P - n * d * .16 + R[:, 1] * d * haut, np.array((.46, .36, 1.04)) * d, tourne=R, miroir=True, part=s.part("paupiere", d * .16, (100, 40, 0)))


def tete_vache(s, r, veau=False):
    """le front large et plat, le chanfrein droit, la ganache profonde qui remonte d'un trait jusqu'au menton, un mufle large et haut coupé net, l'œil doux, sur le côté, bien en arrière du front ; le veau : plus courte, le front rond, l'œil plus grand"""
    k = .80 if veau else .86; Z = lambda S: [(z * k, h, b * (.92 if veau else 1), l) for z, h, b, l in S]
    r.profil("tete", Z([(-.045, .058, -.090, .078), (.020, .084, -.140, .098), (.090, .090, -.162, .104), (.170, .080, -.150, .098), (.250, .068, -.132, .088), (.330, .060, -.118, .083), (.400, .056, -.112, .088), (.452, .052, -.107, .092), (.482, .036, -.088, .084)]), fond=.03 * r.k, carre=2.7)
    r.boule("tete", (.074, -.078, .080 * k), (.042, .076, .084), miroir=True, fond=.04 * r.k); r.boule("tete", (.082, .040, .120 * k), (.030, .024, .052), miroir=True, fond=.030 * r.k)   # la joue ; l'arcade au-dessus de l'œil
    r.boule("tete", (.046, .002, .444 * k), (.034, .036, .032), miroir=True, fond=.03 * r.k)   # les naseaux
    r.boule("tete", (0, .062, .050) if veau else (0, .078, -.020), (.082, .044, .078) if veau else (.090, .034, .050), fond=.04 * r.k)   # le front bombé du veau ; le chignon, entre les cornes
    r.boule("oreille_g", (.196, .006, -.046) if veau else (.186, .012, -.046), (.122, .056, .026) if veau else (.108, .046, .024), tourne=(0, 24, -14), miroir=True, part=s.part("oreille", .005 * r.k, (260, 110, 34)))
    d = .0490 if veau else .0400; paupiere(s, "tete", r.oeil("tete", (.112, .006, .130 * k), d, .94, -12, sort=.18, reflet=.26, triangles=(170, 60, 0)), d * r.k)
    P, n = s.peau(r.p((.058, .012, .490 * k))); s.boule("tete", P - n * .006 * r.k, np.array((.0235, .0125, .0125)) * r.k, tourne=r.R @ rotation(-20, 30, 48), miroir=True, part=s.part("naseau", .0026 * r.k, (120, 48, 14)))
    r.trait("tete", [(0, -.040, .490 * k), (.040, -.046, .474 * k), (.074, -.052, .420 * k), (.080, -.060, .350 * k), (.078, -.074, .300 * k)], .0044 * r.k, miroir=True)
    r.trait("tete", [(.100, -.010, .000), (.112, -.070, -.005), (.108, -.125, .040 * k), (.092, -.150, .110 * k), (.082, -.140, .180 * k)], .0042 * r.k, miroir=True)   # la mâchoire, dessinée : la tête ne se perd plus dans le cou
    r.zone("mufle", lambda p: np.minimum(p[:, 2] - .430 * k - .30 * np.maximum(0, np.abs(p[:, 0]) - .055), p[:, 1] + .043 + .16 * np.maximum(0, .474 * k - p[:, 2]))); r.zone("menton", lambda p: np.minimum(p[:, 2] - .395 * k, -.043 - p[:, 1])); r.zone("creux", lambda p: np.minimum(p[:, 2] + .050 + .44 * (np.abs(p[:, 0]) - .186), .036 - np.abs(p[:, 1] - .008 + .235 * (np.abs(p[:, 0]) - .190)) - .20 * np.abs(np.abs(p[:, 0]) - .200)), ["oreille"])


def _vache(nom, robes, lyre):
    """profonde, le dos droit, les hanches saillantes ; la cuisse descend en ligne presque droite de la queue au jarret. Salers : rouge acajou, les cornes en lyre"""
    H = (0, 1.375, 1.020); PIEDS = {"av": (.158, 0, .560), "ar": (.158, 0, -.592)}; NEZ = (0, 1.075, 1.405)
    OS = squelette((0, 1.0, 0), (0, 1.15, -.25), (0, 1.14, .56), (0, 1.27, .82), H, (0, 1.27, 1.08), (.085, 1.40, .985), [(0, 1.335, -.835), (0, 1.06, -.900), (0, .76, -.905)],
        [(.165, 1.14, .515), (.185, .790, .440), (.166, .435, .492), (.160, .132, .480)], [(.150, 1.16, -.600), (.200, .850, -.420), (.166, .545, -.688), (.160, .140, -.672)])
    s = Sculpture(nom, OS, pas=.0100, triangles=(5600, 1900, 500), lisse=1.5); s.souples = {"ar1_g": .11, "ar1_d": .11, "av1_g": .09, "av1_d": .09}
    profil(s, "bassin", [(-.845, 1.340, 1.150, .060), (-.800, 1.392, 1.060, .120), (-.680, 1.412, .940, .190), (-.480, 1.406, .800, .262), (-.220, 1.396, .655, .330)], carre=2.5)
    profil(s, "corps", [(-.220, 1.396, .655, .330), (.060, 1.386, .600, .350), (.320, 1.390, .588, .318), (.520, 1.398, .630, .235), (.690, 1.330, .820, .150)], carre=2.4, fond=.05); s.boule("corps", (0, .850, .670), (.120, .140, .125), fond=.12)   # le poitrail
    s.boule("bassin", (.215, 1.325, -.470), (.050, .048, .085), miroir=True, fond=.08); s.boule("bassin", (.085, 1.225, -.840), (.038, .055, .040), miroir=True, fond=.06)
    s.tube("cou1", [(0, 1.075, .560, .150, .305), (0, 1.165, .730, .114, .232), (0, 1.245, .860, .094, .180)], fond=.09); s.tube("cou2", [(0, 1.240, .850, .096, .180), (0, 1.340, .975, .084, .118)], fond=.05); s.tube("cou1", [(0, .880, .770, .034, .075), (0, .990, .880, .028, .075), (0, 1.105, .965, .024, .060)], fond=.10)
    membre(s, PIEDS, "av", [(.125, 1.250, .500, .060, .110), (.178, 1.050, .555, .084, .165), (.200, .890, .510, .080, .128), (.188, .785, .462, .064, .098)], [(.188, .800, .455, .066, .098), (.176, .620, .478, .050, .068), (.166, .500, .490, .044, .052), (.166, .435, .492, .050, .057)], [(.166, .435, .492, .049, .056), (.163, .330, .487, .036, .043), (.160, .210, .482, .034, .040), (.160, .140, .478, .042, .049)], [(.160, .135, .480, .041, .048), (.159, .085, .500, .040, .047), (.158, .052, .510, .053, .064), (.158, .018, .520, .058, .076)])
    membre(s, PIEDS, "ar", [(.120, 1.250, -.640, .085, .160), (.170, 1.080, -.610, .105, .218), (.186, .930, -.570, .098, .216), (.190, .800, -.530, .078, .180), (.182, .700, -.560, .056, .125)], [(.196, .850, -.450, .068, .115), (.186, .710, -.565, .055, .100), (.172, .605, -.648, .042, .066), (.167, .545, -.688, .044, .058)], [(.167, .560, -.698, .043, .058), (.164, .440, -.690, .036, .050), (.161, .290, -.684, .033, .043), (.160, .150, -.672, .042, .050)], [(.160, .142, -.672, .041, .049), (.159, .088, -.651, .040, .047), (.158, .052, -.641, .053, .064), (.158, .018, -.631, .058, .076)])
    s.boule("ar3_g", (.167, .578, -.730), (.024, .040, .024), miroir=True, fond=.03); s.boule("bassin", (0, .690, -.420), (.105, .085, .130), fond=.05)
    s.tube("queue1", [(0, 1.365, -.810, .034, .034), (0, 1.300, -.885, .027, .027), (0, 1.060, -.905, .021, .021)], fond=.03); s.tube("queue2", [(0, 1.060, -.905, .021, .021), (0, .760, -.910, .018, .018)], fond=.01); s.tube("queue3", [(0, .760, -.910, .020, .020), (0, .640, -.910, .042, .038), (0, .520, -.905, .038, .034), (0, .420, -.900, .012, .012)], part=s.part("toupet", triangles=(130, 56, 20)))
    r = Repere(s, (0, 1.385, 1.045), 38, 1.10); r.borne = ((0, 0, .19), (.42, .30, .36)); tete_vache(s, r)
    c = s.part("corne", .005, (440, 160, 50) if lyre else (240, 90, 30)); r.tube("tete", [(.058, .074, -.030, .036, .036), (.150, .098, -.044, .033, .033), (.262, .120, -.024, .029, .029), (.335, .176, .010, .0240, .0240), (.362, .262, .012, .0180, .0180), (.400, .345, -.026, .007, .007)] if lyre else [(.056, .070, -.028, .034, .034), (.140, .086, -.032, .030, .030), (.214, .092, .010, .0245, .0245), (.250, .120, .064, .0160, .0160), (.252, .150, .092, .006, .006)], miroir=True, part=c)
    s.trait("ar1_g", [(.250, .800, -.360), (.285, .900, -.345), (.292, 1.020, -.375), (.280, 1.130, -.450)], .0058, miroir=True); s.trait("av1_g", [(.262, .850, .370), (.285, .960, .380), (.270, 1.090, .440)], .0050, miroir=True)
    s.zone("sabot", lambda p: .066 - p[:, 1]); s.zone("pis", lambda p: loin(p, (0, .620, -.42), (.125, .080, .16)) * .08); r.zone("pointe", (lambda p: p[:, 1] - .262) if lyre else (lambda p: p[:, 2] - .058), ["corne"])
    P = Pattes(OS, PIEDS, 1.15); TIENT = dict(av=(.10, -.09), ar=(-.08, .09)); basse = P.debout(tendre(OS, {"corps": (6, 0, 0), "place": (0, -.05, 0)}, ("cou1", "cou2", "tete"), NEZ, (.05, 1.22), 30), av=(.16, -.13), ar=(-.08, .09))
    marche = P.allure(28, .72, .66, PAS, au_pas(1.38, cou=(9, 2, -6), bas=.020), leve=(.085, .075), genou=52, talon=(32, 52), place=(.02, -.07), serre=(.035, .045))
    ecrire(nom, s, robes, {"debout": P.debout({}, **TIENT), "brouter": basse, "couche": couchee(-.555, OS)}, {"marche": marche}, long=2.2, large=.62, doux=.045)


@espece
def vache(): _vache("vache", {"salers": ROBES_VACHE["salers"]}, True)


@espece
def charolaise(): _vache("charolaise", {k: ROBES_VACHE[k] for k in ("charolaise", "limousine")}, False)


def couchee(bas, OS, loin=.05):
    """couchée, les pattes repliées, la tête haute : elle rumine. Les cuisses se posent de chaque côté, le jarret et le pied au sol, tournés vers l'avant : les angles se cherchent tout seuls (loin : de combien le jarret s'écarte)"""
    q = {"av4_g": (24, 0, 0), "av4_d": (24, 0, 0), "ar4_g": (12, 0, 0), "ar4_d": (12, 0, 0), "place": (0, bas, 0), "corps": (1, 0, 7), "bassin": (0, 0, 9), "cou1": (-10, 0, -7), "tete": (4, 0, 0), "queue1": (-2, 0, 10), "queue2": (4, 0, 18), "queue3": (0, 0, 44)}
    q.update({"av1_g": (-6, 0, 0), "av2_g": (-66, 0, 10), "av3_g": (164, 0, 0), "av1_d": (-10, 0, 0), "av2_d": (-66, 0, -10), "av3_d": (168, 0, 0), })
    k = OS["ar1_g"][1][1] / 1.16; place = lambda q, o: (lambda M: M[:3, :3] @ np.array(OS[o][1]) + M[:3, 3])(plier(OS, q)[o])
    for c, x in (("_g", 1), ("_d", -1)):
        def poses(a): return dict(q, **{"ar1" + c: (a[0], 0, a[1]), "ar2" + c: (a[2], 0, 0), "ar3" + c: (a[3], 0, 0)})
        def ecart(a, d=np.array([1, 1, 1.])): Q = poses(a); J, B = place(Q, "ar3" + c), place(Q, "ar4" + c); return [(J[1] - .060 * k) * 4, (B[1] - .056 * k) * 4, (x * J[0] - (OS["ar1_g"][1][0] + (.10 + loin) * k)) * 2, (J[2] - OS["ar3_g"][1][2] - .06 * k), (a[2] - 30) / 900, (a[3] + 80) / 900]
        a = least_squares(ecart, (-36, 26 * x, 20, -72), bounds=((-90, -45, -20, -150), (10, 45, 110, 5))).x; q.update({o: v for o, v in poses(a).items() if o.startswith("ar")})
        def pliees(a): return dict(q, **{"av1" + c: (a[0], 0, 0), "av2" + c: (a[1], 0, 10 * x), "av3" + c: (a[2], 0, 0)})
        def manque(a): Q = pliees(a); J, B = place(Q, "av3" + c), place(Q, "av4" + c); return [(J[1] - .062 * k) * 4, (B[1] - .056 * k) * 4, (a[0] + 6) / 250, (a[1] + 66) / 250, (a[2] - 164) / 250]
        a = least_squares(manque, q["av1" + c][:1] + q["av2" + c][:1] + q["av3" + c][:1], bounds=((-60, -130, 60), (60, 0, 172))).x; q.update({o: v for o, v in pliees(a).items() if o.startswith("av") and o[2] != "4"})
    return q


@espece
def veau():
    """tout en pattes, le corps étroit, la tête courte au front bombé, de grandes oreilles, pas de cornes"""
    H = (0, .925, .560); PIEDS = {"av": (.083, 0, .322), "ar": (.083, 0, -.330)}; MUFLE = (0, .756, .809)
    OS = squelette((0, .64, 0), (0, .72, -.15), (0, .74, .290), (0, .835, .445), H, (0, .865, .60), (.060, .945, .540), [(0, .845, -.455), (0, .675, -.488), (0, .51, -.490)],
        [(.088, .730, .285), (.100, .515, .240), (.088, .285, .272), (.084, .088, .265)], [(.082, .755, -.330), (.110, .560, -.232), (.088, .360, -.392), (.084, .092, -.382)])
    s = Sculpture("veau", OS, pas=.0064, triangles=(4200, 1400, 430), lisse=1.5); s.souples = {"ar1_g": .065, "ar1_d": .065, "av1_g": .055, "av1_d": .055}
    profil(s, "bassin", [(-.462, .850, .740, .034), (-.435, .884, .700, .062), (-.365, .897, .630, .096), (-.250, .893, .555, .126), (-.110, .882, .500, .144)], carre=2.4); profil(s, "corps", [(-.110, .882, .500, .144), (.040, .876, .478, .146), (.180, .880, .480, .130), (.290, .882, .515, .098), (.365, .848, .590, .070)], carre=2.3, fond=.03); s.boule("corps", (0, .600, .355), (.058, .072, .060), fond=.06)
    s.boule("bassin", (.100, .848, -.255), (.024, .024, .042), miroir=True, fond=.05); s.tube("cou1", [(0, .720, .300, .076, .140), (0, .790, .400, .060, .104), (0, .840, .468, .052, .084)], fond=.05); s.tube("cou2", [(0, .838, .462, .053, .084), (0, .905, .538, .047, .060)], fond=.03)
    membre(s, PIEDS, "av", [(.066, .800, .275, .030, .060), (.090, .680, .300, .044, .088), (.102, .580, .275, .041, .068), (.100, .520, .246, .033, .052)], [(.100, .525, .243, .034, .052), (.094, .405, .264, .0255, .036), (.088, .325, .271, .0230, .0280), (.088, .285, .272, .0265, .0305)], [(.088, .285, .272, .0260, .0300), (.086, .215, .270, .0190, .0230), (.084, .140, .267, .0180, .0215), (.084, .092, .265, .0225, .0260)], [(.084, .088, .265, .0220, .0255), (.083, .056, .279, .0212, .0250), (.083, .032, .287, .0280, .0335), (.083, .011, .293, .0300, .0395)], fond=.034)
    membre(s, PIEDS, "ar", [(.060, .805, -.352, .042, .080), (.086, .700, -.338, .053, .106), (.094, .610, -.315, .049, .104), (.096, .530, -.300, .038, .078), (.092, .460, -.325, .027, .052)], [(.106, .570, -.248, .036, .058), (.099, .470, -.318, .0275, .048), (.091, .400, -.368, .0215, .0325), (.088, .360, -.392, .0230, .0295)], [(.088, .368, -.397, .0230, .0295), (.086, .290, -.394, .0190, .0260), (.084, .190, -.389, .0176, .0225), (.084, .098, -.382, .0222, .0262)], [(.084, .092, -.382, .0218, .0256), (.083, .058, -.368, .0212, .0250), (.083, .032, -.360, .0280, .0335), (.083, .011, -.354, .0300, .0395)], fond=.034)
    s.tube("queue1", [(0, .862, -.438, .021, .021), (0, .820, -.476, .0160, .0160), (0, .675, -.488, .0130, .0130)], fond=.02); s.tube("queue2", [(0, .675, -.488, .0130, .0130), (0, .51, -.490, .0112, .0112)], fond=.008); s.tube("queue3", [(0, .51, -.490, .0125, .0125), (0, .44, -.490, .024, .022), (0, .38, -.488, .021, .019), (0, .33, -.485, .008, .008)], part=s.part("toupet", .0045, (100, 44, 16)))
    r = Repere(s, (0, .930, .578), 34, .74, borne=((0, 0, .16), (.42, .30, .34))); tete_vache(s, r, True); s.trait("ar1_g", [(.140, .615, -.214), (.140, .665, -.224), (.133, .725, -.250)], .0034, miroir=True); s.trait("av1_g", [(.134, .620, .217), (.131, .670, .228), (.119, .728, .258)], .0030, miroir=True); s.zone("sabot", lambda p: .040 - p[:, 1])
    robes = {k: {q: c for q, c in v.items() if q not in ("pis", "corne", "pointe")} for k, v in ROBES_VACHE.items()}; robes["salers"]["robe"] = "#9E4826"; P = Pattes(OS, PIEDS, 1.15); TIENT = dict(av=(.06, -.05), ar=(-.05, .05))
    basse = P.debout(tendre(OS, {"corps": (8, 0, 0), "place": (0, -.05, 0)}, ("cou1", "cou2", "tete"), MUFLE, (.04, .70), 30), av=(.12, -.10), ar=(-.05, .05)); marche = P.allure(24, .47, .65, PAS, au_pas(.86, 4.5, cou=(8, 2, -5), bas=.022, queue=5), leve=(.065, .055), genou=58, talon=(32, 54), place=(.01, -.045), serre=(.018, .022))
    ecrire("veau", s, robes, {"debout": P.debout({}, **TIENT), "brouter": basse, "couche": couchee(-.452, OS)}, {"marche": marche}, long=1.25, large=.34, vue=.6, doux=.028)


# ---------------------------------------------------------------- le cheval
ROBES_CHEVAL = {"comtois": dict(robe="#9E5E2E", crin="#EEDDB2", balzane="#C99A62", sabot="#3E3028", nez="#6E4630", liste="#F4EBD8", oreille="#8E5128", paupiere="#8E5128", naseau="#2C1A12", oeil="#17100E", reflet="#FFFFFF", trait="#5E3416"), "bai": dict(robe="#703C22", crin="#1F1816", balzane="#2A1F1B", sabot="#1E1816", nez="#2F211C", liste="#703C22", oreille="#5E311C", paupiere="#5E311C", naseau="#120B09", oeil="#0E0A0A", reflet="#FFFFFF", trait="#3A1C0E"),
                "gris": dict(robe="#D6D2C9", crin="#8F8C88", balzane="#8D8983", sabot="#4A4644", nez="#7A7572", liste="#D6D2C9", oreille="#C4C0B8", paupiere="#C4C0B8", naseau="#3A3634", oeil="#151213", reflet="#FFFFFF", trait="#8A867E")}


@espece
def cheval():
    """le comtois : l'encolure forte et arquée, la croupe ronde, la crinière et la queue claires, une tête longue"""
    H = (0, 1.700, .945); OS = squelette((0, 1.15, 0), (0, 1.22, -.22), (0, 1.24, .52), (0, 1.50, .78), H, (0, 1.62, 1.03), (.050, 1.80, .955), [(0, 1.395, -.82), (0, 1.12, -.95), (0, .80, -.96)],
        [(.165, 1.10, .500), (.175, .845, .390), (.155, .478, .438), (.152, .165, .428)], [(.158, 1.20, -.540), (.205, .885, -.370), (.158, .590, -.712), (.155, .170, -.690)]); PIEDS = {"av": (.152, 0, .505), "ar": (.154, 0, -.612)}; MUSEAU = (0, 1.340, 1.325)
    s = Sculpture("cheval", OS, pas=.0108, triangles=(5200, 1800, 480), lisse=1.7); s.souples = {"ar1_g": .12, "ar1_d": .12, "av1_g": .09, "av1_d": .09}
    profil(s, "bassin", [(-.850, 1.360, 1.120, .110), (-.780, 1.440, 1.000, .205), (-.600, 1.482, .880, .280), (-.360, 1.448, .795, .298), (-.080, 1.402, .765, .302)], carre=2.2); profil(s, "corps", [(-.080, 1.402, .765, .302), (.180, 1.402, .752, .298), (.390, 1.452, .765, .268), (.560, 1.440, .825, .212), (.680, 1.350, .925, .140)], carre=2.2, fond=.05)
    s.tube("cou1", [(0, 1.215, .520, .150, .300), (0, 1.385, .690, .116, .238), (0, 1.520, .800, .096, .190)], fond=.09); s.tube("cou2", [(0, 1.515, .795, .096, .190), (0, 1.620, .875, .084, .146), (0, 1.698, .926, .074, .104)], fond=.06)
    r = Repere(s, (0, 1.708, .962), 43, 1.04, borne=((0, 0, .24), (.25, .24, .34))); r.profil("tete", [(-.050, .062, -.074, .058), (.020, .092, -.136, .082), (.095, .090, -.162, .088), (.180, .074, -.136, .074), (.280, .056, -.096, .057), (.380, .049, -.080, .052), (.440, .044, -.078, .056), (.476, .030, -.066, .050), (.494, .010, -.046, .036)], fond=.03, carre=2.5)
    r.boule("tete", (.062, .048, .098), (.026, .022, .048), miroir=True, fond=.03); r.boule("tete", (.034, .008, .452), (.024, .028, .030), miroir=True, fond=.025); r.boule("machoire", (0, -.070, .440), (.030, .018, .030), fond=.02)   # l'arcade ; les naseaux ; la lèvre du bas
    paupiere(s, "tete", r.oeil("tete", (.090, .026, .112), .0310, .92, -16, sort=.18, reflet=.26), .0322); A, n = s.peau(r.p((.050, .010, .470))); s.boule("tete", A - n * .006, (.0195, .0115, .0115), tourne=r.R @ rotation(-30, 34, 52), miroir=True, part=s.part("naseau", .0026, (120, 48, 14)))
    r.trait("tete", [(0, -.042, .494), (.030, -.050, .476), (.050, -.050, .430), (.054, -.052, .380)], .0036, miroir=True); r.trait("tete", [(.078, .010, .012), (.090, -.055, .002), (.090, -.115, .036), (.080, -.142, .095), (.068, -.128, .165)], .0040, miroir=True)   # la ganache, dessinée
    r.tube("oreille_g", [(.040, .080, -.018, .026, .020), (.050, .128, -.050, .030, .018), (.044, .182, -.082, .006, .005)], miroir=True, part=s.part("oreille", .005, (170, 74, 24)))
    pattes(s, OS, PIEDS, [(.104, .200), (.100, .165), (.080, .112), (.0560, .0710), (.0590, .0670), (.0385, .0465), (.0550, .0630), (.0750, .0900)], [(.132, .255), (.128, .220), (.093, .150), (.0620, .0930), (.0525, .0760), (.0415, .0530), (.0570, .0670), (.0750, .0900)], dehors=(.015, .02), fond=.06); s.boule("ar3_g", (.158, .612, -.752), (.028, .046, .030), miroir=True, fond=.04); s.tube("ar1_g", [(.120, 1.230, -.660, .100, .175), (.158, 1.040, -.640, .108, .200), (.170, .880, -.610, .088, .165), (.164, .740, -.625, .058, .110)], miroir=True, fond=.09)   # la cuisse descend de la queue au jarret
    c = s.part("crin", .008, (620, 260, 80))   # la crinière tombe à gauche ; le toupet ; la queue, longue et pleine
    s.tube("cou1", [(.020, 1.475, .420, .030, .050), (.060, 1.500, .560, .040, .130), (.070, 1.590, .690, .038, .165), (.066, 1.660, .770, .036, .160)], part=c); s.tube("cou2", [(.066, 1.660, .770, .036, .160), (.055, 1.755, .855, .034, .130), (.025, 1.825, .920, .030, .060)], part=c, fond=.02); r.tube("tete", [(0, .088, -.050, .032, .034), (.010, .104, .020, .034, .026), (.012, .096, .100, .016, .012)], part=c, fond=.02)
    s.tube("queue1", [(0, 1.390, -.810, .042, .042), (0, 1.350, -.900, .058, .058), (0, 1.120, -.970, .080, .080)], part=c); s.tube("queue2", [(0, 1.120, -.970, .080, .080), (0, .800, -.985, .090, .084)], part=c, fond=.02); s.tube("queue3", [(0, .800, -.985, .090, .084), (0, .540, -.965, .068, .062), (0, .360, -.950, .014, .014)], part=c, fond=.02)
    s.trait("bassin", [(.270, .900, -.400), (.300, 1.020, -.350), (.295, 1.170, -.390)], .0060, miroir=True); s.trait("corps", [(.262, .890, .320), (.285, 1.020, .305), (.262, 1.180, .350)], .0052, miroir=True)
    s.zone("balzane", lambda p: .300 - p[:, 1]); s.zone("sabot", lambda p: .085 - p[:, 1]); r.zone("nez", lambda p: p[:, 2] - .395); r.zone("liste", lambda p: np.minimum(np.minimum(.028 - np.abs(p[:, 0]), p[:, 1] - .036), np.minimum(p[:, 2] - .085, .400 - p[:, 2])))
    P = Pattes(OS, PIEDS, 1.1); TIENT = dict(av=(.10, -.09), ar=(-.09, .09)); basse = P.debout(tendre(OS, {"corps": (5, 0, 0), "place": (0, -.05, 0)}, ("cou1", "cou2", "tete"), MUSEAU, (.05, 1.30), 34), av=(.24, -.15), ar=(-.09, .09))
    marche = P.allure(24, .86, .64, PAS, au_pas(1.48, 4.5, cou=(13, 1, -5), bas=.026, queue=4), leve=(.11, .085), genou=58, talon=(32, 54), place=(.01, -.06), serre=(.035, .045))
    repos = P.poser(P.debout({"cou1": (16, 0, 0), "cou2": (8, 0, 0), "tete": (-6, 0, 0), "bassin": (0, 0, -3)}, **TIENT), "ar", 0, .06, .012, 30)
    trot = P.allure(20, .74, .42, TROT, au_trot(1.48, 1.5, cou=(-3, 0, 0), bas=.022, saute=.022, queue=3, tenue={"queue1": (24, 0, 0), "queue2": (8, 0, 0)}), leve=(.22, .16), genou=84, talon=(36, 64), place=(.03, -.06), serre=(.045, .05))
    ecrire("cheval", s, ROBES_CHEVAL, {"debout": P.debout({}, **TIENT), "brouter": basse, "repos": repos}, {"marche": marche, "trot": trot}, long=2.2, large=.6)


# ---------------------------------------------------------------- le mouton
ROBES_MOUTON = {"rava": dict(robe="#EFE4CB", tete="#F2EADA", oreille="#E6D8BC", paupiere="#D9C9AA", creux="#E2B9A2", patte="#E6D8BC", sabot="#5A4A3C", nez="#8A5E54", oeil="#1A1412", reflet="#FFFFFF", trait="#8E7A60"), "bizet": dict(robe="#D9C8A8", tete="#4A3931", oreille="#3F3029", paupiere="#5A463C", creux="#7A5E50", patte="#4A3830", sabot="#2C2220", nez="#231A18", oeil="#0E0A0A", reflet="#FFFFFF", trait="#1E1512"),
                "noire": dict(robe="#5A463C", tete="#3A2C24", oreille="#32251E", paupiere="#4A382E", creux="#6A5044", patte="#33261F", sabot="#231A16", nez="#1C1412", oeil="#0E0A0A", reflet="#FFFFFF", trait="#1A120E"), "agneau": dict(robe="#F6EFDF", tete="#F6EFDF", oreille="#EBDDC4", paupiere="#E0CFB4", creux="#E8BFAE", patte="#EFE4CF", sabot="#6B5A4A", nez="#C98F86", oeil="#1A1412", reflet="#FFFFFF", trait="#A8947A")}


@espece
def mouton():
    """une toison ronde et bouclée sur quatre pattes fines, la tête lisse, les oreilles à l'horizontale. Les races d'ici : la rava, blanche ; la bizet, à tête noire ; la noire du Velay"""
    H = (0, .735, .475); OS = squelette((0, .50, 0), (0, .52, -.12), (0, .56, .25), (0, .63, .37), H, (0, .69, .51), (.052, .765, .462), [(0, .60, -.42), (0, .50, -.47), (0, .42, -.47)],
        [(.090, .480, .235), (.096, .345, .195), (.088, .190, .212), (.086, .064, .206)], [(.088, .500, -.255), (.108, .345, -.185), (.088, .218, -.328), (.086, .066, -.320)]); PIEDS = {"av": (.086, 0, .232), "ar": (.086, 0, -.292)}; MUSEAU = (0, .605, .640)
    s = Sculpture("mouton", OS, pas=.0072, triangles=(4000, 1450, 420), lisse=2.2)
    s.tube("bassin", [(0, .530, -.400, .120, .135), (0, .528, -.250, .172, .182), (0, .520, -.080, .188, .196)], carre=2.2); s.tube("corps", [(0, .520, -.080, .188, .196), (0, .522, .100, .182, .194), (0, .545, .240, .140, .172)], carre=2.2, fond=.05); s.tube("cou1", [(0, .565, .260, .118, .145), (0, .650, .385, .084, .105)], fond=.06); s.tube("cou2", [(0, .645, .380, .080, .100), (0, .715, .455, .058, .070)], fond=.04)
    i = np.arange(74) + .5; h = 1 - 2 * i / 74; a = np.pi * (1 + 5 ** .5) * i; r = np.sqrt(1 - h * h)   # la laine : des boucles semées sur tout le corps
    for x, y, z in zip(r * np.cos(a), r * np.sin(a), h):
        if x < -.02: continue
        w = .182 - .045 * abs(z) ** 3; p = (x * w, .525 + y * (w + .018) + .015 * z, z * .415 - .075); s.boule("corps" if p[2] > -.12 else "bassin", p, .064, miroir=x > .02, fond=.030)
    for x, y, z in ((.062, .680, .330), (0, .752, .372), (.078, .590, .345), (0, .535, .390), (.048, .620, .420), (.040, .770, .430)): s.boule("cou1" if z < .40 else "cou2", (x, y, z), .048, miroir=x > 0, fond=.03)
    pattes(s, OS, PIEDS, [(.062, .092), (.050, .070), (.0330, .0420), (.0250, .0300), (.0255, .0285), (.0175, .0205), (.0225, .0250), (.0265, .0320)], [(.074, .106), (.066, .094), (.0420, .0540), (.0275, .0370), (.0235, .0295), (.0178, .0212), (.0225, .0250), (.0265, .0320)], fond=.03)
    t = s.part("tete", .0042, (640, 270, 84)); q = Repere(s, H, 36, 1.06, borne=((0, 0, .09), (.2, .16, .2)))
    q.profil("tete", [(-.038, .040, -.040, .042), (.006, .054, -.058, .054), (.050, .055, -.062, .053), (.096, .049, -.054, .042), (.140, .039, -.046, .0350), (.174, .028, -.040, .0335), (.194, .014, -.031, .0275)], part=t, fond=.02, carre=2.4); vol, s.volumes = s.volumes, t   # l'œil et la bouche se posent sur la tête, pas sur la laine
    paupiere(s, "tete", q.oeil("tete", (.054, .010, .054), .0165, .94, -10, sort=.20), .0175); A, n = s.peau(q.p((.0125, .004, .202))); s.boule("tete", A - n * .0018, (.0098, .0040, .0040), tourne=q.R @ rotation(-20, 24, 46), miroir=True, part=s.part("nez", .0013, (90, 36, 0)))   # deux naseaux en V, au ras du museau : plus de bille au bout du nez
    q.trait("tete", [(0, -.006, .200), (0, -.013, .200), (.001, -.020, .199)], .0018); q.trait("tete", [(0, -.020, .200), (.014, -.025, .192), (.030, -.026, .165), (.034, -.028, .138)], .0021, miroir=True); q.trait("tete", [(.050, -.020, .010), (.052, -.042, .024), (.046, -.056, .048), (.040, -.054, .080)], .0018, miroir=True); s.volumes = vol
    s.boule("tete", q.p((0, .056, -.012)), (.046, .030, .044), fond=.03); q.boule("oreille_g", (.112, .016, -.018), (.062, .024, .015), tourne=(0, 12, -12), miroir=True, part=s.part("oreille", .0032, (190, 80, 26))); q.zone("creux", lambda p: np.minimum(p[:, 2] + .012 - .21 * (np.abs(p[:, 0]) - .112), .015 - np.abs(p[:, 1] - .016 + .21 * (np.abs(p[:, 0]) - .112)) - .12 * np.abs(np.abs(p[:, 0]) - .115)), ["oreille"])
    s.tube("queue1", [(0, .600, -.420, .034, .034), (0, .500, -.468, .034, .034), (0, .400, -.463, .026, .026)], fond=.03); s.zone("patte", lambda p: .290 - p[:, 1] - .25 * np.maximum(0, .13 - np.abs(np.abs(p[:, 2] + .05) - .27)) * 4); s.zone("sabot", lambda p: .034 - p[:, 1])
    P = Pattes(OS, PIEDS, 1.1); TIENT = dict(av=(.045, -.04), ar=(-.035, .04)); basse = P.debout(tendre(OS, {"corps": (5, 0, 0), "place": (0, -.02, 0)}, ("cou1", "cou2", "tete"), MUSEAU, (.03, .62), 38), **TIENT)
    marche = P.allure(22, .32, .65, PAS, au_pas(.70, 4., cou=(7, 1, -3), bas=.018, queue=0), leve=(.048, .040), genou=56, talon=(32, 52), place=(.005, -.02), serre=(.018, .020))
    ecrire("mouton", s, ROBES_MOUTON, {"debout": P.debout({}, **TIENT), "brouter": basse, "couche": dict(couchee(-.325, OS, 0.), queue1=(0, 0, 0), corps=(0, 0, 4), bassin=(0, 0, 0))}, {"marche": marche}, long=1.1, large=.42, vue=.65, doux=.05)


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
