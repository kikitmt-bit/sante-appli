"""De combien de ms chaque cycliste affiché retarde l'image, sur l'écran du vélo (2/01) : python outils/velo/cyclistes_ms.py --libre dist nuit [--de 350] [--sec 44]
La même page et le même bout de route à chaque fois ; on compare l'attente des images (modulo une trame) à celle avec deux adversaires tout près, le cas pour lequel moments.json est réglé. + : l'image est prête plus tôt."""
import concurrent.futures, json, os, sys, time
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent)); import cdp, ecran, tour  # noqa: E401, E702
CAS = {"deux": ([3.5, 7], 0), "seul": ([], 0), "un": ([3.5], 0), "deux-20m": ([18, 22], 0), "deux-60m": ([55, 65], 0), "complet": ([], 1), "deux-bis": ([3.5, 7], 0)}
POSER = """(async () => { const L = %s, plein = %s; await __diag.duo(!!plein); await preparerAdversaires(); pelotonDepart(); Object.assign(PELOTON, {voulu: L.length > 0, neuf: false, parti: true, prochain: 1e9});
  for (const d of L) { const b = recruter(d); Object.defineProperties(b, {vl: {get: () => S.vd, set() {}}, d: {get: () => d, set() {}}}); b.v = S.vd; }
  await new Promise(r => setTimeout(r, 1500)); return [PELOTON.L.filter(b => b.corps && b.corps.g.visible).map(b => b.corps.finesse), __diag.duoEtat().actif]; })()"""


def main():
    A = sys.argv[1:]; opt = lambda c, d: int(A[A.index(c) + 1]) if c in A else d
    if "--libre" not in A: raise SystemExit("Demande d'abord à Kiki si le vélo est libre, puis relance avec --libre.")
    A.remove("--libre"); page, h = A[:2]; de, sec = opt("--de", 350), opt("--sec", 44); noms = [n for n in A[2:] if n in CAS] or list(CAS)
    cdp.adb("connect", cdp.VELO); tour.EN_PLUS["page"] = f"&ambiance={h}&adversaires=2"; srv = tour.serveur({"page": Path(page)}); os.environ["PORT_PC"] = str(srv.server_address[1]); cdp.preparer(); Z = {}
    try:
        tour.ouvrir("page")
        for n in noms:
            L, plein = CAS[n]; vus, duo = tour.evaluer(POSER % (json.dumps(L), plein), 40); assert len(vus) == len(L) and duo == bool(plein), (n, vus, duo); T = {}
            a = time.time(); p0 = tour.evaluer("performance.now()"); u = float(tour.sh("cat /proc/uptime").split()[0]) * 1000; dec = u - (time.time() - a) / 2 * 1000 - p0
            with concurrent.futures.ThreadPoolExecutor(1) as ex:
                pg = ex.submit(tour.evaluer, tour.TOUR % (12.5, de, sec * 1000), sec + 40); time.sleep(5); v = ecran.releve(sec - 4, T); r = pg.result()
            F = np.array([f[:2] for f in r["F"]]); x = np.array([v["debut_ms"] + i[0] - dec for i in T["images"]]); w = np.array([np.nan if i[1] is None else i[1] for i in T["images"]]); s = F[np.clip(np.searchsorted(F[:, 1], x - 45), 0, len(F) - 1), 0]; per = T["per_ms"]
            R = tour.evaluer("[...Array(44).keys()].map(i => (MOMENTS[2][AMBIANCE.cle] || MOMENTS[+MSAA])[i] || 0)"); b = (s // 50).astype(int); ok = ~np.isnan(w)
            Z[n] = {i: np.exp(2j * np.pi * (w[g] + R[i]) / per).mean() for i in sorted(set(b)) if (g := (b == i) & ok).sum() > 40}
            e = [np.angle(Z[n][i] * np.conj(Z[noms[0]][i])) / 2 / np.pi * per for i in Z[n] if i in Z[noms[0]]]
            print(f"{h} {n:9} {vus} : {np.median(e):5.1f} ms, d'un bout à l'autre {np.round(e, 1).tolist()}, en retard {v['en_retard_pct']} %", flush=True)
    finally:
        tour.rendre(srv)


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8", line_buffering=True); main()
