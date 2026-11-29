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
    roue: .31, pneu: .034,
    boitier: [-.02, .30], axeAr: [-.52, .31],
    selle: [-.22, .955],          // le dessus de la selle, au milieu (le dresseur s'assoit là : ne pas bouger)
    tige: [-.205, .88],           // le haut de la tige de selle : l'axe du tube de selle va du boîtier vers lui (72°)
    tubeSelle: .44, haubans: .40, // longueur du tube de selle depuis le boîtier ; où les haubans y sont soudés
    pivot: .43,                   // l'axe de braquage (vertical dans le jeu) : le milieu de la douille
    douilleBas: [.465, .69], douille: .19, angle: 70, deport: .045,   // le bas de la douille, sa longueur, l'angle de direction (°), le déport de la fourche
    forme: "ouvert",              // "ouvert" : deux tubes courbes (cadre col de cygne) ; "losange" : un tube horizontal (pour plus tard)
    potence: [.39, .99], cintre: [.35, .99, .21], poignees: [.2, .32],  // le cintre : son milieu, puis il revient en arrière jusqu'aux poignées (z de .2 à .32)
    pedale: .135, manivelle: .17, // le milieu d'une pédale, à 13,5 cm du cadre ; la manivelle
    panier: {fond: [.58, .80], l: .30, p: .34, h: .20},   // le fond du panier (le Pokémon s'y pose, à .805), sa longueur, sa largeur, sa hauteur
    porteBagage: .72, carter: true, bequille: true, sonnette: true
  }
};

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

