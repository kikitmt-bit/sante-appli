"""Le carnet de photos, de bout en bout dans le vrai jeu : on touche une bête à l'écran, la sortie se finit, la photo se développe, l'album la montre.   python tests/carnet.py [renard@petit-col heron@voie-verte:4 herisson@petit-col/nuit …] [--images dossier] [--page dist] [--ensemble 3]
Sans scène : un tour rapide (~1 min). `tout` : chaque animal. `album` : l'écran de l'album seul, `suite` : repartir pendant qu'une photo se développe, une photo qui attendait au menu, la base interdite.   Écrit <scène>.jpg."""
import argparse, base64, json, sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
ICI = Path(__file__).resolve().parent.parent; sys.path[:0] = [str(ICI), str(ICI / "outils")]
from essai import ouvrir, pas_a_pas
from vie_film import LIEU

VITE = ["renard@petit-col", "heron@voie-verte:4", "papillons@petit-col"]
TOUT = VITE + [n + "@petit-col" for n in "chevreuils lievre marmotte ecureuil petits moineaux pies corneilles milan hirondelles grues vaches chevaux moutons".split()] + ["chat@grece", "herisson@petit-col/nuit", "effraie@petit-col/nuit", "canards@voie-verte:4", "cygnes@voie-verte:4", "chevreuils@petit-col/neige", "renard@petit-col/brume", "lievre@petit-col/soir", "pies@petit-col/pluie", "vaches@voie-verte"]
OU = """() => { const f = FILM, b = f.sc.betes.filter(b => !b.absent && b.vue).sort((a, c) => a.dMoi - c.dMoi)[0]; if (!b) return null; const v = new THREE.Vector3(b.x, b.y + .5 * Math.min(1, b.E.rayon || 1) * b.taille, b.z); camera.updateMatrixWorld(); camera.matrixWorldInverse.copy(camera.matrixWorld).invert(); v.project(camera); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight, especeDe(b.troupe, b.robe), Math.round(b.dMoi)]; }"""
IMAGE = "async n => { const f = PHOTO.faite[n], r = new FileReader(); return await new Promise(ok => { r.onload = () => ok(r.result.split(',')[1]); r.readAsDataURL(f.image); }); }"


def une(q, a):
    nom, _, amb = q.partition("/"); nom, _, c = nom.partition("@"); c, _, m = c.partition(":"); m = int(m or 0); D = []
    with ouvrir(f"leger=1&diag=1&vent=0&cable=0&adversaires=0&vie=1&ciel=beau&ambiance={amb or 'jour'}&morceaux={m}", dossier=Path(a.page) / (c if c != "petit-col" else ""), taille=(1920, 1080) if a.grand else (1200, 800)) as (p, _):
        p.on("console", lambda x: D.append(x.text[:300]) if x.type in ("warning", "error") and "GL Driver" not in x.text and "Failed to load" not in x.text else None); p.set_default_timeout(150000)
        p.wait_for_function("k => MORCEAU.L[k] && MORCEAU.L[k].pret", arg=m); p.wait_for_function("VIE.L && COUREUR.etat === 'pret'"); p.evaluate("lireAlbum()"); pas_a_pas(p)
        r = p.evaluate(LIEU, [nom, a.k, 6, 3])
        if not r: return q, False, "rien trouvé"
        ou = p.evaluate(OU)
        if not ou: return q, False, "pas à l'image"
        p.mouse.click(5, 400); vide = p.evaluate("pellicule().length"); p.mouse.click(ou[0], ou[1]); n1 = p.evaluate("pellicule().length"); p.mouse.click(ou[0], ou[1]); n2 = p.evaluate("pellicule().length"); poids = p.evaluate("JSON.stringify(pellicule()).length")
        avant = p.evaluate("[S.s, camera.fov, camera.near, scene.children.length]"); p.evaluate("document.getElementById('bFin').dispatchEvent(new PointerEvent('pointerdown', {bubbles: true}))")
        p.wait_for_function("PHOTO.faite.length || !pellicule().length"); p.wait_for_function("!PHOTO.travail"); apres = p.evaluate("[S.s, camera.fov, camera.near, scene.children.length]"); f = p.evaluate("PHOTO.faite.map(f => [f.e, f.image.size])"); ms = p.evaluate("PHOTO.ms")
        if a.images and f: (Path(a.images) / (q.replace("@", "-").replace("/", "-").replace(":", "-") + ".jpg")).write_bytes(base64.b64decode(p.evaluate(IMAGE, 0)))
        if a.images and a.grand: p.screenshot(path=str(Path(a.images) / "arrivee.png"))
        base = p.evaluate("dansAlbum('readonly', s => s.getAll()).then(L => L.map(f => f.e))"); erreurs = p.evaluate("__erreurs")
        ok = n1 == 1 and n2 == 1 and len(f) == 1 and f[0][0] == ou[2] and base == [ou[2]] and not erreurs and not D and avant[:3] == apres[:3] and p.evaluate("pellicule().length") == 0 and p.evaluate("!S.fige && S.pause && MORCEAU.pour === null")
        return q, ok, json.dumps(dict(ou=[round(x) if isinstance(x, float) else x for x in ou], a_cote=vide, notee=[n1, n2, poids], photo=f, ms=ms, base=base, avant=avant, apres=apres, erreurs=erreurs, dits=D[:4]), ensure_ascii=False)


if __name__ == "__main__":
    A = argparse.ArgumentParser(); A.add_argument("scenes", nargs="*"); A.add_argument("--images", default=""); A.add_argument("--page", default=str(ICI / "dist")); A.add_argument("--k", type=int, default=0); A.add_argument("--ensemble", type=int, default=3); A.add_argument("--grand", action="store_true"); a = A.parse_args()
    if a.images: Path(a.images).mkdir(parents=True, exist_ok=True)
    L = TOUT if a.scenes == ["tout"] else a.scenes or VITE; mal = 0
    with ThreadPoolExecutor(a.ensemble) as T:
        for q, ok, dit in T.map(lambda q: une(q, a), L): mal += not ok; print("bon  " if ok else "FAUX ", q, "|", dit, flush=True)
    sys.exit(bool(mal))
