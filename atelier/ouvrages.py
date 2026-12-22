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
    def __init__(s): s.T, s.C = [], []
    def quads(s, a, b, c, d, couleur, ombre=None):
        """des faces (a, b, c, d dans l'ordre, tableaux n × 3) ; ombre : un facteur par coin (n × 4)"""
        a, b, c, d = (np.asarray(v, float).reshape(-1, 3) for v in (a, b, c, d)); n = np.cross(b - a, d - a) + np.cross(d - c, b - c); n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9); K = eclairer(couleur, n); o = np.ones((len(a), 4)) if ombre is None else np.broadcast_to(ombre, (len(a), 4))
        for i, j, k in ((0, 1, 2), (0, 2, 3)): q = (a, b, c, d); s.T.append(np.stack([q[i], q[j], q[k]], 1)); s.C.append(np.stack([K * o[:, m:m + 1] for m in (i, j, k)], 1))
    def boite(s, p, u, v, h, couleur):
        """un pilier : pied p, demi-côtés u et v (à plat), hauteur h"""
        p, u, v, H = (np.asarray(w, float) for w in (p, u, v, (0, h, 0))); q = [p + u + v, p - u + v, p - u - v, p + u - v]
        for i in range(4): s.quads(q[i], q[(i + 1) % 4], q[(i + 1) % 4] + H, q[i] + H, couleur) if np.cross(u, v)[1] > 0 else s.quads(q[(i + 1) % 4], q[i], q[i] + H, q[(i + 1) % 4] + H, couleur)
        s.quads(q[0] + H, q[1] + H, q[2] + H, q[3] + H, couleur) if np.cross(q[1] - q[0], q[3] - q[0])[1] > 0 else s.quads(q[3] + H, q[2] + H, q[1] + H, q[0] + H, couleur)
    def tableaux(s): return np.concatenate(s.T), np.concatenate(s.C)


def repere(P, u):
    """le long d'une ligne P : le point à l'abscisse u, la droite (à plat)"""
    u = np.asarray(u, float); i = np.arange(len(P)); q = np.stack([np.interp(u, i, P[:, k]) for k in range(3)], -1); a, b = (np.stack([np.interp(np.clip(u + d, 0, len(P) - 1), i, P[:, k]) for k in (0, 1)], -1) for d in (-1.5, 1.5)); t = b - a; t /= np.hypot(t[..., 0], t[..., 1])[..., None]
    return q, np.stack([-t[..., 1], t[..., 0]], -1)


PIERRE, CLAIRE, SOUS = (186, 168, 140), (214, 198, 168), (150, 140, 130)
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
    O = np.zeros_like(peint.om); O[k] = o * .52; peint.om = np.maximum(peint.om, ndimage.gaussian_filter(O, 1.1)); d = np.abs(X * n[0] + Z * n[1]); q = X * t[0] + Z * t[1]; peint.om = peint.om * (1 - lisse(p["demi"] + 1.2, p["demi"] + .4, d) * lisse(a - i - 14, a - i - 6, q) * lisse(b - i + 14, b - i + 6, q) * (1 - lisse(a - i - .5, a - i + .5, q) * lisse(b - i + .5, b - i - .5, q)))   # jamais sur la route, à ses deux bouts
    # le tablier : la même matière que la route
    u = np.arange(a - .2, b + .21, 1.); u[-1] = b + .2; g, d = at(u, -p["demi"] - .3, haut(u) + .004), at(u, p["demi"] + .3, haut(u) + .004); n = len(u); k = np.arange(n - 1)[:, None]; Q, I = [np.r_[g, d]], [np.concatenate([k + [0, 1, n], k + [1, n + 1, n]])]; m = 2 * n
    for u in (np.linspace(a - 3.1, a + .5, 5), np.linspace(b - .5, b + 3.1, 5)):   # et, contre le parapet de chaque accès, deux bandes : pas de brin d'herbe coincé
        for e0, e1 in ((-p["demi"] - .3, -p["demi"] + .1), (p["demi"] - .1, p["demi"] + .3)): Q.append(np.r_[at(u, e0, haut(u) + .012), at(u, e1, haut(u) + .012)]); k = m + np.arange(4)[:, None]; I.append(np.concatenate([k + [0, 1, 5], k + [1, 6, 5]])); m += 10
    return np.concatenate(Q), np.concatenate(I)


