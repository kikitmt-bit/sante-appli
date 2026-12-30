"""Le parcours japonais, les nappes d'un morceau : la route et ses 12 m de chaque côté (des rangs en travers), le pays autour (des triangles de plus en plus grands), le lointain, les deux lacs."""
import numpy as np
from scipy.spatial import Delaunay, cKDTree
import japon_riz as RZ, japon_pays as J, japon_semis as S
from japon_pays import liss, bruit

jeu = lambda x, y, z: np.stack([x, z - J.ALT0, -y], -1)


def rangs(a, b):
    """les mètres de la nappe le long de la route ; à la bouche d'un tunnel, la marche du talus se fait juste derrière le mur, jamais devant"""
    import japon_bati as B
    t = np.array([q for v in J.TUNNELS for q in (v[0], v[0] + .05, v[1] - .05, v[1])] + [J.QUAIS[1][1] - .02, J.QUAIS[1][1]]); return np.unique(np.r_[B.ruban(a, b, 2.), t[(t > a) & (t < b)]])


def couture(im):
    """les rangs de la bande de la route, tous ses morceaux d'image à la suite : les mêmes à 8 m et à 12 m. Sinon, sur une berge raide, le jour passait dans la couture (30/12)"""
    u = np.unique(np.concatenate([rangs(im.a + k * im.par, min(im.a + (k + 1) * im.par, im.b)) for k in range(im.bandes) if min(im.a + (k + 1) * im.par, im.b) - im.a - k * im.par >= .5])); return u[np.r_[True, np.diff(u) > 1e-6]]


def ruban(im):
    """la route : -> sommets (x, y, z), leur place dans l'image, l'écart à l'axe, les triangles. Deux dessins : jusqu'à 8 m les bandes déroulées, au-delà le pays vu d'en haut"""
    import japon_bati as B
    V, U, O, I = [], [], [], []; n0 = 0
    for k in range(im.bandes):
        a, b = im.a + k * im.par, min(im.a + (k + 1) * im.par, im.b)
        if b - a < .5: continue
        u = rangs(a, b); m = len(u); W = {c: J.mur(u, c) for c in (1, -1)}
        def col(c): w, H = W[c]; o = np.ones(m); k = H > 0; return [3.25 * o, np.where(k, w - .58, 3.9), np.where(k, w - .47, .5 * w + 1.95), np.where(k, w + .06, w), w + .25, w * .5 + 3.2, 6.6 * o, 8. * o]
        G = [-q for q in col(-1)[::-1]] + [np.full(m, v) for v in (-2.85, -1.4, 0, 1.4, 2.85)] + col(1); o = np.stack(G, 1); n = o.shape[1]; uu = np.repeat(u[:, None], n, 1); q = J.pos(uu.ravel(), o.ravel()); z = RZ.creuser(uu, o, J.bande(uu, o)).ravel(); A, Bv = im.route(uu.ravel(), o.ravel(), k); V.append(np.c_[q, z]); U.append(np.c_[A, Bv]); O.append(o.ravel()); i = (np.arange(m - 1)[:, None] * n + np.arange(n - 1)).ravel(); g = ~((np.maximum(np.abs(uu[:-1, :-1] - J.PN), np.abs(uu[1:, :-1] - J.PN)).ravel() < 6.2) & (np.minimum(np.abs(o[:-1, :-1]), np.abs(o[:-1, 1:])).ravel() > 3.8) & (np.maximum(np.abs(o[:-1, :-1]), np.abs(o[:-1, 1:])).ravel() < 4.6)); i = i[g] + n0; I.append(np.concatenate([np.c_[i, i + 1, i + n + 1], np.c_[i, i + n + 1, i + n]])); n0 += m * n   # sous le pont, on voit à travers ; pas au-delà de ses bouts : la berge y était percée (30/12)
    if im.a < 1:   # la route continue derrière la ligne de départ : la caméra y est
        q, z_, b_, o_ = V[0][:n, :2], V[0][:n, 2], U[0][:n], O[0][:n]; l = np.array([-16., -8., 0.]); V.append(np.concatenate([np.c_[q + J.TA[0] * d_, z_] for d_ in l])); U.append(np.tile(b_, (3, 1))); O.append(np.tile(o_, 3)); i = (np.arange(2)[:, None] * n + np.arange(n - 1)).ravel() + n0; I.append(np.concatenate([np.c_[i, i + 1, i + n + 1], np.c_[i, i + n + 1, i + n]])); n0 += 3 * n
    u = couture(im); m = len(u)
    for c in (1, -1):   # de 8 à 12 m, et une petite jupe dessous pour qu'aucun jour ne passe
        o = np.stack([np.full(m, v * c) for v in (8., 10., 12., 12.7)], 1); uu = np.repeat(u[:, None], 4, 1); q = J.pos(uu.ravel(), o.ravel()); z = J.bande(uu, np.clip(o, -12, 12)).ravel(); z = RZ.creuser(uu.ravel(), o.ravel(), np.where(np.abs(o.ravel()) > 12.1, J.sol(*q.T) - .5, z)); A, Bv, ok = im.pays(*q.T); V.append(np.c_[q, z]); U.append(np.c_[A, Bv]); O.append(np.full(m * 4, 9. * c)); i = (np.arange(m - 1)[:, None] * 4 + np.arange(3)).ravel() + n0; t = np.concatenate([np.c_[i, i + 1, i + 5], np.c_[i, i + 5, i + 4]]); I.append(t if c > 0 else t[:, ::-1]); n0 += 4 * m
    for a, b in J.TUNNELS:   # le dessus des tunnels, entre les deux bords
        a, b = max(a + .5, im.a), min(b - .5, im.b)
        if b - a < 4: continue
        u = np.linspace(a, b, int((b - a) / 3) + 2); m = len(u); o = np.stack([np.full(m, v) for v in (-4.76, -2.4, 0., 2.4, 4.76)], 1); uu = np.repeat(u[:, None], 5, 1); q = J.pos(uu.ravel(), o.ravel()); A, Bv, ok = im.pays(*q.T); V.append(np.c_[q, J.couverture(uu, o).ravel()]); U.append(np.c_[A, Bv]); O.append(np.full(m * 5, 9.)); i = (np.arange(m - 1)[:, None] * 5 + np.arange(4)).ravel() + n0; I.append(np.concatenate([np.c_[i, i + 1, i + 6], np.c_[i, i + 6, i + 5]])); n0 += 5 * m
    V, U, O, I = (np.concatenate(v) for v in (V, U, O, I)); return V, U / 2048., O, I


