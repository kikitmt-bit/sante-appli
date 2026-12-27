"""L'île grecque, le lieu : du petit port, au ras de l'eau, au monastère blanc tout en haut de la falaise. La route, le rivage, le relief.

Repère : x vers l'est, z vers le sud, y la hauteur au-dessus de la mer, en mètres, centré sur le village. Le dessin vient d'une vraie île (Santorin : le port, sa route en lacets, le village
sur la crête, le chemin du bord de la falaise), d'après la carte © les contributeurs d'OpenStreetMap et Overture Maps, et les hauteurs publiques « Terrain Tiles » (grece_hauteurs.npy : un point tous les
20 m) ; tout y est adapté pour rouler : les distances, les hauteurs (trois quarts des vraies), les virages. On roule dans un seul sens, à droite.
Le décor est fait en MORCEAUX, comme la voie verte : chacun a sa fenêtre peinte. Un programme n'en connaît qu'un (la variable GRECE_MORCEAU, 0 sans rien dire) ; l'île, elle, est la même pour tous.
Ce fichier est lu avant tous les autres : il pose la fenêtre du pays dans relief.py."""
import os, threading
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import numpy as np
from scipy import ndimage
import relief
FENETRES = [(-756, -576), (135, -576), (837, -576), (1269, -576)]   # le coin de chaque fenêtre ; de l'une à l'autre, un nombre entier de points peints ; la route finit à deux cents mètres au moins du bord d'en face : au passage, ce qui est devant est peint pareil des deux côtés
MORCEAU = int(os.environ.get("GRECE_MORCEAU", 0)); (relief.X0, relief.Z0), relief.COTE = FENETRES[MORCEAU], 1152; relief.GX, relief.GZ, relief.GL, relief.GH = -1000, -1100, 4096, 1700
import trace
from relief import lisse

ICI = Path(__file__).resolve().parent; ECHELLE = .75
# la route : des points de passage (x, z, hauteur, rayon du virage). Le premier est derrière le départ, le dernier derrière l'arrivée
AXE = [(-371, 262, 1.9), (-372, 226, 1.9, 60), (-375, 184, 1.9, 28), (-398, 145, 1.9, 28), (-436, 127, 1.9, 60), (-480, 119, 2., 24), (-507, 88, 3., 26), (-515, 40, 5.6, 60), (-507, -42, 10.6, 90), (-484, -104, 14.6, 60), (-470, -162, 18.2, 60), (-464, -240, 23., 60),
       (-471, -318, 28., 15), (-438, -321, 30.2, 15), (-429, -250, 34.6, 90), (-414, -176, 39.4, 60), (-414, -96, 44.4, 13.5), (-389, -98, 46.2, 13.5), (-348, -142, 50., 60), (-300, -190, 54.2, 60), (-263, -254, 58.8, 14), (-235, -252, 60.4, 14), (-226, -180, 65., 60),
       (-222, -112, 69., 26), (-243, -66, 71.8, 30), (-272, -30, 73.6, 30), (-288, 6, 75., 17), (-266, 46, 76.8, 30), (-222, 88, 79.4, 30), (-168, 107, 82., 26), (-118, 78, 84.6, 30), (-66, 36, 88., 45), (-4, 21, 91., 60), (58, 21, 93.4, 50), (110, -3, 95.2, 45), (188, -25, 97., 70),
       (300, -35, 98.6, 90), (418, -57, 99.8, 90), (520, -60, 100.4, 80), (612, -42, 100.6, 70), (700, -20, 100.2, 70), (800, -40, 99.4, 90), (930, -52, 98.6, 90), (1050, -34, 98., 70), (1140, 16, 98., 60), (1222, 58, 98.6, 50), (1310, 72, 100.8, 60), (1420, 96, 106., 80),
       (1520, 132, 111.4, 60), (1610, 128, 116., 60), (1700, 108, 121., 60), (1800, 130, 126.6, 60), (1890, 166, 132., 60), (1985, 172, 137.4, 50), (2062, 140, 142.2, 38), (2094, 82, 146., 30), (2070, 30, 149., 26), (2015, 16, 150.6, 40), (1955, 22, 151., 60), (1900, 34, 151.)]
