"""Étape 1 du plan du personnage (velo/PERSONNAGE.md) : le premier corps brut, pour essayer toute la chaîne.

    blender.exe -b --python velo/atelier/coureur_brut.py -- velo/modeles/coureur_brut.glb

(pas de --factory-startup : il désactiverait le module MPFB.) Un homme sportif de MakeHuman, sans retouche, en trois versions sur le
même squelette (« proche » pour le héros, « loin30 » et « loin100 » pour les autres coureurs), peint par zones (peau, maillot rouge à
bande blanche, cuissard noir), l'ombre des creux cuite, une animation « attente » (il respire, regarde autour, se balance un peu).
"""
import math
import os
import sys

import bpy
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import atelier as A  # noqa: E402
from bl_ext.user_default.mpfb.services.humanservice import HumanService  # noqa: E402

SORTIE = sys.argv[sys.argv.index("--") + 1] if "--" in sys.argv else os.path.join(os.path.dirname(__file__), "..", "modeles", "coureur_brut.glb")

MACROS = {"gender": 1.0, "age": 0.5, "muscle": 0.72, "weight": 0.32, "height": 0.62, "proportions": 0.85,
          "race": {"caucasian": 0.7, "african": 0.15, "asian": 0.15}}

PEAU, MAILLOT, BANDE, CUISSARD = A.hexa("#D9A07A"), A.hexa("#E5473A"), A.hexa("#F4F1EA"), A.hexa("#1B1D26")
BLANC_OEIL, IRIS, PUPILLE = A.hexa("#EDE8DF"), A.hexa("#5A3C26"), A.hexa("#121214")

A.vider_scene()
corps = A.creer_humain(MACROS)
rig = HumanService.add_builtin_rig(corps, "game_engine")
yeux = A.ajouter_asset(corps, ("eyes", "high-poly", "high-poly.mhclo"), "Eyes")
yeux_bas = A.ajouter_asset(corps, ("eyes", "low-poly", "low-poly.mhclo"), "Eyes")
moyen = A.ajouter_asset(corps, ("proxymeshes", "male1591", "male1591.proxy"), "Proxymeshes")
bas = A.ajouter_asset(corps, ("proxymeshes", "proxy741", "proxy741.proxy"), "Proxymeshes")

# repères du squelette (au repos, en T) pour peindre les zones
os_ = {b.name: b for b in rig.data.bones}
def tete_de(nom):
    return (rig.matrix_world @ os_[nom].head_local)
def queue_de(nom):
    return (rig.matrix_world @ os_[nom].tail_local)
Z_GENOU = tete_de("calf_l").z
Z_HANCHE = tete_de("thigh_l").z
Z_TAILLE = tete_de("spine_01").z
Z_POITRINE = tete_de("spine_03").z
EPAULE_L, COUDE_L = tete_de("upperarm_l"), tete_de("lowerarm_l")
LONG_BRAS = (COUDE_L - EPAULE_L).length

A.garder_le_corps(corps)
A.alleger(corps, 0.36)
A.alleger(yeux, 1)
A.alleger(yeux_bas, 1)
A.alleger(moyen, 0.7)
A.alleger(bas, 0.4)
for o in (corps, yeux, yeux_bas, moyen, bas):
    A.sans_matiere(o)


def couleur_corps(obj, v):
    p = obj.matrix_world @ v.co
    w = A.poids(obj, v)
    bras = sum(x for n, x in w.items() if n.startswith(("upperarm", "lowerarm", "hand", "index", "middle", "pinky", "ring", "thumb")))
    tete = w.get("head", 0) + w.get("neck_01", 0)
    if bras > 0.5:   # les bras (MakeHuman est au repos bras à 45°) : manche courte jusqu'à mi-bras
        c = "l" if p.x > 0 else "r"
        e, k = tete_de("upperarm_" + c), tete_de("lowerarm_" + c)
        t = (p - e).dot(k - e) / (k - e).length_squared
        return MAILLOT if t < 0.5 else PEAU
    if tete > 0.5 or p.z > tete_de("neck_01").z + 0.02:
        return PEAU
    if p.z < Z_GENOU + 0.42 * (Z_HANCHE - Z_GENOU):
        return PEAU
    if p.z < Z_TAILLE + 0.02 and bras < 0.3:
        return CUISSARD
    if abs(p.z - (Z_POITRINE + 0.03)) < 0.035:
        return BANDE
    return MAILLOT


