// node tests/test_coeur_velo.cjs : la montre passe avant les poignées du vélo (19/12)
const fs = require("node:fs"), assert = require("node:assert/strict");
const src = fs.readFileSync("riviere/jeu/montre.js", "utf8");
const f = n => src.match(new RegExp("function " + n + "\\([\\s\\S]*?\\n}"))[0];
const MONTRE = {n: 0, vu: 0, h: 0}, BT = {coeur: 0};
const {recu, coeurDuVelo} = new Function("MONTRE", "BT", "performance", "rattraper", f("coeurDuVelo") + f("recu") + "\nreturn {recu, coeurDuVelo};")(MONTRE, BT, {now: () => 1}, () => 0);
coeurDuVelo(72); assert.equal(MONTRE.h, 72);                    // sans montre : les poignées (ou une ceinture)
recu({k: "etat", n: 0, h: 140}); assert.equal(MONTRE.h, 140);
for (let i = 0; i < 30; i++) { coeurDuVelo(50); assert.equal(MONTRE.h, 140); }
recu({k: "etat", n: 0, h: 0}); coeurDuVelo(50); assert.equal(MONTRE.h, 140);
console.log("cœur : la montre passe avant le vélo");
