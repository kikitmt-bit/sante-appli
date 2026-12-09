"""« Le tour de l'Allier » (9/12, Pathetico monde) : le premier pays du cel shading, la campagne du Bourbonnais et de l'Auvergne.
Le tracé du « Tour du bourg » (velo_bourg.py : la rue Haute, la rue qui descend, le quai, le pont de pierre, le halage, le pont de bois, la route
des champs) et rien d'autre de lui : le pays dessine son propre paysage autour. Un petit bourg (une place à platanes, l'église romane au fond, le
monument aux morts, la fontaine, le café-tabac et la boulangerie, quelques maisons de briques à losanges et de pierre de lave), puis on en sort
vite : le lavoir au bord de l'eau, les prés et leurs Charolaises derrière une haie, la ferme et la grange, les chênes, la route bordée de peupliers
et de poteaux. D'après les images de ChatGPT (riviere/outils/planches/allier-chatgpt-*, hors dépôt). Recettes : contenu/objets/monde-allier.js.
    python riviere/outils/zones/velo_allier.py   -> riviere/outils/zones/velo-allier.json, puis : python riviere/outils/zone.py velo-allier
Repère : x vers l'est, z vers le sud ; la rivière coule vers l'est le long de z = 0 ; le bourg est au nord (z < 0), sur la pente."""
import json
import math
from pathlib import Path

Y_EAU, Y_QUAI, Y_HAUT = 2.0, 3.9, 8.6
DEMI = 13
Z_QUAI, Z_HAUT = -24.5, -95
X_DESC, X_PONT, X_BOIS = -20, 60, -110
Z_HALAGE = 22
N, S, E, O = 0.0, math.pi, math.pi / 2, -math.pi / 2   # où regarde la façade : N = vers +z (le sud)… (lacet 0 : la façade regarde +z)


def pt(x, z, y=None, r=None):
    o = {"x": x, "z": z}
    if r:
        o["r"] = r
    if y is not None:
        o["y"] = y
    return o


def poly(*L, r=6):
    return [pt(x, z, None, r) for x, z in L]


voies = []
def voie(id, nom, pts, **k):
    voies.append(dict({"id": id, "nom": nom}, **k, pts=pts))
    return voies[-1]


# le tracé, tel quel (velo_bourg.py)
haute = voie("haute", "La Grand'Rue", [pt(-130, Z_HAUT, Y_HAUT), pt(40, Z_HAUT, Y_HAUT)], l=6.2, t=2.4, voitures=False)
desc = voie("descente", "La rue du Lavoir", [pt(X_DESC, Z_HAUT, Y_HAUT), pt(X_DESC, Z_QUAI, Y_QUAI)], l=5.4, t=2.4, voitures=False)
quai = voie("quai", "Le quai de l'Allier", [pt(-70, Z_QUAI, Y_QUAI), pt(X_DESC, Z_QUAI, Y_QUAI), pt(X_PONT, Z_QUAI, Y_QUAI), pt(150, Z_QUAI, Y_QUAI)], l=6.2, t=2.4, voitures=False)
pont = voie("pont", "Le pont de pierre", [pt(X_PONT, Z_QUAI, Y_QUAI), pt(X_PONT, 0, 4.85), pt(X_PONT, 48, 3.3)], l=5.4, t=0, voitures=False, arches=3)
halage = voie("halage", "Le chemin des prés", [pt(X_PONT, Z_HALAGE), pt(-25, Z_HALAGE, 3.6), pt(X_BOIS, Z_HALAGE)], sol="terre", l=2.6)
retour = voie("retour", "La route des peupliers", [pt(X_BOIS, 48, 3.4), pt(X_BOIS, 0, 4.1), pt(X_BOIS, -40, 5.6), pt(X_BOIS, Z_HAUT, Y_HAUT)], l=4.6, t=0, pont="bois", bout=1.9)
for v in voies:   # rien n'est posé tout seul le long des rues : tout le pays est dans « objets »
    v["g"] = v["d"] = [{"style": "rien"}]

# la rivière : au pied du bourg, un quai de pierre et sa promenade de platanes (ceux du pays)
eau = {"id": "riviere", "nom": "L'Allier", "y": Y_EAU, "pts": [dict(pt(-230, 0), l=2 * DEMI), dict(pt(230, 0), l=2 * DEMI)],
       "g": [{"a": 230 - 72, "b": 230 + 156, "style": "quai", "prom": 6, "ea": 2.5, "pierre": .9, "garde": "fer", "arbres": "allier_platane"}]}

