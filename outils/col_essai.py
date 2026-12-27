"""Le petit col repeint, vu dans le vrai jeu : la page du petit col, sa route et sa caméra, avec le nouveau décor (atelier/col.py, à lancer avant).
    python outils/col_essai.py dossier 930 [920 940 …]     une image par mètre du tour (dossier/930.png), et pour chacune ses triangles et ses dessins. La page : dist/col-repeint/ (sur ce PC seulement)"""
import base64, hashlib, json, re, shutil, sys
from pathlib import Path
ICI = Path(__file__).resolve().parent.parent; sys.path[:0] = [str(ICI), str(ICI / "outils")]
import fabriquer, essai

BRUT, PAGE = ICI / "dist" / "col-brut", ICI / "dist" / "col-repeint"
CHANGE = ((r"const az = 212 \* Math\.PI / 180, el = 31 \*", "const az = 236 * Math.PI / 180, el = 31 *"), (r"\{brume: 260, loin: 1000\} : \{brume: 400, loin: 1000\}", "{brume: 260, loin: 12000} : {brume: 400, loin: 12000}"))
def page():
    PAGE.mkdir(parents=True, exist_ok=True); F = [f for f in BRUT.iterdir() if f.suffix in (".gz", ".webp")]; e = hashlib.sha256(b"".join(f.name.encode() + f.read_bytes() for f in sorted(F))).hexdigest()[:12]; d = PAGE / f"niveau-{e}"
    if not d.exists():
        for v in PAGE.glob("niveau-????????????"): shutil.rmtree(v)
        d.mkdir(); [shutil.copy(f, d / f.name) for f in F]
    (coureur, _), (menu, _), (ambiances, _) = (fabriquer.deposer(n, PAGE) for n in ("coureur", "menu", "ambiances")); lieux = dict(DOSSIER_NIVEAU=f"./{d.name}/", DOSSIER_AMBIANCES=ambiances, POIDS_NIVEAU=sum(f.stat().st_size for f in F), DOSSIER_COUREUR=coureur, DOSSIER_MENU=menu, ROUTE=base64.b64encode((ICI / "niveau" / "route.bin").read_bytes()).decode())
    jeu = fabriquer.lire_jeu() + "\n" + fabriquer.leger((ICI / "code/monde/col.js").read_text(encoding="utf-8"))
    for a, b in CHANGE: assert len(re.findall(a, jeu)) == 1, a; jeu = re.sub(a, lambda _: b, jeu)
    html = (ICI / "page.html").read_text(encoding="utf-8").replace("__STYLE__", (ICI / "page.css").read_text(encoding="utf-8").replace("__MENU__", menu)).replace("__JEU__", "const " + ", ".join(k + " = " + json.dumps(v) for k, v in lieux.items()) + ";\n" + jeu); (PAGE / "index.html").write_bytes(html.encode()); return PAGE


PRENDRE = """() => { const vrai = dessiner; window.__prendre = (s, n) => { dessiner = () => {}; __aller(s); for (let k = 0; k < n; k++) { S.s = s; __b.image(); } dessiner = vrai; S.s = s; RENDU_TOT.pret = false; __b.image(); dessiner(); return renderer.domElement.toDataURL("image/png"); };
  window.__poids = () => { renderer.info.autoReset = false; renderer.info.reset(); dessiner(); const r = renderer.info.render, m = {}; for (const o of BLOCS.liste) { const k = Object.keys(MATIERES).find(k => MATIERES[k] === o.material), b = o.userData.bloc; m[k] = (m[k] || 0) + Math.round(b.vus / 3); } const q = {tri: r.triangles, dessins: r.calls, m}; renderer.info.autoReset = true; return q; }; }"""
def photos(sortie, metres, plus=""):
    sortie = Path(sortie); sortie.mkdir(parents=True, exist_ok=True)
    with essai.ouvrir(f"leger=1&diag=1&s={metres[0]:.0f}&vent=0&cable=0&veille=0&adversaires=0{plus}", dossier=str(page())) as (p, _):
        essai.pas_a_pas(p); p.evaluate(PRENDRE)
        for m in metres: (sortie / f"{m:.0f}.png").write_bytes(base64.b64decode(p.evaluate("s => __prendre(s, 24)", m).split(",")[1])); r = p.evaluate("__poids()"); print(int(m), "m :", r["tri"], "triangles,", r["dessins"], "dessins ;", r["m"])
        print("erreurs :", p.evaluate("[...__erreurs, ...renderer.info.programs.filter(q => q.diagnostics && !q.diagnostics.runnable).map(q => q.name + ' : ' + JSON.stringify(q.diagnostics).slice(0, 600))]"))


if __name__ == "__main__": sys.stdout.reconfigure(encoding="utf8"); photos(sys.argv[1], [float(a) for a in sys.argv[2:]])
