/* ============ la voie verte repeinte (31/12) : la lumière et les matières de ce circuit, au niveau du petit col ============
   Chargé par la page de la voie verte seulement (« modules » de circuit.json, écrit par atelier/voie_verte.py). Rien ici ne touche aux autres circuits : la lumière d'origine (JOUR) et matieres.js restent tels quels, on n'en change que le texte de cette page.
   L'air, le ciel et les nuages sont ceux du petit col (col.js) : un soleil franc, des ombres bleutées, un lointain bleu. Les couleurs du décor sont écrites par l'atelier dans l'ancienne gamme, pâlie (planche.py, teinte) : « vrai » leur rend leur force. */
AMBIANCES.jour = Object.assign({}, AMBIANCES.jour, {eclat: false,
  /* les feuillages encore à l'ancienne : sombre, moyen, clair, neuf familles (l'ordre de PALETTE, planche.py) */
  palette: [[30, 66, 48], [66, 112, 50], [184, 218, 80], [16, 48, 46], [38, 86, 60], [124, 176, 84], [70, 112, 50], [104, 146, 54], [168, 196, 78], [112, 132, 58], [150, 162, 70], [204, 198, 96],
    [70, 112, 50], [104, 146, 54], [255, 250, 232], [28, 64, 46], [62, 110, 50], [168, 208, 78], [24, 62, 42], [52, 104, 50], [140, 190, 74], [28, 64, 44], [62, 112, 50], [196, 226, 84], [54, 94, 56], [108, 152, 68], [208, 232, 110]],
  glsl: JOUR.replace(/vec3 etalonner\(.*\n/, "").replace(/vec3 fini\(.*\n/, "").replace(/vec3 finiPoint\(.*\n/, "").replace(/vec3 perso\(.*\n/, "").replace(/vec3 air\(.*\n/, "").replace(/void teinterSol\(.*\n/, "").replace(/void teinterLoin\(.*/, "") + `
  /* l'air : bleu, un peu doré vers le soleil ; à plat, l'horizon se perd plus tôt qu'au col */
  vec4 brumeJ(vec3 w, float d) { vec3 r = normalize(w - cameraPosition); float s = max(dot(r, SOLEIL), 0.), f = min(1. - exp(-max(d - 60., 0.) / 1150.), .9);
    vec3 c = mix(mix(vec3(.46, .66, .86), vec3(.66, .81, .93), smoothstep(300., 4200., d)), vec3(1., .93, .78), smoothstep(.42, 1., s) * .7); return vec4(c * f, 1. - f); }
  vec3 etalonner(vec3 c) { return max((c - vec3(.1219, .13455, .1012)) * 1.2987, 0.) * vec3(1.03, 1.0, .95); }
  vec3 fini(vec3 c, float d, vec3 w) { vec4 b = brumeJ(w, d); return etalonner(c) * b.a + b.rgb; }
  vec3 air(vec3 c, float d) { return c; }
  vec3 finiPoint(vec3 c, float d, float p) { float f = min(1. - exp(-max(d - 60., 0.) / 1150.), .9); return mix(etalonner(c), vec3(.46, .66, .86), f); }
  vec3 perso(vec3 c, vec3 d, float z) { vec4 b = brumeJ(cameraPosition + d, z); return c * b.a + b.rgb; }
  /* le sol : l'herbe au soleil d'un vert chaud, à l'ombre d'un vert bleu ; le chemin de sable clair, son ombre bleutée */
  void teinterSol(vec3 s, float d, float herbe, inout vec3 clair, inout vec3 ombre, inout vec3 voile) { vec3 g = pow(s, vec3(mix(1.12, 1.25, herbe))) * mix(vec3(.94, .98, 1.), vec3(.95, 1.0, .60), herbe); clair = g * 1.9921875; ombre = clair * mix(vec3(.50, .56, .72), vec3(.40, .54, .80), herbe); }
  void teinterLoin(float d, inout vec3 clair, inout vec3 voile) {}`});
AMBIANCE.A = AMBIANCES[AMBIANCE.cle];
{ const mot = (m, ou, ...L) => { for (const [a, b] of L) { if (!m[ou].includes(a)) throw "la voie verte repeinte : le texte d'une matière a changé (" + a + ")"; m[ou] = m[ou].replace(a, b); } };
  /* le sol prend le même air que le reste */
  for (const n of ["sol", "lisseRoute", "lisseCretes"]) mot(MATIERES[n], "vertexShader", ["teinterSol(s, loin, vHerbe, vClair, vOmbre, vVoile);", "teinterSol(s, loin, vHerbe, vClair, vOmbre, vVoile); { vec4 bJ = brumeJ(ici, loin); vClair *= bJ.a; vOmbre *= bJ.a; vVoile = bJ.rgb; }"]);
  for (const n of ["loin", "lisseCretesLoin"]) mot(MATIERES[n], "vertexShader", ["teinterLoin(loin, vClair, vVoile);", "{ vec3 o; teinterSol(s * .50196, loin, step(.1, aSoleil.g - aSoleil.b), vClair, o, vVoile); vec4 bJ = brumeJ(ici, loin); vClair *= bJ.a; vVoile = bJ.rgb; }"]);
  /* le grain du chemin et de l'herbe rase (voie_peinture.py, grain) : une image de 7,4 m de côté, vue d'un peu plus loin */
  for (const n of ["sol", "lisseRoute"]) { mot(MATIERES[n], "vertexShader", ["ici.xz * .27", "ici.xz * .135"]); mot(MATIERES[n], "fragmentShader", ["clamp(1.7 - .04 * vLoin, 0., 1.)", "clamp(1.6 - .024 * vLoin, 0., 1.)"]); }
  /* l'écorce, dans l'ancienne gamme, virait au rouge : plus grise et plus claire */
  mot(MATIERES.troncs, "vertexShader", ["void main() {", "vec3 ecorce(vec3 c) { return mix(vec3(dot(c, vec3(.3, .59, .11))), c, .55) * vec3(1.02, 1., .95) + .035; } void main() {"], ["vC = fini(pigment.rgb *", "vC = fini(ecorce(pigment.rgb) *"]);
  /* l'Allier : le bleu du ciel vers nous, plus clair au loin ; le bois d'en face s'y reflète en vert profond */
  mot(MATIERES.eau, "vertexShader", ["cA = fini(vec3(.155, .30, .285) * sombre, loin * .6, position);", "vec4 bJ = brumeJ(position, loin); cA = vec3(.085, .235, .20) * sombre * bJ.a + bJ.rgb;"],
    ["cB = fini(vec3(.235, .395, .41) * sombre, loin * .6, position);", "cB = vec3(.19, .42, .46) * sombre * bJ.a + bJ.rgb;"],
    ["cC = fini(mix(vec3(.45, .61, .645), vec3(.275, .445, .47), smoothstep(.10, .40, raide)) * sombre, loin * .6, position);", "cC = mix(vec3(.55, .77, .93), vec3(.22, .50, .66), smoothstep(.06, .40, raide)) * sombre * bJ.a + bJ.rgb;"]);
  /* le ciel du petit col : deux rangées de nuages, de 0 à 32 degrés (atelier/col_ciel.py) */
  const construire0 = construireCiel; construireCiel = (...a) => { construire0(...a); CIEL.dome.material.fragmentShader = `precision mediump float; uniform sampler2D uFond, uNuages; varying highp vec2 vU; void main() { vec3 c = texture2D(uFond, vec2(vU.x, (vU.y + .1047198) * .7538918)).rgb; highp vec2 q = vec2(fract(vU.x) * 2., vU.y / .5585054);
      if (q.y > 0. && q.y < .995) { highp float r = floor(q.x); vec4 n = texture2D(uNuages, vec2(clamp(q.x - r, .0002, .9998), (r + clamp(q.y, .001, .999)) * .5)); float a = clamp((n.a - .5) * 1.7 + .5, 0., 1.) * smoothstep(0., .03, q.y); c = mix(c, n.rgb, a); } gl_FragColor = vec4(c, 1.); }`; };
  IMAGES.nuages[1] = {loin: false}; }
/* ---- ce qui pousse : les bouquets et les touffes du petit col (col.js), posés par atelier/voie_vert.py ----
   Règle n° 1 (Kiki, 31/12) : rien n'apparaît sous nos yeux. Un arbre ne change jamais, à aucune distance (voie_vert.py) ; seules les petites plantes ont une portée (aS.a, en 8 mètres), très longue, et y rapetissent peu à peu.
   Une touffe d'herbe naît très loin (portee_herbe), pousse sur 40 m, et sort de la couleur du sol. ANNEAUX[12] : les couches de voie_vert.py */
ANNEAUX[12] = [0, 20, 36, 60, 78, 95, 120, 150, 185, 230, 350, 520];
if (!PARAMS.has("saut")) SAUT = 120;
{ const poser0 = poserMaille; poserMaille = (g, m, o, b) => { if (b && (m === MATIERES.jfeuilles || m === MATIERES.jherbe)) b.trie = true; return poser0(g, m, o, b); }; }   // peints du plus proche au plus lointain, et par couches (listerTrie, blocs.js)
{ const temps = {get value() { return T % 3600; }}, SOUFFLE = `uniform highp float uTemps; vec2 vent(vec3 p, float d) { highp float a = p.x * .062 + p.z * .047 + uTemps * .95, b = p.x * .31 - p.z * .27 + uTemps * 2.3; float f = clamp(1.6 - d * .029, 0., 1.); return vec2(.55 + .45 * sin(a), sin(b + sin(a) * 1.4)) * f; } `,
  PENCHER = "vec2 penchant(vec3 p) { highp float a = fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 437.585) * 6.2832; return vec2(cos(a), sin(a)) * .6; } void profond(highp float z) { gl_Position.z = (projectionMatrix[2][2] * z + projectionMatrix[3][2]) / -z * gl_Position.w; } ";
  MATIERES.jfeuilles = matiere({side: deux, uniforms: Object.assign({uTemps: temps}, FEUILLES), vertexShader: `\n#define OEIL cameraPosition\n${LUMIERE} ${SOUFFLE} ${PENCHER} attribute vec2 aCoin; attribute vec4 aS, aK; varying highp vec2 vU; varying vec3 vS, vC;
    void main() { vec4 q = viewMatrix * vec4(position, 1.); vU = uv; vec4 b = brumeJ(position, -q.z); vS = aS.rgb * b.a + b.rgb; vC = aK.rgb * b.a + b.rgb; highp float d = distance(position, OEIL), r = aS.a * 2040.;
      float g = aS.a > .999 ? 1. : clamp((r - d) / (r * .35), 0., 1.); vec2 e = vent(position, distance(position, cameraPosition)), k = aCoin * 12. * g; float t = e.x * e.y * .045; q.xy += k + vec2(-k.y, k.x) * t + vec2(e.x * .045 + e.x * e.y * .035, e.x * e.y * .012);
      gl_Position = projectionMatrix * q; bool sapin = uv.x < .5 && uv.y > .25 && uv.y < .5; profond(min(q.z + (sapin ? -.3 * k.y : dot(k, penchant(position))), -.3)); }`,
    fragmentShader: "precision mediump float; uniform sampler2D page; varying highp vec2 vU; varying vec3 vS, vC; void main() { vec4 f = texture2D(page, vU); if (f.g < .46) discard; gl_FragColor = vec4(mix(vS, vC, f.r), 1.); }"});
  /* aC : la couleur ; en quatrième, le dessin (0 à 7) et le tirage de sa portée. aQ : le coin, la largeur, la hauteur. Un dessin fleuri porte ses vraies couleurs : il naît de celle du pré (PRE) */
  MATIERES.jherbe = matiere({side: deux, uniforms: Object.assign({uTemps: temps}, MATIERES.touffes.uniforms), vertexShader: `\n#define OEIL cameraPosition\n${LUMIERE} ${SOUFFLE} ${PENCHER} attribute vec4 aC, aQ; varying highp vec3 vU; varying vec4 vB; varying vec3 vC; const vec3 PRE = vec3(0.580, 0.626, 0.212);
    void main() { vec3 r = normalize(vec3(viewMatrix[0][0], 0., viewMatrix[2][0])); float d = distance(position, OEIL), k = floor(aC.a * 255. + .5), l = floor(k * .125); k -= l * 8.; float W = aQ.z * 2.55, H = aQ.w * 2.55, bout = min(66. + 62. * W + 80. * max(H - .8, 0.), 300.) * (1. - .1 * l), t = clamp((bout - d) * .025, 0., 1.), w = 1. - .9 * smoothstep(.12, .85, d / bout), ras = step(abs(mod(k, 6.) - 1.), .5);
      vec3 p = position + r * (aQ.x - .5) * min(W, H * (ras > .5 ? 1.05 : 1.5)) * mix(.6, 1., t) + vec3(0., aQ.y * H * (1. + .25 * ras) * t, 0.); vec2 e = vent(position, distance(position, cameraPosition)); p += r * (aQ.y * aQ.y * H * (e.x * .10 + e.x * e.y * .13));
      highp float h = fract(sin(dot(position.xz, vec2(12.9898, 78.233))) * 437.585); vU = vec3((mod(k, 4.) + mix(.015, .985, fract(h * 8.) < .5 ? aQ.x : 1. - aQ.x)) * .25, (floor(k * .25) + (h < .5 ? 1. : 3.) - min(mix(.01, .985, aQ.y), 1. - .0026 * distance(position, cameraPosition) / (projectionMatrix[1][1] * min(W, H) + .003))) * .25, mix(.42, .27, clamp((d - 7.) * .0125, 0., 1.)));
      vec4 q = viewMatrix * vec4(p, 1.); vB = brumeJ(p, -q.z); vC = aC.rgb * 1.66 * vB.a * w; vB.rgb += (k > 2.5 ? PRE * (aC.r / .596) : aC.rgb) * vB.a * (.91 * (1. - w)); gl_Position = projectionMatrix * q; profond(min(q.z + (aQ.x - .5) * W * penchant(vec3(position.x, 0., position.z)).x * .6, -.3)); }`,
    fragmentShader: "precision mediump float; uniform sampler2D uT; varying highp vec3 vU; varying vec4 vB; varying vec3 vC; void main() { vec4 t = texture2D(uT, vU.xy); if (t.a < vU.z) discard; gl_FragColor = vec4(t.rgb * vC + vB.rgb, 1.); }"}); }
