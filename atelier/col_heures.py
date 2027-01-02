"""Le petit col repeint, les autres heures : le ciel de la brume, du couchant, de la nuit et de la neige, les nuages à leurs couleurs, les étoiles, l'herbe sous la neige. Les sols de chaque heure sont peints avec celui de l'après-midi (col_sol.py, toutes).
Même disposition que col_ciel.py (colonne : l'azimut, 0 = l'est, vers le nord ; première ligne en bas). Tout va dans ambiances-col/ ; la lumière elle-même est dans code/monde/col.js."""
import numpy as np
import col_ciel as C, col_pays as J
from col_pays import liss, v3

SAZ = np.degrees(J.AZ); SOLEIL, LUNE = 8.2, 10.5   # la hauteur, en degrés, du soleil couchant et de la lune : les mêmes que dans code/monde/ambiances.js
# face : le dégradé du ciel, du bas (-6 degrés) vers le haut, du côté du soleil ; dos : à l'opposé ; lueur : la hauteur de l'astre, sa couleur, sa force, sa largeur ; nuages : leurs trois tons du côté du soleil, puis à l'opposé, leur force
CIELS = {
    "brume": dict(face=[(-6, (228, 230, 220)), (1, (229, 231, 221)), (5, (227, 230, 222)), (10, (216, 226, 222)), (17, (194, 215, 221)), (28, (160, 197, 216)), (46, (130, 179, 208)), (70, (108, 162, 198))], lueur=(19, (255, 240, 200), .55, 15), nuages=([(214, 220, 217), (228, 231, 225), (243, 241, 230)],) * 2, force=.5),
    "soir": dict(face=[(-6, (246, 158, 100)), (0, (255, 180, 106)), (3, (255, 164, 98)), (8, (246, 136, 102)), (15, (224, 114, 120)), (24, (174, 96, 136)), (36, (118, 82, 140)), (52, (82, 70, 132)), (70, (62, 58, 118))], dos=[(-6, (150, 118, 148)), (0, (182, 138, 160)), (5, (222, 156, 166)), (11, (196, 146, 176)), (20, (142, 126, 176)), (36, (94, 100, 158)), (70, (60, 72, 130))],
                 lueur=(SOLEIL, (255, 214, 132), .80, 11), nuages=([(128, 78, 120), (214, 114, 108), (255, 196, 126)], [(112, 96, 146), (176, 128, 160), (250, 190, 176)]), force=1),
    "nuit": dict(face=[(-6, (32, 52, 88)), (0, (40, 64, 104)), (5, (30, 50, 88)), (12, (19, 34, 68)), (25, (11, 21, 47)), (45, (6, 13, 33)), (70, (4, 9, 26))], lueur=(LUNE, (96, 132, 190), .42, 9), nuages=([(17, 28, 53), (33, 50, 86), (82, 106, 150)], [(15, 25, 48), (27, 42, 74), (52, 72, 112)]), force=1),
    "neige": dict(face=[(-6, (221, 231, 240)), (0, (221, 232, 241)), (4, (196, 219, 239)), (10, (152, 195, 231)), (20, (106, 165, 218)), (36, (72, 133, 200)), (70, (50, 106, 178))], lueur=(26, (255, 246, 224), .42, 16), nuages=([(178, 193, 217), (218, 228, 241), (252, 252, 253)],) * 2, force=1)}


def _face(a, C_): """0 : vers l'astre ; 1 : à l'opposé"""; return liss(1., -.7, np.cos(np.radians(a - SAZ)))
def _degrade(H, e): return np.stack([np.interp(e, [k for k, _ in H], [c[i] for _, c in H]) for i in range(3)], -1)
def fond(nom):
    """2048 × 512, de -6 à 70 degrés"""
    return fond_en(((np.arange(2048) + .5) / 2048 * 360)[None], np.linspace(-6, 70, 512)[:, None], nom)
def fond_en(a, e, nom):
    Q = CIELS[nom]; t = _face(a, Q)[..., None]; I = _degrade(Q["face"], e) * (1 - t) + _degrade(Q.get("dos", Q["face"]), e) * t
    h, c, f, l = Q["lueur"]; x = ((a - SAZ + 180) % 360 - 180) * np.cos(np.radians(e)); q = np.hypot(x, e - h); g = (f * (.72 * np.exp(-(q / l) ** 2) + .28 * np.exp(-(q / (l * 3)) ** 2)))[..., None]; I = I * (1 - g) + v3(*c) * g; h_ = np.random.default_rng(8)
    if nom in ("soir", "neige"):   # de fines traînées, très haut : roses le soir
        W = np.zeros((512, 2048))
        for i in range(26): a0, e0, l0, w0 = h_.uniform(0, 360), h_.uniform(12, 40), h_.uniform(10, 26), h_.uniform(.3, 1.0); x = (a - a0 + 180) % 360 - 180; ligne = e0 + .010 * x * x * (-1) ** i * .5 + x * h_.uniform(.04, .18); n = J.bruit(x * 1.5 + 300, (e - ligne) * 16 + 130 + i * 40, 9, 40 + i % 9, 4); W = np.maximum(W, np.exp(-((e - ligne) / (w0 * (1 + .06 * np.abs(x)))) ** 2) * liss(l0, l0 * .15, np.abs(x)) * liss(-.20, .26, n) * h_.uniform(.35, .8))
        W = (.62 * W)[..., None]; I = I * (1 - W) + ((v3(255, 190, 142) * (1 - t) + v3(248, 188, 186) * t) if nom == "soir" else v3(250, 253, 255)) * W
    if nom == "nuit":   # la voie lactée, en travers, à l'opposé de la lune (des tours entiers : elle se referme)
        w, u = _lactee(a, e), np.radians(a); b = np.exp(-(w / 8.) ** 2) * (.62 + .38 * np.sin(u * 7 + 3 * np.sin(e * .16)) * np.sin(e * .37 + 2 * np.sin(u * 4))) * liss(4, 16, e); I = I + v3(20, 24, 40) * b[..., None]
    return np.clip(I, 0, 255)
