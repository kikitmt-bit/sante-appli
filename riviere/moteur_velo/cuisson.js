/* ============ la lumière cuite (8/12, Pathetico monde, phase 1 : la page du vélo seulement) ============ */
// Une fois le monde construit (jeu.js, étape « immobile », juste avant qu'il soit figé), sur l'idée de la scène d'essai (/monde/essais/) :
// 1. LA GRILLE : tout ce qui fait de l'ombre (décor, forêt, ponts, murs) est couché dans une grille au mètre tournée dans l'axe du soleil : pour
//    chaque case, le plus bas et le plus haut de ce qui l'occupe ; et la hauteur du sol (le plus bas de ce qui en fait partie).
// 2. LES OMBRES, en un seul passage : en partant du côté du soleil, chaque case reçoit la tranche de hauteurs qui y est à l'ombre (celle de la
//    case d'avant, plus ce qui occupe la case d'avant, descendue de la pente du rayon ; ce qui passe sous le sol est oublié). Un point est à l'ombre
//    si sa hauteur est dans la tranche. Le soleil bas d'une fin d'après-midi ne coûte pas plus cher qu'un soleil haut (pas de rayon à suivre).
// 3. LA COULEUR de chaque sommet : sa couleur × (le ciel et le rebond du sol selon son orientation + le soleil × l'ombre) × le pied des murs,
//    un peu adoucie en haut (les façades au soleil ne brûlent pas). La normale et la matière ne servent plus : elles quittent la carte graphique.
// En jeu, le pixel ne fait plus qu'une lecture (MAT_CUIT : la couleur du sommet, avec la brume calculée au sommet).
const _NEUTRE = new THREE.Matrix4();
const CUISSON = {pret: false, ms: {}, sommets: 0, mailles: 0, bords: 0, cases: 0, cs: 1};
const FAIT_OMBRE = /^(decor|decor-abri|decor-net|foret|ponts|tunnels|plan-mur|cratere)$/;   // ce qui fait de l'ombre ; le reste du monde fixe est du sol
/* L'image d'ombre (la grille des tranches d'ombre, 4 octets par case : le bas et le haut de la tranche sur 16 bits chacun, à partir de CUISSON.h0).
   Chaque sommet porte deux couleurs cuites, à l'ombre (aOmbre) et au soleil (aSoleil), et son ombre « de loin » (aOmbre.a : 1 = au soleil).
   Près de la caméra (moins de 45 à 70 m), chaque pixel relit l'ombre exacte dans l'image (les 4 cases autour, mêlées) : des bords nets, même au
   milieu d'un grand triangle. Plus loin, l'ombre des sommets suffit (rien ne scintille : l'image d'ombre n'est jamais lue en petit).
   Le pixel fait le moins de calcul possible (8/12, mesuré sur le vélo) : la hauteur déjà divisée par la largeur du bord doux (36 cm) dans le
   sommet, le bas et le haut de la tranche lus par un seul produit (uOk), un bord en ligne droite au lieu d'une courbe. Avec des courbes et
   le décodage dans le pixel : 27 images/s au bois de la Garenne sans plafond ; ainsi : 34 à 36 (l'ancien rendu : 33 à 35, sans l'ombre au pixel : 41). */
const CUIT_U = Object.assign({uSolBD: {value: SOLEIL}, uOmbre: {value: null}, uOm: {value: new THREE.Vector4()}, uOg: {value: new THREE.Vector4()}, uOh: {value: new THREE.Vector2()}, uOk: {value: new THREE.Vector2()}}, COMMUNS, EFFETS.vent ? VENT_U : null);
const CUIT_PX = +(PARAMS.get("cuit_px") || 45);
/* (9/12, alléger) l'ombre relue au pixel seulement là où elle peut changer : à la cuisson, chaque triangle regarde les cases de l'image d'ombre
   qu'il touche ; toutes au soleil (ou toutes à l'ombre franche) à sa hauteur : son ombre « de loin », celle des sommets, est déjà la bonne, le pixel
   ne relit rien. Un triangle à cheval sur un bord d'ombre (et ce que le vent fait bouger) la relit comme avant : l'image est la même. ?ombre_tri=0 */
/* (10/12, Kiki) avec le monde aux règles du cycliste, plus d'ombres portées (le pont, une colline sur une autre : elles « faisaient à l'ancienne ») :
   ni grille au chargement, ni ombre relue au pixel ; les deux tons selon que la pente regarde le soleil restent (c'est le cel shading, le relief des vallons). ?ombres=1 : les remettre */
const OMBRES_PORTEES = !(MONDE_BD && PARAMS.get("ombres") !== "1");
const OMBRE_TRI = PARAMS.get("ombre_tri") !== "0";   // jusqu'où (m) chaque pixel relit l'ombre exacte (au-delà : celle des sommets)
/* (8/12, phase 1, étape 6 : à l'essai, ?sol=aplats ; Kiki choisit sur images) LES MATIÈRES DU SOL « EN APLATS », dans l'esprit de l'eau et des
   nuages qu'il a choisis : l'herbe, la terre, la chaussée et le trottoir reçoivent des taches nettes de 2 ou 3 tons (une tache plus claire et plus
   jaune, une plus sombre et plus bleue pour l'herbe ; plus discrètes pour la chaussée et le trottoir), bords francs lissés sur un pixel (aa) ;
   la matière est reconnue à la couleur du sol lui-même (vert, brun, gris), seulement là où le sol est à plat. Les taches s'effacent au loin
   (jamais plus fines qu'un pixel : rien ne scintille). Aucun sinus, rien au hasard d'une image à l'autre (le hasard est fixé au sol). */
/* (9/12) la ligne claire (DA_GLSL de rendu.js, choisie par Kiki) : le sol uni par défaut (le bord des chemins en escalier s'encrait en dents de scie
   noires ; uni, il fait un beau trait net), et le coureur sans grain de pixels (des points d'encre sur les bras) ; ?sol=pixels, ?grain_c= pour revenir */
/* (9/12, au soir, Kiki : « il n'y a aucune DA » ; une image cible faite par ChatGPT d'après nos captures, riviere/outils/planches/monde-cible-*)
   LE CEL SHADING, par défaut : aucune passe sur l'image ; le coureur en deux tons nets et un trait fin dessiné sur lui seul (TRAIT plus bas) ;
   ?da=ligne : la ligne claire d'avant ; ?da=0 : sans */
const DA_NOM = CUIT.actif ? (PARAMS.get("da") || "cel") : "";
const DA_LIGNE = DA_NOM === "ligne", DA_CEL = DA_NOM === "cel", DEUX_TONS = DA_LIGNE || DA_CEL;
const SOL_APLATS = CUIT.actif && (PARAMS.get("sol") || (DEUX_TONS ? "uni" : "")) !== "uni";   // le sol travaillé (B ou C) ; ?sol=uni : le sol uni (A)
/* (9/12, Kiki : « certaines choses de la première version étaient mieux ») C, par défaut : le grain de pixels de l'ancien Pathetico remis dans le
   nouveau monde : son motif de touffes (DETAIL de rendu.js, canal rouge : 64 cases sur 6 m, 9,4 cm chacune, trois tons et des points, lu sans
   lissage) sur l'herbe et la terre, et un grain case par case (le canal bleu, ses pierres usées) sur la chaussée et le trottoir. Dans l'ancien, le
   monde dessiné en 540 de haut grossissait chaque case en vrai pixel ; ici, à la pleine finesse, une case plus fine qu'un pixel s'efface vers sa
   couleur moyenne (fwidth : rien ne scintille). Une lecture par pixel, pas de condition. */
const SOL_PIXELS = SOL_APLATS && PARAMS.get("sol") !== "aplats";   // (9/12, choix de Kiki : C par défaut, « une vraie identité au jeu ») ; ?sol=aplats : les taches (B)
/* (C, 9/12) où le grain s'efface : une case de 9,4 cm devient plus fine qu'un pixel vers 12-25 m (le sol vu de biais, caméra à ~1,7 m, 1080 de
   haut : mesuré par fwidth). La première version le calculait à chaque pixel (une dérivée et deux courbes) ; ici une droite de la distance, une
   seule opération : plein jusqu'à 5,3 m, effacé à 17 m (mesuré sur le PC, deux images à 5 cm d'écart : il bouge moins que la version à dérivée,
   à tous les endroits mesurés ; coût, avec ou sans la dérivée : +0,3 à 0,45 ms au-dessus du sol uni, B : +0,8 à 1,1). ?sol_pix=fwidth : la
   version à dérivée ; ?sol_pix=a,b : la droite a - b × distance. */
const SOL_PIX_K = PARAMS.get("sol_pix") === "fwidth" ? "(1. - smoothstep(20., 70., vW.w)) * (1. - smoothstep(.5, 1., length(fwidth(vW.xz)) * 10.67))"
  : (k => `${k[0].toFixed(3)} - vW.w * ${k[1].toFixed(4)}`)((PARAMS.get("sol_pix") || "1.45,.085").split(",").map(Number));
/* le hasard du sol, cuit une fois au chargement, déjà mêlé : une seule lecture par pixel. Le premier essai tirait son hasard au pixel (une trentaine
   de tirages : 10 images/s sur le vélo au lieu de 34), le deuxième lisait trois images (25) ; sur l'écran du vélo, chaque opération faite à
   chaque pixel coûte ~0,15 ms. Une image de 512 × 512 qui couvre 96 m et se raccorde sur ses bords, un bruit doux par canal, chacun de deux
   tailles de taches mêlées : rouge l'herbe (cases de 3 m et 1,2 m), vert la terre (1,9 m et 1 m), bleu la chaussée et le trottoir (2,4 m et
   1,2 m), alpha les touffes et les brins (75 cm). Au loin, sa version réduite (mipmaps) en donne la moyenne : rien ne scintille. */
/* (C) l'image du grain, 64 × 64 cases sur 6 m, lue sans lissage : rouge = les touffes de l'herbe (le motif DETAIL de l'ancien), vert = la terre
   (un grain case par case et des cailloux, comme le chemin de l'ancien : clairs et sombres), bleu = la chaussée (un grain discret), alpha = le
   bord d'un chemin en escalier de pixels (l'ancien : `h21(floor(p * 8.))`) */
if (SOL_PIXELS) { const N = 64, R = hasard(23), d = new Uint8Array(N * N * 4), src = DETAIL.image.getContext("2d").getImageData(0, 0, N, N).data;
  for (let i = 0; i < N * N; i++) { const cl = R(); d[i * 4] = src[i * 4]; d[i * 4 + 1] = cl > .975 ? 40 : cl < .03 ? 235 : 104 + Math.floor(R() * 48);
    d[i * 4 + 2] = 108 + Math.floor(R() * 40); d[i * 4 + 3] = Math.floor(R() * 256); }
  const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true;
  CUIT_U.uSolT = {value: t}; }
const SOL_BRUIT = SOL_APLATS && !SOL_PIXELS ? (() => { const N = 512, R = hasard(97), sst = t => t * t * (3 - 2 * t);
  const bruit = C => { const g = Float32Array.from({length: C * C}, () => R()), o = new Float32Array(N * N), k = N / C;
    for (let y = 0; y < N; y++) { const fy = y / k, iy = Math.floor(fy), ty = sst(fy - iy), y0 = iy * C, y1 = ((iy + 1) % C) * C;
      for (let x = 0; x < N; x++) { const fx = x / k, ix = Math.floor(fx), tx = sst(fx - ix), x1 = (ix + 1) % C;
        o[y * N + x] = (g[y0 + ix] * (1 - tx) + g[y0 + x1] * tx) * (1 - ty) + (g[y1 + ix] * (1 - tx) + g[y1 + x1] * tx) * ty; } } return o; };
  const d = new Uint8Array(N * N * 4);
  [[[32, .62], [80, .38]], [[50, .7], [100, .3]], [[40, .65], [80, .35]], [[128, 1]]].forEach((oc, c) => { const s = new Float32Array(N * N);
    for (const [C, w] of oc) { const b = bruit(C); for (let i = 0; i < s.length; i++) s[i] += b[i] * w; }
    for (let i = 0; i < s.length; i++) d[i * 4 + c] = Math.round(s[i] * 255); });
  const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
  CUIT_U.uSolT = {value: t}; return t; })() : null;
