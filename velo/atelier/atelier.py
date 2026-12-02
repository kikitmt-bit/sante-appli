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


def creer_humain(macros):
    """Le corps de base de MakeHuman, réglé (genre, âge, muscle, poids, taille, proportions, origines) puis figé (plus de clés de forme)."""
    detail = TargetService.get_default_macro_info_dict()
    for k, v in macros.items():
        if k == "race":
            detail["race"].update(v)
        else:
            detail[k] = v
    corps = HumanService.create_human(mask_helpers=False, detailed_helpers=True, extra_vertex_groups=True, scale=0.1, macro_detail_dict=detail)
    TargetService.bake_targets(corps)
    return corps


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
        export_apply=False, export_yup=True, export_extras=False)
