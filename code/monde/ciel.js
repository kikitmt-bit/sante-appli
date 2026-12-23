/* ============ le ciel : deux images toutes faites, les montagnes, l'éclat du soleil ; selon l'heure, le disque du soleil, la lune, les étoiles ============
   Tout est accroché à la caméra et repoussé au fond de l'image : la carte graphique ne peint que les points restés vides. Le dernier centième de la
   profondeur est au ciel (fondDuCiel) : les montagnes s'y rangent selon leur rayon, dessinées de la plus proche à la plus lointaine, puis le ciel derrière
   elles. Un point n'est peint qu'une fois ; dans l'autre sens (jusqu'au 23/12), chaque montagne recouvrait la précédente : 15 % de points en trop. */
const CIEL = {images: {uFond: {value: null}, uNuages: {value: null}}, dome: null, montagnes: null, eclat: null, astre: null, etoiles: null};
/* un mélange fait dans l'ordre du ciel : « transparent », il passerait après tout le reste, devant les montagnes */
const SUR_LE_CIEL = {blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor};
function construireCiel(geoMontagnes) {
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
  CIEL.eclat = new THREE.Mesh(new THREE.PlaneGeometry(990, 990), matiere(Object.assign({}, au_fond, {side: THREE.FrontSide, blending: THREE.AdditiveBlending,
    vertexShader: "varying vec2 vU; void main() { vU = uv * 2. - 1.; gl_Position = (projectionMatrix * modelViewMatrix * vec4(position, 1.)).xyww; gl_Position.z *= -1.; }",   // devant les montagnes
    fragmentShader: `precision mediump float; varying vec2 vU; void main() { float r = length(vU), ax = abs(vU.x), ay = abs(vU.y);
      float star = max(smoothstep(.035, 0., ay) * (1. - ax), smoothstep(.035, 0., ax) * (1. - ay)) * .55 + max(smoothstep(.02, 0., abs(vU.x - vU.y) * .7), smoothstep(.02, 0., abs(vU.x + vU.y) * .7)) * (1. - r) * .25;
      gl_FragColor = vec4(${glsl("#FFE7C4")} * (star * (1. - r) + pow(max(1. - r, 0.), 3.) * .6), 1.); }`})));
  /* le disque du soleil couchant ou de la lune, net, derrière les nuages (leur image dit où ils sont) et derrière les montagnes */
  CIEL.astre = new THREE.Mesh(new THREE.PlaneGeometry(2, 2, 12, 12), matiere(Object.assign({}, au_fond, {side: THREE.FrontSide, ...SUR_LE_CIEL, uniforms: {uNuages: CIEL.images.uNuages, uAz: {value: 0}, uLune: {value: 0}},
    vertexShader: `uniform float uAz; varying vec2 vU, vN; void main() { vU = position.xy * 1.6; vec4 w = modelMatrix * vec4(position.xy * 1.6, 0., 1.); vec3 d = normalize(w.xyz - cameraPosition); float a = atan(-d.z, d.x) - uAz; a -= 6.2831853 * floor(a / 6.2831853 + .5);
      vN = vec2((a + uAz) / 6.2831853, asin(d.y) / .7330383); gl_Position = (projectionMatrix * viewMatrix * w).xyww; }`,
    fragmentShader: `precision highp float; uniform sampler2D uNuages; uniform float uLune; varying vec2 vU, vN; void main() { float r = length(vU), p = max(fwidth(r), 1e-4), a = clamp((1. - r) / p + .5, 0., 1.), n = texture2D(uNuages, vN).a * smoothstep(0., .04, vN.y);
      vec3 c = mix(vec3(1., .95, .76), vec3(1., .86, .50), smoothstep(.1, 1., r));   // le soleil : clair au milieu
      if (uLune > .5) { c = vec3(.95, .96, .93); vec4 t = vec4(-.3, .25, .3, .05), s = vec4(.32, -.28, .22, .45); float m = min(min(length(vU - t.xy) - .3, length(vU - vec2(.12, .42)) - .19), min(length(vU - s.xy) - .22, length(vU - vec2(-.22, -.42)) - .15)); c = mix(vec3(.80, .84, .88), c, clamp(m / p + .5, 0., 1.)); }   // la lune : quatre mers, en aplat
      gl_FragColor = vec4(c, a * (1. - n * .93)); }`})));
  CIEL.astre.visible = false;
  for (const [o, n] of [[CIEL.dome, ORDRE.ciel], [CIEL.montagnes, ORDRE.montagnes], [CIEL.eclat, ORDRE.eclat], [CIEL.astre, ORDRE.ciel + .5]]) { o.name = "ciel"; o.frustumCulled = false; o.renderOrder = n; scene.add(fondDuCiel(o)); }
}
function fondDuCiel(o) { const gl = renderer.getContext(); o.onBeforeRender = () => gl.depthRange(.99, 1); o.onAfterRender = () => gl.depthRange(0, .99); return o; }
function suivreCiel() {
  const c = camera.position; if (!CIEL.dome) return;
  CIEL.dome.position.copy(c); CIEL.montagnes.position.set(c.x, .027130618691444397, c.z);   // le pied des montagnes : au niveau de la vallée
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
