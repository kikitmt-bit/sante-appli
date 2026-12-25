"""La lumière de l'île, calculée par lancer de rayons (embreex : pip install embreex) : le soleil avec ses ombres un peu douces, le ciel bleu, et la clarté que le sol et les murs blancs se renvoient.
    --soir : le soleil se couche (niveau-grece-soir/) ; le même pays, une autre lumière.
Tout se compte en clarté réelle ; « ton » en fait ce qu'on voit : 1 = un mur blanc en plein soleil. Une couleur éclairée = sa couleur x ton(clarté)."""
from concurrent.futures import ThreadPoolExecutor
import sys
import numpy as np

SOIR = "--soir" in sys.argv; HAUT = np.radians(9. if SOIR else 31.)   # la hauteur du soleil ; il est à l'ouest-sud-ouest (code/monde/soleil.js)
SOL = np.array([-.727, .515, .454]) if not SOIR else np.array([-.848 * np.cos(HAUT), np.sin(HAUT), .530 * np.cos(HAUT)]); SOL /= np.linalg.norm(SOL)   # vers le soleil
SOLEIL, ZENITH, HORIZON, MER = (np.array(c) for c in (((1.34, 1.08, .72), (.17, .30, .62), (.42, .53, .70), (.10, .20, .33)) if not SOIR else ((1.42, .52, .10), (.15, .19, .43), (.50, .36, .42), (.22, .20, .30)))); CIEL = .5 * (ZENITH + HORIZON)
ton = lambda E: np.power(1 - np.exp(-1.35 * np.maximum(E, 0)), .4545) / .905
vrai = lambda c: np.power(np.clip(c, 0, 1), 2.2)   # d'une couleur d'écran à une part de lumière renvoyée


def fibonacci(n, graine=0):
    """n directions bien réparties dans l'hémisphère, plus serrées vers le haut (comme la lumière reçue)"""
    i = np.arange(n) + .5; r = np.sqrt(i / n); a = i * 2.399963 + graine; return np.c_[r * np.cos(a), np.sqrt(1 - r * r), r * np.sin(a)]


def repere(N):
    """deux directions d'équerre à chaque normale"""
    a = np.where(np.abs(N[:, 1:2]) < .9, [[0, 1., 0]], [[1., 0, 0]]); T = np.cross(a, N); T /= np.linalg.norm(T, axis=1, keepdims=True); return T, np.cross(N, T)


