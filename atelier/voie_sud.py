"""De 4 km à Saint-Yorre : la place des lieux (voie_lieux.py les bâtit), ce qu'ils prennent au sol, ce qui y est planté à dessein, et les couleurs du sol. Changer une ligne ici ressème et repeint les quatre derniers morceaux, jamais les trois premiers."""
import numpy as np
import voie_trace
from relief import lisse
from voie_trace import polygone

ECORCE_CLAIRE = [(134, 128, 108), (172, 164, 140), (204, 196, 172)]
ARBRE_DECK, CUBES = (5789., -4.15), [(5779.4, -4.55), (5783.2, -4.55), (5794.6, -4.55), (5798.2, -4.55)]   # le belvédère : l'arbre qui passe au travers, les bancs de bois
ARBRE_PLACE, KIOSQUE = (2088.6, 4647.4), (2091., 5131.); TERRASSE, TABLE_PLACE = (2098., 4640.4), (2092.8, 4651.2, 14.)   # la placette : son grand tilleul, sa terrasse ronde de bois, sa table (et de combien elle est tournée)
BANCS = [(4490, -3.7), (7030, 3.6), (7135, 3.7), (7216, 3.7), (7302, 3.7)]   # avant la passerelle ; puis ceux du parc
# le petit mobilier (voie_ouvrages.meubles) : (quoi, au mètre, à droite de l'axe, tourné de combien) ; jamais seul au milieu de rien : à côté d'un banc, là où l'on s'arrête (Kiki, 24/12 : « une table, une poubelle, un banc »)
MEUBLES = [("ronde", 4487.6, -3.8, 0), ("table", 6655, 5.6, 12), ("ronde", 6651.6, 4.9, 0), ("verte", 6806, 3.7, 0), ("table", 6988, 6.4, -8), ("table", 6995, 7.2, 20), ("verte", 6991.5, 4.4, 0), ("ronde", 7027.6, 3.7, 0), ("verte", 7138, 3.8, 0), ("borne feu", 6948, 4.1, 0), ("ronde", 7299.6, 3.8, 0), ("bornes", 6796, 0, 0), ("bornes", 6424.5, 0, 0)]
ALLEE = [(7076 + 9. * i, c * 4.7, 1. + .06 * ((i * 7) % 5 - 2) / 2) for i in range(34) for c in (-1, 1)] + [(7080.5 + 18. * i, c * 4.7, .58) for i in range(17) for c in (-1, 1)]   # l'allée : (au mètre, à droite de l'axe, sa taille) ; des grands tous les neuf mètres, un jeune entre deux, un trou sur deux
PLATANE = (4443, 6.6, 1.15)   # le gros platane tacheté, au bord du chemin
LIERRES = [(4549, 6.6, "chene1", 1.3), (5411, 5.7, "chene2", 1.15), (6296, -7., "chene1", 1.4), (6298, 7., "chene2", 1.45), (6428, 6.4, "chene2", 1.2)]   # les gros troncs habillés de lierre


def taille(k, graine):
    """un platane taillé en tête de chat : un tronc court, cinq moignons noueux qui s'écartent ; les jeunes feuilles partent de leurs bouts -> [(points, rayons)], [(bout, largeur du bouquet)]"""
    h = np.random.default_rng(700 + graine); H = 2.9 * k; g = .26 * k ** .8; p = h.uniform(-.12, .12, 2); axe = lambda t: np.array([p[0] * t, H * t, p[1] * t]); F = [([axe(t) for t in (-.05, .05, .14, .5, .9, 1.05)], g * np.array([1.7, 1.35, 1.12, .95, 1.02, 1.12]))]; B = []; f = h.uniform(0, 6.28)
    for i in range(5):
        v = f + (i + h.uniform(-.2, .2)) * 2 * np.pi / 5; d = np.array([np.cos(v), 0, np.sin(v)]); l = h.uniform(.95, 1.3) * k; a = axe(.96); up = np.array([0, 1., 0]); P = [a, a + d * .5 * l + up * .34 * k, a + d * 1.1 * l + up * 1.0 * k, a + d * 1.25 * l + up * 1.4 * k]; F.append((P, g * np.array([.66, .5, .4, .56]))); B.append((P[-1] + up * .35 * k, 2.5 * k * h.uniform(.9, 1.12)))
    B.append((axe(1) + [0, 1.75 * k, 0], 2.7 * k)); return F, B


