"""Les lanternes de l'île : des appliques de fer noir près des portes, quelques-unes posées sur les piliers blancs du parapet, au port et au monastère. Éteintes l'après-midi ; au couchant et la nuit elles sont allumées, et leur
lumière se calcule avec le reste (grece_lumiere.py, « feux ») : un rond doré sur la chaux, sur les dalles, sur les fleurs d'à côté. La lueur autour de chacune est dessinée par le jeu (« halos », code/monde/grece.js).
Chacune est essayée par des rayons avant d'être posée : un mur plat derrière elle, rien devant, pas de volet dessous, pas de fleurs par-dessus."""
import numpy as np
from grece_formes import FLAMME, O, S, Y, un
from grece_lumiere import HEURE
from grece_maisons import FER

VERRE = np.array((.80, .82, .78)); CLAIR = np.array((.34, .35, .38)); OR = np.array((2.1, 1.12, .40))   # une vitre dépolie, le fer au jour ; la lumière d'une flamme derrière elle


def corps(b, s, y, o):
    """la lanterne elle-même : quatre vitres dans leur armature, un chapeau pointu ; (s, y, o) : le milieu de son pied"""
    bas, haut, h = .059, .090, .27; T = [VERRE if HEURE == "jour" else FLAMME, FER, CLAIR]
    for u, n in ((S, O), (-S, -O), (-O, S), (O, -S)):   # chaque vitre penche un peu : plus étroite en bas
        p = np.array([s, y, o]) + n * bas - u * haut; v = un(Y * h + n * (haut - bas)); l = np.hypot(h, haut - bas); b.dessin(p, u, v, [(haut - bas, 0), (haut + bas, 0), (2 * haut, l), (0, l)], "lanterne", T)
    c = np.array([s, y + h, o]); e = .115; Q = [c + S * a * e + O * d * e for a, d in ((1, 1), (-1, 1), (-1, -1), (1, -1))]; t = c + Y * .115
    for i in range(4): p, q = Q[i], Q[(i + 1) % 4]; n = un(np.cross(q - p, t - p)); n = n if n[1] > 0 else -n; b._tri([p, q, t], [n] * 3, FER)
    [b._tri([Q[i] for i in k], [-Y] * 3, FER) for k in ((0, 1, 2), (0, 2, 3))]; b.piece("boite", t + [-.016, -.03, -.016], t + [.016, .035, .016], FER, "b"); b.piece("boite", (s - .068, y - .022, o - .068), (s + .068, y, o + .068), FER)


def lampe(v, b, s, y, o, mur=True, force=1.):
    """sa lumière : au milieu des vitres ; mur : elle éclaire surtout devant elle et vers le bas"""
    v.lampes.append(dict(p=b.poser(np.array([s, y + .14, o])), couleur=OR * force, portee=9. * force ** .5, vers=b.tourner(O) if mur else None, lueur=.60))


def applique(v, b, s, y, o):
    """contre un mur : une plaque, un bras courbe, la lanterne qui pend au bout ; y : le milieu des vitres"""
    b.fin = 1; e = o + .235; h = y + .135 + .115; b.piece("boite", (s - .036, h - .10, o), (s + .036, h + .16, o + .018), FER, "d"); b.piece("tube", [(s, h - .02, o + .01), (s, h + .10, o + .07), (s, h + .125, o + .15), (s, h + .085, e), (s, h + .02, e)], .0115, FER, n=5)
    corps(b, s, y - .135, e); b.fin = 0; lampe(v, b, s, y - .135, e)


def posee(v, b, y):
    """debout sur un pilier"""
    b.fin = 1; b.piece("boite", (-.045, y, -.045), (.045, y + .075, .045), FER, "b"); corps(b, 0., y + .097, 0.); b.fin = 0; lampe(v, b, 0., y + .097, 0., mur=False, force=.8)


BLANCHE = np.array((1.06, .82, .52))   # les lumières cachées sont moins dorées que les lanternes : sous une lumière orange, un dôme bleu devient noir
def cachee(v, b, p, vers, force, portee, cone=.45, **k):
    """la nuit seulement : une lampe qu'on ne voit pas, au pied d'une église ou d'un moulin ; vers : où elle regarde ; cone : où finit sa lumière"""
    v.lampes.append(dict(p=b.poser(np.array(p, float)), couleur=BLANCHE * force, portee=portee, vise=b.tourner(un(np.array(vers, float))), cone=cone, chapeau=0., taille=.22, garde=.35, doux=.35, nuit=True, **k))


