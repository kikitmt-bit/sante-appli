/* ============ l'île grecque : sa lumière, sa mer, sa roche, ses maisons blanches ============
   Lu par la page de l'île seulement (niveau-grece/circuit.json, « modules »). La lumière est calculée par l'atelier (atelier/grece_lumiere.py) : le soleil, les ombres, la clarté que
   les murs blancs se renvoient. Ici, une image ou deux par point, jamais plus de quatre pour la mer. L'air est très clair : on voit tout le chemin déjà fait, à deux kilomètres. */
/* le coucher de soleil et la nuit (niveau-grece-soir/, niveau-grece-nuit/, faits par « python atelier/grece.py --soir », « --nuit ») : la même page, une autre lumière ; ici, ce qui se calcule en roulant : l'air, la mer, le disque du soleil ou de la lune,
   la lueur des lanternes, ce que le cycliste reçoit */
const SOIR = !!MORCEAUX.soir, NUIT = !!MORCEAUX.nuit, selon = (jour, soir, nuit = soir) => NUIT ? nuit : SOIR ? soir : jour;
if (SOIR || NUIT) { const A = AMBIANCES.jour; Object.assign(A, selon({}, {eclat: false, astre: {haut: 9, rayon: 2.5}, bain: [1.1, .86, .72], traits: [1, .88, .74]}, {eclat: false, astre: {haut: 17, rayon: 1.9}, bain: [.47, .56, .80], traits: [.5, .58, .78], etoiles: "nuit-etoiles.bin", lampe: true}));
  const az = 212 * Math.PI / 180, h = A.astre.haut * Math.PI / 180; SOLEIL.set(Math.cos(h) * Math.cos(az), Math.sin(h), -Math.cos(h) * Math.sin(az)); }
AMBIANCES.jour.glsl = `
  const vec3 SOLEIL = ${glsl(SOLEIL)}, BRUME = ${selon("vec3(.80, .885, .935), LUEUR = vec3(1., .93, .80), AIR = vec3(.665, .785, .885)", "vec3(.90, .72, .70), LUEUR = vec3(1., .78, .50), AIR = vec3(.785, .640, .700)", "vec3(.150, .225, .400), LUEUR = vec3(.27, .35, .52), AIR = vec3(.112, .170, .310)")}; const float B0 = 900., B1 = 9000.;
  vec3 brumeVers(vec3 d) { return mix(BRUME, LUEUR, min(pow(max(dot(normalize(d), SOLEIL), 0.), 5.) * .6, 1.)); }
  vec3 reglage(vec3 c) { float l = dot(c, vec3(.2126, .7152, .0722)); c = mix(vec3(l), c, 1.15); c = c * vec3(1.05, 1., .96) + vec3(0., .01, .04) * (1. - c);
    return c + vec3(-.03, 0., .055) * (1. - smoothstep(0., .55, l)) + vec3(.05, .02, -.03) * smoothstep(.45, 1., l); }
  const vec3 LUNE = vec3(.97, 1., 1.06); vec3 lune(vec3 c, float k) { return ${NUIT ? "mix(vec3(dot(c, vec3(.2126, .7152, .0722))), c, k) * LUNE" : "c"}; }   // sous la lune, l'œil voit moins les couleurs, et tout tire vers le bleu : la terre, les enduits ; la lumière des lanternes garde la sienne
  float voile(float d) { return .60 * (1. - exp(-max(d - 20., 0.) * .00062)); }   // ce que l'air cache : 5 % à 150 m, un quart à un kilomètre
  const vec3 FA = AIR, FB = AIR, FC = AIR, VO = AIR;
  vec3 matSol(vec3 c) { return c; }
  vec3 mont(vec3 c, float y) { return c; }
  vec3 etalonner(vec3 c) { return reglage(c); }
  vec3 air(vec3 c, float d) { return c; }
  vec3 auLoin(vec3 c, float d) { return mix(c, AIR, voile(d)); }
  ${NUIT ? "uniform highp mat4 uPhare; float phare(vec3 w) { vec4 p = uPhare * vec4(w, 1.); vec2 q = p.xy / max(p.w, .01); float f = max(0., 1. - p.w / 62.); return (1. - smoothstep(.45, 1.05, length(q * vec2(1., .8)))) * step(.3, p.w) * f * f; }" : "float phare(vec3 w) { return 0.; }"}
  vec3 fini(vec3 c, float d, vec3 w) { return mix(c, AIR, voile(d))${NUIT ? " + c * vec3(.80, .70, .50) * phare(w)" : ""}; }   // l'atelier donne ses couleurs finies : ici, l'air seulement ; la nuit, mon phare
  vec3 bati(vec3 c, float d, vec3 w) { return mix(c, AIR, voile(d)); }   // ce qui est bâti : mon phare n'éclaire que le sol, les plantes et les autres (aucun mur ne le reçoit : les portes et les bords des murs non plus)
  vec3 finiPoint(vec3 c, float d, float p) { return mix(c, AIR, voile(d))${NUIT ? " + c * vec3(.80, .70, .50) * p" : ""}; }
  float voileA(float d) { return voile(d); }
  vec3 perso(vec3 c, vec3 d, float z) { return c; }
  void teinterSol(vec3 s, float d, float herbe, inout vec3 clair, inout vec3 ombre, inout vec3 voil) { float b = voile(d); clair = ombre = s * 1.9921875 * (1. - b); voil = AIR * b; }   // les ombres sont déjà dans l'image peinte
  void teinterLoin(float d, inout vec3 clair, inout vec3 voil) {}`;
camera.far = 3600; camera.updateProjectionMatrix();

