"""La voie verte repeinte (31/12), ce qui pousse : chaque arbre, buisson et plante que voie_plantes.py a semé (la « moisson » : sa place, son espèce, sa taille) est redessiné à la façon du petit col : des bouquets de feuilles (matière « jfeuilles ») et de vraies touffes d'herbe (« jherbe »). Rien ne change de place ; les troncs restent ceux de la moisson.
RÈGLE N° 1 (Kiki, 31/12) : rien n'apparaît sous nos yeux. On ne roule que sur le chemin : on sait d'avance à combien de mètres au plus près on passera de chaque plante. Son nombre de bouquets en découle (nombres), une fois pour toutes, dans tous les morceaux du décor et à toutes les distances : un arbre ne change plus jamais. Jamais une version « de près » remplacée par une version « de loin ».
(Essayé le 31/12 et jeté : des bouquets de moins en moins nombreux et de plus en plus gros en s'éloignant ; tous les arbres « respiraient », 63 000 points par image dans apparait.py contre 5 avant.) Seules les petites plantes ont une portée, très longue, au bout de laquelle elles rapetissent lentement. Une touffe d'herbe naît de la couleur du sol, toute petite, loin devant (portee_herbe). Les mêmes règles sont dans code/monde/voie.js."""
from functools import lru_cache
from pathlib import Path
import numpy as np
from scipy.spatial import cKDTree
import emballage, foret, planche, relief, sol_fin, voie_ouvrages, voie_plantes, voie_sud, voie_trace
from relief import lisse
import japon_arbres as A, japon_contours as CO
from japon_vert import Alea

PLANCHES = Path(__file__).resolve().parent.parent / "niveau-col"   # les dessins du petit col : bouquets, touffes
ARBRE, MINCE, BUISSON = (45., 6, 80), (44., 5, 26), (34., 1, 34)   # combien de bouquets par mètre de taille à un mètre, le moins, le plus : un arbre, un arbre mince, un buisson
ANNEAUX = np.array([0, 20, 36, 60, 78, 95, 120, 150, 185, 230, 350, 520.])   # les couches (blocs.js) : plus loin que ANNEAUX[r], un carreau ne dessine plus que ce qui se voit encore de là ; les mêmes dans voie.js
_a, _e = np.radians(212), np.radians(31); SOLEIL = np.array([np.cos(_e) * np.cos(_a), np.cos(_e) * np.sin(_a), np.sin(_e)])   # celui de soleil.js, dans le repère de japon_arbres : x, y vers le nord, la hauteur
A.SOLEIL = SOLEIL
T_ = A.TEINTES; T_.update({"chene": ((26, 54, 38), (62, 100, 46), (84, 124, 42), (196, 214, 78)), "hetre": ((24, 56, 42), (56, 104, 50), (72, 126, 42), (202, 232, 82)), "tilleul": ((30, 62, 44), (66, 110, 50), (90, 138, 46), (212, 232, 94)), "frene": ((30, 64, 48), (66, 112, 56), (84, 134, 52), (200, 226, 98)), "aulne": ((18, 48, 42), (42, 86, 50), (54, 102, 46), (164, 204, 82)),
    "peuplier": ((38, 74, 54), (82, 126, 66), (104, 146, 58), (214, 230, 118)), "saule": ((44, 80, 58), (96, 138, 76), (122, 162, 70), (220, 236, 134)), "bouleau": ((48, 84, 52), (92, 138, 64), (106, 150, 56), (208, 232, 106)), "epicea": ((12, 40, 42), (30, 72, 56), (36, 86, 50), (132, 182, 92)), "platane": ((36, 68, 44), (76, 118, 50), (102, 146, 46), (218, 234, 100)),
    "buisson": ((26, 58, 40), (58, 104, 48), (76, 122, 44), (190, 220, 86)), "houx": ((14, 44, 36), (36, 80, 48), (46, 94, 44), (138, 184, 84)), "ronce": ((26, 54, 38), (56, 98, 46), (74, 116, 42), (176, 206, 80)), "rousse": ((34, 58, 34), (80, 104, 44), (104, 124, 44), (200, 208, 90)), "noisetier": ((32, 66, 42), (72, 116, 48), (96, 142, 46), (212, 232, 98)),
    "osier": ((44, 78, 58), (92, 130, 80), (112, 148, 78), (206, 224, 142)), "roseau": ((44, 76, 44), (100, 136, 58), (124, 154, 58), (222, 228, 126)), "lierre": ((20, 54, 36), (48, 92, 44), (62, 108, 40), (156, 196, 72)), "ortie": ((24, 60, 38), (56, 108, 48), (72, 126, 44), (172, 212, 80)), "fougere": ((30, 70, 40), (74, 122, 48), (92, 146, 42), (196, 226, 84)),
    "genet": ((26, 58, 38), (62, 102, 46), (80, 126, 42), (170, 204, 76)), "jaune": ((104, 94, 38), (166, 142, 46), (222, 168, 26), (255, 232, 84)), "blanc": ((112, 128, 110), (176, 188, 160), (214, 214, 192), (255, 253, 242))})
