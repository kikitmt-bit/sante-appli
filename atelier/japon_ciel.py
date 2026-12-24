"""Le parcours japonais, le ciel : le bleu, les grands nuages d'été, la grande montagne, et ce que l'eau en reflète. Des images toutes faites (colonne : l'azimut, 0 = l'est, vers le nord ; première ligne en bas)."""
import cv2, numpy as np
from scipy.ndimage import gaussian_filter
import japon_pays as J
from japon_pays import liss

v3 = lambda *c: np.array(c, float); SAZ, SEL = np.degrees(J.AZ), np.degrees(J.EL); MONT = np.array([-5630., -14820.])   # où est la grande montagne (mètres locaux) ; elle est inventée
CLAIR, OMBRE, BAS = v3(255, 252, 244), v3(196, 214, 236), v3(226, 236, 240)


def fond():
    """2048 × 512, de -6 à 70 degrés"""
    e = np.linspace(-6, 70, 512)[:, None]; a = (np.arange(2048) + .5) / 2048 * 360; H = [(-6, (214, 232, 236)), (0, (206, 229, 239)), (5, (182, 219, 242)), (12, (142, 199, 242)), (22, (98, 170, 234)), (36, (62, 138, 219)), (52, (44, 112, 199)), (70, (34, 92, 178))]
    C = np.stack([np.interp(e[:, 0], [k for k, _ in H], [c[i] for _, c in H]) for i in range(3)], 1)[:, None] * np.ones((1, 2048, 1)); d = np.radians((a - SAZ + 180) % 360 - 180); g = np.cos(np.radians(e)) * np.cos(np.radians(SEL)) * np.cos(d) + np.sin(np.radians(e)) * np.sin(np.radians(SEL)); l = np.clip(g, 0, 1) ** 9 * .42; C = C * (1 - l[..., None]) + v3(255, 246, 222) * l[..., None]
    # de longs voiles d'altitude, étirés
    h = np.random.default_rng(8); V = np.zeros((512, 2048)); X = a[None]
    for i in range(9):
        a0, e0, l0, w0 = h.uniform(0, 360), h.uniform(28, 56), h.uniform(22, 46), h.uniform(1.2, 3.4); q = (X - a0 + 180) % 360 - 180; ligne = e0 + 5 * np.sin(q * .045 + i) + q * h.uniform(-.09, .09); n = J.bruit(q * 1. + 200, (e - ligne) * 7 + 90 + i * 40, 9, 60 + i, 4); V = np.maximum(V, np.exp(-((e - ligne) / w0) ** 2) * liss(l0, l0 * .3, np.abs(q)) * liss(-.12, .30, n))
    return np.clip(C * (1 - .55 * V[..., None]) + v3(250, 253, 255) * .55 * V[..., None], 0, 255)


