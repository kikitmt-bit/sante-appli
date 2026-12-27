"""Les images et le lointain de l'île, dessinés par le code : le ciel, les nuages, les rides de la mer, les couches de la falaise, les dalles des ruelles, et les îles d'en face (d'après les vraies hauteurs, grece_iles.npz)."""
import cv2, numpy as np
from scipy import ndimage
from grece_lumiere import HAUT, NUIT, SOIR, SOL, selon
from relief import lisse

V = lambda *c: np.array(c, float); mele = lambda a, b, t: a * (1 - t[..., None]) + b * t[..., None]; AZ = 212 / 360   # le soleil : ouest-sud-ouest
grille = lambda h, l, bas, haut: np.meshgrid((np.arange(l) + .5) / l, bas + (np.arange(h) + .5) / h * (haut - bas))
octets = lambda a: np.clip(np.round(a * 255), 0, 255).astype("u1")


def tuile(n, m, long, large, graine, puissance=1.):
    """un bruit doux qui se répète sans raccord, n lignes, m colonnes : moyenne 0, écart 1 ; long et large : sa taille en points, d'une ligne à l'autre et d'une colonne à l'autre"""
    f, g = np.fft.fftfreq(n)[:, None] * 2 * np.pi, np.fft.fftfreq(m)[None] * 2 * np.pi; q = np.fft.ifft2(np.fft.fft2(np.random.default_rng(graine).standard_normal((n, m))) * np.exp(-.5 * ((f * long) ** 2 + (g * large) ** 2) ** puissance)).real; return q / q.std()


def ciel():
    """de -6 à 70 degrés, la première ligne en bas : bleu franc en haut, presque blanc à l'horizon, doré du côté du soleil. Sans grain, et gardé sans perte : un point de cette image en fait quarante à l'écran, le moindre écart y dessinait une mosaïque"""
    if SOIR: return couchant()
    if NUIT: return nuit()
    u, y = grille(256, 1024, -.1047198, 1.2217); x = ((u - AZ + .5) % 1 - .5) * 6.2832; c = mele(V(.785, .890, .945), V(.545, .770, .925), lisse(-.01, .16, y)); c = mele(c, V(.330, .615, .880), lisse(.08, .52, y)); c = mele(c, V(.175, .455, .785), lisse(.40, 1.2, y))
    q = np.hypot(x * np.cos(y), y - .541); c = c + V(1, .90, .66) * (.34 * np.exp(-q * q * 7) + .16 * np.exp(-q * q * .9) + .30 * np.exp(-np.abs(y) * 8) * np.exp(-x * x * 1.1))[..., None] * (1 - c); return octets(c)


def couchant():
    """le même ciel quand le soleil se couche : l'or autour de lui, le rose tout autour, et, à l'opposé, l'ombre de la Terre qui monte, bleutée, sous une bande rose ; le disque est dessiné par le jeu (ciel.js, « astre »)"""
    u, y = grille(256, 1024, -.1047198, 1.2217); x = ((u - AZ + .5) % 1 - .5) * 6.2832; pres = (.5 + .5 * np.cos(x))   # 1 : vers le soleil
    bas = mele(V(.925, .690, .690), V(1., .735, .470), lisse(.35, .98, pres)); milieu = mele(V(.700, .610, .745), V(.880, .690, .680), lisse(.3, 1., pres)); c = mele(bas, milieu, lisse(.03, .30, y)); c = mele(c, V(.470, .520, .745), lisse(.20, .66, y)); c = mele(c, V(.285, .390, .660), lisse(.52, 1.25, y))
    c = mele(c, V(.565, .575, .735), lisse(.15, .0, y) * lisse(.55, .0, pres) * .72)   # l'ombre de la Terre
    q = np.hypot(x * np.cos(y), y - .1571); c = c + V(1., .80, .46) * (.42 * np.exp(-q * q * 26) + .34 * np.exp(-q * q * 3.2) + .22 * np.exp(-np.abs(y) * 9) * np.exp(-x * x * .9))[..., None] * (1 - c); return octets(c)


