"""L'île grecque, la dernière étape : l'alléger (Kiki, 25/12). Après chaque fabrication, le jour, le couchant et la nuit ensemble :   python outils/grece_vues.py [morceaux] [--encore : rouler encore, pour ce qui manquerait] [--controle : seulement comparer les images, avant et après]
Roule dans le vrai jeu, mètre par mètre, chaque triangle du décor peint d'un numéro, et note ceux qui apparaissent : dans sa trace, en doublant, à toutes les allures ; sur un écran très large et sur un téléphone tenu debout ; par toutes les photos de la fin ; et la caméra qui tourne autour du cycliste, au départ et à l'arrivée.
Chaque morceau du décor ne garde que ce qui se voit depuis sa part de la route, et ses voisins : un triangle qui touche un triangle vu, dans le même plan, reste. On repasse ensuite ailleurs, au hasard, jusqu'à ce que plus rien d'important ne manque : ce qui manquerait est compté, et remis.
Il réécrit niveau-grece/, niveau-grece-soir/ et niveau-grece-nuit/ ; les originaux, et ce qui a été vu, restent dans dist/grece-brut/ : si les formes n'ont pas changé (une couleur, une lumière), on ne roule pas de nouveau. Rien d'autre ne change : ni une couleur, ni une place."""
import base64, gzip, json, shutil, struct, sys, time, zlib
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from queue import Queue
import numpy as np
ICI = Path(__file__).resolve().parent.parent; sys.path[:0] = [str(ICI), str(ICI / "outils"), str(ICI / "atelier")]
import emballage, essai, fabriquer
from grece_camera import PHOTOS

LUMIERES = [s for s in ("", "-soir", "-nuit") if (ICI / f"niveau-grece{s}/monde.gz").exists()]; NIVEAU, BRUT, PAGE = (lambda s: ICI / f"niveau-grece{s}"), (lambda s: ICI / f"dist/grece{s}-brut"), (lambda s: ICI / f"dist/grece{s}")
nom = lambda k: f"monde-{k}.gz" if k else "monde.gz"
GROS = 60   # points, sur un demi-million : un trou qu'on pourrait remarquer
TYPES = {"Float32Array": "f4", "Int8Array": "i1", "Int16Array": "i2", "Uint8Array": "u1", "Uint16Array": "u2", "Uint32Array": "u4"}

# une vue : [genre, mètre, allure, à droite, plus haut, lacet, photo] ; genre : 0 l'écran du vélo, 1 très large, 2 debout, 3 une photo, 4 autour du cycliste
PLACER = """PHOTOS => { const V = new THREE.Vector3(), c = camera, vrai = renderer.render; veilleMaj = () => false;   // sans quoi, au bout d'un quart d'heure sans pédaler, le jeu s'endort
  window.__placer = ([genre, s, allure, dx, dy, lacet, k]) => { DIAG.course.v = allure; renderer.render = () => {}; c.fov += 1; __b.pose(s, genre < 3 ? 14 : 2); renderer.render = vrai; const e = c.projectionMatrix.elements;
    if (genre < 3) { V.setFromMatrixColumn(c.matrixWorld, 0); c.position.addScaledVector(V, dx); c.position.y += dy; c.rotateY(lacet); c.updateMatrixWorld(true); if (genre) { e[0] = 1 / (genre === 1 ? 1.8 : .62); e[5] = 1 / (genre === 1 ? .78 : 1.04); } }
    else { const [de, vers, angle] = genre === 3 ? PHOTOS[k] : [[Math.cos(lacet) * dx, Math.sin(lacet) * dx, dy], [.2, 0, .85], 46], ici = q => { const p = pose(s + q[0], trajectoire(s) + q[1]); return new THREE.Vector3(p.x, p.y + q[2], p.z); }, o = ici(de); o.y = Math.max(o.y, hauteur(o.x, o.z) + .3); c.position.copy(o); c.lookAt(ici(vers)); if (genre === 4) c.rotateY(k); c.updateMatrixWorld(true); const t = Math.tan(angle * Math.PI / 360); e[0] = 1 / (t * (genre === 3 ? 1.6 : 1.85)); e[5] = 1 / (t * 1.15); }
    c.projectionMatrixInverse.copy(c.projectionMatrix).invert(); BLOCS.vue = BLOCS.vueCartes = null; }; }"""
