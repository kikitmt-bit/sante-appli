"""Le parcours japonais, les lieux : ce qui est posé, où, dans quel ordre. Les emplacements ont été réglés sur la maquette et sur les points de vue (PLAN-JAPON.md) ; les formes sont dans japon_bati.py."""
from functools import lru_cache
import numpy as np
import japon_pays as J, japon_bati as B, japon_moments as O, japon_the as TH
from japon_pays import AR, BASE, HPO, L1, L2, LA, MONTE, N, PN, PO, R, RA, SO, SV, TU, VI, VT, liss

CAP = lambda u: float(np.arctan2(*J.TA[int(np.clip(u, 0, N - 1))][::-1]))
TOITS = [B.BRUN, B.ROUILLE, B.ARDOISE, B.BRUN * 1.04, B.ARDOISE * .92, B.ROUILLE * .94]


def terrain(x, y):
    """la vraie hauteur du sol, la bande de 12 m au bord de la route comprise"""
    x, y = np.asarray(x, float), np.asarray(y, float); d, u, o = J.place(x, y); z = J.sol(x, y).copy(); k = d < 11.9; z[k] = J.bande(u[k], o[k]); return z


@lru_cache(None)
def maisons():
    """toutes les maisons du pays : dict(x, y, h, cap, l, p, niveaux, couleur, quatre, graine, ou)"""
    L = []; g = np.random.default_rng(31)
    def poser(x, y, cap, l, p, n, c, quatre, ou, **plus):   # le plancher au-dessus du point le plus haut du terrain (au hameau, l'arrière est taillé dans la pente) ; bas : jusqu'où descend le soubassement, toujours dans la terre (30/12 : le bas des maisons du village flottait jusqu'à 6 m au-dessus du sol)
        a, b = (q.ravel() for q in np.meshgrid(np.linspace(-.5, .5, 7) * (l + .5), np.linspace(-.5, .5, 7) * (p + (2.6 if n == 1 else .5)))); z = terrain(x + a * np.cos(cap) - b * np.sin(cap), y + a * np.sin(cap) + b * np.cos(cap)); h = float(z.max()) - (.45 if ou == "hameau" else .1)
        if ou == "lieu": h = plus.pop("h", None) or float(np.max(J.sol(np.array([x, *(x + 5 * np.cos(np.arange(4) * 1.57))]), np.array([y, *(y + 5 * np.sin(np.arange(4) * 1.57))])))) - .1
        L.append(dict(x=float(x), y=float(y), h=h, bas=min(-.8, float(z.min()) - h - .4), cap=float(cap), l=float(l), p=float(p), niveaux=n, couleur=TOITS[c], quatre=quatre, graine=len(L), ou=ou, **plus))
    for c in (1, -1):   # le village : une maison tous les 19 à 25 m, de chaque côté ; à droite l'épicerie, à gauche l'abri du bus
        u = VI - 14 if c > 0 else VI - 6
        while u < SV + 34:
            if not (c < 0 and 2394 < u < 2434) and not (c > 0 and 2298 < u < 2326) and not (c > 0 and u > SV + 24):
                l, p = g.uniform(9.5, 13.5), g.uniform(7, 8.6); n = int(g.random() < .55) + 1; o = c * (p / 2 + g.uniform(4.6, 7.2)); x, y = J.pos(u, o); poser(x, y, CAP(u) + g.normal(0, .035) + (np.pi if g.random() < .5 else 0), l, p, n, g.integers(0, 6), g.random() < .62, "village")
            u += g.uniform(18.5, 24.5)
    for u, o, k in ((2236, 44, 1), (2262, 58, 0), (2290, 40, 1), (2322, 52, 0), (2352, 41, 1), (2388, 50, 0), (2420, 42, 1), (2456, 47, 0), (2496, 42, 1), (2262, -40, 1), (2304, -46, 0), (2346, -40, 1), (2392, -44, 0), (2446, -42, 1), (2490, -45, 0)):   # le deuxième rang
        x, y = J.pos(u, o); e, _ = J.eau_ici(x, y); e < -9 and poser(x, y, CAP(u) + g.normal(0, .12) + g.integers(0, 2) * 1.5708, g.uniform(9, 13), g.uniform(7, 8.5), int(g.random() < .4) + 1, g.integers(0, 6), g.random() < .5, "village")
    q = PO - 45; t, k = J.TA[q], J.GA[q]   # le hameau du haut, sous le portail : placé pour l'œil qui arrive
    for i, (D, an) in enumerate(((112, 33), (140, 52), (146, 23), (170, 37), (182, 62), (196, 14), (204, 28), (212, 48), (246, 19), (258, 34), (268, 9), (150, 74), (118, 66), (290, 26))):
        a = np.radians(an); x, y = J.P[q] + D * (np.cos(a) * t + np.sin(a) * k); d, u, o = J.place(x, y)
        if d[0] < 14: x, y = np.array([x, y]) + (np.array([x, y]) - J.P[int(u[0])]) / d[0] * (15 - d[0])
        for _ in range(14):   # jamais sur le talus : on descend jusqu'au plat
            if np.hypot(J.sol(x + 5, y) - J.sol(x - 5, y), J.sol(x, y + 5) - J.sol(x, y - 5)) < 2.6: break
            d, u, o = J.place(np.array([x]), np.array([y])); x, y = np.array([x, y]) + (np.array([x, y]) - J.P[int(u[0])]) / d[0] * 6
        poser(x, y, CAP(u[0]) + g.uniform(-.14, .14) + (1.5708 if i % 4 == 2 else 0), g.uniform(11, 14.5), g.uniform(8, 9.2), 1 + (i in (3, 6, 8)), [1, 0, 1, 2, 3, 1, 0, 4, 1, 2, 1, 3, 0, 1][i], i % 5 != 4, "hameau")
    for u, o in ((AR - 562, -20), (AR - 502, -17), (AR - 252, -20), (AR - 212, -24), (AR - 107, -22)): x, y = J.pos(u, o); poser(x, y, CAP(u) + np.pi, 11.7, 8.1, 1, g.integers(0, 6), True, "rive")
    x, y = J.pos(2414., -10.4); poser(x, y, CAP(2414), 12.6, 8.1, 2, 0, True, "lieu", facade="boutique", h=float(J.alt(2414)) - .33)   # l'épicerie
    x, y = J.pos(AR - 347., -11.2); poser(x, y, CAP(AR - 347), 16.2, 8.1, 2, 1, False, "lieu")   # l'auberge
    x, y = J.pos(47., 8.7); poser(x, y, CAP(47), 9.9, 3.6, 1, 0, False, "lieu", auvent=False)   # la gare
    return L
