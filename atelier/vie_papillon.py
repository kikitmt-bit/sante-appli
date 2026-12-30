"""Les papillons du bord du chemin (redessinés le 30/12 pour le carnet de photos) : quatre vrais papillons de nos prés, le citron, la piéride, l'argus bleu et la petite tortue.
Les ailes ne sont pas sculptées, mais découpées : un contour, puis des taches posées l'une sur l'autre, comme du papier. Les mêmes taches pour tous ; une robe qui n'en veut pas leur donne la couleur de l'aile.
La finesse de près ne sert qu'à moins d'un mètre : au carnet, jamais en roulant. La fleur où il se pose n'existe que là (posture « pose »)."""
import mapbox_earcut
import numpy as np
from shapely.geometry import LineString, MultiPolygon, Point, Polygon
from shapely.ops import unary_union
from vie_betes import ecrire, espece, un
from vie_sculpture import Sculpture, courbe

MM = .001; COUCHE = .035 * MM   # chaque tache est posée un peu au-dessus de la précédente : aucune fente entre deux couleurs
# en millimètres ; x : vers le bout de l'aile gauche, y : vers l'avant
AVANT = [(1.2, 2.4), (5, 6.6), (12, 12.4), (19, 16.8), (23.6, 18.8), (26.2, 18.4), (26.6, 15.8), (25.2, 11.6), (23.4, 7.2), (22.2, 3.4), (20.6, 1.3), (15, .3), (8, -.6), (1.4, -1.0)]
ARRIERE = [(1.2, 1.6), (7, 3.2), (14, 3.4), (19.4, 1.8), (21.6, -1.8), (21.8, -6.2), (20.2, -10.6), (17.2, -14.4), (13.4, -17.2), (9.6, -17.6), (6.6, -15.2), (4.2, -10.6), (2.0, -5.6), (1.0, -2.0)]


def rond(P, n=5):
    P = np.array(P, float); Q = np.r_[P[-2:], P, P[:3]]; return Polygon(courbe(Q, n)[2 * n:-2 * n]).buffer(0)


def taches(aile, dehors, avant):
    """les taches d'une aile, de la première posée à la dernière : (couleur, forme) ; dehors : la ligne du bord extérieur"""
    dedans = aile.buffer(-.24); base = np.array([1.2, 1.4 if avant else 0.]); loin = LineString(dehors); bande = lambda a: dedans.intersection(loin.buffer(a)); L = [("robe", aile), ("aile", dedans)]
    # d'abord les barres : une robe qui n'en a pas leur donne la couleur de l'aile, rien ne doit être dessous
    if avant:
        for x, l in ((7.6, 1.5), (12.4, 1.7), (17.4, 1.7)):   # les trois barres de la petite tortue, depuis le bord d'attaque
            y = np.interp(x, [p[0] for p in AVANT[:5]], [p[1] for p in AVANT[:5]]); L.append(("barre", dedans.intersection(Polygon([(x - l, y + 2), (x + l, y + 2), (x + l * .8 + 1.0, y - 4.2), (x - l * .5 + 1.0, y - 4.6)]).buffer(.4))))
        L.append(("barre2", Point(14.6, 2.6).buffer(1.05)))
    else: L.append(("barre2", dedans.intersection(Point(11.5, 1.6).buffer(2.5))))
    # l'ombre à la racine, puis les nervures, en éventail, un ton plus sombre
    L.append(("racine", dedans.intersection(Polygon([base + r * np.array([np.cos(a), np.sin(a)]) for a in np.linspace(0, 6.283, 40) for r in [(6.4 if avant else 8.6) + 1.1 * np.sin(a * 9)]]))))
    N = [LineString(courbe([base, base + (np.array(p) - base) * .5 + [0, .9 if avant else -.6], p], 5)) for p in loin.segmentize(.1).interpolate(np.linspace(.04, .96, 6), normalized=True) for p in [(p.x, p.y)]]
    L.append(("racine", dedans.intersection(unary_union([n.buffer(.11) for n in N]))))
    L.append(("bord", bande(3.0 if avant else 3.3)))
    if avant:
        bout = np.array([27, 19.4]); L.append(("bout", dedans.intersection(Polygon([bout + r * np.array([np.cos(a), np.sin(a)]) for a in np.linspace(0, 6.283, 60) for r in [8.2 + .7 * np.sin(a * 11)]]))))
        L.append(("tache", Point(15.2, 6.2).buffer(1.35)))
    # une perle entre deux nervures, dans la bande sombre
    P = [loin.interpolate(t, normalized=True) for t in np.linspace(.12, .90, 6)]; c = np.array(aile.centroid.coords[0]); L.append(("perle", unary_union([Point(*(np.array([p.x, p.y]) + (c - [p.x, p.y]) / np.linalg.norm(c - [p.x, p.y]) * 1.95)).buffer(.52) for p in P]).intersection(dedans)))
    L.append(("frange", dedans.intersection(loin.buffer(.95)))); return L


