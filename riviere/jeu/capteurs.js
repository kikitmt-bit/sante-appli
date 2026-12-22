/* ============ les capteurs Bluetooth : un home trainer, un rameur ou un elliptique connecté, une ceinture cardio ============ */
// Le navigateur (Chrome, Edge ; pas Safari) parle directement à l'appareil : rien à installer. Au menu : « Relier un capteur Bluetooth ».
// Ce qu'on sait lire (les services standards, ceux que parlent presque tous les appareils connectés) :
//   FTMS (Fitness Machine)  un vélo d'appartement ou home trainer (vitesse, cadence, puissance), un rameur (coups, allure), un elliptique
//   Cycling Power           un capteur de puissance seul (pédalier, home trainer simple)
//   Cycling Speed & Cadence un capteur de cadence
//   Heart Rate              une ceinture cardio (elle remplace le cœur de la montre)
// Un home trainer qui se pilote (FTMS) reçoit la PENTE du circuit : ça durcit dans les côtes, comme sur Zwift (« difficulte » : 100 % par défaut depuis les vitesses du 30/11).
// Avec une puissance (des watts), la vitesse vient de la physique : ton poids, la pente, l'air. Une côte ralentit pour de vrai,
// et le décor ne triche plus avec la pente (MACHINE.physique). Sans capteur, en essai : « Auto » pédale à 150 watts.
// ÉCRIT SANS APPAREIL SOUS LA MAIN (12/11) : à essayer sur un vrai home trainer. La lecture des trames se contrôle sans appareil : window.__trames().
// (28/11, le vélo DKN de Kiki : un vélo d'appartement à écran Android, appli iConsole+, qui parle FTMS) on ne sait pas encore ce qu'il accepte :
// la pente (simulation), seulement un niveau de résistance (32 niveaux), ou rien du tout. Alors on lui demande ce qu'il sait faire (Fitness
// Machine Feature), on écoute ses réponses (il dit oui, non, ou « pas permis »), on essaie la pente, sinon la résistance, sinon on lit
// seulement (BT.pilote = "pente", "resistance" ou null). Tout se voit et s'essaie dans « Tester le vélo » (jeu/velo_test.js, ?test_velo=1).
const BT = {appareil: null, faux: false, rebranche: false, file: null, nom: "", etat: "", puissance: null, cadence: null, vitesse: null, coeur: 0, vu: 0, ctrl: null, pente: null, envoi: 0, coups: null, v: 0, difficulte: clamp(+lireReglage("riviere_durete", 1), 0, 1),
  pilote: null, ftms: null, resistance: null, distance: null, wattsVus: false, cible: null, dernierOrdre: 0, journal: [], trames: {}, lus: [], infos: {}, bloque: false, reponses: 0, resEnc: null};
const RESULTATS = {0: "pas de réponse", 1: "d'accord", 2: "il ne sait pas faire", 3: "valeur refusée", 4: "il n'a pas réussi", 5: "pas permis (il faut prendre la main)", "-1": "écriture impossible"};
const OPS = {0x00: "prendre la main", 0x01: "remise à zéro", 0x04: "résistance", 0x05: "puissance", 0x07: "démarrer", 0x08: "arrêter", 0x11: "pente"};
const hexDV = d => Array.from({length: d.byteLength}, (_, k) => d.getUint8(k).toString(16).padStart(2, "0")).join(" ");
function noteBT(txt) { const h = new Date(), z = x => String(x).padStart(2, "0"); BT.journal.push(z(h.getHours()) + ":" + z(h.getMinutes()) + ":" + z(h.getSeconds()) + "  " + txt); if (BT.journal.length > 300) BT.journal.shift(); }
const STATS_ORDRES = {envoyes: 0, ok: 0, refus: 0, sansReponse: 0, echecs: 0, relances: 0};   // (30/11) pour le rapport du vélo
/* le Bluetooth est-il permis dans ce cadre ? (l'appli Streamlit dit au navigateur ce qu'un cadre a le droit de faire ; le Bluetooth n'est pas dans sa liste) */
function btBloque() { try { const fp = document.featurePolicy; return !!fp && fp.features().includes("bluetooth") && !fp.allowsFeature("bluetooth"); } catch (e) { return false; } }
const BT_OK = (() => { try { return !!navigator.bluetooth; } catch (e) { return false; } })();
const S16 = (d, o) => d.getInt16(o, true), U16 = (d, o) => d.getUint16(o, true), U24 = (d, o) => d.getUint8(o) | d.getUint8(o + 1) << 8 | d.getUint8(o + 2) << 16;

/* la lecture des trames : chaque appareil n'envoie que les champs que ses drapeaux annoncent, dans l'ordre de la norme */
function lireVelo(d) {   // FTMS, Indoor Bike Data (0x2AD2)
  BT.brutVelo = hexDV(d);   // (30/11) la trame telle quelle, pour le rapport du vélo
  const f = U16(d, 0), o = {}; let i = 2;
  if (!(f & 1)) { o.vitesse = U16(d, i) * .01 / 3.6; i += 2; }
  if (f & 2) i += 2;
  if (f & 4) { o.cadence = U16(d, i) * .5; i += 2; }
  if (f & 8) i += 2;
  if (f & 16) { o.distance = U24(d, i); i += 3; }
  if (f & 32) { o.resistance = S16(d, i); i += 2; }
  if (f & 64) { o.puissance = S16(d, i); i += 2; }
  if (f & 128) i += 2;
  if (f & 256) i += 5;
  if (f & 512) { o.coeur = d.getUint8(i); i += 1; }
  return o;
}
function lireRameur(d) {   // FTMS, Rower Data (0x2AD1)
  const f = U16(d, 0), o = {}; let i = 2;
  if (!(f & 1)) { o.cadence = d.getUint8(i) * .5; o.coups = U16(d, i + 1); i += 3; }
  if (f & 2) i += 1;
  if (f & 4) i += 3;
  if (f & 8) { const p = U16(d, i); if (p > 0 && p < 2000) o.vitesse = 500 / p; i += 2; }
  if (f & 16) i += 2;
  if (f & 32) { o.puissance = S16(d, i); i += 2; }
  if (f & 64) i += 2;
  if (f & 128) i += 2;
  if (f & 256) i += 5;
  if (f & 512) { o.coeur = d.getUint8(i); i += 1; }
  return o;
}
function lireElliptique(d) {   // FTMS, Cross Trainer Data (0x2ACE) : trois octets de drapeaux
  const f = U24(d, 0), o = {}; let i = 3;
  if (!(f & 1)) { o.vitesse = U16(d, i) * .01 / 3.6; i += 2; }
  if (f & 2) i += 2;
  if (f & 4) i += 3;
  if (f & 8) { o.cadence = U16(d, i) / 2; i += 4; }      // des pas par minute : deux pas = un tour
  if (f & 16) { o.coups = Math.floor(U16(d, i) * .1); i += 2; }
  if (f & 32) i += 4;
  if (f & 64) i += 4;
  if (f & 128) i += 2;
  if (f & 256) { o.puissance = S16(d, i); i += 2; }
  return o;
}
const TOURS_BT = {n: null, t: null};
function lirePuissance(d) {   // Cycling Power Measurement (0x2A63) : les watts, et la cadence si le pédalier la donne
  const f = U16(d, 0), o = {puissance: S16(d, 2)}; let i = 4;
  if (f & 1) i += 1;
  if (f & 4) i += 2;
  if (f & 16) i += 6;
  if (f & 32) { const n = U16(d, i), t = U16(d, i + 2); o.cadence = cadenceTours(n, t); }
  return o;
}
function lireCadence(d) {   // Cycling Speed and Cadence (0x2A5B)
  const f = d.getUint8(0), o = {}; let i = 1;
  if (f & 1) i += 6;
  if (f & 2) o.cadence = cadenceTours(U16(d, i), U16(d, i + 2));
  return o;
}
function cadenceTours(n, t) {   // des tours comptés et l'instant du dernier (en 1/1024 s) : la cadence entre deux trames
  const T = TOURS_BT; let c;
  if (T.n !== null && t !== T.t) { const dn = (n - T.n + 65536) % 65536, dt = ((t - T.t + 65536) % 65536) / 1024; if (dt > 0 && dn < 20) c = dn / dt * 60; }
  if (t !== T.t || T.n === null) { T.n = n; T.t = t; }
  return c;
}
const lireCoeur = d => ({coeur: d.getUint8(0) & 1 ? U16(d, 1) : d.getUint8(1)});

/* une mesure arrive : on garde ce qu'elle apporte ; un rameur connecté compte ses coups lui-même */
/* (30/11, 2e essai de Kiki : « 7 secondes entre le moment où j'arrête de pédaler et le personnage qui s'arrête ») son vélo, quand on arrête de
   pédaler, répète EXACTEMENT sa dernière cadence (et sa vitesse, qui en vient) pendant 6-7 s, puis tombe à 0 ; ses watts, eux, suivent encore le
   niveau de résistance (sa table cadence × niveau : trames brutes du 3e essai). En pédalant pour de vrai, la même cadence (au demi-tour près)
   revient au plus 4-5 fois de suite (3 séances : 11 fois 4 ou 5 de suite en 22 min, 0 fois 6, hors arrêts). Donc : 5 mesures identiques = arrêt
   (BT.figee : cadence et watts à 0 pour le jeu, jusqu'à ce qu'une mesure change), repéré ~4-5 s après l'arrêt. Plus vite : il faudra le câble
   (riviere/VELO-PLAN.md, « le système hybride »). Le « petit test de résistance » d'avant est retiré : inutile (les watts bougent aussi à
   l'arrêt) et il durcissait au hasard. */
