"""Ce qui est bâti entre 4 km et Saint-Yorre, d'après la vidéo (PLAN-VOIE-VERTE.md, « Le relevé de la fin ») ; les places viennent de la carte (© les contributeurs d'OpenStreetMap) : la passerelle de bois, le belvédère et sa vieille arche,
la placette, l'avenue des Sources et le pont du chemin de fer, les deux maisons, le kiosque, l'allée de platanes, le portail et son parvis. Rien ici ne décide de ce qui pousse (voie_sud.py) : on peut retoucher un mur sans rien ressemer.
    python outils/maisons.py lieux dossier : ce qui se regarde seul"""
import numpy as np
import club, voie_mobilier as mob, voie_trace, voie_sud
from batiment import Maison, V3, S, Y, O
from viaduc import arc, pan
from voie_ouvrages import ARDOISE, ECORCE, FIL, FIL_VERT, TUILES, baie, banc, cadre, cloture, meubles, parcelles, platane, toit, village

BOIS_G = [(142, 139, 133), (166, 163, 156), (188, 185, 178)]; LATTES = [(150, 124, 92), (182, 152, 114), (206, 178, 138)]; MAIN = (214, 188, 148); LONGERON = (108, 92, 76); GRUME = (206, 184, 148)
CORTEN = [(112, 62, 44), (146, 84, 58), (176, 108, 76)]; ROUILLE = [(96, 60, 50), (124, 78, 62), (152, 100, 80)]; EAU_SOMBRE = (74, 98, 100); BETON = [(158, 160, 159), (167, 169, 167), (175, 177, 174)]; CHAPE = (196, 197, 192)
BLOND = [(150, 128, 98), (192, 168, 130), (218, 198, 162)]; NOIR = (44, 46, 50); TROTTOIR, BORDURE, CANIVEAU = (206, 170, 158), (206, 204, 198), (156, 161, 170); PEINTURE = (236, 236, 232)
PIERRE_CLAIRE = [(196, 184, 162), (220, 210, 190), (236, 228, 212)]; CREME = [(232, 221, 200), (239, 229, 210), (244, 236, 219)]


def quad(m, A, B, C, D, tons, motif=None, vers=Y, **k):
    """quatre coins, à peu près dans un plan ; les rangs du motif suivent AB ; la face regarde vers « vers »"""
    A, B, C, D = (np.asarray(p, float) for p in (A, B, C, D)); n = np.cross(C - A, D - B)
    if n @ np.asarray(vers, float) < 0: A, B, C, D, n = B, A, D, C, -n
    u = (B - A) / np.linalg.norm(B - A); n = n - u * (n @ u); n /= np.linalg.norm(n); v = np.cross(n, u); m.surface(A, u, v, [((p - A) @ u, (p - A) @ v) for p in (A, B, C, D)], tons, motif=motif, **k)


class Long:
    """le chemin comme une règle : p(u, d, h), le point au mètre u, d à droite de son milieu, h au-dessus de lui"""
    def __init__(s, R): s.R, s.P, s.n, s.y = R, R.axe, voie_trace.droite(R.axe), R.y
    def xz(s, u, d): i = np.arange(len(s.P)); return np.array([np.interp(u, i, s.P[:, k] + s.n[:, k] * d) for k in (0, 1)])
    def h(s, u): return float(np.interp(u, np.arange(len(s.y)), s.y))
    def p(s, u, d, h=0.): x, z = s.xz(u, d); return V3(x, s.h(u) + h, z)
    def sol(s, u, d): return float(s.R.hauteur(*[[v] for v in s.xz(u, d)])[0])
    def bande(s, m, U, a, b, h, tons, motif=None, **k):
        """un ruban posé le long du chemin, de a à b (des nombres, ou des fonctions du mètre)"""
        a, b = (f if callable(f) else (lambda u, f=f: f) for f in (a, b))
        for u, v in zip(U, U[1:]): quad(m, s.p(u, b(u), h), s.p(v, b(v), h), s.p(v, a(v), h), s.p(u, a(u), h), tons, motif, cache=False, **k)


def garde_corps(m, L, U, d, tons, motif, haut, main, poteau, bas=.12):
    """un garde-corps le long du chemin : des poteaux à chaque point de U, des lattes entre deux, une main courante"""
    for u in U: m.poutre(L.p(u, d, -.32), L.p(u, d, haut - .02), .1, .1, poteau)
    for u, v in zip(U, U[1:]):
        a, b = L.p(u, d, bas), L.p(v, d, bas); quad(m, a, b, b + Y * (haut - bas - .06), a + Y * (haut - bas - .06), tons, motif, np.cross(b - a, Y), cache=False, grille=True, etire=False)
        m.poutre(a, b, .06, .08, poteau, bouts=False); m.poutre(L.p(u, d, haut), L.p(v, d, haut), .17, .06, main, bouts=u == U[0] or v == U[-1])


def passerelle(R):
    """la passerelle de bois sur le ruisseau d'Abrest : un peu bombée, deux garde-corps de lattes serrées, une main courante claire"""
    m, L = Maison(), Long(R); u0 = voie_trace.RUS[0][0]; U = np.linspace(u0 - 8.4, u0 + 8.4, 11); L.bande(m, U, -2.16, 2.16, .045, BOIS_G, "planches")
    for d in (-2.2, 2.2):
        for u, v in zip(U, U[1:]): m.poutre(L.p(u, d, -.2), L.p(v, d, -.2), .16, .44, LONGERON, bouts=u == U[0] or v == U[-1])
        garde_corps(m, L, U, d * .985, LATTES, "lattes", 1.14, MAIN, LATTES[1])
    for u in (U[0], U[-1]): m.poutre(L.p(u, -2.5, -.24), L.p(u, 2.5, -.24), .42, .56, BETON[1])   # les deux culées
    f = L.h(u0) - voie_trace.RUS[0][5] + .16; V = np.linspace(-25, 44, 24); P = lambda d, e: np.r_[L.xz(u0 + e, d), f][[0, 2, 1]]
    for a, b in zip(V, V[1:]): quad(m, P(a, -1.5), P(b, -1.5), P(b, 1.5), P(a, 1.5), EAU_SOMBRE, cache=False)
    return m, L.h(u0)


DECK = 5768., 5818.; ARCHE = voie_trace.RUS[1][0]
def bord_gauche(u): return -2.55 - 2.75 * np.interp(u, (5774.5, 5777, 5800, 5802.5), (0, 1, 1, 0))
def belvedere(R):
    """le belvédère : des planches grises, un long garde-corps de lames d'acier rouillé devant la rivière, une avancée vers le talus avec ses cubes de bois et l'arbre qu'on a laissé passer au travers ; au bout, un second garde-corps devant l'arche"""
    m, L = Maison(), Long(R); U = np.unique(np.r_[np.arange(*DECK, 2.), DECK[1], 5774.5, 5777, 5800, 5802.5]); arbre = voie_sud.ARBRE_DECK; t0, t1, d0, d1 = arbre[0] - .7, arbre[0] + .7, arbre[1] - .7, arbre[1] + .7
    U = np.unique(np.r_[U, t0, t1]); droite = 2.72
    for u, v in zip(U, U[1:]):
        if u >= t0 - 1e-6 and v <= t1 + 1e-6: L.bande(m, (u, v), bord_gauche, d0, .05, BOIS_G, "planches"); L.bande(m, (u, v), d1, droite, .05, BOIS_G, "planches")
        else: L.bande(m, (u, v), bord_gauche, droite, .05, BOIS_G, "planches")
    for a, b in (((t0, d0), (t1, d0)), ((t0, d1), (t1, d1)), ((t0, d0), (t0, d1)), ((t1, d0), (t1, d1))): m.poutre(L.p(*a, .06), L.p(*b, .06), .1, .14, CORTEN[1])   # le cadre de l'arbre
    quad(m, *(L.p(u, d, -.05) for u, d in ((t0, d0), (t1, d0), (t1, d1), (t0, d1))), (92, 80, 68), cache=False)
    V = np.linspace(*DECK, 26); garde_corps(m, L, V, droite, CORTEN, "lames", 1.12, CORTEN[2], CORTEN[0], bas=-.02); W = np.linspace(5803.6, DECK[1], 8); garde_corps(m, L, W, -2.5, CORTEN, "lames", 1.12, CORTEN[2], CORTEN[0], bas=-.02)
    for A, d in ((V, droite + .07), (W, -2.57)):
        for u, v in zip(A, A[1:]): m.poutre(L.p(u, d, -.2), L.p(v, d, -.2), .1, .46, CORTEN[1], bouts=u == A[0] or v == A[-1])   # le bandeau, sous les planches
    for u in V[1::3]: b = L.sol(u, droite - .1); m.poutre(np.r_[L.p(u, droite - .15, -.2)], V3(L.p(u, droite - .15)[0], min(b, L.h(u) - .3) - .3, L.p(u, droite - .15)[2]), .18, .18, LONGERON)
    for u in (*np.arange(5777, 5800.1, 2.3),): m.poutre(L.p(u, bord_gauche(u) - .02, -.1), L.p(min(u + 2.3, 5800), bord_gauche(u) - .02, -.1), .1, .34, CORTEN[0], bouts=False)
    for u, d in voie_sud.CUBES:   # les bancs : des cubes de bois
        for v in (-.62, 0, .62): m.poutre(L.p(u + v - .27, d, .27), L.p(u + v + .27, d, .27), .54, .44, LATTES[1]); L.bande(m, (u + v - .27, u + v + .27), d - .27, d + .27, .5, LATTES, "planches"); m.caches += [np.array([L.p(u + v + a, d + b, .49) for a, b in q]) for q in (((-.27, -.27), (.27, -.27), (.27, .27)), ((-.27, -.27), (.27, .27), (-.27, .27)))]
    return m, L.h(5790)


