/* ============ le cycliste et son vélo ============
   La figurine habillable (figurine.js), montée sur son vélo par pièces (velopop.js) et animée par coureur.js : le dossier
   coureur/ est chargé à part, pendant que le monde se charge. Ses matières sont dans
   matieres.js. Sa tenue et son vélo sont choisis au vestiaire et gardés sur l'appareil (lireTenue, ecrireTenue). */
const COUREUR = {etat: "", e: null, g: null};   // etat : "charge", "modele", "pret" ou "echec"
const COUREUR_BASE = new URL(DOSSIER_COUREUR, location.href).href;
const COUREUR_LIBS = ["utils/SkeletonUtils", "utils/BufferGeometryUtils"].map(n => "https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/" + n + ".js");
function scriptCoureur(src) {
  return new Promise((ok, ko) => { const s = document.createElement("script"); s.src = src; s.async = false; s.onload = ok; s.onerror = () => ko(new Error(src)); document.head.appendChild(s); });
}
async function chargerCoureur() {
  if (COUREUR.etat) return; COUREUR.etat = "charge"; const t0 = performance.now();
  try {
    for (const u of COUREUR_LIBS) await scriptCoureur(u);
    for (const n of ["squelette", "coureur", "gabarit", "habits", "visages", "chapeaux", "fantomes", "figurine", "cadres", "roues", "guidons", "selles", "compteurs", "accessoires", "finitions", "velopop"]) await scriptCoureur(COUREUR_BASE + n + ".js");
    COUREUR.etat = "modele";
    await fabriquerCoureur();
    COUREUR.ms = Math.round(performance.now() - t0);
  } catch (err) { COUREUR.etat = "echec"; COUREUR.erreur = String(err && err.message || err); console.warn("le cycliste n'est pas chargé :", err); }
}
/* une fiche gardée sur l'appareil, complétée par celle par défaut (une pièce qui n'existe plus est oubliée) */
function ficheCompletee(f, defaut, pieces, plus = {}) {   // plus : ce qui est permis en dehors du catalogue (la garde-robe du fantôme)
  if (!defaut) return null; const existe = (P, k, v) => v in P.choix || (plus[k] || []).includes(v);
  const r = JSON.parse(JSON.stringify(defaut));
  if (f && typeof f === "object") for (const k in r) { if (!(k in f)) continue; const P = pieces && pieces[k];
    if (P && P.choix && !P.plusieurs && !existe(P, k, f[k])) continue;
    r[k] = Array.isArray(r[k]) && P && P.plusieurs ? [].concat(f[k]).filter(x => existe(P, k, x)) : f[k]; }
  return r;
}
/* Ce qui est gardé : bulle_vestiaire_v1 = {corps, velo}, au format de toujours (une ancienne version du jeu doit pouvoir le relire) ; tout emplacement ajouté depuis
   (la taille des roues, l'avant…) va dans une clé à lui, bulle_garage_v1, rangé de la même façon. Personne d'autre que ces deux fonctions ne lit ou n'écrit ces clés. */
const CLE_TENUE_BULLE="bulle_vestiaire_v1", CLE_GARAGE="bulle_garage_v1";
const D_ORIGINE={velo:"cadre roues pneus largeur selle guidon position compteur extras couleurs finitionPuys regrouperJantes".split(" "),
  corps:"peau yeux iris bouche coiffure cheveux barbe tete tete_couleur lunettes haut motif couleurs bas bas_couleurs chaussettes chaussettes_couleur chaussures chaussures_couleur gants gants_couleur extras numero profilBD".split(" ")};