function repetitionVelo(o) {
  if (o.cadence === undefined) return false;
  const cle = o.cadence + "/" + (o.vitesse === undefined ? "" : o.vitesse.toFixed(3));
  BT.nRep = o.cadence > 0 && cle === BT.cleVelo ? (BT.nRep || 0) + 1 : 0; BT.cleVelo = cle;
  BT.figee = BT.nRep >= 4;
  return BT.figee;
}
/* (30/11, banc d'essai) les watts du vélo DKN ne sont pas mesurés : c'est sa table, W = (0,040 + 0,00482 × niveau) × cadence^1,75 (1 % près sur
   290 trames), calculée avec le niveau de la SECONDE D'AVANT : une seconde de retard à chaque changement de niveau. On les remet au niveau en cours
   (même cadence, rapport des deux niveaux dans sa table) : la vitesse du jeu réagit une seconde plus tôt. Seulement pour ce vélo (iConsole+) et le faux. */
const tableNiveau = n => .040 + .00482 * n;
function wattsAJour(w, niv) {
  if (!(BT.faux || /iconsole/i.test(BT.nom || "")) || !(niv > 0) || !(BT.nivW > 0) || niv === BT.nivW) return w;
  return Math.round(w * tableNiveau(niv) / tableNiveau(BT.nivW));
}
function mesureBT(o) {
  BT.vu = performance.now();
  if (typeof bancTrame === "function") bancTrame(o);   // (30/11) le banc d'essai du vélo (velo_test.js) note chaque trame telle quelle
  // (1/12, étape 2 du plan du vélo) sur l'écran du vélo, le câble dit plus tôt si tu pédales (jeu/cable.js) : il passe avant la répétition
  const rep = !BT.reel && repetitionVelo(o); cableTrameBT(o, rep);
  if (cableActif()) o = cableCorrige(o);
  else if (rep) { o = Object.assign({}, o, {cadence: 0, puissance: 0}); if (!BT.figeeVue) { BT.figeeVue = true; noteBT("le vélo répète ses chiffres : tu as arrêté de pédaler"); } } else BT.figeeVue = false;
  if (o.resistance !== undefined) BT.nivW = BT.resistance === null ? o.resistance : BT.resistance;   // le niveau de la seconde d'avant : celui de ses watts
  if (o.puissance !== undefined) { BT.puissance = (BT.reel ? BT.etalon : 1) * Math.max(0, wattsAJour(o.puissance, o.resistance !== undefined ? o.resistance : BT.resistance)); if (o.puissance > 0) BT.wattsVus = true; }
  if (o.distance !== undefined) BT.distance = o.distance;
  if (o.resistance !== undefined) {   // le niveau a bougé sans qu'on l'ait demandé : un bouton + ou − du guidon (on le note, pour le test)
    if (BT.resistance !== null && o.resistance !== BT.resistance && performance.now() - BT.dernierOrdre > 3000) noteBT("le niveau de résistance a changé tout seul : " + BT.resistance + " → " + o.resistance + " (bouton du guidon ?)");
    if (o.resistance !== BT.resistance) { BT.tNiv = BT.h || 0; BT.penteNiv = BT.pente; }
    BT.resistance = o.resistance;
  }
  if (o.cadence !== undefined) BT.cadence = o.cadence;
  if (o.vitesse !== undefined) BT.vitesse = o.vitesse;
  if (o.coeur) coeurDuVelo(o.coeur);
  if (o.coups !== undefined && !MACHINE.continu) {
    if (BT.coups !== null && o.coups > BT.coups && o.coups - BT.coups < 6) { S.auto = false; majAuto(); for (let k = BT.coups; k < o.coups; k++) coup(.6); }
    BT.coups = o.coups;
  }
}

/* relier : le navigateur montre sa liste d'appareils, on s'abonne à tout ce que l'appareil choisi sait dire.
   (16/11, étape 8 du plan, lot 2) le branchement est à part (brancher) : il sert aussi à rebrancher un appareil qui a décroché (perdu),
   et au faux home trainer (fauxHomeTrainer), qui passe exactement par le même chemin qu'un vrai. */
const attendreMs = ms => new Promise(r => setTimeout(r, ms));
/* ce que la machine dit savoir faire (Fitness Machine Feature, 0x2ACC) et ses plages (résistance 0x2AD6, puissance 0x2AD8), en dixièmes pour la résistance */
async function lireFTMS(svc) {
  const o = {champs: null, cibles: null, resist: null, puiss: null};
  const lire = async c => { try { return await (await svc.getCharacteristic(c)).readValue(); } catch (e) { return null; } };
  const f = await lire(0x2ACC); if (f && f.byteLength >= 8) { o.champs = f.getUint32(0, true); o.cibles = f.getUint32(4, true); }
  const r = await lire(0x2AD6); if (r && r.byteLength >= 6) o.resist = {min: S16(r, 0), max: S16(r, 2), pas: U16(r, 4) || 1};
  const w = await lire(0x2AD8); if (w && w.byteLength >= 6) o.puiss = {min: S16(w, 0), max: S16(w, 2), pas: U16(w, 4) || 1};
  return o;
}
/* l'appareil répond à chaque ordre (0x80, l'ordre, le résultat) : on attend sa réponse, 2,5 s au plus ; un seul ordre à la fois (deux écritures à la
   fois : le Bluetooth refuse la seconde). commander() rend le résultat : 1 = d'accord, 0 = pas de réponse (voir RESULTATS). */
const ATTENTES = [];
function reponseCtrl(d) {
  if (d.byteLength < 3 || d.getUint8(0) !== 0x80) return;
  const op = d.getUint8(1), r = d.getUint8(2); BT.reponses++;
  noteBT("← " + (OPS[op] || "ordre " + op) + " : " + (RESULTATS[r] || "code " + r) + "  [" + hexDV(d) + "]");
  const i = ATTENTES.findIndex(a => a.op === op); if (i >= 0) ATTENTES.splice(i, 1)[0].fin(r);
}
const STATUTS = {0x01: "remis à zéro", 0x02: "arrêté ou en pause (sur le vélo)", 0x03: "arrêté par la clé de sécurité", 0x04: "démarré (sur le vélo)", 0x07: "résistance visée changée", 0x08: "puissance visée changée",
  0x12: "pente reçue", 0x15: "cadence visée changée", 0xFF: "il nous reprend la main"};
