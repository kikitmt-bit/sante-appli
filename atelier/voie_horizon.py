"""Ce qu'on voit au loin depuis la grande prairie et la ligne droite, d'après la vidéo (4 min 24) : une côte cultivée, un village sur la pente, une colline boisée et la tour du Hurlevent, rouge et
blanche, des montagnes bleues derrière. Kiki, 23/12 : « une vue dégagée sur quelque chose de loin, il faut bien le faire, c'est un point d'intérêt ». Une image en bande, posée au fond du ciel
(la place du sommet du puy de Dôme, dans le petit col), en aplats comme le reste.     python atelier/voie_horizon.py image.png : un aperçu"""
import numpy as np
from PIL import Image, ImageDraw

GAUCHE, DROITE, HAUT, POINTS = -62., 84., 9.6, 24   # en degrés : du nord-est au sud (0 : plein est), la hauteur ; points par degré
RAYON, F = 1600., 2   # F : dessiné deux fois plus grand, puis réduit
LARGE = round((DROITE - GAUCHE) * POINTS / 4) * 4; H = round(HAUT * POINTS / 4) * 4
ANTENNE, TOUR = 21.5, 2.5   # la tour du Hurlevent : dans quelle direction, sa hauteur, en degrés
bords = lambda w: np.clip((w - GAUCHE) / 26, 0, 1) ** .8 * np.clip((DROITE - w) / 34, 0, 1) ** .8
def cote(w):
    """la crête de la côte, en degrés au-dessus de l'horizon"""
    s = np.sin; return bords(w) * (2.7 + 2.9 * np.exp(-((w - 22) / 10.5) ** 2) + 1.1 * np.exp(-((w + 9) / 15) ** 2) + .8 * np.exp(-((w - 52) / 12) ** 2) + .22 * s(w * .31 + 1) + .1 * s(w * .83))
def loin(w, k=0): s = np.sin; return bords(w) * (3.9 - .75 * k + .7 * s(w * .085 + 2 + k) + .35 * s(w * .21 + 3 * k) + .16 * s(w * .47 + 1 + k) + .05 * s(w * 1.3))


