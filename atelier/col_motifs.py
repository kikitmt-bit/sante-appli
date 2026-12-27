"""Le petit col repeint, les dessins des ouvrages et des troncs (ouvrages.webp, 2048 × 2048) : la pierre sèche du muret, la roche, le bois, les écorces. Les mêmes noms que japon_motifs.py.
Chaque dessin est une bande qui se répète dans la longueur ; les couleurs sont celles du plein soleil, l'ombre et la lumière sont dans les sommets."""
import cv2, numpy as np
from col_pays import bruit, liss

T, M = 2048, 8
# nom : hauteur en points, longueur en mètres pour les 2048 points, hauteur en mètres ; un dessin qui se répète aussi en hauteur a un quatrième nombre. Un tronc : la longueur suit le tronc, la hauteur en fait le tour
BANDES = {"pierre": (352, 8., 1.30), "pierre2": (352, 8., 1.30), "roche": (448, 4., .85, 1), "bois": (160, 5., .5, 1), "hetre": (224, 5., 1., 1), "bouleau": (224, 4., 1., 1), "ecorce": (224, 4., 1., 1), "blanc": (64, 1., 1., 1)}
Y0, _y = {}, 0
for _k, _v in BANDES.items(): Y0[_k] = _y; _y += _v[0]
assert _y == T, _y
v3 = lambda *c: np.array(c, float)


def uv(bande, u, v):
    """la place dans l'image, pour u mètres le long et v mètres au-dessus du bas du dessin"""
    h, l, m = BANDES[bande][:3]; return np.stack(np.broadcast_arrays(np.asarray(u, float) / l, (Y0[bande] + M + (1 - np.asarray(v, float) / m) * (h - 2 * M)) / T), -1)