F_, B_, P_, G_, T__, U_, L_, X_, K_ = ((0, 4), (4, 2), (8, 4), (12, 2), (14, 2), (16, 2), (26, 2), (28, 2), (24, 2))   # les cases de la planche (col_planche.CASES) : feuillu, bouleau, épicéa, pétales de genêt, tiges, buis, feuilles rondes, léger, fougère
# par dessin de la moisson : sa teinte, ses cases, combien de masses ; et parfois une seconde matière dans le haut (sa part, sa teinte, ses cases)
FAIRE = {"chene": ("chene", F_, 13), "hetre": ("hetre", F_, 13), "tilleul": ("tilleul", F_, 12), "frene": ("frene", F_, 12), "aulne": ("aulne", F_, 11), "peuplier": ("peuplier", F_, 11), "saule": ("saule", B_, 13), "bouleau": ("bouleau", B_, 11), "epicea": ("epicea", P_, 0), "platane": ("platane", F_, 5), "rameau": ("hetre", F_, 5), "baliveau": ("tilleul", X_, 4),
         "buisson": ("buisson", U_, 5), "houx": ("houx", U_, 5), "ronce": ("ronce", U_, 6), "noisetier": ("noisetier", F_, 5), "aubepine": ("buisson", U_, 5, .82, "blanc", L_), "sureau": ("noisetier", F_, 5, .5, "blanc", L_), "genet": ("genet", T__, 4, .85, "jaune", G_), "osier": ("osier", X_, 6), "ortie": ("ortie", U_, 5), "tapis": ("lierre", L_, 6), "fougere": ("fougere", K_, 2)}
HERBES = {"basse": (1,), "herbe": (0, 0, 1), "haute": (0, 2, 0), "fleurs": (3, 7, 3), "bouton": (3, 7), "ombelle": (3,), "epis": (2, 0), "sec": (2, 0, 1), "pervenche": (5,), "ail": (6,), "roseau": (2, 0, 2)}   # ce qui devient de l'herbe (les huit dessins de touffes.webp)
ARBRES = {"chene", "hetre", "tilleul", "frene", "aulne", "peuplier", "saule", "bouleau", "epicea"}
nom_ = lambda d: d.rstrip("123")
OUVERTURES = ((770, 840), (1715, 1790), (2080, 2140), (2655, 2725), (3035, 3090), (4865, 4935), (5225, 5290))   # de tel mètre à tel mètre, à droite : pas de buisson entre le chemin et l'Allier, un pré fleuri à la place ; les arbres restent et encadrent la vue
ouvert = lambda d, u, v: ((v > 0) & (d < 45)) * np.max([lisse(a - 4, a + 4, u) * lisse(b + 4, b - 4, u) for a, b in OUVERTURES], 0)


def hasard(x, z, k=0): return Alea((np.round(np.asarray(x) * 20).astype(np.int64) + 400000).astype(np.uint64) * np.uint64(1000003) + (np.round(np.asarray(z) * 20).astype(np.int64) + 400000).astype(np.uint64), k)
def bruit(x, z, l, graine):
    """un bruit doux de -1 à 1, le même partout au même endroit ; l : la taille d'une tache, en mètres"""
    x, z = np.asarray(x) / l + 1000, np.asarray(z) / l + 1000; i, j = np.floor(x).astype(np.int64), np.floor(z).astype(np.int64); u, v = x - i, z - j; u, v = u * u * (3 - 2 * u), v * v * (3 - 2 * v); q = lambda a, b: Alea(((i + a) * 7919 + (j + b) * 104729 + graine * 15485863).astype(np.uint64)).random() * 2 - 1
    return (q(0, 0) * (1 - u) + q(1, 0) * u) * (1 - v) + (q(0, 1) * (1 - u) + q(1, 1) * u) * v


# ---- la forme d'une plante : ses bouquets, dans la silhouette de l'ancien dessin
@lru_cache(None)
def silhouette(dessin):
    """la demi-largeur du dessin, du pied (0) à la cime (1), en part de sa hauteur"""
    X, Y, L, H, l, a = planche.DESSINS[dessin][:6]; p = np.asarray(foret.PLANCHE)[Y:Y + H, X:X + L, 1]; p = p > .46 * (255 if p.max() > 1.5 else 1); w = p.sum(1)[::-1] / L * .5 * l / a; v = np.linspace(0, 1, 41); w = np.interp(v, (np.arange(H) + .5) / H, np.convolve(np.pad(w, 12, "edge"), np.ones(25) / 25, "valid")); return w
