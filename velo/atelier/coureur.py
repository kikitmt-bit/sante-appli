"""Étape 2 du plan du personnage (velo/PERSONNAGE.md) : un coureur d'après sa fiche.

    blender.exe -b --python velo/atelier/coureur.py -- velo/atelier/coureurs/grimpeur.json velo/modeles/grimpeur.glb

(pas de --factory-startup : il désactiverait le module MPFB.) La fiche (JSON) dit tout ce qui rend un coureur unique : sa taille en
mètres, sa carrure (réglages « macros » de MakeHuman), les détails du corps et du visage (« cibles » : nom de cible MakeHuman → poids,
sans « l- / r- » pour les deux côtés), son teint, ses yeux, ses sourcils, sa coupe, sa barbe. Tout est peint dans les sommets : la peau
d'après l'image de peau de MakeHuman ramenée au teint de la fiche, les sourcils et les cils « imprimés » sur la peau, la barbe par zone,
les zones du corps (« _zone », pour la garde-robe : habits.py, option --garde-robe) ; puis l'ombre des creux. Trois versions sur le même
squelette : « proche » (visage épargné par l'allègement), « loin30 », « loin100 ».
"""
import json
import math
import os
import sys

import bpy
import numpy as np
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import atelier as A  # noqa: E402
from bl_ext.user_default.mpfb.services.humanservice import HumanService  # noqa: E402

ARGS = sys.argv[sys.argv.index("--") + 1:]
F = json.load(open(ARGS[0], encoding="utf-8"))
SORTIE = os.path.abspath(ARGS[1])
hx = A.hexa
BUDGET_PROCHE = F.get("triangles", 14500)


def texture(*morceaux):
    """L'image « diffuse » d'un asset, lue dans son .mhmat."""
    mhmat = A.chemin_donnee(*morceaux)
    for ligne in open(mhmat, encoding="utf-8", errors="ignore"):
        if ligne.startswith("diffuseTexture"):
            nom = ligne.split(None, 1)[1].strip()
            p = os.path.join(os.path.dirname(mhmat), nom)
            return p if os.path.exists(p) else os.path.join(os.path.dirname(mhmat), os.path.basename(nom))
    raise IOError("pas d'image dans " + mhmat)


# ---------- le corps ----------
macros = dict(F["macros"])
cibles = F.get("cibles", {})
macros["height"] = A.reglage_taille(macros, F["taille"], cibles)
corps = A.creer_humain(macros, cibles)
print("TAILLE", F["nom"], round(A.hauteur(corps), 3), "réglage", round(macros["height"], 3))
rig = HumanService.add_builtin_rig(corps, "game_engine")
yeux = A.ajouter_asset(corps, ("eyes", "high-poly", "high-poly.mhclo"), "Eyes")
yeux_bas = A.ajouter_asset(corps, ("eyes", "low-poly", "low-poly.mhclo"), "Eyes")
sourcils = A.ajouter_asset(corps, ("eyebrows", F["sourcils"], F["sourcils"] + ".mhclo"), "Eyebrows")
cils = A.ajouter_asset(corps, ("eyelashes", "eyelashes01", "eyelashes01.mhclo"), "Eyelashes")
CH = F.get("cheveux") or {}
cheveux = A.ajouter_asset(corps, ("hair", CH["modele"], CH["modele"] + ".mhclo"), "Hair") if CH.get("modele") else None
moyen = A.ajouter_asset(corps, ("proxymeshes", "male1591", "male1591.proxy"), "Proxymeshes")
bas = A.ajouter_asset(corps, ("proxymeshes", "proxy741", "proxy741.proxy"), "Proxymeshes")

# repères (avant de retirer les aides de MakeHuman)
BOUCHE = A.centre_groupe(corps, "lips")   # (le « joint-mouth » de MakeHuman est la charnière de la mâchoire, plus haut)
OEIL = (A.centre_groupe(corps, "joint-l-eye") + A.centre_groupe(corps, "joint-r-eye")) / 2
OREILLES = [corps.matrix_world @ corps.data.vertices[i].co for i in A.groupe_nomme(corps, "ears")]
Y_OREILLE = sum(p.y for p in OREILLES) / len(OREILLES)
X_OREILLE = max(abs(p.x) for p in OREILLES)
os_ = {b.name: b for b in rig.data.bones}
def tete_de(nom):
    return rig.matrix_world @ os_[nom].head_local
