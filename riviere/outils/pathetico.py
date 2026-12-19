"""Pathetico sur Cloudflare (étape 18 du plan) : fabrique ce qui est publié, dans un dossier (riviere/cloudflare/dist/ par défaut).

    python riviere/outils/pathetico.py [dossier]

Lot 1 (28/11) : la page est celle de l'appli, SANS AUCUNE DONNÉE PERSONNELLE dedans, jamais indexée (balise, robots.txt, en-tête).
Lot 2 (29/11) : au démarrage, la page demande ses données au petit serveur de Cloudflare (riviere/cloudflare/functions/api/, GET /api/moi :
lien de la montre, records, dernières séances, couleurs du dresseur, circuit du jour) et ne lance le jeu qu'après (5 s au plus : sans réponse,
il démarre quand même, sans tes données). Le code du jeu est donc gardé en texte (script « text/plain ») et lancé par un petit chargeur.
La tâche GitHub `.github/workflows/pathetico.yml` fabrique et publie (avec le serveur) à chaque envoi qui touche riviere/.
"""
import hashlib
import subprocess
import sys
from pathlib import Path

RACINE = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(RACINE))
from riviere import page as riviere_page  # noqa: E402

NOINDEX = '<meta name="robots" content="noindex, nofollow">'
DEBUT_JEU = '<script>\n"use strict";\n'
CHARGEUR = """<script>
/* Pathetico (lot 2) : d'abord tes données (le serveur de Cloudflare), puis le jeu. Sans réponse en 5 s, le jeu part sans elles. */
(() => {
  const src = document.getElementById("jeuSource"); let parti = false;
  const lancer = moi => { if (parti) return; parti = true; window.__MOI = moi && typeof moi === "object" ? moi : {api: true, horsLigne: true};
    const s = document.createElement("script"); s.text = src.textContent; document.body.appendChild(s); };
  setTimeout(() => lancer(null), 5000);
  fetch("/api/moi", {credentials: "same-origin", cache: "no-store"}).then(r => r.ok ? r.json() : null).then(lancer, () => lancer(null));
})();
</script>"""


def page_hasard():
    """(2/12) /hasard.html : un petit test du hasard de la carte graphique (riviere/outils/hasard_gpu.js dans riviere/outils/hasard.html), à ouvrir sur
    la tablette ou le téléphone. Aucune donnée dedans ni à l'envoi ; même protection que la page du jeu (Access), jamais indexée."""
    modele = (RACINE / "riviere" / "outils" / "hasard.html").read_text(encoding="utf-8")
    test = (RACINE / "riviere" / "outils" / "hasard_gpu.js").read_text(encoding="utf-8")
    assert "/*__TEST__*/" in modele and "</script" not in test
    return modele.replace("/*__TEST__*/", test)


def echappee_belle(d):
    """(6/12) Échappée Belle, le nouveau jeu de vélo (velo/) : la Promenade et ce qu'elle charge, sous /velo/ (même protection Access, jamais
    indexée). Le Menu perso de l'écran du vélo l'ouvre par https://pathetico.pages.dev/velo/promenade/?cable=1. Aucune donnée dedans."""
    v = d / "velo"
    (v / "promenade").mkdir(parents=True, exist_ok=True); (v / "jeu").mkdir(exist_ok=True); (v / "modeles").mkdir(exist_ok=True)
    html = (RACINE / "velo/promenade/index.html").read_text(encoding="utf-8")
    assert '<meta charset="utf-8">' in html
    (v / "promenade" / "index.html").write_text(html.replace('<meta charset="utf-8">', '<meta charset="utf-8">\n' + NOINDEX, 1), encoding="utf-8")
    for f in (RACINE / "velo/jeu").glob("*.js"):
        (v / "jeu" / f.name).write_bytes(f.read_bytes())
    for nom in ("grimpeur.glb", "grimpeur_habits.glb"):
        (v / "modeles" / nom).write_bytes((RACINE / "velo/modeles" / nom).read_bytes())


VIDE = {"lien": None, "kiki": False, "params": {}, "records": {}, "dernieres": {}, "dresseur": {}}


def envelopper(html):
    """jamais indexée ; le code du jeu gardé en texte, lancé par le chargeur une fois les données du joueur arrivées (lot 2)"""
    html = html.replace('<meta charset="utf-8">', '<meta charset="utf-8">\n' + NOINDEX, 1)
    i = html.rindex(DEBUT_JEU)  # le dernier script : les données et tout le code du jeu
    fin = html.index("</script>", i) + len("</script>")
    html = html[:i] + '<script type="text/plain" id="jeuSource">\n"use strict";\n' + html[i + len(DEBUT_JEU):fin] + "\n" + CHARGEUR + html[fin:]
    assert NOINDEX in html and html.count('id="jeuSource"') == 1, "la page n'a pas la forme attendue"
    return html


