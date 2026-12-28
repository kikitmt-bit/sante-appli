"""Qui est devant : deux plantes qui se touchent à l'image gardent toujours le même rang.
Une plante est une carte tournée vers la caméra, dessinée un peu en avant de sa place (son biais). Quand la route tourne, deux cartes voisines échangeaient leur place d'un coup : un coussin de thym passait devant l'autre, coupé en deux le temps d'une image
(26/12, mètre 641 ; 420 fois d'un bout à l'autre de l'île), et deux bouquets l'un au-dessus de l'autre se coupaient d'un trait droit. Ici, on choisit une fois pour toutes laquelle est devant, la plus proche de nous dès que c'est possible, et elle avance de ce qu'il faut : quelques centimètres en général, jamais devant un mur. Les quelques touffes d'herbe pour qui rien ne va s'en vont.
Rien ne dépend de l'heure : le même rang l'après-midi, au couchant et la nuit. Ce qui saute encore, avec la vraie caméra : python outils/grece_sauts.py"""
import numpy as np
from scipy.spatial import cKDTree

FOYER, BAS = 929., np.radians(10.5)   # l'écran du vélo, 1080 points de haut ; la caméra regarde un peu vers le bas
RECULS, MARGE = (4.4, 5.6, 6.7, 7.5), np.tan(np.radians(2))   # à combien de mètres derrière le vélo elle roule, de 3 à 15 m/s ; et en doublant, elle tourne un peu
POINTS, TROP = (150, 300, 600, 1200, 2500), 200   # à partir de combien de points en commun un échange compte ; si on ne peut pas mieux, il se fera de plus loin, quand elles sont petites
ESSAIS = sorted(((a * .175, e) for a in range(-6, 7) for e in (1., .85, .7, .55, .4, .25)), key=lambda q: abs(q[0]) + 1.6 * (1 - q[1]))   # une branche qui dépasse : de combien elle tourne, de combien elle se resserre
ENVERS = 2.   # passer devant une plante qui est pourtant plus proche de nous : deux fois plus gênant que d'avancer d'autant
ORDINAIRES = ("thym", "epis", "genet")   # une de moins ne se remarque pas ; un géranium, lui, a son pot


def regards(X, Z, fin):
    """d'où l'on regarde (tous les mètres), et vers où, selon l'allure : comme camera.js, sept mètres devant le vélo, jamais à plus de 0,2 radian de lui (à moins d'un degré près, à 4, 7 et 11 m/s)"""
    u, D = np.arange(fin), []; en = lambda m: np.c_[np.interp(m, np.arange(len(X)), X), np.interp(m, np.arange(len(X)), Z)] - np.c_[X[u], Z[u]]
    for r in RECULS: a, d = en(u + r), en(u + r + 7); h = np.arctan2(*a.T); e = (np.arctan2(*d.T) - h + np.pi) % (2 * np.pi) - np.pi; h += np.clip(e, -.2, .2); D.append(np.c_[np.sin(h), np.cos(h)])
    return np.c_[X[u], Z[u]], np.stack(D)


