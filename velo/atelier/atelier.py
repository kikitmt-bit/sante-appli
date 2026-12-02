"""L'atelier du personnage (velo/PERSONNAGE.md) : les gestes communs, lancés DANS Blender (bpy) par les recettes de ce dossier.

Blender 5.2 portable (C:/Users/kikit/Android/blender-5.2.5-windows-arm64) avec le module MPFB de MakeHuman (données CC0) installé dans
le profil de Blender (PERSONNAGE.md, « La base du corps »). Unités : le mètre. Blender : Z en haut, le personnage regarde vers -Y, sa
gauche est en +X. Après l'export glTF : Y en haut, il regarde vers +Z.
Couleurs : la valeur « écran » des couleurs de la DA (`#E5473A` → 0,898 0,278 0,227), écrite telle quelle (attribut FLOAT_COLOR, que
l'export glTF ne convertit pas) : le jeu l'affiche sans conversion, comme le monde de `riviere/da/index.html`.
"""
import math
import os

import bmesh
import bpy
from mathutils import Quaternion, Vector

from bl_ext.user_default.mpfb.services.humanservice import HumanService
from bl_ext.user_default.mpfb.services.locationservice import LocationService
from bl_ext.user_default.mpfb.services.targetservice import TargetService


def hexa(h):
    h = h.lstrip("#")
    return tuple(int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))


def vider_scene():
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o, do_unlink=True)
    for coll in (bpy.data.meshes, bpy.data.materials, bpy.data.armatures, bpy.data.actions, bpy.data.images):
        for d in list(coll):
            coll.remove(d)


def _noms_cible(nom):
    """« cheek-bones-incr » → les deux côtés (l-…, r-…) quand la cible n'existe qu'en double."""
    if TargetService.target_full_path(nom) and os.path.basename(TargetService.target_full_path(nom)).startswith(nom):
        return [nom]
    return ["l-" + nom, "r-" + nom]


def creer_humain(macros, cibles=None):
    """Le corps de base de MakeHuman, réglé (genre, âge, muscle, poids, taille, proportions, origines), puis les cibles de détail
    ({nom: poids}, ex. "nose-scale-vert-incr": 0.4 ; sans « l- / r- », les deux côtés), figé (plus de clés de forme), pieds au sol."""
    detail = TargetService.get_default_macro_info_dict()
    for k, v in macros.items():
        if k == "race":
            detail["race"].update(v)
        else:
            detail[k] = v
    corps = HumanService.create_human(mask_helpers=False, detailed_helpers=True, extra_vertex_groups=True, scale=0.1, macro_detail_dict=detail)
    for nom, poids in (cibles or {}).items():
        for n in _noms_cible(nom):
            p = TargetService.target_full_path(n)
            if not p:
                raise IOError("cible inconnue de MakeHuman : " + n)
            TargetService.load_target(corps, p, weight=poids)
    TargetService.bake_targets(corps)
    bas = min(v.co.z for v in corps.data.vertices if corps.vertex_groups["body"].index in [g.group for g in v.groups])
    for v in corps.data.vertices:
        v.co.z -= bas
    return corps


def hauteur(corps):
    g = corps.vertex_groups["body"].index
    zs = [v.co.z for v in corps.data.vertices if g in [x.group for x in v.groups]]
    return max(zs) - min(zs)


def reglage_taille(macros, metres, cibles=None, essais=8):
    """Le réglage « height » de MakeHuman qui donne cette taille (en mètres, du talon au sommet du crâne), par dichotomie."""
    bas, haut = 0.0, 1.0
    for _ in range(essais):
        milieu = (bas + haut) / 2
        vider_scene()
        if hauteur(creer_humain(dict(macros, height=milieu), cibles)) < metres:
            bas = milieu
        else:
            haut = milieu
    vider_scene()
    return (bas + haut) / 2


def chemin_donnee(*morceaux):
    """Un fichier du pack système (yeux, corps allégés…), dans les données de MPFB."""
    for base in (LocationService.get_user_data(""), LocationService.get_mpfb_data("")):
        p = os.path.join(base, *morceaux)
        if os.path.exists(p):
            return p
    raise IOError("introuvable dans les données de MakeHuman : " + "/".join(morceaux))


