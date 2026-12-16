"""Les activités de vélo enchaînées (Kiki, 16/12) : moins de 5 min entre deux = une seule séance pour Poké Fit."""
import datetime as dt
import unittest

import chiffres
import pokemon
import seances_rameur as sr


def act(debut, minutes, **plus):
    d = dt.datetime.fromisoformat(debut + "+01:00")
    return {"id": debut, "machine": "velo", "debut": d.isoformat(), "fin": (d + dt.timedelta(minutes=minutes)).isoformat(), "duree_s": minutes * 60, "actif_s": minutes * 60,
            "coups": 80 * minutes, "cadence": 80, "par_min": {"w": [120] * minutes}, "estime": {"distance": 400 * minutes}, **plus}


def jour(seances, date="2026-12-17"):
    r = sr.fusionner({}, None, {"seances": seances}).get(date) or {}
    ex = [chiffres.contenu(p) for p in r.get("exercise") or []]
    return r, ex, pokemon.mesures(chiffres.stats_jour(r), ex, dt.date.fromisoformat(date))


class Enchaine(unittest.TestCase):
    def test_bulle_youtube_stremio(self):
        bulle = act("2026-12-17T18:00:00", 10, estime={}, capteur={"distance": 5000}, coeur={"moy": 100, "max": 120})
        seances = [act("2026-12-17T18:37:00", 15), bulle, act("2026-12-17T18:13:00", 20, coeur={"moy": 130, "max": 150})]
        _, ex, m = jour(seances)
        self.assertEqual(len(ex), 1)
        self.assertEqual(m["seance_max"], 45)  # le temps pédalé, sans les trous
        self.assertIn("45 min", pokemon.exploit(m)[1])
        self.assertEqual(ex[0]["minutes_sport"], 45)
        self.assertEqual(ex[0]["metricsSummary"], {"distanceMillimeters": 5000000, "averageHeartRateBeatsPerMinute": 120, "maxHeartRateBeatsPerMinute": 150})

    def test_cinq_minutes_ou_plus(self):
        _, ex, m = jour([act("2026-12-17T18:00:00", 20), act("2026-12-17T18:25:00", 30)])
        self.assertEqual((len(ex), m["seance_max"], m["velo"]), (2, 30, 50))

    def test_arret_reel(self):  # une pause dans le jeu : « fin » est trop tôt, « arret » dit le vrai moment
        _, ex, _ = jour([act("2026-12-17T18:00:00", 20, arret="2026-12-17T18:24:00+01:00"), act("2026-12-17T18:27:00", 30)])
        self.assertEqual(len(ex), 1)

    def test_seulement_le_velo_et_pas_avant(self):
        rame = [dict(act("2026-12-17T18:00:00", 20), machine="elliptique"), act("2026-12-17T18:21:00", 30)]
        self.assertEqual(len(jour(rame)[1]), 2)
        self.assertEqual(len(jour([act("2026-12-10T18:00:00", 20), act("2026-12-10T18:21:00", 30)], "2026-12-10")[1]), 2)

    def test_illisible(self):
        self.assertEqual(len(sr.enchainer([{"machine": "velo"}, act("2026-12-17T18:00:00", 20)])), 2)


if __name__ == "__main__":
    unittest.main()
