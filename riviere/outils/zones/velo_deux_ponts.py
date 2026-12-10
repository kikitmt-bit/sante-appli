"""« La boucle des deux ponts » (9/12, Pathetico monde, le premier pays : l'Allier). D'après le plan de conception de Kiki (un bourg fictif du
Bourbonnais vu du ciel, fait avec Claude), resserré à ~1,2 km : le réseau de routes est dessiné d'abord, en entier (même celles qu'on ne prend
pas : l'école, les jardins, la départementale qui file vers l'est, le hameau, la piste de rive, la ruelle), puis la boucle conseillée s'y
inscrit. On ne roule que sur elle (pas de choix de chemin : plus tard peut-être).
    1 la place  ->  2 le pont du bourg  ->  3 la fourche en Y de la ferme  ->  4 le chemin entre les haies  ->  5 le halage  ->  6 le petit pont,
    puis la remontée par le bocage jusqu'à la place.
    python riviere/outils/zones/velo_deux_ponts.py   -> velo-deux-ponts.json, puis : python riviere/outils/zone.py velo-deux-ponts
Repère : x vers l'est, z vers le sud ; la rivière coule du nord au sud ; le bourg est sur le coteau ouest (y ~ 11), la ferme et le halage à l'est.
Recettes : contenu/objets/monde-allier.js. Première passe : les volumes ; les parcelles (allées, cours, portails) et les maisons variées ensuite."""
import json
import math
from pathlib import Path

Y_EAU = 2.6   # (9/12, le monde nu, étape 5 : 2,0 avant) le halage à ~85 cm au-dessus de l'eau : une berge en pente douce, qu'on voit depuis le vélo


def pt(x, z, y=None, r=None, **k):
    o = {"x": x, "z": z}
    if r:
        o["r"] = r
    if y is not None:
        o["y"] = y
    o.update(k)
    return o


def poly(*L, r=6):
    return [pt(x, z, None, r) for x, z in L]


voies = []
def voie(id, nom, pts, **k):
    v = dict({"id": id, "nom": nom}, **k, pts=pts)
    v["g"] = v["d"] = [{"style": "rien"}]   # rien n'est posé tout seul le long des routes : tout est dans « objets »
    voies.append(v)
    return v


# ---------------- LE RÉSEAU ----------------
# la rue du Bourg : du bourg voisin (ouest), le long de la place, puis elle descend au pont
bourg = voie("bourg", "La rue du Bourg", [pt(-270, -52, 11.4), pt(-175, -72, 11.2, 30), pt(-118, -80, 11, 30), pt(-80, -102, 9.0, 30),
                                          pt(-56, -124, 6.5, 22), pt(-35, -128, 5.0)], l=6.2, t=2.4, voitures=False)
pont1 = voie("pont1", "Le pont du bourg", [pt(-35, -128, 5.0), pt(-5, -128, 5.7), pt(25, -128, 5.0)], l=5.6, t=0, voitures=False, arches=3, genre="principale")
# la départementale : au pied du coteau, elle file vers l'est (un autre village) ; la petite route de la ferme part en Y à droite
dept = voie("dept", "La départementale", [pt(25, -128, 5.0), pt(70, -134, 5.2, 40), pt(130, -121, 5.6, 40), pt(180, -101, 6, 30),
                                          pt(262, -92, 6.6, 50), pt(330, -112, 7.4, 30), pt(380, -160, 8.2)], l=6, t=0, voitures=False, genre="principale")
ferme = voie("ferme", "La route de la ferme", [pt(180, -101, 6), pt(205, -66, 6.3, 20), pt(216, -16, 6.4, 8), pt(226, 24, 6.5)], l=4.2, t=0, voitures=False, genre="petite")
# le chemin entre les haies : il quitte la petite route juste avant la cour et descend à la rivière
chemin = voie("chemin", "Le chemin des haies", [pt(216, -16, 6.4), pt(165, 14, 5.6, 25), pt(106, 48, 4.6, 25), pt(64, 80, 3.9, 14), pt(46, 100, 3.5)], sol="terre", l=3.0, lt=2.4, traces=1.6)
# le halage, sur la rive est : en amont le lavoir (on n'y va pas), en aval le petit pont, et la piste de rive qui continue tout droit
halage = voie("halage", "Le halage", [pt(48, -12, 3.4), pt(47, 46, 3.4, 30), pt(46, 100, 3.5, 30), pt(33, 160, 3.4, 30), pt(42, 232, 3.5, 20),
                                      pt(54, 300, 3.5, 30), pt(70, 360, 3.6)], sol="terre", l=3.0, lt=2.4, traces=1.6)
