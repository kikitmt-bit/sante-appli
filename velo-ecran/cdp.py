"""Piloter le Chrome de l'écran du vélo depuis le PC (protocole DevTools, par ADB). Pour mesurer sans Kiki (1/12).
    python velo-ecran/cdp.py ouvrir "http://localhost:8780/?niveau=velo-quais&banc=20"   -> recharge l'onglet d'essai (jamais le vrai jeu)
    python velo-ecran/cdp.py eval "window.__banc"                                       -> évalue dans l'onglet du jeu (attend une promesse)
    python velo-ecran/cdp.py fichier riviere/outils/mesures.js                          -> y exécute un fichier
    python velo-ecran/cdp.py trace 6 sortie.json                                        -> trace Chrome de 6 s, puis le bilan par fil
    python velo-ecran/cdp.py profil 8                                                   -> profil du processeur du jeu (temps propre par fonction)
Avant : adb connect 192.168.0.42:5555, l'écran allumé (adb shell input keyevent KEYCODE_WAKEUP), Chrome devant.
Le serveur d'essai du PC (python riviere/serveur.py, port 8780) est vu du vélo par « adb reverse tcp:8780 tcp:8780 » (jamais la porte 8781 : celle du câble)."""
import asyncio
import json
import os
import subprocess
import sys
import urllib.request
from collections import defaultdict

import websockets

ADB = r"C:\Users\kikit\Android\sdk\platform-tools\adb.exe"
VELO = "192.168.0.42:5555"
PORT = 9222


def adb(*a):
    return subprocess.run([ADB, "-s", VELO, *a], capture_output=True, text=True, timeout=30).stdout


def preparer():
    adb("forward", f"tcp:{PORT}", "localabstract:chrome_devtools_remote")
    adb("reverse", "tcp:8780", "tcp:" + os.environ.get("PORT_PC", "8780"))   # (2/12) PORT_PC : le serveur d'essai du PC tourne sur une autre porte (l'aperçu de Claude prend 8783 quand 8780 est occupée)


def onglets():
    for essai in range(5):   # juste après un changement de page, Chrome ferme parfois la première demande
        try:
            with urllib.request.urlopen(f"http://127.0.0.1:{PORT}/json/list", timeout=10) as r:
                return [o for o in json.load(r) if o.get("type") == "page"]
        except OSError:
            if essai == 4:
                raise
            import time
            time.sleep(2)


def onglet_jeu():
    """L'onglet du serveur d'essai du PC (localhost:8780), sinon sa page garée « /mesures.js » (rien n'y dessine).
    (2/12) JAMAIS un autre onglet : l'onglet « pathetico » est le vrai jeu de Kiki (peut-être une séance en cours). Sans onglet d'essai : on refuse."""
    L = onglets()
    for cle in ("localhost:8780/?", "localhost:8780/"):
        for o in L:
            if cle in o.get("url", ""):
                return o
    raise SystemExit("cdp.py : aucun onglet d'essai (localhost:8780) sur l'écran du vélo ; ouvre-en un d'abord (sh velo-ecran/ouvrir.sh …). "
                     "Rien n'est fait : on ne touche jamais à un autre onglet (le vrai jeu de Kiki).")


class Cdp:
    def __init__(self, ws):
        self.ws, self.n, self.attente, self.evts = ws, 0, {}, asyncio.Queue()

    async def lire(self):
        async for m in self.ws:
            d = json.loads(m)
            if "id" in d and d["id"] in self.attente:
                self.attente.pop(d["id"]).set_result(d)
            else:
                await self.evts.put(d)

    async def envoyer(self, methode, **params):
        self.n += 1
        f = asyncio.get_running_loop().create_future()
        self.attente[self.n] = f
        await self.ws.send(json.dumps({"id": self.n, "method": methode, "params": params}))
        return await asyncio.wait_for(f, 600)


async def avec_onglet(fn, url=None):
    o = onglet_jeu()   # (2/12) refuse (code 1) s'il n'y a aucun onglet d'essai
    ws_url = o.get("webSocketDebuggerUrl")
    if not ws_url:
        raise SystemExit("cdp.py : l'onglet d'essai n'accepte pas DevTools (déjà ouvert dans un autre outil ?)")
    async with websockets.connect(ws_url, max_size=2 ** 30, ping_interval=None) as ws:
        c = Cdp(ws)
        t = asyncio.create_task(c.lire())
        try:
            return await fn(c)
        finally:
            t.cancel()


async def evaluer(c, js):
    r = await c.envoyer("Runtime.evaluate", expression=js, awaitPromise=True, returnByValue=True, timeout=590000)
    res = r.get("result", {})
    if "exceptionDetails" in res:
        return {"erreur": res["exceptionDetails"].get("exception", {}).get("description") or res["exceptionDetails"].get("text")}
    return res.get("result", {}).get("value")


async def tracer(c, secondes, sortie):
    cats = ["toplevel", "gpu", "viz", "cc", "blink", "v8.execute", "disabled-by-default-devtools.timeline", "disabled-by-default-gpu.service", "benchmark", "rail"]
    if os.environ.get("CATS"):   # (12/12, Bulle lot 4) d'autres catégories : CATS="toplevel,viz,gpu,disabled-by-default-viz.overlays" (moins de surcoût que devtools.timeline)
        cats = os.environ["CATS"].split(",")
    await c.envoyer("Tracing.start", traceConfig={"includedCategories": cats, "recordMode": "recordAsMuchAsPossible"}, transferMode="ReportEvents")
    await asyncio.sleep(secondes)
    await c.envoyer("Tracing.end")
    evts = []
    while True:
        d = await c.evts.get()
        if d.get("method") == "Tracing.dataCollected":
            evts += d["params"]["value"]
        elif d.get("method") == "Tracing.tracingComplete":
            break
    json.dump({"traceEvents": evts}, open(sortie, "w", encoding="utf-8"))
    return bilan(evts, secondes)


