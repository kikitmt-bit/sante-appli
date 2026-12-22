/* ============ ton coureur et ton vélo, ceux d'Échappée Belle (Pathetico, lot 2, 7/12) ============
   À vélo (SANS_POKEMON), le dresseur B et le vélo de ville laissent la place à la figurine habillable d'Échappée Belle (velo/jeu/figurine.js),
   montée sur son vélo par pièces (velo/jeu/velopop.js), animée par velo/jeu/coureur.js (pédalage, danseuse, roue libre, pied à terre, coups
   d'œil…). Ces fichiers ne sont pas dans la page : ils sont chargés à part (/velo/jeu/, et le squelette /velo/modeles/grimpeur.glb), pendant
   que le monde se construit. Tant qu'ils ne sont pas là (ou s'ils ne viennent pas), l'ancien dresseur roule à sa place.
   Ils sont éclairés comme le monde : le même matériau (MAT_MONDE de rendu.js, « uni » : la lumière en paliers, la brume, la nuit), et une
   version qui suit les os pour le corps. Leur ombre (la vraie silhouette vue du soleil, ombreCoureur) est éteinte depuis le lot 2e (?ombre=1).
   Ta fiche (habits, vélo) : gardée sur l'appareil (pathetico_coureur, pathetico_velo), choisie au vestiaire du menu (jeu/vestiaire.js).
   ?coureur=0 : l'ancien dresseur. */
const COUREUR = {etat: "", e: null, g: null, ombre: null, roll: 0, fichier: null, essai: 0};
const COUREUR_BASE = (() => { try { return new URL(PARAMS.get("eb") || "/velo/jeu/", location.href).href; } catch (e) { return "/velo/jeu/"; } })();
const COUREUR_LIBS = ["loaders/GLTFLoader", "utils/SkeletonUtils", "utils/BufferGeometryUtils"].map(n => "https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/" + n + ".js");
function coureurVoulu() { return typeof THREE !== "undefined" && typeof document !== "undefined" && SANS_POKEMON && PARAMS.get("coureur") !== "0"; }
function scriptCoureur(src) {
  return new Promise((ok, ko) => { const s = document.createElement("script"); s.src = src; s.async = false; s.onload = ok; s.onerror = () => ko(new Error(src)); document.head.appendChild(s); });
}
/* les fiches gardées sur l'appareil, complétées par celles par défaut (une pièce qui n'existe plus est oubliée) */
function ficheCoureur() { return ficheCompletee(lireReglage("pathetico_coureur", null), window.Figurine && Figurine.FICHE_DEFAUT, window.Figurine && Figurine.PIECES); }
function ficheVeloEB() {
  const f = ficheCompletee(lireReglage("pathetico_velo", null), window.VeloPop && VeloPop.FICHE_DEFAUT, window.VeloPop && VeloPop.PIECES);
  if (f) f.couleurs = Object.assign({}, VeloPop.FICHE_DEFAUT.couleurs, (lireReglage("pathetico_velo", {}) || {}).couleurs || {});
  return f;
}
function ficheCompletee(f, defaut, pieces) {
  if (!defaut) return null;
  const r = JSON.parse(JSON.stringify(defaut));
  if (f && typeof f === "object") for (const k in r) { if (!(k in f)) continue; const P = pieces && pieces[k];
    if (P && P.choix && !P.plusieurs && !(f[k] in P.choix)) continue;
    r[k] = Array.isArray(r[k]) && P && P.plusieurs ? [].concat(f[k]).filter(x => x in P.choix) : f[k]; }
  return r;
}
/* le corps (os) : la lumière du monde, calculée sur la normale qui suit les os */
const MAT_COUREUR = typeof THREE === "undefined" ? null : new THREE.ShaderMaterial({vertexColors: true, skinning: true, side: THREE.DoubleSide, uniforms: MONDE_U,
  vertexShader: `#include <common>
    #include <skinning_pars_vertex>
    attribute float mat; varying vec3 vC, vN, vW; varying float vM, vZ;
    void main() { vC = color;
      #include <skinbase_vertex>
      #include <beginnormal_vertex>
      #include <skinnormal_vertex>
      #include <begin_vertex>
      #include <skinning_vertex>
      vN = mat3(modelMatrix) * objectNormal; vec4 w = modelMatrix * vec4(transformed, 1.); vW = w.xyz; vM = mat; vec4 mv = viewMatrix * w; vZ = -mv.z; gl_Position = projectionMatrix * mv; }`,
  fragmentShader: ETAL ? envelopper(mondeFS(EFFETS.ombres)) : mondeFS(EFFETS.ombres)});
