/* ============ Bulle B : les bords lissés (étape 2, 22/12) ============ */
// Les bords des formes étaient en escalier. Lisser toute l'image coûte trop cher sur le vélo (FXAA : ~6 ms à 1080 lignes, mesuré le 2/12 ; et il
// rend flous les petits détails). Ici, seulement le bord : une fois le monde et le ciel dessinés, un liseré d'un pixel, de moins en moins opaque
// vers l'extérieur, est repeint juste autour de chaque forme. Il est derrière elle (profondeur), donc jamais par-dessus.
//   lisserFeuilles(M)   les cartes des feuillages : le même dessin, mais seulement les points juste au-dehors de l'image (blocs.js, feuillage)
//   lisserAretes(g)     troncs, glissières, poteaux, bornes, rochers : leurs arêtes ; à chaque image, celles qui font le contour (blocs.js, enBloc)
//   traitFin(a, b, …)   un trait d'encre dans le monde, jamais plus fin qu'un pixel (col20.js : la glissière)
//   lisserRoute(M)      le bord de la chaussée (blocs.js, souderSol)
//   lisserCretes(M)     les crêtes des collines contre le ciel (blocs.js, souderSol)
//   lisserCoureur(e, …) le trait noir du cycliste et de son vélo, un pixel plus large et à moitié transparent (blocs.js, veloEnUn)
// ?lisse=0 : sans, pour comparer (?lisse=feuilles,aretes,route,cretes,coureur : un par un).
const BORDS_LISSES = {quoi: (PARAMS.get("lisse") || "1").split(","), scene: new THREE.Scene(), fixes: [], traits: [], loin: 80, ms: 0, U: {uDemi: {value: new THREE.Vector2(960, 540)}}};
BORDS_LISSES.scene.autoUpdate = false;
const lisseActif = k => BLOCS.actif && !NET.actif && CIEL_APRES && BORDS_LISSES.quoi[0] !== "0" && (BORDS_LISSES.quoi[0] === "1" || BORDS_LISSES.quoi.includes(k));
const matiereLisse = o => { const m = new THREE.ShaderMaterial(Object.assign({transparent: true, depthWrite: false, depthFunc: THREE.LessDepth, side: THREE.DoubleSide}, o)); if (PARAMS.get("etal_px") !== "0") etalGAMateriau(m); return m; };

/* un trait d'encre dans le monde, de a à b, large de « larg » mètres : jamais plus fin qu'un pixel (au loin, il pâlit au lieu de se couper en
   pointillés), les deux bords lissés. À appeler avant enBloc (col20.js : la glissière). */