@lru_cache(None)
def modele(dessin, graine, n):
    """n bouquets -> P (x, y, hauteur ; la plante fait 1 de haut), leur taille, leur lumière, leur profondeur ; les premiers sont les mieux répartis : ce sont eux qui restent au loin"""
    sorte = nom_(dessin); k = FAIRE[sorte][2]; h = np.random.default_rng(graine * 97 + sum(map(ord, dessin))); s = SOLEIL; w = silhouette(dessin); v = np.linspace(0, 1, 41); aire = 2 * np.trapezoid(w, v)
    if sorte == "epicea":
        k = int(np.clip(n / 3.6, 6, 24)); et = np.sort(np.arange(n) * 7 % k); j = np.arange(n) - np.searchsorted(et, et); nb = np.bincount(et, minlength=k)[et]; t = 1 - (1 - np.clip((et + h.normal(0, .13, n)) / (k - 1), 0, 1)) ** 1.25; r = .185 * (1 - t) ** .88 + .013; a = j * 6.283 / nb + et * 1.9 + h.normal(0, .25, n); P = np.c_[r * .46 * np.cos(a), r * .46 * np.sin(a), .03 + .94 * t - r * .1]; q = np.c_[np.cos(a), np.sin(a), np.full(n, .42)]; q /= np.linalg.norm(q, axis=1, keepdims=True); T = r * h.uniform(.8, 1., n) + .014, np.clip((q @ s) * .36 + .46, 0, 1), np.clip(.45 + .55 * t, 0, 1)
    else:
        W = np.interp(np.linspace(.04, .97, 60), v, w); c = np.cumsum(W ** 1.6 + 1e-6); vj = np.interp((np.arange(k) + h.uniform(.2, .8, k)) / k, c / c[-1], np.linspace(.04, .97, 60)); wj = np.interp(vj, v, w); r = np.minimum(h.uniform(.36, .52, k) * w.max(), wj * .8 + .04); e = np.maximum(wj - r * .85, 0) * h.uniform(.8, 1., k); a = np.arange(k) * 2.4 + graine * 1.7 + h.normal(0, .3, k); B = np.c_[e * np.cos(a), e * np.sin(a), vj, r]; B = np.r_[B, [[0, 0, vj.mean(), w.max() * .7]]]
        i = h.choice(k + 1, n, p=(p := B[:, 3] ** 2 * np.r_[np.ones(k), .35]) / p.sum()); q = A.boule(h, n); q[:, 2] = np.where(q[:, 2] < -.5, -q[:, 2], q[:, 2]); P = B[i, :3] + q * B[i, 3:4] * h.uniform(.72, 1., n)[:, None]; P[:, 2] = np.clip(P[:, 2], .06, .95); d = np.hypot(*P[:, :2].T); lim = np.interp(P[:, 2], v, w) * .92 + .01; P[:, :2] *= np.minimum(1, lim / np.maximum(d, 1e-6))[:, None]
        g = np.c_[P[:, :2] / max(w.max(), .05), (P[:, 2] - vj.mean()) * 2]; nn = q * .62 + g * .5; nn /= np.linalg.norm(nn, axis=1, keepdims=True) + 1e-6; lum = np.clip((nn @ s) * .84 + .34, 0, 1) * (.26 + .74 * A.cache(P + s * .02, B, i)) * 1.35; T = (1.32 * np.sqrt(aire / n) + .012) * h.uniform(.85, 1.2, n), np.clip(lum, 0, 1), np.clip(.55 * np.minimum(np.linalg.norm(g, axis=1), 1.1) + .45 * lisse(0, .8, P[:, 2]), 0, 1)
    o = [int(np.argmin(np.linalg.norm(P - P.mean(0), axis=1)))]; d = np.linalg.norm(P - P[o[0]], axis=1)   # les premiers : chacun le plus loin des précédents
    while len(o) < min(n, 14): j = int(np.argmax(d)); o.append(j); d = np.minimum(d, np.linalg.norm(P - P[j], axis=1))
    o = np.r_[o, np.setdiff1d(np.arange(n), o)]; return P[o], T[0][o], T[1][o], T[2][o]
NOMBRES = np.array([1, 2, 3, 4, 6, 8, 11, 16, 22, 30, 42, 58, 80])


class Lot:
    def __init__(s): s.L = []
    def mettre(s, *v): s.L.append(v)


def voile(M, x, z):
    """l'ombre au sol en ces points, dans toutes les fenêtres du pays"""
    from scipy import ndimage
    import voie_peinture
    o = np.zeros(len(x), "f4")
    for (x0, z0), m in zip(voie_trace.FENETRES, M):
        k = np.flatnonzero((x > x0) & (x < x0 + relief.COTE) & (z > z0) & (z < z0 + relief.COTE))
        if len(k): o[k] = np.maximum(o[k], ndimage.map_coordinates(m["om"], [(z[k] - z0) / voie_peinture.PX - .5, (x[k] - x0) / voie_peinture.PX - .5], order=1, mode="nearest", output="f4") / 255)
    return o


