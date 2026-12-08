"""Le dessin du « Tour du bourg » (8/12, Pathetico monde, phase 1, étape 5) : les 500 m parfaits, une boucle de ~550 m.
On part de la rue Haute, la place du Marché à gauche ; la rue qui descend vers la rivière ; le quai et ses façades ; le pont de pierre ;
le chemin de halage sous les saules, sur l'autre rive ; le pont de bois ; la petite route qui remonte entre les champs jusqu'à la rue Haute.
    python riviere/outils/zones/velo_bourg.py   -> riviere/outils/zones/velo-bourg.json, puis : python riviere/outils/zone.py velo-bourg
Repère : x vers l'est, z vers le sud ; la rivière coule vers l'est le long de z = 0 ; la ville est au nord (z < 0), sur la pente."""
import json
from pathlib import Path

Y_EAU, Y_QUAI, Y_HAUT = 2.0, 3.9, 8.6
DEMI = 13           # la moitié de la largeur de la rivière
Z_QUAI = -24.5      # l'axe de la rue du quai : son trottoir finit à 6 m de l'eau (la promenade et ses platanes)
Z_HAUT = -95        # l'axe de la rue Haute
X_DESC, X_PONT, X_BOIS = -20, 60, -110   # la rue qui descend, le pont de pierre, le pont de bois
Z_HALAGE = 22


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


haute = voie("haute", "La rue Haute", [pt(-130, Z_HAUT, Y_HAUT), pt(40, Z_HAUT, Y_HAUT)], l=6.2, t=2.4, voitures=False)
desc = voie("descente", "La rue qui descend", [pt(X_DESC, Z_HAUT, Y_HAUT), pt(X_DESC, Z_QUAI, Y_QUAI)], l=5.4, t=2.4, voitures=False)
quai = voie("quai", "Le quai des Façades", [pt(-70, Z_QUAI, Y_QUAI), pt(X_DESC, Z_QUAI, Y_QUAI), pt(X_PONT, Z_QUAI, Y_QUAI), pt(150, Z_QUAI, Y_QUAI)], l=6.2, t=2.4, voitures=False)
pont = voie("pont", "Le pont de pierre", [pt(X_PONT, Z_QUAI, Y_QUAI), pt(X_PONT, 0, 4.85), pt(X_PONT, 48, 3.3)], l=5.4, t=0, voitures=False, arches=3)
halage = voie("halage", "Le chemin de halage", [pt(X_PONT, Z_HALAGE), pt(-25, Z_HALAGE, 3.6), pt(X_BOIS, Z_HALAGE)], sol="terre", l=2.6)
retour = voie("retour", "La route des champs", [pt(X_BOIS, 48, 3.4), pt(X_BOIS, 0, 4.1), pt(X_BOIS, -40, 5.6), pt(X_BOIS, Z_HAUT, Y_HAUT)], l=4.6, t=0, pont="bois", bout=1.9)

# ce qui borde les rues (g : à gauche dans le sens où la voie est dessinée)
haute["g"] = [{"a": 0, "b": 30, "style": "maisons"}, {"a": 30, "b": 106, "style": "rien"}, {"style": "boutiques"}]   # au nord : la place du Marché
haute["d"] = [{"a": 0, "b": 16, "style": "cloture"}, {"a": 24, "b": 100, "style": "maisons"}, {"style": "boutiques"}]
desc["g"] = [{"style": "maisons"}]
desc["d"] = [{"a": 6, "b": 38, "style": "boutiques"}, {"style": "maisons"}]
quai["g"] = [{"a": 0, "b": 42, "style": "galeries"}, {"a": 56, "b": 156, "style": "galeries"}, {"style": "maisons"}]   # (étape 6) le quai des façades à galeries
quai["d"] = "rien"
pont["g"] = pont["d"] = [{"style": "rien"}]
halage["g"] = [{"style": "rien"}]
halage["d"] = [{"a": 40, "b": 100, "style": "cloture"}, {"style": "rien"}]
retour["g"] = [{"a": 60, "b": 120, "style": "cloture"}, {"style": "rien"}]
retour["d"] = [{"a": 64, "b": 112, "style": "cloture"}, {"style": "rien"}]

eau = {"id": "riviere", "nom": "La rivière", "y": Y_EAU, "pts": [dict(pt(-230, 0), l=2 * DEMI), dict(pt(230, 0), l=2 * DEMI)],
       "g": [{"a": 230 - 72, "b": 230 + 156, "style": "quai", "prom": 6, "ea": 2.5, "pierre": .9, "garde": "fer", "arbres": "platane"}]}

