"""Le parcours japonais, les rizières de la plaine (entre le pont rouge et le village) : des bassins au bord de la route, l'un un peu plus haut que l'autre, des diguettes d'herbe, de l'eau où se reflètent
la montagne et les nuages, des rangs de jeunes pousses. Tout est réglé sur la route : i, le bassin dans sa longueur ; k, sa rangée, depuis la route ; c, son côté."""
import numpy as np
import japon_pays as J
from japon_pays import liss
U0, PAS, NB = 1964., 27., 8; U1 = U0 + PAS * NB; E = U0 + PAS * np.arange(NB + 1)
RANGS = {1: np.array([5.75, 20., 36.]), -1: np.array([5.75, 20., 36., 54.])}; BAISSE = {1: (.42, .80), -1: (.42, .24, .02)}
v3 = lambda *a: np.array(a, float)

def niveau(i, k, c): return float(J.alt(U0 + PAS * (i + .5))) - BAISSE[c][k] - (.10 if i % 2 else 0)
def en_eau(i, k, c): return (i * 2 + k + (c > 0)) % 5 not in (1, 4)   # les autres sont déjà vertes et hautes
NIV = {c: np.array([[niveau(i, k, c) for k in range(len(BAISSE[c]))] for i in range(NB)]) for c in (1, -1)}
def dedans(u, o, bord=0.):
    u, o = np.asarray(u, float), np.asarray(o, float); a = np.abs(o); return (u > U0 + bord) & (u < U1 - bord) & (a > 5.3 + bord) & (a < np.where(o > 0, RANGS[1][-1], RANGS[-1][-1]) - bord)
def creuser(u, o, z):
    """le terrain passe sous les bassins : leur propre dessin (nappe) le remplace"""
    u, o, z = np.broadcast_arrays(u, o, z); d = dedans(u, o, .1); i = np.clip(((u - U0) / PAS).astype(int), 0, NB - 1); return np.where(d, np.minimum(z, J.alt(np.clip(U0 + PAS * (i + .5), 0, J.N - 1.01)) - 1.7), z)

def _sol(u, o): u, o = np.broadcast_arrays(u, o); q = J.pos(u.ravel(), o.ravel()); return np.where(np.abs(o.ravel()) < 11.9, J.bande(u.ravel(), np.clip(o.ravel(), -12, 12)), J.sol(*q.T)).reshape(u.shape)
def nappe():
    """les diguettes et les fonds -> sommets (x, y, z), triangles ; les bassins pleins d'eau -> sommets, triangles"""
    V, T, W, S, n0, m0 = [], [], [], [], 0, 0; bosse = lambda e: [e - .85, e - .34, e + .34, e + .85]; LU = np.unique(np.r_[U0 - 5, U0 - 2, *[bosse(e) for e in E], *[(E[:-1] + PAS * f) for f in (.33, .67)], U1 + 2, U1 + 5])
    for c in (1, -1):
        F = RANGS[c]; LO = np.r_[4.95, 5.15, F[0] - .34, F[0] + .34, F[0] + .85, *[bosse(f) for f in F[1:]], F[-1] + 3, F[-1] + 7]; u, o = np.meshgrid(LU, LO, indexing="ij"); z = _sol(u, c * o); fond = np.zeros(u.shape, bool); H = np.full(u.shape, -99.)
        for i in range(NB):
            for k in range(len(F) - 1):
                n = NIV[c][i, k]; autour = (u > E[i] - .5) & (u < E[i + 1] + .5) & (o > F[k] - .5) & (o < F[k + 1] + .5); coeur = (u > E[i] + .8) & (u < E[i + 1] - .8) & (o > F[k] + .8) & (o < F[k + 1] - .8); H[autour] = np.maximum(H[autour], n + .20); z[coeur] = n - .16; fond |= coeur
        h = (H > -90) & ~fond; z[h] = np.where((np.abs(o[h] - F[0]) < .5) | (np.abs(o[h] - F[-1]) < .5) | (np.abs(u[h] - U0) < .5) | (np.abs(u[h] - U1) < .5), np.maximum(H[h], np.minimum(z[h] - .02, H[h] + .5)), H[h]); z[:, 0] -= .35; z[:, 1] += .02; b = (u < U0 - 4) | (u > U1 + 4) | (o > F[-1] + 5); z[b] -= .25
        q = J.pos(u.ravel(), c * o.ravel()); V.append(np.c_[q, z.ravel()]); m, n = u.shape; i = (np.arange(m - 1)[:, None] * n + np.arange(n - 1)).ravel() + n0; t = np.concatenate([np.c_[i, i + 1, i + n + 1], np.c_[i, i + n + 1, i + n]]); T.append(t if c > 0 else t[:, ::-1]); n0 += m * n
        for i in range(NB):
            for k in range(len(F) - 1):
                if not en_eau(i, k, c): continue
                a = np.r_[E[i] + .2, E[i] + PAS * .33, E[i] + PAS * .67, E[i + 1] - .2]; p = [J.pos(a, np.full(4, c * v)) for v in (F[k] + .2, F[k + 1] - .2)]; W.append(np.c_[np.concatenate(p), np.full(8, NIV[c][i, k])]); j = np.arange(3) + m0; t = np.concatenate([np.c_[j, j + 4, j + 5], np.c_[j, j + 5, j + 1]]); S.append(t if c > 0 else t[:, ::-1]); m0 += 8
    return np.concatenate(V), np.concatenate(T), np.concatenate(W), np.concatenate(S)