def _bande(quoi):
    """dessine une bande et la rend, toutes les autres vides"""
    I = np.zeros((T, T, 3), "f4"); h = np.random.default_rng(6)
    def grille(b): n, l, m = BANDES[b][:3]; n -= 2 * M; j, i = np.mgrid[0:n, 0:T] + .5; return i / T * l, (1 - j / n) * m, n, l, m
    def tour(X, Y, ech, g, o=3, ey=None, m=None):   # un bruit qui se referme en bout de bande ; m : et en hauteur
        l, ey = X.max(), ey or ech; w = liss(.82, 1, X / l); n = lambda q, r: bruit(q / ech + 200, r / ey + 90, 1, g, o); f = lambda r: np.where(w > 0, n(X, r) * (1 - w) + n(X - l, r) * w, n(X, r))
        if m is None: return f(Y)
        z = liss(.75, 1, Y / m); return f(Y) * (1 - z) + f(Y - m) * z
    def poser(b, C):
        n = BANDES[b][0]; C = np.clip(C, 0, 255); per = len(BANDES[b]) > 3; I[Y0[b] + M:Y0[b] + n - M] = C; I[Y0[b]:Y0[b] + M] = C[-M:] if per else C[:1]; I[Y0[b] + n - M:Y0[b] + n] = C[:M] if per else C[-1:]
    # le muret : des pierres plates, posées à sec, par lits ; volcaniques (grises, violacées, quelques-unes claires), du lichen, de la mousse
    PIERRES = np.array([(146, 136, 126), (128, 122, 120), (166, 152, 134), (112, 106, 108), (150, 118, 104), (190, 180, 160), (138, 132, 128), (158, 144, 126)], float)
    for nom, graine in (("pierre", 1), ("pierre2", 2)):
        if quoi != nom: continue
        X, Y, n, l, m = grille(nom); g = np.random.default_rng(graine); xx, yy = X + tour(X, Y, .10, 11 + graine, 2) * .018, Y + tour(X, Y, .55, 13 + graine, 3) * .060 + tour(X, Y, .09, 14 + graine, 2) * .020; bord, u, v, J_ = np.full(X.shape, .1), np.zeros(X.shape), np.zeros(X.shape), np.zeros(X.shape, int); y = -.10; nb = 0
        while y < m + .10:   # un lit après l'autre, plus gros en bas ; dans un lit, des pierres de longueurs inégales, leurs bouts un peu de biais
            e = g.uniform(.095, .185) * (1.22 - .34 * max(0, y) / m); T_ = [0.]
            while T_[-1] < l - .16: d = e * g.uniform(1.1, 3.1); T_.append(l if l - T_[-1] - d < .16 else T_[-1] + d)
            T_ = np.array(T_); T_ = T_ + g.uniform(0, l); lit = (yy >= y) & (yy < y + e); p = np.mod(xx[lit] + (yy[lit] - y - e / 2) * g.normal(0, .22) - T_[0], l); k = np.clip(np.searchsorted(T_ - T_[0], p, "right") - 1, 0, len(T_) - 2); x0, x1 = (T_ - T_[0])[k], (T_ - T_[0])[k + 1]; dx, dy = np.minimum(p - x0, x1 - p), np.minimum(yy[lit] - y, y + e - yy[lit]); r = .030
            bord[lit] = np.where((dx < r) & (dy < r), r - np.hypot(r - dx, r - dy), np.minimum(dx, dy)); u[lit], v[lit] = (p - (x0 + x1) / 2) / e, (yy[lit] - y - e / 2) / (e * .5); J_[lit] = nb + k; nb += len(T_) - 1; y += e
        u = np.clip(u, -1.6, 1.6)
        f, f2, f3 = tour(X, Y, .045, 3 + graine, 3), tour(X, Y, .16, 5 + graine, 3), tour(X, Y, .013, 21 + graine, 2); base = PIERRES[g.integers(0, len(PIERRES), nb)] * g.normal(1.08, .09, (nb, 1)); inc = g.normal(0, .28, nb)[J_]; C = base[J_]; bosse = np.clip(-.26 * u + .50 * v + inc * u + 1.3 * f2, -1, 1); creux = liss(.050, .006, bord)
        C = C * (1 + .20 * f + .16 * f3 + .20 * bosse)[..., None]; C = C * (1 - .34 * liss(.045, .012, bord) * liss(.25, -.5, v))[..., None]; C = C + (v3(224, 214, 190) - C) * (.34 * liss(.030, .012, bord) * liss(.30, .75, v) * liss(-.1, .2, f2 + .1))[..., None]   # l'arête du haut prend le soleil
        li = liss(.14, .22, tour(X, Y, .10, 31 + graine, 3) + .35 * tour(X, Y, .5, 32 + graine, 2)) * liss(.010, .022, bord); C = C + (v3(206, 204, 166) * (1 + .5 * f3)[..., None] - C) * (.62 * li)[..., None]; lo = liss(.245, .30, tour(X, Y, .075, 33 + graine, 3)) * liss(.012, .024, bord); C = C + (v3(226, 164, 70) - C) * (.62 * lo)[..., None]
        r = liss(.017, .004, bord)[..., None]; C = C * (1 - r) + v3(58, 52, 52) * (1 + .4 * f)[..., None] * r; mo = liss(.06, .19, tour(X, Y, .42, 41 + graine, 4) + .11 * liss(.45, 1.1, Y) + .06 * liss(.22, .0, Y) + .07 * creux - .01); mc = v3(138, 164, 62) * (1 + .75 * tour(X, Y, .05, 42 + graine, 3) + .20 * bosse + .4 * f3)[..., None]; mo = (mo * .86)[..., None]; C = C * (1 - mo) + mc * (1 - .52 * r) * mo; poser(nom, C)
    # la roche : les pierres du dessus, une à une ; du lichen en taches rondes, de la mousse
    if quoi == "roche":
        X, Y, n, l, m = grille("roche"); f, f2, f3 = tour(X, Y, .05, 51, 4, m=m), tour(X, Y, .3, 52, 3, m=m), tour(X, Y, .012, 53, 2, m=m); C = v3(164, 152, 138) * (1 + .34 * f + .22 * f2 + .20 * f3)[..., None]; li = liss(.08, .17, tour(X, Y, .10, 54, 3, m=m) + .3 * f2)[..., None]; C = C + (v3(212, 210, 172) * (1 + .5 * f3)[..., None] - C) * .66 * li; lo = liss(.20, .26, tour(X, Y, .08, 55, 3, m=m))[..., None]; C = C + (v3(230, 170, 78) - C) * .6 * lo
        mo = liss(.02, .16, tour(X, Y, .34, 56, 4, m=m))[..., None] * .85; C = C * (1 - mo) + v3(146, 170, 66) * (1 + .7 * tour(X, Y, .04, 57, 3, m=m) + .4 * f3)[..., None] * mo; poser("roche", C)
    # le bois de la glissière : du mélèze passé au soleil, ses fentes, ses nœuds
    if quoi == "bois":
        X, Y, n, l, m = grille("bois"); f = tour(X, Y, 1.2, 61, 4, .030, m=m); g_ = tour(X, Y, .45, 62, 3, .012, m=m); C = v3(202, 166, 124) * (1 + .50 * f + .34 * g_ + .16 * tour(X, Y, .5, 63, 2, m=m))[..., None]; k = liss(.20, .27, tour(X, Y, .9, 64, 3, .016, m=m))[..., None]; C = C * (1 - .46 * k); gr = liss(-.05, .25, tour(X, Y, .9, 65, 3, .20, m=m))[..., None]; C = C * (1 - .42 * gr) + v3(186, 178, 166) * (1 + .4 * f + .3 * g_)[..., None] * .42 * gr
        for _ in range(13): x, y = h.uniform(0, l), h.uniform(.05, m - .05); d = np.hypot((X - x) / 1.7, Y - y); C = C * (1 - .55 * liss(.016, .006, d) - .16 * liss(.030, .018, d) * (np.sin(d * 900) * .5 + .5))[..., None]
        poser("bois", C)
    # le hêtre : une écorce lisse et grise, des lichens, de la mousse d'un côté
    if quoi == "hetre":
        X, Y, n, l, m = grille("hetre"); f, f2, f3 = tour(X, Y, .10, 71, 4, .16, m=m), tour(X, Y, .5, 72, 3, .3, m=m), tour(X, Y, .02, 73, 2, .05, m=m); C = v3(178, 170, 152) * (1 + .26 * f + .22 * f2 + .16 * f3)[..., None]; r = liss(.17, .24, tour(X, Y, .030, 74, 3, .35, m=m))[..., None]; C = C * (1 - .24 * r); li = liss(.10, .20, tour(X, Y, .16, 75, 3, m=m))[..., None]; C = C + (v3(206, 210, 178) - C) * .55 * li; mo = liss(.05, .20, tour(X, Y, .9, 76, 3, .30, m=m))[..., None] * .62; poser("hetre", C * (1 - mo) + v3(128, 150, 66) * (1 + .7 * f)[..., None] * mo)
    # le bouleau : blanc, des traits en travers, des losanges noirs
    if quoi == "bouleau":
        X, Y, n, l, m = grille("bouleau"); f, f2 = tour(X, Y, .06, 81, 3, .3, m=m), tour(X, Y, .4, 82, 3, .4, m=m); C = v3(240, 234, 218) * (1 + .13 * f + .10 * f2)[..., None]; C = C + (v3(232, 196, 160) - C) * (.40 * liss(.05, .24, tour(X, Y, .22, 83, 3, .6, m=m)))[..., None]
        for _ in range(170): x, y, a, b = h.uniform(.05, l - .05), h.uniform(0, m), h.uniform(.003, .007), h.uniform(.03, .13); dy = np.abs((Y - y + m / 2) % m - m / 2); k = liss(1.15, .8, np.hypot((X - x) / a, dy / b)); C = C * (1 - .72 * k)[..., None]
        for _ in range(9): x, y, a = h.uniform(.1, l - .1), h.uniform(0, m), h.uniform(.04, .08); dy = np.abs((Y - y + m / 2) % m - m / 2); k = liss(1.1, .8, np.abs(X - x) / a * .8 + dy / (a * 1.6) + 1.2 * f); C = C * (1 - .80 * k)[..., None]
        poser("bouleau", C)
    # l'écorce des chênes et des épicéas : des plaques, des fentes dans la longueur
    if quoi == "ecorce":
        X, Y, n, l, m = grille("ecorce"); f = tour(X, Y, .30, 91, 4, .045, m=m); f2 = tour(X, Y, .05, 92, 3, .03, m=m); C = v3(158, 128, 100) * (1 + .46 * f + .30 * f2)[..., None]; k = liss(.03, .16, tour(X, Y, .42, 93, 3, .035, m=m))[..., None]; C = C * (1 - .50 * k); mo = liss(.08, .2, tour(X, Y, .8, 94, 3, .4, m=m))[..., None] * .5; poser("ecorce", C * (1 - mo) + v3(128, 146, 70) * (1 + .6 * f)[..., None] * mo)
    return I[Y0[quoi]:Y0[quoi] + BANDES[quoi][0]]


def dessiner():
    from concurrent.futures import ProcessPoolExecutor
    with ProcessPoolExecutor(6) as E: L = list(E.map(_bande, [b for b in BANDES if b != "blanc"]))
    return np.clip(np.round(np.concatenate([*L, np.full((BANDES["blanc"][0], T, 3), 235.)])), 0, 255).astype("u1")


if __name__ == "__main__":
    import sys; from PIL import Image; Image.fromarray(dessiner()).save(sys.argv[1])