function lireTenue(){
  const t=lireReglage(CLE_TENUE_BULLE,null),g=lireReglage(CLE_GARAGE,null)||{}; if(!t)return null;
  return {corps:Object.assign({},t.corps,g.corps),velo:Object.assign({},t.velo,g.velo)};
}
function ecrireTenue(t){
  if(!t)return ecrireReglage(CLE_TENUE_BULLE,null)&&ecrireReglage(CLE_GARAGE,null);
  const part=(s,vieux)=>Object.fromEntries(Object.entries(t[s]).filter(([k])=>D_ORIGINE[s].includes(k)===vieux));
  return ecrireReglage(CLE_GARAGE,{corps:part("corps",false),velo:part("velo",false)})&&ecrireReglage(CLE_TENUE_BULLE,{corps:part("corps",true),velo:part("velo",true)});
}
/* les visages d'avant le 29/12, gardés sur un appareil : leur équivalent dans la famille d'aujourd'hui ; celui de départ devient le nouveau visage de départ */
const VISAGE_AVANT={yeux:{grands:"normaux",points:"normaux",mi:"fatigues",rieurs:"malicieux",clin:"malicieux"},bouche:{dents:"souriante",malin:"travers",langue:"neutre",effort:"bourrue",o:"neutre"}};
function visageActuel(c){
  if(!c||typeof c!=="object"||"sourcils" in c)return c; const r=Object.assign({},c);
  for(const k in VISAGE_AVANT)if(VISAGE_AVANT[k][c[k]]){r[k]=VISAGE_AVANT[k][c[k]];r.sourcils="normaux";}
  return r;
}
function tenueBulle(choix=lireTenue(),ami=false,essai=false,plus={}){   // essai : une tenue gardée au vestiaire, relue telle quelle ; ami : celle reçue de l'autre joueur (ami.js) ; sans choix, l'équipement du compagnon
  const base=equipementPuys(ami);
  if(!choix || !ami && !essai && (PARAMS.has("diag")))return base;
  const corps=ficheCompletee(visageActuel(choix.corps),base.corps,Figurine.PIECES,plus);
  const velo=ficheCompletee(choix.velo,base.velo,VeloPop.PIECES);
  if(!["fin","sport","solide"].includes(corps.profilBD))corps.profilBD=base.corps.profilBD;
  const valide=c=>typeof c==="string" && /^#[a-f0-9]{6}$/i.test(c);
  for(const k of ["dos_couleur","cou_couleur"])if(!valide(corps[k]))corps[k]=null;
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
    profilBD: lac ? "fin" : "sport", motif: "uni", haut: lac ? "long" : "maillot",
    couleurs: lac ? ["#376961","#F9EBCB","#95C9CD"] : ["#173E50","#F5E9CA","#F29D43"],
    bas_couleurs: lac ? ["#24354B","#9BC7CB"] : ["#182638","#346B6A"],
    tete_couleur: lac ? "#274354" : "#F1ECDA", chaussettes:"hautes", chaussettes_couleur:"#F5E9CA"
  }, lac ? {yeux:"normaux",sourcils:"normaux",bouche:"souriante"} : {});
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
  const tenue = tenueBulle(), e = await Coureur.equipage({velo: VeloPop.fabriquer(tenue.velo)});
  Figurine.habiller(e, tenue.corps); eclairerCoureur(e);
  const vieux = COUREUR.g, g = new THREE.Group(); g.name = "coureur"; g.rotation.order = "YZX"; g.visible = !!(vieux && vieux.visible); g.add(e.groupe);
  if (vieux) { g.position.copy(vieux.position); g.rotation.copy(vieux.rotation); scene.remove(vieux); }
  scene.add(g);
  if (COUREUR.e) jeterCoureur(COUREUR.e);
  COUREUR.e = e; COUREUR.g = g; COUREUR.etat = "pret";
  prechauffer(g); veloEnUn(e, () => COUREUR.e === e);
  habillerFantome();   // sa peau, ses cheveux et son vélo sont les tiens
  return e;
}
function jeterCoureur(e) { e.groupe.traverse(o => { if (o.isMesh && o.geometry && (o === e.figurine || o === e.figurineLoin)) o.geometry.dispose(); }); }
window.__coureur = () => ({etat: COUREUR.etat, ms: COUREUR.ms, erreur: COUREUR.erreur, triangles: COUREUR.e && COUREUR.e.figurine && COUREUR.e.figurine.geometry.index ? COUREUR.e.figurine.geometry.index.count / 3 : 0});

