"""Le petit col repeint, le sol : ses couleurs au soleil et à l'ombre. Tout le tour est peint une seule fois (fond), puis chaque morceau de décor y prend ce qu'il lui faut (Image) :
l'image d'un morceau (chemins-k.webp, 2048 × 2048) porte la route et les chemins, avec 8 m de chaque côté, déroulés en bandes ; puis ses carrefours, vus d'en haut au même grain ; puis le pays vu d'en haut (45 cm par point).
Et pays.webp : le pays au loin, jusqu'aux volcans (3 m par point).
Les autres heures (col_heures.py) sont peintes en même temps, chacune dans ses propres images : « clair », la couleur seule et à part ce qu'elle reçoit de soleil (la brume, la nuit, les averses : code/monde/col.js fait le reste) ;
« soir », les longues ombres du couchant ; « neige »."""
from concurrent.futures import ThreadPoolExecutor
from contextlib import nullcontext
import cv2, numpy as np
import col_lieux as K, col_pays as J, col_semis as S
from col_pays import N, bruit, liss, v3

T = 2048; RU, RO = .125, 1 / 12; LARGEUR = 208; PAS = .45   # mètres par point : le long, en travers, le pays ; LARGEUR : une bande, avec 8 points de marge de chaque côté
PAYS = (-260., -160., 1424)   # le pays vu d'en haut : son coin sud-ouest, combien de rangs (2048 points de large)
AVANT = 170; LONGS = {"VO": 75, "VE": 75, "R": 80, "F": 50, "S": 45, "B": 45, "EN": 40, "ES": 40}   # la route déroulée loin devant le morceau ; les premiers mètres des routes et des chemins qui en partent
O_, CHAUD = v3(.44, .56, .80), v3(1.07, 1.0, .88)   # ce que devient une couleur à l'ombre ; au soleil de la fin d'après-midi
O_ROUTE = v3(.50, .52, .66)   # à l'ombre, un goudron gris reste gris, à peine bleu
SOIR_S, SOIR_O, SOIR_RS, SOIR_RO = v3(1.30, .84, .44), v3(.52, .43, .62), v3(1.10, .80, .64), v3(.50, .42, .58)   # le couchant : au soleil, à l'ombre ; la route au soleil, à l'ombre
NEIGE_S, NEIGE_O, NEIGE_RO = v3(.995, .98, .95), v3(.655, .74, .915), v3(.60, .635, .75)   # sous la neige
JOUR_, CLAIR_, SOIR_, NEIGE_ = (slice(*q) for q in ((0, 3), (3, 7), (7, 10), (10, 13))); TOUTES = dict(jour=JOUR_, clair=CLAIR_, soir=SOIR_, neige=NEIGE_)   # leur place dans une couche peinte
HERBE, HERBE2, BLOND, SOUS, FEUILLES_, GOUDRON, SCORIE, MOUSSE = v3(108, 154, 54), v3(156, 192, 72), v3(212, 196, 106), v3(92, 116, 54), v3(150, 112, 74), v3(154, 153, 154), v3(152, 118, 98), v3(146, 164, 70)


def normale(x, y, e=1.5):
    dx, dy = (J.sol(x + e, y) - J.sol(x - e, y)) / (2 * e), (J.sol(x, y + e) - J.sol(x, y - e)) / (2 * e); n = np.sqrt(1 + dx * dx + dy * dy); return -dx / n, -dy / n, 1 / n
def fleuri(x, y): """le semis des fleurs : des nappes de marguerites quand il monte, de centaurées quand il descend"""; return bruit(x, y, 5, 71, 2) + .6 * bruit(x, y, 23, 77, 2)
def foin(x, y, n2):
    """les prés qu'on vient de faucher (col_lieux.FOINS), en bandes droites -> leur couleur, et où ils sont"""
    r = .5 + .5 * np.tanh(2.6 * np.sin((x * .42 + y * .91) * 2 * np.pi / 9.)); f = np.zeros(len(x))
    for X, Y, a, b, w in K.FOINS: c, s = np.cos(np.radians(w)), np.sin(np.radians(w)); p, q = x - X, y - Y; e = (np.abs((p * c + q * s) / a) ** 4 + np.abs((q * c - p * s) / b) ** 4) ** .25; f = np.maximum(f, liss(1.02, .94, e + .10 * n2))
    return v3(146, 182, 68) + (v3(178, 198, 86) - v3(146, 182, 68)) * r[:, None], (f * .85)[:, None]
def grain():
    """le détail du sol, 8 m de côté, répété : rouge, le goudron (celui du Japon) ; vert, une herbe rase, en brins de quelques centimètres"""
    import japon_ciel as Q; n = 1024; h = np.random.default_rng(6); V = np.zeros((n, n), "f4") + .5
    for i in range(16000):
        x, y, w, l = h.uniform(0, n), h.uniform(0, n), h.uniform(0, 6.283), h.uniform(5, 13); P = np.array([(x - 1.6 * np.sin(w), y + 1.6 * np.cos(w)), (x + np.cos(w) * l, y + np.sin(w) * l), (x + 1.6 * np.sin(w), y - 1.6 * np.cos(w))]); t = float(np.clip(h.normal(.55, .17), .1, 1))
        for a in (0, -n if x > n / 2 else n):
            for b in (0, -n if y > n / 2 else n): cv2.fillPoly(V, [np.round((P + [a, b]) * 16).astype(np.int32)], t, cv2.LINE_AA, 4)
    G = Q.grain(); G[..., 1] = np.clip(V / V.mean() * .5, 0, 1) * 255; return G
