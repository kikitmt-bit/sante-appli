"""Le petit col repeint, le pays : la vraie route du col (trace.py, relief.py : rien n'y change), ce qui la borde, et tout autour le pays des volcans.
Les mêmes noms que japon_pays.py : les outils du Japon (arbres, bâti, ciel) s'en servent tels quels (col.py les branche ici).
Repère de l'atelier : x vers l'est, y vers le nord, h la hauteur. Dans le jeu : X = x, Z = -y, Y = h.
Le long du tour : u, le mètre du jeu (0 à 2197, une boucle) ; o, l'écart à l'axe de la route, positif à GAUCHE. On roule à droite."""
from concurrent.futures import ThreadPoolExecutor
from contextlib import contextmanager
from pathlib import Path
import hashlib, inspect, os, sys, threading
import numpy as np
from scipy.interpolate import PchipInterpolator
from scipy.ndimage import gaussian_filter1d, map_coordinates
from scipy.spatial import cKDTree
import relief, trace

ICI = Path(__file__).resolve().parent; GARDE = ICI.parent / "dist" / "col-garde"; GARDE.mkdir(parents=True, exist_ok=True)
ALT0 = 0.; DEMI = 2.1   # la demi-largeur du goudron de la route du col ; la route de la vallée : 2,8 (demi)
AZ, EL = np.radians(236), np.radians(31); APRES_MIDI = np.array([np.cos(EL) * np.cos(AZ), np.cos(EL) * np.sin(AZ), np.sin(EL)])   # la fin d'après-midi, au sud-ouest : le même que code/monde/col.js
SOIR = np.array([np.cos(np.radians(15)) * np.cos(AZ), np.cos(np.radians(15)) * np.sin(AZ), np.sin(np.radians(15))])   # le couchant : du même côté, plus bas
_ICI = threading.local()   # à chaque fil de calcul son heure : J.SOLEIL est celui de l'après-midi, sauf le temps d'un « with J.couchant(): »
def __getattr__(nom):
    if nom == "SOLEIL": return getattr(_ICI, "soleil", APRES_MIDI)
    raise AttributeError(nom)
@contextmanager
def couchant():
    """le temps d'un calcul, le soleil est celui du couchant"""
    avant = getattr(_ICI, "soleil", APRES_MIDI); _ICI.soleil = SOIR
    try: yield
    finally: _ICI.soleil = avant
liss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((np.asarray(x, float) - a) / (b - a), 0, 1))
v3 = lambda *c: np.array(c, float)


_textes = lambda *f: [inspect.getsource(g) for g in f]   # une clé : le texte de ces fonctions
def garder(nom, f, *cles):
    """le résultat de f, gardé dans dist/ tant que rien de ce dont il dépend ne change"""
    c = hashlib.md5(repr([(ICI / k).read_bytes() if isinstance(k, str) and k.endswith(".py") else k for k in cles]).encode()).hexdigest()[:10]; p = GARDE / f"{nom}-{c}.npz"
    if not p.exists():
        r = f(); t = p.with_name(f"en-cours-{os.getpid()}-{nom}.npz"); np.savez(t, **r); os.replace(t, p)
        for v in GARDE.glob(nom + "-??????????.npz"):
            try: v == p or v.unlink()
            except OSError: pass   # un autre programme le lit encore
    with np.load(p, allow_pickle=True) as z: return {k: z[k] for k in z.files}


