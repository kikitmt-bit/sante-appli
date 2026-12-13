/* ============ le rendu : une petite image nette, agrandie sans lissage ============ */
// Tout le monde est dessiné dans une image de 720 pixels de haut au plus (un seul grain de pixel pour tout ; elle baisse toute seule
// jusqu'à 432 si la machine peine : jeu.js), avec un contour sombre
// autour des formes proches. Un seul matériau pour tout ce qui est solide : la couleur vient de chaque sommet, la lumière est
// en paliers (comme un sprite), un fin motif de pixels habille les sols et les parois de près. Le ciel suit l'heure (ambiance.js).
// L'image fait exactement « l'écran divisé par un nombre entier » (2 sur la tablette : 800 pixels de haut ; 2 sur un téléphone en
// paysage : 720) : tous les pixels ont la même taille à l'écran. Si la machine peine, on divise par un cran de plus (jeu.js). ?h= impose la hauteur.
let HAUT = 432;
/* (8/12, Pathetico monde, phase 1) LA LUMIÈRE CUITE (moteur_velo/cuisson.js) : la lumière et les ombres calculées une fois au chargement et peintes
   sur chaque sommet ; le monde dessiné à la pleine finesse de l'écran, sans contour ni passe du héros. L'ambiance de référence de Kiki : la fin
   d'après-midi (MONDE-DA.md) : soleil doré à 18°, ciel bleuté dans les ombres. ?cuit=0 : le rendu d'avant (pour comparer) ; ?soleil=az,él (degrés). */
/* (9/12, au soir, cel shading) le soleil de l'image cible : derrière nous et plus haut (212°, 28°) ; les façades et les trottoirs au soleil, le ciel
   bleu devant (sans le halo doré, resté derrière) ; l'ancien (32°, 18°, on roulait face au soleil) avec une autre DA */
// 15A–B. Étude exclusive au vélo BD. Le cap reste fixe dans le monde, même en épingle.
const PAYS_PUYS = PARAMS.get("monde") === "bd" && PARAMS.get("puys") === "1" && PARAMS.get("horizon") !== "0";
const SOLEIL_CEL = PARAMS.get("cuit") !== "0" && (PARAMS.get("da") || "cel") === "cel";
const CUIT = (() => { const s = (PARAMS.get("soleil") || "").split(",").map(Number), az = (isFinite(s[0]) && s[0] ? s[0] : SOLEIL_CEL ? 212 : 32) * Math.PI / 180, el = (isFinite(s[1]) && s[1] ? s[1] : SOLEIL_CEL ? 28 : 18) * Math.PI / 180;
  return {actif: PARAMS.get("cuit") !== "0", sol: new THREE.Vector3(Math.cos(el) * Math.cos(az), Math.sin(el), -Math.cos(el) * Math.sin(az)).normalize(),
    soleil: hex(PARAMS.get("soleil_c") ? "#" + PARAMS.get("soleil_c") : SOLEIL_CEL ? "#FFE7C4" : "#FFD99A"), soleilK: SOLEIL_CEL ? 1.05 : 1.12, ciel: hex("#8AACE6"), rebond: hex("#9A7A5A"), cielK: .66, expo: +(PARAMS.get("expo") || 1.15)}; })();
/* (8/12, Pathetico monde, phase 1, étape 4) LE GRAND AIR de la scène d'essai (monde/essais/, ambiance 2, « fin d'après-midi »), avec la lumière cuite :
   le ciel en dégradé, les nuages en aplats (choisis par Kiki le 8/12 : « un vrai caractère, une vraie identité au jeu »), trois couronnes de collines
   au loin, la brume dorée du côté du soleil, l'eau en aplats (moteur_velo/eau.js), l'éclat du soleil, puis l'étalonnage de toute l'image (une passe :
   ?etal=0 pour l'enlever et mesurer). L'heure et le temps du menu ne changent rien tant que la lumière est cuite (moteur_velo/ambiance.js). */
const GA = CUIT.actif ? {ciel: [hex("#1A49AE"), hex("#D8EEF7")], brume: hex("#C9DEEC"), lueur: .75, graine: 9,
  nuages: {couv: .5, tours: 1.25, lit: hex("#FFF4DE"), ombre: hex("#8395C8"), bord: hex("#FFC37A"), elmax: 42},
  eau: [hex("#18589A"), hex("#96CCEA")], couronnes: [hex("#5D7DA8"), hex("#7A97BF"), hex("#A3B9D8")],
  etal: PARAMS.get("etal") === "0" ? null : {gain: [1.05, 1.0, .96], lift: [0, .01, .04], sat: 1.15, vig: .42, ombre: [-.03, .0, .055], lumiere: [.05, .02, -.03]}} : null;
if (GA && PAYS_PUYS) {
  GA.ciel = [hex("#327AB5"),hex("#E4EAF0")];
  GA.brume = hex("#DFE3DA");
  GA.couronnes = ["#537778","#738DA0","#9AAAC0"].map(c => hex(c));
  Object.assign(GA.nuages,{couv:.39,tours:1.04,lit:hex("#FFF4E4"),ombre:hex("#A2B0CB"),bord:hex("#FFDEB5")});
  if (GA.etal) GA.etal.vig = .23;
}
// Profil angulaire du dôme. Deux épaules inégales, table sommitale et cônes voisins.
// Les couronnes réutilisent leurs matériaux et leur passe. Aucun travail par image.
function chainePuys(pos,col,bas,idx,R) {
  const cap = 7 * Math.PI / 180;
  const profil = [[-42,.00],[-36,.088],[-32,.115],[-29,.116],[-26,.093],[-23,.079],
    [-19,.09],[-16,.106],[-13,.119],[-10,.136],[-8,.16],[-6,.195],[-4,.221],
    [-2.7,.231],[-1.2,.234],[.6,.233],[2,.228],[3.3,.215],[4.7,.191],[6,.16],
    [8,.13],[11,.108],[14,.093],[17,.097],[21,.131],[24,.139],[26,.136],
    [29,.114],[32,.089],[37,.078],[42,.00]];
  const point=(deg,h,r,c)=>{
    const a=cap+deg*Math.PI/180;
    pos.push(r*Math.cos(a),r*h*.81,r*Math.sin(a)); col.push(...c); bas.push(0);
  };
  const roche=hex("#466582"),lande=hex("#6F917E"),bois=hex("#41686F");
  const ruban=(ligne,r,c)=>{
    let i=bas.length;
    for(const [a,h,b] of ligne){point(a,h,r,c); point(a,b,r,c)}
    for(let n=1;n<ligne.length;n++,i+=2)idx.push(i,i+1,i+2,i+2,i+1,i+3);
  };
  ruban(profil.map(([a,h])=>[a,h,-.04]),R-35,roche);
  ruban(profil.slice(6,17).map(([a,h],i)=>[a,h,[.09,.098,.103,.119,.122,.136,.154,.166,.201,.217,.228][i]]),R-45,lande);
  ruban([[-19,.083,.05],[-15,.083,.05],[-10,.105,.05],[-7,.111,.05],[-5,.125,.05],[-1,.13,.05],[2,.149,.05],[6,.112,.05],[11,.092,.05],[15,.078,.05],[19,.07,.05]],R-55,bois);
  const pylone=(l,d,h,b,c)=>ruban([[l,h,b],[d,h,b]],R-65,hex(c));
  pylone(-1.65,.45,.242,.225,"#485567");
  pylone(-.91,-.43,.263,.24,"#314963");
  pylone(-1.12,-.22,.255,.25,"#7D5961");
  pylone(-.81,-.53,.284,.262,"#354659");
  pylone(-.81,-.53,.29,.284,"#CB5537");
}
const FINESSE = {cran: 0};   // crans de finesse retirés parce que la machine peine (jeu.js). (1/12, étape 4 du vélo) l'écran léger part lui aussi de la pleine finesse : 540 pixels de haut en plein écran sur le vélo (360 avant, avec le héros à 720 ; maintenant le héros est à 1080, le monde à ×2 exact) ; un cran de moins = 360
function tailleImage() {
  const dpr = devicePixelRatio || 1, w = Math.max(1, innerWidth), h = Math.max(1, innerHeight), asp = clamp(w / h, .4, 2.6), court = Math.min(w, h) * dpr;
  let petit;
  if (+PARAMS.get("h")) petit = clamp(+PARAMS.get("h"), 240, 1080);
  else if (CUIT.actif) petit = Math.round(court * (FINESSE.cran > 0 ? 5 / 6 : 1));   /* (12/12, Bulle lot 4) la finesse de secours : un seul cran (1080 → 900 sur le vélo), seulement quand les images décrochent (jeu.js, regler) */   // (8/12) la lumière cuite : toujours la pleine finesse de l'écran (Kiki : la netteté avant la fluidité)
  else { let n = Math.max(1, Math.ceil(court / 800)) + (asp < 1 ? 1 : 0); while (n > 1 && court / n < 400) n--; petit = Math.max(300, Math.round(court / (n + FINESSE.cran))); }
  return asp >= 1 ? [Math.round(petit * asp), petit, asp] : [petit, Math.round(petit / asp), asp];   // en portrait, le petit côté est la largeur
}
const DA = (d => ["ligne", "peinte", "pixel", "aquarelle"].includes(d) ? d : null)(PARAMS.get("da") || (CUIT.actif ? "cel" : ""));   // (9/12) la DA (plus bas, DA_GLSL), une passe sur l'image ; par défaut avec la lumière cuite : le cel shading (DA_CEL de cuisson.js), sans passe ; ?da=ligne|peinte|pixel|aquarelle ; ?da=0 : sans
const CONTOUR = DA ? true : CUIT.actif ? PARAMS.get("contour") === "1" : PARAMS.get("contour") !== "0";   // (8/12) la lumière cuite : pas de contour
const canvas = $("c"), renderer = new THREE.WebGLRenderer({canvas, antialias: false, powerPreference: "high-performance", alpha: PARAMS.get("gl_alpha") === "1", desynchronized: PARAMS.get("gl_desync") === "1"});   /* (Bulle, lot 4) ?gl_alpha=1, ?gl_desync=1 : pour le banc du coût fixe seulement (jeu/diag.js) */
renderer.setPixelRatio(1); renderer.info.autoReset = false;
if (LEGER) renderer.debug.checkShaderErrors = false;   // (1/12) l'écran léger : la vérification de chaque shader forçait la carte graphique à finir de le préparer tout de suite (~1 s au chargement sur le vélo)
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(52, 1.6, .5, 420);   // au-delà de la brume, rien n'est dessiné
const BRUME = GA ? GA.brume : hex(BIOME.brume), B0 = 60, B1 = 400;
scene.fog = new THREE.Fog(new THREE.Color(...BRUME), B0, B1);   // pour les sprites ; le reste a sa brume dans son matériau
const SOLEIL = CUIT.actif ? CUIT.sol.clone() : new THREE.Vector3(.42, .76, .5).normalize();
const VISION = {b0: B0, b1: B1};   // jusqu'où on voit : jeu.js la réduit si la machine peine, ambiance.js y ajoute la brume du temps qu'il fait
// Les réglages partagés par TOUS les matériaux. ambiance.js les fait vivre : l'heure (uTeinte, uNuit), le temps (uPluie, uNeige, la brume), le lieu (uSombre).
const COMMUNS = {uBrume: {value: new THREE.Vector3(...BRUME)}, uB0: {value: B0}, uB1: {value: B1}, uSombre: {value: 1}, uT: {value: 0}, uTeinte: {value: new THREE.Vector3(1, 1, 1)},
  uNuit: {value: 0}, uPluie: {value: 0}, uNeige: {value: 0}, uLueur: {value: new THREE.Vector3(1, .92, .6)},
  uSolB: {value: SOLEIL}, uLueurB: {value: new THREE.Vector3(...CUIT.soleil)}, uLK: {value: GA ? GA.lueur : 0},
  ...(GA && GA.etal ? {uEG: {value: new THREE.Vector3(...GA.etal.gain)}, uEL: {value: new THREE.Vector3(...GA.etal.lift)}, uEO: {value: new THREE.Vector3(...GA.etal.ombre)}, uELu: {value: new THREE.Vector3(...GA.etal.lumiere)}, uESat: {value: GA.etal.sat}, uVig: {value: ["0", "voile"].includes(PARAMS.get("vig")) || (CUIT.actif && (PARAMS.get("da") || "cel") === "cel" && !PARAMS.get("vig")) ? 0 : GA.etal.vig}, uVR: {value: new THREE.Vector2(1, 1)}} : {})};   // (grand air) la brume dorée du côté du soleil : BRUME_DIR_GLSL
/* (grand air) la couleur de la brume dans une direction : dorée vers le soleil (comme brumer() de la scène d'essai) */
const BRUME_DIR_GLSL = "vec3 brumeDir(vec3 d) { float g = pow(max(dot(normalize(d), uSolB), 0.), 5.) * uLK; return mix(uBrume, uLueurB, min(g, 1.)); }";
/* (8/12, phase 1, étape 4) L'ÉTALONNAGE de la scène d'essai (saturation, gain, noirs, teinte des ombres et des lumières), SANS PASSE À PART : sur le vélo,
   dessiner le monde dans une image puis la recopier étalonnée coûtait ~3 ms (au bois, sans plafond : 31 images/s au lieu de 35). La même formule est donc
   appliquée dans chaque matériau : au sommet pour le monde cuit (cuisson.js), au pixel pour le ciel, l'eau, le coureur et le reste (etalGATout : le shader
   enveloppé une fois, avant qu'il serve) ; ce qui s'ajoute à la lumière (halos, éclat) n'est pas touché. Le vignetage : un voile posé sur l'écran, qui
   multiplie (pas d'image à relire). ?etal=0 : sans. */
/* (9/12, au soir) LES COULEURS DE L'IMAGE CIBLE (cel shading, par défaut sur la page du vélo ; ?da= autre chose : sans) : une correction ajustée
   par moindres carrés (polynôme du second degré par couleur) entre nos trois captures et leurs versions redessinées par ChatGPT
   (riviere/outils/planches/monde-cible-*) : l'herbe vert sauge, le chemin ocre, les arbres plus doux, les sombres relevés ; appliquée après
   l'étalonnage, au sommet pour le monde (presque rien à calculer), pas sur le cycliste (ses vraies couleurs), ni le ciel (réglé à la main) */
