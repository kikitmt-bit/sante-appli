/* ============ les matières du décor ============
   Fin d'après-midi : le soleil est derrière nous. La lumière et les ombres sont déjà dans les couleurs (l'atelier les a calculées) ;
   ici : la brume, l'étalonnage des couleurs, le grain du sol. Presque tout se calcule aux coins des triangles : sur l'écran du vélo,
   chaque opération faite à chaque point de l'image coûte environ 0,15 ms. */
const SOLEIL = (() => { const az = 212 * Math.PI / 180, el = 31 * Math.PI / 180; return new THREE.Vector3(Math.cos(el) * Math.cos(az), Math.sin(el), -Math.cos(el) * Math.sin(az)).normalize(); })();
const glsl = v => "vec3(" + (typeof v === "string" ? hex(v) : v.toArray()).map(x => x.toFixed(7)).join(",") + ")";
const LUMIERE = `
  const vec3 SOLEIL = ${glsl(SOLEIL)}, BRUME = ${glsl("#DFE3DA")}, LUEUR = ${glsl("#FFE7C4")}; const float B0 = ${(VUE.brume * .3).toFixed(1)}, B1 = ${VUE.brume.toFixed(1)};
  vec3 brumeVers(vec3 d) { return mix(BRUME, LUEUR, min(pow(max(dot(normalize(d), SOLEIL), 0.), 5.) * .75, 1.)); }   // dorée vers le soleil
  vec3 etalonner(vec3 c) { float l = dot(c, vec3(.2126, .7152, .0722)); c = mix(vec3(l), c, 1.15); c = c * vec3(1.05, 1., .96) + vec3(0., .01, .04) * (1. - c);
    return c + vec3(-.03, 0., .055) * (1. - smoothstep(0., .55, l)) + vec3(.05, .02, -.03) * smoothstep(.45, 1., l); }`;
const ENCRE = "etalonner(vec3(.08, .06, .07))";
const DANS_LA_BRUME = "vec3(.52, .635, .675), smoothstep(25., 339., vLoin) * .86";   // les arbres et la glissière, de loin
const deux = THREE.DoubleSide, matiere = o => new THREE.ShaderMaterial(Object.assign({extensions: {derivatives: true}}, o));
/* les bords lissés : un liseré d'un pixel, de moins en moins opaque, juste autour d'une forme, donc derrière elle */
const lisere = o => matiere(Object.assign({transparent: true, depthWrite: false, depthFunc: THREE.LessDepth, side: deux}, o));

/* ---- le sol ----
   peint : la route, l'accotement et l'herbe des deux côtés, lus dans chemins.webp (les ombres des arbres, les nuances du pré) avec le grain
   de près ; sinon, le terrain au loin. bord : un morceau dont le bord se découpe au pixel. lisse : "route" ou "crete", le liseré. */
