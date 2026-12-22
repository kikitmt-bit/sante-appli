"""Assemble la page de « La Rivière » : le dossier `riviere/` (page, moteur, jeu, contenu) devient UNE page.
Sans Streamlit. Les sprites des Pokémon (Pokémon Donjon Mystère, PMD SpriteCollab, CC BY-NC 4.0) ne sont jamais dans ce dépôt :
ils sont lus en ligne, dernière version, et glissés dans la page (gardés en mémoire, et dans un dossier temporaire de la machine).

Le rangement (voir MOTEUR.md) :
  moteur/   le cœur : il ne connaît ni Pokémon, ni montre, ni séance. L'ordre de MOTEUR compte.
  contenu/  ce qu'on ajoute sans toucher au cœur : niveaux/, biomes/ (régions), lieux/ (des fichiers de données),
            et objets/, surfaces/, montures/, evenements/ (des recettes : tous les .js de ces dossiers sont ramassés).
  jeu/      la séance, le menu, l'affichage, le fantôme, la montre. L'ordre de JEU compte.
  moteur_velo/  (8/12, Pathetico monde) le jeu de vélo a sa propre page (page(..., velo=True)) : ses copies des fichiers du moteur qu'il
            transforme (la lumière cuite) remplacent celles de moteur/, et ses modules à lui s'ajoutent (MOTEUR_VELO) ; le rameur et le
            marcheur elliptique gardent moteur/ et ne bougent pas."""
import base64
import hashlib
import json
import re
import tempfile
import urllib.request
import xml.etree.ElementTree as ET
from pathlib import Path

RACINE = Path(__file__).resolve().parent
MOTEUR = ["depart", "outils", "zone", "piste", "plan", "zone_plan", "zone_rame", "champ", "effets", "rendu", "forme", "terrain", "surfaces", "plan_dessin", "zone_mailles", "zone_dessin", "tunnel", "decor", "faune", "sprites", "troncons", "immobile", "cadre", "velo", "cycliste", "monture", "camera", "son", "ambiance"]
RECETTES = ["objets", "surfaces", "montures", "evenements", "lointains"]
JEU = ["allure", "records", "effort", "rencontres", "faune", "fourches", "jeu", "montre", "capteurs", "tacx", "cable", "seance", "menu", "vestiaire", "velo_test", "fantome", "rivaux", "film", "raretes", "parcours", "vitesse", "note", "villes", "nature", "velo_villes", "quais", "iles", "lacs", "generateur", "editeur", "signaler", "banc", "diag"]
# (8/12) la page du vélo : les modules de moteur_velo/ prennent la place de ceux de moteur/ du même nom ; ceux qui n'existent que là
# s'ajoutent juste après le module nommé ici (nom -> après quel module de MOTEUR). Jamais un module de SOURCES (l'éditeur les relit dans moteur/).
VELO_EN_PLUS = {"eau": "surfaces", "cuisson": "immobile", "sortie18": "zone_dessin"}
PURS = ["depart", "outils", "zone", "piste", "plan", "zone_plan", "zone_rame", "champ", "forme", "decor", "faune"]  # les modules du moteur qui ne dessinent rien : ils se contrôlent sans navigateur (tests/test_riviere.py)
PMD = "https://raw.githubusercontent.com/PMDCollab/SpriteCollab/master/sprite/"
GENS = "https://raw.githubusercontent.com/pret/pokefirered/ce6406d8c2eaf46d543c8a2606de0c3cb1951982/graphics/object_events/pics/people/"  # les habitants : sprites de Rouge Feu
try:  # les tailles officielles des Pokémon (m), pour les afficher à leur échelle
    import sys
    sys.path.insert(0, str(RACINE.parent))
    from pokedex import TAILLES
except Exception:
    TAILLES = {}
_LOT = {}