def glissieres(S, R):
    """là où le bord tombe : du côté du vide, dans les virages et les passages raides ; jamais devant un carrefour. Trois bandes de métal, sans trait noir"""
    n = piquets = 0; ZINC = [((206, 211, 205), .73, .64), ((146, 159, 163), .64, .56), ((190, 198, 194), .56, .47)]
    for l in R.lignes:
        if l.sorte in ("terre", "eau"): continue
        u = np.arange(2., l.n - 2); q, d = repere(l.P, u); t = np.stack([d[:, 1], -d[:, 0]], 1); c = np.gradient(np.unwrap(np.arctan2(t[:, 1], t[:, 0]))); c = np.convolve(c, np.ones(9) / 9, "same"); pres = R.arbre.query(q[:, :2])[0] < 90
        for cote in (1, -1):
            e = lambda r: q[:, :2] + d * (cote * (l.demi + r))[..., None] if np.ndim(r) else q[:, :2] + d * cote * (l.demi + r)
            chute = q[:, 2] - np.minimum(R.hauteur(*e(6.).T), R.hauteur(*e(9.).T)); autres = np.min([m.bord(*e(.6).T)[0] + 99 * (m is l or min(np.hypot(*(m.P[a, :2] - l.P[b, :2])) for a, b in ((0, -1), (-1, 0))) < 1 and m.nom == l.nom) for m in R.lignes if m.sorte != "eau"], 0); dehors = -c * cote   # dehors > 0 : l'extérieur du virage
            veut = pres & ((chute > 3.6) | (chute > 1.7) & (dehors > .012)); veut = (np.convolve(veut, np.ones(27), "same") > 0) & (autres > 7) & (np.min([np.hypot(*(q[:, :2] - p["P"][int(p["i"]), :2]).T) for p in R.ponts], 0) > 26); rail = np.zeros(len(u), bool); k = np.flatnonzero(np.diff(np.r_[0, veut, 0]))
            for i, j in zip(k[::2], k[1::2]):
                if j - i < 24: continue
                w = np.linspace(u[i], u[j - 1], max(9, int((j - i) / 1.7))); p, r = repere(l.P, w); x = p[:, :2] + r * cote * (l.demi + .62); bas = R.hauteur(*x.T); y = np.maximum(bas, p[:, 2] - .25); y = np.convolve(np.r_[y[0], y, y[-1]], [.25, .5, .25], "valid"); y[[0, -1]] -= .78; y[[1, -2]] -= .4; y[[2, -3]] -= .1; x[[0, -1]] += (r * cote)[[0, -1]] * .7; x[[1, -2]] += (r * cote)[[1, -2]] * .28; rail[max(0, i - 4):j + 4] = True; r = np.c_[r[:, 0], 0 * w, r[:, 1]] * cote; A = np.c_[x[:, 0], y, x[:, 1]]; n += 1
                for (col, h1, h0), (a, b) in zip(ZINC, ((.0, -.05), (-.05, -.05), (-.05, .0))):   # a, b : le creux, vers la route
                    P1, P0 = A + r * a + [0, h1, 0], A + r * b + [0, h0, 0]; f = (P0[:-1], P0[1:], P1[1:], P1[:-1]); g = (P0[1:], P0[:-1], P1[:-1], P1[1:]); m = np.cross(f[1] - f[0], f[3] - f[0]); vers = (m * -r[:-1]).sum() > 0; S.quads(*(f if vers else g), col)
                H, B = A + [0, .73, 0], A + [0, .47, 0]; D = r * .05; S.quads(H[:-1], H[1:], (H + D)[1:], (H + D)[:-1], (214, 217, 208)); S.quads((B + D)[:-1], (B + D)[1:], (H + D)[1:], (H + D)[:-1], (150, 160, 164))
                for h in range(2, len(w) - 2, 2): S.boite(A[h] + r[h] * .1 + [0, bas[h] - y[h] - .4, 0], r[h] * .05, np.cross(r[h], [0, 1, 0]) * .05, y[h] - bas[h] + 1.08, (128, 140, 146))
            # les balises : là où un virage serré n'a pas de glissière, un piquet blanc à bande rouge tous les 7 m, à l'extérieur
            for i in np.flatnonzero(pres & (dehors > .021) & ~rail & (autres > 8))[::7]:
                x = e(1.)[i]; y = R.hauteur(*x[:, None])[0]
                if min(np.hypot(*(x - c)) for c in R.panneaux) < 6: continue
                g, f = np.array([d[i, 0], 0, d[i, 1]]) * .055, np.array([t[i, 0], 0, t[i, 1]]) * .055; piquets += 1
                for b, h, col in ((-.3, 1.0, (240, 238, 228)), (.7, .17, (196, 62, 48)), (.87, .13, (240, 238, 228))): S.boite(np.array([x[0], y + b, x[1]]), g, f, h, col)
    return n, "et", piquets, "balises"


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
        P, I = pont(S, R, p, peint); paquet.maille("sol", 1, {"position": P, "aSoleil": np.tile(peinte(GOUDRON), (len(P), 1))}, I); n = len(p["P"]); V = trace.Ligne("V", p["P"], p["demi"])
        for u in range(n % 8 + 330, n - 330, 8):   # la ligne pointillée continue sur le tablier
            if p["a"] - 3.2 < u < p["b"] + .2: q = niveau.bande(V, u, u + 3, -.06, .06); y = np.interp([u, u + 3, u + 3, u], np.arange(n), p["P"][:, 2]) + .012; paquet.maille("sol", 1, {"position": np.c_[q[:, 0], y, q[:, 1]], "aSoleil": np.tile(peinte(niveau.BLANC), (4, 1))}, np.array([0, 2, 1, 0, 3, 2]))
    col, droite, gauche = dessins(); s = lambda x, z: [x, z]
    C, R0 = trace.arrondie(trace.MONTEE + trace.DESCENTE), next(l for l in R.lignes if l.nom == "R").P[0]; k = int(np.hypot(*(C[:, :2] - R0[:2]).T).argmin()); q, d = repere(C, float(k + 12)); ici = q[:2] - d * 5.4   # au col : à l'extérieur du virage, juste après la route des crêtes
    L = [panneau(paquet, S, R, ici, C[k - 20, :2], 2.9, 1.1, col), panneau(paquet, S, R, s(-6.5, 37), s(12, 45.5), 2.1, .525, droite, 1.35), panneau(paquet, S, R, s(446.5, 42), s(437, 20), 2.1, .525, droite, 1.35)]
    R.panneaux = L; print("   glissières :", glissieres(S, R)); return S
