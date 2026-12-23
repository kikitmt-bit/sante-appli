"""Les ouvrages : les ponts de pierre, les glissières (sans trait noir), les panneaux. Tout est en volumes, la lumière déjà dans les couleurs."""
import numpy as np
from PIL import Image, ImageDraw, ImageFont
import emballage, niveau, peinture, trace
from relief import lisse

SOLEIL = np.array([-.727, .515, .454])
def eclairer(c, n):
    """une couleur (0 à 255) vue au soleil ou à l'ombre selon la normale n de la face"""
    k = np.asarray(lisse(-.15, .75, n @ SOLEIL))[..., None]; return np.clip(np.asarray(c, float) / 255 * (np.array([.62, .66, .77]) * (1 - k) + np.array([1.05, 1.01, .92]) * k), 0, 1)


class Solides:
    """des triangles et leurs couleurs, un coin à la fois"""
    def __init__(s): s.T, s.C, s.F = [], [], []
    def quads(s, a, b, c, d, couleur, ombre=None, loin=1.):
        """des faces (a, b, c, d dans l'ordre, tableaux n × 3) ; ombre : un facteur par coin (n × 4) ; loin : ce qui reste de sa clarté passé 80 m (plus fin qu'un point, il pétillerait)"""
        a, b, c, d = (np.asarray(v, float).reshape(-1, 3) for v in (a, b, c, d)); n = np.cross(b - a, d - a) + np.cross(d - c, b - c); n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9); K = eclairer(couleur, n); o = np.ones((len(a), 4)) if ombre is None else np.broadcast_to(ombre, (len(a), 4))
        for i, j, k in ((0, 1, 2), (0, 2, 3)): q = (a, b, c, d); s.T.append(np.stack([q[i], q[j], q[k]], 1)); s.C.append(np.stack([K * o[:, m:m + 1] for m in (i, j, k)], 1)); s.F.append(np.full(len(a), loin))
    def boite(s, p, u, v, h, couleur):
        """un pilier : pied p, demi-côtés u et v (à plat), hauteur h"""
        p, u, v, H = (np.asarray(w, float) for w in (p, u, v, (0, h, 0))); q = [p + u + v, p - u + v, p - u - v, p + u - v]
        for i in range(4): s.quads(q[i], q[(i + 1) % 4], q[(i + 1) % 4] + H, q[i] + H, couleur) if np.cross(u, v)[1] > 0 else s.quads(q[(i + 1) % 4], q[i], q[i] + H, q[(i + 1) % 4] + H, couleur)
        s.quads(q[0] + H, q[1] + H, q[2] + H, q[3] + H, couleur) if np.cross(q[1] - q[0], q[3] - q[0])[1] > 0 else s.quads(q[3] + H, q[2] + H, q[1] + H, q[0] + H, couleur)
    def tableaux(s): return np.concatenate(s.T), np.concatenate(s.C)
    def fondus(s): return np.concatenate(s.F)


def repere(P, u):
    """le long d'une ligne P : le point à l'abscisse u, la droite (à plat)"""
    u = np.asarray(u, float); i = np.arange(len(P)); q = np.stack([np.interp(u, i, P[:, k]) for k in range(3)], -1); a, b = (np.stack([np.interp(np.clip(u + d, 0, len(P) - 1), i, P[:, k]) for k in (0, 1)], -1) for d in (-1.5, 1.5)); t = b - a; t /= np.hypot(t[..., 0], t[..., 1])[..., None]
    return q, np.stack([-t[..., 1], t[..., 0]], -1)


