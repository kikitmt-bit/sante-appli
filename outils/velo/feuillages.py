"""Un tour mesuré (tour.py) avec ou sans aucun feuillage (2/01) : le maximum qu'on peut gagner en enlevant des arbres. Les noms qui commencent par « rien » : tous les feuillages éteints, l'herbe et les troncs restent.
    python outils/velo/feuillages.py --libre "ligne1=dist?ambiance=nuit&adversaires=2" "moins1=dist/essai-moins?ambiance=nuit&adversaires=2" "rien1=dist?ambiance=nuit&adversaires=2" … --de 1400 --sec 42"""
import sys
from pathlib import Path

sys.path[:0] = [str(Path(__file__).resolve().parent), str(Path(__file__).resolve().parents[1])]
import tour  # noqa: E402

ouvrir_ = tour.ouvrir


def ouvrir(nom, *a, **k):
    r = ouvrir_(nom, *a, **k)
    vu = tour.evaluer("[AMBIANCE.vue, MATIERES.jfeuilles.visible]"); assert vu == ["nuit", True], vu
    if nom.startswith("rien"):
        assert tour.evaluer("MATIERES.jfeuilles.visible = false; MATIERES.jfeuilles.visible") is False
    return r


tour.ouvrir = ouvrir; tour.main()