function planVelo(sorte = "ville") {
  const R = SORTES_VELO[sorte], E = [], P = {};
  const tube = (g, col, r, pts, o = {}) => { E.push(Object.assign({f: "tube", g, col, r, pts: pts.length > 2 && o.doux !== false ? courbeVelo(pts) : pts}, o)); };
  const boite = (g, col, c, l, o = {}) => E.push(Object.assign({f: "boite", g, col, c, l}, o));
  const z3 = (p, z = 0) => [p[0], p[1], z];
  // ---- les points de soudure ----
  const PB = P.boitier = z3(R.boitier), AR = P.axeAr = z3(R.axeAr), roue = R.roue, LARGE = R.pneu + .03;   // LARGE : où passent fourche et haubans, de chaque côté du pneu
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
  tube("cadre", "cadre", .028, [PB, P.selleHaut], {n: 6});         // le tube de selle
  tube("cadre", "cadre2", .036, [HB, HT], {n: 8});                 // la douille (le vrai tube de direction)
  for (const s of [-1, 1]) {
    tube("cadre", "cadre2", .016, [[PB[0] - .02, PB[1], s * .045], [AR[0], AR[1], s * LARGE]]);   // les bases, du boîtier à l'axe arrière
    // les haubans : de l'axe arrière, droits au large du pneu et du garde-boue, puis ils se resserrent et se soudent au tube de selle
    const Q = surSelle(R.haubans), A0 = [AR[0], AR[1], s * LARGE], A1 = VV.lerp(A0, [Q[0], Q[1], s * LARGE], .62);
    tube("cadre", "cadre2", .014, [A0, A1, VV.lerp(A1, [Q[0], Q[1], s * .03], .55), [Q[0], Q[1], s * .02]]);
  }
  { const Q = surSelle(R.haubans), A1 = VV.lerp([AR[0], AR[1], 0], [Q[0], Q[1], 0], .62);   // le pont entre les haubans (le garde-boue y est fixé)
    tube("cadre", "cadre2", .012, [[A1[0], A1[1], -LARGE], [A1[0], A1[1], LARGE]]); P.pontHaubans = A1; }
  tube("cadre", "gris", .015, [[AR[0], AR[1], -.09], [AR[0], AR[1], .09]], {piece: true, n: 6});   // l'axe arrière et ses écrous
  if (R.forme === "losange") {   // (pour plus tard : le vélo de course, le VTT)
    tube("cadre", "cadre", .026, [P.selleHaut, surAxe(-R.douille * .85)]);
    tube("cadre", "cadre", .032, [surAxe(-R.douille * .15), PB]);
  } else {   // le cadre ouvert : deux tubes courbes, de la douille vers le boîtier et vers le bas du tube de selle
    const H1 = surAxe(-.03), H2 = surAxe(-.13), QB = surSelle(.16);
    tube("cadre", "cadre", .032, [H1, [H1[0] - .1, H1[1] - .16, 0], [.19, .39, 0], [.06, .315, 0], PB]);
    tube("cadre", "cadre", .026, [H2, [H2[0] - .1, H2[1] - .15, 0], [.18, .53, 0], [.04, .465, 0], QB]);
  }
  tube("cadre", "gris", .033, [surSelle(R.tubeSelle - .022), surSelle(R.tubeSelle + .006)], {piece: true, n: 8});   // le collier de selle
  tube("cadre", "gris", .018, [surSelle(R.tubeSelle - .02), P.tige], {n: 6});   // la tige de selle
  // ---- la selle à ressorts : la coque en cuir, deux rails, deux ressorts derrière, le chariot sous la tige ----
  const sx = R.selle[0], sy = R.selle[1], S0 = sy - .04;   // S0 : le dessous de la coque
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
  // ---- le porte-bagage : deux rails et deux lattes au-dessus de la roue arrière, une traverse contre le tube de selle, deux jambes en V jusqu'à l'axe ----
  if (R.porteBagage) {
    const y = R.porteBagage, t = (y - PB[1]) / u[1], xS = PB[0] + u[0] * t - .026, xF = -.8, zr = .07;   // xS : contre le tube de selle
    tube("cadre", "gris", .012, [[xS, y, -zr], [xS, y, zr]], {n: 5}); tube("cadre", "gris", .012, [[xF, y, -zr], [xF, y, zr]], {n: 5});
    for (const z of [-zr, -.024, .024, zr]) tube("cadre", "gris", .011, [[xF, y, z], [xS, y, z]], {n: 5});
    for (const s of [-1, 1]) for (const x of [xF + .06, xF + .24]) tube("cadre", "gris", .01, [[x, y, s * zr], [AR[0], AR[1], s * .085]], {n: 5});
    boite("cadre", "feu", [xF - .005, y - .062, 0], [.035, .055, .075], {mat: 4});   // le feu arrière (il brille toujours)
    P.porteBagage = [xF, y, xS];
  }
  // ---- les garde-boue, le catadioptre ----
  E.push({f: "gardeBoue", g: "cadre", col: "cadre", c: AR, r: roue + .04, d0: 20, d1: 168, n: 10, l: R.pneu + .009});
  boite("cadre", "feu", [AR[0] - Math.cos(.38) * (roue + .045) - .006, AR[1] + Math.sin(.38) * (roue + .045) - .01, 0], [.014, .05, .04], {mat: 4});
  // ---- le carter de chaîne : il cache le plateau, la chaîne et le pignon, côté droit ----
  if (R.carter) E.push({f: "carter", g: "cadre", col: "blanc", a: PB, ra: .125, b: AR, rb: .062, z0: .05, z1: .082});
  // ---- le frein arrière à rétropédalage : un bras plat de l'axe à la base gauche ----
  { const x = AR[0] + .13, t = (PB[0] - .02 - x) / (PB[0] - .02 - AR[0]), y = PB[1] + (AR[1] - PB[1]) * t, z = -(.045 + (LARGE - .045) * t);
    tube("cadre", "noir", .01, [[AR[0], AR[1] - .006, -.078], [x, y - .008, z - .012]], {n: 4}); }
  // ---- la béquille, repliée le long de la base gauche ----
  if (R.bequille) { const x = PB[0] - .1, t = (PB[0] - .02 - x) / (PB[0] - .02 - AR[0]), y = PB[1] + (AR[1] - PB[1]) * t, z = -(.045 + (LARGE - .045) * t);
    boite("cadre", "gris", [x, y - .028, z], [.05, .04, .03]);
    tube("cadre", "gris", .012, [[x, y - .018, z - .016], [x - .14, y - .05, z - .03], [x - .3, y - .07, z - .036]], {n: 5, libre: [false, true]}); }
  // ---- l'avant : fourche, tête de fourche, pivot et potence, cintre et poignées, frein, sonnette, phare, panier ----
  const FC = P.tete;
  tube("avant", "gris", .022, [[FC[0], FC[1], -LARGE - .016], [FC[0], FC[1], LARGE + .016]], {piece: true, n: 6});   // la tête de fourche
  for (const s of [-1, 1]) { const bas = surAxe(sAx - .1);   // un fourreau : droit dans l'axe, puis il s'avance vers l'axe de roue
    tube("avant", "gris", .016, [[FC[0], FC[1], s * LARGE], [surAxe(.2)[0], surAxe(.2)[1], s * LARGE], [bas[0] + .012, bas[1], s * LARGE], [AV[0], AV[1], s * LARGE]], {n: 6}); }
  tube("avant", "gris", .014, [[AV[0], AV[1], -.09], [AV[0], AV[1], .09]], {piece: true, n: 6});   // l'axe avant et ses écrous
  tube("avant", "noir", .045, [[AV[0], AV[1], .04], [AV[0], AV[1], .072]], {piece: true, n: 10});   // le tambour du frein avant
  const PIV = surAxe(-R.douille - .035);   // le haut du pivot, au-dessus de la douille
  tube("avant", "gris", .021, [FC, PIV], {n: 6});   // le pivot de fourche (on le voit au-dessus et au-dessous de la douille)
  for (const p of [HB, HT]) tube("cadre", "gris", .041, [VV.add(p, VV.mul(d, p === HB ? .012 : -.012)), p], {piece: true, n: 8});   // les cuvettes du jeu de direction
  const CP = [R.potence[0], R.potence[1], 0];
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
  // ---- le pédalier (il tourne autour du boîtier) : l'axe, deux manivelles opposées, deux pédales ----
  tube("pedalier", "gris", .014, [[PB[0], PB[1], -.105], [PB[0], PB[1], .105]], {piece: true, n: 6});
  for (const s of [-1, 1]) { tube("pedalier", "gris", .015, [[PB[0], PB[1], s * .1], [PB[0], PB[1] - s * R.manivelle, s * .1]], {n: 5});
    boite("pedalier", "noir", [PB[0], PB[1] - s * R.manivelle - .015, s * R.pedale], [.1, .03, .09], {haut: "noir2"}); }
  // ce que le dresseur lit (cycliste.js, contenu/montures/dresseur.js) : ne pas bouger sans eux
  const accroches = {selle: [sx, sy], pedalier: [PB[0], PB[1]], manivelle: R.manivelle, pedale: R.pedale, pivot: R.pivot,
    poignees: [P.poignees[0] - R.pivot, P.poignees[1], P.poignees[2]], panier: [bx - R.pivot, by + .005], roue, axeAr: [AR[0], AR[1]], axeAv: [AV[0], AV[1]]};
  return {sorte, R, points: P, accroches, elements: E};
}

/* ---- les contrôles (tests/test_velo.py, et window.__veloControle() dans le jeu) ---- */
function veloVolume(e) {   // la boîte qui contient une pièce, pour savoir si un tube la touche : [min, max]
  if (e.f === "boite") return [[e.c[0] - e.l[0] / 2, e.c[1], e.c[2] - e.l[2] / 2], [e.c[0] + e.l[0] / 2, e.c[1] + e.l[1], e.c[2] + e.l[2] / 2]];
  if (e.f === "selle") return [[e.x0, e.y0, -e.larg / 2], [e.x1, e.y1, e.larg / 2]];
  if (e.f === "panier") return [[e.c[0] - e.l / 2, e.c[1], -e.p / 2], [e.c[0] + e.l / 2, e.c[1] + e.h, e.p / 2]];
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
