/* ============ les matières du cycliste et de son vélo ============
   Deux tons nets, soleil et ombre, un trait d'encre autour, des coutures à la limite de deux couleurs. Ses couleurs restent franches : ni l'étalonnage
   ni le grain du décor. Le même code sert au cycliste, au fantôme, à l'ami, au vestiaire et à la photo du menu.
     eclairerCoureur(e)       donne ses matières à un équipage (figurine + vélo), avec ses traits et ses coutures
     veloEnUn(e, actuel)      dessine tout le vélo en trois ordres au lieu de quarante ; actuel() devient faux quand l'équipage est remplacé */
const BAIN = {value: new THREE.Vector3(1, 1, 1)};   // l'ombre des arbres sur lui (figurine.js, poserCoureur)
const FLOTTE = window.FLOTTE_U = {uVent: {value: 0}, uTF: {value: 0}};   // le vent dans le tissu : coureur.js le règle

/* un point du squelette ; deux : quand aucun coin ne suit plus de deux os, on n'en lit que deux */
const OS = deux => `#include <skinning_pars_vertex>
  mat4 osDe(vec4 i, vec4 w) { return bindMatrixInverse * (w.x * getBoneMatrix(i.x) + w.y * getBoneMatrix(i.y)${deux ? "" : " + w.z * getBoneMatrix(i.z) + w.w * getBoneMatrix(i.w)"}) * bindMatrix; }`;
const TISSU = `uniform float uVent, uTF;
  vec3 tissu(vec3 p, vec3 n, float f) { if (f == 0.) return p; return p + n * (sin(uTF * 13. + p.y * 26. + p.x * 9.) * .6 + sin(uTF * 21. + p.y * 47. - p.x * 5.) * .4) * f * uVent * .012; }`;
const AVEC_VENT = o => Object.assign(o, FLOTTE);

/* les deux tons d'une couleur. Au soleil, une couleur claire (la peau) s'éclaire un peu. À l'ombre, une couleur chaude (un jaune, une peau, un rouge, un cuir) fonce vers l'orange et
   le brun, jamais vers le kaki ou le gris (26/12) ; toutes les autres foncent vers le bleu, comme le décor, et la nuit toutes. Les adversaires s'en servent aussi (adversaire.js) */
const TONS = `vec3 tonJour(vec3 t) { vec3 c = t * vec3(1., .985882, .965294); float l = dot(c, vec3(.3, .59, .11)); return c + (1. - c) * vec3(.4, .4, .3) * l * l; }
  vec3 tonOmbre(vec3 t) { float chaud = clamp((t.r - t.b) * 1.5, 0., 1.) * clamp((t.r - t.g) * 5. + .5, 0., 1.); @NUIT chaud = 0.; NUIT@ return t * mix(vec3(.66, .69, .84), vec3(.82, .72, .62), chaud); }`;
/* un tissu noir prend un peu de lumière du côté du soleil : sans ça, un cuissard noir n'a plus de forme */
const NOIR_CLAIR = "jour += vec3(.08, .082, .09) * (1. - smoothstep(.05, .25, dot(teinte, vec3(.3, .59, .11))));";
/* le flanc de couleur d'un pneu (VeloPop, pneuG), peint sur le noir : il commence sous l'endroit le plus large, donc on ne le voit jamais droit derrière. Son bord est
   fondu sur un point, et trop fin à l'écran il s'efface dans le noir au lieu de sortir en tirets qui scintillent */
/* motif, la sorte de matière d'un coin du vélo : 1 à 4 les flancs des pneus ; 6 la peinture caméléon (la suite : sa teinte, 0 à 0,49 si elle glisse vers le bleu, 0,5 à 0,99 vers le rouge) ; 7 la rouille ;
   8 un métal (la suite : 0 brossé, 0,9 poli comme un miroir) ; 9 une peinture (la suite : 0 mate, 0,9 laquée). 0 : rien de spécial. velopop.js et finitions.js les écrivent */
const FLANC = "float w = fwidth(vFlanc.a), f = clamp((vFlanc.a - .56) / max(w, 1e-3) + .5, 0., 1.) * (1. - smoothstep(.1, .3, w)); if (vCreux.z > .05 && vCreux.z < .07) { float b = clamp((vFlanc.a - .50) / max(w, 1e-3) + .5, 0., 1.), k = clamp((vFlanc.a - .66) / max(w, 1e-3) + .5, 0., 1.); c = mix(c, vFlanc.rgb * vec3(1.42, 1.32, .92) * mix(vec3(.66, .69, .84), vec3(1.), j), b * (1. - smoothstep(.1, .3, w))); f *= .35 + .65 * k; } c = mix(c, vFlanc.rgb * mix(vec3(.66, .69, .84), vec3(1.), j), f);";
/* ce qui se reflète dans le vélo (30/12) : le ciel au-dessus de l'horizon, le sol en dessous, le soleil. s : la sorte du point (0 à 1 : une peinture de plus en plus laquée ; 1 à 2 : un métal de plus en plus poli).
   Un métal n'a pas de couleur à lui : clair à l'horizon, bleuté vers le haut, sombre juste sous l'horizon, puis la couleur du sol. Trop fin à l'écran (net), tout se fond en une teinte : rien ne pétille */
const REFLETS = `vec3 refleter(vec3 c, vec3 n, float s) {
    float h = 2. * dot(n, vV) * n.y - vV.y, net = 1. - smoothstep(.25, .8, fwidth(h)), ciel = smoothstep(-.07, .05, h), face = max(dot(n, vV), 0.), poli = clamp(s - 1., 0., 1.), laque = s > 1. ? 0. : s;
    vec3 q = n - vD, blanc = tonJour(vec3(.94)) * uBain; float coup = exp2(-60. * dot(q, q)), eclat = exp2(-230. * dot(q, q));
    vec3 miroir = mix(mix(vO * .30, vJ * vec3(.60, .56, .50), clamp(-1.15 * h, 0., 1.)), mix(vJ * 1.14, vO * 1.04, clamp(h * 1.25, 0., 1.)), ciel);
    c = mix(c, mix(c, miroir, net), poli * .92); c += vJ * (poli * .55 * coup);
    c *= 1. - .26 * laque * net * (1. - ciel) * (1. - .7 * face);
    float bande = ciel * (1. - smoothstep(.06, .46, h));
    return c + blanc * (laque * net * (ciel * (.05 + .30 * (1. - face) * (1. - face)) + .40 * laque * laque * bande + (.10 + .16 * laque) * coup + .62 * laque * laque * eclat)); }`;
