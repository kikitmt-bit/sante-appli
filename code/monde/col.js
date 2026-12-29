/* ============ le petit col : sa lumière et ses matières ============
   La même façon de peindre que le parcours japonais (japon.js) : toutes les couleurs sont déjà les bonnes, soleil et ombre compris (atelier/col*.py) ; ici, il ne reste que l'air.
   Dans la page du petit col seulement (fabriquer.py), avec suite.js : le tour est fait de sept morceaux de décor. Les autres heures, la neige, les averses : col_heures.js ; elles écrivent autrement les fonctions en …J ci-dessous.
     jsol       la route et le pays proche : une image, un grain de près     jloin      le pays au loin, jusqu'aux volcans : une image, et la forêt vue d'en haut
     jfeuilles  les bouquets, tournés vers la caméra                         jherbe     les touffes d'herbe et de fleurs          jbati  le muret, la glissière, les troncs */
const AUVERGNE = {foret: {value: null}, bati: {value: null}, pays: {value: null}, temps: {get value() { return T % 3600; }}};
AMBIANCES.jour = Object.assign({}, AMBIANCES.jour, {eclat: false, glsl: JOUR.replace(/vec3 fini\(.*\n/, "").replace(/vec3 perso\(.*\n/, "").replace(/vec3 air\(.*\n/, "").replace(/vec3 finiPoint\(.*\n/, "") + `
  /* l'air : bleu, doré vers le soleil ; plus épais dans la vallée que sur les hauteurs */
  vec4 brumeJ(vec3 w, float d) { vec3 r = normalize(w - cameraPosition); float s = max(dot(r, SOLEIL), 0.), f = max((1. - exp(-max(d - 60., 0.) / 1500.)) * clamp(1.05 - w.y / 260., .16, 1.), 1. - exp(-max(d - 300., 0.) / 5600.));
    vec3 c = mix(mix(vec3(.46, .66, .86), vec3(.66, .81, .93), smoothstep(300., 4200., d)), vec3(1., .93, .78), smoothstep(.42, 1., s) * .8); f = min(f, .9); return vec4(c * f, 1. - f); }
  vec3 fini(vec3 c, float d, vec3 w) { vec4 b = brumeJ(w, d); return c * b.a + b.rgb; }
  vec3 air(vec3 c, float d) { return c; }
  vec3 finiPoint(vec3 c, float d, float p) { return c; }
  vec3 perso(vec3 c, vec3 d, float z) { vec4 b = brumeJ(cameraPosition + d, z); return c * b.a + b.rgb; }
  const float GRAINJ = 1., PIED_J = .6; vec3 heureJ(vec3 c, float l, float e, vec3 w) { return c; } vec3 peintJ(vec3 c, float l, float h) { return c; } vec3 solJ(vec4 k, float r) { return k.rgb; } vec3 loinJ() { return vec3(1.); }
  void feuillesJ(inout vec3 s, inout vec3 c, float l, float e, vec3 w) {} vec3 herbeJ(vec3 c, float l, float e, vec3 w) { return c * 1.66; }`});
AMBIANCE.A = AMBIANCES[AMBIANCE.cle];
const ARRIVER = {bande: null}; function bandeMaj() {}   // une boucle : pas de bandeau d'arrivée (suite.js)

/* ce qui est entre @PLUIE et PLUIE@ n'existe que les jours d'averses, comme @NUIT et @NEIGE (ambiances.js) */
const jmatiere = (vs, fs, u = {}, plus = {}) => { const m = matiere(Object.assign({side: deux, uniforms: u, vertexShader: LUMIERE + " " + vs, fragmentShader: "precision mediump float; " + fs}, plus)), f = m.onBeforeCompile;
  m.onBeforeCompile = s => { for (const k of ["vertexShader", "fragmentShader"]) s[k] = s[k].replace(/@PLUIE(.*?)PLUIE@/gs, AMBIANCE.cle === "pluie" ? "$1" : ""); f(s); }; return m; };
/* le bord du goudron n'est pas une ligne droite : il s'effrite, l'herbe et la pouzzolane mordent dessus */
MATIERES.jsol = jmatiere(`attribute float aO; varying highp vec4 vU; varying vec4 vB; varying highp float vO; varying float vK; @NUIT varying vec4 vRai; varying vec3 vLampe; NUIT@ @PLUIE varying float vW; PLUIE@
    void main() { vec4 q = viewMatrix * vec4(position, 1.); vU = vec4(uv, position.xz * .125); vO = aO; vB = brumeJ(position, -q.z); vK = clamp(1.25 + q.z * .022, 0., 1.); gl_Position = projectionMatrix * q;
      @NUIT vRai = uPhare * vec4(position, 1.); float n = max(0., 1. - vRai.w / 62.); vLampe = LAMPE_J * n * n * step(.3, vRai.w); NUIT@ @PLUIE vW = uMouille * (.10 + .48 * smoothstep(5., 46., -q.z)); PLUIE@ }`,
  `${LUMIERE} uniform sampler2D uChemins, uGrain; varying highp vec4 vU; varying vec4 vB; varying highp float vO; varying float vK; @NUIT uniform sampler2D uFaisceau; varying highp vec4 vRai; varying vec3 vLampe; NUIT@ @PLUIE varying float vW; PLUIE@
    void main() { vec2 g = (texture2D(uGrain, vU.zw).rg - .5) * vK; highp float a = abs(vO), f = max(fwidth(vO), 1e-4), e = 2.10 + g.r * .24 + g.g * .10; float r = clamp((e - a) / f + .5, 0., 1.);
      highp float w = (a > e ? .26 : -.22) * clamp(1.6 - abs(a - e) * 2.8, 0., 1.); vec4 k = texture2D(uChemins, vec2(vU.x, vU.y + sign(vO) * w * .005859375)); vec3 c = solJ(k, r); @NUIT c += k.rgb * vLampe * texture2D(uFaisceau, vRai.xy / vRai.w * .5 + .5).r; NUIT@
      c *= 1. + mix(g.g * vec3(.44, .38, .18) * GRAINJ, vec3(g.r * .52), r); c *= 1. - .26 * GRAINJ * r * clamp(1. - (e - a) * 7., 0., 1.) * vK; @PLUIE c = mix(c * (1. - .30 * uMouille * r), mix(vec3(.80, .85, .90), vec3(.70, .75, .775), uGris), r * vW); PLUIE@
      gl_FragColor = vec4(c * vB.a + vB.rgb, 1.); }`, {uChemins: SOL.chemins, uGrain: SOL.grain});
MATIERES.jloin = jmatiere("varying highp vec4 vU; varying vec4 vB; void main() { vec4 q = viewMatrix * vec4(position, 1.); vU = vec4(uv, (vec2(position.x, -position.z) - vec2(-1700., -3100.)) / 6144.); vB = brumeJ(position, -q.z); gl_Position = projectionMatrix * q; }",
  LUMIERE + " uniform sampler2D uForet, uPays; varying highp vec4 vU; varying vec4 vB; void main() { vec4 k = texture2D(uPays, vU.zw); vec3 c = k.rgb * mix(vec3(1.), texture2D(uForet, vU.xy).rgb * (.46 + 1.08 * texture2D(uForet, vU.yx * .19 + .37).g) * 1.98, k.a * .84); gl_FragColor = vec4(c * loinJ() * vB.a + vB.rgb, 1.); }", {uForet: AUVERGNE.foret, uPays: AUVERGNE.pays});
MATIERES.jbati = jmatiere(`attribute vec4 aC; varying highp vec2 vU; varying vec4 vB; varying vec3 vC; @NEIGE varying vec4 vN; NEIGE@
    void main() { vec4 q = viewMatrix * vec4(position, 1.); vU = uv; vB = brumeJ(position, -q.z); float k = floor(aC.a * 255. + .5), h = floor(k * .03125), e = floor((k - h * 32.) * .125), l = (k - h * 32. - e * 8.) / 7.; vC = aC.rgb * 2.; vC = heureJ(uv.y > .9688 ? peintJ(vC, l, h) : vC, l, e / 3., position) * vB.a;
      @NEIGE vN = vec4(mix(OMBRE_J, SOLEIL_J, l) * vec3(.94, .955, .985) * vB.a, smoothstep(.62, .92, h / 7.)); NEIGE@ gl_Position = projectionMatrix * q; }`,
  "uniform sampler2D uBati; varying highp vec2 vU; varying vec4 vB; varying vec3 vC; @NEIGE varying vec4 vN; NEIGE@ void main() { vec3 c = texture2D(uBati, vU).rgb * vC; @NEIGE c = mix(mix(c, dot(c, vec3(.3, .59, .11)) * vec3(1., 1.03, .93), .6 * clamp((c.g - max(c.r, c.b)) * 22., 0., 1.)), vN.rgb, vN.a); NEIGE@ gl_FragColor = vec4(c + vB.rgb, 1.); }", {uBati: AUVERGNE.bati});
if (!PARAMS.has("saut")) SAUT = 120;   // réunir les petits paquets d'herbe et de feuilles (blocs.js) : 233 ordres de dessin par image -> 140, 1 % de triangles en plus
/* l'herbe (28/12) : une touffe pousse entre 55 et 190 m, sur vingt mètres, quand elle est encore toute petite à l'écran ; plus près, on la voyait sortir du sol (outils/apparait.py). La même règle est dans herbe() d'atelier/col_vert.py */
/* le vent : une houle lente, la même qu'au Japon */
const SOUFFLE = `uniform highp float uTemps; vec2 vent(vec3 p, float d) { highp float a = p.x * .062 + p.z * .047 + uTemps * .95, b = p.x * .31 - p.z * .27 + uTemps * 2.3; float f = clamp(1.6 - d * .029, 0., 1.); return vec2(.55 + .45 * sin(a), sin(b + sin(a) * 1.4)) * f; } `;
/* deux cartes qui se touchent, toutes deux face à la caméra, échangeaient leur place d'un bloc quand la vue tournait : les feuilles clignotaient (Kiki, 29/12 ; outils/sauts.py). Chaque carte est donc penchée en profondeur, à sa façon :
   l'une passe devant l'autre petit à petit ; les étages d'un épicéa et sa pointe (cases 8 à 11, 30 et 31 de la planche) se couvrent comme des tuiles, le bas en avant, tous pareils : sinon une coupure droite se voit. Seule la profondeur change, jamais le dessin. PENCHE : de combien, en mètres par mètre (?penche=0 : comme avant) */
const PENCHE = PARAMS.has("penche") ? +PARAMS.get("penche") : .6;
const PENCHER = `const float PENCHE = ${PENCHE.toFixed(3)}; vec2 penchant(vec3 p) { highp float a = fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 437.585) * 6.2832; return vec2(cos(a), sin(a)) * PENCHE; } void profond(highp float z) { gl_Position.z = (projectionMatrix[2][2] * z + projectionMatrix[3][2]) / -z * gl_Position.w; } `;
MATIERES.jfeuilles = jmatiere(SOUFFLE + PENCHER + "attribute vec2 aCoin; attribute vec4 aS, aK; varying highp vec2 vU; varying vec3 vS, vC; void main() { vec4 q = viewMatrix * vec4(position, 1.); vU = uv; vec4 b = brumeJ(position, -q.z); vS = aS.rgb; vC = aK.rgb; feuillesJ(vS, vC, aS.a, aK.a, position); vS = vS * b.a + b.rgb; vC = vC * b.a + b.rgb; vec2 e = vent(position, -q.z), k = aCoin * 12.; float t = e.x * e.y * .045; q.xy += k + vec2(-k.y, k.x) * t + vec2(e.x * .045 + e.x * e.y * .035, e.x * e.y * .012); gl_Position = projectionMatrix * q; bool sapin = uv.x < .5 && uv.y > .25 && uv.y < .5 || uv.x > .75 && uv.y > .75; profond(min(q.z + (sapin ? -.5 * PENCHE * k.y : dot(k, penchant(position))), -.3)); }",
  "uniform sampler2D page; varying highp vec2 vU; varying vec3 vS, vC; void main() { vec4 f = texture2D(page, vU); if (f.g < .46) discard; gl_FragColor = vec4(mix(vS, vC, f.r), 1.); }", Object.assign({uTemps: AUVERGNE.temps}, FEUILLES));
MATIERES.jherbe = jmatiere(`${SOUFFLE} ${PENCHER} attribute vec4 aC, aQ; varying highp vec3 vU; varying vec4 vB; varying vec3 vC;
    void main() { vec3 r = normalize(vec3(viewMatrix[0][0], 0., viewMatrix[2][0])); float d = distance(position, cameraPosition), k = floor(aC.a * 255. + .5), lu = floor(k * .03125), so = floor(lu * .25); k -= lu * 32.; lu -= so * 4.; float l = floor(k * .125), t = clamp((min(62. + aQ.z * 130., 190.) * (l < .5 ? 1. : l < 1.5 ? .9 : l < 2.5 ? .8 : .7) - d) * .05, 0., 1.); k -= l * 8.; @NEIGE t *= step(l, .5) * (1. - step(2.5, k) * step(k, 6.5)) * step(fract(position.x * 1.37 + position.z * 2.11), .38) * .82; NEIGE@ vec3 p = position + r * (aQ.x - .5) * aQ.z * 2.55 * mix(PIED_J, 1., t) + vec3(0., aQ.y * aQ.w * 2.55 * t, 0.); vec2 e = vent(position, d); p += r * (aQ.y * aQ.y * aQ.w * 2.55 * (e.x * .10 + e.x * e.y * .13));
      vU = vec3((mod(k, 4.) + mix(.015, .985, aQ.x)) * .25, (floor(k * .25) + 1. - mix(.01, .985, aQ.y)) * .5, mix(.42, .27, clamp((d - 7.) * .05, 0., 1.))); vec4 q = viewMatrix * vec4(p, 1.); vB = brumeJ(p, -q.z); vC = herbeJ(aC.rgb, lu / 3., so, p) * vB.a; gl_Position = projectionMatrix * q; profond(min(q.z + (aQ.x - .5) * aQ.z * 2.55 * penchant(position).x * .6, -.3)); }`,
  "uniform sampler2D uT; varying highp vec3 vU; varying vec4 vB; varying vec3 vC; void main() { vec4 t = texture2D(uT, vU.xy); if (t.a < vU.z) discard; gl_FragColor = vec4(t.rgb * vC + vB.rgb, 1.); }", Object.assign({uTemps: AUVERGNE.temps}, MATIERES.touffes.uniforms));
Object.assign(IMAGES, {ouvrages: [AUVERGNE.bati, {ani: 4, repete: true}], foret: [AUVERGNE.foret, {repete: true, ani: 2}], pays: [AUVERGNE.pays, {ani: 2}]}); IMAGES.grain[1] = {repete: true, ani: 4}; IMAGES.chemins[1] = {ani: 4};

/* le ciel : les nuages sur deux rangées ; le puy de Dôme n'est plus une image du ciel mais un vrai volcan, à sa place ; son antenne est posée dessus */
{
  const construire0 = construireCiel, suivre0 = suivreCiel;
  construireCiel = (g, s) => { construire0(g, s); CIEL.dome.material.uniforms.uDecale = TEMPS.decale; CIEL.dome.material.fragmentShader = `precision mediump float; uniform sampler2D uFond, uNuages; uniform highp float uDecale; varying highp vec2 vU; void main() { vec3 c = texture2D(uFond, vec2(vU.x, (vU.y + .1047198) * .7538918)).rgb; highp vec2 q = vec2(fract(vU.x + uDecale) * 2., vU.y / .5585054);
      if (q.y > 0. && q.y < .995) { highp float r = floor(q.x); vec4 n = texture2D(uNuages, vec2(clamp(q.x - r, .0002, .9998), (r + clamp(q.y, .001, .999)) * .5)); float a = clamp((n.a - .5) * 1.7 + .5, 0., 1.) * smoothstep(0., .03, q.y); c = mix(c, n.rgb, a); } gl_FragColor = vec4(c, 1.); }`; CIEL.montagnes.visible = false; };
  suivreCiel = () => { suivre0(); if (CIEL.sommet) CIEL.sommet.position.set(0, 0, 0); };
}
{ const poser0 = poserMaille; poserMaille = (g, m, o, b) => { if (b && (m === MATIERES.jfeuilles || m === MATIERES.jherbe)) b.trie = true; return poser0(g, m, o, b); }; }   // peints du plus proche au plus lointain (listerTrie, blocs.js)
