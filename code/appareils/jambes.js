/* ============ le pédalage : les 16 rapports, la vitesse, la résistance demandée au vélo ============
   Validé par Kiki sur son vélo : ne rien y changer sans les bancs d'essai (tests/resistance.cjs, tests/tacx.cjs). */
/* la pente envoyée à un home trainer SANS cadence connue (on ne peut pas simuler de vitesses) : la moyenne des 8 prochains mètres (il met une seconde
   à durcir), × la dureté choisie au menu, les descentes à moitié (un home trainer ne pousse pas), entre −8 et +20 % */
function penteTrainer(s) {
  let m = 0; for (let k = 0; k < 8; k++) m += PISTE.PENTE[idx(s + k)];
  let g = m / 8 * 100 * BT.difficulte; if (g < 0) g *= .5;
  return Math.round(clamp(g, -8, 20) * 10) * 10;
}
/* Développement en mètres par tour. (22/12, Kiki : « de la moulinette en vitesse 1 ») 16 rapports : la 1re à 1,5 m (62 tr/min à 120 W dans 9 %, entre un
   vélo de route et un VTT), puis ~14 % entre deux, comme une vraie cassette ; de plus grands pas vers le haut, pour appuyer encore dans une descente à
   70 km/h. Pourquoi 16 et pas 30 : le frein n'a que 32 crans ; à 30 rapports, un rapport ne vaut plus que 0,9 cran sur le plat. */
const RESISTANCE = "2/01";   // la version des sensations, écrite dans chaque rapport : la changer dès que jambesMaj ou les rapports changent
const DEVELOPPEMENTS = [1.5, 1.74, 2, 2.28, 2.59, 2.94, 3.34, 3.8, 4.34, 5, 5.8, 6.8, 8.05, 9.65, 11.7, 14.2];
const BOITE = {n: DEVELOPPEMENTS.length, depart: 6, min: DEVELOPPEMENTS[0], max: DEVELOPPEMENTS[DEVELOPPEMENTS.length - 1]};
const developpement = k => DEVELOPPEMENTS[k - 1];
const JAMBES = {actif: false, engage: false, accroche: 0, vj: 0, pr: 0, pf: 0, pw: 0, pc: 0, pcL: 0, cadL: 0, tPed: 0, gain: clamp(+lireReglage("riviere_velo_gain", 1) || 1, .3, 4),
  boitier: 75, lignes: [], tLigne: -1, envoye: null, pref: 120, elan: false, cad: 0, dev: 0, cadA: 0, cadB: 0, tSaut: 9, cor: 0, parti: false, pousse: 0, don: 0};
/* (2/01, Kiki : « je donne un coup de pied sur le côté pour me propulser et je pars assez vite ») LE COUP DE PIED DU DÉPART. Ses 13 dernières sorties : 65 tr/min dès la 1re seconde, et 3 km/h dans le jeu, 11 seulement
   au bout de 5 s ; sur un vrai vélo, la roue est liée aux pédales. À l'arrêt, le premier coup de pédale pousse donc le vélo vers la vitesse de tes jambes : 3 s au plus, 10 km/h au plus, moins fort en côte. Jamais en roulant.
   « don » : ce que ce coup de pied a donné ; l'effort aux pédales l'ignore (il reste celui d'un départ sans lui, validé), puis l'oublie en 3 s. ?depart=0 : sans */
const DEPART = {acc: PARAMS.get("depart") === "0" ? 0 : 1.7, duree: 3, max: 2.8};
BT.braquet = BOITE.depart;
function aspirationVelo() {
  const derriere = d => d > 0 && d < 10 ? .28 * Math.min(1, d) * (1 - d / 10) : 0;   // d : à combien de mètres devant il roule
  return AMI.route && AMI.vu ? derriere(AMI.ecart) * clamp(AMI.ecart - 1, 0, 1) : 0;   // de front : rien ; dans sa roue : à l'abri
}
/* (24/12, Kiki) ton poids : celui que tu as réglé dans les Options, sinon ta dernière pesée de Poké Fit (D.poids, que le serveur ne donne qu'à toi ;
   gardée sur l'appareil pour rouler pareil sans réseau), sinon 75 kg. Ton vélo compte pour 10 kg de plus, comme sur le Tacx (pagePoids). */
