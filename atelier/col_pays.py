"""Le petit col repeint, le pays : la vraie route du col (trace.py, relief.py : rien n'y change), ce qui la borde, et tout autour le pays des volcans.
Les mêmes noms que japon_pays.py : les outils du Japon (arbres, bâti, ciel) s'en servent tels quels (col.py les branche ici).
Repère de l'atelier : x vers l'est, y vers le nord, h la hauteur. Dans le jeu : X = x, Z = -y, Y = h.
Le long de la route du col : u, le mètre (u = 705 : le mètre 930 du tour) ; o, l'écart à l'axe, positif à GAUCHE. On roule à droite."""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import hashlib, os, sys
import numpy as np
from scipy.interpolate import PchipInterpolator
from scipy.ndimage import gaussian_filter1d, map_coordinates
from scipy.spatial import cKDTree
import relief

ICI = Path(__file__).resolve().parent; GARDE = ICI.parent / "dist" / "col-garde"; GARDE.mkdir(parents=True, exist_ok=True)
ALT0 = 0.; DEMI = 2.1   # la demi-largeur du goudron de la route du col
AZ, EL = np.radians(236), np.radians(31); SOLEIL = np.array([np.cos(EL) * np.cos(AZ), np.cos(EL) * np.sin(AZ), np.sin(EL)])   # la fin d'après-midi, au sud-ouest : le même que code/monde/col.js
liss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((np.asarray(x, float) - a) / (b - a), 0, 1))
v3 = lambda *c: np.array(c, float)


def garder(nom, f, *cles):
    """le résultat de f, gardé dans dist/ tant que rien de ce dont il dépend ne change"""
    c = hashlib.md5(repr([(ICI / k).read_bytes() if isinstance(k, str) and k.endswith(".py") else k for k in cles]).encode()).hexdigest()[:10]; p = GARDE / f"{nom}-{c}.npz"
    if not p.exists():
        r = f(); t = p.with_name(f"en-cours-{os.getpid()}-{nom}.npz"); np.savez(t, **r); os.replace(t, p)
        for v in GARDE.glob(nom + "-??????????.npz"):
            try: v == p or v.unlink()
            except OSError: pass   # un autre programme le lit encore
    with np.load(p, allow_pickle=True) as z: return {k: z[k] for k in z.files}


# ---- la route du col : la même, au centimètre près
RE = relief.Relief(); LIGNES = RE.lignes; _C = next(l for l in LIGNES if l.nom == "C")
P = np.c_[_C.P[:, 0], -_C.P[:, 1]]; h = _C.P[:, 2].copy(); N = len(P); arbre = cKDTree(P); PENTE = np.gradient(h)
TA = np.gradient(P, axis=0); TA /= np.hypot(*TA.T)[:, None]; GA = np.stack([-TA[:, 1], TA[:, 0]], 1)   # la direction de la route ; sa gauche
COURBE = gaussian_filter1d(np.gradient(np.unwrap(np.arctan2(TA[:, 1], TA[:, 0]))), 3)   # positive : ça tourne à gauche
def pos(u, o=0.):
    """un point (x, y) : le mètre u, à o mètres à gauche de l'axe"""
    u = np.clip(u, 0, N - 1.001); i = np.floor(u).astype(int); f = np.asarray(u - i)[..., None]; g = GA[i] * (1 - f) + GA[i + 1] * f; return P[i] * (1 - f) + P[i + 1] * f + g * np.asarray(o, float)[..., None]
alt = lambda u: np.interp(u, np.arange(N), h)
def place(x, y):
    """-> la distance à l'axe, le mètre (avec ses décimales), l'écart signé (positif à gauche)"""
    q = np.stack([np.ravel(x), np.ravel(y)], 1).astype(float); d, i = arbre.query(q, workers=-1); v = q - P[i]; u = np.clip(i + (v * TA[i]).sum(1), 0, N - 1); o = (v * GA[i]).sum(1); return d, u, np.where(o < 0, -d, d)


