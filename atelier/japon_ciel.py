"""Le parcours japonais, le ciel : le bleu, les grands nuages d'été, la grande montagne, et ce que l'eau en reflète. Des images toutes faites (colonne : l'azimut, 0 = l'est, vers le nord ; première ligne en bas)."""
import cv2, numpy as np
from concurrent.futures import ProcessPoolExecutor
from scipy.ndimage import gaussian_filter
import japon_pays as J
from japon_pays import liss

v3 = lambda *c: np.array(c, float); SAZ, SEL = np.degrees(J.AZ), np.degrees(J.EL); MONT = np.array([-5630., -14820.])   # où est la grande montagne (mètres locaux) ; elle est inventée
CLAIR, OMBRE, BAS = v3(255, 252, 244), v3(196, 214, 236), v3(226, 236, 240)


def fond():
    """2048 × 512, de -6 à 70 degrés"""
    e = np.linspace(-6, 70, 512)[:, None]; a = (np.arange(2048) + .5) / 2048 * 360; H = [(-6, (206, 228, 236)), (0, (194, 223, 238)), (4, (166, 211, 241)), (9, (130, 192, 241)), (16, (92, 166, 233)), (28, (58, 135, 218)), (46, (44, 112, 199)), (70, (34, 92, 178))]
    C = np.stack([np.interp(e[:, 0], [k for k, _ in H], [c[i] for _, c in H]) for i in range(3)], 1)[:, None] * np.ones((1, 2048, 1)); d = np.radians((a - SAZ + 180) % 360 - 180); g = np.cos(np.radians(e)) * np.cos(np.radians(SEL)) * np.cos(d) + np.sin(np.radians(e)) * np.sin(np.radians(SEL)); l = np.clip(g, 0, 1) ** 9 * .42; C = C * (1 - l[..., None]) + v3(255, 246, 222) * l[..., None]
    # de longs voiles d'altitude, étirés
    h = np.random.default_rng(8); V = np.zeros((512, 2048)); X = a[None]
    for i in range(9):
        a0, e0, l0, w0 = h.uniform(0, 360), h.uniform(28, 56), h.uniform(22, 46), h.uniform(1.2, 3.4); q = (X - a0 + 180) % 360 - 180; ligne = e0 + 5 * np.sin(q * .045 + i) + q * h.uniform(-.09, .09); n = J.bruit(q * 1. + 200, (e - ligne) * 7 + 90 + i * 40, 9, 60 + i, 4); V = np.maximum(V, np.exp(-((e - ligne) / w0) ** 2) * liss(l0, l0 * .3, np.abs(q)) * liss(-.12, .30, n))
    W_ = np.zeros((512, 2048))   # et de fines traînées, plus bas : des cheveux d'ange, un peu courbés, tout autour
    for i in range(26):
        a0, e0, l0, w0 = h.uniform(0, 360), h.uniform(13, 34), h.uniform(9, 22), h.uniform(.25, .75); q = (X - a0 + 180) % 360 - 180; ligne = e0 + .012 * q * q * (-1) ** i * .5 + q * h.uniform(.05, .24); n = J.bruit(q * 1.5 + 300, (e - ligne) * 16 + 130 + i * 40, 9, 40 + i % 9, 4); W_ = np.maximum(W_, np.exp(-((e - ligne) / (w0 * (1 + .06 * np.abs(q)))) ** 2) * liss(l0, l0 * .15, np.abs(q)) * liss(-.20, .26, n) * h.uniform(.35, .8))
    V = 1 - (1 - .55 * V) * (1 - .62 * W_); return np.clip(C * (1 - V[..., None]) + v3(250, 253, 255) * V[..., None], 0, 255)


