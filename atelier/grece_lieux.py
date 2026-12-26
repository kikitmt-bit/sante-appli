"""Les grands lieux de la balade : les moulins, la place du couchant, l'église à la coupole bleue, la chapelle du cap, le monastère."""
import numpy as np
from grece_formes import Bati, O, S, Y, un
from grece_maisons import *
from grece_route import autour, muret
from grece_trace import PLACES, demi


def cone(b, c, r, h, tons, n=18, motif="chaume", m=2):
    """un toit pointu, en chaume ; m : combien de fois le dessin fait un huitième de tour"""
    import motifs
    c = np.array(c, float); a = np.linspace(0, 2 * np.pi, n + 1); s = c + Y * h
    for i in range(n):
        P = [c + r * (S * np.cos(t) + O * np.sin(t)) for t in a[[i, i + 1]]]; H = c + Y * h * .55; R = [H + r * .45 * (S * np.cos(t) + O * np.sin(t)) for t in a[[i, i + 1]]]; q = lambda t: un(np.array([np.cos(t) * h, r, np.sin(t) * h])); u = (i % 4) / 4, (i % 4 + 1) / 4
        for T, N, U in (((P[1], P[0], R[0]), (a[i + 1], a[i], a[i]), ((u[1], .02), (u[0], .02), (u[0], .55))), ((P[1], R[0], R[1]), (a[i + 1], a[i], a[i + 1]), ((u[1], .02), (u[0], .55), (u[1], .55))), ((R[1], R[0], s), (a[i + 1], a[i], (a[i] + a[i + 1]) / 2), ((u[1], .55), (u[0], .55), ((u[0] + u[1]) / 2, .98)))):
            b.fins.setdefault("dessins", {})[len(b.dessins)] = b.fin; b.dessins.append((np.array(T), np.array([q(t) for t in N]), motifs.place(motif, np.array(U)), np.repeat(np.array(tons)[None], 3, 0)))


def moulin(v, x, z, vers, r=3.05, h=6.4, y=None):
    """un moulin de l'île : une tour ronde passée à la chaux, un toit de chaume, une roue de perches et ses petites voiles, qui tourne lentement dans le jeu (code/monde/grece.js, « ailes ») ; vers : où regarde la roue (x, z)"""
    e = un(np.array(vers, float)); b = v.poser((x, z), (e[1], -e[0])); b.rue_y = None; y = float(v.sol([x, z])[0]) if y is None else y; b.ton = BLANC; b.tour = (y, r, h); bas = v.dessous(b, -r, r, -r, r)[0] - .8; cylindre(b, (0, bas, 0), r + .12, r * .90, y + h - bas, BLANC, 24); cylindre(b, (0, y + h - .02, 0), r * .90 + .16, r * .90 + .16, .30, BLANC, 24); disque(b, (0, y + h + .28, 0), r * .90 + .16, BLANC, 24); cone(b, (0, y + h + .24, 0), r * 1.10, 2.5, PAILLE)
    pose = lambda a, yy, l, hh, motif, t: b.dessin(np.array([np.cos(a) * 0, 0, 0]) + rayon(a, r_ici(yy) + .05) + Y * yy - tang(a) * l / 2, tang(a), Y, forme(0, 0, l, hh, l / 2 if motif == "porte" else 0), motif, t); r_ici = lambda yy: (r + .12) + (r * .90 - r - .12) * (yy - bas) / (y + h - bas); rayon = lambda a, d: np.array([np.sin(a) * d, 0, np.cos(a) * d]); tang = lambda a: np.array([np.cos(a), 0, -np.sin(a)])
    pose(.75, y + .12, 1.05, 2.2, "porte", BLEU); [pose(a, yy, .6, .75, "petite", verre(BLEU)) for a, yy in ((-.6, y + 2.6), (2.4, y + 3.6), (.75, y + 4.2), (-2.2, y + 2.2))]
    c = np.array([0, y + h + .55, 0.]); d = un(np.array([0, .13, 1.])); m = c + d * (r + 1.15); b.piece("poutre", c, m - d * .25, .26, .26, BOIS); f = v.poser((x, z), (e[1], -e[0])); f.rue_y = None; f.roue, f.fils = (b.poser(m), b.tourner(d)), []; f.piece("poutre", m - d * .25, m + d * .5, .30, .30, BOIS); f.fils += [0.] * len(f.pleins); g = np.cross(Y, d); g = un(g); k = np.cross(d, g); R = 4.7; B = []
    for i in range(10):
        a = i * 2 * np.pi / 10 + .16; w = g * np.cos(a) + k * np.sin(a); t = -g * np.sin(a) + k * np.cos(a); B.append(m + w * R); perche(f, m - w * .2, m + w * R, .05, BOIS, d)
        A = [m + w * 1.1 + d * .08, m + w * (R - .35) + d * .08, m + w * (R - .75) + t * 1.12 - d * .10, m + w * 1.3 + t * .30 + d * .02]; n = un(np.cross(A[1] - A[0], A[2] - A[0])); n = n if n @ d > 0 else -n   # la voile, à demi roulée sur sa perche
        for q in ((0, 1, 2), (0, 2, 3)): f._tri([A[j] for j in q], [n] * 3, V(.97, .95, .90)); f._tri([A[j] - d * .015 for j in q[::-1]], [-n] * 3, V(.93, .92, .90)); f.fils += [0., 0.]
    for i in range(10): perche(f, B[i], B[(i + 1) % 10], .020, CORDE, d); perche(f, B[i], m + d * .95, .014, CORDE, d)
    return b