def vieille_arche(R):
    """au bout du belvédère : la voie ferrée passe sur une vieille arche de pierre blonde, d'où sort le ruisseau"""
    m, _, _ = cadre(R, ARCHE, 6); y = float(R.y[ARCHE]); o, fond = -8.7, y - 2.9; r, na = 1.95, y + .1; haut, bord = y + 5.15, 5.9; A = arc(0, r, na, r, 14)
    for g in (-1, 1): a, b = sorted((g * r, g * bord)); m.surface((a, fond, o), S, Y, (b - a, haut - fond), BLOND, motif="moellons")
    for p, q in zip(A, A[1:]): m.surface((0, fond, o), S, Y, [(p[0], p[1] - fond), (q[0], q[1] - fond), (q[0], haut - fond), (p[0], haut - fond)], BLOND, motif="moellons")
    D = np.gradient(A, axis=0); N = np.c_[-D[:, 1], D[:, 0]] / np.hypot(*D.T)[:, None]; Q = A + N * .52   # l'arc : ses claveaux, un peu en avant du mur
    for a, b, c, d in zip(A, A[1:], Q[1:], Q): quad(m, *(V3(*v, o + .07) for v in (a, b, c, d)), BLOND, "claveaux", O, etire=True, cache=False)
    SOMBRE = [(52, 50, 50), (74, 70, 66), (96, 90, 82)]; P = np.r_[[(-r, fond)], A, [(r, fond)]]
    for a, b in zip(P, P[1:]): c = V3(0, na, 0) - V3(*(a + b) / 2, 0); quad(m, V3(*a, o + .07), V3(*b, o + .07), V3(*b, o - 3.4), V3(*a, o - 3.4), SOMBRE, "moellons", c)
    for a, b in zip(A, A[1:]): m.surface((0, fond, o - 3.38), S, Y, [(a[0], 0), (b[0], 0), (b[0], b[1] - fond), (a[0], a[1] - fond)], (34, 36, 38), cache=False)
    m.poutre((-bord - .1, haut + .1, o - .1), (bord + .1, haut + .1, o - .1), .62, .24, BLOND[2])
    for g in (-1, 1):   # les murs en aile, qui descendent vers le chemin
        s, s1 = g * 2.6, g * 3.08; F = [(0, 0), (3.9, 0), (3.9, y + .35 - fond), (0, y + 2.9 - fond)]
        m.surface((s, fond, o), O, Y, F, BLOND, motif="moellons") if g < 0 else m.surface((s, fond, o + 3.9), -O, Y, [(3.9 - a, b) for a, b in F], BLOND, motif="moellons")
        m.surface((s1, fond, o), O, Y, F, BLOND, motif="moellons") if g > 0 else m.surface((s1, fond, o + 3.9), -O, Y, [(3.9 - a, b) for a, b in F], BLOND, motif="moellons")
        m.poutre(((s + s1) / 2, y + 2.98, o), ((s + s1) / 2, y + .43, o + 3.9), .62, .18, BLOND[2]); m.surface((min(s, s1), fond, o + 3.9), S, Y, (.48, y + .35 - fond), BLOND, motif="moellons")
    m.surface((-2.6, y - voie_trace.RUS[1][5] + .22, 6.5), S, -O, (5.2, 6.5 - o + 3.3), EAU_SOMBRE, cache=False); return m, y


def rond(m, c, r, h, couleur, n=12, bas=0., dessus=None):
    """un cylindre debout : une borne, un socle"""
    c = V3(*c); a = np.arange(n) * 2 * np.pi / n; F = np.c_[np.cos(a), np.sin(a)]; m.profil(r * F, c + Y * bas, S, -O, Y * (h - bas), couleur, bouts=False, lisse_=True, pas=9); m.surface(c + Y * h, S, -O, r * F, couleur if dessus is None else dessus, cache=False)


def rondins(m, P, sol, haut=.82, tous=2.):
    """une barrière de rondins : des poteaux clairs, une seule lisse ; P : des points (x, z)"""
    P = np.array(P, float); d = np.r_[0, np.cumsum(np.hypot(*np.diff(P, axis=0).T))]; n = max(1, int(round(d[-1] / tous))); q = np.linspace(0, d[-1], n + 1); C = np.stack([np.interp(q, d, P[:, k]) for k in (0, 1)], 1); H = [sol(*c) for c in C]
    for c, y in zip(C, H): rond(m, (c[0], y, c[1]), .085, haut, GRUME, 9, -.3, (224, 206, 172))
    for a, b, y, z in zip(C, C[1:], H, H[1:]): m.tube([(a[0], y + haut - .17, a[1]), (b[0], z + haut - .17, b[1])], .062, GRUME, 7)


def panneau(m, x, z, y, vers, genre, haut=2.3):
    """un panneau sur son mât gris, tourné vers « vers » (x, z) : « stop », ou une limite (« 3,2 », « 2,9 »)"""
    w = V3(vers[0], 0, vers[1]); w /= np.linalg.norm(w); u = np.cross(Y, w); c = V3(x, y + haut, z) + w * .05; m.tube([(x, y - .3, z), (x, y + haut + .38, z)], .032, (150, 156, 160), 6); poly = lambda r, n, f: np.array([(r * np.cos(a + f), r * np.sin(a + f)) for a in np.arange(n) * 2 * np.pi / n])
    def face(r, n, f, e, ton, motif=None):
        P = poly(r, n, f); m.surface(c + w * e, u, Y, P, ton, cache=False) if motif is None else m.surface(c + w * e - u * r - Y * r, u, Y, P + r, ton, motif=motif, etire=True, cache=False)
    r, n, f = (.42, 8, np.pi / 8) if genre == "stop" else (.4, 18, 0); m.surface(c - w * .012, -u, Y, poly(r, n, f), (128, 132, 136), cache=False)
    if genre == "stop": face(r, n, f, .0, PEINTURE); face(r * .94, n, f, .012, [(196, 36, 44), (196, 36, 44), (244, 244, 242)], "stop")
    else: face(r, n, f, .0, (200, 40, 46)); face(r * .78, n, f, .012, [(34, 34, 38), (140, 140, 142), (246, 246, 244)], "limite" + genre[0])


