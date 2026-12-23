/* ============ les ambiances : le même petit col, à une autre heure ou sous la neige ============
   Le décor ne change pas de forme. Une ambiance, ce sont : quelques lignes de shader (la lumière, la brume), des images toutes faites (ambiances/,
   écrites par atelier/ambiances.py : le ciel, les nuages, les ombres au sol…) et, la nuit, le phare. Presque tout se calcule aux coins des
   triangles : sur l'écran du vélo, une ambiance coûte à peu près le même prix que la fin d'après-midi.
     jour    la fin d'après-midi : la référence, celle de l'atelier. Ne jamais la changer en réglant les autres
     fini    ce qui est debout (feuillages, troncs, glissières) ; teinterSol, teinterLoin : le sol ; perso : les cyclistes ; air : la brume
   Une ambiance de plus : une entrée ici, ses images dans l'atelier, une vignette dans menu/. */
const COMMUN = `
  const vec3 SOLEIL = ${glsl(SOLEIL)}, BRUME = ${glsl("#DFE3DA")}, LUEUR = ${glsl("#FFE7C4")}; const float B0 = ${(VUE.brume * .3).toFixed(1)}, B1 = ${VUE.brume.toFixed(1)};
  vec3 brumeVers(vec3 d) { return mix(BRUME, LUEUR, min(pow(max(dot(normalize(d), SOLEIL), 0.), 5.) * .75, 1.)); }   // dorée vers le soleil
  vec3 reglage(vec3 c) { float l = dot(c, vec3(.2126, .7152, .0722)); c = mix(vec3(l), c, 1.15); c = c * vec3(1.05, 1., .96) + vec3(0., .01, .04) * (1. - c);
    return c + vec3(-.03, 0., .055) * (1. - smoothstep(0., .55, l)) + vec3(.05, .02, -.03) * smoothstep(.45, 1., l); }`;
const JOUR = `${COMMUN}
  const vec3 FA = vec3(.675, .735, .825), FB = vec3(.32, .45, .48), FC = vec3(.62, .71, .75), VO = vec3(.56, .665, .76);
  vec3 matSol(vec3 c) { return c; }
  vec3 mont(vec3 c, float y) { return c; }
  vec3 etalonner(vec3 c) { return reglage(c); }
  vec3 air(vec3 c, float d) { return c; }
  vec3 auLoin(vec3 c, float d) { return mix(c, mix(vec3(.43, .545, .575), vec3(.6, .685, .725), smoothstep(230., 800., d) * .7), smoothstep(25., 330., d) * .82); }
  vec3 fini(vec3 c, float d, vec3 w) { return etalonner(auLoin(c, d)); }
  vec3 finiPoint(vec3 c, float d, float p) { return etalonner(c); }
  float phare(vec3 w) { return 0.; }
  vec3 perso(vec3 c, vec3 d, float z) { return mix(c, brumeVers(d), smoothstep(B0, B1, z)); }
  void teinterSol(vec3 s, float d, float herbe, inout vec3 clair, inout vec3 ombre, inout vec3 voile) { clair *= 1.9921875; ombre = clair * mix(vec3(.32, .4, .65), vec3(.33, .51, .52), herbe); }
  void teinterLoin(float d, inout vec3 clair, inout vec3 voile) {}`;
/* les autres : le réglage de l'après-midi, puis la lumière de l'heure : sombre et clair (ce que deviennent les tons sombres et les tons clairs), couleur, contraste ;
   brume : sa couleur, d'où à où (m), combien ; ombre : la force des ombres du sol */
