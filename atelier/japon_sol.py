"""Le parcours japonais, le sol peint : ses couleurs au soleil et à l'ombre, puis l'image de chaque morceau (chemins-k.webp, 2048 × 2048) :
en haut, la route et ses 9 m de chaque côté, déroulées en bandes (12,5 cm par point en travers) ; en dessous, le pays vu d'en haut (45 cm par point). Un seul dessin par point : la route coûte le même prix que l'herbe."""
import cv2, numpy as np
from scipy.ndimage import gaussian_filter
import japon_riz as RZ, japon_the as TH, japon_pays as J, japon_semis as S
from japon_pays import AR, L1, L2, LA, N, PN, PO, R, RA, SO, SV, TU, VI, VT, bruit, liss

T = 2048; RU, RO = .16, .125; LARGEUR = 144; PAS = .45   # mètres par point : le long, en travers, le pays ; LARGEUR : une bande, avec 8 points de marge de chaque côté
O_ = np.array([.44, .57, .84])   # ce que devient une couleur à l'ombre
v3 = lambda *c: np.array(c, float)
HERBE, HERBE2, SOUS, GOUDRON, TERRE, MOUSSE, GRAVIER = v3(126, 172, 54), v3(158, 204, 74), v3(92, 122, 54), v3(147, 142, 130), v3(168, 158, 116), v3(142, 168, 66), v3(186, 176, 146)


def normale(x, y, e=2.5):
    dx, dy = (J.sol(x + e, y) - J.sol(x - e, y)) / (2 * e), (J.sol(x, y + e) - J.sol(x, y - e)) / (2 * e); n = np.sqrt(1 + dx * dx + dy * dy); return -dx / n, -dy / n, 1 / n


def fleuri(x, y, u):
    """les fleurs des champs : à partir de quelle valeur du semis (blanches quand il monte, roses quand il descend) ; de vraies prairies fleuries à quelques endroits, ailleurs presque rien -> le semis, le seuil"""
    return bruit(x, y, 6, 71, 2) + .55 * bruit(x, y, 27, 77, 2), np.interp(u, [0, 90, 110, 235, 262, 285, 300, 470, 485, 1090, 1120, 1395, 1430, 1672, 1700, 1905, 1925, 2960, 2985, 3070, 3090, 4300, 4330, 4800, 4830, 5228], [.42, .42, .22, .22, .34, .34, .15, .15, .42, .42, .20, .20, .42, .42, .06, .06, .42, .42, .13, .13, .42, .42, .13, .13, .40, .40])

