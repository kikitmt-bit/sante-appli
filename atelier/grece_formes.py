"""Bâtir l'île : des murs blancs percés, des voûtes, des coupoles, des marches, dans le repère de chaque maison (s le long de la façade, y vers le haut, o vers dehors) ; puis la lumière.
Chaque face blanche est une « carte » : un rectangle de clarte.webp, l'image de la lumière reçue, jusqu'à dix points par mètre près de la route, moins au loin. Les petites pièces (pots, bois, cordages) et les dessins
(portes, volets) gardent la leur à leurs coins, comme dans batiment.py. fin : 0, toujours dessiné ; 1, de près seulement."""
import cv2, numpy as np, mapbox_earcut
from scipy import ndimage
import batiment, emballage, grece_lumiere, grece_motifs, motifs
from batiment import O, S, Y, souder
from grece_lumiere import SOIR, ton
from grece_trace import bruit

TAILLE = 2048   # le côté de clarte.webp
VITRE, LAMPE = np.array((.11, .19, .28)), np.array((1., .80, .46))   # une vitre ; la même, quand quelqu'un a allumé
un = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
pair = lambda n: int(max(2, np.ceil(n / 2) * 2))
aire = lambda F: (F[:, 0] * np.roll(F[:, 1], -1) - F[:, 1] * np.roll(F[:, 0], -1)).sum() / 2


def decouper(F, trous=()):
    """les triangles d'un polygone percé -> points, numéros (dans le sens inverse des aiguilles)"""
    R = [np.asarray(q, float) for q in (F, *trous)]; V = np.concatenate(R); T = mapbox_earcut.triangulate_float64(V, np.cumsum([len(q) for q in R]).astype("u4")).reshape(-1, 3).astype(int)
    a, b, c = (V[T[:, i]] for i in range(3)); p, q = b - a, c - a; s = p[:, 0] * q[:, 1] - p[:, 1] * q[:, 0]; T = np.where((s < 0)[:, None], T[:, ::-1], T); return V, T[np.abs(s) > 1e-9]


class Plan:
    """une face plate : o l'origine, u et v ses directions (u x v sort du mur), dans le pays"""
    def __init__(s, o, u, v, F, trous, ton, fin, lieu, bords): s.a0 = F.min(0); s.l, s.h = F.max(0) - s.a0; s.o, s.u, s.v, s.n = o, u, v, un(np.cross(u, v)); s.V, s.T = decouper(F, trous); s.trous = [np.asarray(t, float) for t in trous]; s.F = F; s.droit = len(F) == 4 and not len(trous) and abs(abs(aire(F)) - s.l * s.h) < 1e-6; s.ton, s.fin, s.lieu, s.bords = ton, fin, lieu, bords
    def coins(s): return s.o + s.V[:, :1] * s.u + s.V[:, 1:] * s.v, s.V - s.a0
    def points(s, a, b):
        e = min(.03, s.l * .2), min(.03, s.h * .2); q = s.a0[0] + np.clip(a, e[0], s.l - e[0]), s.a0[1] + np.clip(b, e[1], s.h - e[1]); N = np.broadcast_to(s.n, (len(a), 3)).copy()
        if s.bords is not None:   # le dernier point avant une arête prend un peu de la lumière de l'autre face : l'arête est ronde, comme un mur passé à la chaux
            for k, n in zip((a < 1e-6, a > s.l - 1e-6, b < 1e-6, b > s.h - 1e-6), s.bords):
                if n is not None: N[k] += np.asarray(n) * .75
        return s.o + q[0][:, None] * s.u + q[1][:, None] * s.v, un(N), .02
    def dedans(s, a, b):
        """quels points de l'image sont sur la face"""
        if s.droit: return None
        k = np.zeros(len(a), bool)
        for F in (s.F, *s.trous):
            x, y = a + s.a0[0], b + s.a0[1]
            for (x0, y0), (x1, y1) in zip(F, np.roll(F, -1, 0)):
                if y0 != y1: k ^= ((y0 > y) != (y1 > y)) & (x < x0 + (y - y0) * (x1 - x0) / (y1 - y0))
        return k


class Grille:
    """une surface courbe ou pliée : une grille de points (n, m, 3) dans le pays ; ce qui tourne de moins de 50 degrés est rond"""
    def __init__(s, G, ton, fin, lieu):
        s.G = G; d = lambda x, k: np.r_[0, np.cumsum(np.maximum(np.linalg.norm(np.diff(x, axis=k), axis=2).max(1 - k), 1e-3))]; s.A, s.B = d(G, 0), d(G, 1); s.l, s.h = s.A[-1], s.B[-1]; n, m = G.shape[:2]; s.ton, s.fin, s.lieu, s.droit = ton, fin, lieu, True
        a, b = G[1:, 1:] - G[:-1, :-1], G[:-1, 1:] - G[1:, :-1]; C = un(np.cross(a, b)); s.C = np.zeros((n - 1, m - 1, 2, 2, 3))   # la normale à chaque coin de chaque case : la moyenne des cases voisines qui tournent peu
        P = np.zeros((n + 1, m + 1, 3)); P[1:-1, 1:-1] = C
        for i in (0, 1):
            for j in (0, 1):
                t = np.zeros_like(C)
                for di in (0, 1):
                    for dj in (0, 1): q = P[i + di:i + di + n - 1, j + dj:j + dj + m - 1]; t += q * ((q * C).sum(2, keepdims=True) > .64)
                s.C[:, :, i, j] = un(t)
        s.T = np.array([t for i in range(n - 1) for j in range(m - 1) for t in ((i * m + j, (i + 1) * m + j, (i + 1) * m + j + 1), (i * m + j, (i + 1) * m + j + 1, i * m + j + 1))]); p = G.reshape(-1, 3); s.T = s.T[np.linalg.norm(np.cross(p[s.T[:, 1]] - p[s.T[:, 0]], p[s.T[:, 2]] - p[s.T[:, 0]]), axis=1) > 1e-6]
    def coins(s): return s.G.reshape(-1, 3), np.stack(np.meshgrid(s.A, s.B, indexing="ij"), -1).reshape(-1, 2)
    def points(s, a, b):
        e = min(.03, s.l * .2), min(.03, s.h * .2); a, b = np.clip(a, e[0], s.l - e[0]), np.clip(b, e[1], s.h - e[1]); i, j = np.clip(np.searchsorted(s.A, a) - 1, 0, len(s.A) - 2), np.clip(np.searchsorted(s.B, b) - 1, 0, len(s.B) - 2); f, g = ((a - s.A[i]) / (s.A[i + 1] - s.A[i]))[:, None], ((b - s.B[j]) / (s.B[j + 1] - s.B[j]))[:, None]
        w = ((1 - f) * (1 - g), f * (1 - g), (1 - f) * g, f * g); G = s.G; return w[0] * G[i, j] + w[1] * G[i + 1, j] + w[2] * G[i, j + 1] + w[3] * G[i + 1, j + 1], un(w[0] * s.C[i, j, 0, 0] + w[1] * s.C[i, j, 1, 0] + w[2] * s.C[i, j, 0, 1] + w[3] * s.C[i, j, 1, 1]), .05
    def dedans(s, a, b): return None


