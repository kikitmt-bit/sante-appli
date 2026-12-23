/* ============ le ciel : deux images toutes faites, les montagnes, l'éclat du soleil ; selon l'heure, le disque du soleil, la lune, les étoiles ============
   Tout est accroché à la caméra et repoussé au fond de l'image : la carte graphique ne peint que les points restés vides. Le dernier centième de la
   profondeur est au ciel (fondDuCiel) : les montagnes s'y rangent selon leur rayon, dessinées de la plus proche à la plus lointaine, puis le ciel derrière
   elles. Un point n'est peint qu'une fois ; dans l'autre sens (jusqu'au 23/12), chaque montagne recouvrait la précédente : 15 % de points en trop. */
const CIEL = {images: {uFond: {value: null}, uNuages: {value: null}}, dome: null, montagnes: null, sommet: null, eclat: null, astre: null, etoiles: null, feu: {value: 0}};
/* un mélange fait dans l'ordre du ciel : « transparent », il passerait après tout le reste, devant les montagnes */
const SUR_LE_CIEL = {blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor};
function construireCiel(geoMontagnes, sommet) {
  const au_fond = {depthWrite: false, side: THREE.DoubleSide};
  CIEL.dome = new THREE.Mesh(new THREE.SphereGeometry(3000, 64, 32), matiere(Object.assign({}, au_fond, {side: THREE.BackSide, uniforms: CIEL.images,
    vertexShader: "varying vec2 vU; void main() { vU = vec2(uv.x + .5, (uv.y - .5) * 3.14159265); gl_Position = (projectionMatrix * modelViewMatrix * vec4(position, 1.)).xyww; }",
    fragmentShader: `precision mediump float; uniform sampler2D uFond, uNuages; varying highp vec2 vU;   // fond : de -6° à 70° ; nuages : de 0° à 42°
      void main() { vec3 c = texture2D(uFond, vec2(vU.x, (vU.y + .1047198) * .7538918)).rgb; highp vec2 q = vec2(vU.x, vU.y / .7330383);
        if (q.y > 0. && q.y < 1.) { vec4 n = texture2D(uNuages, q); float k = smoothstep(0., .04, q.y) * smoothstep(1., .9, q.y); c = c * (1. - n.a * k) + n.rgb * k; }
        gl_FragColor = vec4(c, 1.); }`})));
  geoMontagnes.index.array.reverse();   // la plus proche d'abord ; chaque triangle se lit alors à l'envers : BackSide
  CIEL.montagnes = new THREE.Mesh(geoMontagnes, matiere(Object.assign({}, au_fond, {side: THREE.BackSide, depthWrite: true, depthFunc: THREE.LessDepth, vertexShader: `${LUMIERE} attribute vec3 teinte; varying vec3 vC;
      void main() { vec4 w = modelMatrix * vec4(position, 1.); vec3 d = w.xyz - cameraPosition; vC = air(etalonner(mix(mont(teinte, position.y), brumeVers(d), (1. - exp(-length(d) * .000153)) * .85)), length(d)); gl_Position = (projectionMatrix * viewMatrix * w).xyww; gl_Position.z *= length(position.xz) * .00055 - 1.; }`,
    fragmentShader: "precision mediump float; varying vec3 vC; void main() { gl_FragColor = vec4(vC, 1.); }"})));
  /* le sommet du puy de Dôme (atelier/sommet.py) : une image, juste derrière la crête, dans l'air des montagnes. La nuit : la couronne rouge, les fenêtres, et la lampe de l'antenne qui s'allume et s'éteint (suivreCiel) */
  CIEL.sommet = new THREE.Mesh(geometrie(sommet), matiere(Object.assign({}, au_fond, {blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, depthFunc: THREE.LessDepth, uniforms: {uT: {value: imagePeinte(Object.assign(sommet, {loin: true}))}, uFeu: CIEL.feu},
    vertexShader: "varying vec2 vU; varying float vY; varying vec3 vD; void main() { vU = uv; vY = position.y; vec4 w = modelMatrix * vec4(position, 1.); vD = w.xyz - cameraPosition; gl_Position = (projectionMatrix * viewMatrix * w).xyww; gl_Position.z *= length(position.xz) * .00055 - 1.; }",
    fragmentShader: `precision highp float; ${LUMIERE} uniform sampler2D uT; uniform float uFeu; varying vec2 vU; varying float vY; varying vec3 vD; void main() { vec4 t = texture2D(uT, vec2(vU.x, vU.y * .5)); float d = length(vD);
      vec3 c = air(etalonner(mix(mont(t.rgb / max(t.a, .02), vY), brumeVers(vD), (1. - exp(-d * .000153)) * .85)), d) * t.a;
      @NUIT vec3 n = texture2D(uT, vec2(vU.x, .5 + vU.y * .5)).rgb; c += n.r * vec3(.92, .27, .10) + n.g * vec3(.55, .74, .60) + n.b * uFeu * vec3(1., .17, .10); NUIT@
      gl_FragColor = vec4(c, t.a); }`})));
  CIEL.eclat = new THREE.Mesh(new THREE.PlaneGeometry(990, 990), matiere(Object.assign({}, au_fond, {side: THREE.FrontSide, blending: THREE.AdditiveBlending,
    vertexShader: "varying vec2 vU; void main() { vU = uv * 2. - 1.; gl_Position = (projectionMatrix * modelViewMatrix * vec4(position, 1.)).xyww; gl_Position.z *= -1.; }",   // devant les montagnes
    fragmentShader: `precision mediump float; varying vec2 vU; void main() { float r = length(vU), ax = abs(vU.x), ay = abs(vU.y);
      float star = max(smoothstep(.035, 0., ay) * (1. - ax), smoothstep(.035, 0., ax) * (1. - ay)) * .55 + max(smoothstep(.02, 0., abs(vU.x - vU.y) * .7), smoothstep(.02, 0., abs(vU.x + vU.y) * .7)) * (1. - r) * .25;
      gl_FragColor = vec4(${glsl("#FFE7C4")} * (star * (1. - r) + pow(max(1. - r, 0.), 3.) * .6), 1.); }`})));
  /* le disque du soleil couchant ou de la lune, net, derrière les nuages (leur image dit où ils sont) et derrière les montagnes */
  CIEL.astre = new THREE.Mesh(new THREE.PlaneGeometry(2, 2, 12, 12), matiere(Object.assign({}, au_fond, {side: THREE.FrontSide, ...SUR_LE_CIEL, uniforms: {uNuages: CIEL.images.uNuages, uAz: {value: 0}, uLune: {value: 0}},
    vertexShader: `uniform float uAz; varying vec2 vU, vN; void main() { vU = position.xy * 2.5; vec4 w = modelMatrix * vec4(position.xy * 2.5, 0., 1.); vec3 d = normalize(w.xyz - cameraPosition); float a = atan(-d.z, d.x) - uAz; a -= 6.2831853 * floor(a / 6.2831853 + .5);
      vN = vec2((a + uAz) / 6.2831853, asin(d.y) / .7330383); gl_Position = (projectionMatrix * viewMatrix * w).xyww; }`,
    fragmentShader: `precision highp float; uniform sampler2D uNuages; uniform float uLune; varying vec2 vU, vN; void main() { float r = length(vU), p = max(fwidth(r), 1e-4), a = clamp((1. - r) / p + .5, 0., 1.), n = texture2D(uNuages, vN).a * smoothstep(0., .04, vN.y);
      vec3 c = mix(vec3(1., .95, .76), vec3(1., .86, .50), smoothstep(.1, 1., r));   // le soleil : clair au milieu
      if (uLune > .5) {   // la lune, en trois aplats : un disque crème, un croissant d'ombre bleutée du côté opposé à la lumière, des cratères bien ronds au bord éclairé ; et deux anneaux de lueur, très pâles
        vec3 clair = vec3(1., .975, .87), creux = vec3(.90, .89, .84), ombre = vec3(.71, .77, .86); float o = clamp((length(vU - vec2(-.20, .17)) - .985) / p + .5, 0., 1.);
        CRATERE(vec2(-.36, .30), .235) CRATERE(vec2(.20, .47), .125) CRATERE(vec2(.10, -.12), .165) CRATERE(vec2(-.42, -.30), .10) CRATERE(vec2(-.10, -.56), .14) CRATERE(vec2(.42, .10), .075) CRATERE(vec2(-.06, .74), .065) CRATERE(vec2(-.72, .0), .06)
        clair = mix(clair, ombre, o); vec3 lueur = vec3(.60, .72, .95); float h = .10 * clamp((1.42 - r) / p + .5, 0., 1.) + .07 * clamp((1.95 - r) / p + .5, 0., 1.);
        gl_FragColor = vec4(mix(lueur, clair, a), max(a, h) * (1. - n * mix(.6, .93, a))); return; }
      gl_FragColor = vec4(c, a * (1. - n * .93)); }`.replace(/CRATERE\((vec2\([^)]*\)), ([.\d]+)\)/g, "{ float q = length(vU - $1); clair = mix(clair, mix(vec3(1., .995, .94), creux, clamp(($2 - length(vU - $1 - vec2(-.022, .018))) / p + .5, 0., 1.)), clamp(($2 + .012 - q) / p + .5, 0., 1.)); }")})));
  CIEL.astre.visible = false;
  for (const [o, n] of [[CIEL.dome, ORDRE.ciel], [CIEL.montagnes, ORDRE.montagnes], [CIEL.sommet, ORDRE.ciel + .7], [CIEL.eclat, ORDRE.eclat], [CIEL.astre, ORDRE.ciel + .5]]) { o.name = "ciel"; o.frustumCulled = false; o.renderOrder = n; scene.add(fondDuCiel(o)); }
}
function fondDuCiel(o) { const gl = renderer.getContext(); o.onBeforeRender = () => gl.depthRange(.99, 1); o.onAfterRender = () => gl.depthRange(0, .99); return o; }
function suivreCiel() {
  const c = camera.position; if (!CIEL.dome) return;
  CIEL.dome.position.copy(c); CIEL.montagnes.position.set(c.x, .027130618691444397, c.z); CIEL.sommet.position.copy(CIEL.montagnes.position);   // le pied des montagnes : au niveau de la vallée
  if (LAMPE.on) { const t = performance.now() / 2800 % 1; CIEL.feu.value = .1 + .9 * lisse(0, .1, t) * (1 - lisse(.34, .56, t)); }   // comme les vraies : elle monte vite, s'éteint doucement, une fois toutes les trois secondes
  if (CIEL.eclat.visible) { CIEL.eclat.position.copy(SOLEIL).multiplyScalar(2900).add(c); CIEL.eclat.lookAt(c); }
  if (CIEL.astre.visible) { CIEL.astre.position.copy(CIEL.versAstre).multiplyScalar(2800).add(c); CIEL.astre.lookAt(c); }
  if (CIEL.etoiles) CIEL.etoiles.position.copy(c);
}
/* ce que l'ambiance montre dans le ciel ; etoiles : les octets d'ambiances/nuit-etoiles.bin (azimut, hauteur, éclat, sur 16 bits), posées là où il n'y a pas de nuage */
function ciel(A, etoiles) {
  CIEL.eclat.visible = !!A.eclat; CIEL.astre.visible = !!A.astre;
  if (A.astre) { const az = 212 * Math.PI / 180, h = A.astre.haut * Math.PI / 180; CIEL.versAstre = new THREE.Vector3(Math.cos(h) * Math.cos(az), Math.sin(h), -Math.cos(h) * Math.sin(az)); CIEL.astre.scale.setScalar(2800 * Math.tan(A.astre.rayon * Math.PI / 180));
    CIEL.astre.material.uniforms.uAz.value = az; CIEL.astre.material.uniforms.uLune.value = A.lampe ? 1 : 0; }
  if (CIEL.etoiles) { scene.remove(CIEL.etoiles); CIEL.etoiles.geometry.dispose(); CIEL.etoiles.material.dispose(); CIEL.etoiles = null; }
  if (!etoiles) return;
  const D = new Uint16Array(etoiles), n = D.length / 3, P = new Float32Array(n * 3), E = new Float32Array(n), g = new THREE.BufferGeometry();
  for (let i = 0; i < n; i++) { const a = D[i * 3] / 65535 * 2 * Math.PI, h = D[i * 3 + 1] / 65535 * 1.2; P.set([Math.cos(h) * Math.cos(a) * 2900, Math.sin(h) * 2900, -Math.cos(h) * Math.sin(a) * 2900], i * 3); E[i] = D[i * 3 + 2] / 65535; }
  g.setAttribute("position", new THREE.BufferAttribute(P, 3)); g.setAttribute("eclat", new THREE.BufferAttribute(E, 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5);
  const e = CIEL.etoiles = new THREE.Points(g, matiere({depthWrite: false, ...SUR_LE_CIEL, uniforms: {uTaille: IMAGE.taille},
    vertexShader: "attribute float eclat; uniform vec2 uTaille; varying float vE, vP; void main() { vE = eclat; gl_Position = (projectionMatrix * modelViewMatrix * vec4(position, 1.)).xyww; vP = mix(3.4, 9.5, eclat * eclat) * uTaille.y / 1080.; gl_PointSize = vP; }",
    fragmentShader: "precision mediump float; varying float vE, vP; void main() { float r = length(gl_PointCoord - .5) * vP; gl_FragColor = vec4(mix(vec3(.72, .8, .98), vec3(1., .98, .92), vE), clamp(vP * .5 - r, 0., 1.) * mix(.6, 1., vE)); }"}));
  e.name = "ciel"; e.frustumCulled = false; e.renderOrder = ORDRE.ciel + .3; scene.add(fondDuCiel(e));
}
