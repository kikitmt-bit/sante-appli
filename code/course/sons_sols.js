/* ============ ce qu'on entend le long de chaque circuit ============
   Une ligne par circuit (COL.id) ; un circuit sans ligne roule sur un beau goudron, avec des oiseaux : rien à écrire pour qu'il marche.
     sols    [mètre, sol] : à partir de là, on roule sur… (les SOLS) ; le dernier va jusqu'à la ligne et reprend au début s'il n'y a rien à 0
     eaux    [mètre, de côté (m, + à droite), plus bas (m), force] : une eau qui fait vraiment du bruit, un barrage, une cascade, une fontaine ; un petit ruisseau ne s'entend pas (Kiki, 24/12)
     bois    [de, à, combien (0 à 1)] : des arbres tout près ; plus d'oiseaux, le vent dans les feuilles, le pic
     hauts   [de, à] : là-haut ; la buse, l'alouette, les clarines au loin
     absents [oiseaux] : ceux qui ne vivent pas là (les CHANTS de sons_nature.js)
   ?sol=bois : tout le tour sur ce sol-là, pour essayer. */
const SONS_CIRCUITS = {
  "velo-col": {sols: [[0, "lisse"], [51, "pont"], [73, "lisse"], [236, "grain"], [2003, "lisse"]],   // la grande route est neuve, la petite route du col est fatiguée ; le pont de pierre
    bois: [[455, 560, .35], [590, 692, 1], [842, 916, .9], [1190, 1395, .4], [1695, 1765, .5], [1842, 2000, .6]], hauts: [[700, 840], [925, 1260]]},
  "voie-verte": {sols: [[0, "gravier"], [78, "terre"], [450, "lisse"], [2190, "grain"], [2470, "lisse"], [2750, "terre"], [3593, "bois"], [3599, "terre"], [4510, "bois"], [4526, "terre"], [5752, "terrasse"], [5802, "terre"], [6361, "lisse"], [6382, "terre"], [6924, "gravier"]],   // la cour du club, le béton clair des prés, la petite route usée, le sable rose, les deux passerelles, le belvédère, l'avenue des Sources, l'allée du parc
    bois: [[205, 301, .7], [430, 656, .4], [880, 1110, .9], [2385, 2655, .5], [3145, 3225, .8], [3625, 4500, .8], [4536, 4891, 1], [5182, 5634, .6], [5815, 6255, .9], [6688, 6785, .7], [6785, 7375, .3]]},   // l'Allier est calme : on ne l'entend pas
  "grece": {sols: [[0, "pont"], [140, "lisse"], [1316, "pont"], [3051, "grain"], [3914, "pont"]], hauts: [[2620, 4083]], eaux: [[1098, -7.8, 0, .6]], absents: ["coucou", "mesange", "rougegorge"]},   // les dalles du quai, la route de la falaise, les ruelles, la petite route des vignes, les dalles du monastère ; la mer est calme : on ne l'entend pas ; la fontaine du dernier lacet, si, en passant devant ; ni coucou ni mésange sur une île sans bois
};
/* vol : la force du sol ; marque : un sol qu'on remarque en y entrant (les autres arrivent sans bruit) ; vit : ce que la vitesse change à sa hauteur (0 : rien, 1 : tout, comme des planches) ; pneu : ce que la largeur du pneu y fait ; crampons : leur ronron ne s'entend que sur du dur */
const SOLS = {
  lisse: {vol: .05, vit: .25, crampons: 1}, grain: {vol: .056, vit: .3, crampons: .8}, pont: {vol: .1, vit: .25, crampons: 1}, terre: {vol: .084, vit: .3, crampons: .15}, herbe: {vol: .05, vit: .2, crampons: 0}, neige: {vol: .1, vit: .2, crampons: 0},
  gravier: {vol: .17, vit: .3, crampons: 0, marque: true}, pave: {vol: .355, vit: .8, crampons: .4, marque: true}, bois: {vol: .48, vit: .85, crampons: .4, marque: true}, terrasse: {vol: .32, vit: .85, crampons: .4, marque: true}};
const SOL_VOULU = SOLS[PARAMS.get("sol")] ? PARAMS.get("sol") : null, SONS_ICI = Object.assign({sols: [[0, "lisse"]], eaux: [], bois: [], hauts: [], absents: []}, SONS_CIRCUITS[COL.id]);
function solEn(s) { if (SOL_VOULU) return SOL_VOULU; const i = idx(s), L = SONS_ICI.sols; let r = L[L.length - 1][1]; for (const [m, n] of L) if (m <= i) r = n; return r; }
const boisEn = s => { const i = idx(s); let k = 0; for (const [a, b, c] of SONS_ICI.bois) k = Math.max(k, c * lisse(a - 25, a + 10, i) * lisse(b + 25, b - 10, i)); return k; };
const hautEn = s => { const i = idx(s); return SONS_ICI.hauts.some(([a, b]) => i >= a && i <= b); };