# ---- le chemin du tour : l'axe des routes qu'il emprunte (la vallée V, puis le col C, puis V), au pas d'un mètre du jeu : u est exactement le mètre de l'écran de course
RE = relief.Relief(); LIGNES = RE.lignes; PONT = RE.ponts[0]; _ligne = lambda n: next(l.P for l in LIGNES if l.nom == n)
_plat = lambda P: np.c_[P[:, 0], -P[:, 1], P[:, 2]]
def _tour():
    X, Z, _ = trace.chemin(); q = np.c_[X, -Z]; V, C = _plat(PONT["P"]), _plat(_ligne("C")); ici = lambda L, p: int(np.hypot(*(L[:, :2] - p).T).argmin()); k0, k1, k2 = ici(V, (trace.DEPART[0], -trace.DEPART[1])), ici(V, C[0, :2]), ici(V, C[-1, :2]); n = len(q)
    A = np.concatenate([V[k0:k1], C, V[k2 + 1:k0 + 1]]); s = np.r_[0, np.cumsum(np.hypot(*np.diff(A[:, :2], axis=0).T))]; coins = [k1 - k0, k1 - k0 + len(C) - 1]; r = np.zeros(n); i0 = 0   # A : l'axe, d'un bout à l'autre du tour, ses deux carrefours en angle vif
    for m in range(n):   # le point de l'axe en face de chaque mètre, sans jamais sauter d'une branche à l'autre
        L = np.arange(max(0, i0 - 3), min(len(A), i0 + 8)); i = L[np.hypot(*(A[L, :2] - q[m]).T).argmin()]; i0 = max(i0, i) if m else i; r[m] = i
    for c in coins:   # au carrefour, le cycliste coupe l'angle : l'axe avance régulièrement
        m = int(np.hypot(*(q - A[c, :2]).T).argmin()); a, b = m - 17, m + 17; pr = lambda m_: int(np.hypot(*(A[max(0, c - 60):c + 60, :2] - q[m_]).T).argmin()) + max(0, c - 60); r[a:b + 1] = np.interp(np.arange(a, b + 1), [a, b], [pr(a), pr(b)])
    t = np.zeros(n)
    for m in range(n):   # à la décimale près
        i = int(np.clip(round(r[m]), 1, len(A) - 2)); w = (A[i + 1] - A[i - 1])[:2]; w = w / np.hypot(*w); proche = min(abs(m - int(np.hypot(*(q - A[c, :2]).T).argmin())) for c in coins) <= 17; t[m] = np.interp(r[m], np.arange(len(A)), s) if proche else s[i] + (q[m] - A[i, :2]) @ w
    t = np.maximum.accumulate(t); t[0] = max(t[0], 0); B = np.stack([np.interp(t, s, A[:, k]) for k in range(3)], 1); u = np.interp(t, s, np.arange(len(A))); c = np.where((u > coins[0]) & (u < coins[1]), u - coins[0], np.nan); return dict(P=B[:, :2], h=B[:, 2], c=c)
_T = garder("tour", _tour, "trace.py", "relief.py", 4); P, h, COL_ = _T["P"], _T["h"], _T["c"]; N = len(P); arbre = cKDTree(P); PENTE = (np.roll(h, -1) - np.roll(h, 1)) / 2
TA = np.roll(P, -1, 0) - np.roll(P, 1, 0); TA /= np.hypot(*TA.T)[:, None]; GA = np.stack([-TA[:, 1], TA[:, 0]], 1)   # la direction de la route ; sa gauche
_w = np.arctan2(TA[:, 1], TA[:, 0]); COURBE = gaussian_filter1d((np.roll(_w, -1) - np.roll(_w, 1) + np.pi) % (2 * np.pi) - np.pi, 3, mode="wrap") / 2   # positive : ça tourne à gauche
SUR_C = ~np.isnan(COL_); OUEST, EST = int(np.flatnonzero(SUR_C)[0]), int(np.flatnonzero(SUR_C)[-1]) + 1   # les deux carrefours : V devient C, C devient V
DEMIS = np.where(SUR_C, 2.1, 2.8); demi = lambda u: DEMIS[np.mod(np.asarray(u, float), N).astype(int)]   # la demi-largeur du goudron
def du_col(c): """un mètre de la route du col -> le mètre du tour"""; k = np.flatnonzero(SUR_C); return np.interp(c, COL_[k], k)
def deplier(u, milieu): """le même mètre, compté sans couper à la ligne : à moins d'un demi-tour de « milieu »"""; return u + N * np.round((milieu - u) / N)
bout = lambda a, b, pas=1: P[np.arange(int(np.floor(a)), int(np.ceil(b)), pas) % N]   # les points de l'axe de a à b
def pos(u, o=0.):
    """un point (x, y) : le mètre u, à o mètres à gauche de l'axe"""
    u = np.mod(np.asarray(u, float), N); i = np.minimum(np.floor(u).astype(int), N - 1); j = (i + 1) % N; f = np.asarray(u - i)[..., None]; return P[i] * (1 - f) + P[j] * f + (GA[i] * (1 - f) + GA[j] * f) * np.asarray(o, float)[..., None]