async def profiler(c, secondes):
    """Le profil du processeur du jeu : le temps propre de chaque fonction (ms par seconde), les 30 plus chères."""
    await c.envoyer("Profiler.enable")
    await c.envoyer("Profiler.setSamplingInterval", interval=250)
    await c.envoyer("Profiler.start")
    await asyncio.sleep(secondes)
    p = (await c.envoyer("Profiler.stop"))["result"]["profile"]
    noeuds = {n["id"]: n for n in p["nodes"]}
    propre = defaultdict(float)
    dts = p.get("timeDeltas") or []
    for s, dt in zip(p.get("samples") or [], dts[1:] + [0]):
        f = noeuds[s]["callFrame"]
        propre[(f["functionName"] or "(anonyme)") + ":" + str(f.get("lineNumber", 0) + 1)] += dt
    total = sum(propre.values()) or 1
    return {"occupe_ms_par_s": round((total - propre.get("(idle):0", 0) - propre.get("(program):0", 0)) / 1e3 / secondes, 1),
            "top": [(k, round(v / 1e3 / secondes, 2)) for k, v in sorted(propre.items(), key=lambda kv: -kv[1])[:30]]}


def bilan(evts, secondes):
    """Le temps occupé de chaque fil (somme des tâches de premier niveau), et ce qui coûte le plus sur les fils qui comptent."""
    noms, occupe, detail = {}, defaultdict(float), defaultdict(lambda: defaultdict(float))
    for e in evts:
        if e.get("ph") == "M" and e.get("name") == "thread_name":
            noms[(e["pid"], e["tid"])] = e["args"]["name"]
    pile = defaultdict(list)
    for e in sorted((e for e in evts if e.get("ph") == "X" and "dur" in e), key=lambda e: (e["pid"], e["tid"], e["ts"], -e["dur"])):
        k = (e["pid"], e["tid"])
        p = pile[k]
        while p and p[-1] <= e["ts"]:
            p.pop()
        if not p:
            occupe[k] += e["dur"]
        if len(p) <= 1:
            detail[k][e["name"]] += e["dur"]
        p.append(e["ts"] + e["dur"])
    images = sum(1 for e in evts if e.get("name") in ("AnimationFrame", "FireAnimationFrame") and e.get("ph") in ("X", "b"))
    L = []
    for k, us in sorted(occupe.items(), key=lambda kv: -kv[1])[:10]:
        top = sorted(detail[k].items(), key=lambda kv: -kv[1])[:8]
        L.append({"fil": noms.get(k, str(k)), "occupe_pct": round(us / 1e4 / secondes, 1), "ms_par_s": round(us / 1e3 / secondes, 1),
                  "top": [(n, round(v / 1e3 / secondes, 1)) for n, v in top]})
    return {"images_raf": images, "fils": L}


def main():
    sys.stdout.reconfigure(encoding="utf-8")
    os.environ.setdefault("MSYS_NO_PATHCONV", "1")
    preparer()
    quoi = sys.argv[1]
    if quoi == "fermer":   # les onglets de test (le serveur d'essai du PC) : chaque ouverture en empile un ; « fermer dernier » garde le plus récent (celui qu'on vient d'ouvrir, au premier plan)
        L = sorted((o for o in onglets() if "localhost:8780" in o.get("url", "")), key=lambda o: int(o["id"]) if o["id"].isdigit() else 0)
        n = 0
        for o in (L[:-1] if sys.argv[2:] == ["dernier"] else L):
            urllib.request.urlopen(f"http://127.0.0.1:{PORT}/json/close/{o['id']}", timeout=10).read()
            n += 1
        print(n, "onglet(s) fermé(s)")
    elif quoi == "ouvrir":
        url = sys.argv[2]
        if not url.startswith("http://localhost:8780/"):
            raise SystemExit("cdp.py ouvrir : seulement une page du serveur d'essai (http://localhost:8780/…)")
        o = onglet_jeu()   # (2/12) refuse sans onglet d'essai
        if "localhost:8780/?" not in o.get("url", ""):   # seulement la page garée : Chrome ouvre l'onglet du jeu d'essai (l'intention d'Android ; /json/new est refusé sur Android)
            adb("shell", "am", "start", "-a", "android.intent.action.VIEW", "-d", "'" + url + "'", "com.android.chrome")
            print("ouvert (nouvel onglet)")
            return
        async def f(c):   # (Page.navigate restait bloqué après about:blank : on change l'adresse depuis la page)
            await c.envoyer("Runtime.evaluate", expression=f"setTimeout(() => location.replace({json.dumps(url)}), 50); 1")
            await c.envoyer("Page.bringToFront")
            return "ouvert"
        print(asyncio.run(avec_onglet(f)))
    elif quoi in ("eval", "fichier"):
        js = open(sys.argv[2], encoding="utf-8").read() if quoi == "fichier" else sys.argv[2]
        if quoi == "fichier" and len(sys.argv) > 3:
            js += "\n;" + sys.argv[3]
        print(json.dumps(asyncio.run(avec_onglet(lambda c: evaluer(c, js))), ensure_ascii=False, indent=1))
    elif quoi == "trace":
        print(json.dumps(asyncio.run(avec_onglet(lambda c: tracer(c, float(sys.argv[2]), sys.argv[3]))), ensure_ascii=False, indent=1))
    elif quoi == "profil":
        print(json.dumps(asyncio.run(avec_onglet(lambda c: profiler(c, float(sys.argv[2])))), ensure_ascii=False, indent=1))


if __name__ == "__main__":
    main()
