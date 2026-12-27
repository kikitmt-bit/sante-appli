"""Refait les images du menu : la vraie route, sans cycliste, dans chaque ambiance.   python outils/images_menu.py [neige nuit …]   (~10 s par ambiance)

    menu/velo-col-<ambiance>.webp (1840 x 640)   la grande case de l'accueil et du salon
    menu/velo-col-p.webp (480 x 270)             la vignette des sorties
    menu/heures.webp                             les petites vues du choix de l'heure, côte à côte (232 x 168 chacune)
À refaire quand la route, le relief ou une ambiance change."""
import base64, sys, zlib
import numpy as np
from PIL import Image
from essai import ICI, ouvrir, pas_a_pas
sys.path.insert(0, str(ICI / "atelier")); from col_roules import lequel

# mètre, écart à droite, hauteur ; mètre visé, écart, hauteur ; champ : la montée, le muret, la vallée, le puy de Dôme. La nuit, la même route plus loin, face à la lune
VUE = [922, 2.2, 3.4, 985, 3, 3, 48]; PHARE = 935; LUNE = dict(vue=[1338, 3, 3.6, 1392, 1, 6, 50], phare=1352); ORDRE = ["brume", "jour", "soir", "nuit", "neige"]; W, H, K = 1840, 640, 2
PRENDRE = """async ([[m, c, h, m2, c2, h2, f], phare, W, H]) => {
  const lieu = (m, c, h) => { const a = at(m), x = a.x + Math.cos(a.h) * c, z = a.z + Math.sin(a.h) * c; return [x, hauteur(x, z) + h, z]; };
  window.requestAnimationFrame = () => 1; __b.pose(phare); COUREUR.g.visible = false; scene.traverse(o => { if (/tache|feux|fantome/.test(o.name)) o.visible = false; });
  IMAGE.demi.value.set(W / 2, H / 2); IMAGE.taille.value.set(W, H); renderer.setSize(W, H, false);
  camera.position.set(...lieu(m, c, h)); camera.up.set(0, 1, 0); camera.lookAt(...lieu(m2, c2, h2)); camera.fov = f; camera.aspect = W / H; camera.updateProjectionMatrix(); dessiner();
  const gl = renderer.getContext(), A = new Uint8Array(W * H * 4); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, A);
  const z = new Uint8Array(await new Response(new Blob([A]).stream().pipeThrough(new CompressionStream("deflate"))).arrayBuffer()); let o = ""; for (let i = 0; i < z.length; i += 32768) o += String.fromCharCode(...z.subarray(i, i + 32768)); return btoa(o); }"""


def une(nom, vue=VUE, phare=PHARE, dossier=ICI / "dist", plus="", avant=None):
    """la vue, à cette heure ; avant(p) : ce qu'on règle dans la page juste avant l'image"""
    k = lequel(phare)
    with ouvrir(f"leger=0&diag=1&veille=0&vent=0&cable=0&h=1080&morceaux={k}&s={phare}&ambiance={nom}{plus}", dossier=dossier) as (p, _):
        p.wait_for_function("k => MORCEAU.L[k] && MORCEAU.L[k].pret", arg=k); pas_a_pas(p); avant and avant(p); a = np.frombuffer(zlib.decompress(base64.b64decode(p.evaluate(PRENDRE, [vue, phare, W * K, H * K]))), np.uint8).reshape(H * K, W * K, 4)[::-1, :, :3]; assert not p.evaluate("__erreurs.length")
    return Image.fromarray(a).resize((W, H), Image.LANCZOS)


if __name__ == "__main__":
    ou = next((a[7:] for a in sys.argv if a[:7] == "--page="), "dist"); sys.argv = [a for a in sys.argv if a[:2] != "--"]   # --page=dist/col-repeint : une page déjà faite
    M = ICI / "menu"; I = {n: une(n, dossier=ICI / ou, **(LUNE if n == "nuit" else {})) if n in (sys.argv[1:] or ORDRE) else Image.open(M / f"velo-col-{n}.webp").convert("RGB") for n in ORDRE}; bande = Image.new("RGB", (232 * len(ORDRE), 168))
    for k, (n, im) in enumerate(I.items()):
        if n in (sys.argv[1:] or ORDRE): im.save(M / f"velo-col-{n}.webp", quality=88, method=6)
        bande.paste(im.crop((760, 20, 760 + 580, 20 + 420)).resize((232, 168), Image.LANCZOS), (232 * k, 0)); print(n, (M / f"velo-col-{n}.webp").stat().st_size // 1024, "Ko")
    bande.save(M / "heures.webp", quality=88, method=6)
    if "jour" in (sys.argv[1:] or ORDRE): I["jour"].crop((500, 0, 1638, 640)).resize((480, 270), Image.LANCZOS).save(M / "velo-col-p.webp", quality=86, method=6)