def hors(x, y): return O.hors_maisons(x, y, maisons())
def cours(): return [(m["x"], m["y"], .5 * m["l"] + 2.2) for m in maisons()]
def places(): return [(m["x"], m["y"], .5 * m["l"] + 4.2) for m in maisons()] + [(*map(float, q), 5.) for q in J.VOIE[J.VCROIX:J.VBOUT, :][::3]] + [(*map(float, J.pos(u, o)), r) for u, o, r in ((2312., 6., 4.5), (1216., 14., 9.))]


def massifs():
    """les fleurs : (x, y, z, rayon, hauteur, couleurs)"""
    g = np.random.default_rng(8); L = []
    def rang(a, b, o, n, cs, r=(.8, 1.5)):
        for u in np.linspace(a, b, n) + g.uniform(-.9, .9, n): oo = o + g.uniform(-.7, .7); x, y = J.pos(u, oo); d, uu, o2 = J.place(x, y); e = g.uniform(*r); L.append((float(x), float(y), float(J.bande(uu, o2)[0]) - .1, e, e * g.uniform(.72, .9), cs[g.integers(0, len(cs))]))
    bleu, mauve, rose, blanc = ("bleu", "bleu", "mauve"), ("bleu", "mauve", "mauve"), ("mauve", "rose"), ("blanc", "blanc")
    rang(PO - 25, PO - 8.5, -6.3, 8, [bleu, mauve, bleu, rose], (1.0, 1.7)); rang(PO - 22, PO - 10, -8.8, 4, [bleu, mauve], (1.1, 1.7)); rang(PO + 8.5, PO + 34, -6.4, 9, [bleu, mauve, blanc], (.9, 1.6)); rang(PO - 62, PO - 40, 5.0, 4, [blanc, rose], (.5, .8)); rang(PO - 30, PO - 18, 5.1, 3, [blanc], (.45, .7)); rang(20, 130, 5.4, 22, [bleu, mauve, rose, blanc]); rang(2250, 2300, -5.6, 7, [bleu, rose]); rang(L2 - 61, L2 - 21, 6.6, 6, [mauve, blanc]); rang(AR - 322, AR - 292, -6.6, 7, [bleu, mauve, blanc])
    g = np.random.default_rng(25); rang(277, 306, 5.5, 8, [bleu, mauve, blanc]); rang(326, 341, 5.4, 4, [rose, blanc], (.6, 1.1)); rang(372, 394, 5.6, 6, [blanc, bleu], (.7, 1.3)); rang(436, 466, 5.3, 7, [mauve, bleu, rose], (.7, 1.3)); rang(300, 352, -5.9, 10, [bleu, bleu, mauve, blanc], (.8, 1.5)); rang(402, 432, -5.8, 6, [rose, blanc], (.7, 1.2))   # le long du premier lac, après le passage à niveau
    rang(4322, 4352, 5.5, 8, [blanc, bleu, mauve], (.7, 1.3)); rang(4352, 4432, -6.2, 16, [bleu, mauve, bleu, blanc], (.9, 1.7)); rang(4498, 4516, 5.4, 5, [rose, blanc], (.6, 1.1)); rang(4530, 4556, 5.4, 6, [bleu, mauve], (.7, 1.3)); rang(4560, 4620, -6.1, 12, [blanc, rose, mauve], (.8, 1.5))   # le long du second
    rang(142, 236, -5.7, 10, [blanc, rose, mauve], (.7, 1.3)); rang(1296, 1330, -6.0, 6, [bleu, blanc], (.7, 1.3)); rang(1738, 1796, -6.1, 8, [mauve, bleu, blanc], (.7, 1.4)); rang(1918, 1929, 5.6, 3, [bleu, mauve], (.8, 1.2)); rang(1916, 1929, -5.7, 3, [blanc, rose], (.8, 1.2))
    rang(2634, 2662, -5.8, 5, [blanc, bleu], (.7, 1.2)); rang(2806, 2866, 6.5, 9, [bleu, mauve, blanc], (.8, 1.4)); rang(2902, 2966, 6.5, 9, [rose, blanc, mauve], (.8, 1.4)); rang(3052, 3108, 6.5, 8, [bleu, bleu, mauve, blanc], (.8, 1.5)); rang(3286, 3330, -6.2, 7, [blanc, bleu], (.8, 1.4)); rang(3478, 3556, -6.3, 12, [mauve, bleu, rose, blanc], (.8, 1.5)); rang(3594, 3664, -6.2, 10, [blanc, bleu, mauve], (.8, 1.4))   # la plaine, puis au-dessus des murs, dans la montée et sur la crête
    return L + O.verdure(maisons())


