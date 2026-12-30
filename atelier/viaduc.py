"""Le viaduc d'Abrest, d'après la vidéo, sa place sur la carte (© les contributeurs d'OpenStreetMap) et l'article de Wikipédia : huit arches de pierre, bâties de 1914 à 1924. Une petite, du côté du coteau, où passe
une voie ferrée ; puis sept grandes, qui enjambent l'Allier. Il est en biais : ses piles suivent la rivière (66 degrés), et le chemin avec elles. On passe sous la première grande arche, contre sa culée.
    python outils/maisons.py viaduc dossier : le regarder"""
import numpy as np
import voie_trace
from batiment import Maison, V3, S, Y, O

LONG = float(np.hypot(*(voie_trace.VIADUC[1] - voie_trace.VIADUC[0]))); W = voie_trace.DEMI_PONT; BIAIS = -.456   # à o mètres de côté, tout se décale de BIAIS × o le long du pont
DEBUT, PAS, VIDE = 28.7, 39.9, 34.9   # où naît la première grande arche ; d'une arche à la suivante ; sa largeur. Entre deux, la pile
NAISS, FLECHE, ANNEAU, TAB = 4.7, 9.9, 1.15, 16.3   # au-dessus du chemin : la naissance des arches ; ce qu'elles montent ; l'épaisseur de l'arc ; le haut des murs
PETITE = (7.6, 4.3, 7.6)   # la petite arche : son milieu, son rayon, sa naissance
PIERRE = [(92, 91, 96), (138, 137, 138), (171, 168, 161)]; VOUTE = [(84, 83, 90), (122, 121, 126), (150, 148, 146)]; ARC = [(96, 95, 98), (152, 150, 147), (184, 181, 172)]; BOSSE = [(74, 74, 80), (132, 132, 134), (178, 176, 168)]
CORDON, CALCAIRE, ROUILLE, JOINT = (166, 165, 160), (186, 184, 178), (122, 74, 58), (62, 61, 68)


def pan(m, a, b, d, vers, tons, motif=None, forme=None, **k):
    """une face plate : a son coin, b dans le sens des rangs, d de l'autre côté (pas forcément d'équerre) ; elle regarde vers « vers ». forme : ses points, comptés le long de ab et d'équerre"""
    a, b, d = (np.asarray(v, float) for v in (a, b, d)); u = b - a; L = np.linalg.norm(u); u = u / L; w = d - a; x = w @ u; v = w - x * u; H = np.linalg.norm(v); v = v / H; F = np.array([(0, 0), (L, 0), (L + x, H), (x, H)]) if forme is None else np.array(forme, float)
    if np.cross(u, v) @ np.asarray(vers, float) < 0: a, u, F = a + u * L, -u, np.c_[L - F[:, 0], F[:, 1]]
    m.surface(a, u, v, F, tons, motif=motif, **k)


fin = lambda s: 1.5 if s < 72 else 4.4   # la lumière se calcule plus serré là où le chemin passe
lieu = lambda s, y, o: V3(s + BIAIS * o, y, o)   # un point du pont en biais


def arc(c, r, n0, f, n):
    """les points d'une arche, d'une naissance à l'autre : le long, la hauteur"""
    a = np.linspace(np.pi, 0, n + 1); return np.c_[c + r * np.cos(a), n0 + f * np.sin(a)]


