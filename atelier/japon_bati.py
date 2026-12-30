"""Le parcours japonais, ce qui est bâti : les outils (Bati : des faces, leur dessin pris dans ouvrages.webp, leur lumière) et les ouvrages : maisons, murs de pierre, glissières, portail, lanternes, poteaux et fils…
Repère de l'atelier (japon_pays.py) : x, y, h. Un ouvrage se construit dans son propre repère : a vers l'avant, b vers la gauche, c vers le haut."""
import numpy as np
import japon_pays as J, japon_motifs as M
from japon_pays import liss

v3 = lambda *c: np.array(c, float)
OMBRE = v3(.46, .56, .74)   # ce que devient une couleur à l'ombre
teinte = lambda r, v, b: v3(r, v, b) / 235.   # une couleur unie, posée sur la bande « blanc »


class Bati:
    def __init__(s): s.P, s.U, s.N, s.C, s.O, s.E = [], [], [], [], [], []; s.fils = []; s.propre = False; s.rep()   # propre : la couleur donnée est déjà la bonne, le soleil n'y entre pas (dans un tunnel)
    def rep(s, x=0., y=0., h=0., cap=0.): s.o = v3(x, y, h); c, k = np.cos(cap), np.sin(cap); s.m = np.array([[c, k, 0], [-k, c, 0], [0, 0, 1]]); return s
    def monde(s, p): return np.asarray(p, float) @ s.m + s.o
    def tris(s, P, U, C, N=None, ombre=True):
        """P (n, 3, 3) dans le repère de l'ouvrage, U (n, 3, 2), C une couleur ou (n, 3, 3) ; ombre : ces faces portent une ombre au sol"""
        P = np.asarray(P, float).reshape(-1, 3, 3); n = np.cross(P[:, 1] - P[:, 0], P[:, 2] - P[:, 0]); l = np.linalg.norm(n, axis=1); k = l > 1e-9; P, n, l = P[k], n[k], l[k]
        if not len(P): return
        U = np.asarray(U, float).reshape(-1, 3, 2)[k]; N = np.repeat((n / l[:, None])[:, None], 3, 1) if N is None else np.asarray(N, float).reshape(-1, 3, 3)[k]; C = np.broadcast_to(np.asarray(C, float), (len(k), 3, 3))[k] if np.ndim(C) < 3 else np.asarray(C, float).reshape(-1, 3, 3)[k]
        s.P.append(s.monde(P)); s.U.append(U); s.N.append(N @ s.m); s.C.append(C); s.O.append(np.full(len(P), bool(ombre and not s.propre))); s.E.append(np.full(len(P), s.propre))
    def quad(s, a, b, c, d, bande="blanc", u=(0, 1), v=(0, 1), t=(1, 1, 1), ombre=True):
        """a, b, c, d : en bas à gauche, en bas à droite, en haut à droite, en haut à gauche, vu de dehors"""
        if bande != "blanc" and np.ndim(v[0]) == 0 and abs(v[1] - v[0]) > M.BANDES[bande][2] * 1.001:   # plus haute que son dessin, elle débordait sur les dessins d'à côté (30/12 : une haie verte et des blocs gris au pied des maisons)
            ha = M.BANDES[bande][2]
            if bande == "bois" and abs(u[1] - u[0]) <= ha: return s.quad(b, c, d, a, bande, v, (0, abs(u[1] - u[0])), t, ombre)   # un poteau : le fil du bois suit sa longueur
            if len(M.BANDES[bande]) < 4: v = tuple(q * ha / max(v) for q in v)   # un dessin qui ne se répète pas en hauteur : serré juste ce qu'il faut
            else:   # un dessin qui se répète : par rangs entiers, comptés depuis le haut, là où l'œil le regarde
                A, B_, C, D = (np.asarray(p, float) for p in (a, b, c, d)); H = v[1] - v[0]; n = int(np.ceil(H / ha - 1e-6)); f = [max(0., 1 - (n - k) * ha / H) for k in range(n + 1)]
                for f0, f1 in zip(f, f[1:]): s.quad(A + (D - A) * f0, B_ + (C - B_) * f0, B_ + (C - B_) * f1, A + (D - A) * f1, bande, u, (ha - (f1 - f0) * H, ha), t, ombre)
                return
        P = np.array((a, b, c, a, c, d), float); e, f, g = P[1] - P[0], P[2] - P[0], P[5] - P[0]; n = np.array(((e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]), (f[1] * g[2] - f[2] * g[1], f[2] * g[0] - f[0] * g[2], f[0] * g[1] - f[1] * g[0]))); l = np.sqrt((n * n).sum(1)); t = np.asarray(t, float)
        if l.min() > 1e-9 and t.ndim < 2:   # le chemin court : une face ordinaire
            h, lo, ha = M.BANDES[bande][:3]; w0, w1 = u[0] / lo, u[1] / lo; z0, z1 = ((M.Y0[bande] + M.M + (1 - q / ha) * (h - 2 * M.M)) / M.T for q in v); r = np.array((w0, z0)), np.array((w1, z0)), np.array((w1, z1)), np.array((w0, z1)); s.P.append((P @ s.m + s.o).reshape(2, 3, 3)); s.U.append(np.array((r[0], r[1], r[2], r[0], r[2], r[3])).reshape(2, 3, 2)); s.N.append(np.repeat((n / l[:, None] @ s.m)[:, None], 3, 1)); s.C.append(np.broadcast_to(t, (2, 3, 3))); s.O.append(np.full(2, bool(ombre and not s.propre))); s.E.append(np.full(2, s.propre)); return
        A, B, C, D = (np.asarray(p, float) for p in (a, b, c, d)); q = [M.uv(bande, u[i], v[j]) for i, j in ((0, 0), (1, 0), (1, 1), (0, 1))]; s.tris([[A, B, C], [A, C, D]], [[q[0], q[1], q[2]], [q[0], q[2], q[3]]], t, None, ombre)
    def grille(s, P, bande, u, v, t=(1, 1, 1), lisse=True, ombre=True, dedans=False):
        """une nappe P (m, n, 3) ; u (n) le long, v (m) en hauteur ; vue du côté où les colonnes vont vers la droite et les rangs vers le haut"""
        P = np.asarray(P, float); m, n = P.shape[:2]; U = M.uv(bande, np.broadcast_to(u, (m, n)), np.broadcast_to(np.asarray(v, float)[:, None] if np.ndim(v) == 1 else v, (m, n))); t = np.broadcast_to(np.asarray(t, float), (m, n, 3)); f = lambda Q: np.concatenate([np.stack([Q[:-1, :-1], Q[:-1, 1:], Q[1:, 1:]], 2).reshape(-1, 3, Q.shape[2]), np.stack([Q[:-1, :-1], Q[1:, 1:], Q[1:, :-1]], 2).reshape(-1, 3, Q.shape[2])])
        if lisse: e, g = np.gradient(P, axis=1), np.gradient(P, axis=0); w = np.cross(e, g); w /= np.linalg.norm(w, axis=2, keepdims=True) + 1e-12; w = f(w)
        else: w = None
        T, U_, C_ = f(P), f(U), f(t)
        if dedans: T, U_, C_ = T[:, ::-1], U_[:, ::-1], C_[:, ::-1]; w = None if w is None else -w[:, ::-1]
        s.tris(T, U_, C_, w, ombre)
    def boite(s, a0, a1, b0, b1, c0, c1, bande="blanc", t=(1, 1, 1), faces="gdaeht", u0=0., ombre=True):
        """un pavé ; faces : g(auche, +b) d(roite) a(vant) e(arrière) h(aut) t(en dessous)"""
        p = lambda a, b, c: (a, b, c); L, W, H = a1 - a0, b1 - b0, c1 - c0; r = lambda l: (u0, u0 + l)
        if "g" in faces: s.quad(p(a1, b1, c0), p(a0, b1, c0), p(a0, b1, c1), p(a1, b1, c1), bande, r(L), (0, H), t, ombre)
        if "d" in faces: s.quad(p(a0, b0, c0), p(a1, b0, c0), p(a1, b0, c1), p(a0, b0, c1), bande, r(L), (0, H), t, ombre)
        if "a" in faces: s.quad(p(a1, b0, c0), p(a1, b1, c0), p(a1, b1, c1), p(a1, b0, c1), bande, r(W), (0, H), t, ombre)
        if "e" in faces: s.quad(p(a0, b1, c0), p(a0, b0, c0), p(a0, b0, c1), p(a0, b1, c1), bande, r(W), (0, H), t, ombre)
        if "h" in faces: s.quad(p(a0, b0, c1), p(a1, b0, c1), p(a1, b1, c1), p(a0, b1, c1), bande, r(L), (0, W), t, ombre)
        if "t" in faces: s.quad(p(a0, b1, c0), p(a1, b1, c0), p(a1, b0, c0), p(a0, b0, c0), bande, r(L), (0, W), t, ombre)
    def tube(s, P, r, k=8, bande="blanc", t=(1, 1, 1), bouts=True, ombre=True, sens=(0, 0, 1)):
        """un tube le long des points P, de rayon r (un nombre, ou un par point)"""
        P = np.asarray(P, float); r = np.broadcast_to(np.asarray(r, float), (len(P),)); d = np.gradient(P, axis=0); d /= np.linalg.norm(d, axis=1, keepdims=True); w = np.asarray(sens, float); w = v3(1, 0, 0) if np.abs(d @ w).max() > .95 else w; x = np.cross(w, d); x /= np.linalg.norm(x, axis=1, keepdims=True); y = np.cross(d, x); a = np.linspace(0, 2 * np.pi, k + 1); l = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]
        n = np.cos(a)[None, :, None] * x[:, None] + np.sin(a)[None, :, None] * y[:, None]; Q = P[:, None] + n * r[:, None, None]; f = lambda Z: np.concatenate([np.stack([Z[:-1, :-1], Z[:-1, 1:], Z[1:, 1:]], 2).reshape(-1, 3, Z.shape[2]), np.stack([Z[:-1, :-1], Z[1:, 1:], Z[1:, :-1]], 2).reshape(-1, 3, Z.shape[2])])
        U = M.uv(bande, np.broadcast_to(l[:, None], (len(P), k + 1)), np.broadcast_to(a / 6.283 * min(M.BANDES[bande][2], 1.), (len(P), k + 1))) if bande != "blanc" else M.uv("blanc", np.zeros((len(P), k + 1)), .5); C = np.broadcast_to(np.asarray(t, float), (len(P), k + 1, 3)) if np.ndim(t) < 2 else np.broadcast_to(np.asarray(t, float)[:, None], (len(P), k + 1, 3)); s.tris(f(Q), f(U), f(C), f(n), ombre)
        if bouts:
            for i, z in ((0, -1), (-1, 1)): s.tris(np.stack([np.repeat(P[i][None], k, 0), *((Q[i, :-1], Q[i, 1:]) if z > 0 else (Q[i, 1:], Q[i, :-1]))], 1), np.broadcast_to(M.uv(bande, 0, .1), (k, 3, 2)), np.asarray(t, float) if np.ndim(t) < 2 else np.asarray(t, float)[i], None, ombre)
    def tourne(s, profil, k=6, o=(0, 0), bande="blanc", t=(1, 1, 1), lisse=False, w0=0.):
        """une forme tournée autour de la verticale : profil = [(rayon, hauteur)] ; k côtés"""
        a = np.linspace(0, 2 * np.pi, k + 1) + w0; R, H = np.array(profil, float).T; P = np.stack([o[0] + R[:, None] * np.cos(a), o[1] + R[:, None] * np.sin(a), np.broadcast_to(H[:, None], (len(R), k + 1))], 2); l = np.r_[0, np.cumsum(np.hypot(np.diff(R), np.diff(H)))]; ha = M.BANDES[bande][2]
        if bande == "bois": s.grille(P, bande, np.broadcast_to(l[:, None], P.shape[:2]), np.broadcast_to((a - w0) / 6.283 * ha, P.shape[:2]), t, lisse); return   # un pieu : le fil du bois suit sa longueur
        s.grille(P, bande, a * max(R.max(), .2), l * min(1, ha / max(l[-1], 1e-6)) if bande != "blanc" else l * 0 + .5, t, lisse)
    def ajouter(s, B): s.P += B.P; s.U += B.U; s.N += B.N; s.C += B.C; s.O += B.O; s.E += B.E; s.fils += B.fils; return s
    def tout(s): return tuple(np.concatenate(v) for v in (s.P, s.U, s.N, s.C, s.O))


