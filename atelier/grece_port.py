"""Le petit port : le quai et ses bornes, les tavernes, les remises à bateaux aux portes de couleur, la jetée et son feu, l'îlot à la chapelle, les barques, et le grand escalier blanc qui monte dans la falaise rouge
jusqu'aux moulins. D'après les vrais ports de Santorin et de Milos. Les barques flottent (b.flot) : le jeu les balance à peine (code/monde/grece.js, « barques »)."""
import numpy as np
import motifs
from scipy import ndimage
from grece_formes import Bati, O, S, Y, un
from grece_maisons import *
from grece_route import PIERRES, le_long, muret, panneaux
from grece_trace import PLACES, QUAI, demi, droite, tirer
from grece_village import g_cafe, g_cube, g_voute, murs, parcelle, peinture, tirage

ROUGES = T3((.53, .27, .19), (.73, .42, .30), (.87, .57, .43))   # la pierre rouge du port
VERTE, BLEUE, ROUILLE, SAFRAN, TURQUOISE = VERT, BLEU, T3((.32, .10, .05), (.74, .30, .16), (.92, .54, .36)), JAUNE, TURQ
bord = lambda v, u: next(d for d in np.arange(3., 14., .05) if v.R.eau(*v.point(u, -d)[:, None])[0] < .02)   # la distance de l'axe au bord du quai


# ---- le quai ----
def quai(v):
    """le mur du quai, jusqu'à l'eau ; sa margelle claire, coupée en biais à chaque angle (des blocs droits laissaient là une encoche ouverte) ; les bornes d'amarrage"""
    P = np.array(QUAI, float); y = 1.9; L = tirer(P, 4.8); D = np.diff(L, axis=0); biais = np.tan(np.r_[0, np.arctan2(D[:-1, 0] * D[1:, 1] - D[:-1, 1] * D[1:, 0], (D[:-1] * D[1:]).sum(1)), 0] / 2)
    for a, b_, i0, i1 in zip(L[:-1], L[1:], biais[:-1], biais[1:]):
        d = b_ - a; l = np.hypot(*d); e = d / l; b = v.poser(a, e, (a + b_) / 2); b.muret = b.reflet = True; m = (a + b_) / 2; s = 1 if v.R.eau(*(m + np.array([-e[1], e[0]]) * .6)[:, None])[0] < 0 else -1   # de quel côté est l'eau
        q = (lambda x: (x, 0, 0)) if s > 0 else (lambda x: (l - x, 0, 0)); u = S if s > 0 else -S; b.carreler(np.array(q(0)) + Y * 0, u, Y, (l, y - .02), "blocs", PIERRE * .96)
        z0, z1 = (-.42, .10) if s > 0 else (-.10, .42); x0, x1, w0, w1 = i0 * z1, l - i1 * z1, i0 * z0, l - i1 * z0; b.plan((x0, y - .02, z1), S, Y, (x1 - x0, .15), PERLE, bords=(None, None, None, Y)); b.plan((w1, y - .02, z0), -S, Y, (w1 - w0, .15), PERLE, bords=(None, None, None, Y)); b.plan((0, y + .13, z1), S, -O, [(x0, 0), (x1, 0), (w1, .52), (w0, .52)], PERLE, bords=(None, None, O, -O))
    for u in (6, 19, 33, 47, 61, 78, 96, 112, 128, 146, 164): d = bord(v, u); borne(v, *v.point(u, -(d - .62)))
    for x, z in ((-485.8, 160.2), (-494.6, 178.4), (-505.2, 171.6)): borne(v, x, z)


def borne(v, x, z): b = v.poser((x, z), (1, 0)); b.rue_y = None; b.fin = 1; p = np.array([0, 1.9, 0.]); b.piece("tube", [p, p + Y * .06, p + Y * .10, p + Y * .34, p + Y * .40, p + Y * .50, p + Y * .54], [.22, .22, .12, .11, .20, .19, .10], FER * 1.5, n=9); return b