def placette(R):
    """la petite place avant l'avenue (vidéo, 23 min 10) : la terrasse ronde en lames de bois gris et sa borne au milieu, la poubelle de bois, une table et deux bancs sous le grand arbre, une clôture basse de rondins derrière ;
    au bord de l'avenue, le poteau de balisage, le bac bleu-vert, le stop de ceux qui sortent, sous son panneau de fin de voie verte"""
    m = Maison(); sol = lambda x, z: float(R.hauteur([x], [z])[0]); x, z = voie_sud.TERRASSE; y = sol(x, z); P = voie_trace.PLACETTE; r = 4.2; n = 40; a = np.arange(n) * 2 * np.pi / n; F = np.c_[np.cos(a), np.sin(a)]
    m.profil(r * F, (x, y - .2, z), S, -O, Y * .29, LATTES[0], bouts=False, lisse_=True, pas=9); m.surface((x, y + .09, z), S, -O, r * F, BOIS_G, motif="planches", cache=False)
    mob.cylindre(m, (x, y + .09, z), .17, 1.3, GRUME, 12, 0, (224, 206, 172)); mob.cylindre(m, (x, y + 1.05, z), .185, .07, LATTES[0], 12); mob.poubelle(m, x + 2.9, y + .09, z + 2.1, "bois")
    for v in (-2.5, -1.35): c = V3(x + 3.35 * np.cos(v), y + .09, z + 3.35 * np.sin(v)); u = V3(-np.sin(v), 0, np.cos(v)); w = V3(np.cos(v), 0, np.sin(v)); [m.poutre(c - u * .95 + w * o + Y * .46, c + u * .95 + w * o + Y * .46, .17, .06, LATTES[1 + (o > 0)]) for o in (-.19, 0, .19)]; [m.poutre(c + u * s + Y * .0, c + u * s + Y * .43, .42, .12, LATTES[0], haut=u) for s in (-.66, .66)]
    tx, tz, ta = voie_sud.TABLE_PLACE; mob.table(m, tx, sol(tx, tz), tz, ta); rondins(m, [P[1] + (0, .5), P[0] + (.5, .5), P[6] + (.5, 0), P[5] + (.6, -.7)], sol)
    q = 2103.9, 4654.2; panneau(m, *q, y, (0, -1), "stop", 1.75); mob.carres(m, *(q[0], y, q[1]), (0, -1), [((40, 78, 160), "fin")], 2.55)
    mob.fleche(m, 2100.6, sol(2100.6, 4654.9), 4654.9, (.3, -1), [((226, 110, 52), 1), ((60, 150, 168), 1), ((60, 150, 168), -1)]); mob.poubelle(m, 2098.6, sol(2098.6, 4654.6), 4654.6, "bac")
    m.tube([(2094.6, y - .3, 4656.2), (2094.6, y + 2.75, 4656.2)], .04, mob.ZINC, 6); m.surface((2093.6, y + 2.3, 4656.15), -S, Y, np.array([(-1.9, 0), (-.3, 0), (0, .19), (-.3, .38), (-1.9, .38)]), PEINTURE, cache=False); m.surface((2093.6, y + 2.3, 4656.2), S, Y, np.array([(0, .19), (.3, 0), (1.9, 0), (1.9, .38), (.3, .38)]), (170, 174, 176), cache=False)
    return m, y


XR, ZR, DEMI_ROUTE = 2122.2, 4658.7, 4.95   # où la voie ferrée croise l'avenue ; à quelle distance de son milieu sont les murs du pont
def avenue(R):
    """l'avenue des Sources : le passage piéton, le trottoir rose et sa barrière de rondins, le grillage derrière ; les panneaux du pont"""
    m = Maison(); l = R.branches["route"]; P = l.P[:, :2]; n = voie_trace.droite(P); y = float(l.P[0, 2]); i = lambda x: int(np.abs(P[:, 0] - x).argmin()); q = lambda x, d, h=0.: (lambda k: V3(P[k, 0] + n[k, 0] * d, l.P[k, 2] + h, P[k, 1] + n[k, 1] * d))(i(x)); sol = lambda x, z: float(R.hauteur([x], [z])[0])
    for x in (2097, 2069):   # les passages piétons : des bandes de 50 cm, tous les mètres
        k = i(x); w = V3(n[k, 1], 0, -n[k, 0]); c = V3(P[k, 0], y + .03, P[k, 1]); v = V3(n[k, 0], 0, n[k, 1])
        for d in np.arange(-2.5, 2.6, 1.): quad(m, *(c + w * a + v * (d + b) for a, b in ((-1.4, -.25), (1.4, -.25), (1.4, .25), (-1.4, .25))), PEINTURE, cache=False)
    def trottoir(X, d0, d1, ton):   # une bordure du côté de la chaussée, puis le trottoir ; ils suivent la route quand elle monte
        g = np.sign(d0); e = d0 + g * .2; pied = lambda x: (lambda p: V3(p[0], min(p[1], sol(p[0], p[2]) - .15), p[2]))(q(x, d1, -.3))   # son bord descend jusqu'au sol, jamais une dalle en l'air (30/12)
        for a, b in zip(X, X[1:]):
            for u, v, h, c in ((d0, e, .13, BORDURE), (e, d1, .12, ton)): quad(m, q(a, u, h), q(b, u, h), q(b, v, h), q(a, v, h), c, cache=False, pas=1.4)
            quad(m, q(a, d0, -.06), q(b, d0, -.06), q(b, d0, .13), q(a, d0, .13), BORDURE, vers=(q(a, 0, 0) - q(a, g, 0)), cache=False); quad(m, pied(a), pied(b), q(b, d1, .12), q(a, d1, .12), BORDURE, vers=(q(a, g, 0) - q(a, 0, 0)), cache=False)
        for x, d in ((X[0], -1), (X[-1], 1)): quad(m, q(x, d0, -.06), pied(x), q(x, d1, .12), q(x, d0, .12), BORDURE, vers=V3(d, 0, 0), cache=False)
    MUR = DEMI_ROUTE - .04; GRIS = (178, 176, 172); trottoir([*np.arange(2099.5, 2129, 3.), 2130.6], 3.12, MUR, TROTTOIR); trottoir([2113.4, *np.arange(2116, 2137, 3.), *np.arange(2140, 2300, 6.)], -3.12, -4.3, GRIS)   # à droite, rose, jusqu'à la sortie du pont ; à gauche, étroit, sous le pont puis tout le long de la côte
    trottoir([*np.arange(2150, 2300, 6.)], 3.12, 4.7, GRIS); C = [q(x, 4.45, 0)[[0, 2]] for x in np.arange(2151, 2296, 8.)]; rondins(m, C, sol, 1.05)   # après le chemin, la route monte entre son trottoir et sa barrière de bois
    for d in (-.0,):   # l'axe de la chaussée, dans la côte : un tiret de 3 m tous les 8 m
        for x in np.arange(2150, 2296, 8.): quad(m, q(x, d - .06, .03), q(x + 3, d - .06, .03), q(x + 3, d + .06, .03), q(x, d + .06, .03), PEINTURE, cache=False)
    for d0, x0, x1 in ((3.12, 2130.6, 2150.), (-3.12, 2100., 2113.4)):   # là où un chemin arrive : la bordure s'abaisse et continue à fleur ; le sable s'arrête net contre elle, comme dans la vidéo
        X = np.linspace(x0, x1, int((x1 - x0) / 1.6) + 1); e = d0 + np.sign(d0) * .22; [quad(m, q(a, d0, .035), q(b, d0, .035), q(b, e, .035), q(a, e, .035), BORDURE, cache=False) for a, b in zip(X, X[1:])]
    for g in (1, -1):   # un caniveau de béton des deux côtés, contre la bordure : la limite entre le goudron et le sable, peinte, est toujours un peu floue ; elle passe dessous
        X = [*np.arange(2100, 2160, 2.), *np.arange(2160, 2300, 5.)]; [quad(m, q(a, g * 2.66, .028), q(b, g * 2.66, .028), q(b, g * 3.12, .03), q(a, g * 3.12, .03), CANIVEAU, cache=False) for a, b in zip(X, X[1:])]
    H = [q(x, 3.62, 0)[[0, 2]] for x in (2100.4, 2106, 2112, 2117.4)]; rondins(m, H, lambda *_: y + .12, .95); [mob.cylindre(m, (*(lambda c: (c[0], y + .12, c[1]))(H[0] + (H[-1] - H[0]) * i / 8),), .2, .025, PEINTURE, 14) for i in range(9)]   # une seule barrière, jusqu'au pont, sur ses plots blancs
    for x in (2076, 2052): c = q(x, -4.1, 0); mob.lampadaire(m, c[0], c[1], c[2], (0, 1))
    c = q(2160, -5.1, 0); mob.lampadaire(m, c[0], c[1], c[2], (0, 1)); c = q(2222, -5.1, 0); mob.lampadaire(m, c[0], c[1], c[2], (0, 1))
    c = q(2093.4, 4.4, 0); mob.carres(m, c[0], y, c[2], (-1, 0), [(mob.BLEU, "passage"), (mob.BLEU, "passage")], 2.6)
    for k, d in enumerate((-4.9, -5.7)): c = q(2141.5 + 1.1 * k, d, 0); mob.cylindre(m, c, .15, .85, PEINTURE, 12, -.3); mob.cylindre(m, c + Y * .55, .158, .12, (150, 158, 166), 12)   # deux bornes blanches, après le pont
    c = q(2147.6, 3.9, 0); m.tube([c - Y * .3, c + Y * 2.7], .035, mob.ZINC, 6); f = c + Y * 2.35 - S * .05; a = np.arange(20) * 2 * np.pi / 20; D = lambda r: r * np.c_[np.cos(a), np.sin(a)]   # la fin de la limite à 30
    m.surface(f, O, Y, D(.38), (44, 48, 54), cache=False); m.surface(f - S * .01, O, Y, D(.345), (240, 240, 236), cache=False); m.surface(f - S * .02, O, Y, np.array([(-.29, -.21), (-.21, -.29), (.29, .21), (.21, .29)]), (44, 48, 54), cache=False); m.surface(f + S * .012, -O, Y, D(.38), (160, 164, 166), cache=False)
    c = q(2141.6, 5.6, 0); mob.fleche(m, *c, (-1, .2), [((226, 110, 52), 1), ((60, 150, 168), 1)]); c = q(2143.6, 6.3, 0); mob.poubelle(m, *c, "bac")
    F = [q(x, 5.35, 0)[[0, 2]] for x in (2074, 2082, 2090, 2098, 2106, 2112.4)] + [np.array(v, float) for v in ((2112.4, 4672), (2110, 4700), (2106, 4732), (2074, 4730), (2068, 4700))]   # le terrain des anciennes voies, fermé tout autour
    for a, b in zip(F, F[1:] + F[:1]): cloture(m, a, b, sol, 1.7, (122, 128, 130), FIL, "losanges", 2.8, gros=.04)
    panneau(m, 2110.6, 4663.35, y + .12, (-1, 0), "3,2", 2.85); panneau(m, 2110.6, 4663.35, y + .12, (-1, 0), "2,9", 2.0)   # un seul mât, comme dans la vidéo : la hauteur, et dessous la largeur
    for z, g in ((ZR - DEMI_ROUTE + .42, -1), (ZR + DEMI_ROUTE - .42, 1)): mob.balise(m, 2114.1, y + .12, z, (-1, 0), g)   # une balise rayée de chaque côté de l'ouverture, devant le mur : jamais dessous
    return m, y


