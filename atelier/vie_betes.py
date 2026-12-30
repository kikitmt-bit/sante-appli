"""Fabrique coureur/vie-….gz : les bêtes du décor.   python atelier/vie_betes.py [vache …]   (quelques secondes chacune)

Une espèce = une fonction plus bas : ses os, ses volumes (vie_sculpture.py), ses couleurs (ROBES), ses postures et ses allures (vie_gestes.py). Pour en regarder une : python outils/vie_photo.py vache."""
import sys, time
from pathlib import Path
import numpy as np
import emballage
from adversaires import serrer
from vie_gestes import PATTE, allure, cote, pied, plier, ranger, tendre
from vie_sculpture import Sculpture, un

SORTIE = Path(__file__).resolve().parent.parent / "coureur"; ESPECES = {}
espece = lambda f: ESPECES.update({f.__name__: f}) or f; sys.modules.setdefault('vie_betes', sys.modules[__name__])


def ecrire(nom, s, robes, postures, allures, **plus):
    """robes : {nom: {pièce: couleur}} ; postures : {nom: posture} ; allures : {nom: (postures, mètres par cycle)}"""
    F = s.fabriquer(plus.pop("doux", None)); Q = emballage.Paquet(); pas = max(np.abs(f[0]).max() for f in F.values()) / 32000; formes = {}
    for k, (P, N, O, W, C, I) in F.items():
        d = np.c_[np.round(P / pas), np.round(W * 16384)].astype("i2"), np.c_[np.round(N * 127), np.zeros(len(N))].astype("i1"), np.c_[O, C, np.zeros(len(C))].astype("u1")
        T = np.concatenate(d, 1).astype("i8"); _, a, i = np.unique(T, axis=0, return_index=True, return_inverse=True); i = i.ravel()[I]; h = np.floor((P[a][i].mean(1) - P.min(0)) / (np.ptp(P, 0).max() / 40)).astype("i8"); r = np.zeros(len(i), "i8")
        for b in range(6): r |= sum(((h[:, x] >> b & 1) << 3 * b + x) for x in range(3))
        i = i[np.argsort(r, kind="stable")]; _, p, q = np.unique(i.ravel(), return_index=True, return_inverse=True); o = np.argsort(p); place = np.empty_like(o); place[o] = np.arange(len(o)); i = place[q.ravel()].reshape(-1, 3); a = a[np.unique(np.unique(T, axis=0, return_index=True, return_inverse=True)[2].ravel()[I])[o]]
        formes[k] = {"a": {n: [serrer(Q, v[a], v.shape[1]), v.shape[1]] for n, v in zip(("aP", "aN", "aOs"), d)}, "i": serrer(Q, i.astype("u2").ravel())}
    nombres = lambda L: np.round(np.stack([ranger(s.os, q) for q in L]) * 4096).astype("i2")
    A = {k: {"n": len(L), ("pas" if m > 0 else "hz"): round(abs(m), 4), "q": serrer(Q, (v := nombres(L)), v.shape[1])} for k, (L, m) in allures.items()}   # mètres par cycle ; négatif : des cycles par seconde
    poids = Q.ecrire(SORTIE / f"vie-{nom}.gz", os=[[k, p, list(map(float, q))] for k, (p, q) in s.os.items()], pas=pas, formes=formes, pieces=s.pieces, robes=robes, postures={k: Q.tableau(nombres([q])[0]) for k, q in postures.items()}, allures=A, **plus)
    assert len(robes) * len(s.pieces) <= 48, "trop de couleurs"; inconnues = {p for r in robes.values() for p in r} - set(s.pieces); assert not inconnues, f"pièces inconnues : {inconnues}"
    print(f"{nom:12} {poids / 1024:5.1f} Ko   " + "   ".join(f"{k} {len(f[5])} triangles" for k, f in F.items()) + f"   {len(s.pieces)} pièces")


