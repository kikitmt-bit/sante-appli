/* ============ ce qu'on entend du monde vivant : la pluie, la route mouillée, un « meuh » de l'autre côté du pré ============
   Tout est au loin et rare (Kiki, 24/12 : « restons sobres », « ça doit juste être un accompagnement ») : une bête se fait entendre une fois par rencontre au plus, et une fois sur deux ; jamais deux cris à moins de vingt-cinq secondes.
   La pluie est un froissement doux qui suit l'averse ; les oiseaux se taisent tant qu'elle tombe. Les sons : atelier/sons.py. Mêmes réglages que la nature (« Le son » des Options). */
CHANTS.pluie = CHANTS.jour; SILENCES.pluie = SILENCES.jour;
const FORCE_VIE = {pluie: .085, mouille: .055, tonnerre: .16, train: .10};
/* chance : par rencontre ; loin : de quelle distance on l'entend encore ; quand : une bête qui prend peur */
const VOIX = {vaches: {son: "vache", vol: .085, chance: .5, loin: 75}, veau: {son: "vache", vol: .06, chance: .45, loin: 60, vit: 1.32}, moutons: {son: "mouton", vol: .06, chance: .6, loin: 65, deux: true}, canards: {son: "k_canard", vol: .03, chance: .35, loin: 55, vit: 1.12},
  grues: {son: "grues", vol: .06, chance: .9, loin: 420, deux: true}, marmotte: {son: "marmotte", vol: .038, chance: .8, loin: 60, peur: true}};
const SV_VIE = {repos: 12, tonne: 40};
function sonVie(dt, e) {
  if (!S.mode || !VIE.voulue || ARRIVEE.photo) return; const V = SV_VIE, p = AMBIANCE.vue === "pluie" ? METEO.pluie : 0, m = AMBIANCE.vue === "pluie" ? METEO.mouille.value : 0; V.repos -= dt;
  if (p > .02) sonBoucle("pluie", FORCE_VIE.pluie * (.25 + .75 * p) * (1 + .35 * boisEn(S.s)), {bus: "nature", doux: 1.5, vit: .94 + .1 * p});
  if (m > .15 && e.v > .5) sonBoucle("mouille", FORCE_VIE.mouille * lisse(.15, .7, m) * lisse(.5, 9, e.v), {vit: clamp(.8 + e.v * .03, .8, 1.3), doux: .6});
  if (p > .6 && (V.tonne -= dt) < 0) { V.tonne = 140 + 200 * Math.random(); if (sonTampon("tonnerre")) sonUn("tonnerre", FORCE_VIE.tonnerre * (.4 + .6 * Math.random()), {vit: .85 + .2 * Math.random(), cote: Math.random() * 1.2 - .6, bus: "nature"}); else V.tonne = 1; }
  const c = camera.position, d0 = new THREE.Vector3(); let train = 0;
  for (const s of VIE.scenes) {
    const b = s.betes[0]; if (!b || b.absent) continue; const d = Math.hypot(b.x - c.x, b.y - c.y, b.z - c.z); if (s.nom === "train") { train = 1 / (1 + Math.pow(d / 90, 2)); d0.set(b.x - c.x, 0, b.z - c.z); continue; }
    const v = VOIX[s.nom]; if (!v || s.dit || V.repos > 0 || d > v.loin || AMBIANCE.vue === "nuit" && s.nom !== "vaches") continue; if (v.peur && !s.betes.some(q => q.etat === "alerte" || q.etat === "fuit")) continue;
    if (Math.random() > v.chance) { s.dit = true; continue; } if (!sonTampon(v.son)) continue; s.dit = true; V.repos = 25 + 30 * Math.random();
    const f = v.vol / (1 + Math.pow(d / (v.loin * .55), 2)), r = Math.atan2(b.x - c.x, c.z - b.z) - at(S.s).h, cote = clamp(Math.sin(r) * .75, -.75, .75), vit = (v.vit || 1) * (.92 + .16 * Math.random()); sonUn(v.son, f, {vit, cote, bus: "nature"});
    if (v.deux && Math.random() < .5) sonUn(v.son, f * .6, {vit: vit * (.86 + .1 * Math.random()), cote: clamp(cote + .25, -.8, .8), bus: "nature", dans: 1.6 + 2.5 * Math.random()});
  }
  if (train > .02) sonBoucle("train", FORCE_VIE.train * train, {cote: clamp(Math.sin(Math.atan2(d0.x, -d0.z) - at(S.s).h) * .7, -.7, .7), bus: "nature", doux: .5});
}
{ const nature0 = sonNature; sonNature = (dt, e) => { const h = AMBIANCE.vue === "pluie" && METEO.pluie > .15; if (h) NATURE.dans = Math.max(NATURE.dans, 12); nature0(dt, e); sansRisque(() => sonVie(dt, e)); }; }   // sous la pluie, plus un oiseau ; ils reprennent un peu après
