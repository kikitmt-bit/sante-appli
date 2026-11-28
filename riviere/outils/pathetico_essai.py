"""Essayer Pathetico sur ce PC, sans Cloudflare : sert riviere/cloudflare/dist/ (python riviere/outils/pathetico.py d'abord) et imite le petit serveur.

    python riviere/outils/pathetico_essai.py [port]        (.claude/launch.json : « pathetico », port 8790)

GET /api/moi renvoie des données fictives (un faux record, une fausse dernière séance, des couleurs de dresseur, le circuit du jour d'essai
riviere/outils/jour-essai.json s'il existe) ; POST /api/seance et /api/signalement les gardent en mémoire : GET /api/recu pour les relire."""
import json
import sys
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

DIST = Path(__file__).resolve().parents[1] / "cloudflare" / "dist"
JOUR = Path(__file__).resolve().parent / "jour-essai.json"
RECU = []


def moi():
    d = {"api": True, "inscrit": True, "lien": None, "m_coup": 8.9, "kiki": True, "records": {},
         "derniere": {"quand": "28/11 à 18:05", "distance": 2650, "estime": None, "tours": 1},
         "dernieres": {"velo": {"quand": "28/11 à 19:00", "distance": 8200, "estime": None, "tours": 3}},
         "dresseur": {"casquette": "vert", "veste": "jaune"}}
    if JOUR.exists():
        import sys as _s
        _s.path.insert(0, str(Path(__file__).resolve().parents[1]))
        import jour as J
        d["jour"] = J.pour_le_jeu(json.loads(JOUR.read_text(encoding="utf-8")), {})
    return d


class Essai(SimpleHTTPRequestHandler):
    def __init__(self, *a, **k):
        super().__init__(*a, directory=str(DIST), **k)

    def _json(self, o, code=200):
        b = json.dumps(o, ensure_ascii=False).encode()
        self.send_response(code)
        self.send_header("content-type", "application/json; charset=utf-8")
        self.send_header("content-length", str(len(b)))
        self.end_headers()
        self.wfile.write(b)

    def do_GET(self):
        if self.path.startswith("/api/moi"):
            return self._json(moi())
        if self.path.startswith("/api/recu"):
            return self._json(RECU)
        return super().do_GET()

    def do_POST(self):
        corps = json.loads(self.rfile.read(int(self.headers.get("content-length") or 0)) or "null")
        RECU.append({"route": self.path, "corps": corps})
        if self.path.startswith("/api/seance"):
            return self._json({"ok": True, "ids": [e["seance"]["id"] for e in corps]})
        if self.path.startswith("/api/signalement"):
            return self._json({"ok": True, "ids": [s["id"] for s in corps]})
        return self._json({"erreur": "inconnu"}, 404)


if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8790
    print(f"Pathetico (essai) : http://localhost:{port}", flush=True)
    ThreadingHTTPServer(("127.0.0.1", port), Essai).serve_forever()