/* le bon moment pour boire ou s'étirer : personne à moins de 25 m, et une image moins chargée que d'habitude (CHARGE : la moyenne des triangles dessinés, sur deux minutes) */
const CHARGE = {moyenne: 0, t: 0}, AUTRES = /^(adversaire|fantome|ami|duo)/;
function momentCalme(dt) {
  const n = renderer.info.render.triangles; CHARGE.t = Math.min(120, CHARGE.t + dt); if (dt > 0) CHARGE.moyenne += (n - CHARGE.moyenne) * Math.min(1, dt / CHARGE.t);
  if (n > CHARGE.moyenne) return false;
  for (const o of scene.children) if (o.visible && AUTRES.test(o.name) && o.position.distanceToSquared(COUREUR.g.position) < 625) return false;
  return true;
}
/* sa pose, à chaque image ; e : {v, roule, libre} de velo.js */
function poserCoureur(dt, S, e) {
  if (COUREUR.etat !== "pret") return;
  const g = COUREUR.g, E = COUREUR.e; g.visible = true;
  g.position.copy(VELO.g.position); g.rotation.set(-VELO.tangage, VELO.g.rotation.y + Math.PI / 2, 0);   // coureur.js penche lui-même dans les virages
  const pente = PISTE.PENTE[idx(S.s)] || 0, v = e.v;
  // le virage qui arrive (8 à 20 m devant) : s'il demande de pencher bien plus, les doigts vont aux freins
  let proche = 0; if (e.roule && v > 6) for (const d of [8, 14, 20]) proche = Math.max(proche, Math.atan(v * v * Math.abs(PISTE.COURB[idx(S.s + d)] || 0) / 9.8) * 1.5);
  lumiereDuLieu(S.s, BAIN.value);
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
  E.poser(dt, COUREUR.pose = {cadence: e.roule && !e.libre ? rpm : 0, vitesse: e.roule ? Math.max(.5, e.v) : 0, pente, routeBulle: true, regardCourbe, danse: J.danse, effort: J.effort, fatigue: J.fatigue, sprint: J.sprint,
    braquet: J.braquet, nBraquets: J.n, fete: J.fete, salut: J.salut, regard: J.regard,
    virage: e.roule ? -VELO.incl : 0, virageProche: proche - Math.abs(VELO.incl) * .5, calme: momentCalme(dt), choc: 0, cahots: .08});
 tacheCoureur(g); eclairerRoute(g, COUREUR.e);
}
/* ce que le coureur sait de TOI : la vitesse engagée (avec le vrai vélo : la tienne ; sans : celle d'un cycliste qui garde ~85 tr/min),
   l'effort, la fatigue et la danseuse (avec les watts : effort.js, d'après ton allure habituelle et ton cœur ; sans : la pente et les relances), la fête au passage de la ligne (S.fete), le fantôme qui
   revient par-derrière (un coup d'œil) ou que tu doubles (un signe de la main). */