function traitFin(a, b, larg, col) { if (lisseActif("aretes")) BORDS_LISSES.traits.push([a, b, larg, col]); }
function poserTraits() {
  const T = BORDS_LISSES.traits; if (!T.length) return; const pos = [], aB = [], aT = [], aC = [], I = []; let q = 0;
  for (const [a, b, larg, col] of T) { const c = parseInt(col, 16); for (let k = 0; k < 4; k++) { pos.push(...a); aB.push(...b); aT.push(k, larg); aC.push(c >> 16, c >> 8 & 255, c & 255, 255); } I.push(q, q + 1, q + 2, q + 2, q + 1, q + 3); q += 4; }
  const h = new THREE.BufferGeometry(); h.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); h.setAttribute("aB", new THREE.Float32BufferAttribute(aB, 3)); h.setAttribute("aT", new THREE.Float32BufferAttribute(aT, 2)); h.setAttribute("aC", new THREE.BufferAttribute(new Uint8Array(aC), 4, true)); h.setIndex(I);
  const M = fondreEnBloc([new THREE.Mesh(h, matiereLisse({uniforms: {uDemi: BORDS_LISSES.U.uDemi},
    vertexShader: `attribute vec3 aB; attribute vec2 aT; attribute vec4 aC; uniform vec2 uDemi; varying vec3 vC; varying float vA, vD, vL, depthH;
      void main() { vec4 p = projectionMatrix * viewMatrix * vec4(position, 1.), q = projectionMatrix * viewMatrix * vec4(aB, 1.); float b = step(1.5, aT.x), e = mod(aT.x, 2.) * 2. - 1.; vec4 g = mix(p, q, b); vec2 d = (q.xy / q.w - p.xy / p.w) * uDemi; float l = length(d);
        vC = aC.rgb; depthH = g.w; vA = vD = vL = 0.; if (min(p.w, q.w) < .3 || l < .3) { gl_Position = vec4(2., 2., 2., 1.); return; }
        float px = aT.y * projectionMatrix[1].y * uDemi.y / g.w, w = max(px, 1.); d /= l; vA = min(px, 1.); vL = w * .5; vD = e * (vL + .5);
        g.xy += (vec2(-d.y, d.x) * vD + d * (b - .5) * .4) / uDemi * g.w; float pres = max(.2, g.w - .02 - g.w * .0008); g.z = (-projectionMatrix[2].z * pres + projectionMatrix[3].z) / pres * g.w; gl_Position = g; }`,
    fragmentShader: "varying vec3 vC; varying float vA, vD, vL, depthH; void main() { gl_FragColor = vec4(mix(vC, vec3(.52, .635, .675), smoothstep(25., 339., depthH) * .86), vA * clamp(vL + .5 - abs(vD), 0., 1.)); }"}))], {nom: "lisse-traits"});
  M.renderOrder = 4; M.updateMatrixWorld(true); BORDS_LISSES.fixes.push(M); T.length = 0;
}

/* au chargement (toutEnvoyer, rendu.js) : les liserés partent aussi à la carte graphique, sinon le premier coup de pédale accroche */
function envoyerLisse(cam) { const c = new THREE.WebGLRenderTarget(4, 4), avant = renderer.getRenderTarget(); renderer.setRenderTarget(c); dessinerLisse(cam); renderer.setRenderTarget(avant); c.dispose(); }

function lisserFeuilles(M) {
  if (!lisseActif("feuilles")) return;
  const m = M.material, fs = m.fragmentShader.replace("if(f.a<.46)discard;", "if(f.a>=.46)discard;float kL=1.+(f.a-.46)/max(length(vec2(dFdx(f.a),dFdy(f.a))),1e-4);if(kL<.04)discard;").replace("max(.55,f.a)", "max(.12,f.a)").replace(/,1\.\);\}$/, ",kL);}");
  const F = new THREE.Mesh(M.geometry, matiereLisse({uniforms: Object.assign({}, m.uniforms), vertexShader: m.vertexShader, fragmentShader: fs}));
  F.name = "lisse-feuilles"; F.renderOrder = 2; F.frustumCulled = false; F.matrixAutoUpdate = false; BORDS_LISSES.fixes.push(F);
}

