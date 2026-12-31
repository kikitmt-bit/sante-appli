"""Les touffes de la voie verte (niveau-voie-verte/touffes.webp) : celles du petit col, sauf deux fleurs de montagne (la digitale, la gentiane) remplacées par deux plantes des bois de l'Allier : la pervenche bleue et l'ail des ours.
python atelier/voie_touffes.py [image.png : les regarder]. À relancer si on change leur dessin, puis refaire le décor (voie_verte.py) : leur découpe est lue dans l'image."""
import sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
R = Path(__file__).resolve().parent.parent; C, G = 256, 4   # une case, et combien de fois plus grand on dessine


def feuille(d, x, y, angle, long, large, teinte, clair):
    """une feuille en amande, sa nervure claire"""
    t = np.linspace(0, np.pi, 14); w = np.sin(t) ** .8 * large; s = (1 - np.cos(t)) / 2 * long; c, z = np.cos(angle), -np.sin(angle)
    B = [(x + c * a - z * b, y + z * a + c * b) for a, b in np.r_[np.c_[s, w], np.c_[s, -w][::-1]]]; d.polygon(B, fill=teinte + (255,)); d.polygon([(x + c * a - z * b, y + z * a + c * b) for a, b in np.r_[np.c_[s, w], np.c_[s, w * 0][::-1]]], fill=clair + (255,))


def fleur(d, x, y, r, petales, teinte, ombre, coeur, tourne, fin):
    for k in range(petales):
        a = tourne + k * 2 * np.pi / petales; c, s = np.cos(a), np.sin(a) * .8; q = r * fin; X, Y = x + c * r * .58, y + s * r * .58; d.ellipse((X - q, Y - q, X + q, Y + q), fill=(ombre if s > .35 else teinte) + (255,))
    q = r * .24; d.ellipse((x - q, y - q, x + q, y + q), fill=coeur + (255,))


def touffe(graine, ail):
    """un coussin de feuilles plus large que haut, qui naît d'un pied étroit ; les fleurs dessus"""
    g = np.random.default_rng(graine); N = C * G; I = Image.new("RGBA", (N, N), (0, 0, 0, 0)); d = ImageDraw.Draw(I); pied = N * .97; n = 46 if ail else 120
    verts = [((58, 108, 40), (92, 148, 54)), ((44, 90, 34), (74, 128, 46)), ((76, 128, 48), (116, 170, 66))] if ail else [((40, 92, 44), (70, 130, 54)), ((52, 108, 48), (88, 148, 62)), ((32, 78, 40), (56, 112, 50))]
    P = []
    for k in range(n):   # du fond vers l'avant : d'abord les hautes, au milieu
        v = (k + .5) / n; e = ((k * .618) % 1) * 2 - 1; X = N * (.5 + .40 * e * (1 - .25 * v)); H = N * (.60 if ail else .54) * (1 - .72 * e * e) * (1 - .86 * v ** .8) * g.uniform(.92, 1.); P.append((X, pied - H, e, v))
    for X, Y, e, v in P:
        a = np.pi / 2 - e * .9 + g.normal(0, .3 if ail else .75); L = N * (g.uniform(.20, .30) if ail else g.uniform(.09, .13)); t, c = verts[int(g.integers(3))]; f = .70 + .42 * (pied - Y) / (N * .6); t, c = (tuple(int(min(255, q * f)) for q in s) for s in (t, c)); feuille(d, X - np.cos(a) * L * .4, min(Y + np.sin(a) * L * .4, pied), a, L, L * (.17 if ail else .27), t, c)
    F = [(X, Y, e) for X, Y, e, v in P if v < (.62 if ail else .80)]; pris = []
    for k in g.permutation(len(F)):
        X, Y, e = F[k]; X += g.normal(0, N * .02); Y -= N * (g.uniform(.03, .13) if ail else g.uniform(-.01, .05))
        if any((X - a) ** 2 + (Y - b) ** 2 < (N * (.105 if ail else .088)) ** 2 for a, b in pris) or len(pris) > (11 if ail else 19) or not N * .06 < X < N * .94: continue
        pris.append((X, Y))
    for X, Y in sorted(pris, key=lambda p: p[1]):
        if ail:   # une boule de petites étoiles, au bout de sa tige
            d.line((X, Y, X + (N * .5 - X) * .12, Y + N * .16), fill=(104, 150, 70, 255), width=5)
            for _ in range(9): w, r = g.random() * 6.28, N * .040 * np.sqrt(g.random()); fleur(d, X + r * np.cos(w), Y + r * .8 * np.sin(w), N * .021, 5, (252, 252, 246), (214, 222, 206), (196, 206, 128), g.random() * 6, .42)
        else: fleur(d, X, Y, N * g.uniform(.034, .043), 5, (142, 150, 255), (110, 112, 236), (238, 236, 255), g.random() * 6, .50)
    return np.asarray(I.resize((C, C), Image.LANCZOS))


