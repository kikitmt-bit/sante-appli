/* ============ les accessoires du garage ============
   Un accessoire = une ligne d'ACCESSOIRES_VELO. Une seule pièce par emplacement (lieu) : la dernière choisie prend la place. Les places sont en [vers l'avant, vers le haut, de côté], dans le repère du vélo.
     nom, lieu, faire(o)   o.v : les outils du cadre ; o.d : ceux de ce qui tourne avec le guidon ; o.r : ceux de ce qui suit la roue avant : tube, boite, boule, disque, planche, caisson, aile (un garde-boue)
                           o.cote : où passe le tube du bidon ; o.barre(x) : un point du guidon ; C1, C2, CS : les couleurs du cadre, du filet, de la selle
   porte : elle vient avec un porte-bagages ; attache(…) : ce qui se fixe sur le vélo a le droit d'y toucher. Le reste du vélo sait se pousser : une charge derrière la selle retire l'arceau du chopper. Rien là où passent les pieds. Après chaque retouche : tests/melanges.py et tests/poids.py. */
const ACCESSOIRES_VELO = (function () {
  "use strict";
  const PI = Math.PI, NOIR = "#25262B", CHROME = "#DDE2EA", ACIER = "#3A3C44", CUIR = "#8A5230", BOIS = ["#C08A50", "#B27C44"];
  const paires = f => { for (const s of [1, -1]) f(s); };
  const H = .75;   // la hauteur du porte-bagages : la même pour toutes les roues, au-dessus d'un garde-boue
  /* le porte-bagages : deux longerons, trois traverses, deux jambes jusqu'à l'axe, un appui sur le cadre */
  function porte(o) {
    const { AR, EC } = o, a = AR[0] + .1, b = AR[0] - .2, t = o.v.tube; o.attache(() => {
    paires(s => { t([[a, H, s * .055], [b, H, s * .055]], .0065, ACIER, 6); t([[AR[0], AR[1], s * (EC.axeAr + .016)], [AR[0] - .03, H - .1, s * .078], [AR[0] - .035, H, s * .055]], .006, ACIER, 5); });
    for (const u of [a, AR[0] - .05, b]) t([[u, H, -.055], [u, H, .055]], .0055, ACIER, 5, false);
    t([[a, H, 0], [...o.S(.485)]], .0065, ACIER, 5); });
  }
  const cageot = (o, k = 1) => { const { AR } = o, u = AR[0] - .055, v = H + .012, h = .135; o.v.caisson([u, v], [.14, .135], [.15, .15], h, [BOIS[0], BOIS[1], BOIS[0]], .008, BOIS[1], .02);
    for (const a of [-1, 1]) for (const b of [-1, 1]) o.v.tube([[u + a * .137, v - .004, b * .132], [u + a * .147, v + h + .01, b * .147]], .0085, BOIS[1], 4); return [u, v + h]; };

  return {
    pompe: { nom: "Pompe", lieu: "cadre", faire(o) { const [A, B, r, n] = o.cote, d = r + .016, q = t => A.map((a, i) => a + (B[i] - a) * t + n[i] * d); o.v.tube([q(.16), q(.72)], .0135, CHROME, 8); o.v.tube([q(.72), q(.86)], .0165, NOIR, 8); o.v.tube([q(.1), q(.16)], .0095, NOIR, 6); for (const t of [.22, .66]) o.v.boite(q(t).map((x, i) => x - n[i] * d * .5), .02, .02, .02, ACIER); } },

    klaxon: { nom: "Klaxon à poire", lieu: "guidon", faire(o) { const [u, v, x] = o.barre(-o.cloche), w = v + .036;
      o.d.tube([[u - .03, w, x], [u + .03, w, x], [u + .085, w + .004, x], [u + .115, w + .006, x], [u + .128, w + .007, x]], [.0085, .009, .015, .026, .037], "#E0B44A", 10); o.d.tube([[u + .1275, w + .007, x], [u + .1285, w + .007, x]], .031, "#6B4A1C", 10, false);
      o.d.boule([u - .055, w - .001, x], [.026, .024, .033], "#B5331F"); o.d.tube([[u, v, x], [u, w, x]], .006, ACIER, 5, false); } },

    /* quatre grelots en rang, cousus sur un manchon de cuir rouge ; chacun a sa fente ; assez loin du milieu pour laisser la place aux lampes d'autrefois (la clarine aussi) */
    grelots: { nom: "Grelots", lieu: "guidon", faire(o) { const c = Math.max(o.cloche, .12), L = [-1.5, -.5, .5, 1.5].map(k => o.barre(-c + k * .031)), [a, b] = [L[0], L[3]]; o.d.tube([o.barre(-c - .062), a, L[1], L[2], b, o.barre(-c + .062)], .0195, "#A8322A", 8);
      for (const [u, v, x] of L) { o.d.boule([u + .004, v + .031, x], [.0155, .0155, .0155], "#E8B93E"); o.d.tube([[u + .004, v + .0325, x], [u + .004, v + .0355, x]], .0162, "#5A3A18", 9, false); } } },

    /* une clarine : la cloche des vaches, pendue à son collier */
    clarine: { nom: "Cloche de vache", lieu: "guidon", faire(o) { const [u, v, x] = o.barre(-Math.max(o.cloche, .084)), a = u + .024, w = v - .014; o.d.tube([[u - .017, v, x], [u, v + .02, x], [a, v + .002, x], [a, w - .006, x]], .0065, CUIR, 6);
      o.d.tube([[a, w - .004, x], [a, w - .012, x], [a, w - .034, x], [a, w - .062, x], [a, w - .068, x]], [.012, .0215, .0275, .031, .034], "#C98F3C", 12); o.d.tube([[a, w - .0675, x], [a, w - .0685, x]], .029, "#5A3A18", 12, false); o.d.boule([a, w - .07, x], [.0085, .0085, .0085], ACIER, { det: 0 }); } },

    /* le canard de bain, posé sur la barre : il regarde la route */
    canard: { nom: "Canard", lieu: "guidon", faire(o) { const [u, v, x] = o.barre(-o.cloche), w = v + .036, J = "#F5C62E"; o.d.tube([[u, v, x], [u, v + .02, x]], .007, ACIER, 5, false);
      o.d.boule([u - .003, w, x], [.04, .0255, .029], J); o.d.tube([[u - .032, w + .004, x], [u - .047, w + .02, x], [u - .05, w + .029, x]], [.015, .009, .003], J, 7); o.d.boule([u + .02, w + .037, x], [.0225, .0225, .0215], J);
      o.d.tube([[u + .036, w + .034, x], [u + .046, w + .033, x], [u + .057, w + .035, x]], [.011, .0095, .006], "#E8752A", 7); paires(s => o.d.boule([u + .034, w + .044, x + s * .0135], [.0045, .0055, .0045], NOIR, { det: 0 })); } },

    /* la trompe des autos d'autrefois : le tuyau fait une boucle, le pavillon regarde devant, la poire noire vers toi */
    trompe: { nom: "Trompe d'auto", lieu: "guidon", faire(o) { const [u, v, x] = o.barre(-o.cloche), w = v + .046, L = "#D9A23C"; o.d.tube([[u, v, x], [u, w, x]], .006, ACIER, 5, false); const T = []; for (let k = 0; k <= 12; k++) { const a = -PI / 2 + k / 12 * 2 * PI; T.push([u + .001 * k + Math.cos(a) * .024, w + .022 + Math.sin(a) * .024, x + .012 - k * .002]); }
      o.d.tube([[u - .05, w - .002, x + .012], ...T], .0068, L, 7); o.d.tube([[u + .012, w - .002, x - .012], [u + .055, w, x - .012], [u + .095, w + .003, x - .012], [u + .118, w + .005, x - .012], [u + .13, w + .006, x - .012]], [.007, .0105, .019, .03, .045], L, 14); o.d.tube([[u + .1293, w + .006, x - .012], [u + .1303, w + .006, x - .012]], .038, "#5E3E16", 14, false);
      o.d.boule([u - .073, w - .002, x + .012], [.031, .025, .025], NOIR); } },

    sacoches: { nom: "Sacoches", lieu: "arriere", porte: true, faire(o) { porte(o); const { AR } = o, u = AR[0] - .1, C = o.CS; paires(s => { const x = s * .138;
        o.v.bloc([u, H - .15, x], [.135, .148, .042], C, [.8, .92]); o.v.bloc([u, H - .045, x + s * .004], [.14, .052, .046], o.sombre(C), [1, 1]); for (const d of [-.075, .06]) { o.v.boite([u + d, H - .11, x + s * .049], .006, .15, .02, CUIR); o.v.boite([u + d, H - .135, x + s * .052], .006, .02, .026, "#D9A25A"); }
        o.v.boite([u - .139, H - .1, x], .036, .03, .006, "#D84D37"); }); } },

    cageot: { nom: "Cageot du marché", lieu: "arriere", porte: true, faire(o) { porte(o); const [u, v] = cageot(o);
        o.v.boule([u - .07, v + .012, -.075], [.066, .054, .066], "#E07B2A", { dome: true }); o.v.tube([[u - .07, v + .055, -.075], [u - .078, v + .085, -.07]], [.01, .007], "#5C7A3A", 5);   // le potiron
        for (const [x, d, h] of [[.03, .0, .2], [.062, .018, .23]]) { o.v.tube([[u - .02 + d, v - .05, x], [u - .06 + d, v + h * .45, x + .01]], .0135, "#EFF0DC", 6); o.v.tube([[u - .06 + d, v + h * .45, x + .01], [u - .085 + d, v + h * .75, x + .02], [u - .075 + d, v + h, x + .05]], [.0135, .02, .004], "#5E9149", 5); }   // les poireaux
        for (const [x, z] of [[.105, -.09], [.11, -.03], [.075, -.1]]) o.v.boule([u + z, v + .004, x], [.03, .028, .03], "#C93B2E", { dome: true });   // les tomates
      } },

    valise: { nom: "Valise", lieu: "arriere", porte: true, faire(o) { porte(o); const { AR } = o, u = AR[0] - .05, h = .2, v = H + .01; o.v.bloc([u, v + h / 2, 0], [.062, h / 2, .165], CUIR, [1, 1]); paires(s => { o.v.boite([u, v + h / 2, s * .095], .022, h + .006, .13, "#4A2C1B"); o.v.boite([u - .066, v + h * .72, s * .095], .03, .024, .004, "#D9A25A"); for (const b of [.02, h - .02]) o.v.boite([u, v + b, s * .152], .032, .044, .1285, "#D9B27A"); });
      o.v.tube([[u, v + h, .045], [u, v + h + .028, .03], [u, v + h + .028, -.03], [u, v + h, -.045]], .008, "#4A2C1B", 6); o.v.disque([u - .0635, v + .085, .035], .036, .003, o.C2); o.v.boite([u - .064, v + .1, -.036], .056, .036, .003, "#5BB9C4"); } },

    garde: { nom: "Garde-boue", lieu: "roues", faire(o) { const tringles = f => o.attache(() => paires(f)), C = o.gardeBoue ? o.C1 : CHROME, w = o.ROUES.ar; if (!o.gardeBoue) { const a = o.angleUV(o.AR, o.S(.12)) + .06; o.v.aile(w, a, PI + .62, C, 14); const q = PI + .3, r = w.R + .012, e = [o.AR[0] + Math.cos(q) * r, o.AR[1] + Math.sin(q) * r]; tringles(s => o.v.tube([[o.AR[0], o.AR[1], s * (o.EC.axeAr + .008)], [...e, s * (w.W + .01)]], .004, ACIER, 5, false)); const f = PI + .42, R = w.R + .027; o.v.disque([o.AR[0] + Math.cos(f) * R, o.AR[1] + Math.sin(f) * R, 0], .017, .012, "#D8283C", [Math.cos(f), Math.sin(f)]); }
        { const v = o.ROUES.av, q = PI + .25, r = v.R + .012; o.r.aile(v, .75, PI + .45, C, 13); tringles(s => o.r.tube([[o.AV[0], o.AV[1], s * (o.EC.fAxe + .006)], [o.AV[0] + Math.cos(q) * r, o.AV[1] + Math.sin(q) * r, s * (v.W + .01)]], .004, ACIER, 5, false)); } } },

    lampes: { nom: "Lampes d'autrefois", lieu: "lampe", faire(o) { const [u, v] = o.T(.045), x = u + .062; o.d.tube([[u, v, 0], [x, v - .002, 0]], .008, ACIER, 6, false); o.d.tube([[x - .032, v, 0], [x - .012, v, 0], [x + .02, v, 0], [x + .034, v, 0]], [.012, .031, .04, .042], CHROME, 12); o.d.tube([[x + .0335, v, 0], [x + .036, v, 0]], .036, "#FFF1B8", 12, false); o.d.boite([x, v + .038, 0], .008, .012, .03, CHROME);
        const [a, b] = o.porte ? [o.AR[0] - .188, H - .034] : o.S(.527); o.v.tube([[a - .016, b, 0], [a - .034, b, 0], [a - .052, b, 0]], [.014, .022, .024], CHROME, 10); if (o.porte) o.v.boite([a - .03, b + .026, 0], .012, .024, .012, ACIER); o.v.tube([[a - .0515, b, 0], [a - .057, b, 0]], .02, "#D8283C", 10, false); } },

    fanion: { nom: "Fanion", lieu: "mat", faire(o) { const m = o.mat(1.6, -.2); const [u, v, x] = m, F = [[0, 0], [.012, -.02], [-.006, -.055], [.014, -.1], [0, -.15]], h = .16, p = (k, s) => [u + F[k][0] - k * .012, v - .015 - h / 2 + s * h / 2 * (1 - k / 4.4), x - k * .052 - .004];   // il flotte vers la droite, au-dessus de la chaussée
        for (let k = 0; k < 4; k++) o.v.toile([p(k, 1), p(k + 1, 1), p(k + 1, -1), p(k, -1)], k % 2 ? o.sombre(o.C2) : o.C2); o.v.boule([u, v + .004, x], [.011, .011, .011], NOIR, { det: 0 }); } },

    moulin: { nom: "Moulin à vent", lieu: "mat", faire(o) { const m = o.mat(1.2, -.27); o.moulin([m[0] - .02, m[1], m[2]], .1, [o.C2, o.C1]); } },
  };
})();
