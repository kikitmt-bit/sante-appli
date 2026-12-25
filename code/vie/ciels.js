/* ============ le ciel et le vent : jamais deux fois le même temps ============
   Cinq ciels (coureur/vie-ciel-….webp, dessinés par atelier/vie_ciels.py) en plus de celui de l'heure : beau, pommelé, voiles, pur, et couvert pour la pluie.
   Un seul dessin sans couleur par ciel : la carte graphique le peint une fois aux couleurs de l'heure, dans une image, avant le départ ; ensuite il ne coûte rien de plus que l'ancien.
   Les nuages avancent, ou pas : cela se tire au sort à chaque sortie (`bouge`). Souvent ils ne bougent pas du tout, ou presque pas ; de temps en temps ils glissent d'un degré par minute, et une demi-heure plus tard
   le ciel a changé (Kiki, 25/12 : « il faut pas que ça donne une règle absolue, à régler avec parcimonie »). Un circuit peut avoir sa façon à lui : NUAGES_DU_CIRCUIT. Leur ombre passe sur les prés à la même allure, les arbres et les herbes bougent. Les matières du décor restent où elles sont (code/monde) : on y ajoute ces quelques mots d'ici.
     ?ciel=beau : celui-là. ?vie=0, ou l'option « La nature » coupée : l'ancien ciel, immobile. */
const CLE_CIEL = "bulle_vie_ciel", CIEL_VEUT = PARAMS.get("ciel");
const TEMPS = {temps: {value: 0}, vent: {value: 0}, decale: {value: 0}, passe: {value: new THREE.Vector2()}, ombre: {value: 0}, force: 1, cible: null, base: null, nom: "origine", vues: 0, suivant: null, file: Promise.resolve()};
/* chance : par ambiance ; vent : la force de la brise ; ombre : celle des nuages sur les prés ; vite : le chemin des nuages au plus vite, en degrés par seconde ; bouge : la chance qu'ils soient immobiles, qu'ils bougent à peine (le quart), qu'ils avancent */
const CIELS_VIE = {
  origine: {chance: JOURNEE(2, 3, 2.5, 1, 2), vent: .8, ombre: .10, vite: .014, bouge: [5, 4, 1]},
  beau: {chance: JOURNEE(3, 0, 2, 2, 1.5), vent: 1, ombre: .14, vite: .018, bouge: [3, 4, 3]},
  pommele: {chance: JOURNEE(2, 1, 3, 1, 1), vent: .6, ombre: .06, vite: .014, bouge: [5, 4, 1]},
  voiles: {chance: JOURNEE(2, .5, 3, 1.2, 2), vent: 1.3, ombre: 0, vite: .022, bouge: [3, 4, 3]},
  pur: {chance: JOURNEE(1.6, 1.5, 1.5, 3, 2), vent: .35, ombre: 0, vite: .012, bouge: [8, 2, 0]}
};
/* un circuit où le ciel est toujours immobile : [1, 0, 0] ; où il court : [0, 0, 1] ; rien d'écrit : chaque ciel fait comme ci-dessus.   ?nuages=0, .25 ou 1 : pour voir */
const NUAGES_DU_CIRCUIT = {}, NUAGES_VEUT = PARAMS.get("nuages");
/* les nuages de chaque heure : les deux tons, l'or du soleil (sa hauteur, sa couleur, sa force), la brume qui monte (sa couleur, jusqu'où), leur force : les nombres d'atelier/ambiances.py */
const TEINTES_CIEL = {
  jour: [[.886, .835, .804], [1, .965, .835], .5, [1, .88, .62], .25, null, 1], brume: [[.835, .872, .876], [.95, .945, .91], .27, [1, .90, .66], .42, [[.885, .895, .86], .42], .75],
  soir: [[.52, .31, .50], [1, .68, .46], .143, [1, .60, .26], .9, null, 1], nuit: [[.058, .097, .18], [.16, .222, .348], .183, [.25, .33, .5], .5, null, 1],
  neige: [[.735, .80, .885], [.965, .98, 1], .40, [1, .95, .84], .22, [[.87, .91, .95], .10], 1]
};
/* ---- quelques mots de plus dans les matières ---- */
const BRISE = `uniform highp float uHeure; uniform float uSouffle, uNuee; uniform highp vec2 uPasse;
  float nuee(vec2 p) { p += uPasse; return uNuee * smoothstep(.18, .50, sin(p.x * .023 + 1.7 * sin(p.y * .015)) * sin(p.y * .021 + 1.5 * sin(p.x * .012 + .8))); }\n`;