def champs(x, y):
    """la couleur des parcelles du bocage -> couleur, la part de haie"""
    n, e = J.parcelles(x, y); L = np.array([(132, 172, 62), (164, 192, 78), (204, 198, 108), (120, 162, 60), (220, 194, 112), (150, 184, 70), (186, 196, 92)], float); C = L[np.minimum((n * len(L)).astype(int), len(L) - 1)]; r = .5 + .5 * np.cos((x * np.cos(n * 9) + y * np.sin(n * 9)) * 2 * np.pi / 7.); fauche = (n > .28) & (n < .43) | (n > .57) & (n < .71); C = C * np.where(fauche, .95 + .09 * r, 1.)[:, None]; return C, liss(3.4, 1.6, e)


class Sol:
    def teinte(s, x, y, d, u, o, ch=None, axe=None, flou=.06):
        """-> la couleur au soleil (n, 3) ; la part d'herbe (n), de 0 (goudron, eau, terre) à 1 ; l'écart au bord du goudron, compté comme sur la route du col (2,1 : le bord)
        ch : la distance au goudron, à tout ce qui se roule, à l'eau (J.champs_) ; axe : l'écart à l'axe de la route et sa demi-largeur, pour les traces des roues ; flou : le bord du goudron"""
        dur, f, eau = J.champs_(x, y) if ch is None else ch; e = DEMI_ + dur; z = J.sol(x, y)
        n0, n1, n2, n3 = bruit(x, y, 120, 20, 3), bruit(x, y, 34, 21), bruit(x, y, 7, 22, 3), bruit(x, y, 1.6, 23, 2); fo = S.sous_bois(x, y, d, u, o, n2); nx, ny, nz = normale(x, y, 2.); som = K.sommet(u) * liss(75, 35, d + 14 * n2)
        C = HERBE + (HERBE2 - HERBE) * np.clip(.46 + n1 * 1.4 + n2 * 1.0, 0, 1)[:, None]; sec = np.clip(liss(-.02, .26, n0 + .7 * n1) * .55 + .35 * liss(.10, .32, n2 + .5 * n1) + .40 * som, 0, .72 + .10 * som)[:, None] * (1 - .6 * liss(5.5, 3.5, e))[:, None]; C = C * (1 - sec) + BLOND * sec; C = C * (1 + .17 * n3)[:, None]
        k = d > 22
        if k.any(): c, ha = champs(x[k], y[k]); ha = ha * liss(70, 90, d[k]); g = (K.bocage(z[k], d[k] + 8 * n2[k], u[k], o[k]) * liss(.40, .22, np.hypot(nx, ny)[k] / nz[k]))[:, None]; c = c * (1 + .10 * n3[k] + .12 * n2[k])[:, None]; c = c * (1 - ha[:, None]) + v3(74, 104, 48) * ha[:, None]; C[k] = C[k] * (1 - g) + c * g
        k = d > 12
        if k.any(): c, g = foin(x[k], y[k], n2[k]); C[k] = C[k] * (1 - g) + c * (1 + .12 * n3[k])[:, None] * g
        p = (1 - fo) * liss(4, 8, e); w = bruit(x, y, 2.3, 24, 2); C = C * (1 - .20 * liss(.04, .20, w) * p + .10 * liss(-.06, -.22, w) * p)[:, None]   # des touffes plus sombres, d'autres plus claires
        q = liss(.94, .84, nz) * p * liss(120, 60, d); h_ = np.mod(z / 1.3 + n2 * .9 + n1 * .8, 1); C = C * (1 - (.20 * liss(.30, .06, h_) - .10 * liss(.45, .75, h_)) * q)[:, None]   # sur une pente raide, les sentes des troupeaux : de petites marches qui suivent la colline
        b = SOUS * (1 + .5 * n2 + .25 * n3)[:, None]; g = (liss(-.05, .16, bruit(x, y, 4.5, 28, 3)) * .85)[:, None]; b = b * (1 - g) + FEUILLES_ * (1 + .45 * n3)[:, None] * g; C = C * (1 - fo[:, None]) + b * fo[:, None]; vert = 1 - .45 * fo
        k = np.flatnonzero(eau < 2.2)   # le ruisseau : ses galets, son eau claire au bord, sombre au milieu, des reflets dans le sens du courant
        if len(k):
            a = eau[k] + .5 * n2[k]; g = liss(1.0, .2, a)[:, None]; C[k] = C[k] * (1 - g) + v3(172, 160, 136) * (1 + .5 * n3[k] + .2 * liss(.05, .2, bruit(x[k], y[k], .35, 62, 2)))[:, None] * g; g = liss(.10, -.10, eau[k] + .10 * n3[k])[:, None]; t = liss(-.05, -1.0, eau[k])[:, None]; c = v3(136, 160, 140) * (1 - t) + v3(70, 118, 128) * t; r = liss(.10, .24, bruit(x[k] * 3.1, y[k] * .55, 1., 61, 3))[:, None]; c = c * (1 - .55 * r) + v3(196, 220, 222) * .55 * r; C[k] = C[k] * (1 - g) + c * g; vert[k] *= 1 - np.maximum(liss(.9, .3, a), g[:, 0])
        k = np.flatnonzero((f < 1.2) & (dur > -.1))   # un chemin de terre : ses deux ornières, l'herbe au milieu
        if len(k):
            a = f[k] + n2[k] * .7; g = (liss(.28, -.28, a) * liss(-.05, .05, dur[k]))[:, None]; h_ = (liss(.66, .98, -f[k] + .25 * n3[k]) * .70)[:, None]; c = v3(192, 166, 128) * (1 + .20 * n3[k] + .12 * n2[k] - .10 * np.exp(-((f[k] + .42) / .22) ** 2))[:, None]; c = c * (1 - h_) + v3(132, 160, 70) * (1 + .3 * n3[k])[:, None] * h_; C[k] = C[k] * (1 - g) + c * g; vert[k] *= 1 - g[:, 0]
        # le bas-côté : la pouzzolane, rouge sombre, contre le goudron ; de la mousse ; puis l'herbe
        m = (1 - liss(2.22, 2.72, e + n2 * 1.3))[:, None] * (np.where(f < .1, .35, 1.) * (1 - .80 * K.barriere(u, o) * (d < 6)))[:, None]; t = SCORIE * (1 + .34 * n3 + .2 * n2)[:, None]; mo = .22 + .78 * liss(-.24, .04, bruit(x, y, 2.6, 31, 2))[:, None]; t = t * (1 - mo) + MOUSSE * (1 + .3 * n3)[:, None] * mo; C = C * (1 - m) + t * m; vert = vert * (1 - .7 * m[:, 0])
        # la route : un goudron clair et chaud, les traces des roues
        a, large = axe if axe is not None else (np.maximum(e, 0), np.full(len(x), DEMI_)); c = GOUDRON * (1 + .12 * bruit(x, y, 9, 41, 3) + .08 * n2 + .05 * n3)[:, None]; roue = lambda v: np.exp(-((a - v) / .34) ** 2) * .055; usure = np.where(large > 2.5, roue(.72) + roue(2.05), roue(.98)); c = c * (1 + usure)[:, None]; g = liss(DEMI_ + flou, DEMI_ - flou, e)[:, None]; C = C * (1 - g) + c * g; vert = vert * (1 - g[:, 0]); return C, vert, e

    def neige(s, x, y, d, u, o, ch, axe, flou, e):
        """sous la neige -> la couleur au soleil ; la part de route. Les prés blancs, l'herbe sèche qui perce, les feuilles mortes des sous-bois ; la route dégagée, un bourrelet de chaque côté, un peu de neige fondue au milieu"""
        dur, f, eau = ch; n1, n2, n3 = bruit(x, y, 34, 21), bruit(x, y, 7, 22, 3), bruit(x, y, 1.6, 23, 2); fo = S.sous_bois(x, y, d, u, o, n2); nz = normale(x, y, 2.)[2]
        C = v3(238, 242, 250) * (1 + .045 * n1 + .065 * n2 + .045 * n3)[:, None]; perce = (liss(.20, .40, n3 + .55 * bruit(x, y, .62, 91, 2)) * np.clip(.12 + .40 * liss(.93, .80, nz) + .30 * liss(4.4, 2.6, e), 0, .55) * liss(140, 60, d))[:, None]; C = C * (1 - perce) + v3(174, 165, 138) * (1 + .5 * n3)[:, None] * perce
        g = (fo * np.clip(.42 + 1.6 * bruit(x, y, 3.1, 92, 3) + .5 * n3, 0, .85))[:, None]; C = C * (1 - g) + v3(140, 112, 90) * (1 + .6 * n3)[:, None] * g   # sous les arbres, la neige est mince
        k = np.flatnonzero(eau < 1.6)   # le ruisseau reste noir, ses bords blancs
        if len(k): g = liss(.05, -.25, eau[k] + .16 * n3[k])[:, None]; r = liss(.12, .26, bruit(x[k] * 3.1, y[k] * .55, 1., 61, 3))[:, None]; C[k] = C[k] * (1 - g) + (v3(66, 96, 112) * (1 - .5 * r) + v3(190, 212, 224) * .5 * r) * g
        k = np.flatnonzero((f < .8) & (dur > -.1))   # un chemin de terre : deux traces tassées
        if len(k): g = np.exp(-((f[k] + .42 + .2 * n3[k]) / .20) ** 2)[:, None] * .75; C[k] = C[k] * (1 - g) + v3(196, 184, 172) * (1 + .4 * n3[k])[:, None] * g
        C = C * (1 + .045 * np.exp(-((e - 2.62 - .3 * n2) / .30) ** 2) - .13 * np.exp(-((e - 2.20 - .1 * n3) / .12) ** 2))[:, None]   # le bourrelet du chasse-neige
        a, large = axe if axe is not None else (np.maximum(e, 0), np.full(len(x), DEMI_)); a = np.where(a > 8, large + dur, a); c = GOUDRON * .80 * (1 + .12 * bruit(x, y, 9, 41, 3) + .08 * n2 + .06 * n3)[:, None] * v3(.96, .98, 1.04); fondu = np.maximum(liss(large - .52, large - .02, a + .55 * n2 + .55 * n3), .62 * np.exp(-((a + .25 * n3) / .24) ** 2) * liss(.03, .10, n2 + .5 * n3 + .3 * bruit(x, y, .7, 93, 2)) * (large < 2.5))[:, None]; c = c * (1 - fondu) + v3(226, 231, 240) * (1 + .3 * n3)[:, None] * fondu
        g = liss(DEMI_ + flou, DEMI_ - flou, e)[:, None]; return C * (1 - g) + c * g, g[:, 0] * (1 - .7 * fondu[:, 0])

    def lumiere(s, x, y, voile, n=None):
        """la part de soleil : la pente, puis les ombres (voile de 0 à 1)"""
        nx, ny, nz = normale(x, y) if n is None else n; k = (nx * J.SOLEIL[0] + ny * J.SOLEIL[1] + nz * J.SOLEIL[2]) / J.SOLEIL[2]; return liss(-.10, .85, k) * voile, .86 + .15 * np.clip(k, 0, 1.8) + .07 * np.clip(1 - k, 0, 1)

    def couleur(s, x, y, voile, d=None, u=None, o=None, ch=None, axe=None, plat=None, flou=.06):
        """-> la couleur, soleil et ombre compris ; la part d'herbe ; l'écart au goudron. plat : où le sol est à plat (la route), éclairé comme elle"""
        if d is None: d, u, o = J.place(x, y)
        C, vert, e = s.teinte(x, y, d, u, o, ch, axe, flou); l, g = s.lumiere(x, y, voile)
        if plat is not None: l, g = np.where(plat, voile, l), np.where(plat, 1., g)
        l = l[:, None]; r = liss(DEMI_ + .10, DEMI_ - .04, e)[:, None]; return C * g[:, None] * (l * CHAUD + (1 - l) * (O_ + (O_ROUTE - O_) * r)), vert, e

    def toutes(s, x, y, voile, bas, d, u, o, ch, axe, plat, flou):
        """-> treize nombres par point : la fin d'après-midi (la même que couleur) ; la couleur seule et sa part de soleil ; le couchant ; la neige. bas : la part de soleil qui passe au couchant"""
        C, vert, e = s.teinte(x, y, d, u, o, ch, axe, flou); n = normale(x, y); r = liss(DEMI_ + .10, DEMI_ - .04, e)[:, None]
        def lum(v): l, g = s.lumiere(x, y, v, n); return (q[:, None] for q in ((l, g) if plat is None else (np.where(plat, v, l), np.where(plat, 1., g))))
        teint = lambda l, r, S_, SR, O, OR: l * (S_ + (SR - S_) * r) + (1 - l) * (O + (OR - O) * r); l, g = lum(voile); N_, q = s.neige(x, y, d, u, o, ch, axe, flou, e)
        with J.couchant(): p, h = lum(bas)
        return np.c_[C * g * teint(l, r, CHAUD, CHAUD, O_, O_ROUTE), C * g, l * 255, C * h * teint(p, r, SOIR_S, SOIR_RS, SOIR_O, SOIR_RO), N_ * (.93 + .075 * np.clip(g, .8, 1.15)) * teint(l, q[:, None], NEIGE_S, NEIGE_S, NEIGE_O, NEIGE_RO)]
