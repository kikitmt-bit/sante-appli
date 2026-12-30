/* ============ les habits ============
   Tout ce qui se porte, sauf ce qui va sur la tête (chapeaux.js). La coupe d'un haut et son dessin se choisissent à part : toute coupe va avec tout dessin.
   Une pièce = une ligne ou un petit bloc ici ; en ajouter ou en retirer une ne demande rien ailleurs.
     HAUTS     nom, ep(u, y)   l'épaisseur du tissu sur le buste (0 : près du corps) ; tout ce qui se pose dessus (dessin, sac, bretelles) suit
               fin, ample, poignet   où finit la manche (0 : pas de manche, .5 : au milieu du bras, 1 : au poignet), de combien elle est large, et son bord (bande, libre, cotes)
               relief(u, y)   ce qui dépasse du tissu (la capuche) : un foulard, un sac passent par-dessus
               ourlet, uni   la hauteur du bas ; une couleur qui cache le dessin (le gilet)
               faire(o)       le col, les boutons, la capuche…
     MOTIFS    dessus(o) : des formes posées sur le tissu ; bras(o) : la même chose sur la manche ; anneaux : des bandes peintes sur la manche [de, à, couleur]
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

  /* où la coupe s'arrête : > 0 en dehors du tissu (figurine.js, decouper). La manche d'un haut sans manche : une emmanchure qui passe à x mètres du milieu sur l'épaule et s'ouvre jusque sous le bras */
  const emmanchure = (p, x, y, k) => p.y < 1.30 ? -1 : Math.abs(p.x) - (x + k * Math.pow(Math.max(0, y - p.y), 2));
  // la capuche, rabattue dans le dos : jusqu'où elle descend, et son épaisseur (0 en dehors : ce qui se pose dessus en tient compte)
  const CAPUCHE = { bas: d => 1.474 - .215 * Math.pow(Math.max(0, 1 - Math.pow(d / 1.25, 2)), 1.05), gonfle: d => lis(1.40, .10, d),
    ep(u, y) { const d = PI - milieu(u), b = CAPUCHE.bas(d); return d > 1.22 || y < b ? 0 : .046 * CAPUCHE.gonfle(d) * Math.pow(Math.min(1, (y - b) / .06), .55); } };
  /* ---------- les coupes ---------- */
  const HAUTS = {
    maillot: { nom: "Maillot", fin: .5, faire(o) { o.colDroit(); o.zip(1.482, 1.29); } },
    long: { nom: "Manches longues", fin: 1, faire(o) { o.colDroit(); o.zip(1.482, 1.29); } },
    /* le gilet coupe-vent : il cache le dessin, seules les manches du maillot dépassent, par une emmanchure gansée ; ses bandes claires font le tour et se voient de loin */
    gilet: { nom: "Gilet coupe-vent", fin: .5, ep: () => .011, uni: o => o.c3, nu: p => emmanchure(p, .150, 1.462, 4.2), nuEst: "manche", ganse: [.0052, o => o.sombre(o.c3, .62)], faire(o) {
      const g = o.c3, clair = "#F2F1EA", f = o.sombre(g, .62);
      o.encolure(() => [[.004, 1.500], [.006, 1.522, .2], [.010, 1.535, .35], [.018, 1.534, .35], [.024, 1.514, .1], [.040, 1.486]], { nv: 7, col: (u, t, i, j) => j < 2 ? o.sombre(g, .45) : j < 4 ? f : g }); o.zip(1.482, .985);
      for (const [y, l] of [[1.243, .026], [1.205, .008]]) o.bande(-PI, PI, 36, () => y + l, () => y, .0025, clair, "bande claire", 1, { boucle: true });
      o.bande(PI - .36, PI + .36, 6, () => 1.112, () => 1.106, .003, f, "poche du gilet"); o.bande(PI + .30, PI + .36, 1, () => 1.109, () => 1.092, .005, clair, "tirette"); } },
    /* la veste : sa capuche rabattue forme une vraie poche de tissu dans le haut du dos, ouverte autour du cou (on en voit la doublure) */
    veste: { nom: "Veste à capuche", fin: 1, relief: CAPUCHE.ep, cache: (u, y) => PI - milieu(u) < 1.1 && y > CAPUCHE.bas(PI - milieu(u)) + .02 && y < 1.46, ep: (u, y) => .010 + .005 * lis(1.2, 1.0, y), ample: .007, poignet: "cotes", ourlet: .04, faire(o) {
      const fonce = o.sombre(o.c1, .62), dedans = o.c2 === o.c1 ? o.sombre(o.c1, .5) : o.sombre(o.c2, .82);
      o.zip(1.470, .985);
      const T = (u, k, e) => { const b = Math.atan2(CAPUCHE.bas(PI - milieu(u)) - 1.43, .115) * 180 / PI; return o.rayon(u, b + (40 - b) * k, e); };
      o.encolure((d, u) => { const k = CAPUCHE.gonfle(d); return [[.004, 1.496], [.008 + .012 * k, 1.512 + .002 * k, .1], [.013 + .028 * k, 1.524 + .006 * k, .15], [.021 + .040 * k, 1.522 + .006 * k, .1],
          T(u, 1, .004 + .034 * k), T(u, .75, .004 + .042 * k), T(u, .50, .005 + .046 * k), T(u, .27, .005 + .045 * k), T(u, .10, .005 + .038 * k), T(u, .015, .004 + .024 * k), T(u, .0, .0015 + .005 * k), T(u, -.05, .0012)]; },
        { nu: 32, nv: 18, col: (u, t, i, j) => j < 3 ? dedans : j === 4 ? o.c2 : j > 15 ? o.sombre(o.c1, .66) : o.c1 }, "capuche");
      paires(s => { o.cordon([[s * .17, 1.474, .012], [s * .20, 1.43, .007], [s * .185, 1.375, .006]], .0032, o.c2); o.bouton(o.TS(s * .185, 1.370, .007), .006, o.sombre(o.c2, .7)); });
      paires(s => o.bande(s > 0 ? .30 : -1.02, s > 0 ? 1.02 : -.30, 6, u => 1.115 - .085 * lis(.55, 1.02, Math.abs(u)), u => 1.108 - .085 * lis(.55, 1.02, Math.abs(u)), .003, fonce, "poche")); } },
    /* la chemise : le premier bouton ouvert, un col à deux pointes pareilles, rabattu tout autour du cou ; le dos uni */
    chemise: { nom: "Chemise", fin: .56, ep: (u, y) => .008 + .013 * lis(1.36, .99, y), ample: .012, poignet: "libre", nu: p => p.z < .02 ? -1 : p.y - (1.428 + Math.abs(p.x) * 1.7), nuEst: "peau", faire(o) {
      const l = o.clair(o.c1, .12), f = o.sombre(o.c1, .62);
      // u : l'angle au cou ; vers l'avant, la chute du col part de biais : sa pointe finit à 5 cm du milieu
      const vus = new Map(), L = u => { if (vus.has(u)) return vus.get(u); const s = Math.sin(u) < 0 ? -1 : 1, a = milieu(u), av = lis(1.15, .16, a), k = Math.max(0, Math.min(1, (1.35 - a) / 1.2)), g = Math.exp(-Math.pow((a - 1.45) / .5, 2)), w = .038 + .030 * Math.pow(k, 1.6), bord = o.tombe(s * (a + .30 * k * k), w, .0055), pli = [.020 + .004 * g, 1.522 - .012 * av + .013 * g, .1];
        const l = [[.003, 1.500 - .008 * av], [.006, 1.520 - .010 * av, .15], [.011, 1.529 - .011 * av + .007 * g, .2], pli, o.tendre(u, pli, bord, .45, .0095), o.tendre(u, pli, bord, .76, .0085), bord]; vus.set(u, l); return l; };
      o.encolure((d, u) => L(u), { u0: .15, u1: 2 * PI - .15, nu: 34, boucle: false, nv: 7, col: (u, t, i, j) => j < 2 ? o.sombre(o.c1, .6) : l, bords: { bas: true, haut: false, gauche: true, droite: true }, fond: .001, colBord: f });
      o.bande(-.075, .075, 1, () => 1.424, () => .985, .0022, l, "patte", 10);
      for (let k = 0; k < 5; k++) o.bouton(o.TS(0, 1.405 - k * .088, .003), .0062, o.c2 === o.c1 ? "#F2F0E8" : o.c2); } },
    /* le gros pull : un col roulé épais, les bords en bande unie ; rien en relief dans le dos (Kiki, 30/12 : « relief horrible ») */
    pull: { nom: "Gros pull", fin: 1, ep: (u, y) => .013 + .005 * lis(1.15, 1.0, y), ample: .010, poignet: "cotes", ourlet: .050, faire(o) {
      o.encolure(() => [[.003, 1.498], [.007, 1.524, .3], [.016, 1.540, .4], [.028, 1.536, .3], [.035, 1.516, .15], [.037, 1.492], [.032, 1.462]], { nu: 28, nv: 9, col: (u, t, i, j) => j < 2 ? o.sombre(o.c2, .6) : o.c2 }); } },
    /* le débardeur : de vraies bretelles, le haut du dos et les épaules nus, un biais tout autour */
    debardeur: { nom: "Débardeur", col: false, fin: 0, nuEst: "peau", ganse: [.0036, o => o.c2], nu: p => Math.max(emmanchure(p, .118, 1.480, 5.2), p.y - (p.z > 0 ? 1.392 + .100 * Math.pow(Math.abs(p.x) / .072, 2.4) : 1.452 + .055 * Math.pow(Math.abs(p.x) / .072, 2.8))), faire() {} },
  };

  /* ---------- les dessins ---------- */
  const AISSELLE = (u, y) => y > 1.36 && Math.abs(milieu(u) - 1.55) < .16;   // sous le bras : rien ne s'y voit jamais
  // une feuille de b en pointe ; une fleur à cinq pétales ronds, son coeur, et parfois deux feuilles
  const petale = t => { const k = Math.abs(((t * 5) % 1 + 1) % 1 - .5) * 2; return .46 + .54 * Math.pow(k, .55); };
  const fleur = (o, F, r, tourne, c, coeur, feuilles) => {
    for (const a of feuilles || []) { const s = Math.sin(tourne + a), k = Math.cos(tourne + a), q = (l, w) => [r * (l * s + w * k), r * (l * k - w * s)]; o.forme(F, [q(.3, 0), q(1.02, -.33), q(1.78, 0), q(1.02, .33)], o.feuille, .0022, { muet: true, fin: 0 }); }
    o.rond(F, r, c, .0034, { n: r > .025 ? 15 : 10, tourne, bord: petale }); o.rond(F, r * .27, coeur, .0050, { n: 5, tourne });
  };
  // un losange, un sapin à trois étages, un flocon : le tricot de montagne
  const LOSANGE = k => [[0, k], [k * .85, 0], [0, -k], [-k * .85, 0]];
  const SAPIN = [[0, .040], [.015, .017], [.008, .017], [.021, -.003], [.011, -.003], [.027, -.026], [.005, -.026], [.005, -.037], [-.005, -.037], [-.005, -.026], [-.027, -.026], [-.011, -.003], [-.021, -.003], [-.008, .017], [-.015, .017]];
  const MOTIFS = {
    uni: { nom: "Uni" },
    /* la large bande des maillots d'autrefois : elle fait le tour et continue sur les manches (ton_sur_ton : la même forme sans sa couleur, pour les cyclistes croisés, atelier/adversaires.js) */
    bandes: { nom: "Bande", dessus(o) { const [a, b] = o.f.ton_sur_ton ? [o.c1, o.c1] : [o.c2, o.c3]; for (const [y0, y1, c] of [[1.328, 1.240, a], [1.340, 1.328, b], [1.240, 1.228, b]]) o.bande(-PI, PI, 40, () => y0, () => y1, .003, c, "tricot", y0 - y1 > .05 ? 3 : 1, { boucle: true, muet: true }); }, anneaux: [[.20, .23, 3], [.23, .375, 2], [.375, .405, 3]] },
    /* des pois bien ronds, en quinconce, serrés pareil tout autour  */
    pois: { nom: "Pois", dessus(o) {
      for (let j = 0; j < 7; j++) { const y = 1.4295 - j * .073; for (const u of o.autour(13, j % 2 / 2, y)) if (!(milieu(u) < .14 || AISSELLE(u, y))) o.rond(o.ici(u, y), .0230, o.c2, .0025, { n: 10 }); } },
      bras(o, B) { for (const [t, a] of [[.12, 1.2], [.12, 2.6], [.30, .5], [.30, 1.9], [.30, 3.3], [.48, 1.2], [.48, 2.6], [.66, .5], [.66, 1.9], [.66, 3.3], [.84, 1.2], [.84, 2.6]]) if (t < B.fin - .07) o.rond(B.ici(t, a), .0215, o.c2, .003, { n: 10 }); } },
    /* trois V, devant comme derrière ; ils passent sous le bras sans le toucher et repartent sur la manche */
    chevrons: { nom: "Chevrons", dessus(o) { const y = u => { const a = milieu(u); return .080 * Math.min(a, PI - a) / (PI / 2); };
      for (const [h, l, c] of [[1.268, .040, o.c2], [1.216, .022, o.c3], [1.182, .012, o.c2]]) o.bande(-PI, PI, 40, u => h + y(u), u => h - l + y(u), .003, c, "chevron", 1, { boucle: true, muet: true }); }, anneaux: [[.20, .28, 2], [.31, .355, 3], [.38, .41, 2]] },
    /* un grand éclair dans le dos, cerné (sous la capuche, plus bas et plus petit) ; un petit sur le coeur ; un liseré au bras */
    eclair: { nom: "Éclair", dessus(o) { const E = [[.12, 1], [.66, 1], [.20, .24], [.62, .24], [-.50, -1.06], [-.12, -.10], [-.52, -.10]];
      const pose = (F, x, y, k, b, e) => { const L = E.map(([a, b]) => [x + a * k, y + b * k]); o.forme(F, o.gonfler(L, b), o.c3, e, { fin: .06, muet: true }); o.forme(F, L, o.c2, e + .0018, { fin: .06, muet: true }); };
      const sac = o.f.haut === "veste"; pose(o.dos, 0, sac ? 1.150 : 1.290, sac ? .098 : .122, .0080, .003); pose(o.devant, .085, 1.355, .034, .0035, .003); }, anneaux: [[.30, .345, 3], [.345, .41, 2]] },
    /* la chemise des îles : des fleurs grandes et petites, tournées chacune à leur façon, leurs feuilles dessous */
    fleurs: { nom: "À fleurs", dessus(o) { let k = 0;
      for (let j = 0; j < 6; j++) { const y = 1.432 - j * .082; for (const u of o.autour(9, j % 2 / 2 + .12, y)) { k++; if (milieu(u) < .2 || AISSELLE(u, y)) continue; const p = k % 3 === 0;
        fleur(o, o.ici(u, y + .010 * Math.sin(k * 2.4)), p ? .022 : .034, k * 1.7, p ? o.c3 : o.c2, p ? o.c2 : o.c3, p ? null : k % 2 ? [.63, 3.14] : [1.9, 4.4]); } } },
      bras(o, B) { let k = 0; for (const [t, a] of [[.14, 2.3], [.18, .6], [.36, 1.45], [.38, 3.1], [.60, 2.2], [.62, .8], [.80, 1.5]]) if (t < B.fin - .1) { k++; fleur(o, B.ici(t, a), k % 2 ? .031 : .022, k * 2.1, k % 2 ? o.c2 : o.c3, k % 2 ? o.c3 : o.c2); } } },
    /* le tricot des pulls de montagne : des dents, un rang de sapins et de flocons, puis des mailles semées jusqu'en bas */
    jacquard: { nom: "Tricot de montagne", dessus(o) { const N = 26, d = u => .020 * dent(u / (2 * PI) * N), tour = (h, b, c, n = 26) => o.bande(-PI, PI, n, h, b, .0028, c, "tricot", 1, { boucle: true, muet: true });
      tour(() => 1.418, () => 1.408, o.c3); tour(() => 1.401, u => 1.396 - d(u), o.c2, 52); tour(u => 1.262 + d(u), () => 1.257, o.c2, 52); tour(() => 1.250, () => 1.240, o.c3);
      o.autour(18, 0, 1.33).forEach((u, i) => { const F = o.ici(u, 1.328); if (i % 2) o.forme(F, SAPIN, o.c2, .0028, { muet: true, fin: 0 }); else { for (let a = 0; a < 3; a++) { const s = Math.sin(a * PI / 3), c = Math.cos(a * PI / 3), q = (l, w) => [l * s + w * c, l * c - w * s]; o.forme(F, [q(.023, -.0042), q(.023, .0042), q(-.023, .0042), q(-.023, -.0042)], o.c2, .0028 + a * .0006, { muet: true, fin: 0 }); } o.forme(F, LOSANGE(.008), o.c3, .0050, { muet: true, fin: 0 }); } });
      for (const [j, y] of [1.207, 1.160, 1.066, 1.019].entries()) { for (const u of o.autour(18, j % 2 / 2, y)) if (milieu(u) > .12) o.forme(o.ici(u, y), LOSANGE(.0095), o.c2, .0028, { muet: true, fin: 0 }); } },
      bras(o, B) { for (const [t, d] of [[.56, 0], [.72, .5], [.88, 0]]) if (t < B.fin - .05) for (let k = 0; k < 6; k++) o.forme(B.ici(t, (k + d) * PI / 3), LOSANGE(.0095), o.c2, .003, { muet: true, fin: 0 }); },
      anneaux: [[.20, .235, 3], [.25, .36, 2], [.375, .41, 3]] },
  };

  /* cache(u, y) d'un haut (sa capuche), d'un bas ou d'un petit plus : vrai là où il couvre toujours le haut (rien ne s'y fabrique) */
  /* ---------- les bas ----------
     cuisse(o) et mollet(o) : des anneaux [t, largeur, profondeur, couleur, vers l'avant] de la hanche au genou, puis du genou à la cheville ; o.rh, o.rg, o.rcv : les rayons de la jambe nue ;
     o.galbe(t, plus, couleur) : le mollet, épaissi ; o.mollet : les anneaux déjà faits (la peau et la chaussette), pour n'en changer que le haut. buste(o) : ce qui monte sur le haut. */
  // le haut de la salopette : la bavette devant, une pointe entre les bretelles derrière
  const BAVETTE = u => { const a = milieu(u), d = PI - a; return a < PI / 2 ? 1.022 + .272 * lis(.78, .50, a) : 1.022 + .135 * Math.pow(lis(1.05, .10, d), 1.4); };
  const large = o => [[0, .072, .072, o.b1], [.22, o.rh + .012, o.rh + .012, o.b1], [1, o.rg + .02, o.rg + .02, o.b1]];
  // une poche plaquée : sa couture seule, un trait qui suit la forme (posée en plein, la fesse la traverserait)
  const cerne = (o, F, L, l, c, e) => { const Q = []; for (let i = 0; i < L.length - 1; i++) { const [a, b] = [L[i], L[i + 1]], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / .014)); for (let k = 0; k < n; k++) Q.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); } o.trait(F, [...Q, L[L.length - 1]], l, c, e); };
  const pocheArriere = (o, s, T, haut, bas) => { const u = PI + s * .52, F = (x, y, e) => T(u + x / .135, y, e), f = o.sombre(o.b1, .68); cerne(o, F, [[-.037, haut], [-.036, bas + .009], [0, bas + .004], [.036, bas + .009], [.037, haut]], .0062, f, .0030); cerne(o, F, [[-.040, haut], [.040, haut]], .0095, f, .0036); };
  const BAS = {
    /* le cuissard : une pièce de la seconde couleur part de la fesse et s'élargit vers le genou */
    cuissard: { nom: "Cuissard", surCuisse: o => o.piece(.06, .665, 7, t => 2.15 - .85 * lis(.05, .7, t) - .05 - .36 * lis(.05, .6, t), t => 2.15 - .85 * lis(.05, .7, t) + .05 + .30 * lis(.05, .6, t), .0012, o.b2) },
    /* le short de sport : ample, un peu au-dessus du genou, une bande sur le côté */
    short: { nom: "Short", surCuisse(o) { o.piece(.05, .628, 8, () => 1.41, () => 1.77, .0014, o.b2); } },
    /* le pantalon : droit puis resserré, un revers sur la cheville, deux poches derrière, la pince à droite */
    pantalon: { nom: "Pantalon", dos(o) { paires(s => pocheArriere(o, s, o.TO, .922, .866)); } },
    /* la culotte de golf : bouffante jusque sous le genou, une bande boutonnée, puis la chaussette */
    golf: { nom: "Culotte de golf", hautes: .2, cuisse: o => [[0, .072, .072, o.b1], [.22, o.rh + .012, o.rh + .012, o.b1], [.6, o.rh + .012, o.rh + .016, o.b1], [.9, o.rg + .030, o.rg + .034, o.b1], [1, o.rg + .026, o.rg + .028, o.b1]],
      mollet: o => [[0, o.rg + .026, o.rg + .028, o.b1], [.09, o.rg + .028, o.rg + .032, o.b1, -.006], [.165, o.rg + .020, o.rg + .026, o.b1, -.010], [.18, o.rg + .008, o.rg + .016, o.b1, -.010], [.18, o.rg + .012, o.rg + .019, o.b2, -.010], [.235, o.rg + .010, o.rg + .018, o.b2, -.012], [.235, o.rg + .004, o.rg + .010, o.colS, -.012], ...o.mollet.filter(r => r[0] > .27)],
      surMollet(o) { for (const a of [1.36, 1.74]) o.bouton(o.sur(.207, a, .002), .0062, LAITON); } },
    /* la salopette : la bavette et sa poche, les bretelles qui se rejoignent dans le dos, deux poches, le bas retroussé */
    salopette: { nom: "Salopette", cache: (u, y) => y < BAVETTE(u) - .014, cuisse: large, mollet: o => { const l = o.clair(o.b1, .13); return [[0, o.rg + .02, o.rg + .02, o.b1], [.18, o.rg + .023, o.rg + .026, o.b1, -.006], [.45, o.rg + .017, o.rg + .021, o.b1, -.006], [.80, o.rcv + .020, o.rcv + .023, o.b1, -.004], [.80, o.rcv + .026, o.rcv + .029, l, -.004], [.895, o.rcv + .025, o.rcv + .028, l, -.004], [.895, o.rcv - .005, o.rcv - .002, o.colS, -.004], [1, o.rcv - .006, o.rcv - .003, o.colS, -.002]]; },
      buste(o) { const f = o.sombre(o.b1, .70), S = (u, y, e = 0) => o.TO(u, y, (o.epais(u, y) + .0105 + .005 * lis(1.05, 1.0, y) + e) * lis(.833, .868, y)), p = (u0, u1, nu, haut, bas, nv, e, col, nom, q = {}) => o.poser(o.brut(S, Object.assign({ u0, u1, nu, haut, bas, nv, eps: e, col, lisse: true, bords: false }, q)), nom);
        p(-PI, PI, 40, BAVETTE, () => .832, 11, 0, o.b1, "salopette", { boucle: true, bords: { haut: true, bas: false }, fond: -.009, colBord: f });
        p(-PI, PI, 40, u => BAVETTE(u) - .010, u => BAVETTE(u) - .0155, 1, .0014, o.b2, "lisere", { boucle: true });
        cerne(o, (x, y, e) => S(o.glisser(0, y, x), y, e), [[-.036, 1.226], [-.036, 1.136], [.036, 1.136], [.036, 1.226]], .0065, f, .0025); cerne(o, (x, y, e) => S(o.glisser(0, y, x), y, e), [[-.039, 1.229], [.039, 1.229]], .010, f, .0030);
        paires(s => { pocheArriere(o, s, S, .940, .872);
          o.bretelle(s, k => k < .5 ? .062 + .046 * lis(0, .4, k) : .108 - .090 * lis(.52, 1, k), 1.264, 1.148, .030, .0070, o.b1, "salopette"); o.bouton(S(s * .44, 1.262, .009), .0105, LAITON); }); } },
  };
  /* ---------- les chaussettes : ts, où elles commencent (0 le genou, 1 la cheville) ; bord : la hauteur du bord-côte ; raies : des anneaux de la première couleur du haut [de, à], comptés depuis le haut ---------- */
  const CHAUSSETTES = { aucune: { nom: "Sans", ts: 2 }, basses: { nom: "Basses", ts: .87, bord: .034 }, hautes: { nom: "Hautes", ts: .43, bord: .05 }, rayees: { nom: "Rayées", ts: .40, bord: .035, raies: [[.055, .090], [.115, .150], [.175, .210]] } };

  /* ---------- les chaussures ----------
     talon, galbe : la longueur de son arrondi, de combien il se creuse vers la cheville ; semelle : [couleur, épaisseur, couleur du flanc] ; haut : la hauteur du dessus, du talon (0) à la pointe (1) ; tige : jusqu'où monte une montante (elle suit alors la jambe).
     o.dessus(peint(t, a), ouvre(t), [rayon, couleur du bourrelet]) ; o.bande, o.cordon, o.lacets, o.rond, o.pave : ce qu'on pose dessus ; a : 0 dehors, PI / 2 le cou-de-pied, PI dedans */
  const basse = (talon, creux, langue) => t => t > .44 ? 1 : creux + (talon - creux) * lis(.20, .0, t) + (langue - creux) * lis(.20, .36, t);   // la ligne d'une ouverture basse : le talon, le creux sous la malléole, la languette
  const CHAUSSURES = {
    /* la chaussure de route : coque lisse, talon renforcé, une sangle et une molette, la cale sous l'avant */
    velo: { nom: "Vélo", semelle: ["#1E1F26", .012], haut: [[0, .118], [.26, .118], [.36, .094], [.45, .076], [.56, .060], [.70, .047], [.85, .037], [1, .026]], faire(o) { const noir = "#1C1C22", k = o.clarte > .3 ? noir : "#C9CED6", f = o.sombre(o.col, .86);
      o.dessus((t, a) => t < .10 ? o.clarte > .3 ? o.sombre(o.col, .80) : o.clair(o.col, .14) : t > .60 && t < .84 && Math.abs(a - PI / 2) < .56 ? f : o.col, basse(.100, .080, .104), [.0058, k]);
      o.bande(.655, .735, .30, 2.9, .0026, k); o.bande(.43, .51, .12, 2.6, .0026, k, .012); o.rond(.475, .52, .0135, .0085, k, o.clarte > .3 ? "#8E939E" : noir); o.pave(.70, -.004, .052, .010, .058, .003, noir); } },
    /* la basket basse : bout et semelle de gomme, un filet de couleur sur la semelle, deux bandes sur le côté, la languette et ses lacets */
    baskets: { nom: "Baskets", talon: .24, galbe: 1, semelle: ["#F4F0E6", .022], large: [[0, .0420], [.12, .0432], [.30, .0425], [.45, .0435], [.62, .0475], [.76, .0472], [.90, .0425], [1, .0360]], haut: [[0, .120], [.26, .120], [.36, .096], [.45, .078], [.56, .062], [.70, .049], [.85, .039], [1, .027]], faire(o) { const blanc = "#F4F0E6", clair = o.clarte > .72, d = clair ? "#2F5D50" : blanc, f = o.sombre(o.col, .80);
      o.dessus((t, a) => t > .86 ? blanc : t > .36 && t < .70 && Math.abs(a - PI / 2) < .34 ? f : o.col, basse(.098, .076, .106), [.0060, clair ? d : o.clair(o.col, .16)]);
      for (const t of [.445, .530]) o.bande(t, t + .040, .06, .80, .0016, d, .060);
      o.lacets(.42, .68, 5, .40, .0027, clair ? d : blanc); } },
    /* les souliers de cuir : talon rond, bout lisse, lacets fins, une semelle mince et son petit talon */
    souliers: { nom: "Souliers de cuir", talon: .24, galbe: 1, semelle: ["#3A2618", .010, "#5A3D28"], haut: [[0, .112], [.26, .112], [.36, .090], [.45, .073], [.56, .057], [.70, .045], [.85, .037], [1, .027]], large: [[0, .0405], [.12, .0420], [.30, .0412], [.45, .0420], [.62, .0455], [.74, .0445], [.88, .0385], [1, .0310]], faire(o) { const f = o.sombre(o.col, .80);
      o.dessus((t, a) => t > .80 ? f : t > .36 && t < .60 && Math.abs(a - PI / 2) < .30 ? o.sombre(o.col, .66) : o.col, basse(.092, .072, .100), [.0036, o.sombre(o.col, .66)]);
      o.lacets(.42, .585, 4, .34, .0021, "#E4D6B8"); o.pave(.140, -.004, .066, .013, .064, .010, "#3A2618"); } },
    /* les sandales : semelle de liège, deux brides qui partent de la semelle, une troisième qui fait le tour du talon ; on voit la chaussette, ou le pied et ses orteils */
    sandales: { nom: "Sandales", talon: .28, galbe: 1.5, semelle: ["#5A4030", .018, "#C79A62"], large: [[0, .0335], [.12, .0352], [.30, .0368], [.45, .0405], [.62, .0445], [.74, .0445], [.88, .0410], [1, .0350]], haut: [[0, .090], [.26, .098], [.36, .086], [.45, .070], [.56, .053], [.70, .040], [.84, .030], [1, .020]], faire(o) { const c = o.nu ? o.f.peau : o.colS;
      o.dessus(() => c); if (o.nu) for (let k = 0; k < 5; k++) o.boule(.955 - .018 * k - .006 * k * k, o.s * (-.024 + .0128 * k), .012, [.0125, .0095, .0092, .0088, .0085][k], c);
      for (const [t, l] of [[.42, .115], [.63, .135]]) { o.bande(t, t + l, 0, PI, .0040, o.col); o.bande(t + l / 2 - .018, t + l / 2 + .018, .36, .62, .0062, LAITON); } o.contour(.50, .050, .016, .0040, o.col); } },
  };
  const GANTS = { mitaines: { nom: "Mitaines" }, longs: { nom: "Longs" }, aucun: { nom: "Sans" } };

  /* ---------- les petits plus ---------- lieu : un seul par endroit (le dernier choisi prend la place) */
  const sousLe = (u, y, y0, l, h) => Math.abs(y - y0) < h && PI - milieu(u) < l / .135;   // caché sous un sac ou un dossard : l et h, sa demi-largeur et sa demi-hauteur sûres
  /* les chiffres du dossard : des traits dans une case de 1 sur 1,6 */
  const arc = (x, y, rx, ry, a, b, n) => Array.from({ length: n + 1 }, (_, k) => { const t = (a + (b - a) * k / n) * PI / 180; return [x + rx * Math.cos(t), y + ry * Math.sin(t)]; }), SIX = [...arc(.40, -.24, .82, .94, 112, 176, 5), ...arc(0, -.29, .42, .42, 170, 545, 14)];
  const CHIFFRES = [[arc(0, 0, .42, .71, 90, 452, 16)], [[[.06, .78], [.06, -.78]], [[-.34, .40], [.08, .70]]], [[...arc(0, .30, .41, .41, 165, -32, 9), [-.40, -.66]], [[-.46, -.70], [.46, -.70]]], [arc(-.03, .35, .39, .36, 155, -92, 9), arc(-.03, -.35, .44, .36, 92, -155, 9)], [[[.20, -.78], [.20, .78]], [[.24, .74], [-.42, -.34]], [[-.50, -.32], [.48, -.32]]], [[[.38, .70], [-.34, .70]], [[-.26, .78], [-.33, .02]], arc(-.02, -.26, .43, .44, 135, -150, 11)], [SIX], [[[-.46, .70], [.46, .70]], [[.40, .72], [-.12, -.78]]], [arc(0, .37, .35, .34, -90, 272, 13), arc(0, -.33, .43, .38, 90, 452, 14)], [SIX.map(([x, y]) => [-x, -y])]];
  const PLUS = {
    /* le dossard : du papier épinglé aux quatre coins, une bande de couleur en haut, un vrai numéro */
    dossard: { nom: "Dossard", lieu: "dos", cache: (u, y) => sousLe(u, y, 1.2, .070, .058), faire(o) { const L = Math.max(o.couche(PI, 1.2), o.couche(PI, 1.27)), F = (x, y, e) => o.TO(o.glisser(PI, y, x), y, L + e), dU = .088 / .135, c = o.c3 === o.c1 ? "#C93B2E" : o.c3, txt = String(o.f.numero ?? 23);
      const q = (haut, bas, nv, e, col, bords) => o.poser(o.brut(o.TO, { u0: PI - dU, u1: PI + dU, nu: 8, haut, bas, nv, eps: L + e, fond: L - .001, col, lisse: true, bords }), "dossard");
      q(1.276, 1.126, 5, .004, "#F7F4EC", true); q(1.273, 1.254, 1, .0050, c, false); q(1.136, 1.129, 1, .0050, c, false);
      [...txt].forEach((ch, i) => { for (const L2 of CHIFFRES[+ch] || []) o.trait(F, L2.map(([x, y]) => [(i - (txt.length - 1) / 2) * .070 + x * .058, 1.1955 + y * .058]), .0165, "#1C1C22", .0056); });
      for (const [x, y] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) o.bouton(F(x * .079, 1.201 + y * .063, .006), .0052, "#8D949E"); } },
    /* la cape de super-héros : froncée au col, elle tombe des épaules, s'évase en grands plis et vole derrière la selle */
    cape: { nom: "Cape", lieu: "dos", cache: (u, y) => y > 1.02 && y < 1.42 && PI - milieu(u) < .85, faire(o) { const c = o.c3 === o.c1 ? "#C93B2E" : o.c3, L = .80, gros = { chemise: .012, pull: .018, gilet: .008 }[o.f.haut] || 0, pli = (u, t) => Math.cos(u * 5 * PI) * (.004 + .024 * lis(.05, 1, t));
      o.drap((u, t) => { const y = 1.512 - t * (L - .07 * u * u), a = .74 + .30 * lis(0, .16, t) + .28 * lis(.12, .6, t), yy = Math.max(.985, y), k = Math.max(0, .985 - y), v = PI + u * a, q = o.TO(v, yy, o.couche(v, yy) + .021 + gros * (1 - lis(.1, .4, t)) + .027 * lis(.04, .4, t) * (1 - .5 * u * u) + pli(u, t)), p = q.p.clone();
        p.y = y; p.x += -u * (.03 * t + .12 * k); p.z -= k * .36 - k * k * .3; return { p, n: q.n, os: k > 0 ? "spine_01" : q.os, os2: k > 0 ? null : q.os2, w2: k > 0 ? 0 : q.w2 }; }, 30, 8, (i, j) => j === 7 ? o.sombre(c, .80) : c, t => 1.6 * lis(.25, 1, t), "cape");
      if (!o.f.extras.has("foulard")) o.encolure(() => [[.010, 1.504], [.014, 1.522, .2], [.024, 1.530, .25], [.034, 1.520, .1], [.040, 1.500]], { nu: 22, nv: 6, col: (u, t, i, j) => i % 2 && j > 1 ? o.sombre(c, .84) : c }, "foulard");
      const n = o.TS(0, 1.478, .016); if (!o.f.extras.has("foulard")) o.noeud(n, .017, LAITON, 1, 1, .45); } },
    /* le foulard : roulé autour du cou, noué devant, la pointe à pois dans le dos */
    foulard: { nom: "Foulard", lieu: "cou", faire(o) { const c = o.c3 === o.c1 ? "#C93B2E" : o.c3, f = o.sombre(c, .80), S = (u, y, e) => o.TO(u, y, o.couche(u, y) + e), gros = o.f.haut === "pull" ? .014 : 0, L = 1.12, bas = u => 1.490 - .250 * Math.pow(Math.max(0, 1 - Math.abs(u - PI) / L), 1.05);
      o.poser(o.brut(S, { u0: PI - L, u1: PI + L, nu: 14, haut: 1.505, bas, nv: 6, eps: (u, y) => .0075 + .003 * Math.cos((u - PI) * 9) * lis(1.33, 1.46, y), fond: .001, col: c, colBord: f, lisse: true }), "foulard");
      for (const e of [1, -1]) o.poser(o.brut(S, { u0: PI, u1: PI + e * L, nu: 7, haut: u => bas(u) + .014, bas: u => bas(u) + .007, nv: 1, eps: .0112, col: "#F4EBD5", bords: false, lisse: true }), "lisere");
      o.encolure((d, u) => { const p = .003 * Math.cos(u * 7 + 1); return [[.006 + gros, 1.500], [.010 + gros + p, 1.520, .2], [.022 + gros, 1.530 + p, .25], [.036 + gros + p, 1.518, .1], [.036 + gros, 1.496]]; }, { nu: 28, nv: 7, col: (u, t, i, j) => j < 2 ? f : c }, "foulard");
      for (const [x, y] of [[0, 1.306], [0, 1.372], [0, 1.438], [.047, 1.405], [-.047, 1.405], [.094, 1.446], [-.094, 1.446]]) { const F = (a, b, e) => S(o.glisser(PI, y + b, x + a), y + b, e); o.rond(F, .0098, "#F4EBD5", .0112, { n: 7 }); }
      const n = S(0, 1.478, .026); o.noeud(n, .019, f, 1.1, .9, .8);
      paires(s => o.ruban([S(s * .06, 1.472, .024), S(s * .24, 1.436, .020), S(s * .38, 1.388, .012)], .032, .006, c, "pointe")); } },
  };

  return { HAUTS, MOTIFS, BAS, CHAUSSETTES, CHAUSSURES, GANTS, PLUS };
})();
window.HABITS = HABITS;
