"""La fin de la balade : le chemin du bord de la falaise, les vignes en corbeille et leurs murets, la chapelle seule sur son cap, les moulins de la crête, l'allée de cyprès, puis le monastère et son parvis."""
import numpy as np
from grece_formes import Bati, O, S, Y, un
from grece_lieux import moulin, petite_chapelle, place_ronde
from grece_maisons import *
from grece_montee import aire, ferme, longe, mur_sec, pigeonnier, plots, sanctuaire
from grece_route import autour, le_long, muret, parapet
from grece_trace import PLACES, demi, droite, polygone, tirer
from grece_village import g_cube, g_voute, murs, peinture, place, roses, tirage


# ---- le monastère ----
def arcades(b, x0, x1, y, h, n, o=0., e=.5, haut=2.7, large=None, ton=BLANC, retour=True):
    """un mur percé de n arcades, épais de e ; rend leurs milieux"""
    l = (x1 - x0) / n; a = large or l * .66; X = x0 + l * (np.arange(n) + .5); T = [forme(x - a / 2, y, a, haut, a / 2) for x in X]; F = np.array([(x0, y - .02), (x1, y - .02), (x1, y + h), (x0, y + h)]); mur(b, F, T, ton, o)
    for t in T: q = np.c_[t, np.full(len(t), o)]; b.ruban(np.r_[q[1:], q[:1]], -O * e, ton)
    if retour: m = lambda q: np.c_[x0 + x1 - q[:, 0], q[:, 1]]; b.plan((x0 + x1, 0, o - e), -S, Y, m(F), ton, [m(t)[::-1] for t in T])
    return X


def galerie(v, A, B, n, y, prof=3., h=4.3, t=BLEU, etage=False, fond=4.6):
    """un long bâtiment et sa galerie d'arcades : les cellules des moines ; la façade va de A à B, on la regarde de sa droite"""
    A, B = np.array(A, float), np.array(B, float); b = v.poser(A, B - A, (A + B) / 2); b.rue_y = None; b.ton = BLANC; w = float(np.hypot(*(B - A))); bas = v.dessous(b, 0, w, 0, -prof - fond)[0] - .8; b.bloc((-.02, bas, .55), (w + .02, y, 0), PERLE, "bd"); X = arcades(b, 0, w, y, h, n); b.plan((0, bas, 0), S, Y, (w, y - bas), BLANC); b.plan((0, y + .02, 0), S, -O, (w, prof), PERLE); b.plan((0, y + h - .35, -prof), S, O, (w, prof), BLANC)
    k = v.autre(b, 0, -prof); k.rue_y = None; k.ton = BLANC; T = [porte(k, x - .5, y + .04, t, 1., 2.25, .5) if i % 2 == 0 else fenetre(k, x - .4, y + 1.0, t, .8, 1.2, .4) for i, x in enumerate(X)]; H = 2.9 if etage else 0; mur(k, [(0, y - .1), (w, y - .1), (w, y + h), (0, y + h)], T, BLANC)
    for x, c in ((0, 1), (w, -1)): b.plan((x, bas, -prof - fond) if c > 0 else (x, bas, 0), O if c > 0 else -O, Y, (prof + fond, y + h - bas), BLANC, bords=(-O, O, None, Y) if c > 0 else (O, -O, None, Y)); k.plan((x, y, 0) if c < 0 else (x, y, prof), O if c < 0 else -O, Y, (prof, h - .3), BLANC)
    b.plan((w, bas, -prof - fond), -S, Y, (w, y + h - bas), BLANC)
    if not etage: terrasse(b, w, prof + fond, y + h + .4, BLANC, .5, sol=PERLE); b.plan((0, y + h, 0), S, Y, (w, .4), BLANC); b.plan((w, y + h, -prof - fond), -S, Y, (w, .4), BLANC); [b.plan((x, y + h, -prof - fond) if c > 0 else (x, y + h, 0), O if c > 0 else -O, Y, (prof + fond, .4), BLANC) for x, c in ((0, 1), (w, -1))]
    else: terrasse(b, w, prof, y + h + .5, BLANC, .5, sol=PERLE); b.plan((0, y + h, 0), S, Y, (w, .5), BLANC); [b.plan((x, y + h, -prof) if c > 0 else (x, y + h, 0), O if c > 0 else -O, Y, (prof, .5), BLANC) for x, c in ((0, 1), (w, -1))]; k.fin = 0; U = [porte(k, x - .45, y + h + .02, t, .9, 2.1) if i % 3 == 1 else fenetre(k, x - .4, y + h + .95, t, .8, 1.15, volets=t) for i, x in enumerate(X)]; cube(k, w, fond, y + h, y + h - .05, y + h + H + .4, BLANC, U, simple=True)
    return b


