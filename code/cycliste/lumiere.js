/* ============ la lumière sur le cycliste (Kiki, 27/12 : « le décor, un jeu PS4 ; le cycliste, un jeu PS2 ») ============
   Des dégradés et des ombres douces, comme sur le décor, à la place des deux tons nets et du trait noir. Le corps se fait de l'ombre à lui-même : quinze formes simples
   (dos, tête, bras, cuisses, mollets), posées sur ses os à chaque image, disent à chaque coin ce qui lui cache le ciel (les creux) et ce qui lui cache le soleil.
   Rien n'est préparé d'avance, rien n'est relu : ça suit tous ses gestes, et le calcul se fait aux coins, pas aux points.
     ?bd=1   l'ancien dessin, pour comparer */
const PEINT = !/[?&]bd=1/.test(location.search), FRANGE = !/[?&]frange=0/.test(location.search);   // frange : le bord doux (matieres.js)
/* [os du départ, os de l'arrivée, rayon en mètres, décalage de côté, partie du corps (figurine.js, FORMES_OS), part de la longueur] ; la tête est une boule au-dessus de son os */
const FORMES = [["pelvis", "spine_03", .095, .062, 0], ["pelvis", "spine_03", .095, -.062, 0], ["spine_03", "neck_01", .105, 0, 0, .6], ["clavicle_l", "upperarm_l", .056, 0, 0], ["clavicle_r", "upperarm_r", .056, 0, 0], ["head", null, .105, 0, 1], ["neck_01", "head", .054, 0, 2],
  ["upperarm_l", "lowerarm_l", .048, 0, 3], ["upperarm_r", "lowerarm_r", .048, 0, 4], ["lowerarm_l", "hand_l", .038, 0, 5], ["lowerarm_r", "hand_r", .038, 0, 6], ["thigh_l", "calf_l", .074, 0, 7], ["thigh_r", "calf_r", .074, 0, 8], ["calf_l", "foot_l", .050, 0, 9], ["calf_r", "foot_r", .050, 0, 10]];
const boutsDe = (repos, [x, y, , c, , part = 1]) => { const a = repos(x), b = y ? repos(y) : null; if (!b) a.y += .10; else { a.x += c; b.x += c; b.sub(a).multiplyScalar(part).add(a); } return [a, b]; };
/* fondre : là où une autre partie du corps touche la sienne (l'épaule et le dos, le bras et l'avant-bras, la cuisse et le mollet), un coin prend la moyenne des deux orientations : la lumière passe d'un seul tenant, dans toutes les poses */
const CREUX_GL = `uniform vec4 uFa[${FORMES.length}], uFb[${FORMES.length}];
  vec3 fondre(vec3 p, vec3 n, float mienne) { if (abs(mienne - 1.) < .5) return n; vec3 m = n;
    for (int i = 0; i < ${FORMES.length}; i++) { vec3 a = uFa[i].xyz, ab = uFb[i].xyz - a, d = p - a - ab * clamp(dot(p - a, ab) / max(dot(ab, ab), 1e-5), 0., 1.); float l = max(length(d), 1e-4), g = clamp(1. - (l - uFa[i].w - .010) / .040, 0., 1.); m += d / l * g * g * step(.5, abs(uFb[i].w - mienne)); }
    return normalize(m); }
  vec2 creux(vec3 p, vec3 n) { float ciel = 1., jour = 1.; vec3 o = p + n * .028;
    for (int i = 0; i < ${FORMES.length}; i++) { vec3 a = uFa[i].xyz, ab = uFb[i].xyz - a; float r = uFa[i].w, bb = max(dot(ab, ab), 1e-5);
      vec3 d = a + ab * clamp(dot(p - a, ab) / bb, 0., 1.) - p; float l = max(length(d), r * .9); ciel *= 1. - .82 * clamp(dot(n, d) * r * r / (l * l * l), 0., 1.);
      vec3 oa = o - a; float k = dot(SOLEIL, ab); vec3 c = a + ab * clamp((dot(oa, ab) - dot(oa, SOLEIL) * k) / max(bb - k * k, 1e-5), 0., 1.) - o; float t = max(dot(c, SOLEIL), 1e-3);
      jour = min(jour, smoothstep(-.5, .5, 3.2 * (length(c - SOLEIL * t) - r) / t)); }
    return vec2(ciel, jour); }`;