# le retour : le petit pont de bois, puis la remontée par le bocage jusqu'à la place
bocage = voie("bocage", "La route du bocage", [pt(42, 232, 3.5), pt(17, 232, 4.3), pt(-12, 232, 3.9, 20), pt(-60, 212, 5, 40), pt(-110, 172, 6.5, 50),
                                               pt(-148, 112, 8, 50), pt(-168, 45, 9.5, 50), pt(-165, -15, 10.5, 40), pt(-150, -74, 11.2)],
              l=4.6, t=0, voitures=False, pont="bois", genre="petite")
# ce qu'on voit sans le prendre
voie("ruelle", "La ruelle", [pt(-225, -62, 11.3), pt(-218, -22, 10.9, 8), pt(-165, -15, 10.5)], l=3.4, t=0, voitures=False, genre="petite")
voie("ecole", "Le chemin de l'école", [pt(-236, -59, 11.3), pt(-244, -150, 12.4, 25), pt(-240, -215, 13)], l=4.4, t=0, voitures=False, genre="petite")
voie("jardins", "Le chemin des jardins", [pt(-80, -102, 9.0), pt(-74, -165, 9, 20), pt(-60, -215, 8.6)], l=3.2, t=0, voitures=False, genre="petite")   # (10/12, Kiki) goudronné : un chemin de terre ne part pas d'une rue à trottoirs
voie("hameau", "La route du hameau", [pt(-110, 172, 6.5), pt(-170, 228, 7.4, 30), pt(-250, 250, 8.2)], l=4.2, t=0, voitures=False, genre="petite")

# la rivière : un seul niveau d'eau pour les deux ponts et le lavoir
eau = {"id": "riviere", "nom": "La Sioule", "y": Y_EAU,
       "pts": [dict(pt(x, z), l=20) for x, z in ((-15, -330), (5, -200), (-5, -128), (10, -60), (24, 0), (25, 80), (12, 150), (20, 232), (40, 320), (60, 420))]}

# la place, au nord de la rue du Bourg
place_pts = [(-196, -80), (-122, -86), (-124, -134), (-192, -132)]
places = [{"nom": "La place de l'Église", "y": 11.3, "pts": [pt(x, z, None, 1) for x, z in place_pts]}]

nature = [
    # (9/12) les parcelles autour de la fourche de la ferme (la scène pilote)
    {"genre": "pre", "nom": "Le pré du carrefour", "pts": poly((118, -110), (176, -90), (197, -60), (203, -28), (160, -8), (110, -42))},
    {"genre": "pre", "nom": "La pâture de la croix", "pts": poly((140, -130), (200, -110), (252, -104), (252, -150), (140, -150))},
    {"genre": "pre", "nom": "Le pré de la ferme", "pts": poly((214, -82), (252, -96), (300, -90), (300, -62), (240, -62), (224, -32))},
    {"genre": "foret", "nom": "Le bois du coteau", "esp": "chene", "pts": poly((-330, -200), (-250, -250), (-200, -300), (-330, -320))},
    {"genre": "foret", "nom": "Le bois de la Sioule", "esp": "chene", "pts": poly((80, 300), (200, 280), (220, 420), (90, 420))},
    {"genre": "foret", "nom": "Le bois de l'est", "esp": "chene", "pts": poly((330, -60), (420, -80), (420, 60), (330, 60))},
    {"genre": "champ", "culture": "ble", "nom": "Les blés", "cote": 0, "pts": poly((120, -200), (300, -200), (300, -130), (120, -150))},
    {"genre": "champ", "culture": "ble", "nom": "Les blés de la ferme", "cote": 0, "pts": poly((240, -60), (320, -60), (320, 20), (250, 20))},
    {"genre": "pre", "nom": "Le pré des charolaises", "pts": poly((70, 56), (150, 20), (200, 60), (150, 130), (70, 120))},
    {"genre": "pre", "nom": "Les prés du bocage", "pts": poly((-280, 40), (-180, 40), (-120, 200), (-280, 260))},
    {"genre": "pre", "nom": "La rive du bourg", "pts": poly((-150, -40), (-30, -60), (0, 200), (-90, 160))},
    {"genre": "verger", "esp": "pommier", "nom": "Le verger", "cote": 0, "pts": poly((-60, -150), (-20, -170), (-30, -230), (-70, -220))},
]


