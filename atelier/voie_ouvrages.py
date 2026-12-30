"""Ce qui est bâti le long de la voie verte, en plus du club et du chalet (club.py) : la grille verte, le quai de la terrasse, le ponton, la cabane blanche, l'escalier du talus,
les terrains clos et leur bâtiment bleu-gris, les maisons et leurs jardins. Le petit mobilier (voie_mobilier.py) est permis depuis le 24/12 : bancs, tables, poubelles ; ni bateau, ni voiture, ni personne sans demander à Kiki."""
import numpy as np
import club, viaduc, voie_mobilier as mob, voie_trace
from batiment import Maison, S, Y, O, V3
from voie_trace import EAU, HAUT, ORIGINE, SENS, lisse

PONTON = np.array([-38., 7.5]), np.array([-1., 38.])
CALE = 29., 1.35, -8.1   # la passerelle du ponton : sa place le long du ponton, sa demi-largeur, où elle se pose dans l'herbe de la berge (pas de dalle après elle : Kiki, 23/12)
PLATEAU, BORDURE, FLOTTEUR = [(172, 154, 126), (212, 196, 168), (226, 212, 186)], (224, 216, 200), (74, 84, 94)   # le ponton
VERT, BETON, DALLE, BOIS, BLANC = (44, 124, 92), (176, 174, 168), (196, 196, 194), (190, 150, 104), (232, 234, 236); PLANCHES = [(196, 198, 200), (228, 230, 232), (242, 243, 244)]; TOLE = [(118, 120, 120), (156, 158, 156), (182, 184, 180)]
BLEU_GRIS = [(66, 88, 116), (90, 116, 146), (112, 138, 166)]; GRILLE = [(52, 132, 100)] * 2 + [(84, 160, 126)]; FIL = [(150, 152, 148)] * 3; FIL_VERT = [(74, 136, 104)] * 3


def cloture(m, a, b, sol, haut, poteau, fil, motif="grillage", tous=2.5, bas=.08, gros=.045):
    """des poteaux et une grille transparente de a à b (s, o), posés sur le sol"""
    a, b = np.array(a, float), np.array(b, float); L = np.hypot(*(b - a)); n = max(1, int(round(L / tous))); u = V3((b - a)[0] / L, 0, (b - a)[1] / L); P = [a + (b - a) * i / n for i in range(n + 1)]; H = [sol(*p) for p in P]
    for p, y in zip(P, H): m.poutre((p[0], y - .3, p[1]), (p[0], y + haut + .05, p[1]), gros * 2, gros * 2, poteau, haut=u, pas=9.)   # un poteau : une seule pièce
    for p, q, y, z in zip(P, P[1:], H, H[1:]): y = min(y, z); m.surface((p[0], y + bas, p[1]), u, Y, (L / n, haut - bas), fil, motif=motif, cale=(0, 0), cache=False, grille=True)


def rampe(m, L, r, couleur):
    m.tube(L, r, couleur, 6)


def pres_du_club(R):
    """tout ce qui se compte dans le repère de la façade du club"""
    m = Maison(ORIGINE, SENS); monde = lambda s, o: ORIGINE + np.array([SENS[0] * s - SENS[1] * o, SENS[1] * s + SENS[0] * o]); sol = lambda s, o: float(R.hauteur(*[[v] for v in monde(s, o)])[0])
    # la grille verte de l'entrée : des barreaux, une lisse en bas, une en haut, deux gros poteaux pour le portail
    A, B, D = np.array((-31., 17.2)), np.array((-4.2, 8.7)), np.array((-49.3, 16.2)); cloture(m, A, B, lambda *p: 0, 1.85, VERT, GRILLE, "barreaux", 2.4, .12, .04); cloture(m, D, A, lambda *p: 0, 1.85, VERT, GRILLE, "barreaux", 2.4, .12, .04)   # D : elle commence derrière le départ, sinon elle sort de nulle part au milieu du pré (30/12)
    for y in (.14, .95, 1.84): m.poutre((A[0], y, A[1]), (B[0], y, B[1]), .05, .06, VERT); m.poutre((D[0], y, D[1]), (A[0], y, A[1]), .05, .06, VERT)
    for t in (.52, .66): p = A + (B - A) * t; m.poutre((p[0], -.2, p[1]), (p[0], 2.1, p[1]), .14, .14, VERT)
    cloture(m, B, (-.3, .4), lambda *p: 0, 1.85, VERT, GRILLE, "barreaux", 2.4, .12, .04); m.poutre((B[0], 1.84, B[1]), (-.3, 1.84, .4), .05, .06, VERT)
    # le quai : un mur de béton qui descend dans l'eau, un bord plus clair, et les poteaux blancs
    a, b, c = (45.4, 8.7), (45.4, 12.4), (68.6, 8.3)
    for p, q in ((a, b), (b, c)):
        p, q = np.array(p, float), np.array(q, float); w = (q - p) / np.hypot(*(q - p)); g = np.array([-w[1], w[0]]) * .16; p2, q2 = p - w * .1, q + w * .1; m.poutre((*(p2 + g)[:1], (EAU - .5 + .03) / 2, (p2 + g)[1]), ((q2 + g)[0], (EAU - .5 + .03) / 2, (q2 + g)[1]), .36, .03 - EAU + .5, DALLE)
    for t in np.linspace(.02, .98, 9): p = np.array(b) + (np.array(c) - b) * t; m.poutre((p[0], 0, p[1] - .02), (p[0], 1.02, p[1] - .02), .07, .07, BLANC)
    # la haie après la terrasse est tenue par un grillage vert bas
    for p, q in (((69.3, 7.9), (77.4, 2.9)), ((77.4, 2.9), (85, -.4)), ((85, -.4), (87.2, 6.4))): cloture(m, p, q, sol, 1.05, VERT, FIL_VERT, "losanges", 2.2, gros=.025)   # du quai jusqu'à l'eau : elle ferme la petite rive
    # l'escalier : du chemin jusqu'à la rue d'en haut (Kiki, 24/12) ; un seuil de ciment en bas, deux volées de part et d'autre d'un palier, des joues de béton, des rampes blanches, un palier en haut qui rejoint le trottoir
    s0, s1, o0, k = *ESCALIER[:3], ESCALIER[3]; giron, marche = (ESCALIER[4] - o0) / k, HAUT / k; D = lambda i: o0 + giron * i   # giron : négatif, on monte vers la ville
    pan_au_sol(m, [(s0 - .22, o0 - .1), (s1 + .22, o0 - .1), (s1 + .22, -5.86), (s0 - .22, -5.24)], lambda *_: 0, .03, BETON)   # le seuil, à fleur, jusqu'au bord du chemin
    for i in range(k): m.boite((s0, marche * i - .5, D(i + 1) - .1), (s1, marche * (i + 1), D(i)), DALLE if i % 2 else BETON, "bdsS", pas=2)
    for s in (s0 - .11, s1 + .11):
        m.profil([(o0 + .25, -.6), (o0 + .25, .16), (D(k), HAUT + .16), (D(k) - .9, HAUT + .16), (D(k) - .9, HAUT - 1.6)], (s - .11, 0, 0), O, Y, S * .22, DALLE); q = [(s, HAUT * v + .12, o0 + (D(k) - o0) * v) for v in np.linspace(.02, 1., 9)] + [(s, HAUT + .12, D(k) - .8)]
        for c in q: m.poutre(c, (c[0], c[1] + .95, c[2]), .05, .05, BLANC, haut=S)
        for y in (.95, .5): rampe(m, [(c[0], c[1] + y, c[2]) for c in (q[0], q[8], q[9])], .03, BLANC)
    haut_de_la_ville(m, R, s0, s1, D(k)); return m