def nuit():
    """la nuit claire des îles : bleu profond, jamais noir, plus pâle au ras de la mer ; la lune éclaire le ciel autour d'elle. Ses étoiles sont celles du petit col (ambiances/nuit-etoiles.bin), la lune est dessinée par le jeu"""
    u, y = grille(256, 1024, -.1047198, 1.2217); x = ((u - AZ + .5) % 1 - .5) * 6.2832; c = mele(V(.168, .252, .440), V(.098, .162, .335), lisse(-.02, .26, y)); c = mele(c, V(.050, .090, .220), lisse(.16, .74, y)); c = mele(c, V(.030, .056, .152), lisse(.55, 1.25, y))
    q = np.hypot(x * np.cos(y), y - HAUT); return octets(c + V(.52, .66, .95) * (.22 * np.exp(-q * q * 34) + .13 * np.exp(-q * q * 3.6) + .10 * np.exp(-np.abs(y) * 9) * np.exp(-x * x * .9))[..., None] * (1 - c))


TEINTES = (V(.965, .98, 1.), V(.735, .815, .915), V(.885, .925, .965), V(1., .985, .945)) if not (SOIR or NUIT) else selon(None, (V(1., .800, .715), V(.640, .560, .710), V(.880, .670, .700), V(1., .815, .640)), (V(.340, .430, .620), V(.105, .155, .290), V(.165, .230, .390), V(.360, .450, .640)))   # les traînées ; un nuage : son ombre, le milieu, sa lumière
def nuages():
    """de 0 à 42 degrés : quelques petits nuages ronds, bas sur l'horizon, et de fines traînées au-dessus (jamais plus haut que 24 degrés : elles deviendraient des anneaux). Trois tons, comme ceux du petit col ; la couleur est déjà multipliée par la transparence"""
    H, L = 768, 4096; h = np.random.default_rng(77); C, A = np.zeros((H, L + 800, 3)), np.zeros((H, L + 800)); px = L / 360; py = H / 42
    u, y = np.meshgrid((np.arange(L + 800) + .5) / L * 6.2832, (np.arange(H) + .5) / H * 42)
    t = np.zeros((H, L)); f = np.stack([tuile(H, L, 6, 74, 90 + k) * (.6 ** k) for k in range(3)]).sum(0) + .8 * tuile(H, L, 34, 190, 95); f = f / f.std(); vv = (np.arange(H) + .5)[:, None] / H * 42; k = lisse(.85, 2.1, f) * lisse(9, 13, vv) * lisse(24, 16, vv) * .36; k = np.c_[k, k[:, :800]]; C, A = mele(C, TEINTES[0], k * 0 + 1) * k[..., None], k.copy()   # les traînées
    # (azimut, pied, largeur, hauteur), en degrés : 0 = l'est, 90 = le nord, 180 = l'ouest, 270 = le sud
    for az, pied, l, g in ((18, 2.6, 26, 5.4), (47, 4.4, 15, 3.2), (66, 2.0, 22, 3.6), (96, 5.2, 19, 4.6), (121, 2.2, 28, 4.2), (150, 6.4, 13, 2.9), (236, 3.0, 24, 3.4), (268, 6.8, 15, 3.0), (291, 2.4, 30, 4.8), (322, 5.4, 17, 3.7), (343, 9.0, 12, 2.4)):
        n = int(l * 2.6); s = h.uniform(-1, 1, n); haut = (1 - np.abs(s) ** 1.7) ** .8 * (.72 + .28 * np.sin(s * 5.1 + az)); r = (.16 + .20 * haut * h.uniform(.55, 1.15, n)) * g; cx = az + s * l / 2 * .92; cy = pied + haut * g * h.uniform(.15, .8, n)   # des boules, plus grosses au milieu
        i0, i1 = int((az - l * .62) % 360 * px), 0; W = int(l * 1.24 * px); x0 = az - l * .62; j0, j1 = max(0, int((pied - 1) * py)), min(H, int((pied + g * 1.75) * py)); X, Y = np.meshgrid(x0 + (np.arange(W) + .5) / px, (np.arange(j0, j1) + .5) / py); Z = np.full(X.shape, -9.)
        for a, b, q in zip(cx, cy, r): d = 1 - ((X - a) / (q * 1.7)) ** 2 - ((Y - b) / q) ** 2; Z = np.maximum(Z, np.where(d > 0, np.sqrt(np.maximum(d, 0)) * q, d * .4 * q))
        forme = lisse(-.05, .06, Z) * lisse(pied - .25, pied + .35, Y + .22 * np.sin(X * 1.7 + az)); lo = ndimage.gaussian_filter(np.maximum(Z, 0), (3, 3)); gy, gx = np.gradient(lo, 1 / py, 1 / px); cote = np.sign(((az / 360 - AZ + .5) % 1) - .5) * .5; e = .55 * -gy + cote * gx + .55 * (Y - pied) / g + .12 if not SOIR else .30 * gy + cote * 1.7 * gx - .20 * (Y - pied) / g + .40   # éclairé d'en haut et du côté du soleil ; le soir, par dessous
        c = mele(TEINTES[1], TEINTES[2], lisse(.16, .24, e)); c = mele(c, TEINTES[3], lisse(.47, .56, e)); a = forme * .94 * lisse(pied - .4, pied + g * .34, Y) ** .55; w = slice(i0, i0 + W); C[j0:j1, w] = C[j0:j1, w] * (1 - a[..., None]) + c * a[..., None]; A[j0:j1, w] = A[j0:j1, w] * (1 - a) + a
    for M in (C, A): M[:, :800] = np.where((A[:, L:] > A[:, :800])[..., None] if M.ndim == 3 else A[:, L:] > A[:, :800], M[:, L:], M[:, :800])
    return octets(np.dstack([C[:, :L], A[:, :L]]))