def arche(m, P, pas=2.2):
    """le dessous d'une arche, son arc de pierre sur les deux faces, et le joint sombre au milieu de la voûte"""
    c = P.mean(0) * [1, 0] + [0, P[0, 1]]; longe = 0.
    for p, q in zip(P, P[1:]):
        l = np.hypot(*(q - p)); milieu = V3(c[0], c[1], 0) - V3((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, 0); milieu[1] = min(milieu[1], -.02)
        pan(m, lieu(p[0], p[1], W + .07), lieu(p[0], p[1], -W - .07), lieu(q[0], q[1], W + .07), milieu, VOUTE, "moellons", cale=(0, -(longe % 3.2)), pas=fin(p[0])); longe += l
        t = V3(q[0] - p[0], q[1] - p[1], 0) / l; n = -milieu / np.linalg.norm(milieu); n = n - t * (n @ t); n /= np.linalg.norm(n); a, b = lieu(p[0], p[1], .13) - n * .02, lieu(q[0], q[1], .13) - n * .02; m.surface(a, (lieu(0, 0, -1) - lieu(0, 0, 0)) / np.hypot(1, BIAIS), t, (.26 * np.hypot(1, BIAIS), l), JOINT, cache=False) if np.cross(lieu(0, 0, -1), t) @ milieu > 0 else m.surface(b, (lieu(0, 0, -1) - lieu(0, 0, 0)) / np.hypot(1, BIAIS), -t, (.26 * np.hypot(1, BIAIS), l), JOINT, cache=False)
    D = np.gradient(P, axis=0); N = np.c_[-D[:, 1], D[:, 0]] / np.hypot(*D.T)[:, None]; Q = P + N * ANNEAU   # l'arc, un peu en avant du mur
    for o in (W + .07, -W - .07):
        for a, b, c_, d in zip(P, P[1:], Q[1:], Q): t = (b - a) / np.hypot(*(b - a)); n = np.array([-t[1], t[0]]); F = [((v - a) @ t, (v - a) @ n) for v in (a, b, c_, d)]; pan(m, lieu(*a, o), lieu(*b, o), lieu(*a, o) + V3(*n, 0), (0, 0, o), ARC, "claveaux", F, etire=True, cache=False, pas=4.4)
    return Q


def murs(m, arches, bas):
    """les deux faces, du dessus des arcs jusqu'au trottoir ; bas(s) : où elles s'arrêtent là où il n'y a pas d'arche"""
    coupes = {-3., LONG + 5}
    for P in arches: coupes |= set(P[:, 0].tolist())
    coupes = np.array(sorted(coupes | set(np.arange(-.6, LONG + 5, 4.4).tolist()))); coupes = coupes[np.r_[True, np.diff(coupes) > .02]]
    def dessous(s, cote):   # la hauteur du dessous du mur en s, vu juste à gauche ou juste à droite
        e = s + cote * 1e-3
        for P in arches:
            if P[0, 0] < e < P[-1, 0]: return float(np.interp(s, *P.T)) + .3
        return bas
    for a, b in zip(coupes, coupes[1:]):
        y0, y1 = dessous(a, 1), dessous(b, -1)
        for o in (W, -W): g = np.sign(o); base = lieu(0, bas, o); F = [(a * g, y0 - bas), (b * g, y1 - bas), (b * g, TAB - bas), (a * g, TAB - bas)]; m.surface(base, S * g, Y, F, PIERRE, motif="moellons", pas=fin(a))


def pile(m, a, b, bas, becs=True):
    """le pied d'une pile : de gros blocs bombés jusqu'à la naissance des arches, un cordon, et un éperon à chaque bout contre le courant. a, b : où il commence et finit"""
    def tour(e, bec):   # le contour du pied, agrandi de e
        c = (a + b) / 2; l = (b - a) / 2 + e; w = W + .3 + e; Q = [(c - l, w), (c + l, w)]; R = [(c + l, -w), (c - l, -w)]
        return [lieu(s, 0, o) for s, o in ([Q[0], (c, w + bec + e * .4), Q[1], R[0], (c, -w - bec - e * .4), R[1]] if becs else [Q[0], Q[1], R[0], R[1]])]
    T, C = tour(0, 2.), tour(.16, 2.); g = lambda P, y: [V3(p[0], y, p[2]) for p in P]; c = lieu((a + b) / 2, 0, 0)
    for P, y0, y1, ton, motif in ((T, bas, NAISS - .5, BOSSE, "bossage"), (C, NAISS - .5, NAISS - .12, CORDON, None)):
        for p, q in zip(g(P, y0), g(P, y0)[1:] + g(P, y0)[:1]): v = (p + q) / 2 - c; pan(m, p, q, p + Y * (y1 - y0), V3(v[0], 0, v[2]), ton, motif, **({"cale": (0, (y1 - y0) % 1.25), "pas": 2.8} if motif else {}))
    P = g(C, NAISS - .12); n = len(P); D = [lieu(a, NAISS + .04, W), lieu(b, NAISS + .04, W), lieu(b, NAISS + .04, -W), lieu(a, NAISS + .04, -W)]   # le dessus du cordon, puis les chaperons des éperons
    if becs:
        for i, d in ((0, 0), (3, 2)): p, q, r = P[i], P[(i + 1) % n], P[(i + 2) % n]; h = V3(*(D[d] + D[(d + 1) % 4]) / 2) + Y * 1.5; [m._tri(t, [f / np.linalg.norm(f)] * 3, CORDON, True) for t in ((p, q, h), (q, r, h)) for f in [np.cross(t[1] - t[0], t[2] - t[0])] for f in [f * np.sign(f[1])]]
    F = [P[0], P[-3 if becs else 1], P[-2 if becs else 2], P[-1]] if not becs else [P[0], P[2], P[3], P[5]]; pan(m, F[0], F[1], F[3], Y, CORDON)


def culee(m, a, b, bas):
    """le pied de la première arche, tout contre le chemin : ses rangs de gros blocs sont de vrais reliefs, avec un creux entre deux"""
    n = int((NAISS - .5 - bas) / .62); w = W + .34
    def ceinture(y0, y1, e0, e1, tons, motif=None, rang=0):   # la face avant, celle du chemin, la face arrière ; e : de combien elle avance, en bas et en haut
        for (s0, o0, a0, b0), (s1, o1, a1, b1), vers in (((a, w, 0, 1), (b, w, 1, 1), (0, 0, 1)), ((b, w, 1, 1), (b, -w, 1, -1), (1, 0, -BIAIS)), ((b, -w, 1, -1), (a, -w, 0, -1), (0, 0, -1))):
            p = lambda s, o, q, g, y, e: lieu(s + q * e, y, o + g * e); A, B_, C, D = p(s0, o0, a0, b0, y0, e0), p(s1, o1, a1, b1, y0, e0), p(s1, o1, a1, b1, y1, e1), p(s0, o0, a0, b0, y1, e1)
            if motif: pan(m, A, B_, D, vers, tons, motif, cale=(.7 * rang, -.12), pas=1.4)
            else:
                for t in ((A, B_, C), (A, C, D)): f = np.cross(t[1] - t[0], t[2] - t[0]); f = f * np.sign(f @ V3(*vers)); m._tri(t if np.cross(t[1] - t[0], t[2] - t[0]) @ V3(*vers) > 0 else t[::-1], [f / np.linalg.norm(f)] * 3, tons)
    for i in range(n):
        y = NAISS - .5 - (n - i) * .62; ceinture(y, y + .03, .05, .05, (96, 95, 100)); ceinture(y + .03, y + .09, .05, .13, (112, 111, 114)); ceinture(y + .09, y + .55, .13, .13, BOSSE, "bossage", i % 2); ceinture(y + .55, y + .62, .13, .05, BOSSE[2])   # un creux étroit, couleur de pierre à l'ombre : large et noir, on aurait dit des étagères (30/12)
    ceinture(NAISS - .5, NAISS - .16, .24, .24, CORDON); ceinture(NAISS - .16, NAISS + .25, .24, -.3, (150, 149, 146)); ceinture(NAISS - .5, NAISS - .499, .0, .24, JOINT)


def trottoir(m):
    """en haut : un parapet de pierre sur la culée ; puis, au-dessus de la rivière, le trottoir sur ses consoles et sa rambarde de fer rouillée"""
    t0, t1 = 25.2, LONG - 8
    for o in (W, -W):
        g = np.sign(o)
        for a, b in ((-3., t0), (t1, LONG + 5)): p = lieu(a, TAB, o); q = lieu(b, TAB, o); m.boite((p[0], TAB, o - g * .34), (q[0], TAB + 1.55, o + g * .06), PIERRE[1], "bf" if g > 0 else "bd", cache=True, pas=3.); pan(m, (p[0], TAB, o + g * .06), (q[0], TAB, o + g * .06), (p[0], TAB + 1.55, o + g * .06), (0, 0, g), PIERRE, "moellons", pas=4.4); m.boite((p[0] - .05, TAB + 1.55, o - g * .4), (q[0] + .05, TAB + 1.72, o + g * .13), CORDON, "", pas=3.)
        p, q = lieu(t0, 0, o), lieu(t1, 0, o); m.boite((p[0], TAB, o - g * .3), (q[0], TAB + .3, o + g * 1.05), CORDON, "", cache=True, pas=3.6)
        for s in np.arange(t0 + .6, 80, 1.3): x = lieu(s, 0, o)[0]; m.boite((x - .19, TAB - .28, o), (x + .19, TAB, o + g * .92), PIERRE[1], "d" if g > 0 else "f"); m.boite((x - .19, TAB - .55, o), (x + .19, TAB - .28, o + g * .5), PIERRE[1], "dh" if g > 0 else "fh")
        x0, x1 = lieu(80, 0, o)[0], q[0]; pan(m, (x0, TAB - .55, o + g * .5), (x1, TAB - .55, o + g * .5), (x0, TAB, o + g * .5), (0, 0, g), [PIERRE[0], PIERRE[1], PIERRE[2]], "corbeaux", grille=True, cache=False)
        pan(m, (p[0], TAB + .3, o + g * .98), (q[0], TAB + .3, o + g * .98), (p[0], TAB + 1.32, o + g * .98), (0, 0, g), [ROUILLE] * 3, "barreaux", grille=True, cache=False, forme=[(0, 0), (q[0] - p[0], 0), (q[0] - p[0], .8), (0, .8)])
        for y in (.34, .8): m.profil([(-.035, -.04), (.035, -.04), (.035, .04), (-.035, .04)], (p[0], TAB + .3 + y, o + g * .98), -O, Y, S * (q[0] - p[0]), ROUILLE, pas=12)
    m.surface((-3 - W, TAB + .02, W), S, -O, (LONG + 8 + 2 * W, 2 * W), (120, 116, 112), pas=9.)   # le dessus : on ne le voit pas, mais il fait de l'ombre


def coulures(m, arches):
    """les traînées blanches du calcaire, qui descendent des joints"""
    h = np.random.default_rng(24)
    for P in arches[1:4]:
        Q = P + np.c_[-np.gradient(P, axis=0)[:, 1], np.gradient(P, axis=0)[:, 0]] / np.hypot(*np.gradient(P, axis=0).T)[:, None] * ANNEAU
        for o in (W, -W):
            for _ in range(6):
                s = h.uniform(P[0, 0] - 3.5, P[-1, 0] + 3.5); fond = float(np.interp(s, *Q.T)) + .4 if Q[0, 0] < s < Q[-1, 0] else NAISS + 3; mur = fond < TAB - 1.2 and h.random() < .6; y0 = h.uniform(fond, TAB - .7) if mur else fond - .5   # au mur, ou en haut d'une pierre de l'arc
                l, b = h.uniform(.7, 2.2), h.uniform(.07, .16); y1 = max(y0 - l, (float(np.interp(s, *P.T)) + .1) if P[0, 0] < s < P[-1, 0] else NAISS + .3); g = np.sign(o); p = lieu(s, 0, o)
                if y0 - y1 > .3: m.surface((p[0], 0, o + g * .1), S * g, Y, [(-b * .7, y0), (-b, y0 - .15 * l), (-b * .6, y1 + .25 * (y0 - y1)), (-b * .25, y1), (b * .2, y1), (b * .5, y1 + .3 * (y0 - y1)), (b, y0 - .2 * l), (b * .8, y0)], CALCAIRE, cache=False, pas=4)


def dresser(m, bas_culee):
    """tout le pont, dans la maison m ; ses hauteurs se comptent depuis le chemin"""
    bas = -4.2; arches = [arc(*PETITE[:2], PETITE[2], PETITE[1], 12)] + [arc(DEBUT + PAS * i + VIDE / 2, VIDE / 2, NAISS, FLECHE, 24) for i in range(7)]
    petite = arches[0]; pieds = np.r_[[(petite[0, 0], bas)], petite, [(petite[-1, 0], bas)]]   # la petite arche : ses murs descendent jusqu'au sol
    murs(m, [pieds, *arches[1:]], bas); [arche(m, P) for P in arches]
    for s, v in ((petite[0, 0], 1), (petite[-1, 0], -1)): pan(m, lieu(s, 2.5, W), lieu(s, 2.5, -W), lieu(s, PETITE[2], W), (v, 0, 0), VOUTE, "moellons")
    for i in range(6): a = DEBUT + PAS * i + VIDE; pile(m, a - .3, a + PAS - VIDE + .3, bas)
    culee(m, DEBUT - 3.2, DEBUT + .05, bas_culee); a = DEBUT + PAS * 6 + VIDE; pile(m, a - .3, a + 5, bas, False); trottoir(m); coulures(m, arches); return m


def poser(R):
    """-> le viaduc à sa place, et la hauteur du sol à son pied"""
    m = Maison(voie_trace.VIADUC[0], (voie_trace.VIADUC[1] - voie_trace.VIADUC[0]) / LONG); sol = lambda s, o: float(R.hauteur(*[[v] for v in m.poser(lieu(s, 0, o))[[0, 2]]])[0]) - R.sous_pont
    dresser(m, min(sol(DEBUT, o) for o in (-W, 0, W)) - .7); monter(m, R.sous_pont); return m, R.sous_pont


def batir(origine, sens): return dresser(Maison(np.array(origine, float) - [30, 0], sens), -.7)   # seul, pour outils/maisons.py
VUES = {"arrivee": ((14, 1.7, 34), (6, 7, 0), 60), "dessous": ((4.5, 1.7, 14), (5, 6, -8), 62), "pile": ((3.5, 1.6, 9), (-2, 3, 3), 60), "voute": ((5, 1.7, 2), (14, 13, -6), 70), "large": ((120, 22, 190), (110, 6, 0), 50), "retour": ((-6, 1.7, -26), (4, 7, 0), 60)}


def monter(m, y):
    """toute la maison, y mètres plus haut"""
    for L in (m.pleins, m.dessins, m.grilles):
        for i, f in enumerate(L): L[i] = (np.asarray(f[0], float) + [0, y, 0], *f[1:])
    m.caches = [c + [0, y, 0] for c in m.caches]


def volume():
    """les pleins du pont, vus de côté, pour son ombre au sol : plein(s, y) -> vrai si le mur est là ; y compté depuis le chemin"""
    P = [arc(*PETITE[:2], PETITE[2], PETITE[1], 40)] + [arc(DEBUT + PAS * i + VIDE / 2, VIDE / 2, NAISS, FLECHE, 60) for i in range(7)]
    def plein(s, y):
        dedans = (s > -3) & (s < LONG + 5) & (y < TAB + .6)
        for q in P: dedans &= ~((s > q[0, 0]) & (s < q[-1, 0]) & (y < np.interp(s, *q.T)))
        return dedans
    return plein


# --- le petit pont du chemin de fer : trois cents mètres après le viaduc, un fossé passe sous la voie ferrée, en haut du coteau ; le chemin le franchit sur des planches ---
OCRE = [(98, 90, 84), (150, 138, 120), (184, 170, 146)]; CIMENT, DALLE, RONDIN, LAME, POUTRE = (178, 174, 164), (204, 198, 186), (178, 150, 106), [(128, 112, 92), (164, 146, 122), (188, 172, 148)], (120, 104, 84)
def repere(R, i=voie_trace.PONCEAU):
    """le long du chemin (s), à droite de son milieu (o), comptés depuis le mètre i (le milieu du fossé) ; et le sol en (s, o)"""
    P = R.axe; m = Maison(P[i], P[i + 3] - P[i - 3]); return m, lambda s, o: float(R.hauteur(*[[v] for v in m.poser(V3(s, 0, o))[[0, 2]]])[0])


def dalle(R):
    """sous la grande arche, le chemin passe sur quatre dalles de ciment, au ras du sable, juste moins larges que lui ; chacune a son ton : un joint, trop fin, scintillerait. Pas de tranche : trois centimètres de haut feraient un trait en escalier"""
    i = int(np.abs(voie_trace.en_viaduc(*R.axe.T)[1]).argmin()); m, _ = repere(R, i); y = lambda s: float(np.interp(i + s, np.arange(R.n), R.y)) + .03; b, L = voie_trace.DEMI - .1, 4.6
    for s, ton in zip(L * np.arange(-2, 2), (1., .975, .99, .965)): p, q = s, s + L; pan(m, (p, y(p), b), (q, y(q), b), (p, y(p), -b), Y, tuple(round(c * ton) for c in DALLE), pas=1.1)
    return m, y(0)


def ponceau(R):
    """deux murs de vieille pierre qui descendent du talus de chaque côté du fossé, un dessus de ciment en pente ; en haut, le tablier, son parapet et sa rambarde"""
    m, sol = repere(R); y = float(R.y[voie_trace.PONCEAU]); F = voie_trace.FOSSE; bas, haut, bout, fond = y - 2., y + 5.05, -11.4, -21.; dessus = y + 3.75
    for c in (-1, 1):
        a, b = (-2.75, y + .3), (bout, haut); x0, x1 = c * (F - .12), c * (F + .5)
        for x, v in ((x0, -c), (x1, c)): pan(m, (x, bas, a[0]), (x, bas, b[0]), (x, bas + 1, a[0]), (v, 0, 0), OCRE, "moellons", [(0, 0), (a[0] - b[0], 0), (a[0] - b[0], b[1] - bas), (0, a[1] - bas)], pas=1.5)
        pan(m, (x0, bas, a[0]), (x1, bas, a[0]), (x0, a[1], a[0]), (0, 0, 1), OCRE, "moellons"); p, q = V3((x0 + x1) / 2, a[1] + .1, a[0] + .12), V3((x0 + x1) / 2, b[1] + .1, b[0]); m.poutre(p, q, .84, .24, CIMENT)
        pan(m, (x0, bas, bout), (x0, bas, fond), (x0, dessus, bout), (-c, 0, 0), OCRE, "moellons", pas=2.2)   # sous le tablier
    m.boite((-F - .9, dessus, fond), (F + .9, y + 4.5, bout + .1), CIMENT, "", cache=True); m.boite((-F - 2.4, y + 4.5, bout - .2), (F + 2.4, y + 5.35, bout + .12), CIMENT, "", cache=True); m.boite((-F - 2.5, y + 5.35, bout - .27), (F + 2.5, y + 5.47, bout + .19), (192, 188, 178), "")
    for s in np.linspace(-F - 2.1, F + 2.1, 5): m.poutre((s, y + 5.4, bout - .04), (s, y + 6.5, bout - .04), .06, .06, ROUILLE, haut=S)
    for h in (5.95, 6.5): m.poutre((-F - 2.13, y + h, bout - .04), (F + 2.13, y + h, bout - .04), .055, .06, ROUILLE)
    return m, y


def passerelle(R):
    """la passerelle, refaite (Kiki, 24/12 : « elle n'est pas belle, j'y crois pas ») : un vrai fossé dessous, avec son filet d'eau et ses culées de pierre ; un plancher épais sur deux grosses poutres ; un garde-corps de rondins de chaque côté"""
    m, sol = repere(R); y = float(R.y[voie_trace.PONCEAU]); h = np.random.default_rng(6); F, prof = voie_trace.FOSSE, voie_trace.CREUX; L, l = F + .55, 2.42; haut = y + .05
    m.surface((-L, haut, l), S, -O, (2 * L, 2 * l), LAME, motif="planches", pas=1.2, cache=False); n = 21
    for g in (-1, 1):
        for i in range(n): a = -L + 2 * L * (i + .06) / n; m.boite((a, haut - .075, min(g * (l - .02), g * (l + .07))), (a + 2 * L * .88 / n, haut, max(g * (l - .02), g * (l + .07))), LAME[(i * 5) % 3], "b")   # le bout des planches, qui dépasse un peu
        m.poutre((-L - .15, haut - .27, g * (l - .1)), (L + .15, haut - .27, g * (l - .1)), .2, .38, POUTRE)
        # dessous : l'ombre du vide, entre deux culées de vieille pierre
        m.surface((-F, y - prof - .1, g * (l - .24)) if g > 0 else (F, y - prof - .1, g * (l - .24)), S * g, Y, (2 * F, prof - .1), [(44, 50, 48), (56, 62, 58), (66, 70, 64)], cache=False)
        for c in (-1, 1):
            x0, x1 = sorted((c * (F - .28), c * (F + .75))); m.boite((x0, y - prof - .5, min(g * (l - .5), g * (l + .16))), (x1, haut - .46, max(g * (l - .5), g * (l + .16))), OCRE[1], "bfd", cache=True); z = g * (l + .165); m.surface((x0, y - prof - .5, z) if g > 0 else (x1, y - prof - .5, z), S * g, Y, (x1 - x0, prof + .09), OCRE, motif="moellons", cache=False); m.boite((x0 - .06, haut - .48, min(g * (l - .5), g * (l + .22))), (x1 + .06, haut - .36, max(g * (l - .5), g * (l + .22))), CIMENT, "")
        # le garde-corps : cinq poteaux, une main courante, deux lisses, une jambe à chaque bout
        o = g * (l + .1); rond = lambda P, r: m.tube(P, r, RONDIN, 8); U = np.linspace(-L + .16, L - .16, 6); a = np.arange(8) * np.pi / 4
        for s in U: d = h.uniform(-.015, .015); rond([(s, haut - .5, o), (s + d, haut + 1.12, o)], .075); m.surface((s + d, haut + 1.121, o), S, -O, .075 * np.c_[np.cos(a), np.sin(a)], (212, 188, 142), cache=False)
        for v, r, e in ((1.0, .062, .08), (.62, .046, .07), (.28, .046, .07)): rond([(-L - .12, haut + v, o - g * e), (0, haut + v + h.uniform(-.008, .008), o - g * e), (L + .12, haut + v, o - g * e)], r)
        for c in (-1, 1): rond([(c * (L - .16), haut + .86, o + g * .04), (c * (L + .62), y - .25, o + g * .1)], .058)
    # le filet d'eau au fond, et quelques pierres
    for g, fin in ((1, 27.), (-1, 13.)):
        T = np.linspace(l - .2, fin, 9); w = lambda k: .95 + .16 * np.sin(k * 2.1 + g); e = lambda k: .22 * np.sin(k * 1.3); f = y - prof + .2
        for i in range(8): q = [(e(i) - w(i), f, g * T[i]), (e(i) + w(i), f, g * T[i]), (e(i + 1) + w(i + 1), f, g * T[i + 1]), (e(i + 1) - w(i + 1), f, g * T[i + 1])]; P = np.array(q); P = P if np.cross(P[1] - P[0], P[2] - P[0])[1] > 0 else P[::-1]; m._tri(P[[0, 1, 2]], [Y] * 3, (92, 122, 126)); m._tri(P[[0, 2, 3]], [Y] * 3, (92, 122, 126))
        for i in range(9):
            s, k, r = h.choice((-1, 1)) * h.uniform(.75, 1.5), g * h.uniform(l + .5, 10), h.uniform(.12, .27); a = np.arange(7) * 2 * np.pi / 7 + h.uniform(0, 1); B = [V3(s + r * np.cos(v), f - .12, k + r * .8 * np.sin(v)) for v in a]; H = [V3(s + .62 * r * np.cos(v), f + r * .62, k + .5 * r * np.sin(v)) for v in a]; ton = OCRE[h.integers(1, 3)]
            for i0 in range(7): i1 = (i0 + 1) % 7; v = (B[i0] + B[i1]) / 2 - V3(s, f - .12, k); pan(m, B[i0], B[i1], H[i0], v, ton, forme=None, cache=False); m._tri([H[i0], H[i1], V3(s, f + r * .7, k)] if np.cross(H[i1] - H[i0], V3(s, f + r * .7, k) - H[i0])[1] > 0 else [H[i1], H[i0], V3(s, f + r * .7, k)], [Y] * 3, ton)
    return m, y


def emprises(R):
    """ce que tout cela prend au sol : rien n'y pousse"""
    p = Maison(voie_trace.VIADUC[0], voie_trace.VIADUC[1] - voie_trace.VIADUC[0]); m = repere(R)[0]; F = voie_trace.FOSSE; carre = lambda q, a, b, c, d, k=0: np.array([q.poser(V3(s + k * o, 0, o))[[0, 2]] for s, o in ((a, c), (b, c), (b, d), (a, d))])
    return [carre(p, -4, LONG + 6, -W - 1.3, W + 1.3, BIAIS), carre(m, F - .2, F + .6, -12.2, -2.6), carre(m, -F - .6, -F + .2, -12.2, -2.6), carre(m, -F - 2.6, F + 2.6, -22, -11.2), carre(m, -F - 1.4, F + 1.4, 1.9, 2.9), carre(m, -F - 1.4, F + 1.4, -2.9, -1.9), carre(m, -1.5, 1.5, 2., 14.), carre(m, -1.5, 1.5, -12., -2.)]


def ombre(peint, R):
    """l'ombre du viaduc sur le sol de la fenêtre peinte : de chaque point, on remonte vers le soleil ; les arches y laissent leurs trous de lumière"""
    import ouvrages; from peinture import VERS
    e = (voie_trace.VIADUC[1] - voie_trace.VIADUC[0]) / LONG; mur = volume(); k = ouvrages.SOLEIL[1] / np.hypot(*ouvrages.SOLEIL[[0, 2]]); t, o = voie_trace.en_viaduc(peint.X, peint.Z); J, I = np.nonzero((t > -45) & (t < LONG + 20) & (np.abs(o) < 60))
    if not len(J): return
    t, o, y = t[J, I], o[J, I], np.asarray(peint.H).reshape(peint.X.shape)[J, I] - R.sous_pont; f = np.zeros(len(J)); E = ((0, 0), (.02, 0), (-.02, 0), (0, .035), (0, -.035))   # le soleil n'est pas un point : le bord de l'ombre est doux
    for da, dk in E:
        v = np.array([VERS[0] - da * VERS[1], VERS[1] + da * VERS[0]]) * -1; dt, do = v @ e, v @ [-e[1], e[0]]; cache = np.zeros(len(J), bool)
        for q in np.linspace(-W, W, 10): d = (q - o) / do; cache |= (d > 0) & mur(t + d * dt - BIAIS * q, y + d * (k + dk))
        f += cache / len(E)
    peint.om[J, I] = np.maximum(peint.om[J, I], .8 * f)
