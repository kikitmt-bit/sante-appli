"""Le parcours japonais, les dessins des ouvrages (ouvrages.webp, 2048 × 2048) : pierres, tuiles, façades, planches. Chaque dessin est une bande qui se répète dans la longueur ;
les couleurs sont celles du plein soleil, l'ombre et la lumière sont dans les sommets (japon_bati.py)."""
import cv2, numpy as np
from scipy.spatial import cKDTree
from japon_pays import bruit, liss

T, M = 2048, 8
# nom : hauteur en points, longueur en mètres pour les 2048 points, hauteur en mètres ; un dessin qui se répète aussi en hauteur a un quatrième nombre
BANDES = {"pierre": (304, 10., 2.4), "the": (96, 12., 1.3), "bloc": (128, 9.6, .8, 1), "tuile": (160, 12., 1.25, 1), "facade": (288, 14.4, 2.7), "etage": (224, 14.4, 2.2), "planches": (128, 9.6, 1.6), "enduit": (48, 9.6, .8, 1), "bois": (48, 6., .3), "beton": (64, 12., 1.6, 1), "tole": (64, 8., 1.2, 1),
          "blanc": (32, 1., 1., 1), "boutique": (272, 14.4, 2.7), "train": (192, 20., 3.2)}
Y0, _y = {}, 0
for _k, _v in BANDES.items(): Y0[_k] = _y; _y += _v[0]
assert _y == T, _y
v3 = lambda *c: np.array(c, float)


def uv(bande, u, v):
    """la place dans l'image, pour u mètres le long et v mètres au-dessus du bas du dessin"""
    h, l, m = BANDES[bande][:3]; return np.stack(np.broadcast_arrays(np.asarray(u, float) / l, (Y0[bande] + M + (1 - np.asarray(v, float) / m) * (h - 2 * M)) / T), -1)


