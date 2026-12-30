"""La flore de la voie verte, en plus de celle du petit col : 5 arbres et 20 buissons et herbes, dessinés par ce fichier dans une seconde moitié de la planche (de 1024 à 2048 points de haut).
Kiki, 23/12 : « l'impression de rouler avec des buissons identiques pendant une minute ». Chaque plante a sa silhouette, son feuillage, sa façon de sortir de terre. Trois tons, comme
planche.py : 0 sombre, 1/2 moyen, 1 clair (blanc pour ce qui fleurit : FLEURI).      python atelier/voie_dessins.py image.png : la planche, à regarder"""
from concurrent.futures import ThreadPoolExecutor
import cv2
import numpy as np
from PIL import Image, ImageDraw
import planche
from planche import SUR, bouquets, boule, reduire, teinte

HAUT = 2048
# nom : (x, y, largeur, hauteur dans la planche, largeur et hauteur en mètres pour une plante ordinaire, couleurs)
DESSINS = {"peuplier1": (0, 1024, 250, 512, 5.4, 11.06, 8), "peuplier2": (250, 1024, 250, 512, 5.4, 11.06, 8), "frene": (500, 1024, 430, 512, 8.8, 10.48, 7), "saule": (930, 1024, 480, 512, 10., 10.67, 8), "aulne": (1410, 1024, 320, 512, 6., 9.6, 0),
           "baliveau1": (1730, 1024, 159, 512, 1, 3.22, 7), "baliveau2": (1889, 1024, 159, 512, 1, 3.22, 8),
           "epicea1": (0, 512, 170, 512, 3.9, 11.75, 0), "epicea2": (170, 512, 170, 512, 3.9, 11.75, 0),   # à la place d'un sapin du petit col
           "aubepine1": (0, 1536, 256, 256, 1, 1, 1), "aubepine2": (256, 1536, 256, 256, 1, 1, 1), "genet": (512, 1536, 256, 256, 1, 1, 1), "sureau": (768, 1536, 256, 256, 1, 1, 1), "noisetier1": (1024, 1536, 256, 256, 1, 1, 7), "noisetier2": (1280, 1536, 256, 256, 1, 1, 0), "osier": (1536, 1536, 256, 256, 1, 1, 8), "houx": (1792, 1536, 256, 256, 1, 1, 6),
           "ronce1": (0, 1792, 320, 160, 1, .5, 5), "ronce2": (320, 1792, 320, 160, 1, .5, 5), "ortie": (640, 1792, 320, 160, 1, .5, 5), "epis": (960, 1792, 256, 256, 1, 1, 3), "roseau": (1216, 1792, 256, 256, 1, 1, 3), "ombelle": (1472, 1792, 256, 256, 1, 1, 4), "bouton": (1728, 1792, 240, 128, 1, .533, 4), "fougere2": (1728, 1920, 240, 128, 1, .533, 6), "fougere3": (1792, 768, 240, 128, 1, .533, 6), "ortie2": (1792, 896, 256, 128, 1, .5, 5),   # à la place de la fougère du petit col
           "sec": (0, 1952, 320, 96, 1, .3, 3), "tapis": (320, 1952, 320, 96, 1, .3, 6), "pervenche": (640, 1952, 320, 96, 1, .3, 1), "lierre": (1968, 1792, 80, 256, 1, 3.2, 6)}   # sec : des herbes sèches couchées ; tapis : du lierre au sol ; lierre : celui qui monte le long des troncs
FLEURI = [teinte(48, 92, 66), teinte(104, 148, 74), teinte(255, 251, 236)]


