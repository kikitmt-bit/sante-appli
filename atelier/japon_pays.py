"""Le parcours japonais, le pays : la route, son profil, le relief, les deux lacs, et ce qui borde la route (murs, glissières, garde-corps, tunnels, terrasses).
Repère de l'atelier : x vers l'est, y vers le nord, h l'altitude, en mètres locaux (japon/base.npz ; relief : Autorité géospatiale du Japon ; rives : © les contributeurs d'OpenStreetMap).
Dans le jeu : X = x, Z = -y, Y = h - ALT0. Le long de la route : u, le mètre ; o, l'écart à l'axe, positif à GAUCHE. On roule à gauche, le lac est à gauche."""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import hashlib, os, sys
import cv2, numpy as np
from scipy.interpolate import PchipInterpolator
from scipy.ndimage import gaussian_filter1d, map_coordinates
from scipy.spatial import cKDTree

ICI = Path(__file__).resolve().parent; GARDE = ICI.parent / "dist" / "japon-garde"; GARDE.mkdir(parents=True, exist_ok=True)
B = np.load(ICI / "japon/base.npz"); V = B["V"]; ALT0 = 830.; BAS, HAUT = 834.3, 900.4   # l'eau des deux lacs
DEMI = 3.25   # la demi-largeur du goudron ; la ligne blanche est à 2,85
AZ, EL = np.radians(290), np.radians(33); SOLEIL = np.array([np.cos(EL) * np.cos(AZ), np.cos(EL) * np.sin(AZ), np.sin(EL)])   # vers le soleil (x, y, h) : le même que code/monde/japon.js
liss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((np.asarray(x, float) - a) / (b - a), 0, 1))


def garder(nom, f, *cles):
    """le résultat de f, gardé dans dist/ tant que rien de ce dont il dépend ne change"""
    c = hashlib.md5(repr([(ICI / k).read_bytes() if isinstance(k, str) and k.endswith((".py", ".npz")) else k for k in cles]).encode()).hexdigest()[:10]; p = GARDE / f"{nom}-{c}.npz"
    if not p.exists():
        r = f(); t = p.with_name(f"en-cours-{os.getpid()}-{nom}.npz"); np.savez(t, **r); os.replace(t, p)
        for v in GARDE.glob(nom + "-??????????.npz"):
            try: v == p or v.unlink()
            except OSError: pass   # un autre programme le lit encore
    with np.load(p, allow_pickle=True) as z: return {k: z[k] for k in z.files}


# ---- la route
def douce(Q, sig):
    pas = lambda A: np.r_[0, np.cumsum(np.hypot(*np.diff(A, axis=0).T))]; d = pas(Q); k = np.r_[True, np.diff(d) > .01]; Q, d = Q[k], d[k]; s = np.arange(0, d[-1], 1.)
    C = np.stack([gaussian_filter1d(np.interp(s, d, Q[:, i]), sig, mode="nearest") for i in (0, 1)], 1); d = pas(C); s = np.arange(0, d[-1], 1.); return np.stack([np.interp(s, d, C[:, i]) for i in (0, 1)], 1)
P = douce(B["points"], 8); N = len(P); arbre = cKDTree(P)
TA = np.gradient(P, axis=0); TA /= np.hypot(*TA.T)[:, None]; GA = np.stack([-TA[:, 1], TA[:, 0]], 1)   # la direction de la route ; sa gauche
R = {k: int(arbre.query(p)[1]) for k, p in {"vieux tunnel": (985, 356), "pointe": (561, 120), "pont": V + (45, 140), "village": V + (-110, -66), "sortie village": V + (-458, -146), "lacet 1": V + (-612, -110), "belvedere": V + (-366, 48),
     "lacet 2": V + (-292, 222), "portail": V + (-430, 176), "rampe": V + (-650, 42), "tunnel": (-920.3, -56), "sortie": (-1081, -93.2), "lac": (-1247, -162), "rive": (-1437, -262)}.items()}; R["arrivee"] = N - 25
