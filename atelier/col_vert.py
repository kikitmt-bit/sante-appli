"""Le petit col repeint, ce qui pousse dans un morceau, prêt pour le jeu : les bouquets des arbres (matière « jfeuilles »), leurs troncs, les genêts, les fougères, l'herbe (« jherbe »).
Les outils (le tirage, le rangement, l'emballage) sont ceux du parcours japonais."""
import numpy as np
from functools import lru_cache
from scipy.spatial import cKDTree
import emballage, japon_arbres as A, japon_contours as CO, japon_vert as V, col_lieux as K, col_nappe as W, col_pays as J, col_planche as D, col_semis as S, col_sol as G
from japon_vert import Alea, Bouquets, nom_de
from col_pays import liss, v3

CASE_DE = {"feuillu": "feuillu", "epicea": "epicea", "bouleau": "bouleau", "buisson": "buis"}
A.TEINTES.update({"hetre": ((24, 56, 42), (56, 104, 50), (72, 126, 42), (202, 232, 82)), "chene": ((26, 54, 38), (62, 100, 46), (84, 124, 42), (196, 214, 78)), "clair": ((30, 62, 44), (66, 110, 50), (90, 138, 46), (212, 232, 94)), "buisson": ((26, 58, 40), (58, 104, 48), (76, 122, 44), (190, 220, 86)), "bouleau": ((48, 84, 52), (92, 138, 64), (106, 150, 56), (208, 232, 106)), "epicea": ((12, 40, 42), (30, 72, 56), (36, 86, 50), (132, 182, 92)),
                  "genet": ((26, 58, 38), (62, 102, 46), (80, 126, 42), (170, 204, 76)), "fleurs": ((104, 94, 38), (166, 142, 46), (222, 168, 26), (255, 232, 84)), "fougere": ((30, 70, 40), (74, 122, 48), (92, 146, 42), (196, 226, 84)), "lierre": ((20, 54, 36), (48, 92, 44), (62, 108, 40), (156, 196, 72))})


def ranger(x, y, portee=np.inf, pres=16., loin=32.):
    """celui du Japon (l'ordre où des cartes se peignent, la plus proche d'abord), sur une route qui fait une boucle"""
    d, _, _ = J.place(x, y); c = np.where(d < 60, pres, loin); i, j = np.floor(x / c).astype(np.int64), np.floor(y / c).astype(np.int64); r = np.zeros(len(x), np.int64)
    for b in range(12): r |= (((i + 2048) >> b & 1) << 2 * b) | (((j + 2048) >> b & 1) << 2 * b + 1)
    cle = r | (c == loin).astype(np.int64) << 24 | np.unique(np.broadcast_to(portee, len(x)), return_inverse=True)[1].astype(np.int64) << 25; _, k = np.unique(cle, return_inverse=True); n = np.bincount(k); mx, my = np.bincount(k, x) / n, np.bincount(k, y) / n; d, u, _ = J.place(mx, my); P = J.pos(u - 12 - .6 * d, np.zeros(len(u))); return cle, np.hypot(x - P[k, 0], y - P[k, 1])
V.ranger = ranger


def combien(d, sorte):
    """le nombre de bouquets d'un arbre, selon sa distance à la route où l'on roule"""
    if sorte == 1 and d > 55: return 0 if d > 1200 else 4   # un épicéa se défait en parapluies : passé 55 m, il tient sur une seule carte
    n = 128 if d < 14.5 else 66 if d < 25 else 36 if d < 45 else 18 if d < 80 else 8 if d < 160 else 4 if d < 480 else 3 if d < 1200 else 0
    return max(3, int(n * {0: 1., 1: 1.25 if d < 45 else 2.3, 2: 1.45, 3: .42 if d > 14.5 else .72}[sorte])) if n else 0


