"""Le carnet de photos, de bout en bout dans le vrai jeu : on touche une bête à l'écran, la sortie se finit, la photo se développe, l'album la montre.   python tests/carnet.py [renard@petit-col heron@voie-verte:4 herisson@petit-col/nuit …] [--images dossier] [--page dist] [--ensemble 3]
Sans scène : un tour rapide (~1 min). `tout` : chaque animal (4 min ; en deux moitiés : tout1, tout2). `cases` : chaque bête a sa case, aucun engin, `suite` : repartir pendant qu'une photo se développe, `menu1` `menu0` : une photo qui attendait se fait au menu ; pareil quand l'appareil refuse de la garder.   Écrit <scène>.jpg."""
import argparse, base64, json, sys, time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
ICI = Path(__file__).resolve().parent.parent; sys.path[:0] = [str(ICI), str(ICI / "outils")]
from essai import ouvrir, pas_a_pas
from vie_film import LIEU

VITE = ["renard@petit-col", "heron@voie-verte:4", "papillons@petit-col"]
TOUT = VITE + ["marmotte@petit-col:3"] + [n + "@petit-col" for n in "chevreuils lievre ecureuil petits moineaux pies corneilles milan hirondelles grues vaches chevaux moutons".split()] + ["chat@grece", "herisson@petit-col/nuit", "effraie@petit-col/nuit", "canards@voie-verte:4", "cygnes@voie-verte:4", "chevreuils@petit-col/neige", "renard@petit-col/brume", "lievre@petit-col/soir", "pies@petit-col/pluie", "vaches@voie-verte"]
OU = """() => { const f = FILM, b = f.sc.betes.filter(b => !b.absent && b.vue).sort((a, c) => a.dMoi - c.dMoi)[0]; if (!b) return null; const v = new THREE.Vector3(b.x, b.y + .5 * Math.min(1, b.E.rayon || 1) * b.taille, b.z); camera.updateMatrixWorld(); camera.matrixWorldInverse.copy(camera.matrixWorld).invert(); v.project(camera); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight, especeDe(b.troupe, b.robe), Math.round(b.dMoi)]; }"""
IMAGE = "async n => { const f = PHOTO.faite[n], r = new FileReader(); return await new Promise(ok => { r.onload = () => ok(r.result.split(',')[1]); r.readAsDataURL(f.image); }); }"


def une(q, a):
    nom, _, amb = q.partition("/"); nom, _, c = nom.partition("@"); c, _, m = c.partition(":"); m = int(m or 0); D = []
    with ouvrir(f"leger=1&diag=1&vent=0&cable=0&adversaires=0&vie=1&ciel=beau&ambiance={amb or 'jour'}&morceaux={m}", dossier=Path(a.page) / (c if c != "petit-col" else ""), taille=(1920, 1080) if a.grand else (1200, 800)) as (p, _):
        p.on("console", lambda x: D.append(x.text[:300]) if x.type in ("warning", "error") and "GL Driver" not in x.text and "Failed to load" not in x.text and "requestFullscreen" not in x.text else None); p.set_default_timeout(150000)
        p.wait_for_function("k => MORCEAU.L[k] && MORCEAU.L[k].pret", arg=m); p.wait_for_function("VIE.L && COUREUR.etat === 'pret'"); p.evaluate("lireAlbum()"); pas_a_pas(p)
        for k in range(4):   # une autre place, si la bête n'est pas à l'image de celle-là
            r = p.evaluate(LIEU, [nom, a.k + k, 6, 3])
            if not r: return q, False, "rien trouvé"
            ou = p.evaluate(OU)
            if ou and 0 < ou[1] < 800: break
        if not ou: return q, False, "pas à l'image"
        p.mouse.click(5, 400); vide = p.evaluate("pellicule().length"); p.mouse.click(ou[0], ou[1]); n1 = p.evaluate("pellicule().length"); p.mouse.click(ou[0], ou[1]); n2 = p.evaluate("pellicule().length"); poids = p.evaluate("JSON.stringify(pellicule()).length")
        avant = p.evaluate("[S.s, camera.fov, camera.near, scene.children.length]"); p.evaluate("document.getElementById('bFin').dispatchEvent(new PointerEvent('pointerdown', {bubbles: true}))")
        p.wait_for_function("PHOTO.faite.length || !pellicule().length"); p.wait_for_function("!PHOTO.travail"); apres = p.evaluate("[S.s, camera.fov, camera.near, scene.children.length]"); f = p.evaluate("PHOTO.faite.map(f => [f.e, f.image.size])"); ms = p.evaluate("PHOTO.ms")
        if a.images and f: (Path(a.images) / (q.replace("@", "-").replace("/", "-").replace(":", "-") + ".jpg")).write_bytes(base64.b64decode(p.evaluate(IMAGE, 0)))
        if a.images and a.grand: p.screenshot(path=str(Path(a.images) / "arrivee.png"))
        base = p.evaluate("dansAlbum('readonly', s => s.getAll()).then(L => L.map(f => f.e))"); erreurs = p.evaluate("__erreurs")
        ok = n1 == 1 and n2 == 1 and len(f) == 1 and f[0][0] == ou[2] and base == [ou[2]] and not erreurs and not D and avant[:3] == apres[:3] and p.evaluate("pellicule().length") == 0 and p.evaluate("!S.fige && S.pause && MORCEAU.pour === null")
        return q, ok, json.dumps(dict(ou=[round(x) if isinstance(x, float) else x for x in ou], a_cote=vide, notee=[n1, n2, poids], photo=f, ms=ms, base=base, avant=avant, apres=apres, erreurs=erreurs, dits=D[:4]), ensure_ascii=False)



