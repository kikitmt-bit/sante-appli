"""Fabrique niveau/ : la route, le relief, la végétation et les ouvrages du petit col.   python atelier/niveau.py [--vite : sans arbres ni herbe] [--essai : fichiers moins serrés, plus vite écrits]

    trace.py      les routes et le chemin du cycliste          peinture.py   la lumière du sol et les ombres
    relief.py     les hauteurs                                 foret.py      les arbres, les buissons, l'herbe
    maillage.py   la surface, en triangles                     ouvrages.py   les ponts, les glissières, les panneaux
    planche.py    les dessins des feuillages                   emballage.py  la mise en paquet
Le ciel, les nuages, les montagnes du fond et le grain du sol (niveau/*.webp, atelier/montagnes.npz) sont repris tels quels ; les touffes d'herbe viennent de herbes.py."""
import hashlib, pickle, sys, time
from concurrent.futures import ProcessPoolExecutor, ThreadPoolExecutor
from pathlib import Path
import numpy as np
from PIL import Image
import emballage, maillage, peinture, relief, trace, visibilite

ICI = Path(__file__).resolve().parent; SORTIE = ICI.parent / "niveau"; T0 = time.time(); dire = lambda *a: print(f"{time.time() - T0:5.1f} s ", *a, flush=True)
HERBE, ACCOTEMENT, GOUDRON, TERRE, BLANC, BERGE, RIVE, EAU, REFLET = (np.array(c, float) for c in ((152, 162, 111), (143, 151, 104), (86, 89, 98), (154, 146, 117), (184, 184, 178), (104, 126, 96), (66, 112, 128), (104, 156, 164), (142, 184, 184)))


def garder(nom, sources, f):
    """un calcul long, gardé dans dist/ tant que ses sources ne changent pas"""
    cle = hashlib.md5(b"".join((ICI / s).read_bytes() for s in sources)).hexdigest()[:10]; c = ICI.parent / "dist" / f"{nom}-{cle}.pkl"
    if not c.exists(): c.parent.mkdir(exist_ok=True); [v.unlink() for v in c.parent.glob(nom + "-*.pkl")]; c.write_bytes(pickle.dumps(f()))
    return pickle.loads(c.read_bytes())


def bande(l, u0, u1, d0, d1):
    """un rectangle à plat le long d'une ligne : des abscisses u0 à u1, des écarts d0 à d1 (4 coins)"""
    i = lambda u: np.array([np.interp(u, np.arange(l.n), l.P[:, k]) for k in (0, 1)]); a, b = i(u0), i(u1); t = (b - a) / np.hypot(*(b - a)); n = np.array([-t[1], t[0]]); return np.array([a + n * d0, b + n * d0, b + n * d1, a + n * d1])


def ruban(l, u0, u1, d, n=5):
    """un long trait, large de 2 d, qui suit la courbe de la ligne : un côté à l'aller, l'autre au retour (2 n coins)"""
    u = np.linspace(u0, u1, n); x = np.stack([np.interp(u, np.arange(l.n), l.P[:, k]) for k in (0, 1)], 1); t = np.gradient(x, axis=0); t /= np.hypot(*t.T)[:, None]; m = np.c_[-t[:, 1], t[:, 0]] * d; return np.r_[x - m, (x + m)[::-1]]


def voies(R):
    """les routes en goudron, chacune d'un seul tenant (celle qui passe sur le pont est coupée en deux dans R.lignes)"""
    p = R.ponts[0]; return [trace.Ligne("V", p["P"], p["demi"], "grande")] + [l for l in R.lignes if l.sorte == "route"]


def carrefours(R, sorte):
    """chaque bout d'une ligne de cette sorte posé sur une route : (la ligne, son bout 0 ou n - 1, le sens où elle s'éloigne, la route qui la porte, à quel mètre de cette route)"""
    for l in R.lignes:
        for u, s in ((0, 1), (l.n - 1, -1)):
            for w in voies(R):
                d, m = w.place(l.P[u:u + 1, 0], l.P[u:u + 1, 1])[:2]
                if l.sorte == sorte and w.nom != l.nom and d[0] < w.demi: yield l, u, s, w, float(m[0])