def carre(R, u, d, a, b):
    """un rectangle au bord du chemin : a mètres le long, b en travers, de part et d'autre de (u, d)"""
    i = int(round(u)); w = R.axe[min(i + 2, R.n - 1)] - R.axe[max(i - 2, 0)]; w = w / np.hypot(*w); n = np.array([-w[1], w[0]]); c = R.axe[min(i, R.n - 1)] + n * d; return np.array([c + w * x + n * y for x, y in ((-a, -b), (a, -b), (a, b), (-a, b))])


def boite(x, z, l, p, angle):
    a = np.radians(angle); w = np.array([np.cos(a), np.sin(a)]); n = np.array([-w[1], w[0]]); return np.array([(x, z) + w * i * l / 2 + n * j * p / 2 for i, j in ((-1, -1), (1, -1), (1, 1), (-1, 1))])


def terrains(R):
    """-> les clôtures (rien ne pousse sur leur trait), et ce qui est plein"""
    A = voie_trace.RUS[1][0]; q = voie_trace.RUS[0][0]; l = R.rail.P[:, :2]; n = voie_trace.droite(l); I = np.flatnonzero((l[:, 1] > 4540) & (l[:, 1] < 5010))[::12]; voies = [np.array([l[a] - n[a] * 2.5, l[b] - n[b] * 2.5, l[b] + n[b] * 2.5, l[a] + n[a] * 2.5]) for a, b in zip(I, I[1:])]
    murs = [np.array([(2112.5, z), (2131.9, z), (2131.9, z + 1.2), (2112.5, z + 1.2)]) for z in (4652.7, 4663.5)]
    clos = [np.array([(2074, 4669), (2098, 4666), (2112.4, 4664.6), (2112.4, 4672), (2110, 4700), (2106, 4732), (2074, 4730), (2068, 4700)], float)]
    return clos, [carre(R, q, 0, 9., 2.5), *(carre(R, u, .1, 2.4, 2.95) for u in range(5770, 5820, 4)), *(carre(R, u, -4., 2.4, 1.75) for u in range(5777, 5802, 4)), carre(R, A, -8.9, 6.2, .8), carre(R, A, -6.6, 2.7, 2.4), *voies, *murs, boite(2174, 4913, 15.5, 12.5, 92), boite(2173, 4888, 14, 11.5, 86), boite(1893, 5619, 15.5, 12, 87), boite(*KIOSQUE, 6.6, 6.6, 0), boite(*KIOSQUE, 6.6, 6.6, 45), boite(2018, 4896, 120, 48, 62),
        *(carre(R, u, 15.5, 6.2, .35) for u in np.arange(7102, 7400, 12.)), *fin_du_parc(R), *(carre(R, u, d, .5 * k, .5 * k) for u, d, k in ALLEE), *(carre(R, u, d, .95, .4) for u, d in BANCS), *(carre(R, u, d, 1.2, 1.1) if q == "table" else carre(R, u, d, .45, .45) for q, u, d, _ in MEUBLES if d), carre(R, PLATANE[0], PLATANE[1], .9, .9), voie_trace.PLACETTE, *trottoirs(R)]


MURET_VERT, GRAND_MUR, MAISON_BLANCHE, MAISON_CREME, DISQUE = (7296, -13.4), 2.35, (7352, -25.5), (7434, -26.), (7431, 9.4)   # la fin (vidéo, 28 min 40) : le muret et sa grille verte à gauche, d'où il part ; la hauteur des grands murs ; les deux maisons ; le disque vert : (au mètre, à droite de l'axe)
def fin_du_parc(R):
    """ce qui est bâti autour du portail : rien n'y pousse"""
    P = voie_trace.PORTAIL; u, d = MURET_VERT; return [carre(R, P, 0, .5, 15.7), *(carre(R, q, d, 6.2, .3) for q in np.arange(u + 6, P, 12.)), carre(R, u, d - 11, .3, 11), carre(R, *MAISON_BLANCHE, 6.6, 5.4), carre(R, *MAISON_CREME, 7.8, 6.2), carre(R, P + 23, -13.4, 23, .3), carre(R, P + 27, 15.4, 27, .3), carre(R, *DISQUE, 1.6, 1.6), carre(R, P + 14, -6.7, 14, 6.5)]