alt = lambda u: np.interp(np.mod(u, N), np.arange(N + 1), np.r_[h, h[0]])
def _place(P, TA, GA, arbre, x, y):
    q = np.stack([np.ravel(x), np.ravel(y)], 1).astype(float); d, i = arbre.query(q, workers=-1); v = q - P[i]; t, g = (v * TA[i]).sum(1), (v * GA[i]).sum(1); d = np.where(np.abs(t) < .75, np.sqrt(np.maximum(d * d - t * t, 0)), d); return d, i + np.clip(t, -.75, .75), np.where(g < 0, -d, d)
def place(x, y):
    """-> la distance à l'axe, le mètre (avec ses décimales), l'écart signé (positif à gauche)"""
    d, u, o = _place(P, TA, GA, arbre, x, y); return d, np.mod(u, N), o


# ---- les routes et les chemins qui partent du tour, et le ruisseau : ils ont leur propre dessin sur leurs premiers mètres
class Ruban:
    """un bout de route qui n'est pas le tour : son axe (x, y), sa hauteur, sa demi-largeur ; il part du tour"""
    def __init__(s, nom, L, demi, sorte): s.nom, s.demi, s.sorte = nom, demi, sorte; s.P, s.h, s.N = L[:, :2], L[:, 2], len(L); s.TA = np.gradient(s.P, axis=0); s.TA /= np.hypot(*s.TA.T)[:, None]; s.GA = np.stack([-s.TA[:, 1], s.TA[:, 0]], 1); s.arbre = cKDTree(s.P); s.u = float(place(*s.P[:1].T)[1][0])   # u : où il touche le tour
    def pos(s, u, o=0.): u = np.clip(u, 0, s.N - 1.001); i = np.floor(u).astype(int); f = np.asarray(u - i)[..., None]; return s.P[i] * (1 - f) + s.P[i + 1] * f + (s.GA[i] * (1 - f) + s.GA[i + 1] * f) * np.asarray(o, float)[..., None]
    def place(s, x, y): return _place(s.P, s.TA, s.GA, s.arbre, x, y)
    def alt(s, u): return np.interp(u, np.arange(s.N), s.h)
def _rubans():
    V = _plat(PONT["P"]); ici = lambda p: int(np.hypot(*(V[:, :2] - p).T).argmin()); a, b = ici(P[OUEST]), ici(P[EST]); E = _plat(_ligne("E")); k = int(np.hypot(*(E[:, :2] - (182, -51)).T).argmin()); L = {n: _plat(_ligne(n)) for n in "RFSB"}
    return {"VO": Ruban("VO", V[a:a + 260], 2.8, "grande"), "VE": Ruban("VE", V[b:max(b - 260, 0):-1], 2.8, "grande"), "R": Ruban("R", L["R"][:300], 2.1, "route"), "F": Ruban("F", L["F"][:110], 1.3, "terre"), "S": Ruban("S", L["S"][:110], .95, "terre"), "B": Ruban("B", L["B"], 1.2, "terre"), "EN": Ruban("EN", E[k:max(0, k - 110):-1], 1.25, "eau"), "ES": Ruban("ES", E[k:k + 110], 1.25, "eau")}
RUBANS = _rubans()
PONT_ = tuple(float(place(*(PONT["P"][k, 0:2] * [1, -1])[:, None])[1][0]) for k in (PONT["a"], PONT["b"], int(round(PONT["i"]))))   # le début et la fin du tablier, le milieu de l'arche, au mètre du tour


