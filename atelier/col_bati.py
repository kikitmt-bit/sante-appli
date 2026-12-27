"""Le petit col repeint, ce qui est bâti : les murets de pierre sèche, les barrières de bois au bord du vide, le pont, les bornes, les pancartes et les traits blancs. Les outils sont ceux de japon_bati.py.
Les bornes, les pancartes et les traits sont exactement ceux du petit col (ouvrages.py, niveau.py) ; seul leur dessin change."""
import numpy as np
import japon_bati as B, col_lieux as K, col_motifs as M, col_pays as J, col_semis as S
from col_pays import liss, v3

CHAUD, OMBRE, BLANC, HERBE_ = v3(1.06, 1.0, .90), v3(.45, .54, .74), v3(.70, .76, .90), v3(.13, .14, .05)
def eclairer(P, N, C, voile, ombre=OMBRE):
    """la couleur de chaque sommet (1 = le plein soleil du dessin) : un soleil chaud, une ombre bleue, un peu de la lumière du pré sur ce qui est debout"""
    k = N @ J.SOLEIL; l = (liss(-.04, .50, k) * voile)[..., None]; g = (.84 + .24 * np.clip(k, 0, 1))[..., None]; ciel = (.80 + .20 * (.5 + .5 * N[..., 2]))[..., None]; pre = (.5 - .5 * N[..., 2])[..., None] * HERBE_; return C * ((ombre * ciel + pre) * (1 - l) + CHAUD * g * l)
def eclairer_blanc(P, N, C, voile): """ce qui est peint en blanc reste clair à l'ombre"""; return eclairer(P, N, C, voile, BLANC)
B.eclairer = eclairer
def soleils(C, P, N, voile):
    """pour les autres heures (code/monde/col.js), dans un seul octet : ce que chaque sommet reçoit de soleil l'après-midi (0 à 7), au couchant (0 à 3) ; et s'il regarde le ciel, là où tient la neige (0 à 7)"""
    x, y, z = P.reshape(-1, 3).T
    with J.couchant(): e = S.voile(C, x, y, z + .4).reshape(voile.shape)
    return np.round(7 * liss(-.04, .50, N @ J.SOLEIL) * voile) + 8 * np.round(3 * liss(-.04, .45, N @ J.SOIR) * e) + 32 * np.round(7 * np.clip(N[..., 2], 0, 1))
B.QUATRE = soleils
def soleils_au_sol(ombre):
    """la même chose pour ce qui est peint sur la route : l'ombre est exactement celle du sol, à chaque heure. ombre(x, y) : de 0 à 1"""
    def f(C, P, N, voile):
        x, y, _ = P.reshape(-1, 3).T
        with J.couchant(): e = ombre(x, y)
        return (np.round(7 * (1 - ombre(x, y))) + 8 * np.round(3 * (1 - e)) + 32 * 7).reshape(voile.shape)
    return f


def _bosse(u, y, g=0): return J.bruit(u * 1., y * 1. + 50, .42, 401 + g, 3) * .085 + J.bruit(u, y + 20, 1.9, 404 + g, 2) * .10
def murs(b, pres):
    """le muret : son parement, un peu couché vers le talus et jamais plat ; dessus, de grosses pierres posées une à une. pres : les mètres où l'on en verra le détail"""
    for u0, u1, c, o, hm, _ in K.MURS:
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
    """la barrière de bois : un rondin, des poteaux tous les 2,5 m, sur toute la longueur du vide ; ses bouts entrent dans le sol. Celle de la route des crêtes, vue de loin"""
    R_ = J.RUBANS["R"]
    for u0, u1, c, o, R in [(*l, J) for l in K.LISSES] + [(105., min(446., R_.N - 3.), -1, 3.15, R_)]:
        u = B.ruban(u0, u1, 2.5) if R is J else np.arange(u0, u1, 2.5); z = R.alt(u) - .02; bout = np.minimum(1, np.minimum(u - u0, u1 - u) / 7.); p = .80 * (1 - bout) ** 1.6; g = np.random.default_rng(8); vu = lambda q, m=0: R is J and pres[0] - m < q < pres[1]
        for k in range(0, len(u) - 1, 2):   # un rondin de 5 m, son ton à lui ; ils se touchent au droit d'un poteau
            q = slice(k, min(k + 3, len(u))); b.tube(np.concatenate([R.pos(u[q], c * np.full(len(u[q]), o)), (z[q] + .565 - p[q])[:, None]], 1), .098, 9 if vu(u[k], 10) else 5, "bois", BOIS * g.normal(1, .06), False)
        for q, e in zip(u[1:-1], p[1:-1]):
            x, y = R.pos(q, c * (o + .155)); t = R.TA[int(q)]
            if e < .45: b.rep(x, y, float(R.alt(q)) - e, np.arctan2(t[1], t[0])); b.tourne([(.080, -1.1), (.080, .67), (.062, .725), (.0, .735)] if vu(q, 10) else [(.075, -.6), (.075, .72)], 7 if vu(q, 10) else 4, bande="bois", t=BOIS * v3(.88, .86, .86) * g.normal(1, .06), lisse=True, w0=.3)
        b.rep()