APPARAIT, PORTAIL = (-372, 226), (1986, 18)   # où l'on part, où l'on arrive
LARGEURS = np.array([(0, 3.5), (190, 3.5), (232, 2.9), (1330, 2.9), (1362, 2.35), (9000, 2.35)], float)   # la demi-largeur de ce qui se roule, au mètre de l'axe
def demi(u): return np.interp(u, *LARGEURS.T)
# ce qui part de notre route : (points, demi-largeur, sorte). À chaque carrefour la route continue tout droit, c'est nous qui tournons
BRANCHES = {"suite": ([(-222, -116), (-212, -78), (-182, -58), (-148, -56), (-118, -68), (-100, -96), (-88, -134), (-52, -152), (-6, -150), (20, -178), (40, -216), (84, -216), (140, -182), (210, -156), (262, -170), (272, -240), (262, -340), (270, -480), (300, -640), (330, -800), (340, -960)], 2.9, "route"),
            "plage": ([(-467.9, -295.4), (-486, -352), (-520, -400), (-548, -470), (-560, -560), (-556, -680), (-540, -800), (-520, -960)], 1.7, "terre"),
            "haute": ([(20, 21), (28, -18), (40, -62), (66, -110), (92, -160), (112, -199)], 1.5, "ruelle"),
            "vignes": ([(930, -52), (926, -96), (906, -170), (890, -260), (900, -360), (880, -480), (850, -620), (820, -900)], 1.6, "terre")}
FALAISE = np.array([(0, 15), (60, 19), (130, 21), (215, 21), (300, 19), (400, 17), (470, 13), (540, 7), (590, 2), (620, 0), (9000, 0)], float)   # la falaise rouge, juste derrière la route du port : sa hauteur, au mètre de l'axe
# le rivage, dans le sens des aiguilles : le quai (droit, à 2,6 m du bord de ce qui se roule), la jetée et sa chapelle, puis la côte
QUAI = [(-379.6, 268), (-380.2, 226), (-383, 188.2), (-404, 153.4), (-438.6, 137), (-468.6, 131), (-476.4, 150), (-491, 171), (-494.4, 181.4), (-503.4, 184.4), (-510.4, 176.6), (-507.6, 166), (-498.6, 162.4), (-484, 142.2), (-480.4, 130.8)]
COTE_SUD = [(-374, 276), (-366, 304), (-352, 342), (-318, 380), (-270, 394), (-228, 382), (-196, 334), (-152, 286), (-100, 240), (-50, 200), (0, 180), (60, 176), (110, 162), (170, 140), (230, 126), (300, 120), (380, 108), (440, 100), (520, 96), (612, 112), (700, 136), (790, 120), (860, 106), (930, 104), (1000, 112), (1070, 138), (1140, 180),
            (1200, 210), (1260, 218), (1330, 230), (1420, 252), (1520, 288), (1600, 288), (1700, 272), (1800, 290), (1890, 326), (1980, 338), (2060, 326), (2130, 296), (2200, 262), (2260, 222), (2330, 180), (2420, 160), (2520, 172), (2640, 196), (2760, 222), (2900, 246), (3000, 262), (3100, 275), (3400, 240)]   # à l'est, l'île continue : la suite est au loin (grece_ciel.iles)