TRAIT, PAS = 3, 8   # la ligne pointillée : un trait de 3 m tous les 8 m, d'un bout à l'autre de la grande route, devant les chemins et les carrefours aussi
def pointilles(R):
    """(4 coins, mètre, sur le pont ?) de chaque trait : une seule règle, pour la route comme pour le tablier (ouvrages.py)"""
    p = R.ponts[0]; V = voies(R)[0]
    for u in range(V.n % PAS + 330, V.n - 330, PAS): yield bande(V, u, u + TRAIT, -.06, .06), u, p["a"] - TRAIT - 3.1 < u < p["b"] + 3.1


def marques(R):
    """ce qui est peint à plat, (4 coins, ou un ruban, et la couleur) : la ligne pointillée de la grande route, les bandes des carrefours, les reflets du ruisseau"""
    L = [(q, BLANC) for q, _, pont in pointilles(R) if not pont]; E = next(l for l in R.lignes if l.sorte == "eau"); goudron = lambda q: R.hauteur(q[:, 0], q[:, 1], True)[3]; pres = trace.cKDTree(np.c_[R.chemin[0], R.chemin[1]])
    # une route qui arrive sur une autre : au milieu, un trait plein de 12 m ; en travers de la voie qui arrive, le « cédez le passage », de l'axe jusqu'au bord
    for l, u, s, w, _ in carrefours(R, "route"):
        L.append((ruban(l, u + s * (w.demi + .95), u + s * (w.demi + 13), .055), BLANC))
        for k in range(8):
            d = .2 + k * .95; q = bande(l, u + s * (w.demi + .35), u + s * (w.demi + .7), -d, -d - .55)
            if goudron(q).max() < -.2: L.append((q, BLANC))
    h = np.random.default_rng(5); u = 4.
    while u < E.n - 8:   # des reflets : de fines amandes, par petits groupes, dans le sens du courant ; jamais une file au milieu, on dirait une route
        cote, v = h.choice((-1, 1)), 0.
        for k in range(h.integers(2, 4)):
            l, d, e = h.uniform(.7, 1.7), cote * (.24 + .3 * k + h.uniform(-.05, .05)), h.uniform(.03, .05); q = bande(E, u + v, u + v + l, d - e, d + e); v += h.uniform(.25, .7)
            q = np.array([(q[0] + q[3]) / 2, (q[0] + q[1]) / 2, (q[1] + q[2]) / 2, (q[2] + q[3]) / 2])
            if pres.query(q[0])[0] < 60: L.append((q, REFLET))
        u += h.uniform(3., 6.5)
    return L


FONDU = (0, .1)   # un chemin arrive à fleur de route : le bord du goudron continue tout droit devant lui, à peine adouci entre ces deux distances. Jamais de vague ni d'encoche : on doit lire le tracé de la route


