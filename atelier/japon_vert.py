"""Le parcours japonais, ce qui pousse dans un morceau, prêt pour le jeu : les bouquets des arbres (matière « jfeuilles »), leurs troncs, les massifs de fleurs, l'herbe (« jherbe »)."""
from pathlib import Path
import numpy as np
from scipy.spatial import cKDTree
import emballage, japon_arbres as A, japon_contours as CO, japon_riz as RZ, japon_sol as G, japon_nappe as W, japon_pays as J, japon_planche as D, japon_semis as S
from japon_pays import liss
PLANCHES = Path(__file__).resolve().parent.parent / "niveau-japon"

CASE_DE = {"feuillu": "feuillu", "cedre": "cedre", "erable": "erable", "pin": "pin", "bambou": "bambou", "buisson": "buis"}
class Alea:
    """un tirage au sort attaché à une chose (a) et à sa partie (b), jamais au morceau qu'on fabrique : au changement de morceau, chaque arbre garde ses couleurs. Les mêmes noms que ceux de numpy"""
    def __init__(s, a, b=0): s.a, s.b = np.broadcast_arrays(np.asarray(a, np.uint64), np.asarray(b, np.uint64)); s.c = 0
    def _tirer(s):
        s.c += 1
        with np.errstate(over="ignore"):
            x = s.a * np.uint64(0x9E3779B97F4A7C15) + s.b * np.uint64(0xC2B2AE3D27D4EB4F) + np.uint64(s.c) * np.uint64(0x165667B19E3779F9)
            for d, m in ((30, 0xBF58476D1CE4E5B9), (27, 0x94D049BB133111EB)): x = (x ^ (x >> np.uint64(d))) * np.uint64(m)
        return ((x ^ (x >> np.uint64(31))) >> np.uint64(11)) / 2. ** 53
    def random(s, n=None):
        if n is None or np.ndim(n) == 0: return s._tirer()
        return np.stack([s._tirer() for _ in range(n[1])], 1)
    def uniform(s, a, b, n=None): return a + (b - a) * s.random(n)
    def normal(s, m, e, n=None): u, v = s.random(n), s.random(n); return m + e * np.sqrt(-2 * np.log(1 - u)) * np.cos(2 * np.pi * v)
    def integers(s, a, b, n=None): return np.minimum(a + (s.random(n) * (b - a)).astype(int), b - 1)
def nom_de(x, y): return (np.round(np.asarray(x) * 20).astype(np.int64) + 400000).astype(np.uint64) * np.uint64(1000003) + (np.round(np.asarray(y) * 20).astype(np.int64) + 400000).astype(np.uint64)


def combien(d, sorte):
    """le nombre de bouquets d'un arbre, selon sa distance à la route où l'on roule"""
    n = 112 if d < 13 else 62 if d < 24 else 36 if d < 45 else 18 if d < 80 else 8 if d < 160 else 4 if d < 420 else 0
    if sorte == 1 and 8 <= n < 60: n *= 1.45   # les cèdres font le fond du décor : plus fins
    return max(3, int(n * {0: 1., 1: 1.05, 2: 1.1, 3: .7, 4: .30, 5: .34}[sorte])) if n else 0


class Bouquets:
    """des cartes : place, demi-largeur, demi-hauteur, angle, case de la planche, deux couleurs"""
    def __init__(s): s.L = []
    def mettre(s, P, w, h, a, case, sombre, clair, miroir=None): n = len(P); s.L.append(tuple(np.broadcast_to(np.asarray(v, float), (n, *np.shape(v)[1:]) if np.ndim(v) > 1 else (n,)).copy() for v in (P, w, h, a, case, sombre, clair, np.zeros(n) if miroir is None else miroir)))


