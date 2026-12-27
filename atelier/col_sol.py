"""Le petit col repeint, le sol : ses couleurs au soleil et à l'ombre, puis l'image du décor (chemins.webp, 2048 × 2048) :
en haut, la route et ses 8 m de chaque côté, déroulées en bandes ; en dessous, le pays vu d'en haut (45 cm par point). Et pays.webp : le pays au loin, jusqu'aux volcans (3 m par point)."""
from concurrent.futures import ThreadPoolExecutor
import cv2, numpy as np
import col_pays as J, col_semis as S
from col_pays import N, bruit, liss, v3

T = 2048; RU, RO = .125, 1 / 12; LARGEUR = 208; PAS = .45   # mètres par point : le long, en travers, le pays ; LARGEUR : une bande, avec 8 points de marge de chaque côté
O_, CHAUD = v3(.44, .56, .80), v3(1.07, 1.0, .88)   # ce que devient une couleur à l'ombre ; au soleil de la fin d'après-midi
O_ROUTE = v3(.50, .52, .66)   # à l'ombre, un goudron gris reste gris, à peine bleu
HERBE, HERBE2, BLOND, SOUS, FEUILLES_, GOUDRON, SCORIE, MOUSSE = v3(108, 154, 54), v3(156, 192, 72), v3(212, 196, 106), v3(92, 116, 54), v3(150, 112, 74), v3(154, 153, 154), v3(152, 118, 98), v3(146, 164, 70)


def normale(x, y, e=1.5):
    dx, dy = (J.sol(x + e, y) - J.sol(x - e, y)) / (2 * e), (J.sol(x, y + e) - J.sol(x, y - e)) / (2 * e); n = np.sqrt(1 + dx * dx + dy * dy); return -dx / n, -dy / n, 1 / n
def fleuri(x, y): """le semis des fleurs : des nappes de marguerites quand il monte, de centaurées quand il descend"""; return bruit(x, y, 5, 71, 2) + .6 * bruit(x, y, 23, 77, 2)
def foin(x, y, d, n2):
    """un pré qu'on vient de faucher, en bandes droites -> sa couleur, et où il est"""
    r = .5 + .5 * np.tanh(2.6 * np.sin((x * .42 + y * .91) * 2 * np.pi / 9.)); f = liss(33, 39, d + 5 * n2) * liss(124, 108, d + 9 * n2); return v3(146, 182, 68) + (v3(178, 198, 86) - v3(146, 182, 68)) * r[:, None], (f * .85)[:, None]
def grain():
    """le détail du sol, 8 m de côté, répété : rouge, le goudron (celui du Japon) ; vert, une herbe rase, en brins de quelques centimètres"""
    import japon_ciel as K; n = 1024; h = np.random.default_rng(6); V = np.zeros((n, n), "f4") + .5
    for i in range(16000):
        x, y, w, l = h.uniform(0, n), h.uniform(0, n), h.uniform(0, 6.283), h.uniform(5, 13); P = np.array([(x - 1.6 * np.sin(w), y + 1.6 * np.cos(w)), (x + np.cos(w) * l, y + np.sin(w) * l), (x + 1.6 * np.sin(w), y - 1.6 * np.cos(w))]); t = float(np.clip(h.normal(.55, .17), .1, 1))
        for a in (0, -n if x > n / 2 else n):
            for b in (0, -n if y > n / 2 else n): cv2.fillPoly(V, [np.round((P + [a, b]) * 16).astype(np.int32)], t, cv2.LINE_AA, 4)
    G = K.grain(); G[..., 1] = np.clip(V / V.mean() * .5, 0, 1) * 255; return G