def pays(im, u0, u1):
    """autour : les points sont serrés près de la route, espacés au loin -> sommets, triangles, la distance de chaque sommet au morceau"""
    import japon_bati as B
    A = cKDTree(J.P[int(max(0, u0 - 20)):int(min(J.N, u1 + 130)):4]); c = J.P[int((u0 + u1) / 2)]; r = [np.empty((0, 2))]
    from japon_vert import Alea
    def semis(pas, R, e):   # des points tous les pas mètres, à peine dérangés : les mêmes dans tous les morceaux
        t = np.arange(-int(R // (2 * pas)) - 1, int(R // (2 * pas)) + 2) * 2; ix, iy = np.meshgrid(np.r_[t, t + 1] + 2 * int(c[0] // (2 * pas)), np.r_[t, t + 1] + 2 * int(c[1] // (2 * pas))); ix, iy = ix.ravel(), iy.ravel(); a = Alea(ix + 100000, iy + 100000 + int(pas * 10) * 1000000); return np.stack([(ix + .5 * (iy % 2) * (e > .21)) * pas, iy * pas], 1) + a.uniform(-e, e, (len(ix), 2)) * pas
    for pas, a, b in ((4.5, 0, 45), (8, 45, 130), (16, 130, 340), (34, 340, 900), (80, 900, 2300), (210, 2300, 7600)):
        R = min(b + 420, 8200); q = semis(pas, R, .22); d = A.query(q)[0]; q, d = q[(d >= a) & (d < b)], d[(d >= a) & (d < b)]; dr, u, o = J.place(*q.T); hors = (dr > 12 + pas * .35) | (u < im.a - 1) | (u > im.b + 1); r.append(q[hors])
    for pas, a, b, e, s in ((4., 45, 150, 4., .9), (8., 130, 340, 8., 2.4)):   # et serrés là où le sol se plie : au pied et en haut des pentes raides
        R = b + 420; q = semis(pas, R, .2); d = A.query(q)[0]; q = q[(d >= a) & (d < b)]; z0 = 2 * J.sol(*q.T); pli = np.maximum(np.abs(J.sol(q[:, 0] + e, q[:, 1]) + J.sol(q[:, 0] - e, q[:, 1]) - z0), np.abs(J.sol(q[:, 0], q[:, 1] + e) + J.sol(q[:, 0], q[:, 1] - e) - z0)); q = q[pli > s]; dr, u, o = J.place(*q.T); r.append(q[(dr > 12 + pas * .35) | (u < im.a - 1) | (u > im.b + 1)])
    u = couture(im); bords = np.concatenate([J.pos(u, np.full(len(u), 12.)), J.pos(u, np.full(len(u), -12.)), J.pos(u, np.full(len(u), 10.)), J.pos(u, np.full(len(u), -10.))]); e = [J.pos(np.full(9, q), np.linspace(-12, 12, 9)) for q in (im.a, im.b)]; fq = J.QUAIS[1][1]; coupe = im.a < fq < im.b; e += [J.pos(np.full(9, fq + q), np.linspace(10, 16, 9)) for q in (-.4, .3)] * coupe; fin = im.b > J.N - 2; bout = lambda q: (q - J.P[-1]) @ J.TA[-1]
    if fin: a_, l_ = (v.ravel() for v in np.meshgrid([-.5, .3, 2., 4., 6.5, 9.5, 13.], np.linspace(-11, 11, 13), indexing="ij")); e.append(J.P[-1] + a_[:, None] * J.TA[-1] + l_[:, None] * J.GA[-1])   # la fin de la route, 25 m après l'arrivée : elle s'arrête en rond sur la rive ; avant, elle était coupée au-dessus du vide (30/12)
    Q = np.concatenate([*r, bords, *e]); T = Delaunay(Q).simplices; m = Q[T].mean(1); d, u_, o = J.place(*m.T); T = T[(d > 11.6) | (u_ < im.a - .2) | (u_ > im.b + .2) | fin & (bout(m) > -.45)]
    ab = Q[T[:, 1]] - Q[T[:, 0]]; ac = Q[T[:, 2]] - Q[T[:, 0]]; T = np.where((ab[:, 0] * ac[:, 1] - ab[:, 1] * ac[:, 0] < 0)[:, None], T[:, ::-1], T); z = J.sol(*Q.T); d, u_, o = J.place(*Q.T); k = (d < 12.2) & (u_ > im.a - .5) & (u_ < im.b + .5); z[k] = J.bande(u_[k], np.clip(o[k], -12, 12))
    if fin: k = (d < 13.5) & (bout(Q) > -.6); z[k] = J.sol(*Q[k].T) + .12 * liss(7, 3, d[k]) - .3 * (bout(Q[k]) < 0)
    z = np.where(coupe & (u_ > fq - 12) & (u_ < fq - .1) & (o > 9.) & (o < 16.5), np.minimum(z, J.BAS - 1.2), z); z = RZ.creuser(u_, o, z);   # au bout du quai, la rive s'arrête au mur
    Q = np.c_[Q, z]
    if u0 < RZ.U1 + 420 and u1 > RZ.U0 - 420: V, t, *_ = RZ.nappe(); T = np.concatenate([T, t + len(Q)]); Q = np.concatenate([Q, V])   # les rizières au bord de la route
    return Q, T, A.query(Q[:, :2])[0]


def dessus(P, I, q):
    """la hauteur du sol dessiné en ces points ; les longs triangles à part : leur milieu est loin, on les ratait"""
    l = np.linalg.norm((P[I] - P[I][:, [1, 2, 0]])[..., :2], axis=2).max(1); r = np.full(len(q), np.nan)
    for a, b in ((0, 3), (3, 9), (9, 60)):
        k = (l >= a) & (l < b)
        if k.sum() > 45: r = np.fmax(r, _dessus(P, I[k], q))
    return r
def _dessus(P, I, q):
    """la hauteur du sol dessiné (sommets x, y, z ; triangles) en ces points (x, y) ; nan : rien dessous"""
    T = P[I].astype(float); a, b, c = T[:, 0], T[:, 1], T[:, 2]; D = (b[:, 1] - c[:, 1]) * (a[:, 0] - c[:, 0]) + (c[:, 0] - b[:, 0]) * (a[:, 1] - c[:, 1]); k = np.abs(D) > 1e-6; a, b, c, D = a[k], b[k], c[k], D[k]; r = np.full(len(q), np.nan); K = cKDTree((a + b + c)[:, :2] / 3).query(q, k=40)[1]
    for k in K.T: u = ((b[k, 1] - c[k, 1]) * (q[:, 0] - c[k, 0]) + (c[k, 0] - b[k, 0]) * (q[:, 1] - c[k, 1])) / D[k]; v = ((c[k, 1] - a[k, 1]) * (q[:, 0] - c[k, 0]) + (a[k, 0] - c[k, 0]) * (q[:, 1] - c[k, 1])) / D[k]; w = 1 - u - v; r = np.where(np.minimum(np.minimum(u, v), w) > -1e-4, np.fmax(r, u * a[k, 2] + v * b[k, 2] + w * c[k, 2]), r)
    return r


VERTS = np.array([(82, 128, 62), (140, 182, 68), (46, 92, 62)], float)
v3_ = lambda *c: np.array(c, float)
def lointain(V, D):
    """la couleur du pays au loin : des bois clairs et sombres, des prés ; -> couleur (n, 3), la part de bois (n)"""
    x, y, z = V.T; n = bruit(x, y, 260, 51, 4); f = bruit(x, y, 70, 52, 3); d, u, o = J.place(x, y); e = np.where(z - J.sol(x, y) > -9e9, 0, 0); a = 6. + D * .02; gx, gy = (J.sol(x + a, y) - J.sol(x - a, y)) / (2 * a), (J.sol(x, y + a) - J.sol(x, y - a)) / (2 * a); w = np.sqrt(1 + gx ** 2 + gy ** 2); l = (-gx * J.SOLEIL[0] - gy * J.SOLEIL[1] + J.SOLEIL[2]) / w; lum = liss(.12, .74, l)
    t = np.clip(.5 + 1.6 * n + .8 * f, 0, 1)[:, None]; C = VERTS[2] * (1 - t) + VERTS[0] * t; C = C + (VERTS[1] - C) * liss(.12, .34, f + .4 * n)[:, None] * .8; b1, b2 = J.eau(x, y); rive = np.maximum(b1, b2); pente = np.hypot(gx, gy); pre = liss(.16, .05, pente) * liss(-260, -30, rive) * liss(-.05, .1, bruit(x, y, 130, 53, 3)); pre = np.where(rive > 0, 1, pre); C = C * (1 - pre[:, None]) + np.array([146, 188, 74]) * pre[:, None]; S_ = np.array([.44, .62, .86]); C = C * (S_ + (1.12 - S_) * lum[:, None]); r = 26 + D * .03; cr = J.sol(x, y) - (J.sol(x + r, y) + J.sol(x - r, y) + J.sol(x, y + r) + J.sol(x, y - r)) / 4; q = (liss(.02, .16, cr / r) * (1 - pre) * (.45 + .55 * lum))[:, None]; C = C * (1 + .10 * q) + (v3_(176, 204, 86) - C) * .46 * q; C = C * (1 - .26 * liss(.02, .16, -cr / r) * (1 - pre))[:, None]   # les crêtes prennent le soleil, les plis restent dans l'ombre
    C = C * (1 - (1 - np.array([.76, .84, .94])) * liss(.03, .16, bruit(x, y, 520, 55, 2))[:, None]); return C, 1 - pre   # l'ombre de quelques nuages passe sur les versants


def projeter(P, C, I):
    """la forêt vue d'en haut s'étirerait sur une pente raide : chaque triangle la reçoit du côté qu'il regarde le plus -> attributs (avec leur place dans l'image, en 128 m), triangles"""
    T = P[I]; n = np.abs(np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0])); n[:, 1] *= .82; f = n.argmax(1); q = T.copy(); uv = np.where(f[:, None, None] == 1, q[:, :, [0, 2]], np.where(f[:, None, None] == 0, q[:, :, [2, 1]], q[:, :, [0, 1]])).reshape(-1, 2) / 128.
    c = np.c_[I.ravel(), np.repeat(f, 3)]; _, u, v = np.unique(c[:, 0] * 3 + c[:, 1], return_index=True, return_inverse=True); return {"position": P[I.ravel()[u]], "uv": uv[u], "aC": C[I.ravel()[u]]}, v.reshape(-1, 3)