function statutFTMS(d) {   // Fitness Machine Status (0x2ADA) : ce que la machine annonce d'elle-même
  const op = d.getUint8(0); noteBT("statut : " + (STATUTS[op] || "code " + op) + "  [" + hexDV(d) + "]");
  if (op === 0xFF && BT.ctrl) { BT.ctrl = null; BT.pilote = null; noteBT("plus de pilotage : le vélo a repris la main"); }
}
function commander(octets, attente = 2500) {
  const c = BT.ctrlC; if (!c) return Promise.resolve(-1);
  const op = octets[0], bytes = new Uint8Array(octets); BT.enCours = (BT.enCours || 0) + 1;
  // (29/11, vélo DKN) sa réponse arrive avant que l'écriture soit finie : l'ordre suivant partait trop tôt (« GATT operation already in progress »,
  // la pente refusée au branchement). On attend donc l'écriture ET la réponse ; et si le Bluetooth est encore occupé, on réessaie (3 fois, 250 ms).
  // (30/11, 2e essai éclair) deux ordres de réglage à moins d'une seconde l'un de l'autre : le second peut être perdu (2 fois sur 4, il n'a été
  // appliqué qu'au renvoi 3 s plus tard). Un ordre de pente, de résistance ou de watts attend donc qu'une seconde soit passée depuis le précédent
  // (une vitesse passée juste après un ordre de la route : 1 s au pire, au lieu de 3)
  const reglage = op === 0x11 || op === 0x04 || op === 0x05;
  const p = (BT.file || Promise.resolve()).then(() => reglage ? attendreMs(Math.max(0, 1000 - (performance.now() - (BT.tReglage || 0)))) : null).then(() => new Promise(fin => {
    if (reglage) BT.tReglage = performance.now();
    let rep = null, ecrit = false, fini = false;
    const finir = r => { if (fini) return; fini = true; clearTimeout(t); fin(r); };
    const a = {op, fin: r => { rep = r; if (ecrit) finir(r); }}; ATTENTES.push(a); BT.dernierOrdre = performance.now();
    const t = setTimeout(() => { const i = ATTENTES.indexOf(a); if (i >= 0) { ATTENTES.splice(i, 1); noteBT("← " + (OPS[op] || "ordre " + op) + " : pas de réponse"); } finir(rep !== null ? rep : 0); }, attente);
    const ecrire = n => c.writeValue(bytes).then(() => { ecrit = true; noteBT("→ " + (OPS[op] || "ordre " + op) + "  [" + hexDV(new DataView(bytes.buffer)) + "]"); if (rep !== null) finir(rep); })
      .catch(e => { const m = String(e && e.message || e);
        if (n < 3 && /in progress|busy|occup/i.test(m)) { setTimeout(() => ecrire(n + 1), 250); return; }
        const i = ATTENTES.indexOf(a); if (i >= 0) ATTENTES.splice(i, 1); noteBT("→ " + (OPS[op] || "ordre " + op) + " : écriture impossible (" + m + ")"); finir(-1); });
    ecrire(0);
  }));
  STATS_ORDRES.envoyes++;
  p.then(r => { BT.enCours--; if (r === 1) STATS_ORDRES.ok++; else if (r === 0) STATS_ORDRES.sansReponse++; else if (r === -1) STATS_ORDRES.echecs++; else STATS_ORDRES.refus++; }, () => { BT.enCours--; STATS_ORDRES.echecs++; });
  BT.file = p.catch(() => {}); return p;
}
/* les ordres, octet par octet (norme FTMS) */
// (30/11, banc d'essai) son vélo DKN IGNORE une pente de 0 % pile (sans frottements) : il dit « d'accord » et garde sa résistance (figée jusqu'à
// 20 s au 3e essai) ; l'essai éclair : une descente (−1 %) aussi (resté au niveau 13). Jamais 0 ni moins : 0,1 % au moins (~5 W, le niveau 1,
// le plus léger qu'il ait : une descente n'y perd rien)
const ordrePente = (centiemes, nu) => { if (!BT.reel && !(centiemes >= 10)) centiemes = 10; const b = new DataView(new ArrayBuffer(7)); b.setUint8(0, 0x11); b.setInt16(1, 0, true); b.setInt16(3, centiemes, true); b.setUint8(5, nu ? 0 : 50); b.setUint8(6, nu ? 0 : 51); return Array.from(new Uint8Array(b.buffer)); };   // vent 0, pente, roulement 0,005, air 0,51 ; (30/11) nu : sans frottements, les vitesses (jambesMaj) calculent tout
const ordrePuissance = w => [0x05, w & 255, (w >> 8) & 255];
// la résistance : la norme dit un octet (en dixièmes), certains appareils en attendent deux ; on essaie l'un, puis l'autre s'il refuse la valeur
const ordreResistance = (dixiemes, enc) => enc === "s16" ? [0x04, dixiemes & 255, (dixiemes >> 8) & 255] : [0x04, clamp(dixiemes, 0, 255)];
const plageResistance = () => (BT.ftms && BT.ftms.resist) || {min: 10, max: 320, pas: 10};   // sans plage lue : 32 niveaux (le vélo DKN)
async function envoyerResistance(dixiemes) {
  const R = plageResistance(); dixiemes = clamp(Math.round(dixiemes / R.pas) * R.pas, R.min, R.max);
  const essais = BT.resEnc ? [BT.resEnc] : R.max > 255 ? ["s16", "u8"] : ["u8", "s16"];
  let r = 0;
  for (const enc of essais) { r = await commander(ordreResistance(dixiemes, enc)); if (r === 1) { BT.resEnc = enc; break; } if (r !== 3) break; }
  if (r === 1) BT.cible = dixiemes;
  return r;
}
/* prendre la main, puis choisir comment piloter : la pente si le vélo la prend, sinon un niveau de résistance, sinon on lit seulement */
async function prendreLaMain() {
  BT.pilote = null; BT.resEnc = null; BT.cible = null;
  const r0 = await commander([0x00]);
  if (r0 === -1) return "lecture seule (il refuse qu'on lui écrive)";
  if (r0 !== 1 && r0 !== 0) { noteBT("il refuse qu'on le pilote : on lit seulement"); return "lecture seule (" + (RESULTATS[r0] || r0) + ")"; }
  BT.ctrl = BT.ctrlC;
  await commander([0x07], 1500);   // « démarrer » : certains vélos n'obéissent qu'après
  const cibles = BT.ftms && BT.ftms.cibles, connu = cibles !== null && cibles !== undefined;
  if (!connu || cibles & 1 << 13) {
    const r = await commander(ordrePente(0));
    if (r === 1 || (r === 0 && !BT.reponses && !(connu && cibles & 4))) { BT.pilote = "pente"; BT.pente = 0; return r === 1 ? "pente pilotée" : "pente envoyée (sans réponse du vélo)"; }
  }
  if (!connu || cibles & 4) {
    const R = plageResistance(), r = await envoyerResistance(R.min + (R.max - R.min) * .25);
    if (r === 1 || (r === 0 && !BT.reponses)) { BT.pilote = "resistance"; return r === 1 ? "résistance pilotée" : "résistance envoyée (sans réponse du vélo)"; }
  }
  noteBT("ni la pente ni la résistance ne passent : on lit seulement");
  return "lecture seule";
}
/* relier : le navigateur montre sa liste d'appareils, on s'abonne à tout ce que l'appareil choisi sait dire.
   (16/11, étape 8 du plan, lot 2) le branchement est à part (brancher) : il sert aussi à rebrancher un appareil qui a décroché (perdu),
   et au faux home trainer (fauxHomeTrainer), qui passe exactement par le même chemin qu'un vrai. */
async function brancher(app) {
  const serveur = await app.gatt.connect(), lus = [];
  BT.ctrl = BT.ctrlC = null; BT.pente = null; BT.pilote = null; BT.file = Promise.resolve(); BT.trames = {}; BT.reponses = 0; ATTENTES.length = 0;
  const ecouter = async (service, carac, lire, nom) => {
    try { const c = await (await serveur.getPrimaryService(service)).getCharacteristic(carac);
      c.addEventListener("characteristicvaluechanged", e => { if (BT.appareil !== app) return; const d = e.target.value, T = BT.trames[nom] = BT.trames[nom] || {n: 0};
        T.n++; T.brut = hexDV(d); try { const o = lire(d); T.lu = o; mesureBT(o); } catch (x) { T.erreur = String(x); } });
      await c.startNotifications(); lus.push(nom); return true; } catch (e) { return false; }
  };
  const tacx = await brancherTacx(app, serveur, ecouter);   // (16/12) jeu/tacx.js : s'il parle FE-C, FTMS ne sert pas
  if (!tacx) { await ecouter(0x1826, 0x2AD2, lireVelo, "vélo"); await ecouter(0x1826, 0x2AD1, lireRameur, "rameur"); await ecouter(0x1826, 0x2ACE, lireElliptique, "elliptique"); }
  if (!lus.includes("vélo")) await ecouter(0x1818, 0x2A63, siPasFEC(lirePuissance), "puissance");
  await ecouter(0x1816, 0x2A5B, siPasFEC(lireCadence), "cadence"); await ecouter(0x180D, 0x2A37, lireCoeur, "cœur");
  let svc = null; if (!tacx) try { svc = await serveur.getPrimaryService(0x1826); } catch (e) {}
  BT.ftms = svc ? await lireFTMS(svc) : null;
  if (svc) {
    try { const st = await svc.getCharacteristic(0x2ADA); st.addEventListener("characteristicvaluechanged", e => { if (BT.appareil === app) statutFTMS(e.target.value); }); await st.startNotifications(); } catch (e) {}
    try { const c = await svc.getCharacteristic(0x2AD9);   // le point de commande : on y écrit, il répond
      c.addEventListener("characteristicvaluechanged", e => { if (BT.appareil === app) reponseCtrl(e.target.value); });
      await c.startNotifications().catch(() => noteBT("le point de commande ne répond pas (pas d'indications)")); BT.ctrlC = c; } catch (e) { BT.ctrlC = null; }
  }
  try {   // qui il est (Device Information) : pour le rapport du test
    const di = await serveur.getPrimaryService(0x180A), dec = new TextDecoder();
    for (const [c, k] of [[0x2A29, "fabricant"], [0x2A24, "modèle"], [0x2A25, "série"], [0x2A26, "micrologiciel"], [0x2A27, "matériel"], [0x2A28, "logiciel"]])
      try { BT.infos[k] = dec.decode(await (await di.getCharacteristic(c)).readValue()).replace(/\0/g, "").trim(); } catch (e) {}
  } catch (e) {}
  if (BT.ctrlC) lus.push(await prendreLaMain()); else if (tacx) lus.push(BT.ctrl ? "pente pilotée" : "lecture seule");
  BT.lus = lus.slice(); noteBT("relié : " + (lus.join(", ") || "rien de lisible"));
  return lus;
}
async function relierCapteur(faux, tous) {
  if (!faux && !BT_OK) { BT.etat = "Ce navigateur ne sait pas parler en Bluetooth (essaie Chrome ou Edge)."; return false; }
  if (!faux && btBloque()) return bluetoothBloque();
  const SERVICES = [0x1826, 0x1818, 0x1816, 0x180D], EN_PLUS = [0x180A, 0x180F, TACX_SERVICE];
  try {
    BT.etat = faux ? "" : "Choisis ton appareil…";
    const app = faux ? fauxHomeTrainer() : await navigator.bluetooth.requestDevice(tous ? {acceptAllDevices: true, optionalServices: SERVICES.concat(EN_PLUS)}
      : {filters: SERVICES.map(s => ({services: [s]})).concat({namePrefix: "Tacx"}), optionalServices: SERVICES.concat(EN_PLUS)});
    BT.etat = "Connexion à " + (app.name || "l'appareil") + "…"; noteBT("connexion à " + (app.name || "un appareil sans nom") + "…");
    BT.appareil = app; BT.faux = !!faux; BT.infos = {}; BT.wattsVus = false; BT.resistance = BT.distance = BT.nivW = null;   // (avant le branchement : les mesures d'un autre appareil sont ignorées)
    const lus = await brancher(app);
    app.addEventListener("gattserverdisconnected", () => perdu(app));
    BT.nom = app.name || "Appareil"; BT.etat = lus.length ? BT.nom + " relié : " + lus.join(", ") + "." : BT.nom + " ne donne rien que je sache lire.";
    if (!lus.length) BT.appareil = null;
    return lus.length > 0;
  } catch (e) {
    BT.appareil = null;
    if (e && e.name === "SecurityError" && !faux) return bluetoothBloque(e);
    BT.etat = e && e.name === "NotFoundError" ? "Aucun appareil choisi." : "Connexion impossible : " + (e && e.message || e); noteBT(BT.etat); return false;
  }
}
/* (28/11) le Bluetooth interdit dans le cadre de l'appli : on ajoute « bluetooth » à ce que le cadre permet et on recharge le jeu (une fois) ;
   si c'est encore interdit (l'appli elle-même est dans un cadre qui l'interdit), on ouvre le jeu dans son propre onglet (ouvrirDansOnglet). */