def rides():
    """les rides de la mer, 512 points, sans raccord : rouge, les longues ; vert, les courtes ; bleu, les grandes risées du vent"""
    n = 512; f = np.fft.fftfreq(n) * n; X, Y = np.meshgrid(f, f); g = np.random.default_rng(12)
    def une(c, l, ex=1.): r = np.hypot(X, Y * ex); q = np.fft.ifft2(np.fft.fft2(g.standard_normal((n, n))) * np.exp(-.5 * ((r - c) / l) ** 2)).real; return np.clip(127.5 + 36 * q / q.std(), 0, 255)
    return np.stack([une(13, 5, .8), une(11, 5, .75), np.clip(127.5 + 40 * tuile(n, n, 26, 34, 5) + 14 * tuile(n, n, 7, 12, 6), 0, 255)], 2).round().astype("u1")


# les couches de la falaise. De bas en haut : (épaisseur en mètres, couleur). La caldeira : laves noires, scories rouges, cendres, et la pierre ponce claire tout en haut ; le port : du rouge partout
CALDEIRA = [(5, (74, 62, 62)), (4, (96, 72, 66)), (7, (122, 70, 56)), (3, (86, 68, 66)), (6, (148, 88, 66)), (4, (104, 82, 76)), (5, (164, 116, 86)), (3, (92, 74, 72)), (6, (130, 78, 62)), (4, (170, 130, 100)), (5, (112, 90, 82)), (3, (78, 66, 68)), (6, (156, 100, 74)), (5, (184, 146, 112)), (4, (120, 98, 88)), (5, (166, 120, 92)), (3, (96, 80, 78)), (6, (190, 156, 122)), (5, (142, 112, 96)), (5, (192, 162, 130)), (4, (158, 130, 108)), (6, (198, 172, 140)), (6, (206, 184, 154)), (10, (210, 191, 163)), (10, (204, 184, 156))]
PORT = [(3, (92, 58, 54)), (2.5, (128, 64, 50)), (4, (158, 76, 54)), (2, (112, 60, 52)), (3.5, (178, 94, 62)), (2, (138, 70, 54)), (4, (166, 82, 56)), (2.5, (196, 118, 78)), (2, (120, 66, 56)), (4, (182, 98, 66)), (3, (150, 80, 60)), (3, (204, 134, 92)), (4, (172, 96, 68)), (5, (198, 132, 94)), (4, (184, 118, 86)), (6, (208, 154, 114)), (8, (216, 172, 130))]
HAUT_C, HAUT_P, PART = 130., 62., .625   # la hauteur que chaque pile couvre ; où l'image passe de l'une à l'autre
def falaise():
    """1024 points en large (256 m, sans raccord), 2048 en haut : en bas la caldeira, au-dessus le port. Des bandes aux bords irréguliers, chacune ses fines couches, des fissures"""
    L = 1024; S = []
    for pile, haut, n, g in ((CALDEIRA, HAUT_C, int(2048 * PART), 300), (PORT, HAUT_P, 2048 - int(2048 * PART), 400)):
        m = haut / n; y = (np.arange(n) + .5)[:, None] * m; ond = 1.1 * tuile(n, L, 60 / m * .3, 70, g) + .45 * tuile(n, L, 8 / m * .3, 16, g + 1) + .16 * tuile(n, L, 2, 4, g + 2); q = y + ond * (.55 if haut < 100 else .8); b = np.r_[0, np.cumsum([e for e, _ in pile])]; b = b * haut / b[-1]; T = np.array([c for _, c in pile], float) / 255; k = np.clip(np.searchsorted(b, q, "right") - 1, 0, len(T) - 1); C = T[k]; t = (q - b[k]) / (b[k + 1] - b[k])
        fin = np.sin(q * 6.2832 / (.62 if haut < 100 else 1.1) + 1.5 * tuile(n, L, 5, 40, g + 3)); C = C * (1 + .055 * np.sign(fin) * lisse(.1, .5, np.abs(fin)) * (.5 + .5 * np.sin(k * 2.4)))[..., None]   # les fines couches, plus ou moins marquées
        C = C * (1 + .15 * lisse(.80, 1., t) - .20 * lisse(.16, .0, t) + .05 * tuile(n, L, 9, 14, g + 4))[..., None]   # une corniche claire, une ombre dessous
        f = np.abs(tuile(n, L, 26, 3.2, g + 5)) + .35 * np.abs(tuile(n, L, 5, 7, g + 6)); C = C * (1 - .26 * lisse(.12, .03, f) * lisse(-.3, .8, tuile(n, L, 30, 40, g + 7)))[..., None]   # des fissures, debout
        C = C * (1 - .10 * lisse(.4, 1.8, tuile(n, L, 90, 9, g + 8)))[..., None]; S.append(C)   # ce que l'eau a creusé et taché, de haut en bas
    return octets(np.concatenate(S))


