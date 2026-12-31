/* ============ ce que la caméra voit : un seul ordre de dessin par matière ============
   Chaque gros maillage du décor est rangé par carreaux de 32 m. À chaque image, la carte graphique reçoit la liste des carreaux dans le champ
   (WEBGL_multi_draw ; sans l'extension, les mêmes ordres l'un après l'autre). Les cartes des feuillages, elles, sont rangées de la plus proche à la
   plus lointaine : ce qui est caché derrière ne se peint pas. Les listes ne se refont que quand la caméra a un peu bougé.
   Ce que le relief cache n'y est pas : l'atelier l'a calculé, pour chaque bout de route de 8 m (visibilite.py). */
const BLOCS = {trou: 900, liste: [], cartes: [], gl: null, multi: null, vue: null, vueCartes: null, bout: -1};   // bout : d'où l'on regarde, -1 = d'ailleurs que de la route
let BLOC_VU = null;
function brancherBlocs() {
  const gl = BLOCS.gl = renderer.getContext(), multi = BLOCS.multi = gl.getExtension("WEBGL_multi_draw"), un = gl.drawElements;
  gl.drawElements = function (mode, n, type, debut) {
    const b = BLOC_VU; if (!b) return un.call(gl, mode, n, type, debut);
    BLOC_VU = null;
    if (multi) { if (b.n) multi.multiDrawElementsWEBGL(mode, b.nombres, 0, type, b.debuts, 0, b.n); }
    else for (let i = 0; i < b.n; i++) un.call(gl, mode, b.nombres[i], type, b.debuts[i]);
  };
}
/* boules : 7 nombres par carreau (centre, rayon, premier coin, nombre de coins, distance au-delà de laquelle on ne le dessine plus) ; vue : par carreau, un bit par bout de route */
const carreaux = (boules, octets, total, vue) => ({boules, octets, vue, combien: boules.length / 7, nombres: new Int32Array(boules.length / 7), debuts: new Int32Array(boules.length / 7), n: 0, vus: 0, pret: false, ici: {bout: null, n: 0, C: null}, apres: {bout: null, n: 0, C: null},
  tout: {n: 1, vus: total, nombres: new Int32Array([total]), debuts: new Int32Array(1)}});
function voirBloc(r) {   // juste avant le dessin du bloc ; dans une image à part (l'envoi au chargement) : tout
  const b = this.userData.bloc, v = r.getRenderTarget() === null && b.pret ? b : b.tout; BLOC_VU = v;
  r.info.render.triangles -= (b.tout.vus - v.vus) / 3;   // le compteur du moteur croit tout le bloc dessiné
}
const _tronc = new THREE.Frustum(), _pv = new THREE.Matrix4(), _plans = new Float64Array(24);
function plansDe(cam) { _pv.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); _tronc.setFromProjectionMatrix(_pv);
  for (let j = 0; j < 6; j++) { const q = _tronc.planes[j]; _plans[j * 4] = q.normal.x; _plans[j * 4 + 1] = q.normal.y; _plans[j * 4 + 2] = q.normal.z; _plans[j * 4 + 3] = q.constant; } }
function dansLeChamp(x, y, z, r) { for (let j = 0; j < 24; j += 4) if (_plans[j] * x + _plans[j + 1] * y + _plans[j + 2] * z + _plans[j + 3] < -r) return false; return true; }
/* la caméra a-t-elle assez bougé pour refaire la liste ? m mètres, un angle (demi : le cosinus de sa moitié), ou un zoom de 3 % */
function aBouge(R, cam, m, demi) { if (!R) return true; const e = cam.matrixWorld.elements, q = cam.quaternion, dx = e[12] - R.x, dy = e[13] - R.y, dz = e[14] - R.z;
  return !(dx * dx + dy * dy + dz * dz < m * m && Math.abs(q.x * R.qx + q.y * R.qy + q.z * R.qz + q.w * R.qw) > demi && Math.abs(cam.projectionMatrix.elements[0] / R.f - 1) < .03); }
const noterVue = cam => { const e = cam.matrixWorld.elements, q = cam.quaternion; return {x: e[12], y: e[13], z: e[14], qx: q.x, qy: q.y, qz: q.z, qw: q.w, f: cam.projectionMatrix.elements[0]}; };
/* le bout de route d'où la caméra regarde ; -1 quand elle n'est pas derrière le cycliste (le menu, le film de fin) : alors tout ce qui est dans le champ se dessine.
   Les limites (3 m autour de sa place, 3,8 m de haut) sont plus serrées que celles de l'atelier : elle peut encore bouger avant la prochaine liste */
