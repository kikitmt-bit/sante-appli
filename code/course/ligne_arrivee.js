/* ============ l'arrivée : un parcours qui va d'un endroit à un autre ============
   Kiki, 24/12 : le chrono part au premier coup de pédale et s'arrête à la ligne d'arrivée. La ligne est un bandeau à damier, léger et transparent, du sol à un mètre de haut, en travers du chemin ;
   il s'efface quand on le franchit. Ensuite le vélo ralentit tout seul, le chrono est arrêté, puis vient la fin de la sortie en trois images (arrivee.js). Le fantôme finit son parcours, et s'arrête de la même façon.
   Chargé par les circuits à l'essai seulement (fabriquer.py). M_ARRIVEE : le mètre de la ligne ; DEMI : la demi-largeur du passage (circuit.json). */
const ARRIVER = {sortie: null, t: -1, v: 0, dit: "", bande: null, vue: {value: 1}};
const freiner = (v, t) => { const T = v > 10 ? 48 / v : 4.8, u = Math.min(t, T); return {d: v * (u - u * u / (2 * T)), v: v * (1 - u / T), fini: t >= T}; };   // arrêté en 4,8 s, en 24 m au plus
/* les autres cyclistes, sur un circuit qui en a (« adversaires » dans circuit.json) : la vitesse permise à celui qui est d mètres devant toi ; il met pied à terre juste après la ligne */
const finDuCircuit = d => { const fin = M_ARRIVEE + 13 - (S.s > LONG - 30 ? S.s - LONG : S.s) - d; return fin < 45 ? Math.max(0, fin * .3) : 99; };

function franchirArrivee() {
  const A = ARRIVER, F = FANTOME, entier = S.tour > 0, t = S.t - S.tourT0, mieux = !record || t < record, bravo = entier && mieux && S.mode === "vraie";
  Object.assign(A, {t: 0, v: S.v2, s0: S.s, dit: "Arrivée" + (entier ? " · " + chrono(t) : "")}); document.body.classList.add("au-bout");
  if (!entier) return annoncer("ARRIVÉE");   // parti au milieu (?s=) : pas de temps
  F.trace.push(Math.round(t * 10) / 10, M_ARRIVEE); const tour = {t, pts: F.trace}; F.trace = []; F.seance = tour; S.tours.push(t); S.fete = {n: 1, record: bravo}; moment("tour", {n: 1, tl: t, record: bravo, avant: record});
  if (bravo && !PARAMS.has("s")) { record = t; F.record = tour; try { localStorage.setItem(CLE_RECORD, String(t)); localStorage.setItem(CLE_FANTOME, JSON.stringify(tour)); } catch (e) {} }
  annoncer("ARRIVÉE · " + chrono(t) + (bravo ? " · RECORD !" : ""));
}
{
  const avancer0 = avancer, ligne0 = passerLaLigne, poser0 = poserImage, fantome0 = sFantome, tableau0 = majTableau;
  avancer = (now, dt) => {
    const A = ARRIVER; if (A.sortie !== S.tours) { Object.assign(A, {sortie: S.tours, t: -1, dit: ""}); document.body.classList.remove("au-bout"); }
    if (A.t < 0) { avancer0(now, dt); if (S.s >= M_ARRIVEE && S.s < M_ARRIVEE + 40) franchirArrivee(); return; }
    capteursMaj(dt); A.t += dt; S.tourT0 -= dt;   // S.t ne bouge plus : la durée et le temps sont ceux de la ligne ; l'heure du fantôme, elle, continue
    const f = freiner(A.v, A.t); S.s = A.s0 + f.d; S.v = S.v1 = S.v2 = S.vd = BT.v = f.v;
    if (f.fini && A.t > 6.4 && !S.pause) $("bFin").dispatchEvent(new PointerEvent("pointerdown"));   // comme si l'on touchait « Fin »
  };
  passerLaLigne = () => { const depart = S.tour === 0; ligne0(); if (depart && S.lance) S.tourT0 = 0; };   // le chrono compte depuis le tout premier coup de pédale
  sFantome = (f, tau) => { const p = f.pts, T = p[p.length - 2], fin = p[p.length - 1]; return tau <= T ? fantome0(f, tau) : fin + freiner(clamp(fantome0(f, T + 1) - fin, 0, 14), tau - T).d; };
  majTableau = () => { if (ARRIVER.t < 0) tableau0(); };
  poserImage = dt => { poser0(dt); bandeMaj(); };
}