r = R
_H = [(0, 835.6), (260, 835.6), (r["vieux tunnel"] - 40, 836.6), (r["vieux tunnel"] + 60, 836.4), (1100, 835.8), (r["pointe"], 836.6), (r["pont"], 837.4), (r["pont"] + 90, 838.), (r["village"], 840.), (r["sortie village"], 851.5), (r["lacet 1"] - 25, 855.6), (r["lacet 1"] + 30, 857.6), (2900, 861.5),
      (r["belvedere"], 868.8), (r["lacet 2"] - 28, 880.4), (r["lacet 2"] + 28, 884.2), (r["portail"] - 60, 890.4), (r["portail"] + 30, 895.2), (r["portail"] + 130, 897.), (r["rampe"], 899.8), (r["tunnel"] - 55, 918.4), (r["tunnel"], 920.6), (r["sortie"], 921.), (r["sortie"] + 50, 919.4), (r["lac"] + 30, 909.),
      (r["rive"], 902.9), (r["rive"] + 120, 902.2), (N - 260, 902.4), (N - 1, 901.8)]
h = gaussian_filter1d(PchipInterpolator(*zip(*_H))(np.arange(N)), 12, mode="nearest"); PENTE = np.gradient(h)
_k = np.gradient(np.unwrap(np.arctan2(TA[:, 1], TA[:, 0]))); COURBE = gaussian_filter1d(_k, 3)   # positive : ça tourne à gauche
def pos(u, o=0.):
    """un point (x, y) : le mètre u, à o mètres à gauche de l'axe"""
    u = np.clip(u, 0, N - 1.001); i = np.floor(u).astype(int); f = np.asarray(u - i)[..., None]; g = GA[i] * (1 - f) + GA[i + 1] * f; return P[i] * (1 - f) + P[i + 1] * f + g * np.asarray(o, float)[..., None]
alt = lambda u: np.interp(u, np.arange(N), h)
def place(x, y):
    """-> la distance à l'axe, le mètre (avec ses décimales), l'écart signé (positif à gauche)"""
    q = np.stack([np.ravel(x), np.ravel(y)], 1).astype(float); d, i = arbre.query(q, workers=-1); v = q - P[i]; u = np.clip(i + (v * TA[i]).sum(1), 0, N - 1); o = (v * GA[i]).sum(1); return d, u, np.where(o < 0, -d, d)


# ---- ce qui borde la route. côté : +1 à gauche, -1 à droite
L1, L2, PO, RA, TU, SO, LA, AR, VI, SV, PN = (r[k] for k in ("lacet 1", "lacet 2", "portail", "rampe", "tunnel", "sortie", "lac", "arrivee", "village", "sortie village", "pont"))
VT = (r["vieux tunnel"] - 24, r["vieux tunnel"] + 24)
CROIX = 267   # le passage à niveau
# du mètre, au mètre, côté, écart à l'axe, hauteur au milieu, sorte
MURS = [(L1 - 36, L1 + 32, -1, 4.6, 2.2, "moussu"), (L1 + 50, L2 + 27, 1, 4.75, 1.8, "moussu"), (L2 + 30, PO - 7, -1, 4.35, 1.5, "moussu"), (PO + 7, RA - 6, -1, 4.35, 1.9, "moussu"), (RA + 6, TU - 14, -1, 4.6, 2.4, "moussu"),
        (SO + 3, SO + 97, 1, 4.7, 2.2, "moussu"), (SO + 3, SO + 104, -1, 4.7, 2.6, "moussu"), (r["pointe"] - 48, r["pointe"] + 7, -1, 5.2, 2.4, "moussu"), (AR - 332, AR - 366 + 128, -1, 5.2, .9, "moussu")]
