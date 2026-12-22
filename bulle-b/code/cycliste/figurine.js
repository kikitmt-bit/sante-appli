/* ============ le cycliste et son vélo ============
   La figurine habillable (figurine.js), montée sur son vélo par pièces (velopop.js) et animée par coureur.js : ces trois fichiers et le
   squelette grimpeur.glb sont chargés à part, dans cycliste/, pendant que le monde se charge. Ses matières sont dans
   matieres.js. Sa tenue et son vélo sont choisis au vestiaire et gardés sur l'appareil (bulle_vestiaire_v1). */
const COUREUR = {etat: "", e: null, g: null};   // etat : "charge", "modele", "pret" ou "echec"
const COUREUR_BASE = new URL(DOSSIER_COUREUR, location.href).href;
const COUREUR_LIBS = ["loaders/GLTFLoader", "utils/SkeletonUtils", "utils/BufferGeometryUtils"].map(n => "https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/" + n + ".js");
function scriptCoureur(src) {
  return new Promise((ok, ko) => { const s = document.createElement("script"); s.src = src; s.async = false; s.onload = ok; s.onerror = () => ko(new Error(src)); document.head.appendChild(s); });
}
async function chargerCoureur() {
  if (COUREUR.etat) return; COUREUR.etat = "charge"; const t0 = performance.now();
  try {
    for (const u of COUREUR_LIBS) await scriptCoureur(u);
    for (const n of ["coureur", "gabarit", "figurine", "velopop"]) await scriptCoureur(COUREUR_BASE + n + ".js");
    COUREUR.etat = "modele";
    await fabriquerCoureur();
    COUREUR.ms = Math.round(performance.now() - t0);
  } catch (err) { COUREUR.etat = "echec"; COUREUR.erreur = String(err && err.message || err); console.warn("le cycliste n'est pas chargé :", err); }
}
/* une fiche gardée sur l'appareil, complétée par celle par défaut (une pièce qui n'existe plus est oubliée) */
function ficheCompletee(f, defaut, pieces) {
  if (!defaut) return null;
  const r = JSON.parse(JSON.stringify(defaut));
  if (f && typeof f === "object") for (const k in r) { if (!(k in f)) continue; const P = pieces && pieces[k];
    if (P && P.choix && !P.plusieurs && !(f[k] in P.choix)) continue;
    r[k] = Array.isArray(r[k]) && P && P.plusieurs ? [].concat(f[k]).filter(x => x in P.choix) : f[k]; }
  return r;
}
const CLE_TENUE_BULLE="bulle_vestiaire_v1";
function tenueBulle(choix=lireReglage(CLE_TENUE_BULLE,null),ami=false){   // ami : celle reçue de l'autre joueur (ami.js) ; sans choix, l'équipement du compagnon
  const base=equipementPuys(ami);
  if(!choix || !ami && (PARAMS.has("diag")))return base;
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
  
  const lac = ami;
  const corps = Object.assign({}, Figurine.FICHE_DEFAUT, {
    profilBD: lac ? "fin" : "sport", motif: "puys", haut: lac ? "long" : "maillot",
    couleurs: lac ? ["#376961","#F9EBCB","#95C9CD"] : ["#173E50","#F5E9CA","#F29D43"],
    bas_couleurs: lac ? ["#24354B","#9BC7CB"] : ["#182638","#346B6A"],
    tete_couleur: lac ? "#274354" : "#F1ECDA", chaussettes:"hautes", chaussettes_couleur:"#F5E9CA"
  });
  const velo = Object.assign({}, VeloPop.FICHE_DEFAUT, lac ?
    {cadre:"vtt",largeur:"vtt",pneus:"crampons",guidon:"plat",roues:"branches5",extras:["sacoche"]} :
    {roues:"rayons",extras:["bidon","sacoche"]}, {
    compteur:"relief", finitionPuys:true, regrouperJantes:true,
    couleurs:Object.assign({},VeloPop.FICHE_DEFAUT.couleurs,lac ?
      {cadre:"#72ADA7",cadre2:"#274354",selle:"#293442"} :
      {cadre:"#D95134",cadre2:"#F4E7C7",selle:"#253443",guidoline:"#163D50"})
  });
  return {corps,velo};
}
async function fabriquerCoureur() {   // au chargement, puis à chaque choix gardé au vestiaire
  const tenue = tenueBulle(), e = await Coureur.equipage({coureur: "grimpeur", velo: VeloPop.fabriquer(tenue.velo), habits: false});
  Figurine.habiller(e, tenue.corps); eclairerCoureur(e);
  const vieux = COUREUR.g, g = new THREE.Group(); g.name = "coureur"; g.rotation.order = "YZX"; g.visible = !!(vieux && vieux.visible); g.add(e.groupe);
  if (vieux) { g.position.copy(vieux.position); g.rotation.copy(vieux.rotation); scene.remove(vieux); }
  scene.add(g);
  if (COUREUR.e) jeterCoureur(COUREUR.e);
  COUREUR.e = e; COUREUR.g = g; COUREUR.etat = "pret";
  if (FANTOME_C.g) { scene.remove(FANTOME_C.g); FANTOME_C.g = null; }
  prechaufferCoureur();
  veloEnUn(e, () => COUREUR.e === e);   // (matieres.js) après la copie du fantôme
  return e;
}
function jeterCoureur(e) { e.groupe.traverse(o => { if (o.isMesh && o.geometry && (o === e.figurine || o === e.figurineLoin)) o.geometry.dispose(); }); }
window.__coureur = () => ({etat: COUREUR.etat, ms: COUREUR.ms, erreur: COUREUR.erreur, triangles: COUREUR.e && COUREUR.e.figurine && COUREUR.e.figurine.geometry.index ? COUREUR.e.figurine.geometry.index.count / 3 : 0});

