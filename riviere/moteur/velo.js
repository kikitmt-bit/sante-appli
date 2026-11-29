/* ============ le vélo : la monture « cycliste ». Ton Pokémon pédale sur un vrai vélo en volumes (12/11, Kiki) ============ */
// Le vélo est construit une fois, en pièces qui bougent : le cadre, la roue arrière, l'avant (fourche, roue, guidon, panier) qui braque,
// le pédalier qui tourne. Ton dresseur est dessus (cycliste.js : un personnage articulé dont les pieds suivent les pédales), ton Pokémon dans le panier.
// Ce qui bouge : les roues selon la vitesse ; le pédalier selon la vitesse (roue libre en descente rapide, arrêt) ; le vélo penche dans
// les virages (comme un vrai : selon la vitesse et la courbe), le guidon braque ; dans une côte raide, il se met en danseuse
// (debout, le vélo bascule d'un côté à l'autre à chaque coup de pédale) ; il se cabre au saut et s'écrase un peu à la réception ;
// il vibre sur les pavés ; à l'arrêt, il penche sur le côté. Au sol : son ombre (surfaces.js : uOmbre), sa trace et sa poussière sur la terre.
const ROUE = .31, PNEU = .034, ECH_VELO = 1.05, TOUR_PEDALE = 6.2;   // rayon d'une roue (m), demi-largeur du pneu, taille du vélo, mètres parcourus par tour de pédale
const VELO = {g: null, roueAr: null, roueAv: null, avant: null, pedalier: null, roue: 0, pedale: 0, incl: 0, tangage: 0, braq: 0, choc: 0, debout: 0, pos: new THREE.Vector3()};

