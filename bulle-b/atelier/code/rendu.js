let HAUT = 432;
const CUIT = (() => { const s = ("").split(",").map(Number), az = (isFinite(s[0]) && s[0] ? s[0] : 212) * Math.PI / 180, el = (isFinite(s[1]) && s[1] ? s[1] : 31) * Math.PI / 180;
  return {actif: true, sol: new THREE.Vector3(Math.cos(el) * Math.cos(az), Math.sin(el), -Math.cos(el) * Math.sin(az)).normalize(),
    soleil: hex("#FFE7C4"), soleilK: 1.05, ciel: hex("#8AACE6"), rebond: hex("#9A7A5A"), cielK: .66, expo: 1.15}; })();
const GA = ({ciel: [hex("#1A49AE"), hex("#D8EEF7")], brume: hex("#C9DEEC"), lueur: .75, graine: 9,
  nuages: {couv: .5, tours: 1.25, lit: hex("#FFF4DE"), ombre: hex("#8395C8"), bord: hex("#FFC37A"), elmax: 42},
  eau: [hex("#18589A"), hex("#96CCEA")], couronnes: [hex("#5D7DA8"), hex("#7A97BF"), hex("#A3B9D8")],
  etal: ({gain: [1.05, 1.0, .96], lift: [0, .01, .04], sat: 1.15, vig: .42, ombre: [-.03, .0, .055], lumiere: [.05, .02, -.03]})});
GA.ciel = [hex("#327AB5"),hex("#E4EAF0")];
  GA.brume = hex("#DFE3DA");
  GA.couronnes = ["#537778","#738DA0","#9AAAC0"].map(c => hex(c));
  Object.assign(GA.nuages,{couv:.39,tours:1.04,lit:hex("#FFF4E4"),ombre:hex("#A2B0CB"),bord:hex("#FFDEB5")});
  GA.etal.vig = .23;
