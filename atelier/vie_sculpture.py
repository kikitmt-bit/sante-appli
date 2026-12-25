"""Sculpter une bête : des volumes ronds fondus les uns dans les autres, comme de la pâte à modeler, puis une peau posée dessus, en trois finesses.

Une bête regarde vers +z, sa gauche est vers +x, ses pieds sont à y = 0 ; en mètres. Chaque volume est attaché à un os : c'est lui qui la plie (vie_gestes.py).
    b = Sculpture("vache", OS)                      OS : {nom: (parent, (x, y, z))}
    b.tube("tronc", [(x, y, z, largeur, hauteur), …], fond=.05, carre=2.3)     un volume le long d'une ligne ; fond : comme il se fond dans les autres ; miroir=True : des deux côtés
    b.boule("tete", (x, y, z), (rx, ry, rz), tourne=(degrés x, y, z))
    b.part("corne", …)                              la même chose, à part : pas fondu, sa couleur à lui
    b.zone("mufle", lambda p: …)                    une limite de couleur franche : positif = cette couleur
Il faut numba, scikit-image et fast-simplification (pip install) ; pour fabriquer seulement, jamais pour jouer."""
import numba as nb
import numpy as np
import fast_simplification
from skimage.measure import marching_cubes

un = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-12)


@nb.njit(fastmath=True, cache=True)
def _tube(px, py, pz, A, e):
    """la distance (à peu près) à un volume aplati le long d'une ligne brisée ; A : (n, 5) x, y, z, demi-largeur (en travers), demi-hauteur"""
    mieux, f = 1e9, 1e9
    for i in range(len(A) - 1):
        a, b = A[i], A[i + 1]; dx, dy, dz = b[0] - a[0], b[1] - a[1], b[2] - a[2]; L2 = dx * dx + dy * dy + dz * dz
        t = ((px - a[0]) * dx + (py - a[1]) * dy + (pz - a[2]) * dz) / max(L2, 1e-12); t = min(1., max(0., t)); w, h = a[3] + (b[3] - a[3]) * t, a[4] + (b[4] - a[4]) * t
        qx, qy, qz = px - a[0] - dx * t, py - a[1] - dy * t, pz - a[2] - dz * t; L = max(L2, 1e-12) ** .5; tx, ty, tz = dx / L, dy / L, dz / L
        s = qx * tx + qy * ty + qz * tz; qx -= s * tx; qy -= s * ty; qz -= s * tz   # le bout : arrondi
        # la largeur va en travers (x), sauf pour une ligne qui part elle-même en travers : alors, d'avant en arrière
        if abs(tx) > .8: lx, ly, lz = 0., 0., 1.
        else: lx, ly, lz = 1., 0., 0.
        k = lx * tx + ly * ty + lz * tz; lx -= k * tx; ly -= k * ty; lz -= k * tz; n = (lx * lx + ly * ly + lz * lz) ** .5; lx /= n; ly /= n; lz /= n
        u = qx * lx + qy * ly + qz * lz; vx, vy, vz = qx - u * lx, qy - u * ly, qz - u * lz; v = (vx * vx + vy * vy + vz * vz) ** .5; m = min(w, h)
        r = ((abs(u) / w) ** e + (v / h) ** e) ** (1 / e); r = (r * r + (s / m) ** 2) ** .5; d = (r - 1) * m
        if d < f: f = d
    return f


@nb.njit(fastmath=True, cache=True)
def _boule(px, py, pz, c, r, R):
    x, y, z = px - c[0], py - c[1], pz - c[2]; a = (R[0, 0] * x + R[1, 0] * y + R[2, 0] * z) / r[0]; b = (R[0, 1] * x + R[1, 1] * y + R[2, 1] * z) / r[1]; g = (R[0, 2] * x + R[1, 2] * y + R[2, 2] * z) / r[2]
    k0 = (a * a + b * b + g * g) ** .5; k1 = ((a / r[0]) ** 2 + (b / r[1]) ** 2 + (g / r[2]) ** 2) ** .5; return k0 * (k0 - 1) / max(k1, 1e-9)


@nb.njit(fastmath=True, cache=True)
def _boite(px, py, pz, c, r, a, R):
    """une boîte aux coins arrondis (a) : pour ce qui n'est pas vivant, un tracteur, un train"""
    x, y, z = px - c[0], py - c[1], pz - c[2]; u, v, w = abs(R[0, 0] * x + R[1, 0] * y + R[2, 0] * z) - r[0] + a, abs(R[0, 1] * x + R[1, 1] * y + R[2, 1] * z) - r[1] + a, abs(R[0, 2] * x + R[1, 2] * y + R[2, 2] * z) - r[2] + a
    return (max(u, 0.) ** 2 + max(v, 0.) ** 2 + max(w, 0.) ** 2) ** .5 + min(max(u, max(v, w)), 0.) - a


