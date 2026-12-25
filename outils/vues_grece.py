"""Regarder l'île grecque, dessinée par le vrai jeu : python outils/vues_grece.py dossier [vue …] [--h=540] [--leger] [--detail : les triangles de chaque matière]
Une vue : 1200 = la caméra du jeu au mètre 1200 du parcours, cycliste compris ; 1200r, 1200g, 1200d : l'œil au même endroit, en se retournant, à gauche, à droite ; 1200v : devant, sans cycliste ;
x,y,z:x2,y2,z2 = un œil posé n'importe où (mètres du pays) qui regarde un point ; on peut finir par :angle. Il lit dist/grece (python fabriquer.py). On ne charge que les morceaux du décor qu'il faut."""
import base64, json, re, sys, zlib
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
R = Path(__file__).resolve().parent.parent; sys.path[:0] = [str(R / "outils"), str(R)]
import numpy as np
from PIL import Image

VOIR = """async ([s, sens, oeil]) => { const n = COUREUR.g; if (sens === '') __b.pose(s, 60); else { __b.pose(s, 3); n.visible = false; for (const o of scene.children) if (/velo|tache|feux|fantome/.test(o.name)) o.visible = false;
  if (oeil) { camera.position.set(oeil[0], oeil[1], oeil[2]); camera.up.set(0, 1, 0); camera.lookAt(oeil[3], oeil[4], oeil[5]); camera.fov = oeil[6] || 52; }
  else { const a = at(s), f = {v: 0, r: Math.PI, g: -1.45, d: 1.45}[sens], h = a.h + f; camera.position.set(a.x, a.y + 1.75, a.z); camera.up.set(0, 1, 0); camera.lookAt(a.x + Math.sin(h) * 20, a.y + (sens === 'v' ? 1.6 : .8), a.z - Math.cos(h) * 20); camera.fov = sens === 'v' || sens === 'r' ? 54 : 64; }
  camera.updateProjectionMatrix(); BLOCS.vue = BLOCS.vueCartes = null; }
  dessiner(); const gl = renderer.getContext(), W = renderer.domElement.width, H = renderer.domElement.height, A = new Uint8Array(W * H * 4); dessiner(); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, A); n.visible = true;
  const z = new Uint8Array(await new Response(new Blob([A]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer()); let o = ''; for (let i = 0; i < z.length; i += 32768) o += String.fromCharCode(...z.subarray(i, i + 32768)); const q = {}; for (const M of BLOCS.liste) { const k = Object.keys(MATIERES).find(k => MATIERES[k] === M.material) || M.name; q[k] = (q[k] || 0) + Math.round(M.userData.bloc.vus / 3); } return [btoa(o), W, H, renderer.info.render.triangles, renderer.info.render.calls, q]; }"""


def lire(nom, C, X):
    """-> (mètre, sens, œil), et le morceau de décor qui le montre"""
    if ":" in nom: v = [float(q) for q in nom.replace(":", ",").split(",")]; s = int(np.hypot(X[0] - v[0], X[1] - v[2]).argmin()); return (s, "o", v), nom
    s, sens = re.fullmatch(r"(\d+)([rgdv]?)", nom).groups(); return (int(s), sens, None), nom


def main():
    from essai import ouvrir, pas_a_pas
    a = [x for x in sys.argv[1:] if not x.startswith("--")]; h = next((x[4:] for x in sys.argv if x.startswith("--h=")), "726"); S = Path(a[0]); S.mkdir(parents=True, exist_ok=True); C = json.loads((R / "niveau-grece/circuit.json").read_text(encoding="utf-8")); X = np.frombuffer((R / "niveau-grece/route.bin").read_bytes(), "<f4").reshape(10, -1); P = {}
    for i, nom in enumerate(a[1:]): v, n = lire(nom, C, X); P.setdefault([k for m, k in C["morceaux"]["suite"] if m <= v[0]][-1], []).append((v, n if ":" not in n else f"oeil{i}"))
    def voir(k):
        with ouvrir(f"leger={int('--leger' in sys.argv)}&diag=1&s=30&vent=0&cable=0&morceaux={k}", dossier=str(R / "dist/grece"), taille=(int(int(h) * 16 / 9), int(h))) as (p, _):
            p.evaluate("MORCEAU.suivant"); pas_a_pas(p); L = []
            for v, nom in P[k]: b, W, H, t, d, q = p.evaluate(VOIR, list(v)); Image.fromarray(np.frombuffer(zlib.decompress(base64.b64decode(b)), np.uint8).reshape(H, W, 4)[::-1, :, :3].copy()).save(S / f"{nom}.png"); L.append(f"{nom} : {t} triangles, {d} dessins" + ("  " + " ".join(f"{a}:{n}" for a, n in sorted(q.items(), key=lambda e: -e[1]) if n) if "--detail" in sys.argv else ""))
            return L + [f"morceau {k}, erreurs : " + str(p.evaluate("[...__erreurs, ...renderer.info.programs.filter(q => q.diagnostics && !q.diagnostics.runnable).map(q => q.name + ' ' + q.diagnostics.programLog + q.diagnostics.vertexShader.log + q.diagnostics.fragmentShader.log)]"))]
    with ThreadPoolExecutor(3) as E: [print(*L, sep="\n", flush=True) for L in E.map(voir, sorted(P))]


if __name__ == "__main__": main()