// Horizon 18G. Angles vus depuis la route. Dessin d'après les cinq vues de référence.
function chainePuys(pos,col,bas,idx,R){
 const rad=Math.PI/180;
 function point(x,y,d,c){const a=(7+x)*rad;pos.push(d*Math.cos(a),d*y*.81,d*Math.sin(a));col.push(...c);bas.push(0)}
 function bande(c,d,p){
  let k=bas.length;
  for(const [x,y,b] of p){point(x,y,R-d,hex(c));point(x,b,R-d,hex(c))}
  for(let i=1;i<p.length;i++,k+=2)idx.push(k,k+1,k+2,k+2,k+1,k+3)
 }
 {
 // Profils en degrés, calés sur l'antenne. Cratères érodés et coulées dans le même maillage que le dôme.
function creteN(c,d,p){
 bande(c,d,p.map(([a,h])=>[a,h,-.072]))
}
creteN('#667d94',16,[[-84,.054],[-72,.121],[-65,.133],[-60,.16],[-58,.167],[-56,.16],[-52,.143],[-50,.138],[-48,.143],[-46,.159],[-44,.17],[-41,.172],[-39,.166],[-36,.143],[-32,.127],[-26,.111],[-22,.105],[-17,.129],[-14,.14],[-10,.133],[-3,.09],[12,.09],[19,.137],[26,.143],[30,.137],[34,.145],[39,.174],[41,.18],[43,.182],[46,.173],[49,.15],[54,.135],[57,.121],[64,.114],[70,.133],[74,.146],[79,.147],[87,.103],[95,.075]])
creteN('#496772',76,[[12,.058],[18,.09],[22,.104],[26,.129],[28,.153],[29.5,.161],[31,.163],[32.5,.156],[33.5,.154],[35,.158],[36.3,.157],[37.5,.151],[40,.127],[42,.112],[46,.094],[50,.089],[54,.1],[60,.127],[65,.13],[69,.103],[75,.095],[81,.084],[92,.046]])
bande('#758b79',79,[[22,.104,.104],[26,.128,.099],[28,.152,.113],[29.5,.16,.12],[31,.162,.148],[32.5,.155,.143],[33.5,.153,.144],[35,.157,.15],[36.3,.156,.141],[37.5,.15,.143],[40,.126,.125]])
bande('#5b7a72',82,[[26,.114,.095],[28,.141,.111],[29,.145,.12],[31,.142,.118],[32,.136,.105],[34,.129,.124],[35,.12,.111],[39,.105,.093],[42,.095,.091]])
creteN('#456969',95,[[6,.022],[14,.06],[18,.074],[20,.088],[23,.096],[26,.092],[30,.081],[35,.078],[40,.084],[46,.098],[51,.112],[54,.105],[57,.092],[63,.088],[72,.047]])
creteN('#506e77',81,[[-68,.052],[-57,.081],[-51,.101],[-48,.113],[-45,.125],[-42,.132],[-39,.125],[-36,.111],[-32,.105],[-29,.116],[-26,.123],[-24,.14],[-23,.146],[-21,.151],[-19.5,.151],[-18,.146],[-15,.117],[-12,.097],[-8,.074]])
bande('#738873',84,[[-32,.104,.102],[-26,.122,.102],[-24,.139,.118],[-23,.145,.128],[-21,.15,.129],[-20,.15,.14],[-18,.145,.145]])
// Côté descente, ensellement puis crête asymétrique.
creteN('#597583',24,[[79,.038],[86,.079],[94,.092],[101,.087],[106,.104],[110,.125],[113,.132],[116,.128],[118,.12],[124,.107],[129,.114],[132,.124],[135,.129],[139,.145],[142,.147],[145,.139],[149,.114],[154,.1],[161,.094],[173,.048]])

 }
 const profil=[[-42,0],[-36,.088],[-32,.115],[-29,.116],[-26,.093],[-23,.079],[-19,.09],[-15,.105],[-12,.112],[-10,.126],[-8.4,.144],[-7,.163],[-5.65,.192],[-4.8,.207],[-4.15,.215],[-3.4,.220],[-2.8,.229],[-2.23,.234],[-1.85,.236],[-1.05,.235],[-.34,.230],[.45,.228],[1.28,.229],[2.12,.225],[3.1,.222],[4.02,.216],[4.72,.207],[5.49,.195],[6.5,.17],[7.6,.147],[9.2,.126],[11,.108],[14,.093],[17,.097],[21,.131],[24,.139],[26,.136],[29,.114],[32,.089],[37,.078],[42,0]];
 bande('#405d75',35,profil.map(([x,y])=>[x,y,-.04]));
 bande('#718b66',43,profil.slice(9,28).map(([x,y],i)=>[x,y,[.122,.132,.149,.158,.173,.181,.18,.194,.2,.202,.199,.204,.21,.206,.212,.211,.208,.202,.193,.18][i]]));
 bande('#53756b',48,[[-9,.129,.114],[-6,.174,.14],[-4.6,.19,.153],[-3.42,.206,.174],[-2.9,.199,.168],[-2.1,.202,.189],[-.86,.203,.194],[.65,.208,.202],[1.31,.207,.203],[2.31,.211,.207],[3.94,.209,.198],[4.5,.204,.197]]);
 bande('#8e995f',50,[[-4.2,.214,.212],[-2.8,.226,.217],[-2.1,.233,.22],[-1.35,.233,.225],[-.3,.227,.221],[.45,.225,.218],[1.22,.227,.218],[2.45,.222,.217],[3.43,.217,.214]]);
 bande('#335c60',54,[[-18,.082,.049],[-11,.105,.05],[-8,.133,.05],[-6.3,.146,.05],[-5,.143,.05],[-4.3,.152,.05],[-3.2,.148,.05],[-1,.145,.05],[1,.15,.05],[2,.159,.05],[3,.151,.05],[4.7,.166,.05],[5.8,.162,.05],[7.2,.145,.05],[10,.108,.05],[14,.081,.05],[19,.07,.05]]);
 // Route en balcon et lacet à gauche, interrompus à la lisière.
 bande('#597764',52,[[-3.4,.202,.174],[-2.8,.217,.197],[-2.1,.221,.214],[-1.88,.22,.216]]);
 bande('#506d69',51,[[.15,.202,.198],[.95,.208,.179],[1.44,.208,.196],[2.12,.211,.207]]);
 bande('#607c69',52,[[2.9,.213,.207],[3.72,.208,.176],[4.3,.201,.191]]);
 bande('#8e947d',58,[[-5.65,.19,.188],[-5.23,.185,.1825],[-4.15,.179,.1765],[-3.1,.175,.1725],[-1.2,.17,.1675],[.5,.165,.1625],[2.4,.162,.16],[3.25,.161,.16]]);
 bande('#8e947d',59,[[-5.65,.19,.188],[-4.96,.195,.1925],[-4.11,.2,.199]]);
 const bloc=(x,X,b,h,c,d=65)=>bande(c,d,[[x+.64,h,b-.002],[X+.64,h,b-.002]]);
 bloc(-2.77,-1.03,.232,.240,'#39495b');
 bloc(-2.65,-2.14,.239,.244,'#485161');
 bloc(-1.48,-.82,.231,.237,'#59616a');
 bloc(.86,1.66,.224,.232,'#536071');
 bloc(-2.53,-2.41,.244,.254,'#526175');
 bloc(-2.05,-1.53,.239,.247,'#2f4556');
 bande('#394f60',67,[[-1.349,.273,.246],[-.97,.273,.246]]);
 bloc(-1.86,-1.62,.246,.273,'#dee1d5',70);
 bloc(-2.03,-1.56,.271,.274,'#526477',72);
 bloc(-1.90,-1.68,.274,.290,'#42556a',68);
}