def feu(v, x=-503.2, z=175.6, y=1.9):
    """le petit feu blanc au bout de la jetée"""
    b = v.poser((x, z), un(np.array([.6, .8]))); b.rue_y = None; b.reflet = True; b.ton = BLANC; b.phare = (0, y + 4.49, 0); p = (0, y - .3, 0); cylindre(b, p, 1.75, 1.75, .75, BLANC, 20); disque(b, (0, y + .45, 0), 1.75, BLANC, 20); cylindre(b, (0, y + .4, 0), .98, .74, 3.5, BLANC, 20); cylindre(b, (0, y + 3.86, 0), 1.02, 1.02, .16, BLANC, 20); disque(b, (0, y + 4.02, 0), 1.02, BLANC, 20)
    b.piece("tube", [(0, y + 4.0, 0), (0, y + 4.95, 0)], .40, BLEU[1], n=10); b.piece("tube", [(0, y + 4.18, 0), (0, y + 4.80, 0)], .425, V(.80, .93, .90), n=10); [b.piece("poutre", (.44 * np.cos(a), y + 4.1, .44 * np.sin(a)), (.44 * np.cos(a), y + 4.9, .44 * np.sin(a)), .035, .035, BLEU[1], bouts=False) for a in np.arange(5) * 1.2566]; coupole(b, (0, y + 4.93, 0), .56, COUPOLE, 14, 4, .85); b.piece("tube", [(0, y + 5.35, 0), (0, y + 5.75, 0)], .03, BLEU[1], n=4)
    [b.piece("tube", [(.95 * np.cos(a), y + 4.02, .95 * np.sin(a)), (.95 * np.cos(a), y + 4.62, .95 * np.sin(a))], .018, BLEU[1], n=3) for a in np.arange(9) * .698]; T = np.linspace(0, 2 * np.pi, 13); b.piece("tube", [(.95 * np.cos(a), y + 4.62, .95 * np.sin(a)) for a in T], .02, BLEU[1], n=3); b.dessin((-.36, y + .46, .97), S, un(np.array([0, 1, -.07])), forme(0, 0, .72, 1.65, .36), "porte", BLEU); return b


# ---- les maisons du port ----
def balustrade(b, x0, x1, o0, o1, z, ton, cotes=1):
    """une rambarde de bois peint : devant, et sur les côtés"""
    b.carreler((x0, z, o1), S, Y, (x1 - x0, .90), "balustre", ton, grille=True); b.piece("poutre", (x0, z + .93, o1), (x1, z + .93, o1), .075, .07, ton[1])
    if cotes:
        for x in (x0, x1): b.carreler((x, z, o0) if x == x0 else (x, z, o1), O if x == x0 else -O, Y, (o1 - o0, .90), "balustre", ton, grille=True); b.piece("poutre", (x, z + .93, o0), (x, z + .93, o1), .075, .07, ton[1])
    [b.piece("poutre", (x, z, o1), (x, z + 1.0, o1), .09, .09, ton[1]) for x in np.linspace(x0, x1, max(2, int((x1 - x0) / 1.9) + 1))]


def p_remise(v, b, g, t=BLEU, k=0):
    """une remise à bateau : la grande porte de couleur au ras du quai ; au-dessus, la petite maison blanche et son balcon de la même couleur"""
    w = b.w; y = b.y0 + .03; h = 2.95; b.ton = BLANC; c = tirage(g, (BLANC, 7), (CREME, 1)); l = min(2.9, w - 1.3); x = .45 if k % 2 else w - l - .45; b.ton = c
    T = [porte(b, x, y, t, l, 2.42, sorte="garage", prof=.28)]; z0 = x + l + .30 if k % 2 else .22
    if w - l > 1.75: T.append(fenetre(b, z0, y + 1.0, t, w - l - 1.2, .95, rebord=t[1]))
    cube(b, w, 7.2, y, b.bas, y + h, c, T, simple=True); b.fin = 1; F = forme(x, y, l, 2.42); G = forme(x, y, l, 2.42, 0, 8, .16); G[:2, 1] = y; b.plan((0, 0, .03), S, Y, bande(F, G), t[1]); b.fin = 0
    b.recule = 1.35; a = next((a for a in v.lots if getattr(a, "recule", 0) and a.cote * b.cote > 0 and abs(a.u1 - b.u0) < .02), None); w1 = w + (float((a.o - v.O(a) * 1.35 - (b.o + b.e * w - v.O(b) * 1.35)) @ b.e) if a else 0.)   # le quai tourne un peu : en retrait, l'étage va jusqu'à celui du voisin, sans fente ni marche
    z = y + h; q = v.autre(b, 0, -1.35); q.rue_y = None; q.ton = c; H = g.uniform(2.75, 3.15); n = 2 if w > 4.4 else 1; U = [porte(q, w * .30 - .45, z + .02, t, .95, 2.1)] + [fenetre(q, w * .72 - .42, z + .85, t, .85, 1.1, volets=t if w > 4.6 else None, rebord=t[1])][:n]
    if g.random() < .26 and w > 4.4: voute(q, w1, 5.6, z - .1, z + H - .75, 1.25, c, U)
    else: cube(q, w1, 5.6, z, z - .1, z + H, c, U)
    balustrade(b, .08, w - .08, -1.35, -.09, z, t, cotes=0)
    if g.random() < .6: b.fin = 1; r = .16; p = pot(b, (.35 if k % 2 else w - .35, z, -.55), r, .30, tirage(g, (TERRE, 3), (BLANC, 1))); v.plantes.append((tirage(g, ("geranium", 4), ("basilic", 2)), *p, .6, None)); b.fin = 0


