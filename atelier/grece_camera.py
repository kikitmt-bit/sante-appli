"""Ce que la caméra du jeu voit vraiment (code/cycliste/camera.js) : des rayons tirés dans son image, tout le long de la route. Un mur, une maison, un bout de sol que ces rayons touchent se dessine ; l'atelier n'enlève que le reste.
Avant (nuit du 24 au 25/12), on visait quelques points de chaque mur : 530 murs qui se voyaient un peu avaient été enlevés, et des maisons au loin manquaient un instant.
Une face vue de dos ne se dessine pas dans le jeu : le rayon la traverse."""
from concurrent.futures import ThreadPoolExecutor
import numpy as np

un = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
# les photos de la fin (PLANS d'arrivee.js) : d'où l'on regarde et vers où (devant, à droite, au-dessus de la route), l'angle ; elles regardent souvent en arrière
PHOTOS = [((2.5, -1.5, .42), (.1, 0, 1.02), 44), ((2.3, -.7, 1.15), (0, 0, 1.2), 38), ((.5, -3.2, .8), (.1, 0, .92), 38), ((2.9, -1, .5), (0, .05, .92), 58), ((2.6, -1.3, .4), (0, 0, .95), 56), ((1.9, -2, .7), (.1, 0, 1.12), 42), ((1.05, -1.05, 1.34), (0, .02, 1.36), 32),
          ((-.75, -1.4, .55), (.02, 0, .45), 42), ((-3, -1.1, .55), (3, .1, 1.45), 50), ((-2.5, .7, .5), (3, -.35, 1.5), 52), ((3.5, -1.3, 1.35), (-6, .5, 1.05), 52), ((3.2, 1.1, 1.25), (-6, -.9, 1), 52), ((4.7, .45, .8), (.6, -.92, 1.03), 41), ((3.7, -.1, .75), (-.4, -.3, 1), 40)]


class Corps:
    """tout ce que le jeu dessine, en triangles (n, 3, 3) ; mur : ceux qui ne se dessinent que de face ; perce : ceux au travers desquels on voit (une grille, une tonnelle).
    Deux scènes, selon le sens des faces : un mur sans épaisseur a deux faces au même endroit, le rayon tomberait sur l'une ou l'autre au hasard.
    lot : le carreau de chaque triangle ; portee : pour chaque carreau, son milieu et les distances entre lesquelles le jeu le dessine (n, 5) : la version simple d'une maison ne cache rien de près, la fine ne cache rien de loin"""
    def __init__(s, T, mur, perce, lot=None, portee=None):
        from embreex import rtcore_scene
        from embreex.mesh_construction import TriangleMesh
        T = np.ascontiguousarray(T, "f4"); N = np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]); a = N @ [.5311, .2173, .8190] > 0; s.L = []; s.lot, s.portee = lot, portee
        for k in (np.flatnonzero(a), np.flatnonzero(~a)):
            if len(k): S = rtcore_scene.EmbreeScene(); TriangleMesh(S, np.ascontiguousarray(T[k])); S.run(np.zeros((1, 3), "f4"), np.array([[0, 1, 0]], "f4"), query="OCCLUDED"); s.L.append((S, k, N[k], mur[k], perce[k]))

    def toucher(s, o, D, dos=False, fois=12, chacun=False):
        """ce qui se voit au bout de ces rayons, tirés d'un seul œil : les numéros des triangles ; dos : plutôt les murs vus de dos avant cela, et combien de fois (des trous dans le décor) ; chacun : aussi, pour chaque rayon, ce qu'il touche (-1 : le ciel)"""
        n = len(D); D = np.ascontiguousarray(D, "f4"); o = np.asarray(o, "f4"); loin, qui, travers = np.full(n, np.inf), np.full(n, -1), []
        if s.lot is not None: d = np.linalg.norm(s.portee[:, :3] - o, axis=1); bas, haut = s.portee[:, 3], s.portee[:, 4]; sur, peut = (d > bas + 2.5) & (d <= haut - 2.5), (d > bas - 2.5) & (d <= haut + 2.5)   # dessiné à coup sûr ; peut-être : la liste du jeu a jusqu'à deux mètres de retard
        for S, num, N, mur, perce in s.L:
            k, d = np.arange(n), np.zeros(n, "f4")
            for _ in range(fois):
                r = S.run(o + D[k] * d[k, None], D[k], output=1); p = r["primID"]; q = np.flatnonzero(p >= 0); k, p, l = k[q], p[q], d[k[q]] + r["tfar"][q]; derriere = ((N[p] * D[k]).sum(1) > 0) & mur[p]; ajoure = perce[p]
                if s.lot is not None: c = s.lot[num[p]]; derriere |= ~peut[c]; ajoure = ajoure | ~sur[c]
                passe = derriere | ajoure
                w = np.flatnonzero(~passe); w = w[l[w] < loin[k[w]]]; loin[k[w]], qui[k[w]] = l[w], num[p[w]]; w = derriere if dos else ajoure & ~derriere; travers.append((k[w], num[p[w]], l[w])); d[k[passe]] = l[passe] + .002; k = k[passe]
                if not len(k): break
        if dos: return np.concatenate([p[l < loin[k] - .15] for k, p, l in travers])
        vus = np.unique(np.concatenate([qui[qui >= 0], *(p[l < loin[k]] for k, p, l in travers)])); return (vus, qui) if chacun else vus