const FINESSE = {cran: 0};
function tailleImage() {
  const dpr = devicePixelRatio || 1, w = Math.max(1, innerWidth), h = Math.max(1, innerHeight), asp = clamp(w / h, .4, 2.6), court = Math.min(w, h) * dpr;
  let petit;
  if (+PARAMS.get("h")) petit = clamp(+PARAMS.get("h"), 240, 1080);
  else petit = Math.round(court * (FINESSE.cran > 0 ? 0.8333333333333334 : 1));
  return asp >= 1 ? [Math.round(petit * asp), petit, asp] : [petit, Math.round(petit / asp), asp];
}
const canvas = $("c"), renderer = new THREE.WebGLRenderer({canvas, antialias: false, powerPreference: "high-performance", alpha: false, desynchronized: false});   /* (Bulle, lot 4) ?gl_alpha=1, ?gl_desync=1 : pour le banc du coût fixe seulement (jeu/diag.js) */
renderer.setPixelRatio(1); renderer.info.autoReset = false;
if (LEGER) renderer.debug.checkShaderErrors = false;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(52, 1.6, .5, 420);
const BRUME = GA.brume, B0 = 60, B1 = 400;
scene.fog = new THREE.Fog(new THREE.Color(...BRUME), B0, B1);
const SOLEIL = CUIT.sol.clone();
const VISION = {b0: B0, b1: B1};
const COMMUNS = {uBrume: {value: new THREE.Vector3(...BRUME)}, uB0: {value: B0}, uB1: {value: B1}, uSombre: {value: 1}, uT: {value: 0}, uTeinte: {value: new THREE.Vector3(1, 1, 1)},
  uNuit: {value: 0}, uPluie: {value: 0}, uNeige: {value: 0}, uLueur: {value: new THREE.Vector3(1, .92, .6)},
  uSolB: {value: SOLEIL}, uLueurB: {value: new THREE.Vector3(...CUIT.soleil)}, uLK: {value: GA.lueur},
  ...(({uEG: {value: new THREE.Vector3(...GA.etal.gain)}, uEL: {value: new THREE.Vector3(...GA.etal.lift)}, uEO: {value: new THREE.Vector3(...GA.etal.ombre)}, uELu: {value: new THREE.Vector3(...GA.etal.lumiere)}, uESat: {value: GA.etal.sat}, uVig: {value: ["0", "voile"].includes(null) || ((true)) ? 0 : GA.etal.vig}, uVR: {value: new THREE.Vector2(1, 1)}}))};
const BRUME_DIR_GLSL = "vec3 brumeDir(vec3 d) { float g = pow(max(dot(normalize(d), uSolB), 0.), 5.) * uLK; return mix(uBrume, uLueurB, min(g, 1.)); }";
const ETAL_GA_GLSL = `uniform vec3 uEG, uEL, uEO, uELu; uniform float uESat; 
  vec3 etalGA(vec3 c) { float l = dot(c, vec3(.2126, .7152, .0722)); c = mix(vec3(l), c, uESat); c = c * uEG + uEL * (1. - c);
    c = c + uEO * (1. - smoothstep(0., .55, l)) + uELu * smoothstep(.45, 1., l); return c; }`;
function etalPx(c, E, o) { o = o || c; const sst = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const l = .2126 * c[0] + .7152 * c[1] + .0722 * c[2], so = 1 - sst(0, .55, l), lu = sst(.45, 1, l);
  for (let k = 0; k < 3; k++) { let v = l + (c[k] - l) * E.sat; v = v * E.gain[k] + E.lift[k] * (1 - v); o[k] = v + E.ombre[k] * so + E.lumiere[k] * lu; } return o; }
const etalGAJS = c => etalPx(c, GA.etal, [0, 0, 0]);
const VIG_GA_GLSL = "float vigGA() { return 1.; }";
const VIG_SOMMET_GLSL = "uniform float uVig; float vigSommet(vec4 p) { vec2 q = clamp(p.xy / max(p.w, 1e-3), -1., 1.) * .5; return 1. - uVig * dot(q, q); }";
const ETAL_GA_FAITS = new WeakSet();
function etalGAMateriau(m) {
  if (ETAL_GA_FAITS.has(m)) return; ETAL_GA_FAITS.add(m); if (m.userData && m.userData.etal) return;
  if ((m.blending === THREE.AdditiveBlending) || m.blending === THREE.MultiplyBlending || m.blending === THREE.CustomBlending || m.colorWrite === false) return;
  const U = {uEG: COMMUNS.uEG, uEL: COMMUNS.uEL, uEO: COMMUNS.uEO, uELu: COMMUNS.uELu, uESat: COMMUNS.uESat, uVig: COMMUNS.uVig, uVR: COMMUNS.uVR};
  const som = true, main0 = t => t.replace(/void\s+main\s*\(\s*\)/, "void main0()");
  const env = fs => main0(fs) + "\n" + ETAL_GA_GLSL + "\n" + VIG_GA_GLSL + (som ? "\nvarying float vVigGA;" : "") + "\nvoid main() { main0(); gl_FragColor.rgb = etalGA(gl_FragColor.rgb) * " + (som ? "vVigGA" : "vigGA()") + "; }";
  const envV = vs => som ? main0(vs) + "\n" + VIG_SOMMET_GLSL + "\nvarying float vVigGA; void main() { main0(); vVigGA = vigSommet(gl_Position); }" : vs;
  if (m.isShaderMaterial) { if (/etalGA/.test(m.vertexShader + m.fragmentShader)) return; Object.assign(m.uniforms, U); m.fragmentShader = env(m.fragmentShader); m.vertexShader = envV(m.vertexShader); m.needsUpdate = true; return; }
  const f0 = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { if (f0) f0.call(m, s, r); Object.assign(s.uniforms, U); s.fragmentShader = env(s.fragmentShader); s.vertexShader = envV(s.vertexShader); };
  const k0 = m.customProgramCacheKey; m.customProgramCacheKey = () => (k0 ? k0.call(m) : "") + "|etalGA"; m.needsUpdate = true; }
