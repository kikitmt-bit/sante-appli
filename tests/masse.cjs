// node tests/masse.cjs
// Ton poids : d'où il vient (Options, Poké Fit, 75 kg), ce qu'il change sur la route, et ce que reçoit un Tacx.
const assert = require("node:assert/strict"), creer = require("./appareils.cjs");
const total = (D = {}, reglages = {}) => { const M = creer({D}, reglages); return {M, kg: M.api.MASSE, r: M.reglages}; };

// rien de connu : les 85 kg de toujours ; un chiffre impossible est ignoré
for (const D of [{}, {poids: null}, {poids: {kg: 12}}, {poids: {kg: "?"}}, {poids: {kg: 900}}]) assert.equal(total(D).kg, 85);
// la pesée de Poké Fit, au dixième, plus les 10 kg du vélo ; elle reste sur l'appareil pour rouler sans réseau
const a = total({api: true, inscrit: true, poids: {kg: 62.44, jour: "2026-01-02"}}); assert.equal(a.kg, 72.4); assert.deepEqual(a.r.bulle_poids_pokefit, {kg: 62.4, jour: "2026-01-02"});
assert.equal(total({api: true, horsLigne: true}, a.r).kg, 72.4);
assert.equal(total({api: true, inscrit: true}, a.r).kg, 85); assert.equal(a.r.bulle_poids_pokefit, null);   // un autre joueur, sans pesée : jamais celle d'avant
// le poids réglé à la main passe devant, et 0 rend celui de Poké Fit
assert.equal(total({poids: {kg: 62.4}}, {bulle_poids: 90}).kg, 100);
const b = total({poids: {kg: 62.4}}); b.M.api.reglerPoids(90); assert.deepEqual([b.r.bulle_poids, b.M.api.poidsVoulu()], [90, 90]); b.M.api.reglerPoids(0); assert.deepEqual([b.r.bulle_poids, b.M.api.poidsVoulu()], [null, 62.4]);
b.M.api.reglerPoids(5000); assert.equal(b.M.api.poidsVoulu(), 62.4);

// même effort (150 W) : 20 kg de plus se sentent dans une côte à 7 %, presque pas sur le plat
const vitesse = (kg, pente) => { const {M} = total({poids: {kg}}); let v = 5; for (let k = 0; k < 4000; k++) v = M.api.physiqueVelo(v, 150, pente, .1); return v * 3.6; };
const cote = 1 - vitesse(85, .07) / vitesse(65, .07), plat = 1 - vitesse(85, 0) / vitesse(65, 0);
assert(cote > .15 && cote < .25 && plat > 0 && plat < .06, `côte ${cote}, plat ${plat}`); assert(vitesse(85, -.05) > vitesse(65, -.05));   // et en descente, plus lourd va plus vite
console.log(`poids : bon (20 kg de plus : ${Math.round(cote * 100)} % moins vite à 7 %, ${Math.round(plat * 100)} % sur le plat)`);