function bluetoothBloque(e) {
  BT.bloque = true; noteBT("Bluetooth interdit ici" + (e ? " (" + e.message + ")" : ""));
  let essaye = false; try { essaye = sessionStorage.getItem("riviere_bt_permis") === "1"; } catch (x) {}
  try { const f = window.frameElement;
    if (f && !essaye && !/bluetooth/.test(f.getAttribute("allow") || "")) {
      sessionStorage.setItem("riviere_bt_permis", "1"); f.setAttribute("allow", (f.getAttribute("allow") || "") + "; bluetooth");
      BT.etat = "Je demande le Bluetooth à l'appli et je recharge le jeu…"; setTimeout(relancer, 300); return false;
    } } catch (x) {}
  BT.etat = "L'appli interdit le Bluetooth au jeu. Ouvre le jeu dans son propre onglet (bouton ci-dessous) : là, il a le droit.";
  return false;
}
function ouvrirDansOnglet() {
  let html = null; try { html = window.frameElement && window.frameElement.srcdoc; } catch (e) {}
  if (!html) { BT.etat = "Je n'arrive pas à ouvrir le jeu à part : ouvre l'appli directement dans Chrome."; return false; }
  const url = URL.createObjectURL(new Blob([html], {type: "text/html"})), w = window.open(url, "_blank");
  if (!w) { BT.etat = "Chrome a bloqué le nouvel onglet : autorise les fenêtres de cette page, puis réessaie."; return false; }
  return true;
}
/* l'appareil a décroché (Bluetooth capricieux, home trainer qui se met en veille) : on le rebranche tout seul, 6 essais en ~40 s ; pendant ce temps
   la séance continue (sans capteur, plus rien n'avance). Rien n'est perdu : le temps et les mètres déjà faits restent. */
async function perdu(app) {
  if (BT.appareil !== app || BT.rebranche) return;
  BT.rebranche = true; BT.ctrl = BT.ctrlC = BT.fec = null; BT.pilote = null; BT.puissance = BT.vitesse = BT.cadence = null; S.capteur = false; noteBT("décroché");
  if (S.mode) annoncer("VÉLO DÉCROCHÉ… JE LE REBRANCHE");
  for (let k = 0; k < 6 && BT.appareil === app; k++) {
    BT.etat = BT.nom + " a décroché : nouvel essai (" + (k + 1) + " sur 6)…";
    await attendreMs(1000 * Math.min(8, 2 ** k));
    try { const lus = await brancher(app); BT.etat = BT.nom + " relié de nouveau : " + lus.join(", ") + "."; BT.rebranche = false; if (S.mode) annoncer("VÉLO RELIÉ"); return true; } catch (e) {}
  }
  BT.rebranche = false; BT.appareil = null; BT.etat = BT.nom + " ne répond plus : relie-le de nouveau (Réglages, Capteur Bluetooth).";
  return false;
}
/* la pente envoyée à un home trainer SANS cadence connue (on ne peut pas simuler de vitesses) : la moyenne des 8 prochains mètres (il met une seconde
   à durcir), × la dureté choisie au menu, les descentes à moitié (un home trainer ne pousse pas), entre −8 et +20 % */
function penteTrainer(s) {
  let m = 0; for (let k = 0; k < 8; k++) m += PISTE.PENTE[idx(s + k)];
  let g = m / 8 * 100 * BT.difficulte; if (g < 0) g *= .5;
  return Math.round(clamp(g, -8, 20) * 10) * 10;
}
/* Développement en mètres par tour. (22/12, Kiki : « de la moulinette en vitesse 1 ») 16 rapports : la 1re à 1,5 m (62 tr/min à 120 W dans 9 %, entre un
   vélo de route et un VTT), puis ~14 % entre deux, comme une vraie cassette ; de plus grands pas vers le haut, pour appuyer encore dans une descente à
   70 km/h. Pourquoi 16 et pas 30 : riviere/CAPTEUR.md, « Combien de rapports ». */
const RESISTANCE = "22/12";   // la version des sensations, écrite dans chaque rapport : la changer dès que jambesMaj ou les rapports changent
const DEVELOPPEMENTS = [1.5, 1.74, 2, 2.28, 2.59, 2.94, 3.34, 3.8, 4.34, 5, 5.8, 6.8, 8.05, 9.65, 11.7, 14.2];
const BOITE = {n: DEVELOPPEMENTS.length, depart: 6, min: DEVELOPPEMENTS[0], max: DEVELOPPEMENTS[DEVELOPPEMENTS.length - 1]};
const developpement = k => DEVELOPPEMENTS[k - 1];
const JAMBES = {actif: false, engage: false, accroche: 0, vj: 0, pr: 0, pf: 0, pw: 0, pc: 0, pcL: 0, cadL: 0, tPed: 0, gain: clamp(+lireReglage("riviere_velo_gain", 1) || 1, .3, 4),
  boitier: 75, lignes: [], tLigne: -1, envoye: null, pref: 120, elan: false, cad: 0, dev: 0, cadA: 0, cadB: 0, tSaut: 9, cor: 0};
BT.braquet = BOITE.depart;
function aspirationVelo() {
  const derriere = d => d > 0 && d < 10 ? .28 * Math.min(1, d) * (1 - d / 10) : 0;   // d : à combien de mètres devant il roule
  if (typeof AMI !== "undefined" && AMI.route) return AMI.vu ? derriere(AMI.ecart) * clamp(AMI.ecart - 1, 0, 1) : 0;   // de front : rien ; dans sa roue : à l'abri. L'ami (tilleuls19/ami.js)
  if (RIVAUX.t0 === null || !RIVAUX.liste.length) return 0;
  if (PISTE.NF && FOURCHES.liste.some(f => VOIES.prise[f.nf] && ecart(S.s, f.v.a) >= 0 && ecart(f.v.b, S.s) >= 0)) return 0;
  const position = (BOUCLE ? Math.max(0, S.tour - 1) * TOUR_VRAI : 0) + vrai(S.s);
  let abri = 0;
  for (const rival of RIVAUX.liste) {
    if (!BOUCLE && rival.vr >= TOUR_VRAI) continue;
    const distance = (rival.vr - position) / MACHINE.allure;
    abri = Math.max(abri, derriere(distance));
  }
  return abri;
}
function forceRoute(v, pente, abri = 0) {
  const poidsNormal = (MACHINE.masse || 85) * 9.81 / Math.sqrt(1 + pente * pente);
  return poidsNormal * (pente + .005) + .5 * 1.2 * .32 * (1 - abri) * v * v;
}
const puissanceRoute = (v, pente) => Math.max(0, forceRoute(v, pente) * v);
// Le câble démarre sur la pente sous la roue. Le réglage historique reste disponible pour FTMS.
function lireDelaiVelo(nom, defaut) {
  const brut = PARAMS.get(nom);
  if (brut === null || brut.trim() === "") return defaut;
  const secondes = Number(brut);
  return Number.isFinite(secondes) ? clamp(secondes, 0, 4) : defaut;
}
const DELAI_VELO = lireDelaiVelo("delai_velo", 1.5);
const DELAI_CABLE = lireDelaiVelo("delai_cable", 0);
const delaiResistance = () => veloParCable() ? DELAI_CABLE : DELAI_VELO;
function penteRessentie(s) {
  const pente = PISTE.PENTE[idx(s)];
  return pente > 0 ? pente * BT.difficulte : pente;
}
const pedalageReel = () => !JAMBES.actif ? null : BT.reel && JAMBES.engage && !(BT.cadence > 15) ? {cad: 70, engage: true} : {cad: BT.cadence || 0, engage: (BT.cadence || 0) > 12};   // (30/11) dès que tu pédales, il pédale (même si la roue va plus vite que tes jambes)   // pour le dessin (velo.js, cycliste_sprite.js) : les pédales à ta vraie cadence
function changerVitesse(k) {
  const n = (veloParCable() || BT.pilote && !BT.reel) && BT.cadence !== null ? BOITE.n : 0, b = clamp(BT.braquet + k, 1, n || 1); if (!n || b === BT.braquet) return;
  BT.braquet = b; BT.envoi = 0; majVitesses(); noteBT("séance " + S.t.toFixed(2) + " s · vitesse " + b + " sur " + BOITE.n + " (" + developpement(b).toFixed(2) + " m par tour)");
}
function majVitesses() {
  const el = document.getElementById("hVitesses"); if (!el) return;
  const voir = !!(S.mode && !S.pause && (veloParCable() || (BT.appareil && BT.ctrl && BT.pilote && !BT.reel)) && BT.cadence !== null); if (el.hidden === voir) el.hidden = !voir;
  if (!voir) return;
  const v = document.getElementById("vVitesse"); if (v.textContent !== String(BT.braquet)) v.textContent = BT.braquet; const sur = document.getElementById("vSur"); if (sur && sur.textContent !== "/" + BOITE.n) sur.textContent = "/" + BOITE.n;
  const m = document.getElementById("bVitMoins"), p = document.getElementById("bVitPlus"); m.disabled = BT.braquet <= 1; p.disabled = BT.braquet >= BOITE.n;
  const pg = document.getElementById("vPignons");
  if (pg && pg.dataset.b !== String(BT.braquet)) { pg.dataset.b = BT.braquet; if (!pg.children.length) pg.innerHTML = "<span></span>".repeat(BOITE.n); [...pg.children].forEach((c, i) => { c.style.height = (100 - i * 70 / (BOITE.n - 1)) + "%"; c.className = i + 1 === BT.braquet ? "on" : ""; }); }
  // un conseil discret : tu tournes trop lentement (passe plus facile) ou trop vite (passe plus dur)
  const c = BT.cadence || 0, lent = JAMBES.engage && c > 15 && c < 50 && BT.braquet > 1, vite = BT.braquet < BOITE.n && c > 15 && (c > 100 || (JAMBES.accroche < .3 && BT.v > 3));   // (30/11) Kiki pédale entre 60 et 70 ; « plus dur » aussi quand on mouline dans le vide
  m.classList.toggle("conseil", lent); p.classList.toggle("conseil", vite);
}
/* La roue conserve son élan. L'embrayage de roue libre transmet progressivement les watts
   quand le développement et la cadence rattrapent la roue. La difficulté agit aux pédales. */
