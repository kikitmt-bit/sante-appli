/* ============ la course : l'horloge, la vitesse, les tours, et la boucle des images ============ */
const ELAN = 40;   // le départ est 40 m avant la ligne
const S = {s: PARAMS.has("s") ? +PARAMS.get("s") : LONG - ELAN,   // où l'on est (m du tour, 0 = la ligne)
  v: 0, v1: 0, v2: 0, vL: 0, vn: 0, vd: 0,   // la vitesse (m/s) : v brute, v2 celle du jeu, vL celle de l'écran, vn de 0 à 1,2, vd celle du décor
  t: 0, dist: 0, tour: 0, tourT0: 0, tours: [], auto: false, fige: PARAMS.has("fige"), fete: null,
  mode: null,   // null au menu, "essai" (rien n'est gardé) ou "vraie"
  lance: false, pause: false, debutMur: 0, t0: 0, pauseTot: 0, pauseDebut: 0, capteur: false, capteurVu: false};
function demarrerChrono() { if (S.lance) return; S.lance = true; S.debutMur = Date.now(); S.t0 = performance.now(); S.pauseTot = 0; S.t = 0; majBoutons(); }
function coup() { if (!S.mode || S.pause) return; demarrerChrono(); S.v += 6 / 2.2; }   // un essai sans vélo : un toucher de l'écran = un coup de pédale de 6 m
function vitesseCapteur(v) { S.v = v; S.capteur = true; if (S.mode === "vraie" && !BT.faux) S.capteurVu = true; }   // capteurVu : un vrai vélo a fait avancer le jeu, la sortie compte
const cadence = () => BT.cadence !== null && performance.now() - BT.vu < 4000 ? BT.cadence : VELO.cadence || 0;

/* le record du tour */
const CLE_RECORD = "riviere_" + CLE_CIRCUIT + "_record";
let record = 0;
try { record = +localStorage.getItem(CLE_RECORD) || 0; } catch (e) {}
if (tourServeur() && (!record || tourServeur().t < record)) record = tourServeur().t;
const chrono = s => Math.floor(s / 60) + ":" + String(Math.floor(s % 60)).padStart(2, "0") + "," + Math.floor(s * 10 % 10);
function annoncer(texte) {
  const a = $("annonce");
  plusTard(() => { a.textContent = texte; a.hidden = false; mouvoir(a, 2600, k => { if (k === 1) a.hidden = true;   // effacé, il ne garde pas sa couche ; il surgit, se pose, reste, s'efface
    const u = clamp(k / .12, 0, 1), p = clamp((k - .12) / .08, 0, 1), o = u < 1 ? doux(u) : clamp((1 - k) / .2, 0, 1); a.style.opacity = o.toFixed(3); a.style.transform = `translateX(-50%) scale(${(.7 + .36 * doux(u) - .06 * doux(p)).toFixed(3)})`; }); });
}
function passerLaLigne() {
  if (S.tour === 0) { S.tour = 1; S.tourT0 = S.t; fantomeDepart(); annoncer("TOP CHRONO !"); return; }
  const t = S.t - S.tourT0, vraie = S.mode === "vraie" && !PARAMS.has("s"), mieux = !record || t < record, bravo = mieux && S.mode === "vraie";
  S.tours.push(t); S.tour++; S.tourT0 = S.t; S.fete = {n: S.tour - 1, record: bravo};
  moment("tour", {n: S.tour - 1, tl: t, record: bravo, avant: record}); fantomeTour(t, mieux && vraie);
  if (mieux && vraie) { record = t; try { localStorage.setItem(CLE_RECORD, String(t)); } catch (e) {} }
  annoncer("TOUR " + (S.tour - 1) + " · " + chrono(t) + (bravo ? " · RECORD !" : ""));
}

/* les images : IMAGES_MAX par seconde au plus ; l'écran du vélo en tient 30. Tout ce qui touche à la page (textes, profil) attend un moment
   creux entre deux images (plusTard) : sur le vélo, écrire dans la page pendant une image la met en retard. */
const IMAGES_MAX = +PARAMS.get("ips") || (LEGER ? 30 : 60);
const HUD_MS = 240;
const ENTRE = {file: [], t: -1e9};
function plusTard(f) { ENTRE.file.push(f); }
/* (31/12, Kiki : « quand il y a un message qui s'inscrit à l'écran, ça fait ramer ») ce qui bouge par-dessus la course (le message, une ligne du tableau) avance avec les images du jeu, au même moment que les chiffres.
   Jamais une animation du navigateur (transition, @keyframes) : elle va à 60 par seconde et fait recomposer tout l'écran une fois de trop par image ; la nuit, la carte graphique du vélo n'a pas la place. */
