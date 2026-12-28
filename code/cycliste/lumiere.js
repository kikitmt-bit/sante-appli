/* ============ la lumière sur le cycliste (Kiki, 27/12 : « le décor, un jeu PS4 ; le cycliste, un jeu PS2 ») ============
   Des dégradés et des ombres douces, comme sur le décor, à la place des deux tons nets et du trait noir. Le corps se fait de l'ombre à lui-même : quinze formes simples
   (dos, tête, bras, cuisses, mollets), posées sur ses os à chaque image, disent à chaque coin ce qui lui cache le ciel (les creux) et ce qui lui cache le soleil.
   Rien n'est préparé d'avance, rien n'est relu : ça suit tous ses gestes, et le calcul se fait aux coins, pas aux points.
     ?bd=1   l'ancien dessin, pour comparer */
/* Mètres de l’axe, teinte du jour diffus ou des lampes. Même trajet dans les deux sens.
   Une moyenne spatiale suit aussi les photos, les sauts et les tours suivants, sans état à remettre à zéro. */
const PASSAGES_COUVERTS = {japon: [[577, 625, .64, .70, .83], [4034, 4199, 1.055, .745, .48]]};
function lumiereDuLieu(s, v, ombre = entre(PISTE.OMBRE, s)) {
  const a = AMBIANCE.A, tunnels = PASSAGES_COUVERTS[COL.id];
  if (!PEINT || (COL.id === "grece" && MORCEAUX.nuit)) return baigner(ombre, v);
  const o = (.4 * ombre + .24 * (entre(PISTE.OMBRE, s - 1) + entre(PISTE.OMBRE, s + 1))
    + .06 * (entre(PISTE.OMBRE, s - 2) + entre(PISTE.OMBRE, s + 2)));
  const couvert = 1 - (1 - o) ** 3, force = couvert * (a.ombre ?? 1);
  baigner(couvert, v);
  v.x *= 1 - .16 * force; v.y *= 1 - .11 * force; v.z *= 1 + .035 * force;
  if (!tunnels) return;
  const x = ((s % LONG) + LONG) % LONG;
  for (const [de, fin, r, g, b] of tunnels) {
    const t = clamp((Math.min(x - de, fin - x) + 3) / 13, 0, 1), f = t * t * (3 - 2 * t);
    if (f) v.set(lerp(v.x, r, f), lerp(v.y, g, f), lerp(v.z, b, f));
  }
}
/* Aux sommets uniquement. Sous les arbres, compenser le bleu sur la peau.
   Le haut du tissu reçoit une lumière diffuse, large sur les omoplates, absente des flancs. */
const CIEL_TISSU = {get value() { return AMBIANCE.A.lampe ? .025 : AMBIANCE.cle === "soir" || (COL.id === "grece" && MORCEAUX.soir) ? .20 : 1; }};
const RELIEF_MAILLOT = `uniform float uCielTissu;
  void lumiereTissu(vec3 teinte, vec3 jourLocal, vec3 ombreLocale, vec3 n, float peau, float tissu, inout vec3 j, inout vec3 o) {
    float froid = clamp(uBain.b - uBain.r, 0., .38);
    vec3 chaleur = vec3(.56, .22, -.16) * (peau * froid);
    float haut = max(0., n.y - .24 * n.x);
    vec3 ciel = vec3(.068, .102, .126) * uBain * (tissu * haut * uCielTissu);
    /* Sur le tissu pétrole, garder le vert dans les demi-teintes. Les blancs, rouges et bleus francs restent libres. */
    float petrole = tissu * smoothstep(.05, .14, teinte.g - teinte.r) * (1. - smoothstep(.09, .18, teinte.b - teinte.g));
    float ombre = smoothstep(.0, .13, froid + .14 * (1. - uCielTissu));
    float part = petrole * ombre;
    ciel *= mix(vec3(1.), vec3(.75, 1., .48), part);
    j.b -= part * max(0., j.b - j.g * .96);
    o.b -= part * max(0., o.b - o.g * .96);
    j += jourLocal * chaleur + ciel;
    o += ombreLocale * chaleur + ciel;
  }`;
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
/* le relief du tissu : l'orientation du point penche selon la pente lue dans l'image ; w : la place du point, t : aTissu. Renvoie aussi le creux.
   Aux points, tout se calcule sur 16 bits (mediump, la règle de monde/matieres.js), sauf les places et leurs pentes ; ces pentes, minuscules, sont grossies pour ne pas s'y perdre, et bornées */
