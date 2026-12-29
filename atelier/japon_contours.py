"""Le contour des bouquets et des touffes : la carte est découpée au plus près de ce qu'elle montre (25/12).
Une carte carrée était vide à 70 % ; l'écran du vélo peignait ce vide, feuille derrière feuille : 21 images par seconde dans les bambous. Le contour garde quatre coins (pas un triangle de plus) et ne coupe aucune feuille."""
import numpy as np, cv2
from functools import lru_cache
from pathlib import Path
from PIL import Image


def aire(P): x, y = P.T; return .5 * abs((x * np.roll(y, -1) - y * np.roll(x, -1)).sum())
def polygone(pris, n, bord=1., m=40):
    """le plus petit polygone à n coins autour des points pris (une image de vrai / faux), sans sortir de l'image : n directions parmi m, celles qui laissent le moins de vide"""
    h, l = pris.shape; y, x = np.nonzero(pris); Q = np.concatenate([np.c_[x + a, y + b] for a in (-bord, 1 + bord) for b in (-bord, 1 + bord)]); Q = np.clip(Q, 0, [l, h]).astype("f4"); Q = cv2.convexHull(Q)[:, 0].astype(float)
    t = np.arange(m) * 2 * np.pi / m; D = np.c_[np.cos(t), np.sin(t)]; e = (Q @ D.T).max(0)   # le contour touche la droite D.p = e
    det = np.sin(t[None] - t[:, None]); ok = (det > 1e-6); det = np.where(ok, det, 1); X = np.stack([(e[:, None] * D[None, :, 1] - e[None] * D[:, None, 1]) / det, (e[None] * D[:, None, 0] - e[:, None] * D[None, :, 0]) / det], 2)   # le coin entre deux directions
    ok &= (X > -1e-6).all(2) & (X[..., 0] < l + 1e-6) & (X[..., 1] < h + 1e-6)
    T = np.stack([-D[:, 1], D[:, 0]], 1); p = np.einsum("ijk,ik->ij", X, T); q = np.einsum("ijk,jk->ij", X, T)   # sur la droite i, la place du coin (i, j) ; sur la droite j, celle du même coin
    # l'aire = la somme, côté par côté, de e/2 x sa longueur : un chemin fermé de n directions, le plus court (programmation dynamique)
    A = np.where(ok, .5 * e[:, None] * p - .5 * e[None] * q, np.inf); mieux = (np.inf, None)
    for a in range(m // n + 2):
        C = np.full(m, np.inf); C[a] = 0; suite = []
        for k in range(n - 1):
            W = C[:, None] + np.where(np.arange(m)[None] > np.arange(m)[:, None], A, np.inf); suite.append(W.argmin(0)); C = W.min(0)
        W = C + A[:, a]; b = int(W.argmin())
        if W[b] < mieux[0]:
            L = [b]
            for r in reversed(suite): L.append(int(r[L[-1]]))
            mieux = (W[b], L[::-1])
    R = np.array([[Q[:, 0].min(), Q[:, 1].min()], [Q[:, 0].max(), Q[:, 1].min()], [Q[:, 0].max(), Q[:, 1].max()], [Q[:, 0].min(), Q[:, 1].max()]]); R = np.concatenate([R, np.repeat(R[-1:], n - 4, 0)])
    if mieux[1] is None or mieux[0] >= aire(R): return R
    L = mieux[1]; P = np.array([X[L[i], L[(i + 1) % n]] for i in range(n)]); assert ((P @ D[L].T) <= e[L] + 1e-3).all() and abs(aire(P) - mieux[0]) < 1, "contour"; return np.clip(P, 0, [l, h])


@lru_cache(None)
def contours(fichier, colonnes, lignes, canal, seuil, n):
    """par case de la planche : ses n coins, de 0 à 1 (x vers la droite, y vers le bas)"""
    A = np.asarray(Image.open(fichier).convert("RGBA"))[..., canal]
    if (colonnes, lignes) == (4, 2) and A.shape[0] == A.shape[1]:   # le petit col : deux jeux de huit touffes, chacune à l'endroit ou retournée ; la même découpe va aux quatre
        A = np.maximum(A[:len(A) // 2], A[len(A) // 2:]); c = A.shape[1] // 4; A = np.maximum(A, np.concatenate([A[:, i * c:][:, :c][:, ::-1] for i in range(4)], 1))
    h, l = A.shape[0] // lignes, A.shape[1] // colonnes; R = []
    for c in range(colonnes * lignes):
        a = A[c // colonnes * h:][:h, c % colonnes * l:][:, :l] > seuil * 255; R.append(polygone(a, n) / [l, h] if a.any() else np.array([[0, 0], [1, 0], [1, 1], [0, 1]] + [[0, 1]] * (n - 4), float))
    return np.array(R)


if __name__ == "__main__":
    S = Path(__file__).resolve().parent.parent / "niveau-japon"
    for f, c, l, k, s in (("feuilles", 8, 4, 1, .40), ("touffes", 4, 2, 3, .36)):
        for n in (4, 5, 6, 8): R = contours(str(S / f"{f}.webp"), c, l, k, s, n); print(f, n, [round(aire(P), 2) for P in R], round(np.mean([aire(P) for P in R]), 3))
