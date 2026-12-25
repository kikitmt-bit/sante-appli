"""Le parcours japonais, vu dans le vrai jeu :   python outils/japon_voir.py dossier 3374 [3300 …] [--moitie] [--leger] [--sans=jherbe,jeau]
Une image par mètre demandé (dossier/3374.webp), la caméra du jeu, le cycliste compris ; et, pour chacune, le nombre de triangles et de dessins. Refait la page avant."""
import json, sys
from pathlib import Path
ICI = Path(__file__).resolve().parent.parent; sys.path[:0] = [str(ICI), str(ICI / "outils")]
import fabriquer, essai
from PIL import Image

args = [a for a in sys.argv[1:] if not a.startswith("--")]; opt = {a[2:].split("=")[0]: a.split("=")[-1] for a in sys.argv[1:] if a.startswith("--")}
sortie = Path(args[0]); sortie.mkdir(parents=True, exist_ok=True); metres = [float(a) for a in args[1:]]; page = fabriquer.page(ICI / "dist" / "japon", "niveau-japon").parent
suite = json.loads((ICI / "niveau-japon/circuit.json").read_text(encoding="utf-8"))["morceaux"]["suite"]; morceaux = sorted({max((m, k) for m, k in suite if m <= x)[1] for x in metres})
with essai.ouvrir(f"diag=1&fige&s={metres[0]:.0f}&adversaires=0&morceaux={','.join(map(str, morceaux))}" + ("&leger=1" if "leger" in opt else ""), dossier=page, avant="window.__couleurs = 1; ") as (p, s):
    p.on("console", lambda m: m.type in ("error", "warning") and print("console :", m.text[:300])); p.evaluate("(async () => { const L = PARAMS.get('morceaux').split(',').map(Number); for (let i = 0; i < 1500 && !L.every(k => MORCEAU.L[k] && MORCEAU.L[k].pret); i++) { rangerMorceaux(); await new Promise(r => setTimeout(r, 100)); } })()"); assert p.evaluate("PARAMS.get('morceaux').split(',').every(k => MORCEAU.L[+k] && MORCEAU.L[+k].pret)"), "un morceau du décor manque : moins de photos à la fois"; print(essai.pas_a_pas(p))
    for n in [n for n in opt.get("sans", "").split(",") if n]: p.evaluate("n => scene.traverse(o => { if (o.material === MATIERES[n]) o.visible = false; })", n)
    for x in metres:
        p.evaluate("s => __b.pose(s, 14)", x); im = Image.fromarray(essai.photo(p, x)); r = p.evaluate("(() => { renderer.info.autoReset = false; renderer.info.reset(); dessiner(); const r = renderer.info.render, m = {}; for (const o of BLOCS.liste) { const k = Object.keys(MATIERES).find(k => MATIERES[k] === o.material), b = o.userData.bloc; m[k] = (m[k] || 0) + b.vus / 3; } const q = {tri: r.triangles, dessins: r.calls, m}; renderer.info.autoReset = true; return q; })()")
        print(int(x), "m :", r["tri"], "triangles,", r["dessins"], "dessins ;", {k: int(v) for k, v in r["m"].items()}); im = im.resize((960, 540), Image.LANCZOS) if "moitie" in opt else im; im.save(sortie / f"{x:.0f}.webp", quality=92)
    print("erreurs :", p.evaluate("__erreurs"))
