/* ============ le jeu : la vitesse vient des gestes de la machine ; le moteur dessine, le jeu compte ============ */
// Les chiffres sont vrais (distance, temps, allure, cadence : ceux de la machine) ; seul le décor triche : il défile plus ou moins
// vite selon le niveau, la pièce, la pente et la machine (piste.js : ALL ; allure.js : MACHINE.allure).
// Chaque geste fait avancer d'exactement M_COUP vrais mètres (× son amplitude au marcheur elliptique : montre.js) (l'élan s'épuise, mais sa somme vaut M_COUP) ; sa force ne change que l'éclaboussure.
const ELAN = BOUCLE ? (NIVEAU.elan === undefined ? 120 : NIVEAU.elan) : 0;   // sur un circuit, on part avant la ligne (mètres de décor) : le chrono démarre lancé
const S = {s: PARAMS.has("s") ? +PARAMS.get("s") : BOUCLE ? LONG - ELAN : 6, v: 0, vL: 0, vn: 0, vd: 0, t: 0, dist: 0, nb: 0, coupsT: [], auto: false, prochain: .6, elan: 0, fondu: 0, fige: PARAMS.has("fige"),
  tour: 0, tourT0: 0, tours: [], enAir: false, v1: 0, v2: 0,
  mode: null, lance: false, pause: false, debutMur: 0, t0: 0, pauseTot: 0, pauseDebut: 0};   // mode : null = le menu, "vraie" = une vraie séance (la montre), "essai" = sans montre
function demarrerChrono() { if (S.lance) return; S.lance = true; S.debutMur = Date.now(); S.t0 = performance.now(); S.pauseTot = 0; S.t = 0; majBoutons(); if (!BOUCLE) rivauxDepart(); }
function coup(force = .6, muet = false, fois = 1) {   // un geste de la machine ; muet : un geste rattrapé (il compte, sans éclaboussure) ; fois : ses mètres selon son amplitude (montre.js)
  if (!S.mode || S.pause) return;
  demarrerChrono();   // le chrono de la séance part au premier geste, comme sur l'écran du rameur
  S.v += M_COUP * fois / TAU; S.mG = (S.mG || 0) + M_COUP * fois; S.nb++; S.coupsT.push(S.t); if (S.coupsT.length > 8) S.coupsT.shift();
  // les gestes minute par minute (pauses retirées) : dans Poké Fit, une minute de rameur à 20 coups ou plus = une minute de sport (seances_rameur.minutes_sport)
  if (S.mode === "vraie") { S.cad = S.cad || []; const m = Math.floor(S.t / 60); while (S.cad.length <= m) S.cad.push(0); S.cad[m]++; }
  if (muet) return;
  S.elan = 1; S.coupT = T; sonCoup(force, M.liquide);
  if (M.liquide) { gerbe(S.s, force, M.d, M.y, GABARIT.hw); EAU_U.uCoups.value[S.nb % 4].set(S.s - .3, M.d, COMMUNS.uT.value); }
}
function vitesseCapteur(v) { S.v = v; S.capteur = true; if (S.mode === "vraie" && !BT.faux) S.capteurVu = true; }   // (16/11) le faux home trainer ne compte jamais   // capteurVu : un vrai capteur a fait avancer cette séance (elle peut être gardée)   // pour un capteur de vitesse continue (home trainer), plus tard : v en vrais m/s
const cadence = () => { if (BT.cadence !== null && performance.now() - BT.vu < 4000) return BT.cadence; const c = S.coupsT, n = c.length; if (MACHINE.monture === "cycliste" && MACHINE.physique && n < 2) return VELO.cadence || 0; if (n < 2 || S.t - c[n - 1] > 6) return 0; const k = Math.min(4, n - 1); return 60 / ((c[n - 1] - c[n - 1 - k]) / k); };   // (à vélo sans capteur de cadence : celle des pédales qu'on voit tourner)

/* les tours d'un circuit : le chrono part au premier passage de la ligne ; le meilleur tour, par machine de sport, est gardé sur le serveur
   (records.js) et sur cette machine : on prend le meilleur des deux */
const CLE_RECORD = "riviere_" + CLE_CIRCUIT + "_record";
let record = 0; try { record = +localStorage.getItem(CLE_RECORD) || 0; } catch (e) {}
if (tourServeur() && (!record || tourServeur().t < record)) record = tourServeur().t;
const chrono = s => Math.floor(s / 60) + ":" + String(Math.floor(s % 60)).padStart(2, "0") + "," + Math.floor(s * 10 % 10);
function annoncer(texte) {   // (12/12, Bulle lot 4b) entre deux images, sans mise en page forcée au milieu d'une image (?annonce_tot=1 : comme avant) ; l'écran se figeait 0,3-0,45 s à la première annonce sur le vélo
  const a = $("annonce"); if (PARAMS.get("annonce_tot") === "1" || typeof plusTard !== "function") { a.textContent = texte; a.classList.remove("vu"); void a.offsetWidth; a.classList.add("vu"); return; }
  plusTard(() => { a.textContent = texte; a.classList.remove("vu"); requestAnimationFrame(() => a.classList.add("vu")); });
}
/* (lot 4b) l'annonce chauffée pendant le menu : sa première peinture (grand texte détouré, ses lettres, son calque animé) se fait là, pas en course */
function chaufferAnnonce() { const a = $("annonce"); if (!a || PARAMS.get("chauffe") === "0") return; a.textContent = "SOMMET À 500 m · 1 km 2 km TOP CHRONO ! TOUR 0123456789 LE COL ÉÈÊ"; a.classList.add("chauffe");
  setTimeout(() => { a.classList.remove("chauffe"); if (!a.classList.contains("vu")) a.textContent = ""; }, 1500); }
