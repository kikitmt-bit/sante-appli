"""Pathetico sur Cloudflare (étape 18 du plan, lot 2) : le petit serveur calcule ce que la page reçoit comme l'appli Python le fait, et les séances
qu'il dépose sont rangées comme celles de l'appli. Sans réseau. La comparaison JavaScript / Python demande node (sautée sinon)."""
import json
import shutil
import subprocess
import sys
import unittest
from pathlib import Path

RACINE = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(RACINE))
import seances_rameur  # noqa: E402
from riviere import jour as riviere_jour  # noqa: E402

NODE = shutil.which("node") or next((str(p) for p in Path.home().glob("Android/node-*/node.exe")), None)

SEANCES = {"seances": [
    {"id": "2026-11-20-180000", "debut": "2026-11-20T18:00:00+01:00", "coups": 300, "saisi": {"distance": 2700}, "jeu": {"mode": "riviere", "tours": 1}},
    {"id": "2026-11-27-071500", "debut": "2026-11-27T07:15:00+01:00", "coups": 420, "saisi": {"distance": 3810}, "jeu": {"mode": "riviere", "tours": 2}},
    {"id": "2026-11-25-120000", "debut": "2026-11-25T12:00:00+01:00", "coups": 10, "saisi": {"distance": 90}, "jeu": {"mode": "riviere"}},
]}
AUTRES = {"seances": [
    {"id": "2026-11-28-190000", "machine": "velo", "debut": "2026-11-28T19:00:00+01:00", "capteur": {"distance": 8200}, "jeu": {"mode": "riviere", "tours": 3}},
    {"id": "2026-11-26-100000", "machine": "elliptique", "debut": "2026-11-26T10:00:00+01:00", "estime": {"distance": 1500}, "jeu": {"mode": "riviere"}},
]}
JOUR = {"jour": "2026-11-29", "rameur": {"id": "jour-r", "pieces": [{"long": 10}]}, "velo": {"id": "jour-v", "pieces": [{"long": 10}]}, "elliptique": {"id": "jour-e"}}
RECORDS_TOUS = {
    "kiki": {"records": {"a": {"machine": "rameur", "niveau": "jour-r", "tour": {"t": 612.44}}, "b": {"machine": "velo", "niveau": "jour-v", "tour": {"t": 400}}}},
    "abc123abc123": {"records": {"c": {"machine": "rameur", "niveau": "jour-r", "tour": {"t": 590.0}}, "d": {"machine": "rameur", "niveau": "autre", "tour": {"t": 10}}}},
}
DRESSEURS = {"kiki": {"nom": "Kiki", "casquette": "rouge", "veste": "bleu", "peau": "claire"}, "abc123abc123": {"nom": "Tom"}}


class LeServeurCalculeCommeLAppli(unittest.TestCase):
    @unittest.skipUnless(NODE, "node absent")
    def test_memes_donnees(self):
        entree = {"joueur": "kiki", "seances": SEANCES, "autres": AUTRES, "records": RECORDS_TOUS["kiki"], "dresseur": DRESSEURS["kiki"], "lien": "abc",
                  "jour": JOUR, "recordsDeTous": RECORDS_TOUS, "dresseursDeTous": DRESSEURS}
        script = ("import {donneesDuJoueur} from '" + (RACINE / "riviere/cloudflare/logique.js").as_uri() + "';"
                  "let t = ''; process.stdin.on('data', c => t += c); process.stdin.on('end', () => console.log(JSON.stringify(donneesDuJoueur(JSON.parse(t)))));")
        r = subprocess.run([NODE, "--input-type=module", "-e", script], input=json.dumps(entree), capture_output=True, text=True, encoding="utf-8", timeout=60)
        self.assertEqual(r.returncode, 0, r.stderr)
        js = json.loads(r.stdout)
        s, a = SEANCES["seances"], AUTRES["seances"]
        self.assertEqual(js["m_coup"], seances_rameur.m_coup_montre(s))
        self.assertEqual(js["derniere"], seances_rameur.derniere(s))
        self.assertEqual(js["dernieres"]["velo"], seances_rameur.derniere([x for x in a if seances_rameur.machine_de(x) == "velo"]))
        self.assertEqual(js["dernieres"]["elliptique"], seances_rameur.derniere([x for x in a if seances_rameur.machine_de(x) == "elliptique"]))
        self.assertEqual(js["records"], seances_rameur.records_pour_le_jeu(RECORDS_TOUS["kiki"]))
        self.assertEqual(js["dresseur"], {k: DRESSEURS["kiki"][k] for k in ("nom", "peau", "casquette", "veste")})
        self.assertEqual(js["jour"], riviere_jour.pour_le_jeu(JOUR, riviere_jour.classement(JOUR, RECORDS_TOUS, DRESSEURS, "kiki")))
        self.assertTrue(js["kiki"])
        self.assertEqual(js["lien"], "abc")


