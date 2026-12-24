/* ============ ce qui va sur la tête : les couvre-chefs et les lunettes ============
   Le casque de route, l'aéro, celui de foot US et la casquette sont dans figurine.js ; tous les autres sont ici. Une pièce = un bloc.
     nom, faire(o)     sa fabrication ; elle rend sa coque et son bord : l'élastique d'un masque passe par-dessus
     bord              où il s'arrête, en [côté, hauteur] (degrés : 0 devant, 90 l'oreille, 180 derrière) : les cheveux ne sont faits qu'en dessous
     cheveux           vrai : la coiffure reste entière (un bandeau) ; oreilles : vrai s'il les couvre (elles ne sont pas faites)
     couleur           sa couleur tant qu'on n'en a pas choisi une (le crème du casque de base n'irait pas)
   o, l'établi (figurine.js) : T la tête, coque, aContenir, dome, ruban, sangles, nappe, balayer ; hc la couleur du chapeau, c1 c2 c3 celles du haut.
   Après chaque retouche : tests/habits.py et tests/poids.py. */
const CHAPEAUX = (function () {
  "use strict";
  const PI = Math.PI, D = PI / 180, NOIR = "#1C1C22";
  const lis = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const paires = f => { for (const s of [1, -1]) f(s); };
  const dent = x => { const t = ((x % 1) + 1) % 1; return 1 - Math.abs(2 * t - 1); };
  const TOUR = { u0: -180, u1: 180, boucle: true, lisse: true };
  // une surface quelconque P(u, v) → point : sa normale se calcule, tournée vers le dehors (loin de « dedans »)
  const surface = (o, P, dedans) => (u, v, e = 0) => { const p = P(u, v), n = P(u + .5, v).sub(P(u - .5, v)).cross(P(u, v + .01).sub(P(u, v - .01))).normalize(); if (n.dot(p.clone().sub(dedans)) < 0) n.negate(); return { p: p.addScaledVector(n, e), n, os: "head" }; };
  // les pinceaux du casque : v de l'avant à l'arrière en passant par le sommet, u vers le côté
  const meridien = (o, S) => (v, u, e) => { const U = u * D, W = v * D, [lo, la] = o.angles(o.V(Math.sin(U), Math.cos(U) * Math.sin(W), Math.cos(U) * Math.cos(W))); return S(lo, la, e); };

  const COIFFES = {
    /* le bonnet : des côtes de laine, un revers, un gros pompon */
    bonnet: { nom: "Bonnet à pompon", oreilles: true, bord: [[0, 27], [48, 23], [78, -10], [110, -19], [180, -24]], faire(o) {
      const S = o.coque({ m: 2.25, A: 1, B: 1.1, Cz: 1.1, decal: o.V(0, .006, -.012) }, o.aContenir(o.bord, .007)), b = u => o.bord(Math.abs(u)), h = u => 13 + 5 * lis(60, 100, Math.abs(u));
      o.mettre(o.nappe(S, { ...TOUR, nu: 36, haut: 90, bas: u => b(u) + h(u) - 3, nv: 5, eps: 0, bords: false, col: (u, v, i) => i % 2 ? o.nuance(o.hc) : o.hc }), "bonnet");
      o.mettre(o.nappe(S, { ...TOUR, nu: 36, haut: u => b(u) + h(u), bas: b, nv: 2, eps: (u, v) => .0105 - .003 * Math.abs((v - b(u)) / h(u) * 2 - 1), fond: (u, v) => v > b(u) + h(u) / 2 ? 0 : o.DESSOUS, bords: { haut: true, bas: true }, col: (u, v, i) => i % 2 ? o.nuance(o.c1) : o.c1, colBord: o.sombre(o.c1, .7) }), "revers");
      const t = S(180, 84, .030); o.poser(o.boule(.050, 1), t.p, o.c2, "pompon");
      return { S, relief: .0125 }; } },
    /* le bonnet péruvien : la pointe, les cache-oreilles, les cordons tressés */
    peruvien: { nom: "Bonnet péruvien", oreilles: true, bord: [[0, 27], [50, 24], [66, 2], [80, -34], [92, -43], [104, -34], [120, -17], [180, -22]], faire(o) {
      const S0 = o.coque({ m: 2.2, A: 1, B: 1.16, Cz: 1.08, decal: o.V(0, .004, -.012) }, o.aContenir(u => Math.max(-20, o.bord(u)), .006)), b = u => o.bord(Math.abs(u));
      const S = (lon, lat, e = 0) => { const a = S0(lon, lat, e), k = lis(8, -26, lat); if (e <= o.DESSOUS + 1e-6 || k <= 0) return a; const t = o.T(lon, lat, .010 + e); return { p: a.p.lerp(t.p, k), n: a.n.lerp(t.n, k).normalize(), os: "head" }; };
      o.dome(S, u => b(u), { nu: 48, nv: 8, col: o.hc, colBord: o.sombre(o.hc, .6) }, "bonnet");
      const zig = (l0, h, n, c) => o.mettre(o.nappe(S, { ...TOUR, nu: n * 2, haut: u => l0 + h * dent(u / 360 * n), bas: u => l0 - 3.4 + h * dent(u / 360 * n), nv: 1, eps: .0026, bords: false, muet: true, col: c }), "tricot", { appui: "libre" });
      o.mettre(o.nappe(S, { ...TOUR, nu: 24, haut: 90, bas: u => 53 + 9 * dent(u / 30), nv: 4, eps: .0026, bords: false, muet: true, col: o.c1 }), "calotte", { appui: "libre" }); zig(39, 6, 18, o.c2); zig(33, 0, 12, o.c1);
      paires(s => { o.mettre(o.nappe(S, { u0: s * 92 - 9, u1: s * 92 + 9, nu: 4, haut: u => -8 - .9 * Math.abs(u - s * 92), bas: u => -27 + .9 * Math.abs(u - s * 92), nv: 2, eps: .0045, bords: false, muet: true, col: o.c2 }), "tricot", { appui: "libre" });
        const p = S(s * 92, -42.5, 0).p, q = k => ({ p: p.clone().add(o.V(s * (.004 + .012 * k), -.112 * k + .004, .016 * k)), n: o.V(0, 0, 1), os: "head" });
        o.mettre(o.balayer([q(0), q(.35), q(.7), q(1)], o.ROND(.0058, 4), k => k % 2 ? o.c2 : o.c1), "cordon", { appui: "libre" });
        o.mettre(o.balayer([q(.97), q(1.09), q(1.32)], o.ROND(.012, 5), o.c2, k => [.55, 1.1, .8][k]), "gland", { appui: "libre" }); });
      const h = S(180, 86, .016); o.poser(o.boule(.030, 1), h.p, o.c2, "pompon");
      return { S, relief: .003 }; } },
    /* le béret : une galette de laine qui tombe d'un côté, sa petite queue au milieu */
    beret: { nom: "Béret", couleur: "#253443", bord: [[0, 30], [60, 25], [90, 17], [135, 6], [180, 1]], faire(o) {
      const b = u => o.bord(Math.abs(u)), rive = u => o.T(u, b(u), o.eps(u, b(u)) + .0055).p, C = o.V(-.030, 1.838, .010);
      const bout = (u, r) => { const s = Math.sin(u * D), c = Math.cos(u * D); return o.V(C.x + s * .204 * r, C.y + (.030 * s + .012 * c) * r, C.z + c * (c > 0 ? .182 : .200) * r); };
      const P = (u, t) => { if (t < .4) { const k = Math.max(0, t / .4), a = rive(u), z = bout(u, 1), s = Math.sin(k * PI / 2), y = 1 - Math.cos(k * PI / 2); return o.V(a.x + (z.x - a.x) * s, a.y + (z.y - a.y) * y, a.z + (z.z - a.z) * s); }
        const k = Math.min(1, (t - .4) / .6), q = bout(u, Math.cos(k * PI / 2)); q.y += .050 * Math.pow(Math.sin(k * PI / 2), 1.15); return q; };
      const S = surface(o, P, o.V(-.01, 1.80, 0));
      o.mettre(o.nappe(S, { ...TOUR, nu: 30, haut: .995, bas: 0, nv: 8, eps: 0, bords: false, col: o.hc }), "beret", { appui: "libre" });
      o.mettre(o.nappe((u, v, e) => { const t = o.T(u, b(u) + v, o.eps(u, b(u) + v) + .0065 + e); return t; }, { ...TOUR, nu: 30, haut: 4, bas: -1.5, nv: 1, eps: 0, fond: -.006, bords: { haut: false, bas: true }, col: o.sombre(o.hc, .7) }), "bord");
      o.mettre(o.balayer([0, .010, .021].map((y, k) => ({ p: C.clone().add(o.V(-.002 * k, .047 + y, 0)), n: o.V(1, 0, 0), os: "head" })), o.ROND(.0055, 5), o.hc), "queue", { appui: "libre" });
      return {}; } },
    /* le bandeau noué : deux tons, les deux bouts qui volent derrière */
    bandeau: { nom: "Bandeau", cheveux: true, bord: [[0, 21], [90, 12], [180, 4]], faire(o) {
      const m = u => o.bord(Math.abs(u)), e = u => Math.max(...[-4, 0, 4].map(d => o.eps(u, m(u) + d))) + .004;
      const F = (u, v, x) => { const t = o.T(u, m(u) + v, e(u) + (x || 0)); return t; };
      o.mettre(o.nappe(F, { ...TOUR, nu: 36, haut: 6, bas: -6, nv: 3, eps: (u, v) => Math.abs(v) > 5 ? 0 : .003, fond: u => -e(u), bords: { haut: true, bas: true }, col: (u, v, i, j) => j === 1 ? o.c2 : o.hc === "#F1ECDA" ? o.c1 : o.hc }), "bandeau");
      const c = o.hc === "#F1ECDA" ? o.c1 : o.hc, p = F(180, 0, .010).p; o.poser(o.boule(.017, 1), p, o.sombre(c, .85), "noeud");
      paires(s => { const q = k => ({ p: p.clone().add(o.V(s * (.006 + .052 * k), -.012 - .085 * k - .02 * k * k * (s > 0 ? 1.5 : 1), -.020 * Math.sin(k * 2.6) - .035 * k)), n: o.V(s * .35, .1, -1).normalize(), os: "head" });
        o.mettre(o.voile([0, .3, .6, 1].map(q), k => [.008, .013, .015, .017][k], c, k => 1.6 * k / 3), "bout", { appui: "libre" }); });
      return {}; } },
    /* le casque à boudins des coureurs d'autrefois : des rouleaux de cuir de l'avant à l'arrière, un bandeau, une bande en travers */
    boudins: { nom: "Casque à boudins", couleur: "#8A5230", bord: [[0, 30], [60, 25], [90, 17], [135, 2], [180, -6]], faire(o) {
      const S = o.coque({ m: 2.25, A: 1, B: .98, Cz: 1.12, decal: o.V(0, .002, -.010) }, o.aContenir(o.bord, .005)), b = u => o.bord(Math.abs(u)), F = meridien(o, S), f = o.sombre(o.hc, .78);
      o.mettre(o.nappe(S, { ...TOUR, nu: 36, haut: u => b(u) + 9, bas: b, nv: 1, eps: .006, fond: (u, v) => v > b(u) + 4 ? 0 : o.DESSOUS, bords: { haut: true, bas: true }, col: f, colBord: o.sombre(o.hc, .5) }), "bandeau");
      o.mettre(o.nappe(S, { ...TOUR, nu: 18, haut: 90, bas: b, nv: 4, eps: -.003, bords: false, muet: true, lisse: true, col: o.sombre(o.hc, .34) }), "doublure", { appui: "libre" });   // le cuir sombre entre les boudins
      const lat = (v, u) => { const U = u * D, W = v * D; return o.angles(o.V(Math.sin(U), Math.cos(U) * Math.sin(W), Math.cos(U) * Math.cos(W))); };
      for (const u of [-57, -38, -19, 0, 19, 38, 57]) { let a = 10, z = 190; const bas = v => { const [lo, la] = lat(v, u); return la < b(lo) + 7.5; }; while (a < 90 && bas(a)) a += 1; while (z > 90 && bas(z)) z -= 1;
        const w = 7.4; o.mettre(o.nappe(F, { u0: a, u1: z, nu: 9, haut: u + w, bas: u - w, nv: 4, lisse: false, bords: false, eps: (v, x) => { const k = (x - u) / w; return .022 * Math.sqrt(Math.max(0, 1 - k * k)) * lis(a - 2, a + 9, v) * lis(z + 2, z - 9, v) + .001; }, col: o.hc }), "boudin", { appui: "libre" }); }
      paires(s => o.ruban(S, [[s * 96, b(96) + 5], [s * 96, 50], [s * 96, 88]], .020, f, "travers", .0225));
      o.sangles(S, b, 74, 116); return { S, relief: .008 }; } },
    /* le casque bol du BMX : rond, un bord caoutchouc, dix trous */
    bol: { nom: "Casque bol", bord: [[0, 29], [60, 24], [90, 13], [135, -4], [180, -14]], faire(o) {
      const S = o.coque({ m: 2.12, A: 1, B: .95, Cz: 1.1, decal: o.V(0, .004, -.012) }, o.aContenir(o.bord, .014, o.oreilles.filter(q => q[1] > 4))), F = meridien(o, S), b = u => o.bord(Math.abs(u));
      o.dome(S, b, { nu: 36, nv: 7, col: o.hc, tour: "#2A2A30", colBord: "#2A2A30" }, "bol");
      const trou = (v, u, rv, ru) => { for (const [k, e, c] of [[1.28, .0012, o.sombre(o.hc, .76)], [1, .0024, "#22252D"]]) { const h = x => ru * k * Math.sqrt(Math.max(0, 1 - Math.pow((x - v) / (rv * k), 2))); o.mettre(o.nappe(F, { u0: v - rv * k, u1: v + rv * k, nu: 6, haut: x => u + h(x), bas: x => u - h(x), nv: 1, eps: e, bords: false, muet: true, col: c }), k > 1 ? "rebord" : "trou", { appui: "libre" }); } };
      for (const [v, u] of [[62, 13], [90, 13], [118, 13], [76, 38], [106, 38]]) paires(s => trou(v, s * u, 8.5, 4.2));
      o.mettre(o.nappe(S, { ...TOUR, nu: 36, haut: u => b(u) + 15.5, bas: u => b(u) + 11, nv: 1, eps: .0016, bords: false, muet: true, col: o.c1 === o.hc ? o.c2 : o.c1 }), "filet", { appui: "libre" });
      o.sangles(S, b, 66, 118); return { S, relief: .002 }; } },
    /* le chapeau de paille : une calotte plate, son ruban, un large bord qui ondule */
    paille: { nom: "Chapeau de paille", couleur: "#E3BE72", bord: [[0, 27], [90, 17], [180, 6]], faire(o) {
      const N = 26, S = o.coque({ m: 3, A: 1, B: .98, Cz: 1.06, decal: o.V(0, -.006, -.006) }, o.aContenir(o.bord, .006)), b = o.bordPlan(S, 30, 9), p = o.nuance(o.hc);
      o.mettre(o.nappe(S, { ...TOUR, nu: N, haut: 90, bas: u => b(u) - 1, nv: 7, eps: 0, bords: false, muet: true, col: (u, v, i, j) => j % 2 ? p : o.hc }), "calotte");
      o.mettre(o.nappe(S, { ...TOUR, nu: N, haut: u => b(u) + 15, bas: b, nv: 2, eps: .006, bords: { bas: false, haut: true }, col: o.c1 }), "ruban");
      const B = (u, v, e) => { const s = S(u, b(u) + .6, -.002), w = o.V(s.p.x - S.centre.x, 0, s.p.z - S.centre.z).normalize(), n = o.V(w.x * .2, 1, w.z * .2).normalize(); return { p: s.p.clone().addScaledVector(w, .088 * v).add(o.V(0, -.016 * v * v + .007 * v * Math.sin(u * D * 3 + 1), 0)).addScaledVector(n, e), n, os: "head" }; };
      o.plaque(B, { ...TOUR, nu: N, haut: 0, bas: 1, nv: 3, ep: .0035, muet: true, col: (u, v, i, j) => j % 2 ? p : o.hc, colBord: o.sombre(o.hc, .7), bords: { haut: false, bas: true } }, "bord");
      return { S: null }; } },
  };

  /* ---------- les lunettes ---------- */
  const LUNETTES = {
    /* le masque de ski : un grand écran orange, son cadre, son élastique par-dessus le bonnet ou le casque */
    ski: { nom: "Masque de ski", masque: true, faire(o) {
      const haut = u => 19 - 5 * lis(38, 70, Math.abs(u)), bas = u => -15 + 7 * Math.exp(-Math.pow(u / 13, 2)) + 7 * lis(44, 70, Math.abs(u)), ep = u => .030 - .014 * lis(35, 70, Math.abs(u));
      o.mettre(o.nappe(o.T, { u0: -70, u1: 70, nu: 20, haut, bas, nv: 1, eps: ep, col: "#F2EFE6", colBord: "#2A2A30" }), "cadre", { appui: "libre" });
      o.mettre(o.nappe(o.T, { u0: -62, u1: 62, nu: 20, haut: u => haut(u) - 3, bas: u => bas(u) + 3, nv: 3, eps: u => ep(u) + .003, bords: false, lisse: true, col: (u, v, i, j) => ["#7A2B4E", "#E0523A", "#F8A93C"][j] }), "ecran", { appui: "libre" });
      for (const [a, l] of [[-40, 9], [-25, 3.5]]) o.mettre(o.nappe(o.T, { u0: a, u1: a + l, nu: 1, haut: u => haut(u) - 4.5, bas: u => bas(u) + 4.5, nv: 3, eps: u => ep(u) + .005, bords: false, muet: true, col: (u, v, i, j) => ["#A45A78", "#F08A6E", "#FBCB82"][j] }), "reflet", { appui: "libre" });
      o.elastique(4, .026, [o.c1, 66], .018); } },
    /* les lunettes rondes en cuir des pionniers, avec leur élastique */
    autrefois: { nom: "Lunettes d'autrefois", masque: true, faire(o) {
      paires(s => { const M = o.repere(o.T(s * 21, 4, .016)), R = .036; o.mettreEn(new THREE.TorusGeometry(R, .0085, 4, 12), M, "#7A4A2A", "cuir"); o.mettreEn(new THREE.CircleGeometry(R, 12).translate(0, 0, .004), M, "#8FC4CC", "verre");
        o.mettreEn(new THREE.BoxGeometry(.012, .05, .002).rotateZ(-.6).translate(-.006, .004, .005), M, "#D5EEF0", "reflet"); });
      o.mettre(o.balayer([o.T(-7, 6, .018), o.T(0, 6.5, .021), o.T(7, 6, .018)], o.RUBAN(.012, .005), "#7A4A2A"), "pont", { appui: "libre" });
      o.elastique(5, .018, ["#3A2A22", 33], .017); } },
    /* les lunettes de soleil : une grosse monture, des verres fumés */
    soleil: { nom: "Lunettes de soleil", masque: true, faire(o) {
      paires(s => { const m = s * 21.5, v = (l, h0, h1, e, c, nom) => { const w = u => { const k = (u - m) * s / l; return Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(k), 5))); }; o.mettre(o.nappe(o.T, { u0: m - l, u1: m + l, nu: 8, haut: u => 3 + (h0 + 1.6 * (u - m) * s / l) * w(u), bas: u => 3 - h1 * w(u), nv: 2, eps: e, bords: nom === "monture", col: c }), nom, { appui: "libre" }); };
        v(16.5, 11, 12.5, .017, NOIR, "monture"); v(12.8, 7.6, 9.4, .0195, (u, x, i, j) => j ? "#5C6E5A" : "#33433C", "verre");
        o.mettre(o.nappe(o.T, { u0: m - 7, u1: m - 3, nu: 1, haut: 8.5, bas: -3, nv: 1, eps: .0212, bords: false, muet: true, col: "#93A78F" }), "reflet", { appui: "libre" });
        o.mettre(o.balayer(o.chemin(o.T, [[s * 37, 9, .017], [s * 62, 11, .014], [s * 90, 14, .015], [s * 106, 11, .004]], 3), o.RUBAN(.012, .006), NOIR), "branche"); });
      o.mettre(o.balayer([o.T(-6, 8, .018), o.T(0, 8.6, .021), o.T(6, 8, .018)], o.RUBAN(.009, .005), NOIR), "pont", { appui: "libre" }); } },
  };
  return { COIFFES, LUNETTES };
})();
window.CHAPEAUX = CHAPEAUX;