COTE_NORD = [(3400, -1500), (2560, -1500), (2440, -1220), (2340, -980), (2200, -800), (1900, -800), (1600, -840), (1300, -800), (1000, -830), (700, -880), (400, -900), (100, -860), (-150, -900), (-350, -960), (-520, -930), (-606, -780), (-628, -610), (-644, -440), (-614, -366), (-556, -300), (-514, -238), (-506, -170), (-532, -96), (-550, -20), (-556, 44), (-546, 92), (-522, 122), (-498, 132)]
ILOTS = [[(-560, 236), (-544, 226), (-528, 232), (-526, 246), (-540, 256), (-558, 250)], [(-430, 330), (-418, 322), (-408, 330), (-416, 342)], [(-636, 118), (-622, 110), (-612, 120), (-622, 132)]]
COLLINES = [(2000, 74, 36, 150), (-440, 20, 15, 62), (-396, 170, 15, 66), (-440, 110, 8, 45)]   # (x, z, hauteur, rayon) : des buttes de plus que dans les vraies hauteurs
# les places : des polygones pavés, à la hauteur de la route en face
PLACES = {"quai": [(-379.6, 264), (-380.2, 226), (-383, 188.2), (-404, 153.4), (-438.6, 137), (-468.6, 131), (-476.4, 150), (-491, 171), (-494.4, 181.4), (-503.4, 184.4), (-510.4, 176.6), (-507.6, 166), (-498.6, 162.4), (-484, 142.2), (-480.4, 130.8), (-486.33, 121.75), (-481.76, 115.56), (-486, 112.2), (-434, 119), (-392, 137), (-366, 180), (-363, 226), (-363, 262)],
          "moulins": [(-296, -14), (-277, -27), (-268, 4), (-262, 30), (-278.5, 27.5), (-306, 8)], "vue": [(-201, 97), (-168, 100), (-140, 92), (-146, 122), (-168, 130), (-192, 122)], "eglise": [(-21, 14), (15.6, 14), (15.8, 8.4), (25.6, 8.4), (25.8, 14), (46, 14), (44, 38), (30, 46), (0, 44), (-14, 34)],
          "cap": [(1196, 52), (1187.2, 44.2), (1226, 56), (1262, 64), (1256, 88), (1230, 92), (1204, 78)], "parvis": [(1996, 10), (1940, 14), (1888, 28), (1884, 50), (1936, 54), (1992, 34)]}
MURETS = {"moulins": ((1, 0, 5, 4), [(-303.4, 10.2, 1.25)]), "vue": ((0, 5, 4, 3, 2), []), "eglise": (((-17.2, 25.2), 9, 8, 7, 6), [])}   # au village, les côtés d'une place que ferme un muret (de sommet en sommet), et là où il s'ouvre (x, z, rayon)
MURETS_HAUT = {1: (3719, 4113), -1: (4030, 4113)}   # la montée du monastère : les murets bas le long de la route, à droite et à gauche, d'un mètre de l'axe à l'autre


def bruit(x, z, taille, graine, n=64):
    """un bruit doux, le même au même endroit du pays pour tous les programmes ; moyenne 0, écart 1 à peu près ; taille : la distance entre deux bosses, en mètres"""
    g = np.random.default_rng(graine).standard_normal((n, n)); return ndimage.map_coordinates(g, [np.asarray(z, float) / taille, np.asarray(x, float) / taille], order=3, mode="grid-wrap") * 1.15


def paquets(f, x, z, n=10000):
    """f(x, z) calculé par paquets, côte à côte ; f rend un tableau ou plusieurs"""
    if len(x) <= 2 * n: return f(x, z)
    with ThreadPoolExecutor(4) as E: L = list(E.map(lambda i: f(x[i:i + n], z[i:i + n]), range(0, len(x), n)))
    return tuple(np.concatenate(v) for v in zip(*L)) if isinstance(L[0], tuple) else np.concatenate(L)


def droite(P, ferme=False):
    """la droite de chaque point, dans le sens de la marche"""
    w = np.roll(P, -1, 0) - np.roll(P, 1, 0) if ferme else np.gradient(P, axis=0); w = w / np.maximum(np.hypot(*w.T), 1e-9)[:, None]; return np.c_[-w[:, 1], w[:, 0]]


def polygone(P, x, z):
    """la distance au bord d'un polygone, négative dedans ; à plus de 40 m, à peu près"""
    P = np.asarray(P, float); c = P.mean(0); d = np.hypot(x - c[0], z - c[1]) - np.hypot(*(P - c).T).max(); k = d < 40
    if not k.all(): D = np.maximum(d, 0); D[k] = polygone(P, x[k], z[k]) if k.any() else 0; return D
    D, dedans = np.full(len(x), 1e9), np.zeros(len(x), bool)
    for a, b in zip(P, np.roll(P, -1, 0)):
        w = b - a; u, v = x - a[0], z - a[1]; t = np.clip((u * w[0] + v * w[1]) / (w @ w), 0, 1); D = np.minimum(D, np.hypot(u - t * w[0], v - t * w[1])); k = (a[1] > z) != (b[1] > z); dedans ^= k & (x < a[0] + (z - a[1]) * w[0] / (w[1] if w[1] else 1e-9))
    return np.where(dedans, -D, D)