def ranger(x, y, portee=np.inf, pres=16., loin=32.):
    """l'ordre où des cartes se peignent, la plus proche d'abord : on ne roule que dans un sens, on sait donc d'où chaque carreau se voit -> son carreau, son rang dans le carreau. Près de la route, des carreaux deux fois plus petits"""
    d, _, _ = J.place(x, y); c = np.where(d < 60, pres, loin); i, j = np.floor(x / c).astype(np.int64), np.floor(y / c).astype(np.int64); r = np.zeros(len(x), np.int64)
    for b in range(12): r |= (((i + 2048) >> b & 1) << 2 * b) | (((j + 2048) >> b & 1) << 2 * b + 1)
    cle = r | (c == loin).astype(np.int64) << 24 | np.unique(np.broadcast_to(portee, len(x)), return_inverse=True)[1].astype(np.int64) << 25; _, k = np.unique(cle, return_inverse=True); n = np.bincount(k); mx, my = np.bincount(k, x) / n, np.bincount(k, y) / n
    d, u, _ = J.place(mx, my); V = J.pos(np.clip(u - 12 - .6 * d, 0, J.N - 1), np.zeros(len(u))); return cle, np.hypot(x - V[k, 0], y - V[k, 1])   # vu d'un peu avant ; de plus loin s'il est loin de la route


def emballer(paquet, lots):
    """tous les bouquets en un seul maillage. lots : (des bouquets, la distance au-delà de laquelle ils ne se dessinent plus)"""
    L = [(l, p) for b, p in lots for l in b.L]; P, w, h, a, case, so, cl, mi = (np.concatenate([l[i] for l, _ in L]) for i in range(8)); portee = np.concatenate([np.full(len(l[0]), p) for l, p in L]); n = len(P)
    T = CO.contours(str(PLANCHES / "feuilles.webp"), 8, 4, 1, .40, 4)[case.astype(int)] * 256; m = np.where(mi > .5, -1., 1.)[:, None]; x, y = (T[..., 0] - 128) / 125 * m * w[:, None], (128 - T[..., 1]) / 125 * h[:, None]   # la carte de toujours, découpée au ras de ses feuilles
    c, k = np.cos(a)[:, None], np.sin(a)[:, None]; X, Y = x * c - y * k, x * k + y * c; u, v = ((np.mod(case, 8) * 256)[:, None] + T[..., 0]) / 2048, ((np.floor(case / 8) * 256)[:, None] + T[..., 1]) / 1024
    r = lambda q: np.repeat(q, 4, 0); G = np.stack([P[:, 0], P[:, 2] - J.ALT0, -P[:, 1]], 1); k = np.arange(n)[:, None] * 4; cle, rang = ranger(P[:, 0], P[:, 1], portee); deux = lambda q: np.concatenate([q, q])
    paquet.maille("jfeuilles", -2, {"position": r(G), "aCoin": np.round(np.stack([X, Y], 2).reshape(-1, 2) / 12 * 32767).astype("i2"), "uv": np.round(np.stack([u, v], 2).reshape(-1, 2) * 65535).astype("u2"), "aS": emballage.octets(np.c_[r(so), np.zeros(4 * n)][:, :4]), "aK": emballage.octets(np.c_[r(cl), np.zeros(4 * n)][:, :4])}, np.concatenate([k + [0, 1, 2], k + [0, 2, 3]]), portee=deux(portee), cle=deux(cle), rang=deux(rang), trie=1); return n


