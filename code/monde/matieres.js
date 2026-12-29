/* ============ les matières du décor ============
   Fin d'après-midi : le soleil est derrière nous. La lumière et les ombres sont déjà dans les couleurs (l'atelier les a calculées) ;
   ici : la brume, l'étalonnage des couleurs, le grain du sol. L'heure et la neige : ambiances.js. Presque tout se calcule aux coins des triangles : sur l'écran du vélo,
   chaque opération faite à chaque point de l'image coûte environ 0,15 ms. Aux points, les couleurs se calculent sur 16 bits (mediump : deux fois plus vite sur la carte
   graphique du vélo) ; seulement les places dans une image et les dérivées fines restent sur 32 (highp). */
const NOIR = "air(etalonner(vec3(.08, .06, .07)), 1. / gl_FragCoord.w)";   // l'encre, prise elle aussi dans la brume
/* ce qui est découpé dans une image (plantes, pancartes), avec les vrais bords lissés : au lieu de « dedans ou dehors », la part du point que la forme couvre. Lu à la toute fin, quand le texte de la matière est complet */
const COUPE = /if \((\w\.\w) < ([\w.]+)\) discard;/;
function fondu(m) {
  if (!MSAA || !COUPE.test(m.fragmentShader)) return m; m.alphaToCoverage = true; const f = m.onBeforeCompile;
  m.onBeforeCompile = s => { f(s); s.fragmentShader = s.fragmentShader.replace(COUPE, "float aFondu = clamp(($1 - $2) / max(fwidth($1), 1e-3) + .5, 0., 1.); if (aFondu < .1) discard;").replace(/1\.\);(\s*\}\s*)$/, "aFondu);$1"); }; return m;
}
const deux = THREE.DoubleSide, matiere = o => fondu(eclairee(new THREE.ShaderMaterial(Object.assign({extensions: {derivatives: true}}, o, {uniforms: Object.assign({}, o.uniforms, PHARE)}))));
/* les bords lissés : un liseré d'un pixel, de moins en moins opaque, juste autour d'une forme, donc derrière elle */
const lisere = o => matiere(Object.assign({transparent: true, depthWrite: false, depthFunc: THREE.LessDepth, side: deux}, o));

/* ---- le sol ----
   peint : la route et l'herbe, éclairées par chemins.webp (les ombres des arbres, les nuances du pré) avec le grain de près ; sinon, le pays au
   loin, dont la lumière est déjà dans la couleur. lisse : "route" ou "crete", le liseré. */
