/* ============ le fabricant de vélos : des points de soudure, puis chaque pièce posée sur eux (29/11, Kiki : « on dirait un prototype ») ============ */
// Avant, chaque tube du vélo était placé à la main, et rien ne vérifiait qu'ils se rejoignaient : les haubans s'arrêtaient à 1,5 cm
// derrière le tube de selle et 5 cm sur le côté. Maintenant, une sorte de vélo = quelques mesures (SORTES_VELO) ; planVelo en tire les
// points de soudure nommés (boîtier, haut du tube de selle, douille haut et bas, axes), puis chaque tube part de ces points : un tube
// qui ne touche rien ne peut plus exister sans qu'on le voie (tests/test_velo.py : « rien ne flotte », « rien ne traverse les roues »).
// Ce fichier ne dessine rien (il marche sans navigateur) : velo.js dessine le plan.
//
// Un plan = {points, accroches, elements}. Un élément : {f: sa forme, g: son groupe, col: sa couleur (un nom de COULEURS_VELO de velo.js), …}
//   f "tube"   : pts (deux points ou plus, une courbe douce), r (rayon) ; piece: une pièce (axe, poignée) dont les bouts n'ont pas à toucher ;
//                libre: [début, fin] = un bout volontairement libre (le pied de la béquille) ; n : nombre de facettes
//   f "boite"  : c = [x, y (le bas), z], l = [lx, ly, lz] ; f "selle", "panier", "carter", "gardeBoue", "sonnette" : des pièces dessinées par velo.js
//   g "cadre" (ne bouge pas), "avant" (braque autour du pivot), "pedalier" (tourne autour du boîtier)
// Toutes les mesures sont en mètres, dans le repère du vélo (x vers l'avant, y vers le haut, z vers la droite), avant l'échelle ECH_VELO.
const SORTES_VELO = {
  /* le vélo de ville à cadre ouvert (on l'enjambe par le bas) : deux tubes courbes de la douille vers le boîtier, panier en osier,
     porte-bagage, carter de chaîne fermé, garde-boue, béquille, sonnette, frein à tambour devant et à rétropédalage derrière */
  ville: {
    nom: "Vélo de ville",
    roue: .31, pneu: .034,
    boitier: [-.02, .30], axeAr: [-.52, .31],
    selle: [-.22, .955],          // le dessus de la selle, au milieu (le dresseur s'assoit là : ne pas bouger)
    tige: [-.205, .88],           // le haut de la tige de selle : l'axe du tube de selle va du boîtier vers lui (72°)
    tubeSelle: .44, haubans: .40, // longueur du tube de selle depuis le boîtier ; où les haubans y sont soudés
    pivot: .43,                   // l'axe de braquage (vertical dans le jeu) : le milieu de la douille
    douilleBas: [.465, .69], douille: .19, angle: 70, deport: .045,   // le bas de la douille, sa longueur, l'angle de direction (°), le déport de la fourche
    forme: "ouvert",              // "ouvert" : deux tubes courbes (cadre col de cygne) ; "incline" : le VTT ; "losange" : le vélo de course
    potence: [.39, .99], cintre: [.35, .99, .21], poignees: [.2, .32],  // le cintre : son milieu, puis il revient en arrière jusqu'aux poignées (z de .2 à .32)
    pedale: .135, manivelle: .17, // le milieu d'une pédale, à 13,5 cm du cadre ; la manivelle
    panier: {fond: [.58, .80], l: .30, p: .34, h: .20},   // le fond du panier (le Pokémon s'y pose, à .805), sa longueur, sa largeur, sa hauteur
    porteBagage: .72, carter: true, bequille: true, sonnette: true,
    jante: {haut: .06, creux: .1, larg: .72, batons: 5, rb: .018, moyeu: [.05, .052]},   // la roue : hauteur du pneu, bas de la jante, largeur de la jante (× pneu), les bâtons, le moyeu
    posture: {dos: 14, coudes: 18, ecart: .35, tete: 0}, compagnon: {ou: "panier"}
  },
  /* le VTT (semi-rigide) : cadre incliné (le tube du haut descend vers la selle), gros tube oblique, fourche suspendue à plongeurs dorés,
     pneus à crampons, freins à disque, guidon plat et large, tige de selle télescopique noire, transmission à un plateau ; rien à porter */
  vtt: {
    nom: "VTT",
    roue: .345, pneu: .043, large: .082, largeAv: .097, pont: .8,
    boitier: [-.02, .30], axeAr: [-.55, .345],
    selle: [-.22, .955], tige: [-.213, .905], tubeSelle: .40, haubans: .345,
    pivot: .43, douilleBas: [.457, .78], douille: .14, angle: 67, deport: .05,
    forme: "incline", fourche: "suspendue", guidon: "plat", selleSport: {larg: .14, nez: .026, dos: .05, av: .15, ar: .13, ep: .032},
    ep: {selle: .03, douille: .043, bases: .019, haubans: .016},
    potence: [.455, .918], plat: {x: .43, y: .945, z0: .29, z1: .41},   // le guidon plat : les poignées à x .43, de z .29 à .41 (les mains au milieu, .35)
    pedale: .135, manivelle: .17, pedales: [.115, .022, .105],
    transmission: {plateaux: [[.075, .08]], cassette: [.026, .064, .04, .072], chaine: .06}, freins: "disque",
    jante: {haut: .058, creux: .095, larg: .6, batons: 6, rb: .012, moyeu: [.036, .046], crampons: true, disque: .08},
    posture: {dos: 34, coudes: 50, ecart: .85, tete: 16}, compagnon: {ou: "cote", avance: .6, ecart: -1.1}
  },
  /* le vélo de course : cadre fin en losange au tube du haut presque horizontal, fourche fine à la couleur du cadre, cintre de course à
     guidoline blanche et cocottes, pneus fins à flancs clairs, roues à jantes profondes et trois bâtons (rien ne scintille), selle fine,
     double plateau, freins sur jante, un bidon */
  course: {
    nom: "Vélo de course",
    roue: .335, pneu: .014, large: .058, largeAv: .046, pont: .7,
    boitier: [-.02, .30], axeAr: [-.43, .335],
    selle: [-.22, .955], tige: [-.213, .905], tubeSelle: .552, haubans: .52,
    pivot: .43, douilleBas: [.452, .69], douille: .15, angle: 73, deport: .045,
    forme: "losange", fourche: "fine", guidon: "course", selleSport: {larg: .13, nez: .022, dos: .045, av: .15, ar: .125, ep: .026},
    ep: {selle: .024, douille: .032, bases: .013, haubans: .012},
    potence: [.44, .94], course: {x: .44, y: .94, z: .2},   // le cintre de course : le haut, droit, à .94 ; les cocottes devant (les mains), les drops dessous
    pedale: .135, manivelle: .17, pedales: [.085, .02, .075],
    transmission: {plateaux: [[.105, .072], [.078, .061]], cassette: [.022, .044, .03, .052], chaine: .045}, freins: "jante", bidon: true,
    jante: {haut: .024, creux: .085, larg: 1, batons: 3, rb: .012, plats: true, moyeu: [.026, .042], flanc: "flanc", jante: "carbone", logo: true},
    posture: {dos: 50, coudes: 28, ecart: .15, tete: 30}, compagnon: {ou: "cote", avance: 1.4, ecart: -1.0}
  }
};
const SORTE_VELO_DEFAUT = "ville";

