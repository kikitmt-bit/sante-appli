/* ============ rouler à deux : l'ami (16/12, d'après le croquis validé par Kiki) ============
   La salle (cloudflare/salle/) dit qui est là ; ici : y entrer, partir ensemble, envoyer ce que je fais et dessiner l'ami sur la route d'après ce
   qu'il envoie (jeu/duo.js). Le salon lui-même : menu_bulle.js. Rien de tout cela ne tourne tant qu'on n'est pas entré dans le salon.
   Essai sur ce PC : node riviere/outils/salle_locale.mjs --ami, puis la page avec ?salle=8791 (seulement depuis localhost). */
/* (17/12) ?faux_ami=1 (ou =200, ses watts) : ce téléphone joue « l'ami d'essai » : une 2e place dans la salle pour Kiki seul (la porte, functions/api/salle.js),
   le faux home trainer qui pédale tout seul comme un vrai cycliste (capteurs.js, jamais compté), sans tenue (celle du compagnon). */
const FAUX_AMI = PARAMS.has("faux_ami");
const AMI_LOCAL = ["localhost", "127.0.0.1"].includes(location.hostname) && /^\d+$/.test(PARAMS.get("salle") || "") ? "//localhost:" + PARAMS.get("salle") + "/?qui=" + encodeURIComponent(PARAMS.get("qui") || (FAUX_AMI ? "essai" : "kiki")) : null;
const SALLE_API = "/api/salle" + (FAUX_AMI ? "?faux_ami=1" : "");
const AMI = {L: null, ouverte: !!lireLS("bulle_salle", false), attend: null, salon: false, route: false, vu: false, ecart: 0, statut: "attente", e: null, g: null, tenue: undefined, photo: null,
  tache: {m: null}, T: null, E: DUO.Emetteur(), lat: 0, incl: 0, geste: {n: 0, nom: ""}, gesteVu: null, gen: 0};
try { AMI.salon = sessionStorage.getItem("bulle_duo") === "1"; } catch (e) {}   // changer de circuit recharge la page : on revient dans le salon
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
    recu: m => AMI.T && AMI.T.recevoir(m, performance.now()), arrive: () => AMI.L.tenue(FAUX_AMI ? null : lireReglage(CLE_TENUE_BULLE, null)), tenue: t => habillerAmi(t)});
  AMI.L.entrer({nom: nomMoi(), circuit: NIVEAU.id, pret: pretMoi(), roule: false});
}
function quitterSalon() { AMI.salon = AMI.route = false; try { sessionStorage.removeItem("bulle_duo"); } catch (e) {} if (AMI.L) AMI.L.sortir(); cacherAmi(); }
/* prêt = le circuit et le coureur sont construits, et aucune sortie interrompue n'attend (partir l'effacerait) */
const pretMoi = () => MB.reprise ? 0 : CHANTIER.pret && (COUREUR.etat === "pret" || COUREUR.etat === "echec") ? 100 : Math.min(90, Math.floor(CHANTIER.part * 9) * 10);
function suivrePret() { if (!AMI.salon || !AMI.L || S.mode) return; const p = pretMoi(); if (p !== AMI.L.fiche.pret) { AMI.L.dire({pret: p}); majSalon(); } }
setInterval(suivrePret, 700);
function salonChange(L) {
  const moi = L.joueurs.find(j => j.id === L.moi);
  if (L.autre && L.autre.nom) AMI.nom = L.autre.nom;
  // le circuit du salon a changé (ou l'ami m'attendait sur un autre) : la page repart avec lui
  if (L.etat === "là" && moi && !S.mode && moi.circuit && moi.circuit !== NIVEAU.id && circuitBulle(moi.circuit) && !AMI.change) { AMI.change = true; $("menu").classList.add("attend"); changerBulle(circuitBulle(moi.circuit)); }
  if (L.autre && AMI.tenue === undefined) quandMonde(() => setTimeout(() => { if (AMI.tenue === undefined && AMI.L.autre) habillerAmi(null); }, 1500));   // sa tenue n'arrive pas : celle du compagnon
  majSalon();
}

