/* ============ Bulle B : le décor fixe en gros blocs (22/12) ============ */
// Le sol du petit col était fait de 280 morceaux, dessinés un par un (jusqu'à 140 à chaque image) ; les 1 361 arbres, eux, étaient dessinés tous
// ensemble, même ceux qui sont derrière nous. Ici, tout ce qui a la même matière ne fait plus qu'un bloc, rangé par carreaux du monde : à chaque
// image, un seul ordre à la carte graphique par bloc, avec la liste des carreaux que la caméra voit. Mêmes triangles, même image.
//   souderSol()         le sol (terrain, plan, plan-herbe), après mondeImmobile et avant l'envoi à la carte graphique (jeu.js)
//   enBloc(maille, …)   un lot tout fait (les arbres, les buissons : col20.js)
// ?blocs=0 : comme avant, pour comparer. ?blocs_m=32 : la taille d'un carreau, en mètres.
const BLOCS = {actif: PARAMS.get("blocs") !== "0", cote: +(PARAMS.get("blocs_m") || 32), trou: 900, liste: [], morceaux: 0, ms: 0, sansCartes: PARAMS.get("cartes") === "0", vue: null, vueCartes: null, velos: []};

const BULLE_B = "Bulle B";   // le nom de cette version, au menu et dans les rapports

/* ---- la fluidité de toute la sortie, par bouts de 50 m : images, retards (plus de 50 ms) et temps de calcul du jeu (hors carte graphique) ---- */
const FLUIDE = {bouts: [], avant: 0, n: 0, lentes: 0};
function mesurerTour(debut) {
  const fin = performance.now(), actif = S.mode && !S.pause && !MENU.ouvert && !FILM.actif && !document.hidden;
  if (actif && FLUIDE.avant) { const k = Math.floor(S.s / 50), b = FLUIDE.bouts[k] || (FLUIDE.bouts[k] = {n: 0, ms: 0, lentes: 0, calcul: 0}), dt = fin - FLUIDE.avant; b.n++; b.ms += dt; b.calcul += fin - debut; FLUIDE.n++; if (dt > 50) { b.lentes++; FLUIDE.lentes++; } }
  FLUIDE.avant = actif ? fin : 0;
}
function rapportFluide() {
  if (!FLUIDE.n) return []; let ms = 0, calcul = 0; FLUIDE.bouts.forEach(b => { ms += b.ms; calcul += b.calcul; });
  return [BULLE_B + (BLOCS.actif ? "" : " (blocs éteints)") + " · toute la sortie : " + (FLUIDE.n / ms * 1000).toFixed(1) + " images/s, " + (FLUIDE.lentes / FLUIDE.n * 100).toFixed(1) + " % en retard (plus de 50 ms), calcul " + (calcul / FLUIDE.n).toFixed(1) + " ms par image · ordres groupés : " + (BLOCS.multi ? "oui" : "non"),
    "fluidité par bout de 50 m (mètre:images/s/retards/calcul en ms) : " + FLUIDE.bouts.map((b, k) => k * 50 + ":" + (b.n / b.ms * 1000).toFixed(1) + "/" + b.lentes + "/" + (b.calcul / b.n).toFixed(1)).filter(Boolean).join(" ")];
}

/* plusieurs ordres de dessin d'un coup (WEBGL_multi_draw) ; sans l'extension, les mêmes ordres l'un après l'autre, sans rien changer entre deux */
let BLOC_VU = null;
function brancherBlocs() {
  if (BLOCS.gl) return;
  const gl = BLOCS.gl = renderer.getContext(), multi = gl.getExtension("WEBGL_multi_draw"), un = gl.drawElements;
  BLOCS.multi = !!multi;
  gl.drawElements = function (mode, n, type, debut) {
    const b = BLOC_VU; if (!b) return un.call(gl, mode, n, type, debut);
    BLOC_VU = null;
    if (multi) { if (b.n) multi.multiDrawElementsWEBGL(mode, b.nombres, 0, type, b.debuts, 0, b.n); }
    else for (let i = 0; i < b.n; i++) un.call(gl, mode, b.nombres[i], type, b.debuts[i]);
  };
}
/* juste avant le dessin du bloc : sa liste d'ordres (faite par majBlocs) ; pendant l'envoi au chargement (toutEnvoyer, dans une image à part) : tout */
function voirBloc(r) {
  const b = this.userData.bloc, v = r.getRenderTarget() === null && b.pret ? b : b.tout; BLOC_VU = v;
  r.info.render.triangles -= (b.tout.nombres[0] - v.vus) / 3;   // le compteur du moteur croit tout le bloc dessiné
}
const _BF = new THREE.Frustum(), _BM = new THREE.Matrix4(), _BP = new Float64Array(24);
/* les six plans du champ de la caméra, à plat */
function plansDe(cam) { _BM.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); _BF.setFromProjectionMatrix(_BM);
  for (let j = 0; j < 6; j++) { const q = _BF.planes[j]; _BP[j * 4] = q.normal.x; _BP[j * 4 + 1] = q.normal.y; _BP[j * 4 + 2] = q.normal.z; _BP[j * 4 + 3] = q.constant; } }