GLISSIERES = [(SV + 53, L1 + 12, 1, 3.95), (L1 + 42, L2 - 14, -1, 3.95), (L2 + 16, RA + 2, 1, 3.95), (SO + 99, LA + 40, 1, 3.95)]
GARDE_CORPS = [(476, VT[0] - 3, 1, 4.1), (VT[1] + 4, 1192, 1, 4.1)]   # l'ancienne route : fer noir au bord de l'eau
QUAIS = [(462, VT[0] - 2, 4.55), (VT[1] + 2, 1196, 4.55)]   # l'ancienne route : à gauche, un quai de pierre qui plonge dans le lac
RONDINS = [(1238, 1430, 1, 4.3), (1662, 1882, 1, 4.3), (r["rive"], AR - 24, 1, 4.2)]   # barrières basses en bois
def sur_quai(u): return np.any([(u > a) & (u < b) for a, b, _ in QUAIS], 0)
def mur(u, cote):
    """l'écart et la hauteur du mur au mètre u (0 : pas de mur) ; ses bouts descendent en 9 m, jusqu'au sol : jamais une marche de terre au bout d'un mur (25/12)"""
    u = np.asarray(u, float); O, H = np.full(u.shape, 4.5), np.zeros(u.shape)
    for a, b, c, o, hm, _ in MURS:
        if c == cote: k = (u >= a) & (u <= b); O = np.where((u > a - 6) & (u < b + 6), o, O); H = np.where(k, hm * (.82 + .18 * np.sin(u * .043 + o * 9)) * (.05 + .95 * liss(0, 9, np.minimum(u - a, b - u))), H)
    return O, H


# ---- la voie ferrée : le long de la route, entre elle et le lac, puis elle la coupe au passage à niveau et entre dans la montagne
def _voie():
    a = pos(np.arange(0, 188, 4.), np.full(47, 15.6)); a = np.r_[a[0] - TA[0] * np.arange(120, 0, -4.)[:, None], a]; c, t, g = P[CROIX], TA[CROIX], GA[CROIX]; k = np.array([[-52, 14.8], [-36, 12.2], [-20, 8.2], [0, 0], [16, -9.5], [30, -21], [42, -34], [52, -48], [60, -63], [66, -78], [71, -94]], float); q = c + k[:, :1] * t + k[:, 1:] * g
    A = np.r_[a, q]; d = np.r_[0, np.cumsum(np.hypot(*np.diff(A, axis=0).T))]; s = np.arange(0, d[-1], 1.); return np.stack([gaussian_filter1d(np.interp(s, d, A[:, i]), 9, mode="nearest") for i in (0, 1)], 1)
VOIE = _voie(); VOIE_T = np.gradient(VOIE, axis=0); VOIE_T /= np.hypot(*VOIE_T.T)[:, None]; _av = cKDTree(VOIE); VCROIX = int(_av.query(P[CROIX])[1]); HV = float(h[CROIX]) + .02   # le mètre de la voie où elle coupe la route ; la hauteur du rail
VBOUT = VCROIX + 62   # la bouche du tunnel du train
def voie(x, y): d, i = _av.query(np.stack([np.ravel(x), np.ravel(y)], 1), workers=-1); return d.reshape(np.shape(x)), i.reshape(np.shape(x))


# ---- les lacs
def _dedans(poly, x0, y0, nx, ny, pas):
    f = 4; M = np.zeros((ny * f, nx * f), np.uint8); cv2.fillPoly(M, [np.round((poly - [x0, y0]) / pas * f).astype(np.int32)], 1); return ((cv2.distanceTransform(M, cv2.DIST_L2, 5) - cv2.distanceTransform(1 - M, cv2.DIST_L2, 5)) * pas / f).astype("f4")[::f, ::f]   # dessiné quatre fois plus fin : la rive au demi-mètre près
def _lacs():
    x0, y0, nx, ny, p = -4200, -3200, 1500, 1160, 5.; q = lambda a, b, o: (lambda u: np.r_[pos(u, np.full(len(u), o - .4)), pos(u[::-1], 30 + 45 * np.sin(np.pi * np.linspace(0, 1, len(u))) ** .6)])(np.arange(a, b, 2.))   # le lac vient lécher le quai
    return dict(bas=np.maximum.reduce([_dedans(v, x0, y0, nx, ny, p) for v in (B["bas"], B["baie"], *(q(*k) for k in QUAIS))]), haut=_dedans(B["haut"], x0, y0, nx, ny, p))