/* le pixel : une lecture, les bords (une seule dérivée pour les quatre canaux), puis seulement les taches de la matière présente, en
   demi-précision ; la matière (herbe, terre, gris) et le « à plat » arrivent du sommet (vM ; l'effacement au loin non : un grand triangle d'herbe
   vu de près peut avoir tous ses sommets au loin) ; la lecture et la dérivée d'abord, sans condition (une dérivée prise dans un « si » n'est pas fiable) */
const SOL_APLATS_GLSL = SOL_PIXELS ? `uniform sampler2D uSolT; varying vec4 vM; mediump vec4 T0; mediump float K0;
  void solCase() { T0 = texture2D(uSolT, vW.xz * .1666667); K0 = clamp(${SOL_PIX_K}, 0., 1.); }
  vec3 solAplats(vec3 c) {   // (C) l'ancien : det = .72 + .56 × touffes, de près ; la terre : grain et cailloux ; la chaussée : un grain discret
    return c * (1. + dot(T0.rgb - .5, vec3(.56, .5, .25) * vM.xyz) * K0); }` : `uniform sampler2D uSolT; varying vec4 vM;
  vec3 solAplats(vec3 c) {
    mediump vec4 T = texture2D(uSolT, vW.xz * .0104167), iw = .5 / max(fwidth(T), .002);
    mediump float d = vW.w, fin = clamp((40. - d) * .0357, 0., 1.); mediump vec3 w = vM.xyz * clamp((110. - d) * .0125, 0., 1.), f = vec3(1.);
    if (w.x > .004) { mediump vec3 h = mix(vec3(1.), vec3(1.07, 1.06, .86), clamp((T.r - .63) * iw.r + .5, 0., 1.)) * mix(vec3(1.), vec3(.86, .93, 1.), clamp((.37 - T.r) * iw.r + .5, 0., 1.))
        * mix(vec3(1.), vec3(.88, .92, .95), clamp((T.a - .7) * iw.a + .5, 0., 1.) * fin) * mix(vec3(1.), vec3(1.08, 1.08, .9), clamp((.27 - T.a) * iw.a + .5, 0., 1.) * fin);
      f += (h - 1.) * w.x; }
    if (w.y > .004) f += (mix(1., 1.08, clamp((T.g - .62) * iw.g + .5, 0., 1.)) * mix(1., .84, clamp((.33 - T.g) * iw.g + .5, 0., 1.)) - 1.) * w.y;
    if (w.z > .004) f += (mix(1., 1.045, clamp((T.b - .66) * iw.b + .5, 0., 1.)) * mix(1., .93, clamp((.32 - T.b) * iw.b + .5, 0., 1.)) - 1.) * w.z;
    return c * f; }`;
/* (étape 4) l'étalonnage de la scène d'essai est appliqué au sommet (etalGA de rendu.js) : vO et vS sortent déjà étalonnés. */
const ETAL_CUIT = PARAMS.get("etal_cuit") === "0" ? "" : "etalGA";   // (mesure) ?etal_cuit=0 : le monde cuit sans l'étalonnage
const CUIT_VS = `${VENT_VS} attribute vec4 aOmbre, aSoleil; uniform vec3 uBrume, uSolB, uLueurB; uniform float uB0, uB1, uSombre, uLK; uniform vec4 uOm, uOg; uniform vec2 uOh;
  varying vec3 vO, vS; varying float vSh, vP, vY, vE; varying vec2 vG;${MONDE_BD ? ' varying vec3 vBr; varying float vF, vL; varying vec2 vXZ; uniform vec3 uSolBD;' : ''}
  #ifdef BORD
  attribute vec2 aBord; varying vec2 vB;
  #endif
  #ifdef SOL
  attribute float aPlat; varying vec4 vW, vM;
  #endif
  ${BRUME_DIR_GLSL}
  ${ETAL_GA_GLSL}
  ${VIG_SOMMET_GLSL}
  void main() {
  #ifdef BORD
    vB = aBord;
  #endif
    vec4 w = modelMatrix * vec4(position, 1.); ${VENT_VS_MAIN} vec4 mv = viewMatrix * w; float f = smoothstep(uB0, uB1, -mv.z); vec3 b = brumeDir(w.xyz - cameraPosition);   // (grand air) la brume dorée vers le soleil, pleine là où le monde s'arrête
    ${MONDE_BD ? `vO = ${ETAL_CUIT}(aOmbre.rgb * uSombre); vS = ${ETAL_CUIT}(aSoleil.rgb * uSombre); vBr = ${ETAL_CUIT}(mix(b, vec3(dot(b, vec3(.3, .59, .11))) * vec3(.94, .98, 1.06), .6)); vF = f; vXZ = w.xz; vL = dot(normalize(mat3(modelMatrix) * normal), uSolBD) - uSolBD.y;` : `vO = ${ETAL_CUIT}(mix(aOmbre.rgb * uSombre, b, f)); vS = ${ETAL_CUIT}(mix(aSoleil.rgb * uSombre, b, f));`} vSh = aOmbre.a; ${CUIT_PX > 0 ? `vP = 1. - smoothstep(${CUIT_PX.toFixed(1)}, ${(CUIT_PX * 1.55).toFixed(1)}, -mv.z);` : "vP = 0.;"}
    float aS = floor(aSoleil.a * 3. + .5); vE = ${OMBRE_TRI ? "mod(aS, 2.)" : "1."}; vG = vec2((w.x * uOm.x + w.z * uOm.y - uOm.z) * uOg.x + step(1.5, aS) * .75 - .5, (w.z * uOm.x - w.x * uOm.y - uOm.w) * uOg.x - .5); vY = (w.y + .25 - uOh.x) * 2.7778;
  #ifdef SOL
    vW = vec4(w.xyz, -mv.z);
    { vec3 k = vS / max(max(vS.r, vS.g), max(vS.b, .001)); float h = clamp((k.g - k.r) * 10., 0., 1.) * clamp((k.g - k.b) * 4., 0., 1.), t = clamp((k.r - k.b - .25) * 5., 0., 1.) * (1. - h);
      vM = vec4(vec3(h, t, 1. - h - t) * aPlat, 0.); }
  #endif
    gl_Position = projectionMatrix * mv; float vg = vigSommet(gl_Position); vO *= vg; vS *= vg; }`;   // (le vignetage, au sommet : rendu.js)
