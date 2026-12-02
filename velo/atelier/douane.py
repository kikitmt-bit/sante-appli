"""La douane du personnage (velo/PERSONNAGE.md) : contrôle un modèle .glb avant qu'il entre dans le jeu.

    python velo/atelier/douane.py velo/modeles/coureur_brut.glb [--sorte coureur|velo|habit]

Python seul (sans Blender). Refuse (code de sortie 1) un modèle qui sort du budget : triangles par version, os, 4 os par sommet au plus,
couleurs dans les sommets présentes, ni image ni transparence, taille en mètres et pieds au sol, noms des os du squelette commun, poids
du fichier. Ce qui est bon s'écrit « ok », ce qui coince « REFUSÉ » ; les remarques « à surveiller » ne bloquent pas.
"""
import json
import struct
import sys
from pathlib import Path

# le squelette commun : celui de MakeHuman pour les jeux (« game_engine », 53 os) ; un modèle n'en utilise que des noms de cette liste
SQUELETTE = {"Root", "pelvis", "spine_01", "spine_02", "spine_03", "neck_01", "head",
             *(f"{n}_{c}" for c in "lr" for n in ("clavicle", "upperarm", "lowerarm", "hand", "thigh", "calf", "foot", "ball")),
             *(f"{d}_0{i}_{c}" for c in "lr" for d in ("index", "middle", "pinky", "ring", "thumb") for i in (1, 2, 3))}

# triangles par version (nom du maillage) ; le reste du budget (coureur + vélo) est dans PERSONNAGE.md
# (2/12, Kiki : au plus 5 coureurs à l'écran) le coureur de près 15 000 triangles : 5 × ~1 ms mesuré sur l'écran du vélo
# le vélo (2/12, étape 3) : 1 200 / 450 triangles au loin suffisent (le coût est dans les coureurs proches)
BUDGET = {"coureur": {"proche": 15000, "loin30": 2600, "loin100": 600},
          "velo": {"proche": 8000, "loin30": 1500, "loin100": 500}}
# le squelette du vélo : os mobiles + os d'accroche du coureur (velo/atelier/velo.py)
SQUELETTE_VELO = {"velo", "direction", "roue_av", "roue_ar", "pedalier", "pedale_l", "pedale_r", "appui_l", "appui_r", "selle",
                  "cocotte_l", "cocotte_r", "cintre_l", "cintre_r", "bas_l", "bas_r"}
OS_MAX, FICHIER_MAX_KO = 64, 700
# (étape 5) la garde-robe : un fichier pour tous les habits d'un coureur ; chaque habit ≤ 2 500 triangles, avec ses canaux de couleur
# (« _canal ») et son ombre (« _ombre ») ; la tenue la plus lourde, corps compris, se mesure au vestiaire (≤ 15 000)
HABIT_MAX, FICHIER_HABITS_KO = 2500, 1200

COMPOSANTES = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4, "MAT4": 16}
FORMATS = {5120: "b", 5121: "B", 5122: "h", 5123: "H", 5125: "I", 5126: "f"}
NORME = {5121: 255, 5123: 65535, 5120: 127, 5122: 32767}


def lire_glb(chemin):
    o = Path(chemin).read_bytes()
    magie, version, longueur = struct.unpack_from("<4sII", o, 0)
    if magie != b"glTF" or version != 2:
        raise ValueError("ce n'est pas un fichier .glb (glTF 2)")
    pos, gltf, binaire = 12, None, b""
    while pos < longueur:
        n, sorte = struct.unpack_from("<I4s", o, pos)
        morceau = o[pos + 8:pos + 8 + n]
        if sorte == b"JSON":
            gltf = json.loads(morceau)
        elif sorte == b"BIN\x00":
            binaire = morceau
        pos += 8 + n
    return gltf, binaire, len(o)


def valeurs(gltf, binaire, i):
    """Les valeurs d'un accesseur, en tuples (normalisées si besoin)."""
    a = gltf["accessors"][i]
    vue = gltf["bufferViews"][a["bufferView"]]
    k, f = COMPOSANTES[a["type"]], FORMATS[a["componentType"]]
    taille = struct.calcsize(f)
    pas = vue.get("byteStride") or k * taille
    debut = vue.get("byteOffset", 0) + a.get("byteOffset", 0)
    div = NORME.get(a["componentType"]) if a.get("normalized") else None
    sortie = []
    for j in range(a["count"]):
        t = struct.unpack_from("<" + f * k, binaire, debut + j * pas)
        sortie.append(tuple(x / div for x in t) if div else t)
    return sortie


