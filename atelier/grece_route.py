"""Au bord de la route : les murets blancs, leur dessus rond (à la place des glissières et des bornes, comme là-bas), les murs de pierres sèches des vignes et des lacets, la grande volée de marches du port."""
import numpy as np
from grece_formes import Bati, O, S, Y, un
from grece_maisons import *
from grece_trace import PLACES, demi, droite, polygone, tirer
from relief import lisse

PIERRES = V(.70, .61, .52)


def alleger(P, tol=.03, pas=4.2):
    """les points utiles d'une ligne (n, 3) serrée : jamais plus de « pas » mètres entre deux"""
    garde = [0]; i = 0
    while i < len(P) - 1:
        j = i + 1
        for k in range(i + 1, len(P)):
            q = P[i:k + 1]; d = q[-1] - q[0]; l = np.linalg.norm(d)
            if l > pas or np.linalg.norm(q - q[0] - np.outer((q - q[0]) @ d / max(l * l, 1e-9), d), axis=1).max() > tol: break
            j = k
        garde.append(j); i = j
    return np.array(garde)


def muret(v, P, haut=.78, large=.36, ton=BLANC, bouts=(1, 1), pied=.35, rond=.09, troncon=26., pierre=False, bas=None, tons=None, fuite=(0, 0)):
    """un muret le long de P (n, 3) : y = la hauteur de ce qu'il borde ; son pied suit le sol des deux côtés ; fuite : sur combien de mètres chaque bout descend au sol, jusque sous le plus bas de ses deux côtés (sur un talus, il y restait une marche coupée net)"""
    P = np.array(P, float); w = un(np.gradient(P[:, [0, 2]], axis=0)); N = np.c_[-w[:, 1], w[:, 0]]; u = np.r_[0, np.cumsum(np.hypot(*np.diff(P[:, [0, 2]], axis=0).T))]; e = large / 2
    B = [np.minimum(v.sol(P[:, [0, 2]] + N * e * c * 1.1), P[:, 1]) - pied if bas is None else np.broadcast_to(np.asarray(bas, float), len(P)) for c in (1, -1)]; r = np.ones(len(P))
    for d, f in zip((u, u[-1] - u), fuite): r = r * lisse(-.05, f, d) if f else r
    fond = P[:, 1] - .14 if bas is not None else np.minimum(np.minimum(*B) + pied - .10, P[:, 1] - .14); dessus = (P[:, 1] + haut) * r + fond * (1 - r); k = alleger(np.c_[P[:, 0], dessus, P[:, 2]]); n = max(1, int(round(u[-1] / troncon))); coupe = [k[np.abs(u[k] - u[-1] * i / n).argmin()] for i in range(n + 1)]
    for a, c in zip(coupe, coupe[1:]):
        K = k[(k >= a) & (k <= c)]
        if len(K) < 2: continue
        m = K[len(K) // 2]; b = v.poser((0, 0), (1, 0), P[m, [0, 2]]); b.muret = True; T = dessus[K]; profil = [(e, B[0][K]), (e, T - rond), (0, T), (-e, T - rond), (-e, B[1][K])]
        if pierre: profil = [(e, B[0][K]), (e, T), (-e, T), (-e, B[1][K])]
        G = np.stack([np.c_[P[K, 0] + N[K, 0] * o, y, P[K, 2] + N[K, 1] * o] for o, y in profil], 1)
        if pierre: panneaux(b, G, u[K], PIERRE if tons is None else tons)
        else: b.grille(G, ton)
        for q, c_, fait in ((K[0], -1, a == coupe[0] and bouts[0]), (K[-1], 1, c == coupe[-1] and bouts[1])):
            if fait: i = 0 if c_ < 0 else -1; F = G[i]; d = np.array([w[q, 0], 0, w[q, 1]]) * c_; h = np.cross(Y, d); o0 = F.mean(0) * [1, 0, 1]; b.plan(o0, h, Y, np.c_[(F - o0) @ h, F[:, 1]], ton) if not pierre else b.carreler(o0, h, Y, np.c_[(F - o0) @ h, F[:, 1]], "pierre", PIERRE if tons is None else tons)


def panneaux(b, G, u, tons=PIERRE):
    """un mur de pierres : le dessin se suit d'un panneau à l'autre"""
    import motifs
    l, h = motifs.MOTIFS["pierre"][4:6]; u = np.asarray(u, float); k = [np.linspace(p, q, max(1, int(np.ceil((q - p) / l - 1e-6))) + 1)[:-1] for p, q in zip(u, u[1:])]   # un panneau plus long que le dessin se coupe : il débordait sur le dessin d'à côté, un filet clair au bout du panneau
    k = np.r_[np.concatenate(k), u[-1]]; i = np.clip(np.searchsorted(u, k, side="right") - 1, 0, len(u) - 2); w = ((k - u[i]) / np.maximum(u[i + 1] - u[i], 1e-9))[:, None, None]; G, u = G[i] * (1 - w) + G[i + 1] * w, k
    for j in range(G.shape[1] - 1):
        for i in range(len(G) - 1):
            Q = np.array([G[i, j], G[i + 1, j], G[i + 1, j + 1], G[i, j + 1]]); n = un(np.cross(Q[1] - Q[0], Q[3] - Q[0])); u0, u1 = u[i], u[i + 1]; base = np.floor(u0 / l) * l; a = np.array([u0 - base, u1 - base])
            if a[1] > l: a = a - (a[1] - l)
            v0 = .4 * j; rangs = max(1, int(np.ceil(max(np.linalg.norm(Q[3] - Q[0]), np.linalg.norm(Q[2] - Q[1])) / (h - v0 - .05)))); G0, G1 = Q[:2], Q[[3, 2]]
            for r in range(rangs):   # un mur plus haut que le dessin : le dessin recommence, du haut vers le bas
                q = np.r_[G1 + (G0 - G1) * (r + 1) / rangs, (G1 + (G0 - G1) * r / rangs)[::-1]]; H = np.linalg.norm(q[3] - q[0]), np.linalg.norm(q[2] - q[1]); U = motifs.place("pierre", np.array([(a[0], v0), (a[1], v0), (a[1], v0 + H[1]), (a[0], v0 + H[0])]) / [l, h])
                for t in ((0, 1, 2), (0, 2, 3)): b.fins.setdefault("dessins", {})[len(b.dessins)] = b.fin; b.dessins.append((q[list(t)], np.array([n] * 3), U[list(t)], np.repeat(tons[None], 3, 0)))


def le_long(v, u0, u1, cote, ecart=.32, net=(False, False), **k):
    """un muret au bord de la route, du mètre u0 au mètre u1 de l'axe ; net : ce bout reste droit, au bord d'un passage (monté à la fin par « finir »)"""
    u = np.arange(u0, u1 + .01, .5); Q = v.point(u, cote * (demi(u) + ecart)); libre = np.all([polygone(P, *Q.T) > .1 for P in PLACES.values()], 0); i = np.flatnonzero(np.diff(np.r_[False, libre, False])); y = v.y(u)   # jamais en travers d'une place
    for a, b in zip(i[::2], i[1::2]):
        if b - a > 3: v.bords.append((np.c_[Q[a:b, 0], y[a:b], Q[a:b, 1]], (net[0] or a > 0, net[1] or b < len(u)), k))


def parapet(v, u0, u1, cote, trous=(), **k):
    """le même, avec des passages : trous = [(début, fin)]"""
    a = u0
    for b, c in sorted(trous):
        if c <= u0 or b >= u1: continue
        if b > a + 1.2: le_long(v, a, b, cote, net=(a > u0, True), **k)
        a = max(a, c)
    if u1 > a + 1.2: le_long(v, a, u1, cote, net=(a > u0, False), **k)


def pilier(v, u, cote, haut=.98, l=.31):
    """là où deux murets différents se rejoignent : un petit pilier blanc et son chapeau"""
    p = v.point(u, cote * (demi(u) + .32)); a = v.axe(u)[1]; b = v.poser(p, (a[1], -a[0])); b.rue_y = None; b.muret = True; y = float(v.y(u)); bas = min(float(v.sol(p + a * cote * .5)[0]), y) - .4; b.bloc((-l, bas, -l), (l, y + haut, l), BLANC, "bh"); b.bloc((-l - .06, y + haut, -l - .06), (l + .06, y + haut + .09, l + .06), BLANC, "b"); v.piliers.append((b, y + haut + .09))


def finir(v, pres=1.0):
    """les murets en attente, une fois tout le reste bâti : un bout qui ne touche à rien descend jusqu'au sol, jamais coupé en l'air"""
    from grece_formes import triangles
    from grece_lumiere import Scene
    scene = Scene(*triangles(v.L)); a = np.arange(16) * np.pi / 8; D = np.c_[np.cos(a), 0 * a, np.sin(a)].astype("f4"); n = 0
    for i, (P, net, k) in enumerate(v.bords):
        fuite = []
        for q, droit in ((P[0], net[0]), (P[-1], net[1])):
            tient = droit or any(np.hypot(*(p[:, [0, 2]] - q[[0, 2]]).T).min() < pres for j, (p, _, _) in enumerate(v.bords) if j != i) or not all(scene.libre(np.repeat([q + [0, h, 0]], 16, 0).astype("f4"), D, pres).all() for h in (.18, .4)); fuite.append(0 if tient else min(2.6, .3 * np.hypot(*(P[-1] - P[0])[[0, 2]]) + .3)); n += not tient
        muret(v, P, fuite=fuite, **k)
    return n


def autour(v, P, y, **k):
    """un muret le long d'une ligne brisée, à la hauteur y"""
    Q = tirer(P, .5); muret(v, np.c_[Q[:, 0], np.full(len(Q), y), Q[:, 1]], **k)


def marches(v, u, cote=1, d0=None, loin=13., large=1.5):
    """un petit escalier blanc qui quitte la ruelle et suit la pente entre les maisons ; il laisse sa place libre (v.pris) et rend son ouverture dans le parapet"""
    d0 = demi(u) + .05 if d0 is None else d0; P, n = (q for q in v.axe(float(u))); n = n * cote; s = np.arange(d0, loin, .1); g = v.sol(P + n * s[:, None]); g[0] = v.y(u); g = np.minimum.accumulate(np.minimum(g, v.y(u))); m = int((g[0] - g[-1]) / .17); b = v.poser(P + n * d0, (n[1], -n[0]), P + n * 5); b.muret = True; L = [(0., g[0])]
    for i in range(1, m + 1): x = s[np.argmax(g <= g[0] - i * .17 + 1e-6)] - d0; x = max(x, L[-1][0] + .24); L += [(x, L[-1][1]), (x, g[0] - i * .17)]
    L.append((L[-1][0] + .6, L[-1][1])); L = np.array(L); e = large / 2; b.ruban(np.c_[np.full(len(L), -e), L[:, 1] + .03, L[:, 0]], S * large, PERLE, 1)
    for c in (-1, 1): q = P + n * (L[::2, :1] + d0) + np.array([-n[1], n[0]]) * c * (e + .11); muret(v, np.c_[q[:, 0], L[::2, 1], q[:, 1]], haut=.30, large=.22, pied=.5, rond=.05)
    for c in (-1, 1): p = b.poser(np.array([c * (e + .2), 0, .28])); k = v.poser(p[[0, 2]], (n[1], -n[0]), P); k.muret = True; y = g[0]; k.bloc((-.2, y - .4, -.2), (.2, y + 1.05, .2), BLANC, "b"); k.bloc((-.26, y + 1.05, -.26), (.26, y + 1.15, .26), BLANC, "b"); v.piliers.append((k, y + 1.15))
    v.pris += [(P + n * (d0 + 2.5), 4.4), (P + n * (d0 + 6.5), 4.6), (P + n * (d0 + 10), 4.6)]; return u - e - .32, u + e + .32