class Bati(batiment.Maison):
    """une maison, ou n'importe quel ouvrage blanc"""
    def __init__(s, origine=(0, 0), sens=(1, 0), lieu=None): super().__init__(origine, sens); s.cartes, s.fin, s.lieu, s.fins, s.loins, s.pres = [], 0, np.array(origine if lieu is None else lieu, float), {}, [], False   # pres : ce qui suit ne compte que de près (le creux d'une porte, le dedans d'une terrasse)
    def tourner(s, d): d = np.asarray(d, float); return np.stack([s.e[0] * d[..., 0] - s.e[1] * d[..., 2], d[..., 1], s.e[1] * d[..., 0] + s.e[0] * d[..., 2]], -1)
    def _tri(s, P, N, C, cache=False): s.fins.setdefault("pleins", {})[len(s.pleins)] = s.fin; s.pleins.append((np.asarray(P, float), np.asarray(N, float), np.broadcast_to(np.asarray(C, float), (3, 3))))

    # ---- le blanc ----
    def plan(s, p, u, v, F, ton, trous=(), bords=None):
        """une face plate ; F : (largeur, hauteur), ou un polygone ; elle regarde du côté u x v"""
        F = np.array([(0, 0), (F[0], 0), F, (0, F[1])], float) if np.ndim(F) == 1 else np.array(F, float); F = F[::-1] if aire(F) < 0 else F
        s.cartes.append(Plan(s.poser(np.array(p, float)), s.tourner(u), s.tourner(v), F, trous, ton, s.fin, s.lieu, None if bords is None else [None if b is None else s.tourner(np.array(b, float)) for b in bords])); s.cartes[-1].pres = s.pres
    def grille(s, G, ton, sens=1): G = s.poser(np.array(G, float)); s.cartes.append(Grille(G if sens > 0 else G[:, ::-1], ton, s.fin, s.lieu)); s.cartes[-1].pres = s.pres
    def bloc(s, a, b, ton, sans=""):
        """une boîte blanche, d'un coin à l'autre ; sans : d derrière, f devant, s et S les deux bouts, h le haut, b le bas"""
        a, b = np.minimum(a, b).astype(float), np.maximum(a, b).astype(float); L, H, P = b - a
        if "f" not in sans: s.plan((a[0], a[1], b[2]), S, Y, (L, H), ton, bords=(-S, S, None, Y))
        if "d" not in sans: s.plan((b[0], a[1], a[2]), -S, Y, (L, H), ton, bords=(S, -S, None, Y))
        if "S" not in sans: s.plan((b[0], a[1], b[2]), -O, Y, (P, H), ton, bords=(O, -O, None, Y))
        if "s" not in sans: s.plan((a[0], a[1], a[2]), O, Y, (P, H), ton, bords=(-O, O, None, Y))
        if "h" not in sans: s.plan((a[0], b[1], b[2]), S, -O, (L, P), ton, bords=(-S, S, O, -O))
        if "b" not in sans: s.plan((a[0], a[1], a[2]), S, O, (L, P), ton)
    def ruban(s, L, vers, ton, sens=1): L = np.array(L, float); s.grille(np.stack([L, L + np.array(vers, float)], 1), ton, sens)   # une ligne tirée le long de « vers »

    # ---- les dessins ----
    def dessin(s, p, u, v, F, motif, tons, trous=(), grille=False, sort=.03):
        """un dessin de la planche, une seule fois sur toute la face (F : un polygone ou (largeur, hauteur)) ; de loin, un simple rectangle, sorti de « sort » mètres (le fond d'une porte revient au ras du mur)"""
        F = np.array([(0, 0), (F[0], 0), F, (0, F[1])], float) if np.ndim(F) == 1 else np.array(F, float); p, u, v = np.array(p, float), np.array(u, float), np.array(v, float); V, T = decouper(F[::-1] if aire(F) < 0 else F, trous); a = V.min(0); uv = motifs.place(motif, (V - a) / (V.max(0) - a)); Q = p + V[:, :1] * u + V[:, 1:] * v; n = un(np.cross(u, v)); tons = np.array(tons, float); K = np.repeat(s.allumer(p, tons)[None], 3, 0)
        for t in T: L = s.grilles if grille else s.dessins; s.fins.setdefault("grilles" if grille else "dessins", {})[len(L)] = s.fin or (0 if grille else 2); L.append((Q[t], np.array([n] * 3), uv[t], K))
        if not s.fin and not grille:
            b = V.max(0) - (0, .10 * (V.max(0) - a)[1] if len(F) > 5 else 0); R = np.array([a, (b[0], a[1]), b, (a[0], b[1])]); U = motifs.place(motif, np.array([(0, 0), (1, 0), (1, 1), (0, 1.)])); Q = p + n * sort + R[:, :1] * u + R[:, 1:] * v; s.loins += [(Q[t], np.array([n] * 3), U[t], K) for t in ([0, 1, 2], [0, 2, 3])]
    def allumer(s, p, tons):
        """le soir, une vitre sur trois est allumée ; toujours les mêmes"""
        if not SOIR or np.abs(tons[0] - VITRE).max() > 1e-6: return tons
        q = np.floor(s.poser(np.asarray(p, float)) * 3.).astype(int); return np.r_[[LAMPE], tons[1:]] if (q[0] * 73 + q[1] * 179 + q[2] * 283) % 97 < 34 else tons
    def carreler(s, p, u, v, F, motif, tons, grille=False, cale=(0, 0)):
        """un dessin qui se répète, à sa vraie taille"""
        L = s.grilles if grille else s.dessins; n = len(L); s.surface(p, u, v, F, tons, motif=motif, cache=False, grille=grille, cale=cale)
        for i in range(n, len(L)): s.fins.setdefault("grilles" if grille else "dessins", {})[i] = s.fin
    def piece(s, f, *a, **k):
        """une petite pièce de batiment.py (boite, poutre, tube, profil), sans découpe"""
        return getattr(batiment.Maison, f)(s, *a, **{"pas": 99., **k} if f in ("boite", "poutre", "profil") else k)

    def tri(s, quoi):
        """les triangles posés dans le pays : place, normale, couleur ou (uv, tons), de près seulement ?"""
        L = getattr(s, quoi); f = s.fins.get(quoi, {}); F = np.array([f.get(i, 0) for i in range(len(L))])
        P, N = np.array([q[0] for q in L]), np.array([q[1] for q in L]); return s.poser(P), s.tourner(N), [np.array([q[k] for q in L]) for k in range(2, len(L[0]))], F