def tour_cloches(v, x, z, sens, y, l=3.5, bas=7.2, etages=((3.5, 1.5, 2.7), (3.0, 1.25, 2.2))):
    """un clocher carré, ouvert aux quatre vents à chaque étage"""
    b = v.poser(np.array([x, z]) - un(np.array(sens, float)) * l / 2 - np.array([-sens[1], sens[0]]) / np.hypot(*sens) * -l / 2, sens, (x, z)); b.rue_y = None; b.ton = BLANC; pied = v.dessous(b, 0, l, 0, -l)[0] - .8; cube(b, l, l, y, pied, y + bas, BLANC, [porte(b, l / 2 - .5, y + .1, BLEU, 1., 2.3, .5)], simple=True); yy = y + bas; w = l
    for h, a, ha in etages:
        b.bloc(((l - w) / 2 - .14, yy - .10, -(l - w) / 2 + .14), ((l + w) / 2 + .14, yy + .12, -(l + w) / 2 - .14), BLANC); w2 = w - .30; m = (l - w2) / 2
        for i, c in enumerate(((m, -m, 0.), (l - m, -m, np.pi / 2 * -1), (l - m, -l + m, np.pi), (m, -l + m, np.pi / 2))):
            q = v.autre(b, c[0], c[1], (0, np.pi / 2 * -1, np.pi, np.pi / 2)[i] * -1); q.lieu = b.lieu; q.rue_y = None; arcades(q, 0, w2, yy + .12, h, 1, 0., .45, ha, a)
        b.plan((m + .4, yy + .14, -m - .4), S, -O, (w2 - .8, w2 - .8), PERLE); b.plan((m, yy + .12 + h, -m), S, -O, (w2, w2), BLANC); b.fin = 1; cloche(b, (l / 2, yy + .12 + ha + .25, -l / 2), .38); b.fin = 0; yy += h + .12; w = w2
    b.bloc(((l - w) / 2 - .16, yy - .04, -(l - w) / 2 + .16), ((l + w) / 2 + .16, yy + .18, -(l + w) / 2 - .16), BLANC); c = (l / 2, yy + .14, -l / 2); cylindre(b, c, w * .42, w * .42, .55, BLANC, 16); coupole(b, (c[0], c[1] + .53, c[2]), w * .46, COUPOLE, 18, 6, 1.1); croix(b, (c[0], c[1] + .48 + w * .50, c[2]), 1.1, e=.10); return b