function tube(F, a, b, r, col, n = 5) {   // un tube de a à b (dans le repère du vélo)
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(d[0], d[1], d[2]) || 1, u = d.map(v => v / L), t = Math.abs(u[1]) < .9 ? [0, 1, 0] : [1, 0, 0];
  const x = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]], P = nrm(x(u, t)), Qv = x(u, P);
  for (let k = 0; k < n; k++) {
    const a0 = k / n * Math.PI * 2, a1 = (k + 1) / n * Math.PI * 2, o = A => [P[0] * Math.cos(A) + Qv[0] * Math.sin(A), P[1] * Math.cos(A) + Qv[1] * Math.sin(A), P[2] * Math.cos(A) + Qv[2] * Math.sin(A)];
    const o0 = o(a0), o1 = o(a1), N = o((a0 + a1) / 2), m = (p, w) => [p[0] + w[0] * r, p[1] + w[1] * r, p[2] + w[2] * r];
    F.quad(m(a, o0), m(a, o1), m(b, o1), m(b, o0), col, N);
  }
}
function roueVelo(couleurs) {   // une roue, son axe sur z : un pneu étroit à facettes, une jante claire, cinq bâtons épais (on les voit tourner, sans scintiller), le moyeu
  const F = new Forme(), n = 16, w = PNEU, r0 = ROUE, r1 = ROUE - .06, r2 = ROUE - .1, wj = w * .72, [pneu, jante, baton] = couleurs;
  for (let k = 0; k < n; k++) {
    const a0 = k / n * Math.PI * 2, a1 = (k + 1) / n * Math.PI * 2, c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1), cm = Math.cos((a0 + a1) / 2), sm = Math.sin((a0 + a1) / 2);
    const P = (r, z, c, s) => [c * r, s * r, z], ton = k % 2 ? pneu : fonce(pneu, .85);
    F.quad(P(r0, -w, c0, s0), P(r0, -w, c1, s1), P(r0, w, c1, s1), P(r0, w, c0, s0), ton, [cm, sm, 0]);   // la bande de roulement
    F.quad(P(r2, -wj, c0, s0), P(r2, -wj, c1, s1), P(r2, wj, c1, s1), P(r2, wj, c0, s0), fonce(jante, .8), [-cm, -sm, 0]);   // le dedans de la jante
    for (const sg of [-1, 1]) {
      F.quad(P(r1, sg * w, c0, s0), P(r1, sg * w, c1, s1), P(r0, sg * w, c1, s1), P(r0, sg * w, c0, s0), ton, [0, 0, sg]);   // les flancs du pneu
      F.quad(P(r2, sg * wj, c0, s0), P(r2, sg * wj, c1, s1), P(r1, sg * w, c1, s1), P(r1, sg * w, c0, s0), jante, [0, 0, sg]);   // la jante
    }
  }
  for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2 + .3; tube(F, [Math.cos(a) * .03, Math.sin(a) * .03, 0], [Math.cos(a) * (r2 + .008), Math.sin(a) * (r2 + .008), 0], .018, baton, 4); }   // les bâtons
  tube(F, [0, 0, -.052], [0, 0, .052], .05, jante, 8);
  for (const sg of [-1, 1]) F.disque(0, 0, sg * .053, .05, .05, fonce(jante, .9), 0, Math.PI * 2, 8);
  return F.maille();
}
function gardeBoue(F, cx, cy, deg0, deg1, n, col, r = ROUE + .04, l = PNEU + .008) {   // un garde-boue : un arc au-dessus d'une roue, de l'angle deg0 (0 = vers l'arrière) à deg1, et ses deux petits rebords
  for (let k = 0; k < n; k++) { const a0 = (deg0 + (deg1 - deg0) * k / n) * Math.PI / 180, a1 = (deg0 + (deg1 - deg0) * (k + 1) / n) * Math.PI / 180, P = (a, z, dr = 0) => [cx - Math.cos(a) * (r - dr), cy + Math.sin(a) * (r - dr), z];
    const N = [-Math.cos((a0 + a1) / 2), Math.sin((a0 + a1) / 2), 0], ton = k % 2 ? col : fonce(col, .9);
    F.quad(P(a0, -l), P(a1, -l), P(a1, l), P(a0, l), ton, N);
    for (const s of [-1, 1]) F.quad(P(a0, s * l), P(a1, s * l), P(a1, s * l, .014), P(a0, s * l, .014), fonce(col, .8), [0, 0, s]); }
}
/* ---- dessiner le plan du vélo (moteur/cadre.js : le fabricant) ---- */
const COULEURS_VELO = {cadre: "#D83830", gris: "#8A8E98", noir: "#2C2C34", blanc: "#F2F0EA", blanc2: "#DCD8CC", cuir: "#8A5432", poignee: "#7A4A2C", ressort: "#5C6068",
  cable: "#34343C", chrome: "#C8CCD4", feu: "#FF3828", osier: "#D6A866", osier2: "#B8844A", osier3: "#8E5E32"};
