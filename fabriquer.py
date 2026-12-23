"""Fabrique Bulle B : python fabriquer.py [dossier]   (sans dossier : dist/, à côté de ce fichier)

Une page (page.html, page.css, tous les modules de code/ dans l'ordre de ordre.json) et quatre dossiers posés à côté d'elle : le décor (niveau/), ce que
chaque heure y change (ambiances/), le cycliste (coureur/), les images et les polices du menu (menu/). Leur nom porte une empreinte de leur contenu : un appareil garde ce qui n'a pas changé.
Rien de personnel dans la page : le jeu demande les données du joueur au serveur (/api/moi). Python seul, aucune autre dépendance."""
import base64, hashlib, json, re, shutil, sys
from pathlib import Path

ICI = Path(__file__).resolve().parent
SEUL = re.compile(r"^[ \t]*(?://[^\n]*|/\*(?s:(?:(?!\*/).)*)\*/[ \t]*)\n", re.M)  # une ligne, ou un bloc, de commentaire
BOUT = re.compile(r'(?<=[;{},)\]])[ \t]{2,}//[^\n`"]*$', re.M)  # un commentaire en bout de ligne (deux espaces au moins, jamais dans une chaîne)
leger = lambda code: BOUT.sub("", SEUL.sub("", code))


def modules():
    """les modules du jeu, dans l'ordre où la page les lit"""
    return [ICI / "code" / (n + ".js") for n in json.loads((ICI / "code/ordre.json").read_text(encoding="utf-8"))]


def deposer(nom, sortie):
    """copie nom/ dans la page sous un nom qui change avec son contenu ; renvoie son adresse et son poids"""
    F = sorted(f for f in (ICI / nom).iterdir() if f.suffix != ".txt" and f.name != "route.bin")   # la route est dans la page
    octets = {f.name: (leger(f.read_text(encoding="utf-8")).encode() if f.suffix == ".js" else f.read_bytes()) for f in F}
    d = nom + "-" + hashlib.sha256(b"".join(n.encode() + o for n, o in octets.items())).hexdigest()[:12]
    for vieux in sortie.glob(nom + "-????????????"):
        if vieux.name != d:
            shutil.rmtree(vieux)
    (sortie / d).mkdir(exist_ok=True)
    for n, o in octets.items():
        (sortie / d / n).write_bytes(o)
    return "./" + d + "/", sum(map(len, octets.values()))


def page(sortie):
    sortie = Path(sortie)
    sortie.mkdir(parents=True, exist_ok=True)
    (niveau, poids), (coureur, _), (menu, _), (ambiances, _) = (deposer(n, sortie) for n in ("niveau", "coureur", "menu", "ambiances"))
    lieux = dict(DOSSIER_NIVEAU=niveau, DOSSIER_AMBIANCES=ambiances, POIDS_NIVEAU=poids, DOSSIER_COUREUR=coureur, DOSSIER_MENU=menu, ROUTE=base64.b64encode((ICI / "niveau/route.bin").read_bytes()).decode())
    jeu = "const " + ", ".join(k + " = " + json.dumps(v) for k, v in lieux.items()) + ";\n" + "\n".join(leger(f.read_text(encoding="utf-8")) for f in modules())
    assert "</script" not in jeu, "« </script » dans un module couperait la page"
    html = (ICI / "page.html").read_text(encoding="utf-8")
    style = (ICI / "page.css").read_text(encoding="utf-8").replace("__MENU__", menu)
    for repere, texte in (("__STYLE__", style), ("__JEU__", jeu)):
        assert html.count(repere) == 1, repere
        html = html.replace(repere, texte)
    (sortie / "index.html").write_text(html, encoding="utf-8", newline="\n")
    return sortie / "index.html"


if __name__ == "__main__":
    f = page(sys.argv[1] if len(sys.argv) > 1 else ICI / "dist")
    print(f"{f} : page {f.stat().st_size // 1024} Ko, en tout {sum(x.stat().st_size for x in f.parent.rglob('*') if x.is_file()) // 1024} Ko")
