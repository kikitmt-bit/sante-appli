"""La surface de la voie verte : une nappe de triangles pour tout le pays. À part de voie_peinture.py : elle met des minutes à se tisser, et changer une couleur ne doit pas la refaire."""
from concurrent.futures import ThreadPoolExecutor
from types import SimpleNamespace
import numpy as np
from scipy.spatial import cKDTree
import maillage, voie_trace
from voie_trace import DALLE, paquets


def affiner(R, p, ferme, coins):
    """un bord qui tourne court (la pointe d'herbe d'un croisement) prend des points de plus, posés pile sur la limite : lu tous les 50 cm, il était taillé à la serpe (2 168 et 2 394 m, 30/12). coins : les places bâties (cour, placette, parvis, dalles) et le bord de l'eau ; là, un coin est un vrai coin"""
    for _ in range(3):
        a, b = p - np.roll(p, 1, 0), np.roll(p, -1, 0) - p; t = np.abs(np.arctan2(a[:, 0] * b[:, 1] - a[:, 1] * b[:, 0], (a * b).sum(1)))
        if not ferme: t[[0, -1]] = 0
        d, u = R.voie.place(*p.T)[:2]; t[(coins.query(p)[0] < 5) | (u <= 0) | (np.abs(d) > 40)] = 0   # rien derrière le départ, ni loin du chemin
        k = ((t > .12) | (np.roll(t, -1) > .12)) & (np.hypot(*b.T) > .06)
        if not ferme: k[-1] = False
        i = np.flatnonzero(k); m = p[i] + b[i] / 2; q = m
        if not len(i): break
        for _ in range(4): e = .03; v = paquets(R.roule, *q.T); G = np.c_[paquets(R.roule, *(q + [e, 0]).T) - paquets(R.roule, *(q - [e, 0]).T), paquets(R.roule, *(q + [0, e]).T) - paquets(R.roule, *(q - [0, e]).T)] / (2 * e); q = q - np.clip(v / np.maximum((G ** 2).sum(1), .05), -.15, .15)[:, None] * G
        ok = np.hypot(*(q - m).T) < .25 * np.hypot(*b[i].T)
        p = np.insert(p, i[ok] + 1, q[ok], 0)
    return p


def surface(R):
    """la nappe : les bords du chemin, de l'eau et de la terrasse en sont des arêtes exactes"""
    champ = lambda g, L: SimpleNamespace(lignes=L, hauteur=lambda x, z, t: (0, 0, paquets(g, x, z), 0)); bord = lambda P: SimpleNamespace(P=voie_trace.ligne(np.r_[P, P[:1]], .5))
    with ThreadPoolExecutor(2) as E: K, W = (j.result() for j in (E.submit(maillage.contours, champ(R.roule, [*R.lignes, *(bord(P) for P in (voie_trace.COUR, voie_trace.PLACETTE, voie_trace.PARVIS, DALLE))]), (0, .9)), E.submit(maillage.contours, champ(R.rive, [*R.bords_eau, bord(DALLE), *(bord(P) for P in voie_trace.ILES)]), (0,))))
    coins = cKDTree(np.concatenate([bord(P).P for P in (voie_trace.COUR, voie_trace.PLACETTE, voie_trace.PARVIS, DALLE)] + [q for q, _ in W[0]]))
    L = [(maillage.simplifier(affiner(R, p, f, coins), f, .01, 3.5), f) for p, f in K[0]] + [(maillage.simplifier(p, f, .03, 4.), f) for p, f in W[0]]
    for p, f in K[.9]:   # l'accotement, là où l'eau est assez loin
        k = R.eau(*p.T) > .6; i = np.flatnonzero(np.diff(np.r_[False, k, False])); L += [(maillage.simplifier(p, True, .04, 3.5), True)] if k.all() and f else [(maillage.simplifier(p[a:b], False, .04, 3.5), False) for a, b in zip(i[::2], i[1::2]) if b - a > 4]
    q = voie_trace.ligne(DALLE[:4], .01, .1); d = R.roule(*q.T) < -.06; q = q[np.flatnonzero(d)[0]:np.flatnonzero(d)[-1] + 1]; L.append((maillage.simplifier(q, False, .01, 2.), False))
    r = R.branches["route"].P[:, :2]; n = voie_trace.droite(r)   # le pied des murs du pont, sur l'avenue : une arête, sinon l'herbe du talus déborde sur le trottoir
    for c, a, b in ((1, 2106, 2130.3), (-1, 2113, 2137)): p = (r + c * n * 5.55)[(r[:, 0] > a) & (r[:, 0] < b)]; L.append((maillage.simplifier(p[R.roule(*p.T) > 1.2], False, .02, 3.), False))   # jamais dans l'accotement, qui a déjà son arête
    i = voie_trace.PONCEAU; p, w = R.axe[i], R.axe[i + 3] - R.axe[i - 3]; w = w / np.hypot(*w); k = np.array([-w[1], w[0]])   # les bords du fossé du petit pont, à pic contre ses murs : sans ces arêtes, des pointes d'herbe sortaient devant la pierre (Kiki, 24/12)
    for m in (-voie_trace.FOSSE - .45, -voie_trace.FOSSE, voie_trace.FOSSE, voie_trace.FOSSE + .45): q = p + w * m - k * np.arange(2.5, 28, .5)[:, None]; L.append((maillage.simplifier(q[R.roule(*q.T) > 1.15], False, .005, 2.), False))
    # là où le chemin change de couleur d'un coup (le goudron de l'avenue, la placette, les dalles sous le viaduc), la limite est une arête : la couleur du chemin est dans ses triangles (voie_verte.py, peindre)
    J = [voie_trace.ligne(np.r_[voie_trace.PLACETTE, voie_trace.PLACETTE[:1]], .01, .25)] + [l.P[:, :2] + c * voie_trace.droite(l.P[:, :2]) * 3.02 for l in (R.branches[k] for k in voie_trace.ROUTES) for c in (-1, 1)]; a = R.axe; n = voie_trace.droite(a)
    for q in J: k = R.roule(*q.T) < -.25; i = np.flatnonzero(np.diff(np.r_[False, k, False])); L += [(maillage.simplifier(q[a_:b_], False, .01, 2.5), False) for a_, b_ in zip(i[::2], i[1::2]) if b_ - a_ > 3]
    for u in R.dalles(): p, w = (np.array([np.interp(u, np.arange(len(a)), v[:, k]) for k in (0, 1)]) for v in (a, n)); q = p + w * np.arange(-3, 3.01, .02)[:, None]; k = np.flatnonzero(R.roule(*q.T) < -.05); L.append((q[k[[0, len(k) // 2, -1]]], False))
    U = np.arange(6404, 6640, 2); d, l = (np.interp(U, voie_trace.COTEAU[:, 0], voie_trace.COTEAU[:, k]) for k in (1, 2))   # un talus nu : ses courbes de niveau sont des arêtes, sinon sa pente se plisse en dents de scie (Kiki, 24/12)
    for f in (0., .14, .3, .5, .7, .86, 1.): q = a[U] - n[U] * (d + f * l)[:, None]; k = (R.roule(*q.T) > 1.2) & (R.place(R.branches["route"], *q.T)[0] > 7); i = np.flatnonzero(np.diff(np.r_[False, k, False])); L += [(maillage.simplifier(q[a_:b_], False, .01, 2.6), False) for a_, b_ in zip(i[::2], i[1::2]) if b_ - a_ > 3]
    return maillage.tisser(R, L, R.chemin, lambda d, f: np.where(f < .95, .014 + .0008 * d, .035 + .0035 * d + 1e-5 * d * d), vite=True)[:3]