delete MATIERES.eau; delete IMAGES.eau;   // la rivière d'un autre circuit
const GRECE = {cote: RELIEF.n - 1, pays: {value: null}, falaise: {value: null}, dalles: {value: null}, quai: {value: null}, clarte: {value: null}, rides: {value: null}, rive: {value: null}, temps: {get value() { return T % 6000; }},
  cadre: {value: new THREE.Vector4(-1000, -1100, 4096, 1700)}};   // cadre : le coin et la taille du pays, pour les deux images qui le couvrent en entier
IMAGES.pays = [GRECE.pays, {ani: 2}]; IMAGES.falaise = [GRECE.falaise, {repete: true, ani: 4}]; IMAGES.dalles = [GRECE.dalles, {rg: true, repete: true, ani: 4}]; IMAGES.quai = [GRECE.quai, {rg: true, repete: true, ani: 4}];
IMAGES.grain[1] = {repete: true, ani: 4}; IMAGES.clarte = [GRECE.clarte, {loin: false}]; IMAGES.rides = [GRECE.rides, {repete: true, ani: 2}]; IMAGES.rive = [GRECE.rive, {loin: false}];

/* ---- le sol ---- sol : l'image peinte (la lumière, les nuances) et, de près, le grain du goudron ou le dessin de la terre (atelier/grece_terre.py) : des cailloux partout, des brins d'herbe là où la quatrième couche de l'image peinte dit qu'il y en a
   (0 : l'herbe dorée, un demi : la terre nue, 1 : la roche) ; dalles, quai : les pierres et leurs joints (rouge : le ton ; vert : du bleuté au doré) ; pays : hors de la fenêtre peinte, l'île entière à deux mètres par point.
   roche : là où c'est raide, les couches de la falaise, d'après la hauteur, lues le long de x + z ou de x - z (vSens fond l'un dans l'autre) ; la lumière y est aux coins des triangles, et la quatrième couche dit où elle commence ; cette image (2 048 points de côté) n'y est jamais lue de plus loin que deux mètres : une facette vue par la tranche y prenait le ton moyen du pays, des pointillés de sable sur la falaise. De près, le dessin fin de la pierre éclaircit moins une couche déjà claire (min) : elle devenait blanche, un trait au bord de la falaise. crete : la même nappe un pixel plus haut, à moitié transparente : le bord des collines est lisse */
const terre = ({loin = false, detail = "", roche = false, crete = false}) => {
  const grain = !loin && !detail, dessin = "vec3 g3 = texture2D(uDetail, vSol.zw).rgb; c *= 1. + mix(g3.r - .5, (g3.g - .5) * clamp(g3.b * 5. - q.a * 8., 0., 1.), vGrain.a) * vGrain.rgb;";
  const vs = `${LUMIERE} uniform vec2 uOrigine, uDemi, uForce; uniform highp vec4 uCadre; attribute vec4 aSoleil; ${roche ? "attribute vec4 aRoche; attribute vec2 aCouche; varying vec4 vRoche; varying highp vec3 vCouche; varying float vSens;" : ""}
    varying vec3 vClair, vVoile; ${loin ? "varying highp vec2 vSol;" : "varying highp vec4 vSol; varying float vPres;"} ${grain ? "varying vec4 vGrain;" : ""}
    void main() { vec4 mv = viewMatrix * vec4(position, 1.); float d = -mv.z, b = voile(d); gl_Position = projectionMatrix * mv; vVoile = AIR * b;
      ${loin ? `vClair = ${NUIT ? "lune(vec3(.714, .627, .478), .5) / vec3(.714, .627, .478)" : "vec3(1.)"} * (1. - b); vSol = (position.xz - uCadre.xy) / uCadre.zw;` : `vClair = ${NUIT && !detail ? "lune(aSoleil.rgb, .5)" : "reglage(aSoleil.rgb)"} * 1.9921875 * (1. - b); vPres = clamp(1.7 - .04 * d, 0., 1.); vSol = vec4((position.xz - uOrigine) / ${GRECE.cote}., position.xz * ${detail ? ".2" : "mix(.135135, .27, step(.25, aSoleil.a))"});`}
      ${grain ? "float nu = 1. - step(.25, aSoleil.a); vGrain = vec4(mix(vec3(uForce.x * vPres), " + selon("vec3(1.5, 1.4, .95)", "vec3(1.1, 1.05, .8)") + " * uForce.y * clamp(1.6 - .024 * d, 0., 1.), nu), nu);" : ""}
      ${roche ? "vRoche = vec4(aRoche.rgb * 1.3 * (1. - b), aRoche.a); vCouche = vec3((position.x + position.z) / 256., (position.x - position.z) / 256., aCouche.y); vSens = aCouche.x;" : ""}
      ${crete ? "gl_Position.y += gl_Position.w / uDemi.y; float r = gl_Position.w * 1.01 + .1; gl_Position.z = (projectionMatrix[3].z / r - projectionMatrix[2].z) * gl_Position.w;" : ""} }`;
  const fs = `precision mediump float; varying vec3 vClair, vVoile; ${loin ? "varying highp vec2 vSol; uniform sampler2D uPays;" : "varying highp vec4 vSol; varying float vPres; uniform sampler2D uChemins, uDetail;"} ${grain ? "varying vec4 vGrain;" : ""}
    ${roche ? "varying vec4 vRoche; varying highp vec3 vCouche; varying float vSens; uniform sampler2D uFalaise;" : ""}
    void main() { ${loin ? "vec3 c = texture2D(uPays, vSol).rgb * vClair;" : `vec4 q = texture2D(uChemins, vSol.xy${roche ? ", 2. - log2(clamp((fwidth(vSol.x) + fwidth(vSol.y)) * 2048., 4., 4096.))" : ""}); vec3 c = q.rgb * vClair;`}
      ${loin ? "" : detail ? "vec2 g = texture2D(uDetail, vSol.zw).rg; c *= (.74 + .52 * g.r) * mix(vec3(.95, 1., 1.07), vec3(1.05, 1., .93), g.g);" : dessin}
      ${!roche ? "" : loin ? "c = mix(c, mix(texture2D(uFalaise, vCouche.xz).rgb, texture2D(uFalaise, vCouche.yz).rgb, vSens) * vRoche.rgb, smoothstep(.3, .7, vRoche.a));" : `float g = (mix(texture2D(uFalaise, vCouche.xz * vec2(7., 5.) + .37).g, texture2D(uFalaise, vCouche.yz * vec2(7., 5.) + .37).g, vSens) - .36) * vPres, w = .20 - .13 * min(vPres, 1.); vec3 r = mix(texture2D(uFalaise, vCouche.xz).rgb, texture2D(uFalaise, vCouche.yz).rgb, vSens);
      c = mix(c, r * vRoche.rgb * (1. + 1.1 * min(g, .9 * (.85 - r.g))), smoothstep(.5 - w, .5 + w, q.a * 2. - 1. + g * .9));`}
      gl_FragColor = vec4(c + vVoile, ${crete ? ".5" : "1."}); }`;
  const o = {vertexShader: vs, fragmentShader: fs, uniforms: {uOrigine: SOL.origine, uDemi: IMAGE.demi, uCadre: GRECE.cadre, uPays: GRECE.pays, uChemins: SOL.chemins, uDetail: detail ? GRECE[detail] : SOL.grain, uForce: SOL.force, uFalaise: GRECE.falaise}};
  return crete ? lisere(Object.assign(o, {side: THREE.FrontSide})) : matiere(Object.assign(o, {side: deux}));
};
Object.assign(MATIERES, {sol: terre({}), dalles: terre({detail: "dalles"}), quai: terre({detail: "quai"}), roche: terre({roche: true}), pays: terre({loin: true}), paysRoche: terre({loin: true, roche: true}),
  creteSol: terre({crete: true}), creteRoche: terre({roche: true, crete: true}), cretePays: terre({loin: true, crete: true}), cretePaysRoche: terre({loin: true, roche: true, crete: true})});

