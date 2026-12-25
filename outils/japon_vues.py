"""Le parcours japonais, ce qui se voit vraiment :   python outils/japon_vues.py [morceaux] [--controle : comparer seulement] [--relire : alléger d'après les dernières vues]
Roule dans le vrai jeu, deux mètres par deux mètres, et note chaque triangle du décor qui apparaît à l'écran (une image où chaque triangle a sa couleur) : dans sa trace, en doublant, et depuis les bords, pour les photos de la fin. L'image est plus large que l'écran du vélo : une fenêtre ou un écran très large (21/9) ne montre jamais un trou sur les côtés. À toutes les allures : à 45 km/h, la caméra recule et s'ouvre (54 → 74°), on voit plus haut ; et comme sur un téléphone tenu debout (92°).
Puis réécrit les fichiers de niveau-japon/ : les feuilles, l'herbe et les ouvrages jamais vus s'en vont (une feuille qui ne montre jamais plus de quelques points aussi) ; un carreau n'est dessiné que depuis les bouts de route d'où on le voit. L'original reste dans dist/japon-brut/. À la fin, le contrôle : les mêmes images avec et sans allègement, à l'arrêt, à 29 et à 47 km/h ; un trou l'arrête."""
import base64, gzip, json, shutil, struct, sys, time
from pathlib import Path
import numpy as np
ICI = Path(__file__).resolve().parent.parent; sys.path[:0] = [str(ICI), str(ICI / "outils"), str(ICI / "atelier")]
import fabriquer, essai
BRUT, NIVEAU = ICI / "dist/japon-brut", ICI / "niveau-japon"; TRI = ("jfeuilles", "jherbe", "jbati", "lisseAretes", "jfils")
ASSEZ = {"jfeuilles": 40, "jherbe": 10}   # le plus de points (sur 1280 x 540) qu'une carte montre d'un seul coup : en dessous, elle ne sert à rien
PART, BEAU, PAQUET, TROU = .02, 250, 12, {2: 4, 5: 4}   # un bouquet montre au moins 2 % de ce qu'il fait peindre, ou 250 points d'un coup ; un carreau de feuillage n'est dessiné que d'où il montre 12 points ; une carte dont le départ ouvre un trou de 2 points reste (4 dans les bambous et au portail, les deux endroits les plus chargés sur l'écran du vélo)
nom = lambda k: f"monde-{k}.gz" if k else "monde.gz"

ALLURE = """(v, faire) => { const c = camera, g = {...CAM}, {v2, vn} = S, {fd, v: w} = VIT, p = c.position.clone(), q = c.quaternion.clone(), f = c.fov, pret = () => { c.updateProjectionMatrix(); c.updateMatrixWorld(true); };
  S.v2 = VIT.v = v; S.vn = Math.min(1.2, Math.max(0, (v - 2.5) / 7)); cadrer(0, S); pret(); faire(); Object.assign(CAM, g); Object.assign(S, {v2, vn}); VIT.fd = fd; VIT.v = w; c.position.copy(p); c.quaternion.copy(q); c.fov = f; pret(); }"""   # le même endroit, comme si l'on roulait à v m/s
