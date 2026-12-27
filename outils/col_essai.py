"""Le petit col repeint, vu dans le vrai jeu : la page du petit col, sa route et sa caméra, avec le nouveau décor (atelier/col.py, à lancer avant).
    python outils/col_essai.py dossier 930 [920 940 …]        une image par mètre du tour (dossier/0930.jpg), et pour chacune ses triangles et ses dessins
    python outils/col_essai.py dossier tour=25 [de=0 a=2197]   une image tous les 25 m, avec sept pages l'une après l'autre (un morceau de décor chacune : la mémoire de ce PC)
    python outils/col_essai.py dossier passages [morceaux=1,2] là où l'on passe d'un morceau de décor au suivant : la même vue avec l'un puis avec l'autre, et ce qui change
    python outils/col_essai.py dossier scintille [pas=12] [de=0 a=2197]   ce qui clignote : la même image, la caméra décalée de 2 mm (comme outils/grece_scintille.py) ; les points qui changent, en rose, dans le dossier
    python outils/col_essai.py dossier surpeint [pas=50] [de=0 a=2197]    combien de fois les feuilles et l'herbe repeignent l'écran (comme outils/japon_surpeint.py) : au-delà de 1,5 écran de feuilles, le vélo ralentit
    --leger : le décor allégé (dist/col-leger, outils/alleger.py) au lieu du décor entier ; --prete : la page est déjà faite
La page : dist/col-repeint/ (sur ce PC seulement ; elle n'est jamais envoyée avec les autres)."""
import base64, hashlib, json, re, shutil, sys
from pathlib import Path
ICI = Path(__file__).resolve().parent.parent; sys.path[:0] = [str(ICI), str(ICI / "outils"), str(ICI / "atelier")]
import fabriquer, essai
from col_roules import ROULES

BRUT, LEGER, PAGE, LONG = ICI / "dist" / "col-brut", ICI / "dist" / "col-leger", ICI / "dist" / "col-repeint", ROULES[-1][1]
MODULES = ("monde/col", "monde/suite", "ecrans/visite")   # ce que la page du petit col n'a pas : les matières, les morceaux, la visite sans vélo (?test=1)
CHANGE = ((r"const az = 212 \* Math\.PI / 180, el = 31 \*", "const az = 236 * Math.PI / 180, el = 31 *"), (r"\{brume: 260, loin: 1000\} : \{brume: 400, loin: 1000\}", "{brume: 260, loin: 12000} : {brume: 400, loin: 12000}"))
def lire_jeu():
    """le jeu du petit col, avec son nouveau décor en sept morceaux"""
    jeu = fabriquer.lire_jeu() + "\nconst ARRIVER = {bande: null}; function bandeMaj() {}\n" + "\n".join(fabriquer.leger((ICI / f"code/{m}.js").read_text(encoding="utf-8")) for m in MODULES)   # une boucle : pas de bandeau d'arrivée
    for a, b in (*CHANGE, *fabriquer.plusieurs(-76, -386)): assert len(re.findall(a, jeu)) == 1, a; jeu = re.sub(a, lambda _: b, jeu)
    return fabriquer.poseur(jeu, json.dumps({"suite": [[a, k] for k, (a, _) in enumerate(ROULES)], "fenetres": [[-76, -386]] * len(ROULES), "ani": 4}) + f", M_ARRIVEE = {LONG}, DEMI = 2.1")
def page(sortie=PAGE, source=BRUT):
    """la page de l'essai ; source : le décor entier, ou l'allégé"""
    PAGE = Path(sortie); PAGE.mkdir(parents=True, exist_ok=True); F = sorted(f for f in source.iterdir() if f.suffix in (".gz", ".webp")); e = hashlib.sha256(b"".join(f.name.encode() + f.read_bytes() for f in F)).hexdigest()[:12]; d = PAGE / f"{source.name}-{e}"
    if not d.exists():
        for v in [v for v in PAGE.iterdir() if re.fullmatch(r"(niveau|col-brut|col-leger)-[0-9a-f]{12}", v.name)]: shutil.rmtree(v)
        d.mkdir(); [shutil.copy(f, d / f.name) for f in F]
    (coureur, _), (menu, _), (ambiances, _) = (fabriquer.deposer(n, PAGE) for n in ("coureur", "menu", "ambiances")); poids = sum(f.stat().st_size for f in F if not re.search(r"-\d\.", f.name)); lieux = dict(DOSSIER_NIVEAU=f"./{d.name}/", DOSSIER_AMBIANCES=ambiances, POIDS_NIVEAU=poids, DOSSIER_COUREUR=coureur, DOSSIER_MENU=menu, ROUTE=base64.b64encode((ICI / "niveau" / "route.bin").read_bytes()).decode())
    html = (ICI / "page.html").read_text(encoding="utf-8").replace("__STYLE__", (ICI / "page.css").read_text(encoding="utf-8").replace("__MENU__", menu)).replace("__JEU__", "const " + ", ".join(k + " = " + json.dumps(v) for k, v in lieux.items()) + ";\n" + lire_jeu()); (PAGE / "index.html").write_bytes(html.encode()); return PAGE

