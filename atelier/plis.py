"""Le relief des habits du cycliste (27/12) : une seule image pour toute la garde-robe -> coureur/plis.webp
    python atelier/plis.py [aperçu.png]
Gris moyen au repos, clair sur la crête et sombre au creux. Les pentes sont converties en lumière ici, une seule fois. Quatre bandes, chacune fait le tour de sa pièce (figurine.js, tisser, sait où chaque coin tombe) :
    0 à 255    le buste    un tour (88 cm) x 68 cm, le milieu du dos au centre
    256 à 351  la manche   gauche, gauche, droite, droite ; 35 cm x 30 cm, le dehors du bras au centre (en double : une manche finit sur son propre début)
    352 à 479  la cuisse   pareil ; 52 cm x 54 cm
    480 à 511  les cheveux, en mèches qui descendent du sommet du crâne
Les plis suivent un cycliste penché : des aisselles vers le milieu du dos, couchés à la taille, serrés à l'aine et sous la fesse. Rien de plus fin que 5 mm : à la distance du jeu, un point en vaut 3."""
import sys
from pathlib import Path

import numpy as np
from PIL import Image

ICI = Path(__file__).resolve().parents[1]
RB, RM, RC, PENTE = .14, .056, .082, 1.6   # les rayons du buste, de la manche et de la cuisse ; l'étendue des pentes gardées
lis = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))   # noqa: E731


def bruit(x, y, g):
    """un hasard doux, de 0 à 1"""
    i, j = np.floor(x).astype(int), np.floor(y).astype(int); f, h = x - i, y - j; f, h = f * f * (3 - 2 * f), h * h * (3 - 2 * h); T = np.random.RandomState(g).rand(64, 64); v = lambda a, b: T[(j + b) % 64, (i + a) % 64]   # noqa: E731
    return (v(0, 0) * (1 - f) + v(1, 0) * f) * (1 - h) + (v(0, 1) * (1 - f) + v(1, 1) * f) * h


class Toile:
    """un tissu mis à plat : u en travers (il fait le tour), v en long, en mètres"""
    def __init__(s, l, h, rayon, v0, v1, graine):
        s.per = 2 * np.pi * rayon; s.q = s.per / 2; s.pu, s.pv = s.per / l, (v1 - v0) / h; s.A = np.zeros((h, l)); s.h = np.random.RandomState(graine); s.g = graine
        s.U, s.V = np.meshgrid(-s.q + (np.arange(l) + .5) * s.pu, v0 + (np.arange(h) + .5) * s.pv)

    def j(s, k):
        return (s.h.rand() - .5) * k

    def pli(s, a, m, b, w, h, debut=.12, fin=.55, droit=False):
        """une courbe (départ, milieu tiré, arrivée), sa largeur, sa hauteur : un flanc raide, l'autre doux, un creux de chaque côté"""
        t = np.linspace(0, 1, 15)[:, None]; L = (1 - t) ** 2 * np.array(a) + 2 * t * (1 - t) * np.array(m) + t * t * np.array(b); k = .15 if droit else 1
        x0 = s.U + k * ((bruit(s.U * 22 + 3, s.V * 22 + 9, s.g) - .5) * .016); y = s.V + k * ((bruit(s.U * 22 + 40, s.V * 22, s.g) - .5) * .016)
        for tour in (-s.per, 0, s.per):   # un pli passe d'un bord à l'autre
            x = x0 + tour
            if x.min() > L[:, 0].max() + .06 or x.max() < L[:, 0].min() - .06:
                continue
            D, S, G = np.full(x.shape, 1e9), np.zeros(x.shape), np.ones(x.shape)
            for i in range(14):
                e = L[i + 1] - L[i]; q = np.clip(((x - L[i, 0]) * e[0] + (y - L[i, 1]) * e[1]) / (e @ e), 0, 1); dx, dy = x - L[i, 0] - e[0] * q, y - L[i, 1] - e[1] * q; d = dx * dx + dy * dy; ici = d < D
                D = np.where(ici, d, D); S = np.where(ici, (i + q) / 14, S); G = np.where(ici, np.where(e[0] * dy - e[1] * dx < 0, -1, 1), G)
            z = np.sqrt(D) * G / (w * (.55 + .45 * np.sin(np.pi * np.minimum(1, S * 1.1 + .05)))); p = np.exp(-z * z * np.where(z < 0, 2.6, .9))
            s.A += h * lis(0, debut, S) * (1 - lis(fin, 1, S)) * (p - .42 * np.exp(-(z + 1.55) ** 2 * 1.5) - .22 * np.exp(-(z - 2.6) ** 2 * .8))
        return s

    def bosse(s, u, v, ru, rv, h):
        s.A += h * np.exp(-((s.U - u) / ru) ** 2 - ((s.V - v) / rv) ** 2); return s

    def fin(s):
        """pente en travers, pente en long, creux"""
        def flou(a, r, axe):
            n = a.shape[axe]; r = max(1, r); i = np.arange(-r, r + 1); return np.mean([np.roll(a, k, 1) if axe else a[np.clip(np.arange(n) + k, 0, n - 1)] for k in i], 0)
        F = s.A
        for _ in range(2):
            F = flou(flou(F, round(.011 / s.pu), 1), round(.011 / s.pv), 0)
        du = (np.roll(s.A, -1, 1) - np.roll(s.A, 1, 1)) / (2 * s.pu); dv = np.gradient(s.A, s.pv, axis=0)
        return np.dstack([.5 + du / PENTE, .5 + dv / PENTE, np.clip((F - s.A) / .004, 0, 1)])


