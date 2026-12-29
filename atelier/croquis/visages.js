/* Quatre styles d'yeux, de sourcils et de bouche proposés à Kiki (29/12/2026) : un croquis, chargé par aucune page du jeu.
   Dans le studio (outils/studio.py) : st.page.evaluate(ce fichier), puis __style(yeux, sourcils, bouche) avec toon, blase, anime, real, ou "" pour le visage du jeu ; ensuite st.photo(…).
   Le style choisi passera dans coureur/visages.js, avec moins de coins (ici, 1 300 à 2 400 triangles de plus que le visage du jeu). */
() => {
  const PI = Math.PI, ENCRE = "#1B1722", BLANC = "#FBF6E9", B = -33;
  const lis = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  // une courbe douce qui passe par des points [x, y, épaisseur]
  const doux = (P, n = 5) => { const R = [], N = P.length; for (let i = 0; i < N - 1; i++) { const z = P[Math.max(0, i - 1)], a = P[i], b = P[i + 1], c = P[Math.min(N - 1, i + 2)]; for (let k = 0; k < n; k++) { const t = k / n; R.push(a.map((_, q) => .5 * (2 * a[q] + (b[q] - z[q]) * t + (2 * z[q] - 5 * a[q] + 4 * b[q] - c[q]) * t * t + (3 * a[q] - z[q] - 3 * b[q] + c[q]) * t * t * t))); } } R.push(P[N - 1]); return R; };
  const rond = (x, y, rx, ry, n = 32) => Array.from({ length: n }, (_, k) => { const a = 2 * PI * (k + .5) / n; return [x + rx * Math.cos(a), y + ry * Math.sin(a)]; });
  // un oeil : haut(x) et bas(x), x de -1 (nez) à 1 (tempe) ; tout est coupé entre les deux
  const oeil = (o, s, q) => {
    const X = Array.from({ length: 21 }, (_, k) => -Math.cos(PI * k / 20)), P = (x, y) => [s * (q.cx + x), q.cy + y], pl = L => L.map(([x, y]) => P(x, y));
    const H = x => q.haut(Math.max(-1, Math.min(1, x))), b = x => q.bas(Math.max(-1, Math.min(1, x))), coupe = L => L.map(([x, y]) => { const u = x / q.r; return [x, Math.max(b(u), Math.min(H(u), y))]; });
    const bord = [...X.map(x => [x * q.r, H(x)]), ...X.slice(1, -1).reverse().map(x => [x * q.r, b(x)])];
    if (q.fond) o.tache(pl(q.fond), .001, q.fondCol, "oeil");
    o.tache(pl(bord), .0024, q.blanc || BLANC, "oeil", P(0, (H(0) + b(0)) / 2));
    if (q.ombre) o.tache(pl([...X.map(x => [x * q.r, H(x)]), ...X.slice(1, -1).reverse().map(x => [x * q.r, Math.max(b(x), H(x) - q.ombre * Math.sqrt(1 - x * x))])]), .0030, o.melange(q.blanc || BLANC, "#5B6B8C", .38), "oeil", P(0, H(0) - q.ombre * .5));
    const [ix, iy, irx, iry] = q.iris || [0, 0, 0, 0];
    if (irx) { const c = o.f.iris; if (q.tourIris) o.tache(pl(coupe(rond(ix, iy, irx, iry))), .0040, o.assombrir(c, .55), "iris"); o.tache(pl(coupe(rond(ix, iy, irx * (q.tourIris || 1), iry * (q.tourIris || 1)))), .0048, c, "iris");
      if (q.clair) o.tache(pl(coupe(rond(ix, iy - iry * .42, irx * .62, iry * .42))), .0056, o.melange(c, "#FFE9C0", q.clair), "iris"); }
    if (q.pupille) { const [px, py, r, ry] = q.pupille; o.tache(pl(coupe(rond(px, py, r, ry || r, 20))), .0064, ENCRE, "pupille"); }
    for (const [x, y, r, ry] of q.reflets || []) o.tache(pl(rond(x, y, r, ry || r, 12)), .0074, "#FFFFFF", "reflet");
    for (const [L, col, n] of q.traits || []) o.trait(doux(L, n || 5).map(([x, y, e]) => [...P(x, y), Math.max(.12, e)]), .0084, col || ENCRE, "paupiere");
  };
  const ligne = (o, L, col, n = 5, nom = "bouche", eps = .003) => o.trait(doux(L, n).map(([x, y, e]) => [x, y, Math.max(.12, e)]), eps, col, nom);
  const sourcil = (o, s, L, n = 5) => ligne(o, L.map(([x, y, e]) => [s * x, y, e]), o.assombrir(o.f.cheveux, .62), n, "sourcil", .0095);
  const peauF = (o, k) => o.melange(o.peau, "#7A3A2A", k);   // un creux dans la peau : plus chaud, plus foncé
  const demi = (r, h) => x => h * Math.sqrt(Math.max(0, 1 - x * x));

  const S = {};
  /* A. le dessin animé pour adultes : deux gros yeux ronds, presque collés, une petite pupille, la paupière lourde */
  S.toon = { oeil(o, s) { const r = 10.6, cx = 13.4, lid = x => 4.4 - 1.2 * x, X = Array.from({ length: 17 }, (_, k) => -1 + k / 8), p = peauF(o, .20), Hc = demi(r, r), xl = .915;
      oeil(o, s, { cx, cy: 2.2, r, haut: x => Math.min(Hc(x), lid(x)), bas: x => -Hc(x) * .98, fond: rond(0, 0, r + .75, r + .75, 40), fondCol: ENCRE, pupille: [-2.3, -.6, 1.95], });
      // la paupière : le haut du rond, couleur de peau
      const L = Array.from({ length: 21 }, (_, k) => { const a = PI * (.085 + (.84 - .085) * k / 20); return [r * Math.cos(a), r * Math.sin(a)]; }); o.tache(L.map(([x, y]) => [s * (cx + x), 2.2 + y]), .0060, p, "oeil", [s * cx, 2.2 + 7.2]);
      ligne(o, [[-r * .9, 5.0, .7], [-4, 4.8, 1.2], [3, 4.0, 1.35], [r * .99, 2.9, 1.0]].map(([x, y, e]) => [s * (cx + x), 2.2 + y, e]), ENCRE, 5, "paupiere", .0084);
      ligne(o, [[-5.5, -13.4, .2], [0, -14.4, .9], [6.5, -12.6, .2]].map(([x, y, e]) => [s * (cx + x), 2.2 + y, e]), peauF(o, .5), 5, "paupiere", .002); },
    sourcils(o) { for (const s of [1, -1]) { const d = s > 0 ? 3.0 : 0; sourcil(o, s, [[5.2, 15.4 + d * .7, 2.9], [10, 16.8 + d, 3.3], [17, 17.6 + d, 3.1], [24.5, 15.6 + d * .8, 1.9]]); } },
    bouche(o) { ligne(o, [[-12.5, -33.6, .5], [-7, -35.4, 1.2], [0, -35.6, 1.35], [7, -34.0, 1.35], [13.6, -30.2, 1]], ENCRE); ligne(o, [[12.4, -28.2, .3], [14.4, -29.6, 1.1], [15, -32, .3]], ENCRE); ligne(o, [[-3.6, -40.6, .2], [.5, -41.4, 1], [4.6, -40.4, .2]], peauF(o, .5)); } };

  /* B. le désabusé : paupières tombantes, poches, sourcil relevé, la bouche de travers */
  S.blase = { oeil(o, s) { const r = 9.2, cx = 18.2, cy = 1.2, haut = x => 1.9 - 1.1 * x - 1.0 * x * x, plein = x => 8.0 * Math.pow(Math.max(0, 1 - x * x), .55), p = peauF(o, .26), P = L => L.map(([x, y, ...e]) => [s * (cx + x), cy + y, ...e]);
      const X = Array.from({ length: 17 }, (_, k) => -Math.cos(PI * k / 16));
      o.tache(P([...X.map(x => [x * (r + .5), Math.max(plein(x), haut(x))]), ...X.slice(1, -1).reverse().map(x => [x * (r + .3), haut(x) - .4])]), .0018, p, "oeil", P([[0, 4.8]])[0]);
      oeil(o, s, { cx, cy, r, haut: x => Math.min(haut(x), 9 * Math.sqrt(1 - x * x) + .2), bas: x => -6.4 * Math.pow(Math.max(0, 1 - x * x), .55), iris: [-1.0, -.9, 4.2, 4.4], tourIris: .8, pupille: [-1.0, -.9, 1.9], ombre: 1.5, reflets: [[-2.3, .3, .75]],
        traits: [[[[-9.6, 1.0, .6], [-5, 2.7, 1.7], [1, 2.0, 2.1], [6, .5, 2.0], [10.6, -1.9, .7]]], [[[-7.6, 6.6, .2], [-2, 8.7, .8], [4.5, 7.8, .8], [9.6, 3.6, .2]], peauF(o, .62)], [[[-7.6, -4.8, .2], [0, -6.8, .7], [8.2, -4.2, .2]], peauF(o, .75)], [[[-8.2, -7.4, .2], [-3, -10.6, 1.1], [3, -10.8, 1.1], [8.4, -8.0, .2]], peauF(o, .46)], [[[-4.2, -13.0, .2], [1.5, -13.8, .8], [6.4, -11.9, .2]], peauF(o, .34)]] }); },
    sourcils(o) { sourcil(o, 1, [[7.8, 14.2, 1.2], [9.4, 15.8, 3.0], [13, 18.6, 3.9], [19, 20.8, 3.7], [25, 19.2, 2.9], [30, 15.2, 1.2]]); sourcil(o, -1, [[7.6, 11.2, 1.4], [9.2, 11.8, 3.2], [13.5, 13.2, 3.9], [20, 13.8, 3.6], [26, 12.0, 2.7], [30.5, 8.8, 1.1]]); },
    bouche(o) { ligne(o, [[-13.4, -36.0, .9], [-9, -34.6, 1.5], [-2, -34.6, 1.7], [5, -34.0, 1.7], [10.5, -31.8, 1.5], [13.6, -29.2, .7]], "#4A1A20"); ligne(o, [[13.6, -26.0, .2], [15.8, -28.6, 1], [15.6, -32, .2]], peauF(o, .6)); ligne(o, [[-13.6, -33.2, .2], [-15.2, -36, .9], [-14.4, -38.6, .2]], peauF(o, .6)); ligne(o, [[-4.6, -39.2, .2], [0, -40.2, 1.3], [4.8, -39.0, .2]], peauF(o, .42)); } };

  /* C. l'animé (celui des adultes) : l'oeil étroit, un trait de paupière franc et anguleux, l'iris coupé, le sourcil en lame */
  S.anime = { oeil(o, s) { const r = 9.4, haut = x => x < -.25 ? 3.3 * Math.pow(Math.max(0, 1 - Math.pow((-.25 - x) / .75, 2.2)), .6) - 1.9 * lis(-.3, -1, x) : 3.3 - 1.5 * Math.pow((x + .25) / 1.25, 1.6), bas = x => -4.1 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(x - .1) / (x < .1 ? 1.1 : .9), 3)), .8) - 1.9 * lis(-.3, -1, x) + 1.5 * lis(.4, 1, x);
      oeil(o, s, { cx: 18.6, cy: .8, r, haut: x => Math.max(haut(x), bas(x)), bas, ombre: 1.7, iris: [-.9, -.3, 3.7, 4.5], tourIris: .82, clair: .26, pupille: [-.9, .1, 1.5, 1.9], reflets: [[-2.2, 1.5, .85, .95]],
        traits: [[[[-10.0, -2.9, .3], [-7.6, 1.2, 1.5], [-3.0, 3.7, 2.5], [3, 3.3, 2.7], [8, 2.2, 2.4], [10.6, 1.0, .5]]], [[[-1, -4.4, .15], [4, -4.2, .8], [8.3, -2.0, .7], [9.6, .4, .3]], peauF(o, .95)], [[[-5.6, 5.9, .15], [1, 6.7, .8], [8.0, 5.0, .15]], peauF(o, .6)], [[[-8.0, -5.6, .15], [-3.6, -7.8, .9], [2.2, -8.0, .15]], peauF(o, .45)]] }); },
    sourcils(o) { sourcil(o, 1, [[7.6, 10.6, 2.2], [9.4, 11.4, 3.9], [16, 14.2, 4.0], [23.5, 16.4, 2.9], [30.5, 14.6, .4]]); sourcil(o, -1, [[7.6, 9.6, 2.2], [9.4, 10.2, 3.9], [16, 12.4, 4.0], [23.5, 14.4, 2.9], [30.5, 12.8, .4]]); },
    bouche(o) { ligne(o, [[-11.4, -34.2, .5], [-5, -34.7, 1.25], [0, -34.6, .85], [5, -33.6, 1.3], [12, -30.6, 1.0]], "#3A1A1E"); ligne(o, [[12.4, -28.6, .15], [13.9, -30.4, .9], [13.4, -32.6, .15]], peauF(o, .75)); ligne(o, [[-4, -38.6, .15], [.4, -39.6, 1.2], [4.6, -38.4, .15]], peauF(o, .46)); } };

  /* D. la BD réaliste : l'oeil plus petit, le pli de la paupière, les pattes-d'oie, des lèvres à peine teintées */
  S.real = { oeil(o, s) { const r = 8.2, H = x => 4.1 * Math.pow(Math.max(0, 1 - x * x), .72) - .5 * x, b = x => -3.5 * Math.pow(Math.max(0, 1 - x * x), .8) - .5 * x, brun = "#33211F";
      oeil(o, s, { cx: 18.4, cy: .4, r, haut: x => Math.min(H(x), 2.9 - .5 * x), bas: b, ombre: 1.6, blanc: "#F1EADB", iris: [-.4, .1, 3.6, 3.7], tourIris: .80, clair: .22, pupille: [-.4, .2, 1.55], reflets: [[-1.6, 1.3, .7]],
        traits: [[[[-8.7, -.2, .3], [-5.6, 2.7, 1.0], [-.5, 3.4, 1.35], [5, 1.9, 1.4], [9.0, -1.4, .3]], brun], [[[-6.4, -2.0, .15], [0, -3.8, .6], [7.6, -1.8, .3]], peauF(o, .8)], [[[-7.6, 3.6, .15], [-1, 6.2, 1.2], [5.6, 4.9, 1.3], [10.6, .6, .2]], peauF(o, .55)], [[[-8.4, -4.0, .15], [-3, -7.3, 1.1], [4.2, -7.6, .15]], peauF(o, .42)], [[[-6.2, -8.6, .15], [-1, -10.6, .8], [5, -10.0, .15]], peauF(o, .26)], [[[11.4, -1.2, .1], [13.4, -.9, .6], [16.2, .8, .1]], peauF(o, .34)], [[[11.2, -2.8, .1], [13.4, -3.4, .6], [16.4, -3.4, .1]], peauF(o, .34)]] }); },
    sourcils(o) { sourcil(o, 1, [[7.8, 11.2, 1.4], [10, 12.4, 3.8], [17, 15.2, 4.3], [24, 15.2, 3.0], [30, 11.2, .4]]); sourcil(o, -1, [[7.8, 10.2, 1.4], [10, 11.0, 3.8], [17, 13.4, 4.3], [24, 13.2, 3.0], [30, 9.2, .4]]); },
    bouche(o) { const l = o.melange(o.peau, "#9A3A36", .24), Y = x => -33.4 + 2.2 * x * x + 1.1 * x, X = Array.from({ length: 19 }, (_, k) => -1 + k / 9);
      o.tache([...X.map(x => [10.6 * x, Y(x) + (1.3 - .5 * Math.exp(-Math.pow(x / .16, 2))) * Math.pow(1 - x * x, .8)]), ...X.slice(1, -1).reverse().map(x => [10.6 * x, Y(x)])], .0024, o.assombrir(l, .92), "bouche", [0, Y(0) + .35]);
      o.tache([...X.map(x => [9.6 * x, Y(x)]), ...X.slice(1, -1).reverse().map(x => [9.6 * x, Y(x) - 2.5 * Math.pow(1 - x * x, .7)])], .0024, l, "bouche", [0, Y(0) - 1.1]);
      ligne(o, [[-13.0, -31.9, .4], [-7, -33.1, 1.0], [0, -33.5, 1.05], [7, -31.8, 1.15], [13.4, -28.9, .5]], "#4A1F20", 5, "bouche", .006);
      ligne(o, [[13.4, -25.4, .15], [15.8, -28.4, 1.1], [15.0, -32.4, .15]], peauF(o, .5)); ligne(o, [[-13.6, -28.8, .15], [-15.4, -31.6, .9], [-14.4, -34.6, .15]], peauF(o, .42)); ligne(o, [[-4.6, -38.8, .15], [0, -39.8, 1.2], [4.6, -38.8, .15]], peauF(o, .36)); } };

  const avant = { sourcils: VISAGES.sourcils, sourire: VISAGES.BOUCHES.sourire.faire, ovales: VISAGES.YEUX.ovales.oeil };
  window.__style = (y, c = y, b = y) => { VISAGES.YEUX.ovales.oeil = S[y] ? S[y].oeil : avant.ovales; VISAGES.sourcils = S[c] ? S[c].sourcils : avant.sourcils; VISAGES.BOUCHES.sourire.faire = S[b] ? S[b].bouche : avant.sourire; };
}
