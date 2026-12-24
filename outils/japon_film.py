"""Un petit film de tout le parcours japonais, par la caméra du jeu :   python outils/japon_film.py sortie.webm [--de 0 --a 5212] [--taille 1280x720] [--q 1]
En accéléré ; il ralentit aux beaux endroits (LENT). Le cycliste pédale à son allure, seul le chemin défile plus vite. Le train, lui, ne sait pas accélérer : le départ se fait presque à la vraie vitesse."""
import base64, sys, time, zlib
from pathlib import Path
import cv2, numpy as np
ICI = Path(__file__).resolve().parent.parent; sys.path[:0] = [str(ICI), str(ICI / "outils")]
import fabriquer, essai
VITE = 2.   # mètres par image (30 images par seconde)
LENT = [(0, 330, .36), (560, 640, .7), (1200, 1250, .7), (1470, 1600, .7), (1880, 1990, .6), (2230, 2540, .75), (2700, 2790, .8), (3010, 3060, .5), (3330, 3470, .36), (3780, 3850, .7), (4180, 4320, .6), (4400, 4480, .7), (4800, 4880, .6), (5100, 5230, .4)]


def opt(n, sinon): return sys.argv[sys.argv.index(n) + 1] if n in sys.argv else sinon


def pas_du(s):   # on ralentit et on repart en douceur, sur 60 m
    v = VITE
    for a, b, l in LENT: d = max(a - s, s - b, 0) / 60.; k = min(1., d); k = k * k * (3 - 2 * k); v = min(v, l + (VITE - l) * k)
    return v


def main():
    f = Path(sys.argv[1]); a, b = float(opt("--de", 0)), float(opt("--a", 5212)); W, H = map(int, opt("--taille", "1280x720").split("x")); page = fabriquer.page(ICI / "dist/japon", "niveau-japon").parent
    film = cv2.VideoWriter(str(f), cv2.VideoWriter_fourcc(*"VP90"), 30, (W, H)); assert film.isOpened(); t0 = time.time(); n = 0
    with essai.ouvrir(f"diag=1&fige&s={max(a, 5):.0f}&adversaires=0&vent=0&cable=0", dossier=page, taille=(W, H), avant="window.__couleurs = 1; ") as (p, _):
        essai.pas_a_pas(p); w, h = p.evaluate("[__b.W, __b.H]"); s = a
        p.evaluate("""s => { document.querySelectorAll('body > *:not(canvas)').forEach(e => { if (!e.querySelector('canvas')) e.style.display = 'none'; }); DIAG.course = null; TRAIN.p = 0; S.mode = 'essai'; MENU.ouvert = false; S.s = (s + LONG) % LONG; const vrai = dessiner; window.__film = async (s, v) => {
          S.s = (s + LONG) % LONG; if (MORCEAU.voulu(S.s) !== MORCEAU.ici) for (let i = 0; i < 600 && !(MORCEAU.L[MORCEAU.voulu(S.s)] || {}).pret; i++) { rangerMorceaux(); await new Promise(r => setTimeout(r, 50)); }
          S.v = S.vd = S.vL = 6.4; S.v2 = v * 30; poserImage(1 / 30); vrai(); const W = __b.W, H = __b.H, gl = renderer.getContext(), A = new Uint8Array(W * H * 4); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, A);
          const z = new Uint8Array(await new Response(new Blob([A]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer()); let o = ''; for (let i = 0; i < z.length; i += 32768) o += String.fromCharCode(...z.subarray(i, i + 32768)); return btoa(o); }; }""", a)
        for _ in range(40): p.evaluate("([s, v]) => __film(s, v)", [a, 0])
        while s < b:
            v = pas_du(s) * min(1, .15 + n / 90); s += v; im = np.frombuffer(zlib.decompress(base64.b64decode(p.evaluate("([s, v]) => __film(s, v)", [s, v]))), np.uint8).reshape(h, w, 4)[::-1, :, 2::-1]
            film.write(np.ascontiguousarray(im if (w, h) == (W, H) else cv2.resize(im, (W, H), interpolation=cv2.INTER_AREA))); n += 1
            if n % 300 == 0: print(f"{n} images, {s:.0f} m, {time.time() - t0:.0f} s", flush=True)
        print(n, "images,", p.evaluate("__erreurs"))
    film.release(); print(f.stat().st_size // 1024, "Ko")


if __name__ == "__main__": main()