Z_GENOU, Z_HANCHE, Z_TAILLE, Z_POITRINE = tete_de("calf_l").z, tete_de("thigh_l").z, tete_de("spine_01").z, tete_de("spine_03").z
Z_COU = tete_de("neck_01").z
# (étape 5) les repères pour fabriquer les habits (casque, lunettes, fermeture)
_OG, _OD, _LEV = A.centre_groupe(corps, "joint-l-eye"), A.centre_groupe(corps, "joint-r-eye"), A.centre_groupe(corps, "lips")
REPERES = {"y_dos": tete_de("spine_03").y, "z_taille": Z_TAILLE, "z_yeux": (_OG.z + _OD.z) / 2, "y_yeux": (_OG.y + _OD.y) / 2, "x_yeux": abs(_OG.x),
           "y_oreille": Y_OREILLE, "x_oreille": X_OREILLE, "y_menton": _LEV.y + .01, "z_menton": _LEV.z - .05,
           "centre_tete": Vector((0, Y_OREILLE, (_OG.z + _OD.z) / 2 + .03))}

A.garder_le_corps(corps)

# ---------- la peau : l'image de MakeHuman ramenée au teint de la fiche (on garde ses variations : lèvres, joues, creux) ----------
peau_img = A.lire_image(texture("skins", F["peau"]["image"], F["peau"]["image"] + ".mhmat"), flou=2)
px = A.couleurs_par_uv(corps, peau_img)[:, :3]
moy = px.mean(axis=0)
teint = np.asarray(hx(F["peau"]["teint"]))
var = F["peau"].get("variation", 0.7)
cols = teint * np.power(np.clip(px / moy, 0.05, 3), var)

# le cuir chevelu prend la couleur des cheveux (sous la coupe, ou une coupe rase)
coul_cheveux = np.asarray(hx(CH.get("couleur", "#2A2420")))
for i in A.groupe_nomme(corps, "scalp"):
    cols[i] = cols[i] * (1 - CH.get("ras", 0.85)) + coul_cheveux * CH.get("ras", 0.85)


