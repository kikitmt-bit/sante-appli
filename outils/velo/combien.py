"""Combien de cyclistes l'écran du vélo peut montrer d'un coup (Kiki, 25/12 : « mettre beaucoup plus de cyclistes »), et ce qui bloque : le calcul ou la carte graphique.
    python outils/velo/combien.py --libre dist/voie-verte 3000 [0,2,4,6,8]
On roule sur place (12 m, à 45 km/h) avec autant d'adversaires allégés devant soi. Par ligne : images par seconde, calcul d'une image (au milieu, et 95 % des images sous…), ce qui le compose, carte graphique en millions de tours par image (~27 au plus à 30 images/s).
Mêmes règles que tour.py : le vélo libre, le PC au repos ; tout est refermé à la fin."""
import concurrent.futures
import os
import re
import statistics
import sys
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import cdp  # noqa: E402
import detail  # noqa: E402
import tour  # noqa: E402

MET = "(async () => await __diag.adversaires(%d))()"
LIT = "(async () => { const m = await __diag.mesurer(6); return [m.ips, m.js.med, m.js.p95, m.tri.med, m.calls.med, Object.entries(m.parts).map(([k, v]) => k + ' ' + v.moy).join(', '), m.retard]; })()"


def main():
    sys.stdout.reconfigure(encoding="utf-8", line_buffering=True)
    if "--libre" not in sys.argv:
        raise SystemExit("Demande d'abord à Kiki si le vélo est libre, puis relance avec --libre.")
    a = [x for x in sys.argv[1:] if x != "--libre"]; page, m = Path(a[0]), int(a[1]); N = [int(x) for x in (a[2] if len(a) > 2 else "0,2,4,6,8").split(",")]
    cdp.adb("connect", cdp.VELO); tour.EN_PLUS["page"] = "&tous=0&adversaires=2"; srv = tour.serveur({"page": page}); os.environ["PORT_PC"] = str(srv.server_address[1]); cdp.preparer()
    try:
        tour.ouvrir("page"); tour.evaluer(detail.VA % m, 100)
        for n in N:
            vus = tour.evaluer(MET % n, 60); time.sleep(.5)
            with concurrent.futures.ThreadPoolExecutor(1) as ex:
                p = ex.submit(tour.evaluer, LIT, 30); time.sleep(.4); s = tour.sh(detail.SONDE); ips, js, js95, tri, ordres, parts, retard = p.result()
            u = [int(x) for x in re.findall(r"gpu/cljs0/cljs1=(\d+)", s)]; f = [int(x) / 1000 for x in re.findall(r"g_cur_opp_freq = (\d+)", s)]
            print(f"{m} m, {n} cyclistes devant ({vus} vus) : {ips:.1f} images/s ({retard} % en retard), calcul {js} ms (95 % sous {js95}), carte graphique {statistics.mean(x * y / 100 for x, y in zip(u, f)) / max(ips, 1):.1f} M, {statistics.mean(u):.0f} %, {tri} triangles, {ordres} ordres\n      {parts}")
    finally:
        tour.rendre(srv)


if __name__ == "__main__":
    main()