def fondre(a, b, k, coin=1.):
    """la réunion de deux formes, avec un congé dans le coin"""
    h = np.maximum(k - np.abs(a - b), 0) / k; return np.minimum(a, b) - h * h * k / 4 * coin


def tirer(P, pas=1.):
    """une ligne brisée, un point tous les « pas » mètres, ses coins gardés"""
    P = np.array(P, float); return np.concatenate([a + (b - a) * np.arange(max(1, int(round(np.hypot(*(b - a)) / pas))))[:, None] / max(1, int(round(np.hypot(*(b - a)) / pas))) for a, b in zip(P[:-1], P[1:])] + [P[-1:]])


def ligne_muret(R, nom, k, ouverts=()):
    """la ligne du muret d'une place, juste dehors de son bord, un point tous les 40 cm -> les points, vers le dedans, ceux où il se dresse : ni sur la route, ni devant un chemin"""
    un = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9); P = np.array(PLACES[nom], float); c = P.mean(0); L = np.array([P[i] if np.ndim(i) == 0 else i for i in k], float); L = L + un(L - c) * .35; Q = tirer(L, .4); d = un(c - Q); e, u = R.voie.place(*Q.T, 60.)[:2]; libre = e > demi(u) + .34
    for l in R.branches.values(): libre &= l.place(*Q.T, 60.)[0] > l.demi + .3
    for a, b, r in ouverts: libre &= np.hypot(Q[:, 0] - a, Q[:, 1] - b) > r
    return Q, d, libre


def caldeira():
    """l'île au-delà de notre pays, un point tous les 25 m -> hauteurs, coin x, coin z, pas. Tout près de nous, les sommets sont abaissés comme les nôtres ; plus loin, l'île a sa vraie allure"""
    A = np.load(ICI / "grece_iles.npz")["caldeira"].astype(float) * ECHELLE; n = A.shape; A = ndimage.gaussian_filter(ndimage.zoom(A, 4, order=1, grid_mode=False), 1.6); p = 100. * (n[0] - 1) / (A.shape[0] - 1); x = -9000 + np.arange(A.shape[1]) * p; k = .24 + .76 * lisse(3300, 6200, x)
    return np.where(A > 108, 108 + (A - 108) * k[None], A), -9000., -3000., p


def cote_brute():
    """le rivage entier, un point par mètre : la côte est mangée par la mer (des criques, des pointes, des rochers), le quai est droit"""
    n = lambda L: (lambda q: np.c_[trace.flouter(q[:, 0], 6), trace.flouter(q[:, 1], 6)])(tirer(L)); C = n([QUAI[0], *COTE_SUD, *COTE_NORD, QUAI[-1]]); d = droite(C); u = np.arange(len(C)); s = np.minimum(u, len(C) - 1 - u); k = lisse(2, 34, s)[:, None]
    e = 5.2 * bruit(*C.T, 38, 11) + 2.6 * bruit(*C.T, 15, 12) + 1.1 * bruit(*C.T, 5.5, 13); return np.r_[tirer(QUAI[::-1]), (C + d * e[:, None] * k)[1:-1]]


def ilots(): return [(lambda c: c + droite(c) * (1.2 * bruit(*c.T, 6, 14))[:, None])(tirer([*I, I[0]])[:-1]) for I in ILOTS]


def dedans(P, x, z):
    """dans ce tour ou dehors, exactement"""
    q = np.zeros(len(x), bool); o = np.argsort(z); xs, zs = x[o], z[o]
    for a, b in zip(P, np.roll(P, -1, 0)):
        lo, hi = min(a[1], b[1]), max(a[1], b[1]); i, j = np.searchsorted(zs, [lo, hi])   # seuls les points à cette hauteur
        if i < j: q[i:j] ^= xs[i:j] < a[0] + (zs[i:j] - a[1]) * (b[0] - a[0]) / (b[1] - a[1])
    r = np.zeros(len(x), bool); r[o] = q; return r


class Arbre:
    """l'index d'une ligne, un seul fil par question : les paquets occupent déjà tous les cœurs"""
    def __init__(s, a): s.a = a
    def query(s, q, workers=1, **k): return s.a.query(q, workers=1, **k)


