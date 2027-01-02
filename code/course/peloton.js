/* ============ les adversaires : qui l'on croise, à quelle allure, et comment on se double ============
   Tirés au sort à chaque sortie : jamais les mêmes, ni au même endroit, ni au même rythme. Leur force est fixée quand ils arrivent (une part de TA puissance habituelle) et
   ne change jamais selon ce que tu fais : personne ne t'attend, personne ne te rattrape par triche. Ils obéissent à la même physique que toi (physiqueVelo).
   d = à combien de mètres devant moi (− derrière) ; x = de combien il s'écarte de la trajectoire (− à gauche). cycliste/adversaire.js les dessine.
   La place n'est jamais montrée (Kiki, 24/12 : « on ne fait pas la course »), mais le compte est vrai : PARTANTS au départ, dont on ne fait rouler que les plus proches ; les autres sont comptés devant (avant) ou derrière (apres). Elle ne change
   qu'en doublant ou en se faisant doubler. Les écarts sont de vraies secondes : chacun note l'heure à laquelle il passe tous les 5 m (noter), et l'écart est le temps
   qui sépare deux passages au même endroit ; ni les côtes ni les descentes ne le faussent. course/tableau.js les écrit.
   À deux (AMI.route) : un seul à la fois, le même pour les deux, voir « à deux » plus bas. */
const PLACE_GAUCHE = 2.4, SERRE = .35;   // la chaussée libre à gauche de la trajectoire (m, partout sur ce circuit), et de combien se serre à droite celui qu'on double
const VUS = 2, PORTEE = 235;   // au plus deux adversaires à l'écran, vus jusqu'à cette distance (m)
/* part : sa chance d'être tiré ; force : sa part de ta puissance ; monte : ce qu'il ajoute dans une côte ; descente : au-delà il freine (m/s) ; salue : 0 à 1 */
const ALLURES = [
  {nom: "promeneur", part: .22, force: [.45, .7], monte: 0, cadence: [58, 70], descente: 8.5, salue: .9, modeles: ["promeneur", "randonneuse"]},
  {nom: "compagnon", part: .42, force: [.78, 1.18], monte: .03, cadence: [76, 88], descente: 14, salue: .7, modeles: ["rouleur", "grimpeuse", "costaud", "randonneuse"]},
  {nom: "costaud", part: .22, force: [1.22, 1.55], monte: .06, cadence: [82, 92], descente: 17, salue: .45, modeles: ["rouleur", "grimpeuse", "costaud"]},
  {nom: "fusée", part: .14, force: [1.8, 2.4], monte: 0, cadence: [92, 102], descente: 21, salue: .1, modeles: ["fusee"]}];