const ETAL_SANS = ("").split(",").filter(Boolean), etalSans = o => ETAL_SANS.some(n => n === "coureur" ? /^(figurine|piece_|chaine|proche|loin)/.test(o.name) : o.name === n);
function etalGATout() {  for (const sc of [scene, CIEL.scene]) sc.traverse(o => { if (ETAL_SANS.length && etalSans(o)) return; if (o.material) for (const m of [].concat(o.material)) etalGAMateriau(m); }); }
const TEINTES = [];

const DETAIL = (() => { const N = 64, c = toile(N, N), x = c.getContext("2d"), im = x.createImageData(N, N), d = im.data, R = hasard(11), tour = (a, b) => ((a % b) + b) % b;
  const bp = (X, Y) => { const xi = Math.floor(X), yi = Math.floor(Y), xf = X - xi, yf = Y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), g = (a, b) => h2(tour(a, 8), tour(b, 8)); return lerp(lerp(g(xi, yi), g(xi + 1, yi), u), lerp(g(xi, yi + 1), g(xi + 1, yi + 1), u), v); };
  for (let Y = 0; Y < N; Y++) for (let X = 0; X < N; X++) { const k = (Y * N + X) * 4, n = bp(X / 8, Y / 8) * .7 + bp(X / 4 + 3, Y / 4 + 5) * .3;
    let r = n > .63 ? .28 : n < .3 ? .72 : .5; if (R() < .035) r = .22; else if (R() < .03) r = .8;
    const yy = Y + Math.round(1.5 * Math.sin(X / N * Math.PI * 4)), bande = Math.floor(tour(yy, N) / 8); let g = bande % 2 ? .4 : .56; if (tour(yy, 8) === 0) g = .16; else if (R() < .05) g -= .12; if (h2(Math.floor(X / 3) + bande * 7, bande) > .93 && tour(X, 3) === 0) g = .22;
    const rang = Math.floor(Y / 8), xx = tour(X + (rang % 2) * 8, 16); let b = .5 + (h2(Math.floor(tour(X + (rang % 2) * 8, N) / 16), rang) - .5) * .22; if (xx === 0 || Y % 8 === 0) b = .2;
    d[k] = r * 255; d[k + 1] = g * 255; d[k + 2] = b * 255; d[k + 3] = 255; }
  x.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; return t; })();

const H21_GLSL = "float h21(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }";

const BRUIT_GLSL = "";
const LUMIERE_GLSL = "";


const MONDE_U = Object.assign({uDetail: {value: DETAIL}, uSoleil: {value: SOLEIL}, uLp: {value: [0, 1, 2, 3, 4, 5].map(() => new THREE.Vector4(0, -999, 0, 1))}, uLc: {value: [0, 1, 2, 3, 4, 5].map(() => new THREE.Vector3())}}, COMMUNS, VENT_U, null, null);
const mondeFS = ombres => `${ombres ? PORTEE_FS : ""}
    uniform sampler2D uDetail; uniform vec3 uSoleil, uBrume, uTeinte, uLueur; uniform float uB0, uB1, uSombre, uT, uNuit, uNeige; uniform vec4 uLp[6]; uniform vec3 uLc[6]; varying vec3 vC, vN, vW; varying float vM, vZ;
    ${H21_GLSL}${BRUIT_GLSL}${LUMIERE_GLSL}
    vec3 eclaire(vec3 n) {
      vec3 l = vec3(0.); for (int i = 0; i < 6; i++) { vec3 d = uLp[i].xyz - vW; float r = length(d), a = 1. - r / uLp[i].w; if (a <= 0.) continue;
        a = a * a * (.4 + .6 * max(dot(n, d / max(r, .001)), 0.)); l += uLc[i] * floor(a * 6. + .5) / 6.; }
      return l; }
    void main() { vec3 n = normalize(vN); float brume = smoothstep(uB0, uB1, vZ) * .94; vec3 c;
      float lum = .6 + .4 * (dot(n, uSoleil) * .5 + .5) + .04 * n.y; lum = floor(lum * 7. + .5) / 7.;
      ${ombres ? "float omb = ombreEn(vW, n, vZ) * smoothstep(.3, .55, n.y); lum = mix(lum, min(lum, .6), omb);   // à l'ombre : la lumière d'une face qui tourne le dos au soleil. (18/11, Kiki : « le haut des maisons, l'ombre, c'est dégueulasse ») seulement ce qui regarde le ciel : un mur, vu par le soleil de biais, se faisait des dents de scie sous son toit" : ""}
      if (vM > 6.5) { c = mix(vC * lum * uSombre * uTeinte, uLueur, uNuit); gl_FragColor = vec4(mix(c, uBrume, brume * (1. - .6 * uNuit)), 1.); return; }
      if (vM > 3.5) {
        if (vM < 4.5) { c = vC * (.9 + .1 * sin(uT * 2.3 + vW.x * .7 + vW.z * .9)); gl_FragColor = vec4(mix(c, uBrume, brume * .5), 1.); return; }
        if (vM < 5.5) { float lat = abs(n.x) > abs(n.z) ? vW.z : vW.x, col = floor(lat * 4.);
          float f = h21(vec2(col, floor(vW.y * 3. + uT * (8. + 5. * h21(vec2(col, 3.))))));
          c = mix(vC, vec3(.95, .98, 1.), step(.58, f)); }
        else { vec2 q = floor(vW.xz * 4.) / 4.; float o = sin(q.x * .9 + uT * .4) + sin(q.y * 1.1 - uT * .3); c = vC * (o > .7 ? 1.1 : 1.);
          vec2 g = floor(vW.xz * vec2(1.2, 3.)); if (h21(g + floor(uT * .8 + h21(g) * 5.) * .013) > .94) c = mix(c, vec3(1.), .55); }
        gl_FragColor = vec4(mix(c * uSombre * uTeinte, uBrume, brume), 1.); return; }
      if (vM > 2.5) { float t = clamp((vM - 3.) / .42, 0., 1.), allume = step(t, uNuit * .64) * (.82 + .18 * fract(t * 7.3));
        c = mix(vC * lum * uSombre * uTeinte, uLueur, allume); gl_FragColor = vec4(mix(c, uBrume, brume * (1. - .6 * allume)), 1.); return; }
      float det = 1.;
      if (vM < 1.5) { float t;
        if (n.y < .6 && vM > 1.2) t = texture2D(uDetail, vec2(abs(n.x) > abs(n.z) ? vW.z : vW.x, vW.y) / 3.).b;
        else if (n.y < .6) t = texture2D(uDetail, vec2(abs(n.x) > abs(n.z) ? vW.z : vW.x, vW.y) / 6.).g;
        else if (vM > .5) t = texture2D(uDetail, vW.xz / 6.).b;
        else t = texture2D(uDetail, vW.xz / 6.).r;
        det = mix(1., .72 + .56 * t, 1. - smoothstep(20., 70., vZ)); }
      c = vC * lum * det;${ombres ? " c *= mix(vec3(1.), vec3(.93, .97, 1.07), omb);   // … et un peu de bleu du ciel" : ""}
      if (uNeige > 0. && n.y > .55 && h21(floor(vW.xz * 2.5)) < uNeige) c = vec3(.92, .95, 1.) * lum;
      gl_FragColor = vec4(mix(c * uSombre * uTeinte + vC * eclaire(n) * det, uBrume, brume), 1.); }`;
