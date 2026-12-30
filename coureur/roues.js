/* ============ les roues du garage ============
   Une roue = une ligne de ROUES_VELO : ce qu'il y a entre le moyeu et le pneu (le pneu, le moyeu, le disque et la cassette sont dans velopop.js, les mêmes pour toutes).
     nom, faire(o)     son nom et sa fabrication ; o : C le centre, rj le rayon de la jante, W la demi-largeur du pneu, mw la largeur du moyeu, C1 la couleur de la jante, C2 la deuxième couleur du cadre, pres(a, b) : a de près (au vestiaire), b en roulant,
                       et les outils : jante, tourner (une forme autour de l'axe), lame (un tube plat qui suit une ligne : une pale, un rayon galbé, un pétale), plaque (découpée, percée), facettes, ecusson (un dessin sur la jante),
                       dome (le coeur, bombé des deux côtés), rayon (un fil), voile. Ce qui n'est pas pareil tout autour (« rayons ») s'efface quand la roue tourne vite
     voile             ce que devient la roue quand elle tourne vite : [de, à, couleur] ; 1 = des rayons (léger), plus = une roue presque pleine ; 0 = rien ne s'efface
     moyeu: 0          pas de moyeu ordinaire : elle a le sien ; valve: 0 : la sienne ne se voit pas (elle ferait une rayure sur un pétale)
   Rien de plus fin qu'un point ne reste sur une roue qui tourne. Rien de plat : une lame a une coupe en lentille, une plaque des bords arrondis (30/12). Après chaque retouche : tests/melanges.py et tests/poids.py. */
