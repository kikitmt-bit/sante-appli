/* ============ les adversaires : qui l'on croise, à quelle allure, et comment on se double ============
   Tirés au sort à chaque sortie : jamais les mêmes, ni au même endroit, ni au même rythme. Leur force est fixée quand ils arrivent (une part de TA puissance habituelle) et
   ne change jamais selon ce que tu fais : personne ne t'attend, personne ne te rattrape par triche. Ils obéissent à la même physique que toi (physiqueVelo).
   d = à combien de mètres devant moi (− derrière) ; x = de combien il s'écarte de la trajectoire (− à gauche). cycliste/adversaire.js les dessine. */
const PLACE_GAUCHE = 2.4, SERRE = .35;   // la chaussée libre à gauche de la trajectoire (m, partout sur ce circuit), et de combien se serre à droite celui qu'on double
const VUS = 2, PORTEE = 235;   // au plus deux adversaires à l'écran, vus jusqu'à cette distance (m)
/* part : sa chance d'être tiré ; force : sa part de ta puissance ; monte : ce qu'il ajoute dans une côte ; descente : au-delà il freine (m/s) ; salue : 0 à 1 */
const ALLURES = [
  {nom: "promeneur", part: .22, force: [.45, .7], monte: 0, cadence: [58, 70], descente: 8.5, salue: .9, modeles: ["promeneur", "randonneuse"]},
  {nom: "compagnon", part: .42, force: [.78, 1.18], monte: .03, cadence: [76, 88], descente: 14, salue: .7, modeles: ["rouleur", "grimpeuse", "costaud", "randonneuse"]},
  {nom: "costaud", part: .22, force: [1.22, 1.55], monte: .06, cadence: [82, 92], descente: 17, salue: .45, modeles: ["rouleur", "grimpeuse", "costaud"]},
  {nom: "fusée", part: .14, force: [1.8, 2.4], monte: 0, cadence: [92, 102], descente: 21, salue: .1, modeles: ["fusee"]}];
const roulant = o => Object.assign({d: 0, v: 0, x: 0, vx: 0, but: 0, passe: new Set()}, o), CLE_ADVERSAIRES = "bulle_adversaires";
const PELOTON = {L: [], moi: roulant({}), fantome: roulant({}), corps: [], prochain: 0, neuf: true, parti: false, proche: null, voulu: PARAMS.has("adversaires") ? PARAMS.get("adversaires") !== "0" : !PARAMS.has("diag") && lireReglage(CLE_ADVERSAIRES, 1) !== 0};
const hasard = PARAMS.has("hasard") ? (g => () => (g = g * 16807 % 2147483647) / 2147483647)(+PARAMS.get("hasard") || 1) : Math.random, entreDe = (a, b) => a + (b - a) * hasard();
const pelotonActif = () => PELOTON.voulu && ADV.pret && !!S.mode && !FILM.actif && !AMI.route && !MENU.ouvert;
function pelotonDepart() { PELOTON.L.forEach(rendreCorps); Object.assign(PELOTON, {L: [], neuf: true, parti: false, prochain: 20}); }

/* un nouveau venu, à d mètres ; devant : quelqu'un que tu peux rattraper, derrière : quelqu'un qui te rattrape */
function recruter(d) {
  const devant = d > 0, A = ALLURES.filter(a => devant ? a.force[0] < .95 : a.force[1] > 1.1); let t = hasard() * A.reduce((s, a) => s + a.part, 0), a = A[0]; for (a of A) if ((t -= a.part) <= 0) break;
  const f = devant ? entreDe(a.force[0], Math.min(a.force[1], .95)) : entreDe(Math.max(a.force[0], 1.08), a.force[1]), pris = PELOTON.L.map(b => b.fiche), libres = a.modeles.filter(m => !pris.some(p => p.modele === m));
  let fiche; for (let k = 0; k < 6; k++) { fiche = ficheAdversaire(hasard, (libres.length ? libres : a.modeles)[Math.floor(hasard() * (libres.length || a.modeles.length))]); if (!pris.some(p => p.couleurs.couleurs0 === fiche.couleurs.couleurs0)) break; }
  const pente = PISTE.PENTE[idx(S.s + d)] || 0, w = clamp(+lireReglage("riviere_watts_moy", 0) || JAMBES.pref, 70, 300) * f; let v = PELOTON.parti ? 5 : 0; if (v) for (let k = 0; k < 60; k++) v = physiqueVelo(v, w, pente, .5);   // il roule déjà, à son allure
  const b = roulant({d, v: Math.min(v, a.descente), vl: v, allure: a, force: f, w, fiche, perso: entreDe(-.18, .06), cadence: entreDe(...a.cadence), phi: entreDe(0, 6.28), t: 0, sage: entreDe(6, 20), pousse: 0, plafond: 99, oubli: 0, incl: 0, corps: null, place: new THREE.Vector3()});
  b.x = b.perso; PELOTON.L.push(b); return b;
}
/* cet endroit de la route se voit-il d'ici ? (hors du cadre, trop loin, ou derrière une pente : non) */
const _vue = new THREE.Vector3();
function seVoit(d) {
  if (d > PORTEE + 5 || d < -6) return false; const p = pose(S.s + d, 0), c = camera.position; _vue.set(p.x, p.y + 1, p.z).project(camera); if (_vue.z > 1 || Math.abs(_vue.x) > 1.25) return false;
  for (let k = 1; k < 24; k++) { const u = k / 24; if (hauteur(lerp(c.x, p.x, u), lerp(c.z, p.z, u)) > lerp(c.y, p.y + 1.9, u)) return false; } return true;
}
const zoneDe = dv => clamp(4.5 + 2.6 * dv, 5, 22);   // à combien de mètres on commence à s'écarter pour doubler : plus tôt si l'on arrive vite
function glisser(c, but, dt) { c.vx = clamp(c.vx + (4.8 * (but - c.x) - 4.4 * c.vx) * Math.min(dt, .05), -.9, .9); c.x += c.vx * dt; }

