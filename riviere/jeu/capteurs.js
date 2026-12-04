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
  const rep = repetitionVelo(o); cableTrameBT(o, rep);
  if (cableActif()) o = cableCorrige(o);
  else if (rep) { o = Object.assign({}, o, {cadence: 0, puissance: 0}); if (!BT.figeeVue) { BT.figeeVue = true; noteBT("le vélo répète ses chiffres : tu as arrêté de pédaler"); } } else BT.figeeVue = false;
  if (o.resistance !== undefined) BT.nivW = BT.resistance === null ? o.resistance : BT.resistance;   // le niveau de la seconde d'avant : celui de ses watts
  if (o.puissance !== undefined) { BT.puissance = Math.max(0, wattsAJour(o.puissance, o.resistance !== undefined ? o.resistance : BT.resistance)); if (o.puissance > 0) BT.wattsVus = true; }
  if (o.distance !== undefined) BT.distance = o.distance;
  if (o.resistance !== undefined) {   // le niveau a bougé sans qu'on l'ait demandé : un bouton + ou − du guidon (on le note, pour le test)
    if (BT.resistance !== null && o.resistance !== BT.resistance && performance.now() - BT.dernierOrdre > 3000) noteBT("le niveau de résistance a changé tout seul : " + BT.resistance + " → " + o.resistance + " (bouton du guidon ?)");
    if (o.resistance !== BT.resistance) { BT.tNiv = BT.h || 0; BT.penteNiv = BT.pente; }
    BT.resistance = o.resistance;
  }
  if (o.cadence !== undefined) BT.cadence = o.cadence;
  if (o.vitesse !== undefined) BT.vitesse = o.vitesse;
  if (o.coeur) { BT.coeur = o.coeur; MONTRE.h = o.coeur; MONTRE.vu = BT.vu; }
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
const ordrePente = (centiemes, nu) => { if (!(centiemes >= 10)) centiemes = 10; const b = new DataView(new ArrayBuffer(7)); b.setUint8(0, 0x11); b.setInt16(1, 0, true); b.setInt16(3, centiemes, true); b.setUint8(5, nu ? 0 : 50); b.setUint8(6, nu ? 0 : 51); return Array.from(new Uint8Array(b.buffer)); };   // vent 0, pente, roulement 0,005, air 0,51 ; (30/11) nu : sans frottements, les vitesses (jambesMaj) calculent tout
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
  await ecouter(0x1826, 0x2AD2, lireVelo, "vélo"); await ecouter(0x1826, 0x2AD1, lireRameur, "rameur"); await ecouter(0x1826, 0x2ACE, lireElliptique, "elliptique");
  if (!lus.includes("vélo")) await ecouter(0x1818, 0x2A63, lirePuissance, "puissance");
  await ecouter(0x1816, 0x2A5B, lireCadence, "cadence"); await ecouter(0x180D, 0x2A37, lireCoeur, "cœur");
  let svc = null; try { svc = await serveur.getPrimaryService(0x1826); } catch (e) {}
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
  if (BT.ctrlC) lus.push(await prendreLaMain());
  BT.lus = lus.slice(); noteBT("relié : " + (lus.join(", ") || "rien de lisible"));
  return lus;
}
async function relierCapteur(faux, tous) {
  if (!faux && !BT_OK) { BT.etat = "Ce navigateur ne sait pas parler en Bluetooth (essaie Chrome ou Edge)."; return false; }
  if (!faux && btBloque()) return bluetoothBloque();
  const SERVICES = [0x1826, 0x1818, 0x1816, 0x180D], EN_PLUS = [0x180A, 0x180F];
  try {
    BT.etat = faux ? "" : "Choisis ton appareil…";
    const app = faux ? fauxHomeTrainer() : await navigator.bluetooth.requestDevice(tous ? {acceptAllDevices: true, optionalServices: SERVICES.concat(EN_PLUS)}
      : {filters: SERVICES.map(s => ({services: [s]})), optionalServices: SERVICES.concat(EN_PLUS)});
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
  BT.rebranche = true; BT.ctrl = BT.ctrlC = null; BT.pilote = null; BT.puissance = BT.vitesse = BT.cadence = null; S.capteur = false; noteBT("décroché");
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
/* ============ (30/11, Kiki : « que ce soit réaliste, de bonnes sensations, un intérêt à passer les vitesses ») LA BOÎTE DE VITESSES ============
   Son vélo DKN transforme la pente qu'on lui envoie en résistance comme s'il roulait toujours sur UN gros braquet (sa vitesse vient de la seule
   cadence) : une côte à 4-5 % = 300 W, il a dû s'arrêter. Désormais, comme un vrai vélo :
   - 16 vitesses (12 au 1er essai, 14 jusqu'au 2/12), une seule rangée, les mêmes pour les trois vélos (ville, VTT, course = des dessins ; Kiki : sinon on prendrait toujours le même) :
     (2/12, Kiki : « la 1 la plus douce possible, en moulinette, la dernière dure, et cohérent entre les deux ») de 1 m par tour de pédale (vraie
     moulinette : une côte à 10 % vers 4 km/h) à 14 m (~63 km/h à 75 tr/min), le même écart entre deux (~19 %) ; chaque séance part de la 7e
     (2,9 m, presque l'ancienne 5e). Avant le 2/12 : 14 vitesses de 1,5 à 11,5 m ;
   - LA VITESSE VIENT DE TES WATTS, la vitesse engagée fait la chaîne (30/11 au soir, refait après le 1er essai : voir jambesMaj) ;
   - LA RÉSISTANCE VISE DES WATTS : la force de la route (pente × la dureté, ton poids, l'air) × ta vitesse de jambes sur la vitesse engagée ;
     on les obtient en réglant la pente envoyée au vélo (le seul ordre qu'il écoute) : une estimation d'après sa propre vitesse (JAMBES.boitier)
     corrigée en continu par l'écart entre les watts mesurés et les watts visés (JAMBES.gain, appris et gardé sur l'appareil). La barre « 50 % »
     de sa page FTMS n'y change donc rien (Kiki : la laisser à 50 %) ;
   - chaque seconde est notée (JAMBES.lignes) : « Envoyer le rapport du vélo » à la fin de la séance, pour régler tout ça d'après ses sensations.
   Seulement avec un vélo piloté qui donne sa cadence ; sinon comme avant (watts → physique). Mode d'emploi : riviere/CAPTEUR.md, « Les vitesses ». */
const BOITE = {n: 16, depart: 7, min: 1, max: 14};   // mètres parcourus par tour de pédale, de la plus facile à la plus dure (voir plus haut)
const developpement = k => BOITE.min * Math.pow(BOITE.max / BOITE.min, (k - 1) / (BOITE.n - 1));
const JAMBES = {actif: false, engage: false, accroche: 0, saut: false, vj: 0, pr: 0, pf: 0, pw: 0, pc: 0, pcL: 0, cadL: 0, tPed: 0, gain: clamp(+lireReglage("riviere_velo_gain", 1) || 1, .3, 4),
  boitier: 75, lignes: [], tLigne: -1, envoye: null, pref: 120, elan: false};
BT.braquet = BOITE.depart;
const forceRoute = (v, pente) => (MACHINE.masse || 85) * 9.81 * (pente + .005) + .5 * 1.2 * .32 * v * v;   // newtons (mêmes chiffres que physiqueVelo)
const puissanceRoute = (v, pente) => Math.max(0, forceRoute(v, pente) * v);
/* (30/11, banc d'essai) LE DÉLAI DU VÉLO : entre l'ordre et la résistance sous les pieds, ~1,5 s (Bluetooth 0,1 s, boîtier 0,5 s en moyenne,
   aimants ~0,5-1 s) : la résistance vise la pente qui sera sous les roues dans ce délai. Un seul chiffre, quel que soit le chemin (FTMS ou autre) ;
   à affiner à la sensation entre 1 et 2 s : ?delai_velo=1.2 dans l'adresse */
const DELAI_VELO = clamp(+(PARAMS.get("delai_velo") || 1.5) || 1.5, 0, 4);
function penteRessentie(s) { let m = 0; for (let k = 0; k < 6; k++) m += PISTE.PENTE[idx(s + k)]; m /= 6; return m > 0 ? m * BT.difficulte : m; }
const pedalageReel = () => JAMBES.actif ? {cad: BT.cadence || 0, engage: (BT.cadence || 0) > 12} : null;   // (30/11) dès que tu pédales, il pédale (même si la roue va plus vite que tes jambes)   // pour le dessin (velo.js, cycliste_sprite.js) : les pédales à ta vraie cadence
function changerVitesse(k) {
  const n = (veloParCable() || BT.pilote) && BT.cadence !== null ? BOITE.n : 0, b = clamp(BT.braquet + k, 1, n || 1); if (!n || b === BT.braquet) return;
  BT.braquet = b; BT.envoi = 0; JAMBES.saut = true; majVitesses(); noteBT("vitesse " + b + " sur " + BOITE.n + " (" + developpement(b).toFixed(2) + " m par tour)");
}
function majVitesses() {
  const el = document.getElementById("hVitesses"); if (!el) return;
  const voir = !!(S.mode && !S.pause && (veloParCable() || (BT.appareil && BT.ctrl && BT.pilote)) && BT.cadence !== null); if (el.hidden === voir) el.hidden = !voir;
  if (!voir) return;
  const v = document.getElementById("vVitesse"); if (v.textContent !== String(BT.braquet)) v.textContent = BT.braquet; const sur = document.getElementById("vSur"); if (sur && sur.textContent !== "/" + BOITE.n) sur.textContent = "/" + BOITE.n;
  const m = document.getElementById("bVitMoins"), p = document.getElementById("bVitPlus"); m.disabled = BT.braquet <= 1; p.disabled = BT.braquet >= BOITE.n;
  const pg = document.getElementById("vPignons");
  if (pg && pg.dataset.b !== String(BT.braquet)) { pg.dataset.b = BT.braquet; if (!pg.children.length) pg.innerHTML = "<span></span>".repeat(BOITE.n); [...pg.children].forEach((c, i) => { c.style.height = (100 - i * 70 / (BOITE.n - 1)) + "%"; c.className = i + 1 === BT.braquet ? "on" : ""; }); }
  // un conseil discret : tu tournes trop lentement (passe plus facile) ou trop vite (passe plus dur)
  const c = BT.cadence || 0, lent = JAMBES.engage && c > 15 && c < 50 && BT.braquet > 1, vite = BT.braquet < BOITE.n && c > 15 && (c > 100 || (JAMBES.accroche < .3 && BT.v > 3));   // (30/11) Kiki pédale entre 60 et 70 ; « plus dur » aussi quand on mouline dans le vide
  m.classList.toggle("conseil", lent); p.classList.toggle("conseil", vite);
}
/* chaque image, à vélo avec la cadence ; rend la pente à envoyer au vélo (en centièmes de %).
   (30/11, après le 1er essai de Kiki : le dessin s'arrêtait de pédaler, pas d'élan, un « fossé » entre 4 et 6 % ; refait) :
   - la vitesse vient de tes VRAIS watts, par la physique (poids, pente, air) : l'élan existe, on garde sa lancée au pied d'une côte ;
   - la chaîne : tes watts ne poussent que si tes jambes tournent au moins aussi vite que la roue sur la vitesse engagée (JAMBES.accroche, de 0 à 1) ;
     sur une trop petite vitesse, on mouline dans le vide et on ne va pas plus vite ;
   - la résistance = la force de la route à ta vitesse × la vitesse engagée (la force sur les pédales d'un vrai vélo), plus un « ressort » quand
     tes jambes vont BEAUCOUP plus vite que la roue (au démarrage : on appuie pour lancer le vélo ; presque rien quand on passe une vitesse) ;
     au démarrage, un petit coup de pouce (1 m/s² au moins tant que la roue est loin derrière les jambes : le vélo met 1-2 s à dire tes watts) ;
   - plus de garde-fou (il coupait la vitesse pendant que la côte durcissait : le « fossé »). */
/* (1/12, après le tour de circuit de Kiki, « de loin la meilleure version ») deux réglages de la dureté seulement (la vitesse garde la vraie route) :
   - LES DESCENTES À MOITIÉ : en 14e dans une descente, la gravité valait l'air, le jeu ne demandait rien (niveau 1, ~85 W) et ce vélo à table de
     watts ne laisse pas mettre plus de watts sans résistance : impossible d'appuyer. À moitié : de quoi pousser ; en plus petite vitesse, roue libre ;
   - L'ÉLAN : resté en 14e en bas d'une descente, tenir 50 km/h sur le plat demandait 600 à 850 W (niveau 32, « un mur », 8-10 s). En vrai, l'élan
     porte : on pédale à son effort habituel pendant que le vélo ralentit. Tant que tu vas plus vite que ce que ton effort habituel (tes watts en
     prise des 30 dernières secondes, JAMBES.pref) tiendrait sur cette route, la dureté ne dépasse jamais cet effort ; le vélo ralentit tout seul
     jusqu'à cette vitesse, où les deux se rejoignent (aucun à-coup). */
const DESCENTE_DURETE = .3;   // (2/12, Kiki : 14e trop facile en descente) à 30 % au lieu de la moitié
function vitesseTenue(w, pente) {   // la vitesse (m/s) que tiennent w watts sur cette pente (mêmes chiffres que forceRoute)
  const a = (MACHINE.masse || 85) * 9.81 * (pente + .005), b = .5 * 1.2 * .32;
  let lo = a < 0 ? Math.sqrt(-a / b) : 0, hi = 30;
  for (let k = 0; k < 30; k++) { const m = (lo + hi) / 2; if ((a + b * m * m) * m < w) lo = m; else hi = m; }
  return lo;
}
const RESSORT = 60;   // newtons, quand les jambes tournent deux fois plus vite que la roue (au carré de l'écart : presque rien pour une vitesse passée)
function jambesMaj(dt, pente) {
  const J = JAMBES, cad = BT.cadence || 0, vj = cad / 60 * developpement(BT.braquet), pr = J.pr = penteRessentie(S.s), v = BT.v;
  if (BT.wattsVus && BT.puissance !== null) { J.pf += (BT.puissance - J.pf) * clamp(dt / 2, 0, 1); J.pw += (BT.puissance - J.pw) * clamp(dt / .7, 0, 1); }
  J.tPed = cad > 15 ? J.tPed + dt : 0; J.vj = vj;
  const acc = cad > 15 ? clamp((vj - .97 * v) / (.03 * v + .3), 0, 1) : 0; J.accroche = acc; J.engage = acc > .5;
  const pw = J.tPed > 0 && J.tPed < 3 ? Math.max(J.pw, 40) : J.pw;   // les 3 premières secondes, le vélo n'a pas encore dit tes watts : un petit élan
  BT.v = physiqueVelo(v, pw * acc, pr, dt);
  if (acc > 0 && v < .8 * vj && v < 5) BT.v = Math.max(BT.v, v + dt);   // le coup de pouce du démarrage (1/12 : seulement sous 18 km/h ; plus haut, en tournant vite les jambes en 14e, il tenait 44 km/h avec 120 W)
  // la résistance : la force de la route × tes jambes, plus le ressort de la chaîne ; elle ne tombe qu'en vraie roue libre (bande plus large
  // que celle des watts : sinon elle ferait des vagues autour du point où jambes et roue vont à la même vitesse)
  const ecart = vj > v ? (vj - v) / vj : 0, tient = cad > 15 ? clamp((vj - .85 * v) / (.1 * v + .3), 0, 1) : 0;
  const pa = J.pa = penteRessentie(S.s + (S.vd || 0) * DELAI_VELO);   // la route dans DELAI_VELO secondes (la physique, elle, reste sur la route d'ici)
  const pd = pa < 0 ? pa * DESCENTE_DURETE : pa;   // (1/12) les descentes à moitié, pour la dureté seulement
  if (acc > .9 && BT.wattsVus && J.tPed > 5 && BT.puissance > 0) J.pref = clamp(J.pref + (BT.puissance - J.pref) * clamp(dt / 30, 0, 1), 80, 350);   // ton effort habituel, en prise
  const force = Math.max(0, forceRoute(v, pd)) + RESSORT * ecart * ecart * clamp(1 - v / 5, 0, 1);   // (30/11, 3e essai) le ressort ne sert qu'à démarrer : nul dès 18 km/h (en descente, il durcissait)
  let vise = force * vj * tient;
  // (1/12) l'élan te porte : pas plus dur que ton effort habituel, tant que tu pédales avec la roue ; en relançant (les jambes 3 à 15 % plus vite
  // que la roue : accélérer, ça se paie), on revient peu à peu à la vraie dureté (un passage tout ou rien faisait des sauts au niveau 32)
  const haut = J.pref * tient; J.elan = false;
  if (vise > haut && v > vitesseTenue(J.pref, pd)) { const relance = clamp((vj / Math.max(v, .1) - 1.03) / .12, 0, 1); vise = haut + (vise - haut) * relance; J.elan = relance < 1; }
  // (30/11, 4e essai) ne JAMAIS geler la résistance quand on le croit arrêté : on peinait en 1re dans une côte, le vélo répétait la cadence, le jeu
  // n'envoyait plus « plus facile » et la résistance restait énorme jusqu'à ce que le vélo dise 0 (plus de 10 s bloqué)
  // (30/11, banc d'essai) lissage ramené de 0,8 à 0,3 s : l'anticipation de la route le remplace (le boîtier ne relit qu'une fois par seconde)
  if (J.saut) { J.pc = vise; J.saut = false; } else J.pc += (vise - J.pc) * clamp(dt / .3, 0, 1);   // une vitesse passée : la nouvelle résistance tout de suite
  J.pcL += (J.pc - J.pcL) * clamp(dt / 4, 0, 1); J.cadL += (cad - J.cadL) * clamp(dt / 4, 0, 1);
  const stable = Math.abs(J.pc - J.pcL) < .15 * J.pc && Math.abs(cad - J.cadL) < 8 && Math.abs(vj - v) < .1 * v + .3;   // n'apprendre que sur un effort régulier
  if (acc > .9 && stable && BT.wattsVus && J.tPed > 5 && J.pc > 40) {
    const err = clamp((J.pc - J.pf) / Math.max(J.pc, 60), -1, 1);
    if (Math.abs(err) > .08 && !(BT.pente >= 3000 && err > 0) && !(BT.pente <= -1000 && err < 0)) J.gain = clamp(J.gain * Math.exp(err * dt * .25), .3, 4);
  }
  const vb = BT.vitesse > .5 ? BT.vitesse : Math.max(1, cad / 60 * 5);   // la vitesse que le vélo croit avoir (d'après ta cadence)
  const p = J.pc / (J.boitier * 9.81 * vb) * 100 * J.gain;   // la pente qui lui fait produire ces watts (son calcul, sans frottements : ordrePente)
  journalJambes(pente, p);
  return Math.round(clamp(p, -10, 30) * 10) * 10;
}
/* le journal du calibrage : une ligne par seconde de séance */
function journalJambes(pente, p) {
  const J = JAMBES, t = Math.floor(S.t); if (!S.lance || t === J.tLigne) return; J.tLigne = t;
  const r = x => Math.round(x), d = x => Math.round(x * 10) / 10;
  J.lignes.push([t, d(BT.cadence || 0), BT.braquet, d(BT.v * 3.6), d(pente * 100), d(J.pr * 100), r(J.pc), r(BT.puissance || 0), r(J.pf), BT.resistance === null ? "" : BT.resistance,
    BT.pente === null ? "" : d(BT.pente / 100), d(p), Math.round(J.gain * 100) / 100, J.engage ? 1 : 0, Math.round(J.accroche * 100) / 100, d((BT.vitesse || 0) * 3.6),
    BT.figee ? 1 : 0, BT.nRep || 0, BT.distance === null ? "" : BT.distance, (BT.brutVelo || "").replace(/ /g, ""), d((J.pa || 0) * 100), r(J.pref), J.elan ? 1 : 0,
    // (1/12, étape 2) le câble à côté du Bluetooth : ses tours de pédale, sa cadence, arrêté ou non, l'âge de sa dernière trame (vide hors de l'écran du vélo)
    CABLE.tours === null ? "" : CABLE.tours, CABLE.tours === null ? "" : CABLE.cad, CABLE.tours === null ? "" : (CABLE.arret ? 1 : 0), CABLE.vu ? d((performance.now() - CABLE.vu) / 1000) : ""].join(";"));
  if (J.lignes.length > 4000) J.lignes.shift();
  if (t % 30 === 0) ecrireReglage("riviere_velo_gain", Math.round(J.gain * 100) / 100);
  if (t % 60 === 0 && J.lignes.length >= 20) try { localStorage.setItem("riviere_rapport_velo", rapportVelo()); } catch (e) {}   // une copie de secours
}
function rapportVelo() {
  const J = JAMBES, L = J.lignes.map(l => l.split(";").map(Number)); if (L.length < 20) return null;
  const parVit = {}, eng = L.filter(l => l[13]); L.forEach(l => parVit[l[2]] = (parVit[l[2]] || 0) + 1);
  const ecart = eng.length ? Math.round(eng.reduce((a, l) => a + Math.abs(l[7] - l[6]) / Math.max(l[6], 60), 0) / eng.length * 100) : 0;
  const niv = L.map(l => l[9]).filter(x => x > 0);
  return ["RAPPORT DU VÉLO (calibrage des vitesses) · " + new Date().toLocaleString("fr-FR"), "appareil : " + (BT.nom || "?") + " · circuit : " + NIVEAU.id + " · " + fmt(S.t),
    "masse " + (MACHINE.masse || 85) + " kg · dureté des pentes " + Math.round(BT.difficulte * 100) + " % · boîte " + BOITE.n + " vitesses de " + BOITE.min + " à " + BOITE.max + " m · gain appris " + J.gain.toFixed(2) + " · anticipation " + DELAI_VELO + " s",
    "temps par vitesse (s) : " + Object.keys(parVit).sort((a, b) => a - b).map(k => k + "=" + parVit[k]).join(" "),
    "ordres au vélo : " + STATS_ORDRES.envoyes + " envoyés, " + STATS_ORDRES.ok + " d'accord, " + STATS_ORDRES.refus + " refusés, " + STATS_ORDRES.sansReponse + " sans réponse, " + STATS_ORDRES.echecs + " ratés, " + STATS_ORDRES.relances + " relances (niveau coincé)",
    "écart moyen watts mesurés / visés (en pédalant) : " + ecart + " % · roue libre en pédalant " + L.filter(l => l[1] > 15 && l[14] < .5).length + " s · niveau " + (niv.length ? Math.min(...niv) + " à " + Math.max(...niv) : "?"),
    "câble du vélo : " + etatCable() + " · arrêts (après le dernier tour) : " + (CABLE.arrets.length ? CABLE.arrets.map(x => "câble " + x.cable.toFixed(1) + " / BT " + (x.bt === null ? "—" : x.bt.toFixed(1)) + " / 0 " + (x.zero === null ? "—" : x.zero.toFixed(1)) + " (" + x.cadAvant + " tr/min)").join(" · ") : "aucun"),
    "", "JOURNAL DU BLUETOOTH (les 300 dernières lignes)", ...BT.journal, "", "t;cadence;vitesse;kmh;pente;pente_ressentie;watts_vises;watts;watts_lisses;niveau;pente_envoyee;pente_calculee;gain;engage;accroche;kmh_velo;arret_repere;repetitions;distance_velo;trame;pente_anticipee;effort_habituel;elan;cable_tours;cable_cadence;cable_arret;cable_age", ...J.lignes].join("\n");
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
  if (D.api) envoyerTexteClaude(txt, "rapport-velo.txt").then(r => noteBT("rapport du vélo : " + r));
}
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
  F.couper = () => { F.connecte = false; (evs.gattserverdisconnected || []).forEach(f => f()); };
  window.__faux = F; return app;
}

/* la physique d'un vélo : des watts, un poids, une pente, de l'air → une vitesse (m/s). Elle s'intègre : l'élan existe, une côte se sent */
function physiqueVelo(v, watts, pente, dt) {
  const m = MACHINE.masse || 85, g = 9.81, crr = .005, cda = .32, rho = 1.2;
  const force = watts / Math.max(v, 1.2) - m * g * (pente + crr) - .5 * rho * cda * v * v;
  return clamp(v + force / m * dt, 0, 25);
}
/* chaque image : ce que les capteurs disent devient la vitesse du jeu (vrais mètres par seconde) */
function capteursMaj(dt) {
  if (!S.mode || S.pause) return;
  BT.h = (BT.h || 0) + dt;   // l'horloge des capteurs (secondes de jeu)
  const filaire = veloParCable(), frais = filaire ? cableActif() : BT.appareil && performance.now() - BT.vu < 4000, pente = PISTE.PENTE[idx(S.s)];
  let watts = null, vitesse = null;
  if (frais) { watts = BT.wattsVus ? BT.puissance : null; vitesse = BT.vitesse; }   // (28/11) des watts toujours à 0 (un vélo qui ne les mesure pas) : on prend sa vitesse
  else if (MACHINE.physique && S.mode === "essai" && S.auto) watts = 150;   // l'essai sans capteur : 150 watts, pour voir la pente jouer
  JAMBES.actif = !!(MACHINE.physique && frais && (filaire || (BT.pilote && BT.ctrl)) && BT.cadence !== null);   // (30/11) les vitesses : la vitesse suit les jambes
  let penteJ = null;
  if (JAMBES.actif) { penteJ = jambesMaj(Math.min(dt, .1), pente); vitesseCapteur(BT.v); if (BT.v > .3 && !S.lance) demarrerChrono(); }
  else if (MACHINE.physique && watts !== null) { BT.v = physiqueVelo(BT.v, watts, pente, Math.min(dt, .1)); vitesseCapteur(BT.v); if (watts > 0 && !S.lance) demarrerChrono(); }
  else if (MACHINE.continu && vitesse !== null) { BT.v = vitesse; vitesseCapteur(vitesse); if (vitesse > .3 && !S.lance) demarrerChrono(); }
  else { S.capteur = false; BT.v = S.v; }
  // la pente, envoyée au vélo au plus une fois par seconde, si elle a changé d'un cran (FTMS : simulation, opération 0x11 ; vent 0, roulement 0,005, air 0,51) ;
  // (28/11) un vélo qui ne prend pas la pente reçoit un niveau de résistance : un quart de sa plage à plat, la moitié vers 5 % (× la dureté), au plus une fois toutes les 2 s
  if (filaire && JAMBES.actif && !document.hidden) appliquerChargeCable(JAMBES.pc, BT.cadence);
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
      if ((coince || repart || BT.pente === null || maint - (BT.tOrdre || 0) >= 3 || Math.abs(p - BT.pente) >= (penteJ !== null ? 20 : 1))) { BT.pente = p; BT.tOrdre = maint; commander(ordrePente(p, penteJ !== null), 1500).then(r => { if (r !== 1 && BT.pente === p) BT.pente = null; }); }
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
if (PARAMS.has("faux_trainer")) setTimeout(() => relierCapteur(true), 0);