def pont_du_rail(R):
    """le pont du chemin de fer : deux culées de béton gris et leurs murs en aile, un tablier d'acier rouillé entre deux grandes poutres ; dessus, la voie"""
    m = Maison(); y = float(R.branches["route"].P[0, 2]); top = voie_trace.RAIL_HAUT; D = DEMI_ROUTE; W, pente = 3.4, voie_trace.TALUTE; bout = W + (top - y) * pente; ep = .95; assise = y + 3.72
    for g in (-1, 1):   # g : -1 vers Vichy, 1 vers Saint-Yorre
        z = ZR + g * D; z1 = z + g * ep; u = S * -g; face = lambda F, z_, v, tons: m.surface((XR, y - .6, z_), v, Y, [(a * v[0], b) for a, b in F], tons, motif="enduit", pas=1.4)
        F = [(-W, 0), (W, 0), (W, top + .28 - y + .6), (-W, top + .28 - y + .6)]; face([(-W, 0), (W, 0), (W, assise - y + .6), (-W, assise - y + .6)], z, u, BETON); quad(m, *(V3(XR + a, assise, b) for a, b in ((-W, z), (W, z), (W, z + g * .5), (-W, z + g * .5))), CHAPE); face([(-W, assise - y + .6), (W, assise - y + .6), F[2], F[3]], z + g * .5, u, BETON)
        quad(m, *(V3(XR + a, top + .28, b) for a, b in ((-W, z + g * .5), (W, z + g * .5), (W, z1), (-W, z1))), CHAPE)
        for c in (-1, 1):   # les murs en aile : ils descendent avec le talus
            G = [(c * W, 0), (c * bout, 0), (c * bout, .6 + .25), (c * W, top + .28 - y + .6)]; face(G, z, u, BETON); face(G, z1, -u, BETON); a, b = V3(XR + c * (W - .05), top + .3, z + g * ep / 2), V3(XR + c * (bout + .1), y + .28, z + g * ep / 2); m.poutre(a, b, ep + .16, .17, CHAPE)
            quad(m, *(V3(XR + c * bout, h, b) for h, b in ((y - .6, z), (y - .6, z1), (y + .25, z1), (y + .25, z))), BETON[1], vers=S * c)
    z0, z1 = ZR - D - .45, ZR + D + .45; h0, h1 = assise + .04, top + .42
    for c in (-1, 1):   # les deux grandes poutres, leurs ailes, leurs raidisseurs
        x = XR + c * 2.35; m.boite((x - .05, h0, z0), (x + .05, h1, z1), ROUILLE[1], "bh", cache=True, pas=1.1)
        for h in (h0, h1 - .05): m.boite((x - .2, h, z0), (x + .2, h + .06, z1), ROUILLE[2] if h > h0 else ROUILLE[0], cache=True, pas=1.4)
        for z in np.linspace(z0 + .1, z1 - .1, 11): m.boite((x - .15, h0 + .05, z - .025), (x + .15, h1 - .05, z + .025), ROUILLE[0], "bh")
        e = x + c * .62; m.boite((min(x, e), h1 - .14, z0), (max(x, e), h1 - .06, z1), ROUILLE[0], pas=1.4)   # la passerelle de service et son garde-corps
        for z in np.linspace(z0 + .1, z1 - .1, 6): m.poutre((e, h1 - .1, z), (e, h1 + .95, z), .05, .05, ROUILLE[1], haut=S)
        for h in (.5, .95): m.poutre((e, h1 + h, z0), (e, h1 + h, z1), .045, .05, ROUILLE[2])
    for z in np.linspace(z0 + .5, z1 - .5, 7): m.boite((XR - 2.3, h0 + .06, z - .1), (XR + 2.3, h0 + .4, z + .1), ROUILLE[0], "h", cache=True)
    m.boite((XR - 2.3, h0 + .4, z0), (XR + 2.3, top + .05, z1), ROUILLE[1], "Ss", cache=True, pas=1.4); return m, y


def voie_ferree(R):
    """la voie : le ballast et ses traverses, d'un seul dessin qui s'adoucit au loin ; deux rails"""
    m = Maison(); l = R.rail; P = l.P[:, :2]; n = voie_trace.droite(P); z = P[:, 1]; I = np.arange(int(np.abs(z - 4545).argmin()), int(np.abs(z - 5010).argmin()), 18); h = voie_trace.RAIL_HAUT; q = lambda i, d, e: V3(P[i, 0] + n[i, 0] * d, h + e, P[i, 1] + n[i, 1] * d); BAL = [(98, 88, 82), (146, 134, 124), (168, 156, 146)]
    for a, b in zip(I, I[1:]):
        quad(m, q(a, -1.35, .24), q(a, 1.35, .24), q(b, 1.35, .24), q(b, -1.35, .24), BAL, "ballast", cache=False)
        for g in (-1, 1): quad(m, q(a, g * 1.35, .24), q(b, g * 1.35, .24), q(b, g * 2.2, -.06), q(a, g * 2.2, -.06), BAL[1], cache=False, pas=9); m.profil([(-.04, 0), (.04, 0), (.04, .15), (-.04, .15)], q(a, g * .75, .25), V3(n[a, 0], 0, n[a, 1]), Y, q(b, g * .75, .25) - q(a, g * .75, .25), (150, 132, 122), bouts=False, pas=9)
    return m, h


