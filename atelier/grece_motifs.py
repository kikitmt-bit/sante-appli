"""Les dessins fins des maisons de l'île (niveau-grece/facades.webp) : portes, fenêtres, volets, pierres, chaume, marches, drapeau. Même principe que motifs.py : rouge = lequel des trois tons, vert = la découpe.
    python atelier/grece_motifs.py image.png : la planche, à regarder"""
import numpy as np
from PIL import Image, ImageDraw, ImageFont
import motifs
from motifs import Feuille, BORD, F, L, H

# nom : (largeur, hauteur en mètres, points par mètre, se répète ?)
TAILLES = {"garage": (2.2, 2.3, 104, 0), "porte2": (1.3, 2.2, 112, 0), "vitree": (1.3, 2.2, 112, 0), "marches": (.8, 2.56, 100, 1), "eau": (4., 4., 60, 1), "pierre": (4., 3., 80, 1), "porte": (1., 2.1, 112, 0), "chaume": (2., 2., 96, 1), "roseau": (1.6, 1.6, 100, 1), "volet": (.5, 1.1, 124, 0), "fenetre": (.9, 1.1, 124, 0), "volets": (1., 1.1, 124, 0),
           "blocs": (4.8, 1.6, 80, 1), "bois": (1.2, 1.2, 104, 1), "balustre": (1.2, .9, 124, 1), "drapeau": (1.5, 1., 108, 0), "rayures": (.96, .96, 100, 1), "lunette": (1.3, .65, 112, 0), "portillon": (1., 1., 108, 0), "taverne": (2.4, .5, 112, 0), "oia": (1.2, .6, 124, 0), "cafe": (1.6, .5, 112, 0), "petite": (.6, .6, 120, 0), "colombes": (2.4, 1.8, 88, 1), "galets": (2.6, 1.4, 100, 0), "lanterne": (.18, .27, 420, 0), "roche": (1.8, .96, 112, 1)}
MOTIFS = {}
def ranger():
    x = y = 2 + BORD; rang = 0
    for nom, (l, h, k, _) in sorted(TAILLES.items(), key=lambda t: -t[1][1] * t[1][2]):
        a, b = round(l * k), round(h * k)
        if x + a + BORD > L: x = 2 + BORD; y += rang + 2 * BORD; rang = 0
        MOTIFS[nom] = (x, y, a, b, l, h); x += a + 2 * BORD; rang = max(rang, b)
    assert y + rang + BORD <= H, "la planche est pleine"
ranger(); motifs.MOTIFS = MOTIFS   # batiment.py et motifs.place lisent cette planche-ci


def cadre(m, x0, y0, x1, y1, e=.012, creux=0.):
    """un panneau en creux : l'ombre en haut et à gauche, un filet clair en bas et à droite"""
    m.bloc(x0, y0, x1, y1, creux); m.bloc(x0 + e, y0, x1, y1 - e, 1.); m.bloc(x0 + e, y0 + e, x1 - e, y1 - e, .5)


def porte():
    m = Feuille("porte")
    for i in range(6): x = i / 5; m.bloc(x - .008, 0, x + .008, 2.1, 0); m.bloc(x + .012, 0, x + .026, 2.1, 1)
    for y in (.28, 1.62): m.bloc(.03, y - .02, .97, y + .13, 0); m.bloc(.03, y, .97, y + .13, .5); m.bloc(.03, y + .112, .97, y + .13, 1)
    m.bloc(0, 0, .03, 2.1, .5); m.bloc(.97, 0, 1, 2.1, .5); m.bloc(.82, .98, .87, 1.12, 0); m.bloc(.80, 1.04, .90, 1.07, 0); m.bloc(0, 0, 1, .03, 0); return m


def porte2():
    m = Feuille("porte2")
    for a in (0, .65):
        for y0, y1 in ((.12, .62), (.72, 1.42), (1.52, 2.06)): cadre(m, a + .09, y0, a + .56, y1, .02); cadre(m, a + .16, y0 + .08, a + .49, y1 - .08, .012)
    m.bloc(.638, 0, .662, 2.2, 0); m.bloc(.664, 0, .68, 2.2, 1); m.bloc(.70, 1.0, .74, 1.12, 0); m.bloc(0, 0, 1.3, .03, 0); return m


