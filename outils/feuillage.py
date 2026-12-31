"""Le budget de plantes d'un niveau (31/12) : où les feuilles et l'herbe coûtent trop cher au vélo, sur tout le parcours, sans le vélo.
    python outils/feuillage.py dist/page [pas=25] [de=0 a=fin] [avant=dist/autre] [heure=nuit] [rapport=dist/feuillage/page.jpg] [v=12.5]
Une seule note par endroit : 100 % = le vélo ralentit ; viser OBJECTIF au plus. L'outil finit en échec (code 1) dès qu'un endroit dépasse 100 %.
Aux pires endroits il dit quelles plantes coûtent, à quelle distance, et quoi faire. avant= : la même mesure sur une autre page, et où ça s'allège ou s'alourdit. heure=nuit : le même niveau la nuit, où il reste un peu moins de place pour les plantes (le petit col ; l'île grecque a sa page à part, grece-nuit).
Le rapport est une image : la courbe du niveau, puis ces endroits, en rouge là où ça s'empile.
La note vient du vrai jeu, dans l'ordre exact où il dessine : combien de fois l'écran est repeint par les feuilles et par l'herbe, points vides compris, fois ce que ça coûte sur le vélo (FEUILLES, HERBE).
D'où viennent ces chiffres et ce que la note ne dit pas : METHODE.md, « Le budget de plantes ». Elle vaut pour un niveau aux bords lissés (la règle partout), et ne remplace pas la mesure sur le vélo (outils/velo/moment.py).
Deux pages de jeu à la fois : rien d'autre en même temps sur ce PC."""
import base64, io, json, sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

ICI = Path(__file__).resolve().parent.parent; sys.path[:0] = [str(ICI), str(ICI / "outils"), str(ICI / "atelier")]
import essai
from alleger import ALLURE
from inspecter import morceaux

FEUILLES, HERBE = 7.9, 6.5   # millions de tours de la carte graphique du vélo pour un écran de feuilles, un écran d'herbe (outils/velo/detail.py, 31/12 : 11 endroits de la voie verte ; vérifié au Japon, 10,3 prévus et 10,1 mesurés)
TOUT = 30.7              # ce que plantes et reste du décor peuvent coûter ensemble : avec 13,6 de plantes et 16,7 de reste, le vélo tenait 29 images/s ; avec 14,7 de plantes, 25
RESTE = {"japon": 20.8}  # le sol, le bâti, le ciel, les cyclistes : 16,7 sur la voie verte, et par défaut. Se mesure sur le vélo : detail.py --libre page mètres jfeuilles+jherbe, puis le total moins cette économie
NUIT = 1.                # ce que la nuit ajoute au reste (le phare, le ciel) : la même page, au même endroit, le jour puis la nuit (petit col, 29/12, 330 et 690 m : 0,4 à 1,4)
OBJECTIF = 75            # % : de quoi garder un peu de marge
PRES, LOIN = 25, 80   # mètres : « de près » s'arrête là, « au loin » commence là
MAL_RANGE = 1.35      # au-delà de tant de fois le coût du rangement parfait, c'est l'ordre qu'il faut revoir
MATIERES = {"feuilles": ("jfeuilles", "feuilles"), "herbe": ("jherbe", "touffes")}   # le nouveau dessin, l'ancien (l'île grecque)

