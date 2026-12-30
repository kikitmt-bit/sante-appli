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

    /* une vraie marguerite, deux rangs de pétales : huit larges devant, huit autres qu'on devine entre eux, chacun deux plis et le bout un peu fendu ; un coeur d'or grenu */
    marguerite: { nom: "Marguerite", voile: 1.7, valve: 0,
      faire(o) { const r = o.rj - .010, w = t => r * (.085 + .160 * Math.sin(PI * .5 * Math.min(1, t * 1.45))) * Math.sqrt(1 - Math.pow(Math.max(0, (t - .70) / .302), 2)), forme = (t, s) => [.040 + (r - .040) * t, s * w(t)], T = o.pres([0, .12, .28, .46, .62, .75, .85, .92, .97, 1], [0, .45, .75, .94, 1]), V = o.pres([-1, -.72, -.4, -.16, 0, .16, .4, .72, 1], [-1, 0, 1]);
        const ton = (a, b, c) => (t, s) => { const k = Math.min(1, t / .34), pli = Math.exp(-Math.pow((Math.abs(s) - .4) / .17, 2)) * Math.max(0, 1 - t * 1.15); return melange(melange(a, b, k), c, .55 * pli); }, galbe = (t, s) => Math.sqrt(Math.max(0, 1 - s * s)) * (.55 + .45 * Math.sin(PI * Math.min(1, t * .9 + .05)));
        o.tourner([[o.rj + .012, .0125], [o.rj - .002, .0142], [o.rj - .014, .008]], o.C1);
        for (let k = 0; k < 16; k++) { const av = k % 2; o.petale({ a: k / 8 * PI, forme, T: o.pres(T, av ? T : T.filter(t => t !== .75)), V, e: (t, s) => (av ? .0105 : .0045) * galbe(t, s) * (1 - .22 * Math.exp(-Math.pow((Math.abs(s) - .4) / .16, 2)) * (1 - t)), teinte: av ? ton("#EFE3A4", "#FFFDF4", "#D8D3C4") : ton("#D6CB92", "#E6E3DA", "#C6C4C2") }); }
        o.dome([[0, .072], [.30, .069], [.58, .056], [.82, .034], [1, .010]], "#F2AE1C", .040); if (o.pres(1, 0)) o.grains([[.058, 14, .0225, .0072], [.040, 9, .0315, .0074], [.020, 5, .0375, .0070]], "#FFD23F"); o.voile([[.07, r, "#F4F1E6"]]); } },

    /* la fleur de cerisier : cinq larges pétales en coeur, qui se recouvrent en tournant ; roses au bord, plus foncés vers le coeur, et leurs étamines */
    cerisier: { nom: "Fleur de cerisier", voile: 1.7, valve: 0,
      faire(o) { const r = o.rj - .008, bout = s => 1 - .17 * Math.exp(-Math.pow(Math.abs(s) / .19, 1.35)) - .34 * (1 - Math.sqrt(1 - Math.pow(Math.max(0, Math.abs(s) - .42) / .60, 2))), forme = (t, s) => { const b = .73 * s * (.80 + .20 * Math.min(1, t * 1.6)), R = .018 + (r * bout(s) - .018) * t; return [R * Math.cos(b), R * Math.sin(b)]; };
        const T = o.pres([0, .1, .22, .36, .5, .64, .77, .88, 1], [0, .3, .65, 1]), V = o.pres([-1, -.985, -.94, -.86, -.74, -.58, -.42, -.28, -.15, -.06, 0, .06, .15, .28, .42, .58, .74, .86, .94, .985, 1], [-1, -.86, -.45, 0, .45, .86, 1]);
        const teinte = (t, s) => { const n = Math.exp(-Math.pow(s / .09, 2)) + .6 * Math.exp(-Math.pow((Math.abs(s) - .36) / .1, 2)); return melange(melange(melange("#C93A6B", "#F48FB1", Math.min(1, t / .42)), "#FDD3E0", Math.max(0, (t - .42) / .58)), "#E77A9F", .42 * n * Math.max(0, 1 - t * 1.05)); };
        o.tourner([[o.rj + .012, .0125], [o.rj - .002, .0142], [o.rj - .014, .008]], o.C1);
        for (let k = 0; k < 5; k++) o.petale({ a: k / 5 * 2 * PI + PI / 2, forme, T, V, x: (t, s) => .0075 * s * Math.min(1, t * 2), e: (t, s) => .0022 + .0050 * Math.sqrt(Math.max(0, 1 - s * s)) * (1 - .35 * t), teinte });
        o.dome([[0, .040], [.4, .036], [.8, .022], [1, .008]], "#B92E5E", .030);
        for (let k = 0; k < o.pres(15, 5); k++) { const a = (k + .5) / o.pres(15, 5) * 2 * PI, l = k % 3 ? .098 : .080; for (const s of [-1, 1]) { if (o.pres(0, 1)) { o.fil([s * .014, .030, a], [s * .021, l + .008, a], .0052, "#F6C33C"); continue; } o.fil([s * .014, .026, a], [s * .021, l, a], .0026, "#FBE3EA"); o.anthere([s * .022, l + .003, a], .0082, "#F6C33C"); } }
        o.voile([[.03, r, "#F7BBCD"]]); } },

    /* la roue de charrette : douze rayons tournés au tour, un gros moyeu cerclé de fer, son bout de laiton, une jante en bois et ses joints */
    bois: { nom: "De charrette", voile: 1.2, moyeu: 0,
      faire(o) { const B1 = "#B9834C", B2 = "#94602F", h = Math.min(.036, o.rj * .16), r = o.rj - h, X = q => .0145 + .0012 * Math.sin(PI * (o.rj + .012 - q) / (h + .012)); o.tourner(o.pres([[o.rj + .012, .0135], [o.rj + .004, X(o.rj + .004)], [r + .008, X(r + .008)], [r, .011]], [[o.rj + .012, .0135], [r + .006, X(r + .008)], [r, .0115]]), B1);
        for (let k = 0; k < 12; k++) { const a = k / 12 * PI * 2, T = o.pres([0, .14, .19, .24, .42, .6, .72, .78, .84, 1], [0, .5, 1]), R = { 0: .0125, .14: .0115, .19: .0085, .2: .009, .22: .0088, .55: .0134, .24: .0092, .42: .0128, .5: .0132, .6: .012, .72: .0092, .78: .0078, .8: .0082, .84: .0108, 1: .0098 }; o.lame(T.map(t => pol(.03 + (r + .004 - .03) * t, a)), T.map(t => R[t]), B2, o.pres(6, 5)); }
        for (let k = 0; k < 6; k++) { const a = (k + .25) / 6 * PI * 2; o.ecusson(a - .008, a + .008, r + .001, o.rj + .008, 0, "#6B431F", q => X(q) - .0003); }
        const F = "#6F7680"; o.moyeu([[-.5, .026], [-.36, .033], [-.22, .043], [.22, .043], [.36, .033], [.5, .026]], B1); for (const s of [-1, 1]) { o.moyeu([[s * .22 - .05, .0455], [s * .22 + .05, .0455]], F); o.moyeu(s < 0 ? [[-.5, .021], [-.44, .0305], [-.36, .0355]] : [[.36, .0355], [.44, .0305], [.5, .021]], OR); } o.voile([[.045, r, B2]]); } },
  };
})();