def eclairer(P, N, C, voile):
    """la couleur de chaque sommet (1 = le plein soleil du dessin) ; voile : la part de soleil que laissent les arbres"""
    k = N @ J.SOLEIL; l = liss(-.02, .42, k) * voile; g = .90 + .18 * np.clip(k, 0, 1); ciel = .80 + .20 * (.5 + .5 * N[..., 2]); return C * (OMBRE * ciel[..., None] * (1 - l)[..., None] + (g * l)[..., None])


# ---- les toits : quatre pans creusés, ou deux pans ; des tuiles, un faîte, le dessous à l'ombre
BRUN, ARDOISE, ROUILLE, VERT = teinte(176, 124, 108), teinte(120, 136, 158), teinte(196, 118, 90), teinte(120, 162, 142)
def toit(b, l, p, c, haut, deb, couleur, quatre=True, n=4, relief=.22):
    """l : le long du faîte (axe a) ; p : la profondeur ; c : la hauteur du bas ; haut : la montée ; deb : le débord"""
    A, W = l / 2 + deb, p / 2 + deb; k = M.BANDES["tuile"][2]; rangs = max(1, int(np.round(np.hypot(W, haut) / k))); t = np.unique(np.round(np.r_[np.linspace(0, 1, n + 1), np.arange(rangs + 1) / rangs], 6)); n = len(t) - 1; z = c + haut * (t - relief * np.sin(np.pi * t)); f = (A - W * .72) if quatre else A; a = A + (f - A) * t; w = W * (1 - t); v = t * rangs * k   # les tuiles reprennent à chaque rang entier du dessin
    for sg in (1, -1):
        P = np.stack([np.stack([sg * -a, sg * a], 1), np.stack([-sg * w, -sg * w], 1), np.stack([z, z], 1)], 2); q = np.stack([-a, a], 1)
        for i in range(n): s_ = v[i:i + 2]; b.grille(P[i:i + 2], "tuile", q[i:i + 2], np.stack([s_ - np.floor(v[i] / k + 1e-4) * k] * 2, 1), couleur, False)
        if quatre:
            P = np.stack([np.stack([sg * a, sg * a], 1), np.stack([-sg * w, sg * w], 1), np.stack([z, z], 1)], 2); q = np.stack([-w, w], 1)
            for i in range(n): s_ = v[i:i + 2]; b.grille(P[i:i + 2], "tuile", q[i:i + 2], np.stack([s_ - np.floor(v[i] / k + 1e-4) * k] * 2, 1), couleur, False)
    ep = .13; bas = c - ep; sombre = couleur * .62   # l'épaisseur, et le dessous
    for (x0, y0), (x1, y1) in (((-A, -W), (A, -W)), ((A, -W), (A, W)), ((A, W), (-A, W)), ((-A, W), (-A, -W))):
        if quatre or x0 != x1: b.quad((x0, y0, bas), (x1, y1, bas), (x1, y1, c + .02), (x0, y0, c + .02), "blanc", t=sombre)
    if not quatre:
        for sg in (1, -1):   # la rive : une planche qui suit la pente
            for i in range(n):
                for y in (1, -1): q = [(sg * A, y * w[i], z[i] - .2), (sg * A, y * w[i + 1], z[i + 1] - .2), (sg * A, y * w[i + 1], z[i + 1] + .02), (sg * A, y * w[i], z[i] + .02)]; b.quad(*(q if sg * y < 0 else q[1::-1] + q[:1:-1]), "blanc", t=teinte(120, 92, 72))
    b.quad((-A, W, bas), (A, W, bas), (A, -W, bas), (-A, -W, bas), "bois", (0, 2 * A), (0, .3), v3(.62, .56, .52), False) if quatre else [b.quad(*(q if y < 0 else q[1::-1] + q[:1:-1]), "bois", (0, 2 * A), (0, .3), v3(.60, .54, .50), False) for y in (1, -1) for q in [[(A, y * W, bas), (-A, y * W, bas), (-A, 0, c + haut - ep - .1), (A, 0, c + haut - ep - .1)]]]
    # le faîte et les arêtiers
    b.boite(-f - .1, f + .1, -.13, .13, c + haut - .08, c + haut + .20, "blanc", couleur * .82, "gdaeh"); b.boite(-f - .14, f + .14, -.17, .17, c + haut + .20, c + haut + .27, "blanc", couleur * 1.02, "gdaeh")
    for sg in (1, -1): b.boite(sg * f - .10 + sg * .06, sg * f + .10 + sg * .06, -.20, .20, c + haut - .06, c + haut + .46, "blanc", couleur * .74, "gdaeh")
    if quatre:
        for sa in (1, -1):
            for sb in (1, -1): b.tube(np.stack([sa * a, sb * w, z + .06], 1), .085, 5, t=couleur * .86, ombre=False)


