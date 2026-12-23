"""Le relief : une grande peau souple tendue sur les routes et sur quelques points du paysage, puis des bosses, des fossés et des talus."""
import hashlib
from pathlib import Path
import numpy as np
from scipy import ndimage, sparse
from scipy.sparse.linalg import spsolve
import trace

X0, Z0, COTE = -76, -386, 576                     # la fenêtre peinte (chemins.webp) et la grille des hauteurs : un carré de 576 m
GX, GZ, GL, GH, PAS = -384, -704, 1168, 1184, 4   # tout le pays, jusqu'à la brume ; la peau est calculée tous les 4 m
lisse = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))

# le paysage : (x, z, hauteur). Les routes, elles, imposent la leur.
PAYSAGE = [(-384, 480, 16), (-150, 470, 26), (100, 480, 20), (330, 480, 30), (560, 470, 24), (784, 480, 34), (-200, 330, 14), (0, 340, 18), (170, 320, 12), (330, 330, 20), (500, 320, 15), (784, 250, 22),
           (-150, 190, 9), (-10, 160, 7), (90, 175, 4), (200, 180, 8), (300, 200, 6), (420, 190, 12), (560, 200, 12),                                         # la plaine et le sud
           (-384, 250, 34), (-384, 60, 60), (-384, -200, 120), (-384, -480, 130), (-384, -704, 110), (-250, 130, 22), (-230, -30, 52), (-120, -10, 15), (-105, -90, 30), (-60, -120, 20), (-180, -170, 78), (-70, -165, 36),   # l'ouest
           (-210, -300, 122), (-120, -400, 150), (-30, -330, 100), (-60, -285, 74), (60, -345, 118), (110, -400, 132), (165, -345, 92), (0, -560, 110), (-200, -600, 120),    # les deux monts, au-dessus de la montée
           (236, -345, 68), (215, -400, 60), (225, -470, 50), (200, -704, 40), (380, -704, 36), (310, -400, 92), (330, -460, 98), (300, -560, 62),                            # derrière le col : ça redescend
           (440, -330, 50), (500, -260, 34), (560, -360, 30), (784, -704, 44), (784, -450, 34), (784, -200, 22), (640, -200, 18), (560, -120, 17), (490, -150, 22), (480, -40, 13), (560, -40, 11), (784, -20, 12),   # l'est : une vallée ouverte
           (230, -262, 64), (232, -215, 56), (240, -165, 43), (238, -120, 35), (238, -70, 24), (228, -25, 11), (190, -128, 23),                              # l'éperon entre la montée et la descente
           (100, -110, 14.5), (60, -70, 8), (60, -10, 3.4), (212, -70, 17), (140, -72, 13), (214, -14, 5.4), (152, -30, 5), (60, -175, 26), (120, -172, 27), (60, -226, 47), (120, -232, 48)]
# les bosses de la plaine : (x, z, hauteur, rayon, étirement, angle) 
BOSSES = [(357, 74, 5.4, 19, 1.5, .1), (258, 8, 4.6, 24, 1.5, .5), (92, 8, 4.2, 20, 1.5, .4), (40, 0, 3.4, 15, 1.4, 1.2), (250, 96, 4.4, 22, 1.7, .2), (222, 92, 4.6, 20, 1.6, -.2), (96, 88, 4.6, 20, 1.9, .15),
          (26, 88, 4, 19, 1.6, -.3), (-50, 14, 4, 20, 1.4, .8), (380, 4, 3.6, 17, 1.7, .1), (464, 70, 4.6, 22, 1.6, .3), (440, -4, 3.6, 18, 1.5, -.2), (400, 146, 5, 26, 1.8, .2), (310, 146, 4.4, 24, 1.6, -.1),
          (60, -106, 2.4, 14, 1.6, .4), (330, -80, 2.2, 13, 1.8, .3), (330, -205, 2, 14, 2, .1), (380, -290, 3, 20, 1.8, .4), (120, -30, 2.6, 16, 1.5, 1)]


