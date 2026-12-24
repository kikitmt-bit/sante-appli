"""Le sol de la voie verte : sa surface en triangles, et sa lumière (gravier, terre et lierre du talus, l'Allier et ses reflets)"""
import numpy as np
from scipy import ndimage
import voie_sud, voie_trace
import peinture, relief
from peinture import PX, N
from relief import lisse
from voie_trace import en_facade, paquets, polygone


def nuages(graine, long, large, angle=0.):
    """un bruit doux et régulier, étiré dans une direction : moyenne 0, écart 1. long et large en mètres. Il se répète tous les COTE mètres, compté depuis le pays : le même au même endroit, dans toutes les fenêtres"""
    d = [-int(round(v / PX)) for v in (relief.Z0 - voie_trace.FENETRES[0][1], relief.X0 - voie_trace.FENETRES[0][0])]
    f = np.fft.fftfreq(N, PX) * 2 * np.pi; X, Z = np.meshgrid(f, f); u, v = X * np.cos(angle) + Z * np.sin(angle), Z * np.cos(angle) - X * np.sin(angle); q = np.fft.ifft2(np.fft.fft2(np.random.default_rng(graine).standard_normal((N, N))) * np.exp(-.5 * ((u * long) ** 2 + (v * large) ** 2))).real; return np.roll(q / q.std(), d, (0, 1))


class Vite:
    """le lieu, pour la grille de la peinture : tout est calculé un point sur deux dans chaque sens, et à chaque point seulement près d'un bord (chemin, eau, maison) ; garde la distance à l'eau, déjà trouvée"""
    def __init__(s, R): s.R = R
    def __getattr__(s, n): return getattr(s.R, n)
    def hauteur(s, x, z, tout=False):
        if np.ndim(x) != 2 or not tout: return s.R.hauteur(x, z, tout)
        j, i = (np.minimum(np.arange(0, n + 1, 2), n - 1) for n in x.shape); q = np.ix_(j, i); G = [v.reshape(len(j), len(i)) for v in s.R.hauteur(x[q], z[q], True)]; J, I = np.arange(x.shape[0]) / 2, np.arange(x.shape[1]) / 2
        A = [np.asarray(ndimage.map_coordinates(v, np.meshgrid(J, I, indexing="ij"), order=1, mode="nearest"), float) for v in G]; k = (np.abs(A[2]) < 4) | (np.abs(A[1]) < 4) | (np.min([polygone(P, x.ravel(), z.ravel()) for P in voie_trace.BATIS], 0).reshape(x.shape) < 3)
        for a, v in zip(A, s.R.hauteur(x[k], z[k], True)): a[k] = v
        s.w = A[1][48:-48, 48:-48]; return tuple(a.ravel() for a in A)   # 48 : la marge de Peinture
    def eau(s, x, z): return s.w if np.shape(x) == s.w.shape else s.R.eau(x, z)