/* ---- les murs blancs ---- la couleur de l'enduit aux coins, et une image de la lumière reçue (clarte.webp), huit points par mètre : ombres portées douces, coins, reflets d'un mur sur l'autre.
   aTon.w : l'ordre de deux murs qui se touchent (ranger, atelier/grece_formes.py) : la profondeur de celui de derrière recule ; un cran : 0,3 millimètre de près, deux pas de la carte graphique au loin */
MATIERES.blanc = matiere({side: THREE.FrontSide, uniforms: {uClarte: GRECE.clarte}, vertexShader: `${LUMIERE} attribute vec4 aTon; varying vec3 vC, vV; varying highp vec2 vU;
    void main() { vec4 q = viewMatrix * vec4(position, 1.); float b = voile(-q.z); vC = lune(aTon.rgb, .74) * 1.3333 * (1. - b); vV = AIR * b; vU = uv; gl_Position = projectionMatrix * q; gl_Position.z += aTon.w * 255. * max(.0003 / max(-q.z, .5), -q.z * 2.5e-7); }`,
  fragmentShader: "precision mediump float; uniform sampler2D uClarte; varying vec3 vC, vV; varying highp vec2 vU; void main() { gl_FragColor = vec4(texture2D(uClarte, vU).rgb * vC + vV, 1.); }"});

/* le bord des murs : comme lisseAretes, mais jusqu'à quatre cents mètres ; du blanc sur la mer bleue fait des marches d'escalier de très loin. aM.w : le bord d'une face seule, qui ne se voit pas de dos */
MATIERES.lisseBlanc = lisere({uniforms: {uDemi: IMAGE.demi}, vertexShader: MATIERES.lisseAretes.vertexShader.replace("(80. - length(v)) * .06", "(430. - length(v)) * .02").replace("f * j > 0. ||", "f * j > 0. || (aM.w > 0. && f < 0.) ||"), fragmentShader: MATIERES.lisseAretes.fragmentShader});

/* ---- les barques ---- elles se balancent à peine ; aFlot : le milieu de la barque et l'angle de sa quille (plus de 9 : ce qui ne bouge pas). Leur reflet : la même forme, retournée sous l'eau, mangée par les rides */
const FLOT = `attribute vec3 aFlot; uniform highp float uTemps;
    vec3 flotter(vec3 p) { if (aFlot.z > 9.) return p; highp float f = aFlot.x * .37 + aFlot.y * .61; float roule = .030 * sin(uTemps * 1.15 + f) + .012 * sin(uTemps * 1.9 + f * 2.), tangue = .010 * sin(uTemps * .83 + f * 1.3);
      vec2 k = vec2(cos(aFlot.z), sin(aFlot.z)), t = vec2(-k.y, k.x), e = p.xz - aFlot.xy; p.xz -= t * (p.y * roule); p.y = max(p.y + .030 * sin(uTemps * .95 + f * 1.7) + dot(e, t) * roule + dot(e, k) * tangue, 0.); return p; }`;