def preparer():
    """le dossier du décor allégé : les images du décor entier, la route, les morceaux (ce que lit outils/alleger.py) ; les paquets d'avant restent jusqu'à ce qu'il les réécrive"""
    LEGER.mkdir(exist_ok=True); [shutil.copy(f, LEGER / f.name) for f in BRUT.iterdir() if f.suffix == ".webp" or (f.suffix == ".gz" and not (LEGER / f.name).exists())]; shutil.copy(ICI / "niveau" / "route.bin", LEGER / "route.bin"); (LEGER / "circuit.json").write_text(json.dumps({"morceaux": {"suite": [[a, k] for k, (a, _) in enumerate(ROULES)] + [[LONG, 0]]}}))


PRENDRE = """() => { const vrai = dessiner; window.__prendre = (s, n, type) => { dessiner = () => {}; __aller(s); for (let k = 0; k < n; k++) { S.s = s; __b.image(); } dessiner = vrai; S.s = s; RENDU_TOT.pret = false; __b.image(); dessiner(); return renderer.domElement.toDataURL(type, .92); };
  window.__poids = () => { renderer.info.autoReset = false; renderer.info.reset(); dessiner(); const r = renderer.info.render, m = {}; for (const o of BLOCS.liste) { const k = Object.keys(MATIERES).find(k => MATIERES[k] === o.material), b = o.userData.bloc; m[k] = (m[k] || 0) + Math.round(b.vus / 3); } const q = {tri: r.triangles, dessins: r.calls, m}; renderer.info.autoReset = true; return q; }; }"""
def passages(sortie, d, seuls=None):
    """à chaque passage, la même vue avec le morceau d'avant et avec celui d'après : ce qui change (des points, sur deux millions) ; les deux images et leur différence, si elle se voit"""
    import cv2, numpy as np; Path(sortie).mkdir(parents=True, exist_ok=True); lire = lambda t: cv2.imdecode(np.frombuffer(base64.b64decode(t.split(",")[1]), "u1"), 1)
    for k, (a, _) in enumerate(ROULES):
        if seuls and k not in seuls: continue
        v = (k - 1) % len(ROULES)
        with essai.ouvrir(f"leger=1&diag=1&morceaux={v},{k}&s={a or LONG - 3}&vent=0&cable=0&veille=0&adversaires=0", dossier=d) as (p, _):
            p.wait_for_function("L => L.every(k => MORCEAU.L[k] && MORCEAU.L[k].pret)", arg=[v, k]); essai.pas_a_pas(p); p.evaluate(PRENDRE); m = (a - 2) % LONG
            A, B = (lire(p.evaluate(f, [m, q])) for q, f in ((v, "([s, k]) => { MORCEAU.voulu = () => k; return __prendre(s, 24, 'image/png'); }"), (k, "([s, k]) => { MORCEAU.voulu = () => k; choisirMorceau(); majBlocs(camera); RENDU_TOT.pret = false; dessiner(); return renderer.domElement.toDataURL('image/png'); }")));   # la deuxième sans avancer d'un instant : ni le vent ni le cycliste ne bougent
            e = (np.abs(A.astype(int) - B).max(2) > 24).astype("u1"); n, _, st, _ = cv2.connectedComponentsWithStats(cv2.dilate(e, np.ones((5, 5), "u1"))); print(f"passage {a} (morceaux {v} et {k}) : {int(e.sum())} points changent, la plus grosse tache {int(st[1:, 4].max()) if n > 1 else 0}", flush=True)
            cv2.imwrite(str(Path(sortie) / f"passage-{a:04d}.jpg"), np.vstack([A, B, np.repeat(e[:, :, None] * 255, 3, 2)])[::2, ::2])
def morceau(d, k, m, taille=None, plus=""):
    """le jeu ouvert au mètre m, avec le seul morceau k"""
    import contextlib
    @contextlib.contextmanager
    def ouvert():
        with essai.ouvrir(f"leger=1&diag=1&morceaux={k}&s={m:.0f}&vent=0&cable=0&veille=0&adversaires=0{plus}", dossier=d, **({"taille": taille} if taille else {})) as (p, _): p.wait_for_function("k => MORCEAU.L[k] && MORCEAU.L[k].pret", arg=k); essai.pas_a_pas(p); p.set_default_timeout(280000); yield p
    return ouvert()