DEMI_ = J.DEMI


# ---- les couches : ce qui est peint une fois pour tout le tour
def _plaques():
    """les trois carrefours de goudron, vus d'en haut : l'intervalle du tour où la route déroulée s'arrête, le centre, les deux axes, la taille en points"""
    L = {}
    for nom, a, b, r, u in (("ouest", 224, 245, "VO", 214), ("est", 1984, 2005, "VE", 2016), ("col", 1127, 1149, "R", 1120)):
        e = J.TA[u]; f = np.array([-e[1], e[0]]); R = J.RUBANS[r]; w = np.arange(a, b + 1.); v = np.arange(0, DEBUT + .6, .5); Q = np.concatenate([J.pos(w, np.full(len(w), c * 8.7)) for c in (1, -1)] + [R.pos(v, np.full(len(v), c * 8.7)) for c in (1, -1)]); q = np.c_[Q @ e, Q @ f]; m0, m1 = q.min(0) - .5, q.max(0) + .5; L[nom] = dict(a=float(a), b=float(b), ruban=r, e=e, f=f, m=m0, w=int(np.ceil((m1[0] - m0[0]) / RO)), h=int(np.ceil((m1[1] - m0[1]) / RO)))
    return L
DEBUT = 12.   # une route qui part d'un carrefour a sa propre bande à partir de là
PLAQUES = _plaques()
def dans_plaque(p, x, y): q = PLAQUES[p]; return (np.asarray(x) * q["e"][0] + np.asarray(y) * q["e"][1] - q["m"][0]) / RO, (np.asarray(x) * q["f"][0] + np.asarray(y) * q["f"][1] - q["m"][1]) / RO
def forme(nom): return (LARGEUR, int(N / RU)) if nom == "tour" else (LARGEUR, int(LONGS[nom] / RU)) if nom in LONGS else (PLAQUES[nom]["h"], PLAQUES[nom]["w"]) if nom in PLAQUES else (PAYS[2], T)
COUCHES = ["tour", *LONGS, *PLAQUES, "pays"]