def ouvre(plus="", page="", js=""):
    return ouvrir("leger=1&vent=0&cable=0&adversaires=0&vie=1&ciel=beau" + plus, dossier=Path(ARGS.page) / page, taille=(1200, 800), **({"avant": js} if js else {}))


def cases(_):
    """chaque bête du jeu, dans toutes ses robes, a sa case dans l'album ; les engins n'en ont pas, et aucune case n'est impossible à remplir"""
    with ouvre("&diag=1&morceaux=0") as (p, _):
        r = p.evaluate("""() => { const hors = new Set(), sans = [], vues = new Set(); for (const F of Object.values(SCENES)) for (const e in F.especes) for (let k = 0; k < 4; k++) { const q = especeDe(e, k); if (q === null) hors.add(e); else if (ANIMAUX.has(q)) vues.add(q); else sans.push(q); } return {hors: [...hors].sort(), sans, vides: [...ANIMAUX.keys()].filter(k => !vues.has(k)), cases: ANIMAUX.size}; }""")
        return "cases", r["hors"] == ["autorail", "aviron", "ballon", "parapente", "rameur", "tracteur"] and not r["sans"] and not r["vides"] and r["cases"] == 28, json.dumps(r, ensure_ascii=False)


def suite(_):
    """repartir pendant qu'une photo se développe ; « Partager » prend la place ; une photo d'une autre heure attend"""
    D = []; dit = lambda n, x: D.append((n, bool(x)))
    with ouvre("&diag=1&morceaux=0") as (p, _):
        p.set_default_timeout(60000); p.wait_for_function("MORCEAU.L[0] && MORCEAU.L[0].pret"); p.wait_for_function("VIE.L && COUREUR.etat === 'pret'"); pas_a_pas(p); p.evaluate(LIEU, ["renard", 0, 6, 3]); ou = p.evaluate(OU); p.mouse.click(ou[0], ou[1])
        p.evaluate("() => { const q = pellicule()[0]; ecrireLS(CLE_PELLICULE, [q, {...q, id: q.id + 1}, {...q, id: q.id + 2}, {...q, id: q.id + 3, amb: 'nuit'}]); }")
        fin = "document.getElementById('bFin').dispatchEvent(new PointerEvent('pointerdown', {bubbles: true}))"; p.evaluate(fin); p.wait_for_function("!!PHOTO.travail", polling=20); p.wait_for_timeout(700); t = time.time(); p.click("#fReprendre"); t = time.time() - t; p.wait_for_function("!PHOTO.travail", polling=20)
        dit(f"on repart tout de suite ({t:.2f} s)", t < 1.5 and p.evaluate("S.mode && !S.pause && pellicule().length >= 3 && camera.fov > 40 && camera.near === .5")); reste = p.evaluate("pellicule().length")
        p.evaluate(fin); p.wait_for_function("!!PHOTO.travail", polling=20); r = p.evaluate("laisserLaPlace(async () => [PHOTO.travail === null, pellicule().length])"); dit("chacun son tour", r[0]); p.evaluate("developperArrivee()")
        p.wait_for_function("!PHOTO.travail && !aDevelopper().length", polling=50); dit("les trois sont faites", p.evaluate("PHOTO.faite.length + ' ' + ALBUM.L.length") == ("3 3" if reste == 4 else "2 3")); dit("celle de la nuit attend", p.evaluate("pellicule().map(x => x.amb).join() === 'nuit'"))
        p.click(".a-photos button"); dit("elle s'ouvre depuis l'arrivée", p.evaluate("!!document.querySelector('#album .al-grande img') && document.querySelector('#album footer p').textContent.includes('la nuit')")); p.click("[data-retour]"); p.click("[data-fermer]"); dit("aucune erreur", not p.evaluate("__erreurs"))
    return "suite", all(x for _, x in D), " | ".join(("" if x else "FAUX ") + n for n, x in D)