class Lieu:
    """le sol de l'île ; les autres fichiers de l'atelier s'en servent comme du relief du petit col (hauteur, eau, lignes, chemin, arbre)"""
    ponts, panneaux = [], []

    def __init__(s, terrain=True):
        plein = lambda P, d, sorte: trace.Ligne("", P, d, sorte); A = trace.arrondie(AXE); s.voie = plein(A, 2.9, "route"); s.axe, s.y, s.n = A[:, :2], A[:, 2], len(A); s.branches = {}
        for nom, (P, d, sorte) in BRANCHES.items():
            k = int(np.hypot(*(s.axe - P[0]).T).argmin()); y0 = s.y[k]; Q = trace.arrondie([(x, z, 0., 40) for x, z in P], 4.); Q[:, 2] = s.libre(Q[:, 0], Q[:, 1]); u = np.arange(len(Q)); y = trace.flouter(Q[:, 2], 18); d0 = s.place_axe(Q[:, 0], Q[:, 1]); y = np.where(d0[0] < 40, d0[2] + (y - d0[2]) * lisse(3, 40, d0[0]), y)
            if nom == "suite": v = np.interp(u, [0, 12, 60, 120], [0, 0, .7, 1]); y = y * v + (y0 + .5) * (1 - v)
            Q[:, 2] = trace.flouter(y, 5); l = s.branches[nom] = plein(trace.raccorder(Q, A, 2.9), d, sorte)
            if nom == "haute": l.P[:, 2] = trace.raccorder(l.P, s.branches["suite"].P, 2.9)[:, 2]
        s.lignes = [s.voie, *s.branches.values()]; C = cote_brute(); s.rive = trace.Ligne("", np.c_[C, np.zeros(len(C))], 0); s.bords_eau = [s.rive]; s.vus = threading.local()
        for l in [*s.lignes, s.rive]: l.arbre = Arbre(l.arbre)
        for l in s.branches.values(): d, _, _, c = s.voie.place(*l.P[:, :2].T)[:4]; l.cote = d * c; l.sens = np.sign(l.cote[5:40].sum()); l.ecart = l.place(*s.axe.T)[0]
        for l in s.branches.values():   # l'arrondi de chacun de ses deux bords, à droite puis à gauche, là où elle quitte la nôtre : grand entre les deux routes, presque rien du côté où leurs bords partent dans le même sens (il y faisait une bosse)
            a = droite(s.axe)[int(np.hypot(*(s.axe - l.P[0, :2]).T).argmin())] @ droite(l.P[:, :2])[:7].mean(0) * l.sens; l.conges = [float(np.clip(160 * (np.sqrt(2 / max(1 + a * q, 1e-3)) - 1), .01, 6. if l.sorte == "route" else 3.)) for q in (1, -1)]
        s.chemin = s.tour(); s.arbre = trace.cKDTree(np.c_[s.chemin[0], s.chemin[1]]); s.T = None
        if terrain:
            import niveau; s.W, s.T = niveau.garder("grece-terrain", ("grece_trace.py", "grece_hauteurs.npy", "trace.py", "relief.py"), s.terrain)

    def place_axe(s, x, z): return s.voie.place(np.asarray(x, float).ravel(), np.asarray(z, float).ravel())

    def tour(s):
        """la ligne du cycliste, un point par mètre, dans un seul sens, puis ce qui est derrière le départ (la caméra s'y tient quand on part)"""
        u = np.arange(s.n); P = s.axe + droite(s.axe) * (demi(u) - 1.6)[:, None]; k = int(np.hypot(*(P[:200] - APPARAIT).T).argmin()); s.n0 = k; P = np.r_[P[k:-2], P[:k]]; Y = np.r_[s.y[k:-2], s.y[:k]]; s.saut = s.n - 2 - k; s.portail = int(np.hypot(*(s.axe - PORTAIL).T).argmin()); s.arrivee = s.portail - k; return P[:, 0], P[:, 1], Y

    # ---- le relief sans la route ----
    def libre(s, x, z):
        """les vraies hauteurs, adoucies : trois quarts des vraies, et rien de plus haut que le monastère"""
        H = getattr(s, "H", None)
        if H is None: H = s.H = np.load(ICI / "grece_hauteurs.npy").astype(float) / 10 * ECHELLE
        h = ndimage.map_coordinates(H, [(np.asarray(z) + 1200) / 20, (np.asarray(x) + 1100) / 20], order=3, mode="nearest"); h = np.where(h > 108, 108 + (h - 108) * .24, h)
        for a, c, b, r in COLLINES: h = h + b * np.exp(-((np.asarray(x) - a) ** 2 + (np.asarray(z) - c) ** 2) / (2 * r * r))
        return h

    def terrain(s):
        """la distance à la mer et la hauteur du sol sans la route, un point par mètre : la pente des vraies hauteurs, coupée vers la mer par la grande falaise ; elle passe par la route"""
        import cv2
        n, m = relief.GL + 1, relief.GH + 1; X, Z = np.meshgrid(relief.GX + np.arange(n), relief.GZ + np.arange(m)); M = np.zeros((m, n), "u1"); R = cote_brute(); cv2.fillPoly(M, [np.round((R - [relief.GX, relief.GZ]) * 8).astype(np.int32)], 1, shift=3)
        W = cv2.distanceTransform(M, cv2.DIST_L2, 5) - cv2.distanceTransform(1 - M, cv2.DIST_L2, 5); b = np.abs(W) < 45; x, z = X[b], Z[b]; d = paquets(lambda x, z: s.rive.place(x, z, 90.)[0], x, z); terre = M[b] > 0; k = d < 1.6; terre[k] = dedans(R, x[k], z[k]); W[b] = np.where(terre, d, -d)   # la distance exacte ; dedans ou dehors : par le tour entier
        for I in ilots(): b = (X > I[:, 0].min() - 45) & (X < I[:, 0].max() + 45) & (Z > I[:, 1].min() - 45) & (Z < I[:, 1].max() + 45); W[b] = np.maximum(W[b], -polygone(I[::2], X[b], Z[b]))
        port = lisse(-330, -390, X) * lisse(-330, -280, Z)   # le port et la côte ouest : une falaise rouge, juste derrière la route
        T = s.libre(X, Z); w = np.maximum(W + 7 * bruit(X, Z, 62, 21) * lisse(4, 40, W) + 3.2 * bruit(X, Z, 21, 22) * lisse(3, 20, W), 0)
        for I, y in zip(ILOTS, (3.5, 1.9, 1.7)): c = np.mean(I, 0); k = np.hypot(X - c[0], Z - c[1]) < 26; T[k] = np.maximum(T[k], y + .4 * bruit(X[k], Z[k], 7., 29))   # les îlots : des rochers plats
        P = np.interp(w, [0, 1.2, 5, 12, 34, 62, 78, 100, 150, 260, 1000], [0, 1.6, 5.4, 8, 17, 34, 62, 80, 101, 126, 420]) * np.interp(X, [1250, 2050], [1, 1.45]); P = P * (1 - port) + port * np.interp(w, [0, 1.2, 4, 40, 52, 66, 90, 1000], [0, 1.4, 4., 26, 44, 52, 74, 400]); k = 16.; h = np.maximum(k - np.abs(T - P), 0) / k; T = np.minimum(T, P) - h * h * k / 4
        # la route impose sa hauteur, en douceur : l'écart entre elle et la pente est étalé autour
        A = np.concatenate([l.P[::4] for l in s.lignes]); A = A[(A[:, 0] > relief.GX) & (A[:, 0] < relief.GX + relief.GL - 1) & (A[:, 1] > relief.GZ) & (A[:, 1] < relief.GZ + relief.GH - 1)]; e = A[:, 2] - s.lire(T, A[:, 0], A[:, 1]); x, z = np.meshgrid(relief.GX + np.arange(0, n + 7, 8.), relief.GZ + np.arange(0, m + 7, 8.)); D, S, B = np.zeros(x.shape), np.full(x.shape, 1e-9), np.zeros(x.shape)
        for (a, c, _), v in zip(A, e):
            q2 = (x - a) ** 2 + (z - c) ** 2; q = np.exp(-q2 / 392) + .03 * np.exp(-q2 / 4050); D += q * v; S += q; B = np.maximum(B, np.exp(-q2 / 7688))
        # derrière la route du port, la falaise rouge
        q = np.zeros(X.shape, bool); q[(Z > -330) & (Z < 330) & (X > -600) & (X < -280)] = True; o, u, y, c = s.voie.place(X[q], Z[q], 90.)[:4]; pres = (u < 640) & (o < 90); haut = np.interp(u, *FALAISE.T); e = o + (2.2 * bruit(X[q], Z[q], 19, 24) + .9 * bruit(X[q], Z[q], 7, 25)) * lisse(9, 13, o); e = np.where(pres & (c > 0), e, 1e3)
        mur = np.where(e < 90, y + haut * (.1 * lisse(4, 9, e) + .9 * lisse(9.5, 15.5, e)) * lisse(88, 40, e) + .12 * np.clip(e - 15, 0, 30), -99)
        g = np.clip(W[q] / np.maximum(W[q] + o - 4, .5), 0, 1); bas = np.where(pres & (c < 0) & (W[q] > 0), y * (.3 * lisse(0, .12, g) + .7 * g ** 1.3) * (1 + .1 * bruit(X[q], Z[q], 16, 26)) * lisse(640, 500, u), -99)   # et devant, les rochers qui descendent à la mer
        fin = lambda G: ndimage.map_coordinates(G, [(Z - relief.GZ) / 8, (X - relief.GX) / 8], order=1); T = T + fin(D / S * lisse(.02, .5, B)) * lisse(0, 16, W); T[q] = np.maximum(T[q], np.maximum(mur, bas)); G = ndimage.gaussian_filter(T, 2.6); r = np.zeros(X.shape); r[q] = np.where(e < 90, lisse(15, 24, e), 0); T = T + (G - T) * r; d = s.loin_des_routes(X.shape)
        # du village au dernier virage, la pente plonge vers la mer dès le bord de la ruelle : les maisons y descendent en cascade
        q = (Z > -90) & (Z < 330) & (X > -260) & (X < 2170); o, u, y, c = s.voie.place(X[q], Z[q], 110.)[:4]; e = o + (6 * bruit(X[q], Z[q], 74, 27) + 2.2 * bruit(X[q], Z[q], 24, 28)) * lisse(8, 22, o); vise = y - np.interp(e, [5, 12, 22, 32, 45, 60, 80, 110], [0, 2.2, 7.6, 14.5, 24, 36, 52, 74]); vise = np.maximum(vise, .52 * W[q]); h = np.maximum(4 - np.abs(T[q] - vise), 0) / 4
        T[q] += (np.minimum(T[q], vise) - h * h - T[q]) * np.where((c > 0) & (o < 109), lisse(1500, 1590, u) * lisse(-262, -190, X[q]) * lisse(3990, 3880, u) * lisse(4, 9, o) * lisse(108, 88, o), 0)
        gz, gx = np.gradient(ndimage.gaussian_filter(T, 3)); raide = np.hypot(gx, gz); k = lisse(.34, .62, raide) * lisse(9, 26, d) * lisse(2, 9, W) * lisse(9, 16, T); T = T + (s.etage(X, Z, T) - T) * k   # les couches de la roche : une marche raide, une marche douce
        T = T + (1.7 * bruit(X, Z, 74, 31) + .3 * bruit(X, Z, 17, 32)) * lisse(6, 30, d) * lisse(4, 16, W) + .7 * bruit(X, Z, 6.5, 33) * k; A, x0, z0, p = caldeira(); k = lisse(2700, 3080, X); q = k > 0; T[q] += (ndimage.map_coordinates(A, [(Z[q] - z0) / p, (X[q] - x0) / p], order=1) - T[q]) * k[q]   # à l'est, la hauteur de la suite de l'île
        T = np.minimum(T, np.interp(W + .5 * bruit(X, Z, 5.5, 34) * lisse(.5, 2.5, W), [0, 1.3, 2.6, 5, 12, 40], [.05, .9, 2.5, 9, 34, 400]))   # une falaise finit toujours par un pied de rochers, jamais à pic sur la ligne de l'eau
        T = np.where(W > 0, np.maximum(T, .25 * np.minimum(W, 3)), np.maximum(-4., W * .8)); return W.astype("f4"), T.astype("f4")

    COUCHES = np.r_[0, np.cumsum(np.random.default_rng(58).uniform(6.5, 13.5, 40))]   # l'épaisseur de chaque couche de la falaise
    def couche(s, x, z, h):
        """à quelle hauteur on est dans les couches de la roche : elles ondulent un peu"""
        return h + 2.6 * bruit(x, z, 120, 41) + .9 * bruit(x, z, 34, 42)
    def etage(s, x, z, h):
        q = s.couche(x, z, h); k = np.clip(np.searchsorted(s.COUCHES, q, "right") - 1, 0, 38); a, b = s.COUCHES[k], s.COUCHES[k + 1]; t = (q - a) / (b - a); r = .22 * t + .78 * lisse(.3, .72, t); return h + (r - t) * (b - a)

    def loin_des_routes(s, forme):
        """la distance à la plus proche des routes, à un mètre près ; loin : 60"""
        import cv2
        M = np.ones(forme, "u1")
        for l in s.lignes: i, j = np.round(l.P[:, 0] - relief.GX).astype(int), np.round(l.P[:, 1] - relief.GZ).astype(int); k = (i >= 0) & (j >= 0) & (i < forme[1]) & (j < forme[0]); M[j[k], i[k]] = 0
        return np.minimum(cv2.distanceTransform(M, cv2.DIST_L2, 5) - 2.5, 60.)

    # ---- la route ----
    def place(s, l, x, z):
        """l.place, gardé tant qu'on parle des mêmes points : le sol, l'eau et la hauteur posent tous la même question"""
        v = s.vus.__dict__
        if v.get("x") is not x or v.get("z") is not z: v.clear(); v["x"], v["z"] = x, z
        if id(l) not in v: v[id(l)] = l.place(x, z, 90.)
        return v[id(l)]

    def plat(s, x, z):
        """la hauteur de la route en face de chaque point ; entre deux routes, un mélange : jamais de marche"""
        S, Y = np.full(len(x), 1e-12), np.zeros(len(x))
        for l in s.lignes: d, u, y = s.place(l, x, z)[:3]; e = np.maximum(d - (demi(u) if l is s.voie else l.demi), 0); w = np.where(d < 999, 1 / (e + .15) ** 3, 0); S += w; Y += w * y
        return Y / S

    def roule(s, x, z):
        """la distance au bord de ce qui se roule (négative dedans) : la route, ses branches, les places"""
        u = s.place(s.voie, x, z); f = np.where(u[0] < 1e3, u[0] - demi(u[1]), 1e3); v = u[0] * u[3]
        for nom, l in s.branches.items():   # règle (Kiki, 24/12 : « jamais de bosse en face d'un croisement ») : seul le coin entre deux routes s'arrondit ; le bord d'en face continue tout droit
            d, i, _, q = s.place(l, x, z)[:4]; c = np.interp(i, np.arange(l.n), l.cote); f = fondre(f, d - l.demi, np.where(q > 0, *l.conges), lisse(-.6, .6, v * np.where(np.abs(c) > .9, np.sign(c), l.sens)))
        for nom, P in PLACES.items(): f = fondre(f, polygone(P, x, z), 3. if nom in ("quai", "parvis") else 1.)   # les autres ont un muret tout autour : ses pavés ne dépassent pas derrière lui
        return f

    def lire(s, G, x, z): return ndimage.map_coordinates(G, [np.asarray(z) - relief.GZ, np.asarray(x) - relief.GX], order=1, mode="nearest")
    def eau(s, x, z): return s.lire(s.W, np.asarray(x, float).ravel(), np.asarray(z, float).ravel())

    def hauteur(s, x, z, tout=False):
        x, z = np.asarray(x, float).ravel(), np.asarray(z, float).ravel()
        if len(x) > 20000: return paquets(lambda a, b: s.hauteur(a, b, tout), x, z)
        f = s.roule(x, z); T = s.lire(s.T, x, z).astype(float); k = f < 40; h = T.copy()
        if k.any(): Y = s.plat(x, z)[k]; haut = T[k] - Y; b = lisse(.7, 3.6 + np.clip(np.abs(haut) * .5, 0, 9), f[k]); h[k] = Y + haut * b - .04 * lisse(0, .5, f[k]) * lisse(3, 1, f[k])
        return (h, f, f, f) if tout else h
