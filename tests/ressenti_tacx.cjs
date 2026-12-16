// Depuis la racine du dépôt : node tests/ressenti_tacx.cjs [--montrer]
// Le vélo DKN de Kiki (câble, rapports virtuels) et le Tacx Flow de l'ami (FE-C, vrai VTT) sur la même route, au même effort : même vitesse ?
const fs = require("node:fs"), assert = require("node:assert/strict"), creerFauxTacx = require("./faux_tacx.js");
const lire = p => fs.readFileSync(p, "utf8");
const jeu = ["capteurs", "tacx", "cable"].map(n => lire(`riviere/jeu/${n}.js`)).join("\n");
const ROUTE = [[60, 0], [100, .05], [45, -.04], [60, .02], [60, .07], [40, 0]];   // secondes, pente
const penteA = t => { for (const [d, p] of ROUTE) { if (t < d) return p; t -= d; } return ROUTE.at(-1)[1]; }, DUREE = ROUTE.reduce((a, r) => a + r[0], 0);

function monde(reglages = {}) {
  const H = {t: 0, flux: null, pente: 0}, S = {mode: "vraie", lance: false, s: 0, t: 0, vd: 0, v: 0};
  const m = {S, AbortController, MACHINE: {physique: true, masse: 85, allure: 1}, MACHINE_NOM: "velo", RIVAUX: {t0: null, liste: []}, MONTRE: {}, ACCUEIL_BULLE: true, PAYSAGES: {},
    PISTE: {get PENTE() { return [H.pente]; }}, idx: () => 0, performance: {now: () => H.t}, document: {getElementById: () => null, hidden: false}, navigator: {bluetooth: {requestDevice: async () => H.app}},
    window: {}, localStorage: {getItem: () => null, setItem() {}}, PARAMS: new URLSearchParams(), clamp: (x, a, b) => Math.max(a, Math.min(b, x)), lireReglage: (k, d) => reglages[k] ?? d,
    ecrireReglage: (k, v) => { reglages[k] = v; }, setInterval() {}, setTimeout: f => { setImmediate(f); }, clearTimeout() {}, EventSource: class { constructor() { H.flux = this; } }, fetch: async () => ({status: 204}),
    vitesseCapteur(v) { S.v = v; S.vd = v; }, demarrerChrono() { S.lance = true; }, annoncer() {}, fmt: String, NIVEAU: {id: "essai"}, majAuto() {}};
  const api = new Function(...Object.keys(m), jeu + "\nreturn {CABLE, BT, JAMBES, COMMANDE_CABLE, BOITE, STATS_ORDRES, brancherCable, capteursMaj, changerVitesse, relierCapteur, physiqueVelo, pagePente, pagePoids, messageFEC, pedalageReel, tableNiveau};")(...Object.values(m));
  return {H, S, m, api, reglages};
}
const pause = () => new Promise(r => setImmediate(r));
async function tick(M, dt) { M.H.t += dt * 1000; M.S.t = M.H.t / 1000; M.H.pente = penteA(M.S.t); M.api.capteursMaj(dt); }

async function surLeTacx(watts, o = {}) {
  const M = monde(o.reglages), F = creerFauxTacx({watts, maintenant: () => M.H.t, ...o}); M.H.app = F.app;
  const relie = M.api.relierCapteur(); for (let i = 0; i < 40; i++) { M.H.t += 100; await pause(); } assert.equal(await relie, true, M.api.BT.etat);
  assert.deepEqual([F.masse, F.air], [85, .38]); M.H.t = 0; F.ordres.length = 0;
  const l = []; let som = 0, n = 0, d = 0;
  for (let k = 0; k < DUREE * 40; k++) {
    F.avancer(.025); if (k % 10 === 0) F.trame(); await tick(M, .025); await pause();
    if (M.S.t > 15) { som += M.api.BT.puissance; n++; } d += M.S.v * .025;
    if (k % 40 === 0) l.push({t: Math.round(M.S.t), v: M.S.v * 3.6, w: M.api.BT.puissance, roue: F.v * 3.6, frein: F.pente, cad: F.cad});
  }
  assert.deepEqual(F.erreurs, []); return {M, F, l, d, w: som / n};
}
async function surLeDKN(watts) {
  const M = monde(), {api} = M; api.CABLE.voulu = true; api.brancherCable(); const dire = o => M.H.flux.onmessage({data: JSON.stringify(o)}); dire({k: "pilote", version: 2});
  let cad = 60, tours = 0, som = 0, n = 0, d = 0, tV = 0; const l = [];
  for (let k = 0; k < DUREE * 40; k++) {
    const niv = api.COMMANDE_CABLE.niveau; cad += (Math.max(35, Math.min(85, Math.pow(watts / api.tableNiveau(niv), 1 / 1.75))) - cad) * .025 / .8; tours += cad / 60 * .025;
    if (k % 40 === 0) dire({k: "d1", tours: Math.floor(tours), cad: Math.round(cad)});
    if (M.S.t - tV > 2 && (cad < 58 || cad > 78 || api.JAMBES.accroche < .5)) { api.changerVitesse(cad < 58 ? -1 : 1); tV = M.S.t; }
    await tick(M, .025); await pause();
    if (M.S.t > 15) { som += api.JAMBES.pw * api.JAMBES.accroche; n++; } d += M.S.v * .025;
    if (k % 40 === 0) l.push({t: Math.round(M.S.t), v: M.S.v * 3.6, w: api.BT.puissance, cad});
  }
  return {l, d, w: som / n};
}

