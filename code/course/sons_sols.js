/* ============ ce qu'on entend le long de chaque circuit ============
   Une ligne par circuit (COL.id) ; un circuit sans ligne roule sur un beau goudron, avec des oiseaux : rien à écrire pour qu'il marche.
     sols    [mètre, sol] : à partir de là, on roule sur… (les SOLS) ; le dernier va jusqu'à la ligne et reprend au début s'il n'y a rien à 0
     eaux    [mètre, de côté (m, + à droite), plus bas (m), force] : un ruisseau, une fontaine
     bois    [de, à, combien (0 à 1)] : des arbres tout près ; plus d'oiseaux, le vent dans les feuilles, le pic
     hauts   [de, à] : là-haut ; la buse, l'alouette, les clarines au loin
   ?sol=bois : tout le tour sur ce sol-là, pour essayer. */
const SONS_CIRCUITS = {
  "velo-col": {sols: [[0, "lisse"], [51, "pont"], [73, "lisse"], [236, "grain"], [2003, "lisse"]],   // la grande route est neuve, la petite route du col est fatiguée ; le pont de pierre
    eaux: [[62, 0, 5, 1], [575, 37, 9, .8]], bois: [[455, 560, .35], [590, 692, 1], [842, 916, .9], [1190, 1395, .4], [1695, 1765, .5], [1842, 2000, .6]], hauts: [[700, 840], [925, 1260]]},
};
/* vol : la force du sol ; vit : ce que la vitesse change à sa hauteur (0 : rien, 1 : tout, comme des planches) ; pneu : ce que la largeur du pneu y fait ; crampons : leur ronron ne s'entend que sur du dur */
const SOLS = {
  lisse: {vol: .3, vit: .25, crampons: 1}, grain: {vol: .42, vit: .3, crampons: .8}, pont: {vol: .4, vit: .25, crampons: 1}, pave: {vol: .42, vit: .8, crampons: .4},
  gravier: {vol: .42, vit: .3, crampons: 0}, terre: {vol: .38, vit: .3, crampons: .15}, herbe: {vol: .36, vit: .2, crampons: 0},
  bois: {vol: .44, vit: .85, crampons: .4}, terrasse: {vol: .4, vit: .85, crampons: .4}, neige: {vol: .4, vit: .2, crampons: 0}};
const SOL_VOULU = SOLS[PARAMS.get("sol")] ? PARAMS.get("sol") : null, SONS_ICI = Object.assign({sols: [[0, "lisse"]], eaux: [], bois: [], hauts: []}, SONS_CIRCUITS[COL.id]);
function solEn(s) { if (SOL_VOULU) return SOL_VOULU; const i = idx(s), L = SONS_ICI.sols; let r = L[L.length - 1][1]; for (const [m, n] of L) if (m <= i) r = n; return r; }
const boisEn = s => { const i = idx(s); let k = 0; for (const [a, b, c] of SONS_ICI.bois) k = Math.max(k, c * lisse(a - 25, a + 10, i) * lisse(b + 25, b - 10, i)); return k; };
const hautEn = s => { const i = idx(s); return SONS_ICI.hauts.some(([a, b]) => i >= a && i <= b); };
