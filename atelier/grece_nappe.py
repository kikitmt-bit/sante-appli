"""La surface de l'île : une nappe de triangles pour tout le pays. Le bord de la route, celui des places et le rivage en sont des arêtes exactes ; dans l'eau, pas de sol : la mer est peinte par le jeu (grece.js)."""
from concurrent.futures import ThreadPoolExecutor
from types import SimpleNamespace
import numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from scipy.spatial import cKDTree
import grece_trace, maillage, relief
from grece_trace import MURETS, MURETS_HAUT, PLACES, demi, droite, ligne_muret, paquets, tirer
from relief import lisse

QUAI, ROUTE, RUELLE, TERRE = 1, 2, 3, 4   # ce qui se roule : le quai en grandes dalles, la route en béton clair, les ruelles en pierres aux joints blancs, les chemins de terre
U_QUAI, U_TROTTOIR, U_RUELLE, U_CAP, U_HAUT = 212, 1186, 1352, 3087, 3950   # au mètre de l'axe : la fin du quai, les premières maisons du village, le début des ruelles ; après la chapelle du cap, la petite route ; puis les dalles du monastère
SORTIE = {-1: 2650, 1: 2668}   # où finissent les dalles au pied des murs, à gauche et à droite : à la dernière maison, au début du mur de pierre
RUE = 172   # la rue qui continue vers le vieux village : pavée au pied de ses maisons elle aussi, jusqu'à ce mètre (sinon le bord dallé finissait en dents de scie au croisement)


def sorte(R, x, z):
    """de quoi est fait ce qui se roule, en chaque point"""
    S = np.zeros(len(x), int); d, u = R.voie.place(x, z, 60.)[:2]; D = np.full(len(x), 1e3)
    for nom, l in R.branches.items(): e = l.place(x, z, 60.)[0] - l.demi; k = e < D; D[k] = e[k]; S[k] = {"route": ROUTE, "ruelle": RUELLE, "terre": TERRE}[l.sorte]
    k = d - demi(u) < np.minimum(D, 0) + 1e-6; k |= d < demi(u); S[k] = np.where(u[k] < U_QUAI, QUAI, np.where((u[k] < U_RUELLE) | (u[k] > U_CAP) & (u[k] < U_HAUT), ROUTE, RUELLE))
    for nom, P in PLACES.items():
        k = grece_trace.polygone(P, x, z)
        if nom == "quai": k -= np.where(d > 8, 0, np.where(u < U_QUAI, 3, -99))   # le quai finit d'équerre sur la route, son arrondi compris
        k = k < 0; S[k] = QUAI if nom == "quai" else RUELLE
    return S


BORD = 1.1; PAVE = BORD + .03   # au village, les dalles vont jusqu'au pied des murs : 1,10 m de plus que ce qui se roule (une arête de la nappe y passe, à 4 cm près) ; les façades sont à 90 cm au plus : à la même distance qu'elles, un filet de terre se voyait au pied du mur
def murets(R):
    """les murets des places, un par bout : leurs points, et vers le dedans ; prolongés de deux mètres et demi sous celui de la rue, qui prend la suite (sinon un filet de dalles restait à l'angle)"""
    L = []; n = droite(R.axe)
    for nom, (q, _) in MURETS.items():   # devant l'ouverture d'un chemin aussi : un trait droit, d'un bout de mur à l'autre
        Q, dedans, libre = ligne_muret(R, nom, q); s = np.flatnonzero(np.diff(np.r_[False, libre, False]))
        for a, b in zip(s[::2], s[1::2]):
            if b - a < 6: continue
            P, D = Q[a:b], dedans[a:b]; d, u, _, c = R.voie.place(*P.T, 60.)[:4]
            for bout, colle in ((0, lambda x, y: np.r_[y[::-1], x]), (-1, lambda x, y: np.r_[x, y])):
                if d[bout] - demi(u[bout]) > 2.: continue
                k = u[bout] + np.sign(u[bout] - np.median(u)) * np.arange(-2., 5., .1); lire = lambda V: np.stack([np.interp(k, np.arange(R.n), V[:, i]) for i in (0, 1)], 1); w = lire(n) * c[bout]; X = lire(R.axe) + w * (demi(k) + .32)[:, None]; i = np.flatnonzero(grece_trace.polygone(PLACES[nom], *X.T) > .1)[:27:4]; w = -w[i]; w[:1] = D[bout]; P, D = colle(P, X[i]), colle(D, w)
            L.append((P, D))
    for c, (a, b) in MURETS_HAUT.items():   # ceux de la montée du monastère sont bas : une bande de dalles se voyait derrière, ses joints en pointillé. Le bord des dalles vient en douceur sous le muret, puis s'en écarte de même devant le parvis
        k = np.arange(max(a - 8, U_HAUT - 4), b - 8.9, .5); lire = lambda V: np.stack([np.interp(k, np.arange(R.n), V[:, i]) for i in (0, 1)], 1); w = lire(n) * c; L.append((lire(R.axe) + w * (demi(k) + .32 + (BORD - .28) * np.maximum(lisse(a, a - 6, k), lisse(b - 16, b - 10, k)))[:, None], -w))
    return L


