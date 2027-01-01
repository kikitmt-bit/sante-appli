"""Un tour mesuré (tour.py) où l'on change quelque chose dans la page juste avant la mesure : le modèle à copier (31/12).
    python outils/velo/messages2.py --libre "calme=dist?ambiance=nuit&adversaires=2" "sec=dist?ambiance=nuit&adversaires=2&glisse=1" --de 850 --sec 35"""
# noms qui commencent par « sec » : des messages et des lignes qui changent, mais sans aucun mouvement ; les autres : aucun message
import sys
from pathlib import Path
sys.path[:0] = [str(Path(__file__).resolve().parent), str(Path(__file__).resolve().parents[1])]
import tour  # noqa: E402
o=tour.ouvrir
def ouvrir(nom,*a,**k):
    r=o(nom,*a,**k)
    if nom.startswith("sec"): print("sec :", tour.evaluer("mouvoir = (e, ms, f) => { if (ms > 1000) { f(.5); MOUVEMENTS.set(e, {t: performance.now(), ms, f: k => { if (k === 1) f(1); }}); } else f(1); }; window.__msg = setInterval(() => annoncer('⚑ NOTÉ, MERCI !'), 4000); 'pose'"), flush=True)
    return r
tour.ouvrir=ouvrir; tour.main()
