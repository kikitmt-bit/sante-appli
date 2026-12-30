"""Le parcours japonais, les moments forts : la petite gare et sa voie, les deux tunnels, la cabane du pêcheur, le pont rouge, l'épicerie, l'abri de bus, la rampe aux lanternes, l'auberge, le ponton ; et ce qui fait vivre le reste : rochers, barques, clôtures, potagers.
Les outils viennent de japon_bati.py ; chaque ouvrage est rendu par ajouter(L) : (nom, Bati, portée, u0, u1)."""
import numpy as np
import japon_bati as B, japon_motifs as M, japon_pays as J
from japon_bati import ARDOISE, BRUN, LAQUE, ROUILLE, VERMILLON, VERT, Bati, au_bord, teinte, v3
from japon_pays import AR, CROIX, HV, L1, L2, LA, PN, PO, R, RA, SO, SV, TU, VBOUT, VCROIX, VI, VOIE, VOIE_T, VT, liss

CAP = lambda u: float(np.arctan2(*J.TA[int(u)][::-1]))
BOIS, BOIS_S, FER, BLANC, CREME, JAUNE = v3(.92, .78, .62), v3(.60, .48, .40), teinte(74, 82, 92), teinte(240, 238, 230), teinte(248, 238, 208), teinte(238, 190, 62)
def ici(b, u, o, dh=0., cap=0.): x, y = J.pos(float(u), float(o)); return b.rep(float(x), float(y), float(J.alt(u)) + dh, CAP(u) + cap)
def paroi(b, s, P0, P1, bande, t=(1, 1, 1), dedans=False):
    """un grand mur, du pied P0 au sommet P1 (n, 3) : le motif reprend par rangs entiers, aussi haut que soit le mur"""
    m = M.BANDES[bande][2]; P0, P1 = np.asarray(P0, float), np.asarray(P1, float); z0, z1 = P0[:, 2], P1[:, 2]; base = z0.min(); f = lambda z: P0 + (P1 - P0) * ((z - z0) / np.maximum(z1 - z0, 1e-6))[:, None]
    for k in range(int(np.ceil((z1.max() - base) / m - 1e-6))):
        a, c = np.clip(base + k * m, z0, z1), np.clip(base + (k + 1) * m, z0, z1)
        if (c - a).max() > .01: b.grille(np.stack([f(a), f(c)]), bande, s, np.stack([a, c]) - base - k * m, t, False, False, dedans=dedans)
def bruit1(*c): return np.sin(np.dot(c, (12.9898, 78.233, 37.719)[:len(c)])) * 43758.5453 % 1


# ---- les rochers
def rocher(b, x, y, z, r, graine, mousse=.5, t=None):
    """un gros caillou à facettes, de la mousse dessus"""
    g = np.random.default_rng(graine); k, n = 8, 5; a = np.linspace(0, 2 * np.pi, k + 1); e = np.linspace(-.35, 1.45, n); d = g.normal(1, .13, (n, k)); d = np.c_[d, d[:, :1]]; s = g.uniform(.75, 1.25, 3) * [1, 1, .72]; P = np.stack([np.cos(e)[:, None] * np.cos(a) * d * s[0], np.cos(e)[:, None] * np.sin(a) * d * s[1], np.sin(e)[:, None] * d * s[2]], 2) * r; P[-1] = P[-1].mean(0)
    b.rep(x, y, z, g.uniform(0, 6.28)); c = (t if t is not None else teinte(172, 168, 156)) * g.uniform(.88, 1.1); q = np.linspace(0, 1, n)[:, None, None]; C = c * (1 - q * mousse) + teinte(134, 162, 74) * q * mousse; b.grille(P, "beton", a * r, e * r % 1.5, np.broadcast_to(C, P.shape), False); b.rep()


def barque(b, x, y, z, cap, couleur, l=4.6):
    n = 11; t = np.linspace(-1, 1, n); w = .66 * (1 - np.abs(t) ** 2.4) + .05; haut = .46 + .20 * np.abs(t) ** 2.2; fond = .10 * np.abs(t) ** 3; b.rep(x, y, z, cap); a = t * l / 2
    P = np.stack([np.stack([a, w, haut], 1), np.stack([a, w * .86, haut * .45], 1), np.stack([a, w * .42, fond], 1), np.stack([a, -w * .42, fond], 1), np.stack([a, -w * .86, haut * .45], 1), np.stack([a, -w, haut], 1)]); b.grille(P, "bois", a, np.array([.02, .1, .2, .2, .1, .02]), np.stack([np.broadcast_to(c, (n, 3)) for c in (couleur, couleur, couleur * .8, couleur * .8, couleur, couleur)]), True, dedans=True)
    Q = P * [.97, .90, 1] + [0, 0, .035]; b.grille(Q, "bois", a, np.array([.02, .1, .2, .2, .1, .02]), BOIS * .86, True)
    for sg in (1, -1): b.tube(np.stack([a, sg * w, haut + .01], 1), .035, 5, "bois", BOIS_S)
    for q in (-1.2, 0., 1.15): u = .60 * (1 - abs(q / l * 2) ** 2.4); b.boite(q - .13, q + .13, -u, u, .30, .345, "bois", BOIS)
    b.tube([(-1.6, .1, .40), (1.4, .32, .50)], .024, 5, "bois", BOIS * 1.1); b.rep()


# ---- la gare du lac
def voie_ferree():
    """le ballast, les traverses, les rails : du départ au tunnel du train ; sur la route, un platelage"""
    b = Bati(); s = np.arange(20, VBOUT + 3, 4); q = VOIE[s]; n = np.stack([-VOIE_T[s][:, 1], VOIE_T[s][:, 0]], 1); d, _, o = J.place(*q.T); cote = lambda w, z: np.c_[q + n * w, np.full(len(s), HV + z)]; hors = np.abs(s - VCROIX) > 5
    for k0, k1 in ((0, np.flatnonzero(~hors)[0] + 1), (np.flatnonzero(~hors)[-1], len(s))): i = slice(k0, k1); b.grille(np.stack([cote(w, z)[i] for w, z in ((-1.9, -.5), (-1.45, -.16), (1.45, -.16), (1.9, -.5))]), "beton", s[i] * 1., np.array([0, .4, 1.0, 1.4]), teinte(168, 158, 146), True)
    for c in (-.55, .55): b.grille(np.stack([cote(c - .05, -.12), cote(c - .035, .03), cote(c + .035, .03), cote(c + .05, -.12)]), "blanc", s * 0, np.full(4, .5), np.array([.62, 1.05, 1.05, .62])[:, None, None] * teinte(150, 138, 130), True)
    for k in np.arange(20.5, VBOUT, .9):
        i = int(k); p = VOIE[i] + VOIE_T[i] * (k - i)
        if J.place(*p)[0][0] < 4.6: continue
        b.rep(*p, HV, float(np.arctan2(*VOIE_T[i][::-1]))); b.quad((-.12, -1.1, -.10), (.12, -1.1, -.10), (.12, 1.1, -.10), (-.12, 1.1, -.10), "bois", (0, .24), (0, .3), v3(.60, .50, .44), False)
    b.rep(); q = np.arange(VCROIX - 26., VCROIX + 26.1, .5); i = q.astype(int); P = VOIE[i] + VOIE_T[i] * (q - i)[:, None]; N_ = np.stack([-VOIE_T[i][:, 1], VOIE_T[i][:, 0]], 1); ok = np.abs(J.place(*P.T)[2]) < 4.3; P, N_, q = P[ok], N_[ok], q[ok]   # le platelage : trois rangs de dalles, d'un bord de la route à l'autre
    for w0, w1 in ((-1.42, -.63), (-.47, .47), (.63, 1.42)): c = lambda w, z: np.c_[P + N_ * w, np.full(len(q), HV + z)]; b.grille(np.stack([c(w0, -.06), c(w0, .03), c(w1, .03), c(w1, -.06)]), "beton", q, np.array([.02, .1, 1.0, 1.1]), np.where(np.mod(q, 2.) < .3, .62, .80)[None, :, None] * v3(1, 1, 1), False)
    b.rep(); return b

