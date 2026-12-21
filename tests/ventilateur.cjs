// Le vent du ventilateur suit la vitesse (riviere/jeu/cable.js) : node tests/ventilateur.cjs
const fs = require("fs"), path = require("path"), assert = require("assert");
const src = fs.readFileSync(path.join(__dirname, "../riviere/jeu/cable.js"), "utf8");
const bloc = src.slice(src.indexOf("const VENT = {"), src.indexOf("setInterval(ventMaj"));
let ici = 0, dits = [], statut = 204;
const S = {mode: "vraie", lance: true, pause: false, vL: 0}, FILM = {actif: false}, document = {hidden: false}, CABLE = {voulu: true, faux: false};
const maj = new Function("S", "FILM", "document", "CABLE", "PARAMS", "performance", "clamp", "noteBT", "fetch", bloc + "; return ventMaj;")(
  S, FILM, document, CABLE, new Map(), {now: () => ici}, (x, a, b) => Math.min(b, Math.max(a, x)), () => {}, async u => { dits.push(+u.split("/").pop()); return {status: statut}; });
const a = async kmh => { S.vL = kmh / 3.6; ici += 500; await maj(); return dits[dits.length - 1]; };
(async () => {
  assert.equal(await a(0), 1); for (let k = 2; k <= 66; k += 2) assert.equal(await a(k), k * 1.5); assert.equal(await a(12), 18); assert.equal(await a(30), 45); assert.equal(await a(67), 100); assert.equal(await a(120), 100);
  const n = dits.length; for (let k = 0; k < 8; k++) await a(120); assert.equal(dits.length - n, 2);   // vitesse stable : un signe de vie toutes les 2 s
  S.pause = true; assert.equal(await a(30), 0); const m = dits.length; await a(30); assert.equal(dits.length, m); S.pause = false;
  assert.equal(await a(30), 45); S.mode = null; assert.equal(await a(30), 0); S.mode = "vraie"; document.hidden = true; await a(30); document.hidden = false;
  statut = 200; const q = dits.length; for (let k = 0; k < 120; k++) await a(30); assert.ok(dits.length - q < 10);   // ancien programme : on n'insiste pas
  CABLE.voulu = false; const z = dits.length; ici += 1e6; await a(30); assert.equal(dits.length, z);   // ailleurs que sur le vélo : rien
  console.log("ventilateur : ok");
})().catch(e => { console.error(e); process.exit(1); });
