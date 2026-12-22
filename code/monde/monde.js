/* ============ le chantier : lire le décor pendant que le menu est ouvert, puis partir ============
   Le décor du petit col est tout fait (niveau/, écrit par l'atelier) : un paquet de maillages (monde.gz) et six images. Rien ne se calcule ici. */
const CHANTIER = {pret: false, part: 0, ensuite: [], suivis: [], depart: null, ms: 0, etapes: []};   // depart : le mode demandé avant que le monde soit prêt
window.__chantier = CHANTIER;
function quandMonde(f) { if (CHANTIER.pret) return f(); CHANTIER.ensuite.push(f); }
const souffler = () => new Promise(r => { let fait = false; const ok = () => { if (!fait) { fait = true; r(); } }; requestAnimationFrame(() => setTimeout(ok, 0)); setTimeout(ok, 80); });   // rendre la main au menu
const avancement = p => { CHANTIER.part = Math.max(CHANTIER.part, Math.min(1, p)); for (const s of CHANTIER.suivis) s(CHANTIER.part); };

/* un fichier du niveau, avec trois essais ; lu : combien d'octets sont arrivés */
async function lireFichier(nom, lu) {
  for (let essai = 1; ; essai++) try {
    const r = await fetch(DOSSIER_NIVEAU + nom); if (!r.ok) throw new Error(nom + " : " + r.status);
    const L = r.body.getReader(), M = []; for (;;) { const {done, value} = await L.read(); if (done) break; M.push(value); lu(value.length); }
    return new Blob(M);
  } catch (e) { if (essai === 3) throw e; await new Promise(r => setTimeout(r, 700 * essai)); }
}
/* le paquet : la longueur de l'en-tête, l'en-tête (JSON, où chaque tableau est {"@": sa sorte, n, o}), puis les tableaux, alignés sur 8 octets */
const SORTES = {Float32Array, Int8Array, Uint8Array, Uint16Array, Uint32Array};
async function deballer(blob) {
  const [a, b] = new Uint8Array(await blob.slice(0, 2).arrayBuffer()), serre = a === 0x1f && b === 0x8b;   // un serveur peut l'avoir déjà déplié
  const B = await new Response(serre ? blob.stream().pipeThrough(new DecompressionStream("gzip")) : blob).arrayBuffer(), t = new DataView(B).getUint32(0, true), debut = Math.ceil((4 + t) / 8) * 8;
  return JSON.parse(new TextDecoder().decode(new Uint8Array(B, 4, t)), (k, v) => v && SORTES[v["@"]] ? new SORTES[v["@"]](B, debut + v.o, v.n) : v);
}
const bitmap = b => createImageBitmap(b, {premultiplyAlpha: "none", colorSpaceConversion: "none"});
function texture(image, {rg = false, repete = false, loin = true, ani = 1} = {}) {   // loin : des versions réduites, pour ce qui est loin
  const t = new THREE.Texture(image); t.flipY = false; if (rg) { t.format = THREE.RGFormat; t.internalFormat = "RG8"; }
  t.wrapS = repete ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; t.wrapT = repete && loin ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  t.generateMipmaps = loin; t.minFilter = loin ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; t.anisotropy = ani; t.needsUpdate = true; return t;
}
function geometrie(o) {
  const g = new THREE.BufferGeometry(); for (const [nom, [a, n, norme]] of Object.entries(o.a)) g.setAttribute(nom, new THREE.BufferAttribute(a, n, !!norme));
  if (o.i) g.setIndex(new THREE.BufferAttribute(o.i, 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5); return g;
}
function poserMaille(g, matiere, ordre, bloc) {
  const m = new THREE.Mesh(g, matiere); m.name = "decor"; m.renderOrder = ordre; m.frustumCulled = false; m.matrixAutoUpdate = false; scene.add(m);
  if (bloc) { m.userData.bloc = bloc; m.onBeforeRender = voirBloc; if (!BLOCS.liste.some(q => q.userData.bloc === bloc)) BLOCS.liste.push(m); }
  return m;
}
async function batirMonde() {
  const t0 = performance.now(); let t = t0, octets = 0; const etape = async nom => { const n = performance.now(); CHANTIER.etapes.push([nom, Math.round(n - t)]); await souffler(); t = performance.now(); };
  const images = ["chemins", "grain", "feuilles", "touffes", "nuages", "ciel"], lu = n => { octets += n; avancement(.7 * octets / POIDS_NIVEAU); };
  const [paquet, ...recues] = await Promise.all([lireFichier("monde.gz", lu).then(deballer), ...images.map(n => lireFichier(n + ".webp", lu).then(bitmap))]);
  await etape("lecture"); avancement(.75);
  const [chemins, grain, feuilles, touffes, nuages, ciel] = recues;
  SOL.chemins.value = texture(chemins); SOL.grain.value = texture(grain, {rg: true, repete: true, ani: 2}); FEUILLES.page.value = texture(feuilles, {rg: true}); MATIERES.touffes.uniforms.uT.value = texture(touffes);
  CIEL.images.uFond.value = texture(ciel, {repete: true, loin: false}); CIEL.images.uNuages.value = texture(nuages, {repete: true, loin: false});
  RELIEF.G = paquet.relief; FEUILLES.uPal.value = paquet.palette.map(c => new THREE.Vector3(...c));
  brancherBlocs(); construireCiel(geometrie(paquet.montagnes));
  for (const o of paquet.mailles) {
    const g = geometrie(o), bloc = o.carreaux && carreaux(o.carreaux, o.i.BYTES_PER_ELEMENT, o.i.length), m = poserMaille(g, MATIERES[o.matiere], o.ordre, bloc);
    if (o.crete) poserMaille(g, MATIERES[o.crete], ORDRE.lisse, bloc);   // le même maillage, un pixel plus haut : la crête lissée
    if (o.cartes) { m.userData.cartes = Object.assign(o.cartes, {n: o.cartes.x.length, source: o.i.slice(), cles: new Float64Array(o.cartes.x.length)}); g.index.usage = THREE.DynamicDrawUsage; BLOCS.cartes.push(m); poserMaille(g, MATIERES.lisseFeuilles, ORDRE.lisse + 2); }
  }
  for (const p of paquet.panneaux) {
    const im = new THREE.DataTexture(p.image, p.w, p.h, THREE.RGBAFormat); im.minFilter = p.loin ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; im.magFilter = p.loin ? THREE.LinearFilter : THREE.NearestFilter; im.generateMipmaps = p.loin; im.needsUpdate = true;
    poserMaille(geometrie(p), matierePanneau(im), 0);
  }
  await etape("pose"); avancement(.8); await toutEnvoyer(); await etape("envoi");
  CHANTIER.ms = Math.round(performance.now() - t0); majAuto(); requestAnimationFrame(boucle);
  CHANTIER.pret = true; avancement(1);
  for (const f of CHANTIER.ensuite.splice(0)) { try { await f(); } catch (e) { console.error(e); } }
  if (CHANTIER.depart) { const m = CHANTIER.depart; CHANTIER.depart = null; commencer(m); }
}
/* tout part à la carte graphique avant le départ, maillage par maillage, dans une image de 4 × 4 points : rien n'accroche au premier coup de pédale */
async function toutEnvoyer() {
  const L = scene.children.filter(o => o.name === "decor" || o.name === "ciel"), enfants = scene.children, cible = new THREE.WebGLRenderTarget(4, 4); placer();
  for (let k = 0; k < L.length; k++) { scene.children = [L[k]]; renderer.setRenderTarget(cible); renderer.render(scene, camera); renderer.setRenderTarget(null); scene.children = enfants; avancement(.8 + .19 * (k + 1) / L.length); await souffler(); }
  cible.dispose();
}
(async () => {
  await null;   // toute la page est lue avant de commencer
  if (PARAMS.has("s") || PARAMS.has("fige")) {   // un essai à un endroit précis (?s=300) : sans passer par le menu
    await batirMonde(); $("charge").hidden = true; commencer(PARAMS.get("auto") === "0" ? "vraie" : "essai"); return;
  }
  $("charge").hidden = true; ouvrirMenu(); await new Promise(r => setTimeout(r, 120)); await batirMonde();
})().catch(e => { $("charge").hidden = false; $("charge").dataset.erreur = 1; $("charge").innerHTML = "<div class='boite'><p>Le petit col ne s'est pas chargé.</p><button onclick='location.reload()'>Réessayer</button></div>"; console.error(e); });
