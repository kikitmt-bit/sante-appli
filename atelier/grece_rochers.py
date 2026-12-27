"""Les rochers de l'île : au pied des falaises, dans les champs et au bord de l'eau, un gros et ses petits autour.
Chacun est un bloc taillé : un dessus, des flancs, des épaules, les arêtes usées ; ses faces sont dans l'ombre, au milieu ou au soleil, et portent un dessin de pierre fendue (« roche » de grece_motifs.py)."""
import numpy as np
from scipy.spatial import ConvexHull, HalfspaceIntersection, cKDTree
import motifs
from grece_formes import un
from grece_lumiere import SOL
from grece_maisons import T3
from grece_trace import demi
from relief import lisse

# trois tons par pierre, à l'ombre, au milieu, au soleil : la falaise du port, ses blocs tombés au bord de la route (couverts de poussière), la terre cuite, la pierre des collines, la lave au bord de l'eau
ROUGE, POUDRE = T3((.31, .155, .125), (.53, .275, .19), (.74, .45, .32)), T3((.37, .215, .17), (.60, .37, .275), (.81, .57, .43)); OCRE, GRIS, NOIR = T3((.42, .275, .21), (.67, .465, .335), (.87, .66, .485)), T3((.325, .295, .285), (.545, .495, .44), (.765, .705, .61)), T3((.20, .175, .175), (.365, .32, .305), (.57, .51, .465))
VERS = un(np.array([*un(SOL[[0, 2]] * 1.), 0])[[0, 2, 1]] * .55 + [0, .80, 0])   # d'où vient la lumière du dessin : le côté du soleil, d'en haut ; de face, un rocher en plein soleil n'aurait plus de relief


def polyedre(N, H):
    """un bloc convexe d'après ses faces planes -> les coins de chacune, dans l'ordre (rien : elle a disparu)"""
    P = HalfspaceIntersection(np.c_[N, -H], np.zeros(3)).intersections; F = []
    for n, h in zip(N, H):
        p = np.unique(np.round(P[np.abs(P @ n - h) < 1e-7], 7), axis=0); c = p.mean(0) if len(p) else 0; u = un(np.cross(n, [.31, .87, .38])); w = np.cross(n, u); F.append(p[np.argsort(np.arctan2((p - c) @ w, (p - c) @ u))] if len(p) > 2 else None)
    return F


def tailler(g, r, fond, usure):
    """un rocher de rayon r, son pied à la hauteur 0, « fond » de plus sous la terre -> ses faces : la normale, les coins, une arête usée ?"""
    sens = lambda a, b: [np.cos(a) * np.cos(b), np.sin(b), np.sin(a) * np.cos(b)]; plat = g.uniform(.60, .80); a0 = g.uniform(0, 6.283); n = int(g.integers(5, 8)); N, H = [un(np.array([g.normal(0, .16), 1, g.normal(0, .16)]))], [plat]
    for i in range(n): N.append(sens(a0 + (i + g.uniform(-.24, .24)) * 6.283 / n, np.radians(g.uniform(2, 26)))); H.append(g.uniform(.80, 1.02))
    for i in range(int(g.integers(3, 6))): b = np.radians(g.uniform(38, 62)); N.append(sens(a0 + (i + .5 + g.uniform(-.3, .3)) * 6.283 / 4.6, b)); H.append(g.uniform(.70, .86) * (plat * np.sin(b) + np.cos(b)))
    N, H = np.array([*N, [0, -1., 0]]), np.array([*H, fond / r]); m = len(N) - 1; F = polyedre(N, H); X, Y = [], []
    for i in range(m if usure else 0):   # une petite face en biais sur chaque arête franche
        for j in range(i + 1, m):
            c = [] if F[i] is None or F[j] is None or N[i] @ N[j] > .88 else [p for p in F[i] if np.abs(F[j] - p).max(1).min() < 1e-5]
            if len(c) > 1: X.append(un(N[i] + N[j])); Y.append(np.mean([p @ X[-1] for p in c]) - usure * g.uniform(.6, 1.5))
    M, K = (np.r_[N, X], np.r_[H, Y]) if X else (N, H); s = np.array([1.25, 1, g.uniform(.78, 1.)]); return [(un(M[i] / s), p * s * r, i > m) for i, p in enumerate(polyedre(M, K)) if p is not None and i != m]


def tons(T, t): t = np.asarray(t, float)[..., None]; return np.where(t < .5, T[0] + (T[1] - T[0]) * np.clip(t * 2, 0, 1), T[1] + (T[2] - T[1]) * np.clip(t * 2 - 1, 0, 1.2))


def coucher(u):
    """la rotation qui amène la verticale sur u, par le plus court"""
    a, b, c = np.cross([0, 1., 0], u); K = np.array([[0, -c, b], [c, 0, -a], [-b, a, 0]]); return np.eye(3) + K + K @ K / (1 + u[1])


