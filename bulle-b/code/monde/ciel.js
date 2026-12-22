/* ============ le ciel : deux images toutes faites, les montagnes, l'éclat du soleil ============
   Tout est accroché à la caméra et repoussé au fond de l'image : la carte graphique ne peint que les points restés vides. */
const CIEL = {images: {uFond: {value: null}, uNuages: {value: null}}, dome: null, montagnes: null, eclat: null};
function construireCiel(geoMontagnes) {
  const au_fond = {depthWrite: false, side: THREE.DoubleSide};
  CIEL.dome = new THREE.Mesh(new THREE.SphereGeometry(3000, 64, 32), matiere(Object.assign({}, au_fond, {side: THREE.BackSide, uniforms: CIEL.images,
    vertexShader: "varying vec2 vU; void main() { vU = vec2(uv.x + .5, (uv.y - .5) * 3.14159265); gl_Position = (projectionMatrix * modelViewMatrix * vec4(position, 1.)).xyww; }",
    fragmentShader: `precision highp float; uniform sampler2D uFond, uNuages; varying vec2 vU;   // fond : de -6° à 70° ; nuages : de 0° à 42°
      void main() { vec3 c = texture2D(uFond, vec2(vU.x, (vU.y + .1047198) * .7538918)).rgb; vec2 q = vec2(vU.x, vU.y / .7330383);
        if (q.y > 0. && q.y < 1.) { vec4 n = texture2D(uNuages, q); float k = smoothstep(0., .04, q.y) * smoothstep(1., .9, q.y); c = c * (1. - n.a * k) + n.rgb * k; }
        gl_FragColor = vec4(c, 1.); }`})));
  CIEL.montagnes = new THREE.Mesh(geoMontagnes, matiere(Object.assign({}, au_fond, {side: THREE.FrontSide, vertexShader: `${LUMIERE} attribute vec3 teinte; varying vec3 vC;
      void main() { vec4 w = modelMatrix * vec4(position, 1.); vec3 d = w.xyz - cameraPosition; vC = etalonner(mix(teinte, brumeVers(d), (1. - exp(-length(d) * .000153)) * .85)); gl_Position = (projectionMatrix * viewMatrix * w).xyww; }`,
    fragmentShader: "precision highp float; varying vec3 vC; void main() { gl_FragColor = vec4(vC, 1.); }"})));
  CIEL.eclat = new THREE.Mesh(new THREE.PlaneGeometry(990, 990), matiere(Object.assign({}, au_fond, {side: THREE.FrontSide, blending: THREE.AdditiveBlending,
    vertexShader: "varying vec2 vU; void main() { vU = uv * 2. - 1.; gl_Position = (projectionMatrix * modelViewMatrix * vec4(position, 1.)).xyww; }",
    fragmentShader: `precision mediump float; varying vec2 vU; void main() { float r = length(vU), ax = abs(vU.x), ay = abs(vU.y);
      float star = max(smoothstep(.035, 0., ay) * (1. - ax), smoothstep(.035, 0., ax) * (1. - ay)) * .55 + max(smoothstep(.02, 0., abs(vU.x - vU.y) * .7), smoothstep(.02, 0., abs(vU.x + vU.y) * .7)) * (1. - r) * .25;
      gl_FragColor = vec4(${glsl("#FFE7C4")} * (star * (1. - r) + pow(max(1. - r, 0.), 3.) * .6), 1.); }`})));
  for (const [o, n] of [[CIEL.dome, ORDRE.ciel], [CIEL.montagnes, ORDRE.montagnes], [CIEL.eclat, ORDRE.eclat]]) { o.name = "ciel"; o.frustumCulled = false; o.renderOrder = n; scene.add(o); }
}
function suivreCiel() {
  const c = camera.position; if (!CIEL.dome) return;
  CIEL.dome.position.copy(c); CIEL.montagnes.position.set(c.x, .027130618691444397, c.z);   // le pied des montagnes : au niveau de la vallée
  CIEL.eclat.position.copy(SOLEIL).multiplyScalar(2900).add(c); CIEL.eclat.lookAt(c);
}