function jambesMaj(dt, pente) {
  const J = JAMBES, dev = developpement(BT.braquet), v = BT.v, lue = BT.cadence || 0;
  /* (21/12) Après un changement de rapport, tes jambes vont vers une cadence qu'on connaît déjà (celle qu'impose la roue) ; la mesure, une par seconde,
     arrive en retard. Pendant 1,5 s on part de la cadence attendue et on rejoint peu à peu la mesure : sinon le frein se corrige après coup, par secousses. */
  if (J.dev && J.dev !== dev && lue > 15) { J.cadA = lue; J.cadB = lue * J.dev / dev; J.tSaut = 0; }
  J.dev = dev; J.tSaut += dt;
  const cad = J.cad = lue > 15 && J.tSaut < 1.5 ? lue + (J.cadB + (J.cadA - J.cadB) * Math.exp(-J.tSaut / .5) - lue) * (1 - J.tSaut / 1.5) : lue;
  const vj = J.vj = cad * dev / 60, abri = aspirationVelo();
  J.pr = penteRessentie(S.s);
  if (BT.wattsVus && BT.puissance !== null) {
    J.pf += (BT.puissance - J.pf) * clamp(dt / 2, 0, 1);
    J.pw += (BT.puissance - J.pw) * clamp(dt / .7, 0, 1);
  }
  J.tPed = cad > 15 ? J.tPed + dt : 0;
  /* (21/12, Kiki : « des fois trop dur, des fois trop mou, la transition se fait mal ») LA CHAÎNE. r = la vitesse que tes jambes demandent ÷ celle de
     la roue. Avant, dès que r passait sous 1 (chaque fois qu'on rétrograde), la résistance tombait à zéro : 3 s dans le vide, en pleine côte.
     Désormais elle reste tendue jusqu'à r = 0,77 (deux rapports d'un coup), puis se relâche en douceur : la roue libre à 0,52. */
  const lisse = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
  const acc = J.accroche = cad > 15 ? lisse((vj / Math.max(v, .5) - .52) / .25) : 0;
  J.engage = acc > .5;
  // Certains appareils pilotés donnent seulement cadence et vitesse. En attendant des watts,
  // estimer la puissance de la charge courante ; la roue libre coupe aussi cette estimation.
  const puissance = BT.wattsVus ? J.pw : (cad > 15 ? Math.max(35, J.pc) : 0);
  // Avant le premier coup de pédale, le vélo reste à l'arrêt, même en descente.
  BT.v = S.lance || cad > 15 ? physiqueVelo(v, puissance * acc, pente, dt, abri) : 0;

  const pa = J.pa = penteRessentie(S.s + (S.vd || 0) * delaiResistance());
  const route = Math.max(0, forceRoute(v, pa, abri));
  if (acc > .9 && BT.wattsVus && J.tPed > 5 && BT.puissance > 0)
    J.pref += (clamp(BT.puissance, 80, 350) - J.pref) * clamp(dt / 30, 0, 1);
  /* L'élan : lancé dans une côte (plus de 25 km/h), la vitesse te porte et tu gardes ton effort ; la pente prend toute sa force à mesure que tu ralentis,
     sans marche (avant : tout d'un coup sous 18 km/h). */
  const plein = 1.1 * Math.max(J.pref, J.pf) / Math.max(v, 1), lance = route > plein ? lisse((v - 3.5) / 3.5) : 0;
  J.elan = lance > .3;
  const tenue = route + (plein - route) * lance;
  /* L'inertie, en Nm aux pédales : tes jambes tirent les 85 kg du vélo. Plus vite que la roue : ça durcit (une relance, un départ), jusqu'à 30 Nm sur le
     plat ; moins vite (tu viens de rétrograder) : ça mollit d'un quart au plus, le temps de remonter en cadence. « tire » : la part de tes watts qui
     accélère le vélo (rien sous 5 km/h : repartir à l'arrêt dans une côte reste doux). Tout cela vient de la cadence, donc en retard : 3 Nm par seconde au plus. La pente et le rapport, eux, passent tout de suite (tenue). */
  const bras = dev / 6.283, ecart = (vj - v) / bras;
  const tire = .5 * lisse((vj / Math.max(v, .5) - 1) / .25) * Math.max(0, .97 * J.pf / Math.max(v, 1.5) - route) * (1 - lance) * clamp(1 + pa / .02, 0, 1);
  const inertie = clamp(2 * ecart + 2 * Math.max(0, ecart - 1.5) + 2 * Math.min(0, ecart), -.25 * route * bras, Math.max(.2 * route * bras, 30 - tenue * bras)) + tire * bras * clamp((v - 1.5) / 1.5, 0, 1);
  J.cor = acc < .1 ? 0 : J.cor + clamp(inertie - J.cor, -3 * dt, 3 * dt);
  /* Un appui propre à chaque rapport : le minimum à plat ; en descente, de quoi appuyer sur les grands (Kiki, 1/12 : « bombarder »), rien sur les petits.
     (22/12) Il suit la taille du rapport, comme sur un vrai vélo : un rapport de moins = la même part de force en moins (avant : 27 % pour 18 %).
     En descente il reste là même si la roue file plus vite que tes jambes (avant, passer du dernier rapport au précédent à 65 km/h le faisait disparaître). */
  const descente = clamp(-pa / .035, 0, 1), appui = Math.max(9.4 + 1.3 * (dev - 1.9), 32 * dev / BOITE.max * descente);
  const tenu = Math.max(acc, descente * lisse((vj / Math.max(v, .5) - .3) / .25));
  J.vise = Math.max(acc * (tenue * bras + J.cor), tenu * appui) * cad * 2 * Math.PI / 60;
  J.pc += (J.vise - J.pc) * (1 - Math.exp(-dt / (J.tSaut < .3 ? .08 : .25)));
  J.pcL += (J.pc - J.pcL) * clamp(dt / 4, 0, 1); J.cadL += (cad - J.cadL) * clamp(dt / 4, 0, 1);
  const stable = Math.abs(J.pc - J.pcL) < .15 * J.pc && Math.abs(cad - J.cadL) < 8 && Math.abs(vj - v) < .1 * v + .3;   // n'apprendre que sur un effort régulier
  if (acc > .9 && stable && BT.wattsVus && J.tPed > 5 && J.pc > 40) {
    const err = clamp((J.pc - J.pf) / Math.max(J.pc, 60), -1, 1);
    if (Math.abs(err) > .08 && !(BT.pente >= 3000 && err > 0) && !(BT.pente <= -1000 && err < 0)) J.gain = clamp(J.gain * Math.exp(err * dt * .25), .3, 4);
  }
  const vb = (BT.vitesse > .5 ? BT.vitesse : Math.max(1, lue / 60 * 5)) * (lue > 15 ? cad / lue : 1);   // la vitesse que le vélo croit avoir (d'après ta cadence)
  const p = J.pc / (J.boitier * 9.81 * vb) * 100 * J.gain;   // la pente qui lui fait produire ces watts (son calcul, sans frottements : ordrePente)
  journalJambes(pente, p);
  return Math.round(clamp(p, -10, 30) * 10) * 10;
}
/* le journal du calibrage : une ligne par seconde de séance */
function journalJambes(pente, p) {
  const J = JAMBES, t = Math.floor(S.t); if (!S.lance || t === J.tLigne) return; J.tLigne = t;
  const r = x => Math.round(x), d = x => Math.round(x * 10) / 10;
  const c = veloParCable() ? COMMANDE_CABLE : null;
  J.lignes.push([t, d(BT.cadence || 0), BT.braquet, d(BT.v * 3.6), d(pente * 100), d(J.pr * 100), r(J.pc), r(BT.puissance || 0), r(J.pf), BT.resistance === null ? "" : BT.resistance,
    BT.pente === null ? "" : d(BT.pente / 100), d(p), Math.round(J.gain * 100) / 100, J.engage ? 1 : 0, Math.round(J.accroche * 100) / 100, d((BT.vitesse || 0) * 3.6),
    BT.figee ? 1 : 0, BT.nRep || 0, BT.distance === null ? "" : BT.distance, (BT.brutVelo || "").replace(/ /g, ""), d((J.pa || 0) * 100), r(J.pref), J.elan ? 1 : 0,
    // (1/12, étape 2) le câble à côté du Bluetooth : ses tours de pédale, sa cadence, arrêté ou non, l'âge de sa dernière trame (vide hors de l'écran du vélo)
    CABLE.tours === null ? "" : CABLE.tours, CABLE.tours === null ? "" : CABLE.cad, CABLE.tours === null ? "" : (CABLE.arret ? 1 : 0), CABLE.vu ? d((performance.now() - CABLE.vu) / 1000) : "", r(J.vise), c?.demande, c?.accepte, c?.confirme, c?.tConfirme != null ? r(performance.now() - c.tConfirme) : "",
    // (21/12) pour rejouer la sortie au banc (riviere/outils/sorties.py) : l'endroit, le rapport en mètres par tour, la cadence attendue, la correction en Nm, le ventilateur, un ⚑
    Math.round(S.s), J.dev, r(J.cad), d(J.cor), VENT.dit, J.drapeau ? 1 : 0].join(";"));
  J.drapeau = false;
  { const st = J.st || (J.st = {vit: {}, eSom: 0, eN: 0, nMin: Infinity, nMax: -Infinity, rl: 0}), pc = r(J.pc), pw = r(BT.puissance || 0);   // (9/12) les totaux du rapport, tenus au fil de l'eau
    st.vit[BT.braquet] = (st.vit[BT.braquet] || 0) + 1; if (J.engage) { st.eSom += Math.abs(pw - pc) / Math.max(pc, 60); st.eN++; }
    if (BT.resistance > 0) { st.nMin = Math.min(st.nMin, BT.resistance); st.nMax = Math.max(st.nMax, BT.resistance); } if ((BT.cadence || 0) > 15 && J.accroche < .5) st.rl++; }
  if (J.lignes.length > 4000) J.lignes.shift();
  if (t % 30 === 0) ecrireReglage("riviere_velo_gain", Math.round(J.gain * 100) / 100);
  /* une copie de secours, chaque minute ; (9/12, Kiki : des à-coups au premier tour) dans un moment creux entre deux images, et sans plus relire
     tout le journal (60 ms d'un bloc sur le PC la première fois, et de plus en plus long au fil de la séance) */
  if (t % 60 === 0 && J.lignes.length >= 20) { const copier = () => { try { localStorage.setItem("riviere_rapport_velo", rapportVelo()); localStorage.setItem("riviere_rapport_du", "1"); } catch (e) {} };
    if (window.requestIdleCallback) requestIdleCallback(copier, {timeout: 20000}); else setTimeout(copier, 0); }
}
function pageEtMemoire() {   // (7/12) la page (téléchargée puis lue) et la mémoire de l'appareil, pour juger du poids de la page et des applis coupées
  const n = performance.getEntriesByType ? performance.getEntriesByType("navigation")[0] : null, m = performance.memory, Mo = x => Math.round(x / 1048576);
  return "Page : " + (n ? Math.round(n.responseEnd) + " ms pour la recevoir (" + Math.round((n.transferSize || 0) / 1024) + " Ko transférés), " + Math.round(n.domContentLoadedEventEnd) + " ms pour la lire" : "?")
    + " · menu à " + (CHANTIER.menuMs != null ? CHANTIER.menuMs + " ms" : "?") + " · mémoire JS " + (m ? Mo(m.usedJSHeapSize) + " / " + Mo(m.jsHeapSizeLimit) + " Mo" : "?") + (navigator.deviceMemory ? " · appareil ~" + navigator.deviceMemory + " Go" : "");
}
/* (9/12) la date du rapport écrite à la main : toLocaleString chargeait les règles de la langue la première fois (~45 ms d'un bloc sur le PC,
   en pleine course, à la première minute) */