/* sorte : "corps" (un squelette), "piece" (une pièce du vélo à elle seule), ou le nombre de pièces fondues ensemble (veloEnUn) */
const placeDe = sorte => typeof sorte === "number" ? `attribute float aOs; uniform mat4 uPlaces[${sorte}];\n#define PLACE uPlaces[int(aOs + .5)]\n` : "#define PLACE modelMatrix\n";
function matierePeinte(sorte, deux) {   // la même chose en dégradés (lumiere.js) : les deux couleurs, au soleil et à l'ombre, sont celles d'avant ; c'est leur mélange qui change
  const corps = sorte === "corps", U = Object.assign({uBain: BAIN, uFa: {value: SANS_FORMES.a}, uFb: {value: SANS_FORMES.b}}, corps ? {uPlis: PLIS, uCielTissu: CIEL_TISSU} : {}); if (corps) lirePlis();
  return matiere({vertexColors: true, skinning: corps, uniforms: corps ? AVEC_VENT(U) : U, vertexShader: `${placeDe(sorte)} ${LUMIERE} ${TONS} ${CREUX_GL} uniform vec3 uBain; varying vec3 vJ, vO, vN, vV, vD; varying vec4 vBrume; varying vec3 vCreux; ${corps ? RELIEF_MAILLOT + SORTES_GL + " attribute vec4 aTissu; varying vec3 vTissu, vSorte;" : "attribute float motif; varying vec4 vFlanc; vec3 arc(float h) { return .16 + .7 * clamp(abs(mod(h * 6. + vec3(0., 4., 2.), 6.) - 3.) - 1., 0., 1.); } vec3 nacre(vec3 c, float t, float face) { float g = clamp(1. - face, 0., 1.), h = fract(t * 2.); return mix(c, arc(h + (t < .5 ? .40 : -.40) * g), smoothstep(.02, .42, g)); }"}
    ${corps ? OS(deux) + TISSU + " attribute vec3 nLisse; attribute float flotte;" : ""}
    void main() {
      ${corps ? "mat4 os = osDe(skinIndex, skinWeight); vec3 n = (os * vec4(nLisse, 0.)).xyz; vec4 p = os * vec4(tissu(position, nLisse, flotte), 1.); p.w = 1.;" : "vec3 n = normal; vec4 p = vec4(position, 1.);"}
      vec4 w = PLACE * p, q = viewMatrix * w; vN = normalize(mat3(PLACE) * n); vec3 b = w.xyz - cameraPosition, regard = -normalize(b), demi = SOLEIL + regard; vV = regard; vD = demi / max(length(demi), 1e-3);
      ${corps ? "float sorte = floor(aTissu.w / 16. + .01); vTissu = aTissu.xyz; if (sorte == 1.) vTissu.z *= 1.24; vSorte = sorteDe(sorte); vN = fondre(w.xyz, vN, aTissu.w - 16. * sorte);" : "const vec3 GOMME = vec3(.1137, .1137, .1333);"} vec3 teinte = ${corps ? "color" : "motif < 3. ? color : motif < 4. ? GOMME : motif >= 6. && motif < 7. ? nacre(color, fract(motif), dot(vN, regard)) : color"};
      vec3 jour = tonJour(teinte); ${NOIR_CLAIR} vec3 obscur = tonOmbre(teinte); vJ = jour * uBain; vO = obscur * mix(vec3(1.), uBain, .74);
      ${corps ? "lumiereTissu(teinte, jour, obscur, vN, 1. - min(sorte, 1.), sorte == 1. ? 1. : 0., vJ, vO);" : ""} vCreux = vec3(creux(w.xyz, vN), ${corps ? "1. - min(sorte, 1.)" : "motif < 1. ? .16 : motif < 6. ? 0. : motif < 7. ? .8 : motif < 8. ? .06 : motif < 9. ? 1.01 + fract(motif) : fract(motif)"}); gl_Position = projectionMatrix * q;
      vec3 b0 = perso(vec3(0.), b, -q.z); vBrume = vec4(b0, perso(vec3(1.), b, -q.z).g - b0.g);
      @NUIT float luit = step(distance(teinte, vec3(.6627, .8941, .9412)), .01) + .3 * step(distance(teinte, vec3(.9882, .9882, .9804)), .004); vJ = mix(vJ, vec3(.80, .98, 1.), luit); vO = mix(vO, vec3(.80, .98, 1.), luit); NUIT@
      ${corps ? "" : "vFlanc = motif < 1. ? vec4(0.) : vec4((motif < 2. ? vec3(.72, .475, .286) : motif < 3. ? vec3(.94, .886, .76) : motif < 4. ? color : motif < 5. ? GOMME : vec3(.56, .29, .15)) * uBain, motif >= 8. || motif >= 6. && motif < 7. ? 0. : fract(motif));"} }`,
    fragmentShader: `${LUMIERE} ${corps ? PEINDRE : PEINDRE_VELO} ${corps ? TONS + PLIER + " uniform highp vec3 uBain; varying highp vec3 vTissu; varying vec3 vSorte;" : TONS + " uniform highp vec3 uBain; varying vec4 vFlanc;"} varying vec3 vJ, vO, vN, vV, vD; varying vec4 vBrume; varying vec3 vCreux; ${corps ? "" : REFLETS}
      void main() { vec3 n = normalize(vN); vec2 cr = vCreux.xy; float j; vec3 c = peindre(vJ, vO, n, vV, vD, cr, ${corps ? `vCreux.z, vSorte, ${REFLET}` : "0., vec3(0., 8., 0.), vec3(0.)"}, j);
      ${corps ? "c *= plier(vTissu);" : FLANC + " vec3 q = n - vD; c += vJ * ((.10 + .5 * dot(vJ, vec3(.33))) * .55 * exp2(-15.87 * dot(q, q)) * cr.y); c = refleter(c, n, vCreux.z);"} gl_FragColor = vec4(c * vBrume.a + vBrume.rgb, 1.); }`});
}
/* le bord doux (27/12) : l'écran du vélo ne lisse pas les bords des formes. La même forme retournée, gonflée d'un point, de sa propre couleur et à moitié transparente : l'escalier du bord se lit moitié moins.
   Elle remplace le trait noir et son liseré, pour autant de triangles */