TABLIER = (J.PONT_[0] - 3.1, J.PONT_[1] + 3.1, 3.3)   # le dessus du pont : du mètre…, au mètre…, sa demi-largeur
def tablier(u, o): return (u > TABLIER[0]) & (u < TABLIER[1]) & (np.abs(o) < TABLIER[2])
def porter(x, y, z):
    """où tombe l'ombre d'un point : sur le sol, ou sur le pont"""
    s = J.SOLEIL / J.SOLEIL[2]; X, Y = x, y
    if J.SOLEIL is J.SOIR:   # un soleil bas : on suit le rayon pas à pas, jusqu'au sol
        c = s / np.hypot(*s[:2]); D, d0, h0, fini = np.full(len(x), 9e3), np.zeros(len(x)), z - J.sol(x, y), np.zeros(len(x), bool)
        for d in (0., 1, 2.5, 4.5, 7, 10, 14, 19, 25, 32, 40, 50, 62, 76, 92, 110, 135, 165, 200): h = z - c[2] * d - J.sol(x - c[0] * d, y - c[1] * d); k = ~fini & (h <= 0); D[k] = (d0 + (d - d0) * h0 / np.maximum(h0 - h, 1e-6))[k]; fini |= k; d0, h0 = np.where(fini, d0, d), np.where(fini, h0, h)
        X, Y, t = x - c[0] * D, y - c[1] * D, c[2] * D
    else:
        for _ in range(4): g = J.sol(X, Y); t = np.clip(z - g, 0, 60); X, Y = x - s[0] * t, y - s[1] * t
    c = J.pos(J.PONT_[2]); k = np.flatnonzero(np.hypot(X - c[0], Y - c[1]) < 45); h_ = np.full(len(k), float(J.alt(J.PONT_[2])))
    for _ in range(2): e = z[k] - h_; p, q = x[k] - s[0] * e, y[k] - s[1] * e; _, u, o = J.place(p, q); h_ = J.alt(u) + .02
    m = tablier(u, o) & (z[k] > h_ - .03); X[k[m]], Y[k[m]], t[k[m]] = p[m], q[m], np.maximum(e[m], 0); return X, Y, t