function matUni(g) { if (g && !g.attributes.mat) g.setAttribute("mat", new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(2), 1)); }
/* (lot 2c) le voile des roues rapides : le matériau du monde, transparent (coureur.js règle uAlpha selon la vitesse) */
let MAT_VOILE = null;
function matVoile() {
  if (!MAT_VOILE) { const fs = MAT_MONDE.fragmentShader.replace(/void\s+main\s*\(\s*\)(?![\s\S]*void\s+main\s*\(\s*\))/, "void mainV()") + "\nuniform float uAlpha;\nvoid main() { mainV(); gl_FragColor.a = uAlpha; }";
    MAT_VOILE = new THREE.ShaderMaterial({vertexColors: true, side: THREE.DoubleSide, transparent: true, depthWrite: false, uniforms: Object.assign({}, MONDE_U, {uAlpha: {value: 0}}), vertexShader: MONDE_VS, fragmentShader: fs}); }
  return MAT_VOILE;
}
function eclairerCoureur(e) {
  // (lot 2d) le tissu qui flotte (maillot, cape) : le même code que la figurine d'Échappée Belle, ajouté une fois au matériau du coureur
  if (window.Figurine && Figurine.flotter && !MAT_COUREUR.userData.flotte) { MAT_COUREUR.userData.flotte = true; MAT_COUREUR.vertexShader = Figurine.flotter(MAT_COUREUR.vertexShader);
    MAT_COUREUR.uniforms = Object.assign({}, MONDE_U, {uVent: Figurine.FLOTTE_U.uVent, uTF: Figurine.FLOTTE_U.uTF}); MAT_COUREUR.needsUpdate = true; }
  // (9/12) sur la page du vélo : le coureur cuit (moteur_velo/cuisson.js : éclairé comme le monde, tout au sommet, et son grain de pixels)
  const CC = typeof COUREUR_CUIT !== "undefined" ? COUREUR_CUIT : null;
  if (CC && window.Figurine && Figurine.flotter && !CC.peau.userData.flotte) { CC.peau.userData.flotte = true; CC.peau.vertexShader = Figurine.flotter(CC.peau.vertexShader);
    CC.peau.uniforms = Object.assign({}, CC.U, {uVent: Figurine.FLOTTE_U.uVent, uTF: Figurine.FLOTTE_U.uTF}); CC.peau.needsUpdate = true; }
  e.groupe.traverse(o => { if (!o.isMesh || !o.geometry || o.userData.trait) return;
    if (o.isSkinnedMesh) { if (o === e.figurine || o === e.figurineLoin) { matUni(o.geometry); o.material = CC ? CC.peau : MAT_COUREUR; } return; }
    matUni(o.geometry); o.material = o.userData.voile ? matVoile() : CC ? CC.rigide : MAT_MONDE; });
  // (9/12, au soir) en cel shading : le trait fin du coureur et de son vélo (TRAIT de moteur_velo/cuisson.js)
  if (typeof preparerCel !== "undefined") preparerCel(e.groupe);
}
async function chargerCoureur() {
  if (COUREUR.etat) return; COUREUR.etat = "charge"; const t0 = performance.now();
  try {
    for (const u of COUREUR_LIBS) await scriptCoureur(u);
    for (const n of ["coureur", "gabarit", "figurine", "velopop"]) await scriptCoureur(COUREUR_BASE + n + ".js");
    COUREUR.etat = "modele";
    await fabriquerCoureur();
    COUREUR.ms = Math.round(performance.now() - t0);
  } catch (err) { COUREUR.etat = "echec"; COUREUR.erreur = String(err && err.message || err); console.warn("coureur d'Échappée Belle pas chargé :", err); }
}
/* (re)fait l'équipage d'après les fiches : au chargement, et quand le vestiaire change quelque chose */
// Les profils de référence restent disponibles pour le diagnostic et le compagnon.
const CLE_TENUE_BULLE="bulle_vestiaire_v1";
function tenueBulle(choix=lireReglage(CLE_TENUE_BULLE,null),ami=false){   // ami : celle reçue de l'autre joueur (tilleuls19/ami.js) ; sans choix, l'équipement du compagnon
  const base=equipementPuys(ami);
  if(!choix || !ami && (PARAMS.has("tenue") || PARAMS.has("diag")))return base;
  const corps=ficheCompletee(choix.corps,base.corps,Figurine.PIECES);
  const velo=ficheCompletee(choix.velo,base.velo,VeloPop.PIECES);
  if(!["fin","sport","solide"].includes(corps.profilBD))corps.profilBD=base.corps.profilBD;
  const valide=c=>typeof c==="string" && /^#[a-f0-9]{6}$/i.test(c);
  for(const k of ["couleurs","bas_couleurs"]){
    corps[k]=base.corps[k].map((c,i)=>valide(corps[k]?.[i])?corps[k][i]:c);
  }
  velo.couleurs=Object.fromEntries(Object.entries(base.velo.couleurs).map(([k,c])=>[k,valide(velo.couleurs?.[k])?velo.couleurs[k]:c]));
  velo.finitionPuys=true;velo.regrouperJantes=base.velo.regrouperJantes;
  return {corps,velo};
}
function equipementPuys(ami) {
  if (typeof JEU_VELO === "undefined" || !JEU_VELO || PARAMS.get("monde") !== "bd" || PARAMS.get("puys") !== "1") return null;
  const lac = ami !== (PARAMS.get("tenue") === "aydat");
  const corps = Object.assign({}, Figurine.FICHE_DEFAUT, {
    profilBD: lac ? "fin" : "sport", motif: "puys", haut: lac ? "long" : "maillot",
    couleurs: lac ? ["#376961","#F9EBCB","#95C9CD"] : ["#173E50","#F5E9CA","#F29D43"],
    bas_couleurs: lac ? ["#24354B","#9BC7CB"] : ["#182638","#346B6A"],
    tete_couleur: lac ? "#274354" : "#F1ECDA", chaussettes:"hautes", chaussettes_couleur:"#F5E9CA"
  });
  const velo = Object.assign({}, VeloPop.FICHE_DEFAUT, lac ?
    {cadre:"vtt",largeur:"vtt",pneus:"crampons",guidon:"plat",roues:"branches5",extras:["sacoche"]} :
    {roues:"rayons",extras:["bidon","sacoche"]}, {
    compteur:"relief", finitionPuys:true, regrouperJantes:PARAMS.get("trait_tout")!=="1" && PARAMS.get("jantes")!=="0",
    couleurs:Object.assign({},VeloPop.FICHE_DEFAUT.couleurs,lac ?
      {cadre:"#72ADA7",cadre2:"#274354",selle:"#293442"} :
      {cadre:"#D95134",cadre2:"#F4E7C7",selle:"#253443",guidoline:"#163D50"})
  });
  return {corps,velo};
}
async function fabriquerCoureur() {
  const essai = ACCUEIL_BULLE ? tenueBulle() : equipementPuys(false);
  const e = await Coureur.equipage({coureur: "grimpeur", velo: VeloPop.fabriquer(essai ? essai.velo : ficheVeloEB()), habits: false});
  Figurine.habiller(e, essai ? essai.corps : ficheCoureur());
  eclairerCoureur(e);
  const vieux = COUREUR.g;
  const g = new THREE.Group(); g.name = "coureur"; g.rotation.order = "YZX"; g.visible = !!(vieux && vieux.visible); g.add(e.groupe);
  if (vieux) { g.position.copy(vieux.position); g.rotation.copy(vieux.rotation); scene.remove(vieux); }
  scene.add(g);
  if (COUREUR.e) jeterCoureur(COUREUR.e);
  COUREUR.e = e; COUREUR.g = g; COUREUR.etat = "pret";
  if (FANTOME_C.g) { scene.remove(FANTOME_C.g); FANTOME_C.g = null; }
  prechaufferCoureur();
  if (typeof veloEnUn === "function") veloEnUn(e, () => COUREUR.e === e);   // (Bulle B, tilleuls19/blocs.js) après la copie du fantôme
  if (NET.actif) herosAPart();   // (la couche du héros net : seulement s'il y a une passe du héros, sinon le monde ne le dessinerait plus)
  return e;
}
function jeterCoureur(e) { e.groupe.traverse(o => { if (o.isMesh && o.geometry && (o === e.figurine || o === e.figurineLoin)) o.geometry.dispose(); }); }
if (typeof window !== "undefined") window.__coureur = () => ({etat: COUREUR.etat, ms: COUREUR.ms, erreur: COUREUR.erreur, triangles: COUREUR.e && COUREUR.e.figurine && COUREUR.e.figurine.geometry.index ? COUREUR.e.figurine.geometry.index.count / 3 : 0});

