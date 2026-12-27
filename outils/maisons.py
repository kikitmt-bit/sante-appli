"""Regarder une maison seule, dessinée par le vrai moteur, avant de la poser dans un circuit : python outils/maisons.py club dossier [vue …]
Le module d'atelier/ (ici club.py) donne batir(origine, sens) et VUES : {nom: (caméra, regard, angle vertical[, cycliste (s, o)])}, dans le repère de la maison. Il fabrique dist/ s'il
manque, pose la maison sur un sol provisoire, et écrit une image par vue (1290 x 726). ~25 s de fabrication, ~15 s d'images ; --garder : ne pas refaire la maison."""
import base64, importlib, sys, zlib
from pathlib import Path
R = Path(__file__).resolve().parent.parent; sys.path[:0] = [str(R / "atelier"), str(R / "outils"), str(R)]
import numpy as np
from PIL import Image

GRAVIER, PRE, RIVE, EAU = (182, 178, 170), (130, 152, 92), (104, 132, 84), (96, 134, 150)
MONTER = """async () => { const b = await lireFichier('_maisons.gz', () => {}, './').then(deballer); FACADES.page.value = texture(await bitmap(await lireFichier('_facades.webp', () => {}, './')), {rg: true, ani: 4}); const L = [];
 for (const o of b.mailles) { const m = new THREE.Mesh(geometrie(o), MATIERES[o.matiere]); m.name = 'maison'; m.renderOrder = o.ordre; m.frustumCulled = false; m.matrixAutoUpdate = false; scene.add(m); L.push([o.matiere, o.i.length / 3]); }
 CIEL.montagnes.visible = CIEL.sommet.visible = false; return L; }"""
VOIR = """async ([p, c, f, v]) => { camera.position.set(...p); camera.up.set(0, 1, 0); camera.lookAt(...c); camera.fov = f; camera.updateProjectionMatrix(); const g = COUREUR.g;
 for (const o of scene.children) if (o.name !== 'maison' && o.name !== 'ciel') o.visible = !!v && (o === g || o.name === 'velo');
 if (v) { const h = Math.atan2(c[2] - p[2], c[0] - p[0]); g.position.set(v[0], 0, v[1]); g.rotation.set(0, Math.PI / 2 - h, 0); g.updateMatrixWorld(true); }
 dessiner(); const gl = renderer.getContext(), W = renderer.domElement.width, H = renderer.domElement.height, A = new Uint8Array(W * H * 4); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, A);
 const z = new Uint8Array(await new Response(new Blob([A]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer()); let o = ''; for (let i = 0; i < z.length; i += 32768) o += String.fromCharCode(...z.subarray(i, i + 32768)); return btoa(o); }"""


def fabriquer_maison(M):
    import batiment, emballage, motifs
    m = M.batir((0, 0), (1, 0)); sol = batiment.Maison(); sol.caches = m.caches; plat = lambda s, y, o, L, l, c, pas: sol.surface((s, y, o), (1, 0, 0), (0, 0, -1), (L, l), c, cache=False, pas=pas)
    plat(-40, 0, 13, 130, 13., GRAVIER, 1.); plat(-40, 0, 15.5, 130, 2.5, PRE, 2.5); sol.surface((-40, -1.1, 18.5), (1, 0, 0), np.array((0, 1.1, -3.)) / np.hypot(1.1, 3), (130, np.hypot(1.1, 3)), RIVE, cache=False, pas=2.5); plat(-900, -1.1, 900, 1800, 881.5, EAU, 60)
    for s, o, L, l in ((90, 15.5, 600, 900), (-640, 15.5, 600, 900), (-40, -20, 130, 800)): plat(s, 0, o, L, l, PRE, 60)
    p = emballage.Paquet(); n = batiment.emballer(p, [m.eclairer(), sol.eclairer()]); p.ecrire(R / "dist/_maisons.gz", 1); Image.fromarray(motifs.image(motifs.planche())).save(R / "dist/_facades.webp", "WEBP", lossless=True, exact=True); print("triangles, sol compris :", n)


def main():
    from essai import ouvrir, pas_a_pas
    import fabriquer
    a = [x for x in sys.argv[1:] if not x.startswith("--")]; M = importlib.import_module(a[0]); S = Path(a[1]); S.mkdir(parents=True, exist_ok=True); W, H = 1290, 726
    if not (R / "dist/index.html").exists(): fabriquer.page(R / "dist")
    if "--garder" not in sys.argv: fabriquer_maison(M)
    with ouvrir("leger=1&diag=1&morceaux=0&s=100", dossier=str(R / "dist"), taille=(W, H)) as (p, _):
        pas_a_pas(p); p.evaluate("t => { const e = document.createElement('script'); e.textContent = t; document.head.append(e); }", (R / "code/monde/maisons.js").read_text(encoding="utf-8")); p.evaluate(MONTER)
        for nom in a[2:] or M.VUES: c, r, f, *v = M.VUES[nom]; b = p.evaluate(VOIR, [c, r, f, v[0] if v else None]); Image.fromarray(np.frombuffer(zlib.decompress(base64.b64decode(b)), np.uint8).reshape(H, W, 4)[::-1, :, :3].copy()).save(S / f"{nom}.png")
        e = p.evaluate("[...__erreurs, ...renderer.info.programs.filter(q => q.diagnostics && !q.diagnostics.runnable).map(q => q.name)]"); assert not e, e


if __name__ == "__main__": main()
