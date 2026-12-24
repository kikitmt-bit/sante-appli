/* ============ les selles du garage ============
   Une selle = une ligne de SELLES_VELO. Le dessus de l'assise est toujours à la même hauteur : le coureur ne bouge pas, quelle que soit la selle. Les places : (u vers l'avant, v vers le haut, x de côté), depuis le milieu de la selle.
     nom, faire(o)     o.coque(plan, couleur) : une vraie coque tirée d'un plan vu de dessus (T : où, de l'arrière 0 au nez 1 ; w : la demi-largeur ; yt, yb : le dessus et le dessous, comptés depuis l'assise ; xc : de combien elle s'écarte du milieu)
                       o.fil (un rail), o.ressort, o.tube, o.boite, o.boule ; C : la couleur de la selle, C2 : la deuxième couleur du cadre
     poche             la hauteur de la sacoche, et celle où s'accrochent ses sangles
   De dos, on ne voit que l'arrière et le dessous : c'est là que chacune a son détail. Après chaque retouche : tests/melanges.py et tests/poids.py. */
const SELLES_VELO = (function () {
  "use strict";
  const PI = Math.PI, NOIR = "#25262B", CHROME = "#DDE2EA", CUIVRE = "#D9A25A";
  const paires = f => { for (const s of [1, -1]) f(s); };
  const rails = (o, y = -.028) => paires(s => o.fil([[-.085, y, s * .028], [-.05, -.034, s * .022], [.06, -.032, s * .018], [.13, y + .01, s * .007]], .0032));   // y : sous l'assise

  return {
    /* la selle de course : longue, fine, l'arrière un peu relevé, le nez étroit */
    course: { nom: "Course", faire(o) { o.coque({ u0: -.115, u1: .155, T: [0, .1, .25, .45, .6, .8, 1], w: [.068, .07, .064, .04, .026, .021, .017], yt: [.008, .004, 0, -.002, -.002, -.002, -.004], yb: [-.03, -.032, -.03, -.026, -.022, -.02, -.016], eb: .07, ef: .08 }, o.C); rails(o); } },

    /* la selle fendue des coureurs d'aujourd'hui : deux moitiés, un vrai jour au milieu */
    fendue: { nom: "Fendue", faire(o) { paires(s => o.coque({ u0: -.11, u1: .145, N: 11, T: [0, .12, .3, .5, .7, 1], w: [.028, .031, .025, .014, .01, .009], xc: [.044, .04, .033, .021, .0155, .014].map(x => x * s), yt: [.012, .006, 0, -.002, -.002, -.006], yb: [-.012, -.02, -.022, -.02, -.018, -.016], eb: .16, ef: .1 }, o.C));
      o.boite([-.07, -.02, 0], .07, .012, .03, NOIR); o.boite([.1, -.018, 0], .024, .01, .03, NOIR); rails(o); } },

    /* le cuir d'autrefois : une grande peau tendue, ses rivets de cuivre, un cadre en acier */
    cuir: { nom: "Cuir à rivets", poche: [-.075, -.01], faire(o) { o.coque({ u0: -.125, u1: .16, T: [0, .12, .3, .5, .7, 1], w: [.086, .088, .07, .036, .023, .02], yt: [.012, .006, 0, -.003, -.002, .002], yb: [-.04, -.046, -.044, -.034, -.026, -.02], eb: .09, ef: .07 }, o.C, o.C);
      for (const x of [-.058, -.03, 0, .03, .058]) o.boule([-.119 + Math.abs(x) * .16 - .003, -.004 - Math.abs(x) * .09, x], .0068, CUIVRE); o.boule([.156, -.004, 0], .0068, CUIVRE);
      rails(o, -.04); o.tube([[-.092, -.05, -.05], [-.092, -.05, .05]], .0055, CHROME); } },

    /* la grosse selle à ressorts : large, épaisse, deux vrais ressorts chromés qu'on voit de dos */
    confort: { nom: "À ressorts", poche: [-.125, -.085], faire(o) { o.coque({ u0: -.125, u1: .125, T: [0, .15, .35, .55, .75, 1], w: [.098, .106, .094, .058, .036, .03], yt: [.01, .006, .001, 0, 0, -.002], yb: [-.034, -.038, -.034, -.028, -.022, -.016], eb: .12, ef: .12 }, o.C);
      paires(s => { o.ressort([-.082, -.034, s * .062], [-.082, -.1, s * .062], .0185, .0055, 3, CHROME); o.fil([[.1, -.02, s * .012], [.03, -.045, s * .022], [-.03, -.07, s * .04], [-.082, -.1, s * .062]], .0042); });
      o.tube([[-.082, -.101, -.074], [-.082, -.101, .074]], .0065, CHROME); } },

    /* la selle banane : longue, épaisse, des bourrelets, et sa bande claire autour */
    banane: { nom: "Banane", poche: [-.085, -.02], faire(o) { const T = [0, .1, .3, .5, .7, .9, 1], w = [.066, .068, .064, .056, .046, .038, .034];
      o.coque({ u0: -.2, u1: .17, T, w, yt: [.034, .024, .005, 0, 0, -.002, -.006], yb: [-.012, -.022, -.038, -.04, -.036, -.032, -.03], eb: .05, ef: .06 }, o.C);
      paires(s => o.tube(T.slice(1, 6).map((t, i) => [-.2 + .37 * t, [.024, .005, 0, 0, -.002][i] - .021, s * (w[i + 1] + .001)]), .0068, o.C2));
      o.tube([[-.196, .008, -.05], [-.203, .01, 0], [-.196, .008, .05]], .0068, o.C2); o.boite([-.06, -.045, 0], .045, .02, .14, NOIR); rails(o, -.036); } },

  };
})();
