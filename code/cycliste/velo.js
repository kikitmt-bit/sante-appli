/* ============ le vélo : où il est, comment il penche, et si l'on pédale ============
   Rien n'est dessiné ici : figurine.js (le cycliste) et camera.js lisent VELO et M à chaque image. */
const TOUR_PEDALE = 6.2;   // mètres par tour de pédale, sur le plat, quand aucun vrai vélo ne donne la cadence
const VELO = {g: new THREE.Group(), incl: 0, tangage: 0, danse: false, cadence: 0};
const M = {y: null, d: 0};   // la hauteur du sol sous lui, et son écart à l'axe de la route (m, + = à droite)

const trajectoire = s => entre(PISTE.LIGNE, s);   // où il roule : il tient sa droite, prend la corde, flâne un peu en ligne droite (calculé par l'atelier)

function animerVelo(dt, S) {
  pelotonRouler(dt); const dx = PELOTON.moi.x;   // dx : je m'écarte pour doubler, ou je me serre (peloton.js)
  M.d += (trajectoire(S.s) + dx - M.d) * clamp(dt * 4, 0, 1); M.y = at(S.s).y;
  const v = Math.max(0, S.vd || 0), virage = PISTE.COURB[idx(S.s + 3)], pente = PISTE.PENTE[idx(S.s)], pr = ARRIVEE.photo ? null : pedalageReel();   // pr : ce que dit le vrai vélo (null sans lui)
  const roule = v > .25 || !!(pr && pr.engage), libre = pr ? roule && !pr.engage : pente < -.035 && v > 5;   // libre : la roue libre
  VELO.danse = roule && (ARRIVEE.photo ? ARRIVEE.danse : pente > (VELO.danse ? .085 : .10));
  if (pr && dt > 0) noterAnimationCable(roule && !libre);
  VELO.cadence = roule && !libre ? (pr ? pr.cad : v / TOUR_PEDALE * (1 + clamp(pente / .08, 0, 1) * .9) * 60) : 0;
  const incl = roule ? clamp(Math.atan(v * v * virage / 9.8) * 1.5, -.42, .42) : .12;   // à l'arrêt, il s'appuie sur son pied à terre
  VELO.incl += (incl - VELO.incl) * clamp(dt * 4, 0, 1);
  VELO.tangage += (Math.atan(pente) - VELO.tangage) * clamp(dt * 6, 0, 1);
  const p = pose(S.s, M.d); VELO.g.position.set(p.x, M.y, p.z); VELO.g.rotation.set(VELO.incl, Math.PI / 2 - at(S.s).h - Math.atan2(PELOTON.moi.vx, Math.max(2, v)), VELO.tangage);
  poserCoureur(dt, S, {v, roule, libre}); if (AMI.route || AMI.vu) amiSurRoute(dt); if (DIAG && DIAG.duo) diagDuo(dt, S);
}
