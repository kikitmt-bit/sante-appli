"""Regarder une bête avec les vraies matières du jeu : une planche de vues.   python outils/vie_photo.py vache [planche.png] [--vues …]
Pour aller vite, la page reste ouverte :   python outils/vie_photo.py --serveur &   (port 8799), puis les photos prennent une seconde."""
import base64, http.server, json, sys, urllib.request
from pathlib import Path

ICI = Path(__file__).resolve().parent; sys.path.insert(0, str(ICI)); PORT = 8799
JS = r"""() => { window.__vie = {
  moteur: null,
  /* o : {espece, vues: [{posture, plus: {os: [x, y, z]}, marche: phase ou null, allure, robe, cap (degrés), a (angle de l'œil), h, d, f, c: [x, y, z], bain, finesse: "pres" "milieu" "loin", net}], w, h, colonnes, fond, code} */
  async planche(o) {
    if (o.code) (0, eval)(o.code); if (o.neuf) ESPECES.clear(); const E = await lireEspece(o.espece), W = o.w || 640, H = o.h || 480, K = o.colonnes || 3, cv = document.createElement("canvas"), x = cv.getContext("2d"); cv.width = W * K; cv.height = H * Math.ceil(o.vues.length / K); x.imageSmoothingQuality = "high";
    const r = this.moteur = this.moteur || new THREE.WebGLRenderer({antialias: false, preserveDrawingBuffer: true}); r.setPixelRatio(1); const enfants = scene.children, t = IMAGE.taille.value.clone();
    const T = new Troupe(E, 1), sol = new THREE.Mesh(new THREE.PlaneGeometry(200, 200).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({color: o.fond || "#7FA457"})); scene.remove(T.g); const sc = new THREE.Scene(); sc.add(T.g); if (o.sol !== false) sc.add(sol);
    for (const [i, v] of o.vues.entries()) {
      const b = new Bete(E, {robe: v.robe || 0, cap: (v.cap || 0) * Math.PI / 180, posture: v.posture, taille: v.taille || 1, y: v.y || 0}), gros = v.net ? 1 : 2; if (v.allure) b.allure = v.allure; b.marche = v.marche == null ? 0 : 1; b.phase = v.marche || 0; for (const [k, a] of Object.entries(v.plus || {})) b.ajouter(k, ...a.map(z => z * Math.PI / 180)); b.avancer(0); if (v.bain) baigner(v.bain, b.bain);
      const cam = new THREE.PerspectiveCamera(v.f || 20, W / H, .05, 400), a = (v.a || 0) * Math.PI / 180, c = v.c || E.centre || [0, .75, 0], d = v.d || 10; cam.position.set(c[0] + Math.sin(a) * d, v.h == null ? 1.4 : v.h, c[2] + Math.cos(a) * d); cam.lookAt(...c); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
      b.loin = {pres: 1, milieu: 25, loin: 90}[v.finesse] || 1; T.poser([b]); if (v.finesse) {} IMAGE.taille.value.set(W * gros, H * gros); r.setSize(W * gros, H * gros, false); r.setClearColor(o.ciel || "#A9CBD6", 1); T.g.updateMatrixWorld(true); r.render(sc, cam);
      x.drawImage(r.domElement, 0, 0, W * gros, H * gros, i % K * W, Math.floor(i / K) * H, W, H);
    }
    IMAGE.taille.value.copy(t); T.jeter(); return cv.toDataURL("image/png"); }
}; }"""


def serveur():
    from essai import ouvrir
    with ouvrir("leger=1&diag=1&morceaux=0") as (p, _):
        p.evaluate(JS)
        class S(http.server.BaseHTTPRequestHandler):
            def log_message(s, *a): pass
            def do_POST(s):
                o = json.loads(s.rfile.read(int(s.headers["Content-Length"])))
                try: r = p.evaluate(o["js"], o.get("a")); e = p.evaluate("__erreurs.splice(0)")
                except Exception as x: r, e = None, [str(x)]
                d = json.dumps([r, e]).encode(); s.send_response(200); s.send_header("Content-Length", str(len(d))); s.end_headers(); s.wfile.write(d)
        print("prêt", flush=True); http.server.HTTPServer(("127.0.0.1", PORT), S).serve_forever()


def demander(js, a=None):
    r, e = json.load(urllib.request.urlopen(urllib.request.Request(f"http://127.0.0.1:{PORT}", json.dumps(dict(js=js, a=a)).encode()), timeout=300))
    if e: print("ERREURS", e)
    return r


def planche(espece, vues, fichier, **o):
    f = ICI.parent / "coureur" / f"vie-{espece}.gz"; d = next((ICI.parent / "dist").glob("coureur*")); (d / f.name).write_bytes(f.read_bytes())
    r = demander("o => __vie.planche(o)", dict(espece=espece, vues=vues, neuf=True, code=o.pop("code", None), **o)); Path(fichier).write_bytes(base64.b64decode(r.split(",")[1])) if r else None


VUES = [dict(cap=90), dict(cap=50, h=1.7), dict(cap=0), dict(cap=140, h=1.7), dict(cap=180), dict(cap=90, finesse="milieu")]
if __name__ == "__main__":
    if "--serveur" in sys.argv: serveur()
    else: planche(sys.argv[1], [dict(v, posture=sys.argv[3] if len(sys.argv) > 3 else None) for v in VUES], sys.argv[2])
