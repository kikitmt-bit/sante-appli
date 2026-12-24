// node tests/masse.cjs
// Ton poids et ta taille : d'où ils viennent (Options, Poké Fit, 75 kg et 1,75 m), et ce qu'ils changent sur la route.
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

// la taille : 175 cm sans réglage (l'air d'avant, le Tacx aussi), en centimètres ou en mètres, un chiffre impossible est ignoré
const t0 = total(); assert.equal(t0.M.api.AIR, .192); assert.equal(t0.M.api.pageAir()[5], 38);
for (const [x, cm] of [[190, 190], [1.9, 190], ["1.62", 162], [19, 175], [900, 175], ["?", 175], [0, 175]]) { t0.M.api.reglerTaille(x); assert.equal(t0.M.api.tailleVoulue(), cm, String(x)); }
t0.M.api.reglerTaille(190); assert.equal(t0.r.bulle_taille, 190); assert(total({}, {bulle_taille: 190}).M.api.AIR > .2);

// même effort (150 W)
const vitesse = (kg, cm, pente) => { const {M} = total({poids: {kg}}, {bulle_taille: cm}); let v = 5; for (let k = 0; k < 4000; k++) v = M.api.physiqueVelo(v, 150, pente, .1); return v * 3.6; };
const perd = (a, b) => 1 - b / a, dit = x => (100 * x).toFixed(1).replace(".", ",") + " %";
const cote = perd(vitesse(65, 175, .07), vitesse(85, 175, .07)), plat = perd(vitesse(65, 175, 0), vitesse(85, 175, 0)), grand = perd(vitesse(75, 160, 0), vitesse(75, 190, 0)), grandCote = perd(vitesse(75, 160, .07), vitesse(75, 190, .07));
assert(cote > .15 && cote < .25 && plat > .02 && plat < .08, `poids : côte ${cote}, plat ${plat}`); assert(vitesse(85, 175, -.05) > vitesse(65, 175, -.05));   // et en descente, plus lourd va plus vite
assert(grand > .02 && grand < .05 && grandCote >= 0 && grandCote < .005, `taille : plat ${grand}, côte ${grandCote}`);
console.log(`poids et taille : bon (20 kg de plus : ${dit(cote)} moins vite à 7 %, ${dit(plat)} sur le plat ; 30 cm de plus : ${dit(grandCote)} à 7 %, ${dit(grand)} sur le plat)`);