function matiereFrange(sorte, deux) {
  const corps = sorte === "corps", U = {uBain: BAIN, uTaille: IMAGE.taille};
  return lisere({vertexColors: true, side: THREE.BackSide, skinning: corps, uniforms: corps ? AVEC_VENT(U) : U, vertexShader: `${placeDe(sorte)} ${LUMIERE} ${TONS} uniform vec3 uBain; uniform vec2 uTaille; varying vec4 vC;
    ${corps ? OS(deux) + TISSU + " attribute vec3 nLisse; attribute float flotte;" : ""}
    void main() {
      ${corps ? "mat4 os = osDe(skinIndex, skinWeight); vec3 n = (os * vec4(nLisse, 0.)).xyz; vec4 p = os * vec4(tissu(position, nLisse, flotte), 1.); p.w = 1.;" : "vec3 n = normal; vec4 p = vec4(position, 1.);"}
      vec4 w = PLACE * p, v = viewMatrix * w, q = projectionMatrix * v; vec3 m = normalize(mat3(PLACE) * n); vec2 d = (mat3(viewMatrix) * m).xy; float l = length(d); if (l > 1e-4) q.xy += d / l * uTaille.y / 1080. * 2. / uTaille * q.w;
      vec4 r = projectionMatrix * vec4(v.xy, v.z - .03, 1.); q.z = r.z / r.w * q.w; gl_Position = q; vec3 teinte = color, jour = tonJour(teinte); ${NOIR_CLAIR}
      vC = vec4(perso(mix(tonOmbre(teinte) * mix(vec3(1.), uBain, .74) * (.58 + .25 * (m.y + 1.)), jour * uBain, smoothstep(-.12, .88, dot(m, SOLEIL))) * .72, w.xyz - cameraPosition, -v.z), .5); }`,
    fragmentShader: "varying vec4 vC; void main() { gl_FragColor = vC; }"});
}
function matiereCorps(sorte, deux) {
  if (PEINT) return matierePeinte(sorte, deux);
  const corps = sorte === "corps";
  return matiere({vertexColors: true, skinning: corps, uniforms: corps ? AVEC_VENT({uBain: BAIN}) : {uBain: BAIN}, vertexShader: `${placeDe(sorte)} ${LUMIERE} ${TONS} uniform vec3 uBain; varying vec3 vClair, vSombre; varying float vJour; ${corps ? "" : "attribute float motif; varying vec4 vFlanc; vec3 arc(float h) { return .16 + .7 * clamp(abs(mod(h * 6. + vec3(0., 4., 2.), 6.) - 3.) - 1., 0., 1.); } vec3 nacre(vec3 c, float t, float face) { float g = clamp(1. - face, 0., 1.), h = fract(t * 2.); return mix(c, arc(h + (t < .5 ? .40 : -.40) * g), smoothstep(.02, .42, g)); }"}
    ${corps ? OS(deux) + TISSU + " attribute vec3 nLisse; attribute float flotte;" : ""}
    void main() {
      ${corps ? "mat4 os = osDe(skinIndex, skinWeight); vec3 n = (os * vec4(nLisse, 0.)).xyz; vec4 p = os * vec4(tissu(position, nLisse, flotte), 1.); p.w = 1.;" : "vec3 n = normal; vec4 p = vec4(position, 1.);"}
      vec4 w = PLACE * p, q = viewMatrix * w; vJour = max(dot(normalize(mat3(PLACE) * n), SOLEIL), 0.);
      ${corps ? "" : "const vec3 GOMME = vec3(.1137, .1137, .1333); vec3 regard = normalize(cameraPosition - w.xyz), droit = normalize(mat3(PLACE) * n);"} vec3 teinte = ${corps ? "color" : "motif < 3. ? color : motif < 4. ? GOMME : motif >= 6. && motif < 7. ? nacre(color, fract(motif), dot(droit, regard)) : color"};
      vec3 b = w.xyz - cameraPosition, jour = tonJour(teinte); ${corps ? NOIR_CLAIR : ""}
      vClair = perso(jour * uBain, b, -q.z); vSombre = perso(tonOmbre(teinte) * mix(vec3(1.), uBain, .74), b, -q.z); gl_Position = projectionMatrix * q;
      @NUIT float luit = step(distance(teinte, vec3(.6627, .8941, .9412)), .01) + .3 * step(distance(teinte, vec3(.9882, .9882, .9804)), .004); vClair = mix(vClair, perso(vec3(.80, .98, 1.), b, -q.z), luit); vSombre = mix(vSombre, perso(vec3(.70, .92, .98), b, -q.z), luit); NUIT@   // le fantôme (coureur/fantomes.js) : son liseré luit, son blanc un peu
      ${corps ? "" : "vFlanc = motif < 1. ? vec4(0.) : vec4(perso((motif < 2. ? vec3(.72, .475, .286) : motif < 3. ? vec3(.94, .886, .76) : motif < 4. ? color : motif < 5. ? GOMME : vec3(.56, .29, .15)) * uBain, b, -q.z), motif >= 8. || motif >= 6. && motif < 7. ? 0. : fract(motif));"} }`,
    fragmentShader: `precision mediump float; varying vec3 vClair, vSombre; varying float vJour; ${corps ? "" : "varying vec4 vFlanc;"} void main() { float j = clamp((vJour - .2) / max(fwidth(vJour), 1e-4) + .5, 0., 1.); vec3 c = mix(vSombre, vClair, j);
      ${corps ? "" : FLANC} gl_FragColor = vec4(c, 1.); }`});
}
/* le trait : la forme retournée, gonflée de 1,15 pixel (Kiki, 23/12 : 2 alourdissait les bras, les jambes et la roue ; à 0,8 il se perd dans le décor) et reculée de
   4 cm, pour ne jamais manger un petit détail. lisse : son liseré, 0,9 pixel de plus */
/* au loin (dès ~15 m), le cycliste rapetisse et pas son trait : il finissait tout noir (Kiki, 23/12). Le trait reste alors à la taille d'un trait de 1,6 cm, et son liseré s'efface */
const TRAIT_LOIN = lisse => `uniform vec2 uTaille; ${lisse ? "varying float vTrait;" : ""}
  float epais(float z) { float k = clamp(projectionMatrix[1][1] * uTaille.y * .0078 / max(-z, .1), 0., 1.); ${lisse ? "vTrait = .5 * mix(.3, 1., k); return mix(.7, 2.05, k);" : "return 1.15 * k;"} }`;
