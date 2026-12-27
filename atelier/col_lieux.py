"""Le petit col repeint, ce qui borde le tour, mètre par mètre : les murs, les barrières, les bois, les haies, les genêts… C'est ici qu'on change un endroit du décor.
u : le mètre du jeu (0 à 2197) ; o : l'écart à l'axe de la route, positif à GAUCHE. côté : +1 à gauche, -1 à droite.
On monte par l'ouest (235 à 1138), on redescend par l'est (1138 à 1995). Le soleil est au sud-ouest : un arbre au sud ou à l'ouest de la route la met à l'ombre.
L'endroit de l'image acceptée par Kiki (27/12) est au mètre 930 : du mètre 905 au mètre 1030, on n'y touche pas."""
import numpy as np
from col_pays import N, du_col, liss
_u = lambda c: float(du_col(c))   # les mesures de l'image avaient été prises le long de la seule route du col

# début, fin, côté, écart à l'axe, hauteur
MURS = [(_u(664), _u(806), 1, 3.55, .86, "sec"), (1598., 1668., 1, 3.55, .74, "sec")]
# les barrières de bois : là où la règle met une glissière (ouvrages.securite) : toute une ligne droite au bord du vide
LISSES = [(658., 843., 1, 3.15), (_u(684), _u(906), -1, 3.15), (1396., 1502., 1, 3.15), (1748., 1808., 1, 3.15)]

# ce qui compose un bois : la sorte (col_semis.SORTES), la teinte, la part
MELANGES = {"hetraie": [(0, "hetre", .52), (0, "clair", .30), (0, "chene", .18)], "sapins": [(1, "epicea", .88), (0, "hetre", .08), (2, "bouleau", .04)], "mixte": [(1, "epicea", .38), (0, "hetre", .34), (0, "clair", .18), (2, "bouleau", .10)],
            "bouleaux": [(2, "bouleau", .80), (0, "clair", .15), (1, "epicea", .05)], "claire": [(2, "bouleau", .42), (0, "clair", .38), (0, "hetre", .14), (1, "epicea", .06)], "chenaie": [(0, "chene", .66), (0, "clair", .20), (0, "hetre", .14)], "frenaie": [(0, "clair", .66), (0, "hetre", .20), (0, "chene", .14)]}
# les bois au bord de la route : côté, mélange, hauteurs, puis (mètre, où commence le bois, sa profondeur). « mont » : la forêt du mont, avec ses clairières
BOIS = [(1, "hetraie", 10, 15, [(244, 28, 40), (254, 12, 60), (285, 9.5, 70), (318, 10.5, 70), (334, 17, 60), (344, 32, 50)]),                       # la première rampe, sous les hêtres
        (1, "sapins", 11, 17, [(340, 38, 30), (362, 31, 36), (392, 26, 36), (420, 30, 30), (440, 48, 20)]),                                          # derrière la grande courbe
        (1, "bouleaux", 8, 11.5, [(466, 26, 8), (476, 14, 9), (504, 13, 9), (514, 25, 6)]),
        (-1, "claire", 6.5, 8.8, [(588, 30, 5), (598, 12, 8), (622, 9.5, 9), (644, 11, 8), (654, 26, 5)]),                                          # l'extérieur du premier lacet : bas, pour laisser voir la vallée depuis le haut
        (-1, "hetraie", 10, 14, [(796, 26, 8), (804, 8.4, 15), (836, 8., 15), (852, 11, 9), (858, 24, 5)]),                                          # le sous-bois avant le lacet
        (1, "mont", 9, 14, [(780, 28, 8), (790, 8.8, 14), (830, 8.2, 16), (848, 9., 30), (858, 9.6, 90), (_u(640), 10, 200), (_u(690), 8.6, 200), (_u(735), 9.2, 200), (_u(765), 11.5, 200), (_u(800), 17, 200), (_u(850), 27, 200), (_u(905), 60, 200), (1160, 74, 200)]),
        (1, "sapins", 10, 17, [(1240, 52, 20), (1262, 21, 40), (1286, 11, 45), (1325, 8.8, 45), (1362, 8.6, 45), (1383, 9.6, 40), (1392, 24, 20)]),   # le lacet sous les épicéas
        (-1, "bouleaux", 7.5, 10.5, [(1412, 26, 6), (1423, 11, 11), (1444, 11, 11), (1455, 26, 6)]),
        (-1, "claire", 6.5, 9., [(1496, 28, 5), (1507, 11, 8), (1540, 9, 9), (1564, 10, 8), (1578, 26, 5)]),                                       # le second : bas aussi
        (1, "chenaie", 12, 17, [(1670, 30, 10), (1682, 11, 24), (1712, 9., 28), (1738, 10, 24), (1747, 26, 10)]),                                    # les grands chênes
        (-1, "frenaie", 12, 16, [(1800, 28, 8), (1812, 10, 20), (1842, 8.8, 24), (1870, 9.6, 20), (1882, 26, 8)]),
        (1, "chenaie", 11, 15, [(1943, 32, 8), (1954, 12.5, 16), (1974, 11, 18), (1984, 14, 16)])]