def dentelle(m, px, py):
    """les ronds d'un feuillage deviennent une dentelle : ceux qui se touchent se fondent, les seuls s'effacent, le bord est irrégulier. px, py : la taille d'un point, en mètres"""
    j, i = np.mgrid[0:m.shape[0], 0:m.shape[1]]; n = bruit(i * px, j * py, .46, 71, 2); v = cv2.GaussianBlur(m, (0, 0), .19 / px, sigmaY=.19 / py) / 255.; return (255 * np.clip((v - .43 - .55 * n) / .30 + .5, 0, 1)).astype("u1")
def ombres(blobs, bati):
    """les cartes des ombres (0 : plein soleil, 255 : à l'ombre) de toutes les couches. blobs : (x, y, z, rayon) des bouquets de feuilles ; bati : des triangles (n, 3, 3), la force de leur ombre, et s'ils sont sous la route (l'arche du pont)"""
    from col_vert import Alea, nom_de
    long_ = 2.1 if J.SOLEIL is J.SOIR else 1.30; M = {n: np.zeros(forme(n), "u1") for n in COUCHES}; x, y, z, r = blobs; X, Y, t = porter(x, y, z); ang = np.degrees(np.arctan2(J.SOLEIL[1], J.SOLEIL[0]))
    def ronds(M_, A, B, ra, rb, w):
        for a, b, p, q, v in zip(*(np.asarray(k).astype(int).tolist() for k in (A * 16, B * 16, ra * 16, rb * 16)), np.broadcast_to(w, len(A)).tolist()): cv2.ellipse(M_, (a, b), (p, q), v, 0, 360, 255, -1, cv2.LINE_AA, 4)
    A, B = (X - PAYS[0]) / PAS, (Y - PAYS[1]) / PAS; k = (A > -8) & (A < T + 8) & (B > -8) & (B < PAYS[2] + 8); ronds(M["pays"], A[k], B[k], np.maximum(.5, r[k] / PAS * long_), np.maximum(.5, r[k] / PAS * .92), ang)
    noms = nom_de(x, y) + np.round((z + 100) * 20).astype(np.uint64); garde = Alea(noms, 60).random() < .80
    def petits(nom, u, o, ra_u, ra_o, cap, k):   # sur la route : des petits ronds de feuilles, pas une tache
        k = np.flatnonzero(k & garde)
        for j in range(8): h = [Alea(noms[k], 50 + j + 100 * q).random() for q in range(3)]; q, e = r[k] * np.sqrt(h[0]), h[1] * 6.283; c, s = np.cos(e) * long_, np.sin(e); w = np.radians(cap[k]) * 0; uu, oo = u[k] + q * c, o[k] + q * s; rr = np.maximum(.09, r[k] * (.08 + .13 * h[2])); ronds(M[nom], uu / ra_u, oo / ra_o + (LARGEUR / 2 if ra_u != ra_o else 0), rr / ra_u * (long_ + .05), rr / ra_o, ang - cap[k])
    d, u, o = J.place(X, Y); cap = np.degrees(np.arctan2(*J.TA[np.clip(u, 0, N - 1).astype(int)].T[::-1])); pres = np.abs(o) < 10.5; petits("tour", u, o, RU, RO, cap, pres); petits("tour", np.where(u < N / 2, u + N, u - N), o, RU, RO, cap, pres & ((u < 6) | (u > N - 6)))
    for nom, L in LONGS.items(): R = J.RUBANS[nom]; k = np.flatnonzero(np.hypot(X - R.P[:L, 0].mean(), Y - R.P[:L, 1].mean()) < L); d_, u_, o_ = (np.full(len(X), 99.) for _ in range(3)); d_[k], u_[k], o_[k] = R.place(X[k], Y[k]); petits(nom, u_, o_, RU, RO, np.degrees(np.arctan2(*R.TA[np.clip(u_, 0, R.N - 1).astype(int)].T[::-1])), (d_ < 10.5) & (u_ < L + 2))
    for nom, q in PLAQUES.items(): A, B = dans_plaque(nom, X, Y); petits(nom, A * RO, B * RO, RO, RO, np.full(len(X), np.degrees(np.arctan2(q["e"][1], q["e"][0]))), (A > -12) & (B > -12) & (A < q["w"] + 12) & (B < q["h"] + 12))
    for nom in M:
        if nom != "pays": M[nom] = dentelle(M[nom], RO if nom in PLAQUES else RU, RO)
    pont = np.s_[int(LARGEUR / 2 - TABLIER[2] / RO):int(LARGEUR / 2 + TABLIER[2] / RO) + 1, int(TABLIER[0] / RU):int(TABLIER[1] / RU) + 1]
    for F, force, sous in bati:
        dessus = M["tour"][pont].copy(); ton = int(255 * force); F = np.asarray(F); w = np.cross(F[:, 1] - F[:, 0], F[:, 2] - F[:, 0]) @ J.SOLEIL; F = F[np.abs(w) > 2e-4]; X, Y, t = porter(*F.reshape(-1, 3).T)
        def poser(M_, A, B, k): Q = np.round(np.stack([A, B], -1).reshape(-1, 3, 2)[k] * 16).astype(np.int32); [cv2.fillConvexPoly(M_, q, ton, cv2.LINE_AA, 4) for q in Q]
        A, B = (X - PAYS[0]) / PAS, (Y - PAYS[1]) / PAS; poser(M["pays"], A, B, ((A > 0) & (A < T) & (B > 0) & (B < PAYS[2])).reshape(-1, 3).all(1)); d, u, o = (v.reshape(-1, 3) for v in J.place(X, Y)); poser(M["tour"], u / RU, o / RO + LARGEUR / 2, (d.min(1) < 10) & (np.ptp(u, axis=1) < 60))
        for nom, q in PLAQUES.items(): A, B = dans_plaque(nom, X, Y); poser(M[nom], A, B, ((A > -20) & (A < q["w"] + 20) & (B > -20) & (B < q["h"] + 20)).reshape(-1, 3).all(1))
        for nom in ("EN", "ES"): R = J.RUBANS[nom]; d, u, o = (v.reshape(-1, 3) for v in R.place(X, Y)); poser(M[nom], u / RU, o / RO + LARGEUR / 2, (d.min(1) < 10) & (np.ptp(u, axis=1) < 30))
        if sous: M["tour"][pont] = dessus   # ce qui est sous la route ne lui fait pas d'ombre
    return {n: cv2.GaussianBlur(m, (0, 0), .7 if n == "pays" else .62) for n, m in M.items()}


