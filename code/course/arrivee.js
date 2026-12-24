/* ============ l'arrivée : ta sortie en trois cases ============
   À « Fin », un seul écran, tout de suite : une phrase, trois moments forts, le temps, la distance, la place, et les boutons. Il remplace le film (Kiki, 24/12 : il le passait à
   chaque fois) et le résumé. Trois cases, jamais plus, et moins s'il ne s'est rien passé ; chacune dit un fait vrai ; ni bulle ni onomatopée (« un peu ringard »). Rien n'est gardé ni envoyé.
     en roulant   arriveeNoter et moment() retiennent ce qui se passe : un dépassement (peloton.js), le col, un tour (jeu.js), la pointe de vitesse. Aucune image.
     à la fin     arriveeMoments choisit les plus marquants, et chaque case est une vraie photo, refaite sur place par photographier : le même endroit, la même heure, ta tenue,
                  ceux que tu as croisés. Une photo est faite d'une traite, puis tout est remis comme avant : la course peut reprendre.
   Pour la voir sans rouler : __arriveeEssai(). */
const ARRIVEE = {photo: false, gen: 0, L: [], fen: [], minutes: [], vite: null, avant: null, pied: null, prochain: 0, rang: 0, habitude: 0};
const PIED = (() => { let k = 0; for (let i = 1; i <= SOMMET; i++) if (PISTE.Y[i] <= PISTE.Y[k]) k = i; return k; })(), COL_VRAI = PISTE.Y[SOMMET] - PISTE.Y[PIED] > 30;   // le bas de la montée ; un circuit plat n'a pas de col

function arriveeDepart() { Object.assign(ARRIVEE, {L: [], fen: [], minutes: [], vite: null, avant: null, pied: null, prochain: 0, rang: 0, habitude: habituelle(), gen: ARRIVEE.gen + 1}); }
function moment(sorte, o) { ARRIVEE.L.push({sorte, t: S.t, s: S.s, v: S.vd || 0, ...o}); }
function arriveeNoter() {   // à chaque image d'une sortie lancée, hors pause
  const A = ARRIVEE, s = S.s, a = A.avant; A.avant = s;
  if (a !== null && s - a < 40) {
    if (a < PIED && s >= PIED) A.pied = S.t;
    if (a < SOMMET && s >= SOMMET && A.pied !== null) { const f = FANTOME.record, dure = S.t - A.pied; A.pied = null; if (COL_VRAI) moment("col", {dure, ecart: f ? dure - tFantome(f, SOMMET) + tFantome(f, PIED) : null}); }
  }
  if (S.t < A.prochain) return; A.prochain = S.t + .5; if (!A.rang) { const p = placeCourse(); if (p) A.rang = p.rang; }
  A.fen.push([S.t, S.dist]); if (A.fen.length > 8) { const [t, d] = A.fen.shift(), v = (S.dist - d) / (S.t - t); if (!A.vite || v > A.vite.v) A.vite = {t: S.t, s, v}; }   // la pointe : tenue quatre secondes
  const m = Math.floor(S.t / 60); if (S.t % 60 > 30 && !A.minutes[m]) A.minutes[m] = {t: S.t, s, v: S.vd || 0};
}

