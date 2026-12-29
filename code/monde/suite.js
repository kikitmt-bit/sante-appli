/* ============ un circuit plus long qu'un seul décor : plusieurs morceaux, et le passage de l'un à l'autre pendant qu'on roule ============
   Le petit col aussi (fabriquer.py). L'atelier fait un paquet complet par morceau (monde.gz, monde-1.gz…). Près d'un passage, les deux montrent exactement la même chose : on ne voit rien.
   Le premier est lu comme d'habitude, et reste toujours là : c'est de là qu'on part. Ensuite, on garde celui où l'on roule et celui d'après ; les autres sont oubliés, la mémoire de l'écran du vélo est petite.
   Un morceau arrive bien avant qu'on en ait besoin, et part à la carte graphique petit bout par petit bout (256 Ko, ou une bande de l'image du sol, par image du jeu) : jamais un gros envoi d'un coup.
   Passer de l'un à l'autre ne fait que montrer des maillages et en cacher d'autres. MORCEAUX (circuit.json) : à partir de quel mètre du tour, lequel. Dans un essai (?diag, ?fige), tous sont gardés ; ?tous=0 : comme en vrai, pour mesurer sur le vélo ; ?morceaux=3,4 : ceux-là seulement, avec le premier (la mémoire de ce PC). */
const MORCEAU = {L: [], ici: 0, part: 256 * 1024, suivant: null, toujours: [0], pour: null, tous: PARAMS.get("tous") !== "0" && ["diag", "fige"].some(n => PARAMS.has(n)), presse: false, rang: -1, travail: null, essai: 0,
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
  if (k !== MORCEAU.ici && m && m.pret) montrerMorceau(k, m);
  if (CHANTIER.pret && MORCEAU.pour === null && (ou !== MORCEAU.rang || t - MORCEAU.essai > 15000)) { MORCEAU.rang = ou; MORCEAU.essai = t; rangerMorceaux(); }   // on vient de changer de morceau : celui qu'on quitte s'en va d'abord, et prête sa place. Et toutes les 15 s : si le réseau avait lâché, on redemande
}
function montrerMorceau(k, m) {
  const v = MORCEAU.L[MORCEAU.ici]; MORCEAU.ici = k; for (const o of v.mailles) o.visible = false; for (const o of m.mailles) o.visible = true;
  BLOCS.liste = m.liste; BLOCS.cartes = m.cartes; BLOCS.vue = BLOCS.vueCartes = null; RELIEF.G = m.G; [RELIEF.x0, RELIEF.z0] = MORCEAUX.fenetres[k]; SOL.origine.value.set(RELIEF.x0, RELIEF.z0); SOL.chemins.value = m.sol;
}
const uneFois = async () => { for (let i = 0; i < (MORCEAU.presse ? 1 : 2); i++) await souffler(); };   // une image du jeu, deux appels de l'écran. Pressé : le jeu n'a pas commencé, rien ne bouge encore à l'écran
const CHAUFFE = PARAMS.get("chauffe") !== "0", RIEN = new THREE.MeshBasicMaterial();   // gardée : la refaire à chaque morceau coûtait 40 ms
/* un jeu de places : la mémoire d'un morceau, dans la page (octets) et dans la carte graphique (sol ; v, les tableaux des sommets ; i, ceux des triangles), à la taille du plus gros (PLACES, notées par fabriquer.py).
   Un morceau oublié rend le sien, le suivant le reprend : deux suffisent, celui d'ici et celui d'après. Rien ne se demande plus en roulant : c'était à chaque morceau 35 Mo de zéros à écrire, et un grand ménage du navigateur (28/12) */