MATIERES.barques = matiere({side: deux, uniforms: {uTemps: GRECE.temps}, vertexShader: `${LUMIERE} attribute vec4 pigment; varying vec3 vC; ${FLOT} void main() { vec3 p = flotter(position); vec4 q = viewMatrix * vec4(p, 1.); vC = fini(pigment.rgb, -q.z, p); gl_Position = projectionMatrix * q; }`,
  fragmentShader: "precision mediump float; varying vec3 vC; void main() { gl_FragColor = vec4(vC, 1.); }"});
MATIERES.reflet = matiere({side: deux, uniforms: {uTemps: GRECE.temps, uRides: GRECE.rides}, vertexShader: `${LUMIERE} attribute vec4 pigment; varying vec3 vC; varying highp vec3 vR; ${FLOT}
    void main() { vec3 p = flotter(vec3(position.x, -position.y, position.z)); p.y = -p.y; vec4 q = viewMatrix * vec4(p, 1.); vC = mix(fini(pigment.rgb, -q.z, p), ${selon("vec3(.12, .42, .56)", "vec3(.30, .27, .42)", "vec3(.050, .085, .180)")}, .46); vR = p; gl_Position = projectionMatrix * q; }`,
  fragmentShader: `precision mediump float; uniform sampler2D uRides; uniform highp float uTemps; varying vec3 vC; varying highp vec3 vR;
    void main() { highp vec3 c = cameraPosition; highp float k = c.y / max(c.y - vR.y, .01); highp vec2 w = c.xz + (vR.xz - c.xz) * k; float a = texture2D(uRides, w.yx * .101 + vec2(-uTemps * .014, uTemps * .010)).g, b = texture2D(uRides, w * .043 + vec2(uTemps * .0085, uTemps * .005)).r;
      if (a + b < .72 + min(-vR.y, 9.) * .065) discard; gl_FragColor = vec4(vC, 1.); }`});
MATIERES.lisseBarque = lisere({uniforms: {uDemi: IMAGE.demi, uTemps: GRECE.temps}, vertexShader: MATIERES.lisseAretes.vertexShader.replace(/\bposition\b/g, "pA").replace("vec4(aB, 1.)", "vec4(pB, 1.)").replace("void main() {", `${FLOT} void main() { vec3 pA = flotter(position), pB = flotter(aB);`).replace("(80. - length(v)) * .06", "(130. - length(v)) * .05"), fragmentShader: MATIERES.lisseAretes.fragmentShader});

/* ---- la lueur des lanternes ---- (atelier/grece_lanternes.py, « halos ») une tache de lumière tournée vers nous, posée devant le mur ; de loin il n'en reste qu'un point doré : jamais moins de deux points de large. aHalo : le coin, la taille en mètres */
if (SOIR || NUIT) MATIERES.halos = matiere({transparent: true, depthWrite: false, side: deux, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, uniforms: {uDemi: IMAGE.demi}, vertexShader: `${LUMIERE} attribute vec3 aHalo; uniform vec2 uDemi; varying vec2 vU; varying vec2 vF;
    void main() { vec4 q = viewMatrix * vec4(position, 1.); float d = max(-q.z, .3), t = max(aHalo.z, 3.2 * d / (projectionMatrix[1][1] * uDemi.y)), k = aHalo.z / t; vF = vec2(${selon(".30", ".30", ".46")} * k, .85 * smoothstep(35., 130., d) * max(k, .5)) * (1. - voile(d)) * smoothstep(.6, 2.2, d); vU = aHalo.xy;
      q.xy += aHalo.xy * t; gl_Position = projectionMatrix * q; float z = -max(d - .6, .25); gl_Position.z = (projectionMatrix[2].z * z + projectionMatrix[3].z) / -z * gl_Position.w; }`,
  fragmentShader: "precision mediump float; varying vec2 vU, vF; void main() { float r = max(0., 1. - dot(vU, vU)), h = r * r; gl_FragColor = vec4(vec3(1., .66, .30) * (h * vF.x) + vec3(1., .82, .50) * (h * h * h * vF.y), 1.); }"});

/* ---- ce que le vent fait bouger ---- les ailes des moulins : un tour en vingt et une secondes. aMoyeu : le milieu de la roue, aAxe : son axe et son angle de départ, aFil : de combien un coin s'écarte du milieu de sa perche, et sa demi-épaisseur ;
   de loin, une perche garde un peu plus d'un point de large. La lumière se calcule à chaque image, comme l'atelier la calcule (grece_lumiere.py, « ton ») : une voile s'éclaire et s'éteint en tournant */
const ROUE = `attribute vec3 aMoyeu; attribute vec4 aAxe; uniform highp float uTemps;
    vec3 tourner(vec3 d) { highp float a = uTemps * .29321531 + aAxe.w; return d * cos(a) + cross(aAxe.xyz, d) * sin(a) + aAxe.xyz * (dot(aAxe.xyz, d) * (1. - cos(a))); }
    vec3 eclairer(vec3 c, vec3 n) { vec3 e = ${selon("vec3(1.34, 1.08, .72) * max(dot(n, SOLEIL), 0.) + mix(vec3(.46, .41, .36), vec3(.24, .37, .64), .5 + .5 * n.y)", "vec3(1.42, .52, .10) * max(dot(n, SOLEIL), 0.) + mix(vec3(.40, .27, .24), vec3(.24, .22, .38), .5 + .5 * n.y)", "vec3(.115, .175, .360) * max(dot(n, SOLEIL), 0.) + mix(vec3(.022, .036, .100), vec3(.026, .046, .145), .5 + .5 * n.y)")}; return min(c * pow(1. - exp(-1.35 * e), vec3(.4545)) * 1.105, 1.); }`;