/* chaque image (velo.js → cyclisteSurVelo) : le coureur à la place du vélo de Pathetico, qui reste là, invisible (la monture, la caméra,
   la lampe, le fantôme le suivent toujours) */
const _cq = typeof THREE === "undefined" ? null : new THREE.Vector3();
function poserCoureur(t, dt, S, e) {
  const V = VELO.g, g = COUREUR.g, E = COUREUR.e;
  for (const p of VELO.pieces || []) p.visible = false;
  if (typeof DR !== "undefined" && DR.m) DR.m.visible = false;
  if (typeof CY !== "undefined" && CY.g) CY.g.visible = false;
  g.visible = V.visible;
  // même place, même cap, même pente ; (lot 2c) l'inclinaison des virages passe par coureur.js (le vélo penche, le coureur un peu moins ; le vélo
  // balance sous le danseur et penche à l'arrêt tout seul)
  g.position.copy(V.position);
  g.rotation.set(-VELO.tangage, V.rotation.y + Math.PI / 2, 0);
  const i = idx(S.s), pente = PISTE.PENTE[i] || 0, v = Math.max(0, S.vd || 0), sf = surfaceEn(S.s);
  // (lot 2c) le virage qui arrive (8 à 20 m devant) : s'il demande de pencher bien plus qu'à présent, les doigts vont aux freins ; les cahots du sol
  let proche = 0; if (e.roule && v > 6) for (const d of [8, 14, 20]) proche = Math.max(proche, Math.atan(v * v * Math.abs(PISTE.COURB[idx(S.s + d)] || 0) / 9.8) * 1.5);
  if(window.bainL && typeof COUREUR_CUIT!=='undefined' && COUREUR_CUIT && COUREUR_CUIT.U.uBainL){
 const p=(S.s%1552+1552)%1552,k=Math.floor(p),t=p-k
 const b=window.bainL,u=b[k]*(1-t)+b[k+1]*t
 COUREUR_CUIT.U.uBainL.value.set(1.035-.35*u,1.005-.255*u,.959-.063*u)
}
const J = coureurSuitTes(dt, S, e, v, pente);
  // L'anticipation influe seulement sur la pose, jamais sur le freinage ou le câble.
  const routeBulle = typeof ACCUEIL_BULLE!=="undefined" && ACCUEIL_BULLE;
  let regardCourbe=0;
  if(routeBulle && e.roule && v>2){
    const avant=idx(S.s+_cl(v*1.25,4,16));
    // Le cap de piste croît vers la droite, la rotation autour de Y vers la gauche.
    regardCourbe=_cl(-(PISTE.COURB[avant]||0)*v*1.25,-.32,.32);
  }
  const dist2=camera.position.distanceToSquared(g.position);
  E.detail(dist2>900 ? 2 : dist2>144 ? 1 : 0);   // (lot 2d) toi : presque toujours tout
  const visite = typeof DIAG !== 'undefined' && DIAG && DIAG.course && PARAMS.get('puys') === '1' && PARAMS.get('monde') === 'bd';
  const rpm = visite ? (DIAG.course.v > 0 ? Math.min(98, 68 + 2 * DIAG.course.v) : 0) : Math.max(8, VELO.cadence || 0);
  E.poser(dt, COUREUR.pose = {cadence: e.roule && !e.libre ? rpm : 0, vitesse: e.roule ? Math.max(.5, e.v) : 0, pente, routeBulle, regardCourbe, danse: J.danse, effort: J.effort, sprint: J.sprint,
    braquet: J.braquet, nBraquets: J.n, fete: J.fete, salut: J.salut, regard: J.regard,
    virage: e.roule ? -VELO.incl : 0, virageProche: proche - Math.abs(VELO.incl) * .5, choc: VELO.choc || 0, cahots: sf === "paves" ? .6 : sf === "terre" ? .45 : .08});
  g.updateMatrixWorld(true); COUREUR.aJour = true;
  // (lot 2e, Kiki, 8/12 : « tous les autres éléments n'ont pas d'ombre, ça fait bizarre », et il était à 25 images/s au lieu de 29) : plus
  // aucune ombre sous le coureur, ni sa vraie silhouette ni l'ellipse de surfaces.js ; ?ombre=1 la rend (pour comparer)
  if (OMBRE_U) OMBRE_U.uOmbre.value.x = 0;
  if (OMBRE_ACTIVE) ombreCoureur(g); else if (typeof DA_CEL !== "undefined" && DA_CEL && PARAMS.get("tache") !== "0") tacheCoureur(g);
  if (typeof TRAIT !== "undefined" && TRAIT) renderer.getDrawingBufferSize(TRAIT.U.uRes.value);
  if (typeof COUTURE_U !== "undefined") renderer.getDrawingBufferSize(COUTURE_U.uRes.value);
}
/* (lot 2d) ce que le coureur sait de TOI : la vitesse engagée (avec le vrai vélo : la tienne ; sans : celle d'un cycliste qui garde ~85 tr/min),
   l'effort (avec les watts : comparés à ton effort habituel, JAMBES.pref ; sans : la pente et les relances), la danseuse (avec les watts : quand tu
   forces fort en côte, ou un sprint sur le plat ; sans : la pente, ou une forte relance), la fête au passage de la ligne (S.fete), le fantôme qui
   revient par-derrière (un coup d'œil) ou que tu doubles (un signe de la main). */
