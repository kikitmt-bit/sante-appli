"""Où une bête peut se poser sur l'île : écrit coureur/vie-lieux-grece.gz, vie-lieux-grece-soir.gz et vie-lieux-grece-nuit.gz, dans le format de vie_lieux.py.   python atelier/grece_vie.py   (~1 min ; à refaire quand le décor change)
Cinq rencontres, parmi celles que Kiki a validées (25/12), rares et chacune chez elle : un chat sur un muret, près des maisons ; de petits oiseaux sur un parapet ; des moineaux sur une place ;
des papillons au-dessus des fleurs du bord de la route ; des hirondelles au-dessus du vide, là où aucun clocher ne monte. Tout est lu dans le décor fabriqué (niveau-grece/) ; ce qui se voit de la route est calculé par lancer de rayons."""
import gzip, json, struct, sys, time
from pathlib import Path
import numpy as np
from scipy import ndimage
from scipy.spatial import cKDTree
import emballage, grece_camera
from grece_camera import un

ICI = Path(__file__).resolve().parent.parent; NIVEAU, BOUT = ICI / "niveau-grece", 8
TYPES = {"Float32Array": "f4", "Int8Array": "i1", "Int16Array": "i2", "Uint8Array": "u1", "Uint16Array": "u2", "Uint32Array": "u4"}
RELIEFS = []; SOLS, MURS = {"sol", "dalles", "quai", "roche", "pays", "paysRoche"}, {"blanc", "dessins", "troncs", "barques"}
SOLEIL = {"grece": un(np.array([-.727, .515, .454])), **{f"grece-{h}": un(np.array([-.848 * np.cos(a), np.sin(a), .530 * np.cos(a)])) for h, a in (("soir", np.radians(9.)), ("nuit", np.radians(17.)))}}   # comme grece_lumiere.py


def lire(f):
    b = gzip.decompress(f.read_bytes()); n, = struct.unpack("<I", b[:4]); d = (4 + n + 7) // 8 * 8
    f = lambda q: np.frombuffer(b, TYPES[q["@"]], q["n"], d + q["o"]) if isinstance(q, dict) and "@" in q else {k: f(v) for k, v in q.items()} if isinstance(q, dict) else [f(v) for v in q] if isinstance(q, list) else q
    return f(json.loads(b[4:4 + n]))


def decor():
    """tout ce qui se dessine de près : les triangles du sol, ceux de ce qui est bâti ; les feuillages (x, y, z, rayon), les fleurs (x, y, z), le milieu des triangles blancs"""
    S, M, F, L, B = [], [], [], [], []
    for f in sorted(NIVEAU.glob("monde*.gz"), key=lambda f: (len(f.name), f.name)):   # monde.gz d'abord : le morceau 0
        T = lire(f); RELIEFS.append(T["relief"].astype("f4") * .004 - 3)
        for m in T["mailles"]:
            P = m["a"]["position"][0].reshape(-1, 3)
            if m["matiere"] == "feuilles": F.append(np.c_[P, np.abs(m["a"]["offset"][0].reshape(-1, 2)).max(1)]); continue
            if m["matiere"] == "touffes": c = m["a"]["aC"][0].reshape(-1, 3)[::4, 2]; L.append(P[::4][(c >= 8) & (c != 15)]); continue
            if m["matiere"] not in SOLS | MURS or np.median(m["carreaux"].reshape(-1, 7)[:, 6]) < 0: continue   # la version simple d'une maison : seulement au loin
            (S if m["matiere"] in SOLS else M).append(P[m["i"].reshape(-1, 3)])
            if m["matiere"] == "blanc": B.append(M[-1].mean(1))
    return (np.unique(np.concatenate(q), axis=0) for q in (S, M, F, L, B))