place_pts = [(-96, Z_HAUT - 5.5), (-34, Z_HAUT - 5.5), (-34, Z_HAUT - 40), (-96, Z_HAUT - 40)]
places = [{"nom": "La place du Marché", "y": Y_HAUT, "pts": [pt(x, z, None, 1) for x, z in place_pts], "boutiques": [1, 2, 3]}]

nature = [
    # au loin, des bois tout autour, pour que le monde se ferme
    {"genre": "foret", "nom": "Le bois d'amont", "esp": "hetre", "pts": poly((-260, -40), (-190, -60), (-180, 110), (-260, 110))},
    {"genre": "foret", "nom": "Le bois d'aval", "esp": "chene", "pts": poly((180, 40), (260, 40), (260, 120), (180, 120))},
    # la rive sud : les prés et les saules du halage
    {"genre": "pre", "nom": "Les prés du halage", "pts": poly((-160, 32), (40, 32), (40, 120), (-160, 120))},
    {"genre": "verger", "nom": "Le verger", "esp": "pommier", "cote": 0, "pts": poly((74, 34), (170, 34), (170, 110), (74, 110))},
    # au nord-ouest : les champs que traverse la route du retour
    {"genre": "champ", "culture": "ble", "nom": "Les blés", "cote": 0, "pts": poly((-200, -20), (-118, -20), (-118, -120), (-200, -120))},
    {"genre": "champ", "culture": "tournesols", "nom": "Les tournesols", "cote": 0, "pts": poly((-102, -30), (-66, -30), (-66, -84), (-102, -84))},
    {"genre": "pre", "nom": "Le pré du bourg", "pts": poly((-200, -125), (-60, -150), (-60, -200), (-200, -200))},
]

objets = [
    {"o": "fontaine", "x": -65, "z": Z_HAUT - 22, "r": 2.2, "voir": True},
    # (9/12) la halle du marché et des étals sur la place : seulement avec ?archi= (l'architecture à l'essai, contenu/objets/monde-style.js)
    {"o": "halle_marche", "x": -65, "z": Z_HAUT - 32.5, "lacet": 0, "lx": 15, "lz": 8, "r": 5, "voir": True},
    {"o": "etal_place", "x": -84, "z": Z_HAUT - 13, "lacet": 3.1416, "r": 1.3, "voir": True},
    {"o": "etal_place", "x": -77, "z": Z_HAUT - 13, "lacet": 3.1416, "r": 1.3, "voir": True},
    {"o": "etal_place", "x": -53, "z": Z_HAUT - 13, "lacet": 3.1416, "r": 1.3, "voir": True},
    {"o": "panneau_ville", "x": X_BOIS + 4.2, "z": -52, "lacet": 3.1416, "texte": "LE BOURG", "r": .9, "voir": True},
    {"o": "banc", "x": -40, "z": -16.4, "lacet": 3.1416, "r": .8, "voir": True},
    {"o": "banc", "x": 110, "z": -16.4, "lacet": 3.1416, "r": .8, "voir": True},
    {"o": "table_bois", "x": -60, "z": 29, "lacet": 0, "r": 1.3, "voir": True},
    {"o": "meule", "x": -150, "z": -70, "lacet": .4, "r": 1.6, "voir": True},
]

etapes = [
    {"v": "haute", "cote": "v", "de": 0, "a": 1, "nom": "La rue Haute", "r": 6, "noms": {}},
    {"v": "descente", "cote": "v", "de": 0, "a": 1, "nom": "La rue qui descend", "r": 6},
    {"v": "quai", "cote": "v", "de": 0, "a": 1, "nom": "Le quai des Façades", "r": 9},
    {"v": "pont", "cote": "v", "de": 0, "a": 2, "nom": "Le pont de pierre", "r": 6},
    {"v": "halage", "cote": "m", "de": 0, "a": 2, "nom": "Le chemin de halage", "r": 6},
    {"v": "retour", "cote": "v", "decale": .95, "de": 0, "a": 3, "nom": "La route des champs", "r": 6},
]
d = {"id": "velo-bourg", "nom": "Le tour du bourg", "graine": 8, "sorte": "velo", "machines": ["velo"], "allure": 1, "elan": 40,
     "note": "(8/12, Pathetico monde, phase 1, étape 5) les 500 m parfaits : la place, la rue qui descend, le quai, le pont de pierre, le halage, les champs. python riviere/outils/zone.py velo-bourg en fait le niveau.",
     "depart": [0, .12], "etapes": etapes,
     "zone": {"velo": True, "rc": 6, "marge": 82, "voies": voies, "eaux": [eau], "places": places, "nature": nature, "objets": objets}}
f = Path(__file__).resolve().parent / "velo-bourg.json"
f.write_text(json.dumps(d, ensure_ascii=False, indent=1) + "\n", encoding="utf-8", newline="\n")
print("écrit", f)
