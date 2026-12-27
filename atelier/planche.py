"""Les dessins des feuillages (feuilles.webp) : rouge = le ton (0 sombre, 1/2 moyen, 1 clair), vert = la découpe. Les couleurs sont dans PALETTE.
Les arbres d'ici sont dessinés par ce fichier : une cime est faite de boules de feuillage, de la plus lointaine à la plus proche, chacune
claire en haut, sombre dessous, au bord feuillu. Les sapins et les buissons viennent de atelier/dessins.png ; les herbes et la fougère, de herbes.py."""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage

ICI = Path(__file__).resolve().parent; L, H, SUR = 2048, 1024, 2   # SUR : dessiné deux fois plus fin, puis réduit
# nom : (x, y, largeur, hauteur dans la planche, largeur et hauteur en mètres pour un arbre ordinaire, couleurs)
DESSINS = {"chene1": (0, 0, 480, 512, 9.4, 10, 0), "chene2": (480, 0, 480, 512, 9.4, 10, 0), "hetre": (960, 0, 340, 512, 7.6, 11.5, 7), "tilleul": (1300, 0, 330, 512, 6.6, 10.2, 0), "bouleau1": (1630, 0, 209, 512, 4.3, 10.6, 8), "bouleau2": (1839, 0, 209, 512, 4.3, 10.6, 8),
           "sapin1": (0, 512, 340, 512, 5.6, 9.4, 1), "sapin2": (340, 512, 340, 512, 5.6, 9.4, 1), "sapin3": (680, 512, 340, 512, 5.6, 9.4, 1),
           "herbe": (1024, 512, 256, 256, 1, .78, 2), "haute": (1280, 512, 256, 256, 1, .78, 3), "fleurs": (1536, 512, 256, 256, 1, .78, 4), "basse": (1792, 512, 256, 256, 1, .7, 2),
           "buisson1": (1024, 768, 256, 256, 1, .8, 5), "buisson2": (1280, 768, 256, 256, 1, .8, 5), "buisson3": (1536, 768, 256, 256, 1, .8, 5), "fougere": (1792, 768, 256, 256, 1, .8, 6)}


def teinte(r, v, b): return [r / 255 * .77 + .1219, v / 255 * .77 + .13455, b / 255 * .77 + .1012]
PALETTE = [teinte(*c) for c in ((36, 77, 69), (82, 130, 62), (170, 196, 76), (23, 61, 64), (44, 104, 87), (118, 166, 68), (88, 122, 64), (116, 146, 66), (156, 176, 76), (124, 136, 64), (152, 156, 70), (186, 178, 84),   # chêne et tilleul, sapin, herbe, herbe haute
                                (88, 122, 64), (114, 144, 66), (252, 243, 208), (34, 76, 66), (74, 120, 62), (142, 172, 72), (22, 60, 58), (42, 92, 66), (94, 136, 66), (44, 86, 62), (98, 142, 58), (184, 202, 82), (66, 106, 62), (126, 160, 68), (202, 210, 104))]   # fleurs, buisson, fougère, hêtre, bouleau


def festons(t, h, pointe=.75):
    """un bord feuillu : des bosses inégales, creusées en pointe entre elles ; t en nombre de bosses"""
    t = t + .33 * np.sin(t * 1.7 + h.uniform(0, 6)) + .21 * np.sin(t * 3.1 + h.uniform(0, 6)); g = np.abs(np.sin(np.pi * t)) ** pointe; return g * (.75 + .25 * np.sin(t * 2.3 + h.uniform(0, 6)))


