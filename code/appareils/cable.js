/* ============ le câble du vélo DKN : l'arrêt du pédalage vu en ~1-2 s (1/12) ============ */
// Quand on arrête de pédaler, le Bluetooth du vélo répète sa dernière cadence 6-7 s (le jeu le devinait en ~4 s : repetitionVelo). Sur le câble,
// le boîtier envoie chaque seconde une trame D1 dont le compteur de TOURS DE PÉDALE se fige au dernier tour. Sur l'écran du vélo, notre petit
// programme (cable.c, lancé par le lanceur de l'icône télé : dépôt principal, velo-ecran/) lit ce qu'iConsole+ reçoit et le sert ici :
// http://127.0.0.1:8781/flux. Le Bluetooth garde tout le reste (watts, vitesse, niveau, la pente envoyée) ; le câble ne dit que « tu pédales »
// ou « tu t'es arrêté », et ce qu'il dit passe avant la cadence répétée du Bluetooth.
// Seulement sur l'écran du vélo : le lanceur ajoute &cable=1 à l'adresse (gardé ensuite sur cet appareil : riviere_cable) ; ailleurs, rien ne
// change. Chrome demande une fois « … souhaite accéder à d'autres applis et services sur cet appareil » : Autoriser.
// Essai sans vélo : &faux_trainer=200&faux_cable=1, puis __faux.stop() / __faux.pedaler(70) dans la console.
const CABLE = {voulu: false, es: null, vu: 0, tours: null, tTour: 0, periode: null, arret: true, cad: 0, etat: "", essais: 0, faux: false,
  arrets: [], enCours: null, nTrames: 0, hist: []};
const CABLE_ADRESSE = "http://127.0.0.1:8781/flux";
(() => { try {
  if (PARAMS.get("cable") === "1") localStorage.setItem("riviere_cable", "1");
  if (PARAMS.get("cable") === "0") localStorage.removeItem("riviere_cable");
  CABLE.voulu = localStorage.getItem("riviere_cable") === "1";
} catch (e) { CABLE.voulu = PARAMS.get("cable") === "1"; }
  CABLE.faux = PARAMS.get("faux_cable") === "1";
})();

/* frais = une trame D1 il y a moins de 2,5 s : alors le câble décide (sinon, comme avant : le Bluetooth seul) */
const cableActif = () => CABLE.nTrames > 0 && performance.now() - CABLE.vu < 2500;

/* À faible cadence, une trame sans nouveau tour peut être normale. */
const seuilArret = () => Math.max(1.2, 1.5 * (CABLE.periode || 1), CABLE.cad > 0 ? 90 / CABLE.cad : 0);