COIN = np.array([(45.9, 13.2), (47.84, 13.2), (48.27, 17.55), (45.9, 17.55)])   # place de l'église : les dalles vont jusqu'au mur de la cour, une langue de sable y restait
def parterre(R):
    """le coin de terre devant la maison rose, place des moulins (« massif » de grece_village.py) : ce que son petit mur retient"""
    A = tirer([(-262.2, 30.4), (-279., 27.86)], .3); A = A[:int((R.voie.place(*A.T)[0] <= demi(1455) + .62).argmax())]; u = np.arange(int(R.voie.place(*A[-1:].T)[1][0]) + 1, 1466); return np.r_[A, (R.axe - droite(R.axe) * (demi(1455) + .62))[u]]


def dalles(R, x, z, f=None):
    """la distance au bord de ce qui se roule ; mais BORD, là où finissent les dalles, passe sous le muret d'une place : rien ne dépasse dehors, derrière lui"""
    f = R.roule(x, z) if f is None else f; g = np.array(f, float)
    if not hasattr(R, "murets"): R.murets, R.parterre = murets(R), parterre(R)
    for P, D in R.murets:
        i = np.flatnonzero((x > P[:, 0].min() - 2) & (x < P[:, 0].max() + 2) & (z > P[:, 1].min() - 2) & (z < P[:, 1].max() + 2)); p = np.c_[x[i], z[i]]; d, j = cKDTree(P).query(p, distance_upper_bound=2.) if len(i) else (i, i); k = np.flatnonzero(d < 2.); i, p, j = i[k], p[k], j[k]
        w = P[1:] - P[:-1]; n = np.c_[-w[:, 1], w[:, 0]] / np.hypot(*w.T)[:, None]; n *= np.where((n * D[:-1]).sum(1) > 0, -1, 1)[:, None]; m = np.maximum(j - 1, 0), np.minimum(j, len(P) - 2)   # n : vers le dehors
        a, b = ((p - P[k]) - w[k] * np.clip(((p - P[k]) * w[k]).sum(1) / (w[k] * w[k]).sum(1), 0, 1)[:, None] for k in m); q = np.hypot(*a.T) - np.hypot(*b.T); n = n[m[0]] * (q < 1e-6)[:, None] + n[m[1]] * (q > -1e-6)[:, None]; a = np.where(q[:, None] < 0, a, b); d = np.hypot(*a.T) * np.where((a * n).sum(1) > 0, 1, -1)   # à un angle, les deux côtés comptent
        w = lisse(1.2, .3, np.abs(d)) * lisse(0, .2, g[i]); g[i] = g[i] * (1 - w) + (BORD + .04 + d) * w   # jamais sur ce qui se roule : les deux bords se croiseraient
    pres = lambda P: np.flatnonzero((x > P[:, 0].min() - 3) & (x < P[:, 0].max() + 3) & (z > P[:, 1].min() - 3) & (z < P[:, 1].max() + 3)); i = pres(R.parterre); g[i] = np.maximum(g[i], BORD - grece_trace.polygone(R.parterre, x[i], z[i])); i = pres(COIN); g[i] = np.minimum(g[i], BORD + grece_trace.polygone(COIN, x[i], z[i])); return g


