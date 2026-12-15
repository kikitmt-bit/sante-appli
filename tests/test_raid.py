"""Le raid, la version costaude des missions et les champions en deux manches (Kiki, 15/12)."""
import datetime as dt
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import hoenn
import missions
import raid
import region
from pokedex import POKEMON

V, S, D = dt.date(2026, 12, 18), dt.date(2026, 12, 19), dt.date(2026, 12, 20)
R = {str(V): {"nom": "Cadoizo géant", "pokemon": 225, "pv": 1500, "jours": 3, "mini": 100}}


class Raid(unittest.TestCase):
    def test_gagne(self):
        deg = {str(V): {"a": {str(V): 800}, "b": {str(V): 300, str(S): 200}}}
        self.assertEqual(raid.du_jour(R, deg, "kiki", {str(V): 150}, V), [])           # 1 250 le vendredi
        self.assertEqual([b["cle"] for b in raid.du_jour(R, deg, "kiki", {str(V): 150, str(S): 120}, S)], ["raid20261218"])
        self.assertEqual(raid.du_jour(R, deg, "kiki", {str(V): 150, str(S): 120, str(D): 300}, D), [])  # une seule fois

    def test_mini_plus_tard(self):  # battu le samedi sans moi : la ball arrive le jour où mes 100 dégâts sont faits
        deg = {str(V): {"a": {str(V): 1600}}}
        self.assertEqual(raid.du_jour(R, deg, "kiki", {str(V): 50}, V), [])
        self.assertEqual(len(raid.du_jour(R, deg, "kiki", {str(V): 50, str(S): 60}, S)), 1)

    def test_rate(self):
        pts = {str(V): 200, str(S): 200, str(D): 200}
        self.assertFalse([b for j in (V, S, D) for b in raid.du_jour(R, {}, "kiki", pts, j)])
        self.assertEqual(raid.etat(R, {}, "kiki", pts, D + dt.timedelta(days=1))["quand"], "fini")

    def test_quand(self):
        q = lambda j: (raid.etat(R, {}, "kiki", {}, j) or {}).get("quand")  # noqa: E731
        self.assertEqual([q(V - dt.timedelta(days=3)), q(V - dt.timedelta(days=2)), q(D), q(D + dt.timedelta(days=2)), q(D + dt.timedelta(days=3))], [None, "avant", "pendant", "fini", None])

    def test_noter_jamais_a_la_baisse(self):
        d = raid.noter(R, {str(V): {"a": {str(V): 90}}}, {"a": {str(V): 40, str(S): 10}, "kiki": {str(V): 70, "2026-12-17": 500}}, V)
        self.assertEqual(d, {str(V): {"a": {str(V): 90}, "kiki": {str(V): 70}}})

    def test_fichier_casse(self):
        self.assertIsNone(raid.etat({"bof": {}, str(V): {"nom": "x"}}, {}, "kiki", {}, V))
        self.assertEqual(raid.lire_tout(lambda c: 1 / 0), ({}, {}))


class Missions(unittest.TestCase):
    def test_costaud_plus_dur(self):
        for c in missions.TIRAGE:
            s = missions.MISSIONS[c]["seuil"]
            self.assertGreater(missions._costaud(c, s), s, c)
            self.assertIn(missions.MISSIONS[c]["num"], POKEMON)

    def test_avant_le_16(self):
        stats = lambda j: {"pas": 5000, "zone_sport": 60, "velo_watts": 30, "distance": 4}  # noqa: E731
        neuves = {"flamme", "deux_tetes", "riposte", "remous", "colere", "seisme"}
        for k in range(-20, 30):
            j = missions.NOUVELLES_2 + dt.timedelta(days=k)
            e = missions.tirer(j, stats, {}, None, {}, missions.MATERIELS)
            self.assertEqual("costaud" in e, k >= 0)
            self.assertTrue(k >= 0 or e["cle"] not in neuves)

    def test_riposte(self):
        for hier, seuil in ((1000, 4000), (6120, 6121), (15000, 10000)):
            self.assertEqual(missions.possible("riposte", missions.NOUVELLES_2, lambda j: {"pas": hier}), seuil)


class Champions(unittest.TestCase):
    def j(self, **k):
        return {"pas": 0, "zone": 0, "etages": 0, "eau": 0, "force_min": 0, "seance": 0, "soir": 0, "km": 0, "pompes": 0, "tractions": 0, "ok": False, "double": False, "hyper": False} | k

    def chez(self, n, veille=()):
        v = region.Voyage(hoenn.REGION)
        v.badges = {k: V for k in range(1, n)}
        i = v.arene_suivante()
        v.pas_recents = list(veille)
        v.avancer(V, self.j(), hoenn.REGION.dist[i])
        return v

    def test_deux_manches(self):
        v = self.chez(1)
        self.assertEqual(v.avancer(S, self.j(pas=9000), v.cumul), [])
        self.assertEqual([k for k, _ in v.avancer(D, self.j(zone=30), v.cumul)], [1])
        self.assertIn(1, v.nets)

    def test_voltere_deux_jours(self):
        v = self.chez(3)
        v.avancer(S, self.j(zone=25), v.cumul)
        v.avancer(D, self.j(), v.cumul)
        self.assertFalse(v.avancer(D + dt.timedelta(days=1), self.j(seance=50), v.cumul))  # trop tard : les piles se sont rechargées
        self.assertTrue(v.avancer(D + dt.timedelta(days=2), self.j(zone=25), v.cumul))

    def test_jumeaux_le_meme_jour(self):
        v = self.chez(7)
        v.avancer(S, self.j(zone=25), v.cumul)
        self.assertFalse(v.avancer(D, self.j(seance=50), v.cumul))
        self.assertTrue(v.avancer(D + dt.timedelta(days=1), self.j(zone=25, seance=50), v.cumul))

    def test_norman_record(self):
        for veille, cible in (([3000, 7300], 7301), ([2000], 6000), ([14000], 10000), ([], 6000)):
            v = self.chez(5, veille)
            self.assertEqual(v.etat(V)["defi"]["cibles"][0][0], cible)


if __name__ == "__main__":
    unittest.main()
