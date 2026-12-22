/* ============ le monde immobile : le même monde, moins de travail à chaque image (1/12, la fluidité sur l'écran du vélo) ============ */
// Une fois le monde construit, chaque maillage qui ne bougera plus (le sol, les rives, la piste, le décor, la forêt, l'eau, les ponts, les tunnels) :
// 1. garde ses triangles exacts mais ne porte plus qu'une fois chaque coin identique en tout (même place, même normale, même couleur, même matière… :
//    un index). La carte graphique calculait chaque coin de chaque triangle, même là où six triangles se touchent au même point. Sur l'écran du
//    vélo, le circuit du jour passe de 3,1 à 1,1 million de sommets : 34 → 44 images/s au départ (mesuré, carte graphique à 99 %).
// 2. ne fait plus recalculer sa place à chaque image (matrixAutoUpdate) : il est à sa place pour toujours (3 ms de processeur par image sur le vélo).
// Rien ne change à l'image : mêmes triangles, mêmes valeurs à chaque coin, même place (contrôlé : l'empreinte de riviere/outils/mesures.js).
const MONDE_FIXE = /^(terrain|rives|cratere|decor|decor-abri|decor-net|foret|plan|plan-loin|plan-mur|plan-herbe|eau|piste|bande|mer|ponts|tunnels|sol-route)$/;

/* une géométrie « en vrac » (chaque triangle a ses trois coins) → la même avec un index ; null si ça ne vaut pas la peine ou si on ne sait pas */
function partagerSommets(g) {
  const pos = g.attributes.position;
  if (g.index || !pos || Object.keys(g.morphAttributes).length || g.groups.length) return null;
  const noms = Object.keys(g.attributes), A = noms.map(k => g.attributes[k]), n = pos.count;
  if (n < 6 || A.some(a => a.isInterleavedBufferAttribute || !(a.array instanceof Float32Array) || a.count !== n)) return null;
  const T = A.map(a => a.itemSize), na = A.length, r = indexerSommets(A.map(a => a.array), T, n);   // (12/12) le calcul est dans outils.js (le PC le fait d'avance pour le sol livré)
  if (!r) return null;   // presque rien en commun : on laisse tel quel
  const {m, garde, ind} = r, h2 = new THREE.BufferGeometry();
  for (let a = 0; a < na; a++) { const t = T[a], src = A[a].array, dst = new Float32Array(m * t); for (let j = 0; j < m; j++) { const o = garde[j] * t, d = j * t; for (let c = 0; c < t; c++) dst[d + c] = src[o + c]; } h2.setAttribute(noms[a], new THREE.BufferAttribute(dst, t, A[a].normalized)); }
  h2.setIndex(new THREE.BufferAttribute(m < 65536 ? new Uint16Array(ind) : ind, 1));
  if (g.boundingSphere) h2.boundingSphere = g.boundingSphere.clone();
  if (g.boundingBox) h2.boundingBox = g.boundingBox.clone();
  return h2;
}


/* (2/12, phase 1 du plan graphique, lot 2) les positions sur 16 bits. La carte graphique du vélo lit la place de chaque coin de chaque dessin, même
   ceux qui finissent hors de l'écran (sa première passe ne calcule que les places) : en nombres entiers de 2 octets au lieu de 3 nombres de 4, elle
   lit moins de mémoire. MESURÉ SUR LE VÉLO (2/12) : à l'arrêt, au départ du circuit du jour (l'endroit le plus lourd), 23,9 → 20,5 ms par image sans
   plafond (−1,7 ms en moyenne sur 7 endroits) ; mais en roulant, un tour au banc : 42,4 → 42,8 images/s seulement (gardé : image identique à l'œil).
   (Les normales et les couleurs sur 8 ou 16 bits, et l'ordre des triangles : rien, mesuré : elles ne sont lues que pour ce qui se voit.)
   Chaque coordonnée est arrondie sur une grille commune de 1/512 m (2 mm ; l'écart, 1 mm au plus, ne se voit pas : à 2 m de la caméra, un pixel du
   monde fait 3,6 mm) ; la matrice du morceau rend la place (× 1/512, + son origine : des nombres exacts) : deux morceaux voisins arrondissent un coin
   commun exactement pareil, au bit près, donc jamais de fente entre eux. Un morceau de plus de 128 m (65 535 cases) garde ses nombres à virgule.
   Seulement les matériaux qui prennent la place par la matrice du morceau sans en tirer la normale telle quelle (le monde normalise la sienne).
   Écran léger seulement ; ?compact=1 | 0. */
