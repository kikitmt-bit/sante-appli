"""Ce qui pousse : les arbres (des bosquets choisis un par un), les buissons à leur pied et dans les creux, l'herbe en plages, loin de la route aussi.
Une carte = un dessin de planche.py, tourné vers la caméra. Un buisson pousse droit, le pied enfoncé dans la pente : c'est le sol qui le coupe."""
import numpy as np
import emballage, planche, relief
import ouvrages
from ouvrages import eclairer
from peinture import PX, N, douce, ovale
from relief import X0, Z0, COTE, lisse

FEUILLUS = {"chene1": 3, "chene2": 3, "tilleul": 1.4}; BOCAGE = {"chene1": 2, "chene2": 2, "tilleul": 2, "hetre": 1, "bouleau1": .4, "bouleau2": .4}; HETRAIE = {"hetre": 6, "tilleul": 1, "bouleau1": .5}
SAPINS = {"sapin1": 1, "sapin2": 1, "sapin3": 1}; MELE = {"sapin1": 1, "sapin2": 1, "sapin3": 1, "hetre": 1.6, "bouleau1": .5}; BOULEAUX = {"bouleau1": 1, "bouleau2": 1}
# les bosquets : (x, z, demi-longueur, demi-largeur, angle en degrés, combien, essences, taille)
BOSQUETS = [
    # la vallée : des arbres seuls, choisis, et des haies le long des champs
    (357, 75, 1, 1, 0, 1, {"chene1": 1}, 1.5), (190, 12, 3, 3, 0, 1, {"chene2": 1}, 1.35), (204, 74, 9, 4, 0, 3, FEUILLUS, 1.05), (122, 72, 4, 4, 0, 2, {"tilleul": 1}, 1.2), (163, 30, 4, 3, 0, 3, BOULEAUX, 1.05), (92, 12, 5, 4, 0, 3, FEUILLUS, 1.),
    (66, 62, 6, 3, 10, 4, BOULEAUX, 1.05), (24, 66, 8, 4, 0, 4, BOCAGE, 1.05), (16, 31, 3, 3, 0, 1, {"tilleul": 1}, 1.15), (-26, 26, 7, 6, 20, 5, HETRAIE, 1.1), (262, 72, 8, 4, 0, 3, BOCAGE, 1.05), (252, 14, 9, 6, 20, 4, FEUILLUS, 1.1), (274, 40, 2, 2, 0, 1, {"chene2": 1}, 1.05),
    (326, 62, 5, 3, 20, 2, BOULEAUX, 1.), (336, 22, 9, 4, 0, 4, BOCAGE, 1.), (386, 18, 7, 4, 0, 3, FEUILLUS, 1.1), (384, 62, 3, 3, 0, 1, {"tilleul": 1}, 1.05), (438, 62, 6, 8, 0, 4, BOCAGE, 1.15), (432, 14, 6, 4, 0, 2, {"hetre": 1}, 1.1), (320, 122, 14, 4, 12, 6, BOCAGE, 1.05), (376, 122, 14, 4, -10, 5, BOCAGE, 1.05), (278, 96, 7, 9, 0, 5, HETRAIE, 1.05),
    (110, 110, 70, 5, 4, 26, BOCAGE, 1.), (10, 120, 40, 6, -6, 15, BOCAGE, 1.05), (220, 132, 44, 5, -8, 17, BOCAGE, 1.), (170, 172, 90, 6, 5, 28, BOCAGE, 1.05), (330, 172, 60, 8, -4, 22, BOCAGE, 1.05), (470, 100, 40, 6, 60, 15, BOCAGE, 1.05), (480, 30, 30, 6, -10, 11, BOCAGE, 1.1), (-66, 34, 6, 26, 0, 13, HETRAIE, 1.1),
    (150, -14, 5, 26, 24, 9, BOCAGE, 1.), (70, -30, 7, 22, -18, 9, BOCAGE, .95), (212, -34, 8, 22, 6, 10, BOCAGE, 1.), (40, -8, 5, 4, 0, 2, FEUILLUS, 1.05), (112, -58, 4, 4, 0, 1, {"chene2": 1}, 1.25),
    # la montée : le versant ouest boisé, à droite la vue reste ouverte
    (-30, -34, 9, 30, 0, 22, HETRAIE, 1.1), (-28, -100, 12, 30, 4, 32, MELE, 1.05), (-62, -80, 22, 60, 0, 60, MELE, 1.05), (24, -60, 6, 14, 0, 4, BOCAGE, .95), (58, -122, 10, 5, 0, 4, BOULEAUX, 1.), (96, -128, 12, 6, 0, 4, HETRAIE, 1.), (140, -122, 10, 9, 0, 5, BOCAGE, 1.), (18, -160, 14, 7, -30, 14, MELE, .95), (70, -170, 22, 8, -4, 10, MELE, .9),
    (128, -168, 12, 5, 0, 4, BOULEAUX, .95), (190, -127, 1, 1, 0, 1, {"hetre": 1}, 1.05), (222, -128, 7, 24, 0, 13, HETRAIE, .95), (196, -176, 9, 11, 20, 8, SAPINS, .95), (188, -92, 14, 6, 0, 6, BOCAGE, 1.),
    # l'épingle des bois et le chemin qui s'enfonce dans la forêt
    (-44, -222, 18, 12, -20, 32, MELE, 1.05), (-42, -188, 18, 9, 10, 22, MELE, 1.05), (-74, -248, 22, 18, 40, 44, SAPINS, 1.1), (-84, -196, 22, 22, 0, 40, MELE, 1.1), (4, -222, 7, 6, 0, 3, {"hetre": 1}, 1.), (-24, -262, 12, 10, 20, 16, SAPINS, 1.05), (-120, -230, 30, 60, 20, 60, SAPINS, 1.1),
    # sous les monts
    (28, -276, 16, 7, -8, 12, SAPINS, 1.), (84, -298, 26, 9, 14, 20, SAPINS, 1.05), (150, -318, 22, 8, 10, 16, SAPINS, 1.), (60, -226, 26, 5, -8, 5, BOULEAUX, .85), (130, -232, 26, 8, 12, 9, SAPINS, .85), (196, -262, 18, 8, 20, 7, SAPINS, .85), (30, -350, 60, 20, 8, 40, SAPINS, 1.1), (110, -366, 40, 14, -10, 26, SAPINS, 1.1),
    # le col, puis la forêt de la descente
    (276, -330, 18, 8, 8, 18, SAPINS, 1.05), (306, -290, 26, 9, -8, 34, SAPINS, 1.05), (352, -290, 26, 16, 0, 52, SAPINS, 1.1), (396, -300, 26, 26, 0, 58, SAPINS, 1.1), (450, -260, 14, 44, 0, 48, SAPINS, 1.1), (446, -200, 12, 20, 0, 22, MELE, 1.05), (222, -322, 10, 8, 0, 8, SAPINS, 1.), (330, -380, 50, 24, 20, 60, SAPINS, 1.1),
    (246, -240, 12, 14, 0, 14, SAPINS, .95), (300, -222, 26, 9, -8, 16, SAPINS, .95), (372, -222, 24, 7, 8, 13, MELE, 1.), (246, -190, 9, 20, 0, 15, MELE, .95), (330, -144, 24, 9, 4, 16, MELE, .95), (392, -146, 14, 8, 0, 8, MELE, 1.), (246, -106, 8, 22, 0, 13, HETRAIE, 1.), (330, -72, 26, 7, 10, 10, BOCAGE, 1.), (396, -76, 10, 6, 0, 4, BOULEAUX, 1.05),
    (446, -80, 9, 26, 0, 18, HETRAIE, 1.1), (276, -60, 12, 12, 0, 8, BOCAGE, 1.05), (276, -8, 8, 8, 0, 3, FEUILLUS, 1.05), (330, -6, 12, 6, 0, 4, BOCAGE, 1.), (404, -22, 16, 6, 8, 7, BOCAGE, 1.05), (462, -20, 10, 20, 0, 9, BOCAGE, 1.1), (480, -120, 18, 50, 0, 46, MELE, 1.1),
    # au loin : des lisières et des bois
    (560, -200, 40, 60, 0, 55, SAPINS, 1.25), (560, -40, 60, 16, 10, 26, BOCAGE, 1.2), (580, 70, 60, 14, -8, 24, BOCAGE, 1.2), (560, 170, 60, 20, 10, 28, BOCAGE, 1.2), (400, 230, 80, 14, 4, 30, BOCAGE, 1.2), (220, 240, 80, 14, -4, 30, BOCAGE, 1.2), (40, 226, 80, 14, 6, 30, BOCAGE, 1.2), (-120, 130, 30, 60, 0, 34, BOCAGE, 1.2), (-150, 20, 30, 50, 0, 40, HETRAIE, 1.25), (-150, -120, 40, 50, 0, 60, MELE, 1.25),
    (-40, -330, 50, 20, 10, 40, SAPINS, 1.15), (440, -380, 60, 24, 40, 46, SAPINS, 1.2), (520, -300, 40, 30, 0, 36, SAPINS, 1.2), (300, -430, 50, 26, 0, 44, SAPINS, 1.2)]