@lru_cache(None)
def modele(sorte, graine, n):
    """comme japon_arbres.modele ; l'épicéa, large et étagé ; le bouleau, haut, léger, qui pleure"""
    if sorte in ("feuillu", "buisson"): return A.modele(sorte, graine, n)
    h = np.random.default_rng(graine * 97 + len(sorte)); s = J.SOLEIL
    if sorte == "epicea":
        k = int(np.clip(n / 3.6, 6, 24)); et = np.sort(np.arange(n) * 7 % k); j = np.arange(n) - np.searchsorted(et, et); nb = np.bincount(et, minlength=k)[et]; t = 1 - (1 - np.clip((et + h.normal(0, .13, n)) / (k - 1), 0, 1)) ** 1.25; r_ = .215 * (1 - t) ** .88 + .013; a = j * 6.283 / nb + et * 1.9 + h.normal(0, .25, n); r_ = r_ * (1 + .13 * np.sin(a * 3 + et * 2.4 + graine))   # des étages de plus en plus serrés vers la pointe, chacun ses rameaux tout autour
        P = np.c_[r_ * .46 * np.cos(a), r_ * .46 * np.sin(a), .085 + .885 * t - r_ * .10]; q = np.c_[np.cos(a), np.sin(a), np.full(n, .42)]; q /= np.linalg.norm(q, axis=1, keepdims=True); return P, r_ * h.uniform(.74, .92, n) + .014, np.clip((q @ s) * .36 + .46, 0, 1), np.clip(.45 + .55 * t, 0, 1)   # .36 : un côté à l'ombre sans être noir (avant le 29/12, .92 : l'arbre avait l'air coupé en deux)

    k = 13; w = np.arange(k) * 2.4 + graine; t = np.linspace(0, 1, k); e = np.sin(np.pi * np.clip(t * .80 + .16, 0, 1)) ** .8; B = np.c_[.128 * e * np.cos(w), .128 * e * np.sin(w), .37 + .56 * t, .058 + .052 * e] + h.normal(0, .008, (k, 4)); i = h.choice(k, n, p=(p := B[:, 3] ** 2) / p.sum()); q = A.boule(h, n); P = B[i, :3] + q * B[i, 3:4] * [1.1, 1.1, 1.2] * h.uniform(.55, 1.08, n)[:, None]   # des bouquets légers tout autour du tronc, du jour entre eux
    g = (P - [0, 0, .62]) / [.19, .19, .36]; w = q * .55 + g * .55; w /= np.linalg.norm(w, axis=1, keepdims=True) + 1e-6; lum = np.clip((w @ s) * .74 + .42, 0, 1) * (.46 + .54 * A.cache(P + s * .02, B * [1, 1, 1, .85], i)); return P, .43 / np.sqrt(n) * h.uniform(.82, 1.2, n) + .014, np.clip(.16 + lum * 1.12, 0, 1), np.clip(.5 + .5 * liss(.3, .9, P[:, 2]), 0, 1)


@lru_cache(None)
def _lum_soir(nom, graine, n):
    """la lumière que reçoit chaque bouquet du même arbre, au couchant"""
    avant, A.SOLEIL = A.SOLEIL, J.SOIR
    try:
        with J.couchant(): return (A.modele if nom in ("feuillu", "buisson") else modele).__wrapped__(nom, graine, n)[2]
    finally: A.SOLEIL = avant
def _soir(C, x, y, z):
    with J.couchant(): return S.voile(C, x, y, z)
def avec(so, cl, jour, soir):
    """les deux couleurs d'une carte et, à côté de chacune, la part de soleil que reçoit la carte : l'après-midi, au couchant (le même calcul que japon_arbres.couleurs)"""
    p = lambda l: 255 * liss(0, 1, np.asarray(l) * 1.18); return np.c_[so, p(jour)], np.c_[cl, p(soir)]


def finesses(T, roules):
    """-> pour chaque morceau, la distance (d'où sa finesse) et le bleu de chaque arbre. À un passage, ce qu'on a devant soi jusqu'à 450 m est pareil dans les deux morceaux, sinon l'arbre changeait de forme et de couleur d'un coup (Kiki, 28/12) ; de proche en proche, car un arbre peut se voir de plusieurs passages. 54° : la caméra voit à 45° de chaque côté, et regarde à 9° près dans le sens de la route"""
    X = np.stack([T["x"], T["y"]], 1); D = np.array([cKDTree(J.bout(a - 10, b + 130, 3)).query(X)[0] for a, b in roules]); B = np.array([.75 * liss(110, 420, cKDTree(J.bout(a - 150, b + 400, 3)).query(X)[0]) for a, b in roules]); vus = []
    for a, _ in roules: p, q = (J.pos(np.array([a + e]), np.zeros(1))[0] for e in (0., 3.)); v = X - p; l = np.hypot(*v.T); g = np.degrees(np.arccos(np.clip(v @ (q - p) / np.hypot(*(q - p)) / np.maximum(l, 1e-6), -1, 1))); vus.append(((l < 450) & (g < 54), (1 - liss(450, 620, l)) * (1 - liss(54, 68, g))))
    for _ in roules:
        for k, (q, w) in enumerate(vus): D[k - 1][q] = D[k][q] = np.minimum(D[k - 1], D[k])[q]; m = np.minimum(B[k - 1], B[k]); B[k - 1] += (m - B[k - 1]) * w; B[k] += (m - B[k]) * w
    return D, B
