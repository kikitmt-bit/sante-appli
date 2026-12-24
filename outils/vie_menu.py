"""Refait l'image du menu « Averses » (menu/velo-col-pluie.webp, comme les autres heures) et sa petite vue (menu/pluie-p.webp).   python outils/vie_menu.py [dossier de la page]   (~15 s)"""
import base64, sys, zlib
from pathlib import Path
import numpy as np
from PIL import Image
from essai import ICI, ouvrir, pas_a_pas
from images_menu import H, K, PHARE, PRENDRE, VUE, W

if __name__ == "__main__":
    with ouvrir("leger=0&diag=1&veille=0&vent=0&cable=0&h=1080&vie=1&ciel=beau&ambiance=pluie&temps=averse&hasard=4", dossier=Path(sys.argv[1]).resolve() if sys.argv[1:] else ICI / "dist") as (p, _):
        pas_a_pas(p); p.wait_for_function("PLUIE.flaques"); p.evaluate("()=>{VIE.scenes=[];VIE.prochain=1e9;for(let i=0;i<40;i++)pluieMaj(.03);PLUIE.ronds.visible=false;}")
        a = np.frombuffer(zlib.decompress(base64.b64decode(p.evaluate(PRENDRE, [VUE, PHARE, W * K, H * K]))), np.uint8).reshape(H * K, W * K, 4)[::-1, :, :3]; assert not p.evaluate("__erreurs.length")
    im = Image.fromarray(a).resize((W, H), Image.LANCZOS); im.save(ICI / "menu/velo-col-pluie.webp", quality=88, method=6); im.crop((760, 20, 760 + 580, 20 + 420)).resize((232, 168), Image.LANCZOS).save(ICI / "menu/pluie-p.webp", quality=88, method=6)