def eglise_en_croix(v, o, sens, y, w=14.6, l=18.4, h=6.8):
    """l'église du monastère : une croix de voûtes, la grande coupole bleue au milieu, quatre petites aux coins, un porche à trois arcades"""
    b = v.poser(o, sens); b.rue_y = None; b.ton = BLANC; bas = v.dessous(b, -1, w + 1, 1, -l)[0] - .8; cube(b, w, l, y, bas, y + h, BLANC, [fenetre(b, x, y + 2.6, BLEU, .9, 2.2, .45, prof=.3) for x in (1.3, w - 2.2)], simple=True); a = 6.4; r = 2.5; m = (w - a) / 2; cz = -l * .56
    def voute_(p, d, n, L):   # une voûte de la croix : elle dépasse du mur, sa lunette vitrée au bout
        t = np.linspace(0, np.pi, 13); A = np.array([np.array(p) + un(np.cross(Y, n)) * (a / 2) * np.cos(q) + Y * (r * np.sin(q) + .9) for q in t]); A = np.r_[[A[0] - Y * .95], A, [A[-1] - Y * .95]]; b.ruban(A, -np.array(n) * L, BLANC, -1 if np.cross(A[2] - A[1], -np.array(n) * L) @ Y > 0 else 1); u = un(np.cross(Y, n)); F = np.c_[(A - np.array(p)) @ u, A[:, 1]]; b.plan(np.array(p) * [1, 0, 1], u, Y, F, BLANC); G = forme(-1.5, y + h + .55, 3., 1.75, 1.5, 10); b.dessin(np.array(p) * [1, 0, 1] + np.array(n) * .05, u, Y, G, "lunette", verre(BLEU))
    voute_((w / 2, y + h, .12), 0, O, l * .56); voute_((w / 2, y + h, -l - .12), 0, -O, l * .44); voute_((-.12, y + h, cz), 0, -S, w / 2); voute_((w + .12, y + h, cz), 0, S, w / 2)
    c = np.array([w / 2, y + h + 1.7, cz]); R_ = 4.15; cylindre(b, c, R_, R_, 4.1, BLANC, 32); cylindre(b, c + Y * 4.05, R_ + .24, R_ + .24, .36, BLANC, 32); disque(b, c + Y * 4.4, R_ + .24, BLANC, 32); coupole(b, c + Y * 4.3, R_ + .05, COUPOLE, 36, 10, 1.02); t = c + Y * (4.3 + R_ * 1.02); cylindre(b, t - Y * .10, .55, .50, .95, BLANC, 12); coupole(b, t + Y * .82, .60, COUPOLE, 14, 5); croix(b, t + Y * 1.36, 1.4, e=.13)
    for i in range(10): q = i * np.pi / 5 + .31; n = np.array([np.sin(q), 0, np.cos(q)]); s = np.array([np.cos(q), 0, -np.sin(q)]); b.dessin(c + n * (R_ + .06) - s * .45, s, Y, forme(0, 1.25, .9, 2.1, .45), "vitree", verre(BLEU))
    for x, z in ((2.2, -2.3), (w - 2.2, -2.3), (2.2, -l + 2.3), (w - 2.2, -l + 2.3)): p = np.array([x, y + h - .05, z]); cylindre(b, p, 1.45, 1.45, 1.55, BLANC, 18); coupole(b, p + Y * 1.52, 1.55, COUPOLE, 20, 6); cylindre(b, p + Y * 3.0, .16, .16, .26, BLANC, 8); croix(b, p + Y * 3.2, .7)
    for x, u, n in ((-.02, O, -S), (w + .02, -O, S)):   # les côtés : de hautes fenêtres
        for z in (-3.4, cz - 1.9, cz + 1.9, -l + 2.6): b.dessin(np.array([x, 0, z]) + n * .03, u, Y, forme(-.45, y + 2.6, .9, 2.4, .45), "vitree", verre(BLEU))
    k = v.autre(b, 1.6, 3.2); k.rue_y = None; k.ton = BLANC; q = w - 3.2; arcades(k, 0, q, y + .3, 3.9, 3, 0., .5, 2.95); [k.plan((x, y - 1., -3.2) if e > 0 else (x, y - 1., 0), O if e > 0 else -O, Y, (3.2, 5.2), BLANC) for x, e in ((0, 1), (q, -1))]; k.plan((0, y + 4.2, 0), S, -O, (q, 3.2), BLANC, bords=(None, None, O, None)); k.bloc((-.3, bas, .9), (q + .3, y + .3, -3.2), PERLE, "bd"); k.bloc((-.6, bas, 1.3), (q + .6, y + .14, .9), PERLE, "bd"); k.plan((0, y + 3.95, -3.2), S, O, (q, 3.2), BLANC); b.dessin((w / 2 - 1.1, 0, .05), S, Y, forme(0, y + .32, 2.2, 3.2, 1.1), "porte2", BLEU); [b.dessin((x, 0, .05), S, Y, forme(0, y + 1.1, .9, 1.6, .45), "vitree", verre(BLEU)) for x in (3.1, w - 4.0)]
    n = 14; t = np.linspace(0, np.pi, n); G = np.stack([np.stack([w / 2 + 2.9 * np.cos(t), np.full(n, q), -l - 2.7 * np.sin(t)], 1) for q in (bas, y + 5.6)], 1); b.grille(G, BLANC, -1); coupole(b, (w / 2, y + 5.6, -l), 2.85, BLANC, 22, 5, .62); return b