CORDE = V(.62, .54, .42)
def perche(f, a, b, e, ton, haut):
    """une perche ou une corde de la roue, à quatre faces ; f.fils garde, pour chaque triangle, de combien chaque coin s'écarte du milieu : de loin, le jeu la garde assez épaisse pour qu'elle ne pétille pas"""
    a, b = np.array(a, float), np.array(b, float); t = un(b - a); u = un(np.cross(t, haut)); w = np.cross(u, t)
    for i in range(4):
        p, q = ((u, w), (w, -u), (-u, -w), (-w, u))[i]; o0, o1 = (p - q) * e, (p + q) * e
        for T, K in (((a + o0, b + o0, b + o1), (o0, o0, o1)), ((a + o0, b + o1, a + o1), (o0, o1, o1))): f._tri(T, [p] * 3, ton); f.fils.append((e, f.tourner(np.array(K))))


def grande_eglise(v, o, sens, y, w=10.4, l=15., h=6.6):
    """l'église de la place : une façade ronde, une grande coupole bleue sur son tambour, un clocher à trois étages"""
    b = v.poser(o, sens); b.rue_y = None; b.ton = BLANC; b.facades = (w, y, h + 3.); bas = v.dessous(b, -1, w + 7, 1, -l)[0] - .8; A = arche(w * .62, y + h, 1.9, 12, w * .19); F = np.r_[[(0, bas), (w, bas), (w, y + h)], A, [(0, y + h)]]
    T = [porte(b, w / 2 - 1.05, y + .36, BLEU, 2.1, 3.7, 1.05, "porte2", prof=.35, cadre=PERLE), fenetre(b, w / 2 - .7, y + h - .55, BLEU, 1.4, 1.2, .7, "lunette", prof=.3), *(fenetre(b, x, y + 2.0, BLEU, .9, 2.1, .45, prof=.3) for x in (1.0, w - 1.9))]; mur(b, F, T, BLANC); [b.bloc((w / 2 - 1.8 - .35 * i, y - .6, 0), (w / 2 + 1.8 + .35 * i, y + .18 * (2 - i), .45 + .35 * i), PERLE, "bd") for i in range(2)]
    [b.bloc((x, bas, .16), (x + .5, y + h + .2, 0), BLANC, "bd") for x in (-.06, w * .19 - .5, w * .81, w - .44)]; b.bloc((-.12, y + h - .05, .22), (w * .19, y + h + .22, 0), BLANC, "bd"); b.bloc((w * .81, y + h - .05, .22), (w + .12, y + h + .22, 0), BLANC, "bd")
    q = np.c_[A, np.zeros(len(A))]; b.ruban(q, -O * .5, BLANC, -1); b.plan((w, 0, -.5), -S, Y, np.c_[w - A[:, 0], A[:, 1]], BLANC); corps(b, w, l, bas, y + h, BLANC); toit(b, w, l, y + h, BLANC); B = arche(w * .56, y + h, 1.5, 10, w * .22); b.ruban(np.c_[B, np.full(len(B), -.5)], -O * (l - .5), BLANC, -1); b.plan((w, 0, -l), -S, Y, np.c_[w - B[:, 0], B[:, 1]], BLANC)
    for x, c in ((-.02, -1), (w + .02, 1)):   # les fenêtres des côtés
        for o_ in (-3., -11.8): u = O if c < 0 else -O; b.dessin(np.array([x + c * .02, 0, o_]), u, Y, forme(-.45, y + 2.3, .9, 2.2, .45), "vitree", verre(BLEU))
    c = np.array([w / 2, y + h - .1, -l * .56]); r = 3.95; cylindre(b, c, r, r, 3.3, BLANC, 28); cylindre(b, c + Y * 3.25, r + .22, r + .22, .34, BLANC, 28); anneau(b, c + Y * 3.25, r, r + .22, BLANC, 28); disque(b, c + Y * 3.58, r + .22, BLANC, 28); coupole(b, c + Y * 3.5, r + .02, COUPOLE, 32, 9, 1.0)
    for i in range(8): a = i * np.pi / 4 + .39; n = np.array([np.sin(a), 0, np.cos(a)]); t = np.array([np.cos(a), 0, -np.sin(a)]); b.dessin(c + n * (r + .06) - t * .45, t, Y, forme(0, .85, .9, 1.9, .45), "vitree", verre(BLEU))
    t = c + Y * (3.5 + r); cylindre(b, t - Y * .12, .52, .46, .9, BLANC, 12); coupole(b, t + Y * .76, .56, COUPOLE, 12, 4); anneau(b, t + Y * .76, .46, .56, COUPOLE, 12); croix(b, t + Y * 1.25, 1.25, e=.12); a = np.linspace(0, np.pi, 11); G = np.stack([np.stack([w / 2 + 2.2 * np.cos(a), np.full(11, yy), -l - 2.0 * np.sin(a)], 1) for yy in (bas, y + 4.6)], 1); b.grille(G, BLANC); coupole(b, (w / 2, y + 4.6, -l), 2.2, BLANC, 18, 4, .7)
    k = v.autre(b, w + .4, -.6); k.rue_y = None; k.ton = BLANC; k.bloc((0, bas, -1.5), (5.6, y + 3.6, 0), BLANC, "b"); clocher(k, .1, -.35, y + 3.6, 5.4, .8, etages=(3, 2, 1), h=2.75, arche_=.95); k.dessin((0, 0, .03), S, Y, forme(2.2, y + .1, 1.2, 2.3, .6), "porte", BLEU); return b


