"""Mesurer un chargement du jeu sur l'écran du vélo (12/12, Bulle lot 5) : le temps de chaque étape et le profil du processeur pendant la construction.

    PORT_PC=8785 python velo-ecran/chargement.py "/dist/monde/?cable=0" [--premier] [--sans-profil] [--sortie fichier.json]

L'adresse est servie par le serveur d'essai du PC (python riviere/serveur.py <port>, vu du vélo comme localhost:8780 par adb reverse).
--premier : efface d'abord le cache du monde sur l'appareil (IndexedDB « pathetico-grille-velo » et « pathetico-sol-velo » de localhost:8780),
comme le premier chargement après une nouvelle version. Il faut un onglet d'essai déjà ouvert (sh velo-ecran/ouvrir.sh --garer en ouvre un) ;
jamais un autre onglet (le vrai jeu de Kiki). Rend : les étapes (CHANTIER.etapes), le temps jusqu'au menu, jusqu'au monde prêt, et les
fonctions qui ont pris le plus de processeur pendant ce temps (ms en tout, temps propre)."""
import asyncio
import json
import sys
import time
import urllib.request
from collections import defaultdict
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import cdp  # noqa: E402

import websockets  # noqa: E402


def onglet_essai():
    for o in cdp.onglets():
        if "localhost:8780/" in o.get("url", ""):
            return o
    raise SystemExit("aucun onglet d'essai (localhost:8780) : sh velo-ecran/ouvrir.sh --garer d'abord")


async def session(o, fn):
    async with websockets.connect(o["webSocketDebuggerUrl"], max_size=2 ** 30, ping_interval=None) as ws:
        c = cdp.Cdp(ws)
        t = asyncio.create_task(c.lire())
        try:
            return await fn(c)
        finally:
            t.cancel()


async def mesurer(url, premier, profil):
    o = onglet_essai()

    async def avant(c):
        if premier:
            await cdp.evaluer(c, "localStorage.removeItem('riviere_traces'), Promise.all(['pathetico-grille-velo', 'pathetico-sol-velo'].map(n => new Promise(r => { const q = indexedDB.deleteDatabase(n); q.onsuccess = q.onerror = q.onblocked = () => r(n); })))")
        await c.envoyer("Page.enable")
        await c.envoyer("Page.bringToFront")
        if profil:
            await c.envoyer("Profiler.enable")
            await c.envoyer("Profiler.setSamplingInterval", interval=1000)
            await c.envoyer("Profiler.start")
        t0 = time.time()
        await c.envoyer("Runtime.evaluate", expression="window.__ancienne = true; 1")   # (la page d'avant reste là tant que la nouvelle n'est pas arrivée : marquée, jamais lue)
        await c.envoyer("Page.navigate", url=url)   # (location.replace vers la même adresse ne rechargeait pas, 12/12)
        fin = None
        for _ in range(240):
            await asyncio.sleep(1)
            try:
                r = await asyncio.wait_for(c.envoyer("Runtime.evaluate", expression="window.__pret && !window.__ancienne ? JSON.stringify({pret: __pret, maintenant: performance.now(), menu: (window.__chantier || {}).menuMs, etapes: __chantier.etapes, detail: __chantier.detail || null, leger: typeof LEGER !== 'undefined' && LEGER, niveau: NIVEAU.id, version: VERSION_MAILLES}) : ''", returnByValue=True), 20)
            except asyncio.TimeoutError:
                continue
            v = r.get("result", {}).get("result", {}).get("value")
            if v:
                fin = json.loads(v)
                break
        fin = fin or {"erreur": "pas prêt en 4 min"}
        fin["horloge_s"] = round(time.time() - t0, 1)
        if profil:
            p = (await c.envoyer("Profiler.stop"))["result"]["profile"]
            noeuds = {n["id"]: n for n in p["nodes"]}
            propre = defaultdict(float)
            dts = p.get("timeDeltas") or []
            for s, dt in zip(p.get("samples") or [], dts[1:] + [0]):
                f = noeuds[s]["callFrame"]
                propre[(f["functionName"] or "(anonyme)") + ":" + str(f.get("lineNumber", 0) + 1)] += dt
            fin["profil_ms"] = [(k, round(v / 1e3)) for k, v in sorted(propre.items(), key=lambda kv: -kv[1])[:40]]
        return fin

    return await session(o, avant)


def main():
    sys.stdout.reconfigure(encoding="utf-8")
    a = sys.argv[1:]
    url = next(x for x in a if not x.startswith("--"))
    if url.startswith("/"):
        url = "http://localhost:8780" + url
    sortie = a[a.index("--sortie") + 1] if "--sortie" in a else None
    cdp.preparer()
    cdp.adb("shell", "input", "keyevent", "KEYCODE_WAKEUP")
    r = asyncio.run(mesurer(url, "--premier" in a, "--sans-profil" not in a))
    r["temperature"] = cdp.adb("shell", "cat", "/sys/class/thermal/thermal_zone0/temp").strip()
    texte = json.dumps(r, ensure_ascii=False, indent=1)
    if sortie:
        Path(sortie).write_text(texte, encoding="utf-8")
    print(texte)


if __name__ == "__main__":
    main()
