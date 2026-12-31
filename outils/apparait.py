"""Ce qui apparaît sous les yeux en roulant (Kiki, 28/12 : « la végétation, on la voit apparaître ») : la caméra ne bouge pas ; on compare l'image à celle qu'on aurait avec les distances de 3 m plus tôt.
    python outils/apparait.py dossier [pas=60] [de=0 a=fin] [recul=3] [images=dossier] [plus="&penche=0"]      tous les circuits (30/12) ; dossier : une page déjà faite (dist, dist/col-repeint)
Par endroit : combien de points changent (sur 921 600), la plus grosse tache, et la part de l'herbe ; un point compte quand il change de plus de 24 sur 255. images= : la vue, ce qui vient d'apparaître en rose."""
import base64, sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import cv2, numpy as np
ICI = Path(__file__).resolve().parent.parent; sys.path[:0] = [str(ICI), str(ICI / "outils"), str(ICI / "atelier")]
import essai
from inspecter import morceaux

PLUS = next((a[5:] for a in sys.argv if a.startswith("plus=")), "")   # un réglage de plus dans l'adresse : plus="&penche=0"
VOIR = """() => { const R = {value: new THREE.Vector3()}, h = [MATIERES.jherbe, MATIERES.touffes].find(m => m && BLOCS.liste.some(M => M.material === m)), F_ = MATIERES.jherbe === h ? MATIERES.jfeuilles : MATIERES.feuilles, f = new THREE.Vector3(), OEIL = "#define OEIL cameraPosition"; for (const m of [h, F_]) { const v0 = m.vertexShader; if (!v0.includes(OEIL)) { if (m === MATIERES.jherbe || m === MATIERES.jfeuilles && (typeof GRANDIR === 'string' || m.vertexShader.includes('OEIL'))) throw "les plantes ne grandissent plus comme avant : voir apparait.py, et GRANDIR dans col.js"; m.uniforms.uRecul = R; continue; }
    m.uniforms.uRecul = R; m.vertexShader = v0.replace(OEIL, "uniform highp vec3 uRecul;\\n#define OEIL (cameraPosition + uRecul)"); m.needsUpdate = true; }
  const lister = (r, quoi) => { plansDe(camera); camera.getWorldDirection(f); f.y = 0; f.normalize().multiplyScalar(-r); const p = camera.position, s = S.s, x = p.x + f.x, y = p.y, z = p.z + f.z; S.s = s - r; BLOCS.bout = auxYeux(x, y, z); S.s = s;
    for (const M of BLOCS.liste) if (quoi(M)) listerBloc(M.userData.bloc, x, y, z); for (const M of BLOCS.cartes) if (quoi(M)) rangerCartes(M, x, y, z); };
  const gl = renderer.getContext(), lire = () => { RENDU_TOT.pret = false; dessiner(); const {W, H} = __b, A = new Uint8Array(W * H * 4); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, A); let o = ""; for (let i = 0; i < A.length; i += 32768) o += String.fromCharCode(...A.subarray(i, i + 32768)); return btoa(o); };
  window.__apparait = (s, r) => { R.value.set(0, 0, 0); __b.pose(s, 20); const d0 = dessiner, tout = () => true, herbe = M => M.material === h; lister(0, tout); const a = lire(); let tri = renderer.info.render.triangles; const loin = () => R.value.copy(f), ici = () => R.value.set(0, 0, 0); lister(r, tout); loin(); const c = lire(); const F = F_; ici(); lister(0, tout); lister(r, herbe); F.uniforms.uRecul = {value: new THREE.Vector3()}; loin(); const b = lire(); F.uniforms.uRecul = R; R.value.set(0, 0, 0); lister(0, tout); return [__b.W, __b.H, a, b, c, tri]; }; }"""


def taches(a, b):
    e = (np.abs(a.astype(int) - b).max(2) > 24).astype("u1"); n, _, st, _ = cv2.connectedComponentsWithStats(cv2.dilate(e, np.ones((3, 3), "u1"))); return int(e.sum()), int(st[1:, 4].max()) if n > 1 else 0, e


def morceau(d, k, M, recul, images):
    L = []
    with essai.ouvrir(f"leger=1&diag=1&morceaux={k}&s={M[0]:.0f}&vent=0&cable=0&veille=0&adversaires=0{PLUS}", dossier=d, taille=(1280, 720)) as (p, _):
        p.wait_for_function("k => MORCEAU.L[k] && MORCEAU.L[k].pret", arg=k); essai.pas_a_pas(p); p.evaluate('s => __b.pose(s, 20)', M[0]); p.evaluate(VOIR)   # se placer d'abord : le décor affiché est celui de l'endroit
        for m in M:
            w, h, *I, tri = p.evaluate("([s, r]) => __apparait(s, r)", [m, recul]); A, B, C = (np.frombuffer(base64.b64decode(i), "u1").reshape(h, w, 4)[::-1, :, 2::-1] for i in I); (nh, th, _), (n, t, e) = taches(A, B), taches(A, C); L.append((int(m), n, t, nh, th, tri))
            if images: X = A.copy(); X[e > 0] = (200, 0, 255); cv2.imwrite(str(Path(images) / f"{int(m):04d}.jpg"), np.vstack([A, X]))
        if essai.perdue(p): raise essai.Perdue(f"morceau {k}, des images vides")   # sinon l'outil dirait 0 partout
        assert not p.evaluate("__erreurs.length"), p.evaluate("__erreurs")
    return L


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf8"); O = dict(a.split("=", 1) for a in sys.argv[2:] if "=" in a); g = lambda n, v: float(O.get(n, v)); images = O.get("images"); images and Path(images).mkdir(parents=True, exist_ok=True)
    T, LONG = morceaux(sys.argv[1]); M = [float(m) for m in np.arange(max(g("de", 0), 5), g("a", LONG), g("pas", 60 * LONG / 2197))]; P = [(k, [m for m in M if a <= m < b]) for a, b, k in T]
    with ThreadPoolExecutor(2) as E: L = sorted(r for R in E.map(lambda q: essai.reprendre(lambda: morceau(sys.argv[1], *q, g("recul", 3), images)), [q for q in P if q[1]]) for r in R)
    for m, n, t, nh, th, tri in L: print(f"{m:5d} m : {n:6d} points, plus grosse tache {t:5d} | l'herbe seule {nh:6d}, {th:5d} | {tri} triangles")
    q = np.array(L, float).mean(0); print(f"en moyenne : {q[1]:.0f} points, tache {q[2]:.0f} | l'herbe {q[3]:.0f}, {q[4]:.0f} | {q[5]:.0f} triangles")
