/* ============ la nuit : le phare et les feux rouges ============
   Le phare est une petite caméra posée sur le guidon : chaque point du sol sait où il tombe dans son faisceau (une image de 128 points, faite ici), les arbres
   et les barrières le savent à leurs coins (phare, dans ambiances.js). Les autres cyclistes ont le même faisceau, posé sur la route comme un tapis de
   lumière (LUEURS) : un deuxième calcul à chaque point de l'image coûterait trop cher. Les feux rouges : un point par cycliste. */
const LAMPE = {on: false, cam: new THREE.PerspectiveCamera(52, 1.9, .3, 70), feux: null, autre: 0, vise: new THREE.Vector3(), loin: 17};   // loin : à combien de mètres devant il vise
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
  if (oui && !LUEURS.m) creerLueurs();
  if (LAMPE.feux) LAMPE.feux.visible = LUEURS.m.visible = false;
}
/* le tapis de lumière devant chaque autre cycliste : des rangées en travers de la route, de plus en plus espacées, jusqu'à 61 m ; douze coins par rangée, dont deux
   exactement à chaque bord du goudron, car l'herbe et la route n'ont pas la même couleur sous la lumière, et qui s'éteint dans l'herbe. Un seul dessin pour tous */
const LUEURS = {m: null, n: 0, max: 5, rangs: [.9, 1.8, 3, 4.6, 6.8, 9.6, 13, 17.5, 23, 30, 38, 48, 61], cols: 12};
function creerLueurs() {
  const {max, rangs, cols} = LUEURS, R = rangs.length, n = max * R * cols, g = new THREE.BufferGeometry(), I = []; for (const [nom, k] of [["position", 3], ["vise", 3], ["herbe", 2]]) { const a = new THREE.BufferAttribute(new Float32Array(n * k), k); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(nom, a); }
  for (let c = 0; c < max; c++) for (let r = 0; r < R - 1; r++) for (let q = 0; q < cols - 1; q++) { const a = (c * R + r) * cols + q, b = a + cols; I.push(a, a + 1, b, a + 1, b + 1, b); }
  g.setIndex(I); g.setDrawRange(0, 0); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5);
  LUEURS.m = new THREE.Mesh(g, matiere({transparent: true, depthWrite: false, side: deux, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -12,
    vertexShader: `${LUMIERE} attribute vec3 vise; attribute vec2 herbe; varying vec3 vP; varying vec3 vC; void main() { vec4 q = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * q; vP = vise; float e = max(0., 1. - vise.z / 62.);
      vC = mix(vec3(.44, .405, .34), vec3(.43, .455, .25), herbe.x) * herbe.y * e * e * (1. - voileA(-q.z)); }`,
    fragmentShader: "precision mediump float; uniform sampler2D uFaisceau; varying highp vec3 vP; varying vec3 vC; void main() { gl_FragColor = vec4(vC * texture2D(uFaisceau, vP.xy / max(vP.z, .3) * .5 + .5).r, 1.); }"}));
  LUEURS.m.name = "feux"; LUEURS.m.frustumCulled = false; LUEURS.m.renderOrder = ORDRE.lisse + .5; LUEURS.m.matrixAutoUpdate = false; scene.add(LUEURS.m);
}
const PARTS = [.35, .7, 1];   // en travers de la route : quatre coins sur le goudron, puis de chaque côté quatre dans l'herbe, le premier contre le bord, les autres à ces parts de la largeur éclairée
const _axe = {f: new THREE.Vector3(), d: new THREE.Vector3(), h: new THREE.Vector3(), p: new THREE.Vector3()};
/* s : le mètre du cycliste ; lat : son écart à l'axe. Même loin derrière moi : sa lumière arrive avant lui, peu à peu */
function lueurDevant(s, lat) {
  const loin = ecart(s, S.s); if (!LAMPE.on || LUEURS.n >= LUEURS.max || loin < -64 || loin > VUE.brume) return; const {m, rangs, cols} = LUEURS, P = m.geometry.attributes.position, V = m.geometry.attributes.vise, H = m.geometry.attributes.herbe, {f, d, h, p} = _axe;
  const ici = pose(s + .55, lat), la = pose(s + LAMPE.loin, trajectoire(s + LAMPE.loin) + lat - trajectoire(s)), y0 = ici.y + .95, tx = 1 / Math.tan(26 * Math.PI / 180); f.set(la.x - ici.x, la.y + .1 - y0, la.z - ici.z).normalize(); d.set(-f.z, 0, f.x).normalize(); h.crossVectors(d, f);
  let k = LUEURS.n++ * rangs.length * cols;
  for (const r of rangs) {
    const t = s + .55 + r, a = at(t), c = Math.cos(a.h), z = Math.sin(a.h), g = -entre(PISTE.GAUCHE, t), e = entre(PISTE.DROITE, t), l = Math.min(3.2, 1 + r * .3), sol = x => hauteur(a.x + c * x, a.z + z * x);
    const poser = (q, x, y, vert, force) => { const i = k + q, X = a.x + c * x, Z = a.z + z * x; P.setXYZ(i, X, y + .03, Z); p.set(X - ici.x, y - y0, Z - ici.z); V.setXYZ(i, p.dot(d) * tx / 1.9, p.dot(h) * tx, p.dot(f)); H.setXY(i, vert, force); };
    for (let q = 0; q < 4; q++) poser(4 + q, lerp(g, e, q / 3), a.y, 0, 1);
    for (const cote of [-1, 1]) {   // l'herbe, du bord vers le dehors : posée sur le talus, un peu plus haut là où il est bombé, sinon elle passerait dessous. Un pont, un talus raide : la lumière s'arrête là
      let x0 = cote < 0 ? g : e, y0 = a.y; const bord = x0; poser(cote < 0 ? 3 : 8, x0 + cote * .05, y0, 1, 1);
      for (let n = 0; n < 3; n++) {
        let x = bord + cote * l * PARTS[n], y = sol(x); if (Math.abs(y - a.y) > 1.8) { x = x0; y = y0; } else y = clamp(2 * sol((x + x0) / 2) + .03 - y0, y + .05 * n + .02, y + .35);
        poser(cote < 0 ? 2 - n : 9 + n, x, y, 1, 1 - PARTS[n]); x0 = x; y0 = y;
      }
    }
    k += cols;
  }
}
function envoyerLueurs() {   // juste avant de dessiner
  const {m, n, rangs, cols} = LUEURS; if (!m) return; m.visible = LAMPE.on && n > 0; if (!m.visible) return;
  m.geometry.setDrawRange(0, n * (rangs.length - 1) * (cols - 1) * 6); for (const a of Object.values(m.geometry.attributes)) { a.updateRange.count = n * rangs.length * cols * a.itemSize; a.needsUpdate = true; }
}
const _feu = new THREE.Vector3();
function poserFeu(k, x, y, z) { const p = LAMPE.feux.geometry.attributes.position; p.setXYZ(k, x, y, z); p.needsUpdate = true; }   // 0 : moi ; 1 : le fantôme ou l'ami ; 2 et plus : les adversaires
function feuArriere(e, k) { _feu.set(0, .80, -.27).applyMatrix4(e.velo.matrixWorld); poserFeu(k, _feu.x, _feu.y, _feu.z); }
/* à chaque image, mon vélo étant posé */
function eclairerRoute(g, e) {
  if (!LAMPE.on) return; const c = LAMPE.cam, a = at(S.s), v = at(S.s + LAMPE.loin), d = g.position; LAMPE.vise.set(v.x, v.y + .1, v.z);
  c.position.set(d.x + Math.sin(a.h) * .55, d.y + .95, d.z - Math.cos(a.h) * .55); c.lookAt(LAMPE.vise); c.updateMatrixWorld(); PHARE.uPhare.value.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse);
  LAMPE.feux.visible = true; feuArriere(e, 0); LUEURS.n = 0; if (LAMPE.autre-- <= 0) poserFeu(1, 0, -9999, 0);   // autre : le deuxième cycliste vient d'être posé (second.js)
}
function feuxAdversaires(a) {   // null : on recommence, à chaque image
  if (!LAMPE.on || !LAMPE.feux) return; if (!a) { for (let k = 2; k < 6; k++) poserFeu(k, 0, -9999, 0); LAMPE.adv = 2; return; }
  if (LAMPE.adv > 5) return; a.pointVelo(_feu.set(0, .80, -.27)).applyMatrix4(a.g.matrixWorld); poserFeu(LAMPE.adv++, _feu.x, _feu.y, _feu.z);
}
function feuSecond(e) { if (LAMPE.on && LAMPE.feux) { feuArriere(e, 1); LAMPE.autre = 2; } }