class Sol:
    """places : les cours des maisons [(x, y, rayon)] ; sols : des fonctions (x, y, d, u, o) -> (couleur, force) posées par les lieux (japon_lieux.py)"""
    def __init__(s, cours=(), sols=()): s.cours, s.sols = [c for c in cours], list(sols)

    def teinte(s, x, y, d, u, o, z=None, dessus=None):
        """-> la couleur au soleil (n, 3), et la part d'herbe (n) : de 0 (goudron, eau, terre) à 1"""
        n1, n2, n3 = bruit(x, y, 38, 21), bruit(x, y, 7, 22, 3), bruit(x, y, 1.6, 23, 2); lim = S.ouvert(u, o); foret = liss(-4, 2.5, d - lim + n2 * 5); foret = np.where((d > 40) & (lim > 200), 0, foret)
        C = HERBE + (HERBE2 - HERBE) * np.clip(.42 + n1 * 1.5 + n2 * .9, 0, 1)[:, None]; C = C * (1 + .16 * n3)[:, None]; b = SOUS * (1 + .5 * n2 + .25 * n3)[:, None]; C = C * (1 - foret[:, None]) + b * foret[:, None]; vert = np.ones(len(x))
        # les prés de près : des touffes plus sombres, des nappes d'herbes mûres ; sur une pente raide, de petites marches qui suivent la colline
        p = (1 - foret) * liss(5, 9, d); w = bruit(x, y, 2.3, 24, 2); C = C * (1 - .20 * liss(.04, .20, w) * p + .09 * liss(-.06, -.22, w) * p)[:, None]; f = (.55 * liss(.10, .30, bruit(x, y, 19, 25, 3)) * p)[:, None]; C = C * (1 - f) + v3(192, 200, 92) * (1 + .22 * n3)[:, None] * f
        nx, ny, nz = normale(x, y); q = liss(.93, .84, nz) * p; h_ = np.mod(J.sol(x, y) / 1.5 + n2 * .9 + n1 * .8, 1); C = C * (1 - (.26 * liss(.30, .06, h_) - .10 * liss(.45, .75, h_)) * q)[:, None]
        w, q = fleuri(x, y, u); q = np.where(q < .3, q, 9); e = p * liss(95, 60, d); C = C + (v3(222, 226, 176) - C) * (.34 * liss(q - .02, q + .10, w) * e)[:, None]; C = C + (v3(224, 170, 176) - C) * (.34 * liss(q + .01, q + .13, -w) * e)[:, None]   # une prairie en fleurs, vue de loin
        # le bas-côté : terre et gravier contre le goudron, mousse, puis l'herbe
        a = np.abs(o); m = (1 - liss(3.7, 4.7, a + n2 * 1.6))[:, None]; t = TERRE * (1 + .3 * n3 + .2 * n2)[:, None]; mo = liss(-.22, .06, bruit(x, y, 3.2, 31, 2))[:, None]; t = t * (1 - mo) + MOUSSE * (1 + .3 * n3)[:, None] * mo; C = C * (1 - m) + t * m; vert = vert * (1 - .75 * m[:, 0])
        f = (liss(1430, 1440, u) * liss(1662, 1652, u) * liss(4.0, 5.2, d) * liss(34, 24, d) * np.clip(.55 + 1.2 * n2, .1, .95))[:, None]; C = C * (1 - f) + v3(158, 142, 82) * (1 + .4 * n3)[:, None] * f; vert = vert * (1 - .6 * f[:, 0])   # le sol des bambous : des feuilles sèches
        # les rizières : des marches d'herbe rase, des rangs de riz ou de l'eau
        z = J.sol(x, y) if z is None else z; r = J.riziere(x, y, d, u, o)
        if (r > .3).any():
            k = r > .3; niv = np.floor(z[k] / 1.1); X, Y = x[k], y[k]; ang = .5 + .35 * np.sin(niv * 1.7); q = X * np.cos(ang) + Y * np.sin(ang); w = -X * np.sin(ang) + Y * np.cos(ang); case = np.floor(q / 31. + niv * .37); g = np.mod(np.sin(niv * 12.99 + case * 78.23) * 43758.5, 1); h_ = np.mod(np.sin(niv * 3.7 + case * 17.1) * 9137.3, 1)
            rang = .5 + .5 * np.cos(w * 2 * np.pi / 1.5); c = v3(112, 178, 56) * (1 - rang[:, None]) + v3(162, 216, 82) * rang[:, None]; c = c * (.90 + .2 * h_)[:, None]; c[h_ > .82] *= [1.24, 1.02, .82]; e = g > .66; c[e] = v3(176, 214, 214) * (1 - .10 * rang[e])[:, None]
            f = np.mod(z[k] / 1.1, 1); bord = np.maximum(liss(.045, .012, np.mod(q / 31. + niv * .37, 1)), liss(.30, .12, np.minimum(np.abs(f - .11), 1))); dig = v3(120, 164, 60) * (1 + .3 * n2[k] + .2 * n3[k])[:, None]; pente = 1 - liss(.05, .16, np.abs(np.hypot(*normale(X, Y, 1.3)[:2])))
            p = np.maximum(liss(.04, .014, np.mod(q / 31. + niv * .37, 1)), 1 - pente)[:, None]; c = c * (1 - p) + dig * p; fr = liss(.3, .7, r[k])[:, None]; C[k] = C[k] * (1 - fr) + c * fr; vert[k] = vert[k] * (1 - fr[:, 0] * (.25 + .75 * e))
        # les champs du départ, et ceux du creux à la sortie du village : de longues planches cultivées
        k = (u < 252) & (d > 9.5) & (d < 46) & (o < 0) | (u > 2576) & (u < 2737) & (d > 20) & (d < 58) & (o > 0)
        if k.any(): b = np.floor(u[k] / 23.); q = np.mod(np.sin(b * 91.7) * 313.1, 1); w = np.mod(o[k], 1.4) / 1.4; c = np.where((q > .7)[:, None], v3(186, 160, 112), np.where((q > .4)[:, None], v3(120, 178, 62), v3(170, 198, 78))); c = c * (.86 + .22 * np.abs(w - .5) * 2)[:, None]; e = liss(.06, .02, np.mod(u[k] / 23., 1))[:, None]; C[k] = c * (1 - e) + HERBE * e; vert[k] *= .4
        dv, iv = J.voie(x, y); f = (liss(4.2, 2.4, dv) * (iv < J.VBOUT) * liss(3.6, 4.2, d))[:, None] * .9; C = C * (1 - f) + v3(150, 142, 122) * (1 + .3 * n3 + .2 * n2)[:, None] * f; vert = vert * (1 - f[:, 0])   # le long des rails
        # les cours des maisons : terre battue et gravier clair
        if len(s.cours):
            A = np.array(s.cours, float); t_ = J.cKDTree(A[:, :2]); dm, im = t_.query(np.stack([x, y], 1), distance_upper_bound=30); im = np.minimum(im, len(A) - 1); f = liss(1.5, -1.5, dm - A[im, 2] + n2 * 7); f = np.where(np.isfinite(dm), f, 0)[:, None] * .9; C = C * (1 - f) + GRAVIER * (1 + .22 * n3 + .1 * n2)[:, None] * f; vert = vert * (1 - f[:, 0])
        for g in s.sols: c, f = g(x, y, d, u, o); C = C * (1 - f[:, None]) + c * f[:, None]; vert = vert * (1 - f)
        # la rive : galets et sable
        e, _ = J.eau_ici(x, y); f = (liss(-5.5, -1.5, e + n2 * 4) * liss(3.8, 5.5, d))[:, None]; ga = bruit(x, y, .55, 26, 2); g = v3(190, 180, 146) * (1 + .22 * n3 + .5 * np.clip(ga, -.4, .4))[:, None]; g = np.where((ga > .16)[:, None], v3(170, 172, 166) * (1 + .3 * n3)[:, None], g); g = np.where((e > .5)[:, None], v3(96, 128, 116), g); C = C * (1 - f) + g * f; vert = vert * (1 - f[:, 0])
        C, vert = RZ.peinture(u, o, C, vert, n2, n3); C, vert = TH.peinture(x, y, d, u, o, C, vert, n2, n3)
        if dessus is not None: a = np.where(dessus, 30., a)   # au-dessus d'un tunnel : pas de route
        # la route : l'ancienne route du lac est brun-rouge, le virage au sol rouge a sa résine ; ailleurs, un goudron clair et chaud
        c = GOUDRON * (1 + .10 * bruit(x, y, 9, 41, 3) + .07 * n2 + .05 * n3)[:, None]; f = (liss(VT[1] + 4, VT[1] + 18, u) * liss(1196, 1180, u))[:, None]; c = c * (1 - f) + v3(158, 120, 96) * (1 + .14 * n2 + .08 * n3)[:, None] * f
        f = (liss(L1 - 27, L1 - 24, u) * liss(L1 + 27, L1 + 24, u))[:, None]; c = c * (1 - f) + v3(176, 92, 70) * (1 + .12 * n2 + .08 * n3)[:, None] * f; usure = np.exp(-((np.abs(a - 1.55) - .75) / .28) ** 2) * .05; c = c * (1 - usure)[:, None]; f = liss(J.DEMI + .07, J.DEMI - .07, a)[:, None]; C = C * (1 - f) + c * f; vert = vert * (1 - f[:, 0])
        f = (liss(14.2, 14., np.abs(u - J.PN)) * liss(3.2, 3.28, a) * liss(4.6, 4.4, a))[:, None]; C = C * (1 - f) + v3(158, 152, 142) * (1 + .2 * n3 + .1 * n2)[:, None] * f; vert = vert * (1 - f[:, 0])   # le bord du pont
        return C, vert

    def lumiere(s, x, y, voile):
        """la part de soleil : la pente, puis les ombres (voile de 0 à 1)"""
        nx, ny, nz = normale(x, y); k = (nx * J.SOLEIL[0] + ny * J.SOLEIL[1] + nz * J.SOLEIL[2]) / J.SOLEIL[2]; return liss(-.15, .85, k) * voile, .84 + .16 * np.clip(k, 0, 1.9)

    def couleur(s, x, y, voile, d=None, u=None, o=None, plat=None, dessus=None):
        if d is None: d, u, o = J.place(x, y)
        k = (u > 1430) & (u < 1662) & (d < 18)   # sous les bambous : des rais de soleil en travers de la route
        if k.any():
            a = np.arctan2(J.SOLEIL[1], J.SOLEIL[0]); p, q = -x[k] * np.sin(a) + y[k] * np.cos(a), x[k] * np.cos(a) + y[k] * np.sin(a); r = liss(.03, .20, bruit(p * 5.5, q * .30, 5.2, 91, 2)) * liss(-.25, .05, bruit(x[k], y[k], 17, 92, 2)); voile = np.array(voile, dtype=float); voile[k] = np.maximum(voile[k], r * .92)
        C, vert = s.teinte(x, y, d, u, o, None, dessus); l, g = s.lumiere(x, y, voile)
        r = RZ.dedans(u, o); l, g = np.where(r, voile, l), np.where(r, 1., g)
        if plat is not None: l, g = np.where(plat, voile, l), np.where(plat, 1., g)
        l = np.maximum(l, (.30 + .32 * np.clip(voile, 0, 1)) * TH.force(d, u, o) / .85); l = l[:, None]   # jamais noir entre les rangs de thé : à 2 700 m, on aurait dit un trou (30/12)
        C = C * g[:, None] * (l + (1 - l) * O_)
        if plat is not None:   # la route sous un tunnel : le jour des bouches, les lampes
            k = J.couvert(u) & (np.abs(o) < 4.6)
            if k.any(): import japon_moments; c = s.teinte(x[k], y[k], d[k], u[k], o[k])[0]; f = liss(J.DEMI + .04, J.DEMI + .16, np.abs(o[k]))[:, None]; C[k] = (c * (1 - f) + v3(150, 146, 138) * (1 + .3 * bruit(x[k], y[k], 1.6, 23, 2))[:, None] * f) * japon_moments.lueur(u[k]) * 1.05; vert[k] = 0
        return C, vert


