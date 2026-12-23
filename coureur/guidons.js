/* ============ les guidons du garage ============
   Un guidon = une ligne de GUIDONS_VELO. Toutes les places sont en [vers l'avant, vers le haut, de côté], en mètres, depuis le milieu du cintre (là où serre la potence) ; s = 1 à gauche du coureur, -1 à droite.
     nom, r            son nom, le rayon du tube
     centre            où passe son milieu (défaut [0, 0]) ; il reste droit sur 5 cm de chaque côté : le compteur s'y accroche
     ligne(s)          la ligne d'un côté, du milieu vers le bout ; tour : le nombre de points de sa courbe
     poignee           à partir d'où (0 à 1) c'est la guidoline ou la poignée ; avant : `tube`, la couleur du métal
     faire(o)          ce qu'il a de plus (o.tube, o.boite, o.boule, o.anneau, en mêmes mesures)
     levier(s)         la lame du frein : [le collier, le coude, le bout]
     mains(s)          les trois prises : cocotte (la prise de tous les jours et la danseuse), cintre (assis dans une côte), bas (vite, en descente) ; dos(s) : où regarde le dos de la main, pour chacune
     sprint            la prise au sprint (défaut : bas) ; cloche : où va la sonnette, de côté
   Une pièce ne change que l'image : jamais l'effort. Après chaque retouche : tests/melanges.py (il assoit un cycliste sur chacun) et tests/poids.py. */
