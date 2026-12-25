"""La surface de l'île : une nappe de triangles pour tout le pays. Le bord de la route, celui des places et le rivage en sont des arêtes exactes ; dans l'eau, pas de sol : la mer est peinte par le jeu (grece.js)."""
from concurrent.futures import ThreadPoolExecutor
from types import SimpleNamespace
import numpy as np
from scipy.spatial import cKDTree
import grece_trace, maillage, relief
from grece_trace import PLACES, demi, droite, paquets, tirer
from relief import lisse

QUAI, ROUTE, RUELLE, TERRE = 1, 2, 3, 4   # ce qui se roule : le quai en grandes dalles, la route en béton clair, les ruelles en pierres aux joints blancs, les chemins de terre
U_QUAI, U_TROTTOIR, U_RUELLE, U_CAP, U_HAUT = 176, 1186, 1352, 3087, 3950   # au mètre de l'axe : la fin du quai, les premières maisons du village, le début des ruelles ; après la chapelle du cap, la petite route ; puis les dalles du monastère
SORTIE = {-1: 2650, 1: 2668}   # où finissent les dalles au pied des murs, à gauche et à droite : à la dernière maison, au début du mur de pierre


def sorte(R, x, z):
    """de quoi est fait ce qui se roule, en chaque point"""
    S = np.zeros(len(x), int); d, u = R.voie.place(x, z, 60.)[:2]; D = np.full(len(x), 1e3)
    for nom, l in R.branches.items(): e = l.place(x, z, 60.)[0] - l.demi; k = e < D; D[k] = e[k]; S[k] = {"route": ROUTE, "ruelle": RUELLE, "terre": TERRE}[l.sorte]
    k = d - demi(u) < np.minimum(D, 0) + 1e-6; k |= d < demi(u); S[k] = np.where(u[k] < U_QUAI, QUAI, np.where((u[k] < U_RUELLE) | (u[k] > U_CAP) & (u[k] < U_HAUT), ROUTE, RUELLE))
    for nom, P in PLACES.items(): k = grece_trace.polygone(P, x, z) < 0; S[k] = QUAI if nom == "quai" else RUELLE
    return S


PAVE = .93   # au village, les dalles vont jusqu'au pied des murs : 90 cm de plus que ce qui se roule (une arête de la nappe y passe)
def pave(R, x, z, f):
    """ce qui est pavé sans se rouler, au bord des ruelles et des places du village ; f : la distance au bord de ce qui se roule"""
    k = (f >= 0) & (f < PAVE); i = np.flatnonzero(k)
    if not len(i): return k
    a, b = x[i], z[i]; d, u, _, c = R.voie.place(a, b, 60.)[:4]; 
    pres = [np.where(((u > U_TROTTOIR) & (u < np.where(c > 0, SORTIE[1], SORTIE[-1]))) | (u > U_HAUT), d - demi(u), 99.)]
    for nom, P in PLACES.items():
        if nom not in ("quai", "cap"): pres.append(grece_trace.polygone(P, a, b))
    l = R.branches["haute"]; pres.append(l.place(a, b, 60.)[0] - l.demi); pres = np.sort(np.array(pres), 0); k[i] = (pres[0] < PAVE + .02) | (pres[1] < 3.); return k   # entre deux bords pavés, l'arrondi l'est aussi


def aretes(R):
    """les lignes que la nappe doit suivre, à l'intérieur de ce qui se roule : là où deux sols différents se touchent"""
    L = []
    def garder(q, champ):   # les bouts de la ligne q qui sont dans ce qui se roule
        k = champ(q); i = np.flatnonzero(np.diff(np.r_[False, k, False])); L.extend((maillage.simplifier(q[a:b], False, .01, 3.), False) for a, b in zip(i[::2], i[1::2]) if b - a > 2)
    n = droite(R.axe); de = demi(np.arange(R.n))[:, None]
    for nom, l in R.branches.items():
        k = int(np.hypot(*(R.axe - l.P[0, :2]).T).argmin()); u = np.arange(max(0, k - 14), min(R.n, k + 15)); c = l.sens; q = (R.axe + n * de * c)[u]; memes = sorte(R, *(l.P[8:9, :2].T))[0] == sorte(R, *R.axe[k:k + 1].T)[0]
        if not memes: garder(np.stack([np.interp(np.arange(0, len(q) - 1, .25), np.arange(len(q)), q[:, i]) for i in (0, 1)], 1), lambda p: R.roule(*p.T) < -.06)
    dedans = lambda p: R.roule(*p.T) < -.06; garder(tirer([*PLACES["quai"][16:19]], .25), dedans)   # le bout du quai, en travers de la route
    for u in (U_RUELLE, U_CAP, U_HAUT): p, w = R.axe[u], n[u]; d = demi(u) + (6. if u == U_CAP else 0); garder(tirer([p - w * d, p + w * d], .25), dedans)
    tour = lambda p: (R.roule(*p.T) > .06) & (R.roule(*p.T) < .84)   # le bout des dalles au pied des murs : coupé d'équerre
    for u, c in ((U_TROTTOIR, -1), (U_TROTTOIR, 1), (SORTIE[-1], -1), (SORTIE[1], 1), (U_HAUT, -1), (U_HAUT, 1)): p, w = R.axe[u], n[u] * c; garder(tirer([p + w * (demi(u) - .1), p + w * (demi(u) + 1.1)], .05), tour)
    return L