def dessin():
    h = np.random.default_rng(424); K = POINTS * F; im = Image.new("RGBA", (LARGE * F, H * F)); g = ImageDraw.Draw(im); p = lambda w, e: ((w - GAUCHE) * K, (HAUT - e) * K); W = np.linspace(GAUCHE, DROITE, 1400)
    def bande(f, c, bas=0.): g.polygon([p(w, e) for w, e in zip(W, f)] + [p(DROITE, bas), p(GAUCHE, bas)], c)
    def rond(w, e, r, c, plat=.86): x, y = p(w, e); r *= K; g.ellipse((x - r, y - r * plat, x + r, y + r * plat), c)
    def bosquet(w, e, r, tons):   # une boule d'arbres : l'ombre, le corps, le soleil
        rond(w + r * .12, e - r * .2, r, tons[0]); rond(w, e, r * .94, tons[1]); rond(w - r * .24, e + r * .26, r * .58, tons[2])
    bande(loin(W), (170, 190, 203)); bande(loin(W, 1), (152, 177, 186))
    C = cote(W); bande(C, (150, 175, 121))
    # les champs, en lés qui suivent la pente
    for i in range(70):
        w, l = h.uniform(-48, 66), h.uniform(3.5, 8); c = float(cote(w)); e, a = c * h.uniform(.2, .84), c * h.uniform(.08, .17); q = h.uniform(-.7, .7); d = lambda v: float(cote(w + v) - c) * e / max(.4, c)
        g.polygon([p(w, e + d(0)), p(w + l, e + d(l)), p(w + l + q, e + a + d(l)), p(w + q, e + a + d(0))], ((165, 187, 122), (184, 189, 126), (138, 168, 114), (174, 194, 132), (199, 194, 138), (150, 180, 116))[h.integers(6)])
    BOIS, HAIE, DEVANT = ((74, 110, 96), (92, 130, 100), (118, 152, 106)), ((88, 122, 94), (106, 142, 98), (134, 164, 104)), ((66, 104, 84), (92, 132, 84), (128, 162, 92))
    # les haies entre les champs, et des boqueteaux
    for i in range(46):
        w, l = h.uniform(-46, 64), h.uniform(2.5, 8); c = float(cote(w)); e = c * h.uniform(.24, .92); n = int(l / .24); m = h.uniform(-.12, .12)
        for k in range(n):
            if h.random() < .82: v = w + l * k / n; bosquet(v, e + (float(cote(v)) - c) * e / max(.4, c) + m * l * k / n + h.uniform(-.03, .03), h.uniform(.08, .17), HAIE)
    # la crête boisée, et la colline de l'antenne, entièrement couverte
    R = [(w, float(cote(w)) + h.uniform(-.1, .06), h.uniform(.13, .26)) for w in np.arange(-50, 74, .23) if np.sin(w * .55) + .5 * np.sin(w * 1.27) > .1 or 10 < w < 36]
    for _ in range(760):
        w = 22 + 11.5 * h.normal() * .62; c = float(cote(w)); bas = 2.9 + .09 * abs(w - 22) + .3 * np.sin(w * .7)
        if c > bas: R.append((w, h.uniform(bas, c), h.uniform(.15, .27)))
    for w, e, r in sorted(R, key=lambda q: -q[1]): bosquet(w, e, r, BOIS)
    # le village : au milieu des arbres, serré autour de son clocher, puis des maisons éparses sur la pente
    M = [(h.normal(2.5, 3.1), h.normal(2.0, .42), 1.) for _ in range(46)] + [(h.uniform(-24, 15), h.uniform(1.4, 3.1), .9) for _ in range(34)] + [(h.uniform(-1, 6), h.uniform(1.5, 2.1), 1.15) for _ in range(12)]; pris = []; L = []
    for w, e, k in M:
        c = float(cote(w)); e = min(e, c * .84)
        if e < 1.15 or any(abs(w - a) < .46 and abs(e - b) < .2 for a, b in pris): continue
        pris.append((w, e)); L.append((e, "maison", w, k * h.uniform(.85, 1.2) * (1.15 - .11 * e)))
    L += [(h.uniform(1.3, 3.), "arbre", h.uniform(-20, 14), h.uniform(.1, .19)) for _ in range(120)] + [(2.12, "clocher", 2.9, 1.)]
    for e, sorte, w, k in sorted(L, key=lambda q: -q[0]):
        if sorte == "arbre":
            if e < cote(w) * .9: bosquet(w, e, k, HAIE)
            continue
        if sorte == "clocher":
            g.polygon([p(w - .13, e), p(w + .13, e), p(w + .13, e + .72), p(w - .13, e + .72)], (222, 212, 192)); g.polygon([p(w + .04, e), p(w + .13, e), p(w + .13, e + .72), p(w + .04, e + .72)], (182, 174, 164)); g.polygon([p(w - .17, e + .72), p(w + .17, e + .72), p(w, e + 1.36)], (98, 106, 122)); g.polygon([p(w + .02, e + .72), p(w + .17, e + .72), p(w, e + 1.36)], (80, 88, 106)); continue
        l, a, t = .23 * k, .145 * k, .1 * k; mur = ((236, 230, 216), (226, 214, 194), (240, 236, 226), (218, 204, 182))[h.integers(4)]; toit = ((182, 116, 88), (164, 102, 80), (190, 130, 98), (132, 128, 130))[h.choice(4, p=(.36, .3, .2, .14))]; q = h.uniform(.35, .6) * l * h.choice((-1, 1))
        g.polygon([p(w - l, e), p(w + l, e), p(w + l, e + a), p(w - l, e + a)], mur); x0, x1 = (w + l - abs(q), w + l) if q > 0 else (w - l, w - l + abs(q)); g.polygon([p(x0, e), p(x1, e), p(x1, e + a), p((x0 + x1) / 2, e + a + t), p(x0, e + a)], tuple(int(v * .84) for v in mur))
        g.polygon([p(w - l * 1.08, e + a), p(w + l * 1.08, e + a), p(w + l * .8, e + a + t), p(w - l * .8, e + a + t)], toit)
    # la tour hertzienne du Hurlevent, d'après deux photos de Kiki (24/12) : un fût blanc à peine évasé du pied, un anneau rouge à mi-hauteur, quatre plateaux ronds avec leurs garde-corps, le fût rouge puis blanc entre eux, une tête rouge et sa flèche ; à son pied, un bâtiment bas et blanc, une maison à tuiles
    b, a = float(cote(ANTENNE)) - .02, TOUR; q = lambda x, e: p(ANTENNE + x * a, b + e * a); r = lambda x0, x1, e0, e1, c: g.polygon([q(x0, e0), q(x1, e0), q(x1, e1), q(x0, e1)], c); BLANC, ROUGE = ((248, 246, 238), (226, 228, 226), (176, 188, 196)), ((222, 104, 88), (198, 74, 66), (150, 56, 62))
    for k in range(15): bosquet(ANTENNE + h.choice((-1, 1)) * h.uniform(.3, 1.5), b + h.uniform(-.12, .02), h.uniform(.12, .22), BOIS)
    r(-.36, -.07, -.03, .038, (238, 236, 228)); r(-.36, -.07, .030, .042, (204, 206, 204)); r(-.33, -.1, .004, .022, (128, 146, 158)); r(.06, .2, -.03, .03, (228, 212, 184)); g.polygon([q(.045, .03), q(.215, .03), q(.18, .058), q(.08, .058)], (204, 128, 84))
    def fut(e0, e1, tons):   # rond, éclairé par la gauche, en trois tons nets
        l0, l1 = (.0275 + .010 * (1 - min(1, v / .59)) ** 1.6 for v in (e0, e1))
        for x0, x1, c in ((-1, 1, tons[1]), (-1, -.3, tons[0]), (.42, 1, tons[2])): g.polygon([q(x0 * l0, e0), q(x1 * l0, e0), q(x1 * l1, e1), q(x0 * l1, e1)], c)
    for e0, e1, c in ((-.02, .2, BLANC), (.2, .45, BLANC), (.45, .5, ROUGE), (.5, .565, BLANC), (.565, .6, ROUGE), (.6, .685, BLANC), (.685, .765, ROUGE), (.765, .845, BLANC), (.845, .895, ROUGE)): fut(e0, e1, c)
    for e, l in ((.595, .088), (.68, .084), (.76, .084), (.84, .086)):   # les plateaux : le dessous dans l'ombre, le bord rouge, le garde-corps, quelques antennes
        g.polygon([q(-l, e), q(l, e), q(l * .5, e - .02), q(-l * .5, e - .02)], (148, 74, 70)); r(-l, l, e, e + .011, (206, 96, 82)); r(-l, l, e + .031, e + .036, (190, 196, 200))
        for x in np.linspace(-1, 1, 7): r(x * l * .97 - .0016, x * l * .97 + .0016, e, e + .034, (176, 184, 190))
        for x, k in ((-.8, .05), (.72, .056), (.95, .04)): r(x * l - .003, x * l + .003, e + .008, e + k, (238, 238, 234))
    r(-.02, .02, .895, .905, (232, 232, 228)); g.polygon([q(-.0075, .9), q(.0075, .9), q(.0045, .965), q(-.0045, .965)], (196, 72, 66)); r(-.0026, .0026, .96, 1.03, (168, 84, 84))
    # devant : les arbres de la plaine
    for couche in range(3):
        for w in np.arange(GAUCHE + 2, DROITE - 2, .24):
            if h.random() < .86: r = h.choice((.16, .24, .36), p=(.35, .4, .25)) * h.uniform(.85, 1.15); bosquet(w + h.uniform(-.2, .2), float(bords(w)) * (1.05 + .2 * np.sin(w * .37 + couche * 2) + .15 * np.sin(w * 1.1 + couche)) - .3 * couche + h.uniform(-.1, .1), r, DEVANT)
    g.rectangle((*p(GAUCHE, .5), *p(DROITE, 0)), DEVANT[0]); return np.array(im.convert("RGBa").resize((LARGE, H), Image.LANCZOS))