def pierres(pts, poids, n, cote, tordu):
    """des pierres plates autour de points (0 à 1, sans raccord), plus ou moins grosses -> la distance au joint, en mètres, et le numéro de la pierre"""
    X, Y = np.meshgrid((np.arange(n) + .5) / n, (np.arange(n) + .5) / n); X, Y = X + tordu * tuile(n, n, 15, 15, 3) + tordu * .3 * tuile(n, n, 5, 5, 5), Y + tordu * tuile(n, n, 15, 15, 4) + tordu * .3 * tuile(n, n, 5, 5, 6); a1, a2, k1 = np.full((n, n), 9.), np.full((n, n), 9.), np.zeros((n, n), int); P1 = np.zeros((n, n, 2)); P2 = np.zeros((n, n, 2))
    for i, ((x, y), w) in enumerate(zip(pts, poids)):
        a, b = (x - X + .5) % 1 - .5, (y - Y + .5) % 1 - .5; d = a * a + b * b - w; m = d < a1; q = ~m & (d < a2); a2 = np.where(m, a1, np.where(q, d, a2)); P2 = np.where(m[..., None], P1, np.where(q[..., None], np.dstack([a, b]), P2)); a1 = np.where(m, d, a1); k1 = np.where(m, i, k1); P1 = np.where(m[..., None], np.dstack([a, b]), P1)
    return (a2 - a1) / 2 / np.maximum(np.linalg.norm(P1 - P2, axis=2), 1e-4) * cote, k1


def dalles():
    """les ruelles : 5 mètres sur 5, sans raccord, 1024 points : des pierres plates de toutes les tailles, chacune son ton, et des joints fins peints à la chaux. Rouge : le ton ; vert : du bleuté au doré"""
    n = 1024; h = np.random.default_rng(21); g = 10; pts = np.array([((i + .5 * (j % 2) + .25 + h.uniform(-.30, .30)) / g, (j + .5 + h.uniform(-.30, .30)) / g) for j in range(g) for i in range(g)]) % 1; bord, k = pierres(pts, h.uniform(0, .0034, len(pts)), n, 5., .0020)
    t, c = h.uniform(-1, 1, len(pts))[k], h.uniform(-1, 1, len(pts))[k]; s = .47 + .075 * t + .022 * tuile(n, n, 6, 6, 9) + .016 * tuile(n, n, 1.4, 1.4, 11) - .07 * lisse(.055, .018, bord); large = .021 + .006 * tuile(n, n, 24, 24, 12); j = lisse(large + .008, large - .006, bord); r = s * (1 - j) + (.80 + .035 * tuile(n, n, 7, 7, 10)) * j
    return octets(np.dstack([ndimage.gaussian_filter(r, .7, mode="wrap"), ndimage.gaussian_filter(.5 + (.30 * c + .06 * tuile(n, n, 20, 20, 13)) * (1 - j), 1., mode="wrap")]))