/* cette boule est-elle dans le champ, à la marge près ? */
function dansLeChamp(x, y, z, r) { for (let j = 0; j < 24; j += 4) if (_BP[j] * x + _BP[j + 1] * y + _BP[j + 2] * z + _BP[j + 3] < -r) return false; return true; }
/* la caméra a-t-elle assez bougé pour refaire la liste ? (m mètres, ou un angle dont demi est le cosinus de la moitié, ou un zoom de 3 %) */
function aBouge(R, cam, m, demi) { const e = cam.matrixWorld.elements, q = cam.quaternion, f = cam.projectionMatrix.elements[0], dx = e[12] - R.x, dy = e[13] - R.y, dz = e[14] - R.z;
  if (dx * dx + dy * dy + dz * dz < m * m && Math.abs(q.x * R.qx + q.y * R.qy + q.z * R.qz + q.w * R.qw) > demi && Math.abs(f / R.f - 1) < .03) return false; return true; }
function noterVue(R, cam) { const e = cam.matrixWorld.elements, q = cam.quaternion; R.x = e[12]; R.y = e[13]; R.z = e[14]; R.qx = q.x; R.qy = q.y; R.qz = q.z; R.qw = q.w; R.f = cam.projectionMatrix.elements[0]; }
const repereNeuf = () => ({x: 1e9, y: 0, z: 0, qx: 0, qy: 0, qz: 0, qw: 0, f: 1});
/* les carreaux dans le champ, avec de la marge : la liste sert telle quelle tant que la caméra n'a pas avancé de 2 m ni tourné de 3°. Deux carreaux vus
   séparés par un petit carreau caché : un seul ordre (dessiner quelques triangles hors champ coûte moins qu'un ordre de plus). */
function listerBloc(b, x, y, z) {
  const P = b.boules, D = b.debuts, N = b.nombres, o = b.octets; let n = 0, fin = -1e9, vus = 0;
  for (let i = 0, k = 0; k < b.combien; i += 7, k++) { const dx = P[i] - x, dy = P[i + 1] - y, dz = P[i + 2] - z, d = Math.sqrt(dx * dx + dy * dy + dz * dz);
    if (d - P[i + 3] > P[i + 6] + 2.1 || !dansLeChamp(P[i], P[i + 1], P[i + 2], P[i + 3] + 2.1 + .075 * d)) continue;
    const a = P[i + 4], q = P[i + 5];
    if (a - fin <= BLOCS.trou) { vus += a + q - fin; N[n - 1] = a + q - D[n - 1] / o; } else { D[n] = a * o; N[n++] = q; vus += q; }
    fin = a + q; }
  b.n = n; b.vus = vus; b.pret = true;
}
/* le rang d'un carreau le long d'une courbe qui serpente dans le monde (Morton) : les carreaux voisins se suivent dans le bloc */
function rangCarreau(x, z) { let r = 0; for (let b = 0; b < 12; b++) r += ((x >> b & 1) + 2 * (z >> b & 1)) * 4 ** b; return r; }

/* plusieurs maillages de même matière et de mêmes attributs → un seul, rangé par carreaux ; chaque carreau a ses sommets à lui, d'affilée.
   ecart : l'attribut qui écarte un sommet de sa place face à la caméra (les touffes) : il agrandit la boule du carreau ; portee : au-delà, on ne dessine plus. */