# ---- les ombres : chaque bouquet de feuilles, chaque pan de toit, porté au sol le long du soleil
def porter(x, y, z):
    """où tombe l'ombre d'un point"""
    s = J.SOLEIL / J.SOLEIL[2]; X, Y = x, y
    for _ in range(3): g = J.sol(X, Y); t = np.clip(z - g, 0, 60); X, Y = x - s[0] * t, y - s[1] * t
    return X, Y, t


class Image:
    """l'image d'un morceau : où tombe un point du pays, et son dessin"""
    def __init__(s, u0, u1):
        s.a, s.b = max(0, u0 - 40), min(N - 1, u1 + 330); s.par = (T - 8) * RU; s.bandes = int(np.ceil((s.b - s.a) / s.par)); s.y0 = s.bandes * LARGEUR; s.haut = T - s.y0
        Q = J.P[int(max(0, u0 - 25)):int(min(N, u1 + 60))]; c = Q.mean(0); v = np.linalg.svd(Q - c, full_matrices=False)[2][0]; s.e = v; s.f = np.array([-v[1], v[0]]); q = (Q - c) @ np.stack([s.e, s.f], 1); m = (q.min(0) + q.max(0)) / 2; s.c = c + s.e * m[0] + s.f * m[1]; s.lx, s.ly = T * PAS / 2, s.haut * PAS / 2
    def pays(s, x, y):
        """-> la place dans l'image du pays (en points), et si l'on est dedans"""
        a, b = (x - s.c[0]) * s.e[0] + (y - s.c[1]) * s.e[1], (x - s.c[0]) * s.f[0] + (y - s.c[1]) * s.f[1]; return (a + s.lx) / PAS, (b + s.ly) / PAS + s.y0, (np.abs(a) < s.lx - 3) & (np.abs(b) < s.ly - 3)
    def route(s, u, o, k=None):
        """la place d'un point de la route (en points) ; k : la bande, si l'on sait laquelle"""
        q = np.asarray(u, float) - s.a; k = np.clip(np.floor(q / s.par), 0, s.bandes - 1) if k is None else k; return 4 + (q - k * s.par) / RU, k * LARGEUR + LARGEUR / 2 + np.asarray(o) / RO
    def places(s):
        """tous les points de l'image -> x, y, et leur mètre et leur écart pour les bandes"""
        j, i = np.mgrid[0:s.y0, 0:T] + .5; k = np.floor(j / LARGEUR); u = np.clip(s.a + k * s.par + (i - 4) * RU, 0, N - 1.01); o = (j - k * LARGEUR - LARGEUR / 2) * RO; Q = J.pos(u.ravel(), o.ravel()); j, i = np.mgrid[s.y0:T, 0:T] + .5; a, b = i * PAS - s.lx, (j - s.y0) * PAS - s.ly
        return Q[:, 0], Q[:, 1], u.ravel(), o.ravel(), (s.c[0] + a * s.e[0] + b * s.f[0]).ravel(), (s.c[1] + a * s.e[1] + b * s.f[1]).ravel()


