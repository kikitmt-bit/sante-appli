"""Le village blanc : les façades serrées à gauche de la ruelle, les terrasses et le parapet à droite, les maisons qui descendent en cascade vers la mer, l'église sur sa place, les moulins au bout.
Tout est posé d'après la ruelle : u, le mètre de son axe ; d, l'écart (à droite, vers la mer : positif). Le hasard est toujours le même."""
import numpy as np
import grece_formes, grece_ordre
from grece_formes import Bati, O, S, Y, un
from grece_maisons import *
from grece_trace import MURETS, PLACES, bruit, demi, droite, ligne_muret, polygone

tirage = lambda g, *c: c[g.choice(len(c), p=np.array([q[1] for q in c]) / sum(q[1] for q in c))][0]
murs = lambda g: tirage(g, (BLANC, 81), (CREME, 7), (OCRE, 3.5), (ROSE, 4.5), (PERLE, 4))
peinture = lambda g: tirage(g, (BLEU, 50), (TURQ, 14), (VERT, 10), (BRUN, 9), (GRIS, 9), (ROUGE, 4), (CIEL, 6))


class Rue:
    """de quoi poser une maison au bord de la route"""
    def __init__(s, R): s.R, s.L, s.plantes, s.n = R, [], [], droite(R.axe); s.pris = []; s.bords = []; s.lots = []; s.piliers = []; s.lampes = []
    def axe(s, u): i = np.clip(np.floor(u).astype(int), 0, s.R.n - 2); f = np.asarray(u - i)[..., None]; return s.R.axe[i] * (1 - f) + s.R.axe[i + 1] * f, un(s.n[i] * (1 - f) + s.n[i + 1] * f)
    def point(s, u, d): p, n = s.axe(np.asarray(u, float)); return p + n * np.asarray(d)[..., None]
    def y(s, u): return np.interp(u, np.arange(s.R.n), s.R.y)
    def sol(s, P): P = np.atleast_2d(P); return s.R.hauteur(P[:, 0], P[:, 1])
    def poser(s, o, sens, lieu=None): b = Bati(o, sens, lieu); b.rue = s; s.L.append(b); return b
    def dessous(s, b, s0, s1, o0, o1, n=4): a, c = np.meshgrid(np.linspace(s0, s1, n), np.linspace(o0, o1, n)); Q = b.poser(np.stack([a.ravel(), 0 * a.ravel(), c.ravel()], 1))[:, [0, 2]]; h = s.sol(Q); return h.min(), h.max()
    def lot(s, u0, u1, cote, recul=.25, prof=7.):
        """une parcelle au bord de la route, sa façade vers elle : s va de 0 à b.w ; b.rue_y(s) : la hauteur de la route en face"""
        a, c = (u0, u1) if cote < 0 else (u1, u0); d = lambda u: cote * (demi(u) + recul); A, B = s.point(a, d(a)), s.point(c, d(c)); b = s.poser(A, B - A, (A + B) / 2); u = np.arange(u0 - 2, u1 + 2.5); q = s.axe(u)[0] - A; o = q @ s.O(b); k = (demi(u) + .12 - o).max()
        if k > 0: b.o = b.o - s.O(b) * k
        larg = float(np.hypot(*(B - A)))
        for a_ in s.lots:   # mur contre mur : une marche de deux ou trois centimètres entre deux façades ne fait qu'une ligne en pointillés ; elles s'alignent
            if a_.cote * cote > 0 and (abs(a_.u1 - u0) < .02 or abs(a_.u0 - u1) < .02):
                apres = abs(a_.u1 - u0) < .02; p, q = (z.o + z.e * l * oui for z, l, oui in ((a_, a_.w, apres == (cote < 0)), (b, larg, apres != (cote < 0)))); m = float((q - p) @ s.O(b))
                if abs(m) < .07: b.o = b.o - s.O(b) * m; break
        b.w = float(np.hypot(*(B - A))); b.u0, b.u1, b.cote = u0, u1, cote; b.rue_y = lambda t: s.y(np.interp(t, [0, b.w], [a, c])); b.bas = s.dessous(b, 0, b.w, 0, -prof)[0] - .6; b.y0 = float(b.rue_y(b.w / 2)); s.lots.append(b); return b
    def O(s, b): return np.array([-b.e[1], b.e[0]])
    def autre(s, b, s0, o, tour=0.):
        """un deuxième corps, posé en (s0, o) dans le repère du premier"""
        p = b.poser(np.array([s0, 0., o]))[[0, 2]]; c, k = np.cos(tour), np.sin(tour); q = s.poser(p, (b.e[0] * c - b.e[1] * k, b.e[1] * c + b.e[0] * k), b.lieu); q.rue_y = getattr(b, "rue_y", None); return q
    def plante(s, b, sorte, p, taille=1., ton=None): q = b.poser(np.array(p, float)); s.plantes.append((sorte, *q, taille, ton))


def percer(b, w, y, t, g, etage=0, porte_=None, cadre=None, volets=.4, marge=.7, haut=None):
    """les portes et les fenêtres d'une façade, bien réparties : une tous les 2,2 m à peu près ; porte_ : laquelle est la porte"""
    n = max(1, int((w - marge) / 2.25)); X = (np.arange(n) + .5) * (w - .5) / n + .25; T = []; q = int(g.integers(n)) if porte_ is None else porte_; v = volets > g.random(); sorte = tirage(g, ("porte", 5), ("porte2", 3), ("vitree", 2)); arc = g.random() < .35
    for i, x in enumerate(X):
        if i == q and not etage:
            l = 1.15 if sorte != "porte" else 1.; h = 2.45 if arc else 2.12; z = max(b.rue_y(x) + .16, y - .3) if getattr(b, "rue_y", None) else y; T.append(porte(b, x - l / 2, z, verre(t) if sorte == "vitree" else t, l, h, l / 2 if arc else 0., sorte, cadre=cadre, seuil=int(getattr(b, "rue_y", None) is not None)))
        elif g.random() < .13 and not etage: T.append(fenetre(b, x - .28, y + 1.35, t, .56, .56, sorte="petite"))
        else: l, h = (.85, 1.25) if not etage else (.8, 1.2); a = .4 if arc and not v else 0.; T.append(fenetre(b, x - l / 2, y + .92, t, l, h, a, cadre=cadre, volets=t if v and w / n > 2. else None, rebord=None if cadre is not None or a else BLANC))
    return T


def devant(v, b, w, g, libre=1.):
    """au pied de la façade : un banc de maçonnerie, des pots, une bougainvillée"""
    pris = [(a - .32, c + .32) for a, c in getattr(b, "portes", [])]; sol = lambda x, o: float(v.sol(b.poser(np.array([[x, 0., o]]))[:, [0, 2]])[0])
    def caler(a, c):   # à côté des portes et de ce qui est déjà là, au plus près de l'endroit voulu ; pas de place : rien
        S = [s for s in sorted((0., *(q - c for q, _ in pris), *(q - a for _, q in pris)), key=abs) if a + s > .08 and c + s < w - .08 and all(c + s <= q + 1e-6 or a + s >= r - 1e-6 for q, r in pris)]
        if S: pris.append((a + S[0], c + S[0]))
        return S[0] if S else None
    if libre > .55 and g.random() < .5:
        x = g.uniform(.2, max(.3, w - 2.6)); l = min(x + g.uniform(1.4, 2.2), w - .1) - x; s = caler(x, x + l)
        if s is not None: x += s; banc(b, x, x + l, max(sol(x + l / 2, .2), b.rue_y(x + l / 2) - .1), 0., .40, .42)
    b.fin = 1
    for _ in range(int(g.integers(0, 4))):
        x = g.uniform(.25, w - .25); r = g.uniform(.15, .24); t = tirage(g, (TERRE, 6), (BLANC, 2), (BLEU[1], 2)); q = tirage(g, ("geranium", 5), ("basilic", 2), ("agave", 1)); s = caler(x - r - .1, x + r + .1)
        if s is not None: x += s; v.plantes.append((q, *pot(b, (x, max(sol(x, .30), sol(x, .30 + r), b.rue_y(x) - .1) + .01, .30), r, r * 1.8, t), r * 3.2, None))
    b.fin = 0


roses = lambda g: tirage(g, ((1., 1., 1.), 66), ((.88, .94, 1.22), 16), ((1.14, 1.30, .72), 12), ((1.18, 1.75, 1.45), 6))   # le rose vif, le violet, l'orangé, le rose pâle
def grimpante(v, b, g, x0, x1, haut, o=.30, w=1.15):
    """une bougainvillée sur la façade : elle monte en x0 et file jusqu'à x1 sous le toit, ou au-dessus de la porte"""
    y = b.rue_y(x0); s = 1 if x1 > x0 else -1; n = max(2, int(abs(x1 - x0) / .72)); k = len(np.arange(1.25, haut - y - .3, .62)); L = [(x0 + g.uniform(-.12, .12), y + h, o * (.6 + .4 * h / 2)) for h in 1.25 + np.arange(k) * (haut - y - 1.25) / max(k, 1)] + [(x0 + s * i * .72, haut + .16 * np.sin(i * 1.7) - .05 * i, o + .10 * g.random()) for i in range(n + 1)]
    X = [q[0] for q in L if q[1] < y + 2.2]; u = v.R.voie.place(*b.o[:, None])[1]; m = max(X) + .12 if (v.axe(u + 1)[0] - v.axe(u)[0])[0] @ b.e > 0 else min(X) - .12   # le tronc est derrière ses premières fleurs, pour qui arrive : devant, il les coupait en deux
    v.plantes.append(("grimper", b.poser(np.array(L, float)), roses(g), w)); b.fin = 1; b.piece("tube", [(m, y - .1, o * .5), (m + .05, y + .8, o * .9), (m, y + 1.6, o * 1.3)], [.05, .04, .03], (.45, .37, .30), n=5); b.fin = 0