def gare():
    b = Bati(); u = np.arange(6., 87, 5.); z = lambda y: J.alt(u) * 0 + HV + y; o0, o1 = 11.7, 14.05   # le quai
    b.grille(np.stack([au_bord(u, o0, z(-.8)), au_bord(u, o0, z(.82)), au_bord(u, o1, z(.82)), au_bord(u, o1, z(-.8))]), "beton", u, np.array([0, 1.55, .4, 1.5]), v3(1.05, 1.03, .98), False); b.grille(np.stack([au_bord(u, o0, z(.825)), au_bord(u, o1 - .75, z(.83))]), "beton", u, np.array([.1, 1.4]), v3(1.16, 1.14, 1.06), False)
    b.grille(np.stack([au_bord(u, o1 - .75, z(.835)), au_bord(u, o1 - .42, z(.835))]), "blanc", u * 0, np.full(2, .5), JAUNE * .98, False); b.grille(np.stack([au_bord(u, o1 - .12, z(.835)), au_bord(u, o1, z(.835))]), "blanc", u * 0, np.full(2, .5), BLANC, False)
    for q, s in ((6., -1), (86., 1)): b.rep(*J.pos(q, (o0 + o1) / 2), HV, CAP(q)); w = (o1 - o0) / 2; b.tris([[(0, -w, .82), (s * 5, -w, -.2), (s * 5, w, -.2)], [(0, -w, .82), (s * 5, w, -.2), (0, w, .82)]], np.tile(M.uv("beton", [0, 4, 4], [.1, .1, 1.4]), (2, 1, 1)), v3(1.05, 1.03, .98)); b.tris([[(0, k * w, -.8), (s * 5, k * w, -.2), (0, k * w, .82)] for k in (1, -1)], np.tile(M.uv("beton", [0, 4, 0], [.1, .5, 1.5]), (2, 1, 1)), v3(.8, .8, .78))
    ici(b, 47, 12.75, HV + .82 - float(J.alt(47)))   # l'abri du quai : quatre paires de poteaux, un toit de tuiles
    for a in (-7.2, -2.4, 2.4, 7.2): b.tube([(a, .62, 0), (a, .62, 2.75)], .075, 8, "bois", BOIS_S); b.tube([(a, .62, 2.0), (a, -.55, 2.72)], .05, 6, "bois", BOIS_S)
    B.toit(b, 16.4, 1.9, 2.72, .62, .35, BRUN, False, 3, .1); ici(b, 47, 12.75, HV + .82 - float(J.alt(47)))
    for a in (-4.8, 0., 4.8): b.boite(a - .85, a + .85, .18, .56, .40, .46, "bois", BOIS); b.boite(a - .85, a + .85, .54, .60, .60, .95, "bois", BOIS); [b.boite(a + q - .04, a + q + .04, .22, .54, 0, .40, "blanc", FER) for q in (-.65, .65)]
    for q in (22., 74.):   # le panneau de la gare : blanc, une bande bleue, sans nom ; et la lampe du quai
        ici(b, q, 11.95, HV + .82 - float(J.alt(q))); [b.tube([(a, 0, 0), (a, 0, 1.95)], .035, 6, t=FER) for a in (-.75, .75)]; b.boite(-.85, .85, -.03, .03, 1.05, 1.85, "blanc", BLANC); b.boite(-.85, .85, -.036, .036, 1.18, 1.32, "blanc", teinte(66, 122, 176), "gd"); ici(b, q + 6, 11.95, HV + .82 - float(J.alt(q))); b.tube([(0, 0, 0), (0, 0, 3.4), (0, .25, 3.62), (0, .6, 3.62)], .04, 6, t=FER); b.tourne([(.02, 3.60), (.20, 3.46), (.20, 3.42), (0, 3.42)], 8, (0, .62), t=teinte(236, 226, 190))
    b.rep(); return b

def passage_a_niveau():
    """les poteaux rayés, la croix, les deux lampes ; les bras bougent, ils sont à part (japon_vie.js)"""
    b = Bati(); n = teinte(52, 54, 60)
    for u, o, c in ((CROIX - 9.5, 4.25, np.pi), (CROIX + 9.5, -4.25, 0.)):
        ici(b, u, o, float(J.bande(u, o)) - float(J.alt(u)), c); [b.tourne([(.075, z), (.075, z + .5)], 8, t=JAUNE if i % 2 else n, lisse=True) for i, z in enumerate(np.arange(-.3, 3.1, .5))]
        for w in (.62, -.62): d, e = np.array([np.cos(w), np.sin(w)]) * .62, np.array([-np.sin(w), np.cos(w)]) * .075; k = np.linspace(-1, 1, 7); [b.quad((.10, *(d * k[i] - e + [0, 2.85])), (.10, *(d * k[i + 1] - e + [0, 2.85])), (.10, *(d * k[i + 1] + e + [0, 2.85])), (.10, *(d * k[i] + e + [0, 2.85])), "blanc", t=JAUNE if i % 2 else n) for i in range(6)]
        b.boite(.06, .12, -.48, .48, 2.02, 2.14, "blanc", n)
        for s in (-.34, .34): b.tourne([(0, 1.9), (.15, 1.9), (.15, 2.26), (0, 2.26)], 10, (.10, s), t=n); b.boite(.2, .26, s - .09, s + .09, 1.99, 2.17, "blanc", teinte(222, 58, 44))
        b.boite(-.28, .06, -.16, .16, .55, 1.15, "blanc", teinte(214, 210, 196)); b.boite(-.30, .08, -.18, .18, -.3, .55, "bloc")
    b.rep(); q = np.linspace(.12, 2.72, 5); f = lambda u: au_bord(np.full(5, u), q, float(J.alt(u)) + .012); b.grille(np.stack([f(CROIX - 13.4), f(CROIX - 12.98)])[:, ::-1], "beton", q, np.array([.1, .5]), v3(1.22, 1.22, 1.24), False, False); return b   # et la ligne d'arrêt
def bras():
    """un bras de barrière, couché : 6,6 m, jaune et noir ; il tourne autour de (0, 0, 0)"""
    b = Bati(); n = teinte(52, 54, 60)
    for i in range(11): b.boite(-.035, .035, .1 + i * .6, .1 + (i + 1) * .6, -.045, .045, "blanc", JAUNE if i % 2 else n, "aeht" + ("g" if i == 10 else ""))
    b.boite(-.09, .09, -.55, .1, -.12, .12, "blanc", n); return b

