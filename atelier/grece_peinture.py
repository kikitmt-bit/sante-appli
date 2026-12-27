"""Les couleurs du sol de l'île : terre sèche et herbe dorée, buissons gris-vert, murets de pierre des vieilles terrasses, roche mouillée au bord de l'eau ; et la distance à la mer, pour l'eau claire et l'écume."""
import threading
import cv2, numpy as np
from scipy import ndimage
import grece_ciel, grece_nappe, grece_trace, relief
from grece_lumiere import hasard
from grece_nappe import QUAI, ROUTE, RUELLE, TERRE
from grece_trace import bruit, demi, paquets, polygone
from relief import lisse

V = lambda *c: np.array(c, float) / 255
VERS = np.array([-.848, .530])   # le soleil vu d'en haut (x, z), l'après-midi comme au couchant
SOL = V(182, 160, 122)   # la terre au bord des routes ; les coins des triangles ont cette couleur, l'image peinte dit le reste
ROULE = {QUAI: V(196, 184, 166), ROUTE: V(178, 172, 164), RUELLE: V(196, 191, 183), TERRE: V(203, 181, 143)}
HERBE, DORE, OCRE, BUISSON, POUSSIERE, MOUILLE, SEL, PIERRE, CIMENT, CHAUX = V(198, 172, 112), V(213, 187, 121), V(176, 142, 98), V(122, 124, 86), V(200, 182, 150), V(92, 78, 74), V(170, 148, 130), V(150, 134, 114), V(204, 197, 184), V(216, 208, 194)
SOLIDE = [(-300, -70), (-170, -40), (-60, -76), (120, -110), (330, -104), (520, -120), (640, -100), (700, 20), (560, 60), (300, 60), (110, 90), (0, 122), (-110, 150), (-200, 140), (-300, 60), (-316, -10)]   # le village : le sol y est clair, tassé, cimenté par endroits


def garrigue(R, x, z, f=None):
    """l'herbe dorée, de 0 (la terre nue) à 1 : réunie en plages, loin du goudron (règle de Kiki), presque rien dans les vignes et au village. Le même calcul sert à la couleur du sol, au dessin de la terre (grece_terre.py) et au semis des touffes :
    tout tombe au même endroit. f : la distance au bord de ce qui se roule"""
    from grece_bout import VIGNES
    x, z = np.asarray(x, float).ravel(), np.asarray(z, float).ravel(); f = paquets(R.roule, x, z) if f is None else f; n = .60 * bruit(x, z, 58, 61) + .62 * bruit(x, z, 21, 62) + .46 * bruit(x, z, 7.5, 63) + .24 * bruit(x, z, 3.2, 64)
    D, U, _, c = R.voie.place(x, z, 60.)[:4]; d = -D * c; vigne = sum(lisse(a - 2, a + 1, U) * lisse(b + 2, b - 1, U) * lisse(p - 1.5, p, d) * lisse(q + 2, q, d) for a, b, p, q in VIGNES)
    plus = .9 * lisse(.15, .95, .85 * bruit(x, z, 17, 67) + .50 * bruit(x, z, 6.5, 68)) * lisse(34, 18, f)   # près de la route, jamais quarante mètres de talus nu : de petites plages de plus
    return np.maximum(.12 + .88 * lisse(-.42, .74, n), plus) * lisse(.5, 2.9, f) * lisse(1.5, 5., R.eau(x, z)) * (1 - .8 * vigne) * (1 - .92 * lisse(26, -14, polygone(SOLIDE, x, z)))


def sans_herbe(x, z):
    """là où l'herbe dorée manque sur des dizaines de mètres (1), les fleurs prennent sa place"""
    return lisse(.15, -.55, .60 * bruit(x, z, 58, 61) + .62 * bruit(x, z, 21, 62))


def raideur(R, x, z, pas=1.):
    h = lambda a, b: R.hauteur(x + a, z + b); gx, gz = (h(pas, 0) - h(-pas, 0)) / (2 * pas), (h(0, pas) - h(0, -pas)) / (2 * pas); return gx, gz


