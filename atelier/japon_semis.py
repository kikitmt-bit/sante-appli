"""Le parcours japonais, ce qui pousse : où sont les arbres, les buissons, les fleurs et l'herbe. Tout est semé une seule fois pour tout le pays ; chaque morceau du décor y prend ce qui le concerne."""
import numpy as np
from scipy.ndimage import map_coordinates, maximum_filter
import japon_the as TH, japon_pays as J
from japon_pays import AR, L1, L2, LA, N, PN, PO, R, RA, SO, SV, TU, VI, VT, liss

SORTES = ["feuillu", "cedre", "erable", "pin", "bambou", "buisson"]
LARGE = {0: .30, 1: .165, 2: .42, 3: .3, 4: .10, 5: .5}   # le rayon de la cime, en part de la hauteur
_U = [0, 250, 262, 480, 500, 1900, 1915, 2195, 2210, 2600, 2620, L1 + 18, L1 + 33, L2 - 11, L2 + 4, PO - 78, PO - 68, PO + 42, PO + 52, TU, SO + 62, N]; _D = [46, 46, 11, 9, 7, 8, 110, 105, 80, 70, 12, 12, 60, 60, 11, 10, 12, 12, 7.5, 6.8, 9, 8.5]
_V = [0, 470, 490, 1880, 1930, 2230, 2240, 2640, 2660, L1 + 23, L1 + 38, L2 - 11, L2 + 9, L2 + 24, RA - 11, RA + 4, TU, SO + 12, N]; _E = [90, 90, 30, 30, 400, 400, 400, 300, 14, 10, 8, 8, 8, 170, 170, 6.8, 6.8, 400, 400]
RIVE = ((292, 6.4, 2, 8.2, "erable"), (314, 9.5, 3, 9.0, "pin"), (347, 7.2, 0, 11.0, "clair"), (356, 11.5, 0, 8.5, "bleu"), (398, 6.8, 3, 10.0, "pin"), (409, 9.2, 3, 8.2, "pin"), (447, 6.0, 2, 8.8, "erable"), (458, 5.9, 0, 9.5, "clair"),
    (4247, 8.6, 0, 9.0, "clair"), (4272, 9.4, 2, 8.0, "erable"), (4303, 8.8, 0, 10.0, "bleu"), (4474, 7.6, 3, 9.5, "pin"), (4486, 11.0, 3, 8.0, "pin"), (4522, 6.8, 0, 10.0, "clair"), (4561, 6.4, 2, 8.4, "erable"), (4588, 6.6, 3, 9.5, "pin"), (4612, 6.2, 0, 9.0, "clair"),
    (1254, 7.4, 3, 9.0, "pin"), (1288, 7.0, 2, 8.4, "erable"), (1332, 7.6, 0, 10.0, "clair"), (1341, 11.0, 0, 8.0, "bleu"), (1384, 7.2, 3, 9.5, "pin"), (1906, 8.4, 0, 12.0, "clair"),
    (2646, 7.8, 2, 9.5, "erable"), (2694, 8.4, 0, 12.0, "clair"), (2838, -7.8, 3, 11.0, "pin"), (2912, -8.0, 2, 11.0, "erable"), (2958, -8.6, 3, 11.0, "pin"), (3112, -7.8, 0, 12.0, "clair"), (3150, -7.4, 3, 11.0, "pin"), (3196, -7.6, 2, 10.0, "erable"),
    (3276, 8.2, 2, 9.5, "erable"), (3306, 9.0, 0, 11.0, "clair"), (3566, 7.6, 3, 11.0, "pin"), (3618, 8.0, 0, 12.0, "clair"), (3652, 7.4, 2, 10.5, "erable"), (3676, 8.2, 3, 10.5, "pin"))
ROUGES = (742, 872, 1006, 1118)   # l'ancienne route : quatre érables rouges, un à la fois (25/12) ; ils le sont tout l'été
def ouvert(u, o):
    """jusqu'où le pays est dégagé, de ce côté de la route"""
    return np.where(o > 0, np.interp(u, _V, _E), np.interp(u, _U, _D))