# ---- à gauche de la ruelle ----
def g_cube(v, b, g):
    h = g.uniform(3.2, 3.9); p = g.uniform(6, 8.5); t, c = peinture(g), murs(g); k = BLANC if c is not BLANC else tirage(g, (None, 7), (PERLE, 2), (CIEL[2], 1)); y = b.y0 + .1; b.ton = c
    cube(b, b.w, p, y, b.bas, y + h, c, percer(b, b.w, y, t, g, cadre=k)); devant(v, b, b.w, g); g.random() < .30 and grimpante(v, b, g, *(q := ((.35, b.w * g.uniform(.45, .7)) if g.random() < .5 else (b.w - .35, b.w * g.uniform(.3, .55)))), b.y0 + 2.75)
    if g.random() < .5: b.fin = 1; cheminee(b, g.uniform(.6, b.w - 1), -g.uniform(3, p - 1), y + h - .42); b.fin = 0
    if g.random() < .42: l = g.uniform(.45, .65) * b.w; q = v.autre(b, g.choice((0., b.w - l)), -g.uniform(2.2, 3.2)); q.rue_y = None; z = y + h - .42; q.ton = c; cube(q, l, p - 3.4, z, z - .1, z + 2.7, c, [porte(q, l / 2 - .5, z, t, .95, 2.05), fenetre(q, .35, z + .9, t, .7, .9) if l > 3.4 else None])
def g_etage(v, b, g):
    h = g.uniform(5.9, 6.6); p = g.uniform(6, 8); t, c = peinture(g), murs(g); k = BLANC if c is not BLANC else None; y = b.y0 + .1; b.ton = c; s = g.random() < .7
    cube(b, b.w, p, y, b.bas, y + h, c, percer(b, b.w, y, t, g, cadre=k, volets=.6 * s) + percer(b, b.w, y + 2.95, t, g, 1, cadre=k, volets=.6 * s)); devant(v, b, b.w, g); g.random() < .30 and grimpante(v, b, g, *((.3, b.w * .55) if g.random() < .5 else (b.w - .3, b.w * .45)), b.y0 + 2.85)
    if g.random() < .4: b.fin = 1; cheminee(b, g.uniform(.6, b.w - 1), -g.uniform(3, p - 1), y + h - .42); b.fin = 0
def g_voute(v, b, g):
    w = b.w; n = g.uniform(2.3, 2.8); r = min(w / 2, 2.6) * g.uniform(.72, .95); p = g.uniform(7, 9); t, c = peinture(g), murs(g); y = b.y0 + .1; b.ton = c; z = b.rue_y(w / 2) + .16; k = None if c is BLANC else BLANC
    T = [porte(b, w / 2 - .6, z, t, 1.2, 2.5, .6, "porte2", cadre=k, seuil=1), fenetre(b, w / 2 - .5, y + n + r * .28, t, 1., .62, .5, "lunette")]
    if w > 4.2: T += [fenetre(b, x - .36, y + .95, t, .72, 1.35, .36, cadre=k) for x in (w * .17 + .1, w * .83 - .1)]
    voute(b, w, p, b.bas, y + n, r, c, T); devant(v, b, w, g); g.random() < .22 and grimpante(v, b, g, .25, w * .5, y + n - .1)
def g_capitaine(v, b, g):
    w = b.w; c = tirage(g, (OCRE, 4), (ROSE, 3), (BRIQUE, 1.5), (CREME, 2)); t = tirage(g, (VERT, 3), (BRUN, 3), (GRIS, 2), (BLEU, 2)); y = b.y0 + .1; b.ton = c; h = 6.9; n = 3 if w > 6.4 else 2; X = (np.arange(n) + .5) * w / n; q = 1 if n == 3 else 0; T = []
    for i, x in enumerate(X):
        if i == q: T.append(porte(b, x - .65, b.rue_y(x) + .30, t, 1.3, 2.7, sorte="porte2", cadre=BLANC, seuil=2))
        else: T.append(fenetre(b, x - .5, y + 1.05, t, 1., 1.75, cadre=BLANC, volets=t if w / n > 2.35 else None))
        T.append(fenetre(b, x - .5, y + 4.25, t, 1., 1.75, cadre=BLANC, volets=t if w / n > 2.35 else None))
    cube(b, w, 8, y, b.bas, y + h, c, T, simple=True); b.bloc((-.14, y + h - .20, .16), (w + .14, y + h + .12, -8.1), BLANC, "bd"); [b.plan((x, y + h - .20, o), S, O, (l, p), BLANC) for x, o, l, p in ((-.14, 0, w + .28, .16), (-.14, -8.1, .14, 8.1), (w, -8.1, .14, 8.1))]; b.bloc((-.03, y + 3.52, .05), (w + .03, y + 3.70, .0), BLANC, "bdsS"); [b.bloc((x, b.bas, .06), (x + .42, y + h - .2, 0), BLANC, "bdh") for x in (0, w - .42)]
    if g.random() < .6: a, m = .9, w / 2; b.plan((0, 0, .08), S, Y, [(m - w * .36, y + h + .12), (m + w * .36, y + h + .12), (m, y + h + .12 + a)], BLANC); b.plan((w, 0, -.2), -S, Y, [(w - m - w * .36, y + h + .12), (w - m + w * .36, y + h + .12), (w - m, y + h + .12 + a)], BLANC); b.ruban([(m + w * .36, y + h + .12, .08), (m, y + h + .12 + a, .08), (m - w * .36, y + h + .12, .08)], -O * .28, BLANC, -1)
def mur_haut(v, b, x0, x1, h, ton, T=(), e=.34):
    """un mur de jardin, percé ; son dessus suit la rue"""
    f = lambda x: b.rue_y(x) + h; F = [(x0, b.bas), (x1, b.bas), (x1, f(x1)), (x0, f(x0))]; mur(b, F, T, ton, bords=None); b.plan((x1 + x0, 0, -e), -S, Y, [(x0, f(x1)), (x0, b.bas), (x1, b.bas), (x1, f(x0))], ton); b.ruban([(x1, f(x1), 0), (x1 * .5 + x0 * .5, f((x0 + x1) / 2) + .0, 0), (x0, f(x0), 0)], -O * e, ton, -1); [b.plan((x, b.bas, 0) if c > 0 else (x, b.bas, -e), -O * c, Y, (e, f(x) - b.bas), ton) for x, c in ((x0, -1), (x1, 1))]
def g_cour(v, b, g):
    """une cour fermée d'un mur, sa porte, ce qui y fleurit ; la maison est au fond"""
    w = b.w; t, c = peinture(g), tirage(g, (BLANC, 8), (CREME, 1), (OCRE, 1)); x = g.uniform(.8, w - 2.1); z = b.rue_y(x + .6) + .16; h = g.uniform(1.75, 2.1); b.ton = c
    k = v.autre(b, x - .45, .05); k.ton = c; k.rue_y = None; F = np.r_[[(0, b.bas), (2.1, b.bas)], arche(2.1, z + 2.45, .62, 8)]; T = [porte(k, .5, z, t, 1.1, 2.4, .55, seuil=1)]; mur(k, F, T, c); k.plan((2.1, 0, -.5), -S, Y, np.c_[2.1 - F[:, 0], F[:, 1]], c); k.ruban(np.c_[F[1:], np.zeros(len(F) - 1)], -O * .5, c, -1); k.ruban([(0, z + 2.45, 0), (0, b.bas, 0)], -O * .5, c, -1)
    if x > .9: mur_haut(v, b, 0, x - .4, h, c)
    if w - x - 1.65 > .3: mur_haut(v, b, x + 1.6, w, h, c)
    y = max(b.y0 + .12, min(v.dessous(b, 0, w, -.3, -5.3, 7)[1] + .04, b.y0 + 1.2)); b.plan((0, y, -.3), S, -O, (w, 5.), PERLE); q = v.autre(b, 0, -g.uniform(4.6, 5.4)); q.rue_y = None; q.ton = c2 = murs(g); q.bas = b.bas; H = tirage(g, (3.4, 6), (6.1, 3))
    cube(q, w, 6, y, b.bas, y + H, c2, percer(q, w, y, t, g) + (percer(q, w, y + 2.95, t, g, 1) if H > 5 else []))
    for i in (0, w - .18): b.bloc((i, b.bas, -5.4), (i + .18, y + 1.5, -.04), c, "bd")   # les murs de côté, un peu plus hauts parfois que celui de la rue
    o = x + 2.6 if w - x > x + 1 else x - 1.2; f = tirage(g, ("bougainvillier", 5), ("figuier", 1), ("olivier", 2), ("citronnier", 2)); v.plante(b, f, (np.clip(o, 1., w - 1.), y, -1.7), {"bougainvillier": g.uniform(2.7, 3.3), "olivier": .78, "figuier": .85, "citronnier": 1.05}[f], roses(g) if f[0] == "b" else None)
    if g.random() < .62: c = x + .6; s = 1 if g.random() < .5 else -1; v.plantes.append(("grimper", b.poser(np.array([(c + s * (i * .62 - .5), z + 2.75 + .35 * np.cos(i * .8) - .10 * i, .22 + .06 * (i % 2)) for i in range(int(g.integers(4, 7)))], float)), roses(g), 1.2))