/* avant la pose de mon vélo : leur vitesse, qui double qui, et où chacun se place */
function pelotonRouler(dt) {
  const P = PELOTON, moi = P.moi; P.proche = null; if (!pelotonActif()) { P.L.forEach(rendreCorps); glisser(moi, 0, dt); return; }
  if (P.neuf) {   // le départ : quelqu'un devant, parfois un autre plus loin, et quelqu'un derrière
    P.neuf = false; P.L = []; P.parti = S.dist > 5; for (const [d0, d1, chance] of [[120, 260, 1], [330, 520, .5], [-140, -55, .8]]) if (hasard() < chance && !(P.parti && seVoit(d1))) recruter(P.parti && d0 > 0 ? PORTEE + 20 + d0 : entreDe(d0, d1));
  }
  if (S.vd > .3 && !S.pause) P.parti = true; const arret = S.pause || !P.parti, R = [moi, ...P.L]; moi.v = S.vd || 0;
  const F = P.fantome, C = FANTOME_C; if (C.vu && FANTOME.sG !== null) { F.d = ecart(FANTOME.sG, S.s); F.v = C.v; R.push(F); if (Math.abs(F.d) < 9) F.passe.add(moi); else F.passe.delete(moi); } else F.passe.clear();   // il se tient toujours à ma gauche (second.js)
  const vus = b => P.L.reduce((n, o) => n + (o !== b && o.d > -4 && o.d < PORTEE ? 1 : 0), 0);
  // 1. chacun roule à son allure (vl), sauf quand quelqu'un le retient (plafond)
  if (!arret && dt > 0) for (const b of P.L) {
    const pente = PISTE.PENTE[idx(S.s + b.d)] || 0; b.t += dt; b.libre = pente < -.02 && b.vl > b.allure.descente * .8; if (b.pousse > 0) b.pousse -= dt;
    const w = b.libre ? 0 : b.w * (1 + .07 * Math.sin(b.t / 9 + b.phi) + .05 * Math.sin(b.t / 23 + 2 * b.phi)) * (pente > .03 ? 1 + b.allure.monte : 1) * (b.pousse > 0 ? 1.35 : 1);
    b.vl = Math.min(physiqueVelo(b.vl, w, pente, dt), Math.max(b.allure.descente, b.vl - 1.5 * dt)); if (b.d > PORTEE && b.vl < moi.v && b.d < PORTEE + 6 && vus(b) >= VUS) b.vl = moi.v;   // il attend son tour hors de vue
    b.v += clamp(Math.min(b.vl, b.plafond) - b.v, -3.5 * dt, 1.4 * dt); b.v = Math.max(0, b.v); b.d += (b.v - moi.v) * dt;
  }
  // 2. qui double qui : celui qui arrive de derrière passe à gauche ; il attend dans la roue s'il n'y a pas la place
  for (const b of P.L) b.plafond = 99;
  for (const i of R) for (const j of R) {
    if (i === j || j.passe.has(i) || i === F && j === moi) continue; const e = j.d - i.d, dv = (i.vl === undefined ? i.v : i.vl) - j.v;
    if (i.passe.has(j)) { if (e < -4.2 || e > (dv > 0 ? zoneDe(dv) + 3 : 4.5)) i.passe.delete(j); continue; }
    if (e <= 0 || e > zoneDe(dv) || (dv < .05 && e > 2.6)) continue;
    if (i.vl === undefined || e < 2.2) { i.passe.add(j); continue; }   // moi, ton fantôme : rien ne nous retient
    const deFront = R.reduce((n, o) => n + (o !== i && Math.abs(o.d - j.d) < 10 ? 1 : 0), 0), cache = j === moi && vus(i) >= VUS, place = deFront < 3 && !cache;   // cache : déjà deux à l'écran, il reste derrière la caméra
    if (place && (dv > .45 || i.pousse > 0)) { i.passe.add(j); continue; }
    if (place && (i.sage -= dt) < 0) { i.pousse = 12; i.sage = entreDe(15, 45); }   // las de rester dans la roue, il relance
    i.plafond = Math.min(i.plafond, Math.max(0, j.v + (e - (cache ? 9 : 3.3)) * .4));
  }
  for (const i of R) for (const j of i.passe) if (!R.includes(j)) i.passe.delete(j);
  // 3. où chacun se place : à droite celui qu'on double, puis un mètre d'écart, trois de front au besoin (quatre, un peu plus serrés)
  for (const c of R) { c.but = c.perso || 0; c.rang = 0; } for (const i of R) for (const j of i.passe) if (Math.abs(j.d - i.d) < 10) j.but = SERRE;
  for (let k = 0; k < 3; k++) for (const i of R) for (const j of i.passe) i.rang = Math.max(i.rang, j.rang + 1); const large = Math.min(1, (PLACE_GAUCHE + SERRE) / Math.max(1, ...R.map(c => c.rang)));
  for (let k = 0; k < 3; k++) for (const i of R) for (const j of i.passe) i.but = Math.min(i.but, j.but - (i === F && j === moi ? 1.2 : large)); for (const c of R) glisser(c, c.but, dt);
  // 4. la relève : ceux qu'on ne reverra plus s'en vont, un autre arrive là où l'on ne voit pas
  for (const b of P.L) { b.arret = arret; b.oubli = b.d > -6 && b.d < PORTEE ? 0 : b.oubli + dt; }
  P.L = P.L.filter(b => { const parti = b.oubli > 100 || b.d < -400 || b.d > 900 || b.d < -110 && b.vl < moi.v || b.d > 480 && b.vl > moi.v; if (parti) rendreCorps(b); return !parti; });
  if (!arret && moi.v > 1.5 && (P.prochain -= dt) < 0) { const devant = P.L.filter(b => b.d > 0).length, d = devant < 2 && (!devant || hasard() < .5) ? entreDe(90, 420) : -entreDe(55, 150);
    if (P.L.length > 3) P.prochain = 10; else if (d > 0 && (seVoit(d) || d < PORTEE + 5 && vus(null) >= VUS)) P.prochain = .5; else { recruter(d); P.prochain = entreDe(15, 45); } }
}
function rendreCorps(b) { if (b.corps) { b.corps.cacher(); b.corps.pris = false; b.corps = null; } }

