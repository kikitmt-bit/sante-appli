"""Fabrique Bulle B : python fabriquer.py [dossier]   (sans dossier : dist/, à côté de ce fichier)

Une page (page.html, page.css, tous les modules de code/ dans l'ordre de ordre.json) et quatre dossiers posés à côté d'elle : le décor (niveau-col/), ce que
chaque heure y change (ambiances/), le cycliste (coureur/), les images et les polices du menu (menu/). Leur nom porte une empreinte de leur contenu : un appareil garde ce qui n'a pas changé.
Rien de personnel dans la page : le jeu demande les données du joueur au serveur (/api/moi). Python seul, aucune autre dépendance."""
import base64, gzip, hashlib, itertools, json, re, shutil, sys
from pathlib import Path

ICI = Path(__file__).resolve().parent
SEUL = re.compile(r"^[ \t]*(?://[^\n]*|/\*(?s:(?:(?!\*/).)*)\*/[ \t]*)\n", re.M)  # une ligne, ou un bloc, de commentaire
BOUT = re.compile(r'(?<=[;{},)\]])[ \t]{2,}//[^\n`"]*$', re.M)  # un commentaire en bout de ligne (deux espaces au moins, jamais dans une chaîne)
leger = lambda code: BOUT.sub("", SEUL.sub("", code))


COL = "niveau-col"   # le décor du petit col, en sept morceaux (atelier/col.py) ; niveau/ est l'ancien : les autres circuits y prennent les images qu'ils n'ont pas
PETIT_COL = (   # son soleil, sa vue jusqu'aux volcans
    (r"const az = 212 \* Math\.PI / 180, el = 31 \*", "const az = 236 * Math.PI / 180, el = 31 *"), (r"\{brume: 260, loin: 1000\} : \{brume: 400, loin: 1000\}", "{brume: 260, loin: 12000} : {brume: 400, loin: 12000}"),
    (r"let mieux = \[-1, 32\]; for \(let az = -18; az <= 82; az \+= 5\)", "let mieux = [-1, 56]; for (let az = 6; az <= 106; az += 5)"), (r"Math\.abs\(az - 32\)", "Math.abs(az - 56)"))   # l'arc-en-ciel, en face de ce soleil
JAPON = (   # le parcours japonais : son soleil, sa vue jusqu'à la grande montagne
    (r"const az = 212 \* Math\.PI / 180, el = 31 \*", "const az = 290 * Math.PI / 180, el = 33 *"), (r"\{brume: 260, loin: 1000\} : \{brume: 400, loin: 1000\}", "{brume: 260, loin: 12000} : {brume: 400, loin: 12000}"),
    # on roule à gauche : on double par la droite, celui qu'on double se serre à gauche
    (r"j\.but = SERRE;", "j.but = -SERRE;"), (r"i\.but = Math\.min\(i\.but, j\.but - \(i === F && j === moi \? 1\.2 : large\)\)", "i.but = Math.max(i.but, j.but + (i === F && j === moi ? 1.2 : large))"), (r"libre = Math\.min\(r\.lat, M\.d - 1\.2\)", "libre = Math.max(r.lat, M.d + 1.2)"),
    (r"clamp\(lerp\(r\.lat, libre, pres\), -2\.4, \.5\)", "clamp(lerp(r.lat, libre, pres), -2.2, 1.6)"), (r"second\.lat = trajectoire\(c\.s\) - 1\.25", "second.lat = trajectoire(c.s) + 1.25"),
    (r"for \(const b of P\.L\) b\.plafond = 99;", "for (const b of P.L) b.plafond = TRAIN.attendre(b.d);"),
    (r'c\.plan === "passe" \? -1\.1 : SERRE', 'c.plan === "passe" ? 1.1 : -SERRE'), (r'regard: c\.plan === "passe" \? -\.9 : \.9', 'regard: c.plan === "passe" ? .9 : -.9'))


def modules():
    """les modules du jeu, dans l'ordre où la page les lit"""
    return [ICI / "code" / (n + ".js") for n in json.loads((ICI / "code/ordre.json").read_text(encoding="utf-8"))]