/* sa pose, à chaque image ; e : {v, roule, libre} de velo.js */
function poserCoureur(dt, S, e) {
  if (COUREUR.etat !== "pret") return;
  const g = COUREUR.g, E = COUREUR.e; g.visible = true;
  g.position.copy(VELO.g.position); g.rotation.set(-VELO.tangage, VELO.g.rotation.y + Math.PI / 2, 0);   // coureur.js penche lui-même dans les virages
  const pente = PISTE.PENTE[idx(S.s)] || 0, v = e.v;
  // le virage qui arrive (8 à 20 m devant) : s'il demande de pencher bien plus, les doigts vont aux freins
  let proche = 0; if (e.roule && v > 6) for (const d of [8, 14, 20]) proche = Math.max(proche, Math.atan(v * v * Math.abs(PISTE.COURB[idx(S.s + d)] || 0) / 9.8) * 1.5);
  const ombre = entre(PISTE.OMBRE, S.s); BAIN.value.set(1.035 - .35 * ombre, 1.005 - .255 * ombre, .959 - .063 * ombre);   // il passe dans l'ombre des arbres
  const J = coureurSuitTes(dt, S, e, v, pente);
  // L'anticipation influe seulement sur la pose, jamais sur le freinage ou le câble.
  let regardCourbe=0;
  if(e.roule && v>2){
    const avant=idx(S.s+_cl(v*1.25,4,16));
    // Le cap de piste croît vers la droite, la rotation autour de Y vers la gauche.
    regardCourbe=_cl(-(PISTE.COURB[avant]||0)*v*1.25,-.32,.32);
  }
  const dist2=camera.position.distanceToSquared(g.position);
  E.detail(dist2>900 ? 2 : dist2>144 ? 1 : 0);   // toi : presque toujours tout
  const visite = DIAG && DIAG.course;   // une mesure : le jeu avance seul
  const rpm = visite ? (DIAG.course.v > 0 ? Math.min(98, 68 + 2 * DIAG.course.v) : 0) : Math.max(8, VELO.cadence || 0);
  E.poser(dt, COUREUR.pose = {cadence: e.roule && !e.libre ? rpm : 0, vitesse: e.roule ? Math.max(.5, e.v) : 0, pente, routeBulle: true, regardCourbe, danse: J.danse, effort: J.effort, sprint: J.sprint,
    braquet: J.braquet, nBraquets: J.n, fete: J.fete, salut: J.salut, regard: J.regard,
    virage: e.roule ? -VELO.incl : 0, virageProche: proche - Math.abs(VELO.incl) * .5, choc: 0, cahots: .08});
  g.updateMatrixWorld(true); COUREUR.aJour = true; tacheCoureur(g);
}
/* ce que le coureur sait de TOI : la vitesse engagée (avec le vrai vélo : la tienne ; sans : celle d'un cycliste qui garde ~85 tr/min),
   l'effort (avec les watts : comparés à ton effort habituel, JAMBES.pref ; sans : la pente et les relances), la danseuse (avec les watts : quand tu
   forces fort en côte, ou un sprint sur le plat ; sans : la pente, ou une forte relance), la fête au passage de la ligne (S.fete), le fantôme qui
   revient par-derrière (un coup d'œil) ou que tu doubles (un signe de la main). */