def feuillage(M, C, loin, passe):
    """les plantes de la moisson -> leurs bouquets. loin(x, z) : à combien de mètres de ce qu'on roule dans ce morceau ; ce qui ne se verrait que de plus près n'y est pas ; passe(x, z) : au plus près où l'on passera, de tout le parcours"""
    x, y, z, l, a = (np.asarray(C[k], float) for k in ("x", "y", "z", "l", "a")); D = np.array(C["dessin"]); ton = np.array([np.broadcast_to(t, 3) for t in C["ton"]]); d, pas = loin(x, z), passe(x, z); S = Lot(); sorte = np.array([nom_(q) for q in D]); g = hasard(x, z, np.asarray(C["no"]) % 7); graine = (g.random() * 5).astype(int); nuance = 1 + np.clip(g.normal(0, .085), -.18, .18)
    chaud = np.clip(1 + g.normal(0, .05), .88, 1.12); om = voile(M, x, z); taille = np.sqrt(l * a)
    for nom in np.unique(D):
        s_ = nom_(nom)
        if s_ not in FAIRE or s_ == "lierre": continue
        arbre = s_ in ARBRES; grand = arbre or s_ in ("platane", "rameau", "baliveau"); K = np.flatnonzero(D == nom); te, cases, _, *plus = FAIRE[s_]; f, peu, trop = ARBRE if arbre else MINCE if grand else BUISSON
        n0 = np.clip(f * (1 if arbre else 2 if grand else 1) * taille[K] / (pas[K] + (6 if grand else 4)), peu, 4 if s_ == "fougere" else trop); n0 = np.maximum(n0, 24) if s_ == 'epicea' else n0; n0 = n0 * (1.7 if s_ in ('aubepine', 'sureau') else 1); n0 = NOMBRES[np.minimum(np.searchsorted(NOMBRES, n0 * .88), len(NOMBRES) - 1)]
        for n in np.unique(n0):
            for gr in range(5):
                k = K[(n0 == n) & (graine[K] == gr)]
                if not len(k): continue
                P, t, lum, prof = modele(nom, gr, int(n)); N = len(k); r = np.repeat((np.full(N, 1e4) if arbre else 330 * np.maximum(a[k], .5))[:, None], n, 1); q, j = np.nonzero(r > d[k][:, None] - 2)
                if not len(q): continue
                kk = k[q]; fx = l[kk] / a[kk] / (planche.DESSINS[nom][4] / planche.DESSINS[nom][5]); X = (P[j, 0] * fx) * a[kk]; Y = (P[j, 1] * fx) * a[kk]; H = P[j, 2] * a[kk]   # la plante ne tourne pas sur elle-même : sa lumière est calculée
                e = hasard(x[kk], z[kk], j + 50); v = 1 - .55 * om[kk] * np.clip(1.3 - H / 10, 0, 1); T_l = np.where(np.asarray(ton[kk][:, 0] / ton[kk][:, 1] > 1.16) & (s_ == "ronce"), "rousse", te); so, cl = np.zeros((len(q), 3)), np.zeros((len(q), 3)); case = cases[0] + (e.random() * cases[1]).astype(int)
                if plus: autre = (e.random() < plus[0]) & (P[j, 2] > .3); T_l = np.where(autre, plus[1], T_l); case = np.where(autre, plus[2][0] + (e.random() * plus[2][1]).astype(int), case)
                L1 = np.clip(.56 + (lum[j] - .5) * 1.22, 0, 1)
                for u in np.unique(T_l): i = np.flatnonzero(T_l == u); so[i], cl[i] = A.couleurs(str(u), L1[i], prof[j][i], Alea(e.a[i], e.b[i] + np.uint64(300)), .06, v[i])
                w = nuance[kk][:, None] * np.c_[chaud[kk], np.ones(len(q)), 2 - chaud[kk]]; an = np.zeros(len(q)) if s_ == "fougere" else e.normal(0, .07 if s_ in ("epicea", "genet") else .12 if s_ in ("bouleau", "saule") else .55); tt = t[j] * a[kk] * np.sqrt(np.clip(fx, .5, 2)) * np.where(T_l == 'blanc', .72, 1); haut = {"fougere": .9, "epicea": .86, "bouleau": 1.12, "saule": 1.35}.get(s_, .92)
                S.mettre(np.c_[x[kk] + X, y[kk] + H, z[kk] - Y], tt, tt * haut, an, case, so * w, cl * w, e.random(), r[q, j])
                if s_ == "epicea":   # au cœur, un sapin entier (cases 30 et 31) : sans lui, on voit le ciel entre les étages et les pointes flottent
                    e = hasard(x[k], z[k], 3); w = nuance[k][:, None] * np.c_[chaud[k], np.ones(N), 2 - chaud[k]]; so, cl = A.couleurs(te, np.full(N, .40), np.full(N, .55), Alea(e.a, e.b + np.uint64(300)), .06, 1 - .3 * om[k])
                    S.mettre(np.c_[x[k], y[k] + .47 * a[k], z[k]], .37 * l[k] / (planche.DESSINS[nom][4] / planche.DESSINS[nom][5]), .57 * a[k], np.zeros(N), 30 + (e.random() * 2).astype(int), so * w, cl * w, e.random(), np.full(N, 1e4))
    for i in np.flatnonzero(sorte == "lierre"):   # autour d'un tronc : r, son rayon (voie_plantes.manchon)
        if d[i] > 150: continue
        r = max(.12, (l[i] - .3) / 2.7); n = int(14 * a[i] * (.5 + r)); e = hasard(np.full(n, x[i]), np.full(n, z[i]), np.arange(n) + 900); w = np.arange(n) * 2.4; q = np.c_[np.cos(w), np.sin(w), np.full(n, .3)]; lum = np.clip(q @ SOLEIL * .6 + .5, 0, 1); so, cl = A.couleurs("lierre", lum, np.ones(n), Alea(e.a, e.b + np.uint64(300)), .07, 1 - .5 * om[i]); t = np.full(n, .30) * e.uniform(.8, 1.25)
        S.mettre(np.c_[x[i] + (r + .06) * np.cos(w), y[i] + .1 + a[i] * (np.arange(n) + .5) / n, z[i] - (r + .06) * np.sin(w)], t, t, e.normal(0, .5), 26 + (e.random() * 2).astype(int), so, cl, e.random(), np.full(n, 190.))
    return [np.concatenate([np.broadcast_to(v[i], (len(v[0]), *np.shape(v[i])[1:])) for v in S.L]) for i in range(9)]


def ranger(R, x, z, pres, loin):
    """l'ordre où des cartes se peignent, la plus proche d'abord (on ne roule que dans un sens) -> leur carreau, leur rang ; près du chemin, des carreaux plus petits"""
    d = R.arbre.query(np.c_[x, z])[0]; c = np.where(d < 60, pres, loin); i, j = np.floor(x / c).astype(np.int64), np.floor(z / c).astype(np.int64); r = np.zeros(len(x), np.int64)
    for b in range(12): r |= (((i + 2048) >> b & 1) << 2 * b) | (((j + 2048) >> b & 1) << 2 * b + 1)
    cle = r | (c == loin).astype(np.int64) << 24; _, k = np.unique(cle, return_inverse=True); n = np.bincount(k); mx, mz = np.bincount(k, x) / n, np.bincount(k, z) / n; X = np.c_[R.chemin[0], R.chemin[1]][:R.saut]; d, u = cKDTree(X).query(np.c_[mx, mz]); P = X[np.clip(u - 12 - .6 * d, 0, len(X) - 1).astype(int)]; return cle, np.hypot(x - P[k, 0], z - P[k, 1]), np.where(c == loin, loin, pres)[np.arange(len(x))] * .71