class Scene:
    """des triangles (n, 3, 3) et leur couleur d'écran (n, 3), de 0 à 1"""
    def __init__(s, T, C):
        from embreex import rtcore_scene
        from embreex.mesh_construction import TriangleMesh
        s.S = rtcore_scene.EmbreeScene(); s.T = np.ascontiguousarray(T, "f4"); TriangleMesh(s.S, s.T); s.C = vrai(np.asarray(C, float)).astype("f4"); E = s.T[:, 1] - s.T[:, 0]; F = s.T[:, 2] - s.T[:, 0]; n = np.cross(E, F); s.N = n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)
        s.S.run(np.zeros((1, 3), "f4"), np.array([[0, 1, 0]], "f4"), query="OCCLUDED")   # le premier appel range la scène ; ensuite, quatre fils à la fois

    def libre(s, P, D, loin=None):
        """vrai où rien n'arrête le rayon"""
        o, d = np.ascontiguousarray(P, "f4"), np.ascontiguousarray(D, "f4"); return s.S.run(o, d, query="OCCLUDED") != 0 if loin is None else s.S.run(o, d, query="DISTANCE") > loin

    def couvert(s, P, N, epais=.12):
        """ce point est caché : quelque chose est posé dessus (un encadrement, un volet, un pot) ; une feuille ne compte pas"""
        return getattr(s, "socle", s).S.run(np.ascontiguousarray(P, "f4"), np.ascontiguousarray(N, "f4"), query="DISTANCE") < epais

    def soleil(s, P, N, n=6, large=.016, flou=0., carre=None):
        """la part du soleil qui arrive, de 0 à 1 (sans l'inclinaison) ; large : la moitié de sa taille, en radians : le bord des ombres ; flou : le côté du carré que chaque point représente, en mètres,
        ou carre : ce carré lui-même (n, 3, 3), un coin et deux côtés, dont ne compte que ce qui se voit. Un seul rayon par point ferait des marches d'escalier au bord d'une ombre en biais"""
        if SOIR: n, large = 3 * n, 2.5 * large   # le soir, les ombres sont longues : leur bord s'étale, jamais une marche d'escalier sur un mur
        T, B = repere(SOL[None]); v, poids = np.zeros(len(P)), np.zeros(len(P)); k = np.flatnonzero(N @ SOL > 0); U, W = repere(N[k]) if flou else (0, 0)
        for i in range(n):
            r, a, x, y = np.sqrt((i + .5) / n) * large, i * 2.399963, (i * .7549) % 1, (i * .5698 + .5) % 1; Q = P[k] + (U * ((x - .5) * flou) + W * ((y - .5) * flou) if flou else carre[k, 0] + carre[k, 1] * x + carre[k, 2] * y if carre is not None else 0); m = np.ones(len(k)) if carre is None else 1. - s.couvert(Q, N[k])
            v[k] += m * s.libre(Q, np.broadcast_to((SOL + r * np.cos(a) * T[0] + r * np.sin(a) * B[0]).astype("f4"), (len(k), 3))); poids[k] += m
        return v / np.maximum(poids, 1)

    def ambiant(s, P, N, n=32, renvoi=True):
        """le ciel, et ce que tout le reste renvoie (le soleil une fois, le ciel à peu près)"""
        T, B = repere(N); E = np.zeros((len(P), 3)); tour = np.random.default_rng(len(P)).uniform(0, 6.2832, len(P)); co, si = np.cos(tour)[:, None], np.sin(tour)[:, None]; T, B = T * co + B * si, B * co - T * si   # chaque point tourne ses rayons : le bruit ne fait pas de bandes
        for a, h, b in fibonacci(n):
            D = (T * a + N * h + B * b).astype("f4"); r = s.S.run(np.ascontiguousarray(P, "f4"), D, output=1); q = r["primID"]; ciel = q < 0; y = np.maximum(D[:, 1], 0)[:, None]; L = np.where(ciel[:, None], HORIZON + (ZENITH - HORIZON) * np.sqrt(y), 0.)
            L[ciel & (D[:, 1] < 0)] = MER   # vers le bas, sans rien toucher : la mer
            k = np.flatnonzero(~ciel)
            if len(k):
                M = s.N[q[k]]; M = np.where(((M * D[k]).sum(1) > 0)[:, None], -M, M); j = np.maximum(M @ SOL, 0); X = P[k] + D[k] * r["tfar"][k][:, None] + M * .03; v = np.zeros(len(k)); m = np.flatnonzero(j > 0)
                if renvoi: v[m] = s.libre(X[m], np.broadcast_to(SOL.astype("f4"), (len(m), 3)))
                L[k] = s.C[q[k]] * (SOLEIL * (j * v)[:, None] + CIEL * (.55 + .25 * M[:, 1:2]) + .12)
            E += L
        return E / n

    def clarte(s, P, N, n=32, soleil=6, large=.016, paquet=60000, separe=False, flou=0., carre=None):
        """la clarté reçue en chaque point, et la part du soleil ; separe : ce que donne le ciel, puis ce que donne le soleil"""
        def un(i): p, m = P[i:i + paquet], N[i:i + paquet]; v = s.soleil(p, m, soleil, large, flou, None if carre is None else carre[i:i + paquet]); return s.ambiant(p, m, n), SOLEIL * (np.maximum(m @ SOL, 0) * v)[:, None], v
        with ThreadPoolExecutor(4) as E: L = list(E.map(un, range(0, len(P), paquet)))
        a, b, v = (np.concatenate(q) for q in zip(*L)) if L else (np.zeros((0, 3)), np.zeros((0, 3)), np.zeros(0)); return (a, b) if separe else (a + b, v)
