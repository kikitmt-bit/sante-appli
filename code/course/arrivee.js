/* ============ l'arrivée : ta sortie en trois images ============
   À « Fin », un seul écran, tout de suite : une phrase, trois images avec chacune la stat qui va avec, puis les chiffres classiques et les boutons. Il remplace le film (Kiki, 24/12 : il
   le passait à chaque fois) et le résumé. Ni bulle ni onomatopée (« un peu ringard »), ni classement (« on ne fait pas la course avec les autres »). Chaque case dit un fait vrai.
     en roulant   arriveeNoter et moment() retiennent ce qui se passe : une rencontre (peloton.js), le col, la descente, un tour (jeu.js), la pointe de vitesse, la cadence, le cœur. Aucune image.
     à la fin     arriveeMoments choisit ce qui sort de l'ordinaire, sans remontrer ce qu'on a vu aux dernières sorties. Chaque case est une vraie photo, refaite sur place par photographier :
                  le même endroit, la même heure, ta tenue, ceux que tu as croisés. Une photo est faite d'une traite, puis tout est remis comme avant : la course peut reprendre.
     au bouton « Enregistrer »   arriveeRetenir garde sur l'appareil, sous CLE_ARRIVEE, les sortes d'images montrées et tes meilleures valeurs sur ce circuit. Aucune image, rien d'envoyé.
   Pour la voir sans rouler : __arriveeEssai(). */
const CLE_ARRIVEE = "bulle_arrivee_v1", ARRIVEE = {photo: false, danse: false, gen: 0, L: [], montre: [], valeurs: {}, fen: [], jambes: [], minutes: [], vite: null, cadence: null, coeur: null, avant: null, pied: null, haut: null, prochain: 0, habitude: 0};
const PIED = (() => { let k = 0; for (let i = 1; i <= SOMMET; i++) if (PISTE.Y[i] <= PISTE.Y[k]) k = i; return k; })(), COL_VRAI = PISTE.Y[SOMMET] - PISTE.Y[PIED] > 30;   // le bas de la montée ; un circuit plat n'a pas de col
const [RAIDE, PLONGE] = [1, -1].map(signe => { let mieux = 0, ou = 0; for (let i = 0; i < LONG - 40; i += 4) { const p = signe * (PISTE.Y[i + 40] - PISTE.Y[i]); if (p > mieux) { mieux = p; ou = i + 20; } } return {s: ou, pente: mieux / 40}; });   // les 40 m les plus raides, en montée et en descente

function arriveeDepart() { Object.assign(ARRIVEE, {L: [], montre: [], valeurs: {}, fen: [], jambes: [], minutes: [], vite: null, cadence: null, coeur: null, avant: null, pied: null, haut: null, prochain: 0, habitude: habituelle(), gen: ARRIVEE.gen + 1}); PHOTO.faite = []; }
function moment(sorte, o) { ARRIVEE.L.push({sorte, t: S.t, s: S.s, v: S.vd || 0, ...o}); }
function arriveeNoter() {   // à chaque image d'une sortie lancée, hors pause
  const A = ARRIVEE, s = S.s, a = A.avant, ici = {t: S.t, s, v: S.vd || 0}; A.avant = s;
  if (a !== null && s - a < 40) {
    const passe = x => a < x && s >= x; if (passe(PIED)) A.pied = S.t; if (passe(RAIDE.s)) moment("pente");
    if (passe(SOMMET)) { A.haut = S.t; if (A.pied !== null && COL_VRAI) { const f = FANTOME.record, dure = S.t - A.pied; moment("col", {dure, ecart: f ? dure - tFantome(f, SOMMET) + tFantome(f, PIED) : null}); } A.pied = null; }
    if (a - s > LONG / 2) { if (A.haut !== null && COL_VRAI) moment("descente", {dure: S.t - A.haut}); A.haut = null; }   // la ligne : la descente finit là
  }
  if (S.t < A.prochain) return; A.prochain = S.t + .5;
  A.fen.push([S.t, S.dist]); if (A.fen.length > 8) { const [t, d] = A.fen.shift(), v = (S.dist - d) / (S.t - t); if (!A.vite || v > A.vite.v) A.vite = {...ici, v}; }   // la pointe : tenue quatre secondes
  const p = pedalageReel(), h = coeurVu(); if (p && p.engage) A.jambes.push(p.cad); else A.jambes = [];   // la cadence : tenue dix secondes, donnée par un vrai vélo
  if (A.jambes.length > 20) { A.jambes.shift(); const n = A.jambes.reduce((x, y) => x + y, 0) / 20; if (!A.cadence || n > A.cadence.n) A.cadence = {...ici, n}; }
  if (h && S.t > 20 && (!A.coeur || h > A.coeur.n)) A.coeur = {...ici, n: h};
  const m = Math.floor(S.t / 60); if (S.t % 60 > 30 && !A.minutes[m]) A.minutes[m] = ici;
}