def nuage(I, A, az, bas, larg, haut, n, gros, graine, loin=0.):
    """un grand nuage : n boules aux bords déchiquetés, posées du haut vers le bas. az, bas, larg (demi-largeur), haut, gros (rayon d'une boule) en degrés ; loin : fondu dans l'air (0 à 1)"""
    rn = np.random.default_rng(graine); H, W = A.shape; k = W / 360; B = []; soleil = np.radians((SAZ - az + 180) % 360 - 180); cote = -np.sin(soleil) * .66   # l'azimut croît vers la gauche de celui qui regarde
    for i in range(n): t = np.clip(rn.normal(0, .42), -1, 1); top = (1 - t * t) ** .7 * (.55 + .45 * np.sin(t * 5 + graine * 1.7) ** 2); v = rn.random() ** .8 * top; B.append((t * larg, bas + v * haut, gros * (.55 + .75 * rn.random()) * (1.15 - .5 * v) * (1 - .45 * abs(t)), v))
    B.sort(key=lambda b: -b[1] + rn.normal(0, 1.))
    for a, e, r, v in B:
        m = r * 1.35; i = np.arange(int((az + a - m) * k), int((az + a + m) * k) + 1); j = np.arange(max(0, int((e - m) * k)), min(H, int((e + m) * k) + 1))
        if not len(j): continue
        X, Y = np.meshgrid(i / k, j / k); U, V = (X - az - a) / r, (Y - e) / r; nz, nz2 = J.bruit(X * .28 + a * .15 + 500, Y * .35 + 50, 1, 60 + graine % 5, 5) * 1.25, J.bruit(X * 1.05 + 500, Y * 1.05 + 50, 1, 66, 3) * 1.25
        d = np.sqrt(U * U + (V * 1.12) ** 2) + nz * .95 + nz2 * .22; al = liss(1.02, .86, d) * liss(-.95, -.05, V + nz * .6 + v * 1.2); w = np.sqrt(np.clip(1 - d * d, 0, 1)); li = -cote * U + .70 * V + .22 * w + nz * 1.2 + nz2 * .5
        c = v3(160, 190, 228) + (v3(214, 229, 245) - v3(160, 190, 228)) * liss(-.70, .0, li + v * .5)[..., None]; c = c + (CLAIR - c) * liss(-.12, .46, li + v * .42 - .16)[..., None]; c = c + (v3(224, 235, 243) - c) * (liss(9, 0, Y) * .45 + loin * (1 - liss(9, 0, Y) * .45))[..., None]
        ii = i % W; q = al * (.97 - .3 * loin); J_, I_ = np.ix_(j, ii); I[J_, I_] = I[J_, I_] * (1 - q[..., None]) + c * q[..., None]; A[J_, I_] = 1 - (1 - A[J_, I_]) * (1 - q)


def _moitie(m):
    """4096 × 1024, de 0 à 32 degrés, en couleur et en transparence, en deux rangées : l'azimut de 0 à 180 degrés en bas, de 180 à 360 au-dessus (deux fois plus fin que d'un seul tenant). Entre deux grands nuages, du bleu"""
    W, H = 8192, 728; I, A = np.zeros((H, W, 3), "f4") + 236, np.zeros((H, W), "f4"); h = np.random.default_rng(4); cap = np.degrees(np.arctan2(*J.TA[J.PO - 30][::-1])) % 360
    ici = lambda az, l: np.abs((az - 90 - 180 * m + 180) % 360 - 180) < 94 + l   # ce nuage touche-t-il cette moitié ?
    for i in range(24):
        q = (h.uniform(0, 360), h.uniform(.6, 2.2), h.uniform(4, 9), h.uniform(1.2, 3.), 26, h.uniform(.8, 1.4), 100 + i, h.uniform(.35, .7)); ici(q[0], q[2] + 3) and nuage(I, A, *q)   # la rangée du fond
    # azimut, bas, demi-largeur, hauteur, boules, grosseur
    for i, q in enumerate(((cap - 9, 5, 9, 19, 125, 2.8), (cap + 47, 5, 10, 13, 100, 2.5), (cap + 31, 3.6, 5, 3.6, 40, 1.2), (cap + 78, 4, 8, 7, 62, 1.9), (cap - 42, 4, 9, 11, 88, 2.3), (cap - 64, 3.6, 6, 4.5, 44, 1.4), (cap - 92, 4, 11, 18, 125, 2.9), (cap - 128, 4, 8, 7, 62, 1.9), (cap + 111, 4, 11, 16, 118, 2.8), (cap + 137, 3.6, 6, 4.5, 44, 1.4), (cap + 161, 4, 10, 14, 105, 2.6), (cap - 156, 4, 7, 6, 52, 1.6))): ici(q[0], q[2] + 5) and nuage(I, A, *q, 11 + i)
    nb, et, st, _ = cv2.connectedComponentsWithStats((A > .30).astype('u1')); petit = np.isin(et, np.flatnonzero(st[:, 4] < 3200)); A = A * (1 - cv2.GaussianBlur(cv2.dilate(petit.astype('f4') * (et > 0), np.ones((15, 15))), (0, 0), 3))   # pas de petites boules détachées
    a = m * 4096; return np.clip(np.dstack([cv2.resize(I[:, a:a + 4096], (4096, 512), interpolation=cv2.INTER_AREA), cv2.resize(A[:, a:a + 4096], (4096, 512), interpolation=cv2.INTER_AREA) * 255]), 0, 255)