def champs(x, y):
    """la couleur des parcelles du bocage -> couleur, la part de haie"""
    n, e = J.parcelles(x, y); L = np.array([(132, 172, 62), (164, 192, 78), (204, 198, 108), (120, 162, 60), (220, 194, 112), (150, 184, 70), (186, 196, 92)], float); C = L[np.minimum((n * len(L)).astype(int), len(L) - 1)]; r = .5 + .5 * np.cos((x * np.cos(n * 9) + y * np.sin(n * 9)) * 2 * np.pi / 7.); fauche = (n > .28) & (n < .43) | (n > .57) & (n < .71); C = C * np.where(fauche, .95 + .09 * r, 1.)[:, None]; return C, liss(3.4, 1.6, e)


class Sol:
    def teinte(s, x, y, d, u, o):
        """-> la couleur au soleil (n, 3), et la part d'herbe (n) : de 0 (goudron, eau, terre) à 1"""
        n0, n1, n2, n3 = bruit(x, y, 120, 20, 3), bruit(x, y, 34, 21), bruit(x, y, 7, 22, 3), bruit(x, y, 1.6, 23, 2); fo = S.foret(x, y, d, u, o); nx, ny, nz = normale(x, y, 2.); fo = np.where(d < 60, liss(-2.5, 2., d - J.ouvert(u, o) + n2 * 4) * (o > 0), fo)
        C = HERBE + (HERBE2 - HERBE) * np.clip(.46 + n1 * 1.4 + n2 * 1.0, 0, 1)[:, None]; sec = np.clip(liss(-.02, .26, n0 + .7 * n1) * .55 + .35 * liss(.10, .32, n2 + .5 * n1), 0, .72)[:, None] * (1 - .6 * liss(5.5, 3.5, d))[:, None]; C = C * (1 - sec) + BLOND * sec; C = C * (1 + .17 * n3)[:, None]
        k = (d > 70) & (o < 0)
        if k.any(): c, ha = champs(x[k], y[k]); f = (liss(70, 100, d[k]) * liss(.40, .22, np.hypot(nx, ny)[k] / nz[k]))[:, None]; c = c * (1 + .10 * n3[k] + .12 * n2[k])[:, None]; c = c * (1 - ha[:, None]) + v3(74, 104, 48) * ha[:, None]; C[k] = C[k] * (1 - f) + c * f
        k = (o < -30) & (d < 150)   # le pré fauché, en contrebas : le foin en andains, le long de la pente
        if k.any(): c, f = foin(x[k], y[k], d[k], n2[k]); C[k] = C[k] * (1 - f) + c * (1 + .12 * n3[k])[:, None] * f
        p = (1 - fo) * liss(4, 8, d); w = bruit(x, y, 2.3, 24, 2); C = C * (1 - .20 * liss(.04, .20, w) * p + .10 * liss(-.06, -.22, w) * p)[:, None]   # des touffes plus sombres, d'autres plus claires
        q = liss(.94, .84, nz) * p * liss(120, 60, d); h_ = np.mod(J.sol(x, y) / 1.3 + n2 * .9 + n1 * .8, 1); C = C * (1 - (.20 * liss(.30, .06, h_) - .10 * liss(.45, .75, h_)) * q)[:, None]   # sur une pente raide, les sentes des troupeaux : de petites marches qui suivent la colline
        b = SOUS * (1 + .5 * n2 + .25 * n3)[:, None]; e = (liss(-.05, .16, bruit(x, y, 4.5, 28, 3)) * .85)[:, None]; b = b * (1 - e) + FEUILLES_ * (1 + .45 * n3)[:, None] * e; C = C * (1 - fo[:, None]) + b * fo[:, None]; vert = 1 - .45 * fo
        # le bas-côté : la pouzzolane, rouge sombre, contre le goudron ; de la mousse ; puis l'herbe
        a = np.abs(o); m = (1 - liss(2.22, 2.72, a + n2 * 1.3))[:, None]; t = SCORIE * (1 + .34 * n3 + .2 * n2)[:, None]; mo = liss(-.24, .04, bruit(x, y, 2.6, 31, 2))[:, None]; t = t * (1 - mo) + MOUSSE * (1 + .3 * n3)[:, None] * mo; C = C * (1 - m) + t * m; vert = vert * (1 - .7 * m[:, 0])
        # les autres routes, les chemins, le ruisseau : vus de loin
        for l in J.LIGNES:
            if l.nom == "C": continue
            e = l.bord(x, -y)[0]; k = e < 3
            if not k.any(): continue
            c = {"terre": v3(186, 160, 124), "eau": v3(96, 134, 150)}.get(l.sorte, v3(150, 146, 140)); f = liss(.35, -.35, e[k] + (n2[k] * .8 if l.sorte == "terre" else 0))[:, None]; C[k] = C[k] * (1 - f) + c * (1 + .1 * n3[k])[:, None] * f; vert[k] *= 1 - f[:, 0]
        # la route : un goudron clair et chaud, les traces des roues, quelques reprises
        c = GOUDRON * (1 + .12 * bruit(x, y, 9, 41, 3) + .08 * n2 + .05 * n3)[:, None]; usure = np.exp(-((a - .98) / .34) ** 2) * .055; rep = liss(.22, .25, bruit(u, o * 2.2, 7.5, 42, 2)); c = c * (1 + usure - .10 * rep)[:, None]; f = liss(DEMI_ + .06, DEMI_ - .06, a)[:, None]; C = C * (1 - f) + c * f; vert = vert * (1 - f[:, 0]); return C, vert

    def lumiere(s, x, y, voile):
        """la part de soleil : la pente, puis les ombres (voile de 0 à 1)"""
        nx, ny, nz = normale(x, y); k = (nx * J.SOLEIL[0] + ny * J.SOLEIL[1] + nz * J.SOLEIL[2]) / J.SOLEIL[2]; return liss(-.10, .85, k) * voile, .86 + .15 * np.clip(k, 0, 1.8)

    def couleur(s, x, y, voile, d=None, u=None, o=None, plat=None):
        if d is None: d, u, o = J.place(x, y)
        C, vert = s.teinte(x, y, d, u, o); l, g = s.lumiere(x, y, voile)
        if plat is not None: l, g = np.where(plat, voile, l), np.where(plat, 1., g)
        l = l[:, None]; r = liss(DEMI_ + .10, DEMI_ - .04, np.abs(o))[:, None]; return C * g[:, None] * (l * CHAUD + (1 - l) * (O_ + (O_ROUTE - O_) * r)), vert
