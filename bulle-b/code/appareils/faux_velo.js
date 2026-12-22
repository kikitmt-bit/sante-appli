/* ============ le faux home trainer, pour essayer sans vélo (?faux_trainer=200) et pour l'ami d'essai (?faux_ami=1) ============ */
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
    else if (!F.sansPente && !F.colle) F.colle = (F.niveau = niveauPour(Math.max(0, 735.75 * (F.pente / 100 + F.crr) * vb), F.cadence)) === 10;   // l'air (cw) : le vrai l'ignore (niveau 1 à plat au banc) ; (essai éclair) arrivé au niveau 1, il n'en bouge plus jusqu'au prochain ordre
    const voulue = F.pedale ? Math.max(Math.min(F.cadPref, Math.pow(F.watts / K(F.niveau), 0.5714285714285714)), 35) : 0;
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
    if (!F.evt && F.cadence > 30) { const r = Math.random(); if (r < 0.002380952380952381) F.evt = {k: "pause", fin: t + 4 + Math.random() * 6}; else if (r < 0.011111111111111112) F.evt = {k: "relance", fin: t + 8 + Math.random() * 10}; }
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

/* le contrôle sans appareil : des trames écrites à la main, lues par les mêmes fonctions (window.__trames()) */
window.__trames = () => {
  const dv = o => new DataView(new Uint8Array(o).buffer), r = {};
  r.velo = lireVelo(dv([0x44, 0x02, 0xC4, 0x09, 0xB4, 0x00, 0xC8, 0x00, 0x8C]));          // 25,00 km/h, 90 tr/min, 200 W, cœur 140
  r.puissance = lirePuissance(dv([0x00, 0x00, 0xFA, 0x00]));                               // 250 W
  r.coeur = lireCoeur(dv([0x00, 0x8E]));                                                    // 142
  let v = 0; for (let k = 0; k < 6000; k++) v = physiqueVelo(v, 200, 0, .02); r.plat_200w_kmh = +(v * 3.6).toFixed(1);
  v = 0; for (let k = 0; k < 6000; k++) v = physiqueVelo(v, 200, .06, .02); r.cote6_200w_kmh = +(v * 3.6).toFixed(1);
  return r;
};

// (16/11) ?faux_trainer=200 dans l'adresse : le faux home trainer se relie tout seul (essais sans appareil)
if (PARAMS.has("faux_trainer") || PARAMS.has("faux_ami")) setTimeout(() => relierCapteur(true), 0);   // (17/12) ?faux_ami : l'ami d'essai aussi
