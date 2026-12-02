"""Étape 5 du plan du personnage (velo/PERSONNAGE.md) : la garde-robe, fabriquée dans Blender à partir du corps du coureur.

Appelé par coureur.py (`-- fiche.json corps.glb --garde-robe habits.glb`). Principe :
- **les zones du corps** (`zones`) : chaque sommet du corps reçoit un numéro de zone (tête, cou, torse, bassin, cuisses, genou, mollets,
  cheville, pied, épaule, bras, coude, avant-bras, poignet, main, doigts, cheveux, yeux) d'après l'os qui le porte et sa place le long
  de cet os ; rangé dans l'attribut « _zone » (exporté : le jeu s'en sert pour cacher la peau sous les habits) ;
- **les habits moulants** (maillot, cuissard, veste, gants, chaussettes, chaussures) sont **une copie de la peau** du coureur sur leurs
  zones (un peu plus large que la partie cachée), poussée vers l'extérieur de quelques millimètres : ils épousent le corps et suivent
  ses os (mêmes poids) ; le casque et les lunettes sont modelés par le code ;
- **les couleurs** : chaque sommet d'un habit porte un **canal** (0 principal, 1 secondaire, 2 liseré, 3 fixe : fermeture, semelle,
  verres) dans « _canal », et l'ombre des creux dans « _ombre » : le jeu repeint l'habit dans n'importe quel coloris
  (couleur = coloris[canal] × ombre) ; « couleur » garde le coloris par défaut ;
- un habit = un maillage « h_<id> » dans un .glb à part (même squelette que le corps).
Épaisseurs (de la peau vers l'extérieur) : chaussettes 2 mm < cuissard 3 < maillot 5 < gants 3 < veste 11 < chaussures 7 < casque 22.
"""
import math

import bmesh
import bpy
import numpy as np
from mathutils import Vector

import atelier as A

NOMS_ZONES = ["tete", "cou", "torse", "bassin", "cuisse1", "cuisse2", "genou", "mollet", "mollet2", "cheville", "pied",
              "epaule", "bras", "coude", "avbras", "poignet", "main", "doigts", "cheveux", "oeil"]
Z = {n: i for i, n in enumerate(NOMS_ZONES)}