MATIERES.ailes = matiere({side: THREE.FrontSide, uniforms: {uDemi: IMAGE.demi, uTemps: GRECE.temps}, vertexShader: `${LUMIERE} attribute vec4 pigment, aN, aFil; uniform vec2 uDemi; varying vec3 vC; ${ROUE}
    void main() { float k = aFil.w > 0. ? max(.62 * distance(aMoyeu, cameraPosition) / (projectionMatrix[1][1] * uDemi.y * aFil.w), 1.) - 1. : 0.; vec3 p = aMoyeu + tourner(position - aMoyeu + aFil.xyz * k); vec4 q = viewMatrix * vec4(p, 1.);
      vC = fini(eclairer(pigment.rgb, tourner(aN.xyz)), -q.z, p); gl_Position = projectionMatrix * q; }`, fragmentShader: "precision mediump float; varying vec3 vC; void main() { gl_FragColor = vec4(vC, 1.); }"});
MATIERES.lisseRoue = lisere({uniforms: {uDemi: IMAGE.demi, uTemps: GRECE.temps}, vertexShader: MATIERES.lisseAretes.vertexShader.replace(/\bposition\b/g, "pA").replace("vec4(aB, 1.)", "vec4(pB, 1.)").replace("aN.xyz", "nA").replace("aM.xyz", "nB").replace("aO.xyz", "oA")
  .replace("vC = f > 0. ? aC.rgb : aD.rgb;", "vC = f > 0. ? eclairer(aC.rgb, nA) : eclairer(aD.rgb, nB);").replace("void main() {", `${ROUE} void main() { vec3 pA = aMoyeu + tourner(position - aMoyeu), pB = aMoyeu + tourner(aB - aMoyeu), nA = tourner(aN.xyz), nB = tourner(aM.xyz), oA = tourner(aO.xyz);`), fragmentShader: MATIERES.lisseAretes.fragmentShader});