def cumulus(I, A, az, bas, larg, haut, graine, k=24., loin=0.):
    """un grand nuage : des centaines de boules éclairées par le soleil. az, bas, larg, haut en degrés ; k : points par degré ; loin : fondu dans l'air (0 à 1)"""
    h = np.random.default_rng(graine); W = I.shape[1]; w, H = int(larg * k * 1.35), int(haut * k * 1.25); Z, N_ = np.full((H, w), -9., "f4"), np.zeros((H, w, 3), "f4"); B = []
    tours = [(0., 1., .36)] + [(h.uniform(-.62, .62), h.uniform(.34, .82), h.uniform(.14, .28)) for _ in range(6)]
    for x0, y0, l in tours:
        for i in range(int(90 * l / .3)): t = h.random() ** .8; r = l * (.62 - .34 * t) * h.uniform(.55, 1.05); B.append((x0 * (1 - .15 * t) + h.normal(0, l * (.62 - .36 * t)), t * y0 * .92, r * h.uniform(.55, 1.), h.uniform(-1, 1) * l))
    for x, y, r, z in B:
        cx, cy, R = (x * larg / 2) * k + w / 2, y * haut * k, r * haut * k * .42; x0, x1, y0, y1 = max(0, int(cx - R)), min(w, int(cx + R) + 1), max(0, int(cy - R)), min(H, int(cy + R) + 1)
        if x1 <= x0 or y1 <= y0: continue
        u, v = (np.arange(x0, x1) - cx)[None] / R, (np.arange(y0, y1) - cy)[:, None] / R; q = 1 - u * u - v * v; zz = z * haut * k * .5 + R * np.sqrt(np.maximum(q, 0)); c = Z[y0:y1, x0:x1]; m = (q > 0) & (zz > c); c[m] = zz[m]; n = N_[y0:y1, x0:x1]; n[m] = np.stack(np.broadcast_arrays(u, v, np.sqrt(np.maximum(q, 0))), -1)[m]
    a = (Z > -8).astype("f4"); a = cv2.GaussianBlur(a, (0, 0), 1.1); f = lambda s: cv2.GaussianBlur(N_, (0, 0), s) / np.maximum(cv2.GaussianBlur((Z > -8).astype("f4"), (0, 0), s), .05)[..., None]; n = .5 * f(1.2) + .30 * f(5) + .5 * f(16); n /= np.maximum(np.linalg.norm(n, axis=2, keepdims=True), 1e-3)
    d = np.radians((az - SAZ + 180) % 360 - 180); L = v3(np.sin(d) * .8, .62, -.25 + .55 * (np.cos(d) < .2)); L /= np.linalg.norm(L); l = n @ L; y = (np.arange(H) / (haut * k))[:, None]; l = l + .30 * (y - .35); s = liss(-.42, .10, l); s = .55 * s + .45 * liss(-.02, .24, l)   # deux paliers doux, comme peints
    C = OMBRE + (CLAIR - OMBRE) * s[..., None]; b = liss(.30, .0, y)[..., None]; C = C * (1 - .72 * b) + BAS * .72 * b; C = C * (1 - loin) + v3(214, 231, 240) * loin; a = a * liss(-.0, .11, y) * (1 - .25 * loin)
    c0 = int((az % 360) / 360 * W - w / 2); r0 = int(bas * k); r1 = min(I.shape[0], r0 + H); i = np.arange(c0, c0 + w) % W; a = a[: r1 - r0, :, None]; I[r0:r1, i] = I[r0:r1, i] * (1 - a) + C[: r1 - r0] * a; A[r0:r1, i] = 1 - (1 - A[r0:r1, i]) * (1 - a[..., 0])


def nuages():
    """4096 × 768, de 0 à 42 degrés, en couleur et en transparence. Le plus beau est posé là où la route le regarde : au portail, il monte derrière les cèdres"""
    k = 4096 / 360; k2 = 2.; I, A = np.zeros((int(42 * k * k2), int(4096 * k2), 3), "f4") + 240, np.zeros((int(42 * k * k2), int(4096 * k2)), "f4"); h = np.random.default_rng(4)
    cap = np.degrees(np.arctan2(*J.TA[J.PO - 30][::-1])) % 360
    for i in range(34): cumulus(I, A, h.uniform(0, 360), h.uniform(1.2, 4), h.uniform(12, 26), h.uniform(3, 6.5), 100 + i, k * k2, h.uniform(.35, .7))   # la rangée du fond
    for az, b, l, H, g in ((cap - 2, 6, 34, 27, 1), (cap + 46, 4, 38, 17, 2), (cap + 86, 5, 26, 10, 3), (cap - 62, 5, 40, 24, 4), (cap - 118, 4, 34, 19, 5), (cap + 128, 6, 40, 25, 6), (cap - 158, 5, 30, 15, 7)): cumulus(I, A, az, b, l, H, g, k * k2, .06)
    sz = (4096, 768); a = cv2.resize(A, sz, interpolation=cv2.INTER_AREA); c = cv2.resize(I, sz, interpolation=cv2.INTER_AREA); return np.dstack([np.clip(c, 0, 255), np.clip(a, 0, 1) * 255])


def montagne():
    """la grande montagne, 2048 × 512 : elle couvre 80 degrés de large et 14 de haut. Un cône aux flancs creux, le haut de neige, des ravins ; bleue, et de plus en plus claire vers le bas"""
    W, H = 2048, 512; x = (np.arange(W) + .5) / W * 80 - 40; y = (np.arange(H) + .5) / H * 14; b = lambda f, g, o=4: J.bruit(x * f + 300, x * 0 + g * 7.3, 1, 70 + g, o)
    a = np.abs(x + .3); s = 11.2 * (1.10 * np.exp(-(a / 9.6) ** .92) * .86 + .14 * np.exp(-(a / 26) ** 2)); s = np.minimum(s, 10.35 + .16 * np.sin(x * 2.2) + .22 * b(1.6, 1)) + .16 * b(2.2, 2) * liss(1.2, 5, a) + .04 * b(9, 3); X, Y = np.meshgrid(x, y); S = s[None]; dedans = np.clip((S - Y) / .035 + .5, 0, 1)
    t = np.clip(Y / np.maximum(S, .1), 0, 1); q = (X + .3) / np.maximum(.35, (10.6 - Y)); ravin = J.bruit(q * 7 + 50, Y * .12 + 40, 1, 81, 4); fin = J.bruit(q * 26 + 80, Y * .7 + 20, 1, 82, 3); cote = np.clip(-q * .55 + ravin * 2.4 + fin * .8, -1, 1)   # le soleil vient de la gauche
    roche = v3(98, 132, 178) + (v3(142, 172, 206) - v3(98, 132, 178)) * liss(-.6, .7, cote)[..., None]; neige = v3(176, 200, 232) + (v3(255, 252, 246) - v3(176, 200, 232)) * liss(-.35, .35, cote)[..., None]; lim = 7.35 + 2.1 * ravin + .9 * fin - .10 * np.abs(X); n = liss(-.14, .14, Y - lim)[..., None]; C = roche * (1 - n) + neige * n
    air = (.24 + .66 * liss(6.5, 0., Y))[..., None]; C = C * (1 - air) + v3(190, 216, 236) * air; return np.dstack([np.clip(C, 0, 255), dedans * 255])