DEMI_ = J.DEMI


# ---- les ombres : chaque bouquet de feuilles, chaque pierre, porté au sol le long du soleil
def porter(x, y, z):
    """où tombe l'ombre d'un point"""
    s = J.SOLEIL / J.SOLEIL[2]; X, Y = x, y
    for _ in range(4): g = J.sol(X, Y); t = np.clip(z - g, 0, 60); X, Y = x - s[0] * t, y - s[1] * t
    return X, Y, t


class Image:
    """l'image du décor : où tombe un point du pays, et son dessin"""
    def __init__(s, u0, u1):
        s.a, s.b = max(0, u0 - 40), min(N - 1, u1 + 330); s.par = (T - 8) * RU; s.bandes = int(np.ceil((s.b - s.a) / s.par)); s.y0 = s.bandes * LARGEUR; s.haut = T - s.y0
        Q = J.P[int(max(0, u0 - 25)):int(min(N, u1 + 60))]; c = Q.mean(0); v = np.linalg.svd(Q - c, full_matrices=False)[2][0]; s.e = v; s.f = np.array([-v[1], v[0]]); q = (Q - c) @ np.stack([s.e, s.f], 1); m = (q.min(0) + q.max(0)) / 2; s.c = c + s.e * m[0] + s.f * m[1]; s.lx, s.ly = T * PAS / 2, s.haut * PAS / 2
    def pays(s, x, y):
        """-> la place dans l'image du pays (en points), et si l'on est dedans"""
        a, b = (x - s.c[0]) * s.e[0] + (y - s.c[1]) * s.e[1], (x - s.c[0]) * s.f[0] + (y - s.c[1]) * s.f[1]; return (a + s.lx) / PAS, (b + s.ly) / PAS + s.y0, (np.abs(a) < s.lx - 3) & (np.abs(b) < s.ly - 3)
    def route(s, u, o, k=None):
        """la place d'un point de la route (en points) ; k : la bande, si l'on sait laquelle"""
        q = np.asarray(u, float) - s.a; k = np.clip(np.floor(q / s.par), 0, s.bandes - 1) if k is None else k; return 4 + (q - k * s.par) / RU, k * LARGEUR + LARGEUR / 2 + np.asarray(o) / RO
    def ombre(s, x, y, d, u, o):
        """l'ombre peinte à cet endroit (0 : soleil)"""
        r = np.zeros(len(x)); A, B, k = s.pays(x, y); r[k] = s.M[B[k].astype(int), A[k].astype(int)]; k = (np.abs(o) < 8) & (u > s.a + 1) & (u < s.b - 1); A, B = s.route(u[k], o[k]); r[k] = s.M[np.clip(B, 0, T - 1).astype(int), np.clip(A, 0, T - 1).astype(int)]; return r
    def places(s):
        """tous les points de l'image -> x, y, et leur mètre et leur écart pour les bandes"""
        j, i = np.mgrid[0:s.y0, 0:T] + .5; k = np.floor(j / LARGEUR); u = np.clip(s.a + k * s.par + (i - 4) * RU, 0, N - 1.01); o = (j - k * LARGEUR - LARGEUR / 2) * RO; Q = J.pos(u.ravel(), o.ravel()); j, i = np.mgrid[s.y0:T, 0:T] + .5; a, b = i * PAS - s.lx, (j - s.y0) * PAS - s.ly
        return Q[:, 0], Q[:, 1], u.ravel(), o.ravel(), (s.c[0] + a * s.e[0] + b * s.f[0]).ravel(), (s.c[1] + a * s.e[1] + b * s.f[1]).ravel()


