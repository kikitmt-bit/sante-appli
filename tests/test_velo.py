"""Le vélo de La Rivière (Pathetico) : le plan du fabricant (riviere/moteur/cadre.js) est contrôlé sans navigateur, avec node.
Rien ne flotte (chaque bout de tube touche un autre tube ou une pièce), rien ne traverse une roue ou un garde-boue, et les points où
le dresseur se pose (selle, pédales, poignées, panier) n'ont pas bougé (cycliste.js et contenu/montures/dresseur.js les lisent)."""
import json
import shutil
import subprocess
import tempfile
import unittest
from pathlib import Path

CADRE = Path(__file__).resolve().parent.parent / "riviere" / "moteur" / "cadre.js"


def lancer(js):
    with tempfile.TemporaryDirectory() as d:
        f = Path(d) / "velo.js"
        f.write_text(CADRE.read_text(encoding="utf-8") + "\n" + js, encoding="utf-8")
        r = subprocess.run(["node", str(f)], capture_output=True, text=True, encoding="utf-8", timeout=60)
    if r.returncode:
        raise AssertionError(r.stderr[-1500:])
    return json.loads(r.stdout.strip().splitlines()[-1])


@unittest.skipUnless(shutil.which("node"), "node n'est pas installé ici : le vélo n'est contrôlé que sur GitHub")
class Velo(unittest.TestCase):

    def test_rien_ne_flotte(self):
        r = lancer("console.log(JSON.stringify(Object.keys(SORTES_VELO).map(s => [s, controlerVelo(planVelo(s))])));")
        for sorte, defauts in r:
            self.assertEqual(defauts, [], f"le vélo « {sorte} » :\n" + "\n".join(defauts))

    def test_le_controle_voit_un_tube_qui_flotte(self):
        # les haubans d'avant le 29/11 : 1,5 cm derrière le tube de selle et 5 cm sur le côté
        r = lancer("""const p = planVelo("ville"); p.elements.push({f: "tube", g: "cadre", col: "cadre2", r: .014, pts: [[-.52, .31, .064], [-.21, .74, .05]]});
                      p.elements.push({f: "tube", g: "cadre", col: "gris", r: .01, pts: [[-.4, .31, 0], [-.3, .31, 0]]});
                      console.log(JSON.stringify(controlerVelo(p)));""")
        self.assertTrue(any("ne touche rien" in d for d in r), r)
        self.assertTrue(any("traverse une roue" in d for d in r), r)

    def test_le_dresseur_garde_ses_appuis(self):
        a = lancer("console.log(JSON.stringify(planVelo('ville').accroches));")
        attendu = {"selle": [-.22, .955], "pedalier": [-.02, .3], "manivelle": .17, "pedale": .135, "pivot": .43, "poignees": [-.08, .99, .26], "panier": [.15, .805]}
        for cle, v in attendu.items():
            for x, y in zip(v if isinstance(v, list) else [v], a[cle] if isinstance(a[cle], list) else [a[cle]]):
                self.assertAlmostEqual(x, y, places=6, msg=cle)
        # et le dessin les respecte : le dessus de la selle, le milieu des poignées, le fond du panier
        e = lancer("const p = planVelo('ville'); console.log(JSON.stringify({selle: p.elements.find(e => e.f === 'selle'), panier: p.elements.find(e => e.f === 'panier'), poignees: p.elements.filter(e => e.col === 'poignee').map(e => e.pts)}));")
        self.assertAlmostEqual(e["selle"]["y1"], .955)
        self.assertAlmostEqual(e["panier"]["c"][1] + .005, .805)
        self.assertAlmostEqual(e["panier"]["c"][0] - .43, .15)
        for pts in e["poignees"]:
            self.assertAlmostEqual(pts[0][0] - .43, -.08)
            self.assertAlmostEqual(pts[0][1], .99)
            self.assertAlmostEqual(abs(pts[0][2] + pts[-1][2]) / 2, .26)

    def test_trois_velos_memes_jambes(self):
        # VTT et vélo de course : la même selle, le même pédalier, le même pivot (le même dresseur) ; leurs mains et leur posture à eux ;
        # pas de panier : le Pokémon court à côté
        a = lancer("console.log(JSON.stringify(Object.fromEntries(Object.keys(SORTES_VELO).map(s => [s, planVelo(s).accroches]))));")
        self.assertEqual(set(a), {"ville", "vtt", "course"})
        for sorte, ac in a.items():
            for cle in ("selle", "pedalier", "manivelle", "pedale", "pivot"):
                self.assertEqual(ac[cle], a["ville"][cle], f"{sorte} : {cle}")
            self.assertEqual(set(ac["posture"]), {"dos", "coudes", "ecart", "tete", "mains"}, sorte)
            self.assertAlmostEqual(ac["posture"]["mains"], ac["poignees"][1] - ac["selle"][1], places=3)
        self.assertEqual(a["ville"]["compagnon"], {"ou": "panier"})
        for sorte in ("vtt", "course"):
            self.assertIsNone(a[sorte]["panier"])
            self.assertEqual(a[sorte]["compagnon"]["ou"], "cote")
        # du plus droit au plus allongé
        self.assertLess(a["ville"]["posture"]["dos"], a["vtt"]["posture"]["dos"])
        self.assertLess(a["vtt"]["posture"]["dos"], a["course"]["posture"]["dos"])
        self.assertEqual(lancer("console.log(JSON.stringify(planVelo('inconnu').sorte));"), "ville")


if __name__ == "__main__":
    unittest.main()
