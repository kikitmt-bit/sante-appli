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

/* après la construction (jeu.js, batirMonde) ; cede : rendre la main de temps en temps (la barre de chargement avance) */
const IMMOBILE = {avant: 0, apres: 0, mailles: 0};
async function mondeImmobile(cede) {
  const L = [], faits = new Map(); let tc = performance.now();
  scene.traverse(o => { if (o.isMesh && MONDE_FIXE.test(o.name)) L.push(o); });
  scene.updateMatrix(); scene.matrixAutoUpdate = false;   // la scène elle-même ne bouge jamais : sinon elle forçait chaque enfant à refaire sa place à chaque image
  for (const o of L) {
    o.updateMatrix(); o.matrixAutoUpdate = false;
    let h = faits.get(o.geometry);
    if (h === undefined) { const n = o.geometry.attributes.position ? o.geometry.attributes.position.count : 0; h = partagerSommets(o.geometry); faits.set(o.geometry, h); IMMOBILE.avant += n; IMMOBILE.apres += h ? h.attributes.position.count : n; }
    if (h) { o.geometry = h; IMMOBILE.mailles++; }
    if (cede && performance.now() - tc > TRANCHE) { await cede(); tc = performance.now(); }
  }
  for (const [g, h] of faits) if (h) g.dispose();   // l'ancienne n'est plus à personne (elle n'était pas encore dans la carte graphique, sauf sur un appareil où le monde a déjà été dessiné)
}
