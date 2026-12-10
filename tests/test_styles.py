"""(10/12, Pathetico monde) Les feuilles de style des pays (riviere/contenu/styles/) : chacune, héritage fait, a tout ce que le moteur lit,
des couleurs valables et des bandes de pré dans l'ordre."""
import json
import unittest
from pathlib import Path

S = Path(__file__).resolve().parent.parent / "riviere" / "contenu" / "styles"


def lire(nom, vus=()):
    f = json.loads((S / f"{nom}.json").read_text(encoding="utf-8"))
    if not f.get("herite"):
        return f
    assert f["herite"] not in vus, "héritage en boucle"

    def fondre(a, b):
        if isinstance(a, dict) and isinstance(b, dict):
            return {**a, **{k: fondre(a.get(k), v) for k, v in b.items()}}
        return a if b is None else b
    return fondre(lire(f["herite"], vus + (nom,)), f)


def couleurs(o, ou=""):
    if isinstance(o, list) and len(o) == 3 and all(isinstance(v, (int, float)) for v in o):
        yield ou, o
    elif isinstance(o, list):
        for i, v in enumerate(o):
            yield from couleurs(v, f"{ou}[{i}]")
    elif isinstance(o, dict):
        for k, v in o.items():
            yield from couleurs(v, f"{ou}.{k}")


class Styles(unittest.TestCase):
    def test_feuilles(self):
        base = lire("allier")
        for f in sorted(S.glob("*.json")):
            st = lire(f.stem)
            for cle in base:
                self.assertIn(cle, st, f"{f.name} : il manque {cle}")
            for ou, c in couleurs(st):
                self.assertTrue(all(0 <= v <= 1 for v in c), f"{f.name}{ou} : {c}")
            pre = st["pre"]
            self.assertEqual(pre["bandes"], sorted(pre["bandes"]), f"{f.name} : bandes dans le désordre")
            self.assertEqual(len(pre["couleurs"]), len(pre["bandes"]) + 1, f"{f.name} : une couleur de plus que de bandes")
            self.assertIn(st["fosse"]["cote"], ("gauche", "droite"))
            self.assertLess(st["fosse"]["de"], st["fosse"]["a"])


if __name__ == "__main__":
    unittest.main()