VERROU = threading.Lock()
def talus(R, x, z):
    """de combien une pente doit être plus raide ici pour montrer sa roche : rien sur une vraie falaise (16 mètres de haut), beaucoup sur un petit talus ou tout au bord de la route ; la roche s'arrête d'un trait net, jamais en tache ni en filet"""
    x, z = np.asarray(x, float), np.asarray(z, float); base = lambda a, b: np.maximum(lisse(16, 9, ndimage.map_coordinates(R.deniveles, [(b - relief.GZ) / 4, (a - relief.GX) / 4], order=1, mode="nearest")), lisse(8.5, 5, R.roule(a, b)))
    with VERROU:
        if not hasattr(R, "deniveles"):
            pas = 4.; X, Z = np.meshgrid(relief.GX + np.arange(0, relief.GL + 1, pas), relief.GZ + np.arange(0, relief.GH + 1, pas)); H = np.maximum(R.hauteur(X.ravel(), Z.ravel()), 0).reshape(X.shape); rond = np.hypot(*np.mgrid[-3:4, -3:4]) <= 3.2
            R.deniveles = ndimage.gaussian_filter(ndimage.maximum_filter(H, footprint=rond) - ndimage.minimum_filter(H, footprint=rond), 1.)
        if not hasattr(R, "ilots"):   # du côté du port, une seule grande falaise rouge : les pans de moins de 1 500 m², perdus dans la pente dorée, y faisaient une tache ou un trait
            X, Z = np.meshgrid(np.arange(-620., -150), np.arange(-990., 300)); H = paquets(R.hauteur, X.ravel(), Z.ravel()).reshape(X.shape); r = np.hypot(*np.gradient(H)); m = (r - .9 * paquets(base, X.ravel(), Z.ravel()).reshape(X.shape) > .4) & (X + .35 * np.clip(Z, -400, 400) < -262) & (H > -.5)
            L, n = ndimage.label(m, np.ones((3, 3))); grand = np.r_[False, ndimage.sum(np.hypot(1, r), L, np.arange(1, n + 1)) > 1500][L]; R.ilots = ndimage.gaussian_filter((ndimage.binary_dilation(m & ~grand, iterations=4) & ~ndimage.binary_dilation(grand, iterations=2)).astype(float), 1.2)
    cap = lisse(10, 7, polygone(grece_trace.PLACES["cap"], x, z)) * lisse(7, 10, R.voie.place(x, z, 60.)[0])   # la chapelle du cap est bâtie sur la roche : sous le mur de sa terrasse, elle se montre
    return .9 * base(x, z) * (1 - cap) + 1.5 * ndimage.map_coordinates(R.ilots, [z + 990, x + 620], order=1, mode="constant")


def roche(R, x, z, raide, f):
    """où la pente montre sa roche : 0 la terre, 1 la roche ; f : la distance à ce qui se roule"""
    return lisse(.66, 1.08, raide - talus(R, x, z)) * lisse(.4, 1.6, f)


def port(x, z):
    """la falaise rouge : la côte du port, son cap compris. La limite avec la roche de la caldeira passe là où il n'y a pas de roche du tout : ailleurs, elle se voyait, en dents de scie"""
    return x + .35 * np.clip(z, -400, 80) < -262


def coupe(R, x, z, h):
    """à quelle hauteur de l'image de la falaise on est. Le port et la côte ouest ont leur pile rouge, la caldeira la sienne"""
    q = R.couche(x, z, h); C, P, k = grece_ciel.HAUT_C, grece_ciel.HAUT_P, grece_ciel.PART; return np.where(port(x, z), k + .004 + (1 - k - .008) * np.clip(q / P, 0, 1), (k - .004) * np.clip(q / C, 0, 1) + .001)


def sens(R, x, z):
    """le long de quoi lire l'image de la falaise pour qu'elle ne soit jamais étirée : 0, x + z ; 1, x - z ; entre les deux, là où la falaise regarde droit vers un axe, les deux se fondent (un choix net y laissait des carreaux d'une autre couleur)"""
    gx, gz = raideur(R, x, z, 4.); return lisse(-.5, .5, 2 * gx * gz / (gx * gx + gz * gz + 1e-6))


