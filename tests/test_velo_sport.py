"""Le vélo compte comme du sport d'après les watts (Kiki, 9/12) : une minute à seances_rameur.WATTS_SPORT watts ou plus = une minute de sport."""
import datetime as dt
import unittest

import missions
import seances_rameur as sr


class VeloSport(unittest.TestCase):
    def test_minutes_aux_watts(self):
        s = {"machine": "velo", "par_min": {"w": [80, 119, 120, 150, 200, 0, None]}}
        self.assertEqual(sr.minutes_sport(s), 3)

    def test_sans_watts_rien(self):
        self.assertEqual(sr.minutes_sport({"machine": "velo", "cadence": 80, "actif_s": 2700}), 0)

    def test_rameur_inchange(self):
        self.assertEqual(sr.minutes_sport({"machine": "rameur", "par_min": {"cad": [18, 20, 24], "w": [300, 300, 300]}}), 2)

    def test_jamais_moins_que_le_coeur(self):
        jour = dt.date(2026, 12, 10)
        # 46 min de vélo, 5 min de cœur haut pendant la séance, 12 min à 120 W ou plus : 12
        s = missions.avec_coeur({"zone_sport": 5, "rame_sport": 12, "rame_duree": 46}, {}, jour)
        self.assertEqual(s["zone_sport"], 12)
        # peu de watts, mais un cœur haut : le cœur garde ses minutes
        s = missions.avec_coeur({"zone_sport": 8, "rame_sport": 2, "rame_duree": 46}, {}, jour)
        self.assertEqual(s["zone_sport"], 8)


if __name__ == "__main__":
    unittest.main()