def arbres(T, C, u0, u1, b, deja=None):
    """les arbres du morceau -> leurs bouquets, leurs cartes fines (.fins), la pointe des épicéas (.cimes) et, pour les ombres seulement, les étages qu'elle remplace (.etages) ; les troncs vont dans b (japon_bati). deja : ce que finesses() donne pour ce morceau"""
    X_ = np.stack([T["x"], T["y"]], 1); d, bleuir = deja if deja else (cKDTree(J.bout(u0 - 10, u1 + 130, 3)).query(X_)[0], .75 * liss(110, 420, cKDTree(J.bout(u0 - 150, u1 + 400, 3)).query(X_)[0])); compte = 0   # bleuir : presque pareil dans deux morceaux voisins
    noms = nom_de(T["x"], T["y"]); s, s.fins, s.cimes, s.etages = (q := Bouquets()), Bouquets(), Bouquets(), Bouquets()
    pays_ = lambda q: W.lointain(T["x"][q], T["y"][q]); n = np.array([combien(a, k) for a, k in zip(d, T["sorte"])])
    seul = (d >= 62) & (d < 230) & np.isin(T["sorte"], (0, 2)); seul[seul] = S.foret(*(T[a][seul] for a in "xyduo")) < .5; fut = seul | ((d >= 62) & (d < 130) & np.isin(T["sorte"], (0, 2)))   # un arbre seul au loin garde son tronc, sans lui sa cime flotte ; dans les bois, ceux de la lisière
    def entier(S_, q, nom, part, ton, g):   # l'arbre entier sur une carte ; part : sa seule pointe (un petit épicéa). Des étages à part, tout en haut, on voyait le ciel entre eux
        H, x, y, z = (T[a][q] for a in ("h", "x", "y", "z")); pin = nom == "epicea"; c0, nb = D.CASES["cime" if part < 1 else "loinc" if pin else "loinf"]; o1, o2 = (.44, .50) if part < 1 else (.40, .60) if pin else (.30, .66); v = S.voile(C, x, y, z + H * .75); l = np.clip(.80 * v + .08, 0, 1); c = pays_(q) * (.50 + .55 * l)[:, None]; so, cl = c * (.46 if pin else .52), c * (1.16 if pin else 1.46); e = bleuir[q][:, None]; un = np.ones(len(q))
        ks, kc = {"feuillu": (.68, .96), "epicea": (.82, .90), "bouleau": (.97, 1.08)}[nom] if part == 1 else (1., 1.)   # mesuré : la même clarté qu'un arbre dessiné en entier, pour que rien ne saute aux yeux quand il en devient un
        for te in np.unique(T["teinte"][q]): i = np.flatnonzero(T["teinte"][q] == te); so[i] = so[i] * e[i] + ks * A.couleurs(te, o1 * un[i], un[i], Alea(noms[q][i], 7), 0, v[i])[0] * (1 - e[i]); cl[i] = cl[i] * e[i] + kc * A.couleurs(te, o2 * un[i], un[i], Alea(noms[q][i], 7), 0, v[i])[1] * (1 - e[i])
        w = H * (.52 if pin else .30 if nom == "bouleau" else np.where(seul[q], .52, .56)); haut_ = .56 if nom != "feuillu" else np.where(seul[q], .70, .56); demi = .52 if pin else .50 if nom != "feuillu" else np.where(seul[q], .37, .50)
        S_.mettre(np.c_[x, y, z + H * (1 - part / 2 if pin else haut_)], w * part * (1.30 if part < 1 else 1.), H * demi * part, g.normal(0, .05, len(q)), c0 + g.integers(0, nb, len(q)), *avec(so * ton, cl * ton, .52 * v, .60 * _soir(C, x, y, z + H * .75)), g.random(len(q))); return len(q)
    for k, nom in enumerate(S.SORTES):
        for m in np.unique(n[(T["sorte"] == k) & (n > 0)]):
            for gr in range(6):
                q = np.flatnonzero((T["sorte"] == k) & (n == m) & (T["graine"] == gr))
                if not len(q): continue
                loin = m <= 5 and nom != "buisson"; H = T["h"][q]; g = Alea(noms[q])
                if loin: ton = g.normal(1, .09, (len(q), 1)); compte += entier(s, q, nom, 1., ton, g); continue
                P, t, lum, prof = modele(nom, gr, int(m)); N = len(q); X = (P[None] * H[:, None, None] + np.stack([T["x"][q], T["y"][q], T["z"][q]], 1)[:, None]).reshape(-1, 3); v = S.voile(C, *X.T); taille = (t[None] * (H * ({"feuillu": np.where(seul[q], .94, 1.06), "buisson": .95 if m < 6 else 1.}.get(nom, 1.08) if m <= 12 else 1.))[:, None]).ravel(); so, cl = np.zeros((N * len(P), 3)), np.zeros((N * len(P), 3)); ton_ = lambda l: np.tile(l if nom in ("epicea", "bouleau") else np.clip(.44 + (l - .5) * 1.28, 0, 1), N); L_, Ls = ton_(lum), ton_(_lum_soir(nom, gr, int(m))) * _soir(C, *X.T); F = np.tile(prof, N); un, carte = np.repeat(noms[q], len(P)), np.tile(np.arange(len(P)), N)
                for te in np.unique(T["teinte"][q]): e = np.repeat(T["teinte"][q] == te, len(P)); so[e], cl[e] = A.couleurs(te, L_[e], F[e], Alea(un[e], carte[e]), .06, v[e])
                e = np.repeat(bleuir[q], len(P))[:, None]
                if e.max() > 0: c = np.repeat(pays_(q), len(P), 0) * (.50 + .55 * np.clip(L_ * v, 0, 1))[:, None]; so, cl = so * (1 - e) + c * .5 * e, cl * (1 - e) + c * 1.4 * e
                t1 = np.clip(g.normal(1, .10, N), .76, 1.20)[:, None] * (1 + g.normal(0, .022, (N, 3))); ton = np.repeat(t1, len(P), 0)
                if nom == "epicea": compte += entier(s.cimes, q, nom, .42, t1, g)
                haut = np.tile(P[:, 2] > .70, N) & (nom == "epicea"); g = Alea(un, carte + 1000); c0, nb = D.CASES[CASE_DE[nom]]; a = {"epicea": .07, "bouleau": .12}.get(nom, .55); cas = c0 + g.integers(0, nb, len(X)); cas = np.where((np.tile(P[:, 2], N) < .66) & (g.random(len(X)) < .55), cas, D.CASES["leger"][0] + g.integers(0, 2, len(X))) if nom == "bouleau" else cas; V_ = X, taille, taille * {"bouleau": 1.12, "epicea": .86}.get(nom, .92), g.normal(0, a, len(X)), cas, *avec(so * ton, cl * ton, L_ * v, Ls), g.random(len(X)); fin = (m >= 30) & (Alea(un, carte + 3000).random(len(X)) < .42)
                for S_, k_ in ((s, ~fin & ~haut), (s.fins, fin & ~haut), (s.etages, haut)): k_.any() and S_.mettre(*(w[k_] for w in V_))
                compte += len(X)
    for i in np.flatnonzero(fut): k, H, x, y, z = (T[a][i] for a in ("sorte", "h", "x", "y", "z")); e, te = H * (.019 if k == 0 else .012), {0: v3(.60, .55, .48), 2: v3(.98, .97, .92)}[k]; b.tube([[x, y, z - .3], [x, y, z + H * .55]], [e * 1.3, e * .7], 3, "blanc", te * (1 - .35 * bleuir[i]) + v3(.52, .60, .62) * .35 * bleuir[i], False, ombre=False)
    for i in np.flatnonzero((d < 62) & (T["sorte"] != 3)):   # les troncs
        k, H = T["sorte"][i], T["h"][i]; x, y, z = T["x"][i], T["y"][i], T["z"][i]; g = np.random.default_rng(int(noms[i] % np.uint64(1 << 31))); w = g.uniform(0, 6.283); pres = d[i] < 24; te = {0: v3(.94, .92, .86) if T["teinte"][i] in ("hetre", "clair") else v3(.84, .76, .66), 1: v3(.78, .66, .56), 2: v3(1.02, 1.0, .96)}[k]; ba = {0: "hetre" if T["teinte"][i] in ("hetre", "clair") else "ecorce", 1: "ecorce", 2: "bouleau"}[k] if d[i] < 40 else "blanc"; te = te if d[i] < 40 else te * {0: .72, 1: .55, 2: .96}[k]; e = H * {0: .021, 1: .015, 2: .0125}[k]; f = np.array([0, .10, .28, .50, .74] if pres else [0, .3, .74]) * (1.22 if k == 2 else 1.)
        p = H * (.030 if k == 0 else .018 if k == 2 else .004); dx, dy = p * np.sin(f * 5 + w) - p * np.sin(w), p * np.cos(f * 4 + w) - p * np.cos(w); R = np.interp(f, [0, .10, .28, .5, .74], [1.65, 1.08, .92, .62, .10]) * e; X = np.c_[x + dx, y + dy, z - .25 + (H + .25) * f]; b.tube(X, R, 9 if d[i] < 16 else 6 if pres else 4, ba, te, False, ombre=False)
        if k in (0, 2) and pres:   # les grosses branches, qui montent dans la cime
            for j in range(4): f0 = (.37 if k == 0 else .30) + .085 * j; a0 = w + j * 2.4; c0 = np.array([np.interp(f0, f, X[:, i_]) for i_ in range(3)]); lg = H * (.185 if k == 0 else .14) * (1 - .10 * j); c1 = c0 + [np.cos(a0) * lg * .5, np.sin(a0) * lg * .5, lg * .62]; c2 = c0 + [np.cos(a0) * lg, np.sin(a0) * lg, lg * 1.05]; b.tube([c0, c1, c2], [e * .46, e * .28, e * .10], 5, ba, te * .96, False, ombre=False)
    return s, compte


