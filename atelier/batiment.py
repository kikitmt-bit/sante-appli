"""Les outils pour bâtir une maison : des murs percés, des toits, des poutres, des tuyaux, puis la lumière.
Une maison se dessine dans son propre repère, en mètres : le long de la façade (s), vers le haut (y), vers dehors (o). `Maison(origine, sens)` la pose dans le pays.
    surface   une face plate, coupée en cases pour recevoir les ombres ; trous : les portes et les fenêtres. motif : un dessin fin de motifs.py (planches, tuiles, vitres)
    boite, profil, tube, poutre   les petites pièces
    eclairer  la lumière du soleil, les ombres portées et l'ombre douce des recoins, calculées une fois pour toutes et rangées dans les couleurs
Rien de plus fin que 4 cm en volume : ce qui est plus fin va dans un motif, qui s'adoucit tout seul au loin."""
import numpy as np
import emballage, motifs, ouvrages
from relief import lisse

V3 = lambda *v: np.array(v, float)
S, Y, O = np.eye(3)   # le long de la façade, vers le haut, vers dehors


def couper(P, axe, a, garde):
    """un polygone convexe (n, 2) coupé par la droite axe = a ; garde : +1 pour ce qui est au-dessus, -1 au-dessous"""
    if not len(P): return P
    d = (P[:, axe] - a) * garde; Q = []
    for i in range(len(P)):
        j = (i + 1) % len(P)
        if d[i] >= -1e-9: Q.append(P[i])
        if (d[i] > 1e-9 and d[j] < -1e-9) or (d[i] < -1e-9 and d[j] > 1e-9): Q.append(P[i] + (P[j] - P[i]) * d[i] / (d[i] - d[j]))
    return np.array(Q).reshape(-1, 2)


def lignes(a, b, pas, de=0.):
    """les coupes entre a et b : tous les « pas » mètres, comptés depuis « de »"""
    return np.arange(np.ceil((a - de) / pas + 1e-6), (b - de) / pas - 1e-6) * pas + de