_LACS = garder("lacs", _lacs, "japon/base.npz", 3, repr(QUAIS))
def eau(x, y):
    """les distances signées aux deux rives (positives dans l'eau) : lac du bas, lac d'en haut"""
    c = [(np.ravel(y) + 3200) / 5., (np.ravel(x) + 4200) / 5.]; return tuple(map_coordinates(_LACS[k], c, order=1, mode="nearest").reshape(np.shape(x)) for k in ("bas", "haut"))
def eau_ici(x, y): a, b = eau(x, y); return np.where(np.asarray(x) > -820, a, b), np.where(np.asarray(x) > -820, BAS, HAUT)


# ---- le relief
_N = {}
def bruit(x, y, ech, graine=0, oct=4):
    q = 0; amp = 1; tot = 0
    for k in range(oct):
        T = _N.get(graine * 31 + k)
        if T is None: T = np.random.default_rng(graine * 31 + k).random((257, 257)); T[256] = T[0]; T[:, 256] = T[:, 0]; _N[graine * 31 + k] = T
        a, b = np.mod(x / ech, 256), np.mod(y / ech, 256); i, j = a.astype(int), b.astype(int); f, g = a - i, b - j; f, g = f * f * (3 - 2 * f), g * g * (3 - 2 * g); q = q + amp * ((T[i, j] * (1 - f) + T[i + 1, j] * f) * (1 - g) + (T[i, j + 1] * (1 - f) + T[i + 1, j + 1] * f) * g); tot += amp; amp *= .5; ech /= 2.03
    return q / tot - .5
def brut(x, y):
    """le relief d'origine, du plus fin au plus large"""
    q = np.full(x.shape, np.nan)
    for n in ("pres", "milieu", "loin"):
        x0, y0, p = B[n + "_c"]; m = np.isnan(q); q[m] = map_coordinates(B[n] / 10., [(y[m] - y0) / p, (x[m] - x0) / p], order=1, mode="constant" if n != "loin" else "nearest", cval=np.nan)
    return q


