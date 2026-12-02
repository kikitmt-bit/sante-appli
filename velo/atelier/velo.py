"""Étape 3 du plan du personnage (velo/PERSONNAGE.md) : le vélo de route, fabriqué entièrement par le code.

    blender.exe -b --python velo/atelier/velo.py -- velo/atelier/velos/route.json velo/modeles/velo_route.glb

Aucun modèle téléchargé : chaque pièce est un tube balayé le long d'un chemin (section ronde ou ovale, rayons qui varient), posé sur
une géométrie de vrai vélo de route (taille 54-56 pour un coureur de 1,77 m : pédalier 27 cm du sol, bases 41 cm, angle de selle 73,5°,
angle de direction 73°, empattement 98 cm, roues de 700 × 25). Couleurs dans les sommets (la fiche), ombre des creux cuite.

Un seul maillage par version, animé par des os rigides : « velo » (la racine, au sol sous le pédalier), « direction » (sur l'axe de
direction : fourche, potence, cintre, roue avant), « roue_av », « roue_ar », « pedalier », « pedale_l », « pedale_r ». Et des os
d'accroche qui ne bougent aucun sommet, pour poser le coureur : « selle », « cocotte_l/r », « cintre_l/r », « bas_l/r »,
« appui_l/r » (le dessus de chaque pédale). Trois versions sur ce squelette : « proche », « loin30 », « loin100 ».
Repère (Blender) : le vélo regarde vers -Y (comme le coureur), sa gauche en +X, Z en haut ; après l'export glTF il regarde vers +Z.
"""
import json
import math
import os
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Quaternion, Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import atelier as A  # noqa: E402

ARGS = sys.argv[sys.argv.index("--") + 1:]
F = json.load(open(ARGS[0], encoding="utf-8"))
SORTIE = os.path.abspath(ARGS[1])
C = {k: A.hexa(v) for k, v in F["couleurs"].items()}


def P(u, v, x=0.0):
    """Un point du plan du vélo : u vers l'avant, v vers le haut (mètres), x vers la gauche du coureur."""
    return Vector((x, -u, v))


# ---------- la géométrie (un vélo de route de taille 54-56, réglée sur la taille du coureur) ----------
K = F.get("taille_coureur", 1.77) / 1.77            # tout le cadre suit la taille du coureur (roues et pédalier non)
R = 0.336                                           # rayon de la roue (700 × 25)
BB = (0.0, R - 0.07)                                # le pédalier : 7 cm plus bas que les axes
AR = (-math.sqrt(0.408 ** 2 - 0.07 ** 2), R)        # axe arrière (bases de 40,8 cm)
A_SELLE = math.radians(73.5)
D_SELLE = (-math.cos(A_SELLE), math.sin(A_SELLE))   # le tube de selle, vers le haut et l'arrière
A_DIR = math.radians(73.0)
D_DIR = (math.cos(A_DIR), -math.sin(A_DIR))         # l'axe de direction, vers le bas et l'avant
HT_HAUT = (BB[0] + 0.383 * K, BB[1] + 0.560 * K)    # haut de la douille (reach 38,3 cm, stack 56 cm)
HT_BAS = (HT_HAUT[0] + 0.15 * K * D_DIR[0], HT_HAUT[1] + 0.15 * K * D_DIR[1])
t = (HT_BAS[1] - R) / -D_DIR[1]
AV = (HT_BAS[0] + t * D_DIR[0] + 0.045 / math.sin(A_DIR), R)   # axe avant : sur l'axe de direction + déport de 45 mm
def le_long(o, d, l):
    return (o[0] + d[0] * l, o[1] + d[1] * l)
