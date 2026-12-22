/* ============ la vitesse : traits de BD, caméra de descente, vent et roue libre, le sommet annoncé ============
   Les traits : au-delà de ~40 km/h, des triangles blancs partent du bord de l'écran (jamais en bas au milieu, là où est le coureur).
   La caméra (camBD, lue par camera.js) : en descente rapide elle se baisse de 45 cm et ouvre le champ de 6° ; au-delà de 50 km/h, une légère
   vibration. Le son, très doux et coupé par le bouton Son : le vent, le souffle dans les pentes de plus de 6,5 %, le cliquetis de la roue libre. */
const ALTITUDE = 812, SOMMET = 780, COL_LONG = 820;   // l'altitude du point le plus bas (m), le mètre du sommet, la longueur de la montée (m)
const VIT = {v: 0, fd: 0, jy: 0, jr: 0, n: null, souffle: 0, vus: new Set(), tour: -1};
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

function sonVelo(dt, v, pente, libre, pedale) {   // construit au premier besoin, sur le contexte du bouton Son (son.js)
  const c = SON.ctx; if (!c || !SON.actif || c.state !== "running") return;
  let n = VIT.n;
  if (!n) { n = VIT.n = {};
    const vent = c.createBufferSource(); vent.buffer = SON.bruit; vent.loop = true;   // le vent : le bruit, grave et doux, qui s'ouvre avec la vitesse
    n.fv = c.createBiquadFilter(); n.fv.type = "lowpass"; n.fv.frequency.value = 300; n.fv.Q.value = .4;
    const hp = c.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 80;
    n.vent = c.createGain(); n.vent.gain.value = 0; vent.connect(n.fv); n.fv.connect(hp); hp.connect(n.vent); n.vent.connect(SON.sortie); vent.start(0, .3);
    const R = c.sampleRate, buf = c.createBuffer(1, R, R), d = buf.getChannelData(0);   // la roue libre : 40 petits clics par seconde, un peu irréguliers, rejoués plus vite avec la roue
    for (let k = 0; k < 40; k++) { const t0 = Math.floor((k + (Math.random() - .5) * .3) / 40 * R + R / 80); for (let j = 0; j < R * .004; j++) { const i = t0 + j; if (i < R) d[i] += (Math.random() * 2 - 1) * Math.exp(-j / (R * .0007)); } }
    n.cliq = c.createBufferSource(); n.cliq.buffer = buf; n.cliq.loop = true;
    const bp = c.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 3200; bp.Q.value = .9;
    n.libre = c.createGain(); n.libre.gain.value = 0; n.cliq.connect(bp); bp.connect(n.libre); n.libre.connect(SON.sortie); n.cliq.start();
  }
  const t = c.currentTime, kv = lisse(4, 18, v);
  n.vent.gain.setTargetAtTime(.04 * kv * kv * (.85 + .3 * Math.random()), t, .4); n.fv.frequency.setTargetAtTime(260 + v * 38, t, .4);
  n.libre.gain.setTargetAtTime(libre ? .03 * lisse(2, 6, v) : 0, t, libre ? .12 : .05); n.cliq.playbackRate.setTargetAtTime(clamp(v / 5, .35, 3.2), t, .1);
  const ks = lisse(.065, .1, pente) * (pedale ? 1 : 0);   // le souffle : une expiration douce, de plus en plus rapprochée dans les pentes raides
  VIT.souffle -= dt; if (ks > .05 && VIT.souffle <= 0) { VIT.souffle = 60 / (20 + 14 * ks) * (.9 + .2 * Math.random());
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = SON.bruit; f.type = "bandpass"; f.frequency.value = 850 + 250 * Math.random(); f.Q.value = .8;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.022 * ks, t + .22); g.gain.exponentialRampToValueAtTime(.0005, t + .85); s.connect(f); f.connect(g); g.connect(SON.sortie); s.start(t, Math.random()); s.stop(t + .9); }
}

/* le sommet annoncé, en petit en bas à gauche, 4 s */
function noteSommet(txt) {
  clearTimeout(VIT.noteT); plusTard(() => { $("note").textContent = txt; $("note").classList.add("vu"); });
  VIT.noteT = setTimeout(() => $("note").classList.remove("vu"), 4000);
}
function sommetMaj() {
  if (S.tour !== VIT.tour) { VIT.tour = S.tour; VIT.vus.clear(); }
  if (!S.mode || FILM.actif) return;
  const d = (SOMMET - idx(S.s) + LONG) % LONG; if (d > COL_LONG) return;
  if (d <= 500 && d > 440 && !VIT.vus.has(500)) { VIT.vus.add(500); noteSommet("SOMMET À 500 m"); }
  if (d <= 2 && !VIT.vus.has(0)) { VIT.vus.add(0); noteSommet("LE PETIT COL · " + Math.round(ALTITUDE + Math.max(...PISTE.Y) - Math.min(...PISTE.Y)) + " m"); }
}
function vitesseMaj(dt) {   // à chaque image (jeu.js), avant le cadrage
  const course = !!(S.mode && !S.pause && !FILM.actif && !MENU.ouvert);
  VIT.v = course ? S.vL : 0;
  traitsMaj(dt, lisse(11.1, 18, VIT.v));   // 40 → 65 km/h
  const pedale = JAMBES.actif ? JAMBES.engage : cadence() > 12;
  sonVelo(dt, VIT.v, PISTE.PENTE[idx(S.s)], course && VIT.v > 2.5 && !pedale, course && pedale);
  sommetMaj();
}
