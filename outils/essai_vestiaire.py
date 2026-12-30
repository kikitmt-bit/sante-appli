"""Le vrai vestiaire dans une page à part, pour l'essayer sans ouvrir le jeu ni rien mettre en ligne :   python outils/essai_vestiaire.py dossier   (2 s ; après python fabriquer.py)

Écrit dossier/vestiaire.html, avec coureur/ et menu/ à côté : 4 Mo, à poser tels quels dans une page privée. C'est le jeu du moment, qui n'ouvre que son vestiaire et ne lit aucun décor (les klaxons sonnent).
En fermant, la page le dit à celle qui la contient (postMessage {vestiaire: "garde" ou "ferme"}) ; seule, elle rouvre. Les choix restent sur l'appareil, à part de ceux du jeu. Rien ne part de cette page."""
import re, shutil, sys
from pathlib import Path

ICI = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ICI / "outils"))
from promenade import remplacer

INUTILE = {"coureur": re.compile(r"^(vie-|gens-|adversaires)"), "menu": re.compile(r"^(?!vestiaire-|portrait-|coureur\.|barlow|londrina)")}
AVANT = """<style>body > :not(#vestiaire):not(#erreurJeu) { visibility:hidden!important } body { background:#a9d9e2!important }</style>
<script>try { localStorage.getItem("a"); } catch (e) { const m = {}; Object.defineProperty(window, "localStorage", {value: {getItem: k => k in m ? m[k] : null, setItem: (k, v) => { m[k] = String(v); }, removeItem: k => { delete m[k]; }}}); }</script>
</head>"""   # une page privée peut interdire la mémoire de l'appareil : on garde alors les choix le temps de la visite
APRES = """
{ const fermer = fermerVestiaire; fermerVestiaire = garde => { fermer(garde); if (parent !== window) parent.postMessage({vestiaire: garde ? "garde" : "ferme"}, "*"); else setTimeout(ouvrirVestiaire, 400); }; ouvrirVestiaire(); }
</script>
<script>
/* d'abord les données du joueur"""

if __name__ == "__main__":
    sortie = Path(sys.argv[1]); sortie.mkdir(parents=True, exist_ok=True); jeu = (ICI / "dist" / "index.html").read_text(encoding="utf-8")
    for cle, vers in (("DOSSIER_COUREUR", "coureur"), ("DOSSIER_MENU", "menu")):
        la = re.search(rf"\b{cle} = \"\./([^\"]*)/\"", jeu).group(1); jeu = jeu.replace(f"./{la}/", f"./{vers}/"); shutil.rmtree(sortie / vers, ignore_errors=True); (sortie / vers).mkdir()
        for f in (ICI / "dist" / la).iterdir():
            if not INUTILE[vers].search(f.name): shutil.copyfile(f, sortie / vers / f.name)
    for a, b in (("const PARAMS = new URLSearchParams(location.search);", 'const PARAMS = new URLSearchParams("");'), ("await fetch(dossier + nom)", 'await (nom === "sons.bin" ? fetch(dossier + nom) : new Promise(() => {}))'), ("</head>", AVANT),
                 ('fetch("/api/moi", {credentials: "same-origin", cache: "no-store"}).then(r => r.ok ? r.json() : null).then(lancer, () => lancer(null));', "lancer(null);"),
                 ("\n</script>\n<script>\n/* d'abord les données du joueur", APRES)):
        jeu = remplacer(jeu, a, b)
    (sortie / "vestiaire.html").write_text(jeu, encoding="utf-8", newline="\n"); F = [f for f in sortie.rglob("*") if f.is_file()]; print(f"{sortie} : {len(F)} fichiers, {sum(f.stat().st_size for f in F) / 1e6:.1f} Mo")