def terrasses(R, x, z, h, raide):
    """les murets des vieilles terrasses, qui suivent la pente -> la pierre, et la terre un peu plus claire à son pied, de 0 à 1"""
    q = h / 3.1 + .55 * bruit(x, z, 90, 65) + .12 * bruit(x, z, 21, 62); t = q - np.floor(q); zone = lisse(-.35, .35, bruit(x, z, 170, 66)) * lisse(.05, .10, raide) * lisse(.42, .28, raide) * lisse(20, 45, R.eau(x, z)) * (1 - lisse(26, -14, polygone(SOLIDE, x, z))); large = np.clip(1.5 * raide / 3.1, .02, .3); return lisse(large, large * .5, t) * zone * .85, lisse(.75, .98, t) * zone * .5


def entiers(M, f, pas):
    """d'un muret coupé par la route, il restait parfois deux ou trois mètres de l'autre côté : tout seuls au bord du goudron, ils faisaient une tache brune (27/12, mètre 3 735). Au-dessous de dix mètres, rien. M : la pierre de terrasses, sur toute l'image ; f : la distance à ce qui se roule -> 1 où le muret reste"""
    L, n = ndimage.label((M > .12) & (f > 0), np.ones((3, 3))); long = [np.hypot(*(c.stop - c.start for c in o)) * pas > 10 for o in ndimage.find_objects(L)]; return ndimage.binary_dilation(np.r_[False, long][L].astype(bool), iterations=2)


def couleurs(R, x, z, h, raide, falaise, bati=None, herbe=None, muret=1.):
    """la couleur de ce qui ne se roule pas, en chaque point ; falaise : son image ; bati(x, z) : la distance à la maison la plus proche ; herbe : garrigue(…) ; muret : entiers(…)"""
    n1, n2, n3, n4 = bruit(x, z, 58, 61), bruit(x, z, 21, 62), bruit(x, z, 7.5, 63), bruit(x, z, 3.2, 64); mer = R.eau(x, z); C = SOL + (HERBE - SOL) * lisse(-.9, .7, n1 + .5 * n2)[:, None]
    def poser(ton, k): C[:] = C + (np.asarray(ton) - C) * np.clip(k, 0, 1)[:, None]
    poser(OCRE, lisse(.5, 1.6, -n1 + .4 * n2) * .75); village = lisse(26, -14, polygone(SOLIDE, x, z)); axe = R.arbre.query(np.c_[x, z])[0]; poser(DORE, (garrigue(R, x, z) if herbe is None else herbe) * .9)
    pierre, clair = terrasses(R, x, z, h, raide); poser(PIERRE, pierre * muret); poser(C * 1.09, clair)
    poser(POUSSIERE, village * .55); poser(CIMENT, village * lisse(-.1, .7, n2 + .4 * n3) * .7); H, L = falaise.shape[:2]; j = np.clip((coupe(R, x, z, h) * H).astype(int), 0, H - 1); k = sens(R, x, z)[:, None]; r = (falaise[j, ((x + z) / 256 * L).astype(int) % L] * (1 - k) + falaise[j, ((x - z) / 256 * L).astype(int) % L] * k) / 255.; pres = lisse(70, 30, axe); raide = raide - talus(R, x, z); poser(r, lisse(.68 + .14 * pres, .98 + .18 * pres, raide)); poser(r * .4 + V(196, 172, 140) * .6, lisse(.46, .68, raide) * (1 - lisse(.68, .98, raide)) * (1 - .55 * pres))   # la roche, et ses éboulis ; près de la route, c'est la matière « roche » qui la peint, d'un trait net
    if bati is not None: d = bati(x, z); poser(CHAUX * (1 + .035 * n3 + .02 * n4)[:, None], (lisse(9., 2.2, d) * village + lisse(2.9, 1.1, d + .9 * n4) * (1 - village)) * .92)   # entre les maisons du village, tout est cimenté et passé à la chaux ; une maison des champs a seulement sa bordure
    poser(SEL, lisse(4.2, 1.6, h + .5 * n3) * lisse(-.2, .2, mer) * .7); poser(MOUILLE, lisse(1.15, .35, h + .25 * n3) * .9); return C