class Toile:
    """une case où l'on dessine : en points, x vers la droite, y vers le haut"""
    def __init__(s, l, h, graine): s.l, s.h, s.g = l, h, np.random.default_rng(graine); s.T, s.A = np.full((h * SUR, l * SUR), .5), np.zeros((h * SUR, l * SUR)); s.im = None
    def fin(s):   # ce qui est dessiné au trait rejoint le reste
        if s.im: s.T, s.A = np.asarray(s.im[0], float) / 254, np.asarray(s.im[1], float) / 255; s.im = None
        return s
    def boule(s, x, y, a, b, feuille, **k): s.fin(); s.T, s.A = np.array(s.T), np.array(s.A); boule(s.T, s.A, x * SUR, (s.h - y) * SUR, a * SUR, b * SUR, s.g, feuille * SUR * s.g.uniform(.85, 1.2), **k)
    def poly(s, P, ton):
        if not s.im: I = [Image.fromarray(np.round(v * q).astype("u1")) for v, q in ((s.T, 254), (s.A, 255))]; s.im = I + [ImageDraw.Draw(i) for i in I]
        P = [(float(x) * SUR, (s.h - float(y)) * SUR) for x, y in P]; s.im[2].polygon(P, round(ton * 254)); s.im[3].polygon(P, 255)
    def tige(s, P, r0, r1, ton):
        """une tige arrondie qui passe par les points P, large de r0 puis de r1 (des rayons)"""
        P = np.array(P, float); t = np.linspace(0, 1, len(P)); u = np.linspace(0, 1, 4 * len(P)); C = np.stack([np.polyval(np.polyfit(t, P[:, k], min(3, len(P) - 1)), u) for k in (0, 1)], 1); d = np.gradient(C, axis=0); n = np.c_[-d[:, 1], d[:, 0]] / np.maximum(np.hypot(*d.T), 1e-6)[:, None]; r = np.linspace(r0, r1, len(u))[:, None]; s.poly(np.r_[C + n * r, (C - n * r)[::-1]], ton); return C
    def feuille(s, x, y, a, l, w, ton, courbe=0.):
        """une feuille pointue : son pied, sa direction, sa longueur, sa largeur"""
        t = np.array([0, .18, .42, .68, 1.]); e = np.array([.12, .78, 1., .7, 0]) * w / 2; b = a + courbe * t; X, Y = x + l * t * np.cos(b), y + l * t * np.sin(b); s.poly(np.r_[np.c_[X - e * np.sin(b), Y + e * np.cos(b)], np.c_[X + e * np.sin(b), Y - e * np.cos(b)][::-1]], ton)
    def fleur(s, x, y, r, ton=1., plat=.8, n=6):
        """un petit bouquet de fleurs : un rond à pétales"""
        a = np.arange(n * 4) * 2 * np.pi / (n * 4) + s.g.uniform(0, 6); q = r * (.78 + .22 * np.cos(n * a)); s.poly(np.c_[x + q * np.cos(a), y + q * plat * np.sin(a)], ton)
    def feuillu(s, lobes, l, w, serre=1., clair=.22, sombre=-.42, fond=9, hauts=True):
        """un feuillage dont on voit les feuilles : des lobes (x, y, a, b), du fond vers l'avant ; chacun, une masse sombre, puis ses feuilles qui sortent, claires en haut à gauche"""
        g = s.g
        for x, y, a, b in lobes:
            s.boule(x, y, a * .93, b * .93, fond, clair=9., sombre=-.12); n = int(serre * 3.1 * a * b / (l * w) * 1.25); L = []
            for _ in range(n): q, r = g.uniform(0, 6.283), np.sqrt(g.random()); L.append((r * np.sin(q), q, r))
            for i in range(int(serre * 2 * np.pi * (a + b) / 2 / w * .8)): q = i * 2 * np.pi / max(1, int(serre * 2 * np.pi * (a + b) / 2 / w * .8)) + g.uniform(-.1, .1); L.append((np.sin(q) - .1, q, .93))
            for v, q, r in sorted(L, key=lambda e: e[0] + g.uniform(-.25, .25)):   # du bas vers le haut : le haut est devant
                u = r * np.cos(q); lum = .86 * v - .3 * u + g.uniform(-.22, .22); ton = 1. if lum > clair and hauts else 0. if lum < sombre else .5; d = np.arctan2(.35 + v * .9, u * 1.1) + g.uniform(-.45, .45); m = g.uniform(.75, 1.2); s.feuille(x + a * r * np.cos(q) - np.cos(d) * l * .5 * m, y + b * r * np.sin(q) - np.sin(d) * l * .5 * m, d, l * m, w * m, ton, g.uniform(-.3, .3))
    def brins(s, n, x0, x1, bas, l0, l1, w, tons, evase=.5, courbe=.5, creux=.12):
        """des brins qui partent du sol, en éventail ; le plus haut au milieu. creux : leurs pieds suivent un arc, comme ceux d'un buisson (pied)"""
        g = s.g; B = sorted(((g.uniform(-1, 1), g.uniform(l0, l1), g.random()) for _ in range(n)), key=lambda e: -e[1])
        for u, l, q in B: a = np.pi / 2 - u * evase + g.uniform(-.1, .1); s.feuille((x0 + x1) / 2 + u * (x1 - x0) / 2, bas + creux * (x1 - x0) * (1 - np.sqrt(1 - .97 * u * u)) + g.uniform(0, 5), a, l * (1 - .32 * u * u), w * g.uniform(.8, 1.25), tons[int(q * len(tons))], -u * courbe * g.uniform(.2, 1.))
    def pied(s, creux=.2, l=0):
        """règle : une plante ne finit jamais par un trait droit. On la voit d'un peu haut : son bas est un arc, plus haut sur les côtés que devant (creux : de combien, en part de sa largeur), et des feuilles y pendent"""
        s.fin(); s.T, s.A = np.array(s.T), np.array(s.A); H, L = s.A.shape; x = np.arange(L); g = s.g; P = np.cumsum(g.uniform(.6, 1.4, 60) * max(l, 7) * 1.1 * SUR); k = np.clip(np.searchsorted(P, x), 1, len(P) - 1); c = (x - P[k - 1]) / (P[k] - P[k - 1]) * 2 - 1
        b = s.arc(x / SUR, creux) * SUR + max(l, 7) * SUR * (.42 * c * c + .3 * g.random(len(P))[k]); s.A[np.arange(H)[:, None] > H - 1 - b] = 0; plein = s.A[::-1] > .5   # des bosses inégales, chacune large comme une feuille ou deux
        for i in range(int(s.l / l * 2.2) if l else 0):
            X = g.uniform(.04, .96) * s.l; k = int(np.clip(X * SUR, 0, L - 1)); y = b[k] / SUR; u = X / s.l * 2 - 1; plein[min(H - 1, int(b[k] + .8 * l * SUR)), k] and s.feuille(X, y + l * .7, -np.pi / 2 + u * .5 + g.uniform(-.8, .8), l * g.uniform(.7, 1.1), l * .55, 0. if g.random() < .45 else .5)
    def arc(s, x, creux): return creux * s.l * (1 - np.sqrt(np.maximum(0, 1 - np.minimum(1, np.abs(x / s.l * 2 - 1)) ** 2 * .97)))
    def touffu(s, x, l, n):
        """le pied d'une gerbe : de petits brins courts qui s'ouvrent de chaque côté"""
        for k in range(n): u = s.g.uniform(-1, 1); s.feuille(x + u * l * .8, 4 + 24 * u * u, np.pi / 2 - u * 1.2 + s.g.uniform(-.15, .15), s.g.uniform(20, 46), 6, (0., 0., .5)[k % 3], -u * .3)
    def image(s): s.fin(); return reduire(s.T, s.A)
    def boucher(s, aire=1200):
        """règle (30/12) : un buisson n'a pas de trou où l'on voit le ciel ou l'eau ; ceux qui sont entourés de feuilles (aire : jusqu'à combien de points) deviennent son ombre"""
        s.fin(); s.T, s.A = np.array(s.T), np.array(s.A); n, L, V, _ = cv2.connectedComponentsWithStats((s.A <= .5).astype("u1"), connectivity=4); H, W = s.A.shape
        for i in range(1, n):
            x, y, l, h, a = V[i]
            if a < aire * SUR * SUR and x > 0 and y > 0 and x + l < W and y + h < H: s.A[L == i] = 1; s.T[L == i] = 0
        return s


