/* ============ le visage : le nez, les oreilles, les yeux, les sourcils, la bouche, les joues ============
   (25/12, Kiki : « le nez est mal fait, les oreilles sont mal faites, les expressions sont mal faites, c'est pas très fun ») Un visage de
   bande dessinée : un vrai nez rond, des oreilles à ourlet, de grands yeux nets, une bouche et des sourcils qui jouent ensemble.
     YEUX      oeil(o, s) dessine l'œil du côté s
     SOURCILS, BOUCHES   faire(o) les dessine ; reserve : pas proposée au vestiaire
     NEZ, OREILLES   des mesures, une seule fabrique ; BARBES, MARQUES (taches de rousseur, pansement…)   faire(o) les pose
   Tout est en degrés sur la tête (gabarit.js : lon 0 = le milieu du visage, lat 90 = le sommet). Repères : yeux ±18.2 / 1, sourcils 16, bout du nez -13,
   bas du nez -21, bouche -33, menton -55, oreilles ±94 / -4. L'établi o (figurine.js) : T la tête, peauVue la peau telle qu'elle est
   dessinée (des facettes : ce qui est peint à plat s'y pose, à un ou deux millimètres), tache et trait (peindre à plat), nappe, relief, mettre, piece. fin : 1 en jeu, 2 au vestiaire. */