const VV = {
  add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul: (a, k) => [a[0] * k, a[1] * k, a[2] * k],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len: a => Math.hypot(a[0], a[1], a[2]), lerp: (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t],
  unit: a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
};
// une courbe douce qui passe par ces points (Catmull-Rom), n morceaux entre deux points
function courbeVelo(pts, n = 4) {
  if (pts.length < 3) return pts;
  const out = [pts[0]], P = i => pts[Math.max(0, Math.min(pts.length - 1, i))];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = P(i - 1), p1 = P(i), p2 = P(i + 1), p3 = P(i + 2);
    for (let k = 1; k <= n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t;
      out.push([0, 1, 2].map(j => .5 * (2 * p1[j] + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3))); }
  }
  return out;
}

function planVelo(sorte = SORTE_VELO_DEFAUT) {
  if (!SORTES_VELO[sorte]) sorte = SORTE_VELO_DEFAUT;
  const R = SORTES_VELO[sorte], E = [], P = {}, ville = sorte === "ville", ep = Object.assign({selle: .028, douille: .036, bases: .016, haubans: .014}, R.ep);
  const tube = (g, col, r, pts, o = {}) => { E.push(Object.assign({f: "tube", g, col, r, pts: pts.length > 2 && o.doux !== false ? courbeVelo(pts) : pts}, o)); };
  const boite = (g, col, c, l, o = {}) => E.push(Object.assign({f: "boite", g, col, c, l}, o));
  const z3 = (p, z = 0) => [p[0], p[1], z];
  // ---- les points de soudure ----
  const PB = P.boitier = z3(R.boitier), AR = P.axeAr = z3(R.axeAr), roue = R.roue, LARGE = R.large || R.pneu + .03, LAV = R.largeAv || LARGE;   // LARGE : où passent haubans et bases (LAV : la fourche), de chaque côté du pneu
  const u = VV.unit(VV.sub(z3(R.tige), PB));                       // l'axe du tube de selle
  const surSelle = d => VV.add(PB, VV.mul(u, d));                  // un point de l'axe du tube de selle, à d du boîtier
  P.selleHaut = surSelle(R.tubeSelle); P.tige = z3(R.tige);
  const a = R.angle * Math.PI / 180, d = [Math.cos(a), -Math.sin(a), 0];   // l'axe de direction, vers le bas
  const HB = P.douilleBas = z3(R.douilleBas), HT = P.douilleHaut = VV.sub(HB, VV.mul(d, R.douille));
  const surAxe = s => VV.add(HB, VV.mul(d, s));                    // un point de l'axe de direction (s > 0 : sous la douille)
  const avantAxe = [Math.sin(a), Math.cos(a), 0];                  // perpendiculaire à l'axe, vers l'avant (le déport)
  const sAx = (HB[1] + avantAxe[1] * R.deport - roue) / Math.sin(a);   // l'axe avant est à la hauteur d'une roue
  const AV = P.axeAv = VV.add(surAxe(sAx), VV.mul(avantAxe, R.deport));
  P.tete = surAxe(.028);                                           // la tête de fourche, juste sous la douille
  P.pivot = R.pivot;
  // ---- le cadre ----
  tube("cadre", "cadre", .03, [[PB[0], PB[1], -.052], [PB[0], PB[1], .052]], {piece: true, n: 8});   // le boîtier de pédalier
  tube("cadre", "cadre", ep.selle, [PB, P.selleHaut], {n: 6});      // le tube de selle
  tube("cadre", "cadre2", ep.douille, [HB, HT], {n: 8});           // la douille (le vrai tube de direction)
  const fPont = R.pont || .62;
  for (const s of [-1, 1]) {
    if (ville) tube("cadre", "cadre2", ep.bases, [[PB[0] - .02, PB[1], s * .045], [AR[0], AR[1], s * LARGE]]);   // les bases, du boîtier à l'axe arrière
    else { const y = x => PB[1] + (AR[1] - PB[1]) * (PB[0] - x) / (PB[0] - AR[0]);   // VTT, course : elles s'écartent tout de suite derrière le plateau, pour laisser passer le pneu
      tube("cadre", "cadre2", ep.bases, [[PB[0] - .02, PB[1], s * .045], [PB[0] - .13, y(PB[0] - .13), s * (LARGE - .01)], [PB[0] - .2, y(PB[0] - .2), s * LARGE], [AR[0], AR[1], s * LARGE]]); }
    // les haubans : de l'axe arrière, droits au large du pneu et du garde-boue, puis ils se resserrent et se soudent au tube de selle
    const Q = surSelle(R.haubans), A0 = [AR[0], AR[1], s * LARGE], A1 = VV.lerp(A0, [Q[0], Q[1], s * LARGE], fPont);
    tube("cadre", "cadre2", ep.haubans, [A0, A1, VV.lerp(A1, [Q[0], Q[1], s * .03], .55), [Q[0], Q[1], s * .02]]);
  }
  { const Q = surSelle(R.haubans), A1 = VV.lerp([AR[0], AR[1], 0], [Q[0], Q[1], 0], fPont);   // le pont entre les haubans (le garde-boue ou le frein y est fixé)
    tube("cadre", "cadre2", .012, [[A1[0], A1[1], -LARGE], [A1[0], A1[1], LARGE]]); P.pontHaubans = A1; }
  tube("cadre", "gris", .015, [[AR[0], AR[1], -LARGE - .026], [AR[0], AR[1], LARGE + .026]], {piece: true, n: 6});   // l'axe arrière et ses écrous
  let DT0 = null;   // le haut du tube oblique (le bidon s'y pose)
  if (R.forme === "losange") {   // le vélo de course : un tube du haut presque horizontal, un tube oblique droit, fins
    tube("cadre", "cadre", .022, [surSelle(R.tubeSelle - .015), surAxe(-R.douille * .85)], {n: 7});
    DT0 = surAxe(-R.douille * .15); tube("cadre", "cadre", .03, [DT0, PB], {n: 8});
  } else if (R.forme === "incline") {   // le VTT : le tube du haut descend vers la selle, un gros tube oblique à peine courbé
    tube("cadre", "cadre", .03, [surAxe(-R.douille * .82), surSelle(R.tubeSelle - .03)], {n: 8});
    DT0 = surAxe(-R.douille * .18); const m = VV.lerp(DT0, PB, .5);
    tube("cadre", "cadre", .04, [DT0, [m[0], m[1] - .014, 0], PB], {n: 8});
  } else {   // le cadre ouvert : deux tubes courbes, de la douille vers le boîtier et vers le bas du tube de selle
    const H1 = surAxe(-.03), H2 = surAxe(-.13), QB = surSelle(.16);
    tube("cadre", "cadre", .032, [H1, [H1[0] - .1, H1[1] - .16, 0], [.19, .39, 0], [.06, .315, 0], PB]);
    tube("cadre", "cadre", .026, [H2, [H2[0] - .1, H2[1] - .15, 0], [.18, .53, 0], [.04, .465, 0], QB]);
  }
  tube("cadre", "gris", ep.selle + .005, [surSelle(R.tubeSelle - .022), surSelle(R.tubeSelle + .006)], {piece: true, n: 8});   // le collier de selle
  const sx = R.selle[0], sy = R.selle[1];
  if (ville) {
    tube("cadre", "gris", .018, [surSelle(R.tubeSelle - .02), P.tige], {n: 6});   // la tige de selle
    // ---- la selle à ressorts : la coque en cuir, deux rails, deux ressorts derrière, le chariot sous la tige ----
    const S0 = sy - .04;   // S0 : le dessous de la coque
    E.push({f: "selle", g: "cadre", col: "cuir", x0: sx - .14, x1: sx + .14, y0: S0, y1: sy, larg: .19, nez: .055});
    const yR = P.tige[1] - .05, xR = sx - .09;   // le bas des ressorts
    boite("cadre", "gris", [P.tige[0], P.tige[1] - .016, 0], [.05, .032, .044]);   // le chariot qui serre les rails, sur la tige
    tube("cadre", "gris", .011, [[xR, yR, -.06], [xR, yR, .06]], {n: 5});   // la traverse sous les ressorts
    tube("cadre", "gris", .011, [[xR, yR, 0], [P.tige[0] - .012, P.tige[1] - .005, 0]], {n: 5});   // de la traverse au chariot
    for (const s of [-1, 1]) {
      tube("cadre", "gris", .008, [[sx + .12, S0, s * .012], [P.tige[0], P.tige[1] - .004, s * .03], [xR, yR, s * .06]], {n: 4});   // un rail, du nez aux ressorts
      for (let k = 0; k < 4; k++) { const y0 = yR + (S0 - yR) * k / 4, y1 = yR + (S0 - yR) * (k + 1) / 4;   // un ressort : quatre spires de deux tons
        tube("cadre", k % 2 ? "gris" : "ressort", .021, [[xR, y0, s * .06], [xR, y1, s * .06]], {n: 7, piece: k > 0 && k < 3}); }
    }
  } else {
    // ---- la tige de selle (au VTT : télescopique, noire, son plongeur clair) et la selle fine sur ses deux rails ----
    const L = VV.len(VV.sub(P.tige, PB));
    if (sorte === "vtt") { tube("cadre", "noir", .021, [surSelle(R.tubeSelle - .02), surSelle(L - .09)], {n: 7}); tube("cadre", "chrome", .0145, [surSelle(L - .1), P.tige], {n: 6}); }
    else tube("cadre", "carbone", .016, [surSelle(R.tubeSelle - .02), P.tige], {n: 6});
    const SS = R.selleSport, x0 = sx - SS.ar, x1 = sx + SS.av, y0 = sy - SS.ep;
    E.push({f: "selle", g: "cadre", col: "noir", x0, x1, y0, y1: sy, larg: SS.larg, nez: SS.nez, dos: SS.dos, fine: true});
    boite("cadre", "gris", [P.tige[0], P.tige[1] - .01, 0], [.04, .025, .055]);   // le chariot sur la tige, qui serre les rails
    for (const s of [-1, 1]) tube("cadre", "gris", .006, [[x1 - .05, y0, s * .012], [P.tige[0], P.tige[1] + .008, s * .022], [x0 + .04, y0, s * .03]], {n: 4});
  }
  // ---- le porte-bagage : deux rails et deux lattes au-dessus de la roue arrière, une traverse contre le tube de selle, deux jambes en V jusqu'à l'axe ----
  if (R.porteBagage) {
    const y = R.porteBagage, t = (y - PB[1]) / u[1], xS = PB[0] + u[0] * t - .026, xF = -.8, zr = .07;   // xS : contre le tube de selle
    tube("cadre", "gris", .012, [[xS, y, -zr], [xS, y, zr]], {n: 5}); tube("cadre", "gris", .012, [[xF, y, -zr], [xF, y, zr]], {n: 5});
    for (const z of [-zr, -.024, .024, zr]) tube("cadre", "gris", .011, [[xF, y, z], [xS, y, z]], {n: 5});
    for (const s of [-1, 1]) for (const x of [xF + .06, xF + .24]) tube("cadre", "gris", .01, [[x, y, s * zr], [AR[0], AR[1], s * .085]], {n: 5});
    boite("cadre", "feu", [xF - .005, y - .062, 0], [.035, .055, .075], {mat: 4});   // le feu arrière (il brille toujours)
    P.porteBagage = [xF, y, xS];
  }
  if (ville) {
    // ---- les garde-boue, le catadioptre ----
    E.push({f: "gardeBoue", g: "cadre", col: "cadre", c: AR, r: roue + .04, d0: 20, d1: 168, n: 10, l: R.pneu + .009});
    boite("cadre", "feu", [AR[0] - Math.cos(.38) * (roue + .045) - .006, AR[1] + Math.sin(.38) * (roue + .045) - .01, 0], [.014, .05, .04], {mat: 4});
  }
  // ---- le carter de chaîne : il cache le plateau, la chaîne et le pignon, côté droit ----
  if (R.carter) E.push({f: "carter", g: "cadre", col: "blanc", a: PB, ra: .125, b: AR, rb: .062, z0: .05, z1: .082});
  if (ville) {
    // ---- le frein arrière à rétropédalage : un bras plat de l'axe à la base gauche ----
    { const x = AR[0] + .13, t = (PB[0] - .02 - x) / (PB[0] - .02 - AR[0]), y = PB[1] + (AR[1] - PB[1]) * t, z = -(.045 + (LARGE - .045) * t);
      tube("cadre", "noir", .01, [[AR[0], AR[1] - .006, -.078], [x, y - .008, z - .012]], {n: 4}); }
  }
  // ---- la béquille, repliée le long de la base gauche ----
  if (R.bequille) { const x = PB[0] - .1, t = (PB[0] - .02 - x) / (PB[0] - .02 - AR[0]), y = PB[1] + (AR[1] - PB[1]) * t, z = -(.045 + (LARGE - .045) * t);
    boite("cadre", "gris", [x, y - .028, z], [.05, .04, .03]);
    tube("cadre", "gris", .012, [[x, y - .018, z - .016], [x - .14, y - .05, z - .03], [x - .3, y - .07, z - .036]], {n: 5, libre: [false, true]}); }
  // ---- la transmission à nu (VTT, course) : le pignon et ses couronnes, la chaîne, le dérailleur ----
  if (R.transmission) {
    const T = R.transmission, [c0, c1, z0, z1] = T.cassette, zc = T.chaine, [rp, zp] = T.plateaux[0];
    E.push({f: "cassette", g: "cadre", col: "chrome", c: AR, r0: c0, r1: c1, z0, z1, n: 5});
    const D = [AR[0] + .025, AR[1] - .118, zc];   // le galet du bas du dérailleur
    boite("cadre", "noir", [D[0], D[1] - .012, zc], [.03, .1, .014]);   // la chape du dérailleur
    tube("cadre", "noir", .009, [[AR[0] + .006, AR[1], LARGE + .02], [AR[0] + .02, AR[1] - .035, zc + .012], [D[0] - .004, D[1] + .08, zc]], {n: 5});   // la patte, de l'axe au dérailleur
    tube("cadre", "chaine", .0055, [[PB[0], PB[1] + rp, zp], [AR[0], AR[1] + c1 * .82, zc]], {n: 4});   // la chaîne, dessus et dessous
    tube("cadre", "chaine", .0055, [[PB[0], PB[1] - rp, zp], [D[0], D[1] - .004, zc]], {n: 4});
  }
  // ---- l'avant : fourche, tête de fourche, pivot et potence, cintre et poignées, freins, panier ----
  const FC = P.tete;
  if (R.fourche === "suspendue") {
    // la fourche suspendue : un té de fourche, deux plongeurs dorés qui rentrent dans deux fourreaux noirs, l'arceau devant le pneu
    const off = s => VV.add(surAxe(s), VV.mul(avantAxe, R.deport));   // un point de l'axe des jambes (décalé du déport)
    const Tc = VV.add(FC, VV.mul(avantAxe, R.deport / 2));
    tube("avant", "noir", .032, [[Tc[0], Tc[1], -LAV - .024], [Tc[0], Tc[1], LAV + .024]], {piece: true, n: 8});   // le té
    const sF = sAx + .002, sP = .028 + .085;   // le bas des fourreaux (l'axe), le bas des plongeurs
    for (const s of [-1, 1]) {
      tube("avant", "or", .018, [[off(.028)[0], off(.028)[1], s * LAV], [off(sP)[0], off(sP)[1], s * LAV]], {n: 7, doux: false});
      tube("avant", "noir", .026, [[off(sP - .035)[0], off(sP - .035)[1], s * LAV], [off(sF - .03)[0], off(sF - .03)[1], s * LAV], [AV[0], AV[1], s * LAV]], {n: 8, doux: false});
      tube("avant", "gris", .03, [[off(sP - .045)[0], off(sP - .045)[1], s * LAV], [off(sP - .025)[0], off(sP - .025)[1], s * LAV]], {piece: true, n: 8});   // le joint
    }
    { const A = off(sP + .005), Av = VV.add(A, VV.mul(avantAxe, .045));   // l'arceau : il relie les fourreaux devant le pneu
      tube("avant", "noir", .016, [[A[0], A[1], -LAV], [Av[0], Av[1] + .01, -LAV * .6], [Av[0] + .008, Av[1] + .02, 0], [Av[0], Av[1] + .01, LAV * .6], [A[0], A[1], LAV]], {n: 6}); }
    tube("avant", "gris", .014, [[AV[0], AV[1], -LAV - .022], [AV[0], AV[1], LAV + .022]], {piece: true, n: 6});   // l'axe traversant
  } else if (R.fourche === "fine") {
    // la fourche du vélo de course : deux lames fines à la couleur du cadre, droites dans l'axe puis cintrées vers l'axe de roue
    tube("avant", "cadre", .019, [[FC[0], FC[1], -LAV - .012], [FC[0], FC[1], LAV + .012]], {piece: true, n: 6});   // la tête de fourche
    for (const s of [-1, 1]) { const bas = surAxe(sAx - .1);
      tube("avant", "cadre", .014, [[FC[0], FC[1], s * LAV], [surAxe(.16)[0], surAxe(.16)[1], s * LAV], [bas[0] + .012, bas[1], s * LAV], [AV[0], AV[1], s * LAV]], {n: 6}); }
    tube("avant", "gris", .012, [[AV[0], AV[1], -LAV - .016], [AV[0], AV[1], LAV + .016]], {piece: true, n: 6});
  } else {
    tube("avant", "gris", .022, [[FC[0], FC[1], -LARGE - .016], [FC[0], FC[1], LARGE + .016]], {piece: true, n: 6});   // la tête de fourche
    for (const s of [-1, 1]) { const bas = surAxe(sAx - .1);   // un fourreau : droit dans l'axe, puis il s'avance vers l'axe de roue
      tube("avant", "gris", .016, [[FC[0], FC[1], s * LARGE], [surAxe(.2)[0], surAxe(.2)[1], s * LARGE], [bas[0] + .012, bas[1], s * LARGE], [AV[0], AV[1], s * LARGE]], {n: 6}); }
    tube("avant", "gris", .014, [[AV[0], AV[1], -.09], [AV[0], AV[1], .09]], {piece: true, n: 6});   // l'axe avant et ses écrous
    tube("avant", "noir", .045, [[AV[0], AV[1], .04], [AV[0], AV[1], .072]], {piece: true, n: 10});   // le tambour du frein avant
  }
  const PIV = surAxe(-R.douille - .035);   // le haut du pivot, au-dessus de la douille
  tube("avant", "gris", .021, [FC, PIV], {n: 6});   // le pivot de fourche (on le voit au-dessus et au-dessous de la douille)
  for (const p of [HB, HT]) tube("cadre", "gris", ville ? .041 : ep.douille + .005, [VV.add(p, VV.mul(d, p === HB ? .012 : -.012)), p], {piece: true, n: 8});   // les cuvettes du jeu de direction
  const CP = [R.potence[0], R.potence[1], 0];
  if (ville) {
    tube("avant", "gris", .019, [PIV, [PIV[0], PIV[1] + .03, 0], CP], {n: 6});   // la potence
    const [gx, gy, gz] = R.cintre, [p0, p1] = R.poignees;
    tube("avant", "gris", .017, [[gx, gy, -gz], [gx + .015, gy, -gz + .05], [CP[0] - .006, gy, -.08], CP, [CP[0] - .006, gy, .08], [gx + .015, gy, gz - .05], [gx, gy, gz]], {n: 6});   // le cintre, qui revient vers toi
    for (const s of [-1, 1]) tube("avant", "poignee", .026, [[gx, gy, s * p0], [gx, gy, s * p1]], {piece: true, n: 7});   // les poignées
    P.poignees = [gx, gy, (p0 + p1) / 2];
    // le levier du frein avant (à droite), son câble le long du fourreau droit jusqu'au tambour
    boite("avant", "noir", [gx + .012, gy - .022, p0 - .022], [.032, .04, .024]);
    boite("avant", "gris", [gx + .045, gy - .03, (p0 + p1) / 2 - .005], [.03, .014, .1]);
    { const f = surAxe(.12);
      tube("avant", "cable", .0065, [[gx + .02, gy - .022, p0 - .022], [gx + .06, gy - .1, .15], [HT[0] + .07, HT[1] - .05, .1], [f[0] + .03, f[1], LARGE + .022], [AV[0] - .02, AV[1] + .12, LARGE + .022], [AV[0], AV[1] + .04, .062]], {n: 4}); }
    // la sonnette, à gauche
    if (R.sonnette) { E.push({f: "sonnette", g: "avant", col: "chrome", c: [gx + .012, gy + .017, -.155], r: .026});
      boite("avant", "gris", [gx + .012, gy - .006, -.155], [.024, .03, .02]); }
    // le panier en osier : son fond, ses côtés tressés, un rebord roulé ; deux tiges vers l'axe avant, une patte vers la potence
    const PA = R.panier, [bx, by] = PA.fond;
    E.push({f: "panier", g: "avant", col: "osier", c: [bx, by, 0], l: PA.l, p: PA.p, h: PA.h, ev: .018});
    for (const s of [-1, 1]) tube("avant", "gris", .009, [[bx + PA.l / 2 - .03, by, s * .12], [AV[0], AV[1], s * .088]], {n: 5});
    tube("avant", "gris", .012, [[CP[0] - .004, by + .12, 0], [bx - PA.l / 2 + .01, by + .12, 0]], {n: 5});
    // le phare (allumé la nuit) : sous l'avant du panier
    boite("avant", "noir", [bx + PA.l / 2 - .06, by - .035, 0], [.05, .035, .05]);
    boite("avant", "noir", [bx + PA.l / 2 - .03, by - .088, 0], [.06, .058, .068], {haut: "noir2"});
    boite("avant", "lumiere", [bx + PA.l / 2 + .004, by - .08, 0], [.01, .044, .054], {mat: 7});
    P.phare = [bx + PA.l / 2 + .02, by - .055];
    // le garde-boue avant, sa patte sous la tête de fourche, sa bavette
    E.push({f: "gardeBoue", g: "avant", col: "cadre", c: AV, r: roue + .04, d0: 32, d1: 152, n: 8, l: R.pneu + .009});
    { const cx = FC[0], ca = (AV[0] - cx) / (roue + .04), yb = AV[1] + Math.sqrt(Math.max(0, 1 - ca * ca)) * (roue + .04);
      boite("avant", "gris", [cx, yb - .005, 0], [.03, FC[1] - yb - .01, .032]);
      const ab = 152 * Math.PI / 180; boite("avant", "noir", [AV[0] - Math.cos(ab) * (roue + .04) - .004, AV[1] + Math.sin(ab) * (roue + .04) - .07, 0], [.012, .07, .07]); }
  } else {
    // la potence : une entretoise sur le pivot, puis droit vers l'avant jusqu'au collier du guidon
    tube("avant", "noir", .025, [surAxe(-R.douille - .006), surAxe(-R.douille - .022)], {piece: true, n: 8});   // l'entretoise
    tube("avant", "noir", .02, [PIV, CP], {n: 6});
    tube("avant", "noir", .024, [[CP[0], CP[1], -.03], [CP[0], CP[1], .03]], {piece: true, n: 8});   // le collier du guidon
    if (R.guidon === "plat") {
      // le guidon plat et large, qui remonte un peu de chaque côté ; les poignées, les leviers des freins, la commande de vitesses, une petite lampe
      const G = R.plat, half = s => [[G.x, G.y, s * G.z1], [G.x + .003, G.y, s * G.z0], [G.x + .008, G.y - .006, s * .16], [CP[0] - .006, CP[1] + .004, s * .07]];
      tube("avant", "noir", .015, [...half(-1), CP, ...half(1).reverse()], {n: 6});
      for (const s of [-1, 1]) {
        tube("avant", "grip", .021, [[G.x, G.y, s * G.z0], [G.x, G.y, s * G.z1]], {piece: true, n: 8});
        tube("avant", "gris", .023, [[G.x, G.y, s * (G.z0 - .006)], [G.x, G.y, s * (G.z0 + .004)]], {piece: true, n: 8});   // la bague de serrage
        boite("avant", "noir", [G.x + .006, G.y - .02, s * (G.z0 - .022)], [.03, .036, .026]);   // le maître-cylindre du frein
        tube("avant", "gris", .006, [[G.x + .018, G.y - .004, s * (G.z0 - .022)], [G.x + .045, G.y - .012, s * (G.z0 + .02)], [G.x + .05, G.y - .016, s * (G.z0 + .07)]], {n: 4, libre: [false, true]});   // le levier
      }
      boite("avant", "noir", [G.x - .01, G.y - .045, G.z0 - .05], [.035, .025, .04]);   // la commande de vitesses, sous la poignée droite
      P.poignees = [G.x, G.y, (G.z0 + G.z1) / 2];
      boite("avant", "noir", [CP[0] + .02, CP[1] - .012, -.075], [.042, .034, .036], {haut: "noir2"});   // la lampe, sur le guidon à gauche
      boite("avant", "lumiere", [CP[0] + .043, CP[1] - .006, -.075], [.006, .022, .026], {mat: 7});
      P.phare = [CP[0] + .05, CP[1] + .005];
      // la durite du frein avant : du levier gauche, devant la douille, le long du fourreau gauche jusqu'à l'étrier ; la droite entre dans le cadre
      const ca = [AV[0] - .053, AV[1] + .033, -.068], fo = s => VV.add(VV.add(surAxe(s), VV.mul(avantAxe, R.deport + .032)), [0, 0, -LAV - .012]);
      boite("avant", "noir", ca, [.055, .04, .028]);   // l'étrier du frein avant, derrière la jambe gauche
      tube("avant", "cable", .006, [[G.x + .006, G.y - .01, -(G.z0 - .022)], [G.x + .04, G.y - .08, -.18], [HT[0] + .08, HT[1] - .02, -.08], fo(.12), fo(sAx - .14), [ca[0] + .01, ca[1] + .03, ca[2]]], {n: 4});
      tube("avant", "cable", .006, [[G.x + .006, G.y - .01, G.z0 - .022], [G.x + .03, G.y - .09, .16], [HT[0] + .03, HT[1] - .045, .03]], {n: 4});
    } else {
      // le cintre de course : le haut droit, puis il part en avant, plonge et revient en arrière (les drops) ; guidoline blanche, cocottes noires
      const C = R.course, half = s => [[C.x - .01, C.y - .125, s * (C.z + .01)], [C.x + .03, C.y - .125, s * (C.z + .01)], [C.x + .075, C.y - .11, s * (C.z + .01)],
        [C.x + .088, C.y - .06, s * (C.z + .008)], [C.x + .08, C.y - .02, s * (C.z + .006)], [C.x + .05, C.y, s * (C.z + .003)], [C.x, C.y, s * C.z], [C.x - .002, C.y, s * .07]];
      tube("avant", "blanc", .0145, [...half(-1), CP, ...half(1).reverse()], {n: 7, libre: [true, true]});
      for (const s of [-1, 1]) {
        boite("avant", "noir", [C.x + .07, C.y - .035, s * (C.z + .006)], [.05, .045, .03], {haut: "noir2"});   // la cocotte (là où sont les mains)
        tube("avant", "noir", .006, [[C.x + .09, C.y - .02, s * (C.z + .006)], [C.x + .105, C.y - .07, s * (C.z + .006)], [C.x + .1, C.y - .12, s * (C.z + .008)]], {n: 4, libre: [false, true]});   // le levier
      }
      P.poignees = [C.x + .07, C.y - .015, C.z + .005];
      boite("avant", "noir", [CP[0] + .03, CP[1] - .045, 0], [.034, .028, .03], {haut: "noir2"});   // la petite lampe, sous la potence
      boite("avant", "lumiere", [CP[0] + .048, CP[1] - .04, 0], [.005, .018, .022], {mat: 7});
      P.phare = [CP[0] + .055, CP[1] - .03];
      // le frein avant sur jante : son corps sous la tête de fourche, ses deux bras de chaque côté du pneu
      const B = VV.add(FC, VV.mul(avantAxe, .03));
      boite("avant", "gris", [B[0], B[1] - .022, 0], [.022, .03, .05]);
      for (const s of [-1, 1]) tube("avant", "gris", .006, [[B[0], B[1] - .012, s * .022], [B[0] + .015, B[1] - .03, s * (R.pneu + .012)], [B[0] + .03, B[1] - .052, s * (R.pneu + .012)]], {n: 4, libre: [false, true]});
    }
  }
  if (R.freins === "disque") {   // l'étrier du frein arrière, entre la base et le hauban gauches
    boite("cadre", "noir", [AR[0] + .062, AR[1] + .01, -.068], [.055, .036, .028]);
  } else if (R.freins === "jante") {   // le frein arrière sur jante, sur le pont des haubans
    const B = P.pontHaubans, w = VV.unit(VV.sub(AR, B));
    boite("cadre", "gris", [B[0] + w[0] * .01, B[1] + w[1] * .01 - .018, 0], [.022, .03, .05]);
    for (const s of [-1, 1]) tube("cadre", "gris", .006, [[B[0] + w[0] * .012, B[1] + w[1] * .012 - .008, s * .022], [B[0] + w[0] * .03, B[1] + w[1] * .03, s * (R.pneu + .012)], [B[0] + w[0] * .05, B[1] + w[1] * .05, s * (R.pneu + .012)]], {n: 4, libre: [false, true]});
  }
  // ---- le bidon, sur le tube oblique (vélo de course) ----
  if (R.bidon && DT0) {
    const w = VV.unit(VV.sub(PB, DT0)), n = [-w[1], w[0], 0], dessus = n[1] > 0 ? n : VV.mul(n, -1), q = t => VV.add(VV.lerp(DT0, PB, t), VV.mul(dessus, .071));
    tube("cadre", "gris", .006, [VV.add(VV.lerp(DT0, PB, .36), VV.mul(dessus, .03)), q(.36)], {piece: true, n: 4});   // le porte-bidon
    tube("cadre", "gris", .006, [VV.add(VV.lerp(DT0, PB, .66), VV.mul(dessus, .03)), q(.66)], {piece: true, n: 4});
    tube("cadre", "bidon", .034, [q(.3), q(.7)], {piece: true, n: 9});
    tube("cadre", "bleu", .0345, [q(.47), q(.55)], {piece: true, n: 9});   // sa bande bleue
    tube("cadre", "noir", .016, [q(.3), VV.add(q(.3), VV.mul(w, -.032))], {piece: true, n: 7});   // le bouchon
  }
  // ---- le pédalier (il tourne autour du boîtier) : l'axe, les plateaux, deux manivelles opposées, deux pédales ----
  tube("pedalier", "gris", .014, [[PB[0], PB[1], -.105], [PB[0], PB[1], .105]], {piece: true, n: 6});
  if (R.transmission) for (const [rp, zp] of R.transmission.plateaux) E.push({f: "plateau", g: "pedalier", col: sorte === "vtt" ? "noir2" : "chrome", c: [PB[0], PB[1], zp], r: rp, e: .0035});
  const PD = R.pedales || [.1, .03, .09];
  for (const s of [-1, 1]) { tube("pedalier", ville ? "gris" : "noir", .015, [[PB[0], PB[1], s * .1], [PB[0], PB[1] - s * R.manivelle, s * .1]], {n: 5});
    boite("pedalier", "noir", [PB[0], PB[1] - s * R.manivelle - PD[1] / 2, s * R.pedale], PD, {haut: ville ? "noir2" : "gris"}); }
  // ce que le dresseur lit (cycliste.js, contenu/montures/dresseur.js) : selle, pédalier, manivelle, pédales et pivot sont les mêmes sur les
  // trois vélos (le même dresseur, les mêmes jambes) ; les poignées et la posture changent ; le Pokémon : dans le panier, ou il court à côté
  const pos = Object.assign({}, R.posture, {mains: +(P.poignees[1] - sy).toFixed(3)});
  const accroches = {sorte, selle: [sx, sy], pedalier: [PB[0], PB[1]], manivelle: R.manivelle, pedale: R.pedale, pivot: R.pivot,
    poignees: [P.poignees[0] - R.pivot, P.poignees[1], P.poignees[2]], panier: R.panier ? [R.panier.fond[0] - R.pivot, R.panier.fond[1] + .005] : null,
    roue, axeAr: [AR[0], AR[1]], axeAv: [AV[0], AV[1]], posture: pos, compagnon: R.compagnon};
  return {sorte, R, points: P, accroches, elements: E};
}