def monastere(v, g):
    """tout en haut : le parvis, l'enceinte et son porche, l'église en croix, le clocher, les cellules et leur galerie ; et au nord du parvis, la longue galerie au soleil"""
    o, e = np.array([1938., 55.4]), un(np.array([56., -20.])); f = np.array([-e[1], e[0]]); q = lambda s, d: o + e * s + f * d; y = 151.05
    eglise_en_croix(v, q(12.4, 25.4), f * -1, y); tour_cloches(v, *q(9.4, 8.6), e, y)   # la façade regarde l'ouest
    # l'enceinte ; le porche s'ouvre sur le parvis
    m = lambda L, h=2.5: (lambda P: muret(v, np.c_[P[:, 0], np.full(len(P), y), P[:, 1]], haut=h, large=.46, pied=.6, rond=.12))(tirer(L, .6)); m([q(0, .3), q(16.8, .3)]); m([q(22.2, .3), q(43.4, .3)]); m([q(0, .3), q(0, 36.)]); m([q(0, 36.), q(43.4, 36.)], 1.0)
    b = v.poser(q(16.8, .75), e, q(19.5, 0)); b.rue_y = None; b.ton = BLANC; w = 5.4; F = np.r_[[(0, y - 1.6), (w, y - 1.6)], [(w, y + 4.1)], arche(w, y + 4.1, 1.0, 10)[1:-1], [(0, y + 4.1)]]; T = [forme(w / 2 - 1.15, y, 2.3, 3.5, 1.15, 12)]; back = lambda a: np.c_[w - a[:, 0], a[:, 1]]; mur(b, F, T, BLANC); b.plan((w, 0, -1.1), -S, Y, back(F), BLANC, [back(t)[::-1] for t in T]); [b.ruban(np.r_[np.c_[t, 0 * t[:, 0]][1:], np.c_[t, 0 * t[:, 0]][:1]], -O * 1.1, BLANC) for t in T]; z = np.c_[F[1:], np.zeros(len(F) - 1)]; b.ruban(np.r_[z, [z[-1] * [1, 0, 1] + Y * (y - 1.6)]], -O * 1.1, BLANC, -1); clocher(b, w / 2 - .85, -.28, y + 4.95, 1.7, .5, etages=(1,), h=1.9, arche_=.75); croix_ = None
    # les cellules, à l'est de la cour : deux étages, la galerie au soleil de l'ouest ; et au nord du parvis, la longue galerie
    galerie(v, q(43.6, 1.), q(43.6, 34.6), 9, y, etage=True); galerie(v, (1986.5, 8.2), (1946.5, 11.0), 11, 150.95)
    # la cour : des dalles claires, un puits, des cyprès, un citronnier
    c = v.poser(q(.3, .3), e, q(20, 18)); c.rue_y = None; c.muret = True; c.bloc((0, y - 3., 0.), (43.2, y + .02, 35.6), PERLE, "b"); p = v.poser(q(6.4, 19.5), e); p.rue_y = None; cylindre(p, (0, y, 0), .95, .90, .85, BLANC, 18); disque(p, (0, y + .82, 0), .90, V(.16, .22, .30), 18); cylindre(p, (0, y + .80, 0), .97, .97, .12, BLANC, 18)
    for s, d, k in ((2.6, 3.2, 1.25), (2.6, 32.6, 1.35), (14.6, 3., 1.0), (24.6, 3., 1.05), (37.8, 4.0, 1.3), (37.8, 32.4, 1.2), (2.4, 13.5, 1.1)): v.plantes.append(("cypres", *(lambda p: (p[0], y, p[1]))(q(s, d)), k, None))
    for s, d, n, k in ((5.6, 26.4, "citronnier", 1.1), (31.5, 3.2, "bougainvillier", 2.9), (39.6, 18.6, "olivier", 1.0), (9.8, 33.4, "palmier", 1.1)): v.plantes.append((n, *(lambda p: (p[0], y, p[1]))(q(s, d)), k, roses(g) if n[0] == "b" else None))
    for s in (3.6, 9.8, 27.2, 34.2, 40.4): b = v.poser(q(s, -.55), e); b.rue_y = None; b.fin = 1; r = .30; pp = pot(b, (0, y - .12, 0), r, .55, TERRE if s < 30 else BLANC); v.plantes.append(("geranium" if s != 9.8 else "agave", *pp, 1.15, None))
    # le bout du parvis : un muret, un olivier, le drapeau, face à toute la balade
    place(v, "parvis", (1, 2, 3, 4)); k = v.poser((1903., 41.), (1, 0)); k.rue_y = None; h = float(v.sol([1903., 41.])[0]); place_ronde(k, (0, h - .3, 0), 1.7, .78); v.plantes.append(("olivier", 1903., h + .46, 41., 1.3, None)); k = v.poser((1888.4, 33.2), (.9, .43)); k.rue_y = None; fanion(k, (0, float(v.sol([1888.4, 33.2])[0]), 0), 8.5)
    for x, z in ((1942.4, 13.9), (1990.2, 10.3)): v.plantes.append(("cypres", x, float(v.sol([x, z - 3.4])[0]), z - 3.4, 1.15, None))
    for x, z in ((1926., 48.5), (1914., 49.6)): b = v.poser((x, z), (1, .02)); b.rue_y = None; h = float(v.sol([x, z])[0]); banc(b, -1.1, 1.1, h, 0, .46, .44)