/* ---- choisir les trois moments ---- dit : ce qu'on lit en gros ; detail : en petit ; score : à quel point c'est marquant. Sous 25, une case ne mérite pas sa place, sauf si elle est seule */
const rangDit = n => n === 1 ? "1re" : n + "e", enSecondes = s => dureeCourte(Math.max(1, Math.abs(s)));
function arriveeMoments() {
  const A = ARRIVEE, C = [], ajoute = (score, m, dit, detail, plus) => C.push({...m, dit, detail, score: score + 10 * hasard(), ...plus}), tours = A.L.filter(m => m.sorte === "tour");
  const record = tours.filter(m => m.record).pop(), mieux = tours.reduce((a, m) => !a || m.tl < a.tl ? m : a, null);
  if (record) ajoute(120, record, chrono(record.tl), record.avant ? enSecondes(record.avant - record.tl) + " de mieux que l'ancien record" : "Le premier temps à battre", {plan: "record"});
  else if (tours.length > 1) ajoute(46, mieux, chrono(mieux.tl), `Tour ${mieux.n}, le meilleur des ${tours.length}`, {plan: "seul"});
  for (const b of new Set(A.L.filter(m => m.b).map(m => m.b))) {   // une case au plus par personne : le dernier mot de votre histoire
    const H = A.L.filter(m => m.b === b), m = H[H.length - 1], avant = H[H.length - 2], habitue = b.fiche.rencontre, plus = {plan: b.devant ? "passe" : "double", b};
    if (H.length > 3) ajoute(88, m, "Coude à coude avec " + b.nom, `${H.length} dépassements entre vous`, plus);
    else if (avant) ajoute(82, m, b.devant ? `${b.nom} t'a repris` : "Tu as repris " + b.nom, enSecondes(m.t - avant.t) + (b.devant ? " après ton passage" : " après son passage"), plus);
    else if (b.devant) ajoute(habitue ? 90 : 34 + 12 * (b.allure.nom === "fusée"), m, "Doublé par " + b.nom, `À ${Math.round(m.vb * 3.6)} km/h, toi à ${Math.round(m.v * 3.6)}`, plus);
    else ajoute(habitue ? 78 : 40 + 16 * (b.force > .9), m, "Tu as doublé " + b.nom, `Après ${dureeCourte(m.chasse)} de poursuite`, plus);
  }
  if (AMI.route && AMI.e) { const d = AMI.ecart, m = Math.abs(d); ajoute(110, {sorte: "ami", t: S.t - 1, s: S.s, v: 5}, "Avec " + nomAmi(), m < 15 ? "Côte à côte jusqu'au bout" : metres(m) + (d > 0 ? " m devant toi à la fin" : " m derrière toi à la fin"), {plan: "ami"}); }
  const col = A.L.filter(m => m.sorte === "col").reduce((a, m) => !a || m.dure < a.dure ? m : a, null);
  if (col) ajoute(col.ecart !== null && col.ecart < -1 ? 74 : 46, col, "Le col en " + dureeCourte(col.dure), col.ecart === null || Math.abs(col.ecart) > 45 ? `À ${Math.round((SOMMET - PIED) / col.dure * 3.6)} km/h de moyenne`
    : Math.abs(col.ecart) < 1 ? "Exactement comme ton record" : enSecondes(col.ecart) + (col.ecart < 0 ? " plus vite que ton record" : " de plus que ton record"), {s: SOMMET + 3, v: 5, plan: "col"});
  if (A.vite && A.vite.v > 3) ajoute(clamp(A.vite.v * 3.6 - 10, 5, 55), A.vite, Math.round(A.vite.v * 3.6) + " km/h", "Ta pointe de vitesse", {sorte: "vitesse", plan: "vitesse"});
  const W = (S.wat || []).slice(0, Math.floor(S.t / 60)).map(w => w / 60), w = Math.max(0, ...W), fort = A.minutes[W.indexOf(w)];   // les minutes entières
  const plus = Math.round((w / A.habitude - 1) * 20) * 5; if (fort && plus >= 10) ajoute(clamp(20 + plus, 0, 70), fort, `Une minute à ${Math.round(w)} watts`, `${plus} % au-dessus de ta moyenne`, {sorte: "effort", plan: "seul"});
  const fin = placeCourse(), gain = fin && A.rang ? A.rang - fin.rang : 0;
  if (fin && (fin.rang === 1 || gain > 2)) ajoute(fin.rang === 1 ? 90 : 40 + 6 * gain, {sorte: "place", t: S.t, s: S.s, v: 4}, fin.rang === 1 ? "Première place" : gain + " places gagnées", `Tu étais ${rangDit(A.rang)} au départ`, {plan: "content"});
  C.sort((a, b) => b.score - a.score); const pris = [];   // des moments différents, à des endroits différents
  for (const c of C) if (pris.length < 3 && (c.score > 25 || !pris.length) && !pris.some(p => p.sorte === c.sorte || p.plan === c.plan && c.b || Math.abs(ecart(p.s, c.s)) < 25)) pris.push(c);
  return pris.sort((a, b) => a.t - b.t);
}
/* la phrase du haut : le plus remarquable de ce que les cases ne disent pas ; sinon, où tu en es cette semaine (tes sorties gardées par le menu) */
function arriveeTitre(b) {
  if (S.mode === "essai") return "Fin de l'essai";
  const bat = ARRIVEE.L.filter(m => m.record).pop(), reste = record && b.tours.length ? Math.min(...b.tours) - record : 99; if (bat) return bat.avant ? "Nouveau record !" : "Premier record !";
  if (b.place && b.place.rang === 1) return "En tête !"; if (reste < 15) return `À ${enSecondes(reste)} de ton record`;
  const D0 = lireLS(CLE_SORTIES, null) || {}, lundi = new Date(), jour = isoLocal(Date.now()).slice(0, 10); lundi.setDate(lundi.getDate() - (lundi.getDay() + 6) % 7); if (!D0.v) return "Sortie terminée";
  const J = (D0.jours || []).filter(j => j[0] >= isoLocal(lundi.getTime()).slice(0, 10)), avant = J.reduce((s, j) => s + j[2], 0), dix = Math.floor((avant + b.dist) / 1e4), D = routesBulle(), n = D.findIndex(x => x[4] >= b.dist), k = n < 0 ? D.length : n, deja = D.filter(x => x[0].slice(0, 10) === jour).length;
  if (k > 2) return `Ta plus longue sortie des ${k + 1} dernières`; if (dix > Math.floor(avant / 1e4)) return `Plus de ${dix * 10} km cette semaine`; if (deja) return `${deja + 1}e sortie aujourd'hui`;
  const jours = J.filter(j => j[0] !== jour).length + 1; return jours < 2 ? "Première sortie de la semaine" : `${jours}e jour de vélo cette semaine`;
}