PREPARER = """() => { const noms = new Map(Object.entries(MATIERES).map(([k, m]) => [m, k])), PLEINES = ["blanc", "dessins", "troncs", "sol", "dalles", "quai", "roche", "pays", "paysRoche", "barques"], D = [new THREE.Scene(), new THREE.Scene()], L = [], fait = new Map(); let base = 1; D[0].autoUpdate = D[1].autoUpdate = false;
  const marque = m => { if (!fait.has(m)) { const q = m.clone(); q.onBeforeCompile = m.onBeforeCompile; q.customProgramCacheKey = m.customProgramCacheKey; q.blending = THREE.NoBlending; q.transparent = false;
    q.vertexShader = q.vertexShader.replace(/void main\\(\\)/, "uniform highp float uBase; flat varying highp vec4 vNum; void main_()") + " void main() { main_(); highp float n = uBase + float(gl_VertexID / 3); vNum = vec4(mod(n, 256.), mod(floor(n / 256.), 256.), floor(n / 65536.), 255.) / 255.; }";
    q.fragmentShader = q.fragmentShader.replace(/void main\\(\\)/, "flat varying highp vec4 vNum; void main_()") + " void main() { main_(); gl_FragColor = vNum; }"; fait.set(m, q); } return fait.get(m); };
  for (const M of BLOCS.liste) { const mat = noms.get(M.material); if (mat.startsWith("crete")) continue; const g = M.geometry, I = g.index.array, n = I.length, h = new THREE.BufferGeometry();
    for (const a in g.attributes) { const A = g.attributes[a], c = A.itemSize, t = new A.array.constructor(n * c); for (let i = 0; i < n; i++) for (let j = 0; j < c; j++) t[i * c + j] = A.array[I[i] * c + j]; h.setAttribute(a, new THREE.BufferAttribute(t, c, A.normalized)); }
    h.setIndex(new THREE.BufferAttribute(Uint32Array.from({length: n}, (_, i) => i), 1)); h.boundingSphere = g.boundingSphere; const q0 = marque(M.material), q = q0.clone(); q.onBeforeCompile = q0.onBeforeCompile; q.customProgramCacheKey = q0.customProgramCacheKey; q.uniforms = Object.assign({}, M.material.uniforms, {uBase: {value: base}});
    const m = new THREE.Mesh(h, q); m.frustumCulled = false; m.matrixAutoUpdate = false; m.matrixWorld.copy(M.matrixWorld); m.renderOrder = M.renderOrder; m.userData.bloc = M.userData.bloc; m.userData.bloc.octets = 4; m.onBeforeRender = voirBloc; const s = D[PLEINES.includes(mat) ? 0 : 1]; s.children.push(m); m.parent = s; L.push([mat, n / 3]); base += n / 3; }
  Object.assign(window, {__D: D, __n: base, __vus: new Uint8Array(base), __garde: null}); return L; }"""
VOIR = """L => { const gl = renderer.getContext(), W = renderer.domElement.width, H = renderer.domElement.height, Q = new Uint32Array(W * H), B = new Uint8Array(Q.buffer), vus = __vus, garde = __garde, fond = renderer.getClearColor(new THREE.Color()).clone(), al = renderer.getClearAlpha(), auto = renderer.autoClear, manque = [];
  const lire = v => { gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, B); let avant = 0, n = 0, ou = -1; for (let i = 0; i < Q.length; i++) { const q = Q[i]; if (q === avant) { if (garde && ou === -2) n++; continue; } avant = q; const j = q & 0xffffff; ou = -1; if (!j || j >= __n) continue; vus[j] = 1; if (garde && !garde[j]) { n++; ou = -2; if (n === 1) manque.push([0, v[0], +v[1].toFixed(1), i % W, H - 1 - Math.floor(i / W), j]); } } if (n) manque[manque.length - 1][0] = n; };
  for (const v of L) { __placer(v); BLOCS.vueCartes = noterVue(camera); majBlocs(camera); renderer.autoClear = false; renderer.setClearColor(0, 0); renderer.clear(); renderer.render(__D[0], camera); lire(v); renderer.clearColor(); renderer.render(__D[1], camera); lire(v); renderer.setClearColor(fond, al); renderer.autoClear = auto; }
  return manque; }"""
