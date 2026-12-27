"""Ce qui pousse sur l'île : bougainvillées, oliviers, cyprès, tamaris au port, figuiers de Barbarie, agaves, géraniums en pot, la vigne en paniers, les coussins de thym, l'herbe dorée. Tout est dessiné ici.
Une carte = un dessin tourné vers la caméra, en trois tons (0 sombre, 1/2 moyen, 1 clair) ; les couleurs sont dans PALETTE. Une plante qui fleurit a ses fleurs dans le ton clair.
    python atelier/grece_plantes.py image.png : la planche, à regarder"""
from concurrent.futures import ThreadPoolExecutor
import numpy as np
import planche
from grece_lumiere import NUIT, SOIR, SOL, selon, ton as eclat
from grece_trace import bruit, demi
from relief import lisse
from scipy.spatial import cKDTree
from voie_dessins import Toile

L, H = 2048, 1024
OLIVE, CYPRES, BOUGAIN, GERANIUM, GRASSE, DOREE, THYM, VERTE, CITRON = range(9)
C = lambda *t: [np.array(c, float) / 255 for c in t]
PALETTE = [*C((76, 92, 74), (128, 144, 108), (184, 196, 150)), *C((30, 60, 50), (54, 92, 62), (96, 130, 78)), *C((62, 92, 58), (198, 38, 118), (244, 108, 168)), *C((46, 88, 56), (96, 142, 74), (226, 60, 50)), *C((66, 102, 86), (116, 152, 116), (176, 200, 148)),
           *C((150, 120, 70), (206, 174, 108), (240, 216, 156)), *C((88, 98, 66), (134, 140, 92), (180, 176, 124)), *C((50, 92, 50), (94, 142, 66), (164, 194, 92)), *C((38, 82, 50), (84, 134, 64), (250, 208, 60))]
# nom : (x, y, largeur, hauteur dans la planche, largeur et hauteur en mètres d'une plante ordinaire, couleurs, de combien il passe devant ce qui le touche)
DESSINS = {"olivier1": (0, 0, 512, 416, 4.6, 3.74, OLIVE, .7), "olivier2": (512, 0, 512, 416, 4.8, 3.9, OLIVE, .7), "cypres1": (1024, 0, 120, 512, 1.75, 7.5, CYPRES, .3), "cypres2": (1144, 0, 136, 512, 2.1, 7.9, CYPRES, .3), "tamaris": (1280, 0, 448, 384, 4.8, 4.1, VERTE, .6), "palme": (1728, 0, 320, 320, 3.6, 3.6, OLIVE, .4),
           "bougain1": (0, 512, 256, 256, 1.5, 1.5, BOUGAIN, .5), "bougain2": (256, 512, 256, 256, 1.5, 1.5, BOUGAIN, .5), "bougain3": (512, 512, 256, 320, 1.4, 1.75, BOUGAIN, .5), "citronnier": (768, 512, 256, 256, 2.1, 2.1, CITRON, .4), "figuier": (1024, 512, 320, 256, 3.2, 2.56, VERTE, .5), "caprier": (1344, 512, 256, 144, 1.2, .68, VERTE, .1),
           "barbarie1": (1600, 384, 224, 224, 1.7, 1.7, GRASSE, .2), "barbarie2": (1824, 384, 224, 224, 1.9, 1.9, GRASSE, .2), "agave": (1600, 608, 256, 160, 1.6, 1., GRASSE, .1), "vigne1": (1344, 704, 256, 112, 1.35, .59, VERTE, .1), "vigne2": (1600, 768, 256, 112, 1.35, .59, VERTE, .1), "laurier": (1856, 608, 192, 224, 1.7, 1.98, GERANIUM, .3),
           "geranium1": (0, 832, 160, 160, .62, .62, GERANIUM, .05), "geranium2": (160, 832, 160, 160, .62, .62, GERANIUM, .05), "basilic": (320, 848, 128, 128, .42, .42, VERTE, .05), "thym1": (512, 848, 224, 112, .9, .45, THYM, .05), "thym2": (736, 848, 224, 112, .9, .45, THYM, .05), "epis": (960, 832, 224, 176, 1.1, .86, DOREE, .05), "genet": (1184, 832, 160, 160, 1.1, 1.1, THYM, .1)}
AU_SOL = ("thym", "genet", "epis", "caprier", "barbarie", "agave", "vigne")   # ce qui pousse au ras du sol
SOLEIL_GAUCHE = .35   # dans les dessins, la lumière vient d'en haut, un peu de la gauche


def olivier(g_, trous=6):
    """un olivier : une couronne ronde et trouée, des bouquets légers de feuilles étroites, argentées au soleil"""
    t = Toile(512, 416, g_); g = t.g; P = []
    for i in range(17): a = i * 2.4 + g.uniform(-.3, .3); r = np.sqrt((i + .5) / 17); P.append((256 + 182 * r * np.cos(a), 206 + 136 * r * np.sin(a) - 22 * abs(np.cos(a)) * r, g.uniform(48, 66) * (1.1 - .25 * r), g.uniform(36, 48) * (1.1 - .2 * r)))
    P.sort(key=lambda q: -q[1] * .6 + g.uniform(-40, 40)); t.feuillu(P, 17, 4.6, .62, .26, -.30, 12); return t


def cypres(g_, large):
    """un cyprès : une flamme sombre et serrée, faite de petits plumeaux qui montent ; son bas s'arrondit sur un tronc court"""
    l, h = int(120 + 16 * (large > 1)), 512; t = Toile(l, h, g_); g = t.g; prof = lambda y: (l / 2 - 5) * np.clip(np.sin(np.pi * np.clip((y + .015) / 1.015, 0, 1) ** .66), 0, 1) ** .58 * (1 - .28 * lisse(.55, 1, y)) * np.sqrt(1 - (1 - np.clip(y / .055, 0, 1)) ** 2); B = []
    t.tige([(l / 2, 0), (l / 2 + 1, 26), (l / 2, 60)], 6.5, 5.5, 0.); t.poly(np.r_[[(l / 2 - prof(y) * .84, 15 + y * (h - 33)) for y in np.linspace(0, 1, 90)], [(l / 2 + prof(y) * .84, 15 + y * (h - 33)) for y in np.linspace(1, 0, 90)]], 0.)
    for i in range(1500): y = g.random() ** .9; u = g.uniform(-1, 1); B.append((g.random() + .3 * (1 - abs(u)), y, u))
    for q, y, u in sorted(B): w = prof(y); x = l / 2 + u * w * .92; lum = -.75 * u + g.uniform(-.55, .55) + .25 * (y - .5); m = g.uniform(17, 34) * (.7 + .3 * w / (l / 2)); t.feuille(x, 13 + y * (h - 42), np.pi / 2 - u * .34 + g.uniform(-.14, .14), m, 7.5, 1. if lum > .52 else .5 if lum > -.18 else 0.)
    return t


def tamaris(g_):
    """un tamaris : une tête ébouriffée, faite de plumes fines qui retombent"""
    t = Toile(448, 384, g_); g = t.g; P = []
    for i in range(20): a = i * 2.4; r = np.sqrt((i + .5) / 20); P.append((224 + 158 * r * np.cos(a), 196 + 124 * r * np.sin(a), g.uniform(44, 60), g.uniform(34, 46)))
    for x, y, a, b in sorted(P, key=lambda q: -q[1] + g.uniform(-30, 30)):
        t.boule(x, y, a * .8, b * .8, 10, clair=9., sombre=-.05)
        for _ in range(64): q, r = g.uniform(0, 6.283), np.sqrt(g.random()); u, v = r * np.cos(q), r * np.sin(q); lum = .8 * v - .3 * u + g.uniform(-.25, .25); d = np.pi / 2 - u * 1.25 + g.uniform(-.35, .35); m = g.uniform(22, 38); t.tige([(x + a * u, y + b * v), (x + a * u + np.cos(d) * m * .6, y + b * v + np.sin(d) * m * .55), (x + a * u + np.cos(d) * m * 1.05 + 3 * u, y + b * v + np.sin(d) * m * .7)], 2.6, 1.1, 1. if lum > .25 else 0. if lum < -.38 else .5)
    return t


def palme(g_):
    """la tête d'un palmier : des palmes arquées dans toutes les directions, leurs folioles en peigne"""
    t = Toile(320, 320, g_); g = t.g; A = [(a + g.uniform(-.07, .07), k) for k, n, (b, c) in ((0, 6, (-.55, np.pi + .55)), (1, 7, (-.1, np.pi + .1)), (2, 6, (.35, np.pi - .35)), (2, 3, (-.35, np.pi + .35))) for a in np.linspace(b, c, n)]
    for a, k in A:
        l = g.uniform(132, 150); s = np.linspace(0, 1, 18); X, Z = 160 + np.cos(a) * l * s, 168 + np.sin(a) * l * s - (58 + 44 * abs(np.cos(a))) * s ** 2.2; T = (0., .5, 1.)[k]
        for i in range(3, 18):
            d = np.arctan2(Z[i] - Z[i - 1], X[i] - X[i - 1]); m = 30 * np.sin(np.pi * (.14 + .80 * s[i])) + 6
            for c in (-1, 1): t.feuille(X[i], Z[i], d + c * (.95 - .4 * s[i]), m, 4.2, T, -c * .4)
        t.tige(np.c_[X, Z][::4], 2.2, 1., 0. if k else .5)
    return t


