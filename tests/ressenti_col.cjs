// Ce que les jambes sentent dans le petit col (21/12, Kiki : « 0 % d'erreur ») : node tests/ressenti_col.cjs [--montrer]
// Le vrai code du jeu, un faux DKN (un ordre toutes les 500 ms, 0,3 s de retard, 32 crans, la cadence une fois par seconde) et 9 cyclistes inventés
// (3 puissances × 3 façons de changer de vitesse). La référence est un vrai vélo : la route + l'inertie des 85 kg, le rapport qui passe en 0,4 s.
// Trois mesures : résistance fausse (plus de 25 % d'écart, en côte) ; secousses sans avoir touché au rapport depuis 2 s ; rebonds après un changement.
const fs = require("node:fs"), assert = require("node:assert/strict");
const jeu = fs.readFileSync("riviere/jeu/capteurs.js", "utf8") + "\n" + fs.readFileSync("riviere/jeu/cable.js", "utf8");
const PROFIL = [[0,0.0],[28,1.9],[54,2.6],[80,3.1],[106,3.4],[134,3.7],[160,5.8],[185,7.1],[214,8.2],[240,8.6],[268,8.5],[293,8.3],[319,7.1],[345,8.0],[373,5.8],[399,7.5],[424,8.2],[452,8.7],[477,8.8],[503,8.4],[528,7.8],[555,8.5],[582,5.3],[610,7.6],[636,8.3],[662,8.4],[692,8.2],[720,6.8],[745,7.0],[772,5.5],[799,4.3],[829,-5.8],[863,-8.6],[896,-8.9],[934,-9.3],[963,-9.4],[993,-9.8],[1025,-10.3],[1059,-10.6],[1095,-10.9],[1132,-11.1],[1171,-9.9],[1211,-9.2],[1252,-7.4],[1292,-6.5],[1331,-5.2],[1370,-3.6],[1406,-2.7],[1441,-2.4],[1474,-2.6],[1506,-3.3],[1537,-3.2]];   // [mètres, pente en %]
const TOUR = PROFIL.at(-1)[0];
function penteEn(s) {
  s = Math.max(0, Math.min(TOUR, s)); let i = 1; while (i < PROFIL.length - 1 && PROFIL[i][0] < s) i++;
  const [a, p] = PROFIL[i - 1], [b, q] = PROFIL[i]; return (p + (q - p) * (s - a) / (b - a)) / 100;
}
async function rouler(watts, volant, bas, haut) {
  let t = 0, ordre = 1;
  const S = {mode: "vraie", lance: true, s: 0, t: 0, vd: 0, tour: 1};
  const monde = {S, AbortController, MACHINE: {physique: true, masse: 85, allure: 1}, MACHINE_NOM: "velo", RIVAUX: {t0: null, liste: []}, MONTRE: {},
    PISTE: {PENTE: new Proxy({}, {get: (_, k) => penteEn(+k)}), COURB: [0]}, idx: s => s, performance: {now: () => t}, document: {getElementById: () => null, hidden: false},
    window: {}, localStorage: {getItem: () => null, setItem() {}}, PARAMS: new URLSearchParams(), clamp: (x, a, b) => Math.max(a, Math.min(b, x)), lireReglage: (_, d) => d,
    ecrireReglage() {}, setInterval() {}, setTimeout() {}, clearTimeout() {}, fetch: u => { ordre = +u.split("/").pop(); return Promise.resolve({status: 204}); },
    NIVEAU: {id: "col"}, ACCUEIL_BULLE: false, PAYSAGES: {}, CHANTIER: {etapes: []}, navigator: {}, FILM: {}};
  const {CABLE, BT, JAMBES: J, COMMANDE_CABLE: c, BOITE, ...a} = new Function(...Object.keys(monde), jeu + `
    return {CABLE, BT, JAMBES, COMMANDE_CABLE, BOITE, jambesMaj, appliquerChargeCable, tableNiveau, developpement, forceRoute, changerVitesse};`)(...Object.values(monde));
  CABLE.voulu = true; CABLE.nTrames = 1; c.disponible = true; BT.wattsVus = true; BT.puissance = 0;
  const dt = .02, L = [], retard = [], devs = []; let w = 2, envie = .3, d1 = 0, change = 0, tBas = 0, tHaut = 0, niv = 1, acc = 0, avant = 0;
  const frein = (n, cad) => (.040 + .00482 * n) * Math.pow(Math.max(cad, 1), 1.75) / Math.max(w, .1);   // sa table, en Nm
  for (let k = 0; k < 30000 && S.s < TOUR; k++) {
    t += dt * 1000; S.t = t / 1000;
    const cad = w * 9.549, dev = a.developpement(BT.braquet), pente = penteEn(S.s);
    if (t - d1 >= 1000) { d1 = t; BT.cadence = Math.round(cad); BT.puissance = Math.round(a.tableNiveau(c.niveau) * Math.pow(BT.cadence, 1.75)); }
    CABLE.vu = t; S.vd = BT.v; a.jambesMaj(dt, pente); a.appliquerChargeCable(J.pc, J.cad); if (k % 5 === 0) for (let j = 0; j < 3; j++) await Promise.resolve();
    S.s += BT.v * dt; retard.push(ordre); if (retard.length > 15) niv += (retard.shift() - niv) * dt / .12;
    const T = frein(niv, cad), but = watts * (pente > .02 ? 1.12 : pente < -.02 ? .8 : 1), pousse = envie * 130 * Math.max(0, 1 - cad / 185);
    envie = Math.min(1, Math.max(.05, envie + (but - pousse * w) / 900 * dt / .45 * (cad > 88 ? .4 : 1) - (cad > 95 ? .25 * dt : 0)));   // le cycliste cherche ses watts
    w = Math.max(.6, w + (pousse - T) / volant * dt);
    if (t - change > 1500) {   // ses vitesses : plus facile quand il peine, plus dur quand il mouline
      tBas = cad < bas || pente > .02 && T > 34 ? tBas + dt : 0; tHaut = cad > haut && J.engage || cad > 92 ? tHaut + dt : 0;
      const sens = tBas > .5 && BT.braquet > 1 ? -1 : tHaut > .7 && BT.braquet < BOITE.n ? 1 : 0;
      if (sens) { a.changerVitesse(sens); change = t; tBas = tHaut = 0; }
    }
    acc += ((BT.v - avant) / dt - acc) * dt / .5; avant = BT.v; devs.push(dev); if (devs.length > 20) devs.shift();
    if (k % 5 === 0) L.push({t: S.t, pente, g: BT.braquet, T, vrai: Math.min(frein(32, cad), Math.max(frein(1, cad), (a.forceRoute(BT.v, pente) + 85 * acc) * devs[0] / 6.283))});
  }
  const R = {cote: 0, fausse: 0, libre: 0, secousse: 0, change: 0, rebond: 0}, ch = L.map((_, i) => i).filter(i => i && L[i].g !== L[i - 1].g); let dernier = -999;
  for (let i = 60; i < L.length; i++) {   // après les 6 premières secondes ; une ligne = 0,1 s
    if (ch.includes(i)) dernier = i;
    if (L[i].pente > .02) { R.cote++; if (Math.abs(L[i].T / L[i].vrai - 1) > .25) R.fausse++; }
    if (i - dernier >= 20) { R.libre++; const b = Math.abs(L[i].T - L[i - 10].T); if (b >= 5 && b > Math.abs(L[i].vrai - L[i - 10].vrai) + 2.5) R.secousse++; }
  }
  ch.forEach((d, k) => {
    const f = Math.min(d + 35, (ch[k + 1] ?? L.length) - 1); if (d < 60 || f - d < 20) return;
    const s = Math.sign(L[d].g - L[d - 1].g), bout = x => s * Math.max(...L.slice(d, f + 1).map(l => s * l[x])); R.change++;
    if (s * (bout("T") - L[f].T) >= 5 && s * (bout("T") - bout("vrai")) > 2.5) R.rebond++;   // il dépasse là où il va finir, sans que le vrai vélo le fasse
  });
  return R;
}
(async () => {
  const total = {};
  for (const watts of [170, 230, 280]) for (const [volant, bas, haut] of [[4, 52, 76], [7, 58, 84], [12, 66, 95]]) {
    const r = await rouler(watts, volant, bas, haut); for (const k in r) total[k] = (total[k] || 0) + r[k];
    if (process.argv.includes("--montrer")) console.log(watts + " W", JSON.stringify(r));
  }
  const fausse = 100 * total.fausse / total.cote, secousse = 100 * total.secousse / total.libre;
  console.log(`petit col : résistance fausse ${fausse.toFixed(2)} % de la montée · secousses ${secousse.toFixed(2)} % · rebonds ${total.rebond} sur ${total.change} changements de rapport`);
  assert.ok(fausse < .5 && secousse < .3 && total.rebond <= 1);
})().catch(e => { console.error(e); process.exitCode = 1; });
