"""Bâtir l'île : des murs blancs percés, des voûtes, des coupoles, des marches, dans le repère de chaque maison (s le long de la façade, y vers le haut, o vers dehors) ; puis la lumière.
Chaque face blanche est une « carte » : un rectangle de clarte.webp, l'image de la lumière reçue, jusqu'à dix points par mètre près de la route, moins au loin. Les petites pièces (pots, bois, cordages) et les dessins
(portes, volets) gardent la leur à leurs coins, comme dans batiment.py. fin : 0, toujours dessiné ; 1, de près seulement."""
import cv2, numpy as np, mapbox_earcut
from scipy import ndimage
from scipy.spatial import cKDTree
import batiment, emballage, grece_lumiere, grece_motifs, motifs
from batiment import O, S, Y, souder
from grece_lumiere import HEURE, ton
from grece_trace import bruit

TAILLE = 2048   # le côté de clarte.webp
RECUL = .015   # voir ecarter
VITRE, LAMPE, FLAMME = np.array((.11, .19, .28)), np.array((1., .80, .46)), np.array((1., .905, .64))   # une vitre ; la même, quand quelqu'un a allumé ; celle d'une lanterne
allume = lambda C: (np.abs(C - LAMPE) < 1e-6).all(-1, keepdims=True) | (np.abs(C - FLAMME) < 1e-6).all(-1, keepdims=True)   # ce qui brille tout seul
un = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
pair = lambda n: int(max(2, np.ceil(n / 2) * 2))
aire = lambda F: (F[:, 0] * np.roll(F[:, 1], -1) - F[:, 1] * np.roll(F[:, 0], -1)).sum() / 2


def decouper(F, trous=()):
    """les triangles d'un polygone percé -> points, numéros (dans le sens inverse des aiguilles)"""
    R = [np.asarray(q, float) for q in (F, *trous)]; V = np.concatenate(R); T = mapbox_earcut.triangulate_float64(V, np.cumsum([len(q) for q in R]).astype("u4")).reshape(-1, 3).astype(int)
    a, b, c = (V[T[:, i]] for i in range(3)); p, q = b - a, c - a; s = p[:, 0] * q[:, 1] - p[:, 1] * q[:, 0]; T = np.where((s < 0)[:, None], T[:, ::-1], T); return V, recoudre(V, T[np.abs(s) > 1e-9])


def recoudre(V, T):
    """le découpage saute parfois un coin (deux fenêtres à la même hauteur : un seul grand côté sous les deux) : il s'y ouvrirait une fente d'un point, et on y verrait un bord. Un triangle qui a un coin sur un de ses côtés se coupe là"""
    while True:
        a = V[T]; d = V[np.roll(T, -1, 1)] - a; l = np.maximum(np.hypot(d[..., 0], d[..., 1]), 1e-9)[..., None]; w = V[None, None] - a[:, :, None]; t = (w * d[:, :, None]).sum(-1) / l; m = (np.abs(w[..., 0] * d[:, :, None, 1] - w[..., 1] * d[:, :, None, 0]) < 1e-4 * l) & (t > 1e-3) & (l - t > 1e-3); q = m.reshape(len(T), -1); n = np.flatnonzero(q.any(1))
        if not len(n): return T
        j, k = np.divmod(q[n].argmax(1), len(V)); A, B, C = T[n, j], T[n, (j + 1) % 3], T[n, (j + 2) % 3]; T = np.r_[np.delete(T, n, 0), np.c_[A, k, C], np.c_[k, B, C]]


class Plan:
    """une face plate : o l'origine, u et v ses directions (u x v sort du mur), dans le pays"""
    def __init__(s, o, u, v, F, trous, ton, fin, lieu, bords): s.a0 = F.min(0); s.l, s.h = F.max(0) - s.a0; s.o, s.u, s.v, s.n = o, u, v, un(np.cross(u, v)); s.V, s.T = decouper(F, trous); s.trous = [np.asarray(t, float) for t in trous]; s.F = F; s.droit = len(F) == 4 and not len(trous) and abs(abs(aire(F)) - s.l * s.h) < 1e-6; s.ton, s.fin, s.lieu, s.bords = ton, fin, lieu, bords
    def coins(s): return s.o + s.V[:, :1] * s.u + s.V[:, 1:] * s.v, s.V - s.a0
    def points(s, a, b, net=.03):
        e = min(net, s.l * .2), min(net, s.h * .2); q = s.a0[0] + np.clip(a, e[0], s.l - e[0]), s.a0[1] + np.clip(b, e[1], s.h - e[1]); N = np.broadcast_to(s.n, (len(a), 3)).copy()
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
    """une surface courbe ou pliée : une grille de points (n, m, 3) dans le pays ; ce qui tourne de moins de 50 degrés est rond ; bords : l'autre face, le long du premier et du dernier côté, comme pour une face plate"""
    def __init__(s, G, ton, fin, lieu, bords=(None, None)):
        s.G, s.bords = G, bords; d = lambda x, k: np.r_[0, np.cumsum(np.maximum(np.linalg.norm(np.diff(x, axis=k), axis=2).max(1 - k), 1e-3))]; s.A, s.B = d(G, 0), d(G, 1); s.l, s.h = s.A[-1], s.B[-1]; n, m = G.shape[:2]; s.ton, s.fin, s.lieu, s.droit = ton, fin, lieu, True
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
    def points(s, a, b, net=.03):
        e = min(net, s.l * .2), min(net, s.h * .2); aux_bords = b < 1e-6, b > s.h - 1e-6; a, b = np.clip(a, e[0], s.l - e[0]), np.clip(b, e[1], s.h - e[1]); i, j = np.clip(np.searchsorted(s.A, a) - 1, 0, len(s.A) - 2), np.clip(np.searchsorted(s.B, b) - 1, 0, len(s.B) - 2); f, g = ((a - s.A[i]) / (s.A[i + 1] - s.A[i]))[:, None], ((b - s.B[j]) / (s.B[j + 1] - s.B[j]))[:, None]
        w = ((1 - f) * (1 - g), f * (1 - g), (1 - f) * g, f * g); G = s.G; N = un(w[0] * s.C[i, j, 0, 0] + w[1] * s.C[i, j, 1, 0] + w[2] * s.C[i, j, 0, 1] + w[3] * s.C[i, j, 1, 1])
        for k, n in zip(aux_bords, s.bords):
            if n is not None: N[k] += n * .75
        return w[0] * G[i, j] + w[1] * G[i + 1, j] + w[2] * G[i, j + 1] + w[3] * G[i + 1, j + 1], un(N), .05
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
    def grille(s, G, ton, sens=1, bord=None):
        """bord : l'autre face, le long du premier côté ; l'arête y est ronde"""
        G = s.poser(np.array(G, float)); n = None if bord is None else s.tourner(bord); s.cartes.append(Grille(G if sens > 0 else G[:, ::-1], ton, s.fin, s.lieu, (n, None) if sens > 0 else (None, n))); s.cartes[-1].pres = s.pres
    def bloc(s, a, b, ton, sans=""):
        """une boîte blanche, d'un coin à l'autre ; sans : d derrière, f devant, s et S les deux bouts, h le haut, b le bas"""
        a, b = np.minimum(a, b).astype(float), np.maximum(a, b).astype(float); L, H, P = b - a
        if "f" not in sans: s.plan((a[0], a[1], b[2]), S, Y, (L, H), ton, bords=(-S, S, None, Y))
        if "d" not in sans: s.plan((b[0], a[1], a[2]), -S, Y, (L, H), ton, bords=(S, -S, None, Y))
        if "S" not in sans: s.plan((b[0], a[1], b[2]), -O, Y, (P, H), ton, bords=(O, -O, None, Y))
        if "s" not in sans: s.plan((a[0], a[1], a[2]), O, Y, (P, H), ton, bords=(-O, O, None, Y))
        if "h" not in sans: s.plan((a[0], b[1], b[2]), S, -O, (L, P), ton, bords=(-S, S, O, -O))
        if "b" not in sans: s.plan((a[0], a[1], a[2]), S, O, (L, P), ton)
    def ruban(s, L, vers, ton, sens=1, bord=None): L = np.array(L, float); s.grille(np.stack([L, L + np.array(vers, float)], 1), ton, sens, bord)   # une ligne tirée le long de « vers »

    # ---- les dessins ----
    def dessin(s, p, u, v, F, motif, tons, trous=(), grille=False, sort=.03):
        """un dessin de la planche, une seule fois sur toute la face (F : un polygone ou (largeur, hauteur)) ; de loin, un simple rectangle, sorti de « sort » mètres (le fond d'une porte revient au ras du mur)"""
        F = np.array([(0, 0), (F[0], 0), F, (0, F[1])], float) if np.ndim(F) == 1 else np.array(F, float); p, u, v = np.array(p, float), np.array(u, float), np.array(v, float); V, T = decouper(F[::-1] if aire(F) < 0 else F, trous); a = V.min(0); uv = motifs.place(motif, (V - a) / (V.max(0) - a)); Q = p + V[:, :1] * u + V[:, 1:] * v; n = un(np.cross(u, v)); tons = np.array(tons, float); K = np.repeat(s.allumer(p, tons)[None], 3, 0)
        for t in T: L = s.grilles if grille else s.dessins; s.fins.setdefault("grilles" if grille else "dessins", {})[len(L)] = s.fin or (0 if grille else 2); L.append((Q[t], np.array([n] * 3), uv[t], K))
        if not s.fin and not grille:
            b = V.max(0) - (0, .10 * (V.max(0) - a)[1] if len(F) > 5 else 0); R = np.array([a, (b[0], a[1]), b, (a[0], b[1])]); U = motifs.place(motif, np.array([(0, 0), (1, 0), (1, 1), (0, 1.)])); Q = p + n * sort + R[:, :1] * u + R[:, 1:] * v; s.loins += [(Q[t], np.array([n] * 3), U[t], K) for t in ([0, 1, 2], [0, 2, 3])]
    def allumer(s, p, tons):
        """le soir, une vitre sur trois est allumée ; toujours les mêmes ; la nuit, une sur deux"""
        if HEURE == "jour" or np.abs(tons[0] - VITRE).max() > 1e-6: return tons
        q = np.floor(s.poser(np.asarray(p, float)) * 3.).astype(int); return np.r_[[LAMPE], tons[1:]] if (q[0] * 73 + q[1] * 179 + q[2] * 283) % 97 < (34 if HEURE == "soir" else 52) else tons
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