# le sanctuaire : le bas de l'escalier, sa direction (il monte de biais dans la pente), sa droite
_t, _g = TA[PO], GA[PO]; _c, _s = np.cos(.62), np.sin(.62); BASE = P[PO] - _g * 8.2; MONTE = -(_g * _c - _t * _s); TRAVERS = _t * _c + _g * _s; HPO = float(h[PO])
def le_long(x, y): v0, v1 = np.asarray(x) - BASE[0], np.asarray(y) - BASE[1]; return v0 * MONTE[0] + v1 * MONTE[1], v0 * TRAVERS[0] + v1 * TRAVERS[1]
def hauteur_calculee(x, y):
    """le terrain sous la route et autour (lent : passer par sol(), qui le lit dans une grille)"""
    sh = np.shape(x); x, y = np.ravel(x).astype(float), np.ravel(y).astype(float); D = brut(x, y); d, i = arbre.query(np.stack([x, y], 1), k=[1, *range(4, 48, 4)], workers=-1); w = 1 / (d ** 2 + 9) ** 2; hr = (w * h[i]).sum(1) / w.sum(1); d0, u = d[:, 0], i[:, 0]; cote = ((np.stack([x, y], 1) - P[u]) * GA[u]).sum(1)
    monte = liss(5, 120, d0) * (cote < 0) * np.interp(u, [0, 250, 420, 700, 1200, 1500, 1850, 1960, 2200, 2600, 3000, 3100, 3700, 3900, 4300, N], [2, 3, 16, 18, 14, 16, 8, 2, 6, 14, 0, 20, 30, 30, 28, 20])
    baisse = (cote > 0) * np.interp(u, [0, 2210, 2240, L1 - 42, L1 - 2, L2 + 3, L2 + 24, L2 + 49, RA - 16, RA + 14, SO + 12, SO + 42, LA - 12, LA + 18, N], [0, 0, 3, 5, 2, 0, 6, 17, 17, 0, 0, 3, 3, 0, 0]) * liss(5, 52, d0) + (cote < 0) * np.interp(u, [0, L1 + 33, L1 + 58, L2 - 31, L2 - 11, N], [0, 0, 7, 7, 0, 0]) * liss(5, 45, d0)
    k = liss(25, 230, d0); z = (hr + monte - baisse) * (1 - k) + D * k + bruit(x, y, 90, 3) * liss(20, 140, d0) * 26 + bruit(x, y, 22, 5) * liss(8, 60, d0) * 3.; eb, eh = eau(x, y)
    for e, niv, ici in ((eb, BAS, x > -820), (eh, HAUT, x < -820)):
        z = np.where(ici & (e > -80), np.where(e > 0, niv - .4 - np.minimum(e * .12, 9), niv + .5 + (z - niv - .5) * liss(0, np.clip(d0 * .9, 6, 70), -e)), z); z = np.where(ici & (e <= 0), np.maximum(z, niv + .35), z)
    cr = np.exp(-((x + 845) / 75) ** 2) * liss(-135, -300, y) * liss(-1700, -1100, y); z = np.where(cr > .05, np.maximum(z, 850 + cr * (118 + 90 * bruit(x, y, 150, 7))), z)   # la crête qui sépare les deux lacs
    pr, t, g = P[PN], TA[PN], GA[PN]; la = (x - pr[0]) * g[0] + (y - pr[1]) * g[1]; al = (x - pr[0]) * t[0] + (y - pr[1]) * t[1] + 7 * np.sin(la / 26.); rv = liss(8.5, 4., np.abs(al)) * (la < 120) * (la > -420); z = z * (1 - rv) + np.minimum(z, h[PN] - 3.1 + np.maximum(0, -la) * .045 - np.maximum(0, la) * .03) * rv   # la rivière sous le pont
    lp, ap = le_long(x, y); m = liss(16, 7, np.abs(ap)) * liss(-2.7, -.2, lp) * liss(67, 50, lp); z = z * (1 - m) + (HPO + .35 + np.clip(lp - 1.3, 0, 35.5) * .356) * m   # l'escalier du sanctuaire monte avec la pente, puis un replat
    for q_, sg, a0, a1, pt in ((PO - 50, 1, 0., 1.5, .158), (PO - 25, 1, 0., 1.5, .158), (PO, 1, .05, 1.5, .158), (R["belvedere"] - 30, -1, .25, 2.2, .13), (R["belvedere"] + 20, -1, .35, 2.4, .13)):   # la vue du portail et celle du belvédère : le sol reste sous le regard jusqu'au lac
        v = ((x - P[q_][0]) + 1j * (y - P[q_][1])) / (TA[q_][0] + 1j * TA[q_][1]); a = np.angle(v) * sg; L = np.abs(v); m = liss(a0 - .12, a0 + .1, a) * liss(a1 + .2, a1 - .1, a) * liss(7, 16, L) * liss(640, 560, L); z = z - m * np.maximum(0, z - np.maximum(h[q_] - .6 - pt * L, BAS + 2.3 + .012 * L))
    pl = h[u] - .45 - np.maximum(d0 - 4.6, 0) * (.72 + .55 * bruit(x, y, 34, 61, 2)); z = np.where((eb < -1) & (eh < -1) & (np.abs(u - PN) > 26) & (np.abs(al) > 9), np.maximum(z, pl), z)   # un talus n'est jamais une falaise : 36 degrés au plus sous la route
    q = liss(13, 4.2, d0) * (1 - liss(6, 4.5, np.abs(al)) * (np.abs(la) < 30)); z = z * (1 - q) + (h[u] - .12) * q
    for a, b, hm in ((*VT, 16.), (TU, SO, 42.)):   # au-dessus des tunnels, la montagne passe
        m = liss(0, 14, np.minimum(u - a, b - u).astype(float)) * liss(70 if hm > 20 else 34, 4, d0); z = np.where((u > a) & (u < b), z * (1 - m) + np.maximum(z, h[u] + hm * (.75 + bruit(x, y, 30, 9))) * m, z)
    dv, iv = voie(x, y); q = liss(8.5, 2.6, dv) * (iv < VBOUT + 1) * liss(3.5, 9, d0); z = z * (1 - q) + (HV - .28) * q; m = liss(VBOUT, VBOUT + 9, iv.astype(float)) * liss(26, 6, dv); z = z * (1 - m) + np.maximum(z, HV + 13) * m   # la plate-forme du train, puis la montagne au-dessus de son tunnel
    # les rizières en marches : sous le portail (le haut de la vallée) et de part et d'autre du pont
    f = riziere(x, y, d0, u, cote, eb); s = np.where(f > 0, 1.1, 1.); zz = np.floor(z / s) * s + .12; z = z * (1 - f) + zz * f
    q = liss(VI - 26, VI - 10, u) * liss(SV + 46, SV + 26, u) * liss(38, 17, d0) * liss(-3, -10, eb); z = z * (1 - q) + (h[u] - .12) * q   # le village est posé sur une terrasse : derrière les maisons, le terrain tombait de 3 à 8 m juste sous leurs murs (30/12)
    return z.reshape(sh)


