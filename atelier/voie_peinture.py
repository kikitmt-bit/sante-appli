"""Le sol de la voie verte : sa surface en triangles, et sa lumière (gravier, terre et lierre du talus, l'Allier et ses reflets)"""
import numpy as np
from scipy import ndimage
import voie_sud, voie_trace
import peinture, relief
from peinture import PX, N
from pathlib import Path
ICI_ = Path(__file__).resolve().parent.parent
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


def remplir(C, bon):
    """prolonge les couleurs de C dans les trous de « bon » : tout près, celle d'à côté ; plus loin, une moyenne de plus en plus large"""
    S = [2. ** k for k in range(6, -1, -1)]; V = np.where(bon[..., None], C, 0.); m = bon.astype(float); D = None
    for q in S: d = ndimage.gaussian_filter(m, q, truncate=3); v = np.stack([ndimage.gaussian_filter(V[..., k], q, truncate=3) for k in range(3)], -1) / np.maximum(d, 1e-6)[..., None]; a = np.clip(d / .2, 0, 1)[..., None]; D = v if D is None else D * (1 - a) + v * a
    return np.where(bon[..., None], C, D)


def ton_chemin(R, x, z, xm, zm):
    """la couleur du chemin en ces points (128 : le sable tel quel). Règle (Kiki, 30/12 : « des taches dentelées le long de la route ») : elle est écrite aux coins de ses triangles, jamais dans l'image du sol, dont chaque point fait 56 cm :
    au bord, il débordait d'un côté ou de l'autre. xm, zm : le milieu du triangle ; c'est lui qui dit de quel côté d'une limite nette (goudron, dalles) il est tout entier, sinon sa couleur coule d'un coin à l'autre. L'image, elle, ne connaît que l'herbe, prolongée sous le chemin (remplir), et les ombres"""
    a, b = en_facade(x, z); dist, u, _, v = R.voie.place(x, z)[:4]; C = np.tile(np.array((131, 129, 126), float), (len(x), 1)); n = np.clip(.5 * (np.sin(x * .19 + 1.3 * np.sin(z * .13)) + np.sin(z * .23 - 1.1 * np.sin(x * .17))), -1, 1)
    def poser(ton, k): C[:] = C * (1 - np.asarray(k, float)[..., None]) + np.array(ton, float) * np.asarray(k, float)[..., None]
    poser((119, 127, 136), lisse(-14, 2, a) * lisse(49, 41, a) * (np.abs(b) < 30) * .95); poser((131, 141, 150), lisse(440, 480, u))   # la cour ; après les prés, le chemin est en béton clair
    rue = R.branches["rue"].place(x, z)[0]; poser((101, 108, 116), np.maximum(lisse(2196, 2214, u) * lisse(2585, 2440, u), lisse(2.6, 1.9, rue) * lisse(1.5, 2.5, dist)))   # la petite route grise, et la rue qui la continue vers le village
    poser((142, 131, 124), lisse(2756, 2776, u) * lisse(60, 50, dist))   # dans le grand pré, du sable rose
    U = R.dalles(); m = R.voie.place(xm, zm); k = np.searchsorted(U, m[1]) - 1; ici = (k >= 0) & (k < 4) & (m[0] < 3); poser((127, 133, 139), ici); C *= np.where(ici, np.array((1., .972, .988, .962))[np.clip(k, 0, 3)], 1.)[:, None]   # les dalles de ciment sous la grande arche
    if u.max() > 4100:
        route = np.minimum(*(R.branches[n].place(xm, zm)[0] for n in ("route", "rue du bout"))); droite_ = R.branches["route"].place(xm, zm)[3] > 0; poser((134, 134, 134), lisse(6936, 6944, u) * lisse(9, 7, dist)); poser((150, 137, 122), lisse(3., -3., polygone(voie_trace.PLACETTE, x, z))); poser((139, 136, 129), lisse(.2, -.2, polygone(voie_trace.PARVIS, x, z)))
        poser((101, 107, 116), route < voie_sud.goudron(xm, zm, droite_) + .02)
    C *= (1.035 - .085 * np.clip(dist / 2, 0, 1))[:, None]   # le milieu, tassé par les roues, plus clair que les bords (31/12)
    return C * (1 + .02 * n * ~ici)[:, None] * (1 - .17 * lisse(1.5, -.2, np.min([polygone(P, x, z) for P in voie_trace.BATIS], 0)))[:, None]