def arbres(T, C, u0, u1, b, loin_=None):
    """les arbres à moins de 420 m du morceau -> leurs bouquets ; les troncs vont dans b (japon_bati), ceux des arbres à plus de 60 m de la route dans loin_"""
    Q = cKDTree(J.P[int(max(0, u0 - 10)):int(min(J.N, u1 + 130)):3]); d = Q.query(np.stack([T["x"], T["y"]], 1))[0]; noms = nom_de(T["x"], T["y"]); s = Bouquets(); s.fins = Bouquets(); dc = cKDTree(J.P[int(max(0, u0 - 420)):int(min(J.N, u1 + 420)):3]).query(np.stack([T["x"], T["y"]], 1))[0]; bleuir = J.liss(70, 300, dc)   # avec la distance, un arbre prend peu à peu la couleur du pays au loin : la même dans deux morceaux voisins, quel que soit son nombre de cartes
    pays_ = lambda q: W.lointain(np.c_[T["x"][q], T["y"][q], T["z"][q]], np.full(len(q), 160.))[0]; n = np.array([combien(a, k) for a, k in zip(d, T["sorte"])]); compte = 0
    for k, nom in enumerate(S.SORTES):
        for m in np.unique(n[(T["sorte"] == k) & (n > 0)]):
            for gr in range(6):
                q = np.flatnonzero((T["sorte"] == k) & (n == m) & (T["graine"] == gr))
                if not len(q): continue
                loin = m <= 4 and nom in ("feuillu", "cedre", "erable"); H = T["h"][q]
                g = Alea(noms[q])
                if loin:   # très loin : l'arbre entier sur une ou deux cartes
                    x, y, z = T["x"][q], T["y"][q], T["z"][q]; c0, nb = D.CASES["loinc" if nom == "cedre" else "loinf"]; v = S.voile(C, x, y, z + H * .75); l = np.clip(.80 * v + .08, 0, 1); ton = g.normal(1, .08, (len(q), 1)); c = pays_(q) * (.55 + .5 * l)[:, None]; so, cl = c * (.46 if nom == "cedre" else .52), c * (1.16 if nom == "cedre" else 1.46); e = bleuir[q][:, None]
                    for te in np.unique(T["teinte"][q]): i = np.flatnonzero(T["teinte"][q] == te); un = np.ones(len(i)); so[i] = so[i] * e[i] + A.couleurs(te, .30 * un, un, Alea(noms[q][i], 7), 0, v[i])[0] * (1 - e[i]); cl[i] = cl[i] * e[i] + A.couleurs(te, .66 * un, un, Alea(noms[q][i], 7), 0, v[i])[1] * (1 - e[i])
                    so, cl = so * ton, cl * ton; w = H * (.52 if nom == "cedre" else .58); s.mettre(np.c_[x, y, z + H * (.5 if nom == "cedre" else .56)], w, H * (.52 if nom == "cedre" else .50), g.normal(0, .05, len(q)), c0 + g.integers(0, nb, len(q)), so, cl, g.random(len(q))); compte += len(q); continue
                P, t, lum, prof = A.modele(nom, gr, int(m)); N = len(q); X = (P[None] * H[:, None, None] + np.stack([T["x"][q], T["y"][q], T["z"][q]], 1)[:, None]).reshape(-1, 3); v = S.voile(C, *X.T); taille = (t[None] * H[:, None]).ravel() * (1.14 if m <= 12 and nom == "feuillu" else 1.); so, cl = np.zeros((N * len(P), 3)), np.zeros((N * len(P), 3)); L = np.tile(lum, N); F = np.tile(prof, N)
                un, carte = np.repeat(noms[q], len(P)), np.tile(np.arange(len(P)), N)
                for te in np.unique(T["teinte"][q]): e = np.repeat(T["teinte"][q] == te, len(P)); so[e], cl[e] = A.couleurs(te, L[e], F[e], Alea(un[e], carte[e]), .06, v[e])
                e = np.repeat(bleuir[q], len(P))[:, None]
                if e.max() > 0: c = np.repeat(pays_(q), len(P), 0) * (.50 + .55 * np.clip(L * v, 0, 1))[:, None]; f_ = .46 if nom == "cedre" else .52, 1.16 if nom == "cedre" else 1.46; so, cl = so * (1 - e) + c * f_[0] * e, cl * (1 - e) + c * f_[1] * e
                ton = np.repeat(np.clip(g.normal(1, .11, N), .74, 1.22), len(P))[:, None] * np.repeat(1 + g.normal(0, .04, (N, 3)), len(P), 0); g = Alea(un, carte + 1000); c0, nb = D.CASES[CASE_DE[nom]]; a = {"cedre": .16, "pin": .10, "bambou": .3}.get(nom, .55); V_ = X, taille, taille * (.92 if nom != "pin" else 1.), g.normal(0, a, len(X)), c0 + g.integers(0, nb, len(X)), so * ton, cl * ton, g.random(len(X)); fin = (m >= 30) & (nom != "bambou") & (Alea(un, carte + 3000).random(len(X)) < .42) & ((nom != "cedre") | (np.tile(P[:, 2], N) < .78))   # un arbre du bord de route : passé 240 m, quatre bouquets sur dix ne se dessinent plus
                for S_, k_ in ((s, ~fin), (s.fins, fin)): k_.any() and S_.mettre(*(w[k_] for w in V_)); compte += len(X)
    for i in np.flatnonzero((d < 60) & (T["sorte"] != 5)):   # les troncs
        k, H = T["sorte"][i], T["h"][i]; x, y, z = T["x"][i], T["y"][i], T["z"][i]; w = float(noms[i] % np.uint64(628)) / 100; e = H * {0: .024, 1: .017, 2: .022, 3: .026, 4: .0045}[k]; te = {1: (.66, .50, .41), 3: (.80, .58, .46), 4: (.62, .82, .36)}.get(k, (.80, .64, .54)); h1 = {4: .96, 1: .50}.get(k, .55); p = .05 * H if k != 1 else 0
        if k == 4: P = [(x + .13 * H * q ** 2.2 * np.cos(T["graine"][i] * 1.7), y + .13 * H * q ** 2.2 * np.sin(T["graine"][i] * 1.7), z + H * q) for q in ((0, .32, .62, .86) if d[i] < 9 else (0, .42, .80))]; b.tube(P, [e, e, e * .8, e * .5][:len(P)], 5 if d[i] < 9 else 4 if d[i] < 16 else 3, "blanc", v3(*te) * 1.05, False, ombre=False)
        elif k == 3:   # un pin : un tronc qui se tord, une branche vers chaque nuage d'aiguilles
            gr = T["graine"][i]; n_ = 7; B_ = [(np.cos(j * 2.4 + gr) * (.10 + .24 * (1 - j / n_)), np.sin(j * 2.4 + gr) * (.10 + .24 * (1 - j / n_)), .46 + .5 * j / (n_ - 1)) for j in range(n_)]; axe = lambda f: (x + H * (.035 * np.sin(f * 5.5 + w) + .05 * f * np.cos(w)), y + H * (.035 * np.cos(f * 4.6 + w) + .05 * f * np.sin(w)), z + H * f)
            F_ = (0., .18, .36, .54, .72, .92); b.tube([(x, y, z - .3)] + [axe(f) for f in F_[1:]], [e * r_ for r_ in (1.5, 1.1, .95, .75, .5, .16)], 8 if d[i] < 20 else 5, "bois" if d[i] < 30 else "blanc", v3(*te), True, ombre=False)
            for j, (bx, by, bz) in enumerate(B_[:6] if d[i] < 45 else ()): f = max(.30, bz - .13); a_ = np.array(axe(f)); c_ = np.array([x + bx * H, y + by * H, z + (bz + .012) * H]); b.tube([a_, a_ * .45 + c_ * .55 + [0, 0, -.018 * H], c_], [e * .42 * (1.1 - .1 * j), e * .28, e * .12], 5 if d[i] < 20 else 4, "bois" if d[i] < 30 else "blanc", v3(*te) * .94, True, ombre=False)
        else: b.tube([(x, y, z - .3), (x + p * .3 * np.cos(w), y + p * .3 * np.sin(w), z + H * h1 * .45), (x + p * np.cos(w), y + p * np.sin(w), z + H * h1)], [e * 1.5, e, e * .5], 7 if d[i] < 20 else 4, "bois", np.stack([v3(*te), v3(*te) * (.62 if k == 1 else .84), v3(*te) * (.40 if k == 1 else .50)]), False, ombre=False)   # dans le feuillage, le tronc est à l'ombre : ses bouts clairs sautaient aux yeux ; de loin, le même bois que de près (il était rose)
    if loin_ is not None:   # un arbre plus loin de la route n'avait pas de tronc : sur une crête, sa cime flottait dans le ciel (30/12)
        for i in np.flatnonzero((d >= 60) & (d < 260) & np.isin(T["sorte"], (0, 2, 3))): k, H = T["sorte"][i], T["h"][i]; x, y, z = T["x"][i], T["y"][i], T["z"][i]; e = H * {0: .026, 2: .024, 3: .026}[k]; te = v3(.74, .60, .52) * (1 - .35 * bleuir[i]); loin_.tube([(x, y, z - .5), (x, y, z + H * (.74 if k == 3 else .52))], [e * 1.4, e * .7], 3, "bois", np.stack([te, te * .55]), False, ombre=False)
    return s, compte
