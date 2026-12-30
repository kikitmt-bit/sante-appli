/* ============ ce qui va sur la tête : les couvre-chefs et les lunettes ============
   Le casque de foot US est dans figurine.js ; les autres casques et toutes les lunettes sont ici (Kiki a tout trié le 29/12, puis tout a été refait). Une pièce = un bloc.
     nom, faire(o)     sa fabrication ; elle rend sa coque et son bord : l'élastique d'un masque passe par-dessus
     bord              où il s'arrête, en [côté, hauteur] (degrés : 0 devant, 90 l'oreille, 180 derrière) : les cheveux ne sont faits qu'en dessous
     cheveux           vrai : la coiffure reste entière (un bandeau) ; oreilles : vrai s'il les couvre (elles ne sont pas faites)
     couleur           sa couleur tant qu'on n'en a pas choisi une (le crème du casque de base n'irait pas)
     elastique         la hauteur où passe l'élastique de ces lunettes : les mèches du dégradé s'arrêtent dessus
   o, l'établi (figurine.js) : T la tête, coque, aContenir, dome, ruban, sangles, nappe, balayer ; hc la couleur du chapeau, c1 c2 c3 celles du haut.
   Après chaque retouche : tests/habits.py et tests/poids.py. */
const CHAPEAUX = (function () {
  "use strict";
  const PI = Math.PI, D = PI / 180, NOIR = "#1C1C22";
  const lis = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const paires = f => { for (const s of [1, -1]) f(s); };
  /* une coque à nervures : des colonnes parallèles d'avant en arrière (U, leur écart au milieu de la tête, en degrés), des rangées du bord du front au bord de la nuque (t, de 0 à 1).
     Les aérations y sont creusées pour de vrai : files = [[milieu, demi-largeur, [[début, fin], …]], …] (de 0 à 1), des deux côtés. */
  function nervures(o, S, b, { files, N, creux, col, serre }) {
    const F = (U, v, e) => { const u = U * D, w = v * D, [lo, la] = o.angles(o.V(Math.sin(u), Math.cos(u) * Math.sin(w), Math.cos(u) * Math.cos(w))); return S(lo, la, e); };
    const dedans = (U, v) => { const u = U * D, w = v * D, [lo, la] = o.angles(o.V(Math.sin(u), Math.cos(u) * Math.sin(w), Math.cos(u) * Math.cos(w))); return la - b(lo); };
    const Um = 90 - b(90) - .05, bout = (U, sens) => { let a = 90, z = 90 + sens * 130; for (let k = 0; k < 26; k++) { const m = (a + z) / 2; if (dedans(U, m) > 0) a = m; else z = m; } return a; };
    // où une colonne touche le bord, devant et derrière : cherché tous les degrés, le même des deux côtés, puis lu entre deux (chercher pour chaque point tenait la page 80 ms de plus)
    const bouts = new Map(), pile = U => { if (!bouts.has(U)) bouts.set(U, [bout(U, -1), bout(U, 1)]); return bouts.get(U); };
    const ends = U => { U = Math.abs(U); const k = Math.floor(U); if (k === U || k + 1 > Um - 5) return pile(U); const A = pile(k), Z = pile(k + 1), x = U - k; return [A[0] + (Z[0] - A[0]) * x, A[1] + (Z[1] - A[1]) * x]; };
    files = files.map(([c, l, L]) => [c, l, L.map(q => q.map(t => Math.round(t * N)))]);
    const ou = (U, t) => { const [a, z] = ends(U); return a + (z - a) * t; }, T = Array.from({ length: N + 1 }, (_, j) => j / N);
    const serrer = t => 1 - serre[0] * lis(.45, 0, t) - serre[1] * lis(.5, 1, t);
    // les colonnes d'un côté, à chaque rangée : [U, creux (m), penchant de la normale vers le creux]
    const demi = j => { const t = T[j], k = serrer(t), L = [[0, 0, 0]];
      for (const [c, l, vents] of files) { const q = vents.find(([a, z]) => j >= a && j <= z), x = q ? (j - q[0]) / (q[1] - q[0]) : 0, w = l * (.10 + .90 * Math.pow(Math.sin(PI * (q ? Math.pow(x, .85) : 0)), .55)), e = q && j > q[0] && j < q[1] ? creux : 0;
        L.push([(c - w) * k, 0, e ? .55 : 0], [(c - w * .72) * k, e, 0], [(c + w * .72) * k, e, 0], [(c + w) * k, 0, e ? -.55 : 0]); }
      const der = L[L.length - 1][0]; L.push([der + (Um - 5 - der) * .5, 0, 0], [Um - 5, 0, 0], [Um, 0, 0]); return L; };
    const G = T.map((t, j) => { const L = demi(j), M = [...L.slice(1).reverse().map(([U, e, p]) => [-U, e, -p]), ...L];
      return M.map(([U, e, p]) => { const v = ou(U, t), q = F(U, v, -e), plat = q.n; let n = plat; if (p) { const x = F(U + 1, v, 0).p.sub(F(U - 1, v, 0).p).normalize(); n = plat.clone().addScaledVector(x, p).normalize(); } return { p: q.p, n, plat, e, os: "head", U, v }; }); });
    const Q = new o.Fabrique(), n = G[0].length, mi = (n - 1) / 2, sombre = o.melange(col, "#23273A", .8);
    for (let j = 0; j < N; j++) for (let i = 0; i < n - 1; i++) { const q = [G[j][i], G[j][i + 1], G[j + 1][i + 1], G[j + 1][i]], file = (Math.abs(i + .5 - mi) - 1.5) / 4, k = Math.floor(file) * 4 + 1.5, place = file >= 0 && file < files.length ? Math.round((file - Math.floor(file)) * 4) : -1;
      const fosse = q.some(x => x.e), ref = o.V(); q.forEach(x => ref.add(x.plat));
      if (fosse && place === 1) { q.forEach(x => { x.fond = { ...x, n: x.plat, coupe: 2 }; }); Q.quad(...q.map(x => x.fond), "#1B1E27", ref, true); continue; }   // le fond
      if (fosse && (place === 0 || place === 2)) { Q.quad(...q.map(x => ({ ...x, coupe: 2 })), sombre, null); continue; }   // ses deux flancs
      Q.quad(...q, col, ref, true); }
    // le dessous du bord : jusqu'aux cheveux
    const tour = [...G[0], ...G[N].slice().reverse()], sous = tour.map(q => F(q.U, q.v, o.DESSOUS)); for (let k = 0; k < tour.length; k++) { const l = (k + 1) % tour.length, m = tour[k].p.clone().add(tour[l].p).multiplyScalar(.5); Q.quad(tour[k], tour[l], sous[l], sous[k], "#2A2A30", m.clone().sub(S.centre).add(o.V(0, -.3, 0))); }
    return { g: Q.fin(), tour };
  }

  // une bande nette le long du bord, sur les points mêmes de la coque (sinon ses dents se voient) : l, sa hauteur en degrés
  const liseret = (o, S, tour, l, col) => { const F = new o.Fabrique(), L = tour.map(q => { const [lo, la] = o.angles(q.p.clone().sub(S.centre)); return (o.fin > 1 ? [la - .3, la + l * .5, la + l] : [la - .3, la + l]).map(v => Object.assign(S(lo, v, .0017), { coupe: 2 })); });
    L.forEach((A, k) => { const B = L[(k + 1) % L.length]; if (A[0].p.distanceTo(B[0].p) < 1e-4) return; for (let j = 0; j < A.length - 1; j++) F.quad(A[j], A[j + 1], B[j + 1], B[j], col, A[j].n.clone().add(B[j + 1].n), true); }); o.mettre(F.fin(), "liseret", { enfonce: true }); };

  const COIFFES = {
    /* le casque de route (refait le 29/12, Kiki : « moche, mal fait, déformé ») : une coque basse qui suit le crâne, des nervures d'avant en arrière, de vraies aérations creusées entre elles */
    route: { nom: "Casque de route", bord: [[0, 29.2], [15, 28.6], [30, 27.1], [45, 24.9], [60, 21.9], [75, 18.4], [90, 14.2], [105, 9], [120, 4.1], [135, -0.4], [150, -3.8], [165, -5.1], [180, -5.2]], faire(o) {   // son bord est coupé droit, dans un seul plan, plus haut devant (30/12, Kiki : « tordu sur les côtés et derrière ») ; il est calculé d'après S : à refaire si S change
      const b = u => o.bord(Math.abs(u)), c = o.c1 === o.hc ? o.c2 : o.c1;
      const S = o.moule((a, lat) => .032 - .007 * lis(58, 92, a) * lis(125, 95, a) * lis(46, 14, lat) + .003 * lis(50, 90, lat) + .017 * lis(100, 172, a) * Math.exp(-Math.pow((lat - 20) / 26, 2)));
      const { g, tour } = nervures(o, S, b, { N: o.fin > 1 ? 28 : 20, creux: .013, col: o.hc, serre: [.16, .3], files: [[12.5, 6, [[.11, .42], [.50, .86]]], [30.5, 6.4, [[.11, .42], [.50, .82]]], [48.5, 5.4, [[.14, .42], [.54, .79]]]] });
      o.mettre(g, "route"); liseret(o, S, tour, 4, c); o.sangles(S, o.bord, 62, 122); o.serrage(); return { S, relief: .002 }; } },
    /* le casque aéro (refait le 29/12, Kiki : « moche et déformé ») : une seule goutte, du front à la pointe coupée net derrière ; une visière dans le prolongement de la coque */
    aero: { nom: "Casque aéro", oreilles: true, bord: [[0, 22], [50, 20], [74, -24], [100, -33], [140, -30], [180, -16]], faire(o) {
      const b = u => o.bord(Math.abs(u));
      // le rayon dans une direction : ronde devant, en ogive derrière ; la pointe est coupée comme une queue de voiture
      const R = (lon, lat) => { const L = lon * D, B = lat * D, x = Math.sin(L) * Math.cos(B), z = Math.cos(L) * Math.cos(B), y = Math.sin(B) + (z < 0 ? .02 * z : 0), dos = z < 0, q = dos ? 1.28 : 2.15;
        const h = Math.pow(Math.pow(Math.abs(x) / (.1235 - .010 * lis(.1, .9, y)), 2.2) + Math.pow(Math.abs(y) / (y > 0 ? .153 : .150), 2.2), 1 / 2.2), r = Math.pow(Math.pow(h, q) + Math.pow(Math.abs(z) / (dos ? .278 : .147), q), -1 / q);
        return dos ? Math.pow(Math.pow(r, -9) + Math.pow(-z / .236, 9), -1 / 9) : r; };
      const S = o.coque({ mult: R }, [...o.aContenir(o.bord, .010), ...o.oreilles.map(([lo, la]) => o.T(lo, la, .024).p)]), c = o.c1 === o.hc ? o.c2 : o.c1;
      o.dome(S, o.bord, { nu: 44, nv: 11, col: o.hc, colBord: "#2A2A30" }, "aero");
      // une bande qui s'affine du front à la pointe, et la prise d'air sombre sur la coupe
      const long = (l0, l1, a0, a1, n, col, eps, nom) => { const f = (t, k) => { const a = a0 + (a1 - a0) * t, l = l0 + (l1 - l0) * t, q = S(...o.angles(o.V(0, Math.sin(a * D), Math.cos(a * D))), 0), p = q.p.clone(); p.x += k * l; const [lo, la] = o.angles(p.sub(S.centre)); return S(lo, la, eps); }; o.mettre(o.nappe(f, { u0: 0, u1: 1, nu: n, haut: 1, bas: -1, nv: 2, eps: 0, bords: false, lisse: true, muet: true, col }), nom, { enfonce: true }); };
      long(.021, .013, b(0) + 7, 165, 18, c, .0011, "bande");
      o.mettre(o.nappe(S, { u0: 172, u1: 188, nu: 8, haut: u => 7 + 2.6 * Math.pow(Math.max(0, 1 - Math.pow((u - 180) / 8, 4)), .5), bas: u => 7 - 2.6 * Math.pow(Math.max(0, 1 - Math.pow((u - 180) / 8, 4)), .5), nv: 1, eps: .0012, bords: false, lisse: true, muet: true, col: "#1B1E27" }), "aeration", { enfonce: true });
      // la visière : le même galbe, un peu devant ; du bleu nuit en haut au bleu clair en bas, sans rayure ; trois rangs, donc quatre teintes : un cycliste croisé n'en a que 64
      const vh = u => b(u) + 3.2, vb = u => -10.5 - 7 * lis(34, 74, Math.abs(u)) + 6.5 * Math.exp(-Math.pow(u / 11, 2)), TON = ["#16233A", "#1F4C7E", "#2F86C6", "#74CDEB"];
      const verre = (u, v, e) => { const t = Math.max(0, Math.min(.999, (vh(u) - v) / (vh(u) - vb(u)))) * 3, k = Math.floor(t); return Object.assign(S(u, v, e), { col: o.melange(TON[k], TON[k + 1], t - k) }); };
      o.mettre(o.nappe(verre, { u0: -72, u1: 72, nu: 22, haut: vh, bas: vb, nv: 3, eps: .0035, fond: -.004, col: TON[1], lisse: true, muet: true }), "visiere", { appui: "libre" });
      o.mettre(o.nappe(S, { u0: -73, u1: 73, nu: 22, haut: u => vh(u) + 1, bas: u => vh(u) - 1.6, nv: 1, eps: .0050, fond: 0, col: "#16171F", lisse: true, muet: true }), "joint", { appui: "libre" });
      o.sangles(S, o.bord, 92, 112); return { S: null }; } },
  };

  /* ---------- les lunettes ----------
     Une monture se construit à plat, bien droite et centrée sur les deux yeux ; jamais posée sur la peau, qui la tordrait (Kiki, 29/12 : « pas centrées, un peu tordues »).
     Chaque verre a son plan M : x vers la tempe de ce côté, y en haut, z devant ; avance : sa distance à l'œil ; ouvre : de combien il s'ouvre vers la tempe (degrés). */
  const OEIL = [18, .6], RIEN = { coupe: 2, os: "head" };
  const plan = (o, s, avance, ouvre) => { const e = o.T(OEIL[0], OEIL[1], 0).p, a = ouvre * D, z = o.V(s * Math.sin(a), 0, Math.cos(a)), x = o.V(s * Math.cos(a), 0, -Math.sin(a)), y = o.V(0, 1, 0), c = o.V(s * e.x, e.y, e.z + avance);
    const p = (u, v, w = 0) => c.clone().addScaledVector(x, u).addScaledVector(y, v).addScaledVector(z, w), n = (u, v, w) => o.V().addScaledVector(x, u).addScaledVector(y, v).addScaledVector(z, w).normalize(); return { p, n, s }; };
  // un contour : le rayon (m) dans chaque direction ; carre : 2 un ovale, plus : des coins plus pleins ; coin : ce que le coin du haut, côté tempe, gagne
  const contour = (l, h, carre = 2, coin = 0) => a => { const c = Math.cos(a), t = Math.sin(a), r = Math.pow(Math.pow(Math.abs(c) / l, carre) + Math.pow(Math.abs(t) / h, carre), -1 / carre) * (1 + coin * Math.exp(-Math.pow((a - .55) / .42, 2))); return [r * c, r * t]; };
  // le tour d'un verre : un anneau arrondi, large de l, épais de e
  function anneau(o, P, C, n, l, e, col, nom = "monture") { const F = new o.Fabrique(), G = Array.from({ length: n }, (_, k) => { const a = -PI + 2 * PI * (k + .5) / n, [x, y] = C(a), r = Math.hypot(x, y), c = x / r, t = y / r;
      return [[0, -e, -1, -.2], [0, e * .35, -.75, .65], [l * .5, e, 0, 1], [l, e * .35, .75, .65], [l, -e, 1, -.2]].map(([d, w, nr, nz]) => ({ p: P.p(x + c * d, y + t * d, w), n: P.n(c * nr, t * nr, nz), ...RIEN })); });
    G.forEach((A, k) => { const B = G[(k + 1) % n]; for (let j = 0; j < 4; j++) F.quad(A[j], A[j + 1], B[j + 1], B[j], col, A[j].n.clone().add(B[j + 1].n), true); }); o.mettre(F.fin(), nom, { appui: "libre" }); }
  // un verre, à peine bombé, d'une couleur en haut à une autre en bas
  function verre(o, P, C, n, bombe, haut, bas, w = 0) { const F = new o.Fabrique(), Y = Math.max(...Array.from({ length: 24 }, (_, k) => Math.abs(C(k / 12 * PI)[1]))), pt = (x, y, k) => ({ p: P.p(x, y, w + bombe * (1 - k * k)), n: P.n(x * bombe * 60, y * bombe * 60, 1), col: o.melange(bas, haut, Math.max(0, Math.min(1, .5 + y / Y / 2))), ...RIEN });
    const m = pt(0, 0, 0), G = Array.from({ length: n }, (_, k) => { const [x, y] = C(-PI + 2 * PI * (k + .5) / n); return [pt(x * .55, y * .55, .55), pt(x, y, 1)]; });
    G.forEach((A, k) => { const B = G[(k + 1) % n], r = P.n(0, 0, 1); F.tri(m, A[0], B[0], haut, r, true); F.quad(A[0], A[1], B[1], B[0], haut, r, true); }); o.mettre(F.fin(), "verre", { appui: "libre" }); }
  // les branches : de la charnière au dessus de l'oreille, droites vues de côté
  function branches(o, P, x, y, larg, ep, col) { const h = P.p(x, y, -.002), lat = p => Math.asin((p - 1.716) / .104) / D, a = lat(h.y); const L = [{ p: P.p(x - .004, y, .001), n: P.n(.35, 0, 1), os: "head" }, { p: h.clone().addScaledVector(P.n(1, 0, 0), .003), n: P.n(1, 0, .25), os: "head" }];
    for (const [lon, k, e] of [[56, .35, .0095], [72, .7, .0070], [86, 1, .0060], [97, 1.1, .0045]]) L.push(o.T(P.s * lon, a + (9 - a) * k, e)); o.mettre(o.balayer(L, o.RUBAN(larg, ep), col), "branche"); }
  const fil = (o, L, r, col, n = 6) => o.mettre(o.balayer(L, o.ROND(r, n), col, () => 1, true), "pont", { appui: "libre" });

  const SANGLE = a => 4 + 11 * lis(48, 82, a) - 8 * lis(104, 160, a);   // la sangle passe au-dessus des oreilles, puis redescend

  const LUNETTES = {
    /* deux cercles de métal fin, un pont qui passe au-dessus du nez */
    rondes: { nom: "Lunettes rondes", faire(o) { const C = contour(.0262, .0262), fin = o.fin, or = "#B8893A";
      const P = [1, -1].map(s => plan(o, s, .0125, 7)); P.forEach(p => { anneau(o, p, C, 20 * fin, .0032, .0017, or); branches(o, p, .0285, .0080, .0036, .0026, or); });
      fil(o, [-1, -.5, 0, .5, 1].map(t => ({ p: P[0].p(-.0268, .006, 0).lerp(P[1].p(-.0268, .006, 0), .5 - t / 2).add(o.V(0, .0042 * (1 - t * t), .0016 * (1 - t * t))), n: o.V(0, 0, 1), os: "head" })), .0016, or); } },
    /* des lunettes d'aviateur : deux coques de cuir, un cercle de laiton, un verre bombé, une sangle de cuir */
    autrefois: { nom: "Lunettes d'autrefois", masque: true, elastique: SANGLE, faire(o) { const C = contour(.0218, .0218), cuir = "#6B4128", n = 18 * o.fin;
      const P = [1, -1].map(s => plan(o, s, .0215, 9)); P.forEach(p => { anneau(o, p, C, n, .0052, .0030, "#C09A4E"); verre(o, p, C, n, .0050, "#7FB4B4", "#D3E6DA", -.0005);
        const F = new o.Fabrique(), G = Array.from({ length: n }, (_, k) => { const [x, y] = C(-PI + 2 * PI * (k + .5) / n), r = Math.hypot(x, y), a = p.p(x * 1.17, y * 1.17, -.001), b = p.p(x * 1.32, y * 1.32, -.004), [lo, la] = o.angles(p.p(x * 1.42, y * 1.42, -.02).sub(o.C)), t = o.T(lo, la, .0015), d = p.n(x / r, y / r, .5);   // le bourrelet de cuir, jusqu'à la peau
          return [a, b, t.p].map((q, j) => ({ p: q, n: j ? p.n(x / r, y / r, j > 1 ? .1 : .45) : d, ...RIEN })); });
        G.forEach((A, k) => { const B = G[(k + 1) % n]; for (let j = 0; j < 2; j++) F.quad(A[j], A[j + 1], B[j + 1], B[j], j ? cuir : o.clair(cuir, .12), A[j].n.clone().add(B[j + 1].n), true); }); o.mettre(F.fin(), "cuir", { appui: "libre" }); });
      o.mettre(o.balayer([P[0].p(-.0258, .003, .001), P[0].p(-.0258, .003, .001).lerp(P[1].p(-.0258, .003, .001), .5).add(o.V(0, .001, .002)), P[1].p(-.0258, .003, .001)].map(p => ({ p, n: o.V(0, 0, 1), os: "head" })), o.RUBAN(.010, .003), cuir), "pont", { appui: "libre" });
      P.forEach(p => o.mettre(o.balayer([{ p: p.p(.0290, .0015, -.005), n: p.n(.75, 0, .66), os: "head" }, { p: p.p(.0350, .0025, -.0115), n: p.n(.9, 0, .44), os: "head" }, o.T(p.s * 47, SANGLE(47), .0075), o.T(p.s * 54, SANGLE(54), .0065)], o.RUBAN(.015, .004), cuir, () => 1, true), "elastique", { appui: "libre" }));   // du cuir de la coque à la sangle, d'un seul tenant
      o.elastique(SANGLE, .015, [cuir, 53], .0065); } },
    /* des lunettes de soleil classiques : une monture noire pleine, un peu relevée vers la tempe, des verres fumés qui s'éclaircissent vers le bas */
    soleil: { nom: "Lunettes de soleil", masque: true, faire(o) { const C = contour(.0262, .0212, 2.9, .07), n = 22 * o.fin;
      const P = [1, -1].map(s => plan(o, s, .0135, 8)); P.forEach(p => { anneau(o, p, C, n, .0046, .0028, NOIR); verre(o, p, C, n, .0022, "#1E2A2C", "#7D8A6E", -.0008); branches(o, p, .0305, .0105, .0085, .0040, NOIR); });
      const a = P[0].p(-.0285, .0075, .0004), b = P[1].p(-.0285, .0075, .0004); o.mettre(o.balayer([-1, -.4, .4, 1].map(t => ({ p: a.clone().lerp(b, .5 - t / 2).add(o.V(0, .0022 * (1 - t * t), .001)), n: o.V(0, 0, 1), os: "head" })), o.RUBAN(.0085, .0045), NOIR), "pont", { appui: "libre" }); } },
  };
  return { COIFFES, LUNETTES };
})();
window.CHAPEAUX = CHAPEAUX;