def terrain(x, z):
    """la hauteur du sol que le jeu connaît (hauteur, route.js) : une grille d'un mètre par morceau de décor ; on lit celui dont ce point est le plus au milieu"""
    F = json.loads((NIVEAU / "circuit.json").read_text(encoding="utf-8"))["morceaux"]["fenetres"]; n = int(len(RELIEFS[0]) ** .5); H, M = np.full(len(x), np.nan), np.full(len(x), -1.)
    for (x0, z0), G in zip(F, RELIEFS):
        u, v = x - x0, z - z0; m = np.minimum(np.minimum(u, n - 1 - u), np.minimum(v, n - 1 - v)); g = m > np.maximum(M, 1); H[g] = ndimage.map_coordinates(G.reshape(n, n), [v[g], u[g]], order=1); M = np.where(g, m, M)
    return H


def scene(T):
    from embreex import rtcore_scene
    from embreex.mesh_construction import TriangleMesh
    S = rtcore_scene.EmbreeScene(); TriangleMesh(S, np.ascontiguousarray(T, "f4")); S.run(np.zeros((1, 3), "f4"), np.array([[0, 1, 0]], "f4"), query="OCCLUDED"); return S


def dessus(S, x, z):
    """la hauteur de ce qui est tout en haut, à ces endroits"""
    o = np.c_[x, np.full(len(x), 900.), z].astype("f4"); d = S.run(o, np.broadcast_to(np.array([0, -1, 0], "f4"), o.shape), query="DISTANCE"); return np.where(d > 1e4, -99., 900. - d)