def voiler(x, y, C, d):
    """sous les grands bois, l'ombre des arbres trop loin pour être portés un par un"""
    v = S.voile(C, x, y, J.sol(x, y), (6, 12, 20)); dessus = liss(1.5, 5, S.lire_canopee(C, x, y) - J.sol(x, y)); v = v * (1 - .35 * dessus); return np.where(d < 70, 1 - (1 - v) * liss(8, 45, d) * .8, v)
def _peindre(sol, C, M, MS, nom, j0, j1, i0, i1):
    """un bout d'une couche, à toutes les heures"""
    j, i = np.mgrid[j0:j1, i0:i1] + .5; j, i = j.ravel(), i.ravel(); m, ms = (1 - q[nom][j0:j1, i0:i1].ravel() / 255. for q in (M, MS)); axe = None; flou = .06
    if nom == "pays": x, y = PAYS[0] + i * PAS, PAYS[1] + j * PAS; d, u, o = J.place(x, y); ch = J.champs_(x, y); plat, flou = None, .24
    elif nom in PLAQUES: q = PLAQUES[nom]; a, b = q["m"][0] + i * RO, q["m"][1] + j * RO; x, y = a * q["e"][0] + b * q["f"][0], a * q["e"][1] + b * q["f"][1]; d, u, o = J.place(x, y); ch = J.champs_(x, y); plat = ch[0] < .5; axe = np.full(len(x), 9.), np.full(len(x), 2.1)
    else:
        v, w = i * RU, (j - LARGEUR / 2) * RO; R = J if nom == "tour" else J.RUBANS[nom]; x, y = R.pos(v, w).T; d, u, o = (np.abs(w), v, w) if nom == "tour" else J.place(x, y); ch = J.champs_(x, y); large = J.demi(v) if nom == "tour" else np.full(len(x), R.demi)
        if nom == "tour" or R.sorte in ("grande", "route"):   # loin d'un carrefour, le bord du goudron est connu au millimètre
            libre = np.all([(v < q["a"]) | (v > q["b"]) for q in PLAQUES.values()], 0) if nom == "tour" else v > DEBUT; ch = np.stack([np.where(libre, np.abs(w) - large, ch[0]), np.where(libre, np.minimum(ch[1], np.abs(w) - large), ch[1]), ch[2]]); axe = np.abs(w), large
        if nom == "tour": ch = np.where(tablier(v, w), np.array([-1., -1., 60.])[:, None], ch)   # sur le pont, le goudron va d'un parapet à l'autre
        plat = ch[0] < .5
        if nom == "tour": plat |= np.any([(w * c > 0) & ((O := J.mur(v, c))[1] > 0) & (np.abs(w) < O[0] + .1) for c in (1, -1)], 0)
    v = m * voiler(x, y, C, d)
    with J.couchant(): b = ms * voiler(x, y, C, d)
    return np.clip(np.round(sol.toutes(x, y, v, b, d, u, o, ch, axe, plat, flou)), 0, 255).astype("u1").reshape(j1 - j0, i1 - i0, 13)
