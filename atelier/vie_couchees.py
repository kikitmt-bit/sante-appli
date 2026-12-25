"""Les bêtes couchées dans leur pré, sculptées couchées (Kiki, 25/12, deux fois « à revoir » : une bête debout qu'on plie reste une planche posée sur des pattes de grenouille).

Le ventre s'étale sur l'herbe et porte tout le poids ; la bête penche un peu sur sa hanche droite ; la cuisse gauche est une grosse masse ronde, le jarret au sol, le pied vers l'avant ; les pattes de devant sont repliées
sous le poitrail : on ne voit que deux genoux. Le dessous est à 4 cm sous l'herbe : sur une pente, on ne voit jamais le jour dessous. `couchee` dans le fichier : le jeu la penche comme la pente (vie.js, auSol)."""
import numpy as np
from vie_betes import ecrire, espece
from vie_quatre_pattes import ROBES_MOUTON, ROBES_VACHE, Repere, cornes, laine, loin, profil, tete_mouton, tete_vache
from vie_sculpture import Sculpture

SOL = -.04


def le_long(p, a, b, r):
    """positif à moins de r mètres du bout de patte qui va de a à b"""
    a, b = np.array(a), np.array(b); k = np.clip((p - a) @ (b - a) / ((b - a) @ (b - a)), 0, 1); return r - np.linalg.norm(p - a - k[:, None] * (b - a), axis=1)


def os_couches(corps, cou1, cou2, tete, machoire, oreille, queue):
    O = {"corps": (None, corps), "cou1": ("corps", cou1), "cou2": ("cou1", cou2), "tete": ("cou2", tete), "machoire": ("tete", machoire)}
    for c, x in (("_g", 1), ("_d", -1)): O["oreille" + c] = ("tete", (oreille[0] * x, *oreille[1:]))
    for i, p in enumerate(queue): O[f"queue{i + 1}"] = ("corps" if i == 0 else f"queue{i}", p)
    return O


def corps_couche(s, X, Y, Z, patte=1.):
    """le tronc et les quatre pattes d'une vache couchée, en mètres d'une vache ; X, Y, Z : ses proportions (un veau) ; patte : la grosseur des pattes"""
    a, m = np.array([X, Y, Z]), (X + Y) / 2; pt = lambda x, y, z, l, h: (*(np.array([x, y, z]) * a), l * X, h * Y); fin = lambda x, y, z, l, h: (*(np.array([x, y, z]) * a), l * m * patte, h * m * patte)
    T = lambda L, f=pt, **k: s.tube("corps", [f(*q) for q in L], **{**k, "fond": k.get("fond", .05) * m}); B = lambda c, d, **k: s.boule("corps", np.array(c) * a, np.array(d) * a, **{**k, "fond": k.get("fond", .08) * m})
    haut = [(-.870, .520, .240, .070), (-.800, .635, .080, .150), (-.670, .735, SOL, .235), (-.450, .782, SOL, .320), (-.150, .762, SOL, .375), (.120, .765, SOL, .375), (.340, .795, SOL, .315), (.520, .812, .000, .235), (.680, .760, .150, .150)]
    T([(-.045 * np.clip(-z / .5, 0, 1), (h + b) / 2, z, l, (h - b) / 2) for z, h, b, l in haut], carre=2.3)
    B((.030, .210, -.080), (.450, .250, .560), fond=.16); B((0, .270, .600), (.200, .300, .200), fond=.12)   # le ventre étalé ; le poitrail
    B((.150, .700, -.520), (.060, .055, .100), fond=.10); B((-.215, .655, -.500), (.060, .055, .100), fond=.10); B((-.020, .620, -.800), (.070, .060, .050), fond=.08); B((.120, .130, -.680), (.260, .190, .190), fond=.08)   # les hanches, la gauche plus haute ; l'attache de la queue
    # la cuisse gauche, dessus : une grosse masse ronde ; puis la jambe jusqu'au jarret, au sol, et le canon vers l'avant
    T([(.180, .560, -.640, .120, .190), (.320, .400, -.520, .135, .270), (.425, .285, -.330, .112, .200), (.468, .230, -.190, .084, .135)], fond=.055)
    T([(.455, .215, -.220, .078, .115), (.505, .130, -.450, .058, .082), (.520, .072, -.640, .046, .056)], fin, fond=.04); T([(.520, .062, -.655, .045, .054), (.548, .050, -.480, .038, .046), (.575, .044, -.310, .035, .040), (.588, .042, -.240, .041, .046)], fin, fond=.02); T([(.588, .042, -.240, .041, .046), (.598, .036, -.180, .044, .050), (.606, .030, -.120, .052, .056)], fin, fond=.015)
    # la droite, dessous : la cuisse écrasée, le pied qui dépasse du ventre
    T([(-.250, .480, -.620, .110, .200), (-.360, .300, -.480, .110, .260), (-.420, .170, -.280, .080, .170)], fond=.09); T([(-.400, .060, -.260, .050, .056), (-.440, .046, -.060, .038, .042), (-.462, .040, .060, .041, .046), (-.470, .030, .130, .050, .054)], fin, fond=.03)
    # devant : l'épaule, l'avant-bras, le genou posé en avant, le canon replié dessous
    for x, z in ((1, 0), (-1, .055)):
        T([(.150 * x, .660, .470, .070, .150), (.245 * x, .460, .460, .085, .165), (.255 * x, .280, .400 + z * .5, .078, .125)], fond=.10)
        T([(.255 * x, .250, .420 + z * .5, .070, .098), (.250 * x, .150, .590 + z, .052, .066), (.240 * x, .072, .740 + z, .048, .054)], fin, fond=.04); T([(.240 * x, .058, .735 + z, .046, .050), (.272 * x, .040, .580 + z, .037, .040), (.296 * x, .036, .440 + z, .042, .044), (.306 * x, .030, .360 + z, .050, .050)], fin, fond=.02)
    s.trait("corps", [np.array(q) * a for q in ((.500, .120, -.120), (.530, .230, -.090), (.500, .370, -.130), (.440, .500, -.230), (.350, .610, -.370), (.260, .690, -.500))], .0088 * m); s.trait("corps", [np.array(q) * a for q in ((-.470, .110, -.170), (-.480, .250, -.180), (-.450, .390, -.260), (-.380, .510, -.370), (-.300, .600, -.480))], .0080 * m); s.trait("corps", [np.array(q) * a for q in ((.350, .220, .330), (.360, .340, .325), (.345, .470, .345), (.300, .600, .400))], .0066 * m, miroir=True)
    P = [((.606, .030, -.105), .100), ((-.470, .030, .150), .094), ((.310, .030, .335), .090), ((-.310, .030, .390), .090)]; s.zone("sabot", lambda p: np.max([(k - np.linalg.norm((p - np.array(c) * a) / (m * patte), axis=1)) * m for c, k in P], 0))


