"""L'ouverture reste rapide (Kiki, 27/12) : les fichiers de la partie sont demandés ensemble, jamais une journée à la fois."""
import datetime as dt
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import pokemon  # noqa: E402

AUJOURD = dt.date(2026, 12, 27)


class Ouverture(unittest.TestCase):
    def test_tout_est_demande_d_un_coup(self):
        joueur = {"id": "ami", "debut": dt.date(2026, 11, 9)}
        demandes = []

        def lire(chemins):
            demandes.append(list(chemins))
            return {c: None for c in chemins}
        pokemon.charger_jeu(lire, AUJOURD, joueur)
        d_avance = set(pokemon.fichiers_du_jeu(AUJOURD, joueur))
        self.assertEqual(set(demandes[0]), d_avance)
        jours = {f"data/jour/2026/{pokemon.DEFI_MINUTE + dt.timedelta(days=i)}.json" for i in range((AUJOURD - pokemon.DEFI_MINUTE).days + 1)}
        self.assertLessEqual(jours, d_avance)  # toute journée qu'un défi d'arène peut demander est déjà là

    def test_partie_du_jour_ou_a_venir(self):
        for debut in (AUJOURD, AUJOURD + dt.timedelta(days=3)):
            chemins = pokemon.fichiers_du_jeu(AUJOURD, {"id": "ami", "debut": debut})
            self.assertEqual(sum("data/jour/" in c for c in chemins), 1 if debut == AUJOURD else 0)


if __name__ == "__main__":
    unittest.main()
