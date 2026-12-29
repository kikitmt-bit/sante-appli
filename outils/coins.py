"""Ranger les coins des touffes et des bouquets par quatre, une carte après l'autre, le coin j à la place 4 n + j (29/12). alleger.py retire des triangles un par un : il laissait des cartes à trois coins, et le shader ne savait plus
quel coin il tenait (gl_VertexID & 3) ; les cœurs pleins (col.js, COEURS) en ont besoin. Même image, mêmes triangles, même ordre. Les places dans l'image rentrent d'un demi-point dans leur case : posées sur le bord, on ne savait plus laquelle.
    python outils/coins.py niveau-col        refait les fichiers de ce niveau (alleger.py le fait tout seul)"""
import sys
from pathlib import Path

import numpy as np

ICI = Path(__file__).resolve().parents[1]; sys.path[:0] = [str(ICI / "atelier"), str(ICI / "outils"), str(ICI)]


def aligner(m, dessin):
    """m : un maillage du paquet, déplié ; dessin(nom) : le fichier de l'image. -> le même, aligné"""
    import japon_contours as CO
    A = {k: w[0].reshape(-1, w[1]) for k, w in m["a"].items()}; I = m["i"].astype(np.int64); t = I.reshape(-1, 3)
    if m["matiere"] == "jfeuilles":
        T = CO.contours(str(dessin("feuilles")), 8, 4, 1, .40, 4); uv = A["uv"] / 65535 * [8, 4]; case = np.floor(uv[t].mean(1)); lieu = uv[t] - case[:, None]; c = (case[:, 0] + 8 * case[:, 1]).astype(int); T = T[c]
    else:
        T = CO.contours(str(dessin("touffes")), 4, 2, 3, .36, 4); T = np.clip(np.stack([(T[..., 0] - .015) / .97, (1 - T[..., 1] - .01) / .975], 2), 0, 1); c = (A["aC"][t[:, 0], 3] & 7).astype(int); T = T[c]; lieu = A["aQ"][t][:, :, :2] / 255
    e = [np.abs(lieu - T[:, q]).max((1, 2)) for q in ([0, 1, 2], [0, 2, 3])]; deux = e[1] < e[0]; assert np.minimum(*e).max() < .012, (m["matiere"], np.minimum(*e).max())
    coin = np.where(deux[:, None], [0, 2, 3], [0, 1, 2])   # à quel coin est chaque bout de chaque triangle
    # une carte : les triangles qui partent du même premier coin
    _, carte = np.unique(t[:, 0], return_inverse=True); place = carte[:, None] * 4 + coin; n = (carte.max() + 1) * 4; de = np.full(n, -1); de[place.ravel()] = t.ravel(); vide = de < 0; de[vide] = de[np.flatnonzero(vide) // 4 * 4]
    B = {k: [a[de].copy(), *m["a"][k][1:]] for k, a in A.items()}
    if m["matiere"] == "jfeuilles":
        q = np.zeros((n // 4, 2)); q[carte] = case; q = np.repeat(q, 4, 0); B["uv"][0] = np.round(np.clip(B["uv"][0] / 65535 * [8, 4], q + .5 / 256, q + 1 - .5 / 256) / [8, 4] * 65535).astype("u2")
    return {**m, "a": {k: [w[0].ravel(), *w[1:]] for k, w in B.items()}, "i": place.ravel().astype("u2" if n < 65536 else "u4")}


def refaire(fichier, dessin, serre=9):
    import alleger, emballage
    T = alleger.lire(fichier); P = emballage.Paquet(); f = lambda q: P.tableau(q) if isinstance(q, np.ndarray) else {a: f(v) for a, v in q.items()} if isinstance(q, dict) else [f(v) for v in q] if isinstance(q, list) else q; avant = fichier.stat().st_size
    P.mailles = [f(aligner(m, dessin) if m["matiere"] in ("jfeuilles", "jherbe") else m) for m in T["mailles"]]; P.panneaux = f(T["panneaux"]); return f"{fichier.name} : {avant // 1024} -> {P.ecrire(fichier, serre, **{a: f(v) for a, v in T.items() if a not in ('mailles', 'panneaux')}) // 1024} Ko"


if __name__ == "__main__":
    N = ICI / sys.argv[1]; sys.argv[1:] = [sys.argv[1].replace("niveau-", "")]
    for g in sorted(N.glob("monde*.gz")): print(refaire(g, lambda n: next(d / f"{n}.webp" for d in (N, ICI / "niveau") if (d / f"{n}.webp").exists())), flush=True)