def _vache_couchee(nom, robes, lyre):
    H = (0, 1.010, 1.030); OS = os_couches((0, .40, 0), (0, .620, .600), (0, .860, .880), H, (0, .905, 1.090), (.085, 1.035, .995), [(-.02, .640, -.800), (.120, .300, -.930), (.330, .040, -.900)])
    s = Sculpture(nom, OS, pas=.0100, triangles=(5000, 1700, 460), lisse=2.4); corps_couche(s, 1, 1, 1)
    s.tube("cou1", [(0, .490, .540, .150, .290), (0, .680, .750, .114, .215), (0, .830, .885, .094, .168)], fond=.10); s.tube("cou2", [(0, .825, .875, .096, .168), (0, .965, .985, .084, .116)], fond=.05); s.tube("cou1", [(0, .300, .760, .034, .085), (0, .490, .885, .028, .080), (0, .680, .985, .024, .060)], fond=.10)
    s.tube("queue1", [(-.02, .640, -.800, .036, .036), (.030, .520, -.890, .028, .028), (.120, .300, -.930, .022, .022)], fond=.03); s.tube("queue2", [(.120, .300, -.930, .022, .022), (.220, .110, -.945, .020, .020), (.330, .040, -.900, .019, .019)], fond=.01); s.tube("queue3", [(.330, .040, -.900, .020, .020), (.430, .032, -.850, .042, .034), (.530, .028, -.800, .038, .030), (.610, .024, -.770, .010, .010)], part=s.part("toupet", triangles=(130, 56, 20)))
    r = Repere(s, (0, 1.020, 1.055), 30, 1.10, borne=((0, 0, .19), (.42, .30, .36))); tete_vache(s, r, court=not lyre); cornes(s, r, lyre)
    ecrire(nom, s, {k: {q: c for q, c in v.items() if q != "pis"} for k, v in robes.items()}, {"couche": {}, "tournee": {"cou1": (2, 20, 0), "cou2": (4, 26, 0), "tete": (3, 26, 0)}}, {}, long=2.2, large=.90, couchee=1, doux=.045)


@espece
def vache_couchee(): _vache_couchee("vache_couchee", {"salers": ROBES_VACHE["salers"]}, True)


@espece
def charolaise_couchee(): _vache_couchee("charolaise_couchee", {k: ROBES_VACHE[k] for k in ("charolaise", "limousine")}, False)