def buissonner(R, C, x0, z0, pas):
    """les coussins de thym et de genêt, au loin seulement (près de la route, ce sont de vraies plantes) : dessinés un par un sur l'image du sol, ronds, un côté au soleil, l'autre à l'ombre ; peints d'un grand coup de pinceau, ils faisaient des taches"""
    from grece_bout import VIGNES
    n, m = C.shape[:2]; t = 2.9 if pas < 1 else 9.; I, J = (q.ravel() for q in np.meshgrid(np.arange(int(np.floor(x0 / t)) - 2, int((x0 + m * pas) / t) + 3), np.arange(int(np.floor(z0 / t)) - 2, int((z0 + n * pas) / t) + 3))); g = lambda k: hasard(I, J, k); P = np.c_[I + .1 + .8 * g(1), J + .1 + .8 * g(2)] * t; x, z = P.T; axe = R.arbre.query(P)[0]; D, U, _, c = R.voie.place(x, z, 60.)[:4]; d = -D * c
    k = lisse(-.35, 1.15, .75 * bruit(x, z, 21, 62) + .65 * bruit(x, z, 7.5, 63)) * lisse(34, 62, axe) * (1 - .9 * lisse(26, -14, polygone(SOLIDE, x, z))); garde = (g(3) < .75 * k) & (paquets(R.roule, x, z) > 1.6) & (paquets(R.eau, x, z) > 5) & (np.hypot(*raideur(R, x, z, 2.)) < .62) & ~np.any([(U > a - 2) & (U < b + 2) & (d > p) & (d < q + 2) for a, b, p, q in VIGNES], axis=0); P = P[garde]; r = (.42 + .85 * g(4)[garde] ** 2) * (1 if pas < 1 else 2.2)
    for (x, z), r, v in zip(P, r, .86 + .3 * g(5)[garde]):
        e = 1.9 * r + pas; i0, j0 = max(0, int((z - e - z0) / pas)), max(0, int((x - e - x0) / pas)); i1, j1 = max(i0, min(n, int((z + e - z0) / pas) + 2)), max(j0, min(m, int((x + e - x0) / pas) + 2)); a, b = (x0 + (np.arange(j0, j1) + .5) * pas - x) / r, ((z0 + (np.arange(i0, i1) + .5) * pas - z) / r)[:, None]; w = .5 * pas / r; o = np.hypot(a + VERS[0] * .55, b + VERS[1] * .55); q = np.hypot(a, b) * (1 + .09 * np.sin(5 * np.arctan2(b, a) + 9 * v)); I = C[i0:i1, j0:j1]; I *= 1 - .26 * lisse(1.12 + w, .82 - w, o)[..., None]; k = lisse(1 + w, 1 - w, q)[..., None] * .85; I += (BUISSON * v * (1 + .24 * np.clip(a * VERS[0] + b * VERS[1], -1, 1))[..., None] - I) * k
    return C


def nuance(R, x, z, S):
    """ce qui change un peu le ton de ce qui se roule : l'usure au milieu, de larges nuances"""
    d, u = R.voie.place(x, z, 60.)[:2]; k = np.minimum(d / np.maximum(demi(u), 1), 1.2); g = 1 + .022 * bruit(x, z, 9, 71) + .018 * bruit(x, z, 2.6, 72) + .02 * bruit(x, z, 33, 73); g = g * (1 + .035 * lisse(.8, .2, np.abs(k - .45))) * (1 - .05 * lisse(.86, 1.02, k) * (S == ROUTE)); return g


def rive(R, pas=2.):
    """rive.webp : rouge, la distance à la mer (la racine de d / 64) ; vert, combien l'eau y est claire ; bleu, l'écume (jamais au quai)"""
    X, Z = np.meshgrid(relief.GX + (np.arange(int(relief.GL / pas)) + .5) * pas, relief.GZ + (np.arange(int(relief.GH / pas)) + .5) * pas); W = -R.eau(X, Z).reshape(X.shape); d = np.clip(W, 0, 64); x, z = X.ravel(), Z.ravel()
    quai = lisse(2, 9, polygone(grece_trace.PLACES["quai"], x, z)).reshape(X.shape); clair = np.where(Z < -250, 1., np.where(X < -200, .95, .55)) * lisse(-.9, .5, bruit(X, Z, 60, 81)) * .75 + .25; clair = ndimage.gaussian_filter(clair, 6); bord = lisse(64, 40, d)
    I = np.dstack([np.sqrt(d / 64), clair * bord, quai * bord]); I[[0, 1, -1, -2]] = I[:, [0, 1, -1, -2]] = (1, 0, 0); return I   # le tour de l'image : la pleine mer, elle continue au-delà