const PLIER = `uniform sampler2D uPlis; vec4 plier(vec3 n, highp vec3 w, highp vec3 t) { float force = t.z; if (force < .01) return vec4(n, 0.); vec3 r = texture2D(uPlis, t.xy).rgb;
    vec3 dx = dFdx(w) * 100., dy = dFdy(w) * 100.; vec2 tx = dFdx(t.xy) * 30., ty = dFdy(t.xy) * 30.; dx = clamp(dx, -16., 16.); dy = clamp(dy, -16., 16.); tx = clamp(tx, -16., 16.); ty = clamp(ty, -16., 16.);
    vec3 a = cross(dy, n), b = cross(n, dx), gu = tx.x * a + ty.x * b, gv = tx.y * a + ty.y * b; vec2 p = (r.xy - .502) * 1.6 * force;
    gu = gu * (p.x * inversesqrt(max(dot(gu, gu), 1e-4))) + gv * (p.y * inversesqrt(max(dot(gv, gv), 1e-4))); return vec4(normalize(dot(dx, a) < 0. ? n + gu : n - gu), r.b * force); }`;
/* la lumière d'un point. j : la couleur au soleil, o : à l'ombre (elles changent avec l'heure, comme avant) ; n : son orientation ; v : vers l'œil ; demi : entre l'œil et le soleil ; cr : ciel et soleil cachés ; s : sa sorte (SORTES_GL) ; e : la couleur du reflet.
   Un bord qui s'en va fonce dans sa propre couleur : c'est ce qui le détache du décor, à la place du trait noir.
   Le reflet : une cloche autour de demi (l'écart q, précis même sur 16 bits). Jamais pow d'un nombre qui peut être négatif : la norme ne dit pas ce que ça vaut, chaque carte graphique fait ce qu'elle veut */
const PEINDRE = `precision mediump float; const vec3 SOL = SOLEIL;
  vec3 peindre(vec3 j, vec3 o, vec3 n, vec3 v, vec3 demi, vec2 cr, float peau, vec3 s, vec3 e, out float d) { float nl = dot(n, SOL), rose = nl * 3.5714 - .2857, f = 1. - max(dot(n, v), 0.); vec3 q = n - demi; d = smoothstep(-.12, .88, nl) * cr.y;
    vec3 c = mix(o * ((.83 + .25 * n.y) * (.42 + .58 * cr.x)), j * ((.95 + .07 * n.y) * (.72 + .28 * cr.x)), d);
    c += j * vec3(.10, .022, .0) * (peau * exp(-rose * rose) * cr.y);
    c += e * (s.x * step(0., nl) * exp2(-.7213 * s.y * dot(q, q)) * cr.y) + (o + e * .10) * (s.z * f * f * f * cr.x);
    return c * (1. - .36 * smoothstep(.62, 1., f)); }`;
const REFLET = "tonJour(vec3(.92)) * uBain";   // la couleur du reflet : la même partout, donc jamais recalculée d'un point à l'autre
/* ---- l'ombre sur la route ----
   Floue, bleutée comme celles du décor, à la forme du cycliste et de son vélo : chacune de ses formes simples, chaque tube et chaque roue couche la sienne sur la route, le long des rayons, noire au milieu et plus rien au bord.
   Là où plusieurs se recouvrent, une seule compte, la plus sombre. D'où trois dessins de suite, après tout le reste :
     1. le pochoir (stencil) marque la route visible : ni derrière une roue ni derrière une jambe ;
     2. dans la profondeur, dont plus personne n'a besoin, le plus sombre passe devant ;
     3. ce qui est resté devant fonce la route.
   Nette sous les roues, de plus en plus floue en s'éloignant. Jamais plus longue que 1,1 fois ce qui la fait : au soleil couchant elle traverserait le fossé. Une roue prise par la tranche devient une ligne floue (.12 au moins), jamais des pointillés.
   Jamais dans une petite image à part (28/12, mesuré sur l'écran du vélo) : un dessin de plus avant celui de l'image, même minuscule, arrêtait l'écran 0,1 s, une fois par seconde.
     ?ombre=0   l'ovale d'avant : le choix revient à Kiki */