def ecarter(L):
    """deux faces plates au même endroit, tournées du même côté (le bout d'un muret dans le mur d'une maison) : la carte graphique hésite entre les deux, et ça raye. La plus petite passe derrière -> combien.
    Pour les calculs (la lumière, ce qui se voit), elle recule d'un centimètre et demi ; dans le jeu, elle reste à sa place et c'est sa profondeur qui recule d'un rien (aTon.w de MATIERES.blanc) : déplacée pour de bon, le mur d'à côté dépasserait d'elle, en pointillé.
    Mais si la plus petite est vraiment devant (la joue d'un escalier contre la maison voisine, un peu de travers), c'est la grande qui passe derrière (« apres ») : sinon son coin ressortait, une lame de quelques points de large"""
    from scipy.spatial import cKDTree
    C = [c for b in L if not bouge(b) and getattr(b, "flot", None) is None for c in b.cartes if type(c) is Plan and min(c.l, c.h) > .06]; C.sort(key=lambda c: -c.l * c.h); N = np.array([c.n for c in C]); M = np.array([c.o + (c.a0[0] + c.l / 2) * c.u + (c.a0[1] + c.h / 2) * c.v for c in C]); r = np.array([np.hypot(c.l, c.h) / 2 for c in C]); paires = []
    for a, b in ((0, 1.5), (1.5, 4.), (4., 99.)):   # par taille, pour ne pas comparer chaque pot à chaque façade
        j = np.flatnonzero((r >= a) & (r < b)); petits = np.flatnonzero(r < b)
        if len(j): A = cKDTree(M[j]); V = A.query_ball_point(M[petits], r[petits] + min(b, r[j].max())); n = np.array([len(q) for q in V]); i, k = np.repeat(petits, n), j[np.concatenate([np.array(q, int) for q in V])]; q = (i != k) & ((N[i] * N[k]).sum(1) > .9995); i, k = i[q], k[q]; q = np.abs(((M[i] - M[k]) * N[k]).sum(1)) < .06; paires.append(np.c_[np.minimum(i, k), np.maximum(i, k)][q])
    rang = np.zeros(len(C), int); vus = {}
    for i, k in np.unique(np.concatenate(paires), axis=0):   # i : la plus grande
        c, d = C[i], C[k]; P = d.coins()[0] - c.o; x, y = P @ c.u - c.a0[0], P @ c.v - c.a0[1]; x0, x1, y0, y1 = max(x.min(), 0), min(x.max(), c.l), max(y.min(), 0), min(y.max(), c.h)
        if x1 - x0 < .03 or y1 - y0 < .03: continue
        a, b = (q.ravel() for q in np.meshgrid(x0 + (np.arange(9) + .5) / 9 * (x1 - x0), y0 + (np.arange(9) + .5) / 9 * (y1 - y0))); Q = c.o + (a + c.a0[0])[:, None] * c.u + (b + c.a0[1])[:, None] * c.v; e, f = (Q - d.o) @ d.u - d.a0[0], (Q - d.o) @ d.v - d.a0[1]; s = (Q - d.o) @ d.n; m = (e > 0) & (e < d.l) & (f > 0) & (f < d.h)
        for g, u, w in ((c, a, b), (d, e, f)): z = g.dedans(u, w); m &= True if z is None else z
        if not (np.abs(s[m]) < .008).any(): continue
        if np.median(s[m]) < -.004: c.apres = getattr(c, "apres", []) + [d]
        else: vus.setdefault(int(k), []).append(int(i))
    for k in sorted(vus): pris = {rang[i] for i in vus[k]}; rang[k] = next(n for n in range(len(pris) + 1) if n not in pris)
    for k, V in vus.items():
        for i in V: a, b = (i, k) if rang[i] < rang[k] else (k, i); C[b].dessous = getattr(C[b], "dessous", []) + [C[a]]   # b passe derrière a
    for k in np.flatnonzero(rang): C[k].rang = int(rang[k]); C[k].o = C[k].o - recul(C[k])
    return int((rang > 0).sum())


def recul(c):
    """de combien cette face a reculé pour les calculs"""
    r = getattr(c, "rang", 0); return c.n * RECUL * r if r else np.zeros(3)