def ecarter(L, pas=.015):
    """deux faces plates au même endroit, tournées du même côté (le bout d'un muret dans le mur d'une maison) : la carte graphique hésite entre les deux, et ça raye. La plus petite recule d'un centimètre et demi -> combien"""
    from scipy.spatial import cKDTree
    C = [c for b in L if not bouge(b) and getattr(b, "flot", None) is None for c in b.cartes if type(c) is Plan and min(c.l, c.h) > .06]; C.sort(key=lambda c: -c.l * c.h); N = np.array([c.n for c in C]); M = np.array([c.o + (c.a0[0] + c.l / 2) * c.u + (c.a0[1] + c.h / 2) * c.v for c in C]); r = np.array([np.hypot(c.l, c.h) / 2 for c in C]); paires = []
    for a, b in ((0, 1.5), (1.5, 4.), (4., 99.)):   # par taille, pour ne pas comparer chaque pot à chaque façade
        j = np.flatnonzero((r >= a) & (r < b)); petits = np.flatnonzero(r < b)
        if len(j): A = cKDTree(M[j]); V = A.query_ball_point(M[petits], r[petits] + min(b, r[j].max())); n = np.array([len(q) for q in V]); i, k = np.repeat(petits, n), j[np.concatenate([np.array(q, int) for q in V])]; q = (i != k) & ((N[i] * N[k]).sum(1) > .9995); i, k = i[q], k[q]; q = np.abs(((M[i] - M[k]) * N[k]).sum(1)) < .06; paires.append(np.c_[np.minimum(i, k), np.maximum(i, k)][q])
    rang = np.zeros(len(C), int); vus = {}
    for i, k in np.unique(np.concatenate(paires), axis=0):   # i : la plus grande
        c, d = C[i], C[k]; P = d.coins()[0] - c.o; x, y = P @ c.u - c.a0[0], P @ c.v - c.a0[1]; x0, x1, y0, y1 = max(x.min(), 0), min(x.max(), c.l), max(y.min(), 0), min(y.max(), c.h)
        if x1 - x0 < .03 or y1 - y0 < .03: continue
        a, b = (q.ravel() for q in np.meshgrid(x0 + (np.arange(9) + .5) / 9 * (x1 - x0), y0 + (np.arange(9) + .5) / 9 * (y1 - y0))); Q = c.o + (a + c.a0[0])[:, None] * c.u + (b + c.a0[1])[:, None] * c.v; e, f = (Q - d.o) @ d.u - d.a0[0], (Q - d.o) @ d.v - d.a0[1]; m = (np.abs((Q - d.o) @ d.n) < .008) & (e > 0) & (e < d.l) & (f > 0) & (f < d.h)
        for g, u, w in ((c, a, b), (d, e, f)): z = g.dedans(u, w); m &= True if z is None else z
        if m.any(): vus.setdefault(int(k), []).append(int(i))
    for k in sorted(vus): pris = {rang[i] for i in vus[k]}; rang[k] = next(n for n in range(len(pris) + 1) if n not in pris); C[k].o = C[k].o - C[k].n * pas * rang[k]
    return int((rang > 0).sum())


# ---- la lumière ----
def bouge(b): return getattr(b, "roue", None) is not None or getattr(b, "vent", None) is not None


def triangles(L):
    """tout ce qui est bâti, pour la scène : des triangles et leur couleur ; sans ce qui bouge (les ailes, les drapeaux) : leur ombre ne bougerait pas"""
    T, C = [], []
    for b in L:
        if bouge(b): continue
        for c in b.cartes: P = c.coins()[0][c.T]; T.append(P); C.append(np.broadcast_to(np.asarray(c.ton, float), (len(P), 3)))
        for q in ("pleins", "dessins"):
            if getattr(b, q): P, _, X, _ = b.tri(q); T.append(P); C.append(X[0].mean(1) if q == "pleins" else X[1][:, 0].mean(1))
    return np.concatenate(T).astype("f4"), np.concatenate(C).astype("f4")


def ecrans(L):
    """ce qui fait de l'ombre sans être dessiné plein : le toit de cannes d'une tonnelle ; l'ombre d'une canne serait plus fine que le grain de la lumière, elle ferait des taches"""
    Q = [np.asarray(q, float) for b in L for q in getattr(b, "ecrans", [])]; return np.array([q[[0, i, i + 1]] for q in Q for i in range(1, len(q) - 1)], "f4").reshape(-1, 3, 3)


def proprietaires(L):
    """à qui est chaque triangle de « triangles » : le numéro de sa carte, puis, pour les petites pièces, celui de sa maison après toutes les cartes -> les numéros, combien de cartes"""
    n = sum(len(b.cartes) for b in L); Q, i = [], 0
    for j, b in enumerate(L):
        if not bouge(b): Q += [np.full(len(c.T), i + a) for a, c in enumerate(b.cartes)] + [np.full(len(b.tri(q)[0]), n + j) for q in ("pleins", "dessins") if getattr(b, q)]
        i += len(b.cartes)
    return np.concatenate(Q), n