def aubepine(graine, blanc=.5):
    """une aubépine en fleur : des branches étagées, le dessus de chacune couvert de petits bouquets blancs, le dessous vert"""
    t = Toile(256, 256, graine); g = t.g; [t.tige([(128 + u * 14, 2), (128 + u * 40, 40), (128 + u * 60, 90)], 4, 3, 0.) for u in (-1, .1, 1)]
    L = [(128, 200, 48, 34), (76, 168, 48, 32), (182, 164, 48, 32), (128, 140, 56, 34), (58, 118, 44, 32), (200, 112, 44, 32), (126, 92, 60, 36), (72, 68, 50, 34), (186, 66, 48, 34), (128, 48, 52, 32)]
    for x, y, a, b in ((x + g.uniform(-10, 10), y + g.uniform(-8, 8), a * g.uniform(.85, 1.12), b * g.uniform(.9, 1.15)) for x, y, a, b in L):
        t.feuillu([(x, y, a, b)], 12, 6, .7, hauts=False)
        for k in range(int(a * b / 15)):
            q, r = g.uniform(0, 6.283), np.sqrt(g.random()) * 1.02; u, v = r * np.cos(q), r * np.sin(q); lum = .85 * v - .35 * u
            if lum + g.uniform(-.2, .2) > .55 - blanc or k % 19 == 0: t.fleur(x + a * u, y + b * v, g.uniform(3.4, 7.2) * (1 if lum > .1 else .7), n=5)
    return t


def genet(graine):
    """un genêt : une gerbe de tiges droites et fines, vertes en bas, couvertes de fleurs dans le haut"""
    t = Toile(256, 256, graine); g = t.g; t.boule(128, 78, 56, 46, 9, clair=9., sombre=.1); T = []; t.touffu(128, 34, 30)   # règle (30/12) : son pied s'ouvre en éventail ; droit, c'était un bloc coupé net
    for i in range(74):
        u = g.uniform(-1, 1); l = g.uniform(130, 236) * (1 - .42 * u * u); a = np.pi / 2 - u * .66; x = 128 + u * 30; y = 6 + 22 * u * u; P = [(x, y), (x + np.cos(a) * l * .5, y + np.sin(a) * l * .52), (x + np.cos(a - u * .16) * l, y + np.sin(a - u * .16) * l)]; T.append((abs(u) + g.uniform(0, .6), P))
    for k, (_, P) in enumerate(sorted(T, key=lambda e: -e[0])):
        C = t.tige(P, 2.3, 1.3, 0. if k < 30 or k % 3 == 0 else .5)
        for q in C[5:]:
            if g.random() < .62: t.fleur(q[0] + g.uniform(-4, 4), q[1] + g.uniform(-3, 3), g.uniform(2.6, 4.8), 1., 1., 4)
    return t


def sureau(graine):
    """un sureau : de grandes feuilles, et des ombelles plates et blanches posées dessus"""
    t = Toile(256, 256, graine); g = t.g; [t.tige([(128 + u * 26, 4), (128 + u * 52, 60), (128 + u * 80, 120)], 5, 3, 0.) for u in (-.9, -.35, .2, .8)]
    L = [(146, 204, 48, 34), (84, 176, 50, 36), (196, 156, 44, 34), (134, 142, 60, 38), (54, 120, 40, 32), (206, 96, 40, 32), (112, 92, 58, 34), (170, 62, 48, 30), (70, 58, 46, 30)]; t.feuillu(L, 19, 9, .85, hauts=False)
    for x, y, a, b in L:
        for _ in range(4):
            q = g.uniform(.1, 3.); X, Y = x + a * .8 * np.cos(q), y + b * .8 * np.sin(q); r = g.uniform(7, 13)
            for k in range(9): v = g.uniform(-1, 1); t.fleur(X + r * v, Y + r * .28 * g.uniform(-1, 1) * np.sqrt(1 - v * v), g.uniform(2.8, 4.4), 1., .8, 5)
    return t