function dateRapport() { const d = new Date(), z = n => String(n).padStart(2, "0"); return z(d.getDate()) + "/" + z(d.getMonth() + 1) + "/" + d.getFullYear() + " " + z(d.getHours()) + ":" + z(d.getMinutes()) + ":" + z(d.getSeconds()); }
function rapportVelo() {
  const J = JAMBES; if (J.lignes.length < 20) return null;
  const st = J.st || {vit: {}, eSom: 0, eN: 0, nMin: Infinity, nMax: -Infinity, rl: 0};   // (9/12) les totaux tenus par journalJambes : plus de relecture de tout le journal
  const parVit = st.vit, ecart = st.eN ? Math.round(st.eSom / st.eN * 100) : 0, niv = st.nMax >= st.nMin ? [st.nMin, st.nMax] : [];
  return ["RAPPORT DU VÉLO (calibrage des vitesses) · " + dateRapport(), "appareil : " + (BT.nom || "?") + " · circuit : " + NIVEAU.id + " · " + fmt(S.t),
    "masse " + (MACHINE.masse || 85) + " kg · dureté des pentes " + Math.round(BT.difficulte * 100) + " % · boîte " + BOITE.n + " vitesses de " + BOITE.min + " à " + BOITE.max + " m · résistance " + RESISTANCE + " · gain appris " + J.gain.toFixed(2) + " · anticipation " + delaiResistance() + " s",
    "Départ : " + (Number.isFinite(CHANTIER.jouableMs) ? CHANTIER.jouableMs + " ms entre Jouer et la première image jouable" : "non mesuré") + " · construction : " + CHANTIER.ms + " ms · étapes : " + CHANTIER.etapes.map(([nom, ms]) => nom + " " + ms + " ms").join(", "),
    pageEtMemoire(),
    ...(CHANTIER.imagesDepart?.n ? ["Fluidité sur " + (CHANTIER.imagesDepart.ms / 1000).toFixed(1) + " s actives : " + CHANTIER.imagesDepart.n + " intervalles, " + CHANTIER.imagesDepart.lentes + " au-dessus de 50 ms, pire " + Math.round(CHANTIER.imagesDepart.max) + " ms."] : []),
    ...(typeof rapportFluide === "function" ? rapportFluide() : []),
    "temps par vitesse (s) : " + Object.keys(parVit).sort((a, b) => a - b).map(k => k + "=" + parVit[k]).join(" "),
    "ordres Bluetooth : " + STATS_ORDRES.envoyes + " envoyés, " + STATS_ORDRES.ok + " d'accord, " + STATS_ORDRES.refus + " refusés, " + STATS_ORDRES.sansReponse + " sans réponse, " + STATS_ORDRES.echecs + " ratés, " + STATS_ORDRES.relances + " relances (niveau coincé)",
    (veloParCable() ? "écart watts estimés / visés (en pédalant) : " : "écart watts mesurés / visés (en pédalant) : ") + ecart + " % · roue libre en pédalant " + st.rl + " s · niveau " + (niv.length ? Math.min(...niv) + " à " + Math.max(...niv) : "?"),
    "Charge cible avant lissage, watts_vises après lissage. En filaire, watts estimés et niveau issu du service. D2 = dernier niveau signalé par le vélo, avec son âge en ms (vide si absent).",
    "câble du vélo : " + etatCable() + " · arrêts (après le dernier tour) : " + (CABLE.arrets.length || CABLE.enCours ? CABLE.arrets.concat(CABLE.enCours || []).map(x => "câble " + x.cable.toFixed(1) + " / BT " + (x.bt === null ? "—" : x.bt.toFixed(1)) + " / 0 " + (x.zero === null ? "—" : x.zero.toFixed(1)) + " (" + x.cadAvant + " tr/min)").join(" · ") : "aucun"),
    "", "JOURNAL VÉLO (les 300 dernières lignes)", ...BT.journal, "", "t;cadence;vitesse;kmh;pente;pente_ressentie;watts_vises;watts;watts_lisses;niveau;pente_envoyee;pente_calculee;gain;engage;accroche;kmh_velo;arret_repere;repetitions;distance_velo;trame;pente_anticipee;effort_habituel;elan;cable_tours;cable_cadence;cable_arret;cable_age;charge_cible_W;cran_demande;cran_accepte_service;dernier_cran_D2;age_D2_ms;metre;metres_par_tour;cadence_attendue;correction_Nm;ventilateur;signale", ...J.lignes].join("\n");
}
/* à la fin de la séance : le rapport part au dépôt privé (Pathetico sur Cloudflare, page `/api/fichier`, Kiki seul), sinon il se copie.
   (30/11, 4e essai : Kiki a oublié de toucher le bouton, le rapport était perdu) il part désormais TOUT SEUL quand la séance est enregistrée ou
   l'essai fini (`envoyerRapportAuto`), et une copie est gardée sur l'appareil chaque minute (« Envoyer le dernier rapport » dans Tester le vélo). */
async function envoyerTexteClaude(txt, nom) {
  if (D.api) try {
    const r = await fetch("/api/fichier?nom=" + encodeURIComponent(nom), {method: "POST", headers: {"content-type": "text/plain"}, body: btoa(unescape(encodeURIComponent(txt))), credentials: "same-origin"});
    const o = await r.json().catch(() => ({})); if (o.ok) return "envoye";
  } catch (e) {}
  try { await navigator.clipboard.writeText(txt); return "copie"; } catch (e) { return "rate"; }
}
function envoyerRapportAuto() {
  if (JAMBES.lignes.length < 20 || JAMBES.envoye === JAMBES.lignes.length) return; const txt = rapportVelo(); if (!txt) return;
  JAMBES.envoye = JAMBES.lignes.length; try { localStorage.setItem("riviere_rapport_velo", txt); } catch (e) {}
  if (D.api) envoyerTexteClaude(txt, "rapport-velo.txt").then(r => { noteBT("rapport du vélo : " + r); if (r === "envoye") localStorage.removeItem("riviere_rapport_du"); });
}
/* (21/12) une sortie quittée sans « Fin » (écran éteint, page fermée) : sa copie de la dernière minute part au lancement suivant */
if (typeof D !== "undefined" && D.api) setTimeout(() => { try {
  const txt = localStorage.getItem("riviere_rapport_velo"); if (S.mode || !txt || !localStorage.getItem("riviere_rapport_du")) return;
  envoyerTexteClaude(txt, "rapport-velo.txt").then(r => { if (r === "envoye") localStorage.removeItem("riviere_rapport_du"); });
} catch (e) {} }, 6000);
function boutonRapportVelo() { return JAMBES.lignes.length >= 20 ? `<button class="sec" id="fRapportVelo">📤 Envoyer le rapport du vélo</button>` : ""; }
function relierRapportVelo(p) {
  const b = p.querySelector("#fRapportVelo"); if (!b) return;
  envoyerRapportAuto(); if (D.api) b.textContent = "✓ Rapport du vélo parti tout seul (renvoyer)";
  b.onclick = async () => {
    const txt = rapportVelo(); if (!txt) return; b.disabled = true; b.textContent = "Envoi…";
    const r = await envoyerTexteClaude(txt, "rapport-velo.txt");
    b.textContent = r === "envoye" ? "✓ Rapport envoyé à Claude" : r === "copie" ? "Rapport copié : colle-le à Claude" : "Envoi raté (gardé sur la tablette)"; b.disabled = r === "rate" ? false : true;
  };
}
(() => { const m = document.getElementById("bVitMoins"), p = document.getElementById("bVitPlus"); if (!m || !p) return;
  for (const [b, k] of [[m, -1], [p, 1]]) b.addEventListener("pointerdown", e => { e.stopPropagation(); e.preventDefault(); changerVitesse(k); });
  // (29/11) aussi une télécommande Bluetooth au guidon : une télécommande de présentation envoie Page précédente / Page suivante (ou les
  // flèches) ; les boutons du guidon du vélo, eux, ne passent pas par le Bluetooth (essai de Kiki : rien vu)
  const PLUS = ["+", "=", "PageDown", "ArrowRight", "ArrowUp", "AudioVolumeUp"], MOINS = ["-", "PageUp", "ArrowLeft", "ArrowDown", "AudioVolumeDown"];
  addEventListener("keydown", e => { if (!S.mode || e.target.closest && e.target.closest("input")) return;
    if (MOINS.includes(e.key)) { e.preventDefault(); changerVitesse(-1); } else if (PLUS.includes(e.key)) { e.preventDefault(); changerVitesse(1); } }); })();