def garder_vus(L, V, n):
    """ce que la caméra a vu (grece_camera.py, « murs ») s'ajoute à ce que « regarder » a gardé -> combien de murs elle a rattrapés"""
    i = plus = 0
    for j, b in enumerate(L):
        v = V[i:i + len(b.cartes)]; i += len(b.cartes); b.vus = b.vus | v.any(0) | V[n + j]
        for c, w in zip(b.cartes, v): plus += int((w & ~c.vus).any()); c.vus = c.vus | w
    return plus


def regarder(L, scene, yeux, serres, route, loin=1500.):
    """ce qui se voit de la route -> c.vus et b.vus, un oui ou non par morceau. yeux : pour chaque morceau, des yeux (n, 3) le long de la route ; serres : les mêmes, tous les trois mètres, pour ce qui est proche ; route(x, z) : la distance à la route"""
    K = [c for b in L for c in b.cartes]; h = np.random.default_rng(5); m = 16; Q, N = np.zeros((len(K), m, 3)), np.zeros((len(K), 3)); vus = np.zeros((len(K), len(yeux)), bool)
    for i, c in enumerate(K): P = c.coins()[0][c.T]; e = np.cross(P[:, 1] - P[:, 0], P[:, 2] - P[:, 0]); a = np.linalg.norm(e, axis=1); j = h.choice(len(P), m, p=a / a.sum()); w = h.dirichlet([1, 1, 1], m); Q[i] = np.einsum("ij,ijk->ik", w, P[j]) + un(e[j]) * .04; N[i] = un(e.sum(0)) if type(c) is Plan else 0
    rond = (N == 0).all(1); pres = route(Q[:, 0, 0], Q[:, 0, 2])
    for q, E, port, essais, ceux in ((q, E, port, essais, ceux) for q in range(len(yeux)) for E, port, essais, ceux in ((yeux[q], loin, 3, pres < 1e9), (serres[q], 130., 5, pres < 110))):
        E = E[h.permutation(len(E))]
        for o in range(0, len(E), 16):
            Y_ = E[o:o + 16]; k = np.flatnonzero(~vus[:, q] & ceux)
            if not len(k): break
            d = Y_[None] - Q[k, 0][:, None]; i, j = np.nonzero((np.linalg.norm(d, axis=2) < port) & (((d * N[k][:, None]).sum(2) > 0) | rond[k][:, None])); i = k[i]
            for r in range(essais):
                w = ~vus[i, q]; i, j = i[w], j[w]
                if not len(i): break
                v = Q[i, (j + o + r * 5) % m] - Y_[j]; l = np.linalg.norm(v, axis=1); vus[i[scene.S.run(Y_[j].astype("f4"), (v / l[:, None]).astype("f4"), query="DISTANCE") > l - np.maximum(.08, .002 * l)], q] = True
    i = 0
    for b in L:
        n = len(b.cartes); b.vus = vus[i:i + n].any(0) if n else np.array([np.hypot(E[:, 0] - b.lieu[0], E[:, 2] - b.lieu[1]).min() < 560 for E in yeux])
        for c, v in zip(b.cartes, vus[i:i + n]): c.vus = v
        i += n
    return vus.any(1).mean()


def serrer(L, distance, force=1.):
    """la place de chaque carte dans l'image ; distance(x, z) : jusqu'à la route"""
    K = [c for b in L for c in b.cartes]; M = np.array([c.coins()[0].mean(0) for c in K]); d = distance(M[:, 0], M[:, 2]); D = np.interp(d, [5, 12, 22, 40, 75, 140, 300], [10.5, 8.5, 5.5, 3.4, 2.2, 1.5, 1.])
    while True:
        T = [(pair(c.l * e * force + 1), pair(c.h * e * force + 1)) if getattr(c, "vus", np.True_).any() else (2, 2) for c, e in zip(K, D)]; T = [(min(a, TAILLE), min(b, TAILLE)) for a, b in T]; x = y = rang = 0
        for i in sorted(range(len(K)), key=lambda i: (-T[i][1], -T[i][0])):
            a, b = T[i]
            if x + a > TAILLE: x, y, rang = 0, y + rang, 0
            K[i].nx, K[i].ny, K[i].x, K[i].y = a, b, x, y; x += a; rang = max(rang, b)
        if y + rang <= TAILLE: return K, (y + rang) / TAILLE, force
        force *= max(.6, min(.97, np.sqrt(TAILLE / (y + rang))))


def cuire(L, scene, distance, rayons=40):
    """la lumière de toutes les cartes -> l'image (1 = un mur blanc en plein soleil), et ce qu'elle occupe"""
    K, plein, force = serrer(L, distance); P, N, E, ou = [], [], [], []; I = np.zeros((TAILLE, TAILLE, 3), "f4"); vu = np.ones((TAILLE, TAILLE), bool)
    for c in K:
        i, j = np.meshgrid(np.arange(c.nx), np.arange(c.ny)); a, b = i.ravel() / (c.nx - 1) * c.l, j.ravel() / (c.ny - 1) * c.h; k = c.dedans(a, b); x, y = c.x + i.ravel(), c.y + j.ravel()
        if k is not None:
            if not k.any(): k[:] = True
            vu[y[~k], x[~k]] = False; a, b, x, y = a[k], b[k], x[k], y[k]
        p, n, e = c.points(a, b); P.append(p + n * e); N.append(n); ou.append(np.c_[y, x])
    P, N, ou = np.concatenate(P), np.concatenate(N), np.concatenate(ou); A, B = scene.clarte(P, N, rayons, 8, .02, separe=True); J = np.zeros_like(I); i, j = ou.T; I[i, j], J[i, j] = A, B
    for c in K:   # hors de la face (l'arrondi d'une voûte, le trou d'une porte) : la lumière du plus proche ; et le ciel, lissé d'un point de l'image à l'autre
        z = np.s_[c.y:c.y + c.ny, c.x:c.x + c.nx]
        if not c.droit:
            m = vu[z]
            if not m.all(): q = ndimage.distance_transform_edt(~m, return_distances=False, return_indices=True); I[z], J[z] = I[z][q[0], q[1]], J[z][q[0], q[1]]
        if min(c.nx, c.ny) > 3: I[z] = ndimage.gaussian_filter(I[z], (1., 1., 0), mode="nearest")
    I = ton(I + J).astype("f4"); plat = np.abs(N[:, 1]) > .7; a, b = np.where(plat, P[:, 0], P[:, 0] + P[:, 2]), np.where(plat, P[:, 2], P[:, 1] * 1.6)   # la chaux passée au pinceau : à peine quelques nuances
    I[i, j] *= (1 + .010 * bruit(a, b, 1.7, 91) + .006 * bruit(a, b, .5, 92))[:, None]; return I, dict(cartes=len(K), rempli=round(float(plein), 2), serre=round(float(force), 2), points=len(P))