VOIR = """async ([k, u0, u1, lignes, enleve]) => { const allure = ALLURE;
  const D = MORCEAU.L[k].mailles.filter(o => o.userData.bloc && o.material !== MATIERES.jmobile), noms = o => Object.keys(MATIERES).find(n => MATIERES[n] === o.material), W = 1280, H = 540, cible = new THREE.WebGLRenderTarget(W, H), S1 = new THREE.Scene(), S2 = new THREE.Scene(), Q2 = new Uint32Array(W * H), A2 = new Uint8Array(Q2.buffer), L = [], fait = new Map(); S1.autoUpdate = S2.autoUpdate = false;
  const marque = m => { if (!fait.has(m)) { const q = m.clone(); q.onBeforeCompile = m.onBeforeCompile; q.customProgramCacheKey = m.customProgramCacheKey; q.uniforms = Object.assign({}, m.uniforms, {uNum: {value: 0}}); q.blending = THREE.NoBlending; q.transparent = false;
    q.vertexShader = q.vertexShader.replace(/void main\\(\\) *\\{/, "flat varying highp float vNum; void main() { vNum = float(gl_VertexID);");
    q.fragmentShader = q.fragmentShader.replace(/void main\\(\\) *\\{/, "flat varying highp float vNum; uniform highp float uNum; void main() {").replace(/\\}\\s*$/, " highp float n_ = vNum; gl_FragColor = vec4(mod(n_, 256.) / 255., mod(floor(n_ / 256.), 256.) / 255., floor(n_ / 65536.) / 255., uNum / 255.); }"); fait.set(m, q); } return fait.get(m); };
  D.forEach((o, i) => { const g = o.geometry, n = g.attributes.position.count, b = o.userData.bloc, I = g.index.array, T = new Uint32Array(n); for (let c = 0; c < b.combien; c++) for (let a = b.boules[c * 7 + 4], e = a + b.boules[c * 7 + 5]; a < e; a++) T[I[a]] = c;
    const m0 = marque(o.material), m = m0.clone(); m.onBeforeCompile = m0.onBeforeCompile; m.customProgramCacheKey = m0.customProgramCacheKey; m.uniforms = Object.assign({}, o.material.uniforms, {uNum: {value: i + 1}}); const q = new THREE.Mesh(g, m); q.frustumCulled = false; q.renderOrder = o.renderOrder; q.onBeforeRender = o.onBeforeRender; q.userData = o.userData; q.matrixAutoUpdate = false; q.matrixWorld.copy(o.matrixWorld); S1.children.push(q); let q2 = q, parti = null;
    if (enleve && enleve[i]) { parti = Uint8Array.from(atob(enleve[i]), c => c.charCodeAt(0)); const J = I.slice(); for (let c = 0; c < J.length; c += 3) if (parti[J[c] >> 2]) J[c + 1] = J[c + 2] = J[c]; const h = new THREE.BufferGeometry(); for (const a in g.attributes) h.setAttribute(a, g.attributes[a]); h.setIndex(new THREE.BufferAttribute(J, 1)); h.boundingSphere = g.boundingSphere; q2 = new THREE.Mesh(h, m); for (const a of ["frustumCulled", "renderOrder", "onBeforeRender", "userData", "matrixAutoUpdate"]) q2[a] = q[a]; q2.matrixWorld.copy(q.matrixWorld); }
    S2.children.push(q2); L.push({parti, trou: parti && new Uint32Array(n >> 2), trouMax: parti && new Uint32Array(n >> 2), nom: noms(o), vu: new Uint8Array(n), T, bouts: new Uint8Array(b.combien * lignes), carte: ["jfeuilles", "jherbe"].includes(noms(o)) ? {ici: new Uint32Array(n >> 2), max: new Uint32Array(n >> 2), vus: new Float32Array(n >> 2), cout: new Float32Array(n >> 2), touche: [], b, T, parCarreau: new Uint32Array(b.combien), carreaux: [], parBout: o.material === MATIERES.jfeuilles ? new Uint16Array(b.combien * lignes * 8) : null, P: g.attributes.position.array, coin: null, aire: null} : null});
    if (o.material === MATIERES.jfeuilles) { const q = L[L.length - 1].carte, m = I.length / 6, C = g.attributes.aCoin.array; q.coin = new Uint32Array(m); q.aire = new Float32Array(m); for (let c = 0; c < m; c++) { const v = q.coin[c] = Math.min(I[c * 6], I[c * 6 + 1], I[c * 6 + 2]); let a = 0; for (let j = 0; j < 4; j++) { const k = v + j, l = v + (j + 1) % 4; a += C[2 * k] * C[2 * l + 1] - C[2 * l] * C[2 * k + 1]; } q.aire[c] = Math.abs(a) / 2 * (12 / 32767) ** 2; } } });
  const gl = renderer.getContext(), A = new Uint8Array(W * H * 4), Q = new Uint32Array(A.buffer), cam = camera.clone(); let images = 0;
  const trous = () => {   // le même endroit avec et sans les cartes qu'on veut retirer : là où il en manque une et où l'on voit le ciel, le sol ou la colline à sa place, c'est un trou (une tige ou un tronc, non)
    renderer.setRenderTarget(cible); renderer.setClearColor(0, 0); renderer.clear(); renderer.render(S1, cam); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, A); renderer.clear(); renderer.render(S2, cam); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, A2); renderer.setRenderTarget(null); images++; const touche = [];
    for (let i = 0; i < Q.length; i++) { const v = Q[i], w = Q2[i]; if (v === w || !v) continue; const l = L[(v >>> 24) - 1]; if (!l || !l.parti) continue; const c = (v & 0xffffff) >> 2; if (!l.parti[c]) continue; const l2 = w && L[(w >>> 24) - 1]; if (l2 && !["jsol", "jloin", "jeau"].includes(l2.nom)) continue; if (!l.trou[c]++) touche.push(l, c); }
    for (let i = 0; i < touche.length; i += 2) { const l = touche[i], c = touche[i + 1]; if (l.trou[c] > l.trouMax[c]) l.trouMax[c] = l.trou[c]; l.trou[c] = 0; } };
  const noter = bout => { if (enleve) return trous(); renderer.setRenderTarget(cible); renderer.setClearColor(0, 0); renderer.clear(); renderer.render(S1, cam); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, A); renderer.setRenderTarget(null); images++; let avant = 0, d = 0, carte = null, c = 0;
    for (let i = 0; i <= Q.length; i++) { const v = i < Q.length ? Q[i] : -1; if (v === avant) continue; if (carte) { if (!carte.ici[c]) carte.touche.push(c); carte.ici[c] += i - d; carte = null; } avant = v; d = i; if (v < 0) break; const m = v >>> 24; if (!m) continue; const l = L[m - 1], n = v & 0xffffff; if (!l || n >= l.vu.length) continue; if (l.carte) { carte = l.carte; c = n >> 2; } if (l.vu[n] < 255) l.vu[n]++; if (bout >= 0) for (let b = Math.max(0, bout - 1); b <= bout + 1; b++) l.bouts[l.T[n] * lignes + (b >> 3)] |= 1 << (b & 7); }
    for (const {carte: q} of L) if (q) { for (const j of q.touche) { if (q.ici[j] > q.max[j]) q.max[j] = q.ici[j]; q.vus[j] += q.ici[j]; if (q.aire) { const c = q.T[j * 4]; if (!q.parCarreau[c]) q.carreaux.push(c); q.parCarreau[c] += q.ici[j]; } q.ici[j] = 0; } for (const c of q.carreaux) { if (bout >= 0) for (let b = Math.max(0, bout - 1); b <= bout + 1; b++) { const i = c * lignes * 8 + b; if (q.parCarreau[c] > q.parBout[i]) q.parBout[i] = Math.min(65535, q.parCarreau[c]); } q.parCarreau[c] = 0; } q.carreaux.length = 0; q.touche.length = 0; if (!q.aire) continue;
      const e = cam.matrixWorldInverse.elements, P = q.P, {b} = q, f0 = cam.projectionMatrix.elements[0], f1 = cam.projectionMatrix.elements[5], ech = f0 * f1 * W * H / 4;   // ce que chaque carte dessinée a coûté : sa surface à l'écran, même cachée
      for (let j = 0; j < b.n; j++) for (let c = b.debuts[j] / b.octets / 6, fin = c + b.nombres[j] / 6; c < fin; c++) { const v = q.coin[c] * 3, x = P[v], y = P[v + 1], z = P[v + 2], d = -(e[2] * x + e[6] * y + e[10] * z + e[14]); if (d < .7 || Math.abs((e[0] * x + e[4] * y + e[8] * z + e[12]) * f0) > d * 1.1 || Math.abs((e[1] * x + e[5] * y + e[9] * z + e[13]) * f1) > d * 1.1) continue; q.cout[q.coin[c] >> 2] += Math.min(q.aire[c] * ech / (d * d), W * H / 2); } } };
  const comme = () => { cam.copy(camera); cam.matrixAutoUpdate = false; cam.matrixWorld.copy(camera.matrixWorld); cam.matrixWorldInverse.copy(camera.matrixWorldInverse); cam.projectionMatrix.copy(camera.projectionMatrix); cam.projectionMatrix.elements[0] = cam.projectionMatrix.elements[5] * H / W; }, debout = () => { const e = cam.projectionMatrix.elements; e[0] = e[5] = 1 / Math.tan(46 * Math.PI / 180); }, V = new THREE.Vector3();
  const bouger = (dx, dy) => { cam.matrixAutoUpdate = true; V.setFromMatrixColumn(camera.matrixWorld, 0).multiplyScalar(dx); cam.position.copy(camera.position).add(V); cam.position.y += dy; cam.quaternion.copy(camera.quaternion); cam.updateMatrixWorld(true); };
  const t0 = performance.now(), s0 = k ? u0 : LONG - 2; __b.pose(s0, 10);
  for (let s = k ? u0 : -2, j = 0; s < u1; s += 2, j++) { S.s = (s + LONG) % LONG; __b.image(); const p = camera.position, bout = auxYeux(p.x, p.y, p.z), b = bout < 0 ? Math.max(0, Math.floor((s - 6) / 8)) : bout; comme(); noter(b); if (j % 3 === 0) { bouger(1.7, .4); noter(b); } if (j % 6 === 3) { bouger(-.8, -.4); noter(b); }
    if (j % 2) allure(13, () => { comme(); noter(b); if (j % 6 === 1) { bouger(1.7, .4); noter(b); } if (j % 6 === 5) { comme(); debout(); noter(b); } }); allure(0, () => { comme(); noter(b); }); }
  cam.fov = 60; cam.updateProjectionMatrix();
  for (let s = Math.max(4, u0); s < u1; s += 14) for (const [o, h, w] of [[2.6, 1.3, 2.7], [-2.6, 1.6, -2.7], [2.8, 1.5, 1.6], [-2.8, 1.5, -1.6], [0, 1.4, 3.1]]) { const p = pose(s, o); cam.matrixAutoUpdate = true; cam.position.set(p.x, p.y + h, p.z); const a = at(s).h; cam.lookAt(p.x + Math.sin(a + w) * 9, p.y + h + .4, p.z - Math.cos(a + w) * 9); cam.updateMatrixWorld(true); noter(-1); }
  const b64 = a => { let o = ""; for (let i = 0; i < a.length; i += 32768) o += String.fromCharCode(...a.subarray(i, i + 32768)); return btoa(o); }, bits = (v, assez) => { const q = new Uint8Array(Math.ceil(v.length / 8)); for (let i = 0; i < v.length; i++) if (v[i] >= assez) q[i >> 3] |= 1 << (i & 7); return q; };
  if (enleve) return L.map(l => l.trouMax && b64(new Uint8Array(l.trouMax.buffer)));
  return {images, ms: Math.round(performance.now() - t0), L: L.map(l => ({nom: l.nom, n: l.vu.length, vu: b64(bits(l.vu, l.nom === "jfeuilles" ? 18 : l.nom === "jherbe" ? 8 : 1)), bouts: b64(l.bouts), max: l.carte && b64(new Uint8Array(l.carte.max.buffer)), vus: l.carte && b64(new Uint8Array(l.carte.vus.buffer)), parBout: l.carte && l.carte.aire && b64(new Uint8Array(l.carte.parBout.buffer)), cout: l.carte && l.carte.aire && b64(new Uint8Array(l.carte.cout.buffer))}))}; }""".replace("ALLURE", ALLURE)