function fondreEnBloc(L, {nom, ecart = null, cote = BLOCS.cote, portee = Infinity} = {}) {
  const G = L.map(o => o.geometry), noms = Object.keys(G[0].attributes), base = [0], v = new THREE.Vector3(); let nt = 0;
  for (const g of G) { base.push(base[base.length - 1] + g.attributes.position.count); nt += (g.index ? g.index.count : g.attributes.position.count) / 3; }
  const ns = base[G.length], W = new Float32Array(ns * 3), qui = new Uint32Array(nt * 3), rang = new Float64Array(nt); let t = 0;
  L.forEach((o, k) => { o.updateWorldMatrix(true, false); const P = G[k].attributes.position, I = G[k].index, b = base[k], n = I ? I.count : P.count;
    for (let i = 0; i < P.count; i++) { v.set(P.getX(i), P.getY(i), P.getZ(i)).applyMatrix4(o.matrixWorld); W[(b + i) * 3] = v.x; W[(b + i) * 3 + 1] = v.y; W[(b + i) * 3 + 2] = v.z; }
    for (let i = 0; i < n; i += 3, t++) { let x = 0, z = 0; for (let c = 0; c < 3; c++) { const s = b + (I ? I.getX(i + c) : i + c); qui[t * 3 + c] = s; x += W[s * 3]; z += W[s * 3 + 2]; }
      rang[t] = rangCarreau(Math.floor(x / 3 / cote) + 2048, Math.floor(z / 3 / cote) + 2048); } });
  const ordre = Array.from({length: nt}, (_, i) => i).sort((a, b) => rang[a] - rang[b] || a - b);   // à l'intérieur d'un carreau : l'ordre d'avant
  const index = new Uint32Array(nt * 3), vieux = new Uint32Array(nt * 3), neuf = new Uint32Array(ns), vu = new Int32Array(ns).fill(-1), plages = []; let m = 0;
  for (let a = 0; a < nt;) { let z = a; const r = rang[ordre[a]], m0 = m, k = plages.length; while (z < nt && rang[ordre[z]] === r) z++;
    for (let j = a; j < z; j++) for (let c = 0; c < 3; c++) { const s = qui[ordre[j] * 3 + c]; if (vu[s] !== k) { vu[s] = k; neuf[s] = m; vieux[m++] = s; } index[j * 3 + c] = neuf[s]; }
    plages.push({debut: a * 3, nombre: (z - a) * 3, m0, m1: m}); a = z; }
  const source = new Uint16Array(ns); for (let k = 0; k < G.length; k++) source.fill(k, base[k], base[k + 1]);
  const g = new THREE.BufferGeometry(), E = new Float32Array(ecart ? m : 0);
  for (const a of noms) { const A0 = G[0].attributes[a], z = a === "position" ? 3 : A0.itemSize, T = a === "position" ? W : new A0.array.constructor(m * z), D = a === "position" ? new Float32Array(m * 3) : T;
    for (let i = 0; i < m; i++) { const s = vieux[i]; if (a === "position") { D[i * 3] = W[s * 3]; D[i * 3 + 1] = W[s * 3 + 1]; D[i * 3 + 2] = W[s * 3 + 2]; continue; }
      const k = source[s], S = G[k].attributes[a].array, d = (s - base[k]) * z; for (let c = 0; c < z; c++) D[i * z + c] = S[d + c]; if (a === ecart) E[i] = Math.hypot(S[d], S[d + 1]); }
    g.setAttribute(a, new THREE.BufferAttribute(D, z, a !== "position" && A0.normalized)); }
  g.setIndex(new THREE.BufferAttribute(m < 65536 ? new Uint16Array(index) : index, 1));
  const P = g.attributes.position.array;
  for (const p of plages) { const B = new THREE.Box3(); for (let i = p.m0; i < p.m1; i++) B.expandByPoint(v.fromArray(P, i * 3)); const c = B.getCenter(new THREE.Vector3()); let r = 0;
    for (let i = p.m0; i < p.m1; i++) r = Math.max(r, c.distanceTo(v.fromArray(P, i * 3)) + (ecart ? E[i] : 0)); p.boule = new THREE.Sphere(c, r + .01); }
  const M = new THREE.Mesh(g, L[0].material); M.name = nom || "bloc"; M.renderOrder = L[0].renderOrder; M.frustumCulled = false; M.matrixAutoUpdate = false; M.onBeforeRender = voirBloc;
  const boules = new Float64Array(plages.length * 7); plages.forEach((p, i) => boules.set([p.boule.center.x, p.boule.center.y, p.boule.center.z, p.boule.radius, p.debut, p.nombre, portee], i * 7));
  M.userData.bloc = {boules, combien: plages.length, nombres: new Int32Array(plages.length), debuts: new Int32Array(plages.length), octets: m < 65536 ? 2 : 4, n: 0, vus: 0, pret: false, tout: {n: 1, vus: nt * 3, nombres: new Int32Array([nt * 3]), debuts: new Int32Array(1)}};
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5); BLOCS.liste.push(M); BLOCS.morceaux += L.length;
  return M;
}
const memesAttributs = o => { const A = o.geometry.attributes; return Object.keys(A).sort().map(n => n + A[n].itemSize + A[n].array.constructor.name + A[n].normalized).join(); };