def poteaux(R):
    """trois poteaux de bois, à l'entrée du chemin, après l'avenue"""
    m, L = Maison(), Long(R)
    for u in (6412.4, 6413.9, 6415.4): x, z = L.xz(u, -2.35); y = L.sol(u, -2.35); rond(m, (x, y, z), .095, 1.15, GRUME, 9, -.4, (224, 206, 172))
    return m, L.h(6413)


def hangar(R):
    """de l'autre côté des voies, au loin : un grand hangar bleu"""
    m = Maison((2018, 4896), (-.47, -.88)); y = float(R.hauteur([2030], [4896])[0]) - .4; L, P, H, F = 118, 46, 9., 11.6; B = [(74, 112, 152), (98, 138, 178), (120, 158, 194)]
    for u, p in ((S, (-L / 2, y, P / 2)), (-S, (L / 2, y, -P / 2))): m.surface(p, u, Y, (L, H), B, motif="volet", pas=6)
    for u, p in ((O, (-L / 2, y, -P / 2)), (-O, (L / 2, y, P / 2))): m.surface(p, u, Y, [(0, 0), (P, 0), (P, H), (P / 2, F), (0, H)], B, motif="volet", pas=6)
    for g in (-1, 1): quad(m, (-L / 2 - .5, y + H - .1, g * (P / 2 + .6)), (L / 2 + .5, y + H - .1, g * (P / 2 + .6)), (L / 2 + .5, y + F + .1, 0), (-L / 2 - .5, y + F + .1, 0), (198, 204, 206), pas=12)
    for s in np.arange(-L / 2 + 8, L / 2 - 6, 17.): m.surface((s, y, P / 2 + .06), S, Y, (6, 6.4), (214, 220, 224), cache=False, pas=6); m.surface((s + 8.6, y + 5.8, P / 2 + .06), S, Y, (6, 1.4), club.VERRE, motif="vitre1", etire=True, cache=False)
    return m, y


def demeure(centre, angle, L, P, H, F, R, mur, toits, motif, volets, cheminees=((.28, .2), (-.3, -.2)), portes=1, perron=True, etages=2, lucarnes=0, y=None, porte=((74, 62, 54), (98, 82, 70), (122, 104, 88))):
    """une belle maison claire à deux étages : un soubassement et des chaînes d'angle de pierre, des fenêtres à volets alignées, une corniche, un toit à quatre pentes. Sa façade (o) regarde vers l'angle donné"""
    a = np.radians(angle); m = Maison(centre, (np.cos(a), np.sin(a))); y = min(float(R.hauteur(*[[v] for v in m.poser(V3(s, 0, o))[[0, 2]]])[0]) for s in (-L / 2, L / 2) for o in (-P / 2, P / 2)) + .05 if y is None else y; l, p = L / 2, P / 2; E = H / etages
    for u, q, w in ((S, (-l, y - .8, p), L), (-S, (l, y - .8, -p), L), (O, (-l, y - .8, -p), P), (-O, (l, y - .8, p), P)): m.surface(q, u, Y, (w, H + .8), mur, motif="enduit", pas=1.6)
    m.boite((-l - .06, y - .8, -p - .06), (l + .06, y + .55, p + .06), PIERRE_CLAIRE[0], "b", pas=2.4); m.boite((-l - .1, y + E - .06, -p - .1), (l + .1, y + E + .1, p + .1), PIERRE_CLAIRE[2], pas=3); m.boite((-l - .28, y + H - .16, -p - .28), (l + .28, y + H + .12, p + .28), PIERRE_CLAIRE[2], pas=3)
    for s in (-1, 1):
        for o in (-1, 1):
            for k in range(int((H - .8) / .62)): e = .46 if k % 2 else .3; f = .76 - e; c = V3(s * l, y + .62 + k * .62, o * p); m.boite(c - [s * e, 0, o * f], c + [s * .045, .5, o * .045], PIERRE_CLAIRE[1], "bh")
    d, k = .62, F - H; r = l - p * .92 if l > p else 0.; r2 = 0. if l > p else p - l * .92; b = y + H + .1; C = [(-l - d, b, p + d), (l + d, b, p + d), (l + d, b, -p - d), (-l - d, b, -p - d)]; f0, f1 = V3(-r, y + F, -r2), V3(r, y + F, r2)   # le toit : quatre pentes, un faîte court
    if l > p: T = (([C[0], C[1], f1, f0], S), ([C[2], C[3], f0, f1], S), ([C[1], C[2], f1], O), ([C[3], C[0], f0], O))
    else: T = (([C[0], C[1], f1], S), ([C[2], C[3], f0], S), ([C[1], C[2], f0, f1], O), ([C[3], C[0], f1, f0], O))
    for Q, u in T: club.pan(m, Q, toits, motif, u)
    for q, v in zip(C, C[1:] + C[:1]): m.poutre(V3(*q) - Y * .05, V3(*v) - Y * .05, .1, .16, PIERRE_CLAIRE[2])
    for q, v in ((C[0], f1 if l <= p else f0), (C[1], f1), (C[2], f0 if l <= p else f1), (C[3], f0)): m.poutre(V3(*q) + Y * .04, v + Y * .05, .2, .12, toits[2], bouts=False)
    if r or r2: m.poutre(f0 + Y * .06, f1 + Y * .06, .26, .16, toits[2])
    for s, o in cheminees: c = V3(s * L, 0, o * P); m.boite(c + [-.42, y + H + .4, -.3], c + [.42, y + F + .75, .3], (206, 178, 156), "b", cache=True); m.boite(c + [-.52, y + F + .75, -.4], c + [.52, y + F + .92, .4], PIERRE_CLAIRE[2])
    for n, (u, q, w) in enumerate(((S, V3(-l, y, p), L), (-S, V3(l, y, -p), L), (O, V3(-l, y, -p), P), (-O, V3(l, y, p), P))):   # les fenêtres : les mêmes à chaque étage, l'une au-dessus de l'autre
        T = np.linspace(0, w, max(2, int(w / 2.7)) + 2)[1:-1]; milieu = len(T) // 2
        for e in range(etages):
            for i, t in enumerate(T):
                if n == 0 and e == 0 and portes and i == milieu:
                    m.surface(q + u * (t - .62) + O * .03, u, Y, (1.24, 2.5), list(porte), motif="planches", cache=False); [m.boite((q + u * (t + a))[[0, 1, 2]] + [-.12, 0, -.02], (q + u * (t + a)) + [.12, 2.72, .1], PIERRE_CLAIRE[2], "b") for a in (-.74, .74)]; m.boite(q + u * (t - .95) + [0, 2.62, -.02], q + u * (t + .95) + [0, 2.84, .16], PIERRE_CLAIRE[2])
                    if perron: [m.boite(q + u * (t - 1.2 + .2 * j) + [0, -.8, 0], q + u * (t + 1.2 - .2 * j) + [0, .02 - .17 * (2 - j), 1.3 - .35 * j], PIERRE_CLAIRE[1], "b", cache=True) for j in range(3)]
                else: h = 1.65 if e == 0 else 1.5; baie(m, q + u * (t - .5) + Y * (E * e + .95), u, 1., h, volets=volets)
    for i in range(lucarnes): s = (i - (lucarnes - 1) / 2) * 3.2; b = y + H + .75; m.boite((s - .6, b, p - 1.9), (s + .6, b + 1.35, p - .35), mur[1], "b", cache=True); baie(m, (s - .38, b + .2, p - .35), S, .76, .95); [quad(m, (s, b + 1.95, p - .15), (s, b + 1.95, p - 3.4), (s + g * .85, b + 1.28, p - 3.4), (s + g * .85, b + 1.28, p - .15), toits, motif) for g in (-1, 1)]; m.surface((s - .7, b + 1.33, p - .33), S, Y, [(0, 0), (1.4, 0), (.7, .58)], mur[1])
    return m, y


