"""Le petit col repeint, ce qui pousse : où sont les arbres et les buissons. Semé une seule fois pour tout le pays.
Ce qui pousse au bord de la route est dit dans col_lieux.py ; plus loin, les bois et le bocage du pays (col_pays.boise, parcelles)."""
import numpy as np
from scipy.ndimage import map_coordinates
import col_lieux as K, col_pays as J
from col_pays import N, liss

SORTES = ["feuillu", "epicea", "bouleau", "buisson"]
# posés à la main : le mètre de la route du col, l'écart, la sorte, la hauteur, la teinte (l'endroit de l'image, au mètre 930 du tour)
POSES = [(695.4, -6.6, 0, 8.6, "hetre", 1), (701.6, -13.2, 0, 15.5, "clair", 3), (690., -9.6, 0, 11.5, "hetre", 4), (683., -7.6, 0, 11., "hetre", 2),   # derrière nous, à droite : leur ombre passe sur la route, eux restent hors de l'image
         (719., -16.2, 2, 8.2, "bouleau", 0), (720.8, -21.4, 2, 9.8, "bouleau", 1), (744., -24.5, 2, 11.2, "bouleau", 2), (746.4, -26.6, 2, 9.2, "bouleau", 4),   # les bouleaux du pré, à leur place d'aujourd'hui
        
         (707.6, 10.8, 3, 5.4, "hetre", 2), (712.4, 9.9, 3, 4.4, "clair", 0), (717.6, 11.2, 3, 6.2, "hetre", 4), (723.4, 10.3, 3, 5.0, "clair", 5), (729.6, 11.4, 3, 6.4, "chene", 3), (736., 10.6, 3, 5.2, "hetre", 1), (743.5, 11.6, 3, 6.0, "clair", 2), (751.5, 12.4, 3, 5.6, "hetre", 0), (703., 11.6, 3, 5.6, "chene", 1),   # la lisière : de petits arbres, feuillus jusqu'au pied
         (720.4, 14.6, 0, 15., "hetre", 2), (732.8, 15.4, 0, 14.5, "hetre", 4), (711., 15.2, 0, 14., "chene", 1), (747., 15.6, 0, 13.5, "chene", 5), (758., 16.4, 0, 14., "hetre", 3),
         (778., -15.5, 1, 9.5, "epicea", 0), (782.5, -18.5, 1, 11.5, "epicea", 2), (787., -14.5, 1, 8., "epicea", 3), (771., -24., 1, 12., "epicea", 1), (776., -28., 1, 10., "epicea", 5), (752., -33., 1, 12.5, "epicea", 4), (757., -37., 1, 11., "epicea", 0)]   # les petits sapins, en contrebas du virage, comme aujourd'hui
# les mêmes, au mètre du tour ; et les arbres seuls d'ailleurs
POSES = [(float(J.du_col(u)), *q) for u, *q in POSES] + [(152., -15.5, 0, 14.5, "chene", 3), (564., -10.5, 0, 12.5, "hetre", 1), (28., 13., 0, 12., "chene", 4), (1905., 15., 0, 11.5, "clair", 2), (2058., -22., 0, 12.5, "chene", 0), (2136., -26., 0, 11., "clair", 5), (742., -15., 2, 8.5, "bouleau", 2), (745.5, -17.5, 2, 9.5, "bouleau", 0), (612., 11.5, 2, 8.2, "bouleau", 1), (615., 13.5, 2, 9.2, "bouleau", 3), (1534., 12., 2, 8., "bouleau", 5), (1774., -13., 0, 9.5, "clair", 1), (1788., -19., 0, 10.5, "chene", 2)]


def libre(x, y, marge=3.2):
    """ni sur une route, ni sur un chemin, ni dans le ruisseau"""
    d, f, e = J.champs_(x, y); return np.minimum(np.minimum(d, f), e) > marge