IMAGE = """async ([v, C]) => { const c = camera; __placer(v); T = 1000 + v[1] % 97; TEMPS.decale.value = TEMPS.vent.value = 0; if (C) { c.position.fromArray(C[0]); c.quaternion.fromArray(C[1]); c.projectionMatrix.fromArray(C[2]); c.projectionMatrixInverse.copy(c.projectionMatrix).invert(); c.updateMatrixWorld(true); } for (const o of scene.children) if (o.name !== "decor" && o.name !== "ciel") o.visible = false; dessiner(); dessiner(); const gl = renderer.getContext(), W = renderer.domElement.width, H = renderer.domElement.height, A = new Uint8Array(W * H * 4); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, A);
  const z = new Uint8Array(await new Response(new Blob([A]).stream().pipeThrough(new CompressionStream("deflate"))).arrayBuffer()); let o = ""; for (let i = 0; i < z.length; i += 32768) o += String.fromCharCode(...z.subarray(i, i + 32768)); return [btoa(o), [c.position.toArray(), c.quaternion.toArray(), c.projectionMatrix.toArray()]]; }"""   # C : la caméra de l'autre image ; les nuages et la brise s'arrêtent


def lire(f):
    b = gzip.decompress(f.read_bytes()); n, = struct.unpack("<I", b[:4]); d = (4 + n + 7) // 8 * 8
    f = lambda q: np.frombuffer(b, TYPES[q["@"]], q["n"], d + q["o"]) if isinstance(q, dict) and "@" in q else {k: f(v) for k, v in q.items()} if isinstance(q, dict) else [f(v) for v in q] if isinstance(q, list) else q
    return f(json.loads(b[4:4 + n]))


rangee = lambda m: "carreaux" in m and m["matiere"] != "halos"   # tout, sauf les cartes des plantes et la lueur des lanternes
rangees = lambda T: [m for m in T["mailles"] if rangee(m)]
coins = lambda m: m["a"]["position"][0].reshape(-1, 3)[m["i"]].reshape(-1, 9)


TOUR, REPASSER = (1., 1.5, 3., .7, 90), (2., 1., 2., .3, 60)   # une vue tous les… mètres : l'écran du vélo, le très large, le téléphone debout, les photos ; et combien autour du cycliste
def places(a, b, fin, g, pas):
    """les vues d'un tour, du mètre a au mètre b"""
    s = lambda pas, a=a - 10., b=b + 14.: (lambda M: M + g.random(len(M)) * pas)(np.arange(a, min(b, fin + 25.), pas)); L = []
    for genre in range(3): L += [[genre, m, [.5, 6.5, 13., 17.][i % 4], *([g.uniform(-.9, .9), g.uniform(-.35, .3), g.uniform(-.03, .03)] if i % 3 else [0., 0., 0.]), 0] for i, m in enumerate(s(pas[genre]))]
    L += [[3, max(m, 0.), 6., 0., 0., 0., int(g.integers(len(PHOTOS)))] for m in s(pas[3], a, b)]
    for ou in ([1.] if a < 1 else []) + ([fin + 12.] if b >= fin else []): L += [[4, ou, 0., g.uniform(2.6, 5.4), g.uniform(.85, 1.5), g.uniform(0, 2 * np.pi), g.uniform(-.45, .45)] for _ in range(pas[4])]
    return sorted(L, key=lambda v: (v[0] > 2, v[1]))


def voisins(m, vu):
    """les triangles vus, et ceux qui les touchent : par un coin commun, ou au même endroit dans le même plan"""
    P, I = m["a"]["position"][0].reshape(-1, 3), m["i"].reshape(-1, 3).astype(np.int64); c = np.zeros(len(P), bool); c[I[vu]] = True; g = vu | c[I].any(1)
    if "aB" in m["a"]: return g   # un trait
    _, q = np.unique(np.round(P * 500).astype(np.int64), axis=0, return_inverse=True); N = np.cross(P[I[:, 1]] - P[I[:, 0]], P[I[:, 2]] - P[I[:, 0]]); N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9); e = np.round(N @ np.array([[.61, .53, .59], [-.71, .33, .62], [.11, -.83, .55]]).T * 12).astype(np.int64) + 40; cle = q.ravel()[I] * 1000003 + (e @ [10000, 100, 1])[:, None]
    return g | np.isin(cle, np.unique(cle[vu])).any(1)