def wagon():
    """l'autorail rouge et crème : 20 m, posé sur les rails, il avance vers +a"""
    b = Bati(); L, w = 9.9, 1.32; prof = [(w, .85), (w + .02, 1.2), (w, 3.02), (w - .10, 3.32), (w - .42, 3.56), (0, 3.66)]; vt = [0., .5, 2.9, 3.0, 3.1, 3.15]; a = np.array([-L, L])
    b.grille(np.stack([np.c_[-a, a * 0 + p, a * 0 + z] for p, z in prof]), "train", np.array([0., 20.]), np.array(vt), 1., True); b.grille(np.stack([np.c_[a, a * 0 - p, a * 0 + z] for p, z in prof]), "train", np.array([0., 20.]), np.array(vt), 1., True); rouge, gris, verre = teinte(204, 62, 44), teinte(110, 112, 116), teinte(74, 98, 118)
    for s in (1, -1):
        x = s * L; f = lambda y0, y1, z0, z1, t, d=0.: b.quad((x + s * d, -s * y0, z0), (x + s * d, -s * y1, z0), (x + s * d, -s * y1, z1), (x + s * d, -s * y0, z1), "blanc", t=t); f(w, -w, .85, 1.85, rouge); f(w, -w, 1.85, 3.02, CREME); b.tris([[(x, w * s, 3.02), (x, -w * s, 3.02), (x, (-w + .10) * s, 3.32)], [(x, w * s, 3.02), (x, (-w + .10) * s, 3.32), (x, (w - .10) * s, 3.32)], [(x, (w - .10) * s, 3.32), (x, (-w + .10) * s, 3.32), (x, (-w + .42) * s, 3.56)], [(x, (w - .10) * s, 3.32), (x, (-w + .42) * s, 3.56), (x, (w - .42) * s, 3.56)]], np.broadcast_to(M.uv("blanc", 0, .5), (4, 3, 2)), rouge); b.boite(*sorted((x, x + s * .10)), -1.2, 1.2, 1.80, 1.90, "blanc", BLANC)
        for y0, y1 in ((-1.18, -.46), (-.36, .36), (.46, 1.18)): b.quad((x + s * .03, -s * y1, 2.0), (x + s * .03, -s * y0, 2.0), (x + s * .03, -s * y0, 2.86), (x + s * .03, -s * y1, 2.86), "blanc", t=verre); b.quad((x + s * .035, -s * y1, 2.5), (x + s * .035, -s * y0, 2.62), (x + s * .035, -s * y0, 2.86), (x + s * .035, -s * y1, 2.86), "blanc", t=verre * 1.35)
        for y in (-.95, .95): b.boite(*sorted((x, x + s * .08)), y - .13, y + .13, 1.32, 1.56, "blanc", teinte(255, 246, 214) * 1.1)
        b.boite(*sorted((x, x + s * .35)), -.18, .18, .62, .86, "blanc", gris * .6); b.boite(*sorted((x, x + s * .12)), -1.0, 1.0, .35, .80, "blanc", gris * .7)
        for k in (6.6,): b.boite(s * k - 1.35, s * k + 1.35, -1.0, 1.0, .18, .80, "blanc", gris * .55); [b.boite(s * k + e - .38, s * k + e + .38, -.78, .78, .0, .78, "blanc", gris * .42) for e in (-.85, .85)]
    b.boite(-4.6, 4.6, -1.05, 1.05, .38, .86, "blanc", gris * .6); [b.boite(k - 1.3, k + 1.3, -.75, .75, 3.6, 3.84, "blanc", gris * 1.4) for k in (-5.2, 0., 5.2)]; b.boite(-L - .35, L + .35, -.5, .5, .7, .9, "blanc", gris * .5); return b


# ---- les tunnels
def _arche(n, w=4.2, z0=2.0, dz=3.3): t = np.linspace(0, np.pi, n); return np.r_[[(w, -.3)], np.c_[w * np.cos(t), z0 + dz * np.sin(t)], [(-w, -.3)]]
def lueur(u):
    """la lumière sous un tunnel, au mètre u : le jour qui entre par les bouches ; dans le grand, les lampes orange -> (n, 3)"""
    u = np.atleast_1d(np.asarray(u, float)); L = np.ones((len(u), 3)); k = (u > VT[0]) & (u < VT[1]); a, b = u - VT[0], VT[1] - u; j = np.exp(-a / 5.5) + np.exp(-b / 5.5); L[k] = (v3(.23, .25, .29) + v3(.76, .80, .86) * j[:, None])[k]
    k = (u > TU) & (u < SO); a, b = u - TU, SO - u; j = np.exp(-a / 7.) + np.exp(-b / 7.); p = np.exp(-((np.mod(a - 6, 11.) - 5.5) / 2.6) ** 2); L[k] = (v3(1.02, .64, .33) * (.56 + .34 * p)[:, None] + v3(.62, .72, .84) * j[:, None])[k]; return np.minimum(L, 1.05)

def grand_tunnel():
    """165 m de béton, une lampe orange tous les 11 m de chaque côté"""
    b = Bati(); u = np.unique(np.r_[np.arange(TU, SO, 2.75), SO]); A = _arche(11); t = lueur(u); b.propre = True
    f = np.linspace(0, 1, len(A)); lum = .80 + .30 * np.sin(np.pi * f); b.grille(np.stack([au_bord(u, a, J.alt(u) + z) for a, z in A]), "beton", u, np.r_[0, np.cumsum(np.hypot(*np.diff(A, axis=0).T))] % 1.6 * 0 + np.tile([.05, 1.5], 7)[:len(A)], t[None] * lum[:, None, None] * 1.25, True, dedans=True)
    for c in (1, -1):
        b.grille(np.stack([au_bord(u, c * 3.55, J.alt(u) - .05), au_bord(u, c * 3.55, J.alt(u) + .2), au_bord(u, c * 4.2, J.alt(u) + .2)]), "beton", u, np.array([0, .25, .9]), t * 1.15, False, dedans=c < 0)
        for q in np.arange(TU + 11.5, SO - 2, 11.): ici(b, q, c * 2.84, 4.18); b.boite(-.42, .42, *sorted((0, c * .16)), -.10, .10, "blanc", teinte(255, 236, 178) * 1.10); b.boite(-.5, .5, *sorted((c * .14, c * .24)), -.16, .16, "blanc", teinte(150, 96, 60))
        b.grille(np.stack([au_bord(u, c * 4.205, J.alt(u) + .95), au_bord(u, c * 4.205, J.alt(u) + 1.15)]), "blanc", u * 0, np.full(2, .5), t * v3(1.0, .96, .86), False, dedans=c < 0)   # un filet clair le long du mur
    A2 = A * [.993, 1] - [0, .02]   # les joints du béton, tous les 5,50 m
    for q in np.arange(TU + 6, SO - 3, 5.5): b.grille(np.stack([au_bord(np.full(len(A2), x), A2[:, 0], J.alt(x) + A2[:, 1]) for x in (q, q + .07)]), "blanc", A2[:, 0] * 0, np.full(2, .5), lueur(q)[0] * v3(.56, .50, .46), False)
    b.propre = False
    for q, s in ((TU, -1), (SO, 1)): bouche(b, q, s)
    b.rep(); return b

def bouche(b, u, s):
    """une tête de tunnel en pierre de taille : le mur, ses ailes en pente, l'anneau de l'arche, la corniche. s : +1, elle regarde vers l'avant de la route"""
    ici(b, u, 0, 0, 0 if s > 0 else np.pi); A = _arche(17); haut = lambda y: 7.5 - np.maximum(0, np.abs(y) - 5.4) * 1.0; T = v3(.98, .98, .93); Y, Z = A[1:-1].T; a = .15
    paroi(b, -Y + 20, np.c_[Y * 0 + a, -Y, Z], np.c_[Y * 0 + a, -Y, haut(Y)], "bloc", T)
    for k in (1, -1):
        y = np.linspace(4.2, 11.6, 13) * k; paroi(b, y + 20, np.c_[y * 0 + a, y, y * 0 - 1.4], np.c_[y * 0 + a, y, haut(y)], "bloc", T, k < 0)
    y = np.array([-11.7, -5.4, 5.4, 11.7]); z = haut(y); b.grille(np.stack([np.c_[y * 0 + e, y, z + h] for e, h in ((a - .5, .26), (a + .22, .26), (a + .22, -.02), (a, -.06))]), "bloc", y + 20, np.array([.4, .75, .4, .35]), T * 1.08, False)
    # l'anneau reste en dedans de la paroi du tunnel (8 cm) : au même endroit, les deux clignotaient
    R1, R0 = _arche(17, 4.78, 2.0, 3.88), _arche(17, 4.12, 2.0, 3.22); f = lambda Q, e: np.c_[Q[:, 0] * 0 + e, -Q[:, 0], Q[:, 1]]; l = np.r_[0, np.cumsum(np.hypot(*np.diff(R1, axis=0).T))]; b.grille(np.stack([f(R0, a - .5), f(R0, a + .16), f(R1, a + .16), f(R1, a)]), "bloc", l, np.array([.02, .36, .42, .76]), T * 1.10, False); b.boite(a, a + .30, -.36, .36, 5.2, 6.35, "beton", T * 1.12)