# ---- les genêts en fleur, les fougères, le lierre du muret
def genets(s, C, L):
    """L : (x, y, z, rayon, hauteur) ; un buisson de baguettes vertes, ses fleurs jaunes vers le haut et vers le soleil"""
    so = J.SOLEIL
    for x, y, z, r, haut in L:
        g = np.random.default_rng(abs(int(x * 37 + y * 11))); n = int(17 * r * r + 12); q = A.boule(g, n); q[:, 2] = np.abs(q[:, 2]); P = q * g.uniform(.45, .92, n)[:, None] * [r, r, haut * .78] + [x, y, z + haut * .10]; v = S.voile(C, *P.T); l = np.clip((q @ so) * .70 + .40, 0, 1); a, b_ = A.couleurs("genet", l, .30 + .7 * q[:, 2], g, .06, v); t = .56 * r ** .5 * g.uniform(.85, 1.15, n); s.mettre(P, t, t * 1.12, np.clip(q[:, 0] * 0 + g.normal(0, .22, n), -.5, .5), D.CASES["tige"][0] + g.integers(0, 2, n), *avec(a, b_, l * v, l * _soir(C, *P.T)), g.random(n))
        n = int(46 * r * r + 16); q = A.boule(g, n); q[:, 2] = np.abs(q[:, 2]) * .9 + .16; k = (q @ so + g.normal(0, .34, n)) > .02; q = q[k]; n = len(q); P = q * g.uniform(.86, 1.06, n)[:, None] * [r, r, haut * .86] + [x, y, z + haut * .12]; v = S.voile(C, *P.T); l = np.clip((q @ so) * .62 + .50, 0, 1); a, b_ = A.couleurs("fleurs", l, .55 + .45 * np.clip(q[:, 2], 0, 1), g, .05, v); t = .27 * r ** .5 * g.uniform(.75, 1.25, n); s.mettre(P, t, t * 1.0, np.clip(-q[:, 0] * 0 + g.normal(0, .34, n), -.8, .8), D.CASES["genet"][0] + g.integers(0, 2, n), *avec(a, b_, l * v, l * _soir(C, *P.T)), g.random(n))