/* le sol du petit col : un bloc par matière et par rang de dessin. La « piste » (le ruban d'avant les routes dessinées) est entièrement
   sous la route, aucun de ses points ne se voit (contrôlé sur 98 endroits du tour) : elle s'en va. */
function souderSol() {
  if (typeof detailSol === "function") detailSol();
  if (!BLOCS.actif || !col20Actif()) return;
  brancherBlocs(); const t0 = performance.now(), par = new Map(), jeter = [];
  while (SOL_EN_ATTENTE.length) SOL_EN_ATTENTE.pop().construire(true);   // les derniers carreaux du sol, prévus pour après le départ (six ici) : ils entrent dans les blocs
  scene.traverse(o => { if (!o.isMesh) return; if (o.name === "piste") { jeter.push(o); return; }
    if (!/^(terrain|plan|plan-herbe|touffes)$/.test(o.name) || o.geometry.isInstancedBufferGeometry) return; const loin = LOIN.find(q => q.m === o); if ((o.name === "touffes") !== !!loin || (loin && loin.min > 0)) return;
    const k = o.name + o.material.uuid + memesAttributs(o) + (loin ? loin.max : ""); if (!par.has(k)) par.set(k, []); par.get(k).push(o); });
  for (const L of par.values()) { if (L.length < 2) continue;
    const loin = LOIN.find(q => q.m === L[0]), M = fondreEnBloc(L, loin ? {nom: L[0].name, ecart: "aS", cote: 64, portee: loin.max} : {nom: L[0].name});
    if (loin) for (let i = LOIN.length - 1; i >= 0; i--) if (L.includes(LOIN[i].m)) LOIN.splice(i, 1);
    if (!M.renderOrder && ORDRE_SOL) M.renderOrder = ORDRE_SOL[M.name] || 0;
    scene.add(M); M.updateMatrixWorld(true); jeter.push(...L); if (M.name === "plan" && !M.geometry.attributes.aBord) lisserRoute(M); if (M.name === "plan-herbe") lisserCretes(M); }   // pas le terrain : ses crêtes ne changent aucun point de l'image (24 endroits comparés, 22/12)
  for (const o of jeter) { o.parent.remove(o); o.geometry.dispose(); }
  BLOCS.ms += performance.now() - t0;
}
/* un lot déjà d'un seul tenant (les arbres, les buissons) : ses coins identiques partagés, rangé par carreaux */
function enBloc(m, options) {
  if (!BLOCS.actif) return m;
  if (m.geometry.attributes.pigment && !m.geometry.index) { lisserAretes(m.geometry); poserTraits(); }
  brancherBlocs(); const t0 = performance.now(), h = m.geometry.index ? null : partagerSommets(m.geometry); if (h) m.geometry = h;
  const M = fondreEnBloc([m], options); BLOCS.ms += performance.now() - t0; return M;
}
/* ---- les feuillages : des cartes (une image sur un rectangle tourné vers la caméra) ---- */
// Deux gâchis, surtout dans la sapinière : la moitié d'un rectangle est transparente, mais chacun de ses points passe par le calcul ; et une carte
// cachée derrière une autre est peinte quand même si elle passe avant elle. Chaque carte est donc découpée au plus près de son dessin (un contour
// de 8 côtés au plus, le même pour toutes les cartes de la même image), et les cartes en vue sont rangées de la plus proche à la plus lointaine.
// Le rangement ne se refait que tous les 3 m, ou dès que la caméra a tourné de 5° (majBlocs, avant chaque dessin) ; il garde une marge pour cela.
/* le contour convexe de ce qui est opaque dans un rectangle de l'image, en parts de carte (0 à 1 ; y vers le haut) */
function contourCarte(px, larg, x0, x1, bas, haut) {
  const pas = haut < bas ? -1 : 1, W = x1 - x0, H = Math.abs(haut - bas), m = .012, P = [];
  for (let j = 0; j < H; j++) { const y = (bas + (pas < 0 ? -1 - j : j)) * larg; let a = -1, z = -1; for (let x = x0; x < x1; x++) if (px[(y + x) * 4 + 3] > 60) { if (a < 0) a = x; z = x; }
    if (a >= 0) for (const X of [(a - x0) / W - m, (z + 1 - x0) / W + m]) for (const Y of [j / H - m, (j + 1) / H + m]) P.push([clamp(X, 0, 1), clamp(Y, 0, 1)]); }
  if (P.length < 3) return [[0, 0], [1, 0], [1, 1], [0, 1]];
  P.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const croix = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), demi = L => { const h = []; for (const p of L) { while (h.length > 1 && croix(h[h.length - 2], h[h.length - 1], p) <= 1e-9) h.pop(); h.push(p); } h.pop(); return h; };
  const h = [...demi(P), ...demi(P.slice().reverse())];
  while (h.length > 8) { let mieux = null;   // on supprime le côté qui coûte le moins : ses deux voisins se prolongent jusqu'à se rejoindre (le contour ne fait que grandir)
    for (let i = 0; i < h.length; i++) { const n = h.length, a = h[(i + n - 1) % n], b = h[i], c = h[(i + 1) % n], d = h[(i + 2) % n], ux = b[0] - a[0], uy = b[1] - a[1], vx = c[0] - d[0], vy = c[1] - d[1], k = ux * vy - uy * vx; if (Math.abs(k) < 1e-9) continue;
      const t = ((d[0] - a[0]) * vy - (d[1] - a[1]) * vx) / k, q = [a[0] + ux * t, a[1] + uy * t], aire = Math.abs(croix(b, q, c)) / 2; if (t < 1 || q[0] < 0 || q[0] > 1 || q[1] < 0 || q[1] > 1) continue; if (!mieux || aire < mieux.aire) mieux = {aire, i, q}; }
    if (!mieux) break; const j = (mieux.i + 1) % h.length; h[mieux.i] = mieux.q; h.splice(j, 1); }
  return h;
}
/* m : six coins par carte (0,0) (1,0) (0,1) (0,1) (1,0) (1,1), chacun à la place de la carte, écarté par « offset » ; image : le canevas de la planche */
function feuillage(m, image) {
  if (!BLOCS.actif || BLOCS.sansCartes) return m;
  const t0 = performance.now(), A = m.geometry.attributes, n = A.position.count / 6, L = image.width, px = image.getContext("2d").getImageData(0, 0, L, image.height).data, formes = new Map();
  const p = A.position.array, o = A.offset.array, u = A.uv.array, C = {n, x: new Float32Array(n), y: new Float32Array(n), z: new Float32Array(n), r: new Float32Array(n), deb: new Uint32Array(n + 1), aire: 0};
  const autres = Object.keys(A).filter(a => !/^(position|offset|uv)$/.test(a)), S = {position: [], offset: [], uv: []}; for (const a of autres) S[a] = []; const I = []; let k = 0;
  for (let i = 0; i < n; i++) { const a = i * 12, U0 = u[a], V0 = u[a + 1], UX = u[a + 2] - U0, VY = u[a + 5] - V0, cle = U0.toFixed(5) + "," + V0.toFixed(5);
    if (!formes.has(cle)) { const f = contourCarte(px, L, Math.round(U0 * L), Math.round((U0 + UX) * L), Math.round((1 - V0) * image.height), Math.round((1 - V0 - VY) * image.height)); f.aire = Math.abs(f.reduce((s, q, j) => { const w = f[(j + 1) % f.length]; return s + q[0] * w[1] - q[1] * w[0]; }, 0)) / 2; formes.set(cle, f); }
    const f = formes.get(cle), ox = o[a], oy = o[a + 1], xx = o[a + 2] - ox, xy = o[a + 3] - oy, yx = o[a + 4] - ox, yy = o[a + 5] - oy; let r = 0; C.aire += f.aire; C.deb[i] = I.length;
    for (const [X, Y] of f) { const dx = ox + X * xx + Y * yx, dy = oy + X * xy + Y * yy; r = Math.max(r, Math.hypot(dx, dy)); S.position.push(p[i * 18], p[i * 18 + 1], p[i * 18 + 2]); S.offset.push(dx, dy); S.uv.push(U0 + X * UX, V0 + Y * VY); for (const b of autres) { const z = A[b].itemSize; for (let c = 0; c < z; c++) S[b].push(A[b].array[i * 6 * z + c]); } }
    for (let j = 1; j < f.length - 1; j++) I.push(k, k + j, k + j + 1); k += f.length; C.x[i] = p[i * 18]; C.y[i] = p[i * 18 + 1]; C.z[i] = p[i * 18 + 2]; C.r[i] = r; }
  C.deb[n] = I.length; C.aire /= n; C.source = k < 65536 ? new Uint16Array(I) : new Uint32Array(I); C.cles = new Float64Array(n);
  const g = new THREE.BufferGeometry(); for (const a in S) g.setAttribute(a, new THREE.Float32BufferAttribute(S[a], A[a].itemSize));
  g.setIndex(new THREE.BufferAttribute(C.source.slice(), 1)); g.index.usage = THREE.DynamicDrawUsage; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5);
  const M = new THREE.Mesh(g, m.material); M.name = m.name; M.frustumCulled = false; M.matrixAutoUpdate = false; M.userData.cartes = C; m.geometry.dispose(); (BLOCS.cartes = BLOCS.cartes || []).push(M); lisserFeuilles(M); BLOCS.ms += performance.now() - t0; return M;
}
function rangerCartes(M, x, y, z) {
  const C = M.userData.cartes, K = C.cles; let n = 0;
  for (let i = 0; i < C.n; i++) { const X = C.x[i], Y = C.y[i], Z = C.z[i], dx = X - x, dy = Y - y, dz = Z - z, d = Math.sqrt(dx * dx + dy * dy + dz * dz); if (dansLeChamp(X, Y, Z, C.r[i] + 3.2 + d * .14)) K[n++] = Math.floor(d * 32) * 65536 + i; }
  const V = K.subarray(0, n).sort(), D = M.geometry.index.array, S = C.source, deb = C.deb; let q = 0;
  for (let j = 0; j < n; j++) { const i = V[j] % 65536; for (let a = deb[i], b = deb[i + 1]; a < b; a++) D[q++] = S[a]; }
  M.geometry.setDrawRange(0, q); M.geometry.index.updateRange = {offset: 0, count: q}; M.geometry.index.needsUpdate = true;
}
/* avant chaque dessin (dessiner, rendu.js) : ce que la caméra voit. Les carreaux et les cartes ne sont pas refaits à la même image, sauf quand la caméra
   a sauté ailleurs (le départ, le film de fin) : tout, tout de suite. */