haut_ancien = lambda y: 6.75 - np.maximum(0, np.abs(y) - 5.1) * .82   # le dessus du mur, puis ses ailes qui descendent dans le talus
def ancienne_bouche(b, u, s):
    """la tête du vieux tunnel : un mur en pierres du pays, une arche en pierre taillée et sa clef, un couronnement, deux contreforts"""
    ici(b, u, 0, 0, 0 if s > 0 else np.pi); A = _arche(17, 4.2, 2.0, 3.3); T = v3(.94, .93, .88); Y, Z = A[1:-1].T; a = .15; haut = haut_ancien
    paroi(b, -Y + 20, np.c_[Y * 0 + a, -Y, Z], np.c_[Y * 0 + a, -Y, haut(Y)], "pierre", T)
    for k in (1, -1):
        y = np.linspace(4.2, 11.8, 13) * k; paroi(b, y + 20, np.c_[y * 0 + a, y, y * 0 - 3.2], np.c_[y * 0 + a, y, haut(y)], "pierre", T, k < 0)
        y0, y1 = sorted((k * 5.15, k * 6.05)); [b.boite(a - .2, a + .34 + .07 * (i % 2), y0 - .07 * (i % 2), y1 + .07 * (i % 2), q, q + .74, "beton", T * (.98 + .10 * (i % 2)), "gdah") for i, q in enumerate(np.arange(-1.6, haut(5.6) - .5, .74))]; b.boite(a - .25, a + .52, y0 - .12, y1 + .12, haut(5.6) + .02, haut(5.6) + .44, "beton", T * 1.14)   # des pierres d'angle, une longue, une courte
    y = np.array([-11.9, -5.1, 5.1, 11.9]); z = haut(y); b.grille(np.stack([np.c_[y * 0 + e, y, z + h] for e, h in ((a - .5, .30), (a + .24, .30), (a + .24, 0.), (a, -.05))]), "bloc", y + 20, np.array([.4, .75, .4, .35]), T * 1.08, False)
    R1, R0 = _arche(17, 4.86, 2.0, 3.97), A; f = lambda Q, e: np.c_[Q[:, 0] * 0 + e, -Q[:, 0], Q[:, 1]]; l = np.r_[0, np.cumsum(np.hypot(*np.diff(R1, axis=0).T))] * .8; b.grille(np.stack([f(R0, a - .5), f(R0, a + .14), f(R1, a + .14), f(R1, a)]), "bloc", l, np.array([.02, .36, .42, .76]), T * 1.10, False); b.boite(a, a + .26, -.34, .34, 5.33, 6.32, "bloc", T * 1.14)

def vieux_tunnel():
    """48 m taillés dans la roche : des parois brutes, un trou de lumière au bout"""
    b = Bati(); g = np.random.default_rng(4); A = _arche(13, 4.25, 2.0, 3.3); A = np.r_[A[:1], [(4.25, .95)], A[1:-1], [(-4.25, .95)], A[-1:]]; n, m = len(A), 45; u = np.linspace(VT[0], VT[1], m); fin = np.minimum(1, np.minimum(u - VT[0], VT[1] - u) / 1.6)   # aux deux bouts, la roche rejoint l'arche
    U = u + g.uniform(-.34, .34, (n, m)) * (fin > 0); Q = A - [0, 1.8]; Q /= np.linalg.norm(Q, axis=1, keepdims=True); l = np.r_[0, np.cumsum(np.hypot(*np.diff(A, axis=0).T))]; gros = J.bruit(U, np.broadcast_to(l[:, None], U.shape), 3.4, 81, 2); d = np.clip(.20 + .55 * gros + g.uniform(-.17, .17, (n, m)), 0, .62) * fin; d[[0, -1]] = d[[1, -2]] * .6 + .10 * fin; d += .12 * (1 - fin)
    B_ = A[:, None] - Q[:, None] * d[..., None]; V = np.stack([au_bord(U[i], B_[i, :, 0], J.alt(U[i]) + B_[i, :, 1]) for i in range(n)]); K = np.stack([V[:-1, :-1], V[:-1, 1:], V[1:, 1:], V[1:, :-1]], 2).reshape(-1, 4, 3); W = np.stack([U[:-1, :-1], U[:-1, 1:], U[1:, 1:], U[1:, :-1]], 2).reshape(-1, 4); biais = g.random(len(K)) < .5
    I = np.where(biais[:, None], [[0, 1, 2, 0, 2, 3]], [[0, 1, 3, 1, 2, 3]]).reshape(-1, 2, 3); r = np.arange(len(K))[:, None, None]; P, q = K[r, I].reshape(-1, 3, 3), W[r, I].reshape(-1, 3).mean(1); N_ = np.cross(P[:, 1] - P[:, 0], P[:, 2] - P[:, 0]); N_ /= np.linalg.norm(N_, axis=1, keepdims=True); c = P.mean(1); axe = np.c_[J.pos(q, q * 0), J.alt(q) + 1.8]; k = ((axe - c) * N_).sum(1) < 0; P[k] = P[k][:, ::-1]; N_[k] *= -1
    T_ = J.TA[np.clip(q, 0, J.N - 1).astype(int)]; f = (N_[:, :2] * T_).sum(1); e0, e1 = np.exp(-(q - VT[0]) / 6.5), np.exp(-(VT[1] - q) / 6.5); jour = e0 * (.42 + .95 * np.maximum(0, -f)) + e1 * (.42 + .95 * np.maximum(0, f)); h = c[:, 2] - J.alt(q)   # chaque facette prend le jour de la bouche qu'elle regarde
    C = (v3(.27, .28, .30) * (1 + .35 * np.maximum(0, -N_[:, 2]))[:, None] + v3(.88, .90, .90) * jour[:, None]) * v3(1.12, 1.02, .88) * (g.normal(1, .07, len(P)) * (.80 + .20 * J.liss(-.2, 1.6, h)))[:, None]
    qv, hv = q[:, None] + ((P[:, :, :2] - c[:, None, :2]) * T_[:, None]).sum(2), P[:, :, 2] - J.alt(q)[:, None] + 40 * (((c - axe)[:, 0] * -T_[:, 1] + (c - axe)[:, 1] * T_[:, 0]) > 0)[:, None]; mo = (J.liss(.02, .34, J.bruit(qv, hv, 2.6, 83, 2)) * J.liss(9, 2, np.minimum(qv - VT[0], VT[1] - qv)) * .48)[..., None]
    coin = lambda Z: np.stack([Z[:-1, :-1], Z[:-1, 1:], Z[1:, 1:], Z[1:, :-1]], 2).reshape(-1, 4)[r, I].reshape(-1, 3); num, tour = coin(np.arange(n * m).reshape(n, m)), coin(np.broadcast_to(l[:, None], (n, m))); num[k], tour[k] = num[k][:, ::-1], tour[k][:, ::-1]
    rond = np.stack([np.bincount(num.ravel(), np.repeat(C[:, j], 3), n * m) / np.maximum(np.bincount(num.ravel(), minlength=n * m), 1) for j in range(3)], 1); C = C[:, None] * .38 + rond[num] * .62   # la roche s'arrondit d'une facette à l'autre, et son grain ne s'étire plus sur la voûte (30/12 : de grands triangles bien nets)
    C = C * (1 - mo) + C * v3(.70, .82, .56) * mo   # la mousse s'étend en dégradé d'une facette à l'autre : par facettes entières, elle faisait de grands triangles verts (30/12)
    b.propre = True; b.tris(P, M.uv("beton", (P[:, :, :2] * T_[:, None]).sum(2), np.clip(tour - tour.min(1, keepdims=True) + .06, .06, 1.52)), np.clip(C * 1.22, 0, 1.25), None, False)
    for i in range(26): s = 1 if i % 2 else -1; q = VT[0] + 1.5 + 45 * (i + g.random()) / 26; rocher(b, *J.pos(q, s * g.uniform(3.72, 4.05)), float(J.alt(q)) - .12, g.uniform(.14, .34), i + 90, 0, lueur(q)[0] * v3(1.05, .98, .86) * .9)   # des pierres tombées au pied des parois
    b.propre = False
    for q, s in ((VT[0], -1), (VT[1], 1)): ancienne_bouche(b, q, s)
    for i in range(34): s = 1 if i % 2 else -1; q = (VT[1] + g.uniform(1, 9)) if i % 4 < 2 else (VT[0] - g.uniform(1, 9)); o = s * g.uniform(5.2, 9); x, y = J.pos(q, o); rocher(b, x, y, float(J.bande(q, o)) - .1, g.uniform(.25, .75), i + 50, .6)
    b.rep(); return b