def quai():
    """le quai : 5 mètres sur 5 : des rangs de grandes dalles taillées, le joint fin et creux"""
    n = 1024; h = np.random.default_rng(5); X, Y = np.meshgrid((np.arange(n) + .5) / n * 5, (np.arange(n) + .5) / n * 5); X, Y = X + .006 * tuile(n, n, 14, 14, 3), Y + .006 * tuile(n, n, 14, 14, 4); rangs = np.cumsum([0, .62, .48, .70, .55, .66, .50, .78, .71]); rangs = rangs / rangs[-1] * 5; q = np.clip(np.searchsorted(rangs, Y % 5, "right") - 1, 0, 7); dy = np.minimum(Y % 5 - rangs[q], rangs[q + 1] - Y % 5); dx, k = np.zeros((n, n)), np.zeros((n, n), int)
    for i in range(8): l = h.uniform(.7, 1.45, 5); l = np.r_[0, np.cumsum(l / l.sum() * 5)]; x = (X + h.uniform(0, 5)) % 5; m = np.clip(np.searchsorted(l, x, "right") - 1, 0, 4); w = q == i; dx = np.where(w, np.minimum(x - l[m], l[m + 1] - x), dx); k = np.where(w, i * 5 + m, k)
    bord = np.minimum(dx, dy); r = 1 / (1 / np.maximum(dx, 1e-3) ** 6 + 1 / np.maximum(dy, 1e-3) ** 6) ** (1 / 6); t, c = h.uniform(-1, 1, 40)[k], h.uniform(-1, 1, 40)[k]; s = .50 + .055 * t + .028 * tuile(n, n, 9, 9, 9) + .016 * tuile(n, n, 1.4, 1.4, 11) + .05 * lisse(.05, .02, r) ; j = lisse(.014, .006, np.minimum(bord, r)); s = s * (1 - j) + .16 * j
    return octets(np.dstack([ndimage.gaussian_filter(s, .7, mode="wrap"), ndimage.gaussian_filter(.5 + .26 * c * (1 - j), 1., mode="wrap")]))


# ---- les îles d'en face ----
# les villages blancs au bord de la caldeira, vus de très loin : de quel côté est l'eau (-1 : à l'ouest), entre quels z, combien de maisons
VILLAGES = ((-1, 2600, 3300, 90), (-1, 4050, 4700, 60), (-1, 4800, 6300, 190), (1, 3300, 3950, 46), (1, 1700, 2050, 14))
def villages(lire, graine=8):
    """des cubes blancs en cascade sur le bord de la falaise -> place, couleur, (u, v, 0, 0), triangles, et le bord : là, le sol lui-même est blanchi ; lire(x, z) : la hauteur"""
    g = np.random.default_rng(graine); P, C, I, bords = [], [], [], []; n = 0
    for eau, z0, z1, combien in VILLAGES:
        z = np.arange(z0, z1 + 1, 20.); x = np.arange(3000., 6200., 12.) if eau < 0 else np.arange(-1200., -4200., -12.); H = lire(x[None] + 0 * z[:, None], z[:, None] + 0 * x[None]); haut = np.maximum.accumulate(H[:, ::-1], 1)[:, ::-1]; k = np.array([np.flatnonzero(h > .86 * h[:min(len(h), i + 60)].max())[0] for h, i in zip(H, (H > 60).argmax(1))]); X = ndimage.gaussian_filter1d(x[k], 1.5); bords.append(np.c_[X, z])
        for _ in range(combien):
            t = g.uniform(z0, z1); part = np.sin(np.pi * (t - z0) / (z1 - z0)) ** .5   # plus serré, plus bas dans la falaise au milieu du village
            if g.random() > part + .15: continue
            d = g.uniform(-60, 70 * part); bx = np.interp(t, z, X) + eau * d; l, p, h = g.uniform(11, 24), g.uniform(10, 17), g.uniform(7, 13); y = float(lire(np.array([bx]), np.array([t]))[0]); v = np.array([800. - bx, 0, 0. - t]); v *= 60 / np.linalg.norm(v); bx, bz = bx + v[0], t + v[2]   # un peu vers nous : jamais mangé par la falaise
            teinte = V(1., .97, .91) if g.random() > .14 else (V(.93, .74, .60), V(.95, .84, .62))[g.integers(0, 2)]; teinte = V(1.85, 1.02, .42) if NUIT and (int(t * 7) + int(d)) % 5 < 2 else teinte   # la nuit, deux maisons sur cinq ont leurs lampes allumées
            a, b, c, e = bx - p / 2, bx + p / 2, bz - l / 2, bz + l / 2; bas, y1 = y - 12, y + h
            for Q, lum in zip(([(a, bas, e), (a, y1, e), (a, y1, c), (a, bas, c)], [(b, bas, c), (b, y1, c), (b, y1, e), (b, bas, e)], [(a, bas, c), (a, y1, c), (b, y1, c), (b, bas, c)], [(a, y1, c), (a, y1, e), (b, y1, e), (b, y1, c)]), (V(1., .985, .95), V(.62, .70, .83), V(.66, .73, .85), V(.95, .93, .88)) if not (SOIR or NUIT) else selon(None, (V(1.06, .84, .62), V(.60, .55, .70), V(.62, .56, .70), V(.74, .63, .70)), (V(.42, .51, .70), V(.21, .27, .45), V(.23, .29, .47), V(.34, .42, .61)))):
                P += Q; C += [teinte * lum] * 4; I += [(n, n + 1, n + 2), (n, n + 2, n + 3)]; n += 4
    return np.array(P), np.array(C), np.zeros((n, 4)), np.array(I), bords