PIERRE, CLAIRE, SOUS = (186, 168, 140), (214, 198, 168), (150, 140, 130)
BORD_ROUTE = (.978, .978, .967)   # le bord de la route, un rien plus sombre que son milieu (peinture.py) : sur le pont aussi
def pont(S, R, p, peint):
    """un pont en maçonnerie : une seule arche, au-dessus du ruisseau et de son chemin ; les murs descendent jusque dans la berge"""
    P, a, b, i = p["P"], p["a"], p["b"], p["i"]; W, rebord = p["demi"] + .5, .34; arches = [(i, 5.3, 1.05, 3.3)]   # le milieu, la demi-portée, l'épaisseur au-dessus, la flèche
    bouts = [a - 3., b + 3.]; U = np.unique(np.round(np.r_[np.arange(*bouts, 2.), bouts, *[c + r * np.cos(np.linspace(0, np.pi, 21)) for c, r, _, _ in arches]], 3)); at = lambda u, d, y: (lambda q, n: np.stack([q[..., 0] + n[..., 0] * d, np.broadcast_to(y, np.shape(u)), q[..., 1] + n[..., 1] * d], -1))(*repere(P, u))
    haut = lambda u: repere(P, u)[0][..., 2]; sol = lambda u, d: (lambda q: R.hauteur(q[:, 0], q[:, 2]))(at(u, d, 0.)) - .8
    voute = lambda u, A: haut(np.full_like(u, A[0])) - A[2] - A[3] * (1 - np.sqrt(np.clip(1 - ((u - A[0]) / A[1]) ** 2, 0, 1)))
    u, v = U[:-1], U[1:]; m = (u + v) / 2
    for cote in (1, -1):
        d = cote * W; f = (lambda *q, **k: S.quads(*q, **k)) if cote > 0 else (lambda A, B, C, D, ombre=None, **k: S.quads(B, A, D, C, ombre=None if ombre is None else ombre[:, [1, 0, 3, 2]], **k))   # la face tournée vers dehors
        bas0, bas1 = sol(u, d), sol(v, d); vide = np.zeros(len(u), bool)
        for A in arches: k = np.abs(m - A[0]) < A[1]; vide |= k; bas0[k], bas1[k] = np.maximum(voute(u[k], A), bas0[k]), np.maximum(voute(v[k], A), bas1[k])
        t0, t1 = haut(u) - .12, haut(v) - .12; pied = lambda y, t: 1 - .3 * lisse(1.5, 8., t - y); f(at(u, d, bas0), at(v, d, bas1), at(v, d, t1), at(u, d, t0), couleur=PIERRE, ombre=np.stack([pied(bas0, t0), pied(bas1, t1), np.ones(len(u)), np.ones(len(u))], 1))
        for A in arches:   # l'anneau de pierres claires autour de l'arche
            t = np.linspace(np.pi, 0, 22); w = A[0] + A[1] * np.cos(t); W2 = A[0] + (A[1] + .55) * np.cos(t); y = haut(np.full(22, A[0])) - A[2] - A[3] + A[3] * np.sin(t); y2 = y + .55 * np.sin(t); e = d + cote * .05
            for n in range(21): f(at(w[n:n + 1], e, y[n:n + 1]), at(w[n + 1:n + 2], e, y[n + 1:n + 2]), at(W2[n + 1:n + 2], e, y2[n + 1:n + 2]), at(W2[n:n + 1], e, y2[n:n + 1]), couleur=np.array(CLAIRE) * (1, .93)[n % 2])
            # quelques pierres apparentes, plus claires ou plus sombres, jamais sur l'arche ni sous le sol
            g = np.random.default_rng(3 + cote)
            for q in np.arange(a - 2., b + 2., .62):
                for rang in range(9):
                    if g.random() > .3: continue
                    x = np.array([q + g.uniform(-.2, .2)]); l = g.uniform(.5, .85); y = haut(x) - .62 - rang * .42; z = x + l; cx, cy = (x[0] + l / 2 - A[0]) / (A[1] + 1.05), (y[0] + .15 - (haut(np.array([A[0]]))[0] - A[2] - A[3])) / (A[3] + 1.)
                    if (cx * cx + cy * cy < 1 if cy > 0 else abs(cx) < 1) or y[0] < max(sol(x, d)[0], sol(z, d)[0]) + .85 or y[0] < -9: continue
                    f(at(x, d + cote * .025, y), at(z, d + cote * .025, y), at(z, d + cote * .025, y + .3), at(x, d + cote * .025, y + .3), couleur=np.array(PIERRE) * (.9 if g.random() < .6 else 1.07))
        # le bandeau, le parapet et sa tablette
        for d0, d1, y0, y1, c in ((W, W + .1, -.2, .02, CLAIRE), (W, W, .02, .62, PIERRE), (W + .07, W + .07, .62, .78, CLAIRE)): f(at(u, cote * d1, haut(u) + y0), at(v, cote * d1, haut(v) + y0), at(v, cote * d1, haut(v) + y1), at(u, cote * d1, haut(u) + y1), couleur=c)
        i0, i1 = cote * (W + .1), cote * W; f(at(u, i0, haut(u) + .02), at(v, i0, haut(v) + .02), at(v, i1, haut(v) + .02), at(u, i1, haut(u) + .02), couleur=CLAIRE)
        i0, i1 = cote * (W + .07), cote * (W - rebord - .05); f(at(u, i0, haut(u) + .78), at(v, i0, haut(v) + .78), at(v, i1, haut(v) + .78), at(u, i1, haut(u) + .78), couleur=CLAIRE)
        i0 = cote * (W - rebord); f(at(v, i0, haut(v) - .1), at(u, i0, haut(u) - .1), at(u, i0, haut(u) + .62), at(v, i0, haut(v) + .62), couleur=PIERRE); f(at(v, i1, haut(v) + .62), at(u, i1, haut(u) + .62), at(u, i1, haut(u) + .78), at(v, i1, haut(v) + .78), couleur=CLAIRE)
        for q in bouts: c, n = repere(P, np.array([q])); g = np.array([-n[0, 1], 0, n[0, 0]]); r = np.array([n[0, 0], 0, n[0, 1]]); c = np.array([c[0, 0], c[0, 2] - .6, c[0, 1]]) + r * cote * (W - .14); S.boite(c, r * .32, g * .32, 1.55, PIERRE); S.boite(c + [0, 1.55, 0], r * .38, g * .38, .14, CLAIRE)
    for A in arches:   # le dessous des arches
        w = A[0] + A[1] * np.cos(np.linspace(np.pi, 0, 21)); y = voute(w, A); S.quads(at(w[:-1], -W, y[:-1]), at(w[1:], -W, y[1:]), at(w[1:], W, y[1:]), at(w[:-1], W, y[:-1]), SOUS, ombre=.8)
        for x, s_ in ((A[0] - A[1], 1), (A[0] + A[1], -1)): x = np.array([x]); y = voute(x, A); g = np.minimum(sol(x, -W), sol(x, W)); q = [at(x, -W, g), at(x, W, g), at(x, W, y), at(x, -W, y)]; S.quads(*(q if s_ < 0 else [q[1], q[0], q[3], q[2]]), SOUS, ombre=np.array([[.68, .68, .85, .85]]))
    # son ombre au sol : un point est à l'ombre si le rayon vers le soleil traverse la maçonnerie
    c, n = repere(P, np.array([float(i)])); c, n = c[0], n[0]; t = np.array([n[1], -n[0]]); t = t if t @ (P[b, :2] - P[a, :2]) > 0 else -t; s2 = SOLEIL[[0, 2]]; X, Z = peint.X - c[0], peint.Z - c[1]; k = np.hypot(X, Z) < 50; x, z, y = X[k], Z[k], peint.H[k]; o = np.zeros(len(x))
    for e in np.linspace(-W, W, 5):
        l = (e - (x * n[0] + z * n[1])) / (s2 @ n); u_ = i + (x * t[0] + z * t[1]) + l * (s2 @ t); Y = y + l * SOLEIL[1]; H = haut(np.clip(u_, a - 4, b + 4)); plein = (l > .3) * lisse(H + 1.1, H + .4, Y) * lisse(a - 4.5, a - 3.5, u_) * lisse(b + 4.5, b + 3.5, u_)
        for A in arches: plein *= 1 - lisse(.35, -.35, np.abs(u_ - A[0]) - A[1]) * lisse(.3, -.3, Y - voute(np.clip(u_, A[0] - A[1], A[0] + A[1]), A))
        o = np.maximum(o, plein)
    from scipy import ndimage
    O = np.zeros_like(peint.om); O[k] = o * .52; peint.om = np.maximum(peint.om, ndimage.gaussian_filter(O, 1.1)); d = np.abs(X * n[0] + Z * n[1]); q = X * t[0] + Z * t[1]; peint.om = peint.om * (1 - lisse(p["demi"] + 1.2, p["demi"] + .4, d) * lisse(a - i - 14, a - i - 6, q) * lisse(b - i + 14, b - i + 6, q) * (1 - lisse(a - i + .4, a - i + 1, q) * lisse(b - i - .4, b - i - 1, q)))   # jamais sur la route, à ses deux bouts
    # le tablier : la même matière que la route. Il la recouvre de 2 cm, d'un pilier à l'autre : le raccord avec le sol est dessous, jamais visible (23/12 : une ligne verte en travers, à l'entrée)
    u = np.r_[a - 3.1, np.arange(a - 3, b + 4), b + 3.1]; n = len(u); k = np.arange(n - 1)[:, None]; e = p["demi"] + np.array([.3, 0, -.75]); e = np.r_[-e, e[::-1]]; ton = np.array([BORD_ROUTE, BORD_ROUTE, (1, 1, 1)]); ton = np.r_[ton, ton[::-1]]
    Q, I, T = [at(u, v, haut(u) + .02) for v in e], [np.concatenate([k + j * n + [0, 1, n], k + j * n + [1, n + 1, n]]) for j in range(5)], [np.tile(c, (n, 1)) for c in ton]
    return np.concatenate(Q), np.concatenate(I), np.concatenate(T)