const JEUX = {libres: [], faits: 0}, nouveauJeu = () => { JEUX.faits++; return {octets: new ArrayBuffer(Math.max(...OCTETS_MONDE.slice(MORCEAU.toujours.includes(0) ? 1 : 0))), sol: null, v: [], i: []}; };
function tableauDe(J, des, rang, n) {   // le tableau de ce rang (du plus gros au plus petit) ; fait la première fois, ou s'il est trop petit
  const L = des ? J.i : J.v, q = L[rang], gl = renderer.getContext(), sorte = des ? gl.ELEMENT_ARRAY_BUFFER : gl.ARRAY_BUFFER; if (q && q.n >= n) return q.b; if (q) gl.deleteBuffer(q.b);
  const p = L[rang] = {b: gl.createBuffer(), n: Math.max(n, PLACES[des ? "i" : "v"][rang] || 0)}, vao = gl.getParameter(gl.VERTEX_ARRAY_BINDING); gl.bindVertexArray(null); gl.bindBuffer(sorte, p.b); gl.bufferData(sorte, p.n, gl.STATIC_DRAW); gl.bindBuffer(sorte, null); gl.bindVertexArray(vao); return p.b;
}
function solVide(n, haut) { const t = new THREE.DataTexture(null, n, haut, THREE.RGBAFormat); t.minFilter = THREE.LinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = ANI || MORCEAUX.ani || 1; t.needsUpdate = true; renderer.initTexture(t);
  // une répétition complète tout de suite (deux bandes, leurs versions réduites) : à la première écriture, le navigateur met à zéro toute l'image (16 Mo), et l'écran du vélo s'arrête 0,1 à 0,15 s. Ici on est au menu ; avant, c'était au premier changement de décor (29/12, chaque opération essayée seule sur le vélo)
  const gl = renderer.getContext(); renderer.state.bindTexture(gl.TEXTURE_2D, renderer.properties.get(t).__webglTexture); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  const h = haut >> 6, vide = new Uint8Array(n * h * 4); for (const y of [0, h]) { gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, y, n, h, gl.RGBA, gl.UNSIGNED_BYTE, vide); gl.generateMipmap(gl.TEXTURE_2D); }
  renderer.state.unbindTexture(); return t;
}
async function preparerJeu() {   // celui d'après, d'avance : la première fois aussi, rien à demander en roulant
  const J = nouveauJeu(), {width: n, height: haut} = MORCEAU.L[0].sol.image; J.sol = solVide(n, haut); await uneFois(); for (const des of [false, true]) for (let r = 0; r < PLACES[des ? "i" : "v"].length; r++) { tableauDe(J, des, r, 1); if (r % 4 === 3) await uneFois(); } JEUX.libres.push(J);
}
async function envoyerMailles(mailles, J, petites) {   // chaque tableau de nombres part seul : le moteur le garde pour le vrai maillage. Aucun dessin (zéro triangle, rien d'effacé), et surtout pas dans une image à part : même minuscule, elle arrête l'écran du vélo 0,1 s (28/12)
  const petite = new THREE.Scene(), partis = new Set(), rang = new Map(), I = renderer.info, gl = renderer.getContext(), {createBuffer: faire, bufferData: remplir} = gl; let octets = 0, fois = 0; petite.autoUpdate = false;
  const envoye = async n => { octets += n; fois++; if (octets >= (MORCEAU.presse ? 2e6 : MORCEAU.part) || (fois === 4 && !MORCEAU.presse)) { octets = fois = 0; await uneFois(); } };   // pressé : rien ne bouge à l'écran, deux mégaoctets d'un coup
  for (const L of [new Set(mailles.flatMap(o => Object.values(o.geometry.attributes))), new Set(mailles.map(o => o.geometry.index))]) [...L].sort((p, q) => q.array.byteLength - p.array.byteLength).forEach((a, r) => rang.set(a, r));
  for (const o of mailles) for (const a of [...Object.values(o.geometry.attributes), o.geometry.index]) {
    if (partis.has(a)) continue; partis.add(a); const g = new THREE.BufferGeometry(), des = a === o.geometry.index, v = new Uint8Array(a.array.buffer, a.array.byteOffset, a.array.byteLength), b = J && tableauDe(J, des, rang.get(a), v.length);
    g.setAttribute("position", des ? o.geometry.attributes.position : a); if (des) g.setIndex(a); g.setDrawRange(0, 0); g.boundingSphere = o.geometry.boundingSphere; petites.push(g); const m = new THREE.Mesh(g, RIEN); m.frustumCulled = false; petite.children = [m];
    if (b) { gl.createBuffer = () => b; gl.bufferData = () => {}; }   // sa place est déjà faite : le moteur la note, et on la remplit ensuite
    I.autoReset = renderer.autoClear = false; try { renderer.render(petite, camera); } finally { I.autoReset = renderer.autoClear = true; gl.createBuffer = faire; gl.bufferData = remplir; }
    if (!b) await envoye(v.length); else for (let i = 0; i < v.length;) { const n = Math.min(MORCEAU.presse ? 2e6 : MORCEAU.part - octets, v.length - i); gl.bindBuffer(gl.COPY_WRITE_BUFFER, b); gl.bufferSubData(gl.COPY_WRITE_BUFFER, i, v, i, n); gl.bindBuffer(gl.COPY_WRITE_BUFFER, null); i += n; await envoye(n); }
  }
  // chaque maillage présenté d'avance avec sa vraie matière, toujours sans rien dessiner : sinon la carte graphique les découvre tous dans l'image où l'on change de morceau (29/12)
  let i = 0; if (CHAUFFE) for (const o of mailles) {
    const g = o.geometry, {start, count} = g.drawRange, m = new THREE.Mesh(g, o.material); m.frustumCulled = false; petite.children = [m]; g.setDrawRange(0, 0);
    I.autoReset = renderer.autoClear = false; try { renderer.render(petite, camera); } finally { I.autoReset = renderer.autoClear = true; g.setDrawRange(start, count); }
    if (++i % 3 === 0 && !MORCEAU.presse) await uneFois();
  }
}
async function envoyerSol(b, J) {   // l'image du sol, par bandes ; ses versions réduites se font à la dernière
  const [, n, haut] = await demander(["image", b]), gl = renderer.getContext(), bandes = MORCEAU.presse ? 8 : 64, h = haut / bandes, t = J && J.sol || solVide(n, haut); if (J) J.sol = t; await uneFois();
  for (let i = 0; i < bandes; i++) {
    const [, q] = await demander(["bande", i * h, h, i === bandes - 1]); renderer.state.bindTexture(gl.TEXTURE_2D, renderer.properties.get(t).__webglTexture);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, i * h, gl.RGBA, gl.UNSIGNED_BYTE, q); q.close();
    if (i === bandes - 1) { gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); }
    renderer.state.unbindTexture(); await uneFois();
  }
  return t;
}
/* l'aide : un second fil. Les paquets s'y déplient, les images du sol s'y lisent et s'y découpent pendant qu'on roule ; la page range ce qu'il rend, un bout par image. Faits ici, ils l'arrêtaient, et laissaient au
   navigateur de quoi faire un grand ménage par morceau (28/12). Une page qui l'interdit : le même travail se fait ici. On lui parle par [quoi, …] : « plie », un bout du paquet (null : c'était le dernier) ; « image » ; « bande », de quelle ligne, combien, la dernière ? */