BRUNES = [(112, 78, 64), (146, 104, 84), (170, 126, 102)]   # les tuiles brunes de la maison du parvis
def lieu(R, u, d): L = Long(R); return tuple(L.xz(u, d))
def maisons_du_pre(R):
    """les deux belles maisons, au fond du pré ; à la fin, la maison blanche derrière sa haie, et la grande maison crème de l'esplanade, tournée vers nous"""
    BL = [(214, 220, 220), (234, 238, 236), (246, 248, 246)]
    return [demeure((2174, 4913), 92, 14, 11, 6.2, 9.4, R, CREME, ARDOISE, "tuiles2", [(110, 128, 140), (134, 154, 166), (158, 176, 186)]), demeure((2173, 4888), 86, 12.5, 10, 6., 9., R, [(232, 222, 210), (244, 236, 226), (250, 245, 238)], TUILES, "tuiles", [(150, 160, 156), (178, 188, 182), (200, 208, 202)]),
        demeure(lieu(R, *voie_sud.MAISON_CREME), 87, 14, 10.5, 6.4, 9.6, R, CREME, BRUNES, "tuiles", BL, lucarnes=2, porte=((38, 72, 112), (54, 96, 142), (76, 120, 166))),
        demeure(lieu(R, *voie_sud.MAISON_BLANCHE), 90, 12, 9, 5.8, 8.6, R, [(232, 232, 226), (242, 242, 236), (248, 248, 243)], TUILES, "tuiles", [(120, 140, 148), (146, 166, 174), (172, 190, 196)], perron=False)]


def kiosque(R):
    """le kiosque du parc : huit colonnes fines sur un socle de pierre, un toit d'ardoise à deux pentes et sa dentelle"""
    x, z = voie_sud.KIOSQUE; m = Maison((x, z), (-.64, .77)); y = float(R.hauteur([x], [z])[0]) - .05; P = lambda r, h, n=8, f=np.pi / 8: [V3(r * np.cos(a + f), y + h, r * np.sin(a + f)) for a in np.arange(n) * 2 * np.pi / n]; BL = (240, 240, 232); VERT = (70, 104, 92)
    def ceinture(A, B, tons, motif=None, **k): [quad(m, A[i], A[(i + 1) % 8], B[(i + 1) % 8], B[i], tons, motif, (A[i] + A[(i + 1) % 8]) * [1, 0, 1], **k) for i in range(8)]
    ceinture(P(3.3, -.4), P(3.3, .72), PIERRE_CLAIRE, "moellons", pas=1.); ceinture(P(3.42, .72), P(3.42, .88), PIERRE_CLAIRE[2]); q = P(3.42, .88); m.surface((0, y + .88, 0), S, -O, [(p[0], -p[2]) for p in q], (206, 198, 184))
    for j in range(4): m.boite((-.95, y - .4, 3. + .3 * j), (.95, y + .88 - .22 * j - .2, 3.3 + .3 * j), PIERRE_CLAIRE[1], "bd", cache=True)
    A = P(3.05, 0)
    for a in A: m.tube([a + Y * .88, a + Y * 1.1, a + Y * 3.95], [.1, .055, .05], BL, 8); rond(m, a + Y * 3.7, .1, .12, BL, 8)
    for i in range(8):
        a, b = A[i], A[(i + 1) % 8]; w = b - a; L = np.linalg.norm(w); w /= L; dehors = (a + b) * [1, 0, 1]
        if abs((a + b)[0]) > .5 or (a + b)[2] < 0: quad(m, a + Y * 1., b + Y * 1., b + Y * 1.74, a + Y * 1.74, [BL] * 3, "barreaux", dehors, grille=True, cache=False); m.poutre(a + Y * 1.78, b + Y * 1.78, .07, .06, BL); m.poutre(a + Y * .99, b + Y * .99, .05, .05, BL)
        for g, p in ((1, a), (-1, b)): t = np.linspace(0, np.pi / 2, 6); m.tube([p + w * g * (.72 * (1 - np.cos(v))) + Y * (3.05 + .72 * np.sin(v)) for v in t], .028, BL, 5)   # les petites consoles rondes
        quad(m, a * 1.0 + Y * 3.62, b + Y * 3.62, b + Y * 3.95, a + Y * 3.95, [BL] * 3, "corbeaux", dehors, grille=True, cache=False)
    e, f, g = P(3.75, 3.95), P(1.5, 5.05), P(.12, 6.5); [club.pan(m, [p[i], p[(i + 1) % 8], q[(i + 1) % 8], q[i]], ARDOISE, "tuiles2", p[(i + 1) % 8] - p[i]) for p, q in ((e, f), (f, g)) for i in range(8)]; ceinture(P(3.75, 3.78), e, BL); ceinture(P(1.52, 5.0), P(1.52, 5.12), VERT)
    m.surface((0, y + 3.86, 0), S, O, [(p[0], p[2]) for p in P(3.74, 0)], (222, 218, 206)); m.tube([(0, y + 6.4, 0), (0, y + 6.7, 0), (0, y + 6.82, 0), (0, y + 7.4, 0)], [.1, .13, .05, .025], VERT, 8); return m, y


def allee(R):
    """l'allée du parc : deux rangs de platanes taillés en tête de chat, des jeunes entre eux ; les bancs"""
    m, L = Maison(), Long(R)
    for i, (u, d, k) in enumerate(voie_sud.ALLEE):
        x, z = L.xz(u, d); y = L.sol(u, d)
        for j, (P, r) in enumerate(voie_sud.taille(k, i)[0]): m.tronc(np.array(P) + [x, y - .1, z], r, voie_sud.ECORCE_CLAIRE, 9 if j == 0 else 5, tours=1)
    u, d, k = voie_sud.PLATANE; x, z = L.xz(u, d); y = L.sol(u, d); q = Maison()
    for j, (P, r) in enumerate(platane(k, 41)[0]): q.tronc(np.array(P) + [x, y - .1, z], r, ECORCE, 14 if j == 0 else 8 if r[0] > .2 else 4, tours=2 if j == 0 else 1)   # et le gros platane, avant la passerelle
    return [(m, L.h(7200)), (q, y)]


def mur_du_parc(R):
    """au bout du parc, à droite : le long mur clair qui le sépare des voies"""
    m, L = Maison(), Long(R); U = np.linspace(7096, voie_trace.PORTAIL, 27); C = [(7096, 30.), (7096, 22.), *((u, 15.5) for u in U)]
    for u, v in zip(C, C[1:]):
        a, b = (np.r_[L.xz(*t), 0][[0, 2, 1]] for t in (u, v)); h = min(L.sol(*u), L.sol(*v)); a[1] = b[1] = h - .3; n = np.cross(b - a, Y); quad(m, a, b, b + Y * 2.1, a + Y * 2.1, CREME, "enduit", vers=-n, pas=2.); m.poutre(a + Y * 2.16, b + Y * 2.16, .42, .14, TUILES[1], bouts=False)
    return m, L.h(7250)


BLEU_VERT = (58, 112, 116); BLEU_VERTS = [(48, 98, 102), (66, 122, 126), (92, 148, 150)]; ENDUIT = [(206, 200, 188), (218, 213, 202), (228, 224, 214)]
def mur(m, a, b, sol, H, tons=ENDUIT, ep=.3, chaperon=(206, 176, 150), bas=.4):
    """un mur plein de a à b (x, z), par travées de 4 m qui suivent le sol, son chaperon débordant"""
    a, b = np.array(a, float), np.array(b, float); L = np.hypot(*(b - a)); n = max(1, int(round(L / 4.))); u = V3((b - a)[0] / L, 0, (b - a)[1] / L); w = np.cross(u, Y); P = [a + (b - a) * i / n for i in range(n + 1)]
    for p, q in zip(P, P[1:]):
        y = min(sol(*p), sol(*q)); A, B = V3(p[0], y - bas, p[1]), V3(q[0], y - bas, q[1])
        for g in (-1, 1): quad(m, A + w * g * ep / 2, B + w * g * ep / 2, B + w * g * ep / 2 + Y * (H + bas), A + w * g * ep / 2 + Y * (H + bas), tons, "enduit", vers=w * g, pas=2.)
        m.poutre(A + Y * (H + bas + .06), B + Y * (H + bas + .06), ep + .2, .13, chaperon, bouts=p is P[0] or q is P[-1])