const _cl = (x, a, b) => Math.max(a, Math.min(b, x));
function coureurSuitTes(dt, S, e, v, pente) {
  const C = COUREUR, r = {danse: !!VELO.danse, effort: undefined, sprint: false, braquet: undefined, n: 0, fete: null, salut: null, regard: null};
  const vrai = typeof JAMBES !== "undefined" && JAMBES.actif && typeof BT !== "undefined";
  const acc = dt > 0 ? (v - (C.vPrec == null ? v : C.vPrec)) / dt : 0; C.vPrec = v; C.accL = (C.accL || 0) + (_cl(acc, -6, 6) - (C.accL || 0)) * _cl(dt * 2, 0, 1);
  if (typeof BOITE !== "undefined" && typeof DEVELOPPEMENTS !== "undefined") {
    r.n = BOITE.n;
    if (vrai && !BT.reel) r.braquet = BT.braquet;
    else { const dev = v * 60 / 85; let k = 1; for (let j = 2; j <= r.n; j++) if (Math.abs(DEVELOPPEMENTS[j - 1] - dev) < Math.abs(DEVELOPPEMENTS[k - 1] - dev)) k = j;
      if (k !== C.bqVise) { C.bqVise = k; C.bqT = 0; } C.bqT = (C.bqT || 0) + dt; if (C.bq == null || (C.bqT > .8 && e.roule)) C.bq = k; r.braquet = C.bq; }
  }
  if (vrai && BT.wattsVus) {
    const q = (BT.puissance || 0) / Math.max(60, JAMBES.pref || 120); C.rL = C.rL == null ? q : C.rL + (q - C.rL) * _cl(dt * 1.5, 0, 1);
    r.effort = _cl(.15 + .35 * C.rL, 0, 1);
    const seuil = pente > .04 ? (C.danseW ? 1.3 : 1.55) : (C.danseW ? 1.9 : 2.3); C.danseW = e.roule && !e.libre && C.rL > seuil;
    r.danse = C.danseW; r.sprint = C.danseW && pente < .04;
  } else {
    r.effort = _cl(.45 + pente * 7 + C.accL * .2, 0, 1);
    C.sprintS = e.roule && !e.libre && v > 6 && pente < .04 && C.accL > (C.sprintS ? .5 : 1.1); r.sprint = C.sprintS; r.danse = r.danse || r.sprint;
  }
  if (C.feteVue === undefined) C.feteVue = S.fete || null;
  if (S.fete && S.fete !== C.feteVue) { C.feteVue = S.fete; if (e.roule) r.fete = S.fete.record ? "record" : "tour"; }
  const G = typeof AMI !== "undefined" && AMI.route ? AMI.g : typeof FANTOME_VELO !== "undefined" && FANTOME_VELO.g, t = (C.horloge = (C.horloge || 0) + dt);
  if (G && G.visible && COUREUR.g) {
    const ry = COUREUR.g.rotation.y, dx = G.position.x - COUREUR.g.position.x, dz = G.position.z - COUREUR.g.position.z;
    const av = dx * Math.sin(ry) + dz * Math.cos(ry), lat = dx * Math.cos(ry) - dz * Math.sin(ry), prec = C.avPrec; C.avPrec = av;
    if (prec != null && Math.abs(lat) < 5) {
      if (av > -15 && av < -2.5 && av > prec + .01 * dt && t > (C.regardApres || 0)) { r.regard = lat > 0 ? "g" : "d"; C.regardApres = t + 20; }
      if (prec > 0 && av <= 0 && e.roule && v > 2 && t > (C.salutApres || 0)) { r.salut = lat > 0 ? "g" : "d"; C.salutApres = t + 30; }
    }
  } else C.avPrec = null;
  return r;
}
/* l'ombre (7/12, Kiki : « jamais une forme inventée ») : la vraie silhouette, rendue vue du soleil dans une petite image (128 × 128, ~3,6 m de
   côté), posée au sol sous le coureur, adoucie. Sans soleil (nuit, grotte) : rien. */