def tunnel_train():
    b = Bati(); i = VBOUT; b.rep(*VOIE[i], HV, float(np.arctan2(*VOIE_T[i][::-1])) + np.pi); T = v3(.96, .96, .92); A = _arche(13, 2.2, 3.0, 1.9); Y, Z = A[1:-1].T; haut = lambda y: 7.2 - np.maximum(0, np.abs(y) - 3.2) * .9; paroi(b, -Y + 20, np.c_[Y * 0, -Y, Z], np.c_[Y * 0, -Y, haut(Y)], "bloc", T)
    for k in (1, -1): y = np.linspace(2.2, 9., 11) * k; paroi(b, y + 20, np.c_[y * 0, y, y * 0 - 1], np.c_[y * 0, y, haut(y)], "bloc", T, k < 0)
    b.boite(-.3, .25, -3.3, 3.3, 7.1, 7.4, "bloc", T * 1.08); b.propre = True; b.quad((-2.5, 2.4, -.5), (-2.5, -2.4, -.5), (-2.5, -2.4, 5.2), (-2.5, 2.4, 5.2), "blanc", t=teinte(26, 30, 38)); b.propre = False; b.rep(); return b


# ---- l'ancienne route : le quai de pierre, ses rochers
def quais():
    L = []
    for a, e, o in J.QUAIS:
        for q in np.arange(a, e, 60.):
            f = min(q + 60, e); u = B.ruban(q, f, 3.); z = J.alt(u) - .07; n = len(u); b = Bati(); P = np.stack([au_bord(u, o + d, np.where(True, z + k, 0) if k > -9 else np.full(n, J.BAS - .6)) for d, k in ((-.12, .0), (.16, .02), (.18, -.22), (.62, -99))]); H = z - .22 - (J.BAS - .6); b.grille(P[:3], "bloc", u, np.array([.02, .30, .55]), v3(1.02, 1.02, .97), False); b.grille(P[2:], "pierre", -u, np.stack([np.minimum(H, 2.36), H * 0]), v3(.90, .90, .86), True, dedans=True); L.append(("quai", b, 700., q, f))   # il se voit de loin, par-dessus le lac
            g = np.random.default_rng(int(q)); b = Bati()
            for _ in range(int((f - q) / 2.6)): k, w = g.uniform(q, f), abs(g.normal(0, 1.6)) + .9; r = g.uniform(.35, 1.0) * (1 if w < 2 else .8); rocher(b, *J.pos(k, o + w), J.BAS - .34 * r, r, int(k * 9), .25)
            L.append(("rochers", b, 120., q, f))
    # au bout de l'ancienne route, le quai se retourne vers la rive : un mur qui descend avec elle, des rochers au pied
    u, q = J.QUAIS[1][1] - .12, J.QUAIS[1][2]; b = Bati(); o = np.r_[q - .1, np.arange(5, 15.1, 1.)]; n = len(o); U = np.full(n, u); x, y = J.pos(U + 1.5, o).T; sol = np.where(o < 11.9, J.bande(U + 1.5, np.minimum(o, 11.9)), J.sol(x, y)); h = np.minimum(np.maximum(sol, J.BAS + .12) + .16, float(J.alt(u)) - .05); bas = np.full(n, J.BAS - .6)
    b.grille(np.stack([au_bord(U, o, bas), au_bord(U, o, h)]), "pierre", o, np.stack([bas * 0, np.minimum(h - bas, 2.36)]), v3(.90, .90, .86), True, dedans=True); b.grille(np.stack([au_bord(U - .06, o, h - .16), au_bord(U - .06, o, h + .02), au_bord(U + .42, o, h + .02)]), "bloc", o, np.array([.02, .20, .55]), v3(1.02, 1.02, .97), False, dedans=True)
    g = np.random.default_rng(8); [rocher(b, *J.pos(u - abs(g.normal(0, .8)) - .3, k), J.BAS - .12, g.uniform(.3, .8), i + 40, .25) for i, k in enumerate(np.r_[g.uniform(6, 15.5, 11), 12.2, 12.6])]; L.append(("quai", b, 260., u - 20, u))
    return L
def rives():
    """des rochers semés sur les autres rives, près de la route"""
    L = []; g = np.random.default_rng(77)
    for a, e, m in ((300, 460, 60), (1200, 1290, 40), (1300, 1660, 120), (1660, 1930, 60), (LA + 60, AR + 24, 560)):
        for q in np.arange(a, e, 80.):
            b = Bati(); f = min(q + 80, e); n = int(m * (f - q) / (e - a))
            for _ in range(n):
                u = g.uniform(q, f); o = np.arange(4.8, 70, .7); w = J.eau_ici(*J.pos(np.full(len(o), u), o).T)[0]; k = np.flatnonzero(w > -.4)
                if len(k): d = o[k[0]] + g.normal(0, 1.1); r = g.uniform(.12, .5) if g.random() < .72 else g.uniform(.5, 1.0); d > 4.6 + r and rocher(b, *J.pos(u, d), float(J.eau_ici(*J.pos(u, d))[1]) - .3 * r, r, int(u * 7), .3)
            b.P and L.append(("rochers", b, 120., q, f))
    return L


# ---- la cabane du pêcheur, le ponton de l'arrivée
def passerelle(b, p, q, larg, z0, z1, fond, pas=2.4, garde=False):
    """des planches de p à q, sur des pieux qui descendent jusqu'à fond"""
    p, q = np.array(p, float), np.array(q, float); L = np.hypot(*(q - p)); b.rep(*p, 0, float(np.arctan2(*(q - p)[::-1]))); n = max(1, int(L / .5)); g = np.random.default_rng(int(L * 10)); z = lambda a: z0 + (z1 - z0) * a / L; w = larg / 2
    for i in range(n): a0, a1 = L * i / n + .02, L * (i + 1) / n - .02; t = BOIS * g.uniform(.88, 1.1); b.quad((a0, -w, z(a0)), (a1, -w, z(a1)), (a1, w, z(a1)), (a0, w, z(a0)), "bois", (g.uniform(0, 4),) * 2, (0, .3), t)
    for s in (1, -1): b.quad(*[(a, s * w, z(a) + d) for a, d in (((0, -.2), (L, -.2), (L, 0), (0, 0)) if s < 0 else ((L, -.2), (0, -.2), (0, 0), (L, 0)))], "bois", (0, L), (0, .2), BOIS_S * 1.1)
    for a in np.arange(.3, L, pas):
        for s in (1, -1): b.tube([(a, s * (w - .05), fond), (a, s * (w - .05), z(a) + (.95 if garde else .22))], .075, 7, "bois", BOIS_S * 1.15)
    if garde: [b.tube([(.3, s * (w - .05), z(.3) + .85), (L - .3, s * (w - .05), z(L) + .85)], .03, 5, "bois", BOIS) for s in (1, -1)]
    b.rep()