def g_passage(v, b, g):
    """un escalier entre deux maisons, une porte tout en haut, une arche au-dessus ; son seuil suit la pente de la rue (plat, elle le coupait en biais)"""
    w = b.w; y = b.rue_y(w / 2) + .02; n = 11; b.ton = BLANC; escalier(b, (0, y, -.9), -O, w, n, joue=False); b.grille([[(x, float(b.rue_y(x)) + .02, o) for o in (0, -.9)] for x in (0, w / 2, w)], PERLE); b.plan((0, y - .2, -.9), S, Y, (w, .2), PERLE); z = y + n * .18; o = -.9 - n * .32; b.plan((0, z, o), S, -O, (w, 2.4), PERLE); t = peinture(g)
    q = v.autre(b, 0, o - 2.4); q.rue_y = None; q.ton = BLANC; mur(q, [(0, z - .3), (w, z - .3), (w, z + 3.2), (0, z + 3.2)], [porte(q, w / 2 - .5, z + .02, t, 1., 2.4, .5)], BLANC); q.plan((0, z + 3.2, 0), S, -O, (w, 1), BLANC); q.plan((0, z - .3, -1), O, Y, (1, 3.5), BLANC); q.plan((w, z - .3, 0), -O, Y, (1, 3.5), BLANC); q.plan((w, z - .3, -1), -S, Y, (w, 3.5), BLANC)
    for x, c in ((0, 1), (w, -1)): b.plan((x, b.bas, o - 2.4) if c < 0 else (x, b.bas, 0), O if c < 0 else -O, Y, (-o + 2.4, z + 1.1 - b.bas), BLANC); b.plan((x, b.bas, 0) if c < 0 else (x, b.bas, o - 2.4), -O if c < 0 else O, Y, (-o + 2.4, z + 1.1 - b.bas), BLANC)
    k = v.autre(b, 0, -.55); k.rue_y = None; h = y + 2.7; A = np.r_[[(w, h + 1.5), (0, h + 1.5), (0, h - .1)], arche(w, h - .1, .75, 8)[::-1][1:]]; k.plan((0, 0, 0), S, Y, A, BLANC); k.plan((w, 0, -.6), -S, Y, np.c_[w - A[:, 0], A[:, 1]], BLANC); B = arche(w, h - .1, .75, 8); k.ruban(np.c_[B, np.zeros(len(B))], -O * .6, BLANC, 1); k.plan((0, h + 1.5, 0), S, -O, (w, .6), BLANC); k.plan((0, h - .1, -.6), O, Y, (.6, 1.6), BLANC); k.plan((w, h - .1, 0), -O, Y, (.6, 1.6), BLANC)
    b.fin = 1; [v.plantes.append(("geranium", *pot(b, (.28 if i % 2 else w - .28, y + .18 * (i * 3 + 1), -.9 - .32 * (i * 3 + .5)), .17, .30), .55, None)) for i in range(3)]; b.fin = 0
def g_cafe(v, b, g):
    """un café : la grande vitrine, le store, trois tables bleues ; il lui faut 2,6 m devant"""
    w = b.w; y = b.y0 + .1; t = tirage(g, (BLEU, 3), (TURQ, 2)); b.ton = BLANC; d = v.dessous(b, 0, w, 0, 2.75, 9)[1] + .06; T = [porte(b, .7, d + .04, verre(t), 1.2, 2.25, sorte="vitree"), fenetre(b, 2.5, y + .75, t, 1.5, 1.5), fenetre(b, 4.5, y + .75, t, 1.5, 1.5)]; cube(b, w, 7, y, b.bas, y + 3.7, BLANC, T); b.dessin((w / 2 - .9, y + 2.72, .05), S, Y, (1.8, .55), "cafe", [t[1], t[1], BLANC])
    b.bloc((0, b.bas, 2.75), (w, d, 0), PERLE, "bd"); z = y + 2.62; b.carreler((.3, z - .55, 1.9), S, un(np.array([0, .55, -1.9])), (w - .6, np.hypot(.55, 1.9)), "rayures", np.array([t[1], t[1], BLANC])); ourlet(b, [(.3, z, 0), (.3, z - .55, 1.9), (w - .3, z - .55, 1.9), (w - .3, z, 0)], t[1]); b.fin = 1
    for x in (1.2, 3.4, 5.6):
        if x < w - .7: q = d + .01; table(b, x, 1.25, q, t[1]); chaise(b, x - .72, 1.25, q, -np.pi / 2, t[1]); chaise(b, x + .72, 1.25, q, np.pi / 2, t[1])
    b.fin = 0
def g_chapelle(v, b, g):
    w = b.w; y = b.y0 + .1; b.ton = BLANC; z = b.rue_y(w / 2) + .16; p = 9.; cube(b, w, p, y, b.bas, y + 4.3, BLANC, [porte(b, w / 2 - .7, z, BLEU, 1.4, 2.8, .7, "porte2", cadre=PERLE, seuil=2)]); r = w * .36; c = (w / 2, y + 3.95, -p * .58); cylindre(b, c, r, r, 1.35, BLANC, 20); coupole(b, (c[0], c[1] + 1.35, c[2]), r + .1, COUPOLE, 20, 7); anneau(b, (c[0], c[1] + 1.35, c[2]), r, r + .1, COUPOLE, 20); cylindre(b, (c[0], c[1] + 1.32 + r, c[2]), .22, .22, .34, BLANC, 8); croix(b, (c[0], c[1] + 1.6 + r, c[2]), .8); clocher(b, w / 2 - 1.25, 0., y + 4.2, 2.5); devant(v, b, w, g)


GAUCHE = ((g_cube, 30, (5.5, 8.5)), (g_etage, 15, (5.5, 8)), (g_voute, 19, (4.6, 6.2)), (g_capitaine, 9, (6.6, 8.2)), (g_cour, 17, (7, 10.5)), (g_passage, 7, (2.2, 2.6)))
def gauche(v, u0, u1, graine, prevu=(), vide=0.):
    """la rangée de façades, de u0 à u1 ; prevu : (u, largeur, recul, modèle), ce qui a sa place décidée"""
    g = np.random.default_rng(graine); u = u0; avant = None; P = sorted(prevu, key=lambda q: q[0])
    while u < u1 - 2:
        if P and u >= P[0][0] - 2.4: _, l, recul, f = P.pop(0)
        else:
            f, _, (a, c) = GAUCHE[g.choice(len(GAUCHE), p=np.array([q[1] * (q[0] is not avant or q[0] is g_cube) for q in GAUCHE]) / sum(q[1] * (q[0] is not avant or q[0] is g_cube) for q in GAUCHE))]; l = g.uniform(a, c); recul = 0.12 if f in (g_cour, g_passage) else tirage(g, (.15, 3), (.55, 4), (.9, 2))
            if P and u + l > P[0][0] - 2.4: l = max(P[0][0] - u, 2.3); f = f if l > 4.6 else g_passage if l < 3 else g_cube
            if vide and g.random() < vide: u += l; continue
        b = v.lot(u, u + l, -1, recul, 8.); f(v, b, g); avant = f; u += l
    return u


# ---- vers la mer ----
def cascade(v, u0, u1, rangs, graine, vide=.10, tour=1, riche=1.):
    """les maisons qui descendent la pente ; chacune a sa terrasse devant, son dos dans la roche"""
    R = v.R; g = np.random.default_rng(graine); interdits = [np.array(P, float) for P in PLACES.values()]
    for j, D in enumerate(rangs):
        u = u0 + g.uniform(0, 6)
        while u < u1:
            w = g.uniform(5.2, 8.6); pas = w + tirage(g, (.0, 5), (.6, 3), (2.2, 2)); a = v.axe(u + w / 2)[1]; d = D + g.uniform(-1.3, 1.3); etire = max(.75, 1 - D * tourne(v, u + w / 2)); c = v.point(u + w / 2, d); um = u + w / 2; u += pas / etire
            t = g.uniform(-.12, .12); n = np.array([a[0] * np.cos(t) - a[1] * np.sin(t), a[1] * np.cos(t) + a[0] * np.sin(t)]); e = np.array([n[1], -n[0]]); p, terr = g.uniform(5.2, 6.4), g.uniform(3., 4.1)
            if g.random() < vide or R.eau(*c[:, None])[0] < 34 or R.voie.place(*c[:, None])[0][0] < demi(um) + 5.5 or min(polygone(q, *np.array([c, c - n * p]).T).min() for q in interdits) < 4.5 or any(np.hypot(*(c - q)) < r for q, r in v.pris): continue
            y = float(v.sol(c)[0]) + .1; y = min(y, v.y(um) - 4.1) if D < 15 else y
            if y > 24: sur_pente(v, g, c, e, w, p, terr, y, d > 31, D, riche)


def degager(v, c, e, w, terr, y, D):
    """la terrasse d'une maison de la pente ne doit pas être mangée par le sable : la maison monte un peu (jamais devant la vue de la route), sinon elle avance vers la mer"""
    o = np.array([-e[1], e[0]]); s, k = (q.ravel() for q in np.meshgrid(np.linspace(-w / 2, w / 2, 7), np.linspace(0, terr, 6))); sol = lambda d: float(v.sol(c + o * d + e * s[:, None] + o * k[:, None]).max()) + .03
    if D >= 15: y = max(y, min(sol(0.), y + .7))
    for d in np.arange(0, 4.1, .25):
        if sol(d) <= y: break
    return c + o * d, y


def profondeur(v, b, w, p, haut):
    """un toit plat s'arrête là où la pente arrive à sa hauteur : la profondeur de la maison, et de combien la hausser si la pente est trop raide"""
    d = np.arange(1., p + .01, .2); s = np.linspace(0, w, 7); h = np.array([v.sol(b.poser(np.c_[s, 0 * s, 0 * s - k])[:, [0, 2]]).max() for k in d]); k = np.maximum.accumulate(h) > haut - .06
    p = max(3.4, d[k.argmax()]) if k.any() else p; return p, float(np.clip(h[min(len(d) - 1, int(round((p - 1) / .2)))] + .08 - haut, 0, .6))


