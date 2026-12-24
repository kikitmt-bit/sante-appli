"""Les dessins fins des maisons (facades.webp) : planches, volets roulants, tuiles moussues, vitres, grillages. Rouge = le ton (0 sombre, 1/2 moyen, 1 clair), vert = la
découpe des grillages. Les trois couleurs sont données par la maison, face par face. Comme les feuillages : net de près, et fondu tout seul au loin, donc rien ne pétille.
    python atelier/motifs.py image.png : la planche, à regarder"""
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

L = H = 1024; BORD, F = 6, 6   # BORD : autour de chaque motif, il se répète, pour qu'une case n'attrape jamais sa voisine ; F : dessiné six fois plus grand, puis réduit
# nom : (x, y, largeur, hauteur dans la planche, y vers le haut ; largeur et hauteur en mètres)
MOTIFS = {"planches": (8, 8, 168, 168, 1.2, 1.2), "volet": (192, 8, 96, 168, .6, 1.05), "tuiles": (304, 8, 288, 288, 2.4, 2.4), "tuiles2": (608, 8, 288, 288, 2.4, 2.4), "carreaux": (8, 192, 72, 72, .42, .42), "grillage": (96, 192, 144, 100, 1.2, .8333),
          "vitre1": (8, 312, 160, 160, 1, 1), "vitre2": (184, 312, 160, 160, 1, 1), "vitre3": (360, 312, 160, 160, 1, 1), "barreaux": (536, 312, 168, 112, 1.2, .8), "enduit": (720, 312, 256, 256, 6, 6), "ecorce": (8, 584, 256, 256, 1.6, 1.6), "losanges": (280, 584, 168, 168, 1.2, 1.2), "fils": (464, 584, 168, 70, 1.2, .5), "barbeles": (464, 672, 168, 154, 1.2, 1.1), "moellons": (656, 592, 352, 256, 4.4, 3.2), "bossage": (656, 864, 224, 100, 2.8, 1.25), "claveaux": (896, 864, 112, 64, 2.2, 1.2), "corbeaux": (8, 856, 96, 48, 1.2, .6),
          "lattes": (536, 440, 168, 112, 1.2, .8), "lames": (120, 864, 168, 112, 1.2, .8), "ballast": (304, 780, 144, 192, 2.7, 3.6), "stop": (8, 482, 88, 88, 1, 1), "limite3": (116, 482, 88, 88, 1, 1), "limite2": (224, 482, 88, 88, 1, 1)}


def place(nom, q): x, y, l, h = MOTIFS[nom][:4]; return (np.array([x, y]) + q * [l, h]) / [L, H]


class Feuille:
    """un motif à dessiner, en mètres, y vers le haut ; ce qui sort d'un côté rentre de l'autre"""
    def __init__(s, nom, ton=.5, plein=1.):
        s.l, s.h, s.lm, s.hm = MOTIFS[nom][2:]; s.k = np.array([s.l / s.lm, s.h / s.hm]) * F; s.T, s.A = Image.new("L", (s.l * F, s.h * F), round(ton * 255)), Image.new("L", (s.l * F, s.h * F), round(plein * 255))
    def poly(s, P, ton, plein=1.):
        P = np.array(P, float)
        for i in (-1, 0, 1):
            for j in (-1, 0, 1): q = [tuple(v) for v in ((P + [i * s.lm, j * s.hm]) * s.k).tolist()]; ImageDraw.Draw(s.T).polygon(q, round(ton * 255)); ImageDraw.Draw(s.A).polygon(q, round(plein * 255))
    def bloc(s, x0, y0, x1, y1, ton, plein=1.): s.poly([(x0, y0), (x1, y0), (x1, y1), (x0, y1)], ton, plein)
    def rendre(s): r = lambda im: np.array(im).reshape(s.h, F, s.l, F).mean((1, 3)) / 255; return np.dstack([r(s.T), r(s.A)])


def planches():
    m = Feuille("planches"); p = .15
    for i in range(8): m.bloc(i * p - .011, 0, i * p + .011, 1.2, 0); m.bloc(i * p + .02, 0, i * p + .036, 1.2, 1)
    return m