class Papillon(Sculpture):
    """le corps est sculpté ; les ailes et la fleur, découpées"""
    def __init__(s, *a, **k): super().__init__(*a, **k); s.feuilles = {"pres": [], "milieu": [], "loin": []}

    def feuille(s, finesse, os, piece, forme, haut, relief, sens=1, miroir=False, bombe=None, jour=None):
        """une forme à plat ; relief(x, z) : sa hauteur ; bombe : un autre relief, pour la lumière seulement ; sens : -1, vue d'en dessous (jour : 1, éclairée comme le dessus)"""
        for g in (forme.geoms if hasattr(forme, "geoms") else [forme]):
            if g.is_empty or not isinstance(g, Polygon) or g.area < .02: continue
            R = [np.array(r.coords)[:-1] for r in (g.exterior, *g.interiors)]; P = np.concatenate(R); I = mapbox_earcut.triangulate_float64(P, np.cumsum([len(r) for r in R]).astype("u4")).reshape(-1, 3).astype(int)
            x, z = P.T; h = .05; y = relief(x, z); relief_ = bombe or relief; N = un(np.stack([-(relief_(x + h, z) - relief_(x - h, z)) / (2 * h), np.ones(len(x)), -(relief_(x, z + h) - relief_(x, z - h)) / (2 * h)], 1)) * (jour or sens); Q = np.stack([x * MM, y * MM + haut * sens, z * MM], 1)
            for m in ((1, -1) if miroir else (1,)):
                q, n = Q * [m, 1, 1], N * [m, 1, 1]; t = q[I]; g2 = np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]); J = np.where((g2[:, 1] * sens > 0)[:, None], I, I[:, ::-1]); s.feuilles[finesse].append((q, n, s.noms.index(os if m > 0 else os[:-2] + "_d"), piece, J))

    def fabriquer(s, doux=None):
        F = super().fabriquer(doux)
        for k, L in s.feuilles.items():
            A = list(F[k])
            for q, n, os, piece, I in L:
                if piece not in s.pieces: s.pieces.append(piece)
                m = len(q); A = [np.concatenate([a, b]) for a, b in zip(A, (q, n, np.full((m, 2), os), np.ones(m), np.full(m, s.pieces.index(piece)), I + len(A[0])))]
            F[k] = A
        return F


