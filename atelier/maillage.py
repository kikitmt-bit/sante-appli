"""La surface : une seule nappe de triangles, sans aucun recouvrement. Le bord des routes et les marques peintes en sont des arêtes exactes ;
ailleurs, un point de plus seulement là où le relief s'écarte trop des triangles (de près : quelques centimètres ; au loin : un mètre)."""
import cv2, numpy as np
from scipy.spatial import Delaunay, cKDTree
from relief import GX, GZ, GL, GH


def contours(R, niveaux, pas=.5):
    """les lignes où la distance au bord des routes vaut « niveau » : {niveau: [(points, fermée)]}"""
    n, m = int(GL / pas) + 1, int(GH / pas) + 1; M = np.zeros((m, n), "u1")
    for l in R.lignes: i, j = ((l.P[:, 0] - GX) / pas).astype(int), ((l.P[:, 1] - GZ) / pas).astype(int); k = (i > 0) & (j > 0) & (i < n - 1) & (j < m - 1); M[j[k], i[k]] = 1
    M = cv2.dilate(M, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (25, 25))); J, I = np.nonzero(M); val = R.hauteur(GX + I * pas, GZ + J * pas, True)[2]; cases = J * n + I; S = {}   # seules les valeurs près des lignes sont gardées : la grille d'un grand pays ne tiendrait pas en mémoire
    for v in niveaux:
        lire = lambda j, i: val[np.searchsorted(cases, j * n + i)] - v; voisins = {}; trouves = []
        for j0 in range(0, m - 1, 512):   # par bandes de 512 rangées
            j1 = min(m, j0 + 513); p, q = np.searchsorted(J, [j0, j1]); G = np.full((j1 - j0, n), np.nan); G[J[p:q] - j0, I[p:q]] = val[p:q] - v; a, b, c, d = G[:-1, :-1], G[:-1, 1:], G[1:, 1:], G[1:, :-1]; code = np.where(np.isnan(a + b + c + d), 0, (a < 0) + 2 * (b < 0) + 4 * (c < 0) + 8 * (d < 0)); y, x = np.nonzero(code); trouves.append((y + j0, x, code[y, x]))
        lj, li, lc = (np.concatenate(w) for w in zip(*trouves))
        H = lambda j, i: 2 * (j * n + i); V = lambda j, i: 2 * (j * n + i) + 1; cote = [lambda j, i: H(j, i), lambda j, i: V(j, i + 1), lambda j, i: H(j + 1, i), lambda j, i: V(j, i)]
        for cas, paires in {1: [(3, 0)], 2: [(0, 1)], 3: [(3, 1)], 4: [(1, 2)], 5: [(3, 0), (1, 2)], 6: [(0, 2)], 7: [(3, 2)], 8: [(2, 3)], 9: [(2, 0)], 10: [(0, 1), (2, 3)], 11: [(2, 1)], 12: [(1, 3)], 13: [(1, 0)], 14: [(0, 3)]}.items():
            k = lc == cas; j, i = lj[k], li[k]
            for p, q in paires:
                for x, y in zip(cote[p](j, i).tolist(), cote[q](j, i).tolist()): voisins.setdefault(x, []).append(y); voisins.setdefault(y, []).append(x)
        def point(e):
            j, i = divmod(e // 2, n); g0 = lire(j, i); g1 = lire(j + 1, i) if e % 2 else lire(j, i + 1); t = g0 / (g0 - g1); return (GX + (i + (0 if e % 2 else t)) * pas, GZ + (j + (t if e % 2 else 0)) * pas)
        L, vus = [], set()
        for depart in sorted(voisins, key=lambda e: len(voisins[e])):   # les lignes ouvertes d'abord, par un bout
            if depart in vus: continue
            C = [depart]; vus.add(depart)
            while True:
                s = [e for e in voisins[C[-1]] if e not in vus]
                if not s: break
                C.append(s[0]); vus.add(s[0])
            if len(C) > 3: L.append((np.array([point(e) for e in C]), len(C) > 3 and C[0] in voisins[C[-1]]))
        S[v] = L
    return S


def simplifier(P, ferme, tol, long):
    """moins de points, à « tol » près, sans arête de plus de « long » mètres"""
    c = P.mean(0); Q = cv2.approxPolyDP((P - c).astype("f4")[:, None], tol, bool(ferme))[:, 0].astype(float) + c; Q = np.r_[Q, Q[:1]] if ferme else Q; S = []
    for a, b in zip(Q[:-1], Q[1:]): k = max(1, int(np.ceil(np.hypot(*(b - a)) / long))); S += [a + (b - a) * i / k for i in range(k)]
    return np.array(S if ferme else S + [Q[-1]])


def tisser(R, lignes, chemin, tolerance, vite=False):
    """lignes : [(points, fermée)] à garder comme arêtes -> (points xz, hauteurs, triangles). vite : ne recalcule que ce qui a bougé, pour un grand pays ; aussi juste, à un ou deux points près (le petit col garde l'autre façon : son sol ne doit pas changer)"""
    P, A, n = [], [], 0
    for Q, ferme in lignes:
        k = len(Q); i = np.arange(k if ferme else k - 1); P.append(Q); A.append(np.c_[n + i, n + (i + 1) % k]); n += k
    P = np.concatenate(P); A = np.concatenate(A).astype(np.int64); ok = lambda p: (p[:, 0] > GX) & (p[:, 0] < GX + GL) & (p[:, 1] > GZ) & (p[:, 1] < GZ + GH)
    cle = np.round(P * 500).astype(np.int64); _, un, inv = np.unique(cle[:, 0] * (1 << 24) + cle[:, 1], return_index=True, return_inverse=True); P = P[un]; A = inv[A]; A = A[A[:, 0] != A[:, 1]]   # deux points au même endroit n'en font qu'un
    A = A[ok(P)[A].all(1)]; g = lambda a, b, p: np.stack(np.meshgrid(np.arange(a, b + .1, p), np.arange(GZ, GZ + GH + .1, p)), -1).reshape(-1, 2)
    C = g(GX, GX + GL, 32.); proche = cKDTree(P); C = C[proche.query(C)[0] > 3]; n0 = len(P); P = np.r_[P, C]
    arbre = cKDTree(np.c_[chemin[0], chemin[1]]); L = []   # où l'on compare : serré près du chemin, large au loin
    gros = g(GX, GX + GL, 8.); D = arbre.query(gros)[0].reshape(-1, len(np.unique(gros[:, 0])))   # d'abord en gros : sur un grand pays, un point par mètre partout prendrait des minutes
    for a, b, p in ((0, 42, 1.), (42, 110, 2.), (110, 240, 4.), (240, 2e3, 8.)):
        for z in np.array_split(np.arange(GZ, GZ + GH + .1, p), max(1, int(GH / p / 400))):   # par bandes : la grille d'un grand pays ne tiendrait pas en mémoire
            q = np.stack(np.meshgrid(np.arange(GX, GX + GL + .1, p), z), -1).reshape(-1, 2) + (p * .37 if p < 8 else 0); i, j = (np.clip((q[:, k] - o) / 8 + .5, 0, D.shape[1 - k] - 1).astype(int) for k, o in ((0, GX), (1, GZ))); q = q[(D[j, i] > a - 9) & (D[j, i] < b + 9)]; d = arbre.query(q)[0]; L.append(q[(d >= a) & (d < b) & ok(q)])
    E = np.concatenate(L); h, _, f, _ = R.hauteur(E[:, 0], E[:, 1], True); tol = tolerance(arbre.query(E)[0], f); hP = R.hauteur(P[:, 0], P[:, 1]); fini = False; vieux = None   # vieux : d'un tour à l'autre, les triangles, celui où tombe chaque point comparé, son écart
    for tour in range(60):
        T = Delaunay(P); t = T.simplices.astype(np.int64); paires = np.sort(np.r_[t[:, :2], t[:, 1:], t[:, ::2]], 1); toutes = np.unique(paires[:, 0] * (1 << 32) + paires[:, 1]); a = np.sort(A, 1); manque = ~np.isin(a[:, 0] * (1 << 32) + a[:, 1], toutes)
        if manque.any():   # une arête perdue : coupée en deux, jusqu'à ce qu'elle tienne
            B = A[manque]; m = (P[B[:, 0]] + P[B[:, 1]]) / 2; assert np.hypot(*(P[B[:, 0]] - P[B[:, 1]]).T).min() > .004, f"deux bords de route se croisent en {np.round(m[:3], 1).tolist()}"  # sinon : coupées sans fin
            k = len(P) + np.arange(len(B)); P = np.r_[P, m]; hP = np.r_[hP, R.hauteur(m[:, 0], m[:, 1])]; A = np.r_[A[~manque], np.c_[B[:, 0], k], np.c_[k, B[:, 1]]]
            if fini: continue
        elif fini: break
        c = np.sort(t, 1); c = (c[:, 0] << 42) + (c[:, 1] << 21) + c[:, 2]; ordre = np.argsort(c); s, r = np.full(len(E), -1), np.zeros(len(E)); k = np.arange(len(E))
        if vite and vieux: q = vieux[0][vieux[1]]; i = ordre[np.minimum(np.searchsorted(c, q, sorter=ordre), len(c) - 1)]; m = (c[i] == q) & (vieux[1] >= 0); s[m], r[m] = i[m], vieux[2][m]; k = np.flatnonzero(~m)   # un triangle qui n'a pas bougé : ses points n'ont rien à recalculer
        u = T.find_simplex(E[k]); w = T.transform[u, :2]; b = np.einsum("ijk,ik->ij", w, E[k] - T.transform[u, 2]); b = np.c_[b, 1 - b.sum(1)]; s[k], r[k] = u, np.where(u < 0, 0, np.abs((hP[t[u]] * b).sum(1) - h[k]) / tol[k]); vieux = c, s, r
        o = np.lexsort((-r, s)); prem = o[np.r_[True, s[o][1:] != s[o][:-1]]]; prem = prem[r[prem] > 1]
        if len(prem) < 25 or tour > 22: fini = True; continue
        P = np.r_[P, E[prem]]; hP = np.r_[hP, h[prem]]
    return P, hP, T.simplices, A