/* après la caméra : poser ceux qu'on voit */
const _adv = {d: new THREE.Vector3(), c: new THREE.Vector3()};
function pelotonPoser(dt) {
  if (!pelotonActif()) return; const P = PELOTON, moi = P.moi; feuxAdversaires(null); let pres = 16;
  for (const b of P.L) {
    if (b.d < -16 || b.d > PORTEE + 10) { rendreCorps(b); continue; }
    const s = S.s + b.d, p = pose(s, trajectoire(s) + b.x), h = hauteur(p.x, p.z); if (Math.abs(h - p.y) < .45) p.y = h; b.place.set(p.x, p.y, p.z); if (Math.abs(b.d) < pres) { pres = Math.abs(b.d); P.proche = b; }
    const loin = _adv.d.copy(b.place).sub(camera.position).length(), vu = loin < PORTEE && _adv.d.dot(camera.getWorldDirection(_adv.c)) > -1.5, avant = b.avant; b.avant = b.d;
    if (!vu) { rendreCorps(b); continue; }
    if (!b.corps) { b.corps = P.corps.find(c => !c.pris); if (!b.corps) P.corps.push(b.corps = nouvelAdversaire(P.corps.length)); b.corps.pris = true; b.corps.habiller(b.fiche); }
    const pente = PISTE.PENTE[idx(s)] || 0, g = b.corps.g; b.incl += ((b.v > .25 ? clamp(Math.atan(b.v * b.v * (PISTE.COURB[idx(s + 3)] || 0) / 9.8) * 1.5, -.42, .42) : .1) - b.incl) * clamp(dt * 4, 0, 1);
    g.position.copy(b.place); g.rotation.set(-Math.atan(pente), Math.PI - p.h - Math.atan2(b.vx, Math.max(2, b.v)), b.incl); g.visible = true; b.corps.baigner(entre(PISTE.OMBRE, s));
    // il t'entend arriver, ou il te regarde en passant ; souvent un signe de la main
    const cote = moi.x < b.x ? 1 : -1, passe = moi.passe.has(b) || b.passe.has(moi); if (passe && !b.salue && (moi.passe.has(b) ? b.d < 1.5 + 2.4 * Math.max(.2, moi.v - b.v) : b.d > .8)) { b.salue = true; if (hasard() < b.allure.salue) b.corps.saluer(cote > 0 ? "l" : "r"); }
    const danse = pente > .06 && (b.pousse > 0 || Math.sin(b.t / 7 + b.phi * 3) > .55) || b.pousse > 0 && pente > .02;
    b.corps.poser(dt, {v: b.v, cadence: b.cadence * (1 - clamp(pente - .03, 0, .06) * 3) * (danse ? .85 : 1), libre: b.libre || b.v < b.vl - 1.5, pente, danse, arret: b.arret || b.v < .3, regard: passe && b.d < 6 && b.d > -1.5 ? cote * clamp(1.15 - b.d * .12, .35, 1) : 0}, loin);
    g.updateMatrixWorld(true); tacheCoureur(g, b.corps.tache); feuxAdversaires(b.corps);
  }
}
