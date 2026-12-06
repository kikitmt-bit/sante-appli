"""La douane du décor de Pathetico (7/12, plan Pathetico, lot 1) : avant de montrer un circuit ou un objet neuf, on vérifie que rien ne
scintille ni ne flotte.

    python riviere/outils/douane.py                      les circuits du jour à vélo des 4 prochains jours (générés, jamais écrits)
    python riviere/outils/douane.py velo-quais ville-bois  des circuits du jeu
    python riviere/outils/douane.py --jours 8 --machine elliptique

Pour chaque objet posé (6 exemplaires par sorte au plus, ?douane_max= dans le programme), le moteur sans dessin (riviere/douane.js) cherche :
  - les FACES SUPERPOSÉES : deux faces du même objet dans le même plan (à 5 mm près), qui se recouvrent et ne sont pas dessinées pareil.
    À l'écran, elles se battent : c'est ce qui fait scintiller volets, balcons et vitres quand on roule ;
  - les objets qui FLOTTENT au-dessus du sol (plus de 15 cm).
Un objet signalé se corrige dans sa recette (riviere/contenu/objets/*.js) : décaler la pièce de 2 cm au moins, ou ne pas la dessiner deux fois.
Il faut node (sur ce PC : export PATH="/c/Users/kikit/Android/node-v26.13.1-win-arm64:$PATH")."""
import argparse
import datetime as dt
import json
import sys
from pathlib import Path

RACINE = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(RACINE))
sys.path.insert(0, str(RACINE / "outils"))
import page  # noqa: E402
import generer  # noqa: E402
import jour  # noqa: E402


def programme(niveau=None, circuit=None, params=""):
    p = page.controle(niveau or "vichy-lac", params, circuit=circuit)
    ctl = (RACINE / "controle.js").read_text(encoding="utf-8")
    assert ctl in p
    return p.replace(ctl, (RACINE / "douane.js").read_text(encoding="utf-8"))


def passer(niveau=None, circuit=None, params=""):
    return generer._node(programme(niveau, circuit, params), "DOUANE")


def afficher(b):
    print(f"\n{b['niveau']} : {b['objets']} objets regardés ({b['recettes']} sortes), {b['conflits']} faces superposées, {b['flottants']} objets qui flottent ({b['ms']} ms)")
    for nom, r in sorted(b["rapport"].items(), key=lambda kv: -kv[1]["superposees"]):
        pire = r["pire"]
        print(f"  {nom:22} {r['superposees']:5} faces superposées sur {r['vus']} vus ({r['poses']} posés)"
              + (f", {r['flottent']} flottent" if r["flottent"] else "")
              + (f" · la pire : {pire['aire'] * 1e4:.0f} cm² près de {pire['ou']}" + (f", mètre {pire['s']}" if pire.get("s") is not None else "") if pire else ""))


def main():
    a = argparse.ArgumentParser()
    a.add_argument("niveaux", nargs="*")
    a.add_argument("--jours", type=int, default=4)
    a.add_argument("--machine", default="velo")
    a.add_argument("--json", action="store_true")
    o = a.parse_args()
    bilans = []
    if o.niveaux:
        for n in o.niveaux:
            bilans.append(passer(n, params=f"machine={o.machine}"))
    else:
        j0 = dt.date.today()
        for k in range(o.jours):
            j = (j0 + dt.timedelta(days=k)).isoformat()
            g = generer.generer(jour.options(j, o.machine))
            if "niveau" not in g:
                print(j, "pas de circuit :", g.get("erreur"))
                continue
            n = g["niveau"]
            n["id"] = f"jour-{o.machine}-{j}"
            bilans.append(passer(circuit=n, params=f"machine={o.machine}"))
    for b in bilans:
        print(json.dumps(b, ensure_ascii=False)) if o.json else afficher(b)
    total = sum(b["conflits"] + b["flottants"] for b in bilans)
    print(f"\nEn tout : {sum(b['conflits'] for b in bilans)} faces superposées, {sum(b['flottants'] for b in bilans)} objets qui flottent.")
    return 1 if total else 0


if __name__ == "__main__":
    sys.exit(main())