def planche():
    A = np.asarray(Image.open(R / "niveau-col/touffes.webp").convert("RGBA")).copy()
    for case, ail in ((5, False), (6, True)):
        for moitie in (0, 1):
            t = touffe(31 + case * 7 + moitie, ail).copy(); y, x = (case // 4 + 2 * moitie) * C, case % 4 * C; t[t[..., 3] == 0, :3] = (48, 84, 38); t[:2, :, 3] = 0; t[:, :2, 3] = 0; t[:, -2:, 3] = 0; A[y:y + C, x:x + C] = t   # sous le vide, le vert des feuilles : rien de noir au bord, de loin
    return Image.fromarray(A)


def feuilles():
    """la planche des bouquets du petit col, avec d'autres fougères : les siennes débordent de leur case, et de près on voyait leurs côtés coupés net (31/12)"""
    import cv2; A = np.asarray(Image.open(R / "niveau-col/feuilles.webp").convert("RGB")).copy(); n = C * G
    for case in (24, 25):
        h = np.random.default_rng(90 + case); t, a = np.full((n, n), .4, "f4"), np.zeros((n, n), "f4")
        def feuille(x, y, l, w, ang, ton): u, k = np.sin(np.linspace(0, np.pi, 9)) ** .7 * w, np.linspace(-1, 1, 9) * l; P = np.r_[np.c_[k, u], np.c_[k[::-1], -u[::-1]]]; c, s = np.cos(ang), np.sin(ang); q = [np.round(np.c_[x + P[:, 0] * c - P[:, 1] * s, y + P[:, 0] * s + P[:, 1] * c] * 16).astype(np.int32)]; [cv2.fillPoly(I, q, v, cv2.LINE_AA, 4) for I, v in ((t, float(np.clip(ton, 0, 1))), (a, 1.))]
        for i in sorted(range(11), key=lambda i: -abs(i - 5)):   # des plumes qui s'ouvrent du pied et retombent ; celles des côtés plus courtes, pour tenir dans la case
            w = (i - 5) * .235 + h.normal(0, .05); q = np.linspace(0, 1, 26); lg = min(h.uniform(.80, .96) * (1 - .035 * abs(i - 5)), 1 if case == 25 or i < 3 else .85 - .045 * (i - 2), (.425 - .06 * w * w) / max(abs(np.sin(w)), .05)) * n * .96; X = n / 2 + np.sin(w) * lg * q + np.sign(w) * w * w * 60 * q ** 2; Y = n * .97 - np.cos(w) * lg * q + (40 + 150 * abs(w)) * q ** 2.4; an = np.arctan2(np.gradient(Y), np.gradient(X)); to = -.26 + .085 * (5 - abs(i - 5)) + h.uniform(-.09, .09)
            for j in range(3, 26):
                l = (76 * np.sin(np.pi * np.clip(q[j] * .86 + .10, 0, 1)) ** .8 + 8) * min(1, lg / n / .55 + .15)
                for s in (-1, 1): e = an[j] + s * 1.12; feuille(X[j] + np.cos(e) * l * .5, Y[j] + np.sin(e) * l * .5, l * .56, 8.5, e, .62 - .52 * (Y[j] / n - .36) + .12 * s * np.sign(w + 1e-3) + to + h.normal(0, .06))
                feuille(X[j], Y[j], 22, 5, an[j], .80 + to)
        a[:, :12] = a[:, -12:] = 0; f = lambda q, s: cv2.GaussianBlur(q, (0, 0), s); m = (a > .5).astype("f4"); t = np.where(m > 0, t, f(t * m, 14) / (f(m, 14) + 1e-4)); y, x = case // 8 * C, case % 8 * C; r = lambda q: np.clip(cv2.resize(q, (C, C), interpolation=cv2.INTER_AREA) * 255, 0, 255).round().astype("u1"); A[y:y + C, x:x + C, 0], A[y:y + C, x:x + C, 1] = r(t), r(f(a, 1.2))
    return Image.fromarray(A)


if __name__ == "__main__":
    feuilles().save(R / "niveau-voie-verte/feuilles.webp", quality=94, method=6)
    P = planche(); P.save(R / "niveau-voie-verte/touffes.webp", quality=92, method=6, exact=True)
    if len(sys.argv) > 1: F = Image.new("RGB", P.size, (96, 128, 56)); F.paste(P, (0, 0), P); F.crop((256, 256, 768, 512)).resize((1536, 768), Image.LANCZOS).save(sys.argv[1]); feuilles().crop((0, 768, 512, 1024)).resize((1536, 768)).save(sys.argv[1].replace(".", "-2."))