const U_BRISE = {uHeure: TEMPS.temps, uSouffle: TEMPS.vent, uNuee: TEMPS.ombre, uPasse: TEMPS.passe};
function ajouterMots(m, ou, mots) {   // chaque ancien mot doit s'y trouver ; sinon la matière reste comme elle était
  if (!m) return false; let s = m[ou]; for (const [a, b] of mots) { if (!s.includes(a)) { console.warn("la nature : une matière a changé,", a.slice(0, 60)); return false; } s = s.replace(a, b); }
  m[ou] = s; return true;
}
for (const nom of ["sol", "lisseRoute", "lisseCretes"]) if (MATIERES[nom] && ajouterMots(MATIERES[nom], "vertexShader", [["attribute vec4 aSoleil;", BRISE + "attribute vec4 aSoleil;"], ["teinterSol(s, loin, vHerbe, vClair, vOmbre, vVoile);", "teinterSol(s, loin, vHerbe, vClair, vOmbre, vVoile); float nue = nuee(ici.xz); vClair *= 1. - nue; vOmbre *= 1. - nue * .5;"]])) Object.assign(MATIERES[nom].uniforms, U_BRISE);
for (const nom of ["feuilles", "lisseFeuilles"]) if (ajouterMots(MATIERES[nom], "vertexShader", [["varying float vLoin;", BRISE + "varying float vLoin;"], ["q.x += offset.x;", `float nue = nuee(position.xz) * .7 * (1. - smoothstep(60., 320., vLoin)); cA *= 1. - nue; cB *= 1. - nue; cC *= 1. - nue;
    highp float ph = position.x * .31 + position.z * .23; q.x += offset.x + uSouffle * .012 * offset.y / (1. + .1 * offset.y) * (sin(uHeure * 1.15 + ph) + .45 * sin(uHeure * 2.3 + ph * 1.7) + .30 * sin(uHeure * 3.1 + ph + offset.x * .8));`]])) Object.assign(MATIERES[nom].uniforms, U_BRISE);