const ENCRE_TRAIT = lisse => ({fragmentShader: `${LUMIERE} ${lisse ? "varying float vTrait;" : ""} void main() { gl_FragColor = vec4(${NOIR}, ${lisse ? "vTrait" : "1."}); }`});
function matiereTrait(sorte, deux, lisse, vole) {   // vole : une cape, un drap ; le trait ondule avec le tissu
  const corps = sorte === "corps", o = {side: THREE.BackSide, skinning: corps, uniforms: vole ? AVEC_VENT({uTaille: IMAGE.taille}) : {uTaille: IMAGE.taille}, vertexShader: `${placeDe(sorte)} ${corps ? OS(deux) : ""} ${vole ? TISSU + " attribute float flotte;" : ""} attribute vec3 nLisse; ${TRAIT_LOIN(lisse)}
    void main() {
      ${corps ? "mat4 os = osDe(skinIndex, skinWeight); vec3 n = (os * vec4(nLisse, 0.)).xyz; vec4 p = os * vec4(" + (vole ? "tissu(position, nLisse, flotte)" : "position") + ", 1.); p.w = 1.;" : "vec3 n = nLisse; vec4 p = vec4(position, 1.);"}
      vec4 v = viewMatrix * PLACE * p, q = projectionMatrix * v; vec2 d = (mat3(viewMatrix) * mat3(PLACE) * n).xy; float l = length(d);
      if (l > 1e-4) q.xy += d / l * epais(v.z) * uTaille.y / 1080. * 2. / uTaille * q.w;
      vec4 r = projectionMatrix * vec4(v.xy, v.z - .04, 1.); q.z = r.z / r.w * q.w; gl_Position = q; }`, ...ENCRE_TRAIT(lisse)};
  return lisse ? lisere(o) : matiere(o);
}
/* une couture : un trait de 1,3 pixel sur une arête du corps, plus léger que le contour ; à peine avancé : une limite cachée sous le tissu doit le rester */
const matiereCouture = deux => matiere({skinning: true, side: THREE.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6, transparent: true, uniforms: AVEC_VENT({uTaille: IMAGE.taille}),
  vertexShader: `${OS(deux)} ${TISSU} attribute vec3 aAutre, aN, aN2; attribute float aCote, aFl, aFl2; attribute vec4 aSkI2, aSkW2; uniform vec2 uTaille;
    vec4 ecran(vec3 p, mat4 os) { return projectionMatrix * modelViewMatrix * vec4((os * vec4(p, 1.)).xyz, 1.); }
    float dos(vec3 p, vec3 n, mat4 os) { return dot(mat3(modelViewMatrix) * (os * vec4(n, 0.)).xyz, (modelViewMatrix * vec4((os * vec4(p, 1.)).xyz, 1.)).xyz); }
    void main() { vec4 a = ecran(tissu(position, aN, aFl), osDe(skinIndex, skinWeight)), b = ecran(tissu(aAutre, aN2, aFl2), osDe(aSkI2, aSkW2));
      vec2 d = (b.xy / b.w - a.xy / a.w) * uTaille; float l = length(d), k = sign(aCote), h = .65 * uTaille.y / 1080.; d = l > 1e-3 ? d / l : vec2(1., 0.);
      a.xy += (vec2(-d.y, d.x) * k * h - d * h) * 2. / uTaille * a.w;
      if (abs(aCote) > 1.5 && max(dos(position, aN, osDe(skinIndex, skinWeight)), dos(aAutre, aN2, osDe(aSkI2, aSkW2))) > 0.) a = vec4(2., 2., 2., 1.);   /* un dessin à plat, vu de derrière : on ne le voit pas, sa couture non plus (elle flottait au-dessus de l'épaule) ; les deux bouts décident ensemble, sinon le trait s'étire à travers l'image */
      gl_Position = a; }`,
  fragmentShader: `${LUMIERE} void main() { gl_FragColor = vec4(${NOIR}, .55); }`});
/* le voile des roues qui tournent vite : coureur.js règle uAlpha selon la vitesse */
const matiereVoile = () => matiere({vertexColors: true, side: THREE.DoubleSide, transparent: true, depthWrite: false, uniforms: {uAlpha: {value: 0}},
  vertexShader: "varying vec3 vC, vN; varying float vLoin; void main() { vC = color; vN = mat3(modelMatrix) * normal; vec4 q = modelViewMatrix * vec4(position, 1.); vLoin = -q.z; gl_Position = projectionMatrix * q; }",
  fragmentShader: `${LUMIERE} uniform float uAlpha; varying vec3 vC, vN; varying float vLoin; void main() { vec3 n = normalize(vN); float l = floor((.6 + .4 * (dot(n, SOLEIL) * .5 + .5) + .04 * n.y) * 7. + .5) / 7.; gl_FragColor = vec4(air(etalonner(mix(vC * l, BRUME, smoothstep(B0, B1, vLoin) * .94)), vLoin), uAlpha); }`});
/* chaque matière n'est fabriquée qu'une fois */
const FAITES = new Map(), une = (cle, faire) => { if (!FAITES.has(cle)) FAITES.set(cle, faire()); return FAITES.get(cle); };
const rigide = () => une("piece", () => matiereCorps("piece"));

