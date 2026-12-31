"""Le bon moment de chaque image, mesuré sur l'écran du vélo : python outils/velo/moment.py --libre col|voie-verte|japon|grece|grece-soir|grece-nuit dist/page [--de 0] [--a 2300] [--plus "msaa=1"] [--voir]

L'écran prend une image à heure fixe, toutes les 17,2 ms. Prête pile à cet instant, elle passe tantôt avant, tantôt après : l'image saccade alors que le jeu tient ses 29 images par seconde (29/12).
Ce qu'on mesure : combien de temps chaque image attend, prête, avant d'être montrée (4,5 à 21,7 ms). Vers 9 à 19 ms, tout va bien. Ailleurs, le jeu commence l'image un peu plus tard (0 à 11 ms ; plus, il en perdrait).
Écrit code/course/moments.json, sous le nom donné : un retard tous les 50 m, pour ce niveau. Avec les bords lissés, donner soi-même un nom qui finit par « +lisse » (col+lisse), sinon la liste sans lissage est écrasée. Les passages encore à plus de 12 % se retouchent à la main, puis --voir. Une heure qui coûte autrement a la sienne : col:nuit … --plus ambiance=nuit. À refaire quand le décor ou le cycliste coûtent autrement ; --voir : avec les retards du jeu, sans rien écrire, pour vérifier."""
import concurrent.futures, json, os, sys, time
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent)); import cdp, ecran, tour  # noqa: E401, E702
F_MOMENTS = Path(__file__).resolve().parents[2] / "code/course/moments.json"; PAS, BAS, IDEAL, MAX = 50, 4.5, 14, 11   # 11 : voie verte, 31/12, 5000 à 5500 m : 0 ms 10,7 % d'images en retard, 9 ms 4,3, 11 ms 2,4, 13 ms 9,2 et des images perdues


def rouler(page, de, sec, plus):
    """(mètre, attente) de chaque image montrée, et le bilan de l'écran"""
    cdp.adb("connect", cdp.VELO); tour.EN_PLUS["page"] = "&tous=0" + plus; srv = tour.serveur({"page": Path(page)}); os.environ["PORT_PC"] = str(srv.server_address[1]); cdp.preparer(); T = {}
    try:
        tour.ouvrir("page")
        a = time.time(); p0 = tour.evaluer("performance.now()"); b = time.time(); u = float(tour.sh("cat /proc/uptime").split()[0]) * 1000; c = time.time(); dec = u - (c - a) / 2 * 1000 - p0   # l'heure de l'écran moins celle de la page
        with concurrent.futures.ThreadPoolExecutor(1) as ex:
            pg = ex.submit(tour.evaluer, tour.TOUR % (tour.VITESSE, de, sec * 1000), sec + 40); time.sleep(5); v = ecran.releve(sec - 4, T); r = pg.result()
        if tour.evaluer(tour.SEUL): raise RuntimeError(tour.evaluer(tour.SEUL))
    finally:
        tour.rendre(srv)
    F = r["F"]; t = np.array([f[1] for f in F]); s = np.array([f[0] for f in F]); x = np.array([v["debut_ms"] + i[0] - dec for i in T["images"]]); w = np.array([np.nan if i[1] is None else i[1] for i in T["images"]])
    ou = s[np.clip(np.searchsorted(t, x - 45), 0, len(s) - 1)]; k = np.r_[np.round(np.diff(x) / T["per_ms"]), 2]; return ou, w, k, T["per_ms"], v


def choisir(ou, w, per, n):
    """un retard par bout de 50 m : l'attente la plus près de 14 ms, sans changer pour rien d'un bout à l'autre"""
    Z = [];
    for i in range(n):
        q = w[(ou >= i * PAS - 25) & (ou < (i + 1) * PAS + 25) & ~np.isnan(w)]; Z.append(np.exp(2j * np.pi * q / per).sum() if len(q) > 12 else 0)
    att = [(np.angle(z) / 2 / np.pi * per - BAS) % per + BAS if z else None for z in Z]; D = range(MAX + 1)
    prix = np.array([[0 if a is None else abs((a - d - BAS) % per + BAS - IDEAL) + .1 * d for d in D] for a in att]); saut = np.abs(np.subtract.outer(D, D)) * .6; C = prix[0]; P = []
    for q in prix[1:]: M = C[:, None] + saut; P.append(M.argmin(0)); C = M.min(0) + q
    L = [int(C.argmin())]
    for p in reversed(P): L.append(int(p[L[-1]]))
    return att, L[::-1]


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8", line_buffering=True); A = sys.argv[1:]; opt = lambda k, d: A[A.index(k) + 1] if k in A else d
    if "--libre" not in A: raise SystemExit("Demande d'abord à Kiki si le vélo est libre, puis relance avec --libre.")
    A.remove("--libre"); nom, page = A[:2]; de, a, voir = int(opt("--de", 0)), int(opt("--a", 2300)), "--voir" in A; plus = opt("--plus", ""); plus = ("&" + plus if plus else "") + ("" if voir else "&retard=0"); sec = min(560, round((a - de) / tour.VITESSE))
    ou, w, k, per, v = rouler(page, de, sec, plus); M = json.loads(F_MOMENTS.read_text()) if F_MOMENTS.exists() else {}; n = -(-a // PAS); att, L = choisir(ou, w, per, n)
    print(nom, {q: v[q] for q in ("images_par_s", "en_retard_pct", "en_trames")}, "accrocs", v["trous"])
    for i in range(de // PAS, n): q = k[(ou >= i * PAS) & (ou < (i + 1) * PAS)]; print(f"  {i * PAS:5d} m : attente {'  ? ' if att[i] is None else f'{att[i]:4.1f}'} ms, en retard {100 * (q >= 3).mean() if len(q) else 0:3.0f} %" + ("" if voir else f" -> retard {L[i]}"))
    if not voir: v0 = M.get(nom, []); v0 += [0] * (n - len(v0)); M[nom] = [L[i] if att[i] is not None else v0[i] for i in range(n)]; F_MOMENTS.write_text("{\n" + ",\n".join(f"{json.dumps(q)}: {json.dumps(r, separators=(',', ':'))}" for q, r in sorted(M.items())) + "\n}\n", encoding="utf-8", newline="\n")