const BOUT = 8, LIGNES_VUE = Math.ceil(Math.ceil(LONG / BOUT) / 8);
function auxYeux(x, y, z) {
  const s = S.s - 4.4 - 3.1 * (CAM.u || 0), a = at(s), h = y - a.y; if (Math.hypot(x - a.x, z - a.z) > 3 || h < 1 || h > 3.8) return -1;
  return Math.floor((((s % LONG) + LONG) % LONG) / BOUT);
}
const decouvert = (vue, i, bout) => bout < 0 || (vue[i * LIGNES_VUE + (bout >> 3)] >> (bout & 7) & 1) === 1;
const loinDe3 = (x, y, z) => Math.sqrt(x * x + y * y + z * z);   // Math.hypot demande de la mémoire à chaque appel : des milliers par liste
/* les carreaux qu'on peut voir d'un bout de route, dans l'ordre du fichier : cherchés une fois tous les 8 m, et d'avance pour le bout suivant (un bloc par image) ; à chaque liste, le petit col en relisait 30 000 (28/12) */
function chercherVus(b, V, bout) { const C = V.C || (V.C = new Uint32Array(b.combien)); let n = 0; for (let c = 0; c < b.combien; c++) if (decouvert(b.vue, c, bout)) C[n++] = c; V.n = n; V.bout = bout; return V; }
function aVoir(b) { const q = BLOCS.bout; if (b.ici.bout === q) return b.ici; if (b.apres.bout !== q) return chercherVus(b, b.ici, q); const v = b.ici; b.ici = b.apres; b.apres = v; return b.ici; }
function preparerVus() { if (BLOCS.bout < 0) return; const q = (BLOCS.bout + 1) % Math.ceil(LONG / BOUT); for (const M of BLOCS.liste) { const b = M.userData.bloc; if (b.apres.bout !== q) { chercherVus(b, b.apres, q); return; } } }
/* les bouquets et les touffes (b.trie) se peignent du plus proche au plus lointain : ce qui est caché derrière ne coûte presque rien. Les carreaux qui se suivent dans le fichier, au même palier de distance, partent en un seul
   ordre : un par un, il y en avait 500 par image au petit col, 900 au pire, et l'écran du vélo n'avait plus de marge pendant un chargement (28/12). SAUT (120 au petit col depuis le 28/12 au soir, col.js ; ?saut=0 : sans) : réunir aussi par-dessus tant de coins qu'on ne
   voit pas (derrière une colline, hors du champ ; jamais un carreau trop loin, il apparaîtrait) : deux fois moins d'ordres encore, mais quelques points changent. 0 : la même image */
let SAUT = +PARAMS.get("saut") || 0; const palier = d => d < 20 ? 0 : d < 80 ? 1 : 2;
/* les couches (outils/couches.py, 29/12) : dans chaque carreau, d'abord les cartes qui se voient de loin, à la fin celles qu'on ne voit que de près ; plus loin que ANNEAUX[r], on s'arrête à la couche r. 7 couches : le Japon ; 13 : le petit col, où chaque carte finit de rapetisser d'elle-même avant qu'on l'arrête (aL, col.js ; ALLONGE : toutes en entier).
   Hors de la route, sous la neige (il y a moins d'herbe devant) et avec ?couches=0 : tout */
