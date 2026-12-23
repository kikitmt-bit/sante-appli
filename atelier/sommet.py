"""Le sommet du puy de Dôme, d'après une photo de Kiki prise de nuit (23/12) : l'antenne et son mât très fin, l'anneau qui porte la lampe, la tour ronde et
sa couronne, les paraboles à gauche, le bâtiment bas à droite. Une seule petite image, posée derrière la crête : à cette distance, une unité vaut moins d'un
point de l'écran, et des plaques (jusqu'au 23/12) faisaient des blocs. En bas, ce qu'on voit ; en haut, ce qui s'allume la nuit : rouge, la couronne ; vert,
les fenêtres ; bleu, la lampe qui clignote (code/monde/ciel.js).   python atelier/sommet.py image.png : un aperçu"""
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

LARGE, HAUT, POINTS = (-52, 76), (-14, 114), 2   # ce que couvre l'image, en unités, autour du pied de l'antenne ; points par unité
CENTRE = np.array((2420., 460., 250.)); RECUL = 1.025   # le pied de l'antenne, vu du petit col ; RECUL : juste derrière la crête
PLAQUES = slice(1534, 1554)   # les vingt triangles de l'ancien bâtiment, dans montagnes.npz
F = 12   # dessiné douze fois plus grand, puis réduit : les traits fins restent fins et doux
CLAIR, MILIEU, OMBRE, SOMBRE, NUIT = (226, 226, 214), (184, 190, 188), (132, 146, 156), (84, 98, 114), (60, 76, 92)