v3 = lambda *c: np.array(c, float)


# ---- les massifs de fleurs : des boules serrées sur un coussin de feuilles
FLEURS = {"bleu": ((92, 110, 206), (186, 196, 250)), "mauve": ((140, 98, 196), (224, 190, 246)), "rose": ((198, 104, 160), (252, 198, 224)), "blanc": ((168, 178, 206), (255, 252, 240)), "azalee": ((196, 72, 104), (252, 168, 178)), "jaune": ((200, 158, 40), (255, 232, 110))}
def legumes(s, C, L):
    """les plantes du potager : quelques feuilles chacune"""
    g = np.random.default_rng(5)
    for x, y, z, r, haut, te, n in L:
        q = g.normal(size=(n, 3)); q /= np.linalg.norm(q, axis=1, keepdims=True); q[:, 2] = np.abs(q[:, 2]); P = q * [r * .6, r * .6, haut * .8] + [x, y, z + haut * .12]; v = S.voile(C, *P.T); l = np.clip((q @ J.SOLEIL) * .6 + .55, 0, 1); a, b = A.couleurs(te, l, .5 + .5 * q[:, 2], g, .06, v); t = max(r, haut * .22) * g.uniform(.85, 1.15, n); s.mettre(P, t, t * .9, g.normal(0, .5, n), D.CASES["buis"][0] + g.integers(0, 2, n), a, b, g.random(n))