const PESEE = {cle: "bulle_poids", garde: "bulle_poids_pokefit", velo: 10, base: 75, min: 30, max: 150, main: 0, pese: null};
const poidsLu = x => { const kg = Math.round(+x * 10) / 10; return kg >= PESEE.min && kg <= PESEE.max ? kg : 0; };
const poidsVoulu = () => PESEE.main || (PESEE.pese ? PESEE.pese.kg : PESEE.base);
/* ta taille (cm), réglée dans les Options, sinon 175 : avec ton poids, elle dit ta surface face au vent (Bassett, 1999), donc ta vitesse sur le plat.
   0,192 = 1,2 × 0,32 / 2, l'air d'avant ce réglage : c'est toujours celui d'un cycliste de 75 kg et 1,75 m. */
const TAILLE = {cle: "bulle_taille", base: 175, min: 120, max: 220, main: 0};
const tailleLue = x => { const cm = Math.round(+x < 3 ? x * 100 : +x); return cm >= TAILLE.min && cm <= TAILLE.max ? cm : 0; };   // 1,75 ou 175
const tailleVoulue = () => TAILLE.main || TAILLE.base, surface = (cm, kg) => .0293 * Math.pow(cm / 100, .725) * Math.pow(kg, .425) + .0604;
let MASSE = 85, AIR = .192;   // toi et ton vélo (kg) ; la force de l'air = AIR × vitesse²
function corpsMaj() { MASSE = poidsVoulu() + PESEE.velo; AIR = .192 * surface(tailleVoulue(), poidsVoulu()) / surface(TAILLE.base, PESEE.base); }
function corpsRegle() { corpsMaj(); if (BT.fec) { ecrireFEC(pagePoids(MASSE), "poids"); ecrireFEC(pageAir(), "air"); } }   // un Tacx déjà relié calcule avec, lui aussi
function reglerPoids(kg) { PESEE.main = poidsLu(kg); ecrireReglage(PESEE.cle, PESEE.main || null); corpsRegle(); }   // 0 : celui de Poké Fit
function reglerTaille(cm) { TAILLE.main = tailleLue(cm); ecrireReglage(TAILLE.cle, TAILLE.main || null); corpsRegle(); }
{ const p = D.horsLigne ? lireReglage(PESEE.garde, null) : D.poids, kg = p && poidsLu(p.kg);
  if (kg) PESEE.pese = {kg, jour: String(p.jour || "")};
  if (!D.horsLigne && D.inscrit) ecrireReglage(PESEE.garde, PESEE.pese);
  PESEE.main = poidsLu(lireReglage(PESEE.cle, 0)); TAILLE.main = tailleLue(lireReglage(TAILLE.cle, 0)); corpsMaj(); }
function forceRoute(v, pente, abri = 0) {
  const poidsNormal = MASSE * 9.81 / Math.sqrt(1 + pente * pente);
  return poidsNormal * (pente + .005) + AIR * (1 - abri) * v * v;
}
// Le câble démarre sur la pente sous la roue. Le réglage historique reste disponible pour FTMS.
function lireDelaiVelo(nom, defaut) {
  const brut = PARAMS.get(nom);
  if (brut === null || brut.trim() === "") return defaut;
  const secondes = Number(brut);
  return Number.isFinite(secondes) ? clamp(secondes, 0, 4) : defaut;
}
const DELAI_VELO = lireDelaiVelo("delai_velo", 1.5);
const DELAI_CABLE = lireDelaiVelo("delai_cable", 0);
const delaiResistance = () => veloParCable() ? DELAI_CABLE : DELAI_VELO;
function penteRessentie(s) {
  const pente = PISTE.PENTE[idx(s)];
  return pente > 0 ? pente * BT.difficulte : pente;
}
const pedalageReel = () => !JAMBES.actif ? null : BT.reel && JAMBES.engage && !(BT.cadence > 15) ? {cad: 70, engage: true} : {cad: BT.cadence || 0, engage: (BT.cadence || 0) > 12};   // (30/11) dès que tu pédales, il pédale (même si la roue va plus vite que tes jambes)   // pour le dessin (velo.js)
function changerVitesse(k) {
  const n = (veloParCable() || BT.pilote && !BT.reel) && BT.cadence !== null ? BOITE.n : 0, b = clamp(BT.braquet + k, 1, n || 1); if (!n || b === BT.braquet) return;
  BT.braquet = b; BT.envoi = 0; noteBT("séance " + S.t.toFixed(2) + " s · vitesse " + b + " sur " + BOITE.n + " (" + developpement(b).toFixed(2) + " m par tour)");
}
/* La roue conserve son élan. L'embrayage de roue libre transmet progressivement les watts
   quand le développement et la cadence rattrapent la roue. La difficulté agit aux pédales. */
