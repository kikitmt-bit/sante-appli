"""Serveur d'essai de « La Rivière » : python riviere/serveur.py [port]
La page est assemblée à chaque chargement (on retouche un fichier, on recharge). ?niveau=<nom> choisit le niveau (sinon : essai).
?pur=1 : le contrôle sans dessin (le même que les contrôles automatiques), son bilan s'affiche dans la page.
?records=1 : la page reçoit les records de riviere/outils/records-essai.json (comme ceux du serveur ; fichier gardé sur ce PC seulement).
?jeu=velo : (8/12, Pathetico monde) la page du jeu de vélo, à part (moteur_velo/, page.page(..., velo=True)) ; circuit par défaut : velo-bourg (« Le tour du bourg », les 500 m de la phase 1 ; velo-quais : &niveau=velo-quais).
?jour=1 : la page reçoit le circuit du jour de riviere/outils/jour-essai.json (python riviere/outils/circuit_du_jour.py --sortie riviere/outils/jour-essai.json), avec un faux ami au classement."""
import http.server
import importlib
import os
import sys
from pathlib import Path
from urllib.parse import parse_qs, unquote, urlparse

sys.path.insert(0, str(Path(__file__).resolve().parent))
import page  # noqa: E402


def lien_local():
    """Pour essayer avec la vraie montre sur ce PC : le même lien que l'appli, calculé avec la clé de montre/secret.properties (jamais publiée)."""
    import hashlib
    f = Path(__file__).resolve().parent.parent / "montre" / "secret.properties"
    cle = next((l.split("=", 1)[1].strip() for l in f.read_text(encoding="utf-8").splitlines() if l.startswith("JEU_CLE=")), "") if f.exists() else ""
    return hashlib.sha256(f"rameur|{cle}|kiki".encode()).hexdigest()[:20] if cle else None