class Camera:
    def __init__(s, route): s.X, s.Z, s.Y, s.H = (np.asarray(a, float) for a in route)

    def place(s, m, cote=0., haut=0.):
        """un point de la route : à m mètres du départ, tant à droite, tant au-dessus ; la route finit par un saut (l'arrivée, puis le départ), qui ne se lisse pas"""
        n = len(s.X); i = int(np.floor(m)); t = m - i; i %= n; j = (i + 1) % n; t = 0. if abs(s.X[i] - s.X[j]) + abs(s.Z[i] - s.Z[j]) > 3 else t; h = s.H[i]; return np.array([s.X[i] * (1 - t) + s.X[j] * t + np.cos(h) * cote, s.Y[i] * (1 - t) + s.Y[j] * t + haut, s.Z[i] * (1 - t) + s.Z[j] * t + np.sin(h) * cote])

    def avancer(s, m, d):
        """d mètres plus loin, sans franchir le saut"""
        for _ in range(int(np.ceil(d))):
            i = int(np.floor(m)) % len(s.X); j = (i + 1) % len(s.X)
            if abs(s.X[i] - s.X[j]) + abs(s.Z[i] - s.Z[j]) > 3: break
            m += min(1., d); d -= 1
        return m

    def rayons(s, o, vers, tx, ty, monte, n, g):
        f = un(np.asarray(vers) - o); d = un(np.cross(f, [0, 1., 0])); h = np.cross(d, f); f, h = f * np.cos(monte) + h * np.sin(monte), h * np.cos(monte) - f * np.sin(monte); x, y = np.meshgrid(np.arange(n[0]), np.arange(n[1])); x, y = ((x.ravel() + g.random(x.size)) / n[0] * 2 - 1) * tx, ((y.ravel() + g.random(y.size)) / n[1] * 2 - 1) * ty
        return un(f + d * x[:, None] + h * y[:, None])

    def en_roulant(s, m, g, n):
        """la caméra, au mètre m de la route, derrière un cycliste qui roule plus ou moins vite ; l'image est plus grande que la vraie : elle s'incline dans les virages, un écran très large (21/9) voit plus loin sur les côtés, un téléphone tenu debout plus haut et plus bas -> l'œil, les rayons, et ceux qui servent (une croix : les quatre coins ne se voient jamais)"""
        u = g.random(); c = g.uniform(-1.2, 1.2); pied = s.place(m, c); o = pied + [0, 2.75 + .35 * u + g.uniform(-.3, .1), 0]; a = s.avancer(m, 4.4 + 3.1 * u); d = s.place(s.avancer(a, 7.), c * .5); b = s.place(a, c); d[1] = d[1] - (d[1] - pied[1]) * .88 - .25
        a0 = np.arctan2(b[0] - o[0], b[2] - o[2]); e = np.arctan2(d[0] - o[0], d[2] - o[2]) - a0; e = (e + np.pi) % (2 * np.pi) - np.pi; l = np.hypot(d[0] - o[0], d[2] - o[2])
        if abs(e) > .2: d[0], d[2] = o[0] + np.sin(a0 + np.sign(e) * .2) * l, o[2] + np.cos(a0 + np.sign(e) * .2) * l
        x, y = (((np.arange(q) + .5) / q * 2 - 1) * t for q, t in zip(n, (1.8, 1.04))); return o, s.rayons(o, d, 1.8, 1.04, .055, n, g), ((np.abs(y)[:, None] < .78) | (np.abs(x) < .62)).ravel()

    def en_photo(s, m, g, n):
        """une photo de la fin, d'un cycliste au mètre m"""
        de, vers, angle = PHOTOS[g.integers(len(PHOTOS))]; q = lambda p: s.place(s.avancer(m, p[0]) if p[0] > 0 else m + p[0], p[1], p[2]); o = q(de); t = np.tan(np.radians(angle / 2 + 2)); return o, s.rayons(o, q(vers), t, t, 0., n, g)

    def murs(s, scene, qui, cartes, combien, plages, fin, pas=.75):
        """qui se voit : pour chaque triangle bâti de la scène, qui : son propriétaire (les cartes d'abord, qui ne se voient que de face) ; plages : les mètres de la route de chaque morceau -> (combien, morceaux), des oui ou non"""
        M = np.arange(-8., fin, pas); G = np.random.default_rng(11).integers(0, 2 ** 31, (len(M), 2)); V = np.zeros((combien, len(plages)), bool); premier = scene.sol; n = premier + len(qui); C = Corps(scene.socle.T, np.r_[np.zeros(premier, bool), qui < cartes], np.zeros(n, bool))
        def un_oeil(i):
            g = np.random.default_rng(G[i]); m = M[i]; o, D, k = s.en_roulant(m, g, (360, 208)); p = np.concatenate([C.toucher(o, D[k]), C.toucher(*s.en_photo(max(m, 0.), g, (72, 72)))]) - premier; return i, np.unique(qui[p[p >= 0]])
        with ThreadPoolExecutor(4) as E:
            for i, q in E.map(un_oeil, range(len(M))): V[np.ix_(q, [a <= M[i] <= b for a, b in plages])] = True
        return V

    def bouts(s, C, qui, combien, L, longueur=8., images=6):
        """d'où se voit chaque chose : pour chaque bout de route (L : leurs numéros), six images, sur sa longueur et deux mètres de plus : le jeu ne refait sa liste que tous les deux mètres. Entre deux rayons voisins qui ne touchent pas la même chose, quatre de plus : une crête au loin ne fait qu'un point de haut -> (combien, bouts), des oui ou non"""
        V = np.zeros((combien, len(L)), bool); G = np.random.default_rng(12).integers(0, 2 ** 31, (len(L), 2))
        def une_image(m, g, x=405, y=225):
            o, D, k = s.en_roulant(m, g, (x, y)); vus, r = C.toucher(o, D[k], chacun=True); q = np.full(x * y, -2); q[k] = np.where(r < 0, -1, qui[r]); q, D = q.reshape(y, x), D.reshape(y, x, 3); a, b = (q[1:] != q[:-1]) & (np.minimum(q[1:], q[:-1]) > -2), (q[:, 1:] != q[:, :-1]) & (np.minimum(q[:, 1:], q[:, :-1]) > -2); A, B = np.r_[D[1:][a], D[:, 1:][b]], np.r_[D[:-1][a], D[:, :-1][b]]
            t = ((np.arange(4) + g.random((len(A), 4))) / 4)[..., None]; return np.r_[qui[vus], qui[C.toucher(o, un(A[:, None] * t + B[:, None] * (1 - t)).reshape(-1, 3))]]
        def un_bout(j):
            g = np.random.default_rng(G[j]); M = L[j] * longueur - .3 + (np.arange(images) + g.random(images)) / images * (longueur + 2.8); return j, np.unique(np.concatenate([une_image(m, g) for m in M]))
        with ThreadPoolExecutor(4) as E:
            for j, q in E.map(un_bout, range(len(L))): V[q, j] = True
        return V