ST_HAUT = le_long(BB, D_SELLE, 0.50 * K)            # haut du tube de selle (jonction du tube horizontal)
SELLE_H = 0.725 * K                                 # hauteur de selle : pédalier → dessus de la selle, le long du tube
SELLE = le_long(BB, D_SELLE, SELLE_H)
UP_DIR = (-D_DIR[0], -D_DIR[1])
POTENCE_0 = le_long(HT_HAUT, UP_DIR, 0.035)         # entretoises
POTENCE_1 = (POTENCE_0[0] + 0.09 * math.cos(math.radians(-6)), POTENCE_0[1] + 0.09 * math.sin(math.radians(-6)) + 0.01)   # potence de 90 mm
CINTRE = POTENCE_1
MANIV = 0.1725
LARGEUR_CINTRE = 0.21                               # demi-largeur (cintre de 42 cm)


# ---------- le maillage : un bmesh, une couleur et un os par sommet ----------
OS = ["velo", "direction", "roue_av", "roue_ar", "pedalier", "pedale_l", "pedale_r"]


class Maillage:
    def __init__(self):
        self.bm = bmesh.new()
        self.col = self.bm.verts.layers.float_color.new("couleur")
        self.deform = self.bm.verts.layers.deform.verify()

    def sommet(self, co, couleur, os_):
        v = self.bm.verts.new(co)
        v[self.col] = (*couleur, 1.0)
        v[self.deform][OS.index(os_)] = 1.0
        return v

    def face(self, vs, lisse=True):
        try:
            f = self.bm.faces.new(vs)
            f.smooth = lisse
            return f
        except ValueError:
            return None


def _reperes(pts, normale=None, boucle=False):
    """Des repères le long du chemin (transport parallèle : la section ne vrille pas)."""
    n = len(pts)
    tg = []
    for i in range(n):
        a = pts[(i - 1) % n] if (boucle or i > 0) else pts[i]
        b = pts[(i + 1) % n] if (boucle or i < n - 1) else pts[i]
        tg.append((b - a).normalized())
    if normale is None:
        ref = Vector((1, 0, 0)) if abs(tg[0].x) < 0.9 else Vector((0, 0, 1))
        normale = tg[0].cross(ref).normalized()
    ns = [normale.normalized()]
    for i in range(1, n):
        q = tg[i - 1].rotation_difference(tg[i])
        ns.append((q @ ns[-1]).normalized())
    return tg, ns


def tube(M, pts, rayons, couleur, os_, cotes=8, boucle=False, bouchons=True, normale=None, lisse=True, couleurs=None):
    """Une section (ronde ou ovale : rayon r ou (rn, rb)) balayée le long des points ; couleurs = une par point si besoin."""
    tg, ns = _reperes(pts, normale, boucle)
    anneaux = []
    for i, p in enumerate(pts):
        r = rayons[i] if isinstance(rayons, list) else rayons
        rn, rb = (r, r) if not isinstance(r, tuple) else r
        n = ns[i]
        b = tg[i].cross(n).normalized()
        c = couleurs[i] if couleurs else couleur
        anneaux.append([M.sommet(p + n * (rn * math.cos(2 * math.pi * k / cotes)) + b * (rb * math.sin(2 * math.pi * k / cotes)), c, os_)
                        for k in range(cotes)])
    m = len(anneaux) if boucle else len(anneaux) - 1
    for i in range(m):
        a, b = anneaux[i], anneaux[(i + 1) % len(anneaux)]
        for k in range(cotes):
            M.face([a[k], a[(k + 1) % cotes], b[(k + 1) % cotes], b[k]], lisse)
    if bouchons and not boucle:
        for anneau, sens in ((anneaux[0], -1), (anneaux[-1], 1)):
            centre = M.sommet(sum((v.co for v in anneau), Vector()) / cotes, couleurs[0 if sens < 0 else -1] if couleurs else couleur, os_)
            for k in range(cotes):
                vs = [anneau[k], anneau[(k + 1) % cotes], centre]
                M.face(vs[::-1] if sens < 0 else vs, False)