def nuages():
    with ProcessPoolExecutor(2) as E: return np.concatenate(list(E.map(_moitie, (0, 1))))


def montagne():
    """la grande montagne, 2048 × 512 : elle couvre 80 degrés de large et 14 de haut. Un cône aux flancs creux, le haut de neige, des ravins ; bleue, et de plus en plus claire vers le bas"""
    W, H = 2048, 512; x = (np.arange(W) + .5) / W * 80 - 40; y = (np.arange(H) + .5) / H * 14; b = lambda f, g, o=4: J.bruit(x * f + 300, x * 0 + g * 7.3, 1, 70 + g, o)
    a = np.abs(x + .3); s = 11.2 * (1.10 * np.exp(-(a / 9.6) ** .92) * .86 + .14 * np.exp(-(a / 26) ** 2)); s = np.minimum(s, 10.35 + .16 * np.sin(x * 2.2) + .22 * b(1.6, 1)) + .16 * b(2.2, 2) * liss(1.2, 5, a) + .04 * b(9, 3); X, Y = np.meshgrid(x, y); S = s[None]; dedans = np.clip((S - Y) / .035 + .5, 0, 1)
    t = np.clip(Y / np.maximum(S, .1), 0, 1); q = (X + .3) / np.maximum(.35, (10.6 - Y)); ravin = J.bruit(q * 7 + 50, Y * .12 + 40, 1, 81, 4); fin = J.bruit(q * 26 + 80, Y * .7 + 20, 1, 82, 3); cote = np.clip(-q * .55 + ravin * 2.4 + fin * .8, -1, 1)   # le soleil vient de la gauche
    roche = v3(98, 132, 178) + (v3(142, 172, 206) - v3(98, 132, 178)) * liss(-.6, .7, cote)[..., None]; neige = v3(176, 200, 232) + (v3(255, 252, 246) - v3(176, 200, 232)) * liss(-.35, .35, cote)[..., None]; lim = 7.35 + 2.1 * ravin + .9 * fin - .10 * np.abs(X); n = liss(-.14, .14, Y - lim)[..., None]; C = roche * (1 - n) + neige * n
    air = (.24 + .66 * liss(6.5, 0., Y))[..., None]; C = C * (1 - air) + v3(190, 216, 236) * air; return np.dstack([np.clip(C, 0, 255), dedans * 255])


