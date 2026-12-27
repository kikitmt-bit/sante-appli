/* ============ le visage : le nez, les oreilles, les yeux, les sourcils, la bouche, les joues ============
   (25/12, Kiki : « le nez est mal fait, les oreilles sont mal faites, les expressions sont mal faites, c'est pas très fun ») Un visage de
   bande dessinée : un vrai nez rond, des oreilles à ourlet, de grands yeux nets, une bouche et des sourcils qui jouent ensemble.
     YEUX      yeux(o, s) dessine l'œil du côté s ; rien : c'est un œil fermé
     BOUCHES   faire(o) la dessine ; sourcils : l'humeur qui va avec (HUMEURS), pour que tout le visage dise la même chose
     NEZ, OREILLES   des mesures, une seule fabrique ; BARBES, MARQUES (taches de rousseur, pansement…)   faire(o) les pose
   Tout est en degrés sur la tête (gabarit.js : lon 0 = le milieu du visage, lat 90 = le sommet). Repères : yeux ±19.5 / 1, sourcils 16, bout du nez -13,
   bas du nez -21, bouche -33, menton -55, oreilles ±94 / -4. L'établi o (figurine.js) : T la tête, peauVue la peau telle qu'elle est
   dessinée (des facettes : ce qui est peint à plat s'y pose, à un ou deux millimètres), tache et trait (peindre à plat), nappe, relief, mettre, piece. fin : 1 en jeu, 2 au vestiaire. */