def _bois(x, y, d, u, o, flou, n):
    """les bois au bord de la route (col_lieux.BOIS) -> la part de bois, lequel (-1 : aucun) ; flou : comment la lisière se fond, n : comment elle ondule"""
    f, q = np.zeros(len(x)), np.full(len(x), -1)
    for i, (c, nom, _, _, L) in enumerate(K.BOIS):
        L = np.array(L, float).T; k = np.flatnonzero((o * c > 0) & (u >= L[0, 0]) & (u <= L[0, -1]) & (d < 230))
        if not len(k): continue
        e = d[k] - np.interp(u[k], L[0], L[1]); v = liss(*flou, e + n[k]) * liss(3, -3, e - np.interp(u[k], L[0], L[2]) + 1.3 * n[k])
        if nom == "mont": v = v * (1 - liss(.16, .22, J.bruit(x[k], y[k], 95, 302, 2)) * liss(60, 90, d[k]))
        m = v > f[k]; f[k[m]] = v[m]; q[k] = np.where(m | (q[k] < 0) & (nom == "mont"), i, q[k])
    return f, q
MONT = next(i for i, b in enumerate(K.BOIS) if b[1] == "mont")
def _bosquets(x, y):
    f, q = np.zeros(len(x)), np.full(len(x), -1)
    for i, (X, Y, a, b, w, *_) in enumerate(K.BOSQUETS):
        k = np.flatnonzero(np.hypot(x - X, y - Y) < 1.5 * max(a, b)); c, s = np.cos(np.radians(w)), np.sin(np.radians(w)); p, r = x[k] - X, y[k] - Y; v = liss(1.15, .85, np.hypot((p * c + r * s) / a, (r * c - p * s) / b) + .5 * J.bruit(x[k], y[k], 9, 303, 2)); f[k] = np.maximum(f[k], v); q[k[v > .02]] = i
    return f, q
def foret(x, y, d, u, o, tout=False):
    """1 dans un bois, 0 dehors, partout ; tout : avec le numéro du bois, et du bosquet"""
    x, y, d, u, o = (np.asarray(v, float) for v in (x, y, d, u, o)); f, q = _bois(x, y, d, u, o, (-1.5, 1.5), 7 * J.bruit(x, y, 34, 301, 3) * liss(8, 30, d)); b, i = _bosquets(x, y); r = J.boise(x, y) * liss(66, 96, d); r = np.where((q == MONT) & (d < 210), 0, r); f = np.maximum(np.maximum(f, b), r); return (f, q, i) if tout else f
def sous_bois(x, y, d, u, o, n2):
    """la même chose pour le sol : des feuilles mortes jusque sous la lisière"""
    f = foret(x, y, d, u, o); k = d < 60
    if k.any(): f[k] = np.maximum(_bois(x[k], y[k], d[k], u[k], o[k], (-2.5, 2.), n2[k] * 4)[0], _bosquets(x[k], y[k])[0])
    return f


def _le_long(P, pas):
    """des points tous les « pas » mètres le long d'une ligne brisée"""
    P = np.asarray(P, float); s = np.r_[0, np.cumsum(np.hypot(*np.diff(P, axis=0).T))]; t = np.arange(0, s[-1] + .01, pas); return np.stack([np.interp(t, s, P[:, k]) for k in (0, 1)], 1)