class Maison:
    def __init__(s, origine=(0, 0), sens=(1, 0)):
        s.o, s.e = np.array(origine, float), np.array(sens, float) / np.hypot(*sens); s.pleins, s.dessins, s.grilles, s.caches = [], [], [], []   # une face : coins (3, 3), normales (3, 3), couleurs (3, 3) [, uv (3, 2), trois tons (3, 3, 3)]

    def _tri(s, P, N, C, cache=False):
        s.pleins.append((np.asarray(P, float), np.asarray(N, float), np.broadcast_to(np.asarray(C, float), (3, 3))))
        if cache: s.caches.append(np.asarray(P, float))

    def surface(s, p, u, v, forme, couleur, trous=(), pas=.9, motif=None, cache=True, cale=(0, 0), grille=False, etire=False):
        """p : l'origine du dessin, u et v : ses deux directions (unités) ; la face regarde du côté u × v. forme : (largeur, hauteur) ou un polygone convexe. couleur : une, ou trois avec un motif ; etire : le motif couvre toute la face, une seule fois"""
        p, u, v = V3(*p), V3(*u), V3(*v); n = np.cross(u, v); n /= np.linalg.norm(n); F = np.array([(0, 0), (forme[0], 0), forme, (0, forme[1])], float) if np.ndim(forme) == 1 else np.array(forme, float)
        if (F[:, 0] * np.roll(F[:, 1], -1) - F[:, 1] * np.roll(F[:, 0], -1)).sum() < 0: F = F[::-1]
        (a, b), (c, d) = F.min(0), F.max(0); T = np.array(trous, float).reshape(-1, 4); sous = lambda pas_: [np.unique(np.round(np.r_[lo, hi, T[:, k], T[:, k + 2], lignes(lo, hi, pas_[k], cale[k]) if pas_ else []], 4)) for k, lo, hi in ((0, a, c), (1, b, d))]
        def cases(L):
            for x0, x1 in zip(L[0], L[0][1:]):
                for y0, y1 in zip(L[1], L[1][1:]):
                    m = ((x0 + x1) / 2, (y0 + y1) / 2)
                    if ((T[:, 0] < m[0]) & (m[0] < T[:, 2]) & (T[:, 1] < m[1]) & (m[1] < T[:, 3])).any(): continue
                    q = F
                    for axe, lim, g in ((0, x0, 1), (0, x1, -1), (1, y0, 1), (1, y1, -1)): q = couper(q, axe, lim, g)
                    if len(q) > 2: yield q, x0, y0
        M = motifs.MOTIFS[motif] if motif else None; tailles = None if M is None else (c - a, d - b) if etire else M[4:6]; cpas = (pas, pas) if M is None else tuple(t / max(1, np.ceil(t / pas)) for t in tailles); lieu = lambda q: p + q[:, :1] * u + q[:, 1:] * v
        for q, x0, y0 in cases(sous(cpas)):
            Q = lieu(q)
            if M is not None: case = np.floor((np.array([x0, y0]) + 1e-5 - cale) / tailles); uv = motifs.place(motif, (q - cale) / tailles - case)
            for i in range(1, len(q) - 1):
                k = [0, i, i + 1]
                if M is None: s._tri(Q[k], [n] * 3, couleur)
                else: (s.grilles if grille else s.dessins).append((Q[k], np.array([n] * 3), uv[k], np.repeat(np.array(couleur, float)[None], 3, 0)))
        if cache:
            for q, _, _ in cases(sous(None)):
                Q = lieu(q); s.caches += [Q[[0, i, i + 1]] for i in range(1, len(q) - 1)]

    def boite(s, a, b, couleur, sans="", cache=False, pas=1.2):
        """une boîte droite, d'un coin a à l'autre b ; sans : les faces qu'on ne voit jamais (s S : début et fin le long de la façade ; b h : bas et haut ; d f : derrière et devant)"""
        a, b = np.minimum(a, b).astype(float), np.maximum(a, b).astype(float); L, H, P = b - a; g = dict(pas=pas, cache=cache)
        if "f" not in sans: s.surface((a[0], a[1], b[2]), S, Y, (L, H), couleur, **g)
        if "d" not in sans: s.surface((b[0], a[1], a[2]), -S, Y, (L, H), couleur, **g)
        if "S" not in sans: s.surface((b[0], a[1], b[2]), -O, Y, (P, H), couleur, **g)
        if "s" not in sans: s.surface((a[0], a[1], a[2]), O, Y, (P, H), couleur, **g)
        if "h" not in sans: s.surface((a[0], b[1], b[2]), S, -O, (L, P), couleur, **g)
        if "b" not in sans: s.surface((a[0], a[1], a[2]), S, O, (L, P), couleur, **g)

    def boite_libre(s, p, u, l, h, ep, tons, motif="planches"):
        """un panneau debout, dans n'importe quelle direction : ses deux faces portent le motif, un chant clair dessus ; p : son coin du bas"""
        p, u = V3(*p), V3(*u); n = np.cross(u, Y); s.surface(p + n * ep / 2, u, Y, (l, h), tons, motif=motif, cache=False); s.surface(p + u * l - n * ep / 2, -u, Y, (l, h), tons, motif=motif, cache=False); s.poutre(p + Y * (h + .02), p + u * l + Y * (h + .02), ep + .04, .05, tons[2])

    def poutre(s, a, b, l, h, couleur, haut=Y, bouts=True, pas=1.2):
        """une pièce droite de a à b (le milieu de sa section), large de l, haute de h"""
        a, b = V3(*a), V3(*b); d = b - a; L = np.linalg.norm(d); d /= L; w = np.cross(d, haut if abs(d @ haut) < .999 else S); w /= np.linalg.norm(w); t = np.cross(w, d); s.profil([(-l / 2, -h / 2), (l / 2, -h / 2), (l / 2, h / 2), (-l / 2, h / 2)], a, w, t, b - a, couleur, bouts, pas=pas)

    def profil(s, forme, p, u, v, vers, couleur, bouts=True, lisse_=False, ferme=True, pas=1.2):
        """une forme plate (points dans le plan u, v, dans le sens inverse des aiguilles) étirée le long de « vers » ; lisse_ : arrondie, sans facettes"""
        F, p, u, v, vers = np.array(forme, float), V3(*p), V3(*u), V3(*v), V3(*vers); P = p + F[:, :1] * u + F[:, 1:] * v; sens = np.sign(np.cross(u, v) @ vers); n = len(P); m = max(1, int(np.ceil(np.linalg.norm(vers) / pas))); f = []
        for i in range(n if ferme else n - 1): e = P[(i + 1) % n] - P[i]; w = np.cross(e, vers) * sens; f.append(w / max(1e-9, np.linalg.norm(w)))
        for i in range(len(f)):
            j = (i + 1) % n; a, b = f[i], f[i]
            if lisse_: g = f[i - 1] if ferme or i else f[i]; k = f[(i + 1) % len(f)] if ferme or i + 1 < len(f) else f[i]; a, b = (f[i] + g) / np.linalg.norm(f[i] + g), (f[i] + k) / np.linalg.norm(f[i] + k)
            for q in range(m):
                d0, d1 = vers * q / m, vers * (q + 1) / m; Q = [P[i] + d0, P[j] + d0, P[j] + d1, P[i] + d1]; N = [a, b, b, a]; k = ((0, 1, 2), (0, 2, 3)) if sens > 0 else ((0, 2, 1), (0, 3, 2))
                for t in k: s._tri([Q[x] for x in t], [N[x] for x in t], couleur)
        if bouts and ferme:
            w = np.cross(u, v)
            for d, k in ((0 * vers, -1), (vers, 1)):
                for i in range(1, n - 1): s._tri(P[[0, i, i + 1] if k * sens > 0 else [0, i + 1, i]] + d, [w * k * sens] * 3, couleur)

    def tube(s, L, r, couleur, n=7):
        """un tuyau rond qui suit la ligne L, d'un seul tenant"""
        L = np.array(L, float); D = np.gradient(L, axis=0) if len(L) > 2 else np.repeat((L[1] - L[0])[None], 2, 0); A = []; w = None
        for d in D:
            d = d / np.linalg.norm(d); w = np.cross(d, S if abs(d[0]) < .9 else Y) if w is None else w - d * (w @ d); w = w / np.linalg.norm(w); A.append((w, np.cross(d, w)))
        t = np.arange(n + 1) * 2 * np.pi / n; N = np.array([np.cos(t)[:, None] * a + np.sin(t)[:, None] * b for a, b in A]); P = L[:, None] + N * np.broadcast_to(r, len(L))[:, None, None]
        for i in range(len(L) - 1):
            for j in range(n):
                for k in (((0, 0), (0, 1), (1, 1)), ((0, 0), (1, 1), (1, 0))): s._tri([P[i + a, j + b] for a, b in k], [N[i + a, j + b] for a, b in k], couleur)

    def tronc(s, L, R, tons, n=16, motif="ecorce", tours=2):
        """un tronc ou une grosse branche : arrondi, son écorce dessinée tout autour. L : des points, R : un rayon par point ; tours : combien de fois le motif fait le tour"""
        L, R = np.array(L, float), np.array(R, float); h = motifs.MOTIFS[motif][5]; d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(L, axis=0), axis=1))]; q = np.unique(np.r_[0, d[(d > 0) & (d < .8)], np.arange(h / 2, d[-1] - .1, h / 2), d[-1]]); C = np.stack([np.interp(q, d, L[:, k]) for k in range(3)], 1); r = np.interp(q, d, R); D = np.gradient(C, axis=0); w, A = None, []
        for v in D: v = v / np.linalg.norm(v); w = np.cross(v, S if abs(v[0]) < .9 else Y) if w is None else w - v * (w @ v); w = w / np.linalg.norm(w); A.append((w, np.cross(v, w)))
        t = np.arange(n + 1) * 2 * np.pi / n; N = np.array([np.cos(t)[:, None] * a + np.sin(t)[:, None] * b for a, b in A]); P = C[:, None] + N * r[:, None, None]; T = np.repeat(np.array(tons, float)[None], 3, 0)
        for i in range(len(q) - 1):
            v0 = np.floor(q[i] / h + 1e-6)
            for j in range(n):
                u0 = np.floor(j * tours / n + 1e-6); uv = lambda a, b: motifs.place(motif, np.array([(j + b) * tours / n - u0, q[i + a] / h - v0]))
                for k in (((0, 0), (0, 1), (1, 1)), ((0, 0), (1, 1), (1, 0))): s.dessins.append((np.array([P[i + a, j + b] for a, b in k]), np.array([N[i + a, j + b] for a, b in k]), np.array([uv(a, b) for a, b in k]), T))

    def nappe(s, P, couleurs, deux=False):
        """une grille de points (n, m, 3), arrondie ; couleurs : une par case (n - 1, m - 1, 3). deux : visible des deux côtés"""
        P = np.array(P, float); a, b = np.gradient(P, axis=0), np.gradient(P, axis=1); N = np.cross(a, b); N /= np.maximum(np.linalg.norm(N, axis=2, keepdims=True), 1e-9)
        for i in range(P.shape[0] - 1):
            for j in range(P.shape[1] - 1):
                for k in (((0, 0), (1, 0), (1, 1)), ((0, 0), (1, 1), (0, 1))): s._tri([P[i + a, j + b] for a, b in k], [N[i + a, j + b] for a, b in k], couleurs[i][j])
                if deux:
                    for k in (((0, 0), (1, 1), (1, 0)), ((0, 0), (0, 1), (1, 1))): s._tri([P[i + a, j + b] - N[i + a, j + b] * .01 for a, b in k], [-N[i + a, j + b] for a, b in k], couleurs[i][j])

    def eclairer(s, soleil=ouvrages.SOLEIL, sol=0.):
        """-> trois paquets de triangles, dans le pays : pleins, dessinés, grilles ; la lumière est dans les couleurs"""
        L = V3(s.e @ soleil[[0, 2]], soleil[1], np.array([-s.e[1], s.e[0]]) @ soleil[[0, 2]]); C = np.array(s.caches + [np.array(t, float) for t in (((-60, sol, -60), (0, sol, 160), (160, sol, -60)),)]); sorties = []
        for F in (s.pleins, s.dessins, s.grilles):
            if not F: sorties.append(None); continue
            P, N = np.array([f[0] for f in F]), np.array([f[1] for f in F]); m = P.mean(1, keepdims=True); K = np.round(np.concatenate([P, N], 2).reshape(-1, 6) * 200).astype(np.int64); _, u, w = np.unique(K, axis=0, return_index=True, return_inverse=True)
            d = m - P; Q, M = (P + d * np.clip(.18 / np.maximum(np.linalg.norm(d, axis=2, keepdims=True), 1e-6), .04, .6)).reshape(-1, 3)[u], N.reshape(-1, 3)[u]; lum = lumiere(Q, M, L, C)[w.ravel()].reshape(-1, 3, 3)
            A = {"P": s.poser(P)}
            if F is s.pleins: A["C"] = np.clip(np.array([f[2] for f in F]) / 255 * lum, 0, 1)
            else: A["uv"] = np.array([f[2] for f in F]); A["C"] = np.clip(np.array([f[3] for f in F]) / 255 * lum[:, :, None], 0, 1)
            sorties.append(A)
        return sorties

    def poser(s, P): return np.stack([s.o[0] + s.e[0] * P[..., 0] - s.e[1] * P[..., 2], P[..., 1], s.o[1] + s.e[1] * P[..., 0] + s.e[0] * P[..., 2]], -1)