def vitree():
    """dans un dessin vitré, le premier ton est celui des vitres, et d'elles seules : la nuit, il s'allume, et une rainure dessinée avec lui brillerait aussi ; elle prend un ton entre les deux (DOUX)"""
    m = Feuille("vitree"); DOUX = .34
    for a in (0, .65):
        for y0, y1 in ((.60, 1.06), (1.12, 1.58), (1.64, 2.1)):
            m.bloc(a + .10, y0, a + .55, y1, 0); d = .10 * (y0 > 1.1); m.poly([(a + .16 + d, y0), (a + .26 + d, y0), (a + .46 + d * .4, y1), (a + .36 + d * .4, y1)], .5 if a else 0)
        cadre(m, a + .10, .10, a + .55, .50, .018, DOUX)
    m.bloc(.64, 0, .66, 2.2, DOUX); m.bloc(.662, 0, .676, 2.2, 1); return m


def fenetre():
    m = Feuille("fenetre"); m.bloc(.07, .07, .83, 1.03, 0)
    m.poly([(.14, .07), (.30, .07), (.62, 1.03), (.46, 1.03)], .15)   # le reflet : assez loin du seuil du jeu (un quart), sinon il se mouchette de près
    for x0, y0, x1, y1 in ((.425, 0, .475, 1.1), (0, .66, .9, .705)): m.bloc(x0, y0, x1, y1, .5); m.bloc(x0, y1 - .014, x1, y1, 1) if y1 < 1 else m.bloc(x1 - .014, y0, x1, y1, 1)
    return m


def petite():
    m = Feuille("petite"); m.bloc(.06, .06, .54, .54, 0); m.bloc(.28, 0, .32, .6, .5); m.bloc(.306, 0, .32, .6, 1); m.bloc(0, .28, .6, .32, .5); return m


def persiennes(m, x0, x1, y0=.09, y1=1.01, n=13):
    m.bloc(x0, y0, x1, y1, 0); p = (y1 - y0) / n
    for i in range(n): m.bloc(x0, y0 + i * p + .012, x1, y0 + i * p + p * .80, .5); m.bloc(x0, y0 + i * p + p * .62, x1, y0 + i * p + p * .80, 1)


def volet(): m = Feuille("volet"); persiennes(m, .06, .44, .09, .52, 7); persiennes(m, .06, .44, .60, 1.02, 7); m.bloc(0, 0, .014, 1.1, 0); m.bloc(.486, 0, .5, 1.1, 1); return m
def volets(): m = Feuille("volets"); [persiennes(m, a + .06, a + .44, *c, 7) for a in (0, .5) for c in ((.09, .52), (.60, 1.02))]; m.bloc(.49, 0, .51, 1.1, 0); m.bloc(.512, 0, .524, 1.1, 1); return m


def lunette():
    m = Feuille("lunette", 0.); c = np.array([.65, 0])
    for i in range(7): a = np.pi * i / 6; d = np.array([np.cos(a), np.sin(a)]); n = np.array([-d[1], d[0]]) * .02; m.poly([c - n, c + d * .7 - n, c + d * .7 + n, c + n], .5)
    t = np.linspace(0, np.pi, 24)
    for r0, r1 in ((.0, .17), (.36, .41), (.6, .72)): m.poly([*np.c_[.65 + r1 * np.cos(t), r1 * np.sin(t)], *np.c_[.65 + r0 * np.cos(t[::-1]), r0 * np.sin(t[::-1])]], .5)
    m.bloc(0, 0, 1.3, .035, .5); return m


def garage():
    """les grandes portes des remises à bateaux"""
    m = Feuille("garage")
    for i in range(12): x = i * .2; m.bloc(x - .010, 0, x + .010, 2.3, 0); m.bloc(x + .014, 0, x + .032, 2.3, 1)
    for a in (0, 1.1):
        for y in (.30, 1.80): m.bloc(a + .05, y - .024, a + 1.05, y + .15, 0); m.bloc(a + .05, y, a + 1.05, y + .15, .5); m.bloc(a + .05, y + .128, a + 1.05, y + .15, 1)
        m.poly([(a + .06, .45), (a + .20, .45), (a + 1.04, 1.8), (a + .90, 1.8)], .5); m.poly([(a + .20, .45), (a + .225, .45), (a + 1.065, 1.8), (a + 1.04, 1.8)], 0)
    m.bloc(1.085, 0, 1.115, 2.3, 0); m.bloc(0, 0, 2.2, .04, 0); m.bloc(1.17, 1.0, 1.22, 1.16, 0); return m