def peindre(sol, C, M, MS):
    """toutes les couches, en couleur ; M, MS : leurs ombres, l'après-midi et au couchant"""
    T_ = []
    for n in COUCHES: h, w = forme(n); T_ += [(n, 0, h, a, min(a + 512, w)) for a in range(0, w, 512)] if n != "pays" else [(n, a, min(a + 48, h), 0, w) for a in range(0, h, 48)]
    J.champs_(np.zeros(1), np.zeros(1)); J.sol(np.zeros(1), np.zeros(1)); I = {n: np.zeros((*forme(n), 13), "u1") for n in COUCHES}
    with ThreadPoolExecutor(6) as E:
        for (n, a, b, c, e), r in zip(T_, E.map(lambda t: _peindre(sol, C, M, MS, *t), T_)): I[n][a:b, c:e] = r
    return I


class Fond:
    """toutes les couches peintes, et leurs ombres (MS : au couchant)"""
    def __init__(s, I, M, MS): s.I, s.J, s.S = I, M, MS
    @property
    def M(s): return s.S if J.SOLEIL is J.SOIR else s.J
    def ombre(s, x, y, d, u, o):
        """l'ombre peinte à cet endroit (0 : soleil)"""
        r = np.zeros(len(x)); A, B = (x - PAYS[0]) / PAS, (y - PAYS[1]) / PAS; k = (A > 0) & (A < T) & (B > 0) & (B < PAYS[2]); r[k] = s.M["pays"][B[k].astype(int), A[k].astype(int)] / 255.; k = np.abs(o) < 8; r[k] = s.M["tour"][(o[k] / RO + LARGEUR / 2).astype(int), np.minimum((u[k] / RU).astype(int), int(N / RU) - 1)] / 255.; return r


# ---- l'image d'un morceau
class Image:
    """où tombe chaque chose dans l'image d'un morceau, et cette image"""
    def __init__(s, u0, u1):
        s.a, s.b, m = float(u0 - 40), float(u1 + AVANT), (u0 + u1) / 2; ici = lambda u: float(J.deplier(u, m))
        for q in PLAQUES.values():   # un bout de bande ne commence ni ne finit au milieu d'un carrefour
            a, b = ici(q["a"]), ici(q["a"]) + q["b"] - q["a"]; s.a = b if a - 3 < s.a < b else s.a; s.b = a if a < s.b < b + 3 else s.b
        s.plaques = {n: (ici(q["a"]), ici(q["a"]) + q["b"] - q["a"]) for n, q in PLAQUES.items() if s.a - 1 < ici(q["a"]) < s.b}; s.rubans = {n: L for n, L in LONGS.items() if s.a + 4 < ici(J.RUBANS[n].u) < s.b - 12}
        rang, col, s.bouts = 0, 0, []   # les bandes, rangées bout à bout : (quoi, de tel mètre, à tel mètre, rang, première colonne)
        for nom, a, b in [("tour", s.a, s.b)] + [(n, DEBUT if J.RUBANS[n].sorte in ("grande", "route") else 0., float(L)) for n, L in s.rubans.items()]:
            while a < b - .01:
                if T - col < 40: rang, col = rang + 1, 0
                l = min(b - a, np.floor((T - col - 8) * RU)); s.bouts.append((nom, a, a + l, rang, col)); col += int(l / RU) + 8; a += l
        s.y1 = (rang + 1) * LARGEUR; s.y2 = s.y1 + max([PLAQUES[n]["h"] for n in s.plaques], default=0); s.px = dict(zip(s.plaques, np.cumsum([0] + [PLAQUES[n]["w"] + 4 for n in s.plaques]).tolist())); s.haut = T - s.y2; yy = J.bout(u0, u1)[:, 1].mean(); s.r0 = int(np.clip(round((160 + (yy - 130) * .35 - PAYS[1]) / PAS - s.haut / 2), 0, PAYS[2] - s.haut))   # la partie du pays qui tient dans l'image, un peu plus haut ou plus bas selon l'endroit
        assert sum(PLAQUES[n]["w"] + 4 for n in s.plaques) <= T
    def bande(s, b, u, o): """la place, en points, du mètre u à l'écart o, dans ce bout de bande"""; _, a, _, rang, col = b; return col + 4 + (np.asarray(u, float) - a) / RU, rang * LARGEUR + LARGEUR / 2 + np.asarray(o) / RO
    def plaque(s, n, x, y): A, B = dans_plaque(n, x, y); return A + s.px[n], B + s.y1, (A > 1) & (B > 1) & (A < PLAQUES[n]["w"] - 1) & (B < PLAQUES[n]["h"] - 1)
    def pays(s, x, y): """-> la place dans le pays vu d'en haut (en points), et si l'on est dedans"""; A, B = (x - PAYS[0]) / PAS, (y - PAYS[1]) / PAS - s.r0; return A, B + s.y2, (A > 3) & (A < T - 3) & (B > 3) & (B < s.haut - 3)
    def composer(s, F, heure="jour"):
        k = TOUTES[heure]; I = np.zeros((T, T, k.stop - k.start), "u1")
        for nom, a, b, rang, col in s.bouts: Q = F.I[nom][..., k]; n = int((b - a) / RU); i = int(round(a / RU)) + np.arange(-4, n + 4); I[rang * LARGEUR:(rang + 1) * LARGEUR, col:col + n + 8] = Q[:, np.mod(i, Q.shape[1]) if nom == "tour" else np.clip(i, 0, Q.shape[1] - 1)]
        for n, x in s.px.items(): Q = F.I[n][..., k]; I[s.y1:s.y1 + Q.shape[0], x:x + Q.shape[1]] = Q
        I[s.y2:] = F.I["pays"][s.r0:s.r0 + s.haut][..., k]; return I