const VISAGES = (function () {
  "use strict";
  const PI = Math.PI, D = PI / 180, ENCRE = "#1B1722", BLANC = "#FFFBF0", ROUGE = "#7E2430", LANGUE = "#E07A78";
  const lis = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const OEIL = 19.5, HAUT = 1;
  // un ovale : n coins, coupé en haut à la hauteur h (une paupière) ; carre : 2 un ovale, plus : des coins plus pleins
  const ovale = (x, y, rx, ry, n = 14, q = {}) => Array.from({ length: n }, (_, k) => { const a = 2 * PI * (k + .5) / n, c = Math.cos(a), s = Math.sin(a), e = 2 / (q.carre || 2), px = Math.sign(c) * Math.pow(Math.abs(c), e), py = Math.sign(s) * Math.pow(Math.abs(s), e);
    return [x + rx * px, Math.min(q.h ?? 99, y + ry * py * (py < 0 ? q.bas || 1 : 1))]; });

  /* ---------- le nez : l'arête, le bout rond, les deux ailes ; une seule surface, avec ses vraies normales, bordée d'un contour net ----------
     arete : [sa hauteur en haut, ce qu'elle gagne vers le bas, sa largeur, où elle commence] ; bosse : [où, combien] ; bout : [où, son rayon, combien il sort] ;
     ailes : [leur écart, où, leur rayon]. Tout en mètres, à plat sur le visage : 0 = entre les yeux, -.0275 = le bout. */
  const NEZ = {
    rond: { nom: "Rond", arete: [.003, .0125, .0085, .021], bout: [-.0275, .0178, 1.42], ailes: [.0155, -.0330, .0098] },
    petit: { nom: "Petit", arete: [.0015, .0065, .0070, .014], bout: [-.0262, .0142, 1.28], ailes: [.0118, -.0300, .0074] },
    retrousse: { nom: "Retroussé", arete: [.002, .0100, .0072, .018], bout: [-.0215, .0148, 1.62], ailes: [.0128, -.0315, .0088] },
    droit: { nom: "Droit", arete: [.0085, .0130, .0090, .030], bout: [-.0285, .0152, 1.48], ailes: [.0128, -.0340, .0086] },
    busque: { nom: "Busqué", arete: [.0060, .0125, .0095, .027], bosse: [-.0060, .0054], bout: [-.0310, .0155, 1.55], ailes: [.0135, -.0355, .0092] },
    large: { nom: "Large", arete: [.003, .0100, .0120, .019], bout: [-.0285, .0185, 1.24], ailes: [.0205, -.0325, .0122] },
  };
  const RX = .112, RY = .119;   // la courbure du visage à cet endroit : des degrés aux mètres
  function reliefNez(q) {
    const cap = (d2, r) => d2 < r * r ? Math.sqrt(r * r - d2) : 0, [a0, a1, l, h0] = q.arete, [yb, rb, kb] = q.bout, [xa, ya, ra] = q.ailes, [y1, b1] = q.bosse || [0, 0], m = q === NEZ.rond ? 3 : 2.5;   // m : comme les trois formes se fondent
    return (x, y) => { const w = l + .003 * lis(.004, -.024, y), arete = (a0 + a1 * lis(.012, -.020, y) + b1 * Math.exp(-Math.pow((y - y1) / .0085, 2))) * Math.exp(-Math.pow(x / w, 2)) * lis(-.036, -.028, y) * lis(h0, h0 - .013, y);
      return Math.pow(Math.pow(arete, m) + Math.pow(kb * cap(x * x + Math.pow(y - yb, 2), rb), m) + Math.pow(cap(Math.pow(Math.abs(x) - xa, 2) + Math.pow(y - ya, 2), ra) * 1.15, m), 1 / m) - .0012; };
  }
  function nez(o) {   // rend sa surface : ce qui se pose dessus (un pansement) la suit
    const q = NEZ[o.f.nez] || NEZ.rond, R = reliefNez(q), E = (u, v) => R(u * D * RX, v * D * RY), S = o.relief(o.T, E, .35, .35), LUM = o.relief(o.T, E, 2, 2), y0 = q.bout[0], N = 20 * o.fin, froid = o.peau, chaud = o.melange(o.peau, "#E4573D", .13);
    const PARTS = o.fin > 1 ? [.2, .38, .54, .68, .8, .89, .96, 1] : [.36, .64, .84, .96, 1], teinte = [0, 1, 2, 3, 4].map(k => o.melange(froid, chaud, k / 4)), F = new o.Fabrique();
    const pt = (x, y, e) => {   // LUM : la lumière lit une forme plus simple que la vraie, sinon l'ombre du nez part en éclats
      const s = S(x / D / RX, y / D / RY, e); s.n = LUM(x / D / RX, y / D / RY, 0).n; s.coupe = 2; s.col = teinte[Math.round(4 * lis(.006, -.012, y))]; return s; };
    const milieu = pt(0, y0, 0), G = Array.from({ length: N }, (_, k) => { const a = 2 * PI * (k + .5) / N, c = Math.cos(a), h = Math.sin(a); let r = .004; while (r < .055 && R(c * r, y0 + h * r) > .0004) r += .0004;   // le bord : là où il rejoint la joue
      return Object.assign(PARTS.map(p => pt(c * r * p, y0 + h * r * p, p < 1 ? 0 : -.0008)), { r }); });
    for (let k = 0; k < N; k++) { const A = G[k], B = G[(k + 1) % N], ref = (a, b) => a.n.clone().add(b.n); F.tri(milieu, A[0], B[0], chaud, milieu.n, true);
      for (let j = 0; j < PARTS.length - 1; j++) F.quad(A[j], A[j + 1], B[j + 1], B[j], chaud, ref(A[j], B[j + 1]), true); }
    o.mettre(F.fin(), "nez", { appui: "libre" });
    return (u, v, e) => {   // sur ses facettes à lui, pas sur la forme parfaite : ce qu'on y colle ne s'y enfonce pas
      const x = u * D * RX, y = v * D * RY - y0, a = ((Math.atan2(y, x) / (2 * PI) * N - .5) % N + N) % N, k = Math.floor(a), t = a - k, A = G[k], B = G[(k + 1) % N], q = Math.hypot(x, y) / (A.r + (B.r - A.r) * t); if (q >= 1) return o.peauVue(u, v, e);
      const j = PARTS.findIndex(p => p > q), d = j ? PARTS[j - 1] : 0, w = (q - d) / (PARTS[j] - d), P = L => (j ? L[j - 1] : milieu).p.clone().lerp(L[j].p, w), n = S(u, v, 0).n; return { p: P(A).lerp(P(B), t).addScaledVector(n, e), n, os: "head" }; };
  }

  /* ---------- l'oreille : décollée vers l'arrière, un ourlet, un creux plus sombre, un lobe ----------
     taille ; ouvre : de combien elle s'écarte de la tête vers l'arrière ; rend le bas du lobe (la boucle d'oreille s'y accroche) */
  const OREILLES = { normales: { nom: "Normales", taille: 1, ouvre: .30 }, petites: { nom: "Petites", taille: .80, ouvre: .22 }, grandes: { nom: "Grandes", taille: 1.24, ouvre: .34 }, decollees: { nom: "Décollées", taille: 1.12, ouvre: .86 } };
  function oreille(o, s) {
    const q = OREILLES[o.f.oreilles] || OREILLES.normales, R = o.repere(o.T(s * 95, -4, -.001)), N = 14 * o.fin, ourlet = o.melange(o.peau, "#E4573D", .10), creux = o.melange(o.assombrir(o.peau, .86), "#B8432E", .22), F = new o.Fabrique(), arr = s;   // arr : le sens de « vers l'arrière » dans ce repère
    const pt = (a, r, z, dy = 0) => { const c = Math.cos(a), h = Math.sin(a), l = .0195 * (1 + .16 * h) * (c < 0 ? .78 : 1), y = (h * .0335 * r * (h < 0 ? .95 : 1) + dy) * q.taille, b = c * l * r * q.taille + .16 * y; return o.V(arr * b, y, .005 + q.ouvre * (b + .015 * q.taille) + z * q.taille).applyMatrix4(R); };
    // du creux au bord : [rayon, hauteur, remonte] ; le creux s'arrête net, le lobe est plein
    const RANGS = [[0, .0005, .0045], [.56, .0010, .0045], [.70, .0062, .0022], [.94, .0062], [1, .001], [.62, -.018]];
    const G = RANGS.map(([r, z, dy]) => Array.from({ length: N }, (_, k) => pt(2 * PI * k / N, r, z, dy)));
    const n = G.map((L, j) => L.map((p, k) => { const a = G[Math.max(0, j - 1)][k], b = G[Math.min(G.length - 1, j + 1)][k], c = L[(k + 1) % N], d = L[(k + N - 1) % N]; const v = j ? b.clone().sub(a).cross(c.clone().sub(d)).normalize() : o.V(0, 0, 1).transformDirection(R); if (v.dot(j < 4 ? o.V(0, 0, 1).transformDirection(R) : p.clone().sub(G[0][0])) < 0) v.negate(); return v; }));
    const P = (j, k) => ({ p: G[j][k % N], n: n[j][k % N], os: "head", coupe: 2 });
    for (let j = 0; j < G.length - 1; j++) for (let k = 0; k < N; k++) { const c = j ? ourlet : creux, ref = n[j][k].clone().add(n[j + 1][k]); if (j) F.quad(P(j, k), P(j, k + 1), P(j + 1, k + 1), P(j + 1, k), c, ref, true); else F.tri(P(0, 0), P(1, k), P(1, k + 1), c, ref, true); }
    o.mettre(F.fin(), "oreille", { appui: "libre" });
    return pt(-PI / 2, .97, .003);
  }

  /* ---------- la barbe et les moustaches : une moustache est faite de deux lames bombées, chacune le long d'un chemin ----------
     lame : chemin(x) -> [côté, hauteur] en degrés, x de 0 (sous le nez) à 1 (la pointe) ; ep(x) sa demi-épaisseur (degrés) ; h(x) ce qu'elle sort (m) ; droit : son épaisseur se compte de haut en bas */
  function lame(o, q) {
    for (const s of [1, -1]) {
      const cote = x => { const a = q.chemin(Math.max(0, x - .02)), b = q.chemin(Math.min(1, x + .02)), dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1; const k = q.droit ? 0 : lis(0, .10, x), n = [-dy / d * k, 1 + (dx / d - 1) * k], l = Math.hypot(n[0], n[1]) || 1; return [n[0] / l, n[1] / l]; };   // sous le nez, les deux lames se touchent bord à bord
      const f = (x, k, e) => { const c = q.chemin(x), w = cote(x), l = k * q.ep(x); return o.T(s * (c[0] + w[0] * l), c[1] + w[1] * l, e); };
      const S = o.relief(f, (x, k) => .002 + q.h(x) * Math.sqrt(Math.max(0, 1 - k * k)), .02, .06);
      o.mettre(o.nappe(S, { u0: 0, u1: 1, nu: q.n, haut: 1, bas: -1, nv: 4, eps: 0, bords: false, col: o.f.cheveux, lisse: true, muet: true }), "moustache", { appui: "libre" });
    }
  }
  const plus = x => Math.max(0, x);
  const LAMES = {
    // en crocs : fine, elle remonte au bout
    crocs: { n: 7, droit: true, chemin: x => [24 * x, -26.4 - 2.6 * Math.sin(x * PI * .8) + 6.5 * Math.pow(plus(x), 3.2)], ep: x => 3.5 * Math.pow(plus(1 - x), .62) * (.72 + .28 * lis(0, .22, x)) + .3, h: x => .0125 * Math.pow(1 - x * .82, .6) * (.8 + .2 * lis(0, .2, x)) },
    // celle qui va avec une barbe
    souple: { n: 7, droit: true, chemin: x => [19 * x, -26.4 - 2.6 * Math.sin(x * PI * .8) - 2.6 * x * x], ep: x => 3.5 * Math.pow(plus(1 - x), .5) * (.72 + .28 * lis(0, .22, x)) + .3, h: x => .0130 * Math.pow(1 - x * .82, .6) * (.8 + .2 * lis(0, .2, x)) },
    crayon: { n: 6, chemin: x => [2.4 + 13.6 * x, -27.4 - 3.2 * x * x], ep: x => 1.15 * Math.pow(plus(1 - Math.pow(x, 3)), .6) + .15, h: () => .0022 },
    brosse: { n: 7, droit: true, chemin: x => [15 * x, -26.8 - 1.5 * x * x], ep: x => 4 * Math.pow(plus(1 - Math.pow(x, 7)), .5) * (.86 + .14 * lis(0, .2, x)) + .1, h: x => .0115 * Math.pow(plus(1 - Math.pow(x, 5)), .5) * (.84 + .16 * lis(0, .25, x)) + .001 },
    guidon: { n: 16, chemin: x => { const t = x / .56; if (t < 1) return [21 * t, -26.2 - 4 * Math.sin(t * PI / 2)]; const a = (-90 + 285 * (x - .56) / .44) * D, r = 4.6 - 1.5 * (x - .56) / .44; return [21 + r * Math.cos(a), -25.6 + r * Math.sin(a)]; }, ep: x => 3.3 * (.74 + .26 * lis(0, .14, x)) * (1 - .74 * lis(.12, .6, x)) * (1 - .45 * lis(.7, 1, x)), h: x => .0125 * (1 - .52 * lis(.1, .7, x)) },
    tombante: { n: 11, chemin: x => { const L = [[0, -26.4], [9, -27.2], [15.8, -30.4], [18.6, -37], [19.2, -45], [19, -53]], t = x * 5, i = Math.max(0, Math.min(4, Math.floor(t))), k = t - i, z = L[Math.max(0, i - 1)], a = L[i], b = L[i + 1], c = L[Math.min(5, i + 2)]; return [0, 1].map(q => .5 * (2 * a[q] + (b[q] - z[q]) * k + (2 * z[q] - 5 * a[q] + 4 * b[q] - c[q]) * k * k + (3 * a[q] - z[q] - 3 * b[q] + c[q]) * k * k * k)); }, ep: x => 3.6 * (.76 + .24 * lis(0, .18, x)) * (1 - .55 * lis(.3, .95, x)) * Math.pow(plus(1 - Math.pow(x, 9)), .5) + .15, h: x => .0135 * (1 - .4 * x) },
  };
  // la barbe pleine : de la patte au menton, elle suit la mâchoire
  const BORD = o => o.courbe([[0, -40.5], [13, -39.5], [24, -31], [40, -21], [60, -9], [74, 6], [82, 12]]), BAS = o => o.courbe([[0, -90], [44, -86], [64, -56], [76, -32], [84, -10]]);
  function pleine(o, longue) {
    const bord = BORD(o), bas = BAS(o), E = (u, lat) => { const a = Math.abs(u); return (.012 + (longue ? .062 * lis(-46, -88, lat) * (1 - lis(30, 70, a)) : .004 * lis(-40, -60, lat)) + .0022 * Math.cos(u * .42) * lis(-36, -56, lat)) * (.4 + .6 * lis(bord(a) + 1, bord(a) - 9, lat)) * (.5 + .5 * lis(84, 72, a)); };
    o.mettre(o.nappe(o.relief(o.T, E, .8, .8), { u0: -84, u1: 84, nu: 20, haut: u => bord(Math.abs(u)), bas: u => bas(Math.abs(u)), nv: 7, eps: 0, fond: (u, v) => -E(u, v), col: o.f.cheveux, lisse: true, muet: true }), "barbe"); lame(o, LAMES.souple);
  }
  const morceau = (o, E, q) => o.mettre(o.nappe(o.relief(o.T, E, .8, .8), Object.assign({ eps: 0, fond: (u, v) => -E(u, v) - .001, col: o.f.cheveux, lisse: true, muet: true }, q)), "barbe");
  // sous : l'épaisseur de poils sous la mentonnière d'un casque
  const BARBES = {
    aucune: { nom: "Aucune" },
    ombre: { nom: "Trois jours", faire(o) { const L = 540 / 7, h = o.courbe([[0, -24], [12, -24.5], [22, -28], [34, -23], [56, -10], [77, 7]]), b = BAS(o);   // peinte sur la peau, ses colonnes sur celles du visage ; la bouche passe dessus (figurine.js, leve)
      o.mettre(o.nappe(o.peauVue, { u0: -L, u1: L, nu: 24, haut: u => h(Math.abs(u)), bas: u => b(Math.abs(u)), nv: 12, eps: .0024, bords: false, col: o.melange(o.peau, o.melange(o.assombrir(o.f.cheveux, .5), "#33405A", .55), .25), lisse: true, muet: true }), "joue", { appui: "libre" }); } },
    courte: { nom: "Courte", sous: .02, faire: o => pleine(o, false) },
    longue: { nom: "Longue", faire: o => pleine(o, true) },
    bouc: { nom: "Bouc", sous: .02, faire(o) { const h = o.courbe([[0, -41.5], [10, -40], [15, -41.5], [19, -47]]), b = o.courbe([[0, -76], [9, -71], [15, -60], [19, -50]]);
      const E = (u, lat) => { const a = Math.abs(u); return (.009 + .024 * lis(-44, -68, lat) * (1 - Math.pow(a / 19, 2)) + .0014 * Math.cos(u * .8)) * (.4 + .6 * lis(h(a) + 1, h(a) - 7, lat)) * (.45 + .55 * lis(19, 13, a)) * (.35 + .65 * lis(b(a), b(a) + 9, lat)); };
      morceau(o, E, { u0: -19, u1: 19, nu: 10, haut: u => h(Math.abs(u)), bas: u => b(Math.abs(u)), nv: 7 }); lame(o, LAMES.souple); } },
    favoris: { nom: "Favoris", faire(o) { const h = o.courbe([[53, -20], [60, -9], [68, 4], [74, 12], [86, 13]]), b = o.courbe([[53, -23], [58, -33], [66, -39], [76, -38], [86, -22]]);
      const E = (u, lat) => { const a = Math.abs(u); return .0105 * (.35 + .65 * lis(53, 60, a)) * (.4 + .6 * lis(h(a) + 1, h(a) - 7, lat)) * (.45 + .55 * lis(b(a), b(a) + 9, lat)) + .001 * Math.cos(u * .9); };
      for (const s of [1, -1]) morceau(o, E, { u0: s > 0 ? 53 : -86, u1: s > 0 ? 86 : -53, nu: 7, haut: u => h(Math.abs(u)), bas: u => b(Math.abs(u)), nv: 6 }); } },
    fine: { nom: "Fine", faire: o => lame(o, LAMES.crayon) },
    moustache: { nom: "En crocs", faire: o => lame(o, LAMES.crocs) },
    brosse: { nom: "En brosse", faire: o => lame(o, LAMES.brosse) },
    guidon: { nom: "En guidon", faire: o => lame(o, LAMES.guidon) },
    gauloise: { nom: "Gauloise", faire: o => lame(o, LAMES.tombante) },
  };

  /* ---------- les yeux ---------- */
  // la paupière du haut : un trait plein, plus épais vers la tempe, qui dépasse un peu ; h(x) son arc, x de -1 (vers le nez) à 1 (la tempe)
  const cils = (o, s, rx, h, ep, x0 = -1, x1 = 1.12) => o.trait(Array.from({ length: 9 }, (_, k) => { const x = x0 + (x1 - x0) * k / 8; return [s * (OEIL + rx * x), h(x), ep * (.35 + .65 * lis(-1, .7, x)) * lis(1.25, .8, x) + .25]; }), .0052, ENCRE, "paupiere");
  const ouvert = (o, s, rx, ry, q = {}) => { const x = s * OEIL, bas = q.bas || .82, regard = x - s * rx * .10, haut = q.haut ?? 1, y = HAUT, arc = t => y + ry * haut * Math.sqrt(Math.max(0, 1 - Math.min(1, t * t))), h = q.haut === undefined ? undefined : y + ry * haut;
    const coupe = L => h === undefined ? L : L.map(([a, b]) => [a, Math.min(b, y + ry * haut * (1 - .25 * Math.pow((a - x) / rx, 2)))]);
    o.tache(coupe(ovale(x, y, rx, ry, 16, { bas })), .0022, BLANC, "oeil"); const ri = q.iris || .56;
    o.tache(coupe(ovale(regard, y - ry * .02, rx * ri, ry * ri * 1.02, 12)), .0032, o.f.iris, "iris"); o.tache(coupe(ovale(regard, y - ry * .02, rx * ri * .62, ry * ri * .66, 10)), .0042, ENCRE, "pupille");
    if (haut > .5) o.tache(ovale(regard - rx * .17, y + ry * .26 * haut, rx * .16, ry * .17, 7), .0052, "#FFFFFF", "reflet");
    cils(o, s, rx, h === undefined ? t => y + (ry + .5) * Math.sqrt(Math.max(0, 1 - Math.min(1, Math.pow(t / 1.14, 2)))) : t => y + ry * haut * (1 - .25 * t * t), q.trait || 2.1); };
  const rieur = (o, s, l = 7.4) => o.trait(Array.from({ length: 9 }, (_, k) => { const x = -1 + k / 4; return [s * OEIL + l * x, HAUT - 2.2 + 5.6 * (1 - x * x), 2.1 * (1 - .55 * x * x)]; }), .004, ENCRE, "paupiere");
  const YEUX = {
    ovales: { nom: "Vifs", oeil: (o, s) => ouvert(o, s, 6.7, 7, { haut: .86 }) },
    grands: { nom: "Grands", oeil: (o, s) => ouvert(o, s, 8.8, 10.4, { iris: .60 }) },
    points: { nom: "Points", oeil(o, s) { o.tache(ovale(s * OEIL, HAUT, 2.7, 4.2, 12), .003, ENCRE, "oeil"); o.tache(ovale(s * OEIL - .7, HAUT + 1.7, .85, 1.1, 6), .0042, "#FFFFFF", "reflet"); } },
    mi: { nom: "Tranquilles", oeil: (o, s) => ouvert(o, s, 7.2, 7.4, { haut: .22, trait: 1.9 }) },
    rieurs: { nom: "Rieurs", oeil: (o, s) => rieur(o, s) },
    clin: { nom: "Clin d'œil", oeil: (o, s) => s < 0 ? rieur(o, s, 7) : ouvert(o, s, 7, 7.6) },
  };

  /* ---------- les sourcils : [milieu, bout du nez, bout de la tempe] (degrés), son arc ; un[1] : seulement celui de gauche ---------- */
  const HUMEURS = { content: { h: 16, i: -.2, e: -2.2, arc: 1.6 }, ravi: { h: 18.4, i: -1.2, e: -3.2, arc: 2 }, surpris: { h: 20.5, i: -.8, e: -2.6, arc: 2.4 }, resolu: { h: 13.6, i: -2.6, e: .9, arc: .5 }, malin: { h: 14.4, i: -1.8, e: .4, arc: .8, un: { h: 19, i: -1, e: -1.6, arc: 2.2 } }, tranquille: { h: 14.6, i: .3, e: -2, arc: .9 } };
  function sourcils(o, humeur, grands) {
    const col = o.assombrir(o.f.cheveux, .62), H = HUMEURS[humeur] || HUMEURS.content;
    for (const s of [1, -1]) { const q = s > 0 && H.un || H, l = 8.6, dy = grands ? 2.6 : 0;
      o.trait(Array.from({ length: 8 }, (_, k) => { const x = -1 + 2 * k / 7, bout = x < 0 ? q.i * x * x : q.e * x * x; return [s * (OEIL + .6 + l * x), q.h + dy + bout + q.arc * (1 - x * x) - .6, (3.3 - 1.5 * lis(-.2, 1, x)) * lis(-1.35, -.8, x) * lis(1.3, .75, x)]; }), .0046, col, "sourcil"); }
  }

  /* ---------- la bouche ---------- */
  const B = -33, courbure = (l, c, dec = 0, n = 11) => Array.from({ length: n }, (_, k) => { const x = -1 + 2 * k / (n - 1); return [l * x, B - c + c * x * x * (1 + .12 * Math.abs(x)) + dec * x]; });
  const levres = o => { const n = parseInt(o.peau.slice(1), 16), c = .3 * (n >> 16) + .59 * (n >> 8 & 255) + .11 * (n & 255); return c < 95 ? "#D08478" : ROUGE; };   // sur une peau sombre, une bouche claire
  const levre = (o, L, ep, nom = "bouche") => o.trait(L.map(([x, y], k) => [x, y, ep * (.35 + .65 * Math.sin(PI * (k + .35) / (L.length - .3)))]), .003, levres(o), nom);
  const fossettes = (o, l, y, d = 0) => { for (const s of [1, -1]) o.trait([[s * (l + .9), y + d * s - 1.7, .4], [s * (l + 2), y + d * s + .1, 1.05], [s * (l + 2.1), y + d * s + 2, .4]], .003, levres(o), "bouche"); };
  const ouverte = (o, l, haut, creux, q = {}) => {   // une bouche ouverte en demi-lune : le fond, la langue, les dents du haut
    const n = 9, H = x => haut + 1.7 * x * x, X = Array.from({ length: n }, (_, k) => -1 + 2 * k / (n - 1)), Bas = x => H(x) - creux * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(x), 2.3)), .62);
    o.tache([...X.map(x => [l * x, H(x)]), ...X.slice(1, -1).reverse().map(x => [l * x, Bas(x)])], .003, "#5E1A28", "bouche", [0, haut - creux * .4]);
    const m = X.slice(2, -2); if (!q.sansLangue) o.tache([...m.map(x => [l * x * .92, Math.max(Bas(x) + .9, haut - creux + creux * .42 * (1 - Math.pow(x / .62, 2)))]), ...m.slice().reverse().map(x => [l * x * .92, Bas(x) + .7])], .004, LANGUE, "langue");
    const d = X.slice(1, -1); o.tache([...d.map(x => [l * x * .97, H(x) - .15]), ...d.slice().reverse().map(x => [l * x * .95, Math.max(H(x) - creux * .34, Bas(x) + .2)])], .0045, BLANC, "dents", [0, haut - creux * .14]);
    fossettes(o, l, haut + 1.7); };
  const BOUCHES = {
    sourire: { nom: "Sourire", humeur: "content", faire(o) { levre(o, courbure(12, 3.6, .5), 1.9); fossettes(o, 12, B + .4, .5); o.trait([[-4, -40.2, .5], [0, -40.8, 1.1], [4, -40.2, .5]], .002, o.assombrir(o.peau, .80), "levre"); } },
    dents: { nom: "Grand sourire", humeur: "ravi", faire(o) { ouverte(o, 13.5, -29.6, 12.5); } },
    malin: { nom: "En coin", humeur: "malin", faire(o) { levre(o, Array.from({ length: 11 }, (_, k) => { const x = -1 + k / 5; return [1.5 + 11 * x, B - 2.4 + 1.2 * x * x + 2.7 * x + 1.4 * Math.max(0, x) ** 3]; }), 1.9); o.trait([[12, B + .8, .5], [13.6, B + 2.4, 1.2], [13.4, B + 4.6, .5]], .003, ROUGE, "bouche"); } },
    langue: { nom: "Concentré", humeur: "resolu", faire(o) { levre(o, courbure(11, 2, .8), 1.9); o.tache([[3.6, -33.6], [6, -32.9], [9.2, -32], [10.2, -35], [9.4, -38.6], [7, -40.2], [4.4, -39], [3.2, -36.4]], .0042, LANGUE, "langue"); o.trait([[6.6, -34.2, .4], [6.8, -36, .7], [6.7, -37.6, .3]], .0052, "#B5484E", "langue"); fossettes(o, 11, B + .1, .8); } },
    effort: { nom: "À fond", humeur: "resolu", faire(o) { const L = ovale(0, B - 1.4, 12.5, 4.6, 16, { carre: 3 }); o.tache(L, .003, "#5E1A28", "bouche"); o.tache(ovale(0, B - 1.4, 11.4, 3.7, 16, { carre: 3 }), .004, BLANC, "dents"); o.trait([[-11, B - 1.6, .7], [0, B - 1.9, .8], [11, B - 1.6, .7]], .005, "#8A6A62", "dents"); for (const x of [-7, -2.4, 2.4, 7]) o.tache([[x - .28, B + 1.9], [x + .28, B + 1.9], [x + .28, B - 4.7], [x - .28, B - 4.7]], .005, "#8A6A62", "dents"); } },
    o: { nom: "Oh !", humeur: "surpris", faire(o) { o.tache(ovale(0, B - 1.6, 5.6, 6.2, 14), .0028, ROUGE, "bouche"); o.tache(ovale(0, B - 1.6, 4.2, 4.9, 12), .0038, "#4A1420", "bouche"); o.tache(ovale(0, B - 4.4, 2.8, 1.7, 8), .0048, LANGUE, "langue"); } },
    neutre: { nom: "Sérieux", humeur: "tranquille", faire(o) { levre(o, courbure(10, -.4, 0), 1.9); o.trait([[-4, -38.6, .5], [0, -39.2, 1.1], [4, -38.6, .5]], .002, o.assombrir(o.peau, .80), "levre"); } },
  };

  /* ---------- les petits détails, un par endroit (lieu) ; N : la surface du nez, lobes : le bas de chaque oreille qu'on voit ---------- */
  // une bande posée en travers du nez, qui en suit la forme : l sa demi-longueur, y(x) son milieu, h(x) sa demi-hauteur, x de -1 à 1 (degrés)
  const surNez = (o, N, l, y, h, eps, col) => o.mettre(o.nappe((x, k, e) => N(l * x, y(x) + k * h(x), e), { u0: -1, u1: 1, nu: 16, haut: 1, bas: -1, nv: 4, eps, bords: false, col, lisse: true, muet: true }), "marque", { appui: "libre" });
  const MARQUES = {
    rousseur: { nom: "Taches de rousseur", lieu: "joues", faire(o) { const c = o.melange(o.peau, "#7A3416", .42);
      for (const s of [1, -1]) for (const [x, y, r] of [[25, -8.5, .95], [30.5, -6.5, .75], [35.5, -9.5, 1.05], [41, -7.5, .8], [28.5, -13, .8], [34, -14.5, .95], [40, -13.5, 1], [45.5, -11, .7]]) o.tache(ovale(s * x, y, r * 1.15, r, 6), .0034, c, "marque"); } },
    supporter: { nom: "Aux couleurs du maillot", lieu: "joues", faire(o) { for (const s of [1, -1]) o.f.couleurs.slice(0, 3).forEach((c, k) => { const x = 28.5 + 5.6 * k; o.trait([[s * x, -9 - .6 * k, 4.7], [s * (x + .5), -14, 5], [s * (x + 1.4), -20 + .5 * k, 4.7]], .0034, c, "marque"); }); } },
    grain: { nom: "Grain de beauté", lieu: "bouche", faire(o) { o.tache(ovale(-20.5, -26.5, 1.25, 1.15, 8), .0034, o.melange(o.peau, "#2E1710", .82), "marque"); } },
    creme: { nom: "Crème solaire", lieu: "nez", faire(o, N) { const y = (NEZ[o.f.nez] || NEZ.rond).bout[0] / D / RY + 4.5; surNez(o, N, 7.6, x => y - 1.2 * x * x, x => 3.4 * Math.pow(1 - Math.pow(Math.abs(x), 3.4), .5) + .2, .0012, "#FFFDF4");
      for (const s of [1, -1]) o.trait(Array.from({ length: 6 }, (_, k) => { const x = k / 5; return [s * (25 + 15 * x), -9.5 - 2.2 * x + 1.5 * Math.sin(x * PI), 3.6 * Math.pow(Math.sin(PI * (.08 + .84 * x)), .5)]; }), .0034, "#FFFDF4", "marque"); } },
    pansement: { nom: "Pansement", lieu: "nez", faire(o, N) { const y = x => -5 + 1.2 * x - .8 * x * x, h = x => 3.3 * Math.pow(1 - Math.pow(Math.abs(x), 14), .5) + .1; surNez(o, N, 13, y, h, .0012, "#F6DDB4"); surNez(o, N, 4.4, x => y(x * 4.4 / 13), () => 2.9, .0019, "#DDA873"); } },
    boucle: { nom: "Boucles d'oreilles", lieu: "oreilles", faire(o, N, lobes) { for (const [s, p] of lobes) o.piece(new THREE.TorusGeometry(.0072, .0017, 4, 10 * o.fin).rotateY(PI / 2 - s * .35).translate(p.x + s * .0012, p.y - .0050, p.z), "#F2B632", "boucle"); } },
  };

  // les pommettes : à peine plus roses que la peau
  const joues = o => { if (window.JOUES_ROSES !== true) return; const c = o.melange(o.peau, "#E5533F", .17); for (const s of [1, -1]) o.tache(ovale(s * 35, -16.5, 8, 6.2, 14), .0014, c, "joue"); };
  return { YEUX, BOUCHES, NEZ, OREILLES, BARBES, MARQUES, nez, oreille, sourcils, joues, HUMEURS };
})();
window.VISAGES = VISAGES;