# le catalogue fabriqué : id → emplacement, zones cachées, coque (zones + anneaux d'élargissement ; « vers » : élargir seulement
# vers ces zones), épaisseur, triangles visés, motif, coloris par défaut [principal, secondaire, liseré, fixe]
HABITS = {
    "maillot_classique": dict(place="maillot", cache=["torse", "epaule"], coque=[(["torse", "epaule"], 1), (["torse"], 4, ["bassin"])],
                              ecart=.005, tri=2200, motif="classique", coloris=["#E5473A", "#F4F1EA", "#F4F1EA", "#2A2A30"]),
    "maillot_bicolore": dict(place="maillot", cache=["torse", "epaule"], coque=[(["torse", "epaule"], 1), (["torse"], 4, ["bassin"])],
                             ecart=.005, tri=2200, motif="bicolore", coloris=["#1E2B48", "#F2C94C", "#F4F1EA", "#15151A"]),
    "maillot_flancs": dict(place="maillot", cache=["torse", "epaule", "bras"], coque=[(["torse", "epaule", "bras"], 1), (["torse"], 4, ["bassin"])],
                           ecart=.005, tri=2300, motif="flancs", coloris=["#F4F1EA", "#2E8B57", "#2E8B57", "#15151A"]),
    "maillot_long": dict(place="maillot", cache=["torse", "epaule", "bras", "coude", "avbras"],
                         coque=[(["torse", "epaule", "bras", "coude", "avbras"], 1), (["torse"], 4, ["bassin"])],
                         ecart=.005, tri=2400, motif="classique", coloris=["#2F3E5C", "#E5473A", "#E5473A", "#15151A"]),
    "cuissard_court": dict(place="cuissard", cache=["bassin", "cuisse1", "cuisse2"], coque=[(["bassin", "cuisse1", "cuisse2"], 1), (["bassin"], 3, ["torse"])],
                           ecart=.003, tri=1300, motif="uni", coloris=["#1B1D26", "#3A3D48", "#E5473A", "#1B1D26"]),
    "cuissard_bande": dict(place="cuissard", cache=["bassin", "cuisse1", "cuisse2"], coque=[(["bassin", "cuisse1", "cuisse2"], 1), (["bassin"], 3, ["torse"])],
                           ecart=.003, tri=1300, motif="bande", coloris=["#1B1D26", "#E5473A", "#E5473A", "#1B1D26"]),
    "corsaire": dict(place="cuissard", cache=["bassin", "cuisse1", "cuisse2", "genou", "mollet"],
                     coque=[(["bassin", "cuisse1", "cuisse2", "genou", "mollet"], 1), (["bassin"], 3, ["torse"])],
                     ecart=.003, tri=1500, motif="uni", coloris=["#1B1D26", "#3A3D48", "#F4F1EA", "#1B1D26"]),
    "collant": dict(place="cuissard", cache=["bassin", "cuisse1", "cuisse2", "genou", "mollet", "mollet2"],
                    coque=[(["bassin", "cuisse1", "cuisse2", "genou", "mollet", "mollet2"], 1), (["bassin"], 3, ["torse"])],
                    ecart=.003, tri=1700, motif="bande", coloris=["#1B1D26", "#3A3D48", "#F4F1EA", "#1B1D26"]),
    "gilet": dict(place="veste", cache=[], coque=[(["torse"], 1), (["torse"], 3, ["cou"]), (["torse"], 4, ["bassin"])],
                  ecart=.011, tri=1500, motif="zip", coloris=["#F2E94E", "#2A2A30", "#2A2A30", "#2A2A30"]),
    "coupe_vent": dict(place="veste", cache=[], coque=[(["torse", "epaule", "bras", "coude", "avbras"], 1), (["torse"], 3, ["cou"]), (["torse"], 4, ["bassin"])],
                       ecart=.011, tri=2200, motif="zip", coloris=["#3C6E91", "#20303F", "#F4F1EA", "#20303F"]),
    "mitaines": dict(place="gants", cache=["main"], coque=[(["main"], 1)], ecart=.003, tri=300, motif="uni",
                     coloris=["#1B1D26", "#3A3D48", "#E5473A", "#1B1D26"]),
    "chaussettes_basses": dict(place="chaussettes", cache=["cheville", "pied"], coque=[(["cheville", "pied"], 1)], ecart=.002, tri=320,
                               motif="haut", coloris=["#F4F1EA", "#E5473A", "#E5473A", "#F4F1EA"]),
    "chaussettes_hautes": dict(place="chaussettes", cache=["mollet2", "cheville", "pied"], coque=[(["mollet2", "cheville", "pied"], 1)], ecart=.002,
                               tri=420, motif="haut", coloris=["#1B1D26", "#F4F1EA", "#F4F1EA", "#1B1D26"]),
    "chaussures_route": dict(place="chaussures", cache=["pied"], coque=[(["pied"], 1)], ecart=.007, tri=700, motif="chaussure",
                             coloris=["#F4F1EA", "#1B1D26", "#E5473A", "#15151A"]),
    "casque_route": dict(place="casque", cache=["cheveux"], fabrique="casque", tri=1100, motif="casque",
                         coloris=["#F4F1EA", "#2A2A30", "#E5473A", "#15151A"]),
    "casque_aero": dict(place="casque", cache=["cheveux"], fabrique="casque", aero=True, tri=1100, motif="casque_lisse",
                        coloris=["#1E2B48", "#F4F1EA", "#F4F1EA", "#15151A"]),
    "lunettes_sport": dict(place="lunettes", cache=[], fabrique="lunettes", tri=300, motif="lunettes",
                           coloris=["#F4F1EA", "#3F5A7A", "#E5473A", "#2A3A4E"]),
}