/* le FAUX home trainer (16/11) : pour essayer tout le chemin sans appareil (menu, ou ?faux_trainer=200 dans l'adresse : les watts du faux cycliste).
   Il imite un vrai home trainer FTMS : une mesure par seconde (vitesse, cadence, puissance, niveau de résistance), il dit ce qu'il sait faire,
   répond à chaque ordre comme la norme le veut, reçoit la pente et durcit ; son cycliste pousse un peu plus fort dans les côtes.
   (28/11) ?faux_pente=0 : il refuse la pente (comme certains vélos iConsole+), on doit passer par la résistance ; ?faux_pente=muet : il ne répond
   jamais aux ordres. window.__faux : ses réglages et les commandes reçues ; __faux.couper() le fait décrocher, __faux.refuse = true l'empêche
   de revenir, __faux.bouton(+1) imite un appui sur + du guidon. JAMAIS compté : une vraie séance faite avec lui ne peut pas être gardée (jeu.js : vitesseCapteur). */
function fauxHomeTrainer() {
  const mode = PARAMS.get("faux_pente");
  const F = {watts: clamp(+PARAMS.get("faux_trainer") || 200, 50, 600), pente: 0, v: 0, cadence: 0, commandes: [], connecte: false, refuse: false, velo: null, main: false,
    sansPente: mode === "0", muet: mode === "muet", niveau: 10, cadPref: 85, pedale: true, crr: .005, cw: .51, nivW: 10};   // niveau : la résistance en dixièmes (1 sur 32)
  const evs = {}, carac = (valeur) => { const ls = []; return {addEventListener: (t, f) => ls.push(f), startNotifications: async () => {}, readValue: async () => { if (!valeur) throw new Error("absent"); return valeur; },
    writeValue: async b => commande(new DataView(b.buffer ? b.buffer : b)), emettre: dv => ls.forEach(f => f({target: {value: dv}}))}; };
  const feature = new DataView(new ArrayBuffer(8)); feature.setUint32(0, 1 << 1 | 1 << 2 | 1 << 7 | 1 << 14, true); feature.setUint32(4, 1 << 2 | 1 << 3 | (F.sansPente ? 0 : 1 << 13), true);
  const plage = new DataView(new ArrayBuffer(6)); plage.setInt16(0, 10, true); plage.setInt16(2, 320, true); plage.setUint16(4, 10, true);
  let ctrl = null;
  const app = {name: "Faux home trainer", addEventListener: (t, f) => (evs[t] = evs[t] || []).push(f), gatt: {connect: async () => {
    await attendreMs(250); if (F.refuse) throw new Error("le faux home trainer refuse");
    const velo = carac(), feat = carac(feature), res = carac(plage); ctrl = carac(); F.velo = velo; F.connecte = true; F.main = false;
    const caracs = {0x2AD2: velo, 0x2AD9: ctrl, 0x2ACC: feat, 0x2AD6: res};
    return {getPrimaryService: async u => { if (u !== 0x1826) throw new Error("absent"); return {getCharacteristic: async c => { if (caracs[c]) return caracs[c]; throw new Error("absent"); }}; }}; }}};
  function repondre(op, r) { if (F.muet) return; setTimeout(() => ctrl.emettre(new DataView(new Uint8Array([0x80, op, r]).buffer)), 60); }
  function commande(d) {
    const op = d.getUint8(0); let r = 1;
    if (op === 0x00) F.main = true;
    else if (!F.main) r = 5;
    else if (op === 0x11) { const tot = performance.now() - (F.tPente || 0) < 900; F.tPente = performance.now();   // (essai éclair) un 2e ordre à moins d'1 s : « d'accord », perdu
      if (F.sansPente) r = 2; else if (!tot && d.getInt16(3, true) / 10000 + d.getUint8(5) / 10000 > 0) { F.pente = d.getInt16(3, true) / 100; F.crr = d.getUint8(5) / 10000; F.cw = d.getUint8(6) / 100; F.erg = null; F.colle = false; } }   // (30/11) comme le DKN : une pente qui ne freine pas (0 % ou moins, sans frottements) = « d'accord », et rien ne change
    else if (op === 0x05) F.erg = d.getInt16(1, true);   // (30/11) des watts à produire : il règle lui-même son niveau
    else if (op === 0x04) { const v = d.byteLength >= 3 ? d.getInt16(1, true) : d.getUint8(1); if (v < 10 || v > 320) r = 3; else F.niveau = v; }
    F.commandes.push({t: Math.round(performance.now()), op, r, pente: op === 0x11 ? F.pente : null, niveau: op === 0x04 ? F.niveau : null}); if (F.commandes.length > 300) F.commandes.shift();
    repondre(op, r);
  }
  F.bouton = k => { F.niveau = clamp(F.niveau + 10 * k, 10, 320); };
  F.cadence = 0; F.stop = () => { F.pedale = false; }; F.pedaler = c => { F.pedale = true; if (c) F.cadPref = c; };   // __faux.stop(), __faux.pedaler(70)
  // (30/11, refait d'après le banc d'essai) il imite le vélo DKN de Kiki : sa vitesse vient de la seule cadence (un gros braquet fixe, 6,2 m par
  // tour) ; une pente reçue = une force constante (75 kg) : le niveau qui la donne à la cadence du moment, recalculé chaque seconde, d'un seul coup ;
  // ses watts = sa table (0,040 + 0,00482 × niveau) × cadence^1,75, avec le niveau de la seconde d'avant ; des watts à produire (0x05) : le niveau
  // s'en rapproche de 4 crans par seconde au plus ; son cycliste veut tourner à 85 tr/min mais ne tient pas plus que ses watts (faux_trainer=200)
  const K = n => .040 + .00482 * n / 10, niveauPour = (w, c) => clamp(Math.round((w / Math.pow(Math.max(c, 20), 1.75) - .040) / .00482), 1, 32) * 10;
  setInterval(() => {
    if (!F.connecte) return;
    const vb = F.cadence / 60 * 6.22;
    F.nivW = F.niveau;
    if (F.erg) F.niveau = clamp(F.niveau + clamp(niveauPour(F.erg, F.cadence) - F.niveau, -40, 40), 10, 320);
    else if (!F.sansPente && !F.colle) F.colle = (F.niveau = niveauPour(Math.max(0, 75 * 9.81 * (F.pente / 100 + F.crr) * vb), F.cadence)) === 10;   // l'air (cw) : le vrai l'ignore (niveau 1 à plat au banc) ; (essai éclair) arrivé au niveau 1, il n'en bouge plus jusqu'au prochain ordre
    const voulue = F.pedale ? Math.max(Math.min(F.cadPref, Math.pow(F.watts / K(F.niveau), 1 / 1.75)), 35) : 0;
    F.cadence += (voulue - F.cadence) * .6; if (F.cadence < 3) F.cadence = 0;
    const cad = F.cadence > 0 ? F.cadence + (Math.random() - .5) * 2 : 0, w = K(F.nivW) * Math.pow(cad, 1.75);   // un vrai cycliste ne tient jamais la même cadence au demi-tour près (sinon le jeu croit à un arrêt)
    const b = new DataView(new ArrayBuffer(10)); b.setUint16(0, 0x64, true); b.setUint16(2, Math.round(cad / 60 * 6.22 * 360), true); b.setUint16(4, Math.round(cad * 2), true);
    b.setInt16(6, Math.round(F.niveau / 10), true); b.setInt16(8, Math.round(w), true);
    F.velo.emettre(b);
  }, 1000);
  // (17/12) le cycliste VIVANT (?faux_ami, ou ?faux_vivant=1) : l'ami d'essai pédale comme un vrai : sa forme dérive lentement (±25 %), il appuie plus fort
  // en côte, relance de temps en temps (≈ toutes les 1,5 min, 8 à 18 s), s'arrête rarement quelques secondes (≈ toutes les 7 min) ; ce qu'il fait : window.__faux.evt
  F.vivant = PARAMS.has("faux_ami") || PARAMS.get("faux_vivant") === "1"; F.base = +PARAMS.get("faux_ami") >= 50 ? clamp(+PARAMS.get("faux_ami"), 50, 600) : F.watts; F.forme = 1; F.evt = null;
  function vivre() {
    const t = performance.now() / 1000;
    F.forme = clamp(F.forme + (1 - F.forme) * .03 + (Math.random() - .5) * .07, .75, 1.25);
    if (F.evt && t > F.evt.fin) F.evt = null;
    if (!F.evt && F.cadence > 30) { const r = Math.random(); if (r < 1 / 420) F.evt = {k: "pause", fin: t + 4 + Math.random() * 6}; else if (r < 1 / 90) F.evt = {k: "relance", fin: t + 8 + Math.random() * 10}; }
    const f = !F.evt ? F.forme : F.evt.k === "relance" ? 1.4 : 0, cote = clamp(F.pente, 0, 10);
    F.pedale = f > 0 || F.cadence < 30 && !F.evt;
    if (f > 0) { F.watts = clamp(F.base * f * (1 + cote * .04), 50, 600); F.cadPref = clamp(84 * (.88 + .12 * f) - cote * 1.6, 62, 102); }
    // il passe ses vitesses comme un vrai : plus facile quand il tourne trop lentement, plus dur quand ses jambes ne suivent plus la roue (une toutes les 2 s au plus)
    if (S.mode && !S.pause && JAMBES.actif && f > 0 && t - (F.tVit || 0) > 2) {
      const c = BT.cadence || 0, k = c > 15 && c < 68 ? -1 : c >= 76 && BT.v > 3 && BT.v > .96 * JAMBES.vj ? 1 : 0;
      if (k) { F.tVit = t; changerVitesse(k); }
    }
  }
  if (F.vivant) setInterval(() => { if (F.connecte) vivre(); }, 1000);
  F.couper = () => { F.connecte = false; (evs.gattserverdisconnected || []).forEach(f => f()); };
  window.__faux = F; return app;
}