def couleur_oeil(obj, v):
    p = obj.matrix_world @ v.co
    centre = CENTRES[0] if p.x > 0 else CENTRES[1]
    d = (p - centre).normalized()
    a = math.degrees(math.acos(max(-1, min(1, -d.y))))   # angle avec le regard (vers -Y)
    return PUPILLE if a < 8 else IRIS if a < 21 else BLANC_OEIL


def centres(obj):
    g = [Vector(), Vector()]
    n = [0, 0]
    for v in obj.data.vertices:
        p = obj.matrix_world @ v.co
        k = 0 if p.x > 0 else 1
        g[k] += p
        n[k] += 1
    return [g[0] / n[0], g[1] / n[1]]


for obj, oeil in ((corps, yeux), (moyen, yeux_bas)):
    CENTRES = centres(oeil)
    A.peindre(oeil, couleur_oeil, None)
    A.peindre(obj, couleur_corps, None)
A.peindre(bas, couleur_corps, None)

# l'ombre des creux : chaque version seule (les autres cachées), yeux compris
tous = [corps, yeux, yeux_bas, moyen, bas]
for obj, avec in ((corps, [yeux]), (moyen, [yeux_bas]), (bas, [])):
    base = [tuple(c.color[:3]) for c in obj.data.color_attributes["couleur"].data]
    ao = A.cuire_ombre(obj, [o for o in tous if o is not obj and o not in avec])
    A.peindre(obj, lambda o, v: base[v.index], ao)

A.joindre(corps, [yeux])
A.joindre(moyen, [yeux_bas])
corps.name, moyen.name, bas.name = "proche", "loin30", "loin100"
for o in (corps, moyen, bas):   # tous accrochés directement au squelette
    m = o.matrix_world.copy()
    o.parent = rig
    o.matrix_world = m
for o in (corps, moyen, bas):
    o.data.color_attributes.active_color = o.data.color_attributes["couleur"]
    for p in o.data.polygons:
        p.use_smooth = True

# l'animation « attente » : 6 s qui bouclent (180 images à 30/s)
sc = bpy.context.scene
sc.render.fps = 30
sc.frame_start, sc.frame_end = 0, 180
rig.animation_data_create()
action = bpy.data.actions.new("attente")
rig.animation_data.action = action
pb = rig.pose.bones
N = 180
for f in range(0, N + 1, 6):
    t = f / N * 2 * math.pi
    souffle = math.sin(t * 3)            # trois respirations
    regard = math.sin(t) * 0.8 + math.sin(t * 2 + 1) * 0.2
    balance = math.sin(t + 0.6)
    A.tourner(pb["upperarm_l"], (0, 1, 0), 34 + 1.5 * souffle)
    A.tourner(pb["upperarm_r"], (0, 1, 0), -34 - 1.5 * souffle)
    A.tourner(pb["lowerarm_l"], (1, 0, 0), 12)
    A.tourner(pb["lowerarm_r"], (1, 0, 0), 12)
    A.tourner(pb["spine_03"], (1, 0, 0), 1.6 * souffle)
    A.tourner(pb["clavicle_l"], (0, 1, 0), -1.2 * souffle)
    A.tourner(pb["clavicle_r"], (0, 1, 0), 1.2 * souffle)
    A.tourner(pb["head"], (0, 0, 1), 28 * regard)
    A.tourner(pb["neck_01"], (1, 0, 0), 3 * math.sin(t * 2))
    A.tourner(pb["pelvis"], (0, 1, 0), 2.2 * balance)
    A.tourner(pb["spine_01"], (0, 1, 0), -1.6 * balance)
    for n in ("upperarm_l", "upperarm_r", "lowerarm_l", "lowerarm_r", "spine_03", "clavicle_l", "clavicle_r", "head", "neck_01", "pelvis", "spine_01"):
        pb[n].keyframe_insert("rotation_quaternion", frame=f)
for b in pb:
    b.rotation_quaternion = (1, 0, 0, 0)

A.exporter_glb(os.path.abspath(SORTIE), [corps, moyen, bas], rig)
print("COUREUR", {o.name: A.triangles(o) for o in (corps, moyen, bas)}, "os", len(rig.data.bones), "->", os.path.abspath(SORTIE))