function passerLaLigne() {
  if (S.tour === 0) { S.tour = 1; S.tourT0 = S.t; fantomeDepart(); rivauxDepart(); annoncer("TOP CHRONO !"); sonTinte([660, 880]); return; }
  const t = S.t - S.tourT0, vraie = S.mode === "vraie" && !PARAMS.has("s"), mieux = !record || t < record; S.tours.push(t); S.tour++; S.tourT0 = S.t;
  S.fete = {n: S.tour - 1, record: mieux && S.mode === "vraie"};   // (le dresseur du vélo 3D lève le bras : contenu/montures/dresseur.js)
  fantomeTour(t, mieux && vraie); filmEvenement({type: "tour", n: S.tour - 1, tl: t, record: mieux && S.mode === "vraie"});
  if (mieux && vraie) { record = t; try { localStorage.setItem(CLE_RECORD, String(t)); } catch (e) {} }
  annoncer("TOUR " + (S.tour - 1) + " · " + chrono(t) + (mieux && S.mode === "vraie" ? " · RECORD !" : ""));
  sonTinte(mieux && S.mode === "vraie" ? [660, 880, 1320] : [660, 880]);
}

/* (12/12, Bulle lot 4) le HUD n'écrit un chiffre que s'il a changé : récrire le même texte refait quand même le style, la mise en page, la
   peinture et le tramage du bloc (mesuré sur le vélo : ~3 % des quatre cœurs pour un HUD figé) ; et sur l'écran léger, 4 fois par seconde */
function texte(id, v) { const e = $(id), s = String(v); if (e.textContent !== s) e.textContent = s; }
function hud() {
  texte("vTemps", fmt(S.t)); texte("vCad", Math.round(cadence())); { const c = cadence(), e = $("vCad").style, coul = JAMBES.actif && c > 5 ? (c >= 60 && c <= 90 ? "#78E890" : c < 50 ? "#F8A048" : "") : ""; if ($("vCad").dataset.c !== coul) { $("vCad").dataset.c = coul; e.color = coul; } }   // (30/11) à vélo : la cadence en vert entre 60 et 90 (Kiki pédale à 60-70), orange sous 50
  texte("vVit", MACHINE.affiche === "kmh" ? (S.vL * 3.6).toFixed(1) : S.vL > .6 ? fmt(500 / S.vL) : "-:--");
  texte("vDist", Math.round(S.dist)); if (MACHINE.pas) texte("vPas", S.nb * MACHINE.pas); texte("vCoeur", MONTRE.h && performance.now() - MONTRE.vu < 15000 ? MONTRE.h : "--"); majCarte();
  const titre = pieceEn(S.s).titre; if ($("vLieu").textContent !== titre) $("vLieu").textContent = titre;
  const watts = BT.appareil && BT.puissance !== null && performance.now() - BT.vu < 4000 ? BT.puissance : MACHINE.physique && S.auto && S.mode === "essai" ? 150 : null;
  { const hw = $("hWatts"), cache = watts === null; if (hw.hidden !== cache) hw.hidden = cache; if (!cache) texte("vWatts", Math.round(watts)); }
  if (PAYSAGES.simulation && S.auto) texte("vWatts",PAYSAGES.watts); // @paysages-pc
  majVitesses();
  texte("vSeg", texteSegment() || classement()); majProfil();
  if (!BOUCLE) { const n = S.tours.length; texte("vTour", "Parcours " + (n + 1) + "  " + chrono(Math.max(0, S.t - S.tourT0))); texte("vTours", (n ? "Dernier " + chrono(S.tours[n - 1]) : "") + (record ? (n ? " · " : "") + "Record " + chrono(record) : "")); }
  if (BOUCLE) {
    const n = S.tours.length;
    texte("vTour", S.tour ? "Tour " + S.tour + "  " + chrono(S.t - S.tourT0) : "Élan · " + Math.max(0, Math.round((TOUR_VRAI - vrai(S.s)) / MACHINE.allure)) + " m");
    texte("vTours", (n ? "Dernier " + chrono(S.tours[n - 1]) : "") + (record ? (n ? " · " : "") + "Record " + chrono(record) : ""));
  }
}

/* ---- la qualité qui s'adapte : si la machine peine, une image un peu moins fine puis une vue un peu moins longue, tour à tour.
   Si baisser ne change rien (l'écran est bridé, par exemple en économie d'énergie), on remet et on n'insiste pas ; quand tout va bien, on remonte. ---- */
const IMAGES_MAX = +PARAMS.get("ips") || (PARAMS.has("eco") || LEGER ? 30 : 60);   // jamais plus (un téléphone à 120 images/s chaufferait pour rien) ; ?eco=1 ou l'écran léger (depart.js) : 30 ; ?ips=60 : sans la limite de l'écran léger (pour mesurer)
const QUALITE = {crans: [], bas: 0, haut: 0, essai: null, gel: 0, bloque: 0, vains: {}};   // vains : les effets qu'il n'a servi à rien de couper (on ne réessaie pas)
function porter(b1) { VISION.b1 = b1; camera.far = b1 + 20; camera.updateProjectionMatrix(); POST.mat.uniforms.uF.value = camera.far; }   // voir moins loin (la brume se rapproche d'autant) : moins de décor à dessiner
if (LEGER) {porter(260);if (typeof col20Actif==="function" && col20Actif()) {camera.far=455;camera.updateProjectionMatrix();POST.mat.uniforms.uF.value=455;}}
   // l'écran léger : la brume plus près dès le départ (+4 images/s sur le vélo) ; la qualité peut encore baisser jusqu'à 220
