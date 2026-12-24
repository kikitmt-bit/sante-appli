"""Regarder le passage de la voie verte, dessiné par le vrai jeu : python outils/vues_voie.py dossier [vue …] [--jeu]
Une vue = le nom d'une seconde de la vidéo (t40) : l'œil à 1,6 m sur le chemin, qui regarde devant. --jeu : la caméra du jeu, cycliste compris, au même endroit. Il lit dist/voie-verte (python fabriquer.py).
u4530 : au mètre 4530 de l'axe ; u4530r : en se retournant ; u4530g, u4530d : en regardant à gauche, à droite. On ne charge que les morceaux du décor qu'il faut.
--accueil : refait l'image du menu de la page d'essai (niveau-voie-verte/accueil.webp)."""
import base64, json, re, sys, zlib
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
R = Path(__file__).resolve().parent.parent; sys.path[:0] = [str(R / "outils"), str(R)]
import numpy as np
from PIL import Image

# seconde de la vidéo : mètre depuis l'endroit où l'on apparaît, écart à droite du milieu ; où l'on regarde : mètres devant, écart, hauteur ; angle vertical
VUES = {"t02": (13, 0, 25, .5, 1.6, 52), "t04": (17, -.5, 25, -3, 1.8, 52), "t08": (36, 0, 22, -2.5, 2., 52), "t12": (52, 0, 22, -1, 2., 52), "t17": (72, 0, 20, 0, 1.8, 52), "t21": (89, 0, 18, .5, 1.6, 52), "t25": (99, 0, 16, .5, 1.6, 52), "t27": (107, 0, 16, 0, 1.6, 52), "t30": (122, 0, 18, 0, 1.6, 52),
        "t36": (142, 0, 20, 0, 1.6, 52), "t40": (158, 0, 20, 0, 1.6, 52), "t45": (178, 0, 20, 0, 1.6, 52), "t50": (200, 0, 20, 0, 1.6, 52), "t56": (226, 0, 20, 0, 1.6, 52), "t62": (262, 0, 20, 0, 1.6, 52), "t68": (300, 0, 22, .5, 1.6, 52), "t74": (338, 0, 20, 0, 1.6, 52), "t80": (374, 0, 20, 0, 1.6, 52), "t88": (398, 0, 20, 0, 1.6, 52), "t96": (420, 0, 20, 0, 1.6, 52), "t104": (452, 0, 20, 0, 1.6, 52),
        # le coteau, le viaduc d'Abrest, le petit pont, le bois ; « r » : en se retournant
        "c1": (2945, 0, 22, 0, 1.6, 52), "c2": (3030, 0, 24, -1, 2., 52), "c3": (3110, 0, 22, -.5, 1.8, 52), "c4": (3172, 0, 22, 0, 1.8, 52), "c5": (3222, 0, 30, 3, 2.4, 52),
        "v1": (3236, 0, 45, 9, 6.5, 58), "v2": (3262, 0, 34, 5, 7.5, 62), "v3": (3281, 0, 22, -4, 5.5, 64), "v4": (3291, .3, 9, -9, 6.5, 70), "v5r": (3335, 0, -34, 4, 7., 62), "v6r": (3365, 0, -50, 0, 6., 56), "banc": (3240, -.6, 9, 9, 1.6, 60),
        "d1": (3330, 0, 22, 0, 1.8, 52), "d2": (3410, 0, 22, 0, 1.8, 52), "d3": (3480, 0, 22, 0, 1.8, 52), "d4": (3550, 0, 22, -.5, 1.8, 52),
        "p1": (3574, .3, 22, -5, 2.4, 56), "p2": (3587, .3, 9, -8, 2.2, 62), "p3": (3590, -.6, 7, 2.5, .8, 60), "p4r": (3612, 0, -15, -5, 2., 58),
        "e1": (3632, 0, 22, 0, 1.8, 52), "e2": (3700, 0, 22, 0, 1.8, 52), "e3": (3780, 0, 22, 0, 1.8, 52), "e4": (3855, 0, 22, .5, 1.8, 52), "e5": (3910, 0, 22, 1, 2., 52), "e6": (3985, 0, 22, 0, 1.8, 52), "e7": (4030, 0, 22, 0, 1.8, 52)}
