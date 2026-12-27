"""L'île grecque, les plantes qui sautent :   python outils/grece_sauts.py [mètres par seconde …]
Avec la vraie caméra du jeu, image par image, d'un bout à l'autre : combien de fois deux plantes qui se touchent échangent leur place d'un coup, devant / derrière (atelier/grece_ordre.py choisit laquelle est devant). Une ligne par allure (4, 7 et 11 m/s),
puis les plus gros : [points de l'écran du vélo, mètre, à combien de mètres]. Avant le 26/12 : 420 de plus de 300 points à chaque allure, dont 80 de plus de 1200 ; depuis, quatre ou cinq, de loin ou presque cachés (le plus gros : deux bouquets du même olivier, à 32 m, mètre 1106 ; image par image, rien ne se voit). Il refuse un échange de plus de 2000 points : un millième de l'écran, comme le contrôle de l'allègement. Cinq minutes ; il lit niveau-grece/ et dist/grece/."""
import sys
from pathlib import Path
import numpy as np
from scipy.spatial import cKDTree

ICI = Path(__file__).resolve().parent.parent; sys.path[:0] = [str(ICI / "outils"), str(ICI / "atelier")]
import grece_ordre
from essai import ouvrir, pas_a_pas
from grece_vues import lire

ROULER = """([a, b, v]) => { renderer.render = () => {}; const L = []; DIAG.course.v = v; __b.pose(a, 90); for (let s = a; s < b; s += v / 30) { S.s = s; DIAG.course.v = v; __b.image(); L.push([s, ...camera.matrixWorld.elements, camera.fov]); } return L; }"""
BOUTS = ((1, 1950), (1950, 2655), (2655, 3404), (3404, 4084))


def plantes(k):
    """toutes les cartes du morceau : le pied, la demi-largeur, la hauteur, le biais"""
    P = []
    for m in lire(ICI / f"niveau-grece/monde{f'-{k}' if k else ''}.gz")["mailles"]:
        if m["matiere"] not in ("touffes", "feuilles"): continue
        a = {n: np.asarray(v[0], float).reshape(-1, v[1]) for n, v in m["a"].items()}
        if m["matiere"] == "touffes": p, c, t = a["position"][::4], a["aC"].reshape(-1, 4, 3), a["aS"][::4]; P.append(np.c_[p, np.abs(c[..., 0]).max(1) * t[:, 0] * .92, c[..., 1].max(1) * t[:, 1] * .92, a["aP"][::4, 2]])
        else: d = m["cartes"]["deb"].astype(int); v = [np.unique(m["i"][i:j]) for i, j in zip(d, d[1:])]; P.append(np.array([[*a["position"][q[0]], np.abs(a["offset"][q, 0]).max() * .88, a["offset"][q, 1].max() * .92, a["bias"][q[0], 0]] for q in v]))
    P = np.concatenate(P); return P[:, :3], P[:, 3], P[:, 4], P[:, 5]


def sauts(k, v):
    P, W, H, b = plantes(k); X, Z = np.frombuffer((ICI / "niveau-grece/route.bin").read_bytes(), "<f4").reshape(10, -1)[:2]; fin = 4093; C, D = grece_ordre.regards(X, Z, fin); Y = np.frombuffer((ICI / "niveau-grece/route.bin").read_bytes(), "<f4").reshape(10, -1)[2]; L = grece_ordre.paires(P, W, H, b, C, D, Y[:fin] + 2.7)
    with ouvrir(f"leger=1&diag=1&vent=0&cable=0&adversaires=0&morceaux={k}", dossier=str(ICI / "dist/grece"), taille=(640, 360)) as (p, _): p.evaluate("MORCEAU.suivant"); pas_a_pas(p); c = np.array(p.evaluate(ROULER, [*BOUTS[k], v]))
    m = c[:, 1:17].reshape(-1, 4, 4); o, r, h, f = m[:, 3, :3], m[:, 0, :3], m[:, 1, :3], -m[:, 2, :3]; F = 540 / np.tan(np.radians(c[:, 17] / 2)); bas = np.hypot(f[:, 0], f[:, 2]); A = cKDTree(o[:, [0, 2]]); R = []
    for i, j, *_ in L:
        d, q = P[i] - P[j], (P[i] + P[j]) / 2; e = min(H[i] + d[1], H[j]) - max(d[1], 0); t = np.array(sorted(A.query_ball_point(q[[0, 2]], grece_ordre.FOYER * np.sqrt(e * 2 * min(W[i], W[j]) * .6 / 300))), int)
        if len(t) < 2: continue
        u = q - o[t]; x, y, z = ((u * w[t]).sum(1) for w in (r, h, f)); g = (d[0] * f[t, 0] + d[2] * f[t, 2]) / bas[t] / (bas[t] + np.clip(y / np.maximum(z, 1), -.7, .7) * np.sqrt(1 - bas[t] ** 2)) - (b[i] - b[j])
        for n in np.flatnonzero((g[1:] * g[:-1] < 0) & (np.diff(t) == 1) & (z[1:] > 1.8) & (np.abs(x[1:]) * F[t[1:]] < 960 * z[1:]) & (np.abs(y[1:]) * F[t[1:]] < 540 * z[1:])) + 1:
            c_ = r[t[n]] @ d; l = min(W[i] + c_, W[j]) - max(c_ - W[i], -W[j]); a = max(l, 0) * e * (F[t[n]] / z[n]) ** 2 * .6; R += [(round(a), round(float(c[t[n], 0])), round(float(z[n]), 1))] if a > 300 else []
    return R


if __name__ == "__main__":
    gros = 0
    for v in [float(a) for a in sys.argv[1:]] or (4., 7., 11.):
        R = sorted((q for k in range(4) for q in sauts(k, v)), reverse=True); n = sum(q[0] > 2000 for q in R); gros += n
        print(f"{v:.0f} m/s : {len(R)} échanges de plus de 300 points, {n} de plus de 2000 ;", [list(q) for q in R[:8]], flush=True)
    sys.exit(f"{gros} plantes sautent aux yeux : à voir dans atelier/grece_ordre.py" if gros else 0)