const v3 = c => `vec3(${c.map(x => x.toFixed(4)).join(", ")})`;
const lumiere = ({sombre, clair, couleur = 1, contraste = 1, brume, de, a, plein, ombre = 1, loin = [[.675, .735, .825], [.32, .45, .48], [.62, .71, .75], [.56, .665, .76]], debout = [[.43, .545, .575], [.6, .685, .725]],
  ombres = [[.32, .4, .65], [.33, .51, .52]], sol = "return c;", mont = "return c;", lampe = false}) => `${COMMUN}
  const vec3 FA = ${v3(loin[0])}, FB = ${v3(loin[1])}, FC = ${v3(loin[2])}, VO = ${v3(loin[3])}, AIR = ${v3(brume)};
  ${lampe ? "uniform mat4 uPhare;" : ""}
  vec3 matSol(vec3 c) { ${sol} }
  vec3 mont(vec3 c, float y) { ${mont} }
  const vec3 POUDRE = vec3(.84, .88, .93);   // la neige posée sur les ouvrages
  vec3 heure(vec3 c) { float l = dot(c, vec3(.2126, .7152, .0722)); return max(mix(vec3(l), c, ${couleur.toFixed(3)}) * ${contraste.toFixed(3)} + ${((1 - contraste) * .42).toFixed(4)}, 0.) * mix(${v3(sombre)}, ${v3(clair)}, smoothstep(.12, .8, l)); }
  vec3 etalonner(vec3 c) { return heure(reglage(c)); }
  float voileA(float d) { return smoothstep(${de.toFixed(1)}, ${a.toFixed(1)}, d) * ${plein.toFixed(3)}; }
  vec3 air(vec3 c, float d) { return mix(c, AIR, voileA(d)); }
  vec3 auLoin(vec3 c, float d) { return mix(c, mix(${v3(debout[0])}, ${v3(debout[1])}, smoothstep(230., 800., d) * .7), smoothstep(25., 330., d) * .82); }
  /* le phare du vélo, aux coins des triangles : un cône qui s'adoucit au bord et s'éteint à 62 m */
  float phare(vec3 w) { ${lampe ? "vec4 p = uPhare * vec4(w, 1.); vec2 q = p.xy / max(p.w, .01); float f = max(0., 1. - p.w / 62.); return (1. - smoothstep(.45, 1.05, length(q * vec2(1., .8)))) * step(.3, p.w) * f * f;" : "return 0.;"} }
  vec3 fini(vec3 c, float d, vec3 w) { return air(etalonner(auLoin(c, d)), d)${lampe ? " + c * LUEUR_PHARE * phare(w)" : ""}; }
  vec3 finiPoint(vec3 c, float d, float p) { return air(etalonner(c), d)${lampe ? " + c * LUEUR_PHARE * p" : ""}; }
  vec3 perso(vec3 c, vec3 d, float z) { return air(c, z); }
  void teinterSol(vec3 s, float d, float herbe, inout vec3 clair, inout vec3 ombre, inout vec3 voile) {
    vec3 plein = heure(clair + voile), nuit = heure(clair * mix(vec3(1.), mix(${v3(ombres[0])}, ${v3(ombres[1])}, herbe), ${ombre.toFixed(2)}) + voile), v = heure(voile) * min(1., dot(voile, vec3(1.)) * 4.); float a = voileA(d);
    v = min(v, min(plein, nuit)); clair = (plein - v) * 1.9921875 * (1. - a); ombre = (nuit - v) * 1.9921875 * (1. - a); voile = v * (1. - a) + AIR * a; }
  void teinterLoin(float d, inout vec3 clair, inout vec3 voile) { voile = air(heure(clair + voile), d); clair = vec3(0.); }`.replace(/LUEUR_PHARE/g, "vec3(1.5, 1.34, 1.02)");

