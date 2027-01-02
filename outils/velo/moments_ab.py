"""Deux tables de moments comparées sur le vélo, la même page (2/01) : tour.py, mais les versions dont le nom commence par « neuf » prennent la table donnée, sans refabriquer la page.
    python outils/velo/moments_ab.py --libre --table=dist/mesures/nuit-tours.json "ligne1=dist?ambiance=nuit&adversaires=2" "neuf1=…" "neuf2=…" "ligne2=…" [--de … --sec …] --trames"""
import json, sys
from pathlib import Path

sys.path[:0] = [str(Path(__file__).resolve().parent), str(Path(__file__).resolve().parents[1])]
import tour  # noqa: E402

i = next(k for k, a in enumerate(sys.argv) if a.startswith("--table=")); TABLE = json.loads(Path(sys.argv.pop(i)[8:]).read_text()); ouvrir_ = tour.ouvrir


def ouvrir(nom, *a, **k):
    r = ouvrir_(nom, *a, **k); cle = tour.evaluer("AMBIANCE.cle"); avant = tour.evaluer("MOMENTS[2][AMBIANCE.cle]"); assert cle == "nuit" and avant, (cle, avant)
    if nom.startswith("neuf"):
        assert tour.evaluer(f"MOMENTS[2][AMBIANCE.cle] = {json.dumps(TABLE)}; MOMENTS[2][AMBIANCE.cle]") == TABLE and tour.evaluer("(() => { const s = S.s; S.s = 1000; const r = retardIci(); S.s = s; return r; })()") == TABLE[20], "la table n'est pas prise"
    return r


tour.ouvrir = ouvrir; tour.main()