def sur_pente(v, g, c, e, w, p, terr, y, loin=False, D=30, riche=1.):
    """une maison sur la pente : c le milieu de sa façade, e la direction de la façade ; son dos est dans la roche, sa terrasse devant"""
    c, y = degager(v, c, e, w, terr, y, D); b = v.poser(c - e * w / 2, e, c); b.rue_y = None; bas, _ = v.dessous(b, 0, w, 0, terr); bas -= .8; b.bas = bas; k = murs(g); b.ton = k; h = g.uniform(2.9, 3.4); q = peinture(g)
    f = g.random(); X = (w * .5 - .5,) if w < 6 else (w * .32 - .5,); T = [porte(b, X[0], y + .05, q, 1., 2.3, .5, "porte", loin=loin)] + [fenetre(b, x, y + .9, q, .75, 1.2, .37, loin=loin) for x in ((.5, w - 1.25) if w < 6 else (w * .32 + 1.2, w - 1.4))]
    if f < .34: r = min(w / 2, 2.4) * g.uniform(.6, .85); voute(b, w, p, bas, y + h - .5, r, k, T, simple=loin)
    elif f < .50 and w > 6.4:   # deux voûtes côte à côte
        m = w / 2; b2 = v.autre(b, m, 0); b2.ton = k; voute(b, m, p, bas, y + h - .5, m * .38, k, [porte(b, m / 2 - .5, y + .05, q, 1., 2.3, .5, loin=loin)], simple=loin); voute(b2, m, p, bas, y + h - .5, m * .38, k, [fenetre(b2, m / 2 - .5, y + .8, q, 1., 1.5, .5, loin=loin)], simple=loin)
    elif f < .545 and D < 50: chapelle(v, b, w, profondeur(v, b, w, p, y + 3.5)[0], y, bas, g)
    else:
        p, a = profondeur(v, b, w, p, y + h); h += a; cube(b, w, p, y, bas, y + h, k, T, simple=loin, sol=tirage(g, (None, 5), (PERLE, 3), (GRES, 1)))
        if g.random() < .35 and not loin: b.fin = 1; cheminee(b, g.uniform(.5, w - 1), -g.uniform(1, p - 1), y + h - .42); b.fin = 0
    mu = .5; b.plan((0, bas, terr), S, Y, (w, y + mu - bas), BLANC, bords=(-S, S, None, Y)); b.plan((0, bas, 0), O, Y, (terr, y + mu - bas), BLANC, bords=(None, O, None, Y)); b.plan((w, bas, terr), -O, Y, (terr, y + mu - bas), BLANC, bords=(O, None, None, Y))
    sol = tirage(g, (PERLE, 5), (BLANC, 4), (GRES, 2)); x = g.random()
    if loin: b.plan((0, y + mu, terr), S, -O, (w, terr), sol)
    else:
        terrasse(b, w, terr, y + mu, BLANC, mu, .2, sol, o=terr); b.fin = 1
        if x < .17 * riche and w > 5.6: b.fin = 0; bassin(b, w - 3.4, w - .75, .9, terr - .7, y); b.fin = 1; [transat(b, .5, .5 + i * .95, y) for i in range(2)]
        elif x < .42 * riche: parasol(b, w * .5, terr * .55, y, 1.25, ton=tirage(g, (CREME, 3), (BLANC, 3), (BLEU[2], 1))); table(b, w * .5 + .5, terr * .55, y)
        elif x < .55 * riche: b.fin = 0; tonnelle(b, .2, min(w - .2, 4.4), 0., 2.6, y, 2.35)
        b.fin = 0
        if g.random() < .30: f = tirage(g, ("bougainvillier", 6), ("agave", 2), ("citronnier", 1.5)); v.plante(b, f, (g.choice((.8, w - .8)), y, .8), {"bougainvillier": g.uniform(1.9, 2.6), "agave": .8, "citronnier": .85}[f], roses(g) if f[0] == "b" else None)
    return b


def tourne(v, u): a, b = v.axe(max(u - 9, 0.))[1], v.axe(min(u + 9, v.R.n - 2.))[1]; return (a[0] * b[1] - a[1] * b[0]) / 18.   # la courbure de la ruelle : au creux d'un virage, les maisons du bas se serrent


def chapelle(v, b, w, p, y, bas, g):
    """une petite église, son dôme bleu, et souvent son clocher"""
    h = 3.5; b.ton = BLANC; b.saint = True; cube(b, w, p, y, bas, y + h, BLANC, [porte(b, w / 2 - .6, y + .05, BLEU, 1.2, 2.5, .6, "porte2")]); r = min(w, p) * .37; c = (w / 2, y + h - .42, -p / 2); cylindre(b, c, r, r, 1.5, BLANC, 18); coupole(b, (c[0], c[1] + 1.5, c[2]), r + .1, COUPOLE, 18, 6); anneau(b, (c[0], c[1] + 1.5, c[2]), r, r + .1, COUPOLE, 18); cylindre(b, (c[0], c[1] + 1.47 + r, c[2]), .2, .2, .3, BLANC, 8); croix(b, (c[0], c[1] + 1.7 + r, c[2]), .7)
    if g.random() < .75: clocher(b, -.1 if g.random() < .5 else w - 2.3, 0., y + h - .1, 2.4)


def derriere(v, u0, u1, rangs, graine, vide=.25):
    """les toits de l'arrière, du côté des champs : des cubes simples"""
    g = np.random.default_rng(graine)
    for D in rangs:
        u = u0 + g.uniform(0, 8)
        while u < u1:
            w = g.uniform(5.5, 10); c = v.point(u + w / 2, -D + g.uniform(-2, 2)); a = v.axe(u + w / 2)[1]; u += w + g.uniform(.5, 5)
            if g.random() < vide or v.R.roule(*c[:, None])[0] < 9 or v.R.eau(*c[:, None])[0] < 30: continue
            b = v.poser(c, (a[1], -a[0]) if g.random() < .7 else a, c); b.rue_y = None; p = g.uniform(5, 8); bas, haut = v.dessous(b, 0, w, 0, -p); h = tirage(g, (3.3, 5), (6., 3), (4.4, 2)); k = murs(g); b.ton = k; q = peinture(g)
            T = [fenetre(b, x, haut + .9 + e * 2.9, q, .8, 1.2, loin=True) for x in np.arange(.9, w - 1.2, 2.6) for e in range(1 + (h > 5))]
            if g.random() < .2: voute(b, min(w, 6), p, bas - .5, haut + 2.4, 1.9, k, simple=True)
            else: cube(b, w, p, haut, bas - .5, haut + h, k, T, simple=D > 24)


# ---- tout le village ----
def parcelle(v, A, B, prof=8.):
    """une parcelle au bord d'une place : la façade va de A à B, la place est à droite de cette ligne"""
    A, B = np.array(A, float), np.array(B, float); b = v.poser(A, B - A, (A + B) / 2); b.w = float(np.hypot(*(B - A))); m = (A + B) / 2 + v.O(b) * 1.2; y = float(v.sol(m)[0]); b.rue_y = lambda t: y + 0. * np.asarray(t); b.y0 = y; b.bas = v.dessous(b, 0, b.w, 0, -prof)[0] - .6; return b


def rangee(v, A, B, graine, modeles=(g_cube, g_etage, g_voute, g_cour, g_capitaine)):
    A, B = np.array(A, float), np.array(B, float); g = np.random.default_rng(graine); l = np.hypot(*(B - A)); n = max(1, int(round(l / 7.2))); q = np.r_[0, np.cumsum(g.uniform(.8, 1.2, n))]; q /= q[-1]; avant = None
    for a, c in zip(q, q[1:]): f = g.choice([m for m in modeles if m is not avant] or modeles); avant = f; f(v, parcelle(v, A + (B - A) * a, A + (B - A) * c), g)


def ruelle(v, ligne, u0, u1, demi_, graine, cotes=(-1, 1)):
    """des maisons des deux côtés d'une ruelle qui part de la nôtre"""
    P = ligne.P; n = droite(P[:, :2]); g = np.random.default_rng(graine)
    for c in cotes:
        u = u0
        while u < u1: l = g.uniform(5.5, 8); a, b = (u, u + l) if c < 0 else (u + l, u); q = [P[int(min(k, len(P) - 1)), :2] + n[int(min(k, len(P) - 1))] * c * (demi_ + .35) for k in (a, b)]; f = tirage(g, (g_cube, 4), (g_voute, 2), (g_etage, 2)); f(v, parcelle(v, *q), g); u += l