def volet():
    m = Feuille("volet"); p = 1.05 / 14
    for i in range(14): m.bloc(0, i * p, .6, i * p + .016, 0); m.bloc(0, i * p + .04, .6, i * p + .058, 1)
    return m


def tuiles(nom, mousse, graine):
    """des rangs de tuiles, chacun posé sur celui du dessous : un trait sombre sous chaque rang, des joints décalés ; la mousse par plaques, au bord ondulé"""
    m = Feuille(nom, .5); h = np.random.default_rng(graine); rang, large = .3, .24; g = np.arange(96) / 96 * 2 * np.pi; X, Z = np.meshgrid(g, g); B = sum(a * np.sin(i * X + j * Z + f) for a, i, j, f in ((1, 1, 1, .4), (.9, 1, -2, 2.1), (.8, 2, 1, 4.), (.55, 3, -2, 1.2), (.5, 2, 4, 3.3), (.4, 5, 1, .2), (.35, 1, 5, 5.)))
    seuil = np.quantile(B, 1 - mousse)
    for r in range(8):
        for c in range(10):
            x, y = (c + .5 * (r % 2)) * large, r * rang; b = B[int(y / 2.4 * 96) % 96, int((x + .12) / 2.4 * 96) % 96]; ton = 1 if b > seuil + h.uniform(-.35, .35) else .5; m.bloc(x, y, x + large, y + rang, ton)
            if ton == .5 and h.random() < .22: m.bloc(x, y, x + large, y + rang, .3)
    for r in range(8):
        y = r * rang; m.bloc(0, y - .016, 2.4, y + .012, 0)
        for c in range(10): x = (c + .5 * (r % 2)) * large; m.bloc(x - .006, y, x + .006, y + rang, .12)
    return m


def vitre(nom, graine):
    """une vitre entière : le ciel, le reflet sombre des arbres d'en face en bas, une seule bande claire en biais"""
    m = Feuille(nom, .5); x = np.linspace(0, 1, 41); s = np.sin; y = .40 + .07 * s(2 * np.pi * x + graine) + .035 * s(6 * np.pi * x + 2 * graine) + .018 * np.abs(s(11 * np.pi * x + graine)); d = (.12, .42, .26)[graine % 3]
    m.poly([(d, y.min() - .1), (d + .2, y.min() - .1), (d + .44, 1), (d + .24, 1)], 1.); m.poly([(0, 0), *zip(x, y), (1, 0)], 0.); return m


def carreaux():
    m = Feuille("carreaux", 0.); m.poly([(.1, .06), (.2, .06), (.36, .36), (.26, .36)], .5)
    for b in ((-.02, 0, .02, .42), (0, -.02, .42, .02)): m.bloc(*b, 1.)
    return m


def grillage():
    """le garde-corps de la terrasse : quatre lisses fines"""
    m = Feuille("grillage", .5, 0.)
    for y in (.05, .27, .49, .71): m.bloc(0, y - .017, 1.2, y + .017, .5)
    return m


def losanges():
    """un grillage de clôture : des mailles en losange de 15 cm"""
    m = Feuille("losanges", .5, 0.); e = .0085
    for i in range(8):
        for s in (1, -1): x = i * .15; m.poly([(x - e, 0), (x + e, 0), (x + s * 1.2 + e, 1.2), (x + s * 1.2 - e, 1.2)], .5)
    return m


def fils():
    m = Feuille("fils", .5, 0.)
    for y in (.06, .25, .44): m.bloc(0, y - .009, 1.2, y + .009, .5)
    return m


def barbeles():
    m = Feuille("barbeles", .5, 0.)
    for y in (.3, .65, 1.): m.bloc(0, y - .008, 1.2, y + .008, .5); [m.bloc(x - .006, y - .024, x + .006, y + .024, .5) for x in (.15, .45, .75, 1.05)]
    return m


def barreaux():
    m = Feuille("barreaux", .5, 0.)
    for i in range(10): x = .06 + i * .12; m.bloc(x - .014, 0, x + .014, .8, .5); m.bloc(x - .014, 0, x - .003, .8, 1.)
    return m