const GUIDONS_VELO = (function () {
  "use strict";
  const NOIR = "#25262B", CHROME = "#DDE2EA";
  const partout = q => ({ cocotte: q, cintre: q, bas: q });

  return {
    /* le cintre de route de toujours, ses cocottes */
    cintre: { nom: "Cintre de route", r: .016, tour: 12, poignee: 0,
      ligne: s => [[0, 0, 0], [0, 0, s * .12], [.005, 0, s * .19], [.06, -.008, s * .2], [.09, -.05, s * .205], [.075, -.11, s * .21], [.02, -.128, s * .21], [-.04, -.125, s * .21]],
      faire(o) { for (const s of [1, -1]) { o.tube([[.065, -.005, s * .2], [.1, .022, s * .2], [.12, .032, s * .2]], .019, NOIR);
        o.tube([[.121, .022, s * .2], [.129, -.03, s * .2]], [.0068, .0062], NOIR, 6); o.tube([[.129, -.03, s * .2], [.116, -.083, s * .2]], [.0062, .0052], NOIR, 6); } },
      mains: s => ({ cocotte: [.085, .025, s * .2], cintre: [0, 0, s * .13], bas: [.03, -.125, s * .21] }), dos: s => ({ cocotte: [s * .75, .65, .1], cintre: [s * .25, 1, 0], bas: [s * .85, .35, -.1] }) },

    plat: { nom: "Plat", r: .014, centre: [-.01, .02], droit: true, tube: NOIR, poignee: .645, rPoignee: .02,
      ligne: s => [[0, 0, 0], [0, 0, s * .31]], levier: s => [[0, 0, s * .188], [.036, .002, s * .192], [.046, -.008, s * .285]],
      mains: s => ({ cocotte: [0, .02, s * .26], cintre: [-.02, 0, s * .2], bas: [0, 0, s * .27] }), dos: s => partout([s * .3, 1, 0]) },

    /* le contre-la-montre : une aile basse, deux prolongateurs et leurs repose-coudes ; à grande vitesse, les mains passent devant */
    chrono: { nom: "Contre-la-montre", r: .0145, tour: 8, poignee: .62, tube: NOIR, sprint: "cocottes", cloche: .12,
      ligne: s => [[0, 0, 0], [0, 0, s * .13], [.03, -.004, s * .19], [.1, -.002, s * .2], [.15, .02, s * .2]],
      faire(o) { for (const s of [1, -1]) { const x = s * .06; o.tube([[-.07, .036, x], [.17, .036, x], [.225, .058, x], [.255, .105, x]], .0115, NOIR); o.tube([[.232, .066, x], [.255, .105, x], [.262, .122, x]], .0155, o.gd);
        o.boite([-.045, .062, s * .078], .085, .022, .1, o.C2); o.boite([-.01, .024, x], .024, .034, .03, NOIR); o.boite([.158, .026, s * .2], .02, .024, .02, NOIR); o.tube([[.162, .022, s * .2], [.172, -.045, s * .2]], .0055, NOIR, 6); } },
      mains: s => ({ cocotte: [.115, .012, s * .2], cintre: [0, 0, s * .15], bas: [.225, .06, s * .06] }), dos: s => ({ cocotte: [s * .85, .5, 0], cintre: [s * .25, 1, 0], bas: [s * .85, .5, 0] }) },

    /* cornes de vache : les poignées pointent vers l'avant et remontent */
    cornes: { nom: "Cornes de vache", r: .015, tour: 7, poignee: 0,
      ligne: s => [[0, 0, 0], [0, 0, s * .17], [.07, .01, s * .21], [.17, .06, s * .2]],
      faire(o) { for (const s of [1, -1]) { o.boule([.172, .062, s * .2], .019, NOIR); o.tube([[.172, .057, s * .2], [.196, .026, s * .2], [.196, -.02, s * .2]], .0058, NOIR, 6); } },
      mains: s => ({ cocotte: [.14, .05, s * .2], cintre: [0, 0, s * .13], bas: [.1, .03, s * .21] }), dos: s => ({ cocotte: [s * .9, .45, 0], cintre: [s * .25, 1, 0], bas: [s * .7, .7, 0] }) },

    /* la moustache : il part vers l'avant, s'ouvre, puis revient vers le coureur, tout plat */
    moustache: { nom: "Moustache", r: .0145, tour: 12, tube: CHROME, poignee: .3, cloche: .055,
      ligne: s => [[0, 0, 0], [0, 0, s * .05], [.055, -.006, s * .115], [.075, -.012, s * .175], [.045, -.02, s * .235], [-.03, -.028, s * .265], [-.11, -.03, s * .275]],
      levier: s => [[.071, -.006, s * .2], [.108, .004, s * .212], [.06, -.045, s * .285]],
      mains: s => ({ cocotte: [.045, -.004, s * .235], cintre: [.05, -.004, s * .115], bas: [-.05, -.02, s * .268] }), dos: s => ({ cocotte: [s * .75, .65, 0], cintre: [s * .25, 1, 0], bas: [s * .85, .5, 0] }) },

    /* le guidon des vélos de ville : il monte un peu et revient loin vers le coureur, les poignées le long du corps */
    retour: { nom: "De ville", r: .0125, tour: 11, tube: CHROME, poignee: .67, rPoignee: .0185, cloche: .178,
      ligne: s => [[0, 0, 0], [0, 0, s * .05], [.03, .015, s * .11], [.035, .045, s * .18], [0, .06, s * .245], [-.07, .062, s * .275], [-.17, .055, s * .285]],
      levier: s => [[-.045, .062, s * .268], [-.04, .03, s * .285], [-.15, .012, s * .305]],
      mains: s => ({ cocotte: [-.105, .078, s * .28], cintre: [-.12, .062, s * .28], bas: [-.09, .062, s * .278] }), dos: s => partout([s * .8, .62, 0]) },

    /* le grand guidon des choppers : deux longues cornes de chrome, les mains à la hauteur des épaules */
    haut: { nom: "Grand guidon", r: .0125, tour: 13, tube: CHROME, poignee: .72, rPoignee: .019, cloche: .06,
      ligne: s => [[0, 0, 0], [0, 0, s * .05], [.014, .03, s * .11], [.035, .2, s * .225], [.025, .272, s * .268], [-.04, .295, s * .312], [-.14, .29, s * .34]],
      levier: s => [[-.034, .293, s * .309], [-.02, .262, s * .332], [-.125, .248, s * .366]],
      mains: s => ({ cocotte: [-.09, .31, s * .327], cintre: [-.1, .294, s * .33], bas: [-.075, .294, s * .322] }), dos: s => partout([s * .72, .7, 0]) },

    /* le guidon de BMX : relevé, une barre en travers et sa mousse, à la deuxième couleur du cadre */
    bmx: { nom: "BMX", r: .0125, tour: 10, tube: CHROME, poignee: .66, rPoignee: .0195, cloche: .055,
      ligne: s => [[0, 0, 0], [0, 0, s * .06], [.004, .018, s * .095], [0, .115, s * .155], [-.008, .142, s * .2], [-.03, .148, s * .33]],
      faire(o) { o.tube([[.002, .09, -.14], [.002, .09, .14]], .0095, CHROME, 6); o.tube([[.002, .09, -.085], [.002, .09, .085]], .021, o.C2, 8); },
      levier: s => [[-.011, .143, s * .2], [.028, .142, s * .205], [.022, .13, s * .3]],
      mains: s => ({ cocotte: [-.022, .166, s * .275], cintre: [-.04, .146, s * .26], bas: [-.022, .146, s * .285] }), dos: s => partout([s * .3, 1, 0]) },

    /* le papillon des grands voyageurs : il fait le tour et revient devant, on change de prise toute la journée */
    papillon: { nom: "Papillon", r: .0165, tour: 13, poignee: 0, cloche: .075,
      ligne: s => [[0, 0, 0], [0, 0, s * .1], [-.004, 0, s * .2], [.02, .002, s * .272], [.075, .006, s * .285], [.118, .01, s * .245], [.128, .012, s * .16], [.115, .012, s * .085]],
      levier: s => [[.0, 0, s * .16], [-.0, -.034, s * .165], [.03, -.04, s * .262]],
      mains: s => ({ cocotte: [.06, .018, s * .283], cintre: [0, 0, s * .17], bas: [.075, .006, s * .283] }), dos: s => ({ cocotte: [s * .85, .5, 0], cintre: [s * .25, 1, 0], bas: [s * .8, .6, 0] }) },

    /* un vrai volant, à trois branches */
    volant: { nom: "Volant", r: .0125, droit: true, tube: NOIR, poignee: 1, cloche: .055,
      ligne: s => [[0, 0, 0], [0, 0, s * .075]],
      faire(o) { const R = .165, C = [.02, .085, 0], a = .62, n = 28, pt = (t, r) => [C[0] + Math.sin(t) * r * Math.sin(a), C[1] + Math.sin(t) * r * Math.cos(a), Math.cos(t) * r], pi = Math.PI;   // le cercle, penché vers le coureur
        o.tube([[0, 0, 0], [C[0] + .012, C[1] - .02, 0]], .015, NOIR); o.boule(C, .036, NOIR); o.boule([C[0] - .02, C[1] + .014, 0], .022, o.C2);
        for (const t of [-.12, pi + .12, -pi / 2]) o.tube([pt(t, .02), pt(t, R)], .0095, CHROME, 6); o.anneau(Array.from({ length: n }, (_, i) => pt(i / n * 2 * pi, R)), .0155, o.gd); },
      mains: s => { const p = (t, d = 0) => [.02 + Math.sin(t) * .165 * .581, .085 + Math.sin(t) * .165 * .814 + d, s * Math.cos(t) * .165]; return { cocotte: p(.42, .018), cintre: p(.2), bas: p(.0) }; }, dos: s => ({ cocotte: [s * .75, .65, 0], cintre: [s * .8, .6, 0], bas: [s * .9, .4, 0] }) },
  };
})();