def monde(dossier, paysages_pc=False):
    """(9/12, Pathetico monde, phase 1, point 3) la page du nouveau monde à vélo (page(..., velo=True), « Le tour du bourg » d'abord), À L'ESSAI,
    sous /monde/ du même site (même protection Access, jamais indexée), pour que Kiki l'essaie en roulant sans toucher au vrai Pathetico.
    Fabriquée depuis la branche pathetico-monde par la tâche de main (python riviere/outils/pathetico.py --monde <dist>/monde) ; ses records
    et ses séances vont au même serveur (/api/), comme ceux du jeu. Le Menu perso l'ouvre par https://pathetico.pages.dev/monde/?cable=1."""
    d = Path(dossier)
    d.mkdir(parents=True, exist_ok=True)
    # (9/12) « La boucle des deux ponts » au départ (« Le tour de l'Allier » et « Le tour du bourg » restent au menu, pour comparer)
    # force : toujours le même circuit au départ, et le circuit choisi au menu n'est pas gardé (sinon il passerait aussi au vrai Pathetico,
    # même adresse, mêmes réglages sur l'appareil)
    # Même origine et même API. Les dépendances du cycliste restent dans /monde/.
    velo = RACINE / "velo"
    pieces = sorted((velo / "jeu").glob("*.js")) + [velo / "modeles" / n for n in ("grimpeur.glb", "grimpeur_habits.glb")]
    version = hashlib.sha256()
    for f in pieces:
        version.update(f.name.encode())
        version.update(hashlib.sha256(f.read_bytes()).digest())
    prefixe = "velo-" + version.hexdigest()[:16]
    for f in pieces:
        cible = d / prefixe / f.relative_to(velo)
        cible.parent.mkdir(parents=True, exist_ok=True)
        cible.write_bytes(f.read_bytes())
    images = sorted((RACINE / "riviere/tilleuls19/menu").glob("*.w*"))   # (16/12) le menu de Bulle : ses images et ses polices, à part de la page
    menu = "menu-" + hashlib.sha256(b"".join(f.read_bytes() for f in images)).hexdigest()[:16]
    (d / menu).mkdir(exist_ok=True)
    for f in images:
        (d / menu / f.name).write_bytes(f.read_bytes())
    params = dict(monde="bd", puys="1", tilleuls="1", eb="./" + prefixe + "/jeu/", menu_img="./" + menu + "/")
    html = riviere_page.page(dict(VIDE, force=True, params=params), niveau="velo-col", fusion=True, planches_a_part=d, velo=True, tilleuls=True, paysages_pc=paysages_pc)
    if paysages_pc:
        atlas = (RACINE / "riviere/tilleuls19/contenu/paysages/atlas19s.png").read_bytes()
        nom_atlas = "atlas19s-" + hashlib.sha256(atlas).hexdigest()[:12] + ".png"
        html = html.replace("atlas19s.png", nom_atlas)
        (d / nom_atlas).write_bytes(atlas)
    (d / "index.html").write_text(envelopper(html), encoding="utf-8")
    return d / "index.html"


def fabriquer(dossier=RACINE / "riviere" / "cloudflare" / "dist"):
    d = Path(dossier)
    d.mkdir(parents=True, exist_ok=True)
    (d / "hasard.html").write_text(page_hasard(), encoding="utf-8")
    echappee_belle(d)
    (d / "velo-video.html").write_bytes((RACINE / "riviere/outils/velo-video.html").read_bytes())
    (d / "redzone").mkdir(exist_ok=True)
    (d / "redzone" / "index.html").write_bytes((RACINE / "riviere/redzone/index.html").read_bytes())   # (7/12) la Red Zone à vélo, posée par-dessus Kodi
    html = riviere_page.page(VIDE, fusion=True, planches_a_part=d)
    (d / "index.html").write_text(envelopper(html), encoding="utf-8")
    (d / "robots.txt").write_text("User-agent: *\nDisallow: /\n", encoding="utf-8")
    liens = d / ".well-known"
    liens.mkdir(exist_ok=True)
    (liens / "assetlinks.json").write_bytes((RACINE / "riviere" / ".well-known" / "assetlinks.json").read_bytes())
    (d / "_headers").write_text("/*\n  X-Robots-Tag: noindex, nofollow\n  Permissions-Policy: bluetooth=(self)\n/sols/*\n  Cache-Control: public, max-age=31536000, immutable\n/planches-*\n  Cache-Control: public, max-age=31536000, immutable\n", encoding="utf-8")
    return d / "index.html"


if __name__ == "__main__":
    if sys.argv[1:2] == ["--monde"]:
        f = monde(sys.argv[2], paysages_pc=True)
    else:
        f = fabriquer(sys.argv[1]) if len(sys.argv) > 1 else fabriquer()
    options = ["--monde-bulle"] if sys.argv[1:2] == ["--monde"] else []
    subprocess.run(["node", str(RACINE / "riviere/outils/preparer_sols.cjs"), str(f.parent), *options], check=True)
    print(f"{f} : {f.stat().st_size // 1024} Ko")