# ---- où est le goudron, la terre, l'eau : la distance à leur bord (négative dessus), les coins des carrefours arrondis, lue dans des grilles
CHAMPS = (("pres", -90, 530, -95, 385, .25), ("autour", -420, 820, -500, 720, 1.5))
def _champs():
    r_ = {}; dur_, sec = [i for i, l in enumerate(LIGNES) if l.sorte not in ("terre", "eau")], [i for i, l in enumerate(LIGNES) if l.sorte != "eau"]; eau_ = [i for i, l in enumerate(LIGNES) if l.sorte == "eau"]
    for n, x0, x1, y0, y1, p in CHAMPS:
        gx, gy = np.arange(x0, x1 + p, p), np.arange(y0, y1 + p, p); M = np.zeros((4, len(gy), len(gx)), "f4")
        for L in np.array_split(np.arange(len(gy)), max(1, len(gy) * len(gx) // 250000)):
            X, Y = np.meshgrid(gx, gy[L]); E, _, A, B = RE.bords(X.ravel(), -Y.ravel()); d, f = RE.fondu(E, A, B, dur_), RE.fondu(E, A, B, sec); f = np.minimum(d, f + relief.POINTE * np.exp(-np.maximum(d, 0) / .12)); M[:, L] = np.stack([d, f, E[eau_].min(0), np.minimum(E[sec].min(0), 60)]).reshape(4, len(L), len(gx))
        r_[n] = np.clip(M, -9, 60)
    return r_
_CH = None
def champs_(x, y):
    """-> la distance au bord du goudron, au bord de tout ce qui se roule (chemins compris), au bord de l'eau"""
    global _CH
    if _CH is None: _CH = garder("champs", _champs, "trace.py", "relief.py", repr(CHAMPS))
    x, y = np.asarray(x, float), np.asarray(y, float); r = np.full((3, x.size), 60.); x, y = x.ravel(), y.ravel(); fait = np.zeros(x.size, bool)
    for n, x0, x1, y0, y1, p in CHAMPS:
        m = ~fait & (x >= x0) & (x <= x1) & (y >= y0) & (y <= y1)
        if m.any(): c = [(y[m] - y0) / p, (x[m] - x0) / p]; r[:, m] = [map_coordinates(_CH[n][k], c, order=1, mode="nearest") for k in range(3)]; fait |= m
    return r


# ---- ce qui borde la route (les murs, les barrières, les bois) est écrit dans col_lieux.py. côté : +1 à gauche, -1 à droite
def mur(u, cote):
    """l'écart et la hauteur du mur au mètre u (0 : pas de mur) ; ses bouts descendent en 9 m, jusqu'au sol"""
    import col_lieux as K; u = np.mod(np.asarray(u, float), N); O, H = np.full(u.shape, 3.6), np.zeros(u.shape)
    for a, b, c, o, hm, _ in K.MURS:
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
GRILLES = (("fine", -190, 640, -190, 460, 1.5), ("moyenne", -390, 792, -486, 708, 4.), ("puys", 1100, 4300, -4700, 4300, 20.), ("large", -9000, 9000, -9000, 9000, 50.))
def _grilles():
    r_ = {}; E = ThreadPoolExecutor(6)
    for n, x0, x1, y0, y1, p in GRILLES:
        gx, gy = np.arange(x0, x1 + p, p), np.arange(y0, y1 + p, p); r_[n] = np.concatenate(list(E.map(lambda L: hauteur_calculee(*np.meshgrid(gx, L)), np.array_split(gy, max(1, len(gy) * len(gx) // 30000))))).astype("f4")
    return r_
_G = None
def sol(x, y):
    """la hauteur du terrain, partout : lue dans des grilles, de la plus fine à la plus large"""
    global _G
    if _G is None: _G = garder("grilles", _grilles, "relief.py", "trace.py", repr((GRILLES, PUYS, DOME)), *_textes(bruit, dome, cones, plateau, lointain, hauteur_calculee))
    x, y = np.asarray(x, float), np.asarray(y, float); z = np.full(x.shape, np.nan)
    for n, x0, x1, y0, y1, p in GRILLES:
        m = np.isnan(z) & (x >= x0) & (x <= x1) & (y >= y0) & (y <= y1)
        if m.any(): z[m] = map_coordinates(_G[n], [(y[m] - y0) / p, (x[m] - x0) / p], order=1, mode="nearest")
    return np.where(np.isnan(z), 40., z)


# ---- le sol exact, au bord des routes
BORD = 12.
def haut(x, y, u, o):
    """la hauteur exacte du sol en des points dont on connaît le mètre et l'écart ; derrière un mur, la terre est à sa hauteur, puis rejoint la pente"""
    x, y, u, o = (np.asarray(v, float) for v in (x, y, u, o)); a = np.abs(o); z = RE.hauteur(x.ravel(), -y.ravel()).reshape(x.shape); r = alt(u); D = demi(u)
    for c in (1, -1):
        O, H = mur(u, c); m = (o * c > 0) & (H > 0) & (a < BORD); devant = a <= O + .19; plat = r - .05 * liss(D, D + .5, a); z = np.where(m & devant, plat, np.where(m, np.maximum(z, r + H * liss(O + 5.5, O + 1.5, a) - .02), z))
    return z
def bande(u, o):
    """la même chose, au mètre u, à l'écart o (|o| <= 12)"""
    u, o = np.broadcast_arrays(np.asarray(u, float), np.asarray(o, float)); q = pos(u, o); return haut(q[..., 0], q[..., 1], u, o)


# ---- l'ombre des nuages, posée sur le pays : le premier est celui de l'image, sur la colline d'en face ; les autres donnent de la profondeur au loin, hors du tour
NUAGES = ((212, 128, 112, 92), (50, -225, 170, 78), (650, 140, 115, 150), (-215, 60, 105, 120), (420, 470, 170, 90))
def nuage(x, y):
    """0 au soleil, 1 sous un nuage"""
    x, y = np.asarray(x, float), np.asarray(y, float); r = np.min([np.hypot((x - X) / a, (y - Y) / b) for X, Y, a, b in NUAGES], 0); return liss(1.12, .62, r + .55 * bruit(x, y, 58, 251, 3))


# ---- ce qui couvre le pays : les bois, les parcelles
def parcelles(x, y):
    """les prés du bocage : -> le numéro de la parcelle, la distance à sa haie. Des bandes inégales, tournées, un peu courbées"""
    x, y = np.asarray(x, float), np.asarray(y, float); X = x + 40 * bruit(x, y, 330, 231, 2); Y = y + 40 * bruit(x, y, 330, 232, 2); zone = np.floor(bruit(x, y, 900, 233, 1) * 5); a = .35 + zone * .55; p, q = X * np.cos(a) + Y * np.sin(a), -X * np.sin(a) + Y * np.cos(a)
    L, l = 118., 74.; j = np.floor(q / l); dec = np.mod(np.sin(j * 12.9 + zone * 3.1) * 437.5, 1) * L; i = np.floor((p + dec) / L); f, g = np.mod((p + dec) / L, 1) * L, np.mod(q / l, 1) * l; n = np.mod(np.abs(np.sin(i * 127.1 + j * 311.7 + zone * 74.7) * 43758.5), 1); return n, np.minimum(np.minimum(f, L - f), np.minimum(g, l - g))
def boise(x, y, z=None):
    """la part de bois, de 0 à 1, dans le pays autour (pas au bord du tour : col_lieux.py)"""
    x, y = np.asarray(x, float), np.asarray(y, float); z = sol(x, y) if z is None else z; e = 14.; p = np.hypot(sol(x + e, y) - sol(x - e, y), sol(x, y + e) - sol(x, y - e)) / (2 * e); n = bruit(x, y, 420, 240, 4) + .35 * bruit(x, y, 90, 241, 3)
    b = np.maximum(liss(.02, .07, n), liss(.20, .33, p + .5 * n)); d = np.hypot(x - DOME[0], y - DOME[1]); r = bruit(x, y, 150, 242, 4)
    w = np.arctan2(y - DOME[1], x - DOME[0]); c = bruit(np.cos(w) * 7.5 + 40, np.sin(w) * 7.5 + 40, 1., 202, 3); b = np.where(d < 1250, np.maximum(b, liss(1150, 850, d + 500 * r)) * liss(352, 316, z + 90 * r - 170 * c + 26 * bruit(x, y, 34, 243, 2)), b)   # le puy de Dôme : la forêt monte à mi-pente, puis l'herbe
    return b


if __name__ == "__main__":
    import time; t = time.time(); sys.stdout.reconfigure(encoding="utf8"); print(N, "m ; carrefours", OUEST, EST, "; pont", np.round(PONT_, 1), "; les chemins", {k: round(r.u, 1) for k, r in RUBANS.items()}); print("le pas de l'axe :", np.hypot(*np.diff(P, axis=0).T).min().round(2), np.hypot(*np.diff(P, axis=0).T).max().round(2))
    x, y = P.T; print("sol - route :", np.abs(sol(x, y) - h).max().round(2), "; exact :", np.abs(haut(x, y, np.arange(N), np.zeros(N)) - h).max().round(2)); d = champs_(x, y); print("goudron sous l'axe :", d[0].max().round(2), "; sur la courbure", np.abs(COURBE).max().round(2), round(time.time() - t, 1), "s"); print([round(float(du_col(c)), 1) for c in (664, 684, 705, 806, 906)])