const NEIGE_SOL = `float h = smoothstep(.02, .08, c.g - c.b), t = smoothstep(-.02, .02, c.r - c.g) * h; return mix(c, mix(vec3(.80, .845, .90), vec3(.58, .57, .56), t * .5), h);`;   // l'herbe : de la neige ; un chemin de terre : de la neige tassée
const AMBIANCES = {
  jour: {nom: "Fin d'après-midi", glsl: JOUR, images: {}, eclat: true},
  brume: {nom: "Matin brumeux", images: {ciel: "brume-ciel", nuages: "brume-nuages"}, bain: [.97, .97, .95], ombre: .3,
    glsl: lumiere({sombre: [.98, 1.02, 1.06], clair: [1.09, 1.055, .99], couleur: .86, contraste: .86, brume: [.885, .895, .86], de: 6, a: 175, plein: .975, ombre: .3})},
  soir: {nom: "Coucher de soleil", images: {ciel: "soir-ciel", nuages: "soir-nuages", chemins: "soir-chemins"}, bain: [1.1, .86, .72], ombre: 1, ombres: "soir-ombre.bin", traits: [1, .88, .74], astre: {haut: 8.2, rayon: 3.1},
    glsl: lumiere({sombre: [.60, .48, .76], clair: [1.08, .87, .66], couleur: 1.05, contraste: 1.08, brume: [.86, .52, .48], de: 60, a: 430, plein: .66, ombre: 1})},
  nuit: {nom: "Nuit étoilée", images: {ciel: "nuit-ciel", nuages: "nuit-nuages"}, bain: [.42, .50, .70], ombre: .55, etoiles: "nuit-etoiles.bin", traits: [.5, .58, .78], astre: {haut: 10.5, rayon: 2.1}, lampe: true,
    glsl: lumiere({sombre: [.145, .225, .405], clair: [.235, .345, .555], couleur: .6, contraste: .95, brume: [.07, .113, .215], de: 40, a: 420, plein: .85, ombre: .6, lampe: true})},
  neige: {nom: "Sous la neige", images: {ciel: "neige-ciel", nuages: "neige-nuages", chemins: "neige-chemins", touffes: "neige-touffes"}, bain: [.98, 1., 1.05], ombre: .85, brins: .16,
    palette: [[82, 82, 94], [146, 160, 180], [238, 243, 250], [24, 58, 66], [48, 94, 92], [236, 243, 250], [126, 108, 86], [184, 163, 128], [230, 222, 206], [126, 106, 82], [186, 161, 120], [232, 221, 200],
      [120, 106, 88], [176, 158, 130], [240, 243, 248], [80, 78, 92], [146, 154, 172], [234, 240, 248], [112, 80, 62], [158, 116, 82], [228, 230, 234], [108, 74, 62], [168, 120, 90], [238, 240, 246], [128, 124, 136], [186, 190, 202], [240, 244, 250]],
    glsl: lumiere({sombre: [.86, .95, 1.12], clair: [.985, 1., 1.05], couleur: 1, contraste: 1, brume: [.75, .825, .915], de: 60, a: 620, plein: .6, loin: [[.75, .81, .9], [.70, .77, .86], [.8, .86, .92], [.74, .81, .9]], debout: [[.55, .64, .72], [.72, .8, .87]],
      ombres: [[.40, .48, .68], [.60, .72, .93]], sol: NEIGE_SOL,
      mont: "float l = dot(c, vec3(.3, .59, .11)); return mix(c, vec3(.60, .68, .80) + (l - .5) * vec3(.9, .8, .6), .82);"})}
};
/* « Comme dehors » : la hauteur du vrai soleil au milieu de la France, d'après l'heure de l'appareil (rien ne demande où l'on est) */
function hauteurSoleil(t = new Date()) {
  const j = (t - Date.UTC(t.getUTCFullYear(), 0, 1)) / 864e5, dec = -23.44 * Math.cos(2 * Math.PI * (j + 10) / 365.24) * Math.PI / 180, h = ((t.getUTCHours() + t.getUTCMinutes() / 60 + 2.6 / 15 - 12) * 15) * Math.PI / 180, l = 46.6 * Math.PI / 180;
  return {haut: Math.asin(Math.sin(l) * Math.sin(dec) + Math.cos(l) * Math.cos(dec) * Math.cos(h)) * 180 / Math.PI, matin: h < 0};
}
function ambianceDehors(t) { const s = hauteurSoleil(t); return s.haut < -5 ? "nuit" : s.matin && s.haut < 14 ? "brume" : !s.matin && s.haut < 7 ? "soir" : "jour"; }
const CLE_AMBIANCE = "bulle_b_ambiance", AMBIANCE = {choix: "jour", cle: "jour", A: AMBIANCES.jour};   // choix : ce qui est gardé (« dehors » compris) ; cle : ce qu'on voit
function noterAmbiance(choix) { if (choix !== "dehors" && !AMBIANCES[choix]) choix = "jour"; AMBIANCE.choix = choix; AMBIANCE.cle = choix === "dehors" ? ambianceDehors() : choix; AMBIANCE.A = AMBIANCES[AMBIANCE.cle]; }
noterAmbiance(PARAMS.get("ambiance") || lireReglage(CLE_AMBIANCE, "jour"));
/* la lumière de l'heure sur les cyclistes, et l'ombre des arbres quand on passe dessous (0 à 1) ; au menu et au vestiaire : aucune (BAIN à 1) */
function baigner(ombre, v = BAIN.value) { const {bain = [1, 1, 1], ombre: force = 1} = AMBIANCE.A, o = ombre * force; v.set((1.035 - .35 * o) * bain[0], (1.005 - .255 * o) * bain[1], (.959 - .063 * o) * bain[2]); }
/* une matière du jeu : LUMIERE, dans son texte, est remplacé par la lumière de l'ambiance au moment où la carte graphique la prépare ; ce qui est entre @NUIT et NUIT@ n'existe que quand le phare est allumé, entre @NEIGE et NEIGE@ que sous la neige */
const LUMIERE = "@LUMIERE@", PHARE = {uPhare: {value: new THREE.Matrix4()}, uFaisceau: {value: null}};
const eclairee = m => { m.onBeforeCompile = s => { const nuit = !!AMBIANCE.A.lampe, neige = AMBIANCE.cle === "neige"; for (const k of ["vertexShader", "fragmentShader"]) s[k] = s[k].replace(LUMIERE, AMBIANCE.A.glsl).replace(/@NUIT(.*?)NUIT@/gs, nuit ? "$1" : "").replace(/@NEIGE(.*?)NEIGE@/gs, neige ? "$1" : ""); }; m.customProgramCacheKey = () => AMBIANCE.cle; return m; };