def dessin():
    n, m = (LARGE[1] - LARGE[0]) * POINTS, (HAUT[1] - HAUT[0]) * POINTS; K = POINTS * F
    jour, nuit = Image.new("RGBA", (n * F, m * F)), Image.new("RGB", (n * F, m * F)); g, l = ImageDraw.Draw(jour), ImageDraw.Draw(nuit)
    p = lambda x, y: ((x - LARGE[0]) * K, (HAUT[1] - y) * K); r = lambda d, x0, x1, y0, y1, c: d.rectangle((*p(x0, y1), *p(x1, y0)), c); poly = lambda d, L, c: d.polygon([p(*q) for q in L], c); rond = lambda d, x, y, a, c, b=None: d.ellipse((*p(x - a, y + (b or a)), *p(x + a, y - (b or a))), c)
    def tube(demi, y0, y1, a=CLAIR, b=MILIEU, c=OMBRE):   # rond, éclairé par la gauche, en trois tons nets
        r(g, -demi, demi, y0, y1, b); r(g, -demi, -demi * .15, y0, y1, a); r(g, demi * .5, demi, y0, y1, c)
    # à gauche : la crête, deux petits bâtiments, leurs paraboles et leurs mâts
    r(g, -24, -6, -6, 9.5, OMBRE); r(g, -24.6, -6, 9.2, 10.4, SOMBRE); r(g, -35, -26, -6, 6.2, MILIEU); r(g, -35.5, -25.5, 6, 7, OMBRE)
    for x, h in ((-31, 13), (-28.4, 10.5), (-21, 15.5)): r(g, x - .28, x + .28, 5, h, SOMBRE)
    for x, y, a in ((-24.6, 8.6, 2.1), (-16.5, 11.6, 1.7), (-13, 11.4, 1.7), (-36.2, 6.2, 1.5)): rond(g, x, y, a, CLAIR); rond(g, x + a * .3, y - a * .25, a * .55, MILIEU)
    # la tour ronde : son pied, la couronne, le grand anneau sombre, la petite plateforme
    tube(5.8, -14, 9, MILIEU, OMBRE, SOMBRE); tube(7.4, 6.8, 11.2, CLAIR, MILIEU, OMBRE); r(g, -8.1, 8.1, 11.2, 12.2, SOMBRE); tube(4.9, 12.2, 15.2, OMBRE, SOMBRE, NUIT); poly(g, [(-7.8, 15), (7.8, 15), (6.2, 17.4), (-6.2, 17.4)], SOMBRE); tube(3.2, 17.4, 20.4, MILIEU, OMBRE, SOMBRE); r(g, -4.4, 4.4, 20.2, 21.4, SOMBRE)
    # l'antenne : le tube, l'anneau de la lampe, un tube plus mince, le mât
    tube(2.55, 21.4, 53); r(g, -3.1, 3.1, 52.4, 54.2, SOMBRE); tube(3.5, 54.2, 58.6, OMBRE, SOMBRE, NUIT); r(g, -4.2, 4.2, 58.4, 59.6, SOMBRE); tube(2.2, 59.6, 79); r(g, -2.5, 2.5, 78.6, 80, SOMBRE); poly(g, [(-1.9, 80), (1.9, 80), (.8, 82.6), (-.8, 82.6)], OMBRE); r(g, -.95, .95, 82, 98, OMBRE); r(g, -.6, .6, 98, 110, SOMBRE)
    # à droite : une antenne basse, puis le grand bâtiment et ses deux toits
    r(g, 12.6, 13.2, 0, 10, SOMBRE); r(g, 11.4, 14.4, 7.6, 8.2, SOMBRE); r(g, 9, 24, -14, 1.8, SOMBRE)
    b = -6   # la crête descend de ce côté
    r(g, 31, 54, -14, b + 3.6, MILIEU); poly(g, [(29.6, b + 3.2), (38.5, b + 8.4), (47.5, b + 8.4), (56, b + 3.2)], SOMBRE); r(g, 54, 64, -14, b + 1.2, OMBRE); poly(g, [(53, b + 1), (57, b + 3.6), (66, b + .8)], NUIT); r(g, 45, 45.6, b + 8, b + 12, SOMBRE); r(g, 48, 48.5, b + 7, b + 10.6, SOMBRE); r(g, 37.6, 41.6, b - 1, b + 2.4, SOMBRE); [r(g, x, x + 1.8, b + .2, b + 2, OMBRE) for x in (33.2, 44.4, 49)]
    # la nuit
    r(l, -7.4, 7.4, 7.2, 11, (255, 0, 0)); r(l, -5.6, 5.6, 4.6, 6.8, (80, 0, 0)); r(l, -4.6, 4.6, 12.6, 14.6, (90, 0, 0)); r(l, 2.4, 3.4, 2.8, 4.6, (0, 150, 0)); r(l, 37.8, 41.4, b - .8, b + 2.2, (0, 120, 0))
    for x, y in ((32.4, b + 2.3), (43.6, b + .4), (48.4, b - .4), (19.6, 1.2)): rond(l, x, y, .75, (0, 255, 0))
    J = jour.convert("RGBa").resize((n, m), Image.LANCZOS); N = np.array(nuit.resize((n, m), Image.LANCZOS)).astype(float); y, x = np.mgrid[:m, :n]; d = lambda u, v: np.hypot((x + .5) / POINTS + LARGE[0] - u, HAUT[1] - (y + .5) / POINTS - v)
    flou = np.array(Image.fromarray(N[..., 0].astype("u1")).filter(ImageFilter.GaussianBlur(5))).astype(float); N[..., 0] = np.maximum(N[..., 0], flou * .75); N[..., 1] = np.maximum(N[..., 1], np.array(Image.fromarray(N[..., 1].astype("u1")).filter(ImageFilter.GaussianBlur(1.6))) * .8)
    q = d(1.4, 57.4); N[..., 2] = np.clip(255 * np.maximum(np.clip(2.3 - q, 0, 1), .62 * np.exp(-(q / 4.2) ** 2) + .16 * np.exp(-(q / 9) ** 2)), 0, 255)   # la lampe : un point net, une lueur courte
    N[:, [0, -1]] = 0; N[[0, -1]] = 0; return np.array(J), np.dstack([np.round(N), np.zeros((m, n))]).astype("u1")


def panneau(paquet):
    J, N = dessin(); (a, b), (c, d) = LARGE, HAUT; P = np.array([(CENTRE + (0, v, u)) * RECUL for u, v in ((a, c), (b, c), (b, d), (a, d))], "f4"); im = np.ascontiguousarray(np.concatenate([J[::-1], N[::-1]]))
    return {"a": paquet.attributs({"position": P, "uv": np.array([[0, 0], [1, 0], [1, 1], [0, 1]], "f4")}), "i": paquet.tableau(np.array([0, 1, 2, 0, 2, 3], "u2")), "image": paquet.tableau(im.ravel()), "w": im.shape[1], "h": im.shape[0]}


if __name__ == "__main__":
    import sys
    J, N = dessin(); a = J[..., 3:] / 255; fond = lambda c: np.tile(np.array(c, float), (*a.shape[:2], 1)); n = N / 255
    A = fond((176, 200, 214)) * (1 - a) + J[..., :3]; B = fond((12, 20, 48)) * (1 - a) + J[..., :3] * [.16, .2, .3] + 255 * (n[..., :1] * [.95, .27, .1] + n[..., 1:2] * [.55, .75, .6] + n[..., 2:3] * [1, .16, .1])
    im = Image.fromarray(np.clip(np.concatenate([A, B], 1), 0, 255).astype("u1")); im.resize((im.width * 4, im.height * 4), Image.NEAREST).crop((0, 0, 1940, 1024)).save(sys.argv[1])