def securite(R):
    """glissières et bornes : une seule règle, pour tout le pays (CLAUDE.md, « Les règles d'un circuit »)
        grande ligne droite avec du vide d'un côté : une glissière de ce côté, sur TOUTE la ligne droite, jamais un morceau
        virage : des bornes à bande argentée, à l'extérieur, d'un bout à l'autre du virage, toujours à la même distance l'une de l'autre
        entrée de chemin : deux bornes à bande rouge, une de chaque côté de ce qui arrive ; carrefour : les mêmes, chacune au milieu de l'arrondi
    -> (glissières [(ligne, côté, début, fin)], bornes [(x, z, vers la route (x, z), « virage » ou « entrée »)])"""
    rails, bornes, ronds = [], [], []; loin = lambda q, d: R.arbre.query(q)[0] < d
    for sorte, coin in (("route", 6.5), ("terre", 3.)):
        for l, u, s, w, m in niveau.carrefours(R, sorte):
            i = int(np.clip(round(m), 1, w.n - 2)); vers = l.P[u + 6 * s, :2] - w.P[i, :2]; r = l.demi + coin * .9 + .6; ronds.append((w.nom, w.P[i, :2], vers, r))
            for k in (-1, 1):
                if sorte == "terre": p, d = repere(w.P, np.clip(m + k * r, 0, w.n - 1)); d = d * np.sign(d @ vers); bornes.append((*(p[:2] + d * (w.demi + BORD)), *-d, "entrée")); continue
                p, d = repere(w.P, np.clip(m + k * l.demi, 0, w.n - 1)); d = d * np.sign(d @ vers); t = w.P[min(i + 1, w.n - 1), :2] - w.P[i - 1, :2]; e = d + k * t / np.hypot(*t); e /= np.hypot(*e)   # au milieu de l'arrondi : ni avant, ni après le virage (Kiki, 23/12)
                x = p[:2] + d * w.demi + e * np.arange(0, 9, .05)[:, None]; x = x[np.argmax(R.hauteur(*x.T, True)[2] > BORD)]; bornes.append((*x, *-e, "entrée"))
    for l in [w for w in niveau.voies(R) if w.nom != "V"] + niveau.voies(R)[:1]:
        u = np.arange(l.n); q, d = repere(l.P, u); t = np.unwrap(np.arctan2(-d[:, 0], d[:, 1])); c = trace.flouter(np.gradient(t), 4); q = q[:, :2]; vu = loin(q, 120)
        k = np.flatnonzero(np.diff(np.r_[0, np.abs(c) > .012, 0])); V = []   # les virages ; deux virages du même côté à moins de 25 m l'un de l'autre n'en font qu'un
        for i, j in zip(k[::2], k[1::2]):
            if V and i - V[-1][1] < 25 and np.sign(c[i:j].mean()) == np.sign(c[V[-1][0]:V[-1][1]].mean()): V[-1][1] = j
            else: V.append([i, j])
        for i, j in V:   # tourner à droite (c > 0) : l'extérieur est à gauche
            if np.abs(c[i:j]).max() < .015 or not vu[i:j].any(): continue
            cote = -np.sign(c[i:j].mean()); n = max(2, int(round((j - 1 - i) / ENTRE)))
            for v in np.linspace(i, j - 1, n + 1):
                p, e = repere(l.P, v); e = e * cote; x = p[:2] + e * (l.demi + BORD)
                if loin(x, 120) and not any(nom == l.nom and np.hypot(*(x - o)) < r + ENTRE * .8 and e @ vers > 0 for nom, o, vers, r in ronds): bornes.append((*x, *-e, "virage"))
        for i, j in zip([0] + [v[1] for v in V], [v[0] for v in V] + [l.n]):
            if j - i < 60 or not vu[i:j].any(): continue
            for cote in (1, -1):
                chute = l.P[i:j, 2] - np.minimum(*(R.hauteur(*(q[i:j] + d[i:j] * cote * (l.demi + r)).T) for r in (6., 9.)))
                if np.median(chute) < VIDE: continue
                bouts = [i + 1.]   # coupée net devant une entrée, et seulement là
                for nom, o, vers, r in ronds:
                    m = float(np.hypot(*(q - o).T).argmin())
                    if nom == l.nom and d[int(m)] * cote @ vers > 0 and i - r < m < j + r: bouts += [m - r - 3, m + r + 3]
                bouts.append(j - 2.); bouts.sort(); rails += [(l, cote, a, b) for a, b in zip(bouts[::2], bouts[1::2]) if b - a > 25]
    # ni au milieu d'un carrefour, ni contre le bout d'une glissière qui prend la suite
    bouts = np.array([(repere(l.P, u)[0] + np.r_[repere(l.P, u)[1] * cote * (l.demi + BORD), 0])[:2] for l, cote, a, b in rails for u in (a, b)]).reshape(-1, 2); bord = R.hauteur(*np.array([b[:2] for b in bornes]).T, True)[2]
    return rails, [b for b, f in zip(bornes, bord) if b[4] != "virage" or f > BORD - .1 and np.hypot(*(bouts - b[:2]).T).min() > 5]


