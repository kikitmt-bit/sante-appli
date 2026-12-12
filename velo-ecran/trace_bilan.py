"""Le bilan d'une trace Chrome du vélo (12/12, Bulle lot 4) : pour chaque fil de chaque processus, le temps propre de chaque tâche (ms par seconde).
    python velo-ecran/cdp.py trace 6 sortie.json      (la trace : catégories toplevel, gpu, viz, cc, blink, v8, devtools.timeline…)
    python velo-ecran/trace_bilan.py sortie.json [n]  (les n tâches les plus chères de chaque fil occupé à plus de 5 ms par seconde)
« Temps propre » = la durée d'une tâche moins celle des tâches qu'elle contient (comme un profil) : la somme d'un fil = son temps occupé.
Attention : la trace elle-même coûte (surtout devtools.timeline) ; pour des chiffres justes, jeu/diag.js et velo-ecran/diag.py."""
import json
import sys
from collections import defaultdict


def bilan(evts, n=14, seuil=5):
    noms, evs = {}, defaultdict(list)
    for e in evts:
        if e.get("ph") == "M" and e.get("name") == "thread_name":
            noms[(e["pid"], e["tid"])] = e["args"]["name"]
        if e.get("ph") == "M" and e.get("name") == "process_name":
            noms[(e["pid"], None)] = e["args"]["name"]
        if e.get("ph") == "X" and "dur" in e:
            evs[(e["pid"], e["tid"])].append(e)
    be = defaultdict(list)
    for e in evts:
        if e.get("ph") in ("B", "E"):
            be[(e["pid"], e["tid"])].append(e)
    for k, L in be.items():
        pile = []
        for e in sorted(L, key=lambda e: e["ts"]):
            if e["ph"] == "B":
                pile.append(e)
            elif pile:
                b = pile.pop()
                evs[k].append({"name": b["name"], "ts": b["ts"], "dur": e["ts"] - b["ts"]})
    ts = [e["ts"] for L in evs.values() for e in L]
    duree = (max(ts) - min(ts)) / 1e6 if ts else 1
    sortie = {"duree_s": round(duree, 2), "fils": []}
    for k, L in evs.items():
        L.sort(key=lambda e: (e["ts"], -e["dur"]))
        propre, pile = defaultdict(float), []
        for e in L:
            while pile and pile[-1]["ts"] + pile[-1]["dur"] <= e["ts"]:
                pile.pop()
            if pile:
                propre[pile[-1]["name"]] -= min(e["dur"], pile[-1]["ts"] + pile[-1]["dur"] - e["ts"])
            propre[e["name"]] += e["dur"]
            pile.append(e)
        tot = sum(propre.values()) / 1e3 / duree
        if tot < seuil:
            continue
        sortie["fils"].append({"processus": noms.get((k[0], None), str(k[0])), "fil": noms.get(k, str(k[1])), "ms_par_s": round(tot, 1),
                               "top": [(nm, round(v / 1e3 / duree, 2)) for nm, v in sorted(propre.items(), key=lambda kv: -kv[1])[:n]]})
    sortie["fils"].sort(key=lambda f: -f["ms_par_s"])
    return sortie


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    b = bilan(json.load(open(sys.argv[1], encoding="utf-8"))["traceEvents"], int(sys.argv[2]) if len(sys.argv) > 2 else 14)
    print("durée", b["duree_s"], "s")
    for f in b["fils"]:
        print(f"\n== {f['processus']} / {f['fil']} : {f['ms_par_s']} ms par seconde")
        for nm, v in f["top"]:
            print(f"   {v:>7}  {nm}")