@espece
def veau_couche():
    """en rond dans l'herbe, la tête haute, plus de pattes que de corps"""
    H = (0, .548, .560); OS = os_couches((0, .22, 0), (0, .340, .320), (0, .466, .470), H, (0, .488, .600), (.060, .568, .540), [(-.01, .345, -.430), (.075, .165, -.500), (.185, .025, -.480)])
    s = Sculpture("veau_couche", OS, pas=.0062, triangles=(4000, 1300, 400), lisse=2.2); corps_couche(s, .50, .545, .535, 1.12)
    s.tube("cou1", [(0, .280, .300, .074, .140), (0, .375, .400, .060, .106), (0, .454, .472, .052, .086)], fond=.05); s.tube("cou2", [(0, .449, .466, .054, .086), (0, .525, .538, .048, .063)], fond=.03)
    s.tube("queue1", [(-.01, .345, -.430, .021, .021), (.020, .280, -.475, .016, .016), (.075, .165, -.500, .0130, .0130)], fond=.02); s.tube("queue2", [(.075, .165, -.500, .0130, .0130), (.125, .060, -.505, .0118, .0118), (.185, .025, -.480, .0112, .0112)], fond=.008); s.tube("queue3", [(.185, .025, -.480, .0125, .0125), (.240, .020, -.455, .024, .019), (.290, .018, -.430, .020, .017), (.330, .016, -.415, .007, .007)], part=s.part("toupet", .0045, (100, 44, 16)))
    r = Repere(s, (0, .553, .578), 26, .74, borne=((0, 0, .16), (.42, .30, .34))); tete_vache(s, r, True)
    robes = {k: {q: c for q, c in v.items() if q not in ("pis", "corne", "pointe")} for k, v in ROBES_VACHE.items()}; robes["salers"]["robe"] = "#9E4826"
    ecrire("veau_couche", s, robes, {"couche": {}, "tournee": {"cou1": (4, 30, 0), "cou2": (6, 34, 0), "tete": (4, 30, 0)}}, {}, long=1.25, large=.50, vue=.6, couchee=1, doux=.028)


@espece
def mouton_couche():
    """une boule de laine posée dans l'herbe : dessous, un genou et le bout des pieds"""
    H = (0, .470, .475); OS = os_couches((0, .22, 0), (0, .365, .37), (0, .425, .440), H, (0, .425, .51), (.052, .500, .462), [(0, .330, -.420), (0, .230, -.465), (0, .150, -.465)])
    s = Sculpture("mouton_couche", OS, pas=.0072, triangles=(3800, 1350, 390), lisse=2.2); laine(s, -.300, -.265, "corps", 1.10, .86); s.boule("corps", (.02, .120, -.080), (.235, .150, .400), fond=.08); s.boule("corps", (0, .190, .265), (.135, .185, .125), fond=.07)
    for x, z in ((1, 0), (-1, .03)):   # devant, les genoux ; derrière, un pied qui dépasse
        s.tube("corps", [(.095 * x, .130, .240, .038, .050), (.100 * x, .062, .330 + z, .027, .032), (.098 * x, .030, .372 + z, .0255, .0285)], fond=.02); s.tube("corps", [(.100 * x, .024, .365 + z, .0235, .0250), (.118 * x, .016, .270 + z, .0190, .0205), (.128 * x, .014, .205 + z, .0250, .0250)], fond=.01)
    s.tube("corps", [(.205, .090, -.250, .045, .070), (.232, .036, -.330, .026, .032), (.243, .022, -.240, .0200, .0225), (.252, .019, -.150, .0225, .0245), (.256, .015, -.098, .0270, .0270)], fond=.02); s.tube("corps", [(-.215, .024, -.120, .0215, .0230), (-.232, .019, -.030, .0225, .0245), (-.238, .015, .020, .0270, .0270)], fond=.02)
    tete_mouton(s, (0, .470, .475), 30); s.tube("queue1", [(0, .330, -.420, .034, .034), (0, .230, -.468, .034, .034), (0, .140, -.463, .026, .026)], fond=.03)
    L = [((.097 * x, .080, .315 + z), (.098 * x, .030, .372 + z), .036) for x, z in ((1, 0), (-1, .03))] + [((.098 * x, .028, .368 + z), (.130 * x, .012, .190 + z), .033) for x, z in ((1, 0), (-1, .03))] + [((.230, .038, -.335), (.258, .013, -.080), .036), ((-.214, .024, -.125), (-.240, .013, .040), .034)]
    s.zone("patte", lambda p: np.max([le_long(p, a, b, k) for a, b, k in L], 0)); s.zone("sabot", lambda p: np.max([k - np.linalg.norm(p - np.array(c), axis=1) for c, k in (((.258, .014, -.082), .044), ((-.240, .014, .036), .044), ((.130, .012, .190), .044), ((-.130, .012, .220), .044))], 0))
    ecrire("mouton_couche", s, ROBES_MOUTON, {"couche": {}, "tournee": {"cou1": (2, 24, 0), "cou2": (4, 26, 0), "tete": (3, 24, 0)}}, {}, long=1.1, large=.50, vue=.65, couchee=1, doux=.05)