const DA_CEL_R = CUIT.actif && (PARAMS.get("da") || "cel") === "cel" && PARAMS.get("cel_couleurs") !== "0" && PARAMS.get("monde") !== "bd";   // (?monde=bd) la correction de couleur ne sait pas faire un vert franc (elle le ramène à l'olive) : sans elle
const CEL_T_GLSL = "vec3 celT(vec3 c) { return clamp(vec3(-0.090,-0.056,-0.032) + mat3(vec3(0.328,-0.628,-0.801), vec3(1.991,2.366,1.251), vec3(0.079,0.275,1.175)) * c + mat3(vec3(-0.164,-0.361,-0.071), vec3(-1.735,-1.948,-0.616), vec3(0.498,0.224,-0.139)) * (c * c) + mat3(vec3(1.194,1.762,0.483), vec3(0.641,0.952,1.651), vec3(-2.266,-1.941,-2.098)) * vec3(c.r * c.g, c.r * c.b, c.g * c.b), 0., 1.); }";
const ETAL_GA_GLSL = GA && GA.etal ? `uniform vec3 uEG, uEL, uEO, uELu; uniform float uESat; ${DA_CEL_R ? CEL_T_GLSL : ""}
  vec3 etalGA(vec3 c) { float l = dot(c, vec3(.2126, .7152, .0722)); c = mix(vec3(l), c, uESat); c = c * uEG + uEL * (1. - c);
    c = c + uEO * (1. - smoothstep(0., .55, l)) + uELu * smoothstep(.45, 1., l); return ${DA_CEL_R ? "celT(c)" : "c"}; }` : "vec3 etalGA(vec3 c) { return c; }";
/* la même formule en JS, pour ce qui s'étalonne une fois pour toutes (les couleurs du ciel, ses nuages : rien à calculer par pixel) ; E = GA.etal */
function etalPx(c, E, o) { o = o || c; const sst = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const l = .2126 * c[0] + .7152 * c[1] + .0722 * c[2], so = 1 - sst(0, .55, l), lu = sst(.45, 1, l);
  for (let k = 0; k < 3; k++) { let v = l + (c[k] - l) * E.sat; v = v * E.gain[k] + E.lift[k] * (1 - v); o[k] = v + E.ombre[k] * so + E.lumiere[k] * lu; } return o; }
const etalGAJS = c => GA && GA.etal ? etalPx(c, GA.etal, [0, 0, 0]) : c.slice();
/* (étape 4) le vignetage, calculé à chaque sommet (vigSommet : sa place sur l'écran, de -0,5 à 0,5 ; un sommet hors de l'écran ou derrière la caméra
   prend la valeur du bord) puis mêlé d'un coin à l'autre du triangle : il ne coûte plus rien au pixel. Sur le vélo (1920 × 1080, une carte graphique
   à un seul cœur), chaque opération faite à chaque pixel coûte ~0,15 ms : un voile posé sur l'écran coûtait ~3 ms, le même calcul au pixel dans
   chaque matériau ~5 ms (29-30 images/s au bois au lieu de 34-35). Pour comparer : ?vig=pixel (au pixel, uVR = 1 / la taille de l'image), ?vig=voile,
   ?vig=0 (sans). */
const VIG_MODE = !(GA && GA.etal) ? "0" : ["0", "voile", "pixel"].includes(PARAMS.get("vig")) ? PARAMS.get("vig") : "sommet";
const VIG_GA_GLSL = VIG_MODE === "pixel" ? "uniform float uVig; uniform vec2 uVR; float vigGA() { vec2 q = gl_FragCoord.xy * uVR - .5; return 1. - uVig * dot(q, q); }" : "float vigGA() { return 1.; }";
const VIG_SOMMET_GLSL = VIG_MODE === "sommet" ? "uniform float uVig; float vigSommet(vec4 p) { vec2 q = clamp(p.xy / max(p.w, 1e-3), -1., 1.) * .5; return 1. - uVig * dot(q, q); }" : "float vigSommet(vec4 p) { return 1.; }";
const ETAL_GA_FAITS = new WeakSet();
function etalGAMateriau(m) {
  if (ETAL_GA_FAITS.has(m)) return; ETAL_GA_FAITS.add(m); if (m.userData && m.userData.etal) return;   // (déjà étalonné à sa façon : le ciel)
  if (!(GA && GA.etal) || m.blending === THREE.AdditiveBlending || m.blending === THREE.MultiplyBlending || m.blending === THREE.CustomBlending || m.colorWrite === false) return;
  const U = {uEG: COMMUNS.uEG, uEL: COMMUNS.uEL, uEO: COMMUNS.uEO, uELu: COMMUNS.uELu, uESat: COMMUNS.uESat, uVig: COMMUNS.uVig, uVR: COMMUNS.uVR};
  const som = VIG_MODE === "sommet", main0 = t => t.replace(/void\s+main\s*\(\s*\)/, "void main0()");
  const env = fs => main0(fs) + "\n" + ETAL_GA_GLSL + "\n" + VIG_GA_GLSL + (som ? "\nvarying float vVigGA;" : "") + "\nvoid main() { main0(); gl_FragColor.rgb = etalGA(gl_FragColor.rgb) * " + (som ? "vVigGA" : "vigGA()") + "; }";
  const envV = vs => som ? main0(vs) + "\n" + VIG_SOMMET_GLSL + "\nvarying float vVigGA; void main() { main0(); vVigGA = vigSommet(gl_Position); }" : vs;
  if (m.isShaderMaterial) { if (/etalGA/.test(m.vertexShader + m.fragmentShader)) return; Object.assign(m.uniforms, U); m.fragmentShader = env(m.fragmentShader); m.vertexShader = envV(m.vertexShader); m.needsUpdate = true; return; }
  const f0 = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { if (f0) f0.call(m, s, r); Object.assign(s.uniforms, U); s.fragmentShader = env(s.fragmentShader); s.vertexShader = envV(s.vertexShader); };
  const k0 = m.customProgramCacheKey; m.customProgramCacheKey = () => (k0 ? k0.call(m) : "") + "|etalGA"; m.needsUpdate = true; }
/* (mesure) ?etal_sans=eau,piste,coureur : sans l'étalonnage au pixel sur ces objets (coureur = la figurine et les pièces du vélo) */
const ETAL_SANS = (PARAMS.get("etal_sans") || "").split(",").filter(Boolean), etalSans = o => ETAL_SANS.some(n => n === "coureur" ? /^(figurine|piece_|chaine|proche|loin)/.test(o.name) : o.name === n);
function etalGATout() { if (!(GA && GA.etal) || PARAMS.get("etal_px") === "0") return; for (const sc of [scene, CIEL.scene]) sc.traverse(o => { if (ETAL_SANS.length && etalSans(o)) return; if (o.material) for (const m of [].concat(o.material)) etalGAMateriau(m); }); }
const TEINTES = [];   // les matériaux simples (sprites, panneaux) : ambiance.js leur donne la teinte de l'heure

/* le motif de pixels : rouge = touffes (sols), vert = strates (parois), bleu = pavés */
const DETAIL = (() => { const N = 64, c = toile(N, N), x = c.getContext("2d"), im = x.createImageData(N, N), d = im.data, R = hasard(11), tour = (a, b) => ((a % b) + b) % b;
  const bp = (X, Y) => { const xi = Math.floor(X), yi = Math.floor(Y), xf = X - xi, yf = Y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), g = (a, b) => h2(tour(a, 8), tour(b, 8)); return lerp(lerp(g(xi, yi), g(xi + 1, yi), u), lerp(g(xi, yi + 1), g(xi + 1, yi + 1), u), v); };
  for (let Y = 0; Y < N; Y++) for (let X = 0; X < N; X++) { const k = (Y * N + X) * 4, n = bp(X / 8, Y / 8) * .7 + bp(X / 4 + 3, Y / 4 + 5) * .3;
    let r = n > .63 ? .28 : n < .3 ? .72 : .5; if (R() < .035) r = .22; else if (R() < .03) r = .8;
    const yy = Y + Math.round(1.5 * Math.sin(X / N * Math.PI * 4)), bande = Math.floor(tour(yy, N) / 8); let g = bande % 2 ? .4 : .56; if (tour(yy, 8) === 0) g = .16; else if (R() < .05) g -= .12; if (h2(Math.floor(X / 3) + bande * 7, bande) > .93 && tour(X, 3) === 0) g = .22;
    const rang = Math.floor(Y / 8), xx = tour(X + (rang % 2) * 8, 16); let b = .5 + (h2(Math.floor(tour(X + (rang % 2) * 8, N) / 16), rang) - .5) * .22; if (xx === 0 || Y % 8 === 0) b = .2;
    d[k] = r * 255; d[k + 1] = g * 255; d[k + 2] = b * 255; d[k + 3] = 255; }
  x.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; return t; })();

/* (2/12) le hasard des shaders du monde (le décor, l'eau, les routes, les bandes de rue). Le hasard par sinus `fract(sin(dot(p, …)) × 43758)` est dégradé en
   nombres 32 bits dès que l'argument du sinus grandit (riviere/outils/hasard_gpu.js) : sur la carte graphique du vélo (Mali-G52) il vaut 0 partout au-delà de
   ~2 000 cases de l'origine (l'eau sortait en mosaïque de carreaux clairs, les routes sans graviers) ; sur le PC et la tablette de Kiki (Adreno 685, D3D11) il se
   déforme dès ~500 cases et n'a plus que quelques valeurs vers 10 000 (l'eau d'un circuit en ville, loin du départ, se couvrait de traits blancs). Sur TOUS les
   appareils : un hasard sans sinus (Hoskins : des produits et des parties fractionnaires, juste jusqu'à ~1e5, un hasard différent pour une entrée décalée d'une
   fraction). Le sol de la ville a le sien (plan_dessin.js : une texture de hasard sur l'écran léger, l'ancien sinus ailleurs : la différence y est invisible) ;
   le ciel (étoiles : petits nombres), la fumée et le nageur du rameur gardent le sinus. */
const H21_GLSL = "float h21(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }";
/* (2/12, phase 1 du plan graphique, lot 5) l'étalonnage des couleurs par une table (une « LUT » 3D de 16 × 16 × 16 couleurs, lue avec lissage : une lecture
   par pixel). Le monde est étalonné une fois, à sa finesse, dans la passe du contour ; le héros (dessiné ensuite à la finesse de l'écran) l'est dans
   ses propres matériaux, pendant sa passe seulement (uEtal = 1). Une passe finale sur tout l'écran aurait coûté +4,2 ms sur le vélo. La table neutre
   rend l'image au bit près (16 cases : chaque valeur k × 17 / 255 est exacte sur 8 bits). (2/12, Kiki, sur images) l'écran léger
   prend « ciné » par défaut ; ?lut=neutre|chaud|frais|cine pour une autre, ?lut=0 pour aucune ; seulement avec le héros net et WebGL 2. */
function etalonner(r, g, b, o) {
  r *= o.balance[0]; g *= o.balance[1]; b *= o.balance[2];
  let l = .2126 * r + .7152 * g + .0722 * b; r = l + (r - l) * o.sat; g = l + (g - l) * o.sat; b = l + (b - l) * o.sat;
  const s = c => { c = clamp(c, 0, 1); return c + o.courbe * (c * c * (3 - 2 * c) - c); }; r = s(r); g = s(g); b = s(b);   // un peu de contraste (en S)
  l = clamp(.2126 * r + .7152 * g + .0722 * b, 0, 1); const ws = (1 - l) * (1 - l), wl = l * l;   // les ombres et les lumières teintées chacune de leur côté
  return [r + o.ombres[0] * ws + o.lumieres[0] * wl, g + o.ombres[1] * ws + o.lumieres[1] * wl, b + o.ombres[2] * ws + o.lumieres[2] * wl];
}
const TABLES_ETAL = {
  neutre: (r, g, b) => [r, g, b],
  chaud: (r, g, b) => etalonner(r, g, b, {balance: [1.045, 1, .92], sat: 1.1, courbe: .15, ombres: [.025, .012, -.005], lumieres: [.015, .005, -.02]}),   // une fin d'après-midi dorée
  frais: (r, g, b) => etalonner(r, g, b, {balance: [.97, 1, 1.05], sat: .95, courbe: .1, ombres: [-.01, .005, .03], lumieres: [0, .005, .01]}),            // un matin clair
  cine: (r, g, b) => etalonner(r, g, b, {balance: [1, 1, 1], sat: 1.05, courbe: .3, ombres: [-.03, .01, .035], lumieres: [.04, .012, -.035]})};              // des couleurs de film (ombres bleutées, lumières orangées)
const ETAL = (() => { const a = PARAMS.get("lut") || (LEGER ? "cine" : null); return a && TABLES_ETAL[a] && CONTOUR && renderer.capabilities.isWebGL2 && (PARAMS.get("net") === "1" || LEGER && PARAMS.get("net") !== "0") ? a : null; })();
const ETAL_U = {uLut: {value: null}, uEtal: {value: 0}, uEtalP: {value: 1}};   // uEtal : le héros (1 pendant sa passe) ; uEtalP : le monde (toujours 1 ; 0 pour comparer, mesures.js)
const ETAL_TABLES = {};
function tableEtal(nom) {   // la table d'une ambiance (gardée) : 16 × 16 × 16 couleurs, RGBA 8 bits
  if (ETAL_TABLES[nom]) return ETAL_TABLES[nom];
  const N = 16, d = new Uint8Array(N * N * N * 4), f = TABLES_ETAL[nom];
  for (let b = 0; b < N; b++) for (let g = 0; g < N; g++) for (let r = 0; r < N; r++) { const k = ((b * N + g) * N + r) * 4, c = f(r / 15, g / 15, b / 15), e = [r, g, b];   // l'écart à la couleur d'origine, + 128 : la table neutre est une valeur constante (128), que la lecture lissée rend exactement
    for (let q = 0; q < 3; q++) d[k + q] = clamp(Math.round(clamp(c[q], 0, 1) * 255) - e[q] * 17 + 128, 0, 255); d[k + 3] = 255; }
  const t = new THREE.DataTexture3D(d, N, N, N); t.format = THREE.RGBAFormat; t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true;
  return (ETAL_TABLES[nom] = t);
}
if (ETAL) ETAL_U.uLut.value = tableEtal(ETAL);
const ETAL_GLSL = "precision highp sampler3D; uniform sampler3D uLut; uniform float uEtal, uEtalP; vec3 etal(vec3 c) { c = clamp(c, 0., 1.); return floor(c * 255. + texture(uLut, c * (15. / 16.) + .5 / 16.).rgb * 255. - 127.5) / 255.; }";   // (la table garde l'écart, pas la couleur : la lecture lissée en 3D de la carte du vélo perdait un cran sur 1,5 % des pixels quand elle devait rendre la couleur elle-même ; faite à la main, 8 lectures, +3 ms)
/* un shader dont la couleur finale passe par la table : son main devient main0, un nouveau main l'appelle puis étalonne si son interrupteur est à 1
   (le monde, dans la passe du contour : uEtalP ; le héros, pendant sa passe : uEtal) */