function cableTrame(m) {
  const ici = performance.now(), intervalle = ici - CABLE.vu;
  if (intervalle >= 2500) { CABLE.tours = null; CABLE.periode = null; CABLE.hist = []; CABLE.arret = true; CABLE.transition = null; }
  CABLE.vu = ici; CABLE.nTrames++;
  if (m.cad !== undefined) CABLE.cad = m.cad;
  {
    const actif = !!(S.mode && S.lance && !S.pause && !S.fige);
    const delta = m.tours - CABLE.tours;
    if (actif && S.suiviPedales && CABLE.tours !== null && Number.isInteger(delta) && delta > 0 && delta <= 20)
      S.pedales = (S.pedales || 0) + delta;
    S.suiviPedales = actif;
  }
  if (CABLE.tours === null) { CABLE.tours = m.tours; CABLE.tTour = ici; return; }
  const dn = m.tours - CABLE.tours;
  if (dn < 0 || dn > 20) { CABLE.tours = m.tours; CABLE.tTour = ici; CABLE.periode = null; CABLE.hist = []; CABLE.arret = true; CABLE.transition = null; return; }   // compteur remis à zéro (nouvelle séance du boîtier) : on repart de là
  if (dn > 0) {
    // le temps d'un tour : sur les ~4 dernières secondes (temps écoulé ÷ tours comptés ; une moyenne trame par trame se trompait : 1, 1, ½…)
    CABLE.hist.push([ici, m.tours]); while (CABLE.hist.length > 5) CABLE.hist.shift();
    const h0 = CABLE.hist[0], h1 = CABLE.hist[CABLE.hist.length - 1];
    if (!CABLE.arret && h1[1] > h0[1]) { const per = (h1[0] - h0[0]) / 1000 / (h1[1] - h0[1]); if (per > .2 && per < 5) CABLE.periode = per; }
    CABLE.tours = m.tours; CABLE.tTour = ici;
    if (CABLE.arret) {   // il repart : tout de suite, sans attendre que le Bluetooth sorte de sa répétition
      CABLE.arret = false; CABLE.transition = {t: ici, pedale: true}; CABLE.periode = null; CABLE.hist = [[ici, m.tours]];
      if (CABLE.enCours) finirArret();
      noteBT("câble : premier tour de reprise · intervalle D1 " + Math.round(intervalle) + " ms");
      if (!(BT.cadence > 15)) { BT.cadence = CABLE.cad > 15 ? CABLE.cad : 50; BT.nRep = 0; }
    }
    return;
  }
  const d = (ici - CABLE.tTour) / 1000;
  // À cadence soutenue, le premier relevé sans tour suffit après un tour attendu et 50 ms de marge.
  const tourAttendu = CABLE.cad >= 65 && intervalle / 1000 >= 60 / CABLE.cad + .05;
  if (!CABLE.arret && (m.cad === 0 || tourAttendu || d > seuilArret())) {
    CABLE.arret = true; CABLE.transition = {t: ici, pedale: false};
    CABLE.enCours = {t0: CABLE.tTour, cable: d, bt: null, zero: null, cadAvant: Math.round(BT.cadence || 0)};
    noteBT("câble : tu as arrêté de pédaler (dernier tour il y a " + d.toFixed(1) + " s)");
    BT.cadence = 0; BT.puissance = 0;   // le jeu le sait tout de suite, sans attendre la prochaine trame du Bluetooth
  }
}
// Première mise à jour effective des pédales après la décision D1 (horloge Chrome).
function noterAnimationCable(pedale) {
  const tr = CABLE.transition;
  if (!tr || tr.pedale !== pedale || !cableActif()) return;
  CABLE.transition = null;
  noteBT((pedale ? "reprise" : "arrêt") + " : D1 → animation " + Math.round(performance.now() - tr.t) + " ms");
}
/* chaque trame du Bluetooth : on note quand le Bluetooth seul aurait vu l'arrêt (la mesure de « Tester le vélo »), puis le câble corrige */
function cableTrameBT(o, rep) {
  const A = CABLE.enCours; if (!A) return;
  const d = (performance.now() - A.t0) / 1000;
  if (rep && A.bt === null) A.bt = d;
  if (o.cadence === 0 && A.zero === null) { A.zero = d; finirArret(); }
  else if (d > 15) finirArret();
}
function finirArret() {
  const A = CABLE.enCours; CABLE.enCours = null; if (!A) return;
  CABLE.arrets.push(A); if (CABLE.arrets.length > 20) CABLE.arrets.shift();
  noteBT("arrêt vu : câble " + A.cable.toFixed(1) + " s · Bluetooth (répétition) " + (A.bt === null ? "—" : A.bt.toFixed(1) + " s") + " · Bluetooth à 0 " + (A.zero === null ? "—" : A.zero.toFixed(1) + " s") + " (après le dernier tour)");
}
function cableCorrige(o) {
  if (CABLE.arret) return Object.assign({}, o, {cadence: 0, puissance: 0});
  // il pédale, mais le Bluetooth dit encore 0 (il repart) : une cadence d'après le câble, des watts d'après la table du vélo
  if (o.cadence !== undefined && !(o.cadence > 0)) {
    const cad = CABLE.cad > 15 ? CABLE.cad : CABLE.periode ? 60 / CABLE.periode : 50, niv = BT.resistance || 1;
    o = Object.assign({}, o, {cadence: cad});
    if (!(o.puissance > 0)) o.puissance = Math.round(tableNiveau(niv) * Math.pow(cad, 1.75));
  }
  return o;
}
function texteArrets() {
  const a = CABLE.arrets.slice(-5);
  if (!a.length) return "aucun arrêt mesuré";
  return a.map(x => "câble " + x.cable.toFixed(1) + " s / Bluetooth " + (x.bt === null ? "—" : x.bt.toFixed(1) + " s") + " / à 0 " + (x.zero === null ? "—" : x.zero.toFixed(1) + " s")).join(" · ");
}
function etatCable() {
  if (!CABLE.voulu && !CABLE.faux) return "pas sur l'écran du vélo";
  if (cableActif()) return (CABLE.arret ? "arrêté" : "tu pédales") + " · " + CABLE.nTrames + " trames · tours " + CABLE.tours + (CABLE.periode ? " · " + Math.round(60 / CABLE.periode) + " tr/min" : "");
  return CABLE.etat || "pas de nouvelles du câble";
}

/* la liaison : EventSource se rebranche tout seul ; on suit son état pour le dire */
const COMMANDE_CABLE = {disponible: false, niveau: 1, enCours: false, prochain: 0, demande: null, accepte: null, confirme: null, tConfirme: null, dernierSucces: -Infinity, erreur: ""};
function veloParCable() {
  return CABLE.voulu && !CABLE.faux && !BT.appareil && COMMANDE_CABLE.disponible;
}