function cran(nom, sens) { if (nom === "ombres") couperOmbres(sens > 0); else if (nom === "foret") { for (const m of MONDE.foret) m.visible = sens < 0; OMBRES.cle = ""; } else if (nom === "finesse") { FINESSE.cran += sens; tailleEcran(); } else porter(VISION.b1 * (sens > 0 ? .82 : 1 / .82)); }
function regler(ips) {   // une fois par seconde
  const q = QUALITE;
  if (BANC || PARAMS.has("h") || VUE.mode !== "jeu" || document.visibilityState !== "visible" || T < 4) { q.bas = q.haut = 0; return; }
  if (q.essai) {
    if (--q.essai.attente > 0) return;
    const e = q.essai; q.essai = null;
    if (e.sens > 0) { if (ips < (LEGER ? Math.min(e.avant * 1.12, IMAGES_MAX * .93) : e.avant * 1.12)) {   // (2/12) l'écran léger, bridé à 30 : une baisse déclenchée à 26 qui ramène à 28-29 a réussi (avant, il fallait 30 pile et elle était défaite)
      cran(e.nom, -1); q.crans.pop(); if (e.nom === "ombres" || e.nom === "foret") { q.vains[e.nom] = 1; q.gel = 3; } else q.gel = 90; } }                // baisser n'a rien changé : on remet, et on n'essaie plus pendant 90 s
    else if (ips < IMAGES_MAX * .87) { cran(e.nom, 1); q.crans.push(e.nom); q.bloque = 180; }                    // remonter était trop : on redescend
    return;
  }
  if (q.gel > 0) q.gel--; if (q.bloque > 0) q.bloque--;
  q.bas = ips < IMAGES_MAX * (LEGER ? .88 : .75) && ips > 8 ? q.bas + 1 : 0; q.haut = ips >= IMAGES_MAX * .95 ? q.haut + 1 : 0;   // (1/12, étape 4 du vélo) l'écran léger vise 30 qui tiennent : sous 26,4 pendant 3 secondes, la finesse baisse (l'écran qui chauffe bride sa carte graphique)
  const effets = (OMBRES.cible ? ["ombres"] : []).concat((MONDE.foret || []).length ? ["foret"] : []), manque = effets.find(k => !q.crans.includes(k) && !q.vains[k]), autres = q.crans.filter(k => k !== "ombres" && k !== "foret").length;   // d'abord les effets (étape 9 du plan) : les ombres, puis la forêt en masse
  if (q.bas >= (LEGER ? 3 : 2) && !q.gel && (manque || autres < 6)) {
    let nom = manque || (autres % 2 ? "vue" : "finesse");
    if (!manque) { if (nom === "vue" && VISION.b1 <= 220) nom = "finesse"; if (nom === "finesse" && HAUT <= 380) nom = VISION.b1 > 220 ? "vue" : null; }
    if (typeof CUIT !== "undefined" && CUIT.actif && !manque) nom = q.crans.includes("finesse") ? null : "finesse";   /* (12/12, Bulle lot 4) la lumière cuite : seulement la finesse de secours, un cran ; jamais la brume plus près (le dessin changerait) */
    q.bas = 0; if (!nom) return;
    cran(nom, 1); q.crans.push(nom); q.essai = {nom, sens: 1, avant: ips, attente: 3};
  } else if (q.haut >= 20 && q.crans.length && !q.bloque) { const nom = q.crans.pop(); cran(nom, -1); q.essai = {nom, sens: -1, attente: 3}; q.haut = 0; }
}

/* (12/12, Bulle lot 4, mesuré sur le vélo) une image dont le HUD change arrive en retard à l'écran : Chrome doit d'abord mettre en page et retramer
   le texte, l'image 3D attend et rate son rendez-vous (montrée une trame trop tard, la suivante une trame trop tôt : une petite saccade ; à 10
   mises à jour par seconde, 40 % des images à contretemps). Dans Bulle (?hud_entre=0 pour comparer ; ailleurs ?hud_entre=1) : le HUD est écrit entre deux images, au battement de l'écran où le jeu
   ne dessine pas (à 30 images/s sur un écran à 58 Hz, une trame sur deux) ; l'image 3D n'a plus rien à attendre. */
