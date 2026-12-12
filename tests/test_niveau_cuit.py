"""(12/12, Bulle lot 5) Le niveau cuit sur le PC : le paquet (emballer / deballer de riviere/moteur/outils.js) rend exactement ce qu'on y a mis,
et les sommets partagés d'avance (sommetsPartages) redonnent les mêmes triangles, chaque sommet gardé une fois, dans l'ordre où il apparaît
(le même calcul que partagerSommets de moteur_velo/immobile.js sur le vélo)."""
import json
import shutil
import subprocess
import unittest
from pathlib import Path

RACINE = Path(__file__).resolve().parent.parent
NODE = shutil.which("node") or next((str(p) for p in Path.home().glob("Android/node-*/node.exe")), None)

ESSAI = r"""
const fs = require("node:fs");
const outils = fs.readFileSync(process.argv[1], "utf8");
const f = new Function("location", "D", outils + "\nreturn {emballer, deballer, sommetsPartages};");
const {emballer, deballer, sommetsPartages} = f({search: ""}, {});
const r = {};
// le paquet : des tableaux de toutes sortes, imbriqués, des nombres et des textes
const o = {version: 1, nom: "essai", lots: [[{nom: "plan", attributs: [["position", 3, new Float32Array([1.5, -2, NaN, 3])]], index: new Uint16Array([0, 1, 2])}]],
  grille: {nx: 3, H: new Float64Array([1e-300, 2, 3]), K: new Uint8Array([1, 2, 3, 4, 5]), I: new Int32Array([-7, 8])}, vide: new Float32Array(0)};
const u = emballer(o), b = deballer(u.buffer.slice(u.byteOffset, u.byteOffset + u.byteLength));
r.paquet = JSON.stringify([b.version, b.nom, Array.from(b.lots[0][0].attributs[0][2]).map(String), b.lots[0][0].index.constructor.name, Array.from(b.lots[0][0].index),
  b.grille.H.constructor.name, Array.from(b.grille.H), Array.from(b.grille.K), Array.from(b.grille.I), b.vide.length])
  === JSON.stringify([1, "essai", ["1.5", "-2", "NaN", "3"], "Uint16Array", [0, 1, 2], "Float64Array", [1e-300, 2, 3], [1, 2, 3, 4, 5], [-7, 8], 0]);
// les sommets partagés : 600 triangles d'une grille (beaucoup de coins en commun), position + une couleur
const P = [], C = [], pt = (i, j) => { P.push(i * .5, Math.sin(i + j) * .1, j * .5); C.push((i * 7 + j) % 3 / 3); };
for (let i = 0; i < 10; i++) for (let j = 0; j < 30; j++) { pt(i, j); pt(i + 1, j); pt(i, j + 1); pt(i + 1, j); pt(i + 1, j + 1); pt(i, j + 1); }
const pos = new Float32Array(P), col = new Float32Array(C), n = pos.length / 3, s = sommetsPartages([pos, col], [3, 1], n);
let pareil = !!s && s.index.length === n;
for (let k = 0; pareil && k < n; k++) { const m = s.index[k]; for (let c = 0; c < 3; c++) if (s.attributs[0][m * 3 + c] !== pos[k * 3 + c]) pareil = false; if (s.attributs[1][m] !== col[k]) pareil = false; }
const vus = new Map(); let ordre = true; for (let k = 0; k < n; k++) { const cle = Array.from(pos.subarray(k * 3, k * 3 + 3)).join() + "|" + col[k]; if (!vus.has(cle)) { if (s.index[k] !== vus.size) ordre = false; vus.set(cle, 1); } }
r.sommets = pareil && ordre && s.attributs[0].length / 3 === vus.size && s.index instanceof Uint16Array;
// presque rien en commun : rien à gagner (null), comme partagerSommets
r.rien = sommetsPartages([new Float32Array(Array.from({length: 30}, (_, i) => i))], [3], 10) === null;
console.log(JSON.stringify(r));
"""


@unittest.skipUnless(NODE, "node introuvable")
class NiveauCuit(unittest.TestCase):
    def test_paquet_et_sommets(self):
        sortie = subprocess.run([NODE, "-e", ESSAI, str(RACINE / "riviere/moteur/outils.js")], capture_output=True, text=True, timeout=60)
        self.assertEqual(sortie.returncode, 0, sortie.stderr)
        r = json.loads(sortie.stdout.strip().splitlines()[-1])
        self.assertEqual(r, {"paquet": True, "sommets": True, "rien": True})


if __name__ == "__main__":
    unittest.main()