def p_maison(v, b, g):
    """une maison du port : un étage, son escalier dehors, le long de la façade, un petit palier, un balcon"""
    w = b.w; y = b.y0 + .05; c, t = tirage(g, (BLANC, 6), (CREME, 1.5), (OCRE, 1.5), (ROSE, 1)), peinture(g); b.ton = c; k = BLANC if c is not BLANC else None; h = 6.1; n = 15; m = .30; L = n * m; z = y + n * .195
    T = [porte(b, w - 1.7, y + .05, t, 1.05, 2.25, .5, seuil=1, cadre=k), fenetre(b, w - 3.6, y + .95, t, .95, 1.25, cadre=k, volets=t if w > 8.4 else None), porte(b, L + .35, z + .02, t, .95, 2.15, cadre=k), fenetre(b, w - 1.65, y + 3.75, t, .9, 1.2, cadre=k), fenetre(b, .9, y + 3.75, t, .9, 1.2, cadre=k)]; cube(b, w, 6.6, y, b.bas, y + h, c, T); P = L + 1.7
    b.ruban([q for i in range(n) for q in ((i * m, y + i * .195, .02), (i * m, y + (i + 1) * .195, .02))] + [(L, z, .02), (P, z, .02)], O * 1.05, PERLE, -1); F = np.array([(0, b.bas), (P, b.bas), (P, z), (L, z)] + [q for i in range(n - 1, -1, -1) for q in ((i * m, y + (i + 1) * .195), (i * m, y + i * .195))]); A = forme(L * .55, y, 1.55, 1.75, .7); t0 = A.copy(); t0[:2, 1] -= .15; b.plan((0, 0, 1.07), S, Y, F, c, [t0[::-1]]); b.ruban(np.c_[np.r_[A[1:], A[:1]], np.full(len(A), 1.07)], -O * 1.05, c); b.plan((P, b.bas, 1.07), -O, Y, (1.07, z - b.bas), c)
    for (x, _), cote in zip(A[:2], (1, -1)): q = b.poser(np.array([(x, y - .07, 1.07), (x, y - .07, .02), (x, y, .02), (x, y, 1.07)]))[::cote]; [b._tri(q[i], np.tile(b.tourner(S * cote), (3, 1)), c) for i in ([0, 1, 2], [0, 2, 3])]   # l'arche sous l'escalier s'ouvre jusque dans le quai : un bandeau de mur restait en travers du passage (26/12)
    q = np.array([(0, y + .75, 1.0), (L, z + .75, 1.0), (P, z + .75, 1.0)]); b.piece("poutre", q[0], q[1], .06, .06, t[1]); b.piece("poutre", q[1], q[2], .06, .06, t[1]); [b.piece("poutre", (x, yy, 1.0), (x, yy + .78, 1.0), .05, .05, t[1], bouts=False) for x, yy in [(i * m + .1, y + i * .195 + .19) for i in range(0, n, 3)] + [(L + .5, z), (P - .04, z)]]
    b.fin = 1; x = w - 2.55; p = pot(b, (x, y, .32), .22, .4); v.plantes.append(("geranium", *p, .75, None)); [v.plantes.append((tirage(g, ("basilic", 1), ("geranium", 2)), *pot(b, (i * m + .15, y + (i + 1) * .195, .85), .12, .22, tirage(g, (TERRE, 2), (BLANC, 1))), .42, None)) for i in range(2, n, 4)]; b.fin = 0


def attablee(b, x, o, y, ton, sens=0, nappe=True):
    """une table et deux chaises"""
    b.fin = 1; table(b, x, o, y, ton, nappe)
    for c in (-1, 1): chaise(b, x + c * .72 * (1 - sens), o + c * .72 * sens, y, (c * np.pi / 2) if not sens else (0 if c < 0 else np.pi) + 0., ton)
    b.fin = 0


def p_taverne(v, b, g, t=BLEU, nom="taverne", c=BLANC):
    """une taverne : trois grandes baies cintrées, le nom peint, une tonnelle de cannes sur des piliers blancs, des tables bleues dessous ; une terrasse sur le toit"""
    w = b.w; y = b.y0 + .05; b.ton = c; n = 3 if w > 8.6 else 2; X = (np.arange(n) + .5) * w / n; T = [porte(b, x - .8, y, verre(t), 1.6, 2.55, .55, "vitree", prof=.3) for x in X]; cube(b, w, 6.4, y, b.bas, y + 4.15, c, T, acr=.8); b.dessin((w / 2 - 1.5, y + 3.18, .04), S, Y, (3., .62), nom, [t[1], t[1], c])
    e = 3.15; tonnelle(b, .25, w - .25, 0., e, y, 2.52, toile=g.random() < .4); [attablee(b, x, o, y, t[1]) for x in np.arange(1.35, w - 1, 2.55) for o in (1.45,)]
    b.fin = 1; [v.plantes.append((tirage(g, ("geranium", 3), ("basilic", 2), ("agave", 1)), *pot(b, (x, y, e - .42), .24, .44, tirage(g, (t[1], 1), (TERRE, 2), (BLANC, 1))), .85, None)) for x in (.62, w - .62)]; b.fin = 0
    if g.random() < .6: L = b.poser(np.array([(.2 + i * .75, y + 2.9 + .12 * np.sin(i * 2.), e + .05 - .10 * (i % 2)) for i in range(int(w * .42 / .75))], float)); v.plantes.append(("grimper", L, None, 1.05)); b.fin = 1; b.piece("tube", [(.30, y, e + .12), (.26, y + 1.4, e + .16), (.30, y + 2.7, e + .05)], [.05, .04, .03], (.45, .37, .30), n=5); b.fin = 0