/* g : des triangles sans index (position, pigment). Une arête est un contour quand l'une de ses deux faces nous regarde et pas l'autre. */
function lisserAretes(g) {
  if (!lisseActif("aretes")) return;
  const t0 = performance.now(), P = g.attributes.position.array, C = g.attributes.pigment.array, n = P.length / 9, pres8 = new Set(), S = new Map(), A = new Map(), ids = new Int32Array(3);
  for (let i = 0; i < PISTE.X.length; i += 4) { const x = Math.floor(PISTE.X[i] / 8), z = Math.floor(PISTE.Z[i] / 8); for (let a = -5; a <= 5; a++) for (let b = -5; b <= 5; b++) if (a * a + b * b <= 26) pres8.add((x + a + 512) * 4096 + z + b + 512); }
  const coin = [], un = (x, y, z) => { const k = ((Math.round(x * 400) + 131072) * 65536 + Math.round(y * 400) + 8192) * 262144 + Math.round(z * 400) + 131072; let i = S.get(k); if (i === undefined) { S.set(k, i = coin.length / 3); coin.push(x, y, z); } return i; };
  for (let t = 0; t < n; t++) { const o = t * 9; if (!pres8.has((Math.floor(P[o] / 8) + 512) * 4096 + Math.floor(P[o + 2] / 8) + 512)) continue;
    for (let c = 0; c < 3; c++) ids[c] = un(P[o + c * 3], P[o + c * 3 + 1], P[o + c * 3 + 2]); if (ids[0] === ids[1] || ids[1] === ids[2] || ids[0] === ids[2]) continue;
    for (let c = 0; c < 3; c++) { const a = ids[c], b = ids[(c + 1) % 3], k = Math.min(a, b) * 1e6 + Math.max(a, b), f = {t, a, tiers: ids[(c + 2) % 3]}; let e = A.get(k); if (!e) A.set(k, e = {a, b, f: []}); e.f.push(f); } }
  const V = a => new THREE.Vector3(coin[a * 3], coin[a * 3 + 1], coin[a * 3 + 2]), pos = [], aB = [], aN = [], aM = [], aO = [], c1 = [], c2 = [], I = [], o8 = v => [Math.round(v.x * 127), Math.round(v.y * 127), Math.round(v.z * 127), 0]; let q = 0;
  for (const e of A.values()) { const a = V(e.a), b = V(e.b), d = b.clone().sub(a), L = d.length(); if (e.f.length > 2 || (e.f.length === 1 && L < .45)) continue; d.divideScalar(L);
    const faces = e.f.map(f => { const w = V(f.tiers).sub(a), u = w.sub(d.clone().multiplyScalar(w.dot(d))).normalize(), N = d.clone().cross(u); return {u, N: e.f.length > 1 && f === e.f[1] ? N.negate() : N, t: f.t}; }), F = faces[0], G = faces[1] || {u: F.u, N: F.N.clone().negate(), t: F.t};   // les deux normales du même côté de la surface
    if (faces[1] && F.N.dot(G.N) > .9994) continue;
    const s = F.u.clone().add(G.u).negate(); if (s.length() < 1e-3) continue; s.normalize(); if (faces[1] && F.N.dot(s) < 0) { F.N.negate(); G.N.negate(); }
    const K = f => [0, 1, 2].map(c => Math.round(clamp((C[f.t * 9 + c] + C[f.t * 9 + 3 + c] + C[f.t * 9 + 6 + c]) / 3, 0, 1) * 255));
    for (let c = 0; c < 4; c++) { pos.push(a.x, a.y, a.z); aB.push(b.x, b.y, b.z); aN.push(...o8(F.N)); aM.push(...o8(G.N)); aO.push(...o8(s)); c1.push(...K(F), c); c2.push(...K(G), 0); }
    I.push(q, q + 1, q + 2, q + 2, q + 1, q + 3); q += 4; }
  const h = new THREE.BufferGeometry(), at = (k, T, l, z, norm) => h.setAttribute(k, new THREE.BufferAttribute(new T(l), z, norm)); at("position", Float32Array, pos, 3); at("aB", Float32Array, aB, 3); at("aN", Int8Array, aN, 4, true); at("aM", Int8Array, aM, 4, true); at("aO", Int8Array, aO, 4, true); at("aC", Uint8Array, c1, 4, true); at("aD", Uint8Array, c2, 4, true); h.setIndex(I);
  const M = fondreEnBloc([new THREE.Mesh(h, matiereLisse({uniforms: {uDemi: BORDS_LISSES.U.uDemi},
    vertexShader: `attribute vec3 aB; attribute vec4 aN, aM, aO, aC, aD; uniform vec2 uDemi; varying vec3 vC; varying float vK, depthH;
      void main() { vec3 v = cameraPosition - position; float f = dot(aN.xyz, v), j = dot(aM.xyz, v), c = floor(aC.a * 255. + .5), b = step(1.5, c), e = mod(c, 2.);
        vec4 m = viewMatrix * vec4(position, 1.), p = projectionMatrix * m, q = projectionMatrix * viewMatrix * vec4(aB, 1.), g = mix(p, q, b);
        vec2 d = (q.xy / q.w - p.xy / p.w) * uDemi; float l = length(d); depthH = g.w;
        if (f * j > 0. || min(p.w, q.w) < .3 || l < .7) { gl_Position = vec4(2., 2., 2., 1.); vC = vec3(0.); vK = 0.; return; }
        d /= l; vec2 n = vec2(-d.y, d.x); vec3 o = mat3(viewMatrix) * aO.xyz; if (dot(o.xy * -m.z + m.xy * o.z, n) < 0.) n = -n;
        g.xy += (n * e + d * (b - .5)) / uDemi * g.w; gl_Position = g; vC = f > 0. ? aC.rgb : aD.rgb; vK = (1. - e) * clamp((${BORDS_LISSES.loin.toFixed(1)} - length(v)) * .06, 0., 1.); }`,
    fragmentShader: "varying vec3 vC; varying float vK, depthH; void main() { vec3 col = vC; gl_FragColor = vec4(mix(col, vec3(.52, .635, .675), smoothstep(25., 339., depthH) * .86), vK); }"}))], {nom: "lisse-aretes", portee: BORDS_LISSES.loin});
  M.renderOrder = 1; M.updateMatrixWorld(true); BORDS_LISSES.fixes.push(M); BORDS_LISSES.aretes = q / 4; BORDS_LISSES.ms += performance.now() - t0;
}