# la place : au nord de la Grand'Rue
place_pts = [(-96, Z_HAUT - 5.5), (-34, Z_HAUT - 5.5), (-34, Z_HAUT - 31), (-96, Z_HAUT - 31)]
places = [{"nom": "La place de l'Église", "y": Y_HAUT, "pts": [pt(x, z, None, 1) for x, z in place_pts]}]

nature = [
    {"genre": "foret", "nom": "Le bois d'amont", "esp": "chene", "pts": poly((-260, -40), (-190, -60), (-180, 110), (-260, 110))},
    {"genre": "foret", "nom": "Le bois d'aval", "esp": "chene", "pts": poly((180, 40), (260, 40), (260, 120), (180, 120))},
    {"genre": "pre", "nom": "Les prés de l'Allier", "pts": poly((-160, 32), (170, 32), (170, 120), (-160, 120))},
    {"genre": "champ", "culture": "ble", "nom": "Les blés", "cote": 0, "pts": poly((-200, -20), (-118, -20), (-118, -120), (-200, -120))},
    {"genre": "pre", "nom": "Le pré du bourg", "pts": poly((-102, -30), (-66, -30), (-66, -84), (-102, -84))},
    {"genre": "pre", "nom": "Le pré du haut", "pts": poly((-200, -125), (-60, -150), (-60, -200), (-200, -200))},
]

objets = []
def o(nom, x, z, lacet=0.0, r=1.0, **k):
    objets.append(dict({"o": nom, "x": round(x, 2), "z": round(z, 2), "lacet": round(lacet, 4), "r": r, "voir": True}, **k))


def bati(nom, x, z, lacet, l, p):   # un bâtiment : sa boîte (l le long de la rue, p en profondeur), pour les contrôles du jeu
    o(nom, x, z, lacet, max(l, p) / 2, l=l, p=p, dur=True, vu=p / 2 + 9)


# ---- LE BOURG ----
# la Grand'Rue, côté nord (façades vers le sud) : une maison de briques avant la place, puis, passé la place, la pierre de lave
FN = Z_HAUT - 5.8 - 3.2
bati("allier_maison_brique", -117, FN, N, 7.4, 6.4)
bati("allier_maison_volvic", -10, FN, N, 7.6, 6.4)
bati("allier_maison_brique", 8, FN, N, 7.4, 6.4)
# la Grand'Rue, côté sud (façades vers le nord) : pas trop serrées, des jardins entre
FS = Z_HAUT + 5.8 + 3.2
bati("allier_maison_volvic", -92, FS, S, 7.6, 6.4)
bati("allier_maison_brique", -66, FS, S, 7.4, 6.4)
bati("allier_maison_volvic", -40, FS, S, 7.6, 6.4)
bati("allier_maison_brique", 4, FS, S, 7.4, 6.4)
# la place de l'Église : l'église au fond, le café-tabac à l'ouest, la boulangerie à l'est, le monument et la fontaine, quatre platanes
# l'église : sa recette part du seuil (le reste derrière, dans le pré) ; sa boîte pour les contrôles = le parvis et la façade
o("allier_eglise", -65, Z_HAUT - 32.2, N, 4, l=8, p=1.6, dur=True, vu=18)
bati("allier_tabac", -99.4, Z_HAUT - 19, E, 7.6, 6.4)
bati("allier_boulangerie", -30.6, Z_HAUT - 19, O, 7.2, 6.4)
o("allier_monument", -65, Z_HAUT - 13, N, 1.6)
o("allier_fontaine", -80, Z_HAUT - 19, N, 1.6)
o("banc", -50, Z_HAUT - 19, O, .8)
for x, z in ((-89, -103.5), (-41, -103.5), (-89, -121), (-41, -121)):
    o("allier_platane", x, z, 0, 3.6)