def murets(M, S, sol, loin):
    """les dessus plats de 24 à 90 cm de large, d'où l'on voit venir : un point tous les 1,4 m, au milieu -> x, y, z, largeur"""
    N = np.cross(M[:, 1] - M[:, 0], M[:, 2] - M[:, 0]); l = np.linalg.norm(N, axis=1); T = M[(np.abs(N[:, 1]) > .985 * l) & (l > 1e-4)]; B = np.stack([np.linalg.norm(T[:, a] - T[:, b], axis=1) for a, b in ((0, 1), (1, 2), (2, 0))], 1); l = np.linalg.norm(np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]), axis=1) / B.max(1); g = (l > .20) & (l < .9) & (B.max(1) > .7); P = []
    for t, e, b in zip(T[g], l[g], B[g]):
        a = np.argmax(b); p, q, r = t[a], t[(a + 1) % 3], t[(a + 2) % 3]; k = max(1, int(b[a] // 1.4)); w = (np.arange(k) + .5) / k; v = (r - p) - (q - p) * ((r - p) @ (q - p)) / b[a] ** 2; P += [np.r_[p + (q - p) * x + v * .5, e] for x in w]
    P = np.array(P); P = P[(loin(P[:, [0, 2]]) > 2.6) & (loin(P[:, [0, 2]]) < 42)]; h = P[:, 1] - sol(P[:, 0], P[:, 2]); u = np.arange(12) * np.pi / 6; O = np.c_[np.cos(u), np.sin(u)]; tout = lambda r: np.stack([dessus(S, P[:, 0] + r * a, P[:, 2] + r * b) for a, b in O], 1) - P[:, 1:2]
    pres_, autour = tout(.10), tout(.75); g = (h > .38) & (np.abs(dessus(S, P[:, 0], P[:, 2]) - P[:, 1]) < .03) & (np.abs(pres_).max(1) < .05) & ((autour < -.3).sum(1) >= 4) & ((autour > .35).sum(1) <= 3); return P[g]   # rien au-dessus ; plat sous les pattes ; le vide d'un côté au moins ; pas dans un recoin


def vue(cam, S, P, n):
    """de chaque bout de route, ce qui se voit nettement dans l'image du jeu -> (places, bouts), des oui ou non"""
    V = np.zeros((len(P), n), bool)
    for b in range(n):
        for e in (1.5, 4., 6.5):
            m = max(b * BOUT + e - 5.4, 0.); o = cam.place(m, 0., 2.95); f = un(cam.place(cam.avancer(m, 11.), 0., .9) - o); d = un(np.cross(f, [0, 1., 0])); h = np.cross(d, f); v = P - o; w = v @ f; i = np.flatnonzero((w > 3) & (w < 240) & ~V[:, b]); i = i[(np.abs(v[i] @ d) < 1.22 * w[i]) & (np.abs(v[i] @ h) < .68 * w[i])]
            if len(i): l = np.linalg.norm(v[i], axis=1); V[i, b] |= S.run(np.broadcast_to(o.astype("f4"), (len(i), 3)).copy(), (v[i] / l[:, None]).astype("f4"), query="DISTANCE") > l - .12 - .004 * l
    return V


def envol(cam, S, P, M):
    """un petit oiseau qu'on dérange s'envole en nous tournant le dos (poseur, vie.js) : rien sur son chemin pendant trente mètres, d'où qu'on arrive -> oui ou non"""
    ok = np.ones(len(P), bool)
    for e in (-15., -10., -5.):
        O = np.stack([cam.place(max(m + e, 0.), 0.) for m in M]); a = np.arctan2(P[:, 0] - O[:, 0], P[:, 2] - O[:, 2])
        for t in np.linspace(-.8, .8, 7):
            q, d = P + [0, .25, 0], np.c_[np.sin(a + t), a * 0, np.cos(a + t)]
            for l, h in ((6., 1.1), (6., 1.7), (20., 0.)): v = d * l + [0, h, 0]; n = np.linalg.norm(v, axis=1); ok &= S.run(q.astype("f4"), (v / n[:, None]).astype("f4"), query="DISTANCE") > n; q = q + v
    return ok


def espacer(P, ordre, espace, combien):
    """des places prises dans cet ordre, jamais à moins de tant l'une de l'autre"""
    A, pris = cKDTree(P[:, [0, 2]]), np.zeros(len(P), bool); non = np.zeros(len(P), bool)
    for i in ordre:
        if non[i]: continue
        pris[i] = True; non[A.query_ball_point(P[i, [0, 2]], espace)] = True
        if pris.sum() >= combien: break
    return np.flatnonzero(pris)


def principal():
    t = time.time(); dire = lambda *a: print(f"{time.time() - t:5.1f} s ", *a, flush=True); Ts, M, F, L, W = decor(); X, Z, Y, H = np.frombuffer((NIVEAU / "route.bin").read_bytes(), "<f4").reshape(10, -1)[:4].astype(float); n = len(X); nb = -(-n // BOUT); fin = json.loads((NIVEAU / "circuit.json").read_text(encoding="utf-8"))["arrivee"]
    cam = grece_camera.Camera((X, Z, Y, H)); S, Sol = scene(np.r_[Ts, M]), scene(Ts); route = cKDTree(np.c_[X, Z][:fin + 20]); loin = lambda q: route.query(q)[0]; sol = lambda x, z: dessus(Sol, x, z); feuilles = cKDTree(F[:, [0, 2]]); g = np.random.default_rng(19); dire(len(Ts), "triangles de sol,", len(M), "de murs,", len(L), "touffes de fleurs")
    # les murets : loin des feuillages (un chat n'est pas dans un bougainvillier)
    A = murets(M, S, sol, loin); A = A[[not any(abs(F[j, 1] - p[1]) < F[j, 3] + .5 and np.hypot(F[j, 0] - p[0], F[j, 2] - p[2]) < F[j, 3] * .6 + .45 for j in feuilles.query_ball_point(p[[0, 2]], 4.)) for p in A]]; A = A[espacer(A, g.permutation(len(A)), 1.3, 9999)]; A[:, 3] = np.where(A[:, 1] - sol(A[:, 0], A[:, 2]) < 2.6, A[:, 3], np.minimum(A[:, 3], .13)); dire(len(A), "dessus de murets")   # un chat veut 14 cm de large (chat, vie.js) : pas de chat sur un toit
    # le sol libre : on y marche ; un mètre par case
    x0, z0, x1, z1 = int(X.min()) - 60, int(Z.min()) - 60, int(X.max()) + 60, int(Z.max()) + 60; w, h = (x1 - x0) // 2 * 2, (z1 - z0) // 2 * 2; x, z = (q.ravel() for q in np.meshgrid(x0 + .5 + np.arange(w), z0 + .5 + np.arange(h))); d = loin(np.c_[x, z]); i = np.flatnonzero(d < 60); haut, bas = np.full(w * h, -99.), np.full(w * h, -99.)
    haut[i], bas[i] = dessus(S, x[i], z[i]), sol(x[i], z[i]); G = bas.reshape(h, w); gz, gx = np.gradient(G); plat = np.hypot(gx, gz) < .22; libre = (np.abs(haut - terrain(x, z)) < .04).reshape(h, w) & plat & (G > 1);   # rien de posé, et le jeu y connaît la hauteur du sol, au doigt près
    touffu = np.unique(np.floor(F[F[:, 3] > .3][:, [0, 2]] - [x0, z0]).astype(int), axis=0); touffu = touffu[(touffu >= 0).all(1) & (touffu < [w, h]).all(1)]; libre[touffu[:, 1], touffu[:, 0]] = False
    large = ndimage.distance_transform_edt(libre); d = d.reshape(h, w); libre &= d > 4.2; j, k = np.nonzero(libre & (d > 5) & (d < 16) & (large >= 1.8)); C = np.c_[k + .5 + x0, G[j, k], j + .5 + z0, np.minimum(large[j, k], 2.2)]; C = C[espacer(C, g.permutation(len(C)), 4., 9999)]; dire(len(C), "coins de place")
    # les fleurs, à portée de regard : trois mètres et demi à six et demi
    q = loin(L[:, [0, 2]]); B = L[(q > 3.5) & (q < 6.4)]; B = np.c_[B, np.full(len(B), .9)]; B = B[espacer(B, g.permutation(len(B)), 6., 9999)]
    # le vide : vingt-trois mètres autour, rien ne monte à moins de quatre mètres sous la route
    V = []; u = np.linspace(0, 2 * np.pi, 24, endpoint=False)
    for m in range(1330, fin - 40, 14):
        for e in (30., 36., 42.):
            p = cam.place(m, e); r, a = np.meshgrid(np.arange(0, 24, 2.), u); q = dessus(S, (p[0] + r * np.cos(a)).ravel(), (p[2] + r * np.sin(a)).ravel()).max(); f = np.hypot(F[:, 0] - p[0], F[:, 2] - p[2]) < 23; q = max(q, (F[f, 1] + F[f, 3] * 1.6).max(initial=-99.))
            if q < Y[m] - 4. and loin(p[None, [0, 2]])[0] > 26: V.append([p[0], Y[m] - 3., p[2], 3.0]); break
    V = np.array(V); dire(len(B), "coins de fleurs,", len(V), "morceaux de ciel au-dessus du vide")
    LIEUX = {"pres": np.r_[C, B, V], "perchoirs": A}; leve = {"pres": np.r_[np.full(len(C) + len(B), .3), np.full(len(V), 5.)], "perchoirs": np.full(len(A), .22)}; r = F[:, 3:4] * .6; carte = lambda d: np.concatenate([np.stack([F[:, :3] + r * (d * a + [0, b, 0]) for a, b in t], 1) for t in (((-1, -1), (1, -1), (1, 1)), ((-1, -1), (1, 1), (-1, 1)))]); Touffu = scene(np.r_[Ts, M, carte(np.array([1., 0, 0])), carte(np.array([0, 0, 1.]))])   # les feuillages cachent aussi : deux panneaux croisés chacun
    a_ = lambda P, h: P[:, :3] + np.outer(np.broadcast_to(h, len(P)), [0, 1., 0]); Vu = {"pres": vue(cam, Touffu, a_(LIEUX["pres"], leve["pres"]), nb), "perchoirs": vue(cam, Touffu, a_(A, .07), nb) & vue(cam, Touffu, a_(A, .34), nb)}; dire("vu de la route")   # un chat se voit en entier : des pattes aux oreilles
    P = LIEUX["perchoirs"]; v = Vu["perchoirs"]; milieu = np.minimum(np.arange(nb) * BOUT + 4, n - 1); D = np.hypot(P[:, 0, None] - X[milieu], P[:, 2, None] - Z[milieu]); net = np.where(v, D, 1e9).min(1); chat = (v.sum(1) >= 3) & (net > 12) & (net < 34) & (loin(P[:, [0, 2]]) >= 6); dire(chat.sum(), "murets à chat, un tous les", round(fin / max(chat.sum(), 1)), "m ; par bout de 500 m :", np.bincount((route.query(P[chat][:, [0, 2]])[1] // 500).astype(int), minlength=9).tolist())
    W = W[W[:, 1] - sol(W[:, 0], W[:, 2]) > 2.4]; maisons = np.array([len(q) >= 60 for q in cKDTree(W[:, [0, 2]]).query_ball_point(np.c_[X[milieu], Z[milieu]], 40.)]); dire("des maisons aux mètres", [(int(a[0]) * BOUT, int(a[-1]) * BOUT + BOUT) for a in np.split(np.flatnonzero(maisons), np.flatnonzero(np.diff(np.flatnonzero(maisons)) > 1) + 1)])
    for nom, vers in SOLEIL.items():
        Q = emballage.Paquet(); R = {}; dm = lambda a: Q.tableau(np.round(np.asarray(a), 1).astype("f4"))
        for k, P in LIEUX.items():
            v = Vu[k]; g_ = v.sum(1) >= 2; P, v, e = P[g_], v[g_], leve[k][g_]; q, m = route.query(P[:, [0, 2]]); cote = np.sign((P[:, 0] - X[m]) * np.cos(H[m]) + (P[:, 2] - Z[m]) * np.sin(H[m])); o = np.argsort(m); P, v, e, q, m = P[o], v[o], e[o], (q * cote)[o], m[o]
            a = np.c_[P[:, 0], P[:, 1] + e, P[:, 2]].astype("f4"); jour = S.run(a, np.broadcast_to(vers.astype("f4"), a.shape).copy(), query="DISTANCE") > 1e4
            R[k] = dict(n=len(P), x=dm(P[:, 0]), y=Q.tableau(np.round(P[:, 1], 2).astype("f4")), z=dm(P[:, 2]), l=Q.tableau(np.clip(np.round(P[:, 3] * (100 if k == "perchoirs" else 10)), 0, 255).astype("u1")), o=Q.tableau(np.where(jour, 0, 15).astype("u1")), d=dm(q), m=Q.tableau(m.astype("u2")), b=Q.tableau(envol(cam, S, P[:, :3], m).astype("u1")), c=Q.tableau(np.zeros(len(P), "u1")), v=Q.tableau(np.packbits(v, axis=1, bitorder="little").ravel()))
        for k in ("eau", "troncs"): R[k] = dict(n=0)
        l2 = libre[::2, ::2] & libre[1::2, ::2] & libre[::2, 1::2] & libre[1::2, 1::2]; carte = lambda c, pas: dict(x0=x0, z0=z0, pas=pas, w=c.shape[1], h=c.shape[0], bits=Q.tableau(np.packbits(c.ravel(), bitorder="little")))
        o = Q.ecrire(ICI / "coureur" / f"vie-lieux-{nom}.gz", lieux=R, libre=carte(l2, 2), large=carte(np.zeros((8, 8), bool), 4), bout=BOUT, long=n, maisons=Q.tableau(np.packbits(maisons, bitorder="little")), clos=[]); dire(nom, {k: r["n"] for k, r in R.items()}, o // 1024, "Ko")


if __name__ == "__main__": principal()