function jambesMaj(dt, pente) {
  const J = JAMBES, dev = developpement(BT.braquet), v = BT.v, lue = BT.cadence || 0;
  /* (21/12) Après un changement de rapport, tes jambes vont vers une cadence qu'on connaît déjà (celle qu'impose la roue) ; la mesure, une par seconde,
     arrive en retard. Pendant 1,5 s on part de la cadence attendue et on rejoint peu à peu la mesure : sinon le frein se corrige après coup, par secousses. */
  if (J.dev && J.dev !== dev && lue > 15) { J.cadA = lue; J.cadB = lue * J.dev / dev; J.tSaut = 0; }
  J.dev = dev; J.tSaut += dt;
  const cad = J.cad = lue > 15 && J.tSaut < 1.5 ? lue + (J.cadB + (J.cadA - J.cadB) * Math.exp(-J.tSaut / .5) - lue) * (1 - J.tSaut / 1.5) : lue;
  const vj = J.vj = cad * dev / 60, abri = aspirationVelo();
  J.pr = penteRessentie(S.s);
  if (BT.wattsVus && BT.puissance !== null) {
    J.pf += (BT.puissance - J.pf) * clamp(dt / 2, 0, 1);
    J.pw += (BT.puissance - J.pw) * clamp(dt / .7, 0, 1);
  }
  J.tPed = cad > 15 ? J.tPed + dt : 0;
  /* (21/12, Kiki : « des fois trop dur, des fois trop mou, la transition se fait mal ») LA CHAÎNE. r = la vitesse que tes jambes demandent ÷ celle de
     la roue. Avant, dès que r passait sous 1 (chaque fois qu'on rétrograde), la résistance tombait à zéro : 3 s dans le vide, en pleine côte.
     Désormais elle reste tendue jusqu'à r = 0,77 (deux rapports d'un coup), puis se relâche en douceur : la roue libre à 0,52. */
  const lisse = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
  const acc = J.accroche = cad > 15 ? lisse((vj / Math.max(v, .5) - .52) / .25) : 0;
  J.engage = acc > .5;
  // Certains appareils pilotés donnent seulement cadence et vitesse. En attendant des watts,
  // estimer la puissance de la charge courante ; la roue libre coupe aussi cette estimation.
  const puissance = BT.wattsVus ? J.pw : (cad > 15 ? Math.max(35, J.pc) : 0);
  // Avant le premier coup de pédale, le vélo reste à l'arrêt, même en descente.
  BT.v = S.lance || cad > 15 ? physiqueVelo(v, puissance * acc, pente, dt, abri, vj) : 0;

  if (!S.lance || v < .3 && cad <= 15) J.parti = false;
  if (cad <= 15) J.pousse = 0; else if (J.parti) J.pousse = Math.max(0, J.pousse - dt); else { J.parti = true; J.pousse = DEPART.duree; }
  const coup = J.pousse ? DEPART.acc * lisse((Math.min(vj, DEPART.max) - BT.v) / 1.2) * clamp(1 - pente / .12, .3, 1) * dt : 0;
  const vr = Math.max(0, v - J.don); BT.v += coup; J.don = J.parti ? (J.don + coup) * Math.exp(-dt / 3) : 0;   // vr : la roue sans le coup de pied

  const pa = J.pa = penteRessentie(S.s + (S.vd || 0) * delaiResistance());
  const route = Math.max(0, forceRoute(v, pa, abri));
  if (acc > .9 && BT.wattsVus && J.tPed > 5 && BT.puissance > 0)
    J.pref += (clamp(BT.puissance, 80, 350) - J.pref) * clamp(dt / 30, 0, 1);
  /* L'élan : lancé dans une côte (plus de 25 km/h), la vitesse te porte et tu gardes ton effort ; la pente prend toute sa force à mesure que tu ralentis,
     sans marche (avant : tout d'un coup sous 18 km/h). */
  const plein = 1.1 * Math.max(J.pref, J.pf) / Math.max(v, 1), lance = route > plein ? lisse((v - 3.5) / 3.5) : 0;
  J.elan = lance > .3;
  const tenue = route + (plein - route) * lance;
  /* L'inertie, en Nm aux pédales : tes jambes tirent les 85 kg du vélo. Plus vite que la roue : ça durcit (une relance, un départ), jusqu'à 30 Nm sur le
     plat ; moins vite (tu viens de rétrograder) : ça mollit d'un quart au plus, le temps de remonter en cadence. « tire » : la part de tes watts qui
     accélère le vélo (rien sous 5 km/h : repartir à l'arrêt dans une côte reste doux). Tout cela vient de la cadence, donc en retard : 3 Nm par seconde au plus. La pente et le rapport, eux, passent tout de suite (tenue). */
  const bras = dev / 6.283, ecart = (vj - vr) / bras;
  const tire = .5 * lisse((vj / Math.max(vr, .5) - 1) / .25) * Math.max(0, .97 * J.pf / Math.max(vr, 1.5) - route) * (1 - lance) * clamp(1 + pa / .02, 0, 1);
  const inertie = clamp(2 * ecart + 2 * Math.max(0, ecart - 1.5) + 2 * Math.min(0, ecart), -.25 * route * bras, Math.max(.2 * route * bras, 30 - tenue * bras)) + tire * bras * clamp((v - 1.5) / 1.5, 0, 1);
  J.cor = acc < .1 ? 0 : J.cor + clamp(inertie - J.cor, -3 * dt, 3 * dt);
  /* Un appui propre à chaque rapport à plat. En descente (25/12, Kiki : « le maître mot, c'est le réalisme ») : sur un vrai vélo, quand la roue file plus
     vite que tes jambes, tu pédales dans le vide ; l'appui revient à mesure que tu la rattrapes. Donc : grand rapport et bonne cadence, tu appuies encore ;
     plus c'est raide et rapide, plus c'est léger. Il monte sur une large plage (r de 0,65 à 1,05) : plus court, il ferait des secousses. */
  const descente = clamp(-pa / .035, 0, 1), r = vj / Math.max(v, .5);
  const appui = (9.4 + 1.3 * (dev - 1.9)) * (1 - descente) + 11 * dev / BOITE.max * (1 + clamp((r - .65) / .4, 0, 1)) * descente;
  J.vise = acc * Math.max(tenue * bras + J.cor, appui) * cad * 2 * Math.PI / 60;
  J.pc += (J.vise - J.pc) * (1 - Math.exp(-dt / (J.tSaut < .3 ? .08 : .25)));
  J.pcL += (J.pc - J.pcL) * clamp(dt / 4, 0, 1); J.cadL += (cad - J.cadL) * clamp(dt / 4, 0, 1);
  const stable = Math.abs(J.pc - J.pcL) < .15 * J.pc && Math.abs(cad - J.cadL) < 8 && Math.abs(vj - v) < .1 * v + .3;   // n'apprendre que sur un effort régulier
  if (acc > .9 && stable && BT.wattsVus && J.tPed > 5 && J.pc > 40) {
    const err = clamp((J.pc - J.pf) / Math.max(J.pc, 60), -1, 1);
    if (Math.abs(err) > .08 && !(BT.pente >= 3000 && err > 0) && !(BT.pente <= -1000 && err < 0)) J.gain = clamp(J.gain * Math.exp(err * dt * .25), .3, 4);
  }
  const vb = (BT.vitesse > .5 ? BT.vitesse : Math.max(1, lue / 60 * 5)) * (lue > 15 ? cad / lue : 1);   // la vitesse que le vélo croit avoir (d'après ta cadence)
  const p = J.pc / (J.boitier * 9.81 * vb) * 100 * J.gain;   // la pente qui lui fait produire ces watts (son calcul, sans frottements : ordrePente)
  journalJambes(pente, p);
  return Math.round(clamp(p, -10, 30) * 10) * 10;
}
/* une télécommande Bluetooth (elle envoie Page précédente / Page suivante, ou les flèches) ou le clavier : les rapports ; les boutons du guidon arrivent par le câble (cable.js) */
{ const PLUS = ["+", "=", "PageDown", "ArrowRight", "ArrowUp", "AudioVolumeUp"], MOINS = ["-", "PageUp", "ArrowLeft", "ArrowDown", "AudioVolumeDown"];
  addEventListener("keydown", e => { if (!S.mode || e.target.closest && e.target.closest("input")) return;
    if (MOINS.includes(e.key)) { e.preventDefault(); changerVitesse(-1); } else if (PLUS.includes(e.key)) { e.preventDefault(); changerVitesse(1); } }); }