LOIN = 380.   # passé cette distance de ce qu'on roule, plus de bord de route dans la nappe : l'image du pays le montre assez
def surface(R, u0, u1):
    """la nappe vue depuis la route, du mètre u0 au mètre u1 de l'axe : serrée près d'elle, large au loin ; et là où la vue est dégagée (pas à la fin du premier morceau : le village cache tout), elle est serrée bien plus loin : la falaise et la colline d'en face ne bougent pas quand un morceau remplace l'autre"""
    champ = lambda g, L: SimpleNamespace(lignes=L, hauteur=lambda x, z, t: (0, 0, paquets(g, x, z), 0)); bord = lambda P: SimpleNamespace(P=tirer([*P, P[0]], .5)); X, Z, _ = R.chemin; u = R.voie.place(X, Z)[1]; i = (u >= u0 - 40) & (u <= u1 + {0: 40, 1985: 320}.get(u0, 1e9)); chemin = X[i], Z[i]; A = cKDTree(np.c_[chemin]); pres = lambda p, d: A.query(p)[0] < d
    with ThreadPoolExecutor(2) as E: K, W = (j.result() for j in (E.submit(maillage.contours, champ(R.roule, [*R.lignes, *(bord(P) for P in PLACES.values())]), (0, .9)), E.submit(maillage.contours, champ(R.eau, [R.rive, *(bord(I) for I in grece_trace.ilots())]), (0,))))
    L = []; suites = lambda k: (lambda i: zip(i[::2], i[1::2]))(np.flatnonzero(np.diff(np.r_[False, k, False])))
    for v, tol in ((0, .01), (.9, .04)):   # le bord de ce qui se roule, puis l'accotement ; jamais tout contre l'eau, qui a déjà son arête
        for p, f in K[v]: k = (R.eau(*p.T) > (.35 if v == 0 else .9)) & pres(p, LOIN if v == 0 else 160); L += [(maillage.simplifier(p, True, tol, 3.5), True)] if k.all() and f else [(maillage.simplifier(p[a:b], False, tol, 3.5), False) for a, b in suites(k) if b - a > 4]
    for p, f in W[0]:   # le rivage : fin près de nous
        k = pres(p, LOIN); p = np.r_[p, p[:1]] if f else p; k = np.r_[k, k[:1]] if f else k; c = np.r_[0, np.flatnonzero(np.diff(k)) + 1, len(p) - 1]; q = [maillage.simplifier(p[a:b + 1], False, *((.06, 5.) if k[(a + b) // 2] else (1.1, 60.))) for a, b in zip(c, c[1:]) if b > a]; L.append((np.concatenate([*(s[:-1] for s in q[:-1]), q[-1]]), False))
    L += [(p, f) for p, f in aretes(R) if pres(p, 200).any()]; gz, gx = np.gradient(R.T)
    def hauteur(x, z, tout=False):   # avec la pente du sol : une falaise a droit à des triangles plus grands qu'un pré
        if not tout: return R.hauteur(x, z)
        h, f, _, _ = R.hauteur(x, z, True); return h, f, np.clip(f, -50, 900) + 100 + 1000 * np.round(np.clip(np.hypot(R.lire(gx, x, z), R.lire(gz, x, z)), 0, 3) * 10), f
    def tolerance(d, c): raide, f = np.floor(c / 1000) / 10, c % 1000 - 100; return np.where((f < .95) & (d < LOIN), .014 + .0009 * d, (.05 + .0045 * d + 1.2e-5 * np.minimum(d, 900) ** 2) * (1 + 1.4 * raide))
    P, h, T, _ = maillage.tisser(SimpleNamespace(hauteur=hauteur), L, chemin, tolerance, vite=True); c = P[T].mean(1); T = T[R.eau(*c.T) > 0]; return P, h, T   # dans l'eau : rien