function majBlocs(cam) {
  if (!BLOCS.actif || !BLOCS.gl) return; cam.updateMatrixWorld(); majVelos();
  const e = cam.matrixWorld.elements, x = e[12], y = e[13], z = e[14], sol = aBouge(BLOCS.vue, cam, 2, .99966), arbres = BLOCS.cartes && aBouge(BLOCS.vueCartes, cam, 2.4, .99939);   // 3° ; 4°
  if (!sol && !arbres) return; plansDe(cam);
  if (sol) { noterVue(BLOCS.vue, cam); for (const M of BLOCS.liste) listerBloc(M.userData.bloc, x, y, z); }
  if (arbres && (!sol || aBouge(BLOCS.vueCartes, cam, 3, .99878))) { noterVue(BLOCS.vueCartes, cam); for (const M of BLOCS.cartes) rangerCartes(M, x, y, z); }   // 5,7°
}
/* les places des objets, juste avant le dessin : comme three.js, moins ce qui est caché (le fantôme, l'ami, l'ancien vélo : des centaines d'os recalculés
   à chaque image pour rien) et le coureur, dont la pose vient d'être faite (figurine.js : COUREUR.aJour) */
function majPlaces() {
  const L = scene.children; for (let i = 0; i < L.length; i++) { const o = L[i]; if (!o.visible) continue; if (o === COUREUR.g && COUREUR.aJour) { COUREUR.aJour = false; continue; } o.updateMatrixWorld(); }
}