def lire(f):
    b = gzip.decompress(f.read_bytes()); n, = struct.unpack("<I", b[:4]); d = (4 + n + 7) // 8 * 8; T = json.loads(b[4:4 + n]); types = {"Float32Array": "f4", "Int8Array": "i1", "Int16Array": "i2", "Uint8Array": "u1", "Uint16Array": "u2", "Uint32Array": "u4"}
    f = lambda q: np.frombuffer(b, types[q["@"]], q["n"], d + q["o"]) if isinstance(q, dict) and "@" in q else {k: f(v) for k, v in q.items()} if isinstance(q, dict) else [f(v) for v in q] if isinstance(q, list) else q
    return f(T)


def assez(r):
    """les cartes qui servent : elles montrent assez de points pour ce qu'elles coûtent"""
    d = lambda n, t: np.frombuffer(base64.b64decode(r[n]), t); mx = d("max", "u4"); bon = mx >= ASSEZ[r["nom"]]
    if r["cout"]: bon &= (d("vus", "f4") >= PART * d("cout", "f4")) | (mx >= BEAU)
    return bon


def alleger(k, R):
    """le paquet, sans ce qui ne se voit jamais"""
    import emballage
    T = lire(BRUT / nom(k)); P = emballage.Paquet(); f = lambda q: P.tableau(q) if isinstance(q, np.ndarray) else {a: f(v) for a, v in q.items()} if isinstance(q, dict) else [f(v) for v in q] if isinstance(q, list) else q; L = iter(R["L"]); dit = {}
    for m in T["mailles"]:
        if m["matiere"] == "jmobile" or "carreaux" not in m: P.mailles.append(f(m)); continue
        r = next(L); assert r["nom"] == m["matiere"], (r["nom"], m["matiere"]); I = m["i"].reshape(-1, 3).astype(np.int64); B = m["carreaux"].reshape(-1, 7); lig = len(m["vue"]) // len(B); bouts = np.frombuffer(base64.b64decode(r["bouts"]), "u1").reshape(len(B), lig); vu = np.unpackbits(np.frombuffer(base64.b64decode(r["vu"]), "u1"), bitorder="little")[:r["n"]].astype(bool)
        t = np.repeat(np.arange(len(B)), (B[:, 5] / 3).astype(int)); garde = np.ones(len(I), bool)
        if m["matiere"] in TRI: garde = vu[I].any(1)   # un triangle vu marque son dernier coin
        if r["max"]:   # une carte cachée derrière les autres coûte autant qu'une belle : elle s'en va
            d = lambda n, t: np.frombuffer(base64.b64decode(r[n]), t); carte = I[:, 0] >> 2; bon = assez(r)
            if r.get("trous"): bon |= d("trous", "u4") >= TROU.get(k, 2)   # sans elle, on verrait le ciel ou la colline à travers l'arbre
            if r["cout"]: bouts = np.packbits(d("parBout", "u2").reshape(len(B), -1) >= PAQUET, 1, bitorder="little")
            garde &= bon[carte]
        elif m["matiere"] == "jeau": bouts = m["vue"].reshape(len(B), lig)
        a = dit.setdefault(m["matiere"], [0, 0]); a[0] += len(I); a[1] += int(garde.sum())
        if not garde.any(): continue
        I, t = I[garde], t[garde]; v, J_ = np.unique(I.ravel(), return_inverse=True); c, d, n = np.unique(t, return_index=True, return_counts=True); B2 = B[c].copy(); B2[:, 4], B2[:, 5] = d * 3, n * 3; A = {}
        for x, w in m["a"].items(): A[x] = [w[0].reshape(-1, w[1])[v].ravel(), *w[1:]]
        P.mailles.append(f({**m, "a": A, "i": J_.astype("u2" if len(v) < 65536 else "u4"), "carreaux": B2.astype("f4").ravel(), "vue": np.ascontiguousarray(bouts[c]).ravel()}))
    P.panneaux = f(T["panneaux"]); reste = {a: f(v) for a, v in T.items() if a not in ("mailles", "panneaux")}
    for essai_ in range(20):   # le fichier peut être occupé un instant (antivirus, git)
        try: return P.ecrire(NIVEAU / nom(k), 1 if "--essai" in sys.argv else 9, **reste) // 1024, dit
        except OSError:
            if essai_ == 19: raise
            time.sleep(1)