def pierre():
    """un mur de pierres sèches : des blocs inégaux, à peu près en rangs, leurs joints sombres"""
    m = Feuille("pierre", 0.); h = np.random.default_rng(77); y = 0.; rangs = h.uniform(.20, .36, 11); rangs *= 3. / rangs.sum()
    for r in rangs:
        l = h.uniform(.24, .62, 10); l *= 4. / l.sum(); x = h.uniform(0, .5)
        for a in l:
            e = .018; j = lambda k: h.uniform(-k, k); b = min(.05, r * .2); P = [(x + e + b, y + e + j(.01)), (x + a - e - b, y + e + j(.01)), (x + a - e + j(.012), y + e + b), (x + a - e + j(.012), y + r - e - b), (x + a - e - b, y + r - e + j(.01)), (x + e + b, y + r - e + j(.01)), (x + e + j(.012), y + r - e - b), (x + e + j(.012), y + e + b)]
            t = h.choice((.5, .36, .64)); m.poly(P, t); c = np.array(P).mean(0); m.poly([c + (np.array(p) - c) * [.92, .92] + [0, .02 * (p[1] > c[1])] for p in P if p[1] > c[1] - .01], min(1., t + .30)); m.poly([c + (np.array(p) - c) * [.92, .5] for p in P], t); x += a
        y += r
    return m


def blocs():
    """le quai : de grands blocs taillés"""
    m = Feuille("blocs", 0.); h = np.random.default_rng(12)
    for r in range(4):
        x = .6 * (r % 2) + .1
        for l in (1.3, 1.0, 1.4, 1.1): t = h.choice((.5, .4, .62)); m.bloc(x + .014, r * .4 + .014, x + l - .014, r * .4 + .386, t); m.bloc(x + .014, r * .4 + .335, x + l - .014, r * .4 + .386, 1.); x += l
    return m


def marches():
    """un escalier vu d'un peu loin : le dessus au clair, la contremarche à l'ombre, le nez blanc"""
    m = Feuille("marches", .5)
    for i in range(8): y = i * .32; m.bloc(0, y, .8, y + .11, 0); m.bloc(0, y + .11, .8, y + .17, 1)
    return m


def chaume():
    m = Feuille("chaume", .5); h = np.random.default_rng(9)
    for _ in range(420): x, y, l = h.uniform(0, 2), h.uniform(0, 2), h.uniform(.2, .6); d = h.normal(0, .03); m.poly([(x, y), (x + .022, y), (x + d + .012, y + l), (x + d, y + l)], h.choice((0, 1, .5), p=(.42, .38, .2)))
    return m


def roseau():
    """les cannes d'une tonnelle : serrées, le jour passe entre deux"""
    m = Feuille("roseau", .5, 0.); h = np.random.default_rng(4)
    for i in range(20): x = i * .08 + h.uniform(-.008, .008); m.bloc(x, 0, x + .062, 1.6, h.choice((.5, .3, .62))); m.bloc(x + .012, 0, x + .026, 1.6, 1.)
    for y in (.2, 1.): m.bloc(0, y - .02, 1.6, y + .02, 0)
    return m


def balustre():
    m = Feuille("balustre", .5, 0.); m.bloc(0, .84, 1.2, .9, .5); m.bloc(0, .06, 1.2, .10, .5)
    for i in range(10): x = .06 + i * .12; m.bloc(x - .011, .06, x + .011, .86, .5)
    return m


def eau():
    """le fond d'un bassin : les mailles claires que fait le soleil"""
    m = Feuille("eau"); n = m.l; h = np.random.default_rng(31); g = 9; P = np.array([((i + h.uniform(.1, .9)) / g, (j + h.uniform(.1, .9)) / g) for j in range(g) for i in range(g)]); X, Y = np.meshgrid((np.arange(n) + .5) / n, (np.arange(m.h) + .5) / m.h); X, Y = X + .012 * np.sin(Y * 6.283 * 3 + 1) + .008 * np.sin(Y * 6.283 * 7), Y + .012 * np.sin(X * 6.283 * 2 + 2) + .008 * np.sin(X * 6.283 * 6)
    D = np.sort(np.stack([np.hypot((X - x + .5) % 1 - .5, (Y - y + .5) % 1 - .5) for x, y in P]), 0); b = (D[1] - D[0]) * 4; m.fini = np.dstack([np.clip(1 - (b - .02) / .16, 0, 1) * .75 + .25, np.ones_like(b)]); return m


def bois():
    m = Feuille("bois", .5); h = np.random.default_rng(2)
    for i in range(8): x = i * .15; m.bloc(x, 0, x + .15, 1.2, h.choice((.5, .38, .6))); m.bloc(x - .008, 0, x + .008, 1.2, 0); m.bloc(x + .012, 0, x + .024, 1.2, 1); y = h.uniform(0, 1.2); m.bloc(x, y, x + .15, y + .012, 0)
    return m