def trottoirs(R):
    """les trottoirs de l'avenue : sous le pont, puis le long de la côte"""
    P = R.branches["route"].P[:, :2]; n = voie_trace.droite(P); i = lambda x: int(np.abs(P[:, 0] - x).argmin()); L = []
    for a, b, d0, d1 in [(x, x + 12, *q) for x in np.arange(2148, 2296, 12) for q in ((-5.3, -3.), (3., 5.1))] + [(2099, 2131, 3., 4.95), (2130, 2149, -6.4, -3.)]: L.append(np.array([P[i(a)] + n[i(a)] * d0, P[i(b)] + n[i(b)] * d0, P[i(b)] + n[i(b)] * d1, P[i(a)] + n[i(a)] * d1]))
    return L


def forces(R, k):
    """les arbres que les règles de place refuseraient : ceux du belvédère et de la placette -> [(x, z, lequel, sa taille)]"""
    L = [(k_, *R.axe[int(u)] + voie_trace.droite(R.axe[int(u) - 2:int(u) + 3])[2] * d, e, t) for k_, u, d, e, t in ((4, *ARBRE_DECK, "frene", 1.12),)] + [(5, *ARBRE_PLACE, "tilleul", 1.3)]; return [q[1:] for q in L if q[0] == k]


def plantations(R, k):
    """ce qui est planté à dessein : (x, z, haut, espèce)"""
    h = np.random.default_rng(1560 + k); L = []; P = R.branches["route"].P[:, :2]; n = voie_trace.droite(P); i = lambda x: int(np.abs(P[:, 0] - x).argmin()); lieu = lambda u, d: R.axe[int(u)] + voie_trace.droite(R.axe[int(u) - 2:int(u) + 3])[2] * d
    if k == 5:
        for x in np.arange(2075, 2112, .62): L.append((*(P[i(x)] + n[i(x)] * 7.), h.uniform(1.45, 1.6), ("houx", "buisson", "houx")[int(x / 2) % 3]))   # la haie taillée, derrière le grillage
        Q = voie_trace.PLACETTE[[1, 0, 6, 5]]; d = np.r_[0, np.cumsum(np.hypot(*np.diff(Q, axis=0).T))]; c = Q.mean(0)
        for t in np.arange(0, d[-1], .75): p = np.array([np.interp(t, d, Q[:, j]) for j in (0, 1)]); w = (p - voie_trace.PLACETTE.mean(0)); L.append((*(p + w / np.hypot(*w) * 1.9), h.uniform(.75, 1.05), ("buisson", "aubepine", "ronce", "buisson")[int(t * 1.4) % 4]))   # la haie basse, derrière les rondins
    if k == 5:   # le jardin des deux maisons : une haie basse le long du pré, ouverte devant les portes
        for u in np.arange(6603, 6676, .8):
            if not (6626 < u < 6631 or 6649 < u < 6654): L.append((*lieu(u, -24.5), h.uniform(.95, 1.1), ("buisson", "houx")[int(u / 5) % 2]))
    if k == 6:
        for u, d, g in ((6826, -7.5, 1.5), (6838, -10, 1.8), (6853, -7.2, 1.4), (6868, -12, 1.9), (6884, -7.6, 1.5), (6900, -11.5, 1.7), (6917, -7.4, 1.4), (6934, -10, 1.8), (6844, 8, 1.5), (6872, 9.5, 1.7), (6905, 8., 1.4)):   # les boules de buis, sur la pelouse
            for j in range(4): a = j * 1.57 + u; L.append((*(lieu(u, d) + .42 * np.array([np.cos(a), np.sin(a)])), .95 * g * h.uniform(.94, 1.05), "houx"))
        for u, d, a, b in ((6861, -9.5, 3.4, 1.7), (6893, -15, 3., 1.8), (6926, -14, 3.2, 1.8)):   # les massifs de fleurs
            for _ in range(46): r, t = np.sqrt(h.random()), h.uniform(0, 6.283); L.append((*(lieu(u, d) + [a * r * np.cos(t), b * r * np.sin(t)]), h.uniform(.4, .62), ("paquerette", "bouton", "paquerette", "ombelle")[int(h.integers(4))]))
        for t in np.linspace(0, 6.283, 40, endpoint=False):   # autour du kiosque
            if np.cos(t - np.arctan2(-.64, -.77)) < .86: L.append((KIOSQUE[0] + 5. * np.cos(t), KIOSQUE[1] + 5. * np.sin(t), h.uniform(.45, .62), ("bouton", "paquerette")[int(h.integers(2))]))
        P = voie_trace.PORTAIL; u, d = MURET_VERT
        for q in np.arange(u + 2, P - 1, .8): L.append((*lieu(q, d - 1.3), h.uniform(1.75, 1.95), ("houx", "buisson")[int(q / 7) % 2]))   # la haie derrière le muret et sa grille verte
        for q in np.arange(P + 2, P + 56, .8): L.append((*lieu(min(q, R.n - 3), 14.) , h.uniform(1.6, 1.85), ("buisson", "houx", "buisson")[int(q / 5) % 3]))   # à droite de l'esplanade, une haie jusqu'à la rue
        for q in np.arange(P + 4, P + 24, 1.): L.append((*lieu(q, -12.4), h.uniform(.5, .75), ("paquerette", "bouton", "ombelle")[int(h.integers(3))]))   # des fleurs au pied du mur
    return L


