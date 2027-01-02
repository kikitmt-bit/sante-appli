"""Une page d'essai du petit col avec des arbres en moins, sans refaire le décor (2/01) : pour savoir sur le vélo ce qu'un bois coûte, avant de toucher à l'atelier.
    python outils/sans_arbres.py dist/essai-moins 1:1670-1708 -1:1800-1882      côté (1 à gauche, -1 à droite) : mètres du tour. Les bouquets des arbres de ces bouts de route s'en vont, dans les sept morceaux (~40 s)
Pour la mesure seulement : troncs, ombres au sol et buissons restent, et ce que ces arbres cachaient n'est pas toujours dessiné. Un décor à montrer se refait par l'atelier (col_lieux.py)."""
import sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import numpy as np

ICI = Path(__file__).resolve().parents[1]; sys.path[:0] = [str(ICI / "atelier"), str(ICI / "outils"), str(ICI)]
LOIN = 75.   # mètres de la route : au-delà, un arbre n'est plus à ce bois


def sans(m, parti):
    """le maillage sans les cartes de « parti » ; carreaux et couches recomptés, les autres dans le même ordre (la carte graphique calcule tous les coins d'un ordre)"""
    I = m["i"].astype(np.int64); carte = I.reshape(-1, 3)[:, 0] >> 2; B = m["carreaux"].reshape(-1, 7).copy(); nb = (B[:, 5] / 3).astype(int); t = np.repeat(np.arange(len(B)), nb); assert len(t) == len(carte)
    g = ~parti[carte]; C = m["couches"].reshape(len(B), -1).astype(int); rang = np.arange(len(t)) - np.repeat(np.cumsum(nb) - nb, nb)
    K = np.stack([np.bincount(t[g & (rang < C[t, r])], minlength=len(B)) for r in range(C.shape[1])], 1).astype("u2"); n = np.bincount(t[g], minlength=len(B)) * 3; B[:, 5] = n; B[:, 4] = np.cumsum(n) - n
    neuf = np.cumsum(~parti) - 1; I = I.reshape(-1, 3)[g]; I = neuf[I >> 2] * 4 + (I & 3); de = np.repeat(~parti, 4)
    return {**m, "a": {k: [w[0].reshape(-1, w[1])[de].ravel(), *w[1:]] for k, w in m["a"].items()}, "i": I.ravel().astype("u2" if de.sum() < 65536 else "u4"), "carreaux": B.ravel(), "couches": K.ravel()}


def un(a):
    f, zones = a; sys.argv = ["couches", "col"]; import couches, col_pays as J; from scipy.spatial import cKDTree
    S = max((ICI / "dist/col-garde").glob("semis-*.npz"), key=lambda p: p.stat().st_mtime); T = np.load(S); g = T["sorte"] != 3; T = {k: T[k][g] for k in ("x", "y", "z", "h", "sorte", "d", "u", "o")}   # sans les buissons : une cime au-dessus d'un buisson est à son arbre
    loin = np.zeros(len(T["x"]), bool)
    for c, a_, b in zones: loin |= (T["o"] * c > 0) & (T["u"] >= a_) & (T["u"] <= b) & (T["d"] < LOIN)
    arbres = cKDTree(np.c_[T["x"], T["y"]]); dit = []
    def change(m):
        if m["matiere"] != "jfeuilles": return m
        P = m["a"]["position"][0].reshape(-1, 12)[:, :3]; e, i = arbres.query(np.c_[P[:, 0], -P[:, 2]]); p = loin[i] & (e < .55 * T["h"][i] + 1) & (P[:, 1] + J.ALT0 > T["z"][i] + np.where(T["sorte"][i] == 1, .05, .2) * T["h"][i])
        dit.append(f"{p.sum()} bouquets partis sur {len(p)}"); return sans(m, p)
    couches.refaire(f, change); return f"{f.name} : " + ", ".join(dit) + f" ({loin.sum()} arbres)"


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8", line_buffering=True); page = ICI / sys.argv[1]; assert page.name.startswith("essai-"), "une page d'essai : dist/essai-…"
    zones = [(int(c), *map(float, z.split("-"))) for c, z in (a.split(":") for a in sys.argv[2:])]
    import shutil, fabriquer; decor = page.parent / (page.name + "-decor"); shutil.copytree(ICI / fabriquer.COL, decor, dirs_exist_ok=True); fichiers = sorted(decor.glob("monde*.gz")); assert len(fichiers) == 7, fichiers
    with ProcessPoolExecutor(3) as E: [print(r) for r in E.map(un, [(f, zones) for f in fichiers])]
    fabriquer.page(page, None, decor.relative_to(ICI).as_posix()); print((page / "version.txt").read_text())   # après : la page note la taille de chaque morceau
