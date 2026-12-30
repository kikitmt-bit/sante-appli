"""Le petit col repeint, les nappes : la route et les chemins, déroulés avec 8 m de chaque côté (des rangs en travers) ; le pays autour, d'un seul tenant, cousu au bord des bandes (des triangles de plus en plus grands) ; les volcans."""
import numpy as np
from scipy.spatial import Delaunay, cKDTree
import col_pays as J, col_sol as G
from col_pays import liss, bruit

jeu = lambda x, y, z: np.stack([x, z, -y], -1)


DEMI_LARGE = {"grande": 8., "route": 8., "terre": 5., "eau": 5.}   # jusqu'où va la bande dessinée d'une route, d'un chemin, du ruisseau
PONT = (47.5, 72.)   # sous le pont, pas de bande : le sol passe en dessous, le tablier au-dessus
def metres(u0, u1, pas=2.):
    """les mètres d'une bande : serrés dans les virages"""
    L = [float(u0)]
    while L[-1] < u1 - .3: k = abs(J.COURBE[int(L[-1]) % J.N]); L.append(min(float(u1), L[-1] + (pas if k < .012 else pas / 2)))
    return np.array(L)


class Bande:
    """un bout de route déroulé : ses rangs (u), ses colonnes (o, une ligne par rang), et la place de tout cela dans le pays"""
    def __init__(s, nom, bout, u, o): s.nom, s.bout, s.u, s.o = nom, bout, u, o; s.R = J if nom == "tour" else J.RUBANS[nom]; m, n = o.shape; s.q = s.R.pos(np.repeat(u[:, None], n, 1).ravel(), o.ravel()); s.z = altitude(*s.q.T) if nom != "tour" else J.haut(*s.q.T, np.mod(np.repeat(u, n), J.N), o.ravel())
    def dans(s, x, y, milieu=0., marge=1e-3):
        """ces points sont-ils sur la bande ?"""
        r = np.zeros(len(x), bool); k = np.flatnonzero((x > s.q[:, 0].min() - 1) & (x < s.q[:, 0].max() + 1) & (y > s.q[:, 1].min() - 1) & (y < s.q[:, 1].max() + 1))
        if len(k): d, u, o = s.R.place(x[k], y[k]); u = J.deplier(u, (s.u[0] + s.u[-1]) / 2) if s.nom == "tour" else u; r[k] = (u > s.u[0]) & (u < s.u[-1]) & (o > np.interp(u, s.u, s.o[:, 0]) + marge) & (o < np.interp(u, s.u, s.o[:, -1]) - marge)
        return r
    def contour(s):
        """les sommets de son bord -> (n, 3) ; les mêmes servent au pays autour : aucun jour entre les deux"""
        m, n = s.o.shape; X = np.c_[s.q, s.z].reshape(m, n, 3); return [X[:, 0], X[:, -1], X[0], X[-1]]
def altitude(x, y):
    """la hauteur du sol, au plus juste : exacte près des routes, lue dans la grille ailleurs"""
    d, u, o = J.place(x, y); z = J.sol(x, y); pres = np.min(J.champs_(x, y), 0) < 9; k = (d < 12.2) | pres; z[k] = J.haut(x[k], y[k], u[k], o[k]); return z