def fougeres(s, C, P, taille, graine=4):
    """des touffes de fougères : leurs frondes s'ouvrent du pied"""
    n = len(P); g = np.random.default_rng(graine); v = S.voile(C, *P.T); l = np.clip(g.normal(.72, .14, n), 0, 1); a, b_ = A.couleurs("fougere", l, np.ones(n), g, .06, v); s.mettre(P + np.c_[np.zeros((n, 2)), taille * .80], taille, taille * .92, g.normal(0, .10, n), D.CASES["fougere"][0] + g.integers(0, 2, n), *avec(a, b_, l * v, l * _soir(C, *P.T)), g.random(n))
def bouquets(s, C, P, taille, teinte, case, graine=5, a=.4, haut=1.):
    n = len(P); g = np.random.default_rng(graine); v = S.voile(C, *P.T); l = np.clip(g.normal(.66, .16, n), 0, 1); p, q = A.couleurs(teinte, l, np.ones(n), g, .07, v); s.mettre(P, taille, taille * haut, g.normal(0, a, n), D.CASES[case][0] + g.integers(0, D.CASES[case][1], n), *avec(p, q, l * v, l * _soir(C, *P.T)), g.random(n))


# ---- ce qui est posé par endroits : les genêts, les fougères des lisières, le lierre des murets
IMAGE = [(717.2, 6.6, .85, 1.15), (719.4, 7.6, 1.05, 1.45), (721.8, 6.4, .70, .95), (728.6, 7.2, 1.10, 1.50), (731.0, 6.2, .75, 1.0), (739.5, 7.6, 1.15, 1.55), (742.2, 6.6, .90, 1.2), (745.6, 7.9, 1.2, 1.6), (755., 7.4, 1.1, 1.5), (708.6, 7.4, .9, 1.2),
         (712.5, -6.4, .80, 1.0), (714.8, -7.6, 1.05, 1.30), (717.6, -6.8, .70, .85), (726.5, -8.4, 1.15, 1.35), (729.4, -7.4, .85, 1.05), (741., -8.8, 1.2, 1.4), (744.6, -7.6, .95, 1.1), (752., -9.6, 1.25, 1.45), (733., -11.4, 1.1, 1.2), (722.6, -11.8, 1.2, 1.25), (762., -7.2, 1.1, 1.25), (767., -8.8, 1.2, 1.35)]   # les genêts de l'image, au mètre de la route du col
def pied(u, o): x, y = J.pos(u, o).T; return J.haut(x, y, np.mod(u, J.N), o)
def ou_genets():
    """(x, y, z, rayon, hauteur) de tous les genêts du tour"""
    L = [(float(J.du_col(u)), o, r, h) for u, o, r, h in IMAGE]
    for a, b, c, o0, o1, n, r0, r1 in K.GENETS:
        g = np.random.default_rng(int(a) * 7 + 1); P = []
        for _ in range(n * 30):
            if len(P) >= n: break
            u, o, r = g.uniform(a, b), g.uniform(o0, o1), g.uniform(r0, r1)
            if all(np.hypot(u - p[0], o - p[1]) > .72 * (r + p[2]) for p in P): P.append((u, o, r))
        L += [(u, c * o, r, r * g.uniform(1.15, 1.4)) for u, o, r in P]
    u, o, r, h = np.array(L).T; x, y = J.pos(u, o).T; k = S.libre(x, y, 1.6); return np.c_[x, y, pied(u, o), r, h][k]