class Fond(peinture.Peinture):
    """la lumière du sol, plus ce que ce lieu a de particulier : le gravier de la cour, la terre et le lierre du talus, le béton, le sentier, la prairie sèche (l'eau a sa propre matière : eau.js)"""
    def __init__(s, R):
        V = Vite(R); super().__init__(V); x, z = s.X.ravel(), s.Z.ravel(); a, b = en_facade(x, z); a, b = a.reshape(s.X.shape), b.reshape(s.X.shape); w = V.w; dist, u, _, v = (q.reshape(w.shape) for q in R.voie.place(x, z)[:4]); f = s.f; n1, n2 = nuages(3, 5, 5), nuages(4, 1.7, 1.7); C = s.C
        def poser(ton, k): C[:] = C * (1 - k[..., None]) + np.array(ton, float) * k[..., None]
        sol = lisse(.1, -.3, f); cour = lisse(-14, 2, a) * lisse(49, 41, a) * (np.abs(b) < 30); s.w = w; poser((131, 129, 126), sol); poser((119, 127, 136), sol * cour * .95); poser((131, 141, 150), sol * lisse(440, 480, u));   # après les prés, le chemin est en béton clair
        rue = R.branches["rue"].place(x, z)[0].reshape(w.shape); poser((101, 108, 116), sol * np.maximum(lisse(2200, 2210, u) * lisse(2585, 2440, u), lisse(2.6, 1.9, rue) * lisse(1.5, 2.5, dist)))   # la petite route grise, et la rue qui la continue vers le village
        poser((142, 131, 124), sol * lisse(2762, 2768, u) * lisse(60, 50, dist)); poser((158, 100, 108), lisse(.3, -.3, polygone(voie_trace.TERRAIN, x, z).reshape(w.shape)))   # dans le grand pré, du sable rose ; le terrain de sport, en terre rouge
        m = lisse(.62, .2, np.abs(u * 0 + dist * v - 3.75 - .35 * np.sin(u * .11) - .2 * np.sin(u * .29 + 1))) * np.max([lisse(a, a + 14, u) * lisse(b, b - 14, u) for a, b in voie_trace.SENTIER], 0) * lisse(.3, .8, f); poser((133, 126, 116), m * .5); sec = lisse(1262, 1300, u) * lisse(1400, 1365, u) * lisse(-7, -16, dist * v) * lisse(-120, -70, dist * v); poser((139, 127, 106), sec * (.68 + .14 * np.clip(n1, -1, 1)));   # et la grande prairie, sèche et dorée
           # le petit sentier dans l'herbe, à droite
        s.C *= (1 + .018 * n1 * sol + .012 * n2 * sol)[..., None]   # le gravier gris ; de larges nuances
        haut = ndimage.gaussian_filter(np.asarray(s.H), 1); dz, dx = np.gradient(haut, PX); raide = np.hypot(dx, dz); talus = lisse(.16, .42, raide) * lisse(.2, 1., f) * lisse(.5, 3, w) * (v < 0)
        if u.max() > 2960:   # le coteau : de l'herbe d'abord, puis des pentes sèches et du bois ; sous le viaduc, de la terre nue ; le fossé du petit pont, tout en herbe
            t, o = voie_trace.en_viaduc(x, z); t, o = t.reshape(w.shape), o.reshape(w.shape); n3 = n1 + .6 * n2; dessous = lisse(voie_trace.DEMI_PONT + 6.5, 0, np.abs(o) + 1.5 * n3) * lisse(8, 26, t + 1.5 * n3) * lisse(82, 60, t + 1.5 * n3) * np.clip(.62 + .2 * n3, .2, .9);   # une herbe rase et poudreuse, qui revient peu à peu (Kiki, 30/12 : « l'herbe change de couleur bizarrement sous le pont »)
            poser((117, 113, 104), dessous * lisse(.1, .6, f))
            talus = talus * (1 - lisse(2950, 2975, u) * lisse(3150, 3105, u)) * (1 - .8 * lisse(6, 4, np.abs(u - voie_trace.PONCEAU))); sec = lisse(.1, .3, raide) * (v < 0) * np.maximum(lisse(3222, 3240, u) * lisse(3420, 3390, u), lisse(3480, 3500, u) * lisse(3590, 3560, u)); poser((139, 125, 104), sec * lisse(.3, 1., f) * (.55 + .2 * np.clip(n1, -1, 1))); talus = talus * (1 - .75 * sec)
        if u.max() > 4100: talus = talus * (1 - lisse(6402, 6408, u) * lisse(6600, 6480, u))   # la montée : un talus de terre, à lui
        poser((88, 101, 88), talus * .9); poser((112, 95, 92), talus * lisse(.35, 1.3, n1 + .35 * n2) * .7)   # le lierre, et par plaques la terre et les feuilles mortes
        poser((119, 106, 100), lisse(.1, .5, f) * lisse(3., .8, f) * lisse(66, 70, a) * lisse(100, 88, a) * .6 * (np.abs(b) < 14))   # les feuilles mortes après la terrasse
        if u.max() > 4100: voie_sud.peindre(s, R, x, z, u, dist, v, w, f, sol, raide, n1, n2, poser)
        herbe = lisse(.1, .4, f) * lisse(-.3, 1.2, polygone(voie_trace.TERRAIN, x, z).reshape(w.shape)); trop = np.maximum(C[..., 0] - .985 * C[..., 1], 0) * herbe; C[..., 0] -= .85 * trop; C[..., 1] += .25 * trop   # une pente sèche reste de l'herbe : dorée, jamais brune (31/12)
        ile = R.en_ile(x, z).reshape(w.shape) & (w > -.4)   # les îles : des galets et du gravier, mouillés au bord, du sable par endroits, un peu d'herbe au milieu
        if ile.any():
            g = np.random.default_rng(41); d = [-int(round(v / PX)) for v in (relief.Z0 - voie_trace.FENETRES[0][1], relief.X0 - voie_trace.FENETRES[0][0])]; grain = np.roll(g.uniform(-1, 1, (N, N)), d, (0, 1)); vert = np.minimum(np.maximum(lisse(.5, 1.5, n1 + .5 * n2) * lisse(2.5, 7, w), 1.5 * lisse(11, 19, w + 2 * n1)), 1.5)
            G = np.array((128., 128, 128)) * (1 + .1 * grain + .035 * n2)[..., None]; G = G * (1 - .5 * lisse(.2, .9, -n1)[..., None]) + np.array((126, 119, 108.)) * .5 * lisse(.2, .9, -n1)[..., None]; G = G * (1 - .62 * vert[..., None]) + np.array((92, 108, 76.)) * .62 * vert[..., None]; C[ile] = (G * (1 - .3 * lisse(1.1, .1, w)[..., None]))[ile]
        murs = np.min([polygone(P, x, z) for P in voie_trace.BATIS], 0).reshape(w.shape); s.C *= (1 - .17 * lisse(1.5, -.2, murs))[..., None]
        bon = ((f > .16) & (w > .32)); s.C = np.where(ile[..., None], s.C, remplir(s.C, bon & ~ile))   # l'herbe continue sous le chemin et sous l'eau : aucun point peint ne mélange les deux