FICHE = {"id": 1798650000000, "e": "renard", "pays": "petit-col", "nom": "Le petit col", "amb": "jour", "s": 131.99, "scene": "renard", "eau": False, "vole": False, "sol": True, "nid": None, "bain": [1, 1, 1], "gris": 0, "mouille": 0, "b": None, "autres": []}


def menu(q):
    """au menu : la photo qui restait se développe toute seule ; menu0 : l'appareil refuse la base, et l'on part rouler pendant qu'elle se fait"""
    base = q == "menu1"; D = []; dit = lambda n, x: D.append((n, bool(x)))
    js = "" if base else "Object.defineProperty(window, 'indexedDB', {value: {open() { throw new Error('interdit'); }}});"
    mettre = "f => { const a = at(300), x = a.x + 9 * Math.cos(a.h), z = a.z + 9 * Math.sin(a.h), n = [x, hauteur(x, z), z]; ecrireLS(CLE_PELLICULE, [{...f, s: 290, nid: n, b: ['renard_assis', 0, 1, ...n, 1, 0, 0, 'assis']}]); }"
    with ouvre(js=js) as (p, _):
        p.set_default_timeout(45000); p.evaluate(mettre, FICHE); p.wait_for_function("PHOTO.faite.length === 1", polling=50); p.wait_for_function("!PHOTO.travail", polling=20)
        dit("développée au menu", p.evaluate("ALBUM.L.length === 1 && !pellicule().length && MENU.ouvert && !S.mode && camera.fov > 20 && !__erreurs.length")); dit("le bouton le dit", p.evaluate("majBoutonAlbum().then(() => document.querySelector('#mbAlbum.neuf b').textContent)") == "1/28")
        if ARGS.images: p.screenshot(path=str(Path(ARGS.images) / f"{q}.png"))
        p.evaluate(mettre, FICHE); p.evaluate("REPOS.t = -1e9"); p.wait_for_function("!!PHOTO.travail", polling=20); p.evaluate("commencer('vraie')"); p.wait_for_function("!PHOTO.travail", polling=20); p.wait_for_timeout(300)
        dit("rouler pendant qu'elle se développe", p.evaluate("S.mode === 'vraie' && !S.pause && !MENU.ouvert && pellicule().length === 1 && camera.near === .5 && !__erreurs.length"))
    return q, all(x for _, x in D), " | ".join(("" if x else "FAUX ") + n for n, x in D)

if __name__ == "__main__":
    A = argparse.ArgumentParser(); A.add_argument("scenes", nargs="*"); A.add_argument("--images", default=""); A.add_argument("--page", default=str(ICI / "dist")); A.add_argument("--k", type=int, default=0); A.add_argument("--ensemble", type=int, default=3); A.add_argument("--grand", action="store_true"); a = ARGS = A.parse_args()
    if a.images: Path(a.images).mkdir(parents=True, exist_ok=True)
    L = {"tout": TOUT, "tout1": TOUT[::2], "tout2": TOUT[1::2]}.get(" ".join(a.scenes)) or a.scenes or VITE; mal = 0
    with ThreadPoolExecutor(a.ensemble) as T:
        for q, ok, dit in T.map(lambda q: suite(q) if q == "suite" else cases(q) if q == "cases" else menu(q) if q in ("menu1", "menu0") else une(q, a), L): mal += ok is False; print("bon  " if ok else "sans  " if ok is None else "FAUX ", q, "|", dit, flush=True)
    sys.exit(bool(mal))