/* ---- les formes ---- */
/* le numéro de l'endroit de chaque coin, au demi-millimètre : deux coins au même endroit ont le même. Rangé dans une table de nombres (des textes coûtaient cinq fois plus) */
function coins(P) {
  const n = P.count, A = P.array, t = P.itemSize, Q = new Int32Array(n * 3), id = new Int32Array(n); let taille = 1024, m = 0; while (taille < n * 2) taille *= 2; const table = new Int32Array(taille).fill(-1);
  for (let i = 0; i < n; i++) { const x = Q[i * 3] = Math.round(A[i * t] * 2e3), y = Q[i * 3 + 1] = Math.round(A[i * t + 1] * 2e3), z = Q[i * 3 + 2] = Math.round(A[i * t + 2] * 2e3);
    let h = Math.imul(Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791), 2654435761), p = (h ^ h >>> 15) & taille - 1, j;
    while ((j = table[p]) >= 0 && !(Q[j * 3] === x && Q[j * 3 + 1] === y && Q[j * 3 + 2] === z)) p = p + 1 & taille - 1;
    if (j < 0) { table[p] = i; id[i] = m++; } else id[i] = id[j]; }
  return {id, m};
}
function lisserNormales(g) {   // nLisse : la même normale pour tous les coins au même endroit ; le trait et la limite de l'ombre en courbe
  if (g.attributes.nLisse) return; if (!g.attributes.normal) g.computeVertexNormals();
  const P = g.attributes.position, N = g.attributes.normal.array, n = P.count, {id, m} = coins(P), S = new Float64Array(m * 3), a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const j = id[i] * 3; S[j] += N[i * 3]; S[j + 1] += N[i * 3 + 1]; S[j + 2] += N[i * 3 + 2]; }
  for (let j = 0; j < m * 3; j += 3) { const l = Math.hypot(S[j], S[j + 1], S[j + 2]) || 1; S[j] /= l; S[j + 1] /= l; S[j + 2] /= l; }
  for (let i = 0; i < n; i++) { const j = id[i] * 3; a[i * 3] = S[j]; a[i * 3 + 1] = S[j + 1]; a[i * 3 + 2] = S[j + 2]; }
  g.setAttribute("nLisse", new THREE.BufferAttribute(a, 3));
}
/* la limite de l'ombre sur le dos : une courbe, pas une ligne brisée (26/12). La normale qui fait l'ombre est moyennée de proche en proche avec ses voisines, d'autant moins qu'elles
   regardent ailleurs : un bord reste vif. Ce qui est posé à plat sur le dos (les poches, un dossard) prend ensuite la normale du dos juste dessous : l'ombre y continue tout droit.
   Le trait, lui, a ses propres normales (tracer). Fait une fois, à l'habillage ; ni la tête, ni les bras, ni les jambes, déjà lisses */
