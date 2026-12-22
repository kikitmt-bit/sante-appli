"""Le tracé du petit col : les routes du pays (notre tour n'en prend qu'une partie) et le chemin du cycliste.

Repère : x vers l'est, z vers le sud, y la hauteur, en mètres. Une route = des points de passage (x, z, y, rayon du virage).
Une route qui en croise une autre plus de 3 m au-dessus passe sur un pont, sans rien d'autre à écrire.
    V  la route de la vallée : plus large, avec une ligne au milieu ; elle traverse tout le pays
    C  la route du col : elle quitte V à l'ouest, monte (le lacet noué repasse au-dessus de lui-même), puis redescend, enjambe V et la rejoint à l'est
    R  la route des crêtes : elle part du col, à gauche, d'équerre
    F, P, B  des chemins de terre : dans le bois à la sortie d'une épingle, dans les prés
Le tour : V d'est en ouest (sous le pont), à droite dans C, le col, la descente, le pont, la petite boucle de la plaine, à gauche dans V."""
import numpy as np
from scipy.spatial import cKDTree

VALLEE = [(412, 36, 1.2), (356, 40, 3.2, 60), (300, 42, .2, 80), (226, 53, 3.4, 90), (140, 50, -.6, 90), (62, 39, 3, 80), (0, 47, 1.2)]
MONTEE = [(0, 47, 1.2), (-4, 18, 1.7, 60), (-7, -40, 4.8, 70), (2, -104, 9.4, 34), (30, -138, 12.2, 40), (110, -147, 17.4, 60),
          (208, -146, 23.6, 18), (208, -110, 26, 18), (172, -110, 28.2, 18), (172, -146, 30.6, 60), (172, -188, 33.6, 20), (112, -196, 37, 70), (52, -204, 42.2, 60), (-14, -206, 46.8, 14), (-14, -239, 48.6, 14),
          (52, -246, 52, 70), (120, -264, 57.4, 70), (182, -289, 63.4, 50), (236, -299, 66, 24)]
DESCENTE = [(268, -268, 63.6, 26), (336, -256, 58.6, 60), (424, -238, 52, 21), (418, -190, 48.2, 21), (318, -172, 41, 60), (276, -164, 37.6, 21), (282, -118, 34, 21), (344, -106, 29, 60), (424, -98, 23, 20),
            (418, -52, 19.4, 20), (346, -34, 13.8, 50), (302, -22, 10.4, 24), (300, 42, 7.4, 50), (301, 82, 5.4, 24), (338, 106, 3, 40), (384, 98, 2.6, 34), (416, 76, 1.2, 24), (412, 36, 1.2)]
SUITE_V = [(1000, 30, 20), (860, 20, 14, 80), (640, 16, 7, 90), (520, 22, 3, 90), (456, 30, 1.6, 90)]
OUEST_V = [(-70, 58, 2.8, 90), (-170, 46, 6, 90), (-420, 60, 16, 90), (-520, 40, 22)]
CRETES = [(236, -299, 66), (268, -326, 66.6, 60), (322, -338, 65.4, 60), (366, -364, 61.5, 60), (396, -404, 57, 60), (470, -470, 44, 60), (600, -540, 30)]   # au col, elle part à gauche
BOIS = [(-14, -206, 46.8), (-44, -205, 48.6, 30), (-78, -222, 52.4, 30), (-108, -262, 61, 40), (-150, -300, 74)]
PRE = [(384, 98, 2.6), (404, 128, 3.8, 40), (450, 146, 5.6, 40), (600, 160, 9)]
CHAMP = [(140, 50, -.6), (147, 22, 1.2, 30), (128, -20, 4.8, 40), (100, -58, 9.5, 30), (86, -84, 13)]
DEPART = (236, 52)   # la ligne de départ, sur V


def flouter(v, sigma, boucle=False):
    """moyenne en cloche le long de la ligne ; ses deux bouts ne bougent pas"""
    n = int(3 * sigma); k = np.exp(-.5 * (np.arange(-n, n + 1) / sigma) ** 2); k /= k.sum()
    b = np.r_[v[-n:], v, v[:n]] if boucle else np.r_[2 * v[0] - v[n:0:-1], v, 2 * v[-1] - v[-2:-n - 2:-1]]
    return np.convolve(b, k, "valid")