def batir(v):
    g = np.random.default_rng(37)
    # du village au cap : un muret de pierres du côté du vide, les vignes de l'autre
    parapet(v, 2664, 3012, 1, haut=.58, large=.44, pierre=True)
    A = np.array([p for p in PLACES["cap"]], float); place(v, "cap", (0, 5, 4, 3, 2)); petite_chapelle(v, (1240.5, 76.2), un(np.array([.35, 1.])) * [1, 1], 99.05, 5., 6.8, 3.4); b = v.poser((1222., 80.), (1, 0)); b.rue_y = None; place_ronde(b, (0, 98.6, 0), 1.5, .86); v.plantes.append(("olivier", 1222., 99.4, 80., 1.05, None)); v.plantes += [("cypres", 1252.6, 99., 84.6, 1.0, None), ("cypres", 1249.6, 99., 87.2, 1.25, None)]
    x = 2738
    for i, w in enumerate((5.6, 5.2, 5.6)): b = v.lot(x, x + w, -1, 7.5, 9.); g_voute(v, b, g); x += w   # le chai : trois voûtes côte à côte
    for u, d, vers in ((2826, -30., -1), (2972, -34., -1), (3286, -30., -1), (3462, -36., -1)): c = v.point(float(u), d); n = v.axe(float(u))[1]; ferme(v, *c, n, g, 7.6)
    aire(v, *v.point(2902., -21.), r=5.6); pigeonnier(v, *v.point(3130., -34.), v.axe(3130.)[1])
    for u, d, t in ((3186., -40., .2), (3232., -52., -.1)): c = v.point(u, d); n = v.axe(u)[1]; moulin(v, *c, un(n + [t, 0]), r=2.9, h=6.); v.pris.append((c, 9.))
    for u, d in ((2866., 19.), (3344., 17.)): c = v.point(u, d); n = v.axe(u)[1]; petite_chapelle(v, c - np.array([n[1], -n[0]]) * 2.1, (n[1], -n[0]), float(v.sol(c)[0]) + .4, 4.2, 5.6, 2.8)
    # les murets des vignes et des champs
    for a, b, d in ((2676, 2722, -11.), (2676, 2722, -24.), (2764, 2984, -10.5), (2770, 2890, -22.), (2925, 2985, -23.), (2790, 2960, -46.), (3100, 3270, -11.), (3110, 3180, -24.), (3310, 3440, -12.), (3300, 3430, -26.), (3490, 3640, -13.), (3500, 3700, -28.), (3720, 3880, -12.), (3730, 3860, -27.), (3900, 4020, -14.)): mur_sec(v, longe(v, a, b, d))
    # la dernière montée : les plots, un muret, puis le blanc jusqu'en haut
    plots(v, 3096, 3424, 1); parapet(v, 3430, 3716, 1, haut=.58, large=.44, pierre=True); le_long(v, 3722, 4096, 1, haut=.62, large=.40); sanctuaire(v, *v.point(3426., 4.4), -v.axe(3426.)[1]); sanctuaire(v, *v.point(3900., -4.8), v.axe(3900.)[1])
    for u in np.arange(3512, 3700, 9.5): c = v.point(float(u), -6.2 - .8 * np.sin(u)); v.plantes.append(("cypres", c[0], float(v.sol(c)[0]), c[1], .95 + .28 * np.sin(u * 1.7), None))
    for u in np.arange(3960, 4084, 12.): c = v.point(float(u), 6.4); v.plantes.append(("cypres", c[0], float(v.sol(c)[0]), c[1], .95 + .2 * np.sin(u * 1.3), None))
    vignes(v, g); monastere(v, g)


def vignes(v, g):
    """les vignes de l'île : chaque pied tressé en corbeille, au ras du sol, en rangs"""
    for u0, u1, d0, d1 in ((2668, 2722, 5.5, 34), (2768, 2822, 5., 44), (2846, 2886, 5., 40), (2916, 2966, 5., 44), (3104, 3170, 5., 30), (3306, 3436, 5., 34)):
        for u in np.arange(u0, u1, 2.5):
            for d in np.arange(d0, d1, 2.7):
                if g.random() < .06: continue
                x, z = v.point(u + g.uniform(-.25, .25) + (1.2 if int(d / 2.7) % 2 else 0), -(d + g.uniform(-.2, .2))); v.plantes.append(("vigne", x, float(v.sol([x, z])[0]), z, g.uniform(.85, 1.15), None))