def en_couches(cle, portee, rayon):
    """par carreau et par couche, combien de coins dessiner (blocs.js) : les cartes y sont rangées par portée, la plus longue d'abord"""
    _, q = np.unique(cle, return_inverse=True); c = np.searchsorted(ANNEAUX, portee + rayon + 3, side="right"); K = np.zeros((q.max() + 1, len(ANNEAUX)), "u4")
    for r in range(len(ANNEAUX)): K[:, r] = np.bincount(q, c > r, q.max() + 1) * 2   # deux triangles par carte
    return K
def couche(portee, rayon): return len(ANNEAUX) - np.searchsorted(ANNEAUX, portee + rayon + 3, side="right")


def emballer(paquet, R, V):
    cle, rang, ray = ranger(R, V[0][:, 0], V[0][:, 2], 16., 32.); rang = couche(V[8], ray) * 1e4 + rang; o = np.lexsort((rang, cle)); V = [v[o] for v in V]; cle, rang, ray = cle[o], rang[o], ray[o]   # les coins numérotés dans l'ordre où ils se dessinent : la carte graphique du vélo les calcule tous, du plus petit au plus grand numéro
    P, w, h, a, case, so, cl, mi, portee = V; n = len(P); Q = CO.contours(str(PLANCHES / "feuilles.webp"), 8, 4, 1, .40, 4)[case.astype(int)] * 256; m = np.where(mi > .5, -1., 1.)[:, None]; x, y = (Q[..., 0] - 128) / 125 * m * w[:, None], (128 - Q[..., 1]) / 125 * h[:, None]
    c, k = np.cos(a)[:, None], np.sin(a)[:, None]; X, Y = x * c - y * k, x * k + y * c; u, v = ((np.mod(case, 8) * 256)[:, None] + Q[..., 0]) / 2048, ((np.floor(case / 8) * 256)[:, None] + Q[..., 1]) / 1024; r = lambda q: np.repeat(q, 4, 0); k = np.arange(n)[:, None] * 4; deux = lambda q: np.concatenate([q, q]); O = emballage.octets
    paquet.maille("jfeuilles", -2, {"position": r(P), "aCoin": np.round(np.clip(np.stack([X, Y], 2).reshape(-1, 2) / 12, -1, 1) * 32767).astype("i2"), "uv": np.round(np.stack([u, v], 2).reshape(-1, 2) * 65535).astype("u2"), "aS": O(np.c_[r(so), r(np.where(portee > 2000, 255, np.minimum(portee / 8, 254)))]), "aK": O(np.c_[r(cl), np.zeros(4 * n)])}, np.concatenate([k + [0, 1, 2], k + [0, 2, 3]]), cle=deux(cle), rang=deux(rang))
    paquet.mailles[-1]["couches"] = paquet.tableau(en_couches(cle, portee, ray).ravel()); return n


# ---- le sol : retouché après le semis (voie_plantes.py lit la couleur du sol pour semer : la changer dans voie_peinture.py déplacerait les plantes)
def verdir(R, peint):
    """une pente sèche reste de l'herbe : dorée, jamais brune"""
    f, C = peint.f, peint.C.astype("f4"); herbe = lisse(.1, .4, f) * lisse(-.3, 1.2, voie_trace.polygone(voie_trace.TERRAIN, peint.X.ravel(), peint.Z.ravel()).reshape(f.shape)) * (~R.en_ile(peint.X.ravel(), peint.Z.ravel()).reshape(f.shape)); trop = np.maximum(C[..., 0] - .985 * C[..., 1], 0) * herbe
    C[..., 0] -= .85 * trop; C[..., 1] += .25 * trop; peint.C = C.astype(peint.C.dtype); return peint


def milieu(R, P): return 1.035 - .085 * np.clip(R.voie.place(*P.reshape(-1, 2).T)[0] / 2, 0, 1).reshape(P.shape[:-1] + (1,))   # le milieu du chemin, tassé par les roues, plus clair que ses bords


def grain():
    """le grain du sol, 7,4 m de côté, qui se répète : rouge, le chemin de sable (des grains, quelques petits cailloux clairs ou sombres, de larges nuances) ; vert, les brins de l'herbe rase, ceux du petit col"""
    import cv2; from PIL import Image
    n = 1024; g = np.random.default_rng(31); r = np.hypot(*np.meshgrid(np.fft.fftfreq(n, 1 / n), np.fft.fftfreq(n, 1 / n)))
    def bruit(c, l): q = np.fft.ifft2(np.fft.fft2(g.standard_normal((n, n))) * np.exp(-.5 * ((r - c) / l) ** 2)).real; return q / q.std()
    A = .020 * bruit(3, 2) + .022 * bruit(16, 8) + .040 * bruit(300, 90); C = np.zeros((n, n), "f4")
    for x, y, t, a, v in zip(g.uniform(0, n, 5200), g.uniform(0, n, 5200), g.gamma(2.2, .75, 5200) + .8, g.uniform(0, 180, 5200), g.choice([-1, 1, 1], 5200) * g.uniform(.05, .17, 5200)):
        for dx in (-n, 0, n):
            for dy in (-n, 0, n):
                if -20 < x + dx < n + 20 and -20 < y + dy < n + 20: cv2.ellipse(C, (int((x + dx) * 16), int((y + dy) * 16)), (int(t * 16), int(t * 11)), a, 0, 360, float(v), -1, cv2.LINE_AA, 4)
    herbe = np.asarray(Image.open(PLANCHES / "grain.webp").convert("RGB").resize((n, n)))[..., 1]; return np.dstack([np.clip(127.5 + 255 * (A + C), 0, 255), herbe, np.zeros((n, n))]).round().astype("u1")


