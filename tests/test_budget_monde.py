"""Le budget du nouveau monde (riviere/outils/budget.py, phase 0b) : le jugement, sans navigateur."""
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "riviere" / "outils"))
import budget  # noqa: E402


class TestBudgetMonde(unittest.TestCase):
    def test_coin_d_essai_accepte(self):
        budget.COUREURS = 1
        self.assertEqual(budget.juger([(0, 160000, 90), (60, 260000, 128)]), [])

    def test_quatre_cyclistes_complets_refuses(self):
        # mesuré sur le vélo le 8/12 : 28,3 images/s et 4,9 % d'images en retard (le processeur calcule les gestes de chacun)
        budget.COUREURS = 4
        self.assertTrue(budget.juger([(60, 343000, 159)]))

    def test_trop_de_dessins_refuse(self):
        budget.COUREURS = 4
        refus = budget.juger([(0, 200000, 600)])
        self.assertEqual(len(refus), 1)
        self.assertIn("temps", refus[0][4])

    def test_trop_de_triangles_refuse(self):
        budget.COUREURS = 1
        self.assertIn("triangles", budget.juger([(0, 900000, 80)])[0][4])

    def test_un_cycliste_de_plus_coute(self):
        budget.COUREURS = 1
        a = budget.temps(150000, 90)
        budget.COUREURS = 2
        self.assertGreater(budget.temps(150000, 112), a + .9)


if __name__ == "__main__":
    unittest.main()