def boule(T, A, cx, cy, rx, ry, h, feuille, tombe=0., clair=.24, sombre=-.34):
    """une boule de feuillage, en pixels fins (y vers le bas) ; feuille : la taille d'un bouquet de feuilles ; tombe : le bord du bas pend"""
    m = 1.35; y0, y1, x0, x1 = (int(np.clip(v, 0, k)) for v, k in ((cy - ry * m, A.shape[0]), (cy + ry * m, A.shape[0]), (cx - rx * m, A.shape[1]), (cx + rx * m, A.shape[1])))
    if y1 <= y0 or x1 <= x0: return
    Y, X = np.mgrid[y0:y1, x0:x1]; u, v = (X - cx) / rx, (cy - Y) / ry; r, w = np.hypot(u, v), np.arctan2(v, u); per = (rx + ry) * np.pi; n = max(5, round(per / feuille)); k = feuille / ((rx + ry) / 2)
    bord = 1 - .38 * k + .62 * k * festons(w / (2 * np.pi) * n + 50, h) + .06 * np.sin(2 * w + h.uniform(0, 6)) + .05 * np.sin(3 * w + h.uniform(0, 6))
    if tombe: bord += tombe * np.clip(-v, 0, 1) * festons(X / feuille * 1.1 + 9, h, 1.3)
    F = T[y0:y1, x0:x1]; pres = (r < bord + .5 * k) & (v > -.5) & (F > .75); F[pres] = .5   # ce qui est juste derrière elle s'assombrit : les boules se détachent
    dans = r < bord; p, q = X / feuille, k * (rx + ry) / 2 / ry; t = v * .92 - u * .24 + .16 * np.sin(u * 2.6 + h.uniform(0, 6))
    haut, bas = t - .62 * q * festons(p * .8, h) > clair, t + .55 * q * (festons(p * .75 + 5, h) - .5) < sombre
    for _ in range(int(3 + 2 * rx * ry / feuille ** 2 / 9)):   # quelques bouquets de feuilles plus clairs, sous la lumière
        a, b, s = h.uniform(-.75, .7), h.uniform(-.55, .2), h.uniform(.5, .95) * feuille; e = np.hypot((X - cx - a * rx) / s, (cy - Y - b * ry) / (s * .55)); z = np.arctan2(cy - Y - b * ry, X - cx - a * rx); haut |= (e < .7 + .45 * festons(z / 6.283 * 6 + 20, h)) & ~bas & (cy - Y - b * ry > -.25 * s)
    ton = np.where(haut, 1., np.where(bas, 0., .5)); T[y0:y1, x0:x1][dans] = ton[dans]; A[y0:y1, x0:x1][dans] = 1


def cime(larg, haut, boules, graine, feuille=15, tombe=0., trous=0):
    """boules : (x, y, rx, ry) en parts de la case, y vers le haut ; dessinées dans l'ordre"""
    h = np.random.default_rng(graine); T, A = np.full((haut * SUR, larg * SUR), .5), np.zeros((haut * SUR, larg * SUR))
    for x, y, a, b in boules: boule(T, A, x * larg * SUR, (1 - y) * haut * SUR, a * larg * SUR, b * haut * SUR, h, feuille * SUR * h.uniform(.85, 1.2), tombe)
    for _ in range(trous):   # le ciel entre les feuilles
        x, y, a, b = boules[h.integers(len(boules))]; w = h.uniform(0, 6.283); cx, cy, s = (x + a * .8 * np.cos(w)) * larg * SUR, (1 - y - b * .8 * np.sin(w)) * haut * SUR, h.uniform(.18, .4) * feuille * SUR; a0, b0 = max(0, int(cy - 2 * s)), max(0, int(cx - 2 * s)); j, i = np.mgrid[a0:min(A.shape[0], int(cy + 2 * s) + 1), b0:min(A.shape[1], int(cx + 2 * s) + 1)]; A[a0:a0 + j.shape[0], b0:b0 + j.shape[1]][np.hypot((i - cx) / 1.5, j - cy) < s * (.8 + .3 * np.sin(5 * np.arctan2(j - cy, i - cx)))] = 0
    return T, A