# __feuillage(mètre, vitesse, dessins, image) : dessins = null, ou pour chaque famille ses rectangles sur la planche des feuilles (lesquelles coûtent)
MESURE = """() => { const allure = ALLURE, W = 960, H = 540, cible = new THREE.WebGLRenderTarget(W, H), S1 = new THREE.Scene(), gl = renderer.getContext(), A = new Uint8Array(W * H * 4), faites = new Map(); S1.autoUpdate = false;
  const [F, H_] = [FEUILLES_, HERBE_].map(L => L.map(n => MATIERES[n]).filter(Boolean)), sorte = o => F.includes(o.material) ? 1 : H_.includes(o.material) ? 2 : 0;
  const copie = (m, cle, f) => { const k = m.uuid + cle; if (!faites.has(k)) { const q = m.clone(); q.uniforms = m.uniforms; q.onBeforeCompile = m.onBeforeCompile; q.customProgramCacheKey = m.customProgramCacheKey; q.visible = true; f(q); faites.set(k, q); } return faites.get(k); };
  const poser = m => copie(m, "pose", q => { q.colorWrite = false; });
  /* une seule matière pour les deux gestes : compter chaque point calculé (uPose 0), ou poser la profondeur des seuls points pleins (uPose 1) */
  const compter = (m, corps) => copie(m, corps, q => { q.fragmentShader = q.fragmentShader.replace(/void main\\(\\) *\\{/, "uniform float uPose; void plante_() {") + " void main() { if (uPose > .5) { plante_(); return; } float d = 1. / gl_FragCoord.w; " + corps + " }"; if (!q.fragmentShader.includes("plante_() {")) throw "le dessin des plantes a changé : voir feuillage.py";
    Object.assign(q, {blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, transparent: true, depthWrite: false, depthFunc: THREE.LessEqualDepth}); });
  const maille = (o, m) => { const q = new THREE.Mesh(o.geometry, m), b = o.userData.bloc; q.frustumCulled = false; q.matrixWorld.copy(o.matrixWorld); q.matrixAutoUpdate = false; if (b && !sorte(o)) q.onBeforeRender = () => { BLOC_VU = b; }; return q; };
  const peindre = q => { S1.children = [q]; renderer.render(S1, camera); };
  /* three.js prépare la matière et ne dessine rien (0 coin) ; puis on dessine nous-mêmes, quatre cartes à la fois : cent fois moins de travail pour le PC */
  const alterner = (o, m, gestes) => { const q = maille(o, m), oct = o.geometry.index.array.BYTES_PER_ELEMENT, type = oct === 2 ? gl.UNSIGNED_SHORT : gl.UNSIGNED_INT; o.geometry.setDrawRange(0, 0); let fait = false;
    q.onAfterRender = () => { const u = gl.getUniformLocation(gl.getParameter(gl.CURRENT_PROGRAM), "uPose"); fait = !!u; const geste = (p, a, n) => { gl.uniform1f(u, p); gl.colorMask(!p, !p, !p, !p); gl.depthMask(!!p); gl.drawElements(gl.TRIANGLES, n, type, a * oct); };
      for (const [a, n] of suites_.get(o)) for (let j = 0; j < n; j += 24) for (const p of gestes) geste(p, a + j, Math.min(24, n - j)); gl.colorMask(true, true, true, true); gl.depthMask(false); }; peindre(q); if (!fait) throw "la mesure n'a rien dessiné"; };
  const suites = o => { const b = o.userData.bloc, g = o.geometry; return b ? Array.from({length: b.n}, (_, j) => [b.debuts[j] / b.octets, b.nombres[j]]) : [[0, Math.min(g.drawRange.count, g.index.count)]]; };
  /* le jeu, objet après objet, dans son ordre ; les plantes quatre cartes à la fois : compter, puis poser leur profondeur. range : la profondeur de toutes les plantes d'abord (le rangement parfait) */
  const passe = (L, corps, range) => { renderer.setRenderTarget(cible); renderer.setClearColor(0, 0); renderer.clear(); let cartes = 0;
    if (range) for (const o of L) if (sorte(o) === 1) alterner(o, compter(o.material, corps[1]), [1]);
    for (const o of L) { const s = sorte(o); if (!s) { peindre(maille(o, poser(o.material))); continue; } if (!corps[s]) continue; alterner(o, compter(o.material, corps[s]), [0, 1]); if (s === 1) for (const [, n] of suites_.get(o)) cartes += n / 6; }
    gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, A); const t = [0, 0, 0, 0]; let plein = 0, haut = 0; for (let i = 0; i < A.length; i += 4) { t[0] += A[i]; t[1] += A[i + 1]; t[2] += A[i + 2]; t[3] += A[i + 3]; const q = A[i] + A[i + 1] + A[i + 2]; if (q) plein++; if (q > haut) haut = q; }
    return {t: t.map(v => v / (W * H)), cartes, plein: plein / (W * H), haut}; };
  let suites_ = new Map(); const U = "1. / 255.", BANDES = [null, `gl_FragColor = vec4(d < ${PRES_}. ? ${U} : 0., d >= ${PRES_}. && d < ${LOIN_}. ? ${U} : 0., d >= ${LOIN_}. ? ${U} : 0., 0.);`, `gl_FragColor = vec4(0., 0., 0., ${U});`];
  const dans = R => R.length ? R.map(r => `(vU.x >= ${r[0].toFixed(5)} && vU.x < ${r[2].toFixed(5)} && vU.y >= ${r[1].toFixed(5)} && vU.y < ${r[3].toFixed(5)})`).join(" || ") : "false";
  window.__feuillage = (s, v, dessins, image) => { __b.pose(s, 3); let R; allure(v, () => { RENDU_TOT.pret = false; dessiner(); const vue = image && renderer.domElement.toDataURL("image/jpeg", .9);
      const visibles = scene.children.filter(o => o.isMesh && o.visible && o.name === "decor" && !Array.isArray(o.material) && o.material.visible), ordre = Math.max(...visibles.filter(sorte).map(o => o.renderOrder));
      const L = visibles.filter(o => sorte(o) || !o.material.transparent && o.renderOrder <= ordre).sort((a, b) => a.renderOrder - b.renderOrder || a.id - b.id), gardes = L.map(o => [o, {...o.geometry.drawRange}]); suites_ = new Map(L.filter(sorte).map(o => [o, suites(o)]));
      const auto = renderer.autoClear; renderer.autoClear = false;
      try { const r = passe(L, BANDES); R = {bandes: r.t.slice(0, 3), herbe: r.t[3], cartes: r.cartes, plein: r.plein, haut: r.haut, vue};
        if (image) { let o = ""; const Q = new Uint8Array(W * H); for (let i = 0; i < Q.length; i++) Q[i] = A[i * 4] + A[i * 4 + 1] + A[i * 4 + 2]; for (let i = 0; i < Q.length; i += 32768) o += String.fromCharCode(...Q.subarray(i, i + 32768)); R.pile = btoa(o); }
        if (dessins) { R.range = passe(L, [null, BANDES[1], null], true).t.slice(0, 3).reduce((a, b) => a + b); R.dessins = []; for (let i = 0; i < dessins.length; i += 4) { const g = [0, 1, 2, 3].map(j => dessins[i + j] || []); R.dessins.push(...passe(L, [null, `gl_FragColor = vec4(${g.map(q => `(${dans(q)}) ? ${U} : 0.`).join(", ")});`, null]).t); } }
      } finally { for (const [o, d] of gardes) o.geometry.setDrawRange(d.start, d.count); renderer.autoClear = auto; renderer.setRenderTarget(null); renderer.setClearColor(0x327AB5); } });
    R.erreur = gl.getError(); return R; }; }"""