def ombres(im, blobs, faces, C):
    """la carte des ombres (0 : plein soleil, 1 : à l'ombre) de toute l'image. blobs : (x, y, z, rayon) des bouquets ; faces : des polygones (n, 3) des maisons ; C : la canopée, pour ce qui est loin"""
    M = np.zeros((T, T), "u1"); x, y, z, r = blobs; X, Y, t = porter(x, y, z); d, u, o = J.place(X, Y); g = 1 / J.SOLEIL[2]; ang = np.degrees(np.arctan2(J.SOLEIL[1], J.SOLEIL[0]))
    a, b, dedans = im.pays(X, Y); w = ang - np.degrees(np.arctan2(im.e[1], im.e[0]))
    for i in np.flatnonzero(dedans): cv2.ellipse(M, (int(a[i] * 16), int(b[i] * 16)), (max(8, int(r[i] / PAS * 16 * 1.25)), max(8, int(r[i] / PAS * 16 * .95))), w, 0, 360, 255, -1, cv2.LINE_AA, 4)
    M[:im.y0] = 0; pres = np.flatnonzero((np.abs(o) < 10.5) & (u > im.a - 5) & (u < im.b + 5)); cap = np.degrees(np.arctan2(*J.TA[np.clip(u, 0, N - 1).astype(int)].T[::-1])); from japon_vert import Alea, nom_de; noms = nom_de(x, y) + np.round((z + 100) * 20).astype(np.uint64); H = np.stack([Alea(noms, 50 + j).random((len(x), 3)) for j in range(6)], 1)   # les trous de lumière restent à la même place d'un morceau à l'autre
    for i in pres:   # sur la route : des petits ronds de feuilles, pas une tache
        for h in H[i]:
            q, e = r[i] * .85 * np.sqrt(h[0]), h[1] * 6.283; uu, oo = u[i] + q * np.cos(e) * 1.3, o[i] + q * np.sin(e); k = np.floor((uu - im.a) / im.par); rr = max(.13, r[i] * (.14 + .20 * h[2]))
            for kk in {k, np.floor((uu - rr * 2 - im.a) / im.par), np.floor((uu + rr * 2 - im.a) / im.par)}:
                if 0 <= kk < im.bandes: A, B = im.route(uu, oo, kk); y0 = int(kk * LARGEUR); cv2.ellipse(M[y0:y0 + LARGEUR], (int(A * 16), int((B - y0) * 16)), (int(rr / RU * 16 * 1.35), int(rr / RO * 16)), ang - cap[i], 0, 360, 255, -1, cv2.LINE_AA, 4)
    if len(faces):   # les maisons, les murs, les poteaux : chaque triangle qui regarde le soleil, porté au sol d'un seul coup
        F = np.asarray(faces); w = np.cross(F[:, 1] - F[:, 0], F[:, 2] - F[:, 0]) @ J.SOLEIL; F = F[np.abs(w) > 2e-4]; X, Y, t = porter(*F.reshape(-1, 3).T); A, B, k = im.pays(X, Y); k = k.reshape(-1, 3).all(1); Q = np.round(np.stack([A, B - im.y0], 1).reshape(-1, 3, 2) * 16).astype(np.int32)
        for q in Q[k]: cv2.fillConvexPoly(M[im.y0:], q, 255, cv2.LINE_AA, 4)
        d, u, o = (v.reshape(-1, 3) for v in J.place(X, Y)); pres = np.flatnonzero((d.min(1) < 10) & (np.ptp(u, axis=1) < 60)); k0, k1 = np.floor((u.min(1) - im.a) / im.par).astype(int), np.floor((u.max(1) - im.a) / im.par).astype(int)
        for i in pres:
            for kk in range(max(0, k0[i]), min(im.bandes - 1, k1[i]) + 1): A, B = im.route(u[i], o[i], kk); y0 = int(kk * LARGEUR); cv2.fillConvexPoly(M[y0:y0 + LARGEUR], np.round(np.c_[A, B - y0] * 16).astype(np.int32), 255, cv2.LINE_AA, 4)
    M = M.astype("f4") / 255; M[:im.y0] = cv2.GaussianBlur(M[:im.y0], (0, 0), .55); M[im.y0:] = cv2.GaussianBlur(M[im.y0:], (0, 0), .7); return M


