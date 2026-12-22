"""Fabrique niveau/ : la route, le relief, la végétation et les ouvrages du petit col.   python atelier/niveau.py [--vite : sans arbres ni herbe] [--essai : fichiers moins serrés, plus vite écrits]

    trace.py      les routes et le chemin du cycliste          peinture.py   la lumière du sol et les ombres
    relief.py     les hauteurs                                 foret.py      les arbres, les buissons, l'herbe
    maillage.py   la surface, en triangles                     ouvrages.py   les ponts, les glissières, les panneaux
    planche.py    les dessins des feuillages                   emballage.py  la mise en paquet
Le ciel, les nuages, les montagnes du fond, le grain du sol et les touffes d'herbe (niveau/*.webp, atelier/montagnes.npz) sont repris tels quels."""
import hashlib, pickle, sys, time
from concurrent.futures import ProcessPoolExecutor, ThreadPoolExecutor
from pathlib import Path
import numpy as np
from PIL import Image
import emballage, maillage, peinture, relief, trace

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


def marques(R):
    """ce qui est peint à plat, (4 coins, couleur) : la ligne pointillée de la grande route, les bandes des carrefours, les reflets du ruisseau"""
    p = R.ponts[0]; V = trace.Ligne("V", p["P"], p["demi"]); L = []; C, B, E, S = (next(l for l in R.lignes if l.nom == n) for n in "CBES")
    goudron = lambda q: R.hauteur(q[:, 0], q[:, 1], True)[3]; pres = trace.cKDTree(np.c_[R.chemin[0], R.chemin[1]])
    for u in range(V.n % 8 + 330, V.n - 330, 8):   # le tablier du pont a les siennes (ouvrages.py)
        q = bande(V, u, u + 3, -.06, .06); m = q.mean(0)
        if C.bord(m[:1], m[1:2])[0][0] > 5.6 and B.bord(m[:1], m[1:2])[0][0] > 1.6 and not p["a"] - 3.2 < u < p["b"] + .2: L.append((q, BLANC))
    # une route qui arrive sur une autre : au milieu, un trait plein de quelques mètres ; en travers de la voie qui arrive, le « cédez le passage », de l'axe jusqu'au bord
    for l, u, s, large in ((C, 0, 1, V.demi), (C, C.n - 1, -1, V.demi), (next(l for l in R.lignes if l.nom == "R"), 0, 1, C.demi)):
        L.append((bande(l, u + s * (large + .95), u + s * (large + 13), -.055, .055), BLANC))
        for k in range(8):
            d = .2 + k * .95; q = bande(l, u + s * (large + .35), u + s * (large + .7), -d, -d - .55)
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


FONDU = (.55, .95)   # à l'entrée d'un chemin, entre ces deux distances du goudron, la terre recouvre peu à peu la route
onde = lambda x, z: .17 * np.sin(2.6 * x + 2.1 * z) + .1 * np.sin(5.9 * z - 4.3 * x + 1) + .05 * np.sin(11. * x + 9. * z)   # jamais une limite tirée à la règle