const ANNEAUX = {7: [0, 22, 40, 62, 90, 130, 190], 13: [0, 20, 34, 48, 62, 78, 96, 116, 140, 170, 205, 250, 320]}, ALLONGE = {value: 0}; if (PARAMS.get("couches") === "0") BLOCS.toutes = true;
const coucheDe = (d, A) => { let r = A.length - 1; while (d < A[r]) r--; return r; };
function listerTrie(b, x, y, z) {
  const P = b.boules, o = b.octets, L = b.cles || (b.cles = new Float64Array(b.combien)), A = b.suites || (b.suites = new Int32Array(b.combien * 2)), {C, n: m} = aVoir(b), K = BLOCS.toutes || BLOCS.bout < 0 || AMBIANCE.cle === "neige" ? null : b.couches, N = K ? K.length / b.combien : 0, R = ANNEAUX[N]; let n = 0, vus = 0, fin = -1e9, avant = -1;
  for (let j = 0; j < m; j++) { const i = C[j] * 7, d = loinDe3(P[i] - x, P[i + 1] - y, P[i + 2] - z);
    if (d - P[i + 3] > P[i + 6] + 2.1) { fin = -1e9; continue; } if (!dansLeChamp(P[i], P[i + 1], P[i + 2], P[i + 3] + 2.1 + .075 * d)) continue;
    const pres = Math.max(0, d - P[i + 3] * .5), k = palier(pres), a = P[i + 4], q = K ? K[C[j] * N + coucheDe(d, R)] * 3 : P[i + 5]; if (!q) continue;
    if (a - fin <= SAUT && k === avant) { A[2 * n - 1] = a + q - A[2 * n - 2]; if (pres < L[n - 1]) L[n - 1] = pres; } else { A[2 * n] = a; A[2 * n + 1] = q; L[n++] = pres; }
    fin = a + q; avant = k; }
  for (let j = 0; j < n; j++) L[j] = Math.floor(L[j] * 8) * 65536 + j;
  const V = L.subarray(0, n).sort();
  for (let j = 0; j < n; j++) { const r = (V[j] % 65536) * 2; b.debuts[j] = A[r] * o; b.nombres[j] = A[r + 1]; vus += A[r + 1]; }
  b.n = n; b.vus = vus; b.pret = true;
}
/* les carreaux dans le champ, avec la marge de ce que la caméra peut bouger. Deux carreaux vus séparés par un petit carreau caché : un seul ordre */
function listerBloc(b, x, y, z) {
  if (b.trie) { listerTrie(b, x, y, z); return; }
  const P = b.boules, D = b.debuts, N = b.nombres, o = b.octets, {C, n: m} = aVoir(b); let n = 0, fin = -1e9, vus = 0;
  for (let j = 0; j < m; j++) { const i = C[j] * 7, d = loinDe3(P[i] - x, P[i + 1] - y, P[i + 2] - z);
    if (d - P[i + 3] > P[i + 6] + 2.1 || !dansLeChamp(P[i], P[i + 1], P[i + 2], P[i + 3] + 2.1 + .075 * d)) continue;
    const a = P[i + 4], q = P[i + 5];
    if (a - fin <= BLOCS.trou) { vus += a + q - fin; N[n - 1] = a + q - D[n - 1] / o; } else { D[n] = a * o; N[n++] = q; vus += q; }
    fin = a + q; }
  b.n = n; b.vus = vus; b.pret = true;
}
/* C : une carte par feuillage : sa place (x, y, z), son rayon, et où commencent ses coins dans « source » */
function rangerCartes(M, x, y, z) {
  const C = M.userData.cartes, K = C.cles; let n = 0;
  for (let i = 0; i < C.n; i++) { if (!decouvert(C.vue, i, BLOCS.bout)) continue; const d = Math.hypot(C.x[i] - x, C.y[i] - y, C.z[i] - z); if (dansLeChamp(C.x[i], C.y[i], C.z[i], C.r[i] + 3.2 + d * .14)) K[n++] = Math.floor(d * 32) * 65536 + i; }
  const V = K.subarray(0, n).sort(), I = M.geometry.index, D = I.array; let q = 0;
  for (let j = 0; j < n; j++) { const i = V[j] % 65536; for (let a = C.deb[i], b = C.deb[i + 1]; a < b; a++) D[q++] = C.source[a]; }
  M.geometry.setDrawRange(0, q); I.updateRange = {offset: 0, count: q}; I.needsUpdate = true;
}
function majBlocs(cam) {   // jamais les deux à la même image, sauf quand la caméra a sauté ailleurs (le départ, le film de fin)
  const e = cam.matrixWorld.elements, x = e[12], y = e[13], z = e[14], sol = aBouge(BLOCS.vue, cam, 2, .99966), arbres = aBouge(BLOCS.vueCartes, cam, 2.4, .99939);   // 3° ; 4°
  if (!sol && !arbres) { preparerVus(); return; } plansDe(cam); BLOCS.bout = auxYeux(x, y, z); ALLONGE.value = BLOCS.toutes || BLOCS.bout < 0 || AMBIANCE.cle === "neige" ? 1e4 : 0;
  if (sol) { BLOCS.vue = noterVue(cam); for (const M of BLOCS.liste) listerBloc(M.userData.bloc, x, y, z); }
  if (arbres && (!sol || aBouge(BLOCS.vueCartes, cam, 3, .99878))) { BLOCS.vueCartes = noterVue(cam); for (const M of BLOCS.cartes) rangerCartes(M, x, y, z); }   // 5,7°
}
