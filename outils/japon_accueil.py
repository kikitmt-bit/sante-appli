"""L'image du menu du parcours japonais (niveau-japon/accueil.webp, 1840 x 640) et sa vignette (480 x 270) :   python outils/japon_accueil.py [dossier : essayer toutes les vues, sans rien écrire dans le jeu]"""
import base64, sys, zlib
from pathlib import Path
import numpy as np
from PIL import Image
R = Path(__file__).resolve().parent.parent; sys.path[:0] = [str(R), str(R / "outils")]
import fabriquer, images_menu as I
from essai import ouvrir, pas_a_pas
VUES = dict(portail=(5, [3366, -.6, 2.6, 3420, 1.2, 4.6, 36], 3370), portail2=(5, [3352, -4.2, 3.4, 3414, 3., 3.2, 33], 3352), lac=(7, [4432, 1.2, 2.8, 4480, -14, 2.4, 38], 4430), arrivee=(8, [5150, -1.4, 2.6, 5205, -5, 2.4, 34], 5150), pont=(2, [1908, .8, 2.6, 1945, -1., 2.6, 38], 1905), village=(3, [2300, .6, 2.6, 2345, .6, 3.2, 40], 2300))
VUE = "portail"


def prendre(k, v, s):
    page = fabriquer.page(R / "dist/japon", "niveau-japon").parent; K = 2
    with ouvrir(f"leger=0&diag=1&s={s}&veille=0&vent=0&cable=0&adversaires=0&h=1080&morceaux={k}", dossier=page) as (p, _):
        p.evaluate("(async () => { const k = +PARAMS.get('morceaux'); for (let i = 0; i < 400 && !(MORCEAU.L[k] && MORCEAU.L[k].pret); i++) { rangerMorceaux(); await new Promise(r => setTimeout(r, 100)); } })()"); pas_a_pas(p)
        a = np.frombuffer(zlib.decompress(base64.b64decode(p.evaluate(I.PRENDRE, [v, s, I.W * K, I.H * K]))), np.uint8).reshape(I.H * K, I.W * K, 4)[::-1, :, :3]; assert not p.evaluate("__erreurs.length")
    return Image.fromarray(a).resize((I.W, I.H), Image.LANCZOS)


if __name__ == "__main__":
    if len(sys.argv) > 1: [prendre(*v).save(Path(sys.argv[1]) / f"accueil-{n}.jpg", quality=90) for n, v in VUES.items()]
    else: im = prendre(*VUES[VUE]); im.save(R / "niveau-japon/accueil.webp", quality=88, method=6); im.crop((500, 0, 1638, 640)).resize((480, 270), Image.LANCZOS).save(R / "niveau-japon/vignette.webp", quality=86, method=6)