def bougain(g_, tombe=False):
    """une bougainvillée : une masse de bractées roses, quelques feuilles vertes dedans et dessous, des rameaux qui s'échappent"""
    h = 320 if tombe else 256; t = Toile(256, h, g_); g = t.g; P = [(128 + 78 * np.cos(i * 2.4) * np.sqrt((i + .5) / 13), h * .56 + (h * .30) * np.sin(i * 2.4) * np.sqrt((i + .5) / 13), g.uniform(30, 44), g.uniform(26, 38)) for i in range(13)]
    for i in range(16 if not tombe else 22):
        a = g.uniform(0, 6.283) if not tombe else g.uniform(np.pi * 1.05, np.pi * 1.95); r = g.uniform(74, 108); x0, y0 = 128 + np.cos(a) * 52, h * .55 + np.sin(a) * h * .20; Q = t.tige([(x0, y0), (128 + np.cos(a) * r, h * .55 + np.sin(a) * r * h / 256 * .9), (128 + np.cos(a) * r * 1.08, h * .55 + np.sin(a) * r * h / 256 * .95 - 12)], 1.6, .9, 0.)
        for q in Q[4:]:
            if g.random() < .8: t.fleur(q[0] + g.uniform(-6, 6), q[1] + g.uniform(-5, 5), g.uniform(5, 8.5), .5 if g.random() < .6 else 1., .9, 3)
    for x, y, a, b in sorted(P, key=lambda q: -q[1] + g.uniform(-24, 24)):
        t.boule(x, y, a * .92, b * .92, 11, clair=9., sombre=9.)
        for _ in range(22): q, r = g.uniform(0, 6.283), np.sqrt(g.random()); t.feuille(x + a * r * np.cos(q), y + b * r * np.sin(q), g.uniform(0, 6.283), 15, 8, 0.)
        for _ in range(int(a * b / 15)):
            q, r = g.uniform(0, 6.283), np.sqrt(g.random()) * 1.04; u, v = r * np.cos(q), r * np.sin(q); lum = .8 * v - .35 * u + g.uniform(-.35, .35); t.fleur(x + a * u, y + b * v, g.uniform(5.5, 9), 1. if lum > .28 else .5, .92, 3)
        for _ in range(7): q, r = g.uniform(3.4, 6.), g.uniform(.4, .95); t.feuille(x + a * r * np.cos(q), y + b * r * np.sin(q), g.uniform(0, 6.283), 13, 7, 0.)
    return t


def citronnier(g_):
    t = Toile(256, 256, g_); g = t.g; P = [(128 + 72 * np.cos(i * 2.4) * np.sqrt((i + .5) / 12), 142 + 66 * np.sin(i * 2.4) * np.sqrt((i + .5) / 12), g.uniform(32, 44), g.uniform(26, 36)) for i in range(12)]; t.feuillu(sorted(P, key=lambda q: -q[1]), 15, 7, .85, hauts=False)
    for _ in range(34): q, r = g.uniform(0, 6.283), np.sqrt(g.random()) * .92; x, y = 128 + 96 * r * np.cos(q), 140 + 84 * r * np.sin(q); t.poly([(x + 5.2 * np.cos(v), y + 6.6 * np.sin(v)) for v in np.arange(10) * .628], 1.)
    return t


def figuier(g_): t = Toile(320, 256, g_); g = t.g; P = [(160 + 104 * np.cos(i * 2.4) * np.sqrt((i + .5) / 13), 128 + 80 * np.sin(i * 2.4) * np.sqrt((i + .5) / 13), g.uniform(36, 48), g.uniform(28, 38)) for i in range(13)]; t.feuillu(sorted(P, key=lambda q: -q[1]), 27, 19, .8); return t


def caprier(g_):
    """un câprier : un coussin de feuilles rondes, couché sur la pente"""
    t = Toile(256, 144, g_); g = t.g; P = [(128 + 84 * np.cos(i * 2.4) * np.sqrt((i + .5) / 13), 58 + 34 * np.sin(i * 2.4) * np.sqrt((i + .5) / 13), g.uniform(26, 38), g.uniform(20, 28)) for i in range(13)]; t.feuillu(sorted(P, key=lambda q: -q[1]), 13, 11, .85, sombre=-.25); t.pied(.16); return t


def barbarie(g_, n):
    """un figuier de Barbarie : des raquettes l'une sur l'autre, le bord clair, quelques fruits"""
    t = Toile(224, 224, g_); g = t.g; R = []
    def raquette(x, y, a, r, rang):
        cx, cy = x + np.cos(a) * r, y + np.sin(a) * r; R.append((rang + g.uniform(-.4, .4), cx, cy, a, r))
        if rang < n:
            for b in g.permutation([-.62, -.05, .6])[:2 if rang < 2 or g.random() < .5 else 1]: q = a + b + g.uniform(-.18, .18); raquette(cx + np.cos(a + b * .9) * r * .86, cy + np.sin(a + b * .9) * r * .86, np.clip(np.pi / 2 + (q - np.pi / 2) * .8, .5, np.pi - .5), r * g.uniform(.78, .92), rang + 1)
    for x, a in ((88, 1.85), (114, 1.5), (140, 1.25)): raquette(x + g.uniform(-5, 5), 4, a, g.uniform(20, 23.5), 0)
    w = np.linspace(0, 6.283, 25)
    for _, cx, cy, a, r in sorted(R, key=lambda q: q[0] * (1 if g.random() < .8 else -1)):
        E = lambda k, dx=0, dy=0: np.c_[cx + dx + k * (r * np.cos(w) * np.cos(a) - r * .70 * np.sin(w) * np.sin(a)), cy + dy + k * (r * np.cos(w) * np.sin(a) + r * .70 * np.sin(w) * np.cos(a))]; t.poly(E(1.), 0.); t.poly(E(.93, -.8, 1.2), 1.); t.poly(E(.88, .9, -1.4), .5)
        for _ in range(5): q, s = g.uniform(0, 6.283), g.uniform(.2, .65); t.fleur(cx + r * s * np.cos(q), cy + r * s * .8 * np.sin(q), 1.1, 0., 1, 1)
    return t


def agave(g_):
    t = Toile(256, 160, g_); g = t.g; F = [(u, g.random()) for u in np.linspace(-1, 1, 25)]
    for u, q in sorted(F, key=lambda e: -abs(e[0]) + .5 * e[1]): a = np.pi / 2 - u * 1.36; m = g.uniform(98, 122) * (1 + .12 * abs(u)); ton = 1. if u < -.1 and q > .35 else 0. if u > .45 or q < .22 else .5; t.feuille(128 + u * 14, 5, a, m, 19, ton, -u * .30); t.feuille(128 + u * 14 + 1.5, 5, a - .03, m * .94, 6, .5 if ton != .5 else 0., -u * .30)
    return t


def vigne(g_):
    """la vigne de l'île : ses sarments tressés en panier au ras du sol, à l'abri du vent"""
    t = Toile(256, 112, g_); g = t.g; v = np.linspace(0, 2 * np.pi, 40)[:-1]; t.poly([(128 + 104 * np.cos(q), 32 + (30 if np.sin(q) > 0 else 22) * np.sin(q)) for q in v], 0.)
    P = [(128 + 100 * u, 15 + 6 * g.random(), g.uniform(15, 21), g.uniform(10, 13)) for u in np.linspace(-1, 1, 14)] + [(128 + 98 * u, 34 + 5 * g.normal(), g.uniform(15, 22), g.uniform(11, 15)) for u in np.linspace(-1, 1, 12)] + [(128 + 84 * u, 46 + 24 * np.sqrt(1 - u * u * .9) * g.uniform(.5, 1.), g.uniform(17, 26), g.uniform(12, 18)) for u in np.linspace(-1, 1, 12)]; t.feuillu(sorted(P, key=lambda q: -q[1]), 13, 11, .85)
    for u in (-.72, -.2, .36, .66): x = 128 + 90 * u; h = 78 + 14 * g.random(); s = g.uniform(-9, 9); t.tige([(x, 60), (x + s * .4, h - 8), (x + s, h)], 2.6, 1.8, .5); [t.feuille(x + s * k, 60 + (h - 60) * k, 1.57 + c * 1.1, 13, 10, g.choice([.5, 1.])) for k, c in ((.45, -1), (.62, 1), (.85, -1), (1., .3))]
    return t


def laurier(g_):
    """un laurier-rose : des rameaux dressés, des feuilles longues et étroites, les fleurs par bouquets au bout"""
    t = Toile(192, 224, g_); g = t.g; [t.tige([(96 + u * 12, 2), (96 + u * 34, 70), (96 + u * 56, 150)], 2.4, 1.6, 0.) for u in (-1, -.5, 0, .5, 1)]
    P = [(96 + 54 * np.cos(i * 2.4) * np.sqrt((i + .5) / 15), 118 + 72 * np.sin(i * 2.4) * np.sqrt((i + .5) / 15), g.uniform(20, 28), g.uniform(24, 32)) for i in range(15)] + [(96 + u * 34, 36 + 6 * abs(u), 17, 20) for u in (-1, 0, 1)]
    for x, y, a, b in sorted(P, key=lambda q: -q[1] + g.uniform(-12, 12)):
        t.feuillu([(x, y, a, b)], 19, 4.6, .8, hauts=False, sombre=.02)
        for _ in range(2 if y > 48 else 0): q = g.uniform(.5, 2.64); u, v = x + a * .8 * np.cos(q), y + b * .86 * np.sin(q); [t.fleur(u + g.normal() * 5.5, v + g.normal() * 4.2, g.uniform(3.2, 4.6), 1., .92, 5) for _ in range(g.integers(5, 9))]
    return t


def geranium(g_):
    """un géranium : des feuilles rondes, et ses fleurs en boules au bout de tiges fines, à toutes les hauteurs"""
    t = Toile(160, 160, g_); g = t.g; P = [(80 + 44 * np.cos(i * 2.4) * np.sqrt((i + .5) / 11), 60 + 34 * np.sin(i * 2.4) * np.sqrt((i + .5) / 11), g.uniform(17, 24), g.uniform(15, 20)) for i in range(11)]; t.feuillu(sorted(P, key=lambda q: -q[1]), 12, 11, .9, hauts=False, sombre=-.02)
    for u in np.linspace(-1, 1, 11) + g.uniform(-.08, .08, 11): x = 80 + u * 54; y = 84 + g.uniform(-26, 34) * (1 - .55 * u * u) - 16 * u * u; t.tige([(80 + (x - 80) * .7, 50), (x, y - 8), (x, y)], 1., .9, 0.); [t.fleur(x + 6.5 * np.sqrt(r) * np.cos(q), y + 5.4 * np.sqrt(r) * np.sin(q), g.uniform(3., 4.2), 1., .95, 5) for r, q in zip(np.linspace(.1, 1, 9), np.arange(9) * 2.4)]
    return t


def boulotte(l, h, g_, feuille, w, serre=1.):   # un petit coussin rond : thym, basilic
    t = Toile(l, h, g_); g = t.g; P = [(l / 2 + l * .30 * np.cos(i * 2.4) * np.sqrt((i + .5) / 9), h * .40 + h * .20 * np.sin(i * 2.4) * np.sqrt((i + .5) / 9), l * g.uniform(.15, .21), h * g.uniform(.24, .32)) for i in range(9)]; t.feuillu(sorted(P, key=lambda q: -q[1]), feuille, w, serre); t.pied(.10); return t