@espece
def papillon():
    """Il ne se pose pas en roulant, il hésite ; au carnet, il est posé, les ailes ouvertes."""
    OS = {"corps": (None, (0, 0, 0)), "aile_g": ("corps", (.0012, .001, 0)), "aile_d": ("corps", (-.0012, .001, 0)), "fleur": (None, (0, 0, 0))}
    s = Papillon("papillon", OS, pas=.00032, triangles=(900, 90, 24)); s.tube("corps", [(0, 0, -.0150, .0006, .0006), (0, .0001, -.0125, .0013, .0013), (0, .0004, -.0070, .0017, .0017), (0, .0007, -.0022, .0013, .0014)], fond=.0008)
    s.boule("corps", (0, .0011, .0008), (.0021, .0021, .0032), fond=.0010); s.boule("corps", (0, .0011, .0050), (.0016, .0015, .0015), fond=.0006)
    a = s.part("robe", .00016, (420, 0, 0)); s.tube("corps", [(.0006, .0016, .0060, .00017, .00017), (.0026, .0030, .0110, .00014, .00014), (.0056, .0036, .0162, .00015, .00015)], miroir=True, part=a, fond=.0001); s.boule("corps", (.0059, .0036, .0167), (.00036, .00034, .0009), tourne=(0, 30, 0), miroir=True, part=a, fond=.0002)
    plan = lambda x, z: 1.0 + .012 * x + 0 * z   # l'aile est plate : bombée, les nervures passeraient dessous par endroits
    creux = lambda x, z: 1.0 + .055 * x - .0032 * x * x + .10 * np.sin(z * .22 + x * .12)   # mais elle prend la lumière comme si elle se bombait un peu
    travers = lambda x, z: -.75 * x + 0 * z   # en vol, l'aile laisse passer la lumière : elle la prend comme si elle restait à plat, dessus et dessous, sinon tout le papillon s'éteint dès qu'il lève les ailes
    AV, AR = rond(AVANT), rond(ARRIERE)
    for F, contour, bas, avant in ((AR, ARRIERE[3:10], -.9 * MM, False), (AV, AVANT[5:11], 0., True)):
        L = taches(F, courbe(contour, 5), avant)
        for i, (p, f) in enumerate(L): s.feuille("pres", "aile_g", "barre" if p == "barre2" else p, f.simplify(.03), bas + i * COUCHE, plan, 1, True, creux)
        for i, (p, f) in enumerate(q for q in L if q[0] in ("robe", "aile", "frange")): s.feuille("pres", "aile_g", p, f.simplify(.05), -bas + (i + 2) * COUCHE, plan, -1, True, creux)
        for nom, fin in (("milieu", .45), ("loin", 1.1)):   # de loin : la forme, le bord et le bout de l'aile
            G = [("aile", F), *[q for q in L if q[0] in ("bord", "bout") or nom == "milieu" and q[0] == "racine"][:4]]
            for i, (p, f) in enumerate(G): s.feuille(nom, "aile_g", p, f.simplify(fin), bas + i * COUCHE * 2, plan, 1, True, travers)
            s.feuille(nom, "aile_g", "aile", F.simplify(fin), -bas, plan, -1, True, travers, 1)
    # la fleur, une scabieuse : deux rangs de pétales découpés, un cœur bombé, une tige
    def petales(n, r0, r1, large, tourne, seme):
        g = np.random.default_rng(seme); R = []
        for k in range(n):
            a = 6.2832 * k / n + tourne + g.uniform(-.05, .05); l = r1 * g.uniform(.92, 1.06); q = rond([(r0, -large * .30), (l * .62, -large * .5), (l * .93, -large * .46), (l * .97, -large * .16), (l * .90, 0), (l, large * .20), (l * .92, large * .48), (l * .60, large * .5), (r0, large * .30)], 3); c, z = np.cos(a), np.sin(a); R.append(Polygon([(x * c - y * z, x * z + y * c) for x, y in q.exterior.coords]))
        return R
    for n, r0, r1, large, t, y, pente in ((11, 3, 17.5, 8.2, 0, -6.2, -.06), (9, 2, 11.5, 6.4, .3, -5.0, .02)):
        for k, p in enumerate(petales(n, r0, r1, large, t, n)):
            f = lambda x, z, y=y, k=k, pente=pente: y + pente * np.hypot(x, z) + .35 * (k % 2) + .012 * k
            for sens in (1, -1): s.feuille("pres", "fleur", "coeur", p, 0, f, sens); s.feuille("pres", "fleur", "petale", p.buffer(-.24), COUCHE * 1.5, f, sens)
    q = s.part("coeur", .0006, (500, 0, 0)); s.boule("fleur", (0, -.0052, 0), (.0046, .0026, .0046), part=q, fond=.0005); g = np.random.default_rng(4)
    for k in range(20): r = .0044 * np.sqrt((k + .5) / 20); s.boule("fleur", (r * np.cos(k * 2.4), -.0030 - 40 * r * r, r * np.sin(k * 2.4)), .0008, part=q, fond=.0002)
    q = s.part("tige", .0006, (260, 0, 0)); s.tube("fleur", [(0, -.0066, 0, .0011, .0011), (.002, -.060, .001, .0009, .0009), (-.004, -.130, .004, .0010, .0010), (0, -.210, 0, .0011, .0011)], part=q); s.boule("fleur", (0, -.0078, 0), (.0040, .0018, .0040), part=q, fond=.0015)
    fleur = dict(petale="#B79AE0", coeur="#7D5BB0", tige="#6E9A3C"); N = "#4A3A30"
    robes = {"citron": dict(robe="#6B5A34", aile="#F6E15C", racine="#E3C145", bord="#F3D74C", bout="#F6E15C", tache="#E98A2E", barre="#F6E15C", perle="#F3D74C", frange="#DDA83C", **fleur),
             "blanc": dict(robe=N, aile="#F8F4E8", racine="#DAD7C8", bord="#F3EEDF", bout="#45403F", tache="#45403F", barre="#F8F4E8", perle="#F3EEDF", frange="#E9E3D0", **fleur),
             "azur": dict(robe="#46506E", aile="#6FA0E6", racine="#4F7DCB", bord="#3C5EA8", bout="#6FA0E6", tache="#6FA0E6", barre="#6FA0E6", perle="#2C4584", frange="#FBF8F0", **fleur),
             "orange": dict(robe=N, aile="#F0862F", racine="#B4602C", bord="#3A2A24", bout="#3A2A24", tache="#3A2A24", barre="#3A2A24", perle="#6FB4EC", frange="#C99E74", **fleur)}
    B = []
    for i in range(12): t = i / 12; x = 34 + 44 * np.sin(2 * np.pi * t); B.append({"aile_g": (0, 0, x), "aile_d": (0, 0, -x), "corps": (-6 + 5 * np.cos(2 * np.pi * t), 0, 0)})
    ecrire("papillon", s, robes, {"plane": {"aile_g": (0, 0, 40), "aile_d": (0, 0, -40)}, "pose": {"aile_g": (0, 0, 13), "aile_d": (0, 0, -13), "corps": (-9, 0, 0)}}, {"vol": (B, -5.5)}, long=0, large=0, vue=.05, caches={"plane": ["fleur"]})