def dessiner():
    I = np.zeros((T, T, 3), "f4"); h = np.random.default_rng(21)
    def grille(b): n, l, m = BANDES[b][:3]; n -= 2 * M; j, i = np.mgrid[0:n, 0:T] + .5; return i / T * l, (1 - j / n) * m, n, l, m
    def tour(X, Y, ech, g, o=3, ey=None): l, w = X.max(), liss(.82, 1, X / X.max()); ey = ey or ech; n = lambda q: bruit(q / ech + 200, Y / ey + 90, 1, g, o); return np.where(w > 0, n(X) * (1 - w) + n(X - l) * w, n(X))   # un bruit qui se referme en bout de bande
    def poser(b, C):
        n = BANDES[b][0]; C = np.clip(C, 0, 255); per = len(BANDES[b]) > 3; I[Y0[b] + M:Y0[b] + n - M] = C; I[Y0[b]:Y0[b] + M] = C[-M:] if per else C[:1]; I[Y0[b] + n - M:Y0[b] + n] = C[:M] if per else C[-1:]
    def pierres(X, Y, l, m, pas, plat=1., per=False, graine=1):
        """des pierres posées : -> le numéro, la distance au joint, la place dans la pierre"""
        g = np.random.default_rng(graine); nx, ny = int(l / pas), int(np.ceil(m / (pas * plat))); P = np.array([((i + .5 * (j % 2) + g.uniform(-.34, .34)) * l / nx, (j + .5 + g.uniform(-.30, .30)) * m / ny) for j in range(-1, ny + 1) for i in range(nx)]); n0 = len(P)
        if per: P[:nx] = P[ny * nx:ny * nx + nx] - [0, m]; P[-nx:] = P[nx:2 * nx] + [0, m]
        A = np.concatenate([P + [-l, 0], P, P + [l, 0]]); d, i = cKDTree(A / [1, plat]).query(np.stack([X.ravel(), Y.ravel() / plat], 1), k=2); a, b = A[i[:, 0]] / [1, plat], A[i[:, 1]] / [1, plat]; q = np.stack([X.ravel(), Y.ravel() / plat], 1); n = b - a; n /= np.linalg.norm(n, axis=1, keepdims=True); bord = (((a + b) / 2 - q) * n).sum(1); num = i[:, 0] % n0
        if per: num = np.where(num < nx, num + ny * nx, np.where(num >= n0 - nx, num - ny * nx, num))
        return num.reshape(X.shape), bord.reshape(X.shape), (q - a).reshape(*X.shape, 2)
    # le mur de pierres sèches, mangé par la mousse
    X, Y, n, l, m = grille("pierre"); W = tour(X, Y, .5, 1, 3) * .10; num, b, q = pierres(X + W, Y + tour(X, Y, .5, 2, 3) * .10, l, m, .33, .84); f = tour(X, Y, .05, 3, 3); g = np.random.default_rng(5); t = g.normal(1, .085, 900)[num]; te = g.random(900)[num]
    C = v3(238, 222, 170) + (v3(206, 198, 172) - v3(238, 222, 170)) * liss(.55, .75, te)[..., None] + (v3(222, 190, 140) - v3(206, 198, 172)) * liss(.86, .94, te)[..., None]; bosse = np.clip(-.30 * q[..., 0] / .165 + .42 * q[..., 1] / .165, -1, 1); C = C * (t * (1 + .20 * f) * (1 + .10 * bosse))[..., None]; r = liss(.034, .008, b); C = C * (1 - .16 * liss(.065, .025, b) * (bosse < .1))[..., None]; C = C * (1 - r[..., None]) + v3(104, 90, 66) * r[..., None]
    mo = liss(.02, .16, tour(X, Y, .85, 4, 4) + .10 * liss(1.4, 2.4, Y) + .07 * liss(.5, .0, Y) - .02 * b); mc = v3(148, 172, 58) * (1 + .7 * tour(X, Y, .09, 5, 3) + .12 * bosse)[..., None]; mo = mo[..., None] * .92; C = C * (1 - mo) + (mc * (1 - .42 * r[..., None])) * mo; poser("pierre", C)
    # les théiers taillés : une foule de petites feuilles, claires sur le dessus
    X, Y, n, l, m = grille("the"); f = tour(X, Y, .055, 31, 2); k = tour(X, Y, .16, 32, 3); t = np.clip(.5 + 1.5 * f + .7 * k, 0, 1); h_ = liss(.05, 1.05, Y); C = v3(38, 78, 40) * (1 - t)[..., None] + v3(106, 156, 58) * t[..., None]; D = v3(84, 134, 46) * (1 - t)[..., None] + v3(188, 218, 92) * t[..., None]; poser("the", C * (1 - h_)[..., None] + D * h_[..., None])
    # la pierre taillée : marches, socles, têtes de tunnel
    X, Y, n, l, m = grille("bloc"); rang = np.floor(Y / .4); q = np.mod(X + rang * .4, .8); jo = np.minimum(np.minimum(q, .8 - q), np.minimum(np.mod(Y, .4), .4 - np.mod(Y, .4))); num = (np.floor((X + rang * .4) / .8) * 7 + rang * 31).astype(int) % 97; t = g.normal(1, .05, 97)[num]; C = v3(206, 204, 190) * (t * (1 + .22 * tour(X, Y, .06, 6)) * (1 + .18 * tour(X, Y, .8, 7)))[..., None]; r = liss(.018, .006, jo)[..., None] * .6; C = C * (1 - r) + v3(98, 96, 88) * r; mo = liss(.10, .24, tour(X, Y, .7, 8, 4))[..., None] * .6; poser("bloc", C * (1 - mo) + v3(150, 168, 84) * mo)
    # les tuiles : des canaux de 30 cm, cinq rangs dans la hauteur du dessin
    X, Y, n, l, m = grille("tuile"); a, b = np.mod(X, .3) / .3, np.mod(Y, .25) / .25; num = (np.floor(X / .3) * 13 + np.floor(Y / .25) * 57).astype(int) % 211; onde = np.cos((a - .32) * 2 * np.pi); t = 168 + 34 * onde + 16 * np.sin((a - .32) * 2 * np.pi); t = t * g.normal(1, .055, 211)[num] * (1 + .2 * tour(X, Y, .1, 9)); t = t * (1 - .46 * liss(.17, .02, b + .06 * onde)) * (1 + .10 * liss(.75, 1, b)); t = t * (1 - .34 * liss(.07, .02, np.minimum(a, 1 - a))); poser("tuile", t[..., None] * v3(1, .995, .98))
    # les planches sombres du bas des murs, à couvre-joints
    X, Y, n, l, m = grille("planches"); a = np.mod(X, .24); num = np.floor(X / .24).astype(int) % 40; C = v3(128, 98, 74) * (g.normal(1, .10, 40)[num] * (1 + .55 * tour(X, Y, .05, 10, 3, 1.2)))[..., None]; C = C * (1 - .55 * liss(.022, .008, np.abs(a - .02)))[..., None]; C = C * (1 + .22 * liss(.045, .035, np.abs(a - .06)) * (a > .03))[..., None]; k = liss(.03, .01, np.abs(np.mod(Y, .8) - .06))[..., None]; C = C * (1 - .22 * k) * (1 - .14 * liss(.35, 0, Y))[..., None]; poser("planches", C); planches = C
    X, Y, n, l, m = grille("enduit"); poser("enduit", v3(243, 236, 218) * (1 + .07 * tour(X, Y, 1.2, 11) + .05 * tour(X, Y, .1, 12))[..., None])
    X, Y, n, l, m = grille("bois"); poser("bois", v3(210, 190, 160) * (1 + .5 * tour(X, Y, 1.1, 13, 4, .035))[..., None])
    X, Y, n, l, m = grille("beton"); poser("beton", v3(196, 192, 180) * (1 + .20 * tour(X, Y, .9, 14, 4) + .10 * tour(X, Y, .06, 15) + .22 * tour(X, Y, .25, 16, 2, 4.))[..., None])
    X, Y, n, l, m = grille("tole"); o_ = np.sin(X / .1 * 2 * np.pi); ro = liss(.08, .22, tour(X, Y, .6, 17, 4))[..., None]; C = v3(196, 200, 196) * (1 + .13 * o_)[..., None]; poser("tole", C * (1 - ro) + v3(158, 96, 62) * (1 + .13 * o_)[..., None] * ro)
    I[Y0["blanc"]:Y0["blanc"] + BANDES["blanc"][0]] = 235

    # les façades : des travées de 1,8 m, prises dans un petit répertoire
    def verre(C, X, Y, x0, x1, y0, y1, cadre, nx=2, ny=2, papier=False, rideau=0.):
        k = (X > x0) & (X < x1) & (Y > y0) & (Y < y1); u, v = (X - x0) / (x1 - x0), (Y - y0) / (y1 - y0); q = liss(-.3, .5, (v - .5) + .5 * (u - .5) + .15 * np.sin(u * 9))[..., None]; g_ = (v3(244, 234, 206) if papier else v3(92, 122, 146)) * (1 - q) + (v3(255, 250, 230) if papier else v3(206, 224, 226)) * q
        if rideau: r = (v > 1 - rideau)[..., None]; g_ = np.where(r, v3(238, 226, 206) * (1 + .07 * np.sin(u * 70))[..., None], g_)
        e = .022 / (x1 - x0); d = np.minimum(np.abs(np.mod(u * nx + .5, 1) - .5) / nx, 1) * (x1 - x0); e = np.minimum(np.abs(np.mod(v * ny + .5, 1) - .5) / ny, 1) * (y1 - y0); w = liss(.030 if papier else .042, .016 if papier else .026, np.minimum(d, e))[..., None]; g_ = g_ * (1 - w) + cadre * w; om = liss(.16, .0, y1 - Y)[..., None] * .35; C[k] = (g_ * (1 - om))[k]; b = (X > x0 - .07) & (X < x1 + .07) & (Y > y0 - .07) & (Y < y1 + .07) & ~k; C[b] = cadre * .92
    bande_h = lambda C, Y, y0, y1, c: C.__setitem__((Y > y0) & (Y < y1), c)
    X, Y, n, l, m = grille("facade"); C = v3(244, 237, 219) * (1 + .06 * tour(X, Y, 1.2, 18) + .04 * tour(X, Y, .1, 19))[..., None]; pl = cv2.resize(planches, (T, int(1.0 / m * n * 1.02))); hb = pl.shape[0]; C[n - hb:] = pl[:, np.arange(T) * 3 // 2 % T]
    bois, noir = v3(108, 78, 58), v3(62, 50, 44)
    for k in range(8):
        x = k * 1.8; s = (0, 2, 1, 0, 3, 1, 4, 2)[k]
        if s == 0: verre(C, X, Y, x + .10, x + 1.70, .32, 2.12, bois, 4, 5, True)   # de grands panneaux de papier
        elif s == 1: verre(C, X, Y, x + .22, x + 1.58, 1.08, 2.02, noir, 2, 2, False, .4)   # une fenêtre
        elif s == 3:   # la porte, ses lattes
            verre(C, X, Y, x + .12, x + 1.68, .06, 2.10, bois, 2, 1); k_ = (X > x + .12) & (X < x + 1.68) & (Y > .06) & (Y < 2.10) & (np.mod(X, .12) < .06); C[k_] = v3(140, 104, 74); C[(X > x + .12) & (X < x + 1.68) & (Y > .06) & (Y < .5)] = v3(122, 90, 64)
        elif s == 4: verre(C, X, Y, x + .10, x + 1.70, .32, 2.12, bois, 2, 3, False, .55)
    for k in range(9): C[np.abs(X - k * 1.8) < .065] = v3(104, 76, 58)
    bande_h(C, Y, 2.18, 2.32, v3(112, 82, 62)); bande_h(C, Y, .98, 1.03, v3(96, 72, 56)); bande_h(C, Y, 0, .06, v3(84, 74, 66)); C = C * (1 - .42 * liss(2.0, 2.68, Y))[..., None]; poser("facade", C)
    X, Y, n, l, m = grille("etage"); C = v3(240, 232, 212) * (1 + .06 * tour(X, Y, 1.2, 20))[..., None]
    for k in range(8):
        x = k * 1.8
        if k in (0, 1, 4, 5): verre(C, X, Y, x + .10, x + 1.70, .55, 1.75, bois, 4, 3, k in (1, 4), 0 if k in (1, 4) else .3); b = (X > x) & (X < x + 1.8) & (Y > .28) & (Y < .92) & ((np.mod(X, .15) < .045) | (np.abs(Y - .88) < .04) | (np.abs(Y - .32) < .04)); C[b] = v3(116, 84, 62)
        elif k in (3, 6): verre(C, X, Y, x + .3, x + 1.5, .7, 1.6, noir, 2, 2, False, .35)
    for k in range(9): C[np.abs(X - k * 1.8) < .055] = v3(108, 80, 60)
    bande_h(C, Y, 1.80, 1.92, v3(112, 82, 62)); bande_h(C, Y, 0, .10, v3(100, 74, 58)); C = C * (1 - .42 * liss(1.55, 2.18, Y))[..., None]; poser("etage", C)
    # la petite épicerie : portes vitrées, étagères pleines de couleurs, rideau de toile bleu
    X, Y, n, l, m = grille("boutique"); C = v3(214, 196, 168) * (1 + .06 * tour(X, Y, .4, 22))[..., None]
    for d in (0, 7.2):
        x0 = d + .2
        for k in range(3): verre(C, X, Y, x0 + k * 1.72, x0 + k * 1.72 + 1.62, .12, 2.02, v3(120, 92, 70), 2, 1); a = (X > x0 + k * 1.72 + .1) & (X < x0 + k * 1.72 + 1.5) & (Y > .2) & (Y < 1.75); c = np.array([(214, 96, 70), (238, 196, 92), (110, 160, 120), (236, 232, 214), (86, 130, 176), (232, 142, 84)], float)[(np.floor(X / .13) * 5 + np.floor(Y / .38) * 3).astype(int) % 6]; e = a & (np.mod(Y, .38) < .27) & (np.mod(X, .13) < .115); C[e] = C[e] * .35 + c[e] * .62; C[a & (np.mod(Y, .38) > .34)] = v3(150, 122, 92)
        k = (X > x0) & (X < x0 + 5.0) & (Y > 1.66) & (Y < 2.12) & (np.mod(X - x0, .72) > .03); C[k] = (v3(62, 92, 150) * (1 + .10 * np.sin(X * 17))[..., None])[k]; k &= ((np.mod(X - x0, .72) - .36) ** 2 + (Y - 1.9) ** 2 < .0121); C[k] = v3(240, 236, 224)
        verre(C, X, Y, d + 5.6, d + 6.9, .95, 2.0, noir, 2, 1, False, .3); C[(X > d + 5.4) & (X < d + 7.1) & (Y < .85)] = planches[np.clip((n * .1 + (1 - Y / .85) * 60).astype(int), 0, len(planches) - 1), np.round(X * 160).astype(int) % T][(X > d + 5.4) & (X < d + 7.1) & (Y < .85)]
    bande_h(C, Y, 2.16, 2.60, v3(228, 214, 184)); bande_h(C, Y, 2.60, 2.7, v3(112, 82, 62)); bande_h(C, Y, 2.12, 2.16, v3(112, 82, 62)); C = C * (1 - .40 * liss(1.9, 2.68, Y))[..., None]; poser("boutique", C)
    # l'autorail rouge et crème : 20 m de long
    X, Y, n, l, m = grille("train"); C = np.where((Y < 1.12)[..., None], v3(204, 62, 44), v3(248, 238, 208)) * np.ones((1, 1, 1)); C[(Y > 1.10) & (Y < 1.18)] = v3(250, 244, 224); C[(Y > 2.55) & (Y < 2.95)] = v3(204, 62, 44)
    for k in range(9):
        if k in (2, 6): continue
        verre(C, X, Y, 1.35 + k * 1.93, 2.95 + k * 1.93, 1.32, 2.28, v3(176, 178, 176), 2, 2, False, .28)
    for x in (1.35 + 2 * 1.93, 1.35 + 6 * 1.93): verre(C, X, Y, x + .2, x + .72, 1.30, 2.2, v3(176, 178, 176), 1, 1); verre(C, X, Y, x + .88, x + 1.4, 1.30, 2.2, v3(176, 178, 176), 1, 1); k = (np.abs(X - x - .8) < .012) | (np.abs(np.abs(X - x - .8) - .72) < .012); C[k & (Y < 2.4) & (Y > .15)] *= .6
    bande_h(C, Y, 2.95, 3.2, v3(150, 152, 150)); bande_h(C, Y, 0, .14, v3(80, 78, 78)); C = C * (1 - .3 * liss(2.7, 2.95, Y) * (Y < 2.95))[..., None]; poser("train", C)
    return np.clip(np.round(I), 0, 255).astype("u1")


if __name__ == "__main__":
    import sys; from PIL import Image; Image.fromarray(dessiner()).save(sys.argv[1])