def maison(b, x, y, h, cap, l=12., p=8., niveaux=1, couleur=BRUN, quatre=True, graine=0, auvent=True, facade="facade", bas=-1.6):
    """une maison de campagne : colombages, panneaux de papier, bardage sombre, grand toit de tuiles ; à étage, un auvent fait le tour"""
    g = np.random.default_rng(graine); l, p = round(l / .9) * .9, round(p / .9) * .9; b.rep(x, y, h, cap); H = 2.7; u = g.integers(0, 8) * 1.8
    b.boite(-l / 2 - .25, l / 2 + .25, -p / 2 - .25, p / 2 + .25, bas, .32, "bloc", v3(.92, .92, .9), "gdaeh")
    def murs(l, p, c, bande, hm, u): b.quad((-l / 2, -p / 2, c), (l / 2, -p / 2, c), (l / 2, -p / 2, c + hm), (-l / 2, -p / 2, c + hm), bande, (u, u + l), (0, hm)); b.quad((l / 2, -p / 2, c), (l / 2, p / 2, c), (l / 2, p / 2, c + hm), (l / 2, -p / 2, c + hm), bande, (u + l, u + l + p), (0, hm)); b.quad((l / 2, p / 2, c), (-l / 2, p / 2, c), (-l / 2, p / 2, c + hm), (l / 2, p / 2, c + hm), bande, (u + 5.4, u + 5.4 + l), (0, hm)); b.quad((-l / 2, p / 2, c), (-l / 2, -p / 2, c), (-l / 2, -p / 2, c + hm), (-l / 2, p / 2, c + hm), bande, (u + 9, u + 9 + p), (0, hm))
    murs(l, p, .32, facade, H, u); c = .32 + H; L, W = l, p
    if niveaux > 1:
        W, L = p - 1.8, l - (1.8 if g.random() < .6 else 0); toit_jupe(b, l, p, c - .12, .62, .75, couleur, L, W); c += .42; murs(L, W, c, "etage", 2.2, u + 3.6); c += 2.2
    m = (W / 2 + .8) * g.uniform(.52, .60)
    toit(b, L, W, c - .02, m, .85, couleur, quatre, 4)
    if not quatre:   # les pignons
        for sg in (1, -1):
            q = [(sg * L / 2, -sg * W / 2, c), (sg * L / 2, sg * W / 2, c), (sg * L / 2, 0, c + m * .84)]; b.tris([q], [M.uv("enduit", [0, W, W / 2], [.1, .1, .7])], (1, 1, 1)); b.boite(*sorted((sg * L / 2, sg * (L / 2 + .06))), -.09, .09, c, c + m * .8, "bois", v3(.52, .42, .36), "gdae"); b.boite(*sorted((sg * L / 2, sg * (L / 2 + .07))), -W / 2 * .62, W / 2 * .62, c + m * .26, c + m * .26 + .16, "bois", v3(.52, .42, .36), "gdaeht")
    if auvent and niveaux == 1:   # la galerie de bois devant les panneaux
        sg = -1 if g.random() < .5 else 1; k = l * .62; b.rep(x, y, h, cap); w0, w1 = sorted((sg * p / 2, sg * (p / 2 + 1.05))); b.boite(-k / 2, k / 2, w0, w1, .26, .40, "bois", v3(.86, .72, .58), "gdaeh")
        for a in np.arange(-k / 2 + .1, k / 2, 1.8): b.boite(a - .05, a + .05, *sorted((sg * (p / 2 + .92), sg * (p / 2 + 1.02))), bas, 2.75, "bois", v3(.58, .46, .38), "gdae")
    return b.rep()