class LePoidsPourLeVelo(unittest.TestCase):
    """(24/12) la dernière pesée, écrite par montre.py dans le dossier du joueur, donnée par le serveur à lui seul (chiffres inventés)"""
    @staticmethod
    def chercher(resumes, notees=None, jour="2026-01-10"):
        import datetime as dt

        import montre
        fichiers = {"data/pesees.json": notees}
        for j, r in resumes.items():
            fichiers.setdefault(f"data/resume/{j[:4]}.json", {})[j] = r
        return montre.dernier_poids(lambda chemins: {c: fichiers.get(c) for c in chemins}, dt.date.fromisoformat(jour))

    def test_la_derniere_pesee(self):
        pese = lambda g: {"weight": [{"weight": {"weightGrams": g, "sampleTime": {}}}]}  # noqa: E731
        self.assertIsNone(self.chercher({"2026-01-09": {"steps:jour": []}}))
        self.assertEqual(self.chercher({"2025-12-28": pese(61000), "2025-12-30": pese(62340), "2026-01-09": {}}), {"kg": 62.3, "jour": "2025-12-30"})   # l'an dernier compte
        self.assertEqual(self.chercher({"2026-01-05": pese(62000), "2026-01-06": pese(5)}), {"kg": 62.0, "jour": "2026-01-05"})                         # une pesée absurde est sautée
        notee = {"pesees": [{"jour": "2026-01-08", "quand": "2026-01-08T07:30:00+01:00", "heures": 7, "minutes": 30, "kg": 61.5}]}
        self.assertEqual(self.chercher({"2026-01-05": pese(62000)}, notee), {"kg": 61.5, "jour": "2026-01-08"})                                          # notée à la main aussi

    def test_un_souci_ne_gene_pas_la_montre(self):
        import contextlib
        import datetime as dt
        import io

        import montre
        with contextlib.redirect_stdout(io.StringIO()) as sortie:
            montre.ecrire_poids(None, lambda chemins: 1 / 0, dt.date(2026, 1, 10))
        self.assertEqual(sortie.getvalue(), "fichier du vélo : échec (ZeroDivisionError)\n")

    @unittest.skipUnless(NODE, "node absent")
    def test_ce_que_le_serveur_donne(self):
        cas = [None, {}, {"kg": "62"}, {"kg": 4}, {"kg": 62.3, "jour": "2025-12-30", "autre": 1}, {"kg": 62.3, "jour": "hier"}]
        script = ("import {poidsValide} from '" + (RACINE / "riviere/cloudflare/logique.js").as_uri() + "';"
                  "let t = ''; process.stdin.on('data', c => t += c); process.stdin.on('end', () => console.log(JSON.stringify(JSON.parse(t).map(x => poidsValide(x) ?? null))));")
        r = subprocess.run([NODE, "--input-type=module", "-e", script], input=json.dumps(cas), capture_output=True, text=True, encoding="utf-8", timeout=60)
        self.assertEqual(r.returncode, 0, r.stderr)
        self.assertEqual(json.loads(r.stdout), [None, None, None, None, {"kg": 62.3, "jour": "2025-12-30"}, {"kg": 62.3, "jour": None}])


class LeCoeurPendantLaVideo(unittest.TestCase):
    """(16/12) riviere/coeur.js : la montre réveillée au bon moment, jamais pour rien."""
    @unittest.skipUnless(NODE, "node absent")
    def test_reveil(self):
        r = subprocess.run([NODE, str(RACINE / "tests/reveil_coeur.cjs")], capture_output=True, text=True, encoding="utf-8", timeout=60)
        self.assertEqual(r.returncode, 0, r.stderr)

    def test_publie_avec_les_pages(self):
        for f in ("serie", "nba", "redzone"):
            self.assertIn('<script src="/coeur.js"></script>', (RACINE / "riviere" / f / "index.html").read_text(encoding="utf-8"))
        self.assertIn('"coeur.js"', (RACINE / "riviere/outils/pathetico.py").read_text(encoding="utf-8"))


class LeRapportDUnAmi(unittest.TestCase):
    """(2/01/2027) un ami n'envoie que le rapport de son vélo."""
    @unittest.skipUnless(NODE, "node absent")
    def test_de_bout_en_bout(self):
        r = subprocess.run([NODE, str(RACINE / "tests/rapport_ami.mjs")], capture_output=True, text=True, encoding="utf-8", timeout=60)
        self.assertEqual(r.returncode, 0, r.stderr)