def cabane():
    b = Bati(); u = R["cabane"] = 1216; Z = J.BAS + 1.05; p, q = J.pos(u, 6.2), J.pos(u, 21.5); passerelle(b, p, q, 1.5, float(J.alt(u)) - .25, Z, J.BAS - 1.5, 2.4, True); c = CAP(u); m = J.pos(u, 25.)
    e, f = J.pos(u, 21.4), J.pos(u, 29.2); passerelle(b, e, f, 8.4, Z, Z, J.BAS - 1.5, 2.55); b.rep(*m, Z, c + np.pi / 2); l, w, H = 5.0, 4.4, 2.35; t = v3(1.2, 1.12, 1.02)   # +a : vers le lac
    for (x0, y0), (x1, y1) in (((-l / 2, -w / 2), (l / 2, -w / 2)), ((l / 2, -w / 2), (l / 2, w / 2)), ((l / 2, w / 2), (-l / 2, w / 2)), ((-l / 2, w / 2), (-l / 2, -w / 2))): k = np.hypot(x1 - x0, y1 - y0); [b.quad((x0, y0, z0), (x1, y1, z0), (x1, y1, z1), (x0, y0, z1), "planches", (0, k), (0, z1 - z0), t) for z0, z1 in ((0, 1.5), (1.5, H))]
    for s, x, y0, y1, z0, z1, pap in ((-1, -l / 2, -.1, 1.3, 0, 2.0, 1), (-1, -l / 2, -1.7, -.7, .9, 1.7, 0), (1, l / 2, -1.2, 1.2, .8, 1.8, 0)): b.boite(*sorted((x, x + s * .06)), y0, y1, z0, z1, "blanc", teinte(250, 226, 168) if pap else teinte(120, 150, 170)); b.boite(*sorted((x, x + s * .09)), (y0 + y1) / 2 - .04, (y0 + y1) / 2 + .04, z0, z1, "bois", BOIS_S); b.boite(*sorted((x, x + s * .09)), y0 - .08, y1 + .08, z1, z1 + .1, "bois", BOIS_S)
    B.toit(b, l, w, H, 1.5, .75, ROUILLE, False, 4, .1)
    for sg in (1, -1): b.tris([[(sg * l / 2, -sg * w / 2, H), (sg * l / 2, sg * w / 2, H), (sg * l / 2, 0, H + 1.28)]], [M.uv("planches", [0, w, w / 2], [0, 0, 1.3])], t)
    b.boite(-l / 2 - .5, -l / 2 - .1, -1.8, -.6, .0, .42, "bois", BOIS); b.tube([(l / 2 + .4, 1.7, 0), (l / 2 + .4, 1.7, 2.1)], .05, 6, "bois", BOIS_S); b.tourne([(.05, 1.6), (.16, 1.66), (.18, 1.84), (.05, 1.95)], 8, (l / 2 + .4, 1.5), t=teinte(255, 224, 150), lisse=True)
    for k, (du, o, cc, col) in enumerate(((-5.6, 24., 1.52, teinte(226, 224, 212)), (-7.4, 26.6, 1.40, teinte(94, 138, 168)), (6.0, 25.5, 1.70, teinte(196, 96, 66)))): barque(b, *J.pos(u + du, o), J.BAS - .12, c + cc, col)
    b.rep(); return b

def ponton():
    """à l'arrivée : un long ponton vers le large, trois barques"""
    b = Bati(); u = AR + 11; Z = J.HAUT + .62; p, q = J.pos(u, 4.4), J.pos(u + 5, 29.); passerelle(b, p, q, 2.2, float(J.alt(u)) - .12, Z, J.HAUT - 2, 2.8); d = (q - p) / np.hypot(*(q - p)); n = np.array([-d[1], d[0]]); passerelle(b, q - n * 4.2, q + n * 4.2, 3., Z + .015, Z + .015, J.HAUT - 2, 2.1); c = float(np.arctan2(*d[::-1]))
    for k, w, a, col in ((9., 1.75, .08, teinte(226, 224, 212)), (15., -1.75, 3.0, teinte(94, 138, 168)), (16.5, 1.8, .1, teinte(196, 96, 66)), (22., -4.0, 1.2, teinte(214, 190, 120))): barque(b, *(p + d * k + n * w), J.HAUT - .12, c + a, col)
    for s in (-1, 1): x, y = q + n * s * 3.7 + d * 1.1; b.rep(x, y, Z); b.tube([(0, 0, 0), (0, 0, 1.5)], .05, 6, "bois", BOIS_S); b.tourne([(.06, 1.45), (.17, 1.52), (.17, 1.78), (.24, 1.80), (0, 1.98)], 6, t=teinte(255, 222, 150), lisse=False)
    b.rep(); return b


# ---- le pont rouge
def pont():
    b = Bati(); u0, u1 = PN - 13.2, PN + 13.2; q = np.arange(u0, u1 + .1, 2.4)
    for c in (1, -1):
        o = c * 3.78
        for k in q: ici(b, k, o); b.boite(-.09, .09, -.09, .09, -.3, 1.12, "blanc", VERMILLON, "gdaeh"); b.tourne([(.115, 1.10), (.115, 1.17), (.06, 1.20), (.115, 1.28), (.10, 1.37), (.015, 1.50), (0, 1.5)], 8, t=LAQUE, lisse=True)
        b.rep()
        for z, e, f in ((.98, .055, .07), (.62, .035, .05), (.26, .035, .05)): u = np.arange(u0, u1 + .1, 2.4); b.grille(np.stack([au_bord(u, o - c * e, J.alt(u) + z - f), au_bord(u, o - c * e, J.alt(u) + z + f), au_bord(u, o + c * e, J.alt(u) + z + f), au_bord(u, o + c * e, J.alt(u) + z - f), au_bord(u, o - c * e, J.alt(u) + z - f)]), "blanc", u * 0, np.full(5, .5), VERMILLON * (1.05 if z > .9 else .95), False, dedans=c < 0)
        u = np.linspace(PN - 8.5, PN + 8.5, 9); arc = 1.15 - .55 * np.sin(np.linspace(0, np.pi, 9)); b.grille(np.stack([au_bord(u, o + c * .16, J.alt(u) - arc), au_bord(u, o + c * .16, J.alt(u) + .06), au_bord(u, o - c * .16, J.alt(u) + .06), au_bord(u, o - c * .16, J.alt(u) - arc)]), "blanc", u * 0, np.full(4, .5), VERMILLON * .9, False, False, dedans=c < 0)
    u = np.linspace(PN - 8.5, PN + 8.5, 9); b.grille(np.stack([au_bord(u, -3.8, J.alt(u) - .5), au_bord(u, 3.8, J.alt(u) - .5)]), "bois", u, np.array([0, .3]), BOIS_S * .8, False, False, dedans=True)
    for s in (1, -1): ici(b, PN + s * 6.9, 0); y = np.array([-4.35, 4.35]); paroi(b, y + 5, np.c_[y * 0, y, y * 0 - 4.4], np.c_[y * 0, y, y * 0 - .1], "bloc", v3(1, 1, .96), s > 0); [paroi(b, e + 5, np.c_[e, e * 0 + k * 4.35, e * 0 - 4.4], np.c_[e, e * 0 + k * 4.35, e * 0 + .1], "bloc", v3(1, 1, .96), k > 0) for e in (np.array([0., 5.8])[::s] * s,) for k in (1, -1)]; [b.boite(*sorted((-s * .15, s * 5.8)), *sorted((k * 3.85, k * 4.5)), -.02, .14, "beton", v3(1.1, 1.08, 1)) for k in (1, -1)]
    g = np.random.default_rng(5); p, t, n = J.P[PN], J.TA[PN], J.GA[PN]
    for i in range(90): la = g.uniform(-70, 46); al = g.choice([-1, 1]) * g.uniform(2.6, 5.4); x, y = p + n * la + t * (al - 7 * np.sin(la / 26.)); abs(la) > 5 and rocher(b, x, y, lit(la) + .05, g.uniform(.25, .9), i + 300, .35)
    b.rep(); return b
def lit(la): return J.h[PN] - 3.1 + np.maximum(0, -la) * .045 - np.maximum(0, la) * .03   # le lit de la rivière
def riviere():
    """l'eau de la rivière : un ruban, de la montagne au lac -> sommets, triangles"""
    la = np.arange(-300., 70, 6); p, t, n = J.P[PN], J.TA[PN], J.GA[PN]; w = np.array([-5.2, 0, 5.2]); V = np.concatenate([np.c_[p + n * la[:, None] + t * (a - 7 * np.sin(la / 26.))[:, None], np.maximum(lit(la) + .42, J.BAS + .02)] for a in w]); m = len(la); i = np.concatenate([np.arange(m - 1) + k * m for k in (0, 1)]); return V, np.concatenate([np.c_[i, i + m, i + 1], np.c_[i + 1, i + m, i + m + 1]])