const SOL = {chemins: {value: null}, grain: {value: null}, force: {value: new THREE.Vector2()}};
function matiereSol({peint = true, lisse = ""}) {
  const vs = `${LUMIERE} attribute vec4 aSoleil; varying vec3 vClair, vVoile; ${peint ? "varying vec3 vOmbre; varying vec4 vSol; varying float vHerbe, vLoin; @NUIT varying vec4 vRai; varying vec3 vLampe; NUIT@" : ""}
    ${lisse ? "uniform vec2 uDemi;" : ""} ${lisse === "route" ? "attribute vec3 aB; attribute vec4 aO; varying vec2 vLis;" : ""}
    void main() {
      vec3 ici = ${lisse === "route" ? "mix(position, aB, step(1.5, aO.w))" : "position"}; vec4 mv = viewMatrix * vec4(ici, 1.); float loin = -mv.z, f = smoothstep(B0, B1, loin); f *= f;
      vec3 fond = mix(mix(reglage(brumeVers(ici - cameraPosition)), FA, .73), FB, .76); fond = mix(fond, FC, smoothstep(230., 800., loin) * .7); vec3 s = reglage(matSol(aSoleil.rgb));
      gl_Position = projectionMatrix * mv;
      vec3 p = clamp((f - vec3(.3, .62, .88)) / vec3(.32, .26, .12), 0., 1.); float b1 = .22 * smoothstep(52., 228., loin), b2 = dot(p * p * (3. - 2. * p), vec3(.42, .24, .13));   // la brume : un voile bleu, puis le ciel ; de plus en plus claire au loin
      vClair = s * (1. - b1) * (1. - b2); vVoile = VO * b1 * (1. - b2) + fond * b2;
      ${peint ? `vHerbe = step(.1, aSoleil.g - aSoleil.b); vLoin = loin; teinterSol(s, loin, vHerbe, vClair, vOmbre, vVoile);
      @NUIT vRai = uPhare * vec4(ici, 1.); float eteint = max(0., 1. - vRai.w / 62.); vLampe = s * 1.9921875 * vec3(1.5, 1.34, 1.02) * eteint * eteint * step(.3, vRai.w); NUIT@
      vSol = vec4((ici.xz - vec2(${RELIEF.x0}., ${RELIEF.z0}.)) / ${RELIEF.n - 1}. * step(aSoleil.a, .5), ici.xz * .27);   // un pont : pas les ombres du sol d'en dessous, mais le coin de l'image, une route au soleil` : "teinterLoin(loin, vClair, vVoile);"}
      ${lisse === "route" ? `mat4 PV = projectionMatrix * viewMatrix; vec4 a = PV * vec4(position, 1.), q = PV * vec4(aB, 1.), r = PV * vec4(position + aO.xyz * .1, 1.); float bout = step(1.5, aO.w), e = mod(aO.w, 2.);
      vec2 d = (q.xy / q.w - a.xy / a.w) * uDemi; float l = length(d); vLis = vec2(0.);
      if (min(min(a.w, q.w), r.w) < .3 || l < .5) gl_Position = vec4(2., 2., 2., 1.);
      else { float px = abs(dot((r.xy / r.w - a.xy / a.w) * uDemi, vec2(-d.y, d.x) / l)) * 10., large = min(2. / max(px, 1e-3), .4); vLis = vec2(mix(-.12 * large, large, e), large);   /* vers l'extérieur seulement : vers l'intérieur, il peignait un trait de terre sur le goudron à la pointe des chemins */ gl_Position = PV * vec4(mix(position, aB, bout) + aO.xyz * vLis.x, 1.); }` : ""}
      ${lisse === "crete" ? "gl_Position.y += gl_Position.w / uDemi.y; float r = gl_Position.w * 1.01 + .1; gl_Position.z = (projectionMatrix[3].z / r - projectionMatrix[2].z) * gl_Position.w;   // remonté d'un pixel, reculé de 1 %" : ""}
    }`;
  const alpha = lisse === "route" ? "clamp((vLis.y - vLis.x) / max(length(vec2(dFdx(vLis.x), dFdy(vLis.x))), 1e-5), 0., 1.)" : lisse ? ".5" : "1.";
  const fs = `precision mediump float; varying vec3 vClair, vVoile; ${lisse === "route" ? "varying highp vec2 vLis;" : ""}
    ${peint ? "uniform sampler2D uChemins, uGrain; uniform vec2 uForce; varying vec3 vOmbre; varying highp vec4 vSol; varying float vHerbe, vLoin; @NUIT uniform sampler2D uFaisceau; varying highp vec4 vRai; varying vec3 vLampe; NUIT@" : ""}
    void main() {
      ${peint ? `vec4 k = texture2D(uChemins, vSol.xy); vec3 c = k.rgb * mix(vClair, vOmbre, k.a);
      vec2 g = (texture2D(uGrain, vSol.zw, vHerbe * .45).rg - .5) * clamp(1.7 - .04 * vLoin, 0., 1.);   // rouge : le goudron ; vert : les brins d'herbe
      c *= 1. + mix(vec3(g.r * uForce.x), g.g * uForce.y * vec3(1., .8, .3), vHerbe); c += vVoile;
      @NUIT c += k.rgb * vLampe * texture2D(uFaisceau, vRai.xy / vRai.w * .5 + .5).r; NUIT@` : "vec3 c = vClair + vVoile;"}
      gl_FragColor = vec4(c, ${alpha}); }`;
  const o = {vertexShader: vs, fragmentShader: fs, uniforms: Object.assign({uDemi: IMAGE.demi}, peint ? {uChemins: SOL.chemins, uGrain: SOL.grain, uForce: SOL.force} : {})};
  if (lisse === "route") Object.assign(o, {polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -9});   // juste devant l'herbe
  return lisse ? lisere(Object.assign(o, lisse === "crete" ? {side: THREE.FrontSide} : {})) : matiere(Object.assign(o, {side: deux}));
}
/* le grain pâlit avec la vitesse (plein jusqu'à 13 km/h, un tiers dès 42) : trop rapide pour l'œil, il pétillerait */
function grainVitesse() { SOL.force.value.set(.48, .75).multiplyScalar(clamp(1.3 - (S.v || 0) * .085, .3, 1)); if (AMBIANCE.A.brins) SOL.force.value.y *= AMBIANCE.A.brins; }

/* ---- les arbres : des cartes tournées vers la caméra (le feuillage, trois tons choisis dans PALETTE) et des troncs ---- */
const FEUILLES = {page: {value: null}, uPal: {value: []}};
const feuilles_vs = `${LUMIERE} varying float vLoin; varying vec3 cA, cB, cC; varying vec2 vU; uniform vec3 uPal[27]; attribute vec3 pigment, pose; attribute float bias; attribute vec2 offset;
  void main() { vU = uv; vec4 q = modelViewMatrix * vec4(position, 1.); vLoin = -q.z; int g = int(pose.z + .5) * 3; vec3 t = pigment;
    @NEIGE t = mix(vec3(dot(t, vec3(.3, .59, .11))), t, .3); NEIGE@
    vec3 w = position + vec3(0., offset.y, 0.); cA = fini(t * uPal[g], vLoin, w); cB = fini(t * uPal[g + 1], vLoin, w); cC = fini(t * uPal[g + 2], vLoin, w);
    q.x += offset.x; q.xyz += modelViewMatrix[1].xyz * (offset.y + offset.x * dot(pose.xy, vec2(modelViewMatrix[0][0], modelViewMatrix[2][0])));
    gl_Position = projectionMatrix * q; gl_Position.z = gl_Position.w * projectionMatrix[2].z * (-1.) + projectionMatrix[3].z * gl_Position.w / max(.1, gl_Position.w - bias); }`;
const feuilles_fs = lisse => `precision mediump float; varying float vLoin; varying vec3 cA, cB, cC; uniform sampler2D page; varying highp vec2 vU;
  void main() { vec4 f = texture2D(page, vU);
    ${lisse ? "if (f.g >= .46) discard; float a = 1. + (f.g - .46) / max(length(vec2(dFdx(f.g), dFdy(f.g))), 1e-4); if (a < .04) discard;" : "if (f.g < .46) discard;"}
    float w = max(abs(dFdx(f.r)) + abs(dFdy(f.r)), clamp(vLoin * .0069 - .186, .02, .5));
    gl_FragColor = vec4(mix(mix(cA, cB, clamp((f.r - .25) / w + .5, 0., 1.)), cC, clamp((f.r - .75) / w + .5, 0., 1.)), ${lisse ? "a" : "1."}); }`;

const MATIERES = {
  sol: matiereSol({}), loin: matiereSol({peint: false}),
  feuilles: matiere({side: deux, uniforms: FEUILLES, vertexShader: feuilles_vs, fragmentShader: feuilles_fs(false)}),
  troncs: matiere({side: deux, vertexShader: `${LUMIERE} attribute vec4 pigment; varying vec3 vC; @NEIGE varying vec3 vP, vB; NEIGE@ void main() { vec4 q = viewMatrix * vec4(position, 1.); vC = fini(pigment.rgb * mix(1., pigment.a, clamp(-q.z * .025 - 1., 0., 1.)), -q.z, position); @NEIGE vP = position - cameraPosition; vB = fini(POUDRE, -q.z, position); NEIGE@ gl_Position = projectionMatrix * q; }`,
    fragmentShader: `precision mediump float; varying vec3 vC; @NEIGE varying highp vec3 vP; varying vec3 vB; NEIGE@ void main() { vec3 c = vC;
      @NEIGE highp vec3 n = cross(dFdx(vP), dFdy(vP)); c = mix(c, vB, step(.72 * length(n), -n.y * sign(dot(n, vP)))); NEIGE@   // la neige tient sur ce qui est à plat : les parapets, le dessus des barrières, les grosses branches
      gl_FragColor = vec4(c, 1.); }`}),
  /* les touffes d'herbe : huit dessins dans une image, tournés vers la caméra */
  touffes: matiere({side: deux, uniforms: {uT: {value: null}}, vertexShader: `${LUMIERE} attribute vec3 aC; attribute vec2 aS; varying vec2 vU, vP;
      void main() { vec3 r = normalize(vec3(viewMatrix[0][0], 0., viewMatrix[2][0])), p = position + r * aC.x * aS.x + vec3(0., aC.y * aS.y, 0.); vU = vec2((mod(aC.z, 4.) + aC.x + .5) / 4., (floor(aC.z / 4.) + 1. - aC.y) / 2.); vec4 q = viewMatrix * vec4(p, 1.); vP = vec2(-q.z, phare(p)); gl_Position = projectionMatrix * q; }`,
    fragmentShader: `${LUMIERE} uniform sampler2D uT; varying vec2 vU, vP; void main() { vec4 t = texture2D(uT, vU); if (t.a < .5) discard; gl_FragColor = vec4(finiPoint(t.rgb, vP.x, vP.y), 1.); }`}),
  lisseRoute: matiereSol({lisse: "route"}), lisseCretes: matiereSol({lisse: "crete"}), lisseCretesLoin: matiereSol({peint: false, lisse: "crete"}),
  lisseFeuilles: lisere({uniforms: FEUILLES, vertexShader: feuilles_vs, fragmentShader: feuilles_fs(true)}),
  /* les arêtes des troncs, poteaux, glissières et rochers : une arête est un contour quand une seule de ses deux faces nous regarde */
  lisseAretes: lisere({uniforms: {uDemi: IMAGE.demi}, vertexShader: `${LUMIERE} attribute vec3 aB; attribute vec4 aN, aM, aO, aC, aD; uniform vec2 uDemi; varying vec3 vC; varying float vA;
      void main() { vec3 v = cameraPosition - position; float f = dot(aN.xyz, v), j = dot(aM.xyz, v), c = floor(aC.a * 255. + .5), b = step(1.5, c), e = mod(c, 2.);
        vec4 m = viewMatrix * vec4(position, 1.), p = projectionMatrix * m, q = projectionMatrix * viewMatrix * vec4(aB, 1.), g = mix(p, q, b); vec2 d = (q.xy / q.w - p.xy / p.w) * uDemi; float l = length(d);
        if (f * j > 0. || min(p.w, q.w) < .3 || l < .7) { gl_Position = vec4(2., 2., 2., 1.); vC = vec3(0.); vA = 0.; return; }
        d /= l; vec2 n = vec2(-d.y, d.x); vec3 o = mat3(viewMatrix) * aO.xyz; if (dot(o.xy * -m.z + m.xy * o.z, n) < 0.) n = -n;
        g.xy += (n * e + d * (b - .5)) / uDemi * g.w; gl_Position = g; vC = f > 0. ? aC.rgb : aD.rgb; @NEIGE if ((f > 0. ? aN.y : aM.y) > .72) vC = POUDRE; NEIGE@ vC = fini(vC, g.w, position); vA = (1. - e) * clamp((80. - length(v)) * .06, 0., 1.); }`,
    fragmentShader: "precision mediump float; varying vec3 vC; varying float vA; void main() { gl_FragColor = vec4(vC, vA); }"})
};
/* une pancarte (le nom du col, les flèches des carrefours) */
const matierePanneau = image => matiere({uniforms: {uT: {value: image}}, vertexShader: `${LUMIERE} varying vec2 vU; varying float vLoin, vP; void main() { vU = uv; vP = phare(position); vec4 q = modelViewMatrix * vec4(position, 1.); vLoin = -q.z; gl_Position = projectionMatrix * q; }`,
  fragmentShader: `${LUMIERE} uniform sampler2D uT; varying vec2 vU; varying float vLoin, vP; void main() { vec4 t = texture2D(uT, vU); if (t.a < .5) discard; gl_FragColor = vec4(finiPoint(mix(t.rgb, BRUME, smoothstep(B0, B1, vLoin)), vLoin, vP), 1.); }`});