const _cl = (x, a, b) => Math.max(a, Math.min(b, x));
function coureurSuitTes(dt, S, e, v, pente) {
  const C = COUREUR, r = {danse: !!VELO.danse, effort: undefined, sprint: false, braquet: undefined, n: 0, fete: null, salut: null, regard: null};
  const vrai = JAMBES.actif && !ARRIVEE.photo;
  const acc = dt > 0 ? (v - (C.vPrec == null ? v : C.vPrec)) / dt : 0; C.vPrec = v; C.accL = (C.accL || 0) + (_cl(acc, -6, 6) - (C.accL || 0)) * _cl(dt * 2, 0, 1);
  r.n = BOITE.n;
    if (vrai && !BT.reel) r.braquet = BT.braquet;
    else { const dev = v * 60 / 85; let k = 1; for (let j = 2; j <= r.n; j++) if (Math.abs(DEVELOPPEMENTS[j - 1] - dev) < Math.abs(DEVELOPPEMENTS[k - 1] - dev)) k = j;
      if (k !== C.bqVise) { C.bqVise = k; C.bqT = 0; } C.bqT = (C.bqT || 0) + dt; if (C.bq == null || (C.bqT > .8 && e.roule)) C.bq = k; r.braquet = C.bq; }
  if (vrai && BT.wattsVus) {
    Object.assign(r, effortMaj(dt, BT.puissance || 0, e.roule && !e.libre, pente, coeurVu()));
  } else {
    if (!ARRIVEE.photo && coeurVu()) r.fatigue = effortMaj(dt, null, false, pente, coeurVu()).fatigue;
    r.effort = _cl(.45 + pente * 7 + C.accL * .2, 0, 1);
    C.sprintS = e.roule && !e.libre && v > 6 && pente < .04 && C.accL > (C.sprintS ? .5 : 1.1); r.sprint = C.sprintS; r.danse = r.danse || r.sprint;
  }
  if (C.feteVue === undefined) C.feteVue = S.fete || null;
  if (S.fete && S.fete !== C.feteVue) { C.feteVue = S.fete; if (e.roule) r.fete = S.fete.record ? "record" : "tour"; }
  const bot = PELOTON.proche, autre = AMI.route ? AMI : bot ? {vu: true, g: {position: bot.place}} : FANTOME_C, G = autre.g, t = (C.horloge = (C.horloge || 0) + dt);
  if (G && autre.vu && COUREUR.g) {
    const ry = COUREUR.g.rotation.y, dx = G.position.x - COUREUR.g.position.x, dz = G.position.z - COUREUR.g.position.z;
    const av = dx * Math.sin(ry) + dz * Math.cos(ry), lat = dx * Math.cos(ry) - dz * Math.sin(ry), prec = C.avQui === (bot || autre) ? C.avPrec : null; C.avPrec = av; C.avQui = bot || autre;
    if (prec != null && Math.abs(lat) < 5) {
      if (av > -15 && av < -2.5 && av > prec + .01 * dt && t > (C.regardApres || 0)) { r.regard = lat > 0 ? "g" : "d"; C.regardApres = t + 20; }
      if (prec > 0 && av <= 0 && e.roule && v > 2 && t > (C.salutApres || 0)) { r.salut = lat > 0 ? "g" : "d"; C.salutApres = t + 30; }
    }
  } else C.avPrec = null;
  return r;
}
/* l'ombre sous le vélo (Kiki, 01/01/2027, la 3e de trois) : une seule tache bleu nuit à plat, toujours la même ; fine sous les roues, large sous le corps, le bord fondu, plus foncée là où chaque pneu touche (à 50 cm du milieu, lui-même 8 cm devant). uF : la force des ombres du moment, elle pâlit dans la brume */
const TACHE_C = {m: null};
function tacheCoureur(g, support = TACHE_C) {
  if (OMBRE_ROUTE) return ombreAuSol(g, support);
  if (!support.m) {
    const mat = matiere({transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8,
      uniforms: {uF: {value: 1}}, vertexShader: "varying vec2 vP; void main() { vP = position.xz * vec2(.64, 2.); gl_Position = projectionMatrix * modelViewMatrix * vec4(position.x, position.y, position.z + .04, 1.); }",
      fragmentShader: LUMIERE + `uniform float uF; varying vec2 vP; void main() { float z = abs(vP.y), d = length(vec2(vP.x / mix(.31, .17, smoothstep(.05, .80, z)), max(z - .22, 0.) / .70)), c = length(vec2(vP.x / .085, (z - .5) / .27));
        float a = 1. - (1. - (.55 + .45 * uF) * .34 * (1. - smoothstep(.25, 1., d))) * (1. - (.75 + .25 * uF) * .42 * (1. - smoothstep(.15, 1., c))); if (a < .004) discard; gl_FragColor = vec4(etalonner(vec3(.08, .1, .16)), a); }`});
    support.m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), mat); support.m.frustumCulled = false; support.m.name = "tache-coureur"; scene.add(support.m);
  }
  const t = support.m;
  t.visible = g.visible && !AMBIANCE.A.lampe;   // la nuit, pas de soleil : personne n'a d'ombre sous son vélo (Kiki, 31/12)
  if (!t.visible) return;
  t.material.uniforms.uF.value = AMBIANCE.A.ombre === undefined ? 1 : AMBIANCE.A.ombre;
  t.position.set(g.position.x, g.position.y + .02, g.position.z); t.rotation.order = "YZX"; t.rotation.set(g.rotation.x, g.rotation.y, 0);
  t.scale.set(.64, 1, 2); t.updateMatrixWorld();
}
/* un cycliste neuf dessiné une fois dans une image de 4 × 4 points : tout part à la carte graphique d'avance, rien n'accroche en roulant */
function prechauffer(g) {
  const etat = [], cible = new THREE.WebGLRenderTarget(4, 4), enfants = scene.children;
  g.traverse(o => { etat.push([o, o.visible]); o.visible = true; });
  try { scene.children = [g]; g.updateMatrixWorld(true); renderer.setRenderTarget(cible); renderer.render(scene, camera); } catch (e) { console.warn(e); }
  finally { scene.children = enfants; renderer.setRenderTarget(null); cible.dispose(); for (const [o, v] of etat) o.visible = v; }
}
chargerCoureur();