const HUD_ENTRE = MONDE_BD ? PARAMS.get("hud_entre") !== "0" : PARAMS.get("hud_entre") === "1", ENTRE = {file: [], t: -1e9};
function plusTard(f) { if (HUD_ENTRE) ENTRE.file.push(f); else f(); }
const HUD_GROUPER = PARAMS.get("hud_grouper") !== "0";   /* le reste (altitude, images/s) s'écrit avec le HUD : une seule mise en page de plus par tour de HUD ; ?hud_grouper=0 : à chaque trame libre */
function entreDeux(now) {
  ENTRE.t = now;
  const vider = () => { for (const f of ENTRE.file.splice(0)) f(); };
  if (FILM.actif || !S.mode) return vider();
  if (now - hudT > HUD_MS) { hudT = now; hud(); vider(); }
  else if (!HUD_GROUPER) vider();
}
const RENDU_TOT = (MONDE_BD ? PARAMS.get("rendu_tot") !== "0" : PARAMS.get("rendu_tot") === "1") ? {pret: false, fait: false} : null;   /* (Bulle lot 4) le dessin au début du tour de boucle : dans Bulle (?rendu_tot=0 pour comparer ; ailleurs ?rendu_tot=1) */
const HUD_MS = +PARAMS.get("hud_ms") || (MONDE_BD ? 240 : 95);   /* (12/12, Bulle lot 4) le HUD de Bulle 4 fois par seconde (avant 10) ; ?hud_ms=95 : comme avant */
let T = 0, dernier = performance.now(), hudT = 0; const FPS = {n: 0, t: 0, v: 0, pire: 0};   // hudT : l'écran léger récrit le HUD 10 fois par seconde (sur le vélo, ~4 ms par image de gagnées, plus la mise en page)
// Intervalles entre images de jeu pendant la première minute active du vélo.
function mesurerImagesDepart(now) {
  const m = CHANTIER.imagesDepart;
  if (!m || m.ms >= 60000) return;
  if (!S.mode || S.pause || MENU.ouvert || FILM.actif || document.hidden) { m.precedente = null; return; }
  if (m.precedente !== null) {
    const dt = now - m.precedente;
    m.ms += dt; m.n++; m.max = Math.max(m.max, dt);
    if (dt > 50) m.lentes++;
  }
  m.precedente = now;
}
document.addEventListener("visibilitychange", () => {
  if (CHANTIER.imagesDepart) CHANTIER.imagesDepart.precedente = null;
});
function boucle(now) {
  requestAnimationFrame(boucle); if (DIAG) diagRaf();   /* (12/12, Bulle, lot 4) le banc du coût fixe : jeu/diag.js, ?diag=1 */
  if (MENU.ouvert && !FILM.actif && !(BANC && !BANC.fini)) { mesurerImagesDepart(now); dernier = now; if (RENDU_TOT) RENDU_TOT.pret = false; return; }   // (17/11) le menu cache tout : rien à dessiner derrière
  if (veilleMaj(now)) { dernier = now; if (RENDU_TOT) RENDU_TOT.pret = false; return; }   // (7/12) en veille : plus rien à dessiner ni à calculer
  if (now - dernier < 1000 / (DIAG && DIAG.ips || IMAGES_MAX) - 1.2) { if (HUD_ENTRE) entreDeux(now); return; }   // pas plus de 60 images par seconde ; (Bulle lot 4) le HUD entre deux images
  const debutImage = performance.now(); if (DIAG) diagDebut();
  /* (12/12, Bulle lot 4) le dessin d'abord : l'image de l'état calculé au tour d'avant part tout de suite à la carte graphique, la logique du
     tour suivant se calcule pendant qu'elle dessine ; l'image est prête ~5 ms plus tôt et attrape son rendez-vous avec l'écran (sur le vélo,
     les images prêtes de justesse étaient montrées une trame trop tard puis la suivante une trame trop tôt : une petite saccade) */
  if (RENDU_TOT && RENDU_TOT.pret && !FILM.actif) { dessiner(); RENDU_TOT.fait = true; if (DIAG) diagPart("dessin"); }
  const ecoule = (now - dernier) / 1000, vraiDt = clamp(ecoule, 0, 1), dt = Math.min(vraiDt, .05); S.ecoule = vraiDt; dernier = now; if (!S.fige) T += dt; COMMUNS.uT.value = T;   // ?fige=1 fige aussi le temps des animations (les captures de référence en ont besoin)
  //   // le temps, la cadence et la distance suivent la vraie horloge, même si la machine rame (les animations, elles, sont bornées)
  if (PAYSAGES.actif && !PAYSAGES.api?.complet()) S.vd = 0; else // @paysages-pc
  if (DIAG && DIAG.course && S.mode) diagAvance(vraiDt);
  else if (BANC && !BANC.fini) bancAvance(vraiDt);
  else if (FILM.actif) filmAvance(vraiDt);   // le résumé de la séance (film.js) : ton trajet rejoué
  else if (!S.fige && S.mode && !S.pause) {
    if (S.lance || S.mode === "essai") S.t = (now - S.t0 - S.pauseTot) / 1000;   // le temps = la vraie horloge depuis le premier geste, moins les pauses
    if (S.auto && !MACHINE.physique && S.t >= S.prochain) { coup(.5 + Math.random() * .35); S.prochain = S.t + 60 / (MACHINE.cadence * (1 + .12 * Math.sin(S.t * .05))); }
    capteursMaj(vraiDt);   // un capteur de vitesse ou de puissance (home trainer) : c'est lui qui donne S.v
    if (JAMBES.actif) {
      // La vitesse de la roue intègre déjà l'inertie, y compris en roue libre.
      S.v1 = S.v2 = S.v;
    } else {
      const f = 1 - Math.exp(-vraiDt / LISSE);
      if (!S.capteur) S.v *= Math.exp(-vraiDt / TAU);
      S.v1 += (S.v - S.v1) * f; S.v2 += (S.v1 - S.v2) * f;
    }
    const pas = S.v2 * vraiDt, A = VISUEL ? allureVue(idx(S.s), S.v2) : (MACHINE.physique ? PISTE.ALL0 : PISTE.ALL)[idx(S.s)] * MACHINE.allure; S.s += pas * A; S.dist += pas; S.vd = S.v2 * A;   // une machine qui ressent la pente pour de vrai : le décor ne triche plus avec elle
    parcoursMaj(); if (S.lance) filmNoter();
  } else S.vd = 0;
  const da = FILM.actif ? dt * FILM.rate : dt; if (FILM.actif) { T += da - dt; COMMUNS.uT.value = T; }   // le ralenti du film : les animations aussi
  S.croisiere = (MACHINE.physique ? 7.5 : MACHINE.cadence * M_COUP / 60) * MACHINE.allure * ALLURE;   // pour le zoom de la caméra : la vitesse du décor à l'allure habituelle
  S.elan = Math.max(0, S.elan - dt * 2.5); S.vL = JAMBES.actif && S.mode && !S.pause && !FILM.actif && !(BANC && !BANC.fini) ? S.v2 : lerp(S.vL, S.v2, clamp(dt / 1.2, 0, 1)); S.vn = clamp((S.vL - MACHINE.v0) / (MACHINE.v1 - MACHINE.v0), 0, 1.2);
  S.phi = S.coupT === undefined || !S.mode ? 9 : (T - S.coupT) / clamp(60 / (cadence() || MACHINE.cadence || 24), 1.2, 4);   // où on en est du geste : 0 = il vient de partir, 1 = le suivant est attendu (monture.js : la nage suit tes coups)
  if (BOUCLE) { if (S.s >= LONG) { S.s -= LONG; if (!BANC) passerLaLigne(); } }
  else {
    if (S.s > LONG - 14 && !S.fondu && !FILM.actif) { S.fondu = .01; arrivee(); }   // au bout d'un parcours ouvert : son temps, un fondu au blanc, et on repart du début
    if (S.fondu) { S.fondu += dt * 1.4; if (S.fondu >= 1 && S.s > LONG / 2) { S.s = 6; M.y = null; CAM.y = null; } if (S.fondu >= 2) S.fondu = 0; $("voile").style.opacity = S.fondu ? (S.fondu < 1 ? S.fondu : 2 - S.fondu) : 0; }
  }
  const tunnel = dansTunnel(S.s);
  animerMonture(T, da, S); vitesseMaj(da); cadrer(da, S, T); if (FILM.actif) filmCadrer(); tronconsMaj(); ambianceMaj(da, S.s); lumieresProches(); animerPublic(T, S, da); animerFaune(T, S, da);
  if (PAYSAGES.actif) PAYSAGES.api?.suivre(S.s, camera); // @paysages-pc
  if (!FILM.actif) { effortMaj(vraiDt); fourchesMaj(); animerFantome(T); animerRivaux(T, vraiDt); }
  rencontresMaj(T, da); animerGouttes(da); animerDecor(T); animerLointain(T); raretesMaj(da, S);   // (17/11) un avion, une montgolfière… très rarement (raretes.js)
  sonMaj(S.s, !!tunnel);
  effetsMaj(T, AMB.m, AMB.nuit); if (SOL_EN_ATTENTE.length && CHANTIER.clic == null) avancerSol(camera.position.x, camera.position.z); if (DIAG) diagPart("logique"); if (!(RENDU_TOT && RENDU_TOT.fait)) dessiner(); if (RENDU_TOT) { RENDU_TOT.pret = true; RENDU_TOT.fait = false; } if (DIAG) diagPart("dessin");
  if (CHANTIER.clic != null && S.mode && !MENU.ouvert && !S.pause && !FILM.actif) {
    CHANTIER.jouableMs = Math.round(performance.now() - CHANTIER.clic);
    performance.mark("pathetico-jouable");
    CHANTIER.clic = null;
    CHANTIER.imagesDepart = {ms: 0, n: 0, lentes: 0, max: 0, precedente: null};
  }
  mesurerImagesDepart(performance.now()); if (typeof mesurerTour === "function") mesurerTour(debutImage);
  const entreRecent = HUD_ENTRE && S.mode && now - ENTRE.t < 80;   // (Bulle lot 4) ?hud_entre=1 : une trame libre vient de passer, le HUD s'y écrit ; sinon (écran à 30 Hz, machine qui peine) ici, comme avant
  if (!FILM.actif && (!LEGER || now - hudT > HUD_MS) && !entreRecent) { hudT = now; hud(); }
  if (HUD_ENTRE && !entreRecent && ENTRE.file.length) for (const f of ENTRE.file.splice(0)) f();
  if (DIAG) { diagPart("hud"); diagFin(now, ecoule); }
  if (BANC && !BANC.fini) bancImage(ecoule);
  FPS.n++; FPS.t += vraiDt; if (ecoule < .5) FPS.pire = Math.max(FPS.pire, ecoule * 1000);   // (la page cachée puis revenue ne compte pas comme un à-coup)
  if (FPS.t >= 1) {
    FPS.v = Math.round(FPS.n / FPS.t); const pire = Math.round(FPS.pire); FPS.n = 0; FPS.t = 0; FPS.pire = 0; regler(FPS.v);
    const [w, h] = tailleImage(); if (w !== NET.w || h !== NET.h) tailleEcran();
    /* (18/11, Kiki) les images par seconde toujours à l'écran en jeu, pour voir si les 60 tiennent : vert = 58 et plus sans à-coup,
       orange = un peu en dessous ou une image qui a traîné (plus de 25 ms), rouge = sous 45 ; « pire » = l'image la plus lente de la seconde */
    const ips = FPS.v; plusTard(() => { const v = $("vFps"), cible = IMAGES_MAX; majIpsEcran();
    v.className = "hud " + (ips >= cible - 2 && pire <= 25 ? "ok" : ips >= cible * .75 ? "moyen" : "mal");
    v.innerHTML = ips + " <small>i/s · pire " + pire + " ms</small>" + (PARAMS.has("perf") ? "<small><br>" + NET.w + " × " + HAUT + (NET.k > 1 ? " · héros ×" + NET.k : "") + " · " + renderer.info.render.triangles + " triangles · " + renderer.info.render.calls + " objets</small>" : ""); });
  }
}