def buste():
    T = Toile(512, 256, RB, .86, 1.54, 11); R = T.q; j = T.j
    T.bosse(0, 1.27, .020, .17, -.0042)   # la gouttière du dos, les omoplates, les reins
    for s in (1, -1):
        T.bosse(s * .085, 1.355, .062, .075, .0046).bosse(s * .055, 1.16, .038, .10, .0024).bosse(s * .066, .905, .048, .050, .0060)
        # des aisselles vers le milieu du dos, en éventail
        T.pli((s * (.232 + j(.01)), 1.345), (s * .165, 1.315 + j(.02)), (s * (.075 + j(.02)), 1.235 + j(.02)), .0125, .0046 + j(.0008))
        T.pli((s * .240, 1.312 + j(.01)), (s * .185, 1.262), (s * (.095 + j(.03)), 1.165 + j(.02)), .0115, .0042 + j(.0008))
        T.pli((s * .243, 1.268), (s * .205, 1.205 + j(.02)), (s * (.135 + j(.02)), 1.118), .0110, .0034)
        T.pli((s * .222, 1.375), (s * .160, 1.378), (s * .100, 1.345 + j(.02)), .0100, .0026)
        # la taille : des plis couchés, qui se tassent sur les côtés
        T.pli((s * .250, 1.098 + j(.01)), (s * .175, 1.075), (s * (.060 + j(.03)), 1.098 + j(.01)), .0100, .0038)
        T.pli((s * .262, 1.066 + j(.008)), (s * .190, 1.048), (s * (.100 + j(.03)), 1.062), .0090, .0030)
        T.pli((s * .270, 1.132), (s * .215, 1.118), (s * .150, 1.132 + j(.01)), .0095, .0028)
        # devant : l'aisselle, la poitrine, le ventre
        T.pli((s * .262, 1.335), (s * .320, 1.318 + j(.02)), (s * (.385 + j(.02)), 1.352), .0110, .0036)
        T.pli((s * .258, 1.300), (s * .310, 1.255), (s * (.365 + j(.02)), 1.215), .0110, .0034)
        T.pli((s * .256, 1.255), (s * .300, 1.195), (s * .350, 1.150 + j(.02)), .0100, .0028)
        T.pli((s * .275, 1.085), (s * .340, 1.066), (s * (R - .015), 1.088 + j(.01)), .0095, .0034)
    T.pli((0, .930), (0, .90), (0, .865), .0090, -.0030, .25, .95, True)
    T.A += (bruit(T.U * 30, T.V * 46, 5) - .5) * .0016
    return T.fin()


def manche(k):
    T = Toile(128, 96, RM, -.10, .20, 31 + k); q = T.q; j = T.j
    T.pli((q, .040), (.105, .062), (.030, .050 + j(.02)), .0100, .0038).pli((q, .068), (.110, .092), (.040, .098 + j(.01)), .0095, .0036).pli((-q, .044), (-.110, .070), (-.035, .066 + j(.02)), .0100, .0040)
    T.pli((-q, .075), (-.105, .100), (-.045, .112), .0090, .0032).pli((-.02, .085 + j(.02)), (.02, .098), (.06, .090), .0090, .0020).pli((-.06, .030), (-.02, .045), (.03, .036), .011, .0016)
    T.A += (bruit(T.U * 30 + 5, T.V * 40 + k, 7) - .5) * .0014
    return T.fin()