const envelopper = (fs, monde) => fs.replace(/void\s+main\s*\(\s*\)/, "void main0()") + "\n" + ETAL_GLSL + "\nvoid main() { main0(); if (" + (monde ? "uEtalP" : "uEtal") + " > .5) gl_FragColor.rgb = etal(gl_FragColor.rgb); }";
/* ---- le rendu plus réaliste (REEL de depart.js, 18/11) : deux bouts de shader partagés, vides quand l'interrupteur est éteint ----
   BRUIT_GLSL : un bruit doux (des taches) ; LUMIERE_GLSL : la lumière douce, le ciel bleu d'en haut et le soleil chaud (lumiere(normale, ombre)).
   Une face à plat au soleil reçoit la même lumière qu'avant (~1) : la route, qui n'a pas d'éclairage, ne jure pas avec l'herbe d'à côté. */
const BRUIT_GLSL = REEL.matieres || REEL.reflets ? `float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
      return mix(mix(h21(i), h21(i + vec2(1., 0.)), f.x), mix(h21(i + vec2(0., 1.)), h21(i + vec2(1., 1.)), f.x), f.y); }` : "";
const LUMIERE_GLSL = REEL.lumiere ? `vec3 lumiere(vec3 n, float omb) { float dif = max(dot(n, uSoleil), 0.);
      vec3 ciel = mix(vec3(.86, .88, .93), vec3(.94, .98, 1.07), n.y * .5 + .5);   // le ciel éclaire d'en haut, bleuté ; le sol renvoie un peu de lumière d'en bas
      return ciel * (.6 + .08 * n.y) + vec3(1.07, 1., .88) * (.42 * dif * (1. - omb)); }` : "";

// les matières : des taches de couleur et du grain sur les sols naturels (l'herbe, la terre, le sable : du plus frais au plus sec, de loin comme
// de près), sur les parois (la roche par bancs) et les pavés (usés par endroits) ; le grain se pose par carrés de 17 cm (mi-pixel)
const MATIERES_GLSL = `
      vec3 mt = vec3(1.);   // (rendu plus réaliste) la couleur de la matière, par-dessus celle du sommet
      if (vM < 1.5) { float pres = 1. - smoothstep(14., 60., vZ);
        if (n.y >= .6) { vec2 w = vW.xz; float m1 = vn(w / 26. + 3.7), m2 = vn(w / 8.3 + 9.1), m3 = vn(w / 2.6 - 5.3), gr = h21(floor(w * 6.));
          if (vM < .5) mt = mix(vec3(.88, 1.03, 1.), vec3(1.12, 1.03, .76), smoothstep(.3, .78, m1)) * (.9 + .2 * m2) * (1. + (.16 * m3 - .08 + .14 * gr - .07) * pres);
          else mt = vec3((.95 + .1 * m2) * (1. + (.12 * gr - .06) * pres)); }
        else { float lat = abs(n.x) > abs(n.z) ? vW.z : vW.x, r1 = vn(vec2(lat / 5.5, vW.y / 1.6)), r2 = vn(floor(vec2(lat, vW.y) * 6.) / 6. * vec2(1.3, 3.1));
          mt = mix(vec3(.9, .92, .98), vec3(1.08, 1.02, .9), r1) * (1. + (.2 * r2 - .1) * pres); } }`;

/* Le matériau de tout ce qui est solide. La matière de chaque sommet (attribut mat) choisit le rendu :
   0 sol naturel (touffes, strates sur les parois) · 1 pavés · 2 uni (murs, toits, feuillages)
   3 fenêtre (éclairée la nuit, pas toutes) · 7 lampe (allumée la nuit) · 4 lumineux (cristal, lave : brille toujours)
   5 chute d'eau (l'écume dévale) · 6 eau calme (une mare : des reflets) */
