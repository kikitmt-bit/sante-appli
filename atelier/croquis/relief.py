"""une vue du relief, éclairée -> dist/relief.png"""
import sys, time; from pathlib import Path; ICI = Path(__file__).resolve().parents[1]; sys.path.insert(0, str(ICI))
import numpy as np; from PIL import Image, ImageDraw; import relief as R, trace as T
t = time.time(); r = R.Relief(); print("peau", round(time.time() - t, 1), "s"); x0, z0, L, H = -200, -500, 800, 800; pas = 1.
X, Z = np.meshgrid(np.arange(x0, x0 + L, pas), np.arange(z0, z0 + H, pas)); h, e, f, _ = r.hauteur(X, Z, True); h, f = h.reshape(X.shape), f.reshape(X.shape); print("hauteurs", round(time.time() - t, 1), "s")
gz, gx = np.gradient(h, pas); o = (.62 + .62 * (gx * .85 - gz * .53) / np.sqrt(1 + gx ** 2 + gz ** 2)); c = np.clip(np.dstack([o * 165 + h * .35, o * 185 + h * .1, o * 110]), 0, 255)
iso = np.abs((h / 5) % 1 - .5) > .5 - np.clip(np.hypot(gx, gz) * pas / 10, .004, .2); c[iso] *= .86; c[f < 0] = (90, 88, 104)
im = Image.fromarray(c.astype("u1")); g = ImageDraw.Draw(im)
for p in r.ponts: g.line([((a - x0) / pas, (b - z0) / pas) for a, b in p["P"][p["a"]:p["b"] + 1, :2]], fill=(240, 220, 190), width=4)
for q in R.PAYSAGE: g.text(((q[0] - x0) / pas, (q[1] - z0) / pas), str(q[2]), fill=(255, 255, 255))
im = im.resize((1600, 1600)); im.save(ICI.parent / "dist/relief.png"); sl = np.hypot(gx, gz); print("pente max", sl.max().round(2), "part > 0,8 :", (sl > .8).mean().round(3), "h", h.min().round(1), h.max().round(1))
px, pz, py = T.chemin(); q = r.hauteur(px, pz); print("écart du chemin au sol", np.sort(abs(q - py))[-40:].round(2))