/* la physique d'un vélo : des watts, un poids, une pente, de l'air → une vitesse (m/s). Elle s'intègre : l'élan existe, une côte se sent */
function physiqueVelo(v, watts, pente, dt, abri = 0) {
  const m = MACHINE.masse || 85;
  const force = .97 * watts / Math.max(v, 1.2) - forceRoute(v, pente, abri);
  return clamp(v + force / m * dt, 0, 25);
}
/* (16/12) ta puissance moyenne sur tes 3 dernières minutes entières : pour mettre deux vélos d'accord (Options) */
const moyenneWatts = () => { const l = S.wat.slice(-3); return Math.round(l.reduce((a, w) => a + w / 60, 0) / l.length); };
/* chaque image : ce que les capteurs disent devient la vitesse du jeu (vrais mètres par seconde) */
function capteursMaj(dt) {
  if (!S.mode || S.pause) return;
  BT.h = (BT.h || 0) + dt;   // l'horloge des capteurs (secondes de jeu)
  const filaire = veloParCable(), frais = filaire ? cableActif() : BT.appareil && performance.now() - BT.vu < 4000, pente = PISTE.PENTE[idx(S.s)];
  let watts = null, vitesse = null;
  if (frais) { watts = BT.wattsVus ? BT.puissance : null; vitesse = BT.vitesse; }   // (28/11) des watts toujours à 0 (un vélo qui ne les mesure pas) : on prend sa vitesse
  else if (PAYSAGES.simulation && S.mode === "essai" && S.auto) watts = PAYSAGES.watts; // @paysages-pc
  else if (MACHINE.physique && S.mode === "essai" && S.auto) watts = 150;   // l'essai sans capteur : 150 watts, pour voir la pente jouer
  // (15/12) tes watts minute par minute (vraie séance), comme dans Pathetico : ils font compter le vélo comme du sport dans Poké Fit
  if (S.mode === "vraie" && S.lance && watts !== null) { S.wat = S.wat || []; const m = Math.floor(S.t / 60); while (S.wat.length <= m) { if (S.wat.length) ecrireReglage("riviere_watts_moy", moyenneWatts()); S.wat.push(0); } S.wat[m] += Math.max(0, watts) * dt; }
  JAMBES.actif = !!(MACHINE.physique && frais && (BT.reel && !filaire ? watts !== null : (filaire || (BT.pilote && BT.ctrl)) && BT.cadence !== null));   // (30/11) les vitesses : la vitesse suit les jambes
  let penteJ = null;
  if (JAMBES.actif) { penteJ = (BT.reel && !filaire ? vraiVeloMaj : jambesMaj)(Math.min(dt, .1), pente); vitesseCapteur(BT.v); if (BT.v > .3 && !S.lance) demarrerChrono(); }
  else if (MACHINE.physique && watts !== null) { BT.v = S.lance || watts > 0 ? physiqueVelo(BT.v, watts, pente, Math.min(dt, .1), aspirationVelo()) : 0; vitesseCapteur(BT.v); if (watts > 0 && !S.lance) demarrerChrono(); }
  else if (MACHINE.continu && vitesse !== null) { BT.v = vitesse; vitesseCapteur(vitesse); if (vitesse > .3 && !S.lance) demarrerChrono(); }
  else { S.capteur = false; BT.v = S.v; }
  // la pente, envoyée au vélo au plus une fois par seconde, si elle a changé d'un cran (FTMS : simulation, opération 0x11 ; vent 0, roulement 0,005, air 0,51) ;
  // (28/11) un vélo qui ne prend pas la pente reçoit un niveau de résistance : un quart de sa plage à plat, la moitié vers 5 % (× la dureté), au plus une fois toutes les 2 s
  if (filaire && JAMBES.actif && !document.hidden) appliquerChargeCable(JAMBES.pc, JAMBES.cad);
  if (BT.ctrl && BT.pilote && frais && !BT.enCours && !BT.banc && (BT.envoi -= dt) <= 0) {   // (jamais deux ordres en attente : un vélo qui ne répond pas ne s'engorge pas)
    const p = penteJ !== null ? penteJ : penteTrainer(S.s);
    // (30/11, 3e essai : à deux ordres par seconde, son vélo n'appliquait plus certains ordres et gardait jusqu'à 21 s une résistance fausse)
    // un ordre par seconde au plus ; seulement si ça change d'au moins 0,2 % ; un refus = on renvoie ; un niveau qui ne bouge plus alors que la
    // pente demandée a changé de 1,5 % (et qu'il n'est pas au bout de sa plage) = on renvoie, toutes les 2 s au plus
    if (BT.pilote === "pente") {
      BT.envoi = 1; const maint = BT.h;
      const coince = penteJ !== null && BT.pente !== null && BT.penteNiv !== null && BT.penteNiv !== undefined && maint - (BT.tNiv || 0) > 3 && maint - (BT.tRelance || 0) > 2
        && Math.abs(p - BT.penteNiv) >= 150 && ((p > BT.penteNiv && BT.resistance < 32) || (p < BT.penteNiv && BT.resistance > 1));
      if (coince) { BT.tRelance = maint; STATS_ORDRES.relances++; noteBT("le niveau ne bouge plus (" + BT.resistance + ") : je renvoie la pente"); }
      // (30/11, essai éclair) un ordre reçu pendant que la roue est arrêtée, ou un vélo redescendu au niveau 1, ne suit plus la cadence : resté au
      // niveau 1 en pédalant à 70 tr/min sur 3 % ; d'où un renvoi de la même pente quand on se remet à pédaler, et toutes les 3 s au plus
      const repart = (BT.cadence || 0) > 15 && !(BT.cadAvant > 15); BT.cadAvant = BT.cadence || 0;
      if ((coince || repart || BT.pente === null || maint - (BT.tOrdre || 0) >= 3 || Math.abs(p - BT.pente) >= (penteJ !== null ? 20 : 1))) { BT.pente = p; BT.tOrdre = maint; envoyerPente(p, penteJ !== null && !BT.reel).then(r => { if (r !== 1 && BT.pente === p) BT.pente = null; }); }
    }
    else { BT.envoi = 2; BT.pente = p; const R = plageResistance(), cible = R.min + (R.max - R.min) * clamp(penteJ !== null ? JAMBES.pc * JAMBES.gain / 350 : .25 + p / 100 * .05, 0, 1);
      if (BT.cible === null || Math.abs(cible - BT.cible) >= R.pas * .99) envoyerResistance(cible); }
  }
}
/* le contrôle sans appareil : des trames écrites à la main, lues par les mêmes fonctions (window.__trames()) */
window.__trames = () => {
  const dv = o => new DataView(new Uint8Array(o).buffer), r = {};
  r.velo = lireVelo(dv([0x44, 0x02, 0xC4, 0x09, 0xB4, 0x00, 0xC8, 0x00, 0x8C]));          // 25,00 km/h, 90 tr/min, 200 W, cœur 140
  r.rameur = lireRameur(dv([0x2C, 0x00, 0x30, 0x2A, 0x00, 0x10, 0x27, 0x00, 0x78, 0x00, 0x96, 0x00]));   // 24 coups/min, 42 coups, 10 000 m, 2:00 /500 m, 150 W
  r.puissance = lirePuissance(dv([0x00, 0x00, 0xFA, 0x00]));                               // 250 W
  r.coeur = lireCoeur(dv([0x00, 0x8E]));                                                    // 142
  let v = 0; for (let k = 0; k < 6000; k++) v = physiqueVelo(v, 200, 0, .02); r.plat_200w_kmh = +(v * 3.6).toFixed(1);
  v = 0; for (let k = 0; k < 6000; k++) v = physiqueVelo(v, 200, .06, .02); r.cote6_200w_kmh = +(v * 3.6).toFixed(1);
  return r;
};

// (16/11) ?faux_trainer=200 dans l'adresse : le faux home trainer se relie tout seul (essais sans appareil)
if (PARAMS.has("faux_trainer") || PARAMS.has("faux_ami")) setTimeout(() => relierCapteur(true), 0);   // (17/12) ?faux_ami : l'ami d'essai aussi
