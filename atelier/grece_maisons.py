"""Les maisons de l'île, dans leur repère : la façade est en o = 0, la maison derrière (o négatif), y est la hauteur au-dessus de la mer. Cubes à terrasse, maisons voûtées, maisons de capitaines, chapelles à coupole bleue,
clochers, moulins, tonnelles. Des vraies : murs épais passés à la chaux, portes en retrait, arêtes rondes, volets bleus, quelques façades ocre ou roses."""
import numpy as np
from grece_formes import VITRE, Bati, O, S, Y, un

V = lambda *c: np.array(c, float)
BLANC, CREME, OCRE, ROSE, BRIQUE, PERLE, GRES, ARDOISE = V(.965, .965, .955), V(.965, .915, .81), V(.91, .74, .50), V(.89, .67, .58), V(.76, .42, .32), V(.86, .885, .90), V(.78, .70, .58), V(.47, .47, .49)
COUPOLE, TERRE, BOIS, BRONZE, FER = V(.15, .42, .79), V(.76, .42, .27), V(.50, .37, .26), V(.55, .43, .22), V(.16, .17, .20)
T3 = lambda a, b, c: np.array([a, b, c], float)
BLEU, TURQ, VERT, BRUN, GRIS, ROUGE, JAUNE, CIEL = T3((.05, .17, .36), (.13, .40, .72), (.36, .63, .88)), T3((.05, .27, .33), (.14, .55, .62), (.43, .77, .79)), T3((.08, .22, .17), (.20, .46, .35), (.46, .67, .53)), T3((.20, .11, .07), (.47, .29, .18), (.69, .48, .32)), T3((.27, .34, .38), (.57, .66, .70), (.80, .86, .88)), T3((.30, .07, .06), (.68, .21, .16), (.88, .44, .33)), T3((.42, .26, .06), (.91, .68, .24), (.98, .85, .50)), T3((.20, .38, .52), (.48, .72, .86), (.74, .89, .96))
PIERRE = T3((.46, .39, .33), (.70, .615, .525), (.86, .78, .68)); PAILLE = T3((.42, .33, .21), (.68, .56, .37), (.86, .75, .54)); CANNE = T3((.45, .34, .22), (.76, .62, .42), (.93, .81, .60)); BASSIN = T3((.10, .55, .70), (.22, .74, .84), (.62, .93, .95))
verre = lambda t: np.array([VITRE, t[1], t[2]])


# ---- les ouvertures ----
def forme(x, y, l, h, arc=0., n=8, plus=0.):
    """le tour d'une ouverture, dans le sens inverse des aiguilles ; arc : la flèche de son cintre (compris dans h) ; plus : élargi d'autant"""
    x0, x1, y0, y1 = x - plus, x + l + plus, y - (plus if plus else 0), y + h - arc
    if not arc: return np.array([(x0, y0), (x1, y0), (x1, y1 + plus), (x0, y1 + plus)])
    t = np.linspace(0, np.pi, n + 1); return np.array([(x0, y0), (x1, y0), *np.c_[(x0 + x1) / 2 + (x1 - x0) / 2 * np.cos(t), y1 + (arc + plus) * np.sin(t)]])


def ouvrir(b, x, y, l, h, sorte, tons, arc=0., prof=.2, cadre=None, volets=None, rebord=None, o=0., loin=False, seuil=0, pied=None):
    """une porte ou une fenêtre : son creux, son dessin au fond ; rend le trou à faire dans le mur (aucun, vue de loin : elle est posée dessus)"""
    F = forme(x, y, l, h, arc, 5 if loin else 8)
    if sorte: b.dessin((0, 0, o + .03 if loin else o - prof), S, Y, F, sorte, tons, sort=0. if loin else prof + .03)
    if loin: return None
    L = np.c_[F, np.full(len(F), o)]; f = b.fin; b.pres = True; b.ruban(np.r_[L, L[:1]], -O * prof, b.ton if getattr(b, "ton", None) is not None else BLANC); b.pres = False; b.fin = 1
    if cadre is not None: G = forme(x, y, l, h, arc, 8, .13); G[:2, 1] = y; b.plan((0, 0, o + .035), S, Y, bande(F, G), cadre)
    if rebord is not None: b.bloc((x - .10, y - .09, o), (x + l + .10, y, o + .09), rebord, "bd")
    for i in range(seuil): b.bloc((x - .16 - .06 * i, y - .17 * (i + 1) if pied is None or i < seuil - 1 else min(pied, y - .17 * (i + 1)), o - .02), (x + l + .16 + .06 * i, y - .17 * i - .006, o + .30 + .28 * i), BLANC, "bd")   # à peine plus bas que le creux de la porte : jamais deux sols au même endroit ; à douze millimètres, un fin pointillé gris se voyait au pied des portes
    b.fin = f
    if volets is not None: b.dessin((x - .03 - l * .52, y, o + .045), S, Y, (l * .52, h - arc), "volet", volets); b.dessin((x + l + .03, y, o + .045), S, Y, (l * .52, h - arc), "volet", volets)
    return F