ESCALIERS = (1514, 1655, 1722, 1872, 1930, 1996, 2046, 2118, 2184, 2262, 2316, 2408, 2446, 2540, 2606)   # les petits escaliers qui descendent entre les maisons
DROITES = ((1338, (6.4, 5.2), "cv"), (1690, (6.2, 5.), "cv"), (1838, (5.4,), "v"), (1948, (6.6, 5.2), "cv"), (2068, (5.2, 6.6, 7.2), "vce"), (2206, (6., 5.4), "cv"), (2352, (5.2, 6.8), "vc"), (2468, (7.2, 5.4), "ev"), (2570, (6.4,), "c"))   # quelques maisons à droite, entre deux grandes vues
def batir(R):
    """le village entier -> la Rue : v.L les maisons, v.jardin ce qui y pousse"""
    import grece_bout, grece_haltes, grece_lanternes, grece_lieux as LI, grece_montee, grece_port, grece_rochers, grece_route as RO
    v = Rue(R); v.libre = [grece_port.batir(v)]; grece_montee.batir(v); grece_bout.batir(v); grece_haltes.batir(v); g = np.random.default_rng(3); y = lambda u: float(v.y(u))
    # la place des moulins, au bout du village, et les deux moulins sur le ciel
    LI.moulin(v, -312.5, -6., (.96, .28)); LI.moulin(v, -297., -37., (.90, .44), r=2.85, h=5.9); v.pris += [(np.array([-312., -6.]), 12.), (np.array([-297., -37.]), 12.)]
    rangee(v, (-276.2, -12.3), (-267.6, 3.8), 41, (g_voute, g_cube, g_capitaine)); rangee(v, (-267.6, 4.), (-261.6, 29.6), 42, (g_cube, g_cour, g_voute)); q = v.point(1466., -2.75); rangee(v, (-261.7, 29.9), q, 46, (g_cube,)); massif(v, q)
    # la place de l'église
    LI.grande_eglise(v, (48.5, 26.6), (0, 1), y(1788)); v.pris.append((np.array([57., 34.]), 17.)); rangee(v, v.point(1764.6, -2.75), (-14.05, 13.5), 47, (g_cour,)); rangee(v, (-14., 13.6), (16.4, 13.6), 43, (g_etage, g_capitaine, g_cube, g_voute)); rangee(v, (25.6, 13.6), (46.4, 13.6), 44, (g_capitaine, g_etage, g_cube)); ruelle(v, R.branches["haute"], 13, 62, 1.5, 45)
    # les façades, à gauche
    gauche(v, 1322, 1394, 11); gauche(v, 1474, 1764, 12, [(1500, 7.2, .5, g_chapelle), (1590, 7.6, 2.7, g_cafe), (1668, 7.4, .3, g_capitaine)]); gauche(v, 1832, 2646, 13, [(1846, 5.2, .4, g_voute), (1905, 7.6, .4, g_capitaine), (1975, 7.8, 2.7, g_cafe), (2052, 5.8, .8, g_chapelle), (2150, 7.4, .3, g_capitaine), (2236, 5.4, .5, g_voute), (2330, 6., .7, g_chapelle), (2420, 7.6, 2.7, g_cafe)], .04)
    # à droite : quelques maisons, et les petits escaliers
    trous = []
    for u0, l, f in DROITES:
        a = u0
        for w, m in zip(l, f): b = v.lot(a, a + w, 1, .35, 6.5); {"c": g_cube, "v": g_voute, "e": g_etage}[m](v, b, g); v.pris.append((v.point(a + w / 2, 8.), 10.5)); a += w
        trous.append((u0 - .1, a + .1))
    trous += [RO.marches(v, u) for u in ESCALIERS]
    # la pente
    cascade(v, 1640, 1744, (10.5, 19.5, 28.5, 38, 48), 21); cascade(v, 1826, 2640, (10.5, 19.5, 28.5, 38, 48, 59), 22); cascade(v, 1470, 1548, (11, 20, 30, 41), 23, .3); cascade(v, 1552, 1630, (34, 43, 53), 24, .25); cascade(v, 1746, 1826, (36, 45, 54, 63), 25); colline(v, 26)
    derriere(v, 1330, 1392, (17, 29), 31, .3); derriere(v, 1476, 1745, (17.5, 28, 40, 54), 32); derriere(v, 1840, 2600, (17.5, 28, 40), 33, .3)
    # le parapet, face à la mer
    RO.parapet(v, 1330, 1397, 1, trous); RO.parapet(v, 1444, 1562, 1, trous); RO.parapet(v, 1622, 1770, 1, trous); RO.parapet(v, 1812, 2664, 1, trous)
    for nom, (k, o) in MURETS.items(): place(v, nom, k, o)
    places(v, g); RO.finir(v); flancs(v); grece_rochers.batir(v); clos(v); v.lanternes = grece_lanternes.batir(v); grece_formes.ecarter(v.L); planter(v); v.ranges = grece_rochers.ranger(v); return v


def place(v, nom, k, ouverts=(), **o):
    """le parapet d'une place, juste dehors de son bord ; il s'ouvre là où passe un chemin"""
    from grece_route import muret, pilier
    Q, d, libre = ligne_muret(v.R, nom, k, ouverts); y = v.sol(Q + d * 1.1)
    i = np.flatnonzero(np.diff(np.r_[False, libre, False])); fins = [p for P, _, _ in v.bords for p in (P[0], P[-1])]; loin = lambda p, q: np.hypot(p[..., 0] - q[..., 0], p[..., 2] - q[..., 2])
    for a, b in zip(i[::2], i[1::2]):
        L = np.c_[Q[a:b, 0], y[a:b], Q[a:b, 1]]
        if len(L) < 6: continue
        for debut in (True, False):   # là où il retrouve le muret de la route : il va jusqu'à lui, et un petit pilier blanc tient l'angle
            p = min(fins, key=lambda p: loin(p, L[0 if debut else -1]))
            if loin(p, L[0 if debut else -1]) < 1.6: L = L[loin(L, p) > .45]; L = np.r_[p[None], L] if debut else np.r_[L, p[None]]; pilier(v, float(v.R.voie.place(p[[0]], p[[2]])[1][0]), 1)
        muret(v, L, **o)


def massif(v, q):
    """au bout de la place des moulins, un coin de terre devant la maison rose : un petit mur le retient, des fleurs derrière"""
    from grece_route import muret
    from grece_trace import tirer
    A = tirer([(-262.2, 30.4), (-279., 27.86)], .3); A = A[:int((v.R.voie.place(*A.T)[0] <= demi(1455) + .62).argmax())];   # jusqu'à la route, jamais de l'autre côté
    u0 = float(v.R.voie.place(*A[-1:].T)[1][0]); B = v.point(np.arange(u0 + .8, 1465.2, .5), -(demi(1455) + .62)); P = np.r_[A, B]; y = v.R.plat(P[:, 0].copy(), P[:, 1].copy()); muret(v, np.c_[P[:, 0], y, P[:, 1]], haut=.50, large=.30, rond=.07); c = P.mean(0) * .5 + np.array(q) * .2 + np.array([-262.2, 30.]) * .3
    for dx, dz, s, k in ((0, 0, "bougainvillier", 1.9), (-1.9, -.9, "agave", .9), (1.4, 1.2, "geranium", 1.0), (-.6, 1.3, "geranium", .9), (2.4, -.9, "agave", .75), (-3.4, -.6, "geranium", .9)): x, z = c + [dx, dz]; v.plantes.append((s, x, float(v.sol([x, z])[0]), z, k, None))


#        les coins de terre au bord des dalles : à gauche, de quel mètre à quel mètre ; la hauteur du petit mur blanc qui les ferme ; ce qui y pousse : (quoi, où le long du mur, de 0 à 1, à combien de mètres derrière lui, taille)
CLOS = ((1392.495, 1405.4, .50, (("olivier", .78, 2.2, .95), ("barbarie", .57, 1.8, .8), ("laurier", .22, 1.5, 1.), ("agave", .37, .9, .9), ("geranium", .48, .62, .95), ("geranium", .68, .66, .9))),   # deux raccords de la place des moulins
        (1467.75, 1474., .50, (("bougainvillier", .82, 1.3, 2.2), ("geranium", .36, .55, .9), ("agave", .56, .75, .75))),
        (1931.9, 1938.225, .80, (("citronnier", .72, 1.55, 1.1), ("laurier", .16, 1.6, .95), ("geranium", .34, .75, 1.), ("agave", .52, .95, .85))),   # cinq parcelles sans maison, dans la rangée ; un arbre trop loin de son mur se cache derrière la maison d'avant
        (2181.62, 2189.3, .80, (("olivier", .61, 2.3, .85), ("geranium", .42, .75, 1.), ("agave", .58, .95, .85), ("geranium", .80, .75, .9))),
        (2208.8, 2214.66, .80, (("citronnier", .70, 1.6, 1.), ("geranium", .40, .75, 1.), ("agave", .55, .95, .8))),
        (2490.56, 2496.74, .80, (("bougainvillier", .80, 1.6, 2.4), ("agave", .30, .95, .9), ("geranium", .52, .75, 1.))),
        (2557.38, 2564.5, .80, (("olivier", .66, 2.1, .8), ("geranium", .44, .75, 1.), ("agave", .62, .95, .85), ("geranium", .86, .8, .9))))
def clos(v):
    """un coin de terre entre deux maisons est un petit jardin : un mur blanc le ferme, de l'une à l'autre, posé sur le bord des dalles. Ce qui y pousse se plante après tout le reste (planter), avec son propre hasard : rien d'autre ne bouge au village"""
    from grece_nappe import BORD
    from grece_route import muret
    v.clos, v.clos_ligne, i = [], [], len(v.L)
    for u0, u1, h, L in CLOS:
        u = np.linspace(u0, u1, int((u1 - u0) / .3) + 2); a, b = demi(u) - .5, np.full(len(u), 16.)   # le bord des dalles, en partant de la route
        for _ in range(24): m = (a + b) / 2; k = v.R.roule(*v.point(u, -m).T) < BORD; a, b = np.where(k, m, a), np.where(k, b, m)
        P = v.point(u, -a); n = un(P - v.axe(u)[0]); s = np.r_[0, np.cumsum(np.hypot(*np.diff(P, axis=0).T))]; s /= s[-1]; w = np.linspace(0, 1, 400); v.clos_ligne += list(zip(np.interp(w, s, P[:, 0]), np.interp(w, s, P[:, 1]))); muret(v, np.c_[P[:, 0], v.R.plat(P[:, 0].copy(), P[:, 1].copy()), P[:, 1]], haut=h, **(dict(large=.30, rond=.07) if h < .6 else dict(large=.34)))
        for sorte, t, d, k in L: q = np.array([np.interp(t, s, P[:, j] + n[:, j] * d) for j in (0, 1)]); v.clos.append((sorte, *q, k))
    y = float(v.y(1831)); muret(v, [(46.36, y, 13.2), (47.1, y, 13.2), (47.84, y, 13.2)], haut=1.95, large=.30, rond=.07)   # place de l'église : entre la dernière maison et le mur de la cour, un mètre qui ne menait nulle part
    for b in v.L[i:]: b.clos = True