# ---------------- LES OBJETS ----------------
objets = []
def o(nom, x, z, lacet=0.0, r=1.0, **k):
    objets.append(dict({"o": nom, "x": round(x, 2), "z": round(z, 2), "lacet": round(lacet, 4), "r": r, "voir": True}, **k))


def long_de(P):
    return sum(math.hypot(P[i + 1]["x"] - P[i]["x"], P[i + 1]["z"] - P[i]["z"]) for i in range(len(P) - 1))


def sur(v, s):   # le point à s mètres le long d'une voie : (x, z, ux, uz)
    P = v["pts"]
    for i in range(len(P) - 1):
        a, b = P[i], P[i + 1]
        d = math.hypot(b["x"] - a["x"], b["z"] - a["z"])
        if s <= d or i == len(P) - 2:
            t = max(0, min(1, s / d))
            return a["x"] + (b["x"] - a["x"]) * t, a["z"] + (b["z"] - a["z"]) * t, (b["x"] - a["x"]) / d, (b["z"] - a["z"]) / d
        s -= d


def cote(v, s, e):   # à e mètres à droite (e > 0) ou à gauche de la voie, au point s : (x, z, lacet de la façade tournée vers la voie)
    x, z, ux, uz = sur(v, s)
    nx, nz = -uz, ux   # la droite, dans le sens de la voie (z vers le sud)
    X, Z = x + nx * e, z + nz * e
    fx, fz = (x - X), (z - Z)
    return X, Z, math.atan2(fx, fz)


def le_long(v, s, e):   # le lacet d'un objet couché le long de la voie (son x local suit la voie)
    x, z, ux, uz = sur(v, s)
    nx, nz = -uz, ux
    return x + nx * e, z + nz * e, math.atan2(-uz, ux)


def coudes(v):   # où la voie tourne : la distance de chacun de ses points intérieurs
    P, r, s = v["pts"], [], 0
    for i in range(1, len(P) - 1):
        s += math.hypot(P[i]["x"] - P[i - 1]["x"], P[i]["z"] - P[i - 1]["z"])
        r.append(s)
    return r


def pres_coude(v, s, d):   # une haie droite ne se pose pas dans un virage : elle couperait la route
    return any(abs(s - c) < d for c in coudes(v))


def bati(nom, x, z, lacet, l, p, **k):
    o(nom, x, z, lacet, max(l, p) / 2, l=l, p=p, dur=True, vu=p / 2 + 10, **k)


RUE = 6.2 / 2 + 2.4   # l'axe de la rue du Bourg jusqu'au bord du trottoir
# 1. LE BOURG : les façades alignées sur le trottoir, mitoyennes par endroits
for s, e, nom, l in ((8, -1, "allier_maison_volvic", 7.6), (16, -1, "allier_maison_brique", 7.4),   # côté nord, avant la place (ouest)
                     (30, 1, "allier_maison_brique", 7.4), (38, 1, "allier_maison_volvic", 7.6), (62, 1, "allier_maison_volvic", 7.6),   # côté sud
                     (70, 1, "allier_maison_brique", 7.4), (86, 1, "allier_maison_volvic", 7.6), (94, 1, "allier_maison_brique", 7.4),
                     (140, 1, "allier_maison_volvic", 7.6), (170, -1, "allier_maison_volvic", 7.6)):
    x, z, L = cote(bourg, s, e * (RUE + 3.4))
    bati(nom, x, z, L, l, 6.4)