def scintille(sortie, d, de, a, pas):
    """-> par morceau, les endroits où un paquet de points change d'un coup : [force sur 81, points, mètre, x, y]"""
    import cv2, numpy as np; from grece_scintille import LIRE; sortie = Path(sortie); sortie.mkdir(parents=True, exist_ok=True)
    for k, (u0, u1) in enumerate(ROULES):
        M = [float(m) for m in np.arange(max(u0, 4), u1, pas) if de <= m < a]; L = []
        if not M: continue
        with morceau(d, k, M[0], (1290, 726)) as p:
            p.evaluate(LIRE)
            for m in M:
                W, H, q, im = p.evaluate("s => __sc(s)", m)
                if not q: continue
                q = np.frombuffer(base64.b64decode(q), "u1").reshape(H, W)[::-1]; n = (q > 0).astype("f4"); n[int(H * .42):int(H * .80), int(W * .44):int(W * .56)] = 0; t = cv2.boxFilter(n, -1, (9, 9), normalize=False); v = float(t.max())   # sans le cycliste
                if v >= 48: y, x = np.unravel_index(t.argmax(), t.shape); L.append((round(v), int((t >= 48).sum()), int(m), int(x), int(y))); I = np.frombuffer(base64.b64decode(im), "u1").reshape(H, W, 4)[::-1, :, 2::-1].copy(); I[q > 0] = (255, 0, 255); cv2.imwrite(str(sortie / f"{int(m):04d}.jpg"), I)
        print("morceau", k, ":", len(M), "images,", len(L), "endroits", sorted(L, key=lambda e: -e[1])[:10], flush=True)
def surpeint(d, de, a, pas):
    from japon_surpeint import COMPTE
    for k, (u0, u1) in enumerate(ROULES):
        M = [m for m in range(int(de) + 5, int(a), int(pas)) if u0 <= m < u1]
        if not M: continue
        with morceau(d, k, M[0], (960, 540)) as p:
            for m in M: r = p.evaluate(COMPTE, [float(m), 6.5]); print(f"{m} m", *(f"{n} {q['cartes']:.0f} cartes : {q['vrai']} écran (au mieux {q['auMieux']}, sans rien cacher {q['sansRienCacher']})" for n, q in r.items()), sep=" | ", flush=True)
def photos(sortie, metres, plus="", type="jpg", dire=print, d=None):
    """-> pour chaque mètre, ce qui se dessine. Une page par morceau de décor : jamais plus de deux en mémoire"""
    sortie = Path(sortie); sortie.mkdir(parents=True, exist_ok=True); d = str(d or page()); R = {}
    for k, (a, b) in enumerate(ROULES):
        L = [m for m in metres if a <= m % LONG < b]
        if not L: continue
        with essai.ouvrir(f"leger=1&diag=1&morceaux={k}&s={L[0]:.0f}&vent=0&cable=0&veille=0&adversaires=0{plus}", dossier=d) as (p, _):
            p.wait_for_function("k => MORCEAU.L[k] && MORCEAU.L[k].pret", arg=k); essai.pas_a_pas(p); p.evaluate(PRENDRE)
            for m in L: (sortie / f"{m:04.0f}.{type}").write_bytes(base64.b64decode(p.evaluate("([s, t]) => __prendre(s, 24, t)", [m, "image/jpeg" if type == "jpg" else "image/png"]).split(",")[1])); R[m] = r = p.evaluate("__poids()"); dire(int(m), "m :", r["tri"], "triangles,", r["dessins"], "dessins ;", r["m"])
            e = p.evaluate("[...__erreurs, ...renderer.info.programs.filter(q => q.diagnostics && !q.diagnostics.runnable).map(q => q.name + ' : ' + JSON.stringify(q.diagnostics).slice(0, 600))]"); e and print("erreurs, morceau", k, ":", e)
    return R


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf8"); A = [a for a in sys.argv[2:] if not a.startswith("--")]; O = dict(a.split("=") for a in A if "=" in a); M = [float(a) for a in A if a[0].isdigit()] or [float(m) for m in range(int(O.get("de", 5)), int(O.get("a", LONG)), int(O.get("tour", 25)))]; d = str(PAGE if "--prete" in sys.argv else page(source=LEGER if "--leger" in sys.argv else BRUT))
    entre = lambda pas: (float(O.get("de", 0)), float(O.get("a", LONG)), float(O.get("pas", pas)))
    passages(sys.argv[1], d, [int(k) for k in O.get("morceaux", "").split(",") if k]) if "passages" in A else scintille(sys.argv[1], d, *entre(12)) if "scintille" in A else surpeint(d, *entre(50)) if "surpeint" in A else photos(sys.argv[1], M, d=d)
