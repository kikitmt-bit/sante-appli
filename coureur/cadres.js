/* ============ les cadres du garage ============
   Un cadre = une ligne de CADRES_VELO. Chacun a un détail qui se voit DE DOS, à la distance du jeu.
   Ce qu'un cadre décide :
     nom, faire(o)     son nom et sa fabrication ; o = l'établi (velopop.js) : S(t) un point du tube de selle, T(t) un point de la direction, tube, hauban, tole, coqueRoue, tige…
     avant             sa fourche, quand « L'avant » est « Celle du cadre » (AVANTS de velopop.js)
     mono, unPlateau   un seul pignon sans dérailleur ; un seul plateau
     disques           des freins à disque, même avec des pneus fins
     haut              où ses haubans rejoignent le tube de selle (en mètres depuis le boîtier) ; bases : ce que les bases ont de plus long ; rSelle : le rayon de ce tube, en bas
     bidon(o)          où va le bidon : [A, B, rayon du tube, vers où, départ, bouchon] ; sinon, sur le tube oblique
   Rien ne dépend de la taille des roues : tout se mesure depuis AR, AV, S et T. Après chaque retouche : tests/melanges.py et tests/poids.py. */
const CADRES_VELO = (function () {
  "use strict";
  const ALU = "#C9CED6", NOIR = "#25262B", CHROME = "#DDE2EA", PI = Math.PI;
  const ov = (x, y) => ({ x, y });   // un tube ovale : x en largeur, y dans le plan du vélo
  const mel = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);   // un point entre deux autres
  const ecart = (q, C, d) => { const l = Math.hypot(q[0] - C[0], q[1] - C[1]), k = Math.max(1, d / l); return [C[0] + (q[0] - C[0]) * k, C[1] + (q[1] - C[1]) * k]; };   // un point repoussé à d mètres au moins de C (l'axe d'une roue)
  const paires = f => { for (const s of [1, -1]) f(s); };
  // la patte arrière, où l'axe se serre. pattes : une cale toute simple ; belles : découpée entre la base et le hauban, et son écrou
  const pattes = (o, hex = o.C1) => paires(s => o.L.push([o.boiteG(o.P(o.AR[0], o.AR[1], s * (o.EC.axeAr + .002)), .008, .044, .034), hex, "fort"]));
  const belles = (o, hex = o.C1) => paires(s => { const x = s * (o.EC.axeAr + .001); o.plaque(o.pres([[.040, -.017], [.042, -.002], [.018, .008], [.031, .029], [.019, .037], [-.010, .013], [-.0175, 0], [-.011, -.015], [.006, -.019]], [[.040, -.015], [.018, .008], [.025, .034], [-.012, .012], [-.013, -.014]]).map(([z, y]) => [o.AR[0] + z, o.AR[1] + y]), x, .009, hex); o.ecrou(o.AR, o.EC.axeAr + .005, s); });
  const boitier = (o, r = .036, hex = o.C1) => o.tube([o.P(...o.BB, -.036), o.P(...o.BB, .036)], r, hex, { n: 12, trait: 10 });

  // un collier autour d'un tube, et sa petite vis derrière : ce qui serre la tige de selle
  const collier = (o, t, r, hex, h = .02) => { o.tube([o.S(t), o.S(t + h)], r, hex, { n: o.pres(10, 8), trait: 0 }); const q = o.S(t + h / 2); if (o.pres(1, 0)) o.tube([o.P(q[0] - r + .002, q[1], -.007), o.P(q[0] - r + .002, q[1], .007)], .0055, hex, { n: 6, trait: 0 }); };
  const filets = (a, b, C1, C2, k = .014, e = .012) => [[a, C1, k], [a + e, C2, k], [a + 2 * e, C1, k], [b, C2, k]];   // un filet, puis une large bande : les couleurs d'un vrai vélo de course, coupées en biais (k)

  /* la rouille : la peinture passe (elle tire vers le gris-beige), des taches brunes la mangent, surtout près des soudures et vers le bas, toujours aux mêmes endroits */
  const melange = (a, b, t) => "#" + [1, 3, 5].map(i => Math.round(parseInt(a.substr(i, 2), 16) * (1 - t) + parseInt(b.substr(i, 2), 16) * t).toString(16).padStart(2, "0")).join("");
  const ROUILLE = ["#A9592D", "#74371F"];
  function rouiller(hex) {
    const passee = melange(hex, "#A8A08C", .3), soudures = [[0, .266], [.42, .7], [.39, .8], [-.14, .745], [-.42, .336], [.57, .34]];
    return (x, y, z) => { const v = (Math.sin(z * 71 + y * 43 + x * 90) + Math.sin(y * 97 - z * 51 + x * 130 + 1.7) + Math.sin(x * 260 + z * 33 - y * 61)) / 3, d = Math.min(...soudures.map(([u, w]) => Math.hypot(z - u, y - w))), k = v + .95 - d * 7;
      return k > .8 ? ROUILLE[1] : k > .28 || v > .62 ? ROUILLE[0] : passee; };
  }

  return {
    /* le vélo de course : une douille en sablier, un gros tube oblique qui s'évase vers le pédalier, tout le reste élancé ; des bandes obliques, et le bas des haubans clair (de dos : deux traits clairs qui plongent vers l'axe) */
    route: { nom: "Route", bidon: o => [o.T(o.bas), o.BB, .0305, [0, 1, -.3], .52, .22],
      faire(o) { const { S, T, C1, C2, AR, BB, EC, HB, HT_HAUT, pres } = o, st = S(.485), d0 = T(o.bas), t0 = T(.026);
        o.tube([HT_HAUT, T(.02), mel(T(.02), HB, .55), HB], [ov(.0255, .0265), ov(.0235, .0255), ov(.0235, .0265), ov(.0275, .029)], C1, { n: 10 });
        const h = [t0, mel(t0, st, .3), mel(t0, st, .75), st]; h[1] = [h[1][0], h[1][1] + .006]; h[2] = [h[2][0], h[2][1] + .003];
        o.tube(o.courbe(h.map(q => o.P(...q)), pres(9, 5)), pres([[.0205, .0235], [.0185, .0215], [.0172, .0198], [.0165, .0185], [.016, .0175], [.0155, .0168], [.0152, .016], [.0152, .0155], [.0158, .0155]], [[.0205, .0235], [.0172, .0198], [.016, .0175], [.0152, .016], [.0158, .0155]]).map(q => ov(...q)), [[.80, C1, -.012], [.825, C2, -.012], [.85, C1, -.012], [.885, C2, -.012], [1, C1]]);
        o.tube([d0, mel(d0, BB, .12), mel(d0, BB, .5), mel(d0, BB, .86), BB], [ov(.0265, .031), ov(.0275, .0295), ov(.0285, .0295), ov(.032, .031), ov(.037, .031)], [[.15, C1, .02], ...filets(.17, .37, C1, C2, .02, .022).slice(1), [.39, C1, .02], [.405, C2, .02], [1, C1]], { n: 10 });
        o.tube([BB, S(.09), S(.2), S(.505)], [ov(.026, .026), ov(.0195, .021), ov(.0178, .0192), ov(.0172, .0182)], C1, { n: 10 }); collier(o, .498, .0205, NOIR); o.tige(.51, .0142, "#B9BFC8", { n: 10 });
        boitier(o, .0375); belles(o, C2);
        paires(s => { const A = [...AR, s * EC.axeAr]; o.nom("bases"); o.hauban(A, [...BB, s * .026], ov(.0105, .0155), C1); o.nom("haubans"); o.hauban(A, [...S(.462), s * .0135], ov(.0088, .0125), [[.36, C2, -.012], [.385, C1, -.012], [.405, C2, -.012], [1, C1]]); }); o.nom("cadre"); } },

    /* la forme du vent : des lames au lieu de tubes, un tube de selle qui épouse la roue, les haubans très bas (de dos : une lame, et rien autour de la roue) ; une grande flèche sur le tube oblique */
    aero: { nom: "Aéro", disques: true, haut: .36, rSelle: .017,
      bidon: o => [o.T(o.bas), o.BB, .038, [0, 1, -.3], .56, .22],
      faire(o) { const { S, T, C1, C2, AR, BB, EC, HB, HT_HAUT, ROUES, pres } = o, d0 = T(o.bas - .014), t0 = T(.034), st = S(.492), R = ROUES.ar.R + ((o.f.extras || []).includes("garde") ? .031 : .017);
        o.tube([mel(HT_HAUT, T(-.01), .6), T(.03), mel(T(.03), HB, .5), HB], [ov(.0205, .03), ov(.0185, .036), ov(.0185, .037), ov(.0215, .036)], C1, { n: 10 });
        o.tube([d0, mel(d0, BB, .2), mel(d0, BB, .8), BB], [ov(.019, .042), ov(.0185, .0385), ov(.0215, .037), ov(.030, .037)], [[.20, C1, { p: -.034 }], [.225, C2, { p: -.034 }], [.25, C1, { p: -.034 }], [.43, C2, { p: -.034 }], [.455, C1, { p: -.034 }], [.48, C2, { p: -.034 }], [1, C1]], { n: 12 });
        o.tube([t0, mel(t0, st, .3), mel(t0, st, .8), st], [ov(.0165, .029), ov(.0155, .0215), ov(.0145, .0175), ov(.0145, .0205)], C1);
        o.tube([BB, S(.07), S(.16), S(.505)], [ov(.029, .036), ov(.0185, .029), ov(.0165, .0275), ov(.0155, .026)], C1, { n: 10 });
        const n = pres(16, 7), a0 = -.02, a1 = Math.min(1.02, o.angleUV(AR, S(.36)) + .06), dos = Array.from({ length: n + 1 }, (_, i) => { const a = a1 + (a0 - a1) * i / n; return [AR[0] + Math.cos(a) * R, AR[1] + Math.sin(a) * R]; });   // la lame qui épouse la roue
        o.plaque([S(.045), S(.372), ...dos], 0, .0225, C1, { biseau: .007, galbe: .3 });
        o.tube([S(.497), S(.513)], ov(.0172, .0285), NOIR, { n: 10, trait: 0 }); o.tige(.51, ov(.0115, .0235), [[.52, C1, .014], [.66, C2, .014], [1, C1]], { n: 10 });
        boitier(o, .042); belles(o, C2);
        paires(s => { o.nom("bases"); o.hauban([...AR, s * EC.axeAr], [...BB, s * .026], ov(.0095, .019), C1); o.nom("haubans"); o.hauban([...AR, s * EC.axeAr], [...S(.352), s * .0085], ov(.0075, .016), [[.42, C2, -.016], [.45, C1, -.016], [.475, C2, -.016], [1, C1]]); });
        o.nom("cadre"); } },

    /* tout en acier fin : des raccords chromés, découpés en pointe, une douille et un panneau de la deuxième couleur entre deux filets (de dos : deux haubans très fins qui brillent en bas) */
    ancien: { nom: "Acier d'époque", avant: "ancienne", rSelle: .0165, bidon: o => [o.T(o.bas), o.BB, .02, [0, 1, -.3], .52, .22],
      faire(o) { const { S, T, C1, C2, AR, BB, EC, HB, HT_HAUT } = o, st = S(.5), d0 = T(o.bas), t0 = T(.03), dir = [T(1)[0] - T(0)[0], T(1)[1] - T(0)[1]];
        const raccord = (A, B, l, r, p = .017) => o.tube([A, mel(A, B, l * .62), mel(A, B, l)], [r + .0045, r + .0042, r + .0016], CHROME, { n: 8, trait: 0, biais: [0, 0, { p }] });   // il finit en pointe sur chaque flanc du tube
        o.tube([HB, HT_HAUT], .0205, C2, { n: 10 }); for (const [a, b] of [[HT_HAUT, .058], [HB, -.058]]) o.tube([a, o.long(a, dir, b * .78), o.long(a, dir, b)], [.0252, .0246, .0222], CHROME, { n: 10, trait: 0, biais: [0, 0, { p: .013 }] });
        o.tube([d0, BB], .0165, [[.30, C1], [.312, C2], [.33, C1], [.342, C2], [.66, C1], [.672, C2], [.69, C1], [.702, C2], [1, C1]], { droit: true }); o.tube([t0, st], .0145, C1); o.tube([BB, S(.53)], .0165, C1);
        raccord(d0, BB, .13, .0165); raccord(t0, st, .125, .0145); raccord(st, t0, .12, .0145); raccord(BB, S(.5), .15, .0165); raccord(BB, d0, .13, .0165);
        o.tube([S(.545), S(.44), S(.405)], [.0208, .0205, .0182], CHROME, { trait: 0, biais: [0, 0, { p: .017 }] }); collier(o, .53, .0215, CHROME, .016);
        for (const [a, b, h] of [[.2, .21, CHROME], [.21, .345, C2], [.345, .355, CHROME]]) o.tube([S(a), S(b)], .0179, h, { trait: 0 });   // le panneau de couleur, entre deux filets
        boitier(o, .029, CHROME); belles(o, CHROME); o.tige(.53, .0125, CHROME);
        paires(s => { const A = [...AR, s * EC.axeAr];
          o.nom("bases"); o.hauban(A, [...BB, s * .024], .0105, [[.38, CHROME, { p: .016 }], [1, C1]]);
          o.nom("haubans"); o.hauban(A, [...S(.485), s * .017], .0085, [[.36, CHROME, { p: .016 }], [1, C1]]); }); o.nom("cadre"); } },

    /* pour les chemins : un gros tube oblique, un tube du haut qui plonge, et tout l'arrière dans la deuxième couleur, coupé en biais (de dos : deux grands haubans coudés, clairs) */
    gravel: { nom: "Gravel", disques: true, haut: .37, rSelle: .0185, bases: .006, bidon: o => [o.T(o.bas + .01), o.BB, .031, [0, 1, -.3], .5, .2],
      faire(o) { const { S, T, C1, C2, AR, BB, EC, HB, HT_HAUT, pres } = o, d0 = T(o.bas - .004), st = S(.435), t0 = T(.028), m = mel(d0, BB, .3), h = mel(t0, st, .5);
        o.tube([HT_HAUT, T(.022), HB], [ov(.0255, .0275), ov(.0245, .0275), ov(.0275, .032)], C1, { n: 10 });
        o.tube(o.courbe([o.P(...d0), o.P(m[0] - .004, m[1] + .009), o.P(...mel(d0, BB, .7)), o.P(...BB)], pres(13, 7)), Array.from({ length: pres(13, 7) }, (_, i) => { const t = i / (pres(13, 7) - 1); return ov(.0235 + .0125 * t * t, .031 - .004 * Math.sin(PI * t)); }), [[.55, C1, .026], [.575, C2, .026], [.605, C1, .026], [1, C2]], { n: 10 });
        o.tube(o.courbe([o.P(...t0), o.P(h[0], h[1] + .013), o.P(...st)], pres(11, 6)), Array.from({ length: pres(11, 6) }, (_, i) => { const t = i / (pres(11, 6) - 1); return ov(.0215 - .0055 * t, .0225 - .0085 * t); }), [[.60, C1, -.016], [.63, C2, -.016], [.665, C1, -.016], [1, C2]]);
        o.tube([BB, S(.1), S(.2), S(.452)], [ov(.029, .027), ov(.0205, .0215), ov(.0185, .0192), ov(.0178, .0182)], C2, { n: 10 }); collier(o, .447, .0212, NOIR, .022); o.tige(.46, .0142, NOIR, { n: 10 });
        boitier(o, .041, C2); belles(o, C2);
        paires(s => { const A = [...AR, s * EC.axeAr], h = S(.37), x = o.ROUES.ar.W + .024;
          o.nom("bases"); o.hauban(A, [...BB, s * .027], ov(.0105, .0165), C2); o.nom("haubans"); o.hauban(A, [...h, s * .015], ov(.0092, .0128), C2, { par: [[mel(AR, h, .45)[0], mel(AR, h, .45)[1] + .02, s * x], [mel(AR, h, .86)[0], mel(AR, h, .86)[1] + .022, s * x]] }); });
        o.nom("cadre"); const pt = mel(AR, S(.37), .9), xp = o.ROUES.ar.W + .026; o.tube([o.P(pt[0], pt[1] + .018, -xp), o.P(pt[0] - .006, pt[1] + .021, 0), o.P(pt[0], pt[1] + .018, xp)], ov(.008, .0095), C2, { n: 6, trait: 6 });
        for (const k of [.36, .46]) { const q = mel(d0, BB, k), u = [BB[1] - d0[1], d0[0] - BB[0]], l = Math.hypot(...u), n = [u[0] / l, u[1] / l]; o.tube([[q[0] + n[0] * .022, q[1] + n[1] * .022], [q[0] + n[0] * .033, q[1] + n[1] * .033]], .0055, "#C9CED6", { n: 6, trait: 0 }); } } },   // deux oeillets, sous le tube oblique

    /* tout suspendu : des tubes gonflés, un amortisseur à ressort au milieu, une biellette percée, et un bras arrière massif (de dos : une arche large au-dessus du pneu) */
    vtt: { nom: "Tout suspendu", avant: "suspendue", haut: .33, bases: .014, rSelle: .021, bidon: o => [o.T(o.bas), o.BB, .034, [0, 1, -.3], .46, .16],
      faire(o) { const { S, T, C1, C2, AR, BB, EC, HB, HT_HAUT, ROUES, pres } = o, d0 = T(o.bas - .006), st = S(.36), t0 = T(.024), noir = "#2E3037", OR = "#E0B04A";
        o.tube([HT_HAUT, T(.03), HB], [ov(.028, .029), ov(.0275, .030), ov(.032, .034)], C1, { n: 10 });
        const m = mel(d0, BB, .5), N = pres(13, 6), t = i => i / (N - 1), ligne = n => o.courbe([o.P(...d0), o.P(m[0] + .004, m[1] - .02), o.P(BB[0] + .012, BB[1] + .01)], n); o.tube(ligne(N), Array.from({ length: N }, (_, i) => ov(.0245 + .0085 * t(i), .0325 - .003 * Math.sin(PI * t(i)) + .005 * t(i))), pres([[.16, C1, .024], [.40, C2, .024], [.425, C1, .024], [.45, C2, .024], [1, C1]], [[.16, C1, .024], [.43, C2, .024], [1, C1]]), { n: pres(10, 8) });
        const h = mel(t0, st, .5), M = pres(11, 5), k = i => i / (M - 1); o.tube(o.courbe([o.P(...t0), o.P(h[0], h[1] - .006), o.P(...st)], M), Array.from({ length: M }, (_, i) => ov(.0245 - .005 * k(i), .027 - .0095 * k(i))), pres([[.74, C1, -.014], [.77, C2, -.014], [.80, C1, -.014], [.88, C2, -.014], [1, C1]], [[.77, C1, -.014], [.88, C2, -.014], [1, C1]]));
        o.tube([BB, S(.12), S(.4)], [ov(.036, .036), .0215, .0205], C1, { n: 10 }); o.plaque([mel(st, t0, .0), mel(st, t0, .3), S(.262)], 0, .013, C1, { biseau: .004 });   // le renfort du tube de selle
        collier(o, .392, .0245, NOIR); o.tube([S(.41), S(.562)], .0172, noir, { n: 10 }); o.tube([S(.552), S(.574)], .0205, "#4A4D57", { trait: 0, n: 10 }); o.tige(.57, .0128, CHROME, { n: 10 });   // la tige télescopique
        boitier(o, .046);
        // l'amortisseur, tenu aux deux bouts (Kiki, 30/12 : « relié à rien ») : en haut l'axe de la biellette, en bas une chape soudée sur le tube oblique ; son corps doré, son ressort de la deuxième couleur (un vrai fil enroulé, de près)
        const [c0, c1] = ligne(41).slice(28, 30).map(q => [q.z, q.y]), lg = Math.hypot(c1[0] - c0[0], c1[1] - c0[1]), dr = [(c1[0] - c0[0]) / lg, (c1[1] - c0[1]) / lg], sur = (a, b) => [c0[0] + dr[0] * a + dr[1] * b, c0[1] + dr[1] * a - dr[0] * b];   // sur(a, b) : a le long du tube oblique, b au-dessus de lui
        const piv = S(.245), bi = [piv[0] - .062, piv[1] + .055], am = [piv[0] + .05, piv[1] + .034], bout = sur(0, .056), r0 = mel(am, bout, .15), r1 = mel(am, bout, .78), l = Math.hypot(r1[0] - r0[0], r1[1] - r0[1]), v = [-(r1[1] - r0[1]) / l, (r1[0] - r0[0]) / l];
        o.tube([am, mel(am, bout, .5)], .0075, CHROME, { trait: 0 }); o.tube([mel(am, bout, .46), bout], .0130, OR, { trait: 0 });
        const W = 7 * 2 * PI, fil = Array.from({ length: 85 }, (_, i) => { const q = mel(r0, r1, i / 84), a = W * i / 84; return o.P(q[0] + v[0] * Math.sin(a) * .0185, q[1] + v[1] * Math.sin(a) * .0185, Math.cos(a) * .0185); }), sp = Array.from({ length: 10 }, (_, i) => mel(r0, r1, i / 9));
        if (pres(1, 0)) o.L.push([o.sansTrait(o.tuyau(fil, .0046, 5, 3)), C2, "fort"]); else o.tube(sp, sp.map((_, i) => i % 2 ? .0225 : .0155), C2, { n: 6, trait: 5 });
        for (const q of [r0, r1]) o.tube([mel(q, bout, -.02), mel(q, bout, .045)], .0245, noir, { n: pres(10, 6), trait: 0 });
        const arrondi = (pts, r) => pts.flatMap((q, i) => { const a = pts[(i + pts.length - 1) % pts.length], b = pts[(i + 1) % pts.length], da = Math.hypot(a[0] - q[0], a[1] - q[1]), db = Math.hypot(b[0] - q[0], b[1] - q[1]), A = mel(q, a, Math.min(.45, r / da)), B = mel(q, b, Math.min(.45, r / db)); return pres(true, false) ? [A, mel(mel(A, B, .5), q, .5), B] : [A, B]; });
        const g = [0, 1].map(i => (piv[i] + bi[i] + am[i]) / 3), bord = arrondi([[am[0] + .016, am[1] + .004], [am[0] + .002, am[1] - .015], [piv[0] + .004, piv[1] - .019], [piv[0] - .014, piv[1] - .010], [bi[0] - .017, bi[1] + .002], [bi[0] - .002, bi[1] + .017]], .009), trou = pres(arrondi([mel(am, g, .52), mel(piv, g, .42), mel(bi, g, .50)], .007), null);
        const chape = pres(arrondi, q => q)([[-.040, .022], [-.034, .036], [-.013, .067], [.013, .067], [.034, .036], [.040, .022]].map(q => sur(...q)), .010); paires(s => o.plaque(chape, s * .0175, .007, C1, { biseau: pres(.002, 0) }));
        for (const [q, x] of [[bout, .0265], [am, .034], [piv, .034]].slice(0, pres(3, 1))) o.tube([o.P(...q, -x), o.P(...q, x)], .0082, "#C9CED6", { n: 6, trait: 0 });   // les trois axes, d'un côté à l'autre
        paires(s => { o.plaque(bord, s * .031, .010, C2, { biseau: .003, trous: trou ? [trou] : [] });
          for (const q of [piv, bi, am]) o.tube([o.P(...q, s * .034), o.P(...q, s * .0425)], .0082, "#C9CED6", { n: 6, trait: 0 }); });
        paires(s => { const A = [...AR, s * EC.axeAr]; o.nom("bases"); o.hauban(A, [BB[0] + .006, BB[1] + .062, s * .036], ov(.0125, .0185), pres([[.30, C2, .014], [.33, C1, .014], [.36, C2, .014], [1, C1]], [[.35, C2, .014], [1, C1]])); o.nom("haubans"); o.hauban(A, [...bi, s * .036], ov(.0115, .0155), C1); });
        o.nom("cadre"); belles(o); const q = mel(AR, bi, (ROUES.ar.R + .026) / Math.hypot(bi[0] - AR[0], bi[1] - AR[1])), x = ROUES.ar.W + .025; o.tube([o.P(q[0] - .004, q[1] + .004, -x), o.P(q[0] - .004, q[1] + .013, 0), o.P(q[0] - .004, q[1] + .004, x)], [ov(.013, .016), ov(.0115, .013), ov(.013, .016)], C1);   // l'arche
        o.tube([o.P(BB[0] + .006, BB[1] + .062, -.044), o.P(BB[0] + .006, BB[1] + .062, .044)], .014, "#C9CED6", { n: 8, trait: 0 }); } },

    /* le hollandais : deux grands tubes en col de cygne, le carter de chaîne, et son garde-boue à queue blanche avec sa pastille rouge, qui se voit de loin */
    ville: { nom: "Hollandais", avant: "ancienne", mono: true, haut: .46, rSelle: .017, gardeBoue: true, bidon: o => [o.S(.03), o.S(.5), .017, [0, 0, 1], .42, .85],
      faire(o) { const { S, T, C1, C2, AR, BB, EC, HB, HT_HAUT, ROUES } = o, w = ROUES.ar;
        o.tube([HB, HT_HAUT], .021, C1, { n: 10 }); for (const a of [-.002, o.fond - .014]) o.tube([T(a), T(a + .016)], .0245, C2, { n: 10, trait: 0 });
        o.tube(o.courbe([T(.03), [.262, .625], [.165, .445], [.068, .36], S(.1)].map(q => o.P(...q)), 11), .0165, C1);
        o.tube(o.courbe([T(o.bas - (o.f.avant === "suspendue" ? .01 : 0)), [.272, .53], [.172, .345], [.082, .268], BB].map((q, i) => o.P(...(i && i < 3 && o.f.avant === "suspendue" ? [q[0] - .018, q[1] + .006] : q))), 11), .0165, C1);
        o.tube([BB, S(.52)], .017, C1); for (const [a, b] of [[.3, .315], [.325, .375], [.385, .4]]) o.tube([S(a), S(b)], .0182, C2, { trait: 0 }); o.tube([S(.5), S(.525)], .021, CHROME, { trait: 0 }); o.tige(.52, .0128, CHROME, { chariot: "#8E949C" });
        boitier(o, .032); pattes(o);
        paires(s => { const A = [...AR, s * EC.axeAr]; o.nom("bases"); o.hauban(A, [...BB, s * .024], .0115, C1); o.nom("haubans"); o.hauban(A, [...S(.45), s * .016], .0095, C1); });
        // le carter : il suit la chaîne par-dessus, du plateau au pignon ; ouvert en bas, il ne cache pas la manivelle
        o.nom("cadre"); const x = -(EC.plateau + .0105), R1 = .128, R2 = .058, a = (o.angleUV(BB, AR) + 2 * PI) % (2 * PI), L = Math.hypot(AR[0] - BB[0], AR[1] - BB[1]), e = Math.asin((R1 - R2) / L), pt = (C, r, t) => [C[0] + Math.cos(t) * r, C[1] + Math.sin(t) * r];
        const haut = [], N = 7, a0 = -.35, a1 = a - PI / 2 + e; for (let i = 0; i <= N; i++) haut.push(pt(BB, R1, a0 + (a1 - a0) * i / N)); for (let i = 0; i <= 3; i++) haut.push(pt(AR, R2, a1 + 2.1 * i / 3));
        const dans = [...haut].reverse().map(q => { const c = q[0] > (BB[0] + AR[0]) / 2 ? BB : AR, d = Math.hypot(q[0] - c[0], q[1] - c[1]), k = c === BB ? .058 / d : .02 / d; return [c[0] + (q[0] - c[0]) * k, c[1] + (q[1] - c[1]) * k]; });
        o.tole([...haut, ...dans], x, .003, C2, { tag: "detail" }); o.tube(haut.map(q => o.P(...q, x)), .0055, C1, { n: 5, trait: 6 });
        // le garde-boue et ses tringles, la queue blanche, la pastille
        o.nom("extra garde-boue"); const A = ROUES.ar.C, fin = PI + .5, dep = o.angleUV(A, S(.12)) + .06, tete = o.angleUV(A, S(.46)); o.coqueRoue(w, dep, fin - .42, C1, { n: 13 }); o.coqueRoue(w, fin - .42, fin, "#F4F1E6", { n: 4 });
        const f0 = o.P(...A).addScaledVector(o.dUV(fin - .3), w.R + .024); o.tube([f0, f0.clone().addScaledVector(o.dUV(fin - .3), .012)], .021, "#D8283C", { n: 8, trait: 0 });
        paires(s => { for (const t of [fin - .16, fin - .95]) o.tube([o.P(...A, s * (EC.axeAr + .009)), o.P(...A, s * (w.W + .012)).addScaledVector(o.dUV(t), w.R + .012)], .0032, CHROME, { n: 4, bouts: 0, trait: 0 }); }); o.nom("cadre"); } },

    /* le pliant : une seule grosse poutre cintrée, sa charnière à levier, et deux grands mâts chromés (de dos : une longue tige brillante, et rien d'autre) */
    pliant: { nom: "Pliant", unPlateau: true, haut: .22, rSelle: .021, bidon: o => [o.S(.27), o.S(.62), .0215, [0, 0, 1], .02, .6],
      faire(o) { const { S, T, C1, C2, AR, BB, EC, HB, HT_HAUT, ROUES, pres } = o, haut = Math.max(.045, o.fond - .115), d0 = T(o.fond - .055), z1 = S(.13), noir = "#2E3037", N = pres(15, 7), t = i => i / (N - 1);
        o.tube([T(haut), mel(T(haut), HB, .3), HB], [.0245, .0245, .0275], C1, { n: 10 }); o.tube([T(haut), HT_HAUT], .0175, CHROME, { n: 10, bouts: 0 }); o.tube([T(haut - .016), T(haut + .012)], [.0265, .0305], noir, { n: 10, trait: 0 });
        const p = o.courbe([o.P(...d0), o.P(mel(d0, z1, .3)[0], mel(d0, z1, .3)[1] + .020), o.P(mel(d0, z1, .7)[0], mel(d0, z1, .7)[1] + .017), o.P(...z1)], N), ch = p[(N - 1) / 2], c0 = [ch.z, ch.y], k = o.angleUV(d0, z1) - PI, dir = [Math.cos(k), Math.sin(k)], nn = [-dir[1], dir[0]], pt = (a, b) => [c0[0] + dir[0] * a + nn[0] * b, c0[1] + dir[1] * a + nn[1] * b];
        o.tube(p, p.map((_, i) => ov(.0235 + .0045 * Math.sin(PI * t(i)), .030 + .0085 * Math.sin(PI * t(i)))), [[.20, C1, .022], [.225, C2, .022], [.25, C1, .022], [.36, C2, .022], [.64, C1, -.022], [.75, C2, -.022], [.775, C1, -.022], [.80, C2, -.022], [1, C1]], { n: 10 });
        for (const a of [-.0095, .0095]) o.tube([pt(a - .008, 0), pt(a + .008, 0)], ov(.0325, .0435), a < 0 ? noir : "#C9CED6", { n: 12, trait: 0 });   // la charnière : deux joues qui se touchent, un axe, un levier
        o.tube([o.P(...pt(0, .036), -.02), o.P(...pt(0, .036), .034)], .0075, noir, { n: 8, trait: 0 }); o.tube([o.P(...pt(0, .036), .037), o.P(...pt(-.006, .004), .042), o.P(...pt(-.020, -.040), .038)], [ov(.0055, .0085), ov(.005, .0095), ov(.004, .0075)], CHROME, { n: 6, trait: 6 });
        o.tube([BB, S(.1), S(.3)], [ov(.027, .025), .0215, .0208], C1, { n: 10 }); o.tube([S(.272), S(.3)], .0262, noir, { n: 10, trait: 0 }); const q = S(.287); o.tube([o.P(q[0] - .010, q[1], .018), o.P(q[0] - .012, q[1] - .006, .040), o.P(q[0] - .010, q[1] - .045, .043)], [.0052, .0062, .0048], CHROME, { n: 6, trait: 6 }); o.tige(.3, .0165, CHROME, { n: 10 });
        boitier(o, .04); belles(o, C2);
        paires(s => { const A = [...AR, s * EC.axeAr]; o.nom("bases"); o.hauban(A, [...BB, s * .026], ov(.0115, .0145), C1); o.nom("haubans"); o.hauban(A, [...S(.222), s * .016], ov(.0112, .0138), [[.34, C2, -.012], [.37, C1, -.012], [.40, C2, -.012], [1, C1]]); });
        o.nom("cadre"); } },

    /* le BMX : minuscule et costaud, un grand renfort derrière la direction, une très longue tige, et deux repose-pieds chromés à la roue arrière (de dos : on ne voit qu'eux) */
    bmx: { nom: "BMX", mono: true, haut: .27, bases: R => R < .3 ? .034 : .006, rSelle: .018,
      faire(o) { const { S, T, C1, C2, AR, BB, EC, HB, HT_HAUT } = o, st = S(.27), t0 = T(.034), d0 = T(o.bas);
        o.tube([HB, HT_HAUT], .027, C1, { n: 10 }); for (const a of [-.001, o.fond - .015]) o.tube([T(a), T(a + .016)], .0305, C2, { n: 10, trait: 0 });
        o.tube([t0, st], .0185, C1); o.tube([d0, BB], .0225, C1); o.tube([BB, S(.31)], .018, C1);
        o.tole([t0, mel(t0, st, .3), mel(d0, BB, .3), d0], 0, .014, C1); const g = [t0, mel(t0, st, .3), mel(d0, BB, .3), d0], ct = [0, 1].map(k => g.reduce((q, p) => q + p[k] / 4, 0)); o.tole(g.map(p => mel(p, ct, .42)), 0, .019, C2, { trait: false });   // le renfort et sa plaque
        o.tube([S(.29), S(.318)], .0235, NOIR, { n: 10, trait: 0 }); o.tige(.315, .0135, CHROME);
        boitier(o, .04); pattes(o);
        paires(s => { const A = [...AR, s * EC.axeAr], x = EC.axeAr + .008; o.nom("bases"); o.hauban(A, [...BB, s * .026], .0125, C1); o.nom("haubans"); o.hauban(A, [...S(.255), s * .017], .0115, C1);
          if (o.porte) return; o.nom("extra repose-pieds"); o.tube([o.P(...AR, s * x), o.P(...AR, s * (x + .012)), o.P(...AR, s * (x + .012)), o.P(...AR, s * (x + .092))], [.012, .012, .0195, .0195], [[.13, NOIR], [.4, CHROME], [.52, C2], [1, CHROME]], { n: 10 }); });
        o.nom("cadre"); } },

    /* le chopper : tubes jumeaux qui coulent de la direction jusqu'à la roue, un réservoir en goutte à flammes, un levier de vitesses à boule, et un arceau chromé en ogive derrière la selle (de dos : on le reconnaît à cent mètres) */
    chopper: { nom: "Chopper", avant: "chopper", unPlateau: true, disques: true, haut: .3, rSelle: .0165, arceau: true, bidon: o => [o.S(.05), o.S(.36), .0165, [0, 0, 1], .02, .7],
      faire(o) { const { S, T, C1, C2, AR, AV, BB, EC, HB, HT_HAUT, ROUES, pres } = o, t0 = T(.035), d0 = T(o.bas - .01), w = ROUES.ar, N = pres(19, 10);
        o.tube([HT_HAUT, T(.03), HB], [.0262, .0235, .0262], C1, { n: 10 });
        paires(s => o.tube(o.courbe([o.P(...t0, s * .012), o.P(.2, .665, s * .021), o.P(...S(.31), s * .025), o.P((S(.31)[0] + AR[0]) / 2 - .012, (S(.31)[1] + AR[1]) / 2 + .034, s * Math.max(EC.axeAr - .012, w.W + .02)), o.P(...AR, s * EC.axeAr)], N), .0118, pres([[.80, C1, -.012], [.82, C2, -.012], [.84, C1, -.012], [1, C2]], [[.82, C1, -.012], [1, C2]]), { n: pres(8, 6), trait: 6 }));
        o.tube(o.courbe([d0, ecart([.33, .5], AV, o.ROUES.av.R + .055), ecart([.17, .325], AV, o.ROUES.av.R + .06), BB].map(q => o.P(...q)), pres(17, 8)), .0195, C1);
        o.tube([BB, S(.08), S(.36)], [.022, .0172, .0165], C1); collier(o, .333, .0208, CHROME, .026); o.tige(.35, .0128, CHROME);
        // le réservoir : une goutte bombée, posée entre les deux tubes ; ses flammes partent de l'avant, son bouchon brille
        const M = pres(19, 8), r0 = o.courbe([[.330, .745], [.300, .732], [.245, .703], [.180, .667], [.120, .638], [.072, .616]].map(q => o.P(...q)), M), F = i => { const t = i / (M - 1), k = Math.pow(Math.sin(PI * Math.min(1, Math.pow(t, .72) * .985 + .008)), .62); return ov(.004 + .0385 * k, .004 + .0315 * k); };
        o.tube(r0, r0.map((_, i) => F(i)), [[.34, C2, { p: .034 }], [.375, "#F2C230", { p: .034 }], [1, C1]], { n: pres(12, 9), trait: 8 });
        const b = mel([.245, .703], [.180, .667], .1), h = [.49, .87]; o.tube([[b[0] + h[0] * .026, b[1] + h[1] * .026], [b[0] + h[0] * .039, b[1] + h[1] * .039]], .0135, CHROME, { n: 10, trait: 0 });
        o.nom("extra levier"); o.tube([[.055, .605], [.066, .672], [.058, .712]], [.0062, .0045, .0042], CHROME, { n: 6, trait: 6 }); o.L.push([o.bouleG(o.P(.056, .722), .0155, 1, 1, 1, 1), "#D8283C", "fort"]); o.nom("cadre");
        boitier(o, .036); belles(o, CHROME);
        paires(s => { o.nom("bases"); o.hauban([...AR, s * EC.axeAr], [...BB, s * .025], .0118, C1); });
        // l'arceau : il part de l'axe, suit la roue et se referme en ogive ; son dossier rembourré et son feu. Une charge prend sa place
        if (!o.charge) { o.nom("extra arceau"); const x = EC.axeAr + .013, h = 1.10, u1 = AR[0] - .085, pts = [o.P(...AR, x), o.P(u1 + .022, .76, x), o.P(u1, .95, x * .97), o.P(u1 - .012, 1.03, x * .72), o.P(u1 - .022, h, .010)], tout = o.courbe([...pts, ...pts.slice().reverse().map(q => q.clone().multiply(o.V3(-1, 1, 1)))], pres(35, 15));
        o.tube(tout, .0078, CHROME, { n: 6, trait: 6 }); 
          o.tube([o.P(u1 + .004, .905), o.P(u1 + .003, .925), o.P(u1 - .004, .985), o.P(u1 - .008, 1.012), o.P(u1 - .010, 1.024)], [ov(x * .62, .006), ov(x * .80, .0145), ov(x * .74, .0155), ov(x * .58, .0115), ov(x * .40, .004)], o.c.selle, { n: pres(10, 7), trait: 6 });
        o.tube([o.P(u1 + .033, .742, -x), o.P(u1 + .033, .742, x)], .0065, CHROME, { n: 6, trait: 0 });
        o.tube([o.P(u1 + .031, .742), o.P(u1 + .015, .742)], [.0255, .0275], CHROME, { n: pres(10, 8), trait: 0 }); o.tube([o.P(u1 + .017, .742), o.P(u1 + .005, .742), o.P(u1 - .001, .742)], [.0225, .021, .013], "#D8283C", { n: pres(10, 7), trait: 0 }); o.nom("cadre"); } } },

    /* le bambou : des cannes blondes à nœuds, liées aux coins par de la fibre à la couleur du cadre (de dos : deux cannes claires, leurs anneaux) */
    bambou: { nom: "Bambou", rSelle: .02, bidon: o => [o.T(o.bas), o.BB, .024, [0, 1, -.3], .55, .25],
      faire(o) { const { S, T, C1, C2, AR, BB, EC, HB, HT_HAUT } = o, st = S(.5), d0 = T(o.bas), clair = "#DDB468", noeud = "#A67A38";
        // une canne : à chaque nœud, un anneau à peine plus gros et plus sombre
        const canne = (A, B, r, n, faire = (p, R, h) => o.tube(p, R, h, { n: 8, droit: true })) => { const p = [], R = [], h = []; const a = A.isVector3 ? A : o.P(...A), b = B.isVector3 ? B : o.P(...B), l = a.distanceTo(b); p.push(a); R.push(r);
          for (let k = 1; k <= n; k++) { const t = (k - .45) / (n + .1), d = .0055 / l; p.push(a.clone().lerp(b, t - d * 1.8), a.clone().lerp(b, t - d), a.clone().lerp(b, t + d), a.clone().lerp(b, t + d * 1.8)); R.push(r * .96, r * 1.17, r * 1.17, r * .96); h.push([t - d, clair], [t + d, noeud]); }
          p.push(b); R.push(r); h.push([1, clair]); faire(p, R, h); };
        const ligature = (A, B, l, r, r2 = r * .82) => o.tube([A, mel(A, B, l * .55), mel(A, B, l)], [r, r * .97, r2], C1, { n: 8 });
        o.tube([HB, HT_HAUT], .0245, C1, { n: 10 }); o.tube([T(.055), T(o.fond - .055)], .0255, C2, { n: 10, trait: 0 });
        canne(d0, BB, .0195, 4); canne(T(.034), st, .0175, 4); canne(BB, S(.52), .0185, 3);
        ligature(d0, BB, .13, .0275); ligature(T(.034), st, .12, .025); ligature(st, T(.034), .13, .024); ligature(BB, S(.5), .17, .029); ligature(BB, d0, .14, .029); o.tube([S(.44), S(.53)], .0245, C1, { n: 8 }); o.tige(.525, .0135, NOIR);
        boitier(o, .037); pattes(o, NOIR);
        paires(s => { const A = [...AR, s * EC.axeAr]; for (const [n, B, r] of [["bases", [...BB, s * .026], .0118], ["haubans", [...S(.47), s * .018], .0108]]) { o.nom(n); o.hauban(A, B, r, [[.2, C1], [.42, clair], [.445, noeud], [.66, clair], [.685, noeud], [.86, clair], [1, C1]]); } }); o.nom("cadre"); } },

    /* le vieux clou : un acier d'époque oublié trente ans dans une grange. Peinture passée, rouille, ruban adhésif, un hauban d'une autre couleur (de dos : ses deux côtés ne vont pas ensemble) */
    clou: { nom: "Vieux clou", avant: "ancienne", mono: true, rSelle: .0165, peinture: rouiller, chrome: "#8C5638", bidon: o => [o.T(o.bas), o.BB, .02, [0, 1, -.3], .52, .22],
      faire(o) { const { S, T, C1, C2, AR, BB, EC, HB, HT_HAUT } = o, st = S(.5), d0 = T(o.bas), [R1, R2] = ROUILLE, tache = rouiller(C1), long = (A, B, n) => Array.from({ length: n + 1 }, (_, i) => (A.isVector3 ? A.clone() : o.P(...A)).lerp(B.isVector3 ? B : o.P(...B), i / n));
        const u = (A, B, r, n) => { const g = o.tube(long(A, B, n), r, tache, { n: 8, droit: true }); return g; };
        o.tube([HB, HT_HAUT], .021, tache, { n: 10 }); u(d0, BB, .017, 17); u(T(.03), st, .015, 15); u(BB, S(.53), .017, 15); for (const a of [-.002, o.fond - .014]) o.tube([T(a), T(a + .016)], .0245, R2, { n: 8, trait: 0 });
        const j = mel(T(.03), st, .4); o.tube([mel(T(.03), st, .33), j, mel(T(.03), st, .47)], [.0175, .0195, .0175], "#D9D6CC", { n: 8, trait: 6 }); for (const t of [.36, .43]) o.tube([mel(T(.03), st, t), mel(T(.03), st, t + .012)], .0202, "#B9B5A8", { n: 8, trait: 0 });   // le ruban
        boitier(o, .031, R2); pattes(o, R2); o.tige(.53, .0125, (x, y, z) => Math.sin(y * 90 + x * 80) > .5 ? R1 : "#A7A9AC", { chariot: R2 });
        paires(s => { const A = [...AR, s * EC.axeAr]; o.nom("bases"); o.hauban(A, [...BB, s * .024], .011, tache); o.nom("haubans"); o.hauban(A, [...S(.485), s * .017], .0092, s > 0 ? [[.26, R1], [.94, C2], [1, R2]] : [[.3, R2], [.55, R1], [.8, melange(C1, "#C9BBA0", .38)], [1, R1]]); });
        o.nom("cadre"); } },
  };
})();
