"""La lumière de l'île, calculée par lancer de rayons (embreex : pip install embreex) : le soleil avec ses ombres un peu douces, le ciel bleu, et la clarté que le sol et les murs blancs se renvoient.
    --soir : le soleil se couche (niveau-grece-soir/) ; --nuit : la lune, et les lanternes (niveau-grece-nuit/) ; le même pays, une autre lumière.
Tout se compte en clarté réelle ; « ton » en fait ce qu'on voit : 1 = un mur blanc en plein soleil. Une couleur éclairée = sa couleur x ton(clarté)."""
from concurrent.futures import ThreadPoolExecutor
import sys
import numpy as np
from scipy.spatial import cKDTree

HEURE = "nuit" if "--nuit" in sys.argv else "soir" if "--soir" in sys.argv else "jour"; SOIR, NUIT = HEURE == "soir", HEURE == "nuit"
def selon(jour, soir, nuit=None): return jour if HEURE == "jour" else soir if SOIR or nuit is None else nuit
HAUT = np.radians(selon(31., 9., 17.))   # la hauteur du soleil ; il est à l'ouest-sud-ouest (code/monde/soleil.js) ; la nuit, celle de la lune, au même endroit du ciel
SOL = selon(np.array([-.727, .515, .454]), np.array([-.848 * np.cos(HAUT), np.sin(HAUT), .530 * np.cos(HAUT)])); SOL /= np.linalg.norm(SOL)   # vers le soleil
SOLEIL, ZENITH, HORIZON, MER = (np.array(c) for c in selon(((1.34, 1.08, .72), (.17, .30, .62), (.42, .53, .70), (.10, .20, .33)), ((1.42, .52, .10), (.15, .19, .43), (.50, .36, .42), (.22, .20, .30)), ((.115, .175, .360), (.018, .034, .125), (.034, .058, .165), (.010, .020, .065)))); CIEL = .5 * (ZENITH + HORIZON); FOND = selon(.12, .12, .010)   # FOND : ce qui traîne partout, renvoi après renvoi
ton = lambda E: np.power(1 - np.exp(-1.35 * np.maximum(E, 0)), .4545) / .905
vrai = lambda c: np.power(np.clip(c, 0, 1), 2.2)   # d'une couleur d'écran à une part de lumière renvoyée