def goudron(x, z, droite_):
    """la demi-largeur du goudron de l'avenue ; sous le pont, d'un mur à l'autre, mais seulement là où un trottoir le cache"""
    return 3.02 + 2.03 * np.where(droite_, lisse(2110.5, 2112, x) * lisse(2130.3, 2129.7, x), lisse(2113.8, 2114.4, x) * lisse(2134, 2132.5, x)) * lisse(4640, 4642, z) * lisse(4676, 4674, z)


def peindre(s, R, x, z, u, dist, v, w, f, sol, raide, n1, n2, poser):
    """les couleurs du sol, passé 4 km ; s : le fond ; u : le mètre du chemin, v : son côté"""
    F = w.shape; d = dist * v; route = np.minimum(*(R.branches[n].place(x, z)[0].reshape(F) for n in ("route", "rue du bout"))); gauche = v < 0
    poser((134, 134, 134), sol * lisse(6936, 6944, u) * lisse(9, 7, dist)); poser((150, 137, 122), lisse(.2, -.2, polygone(voie_trace.PLACETTE, x, z).reshape(F))); poser((139, 136, 129), lisse(.2, -.2, polygone(voie_trace.PARVIS, x, z).reshape(F))); X_ = np.asarray(x, float).reshape(F); Z_ = np.asarray(z, float).reshape(F); droite_ = R.branches["route"].place(x, z)[3].reshape(F) > 0
    large = goudron(X_, Z_, droite_); poser((101, 107, 116), lisse(.12, -.12, route - large))   # le goudron ; sous le pont, d'un mur à l'autre, mais seulement là où un trottoir le cache ; ailleurs, sa limite floue (un point peint fait 56 cm) est sous le caniveau (voie_lieux.py)
    bande = lambda a, b, l=14: lisse(a, a + l, u) * lisse(b, b - l, u); hors = lisse(.15, .8, f)
    poser((128, 107, 88), bande(5046, 5205) * gauche * lisse(.1, .3, raide) * hors * (.55 + .25 * np.clip(n1, -1, 1)))   # les feuilles mortes sur la pente
    poser((139, 125, 104), np.maximum(bande(5195, 5350), bande(5530, 5740)) * gauche * lisse(.1, .3, raide) * hors * (.5 + .2 * np.clip(n1, -1, 1)))   # l'herbe sèche
    poser((158, 126, 92), lisse(6404, 6410, u) * lisse(6590, 6480, u) * gauche * lisse(.3, .7, raide) * hors * (.82 + .16 * np.clip(n1 + .5 * n2, -1, 1)))   # le talus ocre
    poser((140, 127, 104), bande(6572, 6622) * gauche * lisse(3, 6, dist) * lisse(46, 34, dist) * (.7 + .2 * np.clip(n1, -1, 1)))   # la friche
    poser((112, 134, 100), bande(6800, 7090, 20) * lisse(60, 46, dist) * hors * .8)   # les pelouses du parc
    k, i = (a.reshape(F) for a in R.branches["parc"].place(x, z)[:2]); poser((104, 124, 88), lisse(2.3, 1.9, k) * lisse(24, 60, i) * lisse(6, 14, dist) * .6)   # l'allée du kiosque, vue de loin, est plus fine qu'un point : plus sourde, elle ne fait pas de tirets clairs
    rail = R.rail.place(x, z)[0].reshape(F); poser((124, 114, 108), lisse(3.4, 2.6, rail) * lisse(4500, 4540, z.reshape(F)) * lisse(5040, 5010, z.reshape(F)) * hors)