class Fond(peinture.Peinture):
    """la lumière du sol, plus ce que ce lieu a de particulier : le gravier de la cour, la terre et le lierre du talus, le béton, le sentier, la prairie sèche (l'eau a sa propre matière : eau.js)"""
    def __init__(s, R):
        V = Vite(R); super().__init__(V); x, z = s.X.ravel(), s.Z.ravel(); a, b = en_facade(x, z); a, b = a.reshape(s.X.shape), b.reshape(s.X.shape); w = V.w; dist, u, _, v = (q.reshape(w.shape) for q in R.voie.place(x, z)[:4]); f = s.f; n1, n2 = nuages(3, 5, 5), nuages(4, 1.7, 1.7); C = s.C
        def poser(ton, k): C[:] = C * (1 - k[..., None]) + np.array(ton, float) * k[..., None]
        sol = lisse(.1, -.3, f); cour = lisse(-14, 2, a) * lisse(49, 41, a) * (np.abs(b) < 30); s.w = w; poser((131, 129, 126), sol); poser((119, 127, 136), sol * cour * .95); poser((131, 141, 150), sol * lisse(440, 480, u));   # après les prés, le chemin est en béton clair
        rue = R.branches["rue"].place(x, z)[0].reshape(w.shape); poser((101, 108, 116), sol * np.maximum(lisse(2200, 2210, u) * lisse(2585, 2440, u), lisse(2.6, 1.9, rue) * lisse(1.5, 2.5, dist)))   # la petite route grise, et la rue qui la continue vers le village
        poser((142, 131, 124), sol * lisse(2762, 2768, u) * lisse(60, 50, dist)); poser((158, 100, 108), lisse(.3, -.3, polygone(voie_trace.TERRAIN, x, z).reshape(w.shape)))   # dans le grand pré, du sable rose ; le terrain de sport, en terre rouge
        m = lisse(.62, .2, np.abs(u * 0 + dist * v - 3.75 - .35 * np.sin(u * .11) - .2 * np.sin(u * .29 + 1))) * np.max([lisse(a, a + 14, u) * lisse(b, b - 14, u) for a, b in voie_trace.SENTIER], 0) * lisse(.3, .8, f); poser((139, 124, 128), m * .62); sec = lisse(1262, 1300, u) * lisse(1400, 1365, u) * lisse(-7, -16, dist * v) * lisse(-120, -70, dist * v); poser((139, 127, 106), sec * (.68 + .14 * np.clip(n1, -1, 1)));   # et la grande prairie, sèche et dorée
           # le petit sentier dans l'herbe, à droite
        s.C *= (1 + .018 * n1 * sol + .012 * n2 * sol)[..., None]   # le gravier gris ; de larges nuances
        haut = ndimage.gaussian_filter(np.asarray(s.H), 1); dz, dx = np.gradient(haut, PX); raide = np.hypot(dx, dz); talus = lisse(.16, .42, raide) * lisse(.2, 1., f) * lisse(.5, 3, w) * (v < 0)
        if u.max() > 2960:   # le coteau : de l'herbe d'abord, puis des pentes sèches et du bois ; sous le viaduc, de la terre nue ; le fossé du petit pont, tout en herbe
            t, o = voie_trace.en_viaduc(x, z); t, o = t.reshape(w.shape), o.reshape(w.shape); dessous = lisse(voie_trace.DEMI_PONT + 1.5, voie_trace.DEMI_PONT - .5, np.abs(o)) * lisse(12, 16, t) * lisse(78, 70, t); poser((116, 106, 98), dessous * lisse(.1, .6, f) * .85)
            talus = talus * (1 - lisse(2950, 2975, u) * lisse(3150, 3105, u)) * (1 - .8 * lisse(6, 4, np.abs(u - voie_trace.PONCEAU))); sec = lisse(.1, .3, raide) * (v < 0) * np.maximum(lisse(3222, 3240, u) * lisse(3420, 3390, u), lisse(3480, 3500, u) * lisse(3590, 3560, u)); poser((139, 125, 104), sec * lisse(.3, 1., f) * (.55 + .2 * np.clip(n1, -1, 1))); talus = talus * (1 - .75 * sec)
        if u.max() > 4100: talus = talus * (1 - lisse(6402, 6408, u) * lisse(6600, 6480, u))   # la montée : un talus de terre, à lui
        poser((88, 101, 88), talus * .9); poser((112, 95, 92), talus * lisse(.35, 1.3, n1 + .35 * n2) * .7)   # le lierre, et par plaques la terre et les feuilles mortes
        poser((119, 106, 100), lisse(.1, .5, f) * lisse(3., .8, f) * lisse(66, 70, a) * lisse(100, 88, a) * .6 * (np.abs(b) < 14))   # les feuilles mortes après la terrasse
        if u.max() > 4100: voie_sud.peindre(s, R, x, z, u, dist, v, w, f, sol, raide, n1, n2, poser)
        murs = np.min([polygone(P, x, z) for P in voie_trace.BATIS], 0).reshape(w.shape); s.C *= (1 - .17 * lisse(1.5, -.2, murs))[..., None]


def rides():
    """les rides de l'eau, 512 points, qui se répètent sans raccord : rouge, les longues ; vert, les courtes (eau.js)"""
    n = 512; f = np.fft.fftfreq(n) * n; r = np.hypot(*np.meshgrid(f, f)); g = np.random.default_rng(12)
    def une(c, l): q = np.fft.ifft2(np.fft.fft2(g.standard_normal((n, n))) * np.exp(-.5 * ((r - c) / l) ** 2)).real; return np.clip(127.5 + 34 * q / q.std(), 0, 255)
    return np.stack([une(15, 6), une(12, 5), np.full((n, n), 128.)], 2).round().astype("u1")