# les bosquets du pays : x, y, demi-longueur, demi-largeur, angle, mélange, hauteurs
BOSQUETS = [(58, 88, 13, 8, 15, "chenaie", 9, 13), (118, 54, 9, 7, -20, "hetraie", 9, 12), (96, 4, 12, 6, 35, "frenaie", 8, 12), (28, 28, 8, 6, 0, "bouleaux", 8, 11), (240, 88, 11, 7, 60, "chenaie", 8, 11),
            (62, -104, 18, 9, 10, "chenaie", 9, 13), (-62, -92, 22, 10, -8, "hetraie", 9, 14), (330, -104, 20, 10, -15, "chenaie", 9, 13), (248, -122, 14, 8, 20, "frenaie", 9, 13), (418, -74, 11, 7, 0, "chenaie", 9, 13), (474, 62, 14, 9, 70, "chenaie", 9, 13), (502, 150, 18, 10, 80, "mixte", 9, 14), (474, 236, 16, 9, 50, "sapins", 10, 15)]
# les haies : une ligne, sa hauteur, un arbre tous les… (0 : aucun). Une haie ferme un pré : elle fait le tour de deux ou trois côtés
HAIES = [("route", [(106, 44), (106, 7.6), (212, 7.6), (212, 46)], 1.5, 24), ("route", [(2012, -44), (2012, -15), (2118, -13.5), (2184, -15), (2184, -44)], 1.3, 0), ("route", [(1594, -27), (1594, -7.6), (1670, -7.6), (1670, -24)], 1.35, 27),
         ("route", [(1888, -30), (1888, -8.2), (1942, -8.6)], 1.4, 21), ("route", [(8, -46), (8, -17), (38, -17)], 1.4, 18),
         ("pays", [(24, 116), (92, 112), (160, 92)], 1.6, 23), ("pays", [(18, 58), (84, 34), (156, 12)], 1.6, 21), ("pays", [(92, 112), (84, 34), (70, -26)], 1.5, 26)]
# un rang d'arbres régulier : début, fin, écart, pas, hauteur, teinte
RANGS = [(2036., 2180., 6.7, 13., 12.5, "clair")]
RIVES = (150, 6.2, 7.5, 10.5)   # les aulnes du ruisseau : jusqu'à combien de mètres du pont, tous les…, hauteurs
# où rien ne doit monter devant la vue : début, fin, côté, hauteur au-dessus de la route, pente
VUES = [(_u(640), _u(930), -1, 1.2, .035), (438, 580, -1, 1.4, .02), (672, 782, 1, 1.4, .02), (1150, 1300, -1, 1.2, .03), (1400, 1500, 1, 1.4, .02), (1600, 1668, -1, 6., .02), (1750, 1800, 1, 1.4, .02)]
# les genêts : début, fin, côté, écarts, combien, rayons
GENETS = [(446, 468, 1, 6., 11., 8, .8, 1.2), (516, 562, 1, 5.4, 12., 15, .7, 1.25), (608, 640, 1, 5.6, 9.5, 7, .7, 1.), (668, 782, -1, 5.2, 13., 32, .7, 1.3), (1034, 1072, -1, 6., 14., 7, .7, 1.1), (1296, 1326, -1, 6., 13., 8, .7, 1.1),
          (1398, 1416, -1, 5.4, 12., 8, .7, 1.2), (1458, 1498, -1, 5.4, 14., 15, .7, 1.25), (1524, 1562, 1, 5.4, 10., 8, .7, 1.05), (1600, 1666, 1, 5.4, 11., 12, .8, 1.2), (1884, 1936, 1, 5.8, 13., 11, .7, 1.2)]