ENTRE, BORD, VIDE = 8., .7, 2.2   # entre deux bornes ; du bord de la route à une borne ou une glissière ; à partir de combien de mètres de chute on met une glissière
PLONGE = 4.8   # à ses deux bouts, une glissière descend dans le sol sur cette longueur, en pente douce, comme les vraies
def glissiere(S, R, l, cote, a, b):
    """trois bandes de métal, sans trait noir ; à ses deux bouts elle s'enfonce dans le sol, tout droit"""
    ZINC = [((206, 211, 205), .73, .64), ((146, 159, 163), .64, .56), ((190, 198, 194), .56, .47)]; t = np.arange(0, PLONGE, .8); w = np.r_[a + t, np.linspace(a + PLONGE, b - PLONGE, int((b - a - 2 * PLONGE) / 1.7) + 1), b - t[::-1]]; p, r = repere(l.P, w); x = p[:, :2] + r * cote * (l.demi + BORD); bas = R.hauteur(*x.T); y = np.maximum(bas, p[:, 2] - .25); y = np.convolve(np.r_[y[0], y, y[-1]], [.25, .5, .25], "valid")
    y -= .85 * np.clip(1 - np.minimum(w - a, b - w) / PLONGE, 0, 1) ** 1.6; r = np.c_[r[:, 0], 0 * w, r[:, 1]] * cote; A = np.c_[x[:, 0], y, x[:, 1]]
    def face(a, b, vers, col, loin=1.): F = (a[:-1], a[1:], b[1:], b[:-1]); m = np.cross(F[1] - F[0], F[3] - F[0]); S.quads(*(F if (m * vers[:-1]).sum() > 0 else (F[1], F[0], F[3], F[2])), col, loin=loin)
    # un profil fermé : chaque arête a exactement deux faces, donc son bord est lissé (emballage.aretes) ; avant, le dessus faisait des points blancs au loin
    for (col, h1, h0), (e, f) in zip(ZINC, ((.0, -.05), (-.05, -.05), (-.05, .0))): face(A + r * e + [0, h1, 0], A + r * f + [0, h0, 0], -r, col)   # e, f : le creux, vers la route
    H, B = A + [0, .73, 0], A + [0, .47, 0]; D = r * .05; haut = r * 0 + [0, 1, 0]; face(H, H + D, haut, (214, 217, 208), .68); face(B, B + D, -haut, (128, 140, 146)); face(B + D, H + D, r, (150, 160, 164))
    for h in range(len(t), len(w) - len(t), 2): S.boite(A[h] + r[h] * .1 + [0, bas[h] - y[h] - .4, 0], r[h] * .05, np.cross(r[h], [0, 1, 0]) * .05, y[h] - bas[h] + .98, (128, 140, 146))   # plus bas que la lisse : on ne voit jamais leur tête


