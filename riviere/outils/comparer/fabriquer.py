"""La page « avant / après » du petit col (index.html), avec le trait à déplacer (Kiki, 22/12 : une à chaque étape de Bulle B).
python riviere/outils/comparer/fabriquer.py avant.npz apres.npz noms.txt duel.txt dossier [voir.txt]
voir.txt (quand toute l'image change, dès l'étape 2) : {mètre: [[détail, x, y], …]}, x et y de 0 à 1 : des boutons qui grossissent ce détail, à la place des ronds.
Entrées faites par les bancs du cerveau (projets/sante/outils-audit-3d) : lieux.py (images de chaque version + noms des lieux), duel.py (temps, seul)."""
import json, re, shutil, sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw

avant, apres, noms, duel, dossier = sys.argv[1:6]
voir = eval(Path(sys.argv[6]).read_text(encoding="utf8")) if len(sys.argv) > 6 else {}
A, B, P = np.load(avant), np.load(apres), Path(dossier)
P.mkdir(parents=True, exist_ok=True)
noms = eval(Path(noms).read_text(encoding="utf8"))
temps = {int(m): (float(a), float(b)) for m, a, b in re.findall(r"(\d+) m :\s+([\d.]+) ->\s+([\d.]+) ms", Path(duel).read_text(encoding="utf8"))}
L = []
for k in A.files:
    a, b, m = A[k][::-1], B[k][::-1], int(k)
    d = np.abs(a.astype(int) - b).max(2) > 8
    for lettre, im in (("a", a), ("b", b)):
        Image.fromarray(im).save(P / f"{m}-{lettre}.webp", quality=95, method=5)
    Image.fromarray(b).resize((320, 180)).save(P / f"{m}-p.webp", quality=82)
    if m in voir:
        L.append(dict(m=m, nom=noms[m][0].split(":", 1)[1], a=temps[m][0], b=temps[m][1], voir=voir[m]))
        continue
    im = Image.new("RGBA", a.shape[1::-1]); t = ImageDraw.Draw(im); vus = []
    for y, x in zip(*np.nonzero(d)):   # un rond par groupe de points qui changent
        x, y = int(x), int(y)
        if any(abs(x - u) < 14 and abs(y - v) < 14 for u, v in vus):
            continue
        vus.append((x, y))
        t.ellipse((x - 17, y - 17, x + 17, y + 17), outline=(20, 36, 51, 255), width=6)
        t.ellipse((x - 15, y - 15, x + 15, y + 15), outline=(255, 60, 150, 255), width=3)
    im.save(P / f"{m}-c.png", optimize=True)
    L.append(dict(m=m, nom=noms[m][0].split(":", 1)[1], a=temps[m][0], b=temps[m][1], points=int(d.sum())))
(P / "lieux.json").write_text("[\n" + ",\n".join(json.dumps(l, ensure_ascii=False) for l in L) + "\n]\n", encoding="utf8")
shutil.copy(Path(__file__).with_name("index.html"), P / "index.html")