const OMBRE_C = {cam: null, cible: null, plan: null, mat: null, noir: null, taille: 3.6}, OMBRE_ACTIVE = PARAMS.get("ombre") === "1";
/* (9/12, au soir) avec ?ombre=1 en cel shading, nette et bleutée comme celles du décor. (9/12, la mesure sur le vélo : ~5 images/s ; Kiki : « on
   peut faire un jeu joli sans ») plus d'ombre portée du coureur ; à la place, une tache sous le vélo (tacheCoureur), pour qu'il ne flotte pas */
const OMBRE_NETTE = typeof DA_CEL !== "undefined" && DA_CEL;
function ombreCoureur(g) {
  if (!OMBRE_C.cible) {
    OMBRE_C.cible = new THREE.WebGLRenderTarget(128, 128, {minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: true});
    OMBRE_C.cam = new THREE.OrthographicCamera(-OMBRE_C.taille / 2, OMBRE_C.taille / 2, OMBRE_C.taille / 2, -OMBRE_C.taille / 2, .1, 20);
    OMBRE_C.noir = new THREE.ShaderMaterial({skinning: true, vertexShader: "#include <common>\n#include <skinning_pars_vertex>\nvoid main() {\n#include <skinbase_vertex>\n#include <begin_vertex>\n#include <skinning_vertex>\n#include <project_vertex>\n}", fragmentShader: "void main() { gl_FragColor = vec4(1.); }"});
    OMBRE_C.noirR = new THREE.MeshBasicMaterial({color: 0xffffff});
    OMBRE_C.mat = new THREE.ShaderMaterial({transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8,
      uniforms: {tO: {value: OMBRE_C.cible.texture}, uM: {value: new THREE.Matrix4()}, uF: {value: .4}, uP: {value: 1 / 128}},
      vertexShader: "uniform mat4 uM; varying vec2 vU; void main() { vec4 w = modelMatrix * vec4(position, 1.); vec4 o = uM * w; vU = o.xy * .5 + .5; gl_Position = projectionMatrix * viewMatrix * w; }",
      fragmentShader: `uniform sampler2D tO; uniform float uF, uP; varying vec2 vU;
        void main() { if (vU.x < 0. || vU.x > 1. || vU.y < 0. || vU.y > 1.) discard; float s = 0.;
          for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) s += texture2D(tO, vU + vec2(float(i), float(j)) * uP * 1.5).r;
          s /= 9.; ${OMBRE_NETTE ? "s = smoothstep(.3, .6, s); " : ""}if (s < .01) discard; gl_FragColor = vec4(vec3(.08, .1, .16), s * uF); }`});
    OMBRE_C.plan = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), OMBRE_C.mat); OMBRE_C.plan.frustumCulled = false; OMBRE_C.plan.name = "ombre-coureur";
    scene.add(OMBRE_C.plan);
  }
  // la même force que les ombres du décor (effets.js) : rien la nuit, par temps couvert, sous la pluie, dans la brume, dans une grotte
  const sol = SOLEIL, m = (typeof AMB !== "undefined" && AMB.m) || {}, nuit = COMMUNS.uNuit ? COMMUNS.uNuit.value : 0, abri = typeof AMB !== "undefined" && AMB.zone ? AMB.zone.abri : 0;
  const force = clamp((sol.y - .06) / .2, 0, 1) * clamp(1 - nuit * 1.5, 0, 1) * clamp(1 - (m.couvert || 0) * 1.15, 0, 1) * clamp(1 - (m.pluie || 0) * 2, 0, 1)
    * clamp(1 - (m.brume || 0) * 1.3, 0, 1) * clamp(1 - abri * 2, 0, 1);
  OMBRE_C.plan.visible = g.visible && force > .02;
  if (!OMBRE_C.plan.visible) return;
  OMBRE_C.mat.uniforms.uF.value = .42 * force;
  // la caméra du soleil, centrée sur le coureur (au-dessus du pédalier, 0,8 m de haut)
  const c = _cq.set(0, .8, 0); g.localToWorld(c);
  OMBRE_C.cam.position.set(c.x + sol.x * 8, c.y + sol.y * 8, c.z + sol.z * 8); OMBRE_C.cam.up.set(0, 1, 0); if (Math.abs(sol.y) > .98) OMBRE_C.cam.up.set(1, 0, 0);
  OMBRE_C.cam.lookAt(c); OMBRE_C.cam.updateMatrixWorld(); OMBRE_C.cam.updateProjectionMatrix();
  OMBRE_C.mat.uniforms.uM.value.multiplyMatrices(OMBRE_C.cam.projectionMatrix, OMBRE_C.cam.matrixWorldInverse);
  // le plan au sol, sous le coureur, à plat sur la pente, assez grand pour l'ombre allongée du soir
  const L = Math.min(9, OMBRE_C.taille / Math.max(.25, sol.y));
  OMBRE_C.plan.position.set(g.position.x, g.position.y + .02, g.position.z); OMBRE_C.plan.rotation.order = "YZX"; OMBRE_C.plan.rotation.set(g.rotation.x, g.rotation.y, 0);   // à plat sur la pente
  OMBRE_C.plan.scale.set(L, 1, L); OMBRE_C.plan.updateMatrixWorld();
  // la silhouette : le coureur seul, en blanc sur noir
  const ancienne = renderer.getRenderTarget(), auto = renderer.autoClear, fond = renderer.getClearColor(new THREE.Color()).getHex(), alpha = renderer.getClearAlpha();
  const enfants = scene.children, au = scene.autoUpdate, ov = scene.overrideMaterial, masque = OMBRE_C.cam.layers.mask;
  const mats = [], voiles = []; g.traverse(o => { if (o.isMesh && o.visible) { if (o.userData.voile || o.userData.trait) { voiles.push(o); o.visible = false; return; } mats.push([o, o.material]); o.material = o.isSkinnedMesh ? OMBRE_C.noir : OMBRE_C.noirR; } });   // (lot 2c) le voile des roues ne fait pas d'ombre
  OMBRE_C.cam.layers.enableAll(); scene.children = [g]; scene.autoUpdate = false;
  try { renderer.setRenderTarget(OMBRE_C.cible); renderer.setClearColor(0x000000, 1); renderer.autoClear = true; renderer.clear(); renderer.render(scene, OMBRE_C.cam); }
  finally { scene.children = enfants; scene.autoUpdate = au; scene.overrideMaterial = ov; OMBRE_C.cam.layers.mask = masque;
    for (const [o, m] of mats) o.material = m; for (const o of voiles) o.visible = true; renderer.setRenderTarget(ancienne); renderer.setClearColor(fond, alpha); renderer.autoClear = auto; }
}
/* (9/12) la tache sous le vélo : une ellipse bleu nuit posée à plat sous les roues (1,9 × 0,55 m), bord net lissé sur un pixel, un seul petit
   dessin ; plus claire la nuit, sous la pluie, dans une grotte ; ?tache=0 : sans */