def colombes():
    """le haut d'un pigeonnier : des triangles, des losanges et des soleils découpés dans le mur blanc"""
    m = Feuille("colombes", 1.); tri = lambda x, y, l, h: m.poly([(x, y), (x + l, y), (x + l / 2, y + h)], 0.)
    for i in range(6): tri(i * .4 + .03, .06, .34, .30); m.poly([(i * .4 + .2, .06 + .17), (i * .4 + .13, .06 + .03), (i * .4 + .27, .06 + .03)], .55)
    for i in range(4):
        x = i * .6 + .3; m.poly([(x, .46), (x + .24, .72), (x, .98), (x - .24, .72)], 0.); m.poly([(x, .58), (x + .13, .72), (x, .86), (x - .13, .72)], 1.)
        for c in (-1, 1): m.poly([(x + c * .30, .46), (x + c * .30, .66), (x + c * .11, .46)], .0); m.poly([(x + c * .30, .98), (x + c * .30, .78), (x + c * .11, .98)], .0)
    for i in range(6): tri(i * .4 + .03, 1.09, .34, .26)
    for i in range(12): m.bloc(i * .2 + .04, 1.46, i * .2 + .16, 1.66, 0.)
    return m


def drapeau():
    """neuf bandes bleues et blanches, la croix blanche en haut du côté du mât"""
    m = Feuille("drapeau", .5)
    for i in (1, 3, 5, 7): m.bloc(0, i / 9, 1.5, (i + 1) / 9, 1)
    m.bloc(0, 4 / 9, 5 / 9, 1, .5); m.bloc(2 / 9, 4 / 9, 3 / 9, 1, 1); m.bloc(0, 6 / 9, 5 / 9, 7 / 9, 1); return m


def galets():
    """un huitième d'une mosaïque de galets, déroulé : en largeur, du milieu au bord ; en hauteur, un huitième de tour. Un soleil à huit branches, une moitié sombre et l'autre sable, deux filets, une ronde de vagues"""
    m = Feuille("galets"); k = 6; X, T = np.meshgrid((np.arange(m.l * k) + .5) / m.l / k * 2.6, (np.arange(m.h * k) + .5) / m.h / k); a = (T - .5) * np.pi / 4; x, y = X * np.cos(a), X * np.sin(a); f = lambda q: q - np.floor(q)
    rang = np.floor(X / .13); tour = np.maximum(1, np.round((rang + .5) * .13 * np.pi / 4 / .15)); I = np.where((f(X / .13) < .16) | (f(T * tour + .5 * (rang % 2)) < .15), .5, 1.)   # les galets blancs, leurs joints sable
    def branche(I, a, bout, large, r): x, y = X * np.cos(a), np.abs(X * np.sin(a)); bx, by = r * np.cos(large), r * np.sin(large); d = np.where(x < bx, y < x * np.tan(large), y < by * (bout - x) / (bout - bx)) & (x < bout); return np.where(d, np.where(a > 0, 0., .5), I)
    I = branche(I, np.where(T > .5, a - np.pi / 8, a + np.pi / 8), 1.34, .24, .78); I = branche(I, a, 1.80, np.pi / 8, .60); I = np.where(X < .30, np.where(X < .17, 1., 0.), I)
    for r0, r1 in ((1.88, 1.94), (2.41, 2.47)): I = np.where((X > r0) & (X < r1), 0., I)
    u, h = f(T * 4) * 1.15, (X - 1.99) / .37; creux = np.hypot(u - .77, h - .44) < .27; vague = (h < .10) | (u < .66) & (h < .08 + .84 * (np.minimum(u, .66) / .66) ** 2.4) | (np.hypot(u - .66, h - .50) < .42) & ~((u > .86) & (h < .58)); I = np.where((h > 0) & (h < 1), np.where((h < .10) | vague & ~creux, 0., I), I)
    m.fini = np.dstack([I.reshape(m.h, k, m.l, k).mean((1, 3)), np.ones((m.h, m.l))]); return m


def rayures(): m = Feuille("rayures", 1.); [m.bloc(i * .32, 0, i * .32 + .16, .96, .5) for i in range(3)]; return m