def borne(S, x, y, z, bande):
    """la borne des routes françaises : un cylindre blanc, une bande, un chapeau presque plat (5 cm pour 10 de rayon) au bord arrondi, d'après la photo de Kiki (23/12). Éclairée en rond, sans facettes"""
    a = np.linspace(0, 2 * np.pi, 11); n = np.stack([np.cos(a), 0 * a, np.sin(a)], 1); BLANC, r = (240, 238, 228), .1; prof = [(-.35, r, 0, BLANC), (.7, r, 0, BLANC), (.7, r, 0, bande), (.88, r, 0, bande), (.88, r, 0, BLANC), (1.08, r, .1, BLANC), (1.102, .091, 1.2, BLANC), (1.148, 0, 3., BLANC)]
    P = [np.array([x, y + h, z]) + n * q for h, q, _, _ in prof]; K = [eclairer(c, (n + [0, k, 0]) / np.hypot(1, k)) for _, _, k, c in prof]
    for i in (0, 2, 4, 5, 6):
        for coins in (((0, 0), (1, 1), (0, 1)), ((0, 0), (1, 0), (1, 1))): v = lambda M: np.stack([M[i + p][q:len(a) - 1 + q] for p, q in coins], 1); S.T.append(v(P)); S.C.append(v(K)); S.F.append(np.ones(len(a) - 1))