def uv(c, q): return np.c_[c.x + .5 + q[:, 0] / max(c.l, 1e-9) * (c.nx - 1), c.y + .5 + q[:, 1] / max(c.h, 1e-9) * (c.ny - 1)] / TAILLE


def aux_coins(scene, P, N, rayons=24):
    """la lumière aux coins de triangles (n, 3, 3), prise un peu vers leur milieu"""
    d = P.mean(1, keepdims=True) - P; Q = P + d * np.clip(.12 / np.maximum(np.linalg.norm(d, axis=2, keepdims=True), 1e-6), .04, .5); K = np.round(np.concatenate([Q, N], 2).reshape(-1, 6) * 100).astype(np.int64); _, u, w = np.unique(K, axis=0, return_index=True, return_inverse=True)
    return ton(scene.clarte(Q.reshape(-1, 3)[u] + N.reshape(-1, 3)[u] * .03, N.reshape(-1, 3)[u], rayons, 6, .03)[0])[w.ravel()].reshape(-1, 3, 3)


def eclairer(L, scene):
    """la lumière des petites pièces et des dessins, rangée dans chaque maison (b.lum)"""
    for q in ("pleins", "dessins", "grilles", "loins"):
        B = [b for b in L if getattr(b, q) and getattr(b, "roue", None) is None]   # les ailes s'éclairent dans le jeu, en tournant
        if not B: continue
        X = [b.tri(q) for b in B]; E = aux_coins(scene, np.concatenate([x[0] for x in X]), np.concatenate([x[1] for x in X])); i = 0
        for b, x in zip(B, X): b.__dict__.setdefault("lum", {})[q] = E[i:i + len(x[0])]; i += len(x[0])


# ---- dans le paquet du jeu ----
def lire(I, U):
    """l'image de la lumière en ces points, comme la carte graphique la lit"""
    x, y = U[..., 0] * TAILLE - .5, U[..., 1] * TAILLE - .5; return np.stack([ndimage.map_coordinates(I[..., k], [y, x], order=1, mode="nearest") for k in range(3)], -1)


def aretes(T, C, gros=.45):
    """les arêtes à lisser : T des triangles (n, 3, 3), C la couleur vue à chaque coin (n, 3, 3) ; comme emballage.aretes, avec une couleur à chaque bout"""
    _, I = np.unique(np.round(T.reshape(-1, 3) * 200).astype(np.int64), axis=0, return_inverse=True); I = I.reshape(-1, 3); V = np.zeros((I.max() + 1, 3)); V[I.ravel()] = T.reshape(-1, 3); k = (I[:, 0] != I[:, 1]) & (I[:, 1] != I[:, 2]) & (I[:, 0] != I[:, 2]); I, C = I[k], C[k]; n = len(I)
    t = np.tile(np.arange(n), 3); e = np.repeat(np.arange(3), n); a, b, c = (I[t, (e + j) % 3] for j in range(3)); cle = np.minimum(a, b).astype(np.int64) * len(V) + np.maximum(a, b); o = np.argsort(cle, kind="stable"); _, d, m = np.unique(cle[o], return_index=True, return_counts=True); d, m = d[m < 3], m[m < 3]; f, g = o[d], np.where(m == 2, o[np.minimum(d + 1, len(o) - 1)], o[d])
    p, q = V[a[f]], V[b[f]]; long = np.linalg.norm(q - p, axis=1); x = un(q - p)
    def face(h): w = V[c[h]] - p; u = un(w - x * (w * x).sum(1)[:, None]); return u, np.cross(x, u)
    def bouts(h, A, B): z = a[h] == A; ca, cb = C[t[h], e[h]], C[t[h], (e[h] + 1) % 3]; return np.where(z[:, None], ca, cb), np.where(z[:, None], cb, ca)
    (u, N), (v, M) = face(f), face(g); deux = m == 2; M = -M; v = np.where(deux[:, None], v, u); s = -(u + v); garde = (deux | (long > gros)) & ~(deux & ((N * M).sum(1) > .996)) & (np.linalg.norm(s, axis=1) > 1e-3); s = un(s); z = deux & ((N * s).sum(1) < 0); N[z] *= -1; M[z] *= -1
    fa, fb = bouts(f, a[f], b[f]); ga, gb = bouts(g, a[f], b[f]); f, g, p, q, N, M, s, fa, fb, ga, gb, long = (y[garde] for y in (f, g, p, q, N, M, s, fa, fb, ga, gb, long)); r4 = lambda y: np.repeat(y, 4, 0); sg = lambda y: np.c_[r4(np.round(y * 127)), np.zeros(len(y) * 4)].astype("i1"); k = np.arange(len(p))[:, None] * 4
    deux_bouts = lambda A, B: np.stack([A, A, B, B], 1).reshape(-1, 3) * 255; o = emballage.octets
    return {"position": r4(p), "aB": r4(q), "aN": sg(N), "aM": sg(M), "aO": sg(s), "aC": o(np.c_[deux_bouts(fa, fb), np.tile(np.arange(4), len(p))]), "aD": o(np.c_[deux_bouts(ga, gb), np.zeros(len(p) * 4)])}, np.concatenate([k + [0, 1, 2], k + [2, 1, 3]]), long


