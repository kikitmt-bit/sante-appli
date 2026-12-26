"""L'île grecque, combien de fois les plantes repeignent l'écran :   python outils/grece_surpeint.py [metre,metre…] [--soir, --nuit]   (sans mètre : toute la route, tous les 30 m, et les pires endroits)
Comme outils/japon_surpeint.py, pour les feuillages et les petites touffes : les points calculés, même vides, en nombre d'écrans. « au mieux » : si tout était parfaitement rangé du plus proche au plus lointain ;
« au pire » : si chaque carte se peignait en entier. Le vrai chiffre est entre les deux, près du premier (le jeu range les cartes). Au-delà de 1,5 écran, le vélo ralentit."""
import json, sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

ICI = Path(__file__).resolve().parent.parent; sys.path[:0] = [str(ICI / "outils")]
from essai import ouvrir, pas_a_pas

COMPTE = """s => { __b.pose(s, 3); dessiner(); const W = 960, H = 540, cible = new THREE.WebGLRenderTarget(W, H), gl = renderer.getContext(), A = new Uint8Array(W * H * 4), R = {triangles: renderer.info.render.triangles, dessins: renderer.info.render.calls};
  const lire = () => { gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, A); let t = 0; for (let i = 0; i < A.length; i += 4) t += A[i]; return +(t / (W * H)).toFixed(2); };
  const rendre = (L, vide) => { renderer.setRenderTarget(cible); if (vide) { renderer.setClearColor(0, 0); renderer.clear(); } S1.children = L; renderer.render(S1, camera); }, S1 = new THREE.Scene(); S1.autoUpdate = false; renderer.autoClear = false;
  const pleins = scene.children.filter(o => o.visible && o.isMesh && !o.material.transparent && ![MATIERES.feuilles, MATIERES.touffes].includes(o.material) && o.name !== 'ciel');
  for (const nom of ['feuilles', 'touffes']) { const M = MATIERES[nom], L = scene.children.filter(o => o.visible && o.material === M), c = M.clone(); c.onBeforeCompile = M.onBeforeCompile; c.uniforms = M.uniforms; c.fragmentShader = 'precision mediump float; void main() { gl_FragColor = vec4(1. / 255.); }'; Object.assign(c, {blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, transparent: true, depthWrite: false, depthFunc: THREE.LessEqualDepth});
    const compter = cache => { renderer.setRenderTarget(cible); renderer.setClearColor(0, 0); renderer.clear(); if (cache) { for (const o of [...pleins, ...L]) { o.__m = o.material; } S1.children = [...pleins, ...L]; const cw = []; for (const o of S1.children) { cw.push([o.material, o.material.colorWrite]); o.material.colorWrite = false; } renderer.render(S1, camera); for (const [m, v] of cw) m.colorWrite = true; }
      c.depthTest = cache; for (const o of L) o.material = c; S1.children = L; renderer.render(S1, camera); for (const o of L) o.material = M; return lire(); };
    R[nom] = {pire: compter(false), mieux: compter(true)}; if (L.length && gl.getError()) R[nom] = 'la mesure a échoué'; }
  renderer.autoClear = true; renderer.setRenderTarget(null); return R; }"""


def main():
    soir = next(("-" + h for h in ("soir", "nuit") if "--" + h in sys.argv), ""); a = [x for x in sys.argv[1:] if not x.startswith("--")]; C = json.loads((ICI / f"niveau-grece{soir}/circuit.json").read_text(encoding="utf-8")); P = {}; [P.setdefault([k for m, k in C["morceaux"]["suite"] if m <= s][-1], []).append(s) for s in ([float(x) for x in a[0].split(",")] if a else range(5, 4080, 30))]
    def voir(k):
        with ouvrir(f"leger=1&diag=1&vent=0&cable=0&adversaires=0&morceaux={k}", dossier=str(ICI / f"dist/grece{soir}"), taille=(960, 540)) as (p, _): p.evaluate("MORCEAU.suivant"); pas_a_pas(p); R = [(s, p.evaluate(COMPTE, s)) for s in P[k]]; assert not p.evaluate("__erreurs.length") and all(isinstance(r[n], dict) for _, r in R for n in ("feuilles", "touffes")), "la mesure a échoué"; return R
    with ThreadPoolExecutor(3) as E: R = [q for L in E.map(voir, sorted(P)) for q in L]
    if not a: R.sort(key=lambda q: -q[1]["feuilles"]["pire"] - q[1]["touffes"]["pire"]); print(len(R), "endroits ; les pires :"); R = R[:6]
    for s, r in R: print(s, json.dumps(r), flush=True)


if __name__ == "__main__": main()
