"""Ce qui jalonne les deux montées, entre le port et le village, puis des vignes au monastère : les terrasses de pierres rouges et leurs figuiers de Barbarie, la fontaine du deuxième lacet sous son grand arbre,
les ruches de couleur au milieu des fleurs, le vieux moulin sans ailes, les hampes des agaves en fleur sur le ciel."""
import numpy as np
from scipy import ndimage
from grece_formes import O, S, Y, un
from grece_lieux import mosaique
from grece_maisons import *
from grece_route import panneaux
from grece_trace import demi, tirer
from grece_village import tirage

ROUGES = T3((.47, .335, .25), (.71, .50, .365), (.90, .745, .575)); VIEILLES = T3((.38, .33, .29), (.60, .53, .46), (.78, .70, .60))   # les pierres de la côte rouge ; celles du vieux moulin


def banquette(v, u0, u1, d, haut=.60, tons=ROUGES, raide=1.05):
    """un vieux mur de terrasse en pierres sèches, à d mètres de l'axe : il suit la pente en douceur, son haut est irrégulier, et il s'arrête là où elle devient falaise -> ses morceaux (début, fin)"""
    u = np.arange(u0, u1, .8); D = d + .45 * np.sin(u / 13.) + .3 * np.sin(u / 5.3 + d); P = v.point(u, D); n = v.axe(u)[1] * np.sign(d); y = v.sol(P); m = np.abs(v.sol(P + n) - v.sol(P - n)) / 2 < raide; m &= np.abs(y - ndimage.gaussian_filter1d(y, 5)) < .45; i = np.flatnonzero(np.diff(np.r_[False, m, False])); L = []
    for a, b in zip(i[::2], i[1::2]):
        if (b - a) * .8 < 7: continue
        v.bords.append((np.c_[P[a:b, 0], ndimage.gaussian_filter1d(y[a:b], 2.2), P[a:b, 1]], (False, False), dict(haut=haut * (1 + .17 * np.sin(u[a:b] / 2.3 + d) + .13 * np.sin(u[a:b] / .9 + 2 * d) * np.sin(u[a:b] / 7.)), large=.48, pierre=True, pied=.5, troncon=16., tons=tons))); L.append((u[a], u[b - 1]))
    return L


def terrasses(v, g):
    """la côte rouge : le long talus au pied de la falaise, tenu par de vieux murs ; dessus, des figuiers de Barbarie, des agaves, des câpriers qui débordent"""
    for a, b, d in ((214, 292, 7.7), (320, 387, 7.7), (409, 497, 7.5), (508, 640, 7.4), (326, 380, 11.4), (412, 470, 11.2), (482, 632, 11.8), (538, 640, 16.6)):
        for p, q in banquette(v, a, b, d):
            u = p + 1.2
            while u < q - .8:
                s = tirage(g, ("barbarie", 3), ("agave", 3), ("caprier", 3), ("genet", 2), ("thym", 3), ("epis", 2)); k = {"barbarie": (.75, 1.15), "agave": (.7, 1.1), "caprier": (.8, 1.3)}.get(s, (.8, 1.3)); c = v.point(u, d + (.75 if s == "caprier" else g.uniform(1.0, 1.9))); v.plantes.append((s, c[0], float(v.sol(c)[0]), c[1], g.uniform(*k), None)); u += g.uniform(1.6, 5.2)