def nuit():
    """ce qui s'allume la nuit : un tout petit point rouge, fixe, en haut de la tour (Kiki, 24/12). Rouge : le même canal que la couronne du puy de Dôme (sommet.py)"""
    y, x = np.mgrid[:H, :LARGE]; d = np.hypot((x + .5) / POINTS + GAUCHE - ANTENNE, HAUT - (y + .5) / POINTS - float(cote(ANTENNE)) - TOUR * .985) * POINTS; N = np.zeros((H, LARGE, 4), "u1"); N[..., 0] = np.clip(255 * np.maximum(np.clip(1.7 - d, 0, 1), .3 * np.exp(-(d / 2.6) ** 2)), 0, 255); return N


def panneau(paquet):
    J = dessin(); n = 60; w = np.radians(np.linspace(GAUCHE, DROITE, n + 1)); y = RAYON * np.tan(np.radians(HAUT)); P = np.concatenate([np.stack([np.cos(w) * RAYON, w * 0 + v, np.sin(w) * RAYON], 1) for v in (0, y)]).astype("f4"); u = np.arange(n + 1) / n
    U = np.concatenate([np.stack([u, u * 0 + v], 1) for v in (0, 1)]).astype("f4"); k = np.arange(n); I = np.stack([k, k + 1, k + n + 2, k, k + n + 2, k + n + 1], 1); J[-1:] = J[-2:-1]; J[0] = 0   # en bas de l'image, le jour ; en haut, ce qui s'allume (ciel.js)
    im = np.ascontiguousarray(np.concatenate([J[::-1], nuit()[::-1]])); return {"a": paquet.attributs({"position": P, "uv": U}), "i": paquet.tableau(I.ravel().astype("u2")), "image": paquet.tableau(im.ravel()), "w": im.shape[1], "h": im.shape[0]}


if __name__ == "__main__":
    import sys
    J = dessin(); a = J[..., 3:] / 255; Image.fromarray(np.clip(np.array((186, 208, 220)) * (1 - a) + J[..., :3], 0, 255).astype("u1")).save(sys.argv[1]); print(J.shape)
