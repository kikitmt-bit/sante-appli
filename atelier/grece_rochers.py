"""Les rochers de l'île : au pied des falaises, entre la terre et la roche, et au bord de l'eau ; taillés à facettes, les gros devant, les petits autour."""
import numpy as np
from grece_formes import un
from grece_maisons import V
from grece_trace import demi

ROUGE, POUDRE, OCRE, GRIS, NOIR = V(.70, .345, .215), V(.60, .385, .29), V(.68, .47, .33), V(.56, .52, .47), V(.40, .34, .32)   # la falaise du port, ses blocs tombés au bord de la route (couverts de poussière), la terre cuite, la pierre des collines, la lave au bord de l'eau


def boule():
    """une sphère de 80 faces"""
    p = (1 + 5 ** .5) / 2; P = [un(np.array(q, float)) for q in ((-1, p, 0), (1, p, 0), (-1, -p, 0), (1, -p, 0), (0, -1, p), (0, 1, p), (0, -1, -p), (0, 1, -p), (p, 0, -1), (p, 0, 1), (-p, 0, -1), (-p, 0, 1))]; T = [(0, 11, 5), (0, 5, 1), (0, 1, 7), (0, 7, 10), (0, 10, 11), (1, 5, 9), (5, 11, 4), (11, 10, 2), (10, 7, 6), (7, 1, 8), (3, 9, 4), (3, 4, 2), (3, 2, 6), (3, 6, 8), (3, 8, 9), (4, 9, 5), (2, 4, 11), (6, 2, 10), (8, 6, 7), (9, 8, 1)]; vu = {}
    def milieu(a, b):
        k = min(a, b), max(a, b)
        if k not in vu: vu[k] = len(P); P.append(un(P[a] + P[b]))
        return vu[k]
    F = [t for a, b, c in T for m, n, o in ((milieu(a, b), milieu(b, c), milieu(c, a)),) for t in ((a, m, o), (b, n, m), (c, o, n), (m, n, o))]; return np.array(P), np.array(F)


BOULE = boule()
def couper(P, y=0.):
    """un triangle sans ce qui dépasse sous la hauteur y"""
    Q = []
    for i in range(3):
        a, b = P[i], P[(i + 1) % 3]
        if a[1] >= y: Q.append(a)
        if (a[1] >= y) != (b[1] >= y): Q.append(a + (b - a) * ((y - a[1]) / (b[1] - a[1])))
    return [np.array([Q[0], Q[i], Q[i + 1]]) for i in range(1, len(Q) - 1)]


def rocher(v, x, z, r, ton, g, enfoui=.32, eau=False, fin=0):
    """un rocher de rayon r, couché, des facettes nettes, le pied dans le sol ; eau : coupé à la surface de la mer, mouillé en bas"""
    S, F = BOULE; b = v.poser((x, z), (np.cos(a := g.uniform(0, 6.3)), np.sin(a))); b.rue_y = None; b.nu = True; b.fin = fin; P = S.copy()
    for _ in range(7): d = un(g.normal(0, 1, 3) * [1, .7, 1]); h = g.uniform(.58, .84); k = P @ d; P -= np.maximum(k - h, 0)[:, None] * d   # des coups de ciseau
    P = P * r * np.array([g.uniform(.95, 1.35), g.uniform(.62, .92), g.uniform(.80, 1.1)]) * (1 + .05 * g.normal(0, 1, (len(P), 1))); sol = max(float(v.sol([(x + a_ * r * .75, z + c_ * r * .75) for a_, c_ in ((0, 0), (1, 0), (-1, 0), (0, 1), (0, -1))]).min()), 0.); P[:, 1] += sol + r * (.62 - enfoui); C = ton * g.uniform(.90, 1.10); Q = b.poser(P); dehors = P[:, 1] > v.sol(Q[:, [0, 2]]) - .06
    for t in F:
        if not eau and not dehors[t].any(): continue   # tout entière dans la terre
        for q in couper(P[t], 0. if eau else -99.):
            n = np.cross(q[1] - q[0], q[2] - q[0]); l = np.linalg.norm(n)
            if l < 1e-5: continue
            c = np.array([C * (1.04 if n[1] / l > .5 else 1.) * ((.52 + .48 * np.clip((p[1] - .15) / .7, 0, 1)) if eau else 1.) for p in q]); b._tri(q, np.array([n / l] * 3), c)
    b.fin = 0; return b


def groupe(v, x, z, r, ton, g, libre, n=4, **o):
    """un gros rocher et ses petits, serrés à son pied"""
    L = [(x, z, r)]
    for _ in range(n): a = g.uniform(0, 6.3); q = r * g.uniform(.28, .62); d = r + q * g.uniform(.45, 1.1); L.append((x + d * np.cos(a), z + d * np.sin(a), q))
    for a, c, q in L:
        if libre(a, c, q) and (o.get("eau") or np.ptp(v.sol([(a, c), (a + q, c), (a - q, c), (a, c + q), (a, c - q)])) < 1.5 * q): rocher(v, a, c, q, ton, g, fin=0 if q > .55 else 1, **o)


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
        r = g.uniform(.7, 1.9); groupe(v, x + g.normal(0, .8), z + g.normal(0, .8), r, NOIR if g.random() < .6 else ROUGE * .82, g, lambda *_: True, g.integers(1, 5), enfoui=.55, eau=True)