# ---- le pont de pierre : une arche, au-dessus du ruisseau et de son chemin
LARGE_PONT = 3.3
def pont(b, dessous, detail=True):
    """b : ce qui dépasse de la route (parapets, bornes de pierre) ; dessous : l'arche et ses murs"""
    a, z, i = J.PONT_; W, ep = LARGE_PONT, .34; r, au, fl = 5.3, 1.05, 3.3; bouts = (a - 3., z + 3.); U = np.unique(np.round(np.r_[np.arange(*bouts, 2.), bouts, i + r * np.cos(np.linspace(0, np.pi, 25))], 3)); route = J.alt(U); clef = float(J.alt(i)) - au - fl; h_ = np.random.default_rng(5)
    voute = lambda u: clef + fl * np.sqrt(np.clip(1 - ((u - i) / r) ** 2, 0, 1)); dans = lambda u: np.abs(u - i) < r - 1e-6; P = lambda u, o, y: np.concatenate([J.pos(u, np.full(len(u), o)), np.broadcast_to(y, len(u))[:, None]], 1)
    for c in (1, -1):
        q = J.pos(U, np.full(len(U), c * W)); fond = J.RE.hauteur(q[:, 0], -q[:, 1]) - .8
        for k in range(len(U) - 1):   # le parement : des assises d'un mètre vingt, jusqu'au sol ou jusqu'à l'arche
            u = U[k:k + 2]; arc = dans(u.mean()); bas = np.maximum(voute(u), fond[k:k + 2]) if arc else fond[k:k + 2]; haut_ = route[k:k + 2] - .10
            for n in range(6):
                y1 = haut_ - 1.2 * n; y0 = np.maximum(bas, y1 - 1.2)
                if (y1 <= bas + .01).all(): break
                y1 = np.maximum(y1, y0); dessous.grille(np.stack([P(u, c * W, y0), P(u, c * W, y1)]), ("pierre", "pierre2")[n % 2], (-c * u) + 2.7 * n + 300, np.stack([1.25 - (haut_ - 1.2 * n - y0), 1.25 - (haut_ - 1.2 * n - y1)]), v3(1.02, 1., .97) * (1 - .10 * n), False, dedans=c < 0)
        t = np.linspace(np.pi, 0, 20)   # l'anneau de pierres taillées
        for n in range(19):
            w = t[n:n + 2]; e = c * (W + .05); L = [(i + r_ * np.cos(w), clef + (fl + q_) * np.sin(w)) for r_, q_ in ((r, 0), (r + .52, .52))]; to = TONS[h_.integers(0, len(TONS))] * 1.06; dessous.grille(np.stack([P(x, e, y) for x, y in L]), "roche", np.array([n * .7, n * .7 + .62]), np.array([.05, .52]), to, False, dedans=c < 0)
        y = route; dessous.grille(np.stack([P(U, c * (W + .1), y - .20), P(U, c * (W + .1), y + .02)]), "roche", -c * U + 60, np.array([.1, .32]), v3(1.08, 1.05, .98), True, dedans=c < 0); dessous.grille(np.stack([P(U, c * (W + .1), y + .02), P(U, c * W, y + .02)]), "roche", -c * U + 60, np.array([.3, .42]), v3(1.08, 1.05, .98), True, dedans=c < 0)   # le bandeau
        for e, d, y0 in ((c * W, c < 0, .02), (c * (W - ep), c > 0, -.14)): b.grille(np.stack([P(U, e, y + y0), P(U, e, y + .34), P(U, e, y + .66)]), "pierre2" if d == (c < 0) else "pierre", (-c if d == (c < 0) else c) * U + 200, np.array([.12, .48, .80]), v3(1.04, 1.02, 1.) * np.array([.80, 1., .96])[:, None, None], True, dedans=d)   # le parapet : dehors, puis du côté de la route
        x = bouts[0] + .55   # sa tablette : de grosses pierres plates
        while x < bouts[1] - .55 and detail: l = h_.uniform(.55, .95); m = x + l / 2; q = J.pos(m, c * (W - ep / 2)); t_ = J.TA[int(m)]; b.rep(q[0], q[1], float(J.alt(m)) + .64, np.arctan2(t_[1], t_[0])); pierre(b, l * .5 + .008, .235, .15, h_, 4); x += l + .015
        b.rep()
        if not detail: b.grille(np.stack([P(U, c * (W + .05), y + .64), P(U, c * (W + .05), y + .79), P(U, c * (W - ep - .05), y + .79), P(U, c * (W - ep - .05), y + .64)]), "roche", -c * U + 80, np.array([.05, .2, .55, .7]), v3(1.02, 1., .96), True, dedans=c < 0)
        for u in bouts: q = J.pos(u, c * (W - ep / 2)); t_ = J.TA[int(u)]; b.rep(q[0], q[1], float(J.alt(u)) - .7, np.arctan2(t_[1], t_[0])); [b.boite(-.33, .33, -.33, .33, y0, y1, "pierre", v3(1.06, 1.03, .98), "gdae", u0=h_.uniform(0, 6)) for y0, y1 in ((0, .60), (.60, 1.68))]; b.boite(-.40, .40, -.40, .40, 1.68, 1.84, "roche", v3(1.1, 1.07, 1.), "gdaeh", u0=h_.uniform(0, 3)); b.rep()   # les quatre bornes de pierre, à ses bouts
    w = np.linspace(np.pi, 0, 21); x = i + r * np.cos(w); dessous.grille(np.stack([P(x, -W, voute(x)), P(x, 0, voute(x)), P(x, W, voute(x))]), "roche", np.arange(21) * .8, np.array([0, 3.3, 6.6]), v3(.62, .62, .66), True, dedans=True)   # le dessous de l'arche
    for x in (i - r, i + r): u = np.array([x, x]); s_ = 1 if x < i else -1; Q = np.stack([np.concatenate([J.pos(u, np.array([-W, W]) * s_), np.full((2, 1), float(clef) + y)], 1) for y in (-3.2, -1.6, .05)]); dessous.grille(Q, "pierre", np.array([0, 2 * W]), np.array([.05, .6, 1.2]), v3(.70, .70, .74), False)