# ---- le village : l'épicerie, l'abri de bus, ce qui sépare les maisons de la route
def epicerie():
    b = Bati(); u, o = 2414., -5.0; ici(b, u, o, .02)   # devant la maison, côté route : b vers la route
    for a, t in ((-3.9, teinte(206, 60, 46)), (-2.8, teinte(238, 238, 232))):   # deux distributeurs
        b.boite(a - .48, a + .48, -.35, .35, 0, 1.86, "blanc", t); b.quad((a + .40, .36, .95), (a - .40, .36, .95), (a - .40, .36, 1.72), (a + .40, .36, 1.72), "blanc", t=teinte(232, 244, 248)); b.boite(a - .36, a + .36, .33, .37, .28, .46, "blanc", teinte(50, 54, 62))
        for i in range(3):
            for k in range(6): q = a + .33 - k * .13; z = 1.0 + i * .24; b.quad((q + .04, .37, z), (q - .04, .37, z), (q - .04, .37, z + .17), (q + .04, .37, z + .17), "blanc", t=(teinte(214, 78, 60), teinte(74, 128, 178), teinte(236, 188, 74), teinte(92, 152, 96))[(i * 5 + k * 3) % 4], ombre=False)
    b.boite(.2, 1.9, -.25, .15, .38, .44, "bois", BOIS); [b.boite(a - .04, a + .04, -.2, .1, 0, .38, "bois", BOIS_S) for a in (.4, 1.7)]
    for i, (a, c) in enumerate(((3.0, teinte(232, 132, 52)), (3.75, teinte(110, 164, 70)), (4.5, teinte(214, 70, 58)))): b.boite(a - .33, a + .33, -.25, .25, 0, .36, "bois", BOIS); g = np.random.default_rng(i); [b.tourne([(.10, .32), (.11, .40), (.05, .47), (0, .48)], 5, (a + x, y), t=c * g.uniform(.9, 1.1), lisse=True) for x in (-.2, 0, .2) for y in (-.12, .1)]
    ici(b, 2404.5, -4.55, .02); b.tourne([(.25, -.1), (.25, .16), (.19, .20), (.19, 1.16), (.25, 1.20), (.25, 1.28), (.17, 1.40), (0, 1.46)], 12, t=teinte(206, 52, 42), lisse=False); b.boite(-.10, .10, .17, .20, .98, 1.02, "blanc", teinte(40, 40, 46))   # la boîte aux lettres rouge
    b.rep(); return b

def abri_bus():
    b = Bati(); ici(b, 2312, 6.0, .0); T, r = v3(1.02, 1.0, .96), v3(.98, .78, .62)   # b vers le lac : le fond ; ouvert sur la route
    b.boite(-1.9, 1.9, -.85, .95, -.5, .08, "beton", v3(1.05, 1.05, 1.)); b.quad((1.8, .85, .08), (-1.8, .85, .08), (-1.8, .85, 2.1), (1.8, .85, 2.1), "tole", (0, 3.6), (0, 2.02), T); b.quad((-1.8, .81, .08), (1.8, .81, .08), (1.8, .81, 2.1), (-1.8, .81, 2.1), "planches", (0, 3.6), (0, 1.55), v3(1.1, 1, .9))
    for s in (1, -1): b.quad((s * 1.8, -.7, .08), (s * 1.8, .85, .08), (s * 1.8, .85, 2.1), (s * 1.8, -.7, 2.32), "tole", (0, 1.55), (0, 2.1), T); b.boite(s * 1.8 - .05, s * 1.8 + .05, -.75, -.65, .08, 2.32, "bois", BOIS_S)
    b.quad((-2.1, -1.05, 2.42), (2.1, -1.05, 2.42), (2.1, 1.1, 2.12), (-2.1, 1.1, 2.12), "tole", (0, 4.2), (0, 2.1), r); b.quad((2.1, -1.05, 2.36), (-2.1, -1.05, 2.36), (-2.1, 1.1, 2.06), (2.1, 1.1, 2.06), "tole", (0, 4.2), (0, 2.1), r * .5); b.boite(-2.1, 2.1, -1.08, -1.02, 2.32, 2.44, "bois", BOIS_S); b.boite(-1.6, 1.6, .38, .78, .48, .54, "bois", BOIS); [b.boite(a - .04, a + .04, .42, .74, .08, .48, "bois", BOIS_S) for a in (-1.4, 0, 1.4)]
    ici(b, 2308.6, 4.6); b.tube([(0, 0, -.2), (0, 0, 2.5)], .035, 8, t=BLANC); b.boite(-.30, .30, -.03, .03, 1.15, 1.65, "blanc", BLANC); a = np.linspace(0, 2 * np.pi, 17); [b.grille(np.stack([np.c_[a * 0 + e, r_ * np.cos(a), 2.55 + r_ * np.sin(a)] for r_ in (0., .30)]), "blanc", a * 0, np.full(2, .5), teinte(62, 122, 178), False, dedans=e > 0) or b.grille(np.stack([np.c_[a * 0 + e * 1.4, r_ * np.cos(a), 2.55 + r_ * np.sin(a)] for r_ in (0., .20)]), "blanc", a * 0, np.full(2, .5), BLANC, False, dedans=e > 0) for e in (-.04, .04)]
    b.rep(); return b

def hors_maisons(x, y, M_, bord=1.0):
    """vrai là où l'herbe peut pousser : ni dans une maison, ni dans un muret du village"""
    bon = np.ones(len(x), bool)
    for m in M_: v = ((x - m["x"]) + 1j * (y - m["y"])) * np.exp(-1j * m["cap"]); bon &= ~((np.abs(v.real) < m["l"] / 2 + bord) & (np.abs(v.imag) < m["p"] / 2 + bord))
    d, u, o = J.place(x, y)
    for m in M_:
        D, U, O = (float(v[0]) for v in J.place(m["x"], m["y"]))
        if m["ou"] == "village" and D < 13.5 and not galerie(m): w = min(4.55, D - m["p"] / 2 - .55); bon &= ~((np.sign(o) == np.sign(O)) & (np.abs(u - U) < m["l"] / 2 + 2.5) & (np.abs(np.abs(o) - w - .1) < .45))
    return bon


def clotures(M_):
    """devant chaque maison du village, un muret, une palissade ou une haie, avec un passage ; -> [(nom, Bati…)], les haies [(u0, u1, o)]"""
    L, H = [], []
    for m in M_:
        d, u, o = (float(v[0]) for v in J.place(m["x"], m["y"]))
        if m["ou"] != "village" or d > 13.5 or galerie(m): continue
        c = np.sign(o); k = m["graine"] % 4; b = Bati(); a0, a1 = u - m["l"] / 2 - 2.2, u + m["l"] / 2 + 2.2; e = u + (m["graine"] % 3 - 1) * 2.4; w = c * min(4.55, d - m["p"] / 2 - .55)
        def bouts(*R, bande=("pierre", "planches", "enduit", "pierre")[k], t=(1., v3(1.15, 1.1, 1.02), v3(.98, .97, .94), 1.)[k]):   # un muret est plein : ses deux bouts sont fermés
            for i in (0, -1):
                S = np.stack([r[i] for r in R]); vers = (R[0][0] - R[0][1]) * (1 if i == 0 else -1); T_ = np.stack([S[[0, 1, 2]], S[[0, 2, 3]]]); sens = (np.cross(T_[:, 1] - T_[:, 0], T_[:, 2] - T_[:, 0]) @ vers) < 0; U_ = np.broadcast_to(M.uv(bande, np.array([[0, .06, .3], [0, .3, .3]]), np.array([[.02, .74, .74], [.02, .74, .02]])), (2, 3, 2)).copy(); T_[sens], U_[sens] = T_[sens][:, ::-1], U_[sens][:, ::-1]; b.tris(T_, U_, np.asarray(t, float) * np.ones(3))
        for p, q in ((a0, e - 1.15), (e + 1.15, a1)):
            if q - p < 1.2: continue
            v = np.linspace(p, q, max(2, int((q - p) / 3) + 1)); z = np.array([float(J.bande(x, w)) for x in v]) - .05; P = lambda dw, dz: au_bord(v, w + c * dw, z + dz)
            if k == 0: b.grille(np.stack([P(0, -.2), P(.06, .82), P(.34, .82), P(.34, -.3)]), "pierre", v, np.array([0, 1.0, 1.25, 2.2]), 1., False, dedans=c < 0); bouts(P(0, -.2), P(.06, .82), P(.34, .82), P(.34, -.3))
            elif k == 1: b.grille(np.stack([P(0, -.2), P(0, 1.12), P(.12, 1.12), P(.12, -.2)]), "planches", v, np.array([0, 1.32, 1.4, .1]), v3(1.15, 1.1, 1.02), False, dedans=c < 0); bouts(P(0, -.2), P(0, 1.12), P(.12, 1.12), P(.12, -.2)); b.grille(np.stack([P(-.14, 1.10), P(.06, 1.24), P(.26, 1.10)]), "tuile", v, np.array([0, .25, .5]), m["couleur"], False, dedans=c < 0)
            elif k == 2: b.grille(np.stack([P(0, -.2), P(0, .95), P(.2, .95), P(.2, -.2)]), "enduit", v, np.array([0, .7, .75, .1]), v3(.98, .97, .94), False, dedans=c < 0); bouts(P(0, -.2), P(0, .95), P(.2, .95), P(.2, -.2)); b.grille(np.stack([P(-.16, .93), P(.10, 1.10), P(.36, .93)]), "tuile", v, np.array([0, .25, .5]), m["couleur"], False, dedans=c < 0)
            else: H.append((p, q, w + c * .35))
        fin = c * (d - m["p"] / 2 + .9) if d - m["p"] / 2 > abs(w) + .5 else None
        if fin is not None and k < 3:   # le retour, d'équerre, jusqu'à la maison
            bande, H1, T = (("pierre", .82, v3(1, 1, 1)), ("planches", 1.12, v3(1.15, 1.1, 1.02)), ("enduit", .95, v3(.98, .97, .94)))[k]
            for q in (a0, a1): (p0, p1), cap = J.pos(np.full(2, float(q)), np.array([w, fin])), CAP(q); lg = float(np.hypot(*(p1 - p0))); z0 = float(J.bande(q, w)) - .05; b.rep(float(p0[0]), float(p0[1]), z0, float(np.arctan2(*(p1 - p0)[::-1]))); b.boite(-.10, lg, -.10, .10, -.6, H1, bande, T, "gdae"); b.quad((-.1, -.2, H1), (lg, -.2, H1), (lg, .2, H1 + .02), (-.1, .2, H1 + .02), "bloc" if k == 0 else "tuile", (0, lg), (0, .4), T if k == 0 else m["couleur"])
        b.rep(); b.P and L.append(("cloture", b, 260., u - 8, u + 8))
    return L, H