function adoucir(o) {
  const {position: P, skinIndex: SI, skinWeight: SW, nLisse: NL} = o.geometry.attributes, J = o.geometry.index, U = o.geometry.userData; if (!J || !SI || U.doux) return; U.doux = true;
  const dos = o.skeleton.bones.map(b => /^(spine|clavicle|pelvis)/.test(b.name)), {id, m} = coins(P), n = P.count, N = NL.array, X = new Float32Array(m * 3), Y = new Float32Array(m * 3), Q = new Float32Array(m * 3), ok = new Uint8Array(m), A = [], B = [], W = [];
  const chef = Int32Array.from({length: m}, (_, j) => j), tete = j => { while (chef[j] !== j) j = chef[j] = chef[chef[j]]; return j; };
  for (let i = 0; i < n; i++) { const j = id[i]; for (let c = 0; c < 3; c++) { X[j * 3 + c] = N[i * 3 + c]; Q[j * 3 + c] = lire(P, i, c); } if (dos[lire(SI, i, lire(SW, i, 1) > lire(SW, i, 0) ? 1 : 0)]) ok[j] = 1; }
  for (let t = 0; t < J.count; t += 3) for (let e = 0; e < 3; e++) { const a = id[J.getX(t + e)], b = id[J.getX(t + (e + 1) % 3)]; if (a === b || !ok[a] && !ok[b]) continue; chef[tete(a)] = tete(b);
    const w = 2 * (X[a * 3] * X[b * 3] + X[a * 3 + 1] * X[b * 3 + 1] + X[a * 3 + 2] * X[b * 3 + 2]) - 1; if (w > 0) { A.push(a * 3); B.push(b * 3); W.push(w); } }
  for (let tour = 0; tour < 14; tour++) { Y.set(X); for (let k = 0; k < A.length; k++) { const a = A[k], b = B[k], w = W[k]; for (let c = 0; c < 3; c++) { Y[a + c] += w * X[b + c]; Y[b + c] += w * X[a + c]; } }
    for (let j = 0; j < m * 3; j += 3) if (ok[j / 3]) { const l = Math.hypot(Y[j], Y[j + 1], Y[j + 2]) || 1; X[j] = Y[j] / l; X[j + 1] = Y[j + 1] / l; X[j + 2] = Y[j + 2] / l; } }
  // la plus grande pièce est le dos ; les autres, posées dessus, cherchent son point le plus proche (à moins de 3 cm, et qui regarde du même côté)
  const taille = new Map(); for (let j = 0; j < m; j++) if (ok[j]) taille.set(tete(j), (taille.get(tete(j)) || 0) + 1); const grand = [...taille].reduce((a, b) => b[1] > a[1] ? b : a, [-1, 0])[0], cases = new Map(), PAS = .03, k3 = (x, y, z) => ((x + 512) * 1024 + y + 512) * 1024 + z + 512, q = (j, c) => Math.floor(Q[j * 3 + c] / PAS);
  for (let j = 0; j < m; j++) if (ok[j] && tete(j) === grand) { const k = k3(q(j, 0), q(j, 1), q(j, 2)); cases.has(k) ? cases.get(k).push(j) : cases.set(k, [j]); }
  for (let j = 0; j < m; j++) if (ok[j] && tete(j) !== grand) { let d0 = PAS * PAS, v = -1;
    for (let x = -1; x < 2; x++) for (let y = -1; y < 2; y++) for (let z = -1; z < 2; z++) for (const g of cases.get(k3(q(j, 0) + x, q(j, 1) + y, q(j, 2) + z)) || []) { const a = Q[j * 3] - Q[g * 3], b = Q[j * 3 + 1] - Q[g * 3 + 1], c = Q[j * 3 + 2] - Q[g * 3 + 2], d = a * a + b * b + c * c; if (d < d0) { d0 = d; v = g; } }
    if (v >= 0 && X[j * 3] * X[v * 3] + X[j * 3 + 1] * X[v * 3 + 1] + X[j * 3 + 2] * X[v * 3 + 2] > .6) for (let c = 0; c < 3; c++) X[j * 3 + c] = X[v * 3 + c]; }
  for (let i = 0; i < n; i++) if (ok[id[i]]) for (let c = 0; c < 3; c++) N[i * 3 + c] = X[id[i] * 3 + c];
}
const POIDS = new WeakMap();
function deuxPoids(a) { if (!a || a.itemSize !== 4) return false; if (!POIDS.has(a)) { let ok = true; for (let i = 0; i < a.count && ok; i++) ok = a.getZ(i) === 0 && a.getW(i) === 0; POIDS.set(a, ok); } return POIDS.get(a); }
const lire = (A, i, c) => A.array[i * A.itemSize + c];
/* deux coutures parallèles à moins d'un centimètre (le bas des poches et l'ourlet, deux poches voisines) n'en font qu'une, celle de la petite pièce, posée dessus : sinon elles se hachent l'une l'autre */
function uneSeule(P, cles, L) {
  const chef = new Map(), tetu = k => { while (chef.get(k) !== k) k = chef.get(k); return k; }, taille = new Map(), cases = new Map(), PAS = .04;
  for (const A of L) { for (const i of [A.ia, A.ib]) if (!chef.has(cles[i])) chef.set(cles[i], cles[i]); chef.set(tetu(cles[A.ia]), tetu(cles[A.ib])); }
  for (const A of L) { const a = new THREE.Vector3().fromBufferAttribute(P, A.ia), d = new THREE.Vector3().fromBufferAttribute(P, A.ib).sub(a); A.l = d.length() || 1e-6; A.a = a; A.d = d.divideScalar(A.l); A.m = a.clone().addScaledVector(d, A.l / 2); A.c = tetu(cles[A.ia]); taille.set(A.c, (taille.get(A.c) || 0) + A.l); }
  const v = new THREE.Vector3(), garde = [];
  for (const A of L.sort((x, y) => taille.get(x.c) - taille.get(y.c))) { const q = [A.m.x, A.m.y, A.m.z].map(c => Math.floor(c / PAS)); let seule = true;
    for (let i = -1; i < 2 && seule; i++) for (let j = -1; j < 2 && seule; j++) for (let k = -1; k < 2 && seule; k++) for (const B of cases.get(`${q[0] + i},${q[1] + j},${q[2] + k}`) || []) {
      if (B.c === A.c || Math.abs(B.d.dot(A.d)) < .85) continue; const s = clamp(v.copy(A.m).sub(B.a).dot(B.d), 0, B.l); if (v.addScaledVector(B.d, -s).length() < .01) { seule = false; break; } }
    if (seule) { garde.push(A); const k = q.join(); cases.has(k) ? cases.get(k).push(A) : cases.set(k, [A]); } }
  return garde;
}
/* les coutures : les arêtes entre deux couleurs du corps (le col, les manches, le cuissard, les gants), sauf sur la tête ; coupe = 1 : un bord caché sous une autre pièce, 2 : un petit dessin sans couture ; + 4 : à plat sur le tissu, sans trait d'encre (tracer) */
function coutures(o) {
  const g = o.geometry, {position: P, color: C, skinIndex: SI, skinWeight: SW, nLisse: N, flotte: FL, coupe: K} = g.attributes, I = g.index, n = P.count, sansFil = i => K ? K.getX(i) % 4 : 0; if (!C || !SI) return;
  const cles = coins(P).id, tete = new Set(); o.skeleton.bones.forEach((b, i) => { if (/head|neck|jaw|eye|tete|cou/i.test(b.name)) tete.add(i); });
  const nt = (I ? I.count : n) / 3, id = j => I ? I.getX(j) : j, aretes = new Map();
  for (let t = 0; t < nt; t++) for (let e = 0; e < 3; e++) { const ia = id(3 * t + e), ib = id(3 * t + (e + 1) % 3), a = cles[ia], b = cles[ib], k = a < b ? a * 1e6 + b : b * 1e6 + a;
    let A = aretes.get(k); if (!A) aretes.set(k, A = {ia, ib, t: []}); A.t.push(id(3 * t)); }
  const osPrincipal = i => { let m = 0, b = 0; for (let c = 0; c < 4; c++) { const w = lire(SW, i, c); if (w > m) { m = w; b = lire(SI, i, c); } } return b; };
  const ecartCouleur = (i, j) => Math.max(Math.abs(C.getX(i) - C.getX(j)), Math.abs(C.getY(i) - C.getY(j)), Math.abs(C.getZ(i) - C.getZ(j)));
  const garde = uneSeule(P, cles, [...aretes.values()].filter(A => (A.t.length === 1 ? !(sansFil(A.ia) && sansFil(A.ib)) : A.t.length === 2 && ecartCouleur(A.t[0], A.t[1]) > .12 && !(sansFil(A.ia) > 1 && sansFil(A.ib) > 1)) && !(tete.has(osPrincipal(A.ia)) && tete.has(osPrincipal(A.ib)))));
  if (!garde.length) return;
  const r = new THREE.BufferGeometry(), index = [], col = (nom, k, valeur) => { const D = new Float32Array(garde.length * 4 * k); garde.forEach((A, i) => { for (let q = 0; q < 4; q++) for (let c = 0; c < k; c++) D[(4 * i + q) * k + c] = valeur(q < 2 ? A.ia : A.ib, q < 2 ? A.ib : A.ia, c, q); }); r.setAttribute(nom, new THREE.BufferAttribute(D, k)); };
  col("position", 3, (i, j, c) => lire(P, i, c)); col("aAutre", 3, (i, j, c) => lire(P, j, c)); col("aCote", 1, (i, j, c, q) => (q % 2 ? 1 : -1) * (K && K.getX(i) >= 4 && K.getX(j) >= 4 ? 2 : 1)); col("aN", 3, (i, j, c) => lire(N, i, c)); col("aN2", 3, (i, j, c) => lire(N, j, c));
  col("skinIndex", 4, (i, j, c) => lire(SI, i, c)); col("skinWeight", 4, (i, j, c) => lire(SW, i, c)); col("aSkI2", 4, (i, j, c) => lire(SI, j, c)); col("aSkW2", 4, (i, j, c) => lire(SW, j, c));
  col("aFl", 1, i => FL ? FL.getX(i) : 0); col("aFl2", 1, (i, j) => FL ? FL.getX(j) : 0);
  garde.forEach((A, k) => { const v = 4 * k; index.push(v, v + 1, v + 2, v, v + 2, v + 3); }); r.setIndex(index);
  const deux = deuxPoids(r.attributes.skinWeight) && deuxPoids(r.attributes.aSkW2);
  accrocher(o, "couture", r, une("couture" + deux, () => matiereCouture(deux)));
}
/* un dessin de plus sur la même pièce, qui suit ses mouvements */
function accrocher(o, nom, g, m, ordre = o.renderOrder) {
  const c = o.isSkinnedMesh ? new THREE.SkinnedMesh(g, m) : new THREE.Mesh(g, m); if (o.isSkinnedMesh) { c.bind(o.skeleton, o.bindMatrix); c.bindMode = o.bindMode; }
  c.userData.trait = true; c.name = nom; c.frustumCulled = false; c.renderOrder = ordre; o.add(c); return c;
}
/* ce qui est cerné : le corps (sa forme simplifiée, sans ses couleurs), les pneus, le cadre et la fourche */
const cerne = o => !o.userData.voile && (o.isSkinnedMesh ? /^figurine/.test(o.name) : o.userData.tag === "pneu" || o.name === "piece_fort" && o.parent && /^(direction|velo)$/.test(o.parent.name));
// la même forme sans ce qui est à plat sur le tissu (figurine.js, PLAT) : son trait serait caché sous celui du tissu
function cernee(g) { const K = g.attributes.coupe; if (!K || !g.index) return g; const J = g.index.array, L = J.filter((v, i) => !(K.getX(J[i - i % 3]) >= 4)); if (L.length === J.length) return g;
  const r = new THREE.BufferGeometry(); for (const n in g.attributes) r.setAttribute(n, g.attributes[n]); r.setIndex(new THREE.BufferAttribute(L, 1)); return r; }
