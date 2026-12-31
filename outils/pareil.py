"""Une plante est-elle la même d'un morceau du décor au suivant ? (31/12, voie verte : le tirage au sort dépendait du numéro dans la liste, et tous les arbres changeaient de forme au changement de décor.) Lu dans les fichiers entiers, avant d'alléger, sans ouvrir le jeu.
    python outils/pareil.py voie-verte [k…]     à 150 m autour de chaque passage : la part des cartes du morceau le moins garni qui n’existent pas dans l’autre (place, taille, couleur) ; 0 attendu
    python outils/pareil.py voie-verte --accorder [dossier]     une touffe commune à deux morceaux prend la couleur du premier (le sol n'est pas peint au même point près d'une fenêtre à l'autre) ; sur les fichiers entiers (dist/…-brut), avant d'alléger, ou sur ceux du dossier donné"""
import gzip, json, struct, sys
from pathlib import Path
import numpy as np
from scipy.spatial import cKDTree
C, *K = sys.argv[1:]; sys.argv = [sys.argv[0], C]; ICI = Path(__file__).resolve().parents[1]; sys.path[:0] = [str(ICI / "outils"), str(ICI / "atelier"), str(ICI)]
import alleger

sys.stdout.reconfigure(encoding="utf-8", line_buffering=True); suite = json.loads((alleger.NIVEAU / "circuit.json").read_text("utf8"))["morceaux"]["suite"]; route = np.fromfile(alleger.NIVEAU / "route.bin", "<f4").reshape(10, -1); BRUT = ICI / f"dist/{C}-brut"; faux = 0
def accorder(D):
    P0, C0 = np.zeros((0, 3)), np.zeros((0, 4), int)
    for k in range(99):
        f = D / alleger.nom(k)
        if not f.exists(): return
        b = bytearray(gzip.decompress(f.read_bytes())); n, = struct.unpack("<I", b[:4]); d = (4 + n + 7) // 8 * 8
        for m in json.loads(b[4:4 + n])["mailles"]:
            if m["matiere"] != "jherbe": continue
            v = lambda q, t: np.frombuffer(b, t, m["a"][q][0]["n"], d + m["a"][q][0]["o"]); p, C = v("position", "f4").reshape(-1, 4, 3)[:, 0].astype(float), v("aC", "u1").reshape(-1, 4, 4); q = np.zeros(len(p), bool); change = 0
            if len(P0): e, i = cKDTree(P0).query(p); q = e < .02; q[q] = C0[i[q], 3] == C[q, 0, 3]; change = int((C[q, 0] != C0[i[q]]).any(1).sum()); C[q] = C0[i[q]][:, None]
            P0, C0 = np.r_[P0, p[~q]], np.r_[C0, C[~q, 0].astype(int)]; print(f.name, "touffes", len(p), "communes", int(q.sum()), "accordées", change)
        f.write_bytes(gzip.compress(bytes(b), 9, mtime=0))
if "--accorder" in K: accorder(ICI / K[1] if len(K) > 1 else BRUT); sys.exit()
def cartes(k, x, z):
    R = {}
    for m in alleger.lire(BRUT / alleger.nom(k))["mailles"]:
        if m["matiere"] not in ("jfeuilles", "jherbe"): continue
        P = m["a"]["position"][0].reshape(-1, 3)[::4]; q = np.hypot(P[:, 0] - x, P[:, 2] - z) < 150; coul = m["a"]["aS" if m["matiere"] == "jfeuilles" else "aC"][0].reshape(-1, 4)[::4]; forme = m["a"]["aCoin" if m["matiere"] == "jfeuilles" else "aQ"][0].reshape(len(P), -1); R.setdefault(m["matiere"], []).append(np.c_[np.round(P[q] * 50), coul[q], forme[q]].astype(np.int64))
    return {n: np.concatenate(v) for n, v in R.items()}
for (s, k), (_, avant) in zip(suite[1:-1], suite):
    if K and str(k) not in K: continue
    x, z = route[0][s], route[1][s]; A, B = cartes(avant, x, z), cartes(k, x, z)
    for n in A:
        E = [set(map(bytes, v)) for v in (A[n], B[n])]; f = 100 * (1 - len(E[0] & E[1]) / max(1, min(map(len, E)))); faux += f > 1; print(f"passage à {s} m, {avant} -> {k}, {n} : {len(E[0])} et {len(E[1])} cartes, {f:.1f} % différentes")
sys.exit(bool(faux))
