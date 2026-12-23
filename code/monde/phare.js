/* ============ la nuit : le phare et les feux rouges ============
   Le phare est une petite caméra posée sur le guidon : chaque point du sol sait où il tombe dans son faisceau (une image de 128 points, faite ici), les arbres
   et les barrières le savent à leurs coins (phare, dans ambiances.js). Les feux rouges : un point par cycliste, et une lueur sur la route derrière moi. */
const LAMPE = {on: false, cam: new THREE.PerspectiveCamera(52, 1.9, .3, 70), feux: null, autre: 0, vise: new THREE.Vector3()};
function faisceau() {   // un faisceau de vélo : large et doux en bas, net en haut (il n'éblouit pas), plus vif au milieu
  const n = 128, D = new Uint8Array(n * n * 4), d = (a, b, x) => lisse(a, b, x);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = (i + .5) / n * 2 - 1, y = (j + .5) / n * 2 - 1, large = 1 - d(.30 + .42 * d(-1., .05, y), .62 + .34 * d(-1., .05, y), Math.abs(x)), haut = 1 - d(.02, .5, y), bas = d(-1., -.3, y), coeur = 1 - d(.12, .55, Math.hypot(x * .8, (y + .02) * 1.35));
    const v = Math.round(255 * clamp(large * haut * bas * (.55 + .45 * coeur), 0, 1)); D.fill(v, (j * n + i) * 4, (j * n + i) * 4 + 4); }
  const t = new THREE.DataTexture(D, n, n, THREE.RGBAFormat); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}
function allumer(oui) {
  LAMPE.on = oui; if (oui && !PHARE.uFaisceau.value) PHARE.uFaisceau.value = faisceau();
  if (oui && !LAMPE.feux) {
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(18).fill(-9999), 3)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5);
    LAMPE.feux = new THREE.Points(g, matiere({transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: {uTaille: IMAGE.taille},
      vertexShader: "uniform vec2 uTaille; varying float vP; void main() { vec4 q = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * q; vP = max(5., .30 * projectionMatrix[1][1] * uTaille.y * .5 / max(-q.z, .5)); gl_PointSize = vP; }",
      fragmentShader: "precision mediump float; varying float vP; void main() { float r = length(gl_PointCoord - .5) * 2., a = clamp((.2 - r) * vP * .5 + .5, 0., 1.), h = max(0., 1. - r); h *= h * .5; vec3 c = mix(vec3(1., .10, .07) * h, mix(vec3(1., .62, .5), vec3(1., .13, .09), smoothstep(.0, .16, r)), a); gl_FragColor = vec4(c, a); }"}));
    LAMPE.feux.name = "feux"; LAMPE.feux.frustumCulled = false; LAMPE.feux.renderOrder = ORDRE.lisse + 5; scene.add(LAMPE.feux);
  }
  if (LAMPE.feux) LAMPE.feux.visible = false;
}
const _feu = new THREE.Vector3();
function poserFeu(k, x, y, z) { const p = LAMPE.feux.geometry.attributes.position; p.setXYZ(k, x, y, z); p.needsUpdate = true; }   // 0 : moi ; 1 : le fantôme ou l'ami ; 2 et plus : les adversaires
function feuArriere(e, k) { _feu.set(0, .80, -.27).applyMatrix4(e.velo.matrixWorld); poserFeu(k, _feu.x, _feu.y, _feu.z); }
/* à chaque image, mon vélo étant posé */
function eclairerRoute(g, e) {
  if (!LAMPE.on) return; const c = LAMPE.cam, a = at(S.s), v = at(S.s + 17), d = g.position; LAMPE.vise.set(v.x, v.y + .1, v.z);
  c.position.set(d.x + Math.sin(a.h) * .55, d.y + .95, d.z - Math.cos(a.h) * .55); c.lookAt(LAMPE.vise); c.updateMatrixWorld(); PHARE.uPhare.value.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse);
  LAMPE.feux.visible = true; feuArriere(e, 0); if (LAMPE.autre-- <= 0) poserFeu(1, 0, -9999, 0);   // autre : le deuxième cycliste vient d'être posé (second.js)
}
function feuxAdversaires(a) {   // null : on recommence, à chaque image
  if (!LAMPE.on || !LAMPE.feux) return; if (!a) { for (let k = 2; k < 6; k++) poserFeu(k, 0, -9999, 0); LAMPE.adv = 2; return; }
  if (LAMPE.adv > 5) return; a.pointVelo(_feu.set(0, .80, -.27)).applyMatrix4(a.g.matrixWorld); poserFeu(LAMPE.adv++, _feu.x, _feu.y, _feu.z);
}
function feuSecond(e) { if (LAMPE.on && LAMPE.feux) { feuArriere(e, 1); LAMPE.autre = 2; } }