const TACHE_C = {m: null};
function tacheCoureur(g, support = TACHE_C) {
  if (typeof SOL_BD !== "undefined" && SOL_BD.om) return ombrePlateBD(g, support);   // (Bulle B, 22/12) sur le petit col : l'ombre du même soleil que les arbres (tilleuls19/sol_bd.js)
  if (!support.m) {
    const mat = new THREE.ShaderMaterial({transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8, extensions: {derivatives: true},
      uniforms: {uF: {value: .38}}, vertexShader: "varying vec2 vU; void main() { vU = position.xz * 2.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
      fragmentShader: "uniform float uF; varying vec2 vU; void main() { float d = length(vU), a = 1. - clamp((d - .82) / max(fwidth(d), 1e-3), 0., 1.); if (a < .01) discard; gl_FragColor = vec4(.08, .1, .16, a * uF * (1. - .35 * smoothstep(.2, .82, d))); }"});
    support.m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), mat); support.m.frustumCulled = false; support.m.name = "tache-coureur"; scene.add(support.m);
  }
  const t = support.m, nuit = COMMUNS.uNuit ? COMMUNS.uNuit.value : 0;
  t.visible = g.visible; if (!t.visible) return;
  t.material.uniforms.uF.value = .38 * clamp(1 - nuit * .6, .4, 1);
  t.position.set(g.position.x, g.position.y + .02, g.position.z); t.rotation.order = "YZX"; t.rotation.set(g.rotation.x, g.rotation.y, 0);
  t.scale.set(.55, 1, 1.9); t.updateMatrixWorld();
}
/* le fantôme : une copie de ton coureur et de ton vélo (mêmes os, même pose à chaque image), en transparence, à la place du fantôme du vélo
   de Pathetico (cycliste.js : copierCycliste le place, 1,8 m à ta droite) */