def zones(corps, rig):
    """Le numéro de zone de chaque sommet du corps (attribut « _zone »), d'après l'os dominant et la place le long de cet os."""
    os_ = {b.name: b for b in rig.data.bones}
    seg = {n: (rig.matrix_world @ b.head_local, rig.matrix_world @ b.tail_local) for n, b in os_.items()}
    z_taille = seg["spine_01"][0].z
    noms = {g.index: g.name for g in corps.vertex_groups}
    vals = np.zeros(len(corps.data.vertices), np.float32)
    for v in corps.data.vertices:
        best, bw = None, 0.0
        for g in v.groups:
            n = noms.get(g.group)
            if n in os_ and g.weight > bw:
                best, bw = n, g.weight
        p = corps.matrix_world @ v.co

        def t(n):
            a, b = seg[n]
            d = b - a
            return max(0.0, min(1.0, (p - a).dot(d) / d.length_squared))
        if best is None:
            z = "torse"
        elif best == "head":
            z = "tete"
        elif best == "neck_01":
            z = "cou"
        elif best.startswith(("spine", "clavicle")):
            z = "torse"
        elif best == "pelvis":
            z = "torse" if p.z > z_taille else "bassin"
        elif best.startswith("thigh"):
            u = t(best)
            z = "cuisse1" if u < .5 else "cuisse2" if u < .84 else "genou"
        elif best.startswith("calf"):
            u = t(best)
            z = "genou" if u < .12 else "mollet" if u < .5 else "mollet2" if u < .8 else "cheville"
        elif best.startswith(("foot", "ball")):
            z = "pied"
        elif best.startswith("upperarm"):
            u = t(best)
            z = "epaule" if u < .5 else "bras" if u < .88 else "coude"
        elif best.startswith("lowerarm"):
            u = t(best)
            z = "coude" if u < .1 else "avbras" if u < .88 else "poignet"
        elif best.startswith("hand") or best == "thumb_01_l" or best == "thumb_01_r":
            z = "main"
        elif best.startswith(("index", "middle", "ring", "pinky", "thumb")):
            z = "doigts"
        else:
            z = "torse"
        vals[v.index] = Z[z]
    poser_attribut(corps, "_zone", vals)
    return vals


def poser_attribut(obj, nom, vals):
    if nom in obj.data.attributes:
        obj.data.attributes.remove(obj.data.attributes[nom])
    a = obj.data.attributes.new(nom, "FLOAT", "POINT")
    a.data.foreach_set("value", np.asarray(vals, np.float32))


def lire_attribut(obj, nom):
    a = obj.data.attributes[nom]
    out = np.empty(len(obj.data.vertices), np.float32)
    a.data.foreach_get("value", out)
    return out


def transferer_attribut(source, cible, nom):
    """Un attribut entier (zone) recopié du sommet le plus proche (jamais mélangé)."""
    from mathutils.kdtree import KDTree
    kd = KDTree(len(source.data.vertices))
    for v in source.data.vertices:
        kd.insert(source.matrix_world @ v.co, v.index)
    kd.balance()
    src = lire_attribut(source, nom)
    poser_attribut(cible, nom, [src[kd.find(cible.matrix_world @ v.co)[1]] for v in cible.data.vertices])


def _voisins(me):
    nb = [set() for _ in me.vertices]
    for e in me.edges:
        a, b = e.vertices
        nb[a].add(b)
        nb[b].add(a)
    return nb


def _elargir(ids, nb, n, vers=None, zone=None):
    s, front = set(ids), set(ids)
    for _ in range(n):
        neuf = set()
        for i in front:
            neuf |= nb[i]
        neuf -= s
        if vers is not None:
            neuf = {i for i in neuf if zone[i] in vers}
        s |= neuf
        front = neuf
    return s


def _anneaux_du_bord(obj):
    """La distance (en anneaux de sommets) au bord ouvert de l'habit : le liseré des manches, du col, des jambes."""
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    bord = {v.index for v in bm.verts if any(e.is_boundary for e in v.link_edges)}
    nb = [set() for _ in bm.verts]
    for e in bm.edges:
        a, b = e.verts[0].index, e.verts[1].index
        nb[a].add(b)
        nb[b].add(a)
    bm.free()
    d = np.full(len(nb), 99, np.float32)
    front = set(bord)
    for i in front:
        d[i] = 0
    k = 0
    while front and k < 8:
        k += 1
        neuf = set()
        for i in front:
            for j in nb[i]:
                if d[j] > k:
                    d[j] = k
                    neuf.add(j)
        front = neuf
    return d