# ---- ce qui la borde. côté : +1 à gauche, -1 à droite
MURS = [(664, 806, 1, 3.55, .86, "sec")]   # le muret de pierre sèche qui tient le talus, sous le mont
LISSES = [(684, 906, -1, 3.15)]            # la barrière de bois, tout le long du vide
def mur(u, cote):
    """l'écart et la hauteur du mur au mètre u (0 : pas de mur) ; ses bouts descendent en 9 m, jusqu'au sol"""
    u = np.asarray(u, float); O, H = np.full(u.shape, 3.6), np.zeros(u.shape)
    for a, b, c, o, hm, _ in MURS:
        if c == cote: k = (u >= a) & (u <= b); O = np.where((u > a - 6) & (u < b + 6), o, O); H = np.where(k, hm * (.90 + .10 * np.sin(u * .071 + 1) + .06 * np.sin(u * .23)) * (.05 + .95 * liss(0, 9, np.minimum(u - a, b - u))), H)
    return O, H


# ---- le relief : celui du petit col, puis un plateau de prés et de bois, et les volcans
_N = {}
def bruit(x, y, ech, graine=0, oct=4):
    """un bruit doux, de -0,5 à +0,5 : ech, la taille des taches en mètres ; oct, combien de finesses (le même que japon_pays.bruit, trois fois plus vite)"""
    x, y = np.asarray(x, float), np.asarray(y, float); forme = np.broadcast_shapes(x.shape, y.shape); s = np.zeros(forme); amp = 1; tot = 0
    for k in range(oct):
        T = _N.get(graine * 31 + k)
        if T is None: T = np.random.default_rng(graine * 31 + k).random((257, 257)); T[256] = T[0]; T[:, 256] = T[:, 0]; _N[graine * 31 + k] = T = T.ravel()
        a, b = np.broadcast_arrays(x * (1 / ech), y * (1 / ech)); i, j = np.floor(a), np.floor(b); f, g = a - i, b - j; f *= f * (3 - 2 * f); g *= g * (3 - 2 * g); n = (i.astype(np.int64) & 255) * 257 + (j.astype(np.int64) & 255); p = T.take(n); q = T.take(n + 257); q -= p; q *= f; p += q; n += 1; r = T.take(n); q = T.take(n + 257); q -= r; q *= f; r += q; r -= p; r *= g; p += r; p *= amp; s += p; tot += amp; amp *= .5; ech /= 2.03
    return s / tot - .5
DOME = (2454., -6.)   # le puy de Dôme : du col, dans la même direction qu'aujourd'hui
# nom, place, hauteur au-dessus du plateau, rayon du pied, rayon du cratère, creux
PUYS = [("petit-dome", 2660, 520, 250, 560, 80, 26), ("suchet", 3050, 930, 235, 520, 0, 0), ("clierzou", 2300, 1010, 178, 360, 0, 0), ("come", 2060, 1900, 262, 620, 120, 48), ("pariou", 2820, 1560, 215, 560, 130, 58), ("goules", 3300, 2300, 190, 540, 90, 36), ("sarcouy", 3560, 1700, 170, 480, 0, 0),
        ("monchier", 2860, -1010, 196, 520, 80, 24), ("besace", 2150, -1480, 150, 430, 70, 22), ("salomon", 3180, -1700, 205, 520, 90, 30), ("laschamp", 2700, -2300, 262, 680, 90, 26), ("mercoeur", 3300, -2900, 205, 560, 0, 0), ("lassolas", 2850, -3500, 225, 560, 140, 70), ("vache", 3250, -4100, 205, 520, 130, 66),
        ("nord-1", 2500, 3000, 200, 560, 90, 30), ("nord-2", 3100, 3700, 185, 560, 70, 24)]
_FORME = PchipInterpolator([0, 70, 125, 190, 260, 335, 415, 510, 630, 780, 980, 1200], [430, 428, 417, 380, 322, 252, 186, 122, 66, 27, 5, 0], extrapolate=False)
def dome(x, y):
    """la hauteur du puy de Dôme au-dessus du plateau : un dôme aux flancs raides, creusé de ravines qui partent du sommet"""
    a, b = np.asarray(x, float) - DOME[0], np.asarray(y, float) - DOME[1]; r, w = np.hypot(a / 1.03, b * .985), np.arctan2(b, a); c, s = np.cos(w), np.sin(w)
    f = bruit(c * 2.1 + 9, s * 2.1 + 9, 1., 201, 3); g = bruit(c * 7.5 + 40, s * 7.5 + 40, 1., 202, 3); r_ = r * (1 + .15 * f * liss(60, 420, r)) + 46 * g * liss(110, 260, r) * liss(900, 420, r); q = np.nan_to_num(_FORME(np.clip(r_, 0, 1200)))
    return q + bruit(x, y, 70, 203, 3) * 16 * liss(120, 300, r) * liss(1100, 700, r)