/* (effets.js : le vent plie les feuillages dans le shader de sommets ; les ombres portées baissent la lumière, sauf à l'abri d'une grotte : MAT_ABRI) */
const MONDE_U = Object.assign({uDetail: {value: DETAIL}, uSoleil: {value: SOLEIL}, uLp: {value: [0, 1, 2, 3, 4, 5].map(() => new THREE.Vector4(0, -999, 0, 1))}, uLc: {value: [0, 1, 2, 3, 4, 5].map(() => new THREE.Vector3())}}, COMMUNS, EFFETS.vent ? VENT_U : null, EFFETS.ombres ? PORTEE_U : null, ETAL ? ETAL_U : null);
const mondeFS = ombres => `${ombres ? PORTEE_FS : ""}
    uniform sampler2D uDetail; uniform vec3 uSoleil, uBrume, uTeinte, uLueur; uniform float uB0, uB1, uSombre, uT, uNuit, uNeige; uniform vec4 uLp[6]; uniform vec3 uLc[6]; varying vec3 vC, vN, vW; varying float vM, vZ;
    ${H21_GLSL}${BRUIT_GLSL}${LUMIERE_GLSL}
    vec3 eclaire(vec3 n) {   // les lumières proches (cristaux, lanternes, lampadaires la nuit) éclairent ce qui les entoure, en paliers
      vec3 l = vec3(0.); for (int i = 0; i < 6; i++) { vec3 d = uLp[i].xyz - vW; float r = length(d), a = 1. - r / uLp[i].w; if (a <= 0.) continue;
        a = a * a * (.4 + .6 * max(dot(n, d / max(r, .001)), 0.)); l += uLc[i] * floor(a * 6. + .5) / 6.; }
      return l; }
    void main() { vec3 n = normalize(vN); float brume = smoothstep(uB0, uB1, vZ) * .94; vec3 c;
      float lum = .6 + .4 * (dot(n, uSoleil) * .5 + .5) + .04 * n.y;${REEL.lumiere ? "" : " lum = floor(lum * 7. + .5) / 7.;"}   // la lumière en paliers (rendu plus réaliste : douce)
      ${ombres ? "float omb = ombreEn(vW, n, vZ) * smoothstep(.3, .55, n.y); lum = mix(lum, min(lum, .6), omb);   // à l'ombre : la lumière d'une face qui tourne le dos au soleil. (18/11, Kiki : « le haut des maisons, l'ombre, c'est dégueulasse ») seulement ce qui regarde le ciel : un mur, vu par le soleil de biais, se faisait des dents de scie sous son toit" : ""}${REEL.lumiere ? `
      if (vM > 1.5) lum = floor((.8 + (lum - .8) * 1.2) * 7. + .5) / 7.;   // (rendu plus réaliste, 18/11, Kiki : les arbres devenaient des boules fades) les objets gardent leurs paliers, un peu plus marqués : des faces nettes` : ""}
      if (vM > 6.5) { c = mix(vC * lum * uSombre * uTeinte, uLueur, uNuit); gl_FragColor = vec4(mix(c, uBrume, brume * (1. - .6 * uNuit)), 1.); return; }
      if (vM > 3.5) {
        if (vM < 4.5) { c = vC * (.9 + .1 * sin(uT * 2.3 + vW.x * .7 + vW.z * .9)); gl_FragColor = vec4(mix(c, uBrume, brume * .5), 1.); return; }
        if (vM < 5.5) { float lat = abs(n.x) > abs(n.z) ? vW.z : vW.x, col = floor(lat * 4.);
          float f = h21(vec2(col, floor(vW.y * 3. + uT * (8. + 5. * h21(vec2(col, 3.))))));
          c = mix(vC, vec3(.95, .98, 1.), step(.58, f)); }
        else { vec2 q = floor(vW.xz * 4.) / 4.; float o = sin(q.x * .9 + uT * .4) + sin(q.y * 1.1 - uT * .3); c = vC * (o > .7 ? 1.1 : 1.);
          vec2 g = floor(vW.xz * vec2(1.2, 3.)); if (h21(g + floor(uT * .8 + h21(g) * 5.) * .013) > .94) c = mix(c, vec3(1.), .55); }
        gl_FragColor = vec4(mix(c * uSombre * uTeinte, uBrume, brume), 1.); return; }
      if (vM > 2.5) { float t = clamp((vM - 3.) / .42, 0., 1.), allume = step(t, uNuit * .64) * (.82 + .18 * fract(t * 7.3));   // chaque vitre entière : allumée ou non (deux sur trois au cœur de la nuit, de plus en plus au crépuscule)
        c = mix(vC * lum * uSombre * uTeinte, uLueur, allume); gl_FragColor = vec4(mix(c, uBrume, brume * (1. - .6 * allume)), 1.); return; }
      float det = 1.;${REEL.matieres ? MATIERES_GLSL : ""}
      if (vM < 1.5) { float t;
        if (n.y < .6 && vM > 1.2) t = texture2D(uDetail, vec2(abs(n.x) > abs(n.z) ? vW.z : vW.x, vW.y) / 3.).b;   // un mur maçonné (un tunnel) : des pierres
        else if (n.y < .6) t = texture2D(uDetail, vec2(abs(n.x) > abs(n.z) ? vW.z : vW.x, vW.y) / 6.).g;
        else if (vM > .5) t = texture2D(uDetail, vW.xz / 6.).b;   // (1 : des pavés ; 1,3 : un mur maçonné, seulement les tunnels)
        else t = texture2D(uDetail, vW.xz / 6.).r;
        det = mix(1., .72 + .56 * t, 1. - smoothstep(20., 70., vZ)); }
      ${REEL.lumiere ? `if (vM < 1.5) c = vC${REEL.matieres ? " * mt" : ""} * lumiere(n, ${ombres ? "omb" : "0."}) * det;   // (rendu plus réaliste) le sol : le ciel bleuté et le soleil chaud, en douceur ; l'ombre y est déjà
      else c = vC * lum * mix(vec3(.9, .95, 1.07), vec3(1.03, 1., .93), clamp((lum - .6) / .4, 0., 1.)) * det;   // les objets : leurs paliers, bleutés côté ombre, chauds côté soleil`
        : `c = vC${REEL.matieres ? " * mt" : ""} * lum * det;${ombres ? " c *= mix(vec3(1.), vec3(.93, .97, 1.07), omb);   // … et un peu de bleu du ciel" : ""}`}
      if (uNeige > 0. && n.y > .55 && h21(floor(vW.xz * 2.5)) < uNeige) c = vec3(.92, .95, 1.) * lum;   // la neige tient sur ce qui est à plat
      gl_FragColor = vec4(mix(c * uSombre * uTeinte + vC * eclaire(n) * det, uBrume, brume), 1.); }`;
const MONDE_VS = `attribute float mat; varying vec3 vC, vN, vW; varying float vM, vZ; ${VENT_VS}
    void main() { vC = color; vN = mat3(modelMatrix) * normal; vec4 w = modelMatrix * vec4(position, 1.); ${VENT_VS_MAIN} vW = w.xyz; vM = mat; vec4 mv = viewMatrix * w; vZ = -mv.z; gl_Position = projectionMatrix * mv; }`;
const MAT_MONDE = new THREE.ShaderMaterial({vertexColors: true, side: THREE.DoubleSide, uniforms: MONDE_U, vertexShader: MONDE_VS, fragmentShader: ETAL ? envelopper(mondeFS(EFFETS.ombres)) : mondeFS(EFFETS.ombres)});   // (lot 5) étalonné seulement pendant la passe du héros
const MAT_ABRI = EFFETS.ombres ? new THREE.ShaderMaterial({vertexColors: true, side: THREE.DoubleSide, uniforms: MONDE_U, vertexShader: MONDE_VS, fragmentShader: ETAL ? envelopper(mondeFS(false)) : mondeFS(false)}) : MAT_MONDE;   // le même, sans ombres portées : l'intérieur des grottes
/* les six lumières les plus proches de la caméra (allumées : toujours, ou la nuit), à chaque image */
const LUM_PROCHES = [];
function lumieresProches() {
  const L = MONDE.lumieres || [], U = MAT_MONDE.uniforms, p = camera.position, nuit = COMMUNS.uNuit.value; LUM_PROCHES.length = 0;
  for (const l of L) { const f = l.toujours ? 1 : clamp((nuit - .25) / .5, 0, 1); if (!f) continue; const d = Math.hypot(l.x - p.x, l.y - p.y, l.z - p.z), r = l.t * 1.8 + 2; if (d > r + 70) continue; LUM_PROCHES.push([d - r, l, f, r]); }
  LUM_PROCHES.sort((a, b) => a[0] - b[0]);
  for (let i = 0; i < 6; i++) { const e = LUM_PROCHES[i];
    if (!e) { U.uLp.value[i].set(0, -999, 0, 1); U.uLc.value[i].set(0, 0, 0); continue; }
    const [, l, f, r] = e, k = (l.toujours ? .55 : .5) * f; U.uLp.value[i].set(l.x, l.y, l.z, r); U.uLc.value[i].set(l.c[0] * k, l.c[1] * k, l.c[2] * k); }
}

/* ---- (grand air) le ciel de la scène d'essai : un dégradé, le soleil, des nuages en aplats peints une fois dans une grande image, trois couronnes
   de collines au loin, l'éclat du soleil. Aucun sinus, rien qui bouge au hasard. Les nuages se calculent dans un fil à part (un Worker : ~6 s sur
   le vélo, pendant que le monde se construit), puis apparaissent en fondu ; sans Worker, d'un coup sur le fil principal. ---- */
function bruitsGA(graine) {   // le hasard de la scène d'essai (sans sinus) : le même bruit, la même graine, donc les mêmes nuages
  const h2 = (x, y) => { let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(graine, 2246822519)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const bruit = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    const a = h2(xi, yi), b = h2(xi + 1, yi), c = h2(xi, yi + 1), d = h2(xi + 1, yi + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
  const fbm = (x, y, o = 4) => { let s = 0, a = .5, f = 1, n = 0; for (let i = 0; i < o; i++) { s += a * bruit(x * f + i * 17.3, y * f - i * 9.1); n += a; a *= .5; f *= 2.03; } return s / n; };
  return {bruit, fbm};
}
/* les nuages en aplats (monde/essais/, &nuages=aplats), point par point : la couche vue d'en dessous (un bord franc, trois tons : l'ombre, le corps,
   le liseré doré côté soleil) et les cumulus de l'horizon (le ventre dans l'ombre, le corps, le haut au soleil). Les lignes vont de l'horizon (0) vers
   le haut ; couleurs prémultipliées par la transparence (pas de liseré sombre au bord quand l'image est lissée). Sans rien d'extérieur : elle tourne
   telle quelle dans le Worker. */
function nuagesGA(o) {
  const {bruit, fbm} = o.bruits(o.graine), CW = o.w, CH = o.h, ELMAX = o.elmax * Math.PI / 180, px = new Uint8Array(CW * CH * 4);
  const sst = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const mixc = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const hor = o.hor, lit = o.lit, omb = o.ombre, bordC = o.bord, sAz = o.sAz, sEl = o.sEl, sDx = Math.cos(sAz), sDz = Math.sin(sAz), couv = o.couv, tours = o.tours;
  const S0 = o.graine * 13.7, AMAS = new Float32Array(CW), BASE = new Float32Array(CW);
  for (let i = 0; i < CW; i++) { const a2 = (i + .5) / CW * 2 * Math.PI, c2 = Math.cos(a2), s2 = Math.sin(a2); AMAS[i] = Math.pow(Math.max(0, fbm(c2 * 1.25 + S0, s2 * 1.25 + 3.3, 3) - .44) * 4.4, 1.5); BASE[i] = 4.2 + 2.2 * bruit(c2 * 5 + 40, s2 * 5); }
  for (let j = 0; j < CH; j++) {
    const el = (j + .5) / CH * ELMAX, eD = el * 180 / Math.PI, te = Math.tan(Math.max(el, .004)), voile = sst(14, .5, eD) * .78;   // la brume de l'horizon
    for (let i = 0; i < CW; i++) {
      const az = (i + .5) / CW * 2 * Math.PI, ca = Math.cos(az), sa = Math.sin(az);
      const prox = Math.max(0, Math.cos(az - sAz)) * Math.max(0, 1 - Math.abs(el - sEl) * 1.6);   // près du soleil
      let r = 0, g = 0, b = 0, a = 0;
      if (eD > 1.2) {   // 1. la couche vue d'en dessous
        const d = 1 / te, X = d * ca * 1.15 + S0, Z = d * sa * 1.15, n = fbm(X, Z, 3), dA = sst(couv + .045, couv + .06, n) * sst(2.5, 11, eD);
        if (dA > .002) {
          const n2 = fbm(X + sDx * .09, Z + sDz * .09, 3), l = .55 + (n - n2) * 5.5;
          let c = mixc(mixc(omb, lit, .5), lit, sst(.47, .53, l));
          c = mixc(c, mixc(lit, bordC, .5), sst(couv + .08, couv + .07, n) * sst(.47, .53, l + prox * .3) * (.45 + .55 * prox));
          c = mixc(c, hor, voile * .8); r = c[0]; g = c[1]; b = c[2]; a = dA * (1 - voile * .4);
        }
      }
      if (eD < 34) {   // 2. les cumulus de l'horizon
        const haut = AMAS[i] * 13 * tours;
        if (haut > .4) {
          const base = BASE[i], q1 = fbm(ca * 9 + eD * .18 + 11, sa * 9 - eD * .12, 2), q2 = bruit(ca * 26 + eD * .5 + 3, sa * 26 - eD * .4);
          const bord = base + haut * (.55 + .45 * (1 - Math.abs(2 * q1 - 1))) + (1 - Math.abs(2 * q2 - 1)) * Math.min(2.2, haut * .35) - Math.min(1.5, haut * .2);
          const dedans = sst(base - .02, base + .04, eD) * sst(bord + .05, bord - .05, eD);
          if (dedans > .002) {
            const t = clamp((eD - base) / Math.max(.5, bord - base), 0, 1), bou = fbm(ca * 30 + eD * .6, sa * 30 - eD * .5, 3), cote = Math.cos(az - sAz) * .5 + .5;
            const lu = clamp(clamp(.15 + .75 * Math.pow(t, .8) * (.75 + .5 * cote) + (bou - .5) * .55, 0, 1) - (bou - .5) * .35, 0, 1);
            let c = mixc(mixc(omb, lit, .32), mixc(omb, lit, .72), sst(.38, .42, lu)); c = mixc(c, lit, sst(.7, .74, lu));
            c = mixc(c, mixc(lit, bordC, .55), sst(.6, .68, sst(.7, .2, bord - eD) * (.2 + .8 * cote)) * .9 + prox * .12);
            c = mixc(c, hor, voile * (1 - t * .35));
            const aa = dedans * (1 - voile * .25), an = aa + a * (1 - aa);
            r = (c[0] * aa + r * a * (1 - aa)) / an; g = (c[1] * aa + g * a * (1 - aa)) / an; b = (c[2] * aa + b * a * (1 - aa)) / an; a = an;
          }
        }
      }
      const k = (j * CW + i) * 4, A = clamp(a, 0, 1);
      px[k] = clamp(r, 0, 1) * A * 255; px[k + 1] = clamp(g, 0, 1) * A * 255; px[k + 2] = clamp(b, 0, 1) * A * 255; px[k + 3] = A * 255;
    }
  }
  return px;
}
function cielGrandAir() {
  const U = {uH: {value: new THREE.Vector3(...etalGAJS(GA.ciel[0]))}, uB: {value: new THREE.Vector3(...etalGAJS(GA.ciel[1]))}, uS: COMMUNS.uLueurB, uSolB: COMMUNS.uSolB, uK: {value: GA.lueur}, uBr: GA.etal ? {value: new THREE.Vector3()} : COMMUNS.uBrume,
    uSG: {value: new THREE.Vector3(...(GA.etal ? GA.etal.gain : [1, 1, 1]))}, ...(GA.etal ? {uVig: COMMUNS.uVig, uVR: COMMUNS.uVR} : {}),
    uN: {value: new THREE.DataTexture(new Uint8Array(4), 1, 1)}, uEl: {value: GA.nuages.elmax * Math.PI / 180}, uNa: {value: 0},
    uHaut: {value: new THREE.Vector3()}, uBas: {value: new THREE.Vector3()}, uGris: {value: new THREE.Vector3()}, uCouvert: {value: 0}, uSolC: {value: new THREE.Vector3(...CUIT.soleil)}};   // (les cinq derniers : pour qui lirait encore l'ancien ciel)
  const mat = new THREE.ShaderMaterial({uniforms: U, side: THREE.BackSide, depthWrite: false, depthTest: false,
    vertexShader: `varying vec3 vD; varying float vVigGA; ${VIG_SOMMET_GLSL} void main() { vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); vVigGA = vigSommet(gl_Position); }`,
    fragmentShader: `precision highp float; uniform vec3 uH, uB, uS, uSG, uSolB, uBr; uniform float uK, uEl, uNa; uniform sampler2D uN; varying vec3 vD; varying float vVigGA; ${VIG_GA_GLSL}
      void main() { vec3 d = normalize(vD); float y = d.y;
        vec3 c = mix(uB, uH, smoothstep(0., .62, y)); c = mix(c, uBr, smoothstep(.07, -.03, y));
        float s = max(dot(d, uSolB), 0.);
        c += uS * uSG * (pow(s, 8.) * .3 * uK + pow(s, 120.) * .55 + smoothstep(.99955, .9997, s) * 1.6);
        vec2 uv = vec2(fract(atan(-d.z, d.x) / 6.2831853), asin(clamp(y, -1., 1.)) / uEl);
        if (uv.y > 0. && uv.y < 1.) { vec4 n = texture2D(uN, uv); float k = smoothstep(0., .04, uv.y) * smoothstep(1., .9, uv.y) * uNa; c = c * (1. - n.a * k) + n.rgb * k; }
        gl_FragColor = vec4(c * vigGA() * vVigGA, 1.); }`});
  mat.userData.etal = true;   // (étape 4) déjà étalonné : ses couleurs une fois, ses nuages dans leur fil (il couvre tout l'écran : l'étalonnage au pixel y coûtait cher sur le vélo)
  /* (9/12, phase 1, alléger) le ciel cuit : il couvre tout l'écran, et chaque pixel y cherchait sa direction (atan, asin) et l'éclat du soleil (deux
     puissances) : ~3 ms sur 13 sur le PC en image doublée. Le fond (le dégradé, la brume du bas, la lueur et le disque du soleil) est peint une fois par
     la carte graphique dans une image (2048 × 512, de -6° à 70° de hauteur ; refaite si la brume ou la lueur change) ; la direction de chaque pixel
     vient des sommets de la sphère (sa hauteur et son azimut, exacts aux sommets, mêlés entre eux) : le pixel ne fait que deux lectures, le fond et
     les nuages (la même image qu'avant, aux mêmes coordonnées). ?ciel=calcul : l'ancien. */
  const CUIT_CIEL = PARAMS.get("ciel") !== "calcul", EL0 = -6 * Math.PI / 180, EL1 = 70 * Math.PI / 180;
  let cuireCiel = null;
  if (CUIT_CIEL) {
    const rt = new THREE.WebGLRenderTarget(2048, 512, {minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, stencilBuffer: false});
    rt.texture.wrapS = THREE.RepeatWrapping; rt.texture.wrapT = THREE.ClampToEdgeWrapping; rt.texture.generateMipmaps = false;
    const cuisson = new THREE.ShaderMaterial({uniforms: U, depthTest: false, depthWrite: false,
      vertexShader: "varying vec2 vU; void main() { vU = uv; gl_Position = vec4(position.xy, 0., 1.); }",
      fragmentShader: `precision highp float; uniform vec3 uH, uB, uS, uSG, uSolB, uBr; uniform float uK; varying vec2 vU;
        void main() { float az = vU.x * 6.2831853, el = mix(${EL0.toFixed(7)}, ${EL1.toFixed(7)}, vU.y), ce = cos(el); vec3 d = vec3(cos(az) * ce, sin(el), -sin(az) * ce); float y = d.y;
          vec3 c = mix(uB, uH, smoothstep(0., .62, y)); c = mix(c, uBr, smoothstep(.07, -.03, y));
          float s = max(dot(d, uSolB), 0.);
          c += uS * uSG * (pow(s, 8.) * .3 * uK + pow(s, 120.) * .55 + smoothstep(.99955, .9997, s) * 1.6);
          gl_FragColor = vec4(c, 1.); }`});
    const scC = new THREE.Scene(), camC = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); scC.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), cuisson));
    let sig = ""; const S = [U.uBr, U.uS, U.uH, U.uB, U.uSolB];
    cuireCiel = () => { const k = S.map(u => u.value.x.toFixed(4) + "," + u.value.y.toFixed(4) + "," + u.value.z.toFixed(4)).join("/"); if (k === sig) return; sig = k;
      const r0 = renderer.getRenderTarget(); renderer.setRenderTarget(rt); renderer.render(scC, camC); renderer.setRenderTarget(r0); };
    U.uF = {value: rt.texture};
    mat.vertexShader = `varying vec2 vT; varying float vVigGA; ${VIG_SOMMET_GLSL} void main() { vT = vec2(uv.x + .5, (uv.y - .5) * 3.14159265); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); vVigGA = vigSommet(gl_Position); }`;
    mat.fragmentShader = `precision highp float; uniform float uEl, uNa; uniform sampler2D uN, uF; varying vec2 vT; varying float vVigGA; ${VIG_GA_GLSL}
      void main() { vec3 c = texture2D(uF, vec2(vT.x, (vT.y - ${EL0.toFixed(7)}) * ${(1 / (EL1 - EL0)).toFixed(7)})).rgb;
        vec2 uv = vec2(vT.x, vT.y / uEl);
        if (uv.y > 0. && uv.y < 1.) { vec4 n = texture2D(uN, uv); float k = smoothstep(0., .04, uv.y) * smoothstep(1., .9, uv.y) * uNa; c = c * (1. - n.a * k) + n.rgb * k; }
        gl_FragColor = vec4(c * vigGA() * vVigGA, 1.); }`;
  }
  const m = new THREE.Mesh(new THREE.SphereGeometry(3000, CUIT_CIEL ? 64 : 32, CUIT_CIEL ? 32 : 16), mat); m.frustumCulled = false; m.renderOrder = -1;
  const sc = new THREE.Scene(), loin = new THREE.Group(), couronnes = new THREE.Group(); sc.add(m); sc.add(couronnes); sc.add(loin);
  // les trois couronnes de collines, de plus en plus pâles ; leur pied se fond dans la brume (là où le monde s'arrête, il n'y a plus que la brume)
  const {fbm} = bruitsGA(GA.graine), sol = SOLEIL, matC = new THREE.ShaderMaterial({uniforms: Object.assign({uBrume: COMMUNS.uBrume, uSolB: COMMUNS.uSolB, uLueurB: COMMUNS.uLueurB, uLK: COMMUNS.uLK}, GA.etal ? {uEG: COMMUNS.uEG, uEL: COMMUNS.uEL, uEO: COMMUNS.uEO, uELu: COMMUNS.uELu, uESat: COMMUNS.uESat, uVig: COMMUNS.uVig, uVR: COMMUNS.uVR} : {}),
    vertexShader: `attribute vec3 teinte; attribute float aBas; uniform vec3 uBrume, uSolB, uLueurB; uniform float uLK; varying vec3 vC; ${BRUME_DIR_GLSL} ${ETAL_GA_GLSL} ${VIG_SOMMET_GLSL}
      void main() { vec4 w = modelMatrix * vec4(position, 1.); vec3 d = w.xyz - cameraPosition; float f = 1. - exp(-length(d) * .000153);
        vC = etalGA(mix(teinte, brumeDir(d), ${PARAMS.get("monde") === "bd" ? "f * .85" : "max(f, aBas)"}));   /* (?monde=bd, les images de ChatGPT) des montagnes en aplats : plus de pied fondu dans la brume */ gl_Position = projectionMatrix * viewMatrix * w; vC *= vigSommet(gl_Position); }`,
    fragmentShader: `precision highp float; varying vec3 vC; ${VIG_GA_GLSL} void main() { gl_FragColor = vec4(vC * vigGA(), 1.); }`});
  GA.couronnes.forEach((base, k) => { const R = [1700, 2500, 3600][k], haut = [120, 240, 420][k], pos = [], col = [], bas = [], N = 300;
    for (let i = 0; i <= N; i++) { const a = i / N * Math.PI * 2, x = Math.cos(a), z = Math.sin(a), crete = Math.pow(fbm(x * 1.7 + k * 5, z * 1.7 + k * 3.3, 4), 1.5) * 2.1;
      pos.push(x * R, 20 + haut * crete, z * R, x * R, -60, z * R);
      const ch = base.map((v, q) => { const b = v + (1 - v) * .06 * (2 - k); return b + (CUIT.soleil[q] - b) * Math.max(0, x * sol.x + z * sol.z) * GA.lueur * .22; });
      col.push(...ch, ...ch); bas.push(0, 1); }
    const idx = []; for (let i = 0; i < N; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); }
    if (PAYS_PUYS && k === 1) chainePuys(pos,col,bas,idx,R);
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("teinte", new THREE.Float32BufferAttribute(col, 3)); g.setAttribute("aBas", new THREE.Float32BufferAttribute(bas, 1)); g.setIndex(idx);
    const c = new THREE.Mesh(g, matC); c.frustumCulled = false; couronnes.add(c); });
  // l'éclat du soleil : une étoile douce (le monde, dessiné par-dessus, la cache quand quelque chose passe devant)
  const flare = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({uniforms: {uS: COMMUNS.uLueurB}, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, depthTest: false,
    vertexShader: "varying vec2 vU; void main() { vU = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
    fragmentShader: `precision mediump float; uniform vec3 uS; varying vec2 vU; void main() { float r = length(vU), ax = abs(vU.x), ay = abs(vU.y);
      float star = max(smoothstep(.035, 0., ay) * (1. - ax), smoothstep(.035, 0., ax) * (1. - ay)) * .55 + max(smoothstep(.02, 0., abs(vU.x - vU.y) * .7), smoothstep(.02, 0., abs(vU.x + vU.y) * .7)) * (1. - r) * .25;
      float g = pow(max(1. - r, 0.), 3.) * .6; gl_FragColor = vec4(uS * (star * (1. - r) + g), 1.); }`}));
  flare.position.copy(sol).multiplyScalar(2900); flare.lookAt(0, 0, 0); flare.scale.setScalar(990); flare.renderOrder = 4; flare.frustumCulled = false; sc.add(flare);
  // les nuages : dans un Worker si possible
  const NW = 4096, NH = 768, o = {w: NW, h: NH, elmax: GA.nuages.elmax, graine: GA.graine, hor: GA.ciel[1], lit: GA.nuages.lit, ombre: GA.nuages.ombre, bord: GA.nuages.bord,
    couv: GA.nuages.couv, tours: GA.nuages.tours, sAz: Math.atan2(-sol.z, sol.x), sEl: Math.asin(sol.y), etal: GA.etal}, t0 = performance.now();
  const poser = px => { const t = new THREE.DataTexture(px, NW, NH, THREE.RGBAFormat); t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.ClampToEdgeWrapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.generateMipmaps = false; t.needsUpdate = true;
    U.uN.value = t; CIEL_GA.ms = Math.round(performance.now() - t0); CIEL_GA.pret = performance.now(); };
  const etalNuages = (px, E) => { if (!E) return px; const c = [0, 0, 0]; for (let k = 0; k < px.length; k += 4) { const a = px[k + 3] / 255; if (a <= 0) continue; c[0] = px[k] / 255 / a; c[1] = px[k + 1] / 255 / a; c[2] = px[k + 2] / 255 / a; etalPx(c, E); for (let q = 0; q < 3; q++) px[k + q] = Math.min(1, Math.max(0, c[q])) * a * 255; } return px; };
  const surPlace = () => poser(etalNuages(nuagesGA(Object.assign({bruits: bruitsGA}, o)), o.etal));
  try { const w = new Worker(URL.createObjectURL(new Blob([`const bruitsGA = ${bruitsGA.toString()};\nconst nuagesGA = ${nuagesGA.toString()};\n${etalPx.toString()}\nconst etalNuages = ${etalNuages.toString()};\nonmessage = e => { const px = etalNuages(nuagesGA(Object.assign({bruits: bruitsGA}, e.data)), e.data.etal); postMessage(px, [px.buffer]); };`], {type: "text/javascript"})));
    w.onmessage = e => { poser(e.data); w.terminate(); }; w.onerror = () => { w.terminate(); surPlace(); }; w.postMessage(o); }
  catch (e) { surPlace(); }
  renderer.setClearColor(new THREE.Color(...GA.ciel[0]));
  return {m, U, loin, couronnes, flare, cuire: cuireCiel, y: 0, scene: sc, cam: new THREE.PerspectiveCamera(52, 1.6, 10, 4000), jour: {haut: GA.ciel[0], bas: GA.ciel[1]}, animes: [], centre: true};
}
const CIEL_GA = {ms: null, pret: 0, base: (() => { let b = Infinity; const Y = (typeof PISTE !== "undefined" && PISTE.Y) || []; for (let i = 0; i < Y.length; i++) if (Y[i] < b) b = Y[i]; return isFinite(b) ? b : 0; })()};   // (grand air) le temps de calcul des nuages, le moment où ils sont arrivés (le fondu en part), la hauteur du pied des couronnes
const CIEL = GA ? cielGrandAir() : (() => { const W = 2048, H = 512, HOR = Math.round(H * .952), T2 = Math.PI * 2;
  const peindre = dessin => { const c = toile(W, H), x = c.getContext("2d"), im = x.createImageData(W, H), d = im.data;
    dessin((X, Y, col) => { if (Y < 0 || Y >= H) return; const k = (Y * W + ((X % W) + W) % W) * 4; d[k] = col[0] * 255; d[k + 1] = col[1] * 255; d[k + 2] = col[2] * 255; d[k + 3] = 255; });
    x.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; return t; };
  const m1 = hex(BIOME.ciel.montagnes[0]), m2 = hex(BIOME.ciel.montagnes[1]), s = (X, a, ph) => Math.sin(X / W * T2 * a + ph), relief = BIOME.ciel.relief === undefined ? 1 : BIOME.ciel.relief;
  const paysage = peindre(px => { for (let X = 0; X < W; X++) { const loin = (16 + 34 * (.5 + .5 * (s(X, 3, 1) * .5 + s(X, 7, 2.2) * .3 + s(X, 15, .4) * .2))) * relief, presM = (6 + 14 * (.5 + .5 * (s(X, 5, 3) * .55 + s(X, 11, 1.3) * .3 + s(X, 23, 2) * .15))) * relief;
    for (let e = 0; e < loin; e++) px(X, HOR - e, e < presM ? m2 : e > loin - 5 && loin > 40 ? [.96, .98, 1] : m1); } });
  const nuages = peindre(px => { const R = hasard(4), blanc = [1, 1, 1], gris = [.8, .87, .95];
    for (let k = 0; k < 30; k++) { const cx0 = R() * W, base = HOR - 70 - R() * 230, n = 3 + Math.floor(R() * 4), lobes = []; let lx = 0;
      for (let j = 0; j < n; j++) { const r = 9 + R() * 16; lobes.push([lx, r, r * (.55 + R() * .3)]); lx += r * (.9 + R() * .5); }
      for (let X = -30; X < lx + 30; X++) for (let Y = -34; Y <= 0; Y++) { let dans = false; for (const [ox, rx, ry] of lobes) if ((X - ox) ** 2 / (rx * rx) + (Y * Y) / (ry * ry) < 1) { dans = true; break; }
        if (dans) px(Math.round(cx0 + X), Math.round(base + Y), Y > -3 ? gris : blanc); } } });
  const haut = hex(BIOME.ciel.haut), bas = hex(BIOME.ciel.bas), v3 = c => ({value: new THREE.Vector3(...c)});
  const U = {tP: {value: paysage}, tN: {value: nuages}, uHaut: v3(haut), uBas: v3(bas), uLoin: v3([1, 1, 1]), uNuage: v3([1, 1, 1]), uGris: v3([.62, .66, .72]), uCouvert: {value: 0}, uEtoiles: {value: 0}, uGraine: {value: ((NIVEAU.graine || 1) * 17.31) % 97}, uDens: {value: .0028 * (NIVEAU.etoiles || (.55 + .9 * h2(NIVEAU.graine || 1, 3)))},
    uSol: v3([0, -1, 0]), uSolC: v3([1, .97, .8]), uLune: v3([0, -1, 0]), uDefile: {value: 0}, uEclair: {value: 0}, uT: COMMUNS.uT, uHor: {value: 1 - HOR / H}};
  const mat = new THREE.ShaderMaterial({uniforms: U, side: THREE.BackSide, depthWrite: false, depthTest: false,
    vertexShader: "varying vec2 vUv; varying vec3 vP; void main() { vUv = uv; vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }",
    fragmentShader: `uniform sampler2D tP, tN; uniform vec3 uHaut, uBas, uLoin, uNuage, uGris, uSol, uSolC, uLune; uniform float uCouvert, uEtoiles, uDefile, uEclair, uT, uHor, uGraine, uDens; varying vec2 vUv; varying vec3 vP;
      float h21(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      void main() { float e = (vUv.y - uHor) / (1. - uHor); vec3 dir = normalize(vP), c = uBas;
        if (e > 0.) { float u = pow(clamp(e / .8, 0., 1.), .7); c = mix(uBas, uHaut, ${REEL.lumiere ? "u" : "floor(u * 12. + .5) / 12."}); }   // le dégradé, en bandes (rendu plus réaliste : fondu)
        c = mix(c, uGris, uCouvert * .82);
        if (e > .02) {
          if (uEtoiles > 0.) { float vis = uEtoiles * (1. - uCouvert) * smoothstep(.02, .12, e);   // des étoiles fixes, comme de vraies étoiles : chacune son éclat, aucune ne clignote
            vec2 g = floor(vec2(vUv.x * 1400., vUv.y * 340.)); float h = h21(g + uGraine);
            if (h > 1. - uDens) { float b = fract(h * 917.3); c = mix(c, mix(vec3(1., .97, .86), vec3(.86, .93, 1.), fract(h * 53.1)), vis * (.22 + .78 * b * b * b)); }
            float gros = 0.;   // de rares étoiles plus brillantes : une petite croix
            if (h21(g * .71 + uGraine + 11.) > .99935) gros = 1.;
            else if (h21((g + vec2(1., 0.)) * .71 + uGraine + 11.) > .99935 || h21((g - vec2(1., 0.)) * .71 + uGraine + 11.) > .99935 || h21((g + vec2(0., 1.)) * .71 + uGraine + 11.) > .99935 || h21((g - vec2(0., 1.)) * .71 + uGraine + 11.) > .99935) gros = .4;
            c = mix(c, vec3(1., .99, .94), vis * gros); }
          float ds = dot(dir, uSol), k = 1. - uCouvert * .9;
          if (ds > .9989) c = mix(c, uSolC, k); else if (ds > .9955) c = mix(c, uSolC, .32 * k); else if (ds > .986) c = mix(c, uSolC, .13 * k);${REEL.lumiere ? `
          c += uSolC * (pow(max(ds, 0.), 60.) * .2 + pow(max(ds, 0.), 5.) * .07) * k;   // (rendu plus réaliste) le halo du soleil, large et doux` : ""}
          float dl = dot(dir, uLune); if (dl > .9992 && dot(dir, normalize(uLune + vec3(.03, .012, .02))) < .9994) c = mix(c, vec3(.96, .97, .88), k); }
        vec4 n1 = texture2D(tN, vec2(vUv.x + uT * uDefile, vUv.y)), n2 = texture2D(tN, vec2(vUv.x * 2. + uT * uDefile * 1.6 + .37, vUv.y * 1.35 - .28));
        c = mix(c, n2.rgb * uNuage * .9, n2.a * smoothstep(.25, .8, uCouvert));
        c = mix(c, n1.rgb * uNuage, n1.a);
        vec4 p = texture2D(tP, vUv); c = mix(c, mix(p.rgb * uLoin, c, .3 * uCouvert), p.a);
        gl_FragColor = vec4(c + uEclair * .35, 1.); }`});
  const RAYON = 1700, HC = 1800, m = new THREE.Mesh(new THREE.CylinderGeometry(RAYON, RAYON, HC, 64, 1, true), mat);
  m.frustumCulled = false; const sc = new THREE.Scene(), loin = new THREE.Group(); sc.add(m); sc.add(loin); renderer.setClearColor(new THREE.Color(...haut));
  return {m, U, loin, y: HC / 2 - HC * (1 - HOR / H), scene: sc, cam: new THREE.PerspectiveCamera(52, 1.6, 10, 4000), jour: {haut, bas}, animes: []}; })();

/* ---- le lointain : de grands repères au-delà du monde (un volcan, de hautes montagnes, une ville), toujours dans la même direction.
   Un niveau les nomme : "lointain": [{"o": "volcan", "cap": 140, "taille": 1}] (cap : en degrés, 0 = droit devant au départ, 90 = à droite).
   Les recettes sont dans contenu/lointains (LOINTAINS.volcan = (F, o, R, K) => …), en mètres, à 1 400 m de distance. ---- */
// (le registre LOINTAINS est déclaré dans decor.js, avec les autres : le contrôle sans dessin charge les recettes sans ce fichier)
const MAT_LOIN = new THREE.ShaderMaterial({vertexColors: true, side: THREE.DoubleSide, uniforms: {uSoleil: {value: SOLEIL}, uTeinte: COMMUNS.uTeinte, uVoile: COMMUNS.uBrume, uT: COMMUNS.uT},
  vertexShader: "attribute float mat; varying vec3 vC, vN; varying float vM, vY; void main() { vC = color; vN = mat3(modelMatrix) * normal; vec4 w = modelMatrix * vec4(position, 1.); vY = w.y - modelMatrix[3].y; vM = mat; gl_Position = projectionMatrix * viewMatrix * w; }",
  fragmentShader: `uniform vec3 uSoleil, uTeinte, uVoile; uniform float uT; varying vec3 vC, vN; varying float vM, vY;
    void main() { float lum = .62 + .38 * (dot(normalize(vN), uSoleil) * .5 + .5); lum = floor(lum * 5. + .5) / 5.;
      bool feu = vM > 3.5; vec3 c = feu ? vC * (.85 + .15 * sin(uT * 1.7 + vY * .03)) : vC * lum * uTeinte;
      float v = mix(1., .34 + .3 * (1. - smoothstep(0., 300., vY)), smoothstep(-8., 40., vY));   // le pied se perd dans la brume de l'horizon
      gl_FragColor = vec4(mix(c, uVoile, feu ? v * .35 : v), 1.); }`});
/* un panache (la fumée d'un volcan, d'une cheminée d'usine) : des bouffées en pixels, un peu transparentes, qui montent, gonflent,
   dérivent avec le vent et s'effacent ; une nouvelle part sans cesse. K.panache({x, y, z, haut, large, vent, duree, n, couleur}) */
const PANACHE_U = {uT: COMMUNS.uT, uHpx: {value: 800}, uTeinte: COMMUNS.uTeinte, uVoile: COMMUNS.uBrume};
function panache(g, o) {
  const n = o.n || 16, pos = [], ph = [], gr = [];
  for (let k = 0; k < n; k++) { pos.push(o.x || 0, o.y || 0, o.z || 0); ph.push(k / n); gr.push(h2(k + 1, 7)); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute("aPh", new THREE.Float32BufferAttribute(ph, 1)); geo.setAttribute("aGr", new THREE.Float32BufferAttribute(gr, 1));
  const v = x => ({value: x}), m = new THREE.Points(geo, new THREE.ShaderMaterial({transparent: true, depthWrite: false,
    uniforms: Object.assign({uH: v(o.haut || 420), uL: v(o.large || 110), uV: v(o.vent || 150), uD: v(o.duree || 45), uC: v(new THREE.Vector3(...hex(o.couleur || "#B4AEB8")))}, PANACHE_U),
    vertexShader: `attribute float aPh, aGr; uniform float uT, uHpx, uH, uL, uV, uD; varying float vA, vGr;
      void main() { float age = fract(uT / uD + aPh);
        vec3 p = position + vec3(uV * age * age + sin(aGr * 40. + age * 3.) * uL * .45 * age, uH * (age * .8 + .2 * sqrt(age)), cos(aGr * 30.) * uL * .3 * age);
        vec4 mv = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * mv;
        float taille = uL * (.4 + age * 1.5) * (.8 + .4 * aGr) * length(modelMatrix[0].xyz);
        gl_PointSize = min(taille * projectionMatrix[1][1] * uHpx * .5 / -mv.z, 400.);
        vA = smoothstep(0., .12, age) * (1. - smoothstep(.4, 1., age)); vGr = aGr; }`,
    fragmentShader: `uniform vec3 uC, uTeinte, uVoile; varying float vA, vGr;
      float h21(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      void main() { vec2 q = (floor(gl_PointCoord * 16.) + .5) / 16.; float r = length(q - .5) * 2. + .22 * h21(floor(q * 5.) + vGr * 17.) - .11;   // un bord bosselé
        float a = (1. - smoothstep(.55, .95, r)) * vA * .5; a = floor(a * 5. + .5) / 5.; if (a < .05) discard;   // la transparence en paliers, comme un sprite
        vec3 c = uC * (.8 + .32 * (1. - q.y) + .06 * step(.5, h21(floor(q * 8.) + vGr)));
        gl_FragColor = vec4(mix(c * uTeinte, uVoile, .28), a); }`}));
  m.frustumCulled = false; g.add(m);
}
function construireLointain() {
  const R = hasard((NIVEAU.graine || 1) * 31 + 5), liste = NIVEAU.lointain || BIOME.lointain || [];
  for (const o of liste) {
    const recette = LOINTAINS[o.o]; if (!recette) { console.warn("Repère lointain inconnu : " + o.o); continue; }
    const cap = (o.cap || 0) * Math.PI / 180, dist = 1400 * (o.dist || 1), F = new Forme(), g = new THREE.Group();
    recette(F, o, R, {anime(f) { f.groupe = g; CIEL.animes.push(f); }, panache(p) { panache(g, p); }});
    const m = F.maille(MAT_LOIN); if (!m) continue;
    m.frustumCulled = false; g.add(m); g.position.set(Math.sin(cap) * dist, o.y || 0, -Math.cos(cap) * dist); g.rotation.y = -cap; g.scale.setScalar(o.taille || 1); CIEL.loin.add(g);
  }
  for (const a of CIEL.animes) if (a.forme) { a.maille = a.forme.maille(MAT_LOIN); a.maille.frustumCulled = false; a.groupe.add(a.maille); }
}
function animerLointain(t) { for (const a of CIEL.animes) a.maj(a.maille, t); }

/* ---- la petite image, et le contour sombre autour des formes proches ---- */
let cible = null;
/* (1/12) le héros net : sur l'écran léger (depart.js), le monde reste dessiné en gros pixels, mais ton dresseur, son vélo et ton Pokémon sont
   redessinés par-dessus à la finesse de l'écran (une image k fois plus grande, k entier : chaque gros pixel du monde = k × k pixels de l'écran).
   Le monde y écrit sa profondeur en s'agrandissant (gl_FragDepth) : le héros passe derrière ce qui est devant lui. ?net=1 l'impose, ?net=0 l'enlève. */
const NET = {actif: CONTOUR && !DA && (PARAMS.get("net") === "1" || LEGER && PARAMS.get("net") !== "0"), k: 1, w: 0, h: 0};
if (!NET.actif) camera.layers.enable(2);   // (8/12) sans passe du héros (la lumière cuite), le héros est dessiné avec le monde
const POST = {scene: new THREE.Scene(), cam: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1),
  mat: new THREE.ShaderMaterial({depthTest: NET.actif, depthWrite: NET.actif, depthFunc: THREE.AlwaysDepth, extensions: {fragDepth: NET.actif}, uniforms: {tC: {value: null}, tD: {value: null}, uPx: {value: new THREE.Vector2()}, uN: {value: camera.near}, uF: {value: camera.far}},
    vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }",
    fragmentShader: `uniform sampler2D tC, tD; uniform vec2 uPx; uniform float uN, uF; varying vec2 vUv;
      float lin(vec2 uv) { float z = texture2D(tD, uv).x * 2. - 1.; return 2. * uN * uF / (uF + uN - z * (uF - uN)); }
      void main() { vec3 c = texture2D(tC, vUv).rgb; float z = lin(vUv);
        float a = lin(vUv + vec2(uPx.x, 0.)), b = lin(vUv - vec2(uPx.x, 0.)), u = lin(vUv + vec2(0., uPx.y)), d = lin(vUv - vec2(0., uPx.y));
        // (18/11, Kiki : des traits noirs sur l'herbe au loin, qui s'effacent en approchant) un saut de profondeur ne fait un contour que s'il est
        // franc par rapport à la pente de la surface elle-même : le sol vu de loin, rasant, change déjà vite d'un pixel à l'autre, et une petite
        // marche entre deux morceaux du sol (le ruban des rives et la grille) n'est pas le bord d'une forme
        float m = max(max(a - z - 6. * max(z - b, 0.), b - z - 6. * max(z - a, 0.)), max(u - z - 6. * max(z - d, 0.), d - z - 6. * max(z - u, 0.)));
        float bord = step(z * .1 + .3, m) * (1. - smoothstep(22., 110., z));   // (7/12, plan Pathetico lot 1) l'encre s'efface doucement dès 22 m (avant : franche jusqu'à 55 m) : pas de gros traits sur le second plan
        ${REEL.lumiere ? `c = clamp(mix(c, c * .55, bord * .6), 0., 1.);   // (rendu plus réaliste) un contour plus léger, des couleurs un peu plus riches et contrastées, le bord de l'image un peu plus sombre
        c = mix(vec3(dot(c, vec3(.299, .587, .114))), c, 1.1); c = clamp(c, 0., 1.); c = mix(c, c * c * (3. - 2. * c), .25);
        c *= 1. - .2 * smoothstep(.42, .78, length((vUv - .5) * vec2(1.25, 1.)));
        gl_FragColor = vec4(c, 1.); }` : "gl_FragColor = vec4(mix(c, c * .5, bord * .85), 1.); }"}`})};
/* (1/12, deuxième chantier de fluidité) avec le héros net, le contour se calcule à la finesse du monde (960 × 540 sur le vélo depuis l'étape 4, 640 × 360 après un cran de finesse en moins) et non plus pour
   chaque pixel de l'écran (quatre fois de trop : les quatre pixels d'un gros pixel lisaient les mêmes texels) ; une copie l'agrandit et pose la
   profondeur du monde pour le héros. Même image au pixel près (le bord assombri du rendu plus réaliste se fait dans la copie, à la finesse de
   l'écran comme avant) ; ~2 ms de moins par image sur l'écran du vélo. */
/* (9/12, Pathetico monde : la DA à part de l'architecture) Kiki : « c'est exactement le même style sur les 3, juste l'architecture » ; il veut une DA
   qui se reconnaisse et suive n'importe quel pays (Allemagne, France, Texas, Japon). Le pays = les recettes (contenu/objets/monde-style.js, ?archi=) ;
   la DA = la FAÇON de dessiner, ici une passe sur toute l'image (couleur + profondeur), la même quel que soit le décor. À l'essai, sur le PC d'abord :
   ?da=ligne (ligne claire, encre et aplats de BD), ?da=peinte (peinture à l'huile, touches de pinceau), ?da=pixel (pixel art en 3D, à mettre avec
   &h=270), ?da=aquarelle (papier, couleurs qui s'accumulent au bord). Sans ?da : rien ne change. Coût sur le vélo pas encore mesuré. */
const DA_GLSL = {
  commun: `uniform sampler2D tC, tD; uniform vec2 uPx; uniform float uN, uF; varying vec2 vUv;
    ${H21_GLSL}
    float lin(vec2 uv) { float z = texture2D(tD, uv).x * 2. - 1.; return 2. * uN * uF / (uF + uN - z * (uF - uN)); }
    vec3 col(vec2 uv) { return texture2D(tC, uv).rgb; }
    float lum(vec3 c) { return dot(c, vec3(.299, .587, .114)); }
    float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
      return mix(mix(h21(i), h21(i + vec2(1., 0.)), f.x), mix(h21(i + vec2(0., 1.)), h21(i + 1.), f.x), f.y); }
    /* les bords : silhouette (saut de profondeur) et pli (la pente de la surface qui change : 1/z est linéaire sur un plan) */
    vec2 bords(vec2 uv, vec2 o) { float z = lin(uv), a = lin(uv + vec2(o.x, 0.)), b = lin(uv - vec2(o.x, 0.)), u = lin(uv + vec2(0., o.y)), d = lin(uv - vec2(0., o.y));
      float m = max(max(a - z - 6. * max(z - b, 0.), b - z - 6. * max(z - a, 0.)), max(u - z - 6. * max(z - d, 0.), d - z - 6. * max(z - u, 0.)));
      float sil = step(z * .06 + .15, m);
      float iz = 1. / z, lap = (abs(1. / a + 1. / b - 2. * iz) + abs(1. / u + 1. / d - 2. * iz)) / iz;
      float pli = step(.018, lap) * (1. - sil);
      return vec2(sil, pli) * (1. - smoothstep(25., 120., z)); }`,
  /* ligne claire : couleurs franches et claires (la dominante bleue retirée), deux tons par couleur (lumière, ombre) avec la teinte gardée, encre noire
     épaisse aux silhouettes, aux plis et aux changements nets de couleur (les fenêtres, les colombages), ciel en trois aplats */
  ligne: `float heros(vec2 uv) { return step(texture2D(tC, uv).a, .75); }
    void main() { vec4 c4 = texture2D(tC, vUv); vec3 c = c4.rgb; bool ciel = texture2D(tD, vUv).x > .9999; float h = step(c4.a, .75), z = lin(vUv);
      c *= vec3(1.06, 1.02, .9); c = pow(clamp(c, 0., 1.), vec3(.85)) * 1.05;
      float l = max(lum(c), 1e-3); vec3 t = c / l; t = mix(vec3(1.), t, mix(.9, 1.15, smoothstep(.05, .25, l)));   // (9/12) les sombres restent sombres (le cuissard noir, les pneus), sans prendre de couleur
      if (h > .5) {}   // le coureur a déjà ses deux aplats (cuisson.js)
      else if (!ciel) { float q = l * 4., k = (floor(q) + smoothstep(.4, .6, fract(q))) / 4.; l = mix(l, max(k, .03), .7); }   // des paliers doux : chaque couleur en deux ou trois tons
      else { float q = l * 3.; l = (floor(q) + smoothstep(.45, .55, fract(q))) / 3. + .12; }
      c = clamp(t * l, 0., 1.);
      vec2 e = ciel ? vec2(0.) : bords(vUv, uPx * 2.2);
      vec3 dx = col(vUv + vec2(uPx.x * 1.5, 0.)) - col(vUv - vec2(uPx.x * 1.5, 0.)), dy = col(vUv + vec2(0., uPx.y * 1.5)) - col(vUv - vec2(0., uPx.y * 1.5));
      float tr = ciel || h > .5 ? 0. : smoothstep(.34, .48, length(dx) + length(dy)) * (1. - smoothstep(10., 32., z));   // le trait entre deux couleurs seulement de près : au loin, les roseaux et les tournesols faisaient des gribouillis noirs
      float encre = max(max(e.x, e.y), tr * .85);
      /* (9/12) le héros : un contour épais tout autour (on cherche, sur un petit cercle, un pixel du coureur devant soi, ou du décor derrière soi), et
         des traits intérieurs plus fins que ceux du décor (un bras devant le maillot, la jambe devant le cadre) */
      for (int i = 0; i < 8; i++) { float a = float(i) * .7854; vec2 o = vec2(cos(a), sin(a)) * uPx * 2.6; float hn = heros(vUv + o);
        if (hn != h) { float zn = lin(vUv + o); if (h < .5 ? zn < z - .15 : zn > z + .15) encre = 1.; } }   // la profondeur relue seulement au bord du coureur
      if (h > .5) { vec2 o = uPx * 1.3; float a = lin(vUv + vec2(o.x, 0.)), b = lin(vUv - vec2(o.x, 0.)), u = lin(vUv + vec2(0., o.y)), d = lin(vUv - vec2(0., o.y));
        float m = max(max(a - z - 3. * max(z - b, 0.), b - z - 3. * max(z - a, 0.)), max(u - z - 3. * max(z - d, 0.), d - z - 3. * max(z - u, 0.)));
        encre = max(step(.035 + z * .008, m), e.y); }
      gl_FragColor = vec4(mix(c, vec3(.07, .06, .09), encre), 1.); }`,
  /* peinte : un filtre de Kuwahara (quatre carrés autour du pixel, on garde la moyenne du plus calme : les surfaces deviennent des touches de
     pinceau, les bords restent nets), lumière dorée et ombres bleu-violet bien marquées, plus de contraste, un trait brun léger aux silhouettes */
  peinte: `vec4 quart(vec2 uv, vec2 s) { vec3 m = vec3(0.), m2 = vec3(0.);
      for (int i = 0; i < 5; i++) for (int j = 0; j < 5; j++) { vec3 c = col(uv + vec2(float(i), float(j)) * s * uPx * 1.6); m += c; m2 += c * c; }
      m /= 25.; m2 = m2 / 25. - m * m; return vec4(m, m2.r + m2.g + m2.b); }
    void main() { bool ciel = texture2D(tD, vUv).x > .9999;
      vec4 q = quart(vUv, vec2(-1., -1.)), r = quart(vUv, vec2(1., -1.)), s = quart(vUv, vec2(-1., 1.)), t = quart(vUv, vec2(1., 1.));
      vec4 b = q; if (r.w < b.w) b = r; if (s.w < b.w) b = s; if (t.w < b.w) b = t;
      vec3 c = b.rgb * vec3(1.06, 1., .9); float l = lum(c);
      c = pow(clamp(c, 0., 1.), vec3(.82)); l = lum(c);
      c = mix(c * vec3(.8, .78, 1.) + vec3(.02, 0., .05), c * vec3(1.22, 1.08, .84) + vec3(.05, .03, 0.), smoothstep(.2, .55, l));
      c = mix(vec3(lum(c)), c, 1.3); c = (c - .5) * 1.12 + .5;
      float g = vn(gl_FragCoord.xy * vec2(.08, .3) + vn(gl_FragCoord.xy * .02) * 6.);
      c *= .94 + .12 * g;
      vec2 e = ciel ? vec2(0.) : bords(vUv, uPx * 1.5);
      gl_FragColor = vec4(mix(clamp(c, 0., 1.), vec3(.2, .1, .08), e.x * .6), 1.); }`,
  /* pixel art : petite image agrandie en gros pixels (&h=270), chaque pixel ramené à la couleur la plus proche d'une palette de 24 couleurs faite
     pour le jeu (terre, briques, herbes, ciel, toits), contour d'un pixel plus sombre */
  pixel: `vec3 PAL[24];
    void main() {
      PAL[0] = vec3(.10, .09, .14); PAL[1] = vec3(.25, .20, .27); PAL[2] = vec3(.45, .38, .40); PAL[3] = vec3(.68, .62, .58);
      PAL[4] = vec3(.90, .86, .76); PAL[5] = vec3(1., .98, .92); PAL[6] = vec3(.45, .22, .18); PAL[7] = vec3(.72, .30, .22);
      PAL[8] = vec3(.93, .47, .30); PAL[9] = vec3(.98, .74, .42); PAL[10] = vec3(.62, .45, .28); PAL[11] = vec3(.82, .66, .45);
      PAL[12] = vec3(.16, .32, .22); PAL[13] = vec3(.25, .52, .25); PAL[14] = vec3(.50, .72, .30); PAL[15] = vec3(.80, .86, .45);
      PAL[16] = vec3(.16, .22, .42); PAL[17] = vec3(.24, .42, .68); PAL[18] = vec3(.42, .66, .86); PAL[19] = vec3(.72, .88, .96);
      PAL[20] = vec3(.36, .36, .46); PAL[21] = vec3(.55, .56, .62); PAL[22] = vec3(.85, .30, .38); PAL[23] = vec3(.55, .36, .55);
      vec3 c = col(vUv); bool ciel = texture2D(tD, vUv).x > .9999;
      c *= vec3(1.06, 1.02, .9); c = pow(clamp(c, 0., 1.), vec3(.85));
      vec2 p = mod(gl_FragCoord.xy, 2.); float bay = (p.x < .5 ? (p.y < .5 ? 0. : .75) : (p.y < .5 ? .5 : .25)) - .375;
      if (ciel) c += bay * .06;
      vec3 best = PAL[0]; float dm = 9.;
      for (int i = 0; i < 24; i++) { vec3 d = (c - PAL[i]) * vec3(.9, 1.2, .7); float k = dot(d, d); if (k < dm) { dm = k; best = PAL[i]; } }
      vec2 e = ciel ? vec2(0.) : bords(vUv, uPx);
      if (max(e.x, e.y) > .5) best = best * .4 + vec3(.03, .02, .06);
      gl_FragColor = vec4(best, 1.); }`,
  /* aquarelle : couleurs claires et chaudes, le blanc du papier qui passe, le pigment qui s'accumule au bord des taches de couleur, le grain du
     papier, des bords qui tremblent un peu, un trait de crayon léger aux silhouettes */
  aquarelle: `void main() { bool ciel = texture2D(tD, vUv).x > .9999;
      vec2 w = (vec2(vn(gl_FragCoord.xy * .045), vn(gl_FragCoord.xy * .045 + 17.)) - .5) * uPx * 6.;
      vec2 uv = vUv + w;
      vec3 c = (col(uv) * 4. + col(uv + vec2(uPx.x * 2., 0.)) + col(uv - vec2(uPx.x * 2., 0.)) + col(uv + vec2(0., uPx.y * 2.)) + col(uv - vec2(0., uPx.y * 2.))) / 8.;
      vec3 dx = col(uv + vec2(uPx.x * 3., 0.)) - col(uv - vec2(uPx.x * 3., 0.)), dy = col(uv + vec2(0., uPx.y * 3.)) - col(uv - vec2(0., uPx.y * 3.));
      float g = clamp(length(dx) + length(dy), 0., 1.);
      c *= vec3(1.1, 1.03, .86); c = pow(clamp(c, 0., 1.), vec3(.7));
      float l = lum(c); c = mix(vec3(l), c, 1.05); c = mix(c, vec3(1., .97, .9), .2);
      c *= 1. - .42 * smoothstep(.05, .35, g);
      float p = vn(gl_FragCoord.xy * .5) * .5 + vn(gl_FragCoord.xy * .13) * .35 + vn(gl_FragCoord.xy * .03) * .15;
      c *= .92 + .11 * p - .1 * (1. - l) * vn(gl_FragCoord.xy * .9);
      vec2 e = ciel ? vec2(0.) : bords(vUv, uPx * 1.2);
      c = mix(c, vec3(.32, .26, .24), max(e.x * .55, e.y * .25));
      gl_FragColor = vec4(clamp(c, 0., 1.), 1.); }`};
if (DA) POST.mat.fragmentShader = DA_GLSL.commun + "\n" + DA_GLSL[DA];
const POST_FS = POST.mat.fragmentShader, VIGNETTE = /\n\s*c \*= 1\. - \.2 \* smoothstep\(\.42, \.78[^;]*;/;
/* (2/12, phase 1 du plan graphique, lot 3) les bords lissés sur l'écran léger : un anticrénelage par calcul (FXAA, la version courte de Timothy Lottes,
   domaine public) dans la passe du contour, à la finesse du monde. Cinq lectures trouvent un bord et sa direction, quatre de plus le long du bord ;
   la cible du monde est lue avec lissage (aux centres des pixels, la même valeur : le contour et la copie ne changent pas). Le héros net n'y passe pas.
   Mesuré sur le vélo : +1,6 ms par image (20,2 → 21,8 sans plafond, au départ du circuit du jour). Le MSAA (4 ou 2 échantillons par pixel) a été
   essayé d'abord : +23 ms, puis +10,8 ms avec une seule résolution par image (Chrome ne donne pas au jeu la résolution dans la mémoire de la carte) :
   refusé. ?aa=1 (seulement avec le héros net, donc l'écran léger). ÉTEINT par défaut depuis le tour de Kiki (2/12) : il bave les personnages en pixels
   (les villageois « en aquarelle ») et les petits objets au loin (une voiture floue) ; il coûtait aussi 1,5 ms en roulant. */
const AA = NET.actif && PARAMS.get("aa") === "1";
const FXAA_GLSL = `vec3 fxaa(vec2 uv) { vec3 L = vec3(.299, .587, .114), m = texture2D(tC, uv).rgb;
      float nw = dot(texture2D(tC, uv - uPx).rgb, L), ne = dot(texture2D(tC, uv + vec2(uPx.x, -uPx.y)).rgb, L), sw = dot(texture2D(tC, uv + vec2(-uPx.x, uPx.y)).rgb, L), se = dot(texture2D(tC, uv + uPx).rgb, L), lm = dot(m, L);
      float lo = min(lm, min(min(nw, ne), min(sw, se))), hi = max(lm, max(max(nw, ne), max(sw, se))); if (hi - lo < max(.0312, hi * .125)) return m;   // pas de bord : le pixel tel quel
      vec2 d = vec2(-((nw + ne) - (sw + se)), (nw + sw) - (ne + se)); float r = max((nw + ne + sw + se) * .03125, 1. / 128.);
      d = clamp(d / (min(abs(d.x), abs(d.y)) + r), -8., 8.) * uPx;
      vec3 a = .5 * (texture2D(tC, uv + d * (1. / 3. - .5)).rgb + texture2D(tC, uv + d * (2. / 3. - .5)).rgb);
      vec3 b = a * .5 + .25 * (texture2D(tC, uv - d * .5).rgb + texture2D(tC, uv + d * .5).rgb); float lb = dot(b, L);
      return lb < lo || lb > hi ? a : b; }`;
/* (2/12, phase 1, lot 4) l'agrandissement net, en option (?nettete=1, avec le héros net) : le monde agrandi avec lissage (au lieu de gros pixels de 2 × 2)
   puis la netteté RCAS de FSR 1 (AMD, licence MIT) à la finesse de l'écran : cinq lectures ; chaque voisin est rapproché du centre autant que son
   entourage le permet, sans halo. La plus belle image (nette comme le cycliste), mais +4,8 ms par image sur le vélo (21,6 → 26,5 sans plafond, au
   départ) ; choisie par Kiki sur images le 2/12, mais trop chère en roulant : au banc d'un tour à 30 images/s, 27,7 images/s et 9,2 % d'images en retard
   (0,6 % sans elle), et dans le jeu le régulateur aurait baissé la finesse de tout le décor. Laissée éteinte jusqu'à ce que les phases 2 et 3 du plan
   libèrent ~5 ms. Mesurés et écartés : le lissage seul, gratuit mais flou ; la netteté à la finesse du monde, en passe à part (+2 ms, grain de la route
   trop dur) ou dans la passe du contour (presque gratuite mais l'image reste celle du lissage seul) ; ne plus écrire la profondeur hors du héros :
   −0,6 ms seulement. */
const NETTETE = NET.actif && PARAMS.get("nettete") === "1";
const RCAS_GLSL = `uniform vec2 uP2; uniform float uNet;
    vec3 rcas(vec2 uv) { vec3 b = texture2D(tC, uv - vec2(0., uP2.y)).rgb, d = texture2D(tC, uv - vec2(uP2.x, 0.)).rgb, e = texture2D(tC, uv).rgb, f = texture2D(tC, uv + vec2(uP2.x, 0.)).rgb, h = texture2D(tC, uv + vec2(0., uP2.y)).rgb;
      vec3 mn = min(min(b, d), min(f, h)), mx = max(max(b, d), max(f, h)), lo = max(-mn / (4. * mx + 1e-4), (1. - mx) / (4. * mn - 4. - 1e-4));
      float l = max(-.1875, min(max(lo.r, max(lo.g, lo.b)), 0.)) * uNet; return (l * (b + d + f + h) + e) / (4. * l + 1.); }`;
if (NET.actif) {
  POST.petit = new THREE.ShaderMaterial({depthTest: false, depthWrite: false, uniforms: POST.mat.uniforms, vertexShader: POST.mat.vertexShader,
    fragmentShader: AA ? POST_FS.replace(VIGNETTE, "").replace("varying vec2 vUv;", "varying vec2 vUv;\n      " + FXAA_GLSL).replace("vec3 c = texture2D(tC, vUv).rgb;", "vec3 c = fxaa(vUv);") : POST_FS.replace(VIGNETTE, "")});
  POST.copie = new THREE.ShaderMaterial({depthTest: true, depthWrite: true, depthFunc: THREE.AlwaysDepth, extensions: {fragDepth: true}, uniforms: {tC: {value: null}, tD: POST.mat.uniforms.tD, uP2: {value: new THREE.Vector2()}, uNet: {value: 1}}, vertexShader: POST.mat.vertexShader,
    fragmentShader: `uniform sampler2D tC, tD; varying vec2 vUv;${NETTETE ? RCAS_GLSL : ""} void main() { vec3 c = ${NETTETE ? "rcas(vUv)" : "texture2D(tC, vUv).rgb"};${REEL.lumiere ? " c *= 1. - .2 * smoothstep(.42, .78, length((vUv - .5) * vec2(1.25, 1.)));" : ""} gl_FragColor = vec4(c, 1.); gl_FragDepthEXT = texture2D(tD, vUv).x; }`});
  POST.mat.fragmentShader = POST_FS.replace(/}\s*$/, " gl_FragDepthEXT = texture2D(tD, vUv).x; }");   // (le héros net sur un écran où le monde a déjà sa pleine finesse : le contour et la profondeur d'un coup, comme avant)
  if (ETAL) { Object.assign(POST.mat.uniforms, ETAL_U); POST.petit.fragmentShader = envelopper(POST.petit.fragmentShader, true); POST.mat.fragmentShader = envelopper(POST.mat.fragmentShader, true); }   // (lot 5) le monde étalonné à sa finesse
}
const QUAD = new THREE.PlaneGeometry(2, 2);
POST.scene.add(new THREE.Mesh(QUAD, POST.mat));
if (POST.petit) { POST.scenePetit = new THREE.Scene(); POST.scenePetit.add(new THREE.Mesh(QUAD, POST.petit)); POST.sceneCopie = new THREE.Scene(); POST.sceneCopie.add(new THREE.Mesh(QUAD, POST.copie)); }
/* (grand air) l'étalonnage de toute l'image, celui de la scène d'essai (gain, relevé des noirs, saturation, ombres bleutées, lumières dorées, vignette) :
   le monde, le ciel et le coureur sont dessinés dans une image à la finesse de l'écran, puis recopiés à l'écran par cette passe. ?etal=0 : sans elle. */
const VIG = GA && GA.etal && PARAMS.get("vig") === "voile" ? (() => {   // (étape 4, pour comparer : ?vig=voile) l'ancien vignetage : un voile qui multiplie l'image déjà dessinée ; il est maintenant dans les matériaux (vigGA)
  const mat = new THREE.ShaderMaterial({depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor,
    uniforms: {uV: {value: GA.etal.vig}}, vertexShader: "varying vec2 vU; void main() { vU = uv; gl_Position = vec4(position.xy, 0., 1.); }",
    fragmentShader: "precision mediump float; uniform float uV; varying vec2 vU; void main() { vec2 q = vU - .5; gl_FragColor = vec4(vec3(1. - uV * dot(q, q)), 1.); }"});
  const sc = new THREE.Scene(), m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat); m.frustumCulled = false; sc.add(m); return {sc}; })() : null;
let ETAL_GA_N = 0; const _BRG = [0, 0, 0];
/* (8/12, étape 4) l'ordre de dessin : les objets d'abord, puis le sol de la ville, son sol au loin, et le terrain naturel en dernier ; ce qui est
   caché derrière n'est plus calculé du tout (la carte graphique rejette le pixel avant de le peindre). Le terrain était peint sous tout le sol de la
   ville puis recouvert : 3,8 couches par pixel au halage, 2,35 ainsi (mesuré sur le PC) ; image identique. ?ordre_sol=0 : l'ordre d'avant */
/* (9/12, phase 1, alléger) le ciel APRÈS le monde, seulement là où le monde n'a rien dessiné : chaque matériau du monde marque ses pixels (le
   « stencil », un repère par pixel), puis le ciel (la sphère, les collines, le lointain, l'éclat du soleil) ne se peint que sur les pixels restés
   vides ; avant, il était peint sur tout l'écran puis recouvert (au halage, aux deux tiers). Même image, sauf derrière ce qui est transparent devant
   le ciel (rare : une feuille qui vole) : la couleur du haut du ciel au lieu du ciel. ?ciel_apres=0 : l'ancien ordre. */
const CIEL_APRES = !!GA && !CONTOUR && PARAMS.get("ciel_apres") !== "0", _STENCIL = new WeakSet();
function stencilCiel() {
  const marquer = (sc, ciel) => sc.traverse(o => { const ms = o.material; if (!ms) return; for (const m of [].concat(ms)) { if (_STENCIL.has(m)) continue; _STENCIL.add(m);
    m.stencilWrite = true; m.stencilFail = m.stencilZFail = THREE.KeepStencilOp;
    if (ciel) { m.stencilFunc = THREE.EqualStencilFunc; m.stencilRef = 0; m.stencilFuncMask = 0xff; m.stencilWriteMask = 0; m.stencilZPass = THREE.KeepStencilOp; }
    else { m.stencilFunc = THREE.AlwaysStencilFunc; m.stencilRef = 1; m.stencilWriteMask = 0xff; m.stencilZPass = THREE.ReplaceStencilOp; } } });
  marquer(CIEL.scene, true); marquer(scene, false); }
const ORDRE_SOL = PARAMS.get("ordre_sol") === "0" ? null : {plan: 1, "plan-herbe": 1, "plan-loin": 2, terrain: 3};
let ORDRE_N = 0; const ordonnerSol = () => { if (ORDRE_SOL) scene.traverse(o => { const k = ORDRE_SOL[o.name]; if (k !== undefined && o.renderOrder === 0) o.renderOrder = k; }); };
let cible2 = null;   // le contour à la finesse du monde, avant d'être agrandi (le héros net seulement)
function tailleEcran() {
  const [W, H, asp] = tailleImage(); HAUT = H; PANACHE_U.uHpx.value = H; NET.w = W; NET.h = H;
  const court = Math.min(innerWidth, innerHeight) * (devicePixelRatio || 1);
  const petitCote = Math.min(W, H);
  NET.k = NET.actif ? clamp(Math.round(court / petitCote), 1, Math.max(1, Math.floor((petitCote >= 480 ? 1100 : 760) / petitCote))) : 1;   // l'écran du vélo : 540 × 2 = 1 080 (le monde à 540) ; si la finesse du monde baisse à 360, le héros reste à 720 (× 3 = 1 080 coûtait 2,5 images/s avec le dresseur 3D)
  renderer.setSize(W * NET.k, H * NET.k, false); camera.aspect = asp; camera.updateProjectionMatrix();
  if (COMMUNS.uVR) COMMUNS.uVR.value.set(1 / (CONTOUR ? W : W * NET.k), 1 / (CONTOUR ? H : H * NET.k));   // (étape 4) le vignetage : la taille de l'image où l'on dessine
  if (CONTOUR) { if (cible) { cible.depthTexture.dispose(); cible.dispose(); }
    const lisse = AA && NET.k > 1 ? THREE.LinearFilter : THREE.NearestFilter;   // (lot 3) le FXAA lit entre deux pixels
    cible = new THREE.WebGLRenderTarget(W, H, {minFilter: lisse, magFilter: lisse});
    cible.depthTexture = new THREE.DepthTexture(W, H); cible.depthTexture.type = THREE.UnsignedIntType;
    POST.mat.uniforms.tC.value = cible.texture; POST.mat.uniforms.tD.value = cible.depthTexture; POST.mat.uniforms.uPx.value.set(1 / W, 1 / H);
    if (cible2) { cible2.dispose(); cible2 = null; }
    if (POST.petit && NET.k > 1) { const f = NETTETE ? THREE.LinearFilter : THREE.NearestFilter;   // (lot 4) l'agrandissement net lit entre deux pixels du monde
      cible2 = new THREE.WebGLRenderTarget(W, H, {minFilter: f, magFilter: f, depthBuffer: false}); POST.copie.uniforms.tC.value = cible2.texture; POST.copie.uniforms.uP2.value.set(1 / (W * NET.k), 1 / (H * NET.k)); } }
}
addEventListener("resize", tailleEcran); tailleEcran();
/* (étape 13, lot 3) une longue ville tirée au sort : un maillage qui ne se voit que de près (max), ou de loin à la place d'un autre (min). Vide sur tous les autres circuits. */
const LOIN = [];
const LOIN_K = LEGER ? .65 : 1;   // (1/12) l'écran léger : le détail d'une longue ville bascule vers sa version simple plus tôt (85 m au lieu de 130)
function voirLoin(m, min, max) { min *= LOIN_K; max *= LOIN_K; const g = m.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); LOIN.push({m, x: g.boundingSphere.center.x, z: g.boundingSphere.center.z, r: g.boundingSphere.radius, min, max}); }
function majLoin() { for (const q of LOIN) { const d = Math.max(0, Math.hypot(camera.position.x - q.x, camera.position.z - q.z) - q.r); q.m.visible = d >= q.min && d < q.max; } }
// 14H-6. Essai isolé de la proposition de Claude. Activation explicite pour les mesures.
const ENVOI_ANTICIPE = PARAMS.get("flush")==="1";
function dessiner() { if (LOIN.length) majLoin();   // d'abord le ciel (sa propre caméra, qui ne fait que tourner), puis le monde par-dessus
  renderer.info.reset(); renderer.autoClear = false;
  CIEL.cam.quaternion.copy(camera.quaternion); CIEL.cam.fov = camera.fov; CIEL.cam.aspect = camera.aspect; CIEL.cam.updateProjectionMatrix(); CIEL.m.position.y = CIEL.centre ? 0 : CIEL.y - camera.position.y; CIEL.loin.position.y = -camera.position.y;
  if (GA) { CIEL.couronnes.position.y = CIEL_GA.base - camera.position.y; CIEL.U.uNa.value = CIEL_GA.pret ? Math.min(1, (performance.now() - CIEL_GA.pret) / 2000) : 0; }   // (grand air) les collines au pied du circuit ; les nuages arrivent en fondu
  if (GA && GA.etal) { const b = COMMUNS.uBrume.value; _BRG[0] = b.x; _BRG[1] = b.y; _BRG[2] = b.z; etalPx(_BRG, GA.etal); CIEL.U.uBr.value.set(_BRG[0], _BRG[1], _BRG[2]); if (ETAL_GA_N++ % 30 === 0) etalGATout(); }   // (étape 4) un matériau arrivé depuis (le fantôme, une tenue) apprend l'étalonnage avant de servir
  if (ORDRE_N++ % 30 === 0) ordonnerSol();   // (un morceau arrivé depuis, les longues routes)
  if (CIEL.cuire && CIEL.m.visible) CIEL.cuire();
  if (CIEL_APRES) { if (ORDRE_N % 10 === 1) stencilCiel(); renderer.setRenderTarget(null); renderer.clear(); renderer.render(scene, camera); if (ENVOI_ANTICIPE) renderer.getContext().flush(); if (CIEL.m.visible) renderer.render(CIEL.scene, CIEL.cam); }
  else { renderer.setRenderTarget(CONTOUR ? cible : null); renderer.clear(); if (CIEL.m.visible) renderer.render(CIEL.scene, CIEL.cam); renderer.clearDepth(); renderer.render(scene, camera); if (ENVOI_ANTICIPE) renderer.getContext().flush(); }
  if (VIG && !CONTOUR) renderer.render(VIG.sc, POST.cam);   // (grand air) le vignetage
  if (CONTOUR) {
    if (cible2) { renderer.setRenderTarget(cible2); renderer.render(POST.scenePetit, POST.cam); renderer.setRenderTarget(null); renderer.clear(); renderer.render(POST.sceneCopie, POST.cam); }   // (1/12) le contour en petit, puis agrandi avec la profondeur du monde
    else { renderer.setRenderTarget(null); renderer.clear(); renderer.render(POST.scene, POST.cam); } }
  if (NET.actif) {   // le héros, net, par-dessus
    const R = herosAPart(), enfants = scene.children, seuls = R.length > 0 && R.every(r => r.parent === scene), au = scene.autoUpdate; scene.autoUpdate = false; camera.layers.set(2);
    if (seuls) scene.children = R;   // (1/12) three.js ne parcourt plus les ~1 250 morceaux du monde pour trouver le héros (le même dessin : seuls eux sont dans la couche 2)
    const E = ETAL ? etalHeros(R) : null;
    try { renderer.render(scene, camera); } finally { scene.children = enfants; camera.layers.set(0); scene.autoUpdate = au; if (E) { ETAL_U.uEtal.value = 0; for (const u of E) u.value = 0; } } }
  if (typeof dessinerTraits === "function") dessinerTraits();   // (12/12, Bulle, lot 3) les traits de vitesse, par-dessus tout (jeu/vitesse.js)
  if (ENVOI_ANTICIPE) renderer.getContext().flush();
}
/* (lot 5) le héros étalonné pendant sa passe : uEtal = 1 le temps de la passe (le monde, qui partage son matériau, dessiné avant, ne l'est pas deux fois).
   Un matériau du héros qui ne sait pas encore s'étalonner l'apprend une fois (son shader enveloppé) ; une copie de MAT_MONDE a son propre uEtal. */
const ETAL_FAITS = new WeakSet(), ETAL_COPIES = [];
function etalHeros(R) {
  ETAL_U.uEtal.value = 1; ETAL_COPIES.length = 0;
  for (const r of R) r.traverse(o => { if (!o.material) return;
    for (const m of [].concat(o.material)) {
      if (!ETAL_FAITS.has(m)) { ETAL_FAITS.add(m);
        if (m.isShaderMaterial) { if (!m.uniforms.uEtal) { m.uniforms.uEtal = ETAL_U.uEtal; m.uniforms.uEtalP = ETAL_U.uEtalP; m.uniforms.uLut = ETAL_U.uLut; m.fragmentShader = envelopper(m.fragmentShader); m.needsUpdate = true; } }
        else { const f0 = m.onBeforeCompile; m.onBeforeCompile = (s, rr) => { if (f0) f0.call(m, s, rr); s.uniforms.uEtal = ETAL_U.uEtal; s.uniforms.uEtalP = ETAL_U.uEtalP; s.uniforms.uLut = ETAL_U.uLut; s.fragmentShader = envelopper(s.fragmentShader); };
          const k0 = m.customProgramCacheKey; m.customProgramCacheKey = () => (k0 ? k0.call(m) : "") + "|etal"; m.needsUpdate = true; } }
      const u = m.uniforms && m.uniforms.uEtal; if (u && u !== ETAL_U.uEtal) { u.value = 1; ETAL_COPIES.push(u); } } });
  return ETAL_COPIES;
}
/* (1/12) l'écran léger : tout le monde envoyé une fois à la carte graphique pendant le chargement (formes, images, shaders). Sinon chaque morceau part
   la première fois qu'il entre dans le champ, et sur l'écran du vélo un gros morceau de décor coûtait une à trois secondes à 7-20 images/s.
   Une image du monde entier, sans rien cacher ni rien couper, dans une cible de 4 × 4 pixels ; puis tout est remis comme avant. */
async function toutEnvoyer(cede) {
  etalGATout();   // (étape 4) l'étalonnage dans les shaders avant qu'ils partent à la carte graphique
  const etat = [], maillages = [];
  scene.traverse(o => {
    etat.push([o, o.visible, o.frustumCulled]);
    const dessin = o.isMesh || o.isPoints || o.isLine;
    o.visible = !dessin; o.frustumCulled = false;
    if (dessin) maillages.push(o);
  });
  const cible = new THREE.WebGLRenderTarget(4, 4), ancienneCible = renderer.getRenderTarget();
  const masque = camera.layers.mask;
  try {
    camera.layers.enableAll(); renderer.setRenderTarget(cible);
    let pause = performance.now();
    for (let k = 0; k < maillages.length; k += 40) {
      const fin = Math.min(k + 40, maillages.length);
      for (let i = k; i < fin; i++) maillages[i].visible = true;
      renderer.render(scene, camera);
      for (let i = k; i < fin; i++) maillages[i].visible = false;
      if (cede && performance.now() - pause >= 35) {
        renderer.setRenderTarget(ancienneCible);
        await cede(); renderer.setRenderTarget(cible); pause = performance.now();
      }
    }
  } finally {
    camera.layers.mask = masque; renderer.setRenderTarget(ancienneCible); cible.dispose();
    for (const [o, visible, culling] of etat) { o.visible = visible; o.frustumCulled = culling; }
  }
}
/* ce qui est « toi » : le vélo et son dresseur, le dresseur en sprite, ton Pokémon qui court à côté (pas dans l'eau : le nageur se mêle à la surface).
   Rangés dans la couche 2 : le monde (couche 0) ne les dessine plus, la passe du héros ne dessine qu'eux. */
function herosAPart() {
  const R = [];
  if (typeof VELO !== "undefined" && VELO.g) R.push(VELO.g);
  if (typeof COUREUR !== "undefined" && COUREUR.g) R.push(COUREUR.g);   // (7/12, lot 2) ton coureur d'Échappée Belle (contenu/montures/figurine.js)
  if (typeof FANTOME_VELO !== "undefined" && FANTOME_VELO.g) R.push(FANTOME_VELO.g);   // (2/12) copie de VELO.g, donc dans la couche 2 : sans lui ici, le fantôme à vélo n'était plus dessiné nulle part sur l'écran léger
  if (typeof CYC_PL !== "undefined") for (const k in CYC_PL) if (CYC_PL[k].m) R.push(CYC_PL[k].m);
  if (typeof nageur !== "undefined" && nageur && nageur.m && !(typeof Nageur !== "undefined" && nageur instanceof Nageur)) R.push(nageur.m);
  for (const r of R) r.traverse(o => { if (o.layers.mask !== 4) o.layers.set(2); });
  return R;
}
