"""Les plantes ont-elles le pied au sol ? (30/12) Le sol dessiné est fait de triangles : entre deux sommets il s'écarte de la vraie hauteur, et une touffe posée au calcul flotte ou s'enterre. Lu dans les fichiers du niveau, sans ouvrir le jeu (~20 s).
    python outils/pieds.py col|voie-verte|japon [flotte=.12] [enterre=.35]     dit, morceau par morceau, combien flottent ou s'enterrent, et où sont les pires"""
import sys
from pathlib import Path

import numpy as np
from scipy.spatial import cKDTree

A = sys.argv[1:]; C = A[0] if A else "col"; O = dict(a.split("=", 1) for a in A if "=" in a); sys.argv = [sys.argv[0], C]
ICI = Path(__file__).resolve().parents[1]; sys.path[:0] = [str(ICI / "outils"), str(ICI / "atelier"), str(ICI)]
import alleger

SOL, HERBE = ("jsol", "sol"), ("jherbe", "touffes")
xyz = lambda m: np.asarray(m["a"]["position"][0], float).reshape(-1, 3)
def dessus(P, I, q):
    """les longs triangles à part : leur milieu est loin du point, on les ratait et la plante semblait en l'air (30/12, les diguettes du Japon)"""
    l = np.linalg.norm((P[I] - P[I][:, [1, 2, 0]])[..., [0, 2]], axis=2).max(1); r = np.full(len(q), np.nan)
    for a, b in ((0, 3), (3, 9), (9, 60)):
        k = (l >= a) & (l < b)
        if k.sum() > 45: r = np.fmax(r, _dessus(P, I[k], q))
    return r
def _dessus(P, I, q):
    """la hauteur du sol dessiné sous ces points (x, z), et le triangle ; nan : rien dessous"""
    T = P[I]; r = np.full(len(q), np.nan); a, b, c = T[:, 0], T[:, 1], T[:, 2]; D = (b[:, 2] - c[:, 2]) * (a[:, 0] - c[:, 0]) + (c[:, 0] - b[:, 0]) * (a[:, 2] - c[:, 2]); bon = np.abs(D) > 1e-6; T, a, b, c, D = T[bon], a[bon], b[bon], c[bon], D[bon]
    K = cKDTree(T[:, :, [0, 2]].mean(1)).query(q, k=40)[1]
    for j in range(K.shape[1]): k = K[:, j]; u = ((b[k, 2] - c[k, 2]) * (q[:, 0] - c[k, 0]) + (c[k, 0] - b[k, 0]) * (q[:, 1] - c[k, 2])) / D[k]; v = ((c[k, 2] - a[k, 2]) * (q[:, 0] - c[k, 0]) + (a[k, 0] - c[k, 0]) * (q[:, 1] - c[k, 2])) / D[k]; w = 1 - u - v; ok = (u > -1e-4) & (v > -1e-4) & (w > -1e-4); y = u * a[k, 1] + v * b[k, 1] + w * c[k, 1]; r = np.where(ok, np.fmax(r, y), r)
    return r


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8", line_buffering=True); flotte, enterre = float(O.get("flotte", .12)), float(O.get("enterre", .35)); route = np.fromfile(alleger.NIVEAU / "route.bin", "<f4").reshape(-1, 10) if (alleger.NIVEAU / "route.bin").exists() else None
    for k in range(99):
        f = alleger.NIVEAU / alleger.nom(k)
        if not f.exists(): break
        M = alleger.lire(f)["mailles"]; S = [m for m in M if m["matiere"] in SOL]; P, I, n = [], [], 0
        for m in S: p = xyz(m); P.append(p); I.append(np.asarray(m["i"], int).reshape(-1, 3) + n); n += len(p)
        P, I = np.concatenate(P), np.concatenate(I)
        for m in M:
            if m["matiere"] not in HERBE: continue
            p = xyz(m); _, u = np.unique(np.round(p, 2), axis=0, return_index=True); p = p[u]; h = p[:, 1] - dessus(P, I, p[:, [0, 2]]); ok = ~np.isnan(h); d = np.sort(h[ok])
            haut, bas = ok & (h > flotte), ok & (h < -enterre); pire = np.argsort(-np.where(ok, h, -9))[:3]
            print(f"morceau {k} {m['matiere']} : {len(p)} pieds, hors du sol fin {(~ok).sum()} ; écart milieu {np.median(d):+.3f}, de {d[len(d) // 100]:+.2f} à {d[-len(d) // 100]:+.2f} m ; flottent {haut.sum()}, enterrés {bas.sum()} ; pires", [(round(float(h[i]), 2), *np.round(p[i], 1).tolist()) for i in pire])