def peindre(sol, im, blobs, faces, C):
    """l'image du morceau, prête pour le jeu"""
    M = ombres(im, blobs, faces, C); xr, yr, ur, or_, xp, yp = im.places(); I = np.zeros((T, T, 3), "f4"); n = len(xr); t = np.linspace(0, n, 9).astype(int)
    from concurrent.futures import ThreadPoolExecutor
    def bande_(a, b): x, y, u, o = xr[a:b], yr[a:b], ur[a:b], or_[a:b]; v = (1 - M[:im.y0].ravel()[a:b]) * voiler(x, y, C, np.abs(o)); return sol.couleur(x, y, v, np.abs(o), u, o, np.abs(o) < np.where(o > 0, J.mur(u, 1)[0], J.mur(u, -1)[0]) + .3)[0]
    def pays_(a, b): x, y = xp[a:b], yp[a:b]; d, u, o = J.place(x, y); v = (1 - M[im.y0:].ravel()[a:b]) * voiler(x, y, C, d); return sol.couleur(x, y, v, d, u, o, None, J.couvert(u) & (d < 12))[0]
    with ThreadPoolExecutor(4) as E:
        A = list(E.map(bande_, t[:-1], t[1:])); t = np.linspace(0, len(xp), 13).astype(int); B = list(E.map(pays_, t[:-1], t[1:]))
    I[:im.y0] = np.concatenate(A).reshape(im.y0, T, 3); I[im.y0:] = np.concatenate(B).reshape(im.haut, T, 3); return np.clip(np.round(I), 0, 255).astype("u1")
def voiler(x, y, C, d):
    """sous les grands bois, l'ombre des arbres trop loin pour être portés un par un"""
    v = S.voile(C, x, y, J.sol(x, y), (6, 12, 20)); dessus = liss(1.5, 5, S.lire_canopee(C, x, y) - J.sol(x, y)); v = v * (1 - .35 * dessus); return np.where(d < 70, 1 - (1 - v) * liss(8, 45, d) * .8, v)
