/* ============ les habits ============
   Tout ce qui se porte, sauf ce qui va sur la tête (chapeaux.js). La coupe d'un haut et son dessin se choisissent à part : toute coupe va avec tout dessin.
   Une pièce = une ligne ou un petit bloc ici ; en ajouter ou en retirer une ne demande rien ailleurs.
     HAUTS     nom, ep(u, y)   l'épaisseur du tissu sur le buste (0 : près du corps) ; tout ce qui se pose dessus (dessin, sac, bretelles) suit
               fin, ample, poignet   où finit la manche (0 : pas de manche, .5 : au milieu du bras, 1 : au poignet), de combien elle est large, et son bord (bande, libre, cotes)
               relief(u, y)   ce qui dépasse du tissu (la capuche) : un foulard, un sac passent par-dessus
               poches, ourlet, uni   les poches du dos ; la hauteur du bas ; une couleur qui cache le dessin (le gilet)
               faire(o)       le col, les boutons, la capuche…
     MOTIFS    peinture(o)    → (u, y) => couleur, case par case (aucun triangle de plus) ; dessus(o) : des formes posées sur le tissu ; bras(o) : la même chose sur la manche
     BAS, CHAUSSETTES, CHAUSSURES, GANTS, PLUS : voir chacun, plus bas
   o, l'établi (figurine.js) : dos(x, y, e) et devant(x, y, e) un point du tissu à x mètres du milieu et à la hauteur y ; forme(…) une silhouette posée dessus ; rond(…) un disque ou une fleur ;
   tour(…) une bande autour du buste ; bouton, ruban, col. `muet` : pas de couture autour (un petit dessin serait tout noir). u = 0 devant, PI derrière.
   Après chaque retouche : tests/habits.py et tests/poids.py. */