def bande(F, G):
    """le tour peint d'une ouverture : de F (le trou) à G (dehors), ouvert en bas ; un seul polygone"""
    return np.r_[G[1:], G[:1], F[:1], F[1:][::-1]]


def mur(b, F, trous, ton, o=0., dos=False, bords=(-S, S, None, Y)):
    """la façade : le polygone F (s, y), percé"""
    T = [np.asarray(t)[::-1] for t in trous if t is not None]; b.plan((0, 0, o), S, Y, F, ton, T, bords if len(F) == 4 else None)


def monter(b, x, y, l, h, o, prof, n, arc=0.):
    """le sol monte devant la porte, ou jusque dans son creux : la porte et ses marches montent avec lui, jamais à moitié enterrées -> sa hauteur, sa taille, le nombre de marches, le bas de la dernière : dans une rue en pente, c'est elle qui rattrape le sol, jamais une marche de plus qui ne sortirait que d'un coin"""
    if getattr(b, "rue", None) is None: return y, h, n, None
    sol = lambda *k: b.rue.sol(b.poser(np.array([(s, 0., q) for s in np.linspace(x - .2, x + l + .2, 5) for q in k]))[:, [0, 2]]); d = float(sol(o - prof - .05, o - prof / 2, o + .02, o + .32).max()) + .10 - y
    if .8 < d: return y, h, n, None   # une cour creusée dans la pente : son mur cache tout
    d = max(d, 0.); y += d; h = max(h - d, min(h, 1.95 + arc * .5)); bord = lambda n: sol(o + .32 + .28 * (n - 1))
    if not n: return y, h, 0, None   # sur une terrasse : de plain-pied
    n = 1
    while n < 5 and y - .17 * n > float(bord(n).mean()) + .06: n += 1
    return y, h, n, float(bord(n).min()) - .06


def porte(b, x, y, tons, l=1.0, h=2.1, arc=0., sorte="porte", loin=False, **k):
    """une porte ; ronde du haut, elle garde son imposte en éventail"""
    if k.get("seuil") is not None and not loin: b.portes = [*getattr(b, "portes", []), (x, x + l)]; y, h, k["seuil"], k["pied"] = monter(b, x, y, l, h, k.get("o", 0.), k.get("prof", .2), k["seuil"], arc); b.seuils = [*getattr(b, "seuils", []), (x, l, y, h, k.get("o", 0.))]
    if arc and not loin and l > .95 and arc > .3: F = ouvrir(b, x, y, l, h, None, None, arc, **k); p = k.get("prof", .2); o = k.get("o", 0.); b.dessin((0, 0, o - p), S, Y, forme(x, y, l, h - arc), sorte, tons, sort=p + .03); G = forme(x, y, l, h, arc)[2:]; b.dessin((0, 0, o - p), S, Y, G, "lunette", verre(tons), sort=p + .03); return F
    return ouvrir(b, x, y, l, h, sorte, tons, arc, loin=loin, **k)
fenetre = lambda b, x, y, tons, l=.85, h=1.05, arc=0., sorte="fenetre", **k: ouvrir(b, x, y, l, h, sorte, verre(tons) if sorte in ("fenetre", "vitree", "petite", "lunette") else tons, arc, **k)