def heures(c, circuit):
    """au menu, à la place des heures du petit col : un mot sur le circuit ; et s'il existe à plusieurs heures (« heures » : dossier, nom), une image pour chacune"""
    H = "".join(f'<button data-heure="{d}" role="radio" aria-checked="{str("niveau-" + d == circuit).lower()}"><i style="background:url(${{MB.dossier}}{d}-p.webp) 62% 50% / cover"></i><span>{nom}</span></button>' for d, nom in c.get("heures", ()))
    note = "font:600 22px/1.35 Barlow;padding:12px 18px;background:var(--clair);border:4px solid var(--encre)" if not H else "margin:0;font:600 19px/1.3 Barlow;padding:8px 14px;background:var(--clair);border:4px solid var(--encre);display:grid;align-items:center"
    return f'<div class="mb-heures" id="mbHeures" style="{note};width:700px">{c["note"]}</div>' if not H else f'<div class="mb-heures" id="mbHeures" style="width:700px">{H}<p style="{note}">{c["note"]}</p></div>'


def plusieurs(x0, z0):
    """plusieurs morceaux de décor (suite.js) : ce que cela change dans le jeu ; x0, z0 : le coin du relief au départ"""
    return (
        (r"const SOL = \{", f"const SOL = {{origine: {{value: new THREE.Vector2({x0}, {z0})}}, "), (r"`\$\{LUMIERE\} attribute vec4 aSoleil;", "`${LUMIERE} uniform vec2 uOrigine; attribute vec4 aSoleil;"), (r"vec2\(\$\{RELIEF\.x0\}\., \$\{RELIEF\.z0\}\.\)", "uOrigine"), (r"\{uDemi: IMAGE\.demi\}, peint", "{uDemi: IMAGE.demi, uOrigine: SOL.origine}, peint"),
        (r"suivreCiel\(\); majBlocs\(camera\);", "suivreCiel(); choisirMorceau(); majBlocs(camera);"), (r"return Math\.floor\(\(\(\(s % LONG\) \+ LONG\) % LONG\) / BOUT\);", "const b = Math.floor((((s % LONG) + LONG) % LONG) / BOUT); return MORCEAU.sait(b) ? b : -1;"), (r'await batirMonde\(\); \$\("charge"\)\.hidden = true;', 'await batirMonde(); await MORCEAU.suivant; $("charge").hidden = true;'),
        # chaque photo de l'arrivée attend le décor de l'endroit
        (r"const suite = k => \{ if \(gen !== ARRIVEE\.gen \|\| p\.hidden \|\| k >= L\.length\) return finPhotos\(\);", "const suite = async k => { if (gen !== ARRIVEE.gen) return; if (p.hidden || k >= L.length) { decorDe(null); return finPhotos(); }"),
        (r"try \{ photographier\(c, toiles\[k\]\);", "try { if (!await decorDe(c.s) || gen !== ARRIVEE.gen || p.hidden) throw 'pas de décor pour cette photo'; photoLaBas(c, () => photographier(c, toiles[k]));"),
        (r"photographier\(c, toile, l - 2 \* e, photo\);", "try { if (!await decorDe(c.s)) throw 'pas de décor pour cette photo'; photoLaBas(c, () => photographier(c, toile, l - 2 * e, photo)); } finally { if (MORCEAU.pour === c.s) decorDe(null); }"))


def poseur(jeu, morceaux):
    """poser un paquet : le même texte sert à chaque morceau du décor (suite.js)"""
    pose = re.findall(r"  for \(const o of paquet\.mailles\) \{(?s:.*?)\n  \}\n  for \(const p of paquet\.panneaux\).*\n", jeu); assert len(pose) == 1
    return "const MORCEAUX = " + morceaux + ";\n" + jeu.replace(pose[0], "  { const n = scene.children.length; poserPaquet(paquet); noterMorceau(0, n, paquet); }\n") + "\nfunction poserPaquet(paquet) {\n" + pose[0] + "}\n"


def changer(jeu, *quoi):
    """des textes remplacés dans le jeu, chacun une fois et une seule"""
    for avant, apres in quoi:
        assert len(re.findall(avant, jeu)) == 1, f"{avant} : introuvable ou en double dans le jeu"
        jeu = re.sub(avant, lambda _: apres, jeu)
    return jeu