def noisetier(graine, l, w):
    """un noisetier : une cépée, des tiges qui s'ouvrent dès le sol, le feuillage par étages irréguliers au-dessus"""
    t = Toile(256, 256, graine); g = t.g; n = 7
    for i in range(n): u = (i + .5) / n * 2 - 1 + g.uniform(-.12, .12); t.tige([(128 + u * 40, 0), (128 + u * 62, 60), (128 + u * 88, 150)], 2.1, 1.5, 0.)
    L = [(92, 214, 38, 30), (164, 206, 44, 32), (124, 186, 48, 34), (54, 176, 36, 30), (206, 164, 38, 32), (94, 150, 46, 32), (158, 142, 48, 34), (44, 124, 32, 28), (216, 110, 30, 28), (112, 108, 50, 32), (180, 88, 42, 28), (62, 80, 40, 28), (126, 62, 46, 26), (66, 42, 34, 24), (188, 46, 36, 24), (128, 30, 40, 22)]; t.feuillu([(x + g.uniform(-9, 9), y + g.uniform(-9, 9), a * g.uniform(.85, 1.15), b) for x, y, a, b in L if g.random() < .93 or y < 70], l, w, .85); t.pied(.1, l); return t


def osier(graine):
    """un saule buissonnant : des rameaux droits, garnis de feuilles longues et étroites"""
    t = Toile(256, 256, graine); g = t.g; t.boule(128, 78, 60, 50, 8, clair=9., sombre=.2); t.touffu(128, 32, 26); R = []
    for i in range(46): u = g.uniform(-1, 1); l = g.uniform(120, 232) * (1 - .46 * u * u); a = np.pi / 2 - u * .7; x = 128 + u * 30; y = 4 + 22 * u * u; R.append((abs(u) * .5 + g.uniform(0, 1), u, [(x, y), (x + np.cos(a) * l * .5, y + np.sin(a) * l * .55), (x + np.cos(a - u * .22) * l, y + np.sin(a - u * .22) * l)]))
    for k, (_, u, P) in enumerate(sorted(R, key=lambda e: -e[0])):
        C = t.tige(P, 2., 1.2, 0.); d = np.gradient(C, axis=0); f = k / 46
        for j in range(1, len(C)):
            a = np.arctan2(d[j, 1], d[j, 0])
            for c in (-1, 1): h = C[j, 1] / 236; ton = 1. if h + .45 * f - .25 * u + g.uniform(-.2, .2) > .95 else 0. if h + .5 * f < .42 else .5; t.feuille(*C[j], a + c * g.uniform(.35, .75), g.uniform(15, 23), 5.4, ton, -c * .3)
    return t


def houx(graine):
    """une masse sombre et serrée, toujours verte : houx, laurier, lierre arbustif"""
    t = Toile(256, 256, graine); g = t.g; L = [(128, 206, 42, 34), (92, 168, 50, 38), (166, 170, 50, 38), (128, 142, 62, 40), (62, 118, 48, 40), (196, 120, 48, 40), (128, 98, 70, 44), (56, 58, 46, 42), (200, 58, 46, 42), (128, 46, 72, 42)]; t.feuillu([(x + g.uniform(-6, 6), y + g.uniform(-5, 5), a, b) for x, y, a, b in L], 10, 6.2, .75, .5, -.3, 6); t.pied(.12, 10); return t


def ronce(graine):
    """un roncier : bas, large, des cannes qui font des arches et retombent, des feuilles par trois"""
    t = Toile(320, 160, graine); g = t.g; [t.boule(x, y, a, b, 8, clair=9., sombre=.0) for x, y, a, b in ((70, 34, 58, 34), (246, 36, 60, 36), (160, 44, 82, 46))]; A = []
    for i in range(30): x = g.uniform(60, 260); l = g.uniform(46, 112) * (1 if x < 120 else -1 if x > 200 else g.choice((-1, 1))) * (1 if g.random() < .7 else -.42); h = g.uniform(50, 138) * (1 - .5 * ((x - 160) / 160) ** 2); A.append((h, [(x, 6), (x + l * .22, h * .85), (x + l * .6, h), (x + l, h * g.uniform(.35, .7))]))
    for k, (h, P) in enumerate(sorted(A, key=lambda e: -e[0])):
        P = [(np.clip(x, 22, 298), y) for x, y in P]; C = t.tige(P, 2.2, 1.4, 0.)
        for q in C[3::1]:
            if g.random() < .8:
                a, m, lum = g.uniform(.3, 2.84), g.uniform(9, 14), q[1] / 120 + g.uniform(-.3, .3)
                for c in (-.95, .95, 0): t.feuille(*q, a + c, m, m * .56, 1. if lum > .72 else 0. if lum < .22 else .5)
    t.pied(.15, 11); return t


