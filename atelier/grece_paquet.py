"""Ranger le décor de l'île pour le jeu : comme emballage.py (des carreaux de 32 m), avec ce qui se voit de chaque bout de route, calculé par lancer de rayons (les collines et les maisons cachent ce qui est derrière),
et deux finesses pour ce qui est bâti : la fine près de nous, la simple au loin."""
from concurrent.futures import ThreadPoolExecutor
import numpy as np
import emballage, grece_camera, grece_lumiere, grece_nappe, grece_peinture, trace, visibilite
from emballage import octets
from grece_trace import FENETRES, bruit, paquets
from relief import lisse
import relief

SOLS = {"sol", "roche", "pays", "paysRoche", "quai", "dalles", "lisseRoute", "touffes"}   # le reste est bâti
AJOURES = {"grilles", "ailes", "drapeau", "reflet"}   # on voit au travers, ou ça bouge
PRES = 96.   # jusqu'où la version fine se dessine ; au-delà, la simple
melange = lambda i, j: (np.floor(i).astype(np.int64) + 4096) * 16384 + np.floor(j).astype(np.int64) + 4096


class Paquet(emballage.Paquet):
    def __init__(s, R, k): super().__init__(); s.R, s.k, s.compte, s.lots, s.faces, s.bouquets, s.portees = R, k, {}, {}, {}, {}, {}   # faces : les triangles de chaque maille, et leur carreau ; bouquets : les cartes des plantes ; portees : le milieu de chaque carreau, et les distances entre lesquelles il se dessine

    def maille(s, matiere, ordre, A, I, portee=np.inf, case=None, finesse=0, lod=False, **plus):
        """case : pour chaque triangle, un point (x, z) qui dit son carreau (une maison reste entière) ; finesse : 1, dessinée de près seulement ; 2, au loin seulement ; lod : la distance se compte du milieu du carreau, le même pour les deux versions"""
        A = {k: np.asarray(v) if np.asarray(v).dtype.kind in "iu" else np.asarray(v, "f4") for k, v in A.items()}; I = np.asarray(I, np.int64).reshape(-1, 3); P = A["position"]
        if not len(I): return 0, 0
        c = np.floor((P[I][:, :, [0, 2]].mean(1) if case is None else np.asarray(case)) / 32).astype(np.int64) + 2048; r = np.zeros(len(I), np.int64)
        for b in range(12): r |= ((c[:, 0] >> b & 1) << 2 * b) | ((c[:, 1] >> b & 1) << 2 * b + 1)
        o = np.argsort(r, kind="stable"); I, r, c = I[o], r[o], c[o]; _, pre, r = np.unique(r, return_index=True, return_inverse=True); cases = (c[pre] - 2048 + .5) * 32; v, I = np.unique((r[:, None] * len(P) + I).ravel(), return_inverse=True); q, v = v // len(P), v % len(P); A = {k: a[v] for k, a in A.items()}; P = A["position"]; B, E = [], []
        bouts = np.r_[np.searchsorted(q, np.arange(r.max() + 1)), len(q)]; tri = np.r_[np.searchsorted(r, np.arange(r.max() + 1)), len(r)]; h = np.random.default_rng(3); sols = s.R.hauteur(*cases.T) + 3. if lod else None
        for k in range(r.max() + 1):
            p = P[bouts[k]:bouts[k + 1]]; p = np.r_[p, A["aB"][bouts[k]:bouts[k + 1]]] if "aB" in A else p; m = (p.min(0) + p.max(0)) / 2 if not lod else np.array([cases[k, 0], sols[k], cases[k, 1]]); B.append([*m, np.sqrt(((p - m) ** 2).sum(1).max()) + (1.2 if matiere == "touffes" else 0), tri[k] * 3, (tri[k + 1] - tri[k]) * 3, portee])
            t = P[I.reshape(-1, 3)[tri[k]:tri[k + 1]]]; aire = np.linalg.norm(np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]), axis=1) + 1e-6; j = np.r_[h.choice(len(t), 20, p=aire / aire.sum()), h.integers(0, len(t), 5)]; w = h.dirichlet([1, 1, 1], len(j)); g = np.r_[np.einsum("ij,ijk->ik", w, t[j]), p[[p[:, 1].argmax()]], p[h.integers(0, len(p), 6)]]; E.append(g[h.permutation(32)])   # surtout sur ses grandes faces : un grand mur nu ne doit pas être oublié
        if "aB" not in A and matiere != "touffes": s.faces[len(s.mailles)] = P[I.reshape(-1, 3)], r
        p = float(portee); bas, haut = (-p % 1000 if p < 0 else 0.), (np.inf if -1000 < p < 0 else -p // 1000 if p < 0 else p - 1e5 if 1e5 < p < 1e6 else p); s.lots[len(s.mailles)] = np.array(E, "f4"), cases, finesse, bas, haut
        b = np.array(B, float); s.portees[len(s.mailles)] = np.c_[b[:, :3], np.full(len(b), bas - 1e3 * (bas == 0)), haut + (b[:, 3] + 2.1 if 0 <= p < 1e5 or p >= 1e6 else 0 * b[:, 3])]   # comme listerBloc (code/monde/grece.js)
        s.boites[len(s.mailles)] = None
        s.mailles.append({"matiere": matiere, "ordre": ordre, "a": s.attributs(A), "i": s.tableau(I.astype("u2" if len(P) < 65536 else "u4")), "carreaux": s.tableau(np.array(B, "f4").ravel()), **plus}); n = len(I) // 3; s.compte[matiere] = s.compte.get(matiere, 0) + n; return n, len(P)

    def pres(s, P):
        """la distance de ces points (n, 2) à ce qu'on roule dans ce morceau"""
        if not hasattr(s, "chemin"):
            from grece import ROULES
            from scipy.spatial import cKDTree
            X, Z, _ = s.R.chemin; u = s.R.voie.place(X, Z)[1]; a, b = ROULES[s.k]; k = (u >= a - 30) & (u <= b + 30); s.chemin = cKDTree(np.c_[X[k], Z[k]])
        return s.chemin.query(P)[0]

    def regards(s, scene, route, roule, brume=3400.):
        """pour chaque carreau, un bit par bout de route de 8 m : le voit-on ? D'abord les rayons tirés dans l'image du jeu (grece_camera.py) : ce qu'ils touchent se voit, avec tout ce qui partage sa case (ses traits, ses fenêtres, sa version simple ; l'herbe, avec son sol).
        Puis, pour le tout petit, des rayons de la caméra vers 32 points de chaque carreau ; pour une plante, vers 16 points de sa carte, tournée vers la caméra. Rien ne cache à travers les feuilles. Tout ce qui est à moins de 30 m reste, 16 pour une plante"""
        cam = grece_camera.Camera(route); n = len(cam.X); nb = -(-n // visibilite.BOUT); ici = np.flatnonzero(roule[np.minimum(np.arange(0, n, 8) + 4, n - 1)]); part = [0, 0]
        cle = lambda k: melange(s.lots[k][1][:, 0] / 32, s.lots[k][1][:, 1] / 32) * 2 + (s.mailles[k]["matiere"] in SOLS); toutes = np.unique(np.concatenate([cle(k) for k in s.lots])); L = sorted(s.faces)
        T, qui = np.concatenate([s.faces[k][0] for k in L]), np.concatenate([np.searchsorted(toutes, cle(k))[s.faces[k][1]] for k in L]); mur, perce = (np.concatenate([np.full(len(s.faces[k][0]), s.mailles[k]["matiere"] in M) for k in L]) for M in ({"blanc"}, AJOURES)); debut = np.cumsum([0, *(len(s.portees[k]) for k in L)]); lot = np.concatenate([a + s.faces[k][1] for a, k in zip(debut, L)])
        vu = cam.bouts(grece_camera.Corps(T, mur, perce, lot, np.concatenate([s.portees[k] for k in L])), qui, len(toutes), ici)
        places = [(b * 8 + d, c, e) for d, c, e in ((1., 0, 2.9), (5., -1.4, 3.2), (9., 1.4, 2.6)) for b in [ici]]; yeux = [np.array([cam.place(m, c, e) for m in M], "f4") for M, c, e in places]
        def un(k):
            E, cases, fin, bas, haut = s.lots[k]; m, p = E.shape[:2]; V = np.zeros((m, len(ici)), bool); C = E.mean(1); r = np.linalg.norm(E - C[:, None], axis=2).max(1)
            V |= vu[np.searchsorted(toutes, cle(k))]
            for O in yeux:
                d = np.linalg.norm(C[:, None] - O[None], axis=2); V |= d - r[:, None] < min(30, p * 2); i, j = np.nonzero(~V & (d - r[:, None] < np.minimum(brume, np.broadcast_to(haut, m) + 34)[:, None]) & (d + r[:, None] > bas - 34))
                for q in range(0, p, 4):   # quatre points à la fois ; dès qu'un point se voit, le carreau se voit
                    k2 = ~V[i, j]; i, j = i[k2], j[k2]
                    if not len(i): break
                    touche = np.zeros(len(i), bool)
                    for w in range(q, q + 4): v = E[i, w] + [0, .12, 0] - O[j]; l = np.linalg.norm(v, axis=1); g = np.flatnonzero(~touche); touche[g] = scene.socle.S.run(O[j[g]], (v[g] / l[g, None]).astype("f4"), query="DISTANCE") > l[g] - np.maximum(.35, .006 * l[g])
                    V[i[touche], j[touche]] = True
            return k, V
        def plantes(k):
            C, S, haut, biais, ray = s.bouquets[k]; n, p = S.shape[:2]; V = np.zeros((n, len(ici)), bool)
            for O in yeux:
                d = np.linalg.norm(C[:, None] - O[None], axis=2) - ray[:, None]; V |= d < 16; i, j = np.nonzero(~V & (d < haut[:, None] + 34)); v = C[i] - O[j]; x = np.c_[-v[:, 2], np.zeros(len(i)), v[:, 0]] / np.maximum(np.hypot(v[:, 0], v[:, 2]), .1)[:, None]
                for q in range(0, p, 4):
                    k2 = ~V[i, j]; i, j, x = i[k2], j[k2], x[k2]
                    if not len(i): break
                    touche = np.zeros(len(i), bool)
                    for w in range(q, q + 4): v = C[i] + x * S[i, w, :1] + [0, 1, 0] * S[i, w, 1:] - O[j]; l = np.linalg.norm(v, axis=1); g = np.flatnonzero(~touche); touche[g] = scene.socle.S.run(O[j[g]], (v[g] / l[g, None]).astype("f4"), query="DISTANCE") > l[g] - np.maximum(np.maximum(.35, biais[i[g]] + .1), .006 * l[g])   # biais : une plante se dessine un peu devant sa place
                    V[i[touche], j[touche]] = True
            W = V.copy(); q = np.flatnonzero(np.diff(ici) == 1); W[:, q] |= V[:, q + 1]; W[:, q + 1] |= V[:, q]   # une plante arrive un bout de route trop tôt et part un bout trop tard, jamais l'inverse
            return k, W
        with ThreadPoolExecutor(4) as E:
            for k, V in [*E.map(un, s.lots), *E.map(plantes, s.bouquets)]:
                T = np.zeros((len(V), nb), bool); T[:, ici] = V; v, t = V.sum(), V.size; s.mailles[k]["vue"] = s.tableau(np.packbits(T, axis=1, bitorder="little").ravel()); part[0] += v; part[1] += t
        s.compte["vu"] = f"{part[0] / max(part[1], 1):.0%}"


def decouverts(scene, p, q, dehors, ton):
    """les bouts de bord qu'aucun mur ne cache : le jeu tire ce trait devant le sol (matieres.js) ; sous un muret, ou juste derrière lui, il passerait au travers, en pointillés"""
    n = len(p); t = np.arange(5)[None, :, None] / 4; C = p[:, None] + (q - p)[:, None] * t; a, b = C[:, :-1].reshape(-1, 3), C[:, 1:].reshape(-1, 3); m = (a + b) / 2; d = np.repeat(dehors, 4, 0); S = scene.socle
    r = S.S.run((m + d * .02 + [0, .03, 0]).astype("f4"), np.broadcast_to(np.array([0, 1, 0], "f4"), m.shape), output=1); k = r["primID"]; dessous = (k >= scene.sol) & (S.N[k, 1] > 0) & (r["tfar"] < 12)   # le dos d'un dessus : on est dans le mur, pas sous une arche
    e = -d * [1, 0, 1]; e /= np.maximum(np.linalg.norm(e, axis=1, keepdims=True), 1e-9); r = S.S.run((m + [0, .25, 0]).astype("f4"), e.astype("f4"), output=1); cache = (dessous | ((r["primID"] >= scene.sol) & (r["tfar"] < 1.6))).reshape(n, 4); v = np.repeat(cache.any(1), 4) & ~cache.ravel(); w = ~cache.any(1); T = np.repeat(ton, 4, 0)
    return np.r_[p[w], a[v]], np.r_[q[w], b[v]], np.r_[dehors[w], d[v]], np.r_[ton[w], T[v]]


def sol(R, paquet, scene, P, h, T, x0, z0):
    """la nappe : ce qui se roule, le sol, la roche ; dans la fenêtre peinte, puis au-delà"""
    S = np.c_[P[:, 0], h, P[:, 1]]; n = np.cross(S[T[:, 1]] - S[T[:, 0]], S[T[:, 2]] - S[T[:, 0]])[:, 1]; T = np.where((n < 0)[:, None], T[:, ::-1], T); c = P[T].mean(1); c1 = relief.COTE; D = ((P[:, 0] > x0 + 1) & (P[:, 0] < x0 + c1 - 1) & (P[:, 1] > z0 + 1) & (P[:, 1] < z0 + c1 - 1))[T].all(1)
    fc, fp = paquets(R.roule, *c.T), paquets(R.roule, *P.T); route = fc < 0; K = np.zeros(len(T), int); K[route] = grece_nappe.sorte(R, *c[route].T); tour = grece_nappe.pave(R, *c.T, fc); K[tour] = grece_nappe.RUELLE; route |= tour; N = np.zeros_like(S); m = np.cross(S[T[:, 1]] - S[T[:, 0]], S[T[:, 2]] - S[T[:, 0]]); [np.add.at(N, T[:, i], m) for i in range(3)]; N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9)
    raide = np.hypot(N[:, 0], N[:, 2]) / np.maximum(N[:, 1], .05); g3 = np.hypot(*grece_peinture.raideur(R, *P.T, 3.)); r = grece_peinture.roche(R, *P.T, np.minimum(raide, 1.3 * g3), fp);   # la pente sur six mètres compte aussi : le petit talus d'une route n'est pas une falaise
    roche = (r[T].max(1) > .28) & ~route; i = np.flatnonzero(D & ~route & ((raide[T].max(1) > .4) | roche)); roche[i] = False; q = np.clip(np.ceil(np.linalg.norm(P[T[i]] - P[np.roll(T[i], 1, 1)], axis=2).max(1)), 1, 8).astype(int)   # dans la fenêtre peinte, c'est l'image qui dit où est la roche : un triangle en porte s'il y en a un peu quelque part dedans, tous les mètres
    for n_ in np.unique(q): W = np.array([(a, b, n_ - a - b) for a in range(n_ + 1) for b in range(n_ + 1 - a)]) / n_; j = i[q == n_]; p = np.einsum("wk,tkd->twd", W, P[T[j]]); m = p.reshape(-1, 2); roche[j] = (grece_peinture.roche(R, *m.T, np.minimum(np.hypot(*grece_peinture.raideur(R, *m.T)), 1.3 * np.hypot(*grece_peinture.raideur(R, *m.T, 3.))), paquets(R.roule, *m.T)).reshape(p.shape[:2]) > .06).any(1)
    vus = np.unique(T[roche]); L = np.ones((len(P), 3)); L[vus] = grece_lumiere.ton(scene.clarte(S[vus] + N[vus] * .35, N[vus], 40, 6)[0]); aR = octets(np.c_[np.clip(L / 1.3, 0, 1), r] * 255)
    port = c[:, 0] + .35 * np.clip(c[:, 1], -400, 400) < -262; q = R.couche(P[:, 0], P[:, 1], h); import grece_ciel as G
    gx, gz = grece_peinture.raideur(R, *c.T, 3.); n = len(P); quatre = [np.c_[(P[:, 0] + s * P[:, 1]) / 256, np.where(b, G.PART + .004 + (1 - G.PART - .008) * np.clip(q / G.HAUT_P, 0, 1), (G.PART - .004) * np.clip(q / G.HAUT_C, 0, 1) + .001)] for s in (1, -1) for b in (False, True)]; S2, C2, R2 = np.tile(S, (4, 1)), np.concatenate(quatre), np.tile(aR, (4, 1)); T2 = T + n * (port + 2 * (gx * gz > 0))[:, None]   # chaque sommet quatre fois : dans la pile de la caldeira ou celle du port, et l'image qui suit la pente dans un sens ou dans l'autre
    ton = lambda c, n, a=1 / 3: octets(np.c_[np.tile(c, (n, 1)), np.full(n, a)] * 255); terre = ton(grece_peinture.SOL, 4 * n, 1 / 6)   # un sixième : la terre et son dessin de brins et de cailloux ; un tiers : ce qui se roule, le grain du goudron
    _, car = np.unique(np.floor(c / 32).astype(int) @ [4096, 1], return_inverse=True); pente = raide[T].max(1) > .16; bosse = (np.bincount(car, pente) > 0)[car]
    for dedans, sol_, roche_, ordre in ((D, "sol", "roche", 1), (~D, "pays", "paysRoche", 3)):
        A = {"position": S, "aSoleil": terre[:n]} if dedans is D else {"position": S}; B = {"position": S2, "aRoche": R2, "aCouche": C2, **({"aSoleil": terre} if dedans is D else {})}; Q = sol_[0].upper() + sol_[1:]; M = roche_[0].upper() + roche_[1:]; k = dedans & ~roche & (~route if dedans is D else True)
        paquet.maille(sol_, ordre, A, T[k & bosse][:, ::-1], crete="crete" + Q); paquet.maille(sol_, ordre, A, T[k & ~bosse][:, ::-1]); paquet.maille(roche_, ordre, B, T2[dedans & roche][:, ::-1], crete="crete" + M)   # les crêtes comptent sur ce sens-là
    for s, mat in ((grece_nappe.QUAI, "quai"), (grece_nappe.ROUTE, "sol"), (grece_nappe.RUELLE, "dalles"), (grece_nappe.TERRE, "sol")): paquet.maille(mat, 1, {"position": S, "aSoleil": ton(grece_peinture.ROULE[s], n, 1 / 6 if s == grece_nappe.TERRE else 1 / 3)}, T[D & (K == s)][:, ::-1])
    I, J, U, Q = [], [], [], []   # le bord de ce qui se roule, lissé
    for s in range(1, 5):
        t = T[D & (K == s)]
        if not len(t): continue
        a = np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]); o = np.concatenate([t[:, 2], t[:, 0], t[:, 1]]); g = np.sort(a, 1); _, i, m = np.unique(g[:, 0].astype(np.int64) * n + g[:, 1], return_index=True, return_counts=True); i = i[m == 1]; a, o = a[i], o[i]; g = ((np.abs(fp[a]).max(1) < .08) | (np.abs(fp[a] - .9).max(1) < .08)) & (R.arbre.query(P[a].mean(1))[0] < 142) & (R.eau(*P[a].mean(1).T) > .3); a, o = a[g], o[g]
        p, q, k = S[a[:, 0]], S[a[:, 1]], S[o]; d = (q - p) / np.linalg.norm(q - p, axis=1, keepdims=True); v = k - p; v = d * (v * d).sum(1)[:, None] - v; I.append(p); J.append(q); U.append(v / np.linalg.norm(v, axis=1, keepdims=True)); Q.append(np.tile(np.r_[grece_peinture.ROULE[s] * 255, 85], (len(p), 2, 1)))
    if I: paquet.maille("lisseRoute", 20, *emballage.liseres(*decouverts(scene, *(np.concatenate(v) for v in (I, J, U, Q)))), portee=140)