def pave(R, x, z, f):
    """ce qui est pavé sans se rouler, au bord des ruelles et des places du village ; f : la distance au bord de ce qui se roule"""
    k = (f >= 0) & (f < PAVE + 1.4); k[k] &= (f[k] < PAVE) | (grece_trace.polygone(COIN, x[k], z[k]) < .05); k[k] = dalles(R, x[k], z[k], f[k]) < PAVE; i = np.flatnonzero(k)
    if not len(i): return k
    a, b = x[i], z[i]; d, u, _, c = R.voie.place(a, b, 60.)[:4]; 
    pres = [np.where(((u > U_TROTTOIR) & (u < np.where(c > 0, SORTIE[1], SORTIE[-1]))) | (u > U_HAUT), d - demi(u), 99.)]
    for nom, P in PLACES.items():
        if nom not in ("quai", "cap"): pres.append(grece_trace.polygone(P, a, b))
    l = R.branches["haute"]; pres.append(l.place(a, b, 60.)[0] - l.demi); l = R.branches["suite"]; e, w = l.place(a, b, 60.)[:2]; pres.append(np.where(w < RUE, e - l.demi, 99.)); pres = np.sort(np.array(pres), 0); k[i] = (pres[0] < PAVE + .02) | (pres[1] < 8.); return k   # entre deux bords pavés, l'arrondi l'est aussi


def aretes(R):
    """les lignes que la nappe doit suivre, à l'intérieur de ce qui se roule : là où deux sols différents se touchent"""
    L = []
    def garder(q, champ):   # les bouts de la ligne q qui sont dans ce qui se roule
        k = champ(q); i = np.flatnonzero(np.diff(np.r_[False, k, False])); L.extend((maillage.simplifier(q[a:b], False, .01, 3.), False) for a, b in zip(i[::2], i[1::2]) if b - a > 2)
    n = droite(R.axe); de = demi(np.arange(R.n))[:, None]
    for nom, l in R.branches.items():
        k = int(np.hypot(*(R.axe - l.P[0, :2]).T).argmin()); u = np.arange(max(0, k - 14), min(R.n, k + 31)); c = l.sens; q = (R.axe + n * de * c)[u]; memes = sorte(R, *(l.P[30:31, :2].T))[0] == sorte(R, *R.axe[k:k + 1].T)[0]
        if not memes: garder(np.stack([np.interp(np.arange(0, len(q) - 1, .25), np.arange(len(q)), q[:, i]) for i in (0, 1)], 1), lambda p: R.roule(*p.T) < -.06)
    dedans = lambda p: R.roule(*p.T) < -.06
    for u in (U_QUAI, U_RUELLE, U_CAP, U_HAUT): p, w = R.axe[u], n[u]; d = demi(u) + (6. if u in (U_QUAI, U_CAP) else 0); garder(tirer([p - w * d, p + w * d], .25), dedans)   # en travers de la route
    tour = lambda p: (R.roule(*p.T) > .06) & (R.roule(*p.T) < .84)   # le bout des dalles au pied des murs : coupé d'équerre
    for u, c in ((U_TROTTOIR, -1), (U_TROTTOIR, 1), (SORTIE[-1], -1), (SORTIE[1], 1), (U_HAUT, -1), (U_HAUT, 1)): p, w = R.axe[u], n[u] * c; garder(tirer([p + w * (demi(u) - .1), p + w * (demi(u) + (.24 if (u, c) == (U_HAUT, 1) else 1.1))], .03), tour)   # à droite, en haut, les dalles s'arrêtent déjà sous le muret
    l = R.branches["suite"]; p, w = l.P[RUE, :2], droite(l.P[:, :2])[RUE]; [garder(tirer([p + w * c * (l.demi - .1), p + w * c * (l.demi + 1.1)], .05), tour) for c in (-1, 1)]
    return L


