"""L'herbe du petit col et de la voie verte, dessinée par ce fichier (27/12) ; avant, elle venait de dessins.png et de vieilles images : de grosses lames, toutes coupées droit au pied.
Règle : une touffe part d'un pied étroit et arrondi, puis s'ouvre en éventail ; le sol ne coupe donc jamais qu'un petit bout. Trois tons, comme planche.py : 0 sombre, 1/2 moyen, 1 clair.
    python atelier/herbes.py              écrit niveau/touffes.webp, les petites touffes devant la roue (puis atelier/ambiances.py neige : les mêmes sous la neige)
    python atelier/herbes.py image.png    les regarder"""
import numpy as np
from PIL import Image
from scipy import ndimage
from relief import lisse
from voie_dessins import Toile

VERT, SEC = ((74, 99, 64), (103, 130, 73), (148, 168, 90)), ((104, 113, 62), (139, 143, 76), (182, 178, 102)); BLANC, JAUNE = (*VERT[:2], (250, 240, 214)), (*VERT[:2], (250, 214, 132))


def touffe(t, n, x, pied, l0, l1, w, ouvert, courbe, bas=3., tons=(0., .5, .5, 1.)):
    """n brins, du fond vers l'avant : au fond les plus longs, sombres ; devant les plus courts, clairs. Sur les côtés ils partent d'un peu plus haut et retombent"""
    g = t.g
    for i in range(n):
        f = i / max(1, n - 1); u = np.clip(2 * ((i * .61803 + .13) % 1) - 1 + g.uniform(-.12, .12), -1, 1); l = (l1 + (l0 - l1) * f ** 1.3) * (1 - .3 * u * u) * g.uniform(.82, 1.1); j = min(len(tons) - 1, int(f * len(tons) + g.uniform(-.7, .7) * (f > .1))) if f else 0
        t.feuille(x + u * pied, bas + pied * .42 * u * u + g.uniform(0, 3), np.pi / 2 - u * ouvert + g.uniform(-.1, .1), l, w * g.uniform(.75, 1.2), tons[max(0, j)], -u * courbe * g.uniform(.5, 1.25))


def ronde(t, x, y, r, plat=.78):
    """une petite fleur vue de loin : ronde, à peine festonnée"""
    a = np.arange(14) * np.pi / 7 + t.g.uniform(0, 6); q = r * (.95 + .07 * np.cos(7 * a)); t.poly(np.c_[x + q * np.cos(a), y + q * plat * np.sin(a)], 1.)


def epi(t, x, u, h, l=15.):
    """une tige et son épi, qui penche"""
    C = t.tige([(x, 6), (x + u * h * .2, h * .5), (x + u * h * .56, h * .92)], 1.5, 1., .5); d = C[-1] - C[-4]; a = np.arctan2(d[1], d[0])
    for j in range(6): [t.feuille(*(C[-1] - d * .55 * j), a + c * .34, l * (.75 + .08 * j), l * .33, 1. if c < 0 or j % 3 == 0 else .5) for c in (-1, 1)]


def herbe(g): t = Toile(256, 184, g); touffe(t, 62, 128, 30, 62, 172, 8., .92, .62); return t


def haute(g):
    t = Toile(256, 204, g); touffe(t, 58, 128, 24, 70, 178, 6.6, .66, .6)
    for u in np.linspace(-1, 1, 9) + t.g.uniform(-.1, .1, 9): epi(t, 128 + u * 16, u, t.g.uniform(136, 190) * (1 - .24 * u * u), 13.)
    return t


def fleurs(g):
    t = Toile(256, 184, g); touffe(t, 54, 128, 32, 46, 128, 7., 1., .6, tons=(0., .5, .5)); F = []
    while len(F) < 17:
        u, v = t.g.uniform(-1, 1), t.g.uniform(.5, 1.); x, h = 128 + 98 * u, 168 * v * (1 - .34 * u * u)
        if all(np.hypot(x - a, h - b) > 19 for a, b in F): F.append((x, h))
    for x, h in sorted(F, key=lambda q: -q[1]): t.tige([(128 + (x - 128) * .2, 5), (128 + (x - 128) * .62, h * .55), (x, h)], 1.3, 1., .5); ronde(t, x, h, t.g.uniform(5.6, 7.8))
    return t


def basse(g):
    """trois petites touffes serrées, jamais à la même hauteur"""
    t = Toile(256, 174, g); [touffe(t, n, x, p, l0, l1, 7.4, .98, .7, b) for n, x, p, l0, l1, b in ((38, 172, 24, 44, 118, 20.), (40, 78, 24, 46, 126, 15.), (46, 126, 27, 38, 108, 3.))]; return t


