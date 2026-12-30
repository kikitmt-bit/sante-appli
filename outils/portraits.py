"""Les images de départ du coureur : python outils/portraits.py   (~20 s ; après python fabriquer.py, à refaire si l'allure du cycliste ou la tenue du début change, puis fabriquer.py)

menu/coureur.webp : la photo de l'accueil, tant que l'appareil n'a pas pris la sienne ; menu/portrait-….webp : les quatre boutons du haut du vestiaire, la toute première fois.
Prises par le jeu lui-même (photoDe de menu.js, majPortraits de vestiaire.js), avec la tenue du début."""
import base64, sys
from pathlib import Path

ICI = Path(__file__).resolve().parent
sys.path.insert(0, str(ICI))
from essai import ouvrir

MENU = ICI.parent / "menu"
with ouvrir("leger=1&morceaux=0", dossier=str(ICI.parent / "dist")) as (p, s):
    p.wait_for_function("COUREUR.etat === 'pret' && CHANTIER.pret")
    I = {"coureur": p.evaluate("""async () => { const f = tenueBulle(null), e = await Coureur.equipage({velo: VeloPop.fabriquer(f.velo, undefined, 2)}); Figurine.habiller(e, f.corps, 2); eclairerCoureur(e); const x = photoDe(e); libererApercuBulle(e); return x; }""")}
    p.evaluate("ouvrirVestiaire()"); p.wait_for_function("VEST.calme === Infinity && !VEST.photo && Object.keys(VEST.portraits).length === 2", timeout=60000)
    I.update(p.evaluate("Object.fromEntries(['moi', 'fantome'].flatMap(q => ['perso', 'velo'].map(k => [`portrait-${q}-${k}`, VEST.portraits[q][k]])))"))
for nom, d in I.items():
    f = MENU / f"{nom}.webp"; f.write_bytes(base64.b64decode(d.split(",")[1])); print(f.name, f.stat().st_size // 1024, "Ko")