def ou_fougeres():
    """(x, y, z, taille) : à la lisière des bois, et au-dessus des murets"""
    g = np.random.default_rng(31); R = []
    for c, nom, _, _, L in K.BOIS:
        L = np.array(L, float).T; n = int((L[0, -1] - L[0, 0]) * 7); u, o = g.uniform(L[0, 0], L[0, -1], n), g.uniform(4.6, 13., n); t, r = g.uniform(.34, .62, n), g.random(n); x, y = J.pos(u, c * o).T; lim = np.interp(u, L[0], L[1]); m = J.mur(u, c)[1] > .3
        k = (lim < 20) & ((J.bruit(x, y, 4.2, 411, 2) > (.06 if nom not in ("bouleaux", "claire") else .14)) & (o > lim - 4.6) & (o < lim + 1.5) | m & (J.bruit(x, y, 2.6, 412, 2) > .27) & (o < 6.4)) & ((o > 5.2) | m) & S.libre(x, y, 1.2); R.append(np.c_[x[k], y[k], pied(u[k], c * o[k]), t[k] * np.where(o[k] < 6.4, .74, 1)])
    return np.concatenate(R)
def ou_lierre():
    """(x, y, z, taille) : quelques coulées de lierre sur les murets"""
    R = []; place = [float(J.du_col(v)) for v in (704.0, 727.4, 752.)] + [986.5, 1012.4, 1611.2, 1634.6, 1652.]
    for a, b, c, *_ in K.MURS:
        g = np.random.default_rng(int(a)); m = int((b - a) * 21); u = g.uniform(a, b, m); O, H = J.mur(u, c); n = np.maximum(J.bruit(u, u * 0, 2.6, 413, 2), np.max([k - .42 * np.abs(u - v) for v, k in zip(place, (.60, .50, .50, .42, .5, .55, .45, .5))], 0)); r = g.random(m) ** 1.7; k = (H > .5) & (n > .20 + .30 * r); u, O, H, r = u[k], O[k], H[k], r[k]; q = J.pos(u, c * (O - .05 + .12 * (1 - r) + g.normal(0, .03, len(u)))); R.append(np.c_[q, J.alt(u) + H * (1.12 - .95 * r), g.uniform(.10, .17, len(u))])
    return np.concatenate(R)


# ---- l'herbe
def herbe(paquet, H_, u0, u1):
    """les touffes du morceau, prises dans celles de tout le tour ; les grandes se voient aussi d'une rampe à l'autre. Peintes avant le sol (rang -1) : même image, et l'écran ne peint plus la moitié du sol, la matière la plus chère (27/12)"""
    u = J.deplier(H_["u"], (u0 + u1) / 2); loin = cKDTree(J.bout(u0 - 10, u1 + 60, 3)).query(np.c_[H_["x"], H_["y"]])[0]; k = ((u > u0 - 15) & (u < u1 + 130) | (H_["w"] > 1.0) & (loin < 130)) & (np.modf(np.abs(H_["x"] * 3.31 + H_["y"] * 5.77))[0] > .2); X, Y, z, W_, H, K_, c, l, e = (H_[q][k] for q in ("x", "y", "z", "w", "h", "k", "c", "l", "e")); n = len(X); r = lambda q: np.repeat(q, 4, 0); t = K_.astype(int); h_ = lambda a, b: np.modf(np.abs(X * a + Y * b))[0]   # aC, sa quatrième valeur : le dessin (0 à 7), combien de loin (0 à 3), le soleil de l'après-midi (0 à 3), celui du couchant (0 ou 1)
    T = CO.contours(str(V.PLANCHES / "touffes.webp"), 4, 2, 3, .36, 4)[t % 8]; q = np.round(np.clip(np.stack([(T[..., 0] - .015) / .97, (1 - T[..., 1] - .01) / .975], 2), 0, 1) * 255).reshape(-1, 2); i = np.arange(n)[:, None] * 4; cl = np.searchsorted([.40, .60, .80], np.modf(np.abs(X * 7.31 + Y * 13.77))[0]); R = np.array([66., 90., 125., 190.]); po = R[np.searchsorted(R, np.minimum(62 + 51 * W_, 190) * np.array([1., .9, .8, .7])[cl])]   # chacune a sa portée, et pousse en y arrivant, loin (jherbe, col.js) ; une sur cinq en moins partout (.2, plus haut), pour payer cette distance (Kiki, 28/12)
    cle, rang = ranger(X, Y, po, 8., 16.); deux = lambda q: np.concatenate([q, q])
    paquet.maille("jherbe", -1, {"position": r(np.stack([X, z - .012 - H * .035, -Y], 1)), "aC": emballage.octets(np.c_[r(c), r(K_ + 8 * cl + 32 * np.minimum(np.floor(3 * l + h_(3.17, 5.91)), 3) + 128 * (e > .36 + .28 * h_(9.13, 4.27)))]), "aQ": emballage.octets(np.c_[q, r(W_ * 100), r(H * 100)])}, np.concatenate([i + [0, 1, 2], i + [0, 2, 3]]), portee=deux(po), cle=deux(cle), rang=deux(rang)); return n