/* le bord de la chaussée (M : le bloc « plan ») : une bande de la même matière que la route, posée à plat sur le sol, qui finit deux pixels plus loin en
   s'effaçant. Elle bouche aussi la fente claire entre la route et son accotement. */
function lisserRoute(M) {
  if (!lisseActif("route")) return;
  const t0 = performance.now(), m = M.material, G = M.geometry, P = G.attributes.position.array, J = G.index.array, S = new Map(), A = new Map(), noms = Object.keys(G.attributes).filter(a => a !== "position");
  const ids = new Int32Array(G.attributes.position.count).fill(-1), un = i => { if (ids[i] < 0) { const k = ((Math.round(P[i * 3] * 200) + 131072) * 65536 + Math.round(P[i * 3 + 1] * 200) + 8192) * 262144 + Math.round(P[i * 3 + 2] * 200) + 131072; let n = S.get(k); if (n === undefined) S.set(k, n = S.size); ids[i] = n; } return ids[i]; };
  for (let t = 0; t < J.length; t += 3) for (let c = 0; c < 3; c++) { const i = J[t + c], j = J[t + (c + 1) % 3], a = un(i), b = un(j); if (a === b) continue; const k = Math.min(a, b) * 1e6 + Math.max(a, b); A.set(k, A.has(k) ? null : [i, j, J[t + (c + 2) % 3]]); }
  const h = new THREE.BufferGeometry(), pos = [], aB = [], aO = [], I = [], R = {}; for (const a of noms) R[a] = []; let q = 0;
  for (const e of A.values()) { if (!e) continue; const [i, j, k] = e, a = new THREE.Vector3().fromArray(P, i * 3), b = new THREE.Vector3().fromArray(P, j * 3), w = new THREE.Vector3().fromArray(P, k * 3).sub(a), d = b.clone().sub(a).normalize(), t = d.clone(), u = d.multiplyScalar(w.dot(d)).sub(w).normalize();
    pres(a.x, a.z); const n = Q.i, tx = -PISTE.SH[n], tz = PISTE.CH[n], cote = (a.x - PISTE.X[n]) * PISTE.CH[n] + (a.z - PISTE.Z[n]) * PISTE.SH[n]; if (Math.abs(t.x * tx + t.z * tz) < .7 || Math.abs(cote) < 1.2 || cote * (u.x * PISTE.CH[n] + u.z * PISTE.SH[n]) < 0) continue;   // seulement le bord, pas les coutures entre deux morceaux de route
    for (let c = 0; c < 4; c++) { pos.push(a.x, a.y, a.z); aB.push(b.x, b.y, b.z); aO.push(u.x, u.y, u.z, c); for (const n of noms) { const at = G.attributes[n], z = at.itemSize, s = (c > 1 ? j : i) * z; for (let x = 0; x < z; x++) R[n].push(at.array[s + x]); } }
    I.push(q, q + 1, q + 2, q + 2, q + 1, q + 3); q += 4; }
  if (!q) return; h.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); h.setAttribute("aB", new THREE.Float32BufferAttribute(aB, 3)); h.setAttribute("aO", new THREE.Float32BufferAttribute(aO, 4)); for (const n of noms) { const at = G.attributes[n]; h.setAttribute(n, new THREE.BufferAttribute(new at.array.constructor(R[n]), at.itemSize, at.normalized)); } h.setIndex(I);
  const N = fondreEnBloc([new THREE.Mesh(h, matiereLisse({defines: Object.assign({}, m.defines), extensions: m.extensions, uniforms: Object.assign({}, m.uniforms, {uDemi: BORDS_LISSES.U.uDemi}),
    vertexShader: "attribute vec3 aB; attribute vec4 aO; uniform vec2 uDemi; varying vec2 vKL;\n" + m.vertexShader.replace(/\}\s*$/, `
      { mat4 PV = projectionMatrix * viewMatrix; vec4 p = PV * vec4(position, 1.), q = PV * vec4(aB, 1.), r = PV * vec4(position + aO.xyz * .1, 1.); float b = step(1.5, aO.w), e = mod(aO.w, 2.);
        vec2 d = (q.xy / q.w - p.xy / p.w) * uDemi; float l = length(d); vKL = vec2(0.);
        if (min(min(p.w, q.w), r.w) < .3 || l < .5) gl_Position = vec4(2., 2., 2., 1.);
        else { float px = abs(dot((r.xy / r.w - p.xy / p.w) * uDemi, vec2(-d.y, d.x) / l)) * 10., loin = min(2. / max(px, 1e-3), .4); vKL = vec2(mix(-loin, loin, e), loin); gl_Position = PV * vec4(mix(position, aB, b) + aO.xyz * vKL.x, 1.); } } }`),
    fragmentShader: "varying vec2 vKL;\n" + m.fragmentShader.replace(/gl_FragColor = vec4\(c \* vigGA\(\), 1\.\);/, "gl_FragColor = vec4(c * vigGA(), clamp((vKL.y - vKL.x) / max(length(vec2(dFdx(vKL.x), dFdy(vKL.x))), 1e-5), 0., 1.));")}))], {nom: "lisse-route", portee: 140});
  Object.assign(N.material, {polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -9});   // juste devant l'accotement (−2, −6)
  N.renderOrder = 0; N.updateMatrixWorld(true); BORDS_LISSES.fixes.push(N); BORDS_LISSES.route = q / 4; BORDS_LISSES.ms += performance.now() - t0;
}