# ---- les corps ----
def corps(b, w, p, bas, haut, ton, facade=True, dos=True, sans="", arete=Y):
    """les murs d'une maison, sauf la façade ; p : sa profondeur ; arete : ce qu'il y a au-dessus des côtés (rien d'autre qu'eux si une voûte les prolonge)"""
    if "s" not in sans: b.plan((0, bas, -p), O, Y, (p, haut - bas), ton, bords=(-O, O, None, arete))
    if "S" not in sans: b.plan((w, bas, 0), -O, Y, (p, haut - bas), ton, bords=(O, -O, None, arete))
    if dos: b.plan((w, bas, -p), -S, Y, (w, haut - bas), ton, bords=(S, -S, None, Y))


def terrasse(b, w, p, haut, ton, acr=.42, e=.24, sol=None, x=0., o=0.):
    """un toit plat et son muret, vus d'en haut"""
    b.plan((x, haut, o), S, -O, (w, p), ton, [np.array([(e, e), (e, p - e), (w - e, p - e), (w - e, e)])]); a, c = w - 2 * e, p - 2 * e; y = haut - acr; t = ton if sol is None else sol; b.pres = True
    b.plan((x + e, y, o - e), S, -O, (a, c), t); b.plan((x + w - e, y, o - e), -S, Y, (a, acr), ton); b.plan((x + e, y, o - p + e), S, Y, (a, acr), ton); b.plan((x + e, y, o - e), -O, Y, (c, acr), ton); b.plan((x + w - e, y, o - p + e), O, Y, (c, acr), ton); b.pres = False


def toit(b, w, p, haut, ton): b.plan((0, haut, 0), S, -O, (w, p), ton, bords=(-S, S, O, -O))


def cube(b, w, p, y0, bas, haut, ton, trous=(), simple=False, dos=True, sol=None, acr=.42):
    mur(b, [(0, bas), (w, bas), (w, haut), (0, haut)], trous, ton); corps(b, w, p, bas, haut, ton, dos=dos)
    if simple: toit(b, w, p, haut, ton)
    else: terrasse(b, w, p, haut, ton, acr, sol=sol)


def arche(w, y, r, n=10, x=0.): t = np.linspace(0, np.pi, n + 1); return np.c_[x + w / 2 + w / 2 * np.cos(t), y + r * np.sin(t)]


def voute(b, w, p, bas, naissance, r, ton, trous=(), fronton=.24, e=.32, simple=False, dos=True):
    """une maison voûtée : la façade ronde dépasse un peu, la voûte file derrière"""
    n = 6 if simple else 10; A, B = arche(w, naissance, r + fronton, n), arche(w, naissance, r, n); z = lambda L, o: np.c_[L, np.full(len(L), o)]; mur(b, np.r_[[(0, bas), (w, bas)], A], trous, ton)
    b.ruban(z(A, 0), -O * e, ton, -1, O); b.ruban(z(B, -e), -O * (p - e), ton, -1); q = np.r_[A, B[::-1]]; b.plan((w, 0, -e), -S, Y, np.c_[w - q[:, 0], q[:, 1]], ton)
    corps(b, w, p, bas, naissance, ton, dos=False, arete=None)
    if dos: q = np.r_[[(0, bas), (w, bas)], B]; b.plan((w, 0, -p), -S, Y, np.c_[w - q[:, 0], q[:, 1]], ton)


def coupole(b, c, r, ton, n=16, m=6, haut=1.02, fond=0.):
    """une demi-sphère posée en c ; fond : l'angle où elle commence"""
    if r > 1.2 and ton is COUPOLE: b.domes = [*getattr(b, "domes", []), (np.array(c, float), r)]   # la nuit, une lumière cachée à son pied
    a, t = np.linspace(0, 2 * np.pi, n + 1), np.linspace(fond, np.pi / 2, m + 1); G = np.stack([c[0] + r * np.cos(t)[None] * np.cos(a)[:, None], c[1] + r * haut * np.broadcast_to(np.sin(t), (n + 1, m + 1)), c[2] + r * np.cos(t)[None] * np.sin(a)[:, None]], -1); b.grille(G, ton, -1)


def anneau(b, c, r0, r1, ton, n=16): t = np.linspace(0, 2 * np.pi, n + 1); b.grille(np.stack([np.stack([c[0] + r * np.cos(t), np.full(n + 1, c[1]), c[2] + r * np.sin(t)], -1) for r in (r0, r1)], 1), ton, -1)   # le dessous d'un rebord rond, vu d'en bas


