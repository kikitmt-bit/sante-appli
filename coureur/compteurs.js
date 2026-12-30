/* ============ les compteurs du garage ============
   Un compteur = une ligne de COMPTEURS_VELO. Il est posé sur une platine devant la potence, tourné vers le coureur. Les places : [vers l'avant, vers le haut, de côté], depuis le milieu de la platine.
     nom, penche       de combien il se relève vers le coureur ; monte : de combien il est plus haut
     faire(o)          les outils de l'étal (velopop.js), et ceux d'un écran, vus par le coureur : [vers la droite, vers le haut de l'écran], h : à quelle hauteur
                       o.dalle(bord, h, couleur), o.rect(x, y, l, H, h, couleur), o.ligne(points, largeur, h, couleur), o.chiffres(texte, x, y, taille, h, couleur) : des chiffres à segments ; o.arrondi(l, H, r)
   Rien n'y change en roulant : la vraie vitesse est à l'écran du jeu. */
const COMPTEURS_VELO = (function () {
  "use strict";
  const NOIR = "#25262B", PI = Math.PI;

  return {
    /* le GPS : la carte, la route à suivre, la flèche, et la vitesse en dessous */
    gps: { nom: "GPS", faire(o) { o.coussin([0, .0085, 0], [.088, .016, .056], .0065, NOIR); const h = .0168, e = o.pres(.00025, .0006);
      o.dalle(o.arrondi(.0495, .0800, .005), h, "#0F1116"); o.dalle([[-.0225, -.010], [.0225, -.010], [.0225, .0370], [-.0225, .0370]], h + e, "#D9E8BE");
      if (o.pres(1, 0)) { o.dalle([[-.0225, .012], [-.012, .010], [-.004, .018], [-.007, .029], [-.016, .0370], [-.0225, .0370]], h + 2 * e, "#A9D08C"); o.dalle([[.0225, .002], [.0225, .017], [.013, .015], [.010, .007], [.014, .000]], h + 2 * e, "#8CCBE8");
        o.ligne([[-.0225, .004], [-.008, .001], [.004, -.004], [.0225, -.007]], .0014, h + 3 * e, "#FFFFFF"); o.ligne([[-.0225, .024], [-.006, .022], [.008, .026], [.0225, .023]], .0014, h + 3 * e, "#FFFFFF"); o.ligne([[.012, .0370], [.009, .026], [.018, .014], [.019, -.010]], .0011, h + 3 * e, "#FFFFFF"); }
      o.ligne(o.pres([[-.002, -.010], [-.001, -.003], [-.005, .004], [-.003, .011], [.004, .016], [.006, .023], [.001, .030], [.003, .0370]], [[-.002, -.010], [-.004, .006], [.005, .020], [.003, .0370]]), .0034, h + 4 * e, "#F2702C");
      o.dalle([[-.0065, -.0055], [0 - .001, -.0030], [.0045, -.0055], [-.001, .0065]], h + 5 * e, "#FFFFFF"); o.dalle([[-.0047, -.0042], [-.001, -.0020], [.0027, -.0042], [-.001, .0042]], h + 6 * e, "#2467E0");
      o.chiffres("27", -.0180, -.0325, .0170, h + e, "#FFFFFF"); if (o.pres(1, 0)) { o.chiffres("4", .0040, -.0325, .0095, h + e, "#FFFFFF"); o.rect(.0010, -.0318, .0018, .0018, h + e, "#FFFFFF"); for (let k = 0; k < 4; k++) o.rect(.0135 + k * .0022, -.0225, .0016, .0024 + k * .0016, h + e, "#7FD34E"); o.rect(.0160, -.0320, .0090, .0040, h + e, "#F2B82E"); }
      for (const s of [1, -1]) o.coussin([-.022, .0085, s * .0282], [.014, .0055, .0034], .0014, o.C2); o.coussin([-.0432, .0085, 0], [.0034, .0060, .018], .0014, o.C2); } },

    /* le profil du col : large, sa montagne coloriée d'après la pente, et l'endroit où l'on est */
    relief: { nom: "Profil du col", faire(o) { o.coussin([0, .0085, 0], [.060, .016, .080], .0065, NOIR); const h = .0168, e = o.pres(.00025, .0006); o.dalle(o.arrondi(.0735, .0535, .005), h, "#10151E");
      const Y = o.pres([-.0130, -.0115, -.0080, -.0060, -.0005, .0010, .0060, .0115, .0125, .0170, .0110, .0020], [-.0130, -.0070, .0005, .0105, .0165, .0020]), n = Y.length - 1, x = i => -.0335 + .067 * i / n, bas = -.0235;
      for (let i = 0; i < n; i++) { const p = (Y[i + 1] - Y[i]) / (.067 / n), c = p < -.05 ? "#5BC0DE" : p < .32 ? "#57C26A" : p < .72 ? "#F4CE3A" : p < .88 ? "#F28C28" : "#E2412E"; o.dalle([[x(i), bas], [x(i + 1), bas], [x(i + 1), Y[i + 1]], [x(i), Y[i]]], h + e, c); }
      o.ligne(Y.map((y, i) => [x(i), y]), .0016, h + 2 * e, "#FFFFFF"); const m = o.pres(4, 2); o.rect(x(m) - .0005, bas, .0010, Y[m] - bas, h + 2 * e, "#FFFFFF");
      const rond = (r, k, c) => o.dalle(Array.from({ length: o.pres(16, 6) }, (_, i, A) => { const a = i / o.pres(16, 6) * 2 * PI; return [x(m) + Math.cos(a) * r, Y[m] + Math.sin(a) * r]; }), h + k * e, c); rond(.0042, 3, "#FFFFFF"); rond(.0029, 4, "#2467E0");
      o.chiffres("8", -.0325, .0085, .0125, h + e, "#FFFFFF"); if (o.pres(1, 0)) { o.ligne([[-.0225, .0092], [-.0168, .0202]], .0013, h + e, "#FFFFFF"); o.rect(-.0236, .0178, .0026, .0026, h + e, "#FFFFFF"); o.rect(-.0178, .0088, .0026, .0026, h + e, "#FFFFFF"); }   // 8 %
      for (const s of [1, -1]) o.coussin([-.008, .0085, s * .0402], [.013, .0055, .0034], .0014, o.C2); } },

    /* le compteur à aiguille des vieilles motos : sa lunette de chrome, son cadran crème, ses chiffres, l'aiguille rouge */
    rond: { nom: "À aiguille", penche: -.42, monte: .010, faire(o) { const A = [0, 0, 0], B = [0, 1, 0], e = o.pres(.0003, .0006), h = .0145;
      o.tourne(A, B, o.pres([[-.0165, 0], [-.016, .010], [-.013, .020], [-.005, .0300], [.004, .0345], [.0115, .0365], [.0165, .0368], [.0190, .0352], [.0190, .0335], [.0150, .0318]], [[-.015, 0], [-.014, .018], [.006, .0362], [.0185, .0352], [.0145, .0315]]), "#DDE2EA", { n: 12 });
      const cercle = (r, n) => Array.from({ length: n }, (_, i) => [Math.cos(i / n * 2 * PI) * r, Math.sin(i / n * 2 * PI) * r]), an = k => PI * 1.25 - k * PI * 1.5, pt = (a, r) => [Math.cos(a) * r, Math.sin(a) * r]; o.dalle(cercle(.0325, o.pres(40, 12)), h, "#F6EFD9");
      const N = o.pres(24, 4), g = o.pres(6, 1); for (let k = 0; k <= N; k++) { const a = an(k / N), gros = k % (g > 1 ? 4 : 1) === 0; o.ligne([pt(a, gros ? .0245 : .0268), pt(a, .0296)], gros ? .0017 : .0009, h + e, k / N > .8 ? "#D8283C" : "#25262B"); }
      if (o.pres(1, 0)) { [["10", 1 / 6], ["20", 2 / 6], ["30", 3 / 6], ["40", 4 / 6], ["50", 5 / 6]].forEach(([t, k]) => { const [x, y] = pt(an(k), .0194); o.chiffres(t, x - .0028, y - .0021, .0042, h + e, "#25262B"); }); o.rect(-.0085, -.0195, .0170, .0062, h + e, "#25262B"); o.chiffres("0368", -.0071, -.0183, .0038, h + 2 * e, "#FFFFFF"); o.ligne([pt(an(.80), .0312), pt(an(.87), .0314), pt(an(.94), .0314), pt(an(1), .0312)], .0012, h + e, "#D8283C"); }
      const a = an(.44), [x, y] = pt(a, .0255), [u, v] = pt(a + PI, .0070), n = [-Math.sin(a) * .0017, Math.cos(a) * .0017]; o.dalle([[u + n[0], v + n[1]], [u - n[0], v - n[1]], [x, y]], h + 3 * e, "#D8283C"); o.tourne([0, h, 0], [0, 1, 0], [[0, .0052], [.0022, .0046], [.0030, 0]], "#25262B", { n: 8 }); } },
  };
})();