def paires(P, W, H, b, C, D, haut):
    """deux cartes qui se chevauchent à l'image, sur assez de points -> [(la première, la seconde, puis pour chaque regard : de combien la première est plus loin que la seconde, au moins et au plus ; les points en commun)]
    P : le pied (x, y, z) ; W : la demi-largeur ; H : la hauteur ; b : le biais"""
    A, gros = cKDTree(P[:, [0, 2]]), W > 1; petits = np.flatnonzero(~gros); Q = [petits[cKDTree(P[petits][:, [0, 2]]).query_pairs(2.02, output_type="ndarray")]]
    for i in np.flatnonzero(gros): j = np.array(A.query_ball_point(P[i, [0, 2]], W[i] + W.max() + .4, return_sorted=True)); j = j[(j != i) & (~gros[j] | (j > i))]; Q.append(np.c_[np.full(len(j), i), j])
    Q = np.concatenate(Q); i, j = Q.T; d = P[i] - P[j]; h = np.minimum(H[i] + d[:, 1], H[j]) - np.maximum(d[:, 1], 0); q = (np.hypot(d[:, 0], d[:, 2]) < W[i] + W[j] + .5 * np.abs(b[i] - b[j])) & (h > .02); Q, d, h = Q[q], d[q], h[q]; i, j = Q.T
    M = (P[i] + P[j]) / 2; V = cKDTree(C).query_ball_point(M[:, [0, 2]], FOYER * np.sqrt(h * 2 * np.minimum(W[i], W[j]) * .6 / POINTS[0])); c, s = np.cos(BAS), np.sin(BAS); L = []
    for n, v in enumerate(V):
        if not v: continue
        a, e, (i, j), m = d[n], h[n], Q[n], M[n]; v = np.sort(v); f = D[:, v].reshape(-1, 2); v = np.tile(v, len(RECULS)); x, z = m[0] - C[v, 0], m[2] - C[v, 1]; x, z = z * f[:, 0] - x * f[:, 1], x * f[:, 0] + z * f[:, 1]; k = (z > 1.8) & (np.abs(x) < 1.12 * z); v, f, z = v[k], f[k], z[k]
        cote = a[2] * f[:, 0] - a[0] * f[:, 1]; l = np.minimum(W[i] + cote, W[j]) - np.maximum(cote - W[i], -W[j]); q = np.maximum(l, 0) * e * (FOYER / z) ** 2 * .6; k = q > POINTS[0]
        if not k.any(): continue
        z, q, cote, loin, y = z[k], q[k], cote[k], (a[0] * f[:, 0] + a[2] * f[:, 1])[k], m[1] + max(a[1], 0) / 2 - haut[v[k]]; g = np.stack([(loin + u * MARGE * np.abs(cote)) / (c + np.clip(t / z, -.6, .6) * s) for u in (-1, 1) for t in (y, y + e)]); L.append((int(i), int(j), g.min(0), g.max(0), q))
    return L


def place(P, W, H, b, qui, murs, yeux, axe):
    """jusqu'où le biais de ces cartes peut aller sans passer devant un mur qui les cache, vues de 2 à 38 mètres avant elles"""
    p = P[qui]; j = cKDTree(yeux[:, [0, 2]]).query(p[:, [0, 2]])[1]; x, y = (q.ravel() for q in np.meshgrid((-.95, -.5, 0, .5, .95), (.1, .5, .9))); m = np.full(len(qui), 9.)
    for r in (1, 2, 3, 4, 5, 7, 9, 13, 19):
        i = np.maximum(j - r, 0); d, o = axe[i], yeux[i][:, None]; q = np.repeat(p[:, None], len(x), 1); X = x * W[qui][:, None]; q[..., 0] -= d[:, 1:] * X; q[..., 2] += d[:, :1] * X; q[..., 1] += y * H[qui][:, None]; e = q - o; l = np.linalg.norm(e, axis=2)
        t = murs.run(np.broadcast_to(o, e.shape).reshape(-1, 3).astype("f4"), (e / l[..., None]).reshape(-1, 3).astype("f4"), query="DISTANCE").reshape(l.shape); libre = (l - t - .03) / 1.35; m = np.minimum(m, np.where(((e[..., [0, 2]] * d[:, None]).sum(-1) > .5 * l) & (t < l) & (libre > b[qui][:, None] - .01), libre - .01, 9.).min(1))   # 1,35 : au bord de l'image, le biais compte davantage
    return m