def colline(v, graine):
    """les maisons éparses entre la falaise du port et le village, de part et d'autre du grand escalier"""
    g = np.random.default_rng(graine); E = v.libre[0]; P = []; Z = np.array([(-440, 60), (-330, -20), (-312, 18), (-262, 84), (-300, 150), (-356, 170), (-392, 118), (-446, 96)], float)
    for _ in range(900):
        c = np.array([g.uniform(-446, -262), g.uniform(-20, 170)])
        if polygone(Z, *c[:, None])[0] > -3: continue
        y = float(v.sol(c)[0]); t = float(np.hypot(*(E - c).T).min())
        if t < 6.4 or g.random() > (.10 + .9 * np.exp(-max(t - 9, 0) / 11) if y < 62 else .8) or any(np.hypot(*(c - q)) < 9.6 for q in P) or any(np.hypot(*(c - q)) < r for q, r in v.pris) or v.R.roule(*c[:, None])[0] < 12: continue
        a = np.array([float(v.sol(c + d)[0]) for d in ([6, 0], [-6, 0], [0, 6], [0, -6])]); n = un(np.array([a[1] - a[0], a[3] - a[2]]) + 1e-6); n = un(n + g.normal(0, .12, 2)); e = np.array([n[1], -n[0]]); w = g.uniform(5.4, 8.2); P.append(c); sur_pente(v, g, c, e, w, g.uniform(5.2, 6.2), g.uniform(3., 4.), y + .1)
        if len(P) >= 34: break


def places(v, g):
    """ce qu'il y a sur les places : un arbre et son banc rond, des tables sous les parasols, un mât, de grandes jarres"""
    from grece_lieux import mosaique, place_ronde
    def rond(x, z, sorte, k, r=1.45): b = v.poser((x, z), (1, 0)); b.rue_y = None; h = float(v.sol([x, z])[0]); place_ronde(b, (0, h - .3, 0), r, .76); v.plantes.append((sorte, x, h + .46, z, k, None))
    def jarre(x, z, sorte="agave", k=.62, ton=TERRE): b = v.poser((x, z), (1, 0)); b.rue_y = None; h = float(v.sol([x, z])[0]); p = np.array([0, h, 0.]); b.piece("tube", [p, p + Y * .10, p + Y * .45, p + Y * .72, p + Y * .80], [.20, .24, .36, .27, .32], ton, n=10); v.plantes.append((sorte, x, h + .78, z, k, None))
    def tables(x, z, sens, n, ton, pas=2.7, toile=CREME):
        b = v.poser((x, z), sens); b.rue_y = None; h = float(v.sol([x, z])[0])
        for i in range(n): b.fin = 0; parasol(b, i * pas, 0, h, 1.25, ton=toile); b.fin = 1; table(b, i * pas + .55, .25, h, ton); chaise(b, i * pas + .55 - .70, .25, h, -np.pi / 2, ton); chaise(b, i * pas + .55 + .70, .25, h, np.pi / 2, ton)
        b.fin = 0
    rond(-171, 119.5, "olivier", 1.05); tables(-188., 114.5, (.90, .42), 4, BLEU[1]); tables(-160., 121., (.90, -.42), 4, BLEU[1])
    rond(-1., 35.5, "olivier", 1.2, 1.6); tables(14., 37.5, (1, .04), 5, TURQ[1], toile=BLANC); [v.plantes.append(("palmier", x, float(v.sol([x, z])[0]), z, k, None)) for x, z, k in ((46.6, 25.2, 1.1), (45.8, 42.6, 1.25))]; [jarre(*q) for q in ((47.4, 29.2), (47.4, 36.2))]
    rond(-294.5, 7.5, "figuier", 1.05, 1.4); tables(-296.4, -9., (-.41, .912), 4, BLEU[1], 2.9); [jarre(*q) for q in ((-302.4, 4.6), (-293.6, -13.), (-280.2, 24.6))]   # la terrasse du moulin, face à la mer
    mosaique(v, 44.3, 31.8, 2.8, np.pi / 8); mosaique(v, -277., 8., 2.9)
    b = v.poser((42.5, 39.5), (.8, .6)); b.rue_y = None; fanion(v, b, (0, float(v.sol([42.5, 39.5])[0]), 0), 7.5)


BORD = (("agave", 4), ("barbarie", 2.5), ("bougainvillier", 2.2), ("laurier", 2), ("thym", 4), ("genet", 2), ("epis", 2.5)); ARBRES = (("cypres", 5), ("olivier", 2), ("figuier", 1), ("citronnier", 1)); CHAMP = (("olivier", 3), ("figuier", 1), ("barbarie", 3), ("cypres", 1.2), ("agave", 2), ("epis", 2), ("genet", 2))
ROCHE = (("barbarie", 4), ("agave", 3), ("caprier", 3), ("thym", 3), ("genet", 2), ("epis", 2)); GREVE = (("thym", 4), ("epis", 4), ("genet", 2), ("agave", 1.5), ("tamaris", .7)); PRES = (("olivier", 6), ("figuier", 1.2), ("barbarie", 1.6), ("cypres", .9)); FLEURS = (("epis", 5), ("thym", 4), ("genet", 2.5), ("agave", 2), ("barbarie", 1.5))
ESPACE = {"agave": .9, "barbarie": 1.1, "bougainvillier": 1.2, "laurier": 1., "genet": .7, "thym": .6, "epis": .6, "caprier": .6, "olivier": 2.6, "figuier": 2., "cypres": 1.2, "citronnier": 1.2, "tamaris": 2.2, "hampe": .6}
#        de u0 à u1, côté, de d0 à d1 mètres du bord, un essai tous les « pas » mètres, quoi
SEMIS = [(1326, 1392, 1, .9, 9, 1.5, BORD), (1326, 1392, 1, 4, 52, 5, ARBRES), (1326, 1392, -1, 4, 40, 5.5, CHAMP), *(q for a, b in ((1444, 1560), (1622, 1762), (1812, 2662)) for q in ((a, b, 1, .9, 9, 1.0, BORD), (a, b, 1, 4, 52, 5, ARBRES), (a, b, -1, 4, 40, 5.5, CHAMP))),
         (4, 186, 1, 17.5, 36, 2.2, ROCHE), (206, 640, 1, 1.0, 12, 1.8, ROCHE), (206, 640, 1, 9, 30, 3.5, ROCHE), (232, 655, -1, 1.2, 16, 2.0, GREVE), (650, 700, 1, 1., 20, 2., FLEURS), (700, 890, 1, 1., 24, 1.6, FLEURS), (700, 890, -1, 1., 12, 1.6, FLEURS), (700, 890, -1, 6, 46, 3.2, PRES), (700, 890, 1, 10, 26, 6., PRES),
         (890, 1112, 1, 1., 14, 1.6, FLEURS), (890, 1112, 1, 7, 44, 3.4, PRES), (930, 1112, -1, 1., 14, 1.6, FLEURS), (930, 1112, -1, 7, 60, 2.4, PRES), *((a, b, c, 1.1, 15, 1.35, FLEURS) for a, b, c in ((2664, 3012, 1), (3012, 3100, -1), (3092, 3720, 1), (3092, 3720, -1), (3720, 4112, 1), (3720, 4112, -1))), (2664, 3012, -1, .9, 4.2, 2.2, FLEURS), (2664, 3012, 1, 4, 26, 5., ROCHE), (2664, 3090, -1, 13, 62, 6.5, PRES), (3092, 3440, 1, 6, 30, 5., PRES), (3440, 3720, 1, 6, 28, 6., ROCHE), (3100, 3500, -1, 7, 60, 3.6, PRES), (3500, 3720, -1, 11, 60, 4., PRES),
         (3720, 4040, -1, 8, 52, 3.2, PRES), (3720, 4112, 1, 7, 46, 4., PRES), (1112, 1300, -1, 1.2, 12, 2., FLEURS), (1112, 1300, -1, 6, 40, 5., PRES), (1165, 1326, 1, 1., 12, 1.5, FLEURS), (1165, 1326, 1, 7, 50, 3.2, PRES),
         # les talus où l'herbe dorée manque : ils restaient nus au premier plan
         (206, 300, 1, 1.2, 8, 1.6, ROCHE), (440, 650, 1, 1.2, 12, 1.5, FLEURS), (740, 860, -1, 1.2, 12, 1.8, FLEURS), (940, 1020, 1, 1.2, 13, 1.6, FLEURS), (3110, 3190, -1, 1.2, 13, 1.7, FLEURS), (3230, 3460, -1, 1.2, 13, 1.6, FLEURS), (3590, 3760, -1, 1.2, 14, 1.6, FLEURS)]