# ---- l'herbe
HERBE, ACCOTEMENT, BERGE = (np.array(c, float) for c in ((152, 162, 111), (143, 151, 104), (104, 118, 84)))   # voie_verte.py
def reglage(c):   # ambiances.js
    l = (c @ [.2126, .7152, .0722])[:, None]; c = l + (c - l) * 1.15; c = c * [1.05, 1., .96] + np.array([0, .01, .04]) * (1 - c); return c + np.array([-.03, 0, .055]) * (1 - lisse(0, .55, l)) + np.array([.05, .02, -.03]) * lisse(.45, 1., l)
def au_soleil(C, base, om): g = np.maximum(reglage(base / 255), 0) ** 1.25 * [.95, 1., .60] * 1.9921875; return np.clip(C / 255 * g * (1 - om[:, None] * (1 - np.array([.40, .54, .80]))), 0, 1) * 255   # teinterSol de voie.js : la couleur du sol telle qu'on la voit
REF = au_soleil(np.array([[128., 128, 128]]), HERBE[None], np.zeros(1))[0]
def portee_herbe(W, H, cl): return np.minimum(66 + 62 * W + 80 * np.maximum(H - .8, 0), 300) * np.array([1., .9, .8, .7])[cl]   # et elle pousse sur les 40 derniers mètres (voie.js) ; un roseau, haut, se voit de plus loin


def pre(R, peint, M, morceau, u0, u1):
    """l'herbe d'un pré, tirée au mètre carré, la même dans deux morceaux voisins ; peu de touffes, mais vues de loin -> x, z, largeur, hauteur, dessin"""
    X = np.c_[R.chemin[0], R.chemin[1]][:R.saut]; s = max(0, int(u0) - 30), min(len(X), int(u1) + 280); L = []; ax = cKDTree(X[s[0]:s[1]]); lo, hi = X[s[0]:s[1]].min(0) - 100, X[s[0]:s[1]].max(0) + 100
    for q, (dens, a, b, large, haut, sortes) in enumerate(((5.5, .10, .8, .34, .22, (1, 1, 7, 1)), (5.6, .5, 2.2, .48, .36, (1, 0, 1, 1, 2)), (4.3, 1.9, 7., .76, .50, (0, 1, 2, 0, 0, 1, 1)), (1.5, 6.5, 14, 1.1, .66, (0, 2, 0, 1, 0)), (.34, 13, 36, 1.75, .80, (0, 2, 0, 0)), (.07, 34, 96, 2.2, .92, (0, 0, 2)))):
        c = 1 / np.sqrt(dens); i, j = np.meshgrid(np.arange(np.floor(lo[0] / c), hi[0] / c), np.arange(np.floor(lo[1] / c), hi[1] / c)); i, j = i.ravel(), j.ravel(); d = ax.query(np.c_[(i + .5) * c, (j + .5) * c], distance_upper_bound=b + 6)[0]; k = (d < b + 5) & (d > a); i, j = i[k], j[k]; g = Alea(((i + 60000) * 131071 + (j + 60000)).astype(np.uint64), 70 + q); x, z = (i + g.random()) * c, (j + g.random()) * c
        f = peint.lire(peint.f, x, z); w = R.eau(x, z); k = (f > a) & (f < b) & (w > .5) & (g.random() < np.minimum(lisse(a, a + .15 * (b - a), f), lisse(b, b - .25 * (b - a), f)) + .3); L.append(np.c_[x, z, np.full(len(x), large), np.full(len(x), haut), f, np.asarray(sortes)[(g.random() * len(sortes)).astype(int)], np.full(len(x), q)][k])
    return np.concatenate(L)