/* les crêtes (M : l'herbe) : l'autre versant d'une colline est caché derrière elle ; remonté d'un pixel et à moitié transparent, il
   n'en dépasse que ce pixel, juste au-dessus de la crête. Aucun triangle de plus en mémoire.
   Reculé de 1 % et 10 cm : rien sur une bosse presque plate, où ce qui est derrière est tout près (une ligne de points qui scintillerait).
   L'herbe est tricotée à l'envers du reste du sol (ses triangles regardent vers le bas) : son autre versant est la face « avant ». Dessiner l'autre
   côté repeignait toute l'herbe visible (1,2 million de points, 6,7 ms sur le vélo, 22/12) : « enBas » le mesure au lieu de le supposer. */
function lisserCretes(M) {
  if (!lisseActif("cretes")) return;
  const P = M.geometry.attributes.position.array, J = M.geometry.index.array; let enBas = 0;
  for (let t = 0; t < J.length; t += 3) { const i = J[t] * 3, j = J[t + 1] * 3, k = J[t + 2] * 3; enBas += (P[j] - P[i]) * (P[k + 2] - P[i + 2]) - (P[j + 2] - P[i + 2]) * (P[k] - P[i]); }
  const m = M.material, c = matiereLisse({side: enBas > 0 ? THREE.FrontSide : THREE.BackSide, defines: Object.assign({}, m.defines), extensions: m.extensions, uniforms: Object.assign({}, m.uniforms, {uDemi: BORDS_LISSES.U.uDemi}),
    vertexShader: "uniform vec2 uDemi;\n" + m.vertexShader.replace(/\}\s*$/, " gl_Position.y += gl_Position.w / uDemi.y; float r = gl_Position.w * 1.01 + .1; gl_Position.z = (projectionMatrix[3].z / r - projectionMatrix[2].z) * gl_Position.w; }"), fragmentShader: m.fragmentShader.replace(/gl_FragColor = vec4\(c \* vigGA\(\), 1\.\);/, "gl_FragColor = vec4(c * vigGA(), .5);")});
  const N = new THREE.Mesh(M.geometry, c); N.name = "lisse-cretes"; N.userData.bloc = M.userData.bloc; N.onBeforeRender = voirBloc; N.frustumCulled = false; N.matrixAutoUpdate = false; BORDS_LISSES.fixes.push(N);
}