def genet(g_):
    t = Toile(160, 160, g_); g = t.g; t.boule(80, 44, 46, 36, 7, clair=9., sombre=.1)
    for i in range(110): u = g.uniform(-1, 1); a = np.pi / 2 - u * .85; m = g.uniform(64, 138) * (1 - .46 * u * u); q = g.random(); t.tige([(80 + u * 22, 4), (80 + u * 22 + np.cos(a) * m * .5, 4 + np.sin(a) * m * .52), (80 + u * 22 + np.cos(a) * m, 4 + np.sin(a) * m * .92)], 1.5, .9, 1. if q > .72 else 0. if q < .3 else .5)
    return t


def epi(t, x, u, m, evase, taille=1.):
    """une tige qui se penche, et son épi, mince et barbu, qui retombe au bout"""
    g = t.g; a = np.pi / 2 - u * evase; b = a - u * .20; P = t.tige([(x, 2), (x + np.cos(a) * m * .5, 2 + np.sin(a) * m * .54), (x + np.cos(b) * m, 2 + np.sin(b) * m)], 1., .7, .5 if g.random() < .6 else 0.); p, d = P[-1], np.arctan2(*(P[-1] - P[-3])[::-1]); c = 1 if u > 0 else -1; n = int(g.integers(7, 10))
    for k in range(n): b = d - c * k * .045; p = p + 3.5 * taille * np.array([np.cos(b), np.sin(b)]); e = taille * (1 - .5 * abs(k / n - .35)); [t.feuille(*p, b + v * .40, 8.5 * e, 3. * e, 1. if v * c > 0 or k % 3 else .5) for v in (-1, 1)]
    t.feuille(*p, d - c * n * .045, 9 * taille, 2.4 * taille, 1.)


def epis(g_):
    """l'herbe dorée : une touffe de brins fins, et des épis minces au-dessus"""
    t = Toile(224, 176, g_); g = t.g; t.brins(150, 82, 142, 2, 34, 104, 2.6, (0., 0., .5, .5, 1.), .62, .6)
    for u in sorted(g.uniform(-1, 1, 34), key=lambda u: -abs(u) + g.uniform(-.6, .6)): epi(t, 112 + u * 24, u, g.uniform(84, 132) * (1 - .32 * u * u), .46)
    return t


FAIRE = {"olivier1": lambda: olivier(3), "olivier2": lambda: olivier(11), "cypres1": lambda: cypres(5, 1), "cypres2": lambda: cypres(8, 2), "tamaris": lambda: tamaris(4), "palme": lambda: palme(6), "bougain1": lambda: bougain(1), "bougain2": lambda: bougain(9), "bougain3": lambda: bougain(17, True), "citronnier": lambda: citronnier(2), "figuier": lambda: figuier(7), "caprier": lambda: caprier(5),
         "barbarie1": lambda: barbarie(3, 3), "barbarie2": lambda: barbarie(14, 3), "agave": lambda: agave(4), "vigne1": lambda: vigne(2), "vigne2": lambda: vigne(6), "laurier": lambda: laurier(8), "geranium1": lambda: geranium(1), "geranium2": lambda: geranium(5), "basilic": lambda: boulotte(128, 128, 3, 8, 5), "thym1": lambda: boulotte(224, 112, 5, 8, 3.2, .9), "thym2": lambda: boulotte(224, 112, 9, 8, 3.2, .9), "epis": lambda: epis(7), "genet": lambda: genet(6)}
_planche = None
def dessiner():
    """la planche entière : rouge le ton, vert la découpe ; la première ligne en haut"""
    global _planche
    if _planche is None:
        P = np.zeros((H, L, 2)); P[..., 0] = .5
        with ThreadPoolExecutor(4) as E: R = dict(zip(FAIRE, E.map(lambda f: f().image(), FAIRE.values())))
        for nom, a in R.items(): x, y, l, h = DESSINS[nom][:4]; assert a.shape[:2] == (h, l), (nom, a.shape); a[:, [0, -1], 1] = 0; a[[0], :, 1] = 0; P[y:y + h, x:x + l] = a
        _planche = P
    return _planche


def touffes():
    """touffes.webp : seize petites plantes au bord du chemin, déjà en couleurs (la première ligne en haut) : herbe dorée, épis, herbe sèche, thym, thym en fleur, coussin gris-vert, petites marguerites, cailloux ;
    puis les fleurs des champs : coquelicots (2), marguerites jaunes (2), lavande de mer, marguerites blanches, coquelicots et marguerites mêlés, herbe fraîche en fleur"""
    import cv2
    from scipy import ndimage
    def brins(g_, n, l0, l1, n_epis):
        t = Toile(256, 160, g_); g = t.g; t.brins(n, 60, 196, 1, l0, l1, 4.2, (0., .5, .5, 1.), .75, .6)
        for u in g.uniform(-1, 1, n_epis): epi(t, 128 + u * 44, u, g.uniform(l1 * .72, l1 * 1.02) * (1 - .24 * u * u), .60)
        return t
    def coussin(g_, fleurs=0, r=3.4, l=9, w=3.4):
        t = Toile(256, 160, g_); g = t.g; P = [(128 + 78 * np.cos(i * 2.4) * np.sqrt((i + .5) / 11), 58 + 32 * np.sin(i * 2.4) * np.sqrt((i + .5) / 11), g.uniform(28, 40), g.uniform(24, 34)) for i in range(11)]; t.feuillu(sorted(P, key=lambda q: -q[1]), l, w, .9, hauts=not fleurs); [t.fleur(128 + 96 * v * np.cos(q), 66 + 52 * v * np.sin(q), g.uniform(r * .8, r * 1.3), 1., .9, 5) for q, v in zip(g.uniform(-.3, 3.44, fleurs), np.sqrt(g.random(fleurs)))]; t.pied(.12); return t
    def champ(g_, n, haut, r, brin, coeur=False, plat=.8):   # de l'herbe fine, puis les fleurs à toutes les hauteurs, les plus basses devant
        t = Toile(256, 160, g_); g = t.g; t.brins(110, 54, 202, 1, haut * .35, haut * .78, 4.4, (0., .5, .5), .62, .5); F = []
        while len(F) < n:
            u = g.uniform(-1, 1); x, h = 128 + u * 102, haut * (1 - .42 * u * u) * g.uniform(.46, 1.)
            if all(np.hypot(x - a, (h - b) * 1.2) > r * 1.5 for a, b in F): F.append((x, h))
        for x, h in sorted(F, key=lambda q: -q[1]):
            t.tige([(128 + (x - 128) * .62, 3), (128 + (x - 128) * .80, h * .5), (x, h)], 1.2, .8, .5); k = r * g.uniform(.82, 1.2)
            if coeur: q = np.arange(18) * np.pi / 9; v = g.uniform(-.5, .5); e = k * (1 + .10 * np.cos(4 * q + v)); t.poly(np.c_[x + e * np.cos(q), h + e * plat * np.sin(q)], 1.); t.fleur(x + k * .06 * v, h - k * .14, k * .32, 0., .7, 5)   # un coquelicot : une coupe ronde, le cœur sombre
            else: t.fleur(x, h, k, 1., plat, brin)
        return t
    def cailloux(g_):
        t = Toile(256, 160, g_); g = t.g
        for x, r in ((70, 34), (182, 40), (126, 46), (100, 20), (160, 22)):
            a = np.arange(9) * .698 + g.uniform(-.2, .2, 9); q = r * g.uniform(.82, 1.1, 9); b, e = np.sin(a), 1 + 7 * (r > 30); P = np.c_[x + q * np.cos(a), np.where(b > 0, r * .5 + q * .72 * b, e + (r * .5 - e) * (1 + .92 * b))]; t.poly(P, 0.); t.poly(P * [.96, .92] + [x * .04 - 1.5, r * .10], .5); t.poly(np.c_[x - r * .14 + q * .62 * np.cos(a), r * .74 + q * .36 * np.sin(a)], 1.)
        return t
    D = (*C((168, 138, 84), (210, 180, 116), (242, 220, 162)),), (*C((160, 128, 76), (212, 178, 108), (246, 224, 166)),), (*C((158, 142, 102), (196, 180, 134), (226, 212, 170)),), (*C((92, 102, 70), (138, 144, 96), (182, 180, 128)),), (*C((94, 100, 78), (136, 140, 100), (190, 148, 194)),), (*C((104, 116, 96), (148, 160, 130), (196, 204, 174)),), (*C((78, 108, 60), (124, 152, 78), (252, 214, 84)),), (*C((128, 106, 92), (176, 150, 126), (216, 194, 166)),)
    rouge, jaune = (*C((86, 96, 58), (134, 152, 82), (224, 62, 40)),), (*C((92, 112, 52), (142, 164, 74), (252, 204, 56)),); D += rouge, rouge, jaune, jaune, (*C((90, 98, 84), (132, 142, 108), (178, 132, 206)),), (*C((96, 108, 70), (146, 158, 98), (252, 248, 236)),), jaune, (*C((88, 112, 54), (136, 164, 76), (250, 236, 170)),)
    P = np.zeros((1024, 1024, 4)); T = (brins(1, 90, 60, 128, 0), brins(2, 60, 50, 100, 26), brins(3, 120, 40, 92, 0), coussin(4), coussin(5, 90), coussin(6, 0, 3, 12, 6), coussin(7, 60, 4.4), cailloux(8),
                                            champ(11, 18, 112, 10.5, 4, True), champ(21, 13, 100, 11.5, 4, True), champ(12, 34, 92, 8., 7), champ(22, 26, 104, 7.2, 7), champ(13, 44, 100, 6.4, 5), champ(14, 34, 86, 7.4, 8), champ(15, 20, 84, 7.4, 7), champ(16, 26, 74, 5.2, 6))
    for i, (p, d) in enumerate(zip(T, D)):
        a = cv2.resize(p.image().astype("f4"), (256, 256), interpolation=cv2.INTER_AREA); q = a[..., :1]; w = .10; c = d[0] + (d[1] - d[0]) * lisse(.25 - w, .25 + w, q) + (d[2] - d[1]) * lisse(.75 - w, .75 + w, q); k = a[..., 1]; j = ndimage.distance_transform_edt(k < .5, return_distances=False, return_indices=True); c = c[tuple(j)]; k[:, [0, 1, -2, -1]] = 0; k[:2] = 0; y, x = i // 4 * 256, i % 4 * 256; P[y:y + 256, x:x + 256] = np.dstack([c, k])
    a, b = P[768:, 512:768], P[512:768, 256:512]; k = ndimage.binary_fill_holes((b[..., 3] > .5) & (b[..., 0] - b[..., 1] > .3)); P[768:, 512:768] = np.where(k[..., None], b, a)   # mêlés : des coquelicots parmi les marguerites
    return np.clip(np.round(P * 255), 0, 255).astype("u1")