const MOUVEMENTS = new Map(), doux = u => 1 - (1 - u) * (1 - u);
function mouvoir(e, ms, f) { MOUVEMENTS.set(e, {t: performance.now(), ms, f}); f(0); }
function mouvoirTout(now) { for (const [e, m] of MOUVEMENTS) { const k = clamp((now - m.t) / m.ms, 0, 1); if (k === 1) MOUVEMENTS.delete(e); m.f(k); } }
function entreDeux(now) {
  ENTRE.t = now; mouvoirTout(now);
  if (S.mode) { if (now - hudT <= HUD_MS) return; hudT = now; hud(); }
  for (const f of ENTRE.file.splice(0)) f();
}
const RENDU_TOT = {pret: false, fait: false};   // l'image est calculée d'avance : dès que l'écran la demande, il n'y a plus qu'à la dessiner
let T = 0, dernier = performance.now(), hudT = 0;

/* la première minute de course, pour le rapport : les images lentes */
function mesurerImagesDepart(now) {
  const m = CHANTIER.imagesDepart;
  if (!m || m.ms >= 60000) return;
  if (!S.mode || S.pause || MENU.ouvert || document.hidden) { m.precedente = null; return; }
  if (m.precedente !== null) { const dt = now - m.precedente; m.ms += dt; m.n++; m.max = Math.max(m.max, dt); if (dt > 50) m.lentes++; }
  m.precedente = now;
}
document.addEventListener("visibilitychange", () => { if (CHANTIER.imagesDepart) CHANTIER.imagesDepart.precedente = null; });

function avancer(now, dt) {   // une image de course : la vitesse du vélo, puis le chemin parcouru
  if (S.lance || S.mode === "essai") S.t = (now - S.t0 - S.pauseTot) / 1000;
  capteursMaj(dt);
  if (JAMBES.actif) S.v1 = S.v2 = S.v;
  else { const f = 1 - Math.exp(-dt / .25); if (!S.capteur) S.v *= Math.exp(-dt / 2.2); S.v1 += (S.v - S.v1) * f; S.v2 += (S.v1 - S.v2) * f; }
  const pas = S.v2 * dt; S.s += pas; S.dist += pas; S.vd = S.v2;
  if (S.lance) arriveeNoter();
}
function poserImage(dt) { animerVelo(dt, S); vitesseMaj(dt); cadrer(dt, S); animerFantome(dt); pelotonPoser(dt); }
/* (22/12) sur l'écran du vélo, l'image se fait juste APRÈS l'appel de l'écran, pas pendant : elle est alors livrée à l'appel d'entre-deux, toujours au même
   moment et avec les chiffres. Faite pendant l'appel, elle était prête pile à l'instant où l'écran la prend, tantôt avant, tantôt après : 5 à 12 % des
   images montrées en retard, 1 à 2 % ainsi (mesuré sur le vélo, seul et à deux). horsAppel = false : tout pendant l'appel (les essais image par image). */
/* (29/12) le bon moment : prête pile quand l'écran la prend, une image passe tantôt avant, tantôt après, et ça saccade. Le temps que met la carte graphique change avec le décor : MOMENTS (moments.json, mesuré sur le vélo
   par outils/velo/moment.py) dit, tous les 50 m, de combien de ms retarder le début de l'image pour qu'elle soit prête au bon moment ; une liste sans les bords lissés, une avec (MSAA). ?retard=0 : aucun ; ?retard=8 : toujours 8 */
const RETARD = PARAMS.get("retard"), retardIci = () => RETARD !== null ? +RETARD || 0 : (seulIci() && MOMENTS[2][(AMBIANCE.A.lampe ? "nuit" : "jour") + "-seul"] || MOMENTS[2][AMBIANCE.cle] || MOMENTS[+MSAA])[Math.floor((((S.s % LONG) + LONG) % LONG) / 50)] || 0;
/* (2/01) ces listes sont réglées avec deux adversaires, l'un tout près, l'autre à 7 m. Seul, l'image est prête 3 à 5 ms plus tôt et tombe au mauvais moment (la nuit : 21 % en retard au lieu de 4) : une autre liste, « -seul ».
   MOMENTS[3] : ce que coûte chaque cycliste affiché, en ms, selon sa finesse (outils/velo/cyclistes_ms.py) ; sous la moitié des deux adversaires, on prend la liste « seul ». Rien : ce niveau n'a pas été mesuré, il garde la sienne */