def entrees(R):
    """les lignes où ce fondu commence et finit : d'un bord à l'autre de l'entrée"""
    L = []; V, C = R.ponts[0]["P"], next(l for l in R.lignes if l.nom == "C").P
    for l in R.lignes:
        if l.sorte != "terre": continue
        P, demi = (V, 2.8) if l.nom == "B" else (C, 2.1); k = int(np.hypot(*(P[:, :2] - l.P[0, :2]).T).argmin()); s = np.arange(k - 7, k + 7, .12); q, d = (np.stack([np.interp(s, np.arange(len(P)), P[:, c]) for c in (0, 1)], 1) for _ in "ab"); w = np.gradient(q, axis=0); w /= np.hypot(*w.T)[:, None]; n = np.c_[-w[:, 1], w[:, 0]]; n *= np.sign(n[len(n) // 2] @ (l.P[4, :2] - q[len(q) // 2]))
        for v in FONDU: p = q + n * (demi + v); p = p + n * onde(*p.T)[:, None]; dedans = R.hauteur(*p.T, True)[2] < -.12; L.append(p[dedans])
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


def surface(R, chemin):
    M = marques(R); K = maillage.contours(R, (0, .9)); L = [(maillage.simplifier(p, f, .01 if v == 0 else .04, 3.5), f) for v in K for p, f in K[v]] + [(q, True) for q, _ in M] + [(maillage.simplifier(p, False, .03, 1.), False) for p in entrees(R)] + traces(R, chemin)
    P, h, T, _ = maillage.tisser(R, L, chemin, lambda d, f: np.where(f < .95, .012 + .0007 * d, .028 + .003 * d + 1e-5 * d * d)); return P, h, T, M


def peindre_nappe(R, paquet, peint, nappe):
    """les triangles -> trois maillages (la route, l'herbe proche, le pays au loin) et les liserés de la route"""
    P, h, T, M = nappe; c = P[T].mean(1); _, _, fc, dur = R.hauteur(c[:, 0], c[:, 1], True); route = fc < 0; S = np.c_[P[:, 0], h, P[:, 1]]; _, _, f, gd = R.hauteur(P[:, 0], P[:, 1], True)
    blanc = np.zeros(len(T), bool); teinte = np.zeros((len(T), 3)); eau = R.eau(c[:, 0], c[:, 1]) < 0
    for q, coul in M: u, v = np.linalg.solve(np.array([q[1] - q[0], q[3] - q[0]]).T, (c - q[0]).T); k = (u > 0) & (u < 1) & (v > 0) & (v < 1); blanc |= k; teinte[k] = coul
    n = np.cross(S[T[:, 1]] - S[T[:, 0]], S[T[:, 2]] - S[T[:, 0]])[:, 1]; T = np.where((n > 0)[:, None], T[:, ::-1], T)   # tricoté à l'envers : la crête lissée ne peint que l'autre versant
    # une couleur par coin : à l'entrée d'un chemin, le goudron passe à la terre en fondu ; au milieu d'un chemin, un peu d'herbe entre les deux traces
    q = relief.lisse(*FONDU, gd - onde(P[:, 0], P[:, 1]))[:, None]; g = (.62 * milieu_herbeux(R, P, gd))[:, None]; C = (GOUDRON * (1 - q) + (TERRE * (1 - g) + HERBE * .93 * g) * q)[T]; n = relief.lisse(0, .75, -R.eau(P[:, 0], P[:, 1]))[:, None]; C[eau] = (RIVE * (1 - n) + EAU * n)[T[eau]]; C[blanc] = teinte[blanc][:, None]; dur = lambda t, c: ({"position": S[t.ravel()], "aSoleil": emballage.octets(np.c_[c.reshape(-1, 3), np.full(len(t) * 3, 85)])}, np.arange(len(t) * 3))
    def souder(A, I): q = np.c_[np.round(A["position"] * 1000), A["aSoleil"]].astype(np.int64); _, u, v = np.unique(q, axis=0, return_index=True, return_inverse=True); return {k: a[u] for k, a in A.items()}, v.ravel()[I]
    x0, z0, c0 = relief.X0, relief.Z0, relief.COTE; dedans = (P[:, 0] > x0) & (P[:, 0] < x0 + c0) & (P[:, 1] > z0) & (P[:, 1] < z0 + c0); D = dedans[T].all(1); t = relief.lisse(0, .9, f)[:, None]; e = (R.eau(P[:, 0], P[:, 1]) < 1.4)[:, None]; vert = np.where(e, BERGE, ACCOTEMENT) * (1 - t) + HERBE * t
    paquet.maille("sol", 1, *souder(*dur(T[route & D], C[route & D]))); A = {"position": S, "aSoleil": emballage.octets(np.c_[vert, np.full(len(S), 85)])}; paquet.maille("sol", 1, A, T[~route & D], crete="lisseCretes")
    ton = np.clip(peint.ton_loin(P[:, 0], P[:, 1]), 0, 2); B = dict(A, aSoleil=emballage.octets(np.c_[vert * ton, np.full(len(S), 85)])); paquet.maille("loin", 3, B, T[~route & ~D], crete="lisseCretesLoin"); paquet.maille("loin", 1, *souder(*dur(T[route & ~D], C[route & ~D])))
    # le bord de la route : les arêtes qui n'ont de la route que d'un côté (et les marques blanches, contre le goudron)
    pris = trace.cKDTree(np.c_[R.chemin[0], R.chemin[1]]); I, J, U, Q = [], [], [], []
    for masque in (route & ~blanc, blanc):
        t = T[masque & D]; col = C[masque & D].mean(1); a = np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]); o = np.concatenate([t[:, 2], t[:, 0], t[:, 1]]); s = np.sort(a, 1); _, u, m = np.unique(s[:, 0] * len(P) + s[:, 1], return_index=True, return_counts=True); u = u[m == 1]; a, o, cc = a[u], o[u], np.tile(col, (3, 1))[u]
        if masque is not blanc: g = np.abs(f[a]).max(1) < .02; a, o, cc = a[g], o[g], cc[g]
        g = pris.query(P[a].mean(1))[0] < 142
        for q in R.ponts:   # pas de trait en travers de la route, là où le tablier la continue
            for i, j in ((q["a"], q["a"] - 3), (q["b"], q["b"] + 3)): v = P[a].mean(1) - q["P"][i, :2]; w = (q["P"][j] - q["P"][i])[:2]; w = w / np.hypot(*w); g &= (np.abs(v @ w) > .4) | (np.abs(v @ [-w[1], w[0]]) > q["demi"] + .3)
        a, o, cc = a[g], o[g], cc[g]; p, q, r = S[a[:, 0]], S[a[:, 1]], S[o]; d = (q - p) / np.linalg.norm(q - p, axis=1, keepdims=True); w = r - p; w = d * (w * d).sum(1)[:, None] - w; I.append(p); J.append(q); U.append(w / np.linalg.norm(w, axis=1, keepdims=True)); Q.append(np.c_[cc, np.full(len(cc), 85)])
    paquet.maille("lisseRoute", 20, *emballage.liseres(*(np.concatenate(v) for v in (I, J, U, Q))), portee=140)
    return dict(route=int(route.sum()), herbe=int((~route & D).sum()), loin=int((~D).sum()))