function aide(soi) {
  const F = {premultiplyAlpha: "none", colorSpaceConversion: "none"}, dire = (...m) => soi.postMessage(m, m.filter(v => v instanceof ArrayBuffer || v instanceof ImageBitmap)); let w = null, image = null;
  const deplier = async r => { let t = new Uint8Array(262144), n = 0; const sortir = () => { dire("sorti", t.buffer, n); t = new Uint8Array(262144); n = 0; };
    for (;;) { const {done, value: v} = await r.read(); if (done) break; for (let i = 0; i < v.length;) { const q = Math.min(v.length - i, t.length - n); t.set(v.subarray(i, i + q), n); i += q; if ((n += q) === t.length) sortir(); } } sortir(); dire("fini"); };
  const faire = {
    async plie(b, o, l) { if (!w && b) { const d = new DecompressionStream("gzip"); w = d.writable.getWriter(); deplier(d.readable.getReader()).catch(e => dire("erreur", String(e))); } if (b) { await w.write(new Uint8Array(b, o, l)); dire("suite"); } else { const q = w; w = null; await q.close(); } },
    async image(v) { image = await createImageBitmap(v, F); dire("image", image.width, image.height); },
    async bande(y, h, fin) { const q = await createImageBitmap(image, 0, y, image.width, h, F); if (fin) { image.close(); image = null; } dire("bande", q); }};
  soi.onmessage = ({data: [quoi, ...a]}) => faire[quoi](...a).catch(e => dire("erreur", String(e)));
}
const AIDE = {fil: null, dehors: true, finir() { const f = AIDE.fil; AIDE.fil = null; if (f && f.terminate) f.terminate(); }};   // au moindre raté, un autre fil
async function ouvrirAide() {
  if (AIDE.dehors) try { const f = new Worker(URL.createObjectURL(new Blob([`(${aide})(self); postMessage(0);`]))); await new Promise((oui, non) => { f.onmessage = oui; f.onerror = non; }); return f; } catch (e) { AIDE.dehors = false; }
  const c = new MessageChannel(); aide(c.port2); return c.port1;
}
async function demander(m, donne = [], sorti = null) {   // la réponse ; sorti : ce qu'on fait des octets dépliés, qui arrivent entre-temps. Une demande à la fois
  const f = AIDE.fil = AIDE.fil || await ouvrirAide();
  return new Promise((oui, non) => { const rate = e => { AIDE.finir(); non(new Error(e)); };
    f.onmessage = ({data: d}) => { if (d[0] === "sorti") sorti(d[1], d[2]); else if (d[0] === "erreur") rate(d[1]); else oui(d); }; f.onerror = e => rate(e.message); f.postMessage(m, donne); });
}
/* le paquet d'un morceau, déplié droit à sa place, dans B ; octets : sa taille, notée par fabriquer.py. Pressé (les photos de la fin) : sans attendre l'écran */
const rendre = b => { if (b.transfer) b.transfer(0); };   // sa mémoire tout de suite, sans attendre le ménage du navigateur
const lireMonde = (nom, B, octets) => recevoir(nom, DOSSIER_NIVEAU, async L => {
  const tout = new Uint8Array(B, 0, octets), ranger = (b, l) => { tout.set(new Uint8Array(b, 0, l), n); n += l; rendre(b); }; let n = 0, plie = null, premier = null;
  try {
    for (;;) {
      const {done, value} = await L.read(); if (done) break;
      if (!value.length) continue;
      let v = value;
      if (premier !== null) { v = new Uint8Array(value.length + 1); v[0] = premier; v.set(value, 1); premier = null; }
      if (plie === null && v.length === 1) { premier = v[0]; continue; }
      if (plie === null) plie = v[0] === 0x1f && v[1] === 0x8b;   // un serveur peut l'avoir déjà déplié
      if (plie) await demander(["plie", v.buffer, v.byteOffset, v.length], [v.buffer], ranger); else { tout.set(v, n); n += v.length; }
      if (!MORCEAU.presse) await souffler();
    }
    if (plie) await demander(["plie", null], [], ranger); if (n !== octets) throw new Error(`${nom} : ${n} octets au lieu de ${octets}`);
  } catch (e) { AIDE.finir(); throw e; }
});
async function lireMorceau(k) {   // en roulant : l'image du sol, puis le paquet, l'un après l'autre. Un essai, qui les garde tous : sans jeu de places, chacun à sa taille
  const bout = k ? `-${k}` : "", image = lireFichier(`chemins${bout}.webp`, () => {}), J = MORCEAU.tous ? null : JEUX.libres.pop() || nouveauJeu(), B = J ? J.octets : new ArrayBuffer(OCTETS_MONDE[k]); let sol = null, m; image.catch(() => {});
  try { if (!MORCEAU.presse) sol = await envoyerSol(await image, J); await lireMonde(`monde${bout}.gz`, B, OCTETS_MONDE[k]); if (!sol) sol = await envoyerSol(await image, J); } catch (e) { if (J) JEUX.libres.push(J); else if (sol) sol.dispose(); throw e; }
  let n;
  try {
    await uneFois(); const paquet = ouvrirPaquet(B), {liste, cartes} = BLOCS; n = scene.children.length; BLOCS.liste = []; BLOCS.cartes = [];
    try { poserPaquet(paquet); m = noterMorceau(k, n, paquet); } finally { BLOCS.liste = liste; BLOCS.cartes = cartes; }
    Object.assign(m, {pret: false, jeu: J, sol, petites: []}); for (const o of m.mailles) o.visible = false;
    while (!m.compte.next().done) await souffler();
    await uneFois(); await envoyerMailles(m.mailles, J, m.petites); m.pret = true;
  } catch (e) {
    // Une pose interrompue peut déjà avoir ajouté des mailles sans avoir enregistré le morceau.
    if (!m) MORCEAU.L[k] = {jeu: J, sol, mailles: n === undefined ? [] : scene.children.slice(n).filter(o => o.name === "decor")};
    await oublierMorceau(k); throw e;
  }
}
async function oublierMorceau(k) {   // ses maillages quittent la scène, puis la carte graphique, un par un ; ses places resservent
  if (k === MORCEAU.ici || !MORCEAU.L[k]) return;
  const m = MORCEAU.L[k], gl = renderer.getContext(), oter = gl.deleteBuffer; delete MORCEAU.L[k]; const partis = new Set(m.mailles); scene.children = scene.children.filter(o => !partis.has(o)); let i = 0;
  const jeter = g => { if (m.jeu) gl.deleteBuffer = () => {}; try { g.dispose(); } finally { gl.deleteBuffer = oter; } };
  for (const o of m.mailles) { o.parent = null; jeter(o.geometry); if (!MORCEAU.presse || ++i % 6 === 0) await souffler(); }
  (m.petites || []).forEach(jeter); if (m.jeu) JEUX.libres.push(m.jeu); else m.sol.dispose();
}
function rangerMorceaux() {   // lit ce qui va servir, oublie le reste ; un seul travail à la fois, qui regarde à chaque tour où l'on en est
  return MORCEAU.travail = MORCEAU.travail || (async () => {
    for (;;) {
      // Un chargement peut finir après la limite. Libérer l'ancien avant de précharger la suite, même sans nouvelle image.
      const ici = MORCEAU.voulu(S.s);
      if (!MORCEAU.tous && ici !== MORCEAU.ici && MORCEAU.L[ici]?.pret) montrerMorceau(ici, MORCEAU.L[ici]);
      const U = MORCEAU.pour === null ? MORCEAU.utiles(S.s) : [MORCEAU.voulu(MORCEAU.pour)], garde = [...U, ...MORCEAU.toujours, MORCEAU.ici, ici], vieux = Object.keys(MORCEAU.L).map(Number).find(k => !garde.includes(k)), k = U.find(k => !MORCEAU.L[k]);
      if (vieux !== undefined) await oublierMorceau(vieux); else if (k !== undefined) await lireMorceau(k); else if (JEUX.faits === 1 && !MORCEAU.presse && !MORCEAU.tous) await preparerJeu(); else break;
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