const PARTANTS = 12, NOMS = {elle: "Lucie Inès Jeanne Zoé Clara Agathe Margot Salomé Élise Nina Rose Louise Alice Camille Mila Léonie Anouk Capucine".split(" "), lui: "Marius Hugo Gaspard Basile Léon Oscar Achille Sacha Félix Émile Jules Côme Bruno Tino Victor Lucien Ferdinand Gustave".split(" ")};
const AU_PAS = 1.15, habituelle = () => clamp(+lireReglage("riviere_watts_moy", 0) || JAMBES.pref, 70, 300);   // personne ne monte à moins de 4 km/h : à si petite allure, la physique du jeu arrêtait les plus tranquilles au milieu de la côte
const regime = (w, pente, fin) => { let v = 5; for (let k = 0; k < 60; k++) v = physiqueVelo(v, w, pente, .5); return clamp(v, AU_PAS, fin); };   // la vitesse qu'on finit par tenir
const roulant = o => Object.assign({d: 0, v: 0, x: 0, vx: 0, but: 0, passe: new Set(), m0: 0, T: []}, o), CLE_ADVERSAIRES = "bulle_adversaires";
const PELOTON = {L: [], moi: roulant({}), fantome: roulant({}), corps: [], prochain: 0, neuf: true, parti: false, proche: null, avant: 0, apres: 0, t: 0, m: 0, doubles: 0, doublePar: 0, faits: [], noms: new Set(), voulu: PARAMS.has("adversaires") ? PARAMS.get("adversaires") !== "0" : !PARAMS.has("diag") && lireReglage(CLE_ADVERSAIRES, 1) !== 0};
const graine = g => () => (g = g * 16807 % 2147483647) / 2147483647; let sortDe = PARAMS.has("hasard") ? graine(+PARAMS.get("hasard") || 1) : Math.random;
const hasard = () => sortDe(), entreDe = (a, b) => a + (b - a) * hasard();
const pelotonActif = () => PELOTON.voulu && ADV.pret && !!S.mode && !ARRIVEE.photo && !MENU.ouvert;
const bride = d => 99;   // la vitesse permise à celui qui est d mètres devant moi : un passage à niveau, une arrivée (remplacé par fabriquer.py)
function pelotonDepart() {
  const P = PELOTON, rang = 5 + Math.floor(hasard() * 5); P.L.forEach(rendreCorps);
  Object.assign(P, {L: [], neuf: true, parti: false, prochain: 20, avant: rang - 1, apres: PARTANTS - rang, t: 0, m: 0, doubles: 0, doublePar: 0, faits: [], noms: new Set(), ami: roulant({neuf: true}), entendu: -1e9, dit: -1e9, numero: 0, tentatives: 0});
  if (AMI.route) P.prochain = entreDe(20, 45);
  P.moi.m0 = -400; P.moi.T = Array.from({length: 81}, (_, k) => k - 80);   // avant le départ : comme si j'étais arrivé à 5 m/s
  rencontreDepart();
}
/* l'heure des passages, tous les 5 m : noter(c, m) quand c arrive au mètre m de la sortie ; quand(c, m) la redonne */
const PASSAGE = 5;
function noter(c, m) { while (c.T.length <= (m - c.m0) / PASSAGE) c.T.push(PELOTON.t); }
function quand(c, m, ici) {
  const x = Math.max(0, (m - c.m0) / PASSAGE), k = Math.min(Math.floor(x), c.T.length - 1); if (k + 1 < c.T.length) return lerp(c.T[k], c.T[k + 1], x - k);
  const m1 = c.m0 + k * PASSAGE; return ici - m1 < .1 ? PELOTON.t : lerp(c.T[k], PELOTON.t, clamp((m - m1) / (ici - m1), 0, 1));
}
function secondesAdversaire(b, d = b.d) {   // l'écart, toujours positif : depuis combien de temps celui de devant est passé où se trouve l'autre
  const P = PELOTON, m = P.m + d; return Math.max(0, P.t - (d > 0 ? quand(b, P.m, m) : quand(P.moi, m, P.m)));
}
const rangCourse = () => clamp(1 + PELOTON.avant + PELOTON.L.filter(b => b.devant && !b.hors).length, 1, PARTANTS);