/* ---- choisir les trois images ---- dit : ce qu'on lit en gros ; detail : en petit ; score : à quel point c'est marquant ; rare : un fait notable, montré même si la même sorte est passée la dernière fois.
   Une stat ordinaire vaut 40 ; déjà vue aux dernières sorties, elle laisse sa place (USURE). CADRE : de près ou de loin, pour que les trois images ne se ressemblent pas */
const USURE = [36, 20, 8], CADRE = {coeur: "pres", cadence: "pres", col: "loin", descente: "loin", denivele: "loin", pente: "loin"};
const HAUTEURS = [[50, "l'Arc de Triomphe"], [57, "la tour de Pise"], [70, "les tours de Notre-Dame"], [97, "la cathédrale de Clermont"], [147, "la grande pyramide"], [211, "la tour Montparnasse"], [331, "la tour Eiffel"], [344, "le viaduc de Millau"], [444, "l'Empire State Building"], [829, "la plus haute tour du monde"]];
const ENERGIES = [[5, "De quoi allumer ton phare une heure"], [9, "De quoi éclairer ta cuisine une heure"], [15, "De quoi recharger un téléphone"], [30, "De quoi recharger deux téléphones"], [55, "De quoi recharger un ordinateur"], [100, "De quoi regarder la télé une heure"], [200, "De quoi regarder un film en entier"]];   // ce que tes jambes ont donné, en électricité
const enSecondes = s => dureeCourte(Math.max(1, Math.abs(s))), memoireArrivee = () => ({vus: [], mieux: {}, ...lireLS(CLE_ARRIVEE, null)});
function arriveeMoments(b = bilanDe()) {
  const A = ARRIVEE, C = [], tours = A.L.filter(m => m.sorte === "tour"), {vus, mieux} = memoireArrivee(), anciens = mieux[CLE_CIRCUIT] || {}, der = sorte => A.L.filter(m => m.sorte === sorte).pop(), court = sorte => A.L.filter(m => m.sorte === sorte).reduce((a, m) => !a || m.dure < a.dure ? m : a, null);
  const ajoute = (sorte, score, m, dit, detail, plus) => { const k = vus.findIndex(v => v.includes(sorte)), rare = plus && plus.rare; C.push({plan: sorte, ...m, sorte, dit, detail, ...plus, score: score + 10 * hasard() - (rare || k < 0 ? 0 : USURE[k] || 0)}); };
  const progres = (nom, v, seuil, sens = 1) => { A.valeurs[nom] = v; const d = (anciens.n || 0) < 3 || anciens[nom] === undefined ? 0 : sens * (v - anciens[nom]); return d >= seuil && d < .3 * v ? d : 0; };   // de combien tu bats ta meilleure valeur. Rien les trois premières fois, ni pour un trop grand écart : c'est que les autres sorties n'étaient pas allées jusque-là
  const stat = (sorte, score, m, dit, detail, gain, bravo) => ajoute(sorte, gain ? 84 : score, m, dit, gain ? bravo : detail, {rare: !!gain});

  const record = tours.filter(m => m.record).pop(), T = tours.map(m => m.tl), ecartT = Math.max(...T) - Math.min(...T);
  if (record) ajoute("record", 130, record, chrono(record.tl), record.avant ? enSecondes(record.avant - record.tl) + " de mieux que l'ancien record" : "Le premier temps à battre", {rare: true});
  else if (T.length > 1) { const m = tours[T.indexOf(Math.min(...T))]; ecartT < 5 ? ajoute("tour", 66, m, `${T.length} tours à ${enSecondes(ecartT)} près`, "Réglé comme une horloge", {plan: "seul"}) : ajoute("tour", 46, m, chrono(m.tl), `Tour ${m.n}, le meilleur des ${T.length}`, {plan: "seul"}); }
  if (AMI.route && AMI.e) { const d = AMI.avance, m = Math.abs(d); ajoute("ami", 120, {t: S.t - 1, s: S.s, v: 5}, "Avec " + nomAmi(), m < 15 ? "Côte à côte jusqu'au bout" : metres(m) + (d > 0 ? " m devant toi à la fin" : " m derrière toi à la fin"), {rare: true}); }
  const doubles = [];   // les autres : une rencontre compte beaucoup, un inconnu presque pas, et jamais quand c'est lui qui passe
  for (const b of new Set(A.L.filter(m => m.b).map(m => m.b))) {
    const H = A.L.filter(m => m.b === b), m = H[H.length - 1], avant = H[H.length - 2], habitue = b.fiche.rencontre, plus = {plan: b.devant ? "passe" : "double", b, rare: !!habitue}, sorte = habitue ? "rencontre" : "cyclistes";
    if (H.length > 3) ajoute(sorte, habitue ? 100 : 62, m, "Coude à coude avec " + b.nom, `${H.length} dépassements entre vous`, plus);
    else if (!habitue) { if (!b.devant) doubles.push(m); }
    else if (avant) ajoute(sorte, 98, m, b.devant ? `${b.nom} t'a repris` : "Tu as repris " + b.nom, enSecondes(m.t - avant.t) + (b.devant ? " après ton passage" : " après son passage"), plus);
    else if (b.devant) ajoute(sorte, 94, m, "Doublé par " + b.nom, `À ${Math.round(m.vb * 3.6)} km/h, toi à ${Math.round(m.v * 3.6)}`, plus);
    else ajoute(sorte, 94, m, "Tu as doublé " + b.nom, `Après ${dureeCourte(m.chasse)} de poursuite`, plus);
  }
  if (doubles.length) { const m = doubles.pop(), n = doubles.length + 1; ajoute("cyclistes", n > 2 ? 44 : 30, m, n > 1 ? n + " cyclistes doublés" : "Tu as doublé " + m.b.nom, n > 1 ? "Le dernier : " + m.b.nom : `Après ${dureeCourte(m.chasse)} de poursuite`, {plan: "double"}); }

  const col = court("col"), bas = court("descente"), kmh = (m, d) => `À ${Math.round(d / m.dure * 3.6)} km/h de moyenne`;
  if (col) { const g = progres("col", col.dure, 1, -1), e = col.ecart; stat("col", 44, {...col, s: SOMMET + 3, v: 5}, "Le col en " + dureeCourte(col.dure), e === null || Math.abs(e) > 45 ? kmh(col, SOMMET - PIED) : Math.abs(e) < 1 ? "Comme le jour de ton record" : enSecondes(e) + (e < 0 ? " de moins" : " de plus") + " que le jour de ton record", g, `Ta plus belle montée, ${enSecondes(g)} de mieux`); }
  if (bas) { const g = progres("descente", bas.dure, 1, -1); stat("descente", 42, {...bas, s: PLONGE.s, v: 12}, "La descente en " + dureeCourte(bas.dure), kmh(bas, LONG - SOMMET), g, `Ta plus rapide, ${enSecondes(g)} de mieux`); }
  if (A.vite && A.vite.v > 5) { const v = Math.round(A.vite.v * 3.6), g = progres("vitesse", v, 1); stat("vitesse", clamp(v - 8, 22, 46), A.vite, v + " km/h", "Ta pointe de vitesse", g, `Ta plus grosse pointe, ${g} km/h de mieux`); }
  const W = (S.wat || []).slice(0, Math.floor(S.t / 60)).map(w => w / 60), w = Math.round(Math.max(0, ...W)), fort = A.minutes[W.indexOf(Math.max(...W))];   // les minutes entières
  if (fort && w > 40) { const g = progres("effort", w, 3), plus = Math.round((w / A.habitude - 1) * 20) * 5; if (g || plus >= 10) stat("effort", 42, fort, `Une minute à ${w} watts`, `${plus} % au-dessus de ta moyenne`, g, `Ta meilleure minute, ${g} watts de mieux`); }
  const travail = (S.wat || []).reduce((x, y) => x + y, 0), wh = Math.round(travail / 3600), moyen = travail / Math.max(1, S.t), ecartW = Math.round((moyen / A.habitude - 1) * 100), milieu = A.minutes[Math.floor(S.t / 120)] || fort, lampe = ENERGIES.filter(e => wh >= e[0]).pop();   // S.wat : des watts pendant des secondes
  if (milieu && moyen > 40 && S.t > 150) ajoute("puissance", 38, milieu, Math.round(moyen) + " watts de moyenne", ecartW > 4 ? `${ecartW} % de plus que d'habitude` : ecartW < -4 ? "Une sortie tranquille" : "Comme d'habitude", {plan: "seul"});
  if (milieu && lampe) ajoute("energie", 38, A.minutes.filter(Boolean).pop(), wh + " wattheures", lampe[1], {plan: "seul"});
  if (A.cadence) { const n = Math.round(A.cadence.n), g = progres("cadence", n, 2); if (n > 60) stat("cadence", clamp(n - 46, 20, 44), A.cadence, n + " tours par minute", "Ta cadence la plus haute", g, `Ta meilleure cadence, ${g} tours de mieux`); }
  if (A.coeur && A.coeur.n > 100) ajoute("coeur", 42, A.coeur, A.coeur.n + " battements", "Ton cœur au plus haut");
  const raide = der("pente"); if (raide && RAIDE.pente > .05) ajoute("pente", 32, raide, Math.round(100 * RAIDE.pente) + " % de pente", `Le plus raide, grimpé à ${Math.round(raide.v * 3.6)} km/h`);
  const d = denivele(b), repere = HAUTEURS.filter(h => d >= h[0]).pop(), haut = der("col") || raide; if (repere && haut) ajoute("denivele", 38, {...haut, s: Math.round(SOMMET - .3 * (SOMMET - PIED)), v: 4}, metres(d) + " m grimpés", "Plus haut que " + repere[1]);
  const D = routesBulle(), n = D.findIndex(x => x[4] >= b.dist), k = n < 0 ? D.length : n; if (k > 2) ajoute("longue", 74, {t: S.t, s: S.s, v: 4}, kmBulle(b.dist), `Ta plus longue sortie des ${k + 1} dernières`, {plan: "content", rare: true});

  const pris = [], libre = serre => C.filter(c => !pris.some(p => p.sorte === c.sorte || c.b && p.b === c.b || serre && (p.plan === c.plan || Math.abs(ecart(p.s, c.s)) < 25)));   // des sortes et des endroits différents ; à défaut, des sortes différentes
  while (pris.length < 3) { const L = libre(true), R = L.length ? L : libre(false); if (!R.length) break; const vaut = c => c.score - 14 * pris.filter(p => (CADRE[p.sorte] || "") === (CADRE[c.sorte] || "")).length; pris.push(R.reduce((a, c) => vaut(c) > vaut(a) ? c : a)); }
  return pris.sort((a, b) => a.t - b.t);
}
function arriveeRetenir() {   // la sortie est gardée : ce qu'elle a montré, et ce qu'elle a de meilleur
  const A = ARRIVEE; if (!A.montre.length) return; const M0 = memoireArrivee(), m = {...M0.mieux[CLE_CIRCUIT]}; m.n = (m.n || 0) + 1;
  for (const k in A.valeurs) m[k] = m[k] === undefined ? A.valeurs[k] : (k === "col" || k === "descente" ? Math.min : Math.max)(m[k], A.valeurs[k]);
  ecrireLS(CLE_ARRIVEE, {vus: [A.montre.map(c => c.sorte), ...M0.vus].slice(0, USURE.length), mieux: {...M0.mieux, [CLE_CIRCUIT]: m}}); A.montre = [];
}
/* la phrase du haut : le record, sinon où tu en es cette semaine (tes sorties gardées par le menu) */
function arriveeTitre(b) {
  if (S.mode === "essai") return "Fin de l'essai";
  const bat = ARRIVEE.L.filter(m => m.record).pop(), reste = record && b.tours.length ? Math.min(...b.tours) - record : 99; if (bat) return bat.avant ? "Nouveau record !" : "Premier record !";
  if (reste < 15) return `À ${enSecondes(reste)} de ton record`;
  const D0 = lireLS(CLE_SORTIES, null) || {}, lundi = new Date(), jour = isoLocal(Date.now()).slice(0, 10); lundi.setDate(lundi.getDate() - (lundi.getDay() + 6) % 7); if (!D0.v) return "Sortie terminée";
  const J = (D0.jours || []).filter(j => j[0] >= isoLocal(lundi.getTime()).slice(0, 10)), avant = J.reduce((s, j) => s + j[2], 0), dix = Math.floor((avant + b.dist) / 1e4), deja = routesBulle().filter(x => x[0].slice(0, 10) === jour).length;
  if (dix > Math.floor(avant / 1e4)) return `Plus de ${dix * 10} km cette semaine`; if (deja) return `${deja + 1}e sortie aujourd'hui`;
  const jours = J.filter(j => j[0] !== jour).length + 1; return jours < 2 ? "Première sortie de la semaine" : `${jours}e jour de vélo cette semaine`;
}