def ortie(graine, l=320, n=44):
    """des orties : des tiges droites, serrées au milieu, des paires de feuilles en dents de scie, le haut plus clair"""
    t = Toile(l, l // 2, graine); g = t.g; e = l / 320; [t.boule(x * e, 34 * e, 46 * e, 30 * e, 8 * e, clair=9., sombre=-.1) for x in (92, 228, 160)]; X = g.permutation(np.linspace(-1, 1, n))
    for k, u in enumerate(X):
        x = (160 + 118 * u) * e; h = g.uniform(84, 150) * (1 - .6 * abs(u) ** 2.2) * e; q = 26 * u * e; y0 = 30 * e * (1 - np.sqrt(1 - .97 * u * u)); t.tige([(x, y0), (x + q * .4, y0 + h * .5), (x + q, y0 + h - 6)], 1.8, 1.2, 0.)
        for j in range(8): f = .1 + .9 * j / 7; m = 21 * e * (1.1 - .55 * f); [t.feuille(x + q * f, y0 + (h - 6) * f, np.pi / 2 - c * (1.35 - .35 * f), m, m * .55, 1. if f > .62 and k > 10 and g.random() < .8 else 0. if f < .12 + .2 * g.random() or k < 7 and abs(u) < .7 else .5, c * .5) for c in (-1, 1)]
    t.pied(.13, 11 * e); return t


def epis(graine):
    """de grandes herbes mûres : des brins fins, et des épis qui penchent"""
    t = Toile(256, 256, graine); g = t.g; t.brins(64, 74, 182, 0, 70, 165, 6.5, (0., .5, .5, 1.), .55, .8)
    for i in range(17):
        u = g.uniform(-1, 1); l = g.uniform(165, 238) * (1 - .22 * u * u); a = np.pi / 2 - u * .42; C = t.tige([(128 + u * 40, 6), (128 + u * 40 + np.cos(a) * l * .5, 6 + np.sin(a) * l * .5), (128 + u * 40 + np.cos(a - u * .1) * l * .85, 6 + np.sin(a) * l * .86), (128 + u * 40 + np.cos(a) * l * .95 + np.sign(u) * 14, 6 + np.sin(a) * l * .95)], 1.7, 1.2, .5); d = C[-1] - C[-3]; b = np.arctan2(d[1], d[0])
        for j in range(5): q = C[-1 - j]; [t.feuille(*q, b + c * .4, 13, 5, 1. if c > 0 else .5) for c in (-1, 1)]
    return t


def roseau(graine):
    """des roseaux : hauts, droits, des feuilles en ruban qui cassent, des plumets"""
    t = Toile(256, 256, graine); g = t.g; t.brins(54, 60, 196, 0, 100, 204, 8., (0., 0., .5, .5, 1.), .26, .32)
    for i in range(12):
        x = g.uniform(66, 190); h = g.uniform(188, 244); u = g.uniform(-14, 14); C = t.tige([(x, 0), (x + u * .3, h * .5), (x + u, h * .86)], 2., 1.5, .5 if i % 2 else 0.); e = C[-1]; [t.feuille(e[0] + g.uniform(-2, 2), e[1] - 10 + 5 * j, np.pi / 2 - u * .02 + g.uniform(-.35, .35), 24 - 2 * j, 7, 1. if j % 2 else .5) for j in range(5)]
        for f in (.35, .55, .72): c = g.choice((-1, 1)); q = C[int(f * len(C))]; t.feuille(*q, np.pi / 2 - c * .45, g.uniform(40, 62), 7, .5 if f < .6 else 1., -c * .5)
    return t


def ombelle(graine):
    """du cerfeuil sauvage : un feuillage léger, de hautes tiges et leurs ombrelles blanches"""
    t = Toile(256, 256, graine); g = t.g; t.brins(40, 66, 190, 0, 50, 108, 9, (0., .0, .5), .9, .7)
    for i in range(13):
        u = -1 + 2 * (i + g.uniform(0, 1)) / 13; h = g.uniform(130, 226) * (1 - .25 * u * u); x = 128 + u * 42; X = 128 + u * 92; t.tige([(x, 0), ((x + X) / 2 - u * 6, h * .55), (X, h)], 1.9, 1.3, .5 if i % 2 else 0.); r = g.uniform(12, 19)
        for v in np.linspace(-1, 1, 5): t.tige([(X, h - 9), (X + r * v * .9, h + 3 * (1 - v * v))], 1.2, 1.1, .5)
        for v in np.linspace(-1, 1, 7): t.fleur(X + r * v, h + 4 * (1 - v * v) + g.uniform(-1, 1), g.uniform(3.4, 4.8), 1., .75, 5)
    return t


def bouton(graine):
    """un coussin de petites fleurs des prés"""
    t = Toile(240, 128, graine); g = t.g; t.brins(64, 34, 206, 0, 34, 74, 8, (0., .5, .5), .8, .6)
    for i in range(27): u = g.uniform(-1, 1); h = g.uniform(52, 112) * (1 - .35 * u * u); x = 120 + u * 88; t.tige([(x, 8 + 20 * (1 - np.sqrt(1 - .97 * u * u))), (x + u * 8, h)], 1.4, 1.2, .5); t.fleur(x + u * 8, h, g.uniform(4.6, 6.6), 1., .72, 6)
    return t


def sec(graine):
    """de l'herbe sèche couchée, au pied des haies"""
    t = Toile(320, 96, graine); g = t.g
    for i in range(110): x = g.uniform(40, 280); u = (x - 160) / 130 + g.uniform(-.5, .5); l = g.uniform(38, 86); t.feuille(x, g.uniform(0, 8) + t.arc(x, .09), np.pi / 2 - u * 1.05, l * (1 - .3 * min(1, abs(u))), 5, (0., .5, .5, 1.)[g.integers(4)], -u * .9)
    return t


def tapis(graine, fleurs=0):
    """ce qui court au sol dans l'ombre : du lierre, ou de la pervenche et ses fleurs"""
    t = Toile(320, 96, graine); g = t.g; [t.boule(x, 22, 50, 32, 7, clair=9., sombre=.2) for x in (62, 258, 124, 196)]
    for k in range(330): u = g.uniform(-1, 1); y = g.uniform(0, 1) ** .8 * 74 * np.sqrt(1 - u * u * .92); m = g.uniform(9, 14); lum = y / 74 + g.uniform(-.3, .3); t.feuille(160 + u * 142, y + 2, g.uniform(.4, 2.7), m, m * .72, 1. if lum > .86 and not fleurs else 0. if lum < .36 else .5)
    t.pied(.125, 9)
    for k in range(fleurs): u = g.uniform(-1, 1); t.fleur(160 + u * 138, 6 + g.uniform(.15, 1) * 72 * np.sqrt(1 - u * u * .92), g.uniform(4.2, 6.2), 1., .85, 5)
    return t


def fougere(graine):
    """une fougère : des frondes qui partent d'un même pied, s'ouvrent en couronne et retombent, leurs folioles de chaque côté ; quelques-unes, courtes, viennent vers nous et cachent le pied"""
    t = Toile(240, 128, graine); g = t.g
    def fronde(u, l, haut, k, clair):
        C = t.tige([(120 + u * 7, 9 + 5 * abs(u)), (120 + u * l * .42, 9 + haut * (1 - .3 * abs(u))), (120 + u * l * .8, 6 + haut * (1.1 - .55 * abs(u))), (120 + u * l, haut * (.86 - .62 * abs(u)))], 1.5, 1., 0.); d = np.gradient(C, axis=0)
        for j in range(2, len(C)):
            a = np.arctan2(d[j, 1], d[j, 0]); f = j / len(C); m = 25 * (haut / 80) ** .5 * np.sin(np.pi * (.14 + .82 * f)) ** .8
            for c in (-1, 1): t.feuille(*C[j], a + c * 1.05, m, 6.5, clair if C[j, 1] > haut * .86 else 0. if k < 5 or C[j, 1] < haut * .3 else .5, -c * .3)
    for k, u in enumerate(sorted(g.uniform(-1, 1, 15), key=lambda v: -abs(v))): fronde(u, g.uniform(88, 114), g.uniform(68, 88), k, 1. if k > 5 else .5)
    for k, u in enumerate((-.75, .7, -.3, .25)): fronde(u + g.uniform(-.12, .12), g.uniform(44, 62), g.uniform(26, 40), 9, .5)
    return t


def lierre(graine):
    """le manchon de lierre qui monte le long d'un tronc : large au pied, déchiqueté en haut"""
    t = Toile(80, 256, graine); g = t.g; large = lambda y: 33 * np.clip(1.06 - (y / 252) ** 2.6, 0, 1) ** .6; [t.boule(40, y, large(y) * .88, 17, 6, clair=9., sombre=9.) for y in range(12, 246, 11)]
    for k in range(520): y = g.uniform(3, 250); v = g.uniform(-1, 1); m = g.uniform(7, 11); lum = -v * .8 + g.uniform(-.5, .5); t.feuille(40 + v * large(y), y, np.pi / 2 - v * .8 + g.uniform(-.7, .7), m, m * .76, 1. if lum > .8 else 0. if lum < -.15 else .5)
    return t


def baliveau(graine, l, w):
    """un jeune arbre : une tige mince qui penche un peu, des rameaux qui montent, une cime en flamme, à jour"""
    t = Toile(159, 512, graine); g = t.g; T = t.tige([(74, 0), (70, 150), (86, 330), (80, 480)], 3.6, 1.4, 0.); large = lambda f: 54 * np.sin(np.pi * np.clip((f - .2) / .84, 0, 1) ** .75) ** .8; L = []
    for i in range(26):
        f = .27 + .7 * ((i * .618) % 1); q = T[int(f * (len(T) - 1))]; r = large(f) * g.uniform(-1, 1); e = (np.clip(q[0] + r, 30, 129), min(486, q[1] + abs(r) * .55)); abs(r) > 16 and t.tige([q, ((q[0] + e[0]) / 2, (q[1] + e[1]) / 2 - 3), e], 1.8, 1.2, 0.); L.append((*e, g.uniform(17, 27), g.uniform(20, 34)))
    L.sort(key=lambda b: -b[1] + g.uniform(-40, 40)); t.feuillu(L, l, w, .7); return t


def peuplier(graine):
    """un peuplier : haut, étroit, des branches qui montent, un feuillage clair en panaches, du ciel entre eux"""
    t = Toile(250, 512, graine); g = t.g; t.tige([(125, 70), (125, 250), (125, 470)], 5, 2.5, 0.); L = []
    for i in range(12): f = i / 11; c = 1 if i % 2 else -1; y = 96 + 300 * f; r = 66 * (1 - .55 * f) * g.uniform(.8, 1.1); t.tige([(125, max(y - 40, 92)), (125 + c * r * .5, max(y - 8, 104)), (125 + c * r, y + 46)], 3.4, 1.8, 0.); L.append((125 + c * r * .95, y + 44, 38 - 13 * f, 50 - 12 * f))
    L += [(125 + g.uniform(-14, 14), y, 34 - 8 * k / 6, 46) for k, y in enumerate((130, 190, 250, 310, 368, 422, 462))]; L.sort(key=lambda b: -b[1]); [t.boule(x, y, a, b, 9, clair=.3, sombre=-.5) for x, y, a, b in L]; t.im = None
    for x, y, a, b in L:
        for _ in range(9): q = g.uniform(0, 6.283); t.feuille(x + a * .95 * np.cos(q), y + b * .95 * np.sin(q), np.pi / 2 + g.uniform(-.9, .9), 11, 6, 1. if np.sin(q) > .35 else .5 if np.sin(q) > -.4 else 0.)
    return t


def frene(graine):
    """un frêne : une cime large et légère, des bouquets de toutes tailles, des branches et du ciel entre eux"""
    t = Toile(430, 512, graine); g = t.g; [t.tige([(215, 120), (215 + u * 60, 230), (215 + u * h, v)], 6, 2., 0.) for u, h, v in ((-1, 150, 300), (-.6, 170, 400), (-.2, 120, 470), (.25, 120, 465), (.6, 170, 395), (1, 150, 300))]; L = []
    for i in range(46):   # rangés en spirale : aucun étage régulier
        r = np.sqrt((i + .5) / 46); a = i * 2.39996 + g.uniform(-.25, .25); x, y = 215 + 164 * r * np.cos(a), 322 + 152 * r * np.sin(a); s = g.choice((.7, 1., 1.35), p=(.35, .4, .25)); L.append((x, y, 31 * s * g.uniform(.9, 1.1), 24 * s))
    L = [b for b in L if g.random() < .9]; L.sort(key=lambda b: -b[1] + g.uniform(-30, 30)); t.feuillu(L, 15, 7, .7, .2, -.4, 10); return t


def saule(graine):
    """un saule pleureur : un dôme, et de longs rideaux de feuilles qui tombent presque au sol ; sur ses bords, des rameaux de toutes les longueurs, qui s'écartent : jamais un bord droit, comme coupé"""
    t = Toile(480, 512, graine); g = t.g; [t.tige([(240, 180), (240 + u * 80, 340), (240 + u * 150, 380)], 7, 4, 0.) for u in (-1, -.4, .5, 1)]
    for x, y, a, b in ((240, 400, 150, 82), (120, 330, 92, 74), (362, 330, 92, 74), (240, 330, 130, 80)): t.boule(x, y, a, b, 12, clair=9., sombre=-.1)
    F = [(g.uniform(-1, 1), g.random()) for _ in range(235)]; e = np.random.default_rng(graine + 1)
    for k, (u, q) in enumerate(sorted(F, key=lambda e: -e[1])):   # les plus hauts partent du fond, les plus bas de devant
        bord = max(0., (abs(u) - .55) / .45); r = .25 + .75 * q; x = 240 + u * (202 - 34 * bord * e.random()) * np.sqrt(1 - .25 * (1 - r) ** 2); haut = 486 - 150 * abs(u) ** 2.2 - 96 * (1 - q) * (1 - abs(u)); front = 1 - k / 235
        l = g.uniform(130, 290) * (.75 + .25 * abs(u)) * (1 - .45 * bord * e.random()); bas = max(38 + g.uniform(0, 40), haut - l); d = u * (13 + 16 * bord * e.random())
        for y in np.arange(haut, bas, -8.5):
            f = (haut - y) / max(1, haut - bas); lum = 1.05 - f * 1.1 - .28 * u + g.uniform(-.24, .24) - .35 * front; [t.feuille(x + d * f ** 1.5 + c * 1.5, y, -np.pi / 2 + c * .5, 17, 5.2, 1. if lum > .66 else 0. if lum < -.02 else .5) for c in (-1, 1)]
    return t


def aulne(graine):
    """un aulne : une cime en pointe, sombre et serrée, aux bouquets ronds"""
    t = Toile(320, 512, graine); g = t.g; L = []   # ses trois troncs sont de vrais volumes (voie_plantes.py)
    for i in range(34): r = np.sqrt((i + .5) / 34); a = i * 2.39996; y = 292 + 178 * r * np.sin(a); x = 160 + 118 * r * np.cos(a) * np.clip((505 - y) / 250, .3, 1.); s = g.uniform(.75, 1.25); L.append((x, y, 40 * s, 36 * s))
    L.sort(key=lambda b: -b[1] + g.uniform(-26, 26)); [t.boule(x, y, a, b, 9, clair=.42, sombre=-.42) for x, y, a, b in L]; return t


def epicea(graine, etages, tombe):
    """un grand conifère élagué, refait (Kiki, 24/12 : « je ne les aime pas, on ne voit même pas le tronc ») : son tronc nu est à part (voie_plantes.ARBRES) ; ici, sa cime seulement : des branches étagées qui s'écartent, irrégulières,
    chacune une grappe de palmes claires dessus, sombres dessous ; du ciel entre les plus basses"""
    t = Toile(170, 512, graine); g = t.g; t.tige([(85, 96), (85, 230), (85, 490)], 4.4, 1.5, 0.)   # en bas, c'est le vrai tronc qu'on voit entre les branches : dessiné en vert, il s'arrêtait d'un trait droit (30/12)
    for i in range(etages):
        f = i / (etages - 1); y = 34 + 430 * f ** .94; r = 77 * min(1., (.55 + 1.9 * f)) * (1 - f ** 1.5) ** .8 + 7
        for c in sorted((-1, 1, -.45, .4), key=lambda v: -abs(v)):   # de chaque côté, puis devant
            if f < .3 and g.random() < .3 - .5 * f: continue
            l = r * abs(c) ** .5 * g.uniform(.74, 1.1); y0 = y + g.uniform(-9, 9); s = np.sign(c); chute = (.16 + .2 * (1 - f)) * tombe * 2; n = max(3, int(l / 8.5)); P = [(85 + s * l * k, y0 + 9 * np.sin(k * 2.2) - l * chute * k * k) for k in np.linspace(0, 1, n + 1)]
            if abs(c) == 1: t.tige(P[:-1], 2.2, .8, 0.)
            for x, h in P[1:]: k = abs(x - 85) / max(l, 1); e = 19 * (1 - .5 * f) * (1.05 - .4 * k); t.feuille(x - s * 3, h + 1, -np.pi / 2 + s * .75, e * 1.25, 9, 0., -s * .3); t.feuille(x + s * 1, h + 1, -np.pi / 2 - s * .15, e * 1.05, 8, 0., s * .2)
            for x, h in P[1:]: k = abs(x - 85) / max(l, 1); e = 19 * (1 - .5 * f) * (1.05 - .35 * k); t.feuille(x - s * 7, h + 3, (-.32 if s > 0 else np.pi + .32), e, 9.5, .5, -s * .25); t.feuille(x - s * 6, h + 6, (.12 if s > 0 else np.pi - .12), e * .86, 6.5, 1. if g.random() < (.72 if s < 0 else .42) + .2 * f else .5, -s * .35)
        if f > .1:   # et une branche qui vient vers nous, devant le tronc
            for k in range(5): x = 85 + (k - 2) * 6.5 * (1.1 - .6 * f) + g.uniform(-2, 2); e = (24 - 12 * f) * g.uniform(.8, 1.15); t.feuille(x, y + 7, -np.pi / 2 + (k - 2) * .3, e, 9, 0.); t.feuille(x, y + 11, -np.pi / 2 + (k - 2) * .34, e * .8, 8.5, .5); k in (1, 2) and t.feuille(x - 1, y + 13, -np.pi / 2 + (k - 2) * .4, e * .5, 6, 1.)
    for k in range(3): t.feuille(85, 462 + k * 8, np.pi / 2 + (k - 1) * .22, 26 - 4 * abs(k - 1), 5, (.5, 1., .5)[k])
    return t


def flore():
    """-> la planche de la voie verte : celle du petit col (bouquets de voie_plantes compris) en haut, la flore de ce fichier en bas"""
    F = {"peuplier1": lambda: peuplier(5), "peuplier2": lambda: peuplier(16), "frene": lambda: frene(9), "saule": lambda: saule(12), "aulne": lambda: aulne(21), "baliveau1": lambda: baliveau(31, 17, 9), "baliveau2": lambda: baliveau(37, 14, 10), "aubepine1": lambda: aubepine(41), "aubepine2": lambda: aubepine(52, .4), "genet": lambda: genet(61),
         "sureau": lambda: sureau(71), "noisetier1": lambda: noisetier(81, 17, 13), "noisetier2": lambda: noisetier(93, 13, 8), "osier": lambda: osier(101), "houx": lambda: houx(111), "ronce1": lambda: ronce(121), "ronce2": lambda: ronce(133), "ortie": lambda: ortie(141), "epis": lambda: epis(151), "roseau": lambda: roseau(161), "ombelle": lambda: ombelle(171),
         "bouton": lambda: bouton(181), "sec": lambda: sec(191), "tapis": lambda: tapis(201), "pervenche": lambda: tapis(207, 46), "fougere2": lambda: fougere(221), "lierre": lambda: lierre(211)}; P = np.zeros((HAUT - 1024, 2048, 2)); P[..., 0] = .5
    with ThreadPoolExecutor(4) as E:
        for nom, a in zip(F, E.map(lambda n: (F[n]().boucher() if n.rstrip("12") in ("aubepine", "sureau", "noisetier", "houx", "ronce", "ortie", "tapis", "pervenche") else F[n]()).image(), F)): x, y, l, h = DESSINS[nom][:4]; a[[0, -1], :, 1] = 0; a[:, [0, -1], 1] = 0; P[y - 1024:y - 1024 + h, x:x + l] = a
    return P


def sans_etoiles(P, aire=110):
    """règle (30/12) : dans la cime d'un arbre, un trou de quelques points fait une petite étoile blanche posée sur le feuillage ; il devient de l'ombre. Les vraies trouées, plus grandes, restent"""
    n, L, V, _ = cv2.connectedComponentsWithStats((P[..., 1] <= .5).astype("u1"), connectivity=4); k = cv2.dilate(np.isin(L, np.flatnonzero(V[:, 4] < aire)).astype("u1") * (P[..., 1] <= .5).astype("u1"), np.ones((3, 3), "u1")) > 0; P[k] = (0, 1); return P


def au_pre(P):
    """la planche du petit col, prête pour ces prés : ses buissons ont le pied rond (pied), sa fougère laisse la place à une autre d'ici et à un second pied d'orties"""
    for k in (1, 2, 3):
        x, y, l, h = planche.DESSINS[f"buisson{k}"][:4]; t = Toile(l, h, 240 + k); c = P[y:y + h, x:x + l]; t.T, t.A = (np.repeat(np.repeat(c[..., i], SUR, 0), SUR, 1) for i in (0, 1)); t.pied(.13, 12); P[y:y + h, x:x + l] = t.image()
    P[768:1024, 1792:2048] = (.5, 0)
    for nom, t in (("fougere3", fougere(227)), ("ortie2", ortie(149, 256, 37))): x, y, l, h = DESSINS[nom][:4]; a = t.image(); a[[0, -1], :, 1] = 0; a[:, [0, -1], 1] = 0; P[y:y + h, x:x + l] = a
    return P


def apercu(P, dessins, palette, haut=0):
    im = np.full((*P.shape[:2], 3), .62)
    for x, y, l, h, _, _, g in dessins.values(): y -= haut; a = P[y:y + h, x:x + l]; c = np.array(palette[g * 3:g * 3 + 3]); r = a[..., :1]; im[y:y + h, x:x + l] = np.where(a[..., 1:] > .46, np.where(r < .25, c[0], np.where(r < .75, c[1], c[2])), im[y:y + h, x:x + l])
    return Image.fromarray((im * 255).astype("u1"))


if __name__ == "__main__":
    import sys
    p = list(planche.PALETTE); p[3:6] = FLEURI; apercu(flore(), DESSINS, p, 1024).save(sys.argv[1])