/* les drapeaux : la toile ondule, de plus en plus loin du mât ; aVent : sa direction, la distance au mât, sa longueur */
{ const D = facade(false); D.vertexShader = D.vertexShader.replace(/\bposition\b/g, "p").replace(/fini\((ton[ABC]),/g, "fini($1 * l,").replace("void main() {", `attribute vec4 aVent; uniform highp float uTemps;
    void main() { highp float f = aVent.z * 5. - uTemps * 3.200236; float a = aVent.z / aVent.w, l = 1. + .13 * a * cos(f); vec3 p = position + vec3(-aVent.y, 0., aVent.x) * (.15 * a * sin(f) + .10 * a * a * sin(uTemps * .7)) + vec3(0., .03 * a * sin(f * .7 + 1.), 0.);`);
  MATIERES.drapeau = matiere(Object.assign(D, {side: deux, uniforms: Object.assign({uTemps: GRECE.temps}, FACADES)})); }
/* la brise dans les plantes, comme au Japon (japon.js) : l'herbe penche de la pointe, un bouquet tourne à peine sur lui-même ; rien au-delà de 55 m, le mouvement y serait plus fin qu'un point.
   L'île a sa brise à elle : on part des textes d'origine (feuilles_vs, matieres.js), et le vent du monde vivant (vie/ciels.js), qui ne souffle pas ici, est ôté des touffes */
{ const SOUFFLE = `uniform highp float uTemps; vec2 vent(vec3 p, float d) { highp float a = p.x * .062 + p.z * .047 + uTemps * .95, b = p.x * .31 - p.z * .27 + uTemps * 2.3; float f = clamp(1.6 - d * .029, 0., 1.); return vec2(.55 + .45 * sin(a), sin(b + sin(a) * 1.4)) * f; } `;
  const bouquet = feuilles_vs.replace("void main() {", SOUFFLE + "void main() {").replace("q.x += offset.x;", "vec2 e = vent(position, vLoin), k = offset; k += vec2(-k.y, k.x) * (e.x * e.y * .04) + vec2(e.x * .04 + e.x * e.y * .03, e.x * e.y * .011); q.x += k.x;").replace("(offset.y + offset.x *", "(k.y + k.x *"), u = {uniforms: Object.assign({uTemps: GRECE.temps}, FEUILLES)};
  MATIERES.feuilles = matiere(Object.assign({side: deux, vertexShader: bouquet, fragmentShader: feuilles_fs(false)}, u)); MATIERES.lisseFeuilles = lisere(Object.assign({vertexShader: bouquet, fragmentShader: feuilles_fs(true)}, u));
  const t = MATIERES.touffes; t.uniforms.uTemps = GRECE.temps; t.vertexShader = t.vertexShader.replace(typeof BRISE === "string" ? BRISE : "", "").replace(/ \+ r \* uSouffle[^;]*/, "").replace("void main() {", SOUFFLE + "attribute vec3 aP; attribute vec4 aL; varying vec3 vT; void main() { vT = aL.rgb * 1.275;").replace("(floor(aC.z / 4.) + 1. - aC.y) / 2.", "(floor(aC.z / 4.) + 1. - aC.y) / 4.").replace("vU = vec2((mod", "p.y += aC.x * aS.x * dot(aP.xy, r.xz); float loin = distance(position, cameraPosition); vec2 e = vent(position, loin); p.y -= aC.y * aS.y * clamp((loin - 46.) * .07, 0., 1.); p += r * (aC.y * aS.y * (e.x * .10 + e.x * e.y * .13)); vU = vec2((mod")
    .replace("gl_Position = projectionMatrix * q;", "gl_Position = projectionMatrix * q; gl_Position.z = gl_Position.w * projectionMatrix[2].z * (-1.) + projectionMatrix[3].z * gl_Position.w / max(.1, gl_Position.w - aP.z);");
  t.fragmentShader = t.fragmentShader.replace("varying vec2 vU, vP;", "varying vec2 vU, vP; varying vec3 vT;").replace("finiPoint(t.rgb,", "finiPoint(t.rgb * vT,"); }   // aP : de combien elle penche avec le sol, et de combien elle passe devant lui (jamais coupée droit) ; aL : la lumière qu'elle reçoit. Le vent la penche en proportion de sa hauteur : découpée ou non (outils/grece_vues.py), elle bouge pareil

/* deux finesses pour ce qui est bâti (atelier/grece_formes.py, LOD) : la 7e valeur d'un carreau dit laquelle. 100 000 + d : à moins de d mètres de son milieu ; -(d + 1000 m) : au-delà de d, et jusqu'à m (0 : sans fin) ; sinon, comme partout */
listerBloc = function (b, x, y, z) {
  const P = b.boules, D = b.debuts, N = b.nombres, o = b.octets, {C, n: vis} = aVoir(b); let n = 0, fin = -1e9, vus = 0;
  for (let j = 0; j < vis; j++) { const i = C[j] * 7, q = P[i + 6], d = loinDe3(P[i] - x, P[i + 1] - y, P[i + 2] - z);
    if (q < 0 ? d <= -q % 1000 || (q <= -1000 && d > Math.floor(-q / 1000)) : q > 1e5 && q < 1e6 ? d > q - 1e5 : d - P[i + 3] > q + 2.1) continue;
    if (!dansLeChamp(P[i], P[i + 1], P[i + 2], P[i + 3] + 2.1 + .075 * d)) continue;
    const a = P[i + 4], m = P[i + 5];
    if (a - fin <= (q < 0 || (q > 1e5 && q < 1e6) ? 0 : BLOCS.trou)) { vus += a + m - fin; N[n - 1] = a + m - D[n - 1] / o; } else { D[n] = a * o; N[n++] = m; vus += m; }   // deux finesses : jamais un carreau de trop, il serait dessiné deux fois
    fin = a + m; }
  b.n = n; b.vus = vus; b.pret = true;
};

/* ---- la mer et les îles au loin ---- tout au fond de l'image, entre le décor et le ciel : une nappe sans fin autour de la caméra, à la hauteur zéro ; les îles sont à leur vraie place, à leur vraie distance, et la mer cache leur pied */
const FOND = "gl_Position.z = max(gl_Position.w - 10., -gl_Position.w);";   // la même profondeur pour la mer et les îles : la plus proche gagne
MATIERES.mer = matiere({side: deux, uniforms: {uRides: GRECE.rides, uRive: GRECE.rive, uCadre: GRECE.cadre, uTemps: GRECE.temps}, vertexShader: `${LUMIERE} varying highp vec4 vP; varying vec3 cA, cB, cC, vS; varying vec4 vK;
    void main() { vec3 w = vec3(position.x + cameraPosition.x, 0., position.z + cameraPosition.z), d = w - cameraPosition; float r = length(d.xz), l = length(d), rase = -d.y / l;
      vec2 v = d.xz / max(r, .01); vec3 h = normalize(SOLEIL - d / l); float eclat = exp(-dot(h.xz, h.xz) / (h.y * h.y) * 11.), face = max(dot(v, normalize(SOLEIL.xz)), 0.);
      float loin = 1. - exp(-r * ${selon(".00022", ".00050", ".00040")}), bout = 1. - exp(-r * ${selon(".00006", ".00010")}); ${selon(`vec3 ciel = mix(vec3(.70, .835, .925), vec3(.97, .90, .78), pow(face, 6.) * .55);
      cA = mix(vec3(.050, .235, .425), vec3(.225, .475, .665), loin); cB = mix(vec3(.085, .335, .540), vec3(.300, .555, .735), loin); cC = mix(vec3(.225, .520, .690), vec3(.430, .660, .805), loin);`,
      `vec3 ciel = mix(vec3(.86, .67, .69), vec3(1., .75, .47), pow(face, 5.) * .85);
      float or = pow(face, 3.) * .8;
      cA = mix(vec3(.085, .165, .345), mix(vec3(.385, .350, .530), vec3(.560, .390, .440), or), loin); cB = mix(vec3(.155, .235, .435), mix(vec3(.560, .450, .600), vec3(.790, .540, .470), or), loin); cC = mix(vec3(.430, .400, .565), mix(vec3(.800, .600, .650), vec3(1., .720, .480), or), loin);`,
      `vec3 ciel = mix(vec3(.130, .205, .375), vec3(.225, .305, .470), pow(face, 5.) * .8);
      cA = mix(vec3(.016, .038, .098), vec3(.055, .098, .208), loin); cB = mix(vec3(.026, .060, .138), vec3(.080, .134, .260), loin); cC = mix(vec3(.056, .108, .212), vec3(.122, .190, .335), loin);`)}
      cA = mix(cA, ciel, bout * .9); cB = mix(cB, ciel, bout * .9); cC = mix(cC, ciel, bout * .9); vS = ${selon("vec3(1., .92, .74) * eclat * .62", "vec3(1., .66, .30) * eclat * .85", "vec3(.66, .76, .92) * eclat * .62")};
      vP = vec4(w.xz, (w.xz - uCadre.xy) / uCadre.zw); vK = vec4(1. / (1. + r * .010), .30 + .55 * loin, clamp(r * .0022, .16, 1.), 1. / (1. + r * .0012));
      gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); ${FOND} }`.replace("varying highp vec4 vP;", "uniform highp vec4 uCadre; varying highp vec4 vP;"),
  fragmentShader: `precision mediump float; uniform sampler2D uRides, uRive; uniform highp float uTemps; varying highp vec4 vP; varying vec3 cA, cB, cC, vS; varying vec4 vK;
    void main() { highp vec2 p = vP.xy; float a = texture2D(uRides, p * .043 + vec2(uTemps * .0085, uTemps * .005)).r, b = texture2D(uRides, p.yx * .101 + vec2(-uTemps * .014, uTemps * .010)).g, g = texture2D(uRides, p * vec2(.0009, .0017) + vec2(uTemps * .0002, 0.)).b;
      float n = a + b - 1., f = .40 + n * .95 * vK.x + (g - .5) * .95 + n * .10, w = .06 + vK.z; vec3 c = mix(mix(cA, cB, clamp((f - .33) / w + .5, 0., 1.)), cC, clamp((f - .72) / w + .5, 0., 1.));
      vec4 q = texture2D(uRive, vP.zw); float d = q.r * q.r * 64.; c = mix(c, ${selon("vec3(.135, .565, .620)", "vec3(.215, .400, .500)", "vec3(.030, .118, .180)")} * (.86 + .34 * n * vK.x + .10), q.g * exp(-d * .075) * .85); c = mix(c, ${selon("vec3(.42, .79, .77)", "vec3(.56, .60, .64)", "vec3(.095, .225, .295)")}, q.g * exp(-d * .30) * .55);   // près du bord, l'eau est claire : turquoise
      float onde = 1.05 + .55 * sin(uTemps * .6 + g * 26. + a * 3.) + n * 1.7; c = mix(c, ${selon("vec3(.93, .97, .98)", "vec3(.97, .84, .80)", "vec3(.40, .50, .68)")}, q.b * clamp((onde - d) * 1.4, 0., 1.) * .88 + q.b * clamp(1. - abs(d - onde - 2.6 - 1.2 * a) * 1.7, 0., 1.) * .30 * vK.w);   // l'écume, au bord des rochers
      gl_FragColor = vec4(c + vS * clamp(.42 + n * 2.1 * vK.w, 0., 1.4), 1.); }`});
const ILES = {uniforms: {uFalaise: GRECE.falaise}, side: THREE.BackSide, depthFunc: THREE.LessDepth, vertexShader: `${LUMIERE} attribute vec3 teinte; attribute vec4 aCouche; varying vec3 vC, vV, vL; varying highp vec2 vCouche; varying float vR;
    void main() { float d = distance(position, cameraPosition), b = .80 * (1. - exp(-d * .000125)); vC = teinte * (1. - b); vV = AIR * b; vL = ${selon("vec3(1.06, .99, .92) * aCouche.w", "mix(vec3(.62, .55, .70), vec3(1.36, .90, .60), aCouche.w)", "mix(vec3(.13, .18, .33), vec3(.29, .38, .60), aCouche.w)")} * (1. - b); vR = aCouche.z; vCouche = aCouche.xy; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); ${FOND} }`,
  fragmentShader: "precision mediump float; uniform sampler2D uFalaise; varying vec3 vC, vV, vL; varying highp vec2 vCouche; varying float vR; void main() { gl_FragColor = vec4(mix(vC, texture2D(uFalaise, vCouche).rgb * vL, clamp(vR * 2.4 - .7, 0., 1.)) + vV, 1.); }"};
function nappeMer() {   // des anneaux, de plus en plus larges : 2 900 triangles
  const R = [0, 4, 8, 14, 24, 40, 64, 100, 160, 250, 400, 640, 1000, 1600, 2600, 4200, 7000, 12000, 25000, 60000], n = 72, P = [], I = [];
  R.forEach((r, i) => { for (let j = 0; j <= n; j++) { const a = j / n * 2 * Math.PI; P.push(Math.cos(a) * r, 0, Math.sin(a) * r); if (i && j < n) { const k = i * (n + 1) + j, m = k - n - 1; I.push(m, k, k + 1, m, k + 1, m + 1); } } });
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(P), 3)); g.setIndex(I); return g;
}
/* ---- la nature, sur l'île ---- code/vie, avec les bêtes d'ici seulement : un chat sur un muret, des hirondelles au-dessus du vide, quelques petits oiseaux, des papillons ; mêmes degrés de rareté qu'ailleurs (PAR_HEURE de vie.js), et on les coupe dans les Options.
   Où elles se posent : coureur/vie-lieux-grece….gz (atelier/grece_vie.py). Le ciel reste celui de l'île : ni autre dessin, ni averse, ni ombre de nuage (son sol a sa propre lumière) ; la brise, elle, souffle. */
{ const ICI = ["chat", "hirondelles", "moineaux", "petits", "papillons"]; for (const [k, F] of Object.entries(SCENES)) if (!ICI.includes(k)) delete F.chance;
  for (const k in RARES) delete RARES[k]; for (const k in CIELS_VIE) if (k !== "origine") delete CIELS_VIE[k]; CIELS_VIE.origine.ombre = 0; NUAGES_DU_CIRCUIT[CLE_CIRCUIT] = SOIR || NUIT ? [1, 0, 0] : [5, 4, 0];
  SCENES.moineaux.ici = SCENES.petits.ici = i => i.b > 0; SCENES.papillons.ici = i => i.l < 12;   // derrière eux, rien : ils ne s'envolent pas dans un mur ; les papillons sur les fleurs, pas sur une place
  if (SOIR || NUIT) for (const T of [CHANTS, SILENCES, GRILLONS]) T.jour = T[selon("jour", "soir", "nuit")];   // les oiseaux de l'heure, et parfois les grillons (sons_nature.js)
  if (SOIR || NUIT) for (const g of [...Object.values(GENS), ...Object.values(ENGINS)]) g.quand.jour = g.quand[selon("jour", "soir", "nuit")] || 0;   // les habitués de l'heure (gens.js)
  if (SOIR) { for (const H of Object.values(PAR_HEURE)) H.jour = H.soir; const depart = lueursDepart; lueursDepart = () => { depart(); if (RARETES.avion) RARETES.avion.material.uniforms.uC.value.set(1, .80, .62); }; }   // au couchant : les rencontres d'un soir ; la traînée d'un avion prend sa couleur
  if (NUIT) { for (const k of ICI) if (k !== "chat") delete SCENES[k].chance; PAR_HEURE.peu.jour = .4; }   // la nuit, les oiseaux dorment : un chat, une fois de temps en temps
  const poser = SCENES.chat.installe; SCENES.chat.installe = sc => { poser(sc); for (const b of sc.betes) if (b.robe === 3) b.robe = Math.floor(Math.random() * 3); }; }   // pas de chat blanc sur un mur blanc : on n'en verrait que les yeux