def toit_jupe(b, l, p, c, haut, deb, couleur, L, W):
    """l'auvent de tuiles entre deux étages : du mur du haut (L × W) jusqu'au-delà du mur du bas"""
    A, B = l / 2 + deb, p / 2 + deb; q0, q1 = [(-A, -B), (A, -B), (A, B), (-A, B)], [(-L / 2, -W / 2), (L / 2, -W / 2), (L / 2, W / 2), (-L / 2, W / 2)]
    for i in range(4): j = (i + 1) % 4; a0, a1, b0, b1 = np.array(q0[i]), np.array(q0[j]), np.array(q1[i]), np.array(q1[j]); d = (a1 - a0) / np.linalg.norm(a1 - a0); f = lambda r, z: (*r, z); U = [M.uv("tuile", r @ d, v) for r, v in ((a0, 0), (a1, 0), (b1, 1.25), (b0, 1.25))]; Q = [f(a0, c), f(a1, c), f(b1, c + haut), f(b0, c + haut)]; b.tris([[Q[0], Q[1], Q[2]], [Q[0], Q[2], Q[3]]], [[U[0], U[1], U[2]], [U[0], U[2], U[3]]], couleur); b.quad(f(a0, c - .12), f(a1, c - .12), f(a1, c), f(a0, c), "blanc", t=couleur * .62); b.tube([f(a0, c + .05), f(b0, c + haut + .05)], .07, 5, t=couleur * .86, ombre=False)
    b.quad((-A, B, c - .12), (A, B, c - .12), (A, -B, c - .12), (-A, -B, c - .12), "bois", (0, 2 * A), (0, .3), v3(.60, .54, .50), False)


# ---- au bord de la route
def ruban(u0, u1, pas=2.):
    """les mètres d'un ouvrage le long de la route : serrés dans les virages"""
    L = [u0]
    while L[-1] < u1 - .3: k = abs(np.interp(L[-1], np.arange(J.N), J.COURBE)); L.append(min(u1, L[-1] + (pas if k < .012 else pas / 2)))
    return np.array(L)
def au_bord(u, o, z): q = J.pos(u, o); return np.concatenate([q, np.broadcast_to(z, np.shape(u))[..., None]], -1)

def murs(b, seulement=lambda u: True):
    """les murs de pierre moussue, avec leur couronnement"""
    for u0, u1, c, o, hm, _ in J.MURS:
        if not seulement((u0 + u1) / 2): continue
        u = ruban(u0, u1); z = J.alt(u) - .05; H = J.mur(u, c)[1]; R = np.array([0, .30, .62, 1.]); P = np.stack([au_bord(u, c * (o + .10 * r + .02), z - .12 + (H + .12) * r) for r in R]); V = np.stack([np.maximum(H * r, 0) for r in R]); u_ = u if c < 0 else -u; b.grille(P if c > 0 else P, "pierre", u_ if c < 0 else u_, V, 1., True, dedans=c < 0)
        q = [au_bord(u, c * (o + .12 + x), z + H + y) for x, y in ((0, -.01), (.34, .05), (.5, -.25))]; b.grille(np.stack(q), "pierre", u_, np.array([1.9, 2.2, 2.35]), v3(.92, 1.02, .74), True, dedans=c < 0)   # le dessus : la terre et la mousse