def cylindre(b, c, r0, r1, h, ton, n=16, de=0., a=2 * np.pi):
    t = np.linspace(de, de + a, n + 1); G = np.stack([np.stack([c[0] + r * np.cos(t), np.full(n + 1, y), c[2] + r * np.sin(t)], -1) for r, y in ((r0, c[1]), (r1, c[1] + h))], 1); b.grille(G, ton, -1)


def disque(b, c, r, ton, n=16): t = np.linspace(0, 2 * np.pi, n + 1)[:-1]; b.plan(c, S, -O, np.c_[r * np.cos(t), r * np.sin(t)], ton)


def croix(b, p, h=.8, ton=BLANC, e=.09, sens=S):
    p = np.array(p, float); b.piece("poutre", p, p + Y * h, e, e, ton); b.piece("poutre", p + Y * h * .66 - np.array(sens) * h * .30, p + Y * h * .66 + np.array(sens) * h * .30, e, e, ton, haut=Y)


def cloche(b, p, r=.24): p = np.array(p, float); b.piece("tube", [p, p - Y * r * .3, p - Y * r * 1.1, p - Y * r * 1.7], [r * .25, r * .62, r * .74, r], BRONZE, n=9)


def clocher(b, x, o, y, w=2.6, e=.55, ton=BLANC, etages=(2, 1), h=2.3, arche_=.62):
    """un clocher-mur : des arcades l'une sur l'autre, une cloche dans chacune ; (x, o) : son coin, y : son pied"""
    L, T, k = [], [], []; larg = [w * n / etages[0] for n in etages]; yy = y; b.clochers = [*getattr(b, "clochers", []), (x + w / 2, y, o, e, w)]
    for i, (n, l) in enumerate(zip(etages, larg)):
        x0 = x + (w - l) / 2; pas = l / n; a = min(arche_, pas * .52)
        for j in range(n): c = x0 + pas * (j + .5); T.append(forme(c - a / 2 - .12, yy + .45, a + .24, h - .85, a / 2 + .12)); k.append((c, yy + h - .62 - a / 4))
        yy += h
    D, y1 = [], y
    for i, l in enumerate(larg):   # le contour, à droite de bas en haut ; les épaules sont rondes
        x1 = x + (w + l) / 2; D += [(x1, y1 if i == 0 else y1 + .02), (x1, y1 + h - .12)]; y1 += h
        if i + 1 < len(larg): m = (larg[i] - larg[i + 1]) / 2; t = np.linspace(0, np.pi / 2, 5)[1:]; D += [(x1 - m * np.sin(a), y1 - .12 + .22 * (1 - np.cos(a))) for a in t][:-1]
    A = arche(larg[-1], y1 - .12, larg[-1] * .42, 8, x + (w - larg[-1]) / 2); D = D[:-1] + list(map(tuple, A)); G = [(2 * x + w - q[0], q[1]) for q in D[:len(D) - len(A)]][::-1]; F = np.array(D + G); mur(b, F, T, ton, o); dos = lambda q: np.c_[2 * x + w - q[:, 0], q[:, 1]]; b.plan((2 * x + w, 0, o - e), -S, Y, dos(F), ton, [dos(t) for t in T])
    Z = np.c_[F, np.full(len(F), o)]; b.ruban(np.r_[Z], -O * e, ton, -1)
    for t in T: q = np.c_[t, np.full(len(t), o)]; b.ruban(np.r_[q, q[:1]], -O * e, ton)
    f = b.fin; b.fin = 1; [cloche(b, (c, yc, o - e / 2)) for c, yc in k]; b.fin = f; croix(b, (x + w / 2, y1 - .12 + larg[-1] * .42 - .03, o - e / 2), .75)


def cheminee(b, x, o, y, h=.9, ton=BLANC): b.bloc((x, y, o), (x + .44, y + h, o + .44), ton, "b"); b.bloc((x - .06, y + h, o - .06), (x + .50, y + h + .10, o + .50), ton)