def coque(source, ids, nom, ecart, rig):
    """Une copie de la peau sur ces sommets, poussée de « ecart » vers l'extérieur, accrochée au squelette (mêmes poids)."""
    me = source.data.copy()
    me.name = nom
    obj = bpy.data.objects.new(nom, me)
    bpy.context.collection.objects.link(obj)
    for g in source.vertex_groups:
        obj.vertex_groups.new(name=g.name)
    bm = bmesh.new()
    bm.from_mesh(me)
    bm.verts.ensure_lookup_table()
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.index not in ids], context="VERTS")
    bm.normal_update()
    for v in bm.verts:
        v.co += v.normal * ecart
    bm.to_mesh(me)
    bm.free()
    obj.parent = rig
    m = obj.modifiers.new("os", "ARMATURE")
    m.object = rig
    return obj


def _tube_tete(bm, deform, gi, pts, r, cotes=6):
    """Un petit tube (sangle, branche de lunettes) porté par l'os de la tête."""
    anneaux = []
    for i, p in enumerate(pts):
        t = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized()
        n = t.cross(Vector((0, 0, 1)) if abs(t.z) < .9 else Vector((1, 0, 0))).normalized()
        b = t.cross(n).normalized()
        ri = r[i] if isinstance(r, list) else r
        rn, rb = ri if isinstance(ri, tuple) else (ri, ri)
        anneau = []
        for k in range(cotes):
            a = 2 * math.pi * k / cotes
            v = bm.verts.new(p + n * rn * math.cos(a) + b * rb * math.sin(a))
            v[deform][gi] = 1.0
            anneau.append(v)
        anneaux.append(anneau)
    for a, b in zip(anneaux, anneaux[1:]):
        for k in range(cotes):
            bm.faces.new([a[k], a[(k + 1) % cotes], b[(k + 1) % cotes], b[k]])
    return [v for a in anneaux for v in a]


def fabriquer(source, rig, reperes, sortie, autres_caches):
    """Tous les habits du catalogue, peints, ombrés, exportés dans un .glb à part. reperes : positions utiles (yeux, oreilles, os)."""
    hx = A.hexa
    zone = lire_attribut(source, "_zone").astype(int)
    nb = _voisins(source.data)
    os_ = {b.name: b for b in rig.data.bones}
    def tete_de(n):
        return rig.matrix_world @ os_[n].head_local
    z_poitrine = tete_de("spine_03").z
    habits = []
    for hid, h in HABITS.items():
        if h.get("fabrique") == "casque":
            obj = _casque(source, zone, rig, reperes, hid, h)
        elif h.get("fabrique") == "lunettes":
            obj = _lunettes(source, rig, reperes, hid)
        else:
            ids = set()
            for spec in h["coque"]:
                zs, n = spec[0], spec[1]
                vers = {Z[x] for x in spec[2]} if len(spec) > 2 else None
                base = {i for i in range(len(zone)) if NOMS_ZONES[zone[i]] in zs}
                ids |= _elargir(base, nb, n, vers, zone)
            obj = coque(source, ids, "h_" + hid, h["ecart"], rig)
        # les canaux de couleur, à pleine finesse, puis l'allègement
        bord = _anneaux_du_bord(obj) if h.get("fabrique") != "lunettes" else np.full(len(obj.data.vertices), 99)
        zh = lire_attribut(obj, "_zone").astype(int) if "_zone" in obj.data.attributes else np.zeros(len(obj.data.vertices), int)
        canal = np.zeros(len(obj.data.vertices), np.float32)
        avant = lire_attribut(obj, "_canal") if "_canal" in obj.data.attributes else None
        for v in obj.data.vertices:
            canal[v.index] = _motif(h["motif"], obj.matrix_world @ v.co, v.normal, bord[v.index], NOMS_ZONES[zh[v.index]] if zh[v.index] < len(NOMS_ZONES) else "",
                                    z_poitrine, reperes, canal_actuel=None if avant is None else avant[v.index])
        poser_attribut(obj, "_canal", canal)
        if A.triangles(obj) > h["tri"]:
            A.alleger(obj, h["tri"] / A.triangles(obj))
        else:
            A.alleger(obj, 1)
        A.sans_matiere(obj)
        habits.append((hid, h, obj))
    # l'ombre des creux de chaque habit (le corps présent, les autres habits cachés), et la couleur par défaut
    for hid, h, obj in habits:
        canal = np.rint(lire_attribut(obj, "_canal")).astype(int).clip(0, 3)
        poser_attribut(obj, "_canal", canal.astype(np.float32))
        A.ecrire_couleurs(obj, [hx(h["coloris"][c]) for c in canal])
        ao = np.clip(np.asarray(A.cuire_ombre(obj, [o for _, _, o in habits if o is not obj] + autres_caches, .08, 24)), 0, 1)
        ombre = .55 + .45 * np.power(ao, .8)
        poser_attribut(obj, "_ombre", ombre)
        A.ecrire_couleurs(obj, [np.asarray(hx(h["coloris"][c])) * k for c, k in zip(canal, ombre)])
        for p in obj.data.polygons:
            p.use_smooth = True
    A.exporter_glb(sortie, [o for _, _, o in habits], rig)
    return {hid: A.triangles(o) for hid, _, o in habits}