if (ajouterMots(MATIERES.touffes, "vertexShader", [["attribute vec3 aC;", BRISE + "attribute vec3 aC;"], ["+ vec3(0., aC.y * aS.y, 0.);", "+ vec3(0., aC.y * aS.y, 0.) + r * uSouffle * .055 * aC.y * aS.y * (sin(uHeure * 1.9 + position.x * .5 + position.z * .4) + .5 * sin(uHeure * 3.7 + position.x * 1.3));"]])) Object.assign(MATIERES.touffes.uniforms, U_BRISE);
/* le ciel : les nuages tournent très lentement ; le soleil, la lune et les étoiles passent derrière */
{ const batir0 = construireCiel, ciel0 = ciel;
  construireCiel = (...a) => { batir0(...a);
    if (ajouterMots(CIEL.dome.material, "fragmentShader", [["uniform sampler2D uFond, uNuages;", "uniform sampler2D uFond, uNuages; uniform highp float uDecale;"], ["vec2(vU.x, vU.y / .7330383)", "vec2(vU.x + uDecale, vU.y / .7330383)"]])) CIEL.dome.material.uniforms.uDecale = TEMPS.decale;
    ajouterMots(CIEL.eclat.material, "fragmentShader", [["varying vec2 vU;", "varying vec2 vU; uniform mediump float uGris;"], ["* .6), 1.);", "* .6) * (1. - uGris), 1.);"]]);
    if (ajouterMots(CIEL.astre.material, "vertexShader", [["uniform float uAz;", "uniform float uAz, uDecale;"], ["vN = vec2((a + uAz) / 6.2831853,", "vN = vec2((a + uAz) / 6.2831853 + uDecale,"]])) CIEL.astre.material.uniforms.uDecale = TEMPS.decale; };
  ciel = (...a) => { ciel0(...a); if (CIEL.etoiles && ajouterMots(CIEL.etoiles.material, "vertexShader", [["attribute float eclat;", "attribute float eclat; uniform sampler2D uNuages; uniform highp float uDecale;"], ["gl_PointSize = vP; }", "highp float az = atan(-position.z, position.x) / 6.2831853; vec2 q = vec2(az + uDecale, asin(position.y / 2900.) / .7330383); float n = q.y < 1. ? texture2D(uNuages, q).a : 0.; if (n > .35) vP = 0.; gl_PointSize = vP; }"]])) Object.assign(CIEL.etoiles.material.uniforms, {uDecale: TEMPS.decale, uNuages: CIEL.images.uNuages}); }; }
