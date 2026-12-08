"""Le budget du nouveau monde de Pathetico (phase 0b, 8/12) : refuse un niveau trop lourd pour l'écran du vélo, AVANT de le montrer.

    python riviere/outils/budget.py                      le coin d'essai (/monde/essais/), fin d'après-midi, 4 cyclistes
    python riviere/outils/budget.py --pas 5 --coureurs 3 --amb 4
    python riviere/outils/budget.py --page "/monde/essais/?formes=genereuses"

Comment : la page est ouverte dans Chrome (sur le PC, sans fenêtre) ; la caméra du jeu est posée tous les `pas` mètres le long du parcours
et une image est dessinée à chaque fois (window.__releve) ; on lit ce que la carte graphique reçoit vraiment : triangles et dessins, après
le tri de ce qui est hors champ. On en déduit le temps que mettrait l'écran du vélo, avec le modèle mesuré sur lui (MODELE ci-dessous,
riviere/PLAN-MONDE.md, « Le budget »). Un seul endroit hors budget suffit : le niveau est refusé (code de sortie 1) et l'endroit est dit.

Les chiffres du budget viennent des mesures sur le vélo (Mali-G52, monde à 1920 x 1080). Ils se refont quand le rendu change : voir
PLAN-MONDE.md, « Refaire les mesures »."""
import argparse
import subprocess
import sys
import time
import urllib.request
from pathlib import Path

ICI = Path(__file__).resolve().parent
RACINE = ICI.parent
sys.path.insert(0, str(ICI))
from captures import port_libre  # noqa: E402

# Le modèle de l'écran du vélo (mesuré le 8/12, PLAN-MONDE.md, « Le budget ») : une image = FIXE (l'étalonnage plein écran, Chrome, le jeu)
# + le monde : un fond (ciel et sol qui couvrent l'écran) + chaque dessin du décor (~0,02 ms) + chaque cycliste complet (~2,9 ms : 1,05 ms de
# carte graphique, ses 22 dessins compris, et 1,9 ms de processeur pour ses gestes). Vérifié sur deux tours : 1 cycliste 18 ms, 4 cyclistes 27 ms.
# Les triangles ne comptent presque pas (jusqu'à 330 000 mesurés) : au-delà de LIMITE_TRI, rien n'a été mesuré, donc refusé.
MODELE = {"fixe_ms": 13.5, "fond_ms": 0.7, "ms_par_dessin": 0.02, "ms_par_coureur": 2.9, "dessins_par_coureur": 22}
# Le budget : 30 images/s = 33,3 ms par image ; une image doit tenir en 25 ms écran frais, pour encaisser la chaleur (la carte graphique
# passe de 800 à 560 MHz vers 55 °C) et une image plus lourde que les autres.
BUDGET = {"ms": 25.0, "triangles": 400000}


def releve(page, pas, coureurs, amb):
    from playwright.sync_api import sync_playwright
    port = port_libre()
    srv = subprocess.Popen([sys.executable, str(RACINE / "serveur.py"), str(port)], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    try:
        sep = "&" if "?" in page else "?"
        url = f"http://localhost:{port}{page}{sep}amb={amb}&coureurs={coureurs}&propre=1&fige=1"
        for _ in range(60):
            try:
                urllib.request.urlopen(url, timeout=10).read(10)
                break
            except Exception:
                time.sleep(.3)
        with sync_playwright() as p:
            nav = p.chromium.launch(channel="chrome", headless=True, args=["--ignore-gpu-blocklist", "--enable-gpu"])
            pg = nav.new_page(viewport={"width": 1920, "height": 1080})
            erreurs = []
            pg.on("pageerror", lambda e: erreurs.append(str(e)))
            pg.goto(url, timeout=180000)
            pg.wait_for_function("window.__pret !== undefined", timeout=180000)
            if pg.evaluate("window.__pret") != "ok":
                raise SystemExit("la page n'a pas démarré : " + str(pg.evaluate("window.__pret")))
            R = pg.evaluate(f"window.__releve({pas})")
            nav.close()
        for e in dict.fromkeys(erreurs):
            print("ERREUR", e[:400])
        return R
    finally:
        srv.terminate()


COUREURS = 1


def temps(tri, dessins):
    M = MODELE
    return M["fixe_ms"] + M["fond_ms"] + M["ms_par_dessin"] * (dessins - M["dessins_par_coureur"] * COUREURS) + M["ms_par_coureur"] * COUREURS


def juger(R):
    """[(s, triangles, dessins)] -> (refus, lignes) ; un refus = un endroit où l'une des trois limites est dépassée."""
    refus = []
    for s, tri, d in R:
        ms = temps(tri, d)
        pourquoi = [n for n, ok in (("temps", ms <= BUDGET["ms"]), ("triangles", tri <= BUDGET["triangles"])) if not ok]
        if pourquoi:
            refus.append((s, tri, d, ms, pourquoi))
    return refus


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--page", default="/monde/essais/")
    ap.add_argument("--pas", type=float, default=10)
    ap.add_argument("--coureurs", type=int, default=4)
    ap.add_argument("--amb", type=int, default=2)
    o = ap.parse_args()
    COUREURS = o.coureurs
    R = releve(o.page, o.pas, o.coureurs, o.amb)
    pire = max(R, key=lambda r: temps(r[1], r[2]))
    moy = sum(temps(r[1], r[2]) for r in R) / len(R)
    print(f"{len(R)} endroits relevés (un tous les {o.pas:g} m), {o.coureurs} cyclistes")
    print(f"au pire : {pire[1] / 1000:.0f} k triangles, {pire[2]} dessins au mètre {pire[0]:g} -> {temps(pire[1], pire[2]):.1f} ms sur le vélo (budget {BUDGET['ms']:g} ms)")
    print(f"en moyenne : {moy:.1f} ms")
    refus = juger(R)
    for s, tri, d, ms, pq in refus[:20]:
        print(f"  HORS BUDGET au mètre {s:g} : {tri / 1000:.0f} k triangles, {d} dessins, {ms:.1f} ms ({', '.join(pq)})")
    if refus:
        print(f"REFUSÉ : {len(refus)} endroit(s) hors budget")
        sys.exit(1)
    print("ACCEPTÉ")