def cones(x, y):
    """les autres volcans : des cônes de scories, certains avec leur cratère"""
    z = np.zeros(np.shape(x))
    for k, (_, X, Y, H, R, rc, creux) in enumerate(PUYS):
        a, b = np.asarray(x, float) - X, np.asarray(y, float) - Y; r = np.hypot(a, b)
        if not (r < R * 1.25).any(): continue
        w = np.arctan2(b, a); r = r * (1 + .20 * bruit(np.cos(w) * 1.8 + 9 + k, np.sin(w) * 1.8 + 9, 1., 210 + k, 3) + .07 * np.cos(2 * w + k)); t = np.clip(r / R, 0, 1); haut = .16 if rc else .20
        q = np.where(t < haut, 1 - .10 * (t / haut) ** 2, .90 * ((1 - t) / (1 - haut)) ** 1.42) * H
        if rc: q = q - creux * np.clip(1 - (r / rc) ** 2, 0, 1) ** .8 * (1 + .5 * np.cos(w - 2.6 * k))
        z = np.maximum(z, q)
    return z
def plateau(x, y):
    """le pays entre les volcans : une vallée ouverte à l'est, des hauteurs boisées à l'ouest et au nord"""
    return 24 + 92 * liss(-150, -950, x) + 62 * liss(560, 2100, y) + 62 * liss(1000, 2500, x) + 78 * liss(-900, -2700, y) + 74 * bruit(x, y, 760, 220, 4) * liss(500, 1500, np.hypot(x - 200, y - 100)) + 26 * bruit(x, y, 230, 221, 3)
def lointain(x, y): return np.maximum(plateau(x, y) + np.maximum(dome(x, y), cones(x, y)), 6.)
X0, X1, Y0, Y1 = relief.GX, relief.GX + relief.GL, -relief.GZ - relief.GH, -relief.GZ   # le pays du petit col (relief.py)
def hauteur_calculee(x, y):
    """le terrain (lent : passer par sol(), qui le lit dans une grille)"""
    x, y = np.asarray(x, float), np.asarray(y, float); b = np.minimum(np.minimum(x - X0, X1 - x), np.minimum(y - Y0, Y1 - y)); z = np.zeros(x.shape); k = liss(4, 190, b); m = k > 0
    if m.any(): z[m] = RE.hauteur(x[m], -y[m])
    q = k < 1; w = np.zeros(x.shape)
    if q.any(): w[q] = lointain(x[q], y[q])
    return z * k + w * (1 - k)