const MONDE_VS = `attribute float mat; varying vec3 vC, vN, vW; varying float vM, vZ; ${VENT_VS}
    void main() { vC = color; vN = mat3(modelMatrix) * normal; vec4 w = modelMatrix * vec4(position, 1.); ${VENT_VS_MAIN} vW = w.xyz; vM = mat; vec4 mv = viewMatrix * w; vZ = -mv.z; gl_Position = projectionMatrix * mv; }`;
const MAT_MONDE = new THREE.ShaderMaterial({vertexColors: true, side: THREE.DoubleSide, uniforms: MONDE_U, vertexShader: MONDE_VS, fragmentShader: mondeFS(EFFETS.ombres)});
const MAT_ABRI = MAT_MONDE;
const LUM_PROCHES = [];
function lumieresProches() {
  const L = MONDE.lumieres || [], U = MAT_MONDE.uniforms, p = camera.position, nuit = COMMUNS.uNuit.value; LUM_PROCHES.length = 0;
  for (const l of L) { const f = l.toujours ? 1 : clamp((nuit - .25) / .5, 0, 1); if (!f) continue; const d = Math.hypot(l.x - p.x, l.y - p.y, l.z - p.z), r = l.t * 1.8 + 2; if (d > r + 70) continue; LUM_PROCHES.push([d - r, l, f, r]); }
  LUM_PROCHES.sort((a, b) => a[0] - b[0]);
  for (let i = 0; i < 6; i++) { const e = LUM_PROCHES[i];
    if (!e) { U.uLp.value[i].set(0, -999, 0, 1); U.uLc.value[i].set(0, 0, 0); continue; }
    const [, l, f, r] = e, k = (l.toujours ? .55 : .5) * f; U.uLp.value[i].set(l.x, l.y, l.z, r); U.uLc.value[i].set(l.c[0] * k, l.c[1] * k, l.c[2] * k); }
}