def _ligne(sorte, L): return np.array(L, float) if sorte == "pays" else np.concatenate([J.pos(q[:, 0], q[:, 1]) for q in [_le_long(L, 1.)]])
def semer():
    """tous les arbres : {x, y, z, h (hauteur), sorte, teinte, graine, d, u, o}. Le hasard est attaché à la place : changer un endroit ne change pas les autres"""
    from japon_vert import Alea, nom_de
    L = []
    def noter(x, y, sorte, haut, teinte, graine=None): x, y = np.ravel(x).astype(float), np.ravel(y).astype(float); n = len(x); L.append((x, y, np.broadcast_to(np.asarray(haut, float), n).copy(), np.broadcast_to(sorte, n).copy(), np.broadcast_to(teinte, n).astype("U12").copy(), Alea(nom_de(x, y), 9).integers(0, 6) if graine is None else np.broadcast_to(graine, n).copy()))
    for pas, a, b in ((5.6, 0, 60), (7.4, 60, 130), (10.5, 130, 470), (13., 470, 1150)):
        X, Y = np.meshgrid(np.arange(-384, 784, pas), np.arange(-480, 700, pas)) if b < 1000 else np.meshgrid(np.arange(100, 1300, pas), np.arange(-900, 700, pas)); x, y = X.ravel(), Y.ravel(); g = Alea(nom_de(x, y), int(pas * 10)); x, y = x + g.uniform(-.42, .42) * pas, y + g.uniform(-.42, .42) * pas; d, u, o = J.place(x, y); k = (d > max(a, 4)) & (d <= b); x, y, d, u, o = (v[k] for v in (x, y, d, u, o)); m = len(x); g = Alea(nom_de(x, y), 3)
        f, q, bo = foret(x, y, d, u, o, True); z = J.sol(x, y); ep = (J.bruit(x, y, 120, 310, 2) + .0016 * (z - 60) + .10 * liss(20, 70, d) * (o > 0) > .10); r = g.uniform(0, 1); hh = np.where(ep, 11 + 6 * r, 8.5 + 5.5 * r) * (1. if b <= 130 else 1.12); w = g.random(); so = np.where(ep, 1, 0); te = np.where(ep, "epicea", np.select([w < .34, w < .62, w < .80], ["hetre", "clair", "chene"], "bleu")).astype("U12")
        pres = _bois(x, y, d, u, o, (-1.5, 1.5), 0 * x)[1] if b <= 60 else np.full(m, -1)
        for i, (nom, h0, h1) in [(i, (B[1], B[2], B[3])) for i, B in enumerate(K.BOIS)] + [(-2 - i, B[5:8]) for i, B in enumerate(K.BOSQUETS)]:   # un bois de la route, un bosquet : son propre mélange
            e = (q == i) & (d < 130) if i >= 0 else (bo == -2 - i) & (q < 0)
            if nom == "mont" or not e.any(): continue
            c = np.cumsum([p for *_, p in K.MELANGES[nom]]); j = np.minimum(np.searchsorted(c / c[-1], w[e]), len(c) - 1); so[e] = np.array([v[0] for v in K.MELANGES[nom]])[j]; te[e] = np.array([v[1] for v in K.MELANGES[nom]])[j]; hh[e] = h0 + (h1 - h0) * r[e]
        lis = np.zeros(m, bool)   # le premier rang : un peu plus bas
        for i, B in enumerate(K.BOIS): L_ = np.array(B[4], float).T; e = q == i; lis[e] = d[e] < np.interp(u[e], L_[0], L_[1]) + 7
        hh = np.where(lis, hh * g.uniform(.74, 1.), hh); k = (f > g.uniform(.25, .75)) & libre(x, y); noter(x[k], y[k], so[k], hh[k], te[k])
        if b > 60:   # le bocage : des haies le long des parcelles, un arbre de temps en temps
            i, e = J.parcelles(x, y); t = (f < .3) & (e < pas * .40) & (d > 84) & (J.bruit(x, y, 70, 320, 2) > -.22) & libre(x, y); gr = g.random() < (.34 if b < 1000 else .62); h1, h2 = g.uniform(6, 11.5), g.uniform(2.2, 3.8) * (1 if b < 1000 else 1.5); noter(x[t], y[t], np.where(gr, 0, 3)[t], np.where(gr, h1, h2)[t], np.where(gr, np.where(w < .5, "clair", "chene"), "buisson")[t])
    for c, nom, _, _, B in K.BOIS:   # la lisière : des buissons au pied des premiers arbres, plus clairs, qui cachent les troncs
        B = np.array(B, float).T; u = np.arange(B[0, 0], B[0, -1], 1.25); g = Alea(np.round(u * 4).astype(np.uint64) + np.uint64(50000 * (c + 2)), 4); lim = np.interp(u, B[0], B[1]); k = lim < 21; u, lim = u + g.uniform(-.6, .6), lim - .9 + g.uniform(-1.0, 1.7); h_ = g.uniform(.9, 2.3); cl, ga = g.random() < .5, g.random() < (.80 if nom not in ("bouleaux", "claire") else .55); x, y = J.pos(u, c * lim).T; k &= libre(x, y, 1.8) & ga; h_ = h_ * (1 + .8 * J.bruit(x, y, 6, 331, 2)); noter(x[k], y[k], 3, h_[k], np.where(cl, "clair", "buisson")[k])
    for a, b, c, o0, o1, seuil in K.BUISSONS:   # les prés : quelques buissons, par groupes
        g = Alea(np.arange(int((b - a) * 2.8)) + int(a) * 4096, 5); u, o_, h_, cl = g.uniform(a, b), g.uniform(o0, o1), g.uniform(.9, 2.), g.random() < .5; x, y = J.pos(u, c * o_).T; k = libre(x, y, 2.4) & (J.bruit(x, y, 17, 330, 2) > seuil) & (J.place(x, y)[0] > 7); noter(x[k], y[k], 3, (h_ * np.where(o_ < 18, .7, 1))[k], np.where(cl, "clair", "buisson")[k])
    for sorte, P, h_, pas in K.HAIES:   # les haies, et leurs arbres
        P = _ligne(sorte, P); q = _le_long(P, 1.05); g = Alea(nom_de(*q.T), 6); x, y = q[:, 0] + g.normal(0, .22), q[:, 1] + g.normal(0, .22); hh = h_ * g.uniform(.78, 1.22) * (1 + .5 * J.bruit(x, y, 9, 332, 2)); cl, ga = g.random(), g.random() < .94; k = libre(x, y, 1.7) & ga; noter(x[k], y[k], 3, hh[k], np.where(cl < .4, "clair", "buisson")[k])
        if pas: q = _le_long(P, pas)[0:]; g = Alea(nom_de(*q.T), 7); x, y = q[:, 0] + g.normal(0, 1.2), q[:, 1] + g.normal(0, 1.2); h2, cl = g.uniform(7, 11.5), g.random(); k = libre(x, y, 3.); noter(x[k], y[k], 0, h2[k], np.where(cl < .5, "chene", np.where(cl < .8, "clair", "hetre"))[k])
    for a, b, o_, pas, h_, te in K.RANGS: u = np.arange(a, b + .1, pas); x, y = J.pos(u, np.full(len(u), o_)).T; g = Alea(nom_de(x, y), 8); hh = h_ * g.uniform(.93, 1.07); k = libre(x, y, 2.4); noter(x[k], y[k], 0, hh[k], te)
    lg, pas, h0, h1 = K.RIVES   # les aulnes, le long du ruisseau ; pas contre le pont
    for n in ("EN", "ES"):
        R = J.RUBANS[n]; u = np.arange(7.5, min(R.N - 2, lg), pas)
        for c in (1, -1): g = Alea(np.arange(len(u)) + 1000 * (c + 2) + 9000 * (n == "EN"), 10); v = u + g.uniform(-1.8, 1.8); x, y = R.pos(v, c * g.uniform(3., 4.6)).T; hh, cl, ga = g.uniform(h0, h1), g.random(), g.random() < .80; k = libre(x, y, 1.4) & ga; noter(x[k], y[k], 0, hh[k], np.where(cl < .6, "clair", "chene")[k]); w = np.arange(4., min(R.N - 2, lg), 1.6); g = Alea(np.arange(len(w)) + 2000 * (c + 2) + 9000 * (n == "EN"), 11); x, y = R.pos(w, c * g.uniform(2.3, 4.2)).T; hh, cl, ga = g.uniform(.8, 1.9), g.random(), g.random() < .5; k = libre(x, y, .8) & ga; noter(x[k], y[k], 3, hh[k], np.where(cl < .5, "clair", "buisson")[k])
    m = len(POSES)
    for u_, o_, s_, h_, t_, gr in POSES: p = J.pos(float(u_), o_); noter([p[0]], [p[1]], s_, h_, t_, gr)
    x, y, haut, sorte, teinte, graine = (np.concatenate([l[i] for l in L]) for i in range(6)); d, u, o = J.place(x, y); z = J.sol(x, y); main = np.arange(len(x)) >= len(x) - m
    q = J.cKDTree(np.c_[x[-m:], y[-m:]]).query(np.c_[x, y])[0]; garde = main | (q > np.where(sorte == 3, 1.7, 4.0))   # autour d'un arbre posé à la main, la place est libre
    for a, b, c, h_, pente in K.VUES: q = np.flatnonzero((o * c > 0) & (d < 130) & (u > a) & (u < b) & ~main); garde[q] &= z[q] + haut[q] < J.alt(u[q]) + h_ - pente * d[q]   # la vue : rien ne monte devant
    e = J.PONT_; garde &= ~((u > e[0] - 5) & (u < e[1] + 5) & (d < 6.5))   # ni contre le parapet du pont
    ar = np.flatnonzero(garde & (sorte != 3)); t = J.cKDTree(np.c_[x[ar], y[ar]]); i, j = np.array(sorted(t.query_pairs(2.6))).reshape(-1, 2).T; garde[ar[np.maximum(i, j)[~main[ar[np.maximum(i, j)]]]]] = False   # jamais deux arbres l'un dans l'autre
    T = dict(x=x, y=y, z=z, h=haut, sorte=sorte, teinte=teinte, graine=graine, d=d, u=u, o=o); T = {k: v[garde] for k, v in T.items()}; k = T["d"] < 11.9; T["z"][k] = J.haut(T["x"][k], T["y"][k], T["u"][k], T["o"][k]); T["z"] = T["z"] - .15; return T