def marge(R):
    """le contrôle du tracé : la place qui reste entre les roues et l'herbe, la plus petite du tour (m), et à quel mètre"""
    X, Z, _ = R.chemin; W = np.array((np.roll(X, -1) - np.roll(X, 1), np.roll(Z, -1) - np.roll(Z, 1))); W /= np.hypot(*W); v = np.maximum(*(R.hauteur(X - W[1] * d, Z + W[0] * d, True)[3] for d in (.45, -.45)))
    for p in R.ponts: a, b = p["P"][p["a"], :2], p["P"][p["b"], :2]; w = (b - a) / np.hypot(*(b - a)); u, e = (X - a[0]) * w[0] + (Z - a[1]) * w[1], (Z - a[1]) * w[0] - (X - a[0]) * w[1]; v[(u > -1) & (u < np.hypot(*(b - a)) + 1) & (np.abs(e) < 2)] = -1
    return .45 - v.max(), int(v.argmax())


def bosses(R):
    """le contrôle des bords : loin des carrefours et des ponts, la largeur de la route ne change jamais de plus de 12 cm en un mètre -> les mètres fautifs"""
    X, Z, _ = R.chemin; n = len(X); W = np.array((np.roll(X, -2) - np.roll(X, 2), np.roll(Z, -2) - np.roll(Z, 2))); W /= np.hypot(*W); d = np.arange(-7, 7.01, .05); m = len(d) // 2
    F = R.hauteur((X[:, None] - W[1][:, None] * d).ravel(), (Z[:, None] + W[0][:, None] * d).ravel(), True)[3].reshape(n, -1) < 0
    bord = np.array([[np.argmin(np.r_[F[i, m:], False]), np.argmin(np.r_[F[i, m::-1], False])] for i in range(n)]) * .05; large = bord.sum(1); saut = np.abs(np.roll(large, -1) - large)
    loin = np.full(n, True)
    for l in R.lignes:
        if l.nom != "C" and l.nom != "V": loin &= np.hypot(X - l.P[0, 0], Z - l.P[0, 1]) > 22
    C = next(l for l in R.lignes if l.nom == "C").P
    for q in (C[0], C[-1], *(k["P"][int(k["i"])] for k in R.ponts)): loin &= np.hypot(X - q[0], Z - q[1]) > 24
    return np.flatnonzero(loin & (saut > .12)).tolist()


