// riviere/coeur.js : quand la montre est réveillée, gardée éveillée et laissée tranquille (lancé par tests/test_pathetico.py)
const fs = require("fs"), vm = require("vm"), path = require("path"), assert = require("assert");
const SOURCE = fs.readFileSync(path.join(__dirname, "../riviere/coeur.js"), "utf8") + ";this.COEUR = COEUR";
function essai(reponse) {
  let t = 1e6; const env = {demandes: [], timers: [], ecoutes: {}, relais: 0}, ecoute = (n, f) => env.ecoutes[n] = f;
  const ctx = {URLSearchParams, TextEncoder, TextDecoder, location: {search: ""}, performance: {now: () => t}, Date: {now: () => t}, setTimeout() {}, clearInterval() {}, setInterval: f => env.timers.push(f),
    document: {visibilityState: "visible", addEventListener: ecoute}, addEventListener: ecoute, WebSocket: function () { env.relais++; },
    fetch: async (u, o) => { env.demandes.push(JSON.parse(o.body).a); return reponse; }};
  vm.createContext(ctx); vm.runInContext(SOURCE, ctx);
  return {env, COEUR: ctx.COEUR, cacher() { ctx.document.visibilityState = "hidden"; env.ecoutes.visibilitychange(); },
    async avance(min, pedale) { for (let i = 0; i < min * 12; i++) { t += 5000; if (pedale) ctx.COEUR.tic(5, true); env.timers.forEach(f => f()); await new Promise(setImmediate); } }};
}
const ok = {ok: true, status: 200, json: async () => ({ok: true, lien: "ab12cd34"})};
(async () => {
  let e = essai(ok); await e.avance(20, false); assert.deepEqual(e.env.demandes, ["debut", "encore", "fin"], "10 min sans pédaler : elle s'arrête"); assert.equal(e.env.relais, 2);
  await e.avance(1, true); assert.equal(e.env.demandes.at(-1), "debut", "il repédale : elle repart");
  e = essai(ok); await e.avance(30, true); e.COEUR.fin(); await e.avance(5, false); assert.deepEqual(e.env.demandes, ["debut", "encore", "encore", "encore", "fin"]);
  e = essai(ok); e.cacher(); await e.avance(3, false); assert.deepEqual(e.env.demandes, ["debut", "fin"], "revenu au menu sans pédaler");
  e = essai(ok); await e.avance(1, true); e.cacher(); await e.avance(3, true); assert.deepEqual(e.env.demandes, ["debut"], "le menu pendant une séance ne l'arrête pas");
  e = essai({ok: false, status: 403}); await e.avance(10, true); assert.deepEqual(e.env.demandes, ["debut"], "un ami : on n'insiste pas");
  e = essai(ok); e.COEUR.cable(90); assert.equal(e.COEUR.tic(1, true), 90); await e.avance(1, false); assert.equal(e.COEUR.bpm(), 0, "les mains lâchent le guidon : plus de vieux chiffre"); assert.equal(e.COEUR.moyenne(), 90);
})().catch(x => { console.error(x); process.exit(1); });