def ombres(im, blobs, bati):
    """la carte des ombres (0 : plein soleil, 1 : à l'ombre) de toute l'image. blobs : (x, y, z, rayon) des bouquets ; bati : des triangles (n, 3, 3), et la force de leur ombre"""
    from col_vert import Alea, nom_de
    M = np.zeros((T, T), "u1"); x, y, z, r = blobs; X, Y, t = porter(x, y, z); d, u, o = J.place(X, Y); ang = np.degrees(np.arctan2(J.SOLEIL[1], J.SOLEIL[0])); a, b, dedans = im.pays(X, Y); w = ang - np.degrees(np.arctan2(im.e[1], im.e[0]))
    for i in np.flatnonzero(dedans): cv2.ellipse(M, (int(a[i] * 16), int(b[i] * 16)), (max(8, int(r[i] / PAS * 16 * 1.30)), max(8, int(r[i] / PAS * 16 * .92))), w, 0, 360, 255, -1, cv2.LINE_AA, 4)
    M[:im.y0] = 0; pres = np.flatnonzero((np.abs(o) < 10.5) & (u > im.a - 5) & (u < im.b + 5)); cap = np.degrees(np.arctan2(*J.TA[np.clip(u, 0, N - 1).astype(int)].T[::-1])); noms = nom_de(x, y) + np.round((z + 100) * 20).astype(np.uint64); H = np.stack([Alea(noms, 50 + j).random((len(x), 3)) for j in range(8)], 1); pres = pres[Alea(noms, 60).random(len(x))[pres] < .80]
    for i in pres:   # sur la route : des petits ronds de feuilles, pas une tache
        for h in H[i]:
            q, e = r[i] * 1.0 * np.sqrt(h[0]), h[1] * 6.283; uu, oo = u[i] + q * np.cos(e) * 1.3, o[i] + q * np.sin(e); k = np.floor((uu - im.a) / im.par); rr = max(.09, r[i] * (.08 + .13 * h[2]))
            for kk in {k, np.floor((uu - rr * 2 - im.a) / im.par), np.floor((uu + rr * 2 - im.a) / im.par)}:
                if 0 <= kk < im.bandes: A, B = im.route(uu, oo, kk); y0 = int(kk * LARGEUR); cv2.ellipse(M[y0:y0 + LARGEUR], (int(A * 16), int((B - y0) * 16)), (int(rr / RU * 16 * 1.35), int(rr / RO * 16)), ang - cap[i], 0, 360, 255, -1, cv2.LINE_AA, 4)
    for F, force in bati:
        ton = int(255 * force); F = np.asarray(F); w = np.cross(F[:, 1] - F[:, 0], F[:, 2] - F[:, 0]) @ J.SOLEIL; F = F[np.abs(w) > 2e-4]; X, Y, t = porter(*F.reshape(-1, 3).T); A, B, k = im.pays(X, Y); k = k.reshape(-1, 3).all(1); Q = np.round(np.stack([A, B - im.y0], 1).reshape(-1, 3, 2) * 16).astype(np.int32)
        for q in Q[k]: cv2.fillConvexPoly(M[im.y0:], q, ton, cv2.LINE_AA, 4)
        d, u, o = (v.reshape(-1, 3) for v in J.place(X, Y)); pres = np.flatnonzero((d.min(1) < 10) & (np.ptp(u, axis=1) < 60)); k0, k1 = np.floor((u.min(1) - im.a) / im.par).astype(int), np.floor((u.max(1) - im.a) / im.par).astype(int)
        for i in pres:
            for kk in range(max(0, k0[i]), min(im.bandes - 1, k1[i]) + 1): A, B = im.route(u[i], o[i], kk); y0 = int(kk * LARGEUR); cv2.fillConvexPoly(M[y0:y0 + LARGEUR], np.round(np.c_[A, B - y0] * 16).astype(np.int32), ton, cv2.LINE_AA, 4)
    M = M.astype("f4") / 255; M[:im.y0] = cv2.GaussianBlur(M[:im.y0], (0, 0), .62); M[im.y0:] = cv2.GaussianBlur(M[im.y0:], (0, 0), .7); return M