def enduit():
    """un vieux mur blanc : à peine quelques nuances, larges et douces"""
    m = Feuille("enduit"); g = np.arange(m.l) / m.l * 2 * np.pi; X, Z = np.meshgrid(g, g); B = sum(a * np.sin(i * X + j * Z + f) for a, i, j, f in ((1, 1, 2, .4), (.8, 2, -1, 2.1), (.6, 3, 1, 4.), (.4, 4, -3, 1.2), (.3, 2, 6, 3.3))); m.fini = np.dstack([.5 + .16 * B / B.std(), np.ones_like(B)]); return m


def ecorce():
    """le platane : des plaques claires et des plaques sombres aux bords ronds, un peu plus hautes que larges"""
    m = Feuille("ecorce"); g = np.arange(m.l) / m.l * 2 * np.pi; X, Z = np.meshgrid(g, g); champ = lambda graine: sum(np.sin(i * X + j * Z + f) / (1 + .12 * (i * i + 2.2 * j * j)) for (i, j), f in zip([(i, j) for i in range(0, 7) for j in range(-5, 6) if i * i + 2.2 * j * j > 8], np.random.default_rng(graine).uniform(0, 6.283, 80)))
    def plaque(graine, part): b = champ(graine); b = b / b.std(); d = np.hypot(*np.gradient(b)); return np.clip((b - np.quantile(b, 1 - part)) / np.maximum(d, .02) / 1.6 + .5, 0, 1)
    clair, sombre = plaque(5, .34), plaque(9, .2); t = .5 + .5 * clair; m.fini = np.dstack([t * (1 - sombre) + .0 * sombre, np.ones_like(t)]); return m


def moellons():
    """un mur de pierre : des rangs de blocs inégaux, chacun son ton, des joints sombres et fins"""
    m = Feuille("moellons", .5); h = np.random.default_rng(1931); y = 0.; rangs = h.uniform(.26, .42, 10); rangs *= 3.2 / rangs.sum()
    for r in rangs:
        L = h.uniform(.34, .86, 8); L *= 4.4 / L.sum(); x = h.uniform(0, .5)
        for l in L:
            m.bloc(x, y, x + l, y + r, h.choice((.5, .34, .66, .82, .2), p=(.44, .2, .2, .1, .06))); m.bloc(x - .013, y, x + .013, y + r, 0); x += l
        y += r
    y = 0.
    for r in rangs: m.bloc(0, y - .015, 4.4, y + .015, 0); y += r
    return m


def bossage():
    """de gros blocs bombés, deux rangs : un creux noir entre deux, le haut de chaque bloc au clair, son bas à l'ombre"""
    m = Feuille("bossage", .5); h = np.random.default_rng(1924)
    for r in range(2):
        y = r * .625; m.bloc(0, y + .04, 2.8, y + .17, .3); m.bloc(0, y + .46, 2.8, y + .585, .86)
        for c in range(6): a = h.uniform(0, 2.8, 2); m.bloc(a[0], y + h.uniform(.14, .4), a[0] + h.uniform(.12, .4), y + .45, (.34, .7)[c % 2])
        m.bloc(0, y - .04, 2.8, y + .045, 0)
        for c in range(2): x = 1.4 * c + .7 * r; m.bloc(x - .03, y, x + .03, y + .625, 0); m.bloc(x + .03, y + .05, x + .07, y + .58, .85)
    return m


def claveaux():
    """les pierres d'un arc, toutes pareilles, debout l'une contre l'autre"""
    m = Feuille("claveaux", .6)
    for i in range(4): x = .55 * i; m.bloc(x, 0, x + .55, 1.2, (.6, .42, .74, .5)[i]); m.bloc(x - .02, 0, x + .02, 1.2, 0)
    m.bloc(0, 0, 2.2, .05, .9); m.bloc(0, 1.13, 2.2, 1.2, .1); return m