function couleurVelo(nom) { if (nom === "lumiere") return PAL.lumiere; if (nom === "cadre2") return fonce(hex(COULEURS_VELO.cadre), .8); if (nom === "noir2") return fonce(hex(COULEURS_VELO.noir), 1.35); return hex(COULEURS_VELO[nom] || "#FF00FF"); }
/* un tube qui suit des points (une courbe douce) : des anneaux à facettes, sans torsion d'un anneau à l'autre, fermé aux deux bouts */
function tubeVelo(F, pts, r, col, n = 6, o = [0, 0]) {
  const Q = pts.map(p => [p[0] + o[0], p[1] + o[1], p[2]]), m = Q.length, T = Q.map((p, i) => VV.unit(VV.sub(Q[Math.min(m - 1, i + 1)], Q[Math.max(0, i - 1)])));
  let N = VV.unit(VV.cross(T[0], Math.abs(T[0][1]) < .9 ? [0, 1, 0] : [1, 0, 0]));
  const anneaux = Q.map((p, i) => { if (i) N = VV.unit(VV.sub(N, VV.mul(T[i], VV.dot(N, T[i])))); const B = VV.cross(T[i], N), n0 = N;
    return Array.from({length: n}, (_, k) => { const a = k / n * Math.PI * 2, d = VV.add(VV.mul(n0, Math.cos(a)), VV.mul(B, Math.sin(a))); return {p: VV.add(p, VV.mul(d, r)), d}; }); });
  for (let i = 0; i < m - 1; i++) for (let k = 0; k < n; k++) { const A = anneaux[i], B = anneaux[i + 1], k1 = (k + 1) % n;
    F.quad(A[k].p, A[k1].p, B[k1].p, B[k].p, col, VV.unit(VV.add(A[k].d, A[k1].d))); }
  for (const [i, s] of [[0, -1], [m - 1, 1]]) { const A = anneaux[i]; for (let k = 1; k < n - 1; k++) F.tri(A[0].p, A[k].p, A[k + 1].p, col, VV.mul(T[i], s)); }
}
function enveloppeVelo(pts) {   // l'enveloppe convexe de points du plan (x, y), dans l'ordre
  const P = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]), x = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), bas = [], haut = [];
  for (const p of P) { while (bas.length > 1 && x(bas[bas.length - 2], bas[bas.length - 1], p) <= 0) bas.pop(); bas.push(p); }
  for (const p of P.reverse()) { while (haut.length > 1 && x(haut[haut.length - 2], haut[haut.length - 1], p) <= 0) haut.pop(); haut.push(p); }
  return bas.slice(0, -1).concat(haut.slice(0, -1));
}
/* une pièce du plan, dans la Forme de son groupe (o : le décalage de ce groupe) */
function dessinerPieceVelo(F, e, o) {
  const col = couleurVelo(e.col), X = x => x + o[0], Y = y => y + o[1];
  if (e.f === "tube") return tubeVelo(F, e.pts, e.r, col, e.n || 6, o);
  if (e.f === "boite") return F.boite(X(e.c[0]), Y(e.c[1]), e.c[2], e.l[0], e.l[1], e.l[2], col, {mat: e.mat, haut: e.haut ? couleurVelo(e.haut) : undefined});
  if (e.f === "gardeBoue") return gardeBoue(F, X(e.c[0]), Y(e.c[1]), e.d0, e.d1, e.n, col, e.r, e.l);
  if (e.f === "sonnette") { const c = col; F.dome(X(e.c[0]), Y(e.c[1]), e.c[2], e.r, e.r * .75, e.r, [fonce(c, .7), c, melange(c, [1, 1, 1], .35)], 8, true); F.cyl(X(e.c[0]), Y(e.c[1]) + e.r * .72, e.c[2], .007, .005, .012, 5, fonce(c, .8)); return; }
  if (e.f === "carter") {   // une coque plate : sa face, son dos, son bord
    const pts = [];
    for (const [c, r, nb] of [[e.a, e.ra, 18], [e.b, e.rb, 10]]) for (let k = 0; k < nb; k++) { const a = k / nb * Math.PI * 2; pts.push([X(c[0]) + Math.cos(a) * r, Y(c[1]) + Math.sin(a) * r]); }
    const H = enveloppeVelo(pts), bord = couleurVelo("blanc2");
    for (const [z, s] of [[e.z1, 1], [e.z0, -1]]) F.poly(H.map(p => [p[0], p[1], z]), s > 0 ? col : bord, [0, 0, s]);
    H.forEach((p, i) => { const q = H[(i + 1) % H.length], N = VV.unit([q[1] - p[1], p[0] - q[0], 0]); F.quad([p[0], p[1], e.z0], [q[0], q[1], e.z0], [q[0], q[1], e.z1], [p[0], p[1], e.z1], bord, N); });
    F.disque(X(e.a[0]), Y(e.a[1]), e.z1 + .001, .045, .045, bord, 0, Math.PI * 2, 10);   // le bouchon du pédalier
    return;
  }
  if (e.f === "selle") {   // la coque en cuir : large et ronde derrière, fine devant, le dessus un peu bombé ; son bord plus sombre, une plaque de métal derrière
    const L = e.x1 - e.x0, w = e.larg / 2, cont = [];
    for (let k = 0; k <= 6; k++) { const a = Math.PI / 2 + k / 6 * Math.PI; cont.push([e.x0 + .07 + Math.cos(a) * .07, Math.sin(a) * w]); }   // l'arrière arrondi
    cont.push([e.x0 + L * .45, -w * .92], [e.x0 + L * .7, -e.nez * 1.1], [e.x1 - .015, -e.nez / 2], [e.x1, 0], [e.x1 - .015, e.nez / 2], [e.x0 + L * .7, e.nez * 1.1], [e.x0 + L * .45, w * .92]);
    const cuir = col, bord = fonce(col, .72), dessus = melange(col, [1, .85, .7], .12), y0 = Y(e.y0), y1 = Y(e.y1), ym = y1 - .014;
    const top = cont.map(p => [X(p[0]), y1, p[1] * .9]), mid = cont.map(p => [X(p[0]), ym, p[1]]), bas = cont.map(p => [X(p[0]), y0, p[1] * .94]);
    F.poly(top, dessus, [0, 1, 0]);
    for (let i = 0; i < cont.length; i++) { const j = (i + 1) % cont.length, N = VV.unit([cont[j][1] - cont[i][1], .5, cont[i][0] - cont[j][0]]);
      F.quad(top[i], top[j], mid[j], mid[i], cuir, [N[0], .6, N[2]]); F.quad(mid[i], mid[j], bas[j], bas[i], bord, [N[0], -.2, N[2]]); }
    F.poly(bas, fonce(col, .55), [0, -1, 0]);
    F.boite(X(e.x0) + .012, y0 - .006, 0, .016, .03, w * 1.5, couleurVelo("gris"));   // la plaque arrière
    return;
  }
  if (e.f === "panier") {   // l'osier : quatre côtés tressés (rangées décalées de deux tons), un fond, quatre montants, un rebord roulé
    const [cx, cy, cz] = e.c, x0 = X(cx) - e.l / 2, x1 = X(cx) + e.l / 2, z0 = cz - e.p / 2, z1 = cz + e.p / 2, y0 = Y(cy), y1 = Y(cy) + e.h, ev = e.ev, nr = 8;
    const coin = (cxn, czn, t) => [cxn < 0 ? x0 - ev * t : x1 + ev * t, y0 + e.h * t, czn < 0 ? z0 - ev * t : z1 + ev * t];   // un coin du panier, à la hauteur t (0 = le fond, 1 = le bord)
    const tons = [col, couleurVelo("osier2")], C = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    for (let f = 0; f < 4; f++) { const a = C[f], b = C[(f + 1) % 4], nb = Math.round((f % 2 ? e.p : e.l) / .036), N = VV.unit([(a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2]);
      for (let r = 0; r < nr; r++) { const A0 = coin(a[0], a[1], r / nr), B0 = coin(b[0], b[1], r / nr), A1 = coin(a[0], a[1], (r + 1) / nr), B1 = coin(b[0], b[1], (r + 1) / nr);
        for (let k = 0; k < nb; k++) { const t0 = k / nb, t1 = (k + 1) / nb; F.quad(VV.lerp(A0, B0, t0), VV.lerp(A0, B0, t1), VV.lerp(A1, B1, t1), VV.lerp(A1, B1, t0), tons[(k + r) % 2], N); } } }
    F.poly(C.map(([a, b]) => coin(a, b, .02)), couleurVelo("osier2"), [0, 1, 0]); F.poly(C.map(([a, b]) => coin(a, b, 0)), couleurVelo("osier3"), [0, -1, 0]);
    const brun = couleurVelo("osier3");
    for (const [a, b] of C) tubeVelo(F, [coin(a, b, 0), coin(a, b, 1)], .011, brun, 5);
    const bord = []; for (let f = 0; f < 4; f++) { const a = C[f], b = C[(f + 1) % 4], A = coin(a[0], a[1], 1), B = coin(b[0], b[1], 1); bord.push(VV.lerp(A, B, .06), VV.lerp(A, B, .94)); }
    bord.push(bord[0]); tubeVelo(F, bord, .016, brun, 6);
    return;
  }
}
/* Le vélo de ville (29/11, Kiki : « on dirait un prototype », les haubans ne touchaient rien) : tout vient du plan de cadre.js (planVelo) ;
   chaque groupe (cadre, avant qui braque, pédalier qui tourne) dessine ses pièces. Ce que le dresseur lit (cycliste.js, dresseur.js) est
   dans VELO.accroches et n'a pas bougé : le dessus de la selle à .955, le pédalier en (-.02, .3), les pédales à .135, les poignées en
   (-.08, .99, ±.26) dans le repère de l'avant, le pivot en x = .43, le fond du panier en (.15, .805). */
function construireVelo(sorte = "ville") {
  const g = new THREE.Group(); g.rotation.order = "YXZ"; g.visible = false; g.scale.setScalar(ECH_VELO); scene.add(g); VELO.g = g;
  const plan = VELO.plan = planVelo(sorte), A_ = plan.accroches, piv = A_.pivot, PB = plan.points.boitier, roues = [hex("#34343C"), hex("#ECEAE2"), hex("#B4B8C0")];
  VELO.accroches = A_;
  const F = new Forme(), A = new Forme(), P = new Forme(), dec = {cadre: [0, 0], avant: [-piv, 0], pedalier: [-PB[0], -PB[1]]}, forme = {cadre: F, avant: A, pedalier: P};
  for (const e of plan.elements) dessinerPieceVelo(forme[e.g], e, dec[e.g]);
  g.add(F.maille());
  VELO.roueAr = roueVelo(roues); VELO.roueAr.position.set(plan.points.axeAr[0], plan.points.axeAr[1], 0); g.add(VELO.roueAr);
  VELO.pedalier = P.maille(); VELO.pedalier.position.set(PB[0], PB[1], 0); g.add(VELO.pedalier);
  const av = new THREE.Group(); av.position.set(piv, 0, 0); g.add(av); VELO.avant = av;
  av.add(A.maille());
  VELO.roueAv = roueVelo(roues); VELO.roueAv.position.set(plan.points.axeAv[0] - piv, plan.points.axeAv[1], 0); av.add(VELO.roueAv);
  VELO.pieces = g.children.slice();   // les pièces du vélo (le cycliste viendra s'ajouter au groupe)
  VELO.phare = plan.points.phare;
  MONDE.lumieres.push(VELO.lampe = {x: 0, y: -999, z: 0, c: PAL.lumiere, t: 3, toujours: false});   // la lumière du phare, qui suit le vélo
}
if (typeof window !== "undefined") window.__veloControle = () => controlerVelo(VELO.plan || planVelo());

/* chaque image : le vélo suit la monture (monture.js), le Pokémon s'assoit dessus */
function animerVelo(t, dt, S, p, y, N) {
  if (!VELO.g) construireVelo();
  const g = VELO.g, i = idx(S.s), v = Math.max(0, S.vd || 0), k = PISTE.COURB[idx(S.s + 3)], pente = PISTE.PENTE[i], k1 = clamp(dt * 4, 0, 1), surf = surfaceEn(S.s);
  g.visible = true;
  // pédaler ou non : roue libre dans une descente rapide, rien à l'arrêt ; en danseuse dans les côtes les plus rudes
  const roule = v > .25, libre = pente < -.035 && v > 5;
  VELO.danse = roule && !S.enAir && pente > (VELO.danse ? .085 : .10);   // (18/11, Kiki) assis dans les côtes, debout seulement dans les plus rudes (dès 10 %, jusqu'à 8,5 %)
  const debout = VELO.danse;
  VELO.roue += v / (ROUE * ECH_VELO) * dt;
  const braquet = 1 + clamp(pente / .08, 0, 1) * .9;   // dans une côte, un petit braquet : les pédales tournent plus vite pour la même vitesse
  if (roule && !libre) VELO.pedale += v / ((typeof MACHINE !== "undefined" && MACHINE.tourVu) || TOUR_PEDALE) * braquet * Math.PI * 2 * dt;   // au marcheur elliptique : un tour de jambes de la machine = un tour de pédale
  else {   // en roue libre, les pédales se mettent à plat ; à l'arrêt, la pédale gauche remonte devant, prête à repartir (cycliste.js : le pied droit à terre)
    const c0 = VELO.pedale, cible = libre ? Math.round((c0 - Math.PI / 2) / Math.PI) * Math.PI + Math.PI / 2 : Math.round((c0 - 1) / (Math.PI * 2)) * Math.PI * 2 + 1;
    VELO.pedale += (cible - c0) * clamp(dt * 3, 0, 1);
  }
  VELO.cadence = roule && !libre ? v / TOUR_PEDALE * braquet * 60 : 0;   // tours de pédale par minute (sans capteur de cadence, c'est elle qui s'affiche)
  VELO.debout += ((debout ? 1 : 0) - VELO.debout) * clamp(dt * 3, 0, 1);
  VELO.groupe = (VELO.groupe || 0) + (((libre && v > 9) ? 1 : 0) - (VELO.groupe || 0)) * clamp(dt * 3, 0, 1);   // en roue libre rapide : il se ramasse sur le vélo
  const c = VELO.pedale, balance = Math.sin(c) * VELO.debout;
  // pencher dans le virage (comme un vrai vélo : selon la vitesse et la courbe), braquer, se cabrer dans les sauts
  const incl = roule ? clamp(Math.atan(v * v * k / 9.8) * 1.5, -.42, .42) : .12;
  VELO.incl += (incl - VELO.incl) * k1; VELO.braq += (clamp(k * 7, -.3, .3) - VELO.braq) * k1;
  const tang = Math.atan(pente) + (M.air ? clamp(M.vy * .05, -.3, .35) : 0); VELO.tangage += (tang - VELO.tangage) * clamp(dt * 6, 0, 1);
  VELO.choc *= Math.exp(-dt * 7);
  const vibre = surf === "paves" && roule ? (h2(Math.floor(t * 30), 3) - .5) * .025 * Math.min(1, v / 5) : 0;
  const dy = -VELO.choc * .12 + vibre;
  g.position.set(p.x, y + dy, p.z); g.rotation.set(VELO.incl + balance * .09, Math.PI / 2 - at(S.s).h, VELO.tangage);
  VELO.roueAr.rotation.z = -VELO.roue; VELO.roueAv.rotation.z = -VELO.roue; VELO.pedalier.rotation.z = -c; VELO.avant.rotation.y = -VELO.braq + balance * .06;
  g.updateMatrixWorld();
  // le phare
  const ph = g.localToWorld(VELO.pos.set(VELO.phare[0] + .1, VELO.phare[1], 0)); Object.assign(VELO.lampe, {x: ph.x, y: ph.y, z: ph.z});
  // ton dresseur sur la selle (cycliste.js : il pédale, tient le guidon, se met en danseuse…), ton Pokémon dans le panier
  const e = {c, v, roule, libre, balance, vibre};
  if (typeof animerCycliste !== "function") return;   // une page assemblée pendant une mise à jour de l'appli (12/11) : le vélo seul, plutôt qu'un plantage
  if (typeof cyclisteSurVelo === "function" && cyclisteSurVelo(t, dt, S, e)) { animerPanier(t, dt, S, N, e); return; }   // (17/11) le vélo 3D avec ton dresseur en pixels (contenu/montures/cycliste_sprite.js)
  animerCycliste(t, dt, S, e); g.updateMatrixWorld(); animerPanier(t, dt, S, N, e);
}
function cacherVelo() { if (VELO.g) { VELO.g.visible = false; VELO.lampe.y = -999; } if (typeof cacherFantomeVelo === "function") cacherFantomeVelo(); if (typeof nageur !== "undefined" && nageur && nageur.m.rotation.z) { nageur.m.rotation.z = 0; nageur.m.scale.set(nageur.l, nageur.h, 1); } }