def lire_jeu(circuit=None, decor=COL):
    """le code du jeu, sans ses commentaires. Le petit col y ajoute ses matières et ses morceaux de décor (rangés dans decor/). Pour un autre circuit, on y change aussi le nom, les lieux et les records : un texte introuvable arrête tout"""
    c = json.loads((ICI / circuit / "circuit.json").read_text(encoding="utf-8")) if circuit else {}; js = lambda v: json.dumps(v, ensure_ascii=False)
    plus = [*(["monde/japon"] if c.get("japon") else ["monde/maisons", "monde/eau"]), "monde/suite", "course/ligne_arrivee", *(["monde/japon_vie"] if c.get("japon") else []), "ecrans/visite", *c.get("modules", [])] if circuit else ["monde/col", "monde/suite", "monde/col_heures"]   # les modules de ce circuit ; « modules » : ce qui n'est qu'à celui-ci
    jeu = "\n".join(leger(f.read_text(encoding="utf-8")) for f in modules() + [ICI / "code" / (n + ".js") for n in plus])
    noms = re.findall(r"^(?:async )?function (\w+)", jeu, re.M); deux = {n for n in noms if noms.count(n) > 1}; assert not deux, f"deux fonctions du même nom, la seconde efface la première : {deux}"   # la voie verte roulait sans adversaires (24/12)
    if not circuit:
        return poseur(changer(jeu, *PETIT_COL, *plusieurs(-76, -386)), js(json.loads((ICI / decor / "morceaux.json").read_text(encoding="utf-8"))))
    if c.get("japon"): jeu = changer(jeu, *JAPON)
    jeu = changer(jeu, *(
            (r"const LIEUX = .*\n", f"const LIEUX = {js(c['lieux'])};\n"), (r"n: 577, x0: -76, z0: -386,", f"n: {c['n']}, x0: {c['x0']}, z0: {c['z0']},"),
            (r"const ELAN = 40;", f"const ELAN = {c['elan']};"), (r"const COL = .*\n", f"const COL = {js({k: c[k] for k in ('id', 'nom', 'm', 'd')})};\n"), (r"const CLE_CIRCUIT = .*\n", f"const CLE_CIRCUIT = {js(c['cle'])};\n"), (r"Le petit col ne s'est pas", "Le circuit ne s'est pas"),
            (r"SOMMET = PISTE\.Y\.indexOf\(Math\.max\(\.\.\.PISTE\.Y\)\)", "SOMMET = -1e9"), (r"\n  sommetMaj\(\);", ""), (r"ALTITUDE = 812", f"ALTITUDE = {c['altitude']}"),   # tout est plat : pas de sommet annoncé
            (r"\nnoterAmbiance\(.*\n", '\nnoterAmbiance("jour");\n'), (r"const heuresBulle = (?s:.*?)</div>`;\n", "const heuresBulle = () => `" + heures(c, circuit) + "`;\n"), (r"const imageBulle = .*\n", 'const imageBulle = () => DOSSIER_NIVEAU + "accueil.webp";\n'),   # l'après-midi seulement
            *([(r"for \(const b of P\.L\) b\.plafond = 99;", "for (const b of P.L) b.plafond = finDuCircuit(b.d);")] if c.get("adversaires") else []),   # ils s'arrêtent juste après la ligne
            *([] if c.get("japon") or c.get("adversaires") else [(r'voulu: PARAMS\.has\("adversaires"\) \?', 'voulu: PARAMS.get("adversaires") !== "1" ? false : PARAMS.has("adversaires") ?')]),   # la voie verte se roule seul
            # un départ, une arrivée (ligne_arrivee.js) : ni tour, ni ligne au retour
            (r"barre\.max = LONG", "barre.max = M_ARRIVEE"), (r"const s = j \* w / 612 % LONG", "const s = Math.min(M_ARRIVEE, j * w / 612)"), (r"\[1000, 2000, LONG\]", "[1000, 2000, M_ARRIVEE]"), (r"for \(let d = LONG - a; d < w; d \+= LONG\)", "for (let d = M_ARRIVEE - a; d < w; d += LONG)"),
            (r"DIAG\.course, x = S\.s,", "DIAG.course, x = S.s > M_ARRIVEE + 40 ? 0 : S.s,"), (r"y = py\(Y\[idx\(S\.s\)\]\), k", "y = py(Y[idx(x)]), k"), (r"TOUR COMPLET", "TOUTE LA BALADE"), (r'texte\("vTour", .*\n', 'texte("vTour", texteArrivee());\n'),
            (r'texte\("pReste", .*\n', 'texte("pReste", distance(Math.max(0, M_ARRIVEE - x)) + " avant l\'arrivée");\n'), (r"min le tour<", "min<"), (r"COL\.m / 7\.5 / 60", f"COL.m / {c.get('allure', 7.5)} / 60"), (r"const N = PISTE\.N, n = 60", "const N = M_ARRIVEE, n = 60"), (r"q\.reduce\(\(m, p\) => p\[1\] < m\[1\] \? p : m\)", "q[n]"), (r"l24 7-24 8z", "l-24 7 24 8z"),
            # la fin en trois images (arrivee.js, partage.js) : le temps de la balade en est une, et chaque photo attend le décor de l'endroit (suite.js)
            (r"else if \(T\.length > 1\) \{", "else if (T.length) { const m = tours[0], e = m.tl - m.avant; ajoute('tour', 90, m, chrono(m.tl), m.avant && e > 0 ? 'À ' + enSecondes(e) + ' de ton record' : 'Du départ à la ligne', {plan: 'seul'}); }\n  else if (T.length > 1) {"),
            *plusieurs(c['x0'], c['z0'])))
    return poseur(jeu, f"{js(c['morceaux'])}, M_ARRIVEE = {c['arrivee']}, DEMI = {c['demi']}")