{ const e = document.createElement("style"); e.textContent = "body.au-bout #fReprendre { display:none }"; document.head.appendChild(e); }   // la balade est finie : on ne la reprend pas

/* le bandeau : des carreaux de 26 cm, blancs et sombres, plus légers vers le haut ; au loin les carreaux se fondent, rien ne pétille */
function bandeau(s, demi, haut = 1.04, carreau = .26) {
  const n = 12, P = [], U = [], I = [], L = Math.max(2, Math.round(2 * demi / carreau / 2) * 2), a = at(s);
  for (let i = 0; i <= n; i++) { const d = lerp(-demi, demi, i / n), x = a.x + Math.cos(a.h) * d, z = a.z + Math.sin(a.h) * d; for (const h of [0, 1]) { P.push(x, a.y + .03 + h * haut, z); U.push(i / n * L, h * haut / carreau); } if (i < n) I.push(2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 2, 2 * i + 1, 2 * i + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I);
  const m = new THREE.Mesh(g, matiere({transparent: true, depthWrite: false, side: deux, uniforms: {uVue: ARRIVER.vue}, vertexShader: `${LUMIERE} varying vec3 cA, cB; varying highp vec2 vU; void main() { vU = uv; vec4 q = viewMatrix * vec4(position, 1.); cA = fini(vec3(.10, .13, .17), -q.z, position); cB = fini(vec3(.97, .96, .92), -q.z, position); gl_Position = projectionMatrix * q; }`,
    fragmentShader: `precision mediump float; uniform float uVue; varying vec3 cA, cB; varying highp vec2 vU; void main() { highp vec2 f = max(fwidth(vU), vec2(.001)), q = clamp((abs(fract(vU * .5) * 2. - 1.) - .5) / f + .5, 0., 1.);
      float k = mix(q.y, 1. - q.y, q.x), h = vU.y / ${(haut / carreau).toFixed(2)}; gl_FragColor = vec4(mix(cA, cB, k), mix(.42, .66, k) * (1. - .55 * h) * uVue); }`}));
  m.name = "arrivee"; m.renderOrder = ORDRE.lisse + 6; m.matrixAutoUpdate = false; m.visible = false; scene.add(m); return m;
}
function bandeMaj() {
  const A = ARRIVER; A.bande = A.bande || bandeau(M_ARRIVEE, DEMI); A.vue.value = 1 - lisse(M_ARRIVEE - .4, M_ARRIVEE + 1.8, S.s); A.bande.visible = S.s > M_ARRIVEE - 260 && A.vue.value > .01;
}
quandMonde(() => {   // préparé pendant le chargement : la carte graphique du vélo s'y arrêtait un tiers de seconde, à 260 m du portail (mesuré le 24/12)
  const m = ARRIVER.bande = ARRIVER.bande || bandeau(M_ARRIVEE, DEMI), cible = new THREE.WebGLRenderTarget(4, 4), petite = new THREE.Scene(); petite.autoUpdate = false; petite.children = [m];
  m.visible = true; m.frustumCulled = false; renderer.setRenderTarget(cible); renderer.render(petite, camera); renderer.setRenderTarget(null); m.visible = false; m.frustumCulled = true; cible.dispose();
});
const texteArrivee = () => ARRIVER.dit || (S.tour ? "Chrono " + chrono(S.t - S.tourT0) : "Prêt à partir");