def libre(x, y, u, o, d, z, haut, places):
    """là où un arbre a le droit d'être : ni dans l'eau, ni sur la route, ni sur une maison, ni devant une vue"""
    eb, eh = J.eau(x, y); bon = ((eb < -3.5) | (x < -820)) & ((eh < -3.5) | (x > -820)); la, al = J.le_long(x, y); bon &= ~((np.abs(al) < 4.6) & (la > -9) & (la < 58)) & ~((np.abs(al) < 13) & (la > 34) & (la < 58))
    for X, Y, r_ in places: bon &= np.hypot(x - X, y - Y) > r_
    for q in (PO - 60, PO - 48, PO - 22, PO + 8):   # la vue du portail : rien ne dépasse entre la route, le village et le lac
        v = ((x - J.P[q][0]) + 1j * (y - J.P[q][1])) / (J.TA[q][0] + 1j * J.TA[q][1]); a, L = np.angle(v), np.abs(v); bon &= ~((a > .09) & (a < 1.25) & (L < 470) & (z + haut > J.h[q] + 2.3 - .125 * L))
    b = R["belvedere"]
    for q in (b - 25, b + 10, b + 40):
        v = ((x - J.P[q][0]) + 1j * (y - J.P[q][1])) / (J.TA[q][0] + 1j * J.TA[q][1]); a, L = -np.angle(v), np.abs(v); bon &= ~((a > .3) & (a < 2.3) & (L < 520) & (z + haut > J.h[q] + 1.9 - .085 * L))
    return bon