def forets():
    """la canopée vue d'en haut, 1024 × 1024, 128 m de côté, répétée : des cimes en touches de feuilles, vertes et chaudes au soleil, bleutées à l'ombre ; multipliée par la couleur du versant (128 = rien)"""
    n = 1024; h = np.random.default_rng(6); Z = np.zeros((n, n), "f4"); L = np.full((n, n), -.6, "f4"); K = np.ones((n, n), "f4"); m = 8.; s = J.SOLEIL; f = h.normal(0, 1, (n, n)).astype("f4"); fl = lambda k: (lambda q: q / q.std())(cv2.GaussianBlur(np.pad(f, 64, mode="wrap"), (0, 0), k)[64:-64, 64:-64]); f1, f2 = fl(1.5), fl(3.6)
    for i in np.argsort(h.random(1300)):
        cx, cy, r, z = h.uniform(0, n), h.uniform(0, n), h.uniform(2.6, 5.6) * m, h.uniform(0, 3.6) * m; R = int(r * 1.25) + 1; i_ = np.arange(int(cx) - R, int(cx) + R + 1); j_ = np.arange(int(cy) - R, int(cy) + R + 1); J_, I_ = np.ix_(j_ % n, i_ % n); u, v = (i_ - cx)[None] / r, (j_ - cy)[:, None] / r
        e = np.hypot(u, v) * (1 + .11 * f2[J_, I_] + .05 * f1[J_, I_]); q = np.sqrt(np.clip(1 - e * e, 0, 1)); zz = z + r * q * 1.05 + 2.2 * f2[J_, I_]; c = Z[J_, I_]; k = (e < 1) & (zz > c); Z[J_, I_] = np.where(k, zz, c); L[J_, I_] = np.where(k, u * s[0] + v * s[1] + q * s[2] - .30 * (1 - q), L[J_, I_]); K[J_, I_] = np.where(k, h.uniform(.84, 1.16), K[J_, I_])
    Z = np.pad(Z, 64, mode="wrap"); o = np.ones_like(Z); g = s[:2] / np.hypot(*s[:2]); p = s[2] / np.hypot(*s[:2])
    for d in (6, 12, 20, 30): o *= 1 - .30 * liss(0, 12, np.roll(Z, (-int(round(g[1] * d)), -int(round(g[0] * d))), (0, 1)) - Z - p * d)
    l = L * .9 + .22 * f1 + .20 * f2; t = liss(.02, .62, l) * (.35 + .65 * o[64:-64, 64:-64]); t2 = liss(.55, 1.0, l) * o[64:-64, 64:-64]; a, b, c = np.array([.52, .64, .80]), np.array([1.10, 1.08, .92]), np.array([1.62, 1.42, .86]); T = a + (b - a) * t[..., None] + (c - b) * t2[..., None] * .8; T *= K[..., None]; return np.clip(128 * T / T[..., 1].mean(), 0, 255)


def rides():
    """les pentes de l'eau, 512 × 512, répétées : rouge, vers l'est ; vert, vers le nord"""
    h = np.random.default_rng(7); n = 512; g = np.arange(n) / n * 2 * np.pi; X, Y = np.meshgrid(g, g); a = b = 0
    for _ in range(90): kx, ky = h.integers(-9, 10), h.integers(4, 26); k = np.hypot(kx, ky); p = np.sin(kx * X + ky * Y + h.uniform(0, 6.283)) / k ** .55; a, b = a + p * kx / k, b + p * ky / k
    return np.dstack([np.clip(128 + 46 * q / q.std(), 0, 255) for q in (a, b)] + [np.zeros((n, n))])


