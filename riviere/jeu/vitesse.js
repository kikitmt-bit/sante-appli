/* ============ (12/12, Bulle, lot 3) la vitesse : traits BD, caméra de descente, vent et roue libre, le sommet annoncé ============
   Seulement à vélo avec ?monde=bd (Bulle). Rien de tout ça ailleurs, et rien qui change le monde : tout se fait à chaque image, par le processeur,
   et un seul petit dessin par-dessus l'image (les traits, au bord de l'écran).
   - les traits de vitesse : au-delà de ~40 km/h, des traits blancs plats qui partent du bord de l'écran vers le milieu sans l'atteindre, de plus en
     plus nombreux jusqu'à ~65 km/h ; jamais en bas au milieu (le coureur) ; un triangle chacun, une seule couleur (aucun dégradé, aucun calcul de plus
     par pixel : ils ne couvrent que le bord) ; ?traits=0 sans ;
   - la caméra de descente (camBD, lue par cadrer de moteur/camera.js) : dans une descente rapide (plus de 3 %, plus de ~30 km/h) elle se baisse de
     45 cm et ouvre le champ de 6° ; au-delà de 50 km/h une légère vibration (2 cm au plus à 70 km/h), tirée au hasard image par image ; ?vibre=0 sans ;
   - le son (très doux, coupé par le bouton Son) : le vent qui monte avec la vitesse, le souffle dans les pentes de plus de 6,5 %, le cliquetis de la
     roue libre quand on ne pédale plus ; ?son_velo=0 sans ;
   - le sommet : « SOMMET À 2 km », « 1 km », « 500 m » au passage (selon la longueur de la montée), puis le nom du col et son altitude au sommet ;
     l'altitude à l'écran sous la pente (si la zone la donne : "altitude" du point le plus bas) ; colDuParcours() de moteur/zone_plan.js.
   ?vitesse_essai=55 : faire comme si on roulait à 55 km/h (images et mesures, même à l'arrêt). */
