"""Le profil du processeur du jeu sur le vélo, en temps COMPRIS (12/12, Bulle lot 4) : ce que coûte chaque fonction avec tout ce qu'elle appelle.
    PORT_PC=8785 python velo-ecran/profil_arbre.py 8 [fonction …]
Sans fonction : les 40 plus chères en temps compris (ms par seconde). Avec des noms (poserCoureur, render, hud…) : ces fonctions-là, et ce
qu'elles appellent de plus cher. Échantillon toutes les 250 µs (le profil ralentit un peu le jeu : comparer entre eux, pas au banc)."""
import asyncio
import json
import sys
from collections import defaultdict
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import cdp  # noqa: E402


async def profil(c, sec):
    await c.envoyer("Profiler.enable")
    await c.envoyer("Profiler.setSamplingInterval", interval=250)
    await c.envoyer("Profiler.start")
    await asyncio.sleep(sec)
    return (await c.envoyer("Profiler.stop"))["result"]["profile"]


def main():
    sys.stdout.reconfigure(encoding="utf-8")
    cdp.preparer()
    sec, voulues = float(sys.argv[1]), sys.argv[2:]
    p = asyncio.run(cdp.avec_onglet(lambda c: profil(c, sec)))
    N = {n["id"]: n for n in p["nodes"]}
    parent = {}
    for n in p["nodes"]:
        for k in n.get("children", []):
            parent[k] = n["id"]
    nom = lambda i: (N[i]["callFrame"]["functionName"] or "(anonyme)") + ":" + str(N[i]["callFrame"].get("lineNumber", 0) + 1)
    dts = p.get("timeDeltas") or []
    compris, sous = defaultdict(float), defaultdict(lambda: defaultdict(float))
    for s, dt in zip(p.get("samples") or [], dts[1:] + [0]):
        vus, i, enfant = set(), s, None
        while i is not None:
            k = nom(i)
            if k not in vus:
                compris[k] += dt
                vus.add(k)
            if enfant is not None:
                sous[k][nom(enfant)] += dt
            enfant, i = i, parent.get(i)
    ms = lambda v: round(v / 1e3 / sec, 2)
    if not voulues:
        for k, v in sorted(compris.items(), key=lambda kv: -kv[1])[:40]:
            print(f"{ms(v):>8}  {k}")
        return
    for f in voulues:
        for k in [k for k in compris if k.split(":")[0] == f]:
            print(f"\n{ms(compris[k]):>8}  {k}  (compris)")
            for e, v in sorted(sous[k].items(), key=lambda kv: -kv[1])[:15]:
                print(f"    {ms(v):>8}  {e}")


if __name__ == "__main__":
    main()
