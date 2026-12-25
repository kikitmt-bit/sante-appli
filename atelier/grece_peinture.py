"""Les couleurs du sol de l'île : terre sèche et herbe dorée, buissons gris-vert, murets de pierre des vieilles terrasses, roche mouillée au bord de l'eau ; et la distance à la mer, pour l'eau claire et l'écume."""
import threading
import cv2, numpy as np
from scipy import ndimage
import grece_ciel, grece_nappe, grece_trace, relief
from grece_nappe import QUAI, ROUTE, RUELLE, TERRE
from grece_trace import bruit, demi, paquets, polygone
from relief import lisse

V = lambda *c: np.array(c, float) / 255
SOL = V(182, 160, 122)   # la terre au bord des routes ; les coins des triangles ont cette couleur, l'image peinte dit le reste
ROULE = {QUAI: V(196, 184, 166), ROUTE: V(178, 172, 164), RUELLE: V(196, 191, 183), TERRE: V(203, 181, 143)}
HERBE, OCRE, BUISSON, POUSSIERE, MOUILLE, SEL, PIERRE, CIMENT, CHAUX = V(198, 172, 112), V(176, 142, 98), V(122, 124, 86), V(200, 182, 150), V(92, 78, 74), V(170, 148, 130), V(150, 134, 114), V(204, 197, 184), V(216, 208, 194)
SOLIDE = [(-300, -70), (-170, -40), (-60, -76), (120, -110), (330, -104), (520, -120), (640, -100), (700, 20), (560, 60), (300, 60), (110, 90), (0, 122), (-110, 150), (-200, 140), (-300, 60), (-316, -10)]   # le village : le sol y est clair, tassé, cimenté par endroits


def raideur(R, x, z, pas=1.):
    h = lambda a, b: R.hauteur(x + a, z + b); gx, gz = (h(pas, 0) - h(-pas, 0)) / (2 * pas), (h(0, pas) - h(0, -pas)) / (2 * pas); return gx, gz


VERROU = threading.Lock()
def talus(R, x, z):
    """de combien une pente doit être plus raide ici pour montrer sa roche : rien sur une vraie falaise (16 mètres de haut), beaucoup sur un petit talus ou tout au bord de la route ; la roche s'arrête d'un trait net, jamais en tache ni en filet"""
    with VERROU:
        if not hasattr(R, "deniveles"):
            pas = 4.; X, Z = np.meshgrid(relief.GX + np.arange(0, relief.GL + 1, pas), relief.GZ + np.arange(0, relief.GH + 1, pas)); H = np.maximum(R.hauteur(X.ravel(), Z.ravel()), 0).reshape(X.shape); rond = np.hypot(*np.mgrid[-3:4, -3:4]) <= 3.2
            R.deniveles = ndimage.gaussian_filter(ndimage.maximum_filter(H, footprint=rond) - ndimage.minimum_filter(H, footprint=rond), 1.)
    D = ndimage.map_coordinates(R.deniveles, [(np.asarray(z) - relief.GZ) / 4, (np.asarray(x) - relief.GX) / 4], order=1, mode="nearest"); return .9 * np.maximum(lisse(16, 9, D), lisse(8.5, 5, R.roule(x, z)))


def roche(R, x, z, raide, f):
    """où la pente montre sa roche : 0 la terre, 1 la roche ; f : la distance à ce qui se roule"""
    return lisse(.66, 1.08, raide - talus(R, x, z)) * lisse(.4, 1.6, f)


def coupe(R, x, z, h, vers=None):
    """où l'on est dans l'image de la falaise : (u, v). Le port et la côte ouest ont leur pile rouge, la caldeira la sienne. vers : la pente (gx, gz) ; u suit la falaise dans les deux sens, jamais une roche étirée"""
    long = x + z if vers is None else np.where(vers[0] * vers[1] > 0, x - z, x + z)
    port = x + .35 * np.clip(z, -400, 400) < -262; q = R.couche(x, z, h); C, P, k = grece_ciel.HAUT_C, grece_ciel.HAUT_P, grece_ciel.PART; return long / 256, np.where(port, k + .004 + (1 - k - .008) * np.clip(q / P, 0, 1), (k - .004) * np.clip(q / C, 0, 1) + .001)