def _lire(url, cache):
    f = cache / re.sub(r"[^A-Za-z0-9.]+", "_", url.split("/", 5)[-1])[-120:]
    if not f.exists():
        f.write_bytes(urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"}), timeout=20).read())
    return f.read_bytes()


def planche(num, anim, cache):
    """Une planche d'animation d'un Pokémon : l'image et la taille de ses cases. None si elle ne se charge pas (le Pokémon ne s'affiche pas)."""
    cle = f"{num:04d}/{anim}"
    if cle not in _LOT:
        try:
            blocs = {a.findtext("Name"): a for a in ET.fromstring(_lire(f"{PMD}{num:04d}/AnimData.xml", cache)).iter("Anim")}
            a = blocs[anim]
            if a.find("CopyOf") is not None:
                a = blocs[a.findtext("CopyOf")]
            png = _lire(f"{PMD}{num:04d}/{a.findtext('Name')}-Anim.png", cache)
            _LOT[cle] = {"png": "data:image/png;base64," + base64.b64encode(png).decode(), "fw": int(a.findtext("FrameWidth")), "fh": int(a.findtext("FrameHeight")),
                         "dur": [int(d.text) for d in a.iter("Duration")], "m": TAILLES.get(num)}
        except Exception:  # hors ligne, sprite retiré… : le jeu tourne sans ce Pokémon
            return None
    return _LOT[cle]


def habitant(nom, cache):
    """Un habitant : la planche de Rouge Feu (16 × 32 par image, la première de face). Son fond est déjà transparent."""
    cle = "h/" + nom
    if cle not in _LOT:
        try:
            _LOT[cle] = {"png": "data:image/png;base64," + base64.b64encode(_lire(GENS + nom + ".png", cache)).decode(), "fw": 16, "fh": 32, "dur": [9999]}
        except Exception:
            return None
    return _LOT[cle]


def _pokemon(o, trouves):
    """Tous les Pokémon cités dans un fichier (num, nums pour une règle, rivaux d'une région)."""
    if isinstance(o, dict):
        if o.get("o") == "pokemon" and "num" in o:
            trouves.add((o["num"], o.get("anim") or ("Walk" if o.get("bouge") else "Idle")))
        if o.get("o") == "ronflex":  # Ronflex qui dort sur la route (étape 6) : il dort, se réveille, s'en va
            trouves.update({(143, "Sleep"), (143, "Walk"), (143, "Hop")})
        if o.get("o") == "habitant" and "nom" in o:
            trouves.add(("h", o["nom"]))
        for n in o.get("nums", []) if isinstance(o.get("nums"), list) else []:
            trouves.add((n, "Walk" if (o.get("reglages") or {}).get("bouge") else "Idle"))
        for liste in (o.get("rivaux") or {}).values() if isinstance(o.get("rivaux"), dict) else []:
            for n in liste:
                trouves.add((n, "Walk"))
        for v in o.values():
            _pokemon(v, trouves)
    elif isinstance(o, list):
        for v in o:
            _pokemon(v, trouves)


def _js(o):
    return json.dumps(o, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")


_COMMENTAIRE = re.compile(r"^[ \t]*(?://[^\n]*|/\*(?s:(?:(?!\*/).)*)\*/[ \t]*)\n", re.M)   # (30/11) aussi les commentaires /* … */ sur plusieurs lignes (la page touchait ses 2 500 Ko)
_FIN_DE_LIGNE = re.compile(r'(?<=[;{},)\]])[ \t]{2,}//[^\n`"]*$', re.M)   # (7/12) et les commentaires en bout de ligne, après « ; », « { », « } », « , », « ) » ou « ] » et deux espaces au moins, sans guillemet ni accent grave (jamais au milieu d'une chaîne) : ~100 Ko


def _extensions(texte, paysages_pc):
    """Les lignes du banc restent hors des constructions ordinaires."""
    if paysages_pc:
        return texte
    return re.sub(r"^.*// @paysages-pc\n", "", texte, flags=re.M)


def _module(dossier, nom, paysages_pc=False):
    """Un module, sans ses lignes de commentaire seules (25/11 : 120 Ko de moins dans la page ; le code, lui, ne bouge pas d'un caractère)."""
    texte = _extensions((RACINE / dossier / f"{nom}.js").read_text(encoding="utf-8"), paysages_pc)
    return f"/* ----- {dossier}/{nom}.js ----- */\n" + _FIN_DE_LIGNE.sub("", _COMMENTAIRE.sub("", texte))


def recettes(lire_module=_module):
    """Le code du contenu : tous les .js des dossiers de recettes, dans l'ordre des noms."""
    return "\n".join(lire_module(f"contenu/{d}", f.stem) for d in RECETTES for f in sorted((RACINE / "contenu" / d).glob("*.js")))


def _lis(*p):
    return json.loads(RACINE.joinpath("contenu", *p).read_text(encoding="utf-8"))


def _dossier(nom):
    return {f.stem: _lis(nom, f.name) for f in sorted((RACINE / "contenu" / nom).glob("*.json"))}


def _fusion(a, b):
    if not isinstance(a, dict) or not isinstance(b, dict):
        return a if b is None else b
    return {**a, **{k: _fusion(a.get(k), v) for k, v in b.items()}}


def region(nom, biomes=None, vus=()):
    """Une région, avec ce qu'elle hérite d'une autre ("herite": "kanto") : la même règle que moteur/depart.js."""
    biomes = biomes or _dossier("biomes")
    b = biomes[nom]
    if not b.get("herite"):
        return b
    if nom in vus:
        raise ValueError(f"La région {nom} hérite d'elle-même.")
    parent = region(b["herite"], biomes, vus + (nom,))
    o = _fusion(parent, b)
    o["regles"] = b["regles"] if "regles" in b else parent.get("regles", []) + b.get("regles_plus", [])
    return o


def fichiers(niveau):
    """Le niveau, sa région (héritage fait) et ses lieux."""
    niv = _lis("niveaux", f"{niveau}.json")
    biome = region(niv["biome"])
    return niv, biome, _lis("lieux", f"{niv.get('lieux') or biome.get('lieux') or niv['biome']}.json")


def tout():
    """Tous les circuits, toutes les régions, tous les lieux : la page les porte tous, on change de circuit sans rien redemander."""
    niveaux = _dossier("niveaux")
    for nom, n in niveaux.items():
        n.setdefault("id", nom)
    return niveaux, _dossier("biomes"), _dossier("lieux")


def nageurs():
    """Les Pokémon qui peuvent nager (contenu/nageurs.json), chacun avec sa vraie taille : celle du Pokédex."""
    n = _lis("nageurs.json")
    return {"defaut": n.get("defaut", 7), "liste": [{**p, "taille": p.get("taille") or TAILLES.get(p["num"])} for p in n["liste"]]}


def trotteurs():
    """Les Pokémon qui trottinent au skieur de fond (contenu/trotteurs.json), chacun avec sa vraie taille : celle du Pokédex."""
    n = _lis("trotteurs.json")
    return {"defaut": n.get("defaut"), "liste": [{**p, "taille": p.get("taille") or TAILLES.get(p["num"])} for p in n["liste"]]}


def cycliste_sprite(nom="cycliste"):
    """La planche du dresseur à vélo en sprite (contenu/montures/cycliste.png et .json, dessinée par outils/atelier_velo.py : notre propre dessin) ;
    nom="cycliste_seul" : le dresseur sans vélo, pour le vélo 3D. None si elle manque : le jeu montre alors le vélo 3D."""
    png, fiche = RACINE / "contenu" / "montures" / f"{nom}.png", RACINE / "contenu" / "montures" / f"{nom}.json"
    if not png.exists() or not fiche.exists():
        return None
    return {"png": "data:image/png;base64," + base64.b64encode(png.read_bytes()).decode(), "fiche": json.loads(fiche.read_text(encoding="utf-8"))}


def donnees_js(donnees, niveaux, biomes, lieux, lot, servi, sprites=True, fusion=False):
    """fusion (Pathetico sur Cloudflare, 29/11) : D reçoit en plus ce que le serveur a envoyé au démarrage (window.__MOI), et les circuits du jour
    qu'il apporte rejoignent les autres (dans l'appli, page() les ajoute avant)."""
    d = f"Object.assign({_js(donnees or {})}, window.__MOI || {{}})" if fusion else _js(donnees or {})
    apres = (" for (const n of ((D.jour || {}).circuits || [])) if (n && n.id && n.pieces && !NIVEAUX[n.id]) NIVEAUX[n.id] = n;" if fusion else "")
    return (f"const D = {d}, NIVEAUX = {_js(niveaux)}, BIOMES = {_js(biomes)}, LIEUX_TOUS = {_js(lieux)}, LOT = {_js(lot)}, "
            f"NIVEAU_SERVI = {_js(servi)}, TAILLES_PKM = {_js({str(k): v for k, v in TAILLES.items()})}, NAGEURS = {_js(nageurs())}, TROTTEURS = {_js(trotteurs())}, FAUNE = {_js(_lis('faune.json'))}, STYLES = {_js(_dossier('styles'))}, "
            f"CYCLISTE_SPRITE = {_js(cycliste_sprite() if sprites else None)}, CYCLISTE_SEUL = {_js(cycliste_sprite('cycliste_seul') if sprites else None)};" + apres)


# ce que l'éditeur et le générateur relancent sur un brouillon (le même code que le jeu)
SOURCES = {"SOURCE_PISTE": ["outils", "zone", "piste"], "SOURCE_PLAN": ["plan", "zone_plan", "zone_rame"], "SOURCE_CHAMP": ["champ"]}


def source_piste():
    """Le code de la piste et du sol, en texte : l'éditeur et le générateur le relancent sur un brouillon, sans recharger la page."""
    return "\n".join(f"const {nom} = " + _js("\n".join(_module("moteur", m) for m in mods)) + ";" for nom, mods in SOURCES.items())


def source_piste_page():
    """Le même texte, dans la page : repris dans le script lui-même (25/11 : 200 Ko que la page portait en double), entre les repères de _module."""
    return ("const SOURCES_ = (t => noms => noms.map(n => { const r = '/* ----- moteur/' + n + '.js ----- */\\n', i = t.indexOf(r), f = t.indexOf('\\n/* ----- ', i + r.length); "
            "if (i < 0 || f < 0) throw new Error('module introuvable : ' + n); return t.slice(i, f); }).join('\\n'))(document.currentScript.textContent);\n"
            + "\n".join(f"const {nom} = SOURCES_({_js(mods)});" for nom, mods in SOURCES.items()))


def moteur(velo=False, lire_module=_module):
    """Le code du moteur, dans l'ordre de MOTEUR ; pour le vélo, ses copies et ses modules à lui (moteur_velo/)."""
    if not velo:
        return [lire_module("moteur", m) for m in MOTEUR]
    copies = {f.stem for f in (RACINE / "moteur_velo").glob("*.js")}
    interdits = copies & {m for mods in SOURCES.values() for m in mods}
    if interdits:
        raise ValueError(f"moteur_velo/ ne doit pas copier {sorted(interdits)} : l'éditeur relit ces modules dans moteur/")
    sortie = []
    for m in MOTEUR:
        sortie.append(lire_module("moteur_velo", m) if m in copies else lire_module("moteur", m))
        sortie += [lire_module("moteur_velo", n) for n, apres in VELO_EN_PLUS.items() if apres == m]
    return sortie


def page(donnees=None, niveau="vichy-lac", cache=None, artifact=False, fusion=False, planches_a_part=None, velo=False, tilleuls=False, preparation=False, paysages_pc=False):
    """`donnees` : ce que la page reçoit de l'appli (lien de la montre, mètres par coup, dernière séance, machine…).
    `planches_a_part` (7/12, Pathetico sur Cloudflare) : un dossier où écrire les planches des Pokémon dans un fichier à part
    (planches-<empreinte>.json, ~940 Ko), lu par la page seulement si un Pokémon en a besoin ; à vélo, jamais.
    `velo` (8/12) : la page du jeu de vélo (moteur_velo/, la machine vélo d'office)."""
    cache = Path(cache or Path(tempfile.gettempdir()) / "riviere-sprites")
    cache.mkdir(parents=True, exist_ok=True)
    niveaux, biomes, lieux = tout()
    for n in ((donnees or {}).get("jour") or {}).get("circuits") or []:  # le circuit du jour (étape 5 du plan) : tiré par GitHub cette nuit, donné par l'appli
        if isinstance(n, dict) and n.get("id") and n.get("pieces"):
            niveaux[n["id"]] = n
    if niveau not in niveaux:
        niveau = "vichy-lac"
    besoins = {(n.get("nageur", 7), "Walk") for n in niveaux.values()} | {(p["num"], "Walk") for p in nageurs()["liste"]} | {(p["num"], "Walk") for p in trotteurs()["liste"]}
    for o in (niveaux, biomes, lieux):
        _pokemon(o, besoins)
    lot = {f"{n:04d}/{a}": p for n, a in sorted(b for b in besoins if b[0] != "h") if (p := planche(n, a, cache))}
    lot.update({"h/" + nom: p for h, nom in sorted(b for b in besoins if b[0] == "h") if (p := habitant(nom, cache))})
    if velo:
        donnees = {**(donnees or {}), "params": {"machine": "velo", **((donnees or {}).get("params") or {})}}
    # Le choix des sources précède l'assemblage et le calcul de la clé de cache.
    actif = velo and tilleuls and niveau == "velo-col"
    attendus = {
        "contenu/objets/kanto-routes.js", "contenu/objets/monde-allier.js",
        "moteur/zone_mailles.js", "moteur/zone_plan.js",
        "moteur_velo/cuisson.js", "moteur_velo/rendu.js",
        "moteur_velo/sortie18.js", "moteur_velo/zone_dessin.js",
    } if actif else set()
    charges = set()
    if paysages_pc and not actif:
        raise ValueError("Les paysages PC sont réservés à Bulle vélo BD")


    def lire_module(dossier, nom):
        rel = f"{dossier}/{nom}.js"
        if rel in attendus:
            if rel in charges:
                raise ValueError(f"Module en double {rel}")
            charges.add(rel)
            source = (RACINE / "tilleuls19" / rel).read_text(encoding="utf-8")
            if rel == "moteur_velo/sortie18.js":
                source += "\n" + (RACINE / "tilleuls19/col20.js").read_text(encoding="utf-8")
            if rel == "moteur_velo/cuisson.js":   # (Bulle B) les tons du sol : la cuisson les met dans son shader dès la lecture de la page
                source = (RACINE / "tilleuls19/sol_bd.js").read_text(encoding="utf-8") + "\n" + source
            source = _extensions(source, paysages_pc)
            return f"/* ----- {rel} ----- */\n" + source
        if rel == "moteur_velo/sortie18.js":
            return ""
        return _module(dossier, nom, paysages_pc)

    js = "\n".join(moteur(velo, lire_module) + [recettes(lire_module), source_piste_page()] +
                   [_module("jeu", m, paysages_pc) for m in JEU])
    if actif:
        js += "".join("\n" + _module(d, n, paysages_pc) for d, n in (("jeu", "duo"), ("tilleuls19", "ami"), ("tilleuls19", "planche"), ("tilleuls19", "menu_bulle"), ("tilleuls19", "blocs"), ("tilleuls19", "lisse")))
    if paysages_pc:
        terrain = RACINE / "tilleuls19"
        contenu = terrain / "contenu/paysages"
        piste = (contenu / "piste.js").read_text(encoding="utf-8")
        worker = "\n".join([piste] + [f.read_text(encoding="utf-8") for f in (
            contenu / "fabrique.js", contenu / "lisieres.js", RACINE / "moteur_velo/forme.js",
            terrain / "contenu/objets/monde-allier.js", contenu / "decors19P2.js", contenu / "indexer.js", contenu / "envoi.js")])
        lecteur = (terrain / "moteur_velo/horizon.js").read_text(encoding="utf-8") + "\n" + (terrain / "moteur_velo/paysages.js").read_text(encoding="utf-8")
        js = "const PAYSAGES = (() => {\n" + piste + "\nconst source = " + _js(worker) + ";\n" + lecteur + "\n})();\n" + js
    if charges != attendus:
        raise ValueError(f"Modules manquants {sorted(attendus - charges)}")
    version = hashlib.sha256(js.encode("utf-8")).hexdigest()[:24]
    inclus = [nom for nom, n in niveaux.items() if (n.get("zone") or {}).get("velo")] if fusion else []
    if actif and not fusion:
        inclus = ['velo-col']
    lot_url = None
    if planches_a_part:
        texte = json.dumps(lot, ensure_ascii=False, separators=(",", ":"))
        lot_url = f"planches-{hashlib.sha256(texte.encode('utf-8')).hexdigest()[:16]}.json"
        (Path(planches_a_part) / lot_url).write_text(texte, encoding="utf-8")
        lot = {}
    js = f'const JEU_VELO = {"true" if velo else "false"}, VERSION_MAILLES = "{version}", SOLS_INCLUS = {_js(inclus)}, LOT_URL = {_js(lot_url)};\n' + js
    html = (RACINE / "index.html").read_text(encoding="utf-8")
    if actif:
        css = "\n".join((RACINE / "tilleuls19" / f).read_text(encoding="utf-8") for f in ("planche.css", "menu_bulle.css"))
        css = css.replace("__MENU__", donnees["params"].get("menu_img", "./menu/"))
        html = html.replace("</head>", "<style>" + css + "</style>\n</head>")
    for marque, valeur in (
        ("__AUTO_GAUCHE__", "74%" if actif else "50%"),
        ("__SCRIPT_JEU__", ' type="text/plain" id="jeuSource"' if preparation else ""),
    ):
        if html.count(marque) != 1:
            raise ValueError(f"Gabarit incomplet {marque}")
        html = html.replace(marque, valeur)
    for cle, val in (("__DONNEES__", donnees_js(donnees, niveaux, biomes, lieux, lot, niveau, fusion=fusion)), ("__MODULES__", js)):
        html = html.replace(cle, val)
    if artifact:  # une page à publier sur claude.ai : le contenu seul, sans l'enveloppe du document
        tete, corps = re.search(r"<head>(.*?)</head>", html, re.S).group(1), re.search(r"<body>(.*)</body>", html, re.S).group(1)
        html = '<meta name="claude:viewport-fit-sides" content="cover">' + re.sub(r"<meta[^>]*>\s*", "", tete) + corps
    return html


AVANT_NODE = ('"use strict";\nvar window = globalThis, location = {search: %s}, navigator = {}, '
              'document = {getElementById: () => null, createElement: () => ({getContext: () => null}), addEventListener() {}};\n')


def controle(niveau="vichy-lac", params="", circuit=None):
    """Un programme JavaScript SANS navigateur ni dessin : il construit la piste, le champ et pose tout le décor d'un niveau, puis écrit
    ce qu'il a trouvé (une ligne de JSON, avec la note du circuit : jeu/note.js). Lancé par les contrôles automatiques avec node : un niveau
    cassé ou une instruction avalée se voit. `circuit` : un circuit qui n'est pas (encore) un fichier, par exemple sorti du générateur."""
    if circuit:
        niv = json.loads(json.dumps(circuit))
        biome = region(niv["biome"])
        lieux = _lis("lieux", f"{niv.get('lieux') or biome.get('lieux') or niv['biome']}.json")
        niveau = niv.setdefault("id", niveau)
    else:
        niv, biome, lieux = fichiers(niveau)
        niv.setdefault("id", niveau)
    apres = (RACINE / "controle.js").read_text(encoding="utf-8")
    sans = {k: v for k, v in biome.items() if k not in ("herite", "regles_plus")}
    return (AVANT_NODE % json.dumps(params) + donnees_js({"force": True}, {niveau: niv}, {niv["biome"]: sans}, {niv.get("lieux") or biome.get("lieux") or niv["biome"]: lieux}, {}, niveau, sprites=False)
            + "\n" + "\n".join(_module("moteur", m) for m in PURS) + "\n" + recettes() + "\n" + _module("jeu", "note") + "\n" + apres)


def generateur(options):
    """Le générateur de circuits SANS navigateur (étape 4 du plan) : un programme JavaScript pour node, qui tire, construit, note et écrit le
    meilleur circuit sur une ligne « CIRCUIT {…} ». `options` : celles de genererCircuit (jeu/generateur.js) : km, virages, denivele, avec,
    graine, activite, forme, boucle, biome, tirages. Mêmes options, même circuit, sur toutes les machines (aucune limite de temps)."""
    niveaux, biomes, lieux = tout()
    base = "vichy-lac"   # (la page a besoin d'un circuit pour démarrer ; la région du circuit tiré est celle des options, Kanto sinon)
    return (AVANT_NODE % '""' + donnees_js({"force": True}, niveaux, biomes, lieux, {}, base, sprites=False) + "\n"
            + "\n".join(_module("moteur", m) for m in ("depart", "outils", "zone", "piste")) + "\n" + source_piste() + "\n"
            + _module("jeu", "note") + "\n" + _module("jeu", "villes") + "\n" + _module("jeu", "nature") + "\n" + _module("jeu", "velo_villes") + "\n" + _module("jeu", "quais") + "\n" + _module("jeu", "iles") + "\n" + _module("jeu", "lacs") + "\n" + _module("jeu", "generateur")
            + "\nconsole.log('CIRCUIT ' + JSON.stringify(genererCircuit(" + _js(options) + ")));\n")


if __name__ == "__main__":  # python riviere/page.py <niveau> <fichier.html> [artifact]
    import sys
    Path(sys.argv[2]).write_text(page(niveau=sys.argv[1], artifact=len(sys.argv) > 3), encoding="utf-8")