def caniveau(b, u0, u1, c, o, u_max=9e9):
    """le caniveau de béton au pied du mur : deux lèvres claires, la rigole à l'ombre, une grille de fonte tous les 9 m"""
    u = np.unique(np.r_[ruban(u0, u1, 2.5), u0 + 1.2, u1 - 1.2]); z = J.alt(u) - .30 * (1 - liss(0, 3., np.minimum(u - u0, u1 - u))); prof = [(-.62, -.06), (-.60, .015), (-.46, .02), (-.44, -.12), (-.18, -.12), (-.16, .02), (.03, .025)]; t = np.array([.86, 1.10, 1.08, .44, .46, 1.02, 1.06])[:, None, None] * v3(1.08, 1.06, 1.0)
    T_ = J.TA[np.clip(u, 0, J.N - 1).astype(int)]; s = c * (-T_[:, 1] * J.SOLEIL[0] + T_[:, 0] * J.SOLEIL[1]); k = np.where(s > .02, liss(0, .35, J.mur(u, c)[1] - .32 * J.SOLEIL[2] / np.maximum(s, .02)), 0)[None, :, None]   # du côté du soleil, le mur fait de l'ombre au caniveau
    b.grille(np.stack([au_bord(u, c * (o + x), z + y) for x, y in prof]), "beton", u, np.array([.05, .12, .30, .45, .75, .9, 1.1]), np.broadcast_to(t, (7, len(u), 3)) * (1 - k * (1 - OMBRE)), False, dedans=c < 0)
    for q in np.arange(u0 + 4, u1 - 1, 9.): x, y = J.pos(q, c * (o - .31)); b.rep(float(x), float(y), float(J.alt(q)) + .005, float(np.arctan2(*J.TA[int(q)][::-1]))); b.quad((-.45, -.15, 0), (.45, -.15, 0), (.45, .15, 0), (-.45, .15, 0), "blanc", t=teinte(92, 92, 94)); [b.quad((-.41, a - .024, .012), (.41, a - .024, .012), (.41, a + .024, .012), (-.41, a + .024, .012), "blanc", t=teinte(48, 50, 54)) for a in (-.09, 0, .09)]   # trois fentes dans le sens de la route : en travers, elles pétillaient de loin
    b.rep()

def dalles(b, u0, u1, c, o0=3.32, o1=3.84):
    """la rue du village : le caniveau couvert de dalles de béton, une grille toutes les dix"""
    q = np.arange(u0, u1, .62); g = np.random.default_rng(int(u0) + (c > 0)); alt = lambda q: J.alt(q) - .12 * liss(1.9, 0, np.minimum(q - J.VI - 2, J.SV + 34 - q)); x0, x1 = au_bord(q, c * o0, alt(q) + .012), au_bord(q, c * o1, alt(q) + .022); e0, e1 = au_bord(q + .59, c * o0, alt(q + .59) + .012), au_bord(q + .59, c * o1, alt(q + .59) + .022); ton = g.normal(1.12, .06, len(q))
    for i in range(len(q)):
        P = (x0[i], e0[i], e1[i], x1[i]) if c > 0 else (e0[i], x0[i], x1[i], e1[i])
        if i % 10 == 5: b.quad(*P, "blanc", t=teinte(86, 88, 92)); [b.quad(*((np.array(P[0]) + (np.array(P[1]) - P[0]) * f0 + [0, 0, .012]), (np.array(P[0]) + (np.array(P[1]) - P[0]) * f1 + [0, 0, .012]), (np.array(P[3]) + (np.array(P[2]) - P[3]) * f1 + [0, 0, .012]), (np.array(P[3]) + (np.array(P[2]) - P[3]) * f0 + [0, 0, .012])), "blanc", t=teinte(40, 42, 46)) for f0, f1 in ((.1, .24), (.38, .52), (.66, .80))]
        else: b.quad(*P, "beton", (i * .62 % 9, i * .62 % 9 + .59), (.3, .82), v3(1, .985, .94) * ton[i])
ACIER = teinte(246, 243, 234)
def glissiere(b, u0, u1, c, o, debut=None, fin=None):
    # le creux de la lisse reste devant la tôle du dos : au même endroit, les deux clignotaient
    u = ruban(u0, u1, 2.); z = J.alt(u) + 0.; prof = [(.0, .40), (-.075, .455), (-.075, .505), (-.028, .55), (-.028, .59), (-.075, .635), (-.075, .685), (.0, .74)]; bout = np.minimum(1, np.minimum(u - (u0 if debut is None else debut), (u1 if fin is None else fin) - u) / 7.); plonge = lambda t: .84 * (1 - t) ** 1.6   # debut, fin : les vrais bouts de la glissière, quand on la fait en plusieurs fois ; là, et là seulement, elle s'enfonce dans le sol en 7 m, comme les vraies
    P = np.stack([au_bord(u, c * (o + x), z + y - plonge(bout)) for x, y in prof]); C = np.array([.80, 1.0, 1.05, .74, .78, 1.0, 1.06, 1.1])[:, None, None] * ACIER; b.grille(P, "blanc", u * 0, np.full(8, .5), np.broadcast_to(C, (*P.shape[:2], 3)), True, dedans=c < 0); b.grille(P[[7, 0]], "blanc", u * 0, np.full(2, .5), ACIER * .8, True, dedans=c < 0)
    for q in np.arange(u0 + 1, u1, 2.): x, y = J.pos(q, c * (o + .10)); t = J.TA[int(q)]; b.rep(x, y, float(J.alt(q)), np.arctan2(t[1], t[0])); e = float(plonge(np.interp(q, u, bout))); e < .5 and (b.boite(-.055, .055, -.05, .05, -.5, .72 - e, "blanc", ACIER * .86, "gdaeh"), b.boite(-.06, .06, *sorted((0, -c * .12)), .50 - e, .64 - e, "blanc", ACIER * .7, "gdaeht"))
    b.rep()

def garde_corps(b, u0, u1, c, o):
    """fer noir : des poteaux tous les 2 m, deux lisses, des barreaux fins"""
    u = ruban(u0, u1, 2.); z = J.alt(u); fer = teinte(74, 82, 92)
    for y, e in ((.98, .030), (.30, .018), (.80, .016)): b.tube(au_bord(u, c * o, z + y), e, 5, t=fer * (1.25 if y > .9 else 1.))
    for q in u: x, y = J.pos(q, c * o); b.rep(x, y, float(J.alt(q))); b.boite(-.03, .03, -.03, .03, -.4, 1.04, "blanc", fer, "gdaeh")
    b.rep()

def rondins(b, u0, u1, c, o):
    """une barrière basse : des pieux et deux traverses de bois"""
    u = np.arange(u0, u1, 2.4); z = J.alt(u); bois = v3(.86, .70, .54)
    for y in (.62, .30): b.tube(au_bord(u, c * o, z + y), .055, 6, "bois", bois)
    for q in u: x, y = J.pos(q, c * (o - .02)); b.rep(x, y, float(J.alt(q))); b.tourne([(.085, -.4), (.085, .80), (.03, .86), (0, .86)], 6, bande="bois", t=bois * .92, lisse=True)
    b.rep()


