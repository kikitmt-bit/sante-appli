/* ============ les selles du garage ============
   Une selle = une ligne de SELLES_VELO. Le dessus de l'assise est toujours à la même hauteur : le coureur ne bouge pas, quelle que soit la selle. Les places : (u vers l'avant, v vers le haut, x de côté), depuis le milieu de la selle.
     nom, faire(o)     o.coque(plan, couleur, dessous) : une vraie coque tirée d'un plan vu de dessus (T : où, de l'arrière 0 au nez 1 ; w : la demi-largeur ; yt, yb : le dessus et le dessous, comptés depuis l'assise ; xc : de combien elle s'écarte du milieu ;
                       galbe : la rondeur de ses flancs, petit : carré ; canal : le creux du milieu ; plis : des plis en travers). Elle rend sa surface, F(t, angle, dehors) : l'angle 0 au bord gauche, PI / 2 sur le dessus, PI au bord droit
                       o.empiecement(F, t0, t1, a0, a1, couleur), o.pastille(F, t, a, rayon, épaisseur, couleur), o.couture(F, t0, t1, a, rayon, couleur) : ce qui est posé dessus ; o.ressort ; et les outils de l'étal (velopop.js) ; C : la couleur de la selle, C2 : la deuxième du cadre
     poche             la hauteur de la sacoche, et celle où s'accrochent ses sangles
   De dos, on ne voit que l'arrière et le dessous : c'est là que chacune a son détail. Après chaque retouche : tests/melanges.py et tests/poids.py. */