/* ---- choisir et peindre ---- */
function tirerCiel() {
  const h = AMBIANCE.cle; if (CIEL_VEUT && CIELS_VIE[CIEL_VEUT]) return CIEL_VEUT; if (!VIE.voulue || PARAMS.has("diag")) return "origine";
  const avant = lireReglage(CLE_CIEL, "") || ""; return auSort(Object.entries(CIELS_VIE).map(([k, c]) => [k, (c.chance[h === "pluie" ? "jour" : h] || 0) * (k === avant ? .12 : 1)]).filter(l => l[1] > 0)) || "origine";
}
async function peindreCiel(nom) {
  const N = CIEL.images.uNuages, h = AMBIANCE.vue || AMBIANCE.cle; if (!TEMPS.cible || N.value !== TEMPS.cible.texture) { if (TEMPS.base && TEMPS.base !== N.value) TEMPS.base.dispose(); TEMPS.base = N.value; }
  if (nom !== "origine") {
    const im = texture(await bitmap(await lireFichier(`vie-ciel-${nom}.webp`, () => {}, DOSSIER_COUREUR)), {repete: true, loin: false}); if (h !== (AMBIANCE.vue || AMBIANCE.cle)) { im.dispose(); return; }
    if (!TEMPS.cible) { TEMPS.cible = new THREE.WebGLRenderTarget(4096, 768, {depthBuffer: false, stencilBuffer: false, wrapS: THREE.RepeatWrapping}); }
    const [sombre, clair, haut, or, k, brume, force] = TEINTES_CIEL[h] || TEINTES_CIEL.jour, v = c => new THREE.Vector3(...c), g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
    const m = matiere({depthTest: false, depthWrite: false, uniforms: {uI: {value: im}, a: {value: v(sombre)}, b: {value: v(clair)}, o: {value: v(or)}, r: {value: v(brume ? brume[0] : [0, 0, 0])}, p: {value: new THREE.Vector4(haut, k, brume ? brume[1] : 0, force)}}, vertexShader: "varying vec2 vU; void main() { vU = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }",
      fragmentShader: `precision highp float; uniform sampler2D uI; uniform vec3 a, b, o, r; uniform vec4 p; varying vec2 vU; void main() { vec4 t = texture2D(uI, vU); float y = vU.y * .7330383, x = (fract(vU.x - .5888889 + .5) - .5) * 6.2832 * cos(y), z = y - p.x; vec3 n = mix(a, b, t.r) + o * exp(-(x * x + z * z) * 5.) * .35 * p.y;
        if (p.z > 0.) n = mix(n, r, 1. - smoothstep(0., p.z, y)); float f = t.a * p.w; gl_FragColor = vec4(min(n, 1.) * f, f); }`}), o = new THREE.Mesh(g, m), sc = new THREE.Scene(); o.frustumCulled = false; sc.add(o);
    const gl = renderer.getContext(), avant = renderer.getRenderTarget(); renderer.setRenderTarget(TEMPS.cible); renderer.render(sc, camera); renderer.setRenderTarget(avant); im.dispose(); if (im.image.close) im.image.close(); g.dispose(); m.dispose(); N.value = TEMPS.cible.texture; if (TEMPS.base) TEMPS.base.dispose();   // l'ancienne quitte la carte graphique ; elle y revient si on la redemande
  } else if (TEMPS.base) N.value = TEMPS.base;
  TEMPS.nom = nom; const C = CIELS_VIE[nom], [fixe, peu, oui] = NUAGES_DU_CIRCUIT[CLE_CIRCUIT] || C.bouge; TEMPS.allure = NUAGES_VEUT !== null ? +NUAGES_VEUT || 0 : auSort([[0, fixe], [.25, peu], [1, oui]].filter(l => l[1] > 0)); TEMPS.sens = Math.random() < .5 ? -1 : 1; TEMPS.decale.value = h === "nuit" && nom === "origine" ? 0 : (Math.random() - .5) * (nom === "origine" ? .02 : 1); TEMPS.cap = Math.random() * 6.283; TEMPS.passe.value.set(Math.random() * 600, Math.random() * 600);
  TEMPS.force = VIE.voulue ? C.vent * (.7 + .6 * Math.random()) : 0; if (h === "brume") TEMPS.force *= .35; TEMPS.nuee = VIE.voulue && !PARAMS.has("diag") || CIEL_VEUT ? C.ombre * (h === "nuit" ? .6 : h === "brume" ? 0 : 1) : 0;
}
function changerCiel() { TEMPS.file = TEMPS.file.then(async () => { const n = tirerCiel(); if (n !== TEMPS.nom || TEMPS.pour !== AMBIANCE.cle) await peindreCiel(n); TEMPS.pour = AMBIANCE.cle; if (!CIEL_VEUT && !PARAMS.has("diag")) ecrireReglage(CLE_CIEL, n); }).catch(e => console.warn("la nature : le ciel,", e)); return TEMPS.file; }
{ const eclairer0 = eclairerMonde; eclairerMonde = () => { eclairer0(); changerCiel(); };   // à la fin de la lecture du monde, et à chaque changement d'heure
  const menu0 = ouvrirMenu; ouvrirMenu = (...a) => { const r = menu0(...a); if (CHANTIER.pret) changerCiel(); return r; }; }   // et pour la sortie d'après
/* ---- à chaque image ---- */
function cielMaj(dt) {
  if (!VIE.voulue) { TEMPS.vent.value = TEMPS.ombre.value = 0; return; } const t = TEMPS.temps.value += dt, C = CIELS_VIE[TEMPS.nom], va = Math.max(TEMPS.allure || 0, METEO.pluie > .05 ? .25 : 0);   /* sous l'averse, ils avancent toujours un peu */ TEMPS.decale.value += (TEMPS.sens || 1) * C.vite * va / 360 * dt;
  TEMPS.vent.value = PARAMS.has("diag") && !CIEL_VEUT ? 0 : TEMPS.force * (1 + .7 * METEO.pluie) * (.75 + .35 * Math.sin(t * .13) + .25 * Math.sin(t * .31 + 1.3)); TEMPS.ombre.value = (TEMPS.nuee || 0) * (1 - METEO.gris.value); const v = 4.5 * va * dt; TEMPS.passe.value.x += Math.cos(TEMPS.cap || 0) * v; TEMPS.passe.value.y += Math.sin(TEMPS.cap || 0) * v;
}