def _motif(motif, p, n, bord, zone, z_poitrine, R, canal_actuel=None):
    """Le canal d'un sommet selon le dessin de l'habit (0 principal, 1 secondaire, 2 liseré, 3 fixe)."""
    devant = p.y < R["y_dos"]
    if motif in ("classique", "bicolore", "flancs"):
        if bord <= 1 and zone in ("epaule", "bras", "coude", "avbras", "poignet", "cou"):
            return 2   # le liseré des manches et du col (le bas du maillot reste uni)
        if zone == "torse" and devant and abs(p.x) < .007 and p.z > R["z_taille"] + .04:
            return 3   # la fermeture
        if motif == "classique":
            return 1 if abs(p.z - (z_poitrine + .02)) < .055 and zone in ("torse", "epaule") else 0
        if motif == "bicolore":
            return 0 if p.z > z_poitrine - .02 + .05 * p.x * (1 if devant else -1) else 1
        if motif == "flancs":
            return 1 if (abs(n.x) > .72 and zone == "torse") or zone in ("bras", "coude", "avbras") else 0
    if motif == "uni":
        return 2 if bord <= 1 else 0
    if motif == "bande":
        if bord <= 1:
            return 2
        return 1 if (abs(n.x) > .8 and p.x * n.x > 0 and zone not in ("bassin",)) else 0
    if motif == "zip":
        if bord <= 1:
            return 2
        return 3 if devant and abs(p.x) < .008 and zone in ("torse", "cou", "bassin") else 0
    if motif == "haut":
        return 1 if bord <= 2 else 0
    if motif == "chaussure":
        if p.z < .022:
            return 3   # la semelle
        return 1 if .045 < p.z < .075 and n.z > .3 else 2 if bord <= 1 else 0
    if motif in ("casque", "casque_lisse"):
        if canal_actuel is not None and canal_actuel > 0:
            return canal_actuel
        if motif == "casque" and n.z > .45 and any(abs(p.x - c) < .009 for c in (-.034, 0, .034)) and abs(p.y - R["y_oreille"]) < .085:
            return 1   # trois longues aérations sur le dessus
        return 0
    if motif == "lunettes":
        return canal_actuel if canal_actuel is not None else 0
    return 0