FAMILLES = (("thym", "thym", "genet"), ("thym", "epis", "thym"), ("genet", "epis", "thym"), ("agave", "thym", "epis"), ("thym", "thym", "caprier"), ("epis", "epis", "thym"))
#        de u0 à u1, côté, de d0 à d1 mètres du bord, un bouquet tous les « pas » mètres : des coussins serrés, le plus gros au milieu, comme dans la vraie garrigue
BOUQUETS = [(206, 640, 1, 1.4, 11, 6.5), (232, 655, -1, 1.6, 13, 10.), (650, 890, 1, 1.5, 20, 7.), (700, 890, -1, 1.5, 24, 10.), (890, 1112, 1, 1.5, 22, 7.), (930, 1112, -1, 1.5, 24, 11.), (1112, 1300, -1, 1.5, 18, 12.), (1165, 1326, 1, 1.5, 18, 12.),
            (2664, 3012, 1, 1.4, 14, 10.), (3012, 3100, -1, 1.4, 16, 9.), (3092, 3720, 1, 1.5, 16, 9.), (3092, 3720, -1, 1.4, 22, 7.), (3720, 4112, 1, 1.5, 22, 9.), (3720, 4112, -1, 1.4, 24, 9.)]
def planter(v):
    """le jardin : les pots et les cours, puis ce qui pousse entre les maisons, au bord de la route et dans les champs"""
    from grece_nappe import BORD as BORD_DALLES, COIN
    from grece_peinture import garrigue, sans_herbe
    from grece_plantes import Jardin
    from scipy.spatial import cKDTree
    J = v.jardin = Jardin(v); g = np.random.default_rng(91); bati, seme = (emprise(v, -640, -460, 2800, 880, True, q) for q in (True, False)); roule = lambda x, z: float(v.R.roule(np.array([x]), np.array([z]))[0]); libre = lambda x, z, e: seme([x], [z])[0] > e and roule(x, z) > max(e, .75) + .1; terre = lambda P: np.minimum(v.R.roule(*P.T), BORD_DALLES + polygone(COIN, *P.T)) > .97; pris = {}
    def place(x, z, r):   # deux arbres ne se touchent pas
        i, j = int(x // 6), int(z // 6)
        if any(np.hypot(x - a, z - b) < r + q for di in (-1, 0, 1) for dj in (-1, 0, 1) for a, b, q in pris.get((i + di, j + dj), ())): return False
        pris.setdefault((i, j), []).append((x, z, r)); return True
    def talus(u0, u1, cote, d0, d1, pas, mel, graine):
        h = np.random.default_rng(graine); u = u0
        while u < u1:
            u += h.uniform(.5, 1.5) * pas; d = demi(u) + d0 + (d1 - d0) * h.random() ** 1.3; x, z = v.point(u, d * cote); f = tirage(h, *mel); e = ESPACE[f]
            if not libre(x, z, e) or v.R.eau(np.array([x]), np.array([z]))[0] < 2.5 or not place(x, z, e): continue
            k = {"bougainvillier": h.uniform(1.6, 2.4), "agave": h.uniform(.65, 1.05), "barbarie": h.uniform(.7, 1.1), "cypres": h.uniform(.55, 1.), "olivier": h.uniform(.7, 1.05), "figuier": h.uniform(.7, 1.), "tamaris": h.uniform(.6, .9)}.get(f, h.uniform(.8, 1.25)); J.planter(f, x, float(v.sol([x, z])[0]), z, k, roses(h) if f[0] == "b" and f[1] == "o" else None)
    seules = [q for q in v.plantes if q[0] in ("grimper", "geranium", "basilic", "agave") or not J.murs.dedans(q[1:4])]; J.enfermees = len(v.plantes) - len(seules); v.plantes = seules   # derrière un mur de jardin, il y avait parfois la maison du voisin
    for q in v.plantes: J.grimper(*q[1:]) if q[0] == "grimper" else J.planter(*q[:4], q[4] if q[4] is not None else 1., *q[5:])
    for i, q in enumerate(SEMIS): talus(*q, 200 + i)
    def bouquet(h, c, u):
        F = FAMILLES[h.integers(len(FAMILLES))]; n = h.integers(4, 9); r = h.uniform(.9, 2.0)
        for i in range(n):
            a = i * 2.4 + h.normal(0, .3) + u; q = r * np.sqrt((i + .15) / n); x, z = c + q * np.array([np.cos(a), np.sin(a)]); f = F[0] if i < 2 else F[h.integers(3)]; k = h.uniform(1.0, 1.45) if i < 2 else h.uniform(.55, 1.05)
            if libre(x, z, .55 * ESPACE[f] * k) and v.R.eau(np.array([x]), np.array([z]))[0] > 2.5 and place(x, z, .30 * k): J.planter(f, x, float(v.sol([x, z])[0]), z, k * (.75 if f == "agave" else 1.))
    def bouquets(u0, u1, cote, d0, d1, pas, graine):
        h = np.random.default_rng(graine); u = u0
        while u < u1: u += h.uniform(.55, 1.45) * pas; d = demi(u) + d0 + (d1 - d0) * h.random() ** 1.25; bouquet(h, v.point(u, d * cote), u)
    def combler(u0, u1, cote, graine):   # un tour de plus : jamais dix mètres de talus, près de la route, où presque rien ne pousse
        h, n = np.random.default_rng(graine), 0
        for u in np.arange(u0 + 5., u1 - 3., 5.):
            c = v.point(u, cote * (demi(u) + 5.5)); autour = sum(np.hypot(c[0] - a, c[1] - b) < 5. for i in range(-1, 2) for j in range(-1, 2) for a, b, _ in pris.get((int(c[0] // 6) + i, int(c[1] // 6) + j), ()))
            if autour < 5: bouquet(h, v.point(u + h.uniform(-2, 2), cote * (demi(u) + h.uniform(2.4, 9.))), u); n += 1
        return n
    for i, q in enumerate(BOUQUETS): bouquets(*q, 400 + i)
    v.combles = sum(combler(*q[:3], 500 + i) for i, q in enumerate(BOUQUETS))
    h, J.g = J.g, np.random.default_rng(97)   # les petits jardins fermés, avec leur propre hasard
    for f, x, z, k in v.clos: J.planter(f, x, float(v.sol([x, z])[0]), z, k, roses(J.g) if f == "bougainvillier" else None)
    J.g = h
    J.ecartees = J.degager(); J.recollees = J.recoller(v.L); J.bouts = grece_ordre.branches(J)
    u, c = (np.concatenate(q) for q in zip(*((np.arange(a, b, p), np.full(len(np.arange(a, b, p)), s)) for a, b, s, p in ((1322, 2668, 1, .22), (1322, 2668, -1, .5), (190, 1322, 1, .20), (190, 1322, -1, .20), (2664, 4112, 1, .21), (2664, 4112, -1, .21))))); n = len(u); d = demi(u) + .95 + 17 * g.random(n) ** 1.7; P = v.point(u + g.random(n), d * c); y = v.sol(P); l = g.uniform(.35, .85, n)   # les petites touffes, au pied de tout ça
    k = (bati(*P.T) > .35) & terre(P) & (v.R.eau(*P.T) > 1.5); s = g.choice(8, n, p=(.22, .10, .17, .16, .12, .11, .05, .07)); J.touffe += [(x, h - .03, z, a, a * .63, q) for (x, z), h, a, q in zip(P[k], y[k], l[k], s[k])]
    # l'herbe dorée, en plages : serrée au cœur d'une plage, de plus en plus rare loin de la route ; là même où le sol est peint en doré
    u, c = (np.concatenate(q) for q in zip(*((np.arange(a, b, p), np.full(len(np.arange(a, b, p)), s)) for a, b, s, p in ((206, 1322, 1, .055), (232, 1322, -1, .055), (2664, 4112, 1, .055), (2664, 4112, -1, .055))))); n = len(u); d = demi(u) + 1.1 + 25 * g.random(n) ** 1.35; P = v.point(u + g.random(n), d * c); q = garrigue(v.R, *P.T)
    k = (g.random(n) < .92 * q ** 1.3) & (bati(*P.T) > .35) & terre(P) & (v.R.eau(*P.T) > 2.); y = v.sol(P); l = g.uniform(.45, 1.0, n) * (.78 + .30 * q); s = g.choice(6, n, p=(.36, .16, .35, .05, .03, .05)); J.touffe += [(x, h - .03, z, a, a * .63, e) for (x, z), h, a, e in zip(P[k], y[k], l[k], s[k])]; v.herbes = int(k.sum())
    # les fleurs des champs, au printemps : réunies en plages, une couleur par plage ; ni au port, ni sur la falaise rouge
    v.fleurs = 0
    for g, L in ((g, ((646, 1322, 1, .075), (646, 1322, -1, .075), (1322, 2660, 1, .12), (2664, 4112, 1, .075), (2664, 4112, -1, .075))), (np.random.default_rng(98), ((480, 646, 1, .075),))):
        u, c = (np.concatenate(q) for q in zip(*((np.arange(a, b, p), np.full(len(np.arange(a, b, p)), s)) for a, b, s, p in L))); n = len(u); d = demi(u) + 1.05 + 19 * g.random(n) ** 1.45; P = v.point(u + g.random(n), d * c); B = np.array([bruit(*P.T, t, s) for t, s in ((15., 301), (17., 302), (13., 303), (15., 304))]); q = B.argmax(0)
        k = (B.max(0) + g.normal(0, .13, n) > 1.42 - .5 * sans_herbe(*P.T)) & (bati(*P.T) > .35) & terre(P) & (v.R.eau(*P.T) > 3.); s = np.array([(8, 9, 9, 14), (10, 11, 11, 14), (12, 12, 12, 15), (13, 13, 15, 15)])[q, g.integers(0, 4, n)]; l = g.uniform(.46, .80, n); y = v.sol(P); J.touffe += [(x, h - .03, z, a, a * .63, e) for (x, z), h, a, e in zip(P[k], y[k], l[k], s[k])]; v.fleurs += int(k.sum())
    d = cKDTree(v.clos_ligne).query([(q[0], q[2]) for q in J.touffe])[0]; J.touffe = [q for q, e in zip(J.touffe, d) if e > .2 + .45 * q[3]]   # une touffe à cheval sur un mur de jardin dépassait du côté de la rue


def flancs(v, graine=61):
    """les murs nus qu'on voit de la route : une fenêtre ou deux par étage, leurs volets, parfois une bougainvillée au coin ; une chapelle n'a qu'une petite fenêtre en arc.
    Des rayons partent de chaque fenêtre possible : derrière elle, le mur ; devant elle, un mètre libre ; et la route en face, d'au moins deux endroits. Sinon, pas de fenêtre"""
    from grece_formes import Plan, triangles
    from grece_lumiere import Scene
    from scipy.spatial import cKDTree
    g = np.random.default_rng(graine); C = np.c_[v.R.chemin[:2]]; Yc = v.sol(C) + 2.1; T, K = triangles(v.L); scene = Scene(T, K); M, W, n = [], [], 0
    for b in list(v.L):
        if getattr(b, "muret", False) or getattr(b, "flot", None) is not None or b.lieu[0] > 1875: continue
        for c in list(b.cartes):
            if type(c) is not Plan or c.trous or c.pres or c.fin or abs(c.v[1]) < .9: continue
            P = c.o + c.F[:, :1] * c.u + c.F[:, 1:] * c.v; k = un(np.array([c.u[0], c.u[2]])); a = (P[:, [0, 2]] @ k).min(); l = (P[:, [0, 2]] @ k).max() - a; haut = P[:, 1].max(); nx = np.array([-k[1], k[0]]); m = P[:, [0, 2]].mean(0); m = m + k * (a + l / 2 - m @ k)
            if l < 2.7 or haut - P[:, 1].min() < 2.4 or c.n[0] * nx[0] + c.n[2] * nx[1] < .5: continue
            i = np.array(v.R.arbre.query_ball_point(m, 135.), int); i = np.sort(i)[::3]; D = C[i] - m; d = np.linalg.norm(D, axis=1); q = D @ nx > .22 * d; i, d = i[q], d[q]
            if not len(i): continue
            i = i[np.linspace(0, len(i) - 1, min(len(i), 16)).astype(int)]; o = m - k * l / 2; sol = max(float(v.sol(o + k * s + nx * .3)[0]) for s in (l * .2, l * .5, l * .8))
            if haut - sol < 2.7: continue
            saint = getattr(b, "saint", False); cols = [l / 2] if l < 5.2 or saint else [l * .29, l * .71] if l < 10.5 else [l * .2, l * .5, l * .8]; rangs = [sol + 1.6] if saint else [*np.arange(sol + 1.15, haut - 1.42, 3.)] or [haut - 1.85]; haute = haut - 2.0; rangs += [haute] * int(not saint and haute - rangs[-1] > 1.75)
            for y in rangs + ([haute] if not saint and haute - rangs[-1] > .4 else []): W += [(len(M), x, y, y == haute and y not in rangs) for x in cols]   # la dernière rangée : au ras du toit, pour un mur caché en bas
            M.append((b, o, k, nx, l, i, float(d.min()), sol, haut))
    m, x, y, secours = (np.array(q) for q in zip(*W)); O, K_, N = (np.array([q[j] for q in M])[m] for j in (1, 2, 3)); d3 = lambda q: np.c_[q[:, 0], np.zeros(len(q)), q[:, 1]]; c0 = O + K_ * x[:, None]; c0 = np.c_[c0[:, 0], y + .55, c0[:, 1]]; N, K_ = d3(N), d3(K_); bon = np.ones(len(m), bool); vu = np.zeros(len(m), int)
    for e, h in ((0, 0), (-.95, -.5), (.95, -.5), (-.95, .72), (.95, .72)):
        p = c0 + K_ * e + [0, h, 0]; r = scene.S.run((p + N * .4).astype("f4"), (-N).astype("f4"), query="DISTANCE"); bon &= np.abs(r - .4) < .05; bon &= scene.libre(p + N * .08, N, 1.05)
    T = [b.tri("dessins")[:2] for b in v.L if b.dessins]; P = np.concatenate([q[0] for q in T]); Np = np.concatenate([q[1][:, 0] for q in T]); proche = cKDTree(P.mean(1))   # ce qui est déjà dessiné là : une porte, une fenêtre, une frise
    for q in np.flatnonzero(bon):
        w = np.array(proche.query_ball_point(c0[q], 3.4), int)
        if not len(w): continue
        w = w[Np[w] @ N[q] > .8]; D = P[w] - c0[q]; e, h, n_ = D @ K_[q], D[..., 1], D @ N[q]; bon[q] = not ((e.max(1) > -1.15) & (e.min(1) < 1.15) & (h.max(1) > -.95) & (h.min(1) < .95) & (np.abs(n_).max(1) < .6)).any()
    j = np.flatnonzero(bon); A = np.repeat(j, [len(M[q][5]) for q in m[j]]); B = np.concatenate([M[q][5] for q in m[j]]); oeil = np.c_[C[B, 0], Yc[B], C[B, 1]]; clair = np.ones(len(A), bool)
    for e, h in ((0, 0), (-.45, .4), (.45, .4)): p = c0[A] + K_[A] * e + [0, h, 0] + N[A] * .06; D = oeil - p; r = np.linalg.norm(D, axis=1); clair &= scene.libre(p, D / r[:, None], r - .6)
    np.add.at(vu, A, clair); bon &= vu >= np.minimum(2, np.array([len(M[q][5]) for q in m])); pres = np.full(len(m), 999.); np.minimum.at(pres, A[clair], np.linalg.norm(oeil - c0[A], axis=1)[clair])
    faites = []
    def libre(w):
        if any(N[w] @ N[e] > .8 and abs((c0[w] - c0[e]) @ N[w]) < .6 and abs((c0[w] - c0[e]) @ K_[w]) < 2.2 and abs(y[w] - y[e]) < 1.6 for e in faites): return False   # deux murs l'un contre l'autre : une seule fenêtre
        faites.append(w); return True
    for q, (b, o, k, nx, l, i, d, sol, haut) in enumerate(M):
        ici = np.flatnonzero((m == q) & bon & ~secours); ici = ici if len(ici) else np.flatnonzero((m == q) & bon); ici = np.array([w for w in ici if libre(w)], int)
        if not len(ici): continue
        t = max((np.asarray(e[3])[0] for e in b.dessins), key=lambda e: np.ptp(e[1])) if b.dessins else BLEU   # la couleur de ses volets
        d = pres[ici].min(); f = v.poser(o, k, o + k * l / 2); f.rue_y = None; f.muret = True; f.sobre = d > 42; n += 1
        for w in ici:
            a, h = x[w], y[w]
            if getattr(b, "saint", False): f.dessin((0, 0, .03), S, Y, forme(a - .3, h + .1, .6, 1.05, .3), "petite", verre(BLEU), sort=.01); continue
            f.dessin((0, 0, .03), S, Y, forme(a - .4, h, .8, 1.1), "fenetre", verre(t), sort=.01); [f.dessin((e, h, .045), S, Y, (.42, 1.1), "volet", t) for e in (a - .85, a + .43)]
            if not f.sobre: f.fin = 1; f.bloc((a - .52, h - .10, 0), (a + .52, h, .11), BLANC, "bd"); f.fin = 0
        p = C[i[np.linalg.norm(C[i] - o, axis=1).argmin()]]; e = min((o + k * .7 + nx * .5, o + k * (l - .7) + nx * .5), key=lambda e: np.hypot(*(e - p)))
        if not getattr(b, "saint", False) and g.random() < (.55 if d < 30 else .25) and float(v.R.roule(*e[:, None])[0]) > .9 and scene.libre(np.array([[e[0], sol + 1.2, e[1]]]), np.array([[nx[0], 0, nx[1]]]), 1.)[0] and np.ptp(v.sol(e + np.array([(0, 0), (.9, 0), (-.9, 0), (0, .9), (0, -.9)]))) < 1.1: v.plantes.append(("bougainvillier", e[0], float(v.sol(e)[0]), e[1], g.uniform(1.9, 2.8), roses(g)))
    return n


def emprise(v, x0, z0, l, h, mur=False, clos=True):
    """la distance à la maison la plus proche, un point par mètre -> bati(x, z) ; mur : aussi aux murets, et à ce qui est posé à même la terre (« nu » : rochers, ruches, moulin) ; clos : et aux petits jardins fermés"""
    import cv2
    from scipy import ndimage
    from grece_formes import triangles
    T, _ = triangles([b for b in v.L if (mur or not (getattr(b, "muret", False) or getattr(b, "nu", False))) and (clos or not getattr(b, "clos", False))]); P = T[:, :, [0, 2]] - [x0, z0]; a = P[:, 1] - P[:, 0]; b = P[:, 2] - P[:, 0]; k = np.abs(a[:, 0] * b[:, 1] - a[:, 1] * b[:, 0]) > .2; M = np.zeros((int(h), int(l)), np.uint8)
    for p in np.round(P[k] * 16).astype(np.int32): cv2.fillConvexPoly(M, p, 1, shift=4)
    D = cv2.distanceTransform(1 - M, cv2.DIST_L2, 5); return lambda x, z: ndimage.map_coordinates(D, [np.asarray(z) - z0, np.asarray(x) - x0], order=1, mode="nearest")