class H(http.server.BaseHTTPRequestHandler):
    def do_GET(self):
        if urlparse(self.path).path == "/mesures.js":  # les instruments de mesure (riviere/outils/mesures.js) : fetch("/mesures.js").then(r => r.text()).then(t => (0, eval)(t))
            octets = (Path(__file__).resolve().parent / "outils" / "mesures.js").read_bytes()
            self.send_response(200)
            self.send_header("Content-Type", "text/javascript; charset=utf-8")
            self.send_header("Content-Length", str(len(octets)))
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            self.wfile.write(octets)
            return
        if urlparse(self.path).path in ("/redzone", "/redzone/", "/api/redzone"):  # (7/12) la Red Zone à vélo (riviere/redzone/index.html) ; son résumé des pronos d'essai : outils/redzone-essai.json (hors dépôt)
            api = urlparse(self.path).path == "/api/redzone"
            f = Path(__file__).resolve().parent / ("outils/redzone-essai.json" if api else "redzone/index.html")
            octets = f.read_bytes() if f.exists() else b'{"erreur": "pas de outils/redzone-essai.json"}'
            self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8" if api else "text/html; charset=utf-8")
            self.send_header("Content-Length", str(len(octets)))
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            self.wfile.write(octets)
            return
        if urlparse(self.path).path in ("/da", "/da/"):  # (2/12) les scènes d'essai de la direction artistique du vélo (riviere/da/index.html, VELO-DA.md)
            octets = (Path(__file__).resolve().parent / "da" / "index.html").read_bytes()
            self.send_response(200)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Content-Length", str(len(octets)))
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            self.wfile.write(octets)
            return
        if urlparse(self.path).path == "/api/moi":  # (12/12, Bulle lot 5) la page publiée (/dist/…) demande ses données d'abord : rien de perso ici
            octets = b'{"api": true, "inscrit": true, "records": {}, "dernieres": {}, "dresseur": {}}'
            self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(octets)))
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            self.wfile.write(octets)
            return
        if urlparse(self.path).path == "/api/velo":  # (16/12) les sorties du menu de Bulle, inventées : outils/sorties-essai.json (hors dépôt)
            f = Path(__file__).resolve().parent / "outils" / "sorties-essai.json"
            octets = f.read_bytes() if f.exists() else b'{"v": 1, "jours": [], "dernieres": []}'
            self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(octets)))
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            self.wfile.write(octets)
            return
        if urlparse(self.path).path.startswith("/dist/"):  # (12/12, Bulle lot 5) la page telle que publiée (python riviere/outils/pathetico.py --monde riviere/cloudflare/dist/monde), avec ses fichiers livrés (sols/, niveaux/) : /dist/monde/?…
            racine = (Path(__file__).resolve().parent / "cloudflare" / "dist").resolve()
            f = (racine / unquote(urlparse(self.path).path[len("/dist/"):])).resolve()
            if f.is_dir():
                f = f / "index.html"
            if racine not in f.parents or not f.is_file():
                self.send_error(404)
                return
            octets = f.read_bytes()
            self.send_response(200)
            self.send_header("Content-Type", {".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".json": "application/json"}.get(f.suffix, "application/octet-stream"))
            self.send_header("Content-Length", str(len(octets)))
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            self.wfile.write(octets)
            return
        if urlparse(self.path).path.startswith("/monde/"):  # (7/12) le nouveau monde de Pathetico : les scènes d'essai (riviere/monde/, PLAN-MONDE.md)
            racine = (Path(__file__).resolve().parent / "monde").resolve()
            f = (racine / unquote(urlparse(self.path).path[len("/monde/"):])).resolve()
            if f.is_dir():
                f = f / "index.html"
            if racine not in f.parents or not f.is_file():
                self.send_error(404)
                return
            octets = f.read_bytes()
            self.send_response(200)
            self.send_header("Content-Type", {".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".json": "application/json"}.get(f.suffix, "application/octet-stream"))
            self.send_header("Content-Length", str(len(octets)))
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            self.wfile.write(octets)
            return
        if urlparse(self.path).path.startswith("/velo/"):  # (2/12) le nouveau jeu de vélo (dossier velo/ : vestiaire, modèles), fichiers servis tels quels
            racine = (Path(__file__).resolve().parent.parent / "velo").resolve()
            f = (racine / unquote(urlparse(self.path).path[len("/velo/"):])).resolve()
            if f.is_dir():
                f = f / "index.html"
            if racine not in f.parents or not f.is_file():
                self.send_error(404)
                return
            octets = f.read_bytes()
            self.send_response(200)
            self.send_header("Content-Type", {".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8",
                                              ".glb": "model/gltf-binary", ".json": "application/json"}.get(f.suffix, "application/octet-stream"))
            self.send_header("Content-Length", str(len(octets)))
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            self.wfile.write(octets)
            return
        if urlparse(self.path).path != "/":
            self.send_error(404)
            return
        importlib.reload(page)
        q = parse_qs(urlparse(self.path).query)
        velo = (q.get("jeu") or [""])[0] == "velo"
        niveau = (q.get("niveau") or ["velo-bourg" if velo else "vichy-lac"])[0]
        try:
            if q.get("pur"):
                js = page.controle(niveau).split("\n", 2)[2]  # sans les faux « window » et « document » : ici, il y a un vrai navigateur
                octets = ("<!doctype html><meta charset='utf-8'><pre id='b'>…</pre><script>\"use strict\";\n" + js.replace("</", "<\\/")
                          + "\ndocument.getElementById('b').textContent = JSON.stringify(globalThis.__bilan, null, 1);</script>").encode("utf-8")
            else:
                essai = Path(__file__).resolve().parent / "outils" / "records-essai.json"
                records = __import__("json").loads(essai.read_text(encoding="utf-8")) if q.get("records") and essai.exists() else {}
                donnees = {"lien": lien_local(), "force": bool(q.get("niveau")), "records": records}
                fj = Path(__file__).resolve().parent / "outils" / "jour-essai.json"
                if q.get("jour") and fj.exists():  # le circuit du jour (étape 5) : outils/circuit_du_jour.py --sortie riviere/outils/jour-essai.json ; classement tiré des records d'essai
                    import jour as J
                    fichier = __import__("json").loads(fj.read_text(encoding="utf-8"))
                    donnees["jour"] = J.pour_le_jeu(fichier, J.classement(fichier, {"kiki": records, "ami": {"records": {"x": {"machine": "rameur", "niveau": (fichier.get("rameur") or {}).get("id"), "tour": {"t": 612.4}}}}},
                                                                         {"kiki": {"nom": "Kiki"}, "ami": {"nom": "Un ami"}}, "kiki"))
                octets = page.page(donnees=donnees, niveau=niveau, velo=velo).encode("utf-8")
                if q.get("cadre"):  # comme dans l'appli : la page dans un cadre (pour essayer le changement de circuit sans rechargement de l'appli)
                    import html as _html
                    octets = ("<!doctype html><meta charset='utf-8'><body style='margin:0'><iframe style='border:0;width:100vw;height:100vh' srcdoc=\"" + _html.escape(octets.decode("utf-8"), quote=True) + "\"></iframe>").encode("utf-8")
        except Exception as e:  # un fichier mal écrit : on le dit dans la page
            octets = f"<pre>Erreur : {e}</pre>".encode("utf-8")
        self.send_response(200)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.send_header("Content-Length", str(len(octets)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(octets)

    def do_POST(self):
        """L'éditeur, sur ce PC seulement : « Écrire dans le jeu » range un circuit dans contenu/niveaux (un nom simple, jamais ailleurs)."""
        import json
        import re
        try:
            if urlparse(self.path).path != "/niveau":
                raise ValueError("adresse inconnue")
            n = json.loads(self.rfile.read(int(self.headers.get("Content-Length") or 0)).decode("utf-8"))
            nom = re.sub(r"[^a-z0-9-]", "", str(n.get("id", "")).lower())[:40]
            if not nom or not isinstance(n.get("pieces"), list):
                raise ValueError("ce n'est pas un circuit")
            n["id"] = nom
            f = Path(__file__).resolve().parent / "contenu" / "niveaux" / (nom + ".json")
            f.write_text(json.dumps(n, ensure_ascii=False, indent=1), encoding="utf-8")
            texte = f"Écrit : contenu/niveaux/{nom}.json (il sera dans le jeu au prochain envoi sur GitHub)."
        except Exception as e:
            texte = f"Échec : {e}"
        octets = texte.encode("utf-8")
        self.send_response(200)
        self.send_header("Content-Type", "text/plain; charset=utf-8")
        self.send_header("Content-Length", str(len(octets)))
        self.end_headers()
        self.wfile.write(octets)

    def log_message(self, *a):
        pass


if __name__ == "__main__":
    port = int(os.environ.get("PORT") or (sys.argv[1] if len(sys.argv) > 1 else 8780))  # PORT : le port que donne l'appli Claude quand le 8780 est pris
    http.server.ThreadingHTTPServer(("127.0.0.1", port), H).serve_forever()
