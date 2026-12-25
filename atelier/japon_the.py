"""Le parcours japonais, les cultures : le vallon de thé au creux du premier lacet (des haies rondes, taillées, qui suivent la route) et les potagers du village."""
from functools import lru_cache
import numpy as np
import japon_pays as J
from japon_pays import L1, SV, bruit, liss
THE = [(SV + 42., L1 + 146., -1, 8.4, 60.), (3552., 3796., 1, 11., 84.)]   # u0, u1, côté, du bord, jusqu'où : à droite de la route, dans le creux entre les deux branches ; à gauche, la grande pente sous la route du haut
PAS = 1.95
POTAGERS = [(2287., 2306.5, 7.0, 21.), (2321., 2337.5, 7.4, 20.)]   # à gauche, entre les maisons
v3 = lambda *a: np.array(a, float)

def the(d, u, o, bord=0.):
    d, u, o = np.asarray(d, float), np.asarray(u, float), np.asarray(o, float); return np.any([(o * c > 0) & (u > a + bord) & (u < b - bord) & (d > o0 - 1.1 + bord) & (d < o1 + 1) for a, b, c, o0, o1 in THE], 0) | ((d > 46) & (o > 0) & (u > L1 + 8) & (u < L1 + 72))   # le pied de la grande pente est plus près de la route du bas
def potager(u, o, bord=0.):
    u, o = np.asarray(u, float), np.asarray(o, float); return np.any([(u > a + bord) & (u < b - bord) & (o > c + bord) & (o < e - bord) for a, b, c, e in POTAGERS], 0)
def dedans(d, u, o): return the(d, u, o) | potager(u, o)

def force(d, u, o):
    """où est la terre du thé, de 0 à 1, bords adoucis"""
    return np.max([liss(a, a + 2, u) * liss(b, b - 2, u) * liss(o0 - 1.1, o0 - .5, d) * liss(o1 + 1, o1, d) * (o * c > 0) * .85 for a, b, c, o0, o1 in THE], 0)

def peinture(x, y, d, u, o, C, vert, n2, n3):
    """la terre entre les rangs, paillée au pied des théiers, brune et peignée dans les potagers"""
    f = force(d, u, o); k = f > 0
    if k.any(): f = f[:, None]; C = C * (1 - f) + v3(148, 140, 84) * (1 + .3 * n3 + .2 * n2)[:, None] * f; vert = vert * (1 - .8 * f[:, 0])
    k = potager(u, o)
    if k.any(): e = np.max([np.minimum(np.minimum(u - a, b - u), np.minimum(o - c, g - o)) for a, b, c, g in POTAGERS], 0); f = (liss(.1, .6, e + n2 * .8) * k)[:, None]; r = .5 + .5 * np.cos((o - POTAGERS[0][2]) * 2 * np.pi / 1.3); C = C * (1 - f) + v3(146, 112, 80) * ((.82 + .24 * r) * (1 + .22 * n3))[:, None] * f; vert = vert * (1 - f[:, 0])
    return C, vert

def rangs(Bati):
    """les haies de thé : une forme par rang -> [(nom, Bati, portée, u0, u1)]"""
    L = []; g = np.random.default_rng(77); prof = np.array([(-.70, -.25), (-.76, .36), (-.52, .70), (0, .80), (.52, .70), (.76, .36), (.70, -.25)]); V = np.array([0, .35, .85, 1.25, .85, .35, 0])
    for r, (a, (u0, u1, c, *_)) in enumerate([(a, z) for z in THE for a in np.arange(z[3], z[4], PAS)]):
        pas = 2.2 if a < 25 else 3.4 if c < 0 else 5.; u = np.arange(u0 + 1 + g.uniform(0, 2), u1 - 1, .5); p = J.pos(u, np.full(len(u), c * a)); d, uu, oo = J.place(*p.T); z = J.sol(*p.T); e, _ = J.eau_ici(*p.T); ok = ((d > a - .12) & (np.abs(uu - u) < 6) | (c > 0) & (d > 46) & (uu < L1 + 72) & (np.hypot(J.sol(p[:, 0] + 2, p[:, 1]) - J.sol(p[:, 0] - 2, p[:, 1]), J.sol(p[:, 0], p[:, 1] + 2) - J.sol(p[:, 0], p[:, 1] - 2)) > .6)) & (e < -2) & (J.riziere(*p.T, d, uu, oo) < .1)
        ok &= np.mod(u - r * 2.7, 31) > 1.6   # un passage pour les cueilleurs, tous les trente mètres
        i = np.flatnonzero(ok)
        if not len(i): continue
        for t in np.split(i, np.flatnonzero(np.diff(i) > 1) + 1):
            l = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p[t], axis=0), axis=1))]
            if l[-1] < 5: continue
            q = np.unique(np.r_[0, .35, 1., np.linspace(1., l[-1] - 1., max(2, int((l[-1] - 2) / pas) + 1)), l[-1] - .35, l[-1]]); x, y, h = (np.interp(q, l, v) for v in (p[t, 0], p[t, 1], z[t])); s = np.interp(q, [0, .35, 1, l[-1] - 1, l[-1] - .35, l[-1]], [.12, .72, 1, 1, .72, .12]) * (1 + g.normal(0, .025, len(q))); tx, ty = np.gradient(x), np.gradient(y); m = np.hypot(tx, ty); nx, ny = -ty / m, tx / m
            pr = prof if a < 32 else prof[[0, 1, 3, 5, 6]]; vv = V if a < 32 else V[[0, 1, 3, 5, 6]]; P = np.stack([np.stack([x + nx * w * s, y + ny * w * s, h + np.where(k > 0, k * (.25 + .75 * s), k)], 1) for w, k in pr]); b = Bati(); ton = g.normal(1, .035)
            b.grille(P, "the", q + r * 3.1, vv, v3(1, 1, 1) * ton, True, a < 32); L.append(("thé", b, 420. if c > 0 else 330., float(u[t[0]]), float(u[t[-1]])))
    return L

@lru_cache(None)
def legumes():
    """les plantes des potagers : (x, y, z, rayon, hauteur, teinte, cartes) ; et les tuteurs des haricots (u, o)"""
    L, T = [], []; g = np.random.default_rng(78)
    for u0, u1, o0, o1 in POTAGERS:
        for r, o in enumerate(np.arange(o0 + .65, o1 - .3, 1.3)):
            sorte = ("chou", "salade", "haricot", "chou", "feuille", "salade", "haricot", "feuille")[(r + int(u0)) % 8]; pas = {"chou": .62, "salade": .42, "haricot": .55, "feuille": .5}[sorte]
            for u in np.arange(u0 + .8, u1 - .6, pas):
                if g.random() < .06: continue
                x, y = J.pos(u, o); d, uu, oo = J.place(x, y); z = float(J.bande(uu, oo)[0]) if d[0] < 11.9 else float(J.sol(np.array([x]), np.array([y]))[0]); e = g.uniform(.85, 1.15); L.append((float(x), float(y), z, *{"chou": (.27 * e, .25 * e, "bleu", 6), "salade": (.18 * e, .16 * e, "clair", 4), "haricot": (.24 * e, 1.55 * e, "buisson", 8), "feuille": (.22 * e, .42 * e, "clair", 5)}[sorte]))
            if sorte == "haricot": T += [(float(u), float(o)) for u in np.arange(u0 + .8, u1 - .6, 1.1)]
    return L, T
