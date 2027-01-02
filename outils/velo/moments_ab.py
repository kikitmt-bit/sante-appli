"""Deux tables de moments comparées sur le vélo, la même page (2/01) : tour.py, mais les versions dont le nom commence par « neuf » prennent la table donnée, sans refabriquer la page.
    python outils/velo/moments_ab.py --libre --table=dist/mesures/nuit-tours.json "ligne1=dist?ambiance=nuit&adversaires=2" "neuf1=…" "neuf2=…" "ligne2=…" [--de … --sec …] [--vitesse=8] --trames
L'heure ou la météo : celle de l'adresse (ambiance=…), vérifiée ; « ancien… » : les listes en ligne au 1/01, sans la correction selon les cyclistes ; --vitesse : en m/s (12,5 sinon)."""
import json, re, subprocess, sys
from pathlib import Path

sys.path[:0] = [str(Path(__file__).resolve().parent), str(Path(__file__).resolve().parents[1])]
import tour  # noqa: E402

TABLE = None; M0 = json.loads(subprocess.run(["git", "show", "240b2ba:code/course/moments.json"], capture_output=True, check=True, cwd=Path(__file__).parent).stdout); ANCIEN = M0["col:nuit"], M0["col+lisse"]
for a in [a for a in sys.argv if a.startswith(("--table=", "--vitesse="))]:
    sys.argv.remove(a); c, v = a.split("=", 1)
    if c == "--table": TABLE = json.loads(Path(v).read_text())
    else: tour.VITESSE = float(v)
ouvrir_ = tour.ouvrir


def ouvrir(nom, *a, **k):
    r = ouvrir_(nom, *a, **k); voulue = re.search(r"ambiance=(\w+)", tour.EN_PLUS[nom])[1]; assert tour.evaluer("AMBIANCE.cle") == voulue, voulue
    if nom.startswith("ancien"):   # la version en ligne au 1/01 : ses deux listes, et rien selon les cyclistes affichés
        N, L = ANCIEN; assert tour.evaluer(f"MOMENTS[2] = {{nuit: {json.dumps(N)}}}; MOMENTS[+MSAA] = {json.dumps(L)}; MOMENTS[3] = null; [+seulIci(), (MOMENTS[2][AMBIANCE.cle] || MOMENTS[+MSAA]).length]") == [0, 44]
    if nom.startswith("neuf"):
        assert tour.evaluer(f"MOMENTS[2][AMBIANCE.cle] = {json.dumps(TABLE)}; MOMENTS[2][AMBIANCE.cle]") == TABLE and tour.evaluer("(() => { const s = S.s; S.s = 1000; const r = retardIci(); S.s = s; return r; })()") == TABLE[20], "la table n'est pas prise"
    return r


tour.ouvrir = ouvrir; tour.main()
