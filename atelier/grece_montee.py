"""La montée du port au village : la route au ras de la falaise rouge et ses maisons troglodytes, la chapelle du premier lacet, les plots blanchis, les vieilles terrasses et leurs murets de pierre, les fermes,
l'aire ronde où l'on battait le blé, le pigeonnier, puis les premières maisons du village."""
import numpy as np
from grece_formes import Bati, O, S, Y, un
from grece_lieux import petite_chapelle, place_ronde
from grece_maisons import *
from grece_route import le_long, muret, parapet, pilier
from grece_trace import demi, droite, tirer
from grece_village import g_cafe, g_cour, g_cube, g_etage, g_voute, gauche, murs, peinture, percer, roses, ruelle, tirage


def plots(v, u0, u1, cote, pas=2.3, ecart=.34):
    """au bord du vide, des plots de pierre passés à la chaux, comme sur toutes les routes des îles"""
    n = int(round((u1 - u0) / pas))
    for k in range(0, n + 1, 6):   # par paquets de six : autant de morceaux qui se cachent ensemble
        U = u0 + (np.arange(k, min(k + 6, n + 1))) * (u1 - u0) / n; m = v.point(U.mean(), cote * demi(U.mean())); b = v.poser((0, 0), (1, 0), m); b.muret = True
        for u in U:
            p, a = v.axe(u); c = p + a * cote * (demi(u) + ecart); e = np.array([a[1], -a[0]]); y = float(v.y(u)); bas = min(float(v.sol(c + a * cote * .3)[0]), y) - .3; q = Bati(c, e, m); q.rue = v; q.cartes = b.cartes; q.bloc((-.36, bas, -.23), (.36, y + .52, .23), BLANC, "bh"); H = np.array([(-.36, y + .52, -.23), (.36, y + .52, -.23), (.36, y + .52, .23), (-.36, y + .52, .23)]); T = H * [.72, 1, .62] + [0, .10, 0]
            for i in range(4): j = (i + 1) % 4; q.grille(np.array([[H[i], T[i]], [H[j], T[j]]]), BLANC, -1)
            q.plan(tuple(T[3]), S, -O, (.36 * .72 * 2, .23 * .62 * 2), BLANC)


def mur_sec(v, L, haut=.72, large=.42):
    """un vieux muret de pierres sèches le long d'une ligne (x, z)"""
    P = tirer(L, .8); y = v.sol(P); v.bords.append((np.c_[P[:, 0], y, P[:, 1]], (False, False), dict(haut=haut, large=large, pierre=True, pied=.4, troncon=18.)))


def longe(v, u0, u1, d, pas=2.):
    """une ligne à d mètres de l'axe (à droite : positif)"""
    u = np.arange(u0, u1 + .1, pas); return [tuple(p) for p in v.point(u, np.broadcast_to(d, len(u)))]


def sanctuaire(v, x, z, vers):
    """une petite chapelle de bord de route, haute comme une boîte aux lettres : un pilier blanc, une maisonnette et son dôme bleu"""
    e = un(np.array(vers, float)); b = v.poser((x, z), (e[1], -e[0])); b.rue_y = None; b.nu = True; b.ton = BLANC; y = float(v.sol([x, z])[0]); b.bloc((-.34, y - .4, -.26), (.34, y + 1.0, .26), BLANC, "b"); b.bloc((-.44, y + 1.0, -.34), (.44, y + 1.10, .34), BLANC); b.bloc((-.36, y + 1.10, -.28), (.36, y + 1.70, .28), BLANC, "b"); b.dessin((0, 0, .30), S, Y, forme(-.17, y + 1.18, .34, .44, .17), "vitree", verre(BLEU)); b.fin = 1; coupole(b, (0, y + 1.68, 0), .27, COUPOLE, 10, 4); croix(b, (0, y + 1.93, 0), .26, e=.035); b.fin = 0


def aire(v, x, z, r=6.2):
    """l'aire ronde, pavée, où l'on battait le blé : une couronne de dalles debout, passées à la chaux"""
    b = v.poser((x, z), (1, 0)); b.rue_y = None; y = float(v.sol(np.array([x, z]) + r * np.c_[np.cos(np.arange(8) * .785), np.sin(np.arange(8) * .785)]).max()) + .05; b.muret = True; cylindre(b, (0, y - 1.6, 0), r + .5, r + .42, 1.6, GRES, 36); b.carreler((-r - .3, y + .01, r + .3), S, -O, (.01, .01), "pierre", PIERRE); t = np.linspace(0, 2 * np.pi, 37)[:-1]; disque(b, (0, y, 0), r + .42, V(.80, .755, .68), 36); disque(b, (0, y + .015, 0), 1.0, V(.70, .65, .58), 14)
    for i in range(30):
        a = i * 2 * np.pi / 30
        if 4 <= i <= 5: continue   # l'entrée
        c, s = np.cos(a), np.sin(a); q = Bati(b.poser(np.array([c * r, 0, s * r]))[[0, 2]], (-s, c), b.lieu); q.cartes = b.cartes; h = .46 + .08 * np.sin(i * 5.1); q.bloc((-.52, y - .1, -.11), (.52, y + h, .11), BLANC, "b")