def lacs(u0, u1):
    """l'eau : un plan par lac, à petites mailles près du morceau ; la rive est l'endroit où le sol passe dessous"""
    A = cKDTree(J.P[int(max(0, u0 - 20)):int(min(J.N, u1 + 60)):4]); V, I, k0 = [], [], 0
    for lac, niv in ((0, J.BAS), (1, J.HAUT)):
        for pas, a, b in ((48, 0, 330), (192, 330, 1e5)):
            gx, gy = np.arange(-4224, 3264, pas), np.arange(-3264, 2496, pas); X, Y = np.meshgrid(gx + pas / 2, gy + pas / 2); X0, Y0 = np.floor(X / 192) * 192 + 96, np.floor(Y / 192) * 192 + 96; D = A.query(np.stack([X0.ravel(), Y0.ravel()], 1))[0].reshape(X.shape); e = J.eau(X, Y)[lac]; k = (e > -pas * .75 - 6) & ((X > -820) if lac == 0 else (X < -820)) & (D >= a) & (D < b)
            for x, y in zip(X[k], Y[k]): h = pas / 2; V += [(x - h, y - h, niv), (x + h, y - h, niv), (x + h, y + h, niv), (x - h, y + h, niv)]; I += [(k0, k0 + 1, k0 + 2), (k0, k0 + 2, k0 + 3)]; k0 += 4
    return np.array(V, float).reshape(-1, 3), np.array(I, int).reshape(-1, 3)
