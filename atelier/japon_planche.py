"""Le parcours japonais, les dessins des feuillages (feuilles.webp) : des bouquets de feuilles, posés une par une. À part de japon_arbres.py : elle met 15 s à se dessiner."""
import cv2, numpy as np

L, H, C = 2048, 1024, 256   # la planche : 8 × 4 cases
CASES = {"feuillu": (0, 4), "erable": (4, 2), "fleur": (6, 2), "cedre": (8, 4), "pin": (12, 2), "bambou": (14, 2), "buis": (16, 2), "loinf": (18, 3), "loinc": (21, 3), "fougere": (24, 2), "lierre": (26, 2), "glycine": (28, 2), "nenuphar": (30, 2)}   # nom : première case, combien


def planche():
    """-> (H, L, 2) : le ton (0 à l'ombre, 1 au soleil) et la découpe"""
    h = np.random.default_rng(5); S = 4; n = C * S; T, A = np.zeros((H, L), "f4"), np.zeros((H, L), "f4")
    def case(k, dessin):
        t, a = np.full((n, n), .4, "f4"), np.zeros((n, n), "f4"); dessin(t, a)
        m = (a > .5).astype("f4"); f = lambda q, s: cv2.GaussianBlur(q, (0, 0), s); w = f(m, 14) + 1e-4; t = np.where(m > 0, t, f(t * m, 14) / w)   # la couleur des feuilles déborde sous la découpe : pas de liseré gris
        y, x = (k // 8) * C, (k % 8) * C; T[y:y + C, x:x + C] = cv2.resize(t, (C, C), interpolation=cv2.INTER_AREA); A[y:y + C, x:x + C] = cv2.resize(f(a, 1.2), (C, C), interpolation=cv2.INTER_AREA)
    def feuille(t, a, x, y, l, w, ang, ton, forme="ovale", nervure=0.):
        u = np.linspace(0, np.pi, 9); prof = np.sin(u) ** (.8 if forme == "ovale" else 1.25); k = np.linspace(-1, 1, 9); P = np.r_[np.c_[k * l, prof * w], np.c_[k[::-1] * l, -prof[::-1] * w]]; c, s = np.cos(ang), np.sin(ang); Q = np.c_[x + P[:, 0] * c - P[:, 1] * s, y + P[:, 0] * s + P[:, 1] * c]
        q = lambda P: [np.round(P * 16).astype(np.int32)]; cv2.fillPoly(t, q(Q), float(np.clip(ton, 0, 1)), cv2.LINE_AA, 4); cv2.fillPoly(a, q(Q), 1., cv2.LINE_AA, 4)
        if nervure: D = np.r_[np.c_[k * l, prof * w * .1], np.c_[k[::-1] * l, -prof[::-1] * w]]; D = np.c_[x + D[:, 0] * c - D[:, 1] * s, y + D[:, 0] * s + D[:, 1] * c]; cv2.fillPoly(t, q(D), float(np.clip(ton - nervure, 0, 1)), cv2.LINE_AA, 4)
    ton = lambda v, x, bruit=.16: .5 - .42 * v - .14 * x + h.normal(0, bruit)   # la lumière vient d'en haut à gauche
    def feuillu(k, nb=230, l=(27, 46), w=(.42, .62), haut=.9):
        def f(t, a):
            lob = [(.42 * np.cos(e), .36 * np.sin(e), h.uniform(.36, .5)) for e in h.uniform(0, 6.283) + np.arange(5) * 1.257 + h.normal(0, .2, 5)]
            for _ in range(nb // 2): q, e = .66 * np.sqrt(h.random()), h.uniform(0, 6.283); m = h.uniform(*l) * 1.1; feuille(t, a, n / 2 + q * np.cos(e) * n * .5, n / 2 + q * np.sin(e) * haut * n * .5, m, m * w[1], h.uniform(0, 3.14), .16 - .2 * q * np.sin(e) + h.normal(0, .05))   # le fond du bouquet, à l'ombre
            Q = []
            for i in range(nb): x, y, r = lob[h.integers(5)]; q, e = r * np.sqrt(h.random()), h.uniform(0, 6.283); Q.append((x + q * np.cos(e), (y + q * np.sin(e)) * haut))
            Q.sort(key=lambda p: -p[1] + h.uniform(-.25, .25))   # celles du bas d'abord, celles du haut par-dessus
            for x, y in Q: m = h.uniform(*l); feuille(t, a, n / 2 + x * n * .5, n / 2 + y * n * .5, m, m * h.uniform(*w), h.uniform(0, np.pi), ton(y, x), nervure=.10)
        case(k, f)
    for i in range(4): feuillu(CASES["feuillu"][0] + i)
    for i in range(2): feuillu(CASES["buis"][0] + i, 420, (17, 27), (.5, .75), .82)
    def erable(t, a):   # de petites feuilles à cinq doigts, en étages plats
        for i in range(330):
            x, y = h.uniform(-.82, .82), h.choice([-.6, -.32, -.02, .28, .55]) + h.normal(0, .07); x *= np.sqrt(max(.05, 1 - (y / .95) ** 2)); w = h.uniform(0, 6.283); v = ton(y, x, .15); m = h.uniform(24, 36)
            for d in (-1.25, -.62, 0, .62, 1.25): feuille(t, a, n / 2 + x * n * .5 + np.cos(w + d) * m * .55, n / 2 + y * n * .5 + np.sin(w + d) * m * .55, m * (.75 if abs(d) > 1 else .95) * .7, m * .16, w + d, v + h.normal(0, .04), "pointe")
    for i in range(2): case(CASES["erable"][0] + i, erable)
    def fleur(t, a):   # une boule d'hortensia : des dizaines de petites fleurs à quatre pétales
        for i in range(430):
            q, e = np.sqrt(h.random()), h.uniform(0, 6.283); x, y = q * np.cos(e) * .84, q * np.sin(e) * .8; v = .62 - .42 * y - .16 * x - .30 * max(0, q - .55) + h.normal(0, .10); m = h.uniform(17, 24); w = h.uniform(0, 1.57)
            for d in range(4): feuille(t, a, n / 2 + x * n * .5 + np.cos(w + d * 1.571) * m * .62, n / 2 + y * n * .5 + np.sin(w + d * 1.571) * m * .62, m * .62, m * .5, w + d * 1.571, v + h.normal(0, .05))
    for i in range(2): case(CASES["fleur"][0] + i, fleur)
    def cedre(t, a):   # des rameaux serrés qui retombent en éventail
        Q = [(h.uniform(-.7, .7), h.uniform(-.62, .5)) for _ in range(170)]; Q.sort(key=lambda p: -p[1] + h.uniform(-.25, .25))
        for x, y in Q:
            if (x / .84) ** 2 + (y / .8) ** 2 > 1: continue
            v = ton(y, x, .10); s = np.sign(x) if abs(x) > .1 else h.choice([-1, 1]); w0 = np.pi / 2 - s * h.uniform(.35, 1.05)
            for j in range(13): d = (j - 6) * .15; m = h.uniform(44, 70) * (1 - abs(d) * .32); w = w0 + d; feuille(t, a, n / 2 + x * n * .5 + np.cos(w) * m * .7, n / 2 + y * n * .5 + np.sin(w) * m * .62, m * .62, h.uniform(6, 9), w, v + .20 - .34 * (np.sin(w) * .5 + .2) + h.normal(0, .07), "pointe")
    for i in range(4): case(CASES["cedre"][0] + i, cedre)
    def pin(t, a):   # un coussin d'aiguilles
        Q = [(h.uniform(-.8, .8), h.uniform(-.3, .34)) for _ in range(90)]; Q.sort(key=lambda p: -p[1])
        for x, y in Q:
            if abs(x) > .86 * np.sqrt(max(.02, 1 - (y / .42) ** 2)): continue
            v = .5 - 1. * y - .1 * x + h.normal(0, .08)
            for j in range(15): w = -np.pi / 2 + (j - 7) * .23 + h.normal(0, .05); m = h.uniform(46, 66); feuille(t, a, n / 2 + x * n * .5 + np.cos(w) * m * .6, n / 2 + y * n * .5 + np.sin(w) * m * .6, m * .6, 5.5, w, v + .16 * np.cos(w + np.pi / 2) + h.normal(0, .06), "pointe")
    for i in range(2): case(CASES["pin"][0] + i, pin)
    def bambou(t, a):   # des bouquets de lances qui pendent
        Q = [(h.uniform(-.75, .75), h.uniform(-.75, .55)) for _ in range(92)]; Q.sort(key=lambda p: -p[1] + h.uniform(-.3, .3))
        for x, y in Q:
            if x * x + y * y > .75: continue
            v = ton(y, x, .12); w0 = np.pi / 2 + h.normal(0, .5) - x * .7
            for j in range(5): w = w0 + (j - 2) * .36 + h.normal(0, .08); m = h.uniform(50, 78); feuille(t, a, n / 2 + x * n * .5 + np.cos(w) * m, n / 2 + y * n * .5 + np.sin(w) * m, m, h.uniform(8, 11.5), w, v + h.normal(0, .08), "pointe", .10)
    for i in range(2): case(CASES["bambou"][0] + i, bambou)
    def loinf(t, a):   # un arbre entier, de loin : une cime en boules
        B = [(.0, .30, .52), (-.42, .22, .38), (.44, .2, .38), (-.28, -.12, .42), (.3, -.14, .42), (0, -.42, .44), (-.5, .02, .28), (.52, .0, .28)]; B = [(x + h.normal(0, .05), y + h.normal(0, .05), r * h.uniform(.9, 1.1)) for x, y, r in B]
        for x, y, r in B:
            Q = [(np.sqrt(h.random()), h.uniform(0, 6.283)) for _ in range(95)]; Q.sort(key=lambda p: -p[0] * np.sin(p[1]) + h.uniform(-.2, .2))
            for q, e in Q: m = h.uniform(15, 26); u, v = q * np.cos(e), q * np.sin(e); feuille(t, a, n / 2 + (x + r * u) * n * .47, n / 2 + (y + r * v) * n * .47, m, m * .6, h.uniform(0, 3.14), .46 - .40 * v - .22 * u - .16 * y + h.normal(0, .08))
    for i in range(3): case(CASES["loinf"][0] + i, loinf)
    def loinc(t, a):   # un cèdre entier, de loin : la moitié de la largeur de sa case
        for y in np.linspace(.92, -.94, 26):
            l = .46 * np.clip((y + 1.02) / 1.3, .06, 1) ** .8 * h.uniform(.8, 1.12)
            for j in range(11): x = l * h.uniform(-1, 1); m = h.uniform(30, 46) * (.55 + .45 * min(1, l / .3)); s = np.sign(x + .001); feuille(t, a, n / 2 + x * n * .5, n / 2 + (y + .10 * abs(x) / .4) * n * .49, m, m * .42, np.pi / 2 - s * (.35 + 1.4 * abs(x)), .42 - .85 * x - .10 * y + h.normal(0, .11) + .12 * (j % 2), "pointe")
    for i in range(3): case(CASES["loinc"][0] + i, loinc)
    def fougere(t, a):
        for i in range(17):
            w = -np.pi / 2 + (i - 8) * .19 + h.normal(0, .05); lg = h.uniform(.75, 1.) * n * .62; tomb = (i - 8) * .06
            for q in np.linspace(.1, 1, 15): ww = w + tomb * q * q * 2.2; x, y = n / 2 + np.cos(ww) * lg * q * .8, n * .97 + np.sin(ww) * lg * q * (1.35 - .35 * abs(i - 8) / 8); m = 44 * (1 - q) ** .6 + 6; [feuille(t, a, x + np.cos(ww + s * 1.1) * m * .7, y + np.sin(ww + s * 1.1) * m * .7, m * .75, 9, ww + s * 1.1, .55 - .3 * (y / n - .5) + .12 * s + h.normal(0, .06), "pointe") for s in (-1, 1)]
    for i in range(2): case(CASES["fougere"][0] + i, fougere)
    for i in range(2): feuillu(CASES["lierre"][0] + i, 150, (24, 36), (.7, .9), .95)
    def glycine(t, a):
        for i in range(9):
            x = (i - 4) / 4 * .72 + h.normal(0, .03); lg = h.uniform(1.0, 1.75)
            for q in np.linspace(0, 1, 42): m = 26 * (1 - .75 * q) + 6; [feuille(t, a, n / 2 + x * n * .5 + h.normal(0, 26 * (1 - .7 * q)), n * .06 + q * lg * n * .5, m * .62, m * .46, h.uniform(0, 3.14), .75 - .35 * q + h.normal(0, .12)) for _ in range(3)]
    for i in range(2): case(CASES["glycine"][0] + i, glycine)
    return np.dstack([np.clip(T, 0, 1), np.clip(A, 0, 1)])


if __name__ == "__main__":
    from PIL import Image; import sys; p = planche(); im = np.dstack([p[..., 0] * p[..., 1] + .5 * (1 - p[..., 1])] * 3); im = np.where(p[..., 1:] > .46, np.array([24, 70, 30]) / 255 * (1 - p[..., :1]) + np.array([190, 226, 80]) / 255 * p[..., :1], .85); Image.fromarray((im * 255).astype("u1")).save(sys.argv[1])