def reduire(T, A):
    i = ndimage.distance_transform_edt(A < .5, return_distances=False, return_indices=True); T = T[tuple(i)]; p = lambda q: q.reshape(q.shape[0] // SUR, SUR, q.shape[1] // SUR, SUR).mean((1, 3)); return np.dstack([p(T), p(ndimage.gaussian_filter(A, SUR * .45))])


def bouquets(graine, centre, rayon, n, taille, aplat=.72, bas=.35):
    """des boules dans un ovale : le fond et les bords d'abord, puis celles de devant, un peu plus bas ; le haut reste au soleil"""
    h = np.random.default_rng(graine); cx, cy = centre; rx, ry = rayon; L = []
    for i in range(n):   # la couronne
        w = 2 * np.pi * (i + h.uniform(-.25, .25)) / n + .3; k = 1 - bas * max(0, -np.sin(w)); L.append((cx + rx * .7 * np.cos(w), cy + ry * .68 * np.sin(w) * k, taille * h.uniform(.8, 1.1), taille * aplat * h.uniform(.8, 1.1)))
    L.sort(key=lambda b: -b[1]); M = [(cx + rx * h.uniform(-.42, .42), cy + ry * (.42 - .8 * (i + .5) / (n * .7)), taille * h.uniform(.85, 1.15), taille * aplat * h.uniform(.85, 1.1)) for i in range(int(n * .7))]; return L + M


def bouleau(graine):
    """étroit, léger : un fuseau de petits bouquets qui pendent, serrés autour du tronc, avec du ciel au bord"""
    h = np.random.default_rng(graine); large = lambda y: .4 * np.sin(np.pi * np.clip((.98 - y) / .74, .03, 1) ** .8) ** .7; B = [(.5 + h.uniform(-.06, .06), y, large(y) * .62, .07) for y in (.38, .48, .58, .68, .77, .85)]
    for i in range(19): y = .93 - .64 * (i / 18) ** .95; x = (.78 if i % 2 else -.78) * h.uniform(.55, 1.05) if i % 5 else h.uniform(-.25, .25); B.append((.5 + large(y) * x, y + h.uniform(-.012, .012), h.uniform(.15, .22), h.uniform(.036, .052)))
    return cime(209, 512, B, graine, 10, .5, 7)


def arbres():
    """le chêne : large, de gros bouquets étagés ; le hêtre : haut, en dôme ; le tilleul : un œuf serré ; le bouleau"""
    F = {"chene1": lambda: cime(480, 512, bouquets(3, (.5, .6), (.44, .35), 9, .17), 11, 17), "chene2": lambda: cime(480, 512, [(.5, .8, .2, .13)] + bouquets(8, (.48, .57), (.42, .33), 10, .15) + [(.78, .5, .15, .1)], 12, 16),
         "hetre": lambda: cime(340, 512, [(.5, .89, .2, .08)] + bouquets(21, (.5, .57), (.42, .4), 12, .19, .54, .15), 13, 13), "tilleul": lambda: cime(330, 512, [(.5, .87, .22, .1)] + bouquets(34, (.49, .58), (.38, .36), 11, .2, .52, .1), 14, 14),
         "bouleau1": lambda: bouleau(41), "bouleau2": lambda: bouleau(57)}
    with ThreadPoolExecutor(4) as E: return dict(zip(F, E.map(lambda f: reduire(*f()), F.values())))


def planche():
    P = np.zeros((H, L, 2)); P[..., 0] = .5; V = np.array(Image.open(ICI / "dessins.png").convert("RGB")).astype(float)[..., :2] / 255
    for nom, a in arbres().items(): x, y, l, h = DESSINS[nom][:4]; P[y:y + h, x:x + l] = a
    P[512:, 0:1020], P[512:, 1024:] = V[512:, 0:1020], V[512:, 1024:]
    import herbes   # ici seulement : il se sert de ce fichier
    for nom, a in herbes.planche_herbes().items(): x, y, l, h = DESSINS[nom][:4]; P[y:y + h, x:x + l] = a
    return P


def image(P):
    """prête pour le jeu : à l'envers (la première ligne en bas)"""
    a = np.clip(np.round(P[::-1] * 255), 0, 255).astype("u1"); return np.dstack([a, np.zeros(a.shape[:2], "u1")])