/* (7/12, Kiki : « afficher les FPS, qu'on se rende compte ») les images par seconde : affichées par défaut, ⚙ Réglages → « Les images par seconde » pour les cacher */
const IPS_ECRAN = {voir: lireReglage("riviere_ips_ecran", ACCUEIL_BULLE ? 0 : 1) !== 0};
function majIpsEcran() { const v = $("vFps"); if (v) v.style.display = IPS_ECRAN.voir || PARAMS.has("perf") ? "" : "none"; }
if (SANS_POKEMON && $("credit")) $("credit").style.display = "none";
/* (7/12, plan Pathetico) la veille : 5 minutes sans pédaler ni toucher l'écran, et le jeu arrête de dessiner (une séance laissée ouverte chauffait
   l'écran du vélo pendant des heures, et sa carte graphique ralentit dès 55 °C). Une séance en cours se met en pause. Un coup de pédale (câble ou
   Bluetooth), un toucher ou une touche le réveillent. ?veille=2 : au bout de 2 minutes ; ?veille=0 : jamais. */
const REPOS = {t: performance.now(), on: false, pause: false, ms: (PARAMS.has("veille") ? +PARAMS.get("veille") : 5) * 60000};
function pedaleEnCe() { return (typeof CABLE !== "undefined" && CABLE.nTrames > 0 && performance.now() - CABLE.tTour < 3000) || (typeof BT !== "undefined" && BT.cadence > 0) || S.v > .3 || !!S.auto; }
function sortirVeille() { REPOS.t = performance.now(); if (!REPOS.on) return; REPOS.on = false; const e = $("veille"); if (e) e.style.display = "none"; if (REPOS.pause && S.pause) reprendre(); REPOS.pause = false; eveiller(); }
function veilleMaj(now) {
  if (!REPOS.ms || FILM.actif || (BANC && !BANC.fini) || pedaleEnCe()) { sortirVeille(); return false; }
  if (!REPOS.on && now - REPOS.t > REPOS.ms) {
    REPOS.on = true; if (S.mode && S.lance && !S.pause) { mettrePause(); REPOS.pause = true; } try { if (VEILLE.verrou) VEILLE.verrou.release(); } catch (e) {}   // l'écran peut s'éteindre
    let e = $("veille"); if (!e) { e = document.createElement("div"); e.id = "veille"; e.style.cssText = "position:fixed;inset:0;z-index:9000;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:.6em;background:rgba(14,20,40,.92);color:#F8F4E8;font:inherit;font-size:clamp(18px,3vw,30px);text-align:center";
      e.innerHTML = "<b>En veille</b><span style='font-size:.6em;opacity:.8'>Pédale ou touche l'écran pour reprendre</span>"; document.body.appendChild(e); }
    e.style.display = "flex";
  }
  return REPOS.on;
}
for (const ev of ["pointerdown", "keydown", "wheel"]) addEventListener(ev, sortirVeille, {passive: true, capture: true});   // (7/12) sans Pokémon, plus rien à créditer
/* les commandes : toucher l'écran ou la barre d'espace = un geste (en essai seulement) ; « Auto » avance tout seul */
function majAuto() { $("bAuto").classList.toggle("on", S.auto); }
$("bAuto").addEventListener("pointerdown", e => { e.stopPropagation(); S.auto = !S.auto; S.prochain = S.t + .3; majAuto(); });
function majSon() { $("bSon").classList.toggle("off", !SON.actif); $("bSon").textContent = SON.actif ? "Son" : "Son coupé"; }
$("bSon").addEventListener("pointerdown", e => { e.stopPropagation(); sonBasculer(); majSon(); });
/* le plein écran (Kiki, 12/11) : demandé tout seul au premier toucher (un navigateur ne l'accorde qu'après un geste) ; le petit bouton sous « Son »
   en sort ou y revient. Dans l'appli, c'est la page de l'appli qui passe en plein écran (le jeu la recouvre déjà) ; si tu en sors (bouton, Échap),
   il ne revient plus tout seul pendant cette visite. */