# ---- le pays au loin : 2048 points de 3 m, du bas du col jusqu'aux volcans
LOIN = (-1700., -3100., 3.)
def pays_loin(heure="jour"):
    """-> l'image (2048, 2048, 4) : la couleur, soleil et ombre compris ; la part de bois. La première ligne est au sud"""
    with ThreadPoolExecutor(6) as E: I = np.concatenate(list(E.map(lambda L: _rang_loin(L, heure), np.array_split(np.arange(T), 64))))
    return np.clip(np.round(I.reshape(T, T, 4)), 0, 255).astype("u1")
def _rang_loin(L, heure):
    soleil, ombre = dict(jour=(CHAUD, O_), soir=(SOIR_S, SOIR_O), neige=(NEIGE_S, NEIGE_O))[heure]
    with J.couchant() if heure == "soir" else nullcontext():
        X, Y = np.meshgrid(LOIN[0] + (np.arange(T) + .5) * LOIN[2], LOIN[1] + (L + .5) * LOIN[2]); x, y = X.ravel(), Y.ravel(); z = J.sol(x, y); b = J.boise(x, y, z); e = 14.; gx, gy = (J.sol(x + e, y) - J.sol(x - e, y)) / (2 * e), (J.sol(x, y + e) - J.sol(x, y - e)) / (2 * e); p = np.hypot(gx, gy)
        n1, n2, n3 = bruit(x, y, 210, 51, 3), bruit(x, y, 46, 52, 3), bruit(x, y, 9, 53, 2); c, ha = champs(x, y); pre = HERBE + (HERBE2 - HERBE) * np.clip(.5 + n1 * 1.4 + n2, 0, 1)[:, None]; q = (liss(.26, .12, p) * liss(-.16, .02, n1 + .4 * n2 + .1))[:, None]; pre = pre * (1 - q) + c * q; ha = ha * q[:, 0] * liss(-.18, -.02, bruit(x, y, 60, 56, 2))
        d = np.hypot(x - J.DOME[0], y - J.DOME[1]); haut = liss(1000, 700, d)[:, None]; pre = pre * (1 - haut) + (v3(158, 186, 76) + (v3(224, 206, 112) - v3(158, 186, 76)) * np.clip(.42 + 1.9 * n2 + 1.2 * n1, 0, 1)[:, None]) * haut   # l'herbe du sommet : dorée
        t = np.clip(.5 + 1.5 * n1 + .9 * n2, 0, 1)[:, None]; bo = v3(60, 98, 50) * (1 - t) + v3(112, 146, 58) * t; so = liss(.02, .16, bruit(x, y, 130, 57, 3))[:, None]; bo = bo * (1 - .55 * so) + v3(44, 84, 60) * .55 * so; b = np.maximum(b, ha * .9)[:, None]
        if heure == "neige": pre = v3(238, 243, 251) * (1 + .10 * n1 + .05 * n2)[:, None]; pre = pre * (1 - .30 * q) + c.mean(1, keepdims=True) * v3(1.20, 1.22, 1.26) * .30 * q; bo = v3(150, 164, 182) * (1 - t) + v3(196, 206, 220) * t; bo = bo * (1 - .55 * so) + v3(96, 122, 138) * .55 * so   # les prés blancs ; les bois givrés, les épicéas plus sombres
        C = (pre * (1 + .10 * n3)[:, None]) * (1 - b) + bo * b
        k = (-gx * J.SOLEIL[0] - gy * J.SOLEIL[1] + J.SOLEIL[2]) / np.sqrt(1 + gx * gx + gy * gy) / J.SOLEIL[2]; l = liss(.05, .95, k); s = J.SOLEIL / np.hypot(*J.SOLEIL[:2]); om = np.zeros(len(x))   # la pente, puis l'ombre portée des volcans
        for q_ in (40, 90, 170, 300, 480, 720, *((1000, 1400, 1900) if heure == "soir" else ())): om = np.maximum(om, liss(-4, 14, J.sol(x + s[0] * q_, y + s[1] * q_) - (z + s[2] * q_)))
        nua = liss(.05, .17, bruit(x + 900, y, 900, 58, 3)); nua = nua * liss(900, 1700, d); l = (l * (1 - om) * (1 - .66 * np.maximum(nua, J.nuage(x, y))))[:, None]; C = C * (.90 + .16 * np.clip(k, 0, 1.7))[:, None] * (l * soleil + (1 - l) * ombre)   # l'ombre des nuages passe sur le pays
        r = 30.; cr = z - (J.sol(x + r, y) + J.sol(x - r, y) + J.sol(x, y + r) + J.sol(x, y - r)) / 4; C = C * (1 + .16 * liss(1., 7., cr) * l[:, 0] - .24 * liss(-1., -7., cr))[:, None]; return np.c_[C, b * (110 if heure == "neige" else 255)]   # les crêtes prennent le soleil, les plis restent dans l'ombre
def pays_garde(heure="jour"):
    """le pays au loin, gardé tant que ses couleurs et le relief ne changent pas"""
    t = J._textes(pays_loin, _rang_loin, champs, J.boise, J.parcelles, J.nuage, J.hauteur_calculee, J.dome, J.cones, J.plateau, J.bruit); return J.garder("pays-loin" + dict(jour="", soir="-soir", neige="-neige")[heure], lambda: dict(i=pays_loin(heure)), "relief.py", "trace.py", *t, repr([v.tolist() for v in (HERBE, HERBE2, O_, CHAUD, J.SOLEIL, *dict(jour=(), soir=(J.SOIR, SOIR_S, SOIR_O), neige=(NEIGE_S, NEIGE_O))[heure])]), repr((J.PUYS, J.DOME, J.NUAGES, LOIN)))["i"]
