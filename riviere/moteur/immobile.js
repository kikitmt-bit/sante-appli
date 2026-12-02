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
  const B = A.map(a => new Uint32Array(a.array.buffer, a.array.byteOffset, n * a.itemSize)), T = A.map(a => a.itemSize), na = A.length;   // les nombres comparés au bit près
  let taille = 1024; while (taille < n * 2) taille *= 2;
  const table = new Int32Array(taille).fill(-1), masque = taille - 1, garde = new Int32Array(n), ind = new Uint32Array(n);
  let m = 0;
  for (let i = 0; i < n; i++) {
    let h = 2166136261;
    for (let a = 0; a < na; a++) { const x = B[a], t = T[a], o = i * t; for (let c = 0; c < t; c++) h = Math.imul(h ^ x[o + c], 16777619); }
    let p = (h ^ (h >>> 16)) & masque;
    for (;;) {
      const j = table[p];
      if (j < 0) { table[p] = m; garde[m] = i; ind[i] = m; m++; break; }
      const r = garde[j]; let pareil = true;
      for (let a = 0; a < na && pareil; a++) { const x = B[a], t = T[a], ro = r * t, io = i * t; for (let c = 0; c < t; c++) if (x[ro + c] !== x[io + c]) { pareil = false; break; } }
      if (pareil) { ind[i] = j; break; }
      p = (p + 1) & masque;
    }
  }
  if (m > n * .9) return null;   // presque rien en commun : on laisse tel quel
  const h2 = new THREE.BufferGeometry();
  for (let a = 0; a < na; a++) { const t = T[a], src = A[a].array, dst = new Float32Array(m * t); for (let j = 0; j < m; j++) { const o = garde[j] * t, d = j * t; for (let c = 0; c < t; c++) dst[d + c] = src[o + c]; } h2.setAttribute(noms[a], new THREE.BufferAttribute(dst, t, A[a].normalized)); }
  h2.setIndex(new THREE.BufferAttribute(m < 65536 ? new Uint16Array(ind) : ind, 1));
  if (g.boundingSphere) h2.boundingSphere = g.boundingSphere.clone();
  if (g.boundingBox) h2.boundingBox = g.boundingBox.clone();
  return h2;
}

/* (2/12, phase 1 du plan graphique, lot 1) les triangles rangés pour la mémoire de sommets de la carte graphique. Elle garde les derniers coins
   calculés (une petite file) : un triangle dont les coins viennent d'être calculés ne lui coûte presque rien. Le monde sortait dans l'ordre de sa
   construction (une rangée du sol entière, puis la suivante : chaque coin était recalculé deux fois). Méthode « Tipsify » (Sander, Nehab, Barczak
   2007 ; celle de optimizeVertexCacheFifo de meshoptimizer) : on tourne autour d'un coin pour sortir tous ses triangles, puis on passe au coin
   voisin qui est encore dans la file. Puis les sommets renumérotés dans l'ordre où ils servent (optimizeVertexFetch) : la carte graphique les lit
   d'affilée. Mêmes triangles, chacun avec ses coins dans le même ordre (même sens) : seul l'ordre change ; image identique (comparé sur le PC, caméra figée).
   MESURÉ SUR LE VÉLO (2/12) : AUCUN GAIN (au départ 41,8 → 41,9 images/s sans plafond, ailleurs 47,5 → 47,6, en alternance dans la même page), alors que la
   file simulée de 16 coins recalcule 13 % de coins en moins (1,27 → 1,11 par triangle). La Mali-G52 du vélo calcule donc chaque coin distinct d'un dessin
   une fois, quel que soit l'ordre (ce qui compte : le nombre de coins distincts, d'où le gain du partage). Éteint : 1,9 s de chargement pour rien.
   ?ordre=1 le rallume (pour une autre carte graphique). */