/* ---- les contrôles (tests/test_velo.py, et window.__veloControle() dans le jeu) ---- */
function veloVolume(e) {   // la boîte qui contient une pièce, pour savoir si un tube la touche : [min, max]
  if (e.f === "boite") return [[e.c[0] - e.l[0] / 2, e.c[1], e.c[2] - e.l[2] / 2], [e.c[0] + e.l[0] / 2, e.c[1] + e.l[1], e.c[2] + e.l[2] / 2]];
  if (e.f === "selle") return [[e.x0, e.y0, -e.larg / 2], [e.x1, e.y1, e.larg / 2]];
  if (e.f === "panier") return [[e.c[0] - e.l / 2, e.c[1], -e.p / 2], [e.c[0] + e.l / 2, e.c[1] + e.h, e.p / 2]];
  if (e.f === "plateau") return [[e.c[0] - e.r, e.c[1] - e.r, e.c[2] - e.e], [e.c[0] + e.r, e.c[1] + e.r, e.c[2] + e.e]];
  if (e.f === "cassette") return [[e.c[0] - e.r1, e.c[1] - e.r1, e.z0], [e.c[0] + e.r1, e.c[1] + e.r1, e.z1]];
  return null;
}
function veloDistSeg(p, a, b) { const ab = VV.sub(b, a), t = Math.max(0, Math.min(1, VV.dot(VV.sub(p, a), ab) / (VV.dot(ab, ab) || 1))); return VV.len(VV.sub(p, VV.add(a, VV.mul(ab, t)))); }
function veloDistTube(p, e) { let m = 1e9; for (let i = 0; i < e.pts.length - 1; i++) m = Math.min(m, veloDistSeg(p, e.pts[i], e.pts[i + 1])); return m; }
function veloDistBoite(p, [lo, hi]) { return Math.hypot(...[0, 1, 2].map(j => Math.max(lo[j] - p[j], 0, p[j] - hi[j]))); }
/* chaque bout de tube touche un autre tube (son centre dans l'autre, à 4 mm près) ou une pièce ; rien ne traverse une roue */
function controlerVelo(plan, tol = .004) {
  const E = plan.elements, tubes = E.filter(e => e.f === "tube"), pieces = E.map(veloVolume).filter(Boolean), dit = [];
  tubes.forEach((e, i) => {
    if (e.piece) return;
    [e.pts[0], e.pts[e.pts.length - 1]].forEach((p, k) => {
      if (e.libre && e.libre[k]) return;
      const t = tubes.some((o, j) => j !== i && veloDistTube(p, o) <= o.r + tol), b = pieces.some(v => veloDistBoite(p, v) <= tol);
      if (!t && !b) dit.push(`un tube ${e.col} (${e.g}) ne touche rien au bout ${k ? "de fin" : "de départ"} [${p.map(v => v.toFixed(3)).join(", ")}]`);
    });
  });
  // les roues : un tube (hors axes et moyeux) ne passe jamais dans le pneu ni la jante, ni dans un garde-boue
  const R = plan.R, roues = [plan.points.axeAr, plan.points.axeAv], gb = E.filter(e => e.f === "gardeBoue");
  const dedans = (p, r) => {
    for (const w of roues) { const q = Math.hypot(p[0] - w[0], p[1] - w[1]); if (q > R.roue - .105 - r && q < R.roue + r && Math.abs(p[2]) < R.pneu + r - .001) return "une roue"; }
    for (const g of gb) { const dx = p[0] - g.c[0], dy = p[1] - g.c[1], q = Math.hypot(dx, dy), a = Math.atan2(dy, -dx) * 180 / Math.PI;
      if (Math.abs(q - g.r) < r + .003 && a >= g.d0 - 2 && a <= g.d1 + 2 && Math.abs(p[2]) < g.l + r - .001) return "un garde-boue"; }
    return null; };
  for (const e of tubes) { if (e.piece) continue;
    let vu = null;
    for (let i = 0; i < e.pts.length - 1 && !vu; i++) for (let k = 0; k <= 6 && !vu; k++) { const p = VV.lerp(e.pts[i], e.pts[i + 1], k / 6), q = dedans(p, e.r);
      if (q) vu = `un tube ${e.col} (${e.g}) traverse ${q} en [${p.map(v => v.toFixed(3)).join(", ")}]`; }
    if (vu) dit.push(vu); }
  return dit;
}