@nb.njit(fastmath=True, cache=True)
def _roue(px, py, pz, c, r, a):
    """une roue, son axe en travers ; r : sa demi-largeur, son rayon"""
    u, v = abs(px - c[0]) - r[0] + a, ((py - c[1]) ** 2 + (pz - c[2]) ** 2) ** .5 - r[1] + a; return (max(u, 0.) ** 2 + max(v, 0.) ** 2) ** .5 + min(max(u, v), 0.) - a


@nb.njit(fastmath=True, cache=True)
def _champ(px, py, pz, sorte, debut, fin, D, fond, e, miroir, signe, boite):
    f = 1e9
    for i in range(len(sorte)):
        x = abs(px) if miroir[i] else px; c = boite[i]
        if signe[i] > 0 and f < 1e8 and max(max(c[0] - x, x - c[3]), max(max(c[1] - py, py - c[4]), max(c[2] - pz, pz - c[5]))) > max(f, 0.) + fond[i] + .002: continue   # trop loin pour compter
        d = _tube(x, py, pz, D[debut[i]:fin[i]], e[i]) if sorte[i] == 0 else (_boule(x, py, pz, D[debut[i], :3], D[debut[i] + 1, :3], D[debut[i] + 2:debut[i] + 5, :3]) if sorte[i] == 1 else (_boite(x, py, pz, D[debut[i], :3], D[debut[i] + 1, :3], D[debut[i], 3], D[debut[i] + 2:debut[i] + 5, :3]) if sorte[i] == 2 else _roue(x, py, pz, D[debut[i], :3], D[debut[i] + 1, :3], D[debut[i], 3])))
        k = fond[i]
        if signe[i] < 0: h = max(k - abs(-d - f), 0.) / max(k, 1e-9); f = max(f, -d) + h * h * k * .25   # creuser
        else: h = max(k - abs(d - f), 0.) / max(k, 1e-9); f = min(f, d) - h * h * k * .25
    return f


@nb.njit(parallel=True, fastmath=True, cache=True)
def _grille(X, Y, Z, pas, *V):
    """le champ, calculé finement près de la peau seulement : un cube de 8 cases loin d'elle prend la valeur de son milieu"""
    F = np.empty((len(X), len(Y), len(Z)), np.float32); n = 8; loin = n * pas * .87 * 2.2
    for a in nb.prange((len(X) + n - 1) // n):
        i0, i1 = a * n, min(len(X), a * n + n)
        for j0 in range(0, len(Y), n):
            for k0 in range(0, len(Z), n):
                j1, k1 = min(len(Y), j0 + n), min(len(Z), k0 + n); f = _champ(X[(i0 + i1) // 2], Y[(j0 + j1) // 2], Z[(k0 + k1) // 2], *V)
                if abs(f) > loin: F[i0:i1, j0:j1, k0:k1] = f; continue
                for i in range(i0, i1):
                    for j in range(j0, j1):
                        for k in range(k0, k1): F[i, j, k] = _champ(X[i], Y[j], Z[k], *V)
    return F


@nb.njit(parallel=True, fastmath=True, cache=True)
def _points(P, *V):
    F = np.empty(len(P))
    for i in nb.prange(len(P)): F[i] = _champ(P[i, 0], P[i, 1], P[i, 2], *V)
    return F


def courbe(A, n=5):
    """la ligne passe en douceur par ses points (Catmull-Rom), n morceaux entre deux"""
    A = np.asarray(A, float)
    if len(A) < 3: return A
    B = np.r_[[2 * A[0] - A[1]], A, [2 * A[-1] - A[-2]]]; R = []
    for i in range(1, len(B) - 2):
        p0, p1, p2, p3 = B[i - 1:i + 3]
        for t in np.arange(n) / n: R.append(.5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t ** 3))
    return np.array(R + [A[-1]])


def rotation(x=0, y=0, z=0):
    x, y, z = np.radians([x, y, z]); cx, sx, cy, sy, cz, sz = np.cos(x), np.sin(x), np.cos(y), np.sin(y), np.cos(z), np.sin(z)
    return np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]]) @ np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]]) @ np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]])