# ---- les bornes, les traits blancs, les pancartes : à la place exacte d'aujourd'hui
def _signes():
    """-> les bornes (x, y, h, 1 : entrée ou 0 : virage) ; les traits blancs, en bandes de points (x, y, h) deux par deux"""
    import niveau, ouvrages, relief, trace
    R = relief.Relief(); R.chemin = trace.chemin(); R.arbre = J.cKDTree(np.c_[R.chemin[0], R.chemin[1]]); _, bo = ouvrages.securite(R); X = np.array([b[:2] for b in bo]); h = R.hauteur(*X.T); bornes = np.c_[X[:, 0], -X[:, 1], h, [b[4] != "virage" for b in bo]]
    L = [q for q, c in niveau.marques(R) if c is niveau.BLANC] + [q for q, _, p in niveau.pointilles(R) if p]; F, O = [], []
    for n, q in enumerate(L):
        if len(q) == 4: t = np.linspace(0, 1, 4)[:, None]; a, b = q[0] * (1 - t) + q[1] * t, q[3] * (1 - t) + q[2] * t
        else: a, b = q[:len(q) // 2], q[len(q) // 2:][::-1]
        Q = np.stack([a, b], 1).reshape(-1, 2); x, y = Q[:, 0], -Q[:, 1]; d, u, _ = J.place(x, y); pont_ = (u > J.PONT_[0] - 3.1) & (u < J.PONT_[1] + 3.1) & (d < 3); F.append(np.c_[x, y, np.where(pont_, J.alt(u) + .02, R.hauteur(x, -y))]); O.append(np.full(len(Q), n))
    return dict(bornes=bornes, traits=np.concatenate(F), quel=np.concatenate(O))
def signes(): return J.garder("signes", _signes, "trace.py", "relief.py", "ouvrages.py", "niveau.py", repr(J.PONT_), 1)
BLANCHE, ARGENT, ROUGE = B.teinte(238, 236, 226), B.teinte(150, 168, 190), B.teinte(196, 62, 48)
def bornes(b, pres=lambda x, y: True):
    """la borne des routes françaises : un cylindre blanc, une bande, un chapeau presque plat"""
    for x, y, h, entree in signes()["bornes"]:
        k = 10 if pres(x, y) else 5; b.rep(x, y, h)
        for profil, t in (([(.1, -.35), (.1, .70)], BLANCHE), ([(.1, .70), (.1, .88)], ROUGE if entree else ARGENT), ([(.1, .88), (.1, 1.08), (.088, 1.105), (0, 1.148)], BLANCHE)): b.tourne(profil, k, t=t, lisse=True)
    b.rep()
def traits(b, dans, ombre):
    """la ligne pointillée de la vallée, les traits des carrefours : des bandes blanches un centimètre au-dessus du goudron, un peu passées. ombre(x, y) : celle du sol, de 0 à 1"""
    S = signes(); q = S["quel"]; Q = S["traits"]; b.propre = True; tour = lambda a, c: a[0] * c[1] - a[1] * c[0]
    for n in range(q.max() + 1):
        P = Q[q == n].reshape(-1, 2, 3) + [0, 0, .012]
        if dans(*P.mean((0, 1))[:2]): o = ombre(P[..., 0].ravel(), P[..., 1].ravel()).reshape(-1, 2, 1); t = B.teinte(222, 219, 208) * (v3(1.02, 1., .94) * (1 - o) + v3(.52, .55, .70) * o); b.grille(P.transpose(1, 0, 2), "blanc", np.zeros(len(P)), np.full(2, .5), t.transpose(1, 0, 2), False, ombre=False, dedans=tour(P[1, 0] - P[0, 0], P[0, 1] - P[0, 0]) < 0)
def pancartes(b):
    """au col, à l'extérieur du virage, le nom et l'altitude ; aux deux carrefours de la vallée, une flèche -> les images à poser (quatre coins, l'image)"""
    import ouvrages
    col, droite, _ = ouvrages.dessins(); m = J.RUBANS["R"].u; L = []
    for c, vers, large, haut_, im, pied in ((J.pos(m + 12, 5.4), J.pos(m - 20, 0.), 2.9, 1.1, col, 1.15), (np.array([-6.5, -37.]), np.array([12., -45.5]), 2.1, .525, droite, 1.35), (np.array([446.5, -42.]), np.array([437., -20.]), 2.1, .525, droite, 1.35)):
        d = vers - c; d = d / np.hypot(*d); g = np.array([-d[1], d[0]]) * large / 2; z = float(J.RE.hauteur(np.array([c[0]]), np.array([-c[1]]))[0]); p = lambda k, y, e=0.: np.array([*(c + g * k + d * e), z + y])   # k : -1 à gauche, 1 à droite, pour qui le lit
        L.append(([p(-1, pied), p(1, pied), p(1, pied + haut_), p(-1, pied + haut_)], im))
        for k in (-.62, .62): b.tube([p(k, -.5, -.07), p(k, pied + haut_ * .92, -.07)], .055, 7, "bois", BOIS * v3(.92, .90, .90))
        b.quad(p(1, pied, -.012), p(-1, pied, -.012), p(-1, pied + haut_, -.012), p(1, pied + haut_, -.012), "bois", (0, large), (.02, .48), BOIS * .82)   # le dos : des planches
    return L