def iles():
    """la caldeira : l'île d'en face, le volcan, le bord qui continue vers la grande ville blanche ; et, au nord, les îles bleues. En triangles, plus serrés près de nous -> positions, couleur du dessus, (u, v, raideur, lumière), triangles"""
    from pathlib import Path
    from scipy.spatial import Delaunay
    import grece_trace, relief
    F = np.load(Path(__file__).resolve().parent / "grece_iles.npz"); P, C, K, I, n = [], [], [], [], 0
    for nom, x0, z0, pas, force in (("caldeira", -9000, -3000, 100., .75), ("nord", -46000, -52000, 500., .8)):
        if nom == "caldeira": A, _, _, p = grece_trace.caldeira()
        else: A = F[nom].astype(float) * force; A = ndimage.zoom(A, 4, order=1, grid_mode=False); p = pas * (F[nom].shape[0] - 1) / (A.shape[0] - 1); A = ndimage.gaussian_filter(A, 1.6)
        X, Z = np.meshgrid(x0 + np.arange(A.shape[1]) * p, z0 + np.arange(A.shape[0]) * p); terre = A > 2.5
        if nom == "caldeira":   # notre pays n'y est pas : il a son propre sol
            terre &= ~((X < relief.GX + relief.GL - 30) & (Z > relief.GZ + 30) & (Z < 640)); terre &= ~((X < 2330 - (Z + 1100) * .5 + 60 * np.sin(Z * .02)) & (Z < 640)); terre &= X < 7200; terre &= ~((X > 5400) & (Z < 1500))
        L = []; lab, m = ndimage.label(terre); aire = ndimage.sum(terre, lab, np.arange(1, m + 1)); terre = np.isin(lab, 1 + np.flatnonzero(aire > (40 if nom == "caldeira" else 60)))
        for c in cv2.findContours(terre.astype("u1"), cv2.RETR_LIST, cv2.CHAIN_APPROX_NONE)[0]:
            c = c[:, 0].astype(float); d = np.hypot(x0 + c[:, 0].mean() * p - 800, z0 + c[:, 1].mean() * p); c = cv2.approxPolyDP(c.astype("f4")[:, None], max(.4, .0007 * d / p), True)[:, 0]; L.append(c)
        Q = np.concatenate(L).astype(float); H = ndimage.gaussian_filter(np.where(terre, A, 0), .6); lire = lambda q: ndimage.map_coordinates(H, [q[:, 1], q[:, 0]], order=1); J, G = np.nonzero(terre[::2, ::2]); E = np.c_[G * 2, J * 2].astype(float); hE = lire(E); dE = np.hypot(X[J * 2, G * 2] - 800, Z[J * 2, G * 2]); tol = np.maximum(4., .0011 * dE)   # un point et demi de l'écran
        if nom == "caldeira":   # le bord des villages, plus finement
            sol = lambda x, z: ndimage.map_coordinates(A, [(z - z0) / p, (x - x0) / p], order=1); vP, vC, vK, vI, bords = villages(sol); B = np.concatenate([np.c_[b[::2, 0] + s * e, b[::2, 1]] for b, s in zip(bords, (v[0] for v in VILLAGES)) for e in (-70, 0, 45, 90)]); Q = np.r_[Q, (B - [x0, z0]) / p]
        for tour in range(26):
            T = Delaunay(Q); hQ = lire(Q); hQ[:sum(map(len, L))] = 0; s = T.find_simplex(E); b = np.einsum("ijk,ik->ij", T.transform[s, :2], E - T.transform[s, 2]); b = np.c_[b, 1 - b.sum(1)]; r = np.abs((hQ[T.simplices[s]] * b).sum(1) - hE) / tol; r[s < 0] = 0; o = np.lexsort((-r, s)); f = o[np.r_[True, s[o][1:] != s[o][:-1]]]; f = f[r[f] > 1]
            if len(f) < 12: break
            Q = np.r_[Q, E[f]]
        t = T.simplices; c = Q[t].mean(1); t = t[ndimage.map_coordinates(terre.astype(float), [c[:, 1], c[:, 0]], order=1) > .5]; h = hQ; W = np.c_[x0 + Q[:, 0] * p, h - 6. * (h <= 0), z0 + Q[:, 1] * p]; gz, gx = np.gradient(ndimage.gaussian_filter(A, 1.2), p); N = np.stack([-gx, np.ones_like(gx), -gz], -1); N /= np.linalg.norm(N, axis=-1, keepdims=True)
        m = np.stack([ndimage.map_coordinates(N[..., i], [Q[:, 1], Q[:, 0]], order=1) for i in range(3)], 1); raide = np.hypot(m[:, 0], m[:, 2]) / np.maximum(m[:, 1], .05); jour = selon(np.clip(m @ SOL, 0, 1) * .74 + .45, np.clip(m @ SOL * 1.25, 0, 1)); sec = V(.70, .62, .46); vert = V(.50, .54, .38); bruit = .5 + .5 * np.sin(W[:, 0] * .0051 + 2 * np.sin(W[:, 2] * .0037)); top = sec + (vert - sec) * (.55 * bruit)[:, None]
        volcan = np.exp(-(((W[:, 0] - 2000) / 1300) ** 2 + ((W[:, 2] - 6400) / 1300) ** 2) ** 2)[:, None] if nom == "caldeira" else 0; top = top * (1 - volcan) + V(.30, .27, .27) * volcan; teinte = top * (jour[:, None] * V(1.06, 1., .92) + (1 - np.minimum(jour, 1))[:, None] * V(.10, .16, .30) if not (SOIR or NUIT) else selon(None, V(.66, .58, .76), V(.21, .27, .46)) + jour[:, None] * selon(None, V(.72, .34, .02), V(.20, .25, .32))); r = lisse(.30, .62, raide) * (1 - .8 * (volcan[:, 0] if nom == "caldeira" else 0)) * (nom == "caldeira")
        if nom == "caldeira": from scipy.spatial import cKDTree; k = lisse(75, 20, cKDTree(np.concatenate(bords)).query(W[:, [0, 2]])[0]) * .75; teinte = teinte + ((V(.93, .90, .85) * np.minimum(jour + .25, 1)[:, None] if not (SOIR or NUIT) else selon(None, V(.70, .60, .70), V(.27, .32, .48)) + selon(None, V(.30, .18, -.10), V(.20, .21, .20)) * jour[:, None]) - teinte) * k[:, None]; r = r * (1 - k)
        P.append(W); C.append(teinte); K.append(np.c_[(W[:, 0] + W[:, 2]) / 900, np.clip(h / 260, 0, .99) * PART, r, jour]); I.append(t + n); n += len(W)
    P, C, K, I = (np.concatenate(v) for v in (P, C, K, I)); q = np.cross(P[I[:, 1]] - P[I[:, 0]], P[I[:, 2]] - P[I[:, 0]])[:, 1]; I = np.where((q < 0)[:, None], I[:, ::-1], I); o = np.argsort(-np.hypot(P[I].mean(1)[:, 0] - 800, P[I].mean(1)[:, 2]))   # du plus loin au plus proche : ciel.js lit la liste à l'envers
    I, P, C, K = np.r_[I[o], vI + n], np.r_[P, vP], np.r_[C, vC], np.r_[K, vK]; o = np.arange(len(I))   # les maisons en dernier : dessinées avant tout le reste
    return P.astype("f4"), np.clip(C, 0, 1).astype("f4"), K.astype("f4"), I[o].astype("u4")
