/* ============ le parcours japonais : sa lumière et ses matières ============
   Un après-midi d'été, une seule lumière du départ à l'arrivée. Chargé par cette page seulement (fabriquer.py). Toutes les couleurs sont déjà les bonnes, soleil et ombre compris
   (atelier/japon*.py) : ici, il ne reste que la brume, calculée aux coins des triangles, et au plus deux lectures d'image par point.
     jsol       la route et le pays : une image par morceau, un grain de près, les deux lignes blanches du bord
     jloin      le pays au loin, sous sa forêt vue d'en haut      jfeuilles  les bouquets des arbres et des fleurs, tournés vers la caméra
     jherbe     les touffes d'herbe                                jbati      tout ce qui est construit      jfils  les fils électriques, jamais plus fins qu'un point
     jeau       les deux lacs : le ciel et les montagnes s'y reflètent */
const JAPON = {foret: {value: null}, bati: {value: null}, reflets: {value: null}, rides: {value: null}, mont: {value: null}, temps: {get value() { return T % 3600; }}, volcan: null};
AMBIANCES.jour = Object.assign({}, AMBIANCES.jour, {eclat: false, glsl: JOUR.replace(/vec3 fini\(.*\n/, "").replace(/vec3 perso\(.*\n/, "") + `
  /* la brume : bleue, dorée vers le soleil ; plus épaisse au ras de l'eau que sur les crêtes */
  vec4 brumeJ(vec3 w, float d) { vec3 r = normalize(w - cameraPosition); float s = max(dot(r, SOLEIL), 0.), f = max((1. - exp(-max(d - 30., 0.) / 800.)) * clamp(1. - w.y / 210., .20, 1.), 1. - exp(-max(d - 300., 0.) / 4200.));
    vec3 c = mix(mix(vec3(.53, .72, .87), vec3(.70, .83, .92), smoothstep(200., 3500., d)), vec3(.98, .94, .84), smoothstep(.42, 1., s) * .8); f = min(f, .9); return vec4(c * f, 1. - f); }
  vec3 fini(vec3 c, float d, vec3 w) { vec4 b = brumeJ(w, d); return c * b.a + b.rgb; }
  vec3 perso(vec3 c, vec3 d, float z) { vec4 b = brumeJ(cameraPosition + d, z); return c * b.a + b.rgb; }`});
AMBIANCE.A = AMBIANCES.jour;

const jmatiere = (vs, fs, u = {}, plus = {}) => matiere(Object.assign({side: deux, uniforms: u, vertexShader: LUMIERE + " " + vs, fragmentShader: "precision mediump float; " + fs}, plus));
MATIERES.jsol = jmatiere(`attribute float aO; varying highp vec4 vU; varying vec4 vB; varying highp float vO; varying float vK;
    void main() { vec4 q = viewMatrix * vec4(position, 1.); vU = vec4(uv, position.xz * .125); vO = aO; vB = brumeJ(position, -q.z); vK = clamp(1.25 + q.z * .022, 0., 1.); gl_Position = projectionMatrix * q; }`,
  `uniform sampler2D uChemins, uGrain; varying highp vec4 vU; varying vec4 vB; varying highp float vO; varying float vK;
    void main() { vec2 g = (texture2D(uGrain, vU.zw).rg - .5) * vK; highp float a = abs(vO), f = max(fwidth(vO), 1e-4), e = 3.24 + g.r * .55 + g.g * .22; float r = clamp((e - a) / f + .5, 0., 1.);
      highp float w = (a > e ? .30 : -.24) * clamp(1.6 - abs(a - e) * 2.4, 0., 1.); vec3 c = texture2D(uChemins, vec2(vU.x, vU.y + sign(vO) * w * .00390625)).rgb;

      c *= 1. + mix(g.g * vec3(.34, .30, .14), vec3(g.r * .62), r);
      float l = clamp((.08 - abs(a - 2.85)) / f + .5, 0., 1.) * min(1., .16 / f) * (1. + min(0., g.r * 1.6)); c = mix(c, min(c * vec3(1.62, 1.66, 1.62) + .04, vec3(.97, .95, .87)), l);
      gl_FragColor = vec4(c * vB.a + vB.rgb, 1.); }`, {uChemins: SOL.chemins, uGrain: SOL.grain});
MATIERES.jloin = jmatiere("attribute vec4 aC; varying highp vec2 vU; varying vec4 vB; varying vec4 vC; void main() { vec4 q = viewMatrix * vec4(position, 1.); vU = uv; vB = brumeJ(position, -q.z); vC = aC; gl_Position = projectionMatrix * q; }",
  "uniform sampler2D uForet; varying highp vec2 vU; varying vec4 vB; varying vec4 vC; void main() { vec3 c = vC.rgb * mix(vec3(1.), texture2D(uForet, vU).rgb * (.42 + 1.16 * texture2D(uForet, vU.yx * .19 + .37).g) * 1.98, vC.a * .86); gl_FragColor = vec4(c * vB.a + vB.rgb, 1.); }", {uForet: JAPON.foret});
MATIERES.jbati = jmatiere("attribute vec4 aC; varying highp vec2 vU; varying vec4 vB; varying vec3 vC; void main() { vec4 q = viewMatrix * vec4(position, 1.); vU = uv; vB = brumeJ(position, -q.z); vC = aC.rgb * 2. * vB.a; gl_Position = projectionMatrix * q; }",
  "uniform sampler2D uBati; varying highp vec2 vU; varying vec4 vB; varying vec3 vC; void main() { gl_FragColor = vec4(texture2D(uBati, vU).rgb * vC + vB.rgb, 1.); }", {uBati: JAPON.bati});
/* le vent : une houle lente qui traverse le pays, plus fort par vagues ; l'herbe penche de la pointe, un bouquet tourne à peine sur lui-même. Rien au-delà de 55 m : là-bas, un mouvement plus fin qu'un point ferait pétiller l'image */
const SOUFFLE = `uniform highp float uTemps; vec2 vent(vec3 p, float d) { highp float a = p.x * .062 + p.z * .047 + uTemps * .95, b = p.x * .31 - p.z * .27 + uTemps * 2.3; float f = clamp(1.6 - d * .029, 0., 1.); return vec2(.55 + .45 * sin(a), sin(b + sin(a) * 1.4)) * f; } `;
{ const vs = SOUFFLE + "attribute vec2 aCoin; attribute vec4 aS, aK; varying highp vec2 vU; varying vec3 vS, vC; void main() { vec4 q = viewMatrix * vec4(position, 1.); vU = uv; vec4 b = brumeJ(position, -q.z); vS = aS.rgb * b.a + b.rgb; vC = aK.rgb * b.a + b.rgb; vec2 e = vent(position, -q.z), k = aCoin * 12.; float t = e.x * e.y * .045; q.xy += k + vec2(-k.y, k.x) * t + vec2(e.x * .045 + e.x * e.y * .035, e.x * e.y * .012); gl_Position = projectionMatrix * q; }";
  MATIERES.jfeuilles = jmatiere(vs, "uniform sampler2D page; varying highp vec2 vU; varying vec3 vS, vC; void main() { vec4 f = texture2D(page, vU); if (f.g < .46) discard; gl_FragColor = vec4(mix(vS, vC, f.r), 1.); }", Object.assign({uTemps: JAPON.temps}, FEUILLES));
  MATIERES.jfeuillesLisse = lisere({uniforms: Object.assign({uTemps: JAPON.temps}, FEUILLES), vertexShader: LUMIERE + " " + vs, fragmentShader: "precision mediump float; uniform sampler2D page; varying highp vec2 vU; varying vec3 vS, vC; void main() { vec4 f = texture2D(page, vU); if (f.g >= .46) discard; float a = 1. + (f.g - .46) / max(length(vec2(dFdx(f.g), dFdy(f.g))), 1e-4); if (a < .05) discard; gl_FragColor = vec4(mix(vS, vC, f.r), a); }"}); }
MATIERES.jherbe = jmatiere(`${SOUFFLE} attribute vec4 aC, aQ; varying highp vec2 vU; varying vec4 vB; varying vec3 vC;
    void main() { vec3 r = normalize(vec3(viewMatrix[0][0], 0., viewMatrix[2][0])); float d = distance(position, cameraPosition), t = clamp((61. - d) * .055, 0., 1.), k = floor(aC.a * 255. + .5); vec3 p = position + r * (aQ.x - .5) * aQ.z * 2.55 * mix(.6, 1., t) + vec3(0., aQ.y * aQ.w * 2.55 * t, 0.); vec2 e = vent(position, d); p += r * (aQ.y * aQ.y * aQ.w * 2.55 * (e.x * .10 + e.x * e.y * .13));
      vU = vec2((mod(k, 4.) + mix(.015, .985, aQ.x)) * .25, (floor(k * .25) + 1. - mix(.01, .985, aQ.y)) * .5); vec4 q = viewMatrix * vec4(p, 1.); vB = brumeJ(p, -q.z); vC = aC.rgb * 1.66 * vB.a; gl_Position = projectionMatrix * q; }`,
  "uniform sampler2D uT; varying highp vec2 vU; varying vec4 vB; varying vec3 vC; void main() { vec4 t = texture2D(uT, vU); if (t.a < .42) discard; gl_FragColor = vec4(t.rgb * vC + vB.rgb, 1.); }", Object.assign({uTemps: JAPON.temps}, MATIERES.touffes.uniforms));
MATIERES.jfils = lisere({uniforms: {uDemi: IMAGE.demi}, vertexShader: `${LUMIERE} attribute vec3 aB; attribute vec2 aO; uniform vec2 uDemi; varying vec4 vC;
    void main() { float b = step(1.5, aO.x), e = mod(aO.x, 2.) * 2. - 1.; vec4 p = projectionMatrix * viewMatrix * vec4(position, 1.), q = projectionMatrix * viewMatrix * vec4(aB, 1.), g = mix(p, q, b); if (min(p.w, q.w) < .3) { gl_Position = vec4(2., 2., 2., 1.); vC = vec4(0.); return; }
      vec2 d = (q.xy / q.w - p.xy / p.w) * uDemi; d = normalize(d + 1e-5); float l = aO.y * projectionMatrix[1][1] * uDemi.y / g.w, m = max(l, 1.3); g.xy += vec2(-d.y, d.x) * e * m * .5 / uDemi * g.w; gl_Position = g; vC = vec4(fini(vec3(.17, .20, .27), g.w, mix(position, aB, b)), clamp(l / m * 1.35, .12, 1.)); }`,
  fragmentShader: "precision mediump float; varying vec4 vC; void main() { gl_FragColor = vC; }"});
/* l'eau : chaque point renvoie un rayon vers le ciel ; reflets.webp dit ce qu'il y a de ce côté (l'azimut en largeur, la hauteur de 0 à 45 degrés ; en bas le premier lac, en haut le second) */
MATIERES.jeau = jmatiere(`uniform float uTemps; varying highp vec4 vR; varying highp vec2 vG; varying highp vec3 vD; varying vec4 vB; varying vec3 vK;
    void main() { vec3 d = position - cameraPosition; vec4 q = viewMatrix * vec4(position, 1.); float l = length(d), cap = atan(viewMatrix[0][2], viewMatrix[2][2]); vD = vec3(d.x, -d.y, d.z); vB = brumeJ(position, -q.z * .75); vK = vec3(step(30., position.y), 1. / (1. + l * .010), smoothstep(4.7, 5.4, position.y) * (1. - step(30., position.y)));
     
      vec2 e = vec2(position.x * .82 + position.z * .57, (position.z * .82 - position.x * .57) * .5); vG = e / 150. + vec2(uTemps * .002, uTemps * .0016); vR = vec4(e / 34. + vec2(uTemps * .006, uTemps * .004), (mat2(.94, .34, -.34, .94) * e) / 13. + vec2(-uTemps * .011, uTemps * .007)); gl_Position = projectionMatrix * q; }`,
  `uniform sampler2D uReflets, uRides; varying highp vec4 vR; varying highp vec2 vG; varying highp vec3 vD; varying vec4 vB; varying vec3 vK;
    void main() { vec2 r = (texture2D(uRides, vR.xy).rg + texture2D(uRides, vR.zw).rg - 1.0039) * mix(.45, 1., vK.y) + (texture2D(uRides, vG).rg - .502) * mix(1.6, .5, vK.y); r *= 1. - .72 * vK.z; highp vec3 d = normalize(vD); highp float a = atan(-d.z, d.x) * .15915494; float e = asin(clamp(d.y, 0., 1.)) * 1.2732395, p = .028 + .11 * vK.y;
      float h = clamp(e * .9 + .06 + abs(r.y) * p * 1.6 + r.y * p, .006, .99); vec3 c = texture2D(uReflets, vec2(a + r.x * .02 * vK.y, (vK.x + h) * .5), -1.).rgb; float f = pow(1. - clamp(d.y, 0., 1.), 3.);
      c = mix(mix(vec3(.30, .57, .68), vec3(.40, .50, .42), vK.z), mix(c, vec3(.68, .85, .94), .5 - .4 * vK.z), .40 + .25 * vK.z + (.60 - .25 * vK.z) * f); float s = max(dot(normalize(vec2(d.x, d.z)), normalize(vec2(SOLEIL.x, SOLEIL.z))), 0.);
      c += vec3(1., .97, .88) * smoothstep(.30, .52, r.y + .24 * r.x) * (.20 + .75 * s * s * s) * (.55 + .45 * f) * (1. - vK.z); gl_FragColor = vec4(c * vB.a + vB.rgb, 1.); }`, {uReflets: JAPON.reflets, uRides: JAPON.rides, uTemps: JAPON.temps});
MATIERES.jeau.fragmentShader = MATIERES.jeau.fragmentShader.replace("precision mediump float;", "precision highp float; const vec3 SOLEIL = " + glsl(SOLEIL) + ";");
/* ce qui bouge (japon_vie.js) : le train, les barrières ; éclairé à chaque image, comme l'atelier éclaire le reste */
MATIERES.jmobile = jmatiere("attribute vec4 aC, aN; varying highp vec2 vU; varying vec4 vB; varying vec3 vC; void main() { vec4 w = modelMatrix * vec4(position, 1.), q = viewMatrix * w; vec3 n = normalize(mat3(modelMatrix) * aN.xyz); float s = dot(n, SOLEIL), l = smoothstep(-.02, .42, s); vU = uv; vB = brumeJ(w.xyz, -q.z); vC = aC.rgb * 2. * mix(vec3(.46, .56, .74) * (.9 + .1 * n.y), vec3(.9 + .18 * clamp(s, 0., 1.)), l) * vB.a; gl_Position = projectionMatrix * q; }",
  "uniform sampler2D uBati; varying highp vec2 vU; varying vec4 vB; varying vec3 vC; void main() { gl_FragColor = vec4(texture2D(uBati, vU).rgb * vC + vB.rgb, 1.); }", {uBati: JAPON.bati}); JAPON.mobiles = [];
Object.assign(IMAGES, {ouvrages: [JAPON.bati, {ani: 4, repete: true}], foret: [JAPON.foret, {repete: true, ani: 2}], reflets: [JAPON.reflets, {repete: true, loin: false}], rides: [JAPON.rides, {repete: true, ani: 4}], mont: [JAPON.mont, {}]});
IMAGES.grain[1] = {repete: true, ani: 4}; IMAGES.chemins[1] = {ani: 4};

/* la grande montagne : une image dressée autour de nous, à 15 km ; elle grandit et tourne un peu quand on avance. Elle passe devant les nuages */
{
  const construire0 = construireCiel, suivre0 = suivreCiel, MONT = {x: -5630, z: 14820, d: 15600};
  construireCiel = (g, s) => {
    construire0(g, s); CIEL.dome.material.fragmentShader = `precision mediump float; uniform sampler2D uFond, uNuages; varying highp vec2 vU; void main() { vec3 c = texture2D(uFond, vec2(vU.x, (vU.y + .1047198) * .7538918)).rgb; highp vec2 q = vec2(fract(vU.x) * 2., vU.y / .5585054);
      if (q.y > 0. && q.y < .995) { highp float r = floor(q.x); vec4 n = texture2D(uNuages, vec2(clamp(q.x - r, .0002, .9998), (r + clamp(q.y, .001, .999)) * .5)); float a = clamp((n.a - .5) * 1.7 + .5, 0., 1.) * smoothstep(0., .03, q.y); c = mix(c, n.rgb, a); } gl_FragColor = vec4(c, 1.); }`; CIEL.montagnes.visible = CIEL.sommet.visible = false; const n = 40, P = [], I = [];
    for (let i = 0; i <= n; i++) { P.push(i / n * 2 - 1, 0, 0, i / n * 2 - 1, 1, 0); if (i < n) I.push(2 * i, 2 * i + 2, 2 * i + 1, 2 * i + 1, 2 * i + 2, 2 * i + 3); }
    const q = new THREE.BufferGeometry(); q.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); q.setIndex(I); JAPON.vers = {value: new THREE.Vector2(0, 1)};
    const m = JAPON.volcan = new THREE.Mesh(q, matiere({side: deux, depthWrite: false, ...SUR_LE_CIEL, uniforms: {uT: JAPON.mont, uVers: JAPON.vers}, vertexShader: "uniform vec2 uVers; varying vec2 vU; void main() { vU = vec2(position.x * .5 + .5, position.y); float a = uVers.x - position.x * .6981317 * uVers.y, h = (position.y * 14. - .35) * .01745329 * uVers.y; gl_Position = (projectionMatrix * viewMatrix * vec4(cameraPosition + 2500. * vec3(cos(a) * cos(h), sin(h), -sin(a) * cos(h)), 1.)).xyww; }",
      fragmentShader: "precision mediump float; uniform sampler2D uT; varying vec2 vU; void main() { gl_FragColor = texture2D(uT, vU); }"}));
    m.name = "ciel"; m.frustumCulled = false; m.renderOrder = ORDRE.ciel + .7; scene.add(fondDuCiel(m));
  };
  suivreCiel = () => { suivre0(); if (!JAPON.volcan) return; const x = MONT.x - camera.position.x, z = MONT.z - camera.position.z; JAPON.vers.value.set(Math.atan2(-z, x), MONT.d / Math.hypot(x, z)); };
}
/* les bouquets se peignent du plus proche au plus lointain, carreau par carreau : ce qui est caché derrière ne coûte presque rien */
{
  const lister0 = listerBloc, poser0 = poserMaille;
  poserMaille = (g, m, o, b) => { if (m === MATIERES.jmobile) { const q = poser0(g, m, o, null); q.userData.num = g.attributes.aV.array[0]; q.visible = false; q.matrixWorldNeedsUpdate = false; JAPON.mobiles.push(q); return q; } if (b && (m === MATIERES.jfeuilles || m === MATIERES.jherbe)) b.trie = true; return poser0(g, m, o, b); };
  listerBloc = (b, x, y, z) => {
    if (!b.trie) return lister0(b, x, y, z); const P = b.boules, o = b.octets, L = b.cles || (b.cles = new Float64Array(P.length / 7)); let n = 0, vus = 0;
    for (let i = 0, c = 0; i < P.length; i += 7, c++) { if (!decouvert(b.vue, c, BLOCS.bout)) continue; const d = Math.hypot(P[i] - x, P[i + 1] - y, P[i + 2] - z); if (d - P[i + 3] > P[i + 6] + 2.1 || !dansLeChamp(P[i], P[i + 1], P[i + 2], P[i + 3] + 2.1 + .075 * d)) continue; L[n++] = Math.floor(Math.max(0, d - P[i + 3] * .5) * 8) * 65536 + c; }
    const V = L.subarray(0, n).sort(); for (let j = 0; j < n; j++) { const i = (V[j] % 65536) * 7; b.debuts[j] = P[i + 4] * o; b.nombres[j] = P[i + 5]; vus += P[i + 5]; }
    b.n = n; b.vus = vus; b.pret = true;
  };
}