def controle(R, rails, bornes):
    """ce qui ne va pas : une borne ou une glissière sur une route ou un chemin, deux bornes l'une contre l'autre, une borne contre une pancarte"""
    L = []; B = np.array([b[:2] for b in bornes]); f = R.hauteur(*B.T, True)[2]; L += [f"une borne sur une route, en {B[i].round().tolist()}" for i in np.flatnonzero(f < .4)]
    L += [f"deux bornes collées, en {B[i].round().tolist()}" for i, _ in trace.cKDTree(B).query_pairs(3)] + [f"une borne contre une pancarte, en {b.round().tolist()}" for b in B if min(np.hypot(*(b - c)) for c in R.panneaux) < 1.6]
    for l, cote, a, b in rails:
        p, d = repere(l.P, np.arange(a, b)); x = p[:, :2] + d * cote * (l.demi + BORD); f = R.hauteur(*x.T, True)[2]; L += [f"la glissière de {l.nom} passe sur une route, au mètre {a + i:.0f}" for i in np.flatnonzero(f < .4)[:1]]
    return L


def police(nom, t, variation=None):
    f = ImageFont.truetype("C:/Windows/Fonts/" + nom, t)
    if variation: f.set_variation_by_name(variation)
    return f


def panneau(paquet, S, R, centre, vers, large, haut, image, pied=1.15):
    """une pancarte sur deux poteaux, tournée vers « vers »"""
    c = np.array(centre, float); d = np.array(vers, float) - c; d /= np.hypot(*d); g = np.array([d[1], -d[0]]) * large / 2; sol = R.hauteur(*c[:, None])[0]; p = lambda k, y: [c[0] + g[0] * k, sol + y, c[1] + g[1] * k]; g3 = lambda k, y, e: np.array(p(k, y)) + [d[0] * e, 0, d[1] * e]
    paquet.panneau([p(-1, pied), p(1, pied), p(1, pied + haut), p(-1, pied + haut)], [[0, 0], [1, 0], [1, 1], [0, 1]], [0, 1, 2, 0, 2, 3], np.array(image.transpose(Image.Transpose.FLIP_TOP_BOTTOM)))
    for k in (-.62, .62): b = R.hauteur(*np.array(p(k, 0))[[0, 2]][:, None])[0]; S.boite(np.array([p(k, 0)[0], b - .4, p(k, 0)[2]]) - [d[0] * .07, 0, d[1] * .07], np.array([d[0], 0, d[1]]) * .05, np.array([d[1], 0, -d[0]]) * .05, sol + pied + haut * .9 - b + .4, (222, 220, 208))
    return c