# la rue du Lavoir, qui descend : deux maisons d'un côté, une de l'autre, une haie de jardin
bati("allier_maison_brique", X_DESC - 5.1 - 3.2, -70, E, 7.4, 6.4)
bati("allier_maison_volvic", X_DESC - 5.1 - 3.2, -48, E, 7.6, 6.4)
bati("allier_maison_volvic", X_DESC + 5.1 + 3.2, -62, O, 7.6, 6.4)
o("allier_haie", X_DESC + 6.6, -42, O, 3, l=8, p=1.8)
# le quai, côté bourg (façades vers la rivière) : quelques maisons, des trous de jardins
FQ = Z_QUAI - 5.8 - 3.2
bati("allier_maison_volvic", -55, FQ, N, 7.6, 6.4)
bati("allier_maison_brique", -37, FQ, N, 7.4, 6.4)
bati("allier_maison_brique", 4, FQ, N, 7.4, 6.4)
bati("allier_maison_volvic", 26, FQ, N, 7.6, 6.4)
bati("allier_maison_brique", 88, FQ, N, 7.4, 6.4)
bati("allier_maison_volvic", 112, FQ, N, 7.6, 6.4)
# l'entrée et la sortie du bourg : le panneau, les poteaux
o("panneau_ville", X_BOIS + 4.2, -52, N, .9, texte="LES VERNES")   # tourné vers qui arrive des champs

# ---- LA CAMPAGNE ----
# le lavoir, sur la rive des prés, tourné vers l'eau
bati("allier_lavoir", -60, 16.6, S, 7, 4.6)
# une haie de bocage le long du chemin des prés, avec des trous (on voit les vaches), puis les prés
for x0, x1 in ((-102, -78), (-50, -20), (8, 40)):
    o("allier_haie", (x0 + x1) / 2, Z_HALAGE + 4.2, N, (x1 - x0) / 2, l=x1 - x0, p=1.8)
for x, z, a, br in ((-88, 40, .6, True), (-72, 47, 2.4, False), (-60, 37, -.4, True), (-31, 44, 1.2, True), (-8, 38, 3.4, False), (18, 46, .2, True), (30, 37, 2, False)):
    o("allier_vache", x, z, a, 1.4, broute=br)
for x, z in ((-95, 66), (-12, 30.5), (44, 58), (-118, 58)):
    o("allier_chene", x, z, 0, 4.5)
# la ferme et sa grange, au fond des prés, tournées vers le chemin ; des bottes de foin
bati("allier_ferme", -40, 76, S, 15, 7.2)
bati("allier_grange", -12, 74, O, 9, 7.2)
o("meule", -4, 62, .4, 1.6)
# la route des peupliers (le retour) : une rangée de peupliers à l'ouest, des poteaux à l'est, une croix de chemin au carrefour
for z in range(36, -86, -12):
    if -20 < z < 20:
        continue   # (le pont de bois)
    o("allier_peuplier", X_BOIS - 5.5, z, 0, 1.6)
for z in range(30, -86, -26):
    if -20 < z < 20:
        continue
    o("allier_poteau", X_BOIS + 4.5, z, 0, .4)
o("allier_croix", X_BOIS + 5, -80, O, .9)
# sur l'autre rive, au bout du pont de pierre : un chêne et une haie
o("allier_chene", 76, 36, 0, 4.5)
o("allier_haie", 74, 52, E, 3, l=10, p=1.8)

etapes = [
    {"v": "haute", "cote": "v", "de": 0, "a": 1, "nom": "La Grand'Rue", "r": 6, "noms": {}},
    {"v": "descente", "cote": "v", "de": 0, "a": 1, "nom": "La rue du Lavoir", "r": 6},
    {"v": "quai", "cote": "v", "de": 0, "a": 1, "nom": "Le quai de l'Allier", "r": 9},
    {"v": "pont", "cote": "v", "de": 0, "a": 2, "nom": "Le pont de pierre", "r": 6},
    {"v": "halage", "cote": "m", "de": 0, "a": 2, "nom": "Le chemin des prés", "r": 6},
    {"v": "retour", "cote": "v", "decale": .95, "de": 0, "a": 3, "nom": "La route des peupliers", "r": 6},
]
d = {"id": "velo-allier", "nom": "Le tour de l'Allier", "graine": 8, "sorte": "velo", "biome": "allier", "machines": ["velo"], "allure": 1, "elan": 40,
     "note": "(9/12, Pathetico monde) le premier pays du cel shading, l'Allier, sur le tracé du Tour du bourg. python riviere/outils/zone.py velo-allier en fait le niveau.",
     "depart": [0, .12], "etapes": etapes,
     "zone": {"velo": True, "rc": 6, "marge": 82, "voies": voies, "eaux": [eau], "places": places, "nature": nature, "objets": objets}}
f = Path(__file__).resolve().parent / "velo-allier.json"
f.write_text(json.dumps(d, ensure_ascii=False, indent=1) + "\n", encoding="utf-8", newline="\n")
print("écrit", f, len(objets), "objets")