def ranger(L, glisse):
    """l'ordre des murs qui se touchent -> c.cran : de combien de crans la profondeur de cette face recule dans le jeu (aTon.w de MATIERES.blanc). De deux faces au même endroit (ecarter), la deuxième recule de quatre crans de plus.
    Un mur caché dont un bord touche une face par-derrière a, là, juste la même profondeur qu'elle : ses points passaient au travers, un par-ci, un par-là, et ça scintillait en roulant. Il recule de deux crans de plus qu'elle, et d'autant plus que son bord en dépasse (un cran : 0,3 mm). Un mur enfermé dans une maison ne compte pas : personne ne le voit"""
    from embreex import rtcore_scene
    from embreex.mesh_construction import TriangleMesh
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import connected_components
    from scipy.spatial import cKDTree
    C = [c for b in L if not bouge(b) and getattr(b, "flot", None) is None for c in b.cartes]; no = {id(c): i for i, c in enumerate(C)}; M = [(c.coins()[0] + recul(c), c.T) for c in C]; n = np.cumsum([0] + [len(P) for P, _ in M]); P = np.concatenate([P for P, _ in M]); P = P + glisse(P); T = np.concatenate([t + i for (_, t), i in zip(M, n)]); qui = np.repeat(np.arange(len(C)), [3 * len(t) for _, t in M])
    E = np.stack([T, np.roll(T, -1, 1)], -1).reshape(-1, 2); _, i, m = np.unique(np.sort(E, 1) @ [len(P), 1], return_index=True, return_counts=True); i = i[m == 1]; a, b, c3 = P[E[i, 0]], P[E[i, 1]], P[np.roll(T, -2, 1).ravel()[i]]; l = np.linalg.norm(b - a, axis=1); k = l > .02; i, a, b, c3, l = i[k], a[k], b[k], c3[k], l[k]
    e = (b - a) / l[:, None]; w = c3 - a; nf = un(np.cross(e, w)); w = un(w - e * (w * e).sum(1)[:, None]); q = np.ceil(l / .3).astype(int); de = np.repeat(np.arange(len(l)), q); S = a[de] + (b - a)[de] * ((np.arange(len(de)) - np.repeat(np.r_[0, np.cumsum(q)[:-1]], q) + .5) / q[de])[:, None]; A = cKDTree(S); qui = qui[i]   # des points le long de chaque bord ; w : vers le milieu de sa face, nf : là où elle regarde
    G = [j for j, c in enumerate(C) if type(c) is Plan and min(c.l, c.h) > .06]; m = np.array([P[n[j]:n[j + 1]].mean(0) for j in G]); V = A.query_ball_point(m, [np.linalg.norm(P[n[j]:n[j + 1]] - q, axis=1).max() + .02 for j, q in zip(G, m)], workers=4); liens = []
    for j, q, v in zip(G, m, V):
        c = C[j]; v = np.array(v, int); f = de[v]; k = (qui[f] != j) & (np.abs((S[v] - q) @ c.n) < .0015) & (np.abs(e[f] @ c.n) < .01) & (w[f] @ c.n < -.05); v, f = v[k], f[k]
        if not len(v): continue
        t = np.cross(c.n, e[f]); t *= np.sign((t * nf[f]).sum(1))[:, None]; o = c.o + recul(c); x, y = ((S[v] + t * .012 - o) @ z - z0 for z, z0 in zip((c.u, c.v), c.a0)); z = c.dedans(x, y); s = (x > 0) & (x < c.l) & (y > 0) & (y < c.h) & (True if z is None else z)   # un mur ne se voit que du côté où il regarde : c'est à travers ce côté-là de la face qu'il passerait
        if s.any(): v, f, t = v[s], f[s], t[s]; liens.append((np.full(len(v), j), qui[f], S[v] + t * .012 + c.n * .02, np.broadcast_to(c.n, t.shape), t, (S[v] - q) @ c.n))
    J, K, O, N, t, saillie = (np.concatenate(q) for q in zip(*liens)); X = np.ascontiguousarray(P[T], "f4"); XN = np.cross(X[:, 1] - X[:, 0], X[:, 2] - X[:, 0]); R = rtcore_scene.EmbreeScene(); TriangleMesh(R, X); vu = np.zeros(len(J), bool)
    for d in (N, un(N + [0, 1., 0]), un(N + t), un(N - t + [0, .4, 0])): r = R.run(np.ascontiguousarray(O, "f4"), np.ascontiguousarray(d, "f4"), output=1); vu |= (r["primID"] < 0) | ((XN[r["primID"]] * d).sum(1) < 0)   # le dos d'un mur dans toutes les directions : on est dedans
    B, i = np.unique(np.c_[J, K][vu], axis=0, return_inverse=True); haut = np.zeros(len(B)); np.maximum.at(haut, i.ravel(), saillie[vu]); lien = np.r_[np.c_[B, 2 + np.ceil(haut / .0003 - .1).astype(int)], np.array([(no[id(d)], k, 4) for k, c in enumerate(C) for d in getattr(c, "apres", ())], int).reshape(-1, 3)]
    B = np.array([(no[id(d)], k, 4) for k, c in enumerate(C) for d in getattr(c, "dessous", ())] + lien.tolist()); g = connected_components(coo_matrix((np.ones(len(B)), (B[:, 0], B[:, 1])), shape=(len(C), len(C))), connection="strong")[1]; k = (np.arange(len(B)) < len(B) - len(lien)) | (g[B[:, 0]] != g[B[:, 1]]); tourne = int((~k).sum()); B = B[k]; cran = np.zeros(len(C), int)   # deux murs qui se croisent : chacun derrière l'autre, on laisse
    while True:
        plus = cran.copy(); np.maximum.at(plus, B[:, 1], cran[B[:, 0]] + B[:, 2])
        if (plus == cran).all(): break
        cran = plus
    for c, r in zip(C, cran): c.cran = int(min(r, 255))
    return f"{len(lien)} murs en touchent un autre par-derrière, {tourne} se croisent ; {int(cran.max())} crans au plus"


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


def hauteurs(scene, P):
    """à combien de mètres au-dessus du sol sont ces points ; moins que zéro : dessous"""
    if not hasattr(scene, "terre"): scene.terre = grece_lumiere.Scene(scene.T[:scene.sol], np.full((scene.sol, 3), .5))
    P = np.ascontiguousarray(P, "f4"); d = lambda y: scene.terre.S.run(P, np.tile(np.array([[0, y, 0]], "f4"), (len(P), 1)), query="DISTANCE"); haut = d(1.); return np.where(haut < 60, -haut, np.minimum(d(-1.), 99.))


