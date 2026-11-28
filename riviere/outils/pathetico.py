"""Pathetico sur Cloudflare (étape 18 du plan, lot 1, 28/11) : fabrique la page du jeu, prête à publier, dans un dossier (dist/ par défaut).

    python riviere/outils/pathetico.py [dossier]

La page est celle de l'appli, mais SANS AUCUNE DONNÉE PERSONNELLE : ni lien de la montre, ni records, ni dernières séances, ni couleurs du
dresseur (elles arriveront au lot 2, par un petit programme Cloudflare qui sait qui est connecté). En attendant : l'essai, le faux vélo et le
Bluetooth marchent ; une vraie séance reste sur la machine. Jamais indexée par les moteurs de recherche (balise, robots.txt, en-tête).
La tâche GitHub `.github/workflows/pathetico.yml` la fabrique et la publie à chaque envoi qui touche riviere/.
"""
import sys
from pathlib import Path

RACINE = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(RACINE))
from riviere import page as riviere_page  # noqa: E402

NOINDEX = '<meta name="robots" content="noindex, nofollow">'


def fabriquer(dossier="dist"):
    d = Path(dossier)
    d.mkdir(parents=True, exist_ok=True)
    html = riviere_page.page({"lien": None, "kiki": False, "params": {}, "records": {}, "dernieres": {}, "dresseur": {}})
    html = html.replace('<meta charset="utf-8">', '<meta charset="utf-8">\n' + NOINDEX, 1)
    assert NOINDEX in html, "la balise noindex n'a pas trouvé sa place"
    (d / "index.html").write_text(html, encoding="utf-8")
    (d / "robots.txt").write_text("User-agent: *\nDisallow: /\n", encoding="utf-8")
    (d / "_headers").write_text("/*\n  X-Robots-Tag: noindex, nofollow\n  Permissions-Policy: bluetooth=(self)\n", encoding="utf-8")
    return d / "index.html"


if __name__ == "__main__":
    f = fabriquer(sys.argv[1] if len(sys.argv) > 1 else "dist")
    print(f"{f} : {f.stat().st_size // 1024} Ko")
