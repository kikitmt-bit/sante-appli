"""La lumière du sol (chemins.webp) : en rouge, vert, bleu, par quoi la couleur du sol est multipliée (128 = rien) ; en transparence, l'ombre des arbres.
Le soleil est à l'ouest-sud-ouest. Rien que des dégradés : jamais de taches ni d'aplats."""
import numpy as np
from scipy import ndimage
from relief import X0, Z0, COTE, GX, GZ, GL, GH, lisse

N = 1024; PX = COTE / N; VERS = np.array([np.cos(-.56), np.sin(-.56)])   # les ombres partent vers l'est-nord-est
marche = lambda a, l, x: lisse(a, a + l, x)


def tons(H, pas):
    """le ton du pré d'après le relief H (une grille de « pas » mètres) : rouge, vert, bleu autour de 128"""
    H = ndimage.gaussian_filter(H, 4.6 / pas, mode="nearest"); at = lambda dx, dz: ndimage.shift(H, (-dz / pas, -dx / pas), order=1, mode="nearest"); quatre = lambda d: .25 * (at(d, 0) + at(-d, 0) + at(0, d) + at(0, -d)); h = H
    dx, dz, crete, pli = at(9, 0) - at(-9, 0), at(0, 9) - at(0, -9), h - quatre(22), h - quatre(10); sol = (dx * .85 - dz * .53) / np.sqrt(324 + dx * dx + dz * dz) + .055 * np.clip(crete, -4, 4)
    chaud, clair = marche(12, 40, h), marche(-.24, .05, sol) * .36 + marche(-.02, .035, sol) * .33 + marche(.18, .046, sol) * .31; raide = np.hypot(dx, dz) / 18; ardoise = marche(.34, .12, raide) * .55 + marche(.66, .16, raide) * .45
    levre = marche(.74, .39, crete) - marche(1.3, .45, -crete); bosse = marche(.18, .12, pli) - marche(.26, .16, -pli); sec = marche(27, 26, h) * marche(.37, .48, clair)
    C = np.dstack([84 + 7 * chaud + 41 * clair - 17 * ardoise + 7 * levre + 10 * sec, 109 + 3 * chaud + 24 * clair - 15 * ardoise + 5 * levre - 5 * sec, 114 - 5 * chaud + 13 * clair - 13 * ardoise - 2 * levre + 2 * sec])
    model = 7 * (.48 + .52 * marche(17, 16, h)) * bosse * (1 - .63 * ardoise) + 6 * np.tanh(pli * 1.6) + 8 * (marche(-.36, .12, sol) + marche(.09, .14, sol) - 1); return ndimage.gaussian_filter(C + model[..., None] * [1, .68, .2], (2.6 / pas, 2.6 / pas, 0)), H


class Peinture:
    def __init__(s, R):
        m = 48; g = (np.arange(-m, N + m) + .5) * PX; X, Z = np.meshgrid(X0 + g, Z0 + g); h, _, f, dur = R.hauteur(X, Z, True); H = h.reshape(X.shape); C, doux = tons(H, PX); c = (slice(m, -m),) * 2
        dz, dx = np.gradient(ndimage.gaussian_filter(H, 1) - doux, PX); fin = np.clip(.5 * (dx * .85 - dz * .53) / np.sqrt(1 + dx * dx + dz * dz), -.17, .13); C = C * (1 + fin)[..., None]
        s.f = f.reshape(X.shape)[c]; s.H, s.C, s.om = H[c], C[c], np.zeros((N, N)); s.dur = dur.reshape(X.shape)[c]; s.X, s.Z = X[c], Z[c]
        for p in R.ponts:   # le tablier d'un pont est peint comme une route
            q = p["P"][p["a"]:p["b"] + 1]; d = np.abs((s.X - q[0, 0]) * (q[-1, 1] - q[0, 1]) - (s.Z - q[0, 1]) * (q[-1, 0] - q[0, 0])) / np.hypot(*(q[-1, :2] - q[0, :2])); t = ((s.X - q[0, 0]) * (q[-1, 0] - q[0, 0]) + (s.Z - q[0, 1]) * (q[-1, 1] - q[0, 1])) / ((q[-1, :2] - q[0, :2]) ** 2).sum()
            k = (t > -.02) & (t < 1.02); s.dur[k] = np.minimum(s.dur, d - p["demi"] - .6)[k]
        for bord, c in ((.35, (124, 127, 121)), (0, (128, 127, 121)), (-.45, (133, 131, 127))): k = lisse(bord + .3, bord - .3, s.dur)[..., None]; s.C = s.C * (1 - k) + np.array(c) * k
        k = (lisse(.15, -.35, s.f) * lisse(-.2, .3, s.dur))[..., None]; s.C = s.C * (1 - k) + np.array((131, 129, 125)) * k   # la terre battue : la même partout, jamais teintée par le pré d'à côté
        g = np.arange(0, GL + 1, 4.); Xl, Zl = np.meshgrid(GX + g, GZ + np.arange(0, GH + 1, 4.)); s.loin = tons(R.hauteur(Xl, Zl).reshape(Xl.shape), 4.)[0]   # hors de la fenêtre peinte : le même ton, aux coins des triangles

    def lire(s, A, x, z): return np.stack([ndimage.map_coordinates(a, [(np.asarray(z) - Z0) / PX - .5, (np.asarray(x) - X0) / PX - .5], order=1, mode="nearest") for a in (np.moveaxis(A, -1, 0) if A.ndim == 3 else [A])], -1).squeeze(-1 if A.ndim == 2 else ())
    def ton_loin(s, x, z): return np.stack([ndimage.map_coordinates(s.loin[..., k], [(z - GZ) / 4, (x - GX) / 4], order=1, mode="nearest") for k in range(3)], -1) / 128

    def ombre(s, x, z, u0, u1, r, force):
        """une ombre de plus : force(u, w) de 0 à 1, u le long de l'ombre, w en travers ; deux ombres qui se croisent n'en font qu'une"""
        a, b = x + np.array([u0, u1]) * VERS[0], z + np.array([u0, u1]) * VERS[1]; i0, i1 = (np.clip([(a.min() - r - X0) / PX, (a.max() + r - X0) / PX + 1], 0, N)).astype(int); j0, j1 = (np.clip([(b.min() - r - Z0) / PX, (b.max() + r - Z0) / PX + 1], 0, N)).astype(int)
        if i0 >= i1 or j0 >= j1: return
        dx, dz = s.X[j0:j1, i0:i1] - x, s.Z[j0:j1, i0:i1] - z; q = s.om[j0:j1, i0:i1]; np.maximum(q, force(dx * VERS[0] + dz * VERS[1], dz * VERS[0] - dx * VERS[1]), out=q)

    def image(s):
        om = np.where(s.dur < .1, s.om * lisse(-.3, .3, s.dur + 9 * ~s.sous_pont), s.om) if hasattr(s, "sous_pont") else s.om; return np.clip(np.round(np.dstack([s.C, om * 255])), 0, 255).astype("u1")


def ovale(u, w, a, b): q = np.hypot(u / a, w / b); return (1 - q) * min(a, b) * np.where(q > 1, 1, 1.2)
def douce(d, u, k): t = np.maximum(0, u) / k; p = .45 + .085 * t; return (.76 - .022 * t) * lisse(0, 1, (d + p) / (2.25 * p))   # le flou s'élargit en s'éloignant du pied