/* un nouveau venu, à d mètres ; devant : quelqu'un que tu peux rattraper, derrière : quelqu'un qui te rattrape ; R : la rencontre de cette sortie (gens.js) ; W : à deux, la puissance d'où l'on part ; il est alors assez différent de nous pour qu'on se croise en deux ou trois minutes */
function recruter(d, R, W) {
  const devant = d > 0, A = R ? [Object.assign({part: 1, modeles: [R.nom]}, R.fiche)] : ALLURES.filter(a => W ? devant === (a.nom === "compagnon") && a.nom !== "promeneur" : devant ? a.force[0] < .95 : a.force[1] > 1.1); let t = hasard() * A.reduce((s, a) => s + a.part, 0), a = A[0]; for (a of A) if ((t -= a.part) <= 0) break;
  const f = R ? R.force : devant ? W ? entreDe(.6, .8) : entreDe(a.force[0], Math.min(a.force[1], .95)) : entreDe(Math.max(a.force[0], 1.03), a.force[1]), pris = PELOTON.L.map(b => b.fiche), libres = a.modeles.filter(m => !pris.some(p => p.modele === m));
  let fiche; if (R) fiche = {modele: R.nom, rencontre: true, dessin: 0, couleurs: {couleurs0: R.corps.P.modeles[R.nom].pastille}}; else for (let k = 0; k < 6; k++) { fiche = ficheAdversaire(hasard, (libres.length ? libres : a.modeles)[Math.floor(hasard() * (libres.length || a.modeles.length))]); if (!pris.some(p => p.couleurs.couleurs0 === fiche.couleurs.couleurs0)) break; }
  const pente = PISTE.PENTE[idx(S.s + d)] || 0, w = R ? puissanceRencontre() : (W || habituelle()) * f, v = a.hors ? vitesseEngin(a, pente) : PELOTON.parti || W ? regime(w, pente, a.descente) : 0;   // il roule déjà, à son allure
  const b = roulant({d, v, vl: v, allure: a, force: f, w, fiche, perso: entreDe(-.18, .06), cadence: entreDe(...a.cadence), phi: entreDe(0, 6.28), t: 0, sage: entreDe(6, 20), pousse: 0, plafond: 99, oubli: 0, incl: 0, corps: null, hors: !!a.hors, place: new THREE.Vector3()});
  if (a.ensuite) Object.assign(b, {tient: entreDe(...a.ensuite[0]), fin: PELOTON.t + 400});   // il a présumé de ses jambes : combien de temps il tient après t'avoir passé, c'est décidé ici, quoi que tu fasses ensuite
  const P = PELOTON, elle = /euse$/.test(fiche.modele) || fiche.modele === "fusee" && hasard() < .5, noms = R ? [a.nom] : NOMS[elle ? "elle" : "lui"], neufs = noms.filter(n => !P.noms.has(n)); b.nom = (neufs.length ? neufs : noms)[Math.floor(hasard() * (neufs.length || noms.length))]; P.noms.add(b.nom);
  b.devant = devant; if (!b.hors) { if (devant) P.avant--; else P.apres--; } b.m0 = P.m + Math.min(0, d); b.T = [P.t];
  if (devant) {   // il est déjà passé par ici : à quelle heure, à son allure
    let u = 5; for (let m = 0; m < d; m += PASSAGE) { const p = PISTE.PENTE[idx(S.s + m)] || 0; let q = 0; for (let k = 0; k < 3; k++) { const h = PASSAGE / 3 / Math.max(.8, u); u = clamp(physiqueVelo(u, w, p, h), AU_PAS, a.descente); q += h; } b.T.push(b.T[b.T.length - 1] + q); }
    b.T.length = Math.floor(d / PASSAGE) + 1; const fin = b.T[b.T.length - 1] + (d % PASSAGE) / Math.max(.8, u) - P.t; b.T = b.T.map(t => t - fin);
  }
  b.x = b.perso; P.L.push(b); return b;
}
/* cet endroit de la route se voit-il d'ici ? (hors du cadre, trop loin, ou derrière une pente : non) */
const _vue = new THREE.Vector3();
function seVoit(d, de = null) {   // de : vu par l'ami, à de mètres de moi
  if (d - (de || 0) > PORTEE + 5 || d - (de || 0) < -6) return false; const p = pose(S.s + d, 0); let c = camera.position;
  if (de !== null) { c = pose(S.s + de - 5, 0); c.y += 2.4; } else { _vue.set(p.x, p.y + 1, p.z).project(camera); if (_vue.z > 1 || Math.abs(_vue.x) > 1.25) return false; }
  for (let k = 1; k < 24; k++) { const u = k / 24; if (hauteur(lerp(c.x, p.x, u), lerp(c.z, p.z, u)) > lerp(c.y, p.y + 1.9, u)) return false; } return true;
}
const zoneDe = dv => clamp(4.5 + 2.6 * dv, 5, 22);   // à combien de mètres on commence à s'écarter pour doubler : plus tôt si l'on arrive vite
function glisser(c, but, dt) {   // ax : on tourne le guidon peu à peu, sinon le vélo pivote d'un coup en commençant à doubler
  const h = Math.min(dt, .05); c.ax = (c.ax || 0) + (4.8 * (but - c.x) - 4.4 * c.vx - (c.ax || 0)) * Math.min(1, 8 * h); c.vx = clamp(c.vx + c.ax * h, -.9, .9); c.x += c.vx * dt;
}