LOIN = 380.   # passé cette distance de ce qu'on roule, plus de bord de route dans la nappe : l'image du pays le montre assez
DEVANT = {1985: 420, 2690: 800, 3440: 3000}   # au bout de chaque morceau (en mètres de l'axe) : jusqu'où, devant, son sol est celui du suivant ; peu à la fin du premier, où le village cache tout
def partager(R, u, suite):
    """le sol du morceau suivant, repris tel quel devant le passage, au mètre u de l'axe : au moment où l'un remplace l'autre, pas un triangle ne bouge -> devant(p), ses points, ses arêtes, et où celles-ci passent la limite"""
    P, A = suite; J = R.axe[u]; t = R.axe[u + 3] - R.axe[u - 3]; t = t / np.hypot(*t); devant = lambda p: ((p - J) @ t > -30) & (np.hypot(*(p - J).T) < DEVANT[u]); k = devant(P); a = k[A]; coupees = A[a[:, 0] != a[:, 1]]; coupees = np.where(k[coupees[:, :1]], coupees, coupees[:, ::-1])
    return devant, P[k], P[A[a.all(1)]], P[coupees[:, 0]], limite(devant, P[coupees[:, 0]], P[coupees[:, 1]])


def limite(devant, a, b):
    """où chaque segment, de a (devant) à b (derrière), passe la limite"""
    a, b = a.copy(), b.copy()
    for _ in range(24): m = (a + b) / 2; k = devant(m)[:, None]; a, b = np.where(k, m, a), np.where(k, b, m)
    return (a + b) / 2


def reprendre(L, suite):
    """les lignes de ce morceau s'arrêtent à la limite, celles du suivant prennent la relève au même point"""
    devant, points, aretes_, bouts, passe = suite; M, C = [], []
    for Q, ferme in L:
        Q = np.r_[Q, Q[:1]] if ferme else Q; k = devant(Q)
        if not k.any(): M.append((Q[:-1] if ferme else Q, ferme)); continue
        for i in range(len(Q) - 1):
            if k[i] and k[i + 1]: continue
            a, b = Q[i], Q[i + 1]
            if k[i] or k[i + 1]: c = limite(devant, Q[i + (not k[i])][None], Q[i + k[i]][None])[0]; C.append(c); a, b = (c, b) if k[i] else (a, c)
            if np.hypot(*(b - a)) > .02: M.append((np.array([a, b]), False))
    if len(C) and len(passe): d, i = cKDTree(np.array(C)).query(passe); passe = np.where((d < .3)[:, None], np.array(C)[i], passe)
    M += [(np.array([a, b]), False) for a, b in zip(bouts, passe) if np.hypot(*(b - a)) > .02]; return M + [(e, False) for e in aretes_] + [(p[None], True) for p in points]


def accorder(P, T, P1, T1):
    """quatre points en carré se coupent aussi bien par une diagonale que par l'autre : ici, toujours comme dans le morceau suivant (P1, T1) -> les triangles"""
    d, i = cKDTree(P1).query(P); i = np.where(d < .004, i, -1); a = np.sort(i[T], 1); b = np.sort(T1, 1); n = len(P1); cle = lambda q: (q[:, 0].astype(np.int64) * n + q[:, 1]) * n + q[:, 2]
    ici = np.flatnonzero((a[:, 0] >= 0) & ~np.isin(cle(a), cle(b))); la = np.flatnonzero(np.isin(T1, i[T[ici]]).all(1) & ~np.isin(cle(b), cle(a[a[:, 0] >= 0]))); G = np.r_[a[ici], b[la]].astype(np.int64); m = len(ici)   # ceux d'ici et ceux de là-bas qui ne vont pas ensemble
    cotes = np.concatenate([G[:, [0, 1]], G[:, [1, 2]], G[:, [0, 2]]]); c = cotes[:, 0] * n + cotes[:, 1]; qui = np.tile(np.arange(len(G)), 3); _, k = np.unique(c, return_inverse=True); lien = coo_matrix((np.ones(len(k)), (qui, k + len(G))), shape=(len(G) + k.max() + 1,) * 2); groupe = connected_components(lien, directed=False)[1][:len(G)]   # rangés par taches
    retour = np.zeros(n, np.int64); retour[i[i >= 0]] = np.flatnonzero(i >= 0); oter, mettre = np.zeros(len(T), bool), []
    for g in np.unique(groupe):
        j = np.flatnonzero(groupe == g); bord = [set(), set()]
        for x in j:
            for e in ((0, 1), (1, 2), (0, 2)): bord[int(x >= m)] ^= {(int(G[x, e[0]]), int(G[x, e[1]]))}
        if bord[0] == bord[1]: oter[ici[j[j < m]]] = True; mettre.append(retour[T1[la[j[j >= m] - m]]])   # le même contour : l'un remplace l'autre
    return np.r_[T[~oter], *mettre]


