/* ============ trois petites choses rares : l'étoile filante, l'avion et sa traînée, les lucioles ============
   Le haut de l'image est à 0,30 radian : tout passe plus bas. Une étoile filante, la nuit : un trait, moins d'une seconde, deux ou trois par sortie, toujours là où l'on regarde. Un avion très haut, une sortie sur six : un point blanc qui avance à peine, et derrière lui une traînée qui s'efface.
   Des lucioles, une nuit sur trois, à la lisière, hors du phare : une douzaine de lueurs chaudes qui s'allument et s'éteignent très lentement (dix secondes) ; rien ne clignote. Un dessin chacune, et seulement quand on les voit.
     ?vie=etoile, avion, lucioles : à coup sûr, tout de suite. */
const RARETES = {etoile: null, avion: null, lucioles: null, dansEtoile: 1e9, tEtoile: -1, avionDans: 1e9, tAvion: -1, coin: null, veille: false, t: 0};
const N_LUCIOLES = 13, N_TRAIT = 20, DUREE_AVION = 75;
const dirCiel = (az, h, r = 2750) => new THREE.Vector3(Math.cos(h) * Math.cos(az) * r, Math.sin(h) * r, -Math.cos(h) * Math.sin(az) * r);
/* un ruban dans le ciel, de a à b (azimut, hauteur, en radians) ; il passe derrière les nuages (leur image dit où ils sont) */
function ruban(couleur, force) {
  const g = new THREE.BufferGeometry(), I = []; g.setAttribute("position", new THREE.BufferAttribute(new Float32Array((N_TRAIT + 1) * 6), 3).setUsage(THREE.DynamicDrawUsage)); const U = []; for (let i = 0; i <= N_TRAIT; i++) { U.push(i / N_TRAIT, -1, i / N_TRAIT, 1); if (i < N_TRAIT) I.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3); }
  g.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5);
  return fondDuCiel(poserTemps(g, {side: THREE.DoubleSide, depthWrite: false, ...SUR_LE_CIEL, uniforms: {uNuages: CIEL.images.uNuages, uDecale: TEMPS.decale, uA: {value: 0}, uMode: {value: 0}, uC: {value: new THREE.Vector3(...couleur)}},
    vertexShader: "varying vec2 vU; varying highp vec2 vN; uniform highp float uDecale; void main() { vU = uv; vN = vec2(atan(-position.z, position.x) / 6.2831853 + uDecale, asin(normalize(position).y) / .7330383); gl_Position = (projectionMatrix * viewMatrix * vec4(position + cameraPosition, 1.)).xyww; }",
    fragmentShader: `precision mediump float; uniform sampler2D uNuages; uniform float uA, uMode; uniform vec3 uC; varying vec2 vU; varying highp vec2 vN; void main() { float n = vN.y < 1. ? texture2D(uNuages, vN).a : 0., y = abs(vU.y), a = uMode < .5 ? vU.x * vU.x * (1. - smoothstep(vU.x * .55 - .02, vU.x + .02, y)) : smoothstep(0., .75, vU.x) * (1. - smoothstep(.55, 1., y)) * .8;
      gl_FragColor = vec4(uC, a * uA * (1. - n) * ${force.toFixed(2)}); }`}, ORDRE.ciel + .34));
}
function tendre(m, a, b, l0, l1) {   // l0, l1 : demi-largeurs au bout et à la tête, en radians
  const P = m.geometry.attributes.position, n = Math.hypot((b[0] - a[0]) * Math.cos(b[1]), b[1] - a[1]) || 1, u = -(b[1] - a[1]) / n, v = (b[0] - a[0]) / n * Math.cos(b[1]);
  for (let i = 0; i <= N_TRAIT; i++) { const k = i / N_TRAIT, z = a[0] + (b[0] - a[0]) * k, h = a[1] + (b[1] - a[1]) * k, l = l0 + (l1 - l0) * k; for (const c of [-1, 1]) dirCiel(z + u * l * c / Math.cos(h), h + v * l * c).toArray(P.array, (i * 2 + (c + 1) / 2) * 3); } P.needsUpdate = true;
}
const toutDroit = () => { const c = at(S.s).h; for (let k = 1; k < 9; k++) if (Math.abs(Math.sin((at(S.s + k * 16).h - c) / 2)) > .2) return false; return true; };   // la route regarde du même côté sur 130 m : on aura le temps de le voir
const azCamera = () => { const d = camera.getWorldDirection(new THREE.Vector3()); return Math.atan2(-d.z, d.x); };
/* ---- les lucioles : des lueurs rondes, un cœur clair et un halo ---- */
function lucioles() {
  const n = N_LUCIOLES, g = new THREE.BufferGeometry(), C = [], H = [], I = []; for (let i = 0; i < n; i++) { const h = [Math.random(), Math.random(), Math.random()]; for (let k = 0; k < 4; k++) { C.push(k % 2 ? 1 : -1, k < 2 ? -1 : 1); H.push(...h); } I.push(...[0, 1, 2, 2, 1, 3].map(k => i * 4 + k)); }
  g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 12), 3)); g.setAttribute("coin", new THREE.Float32BufferAttribute(C, 2)); g.setAttribute("sort", new THREE.Float32BufferAttribute(H, 3)); g.setIndex(I); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5);
  return poserTemps(g, {transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: {uHeure: {value: 0}}, vertexShader: `attribute vec2 coin; attribute vec3 sort; uniform highp float uHeure; varying vec2 vU; varying float vA;
    void main() { vU = coin; highp float t = uHeure * (.22 + .2 * sort.x) + sort.y * 50.; vec3 p = position + vec3(sin(t) + .5 * sin(t * 1.7 + 2.), .30 * sin(t * 1.3 + sort.z * 9.), cos(t * .8 + 1.) + .4 * cos(t * 2.1)) * .7; vec4 q = viewMatrix * vec4(p, 1.); float d = -q.z;
      float r = clamp(.35 + .9 * sin(uHeure * (.55 + .3 * sort.z) + sort.x * 40.), 0., 1.); vA = r * r * (3. - 2. * r) * smoothstep(75., 45., d) * smoothstep(1.5, 4., d); q.xy += coin * (.20 + d * .0045); gl_Position = projectionMatrix * q; }`,
    fragmentShader: "precision mediump float; varying vec2 vU; varying float vA; void main() { float r = length(vU), h = max(0., 1. - r); gl_FragColor = vec4(mix(vec3(.62, .80, .20), vec3(1., .96, .55), smoothstep(.55, .85, h)) * vA * (h * h * h * .42 + .95 * smoothstep(.72, .90, h)), 1.); }"}, ORDRE.lisse + 5);
}
function semerLucioles(l) {
  const P = RARETES.lucioles.geometry.attributes.position; for (let i = 0; i < N_LUCIOLES; i++) { let x, z, e = 0; do { const a = Math.random() * 6.283, r = .5 + 4.5 * Math.sqrt(Math.random()); x = l.x + Math.cos(a) * r; z = l.z + Math.sin(a) * r; } while (++e < 12 && surLaRoute(l, x, z)); const y = hauteur(x, z) + .3 + 1.1 * Math.random(); for (let k = 0; k < 4; k++) P.setXYZ(i * 4 + k, x, y, z); } P.needsUpdate = true; RARETES.coin = l;
}
const surLaRoute = (l, x, z) => { for (let m = -14; m <= 14; m += 2) { const a = at(l.s + m); if (Math.hypot(a.x - x, a.z - z) < 4.6) return true; } return false; };
/* ---- au départ, puis à chaque image ---- */
function lueursDepart() {
  const L = RARETES, h = AMBIANCE.vue, muet = PARAMS.has("diag") && !VIE_VEUT; L.tEtoile = L.tAvion = -1; L.coin = null; L.veille = false; L.dansEtoile = L.avionDans = 1e9; for (const o of [L.etoile, L.avion, L.lucioles]) if (o) o.visible = false; if (!VIE.voulue || muet) return;
  if (h === "nuit") { L.dansEtoile = VIE_VEUT === "etoile" ? 2 : 40 + 160 * Math.random(); L.etoile = L.etoile || ruban([.93, .96, 1], 1); L.veille = VIE_VEUT === "lucioles" || !VIE_VEUT && Math.random() < .34; if (L.veille) L.lucioles = L.lucioles || lucioles(); }
  else if (/^(jour|soir|pluie|neige)$/.test(h) && (VIE_VEUT === "avion" || !VIE_VEUT && Math.random() < .17)) { L.avionDans = VIE_VEUT ? 1 : 30 + 200 * Math.random(); L.avion = L.avion || ruban([1, .985, .95], .85); L.avion.material.uniforms.uMode.value = 1; if (h === "soir") L.avion.material.uniforms.uC.value.set(1, .80, .62); else L.avion.material.uniforms.uC.value.set(1, .985, .95); }
  const T = [L.etoile, L.avion, L.lucioles].filter(Boolean); if (T.length) envoyerTemps(T);
}
function lueursMaj(dt) {
  const L = RARETES; if (!S.mode || !VIE.voulue) return; L.t += dt;
  if (L.etoile && (L.dansEtoile -= dt) < 0) { L.dansEtoile = 70 + 170 * Math.random(); L.tEtoile = 0; const z = azCamera() + (Math.random() - .5) * .5, h = .19 + .09 * Math.random(), s = Math.random() < .5 ? -1 : 1; L.trait = [[z, h], [z + s * (.16 + .1 * Math.random()), h - .04 - .04 * Math.random()]]; }
  if (L.tEtoile >= 0) { const [a, b] = L.trait, t = L.tEtoile += dt, k = Math.min(1, t / .55), q = Math.max(0, k - .55), entre2p = x => [a[0] + (b[0] - a[0]) * x, a[1] + (b[1] - a[1]) * x]; tendre(L.etoile, entre2p(q), entre2p(k + .001), .0002, .0021); L.etoile.material.uniforms.uA.value = lisse(0, .12, t) * (1 - lisse(.5, .85, t)); L.etoile.visible = t < .85; if (t > .85) L.tEtoile = -1; }
  if (L.avion && (L.avionDans -= dt) < 0 && !toutDroit()) L.avionDans = 2; else if (L.avion && L.avionDans < 0) { L.avionDans = 1e9; L.tAvion = 0; const s = Math.random() < .5 ? -1 : 1, z = azCamera() - s * .25; L.vol = {z, h: .17 + .08 * Math.random(), s, monte: (Math.random() - .5) * .08}; }
  if (L.tAvion >= 0) { const v = L.vol, t = L.tAvion += dt, x = t * .0085, q = Math.max(0, x - .17), p = u => [v.z + v.s * u, v.h + v.monte * u]; tendre(L.avion, p(q), p(x + .002), .0034, .0009); const f = lisse(0, 6, t) * (1 - lisse(DUREE_AVION - 12, DUREE_AVION, t)) * (AMBIANCE.vue === "pluie" ? 1 - METEO.gris.value : 1); L.avion.material.uniforms.uA.value = f; L.avion.visible = f > .01; if (t > DUREE_AVION) L.tAvion = -1; }
  if (L.veille) { const c = L.coin; if (!c || ecart(c.s, S.s) < -30) { L.cherche = (L.cherche || 0) - dt; if (L.cherche <= 0) { L.cherche = 3; const l = trouverLieu("pres", VIE_VEUT ? 30 : 80, 420, (G, i, d) => d >= 9 && d <= 26 && G.b[i] <= 7, false, 5, [11, 34]) || null; if (l) { l.s = l.m; semerLucioles(l); } else L.coin = null; } }
    const d = L.coin ? ecart(L.coin.s, S.s) : 1e9; L.lucioles.visible = d < 85 && d > -30; if (L.lucioles.visible) L.lucioles.material.uniforms.uHeure.value = L.t % 3600; }
}