def accorder(K, I, large=.6):
    """deux morceaux d'un même mur posés bord à bord : au joint, la même lumière des deux côtés, la moyenne, et chacun retrouve la sienne en « large » mètres. Sinon, une marche de deux ou trois pour cent trace une ligne droite au milieu d'un muret bien lisse. Un petit bout posé sur un long mur fait tout le chemin : le mur, lui, ne bouge pas pour deux points. Une grande marche (plus de 10 à 16 %) est une vraie limite d'ombre : on n'y touche pas ; sauf la bande arrondie d'une façade voûtée, qui prolonge le mur : au couchant, son bord doré s'arrêtait d'un trait à la naissance de l'arc"""
    def bord(c, d, k): n = c.ny if d < 2 else c.nx; r = np.arange(n); q = np.full(n, (k, (c.nx if d < 2 else c.ny) - 1 - k)[d % 2]); return (r, q) if d < 2 else (q, r)
    X, N, V, C, B, M = [], [], [], [], [], []
    for c in K:
        p = c.l / max(c.nx - 1, 1), c.h / max(c.ny - 1, 1)
        if min(c.nx, c.ny) < 4 or max(p) > .6: continue   # au loin, rien de tout ça ne se voit
        for d in range(4):
            j, i = bord(c, d, 0); a, b = i * p[0], j * p[1]; w = c.dedans(np.clip(a, .02, c.l - .02), np.clip(b, .02, c.h - .02)); r = np.arange(len(i)) if w is None else np.flatnonzero(w); y, x = bord(c, d, 1)
            X.append(c.points(a[r], b[r], 0)[0]); N.append(np.broadcast_to(c.n, (len(r), 3)) if hasattr(c, "n") else c.points(np.clip(a[r], 1e-4, c.l - 1e-4), np.clip(b[r], 1e-4, c.h - 1e-4))[1]); V.append(I[c.y + y[r], c.x + x[r]]); C.append(np.c_[np.full(len(r), len(B)), r]); B.append((c, d, p[d // 2]))
    X, N, V, C = (np.concatenate(q) for q in (X, N, V, C)); W = cKDTree(X).query(X, 16, distance_upper_bound=.7)[1]; n = len(X); suit = np.r_[(C[1:, 0] == C[:-1, 0]) & (C[1:, 1] == C[:-1, 1] + 1), False]; sens = un(np.where(suit[:, None], np.roll(X, -1, 0) - X, X - np.roll(X, 1, 0)))
    for w in W.T:
        for e in (0, 1):   # entre les deux points du bord d'en face les plus proches ; deux bords qui se suivent, pas deux bords qui se croisent
            a = w - e; k = np.flatnonzero((w < n) & (a >= 0)); k = k[suit[a[k]]]; k = k[(C[a[k], 0] != C[k, 0]) & ((N[a[k]] * N[k]).sum(1) > .95) & (np.abs((sens[a[k]] * sens[k]).sum(1)) > .9)]; a = a[k]; u = X[a + 1] - X[a]; t = np.clip(((X[k] - X[a]) * u).sum(1) / np.maximum((u * u).sum(1), 1e-9), 0, 1)[:, None]; d = np.linalg.norm(X[k] - X[a] - u * t, axis=1); m = d < .02; M.append((k[m], C[a[m], 0], d[m], (V[a] * (1 - t) + V[a + 1] * t)[m]))
    k, j, d, autre = (np.concatenate(q) for q in zip(*M)); o = np.lexsort((d, j, k)); o = o[np.r_[True, (np.diff(k[o]) != 0) | (np.diff(j[o]) != 0)]]; k, j, autre = k[o], j[o], autre[o]; u, q, m = np.unique(C[k, 0] * len(B) + j, return_inverse=True, return_counts=True); m = m[q]; o = np.lexsort((-m, k)); o = o[np.r_[True, np.diff(k[o]) != 0] & (m[o] > 2)]; k, j, autre = k[o], j[o], autre[o]   # pour chaque point, le bord d'en face qui en touche le plus ; moins de trois, ce n'est pas un joint
    vus = np.unique(C[k, 0] * len(B) + j); tout = autre - V[k]; ecart = tout * np.where(np.isin(j * len(B) + C[k, 0], vus), .5, 1)[:, None]; fin = np.flatnonzero(np.diff(np.r_[-1, C[k, 0], -1]))
    for a, b in zip(fin[:-1], fin[1:]):
        c, d, p = B[C[k[a], 0]]; r, e = C[k[a:b], 1], ecart[a:b]; fond = min(large, (c.l, c.h)[d // 2] / 2); s = np.abs(tout[a:b]).max(1); s = s[[0, -1]].max() if type(c) is Grille and any(q is not None for q in c.bords) and b - a == (c.ny, c.nx)[d // 2] else s[:, None]; g = np.clip((.16 - s) / .06, 0, 1)
        for z in range(int(fond / p) + 2):
            y, x = bord(c, d, z); y, x = c.y + y[r], c.x + x[r]; I[y, x] += (e * np.clip(1 - (z - 1) * p / fond, 0, 1) if z else V[k[a:b]] + e - I[y, x]) * g
    return len(fin) - 1


def cuire(L, scene, distance, rayons=40):
    """la lumière de toutes les cartes -> l'image (1 = un mur blanc en plein soleil), et ce qu'elle occupe ; prise à leur vraie place, même pour une face qui a reculé (ecarter) : derrière l'autre face d'un mur sans épaisseur, elle serait noire"""
    K, plein, force = serrer(L, distance); P, N, E, ou, carre = [], [], [], [], []; I = np.zeros((TAILLE, TAILLE, 3), "f4"); vu = np.ones((TAILLE, TAILLE), bool)
    for c in K:
        i, j = np.meshgrid(np.arange(c.nx), np.arange(c.ny)); a, b = i.ravel() / (c.nx - 1) * c.l, j.ravel() / (c.ny - 1) * c.h; k = c.dedans(a, b); x, y = c.x + i.ravel(), c.y + j.ravel()
        if k is not None:
            if not k.any(): k[:] = True
            vu[y[~k], x[~k]] = False; a, b, x, y = a[k], b[k], x[k], y[k]
        p, n, e = c.points(a, b); P.append(p + recul(c) + n * e); N.append(n); ou.append(np.c_[y, x]); u, v = .5 * c.l / (c.nx - 1), .5 * c.h / (c.ny - 1)   # u, v : la moitié du morceau de mur que ce point représente ; il s'arrête au bord de la face
        g, d, m, h = (c.points(*q)[0] for q in ((np.maximum(a - u, 0), b), (np.minimum(a + u, c.l), b), (a, np.maximum(b - v, 0)), (a, np.minimum(b + v, c.h)))); carre.append(np.stack([g + m - 2 * p, d - g, h - m], 1).astype("f4"))
    P, N, ou = np.concatenate(P), np.concatenate(N), np.concatenate(ou); A, B = scene.clarte(P, N, rayons, 12, .02, separe=True, carre=np.concatenate(carre)); J = np.zeros_like(I); i, j = ou.T; I[i, j], J[i, j] = A, B
    H = hauteurs(scene, P); q = (H < 0) | scene.couvert(P, N); vu[i[q], j[q]] = False
    for c in K:   # hors de la face (l'arrondi d'une voûte, le trou d'une porte, le pied sous la terre, le mur derrière un volet) : la lumière du plus proche ; et le ciel, lissé d'un point de l'image à l'autre
        z = np.s_[c.y:c.y + c.ny, c.x:c.x + c.nx]; m = vu[z]
        if not m.all():
            if m.any(): q = ndimage.distance_transform_edt(~m, return_distances=False, return_indices=True); I[z], J[z] = I[z][q[0], q[1]], J[z][q[0], q[1]]
        if min(c.nx, c.ny) > 3: I[z] = ndimage.gaussian_filter(I[z], (1., 1., 0), mode="nearest")
        J[z] = ndimage.gaussian_filter(J[z], (.7, .7, 0), mode="nearest")   # le bord d'une ombre en biais, sur ces points de 20 cm, montait en petites marches
    I = ton(I + J).astype("f4"); plat = np.abs(N[:, 1]) > .7; a, b = np.where(plat, P[:, 0], P[:, 0] + P[:, 2]), np.where(plat, P[:, 2], P[:, 1] * 1.6)   # la chaux passée au pinceau : à peine quelques nuances
    pied = np.where(np.abs(N[:, 1]) < .7, np.clip(.88 + .27 * H, .76, 1), 1)[:, None] ** (1.05, .95, .8)   # au ras du sol, une ombre douce ; en ligne droite de part et d'autre du sol, pour suivre une pente sans marches d'escalier
    I[i, j] *= (1 + .010 * bruit(a, b, 1.7, 91) + .006 * bruit(a, b, .5, 92))[:, None] * pied; n = accorder(K, I); return I, dict(cartes=len(K), rempli=round(float(plein), 2), serre=round(float(force), 2), points=len(P), joints=n)


def uv(c, q): return np.c_[c.x + .5 + q[:, 0] / max(c.l, 1e-9) * (c.nx - 1), c.y + .5 + q[:, 1] / max(c.h, 1e-9) * (c.ny - 1)] / TAILLE


def sortir(scene, Q, P, N):
    """les faces d'un rocher à demi pris dans un plus gros : un coin pris dedans était noir, et son noir coulait sur ce qui dépasse ; sa lumière se prend au point libre le plus proche, sur la même face -> les points, les faces prises tout entières"""
    s = scene.socle; w = np.array([(i, j, 14 - i - j) for i in range(1, 13) for j in range(1, 14 - i)]) / 14; X = np.einsum("ij,kjl->kil", w, P)
    def pris(p):   # vers l'extérieur de la face, ou un peu plus haut, la première chose touchée se voit par-derrière
        n = np.repeat(N[:, :1], p.shape[1], 1).reshape(-1, 3); o = np.ascontiguousarray(p.reshape(-1, 3) + n * .03, "f4"); m = np.zeros(len(o), bool)
        for d in (n, un(n + [0, .9, 0])): r = s.S.run(o, np.ascontiguousarray(d, "f4"), output=1); q = r["primID"]; m |= (q >= 0) & (r["tfar"] < 4) & ((s.N[q] * d).sum(1) > 0)
        return m.reshape(p.shape[:2])
    a, b = pris(Q), pris(X) | (hauteurs(scene, X.reshape(-1, 3)).reshape(X.shape[:2]) < .02); a &= ~b.all(1)[:, None]; d = np.linalg.norm(Q[:, :, None] - X[:, None], axis=3); d[np.broadcast_to(b[:, None], d.shape)] = np.inf; return np.where(a[..., None], np.take_along_axis(X, d.argmin(2)[..., None], 1), Q), b.all(1)


def aux_coins(scene, P, N, rayons=24, roche=None):
    """la lumière aux coins de triangles (n, 3, 3), prise un peu vers leur milieu ; roche : ceux qui sont à un rocher. Là, deux triangles d'une même face ont la même lumière au coin qu'ils partagent : sinon, l'ombre d'un buisson en noircit un seul, bien visible au milieu d'une face plate"""
    d = P.mean(1, keepdims=True) - P; Q = P + d * np.clip(.12 / np.maximum(np.linalg.norm(d, axis=2, keepdims=True), 1e-6), .04, .5); h = hauteurs(scene, Q.reshape(-1, 3)).reshape(Q.shape[:2]); Q[..., 1] += np.where((h < 0) & (h > -1.5), .04 - h, 0)   # un pied enterré prend la lumière du ras du sol
    r = np.flatnonzero(roche) if roche is not None else []
    if len(r): Q[r], pris = sortir(scene, Q[r], P[r], N[r])
    K = np.round(np.concatenate([Q, N], 2).reshape(-1, 6) * 100).astype(np.int64); _, u, w = np.unique(K, axis=0, return_index=True, return_inverse=True)
    E = ton(scene.clarte(Q.reshape(-1, 3)[u] + N.reshape(-1, 3)[u] * .03, N.reshape(-1, 3)[u], rayons, 6, .03)[0])[w.ravel()].reshape(-1, 3, 3)
    if len(r): _, w = np.unique(np.round(np.c_[P[r].reshape(-1, 3) * 500, N[r].reshape(-1, 3) * 50]).astype(np.int64), axis=0, return_inverse=True); w = w.ravel(); k = np.repeat(~pris, 3); n = np.bincount(w, k); m = np.stack([np.bincount(w, k * E[r][..., c].ravel()) for c in range(3)], 1) / np.maximum(n, 1)[:, None]; E[r] = np.where((n[w] > 0)[:, None], m[w], E[r].reshape(-1, 3)).reshape(-1, 3, 3)
    return E


def eclairer(L, scene):
    """la lumière des petites pièces et des dessins, rangée dans chaque maison (b.lum)"""
    for q in ("pleins", "dessins", "grilles", "loins"):
        B = [b for b in L if getattr(b, q) and getattr(b, "roue", None) is None]   # les ailes s'éclairent dans le jeu, en tournant
        if not B: continue
        X = [b.tri(q) for b in B]; E = aux_coins(scene, np.concatenate([x[0] for x in X]), np.concatenate([x[1] for x in X]), roche=np.concatenate([np.full(len(x[0]), getattr(b, "roche", False)) for b, x in zip(B, X)])); i = 0
        for b, x in zip(B, X): b.__dict__.setdefault("lum", {})[q] = E[i:i + len(x[0])]; i += len(x[0])


# ---- dans le paquet du jeu ----
def lire(I, U):
    """l'image de la lumière en ces points, comme la carte graphique la lit"""
    x, y = U[..., 0] * TAILLE - .5, U[..., 1] * TAILLE - .5; return np.stack([ndimage.map_coordinates(I[..., k], [y, x], order=1, mode="nearest") for k in range(3)], -1)


def aretes(T, C, gros=.45, U=None, ton=None, devant=False, D=None):
    """les arêtes à lisser : T des triangles (n, 3, 3), C la couleur vue à chaque coin (n, 3, 3) ; comme emballage.aretes, avec une couleur à chaque bout. U (n, 3, 2), ton (n, 3) : la place de chaque coin dans l'image de la lumière, et la couleur du mur
    -> aussi, pour chaque arête et chacune de ses deux faces, cette place à chaque bout et ce ton.
    devant : chaque triangle tourne dans le bon sens, on ne le voit que de face ; le bord d'une face seule est alors marqué (aM.w) : vu de dos, il ne se dessine pas
    D : de combien chaque triangle a reculé pour les calculs (ecarter) -> « recul », pour contours"""
    _, I = np.unique(np.round(T.reshape(-1, 3) * 200).astype(np.int64), axis=0, return_inverse=True); I = I.reshape(-1, 3); V = np.zeros((I.max() + 1, 3)); V[I.ravel()] = T.reshape(-1, 3); k = (I[:, 0] != I[:, 1]) & (I[:, 1] != I[:, 2]) & (I[:, 0] != I[:, 2]); I, C = I[k], C[k]; n = len(I); D = None if D is None else D[k]; U, ton = (None, None) if U is None else (U[k], ton[k])
    t = np.tile(np.arange(n), 3); e = np.repeat(np.arange(3), n); a, b, c = (I[t, (e + j) % 3] for j in range(3)); cle = np.minimum(a, b).astype(np.int64) * len(V) + np.maximum(a, b); o = np.argsort(cle, kind="stable"); _, d, m = np.unique(cle[o], return_index=True, return_counts=True); d, m = d[m < 3], m[m < 3]; f, g = o[d], np.where(m == 2, o[np.minimum(d + 1, len(o) - 1)], o[d])
    p, q = V[a[f]], V[b[f]]; long = np.linalg.norm(q - p, axis=1); x = un(q - p)
    def face(h): w = V[c[h]] - p; u = un(w - x * (w * x).sum(1)[:, None]); return u, np.cross(x, u)
    def bouts(h, A, B): z = a[h] == A; ca, cb = C[t[h], e[h]], C[t[h], (e[h] + 1) % 3]; return np.where(z[:, None], ca, cb), np.where(z[:, None], cb, ca)
    (u, N), (v, M) = face(f), face(g); deux = m == 2; M = -M; v = np.where(deux[:, None], v, u); s = -(u + v); garde = (deux | (long > gros)) & ~(deux & ((N * M).sum(1) > .996)) & (np.linalg.norm(s, axis=1) > 1e-3); s = un(s); z = deux & ((N * s).sum(1) < 0)
    if devant: garde &= ~(z & ((M * s).sum(1) < 0))   # un creux n'est jamais un bord
    else: N[z] *= -1; M[z] *= -1
    fa, fb = bouts(f, a[f], b[f]); ga, gb = bouts(g, a[f], b[f]); f, g, p, q, N, M, s, fa, fb, ga, gb, long = (y[garde] for y in (f, g, p, q, N, M, s, fa, fb, ga, gb, long)); r4 = lambda y: np.repeat(y, 4, 0); sg = lambda y: np.c_[r4(np.round(y * 127)), np.zeros(len(y) * 4)].astype("i1"); k = np.arange(len(p))[:, None] * 4
    deux_bouts = lambda A, B: np.stack([A, A, B, B], 1).reshape(-1, 3) * 255; o = emballage.octets
    def place(h): z = I[t[h], e[h]] == a_; ua, ub = U[t[h], e[h]], U[t[h], (e[h] + 1) % 3]; return np.where(z[:, None], ua, ub), np.where(z[:, None], ub, ua), ton[t[h]]
    a_ = a[f]; suite = () if U is None else (place(f), place(g)); plus = {} if D is None else {"recul": r4(D[t[f]] + np.where((deux[garde] & ((N * M).sum(1) < .9))[:, None], D[t[g]], 0))}; return {**plus, "position": r4(p), "aB": r4(q), "aN": sg(N), "aM": np.c_[sg(M)[:, :3], r4(~deux[garde] & devant).astype("i1")], "aO": sg(s), "aC": o(np.c_[deux_bouts(fa, fb), np.tile(np.arange(4), len(p))]), "aD": o(np.c_[deux_bouts(ga, gb), np.zeros(len(p) * 4)])}, np.concatenate([k + [0, 1, 2], k + [2, 1, 3]]), long, *([suite] if suite else [])


def contours(A, yeux, passages, bas, haut, scene, suite=None, I=None):
    """ces arêtes (A, faite par aretes), coupées à ce qui s'en voit de la route : le bord de quelque chose (une seule de leurs deux faces regarde l'œil, à deux degrés près, l'œil est entre bas et haut mètres), et derrière ce bord, plus loin, autre chose.
    Une arête cachée par un mur, ou posée dans le même plan que lui, ferait un trait fin en travers ; et juste à côté du bord, c'est bien sa face que l'œil voit : le sol d'une terrasse qui dépasse d'un doigt de son mur n'a pas de bord. Plus de la moitié s'en va. passages : les yeux près d'un changement de morceau ; là, les deux morceaux doivent choisir les mêmes traits.
    suite, I (aretes, clarte.webp) : la lumière lue tout le long du trait ; il se coupe là où elle change : une ombre au milieu d'un long mur n'assombrit pas tout son bord"""
    d = A["recul"][::4]; P, Q = (A["position"][::4] + d).astype("f4"), (A["aB"][::4] + d).astype("f4"); M, long = (P + Q) / 2, np.linalg.norm(Q - P, axis=1); N1, N2, S_ = (A[k][::4, :3].astype("f4") / 127 for k in ("aN", "aM", "aO")); E = yeux.astype("f4"); O_ = E.mean(0); M, E0 = M - O_, E - O_; e2 = (E0 ** 2).sum(1); K = 24; seul = A["aM"][::4, 3] > 0; choix = np.zeros((len(P), K), np.int32); bon = np.zeros((len(P), K), bool); lu = np.flatnonzero(passages)
    def repartis(m, n):   # n yeux de cette liste, bien répartis le long de la route
        c = m.cumsum(1, dtype=np.int32); t = c[:, -1:]; return np.stack([(c > np.floor((j + .5) / n * t)).argmax(1) for j in range(n)], 1)
    for i in range(0, len(P), 6144):
        q = slice(i, i + 6144); p = M[q]; d = np.sqrt(np.maximum((p ** 2).sum(1)[:, None] + e2 - 2 * p @ E0.T, 1e-3)); e = d * .035; u, v = (n[q] @ E0.T - (n[q] * p).sum(1)[:, None] for n in (N1, N2)); m = (((u > -e) & (v < e)) | ((u < e) & (v > -e))) & (d > bas) & (d < haut + long[q][:, None] / 2) & (~seul[q][:, None] | (u > 0))
        r = np.where(m, 1 / d, 0); c = np.c_[np.argpartition(-r, 3, 1)[:, :4], repartis(m, 12), lu[repartis(m[:, lu], 8)] if len(lu) else repartis(m, 8)]; choix[q] = c; bon[q] = np.take_along_axis(m, c, 1)   # les quatre yeux les plus proches, douze répartis, huit au passage d'un morceau à l'autre
    k = np.flatnonzero(bon.any(1)); n = np.clip(np.ceil(long[k] / .35), 4, 40).astype(int); J = np.repeat(k, n); deb = np.r_[0, np.cumsum(n)]; t = (np.arange(len(J)) - np.repeat(deb[:-1], n) + .5) / np.repeat(n, n); X = P[J] + (Q[J] - P[J]) * t[:, None].astype("f4"); T = un(Q - P)[J]; vu = np.zeros(len(J), bool); colle = np.zeros((len(J), 3)); dehors, fond, dedans, marge = (.03, .025, .008, .006) if haut < 300 else (.15, .12, .04, .12)
    for c in range(K):
        w = np.flatnonzero((~vu | seul[J]) & bon[J, c]); oeil = E[choix[J[w], c]]; D = X[w] - oeil; r = np.linalg.norm(D, axis=1); s = np.cross(D, T[w]); s /= np.maximum(np.linalg.norm(s, axis=1, keepdims=True), 1e-6); s *= np.where((s * S_[J[w]]).sum(1) < 0, -1, 1)[:, None]; D = X[w] + s * dehors - oeil; l = np.linalg.norm(D, axis=1); D /= l[:, None]
        q = scene.S.run(np.ascontiguousarray(oeil, "f4"), np.ascontiguousarray(D, "f4"), query="INTERSECT", output=True); G = un(q["Ng"].astype(float)); q = np.where(q["primID"] >= 0, q["tfar"], 1e9); H = D * np.minimum(q, 1e5)[:, None] + oeil - X[w]; pose = (q < l + 8) & (np.abs((H * G).sum(1)) < .018); v = (q > l + fond) & ~pose
        k = np.flatnonzero(pose & seul[J[w]] & (np.abs((G * N1[J[w]]).sum(1)) < .99) & ~colle[w].any(1)); colle[w[k]] = G[k] * np.where((G[k] * D[k]).sum(1) > 0, -1, 1)[:, None]   # posé sur ce qui est derrière : le coin de deux murs, pas un bord ; le jeu ne le dessine que d'où l'on ne voit pas l'autre mur
        for N_ in (N1[J[w]], N2[J[w]]): v &= (((oeil - X[w]) * N_).sum(1) <= 0) | (np.abs((H * N_).sum(1)) > fond)   # le même mur qui continue, vu en biais : pas un bord
        k = np.flatnonzero(v & ~vu[w]); v &= vu[w]; x, o = X[w[k]], oeil[k]; a, b = N1[J[w[k]]], N2[J[w[k]]]; F = np.where((((o - x) * a).sum(1) >= ((o - x) * b).sum(1))[:, None], a, b); D = x - s[k] * np.maximum(dedans, .0004 * l[k])[:, None] - o; D /= np.linalg.norm(D, axis=1, keepdims=True); c_ = (D * F).sum(1); plan = ((x - o) * F).sum(1) / np.minimum(c_, -1e-6)
        q = scene.S.run(np.ascontiguousarray(o, "f4"), np.ascontiguousarray(D, "f4"), query="INTERSECT", output=True); e = np.where(q["primID"] >= 0, plan - q["tfar"], -1.); m = np.where(np.abs((un(q["Ng"].astype(float)) * F).sum(1)) > .9995, .006, marge)
        v[k] = (c_ < -1e-4) & (e * -c_ < m) & (e < 20 * m); vu[w] |= v   # e : de combien autre chose passe devant cette face
    bout = np.zeros(len(J), bool); bout[deb[:-1]] = True; a = np.roll(colle, 1, 0); b = np.roll(colle, -1, 0); m = ~bout & ~np.r_[bout[1:], True] & ((a * b).sum(1) > .99); colle[m] = a[m]; coupe = bout | (np.linalg.norm(colle - np.roll(colle, 1, 0), axis=1) > .1); avant = np.r_[False, vu[:-1]] & ~bout; apres = np.r_[vu[1:], False] & ~np.r_[bout[1:], True]; vu |= avant & apres; avant = np.r_[False, vu[:-1]] & ~coupe; apres = np.r_[vu[1:], False] & ~np.r_[coupe[1:], True]   # un seul point caché entre deux points vus : du bruit
    a, b = np.flatnonzero(vu & ~avant), np.flatnonzero(vu & ~apres); i = J[a]; pas = 1 / np.repeat(n, n); ta, tb = t[a] - pas[a] / 2, t[b] + pas[b] / 2; ta[ta < 1e-6], tb[tb > 1 - 1e-6] = 0, 1
    B = np.stack([A[q].reshape(-1, 4, A[q].shape[1])[:, [0, 2], :3] for q in ("aC", "aD")], 1).astype("f4")   # les deux faces, à chaque bout
    def couleur(e, t):
        c = B[e, :, 0] + (B[e, :, 1] - B[e, :, 0]) * t[:, None, None]
        for q, (ua, ub, ton) in enumerate(suite or ()): k = np.flatnonzero(np.isfinite(ua[e, 0])); c[k, q] = np.clip(lire(I, ua[e[k]] + (ub[e[k]] - ua[e[k]]) * t[k, None]) * ton[e[k]] * 255, 0, 255)
        return c.reshape(-1, 6)
    m = b - a + 1; deb = np.r_[0, np.cumsum(m + 1)]; rang = np.repeat(np.arange(len(a)), m + 1); j = np.arange(len(rang)) - deb[rang]; f = j / m[rang]; ici = ta[rang] + (tb - ta)[rang] * f; C = couleur(i[rang], ici); debut, fin = C[deb[:-1]], C[deb[1:] - 1]; ecart = np.abs(C - debut[rang] - (fin - debut)[rang] * f[:, None]).max(1); seuil = 16 if haut < 300 else 32; coupes = []
    pire = np.maximum.reduceat(ecart, deb[:-1]) if len(a) else np.zeros(0)
    for r_ in range(len(a)):
        pile = [(deb[r_], deb[r_] + m[r_])]
        while pile:
            x, y = pile.pop()
            if pire[r_] > seuil and y - x > 1: e = np.abs(C[x:y + 1] - C[x] - (C[y] - C[x]) * (np.arange(y - x + 1) / (y - x))[:, None]).max(1); k = int(e.argmax())
            else: e = None
            if e is not None and e[k] > seuil: pile += [(x, x + k), (x + k, y)]
            else: coupes.append((x, y))
    x, y = np.array(coupes, int).reshape(-1, 2).T; M = np.repeat(colle[a[rang[x]]], 4, 0); i = i[rang[x]]; I_ = (i[:, None] * 4 + np.arange(4)).ravel(); R = {q: A[q][I_] for q in A if q != "recul"}; Pa, Pb = A["position"][I_], A["aB"][I_]; ta, tb = np.repeat(ici[x], 4)[:, None], np.repeat(ici[y], 4)[:, None]; R["position"], R["aB"] = Pa + (Pb - Pa) * ta, Pa + (Pb - Pa) * tb
    R["aM"] = np.where((M != 0).any(1)[:, None], np.c_[np.round(M * 127), np.ones(len(M))], R["aM"]).astype("i1")
    for q, k in (("aC", 0), ("aD", 3)): R[q] = R[q].copy(); R[q][:, :3] = np.clip(np.round(np.stack([C[x, k:k + 3], C[x, k:k + 3], C[y, k:k + 3], C[y, k:k + 3]], 1).reshape(-1, 3)), 0, 255)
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


def glisser(L, pres=.004):
    """deux murs qui butent l'un contre l'autre, à quatre millimètres près, s'arrêtent pile à la même place : un bord posé en plein milieu d'une autre face glisse jusqu'à son plan (trois faces au plus, les plus grandes d'abord). Sinon le bout du mur dépasse d'un millimètre, et ça fait un filet sombre, en pointillé -> pour chaque place, de combien elle glisse"""
    from scipy.spatial import cKDTree
    M = [(c.coins()[0] + recul(c), c.T) for b in L if not bouge(b) and getattr(b, "flot", None) is None for c in b.cartes]; n = np.cumsum([0] + [len(P) for P, _ in M]); _, u, g = np.unique(np.round(np.concatenate([P for P, _ in M]) * 1e4).astype(np.int64), axis=0, return_index=True, return_inverse=True); W0 = np.concatenate([P for P, _ in M])[u]; W = W0.copy(); T = g.ravel()[np.concatenate([t + i for (_, t), i in zip(M, n)])]
    norme = lambda: np.cross(W[T[:, 1]] - W[T[:, 0]], W[T[:, 2]] - W[T[:, 0]]); N = norme(); aire = np.linalg.norm(N, axis=1); k = aire > 1e-4; T, N = T[k], N[k] / aire[k, None]
    E = np.sort(np.stack([T, np.roll(T, -1, 1)], -1).reshape(-1, 2), 1); _, i, m = np.unique(E @ [len(W), 1], return_index=True, return_inverse=True); m = m.ravel(); f = np.repeat(np.arange(len(T)), 3); plat = np.ones(len(i), bool); np.logical_and.at(plat, m, (N[f] * N[f[i]][m]).sum(1) > .9999); E = E[i[~plat | (np.bincount(m) == 1)]]   # sans les diagonales d'une face plate
    long = np.linalg.norm(W[E[:, 1]] - W[E[:, 0]], axis=1); E, long = E[long > .02], long[long > .02]; q = np.maximum(np.ceil(long / .5), 1).astype(int); de = np.repeat(np.arange(len(E)), q); t = (np.arange(len(de)) - np.repeat(np.r_[0, np.cumsum(q)[:-1]], q) + .5) / q[de]; milieu = W[E[de, 0]] + (W[E[de, 1]] - W[E[de, 0]]) * t[:, None]; A = cKDTree(milieu)
    for _ in range(2):
        N = norme(); aire = np.linalg.norm(N, axis=1); N /= aire[:, None]; contacts = {}
        for s in range(0, len(T), 20000):
            X = W[T[s:s + 20000]]; m = X.mean(1); V = A.query_ball_point(m, np.linalg.norm(X - m[:, None], axis=2).max(1) + .25, workers=4); f = np.repeat(np.arange(len(X)), [len(v) for v in V]); e = np.concatenate([np.array(v, int) for v in V]); n = N[s:s + 20000]; k = np.abs(((milieu[e] - X[f, 0]) * n[f]).sum(1)) < 2 * pres; f, e = np.divmod(np.unique(f[k] * len(E) + de[e[k]]), len(E))
            a, b = W[E[e, 0]], W[E[e, 1]]; ha, hb = ((a - X[f, 0]) * n[f]).sum(1), ((b - X[f, 0]) * n[f]).sum(1); k = (np.maximum(np.abs(ha), np.abs(hb)) < pres) & (np.maximum(np.abs(ha), np.abs(hb)) > 3e-5); f, e, a, b, ha, hb = (z[k] for z in (f, e, a, b, ha, hb)); t0, t1 = np.zeros(len(f)), np.ones(len(f))
            for j in range(3):   # la part du bord qui passe devant ce triangle
                u = np.cross(n[f], X[f, (j + 1) % 3] - X[f, j]); u /= np.linalg.norm(u, axis=1, keepdims=True); x, y = ((a - X[f, j]) * u).sum(1) - 5e-4, ((b - X[f, j]) * u).sum(1) - 5e-4; z = x / np.where(np.abs(x - y) < 1e-9, 1, x - y); t0 = np.where((x < 0) & (y > 0), np.maximum(t0, z), np.where((x < 0) & (y <= 0), 2, t0)); t1 = np.where((x > 0) & (y < 0), np.minimum(t1, z), t1)
            for i in np.flatnonzero((t1 - t0) * long[e] > .01):
                for c, h in ((E[e[i], 0], ha[i]), (E[e[i], 1], hb[i])): contacts.setdefault(int(c), []).append((-aire[s + f[i]], *n[f[i]], h))
        for j, C in contacts.items():
            d, base = np.zeros(3), []
            for _, x, y, z, h in sorted(C):
                v = np.array([x, y, z]); q = v - sum(((v @ b) * b for b in base), np.zeros(3)); l = np.linalg.norm(q)
                if l > .3: q /= l; d -= q * ((h + d @ v) / (q @ v)); base.append(q)
            if np.linalg.norm(d) < 2 * pres: W[j] += d
    k = np.linalg.norm(W - W0, axis=1) > 1e-5; A, D = cKDTree(W0[k]), np.r_[(W - W0)[k], np.zeros((1, 3))]; return lambda P: D[A.query(P, distance_upper_bound=2e-4)[1]]


def coudre(P, U, K, T, case, pres=.0045):
    """les murs cousus entre eux : deux coins au même endroit (à quatre millimètres près, comme glisser : un coin qu'il a déplacé doit retrouver son voisin) deviennent le même, et un bord prend les coins des autres faces qui tombent dessus. Sinon il reste entre deux faces une fente ou un filet bien plus fin qu'un point, et ce qui est derrière y scintille
    P, U, K : la place, l'image de la lumière et la couleur de chaque coin ; T : les triangles ; case : le carreau de chacun"""
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import connected_components
    from scipy.spatial import cKDTree
    q = cKDTree(P).query_pairs(pres, output_type="ndarray"); _, g = connected_components(coo_matrix((np.ones(len(q)), (q[:, 0], q[:, 1])), shape=(len(P), len(P))), directed=False); _, un_, g = np.unique(g, return_index=True, return_inverse=True); W = P[un_]; P = W[g.ravel()]
    E = np.stack([T, np.roll(T, -1, 1)], -1).reshape(-1, 2); _, i, n = np.unique(np.sort(E, 1) @ [len(P), 1], return_index=True, return_counts=True); i = i[n == 1]; a, b = P[E[i, 0]], P[E[i, 1]]; l = np.linalg.norm(b - a, axis=1); k = l > .02; i, a, b, l = i[k], a[k], b[k], l[k]; A = cKDTree(W); trouve = {}
    for s in range(0, len(i), 20000):
        V = A.query_ball_point((a[s:s + 20000] + b[s:s + 20000]) / 2, l[s:s + 20000] / 2 + pres, workers=4); n = np.array([len(v) for v in V]); e = s + np.repeat(np.arange(len(V)), n); v = np.concatenate([np.array(v, int) for v in V]); d = (b[e] - a[e]) / l[e, None]; w = W[v] - a[e]; t = (w * d).sum(1); m = (t > .004) & (t < l[e] - .004) & (((w - d * t[:, None]) ** 2).sum(1) < pres ** 2)
        for e_, v_, t_ in zip(e[m], v[m], t[m] / l[e[m]]): trouve.setdefault(int(i[e_]) // 3, [[], [], []])[int(i[e_]) % 3].append((float(t_), int(v_)))
    nP, nU, nK, nT, nc, garde = [], [], [], [], [], np.ones(len(T), bool); N = len(P)
    def fendre(A, B, C, ab, bc, ca, case):
        for L, x in ((ab, 0), (bc, 1), (ca, 2)):
            if L: break
        else: nT.append((A, B, C)); nc.append(case); return
        if x: return fendre(*((B, C, A, bc, ca, ab) if x == 1 else (C, A, B, ca, ab, bc)), case)
        j = ab[len(ab) // 2][1]; fendre(A, j, C, ab[:len(ab) // 2], [], ca, case); fendre(j, B, C, ab[len(ab) // 2 + 1:], bc, [], case)
    for f, L in trouve.items():
        garde[f] = False; S = []
        for j in range(3):
            x, y = T[f, j], T[f, (j + 1) % 3]; S.append([])
            for t_, v_ in sorted(L[j]): S[j].append((t_, N + len(nP))); nP.append(W[v_]); nU.append(np.round(U[x] + (U[y].astype(float) - U[x]) * t_)); nK.append(K[x])
        fendre(*(int(z) for z in T[f]), *S, case[f])
    if nP: P, U, K, T, case = np.r_[P, nP], np.r_[U, np.array(nU, U.dtype)], np.r_[K, np.array(nK, K.dtype)], np.r_[T[garde], np.array(nT, T.dtype)], np.r_[case[garde], np.array(nc)]
    return {"position": P, "uv": U, "aTon": K}, T, case


def ton_du_bord(U, tons):
    """la couleur du tour d'un dessin (n, 3, 2 ; n, 3, 3 tons, 3) : le bois d'une porte, le fond blanc d'une enseigne ; l'arête la prend"""
    if not hasattr(ton_du_bord, "image"):
        P = grece_motifs.planche()[..., 0]; I = np.full(P.shape, .5)
        for x, y, l, h, *_ in grece_motifs.MOTIFS.values(): q = P[y:y + h, x:x + l]; I[y:y + h, x:x + l] = np.round(2 * np.median(np.concatenate([q[0], q[-1], q[:, 0], q[:, -1]]))) / 2
        ton_du_bord.image = I
    I = ton_du_bord.image; c = U.mean(1) * [I.shape[1], I.shape[0]]; k = np.round(2 * I[np.clip(c[:, 1].astype(int), 0, I.shape[0] - 1), np.clip(c[:, 0].astype(int), 0, I.shape[1] - 1)]).astype(int); return tons[np.arange(len(k)), :, k]


def emballer(paquet, L, I, glisse):
    """les maisons L dans le paquet, éclairées par l'image I ; seulement ce qui se voit de ce morceau ; glisse : voir glisser"""
    o = emballage.octets; G, Ar = {}, {"pres": ([], [], [], [], []), "loin": ([], [], [], [], [])}; q16 = lambda U: np.round(U * 65535).astype("u2"); morceau = paquet.k
    def ajouter(nom, lot, A, lieu): G.setdefault((nom, lot), []).append((A, lieu))
    def arete(lot, P, C, U=None, ton=1., N=None, D=0.):
        if N is not None: e = ((np.cross(P[:, 1] - P[:, 0], P[:, 2] - P[:, 0]) * N[:, 0]).sum(1) < 0)[:, None, None]; P, C = np.where(e, P[:, ::-1], P), np.where(e, C[:, ::-1], C)
        [L_.append(q) for L_, q in zip(Ar[lot], (P, np.clip(C, 0, 1), np.full((len(P), 3, 2), np.nan) if U is None else U, np.broadcast_to(ton, (len(P), 3)), np.broadcast_to(D, (len(P), 3))))]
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
            ton_, d = np.asarray(c.ton), recul(c); peint = np.r_[o(ton_ * 255), np.uint8(getattr(c, "cran", 0))]; P, q = c.coins(); s = alleger(c, paquet.scene.socle)
            for lot, a, P, q, T in [("pres", "fin" if c.fin else "pres", P, q, c.T)] + ([] if s is None else [("loin", "loin", *s)]): P, U = P + d, uv(c, q); ajouter("blanc", a, (P + glisse(P), q16(U), np.broadcast_to(peint, (len(P), 4)), T), c.lieu); arete(lot, P[T], lire(I, U[T]) * ton_, U[T], ton_, D=-d)
        for q in ("pleins", "dessins", "grilles", "loins"):
            if not getattr(b, q): continue
            P, N, X, F = b.tri(q); E = b.lum[q]
            for f in (0, 1, 2):
                k = F == f
                if not k.any(): continue
                lot = "loin" if q == "loins" else ("toujours", "fin", "pres")[f]
                if q == "pleins": C = np.clip(X[0][k] * E[k], 0, 1); ajouter("troncs", lot, {"position": P[k], "pigment": np.concatenate([o(C * 255), np.full((*C.shape[:2], 1), 255, "u1")], 2)}, b.lieu); arete("pres", P[k], C, N=N[k])
                else: C = np.clip(X[1][k] * E[k][:, :, None], 0, 1); C[:, :, 0] = np.where(allume(X[1][k][:, :, 0]), X[1][k][:, :, 0], C[:, :, 0]) if HEURE != "jour" else C[:, :, 0]; ajouter("dessins" if q == "loins" else q, lot, {"position": P[k], "uv": X[0][k], "tonA": o(C[:, :, 0] * 255), "tonB": o(C[:, :, 1] * 255), "tonC": o(C[:, :, 2] * 255)}, b.lieu)
                if q == "dessins" and f != 1 and not getattr(b, "sobre", False): arete("pres", P[k], ton_du_bord(X[0][k], C), N=N[k])
    for (nom, lot), M in sorted(G.items()):
        portee = PORTEE["grilles"] if nom == "grilles" else PRES if lot == "pres" else LOIN(0 if nom == "blanc" else 760) if lot == "loin" else PORTEE[lot]; plus = dict(lod=lot in ("pres", "loin"))
        if nom == "blanc":
            n = np.cumsum([0] + [len(A[0]) for A, _ in M]); A, T, case = coudre(*(np.concatenate([A[k] for A, _ in M]) for k in range(3)), np.concatenate([A[3] + i for (A, _), i in zip(M, n)]), np.concatenate([np.broadcast_to(l, (len(A[3]), 2)) for A, l in M])); paquet.maille(nom, -1, A, T, portee, case=case, **plus)
        elif nom == "barques": A, J = souder({k: np.concatenate([A[k] for A, _ in M]) for k in M[0][0]}); paquet.maille(nom, -1, A, J, 420., case=np.concatenate([np.broadcast_to(l, (len(A["position"]), 2)) for A, l in M]))
        else: A, J = souder({k: np.concatenate([A[k] for A, _ in M]) for k in M[0][0]}); paquet.maille(nom, 21 if nom == "grilles" else -1, A, J, portee, case=np.concatenate([np.broadcast_to(l, (len(A["position"]), 2)) for A, l in M]), **plus)
    if eau: P, C, f = (np.concatenate(q) for q in zip(*eau)); A, J = souder({"position": P.astype("f4"), "pigment": np.concatenate([o(C * 255), np.full((*C.shape[:2], 1), 255, "u1")], 2), "aFlot": f}); paquet.maille("reflet", 11, A, J, 260.)
    if flots:
        A, J, long = aretes(np.concatenate(bords[0]), np.concatenate(bords[1])); m = (A["position"] + A["aB"]) / 2; F = np.array(flots, "f4"); A["aFlot"] = F[np.linalg.norm(m[:, None, [0, 2]] - F[None, :, :2], axis=2).argmin(1)]; k = np.flatnonzero(long > .12); B = {n: v.reshape(len(long), 4, -1)[k].reshape(-1, *v.shape[1:]) for n, v in A.items()}; z = np.arange(len(k))[:, None] * 4; paquet.maille("lisseBarque", 21, B, np.concatenate([z + [0, 1, 2], z + [2, 1, 3]]), 120.)
    for lot, (T, C, U, tons, D) in Ar.items():
        if not T: continue
        A, J, long, suite = aretes(np.concatenate(T), np.concatenate(C), U=np.concatenate(U), ton=np.concatenate(tons), devant=True, D=np.concatenate(D)); m = (A["position"][::4] + A["aB"][::4]) / 2; pres = paquet.R.arbre.query(m[:, [0, 2]])[0]
        for k, d, l in ((long > .9, PRES, True), ((long <= .9) & (long > .2) & (pres < 50), PORTEE["aretine"], False)) if lot == "pres" else ((long > 1.2, LOIN(430), True),):
            if not k.any(): continue
            B = contours({n: v.reshape(len(k), 4, -1)[k].reshape(-1, *v.shape[1:]) for n, v in A.items()}, paquet.yeux, paquet.passages, *((LOD - 40, 480) if lot == "loin" else (0, LOD + 40) if l else (0, PORTEE["aretine"] + 30)), paquet.scene, [[q[k] for q in s] for s in suite], I); z = np.arange(len(B["position"]) // 4)[:, None] * 4
            if len(z): paquet.maille("lisseBlanc", 21, B, np.concatenate([z + [0, 1, 2], z + [2, 1, 3]]), d, lod=l)