def herbe(paquet, R, peint, M, C, touffes, morceau, u0, u1, pres):
    x, z, W, H, f, K, rang_ = pre(R, peint, M, morceau, u0, u1).T; s = voie_plantes.Plantes.__new__(voie_plantes.Plantes); T = voie_ouvrages.terrains(R); morceau > 2 and [a.extend(b) for a, b in zip(T, voie_sud.terrains(R))]; s.releve(*T)
    j, i = ((z - relief.Z0) * 2).astype(int), ((x - relief.X0) * 2).astype(int); n = s.libre.shape[0]; ici = (i >= 0) & (j >= 0) & (i < n) & (j < n); libre = np.where(ici, s.libre[np.clip(j, 0, n - 1), np.clip(i, 0, n - 1)], 0.); g = hasard(x, z, 5)
    c = peint.lire(peint.C, x, z); om = voile(M, x, z); base = ACCOTEMENT + (HERBE - ACCOTEMENT) * lisse(0, .9, f)[:, None]; col = au_soleil(c, base, om); clair = au_soleil(c, base, om * 0); vert = clair[:, 1] - np.maximum(clair[:, 0], clair[:, 2]); plage = bruit(x, z, 1.9, 73) * .45 + bruit(x, z, 5.2, 74) * .7 + bruit(x, z, 17, 75) * .5
    d, u, _, cote = R.voie.place(x, z)[:4]
    k = ici & (libre > .35) & (vert > 14) & (g.random() < np.clip(.45 + 1.2 * plage, .02, 1) * (1 - .45 * lisse(.35, .75, om)))
    import voie_verte; k &= ~np.any([(u > a) & (u < b) & (d * cote > -g_) & (d * cote < e) for a, b, g_, e in voie_verte.PLANCHERS], 0)
    gros = np.flatnonzero((np.asarray(C["a"]) > .55) & (np.asarray(C["a"]) < 4)); B = cKDTree(np.c_[np.asarray(C["x"])[gros], np.asarray(C["z"])[gros]]); q, v = B.query(np.c_[x, z]); k &= q > .30 * np.asarray(C["l"])[gros][v]   # pas d'herbe au milieu d'un buisson
    n1, n2 = bruit(x, z, 9, 91), bruit(x, z, 13, 92); jour = ouvert(d, u, cote); fl = (om < .5) & (g.random() < .34 + .4 * jour); violet = np.interp(u, (500, 900, 1300, 2700, 3000, 4200, 5000, 6000), (.5, .5, -.3, -.4, .1, .4, 0, -.2))   # chaque partie du parcours a ses fleurs : violettes le long du lac et sous le bois, blanches dans les prés
    K = np.where(fl & (n1 > .25 + .5 * violet - .3 * jour), 3, np.where(fl & (n1 < -.38 + .5 * violet), 4, np.where(fl & (n2 > .4 - .3 * jour), 7, K))); K = np.where((om > .5) & np.isin(K, (2, 3, 4, 7)), 0, K); e = np.where(f < 1.1, g.uniform(.5, 1.5), g.uniform(.72, 1.28)) * (1 + .45 * plage); W, H = W * e, H * e * g.uniform(.85, 1.15) * np.select([K == 7, K == 3, K == 4], [.75, 1.08, 1.02], 1.)
    jardin = lisse(110, 90, u) * .5; H = H * (1 - jardin); Q = [np.c_[x, z, W, H, K][k]]
    # ce que la moisson avait déjà semé : ses plantes basses, ses touffes
    D = np.array(C["dessin"]); x, z, l, a = (np.asarray(C[q], float) for q in "xzla"); ton = np.asarray(C["ton"]); D = np.where((D == "pervenche") & (ton[:, 0] > ton[:, 2]), "ail", D)   # le même dessin servait aux deux, teinté en bleu ou en blanc
    for nom, sortes in HERBES.items():
        k = np.flatnonzero(D == nom); k = k[pres(x[k], z[k], 270)]
        if not len(k): continue
        fl = nom in ("pervenche", "ail"); m = np.maximum(1, np.round(l[k] / (.44 if fl else .62))).astype(int); r = np.repeat(k, m); i = np.arange(len(r)) - np.repeat(np.cumsum(m) - m, m); g = hasard(x[r], z[r], i * 7 + np.asarray(C["no"])[r] % 7 + 20); w, e = g.random() * 6.283, np.sqrt(g.random()) * .42 * l[r] * (np.repeat(m, m) > 1); Q.append(np.c_[x[r] + e * np.cos(w), z[r] + e * np.sin(w), np.clip(l[r], .45, .85) * g.uniform(.8, 1.2), np.clip(a[r], .34, .6) * g.uniform(.95, 1.25) if fl else a[r] * g.uniform(.75, 1.1) * (1.1 if nom == "roseau" else 1), np.asarray(sortes)[(g.random() * len(sortes)).astype(int)]])
    t = touffes; Q.append(np.c_[t[:, 0], t[:, 2], t[:, 3], t[:, 4], np.array([0, 1, 1, 1, 1, 1, 7, 3])[t[:, 5].astype(int)]]); x, z, W, H, K = np.concatenate(Q).T; k = (R.eau(x, z) > .3) & (W > .08); x, z, W, H, K = (q[k] for q in (x, z, W, H, K)); y = R.hauteur(x, z); q, h_, T_ = voie_verte.nappe_gardee(); s_ = sol_fin.dessus(np.c_[q[:, 0], h_, q[:, 1]], T_, np.c_[x, z]); s_ = np.where(np.isnan(s_), y, s_); k = np.abs(s_ - y) < .5; x, z, W, H, K, y = (q[k] for q in (x, z, W, H, K, s_)); g = hasard(x, z, 8);   # le pied sur le sol dessiné ; plus d'un demi-mètre d'écart : l'ouverture d'un tunnel, un quai, rien n'y pousse
    f = peint.lire(peint.f, x, z)
    om = np.mean([voile(M, x + a, z + b) for a, b in ((0, 0), (.5, 0), (-.5, 0), (0, .5), (0, -.5))], 0); col = au_soleil(peint.lire(peint.C, x, z), ACCOTEMENT + (HERBE - ACCOTEMENT) * lisse(0, .9, f)[:, None], om); vert = col[:, 1] >= col[:, 0]; col = np.where(vert[:, None], col, col * .4 + REF * (col.sum(1) / REF.sum())[:, None] * .6)   # l'herbe d'un sol de terre reste de l'herbe
    cl = np.searchsorted([.4, .6, .8], g.random()); col = col * np.clip(g.normal(1.08, .07), .9, 1.25)[:, None]; portee = portee_herbe(np.round(np.minimum(W, 2.5) * 100) / 100, np.round(np.minimum(H, 2.5) * 100) / 100, cl); cle, rang, ray = ranger(R, x, z, 8., 16.); rang = couche(portee, ray) * 1e4 + rang; o = np.lexsort((rang, cle)); x, y, z, W, H, K, col, cl, portee, cle, rang, ray = (q[o] for q in (x, y, z, W, H, K, col, cl, portee, cle, rang, ray))
    l_ = np.minimum(col.sum(1) / REF.sum(), 1.08)[:, None]; sec = (K == 2)[:, None]; col = np.where(sec, col * .45 + np.array([176, 168, 104]) * l_ * .55, col); fleur = K > 2.5; l_ = np.where(np.isin(K, (5, 6))[:, None], np.maximum(l_, .85), l_); col[fleur] = (np.array([152, 150, 142]) * l_)[fleur]; n = len(x); r = lambda q: np.repeat(q, 4, 0)
    E = CO.contours(str(PLANCHES.parent / "niveau-voie-verte/touffes.webp"), 4, 2, 3, .36, 4)[K.astype(int) % 8]; q = np.round(np.clip(np.stack([(E[..., 0] - .015) / .97, (1 - E[..., 1] - .01) / .975], 2), 0, 1) * 255).reshape(-1, 2); W, H = np.minimum(W, 2.5), np.minimum(H, 2.5); i = np.arange(n)[:, None] * 4; deux = lambda q: np.concatenate([q, q]); O = emballage.octets
    paquet.maille("jherbe", -1, {"position": r(np.c_[x, y - .012 - H * .035, z]), "aC": O(np.c_[r(col), r(K + 8 * cl)]), "aQ": O(np.c_[q, r(W * 100), r(H * 100)])}, np.concatenate([i + [0, 1, 2], i + [0, 2, 3]]), cle=deux(cle), rang=deux(rang)); paquet.mailles[-1]["couches"] = paquet.tableau(en_couches(cle, portee, ray).ravel()); return n


