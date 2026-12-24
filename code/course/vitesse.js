/* ============ la vitesse : traits de BD, caméra de descente, vent et roue libre, le sommet annoncé ============
   Les traits : au-delà de ~40 km/h, des triangles blancs partent du bord de l'écran (jamais en bas au milieu, là où est le coureur).
   La caméra (camBD, lue par camera.js) : en descente rapide elle se baisse de 45 cm et ouvre le champ de 6° ; au-delà de 50 km/h, une légère
   vibration. Le son : son.js. */
const ALTITUDE = 812, COL_LONG = 930;   // l'altitude du point le plus bas (m), la longueur de la montée (m)
const VIT = {v: 0, fd: 0, jy: 0, jr: 0, vus: new Set(), tour: -1};
const TRAITS = (() => {
  const N = 28, pos = new Float32Array(N * 9), alpha = new Float32Array(N * 3), g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute("a", new THREE.BufferAttribute(alpha, 1).setUsage(THREE.DynamicDrawUsage));
  const mat = new THREE.ShaderMaterial({transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, uniforms: {uC: {value: new THREE.Vector3(.96, .97, .94)}},
    vertexShader: "attribute float a; varying float vA; void main() { vA = a; gl_Position = vec4(position.xy, 0., 1.); }",
    fragmentShader: "precision mediump float; uniform vec3 uC; varying float vA; void main() { gl_FragColor = vec4(uC, vA); }"});
  const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.visible = false; m.renderOrder = ORDRE.lisse + 20; scene.add(m);
  const L = [], neuf = (l, r0) => {   // un trait : un angle (jamais en bas au milieu, là où roule le coureur), une longueur, une largeur, un rang (ceux de rang bas viennent les premiers)
    let a; do a = Math.random() * Math.PI * 2; while (Math.abs(Math.atan2(Math.sin(a + Math.PI / 2), Math.cos(a + Math.PI / 2))) < .75);
    l.a = a; l.r = r0 === undefined ? .62 + Math.random() * .2 : r0; l.L = .2 + Math.random() * .26; l.w = .005 + Math.random() * .009; l.va = .9 + Math.random() * .9; return l; };
  for (let k = 0; k < N; k++) L.push(neuf({rang: k / N}, .62 + Math.random() * .7));
  return {m, g, pos, alpha, L, N, neuf, k: 0};
})();
function traitsMaj(dt, k) {   // k : de 0 (rien) à 1 (tous) ; les traits filent vers le bord de l'écran
  const T = TRAITS; T.k = k; T.m.visible = k > .01; if (!T.m.visible) return;
  const asp = camera.aspect || 1.7777777777777777, {pos, alpha} = T;
  for (let i = 0; i < T.N; i++) { const l = T.L[i]; l.r += dt * l.va * (1 + k); if (l.r > 1.45) T.neuf(l);
    const c = Math.cos(l.a), s = Math.sin(l.a), r1 = l.r + l.L, dx = c * asp, dl = Math.hypot(dx, s), px = -s / dl, py = dx / dl;   // dans un repère carré (x × l'aspect), puis ramené à l'écran
    const A = [c * asp * l.r, s * l.r], B = [c * asp * r1 + px * l.w, s * r1 + py * l.w], C = [c * asp * r1 - px * l.w, s * r1 - py * l.w], o = i * 9;
    pos[o] = A[0] / asp; pos[o + 1] = A[1]; pos[o + 3] = B[0] / asp; pos[o + 4] = B[1]; pos[o + 6] = C[0] / asp; pos[o + 7] = C[1];
    const al = clamp((k - l.rang) * 4, 0, 1) * .78 * clamp((1.45 - l.r) * 5, 0, 1) * clamp((l.r - .58) * 12, 0, 1); alpha[i * 3] = alpha[i * 3 + 1] = alpha[i * 3 + 2] = al; }
  T.g.attributes.position.needsUpdate = true; T.g.attributes.a.needsUpdate = true;
}

const CAM_BD = {bas: 0, fov: 0, dy: 0, rz: 0};
function camBD(dt, S) {   // la caméra de descente
  if (!S.mode) return null;
  let p = 0; for (let k = 0; k < 30; k += 3) p += PISTE.PENTE[idx(S.s + k)]; p /= 10;   // la pente des 30 m qui viennent
  const v = VIT.v, f = S.fige || !(dt > 0) ? 1 : 1 - Math.exp(-dt / 1.1), voulu = lisse(.03, .075, -p) * lisse(8.5, 13, v);
  VIT.fd += (voulu - VIT.fd) * f;
  const vib = S.fige ? 0 : lisse(13.9, 19.4, v), fj = dt > 0 ? 1 - Math.exp(-dt / .045) : 1;   // 50 → 70 km/h
  VIT.jy += (Math.random() - .5 - VIT.jy) * fj; VIT.jr += (Math.random() - .5 - VIT.jr) * fj;
  CAM_BD.bas = .45 * VIT.fd; CAM_BD.fov = 6 * VIT.fd; CAM_BD.dy = .045 * vib * VIT.jy; CAM_BD.rz = .008 * vib * VIT.jr;
  return CAM_BD;
}

/* le sommet annoncé 4 s, à la place du nom du lieu */
function noteSommet(txt) { clearTimeout(VIT.noteT); VIT.note = txt; VIT.noteT = setTimeout(() => { VIT.note = ""; }, 4000); }
function sommetMaj() {
  if (S.tour !== VIT.tour) { VIT.tour = S.tour; VIT.vus.clear(); }
  if (!S.mode) return;
  const d = (SOMMET - idx(S.s) + LONG) % LONG; if (d > COL_LONG) return;
  if (d <= 500 && d > 440 && !VIT.vus.has(500)) { VIT.vus.add(500); noteSommet("SOMMET À 500 m"); }
  if (d <= 2 && !VIT.vus.has(0)) { VIT.vus.add(0); noteSommet("LE PETIT COL · " + Math.round(ALTITUDE + Math.max(...PISTE.Y) - Math.min(...PISTE.Y)) + " m"); }
}
function vitesseMaj(dt) {   // à chaque image (jeu.js), avant le cadrage
  const course = !!(S.mode && !S.pause && !MENU.ouvert);
  VIT.v = course ? S.vL : 0;
  traitsMaj(dt, lisse(11.1, 18, VIT.v));   // 40 → 65 km/h
  const pedale = JAMBES.actif ? JAMBES.engage : cadence() > 12;
  sonMaj(dt, {course, v: VIT.v, pente: PISTE.PENTE[idx(S.s)], libre: course && VIT.v > 2.5 && !pedale, pedale: course && pedale});
  sommetMaj();
}