def controler(chemin, sorte="coureur"):
    gltf, binaire, octets = lire_glb(chemin)
    refus, notes, lignes = [], [], []

    def dire(ok, texte):
        lignes.append(("ok      " if ok else "REFUSÉ  ") + texte)
        if not ok:
            refus.append(texte)

    ko = octets / 1024
    limite = FICHIER_HABITS_KO if sorte == "habit" else FICHIER_MAX_KO
    dire(ko <= limite, f"fichier : {ko:.0f} Ko (≤ {limite})")
    dire(not gltf.get("images") and not gltf.get("textures"), "aucune image")
    opaque = all(m.get("alphaMode", "OPAQUE") == "OPAQUE" for m in gltf.get("materials", []))
    dire(opaque, "aucune transparence")
    utilises = set(gltf.get("extensionsUsed", []))
    dire(not utilises - {"KHR_mesh_quantization"}, "extensions lues par three.js r128 : " + (", ".join(sorted(utilises)) or "aucune"))

    skins = gltf.get("skins", [])
    noms_os = set()
    for s in skins:
        noms_os |= {gltf["nodes"][j].get("name", "?") for j in s["joints"]}
    dire(bool(skins), f"squelette présent ({len(skins)})")
    dire(len(noms_os) <= OS_MAX, f"os : {len(noms_os)} (≤ {OS_MAX})")
    inconnus = noms_os - (SQUELETTE_VELO if sorte == "velo" else SQUELETTE)
    dire(not inconnus, "noms des os du squelette commun" + (f" (inconnus : {', '.join(sorted(inconnus))})" if inconnus else ""))

    budget = BUDGET.get(sorte, {})
    haut_min, haut_max = 1e9, -1e9
    par_noeud = {n["mesh"]: n.get("name", "?") for n in gltf["nodes"] if "mesh" in n}
    for mi, m in enumerate(gltf.get("meshes", [])):
        nom = par_noeud.get(mi, m.get("name", "?"))
        tri, sommets, couleurs = 0, 0, []
        for p in m["primitives"]:
            at = p["attributes"]
            if p.get("mode", 4) != 4:
                dire(False, f"{nom} : primitive qui n'est pas en triangles")
            n = gltf["accessors"][p["indices"]]["count"] if "indices" in p else gltf["accessors"][at["POSITION"]]["count"]
            tri += n // 3
            sommets += gltf["accessors"][at["POSITION"]]["count"]
            for attendu in ("POSITION", "NORMAL", "COLOR_0", "JOINTS_0", "WEIGHTS_0"):
                if attendu not in at:
                    dire(False, f"{nom} : il manque {attendu}")
            for en_trop in ("JOINTS_1", "WEIGHTS_1", "TEXCOORD_0"):
                if en_trop in at:
                    dire(False, f"{nom} : {en_trop} en trop (4 os par sommet au plus, aucune image)")
            pa = gltf["accessors"][at["POSITION"]]
            haut_min, haut_max = min(haut_min, pa["min"][1]), max(haut_max, pa["max"][1])
            if "COLOR_0" in at:
                couleurs += valeurs(gltf, binaire, at["COLOR_0"])
        maxi = HABIT_MAX if sorte == "habit" else budget.get(nom)
        if sorte == "habit":
            for attendu in ("_canal", "_ombre"):
                if not all(attendu in {k.lower() for k in p["attributes"]} for p in m["primitives"]):   # (Blender les écrit en majuscules)
                    dire(False, f"{nom} : il manque {attendu}")
        dire(maxi is None or tri <= maxi, f"{nom} : {tri} triangles" + (f" (≤ {maxi})" if maxi else " (version sans budget)") + f", {sommets} sommets")
        if couleurs:
            lum = [0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2] for c in couleurs]
            lum.sort()
            ecart = lum[int(len(lum) * .95)] - lum[int(len(lum) * .05)]
            lignes.append(f"        {nom} : couleurs de {min(lum):.2f} à {max(lum):.2f} (écart utile {ecart:.2f})")
            if max(lum) > 1.0001:
                dire(False, f"{nom} : couleur au-delà de 1")

    if sorte == "velo":
        manquants = SQUELETTE_VELO - noms_os
        dire(not manquants, "os du vélo et accroches du coureur" + (f" (manquent : {', '.join(sorted(manquants))})" if manquants else ""))
        dire(abs(haut_min) < 0.01, f"roues au sol : {haut_min * 100:+.1f} cm")
    if sorte == "coureur":
        hauteur = haut_max - haut_min
        dire(1.4 <= hauteur <= 2.1, f"taille : {hauteur:.2f} m (entre 1,40 et 2,10)")
        dire(abs(haut_min) < 0.03, f"pieds au sol : {haut_min * 100:+.1f} cm")
    for n in gltf["nodes"]:
        if ("mesh" in n or n.get("name") in ("Root",)) and (n.get("rotation") or n.get("scale")):
            notes.append(f"à surveiller : le nœud {n.get('name')} est tourné ou mis à l'échelle")
    anims = gltf.get("animations", [])
    for a in anims:
        fin = max(gltf["accessors"][s["input"]]["max"][0] for s in a["samplers"])
        lignes.append(f"        animation « {a.get('name')} » : {fin:.1f} s, {len(a['channels'])} pistes")
    return refus, notes, lignes


if __name__ == "__main__":
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    sorte = sys.argv[sys.argv.index("--sorte") + 1] if "--sorte" in sys.argv else "coureur"
    if sorte in args:
        args.remove(sorte)
    mauvais = 0
    for chemin in args:
        refus, notes, lignes = controler(chemin, sorte)
        print(f"== {chemin} ({sorte})")
        print("\n".join(lignes + notes))
        print("→ " + ("ADMIS" if not refus else f"REFUSÉ ({len(refus)})"))
        mauvais += bool(refus)
    sys.exit(1 if mauvais else 0)
