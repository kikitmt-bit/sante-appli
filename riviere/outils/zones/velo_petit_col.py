"""« Le petit col » (10/12, Pathetico monde, Kiki : « un petit col, une petite côte, un virage en épingle, une petite côte, un virage en épingle :
est-ce qu'on se rend compte de la hauteur ? »). Un circuit d'essai, sans décor : la verticalité du monde aux règles du cycliste (?monde=bd).
    1 la vallée  ->  2 le premier lacet (vers l'est)  ->  l'épingle de l'est  ->  3 le deuxième lacet (vers l'ouest)  ->  l'épingle de l'ouest
    ->  4 le dernier lacet  ->  5 le col, entre deux montagnes (« monts » de zone.js)  ->  6 la descente par l'est, qui ramène dans la vallée.
    python riviere/outils/zones/velo_petit_col.py   -> velo-col.json, puis : python riviere/outils/zone.py velo-col
Repère : x vers l'est, z vers le sud ; la pente monte vers le nord ; ~44 m de dénivelé, 6 à 7 % dans les lacets."""
import json
from pathlib import Path


def pt(x, z, y=None, r=None):
    o = {"x": x, "z": z}
    y = None if y is None else round(y * 1.22, 2)   # (10/12, Kiki : un col plus haut) pentes ×1,22, jusqu'à ~11 %
    if r:
        o["r"] = r
    if y is not None:
        o["y"] = y
    return o


def voie(id, nom, pts, **k):
    v = dict({"id": id, "nom": nom}, **k, pts=pts)
    v["g"] = v["d"] = [{"style": "rien"}]
    return v


# la montée : la vallée, puis trois lacets reliés par deux épingles (deux coins de 90° à 30 m l'un de l'autre)
montee = voie("montee", "La route du col", [
    pt(0, 40, 0), pt(0, -100, 3), pt(22, -132, 4.6, 30),
    pt(150, -150, 13), pt(178, -152, 14.6, 12), pt(178, -182, 16.4, 12),            # l'épingle de l'est
    pt(150, -186, 17.6), pt(20, -202, 26.4), pt(-8, -204, 28, 12), pt(-8, -234, 29.8, 12),   # l'épingle de l'ouest
    pt(20, -238, 31), pt(150, -256, 39.6), pt(200, -282, 42.6, 30), pt(240, -300, 44, 30)],   # (10/12, Kiki) le col arrive plus dans l'axe de la descente
    l=4.2, t=0, voitures=False, genre="petite")
# la descente : par l'est, plus longue et plus douce, jusqu'au départ
descente = voie("descente", "La descente du col", [
    pt(240, -300, 44), pt(292, -292, 41, 30), pt(334, -244, 36.5, 40), pt(352, -164, 30, 40), pt(348, -84, 23, 40),
    pt(324, -12, 16.5, 40), pt(264, 50, 10, 40), pt(156, 82, 4.5, 40), pt(0, 74, 1, 20), pt(0, 40, 0)],   # (10/12, Kiki) la descente arrive dans l'axe de la montée
    l=4.2, t=0, voitures=False, genre="petite", vide="parapet", flanc={"cote": "droite", "pente": .3, "prof": 9})   # (12/12, Bulle, lots 1-2) la descente à flanc de montagne, le vide à droite (vers les lacets), un parapet de pierre de ce côté (la montée : la glissière, par défaut)
voies = [montee, descente]

# deux montagnes de part et d'autre du col, et une troisième derrière les lacets : le col est un passage entre elles
monts = [{"x": 120, "z": -380, "r": 170, "h": 150}, {"x": 345, "z": -400, "r": 150, "h": 125}, {"x": -110, "z": -280, "r": 140, "h": 110}]

etapes = [
    {"v": "montee", "cote": "v", "de": 0, "a": 13, "nom": "La vallée", "r": 8,
     "noms": {3: "Le premier lacet", 5: "L'épingle de l'est", 7: "Le deuxième lacet", 9: "L'épingle de l'ouest", 11: "Le dernier lacet", 13: "Le col"}},
    {"v": "descente", "cote": "v", "de": 0, "a": 9, "nom": "La descente", "r": 8},
]
d = {"id": "velo-col", "nom": "Le petit col", "graine": 14, "sorte": "velo", "biome": "allier", "machines": ["velo"], "allure": 1, "elan": 40,
     "note": "(10/12, Pathetico monde) un circuit d'essai de la verticalité : deux épingles, un col entre deux montagnes. python riviere/outils/zone.py velo-col en fait le niveau.",
     "cache": True, "depart": [0, .3], "etapes": etapes,
     "zone": {"velo": True, "rc": 6, "marge": 120, "voies": voies, "monts": monts, "relief": {},
              "altitude": 812, "col": "Le petit col"}}   # (12/12, Bulle, lot 3) l'altitude du point le plus bas (le sommet : 866 m) et le nom du panneau du col
f = Path(__file__).resolve().parent / "velo-col.json"
f.write_text(json.dumps(d, ensure_ascii=False, indent=1) + "\n", encoding="utf-8", newline="\n")
print("écrit", f)