class LesSortiesAVelo(unittest.TestCase):
    """(15/12) GET /api/velo : les sorties pour l'accueil du Menu perso du vélo."""
    @unittest.skipUnless(NODE, "node absent")
    def test_deux_familles(self):
        def s(ident, debut, t, **jeu):
            return {"id": ident, "machine": "velo", "debut": debut, "actif_s": t, "jeu": jeu}
        seances = [
            s("a", "2026-12-14T21:00:00+01:00", 430, mode="riviere", niveau="velo-col", dist=1700, tours=1),                # avant le 15/12 : 54 m par tour
            s("b", "2026-12-14T22:00:00+01:00", 600, mode="riviere", niveau="velo-col", dist=3100, tours=2, deniv=110),
            s("b", "2026-12-14T22:00:00+01:00", 600, mode="riviere", niveau="velo-col", dist=3100, tours=2, deniv=110),     # déposée et rangée : une fois
            s("c", "2026-12-14T23:00:00+01:00", 900, mode="riviere", niveau="jour-velo-2026-12-14", dist=5000, tours=1),
            s("d", "2026-12-15T09:00:00+01:00", 2700, mode="serie", dist=17000, lecteurs={"YouTube": 600, "Stremio": 2100}),
            s("e", "2026-12-15T11:00:00+01:00", 1200, mode="serie", dist=8000, lecteurs={"NBA Extra": 1200}),
            s("f", "2026-12-15T12:00:00+01:00", 1300, mode="nba", dist=9000),
            s("g", "2026-12-13T19:00:00+01:00", 1200, mode="redzone", dist=8000),
            {"id": "i", "machine": "velo", "source": "ajout", "debut": "2026-12-15T13:00:00+01:00", "actif_s": 1080},   # sortie dehors
            {"id": "h", "machine": "elliptique", "debut": "2026-12-15T12:00:00+01:00", "actif_s": 999, "jeu": {"mode": "riviere"}}]
        script = ("import {statsVelo} from '" + (RACINE / "riviere/cloudflare/logique.js").as_uri() + "';"
                  "let t = ''; process.stdin.on('data', c => t += c); process.stdin.on('end', () => console.log(JSON.stringify(statsVelo(JSON.parse(t)))));")
        r = subprocess.run([NODE, "--input-type=module", "-e", script], input=json.dumps(seances), capture_output=True, text=True, encoding="utf-8", timeout=60)
        self.assertEqual(r.returncode, 0, r.stderr)
        js = json.loads(r.stdout)
        self.assertEqual(js["jours"], [["2026-12-13", 0, 0, 0, 0, 0, 0, 1200], ["2026-12-14", 1930, 9800, 164, 1, 0, 0, 0], ["2026-12-15", 0, 0, 0, 0, 2700, 2500, 0]])
        self.assertEqual([x[1:] for x in js["dernieres"]], [["nba", "Résumé NBA", 1300, None, None, None], ["nba", "NBA Extra", 1200, None, None, None], ["video", "Stremio", 2700, None, None, None],
            ["route", "Pathetico", 900, 5000, None, "jour-velo-2026-12-14"], ["route", "Bulle", 600, 3100, 110, "velo-col"], ["route", "Bulle", 430, 1700, 54, "velo-col"], ["redzone", "Red Zone", 1200, None, None, None]])


class LesCircuitsDeBulle(unittest.TestCase):
    @unittest.skipUnless(NODE, "node absent")
    def test_leur_nom_au_menu_perso(self):
        """(24/12) la voie verte, le Japon et l'île grecque de Bulle B s'affichent « Bulle », comme le petit col"""
        script = ("import {sortieVelo} from '" + (RACINE / "riviere/cloudflare/logique.js").as_uri() + "';"
                  "console.log(JSON.stringify(['velo-col', 'voie-verte', 'japon', 'grece', 'jour-velo-2026-12-14'].map(niveau => sortieVelo({debut: '2026-12-24T18:00:00+01:00', actif_s: 1000, jeu: {mode: 'riviere', niveau, dist: 7389, deniv: 14}}).nom)));")
        r = subprocess.run([NODE, "--input-type=module", "-e", script], capture_output=True, text=True, encoding="utf-8", timeout=60)
        self.assertEqual(r.returncode, 0, r.stderr)
        self.assertEqual(json.loads(r.stdout), ["Bulle", "Bulle", "Bulle", "Bulle", "Pathetico"])