# ---------- la barbe : une zone du visage, bords fondus ----------
def lisse(a, b, x):
    t = min(1, max(0, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)


B = F.get("barbe") or {}
if B.get("force", 0) > 0:
    levres = set(A.groupe_nomme(corps, "lips"))
    coul_barbe = np.asarray(hx(B.get("couleur", CH.get("couleur", "#2A2420"))))
    tete_ids = A.groupe_poids(corps, ["head", "neck_01"], 0.3)
    for i in tete_ids:
        if i in levres:
            continue
        p = corps.matrix_world @ corps.data.vertices[i].co
        hz = (p.z - BOUCHE.z) / (OEIL.z - BOUCHE.z)          # 0 à la bouche, 1 aux yeux
        ax = min(1.2, abs(p.x) / X_OREILLE)                     # 0 au milieu, 1 aux oreilles
        yr = (p.y - BOUCHE.y) / (Y_OREILLE - BOUCHE.y)          # 0 devant (bouche), 1 au niveau des oreilles
        haut = 0.2 + 0.16 * lisse(0.3, 0.7, ax) + B.get("favoris", 0.25) * lisse(0.72, 0.95, ax)   # moustache, joues, favoris
        w = lisse(haut + 0.05, haut - 0.05, hz)                 # sous la ligne du haut
        w *= 1 - lisse(0.1, 0.16, hz) * lisse(-0.004, -0.014, p.y - BOUCHE.y) * lisse(0.35, 0.2, ax)   # pas le nez (il avance devant la bouche)
        w *= lisse(-1.75, -1.35, hz)                            # jusqu'au haut du cou
        w *= lisse(1.12, 0.95, yr)                              # pas derrière les oreilles
        w *= 1 - lisse(0.55, 0.9, yr) * lisse(-0.6, -1.2, hz)   # pas la nuque
        if w > 0:
            k = B["force"] * w
            cols[i] = cols[i] * (1 - k) + coul_barbe * k
A.ecrire_couleurs(corps, cols)

# ---------- sourcils et cils imprimés sur la peau ----------
visage = A.groupe_poids(corps, ["head"], 0.3)
n1 = A.projeter(corps, visage, sourcils, A.lire_image(texture("eyebrows", F["sourcils"], F["sourcils"] + ".mhmat"), flou=4),
                hx(F.get("couleur_sourcils", CH.get("couleur", "#2A2420"))), force=F.get("force_sourcils", 1.3))
n2 = A.projeter(corps, visage, cils, A.lire_image(texture("eyelashes", "eyelashes01", "eyelashes01.mhmat"), flou=4),
                hx("#2A1E16"), force=0.45, portee=0.004)
print("IMPRIME sourcils", n1, "cils", n2)


# ---------- (étape 5) les zones du corps, pour la garde-robe ; plus de tenue peinte : seul un sous-vêtement sombre au bassin ----------
import habits as H  # noqa: E402
ZONES = H.zones(corps, rig)
cols = A.couleurs(corps)
for i, z in enumerate(ZONES):
    if int(z) == H.Z["bassin"]:
        cols[i] = hx("#2A2A30")
A.ecrire_couleurs(corps, cols)

# la version fine peinte sert de modèle de couleurs aux versions allégées
source = corps.copy()
source.data = corps.data.copy()

# ---------- les yeux ----------
COUL_IRIS, PUPILLE, BLANC = np.asarray(hx(F.get("yeux", "#5A3C26"))), np.asarray(hx("#121214")), np.asarray(hx("#EDE8DF"))
def peindre_yeux(o):
    g = [Vector(), Vector()]
    n = [0, 0]
    for v in o.data.vertices:
        p = o.matrix_world @ v.co
        k = 0 if p.x > 0 else 1
        g[k] += p
        n[k] += 1
    centres = [g[0] / n[0], g[1] / n[1]]
    cols = []
    for v in o.data.vertices:
        p = o.matrix_world @ v.co
        d = (p - centres[0 if p.x > 0 else 1]).normalized()
        a = math.degrees(math.acos(max(-1, min(1, -d.y))))
        cols.append(PUPILLE if a < 8 else COUL_IRIS * (0.75 + 0.25 * a / 21) if a < 21 else BLANC)
    A.ecrire_couleurs(o, cols)
peindre_yeux(yeux)
peindre_yeux(yeux_bas)

# ---------- les cheveux : la coupe de MakeHuman, pleine (aucune transparence), aux reflets de son image ----------
if cheveux:
    tab = A.lire_image(texture("hair", CH["modele"], CH["modele"] + ".mhmat"), flou=4)
    c = A.couleurs_par_uv(cheveux, tab)
    lum = c[:, :3].mean(axis=1)
    lum = lum / max(1e-3, np.percentile(lum[c[:, 3] > 0.3], 60) if (c[:, 3] > 0.3).any() else lum.mean())
    A.ecrire_couleurs(cheveux, [coul_cheveux * min(1.35, max(0.55, l)) ** 0.6 for l in lum])
    cheveux30 = cheveux.copy()
    cheveux30.data = cheveux.data.copy()
    bpy.context.collection.objects.link(cheveux30)

# ---------- les versions ----------
for o in (sourcils, cils):
    bpy.data.objects.remove(o, do_unlink=True)
VISAGE = F.get("triangles_visage", 5000)
cheveux_tri = min(1400, A.triangles(cheveux)) if cheveux else 0
A.alleger_zones(corps, [(lambda o: A.groupe_poids(o, ["head"], 0.5), VISAGE),
                        (lambda o: sorted(set(range(len(o.data.vertices))) - set(A.groupe_poids(o, ["head"], 0.5))),
                         BUDGET_PROCHE - VISAGE - cheveux_tri - 720)])
tete_ids = set(A.groupe_poids(corps, ["head"], 0.5))
print("REPARTITION triangles du visage", sum(1 for p in corps.data.polygons if all(v in tete_ids for v in p.vertices)), "sur", A.triangles(corps))
A.transferer_couleurs(source, corps)
A.alleger(yeux, 0.35)
A.alleger(yeux_bas, 1)
A.alleger(moyen, 0.62)
A.alleger(bas, 0.4)
A.transferer_couleurs(source, moyen)
A.transferer_couleurs(source, bas)
if cheveux:
    A.alleger(cheveux, min(1, 1400 / max(1, A.triangles(cheveux))))
    A.alleger(cheveux30, min(1, 350 / max(1, A.triangles(cheveux30))))
for o in [corps, yeux, yeux_bas, moyen, bas] + ([cheveux, cheveux30] if cheveux else []):
    A.sans_matiere(o)

H.transferer_attribut(source, corps, "_zone")
H.transferer_attribut(source, moyen, "_zone")
H.transferer_attribut(source, bas, "_zone")
for o in (yeux, yeux_bas):
    H.poser_attribut(o, "_zone", [H.Z["oeil"]] * len(o.data.vertices))
if cheveux:
    for o in (cheveux, cheveux30):
        H.poser_attribut(o, "_zone", [H.Z["cheveux"]] * len(o.data.vertices))
A.joindre(corps, [yeux] + ([cheveux] if cheveux else []))
A.joindre(moyen, [yeux_bas] + ([cheveux30] if cheveux else []))
corps.name, moyen.name, bas.name = "proche", "loin30", "loin100"
for o in (corps, moyen, bas):
    A.ombrer(o, [x for x in (corps, moyen, bas) if x is not o])
    m = o.matrix_world.copy()
    o.parent = rig
    o.matrix_world = m
    for p in o.data.polygons:
        p.use_smooth = True

A.animer_attente(rig)
A.exporter_glb(SORTIE, [corps, moyen, bas], rig)
print("COUREUR", F["nom"], {o.name: A.triangles(o) for o in (corps, moyen, bas)}, "->", SORTIE)
if "--garde-robe" in ARGS:   # (étape 5) la garde-robe de ce corps, dans un .glb à part
    bpy.context.collection.objects.link(source)
    source.hide_render = True
    sortie_h = os.path.abspath(ARGS[ARGS.index("--garde-robe") + 1])
    print("HABITS", H.fabriquer(source, rig, REPERES, sortie_h, [moyen, bas, source]), "->", sortie_h)
