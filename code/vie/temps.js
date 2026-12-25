/* ============ les averses : la lumière d'un ciel qui se couvre, puis s'ouvre ============
   Une ambiance de plus, « pluie » : la fin d'après-midi telle quelle (les mêmes nombres que JOUR), et deux réglages que le temps fait bouger en roulant (pluie.js) :
     uGris     0 le soleil … 1 le ciel couvert : couleurs plus froides, plus d'ombres au sol, les collines dans la brume
     uMouille  0 sec … 1 mouillé : le goudron plus sombre, et le ciel qui s'y reflète au loin
   Lu avant les matières du décor (ordre.json) : PHARE est donné à toutes. Presque tout se calcule aux coins des triangles, comme le reste. Les autres heures n'ont rien de tout cela. */
const METEO = {gris: {value: 0}, mouille: {value: 0}, pluie: 0, arc: 0, neige: 0};
PHARE.uGris = METEO.gris; PHARE.uMouille = METEO.mouille;
AMBIANCES.pluie = {nom: "Averses", images: {}, eclat: true, ombre: 1, glsl: `${COMMUN}
  uniform mediump float uGris, uMouille;
  const vec3 FA = vec3(.675, .735, .825), FB = vec3(.32, .45, .48), FC = vec3(.62, .71, .75), VO = vec3(.56, .665, .76), AIR = vec3(.665, .715, .735);
  vec3 matSol(vec3 c) { return c; }
  vec3 mont(vec3 c, float y) { return c; }
  vec3 gris(vec3 c) { float l = dot(c, vec3(.2126, .7152, .0722)); return mix(c, mix(vec3(l), c, .74) * mix(vec3(.62, .71, .82), vec3(.77, .83, .87), smoothstep(.12, .8, l)), uGris); }
  vec3 etalonner(vec3 c) { return gris(reglage(c)); }
  float voileA(float d) { return smoothstep(25., 560., d) * .80 * uGris; }
  vec3 air(vec3 c, float d) { return mix(c, AIR, voileA(d)); }
  vec3 auLoin(vec3 c, float d) { return mix(c, mix(vec3(.43, .545, .575), vec3(.6, .685, .725), smoothstep(230., 800., d) * .7), smoothstep(25., 330., d) * .82); }
  vec3 fini(vec3 c, float d, vec3 w) { return air(etalonner(auLoin(c, d)), d); }
  vec3 finiPoint(vec3 c, float d, float p) { return air(etalonner(c), d); }
  float phare(vec3 w) { return 0.; }
  vec3 perso(vec3 c, vec3 d, float z) { return air(mix(c, brumeVers(d), smoothstep(B0, B1, z) * (1. - uGris)) * mix(vec3(1.), vec3(.80, .87, .93), uGris), z); }
  void teinterSol(vec3 s, float d, float herbe, inout vec3 clair, inout vec3 ombre, inout vec3 voile) {
    vec3 o = mix(mix(vec3(.32, .4, .65), vec3(.33, .51, .52), herbe), vec3(.80, .83, .86), uGris), p = clair + voile + .002, n = clair * o + voile + .002, gp = gris(p) / p, gn = gris(n) / n;
    float a = voileA(d), m = (1. - herbe) * uMouille, r = m * (.10 + .48 * smoothstep(5., 46., d)); vec3 g = clair * 1.9921875 * (1. - .30 * m) * (1. - a) * (1. - r);
    clair = g * gp; ombre = g * o * gn; voile = mix(mix(voile * gp, AIR, a), mix(vec3(.80, .85, .90), vec3(.70, .75, .775), uGris), r); }
  void teinterLoin(float d, inout vec3 clair, inout vec3 voile) { voile = air(gris(clair + voile), d); clair = vec3(0.); }`};
{ const c = PARAMS.get("ambiance") || (typeof M_ARRIVEE === "undefined" ? lireReglage(CLE_AMBIANCE, "jour") : ""); if (c === "pluie") noterAmbiance(c); }   // elle n'existait pas encore quand le choix a été lu