def controle(k, u0, u1, page):
    """les mêmes images avec le décor d'origine et avec l'allégé : ce qui change, et la plus grosse tache"""
    import cv2; double = page.parent / f"{page.name}-brut"; shutil.rmtree(double, ignore_errors=True); shutil.copytree(page, double); shutil.copy(BRUT / nom(k), next(double.glob("niveau-japon-*")) / nom(k)); vues = []; P = [(s, v) for s in np.arange(max(u0, 4), u1, 28.) for v in (0, 8, 13)]
    for d in (double, page):
        with essai.ouvrir(f"diag=1&fige&s={max(u0, 5)}&adversaires=0&morceaux={k}", dossier=d, taille=(960, 540), avant="window.__couleurs = 1; ") as (p, _):
            p.evaluate("(async () => { const k = +PARAMS.get('morceaux'); for (let i = 0; i < 900 && !(MORCEAU.L[k] && MORCEAU.L[k].pret); i++) { rangerMorceaux(); await new Promise(r => setTimeout(r, 100)); } })()"); essai.pas_a_pas(p); p.set_default_timeout(280000)
            p.evaluate("() => { const allure = ALLURE; window.__vue = (s, v) => { __b.pose(s, 3); let o = ''; allure(v, () => { dessiner(); const gl = renderer.getContext(), {W, H} = __b, A = new Uint8Array(W * H * 4); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, A); for (let i = 0; i < A.length; i += 32768) o += String.fromCharCode(...A.subarray(i, i + 32768)); }); return [W_(), btoa(o)]; }; window.W_ = () => [__b.W, __b.H]; }".replace("ALLURE", ALLURE)); L = []
            for s, v in P: (w, h), t = p.evaluate("([s, v]) => __vue(s, v)", [float(s), v]); L.append(np.frombuffer(base64.b64decode(t), "u1").reshape(h, w, 4)[::-1, :, :3])
            vues.append(L)
    R = []
    for (s, v), a, b in zip(P, *vues):
        d = (np.abs(a.astype(int) - b).max(2) > 45).astype("u1"); n, _, st, _ = cv2.connectedComponentsWithStats(cv2.morphologyEx(d, cv2.MORPH_OPEN, np.ones((3, 3), "u1"))); R.append((int(st[1:, 4].max()) if n > 1 else 0, round(d.mean() * 100, 2), int(s), v))
        if R[-1][0] > 60: (ICI / "dist/trous").mkdir(exist_ok=True); cv2.imwrite(str(ICI / f"dist/trous/{int(s)}-{v}.jpg"), cv2.hconcat([a[:, :, ::-1], b[:, :, ::-1]]))
    shutil.rmtree(double); R.sort(reverse=True); print("   contrôle :", len(P), "vues, ce qui change en moyenne :", round(sum(r[1] for r in R) / len(R), 2), "%, les plus grosses taches (points, % changé, mètre, m/s) :", R[:4], flush=True); return R[0][0]