def grain():
    """le détail du sol, 1024 × 1024, 8 m de côté, répété : rouge, le goudron (gravillons, fissures, reprises) ; vert, l'herbe et la terre"""
    n = 1024; h = np.random.default_rng(3); f = lambda s: (lambda q: q / q.std())(gaussian_filter(h.normal(0, 1, (n, n)), s, mode="wrap")); G = .5 + .035 * f(.7) + .03 * f(2.2) + .035 * f(14) + .03 * f(50); F = np.zeros((n * 3, n * 3), "f4")
    for i in range(7):
        x, y, w = h.uniform(n, 2 * n), h.uniform(n, 2 * n), h.uniform(0, 6.283); L = [(x, y)]
        for _ in range(int(h.uniform(14, 34))): w += h.normal(0, .5); x, y = x + np.cos(w) * 13, y + np.sin(w) * 13; L.append((x, y)); (h.random() < .09) and L.extend([(x + np.cos(w + 1) * 30, y + np.sin(w + 1) * 30), (x, y)])
        for a in (-n, 0, n):
            for b in (-n, 0, n): cv2.polylines(F, [np.round((np.array(L) + [a, b]) * 16).astype(np.int32)], False, 1., 3 if i < 3 else 2, cv2.LINE_AA, 4)
    F = F[n:2 * n, n:2 * n]; G = G - .30 * cv2.GaussianBlur(F, (0, 0), .8); V = np.zeros((n, n), "f4") + .42
    for i in range(5200):
        x, y, w, l = h.uniform(0, n), h.uniform(0, n), -np.pi / 2 + h.normal(0, .55), h.uniform(14, 40); P = np.array([(x - 2, y), (x + np.cos(w) * l, y + np.sin(w) * l), (x + 2, y)]); t = float(np.clip(h.normal(.55, .2), .1, 1))
        for a in (0, -n if x > n / 2 else n):
            for b in (0, -n if y > n / 2 else n): cv2.fillPoly(V, [np.round((P + [a, b]) * 16).astype(np.int32)], t, cv2.LINE_AA, 4)
    return np.dstack([np.clip(q, 0, 1) * 255 for q in (G, V / V.mean() * .5, np.zeros((n, n)))])


def touffes():
    """huit touffes, 1024 × 512 : herbes hautes, herbe courte, à épis, fleurs blanches, fleurs mauves, roseaux, carex, trèfle ; l'image est claire, la couleur vient du sol, sauf les fleurs, qui ont la leur"""
    h = np.random.default_rng(9); S = 4; n = 256 * S; O = []
    for k in range(8):
        C, A = np.full((n, n), .7, "f4"), np.zeros((n, n), "f4"); K = np.ones((n, n, 3), "f4"); nb, l0, l1, w, ev = [(46, .62, .96, 8, .55), (60, .34, .6, 8, .8), (40, .6, .95, 6, .45), (44, .42, .72, 8, .7), (44, .42, .74, 8, .7), (26, .8, .98, 11, .22), (54, .5, .8, 6, .95), (70, .25, .45, 9, .9)][k]; tete = []
        for i in range(nb):
            x0 = h.uniform(.16, .84); a = (x0 - .5) * ev * 1.7 + h.normal(0, .14); L = h.uniform(l0, l1) * n * (1 - .35 * abs(x0 - .5)); t = np.linspace(0, 1, 9); pied = n - 2 - h.uniform(0, .11) * n * (.35 + 1.3 * abs(x0 - .5)); cx = x0 * n + np.sin(a) * L * t + a * 70 * t ** 2.4; cy = pied - np.cos(a) * L * t + abs(a) * 46 * t ** 2.6; ww = w * S / 2.4 * (1 - t ** 1.5) * np.clip(.25 + t * 5, 0, 1) + .6; P = np.r_[np.c_[cx - ww, cy], np.c_[cx + ww, cy][::-1]]; ton = np.clip(h.normal(.66, .13), .3, 1)
            q = [np.round(P * 16).astype(np.int32)]; cv2.fillPoly(A, q, 1., cv2.LINE_AA, 4); cv2.fillPoly(C, q, float(ton), cv2.LINE_AA, 4); tete.append((cx[-1], cy[-1]))
        y = 1 - np.arange(n) / n; C = C * (.86 + .50 * np.clip(y * 1.35, 0, 1))[:, None]; K = C[..., None] * v3(1, 1, 1) if k not in (3, 4) else C[..., None] * v3(.80, 1.02, .42)   # les fleurs : tiges vertes
        ovale = lambda q, r, r2, c: [cv2.ellipse(I_, (int(q[0] * 16), int(q[1] * 16)), (int(r * 16), int(r2 * 16)), 0, 0, 360, v, -1, cv2.LINE_AA, 4) for I_, v in ((K, c), (A, 1.))]
        if k == 2:
            for x, yy in tete:
                for _ in range(9): r = h.uniform(9, 14); ovale((x + h.normal(0, 7), yy + h.uniform(0, 80)), r * .62, r, tuple(v * h.uniform(.8, 1) * .5 for v in (1.15, 1.02, .62)))
        if k in (3, 4):   # des marguerites et des boutons d'or ; des cosmos roses, blancs et pourpres : une corolle un peu penchée, son cœur, un côté à l'ombre
            for j, (x, yy) in enumerate(tete[::2]):
                r = h.uniform(25, 35) if j % 3 else h.uniform(15, 22); x = float(np.clip(x, r + 24, n - r - 24)); c = [(1.56, 1.54, 1.44), (1.56, 1.54, 1.44), (1.58, 1.28, .30)][j % 3] if k == 3 else [(1.58, .84, 1.10), (1.56, 1.40, 1.46), (1.22, .36, .74), (1.58, 1.06, 1.26)][j % 4]; ovale((x, yy + r * .14), r, r * .66, tuple(v * .78 for v in c)); ovale((x - r * .06, yy - r * .04), r * .92, r * .56, c); ovale((x, yy - r * .02), r * .30, r * .20, (1.5, 1.14, .24))
        f = lambda q: cv2.GaussianBlur(q, (0, 0), 12); m = (A > .5).astype("f4"); w_ = f(m) + 1e-4; K = np.where(m[..., None] > 0, K, f(K * m[..., None]) / w_[..., None]); O.append(np.dstack([cv2.resize(K, (256, 256), interpolation=cv2.INTER_AREA) * 160, cv2.resize(cv2.GaussianBlur(A, (0, 0), 1.2), (256, 256), interpolation=cv2.INTER_AREA) * 255]))
    return np.clip(np.concatenate([np.concatenate(O[:4], 1), np.concatenate(O[4:], 1)]), 0, 255)