async function appliquerChargeCable(watts, cadence) {
  const c = COMMANDE_CABLE, ici = performance.now();
  // Inverse de la table du DKN utilisée pour les watts estimés.
  const coefficient = cadence > 15 ? watts / Math.pow(cadence, 1.75) : 0;
  const demande = clamp(1 + (coefficient - tableNiveau(1)) / (tableNiveau(2) - tableNiveau(1)), 1, 32);
  // Petite hystérésis entre crans. (21/12) Plus de limite de crans par ordre (+4, −8) : la douceur vient de JAMBES.pc, et le bon cran arrive au premier ordre.
  const niveau = Math.abs(demande - c.niveau) < .65 ? c.niveau : Math.round(demande);
  if (!Number.isFinite(niveau) || c.enCours || ici < c.prochain) return;
  // Le service revient au cran 1 après 4,5 s de silence. Garder sa veille active sans
  // consommer chaque créneau de commande pour renvoyer un cran déjà accepté.
  if (niveau === c.accepte && ici - c.dernierSucces < 1800) return;
  const changement = niveau !== c.accepte;
  c.demande = niveau;
  if (changement) noteBT("ordre câble " + niveau + " · séance " + S.t.toFixed(2) + " s");
  c.enCours = true;
  const controle = new AbortController(), delai = setTimeout(() => controle.abort(), 1800);
  try {
    const reponse = await fetch("http://127.0.0.1:8781/niveau/" + niveau, {method: "POST", signal: controle.signal});
    if (reponse.status !== 204) throw Error("HTTP " + reponse.status);
    c.niveau = niveau; c.accepte = niveau; BT.resistance = niveau; c.dernierSucces = performance.now(); c.erreur = "";
    if (changement) noteBT("ordre " + niveau + " accepté par le service en " + Math.round(c.dernierSucces - ici) + " ms");
  } catch (e) {
    c.erreur = "Commande câble en échec"; noteBT(c.erreur + " : " + e);
  } finally {
    clearTimeout(delai); c.prochain = performance.now() + (c.erreur ? 650 : 500); c.enCours = false;
  }
}

// Une séance filaire ne reste active que pendant un parcours visible.
let attenteSeance = false;
setInterval(async () => {
  if (attenteSeance || !COMMANDE_CABLE.seance || !veloParCable() || !S.mode || S.pause || document.hidden) return;
  attenteSeance = true;
  const controle = new AbortController();
  const delai = setTimeout(() => controle.abort(), 1800);
  try {
    const r = await fetch("http://127.0.0.1:8781/seance", {method: "POST", signal: controle.signal});
    if (!r.ok) CABLE.etat = "Séance câble indisponible";
  } catch (e) { CABLE.etat = "Séance câble interrompue"; }
  finally { clearTimeout(delai); attenteSeance = false; }
}, 1500);

/* (19/12, Kiki : « la sensation la plus réaliste possible au niveau du vent ») le ventilateur Xiaomi souffle comme l'air de la course. Le programme
   du câble (velo-ecran/app/src/main/jni/vent.h) lui parle ; ici on ne dit que la force. Règle de Kiki (ventilateur à 30-40 cm de sa tête : très
   différent entre côte, plat et descente, sans être pénible) : 1 km/h = 1,5 % (21/12 ; 1 % au début, « un peu faible »), donc à fond dès 67 km/h. 1 % à l'arrêt en course (pas de bip marche / arrêt), éteint en pause,
   au menu et à la fin ; le programme l'éteint aussi après 6 s de silence. ?vent=0 : jamais. Seulement sur l'écran du vélo. */