def _lactee(a, e): return e - 40 - 22 * np.sin(np.radians(a - SAZ + 100))


NUIT = ((-46, 1.6, 8, 3.2, 50, 1.2), (6.5, 1.8, 7, 3.6, 60, 1.2), (44, 1.4, 9, 2.8, 50, 1.1), (95, 1.8, 10, 4.2, 70, 1.4), (150, 1.6, 8, 3.0, 50, 1.2), (205, 2.0, 10, 4.4, 70, 1.4), (262, 1.6, 9, 3.4, 56, 1.2), (24, 9.5, 8, 1.3, 26, .9), (118, 11, 10, 1.5, 30, 1.0), (186, 9, 8, 1.2, 24, .9), (285, 12, 9, 1.5, 28, 1.0))   # la nuit, le ciel est presque dégagé : des nuages bas, quelques-uns en travers
def nuages_de(m, nom):
    """une moitié des nuages, à leur place : ceux de l'après-midi, ou ceux de la nuit"""
    if nom == "nuit": C.NUAGES = NUIT
    return C._moitie(m)
def teindre(N, nom):
    """les nuages de l'après-midi (deux rangées, col_ciel._moitie), aux couleurs d'une autre heure"""
    Q = CIELS[nom]; h, w = N.shape[:2]; e = np.tile((np.arange(h // 2) + .5) / (h // 2) * 32, 2)[:, None]; a = np.r_[np.zeros(h // 2), np.full(h // 2, 180.)][:, None] + ((np.arange(w) + .5) / w * 180)[None]; l = N[..., :3] @ [.2126, .7152, .0722]; t1, t2 = liss(186, 227, l)[..., None], liss(226, 250, l)[..., None]; t = _face(a, Q)[..., None]
    ton = lambda T: (lambda s, m, c: (s * (1 - t1) + m * t1) * (1 - t2) + c * t2)(*(v3(*c) for c in T)); I = ton(Q["nuages"][0]) * (1 - t) + ton(Q["nuages"][1]) * t; x = ((a - SAZ + 180) % 360 - 180) * np.cos(np.radians(e)); g, c, f, r = Q["lueur"]; q = (np.exp(-(np.hypot(x, e - g) / (r * 1.5)) ** 2) * f * .75)[..., None] * (.35 + .65 * t2); I = I * (1 - q) + v3(*c) * q
    A = N[..., 3] / 255 * Q["force"]
    if nom == "brume": A = A * liss(3, 15, e); f = liss(16, 2, e)[..., None]; I = I * (1 - f) + v3(229, 231, 221) * f
    if nom == "soir": f = (.45 * liss(7, 0, e))[..., None]; I = I * (1 - f) + (v3(255, 170, 110) * (1 - t) + v3(196, 146, 164) * t) * f   # tout près de l'horizon, ils se fondent dans la lueur
    return np.clip(np.dstack([I, A * 255]), 0, 255)


def etoiles(N, n=620):
    """leur place (azimut, hauteur) et leur éclat, sur 16 bits (code/monde/ciel.js) : jamais sur un nuage, ni contre la lune, ni collées ; plus nombreuses dans la voie lactée. Seulement celles qu'on peut voir : le haut de l'image est à 16 degrés au plus, 300 étoiles sur 620 restaient toujours au-dessus (2/01)"""
    h = np.random.default_rng(23); L = []; m = N.shape[0] // 2
    while len(L) < n:
        a, e = h.uniform(0, 360), np.degrees(.035 + 1.1 * h.random() ** 2.1); x = ((a - SAZ + 180) % 360 - 180) * np.cos(np.radians(e))   # surtout assez bas : c'est là qu'on regarde en roulant
        if h.random() > .4 + .6 * np.exp(-(_lactee(a, e) / 10) ** 2) or np.hypot(x, e - LUNE) < 4.6: continue
        if e < 31.5:
            r, i, j = int(a >= 180), int(a % 180 / 180 * N.shape[1]), int(e / 32 * m)
            if N[r * m + max(0, j - 5):r * m + min(m, j + 6), max(0, i - 8):i + 9, 3].max() > 26: continue
        if any(np.hypot(((a - p + 180) % 360 - 180) * np.cos(np.radians(e)), e - q) < 1. for p, q, _ in L): continue
        L.append((a, e, h.random() ** 3.2))
    E = np.array([q for q in L if q[1] < 26]); return np.round(np.c_[E[:, 0] / 360, np.radians(E[:, 1]) / 1.2, E[:, 2]] * 65535).astype("<u2").tobytes()


# la lune : ses vraies mers, vues de la Terre (place et taille en rayons de la lune), leur force
MERS = ((-.30, .50, .31, .27, 1), (.27, .44, .19, .18, 1), (.43, .13, .25, .19, 1), (.73, .28, .09, .12, .95), (.66, -.12, .13, .19, .8), (.47, -.27, .10, .10, .7), (-.66, .18, .22, .42, .85), (-.40, .08, .24, .17, .7), (-.57, -.40, .12, .12, .9), (-.22, -.36, .25, .17, .75), (-.05, .80, .46, .06, .5), (.03, .04, .11, .08, .5))
RAYON = 1.9   # en degrés
def lune(x, y):
    """sa couleur et sa part du point ; x, y : en rayons, y vers le haut"""
    r = np.hypot(x, y); b = J.bruit(x * 12 + 90, y * 12 + 90, 3, 11, 4); f = J.bruit(x * 30 + 300, y * 30 + 300, 3, 12, 3); m = np.zeros_like(x)
    for p, q, l, h, k in MERS: m = np.maximum(m, k * liss(1.38, .60, np.hypot((x - p) / l, (y - q) / h) + .95 * b + .35 * f))
    for p, q, l, k in ((-.10, -.68, .075, 1), (-.33, .16, .05, .8), (-.62, .13, .035, .6), (.28, -.30, .03, .35)): d = np.hypot(x - p, y - q); m = m * (1 - .75 * k * liss(l * 3.2, l * .6, d))   # les cratères clairs et leurs rayons
    I = v3(250, 246, 228) * (1 + .045 * f)[..., None]; I = I * (1 - .55 * m[..., None]) + v3(146, 154, 174) * .55 * m[..., None]; I = I * (1 - .20 * liss(.55, 1.02, r) - .16 * liss(.1, 1.15, x * .75 - y * .66))[..., None]   # un peu moins claire vers le bord, et du côté opposé au soleil
    return I, r
def nuit_entiere(F, N):
    """Le ciel de nuit en une seule image (2/01/2027) : le fond, la lune et les nuages peints d'avance, à la place des nuages ; la carte graphique le lit une fois par point au lieu de trois. L'alpha garde les nuages : l'étoile filante passe derrière."""
    h, w = N.shape[:2]; m = h // 2; e = np.tile((np.arange(m) + .5) / m * 32, 2)[:, None] * np.ones((1, w)); a = (np.r_[np.zeros(m), np.full(m, 180.)][:, None] + ((np.arange(w) + .5) / w * 180)[None]) % 360
    I = fond_en(a, e, "nuit") if F is None else F
    x = ((a - SAZ + 180) % 360 - 180) * np.cos(np.radians(e)); y = e - LUNE; q = np.hypot(x, y) / RAYON; I = I + v3(120, 134, 158) * (.24 * np.exp(-np.maximum(q - 1, 0) / .42) + .12 * np.exp(-np.maximum(q - 1, 0) / 1.6))[..., None]   # sa lueur : douce, sans anneau
    i, j = np.where(q < 1.1); o = (np.arange(6) + .5) / 6 - .5; X, Y = x[i, j][:, None, None] + o[None, :, None] * 180 / w, y[i, j][:, None, None] + o[None, None, :] * 32 / m; L, r = lune(-X / RAYON, Y / RAYON); k = (r < 1)[..., None]   # -X : l'azimut croît vers la gauche de l'image
    P = (L * k).sum((1, 2)) / 36; k = k.sum((1, 2)) / 36; I[i, j] = I[i, j] * (1 - k) + P   # 36 mesures par point : un bord bien lisse
    A = np.clip((N[..., 3] / 255 - .5) * 1.7 + .5, 0, 1) * liss(0, .03, e / 32); return np.clip(np.dstack([I * (1 - A[..., None]) + N[..., :3] * A[..., None], N[..., 3]]), 0, 255)


def touffes_neige(T):
    """les touffes sous la neige : une herbe sèche, le pied dans la neige, givrée au bout ; leur vraie couleur est dans l'image"""
    T = np.asarray(T, float); l = T[..., :3].mean(-1) / 160; y = 1 - np.mod(np.arange(T.shape[0]) + .5, 256) / 256; g = np.maximum(liss(.12, .62, y)[:, None] * liss(.62, 1.05, l), liss(.34, .12, y)[:, None]); I = (v3(172, 160, 130) * np.clip(.50 + .62 * l, 0, 1.2)[..., None]) * (1 - g[..., None]) + v3(243, 246, 251) * g[..., None]; return np.clip(np.dstack([I, T[..., 3]]), 0, 255)