/* avant la pose de mon vélo : leur vitesse, qui double qui, et où chacun se place */
function pelotonRouler(dt) {
  const P = PELOTON, moi = P.moi, duo = AMI.route && !!S.mode; P.proche = null; if (duo) chronoAmi(dt); if (!pelotonActif()) { P.L.forEach(rendreCorps); glisser(moi, 0, dt); return; }
  if (P.neuf) {   // le départ : quelqu'un devant, parfois un autre plus loin, et quelqu'un derrière
    P.neuf = false; P.L = []; P.parti = S.dist > 5; if (!duo) for (const [d0, d1, chance] of [[90, 200, 1], [270, 440, .7], [-190, -85, 1]]) if (hasard() < chance && (d0 > 0 ? P.avant : P.apres) > 0 && !(P.parti && seVoit(d1))) recruter(P.parti && d0 > 0 ? PORTEE + 20 + d0 : entreDe(d0, d1));
  }
  if (S.vd > .3 && !S.pause) P.parti = true; const arret = S.pause && !duo || !P.parti, R = [moi, ...P.L]; moi.v = S.vd || 0; if (!arret && !duo) { P.t += dt; P.m += moi.v * dt; noter(moi, P.m); }
  const F = P.fantome, C = FANTOME_C; if (C.vu && FANTOME.sG !== null) { F.d = ecart(FANTOME.sG, S.s); F.v = C.v; R.push(F); if (Math.abs(F.d) < (F.passe.has(moi) ? 11 : 9)) F.passe.add(moi); else F.passe.delete(moi); } else F.passe.clear();   // il se tient toujours à ma gauche (second.js)
  const A = duo && AMI.vu ? P.ami : null; if (A) { A.d = AMI.ecart; A.v = AMI.v || 0; A.x = AMI.lat - trajectoire(S.s + A.d); A.passe.clear(); R.push(A); }   // l'ami : second.js dit où il est, les bots font le tour
  const vus = aLEcran;   // gens.js
  // 1. chacun roule à son allure (vl), sauf quand quelqu'un le retient (plafond)
  if (!arret && dt > 0) for (const b of P.L) {
    const pente = PISTE.PENTE[idx(S.s + b.d)] || 0; b.t += dt; b.libre = !b.hors && pente < -.02 && b.vl > b.allure.descente * .8; if (b.pousse > 0) b.pousse -= dt;
    const w = b.libre ? 0 : b.w * (b.fin && P.t > b.fin ? b.allure.ensuite[1] / b.force : 1) * (1 + .07 * Math.sin(b.t / 9 + b.phi) + .05 * Math.sin(b.t / 23 + 2 * b.phi)) * (pente > .03 ? 1 + b.allure.monte : 1) * (b.pousse > 0 ? 1.35 : 1);
    b.vl = b.hors ? vitesseEngin(b.allure, pente) : clamp(physiqueVelo(b.vl, w, pente, dt), Math.min(AU_PAS, b.vl + dt), Math.max(b.allure.descente, b.vl - 1.5 * dt)); if (b.d > PORTEE && b.vl < moi.v && b.d < PORTEE + 6 && vus(b) >= VUS) b.vl = moi.v;   // il attend son tour hors de vue
    b.v += clamp(Math.min(b.vl, b.plafond) - b.v, -3.5 * dt, 1.4 * dt); b.v = Math.max(0, b.v); b.d += (b.v - moi.v) * dt; noter(b, P.m + b.d);
    if (b.devant ? b.d < -1.2 : b.d > 1.2) { b.devant = !b.devant; b.croise = P.t; moment(b.devant ? "passe" : "double", {b, vb: b.v, chasse: b.t}); if (b.tient && b.devant) { b.fin = P.t + b.tient; b.tient = 0; } if (b.hors) continue; if (b.devant) P.doublePar++; else P.doubles++; P.faits.push(`${Math.round(P.m)} m ${b.devant ? "passé par" : "doublé"} ${b.allure.nom} ×${b.force.toFixed(2)}`); }   // une place de gagnée, ou de perdue
  }
  // 2. qui double qui : celui qui arrive de derrière passe à gauche ; il attend dans la roue s'il n'y a pas la place
  for (const b of P.L) b.plafond = duo && !jeMene() ? 99 : bride(b.d);
  for (const i of R) for (const j of R) {
    if (i === j || j.passe.has(i) || i === F && j === moi || i === A && j === moi || i === moi && j === A) continue; const e = j.d - i.d, dv = (i.vl === undefined ? i.v : i.vl) - j.v;
    if (i.passe.has(j)) { if (e < -4.2 || e > (dv > 0 ? zoneDe(dv) + 3 : 4.5)) i.passe.delete(j); continue; }
    if (e <= 0 || e > zoneDe(dv) || (dv < .05 && e > 2.6)) continue;
    if (j === A && e < 4) { A.passe.add(i); continue; }   // trop près de l'ami pour changer de côté : il le laisse passer
    if (i.vl === undefined || e < 2.2) { i.passe.add(j); continue; }   // moi, ton fantôme : rien ne nous retient
    const deFront = R.reduce((n, o) => n + (o !== i && Math.abs(o.d - j.d) < 10 ? 1 : 0), 0), cache = j === moi && vus(i) >= VUS, place = deFront < 3 && !cache;   // cache : déjà deux à l'écran, il reste derrière la caméra
    if (place && (dv > .45 || i.pousse > 0)) { i.passe.add(j); continue; }
    if (place && (i.sage -= dt) < 0) { i.pousse = 12; i.sage = entreDe(15, 45); }   // las de rester dans la roue, il relance
    i.plafond = Math.min(i.plafond, Math.max(0, j.v + (e - (cache ? 9 : 3.3)) * .4));
  }
  for (const i of R) for (const j of i.passe) if (!R.includes(j)) i.passe.delete(j);
  // 3. où chacun se place : à droite celui qu'on double, puis un mètre d'écart, trois de front au besoin (quatre, un peu plus serrés)
  for (const c of R) { c.but = c.perso || 0; c.rang = 0; } for (const i of R) for (const j of i.passe) if (Math.abs(j.d - i.d) < 10) j.but = SERRE;
  if (A) A.but = A.x;
  for (let k = 0; k < 3; k++) for (const i of R) for (const j of i.passe) i.rang = Math.max(i.rang, j.rang + 1); const large = Math.min(1, (PLACE_GAUCHE + SERRE) / Math.max(1, ...R.map(c => c.rang)));
  for (let k = 0; k < 3; k++) for (const i of R) for (const j of i.passe) i.but = Math.min(i.but, j.but - (i === F && j === moi ? 1.2 : large)); for (const c of R) glisser(c, c.but, dt);
  // 4. la relève : ceux qu'on ne reverra plus s'en vont, un autre arrive là où l'on ne voit pas
  for (const b of P.L) { b.arret = arret; b.oubli = b.d > -6 && b.d < PORTEE ? 0 : b.oubli + dt; }
  if (duo) return releveADeux(dt);
  const menace = b => !b.hors && b.d < 0 && (b.d > -110 || b.vl > moi.v), poursuivi = P.L.some(menace);   // celui que tu as semé reste au tableau jusqu'à ce qu'un autre arrive derrière
  P.L = P.L.filter(b => { const parti = b.d < -400 || b.d > 900 || b.d < -110 && !menace(b) && poursuivi || b.oubli > (b.fiche.rencontre ? 200 : 100) && (b.d > 0 || poursuivi) || b.d > 480 && b.vl > moi.v || b.hors && (b.d > 700 || b.d < -110) || b.allure.quitte && b.d > 25 && !b.corps && (PISTE.PENTE[idx(S.s + b.d)] || 0) < -.01; if (parti) { rendreCorps(b); if (!b.hors) { if (b.devant) P.avant++; else P.apres++; } } return !parti; });
  const ici = arret ? 0 : placeRencontre(); if (ici && !P.L.some(b => Math.abs(b.d - ici) < 12)) { RENCONTRE.venue = true; recruter(ici, RENCONTRE); }
  const devant = P.L.filter(b => b.d > 0 && !b.hors).length, personne = P.avant > 0 && !P.L.some(b => !b.hors && b.d > 0 && b.d < 480 && b.force < 1), seul = P.prochain < 1e6 && (personne || P.apres > 0 && !P.L.some(menace));   // seul : plus personne que tu puisses rattraper, ou plus personne derrière
  if (seul) P.prochain = Math.min(P.prochain, 4);
  if (!arret && moi.v > 1.5 && (P.prochain -= dt) < 0) { const attend = rencontreAttend(), d = P.avant > 0 && (personne || !seul && devant < 2 && (P.apres < 1 || hasard() < .5)) ? entreDe(90, 420) : P.apres > 0 ? -entreDe(85, 190) : 0;
    if (!d || P.L.length > 3 && !seul || attend && d > 0 && !personne) P.prochain = 10; else if (P.L.some(b => Math.abs(b.d - d) < 12) || d > 0 && (seVoit(d) || d < PORTEE + 5 && vus(null) >= VUS)) P.prochain = .5; else { recruter(d); P.prochain = entreDe(15, 45); } }
}