const ROUES_VELO = (function () {
  "use strict";
  const PI = Math.PI, FIL = "#B8BCC4", CHROME = "#DDE2EA", ALU = "#C9CED6", OR = "#E0B04A", NOIR = "#25262B";
  const tour = (n, f, a0 = 0) => Array.from({ length: n }, (_, k) => f(a0 + k / n * 2 * PI, k));
  const pol = (r, a) => [Math.cos(a) * r, Math.sin(a) * r], ov = (x, y) => ({ x, y });
  const melange = (a, b, t) => "#" + [1, 3, 5].map(i => Math.round(parseInt(a.substr(i, 2), 16) * (1 - t) + parseInt(b.substr(i, 2), 16) * t).toString(16).padStart(2, "0")).join("");

  return {
    rayons: { nom: "Rayons", voile: 1,
      faire(o) { o.jante(); for (let k = 0; k < 16; k++) { const a = k / 16 * PI * 2, s = k % 2 ? 1 : -1; o.rayon([s * (o.mw / 2 - .025), .02, a], [0, o.rj, a + .2], .0035, FIL, "fin"); } o.voile([[.032, o.rj - .006, FIL]]); } },

    /* la jante haute des rouleurs : un grand V de carbone bombé, deux longs éclairs de couleur, des rayons plats par paires */
    hautes: { nom: "Jantes hautes", voile: .8,
      faire(o) { const h = Math.min(.074, o.rj * .3), r = o.rj - h, x = q => { const t = Math.max(0, Math.min(1, (o.rj + .012 - q) / (h + .012))); return .0125 + .0032 * Math.sin(PI * Math.min(1, t * 1.55)) * (1 - t) - .0095 * t * t; };
        o.tourner(o.pres([0, .16, .36, .56, .76, .9, 1], [0, .3, .62, 1]).map(t => { const q = o.rj + .012 - t * (h + .012); return [q, x(q)]; }), o.C1);
        for (let k = 0; k < 2; k++) for (const [a0, a1, r0, r1] of [[0, 1.55, .34, .70], [1.68, 1.86, .34, .70], [1.99, 2.08, .34, .70]]) o.ecusson(k * PI + a0, k * PI + a1, o.rj + .012 - r1 * (h + .012), o.rj + .012 - r0 * (h + .012), .16, o.C2, x);
        for (let k = 0; k < 16; k++) { const a = (k >> 1) / 8 * PI * 2 + (k % 2 ? .075 : -.075), s = k % 2 ? 1 : -1; o.rayon([s * (o.mw / 2 - .025), .022, a], [0, r + .004, a], .0036, FIL, "fin"); } o.voile([[.032, r, FIL]]); } },

    /* trois lames de carbone qui s'évasent dans la jante ; une flèche de couleur sur chacune */
    batons3: { nom: "Trois bâtons", voile: 1.1,
      faire(o) { const h = .022, r = o.rj - h; o.tourner([[o.rj + .012, .0125], [o.rj - .002, .0138], [r + .004, .0088], [r - .002, .003]], o.C1);
        for (let k = 0; k < 3; k++) { const a = k / 3 * PI * 2 + .3, R = t => .012 + (r + .002) * t - .012 * t, T = o.pres([0, .1, .22, .4, .6, .76, .88, .95, 1], [0, .2, .5, .84, 1]), w = t => .0215 + .017 * Math.exp(-t * 9) + .034 * Math.exp(-(1 - t) * 11), e = t => .0165 - .0085 * t;
          o.lame(T.map(t => pol(R(t), a)), T.map(t => ov(e(t), w(t))), o.C1, 8);
          const F = o.pres([.27, .34, .46, .62, .74, .84], [.27, .42, .84]); o.lame(F.map(t => pol(R(t), a)), F.map(t => ov(e(t) + .0009, .0004 + .0135 * Math.min(1, (t - .27) * 9) * (.35 + .65 * (.84 - t) / .57))), o.C2, 6); }
        o.dome([[0, .034], [.4, .031], [.8, .018]], o.C1); o.voile([[.032, r, o.C1], [r * .28, r * .84, o.C2]]); } },

    /* la jante de sport en alliage : cinq branches qui s'ouvrent en Y, un moyeu de couleur */
    branches5: { nom: "Cinq branches", voile: 1.1,
      faire(o) { const h = .018, r = o.rj - h; o.tourner([[o.rj + .012, .0125], [o.rj - .004, .014], [r, .0085]], o.C1); o.tourner([[o.rj - .0005, .0147], [o.rj - .0075, .0143]], ALU, 0);
        for (let k = 0; k < 5; k++) { const a = k / 5 * PI * 2 + .3, m = r * .42; o.lame([pol(.02, a), pol(m * .6, a), pol(m * 1.06, a)], [ov(.0165, .0165), ov(.0145, .0128), ov(.0125, .0165)], o.C1, 6);
          for (const s of [1, -1]) { const T = o.pres([0, .25, .5, .75, .92, 1], [0, .5, 1]); o.lame(T.map(t => pol(m * .9 + (r + .004 - m * .9) * t, a + s * (.02 + .285 * Math.pow(t, .8)))), T.map(t => ov(.0118 - .003 * t, .0098 + .012 * Math.exp(-(1 - t) * 9))), o.C1, 6); } }
        o.dome([[0, .042], [.42, .039], [.8, .02]], o.C2); o.voile([[.042, r, o.C1]]); } },

    /* un réacteur d'avion : neuf pales en faux, un cône et sa virgule */
    turbine: { nom: "Turbine", voile: 1.4,
      faire(o) { const r1 = o.rj - .004, r0 = .04; o.tourner([[o.rj + .012, .0125], [o.rj - .004, .0138], [o.rj - .016, .0075]], o.C1);
        for (let k = 0; k < 9; k++) { const a = k / 9 * PI * 2, T = o.pres([0, .12, .26, .42, .58, .74, .88, 1], [0, .33, .68, 1]); o.lame(T.map(t => pol(r0 + (r1 - r0) * t, a + 1.0 * Math.pow(t, 1.5))), T.map(t => ov(.0088 - .0035 * t, .0085 + .0165 * Math.sin(PI * Math.min(1, .16 + t * .74)))), melange(ALU, o.C1, .12), 6); }
        o.dome([[0, .06], [.3, .057], [.62, .045], [.9, .02], [1, .004]], o.C1, .046); o.virgule(.054, .046, o.C2); o.voile([[.06, r1, melange(ALU, o.C1, .3)]]); } },

    /* la roue pleine des pistards : bombée vers le moyeu, un liseré, trois virgules de la deuxième couleur ; à grande vitesse, elles se fondent */
    pleine: { nom: "Lenticulaires", voile: 1.1,
      faire(o) { const R = o.rj + .012, x = r => .0125 + .0075 * Math.pow(1 - Math.min(1, r / R), .8); o.tourner(o.pres([1, .9, .75, .55, .35, .16, .07], [1, .72, .4, .08]).map(t => [R * t, x(R * t)]), o.C1); o.tourner([[R * .925, x(R * .925) + .0006], [R * .885, x(R * .885) + .0006]], o.C2, 1);
        for (let k = 0; k < 3; k++) { const a = k / 3 * PI * 2, n = o.pres(26, 10), q = d => Array.from({ length: n + 1 }, (_, i) => { const t = .5 - .5 * Math.cos(PI * i / n), l = .092 * Math.pow(Math.sin(PI * Math.pow(t, .72)), 1.25); return pol(R * (.79 - .50 * Math.pow(t, 1.1) + d * l), a + 2.3 * t); }); o.dessin(q(1).concat(q(-1).slice(1, -1).reverse()), o.C2, r => x(r) + .0009); }
        o.dome([[0, .03], [.5, .028], [.85, .016]], ALU); o.voile([[R * .28, R * .84, melange(o.C1, o.C2, .42)]]); } },

    /* un disque percé de huit gouttes, leurs bords arrondis, un fin cercle de couleur */
    ajouree: { nom: "Ajourée", voile: 1.9,
      faire(o) { const R = o.rj - .004, n = o.pres(20, 7), goutte = a => Array.from({ length: n }, (_, i) => { const t = i / n * 2 * PI, u = Math.cos(t), l = R * .108 * (1 + .34 * u); return [R * .625 + u * R * .225, Math.sin(t) * l]; }).map(([r, l]) => [Math.cos(a) * r - Math.sin(a) * l, Math.sin(a) * r + Math.cos(a) * l]);
        o.jante(); o.plaque(tour(o.pres(48, 20), a => pol(R, a)), .0135, o.C1, tour(8, goutte), { biseau: .0042, galbe: .06, fond: r => .0062 + .009 * Math.pow(1 - Math.min(1, r / R), 1.2) });
        o.tourner([[R * .335, .0152], [R * .285, .0157]], o.C2, 1); o.dome([[0, .036], [.45, .034], [.85, .018]], ALU); o.voile([[.036, R, o.C1]]); } },

    /* l'étoile des marins : dix facettes, une claire, une sombre, une boule au milieu */
    etoile: { nom: "Étoile", voile: 1.2,
      faire(o) { const r = o.rj - .006; o.tourner([[o.rj + .012, .0125], [o.rj - .002, .0142], [o.rj - .014, .008]], o.C1);
        o.facettes(5, r, r * .36, .3, .019, .0065, [o.C2, melange(o.C1, o.C2, .12)]); o.dome([[0, .034], [.45, .031], [.8, .02], [1, .005]], OR, .034); o.voile([[.034, r * .5, melange(o.C1, o.C2, .5)], [r * .5, r, o.C2]]); } },

    /* une marguerite : neuf pétales sur un seul rang (Kiki, 30/12 : « ne fais que 9 pétales »), larges et bombés, deux plis chacun, le bout bien rond ; un coeur d'or grenu */
    marguerite: { nom: "Marguerite", voile: 1.7, valve: 0,
      faire(o) { const r = o.rj - .010, w = t => r * (.060 + .185 * Math.sin(PI * .5 * Math.min(1, t * 1.30))) * Math.sqrt(1 - Math.pow(Math.max(0, (t - .74) / .262), 2)), forme = (t, s) => [.040 + (r - .040) * t, s * w(t)], T = o.pres([0, .12, .28, .46, .62, .75, .84, .91, .96, .985, 1], [0, .45, .80, .93, .985]), V = o.pres([-1, -.86, -.66, -.46, -.26, 0, .26, .46, .66, .86, 1], [-1, -.42, .42, 1]);
        const pli = s => Math.exp(-Math.pow((Math.abs(s) - .42) / .15, 2)), teinte = (t, s) => melange(melange("#F0DE92", "#FFFDF6", Math.min(1, t / .30)), "#CFCBC0", .50 * pli(s) * Math.max(0, 1 - t * 1.12));
        o.tourner([[o.rj + .012, .0125], [o.rj - .002, .0142], [o.rj - .014, .008]], o.C1);
        for (let k = 0; k < 9; k++) o.petale({ a: k / 9 * 2 * PI + PI / 2, forme, T, V, x: (t, s) => .0050 * s * Math.min(1, t * 2.2), e: (t, s) => .0100 * Math.sqrt(Math.max(0, 1 - s * s)) * (.55 + .45 * Math.sin(PI * Math.min(1, t * .9 + .05))) * (1 - .30 * pli(s) * (1 - t * .8)), teinte });
        o.dome([[0, .084], [.30, .081], [.58, .066], [.82, .040], [1, .012]], "#F2AE1C", .040); if (o.pres(1, 0)) o.grains([[.069, 16, .0225, .0076], [.049, 11, .0315, .0078], [.027, 6, .0375, .0074]], "#FFD23F"); o.voile([[.08, r, "#F4F1E6"]]); } },

    /* la fleur de cerisier : cinq pétales bien séparés, étroits au coeur, larges au bout et fendus d'une petite encoche ; presque blancs au bord, roses au coeur, de fines nervures, et une couronne de longues étamines dorées */
    cerisier: { nom: "Fleur de cerisier", voile: 1.7, valve: 0,
      faire(o) { const r = o.rj - .008, bout = s => 1 - .105 * Math.exp(-Math.pow(Math.abs(s) / .125, 1.15)) - .27 * (1 - Math.sqrt(Math.max(0, 1 - Math.pow(Math.max(0, Math.abs(s) - .24) / .77, 2)))), large = t => r * (.040 + .335 * Math.pow(Math.sin(PI * .5 * Math.min(1, t / .78)), 1.2)) * (1 - .10 * Math.pow(Math.max(0, (t - .80) / .20), 2)), forme = (t, s) => [.020 + (r * bout(s) - .020) * t, s * large(t)];
        const T = o.pres([0, .1, .2, .32, .45, .58, .7, .8, .89, .95, 1], [0, .42, .80, 1]), V = o.pres([-1, -.97, -.9, -.8, -.66, -.5, -.36, -.24, -.14, -.06, 0, .06, .14, .24, .36, .5, .66, .8, .9, .97, 1], [-1, -.70, -.16, 0, .16, .70, 1]);
        const nerf = s => { let q = 0; for (const c of [0, .24, .5, .76]) q = Math.max(q, (c ? .8 : .7) * Math.exp(-Math.pow((Math.abs(s) - c) / .055, 2))); return q; };
        const teinte = (t, s) => melange(melange(melange("#D23A72", "#F58FB2", Math.min(1, t / .36)), "#FFE6EE", Math.pow(Math.max(0, Math.min(1, (t - .26) / .62)), .8)), "#EE8DAE", .55 * nerf(s) * Math.max(0, Math.min(1, (.86 - t) / .5)));
        o.tourner([[o.rj + .012, .0125], [o.rj - .002, .0142], [o.rj - .014, .008]], o.C1);
        for (let k = 0; k < 5; k++) o.petale({ a: k / 5 * 2 * PI + PI / 2, forme, T, V, x: (t, s) => .0030 * s, e: (t, s) => (.0022 + .0085 * Math.sqrt(Math.max(0, 1 - s * s)) * Math.sin(PI * Math.min(1, .15 + t * .85))) * (1 - .07 * Math.exp(-Math.pow(s / .10, 2))), teinte });
        o.dome([[0, .046], [.4, .042], [.8, .027], [1, .010]], "#C9356A", .030);
        const N = o.pres(20, 7); for (let k = 0; k < N; k++) { const a = (k + .5) / N * 2 * PI, l = o.pres([.150, .112, .134, .100][k % 4], k % 2 ? .118 : .144); for (const s of [-1, 1]) { if (o.pres(0, 1)) { o.fil([s * .014, .036, a], [s * .024, l + .006, a], .0050, "#F6C33C"); continue; } o.fil([s * .014, .030, a], [s * .024, l, a], .0024, "#F9D3DF"); o.anthere([s * .025, l + .003, a], .0084, "#F6BE2E"); } }
        o.voile([[.03, r, "#FBD5E0"]]); } },

    /* la roue de charrette : douze rayons tournés au tour, un gros moyeu cerclé de fer, son bout de laiton, une jante en bois et ses joints */
    bois: { nom: "De charrette", voile: 1.2, moyeu: 0,
      faire(o) { const B1 = "#B9834C", B2 = "#94602F", h = Math.min(.036, o.rj * .16), r = o.rj - h, X = q => .0145 + .0012 * Math.sin(PI * (o.rj + .012 - q) / (h + .012)); o.tourner(o.pres([[o.rj + .012, .0135], [o.rj + .004, X(o.rj + .004)], [r + .008, X(r + .008)], [r, .011]], [[o.rj + .012, .0135], [r + .006, X(r + .008)], [r, .0115]]), B1);
        for (let k = 0; k < 12; k++) { const a = k / 12 * PI * 2, T = o.pres([0, .14, .19, .24, .42, .6, .72, .78, .84, 1], [0, .5, 1]), R = { 0: .0125, .14: .0115, .19: .0085, .2: .009, .22: .0088, .55: .0134, .24: .0092, .42: .0128, .5: .0132, .6: .012, .72: .0092, .78: .0078, .8: .0082, .84: .0108, 1: .0098 }; o.lame(T.map(t => pol(.03 + (r + .004 - .03) * t, a)), T.map(t => R[t]), B2, o.pres(6, 5)); }
        for (let k = 0; k < 6; k++) { const a = (k + .25) / 6 * PI * 2; o.ecusson(a - .008, a + .008, r + .001, o.rj + .008, 0, "#6B431F", q => X(q) - .0003); }
        const F = "#6F7680"; o.moyeu([[-.5, .026], [-.36, .033], [-.22, .043], [.22, .043], [.36, .033], [.5, .026]], B1); for (const s of [-1, 1]) { o.moyeu([[s * .22 - .05, .0455], [s * .22 + .05, .0455]], F); o.moyeu(s < 0 ? [[-.5, .021], [-.44, .0305], [-.36, .0355]] : [[.36, .0355], [.44, .0305], [.5, .021]], OR); } o.voile([[.045, r, B2]]); } },
  };
})();