def contours(A, yeux, passages, bas, haut, scene):
    """ces arêtes (A, faite par aretes), coupées à ce qui s'en voit de la route : le bord de quelque chose (une seule de leurs deux faces regarde l'œil, à deux degrés près, l'œil est entre bas et haut mètres), et derrière ce bord, plus loin, autre chose.
    Une arête cachée par un mur, ou posée dans le même plan que lui, ferait un trait fin en travers. Plus de la moitié s'en va. passages : les yeux près d'un changement de morceau ; là, les deux morceaux doivent choisir les mêmes traits"""
    P, Q = A["position"][::4].astype("f4"), A["aB"][::4].astype("f4"); M, long = (P + Q) / 2, np.linalg.norm(Q - P, axis=1); N1, N2, S_ = (A[k][::4, :3].astype("f4") / 127 for k in ("aN", "aM", "aO")); E = yeux.astype("f4"); O_ = E.mean(0); M, E0 = M - O_, E - O_; e2 = (E0 ** 2).sum(1); K = 24; choix = np.zeros((len(P), K), np.int32); bon = np.zeros((len(P), K), bool); lu = np.flatnonzero(passages)
    def repartis(m, n):   # n yeux de cette liste, bien répartis le long de la route
        c = m.cumsum(1, dtype=np.int32); t = c[:, -1:]; return np.stack([(c > np.floor((j + .5) / n * t)).argmax(1) for j in range(n)], 1)
    for i in range(0, len(P), 6144):
        q = slice(i, i + 6144); p = M[q]; d = np.sqrt(np.maximum((p ** 2).sum(1)[:, None] + e2 - 2 * p @ E0.T, 1e-3)); e = d * .035; u, v = (n[q] @ E0.T - (n[q] * p).sum(1)[:, None] for n in (N1, N2)); m = (((u > -e) & (v < e)) | ((u < e) & (v > -e))) & (d > bas) & (d < haut + long[q][:, None] / 2)
        r = np.where(m, 1 / d, 0); c = np.c_[np.argpartition(-r, 3, 1)[:, :4], repartis(m, 12), lu[repartis(m[:, lu], 8)] if len(lu) else repartis(m, 8)]; choix[q] = c; bon[q] = np.take_along_axis(m, c, 1)   # les quatre yeux les plus proches, douze répartis, huit au passage d'un morceau à l'autre
    k = np.flatnonzero(bon.any(1)); n = np.clip(np.ceil(long[k] / .35), 4, 40).astype(int); J = np.repeat(k, n); deb = np.r_[0, np.cumsum(n)]; t = (np.arange(len(J)) - np.repeat(deb[:-1], n) + .5) / np.repeat(n, n); X = P[J] + (Q[J] - P[J]) * t[:, None].astype("f4"); T = un(Q - P)[J]; vu = np.zeros(len(J), bool); dehors, fond = (.03, .025) if haut < 300 else (.15, .12)
    for c in range(K):
        w = np.flatnonzero(~vu & bon[J, c]); oeil = E[choix[J[w], c]]; D = X[w] - oeil; r = np.linalg.norm(D, axis=1); s = np.cross(D, T[w]); s /= np.maximum(np.linalg.norm(s, axis=1, keepdims=True), 1e-6); s *= np.where((s * S_[J[w]]).sum(1) < 0, -1, 1)[:, None]; D = X[w] + s * dehors - oeil; l = np.linalg.norm(D, axis=1); D /= l[:, None]
        vu[w] = scene.S.run(np.ascontiguousarray(oeil, "f4"), np.ascontiguousarray(D, "f4"), query="DISTANCE") > l + fond
    bout = np.zeros(len(J), bool); bout[deb[:-1]] = True; avant = np.r_[False, vu[:-1]] & ~bout; apres = np.r_[vu[1:], False] & ~np.r_[bout[1:], True]; vu |= avant & apres; avant = np.r_[False, vu[:-1]] & ~bout; apres = np.r_[vu[1:], False] & ~np.r_[bout[1:], True]   # un seul point caché entre deux points vus : du bruit
    a, b = np.flatnonzero(vu & ~avant), np.flatnonzero(vu & ~apres); i = J[a]; pas = 1 / np.repeat(n, n); ta, tb = t[a] - pas[a] / 2, t[b] + pas[b] / 2; ta[ta < 1e-6], tb[tb > 1 - 1e-6] = 0, 1; W = np.stack([ta, ta, tb, tb], 1).reshape(-1, 1); I = (i[:, None] * 4 + np.arange(4)).ravel(); R = {q: A[q][I] for q in A}; Pa, Pb = A["position"][I], A["aB"][I]; ta, tb = np.repeat(ta, 4)[:, None], np.repeat(tb, 4)[:, None]; R["position"], R["aB"] = Pa + (Pb - Pa) * ta, Pa + (Pb - Pa) * tb
    for q in ("aC", "aD"): c = A[q].reshape(-1, 4, A[q].shape[1])[i].astype("f4"); c = np.repeat(c[:, :1, :3], 4, 1), np.repeat(c[:, 2:3, :3], 4, 1); R[q] = R[q].copy(); R[q][:, :3] = np.clip(np.round((c[0] + (c[1] - c[0]) * W.reshape(-1, 4, 1)).reshape(-1, 3)), 0, 255)
    return R


LOD = 150.   # en deçà, la version fine ; au-delà, la simple (code/monde/grece.js, listerBloc)
PRES, LOIN = 1e5 + LOD, lambda m=0: -(LOD + 1000 * m)   # comment le paquet le dit ; m : au-delà, plus rien
PORTEE = {"fin": 125., "toujours": 520., "flot": 420., "grilles": 170., "aretine": 46.}


def ouvert(c, t, scene):
    """voit-on quelque chose à travers ce trou, l'air ou un mur à plus de 1,2 m ? Une arche, l'ouverture d'un clocher : il reste, même de loin"""
    if np.prod(np.ptp(t, axis=0)) < .7: return False
    m = t.min(0) + np.array([(.2, .3), (.8, .3), (.5, .12), (.2, .6), (.8, .6)]) * np.ptp(t, axis=0)   # cinq rayons : une cloche pend au milieu
    return (scene.S.run((c.o + c.u * m[:, :1] + c.v * m[:, 1:] + c.n * .02).astype("f4"), np.tile(-c.n, (5, 1)).astype("f4"), query="DISTANCE") > 1.2).sum() > 2