def poteau(b, x, y, h, cap, transfo=True, haut=9.2):
    """un poteau de béton gris bleu : deux traverses, ses isolateurs, parfois un transformateur. -> les points d'attache des fils"""
    gris = teinte(150, 160, 172); b.rep(x, y, h, cap); b.tourne([(.17, -.6), (.105, haut), (0, haut + .02)], 8, t=gris, lisse=True); att = []
    for c, w, k in ((haut - .35, 1.05, 3), (haut - 1.35, .85, 2)):
        b.boite(-.05, .05, -w, w, c - .05, c + .05, "blanc", gris * .82); b.boite(-.09, .09, -.14, .14, c - .16, c + .1, "blanc", gris * .7)
        for q in np.linspace(-w * .92, w * .92, k): b.rep(x, y, h, cap); b.tourne([(.035, c + .05), (.05, c + .10), (.035, c + .15), (.05, c + .20), (0, c + .24)], 6, (0, q), t=teinte(232, 228, 214)); att.append(b.monde((0, q, c + .22)))
    if transfo: b.tourne([(0, haut - 3.35), (.24, haut - 3.3), (.25, haut - 2.45), (.20, haut - 2.38), (0, haut - 2.34)], 10, (0, -.42), t=gris * 1.02, lisse=False); b.boite(-.06, .06, -.40, 0, haut - 2.9, haut - 2.75, "blanc", gris * .7)
    att.append(b.monde((0, .12, haut - 2.1))); b.rep(); return att
def ligne(b, points, haut=9.2):
    """une ligne électrique : points = [(x, y, h)]"""
    P = np.array(points); d = np.gradient(P[:, :2], axis=0); A = [poteau(b, *p, np.arctan2(e[1], e[0]), i % 3 == 1, haut) for i, (p, e) in enumerate(zip(P, d))]
    for A0, A1 in zip(A, A[1:]):
        for k, (p, q) in enumerate(zip(A0, A1)): t = np.linspace(0, 1, 11)[:, None]; L = np.linalg.norm(q - p); b.fils.append((p + (q - p) * t - v3(0, 0, 1) * 4 * t * (1 - t) * L * (.026 + .004 * k), .026 if k < 5 else .04))


# ---- le portail, l'escalier, la lanterne, le sanctuaire
VERMILLON, LAQUE = teinte(214, 66, 40), teinte(58, 62, 78)
def portail(b, x, y, h, cap, larg=4.6, haut=4.9, r=.24):
    """on passe dessous en allant vers +a : deux colonnes penchées, deux linteaux, le grand linteau relevé aux bouts sous son toit noir"""
    b.rep(x, y, h, cap); H = haut; L = larg / 2
    for sg in (1, -1): b.tube([(0, sg * (L + .16), -.4), (0, sg * (L + .16), .42)], r + .07, 12, t=LAQUE); b.tube([(0, sg * (L + .15), .42), (0, sg * L * .985, H)], [r, r * .88], 14, t=VERMILLON); b.tourne([(r + .16, -.3), (r + .16, .12), (r + .08, .2), (0, .2)], 10, (0, sg * (L + .16)), "bloc")
    b.boite(-.12, .12, -L - .85, L + .85, H - 1.12, H - .78, "blanc", VERMILLON)
    for sg in (1, -1): b.boite(-.17, .17, *sorted((sg * (L + .28), sg * (L + .40))), H - 1.2, H - .72, "blanc", VERMILLON * .8)
    q = np.linspace(-1, 1, 17); w = L + 1.25; leve = .34 * np.abs(q) ** 2.4
    def poutre(a, e0, e1, t, dev=0.): P = lambda sg, e: np.stack([np.full(17, sg * a), q * (w + dev * e), H + leve + e], 1); b.grille(np.stack([P(1, e0), P(1, e1)]), "blanc", q * 0, np.full(2, .5), t); b.grille(np.stack([P(-1, e0), P(-1, e1)]), "blanc", q * 0, np.full(2, .5), t, dedans=True); b.grille(np.stack([P(1, e1), P(-1, e1)]), "blanc", q * 0, np.full(2, .5), t); b.grille(np.stack([P(-1, e0), P(1, e0)]), "blanc", q * 0, np.full(2, .5), t * .9); [b.quad(*[tuple(P(s_, e)[i]) for s_, e in ((-sg, e0), (sg, e0), (sg, e1), (-sg, e1))], "blanc", t=t) if sg * (1 if i else -1) < 0 else b.quad(*[tuple(P(s_, e)[i]) for s_, e in ((sg, e0), (-sg, e0), (-sg, e1), (sg, e1))], "blanc", t=t) for i, sg in ((0, 1), (-1, -1))]
    poutre(.17, 0, .28, VERMILLON); poutre(.21, .28, .50, VERMILLON * 1.04, .5); poutre(.34, .50, .64, LAQUE, .7); b.boite(-.10, .10, -.22, .22, H - .78, H, "blanc", VERMILLON); b.boite(.12, .17, -.26, .26, H - .74, H - .06, "blanc", teinte(46, 50, 62)); b.boite(-.17, -.12, -.26, .26, H - .74, H - .06, "blanc", teinte(46, 50, 62)); b.boite(-.185, -.17, -.17, .17, H - .66, H - .14, "blanc", teinte(222, 188, 104)); b.boite(.17, .185, -.17, .17, H - .66, H - .14, "blanc", teinte(222, 188, 104))
    y_ = np.linspace(-L * .93, L * .93, 13); b.tube(np.stack([y_ * 0 - .02, y_, H - 1.32 - .24 * (1 - (y_ / L) ** 2)], 1), .055 + .035 * (1 - (y_ / L) ** 2), 7, "bois", v3(1.05, .98, .72))   # la corde de paille et ses papiers pliés
    for k in (-.62, -.21, .21, .62):
        c = H - 1.36 - .24 * (1 - k * k)
        for i in range(3): b.boite(-.03, -.02, k * L + (i % 2) * .07 - .06, k * L + (i % 2) * .07 + .05, c - .16 * (i + 1), c - .16 * i, "blanc", v3(1.05, 1.05, 1.03), "ae", ombre=False)
    return b.rep()