/* ---- le coureur et son vélo : les mêmes triangles, bien moins de coins à calculer ---- */
// Chaque triangle du vélo portait ses trois coins à lui (35 000 par vélo, autant pour le trait noir qui le cerne) ; ceux qui sont identiques pour le
// matériau ne sont plus calculés qu'une fois. Ce que le matériau du coureur ne lit pas (motif, matière) ne compte plus comme une différence.
// Deux coins à moins d'un centième de millimètre et d'un dixième de degré l'un de l'autre n'en font qu'un.
const SERRES = new WeakMap();
function resserrer(g, noms) {
  let R = SERRES.get(g); if (!R) SERRES.set(g, R = new Map()); const cle = noms.join(); if (R.has(cle)) return R.get(cle);
  const A = noms.map(n => g.attributes[n]), n = g.attributes.position.count; let h = null;
  if (A.every(a => a && !a.isInterleavedBufferAttribute && a.array.length === n * a.itemSize)) {
    const fin = {position: 1e5, normal: 512, nLisse: 512}, F = A.map((a, k) => fin[noms[k]] ? Float32Array.from(a.array, v => Math.round(v * fin[noms[k]]) + 0) : a.array instanceof Float32Array ? a.array : Float32Array.from(a.array)), T = A.map(a => a.itemSize), r = indexerSommets(F, T, n);
    if (r) { h = new THREE.BufferGeometry(); const I = g.index ? g.index.array : null, ind = I ? r.ind.constructor.from(I, v => r.ind[v]) : r.ind;
      noms.forEach((nom, k) => { const t = T[k], S = A[k].array, D = new S.constructor(r.m * t); for (let j = 0; j < r.m; j++) for (let c = 0; c < t; c++) D[j * t + c] = S[r.garde[j] * t + c]; h.setAttribute(nom, new THREE.BufferAttribute(D, t, A[k].normalized)); });
      h.setIndex(new THREE.BufferAttribute(r.m < 65536 ? new Uint16Array(ind) : ind, 1)); if (g.boundingSphere) h.boundingSphere = g.boundingSphere.clone(); BLOCS.coins = (BLOCS.coins || 0) + n - r.m; } }
  R.set(cle, h); return h;
}
function resserrerCoureur(groupe) {   // à la fin de preparerCel (cuisson.js) : les traits et les coutures sont déjà posés
  if (!BLOCS.actif || PARAMS.get("coins") === "0" || !COUREUR_CUIT) return;
  const t0 = performance.now(), poser = (o, g) => { if (g) o.geometry = g; };
  groupe.traverse(o => { if (!o.isMesh || !o.geometry) return; const A = o.geometry.attributes;
    if (o.userData.trait) { if (o.name === "trait" && !o.isSkinnedMesh && A.nLisse) poser(o, resserrer(o.geometry, ["position", "nLisse"])); return; }
    if (o.isSkinnedMesh) { if (o.name === "figurine" && A.nLisse) o.userData.serre = ["position", "color", "skinIndex", "skinWeight", "nLisse"].concat(A.flotte ? ["flotte"] : []); return; }
    if (o.name === "chaine" || o.userData.voile || o.userData.base || !A.nLisse || o.material !== COUREUR_CUIT.rigide) return;   // la chaîne bouge ses coins elle-même
    o.userData.serre = ["position", "normal", "color"]; });
  groupe.traverse(o => { if (o.isMesh && o.userData.serre) { poser(o, resserrer(o.geometry, o.userData.serre)); delete o.userData.serre; } });   // après les traits, qui partent de la géométrie d'origine
  BLOCS.msCoureur = Math.round(performance.now() - t0);
}