function tracer(groupe) {
  const L = []; groupe.traverse(o => { if (o.isMesh && o.geometry && !o.userData.trait && cerne(o)) L.push(o); });
  for (const o of L) {
    if (!o.isSkinnedMesh) { const g = o.geometry.userData.contour || o.geometry; lisserNormales(g); accrocher(o, "trait", g, une("trait-piece", () => matiereTrait("piece"))); continue; }
    const droit = o.skeleton.bones.map(b => /^(spine|pelvis|calf)/.test(b.name) ? .056 : 0), tete = o.skeleton.bones.findIndex(b => b.name === "head"), doigt = o.skeleton.bones.map(b => /_0[123]_[lr]$/.test(b.name)), g = Figurine.alleger(cernee(o.geometry), .036, true, i => droit[i], i => i === tete ? .029 / (o.geometry.userData.fin || 1) : doigt[i] ? .05 : .036), deux = deuxPoids(g.attributes.skinWeight), fl = g.attributes.flotte;
    const vole = !!fl && fl.array.some(v => Math.abs(v) > .31), genre = (deux ? "2" : "") + (vole ? "-vole" : "");
    for (const n in g.attributes) if (!(vole ? /^(position|skin|flotte)/ : /^(position|skin)/).test(n)) g.deleteAttribute(n); lisserNormales(g);
    accrocher(o, "trait", g, une("trait" + genre, () => matiereTrait("corps", deux, false, vole))); accrocher(o, "lisere", g, une("lisere" + genre, () => matiereTrait("corps", deux, true, vole)), ORDRE.lisse + 3);
  }
}
/* les coins en double (mêmes valeurs dans tous ces attributs, au centième de millimètre et au dixième de degré près) ne sont gardés qu'une fois */
const SERRES = new WeakMap();
function resserrer(g, noms) {
  let R = SERRES.get(g); if (!R) SERRES.set(g, R = new Map()); const cle = noms.join(); if (R.has(cle)) return R.get(cle); R.set(cle, g);
  const A = noms.map(n => g.attributes[n]), n = g.attributes.position.count; if (n < 6 || !A.every(a => a && !a.isInterleavedBufferAttribute && a.array.length === n * a.itemSize)) return g;
  const fin = {position: 1e5, normal: 512, nLisse: 512}, B = A.map((a, k) => { const f = fin[noms[k]], S = a.array, D = new Float32Array(S.length); if (f) for (let i = 0; i < S.length; i++) D[i] = Math.round(S[i] * f) + 0; else D.set(S); return new Uint32Array(D.buffer); }), T = A.map(a => a.itemSize);
  let taille = 1024; while (taille < n * 2) taille *= 2; const table = new Int32Array(taille).fill(-1), garde = [], ind = new Uint32Array(n);
  const pareil = (i, r) => { for (let a = 0; a < B.length; a++) for (let c = 0; c < T[a]; c++) if (B[a][r * T[a] + c] !== B[a][i * T[a] + c]) return false; return true; };
  for (let i = 0; i < n; i++) { let h = 2166136261; for (let a = 0; a < B.length; a++) for (let c = 0; c < T[a]; c++) h = Math.imul(h ^ B[a][i * T[a] + c], 16777619);
    let p = (h ^ h >>> 16) & taille - 1; while (table[p] >= 0 && !pareil(i, garde[table[p]])) p = p + 1 & taille - 1;
    if (table[p] < 0) { table[p] = garde.length; garde.push(i); } ind[i] = table[p]; }
  const m = garde.length; if (m > n * .9) return g;
  const h = new THREE.BufferGeometry(), J = g.index ? Uint32Array.from(g.index.array, v => ind[v]) : ind;
  noms.forEach((nom, k) => { const t = T[k], S = A[k].array, D = new S.constructor(m * t); garde.forEach((i, j) => { for (let c = 0; c < t; c++) D[j * t + c] = S[i * t + c]; }); h.setAttribute(nom, new THREE.BufferAttribute(D, t, A[k].normalized)); });
  h.setIndex(new THREE.BufferAttribute(m < 65536 ? new Uint16Array(J) : J, 1)); if (g.boundingSphere) h.boundingSphere = g.boundingSphere.clone(); R.set(cle, h); return h;
}