def ranger(L, b, plafond, sorte):
    """les paires les plus visibles d'abord ; une carte avance de ce qu'il faut, jamais au-delà de son plafond, et ce qui passe devant elle avance avec elle ; de deux façons de faire, celle qui bouge le moins, et où la plus proche de nous reste devant -> les biais"""
    B, devant, derriere = b.copy(), {}, {}
    def avancer(u, h):   # tout ce que ça change ; rien, si c'est impossible
        neuf, pile = {}, [(u, h)] if h > B[u] else []
        while pile:
            k, h = pile.pop()
            if h > plafond[k] or len(neuf) > 200: return None
            if h > neuf.get(k, B[k]): neuf[k] = h; pile += [(m, h + c) for m, c in devant.get(k, ()) if neuf.get(m, B[m]) < h + c]
        return neuf
    def reculer(w, h): return {w: h} if h >= max([0., b[w] - .08, *(B[x] + c for x, c in derriere.get(w, ()))]) else None   # à défaut, celle de derrière recule, de huit centimètres au plus
    for i, j, bas, haut, points in sorted(L, key=lambda q: -q[4].max() * (1. if sorte[q[0]] != sorte[q[1]] else .5)):
        for assez, jeu in ((a, e) for a in POINTS for e in (.01, .002)):   # un centimètre de marge, ou deux millimètres s'il n'y a pas la place
            k = points > assez
            if not k.any(): break
            loin = float(((bas + haut)[k] * points[k]).sum() / points[k].sum()) / 2; choix = []   # de combien la première est derrière la seconde, en moyenne
            for u, w, c, envers in ((i, j, float(haut[k].max()) + jeu, loin), (j, i, jeu - float(bas[k].min()), -loin)):
                n = avancer(u, B[w] + c); n = reculer(w, B[u] - c) if n is None or w in n else n
                if n is not None: choix.append((sum(abs(h - B[x]) for x, h in n.items()) + ENVERS * max(envers, 0), u, w, c, n))
            if choix: _, u, w, c, n = min(choix, key=lambda q: q[0]); B[list(n)] = list(n.values()); devant.setdefault(w, []).append((u, c)); derriere.setdefault(u, []).append((w, c)); break
    return B