(async () => {
  // les octets, calculés à la main : 5 % = 20500 = 0x5014 ; 75 kg + vélo de 10 kg
  const M0 = monde();
  assert.deepEqual(M0.api.messageFEC(M0.api.pagePente(500)).slice(0, 12), [0xA4, 9, 0x4F, 5, 51, 255, 255, 255, 255, 0x14, 0x50, 100]);
  assert.deepEqual(M0.api.pagePoids(85), [55, 0x4C, 0x1D, 255, 0x8F, 12, 70, 0]);

  for (const watts of [120, 180, 240]) {
    const a = await surLeDKN(watts), b = await surLeTacx(watts), fin = (x, t) => x.l.find(q => q.t === t);
    const attendu = w => { let v = 0; for (let k = 0; k < 4000; k++) v = M0.api.physiqueVelo(v, w, .05, .05); return v * 3.6; };
    console.log(`${watts} W : DKN ${a.d.toFixed(0)} m à ${a.w.toFixed(0)} W · Tacx ${b.d.toFixed(0)} m à ${b.w.toFixed(0)} W · fin de côte à 5 % : ${fin(a, 155).v.toFixed(1)} / ${fin(b, 155).v.toFixed(1)} km/h (théorie ${attendu(watts).toFixed(1)})`);
    if (process.argv.includes("--montrer")) for (let t = 10; t < DUREE; t += 5) console.log([t, (penteA(t) * 100) + " %", "DKN", fin(a, t)?.v.toFixed(1), Math.round(fin(a, t)?.w) + " W", Math.round(fin(a, t)?.cad), "| Tacx", fin(b, t)?.v.toFixed(1), fin(b, t)?.w + " W", Math.round(fin(b, t)?.cad), "roue", fin(b, t)?.roue.toFixed(1), "frein", fin(b, t)?.frein].join("  "));
    assert.ok(Math.abs(fin(b, 155).v / attendu(fin(b, 155).w) - 1) < .06);
    assert.ok(Math.abs(b.d / a.d - 1) < .06, `écart ${((b.d / a.d - 1) * 100).toFixed(1)} %`);
    const t = b.F.ordres.map(o => o.t); for (let i = 1; i < t.length; i++) assert.ok(t[i] - t[i - 1] >= 900, "deux ordres trop proches");
    assert.ok(Math.max(...b.F.ordres.map(o => o.pente)) > 6.5 && Math.min(...b.F.ordres.map(o => o.pente)) <= -1.9);
  }
  // l'étalonnage : un Tacx qui lit 20 % trop bas, réglé sur 125 %, redonne la même route
  const juste = await surLeTacx(180), bas = await surLeTacx(180, {echelle: .8, reglages: {riviere_watts_k: 1.25}});
  assert.ok(Math.abs(bas.d / juste.d - 1) < .02); assert.ok(juste.M.reglages.riviere_watts_moy > 100);
  // sans cadence (le Flow la devine, elle peut manquer) : il roule pareil et les jambes tournent ; arrêt : la vitesse retombe
  const muet = await surLeTacx(180, {sansCadence: true}); assert.ok(Math.abs(muet.d / juste.d - 1) < .02); assert.deepEqual(muet.M.api.pedalageReel(), {cad: 70, engage: true});
  juste.F.pedale = false; for (let k = 0; k < 400; k++) { juste.F.avancer(.025); if (k % 10 === 0) juste.F.trame(); await tick(juste.M, .025); await pause(); }
  assert.equal(juste.M.api.JAMBES.engage, false); assert.ok(juste.M.api.BT.puissance < 10);
  console.log("Tacx : tout va bien");
})().catch(e => { console.error(e); process.exitCode = 1; });