def ecrire(f, octets):
    """ce qui n'a pas changé n'est pas réécrit : un essai lancé à côté lirait un fichier à moitié vide"""
    if not f.exists() or f.read_bytes() != octets:
        f.write_bytes(octets)


def deposer(nom, sortie, *sinon):
    """copie nom/ dans la page sous un nom qui change avec son contenu ; renvoie son adresse et son poids. sinon : les dossiers où prendre ce que nom/ n'a pas (le dernier passe avant)"""
    F = {f.name: f for d in (*sinon, nom) for f in (ICI / d).iterdir()}
    F = sorted(f for f in F.values() if f.suffix not in (".txt", ".json") and f.name != "route.bin")   # la route est dans la page
    octets = {f.name: (leger(f.read_text(encoding="utf-8")).encode() if f.suffix == ".js" else f.read_bytes()) for f in F}
    nom = Path(nom).name; d = nom + "-" + hashlib.sha256(b"".join(n.encode() + o for n, o in octets.items())).hexdigest()[:12]
    for vieux in sortie.glob(nom + "-????????????"):
        if vieux.name != d:
            shutil.rmtree(vieux)
    (sortie / d).mkdir(exist_ok=True)
    for n, o in octets.items():
        ecrire(sortie / d / n, o)
    return "./" + d + "/", sum(len(o) for n, o in octets.items() if not re.search(r"-\d\.", n))   # un second morceau de décor se lit plus tard, en roulant


def places(paquets):
    """ce que les morceaux du décor demandent à la mémoire (suite.js) : la taille de chacun, déplié, puis la place qu'il faut à leurs tableaux, rang par rang, du plus gros au plus petit (v : les sommets, i : les triangles) ;
    le premier morceau n'y compte pas, il ne s'en va jamais"""
    T, octets, L = dict(Float32Array=4, Int32Array=4, Uint32Array=4, Int16Array=2, Uint16Array=2), [], dict(v=[], i=[])
    for k, f in enumerate(paquets):
        octets.append(int.from_bytes(f.read_bytes()[-4:], "little"))
        if k:
            with gzip.open(f) as g: paquet = json.loads(g.read(int.from_bytes(g.read(4), "little")))
            M = paquet["mailles"] + paquet["panneaux"]
            for n, A in (("v", [a[0] for o in M for a in o["a"].values()]), ("i", [o["i"] for o in M])):
                L[n] = [max(p) for p in itertools.zip_longest(L[n], sorted((a["n"] * T.get(a["@"], 1) for a in A), reverse=True), fillvalue=0)]
    return dict(OCTETS_MONDE=octets, PLACES=L)