OMBRE, PLEIN, REBOND = V3(.62, .66, .77), V3(1.05, 1.01, .92), V3(.70, .67, .66)   # les mêmes que les ponts et les bornes (ouvrages.eclairer) ; REBOND : ce que le sol renvoie sous un toit
def lumiere(P, N, L, C, portee=2.4, n=26):
    """par point : le soleil s'il n'est pas caché, et l'ombre douce des recoins (le ciel caché à moins de « portee » mètres)"""
    k = np.asarray(lisse(-.15, .75, N @ L)); h = np.arange(n); r, a = np.sqrt((h + .5) / n), h * 2.39996; D = np.c_[r * np.cos(a), r * np.sin(a), np.sqrt(1 - (h + .5) / n)]
    t = np.where(np.abs(N[:, 1:2]) < .9, Y, S); u = np.cross(t, N); u /= np.linalg.norm(u, axis=1, keepdims=True); w = np.cross(N, u); P0 = P + N * .03; ferme = np.zeros(len(P)); bas, haut = C.min(1), C.max(1)
    _, case = np.unique(np.floor(P0 / 2.).astype(int), axis=0, return_inverse=True); o = np.argsort(case.ravel(), kind="stable")
    for i in np.split(o, np.flatnonzero(np.diff(case.ravel()[o])) + 1):   # case par case de 2 m : seuls les murs voisins comptent
        q = ((bas < P0[i].max(0) + portee) & (haut > P0[i].min(0) - portee)).all(1); R = u[i, None] * D[:, :1] + w[i, None] * D[:, 1:2] + N[i, None] * D[:, 2:]
        ferme[i] = np.clip(1 - toucher(np.repeat(P0[i], n, 0), R.reshape(-1, 3), C[q]).reshape(-1, n) / portee, 0, 1).mean(1) if q.any() else 0
    vu = np.zeros(len(P)); i = np.flatnonzero(k > 0); x = np.cross(L, Y); x /= np.linalg.norm(x); y = np.cross(L, x)
    for a, b in ((.6, .6), (-.6, .6), (.6, -.6), (-.6, -.6), (0, 0)): d = L + (x * a + y * b) * .035; vu[i] += (toucher(P0[i], d[None] / np.linalg.norm(d), C) > 60) / 5
    bas = np.clip(-N[:, 1:2], 0, 1); k = (k * vu)[:, None]; return (OMBRE * (1 - bas) + REBOND * bas) * (1 - k) * (1 - .62 * ferme[:, None]) + PLEIN * k * (1 - .28 * ferme[:, None])


