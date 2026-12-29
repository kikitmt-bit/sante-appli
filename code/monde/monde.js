/* ============ le chantier : lire le décor pendant que le menu est ouvert, puis partir ============
   Le décor du petit col est tout fait (niveau/, écrit par l'atelier) : un paquet de maillages (monde.gz) et six images. Rien ne se calcule ici. */
const CHANTIER = {pret: false, part: 0, ensuite: [], suivis: [], depart: null, ms: 0, etapes: []};   // depart : le mode demandé avant que le monde soit prêt
window.__chantier = CHANTIER;
function quandMonde(f) { if (CHANTIER.pret) return f(); CHANTIER.ensuite.push(f); }
const souffler = () => new Promise(r => { let fait = false; const ok = () => { if (!fait) { fait = true; r(); } }; requestAnimationFrame(() => setTimeout(ok, 0)); setTimeout(ok, 80); });   // rendre la main au menu
const avancement = p => { CHANTIER.part = Math.max(CHANTIER.part, Math.min(1, p)); for (const s of CHANTIER.suivis) s(CHANTIER.part); };

/* un fichier du jeu, avec trois essais ; lire : ce qu'on fait des octets à mesure qu'ils arrivent. Tout passe par ici (les pages de promenade y changent l'adresse) */
async function recevoir(nom, dossier, lire) {
  for (let essai = 1; ; essai++) try {
    const r = await fetch(dossier + nom); if (!r.ok) throw new Error(nom + " : " + r.status);
    return await lire(r.body.getReader());
  } catch (e) { if (essai === 3) throw e; await new Promise(r => setTimeout(r, 700 * essai)); }
}
/* lu : combien d'octets sont arrivés */
async function lireFichier(nom, lu, dossier = DOSSIER_NIVEAU) {
  return recevoir(nom, dossier, async L => { const M = []; for (;;) { const {done, value} = await L.read(); if (done) return new Blob(M); M.push(value); lu(value.length); } });
}
/* le paquet : la longueur de l'en-tête, l'en-tête (JSON, où chaque tableau est {"@": sa sorte, n, o}), puis les tableaux, alignés sur 8 octets */
const SORTES = {Float32Array, Int8Array, Int16Array, Uint8Array, Uint16Array, Uint32Array};
async function deballer(blob) {
  const [a, b] = new Uint8Array(await blob.slice(0, 2).arrayBuffer()), serre = a === 0x1f && b === 0x8b;   // un serveur peut l'avoir déjà déplié
  return ouvrirPaquet(await new Response(serre ? blob.stream().pipeThrough(new DecompressionStream("gzip")) : blob).arrayBuffer());
}
function ouvrirPaquet(B) {
  const t = new DataView(B).getUint32(0, true), debut = Math.ceil((4 + t) / 8) * 8;
  return JSON.parse(new TextDecoder().decode(new Uint8Array(B, 4, t)), (k, v) => v && SORTES[v["@"]] ? new SORTES[v["@"]](B, debut + v.o, v.n) : v);
}
const bitmap = b => createImageBitmap(b, {premultiplyAlpha: "none", colorSpaceConversion: "none"});
const ANI = PARAMS.has("ani") ? +PARAMS.get("ani") : LISSE > 1 ? LISSE : 0;   // les images du sol et des murs, lues plus finement en biais (29/12) ; 0 : chacune la sienne
function texture(image, {rg = false, repete = false, loin = true, ani = 1, simple = false} = {}) {   // loin : des versions réduites, pour ce qui est loin ; simple : une seule à la fois, sans mélanger les deux plus proches (les plantes : rien ne s'y voit, 1 à 2 M de tours de moins sur le vélo, 29/12)
  const t = new THREE.Texture(image); t.flipY = false; if (rg) { t.format = THREE.RGFormat; t.internalFormat = "RG8"; }
  t.wrapS = repete ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; t.wrapT = repete && loin ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  t.generateMipmaps = loin; t.minFilter = simple ? THREE.LinearMipmapNearestFilter : loin ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; t.anisotropy = loin && !simple && ANI || ani; t.needsUpdate = true; return t;
}
const LISERES = ["lisseRoute", "lisseCretes", "lisseCretesLoin", "lisseFeuilles", "jfeuillesLisse", "lisseAretes", "lisseBlanc", "lisseBarque", "lisseRoue"];   // le lissage de la carte graphique les remplace (MSAA, image.js)
function geometrie(o) {
  const g = new THREE.BufferGeometry(); for (const [nom, [a, n, norme]] of Object.entries(o.a)) g.setAttribute(nom, new THREE.BufferAttribute(a, n, !!norme));
  if (o.i) g.setIndex(new THREE.BufferAttribute(o.i, 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5); return g;
}
function poserMaille(g, matiere, ordre, bloc) {
  if (MSAA && LISERES.some(n => MATIERES[n] === matiere)) matiere.visible = false;
  const m = new THREE.Mesh(g, matiere); m.name = "decor"; m.renderOrder = ordre; m.frustumCulled = false; m.matrixAutoUpdate = false; scene.add(m);
  if (bloc) { m.userData.bloc = bloc; m.onBeforeRender = voirBloc; if (!BLOCS.liste.some(q => q.userData.bloc === bloc)) BLOCS.liste.push(m); }
  return m;
}
/* les images : celles du niveau, sauf celles que l'ambiance remplace (ambiances/) */
const IMAGES = {chemins: [SOL.chemins], grain: [SOL.grain, {rg: true, repete: true, ani: 2}], feuilles: [FEUILLES.page, {rg: true, simple: true}], touffes: [MATIERES.touffes.uniforms.uT, {simple: true}], nuages: [CIEL.images.uNuages, {repete: true, loin: false}], ciel: [CIEL.images.uFond, {repete: true, loin: false}]}, PORTE = {};
async function habiller(lu = () => {}) {   // ne lit que ce qui change ; l'ancienne image quitte la carte graphique
  const {A, cle} = AMBIANCE, octets = f => f ? lireFichier(f, lu, DOSSIER_AMBIANCES).then(b => b.arrayBuffer()) : null;
  const [ombres, etoiles, ...recues] = await Promise.all([octets(A.ombres), octets(A.etoiles), ...Object.keys(IMAGES).map(async n => { const f = A.images[n] || n; if (PORTE[n] === f) return null; return [n, f, await bitmap(await lireFichier(f + ".webp", lu, A.images[n] ? DOSSIER_AMBIANCES : DOSSIER_NIVEAU))]; })]);
  for (const r of recues) if (r) { const [u, o] = IMAGES[r[0]], vieille = u.value; u.value = texture(r[2], o); PORTE[r[0]] = r[1]; if (vieille) vieille.dispose(); }
  if (!PISTE.OMBRE0) PISTE.OMBRE0 = PISTE.OMBRE; PISTE.OMBRE = ombres ? Float32Array.from(new Uint8Array(ombres), v => v / 255) : PISTE.OMBRE0; AMBIANCE.etoiles = etoiles; AMBIANCE.vue = cle;   // ce qu'on voit, même si un autre choix est venu pendant la lecture
}
function eclairerMonde() {   // le monde est lu : la lumière, les couleurs des feuillages, le ciel et le phare de l'ambiance
  const t = v => [.77 / 255 * v[0] + .1219, .77 / 255 * v[1] + .13455, .77 / 255 * v[2] + .1012], A = AMBIANCE.A;
  FEUILLES.uPal.value.splice(0, 27, ...(A.palette ? A.palette.map(t) : CHANTIER.palette).map(c => new THREE.Vector3(...c)));
  const M = new Set([...Object.values(MATIERES), ...FAITES.values()]); scene.traverse(o => { if (o.material && o.material.onBeforeCompile) M.add(o.material); }); for (const m of M) m.needsUpdate = true;
  ciel(A, AMBIANCE.etoiles); allumer(!!A.lampe); TRAITS.m.material.uniforms.uC.value.set(...(A.traits || [.96, .97, .94]));
}
/* changer d'heure depuis le menu : « Rouler » se remplit à nouveau, quelques secondes */
let CHANGE = Promise.resolve();
function changerAmbiance(choix) {
  const avant = AMBIANCE.cle; noterAmbiance(choix); ecrireReglage(CLE_AMBIANCE, AMBIANCE.choix); if (AMBIANCE.cle === avant) return CHANGE;
  const cle = AMBIANCE.cle;
  return CHANGE = CHANGE.then(() => new Promise(quandMonde)).then(async () => {
    if (cle !== AMBIANCE.cle || AMBIANCE.vue === cle) return;   // un autre choix est venu depuis
    CHANTIER.pret = false; CHANTIER.part = 0; let o = 0; avancement(0);
    try { await habiller(n => { o += n; avancement(Math.min(.5, o / 1.4e6 * .5)); }); eclairerMonde(); await toutEnvoyer(.5); }
    catch (e) { console.error(e); AMBIANCE.panne = true; location.reload(); return; }   // le réseau a lâché au milieu : la page repart, avec l'ambiance choisie
    finirChantier();
  });
}
function finirChantier() {
  CHANTIER.pret = true; avancement(1);
  for (const f of CHANTIER.ensuite.splice(0)) { try { f(); } catch (e) { console.error(e); } }
  if (CHANTIER.depart && AMBIANCE.vue === AMBIANCE.cle) { const m = CHANTIER.depart; CHANTIER.depart = null; commencer(m); }
}
function imagePeinte(p) {   // une image rangée telle quelle dans le paquet
  const im = new THREE.DataTexture(p.image, p.w, p.h, THREE.RGBAFormat); im.minFilter = p.loin ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; im.magFilter = p.loin === false ? THREE.NearestFilter : THREE.LinearFilter; im.generateMipmaps = !!p.loin; im.needsUpdate = true; return im;
}
/* les pancartes : la même image sert dans tous les morceaux du décor ; une seule fois dans la carte graphique, avec sa matière. Refaite à chaque morceau, elle repartait au passage, 2 Mo d'un coup, et l'ancienne n'était jamais rendue (28/12) */
const PANCARTES = [], motsDe = v => new Uint32Array(v.buffer, v.byteOffset, v.byteLength >> 2);
function pancarte(p) {
  const N = motsDe(p.image), meme = q => { if (q.w !== p.w || q.mots.length !== N.length) return false; for (let i = 0; i < N.length; i++) if (q.mots[i] !== N[i]) return false; return true; }; let q = PANCARTES.find(meme);
  if (!q) { const image = p.image.slice(); PANCARTES.push(q = {w: p.w, mots: motsDe(image), m: matierePanneau(imagePeinte(Object.assign({}, p, {image})))}); } return q.m;
}
async function batirMonde() {
  const t0 = performance.now(); let t = t0, octets = 0; const etape = async nom => { const n = performance.now(); CHANTIER.etapes.push([nom, Math.round(n - t)]); await souffler(); t = performance.now(); };
  const lu = n => { octets += n; avancement(.7 * octets / POIDS_NIVEAU); };
  if (PELOTON.voulu) lireAdversaires().catch(() => {});   // il arrive pendant que le monde se construit
  const [paquet] = await Promise.all([lireFichier("monde.gz", lu).then(deballer), habiller(lu)]);
  await etape("lecture"); avancement(.75);
  RELIEF.G = paquet.relief; CHANTIER.palette = paquet.palette;
  brancherBlocs(); construireCiel(geometrie(paquet.montagnes), paquet.sommet); eclairerMonde();
  for (const o of paquet.mailles) {
    const g = geometrie(o), bloc = o.carreaux && carreaux(o.carreaux, o.i.BYTES_PER_ELEMENT, o.i.length, o.vue), m = poserMaille(g, MATIERES[o.matiere], o.ordre, bloc); if (bloc) bloc.couches = o.couches;
    if (o.crete) poserMaille(g, MATIERES[o.crete], ORDRE.lisse, bloc);   // le même maillage, un pixel plus haut : la crête lissée
    if (o.cartes) { m.userData.cartes = Object.assign(o.cartes, {n: o.cartes.x.length, vue: o.vue, source: o.i.slice(), cles: new Float64Array(o.cartes.x.length)}); g.index.usage = THREE.DynamicDrawUsage; BLOCS.cartes.push(m); poserMaille(g, MATIERES.lisseFeuilles, ORDRE.lisse + 2); }
  }
  for (const p of paquet.panneaux) poserMaille(geometrie(p), pancarte(p), 0);
  await etape("pose"); avancement(.8); await toutEnvoyer(); await etape("envoi");
  if (PELOTON.voulu) { await preparerAdversaires(); await etape("adversaires"); }
  CHANTIER.ms = Math.round(performance.now() - t0); majAuto(); requestAnimationFrame(boucle);
  finirChantier();
}
/* tout part à la carte graphique avant le départ, maillage par maillage, dans une image de 4 × 4 points : rien n'accroche au premier coup de pédale */
async function toutEnvoyer(de = .8) {
  const L = scene.children.filter(o => o.name === "decor" || o.name === "ciel"), enfants = scene.children, cible = new THREE.WebGLRenderTarget(4, 4); placer();
  for (let k = 0; k < L.length; k++) { scene.children = [L[k]]; renderer.setRenderTarget(cible); renderer.render(scene, camera); renderer.setRenderTarget(null); scene.children = enfants; avancement(de + (.99 - de) * (k + 1) / L.length); await souffler(); }
  cible.dispose();
}
(async () => {
  await null;   // toute la page est lue avant de commencer
  if (PARAMS.has("s") || PARAMS.has("fige")) {   // un essai à un endroit précis (?s=300) : sans passer par le menu
    await batirMonde(); $("charge").hidden = true; commencer(PARAMS.get("auto") === "0" ? "vraie" : "essai"); return;
  }
  $("charge").hidden = true; ouvrirMenu(); await new Promise(r => setTimeout(r, 120)); await batirMonde();
})().catch(e => { $("charge").hidden = false; $("charge").dataset.erreur = 1; $("charge").innerHTML = "<div class='boite'><p>Le petit col ne s'est pas chargé.</p><button onclick='location.reload()'>Réessayer</button></div>"; console.error(e); });