TIGES = {"olivier": (2.05, .95, 3.74), "figuier": (1.42, .45, 2.56), "tamaris": (2.12, 1.35, 4.1), "citronnier": (.93, .62, 2.1), "palmier": (2., 3.35, 4.1), "cypres": (.86, 0., 7.6)}   # un arbre d'une pièce : la demi-largeur de son feuillage, où il commence, sa hauteur


class Murs:
    """les murs, et d'où on les voit : une carte regarde toujours la caméra ; plantée trop près derrière un mur, sa moitié passerait au travers, en petits bouts de feuilles"""
    def __init__(s, v):
        from grece_formes import bouge
        from grece_lumiere import Scene
        T = np.concatenate([c.coins()[0][c.T] for b in v.L if not bouge(b) for c in b.cartes if not c.fin]); T = T[np.linalg.norm(np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]), axis=1) > 1e-5]; s.S = Scene(T, np.full((len(T), 3), .5)); X, Z = v.R.chemin[:2]; s.E = np.c_[X, v.y(v.R.voie.place(X, Z)[1]) + 2.7, Z][:v.R.arrivee:2].astype(float); s.A = cKDTree(s.E[:, [0, 2]]); i = np.arange(0, 2 * len(s.E), 2); s.axe = np.c_[X[i + 12] - X[i], Z[i + 12] - Z[i]]; s.axe /= np.linalg.norm(s.axe, axis=1, keepdims=True); a = np.arange(24) * np.pi / 12; s.D = np.c_[np.cos(a), 0 * a, np.sin(a)].astype("f4")
    def devant(s, p, r, hauts):
        """le mur le plus proche, à moins de r mètres de l'axe d'une plante, à la hauteur de son feuillage, et qui passe entre elle et nous -> (sa distance, la direction qui s'en éloigne), ou rien"""
        e, j = s.A.query([p[0], p[2]], 16, distance_upper_bound=90.); j = j[e < 90]; O = np.repeat(np.array([[p[0], p[1] + h, p[2]] for h in hauts], "f4"), 24, 0); D = np.tile(s.D, (len(hauts), 1)); q = s.S.S.run(O, D, output=1); k = np.flatnonzero((q["primID"] >= 0) & (q["tfar"] < 2.5 * r))
        if not len(k) or not len(j): return None
        n = s.S.N[q["primID"][k]].astype(float); m = np.abs(n[:, 1]) < .5; k, n = k[m], n[m] * [1, 0, 1]; n /= np.linalg.norm(n, axis=1, keepdims=True); c = (n * D[k]).sum(1); n *= -np.sign(c)[:, None]; t = q["tfar"][k]; d = t * np.abs(c); H = O[k] + D[k] * t[:, None]
        m = (d < r) & ((((s.E[j] - H[:, None]) * n[:, None]).sum(-1) < -.2).mean(1) > .3); return (float(d[m].min()), n[m][d[m].argmin()]) if m.any() else None   # la moitié des yeux les plus proches, ou presque, sont de l'autre côté
    def cache(s, p, hauts):
        """la part des yeux les plus proches qui ne voient pas l'axe d'une plante : un mur passe vraiment entre elle et nous (le bord d'une fenêtre derrière elle, lui, ne cache rien)"""
        E = np.tile(s.E[s.A.query([p[0], p[2]], 16)[1]], (len(hauts), 1)); O = np.repeat([[p[0], p[1] + h, p[2]] for h in hauts], 16, 0); D = E - O; l = np.linalg.norm(D, axis=1); return float((s.S.S.run(O.astype("f4"), (D / l[:, None]).astype("f4"), query="DISTANCE") < l - .05).mean())
    def dedans(s, p):
        """cette plante est-elle dans une maison ? un toit au-dessus d'elle, vu par-dessous, et des murs vus de dos autour"""
        O = np.array(p, float) + [(0, .35, 0), (.3, .35, 0), (-.3, .35, 0), (0, .35, .3), (0, .35, -.3)]; q = s.S.S.run(O.astype("f4"), np.tile([[0, 1, 0]], (5, 1)).astype("f4"), output=1); k = (q["primID"] >= 0) & (q["tfar"] > 1.2) & (q["tfar"] < 6)
        if (k & (s.S.N[q["primID"]][:, 1] > 0)).sum() < 3: return False
        O = np.repeat(np.array(p, float) + [(0, h, 0) for h in (.5, 1., 1.5)], 24, 0); D = np.tile(s.D, (3, 1)); q = s.S.S.run(O.astype("f4"), D, output=1); return float(((q["primID"] >= 0) & (q["tfar"] < 25) & ((s.S.N[q["primID"]] * D).sum(1) > 0)).reshape(3, -1).mean(1).min()) > .1
    def libre(s, p, n, hauts): return float(s.S.S.run(np.array([[p[0], p[1] + h, p[2]] for h in hauts], "f4"), np.tile(np.asarray(n, "f4"), (len(hauts), 1)), query="DISTANCE").min())


def ajouter_lampes(scene, P, C, bouquets=None):
    """la lumière des lanternes sur une plante, en plus de celle du ciel ; C : par combien sa couleur est multipliée ; bouquets : les cartes entre lesquelles elle passe en douceur (sinon, une grappe était rose vif et sa voisine presque noire)"""
    if not scene.lampes: return C
    E = scene.feux(P, np.zeros_like(P), boule=True)
    if bouquets is not None: A = cKDTree(P[bouquets]); D = A.sparse_distance_matrix(A, 1.5, output_type="coo_matrix"); q = D.row != D.col; i, j, w = D.row[q], D.col[q], np.exp(-(D.data[q] / .7) ** 2); F = E[bouquets]; S, n = F.copy(), np.ones(len(F)); np.add.at(S, i, w[:, None] * F[j]); np.add.at(n, i, w); E[bouquets] = S / n[:, None]
    k = E.any(1); C = np.array(np.broadcast_to(C, (len(P), 3))); C[k] = eclat(-np.log(1 - np.minimum(.905 * C[k], .985) ** 2.2) / 1.35 + E[k]); return np.minimum(C, 1.1)