def _emballer(V):
    D, debut, fin = [], [], []
    for v in V: debut.append(len(D)); D += [list(np.r_[l, np.zeros(5 - len(l))]) for l in v["d"]]; fin.append(len(D))
    c = lambda k, t: np.array([v[k] for v in V], t); boite = np.array([np.r_[(q := np.asarray([l[:3] for l in (v["d"] if v["sorte"] == 0 else v["d"][:1])], float)).min(0) - (r := max(max(l[3:5]) for l in v["d"]) * 1.45 if v["sorte"] == 0 else max(v["d"][1]) if v["sorte"] == 1 else float(np.linalg.norm(v["d"][1]))), q.max(0) + r] for v in V])
    return c("sorte", "i8"), np.array(debut, "i8"), np.array(fin, "i8"), np.array(D, float), c("fond", float), c("carre", float), c("miroir", bool), c("signe", "i8"), boite


class Sculpture:
    def __init__(s, nom, os, pas=.008, triangles=(4200, 1500, 420), lisse=1.):
        s.nom, s.os, s.pas, s.triangles, s.volumes, s.parts, s.zones, s.noms, s.lisse, s.souples = nom, os, pas, triangles, [], [], [], list(os), lisse, {}   # lisse : la lumière glisse sur les petits reliefs (la laine) ; souples : {os : sur combien de mètres sa peau suit aussi l'os voisin} (la hanche, l'épaule)

    def _v(s, os, sorte, d, fond=.04, carre=2., miroir=False, signe=1): return dict(os=os, sorte=sorte, d=d, fond=fond, carre=carre, miroir=miroir, signe=signe)
    def tube(s, os, A, courber=True, part=None, **k): v = s._v(os, 0, courbe(A) if courber else np.asarray(A, float), **k); (s.volumes if part is None else part).append(v); return s
    def boule(s, os, c, r, tourne=(0, 0, 0), part=None, **k): v = s._v(os, 1, [list(c), list(r if np.ndim(r) else (r, r, r)), *(tourne if np.ndim(tourne) == 2 else rotation(*tourne)).tolist()], **k); (s.volumes if part is None else part).append(v); return s
    def boite(s, os, c, r, coin=.05, tourne=(0, 0, 0), part=None, **k): v = s._v(os, 2, [[*c, coin], list(r), *rotation(*tourne).tolist()], **{"fond": .001, **k}); (s.volumes if part is None else part).append(v); return s   # r : les trois demi-côtés
    def roue(s, os, c, large, rayon, coin=.04, part=None, **k): v = s._v(os, 3, [[*c, coin], [large, rayon, rayon]], **{"fond": .001, **k}); (s.volumes if part is None else part).append(v); return s
    def part(s, piece, pas=None, triangles=(200, 80, 0)):
        """une pièce à part (corne, oreille, œil) ; triangles : pour les trois finesses, 0 : absente"""
        p = dict(piece=piece, volumes=[], pas=pas or s.pas, triangles=triangles); s.parts.append(p); return p["volumes"]
    def peau(s, p):
        """le point de la peau le plus proche, et la direction du dehors. À appeler quand tous les volumes sont là"""
        P = np.array([p], float); E = _emballer(s.volumes); h = 1e-3 if s.pas > .003 else 3e-4
        for _ in range(12): P = P - s._normale(P, E, h) * _points(P, *E)[:, None] * .8
        return P[0], s._normale(P, E, s.pas * 2)[0]

    def oeil(s, os, p, r, haut=1., penche=0., sort=.30, reflet=.30, piece="oeil", triangles=(110, 44, 0)):
        """un œil posé sur la peau, des deux côtés : une lentille de rayon r ; haut : sa hauteur, en part de sa longueur ; penche : le coin arrière plus haut, en degrés ; un petit reflet devant et en haut"""
        P, n = s.peau(p); av = un(np.array([0, 0, 1.]) - n * n[2]); av = av if np.isfinite(av).all() else np.array([-1., 0, 0]); ha = np.cross(n, av) * (1 if np.cross(n, av)[1] > 0 else -1); a = np.radians(penche); av, ha = av * np.cos(a) - ha * np.sin(a), ha * np.cos(a) + av * np.sin(a)
        R = np.stack([n, ha, av], 1); s.boule(os, P + n * r * (sort - .5), (r * .5, r * haut, r), tourne=R, miroir=True, part=s.part(piece, r * .17, triangles))
        if reflet: s.boule(os, P + n * r * (sort - .10) + ha * r * haut * .34 + av * r * .28, r * reflet, miroir=True, part=s.part("reflet", r * .09, (36, 0, 0)))
        return P, n, R

    def trait(s, os, P, r, piece="trait", triangles=(110, 44, 0), miroir=False, pas=None, creux=.35):
        """un trait de plume posé sur la peau (le contour d'une cuisse, une bouche) : P, les points par où il passe à peu près ; il est ramené sur la peau et s'affine aux deux bouts. À appeler quand tous les volumes sont là"""
        P = courbe(P, 6); E = _emballer(s.volumes); r0 = r
        for _ in range(8): P = P - s._normale(P, E, 1e-3 if s.pas > .003 else 3e-4) * _points(P, *E)[:, None] * .9
        P = P - s._normale(P, E, 3e-4) * r0 * creux; t = np.linspace(0, 1, len(P)); w = r0 * (.25 + .75 * np.sin(np.pi * t) ** .6); q = next((x for x in s.parts if x["piece"] == piece), None)
        if q is None: s.part(piece, pas or r0 * .62, (0, 0, 0)); q = s.parts[-1]; q["suit"] = s.volumes   # il se plie comme la peau qui est dessous
        q["triangles"] = tuple(a + b * (2 if miroir else 1) for a, b in zip(q["triangles"], triangles)); q["volumes"].append(s._v(os, 0, np.c_[P, w, w], fond=r0 * .2, miroir=miroir)); return s
    def zone(s, piece, g, parts=()): s.zones.append((piece, g, parts))

    def decoupe(s, piece, plans, dedans, parts=()):
        """une couleur aux bords bien droits (des fenêtres, les fuseaux d'un ballon) : on coupe d'abord le long de chaque plan ((nx, ny, nz), distance), puis dedans(milieux) dit quels triangles changent de couleur"""
        s.zones.append((piece, (plans, dedans), parts))

    # ---- de la pâte aux triangles
    def _mailler(s, V, pas, cibles):
        E = _emballer(V); B = []
        for v in V:
            d = np.asarray([np.r_[l, np.zeros(5 - len(l))] for l in v["d"]]); c, r = (d[:, :3], d[:, 3:].max()) if v["sorte"] == 0 else (d[:1, :3], d[1, :3].max() if v["sorte"] == 1 else np.linalg.norm(d[1, :3]))
            for m in ([1, -1] if v["miroir"] else [1]): q = c * [m, 1, 1]; B += [q.min(0) - r, q.max(0) + r]
        B = np.array(B); a, b = B.min(0) - pas * 4, B.max(0) + pas * 4; G = [np.arange(a[i], b[i] + pas, pas) for i in range(3)]
        F = _grille(*G, pas, *E); P, I, *_ = marching_cubes(F, 0.); P = np.stack([np.interp(P[:, i], np.arange(len(G[i])), G[i]) for i in range(3)], 1); I = I[:, ::-1].copy(); R = []
        for n, large in zip(cibles, (2.6, 4, 7)):
            if not n: R.append(None); continue
            p, i = s._alleger(P, I, n)
            p = p.astype(float); h = 1e-3
            for _ in range(2): N = s._normale(p, E, h); f = _points(p, *E); p -= N * np.clip(f, -pas, pas)[:, None]   # chaque sommet revient sur la peau
            N = un(s._normale(p, E, h) + 2 * s.lisse * s._normale(p, E, pas * large * s.lisse)); t = p[i]; g = np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]); dehors = (g * N[i].mean(1)).sum(1).mean() > 0; R.append((p, N, i if dehors else i[:, ::-1]))
        return R

    def _alleger(s, P, I, n):
        for a in (3, 5, 7, 9):
            if len(I) <= n * 1.03: break
            P, I = fast_simplification.simplify(P.astype("f4"), I.astype("i4"), target_count=int(n), agg=a)
        return P, I

    def _normale(s, p, E, h): return un(np.stack([_points(p + np.eye(3)[i] * h, *E) - _points(p - np.eye(3)[i] * h, *E) for i in range(3)], 1))

    def _os(s, P, V, doux):
        """les deux os de chaque sommet et la part du premier : ceux des deux volumes les plus proches"""
        n = len(s.noms); D = np.full((len(P), n), 1e3)
        for v in V:
            for cote, m in (("", 1), ("_d", -1)) if v["miroir"] else (("", 1),):
                o = v["os"]; o = o[:-2] + cote if cote and o.endswith("_g") else o; w = dict(v, miroir=False, fond=0.); f = _points(P * [m, 1, 1], *_emballer([w])); k = s.noms.index(o); D[:, k] = np.minimum(D[:, k], f)
        if n == 1: return np.zeros((len(P), 2), "i8"), np.ones(len(P))   # d'un seul bloc
        o = np.argsort(D, 1)[:, :2]; d = np.take_along_axis(D, o, 1); S = np.array([max(doux, s.souples.get(k, 0)) for k in s.noms]); doux = np.maximum(S[o[:, 0]], S[o[:, 1]]); w = np.clip(.5 + (d[:, 1] - d[:, 0]) / (2 * doux), .5, 1); w = .5 + .5 * (lambda t: t * t * (3 - 2 * t))((w - .5) * 2); return o, w

    def couper(s, P, N, O, W, C, I, g, piece, de):
        """coupe les triangles le long de g = 0 : la limite de couleur est nette à toutes les finesses ; de : les pièces concernées"""
        ok = np.isin(C, de); v = np.where(ok, g(P), -1.); v[np.abs(v) < 1e-5] = 1e-5; S = v > 0; T = S[I]; n = T.sum(1); C = C.copy()
        if not S.any(): return P, N, O, W, C, I
        ent = I[(n == 0) | (n == 3)]; mi = I[(n == 1) | (n == 2)]; P2, N2, O2, W2, C2, V2, J = [P], [N], [O], [W], [C], [S], [ent]
        if len(mi):
            t = S[mi]; seul = np.where(t.sum(1) == 1, t.argmax(1), (~t).argmax(1)); r = np.arange(len(mi)); a, b, c = mi[r, seul], mi[r, (seul + 1) % 3], mi[r, (seul + 2) % 3]; base = len(P)
            def milieu(x, y):
                k = (v[x] / (v[x] - v[y]))[:, None]; return P[x] + (P[y] - P[x]) * k, un(N[x] + (N[y] - N[x]) * k), np.where(k < .5, O[x], O[y]), np.where(k[:, 0] < .5, W[x], W[y])
            ab, ac = milieu(a, b), milieu(a, c); m = len(mi)
            for x, cote in ((ab, a), (ac, a), (ab, b), (ac, b)): P2.append(x[0]); N2.append(x[1]); O2.append(x[2]); W2.append(x[3]); C2.append(C[cote]); V2.append(S[cote])
            i0, i1, i2, i3 = (base + k * m + r for k in range(4)); J += [np.stack([a, i0, i1], 1), np.stack([i2, b, c], 1), np.stack([i2, c, i3], 1)]
        P, N, O, W, C, S, I = np.concatenate(P2), np.concatenate(N2), np.concatenate(O2), np.concatenate(W2), np.concatenate(C2), np.concatenate(V2), np.concatenate(J); C = C if piece is None else np.where(S, piece, C); return P, N, O, W, C, I

    def fabriquer(s, doux=None):
        """{finesse: (P, N, os, part, pièce, triangles)} ; pièces : la liste des noms, « robe » en premier"""
        doux = doux or s.pas * 6; pieces = ["robe"]; F = {k: [] for k in ("pres", "milieu", "loin")}
        for V, piece, pas, cibles, suit in [(s.volumes, "robe", s.pas, s.triangles, s.volumes)] + [(p["volumes"], p["piece"], p["pas"], p["triangles"], p.get("suit")) for p in s.parts]:
            cibles = [round(n * k) for n, k in zip(cibles, (.8, .58, .62))]
            if piece not in pieces: pieces.append(piece)
            for nom, m in zip(F, s._mailler(V, pas, cibles)):
                if m is None: continue
                P, N, I = m; O, W = s._os(P, suit, doux) if suit else s._os(P, V, doux if piece == "robe" else pas * 4); C = np.full(len(P), pieces.index(piece))
                for q, g, parts in s.zones:
                    if piece == "robe" and not parts or piece in parts:
                        if q not in pieces: pieces.append(q)
                        if isinstance(g, tuple):
                            for n, l, *ou in g[0]:   # ou : les triangles que ce plan concerne, d'après leur milieu
                                m = ou[0](P[I].mean(1)) if ou else np.ones(len(I), bool); reste = I[~m]; P, N, O, W, C, i = s.couper(P, N, O, W, C, I[m], lambda p: p @ np.array(n, float) - l, None, list(range(len(pieces)))); I = np.concatenate([reste, i])
                            d = g[1](P[I].mean(1)); a, i = np.unique(I[d], return_inverse=True); I = np.concatenate([I[~d], i.reshape(-1, 3) + len(P)]); P, N, O, W, C = (np.concatenate([v, v[a]]) for v in (P, N, O, W, C)); C = C.copy(); C[len(C) - len(a):] = pieces.index(q); continue
                        P, N, O, W, C, I = s.couper(P, N, O, W, C, I, g, pieces.index(q), list(range(len(pieces))))
                F[nom].append((P, N, O, W, C, I))
        R = {}
        for nom, L in F.items():
            d = np.cumsum([0] + [len(l[0]) for l in L]); R[nom] = [np.concatenate([l[k] for l in L]) for k in range(5)] + [np.concatenate([l[5] + a for l, a in zip(L, d)])]
        s.pieces = pieces; return R