def massif(s, C, x, y, z, r, haut, couleurs, graine=0, dense=1.):
    """un buisson fleuri, de rayon r"""
    g = np.random.default_rng(graine + abs(int(x * 7 + y * 3))); so = J.SOLEIL; n = int(26 * r * r * dense + 14); q = g.normal(size=(n, 3)); q /= np.linalg.norm(q, axis=1, keepdims=True); q[:, 2] = np.abs(q[:, 2]) * 1.05 - .05; k = g.uniform(.80, 1., n)[:, None]; P = q * k * [r, r, haut] + [x, y, z]; v = S.voile(C, *P.T); l = np.clip((q @ so) * .72 + .42, 0, 1)
    a, b = A.couleurs("buisson", l, .4 + .6 * np.clip(q[:, 2], 0, 1), g, .06, v); s.mettre(P, .34 * r ** .5, .30 * r ** .5, g.normal(0, .5, n), D.CASES["buis"][0] + g.integers(0, 2, n), a, b, g.random(n))
    if couleurs is None: return
    n = int(30 * r * r * dense + 10); q = g.normal(size=(n, 3)); q /= np.linalg.norm(q, axis=1, keepdims=True); q[:, 2] = np.abs(q[:, 2]) * .92 + .10; P = q * g.uniform(.96, 1.10, n)[:, None] * [r, r, haut] + [x, y, z]; l = np.clip((q @ so) * .70 + .50, 0, 1) * S.voile(C, *P.T); c = [FLEURS[couleurs[i]] for i in np.clip(((q[:, 0] * .5 + .5) * len(couleurs) + g.normal(0, .5, n)).astype(int), 0, len(couleurs) - 1)]; f = np.array(c, float); om = v3(.52, .60, .86)[None]; l = l[:, None]; e = 1 + g.normal(0, .05, (n, 1)); so_, cl = f[:, 0] * (om * (1 - l) + l) * e, f[:, 1] * (om * (1 - l) + l) * e; t = g.uniform(.15, .22, n); s.mettre(P, t, t, g.uniform(-3, 3, n) * .3, D.CASES["fleur"][0] + g.integers(0, 2, n), so_, cl, g.random(n))


def derriere(L, fin=False):
    """la route continue derrière la ligne de départ : les touffes des premiers mètres s'y répètent, en miroir, sinon le bas de la première image est nu (30/12) ; fin : la même chose au bout de la route"""
    u, X, Y, z, W, H, K, c = L; q, e = (-1, J.N - 1.) if fin else (0, 0.); T_ = J.TA[q]; r = 2 * ((np.stack([X, Y], 1) - J.P[q]) @ T_); x, y = X - r * T_[0], Y - r * T_[1]; k = (np.abs(u - e) > .3) & (np.abs(u - e) < 8.) & (~np.bool_(fin) | (np.hypot(x - J.P[q][0], y - J.P[q][1]) > 3.7) & (J.eau_ici(x, y)[0] < -1.2))
    return [np.concatenate(v) for v in zip(L, (np.full(k.sum(), np.clip(e, 0, J.N - 2.)), x[k], y[k], z[k] - J.alt(u[k]) + J.alt(e), W[k], H[k], K[k], c[k]))]