/* la physique d'un vélo : des watts, un poids, une pente, de l'air → une vitesse (m/s). Elle s'intègre : l'élan existe, une côte se sent.
   jambes : la vitesse que demandent les jambes ; sous 1,2 m/s c'est elle qui donne la force (25/12 : avant, sous ~100 W à 9 %, le vélo restait bloqué alors qu'on pédalait) */
function physiqueVelo(v, watts, pente, dt, abri = 0, jambes = 1.2) {
  const m = MASSE;
  const force = .97 * watts / Math.max(v, clamp(jambes, .3, 1.2)) - forceRoute(v, pente, abri);
  return clamp(v + force / m * dt, 0, 25);
}
/* (16/12) ta puissance moyenne sur tes 3 dernières minutes entières : pour mettre deux vélos d'accord (Options) */
const moyenneWatts = () => { const l = S.wat.slice(-3); return Math.round(l.reduce((a, w) => a + w / 60, 0) / l.length); };
/* chaque image : ce que les capteurs disent devient la vitesse du jeu (vrais mètres par seconde) */
function capteursMaj(dt) {
  if (!S.mode || S.pause) return;
  BT.h = (BT.h || 0) + dt;   // l'horloge des capteurs (secondes de jeu)
  const filaire = veloParCable(), frais = filaire ? cableActif() : BT.appareil && performance.now() - BT.vu < 4000, pente = PISTE.PENTE[idx(S.s)];
  let watts = null, vitesse = null;
  if (frais) { watts = BT.wattsVus || BT.reel ? BT.puissance : null; vitesse = BT.vitesse; }   // (28/11) des watts toujours à 0 (un vélo qui ne les mesure pas) : on prend sa vitesse ; jamais celle du rouleau d'un vrai home trainer (au départ, le vélo bondissait à 12 km/h)
  else if (S.mode === "essai" && S.auto) watts = 150;   // l'essai sans capteur : 150 watts, pour voir la pente jouer
  // (15/12) tes watts minute par minute (vraie séance) : ils font compter le vélo comme du sport dans Poké Fit
  if (S.mode === "vraie" && S.lance && watts !== null) { S.wat = S.wat || []; const m = Math.floor(S.t / 60); while (S.wat.length <= m) { if (S.wat.length) ecrireReglage("riviere_watts_moy", moyenneWatts()); S.wat.push(0); } S.wat[m] += Math.max(0, watts) * dt; }
  JAMBES.actif = !!(frais && (BT.reel && !filaire ? watts !== null : (filaire || (BT.pilote && BT.ctrl)) && BT.cadence !== null));   // (30/11) les vitesses : la vitesse suit les jambes
  let penteJ = null;
  if (JAMBES.actif) { penteJ = (BT.reel && !filaire ? vraiVeloMaj : jambesMaj)(Math.min(dt, .1), pente); vitesseCapteur(BT.v); if (BT.v > .3 && !S.lance) demarrerChrono(); }
  else if (watts !== null) { BT.v = S.lance || watts > 0 ? physiqueVelo(BT.v, watts, pente, Math.min(dt, .1), aspirationVelo()) : 0; vitesseCapteur(BT.v); if (watts > 0 && !S.lance) demarrerChrono(); }
  else if (vitesse !== null) { BT.v = vitesse; vitesseCapteur(vitesse); if (vitesse > .3 && !S.lance) demarrerChrono(); }
  else { S.capteur = false; BT.v = S.v; }
  // la pente, envoyée au vélo au plus une fois par seconde, si elle a changé d'un cran (FTMS : simulation, opération 0x11 ; vent 0, roulement 0,005, air 0,51) ;
  // (28/11) un vélo qui ne prend pas la pente reçoit un niveau de résistance : un quart de sa plage à plat, la moitié vers 5 % (× la dureté), au plus une fois toutes les 2 s
  if (filaire && JAMBES.actif && !document.hidden) appliquerChargeCable(JAMBES.pc, JAMBES.cad);
  if (BT.ctrl && BT.pilote && frais && !BT.enCours && !BT.banc && (BT.envoi -= dt) <= 0) {   // (jamais deux ordres en attente : un vélo qui ne répond pas ne s'engorge pas)
    const p = penteJ !== null ? penteJ : penteTrainer(S.s);
    // (30/11, 3e essai : à deux ordres par seconde, son vélo n'appliquait plus certains ordres et gardait jusqu'à 21 s une résistance fausse)
    // un ordre par seconde au plus ; seulement si ça change d'au moins 0,2 % ; un refus = on renvoie ; un niveau qui ne bouge plus alors que la
    // pente demandée a changé de 1,5 % (et qu'il n'est pas au bout de sa plage) = on renvoie, toutes les 2 s au plus
    if (BT.pilote === "pente") {
      BT.envoi = 1; const maint = BT.h;
      const coince = penteJ !== null && BT.pente !== null && BT.penteNiv !== null && BT.penteNiv !== undefined && maint - (BT.tNiv || 0) > 3 && maint - (BT.tRelance || 0) > 2
        && Math.abs(p - BT.penteNiv) >= 150 && ((p > BT.penteNiv && BT.resistance < 32) || (p < BT.penteNiv && BT.resistance > 1));
      if (coince) { BT.tRelance = maint; STATS_ORDRES.relances++; noteBT("le niveau ne bouge plus (" + BT.resistance + ") : je renvoie la pente"); }
      // (30/11, essai éclair) un ordre reçu pendant que la roue est arrêtée, ou un vélo redescendu au niveau 1, ne suit plus la cadence : resté au
      // niveau 1 en pédalant à 70 tr/min sur 3 % ; d'où un renvoi de la même pente quand on se remet à pédaler, et toutes les 3 s au plus
      const repart = (BT.cadence || 0) > 15 && !(BT.cadAvant > 15); BT.cadAvant = BT.cadence || 0;
      if ((coince || repart || BT.pente === null || maint - (BT.tOrdre || 0) >= 3 || Math.abs(p - BT.pente) >= (penteJ !== null ? 20 : 1))) { BT.pente = p; BT.tOrdre = maint; envoyerPente(p, penteJ !== null && !BT.reel).then(r => { if (r !== 1 && BT.pente === p) BT.pente = null; }); }
    }
    else { BT.envoi = 2; BT.pente = p; const R = plageResistance(), cible = R.min + (R.max - R.min) * clamp(penteJ !== null ? JAMBES.pc * JAMBES.gain / 350 : .25 + p / 100 * .05, 0, 1);
      if (BT.cible === null || Math.abs(cible - BT.cible) >= R.pas * .99) envoyerResistance(cible); }
  }
}
