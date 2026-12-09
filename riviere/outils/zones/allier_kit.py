"""Le banc du kit de l'Allier (9/12, Pathetico monde) : une boucle de route plate au milieu des prés, les bâtiments et les arbres du pays
de l'Allier (contenu/objets/monde-allier.js) posés le long, chacun bien à part, pour les photographier un par un et les comparer aux planches de
ChatGPT. Caché du menu.
    python riviere/outils/zones/allier_kit.py   -> riviere/outils/zones/allier-kit.json, puis : python riviere/outils/zone.py allier-kit"""
import json
import math
from pathlib import Path

Y = 3.0
X0, X1, ZN, ZS = -150, 150, -35, 35


def pt(x, z, y=Y, r=None):
    o = {"x": x, "z": z, "y": y}
    if r:
        o["r"] = r
    return o


voies = []
def voie(id, nom, pts, **k):
    voies.append(dict({"id": id, "nom": nom}, **k, pts=pts))
    return voies[-1]


sud = voie("sud", "La route du sud", [pt(X0, ZS), pt(X1, ZS)], l=5.2, t=0)
est = voie("est", "La route de l'est", [pt(X1, ZS), pt(X1, ZN)], l=5.2, t=0)
nord = voie("nord", "La route du nord", [pt(X1, ZN), pt(X0, ZN)], l=5.2, t=0)
ouest = voie("ouest", "La route de l'ouest", [pt(X0, ZN), pt(X0, ZS)], l=5.2, t=0)
for v in voies:
    v["g"] = v["d"] = [{"style": "rien"}]

# le kit : au sud de la route du sud et au nord de la route du nord, la façade vers la route ; les arbres à l'intérieur de la boucle
KIT_SUD = ["allier_maison_brique", "allier_maison_volvic", "allier_ferme", "allier_grange", "allier_eglise"]
KIT_NORD = ["allier_tabac", "allier_boulangerie", "allier_lavoir"]
ARBRES = ["allier_platane", "allier_chene", "allier_peuplier", "allier_platane"]
objets = []
for i, o in enumerate(KIT_SUD):
    objets.append({"o": o, "x": -110 + i * 55, "z": ZS + 14, "lacet": math.pi, "r": 6, "voir": True, "vu": 20})
for i, o in enumerate(KIT_NORD):
    objets.append({"o": o, "x": -80 + i * 60, "z": ZN - 13, "lacet": 0, "r": 6, "voir": True, "vu": 20})
for i, o in enumerate(ARBRES):
    objets.append({"o": o, "x": -90 + i * 60, "z": 0, "lacet": 0, "r": 4, "voir": True, "vu": 20})

# des platanes le long des routes de l'est et de l'ouest, et entre les bâtiments du nord : jamais plus de 45 m sans rien (le contrôle du jeu)
for z in range(-20, 25, 40):
    for x, sg in ((X0, -1), (X1, 1)):
        objets.append({"o": "allier_platane", "x": x + sg * 9, "z": z, "lacet": 0, "r": 4, "voir": True, "vu": 20})
for x in (-130, 120, 140):
    objets.append({"o": "allier_chene", "x": x, "z": ZN - 12, "lacet": 0, "r": 4, "voir": True, "vu": 20})
for x in (-140, 135):
    objets.append({"o": "allier_peuplier", "x": x, "z": ZS + 10, "lacet": 0, "r": 2, "voir": True, "vu": 20})

# quelques arbres dans les prés, au loin (le contrôle du jeu veut plus de cent objets posés)
for i in range(18):
    x, z = -200 + (i % 9) * 50, (-90 if i < 9 else 90) + (i % 3) * 6
    objets.append({"o": ("allier_chene", "allier_peuplier", "allier_platane")[i % 3], "x": x, "z": z, "lacet": 0, "r": 4})

nature = [{"genre": "pre", "nom": "Les prés", "pts": [pt(x, z, None, 6) for x, z in ((-260, -140), (260, -140), (260, 140), (-260, 140))]}]
for q in nature:
    for p in q["pts"]:
        p.pop("y", None)

etapes = [{"v": v["id"], "cote": "v", "de": 0, "a": 1, "nom": v["nom"], "r": 6} for v in voies]
d = {"id": "allier-kit", "nom": "Le banc du kit de l'Allier", "graine": 9, "sorte": "velo", "machines": ["velo"], "allure": 1, "elan": 40, "cache": True,
     "note": "(9/12, Pathetico monde) le banc du kit de l'Allier : python riviere/outils/zone.py allier-kit en fait le niveau.",
     "depart": [0, .1], "etapes": etapes,
     "zone": {"velo": True, "rc": 8, "marge": 90, "voies": voies, "eaux": [], "places": [], "nature": nature, "objets": objets}}
f = Path(__file__).resolve().parent / "allier-kit.json"
f.write_text(json.dumps(d, ensure_ascii=False, indent=1) + "\n", encoding="utf-8", newline="\n")
print("écrit", f)