def arrondie(pts, flou=5.):
    """les points de passage -> une ligne au pas d'un mètre (x, z, y). Un virage serré (rayon donné, 30 m au plus) garde son rayon ; un virage doux prend toute la place
    jusqu'à la moitié du bout droit : la route tourne toujours un peu, jamais « une droite, un coude, une droite »"""
    P, R = [np.array(pts[0][:3], float)], [0]
    for i, p in enumerate(pts[1:], 1):   # un bout de plus de 46 m se courbe un peu, dans le sens du virage d'avant
        a, b = P[-1][:2], np.array(p[:2], float); d = b - a; w = a - P[-2][:2] if len(P) > 1 else np.array(pts[min(i + 1, len(pts) - 1)][:2]) - b
        if np.hypot(*d) > 46: P.append(np.array([*((a + b) / 2 - np.sign((w[0] * d[1] - w[1] * d[0]) * (1 if len(P) > 1 else -1) or 1) * np.array([-d[1], d[0]]) / 40), np.nan])); R.append(99)
        P.append(np.array(p[:3], float)); R.append(p[3] if len(p) > 3 else 0)
    L = [P[0]]; n = len(P); demi, lu = np.zeros(n), np.array([np.hypot(*(b - a)[:2]) for a, b in zip(P[:-1], P[1:])]); pris = np.zeros(n)
    for i in range(1, n - 1):
        u, v = P[i - 1][:2] - P[i][:2], P[i + 1][:2] - P[i][:2]; demi[i] = np.arccos(np.clip(-(u @ v) / lu[i - 1] / lu[i], -1, 1)) / 2
        if R[i] <= 30: pris[i] = min(R[i] * np.tan(demi[i]), lu[i - 1] * .5, lu[i] * .5)
    reste = lambda i, k: lu[min(i, k)] - pris[k] if pris[k] else lu[min(i, k)] * (.5 if 0 < k < n - 1 else .9)   # ce que le voisin k laisse libre
    for i in range(1, n - 1):
        b = P[i][:2]; u, v = P[i - 1][:2] - b, P[i + 1][:2] - b; u, v = u / np.hypot(*u), v / np.hypot(*v); t = pris[i] or min(reste(i, i - 1), reste(i, i + 1)); r = t / max(np.tan(demi[i]), 1e-6)
        if demi[i] < .002 or r < 1: L.append(P[i]); continue
        o = b + (u + v) / np.hypot(*(u + v)) * np.hypot(t, r); A = b + u * t - o; B = b + v * t - o; a0 = np.arctan2(A[1], A[0]); d = (np.arctan2(B[1], B[0]) - a0 + np.pi) % (2 * np.pi) - np.pi
        m = max(2, int(abs(d) * r)); m += m % 2
        for k in range(m + 1): w = a0 + d * k / m; L.append(np.array([o[0] + r * np.cos(w), o[1] + r * np.sin(w), P[i][2] if k == m // 2 else np.nan]))
    L = np.array(L + [P[-1]]); d = np.r_[0, np.cumsum(np.hypot(*np.diff(L[:, :2], axis=0).T))]; ok = ~np.isnan(L[:, 2]); s = np.linspace(0, d[-1], int(round(d[-1])) + 1)
    return np.c_[flouter(np.interp(s, d, L[:, 0]), flou), flouter(np.interp(s, d, L[:, 1]), flou), flouter(np.interp(s, d[ok], L[ok, 2]), 16)]


def embranchement(C, pts, droit=9):
    """une route qui part de C : du point de C le plus proche du premier point donné, d'équerre sur quelques mètres, puis vers les autres points"""
    k = int(np.clip(np.hypot(*(C[:, :2] - pts[0][:2]).T).argmin(), 3, len(C) - 4)); w = (C[k + 3] - C[k - 3])[:2]; n = np.array([-w[1], w[0]]) / np.hypot(*w); vers = np.array(pts[1][:2]) - C[k, :2]; n *= np.sign(n @ vers)
    y = C[k, 2] + (pts[1][2] - C[k, 2]) * min(1, droit / np.hypot(*vers)) * .5; return arrondie([tuple(C[k]), (*(C[k, :2] + n * droit), y, 16), *pts[1:]], 3.)[2:]   # son bout rond reste sous la route de C


class Ligne:
    """un bout de route : P (x, z, y au pas d'un mètre), demi (la demi-largeur du revêtement), sorte (« route », « grande », « terre »), coupes (début, fin : coupé net par un pont)"""
    def __init__(s, nom, P, demi, sorte="route", coupes=(False, False)):
        s.nom, s.P, s.demi, s.sorte, s.coupes, s.n = nom, P, demi, sorte, coupes, len(P); s.arbre = cKDTree(P[:, :2])

    def place(s, x, z, loin=np.inf):
        """pour des points (x, z) : la distance à l'axe (1000 au-delà de « loin »), l'abscisse le long de la ligne, la hauteur de la route en face, le côté (+ = à droite), la direction qui s'en éloigne (x, z)"""
        q = np.c_[x, z]; i = s.arbre.query(q, workers=-1, distance_upper_bound=loin)[1]; vu = i < s.n
        if not vu.all():
            T = [np.full(len(q), v, float) for v in (1e3, 0, 0, 1, 0, 0)]
            if vu.any():
                for t, v in zip(T, s.place(q[vu, 0], q[vu, 1])): t[vu] = v
            return tuple(T)
        D = np.full(len(q), 1e9); U, C, GX, GZ = np.zeros((4, len(q)))
        for k in (np.maximum(i - 1, 0), np.minimum(i, s.n - 2)):
            a = s.P[k, :2]; w = s.P[k + 1, :2] - a; t = np.clip(((q - a) * w).sum(1) / (w * w).sum(1), 0, 1); r = q - a - w * t[:, None]; d = np.hypot(*r.T); m = d < D
            D[m] = d[m]; U[m] = (k + t)[m]; GX[m], GZ[m] = (r[m] / np.maximum(d[m], 1e-9)[:, None]).T; C[m] = np.sign(w[:, 0] * (q - a)[:, 1] - w[:, 1] * (q - a)[:, 0])[m]
        return D, U, np.interp(U, np.arange(s.n), s.P[:, 2]), C, GX, GZ

    def bord(s, x, z):
        """la distance au bord du revêtement (négative dessus), la hauteur de la route en face, la direction qui s'en éloigne"""
        D, U, Y, _, a, b = s.place(x, z, 32); e = D - s.demi
        for coupe, i, j in ((s.coupes[0], 0, 1), (s.coupes[1], -1, -2)):   # coupé net : devant le bout, la distance au bout lui-même
            if not coupe: continue
            w = s.P[i, :2] - s.P[j, :2]; w /= np.hypot(*w); reste = U if i == 0 else s.n - 1 - U; dehors = np.where(reste > 0, -reste, (x - s.P[i, 0]) * w[0] + (z - s.P[i, 1]) * w[1]); e = np.where(reste < 25, np.maximum(e, dehors), e)
        return e, Y, a, b


def pays():
    """toutes les lignes posées au sol, et les ponts : [{P, demi, sous (la ligne du dessous), i (le mètre du croisement), h}]"""
    V, C = arrondie(SUITE_V + VALLEE + OUEST_V), arrondie(MONTEE + DESCENTE)
    T = {"V": (V, 2.8, "grande"), "C": (C, 2.1, "route"), "R": (embranchement(C, CRETES), 2.1, "route"), "F": (embranchement(C, BOIS), 1.3, "terre"), "P": (embranchement(C, PRE), 1.3, "terre"), "B": (embranchement(V, CHAMP), 1.2, "terre")}
    ponts = []
    for S, sous in ((C, "C"), (V, "V")):   # où C passe au-dessus
        d = np.hypot(C[:, None, 0] - S[None, :, 0], C[:, None, 1] - S[None, :, 1]); d[C[:, None, 2] - S[None, :, 2] < 3] = 99; i, j = np.unravel_index(d.argmin(), d.shape)
        h = C[i, 2] - S[j, 2]; demi = T[sous][1]; long = demi + 1.4 + h * 1.15   # le tablier : jusqu'où le talus rejoint la route du dessous
        ponts.append(dict(i=int(i), j=int(j), sous=sous, h=float(h), a=int(round(i - long)), b=int(round(i + long)), P=C, demi=2.1))
    p, q = ponts; L = []
    milieu = (p["j"] + p["i"]) // 2   # le lacet noué en deux lignes : ce qui passe dessous, ce qui arrive dessus
    for a, b, c in ((0, milieu, (0, 0)), (milieu, p["a"], (0, 1)), (p["b"], q["a"], (1, 1)), (q["b"], len(C) - 1, (1, 0))): L.append(Ligne("C", C[a:b + 1], 2.1, "route", c))
    for nom in "VRFPB":
        P, demi, sorte = T[nom]
        if sorte == "terre": L.append(Ligne(nom + "0", P[:6], demi, "route", (False, True))); P = P[5:]   # l'entrée d'un chemin est goudronnée sur quelques mètres : la terre commence plus loin, coupée net
        L.append(Ligne(nom, P, demi, sorte, (sorte == "terre", False)))
    return L, ponts


def enchainer(A, B, r):
    """on roule sur A, on tourne au carrefour, on continue sur B (l'une finit et l'autre commence au carrefour) ; r : la place prise de chaque côté pour tourner"""
    a, b = A[:len(A) - r], B[r:]; u, v = a[-1, :2] - a[-4, :2], b[3, :2] - b[0, :2]; u, v = u / np.hypot(*u) * r * .56, v / np.hypot(*v) * r * .56; q = np.linspace(0, 1, 2 * r + 1)[1:-1, None]; p0, p3 = a[-1, :2], b[0, :2]; p1, p2 = p0 + u, p3 - v
    M = (1 - q) ** 3 * p0 + 3 * q * (1 - q) ** 2 * p1 + 3 * q * q * (1 - q) * p2 + q ** 3 * p3; return np.r_[a, np.c_[M, a[-1, 2] + (b[0, 2] - a[-1, 2]) * q[:, 0]], b]


def chemin():
    """la ligne du cycliste : le milieu de sa voie, fermée, au pas d'un mètre à très peu près (x, z, y) ; elle suit exactement les routes de pays()"""
    V, C = arrondie(SUITE_V + VALLEE + OUEST_V), arrondie(MONTEE + DESCENTE); ici = lambda p: int(np.hypot(*(V[:, :2] - p[:2]).T).argmin()); k0, k1, k2 = ici(DEPART), ici(MONTEE[0]), ici(DESCENTE[-1])
    P = enchainer(enchainer(V[k0:k1 + 1], C, 9), V[k2:k0], 10); m = len(P)
    W = np.roll(P, -2, 0) - np.roll(P, 2, 0); H = np.arctan2(W[:, 0], -W[:, 1]); dv = cKDTree(V[:, :2]).query(P[:, :2])[0]
    d = 1.02 + .38 * flouter(((dv < 1) & (P[:, 2] < 4)).astype(float), 6, True); X, Z = P[:, 0] + np.cos(H) * d, P[:, 1] + np.sin(H) * d
    X, Z = flouter(X, 1.5, True), flouter(Z, 1.5, True); q = np.r_[0, np.cumsum(np.hypot(np.diff(np.r_[X, X[0]]), np.diff(np.r_[Z, Z[0]])))]; N = int(round(q[-1])); s = np.arange(N) * q[-1] / N
    X, Z, Y = (np.interp(s, q, np.r_[v, v[0]]) for v in (X, Z, P[:, 2])); k = int(np.hypot(X - DEPART[0], Z - DEPART[1]).argmin())
    return tuple(np.roll(v, -k) for v in (X, Z, Y))