def escalier(b, p, sens, large, n, ton=BLANC, marche=.18, giron=.32, joue=True, sol=PERLE):
    """n marches qui montent depuis p (le coin gauche du bas) vers « sens » ; la largeur est à droite"""
    p, d = np.array(p, float), un(np.array(sens, float)); w = np.cross(d, Y) * large; L = [p]
    for i in range(n): L += [L[-1] + Y * marche, L[-1] + Y * marche + d * giron]
    b.ruban(L, w, sol, 1 if np.cross(d, w)[1] > 0 else -1)
    if joue:
        for q, c in ((p, -1), (p + w, 1)): H = np.array([(0, -1.2), (n * giron, -1.2), (n * giron, n * marche)] + [v for i in range(n - 1, -1, -1) for v in ((i * giron, (i + 1) * marche), (i * giron, i * marche))]); u = d if np.cross(d, Y) @ w * c > 0 else -d; b.plan(q, u, Y, H * [1 if u @ d > 0 else -1, 1], ton)


# ---- les petites choses ----
def pot(b, p, r=.2, h=.36, ton=TERRE):
    """un pot de terre ; rend la place de la plante"""
    p = np.array(p, float); b.piece("tube", [p, p + Y * h * .82, p + Y * h * .84, p + Y * h], [r * .68, r * .94, r * 1.1, r * 1.1], ton, n=8); t = np.linspace(0, 2 * np.pi, 9)[:-1]; b.piece("profil", np.c_[r * np.cos(t), r * np.sin(t)], p + Y * h * .9, S, O, -Y * .01, (.30, .22, .17)); return b.poser(p + Y * h * .9)


def banc(b, x0, x1, y, o0=0., p=.42, h=.45, ton=BLANC, dos=False): b.bloc((x0, y - .6, o0), (x1, y + h, o0 + p), ton, "b" if dos else "bd")   # dos : il n'est pas contre un mur


def tonnelle(b, x0, x1, o0, o1, y, h=2.5, poteau=BLANC, mur_=True, toile=False, pas=2.6):
    """une tonnelle : des piliers blancs, des poutres, des cannes dessus ; adossée au mur (en o0) si mur_"""
    n = max(1, int(round((x1 - x0) / pas))); X = np.linspace(x0 + .15, x1 - .15, n + 1); f = b.fin
    for x in X:
        for o in ((o1 - .15,) if mur_ else (o0 + .15, o1 - .15)): b.bloc((x - .14, y - .8, o - .14), (x + .14, y + h, o + .14), poteau, "bh")
    for o in ((o1 - .15,) if mur_ else (o0 + .15, o1 - .15)): b.piece("poutre", (x0 - .1, y + h + .07, o), (x1 + .1, y + h + .07, o), .12, .14, BOIS)
    b.fin = 1; k = max(2, int((x1 - x0) / .9)); [b.piece("poutre", (x, y + h + .19, o0), (x, y + h + .19, o1 + .25), .09, .10, BOIS) for x in np.linspace(x0, x1, k + 1)]; b.fin = f
    b.ecrans = [*getattr(b, "ecrans", []), b.poser(np.array([(x0 - .1, y + h + .235, o0), (x1 + .1, y + h + .235, o0), (x1 + .1, y + h + .235, o1 + .3), (x0 - .1, y + h + .235, o1 + .3)]))]
    b.carreler((x0 - .1, y + h + .25, o1 + .3), S, -O, (x1 - x0 + .2, o1 + .3 - o0), "rayures" if toile else "roseau", np.array([BLANC * .9, BLEU[1], BLANC]) if toile else CANNE, grille=not toile)
    if toile: ourlet(b, [(x0 - .1, y + h + .25, o0), (x0 - .1, y + h + .25, o1 + .3), (x1 + .1, y + h + .25, o1 + .3), (x1 + .1, y + h + .25, o0)], BLEU[1])


def ourlet(b, P, ton, e=.04):
    """le bord d'une toile rayée : un jonc uni ; sans lui, le bord change de couleur à chaque rayure et fait des pointillés"""
    [b.piece("poutre", p, q, e, e, ton) for p, q in zip(P, P[1:])]


