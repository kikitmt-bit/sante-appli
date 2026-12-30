/* ============ les guidons du garage ============
   Un guidon = une ligne de GUIDONS_VELO. Toutes les places sont en [vers l'avant, vers le haut, de côté], en mètres, depuis le milieu du cintre (là où serre la potence) ; s = 1 à gauche du coureur, -1 à droite.
     nom, r            son nom, le rayon du tube
     centre            où passe son milieu (défaut [0, 0]) ; il reste droit sur 5 cm de chaque côté : le compteur s'y accroche
     ligne(s)          la ligne d'un côté, du milieu vers le bout ; tour : le nombre de points de sa courbe
     poignee           à partir d'où (0 à 1) on le tient ; avant : `tube`, la couleur du métal ; rPoignee : son rayon ; prise : une guidoline enroulée, ou « poignee » (deux bagues de la deuxième couleur, des rainures ; galbe(t) : sa forme, collerette) ; sansBouchon
     aile(x)           la coupe du tube quand elle n'est pas ronde ; franges(o) : ce qui pend au bout
     faire(o)          ce qu'il a de plus, avec les outils de l'étal (velopop.js) : o.fil, o.tourne, o.coussin, o.boulette, en mêmes mesures
     levier(s)         la lame du frein : [le collier, le coude, le bout]
     mains(s)          les trois prises : cocotte (la prise de tous les jours et la danseuse), cintre (assis dans une côte), bas (vite, en descente) : le milieu de la main, sur la ligne du guidon (la direction et
                       l'épaisseur de la barre sont lues dessus : coureur.js y ferme la main) ; ou, si on tient autre chose que la ligne : { de, a, r }, le bout de barre tenu et son rayon ; coude : où se pose le coude, plie : de combien le bras est tendu (défaut .92)
     dos(s)            où regarde le dos de la main, pour chacune
     sprint            la prise au sprint (défaut : bas) ; cloche : où va la sonnette, de côté
   Une pièce ne change que l'image : jamais l'effort. Après chaque retouche : tests/melanges.py (il assoit un cycliste sur chacun) et tests/poids.py. */