/* ---- le vélo en deux dessins (sa matière, son trait) au lieu de vingt-trois ---- */
// Chaque pièce rigide (roues, pédales, guidon, cadre…) reste dans l'arbre du coureur, qui la tourne et la cache comme avant, mais ne se dessine plus
// elle-même : ses triangles sont dans un maillage commun, chaque coin sait de quelle pièce il est, et le calcul reçoit la place de toutes les pièces.
// Le fantôme (copié avant) et le menu gardent leurs pièces.
const _ZERO = new THREE.Matrix4().set(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0), RIEN_DU_TOUT = new THREE.MeshBasicMaterial({visible: false});
function fondrePieces(L, noms, nom) {
  const G = L.map(o => o.geometry), ns = G.reduce((s, g) => s + g.attributes.position.count, 0), g = new THREE.BufferGeometry(), os = new Float32Array(ns), I = [];
  for (const a of noms) { const t = G[0].attributes[a].itemSize, D = new Float32Array(ns * t); let d = 0; for (const h of G) { D.set(h.attributes[a].array.subarray(0, h.attributes.position.count * t), d); d += h.attributes.position.count * t; } g.setAttribute(a, new THREE.BufferAttribute(D, t)); }
  let d = 0; G.forEach((h, k) => { const n = h.attributes.position.count, J = h.index; os.fill(k, d, d + n); for (let i = 0; i < (J ? J.count : n); i++) I.push(d + (J ? J.getX(i) : i)); d += n; });
  g.setAttribute("aOs", new THREE.BufferAttribute(os, 1)); g.setIndex(I); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5);
  const m = L[0].material; if (PARAMS.get("etal_px") !== "0") etalGAMateriau(m);   // l'ami, une nouvelle tenue : après le chargement, plus personne ne le fait
  const places = L.map(() => _ZERO), M = new THREE.Mesh(g, new THREE.ShaderMaterial({vertexColors: m.vertexColors, side: m.side, extensions: m.extensions, uniforms: Object.assign({}, m.uniforms, {uPlaces: {value: places}}), fragmentShader: m.fragmentShader,
    vertexShader: `attribute float aOs; uniform mat4 uPlaces[${L.length}];\n` + m.vertexShader.replace(/void\s+main(0?)\s*\(\s*\)\s*\{/, "void main$1() { mat4 mP = uPlaces[int(aOs + .5)];").replace(/\bmodelMatrix\b/g, "mP").replace(/\bmodelViewMatrix\b/g, "(viewMatrix * mP)").replace(/\bnormalMatrix\b/g, "mat3(viewMatrix * mP)")}));
  M.name = nom; M.frustumCulled = false; M.matrixAutoUpdate = false; M.layers.mask = L[0].layers.mask; M.userData.trait = nom === "velo-trait"; M.onBeforeRender = () => { M.material.uniformsNeedUpdate = true; };
  for (const o of L) o.material = RIEN_DU_TOUT; return {M, L, places};
}
function veloEnUn(e, actuel) {
  if (!BLOCS.actif || PARAMS.get("velo_un") === "0" || !COUREUR_CUIT || NET.actif) return;
  const pieces = [], traits = []; e.groupe.traverse(o => { if (!o.isMesh || o.isSkinnedMesh) return; if (o.userData.trait) { if (o.name === "trait" && o.geometry.attributes.nLisse) traits.push(o); } else if (o.material === COUREUR_CUIT.rigide && o.name !== "chaine") pieces.push(o); });
  brancherBlocs(); const lots = []; if (pieces.length > 1) lots.push(fondrePieces(pieces, ["position", "normal", "color"], "velo-pieces")); if (traits.length > 1) lots.push(fondrePieces(traits, ["position", "nLisse"], "velo-trait"));
  for (const l of lots) { scene.add(l.M); l.M.updateMatrixWorld(true); } BLOCS.velos.push({e, actuel, lots, lisses: lisserCoureur(e, lots)});
  if (CIEL_APRES) stencilCiel();   // sans cette marque, le ciel (peint en dernier) recouvre le vélo
}
function majVelos() {
  for (let k = BLOCS.velos.length - 1; k >= 0; k--) { const V = BLOCS.velos[k], G = V.e.groupe;
    if (!V.actuel()) { for (const l of V.lisses) l.M.material.dispose(); for (const l of V.lots) { scene.remove(l.M); l.M.geometry.dispose(); l.M.material.dispose(); } BLOCS.velos.splice(k, 1); continue; }   // le vestiaire a refait ce coureur
    let vu = true; for (let p = G; p && vu; p = p.parent) vu = p.visible;
    for (const l of V.lots) { l.M.visible = vu; if (vu) for (let i = 0; i < l.L.length; i++) { let ok = true; for (let p = l.L[i]; p !== G && ok; p = p.parent) ok = p.visible; l.places[i] = ok ? l.L[i].matrixWorld : _ZERO; } } }
}
BLOCS.vue = repereNeuf(); BLOCS.vueCartes = repereNeuf();
window.__blocs = BLOCS;
