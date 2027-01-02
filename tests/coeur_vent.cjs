// Le cœur (la montre passe avant les poignées du vélo) et le ventilateur (1 km/h = 1,5 %) : node tests/coeur_vent.cjs
const assert = require("node:assert/strict"), monde = require("./appareils.cjs");
(async () => {
  { const {H, api: {MONTRE, recu, coeurDuVelo}} = monde(); H.t = 1;
    coeurDuVelo(72); assert.equal(MONTRE.h, 72);   // sans montre : les poignées (ou une ceinture)
    recu({k: "etat", n: 0, h: 140}); assert.equal(MONTRE.h, 140);
    for (let i = 0; i < 30; i++) { coeurDuVelo(50); assert.equal(MONTRE.h, 140); }
    recu({k: "etat", n: 0, h: 0}); coeurDuVelo(50); assert.equal(MONTRE.h, 140); }
  let statut = 204; const dits = [], M = monde({fetch: async u => { assert.match(u, /\/vent\/\d+$/); dits.push(+u.split("/").pop()); return {status: statut}; }}), {H, S, api: {CABLE, ventMaj}} = M;
  S.lance = true; CABLE.voulu = true;
  const a = async kmh => { S.vL = kmh / 3.6; H.t += 500; await ventMaj(); return dits[dits.length - 1]; };
  assert.equal(await a(0), 1); for (let k = 2; k <= 66; k += 2) assert.equal(await a(k), k * 1.5); assert.equal(await a(12), 18); assert.equal(await a(30), 45); assert.equal(await a(67), 100); assert.equal(await a(120), 100);
  const n = dits.length; for (let k = 0; k < 8; k++) await a(120); assert.equal(dits.length - n, 2);   // vitesse stable : un signe de vie toutes les 2 s
  S.pause = true; assert.equal(await a(30), 0); const m = dits.length; await a(30); assert.equal(dits.length, m); S.pause = false;
  assert.equal(await a(30), 45); S.mode = null; assert.equal(await a(30), 0); S.mode = "vraie"; M.m.document.hidden = true; assert.equal(await a(30), 0); M.m.document.hidden = false;
  assert.equal(await a(30), 45);
  statut = 200; const q = dits.length; for (let k = 0; k < 120; k++) await a(30); assert.ok(dits.length - q < 10);   // ancien programme : on n'insiste pas
  // (2/01) prêt avant le premier coup de pédale : dès qu'on touche ROULER, pendant le chargement, puis en attendant ; jamais au menu, en pause, pour un essai, ni plus de 3 minutes
  statut = 204; H.t += 2e4; S.lance = false; S.mode = null; const CH = M.m.CHANTIER;
  await a(0); assert.equal(dits.at(-1), 0); CH.depart = "vraie"; assert.equal(await a(0), 8); CH.depart = null; S.mode = "vraie"; assert.equal(await a(0), 8);
  S.pause = true; assert.equal(await a(0), 0); S.pause = false; assert.equal(await a(0), 8); S.lance = true; assert.equal(await a(10), 15);
  S.lance = false; S.mode = "essai"; assert.equal(await a(0), 0); S.mode = "vraie"; assert.equal(await a(0), 8); for (let k = 0; k < 370; k++) await a(0); assert.equal(dits.at(-1), 0);
  CABLE.voulu = false; const z = dits.length; H.t += 1e6; await a(30); assert.equal(dits.length, z);   // ailleurs que sur l'écran du vélo : rien
  console.log("cœur et ventilateur : tout va bien");
})().catch(e => { console.error(e); process.exitCode = 1; });