def couleurs(R, x, z, h, raide, falaise, bati=None):
    """la couleur de ce qui ne se roule pas, en chaque point ; falaise : son image ; bati(x, z) : la distance à la maison la plus proche"""
    n1, n2, n3, n4 = bruit(x, z, 58, 61), bruit(x, z, 21, 62), bruit(x, z, 7.5, 63), bruit(x, z, 3.2, 64); mer = R.eau(x, z); C = SOL + (HERBE - SOL) * lisse(-.9, .7, n1 + .5 * n2)[:, None]
    def poser(ton, k): C[:] = C + (np.asarray(ton) - C) * np.clip(k, 0, 1)[:, None]
    poser(OCRE, lisse(.5, 1.6, -n1 + .4 * n2) * .75); village = lisse(26, -14, polygone(SOLIDE, x, z)); poser(BUISSON, lisse(.62, 1.05, n2 * .7 + n3 * .75 + .25 * n4) * .62 * (1 - .75 * village))   # les coussins de thym et de genêt
    q = h / 3.1 + .55 * bruit(x, z, 90, 65) + .12 * n2; t = q - np.floor(q); zone = lisse(-.35, .35, bruit(x, z, 170, 66)) * lisse(.05, .10, raide) * lisse(.42, .28, raide) * lisse(20, 45, mer) * (1 - village); large = np.clip(1.5 * raide / 3.1, .02, .3); poser(PIERRE, lisse(large, large * .5, t) * zone * .85); poser(C * 1.09, lisse(.75, .98, t) * zone * .5)   # les murets des vieilles terrasses, qui suivent la pente
    poser(POUSSIERE, village * .55); poser(CIMENT, village * lisse(-.1, .7, n2 + .4 * n3) * .7); u, v = coupe(R, x, z, h, raideur(R, x, z, 3.)); H, L = falaise.shape[:2]; r = falaise[np.clip((v * H).astype(int), 0, H - 1), (u * L).astype(int) % L] / 255.; pres = lisse(70, 30, R.arbre.query(np.c_[x, z])[0]); raide = raide - talus(R, x, z); poser(r, lisse(.68 + .14 * pres, .98 + .18 * pres, raide)); poser(r * .4 + V(196, 172, 140) * .6, lisse(.46, .68, raide) * (1 - lisse(.68, .98, raide)) * (1 - .55 * pres))   # la roche, et ses éboulis ; près de la route, c'est la matière « roche » qui la peint, d'un trait net
    if bati is not None: poser(CHAUX * (1 + .035 * n3 + .02 * n4)[:, None], lisse(9., 2.2, bati(x, z)) * .92)   # entre les maisons : de petites cours, des marches, tout est cimenté et passé à la chaux
    poser(SEL, lisse(4.2, 1.6, h + .5 * n3) * lisse(-.2, .2, mer) * .7); poser(MOUILLE, lisse(1.15, .35, h + .25 * n3) * .9); return C


def nuance(R, x, z, S):
    """ce qui change un peu le ton de ce qui se roule : l'usure au milieu, de larges nuances"""
    d, u = R.voie.place(x, z, 60.)[:2]; k = np.minimum(d / np.maximum(demi(u), 1), 1.2); g = 1 + .022 * bruit(x, z, 9, 71) + .018 * bruit(x, z, 2.6, 72) + .02 * bruit(x, z, 33, 73); g = g * (1 + .035 * lisse(.8, .2, np.abs(k - .45))) * (1 - .05 * lisse(.86, 1.02, k) * (S == ROUTE)); return g


def rive(R, pas=2.):
    """rive.webp : rouge, la distance à la mer (la racine de d / 64) ; vert, combien l'eau y est claire ; bleu, l'écume (jamais au quai)"""
    X, Z = np.meshgrid(relief.GX + (np.arange(int(relief.GL / pas)) + .5) * pas, relief.GZ + (np.arange(int(relief.GH / pas)) + .5) * pas); W = -R.eau(X, Z).reshape(X.shape); d = np.clip(W, 0, 64); x, z = X.ravel(), Z.ravel()
    quai = lisse(2, 9, polygone(grece_trace.PLACES["quai"], x, z)).reshape(X.shape); clair = np.where(Z < -250, 1., np.where(X < -200, .95, .55)) * lisse(-.9, .5, bruit(X, Z, 60, 81)) * .75 + .25; clair = ndimage.gaussian_filter(clair, 6); bord = lisse(64, 40, d)
    I = np.dstack([np.sqrt(d / 64), clair * bord, quai * bord]); I[[0, 1, -1, -2]] = I[:, [0, 1, -1, -2]] = (1, 0, 0); return I   # le tour de l'image : la pleine mer, elle continue au-delà
