/* ============ la lumière sur le cycliste (Kiki, 27/12 : « le décor, un jeu PS4 ; le cycliste, un jeu PS2 ») ============
   Des dégradés et des ombres douces, comme sur le décor, à la place des deux tons nets et du trait noir. Le corps se fait de l'ombre à lui-même : onze formes simples
   (dos, tête, bras, cuisses, mollets), posées sur ses os à chaque image, disent à chaque coin ce qui lui cache le ciel (les creux) et ce qui lui cache le soleil.
   Rien n'est préparé d'avance, rien n'est relu : ça suit tous ses gestes, et le calcul se fait aux coins, pas aux points.
     ?bd=1   l'ancien dessin, pour comparer */
const PEINT = !/[?&]bd=1/.test(location.search);
/* [os du départ, os de l'arrivée, rayon en mètres, décalage de côté] ; la tête est une boule un peu au-dessus de son os */
const FORMES = [["pelvis", "spine_03", .095, .062], ["pelvis", "spine_03", .095, -.062], ["head", null, .105, 0], ["upperarm_l", "lowerarm_l", .046, 0], ["upperarm_r", "lowerarm_r", .046, 0], ["lowerarm_l", "hand_l", .038, 0], ["lowerarm_r", "hand_r", .038, 0],
  ["thigh_l", "calf_l", .074, 0], ["thigh_r", "calf_r", .074, 0], ["calf_l", "foot_l", .050, 0], ["calf_r", "foot_r", .050, 0]];
const CREUX_GL = `uniform vec4 uFa[${FORMES.length}], uFb[${FORMES.length}];
  vec2 creux(vec3 p, vec3 n) { float ciel = 1., jour = 1.; vec3 o = p + n * .028;
    for (int i = 0; i < ${FORMES.length}; i++) { vec3 a = uFa[i].xyz, ab = uFb[i].xyz - a; float r = uFa[i].w, bb = max(dot(ab, ab), 1e-5);
      vec3 d = a + ab * clamp(dot(p - a, ab) / bb, 0., 1.) - p; float l = max(length(d), r * .9); ciel *= 1. - .82 * clamp(dot(n, d) * r * r / (l * l * l), 0., 1.);
      vec3 oa = o - a; float k = dot(SOLEIL, ab); vec3 c = a + ab * clamp((dot(oa, ab) - dot(oa, SOLEIL) * k) / max(bb - k * k, 1e-5), 0., 1.) - o; float t = max(dot(c, SOLEIL), 1e-3);
      jour = min(jour, smoothstep(-.5, .5, 3.2 * (length(c - SOLEIL * t) - r) / t)); }
    return vec2(ciel, jour); }`;
/* les formes d'un squelette, à leur place du moment ; calculées une fois par image, quel que soit le nombre de dessins qui s'en servent */
const SQUELETTES = new WeakMap(), LOIN_FORME = () => Array.from({length: FORMES.length}, () => new THREE.Vector4(0, -1e4, 0, .01)), SANS_FORMES = {a: LOIN_FORME(), b: LOIN_FORME()};
function formesDe(sk) {
  let F = SQUELETTES.get(sk); const v = formesDe.v || (formesDe.v = new THREE.Vector3());
  if (!F) { const os = n => sk.bones.find(b => b.name === n); SQUELETTES.set(sk, F = {a: LOIN_FORME(), b: LOIN_FORME(), L: FORMES.map(([x, y, r, c]) => [os(x), y && os(y), r, c]), image: -1}); }
  const im = renderer.info.render.frame; if (F.image === im && im) return F; F.image = im;
  F.L.forEach(([x, y, r, c], i) => { if (!x) return; const e = x.matrixWorld.elements; v.setFromMatrixPosition(x.matrixWorld); if (!y) v.addScaledVector(haut.set(e[4], e[5], e[6]), .10); else if (c) v.addScaledVector(haut.set(e[0], e[1], e[2]), c);
    F.a[i].set(v.x, v.y, v.z, r); if (y) { v.setFromMatrixPosition(y.matrixWorld); if (c) v.addScaledVector(haut.set(e[0], e[1], e[2]), c); } F.b[i].set(v.x, v.y, v.z, r); });
  return F;
}
const haut = new THREE.Vector3();
/* avant chaque dessin : la matière est commune à tous les cyclistes, ses formes sont celles de celui qu'on dessine */
function avecFormes(o, squelette) { o.onBeforeRender = (r, s, c, g, m) => { const sk = squelette(), F = sk ? formesDe(sk) : SANS_FORMES, U = m.uniforms; if (!U || !U.uFa) return; U.uFa.value = F.a; U.uFb.value = F.b; m.uniformsNeedUpdate = true; }; }
/* la lumière d'un point. j : la couleur au soleil, o : à l'ombre (elles changent avec l'heure, comme avant) ; n : son orientation ; v : vers l'œil ; cr : ciel et soleil cachés.
   Un bord qui s'en va fonce dans sa propre couleur : c'est ce qui le détache du décor, à la place du trait noir */
const PEINDRE = `vec3 peindre(vec3 j, vec3 o, vec3 n, vec3 v, vec2 cr, float peau, out float d) { float nl = dot(n, SOLEIL), h = n.y * .5 + .5; d = smoothstep(-.12, .88, nl) * cr.y;
    vec3 c = mix(o * (.58 + .50 * h) * mix(.42, 1., cr.x), j * (.88 + .14 * h) * mix(.72, 1., cr.x), d);
    c += j * vec3(.10, .022, .0) * peau * exp(-pow((nl - .08) / .28, 2.)) * cr.y;
    float f = 1. - max(dot(n, v), 0.); return c * (1. - .40 * smoothstep(.62, 1., f)); }`;
