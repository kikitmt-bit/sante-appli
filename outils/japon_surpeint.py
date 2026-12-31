"""Combien de fois chaque point est peint, sur tout circuit en morceaux (le Japon d'abord, la voie verte depuis le 31/12) :   python outils/japon_surpeint.py [page] metre,metre… [v en m/s]
Pour les feuilles et l'herbe, dans l'ordre exact du jeu : les points calculés (même vides : une feuille ne se voit qu'à 50 %), en nombre d'écrans ; « au mieux » : si tout était parfaitement rangé du plus proche au plus lointain ; « sans rien cacher » : si chaque carte se peignait en entier.
C'est ce qui coûte sur l'écran du vélo (outils/velo/detail.py le mesure pour de vrai) : au-delà de 1,5 écran de feuilles, il ralentit."""
import sys
from pathlib import Path
ICI = Path(__file__).resolve().parent.parent; sys.path[:0] = [str(ICI), str(ICI / "outils"), str(ICI / "atelier")]
import essai; from alleger import ALLURE; from inspecter import morceaux
COMPTE = """([s, v]) => { const allure = ALLURE; __b.pose(s, 3); let R = {}; allure(v, () => { dessiner(); const W = 960, H = 540, cible = new THREE.WebGLRenderTarget(W, H), gl = renderer.getContext(), A = new Uint8Array(W * H * 4);
  const lire = () => { gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, A); let t = 0; for (let i = 0; i < A.length; i += 4) t += A[i]; return t / (W * H); }, vider = () => { renderer.setRenderTarget(cible); renderer.setClearColor(0, 0); renderer.clear(); };
  for (const nom of ['jfeuilles', 'jherbe']) { const M = MATIERES[nom], L = scene.children.filter(o => o.visible && o.material === M), copie = () => { const q = M.clone(); q.uniforms = M.uniforms; q.onBeforeCompile = M.onBeforeCompile; q.customProgramCacheKey = M.customProgramCacheKey; return q; }, c = copie(); c.fragmentShader = 'precision mediump float; void main() { gl_FragColor = vec4(1. / 255.); }'; Object.assign(c, {blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, transparent: true, depthWrite: false, depthFunc: THREE.LessEqualDepth});
    const p = copie(); p.colorWrite = false; const S1 = new THREE.Scene(); S1.autoUpdate = false;
    const deux = L.map(o => [c, p].map(m => { const q = new THREE.Mesh(o.geometry, m); q.frustumCulled = false; q.matrixWorld.copy(o.matrixWorld); q.matrixAutoUpdate = false; return q; })), passe = (q, d, n) => { q.geometry.setDrawRange(d, n); S1.children = [q]; renderer.render(S1, camera); };
    const tous = f => L.forEach((o, i) => { const b = o.userData.bloc; for (let j = 0; j < b.n; j++) f(deux[i], b.debuts[j] / b.octets, b.nombres[j]); }); renderer.autoClear = false; const r = {cartes: 0};
    vider(); c.depthTest = false; tous((d, a, n) => { passe(d[0], a, n); r.cartes += n / 6; }); r.sansRienCacher = lire(); c.depthTest = true;
    vider(); tous((d, a, n) => passe(d[1], a, n)); tous((d, a, n) => passe(d[0], a, n)); r.auMieux = lire();
    vider(); tous((d, a, n) => { for (let j = 0; j < n; j += 24) { const k = Math.min(24, n - j); passe(d[0], a + j, k); passe(d[1], a + j, k); } }); r.vrai = lire();
    for (const o of L) o.geometry.setDrawRange(0, Infinity); for (const k in r) r[k] = +r[k].toFixed(2); R[nom] = r; }
  renderer.autoClear = true; renderer.setRenderTarget(null); renderer.setClearColor(0x327AB5); }); return R; }""".replace("ALLURE", ALLURE)


def principal():
    a = sys.argv[1:]; page = Path(a.pop(0)) if not a[0][0].isdigit() else ICI / "dist/japon"; M = [float(x) for x in a[0].split(",")]; v = float(a[1]) if len(a) > 1 else 12.5; ROULES = {k: (x, y) for x, y, k in reversed(morceaux(str(page))[0])}
    for k in sorted(ROULES):
        if not any(ROULES[k][0] <= m < ROULES[k][1] for m in M): continue
       
        with essai.ouvrir(f"diag=1&fige&s={max(ROULES[k][0], 5)}&adversaires=0&morceaux={k}", dossier=page, taille=(960, 540)) as (p, _):
            p.evaluate("(async () => { const k = +PARAMS.get('morceaux'); for (let i = 0; i < 900 && !(MORCEAU.L[k] && MORCEAU.L[k].pret); i++) { rangerMorceaux(); await new Promise(r => setTimeout(r, 100)); } })()"); essai.pas_a_pas(p); p.set_default_timeout(200000)
            for m in M:
                if ROULES[k][0] <= m < ROULES[k][1]: r = p.evaluate(COMPTE, [m, v]); print(f"{m:.0f} m", *(f"{n} {q['cartes']:.0f} cartes : {q['vrai']} écran (au mieux {q['auMieux']}, sans rien cacher {q['sansRienCacher']})" for n, q in r.items()), sep=" | ", flush=True)


if __name__ == "__main__": sys.stdout.reconfigure(encoding="utf8"); principal()