def ordonner(jardin):
    """toutes les cartes et toutes les touffes, une fois éclairées -> (combien ont avancé, combien sont parties)"""
    import grece_formes, grece_lumiere
    from grece_plantes import DESSINS
    s = jardin; K, T = s.K, np.array(s.touffe, float).reshape(-1, 6); n = len(K); P = np.r_[np.array([k[1:4] for k in K], float), T[:, :3]]; W = np.r_[[k[4] * .44 for k in K], T[:, 3] * .46]; H = np.r_[[k[5] * .92 for k in K], T[:, 4] * .92]; b = np.r_[[k[7] for k in K], s.pose_touffes[:, 2]]
    sorte = np.r_[[DESSINS[k[0]][6] for k in K], 100 + T[:, 5] * (T[:, 5] > 2)]; peu = np.r_[np.isin(s.B, ORDINAIRES), np.ones(len(T), bool)]; C, D = regards(*s.R.chemin[:2], s.R.arrivee + 10); yeux = s.murs.E; L = paires(P, W, H, b, C, D, yeux[np.minimum(np.arange(len(C)) // 2, len(yeux) - 1), 1])
    M, c = grece_formes.triangles(s.v.L)[:2]; qui = np.unique([q[:2] for q in L]); plafond = b + .2 + .3 * W + (W > 1) * (.15 + .3 * W); plafond[qui] = np.maximum(b[qui], np.minimum(plafond[qui], place(P, W, H, b, qui, grece_lumiere.Scene(M, c).S, yeux, s.murs.axe))); parties = set()
    for _ in range(3):
        B = ranger(L, b, plafond, sorte); trop = {min((i, j), key=lambda x: (not peu[x], W[x] * H[x])) for i, j, bas, haut, q in L if (k := q > TROP).any() and bas[k].min() < B[i] - B[j] < haut[k].max()}; trop = {x for x in trop if peu[x]}
        if not trop: break
        parties |= trop; L = [q for q in L if not parties & {q[0], q[1]}]
    else: B = ranger(L, b, plafond, sorte)
    s.K = [(*k[:7], float(B[i]), k[8]) for i, k in enumerate(K)]; s.pose_touffes[:, 2] = B[n:]; reste = np.array([x not in parties for x in range(len(P))]); s.oter({x for x in parties if x < n}); s.ton = s.ton[reste[:n]]; g = reste[n:]
    s.touffe = [t for t, r in zip(s.touffe, g) if r]; s.ton_touffes, s.pose_touffes = np.broadcast_to(s.ton_touffes, (len(T), 3))[g], s.pose_touffes[g]; return int((B > b)[reste].sum()), len(parties)


def branches(jardin):
    """une branche entre dans ses feuilles : son bout ne se voit jamais. S'il passe devant elles, ou se montre par un trou, elle tourne ou se resserre, le moins possible, jusqu'à ce qu'elles le cachent, vu de la route ; le petit tronc d'une bougainvillée se penche vers son premier bouquet, celui d'un citronnier s'arrête plus bas. Les autres ne bougent pas -> (combien ont bougé, combien de bouts se voient encore)"""
    from grece_plantes import DESSINS, dessiner
    s, plein = jardin, dessiner()[..., 1] > .46; C, D = regards(*s.R.chemin[:2], s.R.arrivee + 10); yeux = s.murs.E; haut = yeux[np.minimum(np.arange(len(C)) // 2, len(yeux) - 1), 1]; A, pres = cKDTree(C), cKDTree(np.array([(k[1], k[3]) for k in s.K])); B = np.array([str(b) for b in s.B]); L = s.v.L; ou = {id(b): i for i, b in enumerate(L)}; bouge = reste = 0
    for tube, sorte, o, k, r, ligne in s.branches:
        v = np.array(sorted(A.query_ball_point(o, 48.)), int); K = [s.K[i] for i in pres.query_ball_point(o, 2.2 * k) if B[i] == sorte]; f = D[:, v].reshape(-1, 2); v = np.tile(v, len(RECULS)); x, z = o[0] - C[v, 0], o[1] - C[v, 1]; x, z = z * f[:, 0] - x * f[:, 1], x * f[:, 0] + z * f[:, 1]; g = (z > 2.2) & (np.abs(x) < 1.12 * z + 1); v, f = v[g], f[g]
        def dehors(a, serre):   # la largeur de ce bout à l'image, ajoutée pour tous les endroits d'où il se voit
            t, P = 0., np.asarray(ligne(a, serre)[-2:], float)
            for u, w in ((1, 0), (1, r[-1]), (1, -r[-1]), (.82, 0)):
                p = P[0] + (P[1] - P[0]) * u; x, z = p[0] - C[v, 0], p[2] - C[v, 1]; x, z = z * f[:, 0] - x * f[:, 1] + w, x * f[:, 0] + z * f[:, 1]; vu = np.ones(len(v), bool)
                for nom, X, Y, Z, l, h, _, b, miroir in K:   # le rayon qui va de notre œil à ce bout, là où il traverse la carte
                    e, c = X - C[v, 0], Z - C[v, 1]; e, c = c * f[:, 0] - e * f[:, 1], e * f[:, 0] + c * f[:, 1]; i = (x * c / z - e) / l * (-1 if miroir else 1) + .5; j = 1 - (haut[v] + (p[1] - haut[v]) * c / z - Y) / h; d = DESSINS[nom]; g = (i > 0) & (i < 1) & (j > 0) & (j < 1) & (z - c + b > .05); vu[g] &= ~plein[(d[1] + j[g] * d[3]).astype(int), (d[0] + i[g] * d[2]).astype(int)]
                t += float((vu * r[-1] / z)[z > 2].sum())
            return t
        if not len(v) or not dehors(0., 1.): continue
        mieux = 9e9, 0., 1.
        for a, e in ESSAIS:
            if (t := dehors(a, e)) < mieux[0] - .001: mieux = t, a, e
            if not t: break
        t, a, serre = mieux; reste += t > 0
        if a or serre < 1: s.tronc(*o, ligne(a, serre), r, tube.pleins[0][2][0]); L[ou[id(tube)]] = L.pop(); bouge += 1
    return bouge, reste