def rocher(v, x, z, r, T, eau=False, fin=0):
    """un rocher de rayon r, de trois tons T ; sa forme ne dépend que de sa place ; sur une pente, il se couche aux trois quarts avec le terrain (resté droit, son pied descendait en longue pointe) ; eau : posé dans la mer, coupé à sa surface et mouillé en bas ; fin : un petit, dessiné de près seulement"""
    g = np.random.default_rng([int(abs(x) * 100), int(abs(z) * 100)]); b = v.poser((x, z), (1, 0)); b.rue_y = None; b.nu = b.roche = True; b.fin = fin; h = v.sol([(x + a * r, z + c * r) for a, c in ((0, 0), (1, 0), (-1, 0), (0, 1), (0, -1))]); y0 = 0. if eau else float(h.mean()) - .08 * r; fond = .02 * r if eau else .30 * r + .75 * float(np.ptp(h))
    F = tailler(g, r, fond, 0 if fin else .045); haut = max(q[:, 1].max() for _, q, _ in F); a = g.uniform(0, 6.283); R = np.array([[np.cos(a), 0, np.sin(a)], [0, 1, 0], [-np.sin(a), 0, np.cos(a)]]); f = g.uniform(.94, 1.06); _, _, l_, h_, lm, hm = motifs.MOTIFS["roche"]
    if not eau: q = np.array([h[2] - h[1], h[4] - h[3]]) * .375 / r; R = coucher(un(np.array([q[0], 1., q[1]]))) @ R
    for n, q, use in F:
        n, q = R @ n, q @ R.T + [0, y0, 0]; c = q.mean(0); Q = np.r_[[c], q]; sol = np.zeros(len(Q)) if eau else v.sol(b.poser(Q)[:, [0, 2]]); dos = float(lisse(.30, -.15, n @ SOL)); t = min(np.clip(.5 + 1.2 * (float(n @ VERS) - .42) + g.normal(0, .04), .70 * dos, 1) + .10 * dos * (n[1] - .3) + .15 * use * (n[1] > .1), 1.05)   # dos : à l'abri du soleil, c'est déjà la lumière calculée qui l'assombrit ; peinte sombre en plus, la face devenait noire
        t = t + (.09 if abs(n[1]) < .9 else .03) * (Q[:, 1] - c[1]) / max(np.ptp(q[:, 1]), .001) * 2; pied = (.50 + .50 * np.clip((Q[:, 1] - .10) / .6, 0, 1) if eau else .70 + .30 * np.clip((Q[:, 1] - sol) / (.42 * haut), 0, 1))[:, None, None]; pied = 1 - (1 - pied) * (1 - .4 * dos)   # un peu plus clair vers le haut ; le pied s'assombrit
        K = np.clip(np.stack([tons(T, t - (.10 if use else .34)), tons(T, t), tons(T, t + (.06 if use else .24))], 1) * f * pied, 0, 1); u = un(np.cross([0, 1., 0], n)) if abs(n[1]) < .95 else np.array([1., 0, 0]); A = np.c_[(Q - c) @ u, (Q - c) @ np.cross(n, u)]; d = A.min(0), A.max(0) - A.min(0); k = max(1, *(d[1] / [lm * .98, hm * .98])); U = (1 - d[1] / k / [lm, hm]) * g.random(2) + (A - d[0]) / k / [lm, hm]; U[:, 0] = 1 - U[:, 0] if g.random() < .5 else U[:, 0]
        for i in range(1, len(Q)):
            j = i % len(q) + 1; I = [0, i, j] if np.cross(Q[i] - c, Q[j] - c) @ n > 0 else [0, j, i]
            if (Q[I, 1] < sol[I] - .06).all() or np.linalg.norm(np.cross(Q[i] - c, Q[j] - c)) < 1e-5: continue   # tout entière dans la terre
            b.fins.setdefault("dessins", {})[len(b.dessins)] = fin; b.dessins.append((Q[I], np.array([n] * 3), motifs.place("roche", U[I]), K[I]))
    b.fin = 0; return b


def contour(v, b):
    """la place que prend au sol ce qui sort de la terre -> les bords de son contour, ses coins, son milieu, son rayon ; rien : tout est enterré"""
    P = np.concatenate([np.zeros((0, 3))] + [b.tri(q)[0].reshape(-1, 3) for q in ("pleins", "dessins") if getattr(b, q)] + [c.coins()[0].reshape(-1, 3) for c in b.cartes]); P = P[P[:, 1] > v.sol(P[:, [0, 2]]) - .10][:, [0, 2]] if len(P) else P[:, [0, 2]]
    if len(P) < 3 or np.linalg.svd(P - P.mean(0), compute_uv=False)[1] < .02: return None
    h = ConvexHull(P); P = P[h.vertices]; m = P.mean(0); return h.equations, P, m, float(np.linalg.norm(P - m, axis=1).max())