def garder(T, vus):
    L = []; i = 1
    for m in rangees(T): n = len(m["i"]) // 3; L.append(voisins(m, vus[i:i + n])); i += n
    assert i == len(vus); return L


def ouvrir(k, a, page, taille=(1920, 1080)): return essai.ouvrir(f"leger=0&diag=1&s={a + 20}&vent=0&cable=0&adversaires=0&morceaux={k}", dossier=page, taille=taille)


def preparer(p, k, a):
    """un essai d'un seul morceau, une image à la fois ; il reste celui-là, même quelques mètres avant sa part de route"""
    p.on("console", lambda m: m.type == "error" and print("console :", m.text[:600], flush=True)); p.evaluate("MORCEAU.suivant"); essai.pas_a_pas(p); p.evaluate("s => { __b.pose(s, 24); dessiner(); }", a + 20); assert p.evaluate("MORCEAU.ici") == k; p.evaluate("k => { MORCEAU.voulu = () => k; }", k); p.set_default_timeout(280000); p.evaluate(PLACER, PHOTOS)


def rouler(k, T, a, b, fin, su=None):
    """ce qui se voit dans le morceau k, du mètre a au mètre b : pour chaque maillage, des oui ou non ; su : ce qu'on savait déjà"""
    t = time.time(); g = np.random.default_rng((5 if su is None else int(t)) + a)
    with ouvrir(k, a, PAGE("")) as (p, _):
        preparer(p, k, a); noms = p.evaluate(PREPARER); assert [list(q) for q in noms] == [[m["matiere"], len(m["i"]) // 3] for m in rangees(T)], "le jeu ne range pas comme le fichier"; qui = np.repeat([""] + [q[0] for q in noms], [1] + [q[1] for q in noms]).tolist()
        def tour(pas):
            L = places(a, b, fin, g, pas); p.evaluate("([s, v]) => { DIAG.course.v = v; __b.pose(s, 90); }", [L[0][1], L[0][2]])   # la caméra revient du bout du morceau : qu'elle ait le temps d'arriver
            return L, [q for i in range(0, len(L), 24) for q in p.evaluate(VOIR, L[i:i + 24])]
        def bilan():
            vus = np.frombuffer(base64.b64decode(p.evaluate("() => { let o = ''; for (let i = 0; i < __vus.length; i += 32768) o += String.fromCharCode(...__vus.subarray(i, i + 32768)); return btoa(o); }")), "u1").astype(bool); G = garder(T, vus); return G if su is None else [x | y for x, y in zip(su, G)]
        if su is None: L, _ = tour(TOUR); garde = bilan(); print(f"morceau {k}, de {a} à {b} : {len(L)} vues, {time.time() - t:.0f} s ; on garde {sum(q.sum() for q in garde) / sum(len(q) for q in garde):.0%} des triangles", flush=True)
        else: garde = su
        p.evaluate("renderer.setDrawingBufferSize(960, 540, 1)")   # deux fois moins fin, trois fois plus vite : on ne cherche plus que les vrais trous
        for _ in range(8):
            p.evaluate("b => { const t = atob(b); __garde = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) __garde[i] = t.charCodeAt(i); }", base64.b64encode(np.r_[False, np.concatenate(garde)].astype("u1").tobytes()).decode()); L, M = tour(REPASSER); garde = bilan(); M.sort(reverse=True); gros = [m for m in M if m[0] > GROS]
            print(f"   morceau {k}, de {a} à {b}, encore {len(L)} vues : plus de {GROS} points manquaient dans {len(gros)} (sur l'écran du vélo : {sum(m[1] == 0 for m in gros)}) ; les pires (points, genre, mètre, x, y, quoi) : {[(*m[:5], qui[m[5]]) for m in M[:5]]} ; {time.time() - t:.0f} s", flush=True)
            if len(gros) < len(L) * .003: break   # trois vues sur mille, un petit coin de mur
        assert not p.evaluate("__erreurs.length") and not p.evaluate("renderer.info.programs.filter(q => q.diagnostics && !q.diagnostics.runnable).length"), "un dessin n'est pas passé"
    return garde


def reporter(A, G, B):
    """ce qui a été vu du décor A, pour le décor B qui a les mêmes formes (le couchant) ; None : elles ont changé, il faut rouler. Les traits qui lissent les murs dépendent un peu des couleurs : un trait inconnu reste"""
    A, B, L = rangees(A), rangees(B), []
    if [m["matiere"] for m in A] != [m["matiere"] for m in B]: return None
    for a, b, g in zip(A, B, G):
        P, Q = coins(a), coins(b)
        if P.shape == Q.shape and np.abs(P - Q).max() < 2e-3: L.append(g); continue   # au millimètre près : le même calcul n'arrondit pas toujours pareil
        if "aB" not in a["a"]: return None
        cle = lambda m, P: np.round(np.c_[P[:, :3], m["a"]["aB"][0].reshape(-1, 3)[m["i"][::3]]] * 500).astype(np.int64) @ np.array([1, 100003, 10000600009, 7919, 791923757, 611953], np.int64); u, v = cle(a, P), cle(b, Q); L.append(np.isin(v, u[g]) | ~np.isin(v, u))
    return L


def alleger(T, garde, fichier):
    P = emballage.Paquet(); f = lambda q: P.tableau(q) if isinstance(q, np.ndarray) else {a: f(v) for a, v in q.items()} if isinstance(q, dict) else [f(v) for v in q] if isinstance(q, list) else q; L = iter(garde); dit = {}
    for m in T["mailles"]:
        if not rangee(m): P.mailles.append(f(m)); continue
        g = next(L); I = m["i"].reshape(-1, 3).astype(np.int64); B = m["carreaux"].reshape(-1, 7); V = m["vue"].reshape(len(B), -1); t = np.repeat(np.arange(len(B)), (B[:, 5] / 3).astype(int)); a = dit.setdefault(m["matiere"], [0, 0]); a[0] += len(I); a[1] += int(g.sum())
        if not g.any(): continue
        I, t = I[g], t[g]; v, J = np.unique(I.ravel(), return_inverse=True); c, d, n = np.unique(t, return_index=True, return_counts=True); B = B[c].copy(); B[:, 4], B[:, 5] = d * 3, n * 3
        P.mailles.append(f({**m, "a": {x: [w[0].reshape(-1, w[1])[v].ravel(), *w[1:]] for x, w in m["a"].items()}, "i": J.astype("u2" if len(v) < 65536 else "u4").ravel(), "carreaux": B.astype("f4").ravel(), "vue": np.ascontiguousarray(V[c]).ravel()}))
    P.panneaux = f(T["panneaux"]); return P.ecrire(fichier, 9, allege=True, **{a: f(v) for a, v in T.items() if a not in ("mailles", "panneaux", "allege")}) // 1024, dit


def controle(lumiere, k, a, b, fin):
    """les mêmes images, par la même caméra et sans le cycliste, avec le décor d'origine et avec l'allégé, ailleurs encore : combien de points changent, et le plus gros trou"""
    import cv2; page = PAGE(lumiere); double = page.parent / f"{page.name}-double{k}"; shutil.rmtree(double, ignore_errors=True); shutil.copytree(page, double); shutil.copy(BRUT(lumiere) / nom(k), next(double.glob(f"niveau-grece{lumiere}-*")) / nom(k)); L = places(a, b, fin, np.random.default_rng(77 + k), TOUR); L = L[::len(L) // 110]; R = []; cameras = Queue()
    with ouvrir(k, a, double, (960, 540)) as (p, _), ThreadPoolExecutor(1) as E:   # deux navigateurs, chacun dans son fil : playwright n'en veut qu'un par fil
        def autre():
            with ouvrir(k, a, page, (960, 540)) as (q, _): preparer(q, k, a); return [q.evaluate(IMAGE, [v, cameras.get(timeout=200)])[0] for v in L]
        B = E.submit(autre); preparer(p, k, a); A = []
        for v in L: x, C = p.evaluate(IMAGE, [v, None]); A.append(x); cameras.put(C)
        B = B.result()
    for v, x, y in zip(L, A, B):
        x, y = (np.frombuffer(zlib.decompress(base64.b64decode(q)), "u1").reshape(540, 960, 4)[::-1, :, :3] for q in (x, y)); d = (np.abs(x.astype(int) - y).max(2) > 12).astype("u1"); n, _, s, _ = cv2.connectedComponentsWithStats(cv2.erode(d, np.ones((3, 3), "u1")), connectivity=8)   # un trait d'un point au bord d'un mur n'est pas un trou
        R.append((int(s[1:, 4].max()) if n > 1 else 0, int(d.sum()), v[0], round(float(v[1]), 1)))
        if R[-1][0]: (ICI / "dist/trous").mkdir(exist_ok=True); cv2.imwrite(str(ICI / f"dist/trous/grece{lumiere}-{v[1]:.0f}-{v[0]}.png"), cv2.hconcat([x[:, :, ::-1], y[:, :, ::-1]]))
    shutil.rmtree(double); R.sort(reverse=True); print(f"   contrôle{lumiere}, morceau {k} :", len(L), "vues ; points changés en tout :", sum(r[1] for r in R), "; les plus gros trous (points, en tout, genre, mètre) :", R[:4], flush=True); return R[0][0]


def principal():
    C = json.loads((NIVEAU("") / "circuit.json").read_text(encoding="utf-8")); S = C["morceaux"]["suite"]; fin = C["arrivee"]; R = {k: (s, e, fin) for (s, k), (e, _) in zip(S[:-1], S[1:])}; seuls = [int(a) for a in sys.argv[1:] if a.isdigit()] or list(R)
    if "--controle" in sys.argv: pires = [controle(s, k, *R[k]) for s in LUMIERES for k in seuls]; assert max(pires) < 30, "l'image a changé : dist/trous/"; return
    D, G = {}, {}
    for s in LUMIERES:
        BRUT(s).mkdir(parents=True, exist_ok=True)
        for k in seuls:
            f, o, vus = NIVEAU(s) / nom(k), BRUT(s) / nom(k), BRUT("") / f"vus-{k}.npz"; T = lire(f)
            if T.get("allege"): shutil.copy(o, f); T = lire(f)   # déjà fait : on repart de l'original
            if not s and o.exists() and vus.exists(): Z = np.load(vus); G[k] = reporter(lire(o), [Z[f"arr_{i}"] for i in range(len(Z.files))], T)
            shutil.copy(f, o); D[s, k] = T
        fabriquer.page(PAGE(s), f"niveau-grece{s}")
    A = [k for k in seuls if G.get(k) is None or "--encore" in sys.argv]
    parts = [(k, a + (b - a) * i // n, a + (b - a) * (i + 1) // n) for k in A for a, b, _ in [R[k]] for n in [1 + (b - a) // 1200] for i in range(n)]   # un navigateur par part de route : un long morceau en a deux
    with ThreadPoolExecutor(4) as E: V = list(E.map(lambda q: (q[0], rouler(q[0], D["", q[0]], q[1], q[2], fin, G.get(q[0]))), parts))
    for k in A: G[k] = [np.logical_or.reduce(q) for q in zip(*(g for j, g in V if j == k))]; np.savez_compressed(BRUT("") / f"vus-{k}.npz", *G[k])
    for s in LUMIERES:
        for k in seuls:
            g = G[k] if not s else reporter(D["", k], G[k], D[s, k]); assert g is not None, "le couchant ou la nuit n'a pas les mêmes formes que le jour : tout refaire"
            ko, dit = alleger(D[s, k], g, NIVEAU(s) / nom(k)); print(f"niveau-grece{s}/{nom(k)}", (BRUT(s) / nom(k)).stat().st_size // 1024, "->", ko, "Ko", {a: f"{x} -> {y}" for a, (x, y) in dit.items()}, flush=True)
        fabriquer.page(PAGE(s), f"niveau-grece{s}")


if __name__ == "__main__": sys.stdout.reconfigure(encoding="utf8"); principal()