/* ---- les photos ---- la caméra : [devant, à droite, hauteur] de l'appareil, puis du point visé (m, depuis le cycliste), l'angle (°), le penché (rad) */
const PLANS = {
  seul: [[[2.5, -1.5, .42], [.1, 0, 1.02], 44], [[2.3, -.7, 1.15], [0, 0, 1.2], 38], [[.5, -3.2, .8], [.1, 0, .92], 38]],
  vitesse: [[[2.9, -1, .5], [0, .05, .92], 50, .14], [[2.6, -1.3, .4], [0, 0, .95], 48, -.1]],
  col: [[[-3.6, -1.5, 1.5], [6, -.55, 1.7], 58]],
  record: [[[3.3, -.9, .7], [0, -.15, 1.22], 46]],
  content: [[[2.5, -.9, 1], [0, 0, 1.18], 42]],
  passe: [[[4.7, .45, .8], [.6, -.92, 1.03], 41]],
  double: [[[3.7, -.1, .75], [-.4, -.3, 1], 40]],
  ami: [[[4.2, -.3, .95], [.2, -.6, 1.05], 40]],
};
function photographier(c, toile) {
  const A = ARRIVEE, E = COUREUR.e, P = PELOTON.moi, F = FANTOME_C, {s, v, vd, vn} = S, garde = {M: {...M}, VELO: {incl: VELO.incl, tangage: VELO.tangage, danse: VELO.danse, cadence: VELO.cadence}, x: P.x, vx: P.vx, cam: {p: camera.position.clone(), q: camera.quaternion.clone(), fov: camera.fov, aspect: camera.aspect}, auto: E.gestesAuto, vF: F.v};
  const N = Math.min(IMAGE.w, IMAGE.h, 1080), {w, h} = IMAGE, x = c.plan === "double" ? -.72 : 0, ici = q => { const p = pose(c.s + q[0], trajectoire(c.s) + q[1]); return new THREE.Vector3(p.x, p.y + q[2], p.z); };
  let corps = null; A.photo = true;
  try {
    const [de, vers, angle, roulis] = c.vue, o = ici(de); o.y = Math.max(o.y, hauteur(o.x, o.z) + .3); camera.position.copy(o); camera.lookAt(ici(vers)); if (roulis) camera.rotateZ(roulis); camera.fov = angle; camera.aspect = 1; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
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
    traitsMaj(0, 0); if (LAMPE.feux && c.vue[0][0] > 0) LAMPE.feux.visible = false;   // de face, le feu rouge brillerait à travers lui
    IMAGE.taille.value.set(N, N); IMAGE.demi.value.set(N / 2, N / 2); renderer.setViewport(0, 0, N, N); dessiner(); toile.width = toile.height = N; toile.getContext("2d").drawImage(renderer.domElement, 0, renderer.domElement.height - N, N, N, 0, 0, N, N);
  } finally {   // tout comme avant : la course reprend où elle en était
    A.photo = false; Object.assign(S, {s, v, vd, vn}); Object.assign(M, garde.M); Object.assign(VELO, garde.VELO); Object.assign(P, {x: garde.x, vx: garde.vx, ax: 0}); if (corps) corps.cacher(); cacherSecond(F); cacherSecond(AMI); Object.assign(F, {v: garde.vF, avant: null});
    E._rangerBidon(); E.geste = null; E.gestesAuto = garde.auto; COUREUR.vPrec = null; BLOCS.vue = BLOCS.vueCartes = null; IMAGE.taille.value.set(w, h); IMAGE.demi.value.set(w / 2, h / 2); renderer.setViewport(0, 0, w, h);
    const k = garde.cam; camera.position.copy(k.p); camera.quaternion.copy(k.q); camera.fov = k.fov; camera.aspect = k.aspect; camera.updateProjectionMatrix();
  }
}
/* ---- l'écran ---- L : les moments ; b : le bilan ; boutons, discrets : ceux de seance.js */
function ouvrirArrivee(b, {titre, note = "", boutons, discrets = "", L = arriveeMoments()}) {
  const p = $("panneau"), gen = ++ARRIVEE.gen; if (COUREUR.etat !== "pret" || !CHANTIER.pret) L = [];
  const chiffres = [["Temps", fmt(b.t)], ["Distance", b.dist < 1000 ? metres(b.dist) + " m" : kmBulle(b.dist)], ...(b.tours.length > 1 ? [["Tours", b.tours.length]] : []), ...(b.place ? [["Place", `${rangDit(b.place.rang)} sur ${b.place.sur}`]] : [])];
  p.innerHTML = `<div class="arrivee" style="--n:${L.length}"><header><h1>${titre}</h1><div>${discrets}</div></header>
    ${L.length ? `<div class="a-cases">${L.map(c => `<figure><canvas></canvas><figcaption><b>${escM(c.dit)}</b><span>${escM(c.detail)}</span></figcaption></figure>`).join("")}</div>` : ""}
    <footer><dl>${chiffres.map(([a, v]) => `<div><dt>${a}</dt><dd>${v}</dd></div>`).join("")}</dl><p id="aNote">${note}</p><div class="a-choix">${boutons}</div></footer></div>`; p.hidden = false;
  const toiles = [...p.querySelectorAll("canvas")], vues = new Set();
  const suite = k => { if (gen !== ARRIVEE.gen || p.hidden || k >= L.length) return;   // une photo à la fois : les boutons répondent déjà
    const c = L[k], V = PLANS[c.plan].slice().sort(() => hasard() - .5); c.vue = V.find(v => !vues.has(v)) || V[0]; vues.add(c.vue);   // pas deux fois la même prise de vue
    try { photographier(c, toiles[k]); toiles[k].classList.add("la"); } catch (e) { console.error(e); } setTimeout(suite, 30, k + 1); };
  setTimeout(suite, 60, 0); return p;
}
window.__arriveeEssai = L => { if (!S.mode) commencer("essai"); mettrePause(); Object.assign(S, {t: 312, dist: LONG}); return ouvrirArrivee(bilanDe(), {titre: "Un essai", boutons: "", L}); };