def fontaine(v, x, z, vers, g):
    """la fontaine du dernier lacet, à l'entrée du village, au soleil du soir : un mur blanc aux épaules rondes, une niche bleue, un filet d'eau dans son bassin, un banc de chaque côté, des géraniums ; deux cyprès, un grand figuier -> l'ouverture à laisser dans le muret de la route"""
    e = un(np.array(vers, float)); b = v.poser((x, z), (e[1], -e[0])); b.rue_y = None; b.ton = BLANC; w, avant = 2.7, 3.5; bas, haut = v.dessous(b, -3.3, 3.3, -.4, avant); y = haut + .04; bas -= .5; t = np.linspace(0, np.pi, 15); F = np.r_[[(-w, bas), (w, bas), (w, y + 1.72)], np.c_[1.62 * np.cos(t), y + 1.80 + 1.12 * np.sin(t)], [(-w, y + 1.72)]]; T = forme(-.80, y + .70, 1.6, 1.86, .80, 12)
    for i in range(3):   # trois marches tout autour ; la route en pente avale les plus basses : chacune s'arrête net, là où elle dépasse encore de six centimètres
        X = np.linspace(-3.4, 3.4 + .36 * i, 60); s = np.max([v.sol(b.poser(np.c_[X, 0 * X, 0 * X + avant + q])[:, [0, 2]]) for q in (.36 * i, .36 * i - .3)], 0); b.bloc((-3.4 - .36 * i, bas, avant + .36 * i), (X[s < y - .165 * i - .06][-1] if i else 3.4, y - .165 * i, -.5), PERLE, "b")
    mur(b, F, [T], BLANC); q = np.c_[T, np.zeros(len(T))]; b.ruban(np.r_[q, q[:1]], -O * .34, BLANC); b.plan((0, 0, -.34), S, Y, T, V(.36, .62, .86)); L = np.c_[F[1:], np.zeros(len(F) - 1)]; b.ruban(np.r_[L, [(-w, bas, 0)]], -O * .52, BLANC, -1); b.plan((0, 0, -.52), -S, Y, np.c_[-F[:, 0], F[:, 1]], BLANC)
    b.bloc((-w - .10, y + 1.66, .08), (-1.50, y + 1.80, -.60), BLANC); b.bloc((1.50, y + 1.66, .08), (w + .10, y + 1.80, -.60), BLANC)   # la corniche des épaules
    l, p, h = 1.15, 1.05, .64; b.bloc((-l, y - .1, p), (l, y + h, 0), BLANC, "bdh"); i = .17; b.plan((-l, y + h, p), S, -O, (2 * l, p), BLANC, [np.array([(i, i), (i, p - .02), (2 * l - i, p - .02), (2 * l - i, i)])]); b.pres = True; f = h - .16
    for o_, u, r in (((-l + i, y + f, p - i), -O, p - i), ((l - i, y + f, 0), O, p - i), ((l - i, y + f, p - i), -S, 2 * (l - i))): b.plan(o_, u, Y, (r, h - f), BLANC)
    b.pres = False; b.carreler((-l + i, y + f + .02, p - i), S, -O, (2 * (l - i), p - i), "eau", BASSIN); b.fin = 1; b.piece("tube", [(0, y + 1.34, -.36), (0, y + 1.34, .10), (0, y + 1.27, .21)], [.05, .05, .042], BRONZE, n=7); b.piece("tube", [(0, y + 1.28, .20), (.0, y + 1.10, .33), (0, y + f, .40)], [.020, .024, .034], V(.88, .96, 1.), n=5); b.fin = 0
    for a, c in ((-w + .05, -1.35), (1.35, w - .05)): banc(b, a, c, y, 0., .46, .45)
    b.fin = 1
    for q, r in ((-3.08, .22), (-2.2, .17), (2.25, .17), (3.06, .22)): v.plantes.append(("geranium", *pot(b, (q, y + (.45 if abs(q) < 2.6 else 0), .26 if abs(q) < 2.6 else .42), r, r * 1.7, TERRE if r > .2 else BLEU[1]), r * 3.6, None))
    b.fin = 0; v.pris.append((np.array([x, z]), 6.))
    for (a, c), s, k in (((5.9, -1.9), "figuier", 1.7), ((-4.9, -2.4), "cypres", 1.12), ((-6.0, -1.0), "cypres", .86), ((3.75, -1.2), "bougainvillier", 1.9)): m = b.poser(np.array([a, 0, c]))[[0, 2]]; v.plantes.append((s, m[0], float(v.sol(m)[0]), m[1], k, None))
    q = b.poser(np.array([(-3.9, 0, avant + .5), (3.9, 0, avant + .5)])); return sorted(float(u) for u in v.R.voie.place(q[:, 0], q[:, 2])[1])