const PLEIN = {doc: (() => { try { return window.parent !== window && window.parent.document.documentElement ? window.parent.document : document; } catch (e) { return document; } })(), non: false, voulu: false};
try { PLEIN.non = sessionStorage.getItem("riviere_plein_non") === "1"; } catch (e) {}
const enPlein = () => !!(PLEIN.doc.fullscreenElement || PLEIN.doc.webkitFullscreenElement);
function pleinEcran(oui) {
  const d = PLEIN.doc, el = d.documentElement;
  try {
    if (oui && !enPlein()) { const f = el.requestFullscreen || el.webkitRequestFullscreen; if (f) { PLEIN.voulu = true; const r = f.call(el, {navigationUI: "hide"}); if (r && r.catch) r.catch(() => {}); } }
    else if (!oui && enPlein()) { const f = d.exitFullscreen || d.webkitExitFullscreen; if (f) f.call(d); }
  } catch (e) {}
}
function majPlein() { $("bPlein").textContent = enPlein() ? "✕ Plein écran" : "⛶ Plein écran"; $("bPlein").hidden = !(PLEIN.doc.fullscreenEnabled || PLEIN.doc.webkitFullscreenEnabled); }
function pasEnPlein(oui) { PLEIN.non = oui; try { sessionStorage.setItem("riviere_plein_non", oui ? "1" : "0"); } catch (e) {} }
// (1/12, sur l'écran du vélo) jamais sur un bouton qui relie un appareil Bluetooth : Chrome ne permet qu'une demande par toucher, le plein écran
// la prenait et « Relier » échouait au premier toucher (« Must be handling a user gesture »)
for (const ev of ["pointerup", "click"]) addEventListener(ev, e => { if (!PLEIN.non && !enPlein() && !(e.target.closest && e.target.closest("#bPlein, .b-plein, #mBT, #vtRelier, #vtTous"))) pleinEcran(true); }, true);
for (const ev of ["fullscreenchange", "webkitfullscreenchange"]) PLEIN.doc.addEventListener(ev, () => { if (!enPlein() && PLEIN.voulu) pasEnPlein(true); majPlein(); });
$("bPlein").addEventListener("pointerdown", e => e.stopPropagation());
$("bPlein").addEventListener("click", e => { e.stopPropagation(); const oui = !enPlein(); pasEnPlein(!oui); pleinEcran(oui); });
majPlein();
/* l'écran ne s'éteint pas pendant la séance : on le redemande à chaque retour sur la page (la demande se perd dès qu'on la quitte) */
const VEILLE = {verrou: null};
async function eveiller() {
  if (VEILLE.verrou && !VEILLE.verrou.released) return;
  for (const nav of [navigator, (() => { try { return window.parent !== window ? window.parent.navigator : null; } catch (e) { return null; } })()]) {
    try { if (nav && nav.wakeLock) { VEILLE.verrou = await nav.wakeLock.request("screen"); return; } } catch (e) {}
  }
}
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && S.mode) eveiller(); });
const essai = () => S.mode === "essai";   // toucher l'écran n'avance qu'en essai : pendant une vraie séance, seule la montre fait avancer
addEventListener("pointerdown", e => { eveiller(); sonDemarrer(); if (!essai() || S.pause || e.target.closest("button, .panneau")) return; S.auto = false; majAuto(); coup(.7); });
addEventListener("keydown", e => { if (!essai() || S.pause || e.target.closest("input")) return; if (e.code === "Space") { e.preventDefault(); S.auto = false; majAuto(); coup(.7); } else if (e.key === "a") { S.auto = !S.auto; majAuto(); } });
window.__aller = s => { S.s = s; S.fondu = 0; M.y = null; CAM.y = null; return s; };
window.__vue = m => {
  VUE.mode = m; const loin = m === "haut"; VISION.b0 = loin ? 9000 : B0; VISION.b1 = loin ? 19000 : B1;
  camera.far = loin ? 6000 : 420; camera.fov = 52; camera.updateProjectionMatrix(); POST.mat.uniforms.uF.value = camera.far; CIEL.m.visible = !loin;
};
window.__piste = () => PISTE.pieces.map(p => [p.titre, Math.round(p.long0 || p.long), p.s1 - p.s0, +(+p.virage).toFixed(1), +(+p.monte || 0).toFixed(1)]);   // les pièces : longueur demandée, longueur réelle, virage, montée
window.__verif = verifier;
window.__image = () => { animerMonture(T, 0, S); vitesseMaj(0); cadrer(0, S, T); tronconsMaj(true); ambianceMaj(0, S.s); lumieresProches(); animerPublic(T, S, 0); animerFaune(T, S, 0); effetsMaj(T, AMB.m, AMB.nuit); dessiner(); hud(); return Math.round(S.s); };   // redessiner tout de suite (pour une capture)