def moins(F):
    """un tour en deux fois moins de points : les coins, et le début et la fin de chaque arrondi, restent"""
    if len(F) < 10: return F
    a, b = F - np.roll(F, 1, 0), np.roll(F, -1, 0) - F; m, n = np.hypot(*a.T), np.hypot(*b.T); coin = ((a * b).sum(1) < .8 * m * n) | (m > 2 * n) | (n > 2 * m); garde, k = coin.copy(), 0; d = int(coin.argmax())
    for i in range(len(F)): j = (d + i) % len(F); k = 0 if coin[j] else k + 1; garde[j] |= k > 0 and k % 2 == 0
    return F[garde]


def alleger(c, scene):
    """une carte vue de loin : sans ses trous (sauf ceux où l'on voit au travers), une courbe en deux fois moins de facettes -> points, place dans l'image, triangles ; None : elle ne compte plus"""
    if c.pres or c.fin or c.l * c.h < .45: return None
    if type(c) is Plan:
        if not c.trous and len(c.F) < 10: return *c.coins(), c.T
        V, T = decouper(moins(c.F), [moins(q) for q in c.trous if ouvert(c, q, scene)]); return c.o + V[:, :1] * c.u + V[:, 1:] * c.v, V - c.a0, T
    moitie = lambda n: np.arange(n) if n < 8 else np.unique(np.r_[np.arange(0, n, 2), n - 1]); i, j = moitie(len(c.A)), moitie(len(c.B)); n, m = len(i), len(j); G = c.G[np.ix_(i, j)]
    return G.reshape(-1, 3), np.stack(np.meshgrid(c.A[i], c.B[j], indexing="ij"), -1).reshape(-1, 2), np.array([t for a in range(n - 1) for b in range(m - 1) for t in ((a * m + b, (a + 1) * m + b, (a + 1) * m + b + 1), (a * m + b, (a + 1) * m + b + 1, a * m + b + 1))])


