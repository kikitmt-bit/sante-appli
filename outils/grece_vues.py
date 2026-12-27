"""L'île grecque, la dernière étape : l'alléger (Kiki, 25/12). Après chaque fabrication, le jour, le couchant et la nuit ensemble :   python outils/alleger.py grece [morceaux] [--encore : rouler encore, pour ce qui manquerait] [--controle : seulement comparer les images, avant et après ; --ailleurs=5 : en d'autres endroits, trois fois plus nombreux]
Roule dans le vrai jeu, mètre par mètre, chaque triangle du décor peint d'un numéro, et note ceux qui apparaissent : dans sa trace, exactement par la caméra du vélo, tous les demi-mètres, puis autour, en doublant, à toutes les allures ; sur un écran très large et sur un téléphone tenu debout ; par toutes les photos de la fin ; et la caméra qui tourne autour du cycliste, au départ et à l'arrivée. Le liseré qui lisse les crêtes compte pour les triangles de sa nappe.
Chaque morceau du décor ne garde que ce qui se voit depuis sa part de la route, et ses voisins : un triangle qui touche un triangle vu, dans le même plan, reste. On repasse ensuite ailleurs, au hasard, jusqu'à ce que plus rien d'important ne manque : ce qui manquerait est compté, et remis.
Un deuxième passage (« d'où ») note, tous les huit mètres de route, quels carreaux de murs et de sol et quelles plantes montrent au moins un point : ils ne sont dessinés que de là. Une plante qui n'en montre jamais deux s'en va ; les touffes d'herbe sont découpées au plus près de leur dessin (les feuillages l'étaient déjà).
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
PREPARER = """() => { const noms = new Map(Object.entries(MATIERES).map(([k, m]) => [m, k])), PLEINES = ["blanc", "dessins", "troncs", "sol", "dalles", "quai", "roche", "pays", "paysRoche", "barques"], D = [0, 1, 2].map(() => new THREE.Scene()), L = [], fait = new Map(); let base = 1; for (const s of D) s.autoUpdate = false;
  const marque = m => { if (!fait.has(m)) { const q = m.clone(); q.onBeforeCompile = m.onBeforeCompile; q.customProgramCacheKey = m.customProgramCacheKey; q.blending = THREE.NoBlending; q.transparent = false;
    q.vertexShader = q.vertexShader.replace(/void main\\(\\)/, "uniform highp float uBase; flat varying highp vec4 vNum; void main_()") + " void main() { main_(); highp float n = uBase + float(gl_VertexID / 3); vNum = vec4(mod(n, 256.), mod(floor(n / 256.), 256.), floor(n / 65536.), 255.) / 255.; }";
    q.fragmentShader = q.fragmentShader.replace(/void main\\(\\)/, "flat varying highp vec4 vNum; void main_()") + " void main() { main_(); gl_FragColor = vNum; }"; fait.set(m, q); } return fait.get(m); };
  for (const M of BLOCS.liste) { const mat = noms.get(M.material), g = M.geometry, I = g.index.array, n = I.length, h = new THREE.BufferGeometry();
    for (const a in g.attributes) { const A = g.attributes[a], c = A.itemSize, t = new A.array.constructor(n * c); for (let i = 0; i < n; i++) for (let j = 0; j < c; j++) t[i * c + j] = A.array[I[i] * c + j]; h.setAttribute(a, new THREE.BufferAttribute(t, c, A.normalized)); }
    h.setIndex(new THREE.BufferAttribute(Uint32Array.from({length: n}, (_, i) => i), 1)); h.boundingSphere = g.boundingSphere; M.userData.bloc.octets = 4;
    for (const o of scene.children) if (o.geometry === g) { const q0 = marque(o.material), q = q0.clone(); q.onBeforeCompile = q0.onBeforeCompile; q.customProgramCacheKey = q0.customProgramCacheKey; q.uniforms = Object.assign({}, o.material.uniforms, {uBase: {value: base}});   // la nappe, et sa crête : le même dessin un point plus haut, qui lisse le bord des collines
      const m = new THREE.Mesh(h, q); m.frustumCulled = false; m.matrixAutoUpdate = false; m.matrixWorld.copy(o.matrixWorld); m.renderOrder = o.renderOrder; m.userData.bloc = M.userData.bloc; m.onBeforeRender = voirBloc; const s = D[o !== M ? 1 : PLEINES.includes(mat) ? 0 : 2]; s.children.push(m); m.parent = s; }
    L.push([mat, n / 3]); base += n / 3; }
  Object.assign(window, {__D: D, __n: base, __vus: new Uint8Array(base), __garde: null}); return L; }"""
TAILLE = "([w, h]) => { renderer.setDrawingBufferSize(w, h, 1); IMAGE.demi.value.set(w / 2, h / 2); IMAGE.taille.value.set(w, h); }"   # les traits et les crêtes font un point de large : ils doivent savoir lequel
VOIR = """L => { const gl = renderer.getContext(), W = renderer.domElement.width, H = renderer.domElement.height, Q = new Uint32Array(W * H), B = new Uint8Array(Q.buffer), vus = __vus, garde = __garde, fond = renderer.getClearColor(new THREE.Color()).clone(), al = renderer.getClearAlpha(), auto = renderer.autoClear, manque = [];
  const lire = v => { gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, B); let avant = 0, n = 0, ou = -1; for (let i = 0; i < Q.length; i++) { const q = Q[i]; if (q === avant) { if (garde && ou === -2) n++; continue; } avant = q; const j = q & 0xffffff; ou = -1; if (!j || j >= __n) continue; vus[j] = 1; if (garde && !garde[j]) { n++; ou = -2; if (n === 1) manque.push([0, v[0], +v[1].toFixed(1), i % W, H - 1 - Math.floor(i / W), j]); } } if (n) manque[manque.length - 1][0] = n; };
  for (const v of L) { __placer(v); BLOCS.vueCartes = noterVue(camera); majBlocs(camera); renderer.autoClear = false; renderer.setClearColor(0, 0); renderer.clear(); for (const s of __D) { renderer.clearColor(); renderer.render(s, camera); lire(v); } renderer.setClearColor(fond, al); renderer.autoClear = auto; }
  return manque; }"""
# le deuxième passage : à quel carreau, à quelle plante est chaque triangle ; les plantes rangées une par une (« cartes ») ont leur propre scène
POSTES = """() => { const noms = new Map(Object.entries(MATIERES).map(([k, m]) => [m, k])), N = LIGNES_VUE * 8, C = new THREE.Scene(), Z = [], K = [], de = []; let base = 1, t = 0, k = 0; C.autoUpdate = false;
  for (const M of BLOCS.liste) { const mat = noms.get(M.material), n = M.geometry.index.array.length / 3; de.push([M, mat, base, t, k]); Z.push([mat, M.userData.bloc.boules.length / 7, mat === "touffes" ? n / 2 : 0]); base += n; t += Z[Z.length - 1][1]; k += Z[Z.length - 1][2]; }
  const herbes = k; for (const M of BLOCS.cartes) { const c = M.userData.cartes; de.push([M, "", base, 0, k]); K.push(c.n); base += c.deb[c.n] / 3; k += c.n; }
  const carreau = new Int32Array(base).fill(-1), plante = new Int32Array(base).fill(-1);
  for (const [M, mat, b0, t0, k0] of de) { if (mat) { const P = M.userData.bloc.boules; for (let c = 0; c * 7 < P.length; c++) carreau.fill(t0 + c, b0 + P[c * 7 + 4] / 3, b0 + (P[c * 7 + 4] + P[c * 7 + 5]) / 3); if (mat === "touffes") for (let i = 0; i < M.geometry.index.array.length / 3; i++) plante[b0 + i] = k0 + (i >> 1); continue; }
    const c = M.userData.cartes, I = c.source, g = M.geometry, n = c.deb[c.n], h = new THREE.BufferGeometry(), m0 = M.material, q = m0.clone(); for (let j = 0; j < c.n; j++) plante.fill(k0 + j, b0 + c.deb[j] / 3, b0 + c.deb[j + 1] / 3);
    for (const a in g.attributes) { const A = g.attributes[a], l = A.itemSize, s = new A.array.constructor(n * l); for (let i = 0; i < n; i++) for (let j = 0; j < l; j++) s[i * l + j] = A.array[I[i] * l + j]; h.setAttribute(a, new THREE.BufferAttribute(s, l, A.normalized)); } h.setIndex(new THREE.BufferAttribute(Uint32Array.from({length: n}, (_, i) => i), 1));
    q.onBeforeCompile = m0.onBeforeCompile; q.customProgramCacheKey = m0.customProgramCacheKey; q.blending = THREE.NoBlending; q.transparent = false; q.uniforms = Object.assign({}, m0.uniforms, {uBase: {value: b0}});
    q.vertexShader = m0.vertexShader.replace(/void main\\(\\)/, "uniform highp float uBase; flat varying highp vec4 vNum; void main_()") + " void main() { main_(); highp float n = uBase + float(gl_VertexID / 3); vNum = vec4(mod(n, 256.), mod(floor(n / 256.), 256.), floor(n / 65536.), 255.) / 255.; }";
    q.fragmentShader = m0.fragmentShader.replace(/void main\\(\\)/, "flat varying highp vec4 vNum; void main_()") + " void main() { main_(); gl_FragColor = vNum; }"; const m = new THREE.Mesh(h, q); m.frustumCulled = m.matrixAutoUpdate = false; m.matrixWorld.copy(M.matrixWorld); C.children.push(m); m.parent = C; }
  window.__E = {scenes: [...__D, C], carreau, plante, herbes, N, ici: new Uint32Array(k), max: new Uint32Array(k), murs: new Uint8Array(t * N), feuilles: new Uint8Array((k - herbes) * N)}; return [Z, K, N]; }"""
DOU = """L => { const gl = renderer.getContext(), W = renderer.domElement.width, H = renderer.domElement.height, Q = new Uint32Array(W * H), B = new Uint8Array(Q.buffer), fond = renderer.getClearColor(new THREE.Color()).clone(), al = renderer.getClearAlpha(), auto = renderer.autoClear, {scenes, carreau, plante, herbes, N, ici, max, murs, feuilles} = __E;
  for (const v of L) { __placer(v); BLOCS.vueCartes = noterVue(camera); majBlocs(camera); const bout = BLOCS.bout, vues = []; renderer.autoClear = false; renderer.setClearColor(0, 0); renderer.clear();
    for (const s of scenes) { renderer.clearColor(); renderer.render(s, camera); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, B);
      for (let i = 0, j; i < Q.length; i = j) { const q = Q[i]; for (j = i + 1; j < Q.length && Q[j] === q;) j++; const n = q & 0xffffff; if (!n || n >= carreau.length) continue; if (bout >= 0 && carreau[n] >= 0) murs[carreau[n] * N + bout] = 1; const c = plante[n]; if (c >= 0) { if (!ici[c]) vues.push(c); ici[c] += j - i; } } }
    for (const c of vues) { if (ici[c] > max[c]) max[c] = ici[c]; ici[c] = 0; if (bout >= 0 && c >= herbes) feuilles[(c - herbes) * N + bout] = 1; } renderer.setClearColor(fond, al); renderer.autoClear = auto; } }"""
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
def exactes(a, b, fin, g, pas=.5):
    """exactement la caméra du vélo, sans aucun décalage, à ses allures de tous les jours (26/12 : un bout de mur au loin, qu'on ne voit que pendant deux mètres, entre deux maisons, manquait)"""
    return [[0, m + g.random() * pas, [3., 5., 7., 9.][i % 4], 0., 0., 0., 0] for i, m in enumerate(np.arange(a - 10., min(b + 14, fin + 25.), pas))]
def regards(a, b, fin, g):
    """les vues du deuxième passage, bien plus serrées (26/12 : des géraniums qui ne se voient que sur une photo avaient perdu leurs fleurs, et un buisson qui dépasse d'un muret avait disparu). D'abord, chaque mètre, exactement l'écran du vélo : une plante d'un seul point, au loin, y compte.
    Puis, deux fois moins fin : chaque mètre, l'écran très large, la caméra au milieu, tout à gauche et tout à droite, au plus haut ; tous les trois mètres, au plus bas, et le téléphone debout ; tous les mètres et demi, les quatorze cadrages de photo"""
    fines = sorted([[0, m + g.random(), [.5, 6.5, 13., 17., .5][i % 5], 0., 0., 0., 0] for i, m in enumerate(np.arange(a - 16., min(b + 14, fin + 25.)))] + exactes(a, b, fin, g, 1.), key=lambda v: v[1])
    COINS = [(.9, .3), (-.9, .3), (0., 0.), (.9, -.35), (-.9, -.35)]; L = []
    for i, m in enumerate(np.arange(a - 16., min(b + 14, fin + 25.))):
        L += [[1, m + g.random(), [.5, 6.5, 13., 17.][(i + j) % 4], dx, dy, g.uniform(-.03, .03), 0] for j, (dx, dy) in enumerate(COINS if i % 3 == 0 else COINS[:3])] + [[2, m, [.5, 17.][i % 2], .9 if i % 6 else -.9, .3, 0., 0]] * (i % 3 == 0)
    return fines, L + [[3, max(m, 0.), 6., 0., 0., 0., k] for m in np.arange(a - 6., min(b, fin + 25.), 1.5) + g.random() for k in range(len(PHOTOS))] + [v for v in places(a, b, fin, g, (1e4, 1e4, 1e4, 1e4, 200)) if v[0] == 4]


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
            M, S = [], (places(a, b, fin, g, pas), exactes(a, b, fin, g))
            for L in S: p.evaluate("([s, v]) => { DIAG.course.v = v; __b.pose(s, 90); }", [L[0][1], L[0][2]]); M += [q for i in range(0, len(L), 24) for q in p.evaluate(VOIR, L[i:i + 24])]   # la caméra revient du bout du morceau : qu'elle ait le temps d'arriver
            return sum(S, []), M
        def bilan():
            vus = np.frombuffer(base64.b64decode(p.evaluate("() => { let o = ''; for (let i = 0; i < __vus.length; i += 32768) o += String.fromCharCode(...__vus.subarray(i, i + 32768)); return btoa(o); }")), "u1").astype(bool); G = garder(T, vus); return G if su is None else [x | y for x, y in zip(su, G)]
        if su is None: L, _ = tour(TOUR); garde = bilan(); print(f"morceau {k}, de {a} à {b} : {len(L)} vues, {time.time() - t:.0f} s ; on garde {sum(q.sum() for q in garde) / sum(len(q) for q in garde):.0%} des triangles", flush=True)
        else: garde = su
        p.evaluate(TAILLE, [960, 540])   # deux fois moins fin, trois fois plus vite : on ne cherche plus que les vrais trous
        for _ in range(8):
            p.evaluate("b => { const t = atob(b); __garde = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) __garde[i] = t.charCodeAt(i); }", base64.b64encode(np.r_[False, np.concatenate(garde)].astype("u1").tobytes()).decode()); L, M = tour(REPASSER); garde = bilan(); M.sort(reverse=True); gros = [m for m in M if m[0] > GROS]
            print(f"   morceau {k}, de {a} à {b}, encore {len(L)} vues : plus de {GROS} points manquaient dans {len(gros)} (sur l'écran du vélo : {sum(m[1] == 0 for m in gros)}) ; les pires (points, genre, mètre, x, y, quoi) : {[(*m[:5], qui[m[5]]) for m in M[:5]]} ; {time.time() - t:.0f} s", flush=True)
            if len(gros) < len(L) * .003: break   # trois vues sur mille, un petit coin de mur
        assert not p.evaluate("__erreurs.length") and not p.evaluate("renderer.info.programs.filter(q => q.diagnostics && !q.diagnostics.runnable).length"), "un dessin n'est pas passé"
    return garde


def reporter(A, G, B):
    """ce qui a été vu du décor A, pour le décor B : le couchant et la nuit, qui ont les mêmes formes, ou une petite retouche (moins de trois triangles neufs sur cent, 26/12 : les troncs du quai) ; ce que A n'avait pas reste. None : trop de formes ont changé, il faut rouler. Les traits qui lissent les murs dépendent un peu des couleurs"""
    A, B, L = rangees(A), rangees(B), []
    if [m["matiere"] for m in A] != [m["matiere"] for m in B]: return None
    for a, b, g in zip(A, B, G):
        P, Q = coins(a), coins(b)
        if P.shape == Q.shape and np.abs(P - Q).max() < 2e-3: L.append(g); continue   # au millimètre près : le même calcul n'arrondit pas toujours pareil
        cle = lambda m, P: np.round((np.c_[P[:, :3], m["a"]["aB"][0].reshape(-1, 3)[m["i"][::3]]] if "aB" in m["a"] else P) * 500).astype(np.int64) @ np.array([1, 100003, 10000600009, 7919, 791923757, 611953, 1299709, 49979687, 86028121], np.int64)[:6 if "aB" in m["a"] else 9]; u, v = cle(a, P), cle(b, Q); neuf = ~np.isin(v, u)
        if "aB" not in a["a"] and neuf.mean() > .03: return None
        L.append(np.isin(v, u[g]) | neuf)
    return L


def part(m, g, V):
    """le maillage, avec les seuls triangles g ; V : d'où chaque carreau est dessiné"""
    I = m["i"].reshape(-1, 3).astype(np.int64); B = m["carreaux"].reshape(-1, 7); t = np.repeat(np.arange(len(B)), (B[:, 5] / 3).astype(int)); I, t = I[g], t[g]; v, J = np.unique(I.ravel(), return_inverse=True); c, d, n = np.unique(t, return_index=True, return_counts=True); B = B[c].copy(); B[:, 4], B[:, 5] = d * 3, n * 3
    return {**m, "a": {x: [w[0].reshape(-1, w[1])[v].ravel(), *w[1:]] for x, w in m["a"].items()}, "i": J.astype("u2" if len(v) < 65536 else "u4").ravel(), "carreaux": B.astype("f4").ravel(), "vue": np.ascontiguousarray(V[c]).ravel()}


def ecrire(T, fichier, serre=9):
    P = emballage.Paquet(); f = lambda q: P.tableau(q) if isinstance(q, np.ndarray) else {a: f(v) for a, v in q.items()} if isinstance(q, dict) else [f(v) for v in q] if isinstance(q, list) else q
    P.mailles += [f(m) for m in T["mailles"]]; P.panneaux = f(T["panneaux"]); return P.ecrire(fichier, serre, **{a: f(v) for a, v in T.items() if a not in ("mailles", "panneaux")}) // 1024


def alleger(T, garde):
    """le premier passage : sans ce qui ne se voit jamais"""
    L, R, dit = iter(garde), [], {}
    for m in T["mailles"]:
        if not rangee(m): R.append(m); continue
        g = next(L); a = dit.setdefault(m["matiere"], [0, 0]); a[0] += len(g); a[1] += int(g.sum())
        if g.any(): R.append(part(m, g, m["vue"].reshape(len(m["carreaux"]) // 7, -1)))
    return {**T, "mailles": R, "allege": True}, dit


def dou(k, T, a, b, fin):
    """le deuxième passage, du mètre a au mètre b : d'où se voit chaque carreau et chaque plante rangée à part ; et combien de points chaque plante, chaque touffe a montrés au plus"""
    t = time.time(); regarder = regards(a, b, fin, np.random.default_rng(a + 9))
    with ouvrir(k, a, PAGE("")) as (p, _):
        preparer(p, k, a); p.evaluate(PREPARER); Z, K, N = p.evaluate(POSTES); assert [z[:2] for z in Z] == [[m["matiere"], len(m["carreaux"]) // 7] for m in rangees(T)] and K == [len(m["cartes"]["x"]) for m in T["mailles"] if "cartes" in m], "le jeu ne range pas comme le fichier"
        for L, points in zip(regarder, ((1920, 1080), (960, 540))): p.evaluate(TAILLE, points); p.evaluate("([s, v]) => { DIAG.course.v = v; __b.pose(s, 90); }", [L[0][1], L[0][2]]); [p.evaluate(DOU, L[i:i + 24]) for i in range(0, len(L), 24)]
        assert not p.evaluate("__erreurs.length") and not p.evaluate("renderer.info.programs.filter(q => q.diagnostics && !q.diagnostics.runnable).length"), "un dessin n'est pas passé"
        lu = lambda q, t: np.frombuffer(base64.b64decode(p.evaluate("q => { const a = new Uint8Array(__E[q].buffer); let o = ''; for (let i = 0; i < a.length; i += 32768) o += String.fromCharCode(...a.subarray(i, i + 32768)); return btoa(o); }", q)), t); R = lu("murs", "u1").reshape(-1, N), lu("feuilles", "u1").reshape(-1, N), lu("max", "u4")
    print(f"   morceau {k}, de {a} à {b}, d'où l'on voit : {sum(map(len, regarder))} vues, {time.time() - t:.0f} s", flush=True); return R


def elargir(V):
    """un bout de route de plus de chaque côté, et huit bouts par octet"""
    n = -(-((NIVEAU("") / "route.bin").stat().st_size // 40) // 8); V = V.astype(bool); U = V.copy(); U[:, :n] |= np.roll(V[:, :n], 1, 1) | np.roll(V[:, :n], -1, 1); return np.packbits(U, 1, bitorder="little")


def au_ras(aC):
    """les touffes d'herbe, découpées au plus près de leur dessin, toujours à quatre coins (comme alleger.py)"""
    import japon_contours; C = aC.reshape(-1, 3).copy(); assert np.abs(C[:, :2] - np.tile([[-.5, 0], [.5, 0], [.5, 1], [-.5, 1]], (len(C) // 4, 1))).max() < 1e-6, "touffes déjà découpées"
    q = japon_contours.contours(str(NIVEAU("") / "touffes.webp"), 4, 4, 3, .36, 4)[C[:, 2].astype(int), np.arange(len(C)) % 4]; C[:, 0], C[:, 1] = q[:, 0] - .5, 1 - q[:, 1]; return C.ravel()


ASSEZ, MOBILES = 2, {"ailes", "drapeau", "barques"}   # une plante montre au moins deux points, une fois ; ce qui bouge reste dessiné d'où l'atelier l'a dit
def resserrer(T, A, R):
    """chaque carreau, chaque plante, seulement d'où il se voit. T : le jour, le couchant ou la nuit ; A : les carreaux du jour ; R : ce que le deuxième passage y a vu. Un carreau que le jour n'a pas (les traits qui lissent les murs changent un peu avec la lumière) garde ses vues de l'atelier"""
    murs, feuilles, points = R; L = []; i = h = 0; j = len(points) - len(feuilles); f = 0; A = iter(A); dit = {"plantes": [0, 0], "touffes": [0, 0], "triangles depuis un même endroit": [0, 0]}; V0, V1 = [], []
    for m in T["mailles"]:
        if "cartes" in m:
            C = m["cartes"]; n = len(C["x"]); g = points[j:j + n] >= ASSEZ; deb = np.diff(C["deb"].astype(np.int64)); v, J = np.unique(m["i"].astype(np.int64)[np.repeat(g, deb)], return_inverse=True); V = feuilles[f:f + n]; j += n; f += n; dit["plantes"][0] += n; dit["plantes"][1] += int(g.sum())
            q = lambda V: np.unpackbits(V, axis=1).sum(0); dit["plantes triées depuis un même endroit"] = [int(np.median(x[x > 0])) for x in (q(m["vue"].reshape(n, -1)), q(V[g]))]
            L.append({**m, "a": {x: [w[0].reshape(-1, w[1])[v].ravel(), *w[1:]] for x, w in m["a"].items()}, "i": J.astype("u2" if len(v) < 65536 else "u4").ravel(), "cartes": {**{x: C[x][g] for x in "xyzr"}, "deb": np.r_[0, np.cumsum(deb[g])].astype("u4")}, "vue": np.ascontiguousarray(V[g]).ravel()}); continue
        if not rangee(m): L.append(m); continue
        a, B = next(A), m["carreaux"].reshape(-1, 7); V = vu = m["vue"].reshape(len(B), -1); d = np.abs(B[:, None, :4] - a[None, :, :4]).max(2) + 1e3 * (B[:, None, 6] != a[None, :, 6]); q = d.argmin(1)
        if m["matiere"] not in MOBILES: V = vu & np.where((d.min(1) < 1.5)[:, None], murs[i:i + len(a)][q], 255).astype("u1")
        i += len(a); V0.append(np.unpackbits(vu, axis=1).T @ (B[:, 5] / 3)); V1.append(np.unpackbits(V, axis=1).T @ (B[:, 5] / 3)); g = np.ones(len(m["i"]) // 3, bool)
        if m["matiere"] == "touffes": g = points[h:h + len(g) // 2] >= ASSEZ; h += len(g); dit["touffes"][0] += len(g); dit["touffes"][1] += int(g.sum()); g = np.repeat(g, 2)
        if not g.any(): continue
        m = part(m, g, V)
        if m["matiere"] == "touffes": m["a"]["aC"][0] = au_ras(m["a"]["aC"][0])
        L.append(m)
    assert i == len(murs) and h == len(points) - len(feuilles), "le jour a changé : --encore"; x, y = sum(V0), sum(V1); dit["triangles depuis un même endroit"] = [int(np.median(q[x > 0])) for q in (x, y)]; return {**T, "mailles": L}, dit


def controle(lumiere, k, a, b, fin):
    """les mêmes images, par la même caméra et sans le cycliste, avec le décor d'origine (et toutes ses plantes) et avec l'allégé, ailleurs encore : combien de points changent, et le plus gros trou"""
    import cv2; page = PAGE(lumiere); double = page.parent / f"{page.name}-double{k}"; shutil.rmtree(double, ignore_errors=True); shutil.copytree(page, double); T = lire(BRUT(lumiere) / nom(k)); ecrire({**T, "mailles": [{**m, "vue": np.full_like(m["vue"], 255)} if "cartes" in m else m for m in T["mailles"]]}, next(double.glob(f"niveau-grece{lumiere}-*")) / nom(k), 1); g = next((int(x[11:]) for x in sys.argv if x.startswith("--ailleurs=")), 77); L = places(a, b, fin, np.random.default_rng(g + k), TOUR); L = L[::len(L) // (110 if g == 77 else 330)]; R = []; cameras = Queue()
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
    D, G = {}, {}; ou = lambda k: BRUT("") / f"bouts-{k}.npz"
    for s in LUMIERES:
        BRUT(s).mkdir(parents=True, exist_ok=True)
        for k in seuls:
            f, o, vus = NIVEAU(s) / nom(k), BRUT(s) / nom(k), BRUT("") / f"vus-{k}.npz"; T = lire(f)
            if T.get("allege"): shutil.copy(o, f); T = lire(f)   # déjà fait : on repart de l'original
            if not s and o.exists() and vus.exists():
                Z, O = np.load(vus), lire(o); G[k] = reporter(O, [Z[f"arr_{i}"] for i in range(len(Z.files))], T)
                if any(len(a["i"]) != len(b["i"]) or np.abs(coins(a) - coins(b)).max() > 2e-3 for a, b in zip(rangees(O), rangees(T)) if "aB" not in a["a"]): ou(k).unlink(missing_ok=True)   # une pièce retouchée : d'où l'on voit chaque chose se recalcule
            shutil.copy(f, o); D[s, k] = T
        fabriquer.page(PAGE(s), f"niveau-grece{s}")
    A = [k for k in seuls if G.get(k) is None or "--encore" in sys.argv]
    couper = lambda k: [(k, a + (b - a) * i // n, a + (b - a) * (i + 1) // n) for a, b, _ in [R[k]] for n in [1 + (b - a) // 1200] for i in range(n)]   # un navigateur par part de route : un long morceau en a deux
    with ThreadPoolExecutor(4) as E: V = list(E.map(lambda q: (q[0], rouler(q[0], D["", q[0]], q[1], q[2], fin, G.get(q[0]))), [q for k in A for q in couper(k)]))
    for k in A: G[k] = [np.logical_or.reduce(q) for q in zip(*(g for j, g in V if j == k))]
    for k in seuls: np.savez_compressed(BRUT("") / f"vus-{k}.npz", *G[k])   # rangé comme le décor d'origine que l'on vient de garder
    dire = lambda ou, d: print(ou, {a: f"{x} -> {y}" for a, (x, y) in d.items()}, flush=True); jour = {k: D["", k] for k in seuls}
    for s in LUMIERES:
        for k in seuls:
            g = G[k] if not s else reporter(jour[k], G[k], D[s, k]); assert g is not None, "le couchant ou la nuit n'a pas les mêmes formes que le jour : tout refaire"
            D[s, k], dit = alleger(D[s, k], g); dire(f"niveau-grece{s}/{nom(k)} :", dit)
    [ecrire(D["", k], NIVEAU("") / nom(k), 1) for k in seuls]; fabriquer.page(PAGE(""), "niveau-grece"); C = {k: [m["carreaux"].reshape(-1, 7) for m in rangees(D["", k])] for k in seuls}
    with ThreadPoolExecutor(4) as E: V = list(E.map(lambda q: (q[0], dou(q[0], D["", q[0]], q[1], q[2], fin)), [q for k in seuls if k in A or not ou(k).exists() for q in couper(k)]))
    for k in {j for j, _ in V}: m, f, x = (np.maximum.reduce(q) for q in zip(*(r for j, r in V if j == k))); np.savez_compressed(ou(k), elargir(m), elargir(f), x)
    for s in LUMIERES:
        for k in seuls:
            Z = np.load(ou(k)); T, dit = resserrer(D[s, k], C[k], [Z[f"arr_{i}"] for i in range(3)]); ko = ecrire(T, NIVEAU(s) / nom(k)); dire(f"niveau-grece{s}/{nom(k)}, {(BRUT(s) / nom(k)).stat().st_size // 1024} -> {ko} Ko :", dit)
        fabriquer.page(PAGE(s), f"niveau-grece{s}")


if __name__ == "__main__": sys.stdout.reconfigure(encoding="utf8"); principal()