vec = lambda a, b: np.stack([a[..., 1] * b[..., 2] - a[..., 2] * b[..., 1], a[..., 2] * b[..., 0] - a[..., 0] * b[..., 2], a[..., 0] * b[..., 1] - a[..., 1] * b[..., 0]], -1)
sca = lambda a, b: a[..., 0] * b[..., 0] + a[..., 1] * b[..., 1] + a[..., 2] * b[..., 2]
def toucher(P, D, C, lot=8000):
    """la distance du premier triangle de C sur chaque rayon (P, D ; un seul D : le même pour tous) ; 1e3 : rien"""
    a, e, f = (v.astype("f4") for v in (C[:, 0], C[:, 1] - C[:, 0], C[:, 2] - C[:, 0])); L = []
    for i in range(0, len(P), lot):
        p, d = P[i:i + lot, None].astype("f4"), (D if len(D) == 1 else D[i:i + lot])[:, None].astype("f4"); q = vec(d, f[None]); det = sca(q, e); inv = 1 / np.where(np.abs(det) < 1e-7, 1e-7, det); t = p - a; u = sca(t, q) * inv; r = vec(t, e[None]); v = sca(d, r) * inv; l = sca(f, r) * inv
        L.append(np.where((np.abs(det) > 1e-7) & (u > -1e-4) & (v > -1e-4) & (u + v < 1.0001) & (l > .01), l, 1e3).min(1))
    return np.concatenate(L) if L else np.zeros(0)