def cuisse(k):
    T = Toile(128, 128, RC, -.12, .42, 77 + k); q = T.q; j = T.j
    T.pli((-q, .055), (-.17, .078 + j(.01)), (-.075, .062), .0115, .0044).pli((-q, .085), (-.18, .108), (-.105, .098 + j(.02)), .0105, .0034).pli((-.235, .125), (-.185, .140), (-.13, .128), .0105, .0022)   # sous la fesse
    T.pli((q, .030), (.17, .050), (.070, .010 + j(.01)), .0110, .0044).pli((q, .062), (.18, .088), (.090, .058), .0105, .0036).pli((q, .098), (.19, .120), (.125, .100 + j(.01)), .0095, .0026)   # l'aine
    T.pli((-.09, .205 + j(.02)), (-.15, .215), (-.21, .200), .0120, .0016).pli((.20, .225), (.14, .236), (.07, .222 + j(.02)), .0120, .0016)
    T.A += (bruit(T.U * 24 + 2, T.V * 34 + k, 9) - .5) * .0012
    return T.fin()


def cheveux():
    """des mèches de deux largeurs ; leur largeur change à peine en descendant, elles se croisent un peu"""
    h, l = 32, 512; g = np.random.RandomState(3); L = np.zeros((h, l))
    for n, f in ((64, .6), (170, .4)):
        a, b = g.rand(n), g.rand(n); x = np.arange(l) / l * n
        for i in range(h):
            t = i / h; c = a * (1 - t) + b * t; y = (x + 1.2 * np.sin(t * 2.2)) % n; q = np.floor(y).astype(int); e = y - q; e = e * e * (3 - 2 * e); L[i] += f * (c[q] * (1 - e) + c[(q + 1) % n] * e)
    d = (np.roll(L, -1, 1) - np.roll(L, 1, 1)) * 1.1
    return np.dstack([.5 + d / PENTE, np.full(L.shape, .5), np.clip(1.15 - 1.3 * L, 0, 1)])


def peinture(relief):
    """Les petites pentes suivent le vêtement. Sur le dos, quelques plis larges et effilés restent lisibles de loin."""
    ton = (relief[..., 1] - .5) * .85 - relief[..., 2] * .38
    ton[480:] += (relief[480:, :, 0] - .5) * .4
    y, x = np.mgrid[:256, :512]
    dos = ton[:256]
    dos *= .42 + .58 * lis(110, 150, abs(x - 256))

    def trait(a, b, largeur, courbe, force, flou=2):
        t = (x - a[0]) / (b[0] - a[0])
        milieu = a[1] + t * (b[1] - a[1]) + courbe * 4 * t * (1 - t)
        rayon = largeur * np.maximum(0, np.minimum(t * 3, (1 - t) * 1.5))
        dos[:] += force * lis(0, flou, rayon - abs(y - milieu))

    # Les deux côtés du maillot se tendent différemment entre la taille et les omoplates.
    # (30/12, Kiki : « attention aux deux taches ») : de vrais plis, minces, qui partent des hanches et se perdent ; plus de grandes amandes foncées.
    for a, b, l, c, f in (((136, 40), (236, 56), 4, 5, -.13), ((132, 52), (222, 74), 4.5, 6, -.13), ((140, 68), (206, 88), 3.5, 3, -.09), ((376, 38), (286, 50), 4, -3, -.12), ((382, 56), (276, 72), 4.5, 5, -.13), ((374, 74), (312, 92), 3.5, 2, -.09)):
        trait(a, b, l, c, f, 4)
        trait((a[0], a[1] + 6), (b[0], b[1] + 5), l * .7, c, -f * .45, 4)
    for cote in (-1, 1):
        trait((256 + cote * 129, 188), (256 + cote * 50, 165), 8, 7, -.16)
        trait((256 + cote * 118, 195), (256 + cote * 54, 177), 5, 5, .11)
    return np.clip(.5 + ton, .24, .65)


def main():
    I = np.vstack([buste(), np.hstack([manche(k) for k in (0, 0, 1, 1)]), np.hstack([cuisse(k) for k in (0, 0, 1, 1)]), cheveux()]); assert I.shape == (512, 512, 3), I.shape
    gris = peinture(I)
    im = Image.fromarray((gris * 255 + .5).astype(np.uint8))
    f = ICI / "coureur" / "plis.webp"
    im.save(f, quality=92, method=6)
    print(f"{f.name} : {f.stat().st_size} octets")
    if len(sys.argv) > 1:
        im.transpose(Image.Transpose.FLIP_TOP_BOTTOM).save(sys.argv[1])


if __name__ == "__main__":
    main()