const VISAGES = (function () {
  "use strict";
  const PI = Math.PI, D = PI / 180, ENCRE = "#1B1722", BLANC = "#FBF6E9", LANGUE = "#E07A78";
  const lis = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  // un ovale : n coins, coupé en haut à la hauteur h (une paupière) ; carre : 2 un ovale, plus : des coins plus pleins
  const ovale = (x, y, rx, ry, n = 14, q = {}) => Array.from({ length: n }, (_, k) => { const a = 2 * PI * (k + .5) / n, c = Math.cos(a), s = Math.sin(a), e = 2 / (q.carre || 2), px = Math.sign(c) * Math.pow(Math.abs(c), e), py = Math.sign(s) * Math.pow(Math.abs(s), e);
    return [x + rx * px, Math.min(q.h ?? 99, y + ry * py * (py < 0 ? q.bas || 1 : 1))]; });

  /* ---------- le nez : l'arête, le bout rond, les deux ailes ; une seule surface, avec ses vraies normales, bordée d'un contour net ----------
     arete : [sa hauteur en haut, ce qu'elle gagne vers le bas, sa largeur, où elle commence] ; bosse : [où, combien] ; bout : [où, son rayon, combien il sort] ;
     ailes : [leur écart, où, leur rayon] ; fondu : comme les trois se mêlent (plus petit : plus doux). Tout en mètres, à plat sur le visage : 0 = entre les yeux, -.0275 = le bout. */
  const NEZ = {
    rond: { nom: "Rond", arete: [.003, .0125, .0085, .021], bout: [-.0275, .0178, 1.42], ailes: [.0155, -.0330, .0098] },
    petit: { nom: "Petit", arete: [.0015, .0065, .0070, .014], bout: [-.0262, .0142, 1.28], ailes: [.0118, -.0300, .0074] },
    retrousse: { nom: "Retroussé", arete: [.0040, .0085, .0082, .026], bosse: [-.0100, -.0026], bout: [-.0238, .0138, 1.52], ailes: [.0116, -.0305, .0080] },
    droit: { nom: "Droit", arete: [.0062, .0122, .0112, .028], bout: [-.0285, .0146, 1.46], ailes: [.0128, -.0335, .0090] },
    busque: { nom: "Busqué", arete: [.0052, .0118, .0115, .027], bosse: [-.0075, .0040], bout: [-.0318, .0148, 1.40], ailes: [.0130, -.0352, .0092] },
    large: { nom: "Large", arete: [.0040, .0092, .0140, .021], bout: [-.0278, .0178, 1.20], ailes: [.0172, -.0318, .0118], fondu: 2 },
  };
  const RX = .112, RY = .119;   // la courbure du visage à cet endroit : des degrés aux mètres
  function reliefNez(q) {
    const cap = (d2, r) => d2 < r * r ? Math.sqrt(r * r - d2) : 0, [a0, a1, l, h0] = q.arete, [yb, rb, kb] = q.bout, [xa, ya, ra] = q.ailes, [y1, b1] = q.bosse || [0, 0], m = q.fondu || (q === NEZ.rond ? 3 : 2.5);   // m : comme les trois formes se fondent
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

  /* ---------- l'oreille (refaite le 29/12, Kiki : « moche, pas réaliste » ; avant, deux ovales l'un dans l'autre) ----------
     Son vrai contour, puis son relief : l'ourlet qui fait le tour par le haut et s'efface au lobe, le pli en dedans, la conque creuse, la petite languette devant.
     taille ; ouvre : de combien elle s'écarte de la tête vers l'arrière ; courbe : son bord revient vers la tête (sinon elle fait un cornet : « on dirait Shrek », Kiki, 30/12) ; rend le trou du lobe (la boucle d'oreille y passe) */
  const OREILLES = { normales: { nom: "Normales", taille: 1, ouvre: .30 }, petites: { nom: "Petites", taille: .84, ouvre: .24 }, grandes: { nom: "Grandes", taille: 1.18, ouvre: .34 }, decollees: { nom: "Décollées", taille: 1, ouvre: .80, courbe: 10 } };
  const PAVILLON = [[19.5, 9], [19.8, 20], [14, 30], [4, 34], [-5.5, 30.5], [-10, 21], [-10.2, 9], [-9.8, -3], [-9.6, -14], [-8.4, -24.5], [-3, -30.5], [4, -27], [9.6, -17], [15.4, -5]], CONQUE = [-1, -2];   // en millimètres : vers l'arrière, vers le haut
  const cloche = (x, m, l) => Math.exp(-Math.pow((x - m) / l, 2));
  function oreille(o, s) {
    const q = OREILLES[o.f.oreilles] || OREILLES.normales, R = o.repere(o.T(s * 95, -4, -.001)), K = o.fin, N = PAVILLON.length * K, F = new o.Fabrique(), chaud = o.melange(o.peau, "#E4573D", .10), creux = o.melange(o.assombrir(o.peau, .84), "#B8432E", .26), mi = o.melange(chaud, creux, .5);
    const pt = (b, y, z) => { b = (b + .13 * y) * .001 * q.taille; y *= .001 * q.taille; return o.V(s * b, y, .005 + q.ouvre * ((b + .015 * q.taille) - (q.courbe || 0) * Math.pow(b + .015 * q.taille, 2)) + z * q.taille).applyMatrix4(R); };
    const relief = (t, a) => { const ourlet = lis(-66, -18, a) * lis(160, 126, a), pli = lis(-72, -38, a) * lis(106, 66, a), devant = Math.exp(-Math.pow((180 - Math.abs(a - 8)) / 24, 2)), lobe = lis(-52, -74, a) * lis(-150, -122, a);
      return -.0065 * lis(.50, .16, t) + ourlet * (.0052 * cloche(t, .90, .085) - .0012 * cloche(t, .73, .07)) + pli * .0046 * cloche(t, .55, .10) + devant * .0052 * cloche(t, .62, .20) + lobe * .0036 * cloche(t, .74, .24) + .0012; };
    const TS = K > 1 ? [.20, .34, .45, .55, .65, .73, .82, .90, .96, 1] : [.30, .55, .73, .90, 1], G = [[pt(...CONQUE, relief(0, 0))]];
    const bord = Array.from({ length: N }, (_, k) => { const n = PAVILLON.length, i = Math.floor(k / K), t = (k % K) / K, [z, a, b, c] = [-1, 0, 1, 2].map(d => PAVILLON[(i + d + n) % n]); return [0, 1].map(j => .5 * (2 * a[j] + (b[j] - z[j]) * t + (2 * z[j] - 5 * a[j] + 4 * b[j] - c[j]) * t * t + (3 * a[j] - z[j] - 3 * b[j] + c[j]) * t * t * t)); });
    for (const t of TS) G.push(bord.map(([b, y]) => { const x = b - CONQUE[0], h = y - CONQUE[1]; return pt(CONQUE[0] + x * t, CONQUE[1] + h * t, relief(t, Math.atan2(h, x) / D)); }));
    G.push(bord.map(([b, y]) => pt(b * .97, y * .985, -.0022)), bord.map(([b, y]) => pt(b * .62, y * .72, -.018)));   // l'arrière, jusqu'à la tête
    const dehors = o.V(0, 0, 1).transformDirection(R), J = TS.length, couleur = j => !j || TS[j - 1] < .4 ? creux : j <= J && TS[j - 1] < .5 ? mi : chaud;
    const S = G.map((L, j) => L.map((p, k) => { if (!j) return { p, n: dehors, os: "head", coupe: 2, col: creux }; const a = G[j - 1][k] || G[0][0], b = G[Math.min(G.length - 1, j + 1)][k], n = b.clone().sub(a).cross(L[(k + 1) % N].clone().sub(L[(k + N - 1) % N])).normalize(); if (n.dot(j <= J ? dehors : p.clone().sub(G[0][0])) < 0) n.negate(); return { p, n, os: "head", coupe: 2, col: couleur(j) }; }));
    for (let k = 0; k < N; k++) { const l = (k + 1) % N; F.tri(S[0][0], S[1][k], S[1][l], creux, dehors, true); for (let j = 1; j < S.length - 1; j++) F.quad(S[j][k], S[j][l], S[j + 1][l], S[j + 1][k], chaud, S[j][k].n.clone().add(S[j + 1][l].n), true); }
    o.mettre(F.fin(), "oreille", { appui: "libre" });
    return pt(-1.5, -25.8, .0012);   // dans l'épaisseur du lobe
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
    // celle qui va avec une barbe : ses pointes y descendent, au coin de la bouche
    souple: { n: 9, chemin: x => [20.5 * x, -26.4 - 1.8 * Math.sin(x * PI * .8) - 9.2 * Math.pow(plus(x), 2.6)], ep: x => 3.3 * (.74 + .26 * lis(0, .22, x)) * (1 - .25 * lis(.5, 1, x)), h: x => .0130 * Math.pow(1 - x * .82, .6) * (.8 + .2 * lis(0, .2, x)) },
    // celle du bouc : plus mince, ses pointes finissent dans les branches du bouc sans en déborder (Kiki, 30/12)
    bouc: { n: 9, chemin: x => [17.6 * x, -26.8 - 1.5 * Math.sin(x * PI * .8) - 8.6 * Math.pow(plus(x), 2.4)], ep: x => 2.9 * (.76 + .24 * lis(0, .22, x)) * (1 - .30 * lis(.5, 1, x)), h: x => .0100 * Math.pow(1 - x * .80, .6) * (.8 + .2 * lis(0, .2, x)) },
    crayon: { n: 6, chemin: x => [2.4 + 13.6 * x, -27.4 - 3.2 * x * x], ep: x => 1.15 * Math.pow(plus(1 - Math.pow(x, 3)), .6) + .15, h: () => .0022 },
    brosse: { n: 7, droit: true, chemin: x => [15 * x, -26.8 - 1.5 * x * x], ep: x => 4 * Math.pow(plus(1 - Math.pow(x, 7)), .5) * (.86 + .14 * lis(0, .2, x)) + .1, h: x => .0115 * Math.pow(plus(1 - Math.pow(x, 5)), .5) * (.84 + .16 * lis(0, .25, x)) + .001 },
    guidon: { n: 16, chemin: x => { const t = x / .56; if (t < 1) return [21 * t, -26.2 - 4 * Math.sin(t * PI / 2)]; const a = (-90 + 285 * (x - .56) / .44) * D, r = 4.6 - 1.5 * (x - .56) / .44; return [21 + r * Math.cos(a), -25.6 + r * Math.sin(a)]; }, ep: x => 3.3 * (.74 + .26 * lis(0, .14, x)) * (1 - .74 * lis(.12, .6, x)) * (1 - .45 * lis(.7, 1, x)), h: x => .0125 * (1 - .52 * lis(.1, .7, x)) },
    tombante: { n: 14, chemin: x => { const L = [[0, -26.4], [9, -27.2], [15.8, -30.2], [18.8, -36.8], [20, -45], [22.4, -53.5]], t = x * 5, i = Math.max(0, Math.min(4, Math.floor(t))), k = t - i, z = L[Math.max(0, i - 1)], a = L[i], b = L[i + 1], c = L[Math.min(5, i + 2)]; return [0, 1].map(q => .5 * (2 * a[q] + (b[q] - z[q]) * k + (2 * z[q] - 5 * a[q] + 4 * b[q] - c[q]) * k * k + (3 * a[q] - z[q] - 3 * b[q] + c[q]) * k * k * k)); }, ep: x => 3.6 * (.76 + .24 * lis(0, .18, x)) * (1 - .30 * lis(.3, .7, x)) * Math.pow(plus(1 - Math.pow(x, 4)), .8) + .05, h: x => .0135 * (1 - .35 * x) * Math.pow(plus(1 - Math.pow(x, 5)), .6) - .0012 * x },
  };
  /* la barbe pleine : elle part de la patte, sous les cheveux (le même bord devant, à 64 degrés ; plus mince qu'eux tout en haut), et suit la mâchoire jusqu'au menton */
  const PATTE = [[57, -12.5], [62, -7], [64.5, 2], [66.5, 13], [86, 15]];
  const BORD = o => o.douce([[0, -40.5], [11, -40], [18, -35.5], [27, -29.5], [42, -21], ...PATTE]), BAS = o => o.douce([[0, -90], [44, -86], [64, -56], [76, -32], [86, -8]]);
  const sousCheveux = (e, lat) => e + (.0052 - e) * lis(0, 12, lat);
  function pleine(o) {
    const bord = BORD(o), bas = BAS(o), E = (u, lat) => { const a = Math.abs(u); return sousCheveux((.012 + .004 * lis(-40, -60, lat) + .0016 * Math.cos(u * .42) * lis(-36, -56, lat)) * (.35 + .65 * lis(bord(a) + 1, bord(a) - 9, lat)), lat) * (.35 + .65 * lis(86, 77, a)); };
    o.mettre(o.nappe(o.relief(o.T, E, .8, .8), { u0: -86, u1: 86, nu: 30, haut: u => bord(Math.abs(u)), bas: u => bas(Math.abs(u)), nv: 7, eps: 0, fond: (u, v) => -E(u, v), col: o.f.cheveux, lisse: true, muet: true }), "barbe"); lame(o, LAMES.souple);
  }
  const morceau = (o, E, q) => o.mettre(o.nappe(o.relief(o.T, E, .8, .8), Object.assign({ eps: 0, fond: (u, v) => -E(u, v) - .001, col: o.f.cheveux, lisse: true, muet: true }, q)), "barbe");
  // sous : l'épaisseur de poils sous la mentonnière d'un casque
  const BARBES = {
    aucune: { nom: "Aucune" },
    ombre: { nom: "Trois jours", faire(o) { const L = 540 / 7, h = o.douce([[0, -24], [12, -24], [22, -26], [34, -21], [52, -9], [64, 6], [78, 14]]), b = BAS(o);   // peinte sur la peau, ses colonnes sur celles du visage ; la bouche passe dessus (figurine.js, leve). Elle naît de la peau, sans bord
      const T4 = [0, 1, 2, 3, 4, 5].map(k => o.melange(o.peau, o.melange(o.assombrir(o.f.cheveux, .5), "#33405A", .55), .27 * k / 5)), f = (u, v, e) => { const a = Math.abs(u), k = Math.max(lis(1, 11, h(a) - v), 0) * lis(-1, 9, v - b(a)) * lis(L, L - 11, a); return Object.assign(o.peauVue(u, v, e), { col: T4[Math.round(5 * k)] }); };
      o.mettre(o.nappe(f, { u0: -L, u1: L, nu: 24, haut: u => h(Math.abs(u)), bas: u => b(Math.abs(u)), nv: 14, eps: .0024, bords: false, col: T4[5], lisse: true, muet: true }), "joue", { appui: "libre" }); } },
    courte: { nom: "Courte", sous: .02, faire: pleine },
    /* le bouc fait le tour de la bouche : moustache, coins et menton d'un seul tenant, pareil des deux côtés, quelle que soit la bouche (Kiki, 29/12 : « avec la bouche de travers, ça fait bizarre ») */
    bouc: { nom: "Bouc", sous: .02, faire(o) { const h = o.douce([[0, -38.4], [2.6, -39], [6, -42.6], [10, -42.4], [14, -38.6], [17, -35.4], [20.5, -35.6]]), b = o.douce([[0, -78], [8, -74], [14, -63], [18, -50], [20.5, -36]]);
      const E = (u, lat) => { const a = Math.abs(u); return (.0085 + .022 * lis(-46, -70, lat) * (1 - Math.pow(a / 20.5, 2)) + .0010 * Math.cos(u * .8)) * (.4 + .6 * lis(h(a) + 1, h(a) - 6, lat)) * (.45 + .55 * lis(20.5, 14, a)) * (.35 + .65 * lis(b(a), b(a) + 9, lat)); };
      morceau(o, E, { u0: -20.5, u1: 20.5, nu: 16, haut: u => h(Math.abs(u)), bas: u => b(Math.abs(u)), nv: 7 }); lame(o, LAMES.bouc); } },
    favoris: { nom: "Favoris", faire(o) { const h = o.douce([[51, -21], ...PATTE]), b = o.douce([[51, -25], [57, -34], [66, -39], [76, -36], [86, -18]]);
      const E = (u, lat) => { const a = Math.abs(u); return sousCheveux((.0110 + .0008 * Math.cos(u * .9)) * (.4 + .6 * lis(h(a) + 1, h(a) - 7, lat)), lat) * (.35 + .65 * lis(51, 58, a)) * (.35 + .65 * lis(86, 77, a)) * (.4 + .6 * lis(b(a), b(a) + 9, lat)); };
      for (const s of [1, -1]) morceau(o, E, { u0: s > 0 ? 51 : -86, u1: s > 0 ? 86 : -51, nu: 10, haut: u => h(Math.abs(u)), bas: u => b(Math.abs(u)), nv: 7 }); } },
    fine: { nom: "Fine", faire: o => lame(o, LAMES.crayon) },
    moustache: { nom: "En crocs", faire: o => lame(o, LAMES.crocs) },
    brosse: { nom: "En brosse", faire: o => lame(o, LAMES.brosse) },
    guidon: { nom: "En guidon", faire: o => lame(o, LAMES.guidon) },
    gauloise: { nom: "Gauloise", faire: o => lame(o, LAMES.tombante) },
  };

  /* ---------- la patte des visages (29/12, la ligne « blasé » choisie par Kiki : des visages marqués, qui font passer une émotion) ----------
     Tout est tracé par des courbes douces qui passent par quelques points [x, y, épaisseur], en degrés ; deux fois moins de coins en jeu qu'au vestiaire. Un pli de la peau est de la
     couleur de la peau, plus chaude et plus foncée : jamais noir, jamais rouge. Les yeux, les sourcils et la bouche se choisissent chacun de leur côté : tout doit aller avec tout. */
  const doux = (P, n) => { const R = [], N = P.length;
    for (let i = 0; i < N - 1; i++) { const z = P[Math.max(0, i - 1)], a = P[i], b = P[i + 1], c = P[Math.min(N - 1, i + 2)]; for (let k = 0; k < n; k++) { const t = k / n; R.push(a.map((_, q) => .5 * (2 * a[q] + (b[q] - z[q]) * t + (2 * z[q] - 5 * a[q] + 4 * b[q] - c[q]) * t * t + (3 * a[q] - z[q] - 3 * b[q] + c[q]) * t * t * t))); } }
    R.push(P[N - 1]); return R; };
  const ligne = (o, L, col, nom = "bouche", eps = .003, n = o.fin > 1 ? 5 : 2) => o.trait(doux(L, n).map(([x, y, e]) => [x, y, Math.max(.12, e)]), eps, col, nom);
  const clarte = o => { const n = parseInt(o.peau.slice(1), 16); return .3 * (n >> 16) + .59 * (n >> 8 & 255) + .11 * (n & 255); };
  const PLIS = [.16, .26, .44, .6, .78];   // cinq forces de pli, pas une de plus : les cyclistes qu'on croise n'ont que 64 teintes chacun (atelier/adversaires.py)
  const creux = (o, f) => { const k = PLIS.reduce((a, b) => Math.abs(b - f) < Math.abs(a - f) ? b : a); return clarte(o) < 110 ? o.melange(o.peau, "#1A0B08", k * .85) : o.melange(o.peau, "#7A3A2A", k); };
  const levre = o => clarte(o) < 80 ? "#C27C6E" : clarte(o) < 110 ? "#2E1012" : "#4A1A20";   // une bouche qui se lit sur toutes les peaux

  /* ---------- les yeux ----------
     cx, cy : son milieu ; r : sa demi-largeur ; haut(x), bas(x) : ses bords, x de -1 (le nez) à 1 (la tempe) ; plein : l'œil sous la paupière quand elle tombe ; creuse, fonce : la paupière,
     jusqu'où elle monte, de combien elle est plus foncée ; ombre : celle de la paupière sur le blanc ; iris : [x, y, rx, ry] ; cil : le trait du haut ; plis : [ses points, sa force] */
  const amande = (h, p) => x => h * Math.pow(Math.max(0, 1 - x * x), p);
  const rond = (x, y, rx, ry, n) => Array.from({ length: n }, (_, k) => { const a = 2 * PI * (k + .5) / n; return [x + rx * Math.cos(a), y + ry * Math.sin(a)]; });
  const oeil = q => (o, s) => {
    const N = o.fin > 1 ? 18 : 10, n = o.fin > 1 ? 28 : 14, X = Array.from({ length: N + 1 }, (_, k) => -Math.cos(PI * k / N)), I = X.slice(1, -1).reverse(), P = L => L.map(([x, y, ...e]) => [s * (q.cx + x), q.cy + y, ...e]), au = y => [s * q.cx, q.cy + y], r = q.r;
    const H = x => Math.max(q.bas(x), Math.min(q.haut(x), q.plein ? q.plein(x) : 99)), coupe = L => L.map(([x, y]) => { const u = Math.max(-1, Math.min(1, x / r)); return [x, Math.max(q.bas(u), Math.min(H(u), y))]; });
    o.tache(P([...X.map(x => [x * (r + .5), Math.max(q.creuse(x), q.haut(x))]), ...I.map(x => [x * (r + .3), q.haut(x) - .4])]), .0018, creux(o, q.fonce), "oeil", au((q.creuse(0) + q.haut(0)) / 2));
    o.tache(P([...X.map(x => [x * r, H(x)]), ...I.map(x => [x * r, q.bas(x)])]), .0024, BLANC, "oeil", au((H(0) + q.bas(0)) / 2));
    o.tache(P([...X.map(x => [x * r, H(x)]), ...I.map(x => [x * r, Math.max(q.bas(x), H(x) - q.ombre * Math.sqrt(1 - x * x))])]), .0030, o.melange(BLANC, "#5B6B8C", .38), "oeil", au(H(0) - q.ombre / 2));
    const [ix, iy, rx, ry] = q.iris;
    o.tache(P(coupe(rond(ix, iy, rx, ry, n))), .0040, o.assombrir(o.f.iris, .55), "iris"); o.tache(P(coupe(rond(ix, iy, rx * .8, ry * .8, n))), .0048, o.f.iris, "iris");
    o.tache(P(coupe(rond(ix, iy, q.pupille, q.pupille, n - 4))), .0064, ENCRE, "pupille"); o.tache(P(rond(ix - 1.3, iy + q.reflet, .78, .78, 8)), .0074, "#FFFFFF", "reflet");
    ligne(o, P(q.cil), ENCRE, "paupiere", .0084); for (const [L, k] of q.plis) ligne(o, P(L), creux(o, k), "paupiere", .0084);
  };
  const YEUX = {
    fatigues: { nom: "Fatigués", oeil: oeil({ cx: 18.2, cy: 1.2, r: 9.2, haut: x => 1.9 - 1.1 * x - x * x, plein: x => 9 * Math.sqrt(1 - x * x) + .2, bas: amande(-6.4, .55), creuse: amande(8, .55), fonce: .26, ombre: 1.5, iris: [-1, -.9, 4.2, 4.4], pupille: 1.9, reflet: 1.2,
      cil: [[-9.6, 1, .6], [-5, 2.7, 1.7], [1, 2, 2.1], [6, .5, 2], [10.6, -1.9, .7]],
      plis: [[[[-7.6, 6.6, .2], [-2, 8.7, .8], [4.5, 7.8, .8], [9.6, 3.6, .2]], .62], [[[-7.6, -4.8, .2], [0, -6.8, .7], [8.2, -4.2, .2]], .75], [[[-8.2, -7.4, .2], [-3, -10.6, 1.1], [3, -10.8, 1.1], [8.4, -8, .2]], .46], [[[-4.2, -13, .2], [1.5, -13.8, .8], [6.4, -11.9, .2]], .34]] }) },
    normaux: { nom: "Normaux", oeil: oeil({ cx: 18.2, cy: 1, r: 9, haut: amande(4.5, .55), bas: amande(-5.5, .6), creuse: amande(7.2, .6), fonce: .16, ombre: 1.4, iris: [-.8, -.1, 4.1, 4.3], pupille: 1.85, reflet: 1.5,
      cil: [[-9.4, -.1, .5], [-6.2, 3.5, 1.5], [-.5, 4.8, 2], [5.6, 3.5, 2], [10.3, -.4, .6]],
      plis: [[[[-6.8, 6.2, .2], [-.6, 8, .8], [5.4, 6.6, .8], [9.8, 3, .2]], .54], [[[-7, -4.1, .2], [0, -5.9, .6], [7.8, -3.6, .2]], .7], [[[-5.8, -8, .2], [-.6, -9.2, .7], [4.6, -8.6, .2]], .26]] }) },
    percants: { nom: "Perçants", oeil: oeil({ cx: 18.4, cy: .8, r: 9.4, haut: x => 2.5 + .9 * x - 1.2 * x * x, plein: x => amande(7, .55)(x) - .6 * (1 - x), bas: x => amande(-3.9, .6)(x) - .5 * (1 - x), creuse: x => amande(5.4, .6)(x) + .5 * x, fonce: .22, ombre: 1.3, iris: [-1, -.6, 3.9, 4.1], pupille: 1.75, reflet: 1.2,
      cil: [[-9.8, -1.6, .5], [-6.4, 1.2, 1.7], [-.6, 2.7, 2.2], [5.4, 2.9, 2.2], [10.6, 1.2, .7]],
      plis: [[[[-6.4, 4.4, .2], [0, 6.2, .8], [6, 6, .8], [10.4, 3.6, .2]], .55], [[[-7.4, -4.2, .2], [0, -4.9, .8], [8.4, -1.8, .2]], .8], [[[-7.8, -6.2, .2], [-2.4, -8.2, 1], [4.4, -7.4, .2]], .42]] }) },
    malicieux: { nom: "Malicieux", oeil: oeil({ cx: 18.2, cy: 1, r: 9, haut: amande(4.9, .6), bas: x => -1.7 - .5 * x + 1.5 * x * x, plein: amande(9, .5), creuse: amande(6.9, .6), fonce: .16, ombre: 1.4, iris: [-.4, .5, 4.1, 4.3], pupille: 1.85, reflet: 1.4,
      cil: [[-9.4, -.6, .5], [-6, 3.8, 1.5], [-.5, 5.2, 1.9], [5.4, 3.8, 1.9], [10.2, -.9, .6]],
      plis: [[[[-6.6, 6.2, .2], [-.6, 8.1, .8], [5.4, 6.6, .8], [9.8, 3, .2]], .5], [[[-8.2, -1.2, .3], [-1, -2.1, 1], [8.2, -1.2, .3]], .8], [[[-7.6, -4.6, .2], [-1, -6.4, 1.2], [7.6, -4.4, .2]], .46], [[[11.8, .4, .15], [14.2, 1.6, .8], [16.4, 3.6, .15]], .42], [[[11.8, -1.8, .15], [14.4, -2.2, .8], [17, -1.8, .15]], .42]] }) },
  };

  /* ---------- les sourcils : le gauche, puis le droit s'il est différent ; du nez vers la tempe ---------- */
  const encreSourcil = o => o.assombrir(o.f.cheveux, .62);
  const paire = (G, D = G) => o => { for (const [s, L] of [[1, G], [-1, D]]) ligne(o, L.map(([x, y, e]) => [s * x, y, e]), encreSourcil(o), "sourcil", .0095, o.fin > 1 ? 5 : 3); };
  const EPAIS = paire([[6.6, 13.2, 2.4], [8.4, 14.2, 4.9], [14, 15.6, 5.9], [20.5, 16, 5.5], [26.5, 14, 4], [31.5, 10, 1.4]]);
  const SOURCILS = {
    leve: { nom: "Un sourcil levé", faire: paire([[7.8, 14.2, 1.2], [9.4, 15.8, 3], [13, 18.6, 3.9], [19, 20.8, 3.7], [25, 19.2, 2.9], [30, 15.2, 1.2]], [[7.6, 11.2, 1.4], [9.2, 11.8, 3.2], [13.5, 13.2, 3.9], [20, 13.8, 3.6], [26, 12, 2.7], [30.5, 8.8, 1.1]]) },
    normaux: { nom: "Normaux", faire: paire([[8, 13.6, 1.2], [9.6, 14.6, 2.9], [14, 16.4, 3.6], [20, 17.2, 3.3], [25.6, 15.6, 2.4], [30, 12.4, .9]]) },
    fronces: { nom: "Froncés", faire: paire([[6.4, 9.6, 1.4], [8.2, 10.6, 3.6], [13.5, 13.2, 4], [20, 15.6, 3.5], [26, 15.8, 2.5], [30.6, 13.6, .8]]) },
    epais: { nom: "Broussailleux", faire(o) { EPAIS(o); for (const s of [1, -1]) for (const [x, y, a, b] of [[8.4, 15, 9.4, 19], [13, 17, 16.4, 19.9], [19.4, 17.4, 23.6, 19.2], [25.4, 14.8, 30, 15.6]]) o.trait([[s * x, y, 3], [s * (x + a) / 2, (y + b) / 2, 1.7], [s * a, b, .15]], .0095, encreSourcil(o), "sourcil"); } },   // et quelques poils qui partent vers la tempe
  };

  /* ---------- la bouche ---------- */
  const menton = (o, y) => ligne(o, [[-4.6, y + 1, .2], [0, y, 1.3], [4.8, y + 1.2, .2]], creux(o, .42));
  const pli = (o, s, L, k = .6) => ligne(o, L.map(([x, y, e]) => [s * x, y, e]), creux(o, k));   // au coin de la bouche, du côté s
  const fossettes = (o, l, y) => { for (const s of [1, -1]) pli(o, s, [[l + 1.2, y + 2.2, .2], [l + 3.2, y - .6, 1], [l + 2.8, y - 3.8, .2]]); };
  const ouverte = (o, l, haut, creuse) => {   // une bouche ouverte en demi-lune : le fond, la langue, les dents du haut
    const n = 9, H = x => haut + 1.7 * x * x, X = Array.from({ length: n }, (_, k) => -1 + 2 * k / (n - 1)), Bas = x => H(x) - creuse * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(x), 2.3)), .62);
    o.tache([...X.map(x => [l * x, H(x)]), ...X.slice(1, -1).reverse().map(x => [l * x, Bas(x)])], .003, "#4A1A20", "bouche", [0, haut - creuse * .4]);
    const m = X.slice(2, -2); o.tache([...m.map(x => [l * x * .92, Math.max(Bas(x) + .9, haut - creuse + creuse * .42 * (1 - Math.pow(x / .62, 2)))]), ...m.slice().reverse().map(x => [l * x * .92, Bas(x) + .7])], .004, LANGUE, "langue");
    const d = X.slice(1, -1); o.tache([...d.map(x => [l * x * .97, H(x) - .15]), ...d.slice().reverse().map(x => [l * x * .95, Math.max(H(x) - creuse * .34, Bas(x) + .2)])], .0045, BLANC, "dents", [0, haut - creuse * .14]);
    fossettes(o, l, haut + 1.7); };
  const B = -33;
  const BOUCHES = {
    travers: { nom: "De travers", faire(o) { ligne(o, [[-13.4, -36, .9], [-9, -34.6, 1.5], [-2, -34.6, 1.7], [5, -34, 1.7], [10.5, -31.8, 1.5], [13.6, -29.2, .7]], levre(o)); pli(o, 1, [[13.6, -26, .2], [15.8, -28.6, 1], [15.6, -32, .2]]); pli(o, -1, [[13.6, -33.2, .2], [15.2, -36, .9], [14.4, -38.6, .2]]); menton(o, -40.2); } },
    neutre: { nom: "Neutre", faire(o) { ligne(o, [[-12.4, -33.5, .7], [-7, -34, 1.5], [0, -34.1, 1.7], [7, -33.8, 1.5], [12.4, -33, .7]], levre(o)); for (const s of [1, -1]) pli(o, s, [[13.6, -31.4, .2], [14.4, -33.4, .8], [13.8, -35.4, .2]], .5); menton(o, -39.8); } },
    souriante: { nom: "Petit sourire", faire(o) { ligne(o, [[-13.6, -31.6, .8], [-9.4, -33.6, 1.5], [-3, -34.5, 1.7], [4, -34.2, 1.7], [9.8, -32.6, 1.5], [13.6, -30.2, .7]], levre(o)); pli(o, 1, [[13.8, -26.8, .2], [15.8, -29.4, 1], [15.4, -32.6, .2]]); pli(o, -1, [[13.8, -28.4, .2], [15.6, -31, 1], [15.2, -34, .2]]); menton(o, -40); } },
    bourrue: { nom: "Bourrue", faire(o) { ligne(o, [[-13.6, -36.4, .8], [-9.6, -34.6, 1.6], [-3, -33.8, 1.8], [4, -33.8, 1.8], [9.8, -34.4, 1.6], [13.4, -35.8, .8]], levre(o)); for (const [s, d] of [[1, .4], [-1, 0]]) pli(o, s, [[14.4, -32.8 + d, .2], [16, -36 + d, 1], [15.4, -39.6 + d, .2]]);
      ligne(o, [[-7.4, -38.4, .2], [0, -37.6, 1.4], [7.6, -38.2, .2]], creux(o, .55)); ligne(o, [[-3.6, -43.4, .2], [0, -44, .8], [3.6, -43.4, .2]], creux(o, .3)); } },
    // celles des habitués de la route (atelier/adversaires.py), remises dans ce style ; pas encore au vestiaire : Kiki ne les a pas vues
    dents: { nom: "Grand sourire", reserve: true, faire(o) { ouverte(o, 13.5, -29.6, 12.5); } },
    langue: { nom: "Concentrée", reserve: true, faire(o) { ligne(o, [[-11.4, -33.6, .8], [-5, -34.9, 1.5], [3, -34.6, 1.7], [11.4, -32, .8]], levre(o)); o.tache([[3.6, -33.6], [6, -32.9], [9.2, -32], [10.2, -35], [9.4, -38.6], [7, -40.2], [4.4, -39], [3.2, -36.4]], .0042, LANGUE, "langue"); o.trait([[6.6, -34.2, .4], [6.8, -36, .7], [6.7, -37.6, .3]], .0052, "#B5484E", "langue"); fossettes(o, 11, B + .6); } },
    effort: { nom: "À fond", reserve: true, faire(o) { const c = "#8A6A62"; o.tache(ovale(0, B - 1.4, 12.5, 4.6, 16, { carre: 3 }), .003, "#4A1A20", "bouche"); o.tache(ovale(0, B - 1.4, 11.4, 3.7, 16, { carre: 3 }), .004, BLANC, "dents"); o.trait([[-11, B - 1.6, .7], [0, B - 1.9, .8], [11, B - 1.6, .7]], .005, c, "dents");
      for (const x of [-7, -2.4, 2.4, 7]) o.tache([[x - .28, B + 1.9], [x + .28, B + 1.9], [x + .28, B - 4.7], [x - .28, B - 4.7]], .005, c, "dents"); fossettes(o, 12, B + .6); } },
  };

  /* ---------- les petits détails, un par endroit (lieu) ; N : la surface du nez, lobes : le bas de chaque oreille qu'on voit ---------- */
  const MARQUES = {
    /* sur les pommettes et l'arête du nez, plus bas que les cernes (Kiki, 29/12 : « ça se superpose avec les cernes ») ; jamais pareilles des deux côtés */
    rousseur: { nom: "Taches de rousseur", lieu: "joues", faire(o, N) { const c = o.melange(o.peau, "#7A3416", .40);
      for (const [s, L] of [[1, [[29.5, -16, .85], [33.5, -12, .65], [37, -15.5, 1], [41.5, -11.5, .8], [31.5, -20.5, .7], [36, -20, .85], [41.5, -17.5, .7], [46, -14, .85], [26, -21, .6]]], [-1, [[28.5, -17.5, .7], [33, -14, .95], [36, -10.8, .6], [39.5, -14.5, .75], [32, -21, .85], [37.5, -19, .65], [43.5, -12.5, .95], [44, -17.5, .7]]]]) for (const [x, y, r] of L) o.tache(ovale(s * x, y, r * 1.15, r, 6), .0034, c, "marque");
      for (const [x, y, r] of [[-4.5, -5.5, .6], [2.8, -7.5, .75], [-1.2, -3, .55], [5.4, -4, .55]]) { const P = ovale(x, y, r * 1.2, r, 6).map(([u, v]) => N(u, v, .0006)), F = new o.Fabrique(), m = N(x, y, .0006); P.forEach((a, k) => F.tri(m, a, P[(k + 1) % 6], c, m.n, true)); F.coupe.fill(2); o.mettre(F.fin(), "marque", { appui: "libre" }); } } },
    /* un petit drapeau peint sur chaque joue : trois bandes égales, bien d'équerre, à peine penché comme la pommette */
    supporter: { nom: "Aux couleurs du maillot", lieu: "joues", faire(o) { const l = 4.7, h = 5.6; for (const s of [1, -1]) o.f.couleurs.slice(0, 3).forEach((c, k) => { const u0 = (s > 0 ? 28 : -28 - 3 * l) + k * l, m = s * (28 + 1.5 * l), y = u => -16.5 + .14 * s * (u - m);
      o.mettre(o.nappe(o.peauVue, { u0, u1: u0 + l, nu: 2, haut: u => y(u) + h, bas: u => y(u) - h, nv: 4, eps: .0016, bords: false, col: c, lisse: true, muet: true }), "marque", { appui: "libre" }); }); } },
    grain: { nom: "Grain de beauté", lieu: "bouche", faire(o) { o.tache(ovale(-20.5, -26.5, 1.25, 1.15, 8), .0034, o.melange(o.peau, "#2E1710", .82), "marque"); } },
    boucle: { nom: "Boucles d'oreilles", lieu: "oreilles", faire(o, N, lobes) { for (const [s, p] of lobes) o.piece(new THREE.TorusGeometry(.0078, .0015, 4, 12 * o.fin).rotateY(s * .75).translate(p.x, p.y - .0072, p.z), "#F2B632", "boucle"); } },
  };

  // les pommettes : à peine plus roses que la peau
  const joues = o => { if (window.JOUES_ROSES !== true) return; const c = o.melange(o.peau, "#E5533F", .17); for (const s of [1, -1]) o.tache(ovale(s * 35, -16.5, 8, 6.2, 14), .0014, c, "joue"); };
  return { YEUX, SOURCILS, BOUCHES, NEZ, OREILLES, BARBES, MARQUES, nez, oreille, joues };
})();
window.VISAGES = VISAGES;