LARGE = {0: .32, 1: .165, 2: .17, 3: .5}   # le rayon de la cime, en part de la hauteur
CX, CY, CP, CNX, CNY = -390, -490, 2., 590, 600
def canopee(T):
    """le dessus des arbres, tous les 2 m : la hauteur de la cime (-99 : pas d'arbre)"""
    C = np.full((CNY, CNX), -99., "f4"); r_ = np.array([LARGE[s] for s in T["sorte"]]) * T["h"]; m = int(np.ceil(r_.max() / CP)) + 1; i0, j0 = np.round((T["x"] - CX) / CP).astype(int), np.round((T["y"] - CY) / CP).astype(int)
    for a in range(-m, m + 1):
        for b in range(-m, m + 1):
            i, j = i0 + a, j0 + b; e = np.hypot(CX + i * CP - T["x"], CY + j * CP - T["y"]) / np.maximum(r_, .8); k = (e < 1) & (i >= 0) & (j >= 0) & (i < CNX) & (j < CNY); s = T["sorte"][k]; H = T["z"][k] + T["h"][k] * np.where(s == 1, 1 - .8 * e[k], .62 + .33 * np.sqrt(1 - e[k] ** 2)); np.maximum.at(C, (j[k], i[k]), H)
    return C
def lire_canopee(C, x, y): return map_coordinates(C, [(np.asarray(y) - CY) / CP, (np.asarray(x) - CX) / CP], order=1, mode="constant", cval=-99.)
def voile(C, x, y, z, loin=(3.5, 6.5, 10.5, 16, 24, 34)):
    """la part de soleil qui passe entre les arbres voisins, en un point (x, y) à la hauteur z ; au couchant, le soleil est bas : ils cachent de plus loin, les collines aussi"""
    s = J.SOLEIL / np.hypot(*J.SOLEIL[:2]); v = np.ones(np.shape(x)); bas = J.SOLEIL is J.SOIR
    for l in (*loin, *((44, 58, 76) if bas else ())): v *= 1 - .40 * liss(-1.2, 2.2, lire_canopee(C, x + s[0] * l, y + s[1] * l) - (z + s[2] * l))
    for l in (25, 50, 85, 130, 190, 270, 380, 520) if bas else (): v *= 1 - liss(-1.5, 3., J.sol(x + s[0] * l, y + s[1] * l) - (z + s[2] * l))
    return v * (1 - .66 * J.nuage(x, y))