class LaBoiteSeRange(unittest.TestCase):
    def test_ranger_puis_effacer(self):
        depot = {f"{seances_rameur.BOITE}/1.json": json.dumps([{"seance": {"id": "2026-11-29-180000", "machine": "velo", "debut": "2026-11-29T18:00:00+01:00", "capteur": {"distance": 5000}}}]),
                 f"{seances_rameur.BOITE}/2.json": "pas du json"}
        fichiers, effaces = {}, []
        lister = lambda d: sorted((p.rsplit("/", 1)[1], "sha" + p[-6]) for p in depot if p.startswith(d + "/"))  # noqa: E731
        faites, restees = seances_rameur.ranger_boite(lister, lambda p: depot[p], lambda p: fichiers.get(p),
                                                      lambda p, o, m: fichiers.__setitem__(p, o) or True, lambda p, sha: effaces.append(p) or True)
        self.assertEqual((faites, restees), (1, 1))
        self.assertEqual(effaces, [f"{seances_rameur.BOITE}/1.json"])
        self.assertEqual([s["id"] for s in fichiers[seances_rameur.AUTRES]["seances"]], ["2026-11-29-180000"])
        self.assertNotIn(seances_rameur.FICHIER, fichiers)

    def test_une_seance_qui_ne_se_range_pas_reste(self):
        depot = {f"{seances_rameur.BOITE}/1.json": json.dumps([{"seance": {"id": "x1", "debut": "2026-11-29T18:00:00+01:00"}}])}
        effaces = []
        faites, restees = seances_rameur.ranger_boite(lambda d: [("1.json", "s")], lambda p: depot[p], lambda p: None, lambda p, o, m: False, lambda p, sha: effaces.append(p) or True)
        self.assertEqual((faites, restees, effaces), (0, 1, []))


class LaPageDuHasard(unittest.TestCase):
    """(2/12) /hasard.html : le petit test de la carte graphique à ouvrir sur la tablette ; aucune donnée, jamais indexée."""
    def test_la_page_est_fabriquee_sans_rien_de_personnel(self):
        import tempfile
        sys.path.insert(0, str(RACINE / "riviere" / "outils"))
        import pathetico
        with tempfile.TemporaryDirectory() as t:
            pathetico.fabriquer(t)
            h = (Path(t) / "hasard.html").read_text(encoding="utf-8")
        self.assertIn("noindex", h)
        self.assertNotIn("__TEST__", h)                      # le test est bien dedans
        self.assertIn("WEBGL_debug_renderer_info", h)
        for interdit in ("fetch(", "XMLHttpRequest", "localStorage", "sendBeacon", "__MOI"):   # il ne lit, n'envoie et n'enregistre rien
            self.assertNotIn(interdit, h)
        if NODE:                                              # le JavaScript de la page se lit
            js = h[h.index("<script>") + 8:h.rindex("</script>")]
            f = Path(tempfile.mkdtemp()) / "p.js"
            f.write_text("(function(){" + js + "})", encoding="utf-8")
            r = subprocess.run([NODE, "--check", str(f)], capture_output=True, text=True)
            self.assertEqual(r.returncode, 0, r.stderr)

    @unittest.skipUnless(NODE, "node absent")
    def test_le_verdict_retient_le_pire(self):
        """(2/12) le verdict de la page : le pire état, et où chacun commence (les lignes « distance:valeurs différentes » à copier)."""
        h = (RACINE / "riviere" / "outils" / "hasard.html").read_text(encoding="utf-8")
        bloc = h[h.index("/*verdict*/"):h.index("/*fin verdict*/")]
        cas = {"0:256 100:251 500:196 1000:142 2000:83 5000:50 10000:28 20000:14": ("constant", 500, 10000),   # ce PC / la tablette (Adreno 685)
               "0:256 100:256 500:256 1000:256 2000:1 5000:1 10000:1 20000:1": ("constant", 2000, 2000),      # l'écran du vélo (Mali-G52)
               "0:256 500:256 20000:256": ("bon", None, None),
               "0:256 500:180 20000:150": ("deforme", 500, None)}
        script = bloc + ";let t='';process.stdin.on('data',c=>t+=c);process.stdin.on('end',()=>console.log(JSON.stringify(JSON.parse(t).map(s=>" \
            "verdictHasard(s.split(' ').map(x=>{const [d,n]=x.split(':');return {d:+d,v:{differentes:+n}};}))))));"
        r = subprocess.run([NODE, "-e", script], input=json.dumps(list(cas)), capture_output=True, text=True, encoding="utf-8", timeout=60)
        self.assertEqual(r.returncode, 0, r.stderr)
        for (ligne, (pire, deforme, constant)), V in zip(cas.items(), json.loads(r.stdout)):
            self.assertEqual((V["pire"], V["deforme"], V["constant"]), (pire, deforme, constant), ligne)
        self.assertEqual(json.loads(r.stdout)[0]["texte"], "déformé dès 500 cases, pratiquement constant dès 10000 cases")
        self.assertEqual(json.loads(r.stdout)[1]["texte"], "constant dès 2000 cases")


if __name__ == "__main__":
    unittest.main()
