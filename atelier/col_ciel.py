"""Le petit col repeint, le ciel d'une fin d'après-midi d'été, après une averse : un bleu profond, de grands cumulus au-dessus des volcans. Les outils sont ceux de japon_ciel.py (colonne : l'azimut, 0 = l'est, vers le nord ; première ligne en bas)."""
import cv2, numpy as np
import japon_ciel as K, col_pays as J
from col_pays import liss, v3

K.SAZ, K.SEL = np.degrees(J.AZ), np.degrees(J.EL); K.CLAIR = v3(255, 250, 238)
def fond():
    """2048 × 512, de -6 à 70 degrés"""
    e = np.linspace(-6, 70, 512)[:, None]; a = (np.arange(2048) + .5) / 2048 * 360; H = [(-6, (206, 228, 238)), (0, (190, 221, 240)), (3, (160, 206, 241)), (7, (118, 181, 238)), (12, (82, 154, 226)), (20, (52, 126, 209)), (32, (36, 104, 190)), (70, (26, 80, 164))]
    C = np.stack([np.interp(e[:, 0], [k for k, _ in H], [c[i] for _, c in H]) for i in range(3)], 1)[:, None] * np.ones((1, 2048, 1)); d = np.radians((a - K.SAZ + 180) % 360 - 180); g = np.cos(np.radians(e)) * np.cos(np.radians(K.SEL)) * np.cos(d) + np.sin(np.radians(e)) * np.sin(np.radians(K.SEL)); l = np.clip(g, 0, 1) ** 7 * .50; C = C * (1 - l[..., None]) + v3(255, 244, 214) * l[..., None]
    h = np.random.default_rng(8); W = np.zeros((512, 2048)); X = a[None]   # de fines traînées, très haut
    for i in range(30):
        a0, e0, l0, w0 = h.uniform(0, 360), h.uniform(15, 44), h.uniform(10, 26), h.uniform(.25, .9); q = (X - a0 + 180) % 360 - 180; ligne = e0 + .012 * q * q * (-1) ** i * .5 + q * h.uniform(.05, .24); n = J.bruit(q * 1.5 + 300, (e - ligne) * 16 + 130 + i * 40, 9, 40 + i % 9, 4); W = np.maximum(W, np.exp(-((e - ligne) / (w0 * (1 + .06 * np.abs(q)))) ** 2) * liss(l0, l0 * .15, np.abs(q)) * liss(-.20, .26, n) * h.uniform(.35, .8))
    return np.clip(C * (1 - .55 * W[..., None]) + v3(250, 253, 255) * .55 * W[..., None], 0, 255)


# azimut, bas, demi-largeur, hauteur, boules, grosseur (en degrés) ; le puy de Dôme est à -6
NUAGES = ((-27, 3.2, 9.5, 15.5, 190, 2.5), (-46, 3.4, 6, 6.5, 80, 1.7), (-11, 2.6, 5.0, 4.6, 70, 1.15), (6.5, 4.2, 6.0, 8.5, 110, 1.8), (22, 4, 9, 14, 130, 2.6), (-68, 4, 9, 13, 125, 2.6), (44, 4, 7, 6, 60, 1.7), (66, 4, 10, 15, 125, 2.8), (95, 4, 7, 6, 55, 1.7), (118, 4, 11, 14, 118, 2.8), (150, 4, 8, 7, 62, 1.9), (176, 4, 10, 12, 105, 2.6), (205, 4, 7, 5, 52, 1.6), (232, 5, 8, 4, 50, 1.5), (258, 4, 9, 11, 100, 2.4))
def _moitie(m):
    """4096 × 1024, de 0 à 32 degrés, en couleur et en transparence, en deux rangées (comme japon_ciel)"""
    W, H = 8192, 728; I, A = np.zeros((H, W, 3), "f4") + 236, np.zeros((H, W), "f4"); h = np.random.default_rng(4); ici = lambda az, l: np.abs((az - 90 - 180 * m + 180) % 360 - 180) < 94 + l
    for i in range(30): q = (h.uniform(0, 360), h.uniform(.8, 2.0), h.uniform(4, 9), h.uniform(.9, 2.4), 34, h.uniform(.6, 1.1), 100 + i, h.uniform(.30, .60)); ici(q[0], q[2] + 3) and K.nuage(I, A, *q)   # la rangée du fond, basse sur l'horizon
    for i, q in enumerate(NUAGES): ici(q[0], q[2] + 5) and K.nuage(I, A, *q, 11 + i)
    g = 900; nb, et, st, _ = cv2.connectedComponentsWithStats((np.concatenate([A[:, -g:], A, A[:, :g]], 1) > .30).astype("u1")); petit, et = (q[:, g:-g] for q in (np.isin(et, np.flatnonzero(st[:, 4] < 3200)), et)); A = A * (1 - cv2.GaussianBlur(cv2.dilate(petit.astype("f4") * (et > 0), np.ones((15, 15))), (0, 0), 3)); a = m * 4096
    return np.clip(np.dstack([cv2.resize(I[:, a:a + 4096], (4096, 512), interpolation=cv2.INTER_AREA), cv2.resize(A[:, a:a + 4096], (4096, 512), interpolation=cv2.INTER_AREA) * 255]), 0, 255)