def ou(u, o):
    """pour chaque point : le bassin (i, k), son côté, l'écart à la diguette la plus proche"""
    c = np.where(o > 0, 1, -1); a = np.abs(o); i = np.clip(((u - U0) / PAS).astype(int), 0, NB - 1); k = np.where(c > 0, np.clip(np.searchsorted(RANGS[1], a) - 1, 0, 1), np.clip(np.searchsorted(RANGS[-1], a) - 1, 0, 2)); e = np.abs((u - U0) / PAS - np.round((u - U0) / PAS)) * PAS
    f = np.minimum(np.abs(a[:, None] - RANGS[1]).min(1), 1e9) * (c > 0) + np.abs(a[:, None] - RANGS[-1]).min(1) * (c < 0); return i, k, c, np.minimum(e, f)
_EAU = {c: np.array([[en_eau(i, k, c) for k in range(3)] for i in range(NB)]) for c in (1, -1)}
def peinture(u, o, C, vert, n2, n3):
    k = dedans(u, o)
    if not k.any(): return C, vert
    C, vert = C.copy(), vert.copy(); i, r, c, e = ou(u[k], o[k]); eau = np.where(c > 0, _EAU[1][i, r], _EAU[-1][i, r]); a = np.abs(o[k]); rang = .5 + .5 * np.cos((a - 5.75) * 2 * np.pi / .9); g = v3(98, 158, 54) * (1 - rang[:, None]) + v3(158, 208, 84) * rang[:, None]; g *= (1 + .10 * n2[k] + .10 * n3[k])[:, None]; m = v3(112, 116, 84) * (1 + .3 * n3[k])[:, None]; B = np.where(eau[:, None], m, g)
    d = v3(136, 178, 62) * (1 + .25 * n2[k] + .2 * n3[k])[:, None]; t = liss(.35, .15, e)[:, None] * .45; d = d * (1 - t) + v3(176, 162, 112) * t; f = liss(.95, .70, e)[:, None]; C[k] = d * f + B * (1 - f); vert[k] = np.maximum(.55 * f[:, 0], .3); return C, vert

def pousses(u0, u1, g):
    """les rangs de jeunes pousses et l'herbe des diguettes, près de la route -> u, o, z, largeur, hauteur, sorte, couleur au soleil"""
    L = []
    for c in (1, -1):
        for i in range(NB):
            for k in range(len(BAISSE[c])):
                a, b, f0, f1 = E[i] + 1.1, E[i + 1] - 1.1, RANGS[c][k] + 1.2, RANGS[c][k + 1] - 1.1
                if b < u0 - 30 or a > u1 + 60 or k > 1: continue
                eau = en_eau(i, k, c); du = (.62 if eau else .55) * (1 if k == 0 else 1.7); u, o = (q.ravel() for q in np.meshgrid(np.arange(a, b, du), np.arange(f0, f1, .9 if k == 0 else 1.8))); n = len(u); u, o = u + g.normal(0, .06, n), o + g.normal(0, .035, n); s = np.sqrt(1 if k == 0 else 1.8); L.append((u, c * o, np.full(n, NIV[c][i, k] - .03), g.uniform(.20, .30, n) * s if eau else g.uniform(.55, .75, n) * s, g.uniform(.24, .36, n) if eau else g.uniform(.50, .66, n), np.full(n, 1 if eau else 6), (v3(150, 206, 74) if eau else v3(132, 190, 66)) * g.normal(1, .06, n)[:, None]))
    n = 5200; u = g.uniform(max(U0, u0 - 30), min(U1, u1 + 60), n) if min(U1, u1 + 60) > max(U0, u0 - 30) else np.empty(0); n = len(u); o = np.where(g.random(n) < .5, 1, -1) * g.uniform(5.4, 37, n)
    if n: i, k, c, e = ou(u, o); m = (e < .62) & dedans(u, o); z = np.maximum(np.where(c > 0, NIV[1][i, np.minimum(k, 1)], NIV[-1][i, k]), -99) + .16; L.append((u[m], o[m], z[m], g.uniform(.35, .6, n)[m], g.uniform(.18, .38, n)[m], g.choice([1, 1, 7, 3], n)[m], v3(138, 182, 64) * g.normal(1, .08, (n, 1))[m]))
    return [np.concatenate(q) for q in zip(*L)] if L else None
