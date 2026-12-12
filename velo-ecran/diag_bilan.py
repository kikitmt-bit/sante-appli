"""Le bilan de plusieurs séries du banc du coût fixe (12/12, Bulle lot 4) : une ligne par fichier (diag.py --sortie), moyenne de ses mesures.
    python velo-ecran/diag_bilan.py riviere/outils/planches/diag/ab_*.json
Colonnes : images/s, % d'images en retard (côté page), jeu (ms de JavaScript par image, médiane), logique / dessin, carte graphique
(ms par image ramenées à 800 MHz), cœurs (% des quatre), et l'écran : % d'images montrées à un autre rythme que toutes les 2 trames
(SurfaceFlinger : une image en avance ou en retard d'une trame = une petite saccade). Mesures directes ; « carte graphique » est une
estimation (occupation × fréquence, relevées toutes les 0,5 s)."""
import json
import sys
from pathlib import Path


def moy(L):
    L = [x for x in L if x is not None]
    return sum(L) / len(L) if L else None


def ligne(nom, R):
    f = lambda v, d=1: "-" if v is None else f"{v:.{d}f}"
    ecran, tard = [], []
    for r in R:
        e = r.get("ecran") or {}
        c = e.get("en_vsync") or {}
        n = sum(c.values())
        if n:
            ecran.append(100 * (n - c.get("2", 0)) / n)
            # une image montrée en retard laisse un intervalle de 3 trames ou plus ; une mise à jour du HUD seule, entre deux images
            # (?hud_entre=1), ajoute des intervalles de 1 trame sans retard : on compte donc les retards à part, par image du jeu
            n3 = sum(v for k, v in c.items() if int(k) >= 3)
            # (une mise à jour seule au milieu de deux images change un « 2 » en deux « 1 » : (n1 - n3) / 2 présentations en plus)
            images = n - max(0, c.get("1", 0) - n3) / 2
            tard.append(100 * n3 / images)
    gpu = [r["gpu_eq800_ms_s"] / r["ips"] for r in R if r.get("gpu_eq800_ms_s") and r.get("ips")]
    js = [r["js"]["med"] for r in R if r.get("js")]
    lg = [r["parts"].get("logique", {}).get("med") for r in R if r.get("parts")]
    ds = [r["parts"].get("dessin", {}).get("med") for r in R if r.get("parts")]
    t = [r["temp"][1] for r in R if r.get("temp")]
    return (f"{nom:<14} {f(moy([r['ips'] for r in R]), 2):>6} i/s  retard {f(moy([r['retard'] for r in R]), 2):>5} %  jeu {f(moy(js)):>5} ms "
            f"(log {f(moy(lg))} dessin {f(moy(ds))})  carte graph. {f(moy(gpu))} ms  cœurs {f(moy([r.get('cpu_pct') for r in R]))} %  "
            f"écran irrégulier {f(moy(ecran))} %  en retard {f(moy(tard))} %  {f(moy(t))} °C  ({len(R)} mesures)")


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    for p in sys.argv[1:]:
        d = json.load(open(p, encoding="utf-8"))
        R = d if isinstance(d, list) else d.get("resultats", [])
        print(ligne(Path(p).stem, R))