/* ---- son coureur : fabriqué une fois par tenue, pendant le salon ; ni lui ni moi n'avons choisi de tenue = il prend celle du compagnon, pour ne pas être jumeaux ---- */
async function habillerAmi(tenue) {
  const cle = JSON.stringify(tenue || null); if (cle === AMI.tenue && AMI.e) return; AMI.tenue = cle;
  const gen = ++AMI.gen; await new Promise(r => quandMonde(r));
  for (let i = 0; i < 100 && COUREUR.etat !== "pret"; i++) await new Promise(r => setTimeout(r, 300));
  if (gen !== AMI.gen || COUREUR.etat !== "pret") return;
  const faire = async f => { const e = await Coureur.equipage({coureur: "grimpeur", velo: VeloPop.fabriquer(f.velo), habits: false}); Figurine.habiller(e, f.corps); eclairerCoureur(e); return e; };
  let e; try { e = await faire(tenue ? tenueBulle(tenue, true) : equipementPuys(!lireReglage(CLE_TENUE_BULLE, null))); } catch (err) { console.warn("tenue de l'ami :", err); e = await faire(tenueBulle(null, true)); }
  if (gen !== AMI.gen) return jeterCoureur(e);
  if (!S.mode) { try { AMI.photo = photoDe(e); } catch (err) { console.warn("photo de l'ami :", err); } }
  if (AMI.e) { AMI.g.remove(AMI.e.groupe); jeterCoureur(AMI.e); }
  if (!AMI.g) { AMI.g = new THREE.Group(); AMI.g.name = "ami"; AMI.g.rotation.order = "YZX"; AMI.g.visible = false; scene.add(AMI.g); }
  e.gestesAuto = false; AMI.g.add(e.groupe); AMI.g.traverse(o => { o.layers.mask = COUREUR.g.layers.mask; }); AMI.e = e; AMI.detail = -1; if (typeof veloEnUn === "function") veloEnUn(e, () => AMI.e === e);
  majSalon();
}

/* ---- le départ : les deux pages le reçoivent ensemble ; on est déjà sur la route, arrêtés, pendant le compte à rebours ---- */
function prendreRoute() {
  Object.assign(AMI, {route: true, vu: false, ecart: 0, T: DUO.Tampon({L: LONG, avance: true}), E: DUO.Emetteur(), lat: 0, incl: 0});
  commencer("vraie");   // (avant, AMI.route : pas de fantôme à deux)
}
function departAmi(m) {
  if (S.mode || !CHANTIER.pret) return; const t0 = performance.now();
  prendreRoute(); mettrePause();
  for (const n of [3, 2, 1]) setTimeout(() => S.mode && annoncer(String(n)), Math.max(0, m.dans - n * 1000));
  setTimeout(() => { if (!S.mode || !S.pause) return; reprendre(); annoncer("C'EST PARTI !"); if (DIAG) AMI.departMs = performance.now() - t0; }, m.dans);
}
/* il roule déjà (je reviens après une coupure, ou j'arrive en retard) : je pars tout de suite, un peu devant lui (il arrive pendant que je prends de la vitesse) */
function rejoindreAmi() { prendreRoute(); AMI.rejoindre = performance.now() + 4000; AMI.L.dire({roule: true}); }