# la place : l'église au fond, le café-tabac et la boulangerie sur ses côtés, le monument, la fontaine, les platanes, un banc
o("allier_eglise", -158, -135, 0.0, 4, l=8, p=1.6, dur=True, vu=20)
bati("allier_tabac", -200.4, -108, math.pi / 2, 7.6, 6.4)
bati("allier_boulangerie", -118.6, -110, -math.pi / 2, 7.2, 6.4)
o("allier_monument", -158, -100, 0, 1.6)
o("allier_fontaine", -176, -118, 0, 1.6)
o("banc", -140, -119, -math.pi / 2, .8)
for x, z in ((-186, -92), (-132, -95), (-186, -124), (-132, -124)):
    o("allier_platane", x, z, 0, 3.6)
# le long de la descente vers le pont : quelques maisons, puis les jardins
for s, e, nom in ((176, -1, "allier_maison_brique"),):
    x, z, L = cote(bourg, s, e * (RUE + 3.4))
    bati(nom, x, z, L, 7.4, 6.4)
# l'école, au bout de son chemin
bati("allier_maison_volvic", -262, -222, 1.2, 7.6, 6.4)

# 2. LE PONT DU BOURG : rien à poser (le moteur fait le pont et ses arches)
# 3. LA DÉPARTEMENTALE ET LA FOURCHE : le toit de la ferme qu'on voit d'avance ; des poteaux ; la croix au carrefour
for s in range(20, int(long_de(dept["pts"])) - 10, 32):
    x, z, L = le_long(dept, s, -5.2)
    o("allier_poteau", x, z, 0, .4)
x, z, L = cote(dept, 158, 6.2)
o("allier_croix", x, z, L, .9)
# (9/12) LA SCÈNE PILOTE : la fourche de la ferme (?sols=1 : l'accotement variable, les parcelles en aplats, le gravier devant le portail ;
# ?vege=1 : le chêne asymétrique, la haie basse, plus d'arbres à étages). Les parcelles et les objets sont là dans les deux cas.
x, z, L = cote(dept, 128, 8.2)
o("allier_portail", x, z, L, 2.6, l=3.6, p=1.2, vu=14)
for s0, s1 in ((70, 122), (134, 150)):
    s = s0
    while s + 4 < s1:
        if pres_coude(dept, s + 4, 9):
            s += 8.6
            continue
        x, z, L = le_long(dept, s + 4, 6.6)
        o("allier_haie", x, z, L, 3, l=7.6, p=1.6, vu=6 if s % 30 else 14)
        s += 8.6
x, z, L = cote(dept, 142, 17)
o("allier_chene", x, z, 0, 1.5)
x, z, L = cote(dept, 108, -15)
o("allier_chene", x, z, 0, 1.5)
# 4. LA FERME : la ferme et la grange autour de la cour, portes vers la cour ; des bottes de foin
bati("allier_ferme", 248, 30, -math.pi / 2, 15, 7.2)
bati("allier_grange", 222, 48, math.pi, 9, 7.2)
o("meule", 262, 6, .4, 1.6)
# le chemin entre les haies : une haie de chaque côté, interrompue au portail du pré
L_CH = long_de(chemin["pts"])
for e in (-3.2, 3.2):
    s = 6
    while s < L_CH - 18:   # (pas sur le halage, au bout)
        if (e > 0 and 70 < s < 82) or pres_coude(chemin, s + 4, 9):   # le portail du pré, à droite (au sud) ; les virages
            s += 9 if e < 0 or not 70 < s < 82 else 12
            continue
        x, z, L = le_long(chemin, s + 4, e)
        o("allier_haie", x, z, L, 3, l=7.6, p=1.8, vu=6 if s % 40 else 14)
        s += 9
for x, z, a, br in ((120, 70, .6, True), (132, 82, 2.4, False), (110, 95, -.4, True), (145, 60, 1.2, True), (95, 80, 3.4, False), (160, 75, .2, True)):
    o("allier_vache", x, z, a, 1.4, broute=br)
