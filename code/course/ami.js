/* ============ rouler à deux : l'ami (16/12, d'après le croquis validé par Kiki) ============
   La salle (un petit serveur Cloudflare à part) dit qui est là ; ici : y entrer, partir ensemble, envoyer ce que je fais et dessiner l'ami sur la route d'après ce
   qu'il envoie (duo.js). Le salon lui-même : menu.js. Rien de tout cela ne tourne tant qu'on n'est pas entré dans le salon.
   Essai sur ce PC : node outils/salle_locale.mjs --ami, puis la page avec ?salle=8791 (seulement depuis localhost). */
/* (17/12) ?faux_ami=1 (ou =200, ses watts) : ce téléphone joue « l'ami d'essai » : une 2e place dans la salle pour Kiki seul (la porte, functions/api/salle.js),
   le faux home trainer qui pédale tout seul comme un vrai cycliste (capteurs.js, jamais compté), sans tenue (celle du compagnon). */
const FAUX_AMI = PARAMS.has("faux_ami");
const AMI_LOCAL = ["localhost", "127.0.0.1"].includes(location.hostname) && /^\d+$/.test(PARAMS.get("salle") || "") ? "//localhost:" + PARAMS.get("salle") + "/?qui=" + encodeURIComponent(PARAMS.get("qui") || (FAUX_AMI ? "essai" : "kiki")) : null;
const SALLE_API = "/api/salle" + (FAUX_AMI ? "?faux_ami=1" : "");
const AMI = Object.assign(SECOND(), {L: null, ouverte: !!lireLS("bulle_salle", false), attend: null, salon: false, route: false, ecart: 0, avance: 0, tours: 0, statut: "attente", tenue: undefined, photo: null,
  T: null, E: DUO.Emetteur(), geste: {n: 0, nom: ""}, gesteVu: null});
try { AMI.salon = sessionStorage.getItem("bulle_duo") === "1"; } catch (e) {}   // la page a été rechargée : on revient dans le salon
const nomMoi = () => FAUX_AMI ? "Ami d'essai" : lireReglage("bulle_nom", "") || (D.dresseur || {}).nom || "";
const nomAmi = () => AMI.L && AMI.L.autre && AMI.L.autre.nom || AMI.nom || "Ton ami";

/* ---- à l'accueil : quelqu'un attend-il ? (une petite question toutes les 5 s, seulement quand l'accueil est à l'écran) ---- */
async function guetterAmi() {
  if (!MENU.ouvert || MB.ecran !== "accueil" || document.hidden || !(AMI_LOCAL || D.api && !D.horsLigne)) return;
  let ouverte = false, attend = null;
  try { const r = await fetch(AMI_LOCAL || SALLE_API, {cache: "no-store"}); if (r.status >= 500 && r.status !== 503) return;
    if (r.ok) { const j = (await r.json()).joueurs; ouverte = Array.isArray(j); attend = ouverte && j.length === 1 ? j[0] : null; } } catch (e) { return; }   // hors ligne : on ne change rien
  const avant = AMI.ouverte + JSON.stringify(AMI.attend); Object.assign(AMI, {ouverte, attend}); ecrireLS("bulle_salle", ouverte);
  const v = $("mVoile");
  if (avant !== ouverte + JSON.stringify(attend) && MENU.ouvert && MB.ecran === "accueil" && v && v.hidden && !VEST.el && !MENU.sur && !MENU.jet) ouvrirMenu();
}
setInterval(guetterAmi, 5000); setTimeout(guetterAmi, 400);

/* ---- le salon ---- */
function entrerSalon() {
  AMI.salon = true; try { sessionStorage.setItem("bulle_duo", "1"); } catch (e) {}
  if (!AMI.L) AMI.L = DUO.Liaison({url: AMI_LOCAL ? "ws:" + AMI_LOCAL : location.origin.replace(/^http/, "ws") + SALLE_API, change: salonChange, depart: departAmi,
    recu: m => AMI.T && (m[0] === BOT_MSG ? botRecu(m) : AMI.T.recevoir(m, performance.now())), arrive: () => AMI.L.tenue(FAUX_AMI ? null : lireTenue()), tenue: t => habillerAmi(t)});
  AMI.L.entrer({nom: nomMoi(), circuit: COL.id, pret: pretMoi(), roule: false});
}
function quitterSalon() { AMI.salon = AMI.route = false; try { sessionStorage.removeItem("bulle_duo"); } catch (e) {} if (AMI.L) AMI.L.sortir(); cacherSecond(AMI); }
/* prêt = le circuit et le coureur sont construits, et aucune sortie interrompue n'attend (partir l'effacerait) */
const pretMoi = () => MB.reprise ? 0 : CHANTIER.pret && (COUREUR.etat === "pret" || COUREUR.etat === "echec") ? 100 : Math.min(90, Math.floor(CHANTIER.part * 9) * 10);
/* (2/01/2027) deux circuits différents : la salle donne à celui qui arrive le circuit de celui qui est déjà là ; il faut alors ouvrir la page de ce circuit (chacun a la sienne),
   on revient tout seul dans le salon (bulle_duo). Avant, on restait bloqué, ou chacun partait sur le sien. Vrai = on y va : plus rien à dire à la salle d'ici là. */