/* ============ à deux : de temps en temps, un bot, le même pour les deux (Kiki, 2/01) ============
   Un seul à la fois : avec l'ami et moi, trois cyclistes à l'écran au plus. Il ne part que là où ni l'un ni l'autre ne regarde, et le suivant attend qu'on l'ait perdu de vue.
   L'un des deux jeux mène (jeMene) : il décide qui arrive, où, avec quelles jambes, et redit toutes les 1,5 s où il en est ; l'autre tire le même cycliste (même graine, même puissance), le fait rouler
   pareil et se recale en douceur. Un message : [2, son numéro (0 : personne, mais je mène), graine, puissance, vitesse (cm/s), où (cm depuis la première ligne, tours compris), devant à son arrivée]. Il passe par la
   salle comme l'état des joueurs, qu'un jeu plus ancien ignore. L'autre se tait depuis 8 s, a coupé les bots ou s'est arrêté : je mène. */
const BOT_MSG = 2, monTotal = () => (S.tour + AMI.tours) * LONG + S.s;
const jeMene = () => { const L = AMI.L, o = L && L.autre; return !AMI.vu || !o || L.moi < o.id || performance.now() - PELOTON.entendu > 8000; };
function naitreADeux(numero, seme, W, d) {
  const avant = sortDe; sortDe = graine(seme); PELOTON.noms.clear(); try { return Object.assign(recruter(d, null, W), {numero, seme, W, arrivee: d > 0 ? 1 : 0, age: 0}); } finally { sortDe = avant; }
}
function chronoAmi(dt) {   // les vrais écarts en secondes, que les bots soient là ou non ; son heure de passage, comme pour un adversaire
  const P = PELOTON, A = P.ami; P.t += dt; P.m += (S.vd || 0) * dt; noter(P.moi, P.m); if (!AMI.vu) { A.neuf = true; return; }
  const m = P.m + AMI.avance; if (A.neuf || Math.abs(m - A.m) > 25) { const v = Math.max(2, AMI.v || 0); A.neuf = false; A.ecran = null; A.m0 = Math.min(m, P.m) - PASSAGE; A.T = Array.from({length: Math.floor(Math.min(m - A.m0, 3e4) / PASSAGE) + 1}, (_, k) => P.t - (m - A.m0 - k * PASSAGE) / v); }   // il apparaît : comme s'il avait roulé jusqu'ici à son allure
  A.m = m; noter(A, m);
}
function botRecu(m) {   // ce que dit celui qui mène
  const P = PELOTON, [, numero, seme, W, v, ou, arrivee] = m; P.entendu = performance.now(); if (jeMene() || !pelotonActif() || P.neuf || !numero) return;
  const vit = v / 100, d = ou / 100 + vit * .06 - monTotal(); let b = P.L[0];   // 60 ms de voyage
  if (b && b.numero !== numero) { if (Math.abs(b.d) < PORTEE && b.corps) return; rendreCorps(b); P.L = []; b = null; }   // on ne remplace personne sous mes yeux
  if (!b) { if (seVoit(d)) return; b = naitreADeux(numero, seme, W, arrivee ? Math.max(1, d) : Math.min(-1, d)); b.devant = d > 0; b.d = d; b.v = vit; }
  const e = d - b.d; b.d += Math.abs(e) > 20 ? e : e * .35; b.vl = vit;
}
function releveADeux(dt) {
  const P = PELOTON, now = performance.now(), ou = AMI.vu ? [0, AMI.avance] : [0]; let b = P.L[0]; if (!jeMene()) return;
  if (b) { b.age += dt; if (ou.every(x => b.d - x < (b.arrivee ? -110 : -170) || b.d - x > (b.arrivee ? 330 : 245)) || b.age > 420 && ou.every(x => b.d - x < -16 || b.d - x > PORTEE)) { rendreCorps(b); P.L = []; b = null; P.prochain = entreDe(25, 60); P.sens = !P.sens; } }
  else if (P.parti && P.moi.v > 1.5 && (P.prochain -= dt) < 0) {   // un devant, à rattraper ; puis un derrière, qui nous rattrape ; et ainsi de suite
    P.prochain = .5; if (++P.tentatives % 30 === 0) P.sens = !P.sens;
    const loin = ou.length > 1 && Math.abs(ou[1]) > 250, de = loin ? ou[Math.floor(hasard() * 2)] : P.sens ? Math.min(...ou) : Math.max(...ou), d = P.sens ? de - entreDe(50, 120) : de + entreDe(90, 300);
    if (!seVoit(d) && (ou.length < 2 || !seVoit(d, ou[1])) && bride(d) > 90) b = naitreADeux(P.numero = 1 + Math.floor(hasard() * 9e5), 1 + Math.floor(hasard() * 2e9), Math.round(clamp(JAMBES.pref || habituelle(), 70, 300)), d);
  }
  if (now - P.dit > 1500 && AMI.vu) { P.dit = now; AMI.L.etatDe(b ? [BOT_MSG, b.numero, b.seme, b.W, Math.round(b.v * 100), Math.round((monTotal() + b.d) * 100), b.arrivee] : [BOT_MSG, 0, 0, 0, 0, 0, 0]); }
}
function rendreCorps(b) { if (b.corps) { b.corps.cacher(); b.corps.pris = false; b.corps = null; } }
function prendreCorps(b) {   // une rencontre a son corps à elle ; les autres se partagent ceux qui sont libres
  const P = PELOTON; b.corps = b.fiche.rencontre ? RENCONTRE.corps : P.corps.find(c => !c.pris); if (!b.corps) P.corps.push(b.corps = nouvelAdversaire(P.corps.length)); b.corps.pris = true; b.corps.habiller(b.fiche); b.corps.g.scale.setScalar(b.allure.taille || 1);
}

