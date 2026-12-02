"""Images exactes de la carte graphique du vélo, avec ou sans une variante du rendu (1/12) :
    python velo-ecran/capture.py <dossier> <position> [variante ...]       (le jeu doit déjà être ouvert : sh velo-ecran/ouvrir.sh "…&s=8&fige=1")
Écrit <dossier>/<position>-rien.png et <dossier>/<position>-<variante>.png : la toile du jeu (sans le HUD), prise dans la même tâche que son
dessin (riviere/outils/mesures.js, __capture) : le monde est figé, deux images ne diffèrent que par ce que fait la variante."""
import asyncio
import base64
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import cdp  # noqa: E402


async def prendre(dossier, pos, noms):
    src = (Path(__file__).resolve().parent.parent / "riviere" / "outils" / "mesures.js").read_text(encoding="utf-8")

    async def f(c):
        await cdp.evaluer(c, src)
        await cdp.evaluer(c, f"window.__capture(null, {pos}).length")   # (une première image jetée : la caméra se pose)
        await asyncio.sleep(1.5)
        for nom in [None] + noms + ["rien2"]:   # « rien2 » : le rendu normal une seconde fois (ce qui sépare deux images identiques : le bruit de mesure)
            u = await cdp.evaluer(c, f"window.__capture({('\"' + nom + '\"') if nom and nom != 'rien2' else 'null'}, {pos})")
            if isinstance(u, dict):
                raise SystemExit(f"{nom} : {u}")
            await asyncio.sleep(1.5)   # (la variante compile son programme à la première image : on la laisse finir avant de passer à la suivante)
            (dossier / f"{pos}-{nom or 'rien'}.png").write_bytes(base64.b64decode(u.split(",", 1)[1]))
            print(f"{pos}-{nom or 'rien'}.png")
    await cdp.avec_onglet(f)


if __name__ == "__main__":
    cdp.preparer()
    d = Path(sys.argv[1])
    d.mkdir(parents=True, exist_ok=True)
    asyncio.run(prendre(d, int(sys.argv[2]), sys.argv[3:]))
