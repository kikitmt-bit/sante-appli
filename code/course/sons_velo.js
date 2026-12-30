/* ============ le son du vélo qu'on a : pneus, roues, roue libre, chaîne, vitesses ============
   Il suit les pièces du vestiaire (sonDuVelo) et le sol (sons_sols.js). Fait pour s'entendre une heure sans fatiguer (Kiki, 24/12 : « c'est pas forcément agréable d'entendre son vieux vélo racler le sol
   pendant 1 heure de balade ») : le roulement s'efface peu à peu quand rien ne change (LASSE) et revient quand on passe sur des planches ou des pavés. Une chaîne en bon état ne s'entend pas ;
   celle d'un vieux vélo, deux secondes de temps en temps, comme son couinement : jamais en boucle. */
const LASSE = {t: 12, reste: .45};   // en combien de secondes le roulement s'efface, et ce qu'il en reste
const SV = {equipage: undefined, p: null, presque: false, sol: null, frais: 0, vLent: 0, braquet: 0, souffle: 0, couine: 90, craque: 60, chaine: 40, grince: 0, roue: 0, danse: false, pedale: false, moi: new Map()};
function sonDuVelo(f) {   // f : la fiche du vélo ; ce que ses pièces font entendre
  const use = f.finition === "rouille" || f.cadre === "clou", vtt = /^(vtt|gravel|bmx)$/.test(f.cadre) || /^(vtt|ballon)$/.test(f.largeur), ville = /^(ville|ancien|pliant|bambou|chopper)$/.test(f.cadre);
  return {use, large: {chemin: .35, vtt: .75, ballon: 1}[f.largeur] || 0, petites: f.taille === "petites", crampons: f.pneus === "crampons", charrette: f.roues === "bois",
    creux: {pleine: 1, turbine: .75, batons3: .65, hautes: .6, branches5: .5, ajouree: .45, etoile: .35, marguerite: .35, cerisier: .4}[f.roues] || 0,   // une roue pleine résonne, des rayons non
    libre: use ? "libre_vieille" : vtt ? "libre_forte" : ville ? "libre_douce" : "libre_fine", couine: use, craque: /^(cuir|confort)$/.test(f.selle) || /^(bambou|clou)$/.test(f.cadre) || f.roues === "bois",
    vitesse: use || f.cadre === "ancien" ? "vitesse_vieille" : /^(ville|bmx|pliant|chopper)$/.test(f.cadre) ? "vitesse_ronde" : vtt ? "vitesse_forte" : "vitesse_fine", klaxon: klaxonDe(f)};
}
function profilSon() {   // refait quand le cycliste a été refait (au départ, après le vestiaire)
  if (SV.equipage !== COUREUR.e || !SV.p) { SV.equipage = COUREUR.e; let f = {}; try { f = tenueBulle().velo; } catch (e) {} SV.p = sonDuVelo(f); SV.presque = false; plusTard(majKlaxon); }
  return SV.p;
}
/* le petit clac du changement de vitesse, à peine audible : tout de suite, à l'image même ; un peu plus aigu en montant */
function sonVitesse(e) {
  const b = BT.braquet, avant = SV.braquet; SV.braquet = b; if (!e.course || S.t < .3 || !avant || avant === b || !SON.table) return;
  sonUn(profilSon().vitesse, FORCE.vitesse, {vit: (b > avant ? 1.05 : .95) * (.97 + .06 * Math.random())});
}
function sonVelo(dt, e) {
  const c = SON.ctx, p = profilSon(), v = e.course ? e.v : 0, k = lisse(.4, 9, v), vite = clamp(v / 5, .3, 3.2), neige = AMBIANCE.cle === "neige";
  if (!SV.presque) SV.presque = [p.vitesse, p.libre, p.klaxon && "k_" + p.klaxon].forEach(n => n && sonTampon(n)) || true;   // dépliés d'avance : ils doivent partir au toucher
  // le sol ; frais : 1 quand on arrive sur un sol qui se remarque, bien moins sur les autres ou quand l'allure change ; il s'use en roulant toujours pareil
  const sol = solEn(S.s), R = SOLS[sol]; SV.vLent += (v - SV.vLent) * (1 - Math.exp(-dt / 9)); if (sol !== SV.sol) { SV.frais = R.marque ? 1 : .35; SV.sol = sol; }
  SV.frais = Math.max(SV.frais * Math.exp(-dt / LASSE.t), .35 * lisse(1.2, 3.5, Math.abs(v - SV.vLent))); const use = LASSE.reste + (1 - LASSE.reste) * SV.frais, haut = (1 - .16 * p.large) * (p.petites ? 1.1 : 1);   // un gros pneu est plus grave
  if (v > .2) {
    sonBoucle(sol, R.vol * (.25 + .75 * k) * lisse(.2, 1.5, v) * use * (1 + .25 * p.large) * (neige && R.crampons ? .55 : 1), {vit: haut * clamp(Math.pow(vite, R.vit), .5, 1.9), doux: SV.frais > .9 ? .1 : .5});
    if (neige && sol !== "neige") sonBoucle("neige", SOLS.neige.vol * lisse(.2, 3, v) * use, {vit: haut, doux: .35});
    if (p.crampons) sonBoucle("crampons", FORCE.crampons * R.crampons * lisse(2, 8, v) * use * (neige ? .3 : 1), {vit: clamp(vite, .5, 2.4)});
    if (p.creux) sonBoucle("carbone", FORCE.carbone * p.creux * lisse(5, 14, v) * (.5 + .5 * use), {vit: clamp(.6 + .4 * vite, .7, 1.7)});
    if (p.charrette && sol !== "pave") sonBoucle("pave", FORCE.charrette * lisse(.5, 5, v) * use, {vit: clamp(vite, .5, 1.6)});
  }
  // la roue libre : on l'entend quand on arrête de pédaler, puis elle s'oublie, même dans une longue descente
  SV.roue = e.libre ? SV.roue + dt : 0; if (e.libre) sonBoucle(p.libre, FORCE.libre * lisse(2, 6, v) * (.25 + .75 * Math.exp(-SV.roue / 2.5)), {vit: clamp(v / 5, .35, 2.6), doux: SV.roue < .3 ? .07 : .4});
  const cad = cadence(); SV.chaine -= dt; SV.grince -= dt; if (p.use && e.pedale && !SV.pedale && v > 1 && SV.chaine < 0) { SV.grince = 2.5; SV.chaine = 150 + 200 * Math.random(); }
  if (SV.grince > 0 && e.pedale && cad > 20) sonBoucle("chaine_vieille", FORCE.chaine_vieille, {vit: clamp(cad / 75, .5, 1.6), doux: .3});
  // le vent aux oreilles ; plus discret quand le vrai ventilateur souffle déjà
  const kv = lisse(4, 18, v); sonBoucle("vent", FORCE.vent * kv * kv * (VENT.dit > 0 ? .4 : 1), {vit: .85 + .5 * kv, bus: "nature", doux: .5});
  // un vieux vélo : un petit couinement quand on se remet à pédaler, un craquement en se levant ; jamais deux de suite
  const danse = !!VELO.danse; SV.couine -= dt; SV.craque -= dt;
  if (p.couine && e.course && e.pedale && !SV.pedale && v > 1 && SV.couine < 0) { SV.couine = 150 + 250 * Math.random(); const n = 1 + Math.floor(Math.random() * 2.4); for (let i = 0; i < n; i++) sonUn("couine", FORCE.couine * (1 - i * .25), {vit: .92 + .16 * Math.random(), dans: .15 + i * 60 / Math.max(50, cad)}); }
  if (p.craque && e.course && danse !== SV.danse && v > .5 && SV.craque < 0) { SV.craque = 90 + 110 * Math.random(); sonUn("craque", FORCE.craque, {vit: .9 + .25 * Math.random()}); }
  SV.danse = danse; SV.pedale = e.pedale;
  // le souffle : une expiration douce, de plus en plus rapprochée dans les pentes raides
  const ks = lisse(.065, .1, e.pente) * (e.pedale ? 1 : 0), t = c.currentTime;
  SV.souffle -= dt; if (ks > .05 && SV.souffle <= 0) { SV.souffle = 60 / (20 + 14 * ks) * (.9 + .2 * Math.random());
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = SON.bruit; f.type = "bandpass"; f.frequency.value = 850 + 250 * Math.random(); f.Q.value = .8;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(FORCE.souffle * ks, t + .22); g.gain.exponentialRampToValueAtTime(.0002, t + .85); s.connect(f); f.connect(g); g.connect(SON.velo); s.start(t, Math.random()); s.stop(t + .9); }
  sonAutres(v, e.course);
}
/* les autres : un souffle quand on se croise, plus fort si l'on se croise vite ; la trottinette électrique siffle doucement (la mobilette : sonMoteur, gens.js) */
function sonAutres(v, course) {
  const L = course && PELOTON.voulu && !AMI.route ? PELOTON.L.map(b => [b, b.d, b.v, b.x - PELOTON.moi.x]) : course && AMI.route && AMI.vu ? [[AMI, AMI.ecart, v, AMI.lat - M.d]] : [], M0 = SV.moi, vus = new Map();
  for (const [b, d, vb, x] of L) {
    const avant = M0.get(b); vus.set(b, d); if (avant === undefined || Math.abs(d) > 6 || avant > 0 === d > 0 || b.allure && b.allure.moteur) continue; const dv = Math.abs(vb - v) + (b === AMI ? 1 : 0), cote = clamp(x * .5, -.7, .7);
    sonUn("frole", FORCE.frole * (.25 + .75 * lisse(.2, 5, dv)), {vit: .85 + .3 * lisse(1, 8, dv), cote, vers: cote * .3});
  }
  SV.moi = vus; const m = L.find(([b, d]) => b.allure && b.allure.moteur === "electrique" && Math.abs(d) < 90); if (!m) return;
  const [b, d, vb, x] = m, loin = Math.hypot(d, 2); sonBoucle("electrique", FORCE.electrique / (1 + Math.pow(loin / 8, 1.6)), {vit: clamp(.45 + .08 * vb, .5, 1.15) * (d > 0 ? .985 : 1.015), cote: clamp(x / Math.max(2, loin) * .8, -.6, .6), bus: "sortie"});
}