def hasard(i, j, k):
    """un nombre de 0 à 1 pour la case (i, j, k) du pays, toujours le même : deux images du même endroit s'accordent"""
    h = (np.asarray(i, np.int64) * 374761393 + np.asarray(j, np.int64) * 668265263 + np.asarray(k, np.int64) * 1442695041).astype(np.uint64) & np.uint64(0xffffffff); h = ((h ^ (h >> np.uint64(13))) * np.uint64(1274126177)) & np.uint64(0xffffffff); return ((h ^ (h >> np.uint64(16))) & np.uint64(0xffffffff)).astype(float) / 2 ** 32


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
        s.S.run(np.zeros((1, 3), "f4"), np.array([[0, 1, 0]], "f4"), query="OCCLUDED"); s.lampes, s.recu = [], None   # le premier appel range la scène ; ensuite, quatre fils à la fois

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

    def allumer(s, lampes):
        """les lampes allumées (grece_lanternes.py) : p leur place, couleur leur force, portee en mètres, vers : la direction où elles éclairent surtout, ou rien ; et ce que chaque triangle en reçoit en moyenne, pour le renvoyer"""
        s.lampes = lampes; h = np.random.default_rng(4); w = h.dirichlet([1, 1, 1], 6); m = s.T.mean(1); r = np.linalg.norm(s.T - m[:, None], axis=2).max(1); k = np.zeros(len(m), bool)
        for q in lampes: k |= np.linalg.norm(m - q["p"], axis=1) < q["portee"] + r
        k = np.flatnonzero(k); s.recu = np.zeros((len(m), 3), "f4")
        if len(k): s.recu[k] = s.feux(np.einsum("ij,kjl->kil", w, s.T[k]).reshape(-1, 3), np.repeat(s.N[k], 6, 0), 1, deux=True).reshape(-1, 6, 3).mean(1)
        s.recu /= np.maximum(s.recu.max(1, keepdims=True), 1); s.autour = cKDTree(np.array([q["p"] for q in lampes]))   # tout contre la flamme, un mur brûle : un rayon tombé là ferait une tache claire en face

    def feux(s, P, N, n=8, deux=False, flou=0., carre=None, boule=False):
        """ce que les lampes donnent en chaque point, avec les ombres : n rayons, de n endroits de son carré vers n endroits de la flamme ; deux : les deux côtés de chaque triangle comptent ; boule : une plante, qui en prend de partout"""
        E = np.zeros((len(P), 3))
        if not s.lampes or not len(P): return E
        A = cKDTree(P); large = flou if carre is None else np.linalg.norm(carre, axis=2).max()
        for q in s.lampes:
            i = np.array(A.query_ball_point(q["p"], q["portee"] + large), int)
            if not len(i): continue
            U, W = repere(N[i]) if flou else (0, 0); e = np.zeros(len(i))
            for j in range(n):
                x, y = (j * .7549) % 1, (j * .5698 + .5) % 1; Q = P[i] + (U * ((x - .5) * flou) + W * ((y - .5) * flou) if flou else carre[i, 0] + carre[i, 1] * x + carre[i, 2] * y if carre is not None else 0); a = j * 2.399963; D = q["p"] + q.get("taille", .05) * np.array([np.cos(a), .9 * np.sin(1.7 * a), np.sin(a)]) - Q; l = np.maximum(np.linalg.norm(D, axis=1), 1e-3); D /= l[:, None]; c = (N[i] * D).sum(1) if not boule else np.full(len(i), .5); m = np.sign(c) if deux else 1.; c = c * m
                f = np.maximum(c, 0) / (l * l + q.get("doux", .05)) * np.maximum(1 - (l / q["portee"]) ** 4, 0) ** 2 * (1 - q.get("chapeau", .6) * np.clip((-D[:, 1] - .1) * 1.4, 0, 1))   # son chapeau garde la lumière en bas
                if q.get("vers") is not None: f *= .45 + .55 * np.clip(.35 - (D @ q["vers"]) * 1.3, 0, 1)
                if q.get("vise") is not None: w = np.clip((-(D @ q["vise"]) - q["cone"] + .22) / .44, 0, 1); f *= w * w * (3 - 2 * w)
                if q.get("rond") is not None: o, r1, r2 = q["rond"]; f *= np.clip((r2 - np.hypot(Q[:, 0] - o[0], Q[:, 2] - o[1])) / (r2 - r1), 0, 1)
                k = np.flatnonzero(f > 1e-5); Q = Q[k] + (N[i[k]] * (m[k] if deux else 1.)[:, None] * .03 if deux else 0); e[k] += f[k] * s.libre(Q, D[k], l[k] - q.get("garde", .20))
            E[i] += (e / n)[:, None] * q["couleur"]
        return E

    def ambiant(s, P, N, n=32, renvoi=True):
        """le ciel, et ce que tout le reste renvoie ; près d'une lanterne, beaucoup plus de rayons : ce qui renvoie le plus est tout petit"""
        if s.recu is None: return s.hemisphere(P, N, n, renvoi)
        E = np.zeros((len(P), 3)); pres = s.autour.query(P, distance_upper_bound=13.)[0] < 13.
        for m, r in ((pres, max(60, 2 * n)), (~pres, n)): E[m] = s.hemisphere(P[m], N[m], r, renvoi) if m.any() else 0.
        return E

    def hemisphere(s, P, N, n, renvoi=True):
        """n rayons par point : le ciel, et ce que tout le reste renvoie (le soleil une fois, le ciel à peu près)"""
        T, B = repere(N); E = np.zeros((len(P), 3)); tour = 6.2832 * hasard(*np.floor(P * [32, 8, 32] + .5).T); co, si = np.cos(tour)[:, None], np.sin(tour)[:, None]; T, B = T * co + B * si, B * co - T * si   # chaque point tourne ses rayons : le bruit ne fait pas de bandes
        for a, h, b in fibonacci(n):
            D = (T * a + N * h + B * b).astype("f4"); r = s.S.run(np.ascontiguousarray(P, "f4"), D, output=1); q = r["primID"]; ciel = q < 0; y = np.maximum(D[:, 1], 0)[:, None]; L = np.where(ciel[:, None], HORIZON + (ZENITH - HORIZON) * np.sqrt(y), 0.)
            L[ciel & (D[:, 1] < 0)] = MER   # vers le bas, sans rien toucher : la mer
            k = np.flatnonzero(~ciel)
            if len(k):
                M = s.N[q[k]]; M = np.where(((M * D[k]).sum(1) > 0)[:, None], -M, M); j = np.maximum(M @ SOL, 0); X = P[k] + D[k] * r["tfar"][k][:, None] + M * .03; v = np.zeros(len(k)); m = np.flatnonzero(j > 0)
                if s.recu is not None: L[k] += s.C[q[k]] * s.recu[q[k]]   # ce qu'un mur éclairé par une lanterne renvoie en face
                if renvoi: v[m] = s.libre(X[m], np.broadcast_to(SOL.astype("f4"), (len(m), 3)))
                L[k] += s.C[q[k]] * (SOLEIL * (j * v)[:, None] + CIEL * (.55 + .25 * M[:, 1:2]) + FOND)
            E += L
        return E / n

    def clarte(s, P, N, n=32, soleil=6, large=.016, paquet=60000, separe=False, flou=0., carre=None):
        """la clarté reçue en chaque point, et la part du soleil ; separe : ce que donne le ciel, puis ce que donne le soleil"""
        def un(i): p, m, q = P[i:i + paquet], N[i:i + paquet], None if carre is None else carre[i:i + paquet]; v = s.soleil(p, m, soleil, large, flou, q); return s.ambiant(p, m, n), SOLEIL * (np.maximum(m @ SOL, 0) * v)[:, None] + s.feux(p, m, flou=flou, carre=q), v
        with ThreadPoolExecutor(4) as E: L = list(E.map(un, range(0, len(P), paquet)))
        a, b, v = (np.concatenate(q) for q in zip(*L)) if L else (np.zeros((0, 3)), np.zeros((0, 3)), np.zeros(0)); return (a, b) if separe else (a + b, v)