/* au menu, trois images à la place de celles du petit col : l'après-midi, le couchant, la nuit ; chacune est une page, les records sont les mêmes */
choisirHeure = k => { if (k === selon("grece", "grece-soir", "grece-nuit")) return; const u = new URL("../" + k + "/", location.href), q = new URLSearchParams(location.search); q.delete("s"); u.search = q; location.replace(u.href); };

/* le soleil couchant et la lune restent ronds, et de la même taille, jusqu'au bord de l'image : leur disque suit le plan de l'image, pas l'œil */
if (SOIR || NUIT) { const suivre0 = suivreCiel, d = new THREE.Vector3(); suivreCiel = () => { suivre0(); if (CIEL.dome && CIEL.astre.visible) { CIEL.astre.quaternion.copy(camera.quaternion); CIEL.astre.scale.setScalar(2800 * Math.tan(AMBIANCES.jour.astre.rayon * Math.PI / 180) * Math.max(camera.getWorldDirection(d).dot(CIEL.versAstre), .2)); } }; }
/* la nuit : mon phare est un tapis de lumière sur la route, comme celui des autres (phare.js) ; sous une lanterne, un cycliste prend sa couleur (l'« ombre » de la route : au-dessus de zéro, la lanterne ; au-dessous, l'ombre de la lune) */
if (NUIT) {
  const eclairer0 = eclairerRoute, creer0 = creerLueurs; eclairerRoute = (g, e) => { eclairer0(g, e); if (LAMPE.on) lueurDevant(S.s, M.d); };
  creerLueurs = () => { creer0(); const m = LUEURS.m.material; m.vertexShader = m.vertexShader.replace("vec3(.44, .405, .34)", "vec3(.25, .22, .165)").replace("vec3(.43, .455, .25)", "vec3(.24, .235, .13)").replace("gl_Position = projectionMatrix * q;", "$& gl_Position.z -= .03;"); m.transparent = false; LUEURS.m.renderOrder = -3.7; };   // plus doux qu'au petit col : ici, les rues sont éclairées ; et devant le sol d'un rien : sur une place, à un croisement, il ondule de quelques centimètres, et des bouts de lumière passaient dessous
  { const maille0 = poserMaille, bord = MATIERES.lisseRoute; poserMaille = (g, m, ordre, bloc) => maille0(g, m, m === bord ? -3.8 : ordre === 1 ? -4 : ordre, bloc); Object.assign(bord, {transparent: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor}); }   // le sol, puis le tapis de lumière, et seulement après ce qui pousse et ce qui est bâti : peint en dernier, le tapis passait sur le pied des plantes
  { const r = MATIERES.lisseRoute; r.fragmentShader = r.fragmentShader.replace(/@NUIT c \+=.*?NUIT@/, ""); r.vertexShader = r.vertexShader.replace("reglage(matSol(aSoleil.rgb))", "lune(aSoleil.rgb, .5)"); }   // le bord lissé de la route : la couleur du sol, et le même tapis de lumière que lui ; avec le phare du petit col en plus, il faisait un filet clair
  for (const k of ["troncs", "dessins", "grilles", "drapeau", "barques", "ailes", "lisseBlanc", "lisseBarque", "lisseRoue"]) { const m = MATIERES[k]; if (!/\bfini\(/.test(m.vertexShader)) throw Error(k); m.vertexShader = m.vertexShader.replace(/\bfini\(/g, "bati("); }
  MATIERES.lisseBlanc.vertexShader = MATIERES.lisseBlanc.vertexShader.replace("bati(vC,", "bati(vC * LUNE,");   // le bleu de la lune, comme les murs qu'il borde
  baigner = (o, v = BAIN.value) => { const b = AMBIANCES.jour.bain, l = Math.max(o || 0, 0), n = 1 + Math.min(o || 0, 0) * 1.1; v.set(b[0] * n + .92 * l, b[1] * n + .50 * l, b[2] * n + .14 * l); };
}
const cielSeul = construireCiel;
construireCiel = (iles, sommet) => {   // la même suite que partout, puis la mer ; les montagnes du fond sont les îles d'en face
  cielSeul(iles, sommet); CIEL.montagnes.material = matiere(ILES); CIEL.sommet.visible = false; scene.remove(CIEL.sommet);
  const m = CIEL.mer = new THREE.Mesh(nappeMer(), MATIERES.mer); m.name = "ciel"; m.frustumCulled = false; m.renderOrder = ORDRE.montagnes + .5; scene.add(fondDuCiel(m));
};