@lru_cache(None)
def ouvrages():
    """[(nom, Bati, portée en mètres, u0, u1)] : u0-u1, les mètres de route qu'il longe (pour ne garder que ceux d'un morceau)"""
    L = []; neuf = lambda: B.Bati()
    for m in maisons():
        b = neuf(); B.maison(b, m["x"], m["y"], m["h"], m["cap"], m["l"], m["p"], m["niveaux"], m["couleur"], m["quatre"], m["graine"], m.get("auvent", O.galerie(m) if m["ou"] == "village" else True), m.get("facade", "facade"), m["bas"]); u = float(J.place(m["x"], m["y"])[1][0]); L.append((m["ou"], b, 700., u, u))
    for u0, u1, c, o, *_ in J.MURS: b = neuf(); B.murs(b, lambda q, k=(u0 + u1) / 2: abs(q - k) < .1); L.append(("mur", b, 230., u0, u1)); b = neuf(); B.caniveau(b, u0, u1, c, o); L.append(("caniveau", b, 90., u0, u1))
    for q in J.GLISSIERES:
        for a in np.arange(q[0], q[1], 60.): b = neuf(); e = min(a + 60, q[1]); B.glissiere(b, a, e, q[2], q[3], q[0], q[1]); L.append(("glissiere", b, 190., a, e))
    for q in J.GARDE_CORPS:
        for a in np.arange(q[0], q[1], 60.): b = neuf(); e = min(a + 60, q[1]); B.garde_corps(b, a, e, q[2], q[3]); L.append(("garde-corps", b, 130., a, e))
    for q in J.RONDINS:
        for a in np.arange(q[0], q[1], 48.): b = neuf(); e = min(a + 48, q[1]); B.rondins(b, a, e, q[2], q[3]); L.append(("rondins", b, 130., a, e))
    # les lignes électriques
    for a, e, o, pas in ((1965, L1 - 42, -4.75, 33), (PO - 94, RA + 14, 5.4, 36), (AR - 712, AR - 52, -5.2, 38), (1680, 1900, -5, 42)): u = np.arange(a, e, pas); b = neuf(); p = J.pos(u, np.full(len(u), o)); B.ligne(b, np.c_[p, J.alt(u)]); L.append(("ligne", b, 420., a, e))
    # le portail rouge, l'escalier, les deux lanternes, le sanctuaire
    cap = float(np.arctan2(MONTE[1], MONTE[0])); at = lambda k: BASE + MONTE * k; b = neuf(); B.portail(b, *at(-.6), HPO + .30, cap); n = 57; B.escalier(b, *at(1.3), HPO + .33, cap, n); [B.lanterne(b, *J.pos(PO + s * 4.9, -6.1), HPO + .22, cap, 1.05) for s in (-1, 1)]
    for k, s in ((1.3 + 18 * .62, 1), (1.3 + 18 * .62, -1), (1.3 + 38 * .62, 1), (1.3 + 38 * .62, -1)): x, y = at(k) + J.TRAVERS * s * 2.6; B.lanterne(b, x, y, HPO + .33 + (k - 1.3) * .355, cap, .9)
    L.append(("portail", b, 420., PO - 5, PO + 5)); b = neuf(); B.sanctuaire(b, *at(1.3 + n * .62 + 9.4), HPO + .30 + n * .22, cap); L.append(("sanctuaire", b, 420., PO - 5, PO + 5))
    for u, o, c in ((L1 + 2, 6.0, np.pi), (L2 + 4, -6.0, np.pi), (PO + 44, 4.7, np.pi)): b = neuf(); x, y = J.pos(u, o); B.miroir(b, x, y, float(J.bande(u, o)), CAP(u) + c); L.append(("miroir", b, 200., u, u))
    L += TH.rangs(B.Bati); b = neuf()   # le thé ; les tuteurs des haricots, au potager
    for u, o in TH.legumes()[1]: x, y = J.pos(u, o); z = float(J.bande(np.array([u]), np.array([o]))[0]) if o < 11.9 else float(J.sol(np.array([x]), np.array([y]))[0]); k = J.GA[int(u)]; [b.tube([(*(np.array([x, y]) + k * s * .22), z - .1), (*(np.array([x, y]) - k * s * .05), z + 1.75)], .014, 4, t=B.v3(.80, .72, .48), bouts=False, ombre=False) for s in (1, -1)]
    L.append(("potager", b, 60., 2287, 2338)); return O.ajouter(L, maisons())
