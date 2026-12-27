"""Ouvrir un circuit à l'essai sur l'écran du vélo, en mode de test (code/ecrans/visite.js), et garder sur ce PC ce que Kiki signale (24/12).
    python outils/velo/visite.py --libre [--page dist/voie-verte] [--dans dist-club/signalements]
    python outils/velo/visite.py --pc           la même chose sans le vélo : l'adresse s'affiche, à ouvrir sur ce PC
    --plus "ombre=0"   d'autres réglages dans l'adresse ;  --minutes 45   tout refermer seul au bout de ce temps, même sans « Fini »
Le serveur tourne tant que Kiki regarde ; il s'arrête quand il touche « Fini » (ou Ctrl+C) : l'écran du vélo revient alors au Menu perso, tout est refermé.
Chaque drapeau : une image (.webp) et sa fiche (.json : le mètre du tour, le lieu) dans un dossier au nom du jour et de l'heure. Rien ne part sur internet ; câble et ventilateur coupés.
--libre = Kiki vient de dire que le vélo est libre (obligatoire). Le PC doit rester allumé."""
import base64
import functools
import http.server
import json
import os
import re
import sys
import threading
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import cdp  # noqa: E402
import tour  # noqa: E402

ICI = Path(__file__).resolve().parents[2]
option = lambda nom, sinon: sys.argv[sys.argv.index(nom) + 1] if nom in sys.argv else sinon   # noqa: E731
FINI = threading.Event()


def garder(liste, dossier):
    """les signalements reçus ; renvoie ceux qui sont écrits (le jeu garde les autres et réessaie)"""
    ids = []
    for q in liste:
        nom = re.sub(r"[^0-9A-Za-z-]", "", str(q.get("id", "")))[:40]
        if not nom:
            continue
        dossier.mkdir(parents=True, exist_ok=True); image = str(q.pop("image", None) or "")
        if image.startswith("data:image/"):
            (dossier / f"{nom}.webp").write_bytes(base64.b64decode(image.partition(",")[2]))
        (dossier / f"{nom}.json").write_text(json.dumps(q, ensure_ascii=False), encoding="utf-8"); ids.append(q["id"])
        print(f"drapeau : mètre {q.get('metre')}, {q.get('piece')}, {'avec' if image else 'SANS'} image", flush=True)
    return ids


def serveur(page, dossier):
    class H(http.server.SimpleHTTPRequestHandler):
        def repondre(self, o):
            o = json.dumps(o).encode(); self.send_response(200); self.send_header("Content-Type", "application/json"); self.send_header("Content-Length", str(len(o))); self.end_headers(); self.wfile.write(o)

        def do_GET(self):
            if self.path.startswith("/api/"):   # un joueur vide : rien de personnel
                return self.repondre({"api": True, "inscrit": True, "records": {}, "dernieres": {}, "dresseur": {}} if self.path.startswith("/api/moi") else {"v": 1, "jours": [], "dernieres": []})
            super().do_GET()

        def do_POST(self):
            corps = self.rfile.read(int(self.headers.get("Content-Length") or 0))
            if self.path.startswith("/api/signalement"):
                return self.repondre({"ids": garder(json.loads(corps), dossier)})
            self.repondre({})
            if self.path.startswith("/api/fini"):
                FINI.set()

        def log_message(self, *a):
            pass
    s = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(H, directory=str(page))); threading.Thread(target=s.serve_forever, daemon=True).start()
    return s


def main():
    sys.stdout.reconfigure(encoding="utf-8", line_buffering=True); pc = "--pc" in sys.argv
    if not pc and "--libre" not in sys.argv:
        raise SystemExit("Demande d'abord à Kiki si le vélo est libre, puis relance avec --libre.")
    page = (ICI / option("--page", "dist/voie-verte")).resolve(); assert (page / "index.html").is_file(), page
    dossier = ICI / option("--dans", "dist-club/signalements") / time.strftime("%Y-%m-%d_%Hh%M"); srv = serveur(page, dossier); porte = srv.server_address[1]
    reglages = "test=1&cable=0&vent=0&ami=0&veille=60&leger=1&menu_perso=1&machine=velo" + ("&" + option("--plus", "") if "--plus" in sys.argv else "")
    if pc:
        print(f"http://127.0.0.1:{porte}/?{reglages}"); FINI.wait(); return print("fini", dossier)
    cdp.adb("connect", cdp.VELO)
    if "mali" not in tour.sh("ls /proc/mali/utilization"):
        raise SystemExit("l'écran du vélo ne répond pas (adb connect 192.168.0.42:5555)")
    os.environ["PORT_PC"] = str(porte); cdp.preparer()
    try:
        t = time.time(); tour.sh("input keyevent KEYCODE_WAKEUP"); tour.sh(f"am start -a android.intent.action.VIEW -d 'http://localhost:8780/?{reglages}&t={int(t)}' com.android.chrome"); time.sleep(3); tour.fermer(garder=1); pret = False
        while not pret and time.time() - t < 150:
            try:
                pret = tour.evaluer("(typeof VISITE) !== 'undefined' && S.mode === 'essai'")
            except (SystemExit, Exception):  # noqa: BLE001 : la page se charge encore
                pret = False
            time.sleep(1)
        if not pret:
            raise SystemExit("la page n'est pas prête au bout de 150 s")
        tour.evaluer("document.documentElement.requestFullscreen({navigationUI: 'hide'})", geste=True); print(f"prêt en {time.time() - t:.0f} s ; Kiki regarde")
        fini = FINI.wait(float(option("--minutes", 0)) * 60 or None); time.sleep(1); print("fini ;" if fini else "refermé tout seul ;", dossier if dossier.exists() else "aucun drapeau")
    finally:
        tour.rendre(srv)


if __name__ == "__main__":
    main()