const VBD = {actif: false, v: 0, force: +PARAMS.get("vitesse_essai") || 0, fd: 0, jy: 0, jr: 0, n: null, souffle: 0, hud: 0, vus: new Set(), tourVu: -1};
VBD.actif = typeof JEU_VELO !== "undefined" && JEU_VELO && typeof ZONE_BD === "function" && ZONE_BD() && !!MACHINE.physique;
const TRAITS = (() => {
  if (!VBD.actif || PARAMS.get("traits") === "0") return null;
  const N = 28, pos = new Float32Array(N * 9), alpha = new Float32Array(N * 3), g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute("a", new THREE.BufferAttribute(alpha, 1).setUsage(THREE.DynamicDrawUsage));
  const mat = new THREE.ShaderMaterial({transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, uniforms: {uC: {value: new THREE.Vector3(.96, .97, .94)}},
    vertexShader: "attribute float a; varying float vA; void main() { vA = a; gl_Position = vec4(position.xy, 0., 1.); }",
    fragmentShader: "precision mediump float; uniform vec3 uC; varying float vA; void main() { gl_FragColor = vec4(uC, vA); }"});
  const m = new THREE.Mesh(g, mat); m.frustumCulled = false; const sc = new THREE.Scene(); sc.add(m);
  const L = [], neuf = (l, r0) => {   // un trait : un angle (jamais en bas au milieu, là où roule le coureur), une longueur, une largeur, un rang (ceux de rang bas viennent les premiers)
    let a; do a = Math.random() * Math.PI * 2; while (Math.abs(Math.atan2(Math.sin(a + Math.PI / 2), Math.cos(a + Math.PI / 2))) < .75);
    l.a = a; l.r = r0 === undefined ? .62 + Math.random() * .2 : r0; l.L = .2 + Math.random() * .26; l.w = .005 + Math.random() * .009; l.va = .9 + Math.random() * .9; return l; };
  for (let k = 0; k < N; k++) L.push(neuf({rang: k / N}, .62 + Math.random() * .7));
  return {sc, m, g, pos, alpha, L, N, neuf, k: 0};
})();
function traitsMaj(dt, k) {   // k : de 0 (rien) à 1 (tous) ; les traits filent vers le bord de l'écran
  const T = TRAITS; T.k = k; T.m.visible = k > .01; if (!T.m.visible) return;
  const asp = camera.aspect || 16 / 9, {pos, alpha} = T;
  for (let i = 0; i < T.N; i++) { const l = T.L[i]; l.r += dt * l.va * (1 + k); if (l.r > 1.45) T.neuf(l);
    const c = Math.cos(l.a), s = Math.sin(l.a), r1 = l.r + l.L, dx = c * asp, dl = Math.hypot(dx, s), px = -s / dl, py = dx / dl;   // dans un repère carré (x × l'aspect), puis ramené à l'écran
    const A = [c * asp * l.r, s * l.r], B = [c * asp * r1 + px * l.w, s * r1 + py * l.w], C = [c * asp * r1 - px * l.w, s * r1 - py * l.w], o = i * 9;
    pos[o] = A[0] / asp; pos[o + 1] = A[1]; pos[o + 3] = B[0] / asp; pos[o + 4] = B[1]; pos[o + 6] = C[0] / asp; pos[o + 7] = C[1];
    const al = clamp((k - l.rang) * 4, 0, 1) * .78 * clamp((1.45 - l.r) * 5, 0, 1) * clamp((l.r - .58) * 12, 0, 1); alpha[i * 3] = alpha[i * 3 + 1] = alpha[i * 3 + 2] = al; }
  T.g.attributes.position.needsUpdate = true; T.g.attributes.a.needsUpdate = true;
}
function dessinerTraits() { if (TRAITS && TRAITS.m.visible && !(typeof MENU !== "undefined" && MENU.ouvert)) renderer.render(TRAITS.sc, POST.cam); }   // appelé à la fin de dessiner() (moteur_velo/rendu.js)
/* la caméra de descente, lue par cadrer (moteur/camera.js) à chaque image : {bas, fov, dy, rz} */
const CAM_BD = {bas: 0, fov: 0, dy: 0, rz: 0};
function camBD(dt, S) {
  if (!VBD.actif || !(S.mode || VBD.force)) return null;
  let p = 0; for (let k = 0; k < 30; k += 3) p += PISTE.PENTE[idx(S.s + k)]; p /= 10;   // la pente des 30 m qui viennent
  const v = VBD.v, f = S.fige || !(dt > 0) ? 1 : 1 - Math.exp(-dt / 1.1), voulu = lisse(.03, .075, -p) * lisse(8.5, 13, v);
  VBD.fd += (voulu - VBD.fd) * f;
  const vib = PARAMS.get("vibre") === "0" || S.fige ? 0 : lisse(13.9, 19.4, v), fj = dt > 0 ? 1 - Math.exp(-dt / .045) : 1;   // 50 → 70 km/h
  VBD.jy += (Math.random() - .5 - VBD.jy) * fj; VBD.jr += (Math.random() - .5 - VBD.jr) * fj;
  CAM_BD.bas = .45 * VBD.fd; CAM_BD.fov = 6 * VBD.fd; CAM_BD.dy = .045 * vib * VBD.jy; CAM_BD.rz = .008 * vib * VBD.jr;
  return CAM_BD;
}
/* le son du vélo (Bulle) : construit au premier besoin, sur le contexte du bouton Son (moteur/son.js) */
function sonVeloBD(dt, v, pente, libre, pedale) {
  const c = SON.ctx; if (!c || !SON.actif || c.state !== "running" || PARAMS.get("son_velo") === "0") return;
  let n = VBD.n;
  if (!n) { n = VBD.n = {};
    const vent = c.createBufferSource(); vent.buffer = SON.bruit; vent.loop = true;   // le vent : le bruit, grave et doux, qui s'ouvre avec la vitesse
    n.fv = c.createBiquadFilter(); n.fv.type = "lowpass"; n.fv.frequency.value = 300; n.fv.Q.value = .4;
    const hp = c.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 80;
    n.vent = c.createGain(); n.vent.gain.value = 0; vent.connect(n.fv); n.fv.connect(hp); hp.connect(n.vent); n.vent.connect(SON.n.sortie); vent.start(0, .3);
    const R = c.sampleRate, buf = c.createBuffer(1, R, R), d = buf.getChannelData(0);   // la roue libre : 40 petits clics par seconde, un peu irréguliers, rejoués plus vite avec la roue
    for (let k = 0; k < 40; k++) { const t0 = Math.floor((k + (Math.random() - .5) * .3) / 40 * R + R / 80); for (let j = 0; j < R * .004; j++) { const i = t0 + j; if (i < R) d[i] += (Math.random() * 2 - 1) * Math.exp(-j / (R * .0007)); } }
    n.cliq = c.createBufferSource(); n.cliq.buffer = buf; n.cliq.loop = true;
    const bp = c.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 3200; bp.Q.value = .9;
    n.libre = c.createGain(); n.libre.gain.value = 0; n.cliq.connect(bp); bp.connect(n.libre); n.libre.connect(SON.n.sortie); n.cliq.start();
  }
  const t = c.currentTime, kv = lisse(4, 18, v);
  n.vent.gain.setTargetAtTime(.04 * kv * kv * (.85 + .3 * Math.random()), t, .4); n.fv.frequency.setTargetAtTime(260 + v * 38, t, .4);
  n.libre.gain.setTargetAtTime(libre ? .03 * lisse(2, 6, v) : 0, t, libre ? .12 : .05); n.cliq.playbackRate.setTargetAtTime(clamp(v / 5, .35, 3.2), t, .1);
  const ks = lisse(.065, .1, pente) * (pedale ? 1 : 0);   // le souffle : une expiration douce, de plus en plus rapprochée dans les pentes raides
  VBD.souffle -= dt; if (ks > .05 && VBD.souffle <= 0) { VBD.souffle = 60 / (20 + 14 * ks) * (.9 + .2 * Math.random());
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = SON.bruit; f.type = "bandpass"; f.frequency.value = 850 + 250 * Math.random(); f.Q.value = .8;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.022 * ks, t + .22); g.gain.exponentialRampToValueAtTime(.0005, t + .85); s.connect(f); f.connect(g); g.connect(SON.n.sortie); s.start(t, Math.random()); s.stop(t + .9); }
}
/* (12/12, Kiki) le sommet en petit en bas à gauche, 4 s (#note) ; ?annonce_sommet=1 : la grande annonce d'avant ; ?annonce_sommet=0 : rien */
function noteSommet(txt) {
  const q = PARAMS.get("annonce_sommet"); if (q === "0") return; if (q === "1") { annoncer(txt); return; }
  const el = $("note"); if (!el) return; clearTimeout(VBD.noteT);
  plusTard(() => { el.textContent = txt; el.classList.add("vu"); }); VBD.noteT = setTimeout(() => el.classList.remove("vu"), 4000);
}
/* le sommet annoncé, l'altitude à l'écran (4 fois par seconde) */
function sommetMaj(dt) {
  const C = colDuParcours(), el = $("hAlt"); if (!C) { if (el && !el.hidden) el.hidden = true; return; }
  const N = PISTE.N, i = idx(S.s); let d = C.iS - i; if (BOUCLE) d = ((d % N) + N) % N; const L = C.iS - C.i0;
  if (S.tour !== VBD.tourVu) { VBD.tourVu = S.tour; VBD.vus.clear(); }
  if (S.mode && !FILM.actif && d <= L) {
    const reperes = [[2000, "SOMMET À 2 km"], [1000, "SOMMET À 1 km"], [500, "SOMMET À 500 m"]].filter(([m]) => m < L - 80);
    for (const [m, txt] of reperes) if (d <= m && d > m - 60 && !VBD.vus.has(m)) { VBD.vus.add(m); noteSommet(txt); }
    if (PAYSAGES.actif && d <= 2 && !VBD.vus.has(0)) { VBD.vus.add(0); noteSommet("SOMMET · LES HUIT PAYSAGES"); } // @paysages-pc
    if (d <= 2 && !VBD.vus.has(0)) { VBD.vus.add(0); const don = PLAN.zone.donnees; noteSommet((don.col || NIVEAU.nom || "LE COL").toUpperCase() + (don.altitude ? " · " + Math.round(+don.altitude + C.haut - C.bas) + " m" : "")); }
  }
  if ((VBD.hud -= dt) > 0 || !el) return; VBD.hud = .25;
  const base = PLAN && PLAN.zone && +PLAN.zone.donnees.altitude, voir = !!(base && S.mode), txt = voir ? String(Math.round(base + PISTE.Y[i] - C.bas)) : "", v = $("vAlt");
  plusTard(() => { if (el.hidden === voir) el.hidden = !voir; if (v.textContent !== txt) v.textContent = txt; });   // (Bulle lot 4) entre deux images avec ?hud_entre=1
}
function vitesseMaj(dt) {   // à chaque image (jeu.js), avant le cadrage
  if (!VBD.actif) return;
  if (!VBD.corps) { VBD.corps = true; document.body.classList.add("bulle"); if (PARAMS.get("chauffe") === "1") chaufferAnnonce(); }
  const course = !!(S.mode && !S.pause && !FILM.actif && !(typeof MENU !== "undefined" && MENU.ouvert));
  VBD.v = VBD.force ? VBD.force / 3.6 : course ? S.vL : 0;
  if (TRAITS) traitsMaj(dt, lisse(11.1, 18, VBD.v));   // 40 → 65 km/h
  const p = PISTE.PENTE[idx(S.s)], pedale = JAMBES.actif ? JAMBES.engage : cadence() > 12, libre = course && VBD.v > 2.5 && !pedale;
  sonVeloBD(dt, course ? VBD.v : 0, p, libre, course && pedale);
  sommetMaj(dt);
}