def quadrupede(corps, bassin, cou1, cou2, tete, machoire, oreille, queue, av, ar):
    """les os d'une bête à quatre pattes ; av, ar : (épaule, coude, genou), à gauche"""
    O = {"corps": (None, corps), "bassin": ("corps", bassin), "cou1": ("corps", cou1), "cou2": ("cou1", cou2), "tete": ("cou2", tete), "machoire": ("tete", machoire)}
    for s in (0, 1): O["oreille" + cote(s)] = ("tete", (oreille[0] * (1 - 2 * s), *oreille[1:]))
    for i, p in enumerate(queue): O[f"queue{i + 1}"] = ("bassin" if i == 0 else f"queue{i}", p)
    for bout, L in (("av", av), ("ar", ar)):
        for s in (0, 1):
            for i, p in enumerate(L): O[PATTE[bout][i] + cote(s)] = (("corps" if bout == "av" else "bassin") if i == 0 else PATTE[bout][i - 1] + cote(s), (p[0] * (1 - 2 * s), *p[1:]))
    return O


def pattes(s, OS, PIEDS, av, ar, dehors=(0, 0), fond=.05, orteil=None):
    """les quatre pattes, le long des os. av, ar : des (largeur, hauteur) : en haut, au milieu, au coude ; en dessous, au genou ; milieu du canon, boulet, pied. orteil : (largeur, hauteur, longueur) d'une patte à griffes"""
    for bout, R, ou in (("av", av, "corps"), ("ar", ar, "bassin")):
        a, b, c = (np.array(OS[n + "_g"][1], float) for n in PATTE[bout]); d = np.array(PIEDS[bout], float); m = lambda p, q, k: p + (q - p) * k; e = np.array([dehors[bout == "ar"], 0, 0]); n = [f"{x}_g" for x in PATTE[bout]]; pt = lambda p, r: (*p, *r)
        s.tube(n[0], [pt(a, R[0]), pt(m(a, b, .55) + e, R[1]), pt(b, R[2])], miroir=True, fond=fond * 1.6)
        s.tube(n[1], [pt(b, R[2]), pt(m(b, c, .5), R[3]), pt(c, R[4])], miroir=True, fond=fond)
        if f"{bout}4_g" in OS:   # quatre os : le canon s'arrête au boulet, le pied part en avant
            b4 = np.array(OS[f"{bout}4_g"][1], float); s.tube(n[2], [pt(c, R[4]), pt(m(c, b4, .5), R[5]), pt(b4, R[6])], miroir=True, fond=fond * .6); s.tube(f"{bout}4_g", [pt(b4, R[6]), pt(m(b4, d, .45), np.array(R[6]) * .93), pt(m(b4, d, .68), np.array(R[7]) * .92), pt(d + [0, R[7][1] * .3, 0], R[7])], miroir=True, fond=fond * .3); continue
        s.tube(n[2], [pt(c, R[4]), pt(m(c, d, .4), R[5]), pt(m(c, d, .8), R[6]), pt(d + [0, R[7][1] * .6, 0], R[7])], miroir=True, fond=fond * .6)
        if orteil: s.boule(n[2], d + [0, orteil[1] * .9, orteil[2] * .45], orteil, miroir=True, fond=fond * .5)


def tete_basse(OS, PIEDS, museau, cible, angle, av=(.12, -.10), ar=(-.07, .06), corps=4., place=(0, -.02, 0)):
    """brouter : le museau au sol, les pattes un peu écartées, comme on se tient sans y penser"""
    q = tendre(OS, {"corps": (corps, 0, 0), "place": place}, ("cou1", "cou2", "tete"), museau, cible, angle)
    for bout, Z in (("av", av), ("ar", ar)):
        for s in (0, 1): q = pied(OS, PIEDS, q, bout, s, Z[s])
    return q


import vie_quatre_pattes, vie_couchees, vie_oiseaux, vie_engins, vie_papillon  # noqa: E402,F401

if __name__ == "__main__":
    for n in sys.argv[1:] or ESPECES: t = time.time(); ESPECES[n](); print(f"{'':12} {time.time() - t:.1f} s")