const HABITS = (function () {
  "use strict";
  const PI = Math.PI, ZIP = "#C9CED6", NOIR = "#1C1C22", LAITON = "#D9A94A";
  const lis = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const milieu = u => Math.abs(Math.atan2(Math.sin(u), Math.cos(u)));   // l'angle depuis le devant, sans signe
  const paires = f => { for (const s of [1, -1]) f(s); };
  const dent = x => { const t = ((x % 1) + 1) % 1; return 1 - Math.abs(2 * t - 1); };   // 0, 1, 0, 1… en ligne brisée

  // la capuche couchée sur le haut du dos : L sa demi-largeur (angle), H son haut, bas(d) son bord, ep(u, y) son épaisseur (0 en dehors) : ce qui se pose dessus en tient compte
  const CAPUCHE = { L: 1.2, H: 1.502, bas: d => 1.372 + .085 * Math.pow(d / 1.2, 2.2),
    ep(u, y) { const d = PI - milieu(u), b = CAPUCHE.bas(d); if (d > 1.2 + 1e-6 || y < b - 1e-6 || y > CAPUCHE.H + .03) return 0; return Math.pow(Math.max(0, Math.cos(d / 1.2 * PI / 2)), .55) * (.004 + .044 * Math.sin(PI * Math.min(1, .12 + .88 * Math.max(0, (CAPUCHE.H - y) / (CAPUCHE.H - b))))) + .001; } };
  /* ---------- les coupes ---------- */
  const HAUTS = {
    maillot: { nom: "Maillot", fin: .5, poches: true, faire(o) { o.colDroit(); o.zip(1.505, 1.29); } },
    long: { nom: "Manches longues", fin: 1, poches: true, faire(o) { o.colDroit(); o.zip(1.505, 1.29); } },
    /* le gilet coupe-vent : il cache le dessin, seules les manches du maillot dépassent ; ses bandes claires se voient de loin, de dos */
    gilet: { nom: "Gilet coupe-vent", fin: .5, couvre: .012, ep: () => .011, uni: o => o.c3, faire(o) {
      const g = o.c3, clair = "#F2F1EA";
      o.colHaut(g, .046); o.zip(1.50, .985);
      for (const [y, l] of [[1.262, .026], [1.215, .010]]) o.bande(PI - 1.36, PI + 1.36, 14, () => y + l, () => y, .0025, clair, "bande claire");
      paires(s => o.bande(s > 0 ? .3 : -1.0, s > 0 ? 1.0 : -.3, 5, () => 1.247, () => 1.23, .0025, clair, "bande claire"));
      o.bande(PI - .34, PI + .34, 4, () => 1.112, () => 1.104, .003, o.sombre(g, .6), "poche du gilet"); } },
    /* la veste : plus large, sa capuche couchée sur le haut du dos */
    veste: { nom: "Veste à capuche", fin: 1, relief: CAPUCHE.ep, ep: (u, y) => .010 + .005 * lis(1.2, 1.0, y), ample: .007, poignet: "cotes", ourlet: .04, faire(o) {
      o.colHaut(o.c1, .03); o.zip(1.49, .985);
      o.nappe({ u0: PI - CAPUCHE.L, u1: PI + CAPUCHE.L, nu: 14, haut: CAPUCHE.H, bas: u => CAPUCHE.bas(PI - milieu(u)), nv: 5, eps: CAPUCHE.ep, lisse: true, bords: false, col: (u, y, i, j) => j === 0 ? o.sombre(o.c1, .5) : j === 1 ? o.c2 : o.c1 }, "capuche");
      paires(s => o.cordon([[s * .2, 1.488, .012], [s * .22, 1.44, .006], [s * .2, 1.385, .005]], .0035, o.c2));
      paires(s => o.bande(s > 0 ? .42 : -1.0, s > 0 ? 1.0 : -.42, 5, u => 1.1 - .05 * (Math.abs(u) - .42), u => 1.088 - .05 * (Math.abs(u) - .42), .002, o.sombre(o.c1, .6), "poche")); } },
    /* la chemise : ouverte au col, large, le bas qui flotte */
    chemise: { nom: "Chemise", fin: .56, ep: (u, y) => .008 + .013 * lis(1.36, .99, y), ample: .012, poignet: "libre", faire(o) {
      o.bande(-.40, .40, 8, () => 1.522, u => 1.405 + .28 * Math.abs(u), .0024, o.f.peau, "peau", 6);
      const bas = u => { const a = milieu(u); return a > 1.0 ? 1.483 : 1.483 - .052 * lis(1.0, .56, a) + .06 * lis(.52, .3, a); };
      for (const s of [1, -1]) o.nappe({ u0: s > 0 ? .30 : -PI, u1: s > 0 ? PI : -.30, nu: 14, haut: 1.524, bas, nv: 3, eps: (u, y) => .012 - .003 * lis(1.49, 1.524, y), col: o.clair(o.c1, .14), lisse: true }, "col");
      o.bande(-.05, .05, 1, () => 1.405, () => .985, .0022, o.nuance(o.c1), "patte", 8);
      for (let k = 0; k < 5; k++) o.bouton(o.TS(0, 1.375 - k * .085, .003), .0065, o.c2 === o.c1 ? "#F2F0E8" : o.c2); } },
    /* le maillot de laine d'autrefois : col rabattu, trois boutons, deux poches devant */
    laine: { nom: "Maillot de laine", fin: .72, ep: () => .004, ample: .003, poignet: "cotes", poches: true, ourlet: .045, faire(o) {
      const bas = u => { const a = milieu(u); return a > .95 ? 1.482 : 1.482 - .034 * lis(.95, .5, a) + .05 * lis(.46, .12, a); };
      for (const s of [1, -1]) o.nappe({ u0: s > 0 ? .10 : -PI, u1: s > 0 ? PI : -.10, nu: 12, haut: 1.524, bas, nv: 2, eps: (u, y) => .010 - .003 * lis(1.49, 1.524, y), col: o.c2, lisse: true }, "col");
      for (let k = 0; k < 3; k++) o.bouton(o.TS(0, 1.445 - k * .036, .003), .006, o.c2);
      paires(s => { const a = s > 0 ? .28 : -1.0, b = s > 0 ? 1.0 : -.28; o.bande(a, b, 4, () => 1.394, u => 1.366 - .012 * dent((u - a) / (b - a)), .004, o.sombre(o.c1, .78), "rabat"); o.bouton(o.TS(s * .64, 1.366, .005), .006, o.c2); }); } },
    /* le gros pull : col roulé, bords côtelés */
    pull: { nom: "Gros pull", fin: 1, ep: (u, y) => .013 + .005 * lis(1.15, 1.0, y), ample: .010, poignet: "cotes", ourlet: .055, faire(o) { o.colRoule(); } },
    debardeur: { nom: "Débardeur", fin: 0, faire(o) { o.tour(1.522, 1.500, .007, o.c2, "col"); } },
  };

  /* ---------- les dessins ---------- */
  const RANG = y => Math.floor((1.525 - y) / (.695 / 28));   // le rang de tissu à cette hauteur
  const AISSELLE = (u, y) => y > 1.36 && Math.abs(milieu(u) - 1.55) < .16;   // sous le bras : rien ne s'y voit jamais
  // une fleur à cinq pétales, son coeur et parfois une feuille
  const fleur = (o, F, r, tourne, c, coeur, feuille) => {
    if (feuille) for (const a of [tourne + .63, tourne + 2.2]) { const s = Math.sin(a), k = Math.cos(a), q = (l, w) => [r * (l * s + w * k), r * (l * k - w * s)]; o.forme(F, [q(.6, -.12), q(1.15, -.34), q(1.62, 0), q(1.15, .34), q(.6, .12)], o.feuille, .0022, { muet: true, fin: 0 }); }
    o.rond(F, r, c, .0034, { n: 15, tourne, bord: k => [1, .93, .52][k % 3] }); o.rond(F, r * .3, coeur, .0052, { n: 6, tourne });
  };
  const MOTIFS = {
    uni: { nom: "Uni" }, bandes: { nom: "Bande" }, flancs: { nom: "Flancs" }, bicolore: { nom: "Bicolore" },
    /* des pois bien ronds, en quinconce, serrés pareil tout autour */
    pois: { nom: "Pois", dessus(o) {
      for (let j = 0; j < 7; j++) { const y = 1.448 - j * .073, n = 13; for (const u of o.autour(n, j % 2 / 2, y)) if (!(milieu(u) < .14 || AISSELLE(u, y))) o.rond(o.ici(u, y), .0235, o.c2, .0025, { n: 9 }); } },
      bras(o, B) { for (const [t, a] of [[.12, 1.2], [.12, 2.6], [.30, .5], [.30, 1.9], [.30, 3.3], [.48, 1.2], [.48, 2.6], [.66, .5], [.66, 1.9], [.66, 3.3], [.84, 1.2], [.84, 2.6]]) if (t < B.fin - .07) o.rond(B.ici(t, a), .0215, o.c2, .003, { n: 9 }); } },
    echarpe: { nom: "Écharpe" }, puys: { nom: "Chaîne des Puys" },
    rayures: { nom: "Marinière", muet: true, peinture: o => (u, y) => y < 1.45 && RANG(y) % 2 ? o.c2 : o.c1, rayes: .0248 },
    damier: { nom: "Damier", muet: true, peinture: o => (u, y) => (Math.floor(u / (PI / 12)) + Math.floor(RANG(y) / 2)) & 1 ? o.c2 : o.c1 },
    /* de grands V qui descendent des épaules, devant comme derrière */
    chevrons: { nom: "Chevrons", dessus(o) { const y = u => { const a = milieu(u); return .20 * Math.min(a, PI - a) / (PI / 2); };
      for (const [h, l, c] of [[1.30, .034, o.c2], [1.245, .034, o.c3], [1.19, .034, o.c2]]) o.bande(-PI, PI, 32, u => h + y(u), u => h - l + y(u), .003, c, "chevron", 1, { boucle: true }); } },
    /* un soleil qui se lève dans le bas du dos, ses rayons jusqu'aux épaules */
    rayons: { nom: "Soleil levant", dessus(o) { const y0 = 1.125, R = (a, r) => [r * Math.sin(a), y0 + r * Math.cos(a)];
      for (const F of [o.dos, o.devant]) { for (let k = -3; k <= 3; k++) { const a = k * .435, long = Math.min(.285 / Math.max(.2, Math.cos(a)), .150 / Math.max(.01, Math.abs(Math.sin(a)))), L = [];
        for (let i = 0; i < 5; i++) L.push(R(a - .115, .098 + (long - .098) * i / 4)); for (let i = 4; i >= 0; i--) L.push(R(a + .115, .098 + (long - .098) * i / 4)); o.lame(F, L, o.c2, .0065); }
        o.lame(F, Array.from({ length: 18 }, (_, i) => i < 9 ? R(-PI / 2 + i * PI / 16 , .078) : [R(PI / 2 - (i - 9) * PI / 16, .078)[0], y0]), o.c3, .0065); } } },
    /* un grand éclair dans le dos, un petit sur le coeur */
    eclair: { nom: "Éclair", dessus(o) { const E = [[-.02, 1], [.52, 1], [.16, .22], [.55, .22], [-.36, -1], [-.06, -.08], [-.5, -.08]];
      const pose = (F, x, y, k, c, e) => o.forme(F, E.map(([a, b]) => [x + a * k, y + b * k]), c, e, { fin: .06 });
      pose(o.dos, .014, 1.276, .155, o.c3, .003); pose(o.dos, 0, 1.29, .155, o.c2, .0048); pose(o.devant, .082, 1.362, .046, o.c2, .003); } },
    /* des fleurs grandes et petites, tournées chacune à leur façon */
    fleurs: { nom: "À fleurs", dessus(o) { let k = 0;
      for (let j = 0; j < 5; j++) { const y = 1.425 - j * .096, n = 8; for (const u of o.autour(n, j % 2 / 2 + .12, y)) { k++; if (milieu(u) < .2 || AISSELLE(u, y)) continue; const g = k % 3 === 0;
        fleur(o, o.ici(u, y + .016 * Math.sin(k * 2.4)), g ? .027 : .037, k * 1.7, g ? o.c3 : o.c2, g ? o.c2 : o.c3, !g); } } },
      bras(o, B) { let k = 0; for (const [t, a] of [[.16, 2.3], [.34, .9], [.4, 3.2], [.62, 2.1], [.8, .7]]) if (t < B.fin - .1) { k++; fleur(o, B.ici(t, a), k % 2 ? .034 : .026, k * 2.1, k % 2 ? o.c2 : o.c3, k % 2 ? o.c3 : o.c2, false); } } },
    /* le tricot des pulls de montagne : une ligne brisée, des losanges, une rangée de sapins */
    jacquard: { nom: "Tricot de montagne", dessus(o) { const N = 24, zig = u => .017 * dent(u / (2 * PI) * N);
      o.bande(-PI, PI, 48, u => 1.402 + zig(u), u => 1.390 + zig(u), .0028, o.c2, "tricot", 1, { boucle: true, muet: true });
      for (const u of o.autour(12, 0, 1.33)) { const F = o.ici(u, 1.322); o.forme(F, [[0, .046], [.019, .012], [.011, .012], [.026, -.02], [.005, -.02], [.005, -.034], [-.005, -.034], [-.005, -.02], [-.026, -.02], [-.011, .012], [-.019, .012]], o.c2, .0028, { muet: true, fin: 0 }); }
      for (const u of o.autour(12, .5, 1.33)) o.forme(o.ici(u, 1.325), [[0, .014], [.012, 0], [0, -.014], [-.012, 0]], o.c3, .0028, { muet: true, fin: 0 });
      o.bande(-PI, PI, 48, u => 1.262 - zig(u), u => 1.250 - zig(u), .0028, o.c2, "tricot", 1, { boucle: true, muet: true });
      o.bande(-PI, PI, 24, () => 1.222, () => 1.212, .0028, o.c3, "tricot", 1, { boucle: true, muet: true }); },
      anneaux: [[.34, .40, 2], [.44, .47, 3]] },
    /* les os, peints : la colonne et les côtes derrière, les côtes et le sternum devant */
    squelette: { nom: "Squelette", dessus(o) {
      for (const [F, cote] of [[o.dos, 1], [o.devant, 0]]) {
        for (let k = 0; k < 5; k++) { const y = 1.405 - k * .049, l = [.128, .138, .138, .128, .108][k], n = 5, H = [], B = [], x0 = cote ? .026 : .022;
          for (let i = 0; i <= n; i++) { const t = i / n, x = x0 + (l - x0) * t, c = y + (cote ? .02 : -.004) * Math.sin(PI * t * .8) - (cote ? .034 : -.03) * t * t, e = .0095 * (1 - .35 * t); H.push([x, c + e]); B.push([x, c - e]); }
          paires(s => o.lame(F, [...H, ...B.slice().reverse()].map(([x, z]) => [s * x, z]), o.c2, .003)); }
        if (cote) { for (let k = 0; k < 8; k++) { const y = 1.44 - k * .0455; o.forme(F, [[-.009, .015], [.009, .015], [.017, .004], [.009, -.013], [-.009, -.013], [-.017, .004]].map(([x, z]) => [x, y + z]), o.c2, .0036, { muet: true, fin: 0 }); } }
        else o.forme(F, [[-.013, 1.425], [.013, 1.425], [.010, 1.36], [.012, 1.24], [0, 1.205], [-.012, 1.24], [-.010, 1.36]], o.c2, .0036, { fin: .05 }); } } },
  };

  /* cache(u, y) d'un bas ou d'un petit plus : vrai là où il couvre toujours le haut (rien ne s'y fabrique) */
  /* ---------- les bas ----------
     cuisse(o) et mollet(o) : des anneaux [t, largeur, profondeur, couleur, vers l'avant] de la hanche au genou, puis du genou à la cheville ; o.rh, o.rg, o.rcv : les rayons de la jambe nue ;
     o.galbe(t, plus, couleur) : le mollet, épaissi ; o.mollet : les anneaux déjà faits (la peau et la chaussette), pour n'en changer que le haut. buste(o) : ce qui monte sur le haut. */
  // le haut de la salopette : la bavette devant, une pointe entre les bretelles derrière
  const BAVETTE = u => { const a = milieu(u), d = PI - a; return a < PI / 2 ? 1.022 + .272 * lis(.78, .50, a) : 1.022 + .135 * Math.pow(lis(1.05, .10, d), 1.4); };
  const large = o => [[0, .072, .072, o.b1], [.22, o.rh + .012, o.rh + .012, o.b1], [1, o.rg + .02, o.rg + .02, o.b1]];
  const BAS = {
    cuissard: { nom: "Cuissard" }, short: { nom: "Short" }, pantalon: { nom: "Pantalon" },
    /* le collant d'hiver : comme le cuissard, jusqu'à la cheville, une bande sur toute la jambe */
    collant: { nom: "Collant long", cuisse: o => [[0, .07, .07, o.b1], [.13, o.rr(.13), o.rr(.13), o.cote], [.4, o.rr(.4) * 1.02, o.rr(.4) * 1.08, o.cote, .004], [.84, o.rg + .008, o.rg + .010, o.cote, .003], [1, o.rg + .004, o.rg + .004, o.b1]],
      mollet: o => [[0, .062, .062, o.cote], ...[.12, .29, .43, .6, .8].map(t => o.galbe(t, .005, o.cote)), o.galbe(.93, .007, o.b2), o.galbe(.965, .007, o.colS), o.galbe(1, .004, o.colS)] },
    /* la culotte de golf : bouffante jusque sous le genou, une bande boutonnée, puis la chaussette */
    golf: { nom: "Culotte de golf", hautes: .2, cuisse: o => [[0, .072, .072, o.b1], [.22, o.rh + .012, o.rh + .012, o.b1], [.6, o.rh + .012, o.rh + .016, o.b1], [.9, o.rg + .030, o.rg + .034, o.b1], [1, o.rg + .026, o.rg + .028, o.b1]],
      mollet: o => [[0, o.rg + .026, o.rg + .028, o.b1], [.09, o.rg + .026, o.rg + .030, o.b1, -.006], [.17, o.rg + .008, o.rg + .014, o.b1, -.010], [.17, o.rg + .011, o.rg + .018, o.b2, -.010], [.22, o.rg + .010, o.rg + .018, o.b2, -.012], [.22, o.rg, o.rg + .004, o.colS, -.012], ...o.mollet.filter(r => r[0] > .24)] },
    /* la salopette : la bavette et sa poche, les bretelles qui se rejoignent dans le dos, deux poches, le bas retroussé */
    salopette: { nom: "Salopette", cache: (u, y) => y < BAVETTE(u) - .014, cuisse: large, mollet: o => [[0, o.rg + .02, o.rg + .02, o.b1], [.76, o.rcv + .029, o.rcv + .029, o.b1], [.76, o.rcv + .035, o.rcv + .035, o.b2], [.87, o.rcv + .034, o.rcv + .034, o.b2], [.87, o.rcv + .006, o.rcv + .006, o.colS], [1, o.rcv + .004, o.rcv + .004, o.colS]],
      buste(o) { const T = o.TO, ep = (u, y) => Math.max(y < 1.0 ? .02 : .006, o.couche(u, y) + .0075), p = (u0, u1, nu, haut, bas, nv, plus, col, nom, q = {}) => o.poser(o.brut(T, Object.assign({ u0, u1, nu, haut, bas, nv, eps: (u, y) => ep(u, y) + plus, col, lisse: true, bords: false }, q)), nom);
        p(-PI, PI, 36, BAVETTE, () => .86, 7, 0, o.b1, "salopette", { boucle: true, cache: (u, y) => y < .861, bords: { haut: true, bas: false }, fond: (u, y) => o.couche(u, y) });
        p(-.27, .27, 4, () => 1.235, () => 1.135, 3, .004, o.b1, "poche", { bords: { haut: true, bas: false, gauche: false, droite: false } }); p(-.27, .27, 4, () => 1.235, () => 1.222, 1, .006, o.b2, "lisere");
        paires(s => { p(PI + s * .43 - .235, PI + s * .43 + .235, 3, () => .985, u => .902 - .020 * dent((u - PI - s * .43 + .235) / .47), 2, .004, o.nuance(o.b1), "poche");
          const pt = (u, y, e) => T(u, y, o.couche(u, y) + e), L = [], cles = [[s * .42, 1.272, .012], [s * .44, 1.40, .008], [s * .60, 1.472, .010], [s * 1.35, 1.497, .016], [s * 2.35, 1.474, .012], [s * 2.62, 1.40, .008], [s * 2.86, 1.27, .008], [s * 3.03, 1.150, .012]];
          for (let i = 0; i < cles.length - 1; i++) for (let k = 0; k < 3; k++) { const a = cles[i], b = cles[i + 1], t = k / 3; L.push(pt(...a.map((x, q) => x + (b[q] - x) * t))); } L.push(pt(...cles[cles.length - 1]));
          o.ruban(L, .030, .005, o.b1, "bretelle"); o.bouton(pt(s * .42, 1.268, .016), .011, LAITON); }); } },
  };
  /* ---------- les chaussettes : ts, où elles commencent (0 le genou, 1 la cheville) ; raies : des anneaux de la première couleur du haut ; couleur(o, côté) ---------- */
  const CHAUSSETTES = { basses: { nom: "Basses", ts: .78 }, hautes: { nom: "Hautes", ts: .45, revers: true }, rayees: { nom: "Rayées", ts: .42, raies: .078 }, depareillees: { nom: "Dépareillées", ts: .45, couleur: (o, c) => c === "l" ? o.colS : o.f.couleurs[2], raies: c => c === "l" ? .078 : 0 }, aucune: { nom: "Sans", ts: 2 } };

  /* ---------- les chaussures ----------
     o.forme(profil, couleur, plus, z0, z1, bouts) : des sections ovales du talon (0) à la pointe (1), posées sur la semelle ; o.semelle(couleur, épaisseur) la pose d'abord ; o.pave ; tige(o) : la chaussure monte sur le mollet (des anneaux, comme un bas) */
  const CHAUSSURES = {
    velo: { nom: "Vélo" }, baskets: { nom: "Baskets montantes" },
    /* les souliers de cuir : bout rapporté, lacets, petit talon */
    souliers: { nom: "Souliers de cuir", semelle: ["#4A3222", .012], faire(o) { const f = o.sombre(o.col, .74);
      o.forme(o.pied.map(([t, x, z]) => [t, x * .97, z * .96]), o.col); o.forme([[.76, .049, .0305], [.86, .0445, .0245], [1, .030, .0168]], f, .0022, undefined, undefined, [false, true]); o.forme([[0, .040, .036], [.16, .046, .043], [.27, .048, .041]], f, .0022, undefined, undefined, [true, false]);
      for (let i = 0; i < 4; i++) o.pave(.044 - i * .003, .005, .008, .002, 0, .094 - i * .0105, .36 + i * .075, "#E8DCC0", -.32); o.pave(.080, .012, .070, .004, 0, -.006, .13, "#4A3222", 0); } },
    /* les bottes de pluie : une tige large et droite, un rebord clair, une grosse semelle */
    bottes: { nom: "Bottes de pluie", semelle: ["#F0E6CE", .022], faire(o) { o.forme(o.pied.map(([t, x, z]) => [t, x + .003, z + (t < .5 ? .012 : .008)]), o.col); o.forme([[0, .043, .020], [.2, .050, .022], [.3, .051, .018]], o.sombre(o.col, .82), .003, undefined, undefined, [true, false]); },
      tige: o => { const r = o.large ? .076 : .066, b = o.sombre(o.col, .82); return [...o.mollet.filter(x => x[0] < .40), o.enPlace(.40), [.40, r - .012, r - .012, b, -.006], [.40, r + .003, r + .003, b, -.006], [.445, r + .003, r + .003, b, -.006], [.445, r, r, o.col, -.006], [.78, .058, .060, o.col, -.006], [1, .054, .058, o.col, -.002]]; } },
    /* les sandales : semelle de liège, trois brides ; on voit la chaussette (ou le pied) */
    sandales: { nom: "Sandales", semelle: ["#C79A62", .020], faire(o) { const c = o.nu ? o.f.peau : o.colS; o.forme(o.pied.map(([t, x, z]) => [t, x * .92, z * .92]), c);
      for (const [t, l, x, z] of [[.24, .020, .0475, .0535], [.50, .026, .049, .045], [.74, .026, .049, .0305]]) o.forme([[t - l / o.lg / 2, x, z], [t + l / o.lg / 2, x, z * .97]], o.col, .0015, undefined, undefined, [false, false]);
      o.pave(.010, .012, .016, .003, o.s * .049, .040, .50, LAITON, 0); } },
  };
  const GANTS = { mitaines: { nom: "Mitaines" }, longs: { nom: "Longs" }, moufles: { nom: "Moufles" }, aucun: { nom: "Sans" } };

  /* ---------- les petits plus ---------- lieu : un seul par endroit (le dernier choisi prend la place) */
  const sousLe = (u, y, y0, l, h) => Math.abs(y - y0) < h && PI - milieu(u) < l / .135;   // caché sous un sac ou un dossard : l et h, sa demi-largeur et sa demi-hauteur sûres
  const PLUS = {
    dossard: { nom: "Dossard", lieu: "dos", cache: (u, y) => sousLe(u, y, 1.2, .070, .062) }, sac: { nom: "Sac à dos", lieu: "dos", cache: (u, y) => sousLe(u, y, 1.21, .085, .10) },
    /* le sac du coursier : en travers du dos, son grand rabat, deux bandes claires */
    coursier: { nom: "Sac de coursier", lieu: "dos", cache: (u, y) => sousLe(u, y, 1.125, .115, .062), faire(o) { const c = o.c3, noir = "#24262E", s = o.TO(PI, 1.125, o.couche(PI, 1.125)), M = o.repere(s).multiply(new THREE.Matrix4().makeRotationZ(-.22));
      const L = [], cles = [[PI + .95, 1.06], [PI + .3, 1.24], [PI - .42, 1.44], [1.95, 1.488], [1.2, 1.496], [.58, 1.462], [0, 1.32], [-.75, 1.165], [-1.55, 1.06]];
      for (let i = 0; i < cles.length - 1; i++) for (let k = 0; k < 3; k++) { const [a, b] = [cles[i], cles[i + 1]], t = k / 3, u = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t, m = milieu(u); L.push(o.TO(u, y, o.couche(u, y, false) + .004 + .012 * Math.max(0, 1 - Math.abs(m - 1.45) / .6))); }
      o.ruban(L, .036, .006, noir, "sangle");
      o.bloc(M, .335, .215, .095, .038, 0, 0, .046, noir, s, "corps du sac"); o.bloc(M, .345, .165, .030, .013, 0, .035, .092, c, s, "rabat");
      for (const x of [-.095, .095]) { o.bloc(M, .024, .175, .008, .003, x, .008, .107, noir, s, "sangle"); o.bloc(M, .036, .024, .010, .003, x, -.052, .108, "#C9CED6", s, "boucle"); }
      o.bloc(M, .120, .020, .006, .002, 0, .062, .107, "#F2F1EA", s, "bande claire"); } },
    /* la grande caisse du livreur : un cube sur le dos, son couvercle, une bande claire tout autour */
    caisse: { nom: "Caisse de livreur", lieu: "dos", cache: (u, y) => sousLe(u, y, 1.24, .13, .15), faire(o) { const c = o.c3, noir = "#24262E", s = o.TO(PI, 1.24, o.couche(PI, 1.24)), M = o.repere(s).multiply(new THREE.Matrix4().makeRotationX(.10));
      paires(k => { const L = [[2.72, 1.33], [2.35, 1.46], [1.60, 1.492], [.9, 1.478], [.58, 1.40], [.62, 1.28], [1.0, 1.19], [1.6, 1.16], [2.5, 1.15]].map(([u, y]) => o.TO(k * u, y, o.couche(u, y, false) + .008)); o.ruban(L, .036, .007, noir, "sangle"); });
      o.bloc(M, .40, .40, .30, .026, 0, .035, .165, c, s, "corps du sac"); o.bloc(M, .414, .075, .314, .018, 0, .205, .165, o.sombre(c, .78), s, "rabat");
      o.bloc(M, .406, .030, .306, .010, 0, -.055, .165, "#F2F1EA", s, "bande claire"); o.bloc(M, .09, .024, .02, .006, 0, .250, .165, noir, s, "boucle"); } },
    /* l'étui à guitare, manche en l'air, en travers du dos */
    guitare: { nom: "Étui à guitare", lieu: "dos", cache: (u, y) => sousLe(u, y, 1.20, .10, .13), faire(o) { const c = o.c3 === o.c1 ? "#3A3F4C" : o.c3, noir = "#24262E", s = o.TO(PI, 1.20, o.couche(PI, 1.20)), M = o.repere(s).multiply(new THREE.Matrix4().makeRotationX(.05)).multiply(new THREE.Matrix4().makeRotationZ(.30));
      const D = [[0, -.255], [.085, -.245], [.150, -.195], [.172, -.125], [.150, -.050], [.112, .005], [.112, .050], [.132, .105], [.120, .160], [.075, .200], [.044, .235], [.038, .420], [.052, .450], [.056, .540], [.030, .575]], T = [...D, ...D.slice(1).reverse().map(([x, y]) => [-x, y])], n = T.length;
      const etui = (k, z0, z1, b) => { const p = [], ix = [], tour = (m, z) => { for (const [x, y] of T) { const l = Math.hypot(x, y) || 1; p.push(x * k - Math.sign(x) * Math.min(Math.abs(x), m), y * k - Math.sign(y) * m, z); } }; tour(b, z0); tour(0, z0 + b); tour(0, z1 - b); tour(b, z1);
        for (let r = 0; r < 3; r++) for (let i = 0; i < n; i++) { const A = r * n + i, B = r * n + (i + 1) % n; ix.push(A, B + n, A + n, A, B, B + n); } const q = T.map(([x, y]) => new THREE.Vector2(x, y)); for (const [a, b2, d] of THREE.ShapeUtils.triangulateShape(q, [])) { const g = [a, b2, d], e = new THREE.Vector2().subVectors(q[b2], q[a]).cross(new THREE.Vector2().subVectors(q[d], q[a])) > 0; ix.push(...(e ? g : [a, d, b2]).map(i => i + 3 * n)); }
        const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return g; };
      paires(k => { const L = [[2.72, 1.33], [2.35, 1.46], [1.60, 1.492], [.9, 1.478], [.58, 1.40], [.62, 1.28], [1.0, 1.19], [1.6, 1.16], [2.5, 1.15]].map(([u, y]) => o.TO(k * u, y, o.couche(u, y, false) + .008)); o.ruban(L, .032, .007, noir, "sangle"); });
      o.objet(M, etui(1, .008, .112, .018), c, s, "corps du sac"); o.bloc(M, .016, .30, .012, .004, .0, -.02, .113, o.sombre(c, .72), s, "sangle"); o.bloc(M, .115, .075, .018, .008, 0, -.145, .112, o.sombre(c, .72), s, "sangle"); for (const y of [.262, .395]) o.bloc(M, .092, .020, .122, .004, 0, y, .058, noir, s, "sangle"); } },
    /* la cape de super-héros : elle tombe des épaules, s'évase et vole derrière la selle */
    cape: { nom: "Cape", lieu: "dos", cache: (u, y) => y > 1.0 && y < 1.44 && PI - milieu(u) < .95, faire(o) { const c = o.c3 === o.c1 ? "#C93B2E" : o.c3, L = .80;
      o.drap((u, t) => { const y = 1.508 - t * (L - .05 * u * u), a = .92 + .42 * lis(.05, .6, t), yy = Math.max(.985, y), k = Math.max(0, .985 - y), v = PI + u * a, q = o.TO(v, yy, o.couche(v, yy) + .012 + .030 * lis(.05, .5, t) + .020 * lis(.2, 1, t) * Math.cos(u * 4 * PI)), p = q.p.clone();
        p.y = y; p.x += u * (.03 * t + .10 * k); p.z -= k * .34 - k * k * .3; return { p, n: q.n, os: k > 0 ? "spine_01" : q.os, os2: k > 0 ? null : q.os2, w2: k > 0 ? 0 : q.w2 }; }, 16, 6, () => c, t => 1.7 * lis(.25, 1, t), "cape");
      o.poser(o.brut(o.cou(.030), { u0: -PI, u1: PI, nu: 14, boucle: true, haut: .026, bas: -.010, nv: 2, eps: (u, v) => (o.f.haut === "pull" ? .016 : .006) + .008 * Math.sin(PI * Math.min(1, Math.max(0, (v + .010) / .036))), fond: -.012, col: c, colBord: o.sombre(c, .6), bords: { haut: true, bas: false }, lisse: true }), "foulard"); } },
    /* le boyau de rechange, croisé en huit autour des épaules, comme autrefois */
    boyau: { nom: "Boyau de rechange", lieu: "dos", faire(o) { const c = ["#A9E4F0"].includes(o.c3) ? o.c3 : "#C79A62", cles = [[PI + 1.12, 1.175], [PI + .60, 1.232], [PI, 1.328], [PI - .55, 1.430], [PI - 1.02, 1.487], [1.5, 1.507], [.98, 1.462], [.72, 1.36], [.76, 1.25], [1.1, 1.18], [1.6, 1.165], [PI - 1.12, 1.175]];
      paires(s => { const L = []; for (let i = 0; i < cles.length - 1; i++) for (let k = 0, n = i < 4 ? 3 : 1; k < n; k++) { const [a, b] = [cles[i], cles[i + 1]], t = k / n, u = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t, v = s > 0 ? u : 2 * PI - u, croise = s > 0 ? .020 * Math.exp(-Math.pow((u - PI) / .25, 2)) : 0; L.push(o.TO(v, y, o.couche(v, y) + .013 + croise)); }
        o.poser(o.balayer(L, o.ROND(.0165, 4), c), "boyau"); }); } },
    /* le foulard : noué devant, la pointe dans le dos, des pois */
    foulard: { nom: "Foulard", lieu: "cou", faire(o) { const c = o.c3 === o.c1 ? "#C93B2E" : o.c3, S = (u, y, e) => o.TO(u, y, o.couche(u, y) + e);
      o.poser(o.brut(S, { u0: PI - 1.15, u1: PI + 1.15, nu: 10, haut: 1.507, bas: u => 1.492 - .150 * Math.pow(Math.max(0, 1 - Math.abs(u - PI) / 1.15), 1.15), nv: 5, eps: .007, fond: .001, col: c, lisse: true }), "foulard");
      o.poser(o.brut(o.cou(.040), { u0: -PI, u1: PI, nu: 20, boucle: true, haut: .040, bas: -.008, nv: 3, eps: (u, v) => (o.f.haut === "pull" ? .015 : .004) + .010 * Math.sin(PI * Math.min(1, Math.max(0, (v + .008) / .048))), fond: -.012, col: c, colBord: o.sombre(c, .6), bords: { haut: true, bas: false }, lisse: true }), "foulard");
      for (const [x, y] of [[0, 1.388], [0, 1.445], [.045, 1.425], [-.045, 1.425], [.088, 1.462], [-.088, 1.462]]) { const F = (a, b, e) => { const u = o.glisser(PI, y + b, x + a); return S(u, y + b, e); }; o.rond(F, .0095, "#F4EBD5", .010, { n: 6 }); }
      const n = S(0, 1.482, .020); o.noeud(n, .020, o.sombre(c, .86), 1.15, .9, .8);
      paires(s => o.ruban([S(s * .06, 1.476, .020), S(s * .22, 1.440, .018), S(s * .34, 1.398, .012)], .030, .005, c, "pointe")); } },
    /* l'écharpe de laine : enroulée, rayée au bout, et un pan qui vole derrière dès qu'on roule */
    echarpe: { nom: "Écharpe", lieu: "cou", faire(o) { const c = o.c3 === o.c1 ? "#C93B2E" : o.c3, d = o.c2;
      for (const [h, b, e, k] of [[.052, .012, .016, 1], [.020, -.014, .021, .92]]) o.poser(o.brut(o.cou(.052), { u0: -PI, u1: PI, nu: 24, boucle: true, haut: h, bas: b, nv: 3, eps: (u, v) => .003 + e * Math.sin(PI * Math.min(1, Math.max(0, (v - b) / (h - b)))), fond: -.014, col: k === 1 ? c : o.sombre(c, k), colBord: o.sombre(c, .6), bords: { haut: true, bas: false }, lisse: true }), "echarpe");
      const p0 = o.TO(PI - .30, 1.492, .030).p, N = 9, pts = Array.from({ length: N }, (_, k) => { const t = k / (N - 1); return { p: o.V(p0.x + .030 * t + .012 * Math.sin(t * 5), p0.y - .40 * t, p0.z - .014 - .085 * t - .020 * Math.sin(t * 6.2)), n: o.V(-.12, .20 + .12 * Math.cos(t * 6.2), -1).normalize(), os: "spine_03" }; });
      o.poser(o.voile(pts, k => .036 + .008 * Math.min(1, k / 2), k => k === 5 || k === 7 ? d : c, k => 3.4 * Math.pow(k / (N - 1), 1.2)), "pan"); } },
  };

  return { HAUTS, MOTIFS, BAS, CHAUSSETTES, CHAUSSURES, GANTS, PLUS };
})();
window.HABITS = HABITS;