def pilier(m, p, y, h, l=.56, tons=PIERRE_CLAIRE):
    x, z = p; m.boite((x - l / 2, y - .4, z - l / 2), (x + l / 2, y + h, z + l / 2), tons[1], "bh", cache=True, pas=1.2); m.boite((x - l / 2 - .07, y + h, z - l / 2 - .07), (x + l / 2 + .07, y + h + .13, z + l / 2 + .07), tons[2], cache=True); m.boite((x - l / 2 + .04, y + h + .13, z - l / 2 + .04), (x + l / 2 - .04, y + h + .24, z + l / 2 - .04), tons[1], "b")


def portail(R):
    """l'arrivée (vidéo, 28 min 40) : deux piliers de pierre à chapeau, une arche de fer bleu-vert et ses volutes, deux battants gris ouverts. Les grands murs partent des piliers et vont jusqu'au bout : à droite, jusqu'au mur du parc ;
    à gauche, un pilier, une petite porte noire, deux bacs sombres, puis le muret à grille verte qui longe la fin de l'allée, avec sa haie et la maison blanche derrière. Aucun mur ne s'arrête dans le vide"""
    U = voie_trace.PORTAIL; m, sol, mil = cadre(R, U, 5); y = float(R.y[U]); e = voie_trace.demi(U) + .1; h = 3.5; GH = voie_sud.GRAND_MUR
    for g in (-1, 1):
        c = g * (e + .46); m.boite((-.52, y - .4, c - .52), (.52, y + .45, c + .52), PIERRE_CLAIRE[0], "bh", cache=True)
        for u, p in ((S, (-.44, y + .45, c + .44)), (-S, (.44, y + .45, c - .44)), (O, (-.44, y + .45, c - .44)), (-O, (.44, y + .45, c + .44))): m.surface(p, u, Y, (.88, h - .45), PIERRE_CLAIRE, motif="moellons")
        m.boite((-.52, y + .45, c - .52), (.52, y + .53, c + .52), PIERRE_CLAIRE[2], "b"); m.boite((-.58, y + h, c - .58), (.58, y + h + .16, c + .58), PIERRE_CLAIRE[2], cache=True); m.boite((-.46, y + h + .16, c - .46), (.46, y + h + .34, c + .46), PIERRE_CLAIRE[1], "b"); m.boite((-.3, y + h + .34, c - .3), (.3, y + h + .5, c + .3), PIERRE_CLAIRE[2], "b")
        # un battant ouvert, rangé après le portail : des barreaux gris dans un cadre
        o = g * (e + .02); b0, b1 = .62, .62 + e - .1; GR = (112, 124, 130)
        for h_ in (.12, 1.0, 2.1): m.poutre((b0, y + h_, o), (b1, y + h_, o), .05, .07, GR)
        for s in (b0, b1): m.poutre((s, y + .1, o), (s, y + (2.45 if s == b0 else 2.12), o), .07, .07, GR, haut=O)
        m.surface((b0, y + .12, o), S, Y, (b1 - b0, 1.98), [(104, 116, 122)] * 3, motif="barreaux", grille=True, cache=False)
    t = np.linspace(0, np.pi, 21); arche = lambda k, b: [V3(0, y + b + k * np.sin(a), -(e + .05) * np.cos(a)) for a in t]; A, B = arche(1.35, 3.25), arche(1.0, 2.95); m.tube(A, .045, BLEU_VERT, 7); m.tube(B, .04, BLEU_VERT, 7)   # l'arche : deux arcs, et entre eux des volutes
    for i in range(2, 19, 2): m.poutre(B[i], A[i], .04, .04, BLEU_VERT, haut=S)
    for i in range(3, 18, 2): c = (A[i] + B[i]) / 2; r_ = np.linalg.norm(A[i] - B[i]) * .4; g = 1 if i < 10 else -1; m.tube([c + V3(0, np.sin(a), g * np.cos(a)) * r_ * (1 - a / 8.5) for a in np.linspace(0, 5.6, 10)], .022, BLEU_VERT, 5)
    for g in (-1, 1): m.tube([V3(0, y + 4.62, 0) + V3(0, .2 * np.sin(a) + .2, g * .28 * (1 - np.cos(a))) for a in np.linspace(0, 4.6, 9)], .028, BLEU_VERT, 5)
    m.tube([(0, y + 4.58, 0), (0, y + 5.35, 0)], [.04, .014], BLEU_VERT, 6)
    # le seuil : trois rangs de pavés
    for i, s in enumerate((-.62, -.2, .22)): m.surface((s, y + .03, e), -O, S, (2 * e, .4), [(150, 144, 136), (176, 170, 160), (194, 188, 178)], motif="claveaux", cache=False)
    # les murs, en vraie grandeur dans le pays
    w = Maison(); L = Long(R); s_ = lambda x, z: float(R.hauteur([x], [z])[0]); p = lambda u, d: tuple(L.xz(u, d)); u0, dg = voie_sud.MURET_VERT; mur(w, p(U, e + .9), p(U, 15.5), s_, GH); pilier(w, p(U, 15.5), s_(*p(U, 15.5)), GH + .25); mur(w, p(U, 15.5), p(U + 54, 15.4), s_, 1.1)
    P0 = p(U, -6.1); P1 = p(U, -7.3); mur(w, p(U, -e - .9), P0, s_, GH); mur(w, P1, p(U, dg), s_, GH)
    for q in (P0, P1, p(U, dg)): pilier(w, q, s_(*q), GH + .25)
    a, b = V3(P0[0], y, P0[1]), V3(P1[0], y, P1[1]); w.poutre((a * .78 + b * .22) + Y * 1.0, (a * .22 + b * .78) + Y * 1.0, .06, 2.0, NOIR); w.poutre(a + Y * 2.2, b + Y * 2.2, .3, .16, PIERRE_CLAIRE[2])   # la petite porte noire, sous son linteau
    for q in (-9., -10.1): x, z = p(U - .75, q); g = s_(x, z); w.boite((x - .3, g, z - .32), (x + .3, g + .98, z + .32), (62, 68, 66), "bh", cache=True); w.boite((x - .33, g + .98, z - .36), (x + .33, g + 1.08, z + .36), (84, 112, 88) if q > -9.5 else (92, 98, 98), "b")   # deux bacs sombres
    Q = [p(u, dg) for u in np.linspace(u0, U - .3, 10)]
    for a, b in zip(Q, Q[1:]):   # le long muret gris clair, sa grille verte dessus
        mur(w, a, b, s_, .72, ENDUIT, .24, (214, 210, 200)); y0 = min(s_(*a), s_(*b)) + .84; u = V3(b[0] - a[0], 0, b[1] - a[1]); l = np.linalg.norm(u); u /= l; w.surface((a[0], y0, a[1]), u, Y, (l, .95), [(52, 124, 98), (52, 124, 98), (78, 150, 124)], motif="barreaux", cache=False, grille=True)
        for v in (0, .5): c = V3(a[0], y0, a[1]) + u * l * v; w.poutre(c - Y * .1, c + Y * 1.0, .06, .06, (44, 108, 86), haut=u)
        w.poutre((a[0], y0 + .96, a[1]), (b[0], y0 + .96, b[1]), .05, .05, (44, 108, 86))
    mur(w, Q[0], p(u0, dg - 22), s_, 1.5); mur(w, p(u0, dg - 22), p(U, dg - 22), s_, 1.5); mur(w, p(U, dg), p(U, dg - 22), s_, GH - .3)   # et il se referme derrière la maison
    return m, y, w