/* ============ le départ : on construit le monde depuis les fichiers, puis on lance ============ */
// (17/11, Kiki : « on s'en fout de voir le circuit derrière le menu, ça fait un chargement inutile ») : le menu s'ouvre TOUT DE SUITE, sur un fond
// tout simple, sans le monde ; le circuit choisi se construit derrière, invisible, par petites étapes (le menu reste vivant entre deux), et le
// bouton « Commencer » se remplit au fur et à mesure (CHANTIER.part, de 0 à 1). Toucher « Commencer » avant la fin : ça part dès que c'est prêt.
// Les vues de contrôle (?s=, ?fige, ?vue=, ?banc=1) attendent le monde derrière l'écran de chargement, comme avant.
const CHANTIER = {pret: false, part: 0, ensuite: [], suivis: [], depart: null, ms: 0, etapes: [], vise: null};   // etapes : [nom, ms] de chaque étape ; vise : l'étape en cours {a, b, t, ms, id} (menu.js : la barre glisse vers b)
window.__chantier = CHANTIER;
function quandMonde(f) { if (CHANTIER.pret) return f(); CHANTIER.ensuite.push(f); }   // ce qui touche au monde (changer de Pokémon, d'adversaires…) attend qu'il soit là
const pause0 = () => new Promise(r => { CHANTIER.bloc = Math.max(CHANTIER.bloc || 0, performance.now() - (CHANTIER.repris || performance.now())); let fait = false; const ok = () => { if (!fait) { fait = true; CHANTIER.repris = performance.now(); r(); } }; requestAnimationFrame(() => setTimeout(ok, 0)); setTimeout(ok, 80); });   // laisser l'écran se redessiner (la barre avance)
/* (1/12, Kiki : « une barre qui avance de manière régulière, qui ne se bloque pas, même si ça prend entre 30 s et 1 min ») la part de chaque étape
   = le temps qu'elle a pris au dernier chargement de la même sorte de circuit sur cet appareil (riviere_chantier_<sorte>), sinon ce qui a été
   mesuré sur l'écran du vélo (le PC : trois fois plus vite). Pendant une étape, la barre glisse seule vers sa fin (menu.js : une transition que le
   navigateur anime même quand le calcul ne rend pas la main) ; à chaque pause, le pourcentage suit le temps écoulé. */
const CHANTIER_ATTENDU = {   // secondes sur l'écran du vélo (1/12)
  zone: {terrain: 12, rives: .2, plan: 26, decor: 8, divers: .3, sprites: .5, faune: .2, immobile: 1.5, envoi: 6, fin: .6},
  autre: {terrain: 7, rives: .5, plan: .1, decor: 1.5, divers: .4, sprites: .5, faune: .2, immobile: .8, envoi: 3, fin: .6},
  troncons: {troncons: 3, divers: .4, sprites: .5, faune: .2, immobile: .3, envoi: 3, fin: .6}};