function bruitsGA(graine) {
  const h2 = (x, y) => { let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(graine, 2246822519)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const bruit = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    const a = h2(xi, yi), b = h2(xi + 1, yi), c = h2(xi, yi + 1), d = h2(xi + 1, yi + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
  const fbm = (x, y, o = 4) => { let s = 0, a = .5, f = 1, n = 0; for (let i = 0; i < o; i++) { s += a * bruit(x * f + i * 17.3, y * f - i * 9.1); n += a; a *= .5; f *= 2.03; } return s / n; };
  return {bruit, fbm};
}
function nuagesGA(o) {
  const {bruit, fbm} = o.bruits(o.graine), CW = o.w, CH = o.h, ELMAX = o.elmax * Math.PI / 180, px = new Uint8Array(CW * CH * 4);
  const sst = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const mixc = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const hor = o.hor, lit = o.lit, omb = o.ombre, bordC = o.bord, sAz = o.sAz, sEl = o.sEl, sDx = Math.cos(sAz), sDz = Math.sin(sAz), couv = o.couv, tours = o.tours;
  const S0 = o.graine * 13.7, AMAS = new Float32Array(CW), BASE = new Float32Array(CW);
  for (let i = 0; i < CW; i++) { const a2 = (i + .5) / CW * 2 * Math.PI, c2 = Math.cos(a2), s2 = Math.sin(a2); AMAS[i] = Math.pow(Math.max(0, fbm(c2 * 1.25 + S0, s2 * 1.25 + 3.3, 3) - .44) * 4.4, 1.5); BASE[i] = 4.2 + 2.2 * bruit(c2 * 5 + 40, s2 * 5); }
  for (let j = 0; j < CH; j++) {
    const el = (j + .5) / CH * ELMAX, eD = el * 180 / Math.PI, te = Math.tan(Math.max(el, .004)), voile = sst(14, .5, eD) * .78;
    for (let i = 0; i < CW; i++) {
      const az = (i + .5) / CW * 2 * Math.PI, ca = Math.cos(az), sa = Math.sin(az);
      const prox = Math.max(0, Math.cos(az - sAz)) * Math.max(0, 1 - Math.abs(el - sEl) * 1.6);
      let r = 0, g = 0, b = 0, a = 0;
      if (eD > 1.2) {
        const d = 1 / te, X = d * ca * 1.15 + S0, Z = d * sa * 1.15, n = fbm(X, Z, 3), dA = sst(couv + .045, couv + .06, n) * sst(2.5, 11, eD);
        if (dA > .002) {
          const n2 = fbm(X + sDx * .09, Z + sDz * .09, 3), l = .55 + (n - n2) * 5.5;
          let c = mixc(mixc(omb, lit, .5), lit, sst(.47, .53, l));
          c = mixc(c, mixc(lit, bordC, .5), sst(couv + .08, couv + .07, n) * sst(.47, .53, l + prox * .3) * (.45 + .55 * prox));
          c = mixc(c, hor, voile * .8); r = c[0]; g = c[1]; b = c[2]; a = dA * (1 - voile * .4);
        }
      }
      if (eD < 34) {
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
  const U = {uH: {value: new THREE.Vector3(...etalGAJS(GA.ciel[0]))}, uB: {value: new THREE.Vector3(...etalGAJS(GA.ciel[1]))}, uS: COMMUNS.uLueurB, uSolB: COMMUNS.uSolB, uK: {value: GA.lueur}, uBr: ({value: new THREE.Vector3()}),
    uSG: {value: new THREE.Vector3(...(GA.etal.gain))}, ...(({uVig: COMMUNS.uVig, uVR: COMMUNS.uVR})),
    uN: {value: new THREE.DataTexture(new Uint8Array(4), 1, 1)}, uEl: {value: GA.nuages.elmax * Math.PI / 180}, uNa: {value: 0},
    uHaut: {value: new THREE.Vector3()}, uBas: {value: new THREE.Vector3()}, uGris: {value: new THREE.Vector3()}, uCouvert: {value: 0}, uSolC: {value: new THREE.Vector3(...CUIT.soleil)}};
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
  mat.userData.etal = true;
  const CUIT_CIEL = true, EL0 = -6 * Math.PI / 180, EL1 = 70 * Math.PI / 180;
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
  const {fbm} = bruitsGA(GA.graine), sol = SOLEIL, matC = new THREE.ShaderMaterial({uniforms: Object.assign({uBrume: COMMUNS.uBrume, uSolB: COMMUNS.uSolB, uLueurB: COMMUNS.uLueurB, uLK: COMMUNS.uLK}, ({uEG: COMMUNS.uEG, uEL: COMMUNS.uEL, uEO: COMMUNS.uEO, uELu: COMMUNS.uELu, uESat: COMMUNS.uESat, uVig: COMMUNS.uVig, uVR: COMMUNS.uVR})),
    vertexShader: `attribute vec3 teinte; attribute float aBas; uniform vec3 uBrume, uSolB, uLueurB; uniform float uLK; varying vec3 vC; ${BRUME_DIR_GLSL} ${ETAL_GA_GLSL} ${VIG_SOMMET_GLSL}
      void main() { vec4 w = modelMatrix * vec4(position, 1.); vec3 d = w.xyz - cameraPosition; float f = 1. - exp(-length(d) * .000153);
        vC = etalGA(mix(teinte, brumeDir(d), f * .85));   /* (?monde=bd, les images de ChatGPT) des montagnes en aplats : plus de pied fondu dans la brume */ gl_Position = projectionMatrix * viewMatrix * w; vC *= vigSommet(gl_Position); }`,
    fragmentShader: `precision highp float; varying vec3 vC; ${VIG_GA_GLSL} void main() { gl_FragColor = vec4(vC * vigGA(), 1.); }`});
  GA.couronnes.forEach((base, k) => { const R = [1700, 2500, 3600][k], haut = [120, 240, 420][k], pos = [], col = [], bas = [], N = 300;
    for (let i = 0; i <= N; i++) { const a = i / N * Math.PI * 2, x = Math.cos(a), z = Math.sin(a), crete = Math.pow(fbm(x * 1.7 + k * 5, z * 1.7 + k * 3.3, 4), 1.5) * 2.1;
      pos.push(x * R, 20 + haut * crete, z * R, x * R, (-620), z * R);
      const ch = base.map((v, q) => { const b = v + (1 - v) * .06 * (2 - k); return b + (CUIT.soleil[q] - b) * Math.max(0, x * sol.x + z * sol.z) * GA.lueur * .22; });
      col.push(...ch, ...ch); bas.push(0, 1); }
    const idx = []; for (let i = 0; i < N; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); }
    if (k === 1) chainePuys(pos,col,bas,idx,R);
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("teinte", new THREE.Float32BufferAttribute(col, 3)); g.setAttribute("aBas", new THREE.Float32BufferAttribute(bas, 1)); g.setIndex(idx);
    const c = new THREE.Mesh(g, matC); c.frustumCulled = false; couronnes.add(c); });
  const flare = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({uniforms: {uS: COMMUNS.uLueurB}, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, depthTest: false,
    vertexShader: "varying vec2 vU; void main() { vU = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
    fragmentShader: `precision mediump float; uniform vec3 uS; varying vec2 vU; void main() { float r = length(vU), ax = abs(vU.x), ay = abs(vU.y);
      float star = max(smoothstep(.035, 0., ay) * (1. - ax), smoothstep(.035, 0., ax) * (1. - ay)) * .55 + max(smoothstep(.02, 0., abs(vU.x - vU.y) * .7), smoothstep(.02, 0., abs(vU.x + vU.y) * .7)) * (1. - r) * .25;
      float g = pow(max(1. - r, 0.), 3.) * .6; gl_FragColor = vec4(uS * (star * (1. - r) + g), 1.); }`}));
  flare.position.copy(sol).multiplyScalar(2900); flare.lookAt(0, 0, 0); flare.scale.setScalar(990); flare.renderOrder = 4; flare.frustumCulled = false; sc.add(flare);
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
const CIEL_GA = {ms: null, pret: 0, base: (() => { let b = Infinity; const Y = (PISTE.Y) || []; for (let i = 0; i < Y.length; i++) if (Y[i] < b) b = Y[i]; return isFinite(b) ? b : 0; })()};
const CIEL = cielGrandAir();

const MAT_LOIN = new THREE.ShaderMaterial({vertexColors: true, side: THREE.DoubleSide, uniforms: {uSoleil: {value: SOLEIL}, uTeinte: COMMUNS.uTeinte, uVoile: COMMUNS.uBrume, uT: COMMUNS.uT},
  vertexShader: "attribute float mat; varying vec3 vC, vN; varying float vM, vY; void main() { vC = color; vN = mat3(modelMatrix) * normal; vec4 w = modelMatrix * vec4(position, 1.); vY = w.y - modelMatrix[3].y; vM = mat; gl_Position = projectionMatrix * viewMatrix * w; }",
  fragmentShader: `uniform vec3 uSoleil, uTeinte, uVoile; uniform float uT; varying vec3 vC, vN; varying float vM, vY;
    void main() { float lum = .62 + .38 * (dot(normalize(vN), uSoleil) * .5 + .5); lum = floor(lum * 5. + .5) / 5.;
      bool feu = vM > 3.5; vec3 c = feu ? vC * (.85 + .15 * sin(uT * 1.7 + vY * .03)) : vC * lum * uTeinte;
      float v = mix(1., .34 + .3 * (1. - smoothstep(0., 300., vY)), smoothstep(-8., 40., vY));
      gl_FragColor = vec4(mix(c, uVoile, feu ? v * .35 : v), 1.); }`});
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
      void main() { vec2 q = (floor(gl_PointCoord * 16.) + .5) / 16.; float r = length(q - .5) * 2. + .22 * h21(floor(q * 5.) + vGr * 17.) - .11;
        float a = (1. - smoothstep(.55, .95, r)) * vA * .5; a = floor(a * 5. + .5) / 5.; if (a < .05) discard;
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

let cible = null;
const NET = {actif: false, k: 1, w: 0, h: 0};
camera.layers.enable(2);
const POST = {scene: new THREE.Scene(), cam: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1),
  mat: new THREE.ShaderMaterial({depthTest: NET.actif, depthWrite: NET.actif, depthFunc: THREE.AlwaysDepth, extensions: {fragDepth: NET.actif}, uniforms: {tC: {value: null}, tD: {value: null}, uPx: {value: new THREE.Vector2()}, uN: {value: camera.near}, uF: {value: camera.far}},
    vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }",
    fragmentShader: `uniform sampler2D tC, tD; uniform vec2 uPx; uniform float uN, uF; varying vec2 vUv;
      float lin(vec2 uv) { float z = texture2D(tD, uv).x * 2. - 1.; return 2. * uN * uF / (uF + uN - z * (uF - uN)); }
      void main() { vec3 c = texture2D(tC, vUv).rgb; float z = lin(vUv);
        float a = lin(vUv + vec2(uPx.x, 0.)), b = lin(vUv - vec2(uPx.x, 0.)), u = lin(vUv + vec2(0., uPx.y)), d = lin(vUv - vec2(0., uPx.y));
        float m = max(max(a - z - 6. * max(z - b, 0.), b - z - 6. * max(z - a, 0.)), max(u - z - 6. * max(z - d, 0.), d - z - 6. * max(z - u, 0.)));
        float bord = step(z * .1 + .3, m) * (1. - smoothstep(22., 110., z));
        gl_FragColor = vec4(mix(c, c * .5, bord * .85), 1.); }`})};

const AA = false;

const QUAD = new THREE.PlaneGeometry(2, 2);
POST.scene.add(new THREE.Mesh(QUAD, POST.mat));
if (POST.petit) { POST.scenePetit = new THREE.Scene(); POST.scenePetit.add(new THREE.Mesh(QUAD, POST.petit)); POST.sceneCopie = new THREE.Scene(); POST.sceneCopie.add(new THREE.Mesh(QUAD, POST.copie)); }
let ETAL_GA_N = 0; const _BRG = [0, 0, 0];
const CIEL_APRES = true, _STENCIL = new WeakSet();
function stencilCiel() {
  const marquer = (sc, ciel) => sc.traverse(o => { const ms = o.material; if (!ms) return; for (const m of [].concat(ms)) { if (_STENCIL.has(m)) continue; _STENCIL.add(m);
    m.stencilWrite = true; m.stencilFail = m.stencilZFail = THREE.KeepStencilOp;
    if (ciel) { m.stencilFunc = THREE.EqualStencilFunc; m.stencilRef = 0; m.stencilFuncMask = 0xff; m.stencilWriteMask = 0; m.stencilZPass = THREE.KeepStencilOp; }
    else { m.stencilFunc = THREE.AlwaysStencilFunc; m.stencilRef = 1; m.stencilWriteMask = 0xff; m.stencilZPass = THREE.ReplaceStencilOp; } } });
  marquer(CIEL.scene, true); marquer(scene, false); }
const ORDRE_SOL = ({plan: 1, "plan-herbe": 1, "plan-loin": 2, terrain: 3});
let ORDRE_N = 0; const ordonnerSol = () => { if (ORDRE_SOL) scene.traverse(o => { const k = ORDRE_SOL[o.name]; if (k !== undefined && o.renderOrder === 0) o.renderOrder = k; }); };
function tailleEcran() {
  const [W, H, asp] = tailleImage(); HAUT = H; PANACHE_U.uHpx.value = H; NET.w = W; NET.h = H;
  const court = Math.min(innerWidth, innerHeight) * (devicePixelRatio || 1);
  const petitCote = Math.min(W, H);
  NET.k = 1;
  renderer.setSize(W * NET.k, H * NET.k, false); camera.aspect = asp; camera.updateProjectionMatrix();
  if (COMMUNS.uVR) COMMUNS.uVR.value.set(1 / ((W * NET.k)), 1 / ((H * NET.k)));
  
}
addEventListener("resize", tailleEcran); tailleEcran();
const LOIN = [];
const LOIN_K = LEGER ? .65 : 1;
function voirLoin(m, min, max) { min *= LOIN_K; max *= LOIN_K; const g = m.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); LOIN.push({m, x: g.boundingSphere.center.x, z: g.boundingSphere.center.z, r: g.boundingSphere.radius, min, max}); }
function majLoin() { for (const q of LOIN) { const d = Math.max(0, Math.hypot(camera.position.x - q.x, camera.position.z - q.z) - q.r); q.m.visible = d >= q.min && d < q.max; } }
const ENVOI_ANTICIPE = LEGER;   /* (14H-7) défaut sur l'écran léger, ?flush=0 pour comparer */
function dessiner() { if (LOIN.length) majLoin(); majBlocs(camera);
  renderer.info.reset(); renderer.autoClear = false;
  CIEL.cam.quaternion.copy(camera.quaternion); CIEL.cam.fov = camera.fov; CIEL.cam.aspect = camera.aspect; CIEL.cam.updateProjectionMatrix(); CIEL.m.position.y = CIEL.centre ? 0 : CIEL.y - camera.position.y; CIEL.loin.position.y = -camera.position.y;
  CIEL.couronnes.position.y = CIEL_GA.base - camera.position.y; CIEL.U.uNa.value = CIEL_GA.pret ? Math.min(1, (performance.now() - CIEL_GA.pret) / 2000) : 0;
  { const b = COMMUNS.uBrume.value; _BRG[0] = b.x; _BRG[1] = b.y; _BRG[2] = b.z; etalPx(_BRG, GA.etal); CIEL.U.uBr.value.set(_BRG[0], _BRG[1], _BRG[2]); if (ETAL_GA_N++ % 30 === 0) etalGATout(); }
  if (ORDRE_N++ % 30 === 0) ordonnerSol();
  if (CIEL.cuire && CIEL.m.visible) CIEL.cuire();
  if (ORDRE_N % 10 === 1) stencilCiel(); renderer.setRenderTarget(null); renderer.clear(); if (BLOCS.gl) { const au = scene.autoUpdate; scene.autoUpdate = false; majPlaces(); renderer.render(scene, camera); scene.autoUpdate = au; } else renderer.render(scene, camera); if (ENVOI_ANTICIPE) renderer.getContext().flush(); if (CIEL.m.visible) renderer.render(CIEL.scene, CIEL.cam); dessinerLisse(camera);
  
  
  
  dessinerTraits();
  if (ENVOI_ANTICIPE) renderer.getContext().flush();
}
async function toutEnvoyer(cede) {
  etalGATout();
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
  envoyerLisse(camera);
}
function herosAPart() {
  const R = [];
  if (VELO.g) R.push(VELO.g);
  if (COUREUR.g) R.push(COUREUR.g);
  if (FANTOME_VELO.g) R.push(FANTOME_VELO.g);
  
  
  for (const r of R) r.traverse(o => { if (o.layers.mask !== 4) o.layers.set(2); });
  return R;
}
