/* ============ dehors : les oiseaux, le ruisseau, le vent dans les feuilles, la nuit ============
   Un oiseau chante, au loin, puis plus rien pendant une ou deux minutes (un peu moins dans les bois) : le silence compte autant. Les grillons sont rares : un court moment, la nuit ou au couchant, dans les prés. Jamais deux fois de suite le même, jamais tout à fait la même voix ni le même endroit ;
   parfois un autre lui répond de l'autre côté. Qui chante dépend de l'heure (AMBIANCE.cle), des arbres et de la hauteur (sons_sols.js). Une nouvelle ambiance sans ligne ici : les oiseaux du jour. */
const CHANTS = {   // sa chance ; bois : seulement sous les arbres ; haut : seulement là-haut ; vol : sa force
  jour: {mesange: 3, pinson: 3, merle: 2, merle2: 2, rougegorge: 1.5, coucou: 1, tourterelle: 1.4, pic: 2.5, buse: 2, alouette: 3, troupeau: 2.5},
  brume: {merle: 3, merle2: 3, rougegorge: 3, tourterelle: 2, coucou: 1.5, pic: 1.5, troupeau: 2}, soir: {merle: 4, merle2: 4, rougegorge: 2, tourterelle: 2, buse: 1, troupeau: 2.5},
  nuit: {chouette: 1}, neige: {mesange: 1, rougegorge: .6, buse: 1}};
const CHANTEURS = {mesange: {vol: .045}, pinson: {vol: .06}, merle: {vol: .052}, merle2: {vol: .05}, rougegorge: {vol: .055}, coucou: {vol: .07}, tourterelle: {vol: .085}, pic: {vol: .11, bois: true}, buse: {vol: .035, haut: true}, alouette: {vol: .035, haut: true}, troupeau: {vol: .055, haut: true}, chouette: {vol: .1}};
const SILENCES = {jour: [60, 150], brume: [60, 150], soir: [60, 160], nuit: [120, 300], neige: [150, 400]}, GRILLONS = {nuit: [400, 1000], soir: [900, 1800]};   // en secondes, d'une fois à l'autre
const NATURE = {dans: 15, derniers: [], grillons: null, chantent: 0};
function sonNature(dt, e) {
  if (!S.mode || ARRIVEE.photo) return; const h = AMBIANCE.cle, B = boisEn(S.s), N = NATURE;
  // l'eau : on l'entend venir, elle passe, elle s'éloigne
  for (const [i, [m, cote, bas, force]] of SONS_ICI.eaux.entries()) { const d = ecart(m, S.s), loin = Math.hypot(d, cote, bas); if (i && Math.abs(ecart(SONS_ICI.eaux[i - 1][0], S.s)) < 80) continue;
    if (Math.abs(d) < 80) { sonBoucle("eau", FORCE.eau * (h === "neige" ? .5 : 1) * force / (1 + Math.pow(loin / 11, 2)) * lisse(80, 55, Math.abs(d)), {cote: clamp((cote + (cote ? 0 : 2)) / Math.max(4, loin) * .8, -.7, .7), bus: "nature", doux: .4}); break; } }
  if (B > .05 && h !== "neige") sonBoucle("feuilles", FORCE.feuilles * B * (h === "nuit" ? .6 : 1), {bus: "nature", doux: 1.2});
  const G = GRILLONS[h], tire = ([a, b]) => a + (b - a) * Math.random(); if (!G) N.grillons = null; else { if (N.grillons === null) N.grillons = tire(G) * .35; N.grillons -= dt; if (N.grillons < 0 && B < .1 && !hautEn(S.s) && e.v < 11) { N.grillons = tire(G); N.chantent = 10 + 8 * Math.random(); } }
  if (G && (N.chantent -= dt) > 0) sonBoucle("grillons", FORCE.grillons, {bus: "nature", doux: 2, cote: .3});
  if ((N.dans -= dt) > 0) return; const [a, b] = SILENCES[h] || SILENCES.jour; N.dans = (a + (b - a) * Math.random()) * (1 - .35 * B);
  const haut = hautEn(S.s), L = Object.entries(CHANTS[h] || CHANTS.jour).filter(([k]) => !N.derniers.includes(k) && !SONS_ICI.absents.includes(k) && (!CHANTEURS[k].bois || B > .3) && (!CHANTEURS[k].haut || haut)); if (!L.length) { N.derniers = []; return; }
  const q = auSort(L), pres = .35 + .65 * Math.random(), cote = (Math.random() < .5 ? -1 : 1) * (.25 + .6 * Math.random()), voix = .95 + .1 * Math.random(); if (!sonTampon(q)) { N.dans = .6; return; }   // il se déplie : on le rappelle
  N.derniers = [q, ...N.derniers].slice(0, 2); const vol = CHANTEURS[q].vol * pres * (1 - .3 * lisse(8, 16, e.v)); sonUn(q, vol, {vit: voix, cote, bus: "nature"});
  if (Math.random() < .15 && !/^(pic|troupeau|buse|alouette)$/.test(q)) sonUn(q, vol * .4, {vit: voix * (1.02 + .04 * Math.random()), cote: -cote, bus: "nature", dans: SON.tampons[q].duration + .5 + 1.5 * Math.random()});
}