def forets():
    """la canopée vue d'en haut, 1024 × 1024, 128 m de côté, répétée : des cimes éclairées, à peine colorées ; multipliée par la couleur du versant (128 = rien)"""
    n = 1024; h = np.random.default_rng(6); Z = np.full((n, n), 0., "f4"); T = np.zeros((n, n), "f4"); m = 8.; s = J.SOLEIL
    for i in np.argsort(h.random(1500)):
        cx, cy, r, z = h.uniform(0, n), h.uniform(0, n), h.uniform(2.4, 4.6) * m, h.uniform(0, 3.4) * m; R = int(r) + 1; i_ = np.arange(int(cx) - R, int(cx) + R + 1); j_ = np.arange(int(cy) - R, int(cy) + R + 1); u, v = (i_ - cx)[None] / r, (j_ - cy)[:, None] / r; a = np.arctan2(v, u); e = np.hypot(u, v) * (1 + .10 * np.sin(5 * a + i) + .06 * np.sin(11 * a + 2 * i)); q = np.sqrt(np.clip(1 - e * e, 0, 1)); zz = z + r * q * 1.1; J_, I_ = np.ix_(j_ % n, i_ % n); c = Z[J_, I_]; k = (e < 1) & (zz > c)
        l = u * s[0] + v * s[1] + q * s[2]; ton = h.uniform(.86, 1.14); Z[J_, I_] = np.where(k, zz, c); T[J_, I_] = np.where(k, (.42 + .95 * np.clip(l, -.3, 1)) * ton * (.62 + .38 * q), T[J_, I_])
    Z = np.pad(Z, 64, mode="wrap"); o = np.ones_like(Z); g = s[:2] / np.hypot(*s[:2]); p = s[2] / np.hypot(*s[:2])
    for d in (6, 12, 20, 30, 42): o *= 1 - .22 * liss(0, 10, np.roll(Z, (-int(round(g[1] * d)), -int(round(g[0] * d))), (0, 1)) - Z - p * d)
    T = T * o[64:-64, 64:-64]; f = np.random.default_rng(2).normal(0, 1, (n, n)).astype("f4"); T = T * (1 + .22 * cv2.GaussianBlur(f, (0, 0), 1.5) * 2.4); T = np.where(T <= 0, .22, T); T = T / T.mean(); return np.clip(np.stack([T * 132 * (.92 + .10 * T), T * 128, T * 118 * (1.10 - .12 * T)], 2), 0, 255)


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
    """huit touffes, 1024 × 512 : herbes hautes, herbe courte, à épis, fleurs blanches, fleurs mauves, roseaux, carex, trèfle ; l'image est claire, la couleur vient du sol"""
    h = np.random.default_rng(9); S = 4; n = 256 * S; O = []
    for k in range(8):
        C, A = np.full((n, n), .7, "f4"), np.zeros((n, n), "f4"); K = np.ones((n, n, 3), "f4"); nb, l0, l1, w, ev = [(46, .62, .96, 8, .55), (60, .34, .6, 8, .8), (40, .6, .95, 6, .45), (44, .42, .72, 8, .7), (44, .42, .74, 8, .7), (26, .8, .98, 11, .22), (54, .5, .8, 6, .95), (70, .25, .45, 9, .9)][k]; tete = []
        for i in range(nb):
            x0 = h.uniform(.16, .84); a = (x0 - .5) * ev * 1.7 + h.normal(0, .14); L = h.uniform(l0, l1) * n * (1 - .35 * abs(x0 - .5)); t = np.linspace(0, 1, 9); cx = x0 * n + np.sin(a) * L * t + a * 70 * t ** 2.4; cy = n - 2 - np.cos(a) * L * t + abs(a) * 46 * t ** 2.6; ww = w * S / 2.4 * (1 - t ** 1.5) + .6; P = np.r_[np.c_[cx - ww, cy], np.c_[cx + ww, cy][::-1]]; ton = np.clip(h.normal(.66, .13), .3, 1)
            q = [np.round(P * 16).astype(np.int32)]; cv2.fillPoly(A, q, 1., cv2.LINE_AA, 4); cv2.fillPoly(C, q, float(ton), cv2.LINE_AA, 4); tete.append((cx[-1], cy[-1]))
        y = 1 - np.arange(n) / n; C = C * (.55 + .75 * np.clip(y * 1.35, 0, 1))[:, None]; K = C[..., None] * v3(1, 1, 1)
        if k in (2, 3, 4):
            for x, yy in tete[:: 1 if k == 2 else 2]:
                for _ in range(9 if k == 2 else 6): r = h.uniform(9, 14); a, b = (h.normal(0, 7), h.uniform(0, 80)) if k == 2 else (h.normal(0, 15), h.normal(0, 13)); c = {2: (1.15, 1.02, .62), 3: (1.9, 1.75, 2.6), 4: (1.5, 1.05, 2.9)}[k]; q = (int((x + a) * 16), int((yy + b) * 16)); cv2.ellipse(K, q, (int(r * 10), int(r * 16)), 0, 0, 360, tuple(float(v) * h.uniform(.8, 1) * .5 for v in c), -1, cv2.LINE_AA, 4); cv2.ellipse(A, q, (int(r * 10), int(r * 16)), 0, 0, 360, 1., -1, cv2.LINE_AA, 4)
        f = lambda q: cv2.GaussianBlur(q, (0, 0), 12); m = (A > .5).astype("f4"); w_ = f(m) + 1e-4; K = np.where(m[..., None] > 0, K, f(K * m[..., None]) / w_[..., None]); O.append(np.dstack([cv2.resize(K, (256, 256), interpolation=cv2.INTER_AREA) * 160, cv2.resize(cv2.GaussianBlur(A, (0, 0), 1.2), (256, 256), interpolation=cv2.INTER_AREA) * 255]))
    return np.clip(np.concatenate([np.concatenate(O[:4], 1), np.concatenate(O[4:], 1)]), 0, 255)