# ---- les barques ----
def bateau(v, x, z, cap, l=5.2, bande=BLEU, carene=ROUGE, bois=V(.70, .52, .34), cabine=False, mat=False, dedans=V(.80, .88, .90), filets=False, sec=None):
    """une barque de l'île, pointue aux deux bouts, la proue relevée ; coupée à la ligne d'eau, ou tirée à terre (sec : la hauteur du sol). cap : l'angle de sa quille, la proue devant"""
    b = v.poser((x, z), (np.cos(cap), np.sin(cap))); b.rue_y = None; b.flot = (x, z, cap); W = l * (.36 if l < 7 else .33); F_ = .50 + l * .042; n = 15; t = np.sin(np.linspace(-1, 1, n) * np.pi / 2) * .6 + np.linspace(-1, 1, n) * .4
    B = .5 * W * np.maximum(1 - np.abs(t) ** 2.5, 0) ** .72; H = F_ * (1 + .70 * np.maximum(t, 0) ** 2.3 + .38 * np.maximum(-t, 0) ** 2.3); X = lambda f: t * l / 2 * (.90 + .10 * f); large = lambda f: B * (.70 + .30 * f ** .7) * (1 - .18 * (1 - f) * np.abs(t) ** 2)
    rangs = [(-.10 / F_, None), (.20, carene[1]), (.70, BLANC), (.80, bande[1]), (1., BLANC * .99)]; G = [np.stack([np.stack([X(max(f, 0)), H * f if f > 0 else np.full(n, -.10), c * large(max(f, 0))], 1) for f, _ in rangs], 0) for c in (1, -1)]
    def nappe(A, C, tours=1):   # une grille (m, n, 3), une couleur par rang, des normales rondes
        d = np.gradient(A, axis=1), np.gradient(A, axis=0); N = np.cross(d[0], d[1]); N[:, 0], N[:, -1] = (np.where(np.linalg.norm(N[:, i], axis=1)[:, None] < 1e-4, N[:, j], N[:, i]) for i, j in ((0, 1), (-1, -2))); N = un(N) * tours   # au bout pointu, la normale d'à côté
        for i in range(len(A) - 1):
            for j in range(A.shape[1] - 1):
                Q = (A[i, j], A[i, j + 1], A[i + 1, j + 1], A[i + 1, j]); M = (N[i, j], N[i, j + 1], N[i + 1, j + 1], N[i + 1, j])
                for q in ((0, 1, 2), (0, 2, 3)):
                    P = np.array([Q[k] for k in q])
                    if np.linalg.norm(np.cross(P[1] - P[0], P[2] - P[0])) > 1e-5: b._tri(P if np.cross(P[1] - P[0], P[2] - P[0]) @ sum(M[k] for k in q) > 0 else P[::-1], np.array([M[k] for k in q])[::1 if np.cross(P[1] - P[0], P[2] - P[0]) @ sum(M[k] for k in q) > 0 else -1], C[i])
    dehors = lambda A, c: c * np.sign(np.cross(np.gradient(A, axis=1)[1, n // 2], np.gradient(A, axis=0)[1, n // 2])[2])   # la coque se voit du dehors, de ses deux côtés
    for c, A in zip((1, -1), G): nappe(A, [r[1] for r in rangs[1:]], dehors(A, c))
    e = .085; w = large(1.); wi = np.maximum(w - e, 0); xi = X(1.) * .985; fond = .20; wf = np.maximum(B * .62 - .02, 0)
    for c in (1, -1):
        A = np.stack([np.stack([X(1.), H, c * w], 1), np.stack([xi, H + .02, c * wi], 1)]); nappe(A, [bois], 1 if np.cross(A[0, n // 2 + 1] - A[0, n // 2], A[1, n // 2] - A[0, n // 2])[1] > 0 else -1)   # le plat-bord
        A = np.stack([np.stack([xi, H, c * wi], 1), np.stack([X(0.), np.full(n, fond), c * wf], 1)]); s = np.cross(A[0, n // 2 + 1] - A[0, n // 2], A[1, n // 2] - A[0, n // 2])[2]; nappe(A, [dedans], 1 if s * c < 0 else -1)
    A = np.stack([np.stack([X(0.), np.full(n, fond), wf], 1), np.stack([X(0.), np.full(n, fond), -wf], 1)]); nappe(A, [bois * .82], 1 if np.cross(A[0, n // 2 + 1] - A[0, n // 2], A[1, n // 2] - A[0, n // 2])[1] > 0 else -1)
    a = lambda q, v_: np.interp(q, t, v_)
    for q0, q1 in ((.58, 1.), (-1., -.70)):   # les deux petits ponts
        q = np.linspace(q0, q1, 6); A = np.stack([np.stack([a(q, xi), a(q, H) - .05, a(q, wi)], 1), np.stack([a(q, xi), a(q, H) - .05, -a(q, wi)], 1)]); nappe(A, [bande[1] if q0 > 0 else bois], 1 if np.cross(A[0, 1] - A[0, 0], A[1, 0] - A[0, 0])[1] > 0 else -1)
    b.piece("poutre", (l / 2 * .93, .02, 0), (l / 2 + .05, H[-1] + .30, 0), .11, .10, BLANC); b.piece("poutre", (l / 2 + .045, H[-1] + .30, 0), (l / 2 + .06, H[-1] + .40, 0), .12, .11, bande[1]); b.piece("poutre", (-l / 2 * .93, .02, 0), (-l / 2 - .03, H[0] + .12, 0), .10, .09, BLANC)
    for q in ((.26, -.14, -.50) if not cabine else (.34,)): b.piece("boite", (a(q, xi) - .13, a(q, H) - .20, -a(q, wi)), (a(q, xi) + .13, a(q, H) - .15, a(q, wi)), bois)
    if not cabine and l < 6.5: [b.piece("tube", [(-l * .27, F_ * 1.02, c * W * .12), (l * .24, F_ * 1.06, c * W * .20)], .028, bois * 1.08, n=5) for c in (1, -1)]; b.piece("profil", [(-.05, -.07), (.30, -.07), (.30, .07), (-.05, .07)], (l * .24, F_ * 1.06, W * .20), S, O, -Y * .02, bande[1])
    if cabine:
        x0, x1, k, h = -l * .24, l * .06, W * .27, 1.55 + H.min(); b.piece("boite", (x0, fond, -k), (x1, h, k), BLANC, sans="b"); b.piece("boite", (x0 - .14, h, -k - .12), (x1 + .20, h + .07, k + .12), BLANC); b.piece("boite", (x0 - .15, h - .035, -k - .13), (x1 + .21, h + .02, k + .13), bande[1])
        for c in (1, -1): [b.piece("boite", (x_, h - .62, c * k), (x_ + .46, h - .20, c * (k + .012)), VITRE * 1.3) for x_ in np.linspace(x0 + .12, x1 - .60, 3)]
        b.piece("boite", (x1, h - .62, -k + .10), (x1 + .012, h - .20, k - .10), VITRE * 1.3)
    if mat: q = l * .16 if cabine else l * .10; h = 3.5 + l * .1; b.piece("tube", [(q, fond, 0), (q, h, 0)], [.055, .035], bois, n=6); b.piece("tube", [(q, 1.35 + F_, 0), (-l * .30, 1.75 + F_ + .35, 0)], .035, bois, n=5); b.piece("tube", [(q - .05, 1.47 + F_, 0), (-l * .14, 1.75 + F_ + .02, 0), (-l * .29, 1.92 + F_ + .33, 0)], [.10, .13, .07], CREME, n=6); [b.piece("tube", [(q, h - .1, 0), p], .012, V(.55, .52, .47), n=3) for p in ((l / 2, H[-1] + .2, 0), (-l / 2, H[0] + .1, 0))]
    if filets: q = -l * (.36 if l > 7 else .27); [b.piece("tube", [(q + i * .16 - .2, fond + .05, j * .14), (q + i * .16 - .15, H.min() + .10 - .06 * abs(i), j * .16)], [.24, .13], V(.88, .66, .24) * (1 - .06 * ((i + j) % 2)), n=6) for i in (-1, 0, 1) for j in (-1, 0, 1)]
    [b.piece("tube", [(x_, H.min() * .30, c * (a(x_ / (l / 2), large(.8)) + .06)), (x_, H.min() * .92, c * (a(x_ / (l / 2), large(1.)) + .05))], .085, BLANC if i % 2 else bande[1], n=6) for i, x_ in enumerate((-l * .18, l * .10)) for c in (1, -1)]
    if sec is not None:   # la coque entière, sa quille posée sur deux tins, et un étai de chaque côté
        for c in (1, -1): A = np.stack([np.stack([t * l / 2 * .90 * f, np.full(n, y_), c * B * w_ * (1 - .18 * t * t)], 1) for y_, w_, f in ((-.10, .70, 1.), (-.22, .61, .985), (-.33, .43, .955), (-.42, .20, .925), (-.46, .05, .90))], 0); nappe(A, [carene[1], carene[1] * .97, carene[1] * .93, carene[1] * .90], dehors(A, c))
        b.piece("poutre", (-l * .405, -.49, 0), (l * .405, -.49, 0), .09, .13, carene[0]); [b.piece("poutre", (s * l * .405, -.50, 0), (s * l / 2 * .935, .04, 0), .10, .10, BLANC) for s in (1, -1)]; BRUT = V(.50, .39, .28)
        for s in (1, -1): b.piece("boite", (s * l * .23 - .10, -.74, -.46), (s * l * .23 + .10, -.55, .46), BRUT); [b.piece("poutre", (s * l * .13, -.74, c * (W * .5 + .42)), (s * l * .13, .30, c * a(s * .26, large(.3))), .08, .08, BRUT * 1.12) for c in (1, -1)]
        b.flot, haut = None, Y * (sec + .74); b.pleins[:] = [(P + haut, *q) for P, *q in b.pleins]
    return b


def corde(v, p, q, mou=.35):
    """une amarre, un peu détendue"""
    b = v.poser(np.array(p)[[0, 2]], (1, 0)); b.rue_y = None; b.fin = 1; t = np.linspace(0, 1, 7)[:, None]; P = np.array(p) + (np.array(q) - np.array(p)) * t - Y * mou * 4 * t * (1 - t); P[:, 1] = np.maximum(P[:, 1], .03); b.piece("tube", P - [P[0, 0], 0, P[0, 2]] * np.array([1, 0, 1]), .022, V(.86, .80, .66), n=4)


def flotte(v):
    """les barques : le long du quai, en épi au fond du port, et trois à l'ancre"""
    def amarree(u, l, tour=0., **k):   # le long du quai, à un mètre et demi
        d = bord(v, u); p, n = v.axe(float(u)); c = p - n * (d + l * .18 + 1.0); e = np.array([n[1], -n[0]]); cap = np.arctan2(e[1], e[0]) + tour; b = bateau(v, *c, cap, l, **k)
        for s, w in ((1, 1.), (-1, .55)): q = b.poser(np.array([s * l * .47, .55 + l * .05, 0.])); r = min((v.point(a, -(bord(v, a) - .62)) for a in (6, 19, 33, 47, 61, 78, 96, 112, 128, 146, 164)), key=lambda z: np.hypot(z[0] - q[0], z[1] - q[2])); np.hypot(r[0] - q[0], r[1] - q[2]) < 9 and corde(v, q, (r[0], 2.22, r[1]), .25 * w)
    def epi(u, l, **k):   # la poupe au quai
        d = bord(v, u); p, n = v.axe(float(u)); c = p - n * (d + l * .5 + 1.3); b = bateau(v, *c, np.arctan2(-n[1], -n[0]) + .05 * np.sin(u), l, **k); q = b.poser(np.array([-l * .47, .85, 0.])); r = min((v.point(a, -(bord(v, a) - .62)) for a in (96, 112, 128, 146, 164)), key=lambda z: np.hypot(z[0] - q[0], z[1] - q[2])); np.hypot(r[0] - q[0], r[1] - q[2]) < 9 and corde(v, q, (r[0], 2.22, r[1]), .2)
    amarree(12, 5.4, bande=BLEU); amarree(27, 8.6, bande=TURQ, cabine=True, mat=True, filets=True); amarree(41, 4.9, np.pi, bande=ROUGE, carene=BLEU); amarree(55, 5.6, .06, bande=VERT)
    epi(103, 5.2, bande=JAUNE, carene=BLEU); epi(109.5, 5.8, bande=BLEU); epi(121, 5., bande=ROUGE, carene=TURQ); epi(134, 9.2, bande=BLEU, cabine=True, mat=True, filets=True); epi(141, 5.4, bande=TURQ); epi(154, 5.1, bande=VERT)
    for x, z, a, l, k in ((-424, 196, 2.5, 5.2, dict(bande=TURQ)), (-446, 226, 2.3, 7.8, dict(bande=BLEU, cabine=True, mat=True)), (-468, 178, 2.7, 5., dict(bande=JAUNE, carene=ROUGE)), (-520, 206, 2.2, 5.3, dict(bande=ROUGE, carene=BLEU))): bateau(v, x, z, a, l, **k)


# ---- le grand escalier ----
def volee(v, P, large=1.7, cotes=(1, 1), haut=.46, pierre=0, ton=(V(.56, .54, .55), V(.80, .775, .735), V(.95, .945, .93))):
    """des marches le long de P (n, 3), un muret blanc de chaque côté ; pierre : de ce côté-là (1, -1), un mur rouge descend jusqu'au sol"""
    P = np.array(P, float); w = un(np.gradient(P[:, [0, 2]], axis=0)); N = np.c_[-w[:, 1], w[:, 0]]; u = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; pente = abs(P[-1, 1] - P[0, 1]) / u[-1]; pas = np.clip(.165 / max(pente, .05), .32, .95) * 8; n = max(1, int(round(u[-1] / pas))); s = np.linspace(0, u[-1], n + 1); f = lambda A: np.stack([np.interp(s, u, A[:, i]) for i in range(A.shape[1])], 1); Q, M = f(P), un(f(N)); g, d = Q.copy(), Q.copy(); g[:, [0, 2]] -= M * large / 2; d[:, [0, 2]] += M * large / 2; sens = 1 if P[-1, 1] > P[0, 1] else -1; b = v.poser((0, 0), (1, 0), P[len(P) // 2, [0, 2]]); b.muret = True
    for i in range(n):
        q = np.array([g[i], d[i], d[i + 1], g[i + 1]]) if sens > 0 else np.array([d[i + 1], g[i + 1], g[i], d[i]]); m = un(np.cross(q[1] - q[0], q[3] - q[0])); m = m if m[1] > 0 else -m; U = motifs.place("marches", np.array([(0, 0), (1, 0), (1, 1), (0, 1.)]))
        for t in ((0, 1, 2), (0, 2, 3)): b.fins.setdefault("dessins", {})[len(b.dessins)] = 0; b.dessins.append((q[list(t)], np.array([m] * 3), U[list(t)], np.repeat(np.array(ton)[None], 3, 0)))
    for c, oui in zip((-1, 1), cotes):
        if not oui: continue
        A = P.copy(); A[:, [0, 2]] += N * c * (large / 2 + .13)
        if pierre == c: muret(v, A, haut=haut, large=.27, bas=A[:, 1] - .30, rond=.06, troncon=60); K = A.copy(); K[:, 1] -= .16; muret(v, K, haut=0., large=.36, pierre=True, tons=ROUGES, pied=.6, bouts=(0, 0), troncon=60)
        else: muret(v, A, haut=haut, large=.27, pied=.5, rond=.06, troncon=60)


def palier(v, c, y, l=2.6, ton=PERLE, sens=(1, 0)):
    """le repos entre deux volées : une dalle, posée sur le sol"""
    e = un(np.array(sens, float)); b = v.poser(np.array(c) - e * l / 2 - np.array([-e[1], e[0]]) * 0, e, c); b.muret = True; bas = v.dessous(b, 0, l, -l / 2, l / 2)[0] - .5; b.bloc((0, bas, -l / 2), (l, y, l / 2), ton, "b")


def grand_escalier(v):
    """une longue volée en travers de la falaise rouge, puis des lacets blancs jusqu'à la place des moulins ; rend les points de la montée (pour que rien n'y pousse)"""
    sol = v.sol; F0, F1 = (126.5, 4.15), (171., 24.4); m = 46; u, y = np.linspace(F0[0], F1[0], m), np.linspace(F0[1], F1[1], m); D = np.arange(9., 30., .1); d = np.empty(m)
    for i in range(m): h = sol(v.point(np.full(len(D), u[i]), D)); d[i] = D[np.argmax(h >= y[i] - .08)] if (h >= y[i] - .08).any() else D[-1]
    d = ndimage.gaussian_filter1d(d, 2.5) - 1.0; P = np.c_[v.point(u, d)[:, 0], y, v.point(u, d)[:, 1]]; volee(v, P, large=1.5, pierre=-1, cotes=(1, 0))
    p, n = v.axe(F0[0]); e = np.array([n[1], -n[0]])
    for u0, q0, q1, L in ((119.3, 10.4, 10.9, (("figuier", 121.2, 13.2, .75), ("agave", 123.4, 11.9, .9), ("geranium", 122.3, 11.5, .8), ("caprier", 124.3, 12.6, 1.))), (133.3, 9.35, 9.9, (("bougainvillier", 130.9, 11., 2.3), ("agave", 129.2, 10.7, .85), ("geranium", 131.9, 10.1, .85), ("agave", 132.6, 10.5, .6)))):   # au pied de la falaise, de chaque côté des marches : un muret tient la terre, un petit jardin derrière
        a = v.point(u0, q0); A = a + (p + n * q1 + e * 1.14 * np.sign((a - p) @ e) - a) * np.linspace(0, 1, 7)[:, None]; muret(v, np.c_[A[:, 0], np.full(7, 1.9), A[:, 1]], haut=.46, large=.34, pied=.5)
        for sorte, u_, e_, k_ in L: x, z = v.point(u_, e_); v.plantes.append((sorte, x, float(sol([x, z])[0]), z, k_, None))
    # le départ : de vraies marches, entre les maisons du quai
    a = p + n * 8.6; b = v.poser(a - e * 1.0, e, a); b.rue_y = None; k = 13; escalier(b, (2.0, 1.9, 0.), O, 2.0, k, marche=(F0[1] - 1.9) / k, giron=.30, joue=True); q = p + n * (8.6 + k * .30 + .85); palier(v, q, F0[1], 2.6, sens=e); R_ = [P[:, [0, 2]]]
    for c in (-1.18, 1.18): A = np.array([a + e * c + n * x for x in (0, k * .30)]); muret(v, np.c_[A[:, 0], [1.9 + .1, F0[1]], A[:, 1]], haut=.55, large=.34, pied=.6, rond=.08)
    # les lacets, sur la pente
    L = [(P[-1, 0], P[-1, 2]), (-448., 101.), (-386., 92.), (-403., 50.), (-350., 54.), (-354., 18.), (-311., 13.5)]; L[1] = tuple(np.array(L[0]) + [2.5, -5.]); T = tirer(L, .5); i0 = [int(np.hypot(*(T - np.array(q)).T).argmin()) for q in L]
    for a, c in zip(i0[1:-1], i0[2:]):
        q = T[a:c + 1]; w = un(np.gradient(q, axis=0)); N = np.c_[-w[:, 1], w[:, 0]]; h = np.max([sol(q + N * z) for z in (-.95, 0, .95)], 0) + .07; h = np.maximum(ndimage.gaussian_filter1d(ndimage.maximum_filter1d(h, 9), 7), h); h = np.maximum.accumulate(h)
        if c == i0[-1]: h = h + (74.95 - h[-1]) * np.linspace(0, 1, len(h)) ** 2
        volee(v, np.c_[q[4:-4, 0], h[4:-4], q[4:-4, 1]] if c != i0[-1] else np.c_[q[4:, 0], h[4:], q[4:, 1]]); palier(v, q[0], h[4], 3.0, sens=w[0]); R_.append(q)
    palier(v, (np.array(L[0]) + L[1]) / 2, 24.42, 5.4, sens=un(np.array(L[1]) - L[0])); return np.concatenate(R_)


COULEURS = (TURQ, ROUILLE, BLEU, SAFRAN, VERT, ROUGE, BLEU, TURQ, SAFRAN, VERT, ROUILLE, BLEU)
def batir(v):
    """tout le port"""
    g = np.random.default_rng(19); quai(v); feu(v); flotte(v); lot = lambda a, b, r=4.6: v.lot(a, b, 1, r, 7.)
    from grece_lieux import petite_chapelle, place_ronde
    # à droite du quai : les tavernes et les maisons, le dos dans la falaise
    p_maison(v, lot(1.5, 10.7), g); p_taverne(v, lot(10.7, 21.7), g, BLEU); g_voute(v, lot(21.7, 27.5), g); p_maison(v, lot(27.5, 36.9), g); p_taverne(v, lot(36.9, 48.6), g, TURQ, "taverne", CREME); u = 48.6   # mur contre mur : une fente de dix centimètres se voit comme une ligne en pointillés
    for i in range(4): p_remise(v, lot(u, u + 5.), g, COULEURS[i], i); u += 5.
    p_maison(v, lot(68.6, 78.3), g); p_taverne(v, lot(78.3, 90.2), g, BLEU, "cafe"); g_voute(v, lot(90.2, 96.5), g); p_maison(v, lot(96.5, 106.1), g); p_remise(v, lot(106.1, 111.7), g, ROUGE, 1); g_cube(v, lot(111.7, 119.4), g); u = 133.2
    for i in range(9): w = g.uniform(4.5, 5.6); n = len(v.L); p_remise(v, lot(u, u + w), g, COULEURS[(i + 4) % 12], i); u += w; [setattr(b, "reflet", True) for b in v.L[n:]]
    # au bout du quai, derrière le départ
    p_maison(v, parcelle(v, (-363.3, 262.2), (-372.4, 262.2)), g); muret(v, [(x, 1.9, 262.4) for x in np.linspace(-372.6, -379.7, 15)], haut=.62)
    # au bord de l'eau : des tamaris, des tables à l'ombre
    b = v.point(191.5, 6.0); bateau(v, *b, np.arctan2(.33, .944), 5.6, bande=TURQ, carene=ROUGE, filets=True, sec=float(v.sol(b)[0]))   # au bout du quai, une barque tirée au sec, au pied du talus
    for u in (16, 36, 66, 88, 116, 147, 187): x, z = v.point(u, -6.1 if u < 80 else -5.4 if u < 180 else -6.6); b = v.poser((x, z), (1, 0)); b.rue_y = None; place_ronde(b, (0, 1.7, 0), .95, .52); v.plantes.append(("tamaris", x, 2.2, z, .92 + .1 * np.sin(u), None, True))   # leur tronc est blanchi à la chaux (grece_plantes.py) : un manchon blanc posé autour se laissait traverser (26/12)
    for u0, n, t in ((21.5, 3, BLEU), (70.5, 4, TURQ), (92.5, 3, BLEU)):
        for i in range(n): u = u0 + i * 3.1; p, k = v.axe(float(u)); b = v.poser(p - k * (6.0 if u < 80 else 5.6), (-k[1], k[0])); b.rue_y = None; parasol(b, 0, 0, 1.9, 1.35, ton=CREME if t is TURQ else BLANC); attablee(b, .62, .1, 1.9, t[1])
    # l'îlot et sa chapelle, face au port
    y = float(v.sol([-541., 241.])[0]); petite_chapelle(v, (-538.6, 243.), un(np.array([.18, -1.])), y + .15, 4.2, 5.4, 2.7); autour_ilot(v, y)
    return grand_escalier(v)


def autour_ilot(v, y):
    """le petit mur de la cour, devant la chapelle, et trois marches vers l'eau"""
    P = tirer([(-535.6, 243.8), (-533.4, 241.), (-534.4, 237.)], .5); muret(v, np.c_[P[:, 0], np.maximum(v.sol(P), y - 1.2), P[:, 1]], haut=.5, large=.3)