def troncs(paquet, M, pres, arbres):
    """les troncs de la moisson, tels quels, et le contour lissé de ceux qui sont près"""
    V = voie_plantes; L = []
    for noms, portee in ((("troncs",), V.TRONC), (("fines", "marques"), V.PORTEE)):   # marques : ce qui est dessiné sur l'écorce des bouleaux ; pas de contour à lisser
        G = [(m[n], n != "marques") for n in noms for m in M if m[n]]; T, C, F = (np.concatenate(v) for v in zip(*(m for m, _ in G))); trait = np.concatenate([np.full(len(m[0]), t) for m, t in G]); q = pres(T[:, 0, 0], T[:, 0, 2], portee + 60); T, C, F, trait = T[q], C[q], F[q], trait[q]; L.append((T[trait], C[trait])); K = emballage.octets(np.c_[C.reshape(-1, 3), np.repeat(F, 3)] * 255); q = np.c_[np.round(T.reshape(-1, 3) * 500), K].astype(np.int64); _, a, v = np.unique(q, axis=0, return_index=True, return_inverse=True); paquet.maille("troncs", -1, {"position": T.reshape(-1, 3)[a], "pigment": K[a]}, v.ravel(), portee)
    T, C = (np.concatenate(v) for v in zip(*L)); paquet.maille("lisseAretes", 21, *emballage.aretes(T, C.mean(1), arbres), portee=60); return len(T)


BUISSONS = "buisson", "ronce", "houx", "noisetier", "ortie", "osier", "sureau", "rousse", "genet", "baliveau"
SERRE = (5, 25), (1.12, .65)   # à 5 m du chemin, deux buissons se touchent sans se chevaucher ; dès 25 m, ils peuvent se mêler
def aere(C, d):
    """un buisson dont le pied est déjà dans un plus gros s'en va : on ne le voyait pas, et l'écran du vélo le payait (31/12 : 25 images/s à 230 m, un talus de 1 500 buissons les uns dans les autres). Jugé sur tout le parcours, le plus gros d'abord : pareil pour tous les morceaux. d : leur distance au chemin ; un buisson frôlé couvre l'écran, il coûte dix fois plus"""
    b = np.flatnonzero(np.isin([nom_(q) for q in C["dessin"]], BUISSONS)); X = np.c_[C["x"], C["z"]][b].astype(float); l = np.asarray(C["l"], float)[b] * np.interp(d[b], *SERRE) / 2; A = cKDTree(X); reste = np.ones(len(C["x"]), bool); la = np.zeros(len(b), bool)
    fleuri = np.isin([nom_(C["dessin"][i]) for i in b], ("genet", "sureau"))   # d'abord ceux qui fleurissent : ils font le caractère d'un endroit
    for i in np.argsort(-np.asarray(C["l"], float)[b] - 100 * fleuri, kind="stable"): j = np.array(A.query_ball_point(X[i], l[i] + l.max())); j = j[la[j]]; la[i] = not len(j) or bool((np.hypot(*(X[j] - X[i]).T) >= l[i] + l[j]).all())
    reste[b[~la]] = False; return reste


def deposer(paquet, R, peint, M, morceau, u0, u1, pres, loin, arbres):
    """les moissons de tous les morceaux, dans le paquet d'un seul"""
    C = {k: [v for m in M for v in m["cartes"][k]] for k in M[0]["cartes"]}; T = np.concatenate([m["touffes"] for m in M]); T = T[pres(T[:, 0], T[:, 2], 120)]; k = np.flatnonzero(pres(np.array(C["x"]), np.array(C["z"]), 1000) & aere(C, R.voie.place(np.array(C["x"]), np.array(C["z"]))[0])); C = {q: [v[i] for i in k] for q, v in C.items()} | {"no": k}
    D = np.array([nom_(q) for q in C["dessin"]]); d, u, _, v = R.voie.place(np.array(C["x"]), np.array(C["z"]))[:4]; k = np.flatnonzero(~((ouvert(d, u, v) > .5) & np.isin(D, BUISSONS))); C = {q: [w[i] for i in k] for q, w in C.items()}
    n = emballer(paquet, R, feuillage(M, C, loin, lambda x, z: cKDTree(np.c_[R.chemin[0], R.chemin[1]][:R.saut]).query(np.c_[x, z])[0])); t = herbe(paquet, R, peint, M, C, T, morceau, u0, u1, pres); return dict(bouquets=n, touffes=t, troncs=troncs(paquet, M, pres, arbres))