const COMPACT = (() => { const a = null; return a === "1" || a === "0" ? a === "1" : LEGER; })();
const GRILLE = 512;
const sansEchelle = m => m === MAT_MONDE || m === MAT_ABRI || !!(m && m.isShaderMaterial && /modelMatrix \* vec4\(position/.test(m.vertexShader || "") && !/normalMatrix|modelViewMatrix|mat3\(modelMatrix\)/.test(m.vertexShader));
function positions16(g) {
  const P = g.attributes.position;
  if (!P || P.isInterleavedBufferAttribute || !(P.array instanceof Float32Array) || P.itemSize !== 3 || Object.keys(g.morphAttributes).length) return null;
  const A = P.array, n = P.count, lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < n * 3; i += 3) for (let c = 0; c < 3; c++) { const k = Math.round(A[i + c] * GRILLE); if (k < lo[c]) lo[c] = k; if (k > hi[c]) hi[c] = k; }
  if (!(hi[0] - lo[0] <= 65535 && hi[1] - lo[1] <= 65535 && hi[2] - lo[2] <= 65535)) return null;
  const o = lo.map(v => v + 32768), q = new Int16Array(n * 4);   // 4 par coin (8 octets : alignés), le 4e ne sert pas (le shader lit un vec3)
  for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) q[i * 4 + c] = Math.round(A[i * 3 + c] * GRILLE) - o[c];
  const h = new THREE.BufferGeometry();
  for (const k of Object.keys(g.attributes)) h.setAttribute(k, k === "position" ? new THREE.BufferAttribute(q, 4) : g.attributes[k]);
  if (g.index) h.setIndex(g.index); for (const gr of g.groups) h.addGroup(gr.start, gr.count, gr.materialIndex); h.setDrawRange(g.drawRange.start, g.drawRange.count);
  if (!g.boundingSphere) g.computeBoundingSphere(); const S = g.boundingSphere;
  h.boundingSphere = new THREE.Sphere(new THREE.Vector3(S.center.x * GRILLE - o[0], S.center.y * GRILLE - o[1], S.center.z * GRILLE - o[2]), S.radius * GRILLE);   // (pour savoir s'il est dans le champ : dans ses propres unités)
  h.deq = new THREE.Matrix4().makeScale(1 / GRILLE, 1 / GRILLE, 1 / GRILLE).setPosition(o[0] / GRILLE, o[1] / GRILLE, o[2] / GRILLE);
  return h;
}

/* après la construction (jeu.js, batirMonde) ; cede : rendre la main de temps en temps (la barre de chargement avance) */
const IMMOBILE = {avant: 0, apres: 0, mailles: 0, ranges: 0, compactes: 0, octets: 0};
function figerMaille(o, faits, petits) {
  o.updateMatrix(); o.matrixAutoUpdate = false;
  let h = faits.get(o.geometry);
  if (h === undefined) { const n = o.geometry.attributes.position ? o.geometry.attributes.position.count : 0; h = partagerSommets(o.geometry); faits.set(o.geometry, h); IMMOBILE.avant += n; IMMOBILE.apres += h ? h.attributes.position.count : n;
     }
  if (h) { o.geometry = h; IMMOBILE.mailles++; }
  { const c = cuireMaille(o); if (c) { o.geometry = c.g; o.material = c.m; } }   // (8/12) la lumière cuite (cuisson.js), avant les positions sur 16 bits
  if (COMPACT && sansEchelle(o.material)) {   // (lot 2) les positions sur 16 bits
    let p = petits.get(o.geometry);
    if (p === undefined) { p = positions16(o.geometry); petits.set(o.geometry, p); if (p) { IMMOBILE.compactes++; IMMOBILE.octets += p.attributes.position.count * 4; } }
    if (p) { o.geometry = p; o.matrix.multiply(p.deq); o.matrixWorldNeedsUpdate = true; }
  }
}
function figerMailleDifferee(o) {
  // Chaque carreau nouvellement construit possède sa propre géométrie.
  const originale = o.geometry, faits = new Map(), petits = new Map();
  figerMaille(o, faits, petits);
  const anciennes = new Set([originale, ...faits.values()]);
  for (const g of anciennes) if (g && g !== o.geometry) g.dispose();
}
async function mondeImmobile(cede) {
  const L = [], faits = new Map(), petits = new Map(); let tc = performance.now();
  scene.traverse(o => { if (o.isMesh && MONDE_FIXE.test(o.name)) L.push(o); });
  scene.updateMatrix(); scene.matrixAutoUpdate = false;   // la scène elle-même ne bouge jamais : sinon elle forçait chaque enfant à refaire sa place à chaque image
  const anciennes = new Set(L.map(o => o.geometry));
  { const t = performance.now(); await cuissonPreparer(L, cede); minuter("cuisson.preparer", t); tc = performance.now(); }   // (8/12) la grille et les ombres, d'après tout le monde construit
  const tq = performance.now();
  for (const o of L) {
    figerMaille(o, faits, petits);
    if (cede && performance.now() - tc > TRANCHE) { await cede(); tc = performance.now(); }
  }
  minuter("figer", tq);
  CUISSON.ms.sommets = Math.round(performance.now() - tq); cuissonFinir();
  const servent = new Set(); scene.traverse(o => { if (o.geometry) servent.add(o.geometry); });
  for (const g of [...anciennes, ...faits.values(), ...petits.keys()]) if (g && !servent.has(g)) g.dispose();   // celles qui ne sont plus à personne (elles n'étaient pas encore dans la carte graphique, sauf sur un appareil où le monde a déjà été dessiné)
}
