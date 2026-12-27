"""La terre de l'île vue de près : grain.webp, une image qui se répète, dessinée au trait. Le jeu la mêle à l'image peinte du sol (code/monde/grece.js, « terre ») :
    rouge : le grain du goudron, celui des autres circuits ;
    vert  : le dessin, plus clair ou plus sombre que la terre (le milieu : rien) : des mèches d'herbe couchées par le vent, des cailloux, éclairés par le soleil de l'île ;
    bleu  : son rang. Un caillou (255) se voit partout ; une mèche d'herbe, seulement là où l'image peinte dit qu'il y a assez d'herbe : d'abord les premiers rangs, puis toutes. Le bord d'une plage d'herbe est donc fait de brins, jamais d'un flou."""
from pathlib import Path
import cv2, numpy as np
from PIL import Image

N, FIN, PERIODE = 1024, 3, 7.4   # les points de l'image, de combien on dessine plus grand, et ce qu'elle couvre, en mètres
VERS = np.array([-.848, .530])   # le soleil, vu d'en haut (x, z) : à gauche et en bas de l'image


def grain(graine=7):
    g = np.random.default_rng(graine); M = N * FIN; e = M / PERIODE; T, B = np.full((M, M), 127, "u1"), np.zeros((M, M), "u1")
    def peindre(I, P, ton):   # un polygone, en mètres ; aussi de l'autre côté du bord : l'image se répète sans raccord
        P = np.asarray(P, float) * e; a, b = P.min(0), P.max(0)
        for i in range(int(np.floor(a[0] / M)), int(np.floor(b[0] / M)) + 1):
            for j in range(int(np.floor(a[1] / M)), int(np.floor(b[1] / M)) + 1): cv2.fillPoly(I, [np.round((P - [i * M, j * M]) * 16).astype(np.int32)], int(ton), cv2.LINE_AA, 4)
    def brin(c, a, l, w, courbe, gros=0.):   # un brin : large au tiers, pointu au bout, un peu courbé
        t = np.array([0, .3, .62, 1.]); q = a + courbe * t; p = c + np.c_[np.cumsum(np.r_[0, np.diff(t)] * np.cos(q)), np.cumsum(np.r_[0, np.diff(t)] * np.sin(q))] * l; n = np.c_[-np.sin(q), np.cos(q)]; d = (np.array([.55, 1., .72, .06]) * w / 2 + gros)[:, None]; b = np.array([np.cos(q[-1]), np.sin(q[-1])]) * gros
        return np.r_[p + n * d, [p[-1] + b], (p - n * d)[::-1]]
    # l'herbe : des mèches couchées par le vent, chacune son rang ; un contour sombre, des brins clairs, d'autres dans l'ombre
    def vent(p): x, z = p * 6.2832 / PERIODE; return .5 + .75 * np.sin(x + 1.3 * np.sin(z)) + .55 * np.sin(2 * z - x + 1.1)
    C = []
    while len(C) < 1150:
        c = g.uniform(0, PERIODE, 2); d = [np.hypot(*((c - q + PERIODE / 2) % PERIODE - PERIODE / 2)) for q in C]
        if min(d, default=9) > .105 or g.random() < .02: C.append(c)
    for c in C:
        n = g.integers(5, 11); a0 = vent(c) + g.normal(0, .22); r = g.uniform(.13, .26); rang = g.uniform(52, 214); s = np.linspace(-1, 1, n) + g.normal(0, .12, n); u = np.array([-np.sin(a0), np.cos(a0)]); O = c + np.outer(s, u) * g.uniform(.025, .055) + np.outer(g.uniform(-.03, .03, n), [np.cos(a0), np.sin(a0)]); a = a0 + s * g.uniform(.18, .5); L = r * g.uniform(.6, 1.1, n) * (1 - .25 * np.abs(s)); K = s * .3 + g.uniform(-.35, .35, n); w = g.uniform(.012, .021, n)
        for q in range(n): P = brin(O[q], a[q], L[q], w[q], K[q], .010); peindre(B, brin(O[q], a[q], L[q], w[q], K[q], .014) - VERS * .004, rang); peindre(T, P - VERS * .006, 74)
        for q in g.permutation(n): peindre(T, brin(O[q], a[q], L[q], w[q], K[q]), np.clip(g.normal(182, 24), 122, 238))
    # les cailloux : une ombre, une face, une lumière ; par petits groupes
    h = np.random.default_rng(graine + 1)
    for _ in range(74):
        c = g.uniform(0, PERIODE, 2)
        for k in range(g.integers(1, 5)):
            r = g.uniform(.013, .047) * (1.25 if k == 0 else .75); p = c + g.normal(0, .11, 2) * (k > 0); m = g.integers(6, 9); a = (np.arange(m) + .55 * g.random(m)) * 6.283 / m; F = r * np.c_[np.cos(a) * g.uniform(.9, 1.3), np.sin(a)] * g.uniform(.82, 1.1, (m, 1)); q = h.uniform(0, 3.14)
            for _ in range(2): F = np.stack([F * .78 + np.roll(F, -1, 0) * .22, F * .22 + np.roll(F, -1, 0) * .78], 1).reshape(-1, 2)   # ses coins sont usés : un caillou carré se remarquait
            F = p + F @ [[np.cos(q), np.sin(q)], [-np.sin(q), np.cos(q)]]
            for I, t in ((T, 62), (B, 255)): peindre(I, F - VERS * r * .55, t); peindre(I, F, t)
            peindre(B, F + (F - p) * .12, 255); peindre(T, F, g.uniform(150, 178)); peindre(T, p + (F - p) * .62 + VERS * r * .20, g.uniform(196, 222))
    for _ in range(70):   # de petites pousses, isolées : elles se voient partout, comme les cailloux
        c = g.uniform(0, PERIODE, 2); a = vent(c) + g.normal(0, .5); n = g.integers(3, 6)
        for q in range(n): o, l, w = a + (q - (n - 1) / 2) * g.uniform(.30, .48), g.uniform(.055, .12), g.uniform(.011, .017); k = g.uniform(-.4, .4); peindre(B, brin(c, o, l, w, k, .022), 255); peindre(T, brin(c, o, l, w, k, .007) - VERS * .004, 84); peindre(T, brin(c, o, l, w, k), g.uniform(158, 206))
    for _ in range(430):   # des traits dans la poussière, couchés par le vent
        c = g.uniform(0, PERIODE, 2); a, l = vent(c) + g.normal(0, .35), g.uniform(.03, .15); w, k = g.uniform(.007, .012), g.uniform(-.5, .5); peindre(B, brin(c, a, l, w, k, .020), 255); peindre(T, brin(c, a, l, w, k), 104 if g.random() < .62 else 152)   # le rang déborde un peu : réduit, un trait fin perdrait le sien
    moyenne = lambda I: cv2.resize(I, (N, N), interpolation=cv2.INTER_AREA); R = cv2.imread(str(Path(__file__).resolve().parent.parent / "niveau" / "grain.webp"))[..., 2]; k = len(R); R = cv2.resize(np.tile(R, (3, 3)), (3 * N, 3 * N), interpolation=cv2.INTER_CUBIC)[N:2 * N, N:2 * N]
    return np.dstack([R, moyenne(T), moyenne(B)])


if __name__ == "__main__":
    import sys
    I = grain(); Image.fromarray(I).save(sys.argv[1]); print(I.mean((0, 1)), I.std((0, 1)))