ESCALIER = (82.1, 83.9, -6.6, 34, -18.)   # le long de la façade : d'où à où ; où il commence ; ses marches ; où il finit, en haut du talus
def haut_de_la_ville(m, R, s0, s1, o):
    """la rue au-dessus du talus : son trottoir clair, sa bordure, la chaussée, et le garde-corps du côté du vide, d'un bout à l'autre de ce qu'on voit ; il s'ouvre devant l'escalier"""
    e = np.array([[SENS[0], SENS[1]], [-SENS[1], SENS[0]]]); P = (R.ville.P[:, :2] - ORIGINE) @ e.T; n = voie_trace.droite(P); n = n * np.sign((n[len(n) // 2] @ [0, 1]) or 1); I = [i for i in range(0, len(P), 4) if -60 < P[i, 0] < 190]; q = lambda i, d, h: V3(P[i, 0] + n[i, 0] * d, HAUT + h, P[i, 1] + n[i, 1] * d); T = voie_trace.RETRAIT
    for a, b in zip(I, I[1:]):
        for d0, d1, h, ton in ((T - .5, T - 2.3, .17, (198, 190, 180)), (T - 2.3, T - 2.5, .18, (206, 204, 198)), (T - 2.5, T - 9., .07, (112, 118, 126))): club.pan(m, [q(a, d0, h), q(b, d0, h), q(b, d1, h), q(a, d1, h)], ton, None, S, pas=9.)
        c = (P[a, 0] + P[b, 0]) / 2
        if abs(c - (s0 + s1) / 2) > 2.6:
            for i in (a, b) if b == I[-1] else (a,): m.poutre(q(i, T - .6, -.2), q(i, T - .6, 1.0), .05, .05, VERT, haut=S)
            for h in (.55, 1.0): m.tube([q(a, T - .6, h), q(b, T - .6, h)], .024, VERT, 5)
    i = int(np.abs(P[:, 0] - (s0 + s1) / 2).argmin()); f = q(i, T - .7, 0)[2]; m.boite((s0 - .22, HAUT - .6, f), (s1 + .22, HAUT + .175, o), BETON, "b", pas=1.2)   # du haut des marches au trottoir


def cabane():
    """la petite cabane blanche : des planches, un toit de tôle presque plat"""
    a, b = np.array(voie_trace.CABANE[1]), np.array(voie_trace.CABANE[0]); w = b - a; L, P = np.hypot(*w), np.hypot(*(voie_trace.CABANE[2] - a)); m = Maison(b, a - b); H = 2.15   # sa façade regarde le chemin
    m.surface((0, 0, 0), S, Y, (L, H), PLANCHES, motif="planches"); m.surface((L, 0, 0), -O, Y, (P, H), PLANCHES, motif="planches"); m.surface((0, 0, -P), O, Y, (P, H), PLANCHES, motif="planches")
    q = np.hypot(P + .5, .25); v = V3(0, .25, -(P + .5)) / q; m.surface((-.2, H - .02, .25), S, v, (L + .4, q), TOLE, motif="planches"); m.surface((-.2, H - .06, .25), S, -v * -1, (L + .4, q), TOLE[0], cache=False); m.boite((-.2, H - .09, .22), (L + .2, H, .27), TOLE[1], "d"); return m


def sur_cale(x, z, marge=.45):
    """vrai sur la passerelle du ponton et juste à côté"""
    a, b = PONTON; e = (b - a) / np.hypot(*(b - a)); d = np.array([x, z]) - a; return abs(d @ e - CALE[0]) < CALE[1] + marge and CALE[2] - marge < d @ [-e[1], e[0]] < 0


def ponton(R):
    """le ponton d'aviron, d'après les photos de Kiki : un plateau couleur sable au ras de l'eau, posé sur des flotteurs, sans poteau ni rampe ; une large passerelle monte jusque dans l'herbe de la berge"""
    a, b = PONTON; m = Maison(a, b - a); L = np.hypot(*(b - a)); e = (b - a) / L; y, l = EAU + .40, 1.5; sol = lambda s, o: float(R.hauteur([a[0] + e[0] * s - e[1] * o], [a[1] + e[1] * s + e[0] * o])[0])
    def plateau(p, q, large, haut):   # un plancher de p à q, ses lames en travers, et sa bordure
        p, q = V3(*p), V3(*q); d = q - p; n = np.linalg.norm(d); d /= n; w = np.cross(d, Y); w /= np.linalg.norm(w); m.surface(p + w * large, d, -w, (n, 2 * large), PLATEAU, motif="planches")
        for c in (-1, 1): m.poutre(p + w * large * c - Y * haut * .5 + Y * .025, q + w * large * c - Y * haut * .5 + Y * .025, .1, haut, BORDURE)
        for c in (p, q): m.poutre(c - w * large - Y * (haut * .5 - .02), c + w * large - Y * (haut * .5 - .02), .1, haut, BORDURE)
    plateau((0, y, 0), (L, y, 0), l, .17); n = 16
    for i in range(n): m.boite((L * (i + .12) / n, EAU - .2, -l + .22), (L * (i + .88) / n, y - .1, l - .22), FLOTTEUR, "bh")   # les flotteurs, en retrait
    s, large, o1 = CALE; o0 = -l + .1; h1 = max(sol(s + c * large, o1) for c in (-1, 0, 1)) + .06; plateau((s, y + .03, o0), (s, h1, o1), large, .14)
    return m


MURET, ACIER, TOIT = (190, 172, 134), (150, 156, 160), (112, 126, 142); LATTE, FONTE = (168, 122, 78), (58, 70, 72)
def enclos(m, P, sol, poteau=BETON, muret=0., tous=2.8, porte=None, haut=2., gros=.13):
    """une clôture, écrite par le contour fermé de ce qu'elle ferme : elle ne peut donc jamais s'arrêter au milieu de rien (règle de Kiki, 23/12). P : ses coins (s, o), dans l'ordre ;
    des poteaux au sommet coudé vers dehors, trois fils dessus, un grillage, et au pied un petit mur s'il en a un. porte : (quel côté, à combien de mètres de son début)"""
    P = np.array(P, float); Q = np.roll(P, -1, 0); aire = np.sum(P[:, 0] * Q[:, 1] - P[:, 1] * Q[:, 0]); lieu = lambda p, y: V3(p[0], y, p[1]); D = []
    for i, (a, b) in enumerate(zip(P, Q)):
        L = np.hypot(*(b - a)); u = (b - a) / L; n = np.array([u[1], -u[0]]) * np.sign(aire); D.append(n); t = np.linspace(0, L, max(1, int(round(L / tous))) + 1); trou = None
        if porte and porte[0] == i: c = porte[1]; t = np.r_[np.linspace(0, c, max(1, int(round(c / tous))) + 1), np.linspace(c + 1.15, L, max(1, int(round((L - c - 1.15) / tous))) + 1)]; trou = c
        for c, d in zip(t, t[1:]):
            p, q = a + u * c, a + u * d; y, z = sol(*p), sol(*q); g = min(y, z); w = V3(u[0], 0, u[1]); v = V3(n[0], 1, n[1]) / np.sqrt(2)
            if c == trou: portillon(m, p, q, g, haut); continue
            if muret: m.poutre(lieu(p, y + muret / 2 - .25), lieu(q, z + muret / 2 - .25), .17, muret + .5, MURET)
            m.surface(lieu(p, g + muret + .04), w, Y, (d - c, haut - muret - .04), FIL, motif="losanges", cache=False, grille=True); m.surface(lieu(p, g + haut + .1), w, v, (d - c, .42), FIL, motif="fils", cache=False, grille=True)
    for i, (a, b) in enumerate(zip(P, Q)):
        L = np.hypot(*(b - a)); u = (b - a) / L; t = np.linspace(0, L, max(1, int(round(L / tous))) + 1)[:-1]
        if porte and porte[0] == i: c = porte[1]; t = np.r_[np.linspace(0, c, max(1, int(round(c / tous))) + 1), np.linspace(c + 1.15, L, max(1, int(round((L - c - 1.15) / tous))) + 1)[:-1]]
        for c in t: p = a + u * c; y = sol(*p); n = D[i] if c else (D[i] + D[i - 1]) / np.hypot(*(D[i] + D[i - 1])); h = V3(n[0], 0, n[1]); s = lieu(p, y + haut + .06); m.poutre(lieu(p, y - .3), s, gros, gros, poteau, haut=h); m.poutre(s - Y * gros * .4, s + (h + Y) * .32, gros * .85, gros * .85, poteau)
        if L > 12:   # une jambe de force au premier poteau d'un long côté
            p, q = lieu(a, sol(*a) + 1.45), a + u * 1.25; m.poutre(p, lieu(q, sol(*q) - .1), gros * .8, gros * .8, poteau)


def portillon(m, p, q, y, haut):
    """une petite porte à barreaux, fermée, dans son cadre"""
    P, Q = V3(p[0], y, p[1]), V3(q[0], y, q[1]); u = (Q - P) / np.linalg.norm(Q - P); L = np.linalg.norm(Q - P) - .22; a = P + u * .11
    for c in (0, L): m.poutre(a + u * c + Y * .1, a + u * c + Y * (haut - .02), .06, .06, ACIER)
    for h in (.14, 1.02, haut - .06): m.poutre(a + Y * h, a + u * L + Y * h, .05, .06, ACIER)
    m.surface(a + Y * 1.02, u, Y, (L, haut - 1.08), [ACIER] * 3, motif="barreaux", cache=False, grille=True); m.surface(a + Y * .14, u, Y, (L, .88), FIL, motif="losanges", cache=False, grille=True)


def banc(R, u, d, dos=1):
    """un banc de bois sur deux pieds de fonte, au bord du chemin et tourné vers lui (dos : -1, il lui tourne le dos et regarde plus loin) ; u : son mètre, d : à droite du milieu du chemin (négatif : à gauche)"""
    P = R.voie.P; w = P[u + 2, :2] - P[u - 2, :2]; w = w / np.hypot(*w); c = P[u, :2] + np.array([-w[1], w[0]]) * d; w = w * np.sign(-d) * dos; m = Maison(c, w); y = float(R.hauteur(*[[v] for v in c])[0]); L = .85   # il regarde le chemin
    for s in (-L + .2, L - .2):
        for a, b in (((-.2, -.2), (-.16, .45)), ((.24, -.2), (.21, .45)), ((-.2, .43), (.25, .43)), ((-.16, .42), (-.28, .93))): m.poutre((s, y + a[1], a[0]), (s, y + b[1], b[0]), .055, .055, FONTE, haut=S)
    for o in (-.1, .04, .18): m.boite((-L, y + .46, o - .055), (L, y + .505, o + .055), LATTE, cache=True)
    for h, o in ((.62, -.175), (.79, -.225)): m.poutre((-L, y + h, o + .035), (L, y + h, o + .035), .04, .12, LATTE, haut=V3(0, 1, -.3))
    return m, y


def usine(R):
    """au bout du bois : le chemin se serre entre deux terrains clos. À gauche, la petite station : son bâtiment bleu-gris, son escalier, son bassin ; à droite, un pré fermé par un muret"""
    P = R.voie.P; i = 352; w = P[i + 10, :2] - P[i, :2]; w = w / np.hypot(*w); base = P[i, :2]; m = Maison(base, w); n = np.array([-w[1], w[0]]); sol = lambda s, o: float(R.hauteur([base[0] + w[0] * s - w[1] * o], [base[1] + w[1] * s + w[0] * o])[0]); milieu = lambda s: float(n @ (P[int(i + s), :2] - base)); ici = lambda *L: [tuple(np.array([[*w], [*n]]) @ (np.array(p) - base)) for p in L]
    bord = lambda d: [(s, milieu(s) + d) for s in np.linspace(0, 27, 4)]
    enclos(m, bord(-2.35) + ici(*voie_trace.STATION), sol, porte=(2, 5.)); enclos(m, bord(2.25) + ici(*voie_trace.PRE_CLOS), sol, ACIER, .55, porte=(1, 3.4), haut=2.1, gros=.07)   # son portillon donne sur le chemin (il est sur la vidéo), et il ferme un verger : une clôture sans porte, autour de rien, n'avait pas de sens (Kiki, 30/12)
    # le bassin, sur sa dalle, et sa rampe
    a, b = np.array((6.6, -10.4)), np.array((12.4, -4.9)); y = max(sol(*p) for p in (a, b, (a[0], b[1]), (b[0], a[1]))) + .1; m.boite((a[0] - .9, y - .6, a[1] - .7), (b[0] + .9, y, b[1] + .7), BETON, "b")
    for p, q in (((a[0], a[1]), (b[0], a[1] + .25)), ((a[0], b[1] - .25), (b[0], b[1])), ((a[0], a[1] + .25), (a[0] + .25, b[1] - .25)), ((b[0] - .25, a[1] + .25), (b[0], b[1] - .25)), ((9.4, a[1] + .25), (9.6, b[1] - .25))): m.boite((p[0], y, p[1]), (q[0], y + .34, q[1]), DALLE, "b", cache=True)
    m.surface((a[0] + .2, y + .2, b[1] - .2), S, -O, (b[0] - a[0] - .4, b[1] - a[1] - .4), (72, 104, 104), cache=False, pas=1.4)
    C = [(a[0] - .45, a[1] - .4), (b[0] + .45, a[1] - .4), (b[0] + .45, b[1] + .4), (a[0] - .45, b[1] + .4)]
    for p, q in zip(C, C[1:] + C[:1]):
        p, q = np.array(p), np.array(q); k = int(round(np.hypot(*(q - p)) / 1.5))
        for t in np.arange(k) / k: e = p + (q - p) * t; m.poutre((e[0], y, e[1]), (e[0], y + 1.04, e[1]), .05, .05, ACIER)
        for h in (.55, 1.04): m.poutre((p[0], y + h, p[1]), (q[0], y + h, q[1]), .045, .045, ACIER)
    # le bâtiment : un socle de béton, de la tôle bleu-gris, une porte et son palier sur le pignon que l'on voit en arrivant, l'escalier et sa rampe
    a = Maison(voie_trace.TOLE, (10, -1.1)); y = min(float(R.hauteur(*[[v] for v in a.poser(V3(s, 0, o))[[0, 2]]])[0]) for s in (0, 9) for o in (0, -4.6)) - .1; L, H, D, B = 9.4, 4.5, 4.8, 1.; a.boite((0, y - .4, -D), (L, y + B, 0), BETON, "b", cache=True)
    a.surface((0, y + B, 0), S, Y, (L, H - B), BLEU_GRIS, motif="planches", trous=[(1.2, 1., 4.2, 2.2), (5.4, 1., 8.4, 2.2)]); a.surface((L, y + B, -D), -S, Y, (L, H - B), BLEU_GRIS, motif="planches", trous=[(5.6, 1.1, 8.2, 2.2)]); a.surface((L, y + B, 0), -O, Y, (D, H - B), BLEU_GRIS, motif="planches"); a.surface((0, y + B, -D), O, Y, (D, H - B), BLEU_GRIS, motif="planches", trous=[(1.5, .02, 2.6, 2.12)])
    for x in (1.2, 5.4): club.fenetre(a, (x, y + B + 1., 0), S, 3., 1.2, 3, 1, (206, 212, 216), .1, sorte="vitre2", large=.07)
    club.fenetre(a, (3.8, y + B + 1.1, -D), -S, 2.6, 1.1, 2, 1, (206, 212, 216), .1, sorte="vitre1", large=.07); a.boite((-.02, y + B, -D + 1.5), (.06, y + B + 2.12, -D + 2.6), (206, 212, 216), "S")
    a.boite((-.3, y + H, -D - .3), (L + .3, y + H + .2, .3), TOIT, "", cache=True); a.boite((-1.5, y - .4, -D + 1.1), (0, y + B - .02, -D + 3.), BETON, "bS", cache=True)   # le toit, le palier
    for k in range(5): a.boite((-1.5, y - .4, -D + 3. + .3 * k), (-.35, y + B * (1 - (k + 1) / 6), -D + 3.3 + .3 * k), DALLE, "bd")
    for s in (-1.46, -.39):
        J = [(s, y + B, -D + 3.), (s, y + .1, -D + 4.5)] if s > -1 else [(s, y + B, -D + 1.14), (s, y + B, -D + 3.), (s, y + .1, -D + 4.5)]
        for h in (.5, .98): a.tube([(p[0], p[1] + h, p[2]) for p in J], .026, ACIER, 5) if len(J) == 2 else [a.tube([(p[0], p[1] + h, p[2]) for p in e], .026, ACIER, 5) for e in (J[:2], J[1:])]
        for p in J: a.poutre(p, (p[0], p[1] + .98, p[2]), .05, .05, ACIER)
    for h in (.5, .98): a.poutre((-1.46, y + B + h, -D + 1.14), (0, y + B + h, -D + 1.14), .045, .045, ACIER)
    return m, a


PATURES = [(622, 872, 30.), (1258, 1478, 95.)]   # (du mètre, au mètre du chemin, sa profondeur vers la gauche) : la clôture longe le chemin à PIQUETS mètres de son milieu, puis fait tout le tour
PIQUETS = 3.35; VIEUX_BOIS = [(150, 136, 118), (132, 118, 102), (166, 152, 134)]
def contour(R, u0, u1, large, d=PIQUETS):
    """le tour d'une pâture : le long du chemin, puis au fond"""
    P = R.voie.P[:, :2]; n = voie_trace.droite(P); a = P[u0:u1 + 1:3] - n[u0:u1 + 1:3] * d; F = P[u0:u1 + 1:18] - n[u0:u1 + 1:18] * large; return a, F[::-1]


def patures(R):
    """les pâtures : des piquets de bois un peu de travers, trois fils ; tout le tour, même là où l'on ne va pas"""
    m = Maison(); h = np.random.default_rng(66)
    for q in PATURES:
        a, F = contour(R, *q); L = np.r_[a, F, a[:1]]; d = np.r_[0, np.cumsum(np.hypot(*np.diff(L, axis=0).T))]; k = int(d[-1] / 3.3); s = np.linspace(0, d[-1], k + 1)[:-1]; C = np.stack([np.interp(s, d, L[:, i]) for i in (0, 1)], 1); y = R.hauteur(*C.T); y = np.where(R.roule(*C.T) < .6, np.nan, y)
        for i in range(k):
            p, r = C[i], C[(i + 1) % k]; f = h.uniform(-.09, .09, 2); z = h.uniform(1.12, 1.36); m.poutre((p[0], y[i] - .3, p[1]), (p[0] + f[0], y[i] + z, p[1] + f[1]), .11, .1, VIEUX_BOIS[h.integers(3)], haut=V3(np.cos(i), 0, np.sin(i)))
            w = np.hypot(*(r - p)); u = V3(r[0] - p[0], 0, r[1] - p[1]) / w; m.surface((p[0], min(y[i], y[(i + 1) % k]), p[1]), u, Y, (w, 1.1), FIL, motif="barbeles", cache=False, grille=True)
    return m


def couche(R, u, d, angle, L, r):
    """un tronc couché dans le bois, ses bouts sciés"""
    P = R.voie.P; w = P[u + 2, :2] - P[u - 2, :2]; w = w / np.hypot(*w); c = P[u, :2] + np.array([-w[1], w[0]]) * d; m = Maison(c, w); sol = lambda s, o: float(R.hauteur(*[[v] for v in m.poser(V3(s, 0, o))[[0, 2]]])[0]); t = V3(np.cos(angle), 0, np.sin(angle)); Q = [t * k for k in np.linspace(-L / 2, L / 2, 5)]; Q = [q + Y * (sol(q[0], q[2]) + r * .8) for q in Q]
    m.tronc(Q, [r * 1.12, r * 1.02, r, r * .95, r * .9], [(104, 92, 78), (134, 120, 102), (160, 146, 124)], 12, tours=1); a = np.arange(12) * np.pi / 6
    for q, e, k in ((Q[0], -t, 1.12), (Q[-1], t, .9)): n = np.cross(e, Y); m.surface(q + e * .01, n, np.cross(e, n) * -1, r * k * np.c_[np.cos(a), np.sin(a)], (214, 184, 138), cache=False); m.surface(q + e * .02, n, np.cross(e, n) * -1, r * k * .55 * np.c_[np.cos(a), np.sin(a)], (190, 154, 108), cache=False)
    return m, float(sol(0, 0))
COUCHES = [(1016, 5.6, .5, 4.6, .27), (1021, 6.6, -.25, 3.2, .2), (978, -5.4, 1.9, 3.8, .24), (3886, 8.2, 1.15, 8.2, .36), (3458, 6.4, -.4, 4.4, .25)]


def galets(R):
    """les pierres blanches des îles (Kiki, 30/12, qui y passe en kayak : « de gros cailloux blancs, du gravier, des galets ») : des dômes bas et arrondis, à demi enfouis, par traînées, plus serrés au bord de l'eau. Une maison par carré de 60 m : on ne dessine que les proches"""
    h = np.random.default_rng(1230); C = {}
    for q in voie_trace.ILES:
        a, b = q.min(0) - 2, q.max(0) + 2; P = h.uniform(a, b, (int((b - a).prod() / 5), 2)); d = R.arbre.query(P)[0]; P = P[d < 150]; w = R.eau(*P.T); k = R.en_ile(*P.T) & (w > .15); P, w = P[k], w[k]
        t = .5 + .5 * np.sin(P[:, 0] * .31 + 1.9 * np.sin(P[:, 1] * .17)) * np.sin(P[:, 1] * .27 + 1.3 * np.sin(P[:, 0] * .13)); k = h.random(len(P)) < np.clip(1.5 * t - .45, 0, 1) * lisse(15, 4, w) * lisse(150, 60, R.arbre.query(P)[0]) * .75; P = P[k]
        for (x, z), y in zip(P, R.hauteur(*P.T)): C.setdefault((int(x // 60), int(z // 60)), []).append((x, y, z))
    L = []
    for (i, j), G in sorted(C.items()):
        m = Maison()
        for x, y, z in G:
            r = .16 + .5 * h.random() ** 2.6; e = h.uniform(.62, 1.); H = r * h.uniform(.5, .85); f = h.uniform(0, 6.283); n = 7; w = np.arange(n) * 2 * np.pi / n + f; g = 1 + h.uniform(-.13, .13, n); u = np.array([np.cos(f), np.sin(f)]); ton = np.array((232, 227, 215)) * h.uniform(.86, 1.04) * (1, 1, h.uniform(.95, 1.02))
            def tour(k, y_): p = np.c_[np.cos(w), np.sin(w)] * (g * r * k)[:, None]; p = p * [1, e]; return np.c_[x + p[:, 0] * u[0] - p[:, 1] * u[1], np.full(n, y + y_), z + p[:, 0] * u[1] + p[:, 1] * u[0]]
            A, B, s = tour(1., -.12), tour(.72, H * .72), V3(x, y + H, z); o = V3(x, y - .1 * r, z); N = lambda p: (p - o) / np.linalg.norm(p - o)
            for k in range(n):
                l = (k + 1) % n
                for t in ((A[k], B[l], A[l]), (A[k], B[k], B[l]), (B[k], s, B[l])): m._tri(t, [N(p) for p in t], np.minimum(ton, 250))
        L.append((m, float(G[0][1])))
    return L


def terrains(R):
    """-> les clôtures fermées (les deux terrains du passage d'abord), et ce qui est plein : maisons, bassin, bancs, troncs couchés ; rien n'y pousse"""
    P = R.voie.P[:, :2]; n = voie_trace.droite(P); I = np.arange(352, 380, 3); carre = lambda c, u, a, b: c + np.array([(-a, -b), (a, -b), (a, b), (-a, b)]) @ np.array([u, (-u[1], u[0])]); e = np.array([10, -1.1]) / np.hypot(10, 1.1)
    bassin = P[352] + np.array([(5.4, -11.4), (13.6, -11.4), (13.6, -3.9), (5.4, -3.9)]) @ np.array([(P[362] - P[352]) / np.hypot(*(P[362] - P[352])), (lambda w: (-w[1], w[0]))((P[362] - P[352]) / np.hypot(*(P[362] - P[352])))]); tole = np.array(voie_trace.TOLE) + np.array([(-1.6, -5), (9.6, -5), (9.6, .3), (-1.6, .3)]) @ np.array([e, (-e[1], e[0])])
    return [np.r_[P[I] - n[I] * 2.35, voie_trace.STATION], np.r_[P[I] + n[I] * 2.25, voie_trace.PRE_CLOS], *(np.concatenate(contour(R, *q)) for q in PATURES), *clos_de_la_rue(R)], [*(np.array([rue(R)[0](t, p) for t, p in ((a, c), (b, c), (b, d), (a, d))]) for a, b, c, d in allees_de_la_rue(R)), *voie_trace.BATIS, bassin, tole, *(carre(P[u] + n[u] * d, (P[u + 1] - P[u - 1]) / np.hypot(*(P[u + 1] - P[u - 1])), .95, .4) for u, d in BANCS + BELVEDERE), *(carre(P[u] + n[u] * d, (P[u + 1] - P[u - 1]) / np.hypot(*(P[u + 1] - P[u - 1])), L / 2, .5) for u, d, _, L, _ in COUCHES),
        *(carre(P[u] + n[u] * d, (P[u + 1] - P[u - 1]) / np.hypot(*(P[u + 1] - P[u - 1])), 1.05, .4) for u, d in BLOCS), *(carre(P[int(u)] + n[int(u)] * d, (P[int(u) + 1] - P[int(u) - 1]) / np.hypot(*(P[int(u) + 1] - P[int(u) - 1])), *((1.2, 1.1) if q == "table" else (.45, .45))) for q, u, d, _ in MEUBLES if d), *(carre(np.array([x, z], float), np.array([np.cos(np.radians(a)), np.sin(np.radians(a))]), l / 2 + .5, p / 2 + .5) for x, z, l, p, a in VILLAGE), *emprises(R), *viaduc.emprises(R), voie_trace.facade(*((s, o) for s, o in ((ESCALIER[0] - .5, ESCALIER[2] + 2.3), (ESCALIER[1] + .5, ESCALIER[2] + 2.3), (ESCALIER[1] + .5, ESCALIER[4] - 6), (ESCALIER[0] - .5, ESCALIER[4] - 6))))]


PLATANES, TAILLES = voie_trace.facade((43.6, 7.6), (53.4, 7.5), (64.2, 7.4), (70.3, -3.2)), (1.1, 1., 1.06, .85); ECORCE = [(146, 140, 116), (176, 168, 142), (204, 196, 170)]
def platane(k, graine):
    """la charpente d'un platane : [(points, rayons)], et le bout de ses branches, où sont les feuilles. Le tronc d'abord, puis quatre grosses branches qui montent et s'écartent"""
    h = np.random.default_rng(graine); H = 4.7 * k; g = .5 * k; p = h.uniform(-.25, .25, 2); axe = lambda t: V3(p[0] * t, H * t, p[1] * t); Q = np.array([-.03, .03, .1, .25, .6, 1.]); F = [([axe(t) for t in Q], g * np.array([1.75, 1.42, 1.16, 1., .9, .98]))]; bouts = []; m = 4; f = h.uniform(0, 6.28)
    for i in range(m):
        v = f + (i + h.uniform(-.18, .18)) * 2 * np.pi / m; d = V3(np.cos(v), 0, np.sin(v)); l = h.uniform(.85, 1.15) * k; a = axe(.93); P = [a, a + d * .5 * l + Y * .8 * k, a + d * 1.9 * l + Y * 3. * k, a + d * 3.3 * l + Y * 5.8 * k, a + d * 4. * l + Y * 8.6 * k]; F.append((P, g * np.array([.62, .55, .42, .28, .12])))
        for b, w, u in ((2, .9, 2.4), (3, -.8, 2.6), (3, .5, 2.2)): c = V3(np.cos(v + w), .55, np.sin(v + w)); e = P[b] + c * u * k; F.append(([P[b], P[b] + c * u * .55 * k + Y * .15, e], g * np.array([.3, .2, .08]))); bouts.append((e, 4.6 * k))
        bouts += [(P[4], 5. * k), (P[3] + d * .8 * k + Y * .6, 5.2 * k)]
    bouts += [(axe(1) + Y * 7.4 * k, 5.6 * k), (axe(1) + Y * 9.6 * k, 4.8 * k)]; return F, bouts


def platanes():
    m = Maison()
    for i, ((x, z), k) in enumerate(zip(PLATANES, TAILLES)):
        for j, (P, r) in enumerate(platane(k, i)[0]): m.tronc(np.array(P) + [x, 0, z], r, ECORCE, 14 if j == 0 else 8 if r[0] > .2 else 4, tours=2 if j == 0 else 1)
    return m


BANCS, BELVEDERE = [(398, 4.6), (1312, 4.4), (2131, -4.4), (2489, -3.7), (2604, -3.8), (2874, 4.2), (3640, -3.6)], [(3262, 4.9)]   # sur la petite place, après le passage grillagé ; devant la vue de la grande prairie ; BELVEDERE : il tourne le dos au chemin, pour regarder les arches sur l'Allier


# --- de 1,9 à 2,9 km : le jardin, la maison blanche, le terrain de sport, le village ---
TUILES = [(150, 84, 62), (190, 116, 84), (214, 144, 106)]; ARDOISE = [(92, 98, 110), (118, 124, 136), (138, 144, 154)]; CHAUX, ROSE, ANTHRACITE = (244, 241, 234), (240, 226, 216), (66, 72, 78); FIL_NOIR = [(70, 76, 80)] * 3
JARDIN, MAISON, STADE = (1890, 2076, 21.), (2262, 2372, 34.), (2514, 2652, 56.)   # les terrains clos : du mètre au mètre du chemin, leur profondeur vers la gauche
# les maisons du village, d'après la carte : (x, z, longueur, largeur, angle)
VILLAGE = [(144, 963, 7, 6, 160), (172, 941, 14, 9, 73), (362, 1023, 16, 6, 159), (366, 1049, 16, 11, 70), (391, 1124, 12, 8, 157), (403, 1162, 9, 8, 157), (358, 1197, 15, 7, 67), (382, 1186, 16, 8, 157), (403, 1176, 16, 11, 157), (423, 1196, 16, 9, 158), (432, 1217, 10, 8, 157), (465, 1207, 9, 8, 157),
           (390, 1291, 9, 8, 63), (410, 1281, 9, 8, 154), (475, 1255, 10, 9, 158), (396, 1316, 8, 6, 62), (484, 1276, 10, 7, 61), (452, 1319, 8, 6, 149), (492, 1309, 14, 11, 147), (450, 1332, 8, 8, 150), (454, 1345, 9, 8, 60), (489, 1338, 11, 10, 151), (495, 1359, 8, 7, 60), (455, 1379, 12, 10, 82), (498, 1385, 10, 9, 65),
           (502, 1401, 11, 9, 151), (504, 1417, 14, 9, 154), (541, 1429, 9, 9, 173), (543, 1474, 14, 8, 88), (552, 1516, 13, 7, 102), (548, 1543, 15, 10, 8), (544, 1562, 12, 9, 9), (517, 1579, 14, 11, 99), (547, 1574, 10, 10, 9), (526, 1631, 10, 9, 84), (517, 1646, 7, 6, 100), (559, 1602, 16, 11, 12), (530, 1648, 9, 7, 11), (557, 1632, 9, 9, 11),
           (604, 1605, 16, 6, 11), (535, 1657, 8, 8, 12), (601, 1623, 8, 8, 99), (559, 1661, 14, 9, 100), (599, 1638, 8, 7, 8), (598, 1652, 10, 9, 102), (597, 1682, 10, 8, 101)]


def cadre(R, u, long=12):
    """un repère posé au bord du chemin : s le long du chemin depuis le mètre u, o vers la droite. -> la maison vide, le sol en (s, o), le milieu du chemin en s"""
    P = R.voie.P; w = P[u + long, :2] - P[u, :2]; w = w / np.hypot(*w); n = np.array([-w[1], w[0]]); base = P[u, :2]; m = Maison(base, w); sol = lambda s, o: float(R.hauteur([base[0] + w[0] * s - w[1] * o], [base[1] + w[1] * s + w[0] * o])[0])
    I = np.arange(max(0, u - 60), min(len(P), u + 130)); S_, O_ = (P[I, :2] - base) @ w, (P[I, :2] - base) @ n; return m, sol, lambda s: float(np.interp(s, S_, O_))


def ferme(m, P, sol, haut, poteau, fil, motif="losanges", tous=2.5, gros=.045):
    """une clôture simple, écrite par le contour fermé de ce qu'elle ferme (règle de Kiki, 23/12)"""
    for a, b in zip(P, np.roll(P, -1, 0)): cloture(m, a, b, sol, haut, poteau, fil, motif, tous, gros=gros)


def jardin(R):
    """le jardin du bord de l'Allier : un grillage vert tout autour, où passe la haie"""
    m = Maison(); ferme(m, np.concatenate(contour(R, *JARDIN, 3.15)), lambda x, z: float(R.hauteur([x], [z])[0]), 1.5, (40, 104, 80), FIL_VERT, tous=3.); return m, 1.


def baie(m, p, u, L, H, cols=2, volets=None, cadre=(236, 238, 238)):
    """une fenêtre dans un mur plein : la vitre à fleur, un cadre épais, l'appui ; volets : leur couleur"""
    p, u = V3(*p), V3(*u); n = np.cross(u, Y); m.surface(p + n * .02, u, Y, (L, H), club.VERRE, motif="vitre2", etire=True, cache=False)
    for a, b, c, d in ((0, 0, L, .07), (0, H - .07, L, H), (0, 0, .07, H), (L - .07, 0, L, H), *((L * i / cols - .025, 0, L * i / cols + .025, H) for i in range(1, cols))): m.surface(p + n * .045 + u * a + Y * b, u, Y, (c - a, d - b), cadre, cache=False)
    m.poutre(p + n * .06 - Y * .04 - u * .06, p + n * .06 - Y * .04 + u * (L + .06), .14, .06, DALLE)
    for c in (-L / 2 - .05, L + .05) if volets else (): m.surface(p + n * .05 + u * c, u, Y, (L / 2, H), volets, motif="planches", cache=False)


def toit(m, C, faite, couleur, motif="tuiles", debord=.35, ep=.14):
    """un toit à deux pentes : C = les quatre coins (s, o) du mur et la hauteur du bas ; le faîte va du milieu du premier côté au milieu du troisième"""
    (s0, o0, s1, o1), h = C; sm = (s0 + s1) / 2; k = (faite - h) / (s1 - sm); a, b = o0 - debord, o1 + debord; bas = h - k * debord
    for e, sm_ in ((s0 - debord, sm), (s1 + debord, sm)): club.pan(m, [(e, bas + ep, a), (e, bas + ep, b), (sm_, faite + ep, b), (sm_, faite + ep, a)], couleur, motif, O); m.boite((e - .05, bas - .02, a), (e + .05, bas + ep, b), (212, 204, 192), "", pas=4)
    for o, n in ((a, -1), (b, 1)):   # l'épaisseur du toit sur les pignons
        for e in (s0 - debord, s1 + debord): m.poutre((e, bas + ep / 2, o), (sm, faite + ep / 2, o), .06, ep, (222, 214, 200), haut=O)


def maison_blanche(R):
    """au bord de la petite route : la maison blanche et basse à tuiles, son aile dont le mur touche la route, sa haie taillée au-dessus du muret, son portillon ; et la clôture qui fait le tour du jardin"""
    u = 2300; m, sol, mil = cadre(R, u, 60); y = max(sol(s, mil(s) - 5.) for s in (30, 40, 48)) - .02; B = lambda s, d: mil(s) + d
    # l'aile : un toit d'une seule pente, qui monte dans le sens de la marche ; son grand mur longe la route
    s0, s1, f, d = 45., 52.5, B(48.5, -3.35), B(48.5, -3.35) - 11.5; h0, h1 = 2.65, 4.15
    m.surface((s0, y - .5, f), S, Y, np.array([(0, 0), (s1 - s0, 0), (s1 - s0, h1 + .5), (0, h0 + .5)]), CHAUX, trous=[]); m.surface((s1, y - .5, d), -S, Y, np.array([(0, 0), (s1 - s0, 0), (s1 - s0, h0 + .5), (0, h1 + .5)]), CHAUX)
    m.surface((s0, y - .5, d), O, Y, (f - d, h0 + .5), ROSE); m.surface((s1, y - .5, f), -O, Y, (f - d, h1 + .5), CHAUX); q = np.hypot(s1 - s0 + .7, (h1 - h0) * (s1 - s0 + .7) / (s1 - s0)); v = V3(s1 - s0, h1 - h0, 0) / np.hypot(s1 - s0, h1 - h0)
    m.surface((s0 - .4, y + h0 - .08 + .13, f + .28), -O, v, (f - d + .56, q), TUILES, motif="tuiles"); m.surface((s0 - .4, y + h0 - .08, d - .28), O, v, (f - d + .56, q), (150, 130, 116), cache=False)
    for o in (f + .28, d - .28): m.poutre((s0 - .4, y + h0 - .02, o), V3(s0 - .4, y + h0 - .02, o) + v * q, .05, .15, TUILES[1], haut=O)
    m.poutre((s0 - .42, y + h0 - .03, d - .28), (s0 - .42, y + h0 - .03, f + .28), .05, .14, (222, 212, 200)); e = V3(s0 - .4, y + h0 - .02, 0) + v * q; m.poutre((e[0], e[1], d - .28), (e[0], e[1], f + .28), .06, .16, TUILES[0])
    baie(m, (s0, y + .95, f - 4.2), O, 1.5, 1.15); baie(m, (s0, y + .95, f - 7.4), O, 1.5, 1.15); m.surface((s0 - .02, y, f - 9.9), O, Y, (.95, 2.1), [(96, 74, 60), (124, 96, 78), (146, 116, 94)], motif="planches", cache=False)
    # la maison : en retrait, son toit tourné vers celui qui arrive, sa cheminée
    a0, a1, b0, b1 = 34.5, 44., d - 13.5, d + 1.; H, F = 2.75, 4.75
    m.surface((a0, y - .5, b0), O, Y, (b1 - b0, H + .5), CHAUX); m.surface((a1, y - .5, b1), -O, Y, (b1 - b0, H + .5), CHAUX); pig = np.array([(0, 0), (a1 - a0, 0), (a1 - a0, H + .5), ((a1 - a0) / 2, F + .5), (0, H + .5)]); m.surface((a0, y - .5, b1), S, Y, pig, CHAUX); m.surface((a1, y - .5, b0), -S, Y, pig, CHAUX)
    toit(m, ((a0, b0, a1, b1), y + H), y + F, TUILES); c = (a0 + a1) / 2 + 1.; m.boite((c - .35, y + F - 1., b0 + 3.4), (c + .35, y + F + 1.05, b0 + 4.2), (206, 176, 156), "b", cache=True); m.boite((c - .45, y + F + 1.05, b0 + 3.3), (c + .45, y + F + 1.17, b0 + 4.3), DALLE, "")
    for o in (b0 + 1.6, b0 + 5.2, b0 + 9.4): baie(m, (a0, y + .95, o), O, 1.35, 1.2, volets=[(96, 126, 138), (120, 150, 160), (142, 170, 178)])
    baie(m, ((a0 + a1) / 2 - .8, y + .95, b1), S, 1.6, 1.2)
    # la clôture : du grillage le long de l'herbe, le portillon, le muret et sa haie, le mur de l'aile, puis un muret à claire-voie ; le fond et les côtés ferment le jardin
    d0 = -3.35; bord = lambda s: (s, B(s, d0)); g0, g1 = 36.6, 37.7; fond = -MAISON[2]; debut, fin = MAISON[0] - u, MAISON[1] - u + 8.
    L = [bord(s) for s in np.arange(debut, g0 - 1.5, 6.)] + [bord(g0 - .19)]
    for p, q in zip(L, L[1:]): cloture(m, p, q, sol, 1.27, ACIER, FIL, "losanges", 2.4, gros=.035)
    portillon(m, bord(g0), bord(g1), sol(*bord((g0 + g1) / 2)), 1.7)
    for s in (g0 - .1, g1 + .12): p = bord(s); m.boite((p[0] - .16, y - .5, p[1] - .16), (p[0] + .16, y + 1.8, p[1] + .16), CHAUX, "b", cache=True)
    def muret(s, t, h, dessus):
        p, q = bord(s), bord(t); m.poutre((p[0], y + h / 2 - .25, p[1]), (q[0], y + h / 2 - .25, q[1]), .2, h + .5, CHAUX, pas=3.); m.poutre((p[0], y + h + .03, p[1]), (q[0], y + h + .03, q[1]), .27, .07, DALLE, pas=3.)
        if dessus: w = V3(q[0] - p[0], 0, q[1] - p[1]); L_ = np.linalg.norm(w); m.surface((p[0], y + h + .06, p[1]), w / L_, Y, (L_, .85), [(150, 156, 160)] * 3, motif="barreaux", cache=False, grille=True); m.poutre((p[0], y + h + .92, p[1]), (q[0], y + h + .92, q[1]), .045, .05, (150, 156, 160), pas=9.)
    muret(g1 + .25, s0, 1.05, False); k = np.linspace(s1 + .1, fin, 6); [muret(a, b, .7, True) for a, b in zip(k, k[1:])]
    P = [(fin, B(fin, d0)), (fin, fond), (debut, fond), bord(debut)]
    for p, q in zip(P, P[1:]): cloture(m, p, q, sol, 1.27, ACIER, FIL, "losanges", 2.4, gros=.035)
    return m, y


def emprises(R):
    """la place au sol de la maison blanche, de son aile, des vestiaires : rien n'y pousse"""
    m, _, mil = cadre(R, 2300, 60); b, _, mb = cadre(R, 2574, 30); f = mil(48.5) - 3.35; o = mb(16) - 11.6
    return [np.array([q.poser(V3(s, 0, e))[[0, 2]] for s, e in ((a, i), (c, i), (c, j), (a, j))]) for q, a, c, i, j in ((m, 44.7, 52.8, f - 11.7, f + .1), (m, 34., 44.6, f - 25.2, f - 10.3), (b, -1.4, 35.2, o - 8.8, o + 2.))]


def barriere(R):
    """là où le chemin quitte la petite route : la barrière verte à bande rouge et blanche, dans la pointe d'herbe entre les deux ; les voitures restent sur la route"""
    m, sol, mil = cadre(R, 2424); o0, o1 = mil(0) - 2.7, mil(0) - 7.1; y = max(sol(0, o0), sol(0, o1)); T = (40, 92, 78)
    for o in (o0, o1): m.poutre((0, y - .4, o), (0, y + 1.14, o), .12, .12, T, haut=S)
    m.poutre((0, y + 1.02, o0), (0, y + 1.02, o1), .09, .12, T); m.poutre((0, y + .42, o0), (0, y + .42, o1), .06, .07, T); m.poutre((0, y + .42, (o0 + o1) / 2), (0, y + 1.02, (o0 + o1) / 2), .06, .06, T, haut=S); n = 8
    for i in range(n): a = o0 + (o1 - o0) * (i + .06) / n; b = o0 + (o1 - o0) * (i + .94) / n; [m.surface((e, y + .975, a if e > 0 else b), -O if e > 0 else O, Y, (abs(b - a), .09), (206, 62, 48) if i % 2 else (240, 240, 236), cache=False) for e in (-.05, .05)]
    return m, y


def stade(R):
    """le terrain de sport derrière les sapins : son grillage noir, qui en fait le tour, et ses vestiaires, trois bâtiments bas en ligne : gris clair, orange, blanc"""
    m = Maison(); ferme(m, np.concatenate(contour(R, *STADE, 7.8)), lambda x, z: float(R.hauteur([x], [z])[0]), 1.55, ANTHRACITE, FIL_NOIR, tous=3.)
    b, sol, mil = cadre(R, 2574, 30); o = mil(16) - 11.6; y = min(sol(s, o - p) for s in (0, 33) for p in (0, 7)) - .05; GRIS, ORANGE, BL = [(166, 174, 182), (194, 200, 206), (214, 218, 222)], [(166, 84, 50), (202, 106, 62), (222, 130, 84)], [(214, 216, 216), (232, 234, 234), (242, 243, 243)]; BLEU = [(36, 70, 156), (52, 92, 186), (74, 114, 204)]
    b.boite((-1.2, y - .4, o - 8.6), (35, y + .06, o + 1.8), (188, 186, 180), "b", cache=True)   # la dalle, devant les portes
    for a, c, p, h, k, tons, portes, vues in ((0, 13.4, 7.6, 3.3, 3.75, GRIS, (3.2, 8.6), ((5.2, .9), (10.6, .9), (12., .9))), (15., 22.6, 6., 2.75, 2.95, ORANGE, (2.8,), ((4.8, .8),)), (23.6, 33.5, 6.6, 3., 3.3, BL, (2., 6.8), ((3.6, .9), (8.3, .9)))):
        L = c - a; b.surface((a, y, o), S, Y, (L, h), tons, motif="planches", trous=[(q, 0, q + 1.05, 2.15) for q in portes]); b.surface((c, y, o - p), -S, Y, (L, k), tons, motif="planches")
        for s, u, z0 in ((a, O, o - p), (c, -O, o)): b.surface((s, y, z0), u, Y, np.array([(0, 0), (p, 0), (p, h if s == a else k), (0, k if s == a else h)]), tons, motif="planches")
        for q in portes: b.surface((a + q, y, o - .06), S, Y, (1.05, 2.15), BLEU, motif="planches", cache=False)
        for q, l in vues: baie(b, (a + q, y + 1.45, o), S, l, .75, 1, cadre=(214, 218, 220))
        club.pan(b, [(a - .3, y + h - .02 + .12, o + .5), (c + .3, y + h - .02 + .12, o + .5), (c + .3, y + k + .16, o - p - .4), (a - .3, y + k + .16, o - p - .4)], [(176, 180, 180), (204, 208, 208), (222, 224, 224)], "planches", O)
        b.boite((a - .3, y + h - .1, o + .44), (c + .3, y + h + .12, o + .52), (112, 118, 124), "", pas=4)
        for s in (a - .3, c + .24): b.poutre((s + .03, y + h + .02, o + .5), (s + .03, y + k + .06, o - p - .4), .06, .2, (112, 118, 124))
    return [(m, 1.), (b, y)]


def village(R, liste=VILLAGE, graine=1212):
    """les maisons d'Abrest (ou d'ailleurs : liste), à leur place : des murs clairs, un toit à deux pentes, quelques fenêtres. On les voit entre les arbres, à cent mètres : rien de plus fin"""
    h = np.random.default_rng(graine); L = []
    for x, z, l, p, a in liste:
        w = np.array([np.cos(np.radians(a)), np.sin(np.radians(a))]); m = Maison(np.array([x, z], float), (-w[1], w[0])); y = float(R.hauteur([x], [z])[0]) - .1; H = 2.8 if h.random() < .55 or l * p < 60 else 5.3; F = H + p * .5 * h.uniform(.42, .62); mur = np.array([(244, 240, 230), (238, 226, 210), (232, 214, 196), (246, 244, 240), (226, 220, 210)][h.integers(5)]); V = [(150, 160, 164), (122, 96, 78), (100, 128, 116), (112, 130, 152)][h.integers(4)]; tons = ARDOISE if h.random() < .2 else [tuple(np.array(t) * h.uniform(.92, 1.06)) for t in TUILES]
        a0, a1, b0, b1 = -p / 2, p / 2, -l / 2, l / 2; m.surface((a0, y - .5, b0), O, Y, (l, H + .5), mur, pas=3); m.surface((a1, y - .5, b1), -O, Y, (l, H + .5), mur, pas=3); pig = np.array([(0, 0), (p, 0), (p, H + .5), (p / 2, F + .5), (0, H + .5)]); m.surface((a0, y - .5, b1), S, Y, pig, mur, pas=3); m.surface((a1, y - .5, b0), -S, Y, pig, mur, pas=3)
        for e in (-1, 1): club.pan(m, [(e * (p / 2 + .35), y + H - .1, b0 - .35), (e * (p / 2 + .35), y + H - .1, b1 + .35), (0, y + F + .12, b1 + .35), (0, y + F + .12, b0 - .35)], tons, "tuiles", O)
        c = h.uniform(-.3, .3) * l; m.boite((.5, y + F - .8, c - .3), (1.1, y + F + .8, c + .3), (200, 168, 146), "b", pas=4)
        for q in range(int(H // 2.5)):
            for t in np.linspace(b0 + 1.6, b1 - 1.6, max(2, int(l / 3.6))):   # une vitre sombre et ses volets, plats
                for s, u in ((a0 - .03, O), (a1 + .03, -O)): r = u[2]; m.surface((s, y + .95 + q * 2.6, t - r * .5), u, Y, (1., 1.2), (84, 100, 112), cache=False, pas=3); [m.surface((s, y + .95 + q * 2.6, t - r * (.5 - v)), u, Y, (.45, 1.2), V, cache=False, pas=3) for v in (-.47, 1.02)]
            for t in (a0 + p * .3, a0 + p * .7): m.surface((t - .45, y + .95 + q * 2.6, b1 + .03), S, Y, (.9, 1.2), (84, 100, 112), cache=False, pas=3); m.surface((t + .45, y + .95 + q * 2.6, b0 - .03), -S, Y, (.9, 1.2), (84, 100, 112), cache=False, pas=3)
        L.append((m, y))
    return L


def bloc(R, u, d):
    """un banc de pierre : une dalle épaisse sur deux blocs"""
    m, sol, mil = cadre(R, u); o = mil(0) + d; y = sol(0, o)
    for s in (-.66, .66): m.boite((s - .17, y - .3, o - .2), (s + .17, y + .33, o + .2), (166, 164, 156), "b", cache=True)
    m.boite((-1., y + .33, o - .25), (1., y + .47, o + .25), (196, 194, 184), "b", cache=True); return m, y


def meubles(R, liste):
    """le petit mobilier, chaque pièce au bord du chemin : (quoi, au mètre, à droite de l'axe, tourné de combien)"""
    L = []
    for quoi, u, d, a in liste:
        m, sol = mob.repere(R, int(u), d); y = sol()
        if quoi == "table": mob.table(m, 0, y, 0, a)
        elif quoi == "bornes":   # deux bornes de bois à l'entrée d'un chemin : les voitures n'y passent pas
            for o in (-voie_trace.demi(u) - .32, voie_trace.demi(u) + .32): mob.cylindre(m, (0, sol(0, o), o), .11, .92, mob.RONDIN, 10, -.3, mob.COUPE); mob.cylindre(m, (0, sol(0, o) + .68, o), .117, .09, (190, 64, 52), 10)
        elif quoi == "borne feu": mob.cylindre(m, (0, y, 0), .12, .74, (204, 52, 44), 12, -.2); mob.cylindre(m, (0, y + .74, 0), .15, .1, (224, 72, 60), 12); m.poutre((0, y + .52, -.24), (0, y + .52, .24), .13, .13, (172, 40, 36))   # une bouche d'incendie rouge
        else: mob.poubelle(m, 0, y, 0, {"ronde": "ronde", "verte": "bac", "bois": "bois"}[quoi])
        L.append((m, y))
    return L


# là où l'on s'arrête, sur les quatre premiers kilomètres
MEUBLES = [("ronde", 401, 4.7, 0), ("table", 1316.5, 5., 6), ("ronde", 1309, 4.5, 0), ("table", 2117.5, -5.4, 3), ("table", 2126.5, -5.9, -4), ("bois", 2122.5, -4.2, 0), ("ronde", 2492, -3.6, 0), ("ronde", 2648, 3.7, 0), ("table", 2666, 5.4, 8), ("ronde", 3259, 5., 0), ("bornes", 2408, 0, 0)]
BLOCS = [(2652, 3.5), (2658, 3.6)]


def parcelles(R, liste, graine, interdits=(), pres=135.):
    """règle (Kiki, 24/12 : « une maison posée dans l'herbe, ça fait vraiment bizarre ») : toute maison qu'on voit de près a son jardin clos et son portail, tourné vers la rue la plus proche, avec une allée jusqu'à sa façade.
    Les jardins grandissent ensemble, de 50 cm en 50 cm, jusqu'à toucher le voisin, une rue ou leur taille : ils ne se chevauchent jamais"""
    h = np.random.default_rng(graine); C = np.array([(x, z) for x, z, *_ in liste], float); d = R.voie.place(*C.T)[0]; W = [np.array([np.cos(np.radians(a)), np.sin(np.radians(a))]) for *_, a in liste]; E = [np.array([(-w[1], w[0]), (-w[0], -w[1])]) for w in W]   # E : les deux axes de village(), s puis o
    demi = [np.array([p / 2, p / 2, l / 2, l / 2]) for _, _, l, p, _ in liste]; B = [q + 1.2 for q in demi]; but = [q + h.uniform(5, 8.5, 4) for q in demi]; libre = np.ones((len(liste), 4), bool); L = []
    coins = lambda i, b: np.array([(-b[0], -b[2]), (b[1], -b[2]), (b[1], b[3]), (-b[0], b[3])]) @ E[i] + C[i]
    def permis(i, b):
        P = coins(i, b); q = np.concatenate([a + (c - a) * np.linspace(0, 1, 9)[:, None] for a, c in zip(P, np.roll(P, -1, 0))])
        if R.roule(*q.T).min() < 1.4 or R.eau(*q.T).min() < 3 or any(voie_trace.polygone(K, *q.T).min() < .6 for K in interdits): return False
        for j in range(len(liste)):
            if j != i and np.hypot(*(C[j] - C[i])) < 60:
                a = (q - C[j]) @ E[j].T; v = (coins(j, B[j]) - C[i]) @ E[i].T
                if ((a[:, 0] > -B[j][0] - .5) & (a[:, 0] < B[j][1] + .5) & (a[:, 1] > -B[j][2] - .5) & (a[:, 1] < B[j][3] + .5)).any() or ((v[:, 0] > -b[0] - .5) & (v[:, 0] < b[1] + .5) & (v[:, 1] > -b[2] - .5) & (v[:, 1] < b[3] + .5)).any(): return False
        return True
    vues = [i for i in range(len(liste)) if d[i] < pres and permis(i, B[i])]
    for _ in range(18):
        for i in vues:
            for c in range(4):
                if libre[i, c]: b = B[i].copy(); b[c] += .5; ok = b[c] <= but[i][c] and permis(i, b); libre[i, c] = ok; B[i] = b if ok else B[i]
    for i in vues:
        m = Maison(); sol = lambda x, z: float(R.hauteur([x], [z])[0]); P = coins(i, B[i]); genre = int(h.integers(4)); c = min(range(4), key=lambda k: R.roule(*((P[k] + P[(k + 1) % 4]) / 2)[:, None])[0]); BOISERIE = [(150, 112, 76), (178, 138, 96), (198, 160, 118)]
        for k in range(4):
            a, b = P[k], P[(k + 1) % 4]; l = np.hypot(*(b - a)); u = (b - a) / l; rue = k == c; T = [(a, b)] if not rue else [(a, a + u * (l / 2 - 1.7)), (b - u * (l / 2 - 1.7), b)]
            for p, q in T: cloture_de_jardin(m, p, q, sol, genre if rue else (2 if genre != 1 else 1), BOISERIE)
            if rue:   # le portail : deux piliers, deux battants pleins ; l'allée, jusqu'à la maison
                p, q = T[0][1], T[1][0]; y = max(sol(*p), sol(*q)); ton = [(236, 238, 238), (52, 108, 92), (74, 84, 96), (150, 112, 76)][genre]
                for e in (p, q): m.boite((e[0] - .17, y - .5, e[1] - .17), (e[0] + .17, y + 1.55, e[1] + .17), CHAUX, "b", cache=True); m.boite((e[0] - .22, y + 1.55, e[1] - .22), (e[0] + .22, y + 1.62, e[1] + .22), DALLE, "")
                mi = (p + q) / 2
                for e in (p, q): f, g_ = e + (mi - e) * .08, e + (mi - e) * .985; m.poutre((f[0], y + .72, f[1]), (g_[0], y + .72, g_[1]), .05, 1.2, ton)
                n = np.array([-u[1], u[0]]); n = n * np.sign((C[i] - mi) @ n); prof = max(0., B[i][[2, 1, 3, 0][k]] - demi[i][[2, 1, 3, 0][k]]); J = np.linspace(-.1, prof, max(2, int(prof / 1.6) + 1))
                for s, t in zip(J, J[1:]): pan_au_sol(m, [mi + n * s - u * 1.3, mi + n * t - u * 1.3, mi + n * t + u * 1.3, mi + n * s + u * 1.3], sol, .05, (196, 186, 174))
        L.append((m, sol(*C[i])))
    return L


def pan_au_sol(m, P, sol, h, ton): m._tri(*(lambda Q: ([Q[0], Q[1], Q[2]] if np.cross(Q[1] - Q[0], Q[2] - Q[0])[1] > 0 else [Q[0], Q[2], Q[1]], [Y] * 3, ton))([V3(p[0], sol(*p) + h, p[1]) for p in P])); m._tri(*(lambda Q: ([Q[0], Q[2], Q[3]] if np.cross(Q[2] - Q[0], Q[3] - Q[0])[1] > 0 else [Q[0], Q[3], Q[2]], [Y] * 3, ton))([V3(p[0], sol(*p) + h, p[1]) for p in P]))


def cloture_de_jardin(m, a, b, sol, genre, bois):
    """0 : un muret crépi et ses barreaux ; 1 : des panneaux de bois ; 2 : un grillage vert ; 3 : un muret bas et son chaperon"""
    a, b = np.array(a, float), np.array(b, float); L = np.hypot(*(b - a))
    if L < .4: return
    if genre == 2: cloture(m, a, b, sol, 1.27, (44, 108, 84), FIL_VERT, "losanges", 2.4, gros=.03); return
    n = max(1, int(round(L / 3.))); P = [a + (b - a) * i / n for i in range(n + 1)]; H = [sol(*p) for p in P]; u = (b - a) / L
    for p, q, y, z in zip(P, P[1:], H, H[1:]):
        if genre == 1: k = min(y, z); m.boite_libre((p[0], k - .2, p[1]), V3(u[0], 0, u[1]), L / n, 1.75, .05, bois); m.poutre((p[0], k - .3, p[1]), (p[0], k + 1.62, p[1]), .1, .1, bois[0], haut=V3(u[0], 0, u[1])); continue
        g = dict(bouts=p is P[0] or q is P[-1], pas=9.)   # d'une pièce d'un bout à l'autre de la travée : rien à l'intérieur ne se voit
        h = .62 if genre == 0 else .95; m.poutre((p[0], y + h / 2 - .2, p[1]), (q[0], z + h / 2 - .2, q[1]), .18, h + .4, CHAUX, **g); m.poutre((p[0], y + h + .03, p[1]), (q[0], z + h + .03, q[1]), .25, .06, DALLE, **g)
        if genre == 0: k = max(y, z); m.surface((p[0], k + h + .06, p[1]), V3(u[0], 0, u[1]), Y, (L / n, .75), [(86, 98, 104)] * 3, motif="barreaux", cache=False, grille=True); m.poutre((p[0], k + h + .82, p[1]), (q[0], k + h + .82, q[1]), .04, .045, (86, 98, 104), **g)


JARDINS = lambda R: parcelles(R, VILLAGE, 77, [np.concatenate(contour(R, *q)) for q in (*PATURES, JARDIN, (*MAISON[:2], MAISON[2] + 1), STADE)] + clos_de_la_rue(R))
# la rue du village (Kiki, 24/12 : « des maisons posées dans un pré, sans rue ni jardin ») : après la maison blanche, chaque maison a son jardin jusqu'à la rue, le sien et pas un pré ; un chemin d'accès dessert celle du fond ; puis un verger.
# t : les mètres le long de la rue, depuis le coin du jardin de la maison blanche ; p : la profondeur, vers la gauche
RUE = dict(ruelle=(31.6, 35.2), fin=61.5, fond=43.5, verger=(122., 31.), cour=(5., 55., 65.), portails=(21., 45.))
def rue(R):
    """-> lieu(t, p) dans le pays, et le coin du fond du jardin d'à côté"""
    Q = R.branches["rue"].P[:, :2]; n = -voie_trace.droite(Q); m, _, mil = cadre(R, 2300, 60); fin = MAISON[1] - 2300 + 8.; dans = lambda s, o: m.poser(V3(s, 0, o))[[0, 2]]; coin = dans(fin, mil(fin) - 3.35); i = int(np.hypot(*(Q + n * 3.35 - coin).T).argmin()); F = np.r_[[coin], (Q + n * 3.35)[i + 4:i + 135]]
    T = np.r_[0, np.cumsum(np.hypot(*np.diff(F, axis=0).T))]; w = F[100] - F[0]; w = w / np.hypot(*w); N = np.array([w[1], -w[0]]); N = N * np.sign(N @ n[i + 40]); return lambda t, p: np.array([np.interp(t, T, F[:, 0]), np.interp(t, T, F[:, 1])]) + N * p, dans(fin, -MAISON[2])


def clos_de_la_rue(R):
    l, _ = rue(R); f, (v, q), (a, b, c) = RUE["fond"], RUE["verger"], RUE["cour"]; e = RUE["fin"]; return [np.array([l(0, 0), l(e, 0), l(e, f), l(b, f), l(b, c), l(a, c), l(a, f)]), np.array([l(e, 0), l(e + 30, 0), l(v, 0), l(v, q), l(e, q)])]


def allees_de_la_rue(R):
    """ce qui est en gravier : le chemin d'accès, et l'allée de chaque portail à sa maison ; (t0, t1, p0, p1)"""
    a, b = RUE["ruelle"]; (g, d) = RUE["portails"]; return [(a + .1, b - .1, -1.7, RUE["fond"] + 3.4), (g - 1.4, g + 1.4, -1.7, 26.), (d - 1.4, d + 1.4, -1.7, 15.2)]


def jardins_de_la_rue(R):
    l, W = rue(R); a, b = RUE["ruelle"]; e, f, (v, q), (c0, c1, c2) = RUE["fin"], RUE["fond"], RUE["verger"], RUE["cour"]; g, d = RUE["portails"]; m = Maison(); sol = lambda x, z: float(R.hauteur([x], [z])[0]); BOISERIE = [(150, 112, 76), (178, 138, 96), (198, 160, 118)]; SOMBRE, VERT_ = (74, 84, 96), (52, 108, 92)
    def suite(t0, t1, p, genre):   # le long de la rue
        T = np.linspace(t0, t1, max(2, int(round((t1 - t0) / 12)) + 1)); [cloture_de_jardin(m, l(u, p), l(w, p), sol, genre, BOISERIE) for u, w in zip(T, T[1:])]
    def cote(t, p0, p1, genre=2): cloture_de_jardin(m, l(t, p0), l(t, p1), sol, genre, BOISERIE)
    def pilier(c, h=1.55, r=.18): y = sol(*c); m.boite((c[0] - r, y - .5, c[1] - r), (c[0] + r, y + h, c[1] + r), CHAUX, "b", cache=True); m.boite((c[0] - r - .05, y + h, c[1] - r - .05), (c[0] + r + .05, y + h + .07, c[1] + r + .05), DALLE, "")
    def portail(A, B, ton, barreaux=False):   # deux piliers, deux battants fermés
        y = max(sol(*A), sol(*B)); pilier(A); pilier(B); M = (A + B) / 2
        for c in (A, B):
            p, r = c + (M - c) * .1, c + (M - c) * .985; w = V3(r[0] - p[0], 0, r[1] - p[1]); L = np.linalg.norm(w)
            if barreaux: m.poutre((p[0], y + .36, p[1]), (r[0], y + .36, r[1]), .045, .52, ton); m.poutre((p[0], y + 1.38, p[1]), (r[0], y + 1.38, r[1]), .045, .06, ton); m.surface((p[0], y + .6, p[1]), w / L, Y, (L, .78), [ton] * 3, motif="barreaux", cache=False, grille=True)
            else: m.poutre((p[0], y + .75, p[1]), (r[0], y + .75, r[1]), .05, 1.26, ton)
    pilier(l(0, 0), 1.72, .2)   # le coin des deux jardins
    suite(0, g - 1.8, 0, 0); suite(g + 1.8, a, 0, 0); portail(l(g - 1.8, 0), l(g + 1.8, 0), SOMBRE, True); cote(a, 0, f, 2); pilier(l(a, 0)); cloture_de_jardin(m, W, l(c0, f), sol, 2, BOISERIE)
    suite(b, d - 1.8, 0, 3); suite(d + 1.8, e, 0, 3); portail(l(d - 1.8, 0), l(d + 1.8, 0), VERT_); cote(b, 0, f, 1); pilier(l(b, 0)); cote(e, 0, f, 2); pilier(l(e, 0))
    suite(c0, a, f, 2); suite(b, e, f, 2); portail(l(a, f), l(b, f), (236, 238, 238)); cote(c0, f, c2); cote(c1, f, c2); suite(c0, c1, c2, 2)
    suite(e, v, 0, 2); cote(v, 0, q); suite(e, v, q, 2)
    for t0, t1, p0, p1 in allees_de_la_rue(R):
        J = np.linspace(p0, p1, int((p1 - p0) / 1.6) + 1)
        for s, t in zip(J, J[1:]): pan_au_sol(m, [l(t0, s), l(t0, t), l(t1, t), l(t1, s)], sol, .05, (196, 186, 174))
    for t, c in ((g - 2.25, (212, 178, 92)), (d + 2.25, (236, 238, 238))): p = l(t, -.16); y = sol(*p); m.boite((p[0] - .13, y + .92, p[1] - .13), (p[0] + .13, y + 1.2, p[1] + .13), c, "", cache=False)   # les boîtes aux lettres
    for t in (33.4 - 3.2, 78., 112.): p = l(t, -.42); w = l(t, -3) - p; mob.lampadaire(m, p[0], sol(*p), p[1], w, 5.6)   # l'éclairage de la rue
    return m, sol(*l(30, 5))


def plantes_de_la_rue(R):
    """les jardins, plantés à dessein : une haie taillée derrière chaque muret, des fleurs le long des allées, un rang de légumes ; (x, z, haut, espèce)"""
    l, _ = rue(R); h = np.random.default_rng(2380); g, d = RUE["portails"]; a, b = RUE["ruelle"]; e, (v, q) = RUE["fin"], RUE["verger"]; L = []
    for t in np.arange(1, a - .6, .8): abs(t - g) > 2.6 and L.append((*l(t, 1.25), h.uniform(1.25, 1.4), ("houx", "buisson", "buisson")[int(t / 5) % 3]))
    for t in np.arange(b + .9, e - .5, .8): abs(t - d) > 2.6 and L.append((*l(t, 1.3), h.uniform(1.75, 1.95), "houx" if int(t / 9) % 2 else "buisson"))
    for t in np.arange(e + .8, v - .5, .95): L.append((*l(t, 1.5), h.uniform(1., 1.7), ("aubepine", "buisson", "noisetier", "buisson", "sureau")[int(h.integers(5))]))   # la haie du verger, libre
    for p in np.arange(2.4, 25, 1.1): L += [(*l(g + c, p), h.uniform(.42, .6), ("paquerette", "bouton", "ail")[int(h.integers(3))]) for c in (-1.95, 1.95)]
    for p in np.arange(2.4, 14.5, 1.2): L += [(*l(d + c, p), h.uniform(.4, .58), ("bouton", "paquerette")[int(h.integers(2))]) for c in (-1.95, 1.95)]
    for r in range(5): L += [(*l(t, 7 + 1.5 * r), h.uniform(.38, .52), ("fougere", "bouton", "ortie", "epis", "fougere")[r]) for t in np.arange(52.5, 60, .7)]   # le potager
    for t, p, k, s in ((4, 6, 1.3, "houx"), (27, 9, 1.5, "aubepine"), (7, 20, 1.8, "genet"), (28, 24, 1.7, "sureau"), (39.5, 8, 1.4, "aubepine"), (58, 26, 1.9, "noisetier"), (10, 40, 2.2, "noisetier"), (3, 33, 2., "sureau")): L.append((*l(t, p), k, s))
    return L


def arbres_de_la_rue(R):
    """(x, z, lequel, sa taille) : quelques arbres d'ornement dans les jardins ; le verger, en rangs"""
    l, _ = rue(R); h = np.random.default_rng(2381); return [(*l(t, p), e, k) for t, p, e, k in ((8, 12, "bouleau1", .8), (6.5, 28, "tilleul", .8), (29, 38, "chene1", .9), (39.5, 32, "tilleul", .8), (56, 20, "bouleau2", .78), (57, 40, "hetre", .85), (47, 58, "tilleul", .85), (10, 58, "chene2", .9))] + [(*l(t + h.uniform(-.4, .4), p), "tilleul", h.uniform(.5, .62)) for p in (8., 16.5, 25.) for t in np.arange(68, 119, 8.4)]


GRANDES = 8 + len(VILLAGE)   # les premières de batir()
def batir(R):
    """-> toutes les maisons, prêtes à éclairer, avec la hauteur du sol à leur pied : d'abord le viaduc, puis les GRANDES, qui se voient de loin, puis clôtures, bancs, troncs"""
    m = club.batir(ORIGINE, SENS); u, v = usine(R); y = float(R.voie.P[352, 2]); s = stade(R); L = [viaduc.poser(R), (m, 0.), (pres_du_club(R), 0.), (cabane(), 0.), (ponton(R), EAU), (platanes(), 0.), maison_blanche(R), s[1], *village(R)]; assert len(L) == GRANDES
    return L + [(u, y), (v, y), *JARDINS(R), jardins_de_la_rue(R), jardin(R), barriere(R), s[0], *(bloc(R, *b) for b in BLOCS), *(banc(R, *b) for b in BANCS), *(banc(R, *b, -1) for b in BELVEDERE), *meubles(R, MEUBLES), viaduc.ponceau(R), viaduc.passerelle(R), (patures(R), .3), *galets(R), *(couche(R, *c) for c in COUCHES)]