def roche():
    """une pierre brute : des éclats plus clairs ou plus sombres, quelques fentes cassées et leur filet clair, des grains"""
    m = Feuille("roche"); g = np.random.default_rng(5); l, h = m.lm, m.hm
    def eclat(x, y, a, b, r, ton): q = np.sort(g.uniform(0, 6.283, 7)); c, s = np.cos(r), np.sin(r); m.poly(np.c_[a * np.cos(q), b * np.sin(q)] * g.uniform(.75, 1.15, (7, 1)) @ np.array([[c, s], [-s, c]]) + [x, y], ton)
    for _ in range(16): eclat(g.uniform(0, l), g.uniform(0, h), g.uniform(.12, .30), g.uniform(.05, .12), g.normal(.16, .22), g.choice([.40, .60, .64, .36]))
    for i in range(6):
        P = [np.array([(i + g.uniform(.1, .9)) / 6 * l, g.uniform(0, h)])]; a = g.choice([-1, 1]) * g.uniform(.15, .9) + (np.pi / 2 if i % 2 else 0); n = int(g.integers(3, 6))
        for _ in range(n): a += g.normal(0, .42); P.append(P[-1] + g.uniform(.06, .15) * np.array([np.cos(a), np.sin(a)]))
        for d, ton, e in (((.007, -.012), .86, .8), ((0, 0), .04, 1.)):
            for j in range(n): p, q = P[j] + d, P[j + 1] + d; w = np.array([p[1] - q[1], q[0] - p[0]]) / np.hypot(*(q - p)); a0, a1 = (.0135 * e * (1 - k / n) + .002 for k in (j, j + 1)); m.poly([p + w * a0, p - w * a0, q - w * a1, q + w * a1], ton)
    for _ in range(20): eclat(g.uniform(0, l), g.uniform(0, h), g.uniform(.012, .04), g.uniform(.008, .02), g.uniform(0, 3), g.choice([.92, .14, .9]))
    return m


def lanterne():
    """une vitre de lanterne et son armature de fer, plus étroite en bas ; au milieu, la flamme"""
    m = Feuille("lanterne", 0.); d = lambda y: .031 * (1 - y / .27)   # de combien le bord rentre, à cette hauteur
    for c in (-1, 1): X = lambda x: .09 + c * (.09 - x); m.poly([(X(-.02), 0), (X(d(0) + .014), 0), (X(.014), .27), (X(-.02), .27)], .5)
    for y, e in ((0, .016), (.180, .010), (.256, .014)): m.bloc(0, y, .18, y + e, .5)
    return m


def portillon():
    m = Feuille("portillon")
    for i in range(8): x = i / 7; m.bloc(x - .012, 0, x + .012, 1, 0); m.bloc(x + .016, 0, x + .032, 1, 1)
    for y in (.16, .74): m.bloc(0, y - .018, 1, y + .10, 0); m.bloc(0, y, 1, y + .10, .5); m.bloc(0, y + .086, 1, y + .10, 1)
    return m


def ecrit(nom, texte, haut, fond=1., lettre=0., filet=True):
    m = Feuille(nom, fond); f = ImageFont.truetype("DejaVuSans-Bold.ttf", int(haut * m.h * F)); d = ImageDraw.Draw(m.T); a, b, c, e = d.textbbox((0, 0), texte, font=f); T = Image.new("L", m.T.size, 0); ImageDraw.Draw(T).text(((T.width - a - c) / 2, (T.height - b - e) / 2), texte, font=f, fill=255)
    if filet: w, h = m.T.size; q = int(.045 * h); d.rectangle((q, q, w - q, h - q), outline=round(lettre * 255), width=max(2, q // 2))
    m.T.paste(round(lettre * 255), mask=T); m.T = m.T.transpose(Image.FLIP_TOP_BOTTOM); return m


def planche():
    P = np.zeros((H, L, 2)); P[..., 0] = .5; P[..., 1] = 1.
    M = {f.__name__: f() for f in (porte, porte2, vitree, fenetre, petite, volet, volets, lunette, garage, pierre, blocs, marches, chaume, roseau, balustre, eau, bois, drapeau, rayures, portillon, colombes, galets, lanterne, roche)}; M.update(taverne=ecrit("taverne", "ΤΑΒΕΡΝΑ", .62), cafe=ecrit("cafe", "ΚΑΦΕΝΕΙΟ", .5), oia=ecrit("oia", "ΟΙΑ", .62, 0., 1.))
    for nom, m in M.items(): x, y, l, h = MOTIFS[nom][:4]; a = getattr(m, "fini", None); a = m.rendre() if a is None else a; P[y - BORD:y + h + BORD, x - BORD:x + l + BORD] = np.pad(a, ((BORD, BORD), (BORD, BORD), (0, 0)), "wrap" if TAILLES[nom][3] else "edge")
    return P


if __name__ == "__main__":
    import sys
    P = planche(); Image.fromarray(motifs.image(P)[::-1]).save(sys.argv[1])