def ajouter_asset(corps, morceaux, sorte):
    """Un asset ajusté au corps et accroché au squelette (poids interpolés depuis le corps)."""
    obj = HumanService.add_mhclo_asset(chemin_donnee(*morceaux), corps, asset_type=sorte, subdiv_levels=0)
    for m in list(obj.modifiers):
        if m.type == "SUBSURF":
            obj.modifiers.remove(m)
    return obj


def garder_le_corps(corps):
    """Retire les surfaces d'aide de MakeHuman (collant, jupe, cheveux…) : il ne reste que la peau."""
    g = corps.vertex_groups["body"].index
    bm = bmesh.new()
    bm.from_mesh(corps.data)
    dl = bm.verts.layers.deform.active
    bm.verts.ensure_lookup_table()
    a_jeter = [v for v in bm.verts if g not in v[dl]]
    bmesh.ops.delete(bm, geom=a_jeter, context="VERTS")
    bm.to_mesh(corps.data)
    bm.free()


def _appliquer_en_premier(obj, mod):
    obj.modifiers.move(len(obj.modifiers) - 1, 0)
    with bpy.context.temp_override(object=obj, active_object=obj, selected_objects=[obj]):
        bpy.ops.object.modifier_apply(modifier=mod.name)


def alleger(obj, rapport):
    """Moins de triangles (les poids des os suivent) ; symétrique, puis tout en triangles."""
    if rapport < 1:
        m = obj.modifiers.new("alleger", "DECIMATE")
        m.ratio = rapport
        m.use_symmetry = True
        m.symmetry_axis = "X"
        _appliquer_en_premier(obj, m)
    m = obj.modifiers.new("triangles", "TRIANGULATE")
    _appliquer_en_premier(obj, m)


def joindre(principal, autres):
    with bpy.context.temp_override(active_object=principal, selected_editable_objects=[principal] + autres, object=principal):
        bpy.ops.object.join()
    return principal


def sans_matiere(obj):
    obj.data.materials.clear()


def triangles(obj):
    return sum(len(p.vertices) - 2 for p in obj.data.polygons)


def poids(obj, v):
    """{nom d'os: poids} d'un sommet."""
    noms = {g.index: g.name for g in obj.vertex_groups}
    return {noms[g.group]: g.weight for g in v.groups if g.weight > 0.001 and g.group in noms}


def cuire_ombre(obj, autres, distance=0.12, echantillons=48):
    """L'ombre des creux (occlusion ambiante) calculée par Cycles et rangée dans un attribut de sommet « ao » (0 = au fond d'un creux)."""
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.device = "CPU"
    sc.cycles.samples = echantillons
    sc.render.bake.target = "VERTEX_COLORS"
    if sc.world is None:
        sc.world = bpy.data.worlds.new("monde")
    sc.world.light_settings.distance = distance
    for o in autres:
        o.hide_render = True
    attr = obj.data.color_attributes.new("ao", "FLOAT_COLOR", "POINT")
    obj.data.color_attributes.active_color = attr
    for o in bpy.context.view_layer.objects:
        o.select_set(False)
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.bake(type="AO")
    for o in autres:
        o.hide_render = False
    return [attr.data[i].color[0] for i in range(len(obj.data.vertices))]


def peindre(obj, couleur_de, ao=None, force_ao=0.55):
    """La couleur de chaque sommet (couleur_de(obj, v) → (r, g, b)) assombrie par l'ombre des creux, dans l'attribut « couleur »."""
    for a in list(obj.data.color_attributes):
        obj.data.color_attributes.remove(a)
    attr = obj.data.color_attributes.new("couleur", "FLOAT_COLOR", "POINT")
    for v in obj.data.vertices:
        r, g, b = couleur_de(obj, v)
        k = 1.0 if ao is None else (1 - force_ao) + force_ao * ao[v.index] ** 0.8
        attr.data[v.index].color = (r * k, g * k, b * k, 1.0)
    obj.data.color_attributes.active_color = attr
    obj.data.color_attributes.render_color_index = obj.data.color_attributes.active_color_index


