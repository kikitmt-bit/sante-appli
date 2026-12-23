/* ============ les roues du garage ============
   Une roue = une ligne de ROUES_VELO : ce qu'il y a entre le moyeu et le pneu (le pneu, le moyeu, le disque et la cassette sont dans velopop.js, les mêmes pour toutes).
     nom, faire(o)     son nom et sa fabrication ; o : C le centre, rj le rayon de la jante, W la demi-largeur du pneu, mw la largeur du moyeu, C1 la couleur de la jante, C2 la deuxième couleur du cadre,
                       et les outils : jante, plaque (découpée, percée), lame, bras (ce qui s'efface quand la roue tourne vite), dur (ce qui reste), rayon (un fil), voile
     voile             ce que devient la roue quand elle tourne vite : 1 = des rayons (léger), plus = une roue presque pleine ; 0 = rien ne s'efface
   Rien de plus fin qu'un point ne reste sur une roue qui tourne : tout ce qui est découpé s'efface dans le voile. Après chaque retouche : tests/melanges.py et tests/poids.py. */
const ROUES_VELO = (function () {
  "use strict";
  const PI = Math.PI, BOIS = "#B9834C", BOIS2 = "#9A6636", FIL = "#B8BCC4";
  const tour = (n, f, a0 = 0) => Array.from({ length: n }, (_, k) => f(a0 + k / n * 2 * PI, k));
  const rond = (r, n, u = 0, v = 0) => tour(n, a => [u + Math.cos(a) * r, v + Math.sin(a) * r]);
  const pol = (r, a) => [Math.cos(a) * r, Math.sin(a) * r];

  return {
    rayons: { nom: "Rayons", voile: 1,
      faire(o) { o.jante(); for (let k = 0; k < 16; k++) { const a = k / 16 * PI * 2, s = k % 2 ? 1 : -1; o.rayon([s * (o.mw / 2 - .025), .02, a], [0, o.rj, a + .2], .0035, FIL, "fin"); } o.voile([[.032, o.rj - .006, FIL]]); } },

    /* la jante haute des rouleurs : un grand V de carbone, un filet clair, peu de rayons */
    hautes: { nom: "Jantes hautes", voile: .8,
      faire(o) { const h = Math.min(.07, o.rj * .3), r = o.rj - h; o.tourner([[o.rj + .012, .0125], [o.rj - h * .45, .0125], [r, .004]], o.C1); o.tourner([[o.rj - h * .3, .0131], [o.rj - h * .52, .0131]], o.C2, 0);
        for (let k = 0; k < 12; k++) { const a = k / 12 * PI * 2, s = k % 2 ? 1 : -1; o.rayon([s * (o.mw / 2 - .025), .02, a], [0, r + .004, a + .12], .0035, FIL, "fin"); } o.voile([[.032, r, FIL]]); } },

    batons3: { nom: "Trois bâtons", voile: 1,
      faire(o) { o.jante(); for (let k = 0; k < 3; k++) { const a = k / 3 * PI * 2 + .3; o.baton(a, .027, .039, .6); } o.voile([[.032, o.rj - .006, o.C1]]); } },

    branches5: { nom: "Cinq branches", voile: 1,
      faire(o) { o.jante(); for (let k = 0; k < 5; k++) o.baton(k / 5 * PI * 2 + .3, .0144, .0208, 1); o.voile([[.032, o.rj - .006, o.C1]]); } },

    /* sept pales courbées, comme une turbine */
    turbine: { nom: "Turbine", voile: 1.15,
      faire(o) { o.jante(); const n = 6, r0 = .026, r1 = o.rj - .006, seg = 7;
        for (let k = 0; k < n; k++) { const a = k / n * PI * 2, bord = d => Array.from({ length: seg + 1 }, (_, i) => { const t = i / seg; return pol(r0 + (r1 - r0) * t, a + 1.05 * t ** 1.4 + d * (.6 - .3 * t)); });
          o.plaque(bord(-.5).concat(bord(.5).reverse()), .013, o.C1); }
        o.voile([[.032, o.rj - .006, o.C1]]); } },

    /* la roue pleine des pistards : bombée vers le moyeu, trois comètes de la deuxième couleur ; à grande vitesse, les comètes se fondent */
    pleine: { nom: "Lenticulaires", voile: 0,
      faire(o) { o.tourner([[o.rj + .012, .0125], [o.rj * .5, .0165], [.026, .021]], o.C1);
        for (let k = 0; k < 3; k++) { const a = k / 3 * PI * 2, seg = 11, r = o.rj, q = d => Array.from({ length: seg + 1 }, (_, i) => { const t = i / seg; return pol(r * (.74 - .3 * t ** 1.3 + d * .17 * Math.sqrt(Math.min(1, t * 9)) * (1 - t) ** .9), a + 1.85 * t - .1 * Math.max(0, 1 - t * 9)); }); o.decor(q(-1).concat(q(1).slice(1, -1).reverse()), o.C2, r => .0156 + .008 * (.98 - r / o.rj)); } } },

    /* un disque percé de six grands trous */
    ajouree: { nom: "Ajourée", voile: 1.7,
      faire(o) { const m = (o.rj + .03) / 2; o.jante(); o.plaque(rond(o.rj - .004, 28), .012, o.C1, tour(6, a => rond((o.rj - .03) * .29, 12, ...pol(m + .004, a)))); o.voile([[.032, o.rj - .006, o.C1]]); } },

    /* une étoile à cinq branches, de la couleur de la jante, sur un coeur de la deuxième couleur */
    etoile: { nom: "Étoile", voile: 1.2,
      faire(o) { o.jante(); o.plaque(tour(10, (a, k) => pol(k % 2 ? o.rj * .42 : o.rj - .002, a), .3), .013, o.C1); o.dur(rond(o.rj * .2, 12), .019, o.C2); o.voile([[o.rj * .2, o.rj - .006, o.C1]]); } },

    /* une marguerite : huit pétales et un coeur */
    marguerite: { nom: "Marguerite", voile: 1.5,
      faire(o) { o.jante(o.C2); const r0 = o.rj * .2, r1 = o.rj - .012;
        for (let k = 0; k < 8; k++) { const a = k / 8 * PI * 2, larg = o.rj * .145, Q = [[0, .35], [.4, .78], [.7, 1], [.86, .92], [.96, .55], [1, 0]], f = s => Q.map(([t, w]) => { const r = r0 + (r1 - r0) * t, l = w * larg * s; return [Math.cos(a) * r - Math.sin(a) * l, Math.sin(a) * r + Math.cos(a) * l]; });
          o.plaque(f(-1).concat(f(1).slice(0, -1).reverse()), .011, o.C1); }
        o.dur(rond(o.rj * .27, 14), .02, o.C2); o.voile([[o.rj * .27, o.rj - .006, o.C1]]); } },

    /* la roue de charrette : dix rayons tournés, un gros moyeu cerclé de fer, une jante en bois épaisse */
    bois: { nom: "De charrette", voile: 1.2,
      faire(o) { const h = Math.min(.034, o.rj * .16); o.tourner([[o.rj + .012, .014], [o.rj - h, .014]], BOIS); for (let k = 0; k < 10; k++) { const a = k / 10 * PI * 2; o.baton(a, .0125, .0085, 1, BOIS2, o.rj - h + .004); }
        o.moyeu([[-.5, .03], [-.3, .043], [.3, .043], [.5, .03]], BOIS); for (const s of [-1, 1]) o.moyeu([[s * .3 - .06, .046], [s * .3 + .06, .046]], "#55585F"); o.voile([[.045, o.rj - h, BOIS2]]); } },
  };
})();
