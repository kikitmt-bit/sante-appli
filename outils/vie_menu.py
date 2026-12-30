"""Refait l'image du menu « Averses » (menu/velo-col-pluie.webp, comme les autres heures) et sa petite vue (menu/pluie-p.webp).   python outils/vie_menu.py [dossier de la page]   (~15 s)"""
import sys
from pathlib import Path
from PIL import Image
from images_menu import ICI, une

if __name__ == "__main__":
    def averse(p): p.wait_for_function("PLUIE.flaques"); p.evaluate("()=>{VIE.scenes=[];for(const d in VIE.prochain)VIE.prochain[d]=1e9;for(let i=0;i<40;i++)pluieMaj(.03);PLUIE.ronds.visible=false;}")
    im = une("pluie", dossier=Path(sys.argv[1]).resolve() if sys.argv[1:] else ICI / "dist", plus="&vie=1&temps=averse&hasard=4", avant=averse); im.save(ICI / "menu/velo-col-pluie.webp", quality=88, method=6); im.crop((760, 20, 760 + 580, 20 + 420)).resize((232, 168), Image.LANCZOS).save(ICI / "menu/pluie-p.webp", quality=88, method=6)