def place_ronde(b, c, r=1.5, h=.46): cylindre(b, c, r, r, h, BLANC, 20); disque(b, (c[0], c[1] + h, c[2]), r, BLANC, 20)   # le banc rond autour d'un arbre


def mosaique(v, x, z, r=2.6, tour=0.):
    """une mosaïque de galets au ras des dalles, comme devant les églises de l'île (grece_motifs.py, « galets ») ; jamais sous les roues : elle cacherait l'ombre du cycliste"""
    import motifs
    b = v.poser((x, z), (1, 0)); b.rue_y = None; b.sobre = True; n, k = 40, 6; tons = np.repeat(np.array([V(.27, .34, .43), V(.82, .73, .58), BLANC])[None], 3, 0)
    def coin(i, j): a = tour + i * 2 * np.pi / n; q = np.array([r * j / k * np.cos(a), 0, r * j / k * np.sin(a)]); q[1] = float(v.sol([x + q[0], z + q[2]])[0]) + .02; return q
    P = [[coin(i, j) for j in range(k + 1)] for i in range(n)]
    for i in range(n):
        for j in range(k):
            t = lambda e: (i % 5 + e) / 5; Q = [(P[i][j], j, t(0 if j else .5)), (P[i][j + 1], j + 1, t(0)), (P[(i + 1) % n][j + 1], j + 1, t(1)), (P[(i + 1) % n][j], j, t(1))]
            for T in ((0, 2, 1), (0, 3, 2)) if j else ((0, 2, 1),): b.fins.setdefault("dessins", {})[len(b.dessins)] = 1; b.dessins.append((np.array([Q[c][0] for c in T]), np.array([Y] * 3, float), motifs.place("galets", np.array([(Q[c][1] / k, Q[c][2]) for c in T])), tons))
    return b


def petite_chapelle(v, o, sens, y, w=4.4, p=6.2, h=3.1, clocher_=True):
    """une chapelle seule au bord du vide"""
    b = v.poser(o, sens); b.rue_y = None; b.ton = BLANC; b.saint = True; b.facades = (w, y, h + 1.); bas = v.dessous(b, 0, w, 0, -p)[0] - .8; voute(b, w, p, bas, y + h, 1.5, BLANC, [porte(b, w / 2 - .55, y + .2, BLEU, 1.1, 2.3, .55, "porte2"), fenetre(b, w / 2 - .3, y + h + .25, BLEU, .6, .6, sorte="petite")]); c = np.array([w / 2, y + h + .35, -p * .62]); r = w * .33; cylindre(b, c, r, r, 1.75, BLANC, 18); coupole(b, c + Y * 1.75, r + .08, COUPOLE, 20, 7); anneau(b, c + Y * 1.75, r, r + .08, COUPOLE, 20); cylindre(b, c + Y * (1.72 + r), .17, .17, .28, BLANC, 8); croix(b, c + Y * (1.95 + r), .75)
    b.bloc((w / 2 - 1.1, y - .5, .8), (w / 2 + 1.1, y + .2, 0), BLANC, "bd")
    if clocher_: clocher(b, w / 2 - .75, 0., y + h + 1.45, 1.5, .4, etages=(1,), h=1.75, arche_=.7)
    return b