def piste(R, peint):
    """niveau/route.bin : par mètre, la place, le cap, la pente, la courbure, l'écart à la ligne, l'ombre"""
    X, Z, Y0 = R.chemin; Y = R.hauteur(X, Z); W = lambda a: (a + np.pi) % (2 * np.pi) - np.pi; s, p = (lambda v: np.roll(v, -1)), (lambda v: np.roll(v, 1))
    for q in R.ponts:
        L = trace.Ligne("pont", q["P"][q["a"]:q["b"] + 1], q["demi"]); d, u, y = L.place(X, Z)[:3]; k = (d < q["demi"]) & (np.abs(Y0 - y) < 1.2) & (u > 0) & (u < L.n - 1); Y[k] = y[k]
    assert np.abs(Y - Y0).max() < .8, np.abs(Y - Y0).max(); Y = trace.flouter(Y, 1.6, True); H = np.arctan2(s(X) - p(X), p(Z) - s(Z)); C = W(s(H) - H); H = H[0] + np.r_[0, np.cumsum(C[:-1])]
    m, ou = marge(R); dire(f"au plus près, les roues passent à {m:.2f} m de l'herbe (mètre {ou})"); assert m > .45, "le cycliste mord dans l'herbe"
    b = bosses(R); assert not b, f"le bord de la route fait une bosse aux mètres {b[:12]}"
    n = np.arange(len(X)) / len(X) * 2 * np.pi; ligne = .05 + .05 * np.sin(17 * n + 1.3 * np.sin(7 * n)); om = ndimage_flou(peint.lire(peint.om, X, Z)) * .67; F = np.concatenate([X, Z, Y, H, (s(Y) - p(Y)) / 2, trace.flouter(C, 1, True), ligne, om]).astype("<f4"); (SORTIE / "route.bin").write_bytes(F.tobytes())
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
    import ouvrages, foret; compte = {}
    solides = ouvrages.poser(R, paquet, peint); palette = foret.semer(R, paquet, peint, solides, vite); compte.update(peindre_nappe(R, paquet, peint, nappe)); dire(compte, {m["matiere"] + str(m["ordre"]): m["i"]["n"] // 3 for m in paquet.mailles})
    Y = piste(R, peint); g = np.arange(relief.COTE + 1.); X, Z = np.meshgrid(relief.X0 + g, relief.Z0 + g); G = np.round((R.hauteur(X, Z) + 3) / .004); assert G.min() >= 0 and G.max() < 65536
    m = np.load(ICI / "montagnes.npz"); p, c, i = collines(m["position"].reshape(-1, 3), m["teinte"].reshape(-1, 3), m["i"].reshape(-1, 3)); mont = {"a": {"position": [paquet.tableau(p.ravel()), 3], "teinte": [paquet.tableau(c.ravel()), 3]}, "i": paquet.tableau(i.ravel())}
    with ThreadPoolExecutor(3) as T: J = [T.submit(ecrire_image, "chemins", peint.image()), T.submit(ecrire_image, "feuilles", peint.planche)]; n = paquet.ecrire(SORTIE / "monde.gz", 1 if "--essai" in sys.argv else 9, montagnes=mont, palette=palette, relief=paquet.tableau(G.astype("<u2").ravel())); [j.result() for j in J]
    dire("monde.gz", n // 1024, "Ko ; tour", len(Y), "m ; empreinte", empreinte(R.chemin[0], R.chemin[1], np.frombuffer((SORTIE / "route.bin").read_bytes(), "<f4").reshape(8, -1)[2]))


if __name__ == "__main__": principal()
