"""Le petit col repeint, ses trois prés fermés : c'est là que vivent les vaches, les chevaux et les moutons (Kiki, 25/12 : « les vaches, il faut qu'on les voie forcément derrière les clôtures »). Vides ou non, leur clôture en fait tout le tour :
des piquets de châtaignier un peu de travers, deux lisses, une barrière du côté de la route. Les places viennent de vie_lieux.pres_clos(chercher=True) : de l'herbe libre, qu'on voit longtemps en roulant, à plus de 9 m de la route.
Un fichier à part : y toucher ne refait que les morceaux (col.py --morceaux=…), pas les sols."""
import numpy as np
import col_pays as J
from col_bati import BOIS, v3

CLOS = [[(6.8, 67.5), (18.2, 106.4), (44.2, 101.6), (32.7, 61.6)],           # la vallée de l'ouest, à droite, vers 370 m
        [(278.5, 46.4), (290.5, -12.3), (253.6, -18.3), (243.3, 40.4)],      # le fond de la vallée, au pied de la descente, vers 1850 m
        [(269.8, -90.5), (220.9, -99.3), (217.6, -63.8), (262.1, -59.7)]]    # derrière les frênes, à droite du départ. Quatre coins chacun : x, y du pays. Rien vers le sommet, qui reste nu


def sol(x, y):
    x, y = np.atleast_1d(x).astype(float), np.atleast_1d(y).astype(float); d, u, o = J.place(x, y); h = J.sol(x, y); k = d < 11.9; h[k] = J.haut(x[k], y[k], u[k], o[k]); return h
def plan():
    """pour chaque pré : ses poteaux (x, y, le pied, leur hauteur, leur rayon), ses lisses (deux points chacune), les deux bouts de sa barrière"""
    R = []
    for n, T in enumerate(CLOS):
        T = np.array(T, float); g = np.random.default_rng(40 + n); A, L, porte = [], [], None; cotes = list(zip(T, np.roll(T, -1, 0))); rue = min(range(len(T)), key=lambda k: J.arbre.query((cotes[k][0] + cotes[k][1]) / 2)[0])
        for k, (a, b) in enumerate(cotes):
            l = np.hypot(*(b - a)); u = (b - a) / l; bouts = [(0, l)] if k != rue else [(0, l * .62 - 1.7), (l * .62 + 1.7, l)]
            if k == rue: porte = (a + u * bouts[0][1], a + u * bouts[1][0])
            for i, (p, q) in enumerate(bouts):
                m = max(1, int(round((q - p) / 2.7))); P = a + u * np.linspace(p, q, m + 1)[:, None]; z = sol(*P.T); gond = [k == rue and (i, j) in ((0, m), (1, 0)) for j in range(m + 1)]
                A += [(*P[j], z[j], 1.34 if gond[j] else g.uniform(1.08, 1.20), .080 if gond[j] else .052) for j in range(m + 1) if k == rue or j < m]   # le poteau du coin n'est posé qu'une fois
                L += [(np.r_[P[j], z[j] + y + g.uniform(-.03, .03)], np.r_[P[j + 1], z[j + 1] + y + g.uniform(-.03, .03)]) for j in range(m) for y in (.50, .92)]
        R.append(dict(poteaux=A, lisses=L, porte=porte))
    return R


def brouter(T):
    """l'herbe des prés clos, telle que les bêtes la laissent : rase, sans fleurs, avec quelques touffes hautes qu'elles n'aiment pas. T : toutes les touffes du tour (col.touffes)"""
    m = np.zeros(len(T["x"]), bool)
    for P in CLOS:
        P = np.array(P, float); c = P.mean(0); n = np.ones(len(m), bool)
        for a, b in zip(P, np.roll(P, -1, 0)): u = (b - a) / np.hypot(*(b - a)); s = np.sign(u[0] * (c - a)[1] - u[1] * (c - a)[0]); n &= s * (u[0] * (T["y"] - a[1]) - u[1] * (T["x"] - a[0])) > .25
        m |= n
    g = np.random.default_rng(17); r, refus = g.random(len(m)), g.random(len(m)) < .06; fleur = T["k"] >= 3; ras = m & ~refus; garde = ~(ras & (fleur | (r < .30)))
    return {k: np.where(ras, v * dict(h=.40, w=.72)[k], v)[garde] if k in "hw" else v[garde] for k, v in T.items()}


def clotures(b, dans):
    """dans(x, y) : voit-on cet endroit du morceau ?"""
    for n, (T, P) in enumerate(zip(CLOS, plan())):
        if not dans(*np.mean(T, 0)): continue
        g = np.random.default_rng(80 + n)
        for x, y, z, h, r in P["poteaux"]: b.rep(x, y, z, g.uniform(0, 6.28)); b.tourne([(r, -.3), (r * .96, h - .04), (r * .55, h)], 5, o=(0, 0), bande="bois", t=BOIS * v3(.88, .86, .86) * g.normal(1, .07), lisse=True)
        b.rep()
        for p, q in P["lisses"]: b.tube([p, q], [.044, .040], 5, "bois", BOIS * g.normal(1, .07), False)
        p, q = P["porte"]; zp, zq = sol(*p)[0], sol(*q)[0]; f = lambda t, y: np.r_[p + (q - p) * t, zp + (zq - zp) * t + y]; clair = BOIS * v3(1.10, 1.08, 1.04)   # la barrière : cinq barreaux et une écharpe, entre deux gros poteaux
        for y in (.28, .50, .72, .94, 1.16): b.tube([f(.04, y), f(.96, y)], .030, 4, "bois", clair, False)
        for c, d in ((f(.05, .24), f(.05, 1.22)), (f(.95, .24), f(.95, 1.22)), (f(.05, .30), f(.95, 1.14))): b.tube([c, d], .034, 4, "bois", clair * .95, False)