def escalier(b, x, y, h, cap, n=36, larg=2.6, giron=.62, marche=.22):
    """des marches de pierre entre deux limons ; il monte vers +a. giron : la longueur d'une marche"""
    b.rep(x, y, h, cap); w = larg / 2; g = np.random.default_rng(3)
    for i in range(n): t = g.uniform(.94, 1.06); a, c = i * giron, i * marche; b.quad((a, w, c), (a, -w, c), (a, -w, c + marche), (a, w, c + marche), "bloc", (i * 1.7, i * 1.7 + larg), (.03, .37), v3(.74, .76, .74) * t); b.quad((a, -w, c + marche), (a + giron, -w, c + marche), (a + giron, w, c + marche), (a, w, c + marche), "bloc", (i * 1.7, i * 1.7 + giron), (.03, .37), v3(1.12, 1.12, 1.08) * t)
    L, Z = n * giron, n * marche
    for sg in (1, -1): u0, u1 = sorted((sg * w, sg * (w + .30))); P = lambda b_, dz: [(-.35, b_, dz), (L, b_, Z + dz)]; A, B, C, D = P(u0, .34), P(u1, .34), P(u0, -.7), P(u1, -.7); b.quad(A[0], A[1], B[1], B[0], "bloc", (0, L), (0, .3), (1.05, 1.05, 1.0)); b.quad(C[0], C[1], A[1], A[0], "bloc", (0, L), (0, 1.0), (.94, .94, .9)); b.quad(D[1], D[0], B[0], B[1], "bloc", (0, L), (0, 1.0), (.94, .94, .9)); b.quad(D[0], C[0], A[0], B[0], "bloc", (0, .3), (0, .8), (.9, .9, .86))
    for sg in (1, -1):   # la rampe de fer rouge, au milieu des limons
        q = np.arange(0, n + 1, 5); b.tube([(i * giron, sg * (w + .15), i * marche + 1.12) for i in (0, n)], .032, 6, t=VERMILLON); [b.tube([(i * giron, sg * (w + .15), i * marche + .2), (i * giron, sg * (w + .15), i * marche + 1.12)], .026, 5, t=VERMILLON * .9) for i in q]
    return b.rep()

def lanterne(b, x, y, h, cap=0., e=1., allumee=False):
    """la lanterne de pierre : socle, fût, table, chambre à feu, chapeau relevé, bouton ; de la mousse au pied"""
    b.rep(x, y, h, cap); f = lambda L: [(r * e, z * e) for r, z in L]; P = v3(.95, .96, .92); b.tourne(f([(.44, -.3), (.44, .10), (.36, .18), (.22, .22)]), 6, bande="bloc", t=v3(.84, .92, .66)); b.tourne(f([(.135, .20), (.12, .55), (.155, .60), (.12, .65), (.125, 1.0)]), 8, bande="bloc", t=P * .96, lisse=True); b.tourne(f([(.13, .98), (.33, 1.12), (.35, 1.22), (.24, 1.24)]), 6, bande="bloc", t=P)
    b.tourne(f([(.20, 1.23), (.20, 1.55)]), 6, bande="bloc", t=P * .92); b.tourne(f([(.24, 1.53), (.54, 1.60), (.55, 1.67), (.30, 1.80), (.10, 1.96)]), 6, bande="bloc", t=P * 1.02); b.tourne(f([(.06, 1.94), (.11, 2.02), (.10, 2.10), (0, 2.20)]), 6, bande="bloc", t=P, lisse=True)
    for k in range(6): w = np.pi / 6 + k * np.pi / 3; c, s_ = np.cos(w), np.sin(w); r = .20 * np.cos(np.pi / 6) * e + .006; q = lambda a, z: (c * r - s_ * a * e, s_ * r + c * a * e, z * e); b.quad(q(-.065, 1.30), q(.065, 1.30), q(.065, 1.50), q(-.065, 1.50), "blanc", t=teinte(255, 214, 120) * 1.15 if allumee else teinte(70, 66, 62), ombre=False)
    return b.rep()

def sanctuaire(b, x, y, h, cap):
    """le petit temple en haut des marches, face à -a : plateau de pierre, bois vermillon, grand toit courbe vert-de-gris"""
    b.rep(x, y, h, cap); b.boite(-3.6, 3.4, -3.6, 3.6, -1., .45, "bloc", v3(1, 1, .96), "gdaeh"); l, p = 5.4, 4.5; b.boite(-p / 2 - .5, p / 2 + .5, -l / 2 - .5, l / 2 + .5, .95, 1.10, "bois", v3(.80, .62, .48)); c0, c1 = 1.10, 3.7
    for a in (-p / 2 - .3, -p / 2 + 1.2, p / 2 - .1):
        for q in (-l / 2, -l / 6, l / 6, l / 2): b.tube([(a, q, .45), (a, q, c1 + .1)], .13, 8, t=VERMILLON)
    a0 = -p / 2 + 1.2; b.quad((a0, l / 2, c0), (a0, -l / 2, c0), (a0, -l / 2, c1), (a0, l / 2, c1), "facade", (0, l), (.02, 2.68)); b.quad((a0, -l / 2, c0), (p / 2, -l / 2, c0), (p / 2, -l / 2, c1), (a0, -l / 2, c1), "enduit", (0, 3), (0, .8)); b.quad((p / 2, l / 2, c0), (a0, l / 2, c0), (a0, l / 2, c1), (p / 2, l / 2, c1), "enduit", (0, 3), (0, .8)); b.quad((p / 2, -l / 2, c0), (p / 2, l / 2, c0), (p / 2, l / 2, c1), (p / 2, -l / 2, c1), "enduit", (0, 5), (0, .8))
    b.boite(-p / 2 - .42, -p / 2 - .18, -l / 2 - .5, l / 2 + .5, c1 - .34, c1 - .02, "blanc", VERMILLON)
    for i in range(4): b.boite(-p / 2 - 1.9 + i * .35, -p / 2 - .5, -1.1, 1.1, .45 + i * .16, .45 + (i + 1) * .16, "bois", v3(.92, .76, .60), "gdeh")
    b.rep(x, y, h, cap + np.pi / 2); toit(b, l, p, c1 + .08, 2.2, 1.25, VERT, False, 6, .30)
    for sg in (1, -1):
        for k in (1, -1): b.tube([(sg * (l / 2 + .8), -k * .5, c1 + 1.95), (sg * (l / 2 + .8), k * .62, c1 + 3.05)], .055, 5, t=VERMILLON)
    for q in np.linspace(-l / 2 + .4, l / 2 - .4, 5): b.tube([(q, -.24, c1 + 2.48), (q, .24, c1 + 2.48)], .11, 7, t=VERMILLON)
    return b.rep()

