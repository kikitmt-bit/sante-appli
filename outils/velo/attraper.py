"""Attraper un accroc sur le fait : le jeu roule sur l'écran du vélo et, dès qu'un trou de 5 trames arrive, la tablette recopie ses dernières secondes : qui travaillait pendant, et d'habitude.
    python outils/velo/attraper.py --libre dist/voie-verte 330 [adversaires=2]      (dist/mesures/trou-0.txt… : 90 Mo chacun, à jeter ensuite)      python outils/velo/attraper.py --lire
Ce qu'on y a vu (30/12, trois accrocs) : 1. « CrRendererMain » et trois « ThreadPoolForeg » occupés 0,1 s : le grand ménage du navigateur qui tasse la mémoire du jeu (« memory reducer » de V8), deux fois, à 106 s d'écart,
quand le deuxième cycliste complet arrive après coup ; aucun avec deux adversaires après une minute au menu. 2. « MemoryInfra » et « Binder » du système : Chrome mesure la mémoire de tous ses programmes ; le jeu n'y peut rien."""
import collections, concurrent.futures, json, os, re, subprocess, sys, time
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent)); import cdp, ecran, tour  # noqa: E401, E402
S = Path(__file__).resolve().parents[2] / "dist/mesures"; LIGNE = re.compile(r"^\s*(.+?)-(\d+)\s+(?:\(\s*(\S+)\)\s+)?\[(\d+)\]\s+\S+\s+(\d+\.\d+): sched_switch: .*==> next_comm=(.*?) next_pid=(\d+)")
sh = lambda c, t=90: subprocess.run([cdp.ADB, "-s", cdp.VELO, "shell", c], capture_output=True, timeout=t).stdout


def attraper(page, sec, plus):
    cdp.adb("connect", cdp.VELO); tour.EN_PLUS["page"] = "&" + plus if plus else ""; srv = tour.serveur({"page": Path(page)}); os.environ["PORT_PC"] = str(srv.server_address[1]); cdp.preparer(); pris = []
    try:
        tour.ouvrir("page")
        with concurrent.futures.ThreadPoolExecutor(1) as ex:
            r = ex.submit(tour.evaluer, tour.TOUR % (tour.VITESSE, 0, sec * 1000), sec + 60); time.sleep(5); sh("atrace --async_start -c -b 8000 sched freq gfx am wm power > /dev/null 2>&1"); fin = time.time() + sec - 8; de = None
            while time.time() < fin and len(pris) < 4:
                per, L = ecran.lire(); t = sorted(a for a, _ in L); de = de or t[0]; T = [(a, b) for a, b in zip(t, t[1:]) if b - a > 4.5 * per and a > de + 500]
                if T:
                    a, b = T[-1]; f = S / f"trou-{len(pris)}.txt"; f.write_bytes(sh("atrace --async_dump 2>/dev/null")); pris.append([a, b, f.name]); print("un trou de", round(b - a), "ms"); de = max(a for a, _ in ecran.lire()[1])
                time.sleep(1)
            r.result()
    finally: sh("atrace --async_stop > /dev/null 2>&1"); tour.rendre(srv)
    (S / "trous.json").write_text(json.dumps(pris))


def lire():
    for a, b, f in json.loads((S / "trous.json").read_text()):
        E = [(float(m[5]) * 1000, m[4], f"{m[6]}-{m[7]}") for m in map(LIGNE.match, open(S / f, encoding="utf8", errors="replace")) if m]
        def qui(t0, t1):
            ici, T = {}, collections.Counter()
            for t, c, n in E:
                if t > t1: break
                u, q = ici.get(c, (t0, None)); T[q] += max(0, t - max(u, t0)) if q else 0; ici[c] = (t, n)
            return T
        P, H = qui(a - 30, b + 5), qui(a - 1000, a - 965 + b - a); print(f, round(b - a), "ms ; ms de travail pendant, et d'habitude :")
        for q, _ in [x for x in (P - H).most_common(20) if not x[0].startswith("swapper")][:8]: print(f"   {q:32s} {P[q]:6.1f} {H[q]:6.1f}")


if __name__ == "__main__":
    if "--lire" not in sys.argv:
        if "--libre" not in sys.argv: raise SystemExit("Demande d'abord à Kiki si le vélo est libre, puis relance avec --libre.")
        A = [x for x in sys.argv[1:] if not x.startswith("--")]; attraper(A[0], int(A[1]), A[2] if len(A) > 2 else "")
    lire()