function suivreCircuit(id) {
  if (AMI.suit) return true; if (S.mode || id === COL.id || !circuitDe(id)) return false;
  AMI.suit = true; location.replace(adresseCircuit(id)); return true;
}
function suivrePret() { if (!AMI.salon || !AMI.L || AMI.suit || S.mode) return; const p = pretMoi(); if (p !== AMI.L.fiche.pret) { AMI.L.dire({pret: p}); majSalon(); } }
setInterval(suivrePret, 700);
function salonChange(L) {
  const moi = L.joueurs.find(j => j.id === L.moi); if (moi && L.autre && moi.circuit === L.autre.circuit && suivreCircuit(moi.circuit)) return;   // l'accord des deux : le tout premier message peut encore porter mon circuit d'avant
  if (L.autre && L.autre.nom) AMI.nom = L.autre.nom;
  if (L.autre && AMI.tenue === undefined) quandMonde(() => setTimeout(() => { if (AMI.tenue === undefined && AMI.L.autre) habillerAmi(null); }, 1500));   // sa tenue n'arrive pas : celle du compagnon
  majSalon();
}

/* ---- son coureur : fabriqué une fois par tenue, pendant le salon ; ni lui ni moi n'avons choisi de tenue = il prend celle du compagnon, pour ne pas être jumeaux ---- */
async function habillerAmi(tenue) {
  const cle = JSON.stringify(tenue || null); if (cle === AMI.tenue && AMI.e) return; AMI.tenue = cle;
  const gen = ++AMI.gen; await new Promise(r => quandMonde(r));
  for (let i = 0; i < 100 && COUREUR.etat !== "pret"; i++) await new Promise(r => setTimeout(r, 300));
  if (gen !== AMI.gen || COUREUR.etat !== "pret") return;
  let e; try { e = await fabriquerCycliste(tenue ? tenueBulle(tenue, true) : equipementPuys(!lireReglage(CLE_TENUE_BULLE, null))); } catch (err) { console.warn("tenue de l'ami :", err); e = await fabriquerCycliste(tenueBulle(null, true)); }
  if (gen !== AMI.gen) return jeterCoureur(e);
  if (!S.mode) { try { AMI.photo = photoDe(e); } catch (err) { console.warn("photo de l'ami :", err); } }
  e.gestesAuto = false; monterSecond(AMI, "ami", e);
  majSalon();
}

/* ---- le départ : les deux pages le reçoivent ensemble ; on est déjà sur la route, arrêtés, pendant le compte à rebours ---- */
function prendreRoute() {
  Object.assign(AMI, {route: true, vu: false, ecart: 0, avance: 0, tours: 0, T: DUO.Tampon({L: LONG, avance: true}), E: DUO.Emetteur(), lat: 0, incl: 0});
  commencer("vraie");   // (avant, AMI.route : pas de fantôme à deux)
}
function departAmi(m) {
  if (S.mode || suivreCircuit(m.circuit) || !CHANTIER.pret) return; const t0 = performance.now();
  prendreRoute(); mettrePause();
  for (const n of [3, 2, 1]) setTimeout(() => S.mode && annoncer(String(n)), Math.max(0, m.dans - n * 1000));
  setTimeout(() => { if (!S.mode || !S.pause) return; reprendre(); annoncer("C'EST PARTI !"); if (DIAG) AMI.departMs = performance.now() - t0; }, m.dans);
}
/* il roule déjà (je reviens après une coupure, ou j'arrive en retard) : je pars tout de suite, un peu devant lui (il arrive pendant que je prends de la vitesse) */
function rejoindreAmi() { prendreRoute(); AMI.rejoindre = performance.now() + 4000; AMI.L.dire({roule: true}); }

/* ---- sur la route, à chaque image (appelé après la pose de mon coureur) ---- */
function amiSurRoute(dt) {
  if (!AMI.route || !S.mode || ARRIVEE.photo || MENU.ouvert) return cacherSecond(AMI);
  const now = performance.now(), P = COUREUR.pose, E = COUREUR.e;
  if (P && E) {   // ce que je fais
    if (E.geste && E.geste !== AMI.gesteVu) AMI.geste = {n: AMI.geste.n + 1, nom: E.geste.nom}; AMI.gesteVu = E.geste;
    const arret = S.pause || !(S.vd > .1), m = AMI.E.faut({s: S.s, tour: S.tour + AMI.tours, lat: M.d, v: S.vd || 0, cadence: P.cadence, libre: !P.cadence, danse: P.danse, sprint: P.sprint, arret, effort: P.effort, geste: AMI.geste}, now);
    if (m) AMI.L.etatDe(m);
  }
  const r = AMI.T.lire(now, dt); AMI.statut = r.statut;
  if (r.statut === "attente" || r.statut === "parti" || AMI.L.autre && !AMI.L.autre.roule) return cacherSecond(AMI);
  if (AMI.rejoindre) { if (now < AMI.rejoindre && !S.lance) { S.s = (r.s + clamp(r.v * 5, 4, 40)) % LONG; M.y = CAM.y = null; }
    if (r.total !== null) AMI.tours = Math.round((r.total - S.s) / LONG) - S.tour; AMI.rejoindre = 0; }   // il a déjà fait des tours sans moi : je reprends son compte
  AMI.v = r.v; AMI.ecart = ecart(r.s, S.s);   // ecart : au plus court sur la boucle (pour le voir, pour s'abriter)
  AMI.avance = r.total === null ? AMI.ecart : r.total - (S.tour + AMI.tours) * LONG - S.s;   // avance : la vraie, tours compris (pour le dire) ; à plus d'un demi-tour devant, il s'affichait « derrière » (Kiki, 24/12)
  const klaxon = r.gesteAJouer === "klaxon"; if (klaxon) klaxonAmi();
  roulerSecond(AMI, Object.assign({}, r, {geste: klaxon ? "" : r.gesteAJouer}), dt);
}
/* sa ligne dans la liste (tableau.js) : un mot quand il ne roule pas avec moi, sinon rien */
function etatAmi() { const o = AMI.L.autre; return AMI.L.etat !== "là" ? "coupé" : !o ? "absent" : !o.roule ? "arrêté" : AMI.vu || S.pause ? "" : "coupé"; }