for x, z in ((96, 104), (182, 52), (138, 118)):
    o("allier_chene", x, z, 0, 1.5)
# 5. LE HALAGE : le lavoir en amont, des peupliers et des saules par intermittence (l'eau se voit entre eux)
o("allier_lavoir", 36, -4, -math.pi / 2, 4, l=7, p=4.6, dur=True, vu=14)
for s in (20, 34, 75, 90, 140, 152, 200, 214):
    x, z, L = le_long(halage, s, 5.5)
    o("allier_peuplier", x, z, 0, 1.6)
# 6. LE PETIT PONT, PUIS LE BOCAGE : des haies le long de la route par morceaux, des chênes dans les haies, le clocher qui revient
L_BO = long_de(bocage["pts"])
for e in (-4.6, 4.6):
    s = 70 if e < 0 else 90
    while s < L_BO - 80:
        if abs(s + 6 - 172) < 16 or pres_coude(bocage, s + 5, 10):   # le carrefour du hameau ; les virages
            s += 13
            continue
        x, z, L = le_long(bocage, s + 5, e)
        o("allier_haie", x, z, L, 3, l=9, p=1.8, vu=6 if s % 50 else 14)
        s += 11 if (s // 60) % 3 else 40   # des trous dans la haie : les prés respirent
for s, e in ((80, -8), (150, 8), (210, -8), (290, 8), (340, -8)):
    x, z, L = le_long(bocage, s, e)
    o("allier_chene", x, z, 0, 1.5)
# le panneau du bourg, tourné vers qui arrive, à droite de la route, avant les haies
x, z, ux, uz = sur(bocage, 62)
o("panneau_ville", x - uz * 4.2, z + ux * 4.2, math.atan2(-ux, -uz), .9, texte="SAINT-AMANT")
# le hameau, au bout de sa route
bati("allier_ferme", -246, 262, math.pi * .9, 15, 7.2)

etapes = [
    {"v": "bourg", "cote": "v", "de": 1, "a": 5, "nom": "La place de l'Église", "r": 6, "noms": {3: "La rue du Bourg"}},
    {"v": "pont1", "cote": "v", "de": 0, "a": 2, "nom": "Le pont du bourg", "r": 6},
    {"v": "dept", "cote": "v", "de": 0, "a": 3, "nom": "La départementale", "r": 6},
    {"v": "ferme", "cote": "v", "de": 0, "a": 2, "nom": "La route de la ferme", "r": 8},
    {"v": "chemin", "cote": "m", "decale": .8, "de": 0, "a": 4, "nom": "Le chemin des haies", "r": 6},
    {"v": "halage", "cote": "m", "decale": .72, "de": 2, "a": 4, "nom": "Le halage", "r": 8},
    {"v": "bocage", "cote": "v", "decale": .95, "de": 0, "a": 8, "nom": "Le petit pont", "r": 6, "noms": {3: "La route du bocage"}},
]
d = {"id": "velo-deux-ponts", "nom": "La boucle des deux ponts", "graine": 12, "sorte": "velo", "biome": "allier", "machines": ["velo"], "allure": 1, "elan": 40,
     "note": "(9/12, Pathetico monde) d'après le plan de conception de Kiki, resserré à ~1,2 km. python riviere/outils/zone.py velo-deux-ponts en fait le niveau.",
     "depart": [0, .3], "etapes": etapes,
     "zone": {"velo": True, "rc": 6, "marge": 82, "voies": voies, "eaux": [eau], "places": places, "nature": nature, "objets": objets,
              "relief": {"sauf": [[-165, -95, 95]]},
              "exceptions": ["route_depuis_chemin"]}}   # (10/12, Kiki) la route du bocage part du bout du halage : « aucun sens », mais on garde ce circuit tel quel ; la règle vaut pour tous les nouveaux   # (9/12, le monde nu, étape 4) fossés, talus, prés en pente, ondulations ; pas dans le bourg (zone.js)
f = Path(__file__).resolve().parent / "velo-deux-ponts.json"
f.write_text(json.dumps(d, ensure_ascii=False, indent=1) + "\n", encoding="utf-8", newline="\n")
print("écrit", f, len(objets), "objets")
