"""La surface de l'île : une nappe de triangles pour tout le pays. Le bord de la route, celui des places et le rivage en sont des arêtes exactes ; dans l'eau, pas de sol : la mer est peinte par le jeu (grece.js)."""
from concurrent.futures import ThreadPoolExecutor
from types import SimpleNamespace
import numpy as np
import grece_trace, maillage, relief
from grece_trace import PLACES, demi, droite, paquets, tirer
from relief import lisse

QUAI, ROUTE, RUELLE, TERRE = 1, 2, 3, 4   # ce qui se roule : le quai en grandes dalles, la route en béton clair, les ruelles en pierres aux joints blancs, les chemins de terre
U_QUAI, U_RUELLE = 176, 1352   # au mètre de l'axe : la fin du quai, le début des ruelles


def sorte(R, x, z):
    """de quoi est fait ce qui se roule, en chaque point"""
    S = np.zeros(len(x), int); d, u = R.voie.place(x, z, 60.)[:2]; D = np.full(len(x), 1e3)
    for nom, l in R.branches.items(): e = l.place(x, z, 60.)[0] - l.demi; k = e < D; D[k] = e[k]; S[k] = {"route": ROUTE, "ruelle": RUELLE, "terre": TERRE}[l.sorte]
    k = d - demi(u) < np.minimum(D, 0) + 1e-6; k |= d < demi(u); S[k] = np.where(u[k] < U_QUAI, QUAI, np.where(u[k] < U_RUELLE, ROUTE, RUELLE))
    for nom, P in PLACES.items(): k = grece_trace.polygone(P, x, z) < 0; S[k] = QUAI if nom == "quai" else RUELLE
    return S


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
    p, w = R.axe[U_RUELLE], n[U_RUELLE]; d = demi(U_RUELLE); garder(tirer([p - w * d, p + w * d], .25), dedans); return L


def surface(R):
    champ = lambda g, L: SimpleNamespace(lignes=L, hauteur=lambda x, z, t: (0, 0, paquets(g, x, z), 0)); bord = lambda P: SimpleNamespace(P=tirer([*P, P[0]], .5))
    with ThreadPoolExecutor(2) as E: K, W = (j.result() for j in (E.submit(maillage.contours, champ(R.roule, [*R.lignes, *(bord(P) for P in PLACES.values())]), (0, .9)), E.submit(maillage.contours, champ(R.eau, [R.rive, *(bord(I) for I in grece_trace.ilots())]), (0,))))
    terre = lambda p, d: R.eau(*p.T) > d; L = []
    for v, tol in ((0, .01), (.9, .04)):   # le bord de ce qui se roule, puis l'accotement ; jamais tout contre l'eau, qui a déjà son arête
        for p, f in K[v]: k = terre(p, .35 if v == 0 else .9); i = np.flatnonzero(np.diff(np.r_[False, k, False])); L += [(maillage.simplifier(p, True, tol, 3.5), True)] if k.all() and f else [(maillage.simplifier(p[a:b], False, tol, 3.5), False) for a, b in zip(i[::2], i[1::2]) if b - a > 4]
    L += [(maillage.simplifier(p, f, .06, 5.), f) for p, f in W[0]] + aretes(R)
    G = SimpleNamespace(chemin=R.chemin)
    def hauteur(x, z, tout=False):   # avec la pente du sol : une falaise a droit à des triangles plus grands qu'un pré
        if not tout: return R.hauteur(x, z)
        h, f, _, _ = R.hauteur(x, z, True); a, b = (R.lire(R.pentes[i], x, z) for i in (0, 1)); return h, f, np.clip(f, -50, 900) + 100 + 1000 * np.round(np.clip(np.hypot(a, b), 0, 3) * 10), f
    gz, gx = np.gradient(R.T); R.pentes = gx, gz
    def tolerance(d, c): raide, f = np.floor(c / 1000) / 10, c % 1000 - 100; return np.where(f < .95, .014 + .0008 * d, (.045 + .0042 * d + 1.2e-5 * d * d) * (1 + 1.5 * raide))
    P, h, T, _ = maillage.tisser(SimpleNamespace(hauteur=hauteur), L, R.chemin, tolerance, vite=True); c = P[T].mean(1); T = T[R.eau(*c.T) > 0]; return P, h, T   # dans l'eau : rien
