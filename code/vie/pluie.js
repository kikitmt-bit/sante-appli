/* ============ la pluie, la route mouillée, l'arc-en-ciel, les flocons ============
   Le temps qu'il fait pendant une sortie sous l'ambiance « pluie » (temps.js) : une averse arrive, tombe plus ou moins fort, s'en va ; le soleil revient, la route sèche, et parfois un arc-en-ciel.
   Trois débuts possibles (PREVISIONS), des durées tirées au sort. Sous la neige : quelques flocons, une fois sur deux. La météo ne change que l'image et le son : ni la vitesse, ni la résistance.
   Tout tient en cinq dessins au plus : les gouttes (des traits, 2 000 triangles), leurs ronds sur la route, les flaques, le plafond de nuages, l'arc-en-ciel. Rien de tout cela n'est dessiné par beau temps.
     ?temps=averse, soleil, arc, neige : ce temps-là, tout de suite et pour toute la sortie. */
const TEMPS_VEUT = PARAMS.get("temps"), GOUTTES = 1000, FLOCONS = 760, RONDS = 72, FLAQUES = 64;
const entrePluie = ([a, b]) => a + (b - a) * Math.random();
/* une étape : combien de secondes [de, à], le gris du ciel, la pluie [de, à], l'arc-en-ciel : sa chance */
const ETAPES = {soleil: [[70, 170], 0, [0, 0]], couvre: [[16, 30], 1, [0, 0]], premieres: [[14, 30], 1, [.2, .35]], averse: [[45, 110], 1, [.7, 1]], calme: [[25, 60], 1, [.25, .5]], eclaircie: [[22, 34], .12, [.15, .3], .5]};
const PREVISIONS = [["soleil", "couvre", "premieres", "averse", "calme", "eclaircie"], ["averse", "eclaircie", "soleil", "couvre", "premieres", "averse", "eclaircie"], ["calme", "averse", "calme", "averse", "eclaircie", "soleil", "couvre", "averse", "calme", "eclaircie"]];
const PLUIE = {plan: [], etape: null, reste: 0, vise: {gris: 0, pluie: 0}, arcT: 0, attend: 0, arcVu: false, gouttes: null, flocons: null, ronds: null, flaques: null, plafond: null, arc: null, image: null, chute: new THREE.Vector3(), t: 0, m: 0, avant: new THREE.Vector3(), vit: new THREE.Vector3()};
const U_PLUIE = {uChute: {value: PLUIE.chute}, uMilieu: {value: new THREE.Vector3()}, uTrait: {value: new THREE.Vector3()}, uForce: {value: 0}, uDemi: IMAGE.demi, uHeure: {value: 0}};
const enPluie = () => AMBIANCE.vue === "pluie" && VIE.voulue !== false;
/* ---- les gouttes et les flocons : une boîte d'air qui suit la caméra ; une goutte qui en sort rentre par l'autre côté, là où elle ne se voit pas ---- */
function semer(n, o) {
  const P = new Float32Array(n * 12), C = new Float32Array(n * 8), I = new Uint16Array(n * 6), g = new THREE.BufferGeometry(); let q = 7; const h = () => (q = (q * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < n; i++) { const p = [h(), h(), h()]; for (let k = 0; k < 4; k++) { P.set(p, i * 12 + k * 3); C.set([k % 2 ? 1 : -1, k < 2 ? 0 : 1], i * 8 + k * 2); } I.set([0, 1, 2, 2, 1, 3].map(k => i * 4 + k), i * 6); }
  g.setAttribute("position", new THREE.BufferAttribute(P, 3)); g.setAttribute("coin", new THREE.BufferAttribute(C, 2)); g.setIndex(new THREE.BufferAttribute(I, 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5);
  return poserTemps(g, Object.assign({transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: U_PLUIE}, o), ORDRE.lisse + 6);
}
function poserTemps(g, o, ordre) { const m = new THREE.Mesh(g, matiere(o)); m.name = "temps"; m.renderOrder = ordre; m.frustumCulled = false; m.matrixAutoUpdate = false; m.visible = false; scene.add(m); return m; }
const BOITE_PLUIE = "const highp vec3 B = vec3(24., 12., 24.); uniform highp vec3 uChute, uMilieu, uTrait; uniform highp vec2 uDemi; uniform highp float uHeure; uniform mediump float uForce; attribute vec2 coin;";
const gouttes = () => semer(GOUTTES, {vertexShader: `${BOITE_PLUIE} varying float vA; varying float vX;
    void main() { highp vec3 p = (fract(position + (uChute - uMilieu) / B) - .5) * B + uMilieu; mat4 PV = projectionMatrix * viewMatrix; vec4 a = PV * vec4(p, 1.), b = PV * vec4(p + uTrait * (.75 + .5 * position.x), 1.); float d = a.w;
      if (min(a.w, b.w) < 1.2) { gl_Position = vec4(2., 2., 2., 1.); vA = 0.; vX = 0.; return; }
      vec2 n = (b.xy / b.w - a.xy / a.w) * uDemi; n = vec2(-n.y, n.x) / max(length(n), .01); vec4 q = coin.y < .5 ? a : b; float large = clamp(uDemi.y / 540. * 8.5 / d, .85, 2.2); q.xy += n * coin.x * large / uDemi * q.w; gl_Position = q;
      vX = coin.y; vA = (.30 + .22 * uForce) * smoothstep(1.2, 3., d) * (1. - smoothstep(9., 17., d)); }`,
  fragmentShader: "precision mediump float; varying float vA, vX; void main() { gl_FragColor = vec4(.87, .92, .96, vA * (1. - .65 * vX)); }"});
const flocons = () => semer(FLOCONS, {vertexShader: `${BOITE_PLUIE} varying vec2 vU; varying float vA;
    void main() { highp vec3 p = (fract(position + (uChute - uMilieu) / B) - .5) * B + uMilieu; highp float f = uHeure * (.7 + .6 * position.y) + position.x * 40.; p += vec3(sin(f), 0., cos(f * .8 + 1.)) * .22; vec4 q = viewMatrix * vec4(p, 1.); vU = vec2(coin.x, coin.y * 2. - 1.);
      vA = .92 * smoothstep(1.2, 2.6, -q.z) * (1. - smoothstep(9., 13., -q.z)); q.xy += vU * (.016 + .017 * position.z); gl_Position = projectionMatrix * q; }`,
  fragmentShader: "precision mediump float; varying vec2 vU; varying float vA; void main() { float r = length(vU); gl_FragColor = vec4(.97, .985, 1., vA * clamp((1. - r) * 3., 0., 1.)); }"});
/* ---- les ronds des gouttes sur le goudron : chacun a sa place et l'heure de sa naissance ---- */
function ronds() {
  const g = new THREE.BufferGeometry(), C = new Float32Array(RONDS * 8), I = new Uint16Array(RONDS * 6); for (let i = 0; i < RONDS; i++) { C.set([-1, -1, 1, -1, -1, 1, 1, 1], i * 8); I.set([0, 1, 2, 2, 1, 3].map(k => i * 4 + k), i * 6); }
  g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(RONDS * 12), 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute("ne", new THREE.BufferAttribute(new Float32Array(RONDS * 8), 2).setUsage(THREE.DynamicDrawUsage)); g.setAttribute("coin", new THREE.BufferAttribute(C, 2)); g.setIndex(new THREE.BufferAttribute(I, 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5);
  return poserTemps(g, {transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -12, uniforms: U_PLUIE, vertexShader: `attribute vec2 coin, ne; uniform highp float uHeure; varying vec2 vU; varying float vA;
    void main() { float a = clamp((uHeure - ne.x) / .42, 0., 1.); vU = coin; vA = (1. - a) * .55; vec4 q = viewMatrix * vec4(position + vec3(coin.x, 0., coin.y) * ne.y * (.25 + .75 * a), 1.); vA *= 1. - smoothstep(9., 20., -q.z); gl_Position = a < 1. ? projectionMatrix * q : vec4(2., 2., 2., 1.); }`,
    fragmentShader: "precision mediump float; varying vec2 vU; varying float vA; void main() { float r = length(vU); gl_FragColor = vec4(.88, .92, .95, vA * clamp((1. - r) * 6., 0., 1.) * smoothstep(.45, .75, r)); }"}, ORDRE.lisse + 4);
}
function rondsMaj(force) {
  const g = PLUIE.ronds.geometry, P = g.attributes.position, N = g.attributes.ne, t = U_PLUIE.uHeure.value, n = Math.round(RONDS * force); let neuf = false;
  for (let i = 0; i < n; i++) { if (t - N.array[i * 8] < .42 + (i % 7) * .03) continue; const s = S.s + entrePluie([-3.5, 13]), d = entrePluie([-entre(PISTE.GAUCHE, s), entre(PISTE.DROITE, s)]) * .96, a = pose(s, d); neuf = true;
    for (let k = 0; k < 4; k++) { P.array.set([a.x, a.y + .012, a.z], (i * 4 + k) * 3); N.array.set([t, .05 + .05 * Math.random()], (i * 4 + k) * 2); } }
  if (neuf) P.needsUpdate = N.needsUpdate = true;
}
/* ---- les flaques : jamais les mêmes d'une sortie à l'autre, au bord de la route, là où elle est plate ; deux tons, le ciel dedans ---- */
function flaques() {
  const K = 30, P = [], T = [], I = [], long = typeof M_ARRIVEE === "undefined" ? LONG : M_ARRIVEE; let n = 0;
  for (let e = 0; e < 4000 && n < FLAQUES; e++) {
    const s = (n + Math.random()) * long / FLAQUES, i = idx(s), g = PISTE.GAUCHE[i], r = PISTE.DROITE[i]; if (Math.abs(PISTE.PENTE[i] || 0) > .035) { if (e % 6 === 5) n++; continue; }
    const droite = Math.random() < .6, l = .13 + .17 * Math.random(), L = l * (2.6 + 2.6 * Math.random()), d = droite ? r - l - .05 : -g + l + .05, f = Math.random() * 6.28, b = P.length / 3; n++;
    const poser = (u, v, t) => { const a = pose(s + v, d + u); P.push(a.x, a.y + .014, a.z); T.push(t, v / L); }; poser(0, 0, 1);
    for (let k = 0; k < K; k++) { const a = k / K * 2 * Math.PI, o = 1 + .10 * Math.sin(a * 2 + f) + .10 * Math.sin(a * 3 + f * 2.3) + .05 * Math.sin(a * 5 + f), c = Math.cos(a), v = Math.sin(a), q = o * Math.pow(c * c * c * c + v * v * v * v, -.16); poser(c * l * q, v * L * q, 0); I.push(b, b + 1 + k, b + 1 + (k + 1) % K); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("bord", new THREE.Float32BufferAttribute(T, 2)); g.setIndex(I); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5);
  return poserTemps(g, {transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8, vertexShader: `${LUMIERE} attribute vec2 bord; varying vec2 vB; varying vec3 vC; varying float vS;
    void main() { vec3 d = position - cameraPosition; float l = length(d), f = pow(1. - clamp(-d.y / l, 0., 1.), 3.); vB = bord; vS = clamp((uMouille - .30) * 1.7, 0., 1.);
      vC = air(mix(mix(vec3(.26, .29, .33), vec3(.25, .275, .30), uGris), mix(vec3(.74, .80, .85), vec3(.70, .755, .785), uGris), .16 + .80 * f), l); gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`,
    fragmentShader: `precision mediump float; varying vec2 vB; varying vec3 vC; varying float vS; void main() { float s = 1. - vS, w = max(fwidth(vB.x), .02), a = clamp((vB.x - s) / w, 0., 1.), b = clamp((vB.x - s - .16) / w, 0., 1.); gl_FragColor = vec4(vC * mix(.90, 1., b), a * .85); }`}, ORDRE.lisse + 3);
}
/* ---- le plafond de nuages : il arrive par un côté du ciel, bosse après bosse ; et l'arc-en-ciel, en face du soleil, derrière les collines ---- */
function plafond() {
  const o = poserTemps(CIEL.dome.geometry, {side: THREE.BackSide, depthWrite: false, ...SUR_LE_CIEL, uniforms: {uI: {value: PLUIE.image}, uDecale: TEMPS.decale, uCote: {value: 0}},
    vertexShader: "varying highp vec2 vU; void main() { vU = vec2(uv.x + .5, (uv.y - .5) * 3.14159265); gl_Position = (projectionMatrix * viewMatrix * vec4(position + cameraPosition, 1.)).xyww; }",
    fragmentShader: `precision mediump float; uniform sampler2D uI; uniform highp float uDecale; uniform mediump float uGris, uCote; varying highp vec2 vU; void main() { float t = texture2D(uI, vec2(vU.x + uDecale, clamp(vU.y * 1.3642, .003, .997))).r;
      float k = uGris * 2.7 - .6 * (1. + cos(vU.x * 6.2831853 - uCote)) - (1. - t) * .45 - vU.y * .25; vec3 c = mix(vec3(.49, .54, .585), vec3(.735, .765, .78), t); c = mix(vec3(.70, .74, .755), c, smoothstep(-.01, .17, vU.y)); gl_FragColor = vec4(c, clamp(k * 5., 0., 1.)); }`}, ORDRE.ciel + .32); return fondDuCiel(o);
}
function arcEnCiel() {
  /* l'arc entier tient dans l'image, d'un pied à l'autre (Kiki, 25/12 : les deux premiers, grandeur nature, étaient coupés par le haut de l'écran) : plus petit et posé plus bas que le vrai */
  const N = 72, P = [], U = [], I = [], r0 = 18 * Math.PI / 180, r1 = 30.4 * Math.PI / 180;
  for (let i = 0; i <= N; i++) { const a = (i / N * 1.16 - .08) * Math.PI; for (const [k, r] of [[0, r0], [1, r1]]) { P.push(Math.cos(r) * 2700, Math.sin(r) * Math.sin(a) * 2700, Math.sin(r) * Math.cos(a) * 2700); U.push(k, i / N); } if (i < N) { const b = i * 2; I.push(b, b + 1, b + 2, b + 2, b + 1, b + 3); } }   // dans le repère de l'arc : x vers son centre
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5);
  return fondDuCiel(poserTemps(g, {side: THREE.DoubleSide, depthWrite: false, ...SUR_LE_CIEL, uniforms: {uArc: {value: 0}}, vertexShader: "varying highp vec2 vU; void main() { vU = uv; gl_Position = (projectionMatrix * modelViewMatrix * vec4(position, 1.)).xyww; }",
    fragmentShader: `precision mediump float; uniform float uArc; varying highp vec2 vU; void main() { float t = (1. - vU.x) * 6.2;   /* t : 0 au bord du dehors, 1 au bord du dedans ; au-delà, le ciel est un peu plus clair sous l'arc, comme en vrai */
      vec3 c = mix(vec3(.93, .56, .50), vec3(.97, .83, .55), smoothstep(.08, .42, t)); c = mix(c, vec3(.66, .85, .66), smoothstep(.36, .62, t)); c = mix(c, vec3(.55, .73, .91), smoothstep(.58, .80, t)); c = mix(c, vec3(.66, .60, .84), smoothstep(.78, .98, t));   /* des teintes passées, fondues l'une dans l'autre */
      float pied = abs(2. * vU.y - 1.), voile = (.42 + .58 * smoothstep(.10, .85, pied)) * mix(1., .62, vU.y) * smoothstep(1.02, .90, pied);   /* plus net vers les pieds, un côté plus que l'autre, presque effacé en haut : un voile, jamais un ruban */
      float bande = smoothstep(0., .34, t) * smoothstep(1.16, .74, t) * .50 * voile, clair = smoothstep(.8, 1.2, t) * smoothstep(6.2, 1.1, t) * .06; gl_FragColor = vec4(bande > clair ? c : vec3(.97, .97, .93), uArc * max(bande, clair)); }`}, ORDRE.ciel + .36));
}
/* où le mettre : en face du soleil, à cinquante degrés près, là où la route des prochaines trente secondes regarde le plus : on ne le manque pas */
/* le soleil est revenu dans notre dos, mais devant, la pluie n'est pas finie : l'arc se détache sur ce qui reste du gris */
/* d'où le verrait-on le mieux ? [part du temps où l'arc serait devant nous dans les 400 mètres qui viennent, son cap] : la route tourne, et l'on passait souvent devant sans le voir */
function regardArc() {
  const H = []; for (let d = 50; d < 450; d += 16) { const h = at(Math.min(S.s + d, VV ? LONG - 5 : 1e9)).h; H.push(Math.atan2(Math.cos(h), Math.sin(h)) * 180 / Math.PI); }
  let mieux = [-1, 32]; for (let az = -18; az <= 82; az += 5) { let n = 0; for (const r of H) n += Math.abs(((az - r) % 360 + 540) % 360 - 180) < 22; n = n / H.length - Math.abs(az - 32) * .0005; if (n > mieux[0]) mieux = [n, az]; } return mieux;
}
function placerArc() {
  const cap = regardArc()[1] * Math.PI / 180; PLUIE.arc.rotation.set(0, cap, 0); PLUIE.arcM = new THREE.Matrix4().makeRotationY(cap).multiply(new THREE.Matrix4().makeRotationZ(-16 * Math.PI / 180)); PLUIE.plafond.material.uniforms.uCote.value = cap + Math.PI;
}
/* préparés avant le départ, dans une image de 4 × 4 points : rien n'accroche à la première goutte */
function envoyerTemps(L) { const enfants = scene.children, avant = renderer.getRenderTarget(), cible = new THREE.WebGLRenderTarget(4, 4), V = L.map(o => o.visible); L.forEach(o => o.visible = true); scene.children = L; try { renderer.setRenderTarget(cible); renderer.render(scene, camera); } finally { renderer.setRenderTarget(avant); scene.children = enfants; L.forEach((o, i) => o.visible = V[i]); cible.dispose(); } }
/* qui sort sous la pluie : la part de sa chance d'un beau jour. Les canards adorent ; papillons et hirondelles attendent que ça passe */
const SOUS_LA_PLUIE = {canards: 1.8, cygnes: 1.2, heron: 2, herisson: 1, vaches: 1, moutons: 1, chevaux: .9, chevreuils: 1.3, renard: .8, corneilles: 1, grues: .5, lievre: .8, aviron: .4, train: 1.2, tracteur: .5, papillons: 0, hirondelles: 0, milan: 0, parapente: 0, ballon: 0, marmotte: .2, chat: .1, ecureuil: .3};
function chanceVie(nom, C) { const h = AMBIANCE.cle; if (h === "neige" && METEO.neige && /^(parapente|ballon|milan)$/.test(nom)) return 0; if (h !== "pluie") return C[h]; const k = METEO.gris.value > .4 || /^(parapente|ballon)$/.test(nom) ? nom in SOUS_LA_PLUIE ? SOUS_LA_PLUIE[nom] : .5 : 1; return (C.jour || 0) * k; }
/* ---- au départ ---- */
async function pluieDepart() {
  const P = PLUIE, h = AMBIANCE.vue; P.plan = []; P.etape = null; P.arcT = 0; P.attend = 0; P.arcVu = false; METEO.pluie = METEO.arc = 0; METEO.gris.value = METEO.mouille.value = 0;
  METEO.neige = h === "neige" && VIE.voulue ? TEMPS_VEUT === "neige" ? .9 : PARAMS.has("diag") || Math.random() < .5 ? 0 : entrePluie([.35, 1]) : 0; if (METEO.neige && !P.flocons) { P.flocons = flocons(); envoyerTemps([P.flocons]); }
  if (!enPluie()) return; P.prete = P.prete || (async () => { P.image = texture(await bitmap(await lireFichier("vie-ciel-couvert.webp", () => {}, DOSSIER_COUREUR)), {rg: true, repete: true, loin: false}); P.plafond = plafond(); P.arc = arcEnCiel(); P.arc.matrixAutoUpdate = false; P.gouttes = gouttes(); P.ronds = ronds(); })();
  try { await P.prete; } catch (e) { P.prete = null; return console.warn("la nature : pas de pluie,", e); } if (!enPluie()) return;   // deux départs coup sur coup attendent la même image
  if (P.flaques) { scene.remove(P.flaques); P.flaques.geometry.dispose(); P.flaques.material.dispose(); } P.flaques = flaques();
  envoyerTemps([P.plafond, P.arc, P.gouttes, P.ronds, P.flaques]); P.plan = [...parmi(PREVISIONS)]; suivante(true);
  if (TEMPS_VEUT) { const [g, p, m, a] = {averse: [1, 1, 1, 0], soleil: [0, 0, .8, 0], arc: [.25, .12, 1, 1]}[TEMPS_VEUT] || [0, 0, 0, 0]; P.vise = {gris: g, pluie: p}; P.reste = 1e9; METEO.gris.value = g; METEO.pluie = p; METEO.mouille.value = m; METEO.arc = a; if (a) { P.arcT = 1e9; placerArc(); } }
}
function suivante(debut) {
  const P = PLUIE; if (!P.plan.length) P.plan = [...PREVISIONS[0]]; const e = P.etape = P.plan.shift(), [d, g, p, arc] = ETAPES[e]; P.reste = entrePluie(d) * (debut && e === "soleil" ? .45 : 1); P.vise = {gris: arc ? Math.max(g, .25) : g, pluie: entrePluie(p)}; P.plafond.material.uniforms.uCote.value = Math.random() * 6.283;
  if (debut) { METEO.gris.value = g; METEO.pluie = P.vise.pluie; METEO.mouille.value = Math.min(1, P.vise.pluie * 1.3); } if (arc && !P.arcVu && Math.random() < arc && regardArc()[0] > .25) { P.arcVu = true;   /* un seul par sortie */ P.arcT = entrePluie([70, 110]); placerArc(); }
}
/* ---- à chaque image ---- */
const vers = (a, b, dt, t) => a + (b - a) * (1 - Math.exp(-dt / t));
function pluieMaj(dt) {
  const P = PLUIE, M0 = METEO, roule = !!S.mode, oui = roule && enPluie() && P.flaques, neige = roule && AMBIANCE.vue === "neige" && M0.neige > 0 && VIE.voulue;
  if (oui) {
    if ((P.reste -= dt) < 0) { if (P.plan[0] === "eclaircie" && P.attend < 4 && !P.arcVu && regardArc()[0] < .4) { P.attend++; P.reste = 8; } else { P.attend = 0; suivante(); } }   // l'éclaircie attend un peu que la route tourne du bon côté
    const g = M0.gris; g.value += clamp(P.vise.gris - g.value, -dt / 17, dt / 15); const but = P.vise.pluie * (.82 + .18 * Math.sin(P.t * .21)); M0.pluie = vers(M0.pluie, g.value > .75 || but < M0.pluie ? but : 0, dt, 5); if (M0.pluie < .012 && !P.vise.pluie) M0.pluie = 0;
    M0.mouille.value = TEMPS_VEUT ? M0.mouille.value : clamp(M0.mouille.value + dt * (M0.pluie > .03 ? M0.pluie / 16 : -(1.3 - g.value) / 150), 0, 1); P.arcT -= dt; M0.arc = vers(M0.arc, P.arcT > 0 && g.value < .55 ? 1 : 0, dt, 7);
  }
  AMBIANCES.pluie.ombre = 1 - .75 * M0.gris.value; const force = oui ? M0.pluie : neige ? M0.neige : 0, mode = neige ? P.flocons : P.gouttes;
  for (const o of [P.gouttes, P.flocons]) if (o) { o.visible = o === mode && force > .02; if (o.visible) o.geometry.setDrawRange(0, 6 * Math.round((o === P.flocons ? FLOCONS : GOUTTES) * Math.min(1, .12 + .88 * force))); }
  if (P.ronds) P.ronds.visible = !!oui && force > .05; if (P.flaques) P.flaques.visible = !!oui && M0.mouille.value > .3; if (P.plafond) P.plafond.visible = !!oui && M0.gris.value > .02; if (P.arc) P.arc.visible = !!oui && M0.arc > .02;
  if (CIEL.dome) CIEL.dome.visible = !(P.plafond && P.plafond.visible && M0.gris.value > .985);   // tout est couvert : le ciel d'au-dessus ne se peint plus
  if (!oui && !neige) return; const c = camera.position, A = P.avant; camera.getWorldDirection(A); A.y = 0; A.normalize(); P.t += dt; U_PLUIE.uHeure.value = P.t % 3600; U_PLUIE.uForce.value = force;
  if (force > .02) {   // le vent de la chute, et la vitesse de la caméra : plus on va vite, plus les traits se couchent
    const v = P.vit; if (P.camera && dt > 0) { v.subVectors(c, P.camera).divideScalar(dt); if (v.length() > 25) v.set(0, 0, 0); } P.camera = (P.camera || new THREE.Vector3()).copy(c); const w = neige ? 1.1 : .5 + 1.6 * TEMPS.vent.value, k = TEMPS.cap || 0, chute = neige ? -1.15 : -9.5, B = [24, 12, 24], x = Math.cos(k) * w, z = Math.sin(k) * w;
    P.chute.set((P.chute.x + x * dt) % B[0], (P.chute.y + chute * dt) % B[1], (P.chute.z + z * dt) % B[2]); U_PLUIE.uMilieu.value.copy(c).addScaledVector(A, 8); P.lisse = P.lisse || new THREE.Vector3(); P.lisse.lerp(v, 1 - Math.exp(-dt / .25)); U_PLUIE.uTrait.value.set(x - P.lisse.x, chute - P.lisse.y, z - P.lisse.z).multiplyScalar(-.036);
  }
  if (P.ronds && P.ronds.visible) rondsMaj(force); if (P.arc && P.arc.visible) { P.arc.matrix.copy(P.arcM).setPosition(c); P.arc.matrixWorld.copy(P.arc.matrix); P.arc.material.uniforms.uArc.value = M0.arc; }
}
