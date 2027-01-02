"""Le bon moment de chaque image, d'après plusieurs tours roulés (2/01) : un tour par retard fixe (0, 4, 8, 11 ms), gardé image par image ; puis, tous les 50 m, le retard qui a donné le moins d'images en retard.
    python outils/velo/moments_tours.py --libre dist sortie "ambiance=nuit&adversaires=2" 0,8,4,11 [--de 0] [--a 2197]   roule (3 min par tour) et garde sortie-<retard>.npz
    python outils/velo/moments_tours.py --choisir sortie 0,8,4,11 col:nuit [dist/autre-sortie]                           compare à la table du jeu et propose la nouvelle, sans rien écrire dans le jeu (sortie.json)
Le choix : ce qui a été mesuré à ce retard, et ce que les autres tours prévoient pour lui (l'attente décalée d'autant) ; un changement de retard d'un bout à l'autre coûte un peu, pour ne pas suivre le hasard d'un seul tour."""
import json, sys
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent)); import moment, tour  # noqa: E401, E702
PAS, BAS, MAX = moment.PAS, moment.BAS, moment.MAX


def prevoir(w, k, per, d):
    """(images, en retard) d'un bout, si chaque image était prête d ms plus tard ; k : les trames jusqu'à l'image suivante"""
    q = w - d; n = np.ceil((BAS - q) / per) * (q < BAS) - np.floor((q - BAS) / per) * (q >= BAS + per); return len(w), ((k[:-1] + n[1:] - n[:-1]) >= 3).sum() if len(w) > 1 else 0


def choisir(sortie, retards, nom):
    T = {r: np.load(f"{sortie}-{r}.npz") for r in retards}; n = -(-2197 // PAS); D = range(MAX + 1); E = np.zeros((n, len(D))); P = np.zeros_like(E); vrai = np.full((n, len(retards)), np.nan)
    for j, r in enumerate(retards):
        t = T[r]; ok = ~np.isnan(t["w"])
        for i in range(n):
            g = (t["ou"] >= i * PAS) & (t["ou"] < (i + 1) * PAS)
            if g.sum() > 12: vrai[i, j] = 100 * (t["k"][g] >= 3).mean()
            g &= ok
            if g.sum() < 12: continue
            for d in D:
                a, b = prevoir(t["w"][g], t["k"][g], float(t["per"]), d - r); poids = np.exp(-abs(d - r) / 2.5); P[i, d] += poids * a; E[i, d] += poids * b   # un tour prévoit bien près de son retard, mal loin
    X = 100 * E / np.maximum(P, 1e-9); saut = np.abs(np.subtract.outer(D, D)) * .25; C = X[0]; S = []
    for q in X[1:]: M = C[:, None] + saut; S.append(M.argmin(0)); C = M.min(0) + q
    L = [int(C.argmin())]
    for p in reversed(S): L.append(int(p[L[-1]]))
    L = L[::-1]; A = (json.loads(moment.F_MOMENTS.read_text())[nom] + [0] * n)[:n]; I = range(n)
    print("mètre : mesuré à", *[f"{r:>3d} ms" for r in retards], "| table du jeu, prévu | nouvelle, prévu")
    for i in I: print(f"{i * PAS:5d} :          ", *[f"{v:6.1f}" for v in vrai[i]], f"| {A[i]:3d} {X[i, A[i]]:6.1f} | {L[i]:3d} {X[i, L[i]]:6.1f}")
    print("tour entier, mesuré :", {r: round(100 * float((T[r]["k"] >= 3).mean()), 1) for r in retards}, "; prévu : table du jeu %.1f, nouvelle %.1f" % (np.mean([X[i, A[i]] for i in I]), np.mean([X[i, L[i]] for i in I])))
    Path(f"{sortie}.json").write_text(json.dumps(L))


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8", line_buffering=True); A = sys.argv[1:]; opt = lambda c, d: int(A[A.index(c) + 1]) if c in A else d
    if "--choisir" in A: A.remove("--choisir"); choisir(A[0], [int(r) for r in A[1].split(",")], A[2]); raise SystemExit
    if "--libre" not in A: raise SystemExit("Demande d'abord à Kiki si le vélo est libre, puis relance avec --libre.")
    A.remove("--libre"); page, sortie, plus, L = A[:4]; de, a = opt("--de", 0), opt("--a", 2197)
    for r in L.split(","):
        ou, w, k, per, v = moment.rouler(page, de, min(560, round((a - de) / tour.VITESSE)), f"&{plus}&retard={r}"); np.savez_compressed(f"{sortie}-{r}.npz", ou=ou, w=w, k=k, per=per)
        print(f"retard {r} ms : {v['images_par_s']} images/s, {v['en_retard_pct']} % en retard, accrocs {len(v['trous'])}")
