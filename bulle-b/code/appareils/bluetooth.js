/* ============ relier un vélo en Bluetooth ============
   Le navigateur (Chrome, Edge) parle directement à l'appareil, sans rien installer. On sait lire : FTMS (vélos d'appartement et home trainers :
   vitesse, cadence, puissance, niveau), Cycling Power, Cycling Speed & Cadence, Heart Rate, et le Tacx (tacx.js).
   Piloter : on lui demande ce qu'il sait faire, on écoute ses réponses, on essaie la pente, sinon un niveau de résistance, sinon on lit seulement
   (BT.pilote = "pente", "resistance" ou null). Tout s'essaie dans « Tester le vélo » (velo_test.js). Le vélo de Kiki passe par le câble (cable.js). */
const BT = {appareil: null, faux: false, rebranche: false, file: null, nom: "", etat: "", puissance: null, cadence: null, vitesse: null, coeur: 0, vu: 0, ctrl: null, pente: null, envoi: 0, coups: null, v: 0, difficulte: clamp(+lireReglage("riviere_durete", 1), 0, 1),
  pilote: null, ftms: null, resistance: null, distance: null, wattsVus: false, cible: null, dernierOrdre: 0, journal: [], trames: {}, lus: [], infos: {}, reponses: 0, resEnc: null};
const RESULTATS = {0: "pas de réponse", 1: "d'accord", 2: "il ne sait pas faire", 3: "valeur refusée", 4: "il n'a pas réussi", 5: "pas permis (il faut prendre la main)", "-1": "écriture impossible"};
const OPS = {0x00: "prendre la main", 0x01: "remise à zéro", 0x04: "résistance", 0x05: "puissance", 0x07: "démarrer", 0x08: "arrêter", 0x11: "pente"};
const hexDV = d => Array.from({length: d.byteLength}, (_, k) => d.getUint8(k).toString(16).padStart(2, "0")).join(" ");
function noteBT(txt) { const h = new Date(), z = x => String(x).padStart(2, "0"); BT.journal.push(z(h.getHours()) + ":" + z(h.getMinutes()) + ":" + z(h.getSeconds()) + "  " + txt); if (BT.journal.length > 300) BT.journal.shift(); }
const STATS_ORDRES = {envoyes: 0, ok: 0, refus: 0, sansReponse: 0, echecs: 0, relances: 0};   // (30/11) pour le rapport du vélo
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
  bancTrame(o);   // (30/11) le banc d'essai du vélo (velo_test.js) note chaque trame telle quelle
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
  if (!tacx) await ecouter(0x1826, 0x2AD2, lireVelo, "vélo");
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
    BT.etat = e && e.name === "NotFoundError" ? "Aucun appareil choisi." : "Connexion impossible : " + (e && e.message || e); noteBT(BT.etat); return false;
  }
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
