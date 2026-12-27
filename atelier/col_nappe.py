"""Le petit col repeint, les nappes : la route et ses 12 m de chaque côté (des rangs en travers), le pays autour (des triangles de plus en plus grands), les volcans."""
import numpy as np
from scipy.spatial import Delaunay, cKDTree
import col_pays as J
from col_pays import liss, bruit

jeu = lambda x, y, z: np.stack([x, z, -y], -1)


def ruban(im):
    """la route : -> sommets (x, y, z), leur place dans l'image, l'écart à l'axe, les triangles. Deux dessins : jusqu'à 8 m les bandes déroulées, au-delà le pays vu d'en haut"""
    import japon_bati as B
    VV, U, O, I = [], [], [], []; n0 = 0
    for k in range(im.bandes):
        a, b = im.a + k * im.par, min(im.a + (k + 1) * im.par, im.b)
        if b - a < .5: continue
        u = B.ruban(a, b, 2.); m = len(u); M = {c: J.mur(u, c) for c in (1, -1)}
        def col(c): w, H = M[c]; e = np.ones(m); k = H > 0; return [2.5 * e, np.where(k, w - .42, 3.0), np.where(k, w - .16, 3.5), np.where(k, w + .06, 4.1), np.where(k, w + .26, 4.8), np.where(k, 4.9, 5.6), 6.5 * e, 8. * e]
        X = [-q for q in col(-1)[::-1]] + [np.full(m, v) for v in (-2.1, -1.05, 0, 1.05, 2.1)] + col(1); o = np.stack(X, 1); n = o.shape[1]; uu = np.repeat(u[:, None], n, 1); q = J.pos(uu.ravel(), o.ravel()); z = J.bande(uu, o).ravel(); A, Bv = im.route(uu.ravel(), o.ravel(), k); VV.append(np.c_[q, z]); U.append(np.c_[A, Bv]); O.append(o.ravel()); i = (np.arange(m - 1)[:, None] * n + np.arange(n - 1)).ravel() + n0; I.append(np.concatenate([np.c_[i, i + 1, i + n + 1], np.c_[i, i + n + 1, i + n]])); n0 += m * n
    u = B.ruban(im.a, im.b, 2.); m = len(u)
    for c in (1, -1):   # de 8 à 12 m, et une petite jupe dessous pour qu'aucun jour ne passe
        o = np.stack([np.full(m, v * c) for v in (8., 10., 12., 12.7)], 1); uu = np.repeat(u[:, None], 4, 1); q = J.pos(uu.ravel(), o.ravel()); z = J.bande(uu, np.clip(o, -12, 12)).ravel(); z = np.where(np.abs(o.ravel()) > 12.1, J.sol(*q.T) - .5, z); A, Bv, ok = im.pays(*q.T); VV.append(np.c_[q, z]); U.append(np.c_[A, Bv]); O.append(np.full(m * 4, 9. * c)); i = (np.arange(m - 1)[:, None] * 4 + np.arange(3)).ravel() + n0; t = np.concatenate([np.c_[i, i + 1, i + 5], np.c_[i, i + 5, i + 4]]); I.append(t if c > 0 else t[:, ::-1]); n0 += 4 * m
    VV, U, O, I = (np.concatenate(v) for v in (VV, U, O, I)); return VV, U / 2048., O, I