GRILLES = (("fine", -150, 480, -70, 460, 1.5), ("moyenne", -390, 792, -486, 708, 4.), ("puys", 1100, 4300, -4700, 4300, 20.), ("large", -9000, 9000, -9000, 9000, 50.))
def _grilles():
    r_ = {}; E = ThreadPoolExecutor(6)
    for n, x0, x1, y0, y1, p in GRILLES:
        gx, gy = np.arange(x0, x1 + p, p), np.arange(y0, y1 + p, p); r_[n] = np.concatenate(list(E.map(lambda L: hauteur_calculee(*np.meshgrid(gx, L)), np.array_split(gy, max(1, len(gy) * len(gx) // 30000))))).astype("f4")
    return r_
_G = None
def sol(x, y):
    """la hauteur du terrain, partout : lue dans des grilles, de la plus fine à la plus large"""
    global _G
    if _G is None: _G = garder("grilles", _grilles, "col_pays.py", "relief.py", "trace.py")
    x, y = np.asarray(x, float), np.asarray(y, float); z = np.full(x.shape, np.nan)
    for n, x0, x1, y0, y1, p in GRILLES:
        m = np.isnan(z) & (x >= x0) & (x <= x1) & (y >= y0) & (y <= y1)
        if m.any(): z[m] = map_coordinates(_G[n], [(y[m] - y0) / p, (x[m] - x0) / p], order=1, mode="nearest")
    return np.where(np.isnan(z), 40., z)


# ---- la bande de 12 m de chaque côté de la route : le profil en travers, exact
BORD = 12.
def bande(u, o):
    """la hauteur du sol au mètre u, à l'écart o (|o| <= 12) : le vrai terrain ; derrière un mur, la terre est à sa hauteur, puis rejoint la pente"""
    u, o = np.broadcast_arrays(np.asarray(u, float), np.asarray(o, float)); a = np.abs(o); q = pos(u, o); z = RE.hauteur(q[..., 0].ravel(), -q[..., 1].ravel()).reshape(u.shape); r = alt(u)
    for c in (1, -1):
        O, H = mur(u, c); m = (o * c > 0) & (H > 0); devant = a <= O + .06; plat = r - .05 * liss(DEMI, DEMI + .5, a); z = np.where(m & devant, plat, np.where(m, np.maximum(z, r + H * liss(O + 5.5, O + 1.5, a) - .02), z))
    return z


# ---- l'ombre d'un nuage, posée sur la colline d'en face : le pré et ses bouleaux se détachent devant
def nuage(x, y):
    """0 au soleil, 1 sous le nuage"""
    x, y = np.asarray(x, float), np.asarray(y, float); return liss(1.12, .62, np.hypot((x - 212) / 112, (y - 128) / 92) + .55 * bruit(x, y, 58, 251, 3))


# ---- ce qui couvre le pays : les bois, les parcelles
_OG = ([0, 560, 640, 690, 735, 765, 800, 850, 905, 940, N], [16, 14, 10, 8.6, 9.2, 11.5, 17, 27, 60, 70, 60]); _OD = ([0, 560, 640, 900, 960, N], [70, 60, 84, 84, 60, 60])
def ouvert(u, o): """jusqu'où le pays est dégagé, de ce côté de la route"""; return np.where(o > 0, np.interp(u, *_OG), np.interp(u, *_OD))
def parcelles(x, y):
    """les prés du bocage : -> le numéro de la parcelle, la distance à sa haie. Des bandes inégales, tournées, un peu courbées"""
    x, y = np.asarray(x, float), np.asarray(y, float); X = x + 40 * bruit(x, y, 330, 231, 2); Y = y + 40 * bruit(x, y, 330, 232, 2); zone = np.floor(bruit(x, y, 900, 233, 1) * 5); a = .35 + zone * .55; p, q = X * np.cos(a) + Y * np.sin(a), -X * np.sin(a) + Y * np.cos(a)
    L, l = 118., 74.; j = np.floor(q / l); dec = np.mod(np.sin(j * 12.9 + zone * 3.1) * 437.5, 1) * L; i = np.floor((p + dec) / L); f, g = np.mod((p + dec) / L, 1) * L, np.mod(q / l, 1) * l; n = np.mod(np.abs(np.sin(i * 127.1 + j * 311.7 + zone * 74.7) * 43758.5), 1); return n, np.minimum(np.minimum(f, L - f), np.minimum(g, l - g))
def boise(x, y, z=None):
    """la part de bois, de 0 à 1, dans le pays autour (pas au bord de la route du col : ouvert)"""
    x, y = np.asarray(x, float), np.asarray(y, float); z = sol(x, y) if z is None else z; e = 14.; p = np.hypot(sol(x + e, y) - sol(x - e, y), sol(x, y + e) - sol(x, y - e)) / (2 * e); n = bruit(x, y, 420, 240, 4) + .35 * bruit(x, y, 90, 241, 3)
    b = np.maximum(liss(.02, .07, n), liss(.20, .33, p + .5 * n)); d = np.hypot(x - DOME[0], y - DOME[1]); r = bruit(x, y, 150, 242, 4)
    w = np.arctan2(y - DOME[1], x - DOME[0]); c = bruit(np.cos(w) * 7.5 + 40, np.sin(w) * 7.5 + 40, 1., 202, 3); b = np.where(d < 1250, np.maximum(b, liss(1150, 850, d + 500 * r)) * liss(352, 316, z + 90 * r - 170 * c + 26 * bruit(x, y, 34, 243, 2)), b)   # le puy de Dôme : la forêt monte à mi-pente, puis l'herbe
    return b


if __name__ == "__main__":
    import time; t = time.time(); sys.stdout.reconfigure(encoding="utf8"); print(N, "m ; le sol au mètre 705 :", sol(*pos(np.array([705.]), np.array([0.])).T), alt(705), round(time.time() - t, 1), "s")