def dessins():
    BLEU, CREME = (36, 56, 74, 255), (255, 245, 218, 255); im = Image.new("RGBA", (896, 340)); g = ImageDraw.Draw(im); g.rounded_rectangle((0, 0, 895, 339), 34, BLEU); g.rounded_rectangle((14, 14, 881, 325), 24, None, CREME, 6)
    g.text((448, 128), "Le Petit Col", CREME, police("georgiaz.ttf", 128), anchor="mm"); g.text((448, 254), "Alt. 877 m", CREME, police("bahnschrift.ttf", 62, "SemiBold"), anchor="mm"); [g.line((x, 256, x + 120, 256), CREME, 6) for x in (108, 668)]
    fl = Image.new("RGBA", (640, 160)); h = ImageDraw.Draw(fl); q = [(6, 6), (560, 6), (634, 80), (560, 154), (6, 154)]; h.polygon(q, CREME); h.line(q + q[:2], BLEU, 9, "curve"); h.text((288, 82), "Le Petit Col", BLEU, police("georgiaz.ttf", 78), anchor="mm"); gauche = Image.new("RGBA", (640, 160)); h = ImageDraw.Draw(gauche); q = [(639 - x, y) for x, y in q]; h.polygon(q, CREME); h.line(q + q[:2], BLEU, 9, "curve"); h.text((352, 82), "Le Petit Col", BLEU, police("georgiaz.ttf", 78), anchor="mm")
    return im, fl, gauche


def poser(R, paquet, peint):
    R.arbre = trace.cKDTree(np.c_[R.chemin[0], R.chemin[1]]); S = Solides(); GOUDRON = (86, 89, 98, 85)
    peinte = lambda c: np.array([*c[:3], 255], "u1")   # 255 : voir la matière du sol (code/monde/matieres.js)
    for p in R.ponts:
        P, I, T = pont(S, R, p, peint); paquet.maille("sol", 1, {"position": P, "aSoleil": np.c_[np.round(T * GOUDRON[:3]), np.full(len(P), 255)].astype("u1")}, I); n = len(p["P"])
        for q, u, pont_ in niveau.pointilles(R):   # la ligne pointillée continue sur le tablier
            if pont_: y = np.interp([u, u + 3, u + 3, u], np.arange(n), p["P"][:, 2]) + .028; paquet.maille("sol", 1, {"position": np.c_[q[:, 0], y, q[:, 1]], "aSoleil": np.tile(peinte(niveau.BLANC), (4, 1))}, np.array([0, 2, 1, 0, 3, 2]))
    col, droite, gauche = dessins(); s = lambda x, z: [x, z]
    C, R0 = trace.arrondie(trace.MONTEE + trace.DESCENTE), next(l for l in R.lignes if l.nom == "R").P[0]; k = int(np.hypot(*(C[:, :2] - R0[:2]).T).argmin()); q, d = repere(C, float(k + 12)); ici = q[:2] - d * 5.4   # au col : à l'extérieur du virage, juste après la route des crêtes
    L = [panneau(paquet, S, R, ici, C[k - 20, :2], 2.9, 1.1, col), panneau(paquet, S, R, s(-6.5, 37), s(12, 45.5), 2.1, .525, droite, 1.35), panneau(paquet, S, R, s(446.5, 42), s(437, 20), 2.1, .525, droite, 1.35)]
    R.panneaux = L; rails, bornes = securite(R); fautes = controle(R, rails, bornes); assert not fautes, " ; ".join(fautes)
    for g in rails: glissiere(S, R, *g)
    for x, z, a, b, sorte in bornes: borne(S, x, R.hauteur([x], [z])[0], z, {"virage": (150, 168, 190), "entrée": (196, 62, 48)}[sorte])
    print("   glissières :", [f"{l.nom} {a:.0f}-{b:.0f}" for l, _, a, b in rails], "bornes :", len(bornes)); return S