/* ---- les photos ---- la caméra : [devant, à droite, hauteur] de l'appareil, puis du point visé (m, depuis le cycliste), l'angle (°), le penché (rad) */
const PLANS = {
  seul: [[[2.5, -1.5, .42], [.1, 0, 1.02], 44], [[2.3, -.7, 1.15], [0, 0, 1.2], 38], [[.5, -3.2, .8], [.1, 0, .92], 38]],
  vitesse: [[[2.9, -1, .5], [0, .05, .92], 50, .14], [[2.6, -1.3, .4], [0, 0, .95], 48, -.1]],
  effort: [[[2.7, -.75, .5], [.1, 0, 1.2], 44], [[1.9, -2, .7], [.1, 0, 1.12], 42]],   // en danseuse
  coeur: [[[1.35, -.62, 1.5], [0, .02, 1.36], 31], [[1.05, -1.05, 1.34], [0, .02, 1.36], 32]],
  cadence: [[[.6, -1.45, .38], [.02, 0, .47], 42], [[-.75, -1.4, .55], [.02, 0, .45], 42]],
  pente: [[[-3, -1.1, .55], [3, .1, 1.45], 50], [[-2.5, .7, .5], [3, -.35, 1.5], 52]],
  denivele: [[[3.5, -1.3, 1.35], [-6, .5, 1.05], 52], [[3.2, 1.1, 1.25], [-6, -.9, 1], 52]],
  descente: [[[-3.6, .9, 1.7], [8, -.4, .2], 58]],
  col: [[[-3.6, -1.5, 1.5], [6, -.55, 1.7], 58]],
  record: [[[3.3, -.9, .7], [0, -.15, 1.22], 46]],
  content: [[[2.5, -.9, 1], [0, 0, 1.18], 42]],
  passe: [[[4.7, .45, .8], [.6, -.92, 1.03], 41]],
  double: [[[3.7, -.1, .75], [-.4, -.3, 1], 40]],
  ami: [[[4.2, -.3, .95], [.2, -.6, 1.05], 40]],
};
function photographier(c, toile, larg = 1080, haut = larg) {   // larg × haut : plus petite si l'écran l'est
  const A = ARRIVEE, E = COUREUR.e, P = PELOTON.moi, F = FANTOME_C, {s, v, vd, vn} = S, garde = {M: {...M}, VELO: {incl: VELO.incl, tangage: VELO.tangage, danse: VELO.danse, cadence: VELO.cadence}, x: P.x, vx: P.vx, cam: {p: camera.position.clone(), q: camera.quaternion.clone(), fov: camera.fov, aspect: camera.aspect}, auto: E.gestesAuto, vF: F.v};
  const {w, h} = IMAGE, k = Math.min(1, w / larg, h / haut), W = Math.round(larg * k), H = Math.round(haut * k), x = c.plan === "double" ? -.72 : 0, ici = q => { const p = pose(c.s + q[0], trajectoire(c.s) + q[1]); return new THREE.Vector3(p.x, p.y + q[2], p.z); };
  let corps = null; A.photo = true; A.danse = c.plan === "effort";
  try {
    const [de, vers, angle, roulis] = c.vue, o = ici(de); o.y = Math.max(o.y, hauteur(o.x, o.z) + .3); camera.position.copy(o); camera.lookAt(ici(vers)); if (roulis) camera.rotateZ(roulis); camera.fov = angle; camera.aspect = W / H; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    S.s = c.s; S.vd = S.v = c.v; S.vn = clamp((c.v - 2.5) / 7, 0, 1.2); BLOCS.vue = BLOCS.vueCartes = null; E._rangerBidon(); E.geste = null; E.gestesAuto = false;
    if (c.b) { const R = c.b.fiche.rencontre; PELOTON.L.forEach(rendreCorps); corps = R ? RENCONTRE.corps : PELOTON.corps.find(k => !k.pris); if (!corps) PELOTON.corps.push(corps = nouvelAdversaire(PELOTON.corps.length)); corps.habiller(c.b.fiche); corps.g.scale.setScalar(c.b.allure.taille || 1); }
    cacherSecond(F); const second = c.plan === "ami" ? AMI : c.plan === "record" && c.avant && F.e && FANTOME.choix !== "aucun" ? F : null, geste = {record: "feteRecord", content: "salut"}[c.plan], fin = 34, dt = 1 / 24;
    for (let k = 0; k < fin; k++) {   // une seconde et demie sans image : les jambes, la pente et le virage se mettent en place, le geste arrive à son plus beau moment
      if (geste && k === fin - 22) { E.salutCote = "l"; E.jouer(geste); if (geste === "salut") E.variante = 0; }
      P.x = x; P.vx = P.ax = 0; M.d = trajectoire(c.s) + x; animerVelo(dt, S);
      if (second) { second.lat = trajectoire(c.s) - 1.25; roulerSecond(second, {s: c.s + (second === F ? -1.6 : .3), lat: second.lat, v: c.v, cadence: 78, effort: .5}, dt); }
      if (corps) {   // comme pelotonPoser : à ma gauche s'il me passe, à ma droite si c'est moi
        const b = c.b, l = c.s + (c.plan === "passe" ? 1.6 : -1.3), lat = trajectoire(l) + (c.plan === "passe" ? -1.1 : SERRE), p = pose(l, lat), g = corps.g, pente = PISTE.PENTE[idx(l)] || 0; if (k === fin - 16 && b.allure.salue > .4) corps.saluer(c.plan === "passe" ? "l" : "r");
        g.position.set(p.x, p.y, p.z); g.rotation.set(-Math.atan(pente), Math.PI - p.h, clamp(Math.atan(c.v * c.v * (PISTE.COURB[idx(l + 3)] || 0) / 9.8) * 1.5, -.42, .42)); g.visible = true; corps.baigner(entre(PISTE.OMBRE, l));
        corps.poser(dt, {v: c.v, cadence: b.cadence, pente, danse: b.allure.debout === 1 && pente > .035, regard: c.plan === "passe" ? -.9 : .9}, 4); g.updateMatrixWorld(true); g.aJour = true; tacheCoureur(g, corps.tache); feuxAdversaires(null); feuxAdversaires(corps); lueurDevant(l, lat);
      }
    }
    if (c.plan === "coeur") { const o = ici([0, 0, 1.42]), d = E.os.head.getWorldPosition(new THREE.Vector3()).sub(o); d.y += .07; camera.position.add(d); camera.updateMatrixWorld(); }   // le gros plan suit la tête, où que le guidon et le virage la mettent
    traitsMaj(0, 0); if (LAMPE.feux && c.vue[0][0] > 0) LAMPE.feux.visible = false;   // de face, le feu rouge brillerait à travers lui
    IMAGE.taille.value.set(W, H); IMAGE.demi.value.set(W / 2, H / 2); renderer.setViewport(0, 0, W, H); dessiner(); toile.width = W; toile.height = H; toile.getContext("2d").drawImage(renderer.domElement, 0, renderer.domElement.height - H, W, H, 0, 0, W, H);
  } finally {   // tout comme avant : la course reprend où elle en était
    A.photo = A.danse = false; Object.assign(S, {s, v, vd, vn}); Object.assign(M, garde.M); Object.assign(VELO, garde.VELO); Object.assign(P, {x: garde.x, vx: garde.vx, ax: 0}); if (corps) corps.cacher(); cacherSecond(F); cacherSecond(AMI); Object.assign(F, {v: garde.vF, avant: null});
    E._rangerBidon(); E.geste = null; E.gestesAuto = garde.auto; COUREUR.vPrec = null; BLOCS.vue = BLOCS.vueCartes = null; IMAGE.taille.value.set(w, h); IMAGE.demi.value.set(w / 2, h / 2); renderer.setViewport(0, 0, w, h);
    const k = garde.cam; camera.position.copy(k.p); camera.quaternion.copy(k.q); camera.fov = k.fov; camera.aspect = k.aspect; camera.updateProjectionMatrix();
  }
}
/* ---- l'écran ---- L : les moments ; b : le bilan ; boutons, discrets : ceux de seance.js */
function ouvrirArrivee(b, {titre, note = "", boutons, discrets = "", L = arriveeMoments(b)}) {
  const p = $("panneau"), gen = ++ARRIVEE.gen; if (COUREUR.etat !== "pret" || !CHANTIER.pret) L = [];
  const rpm = cadenceBulle(b), un = x => x.toFixed(1).replace(".", ","); ARRIVEE.montre = L;
  const chiffres = [["Temps", fmt(b.t)], ["Distance", b.dist < 1000 ? metres(b.dist) + " m" : kmBulle(b.dist)], ...(b.t > 0 ? [["Moyenne", un(b.dist / b.t * 3.6) + " km/h"]] : []), ["Dénivelé", "+" + metres(denivele(b)) + " m"], ...(rpm ? [["Cadence", Math.round(rpm) + " tr/min"]] : []), ...(b.tours.length > 1 ? [["Tours", b.tours.length]] : [])];
  ARRIVEE.carte = {L, titre, chiffres};   // pour l'image à partager (partage.js)
  p.innerHTML = `<div class="arrivee" style="--n:${L.length}"><header><h1>${titre}</h1><div>${discrets}</div></header>
    ${L.length ? `<div class="a-cases">${L.map(c => `<figure><canvas></canvas><figcaption><b>${escM(c.dit)}</b><span>${escM(c.detail)}</span></figcaption></figure>`).join("")}</div>` : ""}
    <footer><dl>${chiffres.map(([a, v]) => `<div><dt>${a}</dt><dd>${v}</dd></div>`).join("")}</dl><p id="aNote">${note}</p><div class="a-choix">${boutons}</div></footer></div>`; p.hidden = false;
  const toiles = [...p.querySelectorAll("canvas")], vues = new Set(), finPhotos = () => { if (gen === ARRIVEE.gen && !p.hidden) developperArrivee(); };   // puis celles des animaux (vie/photo.js)
  const suite = k => { if (gen !== ARRIVEE.gen || p.hidden || k >= L.length) return finPhotos();   // une photo à la fois : les boutons répondent déjà
    const c = L[k], V = PLANS[c.plan].slice().sort(() => hasard() - .5); c.vue = V.find(v => !vues.has(v)) || V[0]; vues.add(c.vue);   // pas deux fois la même prise de vue
    try { photographier(c, toiles[k]); toiles[k].classList.add("la"); } catch (e) { console.error(e); } setTimeout(suite, 30, k + 1); };
  photosArrivee(); setTimeout(suite, 60, 0); return p;
}
window.__arriveeEssai = L => { if (!S.mode) commencer("essai"); mettrePause(); Object.assign(S, {t: 312, dist: LONG}); return ouvrirArrivee(bilanDe(), {titre: "Un essai", boutons: "", L}); };
