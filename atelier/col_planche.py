"""Le petit col repeint, les dessins de ce qui pousse. feuilles.webp : les bouquets des arbres (ceux du Japon qui vont ici, plus le bouleau et le genêt) ; touffes.webp : huit touffes d'herbes et de fleurs de montagne."""
import cv2, numpy as np

L, H, C = 2048, 1024, 256   # la planche : 8 × 4 cases
CASES = {"feuillu": (0, 4), "bouleau": (4, 2), "leger": (28, 2), "epicea": (8, 4), "genet": (12, 2), "tige": (14, 2), "buis": (16, 2), "loinf": (18, 3), "loinc": (21, 3), "fougere": (24, 2), "lierre": (26, 2), "cime": (30, 2)}   # nom : première case, combien


def planche():
    """-> (H, L, 2) : le ton (0 à l'ombre, 1 au soleil) et la découpe"""
    import japon_planche; R = japon_planche.planche(); h = np.random.default_rng(15); S = 4; n = C * S
    def case(k, dessin):
        t, a = np.full((n, n), .4, "f4"), np.zeros((n, n), "f4"); dessin(t, a); m = (a > .5).astype("f4"); f = lambda q, s: cv2.GaussianBlur(q, (0, 0), s); w = f(m, 14) + 1e-4; t = np.where(m > 0, t, f(t * m, 14) / w); y, x = (k // 8) * C, (k % 8) * C
        R[y:y + C, x:x + C, 0] = np.clip(cv2.resize(t, (C, C), interpolation=cv2.INTER_AREA), 0, 1); R[y:y + C, x:x + C, 1] = np.clip(cv2.resize(f(a, 1.2), (C, C), interpolation=cv2.INTER_AREA), 0, 1)
    def feuille(t, a, x, y, l, w, ang, ton, pointe=.8):
        u = np.linspace(0, np.pi, 9); prof = np.sin(u) ** pointe; k = np.linspace(-1, 1, 9); P = np.r_[np.c_[k * l, prof * w], np.c_[k[::-1] * l, -prof[::-1] * w]]; c, s = np.cos(ang), np.sin(ang); q = [np.round(np.c_[x + P[:, 0] * c - P[:, 1] * s, y + P[:, 0] * s + P[:, 1] * c] * 16).astype(np.int32)]; cv2.fillPoly(t, q, float(np.clip(ton, 0, 1)), cv2.LINE_AA, 4); cv2.fillPoly(a, q, 1., cv2.LINE_AA, 4)
    def bouleau(t, a):   # des rameaux fins qui pendent, de petites feuilles en losange
        B = [(h.uniform(-.72, .72), h.uniform(-.92, .15)) for _ in range(44)]; B.sort(key=lambda p: -p[1] + h.uniform(-.2, .2))
        for x, y in B:
            lg = h.uniform(.55, 1.05) * (1 - .35 * abs(x)); dev = h.uniform(-.10, .10) + .10 * x; m = int(18 * lg)
            for q in np.linspace(0, 1, m):
                X, Y = x + dev * q * q * 2, y + lg * q
                if X * X / .80 + Y * Y / .92 > 1: continue
                for s in (-1, 1): e = h.uniform(17, 25); feuille(t, a, n / 2 + X * n * .5 + s * e * .8 + h.normal(0, 5), n / 2 + Y * n * .5 + h.normal(0, 6), e, e * h.uniform(.50, .66), np.pi / 2 - s * h.uniform(.5, 1.1), .56 - .34 * y - .16 * X + h.normal(0, .15), 1.1)
    for i in range(2): case(CASES["bouleau"][0] + i, bouleau)
    def leger(t, a):   # le bouleau : une poignée de petites feuilles, au contour irrégulier, avec du jour dedans ; quelques rameaux qui pendent
        w0 = h.uniform(0, 6.283, 4); F = []
        for i in range(430):
            w = h.uniform(0, 6.283); bord = .60 + .15 * np.sin(2 * w + w0[0]) + .11 * np.sin(3 * w + w0[1]) + .08 * np.sin(5 * w + w0[2]); r = bord * h.random() ** .62; F.append((np.cos(w) * r, np.sin(w) * r * .84 - .10))
        for i in range(9):
            x, y = h.uniform(-.58, .58), h.uniform(.05, .32); [F.append((x + h.normal(0, .035), y + q)) for q in np.arange(0, h.uniform(.20, .46), .042)]
        F.sort(key=lambda f: -f[1] + h.uniform(-.25, .25))
        for X, Y in F: e = h.uniform(19, 28); feuille(t, a, n / 2 + X * n * .5, n / 2 + Y * n * .5, e, e * h.uniform(.56, .74), np.pi / 2 + h.normal(0, .75), .56 - .38 * Y - .18 * X + h.normal(0, .14), 1.0)
    for i in range(2): case(CASES["leger"][0] + i, leger)
    def epicea(t, a):   # un étage d'épicéa vu de face : des rameaux qui partent du tronc et retombent, frangés d'aiguilles
        B = [(x + h.normal(0, .05), h.uniform(-.10, .10)) for x in np.r_[np.linspace(-1, 1, 11), np.linspace(-.8, .8, 8)]]; B.sort(key=lambda b: abs(b[0]) + h.uniform(-.4, .4), reverse=True)
        for x, dy in B:
            lx, ly = x * .90, .16 + .34 * (1 - abs(x)) + dy + .10 * abs(x); m = int(16 + 18 * np.hypot(lx, ly)); X0 = Y0 = None
            for q in np.linspace(0, 1, m):
                X, Y = n / 2 + lx * q * n * .5, n * (.5 + .5 * (-.52 + (ly + .30) * q ** 1.7 + .10 * q)); ang = np.arctan2(1.1 * q ** .8 + .25, x * 1.4 + 1e-3); lg = (52 - 26 * q) * h.uniform(.8, 1.15); ton = .74 - .46 * (Y / n - .24) / .60 - .10 * x + .16 * q + h.normal(0, .10)
                for s_ in (-1, 1): w = ang + s_ * h.uniform(.45, .95); feuille(t, a, X + np.cos(w) * lg * .7, Y + np.sin(w) * lg * .7, lg, 9.5, w, ton + .06 * s_ * np.sign(x) - (.10 if np.sin(w) > .8 else 0), .6)
                feuille(t, a, X, Y, 26, 11, ang, ton + .08, .7)
    for i in range(4): case(CASES["epicea"][0] + i, epicea)
    def fougere(t, a):   # une touffe de fougères : des plumes entières, qui s'ouvrent du pied et retombent
        for i in sorted(range(11), key=lambda i: -abs(i - 5)):
            w = (i - 5) * .235 + h.normal(0, .05); lg = h.uniform(.86, 1.06) * (1 - .035 * abs(i - 5)) * n * .88; q = np.linspace(0, 1, 26); X = n / 2 + np.sin(w) * lg * q + np.sign(w) * abs(w) * 60 * q ** 2; Y = n * .97 - np.cos(w) * lg * q + (40 + 190 * abs(w)) * q ** 2.4; an = np.arctan2(np.gradient(Y), np.gradient(X)); to = -.26 + .085 * (5 - abs(i - 5)) + h.uniform(-.09, .09)
            for j in range(3, 26):
                l = 88 * np.sin(np.pi * np.clip(q[j] * .86 + .10, 0, 1)) ** .8 + 8
                for s_ in (-1, 1): e = an[j] + s_ * 1.12; feuille(t, a, X[j] + np.cos(e) * l * .5, Y[j] + np.sin(e) * l * .5, l * .56, 8.5, e, .62 - .52 * (Y[j] / n - .36) + .12 * s_ * np.sign(w + 1e-3) + to + h.normal(0, .06), .7)
                feuille(t, a, X[j], Y[j], 22, 5, an[j], .80 + to, .5)
    for i in range(2): case(CASES["fougere"][0] + i, fougere)
    def tiges(t, a):   # le genêt : des baguettes vertes, dressées
        for i in range(150): x = h.uniform(-.62, .62); w = -np.pi / 2 + x * .75 + h.normal(0, .12); lg = h.uniform(.55, 1.) * n * .46; x0, y0 = n / 2 + x * n * .34, n * h.uniform(.62, .96); feuille(t, a, x0 + np.cos(w) * lg, y0 + np.sin(w) * lg, lg, h.uniform(4.5, 7), w, .52 - .25 * x + h.normal(0, .16) - .3 * (y0 / n - .8), .5)
    for i in range(2): case(CASES["tige"][0] + i, tiges)
    def genet(t, a):   # ses fleurs, serrées le long des baguettes
        for i in range(38):
            x = h.uniform(-.62, .62); w = -np.pi / 2 + x * .8 + h.normal(0, .10); lg = h.uniform(.7, 1.) * n * .78; x0, y0 = n / 2 + x * n * .40, n * h.uniform(.78, .98)
            for q in np.linspace(.30, 1, 15):
                if h.random() < .30: continue
                X, Y = x0 + np.cos(w) * lg * q + h.normal(0, 8), y0 + np.sin(w) * lg * q + h.normal(0, 5); v = .66 - .22 * x + .20 * q - .30 * (Y / n - .4) + h.normal(0, .13); e = h.uniform(13, 19); feuille(t, a, X, Y - e * .5, e * .9, e * .62, w + h.normal(0, .5), v + .10, .7); feuille(t, a, X + h.normal(0, 4), Y + e * .35, e * .72, e * .46, w + h.normal(0, .8), v - .16, .8)
    for i in range(2): case(CASES["genet"][0] + i, genet)
    def etage(t, a, g, cx, y0, l, ht, ton0):   # le même étage de rameaux qu'epicea(), posé dans un arbre : cx, y0 le tronc en haut de l'étage ; l sa demi-largeur, ht sa retombée, en points
        nb = int(np.clip(7 + l / 26, 7, 17)); B = [(x + g.normal(0, .06), g.uniform(-.12, .12)) for x in np.linspace(-1, 1, nb)]; B += [(x * .62, g.uniform(-.05, .16)) for x in np.linspace(-1, 1, nb // 2 + 2)]; B.sort(key=lambda b: abs(b[0]) + g.uniform(-.4, .4), reverse=True); e = np.clip(l / 440, .06, 1)
        for x, dy in B:
            lx, ly = x * l * .92, ht * (.80 + .34 * (1 - abs(x)) + dy); m = int(6 + 26 * e)
            for q in np.linspace(.08, 1, m):
                X, Y = cx + lx * q, y0 + ly * (.12 * q + .88 * q ** 1.7); ang = np.arctan2(ly * (.12 + 1.5 * q ** .7), lx + 1e-3); lg = (56 - 26 * q) * (.30 + .70 * e) * g.uniform(.8, 1.15); ton = ton0 - .20 + .46 * q ** .8 - .10 * q ** 6 + g.normal(0, .08)   # sombre sous l'étage d'au-dessus, clair au bout des rameaux
                for s_ in (-1, 1): w = ang + s_ * g.uniform(.45, .95); feuille(t, a, X + np.cos(w) * lg * .7, Y + np.sin(w) * lg * .7, lg, 3.5 + 6 * e, w, ton - (.10 if np.sin(w) > .8 else 0), .6)
                feuille(t, a, X, Y, 9 + 17 * e, 4 + 7 * e, ang, ton + .08, .7)
    def sapin(t, a, g, bas, haut, large, k, tronc=0.):   # des étages empilés du pied à la pointe, serrés vers le haut, jamais deux pareils ; bas, haut : de 0 (le bas de la case) à 1
        y_ = lambda q: n * (.985 - .97 * q); v = 1 - (1 - np.linspace(0, 1, k)) ** 1.25; pas = np.gradient(v); w0 = g.uniform(0, 6.28)
        cv2.fillPoly(t, [np.array([[n / 2 - large * n * .30, y_(bas) - 6], [n / 2 + large * n * .30, y_(bas) - 6], [n / 2, y_(haut)]], np.int32)], .16); cv2.fillPoly(a, [np.array([[n / 2 - large * n * .30, y_(bas) - 6], [n / 2 + large * n * .30, y_(bas) - 6], [n / 2, y_(haut)]], np.int32)], 1.)   # le fond : l'ombre du dedans, jamais le ciel
        for i in range(k):
            l = n * large * ((1 - v[i]) ** .90 + .012) * (1 + .10 * np.sin(i * 2.4 + w0) + g.normal(0, .05)); ht = n * .97 * (haut - bas) * (pas[i] * 1.35 + .035 * (1 - v[i])); y0 = y_(bas + (haut - bas) * v[i]) - ht * (.92 if i < k - 1 else .55); etage(t, a, g, n / 2 + g.normal(0, .010) * l, max(y0, y_(haut) + 16), l, ht, .40 + g.normal(0, .05) + .08 * v[i])
        [feuille(t, a, n / 2, y_(haut) + d, 30, w, np.pi / 2, .58, .6) for d, w in ((-14, 5), (16, 8), (44, 12))]   # la flèche
    for i in range(3): case(CASES["loinc"][0] + i, lambda t, a: sapin(t, a, np.random.default_rng(210 + i), .0, .965, .235, 13))
    for i in range(2): case(CASES["cime"][0] + i, lambda t, a: sapin(t, a, np.random.default_rng(310 + i), .15, .965, .252, 6))   # la pointe d'un épicéa vu de près, ses rameaux du bas entiers dans la case (coupés, ils font une ligne droite en travers de l'arbre) : les mêmes étages, à la même échelle que ceux d'en dessous (avant le 29/12, un sapin entier en petit : un autre style)
    def loinf(t, a):   # un feuillu entier, de loin : une cime en boules, pleine
        B = [(x + h.normal(0, .05), y + h.normal(0, .05), r * h.uniform(.9, 1.1)) for x, y, r in ((.0, .30, .52), (-.42, .22, .38), (.44, .2, .38), (-.28, -.12, .42), (.3, -.14, .42), (0, -.42, .44), (-.5, .02, .28), (.52, .0, .28))]
        for x, y, r in B: [cv2.circle(I_, (int((n / 2 + x * n * .47) * 16), int((n / 2 + y * n * .47) * 16)), int(r * .70 * n * .47 * 16), v, -1, cv2.LINE_AA, 4) for I_, v in ((t, .20 - .06 * y), (a, 1.))]
        for x, y, r in B:
            for q, e in sorted([(np.sqrt(h.random()), h.uniform(0, 6.283)) for _ in range(105)], key=lambda p: -p[0] * np.sin(p[1]) + h.uniform(-.2, .2)): m = h.uniform(15, 26); u, v = q * np.cos(e), q * np.sin(e); feuille(t, a, n / 2 + (x + r * u) * n * .47, n / 2 + (y + r * v) * n * .47, m, m * .6, h.uniform(0, 3.14), .46 - .40 * v - .22 * u - .16 * y + h.normal(0, .08))
    for i in range(3): case(CASES["loinf"][0] + i, loinf)
    return R


def touffes():
    """huit touffes, dessinées deux fois, 1024 × 1024 : hautes herbes, herbe courte, graminées dorées, marguerites et boutons d'or, centaurées et œillets, digitales, gentiane jaune, trèfle et pensées. L'herbe prend la couleur du sol ; les fleurs ont la leur"""
    S = 4; n = 256 * S; O = []
    for i_ in range(16):   # deux jeux de huit : la carte graphique prend l'un ou l'autre, à l'endroit ou retourné, d'après la place de la touffe (jherbe, col.js) ; avec un seul dessin par sorte, on voyait la même touffe partout (Kiki, 29/12)
        k, deux = i_ % 8, i_ >= 8
        if k == 0: h = np.random.default_rng(31 if deux else 9)
        A, K = np.zeros((n, n), "f4"), np.ones((n, n, 3), "f4") * .7; bord = np.random.default_rng(700 + i_)   # aucun brin ne sort de sa case : coupé net par le bord, il faisait des murs d'herbe tout droits au loin (30/12)
        vert = (1, 1, 1) if k in (0, 1, 2) else (.72, .98, .38)
        def forme(P, c): q = [np.round(np.asarray(P) * 16).astype(np.int32)]; cv2.fillPoly(A, q, 1., cv2.LINE_AA, 4); cv2.fillPoly(K, q, tuple(float(v) for v in c), cv2.LINE_AA, 4)
        def ovale(x, y, r, r2, c, w=0.): [cv2.ellipse(I_, (int(x * 16), int(y * 16)), (int(r * 16), int(r2 * 16)), w, 0, 360, v, -1, cv2.LINE_AA, 4) for I_, v in ((K, tuple(float(q) for q in c)), (A, 1.))]
        def brin(x0, lg, a, w, ton, plie=1., c=None):
            t = np.linspace(0, 1, 11); pied = n - 2 - n * (1.05 * (x0 - .5) ** 2 + h.uniform(0, .055)); X = x0 * n + np.sin(a) * lg * t + np.sign(a) * plie * 60 * t ** 2.6 * min(1, abs(a) * 3 + .3); X = x0 * n + (X - x0 * n) * min(1., (n * bord.uniform(.40, .47) - abs(x0 * n - n / 2) * (1 if (X[-1] > x0 * n) == (x0 > .5) else -1)) / max(1., abs(X[-1] - x0 * n))); Y = pied - np.cos(a) * lg * t + plie * abs(a) * 70 * t ** 2.8; l = w * (1 - t ** 1.7) * np.clip(.30 + t * 4, 0, 1) + .5; to = ton * ((.90 + .22 * t) if k in (1, 7) else (.82 + .34 * t)); c = vert if c is None else c
            for i in range(10): forme([(X[i] - l[i], Y[i]), (X[i] + l[i], Y[i]), (X[i + 1] + l[i + 1], Y[i + 1]), (X[i + 1] - l[i + 1], Y[i + 1])], [min(1.6, v * to[i]) for v in c])
            return X[-1], Y[-1], a
        nb, l0, l1, w, ev = [(170, .58, .97, 7.6, .50), (210, .32, .62, 7, .82), (140, .48, .80, 7, .50), (140, .40, .70, 7.4, .66), (140, .40, .68, 7.4, .66), (56, .28, .50, 9, .86), (24, .22, .42, 12.5, .95), (180, .22, .43, 7.6, .92)][k]
        if deux: nb, l0, l1, ev = int(nb * .82), l0 * .72, l1 * .94, ev * 1.22   # le second jeu : plus ouvert, plus inégal   # des touffes bien pleines, à brins fins : le vide d'une carte se peint aussi, et ne cache rien (27/12 : l'herbe repeignait plus de deux fois l'écran)
        e_ = .30 if k in (1, 3, 4, 7) else .34; B = [(.5 + h.uniform(-e_, e_), h.random()) for _ in range(nb)]; B.sort(key=lambda p: p[1])
        for x0, prof in B: brin(x0, h.uniform(l0, l1) * n * (1 - .40 * abs(x0 - .5)), (x0 - .5) * ev * .58 / e_ + h.normal(0, .16), w * h.uniform(.8, 1.2), np.clip(.44 + .50 * prof + h.normal(0, .15), .26, 1.10))   # derrière, plus sombre ; devant, plus clair
        tete = lambda m, lo, hi, e=.5, c=(.86, .98, .50): [brin(x, h.uniform(lo, hi) * n * (1 - .25 * abs(x - .5)), (x - .5) * e + h.normal(0, .10), 3.4, h.uniform(.7, .95), .5, c) for x in h.uniform(.16, .84, int(m * (.6 if deux else 1)))]
        if k == 0:
            for x, y, a in tete(9, .72, .95, c=(1.15, 1.08, .62)): [ovale(x + h.normal(0, 7) - np.sin(a) * q * 100, y + q * 100, h.uniform(4.5, 7), h.uniform(9, 14), np.array((1.24, 1.16, .86)) * h.uniform(.8, 1.05), h.uniform(-30, 30)) for q in np.linspace(0, 1, 11)]
        if k == 2:   # des panicules fines, blondes
            for x, y, a in tete(13, .62, .97, .6, (1.12, 1.08, .84)):
                for q in np.linspace(0, 1, 16): d = (6 + 34 * q) * h.uniform(-1, 1); ovale(x + d - np.sin(a) * q * 150, y + q * 150 + abs(d) * .3, h.uniform(4, 6.5), h.uniform(8, 13), np.array((1.26, 1.19, 1.0)) * h.uniform(.72, 1.06), d * 1.2)
        if k == 3:
            for j, (x, y, a) in enumerate(tete(17, .50, .93)):
                x = float(np.clip(x, 50, n - 50))
                if j % 5 != 4:   # une marguerite : ses pétales, son cœur
                    r = h.uniform(26, 36); pl = h.uniform(.52, .85); w0 = h.uniform(0, 1); ovale(x, y, r * .8, r * .8 * pl, (1.20, 1.22, 1.26))
                    for q in range(13): e = w0 + q * 6.283 / 13; ovale(x + np.cos(e) * r * .62, y + np.sin(e) * r * .62 * pl, r * .40, r * .15, np.array((1.60, 1.58, 1.50)) * (.86 if np.sin(e) > .3 else 1.), np.degrees(np.arctan2(np.sin(e) * pl, np.cos(e))))
                    ovale(x, y - 2, r * .30, r * .24 * (pl + .2), (1.46, 1.04, .16)); ovale(x - 2, y - 5, r * .18, r * .13, (1.60, 1.30, .34))
                else: r = h.uniform(13, 18); ovale(x, y, r, r * .74, (1.40, 1.10, .10)); ovale(x - 2, y - 4, r * .62, r * .42, (1.60, 1.44, .36))
        if k == 4:
            for j, (x, y, a) in enumerate(tete(17, .46, .90)):
                x = float(np.clip(x, 46, n - 46)); c = np.array([(.74, .58, 1.42), (1.26, .52, 1.12), (.60, .70, 1.50), (1.46, .74, 1.02)][j % 4]); r = h.uniform(19, 27)
                for q in range(15): e = q * 6.283 / 15 + h.normal(0, .1); ovale(x + np.cos(e) * r * .60, y - 3 + np.sin(e) * r * .46, r * .46, r * .13, c * (1.06 if np.sin(e) < 0 else .78), np.degrees(np.arctan2(np.sin(e) * .75, np.cos(e))) + h.normal(0, 8))
                ovale(x, y - 3, r * .34, r * .27, c * .72); ovale(x, y + r * .42, r * .24, r * .28, (.36, .52, .24))
        if k == 5:   # les digitales : une hampe, ses clochettes d'un côté
            for x0, a in ((.50, .02), (.30, -.10), (.70, .11), (.41, -.05)):
                lg = h.uniform(.80, .96) * n if x0 == .50 else h.uniform(.58, .84) * n; x, y, _ = brin(x0, lg, a, 6, .85, .3, (.62, .86, .38)); X0, Y0_ = x - np.sin(a) * lg, y + np.cos(a) * lg
                for q in np.linspace(.40, .97, 24):
                    t = (q - .40) / .57; X, Y = X0 + np.sin(a) * lg * q, Y0_ - np.cos(a) * lg * q; r = 22 * (1 - t) ** .75 + 5
                    for s in (h.choice([-1, 1]), h.choice([-1, 1])): c = np.array((1.24, .56, 1.04)) * h.uniform(.78, 1.08) * (1.05 if s < 0 else .84); ovale(X + s * r * .85, Y + r * .4, r * .92, r * .54, c, s * 38); ovale(X + s * r * 1.45, Y + r * .86, r * .42, r * .30, c * 1.24, s * 38)
        if k == 6:   # la gentiane jaune : de larges feuilles nervurées, des couronnes de fleurs autour de la tige
            for q in range(11): x0 = .5 + (q - 5) * .035; a = (q - 5) * .30; lg = n * h.uniform(.26, .40); t = np.linspace(0, 1, 9); X, Y = x0 * n + np.sin(a) * lg * t, n - 4 - np.cos(a) * lg * t + abs(a) * 50 * t ** 2; l = 38 * np.sin(np.pi * np.clip(t * .92 + .06, 0, 1)) ** .8; to = h.uniform(.75, 1.05); forme(np.r_[np.c_[X - l * np.cos(a), Y - l * np.sin(a)], np.c_[X + l * np.cos(a), Y + l * np.sin(a)][::-1]], np.array((.70, .98, .46)) * to); forme(np.r_[np.c_[X - l * .08, Y], np.c_[X + l * np.cos(a) * .92, Y + l * np.sin(a) * .92][::-1]], np.array((.84, 1.10, .54)) * to)
            for x0, a, lg in ((.50, .02, .95), (.42, -.07, .76)):
                x, y, _ = brin(x0, lg * n, a, 9, .9, .2, (.70, .92, .40)); X0, Y0_ = x - np.sin(a) * lg * n, y + np.cos(a) * lg * n
                for q in (.46, .58, .69, .79, .88, .96): X, Y = X0 + np.sin(a) * lg * n * q, Y0_ - np.cos(a) * lg * n * q; r = 62 * (1.12 - q); ovale(X, Y + 8, r * 1.25, r * .42, (.62, .88, .36)); [ovale(X + h.uniform(-1, 1) * r * 1.1, Y - h.uniform(0, 1) * r * .55, 9, 13, np.array((1.56, 1.30, .28)) * h.uniform(.78, 1.06), h.uniform(-40, 40)) for _ in range(17)]
        if k == 7:
            for i in range(80): x, y = h.uniform(.10, .90) * n, n * h.uniform(.60, .95); r = h.uniform(11, 17); c = np.array((.74, 1.02, .46)) * h.uniform(.70, 1.12); [ovale(x + np.cos(e) * r * .7, y + np.sin(e) * r * .55, r * .72, r * .52, c, np.degrees(e)) for e in (-1.57, .52, 2.62)]
            for j, (x, y, a) in enumerate(tete(15, .34, .58)): c = [(.70, .46, 1.34), (1.54, 1.28, .30), (1.44, .92, 1.10)][j % 3]; r = h.uniform(12, 17); [ovale(x + dx * r, y + dy * r, r * .74, r * .62, np.array(c) * f_) for dx, dy, f_ in ((-.45, -.45, .92), (.45, -.45, .92), (-.55, .2, 1.05), (.55, .2, 1.05), (0, .55, 1.12))]; ovale(x, y + 2, r * .28, r * .24, (1.5, 1.2, .2))
        f = lambda q: cv2.GaussianBlur(q, (0, 0), 12); m = (A > .5).astype("f4"); w_ = f(m) + 1e-4; K = np.where(m[..., None] > 0, K, f(K * m[..., None]) / w_[..., None]); O.append(np.dstack([cv2.resize(K, (256, 256), interpolation=cv2.INTER_AREA) * 160, cv2.resize(cv2.GaussianBlur(A, (0, 0), 1.2), (256, 256), interpolation=cv2.INTER_AREA) * 255]))
    return np.clip(np.concatenate([np.concatenate(O[j:j + 4], 1) for j in range(0, 16, 4)]), 0, 255)


if __name__ == "__main__":
    import sys; from PIL import Image
    if sys.argv[2:] == ["touffes"]: t = touffes(); a = t[..., 3:] / 255; fond = np.array([70, 96, 50]); c = np.clip(t[..., :3] * np.array([.86, 1.18, .42]) * 1.0, 0, 255); Image.fromarray(np.clip(np.where(a > .42, c, fond), 0, 255).astype("u1")).save(sys.argv[1])
    else: p = planche(); im = np.where(p[..., 1:] > .46, np.array([24, 70, 30]) * (1 - p[..., :1]) + np.array([200, 230, 84]) * p[..., :1], 216); Image.fromarray(im.astype("u1")).save(sys.argv[1])