const ORDRE = typeof PARAMS !== "undefined" && PARAMS.get("ordre") === "1";
const ORDRE_FILE = 16;   // la taille de file visée (celle de meshoptimizer ; plus grand, on perd sur une petite file, plus petit on perd peu ailleurs)
function rangerTriangles(I, n, k = ORDRE_FILE) {
  const nt = I.length / 3, deb = new Uint32Array(n + 1);   // les triangles de chaque coin (liste à plat)
  for (let i = 0; i < I.length; i++) deb[I[i] + 1]++;
  for (let v = 0; v < n; v++) deb[v + 1] += deb[v];
  const adj = new Uint32Array(I.length), rempli = deb.slice(0, n), vivants = new Uint32Array(n);
  for (let t = 0; t < nt; t++) for (let c = 0; c < 3; c++) { const v = I[t * 3 + c]; adj[rempli[v]++] = t; vivants[v]++; }
  const temps = new Int32Array(n).fill(-1e9), sorti = new Uint8Array(nt), pile = new Uint32Array(I.length), cand = new Uint32Array(I.length);
  const O = new (I.constructor)(I.length);
  let o = 0, s = 0, np = 0, curseur = 0, f = 0;
  while (f >= 0) {
    let nc = 0;
    for (let a = deb[f]; a < deb[f + 1]; a++) { const t = adj[a]; if (sorti[t]) continue; sorti[t] = 1;
      for (let c = 0; c < 3; c++) { const v = I[t * 3 + c]; O[o++] = v; pile[np++] = v; cand[nc++] = v; vivants[v]--; if (s - temps[v] > k) temps[v] = s++; } }
    let suivant = -1, mieux = -1;   // le coin suivant : celui qui a encore des triangles et restera dans la file le temps de les sortir (le plus ancien d'entre eux)
    for (let i = 0; i < nc; i++) { const v = cand[i]; if (!vivants[v]) continue; const p = s - temps[v] + 2 * vivants[v] <= k ? s - temps[v] : 0; if (p > mieux) { mieux = p; suivant = v; } }
    if (suivant < 0) {   // une impasse : le dernier coin sorti qui a encore des triangles, sinon le prochain dans l'ordre
      while (np > 0) { const v = pile[--np]; if (vivants[v]) { suivant = v; break; } }
      if (suivant < 0) { while (curseur < n && !vivants[curseur]) curseur++; suivant = curseur < n ? curseur : -1; } }
    f = suivant;
  }
  return O;
}
/* une géométrie indexée → la même, triangles rangés puis sommets dans l'ordre où ils servent (attributs Float32Array seulement) */
function rangerGeometrie(g) {
  const I = g.index.array, n = g.attributes.position.count, O = rangerTriangles(I, n), neuf = new Int32Array(n).fill(-1), vieux = new Uint32Array(n);
  let m = 0; for (let i = 0; i < O.length; i++) { const v = O[i]; if (neuf[v] < 0) { neuf[v] = m; vieux[m++] = v; } O[i] = neuf[v]; }
  for (const nom of Object.keys(g.attributes)) { const A = g.attributes[nom], t = A.itemSize, src = A.array, dst = new src.constructor(m * t);
    for (let j = 0; j < m; j++) { const a = vieux[j] * t, b = j * t; for (let c = 0; c < t; c++) dst[b + c] = src[a + c]; }
    g.setAttribute(nom, new THREE.BufferAttribute(dst, t, A.normalized)); }
  g.setIndex(new THREE.BufferAttribute(O, 1));
  return g;
}

/* après la construction (jeu.js, batirMonde) ; cede : rendre la main de temps en temps (la barre de chargement avance) */
const IMMOBILE = {avant: 0, apres: 0, mailles: 0, ranges: 0};
async function mondeImmobile(cede) {
  const L = [], faits = new Map(); let tc = performance.now();
  scene.traverse(o => { if (o.isMesh && MONDE_FIXE.test(o.name)) L.push(o); });
  scene.updateMatrix(); scene.matrixAutoUpdate = false;   // la scène elle-même ne bouge jamais : sinon elle forçait chaque enfant à refaire sa place à chaque image
  for (const o of L) {
    o.updateMatrix(); o.matrixAutoUpdate = false;
    let h = faits.get(o.geometry);
    if (h === undefined) { const n = o.geometry.attributes.position ? o.geometry.attributes.position.count : 0; h = partagerSommets(o.geometry); faits.set(o.geometry, h); IMMOBILE.avant += n; IMMOBILE.apres += h ? h.attributes.position.count : n;
      if (h && ORDRE && h.index.count >= 300) { const t = performance.now(); rangerGeometrie(h); IMMOBILE.ranges++; IMMOBILE.ms = (IMMOBILE.ms || 0) + performance.now() - t; } }
    if (h) { o.geometry = h; IMMOBILE.mailles++; }
    if (cede && performance.now() - tc > TRANCHE) { await cede(); tc = performance.now(); }
  }
  for (const [g, h] of faits) if (h) g.dispose();   // l'ancienne n'est plus à personne (elle n'était pas encore dans la carte graphique, sauf sur un appareil où le monde a déjà été dessiné)
}