def reflets(ciel, nua, mont):
    """ce que l'eau renvoie : 2048 × 256, de 0 à 45 degrés de haut, tout autour, vu du milieu de chacun des deux lacs (moitié gauche de l'image : lac du bas ; en deux images superposées)"""
    R = []
    for c, eau in (((600., -150.), J.BAS), ((-1900., -900.), J.HAUT)):
        W, H = 2048, 256; az = (np.arange(W) + .5) / W * 360; el = (np.arange(H) + .5) / H * 45; f = ciel[np.round((el + 6) / 76 * 511).astype(int)]; n = nua[np.round(np.clip(el / 32, 0, 1) * 511).astype(int)[:, None] + 512 * (az >= 180), (az % 180 / 180 * 4096).astype(int)]; n = n * (el < 31.5)[:, None, None]; I = f * (1 - n[..., 3:] / 255) + n[..., :3] * n[..., 3:] / 255
        v = MONT - c; am = np.degrees(np.arctan2(v[1], v[0])); X = ((az - am + 180) % 360 - 180); k = np.abs(X) < 39.9; j = np.round((-X[k] + 40) / 80 * 2047).astype(int); m = mont[np.clip(np.round(el / 14 * 511).astype(int), 0, 511)][:, j]; m[el > 13.9] = 0; I[:, k] = I[:, k] * (1 - m[..., 3:] / 255) + m[..., :3] * m[..., 3:] / 255
        r = np.geomspace(60, 9000, 90); a = np.radians(az)[:, None]; x, y = c[0] + np.cos(a) * r, c[1] + np.sin(a) * r; e, _ = J.eau_ici(x, y); z = np.where(e > 0, eau, J.sol(x, y) + 9 * (e < -4)); t = np.degrees(np.arctan2(z - eau, r)); mx = np.maximum.accumulate(t, 1)
        for q in range(89, 0, -1):   # du plus loin au plus proche : chaque crête, dans son air
            devant = el[:, None] < mx[:, q][None]; l = 1 - np.exp(-r[q] * .00062); cc = v3(66, 110, 70) * (1 - l) + v3(150, 190, 210) * l; vis = t[:, q] >= mx[:, q] - 1e-6; I[devant & vis[None]] = cc
        R.append(I)
    return np.concatenate(R)