def miroir(b, x, y, h, cap):
    """le miroir de virage orange ; il regarde vers +a"""
    b.rep(x, y, h, cap); o = teinte(238, 132, 44); b.tube([(0, 0, -.4), (0, 0, 2.9)], .045, 8, t=o); a = np.linspace(0, 2 * np.pi, 21)
    b.grille(np.stack([np.stack([a * 0 + d, r * np.cos(a), 2.55 + r * np.sin(a)], 1) for r, d in ((.45, .05), (.45, .16), (.38, .16))]), "blanc", a * 0, np.full(3, .5), o, False); R = [np.stack([a * 0 + d, r * np.cos(a), 2.55 + r * np.sin(a)], 1) for r, d in ((.38, .15), (.2, .18), (.0, .19))]; t = [np.stack([teinte(96, 140, 180) * (1 - w) + teinte(214, 232, 240) * w for w in np.clip(.5 + .9 * r * np.sin(a) / .38, 0, 1)]) for r in (.38, .2, 0.)]; b.grille(np.stack(R), "blanc", a * 0, np.full(3, .5), np.stack(t), True); k = 20
    b.tris([[(.05, 0, 2.55), (.05, .45 * np.cos(a[i + 1]), 2.55 + .45 * np.sin(a[i + 1])), (.05, .45 * np.cos(a[i]), 2.55 + .45 * np.sin(a[i]))] for i in range(k)], np.broadcast_to(M.uv("blanc", 0, .5), (k, 3, 2)), o * .7); b.boite(-.02, .30, -.30, .30, 3.0, 3.03, "blanc", o); return b.rep()


# ---- vers le jeu
QUATRE = None   # le petit col : ce que chaque sommet reçoit de soleil aux autres heures (col_bati.soleils), à côté de sa couleur
def emballer(paquet, b, C, portee, pres, arbres=True, bloc=None):
    """les faces du bâti, éclairées -> une matière « jbati », et leurs arêtes lissées près de la route"""
    import emballage, japon_semis as S
    P, U, N, T, O = b.tout(); Q, m = P.reshape(-1, 3), len(P); v = S.voile(C, Q[:, 0], Q[:, 1], Q[:, 2] + .4).reshape(m, 3) if arbres else np.ones((m, 3)); L = np.where(np.concatenate(b.E)[:, None, None], T, eclairer(P, N, T, v))
    G = np.stack([Q[:, 0], Q[:, 2] - J.ALT0, -Q[:, 1]], 1); U = U.reshape(-1, 2); K = emballage.octets(np.c_[L.reshape(-1, 3) * 127.5, np.zeros(len(Q)) if QUATRE is None else QUATRE(C, P, N, v).ravel()]); cle = np.c_[np.round(G * 1000), np.round(U * 40000), K].astype(np.int64); _, u, i = np.unique(cle, axis=0, return_index=True, return_inverse=True); n = paquet.maille("jbati", 0, {"position": G[u], "uv": U[u], "aC": K[u]}, i.ravel(), portee=portee)
    if pres is not None:
        moyen = moyennes()[np.clip((U[:, 1] * 2048).astype(int), 0, 2047)] / 255.; F = (L.reshape(-1, 3) * moyen).reshape(m, 3, 3).mean(1); G3 = G.reshape(m, 3, 3); A, I = emballage.aretes(G3, np.clip(F, 0, 1), pres) if pres(G3[:, :, 0].mean(1), G3[:, :, 2].mean(1)).any() else ({}, []); len(I) and paquet.maille("lisseAretes", 21, A, I, portee=min(portee, 90))
    return n
_MOY = None
def moyennes():
    """la couleur moyenne de chaque ligne de l'image, pour les arêtes"""
    global _MOY
    if _MOY is None: _MOY = J.garder("ouvrages", lambda: dict(i=M.dessiner()), "japon_motifs.py")["i"].mean(1)
    return _MOY
def emballer_mobile(paquet, b, num):
    """ce qui bouge (le train, les barrières) : dans son propre repère, avec ses normales ; japon_vie.js le place et la carte graphique l'éclaire"""
    import emballage
    P, U, N, T, O = b.tout(); f = lambda Q: np.stack([Q[..., 0], Q[..., 2], -Q[..., 1]], -1).reshape(-1, 3); n = len(P) * 3; paquet.maille("jmobile", 0, {"position": f(P), "uv": U.reshape(-1, 2), "aC": emballage.octets(np.c_[T.reshape(-1, 3) * 127.5, np.zeros(n)]), "aN": np.c_[np.round(f(N) * 127), np.zeros(n)].astype("i1"), "aV": np.full((n, 1), float(num))}, np.arange(n).reshape(-1, 3), portee=9e4)
def emballer_fils(paquet, b):
    """les fils : des rubans d'un point et quart au moins, plus pâles quand ils sont plus fins (matière « jfils »)"""
    if not b.fils: return 0
    A, B_, O, I = [], [], [], []; n = 0
    for Q, r in b.fils: G = np.stack([Q[:, 0], Q[:, 2] - J.ALT0, -Q[:, 1]], 1); p, q = G[:-1], G[1:]; m = len(p); A.append(np.repeat(p, 4, 0)); B_.append(np.repeat(q, 4, 0)); O.append(np.c_[np.tile(np.arange(4.), m), np.full(m * 4, r)]); k = np.arange(m)[:, None] * 4 + n; I.append(np.concatenate([k + [0, 1, 2], k + [2, 1, 3]])); n += 4 * m
    paquet.maille("jfils", 22, {"position": np.concatenate(A), "aB": np.concatenate(B_), "aO": np.concatenate(O)}, np.concatenate(I), portee=420); return n // 2