def _casque(source, zone, rig, R, hid, h):
    """Le casque : une coquille posée sur le haut du crâne (22 mm au-dessus), allongée vers l'arrière, et sa sangle sous le menton."""
    ids = set()
    for v in source.data.vertices:
        p = source.matrix_world @ v.co
        arriere = max(0.0, min(1.0, (p.y - R["y_oreille"] - .01) / .04))   # 0 devant et au niveau des oreilles, 1 derrière la tête
        seuil = R["z_yeux"] + .032 - .03 * arriere
        if NOMS_ZONES[zone[v.index]] == "tete" and p.z > seuil and not (abs(p.x) > R["x_oreille"] - .012 and p.z < R["z_yeux"] + .04):
            ids.add(v.index)
    obj = coque(source, ids, "h_" + hid, .022, rig)
    me = obj.data
    for v in me.vertices:   # allongé vers l'arrière (plus pour l'aéro), un peu plus large et plus haut au sommet
        rel = v.co - R["centre_tete"]
        if rel.y > 0:
            v.co.y += rel.y * (.45 if h.get("aero") else .18)
        v.co.x += rel.x * .06
        if rel.z > .05:
            v.co.z += (rel.z - .05) * .25
    # tout le casque porté par la tête (aucune déformation du crâne)
    for g in obj.vertex_groups:
        if g.name != "head":
            g.remove(list(range(len(me.vertices))))
    gi = obj.vertex_groups["head"].index
    obj.vertex_groups["head"].add(list(range(len(me.vertices))), 1.0, "REPLACE")
    # la sangle : de chaque côté de la tempe au menton
    bm = bmesh.new()
    bm.from_mesh(me)
    deform = bm.verts.layers.deform.verify()
    debut = len(bm.verts)
    for s in (1, -1):
        haut = Vector((s * (R["x_oreille"] - .005), R["y_oreille"] - .025, R["z_yeux"] + .005))
        menton = Vector((s * .02, R["y_menton"] + .012, R["z_menton"] - .012))
        _tube_tete(bm, deform, gi, [haut.lerp(menton, k / 5) + Vector((s * .004 * math.sin(math.pi * k / 5), 0, 0)) for k in range(6)], (.002, .006), 4)
    bm.to_mesh(me)
    bm.free()
    poser_attribut(obj, "_canal", [0.0] * debut + [3.0] * (len(me.vertices) - debut))
    return obj


def _lunettes(source, rig, R, hid):
    """Les lunettes de sport : un écran courbe devant les yeux, deux branches jusqu'aux oreilles."""
    me = bpy.data.meshes.new("h_" + hid)
    obj = bpy.data.objects.new("h_" + hid, me)
    bpy.context.collection.objects.link(obj)
    for g in source.vertex_groups:
        obj.vertex_groups.new(name=g.name)
    gi = obj.vertex_groups["head"].index
    bm = bmesh.new()
    deform = bm.verts.layers.deform.verify()
    cx, yz, zz = R["x_yeux"], R["y_yeux"], R["z_yeux"]
    ecran = []
    for k in range(21):
        s = -1 + 2 * k / 20
        x = s * (cx + .033)
        ecran.append(Vector((x, yz - .027 + .04 * s * s, zz - .002 + .004 * math.exp(-(s / .2) ** 2))))
    hauteurs = [(.003, .0165 * (1 - .45 * math.exp(-(((-1 + 2 * k / 20)) / .16) ** 2))) for k in range(21)]
    verres = _tube_tete(bm, deform, gi, ecran, hauteurs, 6)
    branches = []
    for s in (1, -1):
        branches += _tube_tete(bm, deform, gi, [Vector((s * (cx + .036), yz + .016, zz + .008)), Vector((s * (R["x_oreille"] + .004), R["y_oreille"] - .005, zz + .002)),
                                                Vector((s * (R["x_oreille"] + .002), R["y_oreille"] + .012, zz - .012))], .0025, 4)
    bm.to_mesh(me)
    bm.free()
    canal = []
    for v in me.vertices:   # les verres foncés ; la monture (le haut de l'écran, les bords, les branches) de la couleur principale
        verre = v.index < len(verres) and abs(v.co.x) < cx + .024 and v.co.z < zz + .008
        canal.append(1.0 if verre else 0.0)
    poser_attribut(obj, "_canal", canal)
    obj.parent = rig
    m = obj.modifiers.new("os", "ARMATURE")
    m.object = rig
    return obj