const SELLES_VELO = (function () {
  "use strict";
  const PI = Math.PI, NOIR = "#25262B", CHROME = "#DDE2EA", CUIVRE = "#C98B4E", OR = "#E0B04A";
  const paires = f => { for (const s of [1, -1]) f(s); };
  const rails = (o, hex = "#B9BFC8", y = -.028) => paires(s => o.fil([[-.088, y, s * .030], [-.060, -.035, s * .0235], [-.030, -.0385, s * .0225], [.040, -.037, s * .0215], [.095, -.029, s * .013], [.132, y + .012, s * .006]], .0034, hex, { n: 5, pas: [15, 4] }));   // y : sous l'assise ; ils passent dans le chariot
  // un passepoil : un cordon qui suit le bord, d'un flanc à l'autre en passant par l'arrière ; F : la surface de la selle, h : à quelle hauteur du flanc
  const passepoil = (o, F, t1, h, r, hex, pas = [47, 11]) => { const n = o.pres(...pas), P = []; for (let i = 0; i < n; i++) { const q = i / (n - 1) * 2 - 1; const t = t1 * q * q, a = q < 0 ? PI - h : h, p = F(t, a, r * .35, 1); p.y = F(Math.hypot(t, .07), a, r * .35, 1).y; P.push(p); } o.fil(P, r, hex, { n: o.pres(5, 3), pas: [n * 2, n] }); };

  return {
    /* la selle de course : fine, le nez court, un creux au milieu, l'arrière relevé et ses deux flancs de la deuxième couleur */
    course: { nom: "Course", faire(o) { const F = o.coque({ u0: -.115, u1: .150, T: [0, .1, .25, .45, .6, .8, 1], w: [.066, .0705, .065, .041, .026, .0205, .017], yt: [.013, .007, .001, -.002, -.002, -.003, -.008], yb: [-.012, -.020, -.026, -.026, -.023, -.021, -.018], eb: .09, ef: .09, galbe: .5, canal: { p: .0065, w: .0085, a: .16, b: .74 } }, o.C);
      o.empiecement(F, .035, .30, .16, .62, o.C2); o.empiecement(F, .035, .30, PI - .62, PI - .16, o.C2); rails(o, "#6F7680"); } },

    /* la selle fendue des coureurs d'aujourd'hui : deux moitiés, un vrai jour au milieu, une peau creusée */
    fendue: { nom: "Fendue", faire(o) { paires(s => { const F = o.coque({ u0: -.112, u1: .145, N: 11, T: [0, .12, .3, .5, .7, 1], w: [.0275, .0305, .0255, .0145, .0105, .0095], xc: [.044, .040, .0335, .0215, .0160, .0145].map(x => x * s), yt: [.016, .008, .001, -.002, -.002, -.009], yb: [-.004, -.014, -.020, -.020, -.018, -.017], eb: .20, ef: .12, galbe: .55 }, o.C);
        s > 0 ? o.empiecement(F, .06, .42, .14, .60, o.C2) : o.empiecement(F, .06, .42, PI - .60, PI - .14, o.C2); });
      o.coussin([-.070, -.020, 0], [.060, .008, .092], .0035, NOIR); o.coussin([.100, -.019, 0], [.040, .007, .034], .003, NOIR); rails(o, "#6F7680", -.024); } },

    /* le cuir d'autrefois : une grande peau tendue, sa jupe qui descend, ses gros rivets de cuivre martelés, un cadre en acier */
    cuir: { nom: "Cuir à rivets", poche: [-.075, -.01], faire(o) { const F = o.coque({ u0: -.128, u1: .162, T: [0, .12, .3, .5, .7, .9, 1], w: [.084, .0885, .073, .039, .0245, .0215, .021], yt: [.017, .009, .001, -.004, -.004, .001, .003], yb: [-.030, -.046, -.054, -.052, -.043, -.034, -.022], eb: .11, ef: .09, galbe: .42 }, o.C, o.sombre(o.C, .5));
      for (const x of o.pres([-.90, -.60, -.30, 0, .30, .60, .90], [-.88, -.45, 0, .45, .88])) o.pastille(F, .060, Math.acos(Math.sign(x) * Math.pow(Math.abs(x), 1 / .86)), .0070, .0032, CUIVRE); for (const a of [PI / 2 - .62, PI / 2, PI / 2 + .62]) o.pastille(F, .962, a, .0052, .0028, CUIVRE);
      if (o.pres(1, 0)) for (const h of [.13, PI - .13]) o.couture(F, .14, .90, h, .0009, o.sombre(o.C, .55));
      rails(o, CHROME, -.044); o.fil([[-.098, -.044, -.060], [-.106, -.050, -.030], [-.108, -.052, 0], [-.106, -.050, .030], [-.098, -.044, .060]], .0052, CHROME, { n: 6, pas: [13, 5] }); o.fil([[.090, -.034, 0], [.148, -.020, 0]], .0042, CHROME, { n: 6 });   // la barre du fond, la vis qui tend le cuir
} },

    /* la grosse selle à ressorts : large, moelleuse, son passepoil, deux vrais ressorts chromés qu'on voit de dos ; ses rails descendent du chariot jusqu'au pied des ressorts */
    confort: { nom: "À ressorts", poche: [-.125, -.085], faire(o) { const F = o.coque({ u0: -.128, u1: .128, T: [0, .15, .35, .55, .75, 1], w: [.098, .107, .096, .060, .038, .031], yt: [.016, .010, .002, 0, 0, -.004], yb: [-.030, -.036, -.034, -.029, -.024, -.019], eb: .15, ef: .15, galbe: .62 }, o.C);
      passepoil(o, F, .965, .22, .0038, o.C2); if (o.pres(1, 0)) for (const t of [.20, .33, .47]) o.fil(Array.from({ length: 13 }, (_, i) => F(t + .035 * Math.sin(i / 12 * PI), .55 + i / 12 * (PI - 1.1), -.0002)), .0010, o.sombre(o.C, .5), { n: 5, pas: [25, 13] });   // trois coutures
      paires(s => { const x = s * .060, h = -.040, b = -.098; o.ressort([-.084, h, x], [-.084, b, x], .0180, .0040, 4, CHROME); for (const v of [h + .001, b]) o.tourne([-.084, v + .003, x], [-.084, v - 1, x], o.pres([[0, .0125], [0, .0215], [.006, .0215], [.006, .0125]], [[0, .0215], [.006, .0215], [.006, 0]]), "#6F7680", { n: 8 });
        o.fil([[.105, -.020, s * .010], [.060, -.034, s * .018], [.010, -.0385, s * .0225], [-.040, -.0385, s * .0235], [-.060, -.062, s * .040], [-.084, b - .002, x]], .0042, CHROME, { n: 5, pas: [19, 6] }); });
      o.fil([[-.084, -.101, -.078], [-.084, -.101, .078]], .0055, CHROME, { n: 6 }); } },

    /* la selle banane : longue, épaisse, ses gros plis cousus, et son passepoil clair tout autour */
    banane: { nom: "Banane", poche: [-.085, -.02], faire(o) { const T = [0, .1, .3, .5, .7, .9, 1], F = o.coque({ u0: -.205, u1: .170, T, w: [.064, .068, .065, .057, .047, .038, .033], yt: [.040, .028, .006, 0, 0, -.003, -.010], yb: [-.004, -.016, -.036, -.040, -.037, -.033, -.030], eb: .07, ef: .08, galbe: .5, N: o.pres(40, 13), plis: o.pres({ n: 11, p: .0042, a: .03, b: .80 }, null) }, o.C);
      passepoil(o, F, .985, .16, .0050, o.C2);
      o.coussin([-.030, -.0395, 0], [.200, .008, .074], .0035, NOIR); rails(o, CHROME, -.040); } },

  };
})();
