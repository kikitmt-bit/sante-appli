"""Où peuvent vivre les bêtes du petit col repeint : ce que vie_lieux.py lit ailleurs dans le décor tout fait, l'atelier le sait ici de première main (le sol, le ruisseau, les ombres, les troncs, les murets, les barrières).
Seuls les feuillages se lisent dans les morceaux fabriqués : ce qui est au ras de l'herbe barre le passage, ce qui est haut fait une lisière.   python atelier/vie_lieux.py petit-col"""
import json
import numpy as np
import col, col_clos, col_lieux as K, col_pays as J, col_semis as S
from japon_vert import nom_de

X0, Z0, COTE = -76, -386, 577   # la fenêtre du relief (col.ranger)


def _cellule(x, z): i, j = np.floor(x - X0).astype(int), np.floor(z - Z0).astype(int); return i, j, (i >= 0) & (j >= 0) & (i < COTE) & (j < COTE)


def perchoirs():
    """les murets, le rondin et les poteaux des barrières : x, y, z du jeu, largeur (m)"""
    L = []
    def poser(xy, h, large): L.append(np.c_[xy[:, 0], h, -xy[:, 1], np.full(len(xy), large)])
    for u0, u1, c, o, *_ in K.MURS: u = np.arange(u0 + 3, u1 - 3, 1.7); H = J.mur(u, c)[1]; k = H > .45; poser(J.pos(u[k], c * np.full(k.sum(), o + .27)), J.alt(u[k]) + H[k] + .10, .36)
    for u0, u1, c, o in K.LISSES:
        u = np.arange(u0, u1, 2.5); p = .80 * (1 - np.minimum(1, np.minimum(u - u0, u1 - u) / 7.)) ** 1.6; k = p < .1; u, p = u[k], p[k]; poser(J.pos(u, c * np.full(len(u), o + .155)), J.alt(u) - p + .732, .14); v = u[:-1] + 1.25; poser(J.pos(v, c * np.full(len(v), o)), J.alt(v) - .02 + .565 + .092, .13)
    for p in col_clos.plan(): L.append(np.array([(x, z + h - .01, -y, .10) for x, y, z, h, _ in p["poteaux"]]))
    return np.concatenate(L)


def troncs():
    """les arbres dont on voit le pied, à moins de 40 m de la route : x, y, z du jeu, rayon à un mètre du sol. Le même calcul que col_vert.arbres : la place de l'arbre décide de sa courbe"""
    T, _ = col.semis(); q = np.flatnonzero((T["d"] < 40) & (T["d"] > 2.2) & np.isin(T["sorte"], (0, 2))); L = []; noms = nom_de(T["x"], T["y"])
    for i in q:
        k, H, x, y = T["sorte"][i], T["h"][i], T["x"][i], T["y"][i]; w = np.random.default_rng(int(noms[i] % np.uint64(1 << 31))).uniform(0, 6.283); f = 1.2 / (H + .25); p = H * (.030 if k == 0 else .018)
        L.append((x + p * (np.sin(f * 5 + w) - np.sin(w)), 0., -(y + p * (np.cos(f * 4 + w) - np.cos(w))), np.interp(f / (1.22 if k == 2 else 1.), [0, .10, .28, .5, .74], [1.65, 1.08, .92, .62, .10]) * H * {0: .021, 2: .0125}[k]))
    return np.array(L)


def lire():
    from vie_lieux import ouvrir_paquet
    R = dict(zip("x z y h pente courb ligne ombre gauche droite".split(), np.frombuffer((col.SORTIE / "route.bin").read_bytes(), "<f4").reshape(10, -1).astype(float))); forme = (COTE, COTE)
    X, Z = np.meshgrid(X0 + np.arange(COTE) + .5, Z0 + np.arange(COTE) + .5); x, y = X.ravel(), -Z.ravel(); d, u, o = J.place(x, y); h = J.sol(x, y); q = d < 11.9; h[q] = J.haut(x[q], y[q], u[q], o[q]); sol = h.reshape(forme)
    dur, chemin, eau = J.champs_(x, y); feuilles = S.sous_bois(x, y, d, u, o, J.bruit(x, y, 7, 22, 3)); G = np.where((dur > .6) & (chemin > .9) & (eau > .4) & (feuilles < .45), 1., 2.).reshape(forme)
    F = col.fond(); ombre = F.ombre(x, y, d, u, o).reshape(forme)
    with J.couchant(): soir = F.ombre(x, y, d, u, o).reshape(forme)
    obs, bois = np.zeros((2, *forme), bool)
    for k in range(len(col.ROULES)):
        for m in ouvrir_paquet(col.SORTIE / f"monde{f'-{k}' if k else ''}.gz")["mailles"]:
            A = {n: v[0].reshape(-1, v[1]) for n, v in m["a"].items()}
            if m["matiere"] == "jbati":   # ce qui est solide : ses coins, et le milieu de ses arêtes
                T = A["position"][m["i"].reshape(-1, 3).astype(int)].astype(float); V = np.concatenate([T.reshape(-1, 3), ((T + T[:, [1, 2, 0]]) / 2).reshape(-1, 3)]); i, j, ok = _cellule(V[:, 0], V[:, 2]); i, j, V = i[ok], j[ok], V[ok]; v = V[:, 1] - sol[j, i]; b = (v > .12) & (v < 3); obs[j[b], i[b]] = True
            elif m["matiere"] == "jfeuilles":
                P, c = A["position"].astype(float), A["aCoin"].astype(float) * 12 / 32767; i, j, ok = _cellule(P[:, 0], P[:, 2]); i, j, P, c = i[ok], j[ok], P[ok], c[ok]; v = P[:, 1] + c[:, 1] - sol[j, i]; bois[j[v > 3.2], i[v > 3.2]] = True; b = v < 1.3
                for i_, j_, r in np.unique(np.c_[i[b], j[b], np.ceil(np.abs(c[b, 0]) * .8)].astype(int), axis=0): obs[max(0, j_ - r):j_ + r + 1, max(0, i_ - r):i_ + r + 1] = True
    for u0, u1, c, o_ in K.LISSES: P = J.pos(np.arange(u0, u1, .4), c * o_); i, j, ok = _cellule(P[:, 0], -P[:, 1]); obs[j[ok], i[ok]] = True
    eau_ = np.where(eau < 0, -eau, -1.).reshape(forme)
    def ranger(P, rayon): i, j, ok = _cellule(P[:, 0], P[:, 2]); i, j, P = i[ok], j[ok], P[ok]; e = d.reshape(forme)[j, i]; k = (e < rayon) & (e > 1.5); return np.c_[P, ombre[j, i], e][k], sol[j, i][k]
    C, _ = ranger(perchoirs(), 45); T, pied = ranger(troncs(), 40); T[:, 1] = pied
    mor = json.loads((col.SORTIE / "morceaux.json").read_text()); return dict(R=R, x0=X0, z0=Z0, sol=sol, G=G, eau=eau_, He=sol, ombre=ombre, soir=soir, obs=obs, bois=bois, maisons=np.zeros((0, 2)), perchoirs=C, troncs=T, mor=mor, n=J.N)