def corbeaux():
    """les petites consoles sous le trottoir du viaduc ; entre elles, le vide"""
    m = Feuille("corbeaux", .5, 0.); m.bloc(.4, .0, .8, .6, .5); m.bloc(.4, .0, .8, .16, .1); m.bloc(.4, .44, .8, .6, .8); return m


def lattes():
    """un garde-corps de bois : des lattes serrées, le jour entre deux est mince"""
    m = Feuille("lattes", .5, 0.)
    for i in range(10): x = .06 + i * .12; m.bloc(x - .04, 0, x + .04, .8, (.5, .4, .62, .5, .34)[i % 5]); m.bloc(x - .04, 0, x - .02, .8, .95)
    return m


def lames():
    """un garde-corps de lames d'acier rouillé, vues un peu de biais"""
    m = Feuille("lames", .5, 0.)
    for i in range(12): x = .05 + i * .1; m.bloc(x - .026, 0, x + .026, .8, .45); m.bloc(x - .026, 0, x - .004, .8, .9)
    return m


def ballast():
    """la voie vue de dessus : des cailloux, une traverse tous les 60 cm (le long de y)"""
    m = Feuille("ballast", .6); h = np.random.default_rng(60)
    for _ in range(420): x, y, l = h.uniform(0, 2.7), h.uniform(0, 3.6), h.uniform(.05, .1); m.bloc(x, y, x + l, y + l * .8, h.choice((.4, .8, .95)))
    for i in range(6): m.bloc(.12, .6 * i + .17, 2.58, .6 * i + .43, .1); m.bloc(.12, .6 * i + .4, 2.58, .6 * i + .44, .35)
    return m


def ecrit(nom, texte, haut):
    """un mot au milieu d'un panneau : clair sur sombre pour le stop, sombre sur clair pour les limites"""
    clair = nom == "stop"; m = Feuille(nom, .3 if clair else 1.); d = ImageDraw.Draw(m.T); f = ImageFont.truetype("C:/Windows/Fonts/arialbd.ttf", int(haut * m.h * F)); a, b, c, e = d.textbbox((0, 0), texte, font=f); T = Image.new("L", m.T.size, 0); ImageDraw.Draw(T).text(((T.width - a - c) / 2, (T.height - b - e) / 2), texte, font=f, fill=255)
    m.T.paste(255 if clair else 0, mask=T)
    m.T = m.T.transpose(Image.FLIP_TOP_BOTTOM); return m


def planche():
    P = np.zeros((H, L, 2)); P[..., 0] = .5; M = {"planches": planches(), "volet": volet(), "tuiles": tuiles("tuiles", .56, 3), "tuiles2": tuiles("tuiles2", .16, 8), "carreaux": carreaux(), "grillage": grillage(), "vitre1": vitre("vitre1", 1), "vitre2": vitre("vitre2", 2), "vitre3": vitre("vitre3", 5), "barreaux": barreaux(), "losanges": losanges(), "fils": fils(), "barbeles": barbeles(), "ecorce": ecorce(), "enduit": enduit(), "moellons": moellons(), "bossage": bossage(), "claveaux": claveaux(), "corbeaux": corbeaux(), "lattes": lattes(), "lames": lames(), "ballast": ballast(), "stop": ecrit("stop", "STOP", .29), "limite3": ecrit("limite3", "3,2 m", .33), "limite2": ecrit("limite2", "2,9 m", .33)}
    for nom, m in M.items(): x, y, l, h = MOTIFS[nom][:4]; a = getattr(m, "fini", None); a = m.rendre() if a is None else a; P[y - BORD:y + h + BORD, x - BORD:x + l + BORD] = np.pad(a, ((BORD, BORD), (BORD, BORD), (0, 0)), "wrap")
    return P


def image(P):
    """prête pour le jeu : la première ligne en bas, comme dans ce fichier"""
    a = np.clip(np.round(P * 255), 0, 255).astype("u1"); return np.dstack([a, np.zeros(a.shape[:2], "u1")])


if __name__ == "__main__":
    import sys
    P = planche(); Image.fromarray(image(P)[::-1]).save(sys.argv[1])