const seulIci = () => {
  const C = MOMENTS[3]; if (!C) return false; let t = 0;
  for (const b of PELOTON.L) if (b.corps && b.corps.g.visible) t += C[b.corps.finesse] || 0;
  if (FANTOME_C.g && FANTOME_C.g.visible) t += C.complet; if (AMI.g && AMI.g.visible) t += C.complet; if (DIAG && DIAG.duo && DIAG.duo.g.visible) t += C.complet;
  return t < (C.pres + C.milieu) / 2;
};
let horsAppel = LEGER && RETARD !== "dedans", aFaire = null; const APRES = new MessageChannel();
APRES.port1.onmessage = () => { const t = aFaire; aFaire = null; if (t !== null && !MENU.ouvert) uneImage(t); };   // le menu vient de s'ouvrir : cette image n'a plus lieu d'être
function boucle(now) {
  requestAnimationFrame(boucle); if (DIAG) diagRaf();
  if (MENU.ouvert) { mouvoirTout(now); mesurerImagesDepart(now); dernier = now; RENDU_TOT.pret = false; return; }
  if (veilleMaj(now)) { dernier = now; RENDU_TOT.pret = false; return; }
  if (now - dernier < 1000 / (DIAG && DIAG.ips || IMAGES_MAX) - 1.2) { entreDeux(now); return; }
  if (horsAppel) { if (aFaire === null) { const r = retardIci(); if (r) setTimeout(() => APRES.port2.postMessage(0), r); else APRES.port2.postMessage(0); } aFaire = now; } else uneImage(now);
}
function uneImage(now) {
  const debutImage = performance.now(); if (DIAG) diagDebut();
  if (RENDU_TOT.pret) { dessiner(); RENDU_TOT.fait = true; if (DIAG) diagPart("dessin"); }
  const ecoule = (now - dernier) / 1000, vraiDt = clamp(ecoule, 0, 1), dt = Math.min(vraiDt, .05);
  dernier = now; if (!S.fige) T += dt;
  if (DIAG && DIAG.course && S.mode) diagAvance(vraiDt);
  else if (!S.fige && S.mode && !S.pause) avancer(now, vraiDt);
  else S.vd = 0;
  S.vL = JAMBES.actif && S.mode && !S.pause ? S.v2 : lerp(S.vL, S.v2, clamp(dt / 1.2, 0, 1)); S.vn = clamp((S.vL - 2.5) / 7, 0, 1.2);
  if (S.s >= LONG) { S.s -= LONG; passerLaLigne(); }
  poserImage(dt); if (DIAG) diagPart("logique");
  if (!RENDU_TOT.fait) dessiner(); RENDU_TOT.pret = true; RENDU_TOT.fait = false; if (DIAG) diagPart("dessin");
  if (CHANTIER.clic != null && S.mode && !MENU.ouvert && !S.pause) {
    CHANTIER.jouableMs = Math.round(performance.now() - CHANTIER.clic); CHANTIER.clic = null; performance.mark("jouable");
    CHANTIER.imagesDepart = {ms: 0, n: 0, lentes: 0, max: 0, precedente: null};
  }
  mesurerImagesDepart(performance.now()); mesurerTour(debutImage);
  const entreRecent = S.mode && now - ENTRE.t < 80;
  if ((!LEGER || now - hudT > HUD_MS) && !entreRecent) { hudT = now; hud(); }
  if (!entreRecent) mouvoirTout(now);
  if (!entreRecent && ENTRE.file.length) for (const f of ENTRE.file.splice(0)) f();
  if (DIAG) { diagPart("hud"); diagFin(now, ecoule); }
  compterImages(vraiDt, ecoule);
}
window.__image = () => { poserImage(0); dessiner(); hud(); return Math.round(S.s); };
window.__aller = s => { S.s = s; M.y = null; CAM.y = null; return s; };

/* un essai sans vélo : toucher l'écran ou la barre d'espace = un coup de pédale, « Auto » ou la touche A = 150 W */
function majAuto() { $("bAuto").classList.toggle("on", S.auto); }
$("bAuto").addEventListener("pointerdown", e => { e.stopPropagation(); S.auto = !S.auto; majAuto(); });
const essai = () => S.mode === "essai" && !S.pause;
addEventListener("pointerdown", e => { eveiller(); sonDemarrer(); if (!essai() || e.target.closest("button, #panneau, #menu")) return; S.auto = false; majAuto(); coup(); });
addEventListener("keydown", e => { if (!essai() || e.target.closest("input")) return; if (e.code === "Space") { e.preventDefault(); S.auto = false; majAuto(); coup(); } else if (e.key === "a") { S.auto = !S.auto; majAuto(); } });
