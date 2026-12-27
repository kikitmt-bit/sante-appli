"""Le petit col repeint, ce qui pousse : où sont les arbres et les buissons. Semé une seule fois pour tout le pays.
À gauche de la montée, la hêtraie du mont, jamais à moins de 8 m de la route ; à droite, un pré ouvert et ses bouleaux, puis des haies et des bosquets : rien ne dépasse devant le puy de Dôme."""
import numpy as np
from scipy.ndimage import map_coordinates
import col_pays as J
from col_pays import N, liss

SORTES = ["feuillu", "epicea", "bouleau", "buisson"]
# posés à la main : le mètre, l'écart, la sorte, la hauteur, la teinte
POSES = [(695.4, -6.6, 0, 8.6, "hetre", 1), (701.6, -13.2, 0, 15.5, "clair", 3), (690., -9.6, 0, 11.5, "hetre", 4), (683., -7.6, 0, 11., "hetre", 2),   # derrière nous, à droite : leur ombre passe sur la route, eux restent hors de l'image
         (719., -16.2, 2, 8.2, "bouleau", 0), (720.8, -21.4, 2, 9.8, "bouleau", 1), (744., -24.5, 2, 11.2, "bouleau", 2), (746.4, -26.6, 2, 9.2, "bouleau", 4),   # les bouleaux du pré, à leur place d'aujourd'hui
        
         (707.6, 10.8, 3, 5.4, "hetre", 2), (712.4, 9.9, 3, 4.4, "clair", 0), (717.6, 11.2, 3, 6.2, "hetre", 4), (723.4, 10.3, 3, 5.0, "clair", 5), (729.6, 11.4, 3, 6.4, "chene", 3), (736., 10.6, 3, 5.2, "hetre", 1), (743.5, 11.6, 3, 6.0, "clair", 2), (751.5, 12.4, 3, 5.6, "hetre", 0), (703., 11.6, 3, 5.6, "chene", 1),   # la lisière : de petits arbres, feuillus jusqu'au pied
         (720.4, 14.6, 0, 15., "hetre", 2), (732.8, 15.4, 0, 14.5, "hetre", 4), (711., 15.2, 0, 14., "chene", 1), (747., 15.6, 0, 13.5, "chene", 5), (758., 16.4, 0, 14., "hetre", 3),
         (778., -15.5, 1, 9.5, "epicea", 0), (782.5, -18.5, 1, 11.5, "epicea", 2), (787., -14.5, 1, 8., "epicea", 3), (771., -24., 1, 12., "epicea", 1), (776., -28., 1, 10., "epicea", 5), (752., -33., 1, 12.5, "epicea", 4), (757., -37., 1, 11., "epicea", 0)]   # les petits sapins, en contrebas du virage, comme aujourd'hui
def libre(x, y, marge=3.2):
    """ni sur une autre route, ni sur un chemin, ni dans le ruisseau"""
    e = np.min([l.bord(np.asarray(x), -np.asarray(y))[0] for l in J.LIGNES], 0); return e > marge
def foret(x, y, d, u, o):
    """1 dans le bois, 0 dehors, partout"""
    n = J.bruit(x, y, 34, 301, 3); mont = liss(-1.5, 1.5, d - J.ouvert(u, o) + 7 * n * liss(8, 30, d)) * (1 - liss(.16, .22, J.bruit(x, y, 95, 302, 2)) * liss(60, 90, d)); reste = J.boise(x, y) * liss(66, 96, d)
    k = (o > 0) & (u > 560) & (u < 900); return np.where(k & (d < 210), np.maximum(mont, 0), np.maximum(reste, np.where(k, mont, 0)))