def riziere(x, y, d, u, cote, eb=None):
    """1 dans les rizières, 0 dehors"""
    eb = eau(x, y)[0] if eb is None else eb; e = PO - 45; v = ((x - P[e][0]) + 1j * (y - P[e][1])) / (TA[e][0] + 1j * TA[e][1]); a, L = np.degrees(np.angle(v)), np.abs(v)
    haut = liss(2, 7, a) * liss(84, 78, a) * liss(38, 50, L) * liss(345, 325, L) * liss(9, 14, d) * liss(2, 9, d - 4.6 - (h[np.clip(u, 0, N - 1).astype(int)] - h[e] + .6 + .158 * L) / .70); n = liss(-.16, -.1, bruit(x, y, 60, 44, 2)); bas = ((u > 1955) & (u < 2180) & (cote > 0) & (d < 150) & (eb < -7)) | ((u > 1955) & (u < 2180) & (cote < 0) & (d < 100)); return np.maximum(haut * n, bas * liss(8, 12, d))


GRILLES = (("fine", -2560, 1840, -1000, 1160, 2.5), ("moyenne", -3700, 2900, -2700, 2100, 12.), ("large", -11000, 10000, -9000, 7600, 60.))
def adoucir(Z, gx, gy, p, s=.86):
    """entre deux branches de la route, à des hauteurs différentes, le relief faisait des falaises : là où ça monte trop raide, le pied est remonté et le haut abaissé de moitié, en une vraie pente"""
    b_ = 90; A = np.pad(Z, b_, mode="edge"); C = A.copy()   # une marge : le bord d'en face ne doit pas déborder ici
    for _ in range(26):
        for a, b in ((1, 0), (0, 1), (1, 1), (1, -1)):
            e = s * p * np.hypot(a, b)
            for q in (1, -1): A = np.maximum(A, np.roll(A, (a * q, b * q), (0, 1)) - e); C = np.minimum(C, np.roll(C, (a * q, b * q), (0, 1)) + e)
    A, C = A[b_:-b_, b_:-b_], C[b_:-b_, b_:-b_]; X, Y = np.meshgrid(gx, gy); d, i = arbre.query(np.stack([X.ravel(), Y.ravel()], 1), workers=-1); d, i = d.reshape(Z.shape), i.reshape(Z.shape); eb, eh = eau(X, Y); dv, _ = voie(X, Y); lp, ap = le_long(X, Y)
    k = liss(13, 30, d) * liss(420, 260, d) * liss(-4, -14, np.maximum(eb, eh)) * liss(16, 40, dv) * np.where((np.abs(ap) < 26) & (lp > -9) & (lp < 80), 0, 1); k[:27] = k[-27:] = 0; k[:, :27] = k[:, -27:] = 0
    for a, b in ((577., 625.), (4034., 4199.)): k = k * liss(20, 50, np.maximum(a - i, i - b))   # pas au-dessus des tunnels
    return (Z * (1 - k) + (A + C) / 2 * k).astype("f4")