ENFONCE = {"chene": 1.65, "hetre": 1.25, "tilleul": 1.45, "bouleau": -.5, "sapin": .8}; LARGE = {"chene": 1.12, "hetre": .95, "tilleul": .84, "bouleau": .52, "sapin": .9}   # de combien la cime descend ; la largeur de son ombre
ECORCE = {"chene": (104, 78, 60), "hetre": (128, 120, 110), "tilleul": (108, 84, 66), "bouleau": (226, 219, 202), "sapin": (96, 72, 58)}


class Semis:
    def __init__(s, R, peint, S):
        s.R, s.p, s.S, s.h = R, peint, S, np.random.default_rng(2212); s.marques = ouvrages.Solides()   # ce qui est dessiné sur l'écorce : pas de contour à lisser
        s.cartes = {k: [] for k in ("x", "y", "z", "l", "a", "dessin", "ton", "biais", "pose", "miroir")}; s.coins = {k: contour(k) for k in planche.DESSINS}; s.gx, s.gz = np.gradient(peint.H, PX)[::-1]; s.arbres, s.buissons, s.pieds_nus = [], [], []; s.b = np.minimum(peint.f, 60)
        for q in R.ponts:   # rien ne pousse contre un pont, ni devant un panneau
            a, b = q["P"][q["a"], :2], q["P"][q["b"], :2]; w = (b - a) / np.hypot(*(b - a)); u, v = (peint.X - a[0]) * w[0] + (peint.Z - a[1]) * w[1], (peint.X - a[0]) * -w[1] + (peint.Z - a[1]) * w[0]; d = np.hypot(np.maximum(0, np.abs(u - np.hypot(*(b - a)) / 2) - np.hypot(*(b - a)) / 2 - 3), np.maximum(0, np.abs(v) - 3)) - 2.4; s.b = np.minimum(s.b, d)
        for x, z in R.panneaux: s.b = np.minimum(s.b, np.hypot(peint.X - x, peint.Z - z) - 3)

    def lire(s, A, x, z):   # dans la fenêtre peinte seulement
        u, v = np.clip((x - X0) / PX - .5, 0, N - 1.001), np.clip((z - Z0) / PX - .5, 0, N - 1.001); i, j = int(u), int(v); f, g = u - i, v - j; return (A[j, i] * (1 - f) + A[j, i + 1] * f) * (1 - g) + (A[j + 1, i] * (1 - f) + A[j + 1, i + 1] * f) * g
    def dedans(s, x, z): return X0 + 1 < x < X0 + COTE - 1 and Z0 + 1 < z < Z0 + COTE - 1
    def sol(s, x, z): return s.lire(s.p.H, x, z)
    def pente(s, x, z): return s.lire(s.gx, x, z), s.lire(s.gz, x, z)
    def bord(s, x, z): return s.lire(s.b, x, z)

    def carte(s, x, y, z, l, a, dessin, g=.5, pose=(0, 0), ton=1.):
        """un dessin planté en (x, y, z), large de l, haut de a. Sa couleur suit la lumière du sol à cet endroit"""
        genre = planche.DESSINS[dessin][6]; arbre = genre in (0, 1, 7, 8); m = 0 if arbre else .6 if genre in (5, 6) else 1
        if s.dedans(x, z): o = s.lire(s.p.om, x, z); C = s.lire(s.p.C, x, z)
        else: o, C = 0, s.p.ton_loin(np.array([x]), np.array([z]))[0] * 128
        n = np.clip((C[0] - 63) / 79, 0, 1) * (1 - .8 * o); gain = .8 + .3 * n + .13 * (g - .5); t = np.array([gain + .05 * n, gain, gain + .16 - .18 * n]); T = C / 128 * (1 + (np.array([.33, .51, .52]) - 1) * o) / [.93, 1, .98]; t = (t * (1 - m) + (.93 + .12 * (g - .5)) * T * m) * ton
        for k, v in zip(s.cartes, (x, y, z, l, a, dessin, t, l * (.17 if genre in (0, 7, 8) else .07) if arbre else 0, (*pose, genre), arbre and g < .42)): s.cartes[k].append(v)
        return t

    def pole(s, a, b, r, q, c, n, t):   # un tronc, une branche : de a (rayon r) à b (rayon q)
        w = np.arange(n + 1) * 2 * np.pi / n; k = np.c_[np.cos(w), 0 * w, np.sin(w)]; A, B = np.asarray(a) + k * r, np.asarray(b) + k * q; s.S.quads(A[1:], A[:-1], B[:-1], B[1:], np.array(c) * t)

    def bouleau(s, x, y, z, k, w, penche, gros, haut, d, e):
        """le tronc d'un bouleau : blanc, fin et droit ; le pied noir et crevassé, des marques en amande, un chevron noir sous chaque branche"""
        h = s.h; n = 8 if d < 26 else 6; clair = np.array((244, 238, 224)) * e; noir = np.array((72, 66, 68)) * e; noir = noir + (clair - noir) * .5 * lisse(14, 44, d)   # plus loin, des marques moins dures : rien ne scintille
        rayon = lambda q: gros * (1 + .38 * np.exp(-np.maximum(q, 0) / .13)) * np.interp(q, (0, haut, haut + 1.7), (1, .74, .08)); axe = lambda q: (lambda r: penche * r * (1 - .36 * r * r) * k)(np.maximum(q, 0) / haut)   # il penche, puis se redresse vers sa cime : son bout ne sort jamais du feuillage
        sur = lambda a, q, r=1.: np.stack([x + axe(q) * np.cos(w) + rayon(q) * r * np.cos(a), y + k * q, z + axe(q) * np.sin(w) + rayon(q) * r * np.sin(a)], -1)
        def bande(a, bas, dessus, c, r=1.): bas, dessus = np.broadcast_to(bas, a.shape), np.broadcast_to(dessus, a.shape); A, B = sur(a, bas, r), sur(a, dessus, r); m = (a[1:] + a[:-1]) / 2; (s.S if r == 1 else s.marques).quads(A[1:], A[:-1], B[:-1], B[1:], c * np.where(np.c_[np.cos(m), np.sin(m)] @ ouvrages.SOLEIL[[0, 2]] < 0, 1.17, 1.)[:, None])   # une écorce blanche reste claire à l'ombre
        tour = np.linspace(0, 2 * np.pi, n + 1); Q = np.array([-1., 0, .12, .4, .4 * haut, .7 * haut, haut, haut + 1.7])
        for q, v in zip(Q, Q[1:]): bande(tour, q, v, clair)
        a0 = h.uniform(0, 6.28); m = 5   # le pied : des langues sombres qui montent
        for i in range(m): a = a0 + (i + np.array([-.5, -.22, 0, .22, .5])) * 2 * np.pi / m; q = h.choice((.16, .3, .55)) * h.uniform(.8, 1.2); bande(a, -.2, np.array([.04, .3 * q, q, .34 * q, .04]), noir, 1.05)
        q = h.uniform(.7, .9); a = h.uniform(0, 6.28)
        while q < haut - .1:   # les marques : une amande couchée, qui fait un quart ou un tiers du tour
            l, g = h.choice((.45, .7, 1.1)) * h.uniform(.85, 1.15), h.uniform(.022, .042); u = np.linspace(-1, 1, 5); bande(a + u * l, q - g * (1 - u * u), q + g * (1 - u * u), noir, 1.05); a += h.uniform(1.6, 3.2); q += h.choice((.09, .2, .34)) * h.uniform(.8, 1.2)
        for i in range(4):   # les branches, fines et sombres, et leur chevron
            q, a = haut * (.55 + .13 * i) + h.uniform(-.1, .1), a0 + i * 2.4 + h.uniform(-.3, .3); u = np.linspace(-1, 1, 5); c = -.2 * np.abs(u); bande(a + u * 1.1, q + c - .035 * (1 - np.abs(u)), q + c + .07, noir, 1.06)
            b = sur(np.array(a), np.array(q), .6); l = h.uniform(.7, 1.1) * k; s.pole(b, b + [l * np.cos(a) * .8, l * .95, l * np.sin(a) * .8], gros * .24, gros * .1, (128, 112, 104), 4, e)

    def souche(s, p, f, w, haut, gros, c, e, n, tourne):
        """le tronc d'un arbre proche : rond, il s'évase doucement vers l'herbe (27/12 : avant, un tube à six pans posé sur le pré) ; n : ses côtés ; à six, il est plus loin : moins d'étages, pas de racines (chaque arête en plus est un contour à lisser)"""
        F = [(-.7, 1.62, .1), (0, 1.32, .09), (.16, 1.17, .06), (.42, 1.05, .03), (.85, .95, 0), (haut, .66, 0)]; F = F if n > 8 else F[::2] + F[-1:]; a = np.arange(n + 1) * 2 * np.pi / n + tourne; L = []
        for q, r, v in F: r = gros * r * (1 + v * (n > 8) * np.cos(5 * (a - tourne))); L.append(np.array(p(np.interp(q, (0, .32, haut), (0, f * .2, f)), q, w)) + np.c_[r * np.cos(a), 0 * a, r * np.sin(a)])
        for A, B in zip(L, L[1:]): s.S.quads(A[1:], A[:-1], B[:-1], B[1:], np.array(c) * e)

    def pieds(s, g):
        """au pied des gros arbres tout proches, du côté de la route, quelques brins à l'ombre comme le pré : ils cachent la ligne nette entre le tronc et le sol"""
        for x, z, r in s.pieds_nus:
            b = s.R.arbre.data[s.R.arbre.query((x, z))[1]]
            for a in np.arctan2(b[1] - z, b[0] - x) + np.array([-1.3, -.45, .45, 1.3]) + g.uniform(-.2, .2, 4):
                k = g.uniform(.4, .6); u, v = x + 1.15 * r * np.cos(a), z + 1.15 * r * np.sin(a); s.dedans(u, v) and s.bord(u, v) > .8 * k and s.touffe(u, v, k * 1.5, k * .95, "basse")

    def arbre(s, x, z, k, essence, y, d):
        """k : la taille ; d : la distance au chemin (de près, des branches ; de loin, un simple piquet)"""
        h = s.h; sorte = essence.rstrip("123"); _, _, _, _, l, a, _ = planche.DESSINS[essence]; g = h.random(); L = h.uniform(.92, 1.1); t = s.carte(x, y - ENFONCE[sorte] * k, z, l * k * L, a * k * h.uniform(.94, 1.06), essence, g); c = np.array(ECORCE[sorte]) * h.uniform(.88, 1.1); e = min(1., t[1] * .98); s.arbres.append((x, z, k, sorte))
        p = lambda r, q, w: (x + k * r * np.cos(w), y + k * q, z + k * r * np.sin(w)); w = h.uniform(0, 6.283); gros = {"chene": .4, "hetre": .3, "tilleul": .3, "bouleau": .13, "sapin": .24}[sorte] * h.uniform(.85, 1.2) * k; haut = {"chene": 2.1, "hetre": 3., "tilleul": 2.6, "bouleau": 4.3, "sapin": 2.4}[sorte]; f = h.uniform(.05, .35)
        if d > 95: s.pole(p(0, -1.4, 0), p(0, haut + .8, 0), gros * .7, gros * .4, c, 3, e); return
        if d > 48 or sorte == "sapin": s.pole(p(0, -1.2, 0), p(f * .3, .4, w), gros, gros * .72, c, 4, e); s.pole(p(f * .3, .4, w), p(f, haut + 1.2, w), gros * .72, gros * .4, c, 4, e); return
        if sorte == "bouleau":
            s.bouleau(x, y, z, k, w, h.uniform(.05, .3), gros, haut, d, e)
            if h.random() < .5: s.bouleau(x + .5 * k * np.cos(w + 2.6), y, z + .5 * k * np.sin(w + 2.6), k, w + 2.6 + h.uniform(-.4, .4), h.uniform(.2, .55), gros * h.uniform(.62, .8), haut * .97, d, e)   # souvent deux troncs du même pied
            return
        s.souche(p, f, w, haut, gros, c, e, 10 if d < 16 else 6, g * 6.283); d < 14 and s.pieds_nus.append((x, z, 1.32 * gros))
        n = 4 if sorte == "chene" else 3
        for i in range(n): v = w + i * 6.283 / n + h.uniform(-.3, .3); r = h.uniform(.8, 1.25) * (1.25 if sorte == "chene" else .7); m = p(f + r * .5, haut + h.uniform(.45, .8), v); s.pole(p(f * .9, haut - .15, w), m, gros * .52, gros * .34, c, 4, e); sorte == "chene" and d < 30 and s.pole(m, p(f + r * 1.15, haut + h.uniform(1.5, 2.1), v + .15), gros * .34, gros * .18, c, 4, e)

    def ombre_arbre(s, x, z, k, sorte):
        y = s.sol(x, z); pente = (s.sol(min(x + 6.78, X0 + COTE - 2), max(z - 4.24, Z0 + 2)) - y) / 8; e = np.clip(.72 / max(.3, .58 + pente), .55, 1.6); L = LARGE[sorte]; ph = x * 1.7 + z
        if sorte == "sapin":
            l, a = 9.2 * k * e, 2.25 * k * L; return s.p.ombre(x, z, 0, l, a + 2.4, lambda u, w: douce(np.where(u < 0, a * .8 - np.hypot(u, w), np.minimum(((a * .82 + .2 * a * np.sin(u * 3.1 / k + ph)) * (1 - u / l) - np.abs(w)) * .97, (1 - u / l) * l)), u, k))
        c, a, b = 7.4 * k * e, 3.4 * k * min(1.25, e), 3.1 * k * L; s.p.ombre(x, z, 0, c, max(a, b) + 2.4, lambda u, w: douce(np.maximum(np.where((u > -.3) & (u < c), .36 * k - np.abs(w), -9), ovale(u - c, w, a, b) + .16 * b * np.sin(np.arctan2(w, u - c) * 5 + ph)), u, k))

    def penombre(s):
        """là où les arbres sont serrés, leurs ombres s'ajoutent en une masse très douce"""
        from scipy import ndimage
        M = np.ones((N // 4, N // 4)); P = PX * 4; g = (np.arange(N // 4) + .5) * P
        for x, z, k, e in s.arbres:
            if not s.dedans(x, z): continue
            r = k * (4.4 if e == "sapin" else 5. * LARGE[e]); i, j = int((x - X0) / P), int((z - Z0) / P); q = int(2 * r / P) + 2; a, b = slice(max(0, j - q), j + q + 1), slice(max(0, i - q), i + q + 1); X, Z = X0 + g[b][None] - x - 1.4, Z0 + g[a][:, None] - z + .7; M[a, b] *= np.where(np.hypot((X * .847 - Z * .531) / 1.35, X * .531 + Z * .847) < r, .66, 1)
        O = ndimage.zoom(ndimage.gaussian_filter(1 - M, 1.1), 4, order=1); s.p.om = 1 - (1 - s.p.om) * (1 - .8 * O)

    def buisson(s, x, z, l):
        if not s.dedans(x, z) or s.bord(x, z) < 1.7 + l * .5 or np.hypot(*s.pente(x, z)) > .4 or any((a - x) ** 2 + (b - z) ** 2 < .8 for a, b, _, _ in s.pres(x, z)) or any((a - x) ** 2 + (b - z) ** 2 < (.36 * (c + l)) ** 2 for a, b, c in s.buissons): return
        s.buissons.append((x, z, l)); s.p.ombre(x, z, 0, l * .72, l * .72 + 2, lambda u, w: .8 * douce(ovale(u - .1 * l, w, .58 * l, .42 * l), 0, 1))   # elle reste sous le buisson
    def pres(s, x, z): return s.cases.get((int(x // 8), int(z // 8)), [])

    def touffe(s, x, z, l, a, dessin):
        gx, gz = np.clip(s.pente(x, z), -.55, .55); p = min(1, np.hypot(gx, gz) / .5); l *= 1 - .45 * p; s.carte(x, s.sol(x, z) - .03 * l, z, l, a,   # étroite en pente : son pied penché ne se voit plus
            dessin, s.h.random(), (gx, gz), ton=np.array([.93, 1., 1.08]) if dessin == "haute" else 1.)   # l'herbe sèche : de la paille, pas de l'orange

    def plage(s, x, z, L, l, n, taille, sorte):
        """une plage d'herbe : une seule sorte, allongée en travers de la pente, haute et serrée au milieu, basse et rare au bord"""
        h = s.h; gx, gz = s.pente(x, z); t = np.arctan2(gx, -gz) + .5 * h.uniform(-.5, .5) if np.hypot(gx, gz) > .06 else h.uniform(0, 6.283); c, d = np.cos(t), np.sin(t); arc = h.uniform(-.25, .25) / L
        for _ in range(n):
            a, r = h.uniform(0, 6.283), h.random() ** .56; u, v = r * np.cos(a) * L, r * np.sin(a) * l; v += arc * u * u; X, Z = x + u * c - v * d, z + u * d + v * c; k = taille * (1.25 - .7 * r * r) * h.uniform(.8, 1.2)
            if not s.dedans(X, Z) or s.bord(X, Z) < .55 + .3 * k or any((a - X) ** 2 + (b - Z) ** 2 < .3 for a, b, _, _ in s.pres(X, Z)): continue
            basse = h.random() > .86 or sorte == "basse"; s.touffe(X, Z, k * (1.7 if basse else 1.3), k * (1.15 if basse else .98 if sorte == "haute" else .86), "basse" if basse else sorte)


def bruit(x, z):   # de 0 à 1 : où sont les coins fournis et les coins nus
    s = np.sin; return .5 + .27 * s(x / 17 + 1.7 * s(z / 23 + 1)) + .27 * s(z / 15 - 1.4 * s(x / 27 + 2))


def contour(nom):
    """au plus près du dessin : huit côtés au plus, en parts de sa case (0 à 1, y vers le haut)"""
    x, y, l, h = planche.DESSINS[nom][:4]; V = PLANCHE[y:y + h, x:x + l, 1] > .24; j, i = np.nonzero(V); p = np.c_[np.r_[i, i + 1, i, i + 1] / l, 1 - np.r_[j, j, j + 1, j + 1] / h]; Q = np.array([[p[:, 0].min(), p[:, 1].min()], [p[:, 0].max(), p[:, 1].min()], [p[:, 0].max(), p[:, 1].max()], [p[:, 0].min(), p[:, 1].max()]])
    def couper(Q, n):
        c = (p @ n).max(); d = Q @ n - c; R = []
        for k in range(len(Q)):
            a, b = d[k], d[(k + 1) % len(Q)]
            if a <= 1e-9: R.append(Q[k])
            if (a > 1e-9) != (b > 1e-9): R.append(Q[k] + (Q[(k + 1) % len(Q)] - Q[k]) * a / (a - b))
        return np.array(R)
    aire = lambda Q: abs(np.sum(Q[:, 0] * np.roll(Q[:, 1], -1) - Q[:, 1] * np.roll(Q[:, 0], -1))) / 2
    for sx, sy in ((1, 1), (-1, 1), (-1, -1), (1, -1)): Q = min((couper(Q, np.array([sx * np.cos(a), sy * np.sin(a)])) for a in np.radians(np.arange(12, 80, 4))), key=aire)
    return Q


def semer(R, paquet, peint, S, vite):
    global PLANCHE
    import niveau
    PLANCHE = niveau.garder("planche", ("planche.py", "dessins.png", "herbes.py", "voie_dessins.py"), planche.planche); s = Semis(R, peint, S); h = s.h; niveau.dire("planche")
    A = []
    if not vite:
        for x, z, l, w, a, n, mel, t in BOSQUETS:
            noms, poids = list(mel), np.array(list(mel.values()), float); c, d = np.cos(np.radians(a)), np.sin(np.radians(a))
            for _ in range(n):
                for essai in range(14):
                    r, q = np.sqrt(h.random()), h.uniform(0, 6.283); u, v = l * r * np.cos(q), w * r * np.sin(q); X, Z = (x + u * c - v * d, z + u * d + v * c) if n > 1 else (x, z); e = noms[h.choice(len(noms), p=poids / poids.sum())]; k = t * (h.uniform(.72, 1.28) if n > 1 else 1); g = e.rstrip("123"); rayon = k * {"chene": 3.6, "hetre": 2.8, "tilleul": 2.6, "bouleau": 1.7, "sapin": 1.75}[g]
                    if all((X - p[0]) ** 2 + (Z - p[1]) ** 2 > (.8 * (rayon + p[4])) ** 2 for p in A) and (not s.dedans(X, Z) or s.bord(X, Z) > 1.6 + rayon * .5): A.append((X, Z, k, e, rayon)); break
        P = np.array([a[:2] for a in A]); D = R.arbre.query(P)[0]; Y = R.hauteur(*P.T); s.cases = {}
        for x, z, k, e, _ in A:   # pour retrouver vite les troncs proches
            for i in range(-1, 2):
                for j in range(-1, 2): s.cases.setdefault((int(x // 8) + i, int(z // 8) + j), []).append((x, z, k, e))
        for x, z, k, e, _ in A:
            if s.dedans(x, z): s.ombre_arbre(x, z, k, e.rstrip("123"))
        for (x, z, k, e, _), y, d in zip(A, Y, D): s.arbre(x, z, k, e, y, d)
        s.penombre(); niveau.dire(len(A), "arbres")
        X, Z, _ = R.chemin; Hc = np.arctan2(np.roll(X, -1) - X, Z - np.roll(Z, -1)); n = len(X); cote = lambda i, e: (X[i % n] + np.cos(Hc[i % n]) * e, Z[i % n] + np.sin(Hc[i % n]) * e)
        for (x, z, k, e, _), d in zip(A, D):   # des buissons au pied des arbres du premier plan
            if d > 60 or h.random() > (.12 if e.startswith("sapin") else .42): continue
            a = h.uniform(0, 6.283)
            for j in range(2 + int(2.4 * h.random())): r, t = 1.8 + .9 * h.random() + j * .35, a + (j - .5) * .8; s.buisson(x + r * np.cos(t), z + r * np.sin(t), h.uniform(1.25, 2.3) * (.74 if j % 2 else 1))
        for sd in (1, -1):   # et dans les creux
            for i in range(6, n, 9):
                x, z = cote(i + h.integers(7), sd * h.uniform(5, 30))
                if not s.dedans(x, z) or s.lire(s.p.H, x, z) + .2 > np.mean([s.sol(*np.clip((x + 4 * np.cos(w), z + 4 * np.sin(w)), (X0 + 2, Z0 + 2), (X0 + COTE - 2, Z0 + COTE - 2))) for w in np.arange(6) * 1.047]): continue
                a = h.uniform(0, 6.283); [s.buisson(x + j * 1.3 * np.cos(a) + .7 * h.random(), z + j * 1.3 * np.sin(a) + .7 * h.random(), h.uniform(1.35, 2.5) * (.7 if j % 2 else 1)) for j in range(2 + int(2.8 * h.random()))]
        g = np.random.default_rng(7)   # au pied des buissons qu'on voit de près, des touffes : elles cachent la coupe droite entre le dessin et le sol
        for x, z, l in s.buissons:
            if s.bord(x, z) > 26: continue
            for i in range(6): a, r, k = i * 1.05 + g.uniform(-.3, .3), l * g.uniform(.2, .36), l * g.uniform(.34, .46); s.touffe(x + r * np.cos(a), z + r * np.sin(a), k * 1.5, k * .95, "basse")
        for x, z, l in s.buissons: p = np.hypot(*s.pente(x, z)); s.carte(x, s.sol(x, z) - l * (.1 + .42 * p), z, l * (1 + .12 * p), l * .8 * (1 + .3 * p), "buisson" + str(h.integers(1, 4)), h.random())
        sorte = lambda x, z: "haute" if s.sol(x, z) > 36 and h.random() < .7 else "fleurs" if s.sol(x, z) < 56 and np.hypot(*s.pente(x, z)) < .42 and bruit(x + 90, z) > .7 else ("herbe", "herbe", "herbe", "haute", "basse")[h.integers(5)]
        for sd in (1, -1):
            for i in range(0, n, 13):
                e = 3. + 25 * h.random() ** 1.45; x, z = cote(i + h.integers(9), sd * e)
                if not s.dedans(x, z) or h.random() > .22 + .78 * lisse(.35, .62, bruit(x, z)) or s.bord(x, z) < 1.2 or np.hypot(*s.pente(x, z)) > .5: continue
                k = .55 + .75 * h.random() * (.5 + bruit(x, z)); L = (1.4 + 2.4 * k) * (1 + e / 45); s.plage(x, z, L, L * h.uniform(.42, .72), round(5 + 17 * k), h.uniform(.56, .8) * (1 + e / 60), sorte(x, z))
            for i in range(0, n, 8):
                x, z = cote(i + h.integers(6), sd * (2.4 + 20 * h.random() ** 1.5))
                if s.dedans(x, z) and h.random() < .6 and s.bord(x, z) > .8: s.plage(x, z, .8, .6, 1 + int(3 * h.random()), h.uniform(.42, .64), "basse" if h.random() < .5 else sorte(x, z))
        for x, z, k, e, _ in A:   # des fougères au pied des sapins
            if e.startswith("sapin") and s.dedans(x, z) and R.arbre.query((x, z))[0] < 30:
                for _ in range(2): a, r, t = h.uniform(0, 6.283), .8 + h.random() * k, h.uniform(.85, 1.65); u, v = x + r * np.cos(a), z + r * np.sin(a); s.dedans(u, v) and s.bord(u, v) > 1.5 and s.touffe(u, v, t, t * .62, "fougere")
        T = []
        for _ in range(16000):   # les petites touffes devant la roue
            x, z = cote(h.integers(n), h.choice((-1, 1)) * (1.4 + 24 * h.random() ** 1.6))
            if s.dedans(x, z) and h.random() < .07 + .3 * lisse(.3, .8, bruit(x + 31, z + 12)) and s.bord(x, z) > .3: T.append((x, s.sol(x, z) - .02, z, *(np.array([1, .63]) * h.uniform(.28, 1.2)), h.choice((0, 1, 6, 7), p=(.42, .45, .06, .07))))
        T = np.array(T); T = T[[s.bord(x, z) > .45 * l for x, _, z, l in T[:, :4]]]; k = len(T); g = np.random.default_rng(27); v = g.random(k); brin = T[:, 5] < 2; sec = brin & (v < .7 * lisse(28, 44, T[:, 1])); T[sec, 5] = g.choice((2, 3, 5), sec.sum(), p=(.45, .25, .3)); T[brin & (v > .72), 5] = 4   # dans les hauteurs, de l'herbe sèche ; partout, un peu d'herbe rase
        s.pieds(g); r4 = lambda v: np.repeat(v, 4, 0); paquet.maille("touffes", 0, {"position": r4(T[:, :3]), "aC": np.c_[np.tile([[-.5, 0], [.5, 0], [.5, 1], [-.5, 1]], (k, 1)), r4(T[:, 5:])], "aS": r4(T[:, 3:5])}, np.arange(k)[:, None, None] * 4 + np.array([[0, 1, 2], [0, 2, 3]]), portee=62)
        niveau.dire(len(s.buissons), "buissons,", len(s.cartes["x"]), "cartes,", k, "touffes"); feuillages(s, paquet)
    T0, C0 = S.tableaux(); T, C = (np.concatenate(v) for v in zip((T0, C0), s.marques.tableaux())); C = emballage.octets(np.c_[C.reshape(-1, 3), np.repeat(np.r_[S.fondus(), s.marques.fondus()], 3)] * 255); q = np.c_[np.round(T.reshape(-1, 3) * 500), C].astype(np.int64); _, u, v = np.unique(q, axis=0, return_index=True, return_inverse=True); paquet.maille("troncs", -1, {"position": T.reshape(-1, 3)[u], "pigment": C[u]}, v.ravel())
    paquet.maille("lisseAretes", 21, *emballage.aretes(T0, C0.mean(1), lambda x, z: R.arbre.query(np.c_[x, z])[0] < 40), portee=80); peint.planche = planche.image(PLANCHE); return np.round(planche.PALETTE, 6).tolist()


def feuillages(s, paquet):
    """toutes les cartes en un maillage ; le jeu les range à chaque image, de la plus proche à la plus lointaine"""
    c = s.cartes; P, O, U, G, B, Q, I, deb, ray = [], [], [], [], [], [], [], [0], []; k = 0
    for x, y, z, l, a, nom, ton, biais, pose, miroir in zip(*c.values()):
        q = s.coins[nom]; X, Y, L, H = planche.DESSINS[nom][:4]; m = len(q); off = np.c_[(q[:, 0] - .5) * l * (-1 if miroir else 1), q[:, 1] * a]; P.append(np.tile((x, y, z), (m, 1))); O.append(off); U.append(np.c_[(X + q[:, 0] * L) / planche.L, 1 - (Y + (1 - q[:, 1]) * H) / planche.H]); G.append(np.tile(ton, (m, 1))); B.append(np.full((m, 1), biais)); Q.append(np.tile(pose, (m, 1)))
        I += [v for j in range(1, m - 1) for v in (k, k + j, k + j + 1)]; k += m; deb.append(len(I)); ray.append(np.hypot(*off.T).max())
    A = {n: np.concatenate(v).astype("f4") for n, v in zip(("position", "offset", "uv", "pigment", "bias", "pose"), (P, O, U, G, B, Q))}; f = lambda v: paquet.tableau(np.array(v, "f4"))
    paquet.boites[len(paquet.mailles)] = np.c_[np.arange(len(ray)), c["x"], c["z"], np.array(ray) + .5, np.array(c["y"]) + ray + .3]
    paquet.mailles.append({"matiere": "feuilles", "ordre": -2, "a": paquet.attributs(A), "i": paquet.tableau(np.array(I, "u2" if k < 65536 else "u4")), "cartes": {"x": f(c["x"]), "y": f(c["y"]), "z": f(c["z"]), "r": f(ray), "deb": paquet.tableau(np.array(deb, "u4"))}})