/* les formes d'un squelette, à leur place du moment ; calculées une fois par image, quel que soit le nombre de dessins qui s'en servent */
const SQUELETTES = new WeakMap(), LOIN_FORME = () => Array.from({length: FORMES.length}, () => new THREE.Vector4(0, -1e4, 0, .01)), SANS_FORMES = {a: LOIN_FORME(), b: LOIN_FORME()};
function formesDe(sk, neuf, r3 = renderer) {   // r3 : le jeu, ou le vestiaire, qui a le sien
  let F = SQUELETTES.get(sk); const v = formesDe.v || (formesDe.v = new THREE.Vector3());
  if (!F) { const rang = n => sk.bones.findIndex(b => b.name === n), repos = n => new THREE.Vector3().setFromMatrixPosition(new THREE.Matrix4().copy(sk.boneInverses[rang(n)]).invert()), dans = (n, p) => p.clone().applyMatrix4(sk.boneInverses[rang(n)]);
    SQUELETTES.set(sk, F = {a: LOIN_FORME(), b: LOIN_FORME(), L: FORMES.map(f => { const [a, b] = boutsDe(repos, f), y = f[5] ? f[0] : f[1] || f[0]; return [sk.bones[rang(f[0])], dans(f[0], a), sk.bones[rang(y)], dans(y, b || a), f[2], f[4]]; }), image: -1}); }
  const im = r3.info.render.frame; if (F.image === im && F.par === r3 && im && !neuf) return F; F.image = im; F.par = r3;
  F.L.forEach(([x, a, y, b, r, q], i) => { v.copy(a).applyMatrix4(x.matrixWorld); F.a[i].set(v.x, v.y, v.z, r); v.copy(b).applyMatrix4(y.matrixWorld); F.b[i].set(v.x, v.y, v.z, q); });
  return F;
}
/* pareil pour un corps enregistré : ses os sont des matrices (trois lignes chacun) dans son groupe g, à partir d'une pose de référence où ses formes ont été relevées (posture.formes, atelier/adversaires.py) */
function formesEnregistrees(F, noms, posture, V, g, neuf) {
  const im = renderer.info.render.frame, v = formesDe.v || (formesDe.v = new THREE.Vector3()); if (F.image === im && F.de === posture && !neuf) return F; F.image = im;
  if (F.de !== posture) { F.de = posture; F.L = (posture.formes || []).map((q, i) => { const f = FORMES[i]; return [noms.indexOf(f[0]) * 12, q[0], q[1], q[2], noms.indexOf(f[5] ? f[0] : f[1] || f[0]) * 12, q[3], q[4], q[5], f[2], f[4]]; }); }
  const la = (k, x, y, z) => v.set(V[k] * x + V[k + 1] * y + V[k + 2] * z + V[k + 3], V[k + 4] * x + V[k + 5] * y + V[k + 6] * z + V[k + 7], V[k + 8] * x + V[k + 9] * y + V[k + 10] * z + V[k + 11]).applyMatrix4(g.matrixWorld), t = g.scale.x;
  F.L.forEach(([i, x, y, z, j, X, Y, Z, r, q], k) => { la(i, x, y, z); F.a[k].set(v.x, v.y, v.z, r * t); la(j, X, Y, Z); F.b[k].set(v.x, v.y, v.z, q); }); return F;
}
/* avant chaque dessin : la matière est commune à tous les cyclistes, ses formes sont celles de celui qu'on dessine */
function avecFormes(o, squelette, formes) { o.onBeforeRender = (r, s, c, g, m) => { const sk = squelette && squelette(), F = formes ? formes() : sk ? formesDe(sk, false, r) : SANS_FORMES, U = m.uniforms; if (!U || !U.uFa) return; U.uFa.value = F.a; U.uFb.value = F.b; m.uniformsNeedUpdate = true; }; }
/* de quoi c'est fait (figurine.js, MAT) : (force du reflet, sa finesse, le duvet qui éclaircit les bords) ; la peau, le maillot, le lycra, la laine et le coton, le cuir et la gomme, les cheveux, la coque d'un casque, le verre */
const SORTES_GL = `vec3 sorteDe(float s) { return s < .5 ? vec3(.07, 14., 0.) : s < 1.5 ? vec3(.05, 9., .10) : s < 2.5 ? vec3(.17, 15., .16) : s < 3.5 ? vec3(0., 8., .14) : s < 4.5 ? vec3(.24, 28., .04) : s < 5.5 ? vec3(.13, 22., .06) : s < 6.5 ? vec3(.62, 62., 0.) : vec3(1.1, 110., 0.); }`;
/* la partie du corps d'un os (la même table que figurine.js, FORMES_OS) */
const formeOs = os => { const c = /_r$/.test(os) ? 1 : 0; return /^neck/.test(os) ? 2 : /^head/.test(os) ? 1 : /^upperarm/.test(os) ? 3 + c : /^(lowerarm|hand|thumb|index|middle|ring|pinky)/.test(os) ? 5 + c : /^thigh/.test(os) ? 7 + c : /^(calf|foot|ball)/.test(os) ? 9 + c : 0; };
/* l'image des plis, lue une fois ; en attendant, un tissu lisse */
const PLIS = {value: (() => { const t = new THREE.DataTexture(new Uint8Array([128, 128, 0, 255]), 1, 1, THREE.RGBAFormat); t.needsUpdate = true; return t; })()};
const lirePlis = () => lirePlis.fait = lirePlis.fait || lireFichier("plis.webp", () => {}, DOSSIER_COUREUR).then(bitmap).then(b => { const t = texture(b, {repete: true}); if (renderer.initTexture) renderer.initTexture(t); PLIS.value = t; }).catch(e => { lirePlis.fait = null; console.warn("les plis :", e); });
/* le relief du tissu : l'orientation du point penche selon la pente lue dans l'image ; w : la place du point, t : aTissu. Renvoie aussi le creux */
const PLIER = `uniform sampler2D uPlis; vec4 plier(vec3 n, vec3 w, vec3 t) { vec3 r = texture2D(uPlis, t.xy).rgb; if (t.z < .01) return vec4(n, 0.); vec3 dx = dFdx(w), dy = dFdy(w), a = cross(dy, n), b = cross(n, dx); vec2 tx = dFdx(t.xy), ty = dFdy(t.xy), p = (r.xy - .502) * 1.6 * t.z;
    vec3 gu = tx.x * a + ty.x * b, gv = tx.y * a + ty.y * b; float s = dot(dx, a) < 0. ? -1. : 1.; return vec4(normalize(n - s * (gu / max(length(gu), 1e-9) * p.x + gv / max(length(gv), 1e-9) * p.y)), r.b * t.z); }`;