def semer():
    """tous les arbres : {x, y, z, h (hauteur), sorte, teinte, graine, d, u, o}"""
    L = []; g = np.random.default_rng(12)
    def noter(x, y, sorte, haut, teinte, graine=None): x, y = np.ravel(x), np.ravel(y); n = len(x); L.append((x, y, np.broadcast_to(np.asarray(haut, float), n).copy(), np.broadcast_to(sorte, n).copy(), np.broadcast_to(teinte, n).astype("U12").copy(), g.integers(0, 6, n) if graine is None else np.broadcast_to(graine, n).copy()))
    for pas, a, b in ((5.6, 0, 60), (7.4, 60, 130), (10.5, 130, 470), (13., 470, 1150)):
        X, Y = np.meshgrid(np.arange(-384, 784, pas), np.arange(-480, 700, pas)) if b < 1000 else np.meshgrid(np.arange(100, 1300, pas), np.arange(-900, 700, pas)); x, y = X.ravel() + g.uniform(-.42, .42, X.size) * pas, Y.ravel() + g.uniform(-.42, .42, X.size) * pas; d, u, o = J.place(x, y); k = (d > max(a, 4)) & (d <= b); x, y, d, u, o = (v[k] for v in (x, y, d, u, o)); m = len(x)
        f = foret(x, y, d, u, o); z = J.sol(x, y); ep = (J.bruit(x, y, 120, 310, 2) + .0016 * (z - 60) + .10 * liss(20, 70, d) * (o > 0) > .10); hh = np.where(ep, g.uniform(11, 17, m), g.uniform(8.5, 14, m)) * (1. if b <= 130 else 1.12); lis = d < J.ouvert(u, o) + 7; hh = np.where(lis & (o > 0), hh * g.uniform(.72, 1., m), hh)
        k = (f > g.uniform(.25, .75, m)) & libre(x, y); w = g.random(m); noter(x[k], y[k], np.where(ep, 1, 0)[k], hh[k], np.where(ep, "epicea", np.select([w < .34, w < .62, w < .80], ["hetre", "clair", "chene"], "bleu"))[k])
        if b > 60:   # le bocage : des haies le long des parcelles, un arbre de temps en temps
            i, e = J.parcelles(x, y); q = (f < .3) & (e < pas * .40) & (d > 84) & (J.bruit(x, y, 70, 320, 2) > -.22) & libre(x, y); gr = g.random(m) < (.34 if b < 1000 else .62); noter(x[q], y[q], np.where(gr, 0, 3)[q], np.where(gr, g.uniform(6, 11.5, m), g.uniform(2.2, 3.8, m) * (1 if b < 1000 else 1.5))[q], np.where(gr, np.where(w < .5, "clair", "chene"), "buisson")[q])
    # la lisière : des buissons au pied des premiers arbres, plus clairs, qui cachent les troncs
    u = np.arange(560, 900, 1.25); u = u + g.uniform(-.6, .6, len(u)); lim = J.ouvert(u, np.ones(len(u))); a = lim - .9 + g.uniform(-1.0, 1.7, len(u)); x, y = J.pos(u, a).T; k = libre(x, y) & (g.random(len(u)) < .80); noter(x[k], y[k], 3, (g.uniform(.9, 2.3, len(u)) * (1 + .8 * J.bruit(x, y, 6, 331, 2)))[k], np.where(g.random(len(u)) < .5, "clair", "buisson")[k])
    # le pré de droite : quelques buissons, par groupes
    m = 900; u = g.uniform(640, 960, m); a = g.uniform(9, 82, m); x, y = J.pos(u, -a).T; k = libre(x, y) & (J.bruit(x, y, 17, 330, 2) > .17) & (J.place(x, y)[0] > 8.5); noter(x[k], y[k], 3, g.uniform(.9, 2.0, m)[k] * np.where(a[k] < 18, .7, 1), np.where(g.random(m) < .5, "clair", "buisson")[k])
    for u_, o_, s_, h_, t_, gr in POSES: p = J.pos(float(u_), o_); noter([p[0]], [p[1]], s_, h_, t_, gr)
    x, y, haut, sorte, teinte, graine = (np.concatenate([l[i] for l in L]) for i in range(6)); d, u, o = J.place(x, y); z = J.sol(x, y)
    n = len(POSES); q = J.cKDTree(np.c_[x[-n:], y[-n:]]).query(np.c_[x, y])[0]; garde = (np.arange(len(x)) >= len(x) - n) | (q > np.where(sorte == 3, 1.7, 4.0))   # autour d'un arbre posé à la main, la place est libre
    q = np.flatnonzero((o < 0) & (d < 130) & (u > 640) & (u < 930) & (np.arange(len(x)) < len(x) - n)); garde[q] &= z[q] + haut[q] < J.alt(u[q]) + 1.2 - .035 * d[q]   # la vue : à droite, rien ne monte devant la vallée
    T = dict(x=x, y=y, z=z, h=haut, sorte=sorte, teinte=teinte, graine=graine, d=d, u=u, o=o); T = {k: v[garde] for k, v in T.items()}; k = T["d"] < 11.9; T["z"][k] = J.bande(T["u"][k], T["o"][k]); T["z"] = T["z"] - .15; return T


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
    """la part de soleil qui passe entre les arbres voisins, en un point (x, y) à la hauteur z"""
    s = J.SOLEIL / np.hypot(*J.SOLEIL[:2]); v = np.ones(np.shape(x))
    for l in loin: v *= 1 - .40 * liss(-1.2, 2.2, lire_canopee(C, x + s[0] * l, y + s[1] * l) - (z + s[2] * l))
    return v * (1 - .66 * J.nuage(x, y))