def commun(P, E):
    """la part d'un contour P qui tombe dans celui dont voici les bords E"""
    aire = lambda Q: abs(float(Q[:, 0] @ np.roll(Q[:, 1], -1) - Q[:, 1] @ np.roll(Q[:, 0], -1))); Q = P
    for e in E:
        d = Q @ e[:2] + e[2]; R = [q for i in range(len(Q)) for j in [(i + 1) % len(Q)] for q in ([Q[i]] if d[i] <= 0 else []) + ([Q[i] + (Q[j] - Q[i]) * d[i] / (d[i] - d[j])] if d[i] * d[j] < 0 else [])]
        if len(R) < 3: return 0.
        Q = np.array(R)
    return aire(Q) / aire(P)


def ranger(v):
    """une fois tout planté : une pierre presque avalée par une plus grosse s'en va (il n'en sortait qu'un coin), et rien ne pousse dans un rocher, une ruche ou un vieux moulin (des bouts de feuilles en sortaient) -> combien de pierres, de plantes, de touffes"""
    J, n = v.jardin, len(v.L); L = [(b, contour(v, b)) for b in v.L if getattr(b, "nu", False)]; R = sorted((q for q in L if getattr(q[0], "roche", False) and q[1]), key=lambda q: -q[1][3]); A = cKDTree([k[2] for _, k in R]); parti = {id(b) for b, k in L if k is None and getattr(b, "roche", False)}
    for i, (b, k) in enumerate(R):   # de la plus grosse à la plus petite
        if sum(commun(k[1], R[j][1][0]) for j in A.query_ball_point(k[2], k[3] + R[0][1][3]) if j < i and id(R[j][0]) not in parti) > .55: parti.add(id(b))
    v.L = [b for b in v.L if id(b) not in parti]; K = [k for b, k in L if k and id(b) not in parti]
    def dedans(P):
        q = np.zeros(len(P), bool); A = cKDTree(P)
        for E, _, m, r in K: i = np.array(A.query_ball_point(m, r + .05), int); q[i] |= (P[i] @ E[:, :2].T + E[:, 2] < .03).all(1)
        return q
    k = np.flatnonzero(dedans(np.array([q[1:4:2] for q in J.K], float))); J.oter(set(k.tolist())); t = dedans(np.array([q[0:3:2] for q in J.touffe], float)); J.touffe = [q for q, e in zip(J.touffe, t) if not e]; return n - len(v.L), len(k), int(t.sum())


def groupe(v, x, z, r, ton, g, libre, n=4, **o):
    """un gros rocher et ses petits, serrés à son pied"""
    L = [(x, z, r)]
    for _ in range(n): a = g.uniform(0, 6.3); q = r * g.uniform(.28, .62); d = r + q * g.uniform(.45, 1.1); L.append((x + d * np.cos(a), z + d * np.sin(a), q))
    for a, c, q in L:
        if libre(a, c, q) and (o.get("eau") or np.ptp(v.sol([(a, c), (a + q, c), (a - q, c), (a, c + q), (a, c - q)])) < 1.5 * q): rocher(v, a, c, q, ton, fin=0 if q > .55 else 1, **o)


def batir(v):
    from grece_village import emprise
    g = np.random.default_rng(53); R = v.R; roule = lambda x, z, q: float(R.roule(np.array([x]), np.array([z]))[0]) > q * 1.3 + .7; loin = lambda x, z, q: float(bati([x], [z])[0]) > q * 1.25 + .25 and roule(x, z, q); bati = emprise(v, -640, -460, 2800, 880, True)
    u = 186.
    while u < 652:   # au pied de la falaise rouge
        r = g.uniform(.45, 1.15); d = demi(u) + g.uniform(1.0, 2.6) + r * 1.2; groupe(v, *v.point(u, d), r, POUDRE, g, loin, g.integers(2, 6)); u += g.uniform(6, 17)
    for a, b, c, pas, ton in ((700, 890, -1, 26, OCRE), (890, 1112, 1, 30, GRIS), (1112, 1300, -1, 34, GRIS), (2670, 3090, -1, 40, GRIS), (3100, 3700, -1, 30, GRIS), (3700, 4030, -1, 19, GRIS), (3440, 3720, 1, 32, GRIS)):   # dans les champs, au bord des murets
        u = a + 6.
        while u < b: r = g.uniform(.35, .95); groupe(v, *v.point(u, c * (demi(u) + g.uniform(1.6, 6.5) + r)), r, ton, g, loin, g.integers(1, 4)); u += pas * g.uniform(.5, 1.5)
    P = R.rive.P[:, :2]; s = np.r_[0, np.cumsum(np.hypot(*np.diff(P, axis=0).T))]; q = np.arange(0, s[-1], 5.); L = np.stack([np.interp(q, s, P[:, i]) for i in (0, 1)], 1); d = R.arbre.query(L)[0]   # au bord de l'eau, là où la route passe près
    for (x, z), k in zip(L, d):
        if k > 78 or g.random() < .52 or float(R.voie.place(np.array([x]), np.array([z]))[1][0]) < 200: continue
        r = g.uniform(.7, 1.9); groupe(v, x + g.normal(0, .8), z + g.normal(0, .8), r, NOIR if g.random() < .6 else ROUGE, g, lambda *_: True, g.integers(1, 5), eau=True)