const STB = MONDE_BD ? styleMonde().brume : null, g3 = v => (+v).toFixed(3);   // (10/12) les paliers de la brume, dans la feuille de style
const CUIT_FS = `precision highp float; uniform sampler2D uOmbre; uniform vec4 uOg; uniform vec2 uOk; varying vec3 vO, vS; varying float vSh, vP, vY, vE; varying vec2 vG;${MONDE_BD ? ' varying vec3 vBr; varying float vF, vL; varying vec2 vXZ; uniform vec3 uSolBD; ' : ''}
  #ifdef BORD
  varying vec2 vB;
  #endif
  #ifdef SOL
  varying vec4 vW;
  ${SOL_APLATS_GLSL}
  #endif
  ${VIG_GA_GLSL}
  float dans(vec2 c) { vec4 t = texture2D(uOmbre, c); return clamp(vY - dot(t.rg, uOk) + .5, 0., 1.) * clamp(dot(t.ba, uOk) - vY + .5, 0., 1.); }
  void main() {${SOL_PIXELS ? `
  #ifdef SOL
    solCase();
  #endif` : ""}
  #ifdef BORD
    ${SOL_PIXELS ? `
  #ifdef SOL
    if (max(vB.x, vB.y) + (T0.a - .5) * .34 * K0 > .1) discard;   // (C) le bord en escalier de pixels de l'ancien
  #else
    if (max(vB.x, vB.y) > .1) discard;
  #endif` : "if (max(vB.x, vB.y) > .1) discard;"}
  #endif
    float sh = vSh;
    if (${OMBRES_PORTEES ? "vP > 0. && vE > 0." : "false"}) { vec2 i = floor(vG), f = vG - i, d = uOg.zy, c = (i.yx + .5) * d;
      float s = mix(mix(dans(c), dans(c + vec2(d.x, 0.)), f.y), mix(dans(c + vec2(0., d.y)), dans(c + d), f.y), f.x);
      sh = mix(sh, 1. - s, vP);
      ${DA_CEL ? "sh = mix(sh, clamp((sh - .5) / max(fwidth(sh), 1e-3) + .5, 0., 1.), vP);   /* (cel) près de la caméra, l'ombre portée franche, son bord lissé sur un pixel (au loin, l'ombre au sommet reste douce : franche, elle suivait les grands triangles) */" : ""} }
    ${MONDE_BD ? "sh = step(.5, sh);   /* (?monde=bd) au soleil ou à l'ombre, jamais entre les deux, même au loin sur un grand triangle */" : ""}
    vec3 c = mix(vO, vS, sh);
  #ifdef SOL
    c = solAplats(c);
  #endif
  ${MONDE_BD ? `/* (10/12) plus de taches ni de versants calculés au pixel : le pré est peint par les règles de la feuille de style (zone_mailles.js, herbeBD) */
    c = mix(c, vBr, vF < ${g3(STB.seuils[1])} ? ${g3(STB.parts[0])} * smoothstep(${g3(STB.seuils[0])}, ${g3(STB.seuils[1])}, vF) : vF < ${g3(STB.seuils[2])} ? mix(${g3(STB.parts[0])}, ${g3(STB.parts[1])}, smoothstep(${g3(STB.seuils[1])}, ${g3(STB.seuils[2])}, vF)) : mix(${g3(STB.parts[1])}, ${g3(STB.parts[2])}, smoothstep(${g3(STB.seuils[2])}, 1., vF)));   /* (?monde=bd) la brume par paliers, sans marche : (10/12, Kiki, le petit col) une marche nette faisait sur une montagne un voile blanc qui avançait avec nous ; (10/12, Kiki : des bouts de route et de collines « apparaissaient ») le dernier, tout au fond, en fondu court : ce qui arrive de la brume s'y montre peu à peu au lieu de sauter */
  #ifdef BORD
    { float b = vB.x, w = max(.05, fwidth(b) * 1.2), ink = smoothstep(.1 - w - fwidth(b), .1 - w, b) * step(-.9, b);
      if (vB.y < -1.9 && vB.y > -3.1) ink = 0.;   /* l'accotement d'une petite route : son trait est celui de la terre posée dessus */
      if (vB.y > -1.97 && vB.y < -1.1) { ink = 0.; float h = clamp((vB.y + 1.95) / .8, 0., 1.); vec2 g = vec2(vXZ.x + vXZ.y, vXZ.y - vXZ.x) * 2.83, f = fract(g) - .5; float d = length(f), aa = fwidth(g.x);   /* la trame de points d'une affiche : 25 cm, à 45° */
        if (ink < .5 && (aa < .5 ? d < sqrt(h) * .76 : h > .5)) discard; }   /* au loin, plus fins qu'un pixel : un bord net à mi-chemin */
      }   /* (9/12, Kiki : « comme l'image ») plus de trait noir sur le décor : seul le cycliste a ses contours */   /* (?monde=bd) le trait d'encre au bord d'un chemin, de l'accotement : 5 cm, jamais plus fin qu'un pixel et demi */
  #endif` : ""}
    gl_FragColor = vec4(c * vigGA(), 1.); }`;
const MAT_CUIT = new THREE.ShaderMaterial({side: THREE.DoubleSide, extensions: {derivatives: true}, uniforms: CUIT_U, vertexShader: CUIT_VS, fragmentShader: CUIT_FS});
const MAT_CUIT_PEINT = Object.assign(MAT_CUIT.clone(), {uniforms: CUIT_U, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6});   // la peinture au sol, posée sur la chaussée (comme MAT_ZONE_PEINT)
/* le bord irrégulier d'un chemin de terre ou d'une bande d'herbe : chaque sommet porte sa distance au bord (aBord, ondulée par un hasard
   doux), mêlée d'un coin à l'autre, et le pixel au-delà ne se dessine pas : un bord qui ondule, jamais en dents de scie */
const MAT_CUIT_BORD = new THREE.ShaderMaterial({side: THREE.DoubleSide, defines: {BORD: ""}, extensions: {derivatives: true}, uniforms: CUIT_U, vertexShader: CUIT_VS, fragmentShader: CUIT_FS});
const MAT_CUIT_PEINT_BORD = Object.assign(MAT_CUIT_BORD.clone(), {uniforms: CUIT_U, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6});
const MAT_CUIT_SOL = SOL_APLATS ? new THREE.ShaderMaterial({side: THREE.DoubleSide, defines: {SOL: ""}, extensions: {derivatives: true}, uniforms: CUIT_U, vertexShader: CUIT_VS, fragmentShader: CUIT_FS}) : MAT_CUIT;
const MAT_CUIT_SOL_BORD = SOL_APLATS ? new THREE.ShaderMaterial({side: THREE.DoubleSide, defines: {SOL: "", BORD: ""}, extensions: {derivatives: true}, uniforms: CUIT_U, vertexShader: CUIT_VS, fragmentShader: CUIT_FS}) : MAT_CUIT_BORD;
const MAT_CUIT_SOL_PEINT = SOL_APLATS ? Object.assign(MAT_CUIT_SOL.clone(), {uniforms: CUIT_U, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6}) : MAT_CUIT_PEINT;   // les chemins de terre sont peints sur l'herbe
const MAT_CUIT_SOL_PEINT_BORD = SOL_APLATS ? Object.assign(MAT_CUIT_SOL_BORD.clone(), {uniforms: CUIT_U, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6}) : MAT_CUIT_PEINT_BORD;

/* le hasard du sol de la ville, en JavaScript (les grandes taches du shader de plan_dessin.js ; le grain fin, plus petit qu'un sommet, s'en va) */
function cuitH(x, y) { let n = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; }
function cuitVb(x, y) { const xi = Math.floor(x), yi = Math.floor(y); let fx = x - xi, fy = y - yi; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
  const a = cuitH(xi, yi), b = cuitH(xi + 1, yi), c = cuitH(xi, yi + 1), d = cuitH(xi + 1, yi + 1); return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy; }
const _mel = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const _sst = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/* la couleur d'un sommet du sol de la ville (aT, aU : voir plan_dessin.js) ; CUIT_BORD = deux distances au bord d'un chemin (l'une ou l'autre
   > .1 : dehors ; deux, car la bande d'herbe du milieu a deux bords et que la valeur est mêlée en ligne droite d'un coin à l'autre), -1 ailleurs */
const CUIT_BORD = new Float32Array(2);
/* (9/12, scène pilote, ?sols=1) l'herbe en grands aplats, un ton par parcelle (la nature du dessin : un pré, une pâture, un champ) au lieu des
   petites taches partout pareilles ; hors de toute parcelle (les talus, les bords de route) un vert entre les deux */
const TONS_PARCELLE = [[.43, .59, .27], [.64, .69, .35], [.53, .70, .33], [.56, .62, .31]], _parcelle = new Map();
function tonParcelle(x, z) { const a = typeof ZONE !== "undefined" && ZONE && ZONE.aireEn ? ZONE.aireEn(x, z) : null; if (!a) return [.52, .67, .32];
  let i = _parcelle.get(a); if (i === undefined) { let h = 7; for (const ch of a.nom || a.genre || "") h = (h * 31 + ch.charCodeAt(0)) % 9973; i = h % TONS_PARCELLE.length; _parcelle.set(a, i); }
  return TONS_PARCELLE[i]; }
/* (?monde=bd) la couleur unie de chaque surface (les bords gardent leur forme : CUIT_BORD) */
const _preBD = (x, z) => typeof PLAN !== "undefined" && PLAN && PLAN.zone && PLAN.zone.tonHerbe ? PLAN.zone.tonHerbe(x, z) : [.50, .66, .31];
/* (10/12) une couleur de la feuille de style qui fonce ou s'éclaircit de « derive » au plus sur environ « derive_m » mètres, selon l'endroit sur la carte
   (pas selon la voie : deux routes, ou deux chemins, qui se touchent ont toujours exactement la même couleur à leur raccord) */
function bdDerive(C, x, z) { if (!C.derive) return C.couleur; const m = C.derive_m || 400, f = 1 + C.derive * (2 * bruit(x / m + 3.1, z / m + 7.7) - 1); return C.couleur.map(c => c * f); }
const BD_SOL_PUYS = PARAMS.get("puys")==="1" && PARAMS.get("lisiere")!=="0";
function bdPlat(t, ux, x, z) {
  const S = styleMonde();   /* (10/12) toutes les couleurs viennent de la feuille de style du pays (contenu/styles/) */
  if (BD_SOL_PUYS) {
    // Réparations plus proches du ton du bitume. Gravier blond au bord du pré.
    if(t>16.5 && t<17.5) return ux>.5 ? [.58,.56,.45] : [.65,.60,.51];
    if(t>17.5 && t<18.5) return ux<.55 ? [.287,.305,.341] : [.324,.342,.374];
    if(t<.5 || (t>8.5 && t<9.5)) return [.303,.322,.357];
  }
  if (t < .5 || (t > 8.5 && t < 9.5)) { const C = S.chaussee; if (C.couleur) return bdDerive(C, x, z);
    const Z = typeof PLAN !== "undefined" && PLAN && PLAN.zone && PLAN.zone.champs ? PLAN.zone : null, Dz = Z ? Z.champs(x, z) : null, v = Dz && Dz.kr >= 0 ? Z.voies[Dz.kr] : null; return v && v.genre === "petite" ? C.petite : C.principale; }   // (10/12, Kiki) un seul goudron pour toutes les routes
  if (t > 16.5 && t < 17.5) return ux > .5 ? S.accotement.petite : S.accotement.principale;   // le gravier clair des deux routes   // l'accotement : gris-vert d'une petite route, gravier de la grande
  if (t > 17.5 && t < 18.5) return ux < .55 ? S.reprises.sombre : S.reprises.claire;   // une plaque reprise
  if ((t > 13.5 && t < 14.5) || (t > 18.5 && t < 19.5)) return _preBD(x, z);   // l'herbe du milieu d'un chemin
  if (t > 19.5 && t < 20.5) { if (!Array.isArray(S.terre)) return bdDerive(S.terre, x, z); const vk = Math.floor(ux / 2); return S.terre[vk % S.terre.length]; }   // (10/12, Kiki : deux chemins qui se rejoignent n'avaient pas la même terre) une seule terre, qui dérive selon l'endroit   // l'ocre clair des images
  if (t > 20.5 && t < 21.5) return S.terre_mouillee;   // la terre mouillée
  if (t > 9.5 && t < 10.5) return Array.isArray(S.terre) ? S.terre[0] : bdDerive(S.terre, x, z);
  if (t > 1.5 && t < 2.5 && S.berge && typeof PLAN !== "undefined" && PLAN && PLAN.zone && PLAN.zone.eaux.length && PLAN.zone.eauEn(x, z).e < 4) return S.berge.couleur;   // la pente de la berge, plus foncée que le pré (la bande du bord de l'eau)
  return null; }
/* (?monde=bd) des couleurs pétantes, « comme dans un jeu vidéo » : plus saturées, un peu plus claires */
function bdVif(c) { const l = .3 * c[0] + .59 * c[1] + .11 * c[2], vert = c[1] > c[0] * 1.08 && c[1] > c[2]; const v = c.map(v => Math.max(0, l + (v - l) * (vert ? 1.45 : 1.08))); if (vert) { v[0] *= .84; v[2] *= 1.05; } return v.map(x => Math.min(x, .72)); }   // le vert un peu moins jaune (le soleil de fin d'après-midi le dore déjà)
function couleurZone(t, ux, uy, x, z) {
  let c, k = 1; CUIT_BORD[0] = CUIT_BORD[1] = -1;
  if (t < .5) { c = DA_CEL ? [.17, .2, .27] : [.37, .375, .39];   // (cel) la chaussée bleu nuit de la cible
  k = (.92 + .16 * cuitVb(x / 7 + 4, z / 7 + 4)) * (cuitVb(x / 11 + 9, z / 3 + 9) > .8 ? .92 : 1); }
  else if (t < 1.5) { c = cuitVb(x / 8 + 2, z / 8 + 2) > .56 ? (DA_CEL ? [.82, .735, .635] : [.785, .765, .722]) : (DA_CEL ? [.85, .765, .66] : [.815, .796, .755]); /* (cel) le trottoir crème */ k = .972 + .056 * cuitVb(x / 1.9 + 5, z / 1.9 + 5); }
  else if (t < 2.5) c = [.877, .857, .818];
  else if (t < 3.5) c = [.55, .54, .51];
  else if (t < 4.5) { c = cuitVb(x / 6, z / 6) > .56 ? [.80, .68, .49] : [.85, .735, .545]; k = .95 + .1 * cuitVb(x / 1.7 + 3, z / 1.7 + 3); }
  else if (t < 5.5) c = [.62, .52, .36];
  else if (t < 6.5) { c = _mel([.72, .68, .6125], [.53, .5, .45], .14); k = .96 + .08 * cuitVb(x / 9, z / 9); }   // une place pavée : la pierre et ses joints mêlés
  else if (t < 7.5) c = [.93, .92, .88];
  else if (t < 8.5) { c = [.60, .59, .57]; k = .95 + .08 * cuitVb(x * 1.3, z * 1.3); }
  else if (t > 16.5 && t < 17.5) {   // (9/12, le monde nu) l'accotement (zone.js, ACCOT_GENRE) : un bord doucement effiloché, sans trous ; gravier gris sur la grande route, entre le gris et le vert sur une petite (ux = 1 : Kiki, « une couleur entre les deux »)
    CUIT_BORD[0] = uy - .1 + (cuitVb(x / 1.6 + 8, z / 1.6 + 8) - .5) * .3;
    const g = cuitVb(x / 2.2 + 1, z / 2.2 + 5); c = ux > .5 ? _mel([.53, .54, .47], [.50, .58, .37], _sst(.3, .75, g)) : _mel([.37, .38, .40], [.41, .43, .39], _sst(.45, .85, g)); /* (Kiki, 9/12 : plus foncé, « comme la route ») */ k = .96 + .08 * cuitVb(x * 1.7 + 4, z * 1.7 + 2); }
  else if (t > 17.5 && t < 18.5) { c = ux < .55 ? (DA_CEL ? [.14, .165, .225] : [.32, .325, .34]) : (DA_CEL ? [.20, .225, .285] : [.41, .415, .425]); k = .96 + .08 * ((ux * 7.3) % 1); }   // une plaque de goudron reprise : plus sombre (neuve) ou plus claire (usée), un ton par plaque
  else if (t > 20.5 && t < 21.5) {   /* (9/12, étape 5) la terre mouillée au ras de l'eau (zone_mailles.js) : uy = la hauteur au-dessus de l'eau ; coupée net, ondulée, de 10 à 40 cm de haut */
    CUIT_BORD[0] = uy - .22 + (cuitVb(x / 2.3 + 4, z / 2.3 + 9) - .5) * .3; c = _mel([.38, .30, .22], [.46, .38, .28], _sst(.0, .2, uy)); k = .94 + .12 * cuitVb(x * 1.4 + 2, z * 1.4 + 6); }
  else if (t > 18.5 && t < 20.5) {   /* (9/12, le monde nu, étape 3) un chemin de terre à lt (zone_mailles.js) : 19, l'herbe du milieu, du même vert que le pré autour ; 20, la terre, au bord net et ondulé */
    const pre = typeof PLAN !== "undefined" && PLAN && PLAN.zone && PLAN.zone.tonHerbe ? PLAN.zone.tonHerbe(x, z) : [.50, .66, .31];
    if (t < 19.5) { const m = (cuitVb(x * 1.3 + 3, z * 1.3 + 3) - .5) * .3; CUIT_BORD[0] = uy - .65 + m; CUIT_BORD[1] = .25 - uy + m; c = _mel(pre, [.62, .58, .40], .12 * cuitVb(x / 1.5, z / 1.5)); }
    else { const bord = uy + (cuitVb(x * 1.1 + 8, z * 1.1 + 8) - .5) * .7; CUIT_BORD[0] = bord;
      /* (Kiki, 9/12 : « plus marron, comme de la terre », et pas tous le même marron) : la teinte d'un chemin tirée de son numéro (ux), des taches plus sombres (la boue) */
      const vk = Math.floor(ux / 2), bois = ux - vk * 2, T = [[.43, .32, .22], [.41, .32, .24], [.46, .34, .23], [.40, .32, .25], [.45, .36, .27], [.42, .30, .21], [.44, .35, .26]][vk % 7];
      c = _mel(T, [T[0] * .82, T[1] * .8, T[2] * .8], _sst(.42, .66, cuitVb(x / 4.5 + 1, z / 4.5 + 1))); k = .95 + .1 * cuitVb(x / 1.3 + 3, z / 1.3 + 3); c = _mel(c, [.36, .27, .19], .42 * bois);
      } }   /* (Kiki, 9/12 : plus beau « bien dessiné ») plus de dégradé vers le pré : un bord net et ondulé */
  else if (t > 15.5) { c = _mel([.66, .615, .5375], [.44, .41, .36], .09);   // le mur d'un quai, et sa frange d'algues au ras de l'eau
    c = _mel(c, [.36, .40, .30], .75 * (1 - _sst(.06, .62, uy + (cuitVb(ux * 1.4 + 5, uy * .6 + 5) - .5) * .5))); }
  else if (t > 13.5 && t < 14.5) { const m = (cuitVb(x * 1.3 + 3, z * 1.3 + 3) - .5) * .3; CUIT_BORD[0] = uy - .65 + m; CUIT_BORD[1] = .25 - uy + m; c = SOLS_PILOTE ? tonParcelle(x, z) : cuitVb(x / 2.1, z / 2.1) > .5 ? [.50, .66, .31] : [.56, .72, .34]; }
  else if (t > 11.5) { c = cuitVb(x / 4 + 3, z / 4 + 3) > .55 ? [.70, .445, .37] : [.735, .475, .395]; if (t > 12.5 && t < 13.5) k = .97; }   // (le liseré blanc du bord : au sommet, il bavait en dégradé rose)
  else if (t > 9.5) { const bord = t > 10.5 ? -1 : uy + (cuitVb(x * 1.1 + 8, z * 1.1 + 8) - .5) * .55; CUIT_BORD[0] = bord;
    c = _mel([.745, .60, .425], [.69, .545, .375], _sst(.4, .62, cuitVb(x / 5 + 1, z / 5 + 1))); k = .95 + .1 * cuitVb(x / 1.3 + 3, z / 1.3 + 3);
    c = _mel(c, [.545, .425, .30], .42 * ux); const f = _sst(-.5, .05, bord); c = [c[0] * (1 - .14 * f), c[1] * (1 - .1 * f), c[2] * (1 - .22 * f)]; }
  else { c = [.44, .445, .455]; k = .95 + .08 * cuitVb(x / 5, z / 5); }
  if (MONDE_BD) { const f = bdPlat(t, ux, x, z); if (f) c = f; k = 1;
    /* (Kiki, 9/12) le trait est plus fin quand la voie est plus petite : il vient de vB.x seul (cuisson.js, CUIT_FS), on étire sa pente */
    /* le contour d'un accotement et d'un chemin : le même bord ondulé (_bdN), le trait est celui de la terre (posée dessus), l'accotement 2 cm dedans, sous le trait */
    const N = (cuitVb(x * 1.1 + 8, z * 1.1 + 8) - .5) * .55, Dz = typeof PLAN !== "undefined" && PLAN && PLAN.zone && PLAN.zone.champs && t > 9.5 && t < 20.5 ? PLAN.zone.champs(x, z) : null;
    if (t > 16.5 && t < 17.5) { { CUIT_BORD[0] = .1 + (uy + N + .01 - .1) * 1.5; CUIT_BORD[1] = -1; } }   // la grande route : une bande d'encre de 8 cm ; une petite : son gris et son trait, du même bord ondulé que la terre (au débouché d'un chemin, il tourne avec lui)
    else if ((t > 9.5 && t < 10.5) || (t > 19.5 && t < 20.5)) {   // la terre : trait fin dehors ; près d'une route, elle s'efface en points sur l'accotement (CUIT_FS)
      const princ = Dz && Dz.kr >= 0 && PLAN.zone.voies && PLAN.zone.voies[Dz.kr] && PLAN.zone.voies[Dz.kr].genre === "principale" && Dz.ar < Dz.ct;
      if (t < 10.5 && princ) { CUIT_BORD[0] = 1; CUIT_BORD[1] = -1; }   // le long de la grande route : rien (sa bande d'encre)
      else {   /* (Kiki, 9/12) la terre n'a plus de trait à elle : le contour est celui de l'accotement, posé sous tout le chemin (zone.js), qui tourne au débouché ;
           la terre s'arrête juste dedans ; près de la route, 1 m de gris, puis elle arrive en points sur 1,6 m */
        CUIT_BORD[0] = .1 + (uy + N + .03 - .1) * 1.5; const h = Dz ? 1 - Math.min(1, Math.max(0, (Dz.f - 1) / 1.6)) : 0; CUIT_BORD[1] = -1.95 + .8 * h; } }
    else if (t > 18.5 && t < 19.5) { CUIT_BORD[0] = -.5; CUIT_BORD[1] = -1.95 + .8 * Math.min(1, ux); }   // son herbe du milieu (zone_mailles.js) : sans trait, ses bords en points (ux : 0 dedans, 1 au bord)
  }   // (?monde=bd) un aplat par surface : aucune tache, aucun grain
  return [c[0] * k, c[1] * k, c[2] * k];
}

/* 1 et 2 : la grille et les ombres (L : les maillages du monde fixe, avant qu'ils soient figés). La grille couvre la piste et 70 m autour
   (au-delà, l'ombre ne compte plus : on est dans la brume), plus, du côté du soleil, de quoi y faire tomber l'ombre de ce qui est plus loin. */
async function cuissonPreparer(L, cede) {
  const t0 = performance.now(), S = SOLEIL, hs = Math.hypot(S.x, S.z) || 1, DX = S.x / hs, DZ = S.z / hs, TAN = Math.max(S.y / hs, .02);
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (let i = 0; i < PISTE.N; i++) { x0 = Math.min(x0, PISTE.X[i]); x1 = Math.max(x1, PISTE.X[i]); z0 = Math.min(z0, PISTE.Z[i]); z1 = Math.max(z1, PISTE.Z[i]); }
  const R = 70; let ymin = Infinity, ymax = -Infinity;
  const bb = new THREE.Box3(), b = new THREE.Box3();
  for (const o of L) { o.updateWorldMatrix(true, false); if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); b.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld);
    if (b.max.x < x0 - R - 120 || b.min.x > x1 + R + 120 || b.max.z < z0 - R - 120 || b.min.z > z1 + R + 120) continue; ymin = Math.min(ymin, b.min.y); ymax = Math.max(ymax, b.max.y); if (FAIT_OMBRE.test(o.name)) bb.union(b); }
  if (bb.isEmpty() || !OMBRES_PORTEES) { CUISSON.pret = true; return; }
  const marge = Math.min(110, Math.max(0, bb.max.y - Math.max(ymin, bb.min.y)) / TAN + 4);
  let u0 = Infinity, u1 = -Infinity, w0 = Infinity, w1 = -Infinity;
  for (const x of [x0 - R, x1 + R]) for (const z of [z0 - R, z1 + R]) { const u = x * DX + z * DZ, w = -x * DZ + z * DX; u0 = Math.min(u0, u); u1 = Math.max(u1, u); w0 = Math.min(w0, w); w1 = Math.max(w1, w); }
  u1 += marge;   // du côté du soleil : ce qui fait de l'ombre sur la piste depuis plus loin
  let cs = +(PARAMS.get("cuit_case") || .75); while ((u1 - u0) * (w1 - w0) / (cs * cs) > 2.6e6 || (u1 - u0) / cs > 4000 || (w1 - w0) / cs > 4000) cs *= 1.15;
  const NU = Math.ceil((u1 - u0) / cs) + 2, NW = Math.ceil((w1 - w0) / cs) + 2, N = NU * NW;
  const OB = new Float32Array(N).fill(1e9), OT = new Float32Array(N).fill(-1e9);
  const CG = 4, GU = Math.ceil(NU * cs / CG) + 1, GW = Math.ceil(NW * cs / CG) + 1, G = new Float32Array(GU * GW).fill(1e9);   // le sol : le plus bas, par cases de 4 m
  const pas = cs * .7, X = new Float32Array(9);
  let tc = performance.now(), points = 0, tsol = 0;
  for (const o of L) { const tm = performance.now();
    const g = o.geometry, P = g.attributes.position; if (!P || P.itemSize !== 3 || !(P.array instanceof Float32Array)) continue;
    o.updateWorldMatrix(true, false);
    const ombre = FAIT_OMBRE.test(o.name), A = P.array, I = g.index ? g.index.array : null, e = o.matrixWorld.elements;
    if (!ombre && o.matrixWorld.equals(_NEUTRE)) {   // le sol, déjà en coordonnées du monde
      for (let v = 0; v < P.count * 3; v += 9) { const wx = A[v], wy = A[v + 1], wz = A[v + 2];
        const iu = Math.floor((wx * DX + wz * DZ - u0) / CG), iw = Math.floor((-wx * DZ + wz * DX - w0) / CG); if (iu < 0 || iw < 0 || iu >= GU || iw >= GW) continue; const k = iu * GW + iw; if (wy < G[k]) G[k] = wy; }
      tsol += performance.now() - tm; continue; }
    if (!ombre) {   // le sol : un sommet sur trois (chaque coin y est six fois), dans la grille de 4 m
      for (let v = 0; v < P.count * 3; v += 9) { const x = A[v], y = A[v + 1], z = A[v + 2], wx = e[0] * x + e[4] * y + e[8] * z + e[12], wy = e[1] * x + e[5] * y + e[9] * z + e[13], wz = e[2] * x + e[6] * y + e[10] * z + e[14];
        const iu = Math.floor((wx * DX + wz * DZ - u0) / CG), iw = Math.floor((-wx * DZ + wz * DX - w0) / CG); if (iu < 0 || iw < 0 || iu >= GU || iw >= GW) continue; const k = iu * GW + iw; if (wy < G[k]) G[k] = wy; }
      tsol += performance.now() - tm; continue; }
    const n = I ? I.length : P.count;
    for (let t = 0; t + 2 < n; t += 3) {   // ce qui fait de l'ombre : chaque triangle, des points tous les demi-côtés de case ; leur case garde le plus bas et le plus haut
      for (let c = 0; c < 3; c++) { const v = (I ? I[t + c] : t + c) * 3, x = A[v], y = A[v + 1], z = A[v + 2];
        const wx = e[0] * x + e[4] * y + e[8] * z + e[12], wy = e[1] * x + e[5] * y + e[9] * z + e[13], wz = e[2] * x + e[6] * y + e[10] * z + e[14];
        X[c * 3] = (wx * DX + wz * DZ - u0) / cs; X[c * 3 + 1] = (-wx * DZ + wz * DX - w0) / cs; X[c * 3 + 2] = wy; }
      if (Math.max(X[0], X[3], X[6]) < 0 || Math.min(X[0], X[3], X[6]) >= NU || Math.max(X[1], X[4], X[7]) < 0 || Math.min(X[1], X[4], X[7]) >= NW) continue;
      const lab = Math.sqrt((X[3] - X[0]) ** 2 + (X[4] - X[1]) ** 2) * cs, lac = Math.sqrt((X[6] - X[0]) ** 2 + (X[7] - X[1]) ** 2) * cs, lbc = Math.sqrt((X[6] - X[3]) ** 2 + (X[7] - X[4]) ** 2) * cs;
      if (lab < pas && lac < pas && lbc < pas) {   // un petit triangle (presque tous) : ses trois coins
        for (let c = 0; c < 9; c += 3) { const iu = Math.floor(X[c]), iw = Math.floor(X[c + 1]); if (iu < 0 || iw < 0 || iu >= NU || iw >= NW) continue; const k = iu * NW + iw, py = X[c + 2]; if (py < OB[k]) OB[k] = py; if (py > OT[k]) OT[k] = py; }
        points += 3; continue; }
      // depuis le coin dont les deux côtés font le moins de points (un mur vertical : une rangée le long du mur, pas un carré)
      let o0 = 0, m1 = Math.ceil(lab / pas), m2 = Math.ceil(lac / pas);
      if (Math.ceil(lab / pas) * Math.ceil(lbc / pas) < m1 * m2) { o0 = 3; m1 = Math.ceil(lab / pas); m2 = Math.ceil(lbc / pas); }
      if (Math.ceil(lac / pas) * Math.ceil(lbc / pas) < m1 * m2) { o0 = 6; m1 = Math.ceil(lac / pas); m2 = Math.ceil(lbc / pas); }
      const o1 = o0 === 0 ? 3 : 0, o2 = o0 === 6 ? 3 : 6; m1 = Math.min(400, Math.max(1, m1)); m2 = Math.min(400, Math.max(1, m2));
      for (let i = 0; i <= m1; i++) { const a = i / m1; for (let j = 0, jm = Math.floor(m2 * (1 - a) + 1e-6); j <= jm; j++) { const c2 = j / m2;
        const iu = Math.floor(X[o0] + (X[o1] - X[o0]) * a + (X[o2] - X[o0]) * c2), iw = Math.floor(X[o0 + 1] + (X[o1 + 1] - X[o0 + 1]) * a + (X[o2 + 1] - X[o0 + 1]) * c2); if (iu < 0 || iw < 0 || iu >= NU || iw >= NW) continue;
        const py = X[o0 + 2] + (X[o1 + 2] - X[o0 + 2]) * a + (X[o2 + 2] - X[o0 + 2]) * c2, k = iu * NW + iw; if (py < OB[k]) OB[k] = py; if (py > OT[k]) OT[k] = py; points++; } }
    }
    if (cede && performance.now() - tc > TRANCHE) { await cede(); tc = performance.now(); }
  }
  const t1 = performance.now();
  // les tranches d'ombre, depuis le côté du soleil, rangées sur 16 bits (h0 + valeur × dh) dans l'image d'ombre ; une case sans ombre : le bas au plus haut, le haut au plus bas
  const h0 = Math.min(ymin, bb.min.y) - 2, dh = (Math.max(ymax, bb.max.y) + 2 - h0) / 65535, IMG = new Uint8Array(N * 4);
  for (let k = 0; k < N; k++) { IMG[k * 4] = 255; IMG[k * 4 + 1] = 255; }
  let LO = new Float32Array(NW).fill(1e9), HI = new Float32Array(NW).fill(-1e9), LO2 = new Float32Array(NW), HI2 = new Float32Array(NW);
  const chute = cs * TAN; let gmin = 1e9; for (let k = 0; k < G.length; k++) if (G[k] < gmin) gmin = G[k];   // un sol pas encore construit (loin du départ) : le plus bas connu
  for (let iu = NU - 2; iu >= 0; iu--) {
    const r1 = (iu + 1) * NW, gr = Math.floor(iu * cs / CG) * GW;
    for (let iw = 0; iw < NW; iw++) { let lo = Math.min(LO[iw], OB[r1 + iw]), hi = Math.max(HI[iw], OT[r1 + iw]); LO2[iw] = 1e9; HI2[iw] = -1e9; if (hi < lo) continue;
      lo -= chute; hi -= chute; const gk = G[gr + Math.floor(iw * cs / CG)], plancher = (gk < 1e8 ? gk : gmin < 1e8 ? gmin : -1e9) - .5; if (hi < plancher) continue; if (lo < plancher) lo = plancher;
      LO2[iw] = lo; HI2[iw] = hi; const k = (iu * NW + iw) * 4, a = Math.max(0, Math.min(65535, Math.round((lo - h0) / dh))), c = Math.max(0, Math.min(65535, Math.round((hi - h0) / dh)));
      IMG[k] = a >> 8; IMG[k + 1] = a & 255; IMG[k + 2] = c >> 8; IMG[k + 3] = c & 255; }
    let s = LO; LO = LO2; LO2 = s; s = HI; HI = HI2; HI2 = s;
  }
  const tex = new THREE.DataTexture(IMG, NW, NU, THREE.RGBAFormat); tex.magFilter = tex.minFilter = THREE.NearestFilter; tex.generateMipmaps = false; tex.needsUpdate = true;
  CUIT_U.uOmbre.value = tex; CUIT_U.uOm.value.set(DX, DZ, u0, w0); CUIT_U.uOg.value.set(1 / cs, 1 / NU, 1 / NW, 0); CUIT_U.uOh.value.set(h0, dh); CUIT_U.uOk.value.set(65280 * dh * 2.7778, 255 * dh * 2.7778);
  Object.assign(CUISSON, {pret: true, cases: N, points, cs, NU, NW, u0, w0, DX, DZ, OB, OT, G, CG, GU, GW, IMG, h0, dh});
  CUISSON.ms.grille = Math.round(t1 - t0); CUISSON.ms.sol = Math.round(tsol); CUISSON.ms.ombres = Math.round(performance.now() - t1);
}
/* 1 = au soleil, 0 = à l'ombre : le même calcul que le pixel (les quatre cases autour, mêlées) ; pousse : en cases, vers le soleil (un mur ne se fait pas d'ombre) */
function cuitSoleil(x, y, z, pousse) {
  const C = CUISSON, I = C.IMG; if (!I) return 1;
  const u = (x * C.DX + z * C.DZ - C.u0) / C.cs + pousse - .5, w = (-x * C.DZ + z * C.DX - C.w0) / C.cs - .5, iu = Math.floor(u), iw = Math.floor(w), fu = u - iu, fw = w - iw, yy = y + .25;
  if (iu < 0 || iw < 0 || iu + 1 >= C.NU || iw + 1 >= C.NW) return 1;
  const h0 = C.h0, dh = C.dh, l = C.NW * 4, k0 = (iu * C.NW + iw) * 4; let s = 0;
  for (let q = 0; q < 4; q++) { const k = k0 + (q & 1 ? 4 : 0) + (q & 2 ? l : 0), lo = h0 + (I[k] * 256 + I[k + 1]) * dh, hi = h0 + (I[k + 2] * 256 + I[k + 3]) * dh;
    if (hi < lo || yy < lo - .18 || yy > hi + .18) continue;
    let a = (yy - lo + .18) / .36; a = a >= 1 ? 1 : a * a * (3 - 2 * a); let b = (yy - hi + .18) / .36; b = b <= 0 ? 0 : b >= 1 ? 1 : b * b * (3 - 2 * b);
    s += (q & 2 ? fu : 1 - fu) * (q & 1 ? fw : 1 - fw) * a * (1 - b); }
  return 1 - s;
}
const _AUT_U = [], _AUT_W = [];
for (let a = 0; a < 8; a++) { _AUT_U.push(Math.cos(a * Math.PI / 4) * 1.1); _AUT_W.push(Math.sin(a * Math.PI / 4) * 1.1); }
/* le sol tout contre un mur s'assombrit un peu (le pied des façades, des murets, des troncs) */
function cuitContact(x, y, z) {
  const C = CUISSON, OT = C.OT, OB = C.OB; if (!OT) return 1;
  const u = (x * C.DX + z * C.DZ - C.u0) / C.cs, w = (-x * C.DZ + z * C.DX - C.w0) / C.cs, NU = C.NU, NW = C.NW, ic = 1 / C.cs; let n = 0;
  for (let a = 0; a < 8; a++) { const iu = Math.floor(u + _AUT_U[a] * ic), iw = Math.floor(w + _AUT_W[a] * ic); if (iu < 0 || iw < 0 || iu >= NU || iw >= NW) continue;
    const k = iu * NW + iw; if (OT[k] > y + .7 && OB[k] < y + 1.2) n++; }
  return 1 - Math.min(.26, n * .06);
}
function cuitSol(x, z) { const C = CUISSON; if (!C.G) return -1e9; const iu = Math.floor((x * C.DX + z * C.DZ - C.u0) / C.CG), iw = Math.floor((-x * C.DZ + z * C.DX - C.w0) / C.CG);
  if (iu < 0 || iw < 0 || iu >= C.GU || iw >= C.GW) return -1e9; const g = C.G[iu * C.GW + iw]; return g < 1e8 ? g : -1e9; }
function cuissonFinir() { CUISSON.OB = CUISSON.OT = null; }   // la grille des occupants ne sert plus (la mémoire du vélo) ; l'image d'ombre reste (les morceaux construits plus tard)
const cuitDoux = v => v <= .78 ? v : 1 - .22 * Math.exp(-(v - .78) / .22);   // le haut adouci : une façade blanche au soleil reste une façade, pas une tache blanche

/* 3 : un maillage du monde fixe, cuit → {g, m} (sa nouvelle géométrie et MAT_CUIT), ou null s'il garde son matériau (l'eau, la piste…) */
const _BASE = new Float32Array(3);
function cuireMaille(o) {
  const m = o.material, zone = typeof MAT_ZONE !== "undefined" && MAT_ZONE && (m === MAT_ZONE || m === MAT_ZONE_PEINT);
  if (!(m === MAT_MONDE || m === MAT_ABRI || zone)) return null;
  const g = o.geometry, P = g.attributes.position, Nn = g.attributes.normal;
  if (!P || !Nn || P.itemSize !== 3 || !(P.array instanceof Float32Array)) return null;
  const n = P.count, A = P.array, NA = Nn.array, Co = g.attributes.color ? g.attributes.color.array : null, Ma = g.attributes.mat ? g.attributes.mat.array : null;
  const T = zone && g.attributes.aT ? g.attributes.aT.array : null, U = zone && g.attributes.aU ? g.attributes.aU.array : null;
  if (!zone && !Co) return null;
  o.updateWorldMatrix(true, false); const e = o.matrixWorld.elements;
  const t0 = performance.now(), K = CUIT, RB = K.rebond.map(v => v * K.cielK * K.expo), DC = K.ciel.map((v, c) => (v - K.rebond[c]) * K.cielK * K.expo), SK = K.soleil.map(v => v * K.soleilK * K.expo);
  const S = SOLEIL, OM = new Uint8Array(n * 4), SO = new Uint8Array(n * 4), cs = CUISSON.cs || 1, B = _BASE;
  const PL = SOL_APLATS && (m === MAT_ZONE_PEINT || (zone && o.name !== "plan-mur") || o.name === "terrain" || o.name === "plan-herbe") ? new Uint8Array(n) : null;   // (sol en aplats) le « à plat » de chaque sommet
  let BO = null;
  const C = CUISSON, TRI = OMBRE_TRI && C.IMG, AV = g.attributes.aVent && EFFETS.vent ? g.attributes.aVent : null, UU = TRI ? new Float32Array(n * 3) : null, DD = TRI ? new Uint8Array(n) : null;
  for (let i = 0; i < n; i++) {
    const x0 = A[i * 3], y0 = A[i * 3 + 1], z0 = A[i * 3 + 2];
    const x = e[0] * x0 + e[4] * y0 + e[8] * z0 + e[12], y = e[1] * x0 + e[5] * y0 + e[9] * z0 + e[13], z = e[2] * x0 + e[6] * y0 + e[10] * z0 + e[14];
    let nx = e[0] * NA[i * 3] + e[4] * NA[i * 3 + 1] + e[8] * NA[i * 3 + 2], ny = e[1] * NA[i * 3] + e[5] * NA[i * 3 + 1] + e[9] * NA[i * 3 + 2], nz = e[2] * NA[i * 3] + e[6] * NA[i * 3 + 1] + e[10] * NA[i * 3 + 2];
    const nl = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1; nx /= nl; ny /= nl; nz /= nl;
    if (PL) PL[i] = Math.round(_sst(.75, .9, Math.abs(ny)) * 255);
    if (zone) { const c = couleurZone(T ? T[i] : 0, U ? U[i * 2] : 0, U ? U[i * 2 + 1] : 0, x, z); B[0] = c[0]; B[1] = c[1]; B[2] = c[2];
      if (CUIT_BORD[0] > -.9 || (MONDE_BD && CUIT_BORD[1] !== -1)) { if (!BO) BO = new Float32Array(n * 2).fill(-1); BO[i * 2] = CUIT_BORD[0]; BO[i * 2 + 1] = CUIT_BORD[1]; } }
    else { B[0] = Co[i * 3]; B[1] = Co[i * 3 + 1]; B[2] = Co[i * 3 + 2];
      if (MONDE_BD && o.name === "terrain") { const L = styleMonde().sol_loin; if (B[1] >= B[0] * .95 && B[1] > B[2]) { B[0] = L.herbe[0]; B[1] = L.herbe[1]; B[2] = L.herbe[2]; } else if (B[0] > B[2] * 1.4) { B[0] = L.champ[0]; B[1] = L.champ[1]; B[2] = L.champ[2]; } }   // (?monde=bd) le sol au-delà du bourg : les mêmes aplats que le pré, plus de taches ni de fondus
    }
    
    const mv = Ma ? Ma[i] : 2, o4 = i * 4;
    if (mv > 3.5 && mv < 4.5) { for (let c = 0; c < 3; c++) OM[o4 + c] = SO[o4 + c] = Math.round(Math.min(1, B[c]) * 255); OM[o4 + 3] = 255; continue; }   // ce qui brille de soi-même (cristal, lave)
    const d = Math.max(0, nx * S.x + ny * S.y + nz * S.z), h = ny * .5 + .5, mur = Math.abs(ny) < .7;
    /* (9/12) le feuillage (ce que le vent fait bouger) : lu 2,6 cases plus près du soleil, sinon toute la couronne était dans sa propre ombre
       (les arbres sortaient vert olive) ; son ombre portée sur le sol et les murs ne change pas */
    const fol = AV && AV.array[i * AV.itemSize] > 0, sh = d > 0 ? cuitSoleil(x, y, z, fol ? 2.6 : mur ? .75 : 0) : 1;
    let ao = 1;
    if (MONDE_BD) { const sol0 = !FAIT_OMBRE.test(o.name), lit = d > .1 || (!OMBRES_PORTEES && sol0) ? 1 : 0, doux = !OMBRES_PORTEES ? .6 : 0; for (let c = 0; c < 3; c++) { const amb = RB[c] + DC[c] * .75 + SK[c] * .55 * doux * (1 - lit), sol = SK[c] * .55 * lit;   /* (10/12, Kiki, après son tour : une « tache » foncée sur une colline, une bande noire au bord du pont, un parapet gris et l'autre beige) sans ombres portées, le sol n'a plus jamais de ton d'ombre (chaussée, bords, herbe, collines : le relief se lit par les bandes du pré et les silhouettes) ; les ouvrages gardent deux tons, proches */
        let v = B[c] * amb; OM[o4 + c] = (v <= .78 ? v : 1 - .22 * Math.exp(-(v - .78) / .22)) * 255 + .5; v = B[c] * (amb + sol); SO[o4 + c] = (v <= .78 ? v : 1 - .22 * Math.exp(-(v - .78) / .22)) * 255 + .5; }
      OM[o4 + 3] = Math.round((lit ? sh : 0) * 255); SO[o4 + 3] = mur && d > 0 ? 2 : 0;
      if (TRI) { UU[i * 3] = (x * C.DX + z * C.DZ - C.u0) / C.cs + (mur && d > 0 ? .75 : 0) - .5; UU[i * 3 + 1] = (-x * C.DZ + z * C.DX - C.w0) / C.cs - .5; UU[i * 3 + 2] = y + .25; DD[i] = d > 0 ? 1 : 0; }
      continue; }
    if (ny > .5) ao = cuitContact(x, y, z);
    else if (Math.abs(ny) < .5) { const sol = cuitSol(x, z); if (sol > -1e8) ao = .8 + .2 * _sst(0, 1.2, y - sol); }   // le pied d'un mur
    for (let c = 0; c < 3; c++) { const amb = (RB[c] + DC[c] * h) * ao, sol = SK[c] * d * ao;
      let v = B[c] * amb; OM[o4 + c] = (v <= .78 ? v : 1 - .22 * Math.exp(-(v - .78) / .22)) * 255 + .5;
      v = B[c] * (amb + sol); SO[o4 + c] = (v <= .78 ? v : 1 - .22 * Math.exp(-(v - .78) / .22)) * 255 + .5; }
    OM[o4 + 3] = Math.round(sh * 255); SO[o4 + 3] = mur && d > 0 ? 2 : 0;
    if (TRI) { UU[i * 3] = (x * C.DX + z * C.DZ - C.u0) / C.cs + (mur && d > 0 ? .75 : 0) - .5; UU[i * 3 + 1] = (-x * C.DZ + z * C.DX - C.w0) / C.cs - .5; UU[i * 3 + 2] = y + .25; DD[i] = d > 0 ? 1 : 0; }
  }
  // (9/12) les sommets des triangles où l'ombre peut changer (voir OMBRE_TRI) : bit 1 de aSoleil.a (0, 1, 2, 3 → × 85) ; sans OMBRE_TRI, partout
  { const E = new Uint8Array(n); if (!TRI) E.fill(1); else { const I = g.index ? g.index.array : null, nt = I ? I.length : n, IM = C.IMG, VA = AV ? AV.array : null, VS = AV ? AV.itemSize : 0, NW = C.NW, NU = C.NU, h0 = C.h0, dh = C.dh;
      for (let t = 0; t + 2 < nt; t += 3) { const a = I ? I[t] : t, b = I ? I[t + 1] : t + 1, c = I ? I[t + 2] : t + 2;
        if (!(DD[a] | DD[b] | DD[c])) continue;   // tourné à l'opposé du soleil : l'ombre n'y change rien
        // ce que le vent fait bouger : la case élargie de son plus grand balancement (2 × 1,18 × aVent.x de côté, 0,28 × aVent.x vers le bas : effets.js)
        const v = VA ? Math.max(VA[a * VS], VA[b * VS], VA[c * VS], 0) : 0, mu = v * 2.36 / C.cs + .01;
        const u0 = Math.floor(Math.min(UU[a * 3], UU[b * 3], UU[c * 3]) - mu), u1 = Math.floor(Math.max(UU[a * 3], UU[b * 3], UU[c * 3]) + mu) + 1;
        const w0 = Math.floor(Math.min(UU[a * 3 + 1], UU[b * 3 + 1], UU[c * 3 + 1]) - mu), w1 = Math.floor(Math.max(UU[a * 3 + 1], UU[b * 3 + 1], UU[c * 3 + 1]) + mu) + 1;
        const ya = Math.min(UU[a * 3 + 2], UU[b * 3 + 2], UU[c * 3 + 2]) - v * .29, yb = Math.max(UU[a * 3 + 2], UU[b * 3 + 2], UU[c * 3 + 2]);
        let var_ = u0 < 0 || w0 < 0 || u1 >= NU || w1 >= NW || (u1 - u0) * (w1 - w0) > 4096, etat = -1;
        for (let iu = u0; iu <= u1 && !var_; iu++) for (let iw = w0; iw <= w1; iw++) { const k = (iu * NW + iw) * 4, lo = h0 + (IM[k] * 256 + IM[k + 1]) * dh, hi = h0 + (IM[k + 2] * 256 + IM[k + 3]) * dh;
          const e = hi < lo || yb < lo - .18 || ya > hi + .18 ? 0 : ya >= lo + .18 && yb <= hi - .18 ? 1 : 2;
          if (e === 2 || (etat >= 0 && e !== etat)) { var_ = true; break; } etat = e; }
        // l'ombre des sommets doit déjà valoir partout ce que donne l'image (un sommet tourné à l'opposé du soleil garde 1, même à l'ombre)
        if (!var_ && etat >= 0) { const s = etat ? 0 : 255; if (OM[a * 4 + 3] !== s || OM[b * 4 + 3] !== s || OM[c * 4 + 3] !== s) var_ = true; }
        if (var_) E[a] = E[b] = E[c] = 1; }
      C.triVar = (C.triVar || 0) + E.reduce((s, v) => s + v, 0); C.triTot = (C.triTot || 0) + n; }
    if (AV) for (let i = 0; i < n; i++) if (AV.array[i * AV.itemSize] > 0) E[i] = 0;   // (9/12) le feuillage garde l'ombre de ses sommets (relue au pixel, elle retrouverait la couronne)
    for (let i = 0; i < n; i++) SO[i * 4 + 3] = (SO[i * 4 + 3] + E[i]) * 85; }
  const h2 = new THREE.BufferGeometry(); h2.setAttribute("position", P); h2.setAttribute("aOmbre", new THREE.BufferAttribute(OM, 4, true)); h2.setAttribute("aSoleil", new THREE.BufferAttribute(SO, 4, true));
  if (g.attributes.aVent) h2.setAttribute("aVent", g.attributes.aVent);
  if (BO) h2.setAttribute("aBord", new THREE.BufferAttribute(BO, 2));
  if (PL) h2.setAttribute("aPlat", new THREE.BufferAttribute(PL, 1, true));
  if (g.index) h2.setIndex(g.index);
  for (const gr of g.groups) h2.addGroup(gr.start, gr.count, gr.materialIndex);
  if (g.boundingSphere) h2.boundingSphere = g.boundingSphere.clone(); if (g.boundingBox) h2.boundingBox = g.boundingBox.clone();
  CUISSON.sommets += n; CUISSON.mailles++; CUISSON.ms.cuire = (CUISSON.ms.cuire || 0) + performance.now() - t0;
  if (BO) CUISSON.bords++;
  const sol = (zone && m !== MAT_ZONE_PEINT && o.name !== "plan-mur") || o.name === "terrain" || o.name === "plan-herbe";
  return {g: h2, m: m === MAT_ZONE_PEINT ? (BO ? MAT_CUIT_SOL_PEINT_BORD : MAT_CUIT_SOL_PEINT) : sol ? (BO ? MAT_CUIT_SOL_BORD : MAT_CUIT_SOL) : (BO ? MAT_CUIT_BORD : MAT_CUIT)};
}

/* ============ (9/12, phase 1, étape 2) LE COUREUR CUIT : éclairé comme le monde, et son grain de pixels ============
   Avant, le coureur et les pièces du vélo passaient par l'ancien matériau du monde (MAT_MONDE, MAT_COUREUR de figurine.js), tout calculé à
   chaque pixel (la lumière en paliers, six lampes, le motif, puis l'étalonnage par-dessus : ~2,4 ms sur le vélo pour l'étalonnage seul). Ici, tout
   est calculé à chaque SOMMET, avec la formule de la lumière cuite du monde (le même ciel bleuté, le même rebond chaud, le même soleil doré de fin
   d'après-midi, le même haut adouci), l'ombre des maisons et des arbres relue dans l'image d'ombre (le coureur passe à l'ombre d'une façade comme
   le sol), la brume, l'étalonnage et le vignetage. Le pixel ne fait qu'une lecture : le grain de pixels (Kiki, 9/12 : « reproduire ça sur le
   personnage principal », comme le sol C) : le motif de touffes de l'ancien Pathetico (DETAIL, lu sans lissage), cases de 3 cm (?grain_t=, en
   mètres), ± 8 % (?grain_c=, 0 : sans), fixé au corps (sa pose de repos, pas l'écran : il ne glisse pas), effacé au loin (12 à 25 m : jamais plus
   fin qu'un pixel). ?perso=0 : l'ancien matériau. */
const COUREUR_CUIT = CUIT.actif && PARAMS.get("perso") !== "0" ? (() => {
  const K = CUIT, v3 = a => ({value: new THREE.Vector3(...a)}), cas = +(PARAMS.get("grain_t") || .03);
  const U = Object.assign({}, CUIT_U, {uPR: v3(K.rebond.map(v => v * K.cielK * K.expo)), uPD: v3(K.ciel.map((v, c) => (v - K.rebond[c]) * K.cielK * K.expo)),
    uPS: v3(K.soleil.map(v => v * K.soleilK * K.expo)), uSoleil: {value: SOLEIL}, uGr: {value: DETAIL}, uGrC: {value: PARAMS.has("grain_c") ? +PARAMS.get("grain_c") : DEUX_TONS ? 0 : .3}, uGrT: {value: 1 / (64 * cas)}});
  const VS = peau => `#include <common>
    ${peau ? "#include <skinning_pars_vertex>" : ""}
    uniform vec3 uPR, uPD, uPS, uSoleil, uBrume, uSolB, uLueurB; uniform float uB0, uB1, uSombre, uLK; uniform sampler2D uOmbre; uniform vec4 uOm, uOg; uniform vec2 uOh, uOk;
    varying vec3 vC, vP; varying float vA, vK;${DEUX_TONS ? " varying vec3 vO; varying float vD;" : ""}${DA_CEL ? " attribute vec3 nLisse;" : ""}
    ${BRUME_DIR_GLSL}
    ${ETAL_GA_GLSL}
    ${VIG_SOMMET_GLSL}
    float dans(vec2 c, float y) { vec4 t = texture2D(uOmbre, c); return clamp(y - dot(t.rg, uOk) + .5, 0., 1.) * clamp(dot(t.ba, uOk) - y + .5, 0., 1.); }
    void main() {
      ${DA_CEL && peau ? "vec3 objectNormal = dot(nLisse, nLisse) > .5 ? nLisse : normal;   /* (cel) le corps : les normales lissées, la limite ombre / lumière en courbe, plus en facettes (le vélo garde les siennes : les tubes du guidon se zébraient) */" : "#include <beginnormal_vertex>"}
      ${peau ? "#include <skinbase_vertex>\n#include <skinnormal_vertex>" : ""}
      #include <begin_vertex>
      ${peau ? "#include <skinning_vertex>" : ""}
      vec3 n = normalize(mat3(modelMatrix) * objectNormal); vec4 w = modelMatrix * vec4(transformed, 1.); vec4 mv = viewMatrix * w;
      float d = max(dot(n, uSoleil), 0.), sh = 1.;
      if (uOg.x > 0. && d > 0.) { vec2 g = vec2((w.x * uOm.x + w.z * uOm.y - uOm.z) * uOg.x - .5, (w.z * uOm.x - w.x * uOm.y - uOm.w) * uOg.x - .5), i = floor(g), f = g - i, dd = uOg.zy, c = (i.yx + .5) * dd;
        float y = (w.y + .25 - uOh.x) * 2.7778;
        sh = 1. - mix(mix(dans(c, y), dans(c + vec2(dd.x, 0.), y), f.y), mix(dans(c + vec2(0., dd.y), y), dans(c + dd, y), f.y), f.x); }
      float z = -mv.z;
      ${DA_CEL ? `/* (9/12, au soir, d'après l'image cible) LE CEL SHADING : au soleil, la vraie couleur de la pièce (le rouge du maillot, la peau), à peine
         teintée par le soleil ; à l'ombre, la même plus sombre et bleutée ; ni étalonnage ni vignetage (le héros garde ses couleurs franches) ;
         la brume au loin comme le monde */
      vec3 sT = uPS / max(max(uPS.r, uPS.g), max(uPS.b, 1e-3));
      vec3 v = color * mix(vec3(1.), sT, .15), o = color * vec3(.66, .69, .84); vD = d * sh;
      float lv = dot(v, vec3(.3, .59, .11)); v += (1. - v) * vec3(.4, .4, .3) * lv * lv;   /* les couleurs claires (la peau) un peu plus lumineuses, comme la cible */
      vec3 b = brumeDir(w.xyz - cameraPosition); float f = smoothstep(uB0, uB1, z);
      vC = mix(v * uSombre, b, f); vO = mix(o * uSombre, b, f);
      gl_Position = projectionMatrix * mv;` : DEUX_TONS ? `/* (9/12) la ligne claire : deux aplats par couleur, au soleil et à l'ombre, la limite décidée au pixel (vD) ; le ciel ne dégrade plus du haut vers le bas */
      vec3 v = color * (uPR + uPD * .72 + uPS * .5), o = color * (uPR * 1.15 + uPD * .72);
      v = mix(v, 1. - .22 * exp(-(v - .78) / .22), step(.78, v)); vD = d * sh;
      vec3 b = brumeDir(w.xyz - cameraPosition); float f = smoothstep(uB0, uB1, z);
      vC = etalGA(mix(v * uSombre, b, f)); vO = etalGA(mix(o * uSombre, b, f));
      gl_Position = projectionMatrix * mv; float g = vigSommet(gl_Position); vC *= g; vO *= g;` : `vec3 v = color * (uPR + uPD * (n.y * .5 + .5) + uPS * d * sh);
      v = mix(v, 1. - .22 * exp(-(v - .78) / .22), step(.78, v));   // le haut adouci, comme le monde (cuitDoux)
      vC = etalGA(mix(v * uSombre, brumeDir(w.xyz - cameraPosition), smoothstep(uB0, uB1, z)));
      gl_Position = projectionMatrix * mv; vC *= vigSommet(gl_Position);`}
      vP = position; vA = step(abs(normal.z), abs(normal.x)); vK = clamp(1.92 - z * .077, 0., 1.); }`;
  /* (9/12) avec la ligne claire, l'alpha du coureur vaut 0,5 : la passe d'encre (DA_GLSL de rendu.js) le reconnaît et lui donne son propre trait */
  /* (cel) la limite ombre / lumière lissée sur un pixel (fwidth) : nette, jamais en escalier */
  const FS = DA_CEL ? `precision mediump float; varying vec3 vC, vP, vO; varying float vA, vK, vD;
    void main() { gl_FragColor = vec4(mix(vO, vC, clamp((vD - .2) / max(fwidth(vD), 1e-4) + .5, 0., 1.)), 1.); }`
    : DEUX_TONS ? `precision mediump float; varying vec3 vC, vP, vO; varying float vA, vK, vD;
    void main() { gl_FragColor = vec4(mix(vO, vC, smoothstep(.16, .24, vD)), ${DA_LIGNE ? ".5" : "1."}); }` : `precision mediump float; uniform sampler2D uGr; uniform float uGrC, uGrT; varying vec3 vC, vP; varying float vA, vK;
    void main() { float t = texture2D(uGr, (vA > .5 ? vP.zy : vP.xy) * uGrT).r; gl_FragColor = vec4(vC * (1. + (t - .5) * uGrC * vK), 1.); }`;
  const m = peau => new THREE.ShaderMaterial({vertexColors: true, skinning: peau, side: DA_CEL && PARAMS.get("faces") !== "2" ? THREE.FrontSide : THREE.DoubleSide, extensions: {derivatives: true}, uniforms: U, vertexShader: VS(peau), fragmentShader: FS});
  return {peau: m(true), rigide: m(false), U};
})() : null;

/* (9/12, au soir, cel shading) préparer les pièces du coureur et de son vélo : les normales lissées (moyenne des normales d'un même point : la
   lumière en courbe et une coque de trait qui ne se fend pas), les coutures du corps (plus bas) et la coque du trait (TRAIT) */
const CEL_FAITS = new WeakMap();
function cleSommet(P, i) { return Math.round(P.getX(i) * 2e3) + "," + Math.round(P.getY(i) * 2e3) + "," + Math.round(P.getZ(i) * 2e3); }
function lisserNormales(g) {
  if (g.attributes.nLisse) return;
  if (!g.attributes.normal) g.computeVertexNormals();
  const P = g.attributes.position, N = g.attributes.normal, n = P.count, cle = new Map(), somme = [], qui = new Int32Array(n);
  for (let i = 0; i < n; i++) { const k = cleSommet(P, i); let j = cle.get(k); if (j === undefined) { j = somme.length; cle.set(k, j); somme.push([0, 0, 0]); } qui[i] = j;
    const s = somme[j]; s[0] += N.getX(i); s[1] += N.getY(i); s[2] += N.getZ(i); }
  const a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const s = somme[qui[i]], l = Math.hypot(s[0], s[1], s[2]) || 1; a[i * 3] = s[0] / l; a[i * 3 + 1] = s[1] / l; a[i * 3 + 2] = s[2] / l; }
  g.setAttribute("nLisse", new THREE.BufferAttribute(a, 3));
}
/* les coutures : le bord de chaque habit (le col, le bout des manches, le bas du cuissard, les gants) et la limite entre deux couleurs du
   corps (pas sur la tête : les yeux et les sourcils sont peints), chacune un ruban fin à largeur fixe à l'écran (?couture=, 1,3 px pour 1 080 de
   haut), sur les mêmes os que le corps (et le tissu qui flotte), un peu devant lui en profondeur. Un seul dessin de plus. */
const COUTURE_U = {uRes: {value: new THREE.Vector2(1920, 1080)}, uLarg: {value: +(PARAMS.get("couture") || 1.3)}, uVent: {value: 0}, uTF: {value: 0}};
let MAT_COUTURE = null;
const comp = (A, i, c) => A.array[i * A.itemSize + c];   // (r128 : pas de getComponent ; attributs simples, jamais entrelacés ici)
function coutures(o) {
  const g = o.geometry, P = g.attributes.position, C = g.attributes.color, I = g.index, n = P.count, SI = g.attributes.skinIndex, SW = g.attributes.skinWeight, FL = g.attributes.flotte;
  if (!C || !SI) return;
  const N = g.attributes.nLisse || g.attributes.normal, cles = new Array(n); for (let i = 0; i < n; i++) cles[i] = cleSommet(P, i);
  const tete = new Set(); o.skeleton.bones.forEach((b, i) => { if (/head|neck|jaw|eye|tete|cou/i.test(b.name)) tete.add(i); });
  const nt = (I ? I.count : n) / 3, id = j => I ? I.getX(j) : j, aretes = new Map();
  for (let t = 0; t < nt; t++) for (let e = 0; e < 3; e++) { const ia = id(3 * t + e), ib = id(3 * t + (e + 1) % 3), a = cles[ia], b = cles[ib], k = a < b ? a + "|" + b : b + "|" + a;
    let A = aretes.get(k); if (!A) aretes.set(k, A = {ia, ib, t: []}); A.t.push(id(3 * t)); }
  const prin = i => { let m = 0, b = 0; for (let c = 0; c < 4; c++) { const w = comp(SW, i, c); if (w > m) { m = w; b = comp(SI, i, c); } } return b; };
  const ecart = (i, j) => Math.max(Math.abs(C.getX(i) - C.getX(j)), Math.abs(C.getY(i) - C.getY(j)), Math.abs(C.getZ(i) - C.getZ(j)));
  const garde = [];
  for (const A of aretes.values()) {
    if (A.t.length === 1) garde.push(A);
    else if (A.t.length === 2 && ecart(A.t[0], A.t[1]) > .12 && !(tete.has(prin(A.ia)) && tete.has(prin(A.ib)))) garde.push(A);
  }
  if (!garde.length) return;
  const m = garde.length * 4, pos = new Float32Array(m * 3), aut = new Float32Array(m * 3), cote = new Float32Array(m), si = new Float32Array(m * 4), sw = new Float32Array(m * 4),
    si2 = new Float32Array(m * 4), sw2 = new Float32Array(m * 4), nn = new Float32Array(m * 3), nn2 = new Float32Array(m * 3), fl = new Float32Array(m), fl2 = new Float32Array(m), idx = [];
  garde.forEach((A, k) => { for (let q = 0; q < 4; q++) { const v = 4 * k + q, ici = q < 2 ? A.ia : A.ib, la = q < 2 ? A.ib : A.ia;
      for (let c = 0; c < 3; c++) { pos[v * 3 + c] = comp(P, ici, c); aut[v * 3 + c] = comp(P, la, c); nn[v * 3 + c] = comp(N, ici, c); nn2[v * 3 + c] = comp(N, la, c); }
      for (let c = 0; c < 4; c++) { si[v * 4 + c] = comp(SI, ici, c); sw[v * 4 + c] = comp(SW, ici, c); si2[v * 4 + c] = comp(SI, la, c); sw2[v * 4 + c] = comp(SW, la, c); }
      cote[v] = q % 2 ? 1 : -1; fl[v] = FL ? FL.getX(ici) : 0; fl2[v] = FL ? FL.getX(la) : 0; }
    const v = 4 * k; idx.push(v, v + 1, v + 2, v + 1, v + 3, v + 2); });
  const r = new THREE.BufferGeometry(), at = (a, k) => new THREE.BufferAttribute(a, k);
  r.setAttribute("position", at(pos, 3)); r.setAttribute("aAutre", at(aut, 3)); r.setAttribute("aCote", at(cote, 1)); r.setAttribute("skinIndex", at(si, 4)); r.setAttribute("skinWeight", at(sw, 4));
  r.setAttribute("aSkI2", at(si2, 4)); r.setAttribute("aSkW2", at(sw2, 4)); r.setAttribute("aN", at(nn, 3)); r.setAttribute("aN2", at(nn2, 3)); r.setAttribute("aFl", at(fl, 1)); r.setAttribute("aFl2", at(fl2, 1));
  r.setIndex(idx);
  if (!MAT_COUTURE) {
    if (window.Figurine && Figurine.FLOTTE_U) { COUTURE_U.uVent = Figurine.FLOTTE_U.uVent; COUTURE_U.uTF = Figurine.FLOTTE_U.uTF; }
    MAT_COUTURE = new THREE.ShaderMaterial({skinning: true, side: THREE.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6, uniforms: COUTURE_U,
      vertexShader: `#include <common>
      #include <skinning_pars_vertex>
      attribute vec3 aAutre, aN, aN2; attribute float aCote, aFl, aFl2; attribute vec4 aSkI2, aSkW2; uniform vec2 uRes; uniform float uLarg, uVent, uTF;
      vec3 flot(vec3 p, vec3 n, float f) { if (f <= 0.) return p; float wF = f * uVent, oF = sin(uTF * 13. + p.y * 26. + p.x * 9.) * .6 + sin(uTF * 21. + p.y * 47. - p.x * 5.) * .4, lF = max(0., f - .3) / .7 * uVent;
        p += n * oF * wF * .012; p.z -= lF * (.1 + .015 * oF); p.y += lF * .03; return p; }
      mat4 bm(vec4 i, vec4 w) { return w.x * getBoneMatrix(i.x) + w.y * getBoneMatrix(i.y) + w.z * getBoneMatrix(i.z) + w.w * getBoneMatrix(i.w); }
      vec4 ecran(vec3 p, vec4 i, vec4 w) { vec4 s = bindMatrixInverse * bm(i, w) * bindMatrix * vec4(p, 1.); return projectionMatrix * modelViewMatrix * vec4(s.xyz, 1.); }
      void main() {
        vec4 a = ecran(flot(position, aN, aFl), skinIndex, skinWeight), b = ecran(flot(aAutre, aN2, aFl2), aSkI2, aSkW2);
        vec2 d = (b.xy / b.w - a.xy / a.w) * uRes; float l = length(d); d = l > 1e-3 ? d / l : vec2(1., 0.);
        float h = uLarg * .5 * uRes.y / 1080.;
        a.xy += (vec2(-d.y, d.x) * aCote * h - d * h) * 2. / uRes * a.w;
        gl_Position = a; }`,
      fragmentShader: "void main() { gl_FragColor = vec4(.08, .06, .07, 1.); }"});
  }
  const c = new THREE.SkinnedMesh(r, MAT_COUTURE); c.bind(o.skeleton, o.bindMatrix); c.bindMode = o.bindMode;
  c.userData.trait = true; c.name = "couture"; c.frustumCulled = false; c.layers.mask = o.layers.mask; o.add(c);
}
function preparerCel(groupe) {
  if (!DA_CEL) return;
  const corps = []; groupe.traverse(o => { if (!o.isMesh || !o.geometry || o.userData.trait) return; lisserNormales(o.geometry); if (o.isSkinnedMesh) corps.push(o); });
  if (PARAMS.get("couture") !== "0") for (const o of corps) coutures(o);
  if (TRAIT) TRAIT.poser(groupe);
}

/* (9/12, au soir) LE TRAIT DU COUREUR, en cel shading : une coque un peu plus grosse que lui, retournée (on n'en voit que l'envers, qui dépasse de
   sa silhouette), poussée à l'écran d'une largeur fixe en pixels (?trait=, 2 px pour 1 080 de haut). Elle fait le contour, et un trait fin là
   où un bras passe devant le torse. Chaque pièce garde sa coque comme enfant (elle suit sa visibilité, ses os, ses détails au loin) ; les normales
   sont lissées (moyenne des normales d'un même point) pour que la coque ne se fende pas aux arêtes. Pas de passe sur l'image. */
const TRAIT = DA_CEL && COUREUR_CUIT && PARAMS.get("trait") !== "0" ? (() => {
  const U = {uRes: {value: new THREE.Vector2(1920, 1080)}, uLarg: {value: +(PARAMS.get("trait") || 2)}, uEncre: {value: new THREE.Vector3(.08, .06, .07)}};
  const VS = peau => `#include <common>
    ${peau ? "#include <skinning_pars_vertex>" : ""}
    attribute vec3 nLisse; uniform vec2 uRes; uniform float uLarg;
    void main() {
      vec3 objectNormal = nLisse;
      ${peau ? "#include <skinbase_vertex>\n#include <skinnormal_vertex>" : ""}
      #include <begin_vertex>
      ${peau ? "#include <skinning_vertex>" : ""}
      vec4 mv = modelViewMatrix * vec4(transformed, 1.), p = projectionMatrix * mv;
      vec3 nv = normalMatrix * objectNormal; vec2 d = nv.xy; float l = length(d);
      if (l > 1e-4) p.xy += d / l * uLarg * uRes.y / 1080. * 2. / uRes * p.w;
      /* reculée de 4 cm en profondeur seulement (même place à l'écran) : une pièce collée à une autre (le flanc sur le pneu, la jante, deux
         bouts du guidon, la manche sur l'épaule) ne la recouvre jamais ; seul ce qui est vraiment derrière (la route, le torse sous le bras)
         laisse voir le trait */
      vec4 q = projectionMatrix * vec4(mv.xy, mv.z - .04, 1.); p.z = q.z / q.w * p.w;
      gl_Position = p; }`;
  const FS = "uniform vec3 uEncre; void main() { gl_FragColor = vec4(uEncre, 1.); }";
  const m = peau => new THREE.ShaderMaterial({skinning: peau, side: THREE.BackSide, uniforms: U, vertexShader: VS(peau), fragmentShader: FS});
  const peau = m(true), rigide = m(false);
  /* pose une coque sous chaque pièce du coureur et de son vélo (pas le voile des roues) ; rendu plus bas */
  function poser(groupe) {
    /* (9/12, Kiki : « le trait est net, parfois même simplifié ») pas de trait sur les petites pièces : la chaîne, la cassette, les chapes,
       les pièces fines (valves, câbles, pédales) ; un trait ne mange jamais un petit élément */
    /* (9/12, la mesure sur le vélo : chaque coque = la pièce dessinée une deuxième fois, ~5 images/s en tout) seulement ce qui fait la
       silhouette : le corps, les deux pneus, le cadre, la fourche et le guidon ; et le contour du corps calculé sur sa version simplifiée
       (figurine_loin, trois fois plus légère : un trait de 2 px efface de toute façon les détails fins) ; ?trait_tout=1 : une coque par pièce */
    const TOUT = PARAMS.get("trait_tout") === "1", SANS = new Set(["detail", "chape", "chapeAv"]);
    const silhouette = o => o.isSkinnedMesh ? /^figurine/.test(o.name) : o.userData.tag === "pneu" || (o.name === "piece_fort" && o.parent && /^(direction|velo)$/.test(o.parent.name));
    const pieces = []; groupe.traverse(o => { if (o.isMesh && o.geometry && !o.userData.voile && !o.userData.trait && o.name !== "chaine" && !/^piece_fin/.test(o.name) && !SANS.has(o.userData.tag) && (TOUT || silhouette(o))) pieces.push(o); });
    for (const o of pieces) {
      let c;
      if (o.isSkinnedMesh) { const loin = !TOUT && o.name === "figurine" && o.parent && o.parent.children.find(n => n.name === "figurine_loin");
        c = new THREE.SkinnedMesh(loin ? loin.geometry : o.geometry, peau); c.bind(o.skeleton, o.bindMatrix); c.bindMode = o.bindMode; }
      else c = new THREE.Mesh(o.geometry, rigide);
      c.userData.trait = true; c.name = "trait"; c.frustumCulled = false; c.renderOrder = o.renderOrder; c.layers.mask = o.layers.mask;
      o.add(c);
    }
    return pieces.length;
  }
  return {poser, U};
})() : null;