const FANTOME_C = {g: null, src: [], dst: [], e: null};
/* (9/12, Kiki : des à-coups au premier tour, presque plus au second) la copie du fantôme, faite une fois ; et, dès que le coureur est prêt, le
   coureur et son fantôme dessinés une fois dans une image de 4 × 4 pixels : leurs matériaux et leurs os partent à la carte graphique au
   chargement, pas au passage de la ligne (121 à 153 ms de blocage sur le PC, bien plus sur le vélo) */
function construireFantome() {
  const F = FANTOME_C;
  const teinte = sh => { sh.fragmentShader = sh.fragmentShader.replace("#include <color_fragment>", "#include <color_fragment>\n diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.88, .94, 1.), .7);"); };
  const m1 = new THREE.MeshBasicMaterial({vertexColors: true, transparent: true, opacity: .42, depthWrite: false}), m2 = m1.clone(); m2.skinning = true;
  m1.onBeforeCompile = m2.onBeforeCompile = teinte; m2.customProgramCacheKey = () => "fantome-os";
  F.g = THREE.SkeletonUtils.clone(COUREUR.g); F.g.name = "fantome-coureur"; F.e = COUREUR.e;
  F.g.traverse(o => { if (o.isMesh) { o.material = o.isSkinnedMesh ? m2 : m1; o.frustumCulled = false; } });
  F.src = []; F.dst = []; COUREUR.g.traverse(o => F.src.push(o)); F.g.traverse(o => F.dst.push(o));
  scene.add(F.g);
}
function prechaufferCoureur() {
  if (!COUREUR.g) return;
  try { construireFantome(); } catch (e) { console.warn(e); return; }
  const F = FANTOME_C, groupes = [COUREUR.g, F.g], etat = [], cible = new THREE.WebGLRenderTarget(4, 4), ancienne = renderer.getRenderTarget(), enfants = scene.children, au = scene.autoUpdate, masque = camera.layers.mask;
  for (const g of groupes) g.traverse(o => { etat.push([o, o.visible, o.frustumCulled]); o.visible = true; o.frustumCulled = false; });
  try { camera.layers.enableAll(); scene.children = groupes; scene.autoUpdate = true; renderer.setRenderTarget(cible); renderer.render(scene, camera); }
  catch (e) { console.warn(e); }
  finally { scene.children = enfants; scene.autoUpdate = au; camera.layers.mask = masque; renderer.setRenderTarget(ancienne); cible.dispose();
    for (const [o, v, c] of etat) { o.visible = v; o.frustumCulled = c; } F.g.visible = false; }
}
function fantomeCoureur() {
  const G = typeof FANTOME_VELO !== "undefined" && FANTOME_VELO.g, F = FANTOME_C;
  if (F.e !== COUREUR.e && F.g) { scene.remove(F.g); F.g = null; }   // le vestiaire a refait le coureur : la copie aussi
  if (!G || !G.visible || !COUREUR.g || !COUREUR.g.visible) { if (F.g) F.g.visible = false; return; }
  if (!F.g) construireFantome();
  for (let i = 1; i < F.src.length; i++) { const a = F.src[i], b = F.dst[i]; if (!b) continue; b.visible = a.visible && !a.userData.trait; b.position.copy(a.position); b.quaternion.copy(a.quaternion); b.scale.copy(a.scale); }
  // (lot 2d) le fantôme a son propre niveau de détail (il peut être loin) : au-delà de 12 m, ni chaîne, ni câbles, ni dérailleurs, ni rayons
  // (le voile) ; au-delà de 30 m, la figurine allégée
  const dF = camera.position.distanceTo(G.position);
  if (dF > 12) for (const b of F.dst) { if (!b.isMesh) continue; const tg = b.userData.tag;
    if (b.name === "chaine" || tg === "detail" || tg === "chape" || tg === "chapeAv" || tg === "rayons") b.visible = false; else if (b.userData.voile) b.visible = true;
    else if (b.name === "figurine") b.visible = dF <= 30; else if (b.name === "figurine_loin") b.visible = dF > 30; }
  for (const o of G.children) o.visible = false;   // le vélo de Pathetico du fantôme (et son ancien dresseur) : cachés
  F.g.visible = true; F.g.rotation.order = "YZX";
  F.g.position.copy(G.position); F.g.rotation.set(-G.rotation.z, G.rotation.y + Math.PI / 2, G.rotation.x);
  F.g.updateMatrixWorld(true);
}
function cacherCoureur() { if (COUREUR.g) COUREUR.g.visible = false; if (OMBRE_C.plan) OMBRE_C.plan.visible = false; if (FANTOME_C.g) FANTOME_C.g.visible = false; }

/* le branchement : avant le dresseur (dresseur.js), dès que le coureur est prêt ; le chargement part tout de suite (pendant la construction du monde) */
if (typeof THREE !== "undefined" && typeof cyclisteSurVelo === "function") {
  const avantCoureur = cyclisteSurVelo;
  cyclisteSurVelo = function (t, dt, S, e) {
    if (coureurVoulu() && COUREUR.etat === "pret") { poserCoureur(t, dt, S, e); return true; }
    if (COUREUR.g) cacherCoureur();
    return avantCoureur(t, dt, S, e);
  };
  if (typeof copierCycliste === "function") {
    const avantFantome = copierCycliste;
    copierCycliste = function (sG, pantin, t) { avantFantome(sG, pantin, t); if (COUREUR.etat === "pret" && coureurVoulu()) fantomeCoureur(); else if (FANTOME_C.g) FANTOME_C.g.visible = false; };
    const avantCacher = cacherFantomeVelo;
    cacherFantomeVelo = function () { avantCacher(); if (FANTOME_C.g) FANTOME_C.g.visible = false; };
  }
  if (coureurVoulu()) chargerCoureur();
}