const SOL = {chemins: {value: null}, grain: {value: null}, force: {value: new THREE.Vector2()}};
function matiereSol({peint = true, bord = false, lisse = ""}) {
  const vs = `${LUMIERE} attribute vec4 aSoleil; varying float vBrume; varying vec3 vFond;
    ${peint ? "varying vec3 vClair, vOmbre, vVoile; varying vec4 vSol; varying float vHerbe, vLoin;" : "attribute vec4 aOmbre; varying vec3 vS, vO; varying float vSoleil;"}
    ${bord ? "attribute float aBord; varying float vBord;" : ""} ${lisse ? "uniform vec2 uDemi;" : ""} ${lisse === "route" ? "attribute vec3 aB; attribute vec4 aO; varying vec2 vLis;" : ""}
    void main() {
      vec4 mv = viewMatrix * vec4(position, 1.); float f = smoothstep(B0, B1, -mv.z); vBrume = f * f;
      vFond = mix(mix(etalonner(brumeVers(position - cameraPosition)), vec3(.675, .735, .825), .73), vec3(.32, .45, .48), .76); vec3 s = etalonner(aSoleil.rgb);
      ${bord ? "vBord = aBord;" : ""}
      gl_Position = projectionMatrix * mv;
      ${peint ? `vHerbe = step(.1, aSoleil.g - aSoleil.b); vLoin = -mv.z;
      vec3 p = clamp((vBrume - vec3(.3, .62, .88)) / vec3(.32, .26, .12), 0., 1.); float b1 = .22 * smoothstep(52., 228., -mv.z), b2 = dot(p * p * (3. - 2. * p), vec3(.42, .3, .28));
      vClair = s * (1. - b1) * (1. - b2) * 1.9921875; vOmbre = vClair * mix(vec3(.32, .4, .65), vec3(.33, .51, .52), vHerbe); vVoile = vec3(.56, .665, .76) * b1 * (1. - b2) + vFond * b2;
      vSol = vec4((position.xz + vec2(64., 384.)) / 512., position.xz * .27);` : "vS = s; vO = etalonner(aOmbre.rgb); vSoleil = aOmbre.a;"}
      ${lisse === "route" ? `mat4 PV = projectionMatrix * viewMatrix; vec4 a = PV * vec4(position, 1.), q = PV * vec4(aB, 1.), r = PV * vec4(position + aO.xyz * .1, 1.); float bout = step(1.5, aO.w), e = mod(aO.w, 2.);
      vec2 d = (q.xy / q.w - a.xy / a.w) * uDemi; float l = length(d); vLis = vec2(0.);
      if (min(min(a.w, q.w), r.w) < .3 || l < .5) gl_Position = vec4(2., 2., 2., 1.);
      else { float px = abs(dot((r.xy / r.w - a.xy / a.w) * uDemi, vec2(-d.y, d.x) / l)) * 10., large = min(2. / max(px, 1e-3), .4); vLis = vec2(mix(-large, large, e), large); gl_Position = PV * vec4(mix(position, aB, bout) + aO.xyz * vLis.x, 1.); }` : ""}
      ${lisse === "crete" ? "gl_Position.y += gl_Position.w / uDemi.y; float r = gl_Position.w * 1.01 + .1; gl_Position.z = (projectionMatrix[3].z / r - projectionMatrix[2].z) * gl_Position.w;   // remonté d'un pixel, reculé de 1 %" : ""}
    }`;
  const alpha = lisse === "route" ? "clamp((vLis.y - vLis.x) / max(length(vec2(dFdx(vLis.x), dFdy(vLis.x))), 1e-5), 0., 1.)" : lisse ? ".5" : "1.";
  const fs = `precision highp float; varying float vBrume; varying vec3 vFond; ${bord ? "varying float vBord;" : ""} ${lisse === "route" ? "varying vec2 vLis;" : ""}
    ${peint ? "uniform sampler2D uChemins, uGrain; uniform vec2 uForce; varying vec3 vClair, vOmbre, vVoile; varying vec4 vSol; varying float vHerbe, vLoin;" : "varying vec3 vS, vO; varying float vSoleil;"}
    void main() { ${bord ? "if (vBord > .1) discard;" : ""}
      ${peint ? `vec4 k = texture2D(uChemins, vSol.xy); vec3 c = k.rgb * mix(vClair, vOmbre, k.a);
      vec2 g = (texture2D(uGrain, vSol.zw, vHerbe * .45).rg - .5) * clamp(1.7 - .04 * vLoin, 0., 1.);   // rouge : le goudron ; vert : les brins d'herbe
      c *= 1. + mix(vec3(g.r * uForce.x), g.g * uForce.y * vec3(1., .8, .3), vHerbe); c += vVoile;`
      : `vec3 c = mix(vO, vS, step(.5, vSoleil));
      c = mix(c, vFond, vBrume < .62 ? .42 * smoothstep(.3, .62, vBrume) : vBrume < .88 ? mix(.42, .72, smoothstep(.62, .88, vBrume)) : mix(.72, 1., smoothstep(.88, 1., vBrume)));   // la brume par paliers`}
      gl_FragColor = vec4(c, ${alpha}); }`;
  const o = {vertexShader: vs, fragmentShader: fs, uniforms: Object.assign({uDemi: IMAGE.demi}, peint ? {uChemins: SOL.chemins, uGrain: SOL.grain, uForce: SOL.force} : {})};
  if (bord) Object.assign(o, {polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6});
  if (lisse === "route") Object.assign(o, {polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -9});   // juste devant l'accotement
  return lisse ? lisere(Object.assign(o, lisse === "crete" ? {side: THREE.FrontSide} : {})) : matiere(Object.assign(o, {side: deux}));
}
/* le grain pâlit avec la vitesse (plein jusqu'à 13 km/h, un tiers dès 42) : trop rapide pour l'œil, il pétillerait */
function grainVitesse() { SOL.force.value.set(.48, .75).multiplyScalar(clamp(1.3 - (S.v || 0) * .085, .3, 1)); }

/* ---- les arbres : des cartes tournées vers la caméra (le feuillage, trois tons choisis dans PALETTE) et des troncs ---- */
const FEUILLES = {page: {value: null}, uPal: {value: []}};
const feuilles_vs = `varying float vLoin; varying vec3 cA, cB, cC; varying vec2 vU; uniform vec3 uPal[21]; attribute vec3 pigment, pose; attribute float bias; attribute vec2 offset;
  void main() { vU = uv; vec4 q = modelViewMatrix * vec4(position, 1.); vLoin = -q.z; int g = int(pose.z + .5) * 3;
    cA = mix(pigment * uPal[g], ${DANS_LA_BRUME}); cB = mix(pigment * uPal[g + 1], ${DANS_LA_BRUME}); cC = mix(pigment * uPal[g + 2], ${DANS_LA_BRUME});
    q.x += offset.x; q.xyz += modelViewMatrix[1].xyz * (offset.y + offset.x * dot(pose.xy, vec2(modelViewMatrix[0][0], modelViewMatrix[2][0])));
    gl_Position = projectionMatrix * q; gl_Position.z = gl_Position.w * projectionMatrix[2].z * (-1.) + projectionMatrix[3].z * gl_Position.w / max(.1, gl_Position.w - bias); }`;
const feuilles_fs = lisse => `${LUMIERE} varying float vLoin; varying vec3 cA, cB, cC; uniform sampler2D page; varying vec2 vU;
  void main() { vec4 f = texture2D(page, vU);
    ${lisse ? "if (f.g >= .46) discard; float a = 1. + (f.g - .46) / max(length(vec2(dFdx(f.g), dFdy(f.g))), 1e-4); if (a < .04) discard;" : "if (f.g < .46) discard;"}
    float w = max(abs(dFdx(f.r)) + abs(dFdy(f.r)), clamp(vLoin * .0069 - .186, .02, .5));
    gl_FragColor = vec4(etalonner(mix(mix(cA, cB, clamp((f.r - .25) / w + .5, 0., 1.)), cC, clamp((f.r - .75) / w + .5, 0., 1.))), ${lisse ? "a" : "1."}); }`;

const MATIERES = {
  sol: matiereSol({}), accotement: matiereSol({bord: true}), loin: matiereSol({peint: false}),
  feuilles: matiere({side: deux, uniforms: FEUILLES, vertexShader: feuilles_vs, fragmentShader: feuilles_fs(false)}),
  troncs: matiere({side: deux, vertexShader: `${LUMIERE} attribute vec3 pigment; varying vec3 vC; varying float vLoin; void main() { vC = pigment; vec4 q = viewMatrix * vec4(position, 1.); vLoin = -q.z; gl_Position = projectionMatrix * q; }`,
    fragmentShader: `${LUMIERE} varying vec3 vC; varying float vLoin; void main() { gl_FragColor = vec4(etalonner(mix(vC, ${DANS_LA_BRUME})), 1.); }`}),
  /* les touffes d'herbe : huit dessins dans une image, tournés vers la caméra */
  touffes: matiere({side: deux, uniforms: {uT: {value: null}}, vertexShader: `attribute vec3 aC; attribute vec2 aS; varying vec2 vU;
      void main() { vec3 r = normalize(vec3(viewMatrix[0][0], 0., viewMatrix[2][0])), p = position + r * aC.x * aS.x + vec3(0., aC.y * aS.y, 0.); vU = vec2((mod(aC.z, 4.) + aC.x + .5) / 4., (floor(aC.z / 4.) + 1. - aC.y) / 2.); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`,
    fragmentShader: `${LUMIERE} uniform sampler2D uT; varying vec2 vU; void main() { vec4 t = texture2D(uT, vU); if (t.a < .5) discard; gl_FragColor = vec4(etalonner(t.rgb), 1.); }`}),
  lisseRoute: matiereSol({lisse: "route"}), lisseCretes: matiereSol({lisse: "crete"}), lisseCretesLoin: matiereSol({peint: false, lisse: "crete"}),
  lisseFeuilles: lisere({uniforms: FEUILLES, vertexShader: feuilles_vs, fragmentShader: feuilles_fs(true)}),
  /* les arêtes des troncs, poteaux, glissières et rochers : une arête est un contour quand une seule de ses deux faces nous regarde */
  lisseAretes: lisere({uniforms: {uDemi: IMAGE.demi}, vertexShader: `attribute vec3 aB; attribute vec4 aN, aM, aO, aC, aD; uniform vec2 uDemi; varying vec3 vC; varying float vA, vLoin;
      void main() { vec3 v = cameraPosition - position; float f = dot(aN.xyz, v), j = dot(aM.xyz, v), c = floor(aC.a * 255. + .5), b = step(1.5, c), e = mod(c, 2.);
        vec4 m = viewMatrix * vec4(position, 1.), p = projectionMatrix * m, q = projectionMatrix * viewMatrix * vec4(aB, 1.), g = mix(p, q, b); vec2 d = (q.xy / q.w - p.xy / p.w) * uDemi; float l = length(d); vLoin = g.w;
        if (f * j > 0. || min(p.w, q.w) < .3 || l < .7) { gl_Position = vec4(2., 2., 2., 1.); vC = vec3(0.); vA = 0.; return; }
        d /= l; vec2 n = vec2(-d.y, d.x); vec3 o = mat3(viewMatrix) * aO.xyz; if (dot(o.xy * -m.z + m.xy * o.z, n) < 0.) n = -n;
        g.xy += (n * e + d * (b - .5)) / uDemi * g.w; gl_Position = g; vC = f > 0. ? aC.rgb : aD.rgb; vA = (1. - e) * clamp((80. - length(v)) * .06, 0., 1.); }`,
    fragmentShader: `${LUMIERE} varying vec3 vC; varying float vA, vLoin; void main() { gl_FragColor = vec4(etalonner(mix(vC, ${DANS_LA_BRUME})), vA); }`}),
  /* les traits d'encre de la glissière : jamais plus fins qu'un pixel, ils pâlissent au loin */
  lisseTraits: lisere({uniforms: {uDemi: IMAGE.demi}, vertexShader: `attribute vec3 aB; attribute vec2 aT; attribute vec4 aC; uniform vec2 uDemi; varying vec3 vC; varying float vA, vD, vL, vLoin;
      void main() { vec4 p = projectionMatrix * viewMatrix * vec4(position, 1.), q = projectionMatrix * viewMatrix * vec4(aB, 1.); float b = step(1.5, aT.x), e = mod(aT.x, 2.) * 2. - 1.; vec4 g = mix(p, q, b); vec2 d = (q.xy / q.w - p.xy / p.w) * uDemi; float l = length(d);
        vC = aC.rgb; vLoin = g.w; vA = vD = vL = 0.; if (min(p.w, q.w) < .3 || l < .3) { gl_Position = vec4(2., 2., 2., 1.); return; }
        float px = aT.y * projectionMatrix[1].y * uDemi.y / g.w, w = max(px, 1.); d /= l; vA = min(px, 1.); vL = w * .5; vD = e * (vL + .5);
        g.xy += (vec2(-d.y, d.x) * vD + d * (b - .5) * .4) / uDemi * g.w; float pres = max(.2, g.w - .02 - g.w * .0008); g.z = (-projectionMatrix[2].z * pres + projectionMatrix[3].z) / pres * g.w; gl_Position = g; }`,
    fragmentShader: `${LUMIERE} varying vec3 vC; varying float vA, vD, vL, vLoin; void main() { gl_FragColor = vec4(etalonner(mix(vC, ${DANS_LA_BRUME})), vA * clamp(vL + .5 - abs(vD), 0., 1.)); }`})
};
/* une petite pancarte (les bornes, l'altitude du col) */
const matierePanneau = image => matiere({uniforms: {uT: {value: image}}, vertexShader: `varying vec2 vU; varying float vLoin; void main() { vU = uv; vec4 q = modelViewMatrix * vec4(position, 1.); vLoin = -q.z; gl_Position = projectionMatrix * q; }`,
  fragmentShader: `${LUMIERE} uniform sampler2D uT; varying vec2 vU; varying float vLoin; void main() { vec4 t = texture2D(uT, vU); if (t.a < .5) discard; gl_FragColor = vec4(etalonner(mix(t.rgb, BRUME, smoothstep(B0, B1, vLoin))), 1.); }`});