def tourner(pb, axe, angle_deg):
    """Pose un os tourné de angle_deg autour d'un axe donné dans le repère du squelette AU REPOS (axe qui suit ensuite l'os parent)."""
    r = pb.bone.matrix_local.to_quaternion()
    q = Quaternion(Vector(axe).normalized(), math.radians(angle_deg))
    pb.rotation_mode = "QUATERNION"
    pb.rotation_quaternion = r.inverted() @ q @ r


def exporter_glb(chemin, objets, armature):
    for o in bpy.context.view_layer.objects:
        o.select_set(False)
    for o in objets + [armature]:
        o.select_set(True)
    bpy.context.view_layer.objects.active = armature
    os.makedirs(os.path.dirname(chemin), exist_ok=True)
    bpy.ops.export_scene.gltf(
        filepath=chemin, export_format="GLB", use_selection=True,
        export_texcoords=False, export_normals=True, export_tangents=False,
        export_materials="NONE", export_vertex_color="ACTIVE", export_all_vertex_colors=False,
        export_active_vertex_color_when_no_material=True,
        export_skins=True, export_animations=True, export_animation_mode="ACTIONS", export_morph=False,
        export_optimize_animation_size=True, export_optimize_animation_keep_anim_armature=False,
        export_apply=False, export_yup=True, export_extras=False, export_attributes=True)   # (étape 5) « _zone », « _canal », « _ombre »


# ---------------------------------------------------------------------------------------------------------------------------------
# Étape 2 (le corps et le visage) : couleurs tirées des images de MakeHuman, puis rangées dans les sommets (aucune image dans le jeu)
# ---------------------------------------------------------------------------------------------------------------------------------
import numpy as np  # noqa: E402
from mathutils.bvhtree import BVHTree  # noqa: E402
from mathutils.interpolate import poly_3d_calc  # noqa: E402