def eclairer(v, scene):
    """ce qui se voit de loin, la nuit : les dômes, les clochers, les façades des églises, les moulins, les arcades du monastère, le feu du port -> combien de lampes"""
    n = len(v.lampes)
    for b in v.L:
        for c, r in getattr(b, "domes", []):   # du côté de la route : deux lumières au bord du toit
            m = b.poser(c); p, u = v.R.voie.place(m[[0]], m[[2]])[:2]; q = v.axe(float(u[0]))[0] - m[[0, 2]]
            if float(p[0]) > 260: continue
            bas = lambda P: scene.S.run(P.astype("f4"), np.tile(np.array([[0, -1, 0]], "f4"), (len(P), 1)), query="DISTANCE")
            q = np.array([q[0], 0., q[1]]); a = np.arctan2(q @ b.tourner(S), q @ b.tourner(O))
            for s in (a - .75, a + .75):
                d = np.array([np.sin(s), 0, np.cos(s)]); e = 2.6
                while e > 1.1 and not scene.libre(b.poser(c + d * (r + e) - Y * .9)[None].astype("f4"), b.tourner(-d)[None].astype("f4"), e - .15).all(): e -= .5   # un mur entre elle et le dôme : plus près
                k = np.arange(.5, 2.7, .1); t = bas(b.poser(c + d * (r + k)[:, None] - Y * .9)); w = np.flatnonzero(np.abs(t - t[0]) > .12); toit = k[w[0] - 1] if len(w) else k[-1]   # jusqu'où va la terrasse, avant son muret
                cachee(v, b, c + d * (r + e) - Y * .9, -d * (r * .3 + e) + Y * (.9 + r * .55), .55 * (e + .4) ** 2, r * 2 + 6., rond=(m[[0, 2]], r + .15, r + max(toit, .6) + .12))   # elle n'éclaire que le dôme et la terrasse autour : rien sur les murets, ni chez les voisins
        for x, y, o, e, w in getattr(b, "clochers", []): cachee(v, b, (x, y + .1, o + 1.7), (0, .75, -1), 1.9, 9.); cachee(v, b, (x, y + .1, o - e - 1.7), (0, .75, 1), 1.3, 9.)
        if getattr(b, "facades", None): w, y, h = b.facades; [cachee(v, b, (x, y + .25, 1.6 + h * .30), (0, .42 * h, -1.6 - h * .30), .30 * (1.6 + h * .30) ** 2, h * 1.6 + 4.) for x in ((w / 2,) if w < 8 else (w * .2, w * .8))]
        if getattr(b, "tour", None): y, r, h = b.tour; [cachee(v, b, (np.sin(a) * (r + 2.6), y + .35, np.cos(a) * (r + 2.6)), (-np.sin(a), .85, -np.cos(a)), 2.9, 14.) for a in (-.9, .9, np.pi)]
        for p in getattr(b, "etages", []): cachee(v, b, p, (0, 1, 0), 1.1, 6., -.9)
        if getattr(b, "arcades", None): X, y, h, prof = b.arcades; [cachee(v, b, (x, y + h - .75, -prof * .45), (0, -1, 0), .95, 7., -.9) for x in X[::2]]
        if getattr(b, "phare", None): v.lampes.append(dict(p=b.poser(np.array(b.phare, float)), couleur=np.array((1., .95, .82)) * 1.6, portee=16., chapeau=0., garde=.75, taille=.2, lueur=1.5))
    return len(v.lampes) - n


