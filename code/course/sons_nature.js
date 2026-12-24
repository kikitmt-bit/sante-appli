/* ============ dehors : les oiseaux, le ruisseau, le vent dans les feuilles, la nuit ============
   Un oiseau chante, puis plus rien pendant un moment : le silence compte autant (6 à 24 s ; plus souvent dans les bois). Jamais deux fois de suite le même, jamais tout à fait la même voix ni le même endroit ;
   parfois un autre lui répond de l'autre côté. Qui chante dépend de l'heure (AMBIANCE.cle), des arbres et de la hauteur (sons_sols.js). Une nouvelle ambiance sans ligne ici : les oiseaux du jour. */
const CHANTS = {   // sa chance ; bois : seulement sous les arbres ; haut : seulement là-haut ; vol : sa force
  jour: {mesange: 3, pinson: 3, merle: 2, merle2: 2, rougegorge: 1.5, coucou: 1, tourterelle: 1.4, pic: 2.5, buse: 2, alouette: 3, troupeau: 2.5},
  brume: {merle: 3, merle2: 3, rougegorge: 3, tourterelle: 2, coucou: 1.5, pic: 1.5, troupeau: 2}, soir: {merle: 4, merle2: 4, rougegorge: 2, tourterelle: 2, buse: 1, troupeau: 2.5},
  nuit: {chouette: 1}, neige: {mesange: 1, rougegorge: .6, buse: 1}};
const CHANTEURS = {mesange: {vol: .15}, pinson: {vol: .15}, merle: {vol: .2}, merle2: {vol: .2}, rougegorge: {vol: .13}, coucou: {vol: .13}, tourterelle: {vol: .15}, pic: {vol: .2, bois: true}, buse: {vol: .11, haut: true}, alouette: {vol: .09, haut: true}, troupeau: {vol: .12, haut: true}, chouette: {vol: .15}};
const SILENCES = {jour: [7, 20], brume: [8, 24], soir: [8, 22], nuit: [28, 75], neige: [35, 90]};
const NATURE = {dans: 5, derniers: []};
function sonNature(dt, e) {
  if (!S.mode || ARRIVEE.photo) return; const h = AMBIANCE.cle, B = boisEn(S.s), N = NATURE;
  // l'eau : on l'entend venir, elle passe, elle s'éloigne
  for (const [i, [m, cote, bas, force]] of SONS_ICI.eaux.entries()) { const d = ecart(m, S.s), loin = Math.hypot(d, cote, bas); if (i && Math.abs(ecart(SONS_ICI.eaux[i - 1][0], S.s)) < 80) continue;
    if (Math.abs(d) < 80) { sonBoucle("eau", (h === "neige" ? .35 : .7) * force / (1 + Math.pow(loin / 11, 2)) * lisse(80, 55, Math.abs(d)), {cote: clamp((cote + (cote ? 0 : 2)) / Math.max(4, loin) * .8, -.7, .7), bus: "nature", doux: .4}); break; } }
  if (B > .05 && h !== "neige") sonBoucle("feuilles", .2 * B * (h === "nuit" ? .6 : 1), {bus: "nature", doux: 1.2});
  if (h === "nuit") sonBoucle("grillons", .13, {bus: "nature", doux: 2, cote: .25}); else if (h === "soir") sonBoucle("grillons", .05, {bus: "nature", doux: 2, cote: -.3});
  if ((N.dans -= dt) > 0) return; const [a, b] = SILENCES[h] || SILENCES.jour; N.dans = (a + (b - a) * Math.random()) * (1 - .35 * B);
  const haut = hautEn(S.s), L = Object.entries(CHANTS[h] || CHANTS.jour).filter(([k]) => !N.derniers.includes(k) && (!CHANTEURS[k].bois || B > .3) && (!CHANTEURS[k].haut || haut)); if (!L.length) { N.derniers = []; return; }
  const q = auSort(L), pres = .35 + .65 * Math.random(), cote = (Math.random() < .5 ? -1 : 1) * (.25 + .6 * Math.random()), voix = .95 + .1 * Math.random(); if (!sonTampon(q)) { N.dans = .6; return; }   // il se déplie : on le rappelle
  N.derniers = [q, ...N.derniers].slice(0, 2); const vol = CHANTEURS[q].vol * pres * (1 - .3 * lisse(8, 16, e.v)); sonUn(q, vol, {vit: voix, cote, bus: "nature"});
  if (Math.random() < .3 && !/^(pic|troupeau|buse|alouette)$/.test(q)) sonUn(q, vol * .4, {vit: voix * (1.02 + .04 * Math.random()), cote: -cote, bus: "nature", dans: SON.tampons[q].duration + .5 + 1.5 * Math.random()});
}