def programme():
    q = MESURE.replace("ALLURE", ALLURE).replace("${PRES_}", str(PRES)).replace("${LOIN_}", str(LOIN))
    return q.replace("FEUILLES_", json.dumps(MATIERES["feuilles"])).replace("HERBE_", json.dumps(MATIERES["herbe"]))


def planche(nom):
    """{famille : les rectangles de ses dessins sur la planche des feuilles, de 0 à 1}. Un circuit neuf prend celle du petit col (atelier/col_planche.py), sauf s'il a la sienne : une ligne ici"""
    if nom.startswith("grece"):
        import grece_plantes as G; R = {}
        for n, (x, y, l, h, *_) in G.DESSINS.items(): R.setdefault(n.rstrip("0123456789"), []).append((x / G.L, y / G.H, (x + l) / G.L, (y + h) / G.H))
        return R
    if nom.startswith("japon"): from japon_planche import CASES
    else: from col_planche import CASES
    return {n: [((k % 8) / 8, (k // 8) / 4, (k % 8 + 1) / 8, (k // 8 + 1) / 4) for k in range(a, a + nb)] for n, (a, nb) in CASES.items()}


NOMS = {"feuillu": "feuillages", "leger": "feuillages légers", "loinf": "arbres lointains", "loinc": "conifères lointains", "buis": "buissons", "tige": "tiges", "cime": "cimes de sapin", "epicea": "sapins", "genet": "genêts", "fougere": "fougères", "bambou": "bambous", "cedre": "cèdres", "erable": "érables", "bouleau": "bouleaux"}


PLEIN = [TOUT - 16.7]   # ce que les plantes peuvent coûter dans ce niveau (principal)
note = lambda r: 100 * (FEUILLES * sum(r["bandes"]) + HERBE * r["herbe"]) / PLEIN[0]


def pires(L, pas, combien, seuil=OBJECTIF):
    """les endroits les plus chers de L, à plus de deux pas l'un de l'autre ; au moins un"""
    G = []
    for m, r in sorted(L, key=lambda q: -note(q[1])):
        if len(G) < combien and (not G or note(r) > seuil) and all(abs(m - x) > 2 * pas for x in G): G.append(m)
    return G


def mesurer(d, M, v, pas, dessins=None, dire=lambda *a, **k: None, nuit=False):
    """M : les mètres -> [(mètre, mesure)] ; une page par morceau de décor, deux à la fois. dessins : regarder de près les pires endroits de chaque morceau"""
    T, _ = morceaux(d); P = {}; [P.setdefault(next(k for x, y, k in T if x <= m < y), []).append(m) for m in M]
    def un(q):
        k, M = q
        def faire():
            with essai.ouvrir(f"leger=1&diag=1&fige&msaa=0&morceaux={k}&s={max(M[0], 5):.0f}&vent=0&cable=0&veille=0&adversaires=0&ambiance={'nuit' if nuit else 'jour'}", dossier=d, taille=(960, 540)) as (p, _):   # msaa=0 : la même découpe des feuilles, sans les bords lissés
                p.wait_for_function("k => MORCEAU.L[k] && MORCEAU.L[k].pret", arg=k); essai.pas_a_pas(p); p.set_default_timeout(280000); assert (p.evaluate("AMBIANCE.vue") == "nuit") == nuit, "la page n'est pas à l'heure demandée : ce niveau a-t-il une nuit ?"; p.evaluate("s => __b.pose(s, 20)", M[0]); p.evaluate(programme()); voir = lambda m, D=None: p.evaluate("([s, v, D]) => __feuillage(s, v, D, !!D)", [m, v, D])
                L = {m: voir(m) for m in M}
                if dessins: L.update({m: voir(m, dessins) for m in pires(L.items(), pas, 3)})
                if essai.perdue(p): raise essai.Perdue(f"morceau {k}, des images vides")
                e = p.evaluate("[...__erreurs, ...renderer.info.programs.filter(q => q.diagnostics && !q.diagnostics.runnable).map(q => JSON.stringify(q.diagnostics).slice(0, 600))]"); assert not e, e
                assert not any(r["erreur"] for r in L.values()), "la carte graphique a refusé un dessin : la mesure ne vaut rien"
            return L
        L = essai.reprendre(faire); dire(f"  morceau {k} : {len(L)} endroits", flush=True); return L
    with ThreadPoolExecutor(2) as E: R = {m: r for L in E.map(un, sorted(P.items())) for m, r in L.items()}
    assert any(sum(r["bandes"]) for r in R.values()), "aucune feuille trouvée sur tout le parcours : les matières de ce circuit ont-elles un autre nom ? (MATIERES)"
    return sorted(R.items())


def zones(R, pas):
    """les bouts de route au-dessus de l'objectif : [(de, à, mètre du pire, sa note)]"""
    Z = []
    for m, r in R:
        n = note(r)
        if n <= OBJECTIF: continue
        if Z and m - Z[-1][1] <= pas * 1.01: a, _, p, c = Z[-1]; Z[-1] = (a, m, *((m, n) if n > c else (p, c)))
        else: Z.append((m, m, m, n))
    return Z


def changements(R, A, pas, seuil=5):
    """les bouts de route où la note a bougé de plus de tant : [(de, à, mètre, avant, après)], le plus gros changement de chacun"""
    A, Z = dict(A), []
    for m, r in R:
        x, y = note(A[m]), note(r)
        if abs(y - x) <= seuil: continue
        if Z and m - Z[-1][1] <= pas * 1.01 and (y > x) == (Z[-1][4] > Z[-1][3]): z = Z[-1]; Z[-1] = (z[0], m, *((m, x, y) if abs(y - x) > abs(z[4] - z[3]) else z[2:]))
        else: Z.append((m, m, m, x, y))
    return Z


def conseil(r, noms):
    b, f, h = r["bandes"], FEUILLES * sum(r["bandes"]), HERBE * r["herbe"]; D = sorted(zip(r["dessins"], noms), reverse=True)[:3]; ou = ("de près", "à mi-distance", "au loin")[b.index(max(b))]
    qui = ", ".join(f"{NOMS.get(n, n)} {c / sum(b):.0%}" for c, n in D if c > .08 * sum(b)); detail = f"feuilles {f / (f + h):.0%}, herbe {h / (f + h):.0%} du coût ; les feuilles surtout {ou} : {qui}"
    if note(r) <= OBJECTIF: quoi = "dans le budget"
    elif h > f: quoi = "trop d'herbe : l'éclaircir, ou la porter moins loin"
    elif sum(b) > MAL_RANGE * r["range"]: quoi = f"des feuilles peintes pour rien, derrière d'autres : jusqu'à {1 - r['range'] / sum(b):.0%} de moins, bien rangées ou moins empilées"
    elif b[2] == max(b): quoi = "trop de feuilles au loin : passer plus tôt aux arbres d'une seule carte"
    elif b[0] == max(b): quoi = "trop de feuilles au bord de la route : reculer ou retirer un buisson, une branche qui frôle la caméra"
    else: quoi = "trop de plantes l'une derrière l'autre : en retirer (« aere »), garder celles de devant"
    return detail, quoi


def rapport(f, nom, R, D, noms, pas, avant=None):
    """la courbe du niveau (avant : l'autre version, en trait noir), puis les pires endroits : la vue, et la même avec ce qui s'empile"""
    import numpy as np
    from PIL import Image, ImageDraw, ImageFont
    police = lambda t: ImageFont.truetype("arialbd.ttf", t); L, G = 1600, 100; vert, orange, rouge = (58, 150, 84), (232, 152, 40), (206, 52, 44); teinte = lambda n: vert if n <= OBJECTIF else orange if n <= 100 else rouge
    haut = 530; I = Image.new("RGB", (L, haut + len(D) * 510), "white"); q = ImageDraw.Draw(I); q.text((30, 18), f"{nom} : ce que coûtent les plantes" + (" (trait noir : avant)" if avant else ""), fill="black", font=police(32))
    M = [m for m, _ in R]; m0, m1 = M[0], M[-1] + pas; plafond = max([130.] + [note(r) * 1.08 for _, r in [*R, *(avant or [])]]); X = lambda m: G + (m - m0) / (m1 - m0) * (L - G - 40); Y = lambda n: 470 - n / plafond * 360
    for m, r in R: q.rectangle((X(m), Y(note(r)), max(X(m) + 1, X(m + pas) - 1), 470), fill=teinte(note(r)))
    if avant: q.line([p for m, r in avant for p in ((X(m), Y(note(r))), (X(m + pas), Y(note(r))))], fill="black", width=3)
    for s, c in ((OBJECTIF, (120, 120, 120)), (100, (40, 40, 40))): q.line((G, Y(s), L - 40, Y(s)), fill=c, width=3); q.text((20, Y(s) - 12), f"{s} %", fill="black", font=police(20))
    e = 500 if m1 - m0 > 700 else 100; q.text((30, 62), f"en vert : dans l'objectif ; en orange : au-dessus de {OBJECTIF} %, peu de marge ; en rouge : au-dessus de 100 %, le vélo ralentit", fill=(70, 70, 70), font=police(20))
    for m in range(int(m0 // e + 1) * e, int(m1), e): q.text((X(m) - 20, 480), f"{m} m", fill="black", font=police(20))
    for i, (m, r) in enumerate(D):
        y = haut + i * 510; vue = Image.open(io.BytesIO(base64.b64decode(r["vue"].split(",")[1]))).convert("RGB").resize((780, 439), Image.LANCZOS)
        p = np.frombuffer(base64.b64decode(r["pile"]), "u1").reshape(540, 960)[::-1]; e = np.asarray(Image.fromarray(np.clip((p.astype("f4") - 1) * 36, 0, 255).astype("u1")).resize((780, 439), Image.BILINEAR), "f4")[..., None] / 255
        g = np.asarray(vue.convert("L").convert("RGB"), "f4") * .55 + 90; chaud = Image.fromarray((g * (1 - e) + np.array([215, 30, 20]) * e).clip(0, 255).astype("u1"))
        a, b = conseil(r, noms); q.text((30, y + 4), f"{m:.0f} m : {note(r):.0f} %. {b}", fill=teinte(note(r)), font=police(22)); q.text((30, y + 32), a, fill=(70, 70, 70), font=police(18)); I.paste(vue, (15, y + 58)); I.paste(chaud, (805, y + 58))
    Path(f).parent.mkdir(parents=True, exist_ok=True); I.save(f, quality=88)


def principal():
    sys.stdout.reconfigure(encoding="utf8"); d = Path(sys.argv[1]); O = dict(a.split("=", 1) for a in sys.argv[2:]); inconnus = set(O) - {"pas", "de", "a", "v", "avant", "heure", "rapport"}; assert not inconnus, f"réglage inconnu : {inconnus}"; nuit = O.get("heure") == "nuit"; assert O.get("heure", "jour") in ("jour", "nuit"), "seuls le jour et la nuit ont été mesurés sur le vélo"
    long = morceaux(d)[1]; pas, de, a, v = (float(O.get(n, x)) for n, x in (("pas", 25), ("de", 0), ("a", long), ("v", 12.5))); nom = d.resolve().name; nom = "petit-col" if nom == "dist" else nom; PLEIN[0] = TOUT - next((x for n, x in RESTE.items() if nom.startswith(n)), 16.7) - NUIT * (nuit or nom.endswith("-nuit")); titre = nom + (", la nuit" if nuit else ""); M = []; m = max(de, 5.)
    while m < min(a, long): M.append(m); m += pas
    print(f"{titre} : {len(M)} endroits, un tous les {pas:g} m", flush=True); fam = planche(nom); noms = list(fam); R = mesurer(d, M, v, pas, list(fam.values()), print, nuit); N = [note(r) for _, r in R]; Z = sorted(zones(R, pas), key=lambda z: -z[3])
    moyenne = lambda R: f"{sum(note(r) for _, r in R) / len(R):.0f} % en moyenne, {max(note(r) for _, r in R):.0f} % au pire"
    print(f"{moyenne(R)} | {sum(n > OBJECTIF for n in N)} endroits sur {len(N)} au-dessus de {OBJECTIF} %, {sum(n > 100 for n in N)} au-dessus de 100 %")
    vus = [(m, r) for m, r in R if "dessins" in r]; gardes = pires(vus, pas, 6); D = [(m, r) for m, r in vus if m in gardes]
    for x, y, p, c in Z: print(f"{'TROP' if c > 100 else 'à revoir'} : de {x:.0f} à {y + pas:.0f} m, {c:.0f} % à {p:.0f} m" + "".join("\n      " + s for m, r in vus if m == p for s in conseil(r, noms)))
    if not Z: print(f"rien au-dessus de l'objectif ; le plus chargé : {gardes[0]:.0f} m, {conseil(dict(vus)[gardes[0]], noms)[0]}")
    A = None
    if "avant" in O:
        A = mesurer(O["avant"], M, v, pas, nuit=nuit); print(f"avant ({O['avant']}) : {moyenne(A)}"); C = changements(R, A, pas)
        for x, y, p, n0, n1 in sorted(C, key=lambda c: c[3] - c[4]): print(f"  {'plus lourd' if n1 > n0 else 'plus léger'} : de {x:.0f} à {y + pas:.0f} m, {n0:.0f} -> {n1:.0f} % à {p:.0f} m")
        if not C: print("  aucun endroit n'a bougé de plus de 5 points")
    f = O.get("rapport") or ICI / "dist" / "feuillage" / f"{nom}{'-nuit' if nuit else ''}.jpg"; rapport(f, titre, R, D, noms, pas, A); print("rapport :", f); sys.exit(int(max(N) > 100))


if __name__ == "__main__": principal()