# des buissons isolés dans les prés : début, fin, côté, écarts, le seuil du semis (plus il est haut, moins il y en a)
BUISSONS = [(_u(640), 1086, -1, 9, 82, .17), (440, 580, 1, 12, 34, .20), (670, 780, -1, 13, 30, .16), (1200, 1290, -1, 14, 60, .22), (1400, 1500, -1, 14, 34, .18), (1750, 1802, -1, 6.4, 30, .06), (1886, 1945, 1, 12, 40, .16), (346, 430, -1, 9, 40, .20), (112, 224, -1, 16, 40, .22)]
# le foin fauché, en bandes : x, y, demi-longueur, demi-largeur, angle
FOINS = [(258, 176, 86, 46, 78), (58, 52, 30, 24, 20), (300, -96, 60, 26, 5), (150, -98, 44, 24, -6)]
_courbe = lambda L: lambda u: np.interp(np.mod(u, N), *np.array(L, float).T)
sommet = _courbe([(0, 0), (1034, 0), (1090, .8), (1120, 1), (1215, 1), (1262, .2), (1290, 0), (N, 0)])   # l'herbe rase et sèche du col
def barriere(u, o):
    """1 au pied d'une barrière de bois"""
    r = np.zeros(np.shape(u))
    for a, b, c, *_ in LISSES: r = np.maximum(r, liss(-3, 3, np.minimum(u - a, b - u)) * (o * c > 0))
    return r
_fleurs = _courbe([(0, 1.15), (240, 1.), (1030, 1.), (1080, .45), (1120, .12), (1210, .14), (1260, .55), (1310, 1.), (1900, 1.2), (N, 1.15)])   # combien de fleurs dans les prés
_haut_herbe = _courbe([(0, 1.), (1030, 1.), (1090, .62), (1130, .5), (1205, .52), (1262, .9), (1300, 1.), (N, 1.)])
# les pâtures : l'herbe y est rase, peu de fleurs. Début, fin, côté, hauteur, fleurs
PATURES = [(118, 226, -1, .60, .5), (340, 446, -1, .48, .35), (598, 650, 1, .62, .8), (1204, 1262, -1, .80, 1.), (1500, 1566, 1, .60, .6), (1692, 1744, -1, .50, .5), (1818, 1872, 1, .72, .5), (2006, 2034, 1, .6, .8)]
def _pature(u, o, k):
    r = np.ones(np.shape(u))
    for a, b, c, *v in PATURES: r = r + (v[k] - 1) * liss(-9, 9, np.minimum(u - a, b - u)) * (o * c > 0) * liss(4.4, 6.2, np.abs(o))
    return r
def fleurs(u, o): return _fleurs(u) * _pature(u, o, 1)
def haut_herbe(u, o): return _haut_herbe(u) * _pature(u, o, 0)
digitales = _courbe([(0, 0), (240, 0), (300, .45), (890, .45), (905, 1), (1031, 1), (1060, .3), (1100, 0), (1230, 0), (1300, .45), (1900, .45), (1960, 0), (N, 0)])   # la montagne seulement : la digitale n'aime pas la vallée
def bocage(z, d, u, o):
    """la part de champs, en couleur : dans les terres basses, dès 24 m de la route ; ailleurs, au loin, du côté de la vallée"""
    bas = liss(33, 23, z); mont = (o > 0) & (u > 236) & (u < 1420) | (o < 0) & (u > 236) & (u < 440) * 0; return np.maximum(liss(24, 36, d) * bas, liss(70, 100, d) * np.where(mont, bas, 1.))
