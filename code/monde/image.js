/* ============ l'image : la carte graphique, la caméra, la taille ============ */
const VUE = LEGER ? {brume: 260, loin: 1000} : {brume: 400, loin: 1000};   // la brume est pleine à « brume » mètres ; la caméra s'arrête à « loin »
/* les vrais bords lissés (29/12 ; LISSE, fabriquer.py : quels niveaux ; ?msaa=1 ou 0) : la toile garde quatre échantillons par point, les bords des triangles se fondent tout seuls ; une plante découpée dit quelle part du point elle couvre (fondu, matieres.js). Les liserés « lisse… » ne servent plus.
   Mesuré sur le vélo : 1,7 à 6 millions de tours par image, dont 1,5 à 2 pour le contour des plantes ; sans lui, l'image grésille presque autant qu'avant (petit col). Jamais dans une image à part : là, il coûtait 23 ms */
const MSAA = PARAMS.has("msaa") ? PARAMS.get("msaa") !== "0" : LISSE > 0;
const canvas = $("c"), renderer = new THREE.WebGLRenderer({canvas, antialias: MSAA, alpha: false, stencil: true, powerPreference: "high-performance"});
renderer.setPixelRatio(1); if (LEGER) renderer.debug.checkShaderErrors = false;
renderer.setClearColor(0x327AB5); renderer.getContext().depthRange(0, .99);   // le reste est au ciel (ciel.js, fondDuCiel)
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(52, 1.6, .5, VUE.loin);
scene.autoUpdate = false;   // les places sont mises à jour par placer()
/* l'ordre de dessin : ce qui cache d'abord, le ciel en dernier (il ne reste que les points encore vides) */
const ORDRE = {cycliste: -3, feuilles: -2, troncs: -1, route: 1, terrain: 3, montagnes: 9, ciel: 10, eclat: 12, lisse: 20};

/* la taille de l'image : celle de l'écran ; FINESSE.cran = 1 : un sixième de moins, quand l'écran ne suit pas (ecrans/ecran.js) ; ?h=720 : choisie */
const FINESSE = {cran: 0}, IMAGE = {w: 0, h: 0, demi: {value: new THREE.Vector2(960, 540)}, taille: {value: new THREE.Vector2(1920, 1080)}};
function tailleImage() {
  const w = Math.max(1, innerWidth), h = Math.max(1, innerHeight), asp = clamp(w / h, .4, 2.6), voulu = +PARAMS.get("h");
  const petit = voulu ? clamp(voulu, 240, 1080) : Math.round(Math.min(w, h) * (devicePixelRatio || 1) * (FINESSE.cran > 0 ? 5 / 6 : 1));
  return asp >= 1 ? [Math.round(petit * asp), petit, asp] : [petit, Math.round(petit / asp), asp];
}
function tailleEcran() {
  const [w, h, asp] = tailleImage(); IMAGE.w = w; IMAGE.h = h; IMAGE.demi.value.set(w / 2, h / 2); IMAGE.taille.value.set(w, h);
  renderer.setSize(w, h, false); camera.aspect = asp; camera.updateProjectionMatrix();
}
addEventListener("resize", tailleEcran); tailleEcran();

/* les places des objets : seulement ce qui se voit ; un cycliste qui vient d'être posé a déjà les siennes (aJour : coureur.js, peloton.js) */
function placer() { for (const o of scene.children) { if (!o.visible) continue; if (o.aJour) { o.aJour = false; continue; } o.updateMatrixWorld(); } }
function dessiner() {
  camera.updateMatrixWorld(); suivreCiel(); majBlocs(camera); majVelos(); envoyerLueurs(); placer(); grainVitesse(); renderer.render(scene, camera);
  if (LEGER) renderer.getContext().flush();   // l'image part tout de suite à la carte graphique du vélo
}