/* après la caméra : poser ceux qu'on voit */
const _adv = {d: new THREE.Vector3(), c: new THREE.Vector3()};
function pelotonPoser(dt) {
  const moteur = pelotonActif() ? PELOTON.L.find(b => b.allure.moteur && Math.abs(b.d) < 120) : null; if (moteur || MOTEUR.n) sonMoteur(moteur);
  if (!pelotonActif()) return; const P = PELOTON, moi = P.moi; feuxAdversaires(null); let pres = 16;
  for (const b of P.L) {
    lueurDevant(S.s + b.d, trajectoire(S.s + b.d) + b.x);
    if (b.d < -16 || b.d > PORTEE + 10) { rendreCorps(b); continue; }
    const s = S.s + b.d, p = pose(s, trajectoire(s) + b.x); b.place.set(p.x, p.y, p.z); if (Math.abs(b.d) < pres) { pres = Math.abs(b.d); P.proche = b; }
    const loin = _adv.d.copy(b.place).sub(camera.position).length(), vu = loin < PORTEE && _adv.d.dot(camera.getWorldDirection(_adv.c)) > -1.5, avant = b.avant; b.avant = b.d;
    if (!vu) { rendreCorps(b); continue; }
    if (!b.corps) prendreCorps(b);
    const pente = PISTE.PENTE[idx(s)] || 0, g = b.corps.g; b.incl += ((b.v > .25 ? clamp(Math.atan(b.v * b.v * (PISTE.COURB[idx(s + 3)] || 0) / 9.8) * 1.5, -.42, .42) : .1) - b.incl) * clamp(dt * 4, 0, 1);
    g.position.copy(b.place); g.rotation.set(-Math.atan(pente), Math.PI - p.h - Math.atan2(b.vx, Math.max(2, b.v)), b.incl); g.visible = true; b.corps.baigner(entre(PISTE.OMBRE, s));
    // il t'entend arriver, ou il te regarde en passant ; souvent un signe de la main
    const cote = moi.x < b.x ? 1 : -1, passe = moi.passe.has(b) || b.passe.has(moi); if (passe && !b.salue && (moi.passe.has(b) ? b.d < 1.5 + 2.4 * Math.max(.2, moi.v - b.v) : b.d > .8)) { b.salue = true; if (hasard() < b.allure.salue) b.corps.saluer(cote > 0 ? "l" : "r"); }
    const danse = b.allure.debout !== undefined ? pente > .035 && !b.libre && .5 + .5 * Math.sin(b.t / 6 + b.phi) < b.allure.debout : pente > .06 && (b.pousse > 0 || Math.sin(b.t / 7 + b.phi * 3) > .55) || b.pousse > 0 && pente > .02;
    b.corps.poser(dt, {v: b.v, cadence: b.cadence * (1 - clamp(pente - .03, 0, .06) * 3) * (danse ? .85 : 1), libre: b.libre || b.v < b.vl - 1.5, pente, danse, arret: b.arret || b.v < .3, regard: passe && b.d < 6 && b.d > -1.5 ? cote * clamp(1.15 - b.d * .12, .35, 1) : 0}, loin);
    g.updateMatrixWorld(true); g.aJour = true; tacheCoureur(g, b.corps.tache); feuxAdversaires(b.corps);
  }
}