def tourniquet(paquet, b):
    """la roue d'un moulin : ses triangles tournés vers l'extérieur, leur normale, le milieu et l'axe de la roue ; et ses arêtes, de près"""
    o = emballage.octets; P, N, X, _ = b.tri("pleins"); n = len(P); envers = (np.cross(P[:, 1] - P[:, 0], P[:, 2] - P[:, 0]) * N[:, 0]).sum(1) < 0; F = np.zeros((n, 3, 4))
    for i, q in enumerate(b.fils):
        if type(q) is tuple: F[i] = np.c_[q[1], [q[0]] * 3]
    P, F = (np.where(envers[:, None, None], q[:, ::-1], q) for q in (P, F)); C = X[0]; m, d = b.roue; a = float(np.hypot(*m[[0, 2]]) % 1) * 6.283; fixe = lambda k: {"aMoyeu": np.tile(m, (k, 1)), "aAxe": np.tile(np.r_[d, a], (k, 1))}; ici = lambda k: np.broadcast_to(b.lieu, (k, 2)); r = lambda q: q.reshape(-1, q.shape[-1])
    A = {"position": P, "pigment": np.concatenate([o(C * 255), np.full((n, 3, 1), 255, "u1")], 2), "aN": np.concatenate([np.round(N * 127), np.zeros((n, 3, 1))], 2).astype("i1"), "aFil": F}; A, J = souder(A); paquet.maille("ailes", -1, {**A, **fixe(len(A["position"]))}, J, 560., case=ici(np.size(J) // 3))
    k = (F[:, 0, 3] == 0) | (F[:, 0, 3] > .04); A, J, long = aretes(P[k], np.broadcast_to(C[k], P[k].shape)); paquet.maille("lisseRoue", 21, {**A, **fixe(len(A["position"]))}, J, 85., case=ici(np.size(J) // 3))


def emballer(paquet, L, I):
    """les maisons L dans le paquet, éclairées par l'image I ; seulement ce qui se voit de ce morceau"""
    o = emballage.octets; G, Ar = {}, {"pres": ([], []), "loin": ([], [])}; q16 = lambda U: np.round(U * 65535).astype("u2"); morceau = paquet.k
    def ajouter(nom, lot, A, lieu): G.setdefault((nom, lot), []).append((A, lieu))
    def arete(lot, P, C): Ar[lot][0].append(P); Ar[lot][1].append(np.clip(C, 0, 1))
    flots, bords, eau = [], ([], []), []   # les barques ; leurs arêtes ; ce que l'eau reflète
    def refleter(P, C, flot=(0, 0, 99)): eau.append((P * [1, -1, 1], np.clip(C, 0, 1), np.tile(np.array(flot, "f4"), (len(P), 3, 1))))
    for b in L:
        if getattr(b, "roue", None) is not None: tourniquet(paquet, b); continue
        if getattr(b, "vent", None) is not None:   # un drapeau : sa direction, la place de chaque coin depuis le mât, sa longueur
            P, _, X, _ = b.tri("dessins"); E = b.lum["dessins"]; C = np.clip(X[1] * E[:, :, None], 0, 1); s = (P[..., [0, 2]] - b.o) @ b.e; J = np.arange(P.shape[0] * 3).reshape(-1, 3); r = lambda a: a.reshape(-1, a.shape[-1])
            paquet.maille("drapeau", -1, {"position": r(P), "uv": r(X[0]), "tonA": r(o(C[:, :, 0] * 255)), "tonB": r(o(C[:, :, 1] * 255)), "tonC": r(o(C[:, :, 2] * 255)), "aVent": np.c_[np.tile(b.e, (s.size, 1)), s.ravel(), np.full(s.size, b.vent)]}, J, 520., case=np.broadcast_to(b.lieu, (len(P), 2))); continue
        if getattr(b, "flot", None) is not None:   # une barque
            P, _, X, _ = b.tri("pleins"); C = np.clip(X[0] * b.lum["pleins"], 0, 1); f = np.tile(np.array(b.flot, "f4"), (len(P), 3, 1)); ajouter("barques", "flot", {"position": P, "pigment": np.concatenate([o(C * 255), np.full((*C.shape[:2], 1), 255, "u1")], 2), "aFlot": f}, b.lieu); bords[0].append(P); bords[1].append(C); flots.append(b.flot); refleter(P, C, b.flot); continue
        if getattr(b, "reflet", False):
            for c in b.cartes:
                s = alleger(c, paquet.scene.socle)
                if s is not None: P, q, T = s; refleter(P[T], np.broadcast_to(lire(I, uv(c, q)[T]) * np.asarray(c.ton), (len(T), 3, 3)))
            for q in ("loins", "dessins")[:1 if b.loins else 2]:
                if getattr(b, q): P, N, X, _ = b.tri(q); refleter(P + N * .02, np.repeat(X[1][:, :, 1:2] * b.lum[q][:, :, None], 1, 2)[:, :, 0])
    for b in L:
        if bouge(b): continue
        for c in b.cartes:
            if not c.vus[morceau]: continue
            ton_ = np.asarray(c.ton); P, q = c.coins(); U = uv(c, q); ajouter("blanc", "fin" if c.fin else "pres", (P, q16(U), np.broadcast_to(o(ton_ * 255), (len(P), 3)), c.T), c.lieu); arete("pres", P[c.T], lire(I, U[c.T]) * ton_); s = alleger(c, paquet.scene.socle)
            if s is not None: P, q, T = s; U = uv(c, q); ajouter("blanc", "loin", (P, q16(U), np.broadcast_to(o(ton_ * 255), (len(P), 3)), T), c.lieu); arete("loin", P[T], lire(I, U[T]) * ton_)
        for q in ("pleins", "dessins", "grilles", "loins"):
            if not getattr(b, q): continue
            P, _, X, F = b.tri(q); E = b.lum[q]
            for f in (0, 1, 2):
                k = F == f
                if not k.any(): continue
                lot = "loin" if q == "loins" else ("toujours", "fin", "pres")[f]
                if q == "pleins": C = np.clip(X[0][k] * E[k], 0, 1); ajouter("troncs", lot, {"position": P[k], "pigment": np.concatenate([o(C * 255), np.full((*C.shape[:2], 1), 255, "u1")], 2)}, b.lieu); arete("pres", P[k], C)
                else: C = np.clip(X[1][k] * E[k][:, :, None], 0, 1); C[:, :, 0] = np.where((np.abs(X[1][k][:, :, 0] - LAMPE) < 1e-6).all(2, keepdims=True), LAMPE, C[:, :, 0]) if SOIR else C[:, :, 0]; ajouter("dessins" if q == "loins" else q, lot, {"position": P[k], "uv": X[0][k], "tonA": o(C[:, :, 0] * 255), "tonB": o(C[:, :, 1] * 255), "tonC": o(C[:, :, 2] * 255)}, b.lieu)
                if q == "dessins" and f != 1 and not getattr(b, "sobre", False): arete("pres", P[k], C[:, :, 1])
    for (nom, lot), M in sorted(G.items()):
        portee = PORTEE["grilles"] if nom == "grilles" else PRES if lot == "pres" else LOIN(0 if nom == "blanc" else 760) if lot == "loin" else PORTEE[lot]; plus = dict(lod=lot in ("pres", "loin"))
        if nom == "blanc":
            n = np.cumsum([0] + [len(A[0]) for A, _ in M]); paquet.maille(nom, -1, {"position": np.concatenate([A[0] for A, _ in M]), "uv": np.concatenate([A[1] for A, _ in M]), "aTon": np.concatenate([A[2] for A, _ in M])}, np.concatenate([A[3] + i for (A, _), i in zip(M, n)]), portee, case=np.concatenate([np.broadcast_to(l, (len(A[3]), 2)) for A, l in M]), **plus)
        elif nom == "barques": A, J = souder({k: np.concatenate([A[k] for A, _ in M]) for k in M[0][0]}); paquet.maille(nom, -1, A, J, 420., case=np.concatenate([np.broadcast_to(l, (len(A["position"]), 2)) for A, l in M]))
        else: A, J = souder({k: np.concatenate([A[k] for A, _ in M]) for k in M[0][0]}); paquet.maille(nom, 21 if nom == "grilles" else -1, A, J, portee, case=np.concatenate([np.broadcast_to(l, (len(A["position"]), 2)) for A, l in M]), **plus)
    if eau: P, C, f = (np.concatenate(q) for q in zip(*eau)); A, J = souder({"position": P.astype("f4"), "pigment": np.concatenate([o(C * 255), np.full((*C.shape[:2], 1), 255, "u1")], 2), "aFlot": f}); paquet.maille("reflet", 11, A, J, 260.)
    if flots:
        A, J, long = aretes(np.concatenate(bords[0]), np.concatenate(bords[1])); m = (A["position"] + A["aB"]) / 2; F = np.array(flots, "f4"); A["aFlot"] = F[np.linalg.norm(m[:, None, [0, 2]] - F[None, :, :2], axis=2).argmin(1)]; k = np.flatnonzero(long > .12); B = {n: v.reshape(len(long), 4, -1)[k].reshape(-1, *v.shape[1:]) for n, v in A.items()}; z = np.arange(len(k))[:, None] * 4; paquet.maille("lisseBarque", 21, B, np.concatenate([z + [0, 1, 2], z + [2, 1, 3]]), 120.)
    for lot, (T, C) in Ar.items():
        if not T: continue
        A, J, long = aretes(np.concatenate(T), np.concatenate(C)); m = (A["position"][::4] + A["aB"][::4]) / 2; pres = paquet.R.arbre.query(m[:, [0, 2]])[0]
        for k, d, l in ((long > .9, PRES, True), ((long <= .9) & (long > .2) & (pres < 50), PORTEE["aretine"], False)) if lot == "pres" else ((long > 1.2, LOIN(430), True),):
            if not k.any(): continue
            B = contours({n: v.reshape(len(k), 4, -1)[k].reshape(-1, *v.shape[1:]) for n, v in A.items()}, paquet.yeux, paquet.passages, *((LOD - 40, 480) if lot == "loin" else (0, LOD + 40) if l else (0, PORTEE["aretine"] + 30)), paquet.scene); z = np.arange(len(B["position"]) // 4)[:, None] * 4
            if len(z): paquet.maille("lisseBlanc", 21, B, np.concatenate([z + [0, 1, 2], z + [2, 1, 3]]), d, lod=l)
