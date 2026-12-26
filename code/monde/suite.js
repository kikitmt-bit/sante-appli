/* ============ un circuit plus long qu'un seul décor : plusieurs morceaux, et le passage de l'un à l'autre pendant qu'on roule ============
   La voie verte seulement (fabriquer.py). L'atelier fait un paquet complet par morceau (monde.gz, monde-1.gz…). Près d'un passage, les deux montrent exactement la même chose : on ne voit rien.
   Le premier est lu comme d'habitude, et reste toujours là : c'est de là qu'on part. Ensuite, on garde celui où l'on roule et celui d'après ; les autres sont oubliés, la mémoire de l'écran du vélo est petite.
   Un morceau arrive bien avant qu'on en ait besoin, et part à la carte graphique petit bout par petit bout (un tableau, ou une bande d'image, toutes les quatre images) : jamais un gros envoi d'un coup.
   Passer de l'un à l'autre ne fait que montrer des maillages et en cacher d'autres. MORCEAUX (circuit.json) : à partir de quel mètre du tour, lequel. Dans un essai (?diag, ?fige), tous sont gardés ; ?tous=0 : comme en vrai, pour mesurer sur le vélo ; ?morceaux=3,4 : ceux-là seulement, avec le premier (la mémoire de ce PC). */
const MORCEAU = {L: [], ici: 0, bandes: 8, suivant: null, toujours: [0], pour: null, tous: PARAMS.get("tous") !== "0" && ["diag", "fige"].some(n => PARAMS.has(n)), presse: false, rang: -1, travail: null, essai: 0,
  ou(s) { const x = ((s % LONG) + LONG) % LONG; let r = 0; MORCEAUX.suite.forEach(([m], i) => { if (x >= m) r = i; }); return r; },   // où l'on en est du tour
  voulu(s) { return MORCEAUX.suite[MORCEAU.ou(s)][1]; },
  utiles(s) {   // celui d'ici, puis le prochain
    if (MORCEAU.tous) return PARAMS.has("morceaux") ? PARAMS.get("morceaux").split(",").map(Number) : MORCEAUX.fenetres.map((_, k) => k);
    const L = MORCEAUX.suite, i = MORCEAU.ou(s), k = L[i][1]; let j = (i + 1) % L.length; while (L[j][1] === k && j !== i) j = (j + 1) % L.length; return [k, L[j][1]]; },
  sait(bout) { const m = MORCEAU.L[MORCEAU.ici]; return !m || !!m.bouts[bout]; }};   // ce morceau connaît-il ce bout de route ? sinon, tout ce qui est dans le champ se dessine