def esplanade(R):
    """derrière le portail, le bout de la balade : le gravillon clair, dix bornes de pierre blanche en deux rangs, la maison crème à gauche derrière son muret, le grand disque vert à droite, les panneaux jaunes, un banc, et la rue au fond"""
    m, L = Maison(), Long(R); U = voie_trace.PORTAIL; sol = lambda x, z: float(R.hauteur([x], [z])[0]); p = lambda u, d: tuple(L.xz(u, d)); en = lambda u, d, h=0.: (lambda q: V3(q[0], sol(*q) + h, q[1]))(p(u, d)); BL = (236, 234, 226)
    for i in range(5):
        for d in (-3.5, 3.5): c = en(U + 9 + 6 * i, d); rond(m, c, .23, .74, BL, 14, -.2); rond(m, c + Y * .74, .19, .08, (248, 247, 242), 14)
    # la maison crème : son muret, sa grille, ses deux piliers devant la porte bleue ; il part du grand mur et tourne au coin de la rue
    d0, u1 = -13.4, U + 46; porte = voie_sud.MAISON_CREME[0]
    for a, b in ((U, porte - 1.5), (porte + 1.5, u1)):
        q = np.linspace(a, b, max(2, int((b - a) / 5) + 1))
        for s, e in zip(q, q[1:]): A, B = p(s, d0), p(e, d0); mur(m, A, B, sol, .7, ENDUIT, .24, (214, 210, 200)); y0 = min(sol(*A), sol(*B)) + .82; u = V3(B[0] - A[0], 0, B[1] - A[1]); l = np.linalg.norm(u); u /= l; m.surface((A[0], y0, A[1]), u, Y, (l, .8), [(92, 102, 108)] * 3, motif="barreaux", cache=False, grille=True); m.poutre((A[0], y0 + .82, A[1]), (B[0], y0 + .82, B[1]), .045, .05, (86, 96, 102))
    for s in (porte - 1.5, porte + 1.5, u1): pilier(m, p(s, d0), sol(*p(s, d0)), 1.75, .46)
    mur(m, p(u1, d0), p(u1, d0 - 22), sol, 1.2, ENDUIT, .24, (214, 210, 200)); mur(m, p(u1, d0 - 22), p(U, d0 - 22), sol, 1.5)
    q = np.linspace(d0, voie_sud.MAISON_CREME[1] + 6.4, 5)   # l'allée, du portillon à la porte
    for a, b in zip(q, q[1:]): quad(m, en(porte - .9, a, .05), en(porte + .9, a, .05), en(porte + .9, b, .05), en(porte - .9, b, .05), (204, 196, 184), cache=False)
    # le disque : une grande roue verte, percée, debout sur son socle
    u0, d = voie_sud.DISQUE; c = en(u0, d); w = np.array([0, 0, 1.]); k = V3(*(np.array([L.xz(u0 + 1, d)[0] - L.xz(u0 - 1, d)[0], 0, L.xz(u0 + 1, d)[1] - L.xz(u0 - 1, d)[1]]))); k /= np.linalg.norm(k); f = np.cross(Y, k); f = f if f @ (en(u0, 0) - c) > 0 else -f; z_ = (-k * .86 + f * .5) / np.linalg.norm(-k * .86 + f * .5); u = np.cross(Y, z_)   # tourné vers celui qui arrive
    m.poutre(c - Y * .3 - u * .7, c - Y * .3 + u * .7, .9, 1.0, PIERRE_CLAIRE[1]); o = c + Y * 1.84; a = np.arange(28) * 2 * np.pi / 28; R1, R0 = 1.72, .52; cer = lambda r, s: [o + z_ * s + u * r * np.cos(v) + Y * r * np.sin(v) for v in a]; V, VC, VS = (74, 142, 104), (104, 172, 128), (50, 108, 82); A, B, C, D = cer(R1, .11), cer(R0, .11), cer(R1, -.11), cer(R0, -.11)
    for i in range(28): j = (i + 1) % 28; n = (A[i] + A[j]) / 2 - o; n = n - z_ * (n @ z_); quad(m, A[i], A[j], B[j], B[i], VC if (i // 7) % 2 else V, vers=z_, cache=False); quad(m, C[i], C[j], D[j], D[i], VS, vers=-z_, cache=False); quad(m, A[i], A[j], C[j], C[i], VS, vers=n, cache=False); quad(m, B[i], B[j], D[j], D[i], VS, vers=-n, cache=False)
    # au bout, avant la rue : deux panneaux jaunes, un banc, une poubelle
    for s, d in ((U + 41, 6.6), (U + 44.5, 8.4)):
        c = en(s, d); [m.poutre(c + u * v - Y * .3, c + u * v + Y * 1.95, .07, .07, (150, 156, 160), haut=u) for v in (-.5, .5)]; F = c + z_ * .05 - u * .62 + Y * .85; m.surface(F, u, Y, (1.24, 1.05), (240, 196, 62), cache=False); m.surface(F + u * 1.24 - z_ * .1, -u, Y, (1.24, 1.05), (176, 182, 184), cache=False)
        for h_, l in ((.78, .9), (.6, .7), (.44, .8)): m.surface(F + z_ * .01 + u * .15 + Y * h_, u, Y, (l, .07), (96, 88, 62), cache=False)
        m.surface(F + z_ * .01 + u * .15 + Y * .12, u, Y, (.5, .22), (72, 132, 112), cache=False)
    x, z = p(U + 20, 5.6); mob.poubelle(m, x, sol(x, z), z, "bac"); return m, L.h(U + 20)


SAINT_YORRE = [(2169, 4739, 13, 10, 98), (2212, 4727, 19, 14, 150), (2186, 4826, 16, 8, 89), (2184, 4806, 15, 8, 89), (2180, 4780, 17, 8, 89), (2170, 4760, 13, 8, 80), (2179, 4718, 19, 8, 3), (2218, 4750, 16, 11, 89), (2217, 4774, 15, 8, 89), (2217, 4796, 15, 8, 89), (2219, 4837, 15, 9, 90), (2222, 4859, 14, 11, 89), (2207, 4882, 15, 9, 89), (2209, 4904, 13, 8, 86), (2188, 4957, 17, 12, 57), (2196, 5038, 15, 13, 178), (2224, 4933, 15, 10, 66), (2245, 4866, 22, 9, 177),
               (1920, 5558, 13, 10, 93), (1952, 5555, 10, 9, 175), (1958, 5401, 15, 8, 81), (1964, 5433, 11, 7, 88), (1953, 5470, 9, 8, 177), (1926, 5668, 12, 8, 168), (1897, 5674, 14, 10, 169), (1824, 5676, 14, 9, 82), (1790, 5676, 13, 9, 88), (1806, 5630, 13, 8, 88), (1778, 5630, 12, 8, 88), (1800, 5583, 14, 8, 92), (1773, 5577, 26, 14, 104), (1960, 5640, 14, 9, 170), (1990, 5575, 12, 9, 85), (2020, 5540, 13, 9, 80), (2010, 5470, 12, 9, 88), (2030, 5420, 12, 9, 85)]


JARDINS = lambda R: parcelles(R, SAINT_YORRE, 1853, [voie_sud.boite(2174, 4913, 22, 19, 92), voie_sud.boite(2173, 4888, 20, 18, 86), np.array([lieu(R, u, d) for u, d in ((7290, -12), (7455, -12), (7455, -38), (7290, -38))])])
def batir(R):
    """-> (celles qui se voient de loin, les autres) : des maisons prêtes à éclairer, avec la hauteur du sol à leur pied"""
    a, y, b = portail(R); loin = [pont_du_rail(R), hangar(R), *maisons_du_pre(R), kiosque(R), vieille_arche(R), mur_du_parc(R), (a, y), (b, y), voie_ferree(R), *village(R, SAINT_YORRE, 1853)]
    return loin, [passerelle(R), belvedere(R), placette(R), avenue(R), poteaux(R), *allee(R), esplanade(R), *JARDINS(R), *meubles(R, voie_sud.MEUBLES), banc(R, voie_trace.PORTAIL + 17, 5.4), *(banc(R, u, d) for u, d in voie_sud.BANCS)]
