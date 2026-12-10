"""(10/12, Pathetico monde) Ce qui « surgit » au loin : deux images à 50 cm d'écart, à chaque point du tour ; près de l'horizon, un vrai mouvement
ne change presque rien en 50 cm, donc un pixel qui change beaucoup = un bout de route ou de colline qui vient d'apparaître (ou un palier de brume
qui saute). Compte ces pixels dans la bande juste sous l'horizon, et garde l'image de l'écart.

    python riviere/outils/surgit.py --tag x [--extra "&nu=1&monde=bd&leger=1"] [--pas 25] [--racine <autre dossier riviere>]
"""
import argparse, base64, io, json, subprocess, sys, time
from pathlib import Path
import numpy as np
from PIL import Image

RACINE = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(Path(__file__).resolve().parent))
from captures import port_libre

ap = argparse.ArgumentParser()
ap.add_argument("--tag", required=True)
ap.add_argument("--extra", default="&nu=1&monde=bd")
ap.add_argument("--niveau", default="velo-deux-ponts")
ap.add_argument("--pas", type=float, default=25)
ap.add_argument("--racine", default="")
o = ap.parse_args()
out = RACINE / "outils" / "planches" / "surgit" / o.tag; out.mkdir(parents=True, exist_ok=True)
port = port_libre()
srv = subprocess.Popen([sys.executable, str(Path(o.racine) / "serveur.py" if o.racine else RACINE / "serveur.py"), str(port)], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)


def image(pg):
    d = pg.evaluate("() => { const H = herosAPart(); for (const h of H) h.visible = false; dessiner(); const d = renderer.domElement.toDataURL('image/png'); for (const h of H) h.visible = true; return d; }")
    return np.asarray(Image.open(io.BytesIO(base64.b64decode(d.split(",", 1)[1]))).convert("RGB")).astype(int)


try:
    time.sleep(2)
    from playwright.sync_api import sync_playwright
    with sync_playwright() as p:
        nav = p.chromium.launch(channel="chrome", headless=True, args=["--enable-gpu", "--ignore-gpu-blocklist"])
        pg = nav.new_page(viewport={"width": 960, "height": 540})
        pg.goto(f"http://localhost:{port}/?jeu=velo&niveau={o.niveau}&machine=velo&s=10&fige=1&veille=9999{o.extra}", timeout=180000)
        pg.wait_for_function("window.__pret !== undefined", timeout=240000)
        long = pg.evaluate("() => LONG"); res = {}; tot = 0
        s = 0.0
        while s < long - 1:
            A = []
            for d in (0, .5):
                pg.evaluate("s => { __aller(s); }", s + d)
                pg.evaluate("() => new Promise(r => { let k = 0; const f = () => (++k > 12 ? r() : requestAnimationFrame(f)); f(); })")
                A.append(image(pg))
            a, b = A; bleu = a[..., 2] > a[..., 1] + 6
            h = next((y for y in range(int(a.shape[0] * .2), a.shape[0]) if bleu[y].mean() < .5), int(a.shape[0] * .4))
            bande = slice(max(0, h - 6), h + 70)
            ecart = np.abs(a[bande] - b[bande]).sum(axis=2)
            n = int((ecart > 60).sum()); res[int(s)] = n; tot += n
            print(f"  {int(s):5d} m  {n:6d} pixels qui surgissent" + (" !" if n > 150 else ""), flush=True)
            if n > 150:
                im = Image.fromarray(np.uint8(a)); m = np.zeros(a.shape[:2], bool); m[bande] = ecart > 60
                r = np.asarray(im).copy(); r[m] = [255, 0, 255]; Image.fromarray(r).save(out / f"{int(s):05d}.jpg", quality=85)
            s += o.pas
        (out / "mesures.json").write_text(json.dumps(res), encoding="utf-8")
        print(f"total {tot} pixels, {sum(1 for v in res.values() if v > 150)} endroits sur {len(res)}")
        nav.close()
finally:
    srv.terminate()