def bandes(im):
    """les bandes de ce morceau : la route, coupée au pont et aux carrefours, puis les routes et les chemins qui en partent (jamais l'une sur l'autre)"""
    L = []; coupes = sorted([(a, b) for a, b in im.plaques.values()] + [tuple(np.add(PONT, J.N * k)) for k in (0, 1)])
    for bout in im.bouts:
        nom, a, b, _, _ = bout
        if nom == "tour":
            I = [(a, b)]
            for c0, c1 in coupes: I = [q for i, j in I for q in ([(i, j)] if j <= c0 or i >= c1 else [(i, c0), (c1, j)]) if q[1] - q[0] > .3]
            for i, j in I:
                u = metres(i, j); m = len(u); D = J.demi(np.minimum(u, j - .01)); M = {c: J.mur(u, c) for c in (1, -1)}
                def col(c): w, H = M[c]; e = np.ones(m); k = H > 0; p = D - 2.1; return [D + .4, np.where(k, w - .42, 3.0 + p), np.where(k, w - .16, 3.5 + p), np.where(k, w + .18, 4.1 + p * .8), np.where(k, w + .36, 4.8 + p * .6), np.where(k, 4.9, 5.6 + p * .4), 6.5 * e, 8. * e]
                L.append(Bande(nom, bout, u, np.stack([-q for q in col(-1)[::-1]] + [D * v for v in (-1, -.5, 0, .5, 1)] + col(1), 1)))
        else:
            R = J.RUBANS[nom]; w = DEMI_LARGE[R.sorte]; u = np.arange(a, b + .01, 1.5); u[-1] = b; t = np.arange(-w, w + .01, .08); q = R.pos(np.repeat(u, len(t)), np.tile(t, len(u))); libre = np.ones(len(q), bool)
            for B_ in L: libre &= ~B_.dans(*q.T, marge=-.02)
            for a_, b_ in im.plaques.values(): d, v, o = J.place(*q.T); v = J.deplier(v, (a_ + b_) / 2); libre &= ~((v > a_ - .5) & (v < b_ + .5) & (np.abs(o) < 8.2)) if R.sorte in ("grande", "route") else libre
            libre = libre.reshape(len(u), len(t)); V, O = [], []
            for i, l in enumerate(libre):   # la plus longue part libre de chaque rang
                k = np.flatnonzero(np.diff(np.r_[0, l.astype(int), 0])); k = k.reshape(-1, 2)
                if not len(k) or (k[:, 1] - k[:, 0]).max() < 6:
                    if V: break
                    continue
                i0, i1 = k[(k[:, 1] - k[:, 0]).argmax()]; V.append(u[i]); d = R.demi; O.append(np.clip([-w, -(w + d) / 2, -d - 1., -d - .35, -d, -d / 2, 0, d / 2, d, d + .35, d + 1., (w + d) / 2, w], t[i0], t[i1 - 1]))
            if len(V) > 1: L.append(Bande(nom, bout, np.array(V), np.array(O)))
    return L