def rides():
    """les rides de l'eau, 512 points, qui se répètent sans raccord : rouge, les longues ; vert, les courtes (eau.js)"""
    n = 512; f = np.fft.fftfreq(n) * n; r = np.hypot(*np.meshgrid(f, f)); g = np.random.default_rng(12)
    def une(c, l): q = np.fft.ifft2(np.fft.fft2(g.standard_normal((n, n))) * np.exp(-.5 * ((r - c) / l) ** 2)).real; return np.clip(127.5 + 34 * q / q.std(), 0, 255)
    return np.stack([une(15, 6), une(12, 5), np.full((n, n), 128.)], 2).round().astype("u1")


def grain():
    """le grain du sol, 7,4 m de côté, qui se répète : rouge, le chemin de sable (des grains, quelques petits cailloux clairs ou sombres, de larges nuances) ; vert, les brins de l'herbe rase, ceux du petit col"""
    import cv2; from PIL import Image
    n = 1024; g = np.random.default_rng(31); r = np.hypot(*np.meshgrid(np.fft.fftfreq(n, 1 / n), np.fft.fftfreq(n, 1 / n)))
    def bruit(c, l): q = np.fft.ifft2(np.fft.fft2(g.standard_normal((n, n))) * np.exp(-.5 * ((r - c) / l) ** 2)).real; return q / q.std()
    A = .020 * bruit(3, 2) + .022 * bruit(16, 8) + .040 * bruit(300, 90); C = np.zeros((n, n), "f4")
    for x, y, t, a, v in zip(g.uniform(0, n, 5200), g.uniform(0, n, 5200), g.gamma(2.2, .75, 5200) + .8, g.uniform(0, 180, 5200), g.choice([-1, 1, 1], 5200) * g.uniform(.05, .17, 5200)):
        for dx in (-n, 0, n):
            for dy in (-n, 0, n):
                if -20 < x + dx < n + 20 and -20 < y + dy < n + 20: cv2.ellipse(C, (int((x + dx) * 16), int((y + dy) * 16)), (int(t * 16), int(t * 11)), a, 0, 360, float(v), -1, cv2.LINE_AA, 4)
    herbe = np.asarray(Image.open(ICI_ / "niveau-col/grain.webp").convert("RGB").resize((n, n)))[..., 1]; return np.dstack([np.clip(127.5 + 255 * (A + C), 0, 255), herbe, np.zeros((n, n))]).round().astype("u1")