/* la lumière d'un point. j : la couleur au soleil, o : à l'ombre (elles changent avec l'heure, comme avant) ; n : son orientation ; v : vers l'œil ; cr : ciel et soleil cachés ; s : sa sorte (SORTES_GL) ; e : la couleur du reflet.
   Un bord qui s'en va fonce dans sa propre couleur : c'est ce qui le détache du décor, à la place du trait noir.
   Jamais pow d'un nombre qui peut être négatif : la norme ne dit pas ce que ça vaut, chaque carte graphique fait ce qu'elle veut */
const PEINDRE = `vec3 peindre(vec3 j, vec3 o, vec3 n, vec3 v, vec2 cr, float peau, vec3 s, vec3 e, out float d) { float nl = dot(n, SOLEIL), h = n.y * .5 + .5, rose = (nl - .08) / .28; vec3 demi = SOLEIL + v; d = smoothstep(-.12, .88, nl) * cr.y;
    vec3 c = mix(o * (.58 + .50 * h) * mix(.42, 1., cr.x), j * (.88 + .14 * h) * mix(.72, 1., cr.x), d);
    c += j * vec3(.10, .022, .0) * peau * exp(-rose * rose) * cr.y;
    float nv = max(dot(n, v), 0.), f = 1. - nv, r = pow(max(dot(n, demi) / max(length(demi), 1e-3), 0.), s.y) * step(0., nl); c += e * s.x * r * cr.y;
    c += (o + e * .10) * s.z * f * f * f * cr.x;
    return c * (1. - .36 * smoothstep(.62, 1., f)); }`;