def principal():
    import japon_pays as J; from japon_roules import ROULES
    seuls = [int(a) for a in sys.argv[1:] if a.isdigit()] or range(len(ROULES)); lignes = -(-(-(-J.N // 8)) // 8)
    PAGE = ICI / "dist" / next((a[7:] for a in sys.argv if a.startswith("--page=")), "japon")   # --page=japon-2 : pour en lancer deux à la fois
    if "--controle" in sys.argv: page = fabriquer.page(PAGE, "niveau-japon").parent; [controle(k, *ROULES[k], page) for k in seuls]; return
    if "--relire" in sys.argv: [print(k, alleger(k, json.loads((ICI / f"dist/vues-{k}.json").read_text())), flush=True) for k in seuls]; fabriquer.page(ICI / "dist" / "japon", "niveau-japon"); return   # sans rouler à nouveau : pour régler ASSEZ
    page = fabriquer.page(PAGE, "niveau-japon").parent; [shutil.copy(BRUT / nom(k), next(page.glob("niveau-japon-*")) / nom(k)) for k in seuls]
    for k in seuls:
        t = time.time(); u0, u1 = ROULES[k]
        with essai.ouvrir(f"diag=1&fige&s={max(u0, 5)}&adversaires=0&morceaux={k}", dossier=page, avant="window.__couleurs = 1; ") as (p, s):
            p.on("console", lambda m: m.type in ("error", "warning") and print("console :", m.text[:400])); p.evaluate("(async () => { const k = +PARAMS.get('morceaux'); for (let i = 0; i < 400 && !(MORCEAU.L[k] && MORCEAU.L[k].pret); i++) { rangerMorceaux(); await new Promise(r => setTimeout(r, 100)); } })()"); essai.pas_a_pas(p); p.set_default_timeout(280000); V = ICI / f"dist/vues-{k}.json"; R = json.loads(V.read_text()) if "--trous" in sys.argv else p.evaluate(VOIR, [k, u0 - 6, u1 + 14, lignes, None])   # --trous : le deuxième passage seulement
            enleve = [base64.b64encode((~assez(l)).astype("u1").tobytes()).decode() if l["nom"] == "jfeuilles" else None for l in R["L"]]; T = p.evaluate(VOIR, [k, u0 - 6, u1 + 14, lignes, enleve]); [l.update(trous=t) for l, t in zip(R["L"], T) if t]; (ICI / f"dist/vues-{k}.json").write_text(json.dumps(R)); assert not p.evaluate("__erreurs.length"), p.evaluate("__erreurs")
        ko, dit = alleger(k, R); print(k, f"{time.time() - t:.0f} s,", R["images"], "images,", ko, "Ko", {a: f"{x} -> {y}" for a, (x, y) in dit.items()}, flush=True)
    fabriquer.page(ICI / "dist" / "japon", "niveau-japon")


if __name__ == "__main__": sys.stdout.reconfigure(encoding="utf8"); principal()