# ---- la rampe, l'auberge
def lanternes():
    L = []
    for i, u in enumerate(np.arange(RA + 8, TU - 16, 12.5)): b = Bati(); c = 1 if i % 2 else -1; o = c * 5.0 if c > 0 else -5.55; h = float(J.bande(u, o)); B.lanterne(b, *J.pos(u, o), h - .02, CAP(u), 1.02, True); L.append(("lanterne", b, 260., u, u))
    return L
def auberge():
    """le petit restaurant à colombages : devant la grande maison, un porche, un rideau bleu, des lanternes de papier"""
    b = Bati(); u = AR - 347; ici(b, u + 1, -5.95, .02); t = teinte(250, 176, 84) * 1.05   # b vers la route, la maison derrière
    for a in (-1.7, 1.7): b.boite(a - .09, a + .09, -.09, .09, -.2, 2.5, "bois", BOIS_S); b.tourne([(.10, 1.52), (.20, 1.60), (.23, 1.80), (.20, 2.00), (.10, 2.08)], 10, (a, .30), t=t, lisse=True); [b.tourne([(.11, z), (.11, z + .05)], 8, (a, .30), t=LAQUE) for z in (1.48, 2.07)]
    b.boite(-1.7, 1.7, -.06, .06, 2.30, 2.46, "bois", BOIS_S); [b.quad((-1.45 + k * .73, .02, 1.62), (-1.45 + k * .73 + .69, .02, 1.62), (-1.45 + k * .73 + .69, .02, 2.30), (-1.45 + k * .73, .02, 2.30), "blanc", t=teinte(58, 86, 140)) for k in range(4)]; ici(b, u + 1, -6.2, .02); B.toit(b, 4.0, 1.3, 2.5, .72, .4, ARDOISE, False, 3, .1); ici(b, u - 5.4, -5.7, .02)
    b.boite(-1.1, 1.1, -.3, .2, .40, .46, "bois", BOIS); [b.boite(a - .05, a + .05, -.25, .15, 0, .40, "bois", BOIS_S) for a in (-.9, .9)]; ici(b, u + 6.4, -5.5, .02); b.boite(-.32, .32, -.05, .05, .15, 1.05, "bois", v3(.5, .4, .34)); b.quad((.26, .055, .22), (-.26, .055, .22), (-.26, .055, .98), (.26, .055, .98), "blanc", t=teinte(62, 74, 70)); [b.boite(a - .03, a + .03, -.12, .12, 0, .2, "bois", BOIS_S) for a in (-.28, .28)]
    b.rep(); return b


def galerie(m):
    """une maison du village, au bord de la rue : une galerie de bois (vrai), ou une clôture (faux)"""
    return m["niveaux"] == 1 and m["graine"] % 2 == 1
def rue():
    L = []
    for c in (1, -1):
        for a in np.arange(VI + 2, SV + 34, 60.): b = Bati(); e = min(a + 60, SV + 34); B.dalles(b, a, e, c); L.append(("dalles", b, 110., a, e))
    return L
def ajouter(L, M_):
    L += rue()
    L += [("voie", voie_ferree(), 260., 0, CROIX + 10), ("gare", gare(), 420., 0, 90), ("passage", passage_a_niveau(), 260., CROIX - 10, CROIX + 10), ("tunnel du train", tunnel_train(), 300., CROIX, CROIX + 10), ("vieux tunnel", vieux_tunnel(), 330., VT[0], VT[1]), ("grand tunnel", grand_tunnel(), 330., TU, SO),
          ("cabane", cabane(), 420., 1210, 1222), ("ponton", ponton(), 420., AR, AR + 16), ("pont", pont(), 300., PN - 14, PN + 14), ("epicerie", epicerie(), 220., 2404, 2420), ("abri", abri_bus(), 300., 2308, 2316), ("auberge", auberge(), 300., AR - 355, AR - 338)]
    c, H = clotures(M_); L += quais() + rives() + c + lanternes(); return L


def verdure(M_):
    """ce qui pousse exprès : les haies, les potagers et les tournesols du village, le lierre du vieux tunnel (x, y, z, rayon, hauteur, couleurs ou None : des feuilles seulement)"""
    g = np.random.default_rng(21); V = []
    def poser(u, o, r, h, c, dz=0.): x, y = J.pos(float(u), float(o)); z = float(J.bande(u, o)) if abs(o) < 11.9 else float(J.sol(x, y)); V.append((float(x), float(y), z + dz, r, h, c))
    for a, e, o in clotures(M_)[1]: [poser(q, o, .62, .98, None, -.05) for q in np.arange(a + .3, e, .85)]
    for u, o in ((2262, 8.5), (2288, -8.), (2338, 9.), (2374, -9.), (2442, 8.6), (2476, -8.4), (2532, 8.)):   # les potagers : des rangs de choux, un rang de tournesols
        d = np.array([np.hypot(*(J.pos(float(u), float(o)) - [m["x"], m["y"]])) - .5 * m["l"] for m in M_]).min()
        for i in range(4):
            for k in range(5): d > .6 and poser(u + (k - 2) * .8, o + (i - 1.5) * .9 * np.sign(o), .26, .26 + .1 * (i % 2), None)
        if d > .6: [poser(u + (k - 2.5) * .8, o + 2.6 * np.sign(o), .24, 1.75, (("jaune", "jaune"))) for k in range(6)]
    for q, s in ((VT[0], -1), (VT[1], 1)):   # le lierre et les fougères qui pendent des bouches
        for i in range(64): o = g.uniform(-10.5, 10.5); bas = g.uniform(-.25, .45) if i < 42 else g.uniform(.5, 1.9) * (np.abs(o) > 4.9); x, y = J.pos(q + s * g.uniform(.2, .55), o); V.append((float(x), float(y), float(J.alt(q)) + float(haut_ancien(o)) - bas - .1, g.uniform(.42, .85), g.uniform(.4, .75), None))
    return V
