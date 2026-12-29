"""Ouvre Bulle B dans un Chrome sans fenêtre, sans le vrai serveur ni le vrai vélo (il faut : pip install playwright, et Chrome).

    from essai import ouvrir
    with ouvrir("leger=1&diag=1&morceaux=0") as (page, serveur): page.evaluate("...")

`serveur.recu` : ce que le jeu a envoyé à /api/… ; `serveur.reponses["/api/moi"]` : ce qu'on lui répond (vide au départ : hors ligne).
Sans internet ou sans Chrome installé (une session en ligne) : BULLE_THREE = le dossier du paquet npm three@0.128.0, BULLE_CHROME = un Chromium.
Une page faite ailleurs : dossier=. Le jeu avance tout seul ; pas_a_pas(page) fige l'horloge et le hasard, une image à la fois (__b.pose(mètre))."""
import contextlib, functools, http.server, json, os, re, sys, threading
from pathlib import Path

ICI = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ICI))
import fabriquer

DEHORS = ("https://cdnjs.cloudflare.com/", "https://cdn.jsdelivr.net/", "https://fonts.googleapis.com/", "https://fonts.gstatic.com/")
AVANT = """window.__erreurs = []; addEventListener('error', e => __erreurs.push(e.message)); addEventListener('unhandledrejection', e => __erreurs.push(String(e.reason)));
{ let g = 12345; Math.random = () => (g = (g * 16807) % 2147483647) / 2147483647; }"""


class Serveur(http.server.SimpleHTTPRequestHandler):
    recu, reponses = [], {}

    def log_message(self, *a):
        pass

    def api(self, corps):
        chemin = self.path.split("?")[0]
        if not chemin.startswith("/api/"):
            return False
        self.recu.append((self.command, self.path, corps))
        r = self.reponses.get(chemin)
        o = json.dumps(r).encode() if r is not None else b""
        self.send_response(200 if r is not None else 404)
        self.send_header("content-type", "application/json")
        self.send_header("content-length", str(len(o)))
        self.end_headers()
        self.wfile.write(o)
        return True

    def do_GET(self):
        if not self.api(""):
            super().do_GET()

    def do_POST(self):
        n = int(self.headers.get("content-length") or 0)
        self.api(self.rfile.read(n).decode("utf-8", "replace"))


def trois_local(page):
    """three.js r128 lu dans le dossier BULLE_THREE, à la place des deux adresses d'internet (rien, sans ce réglage)"""
    d = os.environ.get("BULLE_THREE")
    if d:
        page.route(re.compile(r"https://(cdnjs\.cloudflare\.com/ajax/libs/three\.js/r128|cdn\.jsdelivr\.net/npm/three@0\.128\.0)/"),
                   lambda r: r.fulfill(path=str(Path(d) / (r.request.url.split("@0.128.0/")[1] if "@0.128.0/" in r.request.url else "build/three.min.js")), content_type="text/javascript"))


@contextlib.contextmanager
def ouvrir(adresse="", dossier=None, taille=(1920, 1080), reponses=None, avant="", attendre=True, tactile=False, reglages=()):
    from playwright.sync_api import sync_playwright
    dossier = Path(dossier) if dossier else fabriquer.page(ICI / "dist").parent
    S = type("S", (Serveur,), {"recu": [], "reponses": reponses or {}})
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(S, directory=str(dossier)))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    try:
        with sync_playwright() as p:
            chrome = os.environ.get("BULLE_CHROME")
            nav = p.chromium.launch(**({"executable_path": chrome} if chrome else {"channel": "chrome"}), headless=True, args=["--ignore-gpu-blocklist", "--enable-gpu"] + (["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] if chrome else []) + list(reglages))
            page = nav.new_page(viewport={"width": taille[0], "height": taille[1]}, has_touch=tactile)
            page.set_default_timeout(90000)
            page.add_init_script(AVANT + avant)
            page.route("**/*", lambda r: r.continue_() if r.request.url.startswith(("http://127.0.0.1", "http://localhost:", "blob:", "data:") + DEHORS) else r.abort())
            trois_local(page)
            page.goto(f"http://127.0.0.1:{srv.server_address[1]}/?{adresse}")
            if attendre:
                page.wait_for_function("window.__erreurs.length || typeof COUREUR !== 'undefined' && (COUREUR.etat === 'echec' || CHANTIER.pret && COUREUR.etat === 'pret')", timeout=120000)   # un ordinateur occupé ailleurs met plus de 30 s : ce n'est pas une panne
                assert not page.evaluate("__erreurs.length"), page.evaluate("__erreurs")
                assert page.evaluate("COUREUR.etat") == "pret", page.evaluate("COUREUR.erreur")
            yield page, S
            nav.close()
    finally:
        srv.shutdown()
        srv.server_close()


PAS = """async () => {
  let suite = null, t = performance.now(); window.requestAnimationFrame = f => { suite = f; return 1; }; regler = () => {}; if (typeof horsAppel !== "undefined") horsAppel = false; await new Promise(r => setTimeout(r, 200));
  const image = () => { const f = suite; suite = null; t += 34; (f || boucle)(t); };
  __diag.course(0, 1e9, 0); image(); DIAG.course.v = 6; for (let k = 0; k < 150; k++) { S.s = 100; image(); }
  const gl = renderer.getContext(), W = renderer.domElement.width, H = renderer.domElement.height;
  window.__b = {W, H, image, pose(s, n = 8) { __aller(s); for (let k = 0; k < n; k++) { S.s = s; image(); } },
    async photo(s) { __b.pose(s, 3); dessiner(); const n = W * H * 4, A = new Uint8Array(n), B = new Uint8Array(n / 4 * 3); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, A);
      for (let i = 0, j = 0; i < n; i += 4) { B[j++] = A[i]; B[j++] = A[i + 1]; B[j++] = A[i + 2]; }
      const z = new Uint8Array(await new Response(new Blob([B]).stream().pipeThrough(new CompressionStream("deflate"))).arrayBuffer()); let o = ""; for (let i = 0; i < z.length; i += 32768) o += String.fromCharCode(...z.subarray(i, i + 32768)); return btoa(o); }};
  return {W, H, leger: LEGER, erreurs: __erreurs}; }"""


def pas_a_pas(page):
    page.evaluate("() => { renderer.domElement.addEventListener('webglcontextlost', () => { window.__perdu = true; }); }")
    return page.evaluate(PAS)


def perdue(page):
    """la carte graphique du PC a lâché en route (mémoire pleine) : les images suivantes étaient vides, sans aucune erreur, et un outil qui compte ce qui se voit croyait que rien ne se voit (29/12 : un morceau du petit col vidé)"""
    return page.evaluate("() => !!window.__perdu || renderer.getContext().isContextLost()")


def reprendre(faire, fois=3):
    """refaire une mesure perdue en route ; au bout de trois, s'arrêter"""
    for i in range(fois):
        try: return faire()
        except Perdue as e:
            if i == fois - 1: raise
            print("à refaire :", e, flush=True)


class Perdue(Exception): pass


def photo(page, metre):
    """l'image à ce mètre du tour, point par point (numpy, hauteur x largeur x 3)"""
    import base64, zlib, numpy as np
    W, H = page.evaluate("[__b.W, __b.H]")
    return np.frombuffer(zlib.decompress(base64.b64decode(page.evaluate("s => __b.photo(s)", metre))), np.uint8).reshape(H, W, 3)[::-1]
