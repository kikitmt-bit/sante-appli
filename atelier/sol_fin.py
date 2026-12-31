"""La hauteur du sol tel qu'il est dessiné (des triangles), et pas tel qu'il est calculé : une plante posée au calcul flotte ou s'enterre entre deux sommets. Lu par voie_vert.py et outils/pieds.py"""
import numpy as np
from scipy.spatial import cKDTree


def dessus(P, I, q):
    """les longs triangles à part : leur milieu est loin du point, on les ratait et la plante semblait en l'air (30/12, les diguettes du Japon)"""
    l = np.linalg.norm((P[I] - P[I][:, [1, 2, 0]])[..., [0, 2]], axis=2).max(1); r = np.full(len(q), np.nan)
    for a, b in ((0, 3), (3, 9), (9, 60)):
        k = (l >= a) & (l < b)
        if k.sum() > 45: r = np.fmax(r, _dessus(P, I[k], q))
    return r
def _dessus(P, I, q):
    """la hauteur du sol dessiné sous ces points (x, z), et le triangle ; nan : rien dessous"""
    T = P[I]; r = np.full(len(q), np.nan); a, b, c = T[:, 0], T[:, 1], T[:, 2]; D = (b[:, 2] - c[:, 2]) * (a[:, 0] - c[:, 0]) + (c[:, 0] - b[:, 0]) * (a[:, 2] - c[:, 2]); bon = np.abs(D) > 1e-6; T, a, b, c, D = T[bon], a[bon], b[bon], c[bon], D[bon]
    K = cKDTree(T[:, :, [0, 2]].mean(1)).query(q, k=40)[1]
    for j in range(K.shape[1]): k = K[:, j]; u = ((b[k, 2] - c[k, 2]) * (q[:, 0] - c[k, 0]) + (c[k, 0] - b[k, 0]) * (q[:, 1] - c[k, 2])) / D[k]; v = ((c[k, 2] - a[k, 2]) * (q[:, 0] - c[k, 0]) + (a[k, 0] - c[k, 0]) * (q[:, 1] - c[k, 2])) / D[k]; w = 1 - u - v; ok = (u > -1e-4) & (v > -1e-4) & (w > -1e-4); y = u * a[k, 1] + v * b[k, 1] + w * c[k, 1]; r = np.where(ok, np.fmax(r, y), r)
    return r
