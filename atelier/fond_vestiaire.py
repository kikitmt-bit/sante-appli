"""Le fond du vestiaire : les puys, dessinés en aplats, le jour pour toi et la nuit pour ton fantôme.   python atelier/fond_vestiaire.py   écrit menu/vestiaire-jour.webp et menu/vestiaire-nuit.webp (1920 x 720)
Calme au milieu, où se tient le cycliste ; les étiquettes couvrent les bords (300 points de chaque côté). Il est posé dans le pré clair, sans plateau (Kiki, 30/12 : « un peu cheap ») : la lisière reste au-dessus de sa roue arrière, le filet clair passe sous son ombre."""
import math, random
from pathlib import Path
from PIL import Image, ImageColor, ImageDraw

L, H, K = 1920, 720, 3
JOUR = dict(ciel=["#86C9E4", "#B4DEE6", "#E4F0DD", "#FFF1CC"], astre="#FFF3C6", halo=("#FFFFFF", 70), ou=(1262, 180, 118), nuage=("#FFFFFF", "#DDEDEE"), loin="#B9DAD6", moyen="#9CCBBE",
            puy=("#86BFA0", "#A9D3A0"), antenne="#7FA99B", foret="#6FAE93", pre=("#A5D08A", "#86BD78"), ligne="#C3DF9B")
NUIT = dict(ciel=["#1D2C5C", "#2C4379", "#446199", "#6C89B8"], astre="#FBF3D6", halo=("#BFD2F2", 46), ou=(1300, 140, 62), nuage=("#5B77AB", "#48639A"), loin="#54719F", moyen="#466290",
            puy=("#385283", "#4A6796"), antenne="#8FA9D2", foret="#304977", pre=("#3B5A80", "#2B446C"), ligne="#4A6B91", etoiles=True)


def peindre(P):
    coul = ImageColor.getrgb; C = [coul(c) for c in P["ciel"]]; im = Image.new("RGB", (L * K, H * K), C[-1]); d = ImageDraw.Draw(im)
    for y in range(470 * K):
        t = y / (470 * K) * (len(C) - 1); i = int(t); d.line([(0, y), (L * K, y)], fill=tuple(round(a + (b - a) * (t - i)) for a, b in zip(C[i], C[i + 1])))
    d = ImageDraw.Draw(im, "RGBA"); pts = lambda A: [(x * K, y * K) for x, y in A]; alea = random.Random(4)
    if P.get("etoiles"):
        for _ in range(90):
            x, y, r = alea.uniform(0, L), 330 * alea.random() ** 1.4, alea.choice([1, 1.2, 1.5, 2.3]); d.ellipse(pts([(x - r, y - r), (x + r, y + r)]), fill=(255, 250, 228, alea.randint(120, 235)))
    x, y, r = P["ou"]; h, a = P["halo"]
    for k in (1.9, 1.42): d.ellipse(pts([(x - r * k, y - r * k), (x + r * k, y + r * k)]), fill=coul(h) + (a,))
    d.ellipse(pts([(x - r, y - r), (x + r, y + r)]), fill=P["astre"])

    def nuage(x, y, k):   # des ronds posés sur une ligne, l'ombre en dessous
        B = [(-120, 8, 40), (-66, -16, 56), (4, -38, 74), (78, -14, 58), (130, 8, 40)]
        for dy, c in ((0, P["nuage"][1]), (-13, P["nuage"][0])):
            M = Image.new("L", im.size); m = ImageDraw.Draw(M)
            for a, b, r in B: m.ellipse(pts([(x + (a - r) * k, y + (b - r + dy) * k), (x + (a + r) * k, y + (b + r + dy) * k)]), fill=255)
            m.rectangle(pts([(0, y + (28 + dy * .5) * k), (L, H)]), fill=0); im.paste(coul(c), mask=M)
    for q in ((520, 172, .86), (838, 92, .46), (1520, 132, .74), (150, 118, .6), (1800, 236, .8)): nuage(*q)
    d = ImageDraw.Draw(im, "RGBA")
    cloche = lambda t: (.5 + .5 * math.cos(math.pi * max(-1, min(1, t)))) ** .82
    crete = lambda B, bas: (lambda x: bas - max(h * cloche((x - cx) / l) for cx, l, h in B)); sol = lambda f, c: d.polygon(pts([(x, f(x)) for x in range(0, L + 1, 4)] + [(L, H), (0, H)]), fill=c)
    sol(crete([(200, 420, 92), (700, 380, 58), (1150, 460, 70), (1720, 480, 112)], 428), P["loin"])
    sol(crete([(20, 380, 104), (430, 300, 78), (820, 330, 52), (1610, 300, 96), (1930, 330, 126)], 440), P["moyen"])
    # le puy de Dôme : son flanc à l'ombre, son flanc au soleil, son antenne
    cx, l, h, bas = 1218, 372, 214, 452; f = lambda x: bas - h * cloche((x - cx) / l) ** 1.06; X = [cx - l + 2 * l * i / 200 for i in range(201)]
    d.polygon(pts([(x, f(x)) for x in X] + [(cx + l, H), (cx - l, H)]), fill=P["puy"][0])
    bord = [(cx - 34 + 30 * math.sin(i * 1.05) + i * 9, f(cx) + 3 + i * 21) for i in range(11)]; d.polygon(pts([(x, f(x)) for x in X if x > cx - 34] + [(cx + l, H)] + bord[::-1]), fill=P["puy"][1])
    d.line(pts([(cx - 4, f(cx) + 2), (cx - 4, f(cx) - 34)]), fill=P["antenne"], width=4 * K); d.line(pts([(cx - 4, f(cx) - 30), (cx - 4, f(cx) - 50)]), fill=P["antenne"], width=2 * K)
    # la lisière : des houppiers serrés, puis les prés
    for x in range(-10, L + 20, 17):
        r = alea.uniform(12, 23); y = 466 + 10 * math.sin(x / 210) + 5 * math.sin(x / 57); d.ellipse(pts([(x - r, y - r), (x + r, y + r)]), fill=P["foret"])
    sol(lambda x: 466 + 10 * math.sin(x / 210) + 5 * math.sin(x / 57), P["foret"])
    sol(lambda x: 486 + 9 * math.sin(x / 330 + .6), P["pre"][0]); sol(lambda x: 612 + 10 * math.sin(x / 410 + 2.2), P["ligne"]); sol(lambda x: 617 + 10 * math.sin(x / 410 + 2.2), P["pre"][1])
    return im.resize((L, H), Image.LANCZOS)


if __name__ == "__main__":
    for nom, P in (("jour", JOUR), ("nuit", NUIT)):
        f = Path(__file__).resolve().parent.parent / "menu" / f"vestiaire-{nom}.webp"; peindre(P).save(f, quality=88, method=6); print(f.name, f.stat().st_size // 1024, "Ko")