def voiler(x, y, C, d):
    """sous les grands bois, l'ombre des arbres trop loin pour être portés un par un"""
    v = S.voile(C, x, y, J.sol(x, y), (6, 12, 20)); dessus = liss(1.5, 5, S.lire_canopee(C, x, y) - J.sol(x, y)); v = v * (1 - .35 * dessus); return np.where(d < 70, 1 - (1 - v) * liss(8, 45, d) * .8, v)
def peindre(sol, im, blobs, bati, C):
    """l'image du décor, prête pour le jeu"""
    M = im.M = ombres(im, blobs, bati); xr, yr, ur, or_, xp, yp = im.places(); I = np.zeros((T, T, 3), "f4"); t = np.linspace(0, len(xr), 13).astype(int)
    def bande_(a, b): x, y, u, o = xr[a:b], yr[a:b], ur[a:b], or_[a:b]; v = (1 - M[:im.y0].ravel()[a:b]) * voiler(x, y, C, np.abs(o)); return sol.couleur(x, y, v, np.abs(o), u, o, np.abs(o) < np.where((o > 0) & (J.mur(u, 1)[1] > 0), J.mur(u, 1)[0] + .1, 2.6))[0]
    def pays_(a, b): x, y = xp[a:b], yp[a:b]; d, u, o = J.place(x, y); v = (1 - M[im.y0:].ravel()[a:b]) * voiler(x, y, C, d); return sol.couleur(x, y, v, d, u, o)[0]
    with ThreadPoolExecutor(6) as E: A = list(E.map(bande_, t[:-1], t[1:])); t = np.linspace(0, len(xp), 31).astype(int); B = list(E.map(pays_, t[:-1], t[1:]))
    I[:im.y0] = np.concatenate(A).reshape(im.y0, T, 3); I[im.y0:] = np.concatenate(B).reshape(im.haut, T, 3); return np.clip(np.round(I), 0, 255).astype("u1")