def ondes(x, z):   # un sol jamais tout à fait plat : de longues ondulations, sans direction
    s = np.sin; return .5 * s(x * .061 + 1.3 * s(z * .043 + .7)) + .5 * s(z * .073 - 1.1 * s(x * .051 + 2.1) + 1.9) + .28 * s(x * .137 + z * .092 + 1.4 * s(z * .031))


POINTE = .1


class Relief:
    def __init__(s):
        s.lignes, s.ponts = trace.pays(); s.peau = s.tendre()

    def tendre(s):
        """la peau : la moins courbée possible, qui passe par les routes (poids fort) et près des points du paysage"""
        n, m = GL // PAS + 1, GH // PAS + 1; N = n * m; P = np.concatenate([l.P[::3] + [0, 0, 1. * (l.sorte == "eau")] for l in s.lignes]);   # la peau passe un mètre au-dessus de l'eau : c'est la berge
        P = P[(P[:, 0] > GX) & (P[:, 0] < GX + GL - 1) & (P[:, 1] > GZ) & (P[:, 1] < GZ + GH - 1)]
        Q = np.concatenate([P, np.array(PAYSAGE, float)]); poids = np.r_[np.full(len(P), 3.), np.full(len(PAYSAGE), .5)]
        garde = Path(__file__).resolve().parents[1] / "dist" / ("peau-" + hashlib.md5(Q.tobytes() + poids.tobytes()).hexdigest()[:10] + ".npy")   # 6 s de calcul : gardée tant que rien ne change
        if garde.exists(): return np.load(garde)
        u, v = (Q[:, 0] - GX) / PAS, (Q[:, 1] - GZ) / PAS; i, j = np.minimum(u.astype(int), n - 2), np.minimum(v.astype(int), m - 2); f, g = u - i, v - j; q = np.arange(len(Q))
        A = sparse.csr_matrix((np.r_[(1 - f) * (1 - g), f * (1 - g), (1 - f) * g, f * g], (np.r_[q, q, q, q], np.r_[j * n + i, j * n + i + 1, (j + 1) * n + i, (j + 1) * n + i + 1])), (len(Q), N))
        d2 = lambda k: sparse.diags([1., -2., 1.], [0, 1, 2], (k - 2, k)); d1 = lambda k: sparse.diags([-1., 1.], [0, 1], (k - 1, k)); I = sparse.identity
        E = sparse.vstack([sparse.kron(I(m), d2(n)), sparse.kron(d2(m), I(n)), 1.414 * sparse.kron(d1(m), d1(n)), .012 * sparse.kron(I(m), d1(n)), .012 * sparse.kron(d1(m), I(n))]).tocsr()
        W = sparse.diags(poids); S = spsolve((E.T @ E + A.T @ W @ A).tocsc(), A.T @ (poids * Q[:, 2])).reshape(m, n); garde.parent.mkdir(exist_ok=True); np.save(garde, S); return S

    def tendu(s, x, z):
        return ndimage.map_coordinates(s.peau, [(z - GZ) / PAS, (x - GX) / PAS], order=3, mode="nearest")

    def bords(s, x, z):
        """pour chaque ligne : la distance au bord, la hauteur en face, la direction (x, z) qui s'en éloigne"""
        return np.moveaxis(np.array([l.bord(x, z) for l in s.lignes]), 1, 0)

    def fondu(s, E, A, B, qui):
        """la distance au bord de toutes ces routes ensemble (qui : leurs numéros). Les morceaux d'une même route n'en font qu'une, sans bosse au raccord ;
        à un carrefour, chaque coin est un vrai quart de cercle : 6,5 m de rayon, 3 m pour un chemin de terre ; l'eau ne s'arrondit avec rien"""
        G = {}; r = None
        for i in qui: G.setdefault(s.lignes[i].nom, []).append(i)
        for g in G.values():
            k = np.argmin(E[g], 0)[None]; e, a, b = (np.take_along_axis(M[g], k, 0)[0] for M in (E, A, B))
            if r is None: r, u, v = e, a, b; continue
            k = {"terre": 3., "eau": 0}.get(s.lignes[g[0]].sorte, 6.5) * lisse(.9, .2, u * a + v * b) + 1e-6; p = e < r; m = np.minimum(r, e); f = np.maximum(k, m) - np.hypot(np.maximum(k - r, 0), np.maximum(k - e, 0)); u, v = np.where(p, a, u), np.where(p, b, v); r = f
        return r

    def eau(s, x, z):
        """la distance au bord de l'eau, négative dedans"""
        return next(l for l in s.lignes if l.sorte == "eau").bord(np.asarray(x, float).ravel(), np.asarray(z, float).ravel())[0]

    def libre(s, x, z, e):
        """le terrain loin des routes : la peau, les bosses, les ondulations"""
        y = s.tendu(x, z); k = lisse(1.5, 20, e); q = lisse(.3, 8, e)
        for bx, bz, h, r, c, a in BOSSES: u, v = (x - bx) * np.cos(a) + (z - bz) * np.sin(a), (z - bz) * np.cos(a) - (x - bx) * np.sin(a); d = (u / (r * c)) ** 2 + (v / r) ** 2; m = d < 7; y[m] += 1.5 * h * np.exp(-1.2 * d[m]) * q[m]
        return y + ondes(x, z) * k * 1.1

    def hauteur(s, x, z, tout=False):
        x, z = np.asarray(x, float).ravel(), np.asarray(z, float).ravel(); E, Y, A, B = s.bords(x, z); e = E.min(0); T = s.libre(x, z, e)
        w = 1 / (np.maximum(E, 0) + .12) ** 3; w *= lisse(16, 8, E) + 1e-9; terre = np.array([l.sorte == "terre" for l in s.lignes]); w[terre] *= lisse(0, 4, E[[l.sorte in ("route", "grande") for l in s.lignes]].min(0)) ** 2 + 1e-9   # un chemin ne tire jamais sur le goudron où il arrive : pas de creux devant lui
        y = (w * Y).sum(0) / w.sum(0)
        eau = w[[l.sorte == "eau" for l in s.lignes]].sum(0) / w.sum(0); haut = T - y; b = lisse(.7, 6.5 + np.clip(np.abs(haut) - 2, 0, 5), e) * (1 - eau) + lisse(0, 2.4, e) * eau   # plus le terrain est loin de la route, plus le talus est long ; la berge, elle, est courte
        h = y + haut * b - .3 * (1 - eau) * lisse(.15, .9, haut) * np.exp(-((e - 1.7) / .62) ** 2) - .05 * lisse(0, .5, e) * lisse(3, 1, e)   # le fossé, seulement du côté qui monte
        for p in s.ponts:   # sous un tablier, le sol s'enfonce un peu : il ne touche jamais la route du dessus
            a, c = p["P"][p["a"]], p["P"][p["b"]]; w = (c - a)[:2]; g = np.hypot(*w); w = w / g; u, v = (x - a[0]) * w[0] + (z - a[1]) * w[1], (z - a[1]) * w[0] - (x - a[0]) * w[1]; d = a[2] + (c[2] - a[2]) * u / g - h; h = h - .55 * lisse(0, .7, u) * lisse(0, .7, g - u) * lisse(p["demi"] + 1.3, p["demi"] + .6, np.abs(v)) * lisse(1.2, .3, d)
        if not tout: return h
        d = [i for i, l in enumerate(s.lignes) if l.sorte not in ("terre", "eau")]; f, dur = s.fondu(E, A, B, range(len(E))), s.fondu(E, A, B, d)
        f = np.minimum(dur, f + POINTE * np.exp(-np.maximum(dur, 0) / .12))   # un chemin s'ouvre franchement au bord de la route : sans ça, une aiguille de terre de quelques centimètres la longe sur un mètre (Kiki, 23/12)
        return h, e, f, dur   # la distance au bord de tout ce qui se roule, puis du goudron seul