class Jardin:
    """tout ce qui est planté : les cartes, les troncs (dans une maison à part, éclairés comme le reste), et des feuilles éparses pour les ombres"""
    def __init__(s, rue): s.v, s.R, s.g = rue, rue.R, np.random.default_rng(77); s.K, s.O, s.touffe, s.B, s.pied, s.murs, s.branches, s.tiges = [], {}, [], [], None, Murs(rue), [], {}   # B : pour chaque carte, sa sorte de plante ; None : elle grimpe sur un mur ; tiges : le numéro de sa plante, et sa place le long de la tige
    def carte(s, nom, x, y, z, l, a, ton=(1, 1, 1), ombre=12, miroir=None, biais=None):
        """un dessin planté en (x, y, z), large de l, haut de a ; ombre : combien de feuilles l'imitent pour la lumière"""
        d = DESSINS[nom]; g = s.g; s.B.append(s.pied); s.K.append((nom, x, y, z, l, a, np.array(ton, float) * g.uniform(.95, 1.05), d[7] * l / d[4] if biais is None else biais, g.random() < .5 if miroir is None else miroir))
        if ombre:
            q = g.standard_normal((ombre, 3)); q /= np.linalg.norm(q, axis=1)[:, None]; c = np.array([x, y + a * .54, z]) + q * np.sqrt(g.random((ombre, 1))) * [l * .40, a * .40, l * .40]; u = g.standard_normal((ombre, 3)); w = np.cross(u, g.standard_normal((ombre, 3))); r = min(l, a) * .16 * np.sqrt(20 / max(ombre, 6)); u = u / np.linalg.norm(u, axis=1)[:, None] * r; w = w / np.linalg.norm(w, axis=1)[:, None] * r
            s.O[len(s.K) - 1] = np.stack([c - u - w, c + u - w, c + w * 1.2], 1)
    def tronc(s, x, z, L, r, ton, n=5): b = s.v.poser((0, 0), (1, 0), (x, z)); b.rue_y = None; b.piece("tube", [np.array(p, float) for p in L], r, np.array(ton), n=n); return b
    def branche(s, sorte, o, k, r, ton, ligne):
        """une branche ou un petit tronc dont le bout se perd dans les feuilles ; ligne(a, serre) : ses points, s'il faut la tourner de a ou la resserrer (grece_ordre.branches)"""
        s.branches.append((s.tronc(*o, ligne(0., 1.), r, ton), sorte, o, k, r, ligne))
    def planter(s, sorte, x, y, z, k=1., ton=None, chaux=False):
        """une plante à sa place ; k : sa taille (pour un pot : la largeur du feuillage, en mètres) ; chaux : un tronc bien rond, blanchi jusqu'à une ligne nette sous les branches, comme sur un quai"""
        g = s.g; T = (1, 1, 1) if ton is None else ton; a = g.uniform(0, 6.283); c = np.cos(a), np.sin(a); s.pied = sorte
        if sorte in TIGES: x, y, z, k = s.reculer(sorte, x, y, z, k)
        if sorte == "geranium": s.carte(f"geranium{g.integers(1, 3)}", x, y - .10 * k, z, k * 1.25, k * 1.25, T, 4)
        elif sorte == "basilic": s.carte("basilic", x, y - .08 * k, z, k * 1.05, k * 1.05, T, 4)
        elif sorte == "agave": s.carte("agave", x, y - .06, z, 1.6 * k, 1.0 * k, T, 10)
        elif sorte == "barbarie":
            s.carte(f"barbarie{g.integers(1, 3)}", x, y - .10, z, 1.9 * k, 1.9 * k, T, 14); u, w = x + c[0] * .7 * k, z + c[1] * .7 * k; h, h2 = (float(s.v.sol([p, q])[0]) for p, q in ((x, z), (u, w)))
            s.carte(f"barbarie{g.integers(1, 3)}", u, y - .12 + (h2 - h if abs(y - h) < .3 else 0), w, 1.35 * k, 1.35 * k, np.array(T) * .97, 8)   # la seconde a son propre pied : sur un talus, elle flottait ou s'enterrait d'un demi-mètre
        elif sorte in ("thym", "genet", "epis", "laurier"): n = "thym" + str(g.integers(1, 3)) if sorte == "thym" else sorte; d = DESSINS[n]; s.carte(n, x, y - .06 * k, z, d[4] * k, d[5] * k, T, 6 if sorte != "epis" else 0)
        elif sorte == "vigne": s.carte(f"vigne{g.integers(1, 3)}", x, y - .06, z, 1.35 * k, .59 * k, T, 5)
        elif sorte == "cypres": n = f"cypres{g.integers(1, 3)}"; d = DESSINS[n]; s.carte(n, x, y - .12, z, d[4] * k, d[5] * k * g.uniform(.9, 1.1), T, 40)
        elif sorte == "caprier": s.carte("caprier", x, y - .06 * k, z, 1.2 * k, .68 * k, T, 5)
        elif sorte == "citronnier": s.carte("citronnier", x, y + .62 * k, z, 2.1 * k, 2.1 * k, T, 24); s.branche(sorte, (x, z), k, [.07 * k, .055 * k, .03 * k], (.42, .34, .27), lambda t, e: [(x, y - .3, z), (x + .04, y + .6 * k * e, z), (x - .02, y + 1.3 * k * e, z)])
        elif sorte in ("olivier", "figuier", "tamaris"):
            d = DESSINS[sorte + ("1" if sorte == "olivier" else "")]; haut = {"olivier": .95, "figuier": .45, "tamaris": 1.35}[sorte] * k; nom = lambda: sorte + str(g.integers(1, 3)) if sorte == "olivier" else sorte; E = {"olivier": (.55, .50, .43), "figuier": (.58, .55, .50), "tamaris": (.62, .56, .50)}[sorte]
            s.carte(nom(), x, y + haut, z, d[4] * k, d[5] * k, T, 44)
            for i in range(2): q = a + i * 2.6; s.carte(nom(), x + np.cos(q) * d[4] * .26 * k, y + haut * g.uniform(.8, 1.15), z + np.sin(q) * d[4] * .26 * k, d[4] * .62 * k, d[5] * .62 * k, np.array(T) * g.uniform(.94, 1.04), 12)
            p = np.array([x, y, z], float); m = p + [c[0] * .16 * k, haut * .62, c[1] * .16 * k]; r = {"olivier": .20, "figuier": .11, "tamaris": .17}[sorte] * k
            if not chaux: s.tronc(x, z, [p - [0, .4, 0], p + [c[1] * .06 * k, haut * .3, -c[0] * .06 * k], m], [r * 1.35, r, r * .85], E)
            else: q = p + (m - p) * [.62, .78, .62]; b = s.tronc(x, z, [p - [0, .03, 0], q, m, m + (m - q) * .35], np.array([1.3, 1., .95, .4]) * .185 * k, E, 10); b.pleins = [(P, N, np.full((3, 3), (.965, .965, .955)) if i < 20 else C) for i, (P, N, C) in enumerate(b.pleins)]   # blanc d'un seul trait, vingt longues faces : la lumière se prend à leurs coins, de petites faces se verraient
            for i in range(3): s.branche(sorte, (x, z), k, [r * .7, r * .5, r * .25], E, lambda t, e, q=a + i * 2.1, u=np.array([1., 0, 1.]) * k: [m - [0, .05, 0], m + u * [np.cos(q + t) * e, 0, np.sin(q + t) * e] * .45 + [0, .55 * k, 0], m + u * [np.cos(q + t) * e, 0, np.sin(q + t) * e] * .95 + [0, 1.35 * k, 0]])
        elif sorte == "palmier":
            h = 5.2 * k; q = np.array([c[0], 0, c[1]]) * .5 * k; P = [np.array([x, y - .4, z]) + q * t * t + [0, (h + .4) * t, 0] for t in (0, .12, .35, .6, .85, 1.)]; s.tronc(x, z, P, [.27 * k, .19 * k, .155 * k, .145 * k, .15 * k, .19 * k], (.55, .46, .36)); u = P[-1]; s.carte("palme", u[0], u[1] - 1.85 * k, u[2], 4.1 * k, 4.1 * k, T, 26, biais=.7)
        elif sorte == "bougainvillier":   # contre un mur, ou sur un tronc : des bouquets qui se chevauchent, le plus haut au milieu
            s.branche(sorte, (x, z), k, [.05, .04, .03], (.45, .37, .30), lambda t, e: [(x, y - .3, z), *((x + c[0] * d + np.cos(a + t) * l, y + h * k, z + c[1] * d + np.sin(a + t) * l) for d, l, h in ((.10, .2 * k * (1 - e), .24), (0, .55 * k * (1 - e), .5)))])   # il se penche vers son premier bouquet
            for i in range(int(4 + 1.6 * k)): q = i * 2.4 + a; r = np.sqrt((i + .4) / (4 + 1.6 * k)) * .42 * k; w = g.uniform(1.05, 1.45) * (.6 + .16 * k); s.carte(f"bougain{g.integers(1, 3)}", x + np.cos(q) * r, y + k * .60 - .5 * w + .30 * k * np.sin(i * 1.9), z + np.sin(q) * r, w, w, T, 10)
        elif sorte == "hampe":   # un agave en fleur : au milieu de ses feuilles, un mât de quatre mètres et ses plateaux de fleurs, de plus en plus petits vers le haut
            h = 4.3 * k; q = np.array([c[0], 0, c[1]]) * .10 * k; p = np.array([x, y - .2, z]); at = lambda t: p + q * t * t * 3 + [0, (h + .2) * t, 0]; s.tronc(x, z, [at(t) for t in (0, .35, .7, 1.)], [.075 * k, .06 * k, .045 * k, .02 * k], (.56, .56, .37)); s.carte("agave", x, y - .06, z, 1.75 * k, 1.1 * k, T, 10)
            for i in range(10): t = .50 + .052 * i; w = (.74 - .055 * i) * k; r = (.46 - .040 * i) * k; o = at(t) + [np.cos(a + i * 2.4) * r, 0, np.sin(a + i * 2.4) * r]; s.tronc(x, z, [at(t - .035), o], [.018 * k, .014 * k], (.56, .56, .37)); s.carte(f"thym{1 + i % 2}", *o - [0, w * .10, 0], w, w * .42, (1.12, 1.16, .62), 3, biais=.12)
        else: raise KeyError(sorte)
    def grimper(s, P, ton=None, w=1.2):
        """une bougainvillée qui suit une ligne de points (le dessus d'une porte, le haut d'un mur)"""
        g = s.g; T = (1, 1, 1) if ton is None else ton; s.pied = None; P = np.asarray(P, float); D, U, _, C, gx, gz = s.R.place_axe(P[:, 0], P[:, 2]); place = D - C * (demi(U) - 1.6)   # jusqu'à la ligne du cycliste
        plante = len(s.K)
        for i, p in enumerate(P):
            s.tiges[len(s.K)] = plante, i; q = w * g.uniform(.8, 1.2); m = max(0., 1.12 + .62 * q - place[i]); r = min(m, .25); q -= (m - r) / .62; x, z = p[0] + gx[i] * r, p[2] + gz[i] * r   # dans une ruelle étroite, elle se serre contre son mur, puis se fait plus petite : rien au-dessus de la route
            s.carte("bougain3" if g.random() < .4 else f"bougain{g.integers(1, 3)}", x, p[1] - q * .55, z, q, q * (1.2 if g.random() < .4 else 1), np.array(T) * g.uniform(.95, 1.05), 9, biais=.45)

    # ---- la lumière, le paquet ----
    def ombres(s): return np.concatenate(list(s.O.values())).astype("f4")
    def reculer(s, sorte, x, y, z, k):
        """un arbre trop près d'un mur qui le cache s'en éloigne tout entier, ou il est un peu plus petit"""
        l, bas, haut = TIGES[sorte]; sol = lambda: float(s.v.sol([x, z])[0]); pose = abs(y - sol()) < .06; k0 = k
        for _ in range(2):
            h = [(bas + haut * q) * k for q in (.15, .35, .6, .85)]; q = s.murs.devant((x, y, z), l * k, h)
            if q is None or l * k - q[0] < .03: break
            u = min(l * k - q[0], max(0., s.murs.libre((x, y, z), q[1], h) - .3), 1.2); x, z, k = x + q[1][0] * u, z + q[1][2] * u, max(.6 * k0, min(k, (q[0] + u) / l))
        return x, sol() if pose else y, z, k
    def degager(s):
        """une plante basse trop près d'un mur qui la cache : chaque carte s'en écarte de sa demi-largeur, ou rapetisse (une plante en pot ne quitte pas son pot, ni une branche son arbre), et elle ne s'avance plus vers nous ; coincé entre deux murs, un bouquet s'en va -> combien"""
        n, parties = 0, set()
        for i, (nom, x, y, z, l, a, ton, biais, miroir) in enumerate(s.K):
            if s.B[i] is None and s.murs.cache((x, y, z), [a * q for q in (.15, .35, .6, .85)]) < .3: continue   # rien ne la cache : le bord d'une fenêtre, derrière elle, passait pour un mur devant elle, et des bouquets partaient pour rien ; « serrer » s'occupe de sa façade
            x0, z0, l0 = x, z, l; loin, petit = (.12, .7) if s.B[i] in ("geranium", "basilic", "agave") else (.35, .8) if s.B[i] in TIGES else (.5, .55) if s.B[i] is None else (.8, .55)
            for _ in range(2):
                h = [a * q for q in (.15, .35, .6, .85)]; q = s.murs.devant((x, y, z), l * .44 + biais, h); manque = l * .44 - q[0] if q else 0.
                if manque < .03 or s.B[i] in ("palmier", "cypres", "citronnier"): break
                u = min(manque, max(0., s.murs.libre((x, y, z), q[1], h) - .15), loin); e = max(l0 * petit / l, min(1., 1 - (manque - u) / (l * .44))); x, z, l, a = x + q[1][0] * u, z + q[1][2] * u, l * e, a * e
            if q is None and l == l0 and x == x0: continue
            n += l != l0 or x != x0; s.K[i] = nom, x, y, z, l, a, ton, min(biais, max(.02, q[0] - l * .44 + .04)) if q else biais, miroir
            if i in s.O: s.O[i] = s.O[i] + np.array([x - x0, 0, z - z0])
            if s.B[i] in ("bougainvillier", None) and (q := s.murs.devant((x, y, z), l * .44, [a * h for h in (.15, .35, .6, .85)])) and l * .44 - q[0] > .08: parties.add(i)
        s.oter(parties); return n
    def serrer(s, S, planche):
        """une plante basse, ou en pot, ou une bougainvillée tout près d'un mur ou d'un rocher : sa carte, tournée vers nous, y entrait par le côté et s'arrêtait d'un trait droit. Elle s'en écarte de ce qu'il faut (à peine, dans un pot), sinon elle est un peu plus petite ; plantée dans l'épaisseur d'un muret, elle s'en va. Une grimpante reste d'un seul tenant : une fleur de plus dans chaque trou, sinon c'étaient des boules le long du tronc, ou un bouquet tout seul sur un mur -> combien"""
        place = {"geranium": (.12, .7), "basilic": (.12, .7), "agave": (.12, .7), "laurier": (.35, .8), "vigne": (.8, .55), "barbarie": (.5, .7), "thym": (.6, .6), "genet": (.6, .6), "epis": (.6, .6), "caprier": (.6, .6), "bougainvillier": (.4, .7), None: (.4, .6)}; larges, parties, H = {}, set(), np.array([.12, .28, .4, .5, .62, .78])
        from grece_formes import bouge
        from grece_lumiere import Scene
        facades = np.concatenate([q for b in s.v.L if not bouge(b) for q in [c.coins()[0][c.T] for c in b.cartes] + ([b.tri("dessins")[0]] if b.dessins else [])]); facades = facades[np.linalg.norm(np.cross(facades[:, 1] - facades[:, 0], facades[:, 2] - facades[:, 0]), axis=1) > 1e-5]; facades = Scene(facades, np.full((len(facades), 3), .5)).S   # avec les vitres, les portes et les volets, sans les troncs
        def large(nom):   # à six hauteurs, jusqu'où va le dessin, de chaque côté de son milieu
            if nom not in larges: x, y, l, h = DESSINS[nom][:4]; larges[nom] = np.array([np.abs(np.flatnonzero(r) / l - .5).max() if r.any() else 0. for r in (planche[y:y + h, x:x + l, 1] > .46)[(h * (1 - H)).astype(int)]])
            return larges[nom]
        def ajuster(i):   # -> 1 si elle a bougé
            nom, x, y, z, l, a, ton, biais, miroir = s.K[i]; loin, petit = place[s.B[i]]; fleur = s.B[i] in (None, "bougainvillier"); d = s.murs.axe[np.maximum(int(s.murs.A.query([x, z])[1]) - np.array([1, 2, 4, 7]), 0)]; f = np.tile(np.repeat(np.c_[d[:, 0], 0 * d[:, 0], d[:, 1]], 6, 0), (2, 1)); d = np.c_[-d[:, 1], 0 * d[:, 0], d[:, 0]]; D = np.repeat(np.r_[d, -d], 6, 0); p0 = np.array([x, y, z]); sol = lambda: float(s.v.sol([x, z])[0]); h0 = sol(); pot = fleur or s.B[i] in ("geranium", "basilic") or y - h0 > .08; bord = np.tile(H < .2, 8) & (pot and not fleur)   # le bord de son propre pot n'est pas un mur
            def cotes():   # ce qui coupe une fleur entrée dans un creux de fenêtre, c'est la vitre ou la porte, ou la façade entre elle et nous
                O = np.tile(np.c_[np.full(6, x), y + H * a, np.full(6, z)], (8, 1)); run = lambda O, D: (facades if fleur else S).run(O.astype("f4"), D.astype("f4"), query="DISTANCE"); t = run(O, D)
                if fleur: vide = run(O, -f); t = np.minimum(t, np.min([np.where(vide > q, run(O - q * f, D), 99.) for q in (.3, .6)], 0))
                return np.where(bord, 99., t).reshape(2, 4, 6)
            manque = lambda t: (np.tile(large(nom) * l, 8).reshape(t.shape) - t).max(2)   # de chaque côté : ce qui entre dans le mur ou, au-dessous de zéro, la place qui reste
            t = cotes(); q = manque(t); l0, a0 = l, a
            if q.max() < .015: return 0
            if not pot and t[:, :, 1:4].min((1, 2)).sum() < .55: parties.add(i); return 0
            for _ in range(3 if fleur else 1):
                c, k = np.unravel_index(q.argmax(), q.shape); m = -D[(c * 4 + k) * 6]; u = min(q[c, k] + .02, loin, max(0., -q[1 - c].max()))
                if fleur: e, v, _, o, gx, gz = (float(w[0]) for w in s.R.place_axe(x, z)); w = -(m[0] * gx + m[2] * gz); u = min(u, max(0., e - o * (demi(v) - 1.6) - 1.12 - .62 * l) / w) if w > .1 else u   # jamais au-dessus du cycliste
                elif not pot: u = min(u, max(0., float(s.R.roule(np.array([x]), np.array([z]))[0]) - .45 * l))   # jamais sur la route
                x, z = x + m[0] * u, z + m[2] * u; loin -= u; q = manque(cotes()); e = max(petit * l0 / l, 1 - 2 * max(0., q.max()) / l); y += .55 * a * (1 - e) * fleur; l, a = l * e, a * e
                if e > .999 or not fleur: break
                q = manque(cotes())
                if q.max() < .015: break
            y += (sol() - h0) * (not pot); s.K[i] = nom, x, y, z, l, a, ton, biais, miroir
            if i in s.O: s.O[i] = np.array([x, y + .54 * a, z]) + (s.O[i] - p0 - [0, .54 * a0, 0]) * l / l0   # son ombre avec elle, à sa taille
            return 1
        n = sum(ajuster(i) for i, b in enumerate(s.B) if b in place); s.oter(parties); L = sorted(s.tiges, key=s.tiges.get)
        for i, j in zip(L, L[1:]):   # deux bouquets voisins d'une même plante : pas plus de quatre dixièmes de leurs largeurs entre leurs milieux
            A, B = s.K[i], s.K[j]; p, q = (np.array(k[1:6], float) for k in (A, B)); d = (q - p)[:3] + [0, (q[4] - p[4]) / 2, 0]; m = int(np.ceil(np.linalg.norm(d) / (.38 * (p[3] + q[3])) - .08)) if s.tiges[i][0] == s.tiges[j][0] else 1
            for t in np.arange(1, m) / max(m, 1): e = len(s.K); s.K.append((B[0], *(p + (q - p) * t), A[6], A[7] + (B[7] - A[7]) * t, not A[8])); s.B.append(None); s.tiges[e] = s.tiges[i][0], s.tiges[i][1] + t; i in s.O and s.O.update({e: s.O[i] + (q - p)[:3] * t}); n += 1 + 0 * ajuster(e)
        return n + len(parties)
    def oter(s, parties):
        reste = [i for i in range(len(s.K)) if i not in parties]; s.O, s.tiges = ({j: d[i] for j, i in enumerate(reste) if i in d} for d in (s.O, s.tiges)); s.K, s.B = [s.K[i] for i in reste], [s.B[i] for i in reste]
        if hasattr(s, "pose"): s.pose = s.pose[reste]   # la pente de chacune part avec elle (avant le 26/12, 3 700 plantes penchaient comme leur voisine)
    def recoller(s, L):
        """une carte se dessine un peu en avant de sa place (son biais), pour ne pas être tranchée par ce qu'elle touche ; mais par le creux d'une fenêtre, au coin d'un mur ou au travers, un bout de fleur s'y montrait tout seul, détaché de sa plante. Vue de la route, tous les deux mètres, de 2 à 40 mètres avant elle, chaque carte garde le plus grand biais sans morceau détaché ; et un bouquet à cheval sur un mur, dont on ne verrait jamais que des bouts, s'en va -> (biais changés, bouquets ôtés)"""
        import grece_formes, grece_lumiere
        from scipy import ndimage
        T, C = grece_formes.triangles(L)[:2]; S = grece_lumiere.Scene(T, C).S; planche, vides = dessiner(), {}; s.serrees = s.serrer(S, planche); plat = np.zeros((3, 3, 3), int); plat[1] = 1; n = 25; biais = lambda K: np.array([s.K[i][7] for i in K])
        avance = lambda b: (b * 1.35 + .03)[:, None]   # au bord de l'image, le biais compte davantage : il se prend le long de l'axe de la caméra
        def regarder(k, reculs, n):   # par œil, puis par carte et par point du dessin (n sur n) : sa distance, et celle du premier mur (0 : hors de l'image). Une carte est tournée comme l'image, pas vers notre œil : au bord de l'image, un de ses côtés vient bien plus près de nous que l'autre
            P, l, a, w = np.array([s.K[i][1:4] for i in k], float), *(np.array([s.K[i][j] for i in k], float) for j in (4, 5)), np.array([-1 if s.K[i][8] else 1 for i in k]); j = s.murs.A.query(P[:, [0, 2]])[1]; x, h = (q.ravel() for q in np.meshgrid((np.arange(n) + .5) / n - .5, (np.arange(n) + .5) / n))
            for r_ in reculs:
                i = np.maximum(j - r_, 0); E, d = s.murs.E[i], s.murs.axe[i]; e = (P - E)[:, [0, 2]]; dehors = (e * d).sum(1) < .62 * np.linalg.norm(e, axis=1); Q = np.repeat(P[:, None], n * n, 1); X = x * (l * w)[:, None]; Q[..., 0] += -d[:, 1:] * X; Q[..., 2] += d[:, :1] * X; Q[..., 1] += h * a[:, None]
                D = Q - E[:, None]; r = np.linalg.norm(D, axis=2); t = S.run(np.repeat(E, n * n, 0).astype("f4"), (D / r[..., None]).reshape(-1, 3).astype("f4"), query="DISTANCE").reshape(r.shape); t[dehors] = 0; yield r, t
        def dessin(nom):   # ce qui n'est pas vide, de bas en haut
            if nom not in vides: x, y, l, h = DESSINS[nom][:4]; v = planche[y:y + h, x:x + l, 1] > .46; vides[nom] = np.array([[v[j * h // n:(j + 1) * h // n, i * l // n:(i + 1) * l // n].mean() > .15 for i in range(n)] for j in range(n)])[::-1].ravel()
            return vides[nom]
        def morceaux(v): q, m = ndimage.label(v.reshape(-1, n, n), plat); return q, np.bincount(q.ravel(), minlength=m + 1)
        garde = np.full(len(s.K), 9.); essais = (9., .45, .3, .2, .12, .06, .02); K = np.array([i for i, q in enumerate(s.K) if q[7] > .05]); b = biais(K); doute = np.zeros(len(K), bool)
        for r, t in regarder(K, (1, 2, 3, 4, 5, 7, 9, 13, 19), 9): doute |= ((t > r - avance(b)) & (t < r - .01)).any(1)
        K, b = K[doute], b[doute]; D = np.stack([dessin(s.K[i][0]) for i in K])
        for r, t in regarder(K, range(1, 21), n):
            vrai = (t > r - .01) & D
            for e, moins in zip(essais, (*essais[1:], .02)): q, aire = morceaux((t > r - avance(np.minimum(b, e))) & D); aire[np.unique(q[vrai.reshape(q.shape)])] = 0; aire[0] = 0; faux = (aire[q] > 0).any((1, 2)); garde[K] = np.where(faux & (garde[K] >= e), moins, garde[K])
        change = [i for i, q in enumerate(s.K) if garde[i] < q[7]]
        for i in change: q = list(s.K[i]); q[7] = float(garde[i]); s.K[i] = tuple(q)
        K = np.array([i for i, q in enumerate(s.B) if q in ("bougainvillier", "caprier", "thym", None)]); b = biais(K); doute = np.zeros(len(K), bool)
        for r, t in regarder(K, (1, 2, 3, 4, 5, 7, 9, 13), 9): c = t <= r - avance(b); doute |= (c & (t > r - avance(b) - .3)).any(1) & (~c & (t < r + .3)).any(1)
        K, b = K[doute], b[doute]; D = np.stack([dessin(s.K[i][0]) for i in K]); perce, vu = np.zeros(len(K), bool), np.zeros(len(K))
        for r, t in regarder(K, range(1, 14), n):   # un morceau qui s'arrête en plein sur la face d'un mur
            v = (t > r - avance(b)) & D; q, aire = morceaux(v); c = np.pad((D & ~v & (t > r - avance(b) - .15)).reshape(q.shape), ((0, 0), (1, 1), (1, 1))); bord = (q > 0) & (t < r + .15).reshape(q.shape) & (c[:, :-2, 1:-1] | c[:, 2:, 1:-1] | c[:, 1:-1, :-2] | c[:, 1:-1, 2:]); touche = np.zeros(len(aire), bool); touche[np.unique(q[bord])] = True; touche[0] = False
            perce |= touche[q].any((1, 2)); vu = np.maximum(vu, v.sum(1) / D.sum(1))
        parties = set(K[perce & (vu < .35)]); s.oter(parties); ecartees, otees = s.derriere(regarder, dessin, avance, n); s.suivre_la_pente(regarder, dessin, avance, n); return len(change), len(parties) + otees, ecartees
    def derriere(s, regarder, dessin, avance, n):
        """une plante derrière un mur (son pied nous est caché) dont un côté passe au travers : elle s'éloigne de la route, en suivant le sol, jusqu'à ne plus dépasser ; faute de place, elle s'en va -> (écartées, ôtées)"""
        K = np.array([i for i, q in enumerate(s.B) if q in ("vigne", "bougainvillier", "laurier", "genet", "thym", "epis", "caprier", "barbarie", None)]); axe = np.abs(np.tile((np.arange(n) + .5) / n - .5, n)) < .13
        def perce(K):
            b, D, mal = np.array([s.K[i][7] for i in K]), np.stack([dessin(s.K[i][0]) for i in K]), np.zeros(len(K), bool)
            for r, t in regarder(K, range(1, 9), n):
                v = (t > r - avance(b)) & D; c = np.pad((D & ~v & (t > r - avance(b) - .15)).reshape(-1, n, n), ((0, 0), (1, 1), (1, 1))); bord = v.reshape(c.shape[0], n, n) & (t < r + .15).reshape(-1, n, n) & (c[:, :-2, 1:-1] | c[:, 2:, 1:-1] | c[:, 1:-1, :-2] | c[:, 1:-1, 2:])
                mal |= bord.any((1, 2)) & ((v & axe).sum(1) < .25 * (D & axe).sum(1)) & (v.sum(1) > .006 * D.sum(1))
            return mal
        K = K[perce(K)]; n0 = len(K); X, Z = (np.array([s.K[i][j] for i in K], float) for j in (1, 3)); gx, gz = s.R.place_axe(X, Z)[4:6]; base = {i: (s.K[i], s.O.get(i)) for i in K}; ici = {i: float(s.v.sol([x, z])[0]) for i, x, z in zip(K, X, Z)}; libre = {i: s.murs.libre(s.K[i][1:4], (g, 0, h), [.2, .5]) for i, g, h in zip(K, gx, gz)}; vers = {i: np.array([g, 0, h]) for i, g, h in zip(K, gx, gz)}
        for loin in (.2, .4, .6, .8, 1., 1.3):
            for i in K: (nom, x, y, z, *q), o = base[i]; u = min(loin, max(0., libre[i] - .2)); d = vers[i] * u; d[1] = float(s.v.sol([x + d[0], z + d[2]])[0]) - ici[i]; s.K[i] = (nom, x + d[0], y + d[1], z + d[2], *q); s.O.update({i: o + d} if o is not None else {})
            K = K[perce(K)]
            if not len(K): break
        s.oter(set(K)); return n0 - len(K), len(K)
    def pente(s, x, z):
        """de combien le sol monte vers l'est et vers le sud ; une plante basse n'en suit qu'un tiers quand c'est raide (règle de Kiki : ni coupée droit par le sol, ni couchée en traînée) -> (de combien elle penche, à quel point c'est un talus : 0 à 1)"""
        x, z = np.asarray(x, float), np.asarray(z, float); h = lambda a, b: s.v.sol(np.c_[x + a, z + b]); g = np.c_[h(.4, 0) - h(-.4, 0), h(0, .4) - h(0, -.4)] / .8; g *= np.minimum(1, .9 / np.maximum(np.hypot(*g.T), 1e-6))[:, None]; k = np.clip((np.hypot(*g.T) - .12) / .3, 0, 1); return g * (1 - .7 * k[:, None]), k
    def suivre_la_pente(s, regarder, dessin, avance, n):
        """les plantes basses posées sur le sol : elles penchent, et passent devant lui ; jamais devant un mur"""
        s.pose = np.zeros((len(s.K), 2)); K = np.flatnonzero(np.isin(s.B, AU_SOL)); X = np.array([s.K[i][1:4] for i in K], float); m = np.abs(s.v.sol(X[:, [0, 2]]) - X[:, 1]) < .3; K, X = K[m], X[m]; g, k = s.pente(X[:, 0], X[:, 2]); s.pose[K] = g   # une plante en pot, elle, reste droite
        for i, e in zip(K, k):
            nom, x, y, z, l, a, ton, b, miroir = s.K[i]; rond = s.B[i] in ("thym", "caprier", "vigne"); s.K[i] = nom, x, y - .09 * e * a, z, l * (1 - .12 * e * rond), a * (1 + .2 * e * rond), ton, max(b, l * (.10 + .45 * e)), miroir
        b = np.array([s.K[i][7] for i in K]); doute = np.zeros(len(K), bool)
        for r, t in regarder(K, (1, 2, 3, 4, 5, 7, 9, 13), 9): doute |= ((t > r - avance(b)) & (t < r - .01)).any(1)
        K, b = K[doute], b[doute]; D = np.stack([dessin(s.K[i][0]) for i in K]); garde = b.copy()
        for r, t in regarder(K, range(1, 14), n):
            for e in (.6, .4, .25, .15, .08, .03): f = (((t > r - avance(garde)) & (t < r - .01) & D).sum(1) > .02 * D.sum(1)) & (garde > e); garde = np.where(f, e, garde)
        for i, e in zip(K, garde): q = list(s.K[i]); q[7] = float(e); s.K[i] = tuple(q)
        s.sur_pente = int((k > .5).sum())
    def eclairer(s, scene):
        """la lumière de chaque carte : au soleil, ou à l'ombre d'un mur (bleutée)"""
        P = np.array([k[1:4] for k in s.K]); l, a = np.array([k[4:6] for k in s.K]).T; v = np.zeros(len(P)); B = np.cross(SOL, [0, 1., 0]); B /= np.linalg.norm(B)
        for u, w in ((0, .62), (.28, .5), (-.28, .5), (0, .85), (0, .3)): Q = P + np.c_[0 * a, a * w, 0 * a] + SOL * (.62 * np.maximum(l, a * .6))[:, None] + B * (u * l)[:, None]; v += scene.libre(Q.astype("f4"), np.broadcast_to(SOL.astype("f4"), Q.shape)) / 5
        ombre, plein = np.array(selon(((.56, .63, .80), (1., 1., 1.)), ((.60, .55, .70), (1.06, .88, .72)), ((.152, .215, .410), (.318, .425, .690)))); paille = lambda m: np.where(np.asarray(m)[:, None], (.93, 1., 1.16), 1.) if NUIT else 1.   # la nuit, une herbe dorée devient grise et bleue, comme la terre
        if SOIR: plein = np.where(np.array([DESSINS[k[0]][6] == DOREE for k in s.K])[:, None], (1., .93, .88), plein)   # une herbe déjà dorée virait à l'orange vif
        if SOIR: ombre = np.where(np.array([DESSINS[k[0]][6] == OLIVE for k in s.K])[:, None], (.585, .583, .592), ombre)   # dans l'ombre mauve, un olivier n'avait plus rien de vert : gris souris
        au_sol = np.array(selon([.70, .74, .80], [.68, .61, .69], [.216, .285, .475])); s.ton = np.array([k[6] for k in s.K]) * ajouter_lampes(scene, P + np.c_[0 * a, a * .5, 0 * a], (np.where(np.isin(s.B, AU_SOL)[:, None], au_sol, ombre) * (1 - v[:, None]) + plein * v[:, None]) * paille([DESSINS[k[0]][6] == DOREE for k in s.K]), np.flatnonzero([k[0].startswith("bougain") for k in s.K]))   # au ras du sol, l'ombre est claire comme lui : sinon, une plante basse y ressemble à une pierre bleue
        T = np.array(s.touffe, float).reshape(-1, 6); v = np.mean([scene.libre((T[:, :3] + np.outer(T[:, 4] * h, [0, 1, 0]) + SOL * (.35 * T[:, 3:4])).astype("f4"), np.broadcast_to(SOL.astype("f4"), (len(T), 3))) for h in (.35, .75)], 0)[:, None]   # les petites touffes aussi
        plein = np.where(T[:, 5:] < 3, (1., .93, .88), (1.06, .88, .72)) if SOIR else plein if not SOIR and selon(0, 0, 1) else 1.; s.ton_touffes = ajouter_lampes(scene, T[:, :3] + [0, .2, 0], (au_sol * (1 - v) + plein * v) * paille(T[:, 5] < 3))
        g, k = s.pente(T[:, 0], T[:, 2]); l, u = T[:, 3], s.v.R.voie.place(T[:, 0], T[:, 2])[1]; b = np.minimum(l * (.10 + .5 * k), .5); P = T[:, :3] + np.outer(T[:, 4] * .5, [0, 1, 0])
        for d in (2, 5, 9, 15, 28, 45):   # une touffe passe devant le sol, jamais devant un mur
            w = np.maximum(u - d, 0); c = s.v.axe(w)[0]; D = np.c_[c[:, 0], s.v.y(w) + 2.9, c[:, 1]] - P; D /= np.linalg.norm(D, axis=1, keepdims=True); r = scene.socle.S.run(P.astype("f4"), D.astype("f4"), output=1); b = np.where(r["primID"] >= scene.sol, np.clip(r["tfar"] - .06, 0, b), b)
        s.pose_touffes = np.c_[g, b]; T[:, 1] -= .15 * np.hypot(*g.T) / (1 - .7 * k) * k * l; s.touffe = [tuple(t) for t in T]
    def pieds(s, I, x0, z0, pas):
        """une ombre douce au pied de tout ce qui pousse, sur l'image du sol : sans elle, un buisson a l'air posé par-dessus ; du côté opposé au soleil, plus longue le soir"""
        n, m = I.shape[:2]; F = np.zeros((n, m), "f4"); P = np.array([(k[1], k[2], k[3], k[4], k[5]) for k, b in zip(s.K, s.B) if b not in (None, "geranium", "basilic", "palmier", "hampe")], float); P = P[np.abs(s.v.sol(P[:, [0, 2]]) - P[:, 1]) < .35]; T = np.array(s.touffe, float).reshape(-1, 6); e = -SOL[[0, 2]] / np.hypot(*SOL[[0, 2]]); long = selon(.24, .62, .40)
        L = np.r_[np.c_[P[:, [0, 2]], P[:, 3] * .43, np.minimum(P[:, 4], 1.2), np.interp(P[:, 3], [.6, 2.4], [.44, .27])], np.c_[T[:, [0, 2]], T[:, 3] * .40, T[:, 4], np.full(len(T), .24)]]; L = L[(L[:, 0] > x0 - 3) & (L[:, 0] < x0 + m * pas + 3) & (L[:, 1] > z0 - 3) & (L[:, 1] < z0 + n * pas + 3)]
        for x, z, r, h, f in L:
            a, b = r + h * long * .5, r * .72; cx, cz = x + e[0] * h * long * .62, z + e[1] * h * long * .62; q = 1.9 * a; i0, i1, j0, j1 = max(0, int((cz - q - z0) / pas)), min(n, int((cz + q - z0) / pas) + 2), max(0, int((cx - q - x0) / pas)), min(m, int((cx + q - x0) / pas) + 2)
            if i0 >= i1 or j0 >= j1: continue
            X, Z = x0 + (np.arange(j0, j1) + .5) * pas - cx, (z0 + (np.arange(i0, i1) + .5) * pas - cz)[:, None]; d = ((X * e[0] + Z * e[1]) / a) ** 2 + ((-X * e[1] + Z * e[0]) / b) ** 2; F[i0:i1, j0:j1] = np.maximum(F[i0:i1, j0:j1], f * np.exp(-1.5 * d ** 1.4))
        return I * (1 - F[..., None] * np.array([1., .90, .70]))
    def emballer(s, paquet, morceau):
        """les cartes de ce morceau : le jeu les range à chaque image, de la plus proche à la plus lointaine ; une petite plante ne se dessine que de près"""
        from emballage import octets
        coins, semis = {}, {}; f = lambda v: paquet.tableau(np.array(v, "f4")); g = paquet.pres(np.array([(k[1], k[3]) for k in s.K])); alea = np.random.default_rng(7)   # g : la distance à ce qu'on roule dans ce morceau
        P, F, U, G, B, Q, I, deb, ray, garde, points = [], [], [], [], [], [], [], [0], [], [], []; k = 0; planche_ = dessiner()
        for i, (nom, x, y, z, l, a, _, biais, miroir) in enumerate(s.K):
            loin = max(60, 350 * max(l, a))   # tant qu'elle fait plus de deux points à l'écran
            if g[i] > loin + 36: continue
            X, Y, L_, H_, _, _, genre, _ = DESSINS[nom]
            if nom not in coins:
                q = coins[nom] = contour(planche_, X, Y, L_, H_, 4 if max(l, a) < 1.2 else 8); u, v = q[1:-1] - q[0], q[2:] - q[0]; e = np.abs(u[:, 0] * v[:, 1] - u[:, 1] * v[:, 0]); t = alea.choice(len(e), 16, p=e / e.sum()); w = alea.dirichlet([1, 1, 1], 16); semis[nom] = q[0] + u[t] * w[:, :1] + v[t] * w[:, 1:2]
            q = coins[nom]; m = len(q); off, sem = (np.c_[(o[:, 0] - .5) * l * (-1 if miroir else 1), o[:, 1] * a] for o in (q, semis[nom])); points.append(sem); P.append(np.tile((x, y, z), (m, 1))); F.append(off); U.append(np.c_[(X + q[:, 0] * L_) / L, 1 - (Y + (1 - q[:, 1]) * H_) / H]); G.append(np.tile(s.ton[i], (m, 1))); B.append(np.full((m, 1), biais)); Q.append(np.tile((*s.pose[i], genre), (m, 1))); I += [v for j in range(1, m - 1) for v in (k, k + j, k + j + 1)]; k += m; deb.append(len(I)); ray.append(np.hypot(*off.T).max()); garde.append((x, y, z, loin, biais))
        A = {n: np.concatenate(v).astype("f4") for n, v in zip(("position", "offset", "uv", "pigment", "bias", "pose"), (P, F, U, G, B, Q))}; E = np.array(garde); c = E[:, :3]
        paquet.bouquets[len(paquet.mailles)] = c, np.array(points), E[:, 3], E[:, 4], np.array(ray); paquet.boites[len(paquet.mailles)] = None; paquet.compte["feuilles"] = len(I) // 3
        paquet.mailles.append({"matiere": "feuilles", "ordre": -2, "a": paquet.attributs(A), "i": paquet.tableau(np.array(I, "u2" if k < 65536 else "u4")), "cartes": {"x": f(c[:, 0]), "y": f(c[:, 1]), "z": f(c[:, 2]), "r": f(ray), "deb": paquet.tableau(np.array(deb, "u4"))}})
        T = np.array(s.touffe).reshape(-1, 6); m = paquet.pres(T[:, [0, 2]]) < 66; T, ton, pose = T[m], s.ton_touffes[m], s.pose_touffes[m]; n = len(T); r4 = lambda v: np.repeat(v, 4, 0)
        if n: paquet.maille("touffes", 0, {"position": r4(T[:, :3]), "aC": np.c_[np.tile([[-.5, 0], [.5, 0], [.5, 1], [-.5, 1]], (n, 1)), r4(T[:, 5:])], "aS": r4(T[:, 3:5]), "aP": r4(pose), "aL": r4(np.uint8(np.clip(np.c_[ton, np.ones(n)] * 200, 0, 255)))}, np.arange(n)[:, None, None] * 4 + np.array([[0, 1, 2], [0, 2, 3]]), portee=58)


def contour(P, x, y, l, h, cotes=8):
    """au plus près du dessin : un polygone de quatre ou huit côtés, en parts de sa case (0 à 1, y vers le haut)"""
    V = P[y:y + h, x:x + l, 1] > .24; j, i = np.nonzero(V); p = np.c_[np.r_[i, i + 1, i, i + 1] / l, 1 - np.r_[j, j, j + 1, j + 1] / h]; (a, b), (c, d) = p.min(0), p.max(0); Q = np.array([(a, b), (c, b), (c, d), (a, d)])
    for w in np.radians([35, 145, 215, 325]) if cotes > 4 else ():
        n = np.array([np.cos(w), np.sin(w)]); m = (p @ n).max(); e = Q @ n - m; R = []
        for k in range(len(Q)):
            u, v = e[k], e[(k + 1) % len(Q)]
            if u <= 0: R.append(Q[k])
            if u * v < 0: R.append(Q[k] + (Q[(k + 1) % len(Q)] - Q[k]) * u / (u - v))
        Q = np.array(R)
    return Q


if __name__ == "__main__":
    import sys, time
    from PIL import Image
    t = time.time(); P = dessiner(); I = np.full((H, L, 3), (.62, .78, .90))
    for nom, (x, y, l, h, *_, g, _) in DESSINS.items(): a = P[y:y + h, x:x + l]; q = a[..., 0]; c = np.where(q[..., None] < .25, PALETTE[g * 3], np.where(q[..., None] < .75, PALETTE[g * 3 + 1], PALETTE[g * 3 + 2])); k = (a[..., 1] > .46)[..., None]; I[y:y + h, x:x + l] = np.where(k, c, I[y:y + h, x:x + l])
    Image.fromarray((I * 255).astype("u1")).save(sys.argv[1]); print(round(time.time() - t, 1), "s")