function* compterBouts(paquet, bouts) {   // d'où ce morceau se voit, par octets entiers, et en plusieurs fois : tout d'un coup, l'image s'arrêtait une demi-seconde sur le vélo (24/12)
  const octets = new Uint8Array(LIGNES_VUE); let n = 0;
  for (const {vue} of paquet.mailles) if (vue) for (let i = 0; i < vue.length; i += LIGNES_VUE) { for (let j = 0; j < LIGNES_VUE; j++) octets[j] |= vue[i + j]; if (++n % 1000 === 0) yield; }
  for (let i = 0; i < bouts.length; i++) bouts[i] = octets[i >> 3] >> (i & 7) & 1;
}
function noterMorceau(k, n, paquet) {   // les maillages posés depuis le n-ième sont ceux du morceau k ; ses bouts de route : ceux d'où l'on voit quelque chose
  const bouts = new Uint8Array(LIGNES_VUE * 8), compte = compterBouts(paquet, bouts); if (k === 0) while (!compte.next().done);   // le premier : tout de suite, le jeu n'a pas commencé
  return MORCEAU.L[k] = {mailles: scene.children.slice(n).filter(o => o.name === "decor"), liste: BLOCS.liste, cartes: BLOCS.cartes, G: paquet.relief, bouts, compte, sol: SOL.chemins.value, pret: k === 0};
}
function choisirMorceau() {   // à chaque image, juste avant de choisir ce qui se dessine
  if (MORCEAU.pour !== null && !S.pause) decorDe(null);   // on repart sans attendre les photos
  const k = MORCEAU.voulu(S.s), m = MORCEAU.L[k], ou = MORCEAU.ou(S.s), t = performance.now();
  if (CHANTIER.pret && (ou !== MORCEAU.rang || (!m && t - MORCEAU.essai > 15000))) { const passe = MORCEAU.rang >= 0 && m; MORCEAU.rang = ou; MORCEAU.essai = t; rangerMorceaux(passe); }   // on vient de changer de morceau ; ou le réseau avait lâché : on réessaie
  if (k === MORCEAU.ici || !m || !m.pret) return;
  const v = MORCEAU.L[MORCEAU.ici]; MORCEAU.ici = k; for (const o of v.mailles) o.visible = false; for (const o of m.mailles) o.visible = true;
  BLOCS.liste = m.liste; BLOCS.cartes = m.cartes; BLOCS.vue = BLOCS.vueCartes = null; RELIEF.G = m.G; [RELIEF.x0, RELIEF.z0] = MORCEAUX.fenetres[k]; SOL.origine.value.set(RELIEF.x0, RELIEF.z0); SOL.chemins.value = m.sol;
}
const quatreImages = async () => { for (let i = 0; i < (MORCEAU.presse ? 1 : 4); i++) await souffler(); };   // pressé : le jeu n'a pas commencé, rien ne bouge encore à l'écran
const RIEN = new THREE.MeshBasicMaterial();   // gardée : la refaire à chaque morceau coûtait 40 ms
async function envoyerMailles(mailles) {   // chaque tableau de nombres part seul : le moteur le garde pour le vrai maillage
  const cible = new THREE.WebGLRenderTarget(4, 4), petite = new THREE.Scene(), partis = new Set(), petites = []; let octets = 0; petite.autoUpdate = false;
  for (const o of mailles) for (const a of [...Object.values(o.geometry.attributes), o.geometry.index]) {
    if (partis.has(a)) continue; partis.add(a); const g = new THREE.BufferGeometry(), des = a === o.geometry.index; g.setAttribute("position", des ? o.geometry.attributes.position : a); if (des) g.setIndex(a); g.setDrawRange(0, 3); g.boundingSphere = o.geometry.boundingSphere;
    petites.push(g); const m = new THREE.Mesh(g, RIEN); m.frustumCulled = false; petite.children = [m]; renderer.setRenderTarget(cible); renderer.render(petite, camera); renderer.setRenderTarget(null);
    if (!MORCEAU.presse || (octets += a.array.byteLength) > 2e6) { octets = 0; await quatreImages(); }   // pressé : rien ne bouge à l'écran, deux mégaoctets d'un coup
  }
  cible.dispose(); return petites;   // rendues avec le morceau, quand on l'oublie : pas avant, elles partagent ses tableaux
}
async function envoyerSol(image) {   // l'image du sol, par bandes, chacune avec ses versions réduites : faites toutes ensemble à la fin, elles arrêtaient l'image un dixième de seconde sur le vélo (26/12)
  const gl = renderer.getContext(), etat = renderer.state, B = MORCEAU.bandes, n = image.width, H = image.height, h = H / B, fin = Math.log2(n), petit = renderer.capabilities.isWebGL2 && n === H && Number.isInteger(fin), t = new THREE.DataTexture(null, petit ? 1 : n, petit ? 1 : H, THREE.RGBAFormat);
  t.minFilter = THREE.LinearFilter; t.magFilter = THREE.LinearFilter; t.needsUpdate = true; renderer.initTexture(t); const la = renderer.properties.get(t).__webglTexture, F = petit ? [gl.createFramebuffer(), gl.createFramebuffer()] : [];
  const viser = (quoi, f, l) => { gl.bindFramebuffer(quoi, f); gl.framebufferTexture2D(quoi, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, la, l); }, lacher = () => { gl.bindFramebuffer(gl.FRAMEBUFFER, null); etat.bindFramebuffer(gl.FRAMEBUFFER, null); };
  const reduire = (l, y, q) => { viser(gl.READ_FRAMEBUFFER, F[0], l - 1); viser(gl.DRAW_FRAMEBUFFER, F[1], l); const x = Math.max(1, n >> l); gl.blitFramebuffer(0, 2 * y, 2 * x, 2 * (y + q), 0, y, x, y + q, gl.COLOR_BUFFER_BIT, gl.LINEAR); };   // quatre points en font un
  if (petit) {   // la place de toutes les tailles d'un coup, effacée par la carte graphique : sinon, le navigateur peut y envoyer seize mégaoctets de noir à la première bande
    etat.bindTexture(gl.TEXTURE_2D, la); gl.texStorage2D(gl.TEXTURE_2D, fin + 1, gl.RGBA8, n, H); etat.unbindTexture(); t.image = {data: null, width: n, height: H}; etat.setScissorTest(false); etat.buffers.color.setMask(true); viser(gl.FRAMEBUFFER, F[1], 0); gl.clear(gl.COLOR_BUFFER_BIT); lacher();
  }
  await quatreImages();
  for (let i = 0; i < B; i++) {
    const b = await createImageBitmap(image, 0, i * h, n, h, {premultiplyAlpha: "none", colorSpaceConversion: "none"}); etat.bindTexture(gl.TEXTURE_2D, la);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, i * h, gl.RGBA, gl.UNSIGNED_BYTE, b); b.close();
    if (petit) { etat.setScissorTest(false); let l = 1; for (; l <= fin && Number.isInteger(h / 2 ** l); l++) reduire(l, i * h >> l, h >> l); if (i === B - 1) for (; l <= fin; l++) reduire(l, 0, Math.max(1, H >> l)); lacher(); } else if (i === B - 1) gl.generateMipmap(gl.TEXTURE_2D);
    if (i === B - 1) gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    etat.unbindTexture(); await quatreImages();
  }
  for (const f of F) gl.deleteFramebuffer(f);
  return t;
}
async function deplierMonde(blob) {   // en roulant : par tranches de 96 Ko, une par image ; déplié d'un coup, il arrêtait l'image 0,2 s sur le vélo (24/12)
  const [a, b] = new Uint8Array(await blob.slice(0, 2).arrayBuffer()); if (a !== 0x1f || b !== 0x8b) return blob;
  if (!MORCEAU.presse) {
    const d = new DecompressionStream("gzip"), w = d.writable.getWriter(), entier = new Response(d.readable).blob(), pas = 96 * 1024; let i = 0;
    for (; i < blob.size && !MORCEAU.presse; i += pas) { await w.write(await blob.slice(i, i + pas).arrayBuffer()); await souffler(); }
    if (i >= blob.size) { await w.close(); return entier; }
    entier.catch(() => {}); w.abort().catch(() => {});   // les photos de la fin pressent une lecture commencée en roulant : on recommence, d'un trait
  }
  const d = new DecompressionStream("gzip"), w = d.writable.getWriter(), r = d.readable.getReader(), L = [], tout = blob.arrayBuffer().then(x => { w.write(x); return w.close(); });   // pressé : rien ne bouge, tout de suite ; bout par bout, il attendait l'écran à chaque fois (dix secondes par morceau)
  for (;;) { const {done, value} = await r.read(); if (done) break; L.push(value); }
  await tout; return new Blob(L);
}
async function lireMorceau(k) {
  const bout = k ? `-${k}` : "", [paquet, image] = await Promise.all([lireFichier(`monde${bout}.gz`, () => {}).then(deplierMonde).then(deballer), lireFichier(`chemins${bout}.webp`, () => {}).then(bitmap)]); await quatreImages();
  const n = scene.children.length, {liste, cartes} = BLOCS; BLOCS.liste = []; BLOCS.cartes = []; let m;
  try { poserPaquet(paquet); m = noterMorceau(k, n, paquet); } finally { BLOCS.liste = liste; BLOCS.cartes = cartes; }
  m.pret = false; for (const o of m.mailles) o.visible = false;
  while (!m.compte.next().done) await souffler();
  await quatreImages(); m.petites = await envoyerMailles(m.mailles); m.sol = await envoyerSol(image); image.close(); await essayerMailles(m); m.pret = true;
}
async function essayerMailles(m) {   // chaque maillage dessiné une fois, dans une image de quatre points, avec sa vraie matière et son sol, comme au chargement : au passage, tout est prêt. Avant, les trente se préparaient dans la même image (26/12)
  const cible = new THREE.WebGLRenderTarget(4, 4), petite = new THREE.Scene(); petite.autoUpdate = false;
  for (const o of m.mailles) {
    if (MORCEAU.presse) break; const sol = SOL.chemins.value; petite.children = [o]; o.visible = true; SOL.chemins.value = m.sol; renderer.setRenderTarget(cible);
    try { renderer.render(petite, camera); } finally { renderer.setRenderTarget(null); SOL.chemins.value = sol; o.visible = false; } await souffler(); await souffler();
  }
  cible.dispose();
}
async function oublierMorceau(k) {   // ses maillages quittent la scène, puis la carte graphique, quelques-uns par image
  const m = MORCEAU.L[k]; delete MORCEAU.L[k]; const partis = new Set(m.mailles); scene.children = scene.children.filter(o => !partis.has(o)); let i = 0;
  const communes = new Set(Object.values(MATIERES)); for (const o of m.mailles) { o.parent = null; o.geometry.dispose(); if (!communes.has(o.material) && o.material.uniforms.uT) o.material.uniforms.uT.value.dispose(); if (++i % 6 === 0) await souffler(); }   // une pancarte a son image à elle
  for (const g of m.petites || []) g.dispose(); m.sol.dispose();
}
function rangerMorceaux(passe) {   // lit ce qui va servir, oublie le reste ; un seul travail à la fois, qui regarde à chaque tour où l'on en est. passe : on vient de changer de décor, le suivant attend une demi-seconde ; les deux dans la même image, elle s'arrêtait (26/12)
  return MORCEAU.travail = MORCEAU.travail || (async () => {
    if (passe) for (let i = 0; i < 30 && !MORCEAU.presse; i++) await souffler();
    for (;;) {
      const U = MORCEAU.pour === null ? MORCEAU.utiles(S.s) : [MORCEAU.voulu(MORCEAU.pour)], garde = [...U, ...MORCEAU.toujours, MORCEAU.ici, MORCEAU.voulu(S.s)], vieux = Object.keys(MORCEAU.L).map(Number).find(k => !garde.includes(k)), k = U.find(k => !MORCEAU.L[k]);
      if (vieux !== undefined) await oublierMorceau(vieux); else if (k !== undefined) await lireMorceau(k); else break;
    }
  })().catch(e => console.error(e)).finally(() => { MORCEAU.travail = null; });   // sans réseau, le morceau d'ici reste là, en entier
}
/* les photos de l'arrivée (arrivee.js, partage.js) se font où l'on est passé : il y faut le décor de là-bas. En pause, celui d'ici reste, le voulu vient, les autres s'en vont. null : c'est fini, on reprend comme en roulant */
async function decorDe(s) {
  MORCEAU.pour = s; MORCEAU.presse = s !== null; if (s === null) { MORCEAU.rang = -1; return true; }
  const la = () => { const m = MORCEAU.L[MORCEAU.voulu(s)]; return !!(m && m.pret); }; for (let i = 0; i < 2 && !la() && MORCEAU.pour === s; i++) await rangerMorceaux();   // le premier tour peut être un travail déjà commencé
  return la();
}
function photoLaBas(c, prendre) {   // c.s : où elle se fait ; le paysage et le sol sont ceux de là-bas, le temps de la prendre
  const s = S.s, A = ARRIVER; if (["tour", "record"].includes(c.sorte) && A.bande) { A.vue.value = 1; A.bande.visible = true; }   // à la ligne : le bandeau est encore là
  S.s = c.s; choisirMorceau(); try { prendre(); } finally { S.s = s; choisirMorceau(); bandeMaj(); }
}
MORCEAU.suivant = new Promise(quandMonde).then(async () => {   // un départ au milieu du chemin (?s=) attend le morceau où il est ; le prochain arrive en roulant. Un essai (?diag) attend tout
  MORCEAU.L[0].sol = SOL.chemins.value; const k = MORCEAU.voulu(S.s), la = () => MORCEAU.L[k] && MORCEAU.L[k].pret; MORCEAU.presse = PARAMS.has("s") && !la(); const tout = rangerMorceaux(); if (PARAMS.has("diag")) await tout;
  while (!la() && MORCEAU.travail) await souffler(); MORCEAU.presse = false;
});