FLEURIES = (3, 4, 5, 6, 7)
BORDS = ("VO", "VE", "R")   # les routes qui partent du tour : l'herbe les suit sur leurs premiers mètres
def _bord(x, y, noms=BORDS):
    """-> la distance au tour, son mètre, l'écart ; la distance à la route la plus proche (2,1 : son bord, comme sur le col), le point de son axe en face, combien d'herbe y mettre"""
    d, u, o = J.place(x, y); e, q, p = d - J.demi(u) + J.DEMI, J.pos(u, np.zeros(len(u))), np.ones(len(x))
    for nom in noms: R = J.RUBANS[nom]; dr, v, _ = R.place(x, y); er = dr - R.demi + J.DEMI; k = (er < e) & (v < 62); e = np.where(k, er, e); q[k] = R.pos(v[k], np.zeros(k.sum())); p = np.where(k, liss(62, 34, v), p)
    return d, u, o, e, q, p
def touffes(sol, C, u0, fond):
    """les touffes en face de 100 m du tour -> leur mètre, leur place, leur taille, leur sorte, leur couleur. Tirées sur le terrain, au mètre carré : la même herbe dehors et dedans d'un virage, au coin d'un carrefour"""
    u1 = min(u0 + 100, J.N); g = np.random.default_rng(int(u0) + 3); X, Y, W_, H, K_ = [], [], [], [], []; pont = lambda u, d: (u > J.PONT_[0] - 3.2) & (u < J.PONT_[1] + 3.2) & (d < 3.7); A = 3.; B = J.pos(np.arange(u0, u1)); noms = [n for n in BORDS if np.hypot(*(B[:, None] - J.RUBANS[n].P[None, :62:4]).reshape(-1, 2).T).min() < 126]; cx, cy = (v.ravel() for v in np.meshgrid(*(np.arange(B[:, i].min() - 126, B[:, i].max() + 126, A) for i in (0, 1)))); ce = _bord(cx, cy, noms)[3]
    def semer(dens, a, b, larg, haut, sortes):
        """dens : combien par mètre carré, entre a et b mètres de l'axe ; un talus qui monte se voit mieux qu'une pente qui descend : il en a plus"""
        i = np.flatnonzero((ce > a - .71 * A) & (ce < b + .71 * A)); i = np.repeat(i, g.poisson(dens * A * A, len(i))); x, y = cx[i] + g.uniform(-A / 2, A / 2, len(i)), cy[i] + g.uniform(-A / 2, A / 2, len(i)); d, uu, oo, e, ax, p = _bord(x, y, noms); k = (uu >= u0) & (uu < u1) & (e >= a) & (e < b); q, d, uu, oo, ax, p = np.stack([x, y], 1)[k], d[k], uu[k], oo[k], ax[k], p[k]
        if 3.1 < b < 9: v = q - ax; v /= np.linalg.norm(v, axis=1, keepdims=True) + 1e-6; monte = J.sol(*(ax + 8 * v).T) - J.sol(*(ax + 3.4 * v).T); p = p * ((.80 + .20 * liss(-1.4, .5, monte)) if b < 4.3 else (.52 + .48 * liss(-1.4, .5, monte)))
        if a > 8: v = q - ax; v /= np.linalg.norm(v, axis=1, keepdims=True) + 1e-6; p = p * (1 + .8 * liss(.05, .30, (J.sol(*(ax + b * v).T) - J.sol(*(ax + a * v).T)) / (b - a))); double = g.random(len(q)) < p - 1; q, d, uu, oo, p = (np.concatenate([w, w[double]]) for w in (q, d, uu, oo, p)); q[len(double):] += g.uniform(-.8, .8, (double.sum(), 2))
        n = len(q); dur, f, eau = J.champs_(*q.T); e_ = J.DEMI + dur; plage = J.bruit(*q.T, 3.4, 74, 3) + .5 * J.bruit(*q.T, 13, 75, 2); som, hh = K.sommet(uu) * liss(70, 40, d), 1 + (K.haut_herbe(uu, oo) - 1) * liss(70, 40, d); cm = np.sign(oo)
        k = (g.random(n) < p * (1 - .55 * som)) & (dur > .16) & (f > .05) & (eau > .30) & ~pont(uu, d) & ((e_ > 3.0) | (plage > .10 - .10 * (e_ - 2.2))) & ((e_ < 3.) | (plage > -.20) | (g.random(n) < .75))
        for c in (1, -1): m, h_ = J.mur(uu, c); k &= ~((cm == c) & (h_ > .1) & (d - m > np.where(plage > .02, -.10, -.34)) & (d - m < .50))
        q, d, uu, oo, plage, e_, som, hh = (v[k] for v in (q, d, uu, oo, plage, e_, som, hh)); n = len(q)
        s = G.fleuri(q[:, 0], q[:, 1]); fl = K.fleurs(uu, oo); p = np.where(s > .20, 3, np.where(s < -.23, 4, 0)); t = np.where((p > 0) & (g.random(n) < .50 * fl), p, np.asarray(sortes)[g.integers(0, len(sortes), n)]); t = np.where((g.random(n) < .96 * som) & (t != 3) & (t != 4), (r_ := g.random(n), np.where(r_ < .03, 2, np.where(r_ < .18, 0, 1)))[1], t); t = np.where((t == 2) & (np.modf(np.abs(q[:, 0] * 5.13 + q[:, 1] * 9.71))[0] < .5), 1, t);   # vers le sommet, une herbe rase et sèche ; les graminées blondes, deux fois moins partout : c'est la touffe qu'on reconnaît (Kiki, 29/12)
        rare = J.bruit(q[:, 0], q[:, 1], 9, 79, 2); t = np.where((rare > .22) & (g.random(n) < .10 * fl * K.digitales(uu)) & (e_ > 3.4), 5, t); t = np.where((rare < -.27) & (g.random(n) < .12 * fl * (K.digitales(uu) > 0)) & (e_ > 4.5), 6, t)
        ras = (e_ < 3.1) & (t != 1) & (g.random(n) < .7); t = np.where(ras, np.where(g.random(n) < .5, 7, 1), t); paq = (e_ < 3.3) & (J.bruit(q[:, 0], q[:, 1], 2.6, 82, 2) > .16) & (g.random(n) < .55); t = np.where(paq, 3, t)   # au ras de la route : des plages de pâquerettes
        e = np.where(e_ < 3.05, g.uniform(.50, 1.50, n), g.uniform(.72, 1.28, n)) * (1 + .7 * plage);   # contre la route, des tailles très inégales, et par paquets : pareilles et régulières, elles faisaient une échelle (30/12)
        X.append(q[:, 0]); Y.append(q[:, 1]); W_.append(larg * e * (.45 + .55 * hh)); H.append(haut * e * hh * (1 - .28 * som) * g.uniform(.85, 1.15, n) * np.select([t == 5, t == 6, t == 7, t == 3, t == 4], [1.55, 1.15, .75, np.where(e_ < 3.3, .62, 1.10), 1.05], 1.)); K_.append(t)
    semer(12.5, 2.28, 3.05, .34, .25, [1, 1, 7, 1]); semer(10.5, 2.8, 4.2, .48, .40, [1, 0, 1, 1, 2]); semer(8.4, 4.0, 8.5, .74, .56, [0, 1, 2, 0, 0, 1, 1]); semer(2.7, 8.5, 15, 1.1, .72, [0, 2, 0, 1, 0]); semer(.55, 15, 38, 1.8, .86, [0, 2, 2, 0]); semer(.12, 38, 120, 2.2, .95, [0, 0, 2])   # au loin : de quoi donner un poil à la colline
    X, Y, W_, H, K_ = (np.concatenate(v) for v in (X, Y, W_, H, K_)); d, u, o = J.place(X, Y); z = J.sol(X, Y); k = (d < 11.9) | (np.min(J.champs_(X, Y), 0) < 8); z[k] = J.haut(X[k], Y[k], u[k], o[k]); large = lambda: np.mean([fond.ombre(X + a, Y + b, d, u + a, o + b) for a, b in ((0, 0), (.3, 0), (-.3, 0), (0, .3), (0, -.3), (.42, .42), (-.42, .42), (.42, -.42), (-.42, -.42))], 0)   # l'ombre sur toute la touffe : prise en un seul point, un trou de soleil de 4 cm l'allumait en entier au milieu de l'ombre (le couchant, 800 m, 30/12)
    v = G.voiler(X, Y, C, d) * (1 - .78 * large()); c, vert, e_ = sol.couleur(X, Y, v, d, u, o); l_ = sol.lumiere(X, Y, v)[0]; f = S.foret(X, Y, d, u, o) > .5
    with J.couchant(): es = sol.lumiere(X, Y, G.voiler(X, Y, C, d) * (1 - .78 * large()))[0]
    k = ((vert > .55) | (e_ < 3.6)) & (g.random(len(X)) < np.where(f, .22, 1.)); X, Y, z, W_, H, K_, c, e_, f, l_, es = (q[k] for q in (X, Y, z, W_, H, K_, c, e_, f, l_, es)); K_ = np.where(f & np.isin(K_, (2, 3, 4)), 0, K_)
    c = c * g.normal(1.10, .07, len(c))[:, None]; pres = (np.clip((4.4 - e_) / 1.4, 0, 1) * .62)[:, None]; l = c.sum(1, keepdims=True) / G.HERBE.sum(); c = c * (1 - pres) + G.HERBE * np.minimum(l * 1.02, 1.10) * pres; sec = (K_ == 2)[:, None]; l2 = np.minimum(l, 1.15); c = np.where(sec, c * .35 + v3(170, 158, 108) * (l2 + (1 - l2) * v3(-.05, 0, .30)) * .65, c); f = np.isin(K_, FLEURIES); l = np.minimum(l, 1.08); c[f] = (v3(152, 150, 142) * (l + (1 - l) * v3(-.05, 0, .30)))[f]   # une touffe fleurie porte ses vraies couleurs dans l'image ; contre le goudron, la terre ne déteint pas sur l'herbe
    return dict(u=J.place(X, Y)[1], x=X, y=Y, z=z, w=W_, h=H, k=K_.astype("f4"), c=c, l=l_, e=es)