def courbe(ctrl, n):
    """Catmull-Rom : un chemin doux passant par les points de contrôle (n points)."""
    pts = [ctrl[0]] + list(ctrl) + [ctrl[-1]]
    out = []
    seg = len(ctrl) - 1
    for i in range(n):
        s = i / (n - 1) * seg
        j = min(seg - 1, int(s))
        f = s - j
        p0, p1, p2, p3 = pts[j], pts[j + 1], pts[j + 2], pts[j + 3]
        out.append(0.5 * ((2 * p1) + (-p0 + p2) * f + (2 * p0 - 5 * p1 + 4 * p2 - p3) * f * f + (-p0 + 3 * p1 - 3 * p2 + p3) * f ** 3))
    return out


def cercle(centre, rayon, n, axe=Vector((1, 0, 0))):
    """n points sur un cercle dans le plan perpendiculaire à l'axe (pour une roue : l'axe = le côté, x)."""
    u = Vector((0, 0, 1)) if abs(axe.z) < 0.9 else Vector((0, 1, 0))
    w = axe.cross(u).normalized()
    u = w.cross(axe).normalized()
    return [centre + (u * math.cos(2 * math.pi * k / n) + w * math.sin(2 * math.pi * k / n)) * rayon for k in range(n)]


# ---------- le vélo, avec un niveau de détail ----------
def construire(detail):
    """detail : 2 = proche (tout), 1 = à 30 m (sans rayons ni chaîne ni petites pièces), 0 = à 100 m (le minimum)."""
    M = Maillage()
    cotes = {2: 10, 1: 4, 0: 3}[detail]
    petit = {2: 8, 1: 4, 0: 3}[detail]
    roue_n = {2: 40, 1: 14, 0: 10}[detail]

    # le cadre : tubes ovales qui se croisent aux jonctions
    def cadre(a, b, r, couleur=C["cadre"], n=2):
        pts = [P(*a).lerp(P(*b), i / (n - 1)) for i in range(n)]
        tube(M, pts, r, couleur, "velo", cotes)
    cadre(HT_HAUT, HT_BAS, (0.021, 0.021))                                                     # douille
    cadre(le_long(HT_HAUT, D_DIR, 0.025), ST_HAUT, (0.017, 0.015))                             # tube horizontal
    pts = [P(*le_long(HT_HAUT, D_DIR, 0.12)), P(*BB)]
    tube(M, pts, [(0.024, 0.019), (0.026, 0.021)], C["cadre"], "velo", cotes)                  # tube oblique
    if detail:
        # le filet blanc sur le tube oblique
        f0, f1 = P(*le_long(HT_HAUT, D_DIR, 0.12)).lerp(P(*BB), 0.42), P(*le_long(HT_HAUT, D_DIR, 0.12)).lerp(P(*BB), 0.5)
        tube(M, [f0, f1], (0.0262, 0.0212), C["filet"], "velo", cotes, bouchons=False)
    cadre(BB, le_long(ST_HAUT, D_SELLE, 0.04), (0.017, 0.017))                                # tube de selle
    for s in (1, -1):
        tube(M, [P(*AR, s * 0.065), P(BB[0] - 0.08, BB[1] + 0.01, s * 0.035), P(*BB, s * 0.02)], (0.011, 0.008), C["cadre"], "velo", petit)   # bases
        tube(M, [P(*AR, s * 0.065), P(*le_long(ST_HAUT, D_SELLE, -0.05), s * 0.014)], (0.008, 0.007), C["cadre"], "velo", petit)          # haubans
    # la tige de selle et la selle
    tube(M, [P(*ST_HAUT), P(*le_long(SELLE, D_SELLE, -0.03))], 0.0135, C["composants"], "velo", petit)
    if detail:
        s0 = P(SELLE[0] - 0.13, SELLE[1] - 0.008)
        s1 = P(SELLE[0] + 0.14, SELLE[1] - 0.012)
        sp = [s0.lerp(s1, i / 6) for i in range(7)]
        larg = [0.066, 0.07, 0.062, 0.045, 0.03, 0.022, 0.016]
        tube(M, sp, [(0.012, l) for l in larg], C["selle"], "velo", petit, normale=Vector((0, 0, 1)))
    else:
        tube(M, [P(SELLE[0] - 0.12, SELLE[1] - 0.01), P(SELLE[0] + 0.13, SELLE[1] - 0.012)], (0.012, 0.04), C["selle"], "velo", petit,
             normale=Vector((0, 0, 1)))

    # la direction : fourche, entretoises, potence, cintre, cocottes (tout tourne avec « direction »)
    couronne = le_long(HT_BAS, D_DIR, 0.02)
    for s in (1, -1):
        tube(M, [P(*couronne, s * 0.03), P(couronne[0] + 0.02, couronne[1] - 0.1, s * 0.05), P(*AV, s * 0.05)],
             [(0.016, 0.011), (0.013, 0.009), (0.008, 0.007)], C["fourche"], "direction", petit)
    tube(M, [P(*couronne, -0.035), P(*couronne, 0.035)], (0.014, 0.018), C["fourche"], "direction", petit)
    tube(M, [P(*HT_HAUT), P(*POTENCE_0)], 0.017, C["composants"], "direction", petit)
    tube(M, [P(*POTENCE_0), P(*POTENCE_1)], (0.016, 0.014), C["composants"], "direction", petit)
    # le cintre : le haut droit, puis la courbe qui avance et descend en revenant vers le coureur
    u0, v0 = CINTRE
    for s in (1, -1):
        ctrl = [P(u0, v0, 0), P(u0, v0, s * 0.12), P(u0 + 0.005, v0, s * 0.19), P(u0 + 0.06, v0 - 0.008, s * 0.2),
                P(u0 + 0.09, v0 - 0.05, s * 0.205), P(u0 + 0.075, v0 - 0.11, s * 0.21), P(u0 + 0.02, v0 - 0.128, s * 0.21),
                P(u0 - 0.04, v0 - 0.125, s * 0.21)]
        pts = courbe(ctrl, {2: 22, 1: 8, 0: 5}[detail])
        cols = [C["metal"] if (p - P(u0, v0, 0)).length < 0.06 else C["guidoline"] for p in pts]
        tube(M, pts, 0.0135, C["guidoline"], "direction", petit, couleurs=cols)
        if detail:
            # la cocotte (le levier de frein et de vitesses) : posée devant, en haut de la courbe
            h = [P(u0 + 0.065, v0 - 0.005, s * 0.2), P(u0 + 0.095, v0 + 0.018, s * 0.2), P(u0 + 0.118, v0 + 0.03, s * 0.2)]
            tube(M, h, [(0.018, 0.015), (0.017, 0.014), (0.012, 0.011)], C["composants"], "direction", petit)
            tube(M, [P(u0 + 0.11, v0 + 0.02, s * 0.2), P(u0 + 0.112, v0 - 0.04, s * 0.205), P(u0 + 0.095, v0 - 0.09, s * 0.21)],
                 [(0.006, 0.01), (0.005, 0.008), (0.004, 0.006)], C["composants"], "direction", petit)
    if detail == 2:
        # le compteur, devant le cintre ; les étriers de frein au-dessus des pneus
        tube(M, [P(u0 + 0.03, v0 + 0.012), P(u0 + 0.10, v0 + 0.012)], (0.012, 0.03), C["composants"], "direction", 4,
             normale=Vector((0, 0, 1)), lisse=False)
        tube(M, [P(u0 + 0.045, v0 + 0.027), P(u0 + 0.088, v0 + 0.027)], (0.002, 0.022), C["ecran"], "direction", 4,
             normale=Vector((0, 0, 1)), lisse=False)
        for centre, os_ in ((AV, "direction"), (AR, "velo")):
            arc = [P(centre[0] + (R + 0.012) * math.cos(a), centre[1] + (R + 0.012) * math.sin(a), 0) for a in
                   ([math.radians(x) for x in (95, 90, 85)] if os_ == "direction" else [math.radians(x) for x in (100, 95, 90)])]
            for s in (1, -1):
                pts = [P(centre[0] + (R + 0.012) * math.cos(math.radians(a)), centre[1] + (R + 0.012) * math.sin(math.radians(a)), s * x)
                       for a, x in ((90 if os_ == "direction" else 96, 0.0), (86 if os_ == "direction" else 100, 0.02), (82 if os_ == "direction" else 104, 0.022))]
                pts = [P(centre[0] + (R + 0.015) * math.cos(math.radians(92 if os_ == "direction" else 98)),
                         centre[1] + (R + 0.015) * math.sin(math.radians(92 if os_ == "direction" else 98)), 0),
                       P(centre[0] + (R - 0.01) * math.cos(math.radians(88 if os_ == "direction" else 102)),
                         centre[1] + (R - 0.01) * math.sin(math.radians(88 if os_ == "direction" else 102)), s * 0.022),
                       P(centre[0] + (R - 0.035) * math.cos(math.radians(88 if os_ == "direction" else 102)),
                         centre[1] + (R - 0.035) * math.sin(math.radians(88 if os_ == "direction" else 102)), s * 0.02)]
                tube(M, pts, 0.0045, C["metal"], os_, 4)

    # les roues : pneu, jante haute, rayons, moyeu
    for centre, os_ in ((AV, "roue_av"), (AR, "roue_ar")):
        c = P(*centre)
        x = Vector((1, 0, 0))
        tube(M, cercle(c, R - 0.0125, roue_n, x), (0.0125, 0.0125), C["pneu"], os_, petit, boucle=True)
        if detail:
            h = F.get("jante_hauteur", 0.045)
            tube(M, cercle(c, R - 0.025 - h / 2, roue_n, x), (h / 2, 0.0115), C["jante"], os_, petit, boucle=True,
                 normale=None)
        if detail == 2:
            n_r = 20 if os_ == "roue_av" else 24
            for k in range(n_r):
                a = 2 * math.pi * k / n_r
                s = 1 if k % 2 else -1
                dirr = Vector((0, math.cos(a), math.sin(a)))
                tube(M, [c + Vector((s * 0.028, 0, 0)) + dirr * 0.022, c + dirr * (R - 0.025 - F.get("jante_hauteur", 0.045) + 0.004)],
                     0.0014, C["rayons"], os_, 3, bouchons=False)
            tube(M, [c + Vector((-0.05, 0, 0)), c + Vector((0.05, 0, 0))], [0.012, 0.012], C["metal"], os_, petit)
    # le pédalier : plateaux (côté droit = -x), manivelles, pédales
    bb = P(*BB)
    tube(M, [bb + Vector((-0.045, 0, 0)), bb + Vector((0.045, 0, 0))], 0.02, C["composants"], "pedalier", petit)
    if detail:
        for rp in ((0.101, 0.006), (0.068, 0.005)) if detail == 2 else ((0.1, 0.006),):
            tube(M, cercle(bb + Vector((-0.062 if rp[0] > 0.09 else -0.055, 0, 0)), rp[0], roue_n, Vector((1, 0, 0))),
                 (rp[1], 0.0018), C["metal"] if rp[0] > 0.09 else C["composants"], "pedalier", 4, boucle=True)
    for s, os_p in ((1, "pedale_l"), (-1, "pedale_r")):
        # manivelle gauche vers le bas, droite vers le haut au repos (angle 0 = pédale gauche en bas)
        bout = bb + Vector((s * 0.085, 0, -MANIV if s > 0 else MANIV))
        tube(M, [bb + Vector((s * 0.07, 0, 0)), bout], (0.013, 0.007), C["composants"], "pedalier", petit,
             normale=Vector((1, 0, 0)))
        if detail:
            # la pédale automatique : un corps plat qui tourne sur son axe
            pc = bout + Vector((s * 0.045, 0, 0))
            tube(M, [pc + Vector((0, 0.032, 0)), pc + Vector((0, -0.04, 0))], [(0.011, 0.033), (0.009, 0.026)], C["composants"],
                 os_p, petit, normale=Vector((0, 0, 1)))
            tube(M, [bout, pc], 0.005, C["metal"], os_p, 4)
        else:
            tube(M, [bout + Vector((s * 0.02, 0.03, 0)), bout + Vector((s * 0.02, -0.03, 0))], (0.01, 0.025), C["composants"], os_p, 3,
                 normale=Vector((0, 0, 1)))
    if detail == 2:
        # la cassette (pignons en escalier), la chaîne, les dérailleurs
        ar = P(*AR)
        pts = [ar + Vector((-0.032 - 0.0035 * k, 0, 0)) for k in range(11)]
        tube(M, pts, [0.064 - 0.0034 * k if k % 2 == 0 else 0.06 - 0.0034 * k for k in range(11)], C["metal"], "roue_ar", 12)
        x_ch = -0.058
        haut_pl, haut_pi = P(BB[0], BB[1] + 0.101, x_ch), P(AR[0], AR[1] + 0.05, x_ch)
        ch = [haut_pl, haut_pl.lerp(haut_pi, 0.5), haut_pi, P(AR[0] - 0.045, AR[1] + 0.02, x_ch), P(AR[0] - 0.035, AR[1] - 0.045, x_ch),
              P(AR[0] - 0.02, AR[1] - 0.115, x_ch), P(AR[0] + 0.03, AR[1] - 0.12, x_ch), P(BB[0] - 0.02, BB[1] - 0.1, x_ch),
              P(BB[0] + 0.07, BB[1] - 0.07, x_ch), P(BB[0] + 0.1, BB[1] + 0.02, x_ch), P(BB[0] + 0.06, BB[1] + 0.085, x_ch)]
        tube(M, courbe(ch + [ch[0]], 40)[:-1], (0.0028, 0.0045), C["chaine"], "velo", 4, boucle=True, normale=Vector((1, 0, 0)))
        for (du, dv) in ((-0.035, -0.045), (-0.02, -0.115)):
            tube(M, [P(AR[0] + du, AR[1] + dv, x_ch - 0.006), P(AR[0] + du, AR[1] + dv, x_ch + 0.006)], 0.016, C["composants"], "velo", 8)
        tube(M, [P(AR[0] - 0.005, AR[1] - 0.02, -0.07), P(AR[0] - 0.03, AR[1] - 0.06, -0.075)], (0.012, 0.018), C["composants"], "velo", 6)
        fd = le_long(BB, D_SELLE, 0.17)
        tube(M, [P(fd[0] + 0.02, fd[1], -0.05), P(fd[0] - 0.03, fd[1] - 0.005, -0.055)], (0.012, 0.004), C["composants"], "velo", 4)
        # le bidon blanc à bouchon rouge, sur le tube oblique
        d0 = P(*le_long(HT_HAUT, D_DIR, 0.12)).lerp(P(*BB), 0.52)
        d1 = P(*le_long(HT_HAUT, D_DIR, 0.12)).lerp(P(*BB), 0.86)
        perp = Vector((0, -math.sin(math.atan2(BB[1] - HT_HAUT[1], BB[0] - HT_HAUT[0])), 0))
        off = (d1 - d0).cross(Vector((1, 0, 0))).normalized() * -0.045
        b0, b1 = d0 + off, d1 + off
        tube(M, [b1, b1.lerp(b0, 0.1), b1.lerp(b0, 0.85), b0], [0.03, 0.036, 0.036, 0.03], C["bidon"], "velo", petit)
        tube(M, [b0, b0 + (b0 - b1).normalized() * 0.025], [0.022, 0.012], C["bouchon"], "velo", petit)

    me = bpy.data.meshes.new("velo")
    M.bm.to_mesh(me)
    M.bm.free()
    obj = bpy.data.objects.new("velo", me)
    bpy.context.collection.objects.link(obj)
    for n in OS:
        obj.vertex_groups.new(name=n)
    attr = me.color_attributes.get("couleur")
    me.color_attributes.active_color = attr
    me.color_attributes.render_color_index = me.color_attributes.active_color_index
    return obj


