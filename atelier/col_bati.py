"""Le petit col repeint, ce qui est bâti : le muret de pierre sèche qui tient le talus, sous le mont, et la glissière de bois au bord du vide. Les outils sont ceux de japon_bati.py."""
import numpy as np
import japon_bati as B, col_motifs as M, col_pays as J
from col_pays import liss, v3

CHAUD, OMBRE = v3(1.06, 1.0, .90), v3(.43, .53, .76)
def eclairer(P, N, C, voile):
    """la couleur de chaque sommet (1 = le plein soleil du dessin) : un soleil chaud, une ombre bleue"""
    k = N @ J.SOLEIL; l = (liss(-.04, .50, k) * voile)[..., None]; g = (.84 + .24 * np.clip(k, 0, 1))[..., None]; ciel = (.80 + .20 * (.5 + .5 * N[..., 2]))[..., None]; return C * (OMBRE * ciel * (1 - l) + CHAUD * g * l)
B.eclairer = eclairer


def _bosse(u, y, g=0): return J.bruit(u * 1., y * 1. + 50, .42, 401 + g, 3) * .085 + J.bruit(u, y + 20, 1.9, 404 + g, 2) * .10
def murs(b, pres):
    """le muret : son parement, un peu couché vers le talus et jamais plat ; dessus, de grosses pierres posées une à une. pres : les mètres où l'on en verra le détail"""
    for u0, u1, c, o, hm, _ in J.MURS:
        u = B.ruban(u0, u1, .5); u = u[((u >= pres[0]) & (u <= pres[1])) | (np.arange(len(u)) % 4 == 0) | (u >= u1)]; H = J.mur(u, c)[1]; z = J.alt(u); R = np.linspace(0, 1, 7); s = -c * np.concatenate([[0], np.cumsum(np.diff(u))]) + 4000   # le dessin se lit de gauche à droite, vu de la route
        P = np.stack([np.concatenate([J.pos(u, c * (o + .02 + .15 * r - _bosse(u, r * H) * (1 - .75 * r ** 3))), (z - .14 + (H + .14) * r)[:, None]], 1) for r in R]); Y = np.stack([H * r for r in R])
        for k, nom in enumerate(("pierre", "pierre2")):   # deux dessins, à tour de rôle, tous les huit mètres : jamais deux fois le même à la suite
            for a in range(int(u0 // 16) - 1, int(u1 // 16) + 2):
                q = np.flatnonzero((u >= a * 16 + 8 * k - 1e-6) & (u <= a * 16 + 8 * k + 8 + 1e-6)); q = np.unique(np.r_[q, np.minimum(q[-1] + 1, len(u) - 1)]) if len(q) else q
                if len(q) > 1: b.grille(P[:, q], nom, (u if c < 0 else -u)[q], Y[:, q], v3(1.04, 1.02, 1.0) * np.array([.66, .90, 1., 1.02, 1.02, .90, .60])[:, None, None], True, dedans=c < 0)
        g = np.random.default_rng(3); x = u0 + .3   # les pierres du dessus
        while x < u1 - .3:
            if not pres[0] < x < pres[1]: x += .5; continue
            l = g.uniform(.30, .66); m = x + l / 2; hh = float(np.interp(m, u, H)); e = g.uniform(.12, .20) * (.55 + .45 * min(1, hh / .5)); q = J.pos(m, c * (o + .255 + g.normal(0, .02))); t = J.TA[int(m)]; b.rep(q[0], q[1], float(J.alt(m)) + hh - .05, np.arctan2(t[1], t[0]) + g.normal(0, .07)); pierre(b, l * .5 + .01, g.uniform(.22, .27), e, g, 4); x += l + g.uniform(.0, .05)
        b.rep(); L = [q for q in (u[u <= pres[0] + .3], u[u >= pres[1] - .3]) if len(q) > 1]   # plus loin : le même dessus, d'un seul tenant
        for q in L:
            hh = np.interp(q, u, H); z_ = J.alt(q); y = .13 + .05 * J.bruit(q, q * 0, .6, 407, 2); b.grille(np.stack([np.concatenate([J.pos(q, c * (o + a)), (z_ + hh + k)[:, None]], 1) for a, k in ((.05, 0 * y - .03), (.07, y), (.50, y + .02))]), "roche", (q if c < 0 else -q) + 4000, np.array([.02, .20, .60]), v3(.98, .95, .92), True, dedans=c < 0)


TONS = (v3(.90, .88, .88), v3(1.02, .98, .94), v3(.80, .80, .84), v3(1.0, .90, .84), v3(1.14, 1.10, 1.0), v3(.94, .92, .90))
def pierre(b, a, p, h, g, n=7):
    """une pierre brute, posée à plat : des coins arrondis, un dessus bombé"""
    w = np.linspace(0, 2 * np.pi, n * 2 + 1)[:-1]; r = lambda e: (np.abs(np.cos(w)) ** e + np.abs(np.sin(w)) ** e) ** (-1 / e); f = r(5.) * g.uniform(.86, 1.05, len(w)); X, Y = np.cos(w) * f * a, np.sin(w) * f * p; pen = g.normal(0, .07, 2); L = [(-.06, 1.0), (h * .40, 1.04), (h * .84, .90), (h * 1.0, .52)]
    Q = np.stack([np.stack([X * k, Y * k, np.full(len(w), z) + X * k * pen[0] + Y * k * pen[1] + (g.normal(0, .010, len(w)) if 0 < z < h * .9 else 0)], 1) for z, k in L]); Q = np.concatenate([Q, Q[:, :1]], 1); u0, v0 = g.uniform(0, 2), g.uniform(0, .5); s = np.r_[0, np.cumsum(np.hypot(np.diff(Q[1, :, 0]), np.diff(Q[1, :, 1])))]; t = TONS[g.integers(0, len(TONS))] * g.normal(1.02, .05)
    b.grille(Q, "roche", u0 + s, v0 + np.array([0, .14, .27, .38]) * .8, t, True); d = Q[-1]; m = d[:-1].mean(0) + [0, 0, h * .03]; k = len(w); U = lambda q: M.uv("roche", u0 + 1 + q[..., 0], .42 + np.clip(q[..., 1], -.36, .36)); T = np.stack([np.repeat(m[None], k, 0), d[:-1], d[1:]], 1); b.tris(T, U(T - m), t, np.broadcast_to(v3(0, 0, 1), T.shape))


BOIS = v3(1.04, .98, .92)
def lisses(b, pres):
    """la glissière de bois : un rondin, des poteaux tous les 2,5 m, sur toute la longueur du vide ; ses bouts entrent dans le sol"""
    for u0, u1, c, o in J.LISSES:
        u = B.ruban(u0, u1, 2.5); z = J.alt(u) - .02; bout = np.minimum(1, np.minimum(u - u0, u1 - u) / 7.); p = .80 * (1 - bout) ** 1.6; g = np.random.default_rng(8)
        for k in range(0, len(u) - 1, 2):   # un rondin de 5 m, son ton à lui ; ils se touchent au droit d'un poteau
            q = slice(k, min(k + 3, len(u))); b.tube(np.concatenate([J.pos(u[q], c * np.full(len(u[q]), o)), (z[q] + .565 - p[q])[:, None]], 1), .098, 9 if pres[0] - 10 < u[k] < pres[1] else 5, "bois", BOIS * g.normal(1, .06), False)
        for q, e in zip(u[1:-1], p[1:-1]):
            x, y = J.pos(q, c * (o + .155)); t = J.TA[int(q)]
            if e < .45: b.rep(x, y, float(J.alt(q)) - e, np.arctan2(t[1], t[0])); b.tourne([(.080, -1.1), (.080, .67), (.062, .725), (.0, .735)] if pres[0] - 10 < q < pres[1] else [(.075, -.6), (.075, .72)], 7 if pres[0] - 10 < q < pres[1] else 4, bande="bois", t=BOIS * v3(.88, .86, .86) * g.normal(1, .06), lisse=True, w0=.3)
        b.rep()