function lisserCoureur(e, lots) {
  if (!lisseActif("coureur") || !TRAIT) return [];
  const L = [], anneau = (o, C) => { const m = o.material, U = Object.assign({}, m.uniforms, {uLarg: {value: m.uniforms.uLarg.value + .95}}), r = matiereLisse({skinning: m.skinning, side: THREE.BackSide, uniforms: U, vertexShader: m.vertexShader, fragmentShader: m.fragmentShader.replace("vec4(uEncre, 1.)", "vec4(uEncre, .5)")}), M = new C(o.geometry, r);
    if (o.isSkinnedMesh) { M.skeleton = o.skeleton; M.bindMatrix = o.bindMatrix; M.bindMatrixInverse = o.bindMatrixInverse; M.bindMode = o.bindMode; } M.matrixWorld = o.matrixWorld; M.onBeforeRender = () => { r.uniformsNeedUpdate = true; }; M.renderOrder = 3; M.frustumCulled = false; M.matrixAutoUpdate = false; L.push({M, o}); };
  e.groupe.traverse(o => { if (o.isSkinnedMesh && o.name === "trait") anneau(o, THREE.SkinnedMesh); }); for (const l of lots) if (l.M.name === "velo-trait") anneau(l.M, THREE.Mesh);
  return L;
}