# ---------- le squelette : os mobiles + os d'accroche (aucun sommet) ----------
def squelette():
    arm = bpy.data.armatures.new("velo")
    rig = bpy.data.objects.new("velo.rig", arm)
    bpy.context.collection.objects.link(rig)
    bpy.context.view_layer.objects.active = rig
    bpy.ops.object.mode_set(mode="EDIT")
    eb = arm.edit_bones

    def os_(nom, tete, queue, parent=None, deforme=True):
        b = eb.new(nom)
        b.head, b.tail = tete, queue
        b.use_deform = deforme
        if parent:
            b.parent = eb[parent]
        return b
    os_("velo", P(*BB, 0) * 0 + Vector((0, 0, 0)), Vector((0, 0, 0.1)))
    os_("direction", P(*HT_BAS), P(*HT_HAUT), "velo")                    # l'os suit l'axe de direction
    os_("roue_av", P(*AV), P(*AV) + Vector((0.05, 0, 0)), "direction")   # les roues et le pédalier tournent autour de x (le côté)
    os_("roue_ar", P(*AR), P(*AR) + Vector((0.05, 0, 0)), "velo")
    os_("pedalier", P(*BB), P(*BB) + Vector((0.05, 0, 0)), "velo")
    bb = P(*BB)
    for s, n in ((1, "pedale_l"), (-1, "pedale_r")):
        pc = bb + Vector((s * 0.13, 0, -MANIV if s > 0 else MANIV))
        os_(n, pc, pc + Vector((s * 0.03, 0, 0)), "pedalier")
        os_("appui_" + n[-1], pc + Vector((0, 0, 0.012)), pc + Vector((0, 0, 0.05)), n, False)
    os_("selle", P(SELLE[0] - 0.015, SELLE[1] + 0.005), P(SELLE[0] - 0.015, SELLE[1] + 0.05), "velo", False)   # là où l'on s'assoit (un peu derrière le milieu)
    u0, v0 = CINTRE
    for s, c in ((1, "l"), (-1, "r")):
        os_("cocotte_" + c, P(u0 + 0.085, v0 + 0.025, s * 0.2), P(u0 + 0.085, v0 + 0.075, s * 0.2), "direction", False)
        os_("cintre_" + c, P(u0, v0 + 0.0, s * 0.13), P(u0, v0 + 0.05, s * 0.13), "direction", False)
        os_("bas_" + c, P(u0 + 0.03, v0 - 0.125, s * 0.21), P(u0 + 0.03, v0 - 0.075, s * 0.21), "direction", False)
    bpy.ops.object.mode_set(mode="OBJECT")
    return rig


A.vider_scene()
rig = squelette()
versions = []
for detail, nom in ((2, "proche"), (1, "loin30"), (0, "loin100")):
    o = construire(detail)
    o.name = o.data.name = nom
    m = o.modifiers.new("os", "ARMATURE")
    m.object = rig
    o.parent = rig
    versions.append(o)
proche = versions[0]
A.ombrer(proche, versions[1:], force=0.45, distance=0.05, echantillons=32)
print("VELO", {o.name: A.triangles(o) for o in versions}, "selle", round(SELLE_H, 3), "empattement", round(AV[0] - AR[0], 3))
A.exporter_glb(SORTIE, versions, rig)
print("->", SORTIE)