def lire_image(chemin, flou=1):
    """Une image en tableau (lignes du bas vers le haut, comme les UV de Blender), valeurs brutes 0..1 ; flou = côté du bloc moyenné."""
    img = bpy.data.images.load(chemin, check_existing=True)
    w, h = img.size
    a = np.empty(w * h * 4, np.float32)
    img.pixels.foreach_get(a)
    a = a.reshape(h, w, 4)
    if flou > 1:
        a = a[:h - h % flou, :w - w % flou].reshape(h // flou, flou, w // flou, flou, 4).mean(axis=(1, 3))
    return a


def lire(tab, u, v):
    h, w = tab.shape[:2]
    return tab[min(h - 1, max(0, int(v % 1.0 * h))), min(w - 1, max(0, int(u % 1.0 * w)))]


def couleurs_par_uv(obj, tab):
    """La couleur (r, g, b, a) de chaque sommet : la moyenne des points de l'image vus par ses coins (UV)."""
    uv = obj.data.uv_layers.active.data
    som = np.zeros((len(obj.data.vertices), 4))
    n = np.zeros(len(obj.data.vertices))
    for p in obj.data.polygons:
        for li, vi in zip(p.loop_indices, p.vertices):
            u = uv[li].uv
            som[vi] += lire(tab, u.x, u.y)
            n[vi] += 1
    return som / np.maximum(n, 1)[:, None]


def ecrire_couleurs(obj, cols):
    """Range des couleurs (liste de (r, g, b)) dans l'attribut « couleur » (valeurs « écran », sans conversion à l'export)."""
    for a in list(obj.data.color_attributes):
        obj.data.color_attributes.remove(a)
    attr = obj.data.color_attributes.new("couleur", "FLOAT_COLOR", "POINT")
    flat = np.ones((len(obj.data.vertices), 4), np.float32)
    flat[:, :3] = np.clip(np.asarray(cols, np.float32)[:, :3], 0, 1)
    attr.data.foreach_set("color", flat.ravel())
    obj.data.color_attributes.active_color = attr
    obj.data.color_attributes.render_color_index = obj.data.color_attributes.active_color_index


def couleurs(obj):
    a = obj.data.color_attributes["couleur"]
    flat = np.empty(len(obj.data.vertices) * 4, np.float32)
    a.data.foreach_get("color", flat)
    return flat.reshape(-1, 4)[:, :3].copy()


def _bvh(obj):
    me = obj.data
    mw = obj.matrix_world
    pts = [mw @ v.co for v in me.vertices]
    return BVHTree.FromPolygons(pts, [list(p.vertices) for p in me.polygons]), pts


def projeter(cible, sommets, source, tab, couleur, force=1.0, portee=0.012):
    """« Imprime » une carte de MakeHuman (sourcils, cils) sur la peau : chaque sommet de la peau prend le point le plus proche de la
    carte, lit sa transparence dans l'image (déjà floutée) et se teinte de « couleur » d'autant. Renvoie le nombre de sommets touchés."""
    bvh, pts = _bvh(source)
    uvl = source.data.uv_layers.active.data
    cols = couleurs(cible)
    mw = cible.matrix_world
    touches = 0
    for i in sommets:
        loc, _n, pi, _d = bvh.find_nearest(mw @ cible.data.vertices[i].co, portee)
        if loc is None:
            continue
        p = source.data.polygons[pi]
        w = poly_3d_calc([pts[k] for k in p.vertices], loc)
        u = sum(uvl[li].uv.x * wk for li, wk in zip(p.loop_indices, w))
        v = sum(uvl[li].uv.y * wk for li, wk in zip(p.loop_indices, w))
        a = float(lire(tab, u, v)[3]) * force
        if a > 0.01:
            cols[i] = cols[i] * (1 - min(1, a)) + np.asarray(couleur) * min(1, a)
            touches += 1
    ecrire_couleurs(cible, cols)
    return touches


def transferer_couleurs(source, cible):
    """Les couleurs d'un modèle peint (la version fine) recopiées sur un autre posé au même endroit (versions allégées)."""
    bvh, pts = _bvh(source)
    src = couleurs(source)
    cols = np.zeros((len(cible.data.vertices), 3))
    mw = cible.matrix_world
    for v in cible.data.vertices:
        loc, _n, pi, _d = bvh.find_nearest(mw @ v.co)
        p = source.data.polygons[pi]
        w = poly_3d_calc([pts[k] for k in p.vertices], loc)
        cols[v.index] = sum(src[k] * wk for k, wk in zip(p.vertices, w))
    ecrire_couleurs(cible, cols)


def ombrer(obj, autres, force=0.55, distance=0.12, echantillons=48):
    """Multiplie la couleur par l'ombre des creux (cuite par Cycles sur ce seul modèle, les « autres » cachés)."""
    base = couleurs(obj)
    ao = np.asarray(cuire_ombre(obj, autres, distance, echantillons))
    k = (1 - force) + force * np.power(np.clip(ao, 0, 1), 0.8)
    ecrire_couleurs(obj, base * k[:, None])


def groupe_poids(obj, os_noms, seuil=0.5):
    """Les sommets dont le poids cumulé sur ces os dépasse le seuil."""
    idx = {obj.vertex_groups[n].index for n in os_noms if n in obj.vertex_groups}
    return [v.index for v in obj.data.vertices if sum(g.weight for g in v.groups if g.group in idx) >= seuil]


def groupe_nomme(obj, nom):
    if nom not in obj.vertex_groups:
        return []
    g = obj.vertex_groups[nom].index
    return [v.index for v in obj.data.vertices if any(x.group == g and x.weight > 0.5 for x in v.groups)]


def centre_groupe(obj, nom):
    s = [obj.matrix_world @ obj.data.vertices[i].co for i in groupe_nomme(obj, nom)]
    return sum(s, Vector()) / len(s)


def alleger_protege(obj, rapport, proteger, nom="garder", poids=1.0):
    """Comme alleger(), en épargnant les sommets « proteger » (le visage) : ils gardent leur finesse."""
    g = obj.vertex_groups.get(nom) or obj.vertex_groups.new(name=nom)
    g.add(list(range(len(obj.data.vertices))), 0.0, "REPLACE")
    g.add(list(proteger), poids, "REPLACE")
    m = obj.modifiers.new("alleger", "DECIMATE")
    m.ratio = rapport
    m.use_symmetry = True
    m.symmetry_axis = "X"
    m.vertex_group = nom
    m.invert_vertex_group = True
    m.vertex_group_factor = 1.0
    _appliquer_en_premier(obj, m)
    obj.vertex_groups.remove(obj.vertex_groups[nom])
    m = obj.modifiers.new("triangles", "TRIANGULATE")
    _appliquer_en_premier(obj, m)


def alleger_zones(obj, zones):
    """Allège zone par zone : zones = [(choisir(obj) → sommets, triangles voulus dans la zone)]. Le groupe de sommets du DECIMATE
    sert de masque (mesuré le 2/12 : poids 1 = peut être allégé, poids 0 = intact ; le facteur ne change rien)."""
    for choisir, voulu in zones:
        ids = set(choisir(obj))
        tot = triangles(obj)
        dans = sum(len(p.vertices) - 2 for p in obj.data.polygons if all(v in ids for v in p.vertices))
        if dans <= voulu or not ids:
            continue
        g = obj.vertex_groups.new(name="zone")
        g.add(list(range(len(obj.data.vertices))), 0.0, "REPLACE")
        g.add(list(ids), 1.0, "REPLACE")
        m = obj.modifiers.new("alleger", "DECIMATE")
        m.ratio = (tot - (dans - voulu)) / tot
        m.use_symmetry = True
        m.symmetry_axis = "X"
        m.vertex_group = "zone"
        _appliquer_en_premier(obj, m)
        obj.vertex_groups.remove(obj.vertex_groups["zone"])
    m = obj.modifiers.new("triangles", "TRIANGULATE")
    _appliquer_en_premier(obj, m)


def animer_attente(rig):
    """L'animation « attente » (6 s qui bouclent) : il respire, regarde autour, se balance un peu ; bras le long du corps."""
    sc = bpy.context.scene
    sc.render.fps = 30
    sc.frame_start, sc.frame_end = 0, 180
    rig.animation_data_create()
    rig.animation_data.action = bpy.data.actions.new("attente")
    pb = rig.pose.bones
    n_img = 180
    noms = ("upperarm_l", "upperarm_r", "lowerarm_l", "lowerarm_r", "spine_03", "clavicle_l", "clavicle_r", "head", "neck_01", "pelvis", "spine_01")
    for f in range(0, n_img + 1, 6):
        t = f / n_img * 2 * math.pi
        souffle = math.sin(t * 3)
        regard = math.sin(t) * 0.8 + math.sin(t * 2 + 1) * 0.2
        balance = math.sin(t + 0.6)
        tourner(pb["upperarm_l"], (0, 1, 0), 34 + 1.5 * souffle)
        tourner(pb["upperarm_r"], (0, 1, 0), -34 - 1.5 * souffle)
        tourner(pb["lowerarm_l"], (1, 0, 0), 12)
        tourner(pb["lowerarm_r"], (1, 0, 0), 12)
        tourner(pb["spine_03"], (1, 0, 0), 1.6 * souffle)
        tourner(pb["clavicle_l"], (0, 1, 0), -1.2 * souffle)
        tourner(pb["clavicle_r"], (0, 1, 0), 1.2 * souffle)
        tourner(pb["head"], (0, 0, 1), 28 * regard)
        tourner(pb["neck_01"], (1, 0, 0), 3 * math.sin(t * 2))
        tourner(pb["pelvis"], (0, 1, 0), 2.2 * balance)
        tourner(pb["spine_01"], (0, 1, 0), -1.6 * balance)
        for n in noms:
            pb[n].keyframe_insert("rotation_quaternion", frame=f)
    for b in pb:
        b.rotation_quaternion = (1, 0, 0, 0)