def fougere(g):
    """des frondes qui s'ouvrent en couronne et retombent, leurs folioles de chaque côté : trois rangs, le fond sombre, le devant clair et plus court"""
    t = Toile(256, 160, g)
    for ton, l, R in ((0., 116, (-.34, .4, -.8, .84, .04)), (.5, 108, (-.56, .6, -1., 1., -.14, .2)), (1., 80, (-.3, .36, -.86, .8))):
        for u in R:
            k = l * t.g.uniform(.92, 1.06); q = np.linspace(0, 1, 19); C = np.c_[128 + u * 8 + u * k * q ** 1.15, 4 + k * (1.12 - .62 * abs(u)) * (1 - ((q - .74) / .74) ** 2)]; d = np.gradient(C, axis=0); t.tige(C[::3], 1.5, .8, 0. if ton < 1 else .5)
            for j in range(3, 19): a = np.arctan2(d[j, 1], d[j, 0]); m = 21 * l / 108 * np.sin(np.pi * (.1 + .86 * q[j])) ** .85; [t.feuille(*C[j], a + c * 1.1, m, 5.2, ton, -c * .35) for c in (-1, 1)]
    return t


def case(t, l=256, h=256):
    """le dessin, mis à la taille de sa case ; un point vide tout autour"""
    a = t.image(); a = np.dstack([np.asarray(Image.fromarray(a[..., k].astype("f4")).resize((l, h), Image.BICUBIC)) for k in (0, 1)]); a = np.clip(a, 0, 1); a[[0, -1], :, 1] = 0; a[:, [0, -1], 1] = 0; return a


def planche_herbes(): return {"herbe": case(herbe(11)), "haute": case(haute(23)), "fleurs": case(fleurs(31)), "basse": case(basse(43)), "fougere": case(fougere(57))}


def petites():
    """touffes.webp : huit petites plantes en couleurs, la première ligne en haut : herbe (2), herbe sèche (2), puis herbe rase, herbe sèche rase, fleurs blanches, fleurs jaunes"""
    def brins(g, n, pied, l0, l1, w=5.4, ouvert=.95, epis=0):
        t = Toile(256, 160, g); touffe(t, n, 128, pied, l0, l1, w, ouvert, .7)
        for u in np.linspace(-1, 1, epis) + t.g.uniform(-.1, .1, epis): epi(t, 128 + u * 14, u, t.g.uniform(104, 146) * (1 - .24 * u * u), 11.)
        return t
    def rase(g): t = Toile(256, 160, g); [touffe(t, n, x, 20, 26, 74, 5.4, 1.05, .7, b) for n, x, b in ((26, 186, 14.), (26, 66, 12.), (34, 126, 3.))]; return t
    def fleuries(g, n, r, plat):
        t = Toile(256, 160, g); touffe(t, 40, 128, 24, 34, 92, 5.2, 1.02, .7, tons=(0., .5, .5)); F = []
        while len(F) < n:
            u, v = t.g.uniform(-1, 1), t.g.uniform(.42, 1.); x, h = 128 + 92 * u, 138 * v * (1 - .36 * u * u)
            if all(np.hypot(x - a, h - b) > r * 2.4 for a, b in F): F.append((x, h))
        for x, h in sorted(F, key=lambda q: -q[1]): t.tige([(128 + (x - 128) * .2, 5), (128 + (x - 128) * .62, h * .55), (x, h)], 1.2, .9, .5); ronde(t, x, h, r * t.g.uniform(.85, 1.15), plat)
        return t
    P = np.zeros((512, 1024, 4)); L = ((brins(3, 44, 20, 40, 132), VERT), (brins(5, 54, 26, 36, 112, 5., 1.1), VERT), (brins(7, 48, 20, 44, 128, 4.8, .85), SEC), (brins(9, 40, 18, 36, 104, 4.8, .8, 7), SEC), (rase(13), VERT), (rase(17), SEC), (fleuries(19, 11, 7.2, .76), BLANC), (fleuries(29, 13, 5.8, .8), JAUNE))
    for i, (t, c) in enumerate(L):
        a = case(t); q, k, c = a[..., :1], a[..., 1], np.array(c, float) / 255; w = .1; c = c[0] + (c[1] - c[0]) * lisse(.25 - w, .25 + w, q) + (c[2] - c[1]) * lisse(.75 - w, .75 + w, q); j = ndimage.distance_transform_edt(k < .5, return_distances=False, return_indices=True); y, x = i // 4 * 256, i % 4 * 256; P[y:y + 256, x:x + 256] = np.dstack([c[tuple(j)], k])
    return np.clip(np.round(P * 255), 0, 255).astype("u1")


if __name__ == "__main__":
    import sys
    from pathlib import Path
    P = petites()
    if len(sys.argv) < 2: f = Path(__file__).resolve().parent.parent / "niveau" / "touffes.webp"; Image.fromarray(P).save(f, quality=92, method=6, exact=True); print(f.name, f.stat().st_size // 1024, "Ko")
    else:
        import planche
        H = planche_herbes(); im = Image.new("RGB", (1280, 768), (122, 146, 84))
        for i, (nom, a) in enumerate(H.items()):
            c = np.array(planche.PALETTE[planche.DESSINS[nom][6] * 3:][:3]); r = a[..., :1]; im.paste(Image.fromarray((np.where(r < .25, c[0], np.where(r < .75, c[1], c[2])) * 255).astype("u1")), (i * 256, 0), Image.fromarray(((a[..., 1] > .46) * 255).astype("u1")))
        b = Image.fromarray(P); im.paste(b.convert("RGB"), (0, 256), b.getchannel("A").point(lambda v: 255 * (v > 127))); im.save(sys.argv[1])