def reflets(ciel, nua, mont):
    """ce que l'eau renvoie : 2048 × 256, de 0 à 45 degrés de haut, tout autour, vu du milieu de chacun des deux lacs (moitié gauche de l'image : lac du bas ; en deux images superposées)"""
    R = []
    for c, eau in (((600., -150.), J.BAS), ((-1900., -900.), J.HAUT)):
        W, H = 2048, 256; az = (np.arange(W) + .5) / W * 360; el = (np.arange(H) + .5) / H * 45; f = ciel[np.round((el + 6) / 76 * 511).astype(int)]; n = nua[np.round(np.clip(el / 42, 0, 1) * 767).astype(int)][:, ::2]; I = f * (1 - n[..., 3:] / 255) + n[..., :3] * n[..., 3:] / 255
        v = MONT - c; am = np.degrees(np.arctan2(v[1], v[0])); X = ((az - am + 180) % 360 - 180); k = np.abs(X) < 39.9; j = np.round((-X[k] + 40) / 80 * 2047).astype(int); m = mont[np.clip(np.round(el / 14 * 511).astype(int), 0, 511)][:, j]; m[el > 13.9] = 0; I[:, k] = I[:, k] * (1 - m[..., 3:] / 255) + m[..., :3] * m[..., 3:] / 255
        r = np.geomspace(60, 9000, 90); a = np.radians(az)[:, None]; x, y = c[0] + np.cos(a) * r, c[1] + np.sin(a) * r; e, _ = J.eau_ici(x, y); z = np.where(e > 0, eau, J.sol(x, y) + 9 * (e < -4)); t = np.degrees(np.arctan2(z - eau, r)); mx = np.maximum.accumulate(t, 1)
        for q in range(89, 0, -1):   # du plus loin au plus proche : chaque crête, dans son air
            devant = el[:, None] < mx[:, q][None]; l = 1 - np.exp(-r[q] * .00062); cc = v3(66, 110, 70) * (1 - l) + v3(150, 190, 210) * l; vis = t[:, q] >= mx[:, q] - 1e-6; I[devant & vis[None]] = cc
        R.append(I)
    return np.concatenate(R)