const VENT = {voulu: PARAMS.get("vent") !== "0", dit: 0, t: -Infinity, enCours: false, refus: 0, prochain: 0, pret: 0};
/* (2/01, Kiki : « il met 2-3 secondes à se lancer ») l'allumer prend 2 s, parfois 7 (le Wi-Fi). Il s'allume donc dès qu'on touche ROULER, pendant le chargement, et tourne doucement (8 %) jusqu'au premier coup de pédale ; 3 min sans pédaler : éteint. */
const ventPret = ici => { const attend = !!(S.mode ? !S.lance && !S.pause : CHANTIER.depart) && (S.mode || CHANTIER.depart) !== "essai"; if (!attend) VENT.pret = 0; else if (!VENT.pret) VENT.pret = ici; return attend && ici - VENT.pret < 180000; };
const forceVent = v => clamp(Math.round(v * 3.6 * 1.5), 1, 100);
async function ventMaj() {
  const ici = performance.now();
  if (!VENT.voulu || !CABLE.voulu || CABLE.faux || VENT.enCours || ici < VENT.prochain) return;
  const course = !!(S.mode && S.lance && !S.pause && !S.fige && !document.hidden), f = course ? forceVent(S.vL || 0) : ventPret(ici) && !S.fige && !document.hidden ? 8 : 0;
  if (f === VENT.dit && (f === 0 || ici - VENT.t < 2000)) return;   // rien de neuf : juste un signe de vie toutes les 2 s
  VENT.enCours = true;
  const controle = new AbortController(), delai = setTimeout(() => controle.abort(), 1800);
  try {
    const r = await fetch("http://127.0.0.1:8781/vent/" + f, {method: "POST", signal: controle.signal});
    if (r.status !== 204) throw Error("HTTP " + r.status);
    VENT.dit = f; VENT.t = performance.now(); VENT.refus = 0;
  } catch (e) {   // pas de ventilateur, ou un ancien programme du câble : on réessaie de moins en moins, au moins toutes les 10 s
    if (++VENT.refus === 1) noteBT("ventilateur : " + e);
    VENT.prochain = performance.now() + Math.min(10000, 1000 * 2 ** VENT.refus);
  } finally { clearTimeout(delai); VENT.enCours = false; }
}
setInterval(ventMaj, 500);

function brancherCable() {
  if (CABLE.faux) return fauxCable();
  if (!CABLE.voulu || CABLE.es || typeof EventSource === "undefined") return;
  let es;
  try { es = CABLE.es = new EventSource(CABLE_ADRESSE); } catch (e) { CABLE.etat = "impossible : " + e; return; }
  CABLE.etat = "je cherche le câble…";
  es.onopen = () => { CABLE.etat = "relié au câble"; noteBT("câble : relié (" + CABLE_ADRESSE + ")"); };
  es.onerror = () => { COMMANDE_CABLE.disponible = false; COMMANDE_CABLE.confirme = null; COMMANDE_CABLE.tConfirme = null; COMMANDE_CABLE.accepte = null; if (++CABLE.essais === 1 || CABLE.essais % 20 === 0) noteBT("câble : pas de réponse (le programme du câble tourne-t-il ? permission de Chrome ?)");
    CABLE.etat = "pas de réponse du câble (ouvre le jeu par l'icône télé, et Autoriser dans Chrome)";
    // (1/12, 1er essai de Kiki) refusé avant qu'il touche « Autoriser » : EventSource abandonne pour de bon (fermé) ; on réessaie toutes les 3 s
    if (es.readyState === 2) { es.close(); if (CABLE.es === es) CABLE.es = null; setTimeout(brancherCable, 3000); } };
  es.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch (x) { return; }
    if (m.k === "pilote") {
      COMMANDE_CABLE.disponible = m.version === 1 || m.version === 2;
      COMMANDE_CABLE.seance = m.version === 2;
    }
    else if (m.k === "d2" && Number.isInteger(m.niv) && m.niv >= 1 && m.niv <= 32) {
      if (m.niv !== COMMANDE_CABLE.confirme) noteBT("niveau D2 " + m.niv + " · séance " + S.t.toFixed(2) + " s");
      COMMANDE_CABLE.confirme = m.niv; COMMANDE_CABLE.tConfirme = performance.now();
    }
    else if (m.k === "d1") {
      cableTrame(m);
      if (veloParCable()) {
        BT.vu = CABLE.vu; BT.cadence = CABLE.arret ? 0 : CABLE.cad || (CABLE.periode ? 60 / CABLE.periode : 50);
        BT.puissance = Math.round(tableNiveau(COMMANDE_CABLE.niveau) * Math.pow(BT.cadence, 1.75));
        BT.wattsVus = true;
        if (m.coeur > 0) coeurDuVelo(m.coeur);
      }
    }
    else if (m.k === "etat") { CABLE.etat = "câble : " + m.msg; noteBT("câble : " + m.msg); }
    else if (m.k === "e8" && veloParCable() && S.mode && !S.pause && !document.hidden && (m.b === 1 || m.b === 2)) changerVitesse(m.b === 1 ? 1 : -1);
    else if (m.k === "e8") noteBT("câble : bouton " + (m.b === 1 ? "+" : "−") + " du guidon"); };
}
/* le faux câble : les tours de pédale du faux vélo (__faux), une trame par seconde, comme le vrai */
function fauxCable(recevoir = cableTrame) {
  let tours = 0, frac = 0;
  setInterval(() => { const F = window.__faux; if (!F || !F.connecte) return;
    frac += (F.cadence || 0) / 60; const n = Math.floor(frac); frac -= n; tours += n;
    recevoir({k: "d1", tours, cad: Math.round(F.cadence || 0)}); }, 1000);
  CABLE.etat = "faux câble";
}
setTimeout(brancherCable, 0);