def chaise(b, x, o, y, sens=0., ton=BLEU[1]):
    """une chaise de taverne, en bois peint"""
    c, s = np.cos(sens), np.sin(sens); q = lambda u, h, v: (x + c * u - s * v, y + h, o + s * u + c * v); P = lambda a, d, e=.045: b.piece("poutre", q(*a), q(*d), e, e, ton, bouts=False)
    for u in (-.19, .19): P((u, 0, .18), (u, .45, .18)); P((u, 0, -.18), (u, .92, -.21))
    for h in (.62, .84): P((-.19, h, -.2), (.19, h, -.2), .05)
    b.piece("profil", [(-.22, -.21), (.22, -.21), (.22, .21), (-.22, .21)], q(0, .47, 0), (c, 0, s), (-s, 0, c), -Y * .05, V(.80, .66, .42))


def table(b, x, o, y, ton=BLEU[1], nappe=True):
    b.piece("boite", (x - .38, y + .70, o - .38), (x + .38, y + .75, o + .38), BLANC if nappe else ton); [b.piece("poutre", (x + i * .31, y, o + j * .31), (x + i * .31, y + .7, o + j * .31), .055, .055, ton, bouts=False) for i in (-1, 1) for j in (-1, 1)]


def parasol(b, x, o, y, r=1.35, h=2.35, ton=V(.96, .93, .86)):
    p = np.array((x, y, o), float); b.piece("tube", [p, p + Y * (h + .1)], .03, BOIS, n=5); a = np.linspace(0, 2 * np.pi, 9); C = p + Y * (h + .28); K = [p + Y * (h - .18) + r * (S * np.cos(t) + O * np.sin(t)) for t in a]
    for i in range(8):
        n = un(np.cross(K[i + 1] - K[i], C - K[i])); n = n if n[1] > 0 else -n; t = [K[i], K[i + 1], C]; b._tri(t, [n] * 3, ton * (.96 if i % 2 else 1)); b._tri([K[i], C, K[i + 1]], [-n] * 3, ton * .9)
        d = -Y * .16; e = un((K[i] + K[i + 1]) / 2 - p - Y * (h - .18)); b._tri([K[i], K[i] + d, K[i + 1] + d], [e] * 3, ton * .98); b._tri([K[i], K[i + 1] + d, K[i + 1]], [e] * 3, ton * .98)


def transat(b, x, o, y, sens=1, ton=BLANC): b.piece("boite", (x, y + .22, o), (x + 1.3, y + .32, o + .6), ton); b.piece("poutre", (x + 1.3, y + .27, o + .3), (x + 1.85, y + .72, o + .3), .6, .09, ton)


def bassin(b, x0, x1, o0, o1, y):
    """une petite piscine, au ras de la terrasse"""
    b.carreler((x0, y + .035, o1), S, -O, (x1 - x0, o1 - o0), "eau", BASSIN); e = .28; b.plan((x0 - e, y + .06, o1 + e), S, -O, (x1 - x0 + 2 * e, o1 - o0 + 2 * e), BLANC, [np.array([(e, e), (e, e + o1 - o0), (e + x1 - x0, e + o1 - o0), (e + x1 - x0, e)])])


def fanion(v, b, p, h=5., l=1.35):
    """un mât et le drapeau, un peu soulevé par le vent ; la toile est à part (f.vent, sa longueur) : elle ondule dans le jeu (code/monde/grece.js, « drapeau »)"""
    import motifs
    p = np.array(p, float); b.piece("tube", [p, p + Y * h], .035, BLANC, n=6); f = v.poser(b.poser(p)[[0, 2]], b.e); f.rue_y = None; f.vent = l; n, k = 10, .9; x = np.linspace(0, l, n + 1)
    q = lambda j, t: S * x[j] + Y * (p[1] + h - .1 - k + t * k - .05 * x[j]); m = lambda j, t: motifs.place("drapeau", np.array([x[j] / l, t])); coins = lambda g, i: [g(i, 0), g(i + 1, 0), g(i + 1, 1), g(i, 1)]
    for i in range(n):
        Q, U = coins(q, i), coins(m, i)
        for t in ((0, 1, 2), (0, 2, 3)): f.dessins.append((np.array([Q[j] for j in t]), np.array([O] * 3, float), np.array([U[j] for j in t]), np.repeat(np.array([BLEU[1], BLEU[1], BLANC])[None], 3, 0)))