def libre(scene, b, s, y, o):
    """le mur est plat derrière elle, rien ne la touche ni ne la cache"""
    g, k = (q.ravel() for q in np.meshgrid(np.linspace(-.19, .19, 7), np.linspace(-.30, .40, 9))); P = b.poser(np.c_[s + g, y + k, np.full(len(g), o + .70)]); d = scene.S.run(P.astype("f4"), np.broadcast_to(b.tourner(-O).astype("f4"), (len(P), 3)), query="DISTANCE")
    if np.abs(d - .70).max() > .025: return False
    c = b.poser(np.array([[s, y + k, o + .23] for k in (-.2, 0, .3)] * 2)); D = np.repeat([b.tourner(S), b.tourner(-S)], 3, 0); return bool(scene.libre(c.astype("f4"), D.astype("f4"), .42).all())


def batir(v, ecart=8.5):
    """toutes les lanternes : quelques-unes sur les piliers du parapet, tous les trente mètres, là où il y a du monde ; puis près des portes qui regardent la route, à neuf mètres l'une de l'autre ; deux au portail du monastère -> combien de chaque sorte"""
    from grece_formes import triangles
    from grece_lumiere import Scene
    scene = Scene(*triangles(v.L)); grimpe = lambda q: np.asarray(q[1], float).reshape(-1, 3); fleurs = np.concatenate([grimpe(q) if q[0] == "grimper" else [q[1:4]] for q in v.plantes]).astype(float); large = np.concatenate([np.full(len(grimpe(q)), .95) if q[0] == "grimper" else [.55 * q[4]] for q in v.plantes]); posees, n = [], []
    maisons = np.array([b.lieu for b in v.L if getattr(b, "seuils", [])]); loin = lambda p, d: not posees or np.linalg.norm(np.array(posees) - p, axis=1).min() > d; sans_fleurs = lambda p, e: not (np.linalg.norm(fleurs - p, axis=1) < large + e).any()
    for b, y in v.piliers:
        p = b.poser(np.array([0., y + .25, 0.]))
        if float(v.R.voie.place(p[[0]], p[[2]])[0][0]) < 14 and np.hypot(*(maisons - p[[0, 2]]).T).min() < 28 and loin(p, 30) and sans_fleurs(p, .25): posee(v, b, y); posees.append(p)
    n.append(len(posees)); eclairer(v, scene); L = []; b, y, w = v.portail; f = 1. if b.tourner(O)[[0, 2]] @ (v.axe(4060.)[0] - b.lieu) > 0 else -1.   # le côté d'où l'on arrive
    k = b if f > 0 else v.autre(b, w, -1.25, np.pi); [(applique(v, k, s, y + 2.12, 0.), posees.append(k.poser(np.array([s, y + 2.12, .23])))) for s in (.93, w - .93)]; n.append(2)
    for b in v.L:
        for x, l, y, h, o in getattr(b, "seuils", []):
            m = b.poser(np.array([x + l / 2, y + 1., o])); d, u = (float(q[0]) for q in v.R.voie.place(m[[0]], m[[2]])[:2]); p = v.axe(u)[0]; face = b.tourner(O)[[0, 2]] @ un(p - m[[0, 2]])
            if d < 15 and face > .1: L.append((u, d, b, x, l, y, h, o))
    for u, d, b, x, l, y, h, o in sorted(L, key=lambda q: q[:2]):
        z = y + min(max(h, 2.), 2.35) - .16
        for s in (x + l + .40, x - .40, x + l + .62, x - .62):
            p = b.poser(np.array([s, z, o + .23]))
            if loin(p, ecart) and sans_fleurs(p, .30) and libre(scene, b, s, z, o): applique(v, b, s, z, o); posees.append(p); break
    return *n, len(posees) - sum(n)


def emballer(paquet, v):
    """la lueur de chacune : son milieu, quatre coins, sa taille en mètres ; dessinée après tout le reste, jusqu'à neuf cents mètres"""
    L = [q for q in v.lampes if q.get("lueur")]; n = len(L); P = np.repeat(np.array([q["p"] for q in L]), 4, 0); c = np.tile([[-1, -1], [1, -1], [1, 1], [-1, 1]], (n, 1)); t = np.repeat([q["lueur"] for q in L], 4); k = np.arange(n)[:, None] * 4; I = np.concatenate([k + [0, 1, 2], k + [0, 2, 3]])
    paquet.maille("halos", 24, {"position": P.astype("f4"), "aHalo": np.c_[c, t].astype("f4")}, I, 900., case=P[I[:, 0]][:, [0, 2]])