def pigeonnier(v, x, z, vers, l=4.6, h=6.8):
    """un pigeonnier : une tour blanche, ses triangles et ses losanges, quatre petites cornes"""
    e = un(np.array(vers, float)); b = v.poser(np.array([x, z]) - np.array([e[1], -e[0]]) * l / 2 + e * l / 2, (e[1], -e[0]), (x, z)); b.rue_y = None; b.ton = BLANC; bas, y = v.dessous(b, 0, l, 0, -l); y = (bas + y) / 2; z1 = y + 3.1; cube(b, l, l, y, bas - .6, z1, BLANC, [porte(b, l / 2 - .55, y + .1, BLEU, 1.1, 2.1), fenetre(b, .5, y + 1.3, BLEU, .56, .56, sorte="petite")], simple=True)
    k = v.autre(b, .22, -.22); k.rue_y = None; k.ton = BLANC; w = l - .44; cube(k, w, w, z1, z1 - .1, y + h, BLANC, simple=True); b.bloc((-.10, z1 - .06, .10), (l + .10, z1 + .10, -l - .10), BLANC, "b"); T = np.array([V(.10, .16, .25), V(.45, .53, .62), BLANC])
    for p, u in (((.16, 0, .03), S), ((-.03, 0, -w + .16), O), ((w + .03, 0, -.16), -O), ((w - .16, 0, -w - .03), -S)): k.dessin(p, u, Y, forme(0, z1 + .55, w - .32, 2.55), "colombes", T, sort=.02)
    for x_ in (0, w - .42):
        for o_ in (0, -w + .42): k.bloc((x_, y + h - .02, o_ - .42), (x_ + .42, y + h + .30, o_), BLANC, "b"); a = np.array([(x_, 0, o_), (x_ + .42, 0, o_), (x_ + .42, 0, o_ - .42), (x_, 0, o_ - .42)], float) + Y * (y + h + .30); s = np.array([x_ + .21, y + h + .85, o_ - .21]); [k.grille(np.array([[a[i], s], [a[(i + 1) % 4], s]]), BLANC, 1) for i in range(4)]
    return b


def ferme(v, x, z, vers, g, w=8.2, cour=True):
    """une ferme blanche seule dans les champs : deux corps, une cour basse, un arbre"""
    e = un(np.array(vers, float)); s = np.array([e[1], -e[0]]); c = np.array([x, z], float); b = v.poser(c - s * w / 2, s, c); b.rue_y = None; b.w = w; bas, haut = v.dessous(b, 0, w, 0, -6); b.bas = bas - .6; y = float(v.sol(c + e * 1.)[0]) + .12; y = max(y, haut - 1.3); b.y0 = y; b.rue_y = lambda t: y + 0. * np.asarray(t); t, k = peinture(g), BLANC; b.ton = k
    cube(b, w, 5.8, y, b.bas, y + 3.3, k, percer(b, w, y, t, g, volets=1.)); q = v.autre(b, w - 1.2, -.9); q.rue_y = None; q.ton = k; n = 4.4; q.bas = v.dessous(q, 0, n, 0, -6)[0] - .6; voute(q, n, 5.6, q.bas, y + 1.95, 1.55, k, [porte(q, n / 2 - .5, y + .05, t, 1., 2.1, .5), fenetre(q, n / 2 - .3, y + 2.6, t, .6, .5, sorte="petite")]); b.fin = 1; cheminee(b, 1., -4.4, y + 2.9); b.fin = 0
    if cour:
        D = 5.4; f = lambda a, o: c + s * a + e * o; P = tirer([f(-w / 2 + .15, 0), f(-w / 2 + .15, D), f(-1.0, D)], .5); muret(v, np.c_[P[:, 0], np.full(len(P), y - .1), P[:, 1]], haut=.62, large=.32); P = tirer([f(.6, D), f(w / 2 + 3., D), f(w / 2 + 3., -.7)], .5); muret(v, np.c_[P[:, 0], np.full(len(P), y - .1), P[:, 1]], haut=.62, large=.32); b.bloc((.1, y - 1.2, D), (w + 2.9, y, 0), PERLE, "bd")
        v.plante(b, tirage(g, ("olivier", 2), ("figuier", 2), ("citronnier", 1)), (w + .8, y, 2.6), .95); v.plante(b, "bougainvillier", (.7, y, .5), 2.4, roses(g)); b.fin = 1; [v.plantes.append(("geranium", *pot(b, (x_, y, .34), .2, .36), .7, None)) for x_ in (2.2, w - 1.7)]; b.fin = 0; banc(b, 2.9, 4.7, y, .0, .42, .42)
    return b