/* ---- l'ombre sur la route ----
   Floue, bleutée comme celles du décor, à la forme du cycliste et de son vélo. Elle est calculée d'après les mêmes formes simples dans une petite image (144 points de côté pour toi, 96 pour les autres), puis posée sur la route :
   aucun triangle de plus. Nette sous les roues, de plus en plus floue en s'éloignant. Jamais plus longue que 1,1 fois ce qui la fait : au soleil couchant elle traverserait le fossé. Une roue prise par la tranche devient une ligne floue (abs(k)), jamais des pointillés.
     ?ombre=0   l'ovale d'avant : le choix revient à Kiki */
const OMBRE_ROUTE = PEINT && !/[?&]ombre=0/.test(location.search);
const TUBES = [[0, .34, -.42, 0, .27, 0], [0, .34, -.42, 0, .80, -.17], [0, .27, 0, 0, .95, -.22], [0, .80, -.17, 0, .84, .42], [0, .27, 0, 0, .70, .45], [0, .90, .42, 0, .34, .58], [-.2, .92, .5, .2, .92, .5]], COTE = 2.15;
function ombreAuSol(g, S) {
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
  if (!S.m) {
    const points = g.userData.ombre ? 96 : 144;   // le tien est toujours de près ; un trait plus fin qu'un point sortirait en pointillés
    const n = TUBES.length, v4 = () => Array.from({length: n}, () => new THREE.Vector4());
    S.cible = new THREE.WebGLRenderTarget(points, points, {depthBuffer: false, stencilBuffer: false});
    S.u = {uFa: {value: SANS_FORMES.a}, uFb: {value: SANS_FORMES.b}, uTa: {value: v4()}, uTb: {value: v4()}, uAv: {value: V()}, uAr: {value: V()}, uEssieu: {value: V()}, uO: {value: V()}, uU: {value: V()}, uV: {value: V()}, uVers: {value: V()}, uRayon: {value: new THREE.Vector2(.34, .34)}}; S.rang = ombreAuSol.n = (ombreAuSol.n || 0) + 1;
    const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({uniforms: S.u, depthTest: false, depthWrite: false, vertexShader: "varying vec2 vU; void main() { vU = position.xy; gl_Position = vec4(position.xy, 0., 1.); }",
      fragmentShader: `precision highp float; varying vec2 vU; uniform vec3 uO, uU, uV, uVers, uAv, uAr, uEssieu; uniform vec2 uRayon; uniform vec4 uFa[${FORMES.length}], uFb[${FORMES.length}], uTa[${n}], uTb[${n}];
        float bord(float e, float t) { return smoothstep(-.5, .5, e / (.062 + .075 * t)); }
        float tige(vec3 o, vec3 a, vec3 b, float r) { vec3 ab = b - a, oa = o - a; float bb = max(dot(ab, ab), 1e-5), k = dot(uVers, ab); vec3 c = a + ab * clamp((dot(oa, ab) - dot(oa, uVers) * k) / max(bb - k * k, 1e-5), 0., 1.) - o; float t = max(dot(c, uVers), 0.); return bord(length(c - uVers * t) - r, t); }
        float roue(vec3 o, vec3 c, float R) { float k = dot(uVers, uEssieu); k = abs(k) < .12 ? (k < 0. ? -.12 : .12) : k; float t = dot(c - o, uEssieu) / k; vec3 q = o + uVers * t - c; q -= uEssieu * dot(q, uEssieu); float hors = max(-t, 0.); return max(bord(abs(length(q) - R + .015) * abs(k) - .017, clamp(q.y + R, 0., .7)), smoothstep(0., .05, hors)); }
        void main() { vec3 o = uO + uU * vU.x + uV * vU.y; float s = min(roue(o, uAv, uRayon.x), roue(o, uAr, uRayon.y)); for (int i = 0; i < ${FORMES.length}; i++) s = min(s, tige(o, uFa[i].xyz, uFb[i].xyz, uFa[i].w)); for (int i = 0; i < ${n}; i++) s = min(s, tige(o, uTa[i].xyz, uTb[i].xyz, .02)); gl_FragColor = vec4(vec3(1. - s), 1.); }`}));
    q.frustumCulled = false; S.scene = new THREE.Scene(); S.scene.add(q); S.oeil = new THREE.Camera();
    S.m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), matiere({transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor,
      uniforms: {tMasque: {value: S.cible.texture}, uForce: {value: 1}}, vertexShader: "varying vec2 vU; void main() { vU = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
      fragmentShader: "varying vec2 vU; uniform sampler2D tMasque; uniform float uForce; void main() { vec3 t = vec3(.50, .60, .81); @NUIT t = vec3(.62, .68, .82); NUIT@ float a = texture2D(tMasque, vU * .5 + .5).r * uForce * (1. - smoothstep(.66, 1., length(vU))); if (a < .004) discard; gl_FragColor = vec4(mix(vec3(1.), t, a), 1.); }"}));
    S.m.frustumCulled = false; S.m.name = "tache-coureur"; scene.add(S.m);
  }
  const t = S.m, U = S.u; t.visible = g.visible; if (!t.visible) return;
  const X = g.userData.ombre; t.material.uniforms.uForce.value = clamp(((X ? X.bain() : BAIN.value.y) - .70) / .26, 0, 1);   // sous les arbres, il est déjà à l'ombre : la sienne s'efface
  if (!X && (!S.o || !S.o.parent)) { S.o = null; g.traverse(o => { if (!S.o && o.isSkinnedMesh && /^figurine/.test(o.name)) S.o = o; }); }
  const h = Math.hypot(SOLEIL.x, SOLEIL.z) || 1e-6, k = Math.min(1, 1.1 * SOLEIL.y / h); U.uVers.value.set(SOLEIL.x * k, SOLEIL.y, SOLEIL.z * k).normalize();
  const loin = .78 * Math.min(1.1, h / SOLEIL.y); t.position.set(0, 0, 0); t.rotation.order = "YZX"; t.rotation.set(g.rotation.x, g.rotation.y, 0); t.scale.set(COTE, 1, COTE); t.updateMatrix(); const E = t.matrix.elements;
  U.uU.value.set(E[0], E[1], E[2]); U.uV.value.set(E[8], E[9], E[10]);   // la route penche : le centre avance dans son plan
  const c = V(-SOLEIL.x / h * loin, 0, -SOLEIL.z / h * loin), ux = V().copy(U.uU.value).normalize(), uz = V().copy(U.uV.value).normalize(), a = c.dot(ux), b = c.dot(uz);
  t.position.copy(g.position).addScaledVector(ux, a).addScaledVector(uz, b); U.uO.value.copy(t.position); t.position.y += .02; t.updateMatrixWorld();
  const loinDe = camera.position.distanceTo(g.position); if (S.fait && loinDe > 26 && (S.saute = (S.saute || S.rang) + 1) % 12) return; S.fait = true;   // au loin, son contour n'est refait que de temps en temps
  const F = X ? X.formes() : S.o ? formesDe(S.o.skeleton, true) : SANS_FORMES, M = g.matrixWorld, p = V(); U.uFa.value = F.a; U.uFb.value = F.b;
  TUBES.forEach((L, i) => { p.set(L[0], L[1], L[2]).applyMatrix4(M); U.uTa.value[i].set(p.x, p.y, p.z, 0); p.set(L[3], L[4], L[5]).applyMatrix4(M); U.uTb.value[i].set(p.x, p.y, p.z, 0); });
  if (X) { U.uAv.value.set(...X.av).applyMatrix4(M); U.uAr.value.set(...X.ar).applyMatrix4(M); U.uRayon.value.set(X.av[1], X.ar[1]).multiplyScalar(g.scale.x); if (X.engin) for (const k of ["uTa", "uTb"]) for (const q of U[k].value) q.set(0, -1e4, 0, 0); }
  else { U.uAr.value.set(0, .34, -.42).applyMatrix4(M); U.uAv.value.set(0, .34, .58).applyMatrix4(M); } U.uEssieu.value.set(M.elements[0], M.elements[1], M.elements[2]).normalize();
  const avant = renderer.getRenderTarget(), compte = renderer.info.render, vrai = Object.assign({}, compte); renderer.setRenderTarget(S.cible); renderer.render(S.scene, S.oeil); renderer.setRenderTarget(avant);
  Object.assign(compte, vrai);   // le compteur reste celui de la vraie image : le jeu y lit si elle est chargée (CHARGE, VIE.lourd), les essais aussi
}