# ---- le pays au loin : 2048 points de 3 m, du bas du col jusqu'aux volcans
LOIN = (-1700., -3100., 3.)
def pays_loin():
    """-> l'image (2048, 2048, 4) : la couleur, soleil et ombre compris ; la part de bois. La première ligne est au sud"""
    def rang(L):
        X, Y = np.meshgrid(LOIN[0] + (np.arange(T) + .5) * LOIN[2], LOIN[1] + (L + .5) * LOIN[2]); x, y = X.ravel(), Y.ravel(); z = J.sol(x, y); b = J.boise(x, y, z); e = 14.; gx, gy = (J.sol(x + e, y) - J.sol(x - e, y)) / (2 * e), (J.sol(x, y + e) - J.sol(x, y - e)) / (2 * e); p = np.hypot(gx, gy)
        n1, n2, n3 = bruit(x, y, 210, 51, 3), bruit(x, y, 46, 52, 3), bruit(x, y, 9, 53, 2); c, ha = champs(x, y); pre = HERBE + (HERBE2 - HERBE) * np.clip(.5 + n1 * 1.4 + n2, 0, 1)[:, None]; q = (liss(.26, .12, p) * liss(-.16, .02, n1 + .4 * n2 + .1))[:, None]; pre = pre * (1 - q) + c * q; ha = ha * q[:, 0] * liss(-.18, -.02, bruit(x, y, 60, 56, 2))
        d = np.hypot(x - J.DOME[0], y - J.DOME[1]); haut = liss(1000, 700, d)[:, None]; pre = pre * (1 - haut) + (v3(158, 186, 76) + (v3(224, 206, 112) - v3(158, 186, 76)) * np.clip(.42 + 1.9 * n2 + 1.2 * n1, 0, 1)[:, None]) * haut   # l'herbe du sommet : dorée
        t = np.clip(.5 + 1.5 * n1 + .9 * n2, 0, 1)[:, None]; bo = v3(60, 98, 50) * (1 - t) + v3(112, 146, 58) * t; so = liss(.02, .16, bruit(x, y, 130, 57, 3))[:, None]; bo = bo * (1 - .55 * so) + v3(44, 84, 60) * .55 * so; b = np.maximum(b, ha * .9)[:, None]; C = (pre * (1 + .10 * n3)[:, None]) * (1 - b) + bo * b
        k = (-gx * J.SOLEIL[0] - gy * J.SOLEIL[1] + J.SOLEIL[2]) / np.sqrt(1 + gx * gx + gy * gy) / J.SOLEIL[2]; l = liss(.05, .95, k); s = J.SOLEIL / np.hypot(*J.SOLEIL[:2]); om = np.zeros(len(x))   # la pente, puis l'ombre portée des volcans
        for q_ in (40, 90, 170, 300, 480, 720): om = np.maximum(om, liss(-4, 14, J.sol(x + s[0] * q_, y + s[1] * q_) - (z + s[2] * q_)))
        nua = liss(.05, .17, bruit(x + 900, y, 900, 58, 3)); nua = nua * liss(900, 1700, d); l = (l * (1 - om) * (1 - .66 * np.maximum(nua, J.nuage(x, y))))[:, None]; C = C * (.90 + .16 * np.clip(k, 0, 1.7))[:, None] * (l * CHAUD + (1 - l) * O_)   # l'ombre des nuages passe sur le pays
        r = 30.; cr = z - (J.sol(x + r, y) + J.sol(x - r, y) + J.sol(x, y + r) + J.sol(x, y - r)) / 4; C = C * (1 + .16 * liss(1., 7., cr) * l[:, 0] - .24 * liss(-1., -7., cr))[:, None]; return np.c_[C, b * 255]   # les crêtes prennent le soleil, les plis restent dans l'ombre
    with ThreadPoolExecutor(6) as E: I = np.concatenate(list(E.map(rang, np.array_split(np.arange(T), 64))))
    return np.clip(np.round(I.reshape(T, T, 4)), 0, 255).astype("u1")