def batir(v):
    from grece_haltes import fontaine
    g = np.random.default_rng(29); R = v.R; lot = lambda a, b, r=1.5, c=1: v.lot(a, b, c, r, 5.4)
    # la route de la falaise : la mer à gauche, derrière un muret blanc ; à droite, des maisons creusées dans la roche rouge
    le_long(v, 236, 638, -1, haut=.60, large=.40)
    for u, L in ((298, ((5.4, g_voute), (4.8, g_voute), (5.8, g_cube))), (392, ((5.2, g_voute), (6.2, g_cour_basse)))):
        for i, (w, f) in enumerate(L):
            b = f(v, k := lot(u, u + w), g); u += w
            if not i: flanc(v, k, g)
    # le premier lacet : une chapelle dans l'axe de la route, la mer derrière
    y = float(v.sol([-458., -338.])[0]); petite_chapelle(v, (-460.4, -335.4), (1, 0), y + .35, 4.8, 6.4, 3.2); [v.plantes.append(("cypres", x, float(v.sol([x, z])[0]), z, k, None)) for x, z, k in ((-463.4, -336.6, .95), (-452.6, -337.4, 1.1), (-451.2, -341.5, .8))]; place = v.poser((-462., -331.), (1, 0)); place.rue_y = None; place.bloc((0, y - 1.5, 0), (8., y + .33, -4.6), PERLE, "b"); le_long(v, 662, 706, -1, haut=.60, large=.40)
    # la deuxième rampe : des plots blanchis, le vide à droite ; à gauche les terrasses
    plots(v, 706, 884, 1); parapet(v, 886, 934, 1, haut=.60, large=.40); sanctuaire(v, *v.point(700., -4.9), -v.axe(700.)[1] * -1)
    for d, a, b in ((-9.5, 722, 770), (-9.5, 796, 868), (-19., 716, 860), (-31., 730, 850)): mur_sec(v, longe(v, a, b, d))
    ferme(v, -404., -232., (-1., .05), g)
    # la troisième rampe : en contrebas, des champs, l'aire à blé, un pigeonnier ; en haut, le dos du village
    parapet(v, 934, 1112, -1, haut=.60, large=.40, pierre=True); aire(v, -371., -182.); pigeonnier(v, -352., -214., (.1, 1.)); ferme(v, -318., -232., (.35, 1.), g, 7.4)
    for d, a, b in ((-13., 950, 1050), (-26., 960, 1040), (11., 944, 1030), (22., 940, 1090), (34., 960, 1110)): mur_sec(v, longe(v, a, b, d))
    # le troisième lacet, et l'arrivée au village
    trou = fontaine(v, -259.3, -258.6, (-.48, .88), g); parapet(v, 1112, 1172, -1, [tuple(trou)], haut=.60, large=.40); [pilier(v, u, -1, .80) for u in (trou[0] - .1, trou[1] + .1)]; [v.plantes.append(("cypres", *(lambda p: (p[0], float(v.sol(p)[0]), p[1]))(v.point(u, -d)), k, None)) for u, d, k in ((1116, 6.4, 1.), (1144, 6.6, .9), (1155, 6.9, 1.1))]; plots(v, 1150, 1296, 1); sanctuaire(v, *v.point(1176., -4.6), v.axe(1176.)[1])
    gauche(v, 1200, 1272, 61, [(1216, 7.4, .5, g_etage), (1238, 9., .12, g_cour)], .22); suite = R.branches["suite"]; ruelle(v, suite, 30, 170, 4.4, 62)
    return None


def flanc(v, b, g, h=1.15):
    """le côté d'une maison qu'on voit en arrivant : une petite fenêtre, un bougainvillier au coin, un agave à son pied"""
    w = b.w; t = peinture(g); q = v.autre(b, w, 0., -np.pi / 2); q.lieu = b.lieu; q.rue_y = None; y = b.y0 + .1; q.dessin((0, 0, .03), S, Y, forme(.75, y + h, .72, .82), "fenetre", verre(t), sort=.01); q.bloc((.66, y + h - .10, 0), (1.56, y + h, .10), BLANC, "bd"); [q.dessin((x, y + h, .045), S, Y, (.38, .82), "volet", t) for x in (.36, 1.48)]; v.plante(b, "bougainvillier", (w + .55, float(v.sol(b.poser(np.array([w + .55, 0, -.35]))[[0, 2]])[0]), -.35), 2.0, roses(g)); v.plante(b, "agave", (w + .9, b.rue_y(w), .75), .8)


def g_cour_basse(v, b, g):
    """devant une maison creusée dans la falaise : sa façade, un banc, un four rond"""
    w = b.w; y = b.y0 + .1; t = peinture(g); b.ton = BLANC; cube(b, w, 5., y, b.bas, y + 3.2, BLANC, percer(b, w, y, t, g, volets=1.)); b.fin = 1; cheminee(b, .5, -2.2, y + 2.8, 1.1); [v.plantes.append((tirage(g, ("geranium", 3), ("basilic", 1), ("agave", 1)), *pot(b, (x, b.rue_y(x) + .02, .30), .2, .36, tirage(g, (TERRE, 2), (BLEU[1], 1))), .7, None)) for x in (.5, w - .5)]; b.fin = 0
