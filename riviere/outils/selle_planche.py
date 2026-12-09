"""(9/12) La planche avant / après des captures de selle.py : python riviere/outils/selle_planche.py --tags avant,nu --titres "Avant|Monde nu" --points 80,135 --par 2 --legende "..." --sortie x.jpg"""
import argparse, json
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ap = argparse.ArgumentParser()
ap.add_argument("--tags", required=True)
ap.add_argument("--titres", required=True)
ap.add_argument("--points", required=True)
ap.add_argument("--par", type=int, default=2)
ap.add_argument("--legende", default="")
ap.add_argument("--sortie", required=True)
ap.add_argument("--w", type=int, default=640)
ap.add_argument("--noms", default="")
o = ap.parse_args()
D = Path(__file__).resolve().parent / "planches" / "selle"
tags, titres, pts = o.tags.split(","), o.titres.split("|"), [int(float(x)) for x in o.points.split(",")]
noms = o.noms.split("|") if o.noms else [f"{p} m" for p in pts]
W, H = o.w, o.w * 9 // 16
ms = {t: json.loads((D / f"{t}.json").read_text()) if (D / f"{t}.json").exists() else {} for t in tags}
cols = len(tags) * o.par
rows = (len(pts) + o.par - 1) // o.par
top, bas = 40, 46
im = Image.new("RGB", (cols * W, top + rows * H + bas), "white")
d = ImageDraw.Draw(im)
F = ImageFont.truetype("arial.ttf", 22); f2 = ImageFont.truetype("arial.ttf", 18); f3 = ImageFont.truetype("arial.ttf", 17)
for c in range(cols):
    d.text((c * W + 12, 8), titres[c % len(tags)], fill="black", font=F)
for i, p in enumerate(pts):
    r, k = divmod(i, o.par)
    for j, t in enumerate(tags):
        x, y = (k * len(tags) + j) * W, top + r * H
        f = D / f"{t}-{p}.png"
        if f.exists():
            im.paste(Image.open(f).convert("RGB").resize((W, H), Image.LANCZOS), (x, y))
        m = ms[t].get(str(float(p)))
        lab = noms[i] + (f" · {m['med']:.1f} ms" if m else "")
        d.rectangle((x, y, x + 8 + d.textlength(lab, font=f2) + 8, y + 26), fill=(0, 0, 0))
        d.text((x + 8, y + 3), lab, fill="white", font=f2)
    if o.par > 1 and k < o.par - 1:
        pass
for k in range(1, o.par):
    x = k * len(tags) * W
    d.line((x, top, x, top + rows * H), fill="white", width=6)
d.text((12, top + rows * H + 12), o.legende, fill="black", font=f3)
im.save(o.sortie, quality=88)
print(o.sortie, im.size)
