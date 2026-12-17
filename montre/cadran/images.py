"""Dessine les images du cadran à aiguilles (Luxe et Nuit d'hiver) pour le Watch Face Format, à l'échelle 450 x 450."""
import math, sys
from PIL import Image, ImageDraw, ImageFont

OUT = sys.argv[1]
K = 4  # suréchantillonnage
C = 225

STYLES = {
    "luxe": dict(idx=(255, 255, 255), petit=(68, 68, 68), cadre=(90, 90, 90), tip=(201, 162, 39), cap=(201, 162, 39),
                 coeur=(154, 154, 154), lab=(102, 102, 102), haut="barres", fond=None),
    "hiver": dict(idx=(216, 222, 230), petit=(60, 64, 70), cadre=(85, 96, 107), tip=(188, 211, 230), cap=(188, 211, 230),
                  coeur=(135, 150, 163), lab=(102, 108, 116), haut="flocon", fond=None),
}


def P(a, r, c=C):
    a = math.radians(a)
    return (c + r * math.sin(a)) * K, (c - r * math.cos(a)) * K


def ligne(d, a, r1, r2, col, w):
    d.line([P(a, r1), P(a, r2)], fill=col, width=round(w * K))


def flocon(d, cx, cy, r, col, w):
    for k in range(6):
        a = math.radians(k * 60)
        x, y = cx + r * math.sin(a), cy - r * math.cos(a)
        d.line([(cx * K, cy * K), (x * K, y * K)], fill=col, width=round(w * K))
        bx, by = cx + r * .6 * math.sin(a), cy - r * .6 * math.cos(a)
        for dd in (-40, 40):
            b = a + math.radians(dd)
            d.line([(bx * K, by * K), ((bx + r * .25 * math.sin(b)) * K, (by - r * .25 * math.cos(b)) * K)], fill=col, width=round(w * K))


def reduire(im, w, h):
    return im.resize((w, h), Image.LANCZOS)


def police(t):
    for f in ("C:/Windows/Fonts/segoeui.ttf", "C:/Windows/Fonts/arial.ttf"):
        try:
            return ImageFont.truetype(f, t)
        except OSError:
            pass
    return ImageFont.load_default()


def cadran(nom, s):
    im = Image.new("RGBA", (450 * K, 450 * K), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    if s["fond"]:  # grand flocon gravé, à peine visible
        col = tuple(round(v * .08) for v in s["fond"]) + (255,)
        flocon(d, C, C, 144, col, 1.5)
    for m in range(60):
        a = m * 6
        if m % 5:
            ligne(d, a, 223, 212, s["petit"] + (255,), 2)
        elif m == 0:
            if s["haut"] == "barres":
                for x in (212.5, 230):
                    d.rectangle([x * K, 3 * K, (x + 7.5) * K, 44 * K], fill=s["idx"] + (255,))
            else:
                flocon(d, C, 24, 20, s["idx"] + (255,), 3)
        elif m in (15, 30):
            pass  # la date à 3 h, la réserve à 6 h
        else:
            ligne(d, a, 223, 172 if m == 45 else 189, s["idx"] + (255,), 8 if m == 45 else 5)
    # fenêtre de la date
    d.rounded_rectangle([306 * K, 205 * K, 404 * K, 245 * K], radius=4 * K, outline=s["cadre"] + (255,), width=round(2 * K))
    # réserve de marche : arc, graduations, mot
    cy, rr = 330, 46
    box = [(C - rr) * K, (cy - rr) * K, (C + rr) * K, (cy + rr) * K]
    d.arc(box, start=-90 - 60, end=-90 + 60, fill=(64, 64, 64, 255), width=round(3 * K))
    for k in range(5):
        a = -60 + k * 30
        ra = math.radians(a)
        d.line([((C + rr * math.sin(ra)) * K, (cy - rr * math.cos(ra)) * K), ((C + (rr - 8) * math.sin(ra)) * K, (cy - (rr - 8) * math.cos(ra)) * K)],
               fill=(100, 100, 100, 255), width=round(2 * K))
    reduire(im, 450, 450).save(f"{OUT}/cadran_{nom}.png")


def aiguille(fichier, long, queue, demi, col, tip=None, tip_de=None):
    W = 2 * math.ceil(demi) + 4
    H = long + queue
    im = Image.new("RGBA", (W * K, H * K), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    cx, cy = W / 2, long  # le pivot
    pts = [(cx, H), (cx - demi, cy), (cx, 0), (cx + demi, cy)]
    d.polygon([(x * K, y * K) for x, y in pts], fill=col + (255,))
    if tip:  # le bout coloré de la grande aiguille
        d.line([(cx * K, (long - tip_de) * K), (cx * K, 1 * K)], fill=tip + (255,), width=round(4.5 * K))
    reduire(im, W, H).save(f"{OUT}/{fichier}.png")
    return W, H


def coeur(fichier, col):
    S = 26
    im = Image.new("RGBA", (S * K, S * K), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    u = S / 22
    r = 5.6 * u
    d.ellipse([(5.6 * u - r) * K, (7.5 * u - r) * K, (5.6 * u + r) * K, (7.5 * u + r) * K], fill=col + (255,))
    d.ellipse([(16.4 * u - r) * K, (7.5 * u - r) * K, (16.4 * u + r) * K, (7.5 * u + r) * K], fill=col + (255,))
    d.polygon([(0.4 * u * K, 9.5 * u * K), (21.6 * u * K, 9.5 * u * K), (11 * u * K, 20.5 * u * K)], fill=col + (255,))
    reduire(im, S, S).save(f"{OUT}/{fichier}.png")


for nom, s in STYLES.items():
    cadran(nom, s)
    coeur(f"coeur_{nom}", s["coeur"])
    print(nom, "heure", aiguille(f"heure_{nom}", 118, 21, 9, (255, 255, 255)),
          "minute", aiguille(f"minute_{nom}", 186, 25, 6.5, (255, 255, 255), s["tip"], 152))
