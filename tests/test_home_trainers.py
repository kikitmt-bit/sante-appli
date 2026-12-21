"""Rejoués sans appareil ni réseau (node) : le DKN de Kiki (ressenti_dkn.cjs, ressenti_col.cjs), le Tacx de l'ami (ressenti_tacx.cjs), la salle à deux (salle_duo.mjs)."""
import shutil
import subprocess
import unittest
from pathlib import Path


class HomeTrainers(unittest.TestCase):
    @unittest.skipUnless(shutil.which("node"), "node absent")
    def test_ressenti(self):
        for nom in ("ressenti_dkn.cjs", "ressenti_col.cjs", "ressenti_tacx.cjs", "salle_duo.mjs"):
            r = subprocess.run([shutil.which("node"), f"tests/{nom}"], cwd=Path(__file__).resolve().parent.parent, capture_output=True, text=True, encoding="utf-8")
            self.assertEqual(r.returncode, 0, r.stderr)


if __name__ == "__main__":
    unittest.main()