def _grilles():
    r_ = {}; E = ThreadPoolExecutor(6)
    for n, x0, x1, y0, y1, p in GRILLES:
        gx, gy = np.arange(x0, x1 + p, p), np.arange(y0, y1 + p, p); r_[n] = np.concatenate(list(E.map(lambda L: hauteur_calculee(*np.meshgrid(gx, L)), np.array_split(gy, max(1, len(gy) * len(gx) // 120000))))).astype("f4")
        if n == "fine": r_[n] = adoucir(r_[n], gx, gy, p)
    return r_
_G = None
def sol(x, y):
    """la hauteur du terrain, partout : lue dans trois grilles, de la plus fine à la plus large"""
    global _G
    if _G is None: _G = garder("grilles", _grilles, "japon_pays.py", "japon/base.npz")
    x, y = np.asarray(x, float), np.asarray(y, float); z = np.full(x.shape, np.nan)
    for n, x0, x1, y0, y1, p in GRILLES:
        m = np.isnan(z) & (x >= x0) & (x <= x1) & (y >= y0) & (y <= y1)
        if m.any(): z[m] = map_coordinates(_G[n], [(y[m] - y0) / p, (x[m] - x0) / p], order=1, mode="nearest")
    return np.where(np.isnan(z), 860., z)


# ---- la bande de 12 m de chaque côté de la route : le profil en travers, exact
BORD = 12.
TUNNELS = (VT, (TU, SO))
def couvert(u): u = np.asarray(u, float); return np.logical_or.reduce([(u > a) & (u < b) for a, b in TUNNELS])
def couverture(u, o, z=None):
    """le dessus d'un tunnel : la montagne, ou, près des bouches, la terre jetée sur la voûte"""
    if z is None: x_, y_ = np.moveaxis(pos(u, o), -1, 0); z = sol(x_, y_)
    a = np.abs(o); return np.where(a > 11.5, z, np.maximum(z, alt(u) + 6.5 - np.maximum(0, a - 5.2) * 1.05))
def bande(u, o):
    """la hauteur du sol au mètre u, à l'écart o (|o| <= 12). Le mur est une marche entre 6 et 25 cm derrière son pied : jamais devant ses pierres ; sous le caniveau, le sol est 20 cm plus bas : jamais dans la rigole"""
    u, o = np.broadcast_arrays(np.asarray(u, float), np.asarray(o, float)); a = np.abs(o); y = alt(u); x_, y_ = np.moveaxis(pos(u, o), -1, 0); z = sol(x_, y_)
    for c in (1, -1):
        O, H = mur(u, c); m = (o * c > 0); base = np.where(H > 0, O, 3.9); plus = H * (1 - liss(O + 1, BORD, a)); t = liss(base, base + 5.5, a); y = np.where(m, np.where(a <= base + np.where(H > 0, .061, .01), y - np.where((H > 0) & (a > base - .5), .20, .03 * liss(DEMI, 3.9, a)), np.maximum((alt(u) - .05) * (1 - t) + z * t, -9e9) + plus * liss(base + .06, base + .25, a)), y)
    for a0, a1, q in QUAIS: y = np.where((u > a0) & (u < a1) & (o > q), np.minimum(y, BAS - 1.2), y)   # le quai tombe droit dans l'eau
    bord = np.maximum(4.6, np.where(o > 0, mur(u, 1)[0], mur(u, -1)[0]) + .07)   # le mur d'après la sortie commence déjà dans le tunnel : sa marche reste derrière la paroi
    for a0, a1 in TUNNELS: y = np.where((u > a0 + .4) & (u < a1 - .4) & (a > bord), couverture(u, o, z), np.where((u > a0) & (u < a1) & (a <= bord), alt(u), y))   # au-dessus des tunnels
    pont = liss(7.5, 5.5, np.abs(u - PN)); return np.where((a > 4.1) & (pont > 0), y * (1 - pont) + np.minimum(y, z) * pont, y)


if __name__ == "__main__":
    import time; t = time.time(); sys.stdout.reconfigure(encoding="utf8"); print(N, "m", R); print("sol", sol(np.array([0.]), np.array([0.])), round(time.time() - t, 1), "s"); print("D+", np.clip(np.diff(h), 0, None).sum().round(1), "pente", PENTE.max().round(3), PENTE.min().round(3))
