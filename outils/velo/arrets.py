"""Pourquoi la page s'arrête-t-elle ? python outils/velo/arrets.py --libre dist/page <mètre> <secondes> [réglages]
accrocs.py dit quand l'écran du vélo a eu un trou et ce que le jeu faisait ; ici, c'est le navigateur qui parle : tout ce qui a tenu un de ses fils plus de 40 ms (grand ménage de la mémoire, script, mise en page…)."""
import asyncio, concurrent.futures, os, sys, time
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent)); import cdp, tour, websockets  # noqa: E401, E402
import json
if "--libre" not in sys.argv: raise SystemExit("Demande d'abord à Kiki si le vélo est libre, puis relance avec --libre.")
sys.argv.remove("--libre"); d, de, sec = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]); plus = sys.argv[4] if len(sys.argv) > 4 else ""


async def tracer(duree, marque):
    async with websockets.connect(cdp.onglet_jeu()["webSocketDebuggerUrl"], max_size=None) as ws:
        E, n = [], 0
        async def dire(m, **p):
            nonlocal n; n += 1; await ws.send(json.dumps({"id": n, "method": m, "params": p}))
        await dire("Tracing.start", traceConfig={"recordMode": "recordContinuously", "includedCategories": ["devtools.timeline", "v8", "disabled-by-default-v8.gc", "blink.user_timing"], "excludedCategories": ["*"]}, transferMode="ReportEvents")
        await asyncio.sleep(1); await dire("Runtime.evaluate", expression=f"performance.mark('{marque}')"); await asyncio.sleep(duree); await dire("Tracing.end")
        while True:
            q = json.loads(await asyncio.wait_for(ws.recv(), 90))
            if q.get("method") == "Tracing.dataCollected": E += q["params"]["value"]
            if q.get("method") == "Tracing.tracingComplete": return E


cdp.adb("connect", cdp.VELO); tour.EN_PLUS["page"] = "&tous=0" + plus; srv = tour.serveur({"page": Path(d)}); os.environ["PORT_PC"] = str(srv.server_address[1]); cdp.preparer()
try:
    tour.ouvrir("page")
    with concurrent.futures.ThreadPoolExecutor(1) as ex:
        t = ex.submit(lambda: asyncio.run(tracer(sec + 4, "arrets"))); time.sleep(2); r = tour.evaluer("(async () => { const t0 = performance.now(), r = await " + tour.TOUR % (tour.VITESSE, de, sec * 1000) + "; return [t0, r.F.filter((q, i) => i % 15 === 0).map(q => [q[0], q[1]])]; })()", sec + 40); E = t.result()
finally: tour.rendre(srv)
Path("dist/mesures/arrets.json").write_text(json.dumps(E)); m = next(e for e in E if e["name"] == "arrets"); noms = {(e["pid"], e["tid"]): e["args"].get("name") for e in E if e["name"] == "thread_name"}; z = m["ts"]
L = [e for e in E if e.get("ph") == "X" and e.get("dur", 0) > 40000]; print(len(E), "faits,", len(L), "longs")
for e in sorted(L, key=lambda e: e["ts"]):
    if e["name"] not in ("RunTask", "ThreadControllerImpl::RunTask"): print(f"{(e['ts'] - z) / 1e6:7.2f} s  {e['dur'] / 1000:6.0f} ms  {'la page' if (e['pid'], e['tid']) == (m['pid'], m['tid']) else noms.get((e['pid'], e['tid']), e['tid'])}  {e['name']}  {json.dumps(e.get('args', {}))[:150]}")
G = [e for e in E if e["name"] in ("MajorGC", "MinorGC") and e.get("ph") == "X"]; print("ménages :", {n: (len(q := [e["dur"] / 1000 for e in G if e["name"] == n]), round(max(q, default=0))) for n in ("MajorGC", "MinorGC")})