def entrees(R):
    """les lignes où ce fondu commence et finit : d'un bord à l'autre de l'entrée"""
    L = []
    for l, u, s, w, m in carrefours(R, "terre"):
        k = np.arange(m - 8, m + 8, .12); q = np.stack([np.interp(k, np.arange(w.n), w.P[:, c]) for c in (0, 1)], 1); t = np.gradient(q, axis=0); t /= np.hypot(*t.T)[:, None]; n = np.c_[-t[:, 1], t[:, 0]]; n *= np.sign(n[len(n) // 2] @ (l.P[u + 4 * s, :2] - q[len(q) // 2]))
        for v in FONDU: p = q + n * (w.demi + v); L.append(p[R.hauteur(*p.T, True)[2] < -.015])
    return L


def regles(R):
    """les règles de base, valables pour tout circuit (CLAUDE.md, « Les règles d'un circuit ») -> ce qui ne les respecte pas"""
    L = []; f = relief.X0, relief.Z0, relief.COTE; U = [u for _, u, _ in pointilles(R)]; C = [(*c, k) for k in ("route", "terre") for c in carrefours(R, k)]
    if set(np.diff(U)) != {PAS}: L.append("la ligne pointillée a un trou")
    for l, u, s, w, m, _ in C:
        i = int(np.clip(round(m), 3, w.n - 4)); a, b = l.P[u + 7 * s, :2] - l.P[u + 3 * s, :2], w.P[i + 3, :2] - w.P[i - 3, :2]; e = np.degrees(np.arcsin(abs(a @ b) / np.hypot(*a) / np.hypot(*b)))
        if e > 25: L.append(f"{l.nom} part de {w.nom} en biais ({e:.0f} degrés)")
        k = np.arange(max(m - 8, 0), min(m + 8, w.n - 1), .5); x, z, y = (np.interp(k, np.arange(w.n), w.P[:, c]) for c in range(3)); t = np.gradient(np.c_[x, z], axis=0); t /= np.hypot(*t.T)[:, None]
        y = max(np.abs(R.hauteur(x - t[:, 1] * e, z + t[:, 0] * e) - y).max() for e in ((-.95 * w.demi, 0, .95 * w.demi) if l.sorte == "terre" else (0,)))   # devant un chemin : plat sur toute la largeur de la route
        if y > .02: L.append(f"le sol fait une marche de {y * 100:.0f} cm au carrefour de {l.nom} et {w.nom}")
        for l2, _, _, w2, m2, _ in C:
            if l2 is not l and w2.nom == w.nom and abs(m2 - m) < 25: L.append(f"{l.nom} et {l2.nom} arrivent sur {w.nom} à moins de 25 m")
    for l in R.lignes:   # une route ou un chemin ne s'arrête jamais au milieu d'un pré
        for u in (0, l.n - 1):
            x, z = l.P[u, :2]; dehors = not (f[0] < x < f[0] + f[2] and f[1] < z < f[1] + f[2]); pose = any(v is not l and v.place(l.P[u:u + 1, 0], l.P[u:u + 1, 1])[0][0] < v.demi for v in [*voies(R), *R.lignes] if v.nom != l.nom)
            if l.sorte != "eau" and not dehors and not pose and not any(np.hypot(*(l.P[u, :2] - p["P"][k, :2])) < 1 for p in R.ponts for k in (p["a"], p["b"])): L.append(f"{l.nom} s'arrête nulle part, en ({x:.0f}, {z:.0f})")
    if FONDU[1] > .15: L.append("le bord de la route se perd devant les chemins")
    return L


TRACE = .4   # la demi-largeur de l'herbe au milieu d'un chemin
def milieu_herbeux(R, P, goudron):
    """de 0 à 1 : l'herbe qui pousse au milieu d'un chemin de terre, à partir de quelques mètres de la route"""
    g = np.zeros(len(P))
    for l in R.lignes:
        if l.sorte == "terre": g = np.maximum(g, relief.lisse(TRACE, 0, l.place(P[:, 0], P[:, 1], 5)[0]))
    return g * relief.lisse(2.5, 6, goudron)


def traces(R, chemin):
    """le milieu des chemins de terre et les bords de son herbe, près de notre tour seulement"""
    L = []; pres = trace.cKDTree(np.c_[chemin[0], chemin[1]])
    for l in R.lignes:
        if l.sorte != "terre": continue
        u = np.arange(3, l.n - (4 if l.nom == "B" else 1)); w = np.gradient(l.P[:, :2], axis=0); w /= np.hypot(*w.T)[:, None]; n = np.c_[-w[:, 1], w[:, 0]]; u = u[pres.query(l.P[u, :2])[0] < 90]
        if len(u): u = u[:np.r_[np.flatnonzero(np.diff(u) > 1) + 1, len(u)][0]]; L += [(maillage.simplifier(l.P[u, :2] + n[u] * d, False, .03, 4.), False) for d in (-TRACE, 0, TRACE)]
    return L


def accrocher(bords, ligne):
    """une ligne de fondu va jusqu'au bord de l'herbe, et ce bord a un point exactement là : sinon la couleur du goudron s'étire le long de l'herbe, à la pointe du chemin (Kiki, 23/12)"""
    for bout in (0, -1):
        p, mieux = ligne[bout], None
        for n, (Q, ferme) in enumerate(bords):
            a, b = (Q, np.roll(Q, -1, 0)) if ferme else (Q[:-1], Q[1:]); w = b - a; k = np.clip(((p - a) * w).sum(1) / (w * w).sum(1), 0, 1); d = np.hypot(*(a + w * k[:, None] - p).T); i = int(d.argmin())
            if mieux is None or d[i] < mieux[0]: mieux = d[i], n, i, a[i] + w[i] * k[i], k[i]
        d, n, i, q, k = mieux; assert d < .25, f"le fondu d'un chemin finit à {d:.2f} m de l'herbe"
        if 0 < k < 1: bords[n] = np.insert(bords[n][0], i + 1, q, 0), bords[n][1]
        ligne = np.r_[q[None], ligne] if bout == 0 else np.r_[ligne, q[None]]
    return ligne


def affiner(R, bords, points):
    """le bord de l'herbe est lu sur une grille de 50 cm : à l'entrée d'un chemin, il est relu tous les 6 cm, pour que sa pointe soit nette"""
    pres = trace.cKDTree(points)
    for n, (Q, ferme) in enumerate(bords):
        b = np.roll(Q, -1, 0) if ferme else np.r_[Q[1:], Q[-1:]]; L = []
        for p, q, loin in zip(Q, b, np.minimum(pres.query(Q)[0], pres.query(b)[0]) > 2.2):
            if loin or np.hypot(*(q - p)) < .06: L.append(p[None]); continue
            k = np.arange(0, 1, .06 / np.hypot(*(q - p))); x = p + (q - p) * k[:, None]; w = (q - p) / np.hypot(*(q - p)); v = np.array([-w[1], w[0]]); t = np.arange(-.3, .301, .01); f = R.hauteur(*(x[:, None] + v * t[None, :, None]).reshape(-1, 2).T, True)[2].reshape(len(x), -1)
            s = np.diff(np.sign(f), axis=1) != 0; j = np.where(s, np.abs(t[:-1] + .005), 9).argmin(1); i = np.arange(len(x)); bon = s[i, j]; e = t[j] + .01 * f[i, j] / np.where(bon, f[i, j] - f[i, j + 1], 1); L.append(x[bon] + v * e[bon, None])
        bords[n] = np.concatenate(L), ferme
    return bords


def surface(R, chemin):
    M = marques(R); K = maillage.contours(R, (0, .9)); E = entrees(R); B = [(maillage.simplifier(p, f, .01, 3.5), f) for p, f in affiner(R, K[0], np.array([q for p in E for q in (p[0], p[-1])]))]; E = [(accrocher(B, maillage.simplifier(p, False, .008, 1.)), False) for p in E]
    L = B + [(maillage.simplifier(p, f, .04, 3.5), f) for p, f in K[.9]] + [(q, True) for q, _ in M] + E + traces(R, chemin)
    P, h, T, _ = maillage.tisser(R, L, chemin, lambda d, f: np.where(f < .95, .012 + .0007 * d, .028 + .003 * d + 1e-5 * d * d)); return P, h, T, M


def peindre_nappe(R, paquet, peint, nappe):
    """les triangles -> trois maillages (la route, l'herbe proche, le pays au loin) et les liserés de la route"""
    P, h, T, M = nappe; c = P[T].mean(1); _, _, fc, dur = R.hauteur(c[:, 0], c[:, 1], True); route = fc < 0; S = np.c_[P[:, 0], h, P[:, 1]]; _, _, f, gd = R.hauteur(P[:, 0], P[:, 1], True)
    blanc = np.zeros(len(T), bool); teinte = np.zeros((len(T), 3)); eau = R.eau(c[:, 0], c[:, 1]) < 0
    for r, coul in M:
        for j in range(len(r) // 2 - 1): q = r[[j, j + 1, -2 - j, -1 - j]]; u, v = np.linalg.solve(np.array([q[1] - q[0], q[3] - q[0]]).T, (c - q[0]).T); k = (u > -.002) & (u < 1.002) & (v > 0) & (v < 1); blanc |= k; teinte[k] = coul
    n = np.cross(S[T[:, 1]] - S[T[:, 0]], S[T[:, 2]] - S[T[:, 0]])[:, 1]; T = np.where((n > 0)[:, None], T[:, ::-1], T)   # tricoté à l'envers : la crête lissée ne peint que l'autre versant
    # une couleur par coin : à l'entrée d'un chemin, le goudron passe à la terre en fondu ; au milieu d'un chemin, un peu d'herbe entre les deux traces
    q = relief.lisse(*FONDU, gd)[:, None]; C0 = [l for l in R.lignes if l.sorte == "terre"]; d = np.min([trace.cKDTree(l.P[:, :2]).query(P)[0] - l.demi for l in C0], 0); q[d > 5] = np.minimum(q[d > 5], relief.lisse(*FONDU, 0))   # ce fondu n'existe que devant un chemin : ailleurs, jamais de terre sur le goudron
    for p in R.ponts: d = np.hypot(*(P - p["P"][int(p["i"]), :2]).T); q[gd < .3] *= relief.lisse(18, 38, d)[gd < .3, None]   # en approchant d'un pont, le goudron prend peu à peu la teinte de son tablier
    g = (.62 * milieu_herbeux(R, P, gd))[:, None]; C = (GOUDRON * (1 - q) + (TERRE * (1 - g) + HERBE * .93 * g) * q)[T]; n = relief.lisse(0, .75, -R.eau(P[:, 0], P[:, 1]))[:, None]; C[eau] = (RIVE * (1 - n) + EAU * n)[T[eau]]; C[blanc] = teinte[blanc][:, None]; dur = lambda t, c: ({"position": S[t.ravel()], "aSoleil": emballage.octets(np.c_[c.reshape(-1, 3), np.full(len(t) * 3, 85)])}, np.arange(len(t) * 3))
    def souder(A, I): q = np.c_[np.round(A["position"] * 1000), A["aSoleil"]].astype(np.int64); _, u, v = np.unique(q, axis=0, return_index=True, return_inverse=True); return {k: a[u] for k, a in A.items()}, v.ravel()[I]
    x0, z0, c0 = relief.X0, relief.Z0, relief.COTE; dedans = (P[:, 0] > x0) & (P[:, 0] < x0 + c0) & (P[:, 1] > z0) & (P[:, 1] < z0 + c0); D = dedans[T].all(1); t = relief.lisse(0, .9, f)[:, None]; e = (R.eau(P[:, 0], P[:, 1]) < 1.4)[:, None]; vert = np.where(e, BERGE, ACCOTEMENT) * (1 - t) + HERBE * t
    paquet.maille("sol", 1, *souder(*dur(T[route & D], C[route & D]))); A = {"position": S, "aSoleil": emballage.octets(np.c_[vert, np.full(len(S), 85)])}; paquet.maille("sol", 1, A, T[~route & D], crete="lisseCretes")
    ton = np.clip(peint.ton_loin(P[:, 0], P[:, 1]), 0, 2); B = dict(A, aSoleil=emballage.octets(np.c_[vert * ton, np.full(len(S), 85)])); paquet.maille("loin", 3, B, T[~route & ~D], crete="lisseCretesLoin"); paquet.maille("loin", 1, *souder(*dur(T[route & ~D], C[route & ~D])))
    # le bord de la route : les arêtes qui n'ont de la route que d'un côté (et les marques blanches, contre le goudron)
    pris = trace.cKDTree(np.c_[R.chemin[0], R.chemin[1]]); I, J, U, Q = [], [], [], []
    for masque in (route & ~blanc, blanc):
        t = T[masque & D]; col = C[masque & D]; a = np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]); o = np.concatenate([t[:, 2], t[:, 0], t[:, 1]]); s = np.sort(a, 1); _, u, m = np.unique(s[:, 0] * len(P) + s[:, 1], return_index=True, return_counts=True); u = u[m == 1]; a, o, cc = a[u], o[u], np.concatenate([col[:, [0, 1]], col[:, [1, 2]], col[:, [2, 0]]])[u]
        if masque is not blanc: g = np.abs(f[a]).max(1) < .08; a, o, cc = a[g], o[g], cc[g]
        g = pris.query(P[a].mean(1))[0] < 142
        for q in R.ponts:   # pas de trait en travers de la route, là où le tablier la continue
            for i, j in ((q["a"], q["a"] - 3), (q["b"], q["b"] + 3)): v = P[a].mean(1) - q["P"][i, :2]; w = (q["P"][j] - q["P"][i])[:2]; w = w / np.hypot(*w); g &= (v @ w > .4) | (v @ w < -1.6) | (np.abs(v @ [-w[1], w[0]]) > q["demi"] + .3)
        a, o, cc = a[g], o[g], cc[g]; p, q, r = S[a[:, 0]], S[a[:, 1]], S[o]; d = (q - p) / np.linalg.norm(q - p, axis=1, keepdims=True); w = r - p; w = d * (w * d).sum(1)[:, None] - w; I.append(p); J.append(q); U.append(w / np.linalg.norm(w, axis=1, keepdims=True)); Q.append(np.concatenate([cc, np.full((len(cc), 2, 1), 85)], 2))
    paquet.maille("lisseRoute", 20, *emballage.liseres(*(np.concatenate(v) for v in (I, J, U, Q))), portee=140)
    return dict(route=int(route.sum()), herbe=int((~route & D).sum()), loin=int((~D).sum()))


def marge(R):
    """le contrôle du tracé : la place qui reste entre les roues et l'herbe, la plus petite du tour (m), et à quel mètre"""
    X, Z, _ = R.chemin; W = np.array((np.roll(X, -1) - np.roll(X, 1), np.roll(Z, -1) - np.roll(Z, 1))); W /= np.hypot(*W); v = np.maximum(*(R.hauteur(X - W[1] * d, Z + W[0] * d, True)[3] for d in (.45, -.45)))
    for p in R.ponts: a, b = p["P"][p["a"], :2], p["P"][p["b"], :2]; w = (b - a) / np.hypot(*(b - a)); u, e = (X - a[0]) * w[0] + (Z - a[1]) * w[1], (Z - a[1]) * w[0] - (X - a[0]) * w[1]; v[(u > -1) & (u < np.hypot(*(b - a)) + 1) & (np.abs(e) < 2)] = -1
    return .45 - v.max(), int(v.argmax())


def bords(R):
    """par mètre du tour, la distance de l'axe au bord gauche et au bord droit du goudron (m)"""
    X, Z, _ = R.chemin; n = len(X); W = np.array((np.roll(X, -2) - np.roll(X, 2), np.roll(Z, -2) - np.roll(Z, 2))); W /= np.hypot(*W); d = np.arange(-7, 7.01, .05); m = len(d) // 2
    F = R.hauteur((X[:, None] - W[1][:, None] * d).ravel(), (Z[:, None] + W[0][:, None] * d).ravel(), True)[3].reshape(n, -1) < 0
    bord = np.array([[np.argmin(np.r_[F[i, m:], False]), np.argmin(np.r_[F[i, m::-1], False])] for i in range(n)]) * .05; return bord[:, ::-1]


def bosses(R, large):
    """le contrôle des bords : loin des carrefours et des ponts, la largeur de la route ne change jamais de plus de 12 cm en un mètre -> les mètres fautifs"""
    X, Z, _ = R.chemin; n = len(X); saut = np.abs(np.roll(large, -1) - large)
    loin = np.full(n, True)
    for l in R.lignes:
        if l.nom != "C" and l.nom != "V": loin &= np.hypot(X - l.P[0, 0], Z - l.P[0, 1]) > 22
    C = next(l for l in R.lignes if l.nom == "C").P
    for q in (C[0], C[-1], *(k["P"][int(k["i"])] for k in R.ponts)): loin &= np.hypot(X - q[0], Z - q[1]) > 24
    return np.flatnonzero(loin & (saut > .12)).tolist()


def piste(R, peint):
    """niveau/route.bin : par mètre, la place, le cap, la pente, la courbure, l'écart à la ligne, l'ombre, les deux bords du goudron (le phare des autres cyclistes)"""
    X, Z, Y0 = R.chemin; Y = R.hauteur(X, Z); W = lambda a: (a + np.pi) % (2 * np.pi) - np.pi; s, p = (lambda v: np.roll(v, -1)), (lambda v: np.roll(v, 1))
    for q in R.ponts:
        L = trace.Ligne("pont", q["P"][q["a"]:q["b"] + 1], q["demi"]); d, u, y = L.place(X, Z)[:3]; k = (d < q["demi"]) & (np.abs(Y0 - y) < 1.2) & (u > 0) & (u < L.n - 1); Y[k] = y[k]
    assert np.abs(Y - Y0).max() < .8, np.abs(Y - Y0).max(); Y = trace.flouter(Y, 1.6, True); H = np.arctan2(s(X) - p(X), p(Z) - s(Z)); C = W(s(H) - H); H = H[0] + np.r_[0, np.cumsum(C[:-1])]
    m, ou = marge(R); dire(f"au plus près, les roues passent à {m:.2f} m de l'herbe (mètre {ou})"); assert m > .45, "le cycliste mord dans l'herbe"
    q = regles(R); assert not q, " ; ".join(q)
    G = bords(R); b = bosses(R, G.sum(1)); assert not b, f"le bord de la route fait une bosse aux mètres {b[:12]}"
    n = np.arange(len(X)) / len(X) * 2 * np.pi; ligne = .05 + .05 * np.sin(17 * n + 1.3 * np.sin(7 * n)); om = ndimage_flou(peint.lire(peint.om, X, Z)) * .67; F = np.concatenate([X, Z, Y, H, (s(Y) - p(Y)) / 2, trace.flouter(C, 1, True), ligne, om, *G.T]).astype("<f4"); (SORTIE / "route.bin").write_bytes(F.tobytes())
    return Y


def collines(P, C, I):
    """entre la vallée et les montagnes du fond (P, C, I), deux rangs de collines boisées par endroits : ce qu'on découvre en montant"""
    s = np.sin; w = np.arange(420) * 2 * np.pi / 420
    for r, bas, haut, a, b, g in ((1250, 26, 30, (.375, .505, .51), (.46, .585, .575), 0), (900, -8, 26, (.36, .51, .465), (.44, .575, .535), 2)):
        y = bas + haut * (.5 + .3 * s(3 * w + g + .8 * s(2 * w)) + .2 * s(7 * w + 2 * g + s(5 * w))); bois = relief.lisse(.05, .35, s(9 * w + g) + .6 * s(23 * w + 3 * g)); y += bois * r / 900 * (5 + 2.2 * s(131 * w + 2 * s(37 * w)) + 1.6 * s(83 * w + g)); n = len(P); m = len(w)
        for h in (y, y - 26 * r / 900, y * 0 - 500): P = np.r_[P, np.c_[np.cos(w) * r, h, np.sin(w) * r].astype("f4")]
        for c in (a, b, b): C = np.r_[C, np.tile(np.array(c, "f4"), (m, 1))]
        k = np.arange(m); q = (k + 1) % m
        for e in (0, m): T = n + e + np.stack([k, k + m, q, q, k + m, q + m], 1).reshape(-1, 3); I = np.r_[I, T.astype(I.dtype)]
    return P, C, I


ndimage_flou = lambda v: trace.flouter(v, 1.6, True)


def empreinte(X, Z, Y):
    """les derniers caractères de la clé des records (records.js, empreinteTrace) : elle change avec le tracé"""
    h = 2166136261; js = lambda v: int(np.floor(float(np.float32(v)) + .5))
    for v in [len(X), 1] + [js(t[i]) for i in range(0, len(X), 10) for t in (X, Z, Y)]: h = ((h ^ (v & 0xffffffff)) * 16777619) & 0xffffffff
    s = ""
    while h: h, r = divmod(h, 36); s = "0123456789abcdefghijklmnopqrstuvwxyz"[r] + s
    return s


def ecrire_image(nom, a, fichier=None):
    Image.fromarray(a).save(fichier or SORTIE / (nom + ".webp"), "WEBP", lossless=True, quality=100, method=0 if "--essai" in sys.argv else 4, exact=True); dire(nom + ".webp")


def pays(): R = relief.Relief(); R.chemin = trace.chemin(); return R
def nappe_gardee(): return garder("nappe", ("trace.py", "relief.py", "maillage.py", "niveau.py"), lambda: (lambda R: surface(R, R.chemin))(pays()))
def peinture_gardee(): return garder("peinture", ("trace.py", "relief.py", "peinture.py"), lambda: peinture.Peinture(pays()))


def principal():
    vite = "--vite" in sys.argv; R = pays(); dire("relief")
    with ProcessPoolExecutor(2) as E: a, b = E.submit(nappe_gardee), E.submit(peinture_gardee); nappe, peint = a.result(), b.result()   # les deux longs calculs, côte à côte
    dire("surface", len(nappe[2]), "triangles, et sa peinture"); paquet = emballage.Paquet()
    import ouvrages, foret, sommet; compte = {}
    solides = ouvrages.poser(R, paquet, peint); palette = foret.semer(R, paquet, peint, solides, vite); compte.update(peindre_nappe(R, paquet, peint, nappe)); dire(compte, {m["matiere"] + str(m["ordre"]): m["i"]["n"] // 3 for m in paquet.mailles})
    Y = piste(R, peint); g = np.arange(relief.COTE + 1.); X, Z = np.meshgrid(relief.X0 + g, relief.Z0 + g); G = np.round((R.hauteur(X, Z) + 3) / .004); assert G.min() >= 0 and G.max() < 65536
    route = np.frombuffer((SORTIE / "route.bin").read_bytes(), "<f4").reshape(10, -1)[:4]; K = list(paquet.boites); V, part, nc = visibilite.calculer(nappe[0], nappe[1], route, [paquet.boites[k] for k in K])
    for k, v in zip(K, V): paquet.mailles[k]["vue"] = paquet.tableau(v.ravel())
    dire(f"visibles depuis la route : {part:.0%} des carreaux et des feuillages en moyenne ({nc} cases)")
    m = np.load(ICI / "montagnes.npz"); p, c, i = collines(m["position"].reshape(-1, 3), m["teinte"].reshape(-1, 3), np.delete(m["i"].reshape(-1, 3), sommet.PLAQUES, 0)); mont = {"a": {"position": [paquet.tableau(p.ravel()), 3], "teinte": [paquet.tableau(c.ravel()), 3]}, "i": paquet.tableau(i.ravel())}
    with ThreadPoolExecutor(3) as T: J = [T.submit(ecrire_image, "chemins", peint.image()), T.submit(ecrire_image, "feuilles", peint.planche)]; n = paquet.ecrire(SORTIE / "monde.gz", 1 if "--essai" in sys.argv else 9, montagnes=mont, sommet=sommet.panneau(paquet), palette=palette, relief=paquet.tableau(G.astype("<u2").ravel())); [j.result() for j in J]
    dire("monde.gz", n // 1024, "Ko ; tour", len(Y), "m ; empreinte", empreinte(R.chemin[0], R.chemin[1], np.frombuffer((SORTIE / "route.bin").read_bytes(), "<f4").reshape(10, -1)[2]))


if __name__ == "__main__": principal()