# les vrais bords lissés (MSAA, code/monde/image.js) : les niveaux où l'écran du vélo en a la place, et la finesse des images vues en biais (ANI, monde.js ; 1 : celle d'avant). 0 : pas de lissage.
# En Grèce, c'est aussi plus régulier (29/12) : trop peu chargée, la carte graphique du vélo ralentissait et réaccélérait sans cesse (800 <-> 450 MHz), et 15 % des images arrivaient en retard au lieu de 2
LISSES = {"col": 1, "grece": 8, "grece-soir": 8, "grece-nuit": 8, "voie-verte": 1}


def page(sortie, circuit=None, decor=COL, plus=""):
    """la page du petit col ; circuit : le dossier d'un autre circuit (niveau-…), qui aura la sienne. Un essai du petit col (outils/col_essai.py) : decor, un autre dossier que le sien ; plus, un module de plus"""
    sortie = Path(sortie)
    sortie.mkdir(parents=True, exist_ok=True)
    base = [b for b in [circuit and json.loads((ICI / circuit / "circuit.json").read_text(encoding="utf-8")).get("base")] if b]   # le même pays sous une autre lumière
    (niveau, poids), (coureur, _), (menu, _), (ambiances, _) = (deposer(*n) for n in ((circuit, sortie, "niveau", *base) if circuit else (decor, sortie), ("coureur", sortie), ("menu", sortie), ("ambiances" if circuit else "ambiances-col", sortie)))
    M, qui = json.loads((ICI / "code/course/moments.json").read_text(encoding="utf-8")), (circuit or "niveau-col")[7:]; moments = [M.get(qui, []), M.get(qui + "+lisse", []), {q.split(":")[1]: v for q, v in M.items() if q.startswith(qui + ":")}, M["cyclistes"].get(qui)]   # quand commencer chaque image, sur l'écran du vélo (outils/velo/moment.py)
    lieux = dict(VERSION_PAGE="__VERSION__", **places([f for f in (sortie / niveau / f"monde{f'-{k}' if k else ''}.gz" for k in range(99)) if f.exists()]), MOMENTS=moments, LISSE=LISSES.get((circuit or "niveau-col")[7:], 0), DOSSIER_NIVEAU=niveau, DOSSIER_AMBIANCES=ambiances, POIDS_NIVEAU=poids, DOSSIER_COUREUR=coureur, DOSSIER_MENU=menu, ROUTE=base64.b64encode((ICI / (circuit or decor) / "route.bin").read_bytes()).decode())
    jeu = "const " + ", ".join(k + " = " + json.dumps(v) for k, v in lieux.items()) + ";\n" + lire_jeu(circuit, decor) + plus
    assert "</script" not in jeu, "« </script » dans un module couperait la page"
    html = (ICI / "page.html").read_text(encoding="utf-8")
    style = (ICI / "page.css").read_text(encoding="utf-8").replace("__MENU__", menu)
    for repere, texte in (("__STYLE__", style), ("__JEU__", jeu)):
        assert html.count(repere) == 1, repere
        html = html.replace(repere, texte)
    version = hashlib.sha256(html.encode()).hexdigest()[:12]   # le jeu, revenu devant, la compare à la sienne et se recharge (code/ecrans/a_jour.js)
    ecrire(sortie / "index.html", html.replace("__VERSION__", version, 1).encode()); ecrire(sortie / "version.txt", version.encode())
    return sortie / "index.html"


def tout(sortie):
    """la page du petit col, et celle de chaque circuit à l'essai, cachée dans un sous-dossier : /voie-verte/"""
    f = page(sortie); [page(Path(sortie) / d.name[7:], d.name) for d in ICI.glob("niveau-*") if (d / "circuit.json").exists()]; return f


if __name__ == "__main__":
    f = tout(sys.argv[1] if len(sys.argv) > 1 else ICI / "dist")
    print(f"{f} : page {f.stat().st_size // 1024} Ko, en tout {sum(x.stat().st_size for x in f.parent.rglob('*') if x.is_file()) // 1024} Ko")