def herbe(paquet, sol, C, u0, u1, M, im, dessine=None):
    """les touffes : serrées au bord de la route, plus grandes et plus rares dans les prés. Leur couleur est celle du sol où elles poussent"""
    L = [touffes(sol, C, 100 * i) for i in range(int(max(0, u0 - 15) // 100), int(min(J.N - 2, u1 + 66) // 100) + 1)]
    if u0 < 1: L[0] = derriere(L[0])
    if u1 > J.N - 60: L[-1] = derriere(L[-1], True)
    u, X, Y, z, W, H, K, c = (np.concatenate(v) for v in zip(*L)); k = (u > u0 - 15) & (u < u1 + 66); X, Y, z, W, H, K, c = (v[k] for v in (X, Y, z, W, H, K, c))
    if dessine:   # posée sur le sol tel qu'il est dessiné, en triangles : 2 à 7 % des touffes flottaient ou s'enterraient (30/12). Les jeunes pousses des rizières ont leur propre niveau
        k = ~RZ.dedans(*J.place(X, Y)[1:]); h = dessine(np.stack([X[k], Y[k]], 1)); z = z.copy(); z[k] = np.where(np.isnan(h), z[k], h + .03)
    n = len(X); r = lambda q: np.repeat(q, 4, 0); t = K.astype(int); T = CO.contours(str(PLANCHES / "touffes.webp"), 4, 2, 3, .36, 4)[t % 8]; q = np.round(np.clip(np.stack([(T[..., 0] - .015) / .97, (1 - T[..., 1] - .01) / .975], 2), 0, 1) * 255).reshape(-1, 2); i = np.arange(n)[:, None] * 4; cle, rang = ranger(X, Y, loin=16.); deux = lambda q: np.concatenate([q, q])
    paquet.maille("jherbe", 2, {"position": r(np.stack([X, z - J.ALT0 - .03 - H * .10, -Y], 1)), "aC": emballage.octets(np.c_[r(c), r(K)]), "aQ": emballage.octets(np.c_[q, r(W * 100), r(H * 100)])}, np.concatenate([i + [0, 1, 2], i + [0, 2, 3]]), portee=np.full(2 * n, 62.), cle=deux(cle), rang=deux(rang)); return n


_POUSSES = []
def touffes(sol, C, u0):
    """les touffes de 100 m de route : toujours les mêmes, quel que soit le morceau du décor -> leur mètre, leur place, leur taille, leur sorte, leur couleur"""
    import japon_lieux as K_, japon_the as TH
    u1 = min(u0 + 100, J.N - 2); g = np.random.default_rng(int(u0) + 3); X, Y, W, H, K = [], [], [], [], []
    def semer(dens, a, b, larg, haut, sortes, cote):
        n = int((u1 - u0) * (b - a) * dens); u = g.uniform(u0, u1, n); o = cote * g.uniform(a, b, n); k = (u > 0) & (u < J.N - 2); u, o = u[k], o[k]; q = J.pos(u, o); d, uu, oo = J.place(*q.T); k = (d > a - .15) & (d > 3.18) & ((d > 3.8) | (J.bruit(*q.T, 2.6, 74, 2) > -.14)); m, h_ = J.mur(uu, cote); k &= ~((h_ > .1) & (d - m > -.80) & (d - m < .46)); q, d = q[k], d[k]; n = len(q); s, th = G.fleuri(q[:, 0], q[:, 1], uu[k]); p = np.where(s > th, 3, np.where(s < -th - .03, 4, 0)); t = np.where(p > 0, np.where(g.random(n) < .5, p, 0), np.asarray(sortes)[g.integers(0, len(sortes), n)]); e = g.uniform(.75, 1.25, n) * (1 + .5 * J.bruit(q[:, 0], q[:, 1], 4, 72, 2)); X.append(q[:, 0]); Y.append(q[:, 1]); W.append(larg * e); H.append(haut * e * g.uniform(.85, 1.15, n)); K.append(t)
    for c in (1, -1): semer(11.5, 3.16, 3.95, .42, .22, [1, 1, 7, 6], c); semer(8.0, 3.8, 4.9, .52, .38, [1, 1, 7, 6], c); semer(5.6, 4.7, 8.5, .74, .60, [0, 1, 6, 0, 6, 1, 2], c); semer(2.6, 8.5, 14, 1.05, .74, [0, 6, 0, 1, 6, 2], c); semer(.55, 14, 34, 1.7, .85, [0, 6, 6, 0], c)
    X, Y, W, H, K = (np.concatenate(v) for v in (X, Y, W, H, K)); d, u, o = J.place(X, Y); rue = (u > J.VI) & (u < J.SV - 4); k = ~RZ.dedans(u, o) & ~TH.dedans(d, u, o) & ~((np.abs(u - J.PN) < 14.5) & (d < 4.5)) & ~(rue & ((d < 3.92) | ((d < 13) & (g.random(len(d)) < .45)))) & ~(J.couvert(u) & (d < 4.7)) & K_.hors(X, Y); H = np.where(rue & (d < 16), H * .55, H); W = np.minimum(W, H * np.where((K == 1) | (K == 7), 1.15, 1.5));   # une touffe jamais bien plus large que haute : vue d'un peu haut, l'herbe rase avait l'air de tirets posés par terre (30/12)
    X, Y, W, H, K, d, u, o = (q[k] for q in (X, Y, W, H, K, d, u, o)); z = J.sol(X, Y); k = d < 11.9; z[k] = J.bande(u[k], o[k]); v = S.voile(C, X, Y, z + .2); c, vert = sol.couleur(X, Y, v, d, u, o); f = (S.lire_canopee(C, X, Y) - z) > 2; e, _ = J.eau_ici(X, Y); k = ((vert > .55) | (d < 4.3)) & ((e < -1.2) | ((o > 0) & (d < 4.42) & J.sur_quai(u))) & (g.random(len(X)) < np.where(f & (d > 9), .25, 1.)); X, Y, z, W, H, K, c = (q[k] for q in (X, Y, z, W, H, K, c)); c = c * g.normal(1.06, .06, len(c))[:, None]; f = (np.clip((5.2 - np.hypot(0, d[k])) / 1.4, 0, 1) * .62)[:, None]; l = c.sum(1, keepdims=True) / G.HERBE.sum(); c = c * (1 - f) + G.HERBE * np.minimum(l * 1.02, 1.05) * f; f = (K == 3) | (K == 4); l = np.minimum(l, 1.05); c[f] = (v3(150, 150, 150) * (l + (1 - l) * v3(-.05, 0, .30)))[f]   # une touffe fleurie porte ses vraies couleurs dans l'image ; contre le goudron, la terre ne déteint pas sur l'herbe
    U, O = np.meshgrid(np.arange(max(1, u0), u1, .30), np.arange(4.9, 46, .7), indexing="ij"); E = []   # des roseaux au bord de l'eau, par bouquets
    for co in (1, -1):
        q = J.pos(U.ravel(), co * O.ravel()); e = J.eau_ici(*q.T)[0].reshape(U.shape); i = (e > -1.1).argmax(1); m = np.flatnonzero((e.max(1) > -1.1) & ~J.sur_quai(U[:, 0])); m = np.repeat(m, 2); oo = O[m, i[m]] + g.uniform(-.2, 2.9, len(m)); P = J.pos(U[m, 0], co * oo); d_, uu, _ = J.place(*P.T); m2 = (J.bruit(*P.T, 15, 93, 2) + .5 * J.bruit(*P.T, 4, 94, 2) > .09) & (d_ > 5.2) & (np.abs(uu - 1216) > 9) & ~((uu > J.AR - 30) & (uu < J.AR + 22)); E.append(P[m2])
    P = np.concatenate(E); n = len(P)
    if n: v = S.voile(C, *P.T, J.sol(*P.T) + .6)[:, None]; cc = v3(158, 186, 88) * g.normal(1, .08, (n, 1)); X, Y, z, W, H, K, c = (np.concatenate(v_) for v_ in zip((X, Y, z, W, H, K, c), (*P.T, J.sol(*P.T), g.uniform(.8, 1.4, n), g.uniform(.95, 1.65, n), np.full(n, 5), cc * (v + (1 - v) * G.O_))))
    if not _POUSSES: _POUSSES.append(RZ.pousses(0, J.N, np.random.default_rng(12)))
    p = [v[(_POUSSES[0][0] >= u0) & (_POUSSES[0][0] < u1)] for v in _POUSSES[0]]
    if len(p[0]): u, o, zz, w, h_, t, cc = p; q = J.pos(u, o); v = S.voile(C, *q.T, zz + .2)[:, None]; X, Y, z, W, H, K, c = (np.concatenate(v_) for v_ in zip((X, Y, z, W, H, K, c), (*q.T, zz, w, h_, t, cc * (v + (1 - v) * G.O_))))
    return J.place(X, Y)[1].clip(u0, u1 - .01), X, Y, z, W, H, K, c