def ruban(im, B_):
    """les bandes -> sommets (x, y, z), leur place dans l'image, l'écart au bord du goudron, les triangles ; chacune a une petite jupe dessous, pour qu'aucun jour ne passe"""
    VV, U, O, I = [], [], [], []; n0 = 0
    def noter(X, A, Bv, o, i): nonlocal n0; VV.append(X); U.append(np.c_[A, Bv]); O.append(o); I.append(i + n0); n0 += len(X)
    grille = lambda m, n: (lambda i: np.concatenate([np.c_[i, i + 1, i + n + 1], np.c_[i, i + n + 1, i + n]]))((np.arange(m - 1)[:, None] * n + np.arange(n - 1)).ravel())
    for b in B_:
        m, n = b.o.shape; uu = np.repeat(b.u, n); o = b.o.ravel(); A, Bv = im.bande(b.bout, uu, o); large = J.demi(uu) if b.nom == "tour" else np.full(len(uu), b.R.demi); noir = b.nom == "tour" or b.R.sorte in ("grande", "route"); ec = np.sign(o) * np.maximum(0, np.abs(o) - (large - J.DEMI)) if noir else np.full(len(o), 9.); X = np.c_[b.q, b.z]; i = grille(m, n); t = X[i]; plein = np.linalg.norm(np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]), axis=1) > 1e-4; noter(X, A, Bv, ec, i[plein])
        G = [np.arange(m) * n, np.arange(m) * n + n - 1, np.arange(n), np.arange(n) + (m - 1) * n]; C = X[:, :2].mean(0)
        for g, dehors in zip(G, (-1, 1, 0, 0)):   # la jupe
            P = X[g]; t = np.gradient(P[:, :2], axis=0); v = np.stack([-t[:, 1], t[:, 0]], 1); v /= np.hypot(*v.T)[:, None] + 1e-9; v = v * dehors if dehors else v * np.sign(((P[:, :2].mean(0) - X[m // 2 * n + n // 2, :2]) * v.mean(0)).sum()); Q = np.c_[P[:, :2] + v * .45, P[:, 2] - .55]; k = len(g); noter(np.stack([P, Q], 1).reshape(-1, 3), np.repeat(A[g], 2), np.repeat(Bv[g], 2), np.repeat(np.where(np.abs(ec[g]) < 2.1, ec[g], 9.), 2), grille(k, 2))
    for k in (0, 1):   # le tablier du pont, deux centimètres au-dessus du raccord
        a, z = J.PONT_[0] - 3.1 + k * J.N, J.PONT_[1] + 3.1 + k * J.N
        for bout in im.bouts:
            if bout[0] != "tour" or bout[2] < a + .5 or bout[1] > z - .5: continue
            u = metres(max(a, bout[1]), min(z, bout[2]), 1.); o = np.array([-3.3, -2.8, -1.4, 0, 1.4, 2.8, 3.3]); m = len(u); uu, oo = np.repeat(u, 7), np.tile(o, m); noter(np.c_[J.pos(uu, oo), J.alt(uu) + .02], *im.bande(bout, uu, oo), np.sign(oo) * np.clip(np.abs(oo) - .7, 0, 1.85), grille(m, 7))
    VV, U, O, I = (np.concatenate(v) for v in (VV, U, O, I)); return VV, U / 2048., O, I


def dessus(P, I, q):
    """la hauteur du sol dessiné (sommets x, y, z ; triangles) en ces points (x, y) ; nan : rien dessous"""
    T = P[I].astype(float); a, b, c = T[:, 0], T[:, 1], T[:, 2]; D = (b[:, 1] - c[:, 1]) * (a[:, 0] - c[:, 0]) + (c[:, 0] - b[:, 0]) * (a[:, 1] - c[:, 1]); k = np.abs(D) > 1e-6; a, b, c, D = a[k], b[k], c[k], D[k]; r = np.full(len(q), np.nan); K = cKDTree((a + b + c)[:, :2] / 3).query(q, k=40)[1]
    for k in K.T: u = ((b[k, 1] - c[k, 1]) * (q[:, 0] - c[k, 0]) + (c[k, 0] - b[k, 0]) * (q[:, 1] - c[k, 1])) / D[k]; v = ((c[k, 1] - a[k, 1]) * (q[:, 0] - c[k, 0]) + (a[k, 0] - c[k, 0]) * (q[:, 1] - c[k, 1])) / D[k]; w = 1 - u - v; r = np.where(np.minimum(np.minimum(u, v), w) > -1e-4, np.fmax(r, u * a[k, 2] + v * b[k, 2] + w * c[k, 2]), r)
    return r
def _semis(pas, R, e, c):
    """des points espacés de « pas », un peu bougés, toujours les mêmes à la même place"""
    from japon_vert import Alea
    t = np.arange(-int(R // (2 * pas)) - 1, int(R // (2 * pas)) + 2) * 2; ix, iy = np.meshgrid(np.r_[t, t + 1] + 2 * int(c[0] // (2 * pas)), np.r_[t, t + 1] + 2 * int(c[1] // (2 * pas))); ix, iy = ix.ravel(), iy.ravel(); a = Alea(ix + 100000, iy + 100000 + int(pas * 10) * 1000000); return np.stack([(ix + .5 * (iy % 2) * (e > .21)) * pas, iy * pas], 1) + a.uniform(-e, e, (len(ix), 2)) * pas
def pays(im, u0, u1, B_):
    """tout le reste : des points serrés près de la route, dans les carrefours, sous le pont et là où le sol se plie, espacés au loin ; plus serrés aussi sur les volcans -> sommets, triangles"""
    A = cKDTree(J.bout(u0 - 20, u1 + 130, 4)); c = J.pos((u0 + u1) / 2.); r = []; bord = np.concatenate([q for b in B_ for q in b.contour()]); _, k = np.unique(np.round(bord[:, :2] * 200), axis=0, return_index=True); bord = bord[np.sort(k)]; tb = cKDTree(bord[:, :2])
    def hors(q, loin):   # ni sur une bande, ni contre son bord
        k = tb.query(q, distance_upper_bound=loin)[0] > loin; q = q[k]
        for b in B_: q = q[~b.dans(*q.T, marge=0.)]
        return q
    # les carrefours : un point par mètre, et le bord du goudron lui-même ; sous le pont, le lit du ruisseau
    serres = [np.empty((0, 2))]
    for n in im.plaques:
        q = G.PLAQUES[n]; e = lambda a, b: np.c_[(q["m"][0] + a) * q["e"][0] + (q["m"][1] + b) * q["f"][0], (q["m"][0] + a) * q["e"][1] + (q["m"][1] + b) * q["f"][1]]; w, h = q["w"] * G.RO, q["h"] * G.RO; a, b = np.meshgrid(np.arange(.5, w, .3), np.arange(.5, h, .3)); P = e(a.ravel(), b.ravel()); d = J.champs_(*P.T)[0]; P = P[np.abs(d) < .30]
        for _ in range(3): g = np.stack([J.champs_(*(P + v).T)[0] - J.champs_(*(P - v).T)[0] for v in ([.12, 0], [0, .12])], 1) / .24; P = P - g * (J.champs_(*P.T)[0] / np.maximum((g * g).sum(1), .2))[:, None]
        garde = []   # le bord du goudron, un point tous les 70 cm
        for p in P:
            if all((p[0] - v[0]) ** 2 + (p[1] - v[1]) ** 2 > .42 for v in garde): garde.append(p)
        P = np.array(garde); a, b = np.meshgrid(np.arange(.6, w - .3, 1.15), np.arange(.6, h - .3, 1.15)); R = e(a.ravel() + .3 * (np.arange(a.size) // a.shape[1] % 2), b.ravel()); R = R[cKDTree(P).query(R)[0] > .55]; R = R[np.abs(J.champs_(*R.T)[0]) < 9]; serres += [P, R]
    for k in (0, 1):
        if im.a < PONT[0] + k * J.N < im.b: a, b = np.meshgrid(np.arange(PONT[0] - 1.5, PONT[1] + 1.6, 1.15), np.arange(-13, 13.1, 1.15)); serres.append(J.pos(a.ravel(), b.ravel()))
    q = hors(np.concatenate(serres), .5); ts = cKDTree(q) if len(q) else None; r.append(q); loin_ = lambda q, e: q if ts is None else q[ts.query(q, distance_upper_bound=e)[0] > e]
    for d_, pas in ((2.1, 2.), (4.6, 2.6)):   # deux rangs qui suivent le bord des bandes : le sol y est exact
        for b in B_:
            m, n = b.o.shape; X = b.q.reshape(m, n, 2)
            for i, j in ((0, 1), (-1, -2)): v = X[:, i] - X[:, j]; v /= np.hypot(*v.T)[:, None] + 1e-9; q = X[:, i] + v * d_; s_ = np.r_[0, np.cumsum(np.hypot(*np.diff(q, axis=0).T))]; k = np.unique(np.searchsorted(s_, np.arange(0, s_[-1], pas))); q = loin_(hors(q[k[k < len(q)]], 1.5), .9); r.append(q)
    proches = cKDTree(np.concatenate(r)) if sum(map(len, r)) else None; volcan = lambda q: np.maximum(J.dome(*q.T), J.cones(*q.T)) > 3; garder_ = lambda q, pas: (lambda q: q[proches.query(q, distance_upper_bound=pas * .42)[0] > pas * .42])(hors(q, min(pas * .45, 3.)))
    for pas, a, b in ((4.5, 0, 45), (8, 45, 130), (16, 130, 340), (34, 340, 1000), (72, 1000, 2600), (190, 2600, 8200)): q = _semis(pas, min(b + 420, 8600), .22, c); d = A.query(q)[0]; q = garder_(q[(d >= a) & (d < b)], pas); r.append(q if pas < 60 else q[~volcan(q)])
    q = _semis(40., 1700, .22, J.DOME); r.append(q[J.dome(*q.T) > 3]); q = np.concatenate([_semis(66., p[4] * 1.4, .22, (p[1], p[2])) for p in J.PUYS]); r.append(q[(J.cones(*q.T) > 3) & (J.dome(*q.T) <= 3)])   # les volcans : leur ligne de crête se lit sur le ciel
    for pas, a, b, e, s in ((4., 45, 150, 4., .9), (8., 130, 340, 8., 2.4)):
        q = _semis(pas, b + 420, .2, c); d = A.query(q)[0]; q = q[(d >= a) & (d < b)]; z0 = 2 * J.sol(*q.T); pli = np.maximum(np.abs(J.sol(q[:, 0] + e, q[:, 1]) + J.sol(q[:, 0] - e, q[:, 1]) - z0), np.abs(J.sol(q[:, 0], q[:, 1] + e) + J.sol(q[:, 0], q[:, 1] - e) - z0)); r.append(garder_(q[pli > s], pas))
    q = np.concatenate(r); aretes = np.concatenate([np.stack([c_[:-1, :2], c_[1:, :2]], 1) for b in B_ for c_ in b.contour()]); mi, ra = aretes.mean(1), np.hypot(*(aretes[:, 1] - aretes[:, 0]).T) / 2; dedans = cKDTree(q).query_ball_point(mi, ra + 1e-3); q = np.delete(q, np.unique(np.concatenate([np.asarray(k, int) for k in dedans])), 0)   # aucun point dans le cercle d'un bout de bord : les triangles suivent alors ce bord. Sinon l'un d'eux l'enjambait, et le sol avait un trou (1125 et 1985 m, 30/12 ; outils/trous_sol.py)
    Q = np.concatenate([bord[:, :2], q]); z = np.r_[bord[:, 2], altitude(*q.T)]; T = Delaunay(Q).simplices; m = Q[T].mean(1); k = np.zeros(len(T), bool)
    for b in B_: k |= b.dans(*m.T, marge=0.)
    T = T[~k]; ab = Q[T[:, 1]] - Q[T[:, 0]]; ac = Q[T[:, 2]] - Q[T[:, 0]]; s = ab[:, 0] * ac[:, 1] - ab[:, 1] * ac[:, 0]; T = np.where((s < 0)[:, None], T[:, ::-1], T)[np.abs(s) > 1e-5]; return np.c_[Q, z], T


def etaler(im, X, I):
    """le pays autour, prêt pour le sol -> (sommets, place dans l'image, écart au goudron, triangles), et les triangles trop loin pour l'image. Dans un carrefour, le dessin fin, vu d'en haut"""
    S, U, O, T, n0 = [], [], [], [], 0; reste = np.ones(len(I), bool)
    for n in im.plaques:
        A, B, ok = im.plaque(n, X[:, 0], X[:, 1]); k = np.flatnonzero(ok[I].all(1) & reste); reste[k] = False; dur = J.champs_(X[:, 0], X[:, 1])[0]; f = G.PLAQUES[n]["f"]; M = X[I[k]]; p, q = (M[:, i, :2] - M[:, 0, :2] for i in (1, 2)); a, b = (dur[I[k][:, i]] - dur[I[k][:, 0]] for i in (1, 2)); D = p[:, 0] * q[:, 1] - p[:, 1] * q[:, 0]; g = np.stack([(a * q[:, 1] - b * p[:, 1]) / D, (b * p[:, 0] - a * q[:, 0]) / D], 1); s = np.where(g @ f < 0, -1., 1.)   # de quel côté est le goudron : le shader va chercher sa couleur de ce côté-là
        v = I[k].ravel(); s = np.repeat(s, 3); S.append(X[v]); U.append(np.c_[A[v], B[v]]); O.append(s * np.maximum(0, J.DEMI + dur[v])); T.append(np.arange(len(v)).reshape(-1, 3) + n0); n0 += len(v)
    A, B, ok = im.pays(X[:, 0], X[:, 1]); k = ok[I].all(1) & reste; S.append(X); U.append(np.c_[A, B]); O.append(np.full(len(X), 9.)); T.append(I[k] + n0); return (np.concatenate(S), np.concatenate(U) / 2048., np.concatenate(O), np.concatenate(T)), I[reste & ~k]


_LOIN = []
def lointain(x, y):
    """la couleur du pays au loin à cet endroit, prise dans son image"""
    if not _LOIN: _LOIN.append(G.pays_garde().astype("f4"))
    I = _LOIN[0]; i, j = (np.clip(((np.asarray(v) - o) / G.LOIN[2]).astype(int), 0, G.T - 1) for v, o in ((x, G.LOIN[0]), (y, G.LOIN[1]))); return I[j, i, :3].copy()


def projeter(P, I):
    """la forêt vue d'en haut s'étirerait sur une pente raide : chaque triangle la reçoit du côté qu'il regarde le plus -> attributs (avec leur place dans l'image, en 128 m), triangles"""
    T = P[I]; n = np.abs(np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0])); n[:, 1] *= .82; f = n.argmax(1); uv = np.where(f[:, None, None] == 1, T[:, :, [0, 2]], np.where(f[:, None, None] == 0, T[:, :, [2, 1]], T[:, :, [0, 1]])).reshape(-1, 2) / 128.
    _, u, v = np.unique(I.ravel() * 3 + np.repeat(f, 3), return_index=True, return_inverse=True); return {"position": P[I.ravel()[u]], "uv": uv[u]}, v.reshape(-1, 3)