const _cl = (x, a, b) => Math.max(a, Math.min(b, x));
function coureurSuitTes(dt, S, e, v, pente) {
  const C = COUREUR, r = {danse: !!VELO.danse, effort: undefined, sprint: false, braquet: undefined, n: 0, fete: null, salut: null, regard: null};
  const vrai = JAMBES.actif;
  const acc = dt > 0 ? (v - (C.vPrec == null ? v : C.vPrec)) / dt : 0; C.vPrec = v; C.accL = (C.accL || 0) + (_cl(acc, -6, 6) - (C.accL || 0)) * _cl(dt * 2, 0, 1);
  r.n = BOITE.n;
    if (vrai && !BT.reel) r.braquet = BT.braquet;
    else { const dev = v * 60 / 85; let k = 1; for (let j = 2; j <= r.n; j++) if (Math.abs(DEVELOPPEMENTS[j - 1] - dev) < Math.abs(DEVELOPPEMENTS[k - 1] - dev)) k = j;
      if (k !== C.bqVise) { C.bqVise = k; C.bqT = 0; } C.bqT = (C.bqT || 0) + dt; if (C.bq == null || (C.bqT > .8 && e.roule)) C.bq = k; r.braquet = C.bq; }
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
  const G = AMI.route ? AMI.g : FANTOME_C.g, t = (C.horloge = (C.horloge || 0) + dt);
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
/* la tache sous le vélo : une ellipse bleu nuit posée à plat sous les roues (1,9 × 0,55 m), bord net lissé sur un pixel */
const TACHE_C = {m: null};
function tacheCoureur(g, support = TACHE_C) {
  if (!support.m) {
    const mat = new THREE.ShaderMaterial({transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8, extensions: {derivatives: true},
      vertexShader: "varying vec2 vU; void main() { vU = position.xz * 2.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
      fragmentShader: LUMIERE + "varying vec2 vU; void main() { float d = length(vU), a = 1. - clamp((d - .82) / max(fwidth(d), 1e-3), 0., 1.); if (a < .01) discard; gl_FragColor = vec4(etalonner(vec3(.08, .1, .16)), a * .38 * (1. - .35 * smoothstep(.2, .82, d))); }"});
    support.m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), mat); support.m.frustumCulled = false; support.m.name = "tache-coureur"; scene.add(support.m);
  }
  const t = support.m;
  t.visible = g.visible; if (!t.visible) return;
  t.position.set(g.position.x, g.position.y + .02, g.position.z); t.rotation.order = "YZX"; t.rotation.set(g.rotation.x, g.rotation.y, 0);
  t.scale.set(.55, 1, 1.9); t.updateMatrixWorld();
}
/* le fantôme : une copie du cycliste et de son vélo (mêmes os, même pose à chaque image), en transparence, 1,8 m à ta droite */
const FANTOME_C = {g: null, src: [], dst: [], e: null};
function construireFantome() {
  const F = FANTOME_C, [piece, corps] = une("fantome", matieresFantome), A = [], B = [];
  F.g = THREE.SkeletonUtils.clone(COUREUR.g); F.g.name = "fantome-coureur"; F.e = COUREUR.e; F.src = []; F.dst = [];
  COUREUR.g.traverse(o => A.push(o)); F.g.traverse(o => { B.push(o); if (o.isMesh) { o.material = o.isSkinnedMesh ? corps : piece; o.frustumCulled = false; } });
  A.forEach((a, i) => { if (a.userData.trait) B[i].visible = false; else if (i) { F.src.push(a); F.dst.push(B[i]); } });   // ni traits ni coutures
  scene.add(F.g);
}
/* le cycliste et son fantôme dessinés une fois dans une image de 4 × 4 points : tout part à la carte graphique au chargement, rien n'accroche au passage de la ligne */
function prechaufferCoureur() {
  if (!COUREUR.g) return; try { construireFantome(); } catch (e) { console.warn(e); return; }
  const F = FANTOME_C, etat = [], cible = new THREE.WebGLRenderTarget(4, 4), enfants = scene.children;
  for (const g of [COUREUR.g, F.g]) g.traverse(o => { etat.push([o, o.visible]); o.visible = !(g === F.g && !o.visible); });
  try { scene.children = [COUREUR.g, F.g]; for (const g of scene.children) g.updateMatrixWorld(true); renderer.setRenderTarget(cible); renderer.render(scene, camera); } catch (e) { console.warn(e); }
  finally { scene.children = enfants; renderer.setRenderTarget(null); cible.dispose(); for (const [o, v] of etat) o.visible = v; F.g.visible = false; }
}
function poserFantome(sG) {   // sG : où il est (m du tour), null = pas de fantôme ; il roule à ta gauche, sur la route
  const F = FANTOME_C;
  if (F.e !== COUREUR.e && F.g) { scene.remove(F.g); F.g = null; }   // le vestiaire a refait le cycliste : la copie aussi
  if (sG === null || COUREUR.etat !== "pret") { if (F.g) F.g.visible = false; return; }
  if (!F.g) construireFantome();
  for (let i = 0; i < F.src.length; i++) { const a = F.src[i], b = F.dst[i]; b.visible = a.visible; b.position.copy(a.position); b.quaternion.copy(a.quaternion); b.scale.copy(a.scale); }
  const p = pose(sG, trajectoire(sG) - 1.3), dF = Math.hypot(camera.position.x - p.x, camera.position.y - p.y, camera.position.z - p.z);
  // au-delà de 12 m, ni chaîne, ni dérailleurs, ni rayons (le voile) ; au-delà de 30 m, la figurine allégée
  if (dF > 12) for (const b of F.dst) { if (!b.isMesh) continue; const tg = b.userData.tag;
    if (b.name === "chaine" || tg === "detail" || tg === "chape" || tg === "chapeAv" || tg === "rayons") b.visible = false; else if (b.userData.voile) b.visible = true;
    else if (b.name === "figurine") b.visible = dF <= 30; else if (b.name === "figurine_loin") b.visible = dF > 30; }
  F.g.visible = true; F.g.rotation.order = "YZX"; F.g.position.set(p.x, p.y, p.z);
  F.g.rotation.set(-Math.atan(PISTE.PENTE[idx(sG)]), Math.PI - at(sG).h, clamp(PISTE.COURB[idx(sG + 3)] * 22, -.3, .3));
  F.g.updateMatrixWorld(true);
}
function cacherFantome() { if (FANTOME_C.g) FANTOME_C.g.visible = false; }
chargerCoureur();