def surface(R, u0, u1, suite=None):
    """la nappe vue depuis la route, du mètre u0 au mètre u1 de l'axe : serrée près d'elle, large au loin ; suite : les points, les arêtes et les triangles du morceau suivant, repris devant le passage -> points, hauteurs, triangles, arêtes"""
    champ = lambda g, L: SimpleNamespace(lignes=L, hauteur=lambda x, z, t: (0, 0, paquets(g, x, z), 0)); bord = lambda P: SimpleNamespace(P=tirer([*P, P[0]], .5)); X, Z, _ = R.chemin; u = R.voie.place(X, Z)[1]; i = (u >= u0 - 40) & (u <= u1 + 40); chemin = X[i], Z[i]; A = cKDTree(np.c_[chemin]); pres = lambda p, d: A.query(p)[0] < d
    with ThreadPoolExecutor(3) as E: K, B, W = (j.result() for j in (*(E.submit(maillage.contours, champ(g, [*R.lignes, *(bord(P) for P in PLACES.values())]), (n,)) for g, n in ((R.roule, 0), (lambda x, z: dalles(R, x, z), BORD))), E.submit(maillage.contours, champ(R.eau, [R.rive, *(bord(I) for I in grece_trace.ilots())]), (0,)))); K |= B
    L = []; suites = lambda k: (lambda i: zip(i[::2], i[1::2]))(np.flatnonzero(np.diff(np.r_[False, k, False])))
    for v, tol in ((0, .01), (BORD, .04)):   # le bord de ce qui se roule, puis l'accotement ; jamais tout contre l'eau, qui a déjà son arête
        for p, f in K[v]: k = (R.eau(*p.T) > (.35 if v == 0 else .9)) & pres(p, LOIN if v == 0 else 160); L += [(maillage.simplifier(p, True, tol, 3.5), True)] if k.all() and f else [(maillage.simplifier(p[a:b], False, tol, 3.5), False) for a, b in suites(k) if b - a > 4]
    for p, f in W[0]:   # le rivage : fin près de nous
        k = pres(p, LOIN); p = np.r_[p, p[:1]] if f else p; k = np.r_[k, k[:1]] if f else k; c = np.r_[0, np.flatnonzero(np.diff(k)) + 1, len(p) - 1]; q = [maillage.simplifier(p[a:b + 1], False, *((.06, 5.) if k[(a + b) // 2] else (1.1, 60.))) for a, b in zip(c, c[1:]) if b > a]; L.append((np.concatenate([*(s[:-1] for s in q[:-1]), q[-1]]), False))
    L += [(p, f) for p, f in aretes(R) if pres(p, 200).any()]; gz, gx = np.gradient(R.T); T1 = suite and (suite[0], suite[2]); suite = suite and partager(R, u1, suite[:2]); L = reprendre(L, suite) if suite else L
    def hauteur(x, z, tout=False):   # avec la pente du sol : une falaise a droit à des triangles plus grands qu'un pré
        if not tout: return R.hauteur(x, z)
        h, f, _, _ = R.hauteur(x, z, True); return h, f, np.clip(f, -50, 900) + 100 + 1000 * np.round(np.clip(np.hypot(R.lire(gx, x, z), R.lire(gz, x, z)), 0, 3) * 10) + (1e6 * suite[0](np.c_[x, z]) if suite else 0), f
    def tolerance(d, c): repris, c = c > 9e5, c % 1e6; raide, f = np.floor(c / 1000) / 10, c % 1000 - 100; return np.where(repris, 1e9, 1) * np.where((f < BORD + .05) & (d < LOIN), .014 + .0009 * d, (.05 + .0045 * d + 1.2e-5 * np.minimum(d, 900) ** 2) * (1 + 1.4 * raide))
    P, h, T, A = maillage.tisser(SimpleNamespace(hauteur=hauteur), L, chemin, tolerance, vite=True); c = P[T].mean(1); T = T[R.eau(*c.T) > 0]; return P, h, accorder(P, T, *T1) if T1 else T, A   # dans l'eau : rien