const OMBRE_ROUTE = PEINT && /[?&]ombre=1/.test(location.search);   // refusée par Kiki le 28/12 : le jeu garde l'ovale
const TUBES = [[0, .34, -.42, 0, .27, 0], [0, .34, -.42, 0, .80, -.17], [0, .27, 0, 0, .95, -.22], [0, .80, -.17, 0, .84, .42], [0, .27, 0, 0, .70, .45], [0, .90, .42, 0, .34, .58], [-.2, .92, .5, .2, .92, .5]];
/* les bandes de toutes les formes, les mêmes pour tous. Un coin : (quel bout de la forme, son angle autour, 0 sur l'axe et 1 au bord) ; aRang : quelle forme, puis la roue avant, la roue arrière (là, -1 est le bord intérieur) */
function bandesOmbre(n) {
  if (bandesOmbre.g) return bandesOmbre.g;
  const P = [], R = [], I = [], D = 5, T = 28, coin = (x, a, b, i) => { P.push(x, a * Math.PI, b); return R.push(i) - 1; };
  for (let i = 0; i < n; i++) { const a = coin(0, 0, 0, i), b = coin(1, 0, 0, i), t = []; for (const x of [0, 1]) for (let k = 0; k <= D; k++) t.push(coin(x, .5 + x + k / D, 1, i));
    for (let k = 0; k < D; k++) I.push(a, t[k], t[k + 1], b, t[D + 1 + k], t[D + 2 + k]); I.push(a, t[D], t[D + 1], a, t[D + 1], b, b, t[2 * D + 1], t[0], b, t[0], a); }
  for (let i = n; i < n + 2; i++) for (let k = 0, d = R.length; k <= T; k++) for (const b of [-1, 0, 1]) { coin(0, 2 * k / T, b, i); if (k < T && b < 1) { const j = d + 3 * k + b + 1; I.push(j, j + 3, j + 1, j + 1, j + 3, j + 4); } }
  const g = bandesOmbre.g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("aRang", new THREE.Float32BufferAttribute(R, 1)); g.setIndex(I); return g;
}
function ombreAuSol(g, S) {
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
  if (!S.m) {
    const N = FORMES.length + TUBES.length, v4 = () => TUBES.map(() => new THREE.Vector4(0, -1e4, 0, .02)), rang = ombreAuSol.n = (ombreAuSol.n || 0) % 8 + 1, bit = 1 << rang - 1; S.ta = v4(); S.tb = v4();
    S.u = {uA: {value: SANS_FORMES.a.concat(S.ta)}, uB: {value: SANS_FORMES.b.concat(S.tb)}, uVers: {value: V()}, uHaut: {value: V()}, uG: {value: V()}, uAv: {value: V()}, uAr: {value: V()}, uRayon: {value: new THREE.Vector2()}, uTravers: {value: V()}, uDresse: {value: V()}, uRelief: {value: V()}, uPlat: {value: 1}, uForce: {value: 1}};
    const dessin = (ordre, code, plus) => { const o = new THREE.Mesh(bandesOmbre(N), matiere(Object.assign({transparent: true, depthWrite: false, colorWrite: false, side: THREE.DoubleSide, stencilWrite: true, stencilRef: bit, stencilFuncMask: bit, stencilFunc: THREE.EqualStencilFunc, uniforms: {...S.u, uCode: {value: code}},
      vertexShader: `uniform vec4 uA[${N}], uB[${N}]; uniform vec3 uVers, uHaut, uG, uAv, uAr, uTravers, uDresse, uRelief; uniform vec2 uRayon; uniform float uPlat, uCode; attribute float aRang; varying float vBord; invariant gl_Position;
        void main() { float w = 1. / dot(uVers, uHaut), r, co = cos(position.y), si = sin(position.y); vec3 c, p, n;   /* c : le point de l'axe ; p : le même, vu du soleil ; n : vers le bord */
          if (aRang < ${N}. - .5) { vec4 a = uA[int(aRang + .5)], b = uB[int(aRang + .5)]; vec3 d = b.xyz - a.xyz; d -= uVers * dot(d, uVers); float l = length(d); d = l > 1e-3 ? d / l : uRelief; p = c = mix(a.xyz, b.xyz, position.x); n = d * co + cross(uVers, d) * si; r = a.w; }
          else { bool av = aRang < ${N}.5; float R = (av ? uRayon.x : uRayon.y) - .015; vec2 e = normalize(vec2(co, uPlat * si)); p = c = av ? uAv : uAr; c += (uTravers * e.x + uDresse * e.y) * R; p += (uTravers * e.x + uRelief * (uPlat * e.y)) * R; n = uTravers * co + uRelief * si; r = .017; }
          float flou = .062 + .075 * max(dot(c - uG, uHaut) * w, 0.); vBord = mix(-r / flou, .5, abs(position.z)); p += n * (position.z * (r + .5 * flou)); p -= uVers * (dot(p - uG, uHaut) * w);
          gl_Position = projectionMatrix * viewMatrix * vec4(p.x, p.y + .02, p.z, 1.); if (uCode < 0.) gl_Position.z = gl_Position.w * (uCode + .02 * clamp(vBord, -2., .5)); }`,
      fragmentShader: "precision mediump float; varying float vBord; uniform float uForce; void main() { vec3 t = vec3(.50, .60, .81); @NUIT t = vec3(.62, .68, .82); NUIT@ gl_FragColor = vec4(mix(vec3(1.), t, uForce * (1. - smoothstep(-.5, .5, vBord))), 1.); }"}, plus)));   // vBord : -0,5 en pleine ombre, 0,5 dehors
      o.frustumCulled = false; o.matrixAutoUpdate = false; o.renderOrder = ORDRE.lisse + ordre; S.m.add(o); return o; }, code = -.56 - .055 * (rang - 1);   // chaque cycliste a son bit du pochoir et sa tranche de profondeur, devant celle du précédent
    S.m = new THREE.Group(); S.m.name = "tache-coureur"; S.m.matrixAutoUpdate = false; scene.add(S.m);
    dessin(28, 0, {stencilFunc: THREE.AlwaysStencilFunc, stencilWriteMask: bit, stencilZPass: THREE.ReplaceStencilOp, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8});
    dessin(29 + rang * .1, code, {depthWrite: true, depthFunc: THREE.LessDepth}); dessin(29.05 + rang * .1, code, {colorWrite: true, depthFunc: THREE.EqualDepth, stencilWriteMask: bit, stencilZPass: THREE.ZeroStencilOp, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor}).onAfterRender = r => r.state.buffers.stencil.setMask(255);   // un point foncé rend son bit : jamais deux fois ; puis tout le pochoir redevient effaçable
  }
  const t = S.m, U = S.u; t.visible = g.visible; if (!t.visible) return;
  const X = g.userData.ombre, A = AMBIANCE.A, force = A.ombre === undefined ? A.lampe ? .55 : 1 : A.ombre;   // aussi forte que celles du décor à ce moment-là : pâle dans le brouillard et sous la lune, et la pluie l'efface
  const pris = (1.005 - (X ? X.bain() : BAIN.value.y) / (A.bain ? A.bain[1] : 1)) / .255 / Math.max(force, .05);   // ce que les arbres lui prennent de soleil (baigner, à l'envers) : à l'ombre, la sienne s'efface ; en dessous de zéro, c'est la lumière d'une lanterne, et pareil
  U.uForce.value = force * clamp(1.2 - 1.2 * Math.abs(pris), 0, 1); if (!(t.visible = U.uForce.value > .02)) return;
  if (!X && (!S.o || !S.o.parent)) { S.o = null; g.traverse(o => { if (!S.o && o.isSkinnedMesh && /^figurine/.test(o.name)) S.o = o; }); }
  const h = Math.hypot(SOLEIL.x, SOLEIL.z) || 1e-6, k = Math.min(1, 1.1 * SOLEIL.y / h), L = U.uVers.value.set(SOLEIL.x * k, SOLEIL.y, SOLEIL.z * k).normalize(), M = g.matrixWorld, p = V();
  const F = X ? X.formes() : S.o ? formesDe(S.o.skeleton, true) : SANS_FORMES; if (S.de !== F) { S.de = F; U.uA.value = F.a.concat(S.ta); U.uB.value = F.b.concat(S.tb); }
  if (!X || !X.engin) TUBES.forEach((q, i) => { p.set(q[0], q[1], q[2]).applyMatrix4(M); S.ta[i].set(p.x, p.y, p.z, .02); p.set(q[3], q[4], q[5]).applyMatrix4(M); S.tb[i].set(p.x, p.y, p.z, 0); }); else for (const q of [...S.ta, ...S.tb]) q.y = -1e4;
  const av = X ? X.av : [0, .34, .58], ar = X ? X.ar : [0, .34, -.42]; U.uAv.value.set(...av).applyMatrix4(M); U.uAr.value.set(...ar).applyMatrix4(M); U.uRayon.value.set(av[1], ar[1]).multiplyScalar(g.scale.x);
  U.uG.value.copy(g.position); new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(g.rotation.x, g.rotation.y, 0, "YZX")).extractBasis(p, U.uHaut.value, V());   // la route penche
  // le plan des roues, vu du soleil : uTravers et uDresse sont dans ce plan ; vu de là-haut, uDresse se couche sur uRelief, uPlat fois plus court
  const E = V(M.elements[0], M.elements[1], M.elements[2]).normalize(), d = L.dot(E), T = U.uTravers.value.crossVectors(E, L).normalize(), Q = U.uDresse.value.crossVectors(T, E); U.uRelief.value.copy(Q).multiplyScalar(d).addScaledVector(E, -L.dot(Q)).multiplyScalar(d < 0 ? -1 : 1); U.uPlat.value = Math.max(Math.abs(d), .12);
}
