"""(9/12, Pathetico monde : le monde nu) Captures depuis la selle et temps d'image de la page du vélo, à des mètres donnés (sur le PC).
python riviere/outils/selle.py --tag avant --points 80,135 [--extra "&nu=1"] [--niveau velo-deux-ponts]
Le temps : la médiane de n images, chacune attendue jusqu'au bout (readPixels) : plus long qu'en jeu, mais comparable d'un essai à l'autre.
Sort : <out>/<tag>-<s>.png et <out>/<tag>.json ({s: {ms_med, ms_p90, tri, dessins}})."""
import argparse, base64, json, subprocess, sys, time, urllib.request
from pathlib import Path

RACINE = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(RACINE / "outils"))
from captures import port_libre  # noqa

ap = argparse.ArgumentParser()
ap.add_argument("--tag", required=True)
ap.add_argument("--points", required=True)
ap.add_argument("--extra", default="")
ap.add_argument("--niveau", default="velo-deux-ponts")
ap.add_argument("--out", default=str(Path(__file__).resolve().parent / "planches" / "selle"))
ap.add_argument("--n", type=int, default=60)
ap.add_argument("--port", type=int, default=0)
ap.add_argument("--racine", default="", help="un autre dossier riviere (une version d'avant, tirée par git archive)")
o = ap.parse_args()
pts = [float(x) for x in o.points.split(",")]
out = Path(o.out); out.mkdir(parents=True, exist_ok=True)

port = o.port or port_libre()
srv = None if o.port else subprocess.Popen([sys.executable, str(Path(o.racine) / "serveur.py" if o.racine else RACINE / "serveur.py"), str(port)], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
try:
    url = f"http://localhost:{port}/?jeu=velo&niveau={o.niveau}&machine=velo&s={pts[0]}&fige=1{o.extra}"
    for _ in range(80):
        try:
            urllib.request.urlopen(f"http://localhost:{port}/mesures.js", timeout=10).read(10); break
        except Exception:
            time.sleep(.3)
    from playwright.sync_api import sync_playwright
    with sync_playwright() as p:
        nav = p.chromium.launch(channel="chrome", headless=True, args=["--ignore-gpu-blocklist", "--enable-gpu"])
        pg = nav.new_page(viewport={"width": 1920, "height": 1080})
        err = []
        pg.on("pageerror", lambda e: err.append(str(e)))
        pg.on("console", lambda m: err.append("console " + m.text) if m.type in ("error", "warning") else None)
        t0 = time.time()
        pg.goto(url, timeout=240000)
        pg.wait_for_function("window.__pret !== undefined", timeout=240000)
        print("prêt en", round(time.time() - t0, 1), "s ; chantier", pg.evaluate("window.__pret"), "ms")
        res = {}
        for s in pts:
            pg.evaluate("s => { __aller(s); }", s)
            pg.evaluate("() => new Promise(r => { let k = 0; const f = () => (++k > 40 ? r() : requestAnimationFrame(f)); f(); })")
            d = pg.evaluate("() => { dessiner(); return renderer.domElement.toDataURL('image/png'); }")
            (out / f"{o.tag}-{int(s)}.png").write_bytes(base64.b64decode(d.split(",", 1)[1]))
            m = pg.evaluate("""n => { const gl = renderer.getContext(), px = new Uint8Array(4), T = [];
                for (let k = 0; k < n + 5; k++) { const t = performance.now(); dessiner(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); if (k >= 5) T.push(performance.now() - t); }
                T.sort((a, b) => a - b); return {med: T[T.length >> 1], p90: T[Math.floor(T.length * .9)], tri: renderer.info.render.triangles, dessins: renderer.info.render.calls}; }""", o.n)
            res[s] = m
            print(f"{s:6.0f} m  {m['med']:.2f} ms (p90 {m['p90']:.2f})  {m['tri']/1000:.0f} k tri  {m['dessins']} dessins")
        (out / f"{o.tag}.json").write_text(json.dumps(res, indent=1))
        for e in dict.fromkeys(err):
            print("!", e[:300])
        nav.close()
finally:
    if srv: srv.terminate()
