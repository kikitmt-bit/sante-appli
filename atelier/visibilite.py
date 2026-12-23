"""Ce qui se voit depuis la route : pour chaque bout de route de 8 m, les carreaux et les feuillages que le relief ne cache pas. Le jeu ne dessine pas les autres
(blocs.js, auxYeux) : à 460 m du petit col, cinq triangles du décor sur six étaient envoyés pour rien, cachés derrière une colline ou des arbres (23/12).
Toujours du côté sûr : la caméra peut s'écarter de la route de 4,5 m, monter à 4,3 m, avancer ou reculer de 8 m ; une colline cache un peu moins qu'en vrai ; tout ce qui est
à moins de 45 m reste. Les ponts et les arbres ne cachent rien. Contrôle : tests/page.py visibilite (la même image, au point près)."""
import os
from concurrent.futures import ProcessPoolExecutor
import numpy as np
from scipy import ndimage
from scipy.interpolate import LinearNDInterpolator
from relief import GX, GZ, GL, GH

BOUT, MARGE, HAUT, COTES, PRES, MAILLE, CASE = 8, 8, 4.3, (-4.5, 0, 4.5), 45, 2, 6.   # le jeu (blocs.js) se sert de BOUT ; ses propres limites sont plus serrées
TOURS = 900; R = np.r_[np.arange(2, 120, 2.), np.arange(120, 420, 4.), np.arange(420, 1700, 12.)]; PAS = 2 * np.pi / TOURS; A = np.arange(TOURS) * PAS


def cases(P, I, lot, dessus=.3):
    """des triangles (I) rangés par lots -> une ligne par case de 6 m où un lot a quelque chose : lot, x, z, rayon, hauteur du dessus"""
    T = P[I]; long = np.sqrt(((T - np.roll(T, 1, 1))[:, :, [0, 2]] ** 2).sum(2).max(1)); n = np.maximum(1, np.ceil(long / CASE)).astype(int); L = []
    for k in np.unique(n):   # des points sur tout le triangle, jamais à plus de 6 m l'un de l'autre
        a, b = np.meshgrid(np.arange(k + 1), np.arange(k + 1)); g = a + b <= k; w = np.c_[a[g], b[g], k - a[g] - b[g]] / k; s = n == k; q = np.einsum("pj,tjc->tpc", w, T[s]); L.append(np.c_[np.repeat(lot[s], len(w)), q.reshape(-1, 3)])
    L = np.concatenate(L); return regrouper(L[:, 0], L[:, 1], L[:, 3], L[:, 2] + dessus)


def regrouper(lot, x, z, haut):
    i, j = np.floor((x - GX) / CASE) + 4, np.floor((z - GZ) / CASE) + 4; cle = lot.astype(np.int64) * (1 << 22) + (j * 2048 + i).astype(np.int64); o = np.lexsort((-haut, cle)); p = o[np.r_[True, np.diff(cle[o]) > 0]]
    return np.c_[lot[p], (i[p] - 3.5) * CASE + GX, (j[p] - 3.5) * CASE + GZ, np.full(len(p), CASE * .75), haut[p]]


def sol(P, h):
    """la hauteur de la nappe tous les 2 m, prise au plus bas autour de chaque point"""
    X, Z = np.meshgrid(np.arange(GX, GX + GL + .1, MAILLE), np.arange(GZ, GZ + GH + .1, MAILLE)); G = LinearNDInterpolator(P, h, fill_value=-1e3)(X, Z)
    return ndimage.minimum_filter(G, 3).astype("f4") - .05


def vus(G, camera, B):
    """les cases B (x, z, rayon, hauteur du dessus) que cette caméra peut voir"""
    x, y, z = camera; i = np.rint((x + np.cos(A)[:, None] * R - GX) / MAILLE).astype(np.int32); j = np.rint((z + np.sin(A)[:, None] * R - GZ) / MAILLE).astype(np.int32); n, m = G.shape[1], G.shape[0]
    H = np.where((i < 0) | (j < 0) | (i >= n) | (j >= m), np.float32(-1e3), G.ravel()[np.clip(j, 0, m - 1) * n + np.clip(i, 0, n - 1)]); H = np.maximum.accumulate((H - np.float32(y)) / R.astype("f4"), axis=1)
    T = [np.r_[H, H[:TOURS // 2 + 2]]]   # par direction : la pente du regard la plus haute que le sol arrête, de plus en plus loin ; puis la plus basse de 2, 4, 8… directions voisines
    for q in range(8): T.append(np.minimum(T[-1][:-(1 << q)], T[-1][1 << q:]))
    dx, dz = B[:, 0] - x, B[:, 1] - z; d = np.hypot(dx, dz); d0 = d - B[:, 2]; V = d0 < PRES; L = np.nonzero(~V)[0]; d, d0, w = d[L], d0[L], np.arcsin(B[L, 2] / d[L])
    a = np.floor((np.arctan2(dz[L], dx[L]) - w) / PAS).astype(int) - 1; n = np.ceil(2 * w / PAS).astype(int) + 4; a %= TOURS; l = np.floor(np.log2(n)).astype(int); k = np.searchsorted(R, d0) - 1; m = np.zeros(len(L), "f4")
    for q in np.unique(l): s = l == q; m[s] = np.minimum(T[q][a[s], k[s]], T[q][a[s] + n[s] - (1 << q), k[s]])
    e = B[L, 3] - y; V[L] = e / np.where(e > 0, d0, d + B[L, 2]) > m; return V


def lots(G, C, B, debuts): return np.array([np.logical_or.reduce([np.logical_or.reduceat(vus(G, c, B), debuts) for c in g]) for g in C])


def calculer(P, h, route, boites):
    """route : X, Z, Y, cap, un point par mètre ; boites : une liste de cases (lot, x, z, rayon, dessus), triées par lot -> pour chacune, des octets (une ligne par lot, un bit par bout de route)"""
    G = sol(P, h); X, Z, Y, H = route; n = len(X); S = np.arange(0, n, 8); C = np.array([[(X[s] + np.cos(H[s]) * d, Y[s] + HAUT, Z[s] + np.sin(H[s]) * d) for d in COTES] for s in S]); k = max(1, (os.cpu_count() or 2) - 2)
    nb = [int(b[-1, 0]) + 1 for b in boites]; c = np.cumsum([0] + nb); B = np.concatenate(boites); lot = np.concatenate([b[:, 0] + q for b, q in zip(boites, c)]); debuts = np.nonzero(np.r_[True, np.diff(lot) > 0])[0]; assert len(debuts) == c[-1], "un lot sans case"
    with ProcessPoolExecutor(k) as E: V = np.concatenate(list(E.map(lots, [G] * k * 2, np.array_split(C, k * 2), [B[:, 1:]] * k * 2, [debuts] * k * 2)))
    D = np.array([V[((S - b * BOUT + MARGE) % n) <= BOUT + 2 * MARGE].any(0) for b in range(-(-n // BOUT))])   # les caméras de ce bout de route, plus 8 m avant et après
    O = np.packbits(D.T, axis=1, bitorder="little"); return [O[i:j] for i, j in zip(c, c[1:])], D.mean(), len(B)
