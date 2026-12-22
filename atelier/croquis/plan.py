"""le plan et le profil du tracé -> dist/plan.png"""
import sys; from pathlib import Path; ICI = Path(__file__).resolve().parents[1]; sys.path.insert(0, str(ICI))
import numpy as np; from PIL import Image, ImageDraw; import trace as T
L, ponts = T.pays(); X, Z, Y = T.chemin(); N = len(X); K = 2.4; im = Image.new("RGB", (int(560 * K), int(600 * K) + 330), (247, 241, 222)); g = ImageDraw.Draw(im); f = lambda x, z: ((x + 90) * K, (z + 440) * K)
for r in L: g.line([f(*p[:2]) for p in r.P], fill=(98, 97, 112) if r.sorte != "terre" else (176, 140, 96), width=int(2 * r.demi * K), joint="curve")
for p in ponts: q = p["P"][p["a"]:p["b"] + 1]; g.line([f(*v[:2]) for v in q], fill=(28, 36, 51), width=int(2 * 3.1 * K)); g.line([f(*v[:2]) for v in q], fill=(150, 150, 165), width=int(4.2 * K)); print("pont sur", p["sous"], "haut", round(p["h"], 1), "long", p["b"] - p["a"])
g.line([f(a, b) for a, b in zip(np.r_[X, X[0]], np.r_[Z, Z[0]])], fill=(224, 92, 44), width=3)
for s in range(0, N, 100): u, v = f(X[s], Z[s]); g.ellipse((u - 5, v - 5, u + 5, v + 5), fill=(28, 36, 51)); g.text((u + 9, v - 6), f"{s} · {Y[s]:.0f} m", fill=(28, 36, 51))
g.rectangle([*f(-76, -386), *f(500, 190)], outline=(170, 150, 120))
P = (np.roll(Y, -8) - np.roll(Y, 8)) / 16; h0 = im.height - 40; e = (im.width - 60) / N
for s in range(N): c = P[s]; col = (200, 60, 40) if c > .085 else (230, 130, 60) if c > .06 else (240, 200, 90) if c > .025 else (150, 190, 120) if c > -.025 else (110, 160, 200) if c > -.085 else (60, 100, 170); g.line((30 + s * e, h0, 30 + s * e, h0 - Y[s] * 3.4), fill=col, width=2)
for s in range(0, N, 100): g.text((30 + s * e, h0 + 6), str(s), fill=(28, 36, 51))
W = lambda a: (a + np.pi) % (2 * np.pi) - np.pi; H = np.arctan2(np.roll(X, -1) - np.roll(X, 1), np.roll(Z, 1) - np.roll(Z, -1)); C = W(np.roll(H, -1) - H)
print("tour", N, "m ; montée", round(np.maximum(0, np.diff(np.r_[Y, Y[0]])).sum(), 1), "; haut", Y.max().round(1), "à", int(Y.argmax()), "; pente", P.min().round(3), P.max().round(3), "; rayon mini", round(1 / abs(C).max(), 1), "à", int(abs(C).argmax()), "; tours du cap", round(C.sum() / 2 / np.pi, 2), "; pas", np.hypot(np.diff(X), np.diff(Z)).min().round(3), np.hypot(np.diff(X), np.diff(Z)).max().round(3))
im.save(ICI.parent / "dist/plan.png")