VOIR = """async ([v, jeu]) => { v[0] += LONG - ELAN; const n = COUREUR.g; if (jeu) __b.pose(v[0], 60); else { __b.pose(v[0], 3); n.visible = false; for (const o of scene.children) if (/velo|tache|feux|fantome/.test(o.name)) o.visible = false;
  const milieu = (m, d) => { const a = at(m), e = d - .7 + entre(PISTE.LIGNE, m) * 0; return [a.x + Math.cos(a.h) * e, hauteur(a.x + Math.cos(a.h) * e, a.z + Math.sin(a.h) * e), a.z + Math.sin(a.h) * e]; };
  const p = milieu(v[0], v[1]), c = milieu(v[0] + v[2], v[3]); camera.position.set(p[0], p[1] + 1.65, p[2]); camera.up.set(0, 1, 0); camera.lookAt(c[0], c[1] + v[4], c[2]); camera.fov = v[5]; camera.updateProjectionMatrix(); dessiner(); }
  const gl = renderer.getContext(), W = renderer.domElement.width, H = renderer.domElement.height, A = new Uint8Array(W * H * 4); if (jeu) dessiner(); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, A); n.visible = true;
  const z = new Uint8Array(await new Response(new Blob([A]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer()); let o = ''; for (let i = 0; i < z.length; i += 32768) o += String.fromCharCode(...z.subarray(i, i + 32768)); return [btoa(o), W, H, renderer.info.render.triangles, renderer.info.render.calls]; }"""


def accueil():
    """l'image de la grande case du menu (1840 x 640) : le club et l'Allier, sans cycliste"""
    from essai import ouvrir, pas_a_pas
    import images_menu as I
    with ouvrir("leger=0&diag=1&veille=0&vent=0&cable=0&h=1080", dossier=R / "dist/voie-verte") as (p, _):
        pas_a_pas(p); d = p.evaluate("LONG - ELAN"); W, H, K = I.W, I.H, 2; a = np.frombuffer(zlib.decompress(base64.b64decode(p.evaluate(I.PRENDRE, [[d + 31, 4.6, 2.6, d + 62, -1.5, 3.2, 40], 200, W * K, H * K]))), np.uint8).reshape(H * K, W * K, 4)[::-1, :, :3]
    Image.fromarray(a).resize((W, H), Image.LANCZOS).save(R / "niveau-voie-verte/accueil.webp", quality=88, method=6)


def vue(nom):
    if nom in VUES: return VUES[nom]
    u, sens = re.fullmatch(r"u(\d+)([rgd]?)", nom).groups(); return (int(u) - 15.5, *{"": (0, 22, 0), "r": (0, -22, 0), "g": (.6, 9, -9), "d": (-.6, 9, 9)}[sens], 1.8, 64 if sens in "gd" and sens else 54)


def main():
    if "--accueil" in sys.argv: return accueil()
    from essai import ouvrir, pas_a_pas
    a = [x for x in sys.argv[1:] if not x.startswith("--")]; jeu = "--jeu" in sys.argv; S = Path(a[0]); S.mkdir(parents=True, exist_ok=True); C = json.loads((R / "niveau-voie-verte/circuit.json").read_text(encoding="utf-8")); P = {}
    for nom in a[1:] or VUES: s = (vue(nom)[0] - C["elan"]) % (C["morceaux"]["suite"][-1][0] + 16); P.setdefault([k for m, k in C["morceaux"]["suite"] if m <= s][-1], []).append(nom)   # quelle vue, dans quel morceau
    def voir(k):
        with ouvrir(f"leger=0&diag=1&s=30&vent=0&cable=0&morceaux={k}", dossier=str(R / "dist/voie-verte"), taille=(1290, 726)) as (p, _):
            p.evaluate("MORCEAU.suivant"); pas_a_pas(p); L = []
            for nom in P[k]: b, W, H, t, d = p.evaluate(VOIR, [vue(nom), jeu]); Image.fromarray(np.frombuffer(zlib.decompress(base64.b64decode(b)), np.uint8).reshape(H, W, 4)[::-1, :, :3].copy()).save(S / f"{nom}{'j' if jeu else ''}.png"); L.append(f"{nom} : {t} triangles, {d} dessins")
            return L + [f"morceau {k}, erreurs : " + str(p.evaluate("[...__erreurs, ...renderer.info.programs.filter(q => q.diagnostics && !q.diagnostics.runnable).map(q => q.name)]"))]
    with ThreadPoolExecutor(2) as E: [print(*L, sep="\n", flush=True) for L in E.map(voir, sorted(P))]


if __name__ == "__main__": main()