def semer(places):
    """tous les arbres : {x, y, z, h (hauteur), sorte, teinte, graine, d, u, o}"""
    L = []; g = np.random.default_rng(12)
    def noter(x, y, sorte, haut, teinte, graine=None): x, y = np.ravel(x), np.ravel(y); n = len(x); L.append((x, y, np.broadcast_to(np.asarray(haut, float), n).copy(), np.broadcast_to(sorte, n).copy(), np.broadcast_to(teinte, n).copy(), g.integers(0, 6, n) if graine is None else np.broadcast_to(graine, n).copy()))
    for pas, a, b in ((6.4, 0, 60), (7.6, 60, 130), (10.5, 130, 420), (17, 420, 1250)):
        X, Y = np.meshgrid(np.arange(-3000, 2300, pas), np.arange(-2300, 1800, pas)); x, y = X.ravel() + g.uniform(-.42, .42, X.size) * pas, Y.ravel() + g.uniform(-.42, .42, X.size) * pas; d, u, o = J.place(x, y); k = (d > max(a, 4)) & (d <= b); x, y, d, u, o = (v[k] for v in (x, y, d, u, o))
        ced = ((u > 2640) & (u < SO - 100) & (d < 150) & (J.bruit(x, y, 45, 8, 2) > -.16)) | ((u > PO - 66) & (u < RA + 8) & (o < 0) & (d < 95)) | (J.bruit(x, y, 210, 12, 2) > .10); gros = 1. if b <= 130 else 1.2 if b <= 420 else 1.75; hh = np.where(ced, g.uniform(11, 17.5, len(x)), g.uniform(6.2, 10.5, len(x))) * gros; z = J.sol(x, y)
        tun = ((u > TU + 2) & (u < SO - 2)) | (np.abs(u - R["vieux tunnel"]) < 21); lim = ouvert(u, o); k = libre(x, y, u, o, d, z, hh, places) & ((d > lim) | (tun & (d > 8.5))) & ~((u > 1428) & (u < 1662) & (d < 24)) & (J.riziere(x, y, d, u, o) < .1) & ~TH.dedans(d, u, o)
        pre = (d < lim + 9) & ~tun; hh = np.where(pre & ced, hh * g.uniform(.6, .95, len(x)), hh); noter(x[k], y[k], np.where(ced, 1, 0)[k], hh[k], np.where(ced, "cedre", np.select([(w := g.random(len(x))) < .32, w < .60], ["clair", "bleu"], "feuillu"))[k])
        if b <= 130: bas = g.uniform(1.3, 2.6, len(x)); k2 = ~k & (d > lim) & ~tun & libre(x, y, u, o, d, z, bas, places) & ~((u > 1428) & (u < 1662) & (d < 24)) & (J.riziere(x, y, d, u, o) < .1) & ~TH.dedans(d, u, o); noter(x[k2], y[k2], 5, bas[k2], np.where(g.random(len(x)) < .4, "clair", "buisson")[k2])   # là où un arbre cacherait une vue : des buissons
    # au-dessus des tunnels : la forêt continue
    x, y = g.uniform(-14, 14, 900), None; u = np.r_[g.uniform(TU + 9, SO - 9, 700), g.uniform(VT[0] + 7, VT[1] - 7, 200)]; o = g.uniform(-8.6, 8.6, 900); q = J.pos(u, o); x, y = q.T; z = J.sol(x, y); k = (z > J.alt(u) + 8.5) & (g.random(900) < .30); ced = g.random(900) < .6; hh = np.where(ced, g.uniform(9, 14, 900), g.uniform(6, 9, 900)); noter(x[k], y[k], np.where(ced, 1, 0)[k], hh[k], np.where(ced, "cedre", "feuillu")[k])
    m = 1500; a = g.uniform(1.5, 26, m); q = g.integers(0, 4, m); u = np.array([TU, SO, *VT])[q] + np.array([1, -1, 1, -1])[q] * a; o = g.uniform(-12.5, 12.5, m); x, y = J.pos(u, o).T; z = J.sol(x, y); haut = z - J.alt(u); arbre_ = g.random(m) < .42; ced = arbre_ & (g.random(m) < .5); hh = np.where(ced, g.uniform(7, 12, m), np.where(arbre_, g.uniform(4.5, 7.5, m), g.uniform(1.4, 3.0, m)))   # et la pente juste au-dessus des bouches : touffue, on ne voit pas la terre
    k = (haut > np.where(arbre_, 9., 7.2)) & (J.place(x, y)[0] < 12.4) & (g.random(m) < np.where(arbre_, .34, .55)); noter(x[k], y[k], np.where(ced, 1, np.where(arbre_, 0, 5))[k], hh[k], np.where(ced, "cedre", np.where(arbre_, "feuillu", "buisson"))[k])
    g2 = np.random.default_rng(77); m = 420; q = g2.integers(0, 2, m); a = .8 + 17 * g2.random(m) ** 1.5; u = np.where(q, SO - a, TU + a); o = g2.uniform(-10.5, 10.5, m); x, y = J.pos(u, o).T; haut = J.sol(x, y) - J.alt(u); grand_ = g2.random(m) < .22; ced = grand_ & (g2.random(m) < .6); hh = np.where(ced, g2.uniform(6, 10, m), np.where(grand_, g2.uniform(4, 6.5, m), g2.uniform(1.5, 3.2, m)))   # le grand tunnel, dont la pente est plus raide : serré
    k = haut > np.where(grand_, 9., 5.6); noter(x[k], y[k], np.where(ced, 1, np.where(grand_, 0, 5))[k], hh[k], np.where(ced, "cedre", np.where(grand_, "feuillu", np.where(g2.random(m) < .4, "clair", "buisson")))[k])
    # la lisière : des buissons au pied des premiers arbres, plus clairs, qui cachent les troncs
    u = np.repeat(np.arange(0, N - 1, 2.3), 2); o = np.tile([1, -1], len(u) // 2); u = u + g.uniform(-1, 1, len(u)); lim = ouvert(u, o); k = lim < 60; u, o, lim = u[k], o[k], lim[k]; a = lim - .6 + g.uniform(-1.2, 1.6, len(u)); q = J.pos(u, o * a); x, y = q.T; d = J.place(x, y)[0]; z = J.sol(x, y); hh = g.uniform(1.1, 2.7, len(u)) * np.clip((a - 3.6) / 3.4, .45, 1)
    k = libre(x, y, u, o, d, z, hh, places) & (d > 4.7) & (g.random(len(u)) < .8) & ~((u > TU - 6) & (u < SO + 4)) & (np.abs(u - R["vieux tunnel"]) > 27) & ~((u > 1428) & (u < 1662)) & (np.abs(u - PN) > 14) & ~TH.dedans(d, u, o); noter(x[k], y[k], 5, hh[k], np.where(g.random(len(u)) < .5, "clair", "buisson")[k])
    # des arbres seuls dans les prés, des buissons sur les talus ouverts
    x, y = g.uniform(-1000, 1500, 9000), g.uniform(-420, 900, 9000); d, u, o = J.place(x, y); z = J.sol(x, y); hh = np.where(g.random(9000) < .4, g.uniform(4.5, 8.5, 9000), g.uniform(1.2, 2.6, 9000)); lim = ouvert(u, o); k = (d < lim) & (d > 10) & (d < 330) & (lim > 40) & libre(x, y, u, o, d, z, hh, places) & (J.riziere(x, y, d, u, o) < .1) & ~TH.dedans(d, u, o) & (J.bruit(x, y, 55, 77, 2) > .04); noter(x[k], y[k], np.where(hh > 3, 0, 5)[k], hh[k], np.where(g.random(9000) < .5, "clair", "feuillu")[k])
    # les talus raides sous la route : couverts de buissons, puis d'arbres là où ils ne cachent rien
    m = 60000; u = g.uniform(1660, N - 3, m); o = np.where(g.random(m) < .5, 1, -1) * g.uniform(5.4, 62, m); x, y = J.pos(u, o).T; d, u, o = J.place(x, y); z = J.sol(x, y); pe = np.hypot(J.sol(x + 2, y) - J.sol(x - 2, y), J.sol(x, y + 2) - J.sol(x, y - 2)) / 4; q = d > 26; hh = np.where(q & (g.random(m) < .6), g.uniform(4.5, 8.5, m), g.uniform(.9, 2.3, m)); lim = ouvert(u, o); pied = np.where(o > 0, J.mur(u, 1)[0] + (J.mur(u, 1)[1] > .1) * 1.2, J.mur(u, -1)[0] + (J.mur(u, -1)[1] > .1) * 1.2)
    k = (pe > .40) & (d > np.maximum(5.4, pied)) & (d < lim) & (g.random(m) < np.where(q, .16, .34)) & libre(x, y, u, o, d, z, np.where(d < 9, hh * .6, hh), places) & ~((u > TU - 6) & (u < SO + 4)) & ~TH.dedans(d, u, o); noter(x[k], y[k], np.where(hh > 3, 0, 5)[k], hh[k], np.where(g.random(m) < .5, "clair", "buisson")[k])
    q = J.pos(PO - 31., 14.); noter([q[0]], [q[1]], 0, 13.5, "feuillu", 2); q = J.pos(PO - 92., 11.); noter([q[0]], [q[1]], 0, 11, "clair", 4)   # au portail, le grand arbre de gauche
    # posés à la main : érables au-dessus de l'ancienne route, pins au bord du lac d'en haut
    def rang(a, b, o, pas, s, haut, teinte):
        q = a
        while q < b:
            p = J.pos(q, o + g.uniform(-.8, .8)); e, _ = J.eau_ici(p[0], p[1])
            if e < .5 and not any(np.hypot(p[0] - X, p[1] - Y) < r_ for X, Y, r_ in places): noter([p[0]], [p[1]], s, haut * g.uniform(.8, 1.08), teinte)
            q += pas * g.uniform(.7, 1.4)
    rang(492, 562, -6.2, 15, 2, 8.6, "erable"); rang(640, 1190, -5.9, 13.5, 2, 9., "erable"); rang(1670, 1860, 7.6, 26, 3, 8.5, "pin"); rang(AR - 572, AR - 42, 6.4, 34, 3, 9, "pin"); rang(130, 240, -9.5, 16, 2, 5.5, "erable"); rang(2120, 2190, -8.5, 26, 2, 6.5, "erable")
    u = np.repeat(np.arange(1434, 1656, 1.1), 14); m = len(u); o = np.tile([-4.9, -6.2, -7.8, -9.8, -12, -14.5, -17.5, -21, 4.8, 6., 7.6, 9.5, 12., 15.], m // 14) + g.uniform(-.8, .8, m); q = J.pos(u + g.uniform(-1, 1, m), o); e, _ = J.eau_ici(*q.T); d = J.place(*q.T)[0]; k = (e < -.6) & (d > 4.5) & (g.random(m) < .62); noter(q[k, 0], q[k, 1], 4, g.uniform(10.5, 14.5, k.sum()), "bambou")   # le passage dans les bambous
    # sur la rive, au soleil : le soleil est à gauche, assez bas ; leur ombre traverse la route (25/12). Entre eux, toujours une fenêtre sur le lac et sur la grande montagne
    for u_, o_, s_, h_, t_ in RIVE:
        p = J.pos(float(u_), o_); assert not any(np.hypot(p[0] - X, p[1] - Y) < r_ for X, Y, r_ in places) and J.eau_ici(p[0], p[1])[0] < .5, ("un arbre dans l'eau ou dans une maison", u_); noter([p[0]], [p[1]], s_, h_, t_, int(u_) % 6)
    x, y, haut, sorte, teinte, graine = (np.concatenate([l[i] for l in L]) for i in range(6)); d, u, o = J.place(x, y); e = np.flatnonzero((teinte == "erable") & (u > 660) & (u < 1180) & (o < 0) & (d < 8)); teinte = teinte.astype("U12"); teinte[[e[np.abs(u[e] - q).argmin()] for q in ROUGES]] = "rouge"; T = dict(x=x, y=y, z=hauteur_pied(x, y, d, u, o), h=haut, sorte=sorte, teinte=teinte, graine=graine, d=d, u=u, o=o)
    # un buisson planté dans un cèdre, dont les branches descendent jusqu'au sol : on n'en voyait qu'une boule claire, suspendue dans le noir (1 344 m, 30/12)
    from scipy.spatial import cKDTree
    c, b = np.flatnonzero((sorte == 1) & (d < 90)), np.flatnonzero((sorte == 5) & (d < 90)); e, i = cKDTree(np.c_[x[c], y[c]]).query(np.c_[x[b], y[b]], distance_upper_bound=6.); k = np.zeros(len(b), bool); v = np.isfinite(e); k[v] = e[v] < LARGE[1] * haut[c[i[v]]] + .30 * haut[b[v]]; garde = np.ones(len(x), bool); garde[b[k]] = False; return {q: w[garde] for q, w in T.items()}
def hauteur_pied(x, y, d, u, o): z = J.sol(x, y); k = (d < 11.9) & ~J.couvert(u); z[k] = J.bande(u[k], o[k]); return z - .15


CX, CY, CP, CNX, CNY = -2700, -2000, 2.5, 1920, 1400
def canopee(T):
    """le dessus des arbres, tous les 2,5 m : la hauteur de la cime au-dessus du niveau zéro (0 : pas d'arbre)"""
    C = np.zeros((CNY, CNX), "f4"); r_ = np.array([LARGE[s] for s in T["sorte"]]) * T["h"]; m = int(np.ceil(r_.max() / CP)) + 1; i0, j0 = np.round((T["x"] - CX) / CP).astype(int), np.round((T["y"] - CY) / CP).astype(int)
    for a in range(-m, m + 1):
        for b in range(-m, m + 1):
            i, j = i0 + a, j0 + b; e = np.hypot(CX + i * CP - T["x"], CY + j * CP - T["y"]) / np.maximum(r_, .8); k = (e < 1) & (i >= 0) & (j >= 0) & (i < CNX) & (j < CNY); s = T["sorte"][k]; H = T["z"][k] + T["h"][k] * np.where(s == 1, 1 - .8 * e[k], .62 + .33 * np.sqrt(1 - e[k] ** 2)); np.maximum.at(C, (j[k], i[k]), H)
    return C
def lire_canopee(C, x, y): return map_coordinates(C, [(np.asarray(y) - CY) / CP, (np.asarray(x) - CX) / CP], order=1, mode="constant")
def voile(C, x, y, z, loin=(3.5, 6.5, 10.5, 16, 24, 34)):
    """la part de soleil qui passe entre les arbres voisins, en un point (x, y) à la hauteur z"""
    s = J.SOLEIL / np.hypot(*J.SOLEIL[:2]); v = np.ones(np.shape(x))
    for L in loin: v *= 1 - .40 * liss(-1.2, 2.2, lire_canopee(C, x + s[0] * L, y + s[1] * L) - (z + s[2] * L))
    return v