def pays(im, u0, u1):
    """autour : les points sont serrés près de la route et là où le sol se plie, espacés au loin ; plus serrés aussi sur les volcans -> sommets, triangles, la distance de chaque sommet au morceau"""
    import japon_bati as B
    from japon_vert import Alea
    A = cKDTree(J.P[int(max(0, u0 - 20)):int(min(J.N, u1 + 130)):4]); c = J.P[int((u0 + u1) / 2)]; r = [np.empty((0, 2))]
    def semis(pas, R, e, c=c):
        t = np.arange(-int(R // (2 * pas)) - 1, int(R // (2 * pas)) + 2) * 2; ix, iy = np.meshgrid(np.r_[t, t + 1] + 2 * int(c[0] // (2 * pas)), np.r_[t, t + 1] + 2 * int(c[1] // (2 * pas))); ix, iy = ix.ravel(), iy.ravel(); a = Alea(ix + 100000, iy + 100000 + int(pas * 10) * 1000000); return np.stack([(ix + .5 * (iy % 2) * (e > .21)) * pas, iy * pas], 1) + a.uniform(-e, e, (len(ix), 2)) * pas
    hors = lambda q, pas: (lambda dr, u: (dr > 12 + pas * .35) | (u < im.a - 1) | (u > im.b + 1))(*J.place(*q.T)[:2])
    volcan = lambda q: np.maximum(J.dome(*q.T), J.cones(*q.T)) > 3
    for pas, a, b in ((4.5, 0, 45), (8, 45, 130), (16, 130, 340), (34, 340, 1000), (72, 1000, 2600), (190, 2600, 8200)):
        R = min(b + 420, 8600); q = semis(pas, R, .22); d = A.query(q)[0]; k = (d >= a) & (d < b); q = q[k]; q = q[hors(q, pas)]; r.append(q if pas < 60 else q[~volcan(q)])
    q = semis(40., 1700, .22, J.DOME); r.append(q[J.dome(*q.T) > 3]); q = np.concatenate([semis(66., p[4] * 1.4, .22, (p[1], p[2])) for p in J.PUYS]); r.append(q[(J.cones(*q.T) > 3) & (J.dome(*q.T) <= 3)])   # les volcans : leur ligne de crête se lit sur le ciel
    for pas, a, b, e, s in ((4., 45, 150, 4., .9), (8., 130, 340, 8., 2.4)):
        q = semis(pas, b + 420, .2); d = A.query(q)[0]; q = q[(d >= a) & (d < b)]; z0 = 2 * J.sol(*q.T); pli = np.maximum(np.abs(J.sol(q[:, 0] + e, q[:, 1]) + J.sol(q[:, 0] - e, q[:, 1]) - z0), np.abs(J.sol(q[:, 0], q[:, 1] + e) + J.sol(q[:, 0], q[:, 1] - e) - z0)); q = q[pli > s]; r.append(q[hors(q, pas)])
    u = B.ruban(im.a, im.b, 2.); bords = np.concatenate([J.pos(u, np.full(len(u), v)) for v in (12., -12., 10., -10.)]); e = [J.pos(np.full(9, q), np.linspace(-12, 12, 9)) for q in (im.a, im.b)]; Q = np.concatenate([*r, bords, *e]); T = Delaunay(Q).simplices; m = Q[T].mean(1); d, u_, o = J.place(*m.T); T = T[(d > 11.6) | (u_ < im.a - .2) | (u_ > im.b + .2)]
    ab = Q[T[:, 1]] - Q[T[:, 0]]; ac = Q[T[:, 2]] - Q[T[:, 0]]; T = np.where((ab[:, 0] * ac[:, 1] - ab[:, 1] * ac[:, 0] < 0)[:, None], T[:, ::-1], T); z = J.sol(*Q.T); d, u_, o = J.place(*Q.T); k = (d < 12.2) & (u_ > im.a - .5) & (u_ < im.b + .5); z[k] = J.bande(u_[k], np.clip(o[k], -12, 12)); return np.c_[Q, z], T, A.query(Q)[0]


_LOIN = []
def lointain(x, y):
    """la couleur du pays au loin à cet endroit, prise dans son image"""
    import col_sol as G
    if not _LOIN: _LOIN.append(J.garder("pays-loin", lambda: dict(i=G.pays_loin()), "col_sol.py", "col_pays.py", "col_semis.py")["i"].astype("f4"))
    I = _LOIN[0]; i, j = (np.clip(((np.asarray(v) - o) / G.LOIN[2]).astype(int), 0, G.T - 1) for v, o in ((x, G.LOIN[0]), (y, G.LOIN[1]))); return I[j, i, :3].copy()


def projeter(P, I):
    """la forêt vue d'en haut s'étirerait sur une pente raide : chaque triangle la reçoit du côté qu'il regarde le plus -> attributs (avec leur place dans l'image, en 128 m), triangles"""
    T = P[I]; n = np.abs(np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0])); n[:, 1] *= .82; f = n.argmax(1); uv = np.where(f[:, None, None] == 1, T[:, :, [0, 2]], np.where(f[:, None, None] == 0, T[:, :, [2, 1]], T[:, :, [0, 1]])).reshape(-1, 2) / 128.
    _, u, v = np.unique(I.ravel() * 3 + np.repeat(f, 3), return_index=True, return_inverse=True); return {"position": P[I.ravel()[u]], "uv": uv[u]}, v.reshape(-1, 3)