/* Les matières du corps sont partagées. Le même programme prend le bain de son propriétaire au dessin. */
function bainDuCoureur(o, e) {
  const avant = o.onBeforeRender;
  o.onBeforeRender = function (r, s, c, g, m, groupe) {
    avant.call(this, r, s, c, g, m, groupe);
    if (m.uniforms && m.uniforms.uBain) { m.uniforms.uBain = e.bain || BAIN; m.uniformsNeedUpdate = true; }
  };
}
function eclairerCoureur(e) {
  const L = []; e.groupe.traverse(o => { if (o.isMesh && o.geometry && !o.userData.trait) L.push(o); });
  for (const o of L) { lisserNormales(o.geometry);
    if (!o.isSkinnedMesh) o.material = o.userData.voile ? une("voile", matiereVoile) : rigide();
    else if (/^figurine/.test(o.name)) { adoucir(o); const deux = deuxPoids(o.geometry.attributes.skinWeight); o.material = une("corps" + deux, () => matiereCorps("corps", deux)); } }
  if (PEINT) for (const o of L) if (!o.isSkinnedMesh && cerne(o)) o.userData.cerne = true;
  if (PEINT) { for (const o of L) if (o.isSkinnedMesh) { avecFormes(o, () => o.skeleton); if (FRANGE && /^figurine(?!_loin)/.test(o.name)) o.userData.frange = true; } }   // ni trait ni coutures d'encre : la lumière dit les formes
  else { for (const o of L) if (o.isSkinnedMesh) coutures(o); tracer(e.groupe); }
  e.groupe.traverse(o => { if (!o.isMesh || !o.geometry) return; const A = o.geometry.attributes;   // après les traits et les coutures, qui partent des formes d'origine
    if (o.name === "trait" && !o.isSkinnedMesh) o.geometry = resserrer(o.geometry, ["position", "nLisse"]);
    else if (/^figurine(?!_loin)/.test(o.name)) o.geometry = resserrer(o.geometry, ["position", "color", "skinIndex", "skinWeight", "nLisse"].concat(A.flotte ? ["flotte"] : [], PEINT && A.aTissu ? ["aTissu"] : []));
    else if (o.material === rigide() && o.name !== "chaine") o.geometry = resserrer(o.geometry, ["position", "normal", "color", "motif"]); });   // la chaîne bouge ses coins elle-même
  if (PEINT) for (const o of L) if (o.userData.frange) { const deux = deuxPoids(o.geometry.attributes.skinWeight); accrocher(o, "frange", o.geometry, une("frange" + deux, () => matiereFrange("corps", deux)), ORDRE.lisse + 3); }
  if (PEINT) e.groupe.traverse(o => { if (o.isMesh && o.material.uniforms?.uBain) bainDuCoureur(o, e); });
}

/* ---- le vélo en trois ordres de dessin : sa matière, son trait, le liseré ----
   Chaque pièce (roues, pédales, guidon, cadre…) reste dans l'arbre du cycliste, qui la tourne et la cache, mais ne se dessine plus elle-même : ses
   triangles sont dans un maillage commun, où chaque coin sait de quelle pièce il est. */
/* NULLE : une pièce cachée tient en un point, 10 km sous terre. Jamais en (0, 0, 0, 0) : chaque carte graphique en fait ce qu'elle veut, et un triangle noir pouvait clignoter sur le vélo */
const VELOS = [], NULLE = new THREE.Matrix4().set(0, 0, 0, 0, 0, 0, 0, -9999, 0, 0, 0, 0, 0, 0, 0, 1), INVISIBLE = new THREE.MeshBasicMaterial({visible: false});
function fondre(L, noms) {
  const G = L.map(o => o.geometry), n = G.reduce((s, g) => s + g.attributes.position.count, 0), g = new THREE.BufferGeometry(), os = new Float32Array(n), I = []; let d = 0;
  for (const a of noms) { const t = G[0].attributes[a].itemSize, D = new Float32Array(n * t); let o = 0; for (const h of G) { const m = h.attributes.position.count * t; D.set(h.attributes[a].array.subarray(0, m), o); o += m; } g.setAttribute(a, new THREE.BufferAttribute(D, t)); }
  G.forEach((h, k) => { const m = h.attributes.position.count, J = h.index; os.fill(k, d, d + m); for (let i = 0; i < (J ? J.count : m); i++) I.push(d + (J ? J.getX(i) : i)); d += m; });
  g.setAttribute("aOs", new THREE.BufferAttribute(os, 1)); g.setIndex(I); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5); for (const o of L) o.material = INVISIBLE; return g;
}
function veloEnUn(e, actuel) {
  const pieces = [], traits = [], dessins = []; e.groupe.traverse(o => { if (o.isMesh && !o.isSkinnedMesh) { if (o.name === "trait") traits.push(o); else if (o.material === rigide() && o.name !== "chaine") pieces.push(o); } });
  const lot = (L, noms, matieres) => { const g = fondre(L, noms), places = new Float32Array(L.length * 16);   // une seule suite de nombres pour tous les dessins : three.js l'envoie telle quelle, sans la recopier
    for (const [m, ordre] of matieres) { m.uniforms.uPlaces = {value: places}; if (e.bain && m.uniforms.uBain) m.uniforms.uBain = e.bain; const M = new THREE.Mesh(g, m); M.name = "velo"; M.renderOrder = ordre; M.frustumCulled = false; M.matrixAutoUpdate = false; if (PEINT) avecFormes(M, () => e.figurine && e.figurine.skeleton); scene.add(M); dessins.push(M); } return {L, places}; };
  const lots = [lot(pieces, ["position", "normal", "color", "motif"], [[matiereCorps(pieces.length), ORDRE.cycliste]])]; const cernes = PEINT && FRANGE ? pieces.filter(o => o.userData.cerne) : []; if (cernes.length) lots.push(lot(cernes, ["position", "normal", "color"], [[matiereFrange(cernes.length), ORDRE.lisse + 3]])); if (traits.length) lots.push(lot(traits, ["position", "nLisse"], [[matiereTrait(traits.length), ORDRE.cycliste], [matiereTrait(traits.length, false, true), ORDRE.lisse + 3]]));
  VELOS.push({e, actuel, lots, dessins});
}
function majVelos() {   // à chaque image, les pièces étant à leur place
  for (let k = VELOS.length - 1; k >= 0; k--) { const V = VELOS[k], G = V.e.groupe;
    if (!V.actuel()) { for (const M of V.dessins) { scene.remove(M); M.geometry.dispose(); M.material.dispose(); } VELOS.splice(k, 1); continue; }   // le vestiaire a refait cet équipage
    let vu = true; for (let p = G; p && vu; p = p.parent) vu = p.visible; for (const M of V.dessins) M.visible = vu;
    if (vu) for (const l of V.lots) l.L.forEach((o, i) => { let ok = true; for (let p = o; p !== G && ok; p = p.parent) ok = p.visible; l.places.set((ok ? o.matrixWorld : NULLE).elements, i * 16); }); }
}