/* ---- sur la route, à chaque image (appelé après la pose de mon coureur) ---- */
function cacherAmi() { AMI.vu = false; if (AMI.g) AMI.g.visible = false; if (AMI.tache.m) AMI.tache.m.visible = false; }
const _ami = typeof THREE === "undefined" ? null : {d: new THREE.Vector3()};
function amiSurRoute(dt) {
  if (!AMI.route || !S.mode || FILM.actif || MENU.ouvert) return cacherAmi();
  const now = performance.now(), P = COUREUR.pose, E = COUREUR.e;
  if (P && E) {   // ce que je fais
    if (E.geste && E.geste !== AMI.gesteVu) AMI.geste = {n: AMI.geste.n + 1, nom: E.geste.nom}; AMI.gesteVu = E.geste;
    const arret = S.pause || !(S.vd > .1), m = AMI.E.faut({s: S.s, lat: M.d, v: S.vd || 0, cadence: P.cadence, libre: !P.cadence, danse: P.danse, sprint: P.sprint, arret, effort: P.effort, geste: AMI.geste}, now);
    if (m) AMI.L.etatDe(m);
  }
  const r = AMI.T.lire(now, dt); AMI.statut = r.statut;
  if (r.statut === "attente" || r.statut === "parti" || AMI.L.autre && !AMI.L.autre.roule) return cacherAmi();
  if (AMI.rejoindre) { if (now < AMI.rejoindre && !S.lance) { S.s = (r.s + clamp(r.v * 5, 4, 40)) % LONG; M.y = CAM.y = null; } AMI.rejoindre = 0; }
  AMI.sA = r.s; AMI.vu = true;
  const d = ecart(r.s, S.s), bord = at(r.s).w - .4; AMI.ecart = d / MACHINE.allure;
  // jamais l'un dans l'autre : quand on est proches, il se tient à ma gauche (chacun voit l'autre à sa gauche). On roule à droite : dans un circuit
  // dessiné (zone), la piste n'est qu'une bande de 2 m, mais la chaussée continue d'au moins 2,4 m à sa gauche (contrôlé tous les 3 m sur « Le petit col »)
  const pres = clamp((12 - Math.abs(d)) / 6, 0, 1), libre = Math.min(r.lat, M.d - 1.2), g0 = PAYSAGES.actif ? -bord : -2.4, d0 = PAYSAGES.actif ? bord : .5;
  AMI.lat += (clamp(lerp(r.lat, libre, pres), g0, d0) - AMI.lat) * clamp(dt * 3, 0, 1);
  const p = pose(r.s, AMI.lat), g = AMI.g; if (!g || !AMI.e) return;
  let y = p.y; if (!PAYSAGES.actif) { const h = hauteur(p.x, p.z); if (Math.abs(h - y) < .45) y = h; }
  const pente = PISTE.PENTE[idx(r.s)] || 0, v = r.arret ? 0 : Math.max(0, r.v);
  AMI.incl += ((v > .25 ? clamp(Math.atan(v * v * (PISTE.COURB[idx(r.s + 3)] || 0) / 9.8) * 1.5, -.42, .42) : 0) - AMI.incl) * clamp(dt * 4, 0, 1);
  g.position.set(p.x, y, p.z); g.rotation.set(-Math.atan(pente), Math.PI - p.h, 0);
  // derrière la caméra ou perdu dans la brume : ni pose ni dessin (un cycliste complet coûte ~3 ms sur le vélo)
  const loin = _ami.d.copy(g.position).sub(camera.position).length(), devant = _ami.d.dot(camera.getWorldDirection(new THREE.Vector3())) > -1.5;
  g.visible = devant && loin < 240; if (!g.visible) { if (AMI.tache.m) AMI.tache.m.visible = false; return; }
  const det = loin > 30 ? 2 : loin > 12 ? 1 : 0; if (det !== AMI.detail) AMI.e.detail(AMI.detail = det);
  if (r.gesteAJouer) { AMI.e.salutCote = M.d > AMI.lat ? "r" : "l"; AMI.e.jouer(r.gesteAJouer); }
  AMI.e.poser(dt, {cadence: r.libre ? 0 : r.cadence, vitesse: v, pente, effort: r.effort, danse: r.danse, sprint: r.sprint, virage: -AMI.incl, braquet: clamp(Math.round(v * 1.1), 1, 15), nBraquets: 15});
  g.updateMatrixWorld(true);
  if (typeof DA_CEL !== "undefined" && DA_CEL && PARAMS.get("tache") !== "0") tacheCoureur(g, AMI.tache);
}
{ const poser = poserCoureur, liste = herosAPart;
  poserCoureur = function (t, dt, S, e) { const r = poser(t, dt, S, e); if (AMI.route || AMI.vu) amiSurRoute(dt); return r; };
  herosAPart = function () { const l = liste(); if (AMI.vu && AMI.g && AMI.g.visible) l.push(AMI.g); return l; }; }
/* la ligne au-dessus du profil (planche.js) */
function texteEcartAmi() {
  if (AMI.L.etat !== "là") return "connexion coupée…";
  if (!AMI.L.autre) return "déconnecté"; if (!AMI.L.autre.roule) return "s'est arrêté";
  if (!AMI.vu) return S.pause ? "" : "connexion coupée…";
  const d = AMI.ecart, m = Math.abs(d); return m < 2.5 ? "à côté de toi" : (m < 1000 ? Math.round(m) + " m " : (m / 1000).toFixed(1).replace(".", ",") + " km ") + (d > 0 ? "devant" : "derrière");
}