/* après le ciel (dessiner, rendu.js) */
function dessinerLisse(cam) {
  if (SOL_NET && CUIT_U.uDetailSol.value) CUIT_U.uForceSol.value.copy(SOL_FORCE).multiplyScalar(clamp(1.3 - (S.v || 0) * .085, .3, 1));   // le grain pâlit avec la vitesse (plein jusqu'à 13 km/h, un tiers dès 42) : il filerait trop vite pour l'œil et pétillerait
  if (BORDS_LISSES.quoi[0] === "0") return; const D = BORDS_LISSES.scene.children; D.length = 0; for (const M of BORDS_LISSES.fixes) D.push(M);
  for (const V of BLOCS.velos) for (const {M, o} of V.lisses || []) { let vu = true; for (let p = o; p && vu; p = p.parent) vu = p.visible; if (vu) D.push(M); }
  if (!D.length) return; BORDS_LISSES.U.uDemi.value.set(renderer.domElement.width / 2, renderer.domElement.height / 2); renderer.render(BORDS_LISSES.scene, cam);
}
/* ---- le sol net de près ---- */
// La route et l'herbe n'avaient aucun détail devant la roue. Une seule petite image qui se répète tous les 3,7 m, lue une fois par point du sol :
// rouge = le grain du goudron, vert = les brins de l'herbe, en petites hachures. Sa moyenne est exactement neutre : au loin, la carte graphique
// lit l'image réduite, donc une couleur unie, comme avant (rien qui scintille).
function detailSol() {
  if (!SOL_NET || !col20Actif() || CUIT_U.uDetailSol.value) return;
  const N = 512, R = hasard(2212), D = new Uint8Array(N * N * 2), couche = dessin => { const c = toile(N, N), g = c.getContext("2d"); g.fillStyle = "#808080"; g.fillRect(0, 0, N, N); dessin(g); return g.getImageData(0, 0, N, N).data; };
  const partout = (g, x, y, r, f) => { for (const a of [0, x < r ? N : x > N - r ? -N : null]) for (const b of [0, y < r ? N : y > N - r ? -N : null]) { if (a === null || b === null) continue; g.save(); g.translate(x + a, y + b); f(g); g.restore(); } };
  const goudron = couche(g => {
    for (let i = 0; i < 26; i++) { const r = 18 + 34 * R(), ang = R() * 3, clair = R() < .5; partout(g, R() * N, R() * N, r * 1.6, h => { h.rotate(ang); h.scale(1.5, 1); h.fillStyle = clair ? "rgba(168,168,168,.16)" : "rgba(84,84,84,.16)"; h.beginPath(); h.arc(0, 0, r, 0, 6.284); h.fill(); }); }
    for (let i = 0; i < 1500; i++) { const r = .55 + 1.15 * R() * R(), ang = R() * 3, v = R() < .52 ? 62 + 40 * R() : 165 + 60 * R(); partout(g, R() * N, R() * N, 4, h => { h.rotate(ang); h.scale(1.35, 1); h.fillStyle = `rgb(${v},${v},${v})`; h.beginPath(); h.arc(0, 0, r, 0, 6.284); h.fill(); }); } });
  const herbe = couche(g => {   // des hachures : quelques traits fins côte à côte, rassemblés par endroits
    const lieux = []; for (let i = 0; i < 13; i++) lieux.push([R() * N, R() * N, 40 + 50 * R()]);
    for (let i = 0; i < 330; i++) { const l = i < 230 ? lieux[i % 13] : null, a0 = R() * 6.284, d0 = l ? l[2] * Math.sqrt(R()) : 0, X = l ? l[0] + d0 * Math.cos(a0) : R() * N, Y = l ? l[1] + d0 * Math.sin(a0) : R() * N;
      const dir = .5 + (R() - .5) * 2.2, n = 2 + Math.floor(4 * R()), v = R() < .6 ? 74 + 34 * R() : 158 + 46 * R(), pas = 2.6 + 1.6 * R();
      for (let k = 0; k < n; k++) { const s = (k - (n - 1) / 2) * pas, L = 6 + 9 * R(), w = .55 + .5 * R(), f = (R() - .5) * 3, dec = (R() - .5) * 5, a = dir + (R() - .5) * .3;
        partout(g, (X - s * Math.sin(dir) + dec * Math.cos(dir) + 4 * N) % N, (Y + s * Math.cos(dir) + dec * Math.sin(dir) + 4 * N) % N, 18, h => { h.rotate(a); h.fillStyle = `rgb(${v},${v},${v})`; h.beginPath(); h.moveTo(0, -w); h.quadraticCurveTo(L * .5, f - w * .8, L, f * 1.8); h.quadraticCurveTo(L * .5, f + w * .8, 0, w); h.fill(); }); } } });
  for (const [c, S] of [[0, goudron], [1, herbe]]) { let m = 0; for (let i = 0; i < S.length; i += 4) m += S[i]; m = 127.5 - m / (N * N); for (let i = 0; i < S.length; i += 4) D[i / 2 + c] = clamp(Math.round(S[i] + m), 0, 255); }
  const t = new THREE.DataTexture(D, N, N, THREE.RGFormat); t.internalFormat = "RG8"; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = +(PARAMS.get("sol_aniso") || 2); t.needsUpdate = true; CUIT_U.uDetailSol.value = t;
}
window.__lisse = BORDS_LISSES;