const GUIDONS_VELO = (function () {
  "use strict";
  const NOIR = "#25262B", CHROME = "#DDE2EA", ALU = "#C9CED6", ov = (x, y) => ({ x, y });
  const partout = q => ({ cocotte: q, cintre: q, bas: q }), paires = f => { for (const s of [1, -1]) f(s); };

  return {
    /* le cintre de route : sa guidoline, deux vraies cocottes de caoutchouc dont la corne remonte, et la lame du frein, courbe, un peu ouverte vers le dehors */
    cintre: { nom: "Cintre de route", r: .0145, tour: 13, poignee: .095, rPoignee: .0158,
      ligne: s => [[0, 0, 0], [0, 0, s * .10], [.001, .001, s * .160], [.022, 0, s * .196], [.060, -.007, s * .203], [.090, -.040, s * .206], [.088, -.086, s * .209], [.054, -.121, s * .211], [.006, -.130, s * .212], [-.045, -.128, s * .213]],
      faire(o) { paires(s => { const x = s * .203;
        o.fil([[.046, -.008, x], [.072, .005, x], [.097, .017, x], [.117, .029, x], [.129, .045, x], [.1325, .058, x], [.1320, .0635, x]], [ov(.0166, .0176), ov(.0172, .0186), ov(.0160, .0176), ov(.0150, .0178), ov(.0128, .0150), ov(.0088, .0098), ov(.0030, .0032)], NOIR, { n: 8, pas: [19, 6], trait: 6 });
        o.fil([[.121, .026, x], [.138, .017, x + s * .001], [.146, -.014, x + s * .003], [.142, -.052, x + s * .007], [.130, -.088, x + s * .012], [.121, -.104, x + s * .014]], [ov(.0080, .0085), ov(.0092, .0068), ov(.0082, .0048), ov(.0088, .0042), ov(.0084, .0042), ov(.0040, .0034)], ALU, { pas: [19, 5] });
        if (o.pres(1, 0)) { o.fil([[.122, .012, x], [.129, -.012, x + s * .002], [.127, -.048, x + s * .005]], [ov(.0060, .0050), ov(.0075, .0034), ov(.0050, .0030)], NOIR, { pas: [9, 3] }); paires(q => o.tourne([.131, .020, x + q * .004], [.131, .020, x + q], [[0, .0045], [.0062, .0045], [.0068, .0030], [.0068, 0]], "#6F7680", { n: 6 })); } }); },   // la palette des vitesses, l'axe du levier
      mains: s => ({ cocotte: { de: [.052, -.006, s * .203], a: [.118, .032, s * .203], r: .019 }, cintre: [0, 0, s * .125], bas: [.012, -.128, s * .212] }), dos: s => ({ cocotte: [s * .75, .65, .1], cintre: [s * .25, 1, 0], bas: [s * .85, .35, -.1] }) },

    /* le guidon plat du tout-terrain : à peine reculé, des poignées à bagues de couleur, deux vrais leviers */
    plat: { nom: "Plat", r: .0135, centre: [-.01, .02], tour: 6, tube: NOIR, poignee: .62, rPoignee: .0185, prise: "poignee",
      ligne: s => [[0, 0, 0], [0, 0, s * .07], [-.003, .004, s * .16], [-.008, .006, s * .24], [-.014, .007, s * .322]], levier: s => [[-.004, .005, s * .182], [.036, .004, s * .188], [.044, -.008, s * .292]],
      mains: s => ({ cocotte: [-.009, .006, s * .262], cintre: [-.009, .006, s * .256], bas: [-.009, .006, s * .264] }), dos: s => partout([s * .3, 1, 0]) },

    /* le contre-la-montre : une aile plate, deux prolongateurs qui se relèvent, des coussins pour les coudes, posés dessus (un jour dessous se voyait : Kiki, 30/12) ; à grande vitesse, les mains passent devant */
    chrono: { nom: "Contre-la-montre", r: .0145, tour: 9, poignee: .60, rPoignee: .0152, tube: NOIR, sprint: "cocottes", cloche: .12, aile: x => { const t = Math.max(0, Math.min(1, (x - .03) / .04)) * Math.max(0, Math.min(1, (.205 - x) / .05)); return ov(.0145 - .0062 * t, .0145 + .0050 * t); },
      ligne: s => [[0, 0, 0], [0, 0, s * .10], [.008, -.002, s * .160], [.040, -.004, s * .194], [.095, -.002, s * .200], [.150, .018, s * .200]],
      faire(o) { paires(s => { const x = s * .06;
        o.fil([[-.075, .036, x], [.08, .036, x], [.155, .037, x], [.200, .046, x], [.232, .072, x], [.247, .098, x]], .0112, NOIR, { n: o.pres(8, 6), pas: [19, 5], trait: o.pres(6, 0) }); o.fil([[.226, .064, x], [.243, .090, x], [.262, .126, x]], [.0150, .0152, .0140], o.gd, { n: o.pres(8, 6), pas: [9, 3] });
        o.tourne([.2615, .125, x], [.275, .152, x], o.pres([[0, .0125], [.006, .0118], [.0085, 0]], [[0, .0125], [.008, 0]]), o.C2, { n: 8 }); o.fil([[.264, .130, x], [.278, .137, x], [.300, .134, x]], [.0045, .0040, .0032], ALU, { n: 6, pas: [7, 2] });   // le bouton des vitesses, au bout
        o.coussin([-.045, .0425, s * .066], [.066, .030, .048], .007, NOIR); o.coussin([.002, .0190, x], [.040, .052, .034], .008, NOIR);   // la bride qui serre le tube, juste sous le coussin ; le collier qui tient le tube sur le cintre
        const pente = (a, b, c) => [a, b - .05 * c, c]; o.coussin([-.045, .0590, s * .076], [.098, .010, .086], .0042, NOIR, { forme: pente }); o.coussin([-.045, .0715, s * .076], [.092, .020, .080], .0085, o.C2, { k: o.pres(3, 1), forme: pente });   // la coque posée sur la bride, et sa mousse
        if (o.pres(1, 0)) for (const u of [-.066, -.024]) o.tourne([u, .0420, x + s * .0290], [u, .0420, s], [[0, .0052], [.0022, .0052], [.0030, 0]], ALU, { n: 8 });
        o.fil([[.150, .018, s * .2], [.160, .020, s * .2]], .0162, NOIR, { n: o.pres(8, 6) }); o.fil([[.158, .014, s * .2], [.172, -.006, s * .2], [.166, -.040, s * .201], [.148, -.066, s * .203]], [ov(.0070, .0060), ov(.0078, .0046), ov(.0076, .0042), ov(.0040, .0034)], ALU, { pas: [13, 3] }); }); },
      mains: s => ({ cocotte: [.1, 0, s * .2], cintre: [0, 0, s * .125], bas: { de: [.215, .054, s * .06], a: [.262, .122, s * .06], r: .0145, coude: [-.045, .1200, s * .076], plie: .74 } }), dos: s => ({ cocotte: [s * .85, .5, 0], cintre: [s * .25, 1, 0], bas: [s * .85, .5, 0] }) },

    /* cornes de vache : les poignées pointent vers l'avant et remontent ; le frein part du bout et revient sous les doigts */
    cornes: { nom: "Cornes de vache", r: .0140, tour: 9, poignee: .15, rPoignee: .0155, sansBouchon: true,
      ligne: s => [[0, 0, 0], [0, 0, s * .10], [.004, 0, s * .158], [.032, .003, s * .196], [.080, .014, s * .206], [.130, .036, s * .204], [.172, .062, s * .200]],
      faire(o) { paires(s => { const x = s * .2; o.fil([[.166, .058, x], [.180, .066, x], [.190, .070, x], [.1955, .071, x]], [.0168, .0166, .0130, .0050], NOIR, { n: 8, pas: [7, 4] });
        o.fil([[.183, .064, x], [.194, .046, x], [.186, .018, x], [.158, -.004, x + s * .002], [.120, -.018, x + s * .004], [.096, -.021, x + s * .005]], [ov(.0076, .0066), ov(.0086, .0052), ov(.0080, .0044), ov(.0080, .0042), ov(.0074, .0042), ov(.0044, .0036)], ALU, { pas: [19, 6] });
        if (o.pres(1, 0)) paires(q => o.tourne([.186, .060, x + q * .004], [.186, .060, x + q], [[0, .0046], [.0068, .0046], [.0072, .0030], [.0072, 0]], "#6F7680", { n: 6 })); }); },
      mains: s => ({ cocotte: [.125, .034, s * .204], cintre: [0, 0, s * .12], bas: [.105, .025, s * .206] }), dos: s => ({ cocotte: [s * .9, .45, 0], cintre: [s * .25, 1, 0], bas: [s * .7, .7, 0] }) },

    /* la moustache : il part vers l'avant, s'ouvre, puis revient vers le coureur, tout plat */
    moustache: { nom: "Moustache", r: .0135, tour: 13, tube: CHROME, poignee: .34, rPoignee: .0156, cloche: .055,
      ligne: s => [[0, 0, 0], [0, 0, s * .05], [.030, -.003, s * .085], [.062, -.008, s * .125], [.074, -.013, s * .176], [.050, -.020, s * .228], [-.005, -.026, s * .258], [-.060, -.029, s * .270], [-.115, -.030, s * .276]],
      levier: s => [[.073, -.013, s * .182], [.108, -.004, s * .200], [.070, -.034, s * .292]],
      mains: s => ({ cocotte: [.03, -.022, s * .245], cintre: [.055, -.006, s * .115], bas: [-.055, -.028, s * .268] }), dos: s => ({ cocotte: [s * .75, .65, 0], cintre: [s * .25, 1, 0], bas: [s * .85, .5, 0] }) },

    /* le guidon des vélos de ville : il monte un peu et revient loin vers le coureur ; des poignées galbées, le long du corps */
    retour: { nom: "De ville", r: .0122, tour: 13, tube: CHROME, poignee: .69, rPoignee: .0172, prise: "poignee", galbe: t => .94 + .20 * Math.pow(Math.max(0, t - .1), 2) + .08 * Math.sin(Math.PI * Math.min(1, t * 1.5)), cloche: .178,
      ligne: s => [[0, 0, 0], [0, 0, s * .05], [.022, .010, s * .095], [.038, .032, s * .150], [.030, .053, s * .205], [-.012, .061, s * .252], [-.070, .062, s * .275], [-.125, .059, s * .283], [-.178, .054, s * .287]],
      levier: s => [[-.048, .062, s * .269], [-.030, .026, s * .282], [-.150, .010, s * .302]],
      mains: s => ({ cocotte: [-.118, .06, s * .28], cintre: [-.125, .06, s * .28], bas: [-.11, .06, s * .28] }), dos: s => partout([s * .8, .62, 0]) },

    /* le grand guidon des choppers : deux longues cornes de chrome, les mains à la hauteur des épaules, des franges au bout des poignées */
    haut: { nom: "Grand guidon", r: .0122, tour: 14, tube: CHROME, poignee: .75, rPoignee: .0180, prise: "poignee", galbe: t => .93 + .10 * Math.sin(Math.PI * t), cloche: .06,
      ligne: s => [[0, 0, 0], [0, 0, s * .05], [.010, .020, s * .098], [.022, .090, s * .150], [.032, .180, s * .208], [.028, .250, s * .254], [.000, .286, s * .290], [-.055, .295, s * .317], [-.145, .290, s * .341]],
      levier: s => [[-.034, .293, s * .309], [-.012, .256, s * .330], [-.125, .240, s * .366]],
      franges(o) { const n = o.pres(9, 4), T = [o.C2, o.C1, o.gd]; for (let i = 0; i < n; i++) { const a = i / n * 2 * Math.PI, k = i % 3, q = (x, y, z) => o.fin.clone().add(new THREE.Vector3(x, y, z)), c = Math.cos(a) * .006, d = Math.sin(a) * .006; o.fil([q(c, d, .003), q(c * 1.6 + o.s * .002, d - .006, -.016), q(c * 2.4 + o.s * .003, -.045 + d, -.027 - k * .003), q(c * 3.2 + o.s * .001, -.115 - k * .014, -.026 - k * .008 + d)], [.0022, .0034, .0034, .0022], T[k], { n: 4, pas: [9, 3] }); } },
      mains: s => ({ cocotte: [-.09, .294, s * .327], cintre: [-.095, .294, s * .328], bas: [-.085, .294, s * .325] }), dos: s => partout([s * .72, .7, 0]) },

    /* le guidon de BMX : relevé, une barre en travers et sa mousse, à la deuxième couleur du cadre */
    bmx: { nom: "BMX", r: .0122, tour: 12, tube: CHROME, poignee: .66, rPoignee: .0182, prise: "poignee", collerette: .0085, cloche: .055,
      ligne: s => [[0, 0, 0], [0, 0, s * .055], [.003, .012, s * .088], [.003, .062, s * .122], [-.001, .112, s * .154], [-.010, .140, s * .190], [-.020, .147, s * .260], [-.032, .149, s * .335]],
      faire(o) { o.fil([[.002, .092, -.139], [.002, .092, .139]], .0085, CHROME, { n: 6 }); const A = [.002, .092, -.088]; o.tourne(A, [.002, .092, 1], o.pres([[0, .0095], [0, .0175], [.004, .0215], [.012, .0228], [.164, .0228], [.172, .0215], [.176, .0175], [.176, .0095]], [[0, .010], [.003, .0222], [.173, .0222], [.176, .010]]), o.C2, { n: 8, trait: 6 });
        if (o.pres(1, 0)) paires(s => o.tourne([.002, .092, s * .058], [.002, .092, s], [[0, .0231], [.006, .0231]], o.C1, { n: 8 })); },
      levier: s => [[-.010, .141, s * .194], [.030, .140, s * .200], [.026, .128, s * .300]],
      mains: s => ({ cocotte: [-.022, .147, s * .278], cintre: [-.02, .147, s * .274], bas: [-.024, .148, s * .28] }), dos: s => partout([s * .3, 1, 0]) },

    /* le papillon des grands voyageurs : il fait le tour et revient devant, on change de prise toute la journée */
    papillon: { nom: "Papillon", r: .0135, tour: 15, poignee: .10, rPoignee: .0168, cloche: .075,
      ligne: s => [[0, 0, 0], [0, 0, s * .10], [-.003, 0, s * .180], [.004, .001, s * .235], [.030, .003, s * .273], [.068, .006, s * .284], [.102, .009, s * .266], [.123, .011, s * .222], [.128, .012, s * .160], [.121, .012, s * .095]],
      levier: s => [[.0, 0, s * .155], [.004, -.036, s * .165], [.034, -.038, s * .262]],
      mains: s => ({ cocotte: [.06, .005, s * .283], cintre: [0, 0, s * .15], bas: [.075, .006, s * .285] }), dos: s => ({ cocotte: [s * .85, .5, 0], cintre: [s * .25, 1, 0], bas: [s * .8, .6, 0] }) },

  };
})();