RUCHES = (BLANC, V(.36, .62, .84), V(.97, .84, .50), V(.52, .75, .70), V(.93, .66, .48))
def ruches(v, u, d, n, g, pas=1.18):
    """des ruches de bois peint, chacune sa couleur, en deux rangs parmi les fleurs ; elles regardent la route"""
    for i in range(n):
        c = v.point(u + (i // 2 + .5 * (i % 2)) * 2 * pas * .62 + g.normal(0, .08), d + np.sign(d) * 1.55 * (i % 2) + g.normal(0, .10)); e = -v.axe(u)[1] * np.sign(d); a = g.normal(0, .10); e = np.array([e[0] * np.cos(a) - e[1] * np.sin(a), e[0] * np.sin(a) + e[1] * np.cos(a)]); b = v.poser(c, (e[1], -e[0])); b.rue_y = None; b.nu = True; bas, haut = v.dessous(b, -.24, .24, -.21, .21); y = haut + .14; t = RUCHES[(i * 2 + i // 5) % 5]; deux = i % 3 != 1
        for q in (-.17, .17): b.bloc((q - .06, bas - .15, .19), (q + .06, y, -.19), PERLE * .82, "bh")
        b.bloc((-.26, y, .22), (.26, y + .30, -.22), t, "bh" if deux else "b"); b.bloc((-.30, y + .02, .32), (.30, y + .05, .20), t * .9); yy = y + .30
        if deux: b.bloc((-.26, yy, .22), (.26, yy + .22, -.22), t * V(.93, .93, .925), "b"); yy += .22   # posées l'une sur l'autre : par le jour laissé entre les deux, on voyait le pré derrière
        b.bloc((-.31, yy, .27), (.31, yy + .075, -.27), PERLE); b.fin = 1; b.bloc((-.15, y + .055, .226), (.15, y + .085, .20), V(.16, .13, .12), "db"); b.fin = 0


def vieux_moulin(v, x, z, vers, g, r=2.9, h=5.4):
    """un moulin sans ailes ni toit : une tour ronde de vieilles pierres, le haut ébréché, sa porte de bois gris"""
    e = un(np.array(vers, float)); b = v.poser((x, z), (e[1], -e[0])); b.rue_y = None; b.nu = True; bas, haut = v.dessous(b, -r, r, -r, r); bas -= .7; n = 26; a = -np.linspace(0, 2 * np.pi, n + 1) + np.pi / 2; H = y = None; y = haut + .1; H = y + h - .9 * np.clip(np.sin(a * 1. + .6), 0, 1) ** 2 * 1.9 + .16 * np.sin(a * 5) + .12 * np.sin(a * 9 + 1); H[-1] = H[0]; R = lambda yy: r + .10 - .07 * (yy - bas) / 1.; c = np.c_[np.cos(a), np.sin(a)]
    G = np.stack([np.stack([c[:, 0] * R(yy), yy, c[:, 1] * R(yy)], 1) for yy in (np.full(n + 1, bas), np.full(n + 1, y + h * .5), H)], 1); u = np.r_[0, np.cumsum(np.full(n, 2 * np.pi * r / n))]; b.muret = True; panneaux(b, G, u, VIEILLES); D = G[::-1, 1:] * [.80, 1, .80]; panneaux(b, D, u, VIEILLES * .74)
    K = np.stack([G[:, 2], G[:, 2] * [.80, 1, .80]], 1); panneaux(b, K, u, VIEILLES * 1.05)
    b.dessin((0, 0, R(y + 1.) + .06), S, Y, forme(-.55, y - .05, 1.1, 2.15, .3), "porte", T3((.25, .23, .22), (.48, .45, .42), (.66, .62, .57))); b.bloc((-.85, y + 2.10, R(y + 1.) + .10), (.85, y + 2.30, R(y + 1.) - .3), PERLE * .86); [b.dessin((np.sin(q) * R(yy) * 1.02 - np.cos(q) * .28, 0, np.cos(q) * R(yy) * 1.02 + np.sin(q) * .28), (np.cos(q), 0, -np.sin(q)), Y, forme(0, yy, .56, .62), "petite", T3((.10, .09, .10), (.13, .12, .13), (.34, .31, .29))) for q, yy in ((.62, y + 3.0), (-.95, y + 2.5))]; v.pris.append((np.array([x, z]), r + 2.)); return b


def batir(v):
    g = np.random.default_rng(71); terrasses(v, g); vieux_moulin(v, *v.point(3772., -27.), v.axe(3722.)[0] - v.point(3772., -27.), g); ruches(v, 1004., demi(1004) + 3.7, 10, g); ruches(v, 3254., -(demi(3254) + 4.2), 8, g)
    for u, d, k in ((262, 9.1, 1.05), (266, 9.9, .85), (352, 9.2, 1.1), (456, 9.0, .95), (560, 9.3, 1.1), (563, 10.4, .85), (741, -6.3, .9), (1066, 8.8, 1.05), (3112, -9.0, 1.0), (3298, -8.0, 1.1), (3302, -9.0, .85), (3640, -8.6, 1.1), (3644, -9.8, .9), (3786, -8.2, 1.05), (3884, -9.6, 1.1), (3888, -8.6, .85), (3938, 8.2, .95)):
        c = v.point(float(u), d); v.plantes.append(("hampe", c[0], float(v.sol(c)[0]), c[1], k, None))
