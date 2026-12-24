"""La surface de la voie verte : une nappe de triangles pour tout le pays. À part de voie_peinture.py : elle met des minutes à se tisser, et changer une couleur ne doit pas la refaire."""
from concurrent.futures import ThreadPoolExecutor
from types import SimpleNamespace
import numpy as np
import maillage, voie_trace
from voie_trace import DALLE, paquets


def surface(R):
    """la nappe : les bords du chemin, de l'eau et de la terrasse en sont des arêtes exactes"""
    champ = lambda g, L: SimpleNamespace(lignes=L, hauteur=lambda x, z, t: (0, 0, paquets(g, x, z), 0)); bord = lambda P: SimpleNamespace(P=voie_trace.ligne(np.r_[P, P[:1]], .5))
    with ThreadPoolExecutor(2) as E: K, W = (j.result() for j in (E.submit(maillage.contours, champ(R.roule, [*R.lignes, *(bord(P) for P in (voie_trace.COUR, voie_trace.PLACETTE, voie_trace.PARVIS, DALLE))]), (0, .9)), E.submit(maillage.contours, champ(R.rive, [*R.bords_eau, bord(DALLE)]), (0,))))
    L = [(maillage.simplifier(p, f, .01, 3.5), f) for p, f in K[0]] + [(maillage.simplifier(p, f, .03, 4.), f) for p, f in W[0]]
    for p, f in K[.9]:   # l'accotement, là où l'eau est assez loin
        k = R.eau(*p.T) > .6; i = np.flatnonzero(np.diff(np.r_[False, k, False])); L += [(maillage.simplifier(p, True, .04, 3.5), True)] if k.all() and f else [(maillage.simplifier(p[a:b], False, .04, 3.5), False) for a, b in zip(i[::2], i[1::2]) if b - a > 4]
    q = voie_trace.ligne(DALLE[:4], .01, .1); d = R.roule(*q.T) < -.06; q = q[np.flatnonzero(d)[0]:np.flatnonzero(d)[-1] + 1]; L.append((maillage.simplifier(q, False, .01, 2.), False))
    r = R.branches["route"].P[:, :2]; n = voie_trace.droite(r)   # le pied des murs du pont, sur l'avenue : une arête, sinon l'herbe du talus déborde sur le trottoir
    for c, a, b in ((1, 2106, 2130.3), (-1, 2113, 2137)): p = (r + c * n * 5.55)[(r[:, 0] > a) & (r[:, 0] < b)]; L.append((maillage.simplifier(p[R.roule(*p.T) > 1.2], False, .02, 3.), False))   # jamais dans l'accotement, qui a déjà son arête
    i = voie_trace.PONCEAU; p, w = R.axe[i], R.axe[i + 3] - R.axe[i - 3]; w = w / np.hypot(*w); k = np.array([-w[1], w[0]])   # les bords du fossé du petit pont, à pic contre ses murs : sans ces arêtes, des pointes d'herbe sortaient devant la pierre (Kiki, 24/12)
    for m in (-voie_trace.FOSSE - .45, -voie_trace.FOSSE, voie_trace.FOSSE, voie_trace.FOSSE + .45): q = p + w * m - k * np.arange(2.5, 28, .5)[:, None]; L.append((maillage.simplifier(q[R.roule(*q.T) > 1.15], False, .005, 2.), False))
    a = R.axe; n = voie_trace.droite(a); U = np.arange(6404, 6640, 2); d, l = (np.interp(U, voie_trace.COTEAU[:, 0], voie_trace.COTEAU[:, k]) for k in (1, 2))   # un talus nu : ses courbes de niveau sont des arêtes, sinon sa pente se plisse en dents de scie (Kiki, 24/12)
    for f in (0., .14, .3, .5, .7, .86, 1.): q = a[U] - n[U] * (d + f * l)[:, None]; k = (R.roule(*q.T) > 1.2) & (R.place(R.branches["route"], *q.T)[0] > 7); i = np.flatnonzero(np.diff(np.r_[False, k, False])); L += [(maillage.simplifier(q[a_:b_], False, .01, 2.6), False) for a_, b_ in zip(i[::2], i[1::2]) if b_ - a_ > 3]
    return maillage.tisser(R, L, R.chemin, lambda d, f: np.where(f < .95, .014 + .0008 * d, .035 + .0035 * d + 1e-5 * d * d), vite=True)[:3]