def souder(A):
    """des coins {nom: (n, 3, …)} -> des sommets partagés et leurs numéros"""
    B = {k: v.reshape(len(v) * 3, -1) for k, v in A.items()}; q = np.concatenate([np.round(v * (1000 if k == "position" else 4096) if v.dtype.kind == "f" else v).astype(np.int64) for k, v in B.items()], 1); _, u, w = np.unique(q, axis=0, return_index=True, return_inverse=True); return {k: v[u] for k, v in B.items()}, w.ravel()


def emballer(paquet, sorties, pres=lambda x, z: np.ones(len(x), bool), portee=np.inf):
    """les maisons dans le paquet du niveau : les pleins, leurs arêtes lissées, les faces dessinées, les grilles ; portee : au-delà, elles ne sont plus dessinées"""
    o = emballage.octets; pleins, dessins, grilles = ([s[k] for s in sorties if s[k] is not None] for k in range(3)); T, C = np.concatenate([s["P"] for s in pleins]), np.concatenate([s["C"] for s in pleins]); compte = {}
    A, I = souder({"position": T, "pigment": np.concatenate([o(C * 255), np.full((*C.shape[:2], 1), 255, "u1")], 2)}); compte["pleins"] = paquet.maille("troncs", -1, A, I, portee)[0]; Ta, Ca = [T], [C.mean(1)]
    for nom, L, ordre in (("dessins", dessins, -1), ("grilles", grilles, 21)):
        if not L: continue
        P, U, K = (np.concatenate([s[k] for s in L]) for k in ("P", "uv", "C")); A, I = souder({"position": P, "uv": U, "tonA": o(K[:, :, 0] * 255), "tonB": o(K[:, :, 1] * 255), "tonC": o(K[:, :, 2] * 255)}); compte[nom] = paquet.maille(nom, ordre, A, I, portee)[0]
        if nom == "dessins": Ta.append(P); Ca.append(K[:, :, 1].mean(1))
    A, I = emballage.aretes(np.concatenate(Ta), np.concatenate(Ca), pres); petite = np.linalg.norm(A["aB"][::4] - A["position"][::4], axis=1) < .28; compte["arêtes"] = 0
    for k, d in ((~petite, 80), (petite, 34)):   # une arête de moins de 28 cm : lissée de près seulement
        if k.any(): B, J = {n: v.reshape(len(k), 4, -1)[k].reshape(-1, *v.shape[1:]) for n, v in A.items()}, np.arange(k.sum())[:, None] * 4; compte["arêtes"] += paquet.maille("lisseAretes", 21, B, np.concatenate([J + [0, 1, 2], J + [2, 1, 3]]), portee=d)[0]
    return compte