async function batirMonde() {
  if (!PAYSAGES.actif) // @paysages-pc
  prechargerSolLivre();
  const sorte = TRONCONS ? "troncons" : typeof PLAN !== "undefined" && PLAN && PLAN.zone ? "zone" : "autre", cle = "riviere_chantier_" + sorte + (LEGER ? "_leger" : "");
  const noms = Object.keys(CHANTIER_ATTENDU[sorte]).filter(n => n !== "envoi" || LEGER), lu = lireReglage(cle, null), dur = {}, mes = {};
  for (const n of noms) dur[n] = Math.max(60, lu && typeof lu[n] === "number" ? lu[n] : CHANTIER_ATTENDU[sorte][n] * 1000 / (LEGER ? 1 : 3));
  const total = noms.reduce((t, n) => t + dur[n], 0); let fait = 0;
  const signaler = p => { CHANTIER.part = Math.max(CHANTIER.part, Math.min(1, p)); for (const s of CHANTIER.suivis) s(CHANTIER.part); };
  const avance = u => u < .9 ? u : .9 + .1 * (1 - Math.exp((.9 - u) / .3));   // au rythme du temps jusqu'à 90 % de l'étape, puis de plus en plus doucement, sans jamais s'arrêter ni la dépasser
  const cede = async () => { const v = CHANTIER.vise; if (v) signaler(v.a + (v.b - v.a) * avance((performance.now() - v.t) / v.ms)); await pause0(); };   // pendant une longue étape : la part suit le temps écoulé
  const t0 = performance.now(), etape = async (f, nom) => {
    const a = fait / total, b = (fait + dur[nom]) / total, t = performance.now(); CHANTIER.vise = {a, b, t, ms: dur[nom], id: (CHANTIER.vise ? CHANTIER.vise.id : 0) + 1}; signaler(a);
    await f(); const ms = Math.round(performance.now() - t); mes[nom] = lu && typeof lu[nom] === "number" ? Math.round((lu[nom] + ms) / 2) : ms; CHANTIER.etapes.push([nom, ms]); fait += dur[nom]; signaler(b); await pause0(); };   // (mes : la moyenne avec la fois d'avant ; l'envoi à la carte graphique varie du simple au triple)
  if (PAYSAGES.actif) await etape(() => PAYSAGES.init(scene), "terrain"); else { // @paysages-pc
  if (TRONCONS) await etape(tronconsDemarrer, "troncons");   // (16/11, lot 3) une longue route : seulement ce qui entoure le départ, le reste au fil de la route (moteur/troncons.js)
  else { await etape(() => construireTerrain(cede), "terrain"); await etape(construireRives, "rives"); await etape(() => { const t = performance.now(); construirePiste(); minuter("piste", t); return construirePlan(cede); }, "plan"); await etape(() => construireDecor(cede), "decor"); }
  await etape(() => { construireMassif(); construirePonts(); construireTunnels(); construireLointain(); construireAmbiance(); }, "divers");
  await etape(construireSprites, "sprites"); await etape(() => { construireFaune(); construireRencontres(); construireFourches(); construireOmbres(); }, "faune");
  await etape(async () => { await mondeImmobile(cede); if (typeof souderSol === "function") souderSol(); }, "immobile");   // (1/12) les sommets partagés et les places figées : le même monde, moins de travail à chaque image (moteur/immobile.js)
  } // @paysages-pc
  if (LEGER) await etape(async () => { herosAPart(); await toutEnvoyer(cede); }, "envoi");   // (1/12) l'écran léger : formes, images et shaders envoyés à la carte graphique au chargement, par paquets (rendu.js)
  await etape(async () => { const v = verifier(); if (!v.ok) console.warn("Niveau à revoir :\n" + v.erreurs.join("\n")); $("hTour").hidden = false; construireProfil();
    const images = preparerRivaux();
    if (MACHINE_NOM === "velo" && !BANC && VUE.mode === "jeu" && !PARAMS.has("s") && !PARAMS.has("fige")) images.catch(console.warn);
    else await images; }, "fin");   // (la barre ne reste plus à 100 % pendant ces dernières choses)
  ecrireReglage(cle, mes); CHANTIER.detail = CHRONO;
  window.__pret = CHANTIER.ms = Math.round(performance.now() - t0); if (VUE.mode !== "jeu") window.__vue(VUE.mode); $("lVit").textContent = MACHINE.affiche === "kmh" ? "VITESSE" : "ALLURE"; $("uVit").textContent = MACHINE.affiche === "kmh" ? "km/h" : "/500 m";
  if (typeof col20Actif==="function" && col20Actif()) await planterCol20();
  majAuto(); majSon(); requestAnimationFrame(boucle);
  if (typeof tilleuls19 === "function" && tilleuls19()) CHRONO["pret.ms"] = Math.round(performance.now());
  CHANTIER.pret = true; CHANTIER.part = 1; for (const s of CHANTIER.suivis) s(1);
  for (const f of CHANTIER.ensuite.splice(0)) { try { await f(); } catch (e) { console.error(e); } }
  if (CHANTIER.depart) { const m = CHANTIER.depart; CHANTIER.depart = null; commencer(m); }   // « Commencer » touché pendant la construction
}
(async () => {
  // La police peut arriver pendant la construction du parcours.
  if (document.fonts) document.fonts.load('20px "Jersey 15"').catch(() => {});
  await null;   // (6/12) laisser la page finir de se déclarer : BANC (jeu/banc.js) vient après ce fichier (« Cannot access 'BANC' before initialization » depuis eb59a1b)
  if (BANC || PARAMS.has("s") || PARAMS.has("fige") || VUE.mode !== "jeu") {   // les vues de contrôle : le monde d'abord, puis tout de suite la course
    await batirMonde(); $("charge").hidden = true;
    if (BANC) lancerBanc(); else commencer(PARAMS.get("auto") === "0" ? "vraie" : "essai");
    return;
  }
  $("charge").hidden = true; ouvrirMenu();   // le menu d'abord, le monde ensuite, derrière
  await new Promise(r => setTimeout(r, 120)); await batirMonde();
})().catch(e => { $("charge").hidden = false; $("charge").textContent = "Erreur : " + e.message; console.error(e); });
