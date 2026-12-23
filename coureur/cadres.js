/* ============ les cadres du garage ============
   Un cadre = une ligne de CADRES_VELO. Le vélo de route de toujours est dans velopop.js ; tous les autres sont ici. Chacun a un détail qui se voit DE DOS, à la distance du jeu.
   Ce qu'un cadre décide :
     nom, faire(o)     son nom et sa fabrication ; o = l'établi (velopop.js) : S(t) un point du tube de selle, T(t) un point de la direction, tube, hauban, tole, coqueRoue, tige…
     avant             sa fourche, quand « L'avant » est « Celui du cadre » (AVANTS de velopop.js)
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
  // la patte arrière, où l'axe se serre
  const pattes = (o, hex = o.C1) => paires(s => o.L.push([o.boiteG(o.P(o.AR[0], o.AR[1], s * (o.EC.axeAr + .002)), .008, .044, .034), hex, "fort"]));
  const boitier = (o, r = .036, hex = o.C1) => o.tube([o.P(...o.BB, -.036), o.P(...o.BB, .036)], r, hex, { n: 12, trait: 10 });

  /* la rouille : la peinture passe (elle tire vers le gris-beige), des taches brunes la mangent, surtout près des soudures et vers le bas, toujours aux mêmes endroits */
  const melange = (a, b, t) => "#" + [1, 3, 5].map(i => Math.round(parseInt(a.substr(i, 2), 16) * (1 - t) + parseInt(b.substr(i, 2), 16) * t).toString(16).padStart(2, "0")).join("");
  const ROUILLE = ["#A9592D", "#74371F"];
  function rouiller(hex) {
    const passee = melange(hex, "#A8A08C", .3), soudures = [[0, .266], [.42, .7], [.39, .8], [-.14, .745], [-.42, .336], [.57, .34]];
    return (x, y, z) => { const v = (Math.sin(z * 71 + y * 43 + x * 90) + Math.sin(y * 97 - z * 51 + x * 130 + 1.7) + Math.sin(x * 260 + z * 33 - y * 61)) / 3, d = Math.min(...soudures.map(([u, w]) => Math.hypot(z - u, y - w))), k = v + .95 - d * 7;
      return k > .8 ? ROUILLE[1] : k > .28 || v > .62 ? ROUILLE[0] : passee; };
  }

  return {
    /* la forme du vent : des lames au lieu de tubes, les haubans très bas, une tige de selle plate de la couleur du cadre (de dos : une lame, et rien autour de la roue) */
    aero: { nom: "Aéro", disques: true, haut: .36, rSelle: .017,
      bidon: o => [o.T(o.bas), o.BB, .034, [0, 1, -.3], .52, .22],
      faire(o) { const { S, T, C1, C2, AR, BB, EC, HB, HT_HAUT } = o;
        o.tube([mel(HT_HAUT, T(-.01), .6), T(.03), HB], [ov(.021, .03), ov(.02, .033), ov(.022, .037)], C1, { n: 10 });
        const d0 = T(o.bas - .012), d1 = mel(d0, BB, .42), d2 = mel(d0, BB, .5);
        o.tube([d0, d1], ov(.02, .035), C1, { n: 10, bouts: 0 }); o.tube([d1, d2], ov(.0212, .037), C2, { n: 10, bouts: 0 }); o.tube([d2, BB], [ov(.021, .037), ov(.026, .042)], C1, { n: 10 });
        o.tube([T(.04), S(.505)], [ov(.017, .026), ov(.015, .02)], C1);
        o.tube([BB, S(.16), S(.4), S(.52)], [ov(.026, .034), ov(.017, .034), ov(.016, .036), ov(.0155, .032)], C1, { n: 10 });
        o.tube([S(.51), S(.535)], ov(.0175, .034), NOIR, { n: 10 });
        o.tige(.53, ov(.0115, .026), C1, { n: 10 });
        boitier(o, .042); pattes(o);
        paires(s => { o.nom("bases"); o.hauban([...AR, s * EC.axeAr], [...BB, s * .026], ov(.01, .018), C1); o.nom("haubans"); o.hauban([...AR, s * EC.axeAr], [...S(.35), s * .012], ov(.008, .015), C1); });
        o.nom("cadre"); o.tube([S(.35), mel(S(.35), AR, .1)], [ov(.016, .034), ov(.02, .012)], C1, { trait: 0 }); } },

    /* tout en acier fin, manchons et bouts chromés : de dos, deux haubans très fins qui brillent en bas */
    ancien: { nom: "Acier d'époque", avant: "ancienne", rSelle: .0165, bidon: o => [o.T(o.bas), o.BB, .02, [0, 1, -.3], .52, .22],
      faire(o) { const { S, T, C1, C2, AR, BB, EC, HB, HT_HAUT } = o, st = S(.5), d0 = T(o.bas);
        const manchon = (A, B, l, r, hex = CHROME) => o.tube([A, mel(A, B, l * .6), mel(A, B, l)], [r + .0045, r + .004, r * .9], hex, { n: 8, trait: 0 });   // il finit en pointe douce sur le tube
        o.tube([HB, HT_HAUT], .0205, C1, { n: 10 }); for (const [a, b] of [[HB, o.long(HB, [T(1)[0] - T(0)[0], T(1)[1] - T(0)[1]], -.014)], [T(-.002), T(.014)]]) o.tube([a, b], .0245, CHROME, { n: 10, trait: 0 });
        o.tube([d0, BB], .0165, C1); o.tube([T(.03), st], .0145, C1); o.tube([BB, S(.53)], .0165, C1);
        manchon(d0, BB, .12, .0165); manchon(T(.03), st, .11, .0145); manchon(st, T(.03), .09, .0145); manchon(BB, S(.5), .12, .0165); manchon(BB, d0, .1, .0165);
        o.tube([S(.45), S(.535)], .021, CHROME, { trait: 0 });
        for (const [a, b, h] of [[.2, .212, CHROME], [.212, .34, C2], [.34, .352, CHROME]]) o.tube([S(a), S(b)], .0178, h, { trait: 0 });   // le panneau de couleur, entre deux filets
        boitier(o, .029, CHROME); pattes(o, CHROME); o.tige(.53, .0125, CHROME);
        paires(s => { const A = [...AR, s * EC.axeAr];
          o.nom("bases"); o.hauban(A, [...BB, s * .024], .0105, [[.4, CHROME], [1, C1]]);
          o.nom("haubans"); o.hauban(A, [...S(.485), s * .017], .0085, [[.38, CHROME], [1, C1]]); }); o.nom("cadre"); } },

    /* pour les chemins : gros tubes, tube du haut qui plonge, et tout l'arrière dans la deuxième couleur (de dos : deux grands haubans coudés, clairs) */
    gravel: { nom: "Gravel", disques: true, haut: .37, rSelle: .0185, bases: .006, bidon: o => [o.T(o.bas + .01), o.BB, .031, [0, 1, -.3], .5, .2],
      faire(o) { const { S, T, C1, C2, AR, BB, EC, HB, HT_HAUT } = o, d0 = T(o.bas - .004), st = S(.44);
        o.tube([HB, HT_HAUT], [ov(.0265, .031), ov(.022, .026)], C1, { n: 10 });
        const m1 = [mel(d0, BB, .3)[0] - .004, mel(d0, BB, .3)[1] + .008]; o.tube(o.courbe([o.P(...d0), o.P(...m1), o.P(...BB)], 6), [ov(.022, .026), ov(.024, .028), ov(.026, .029), ov(.027, .03), ov(.0275, .031), ov(.028, .031)], [[.56, C1], [.6, C2], [.64, C1], [.68, C2], [1, C1]], { n: 10 });
        const h1 = mel(T(.03), st, .55); o.tube(o.courbe([o.P(...T(.03)), o.P(h1[0], h1[1] + .012), o.P(...st)], 6), [ov(.022, .02), ov(.022, .018), ov(.02, .016), ov(.018, .0145), ov(.0165, .014), ov(.016, .014)], C1);
        o.tube([BB, S(.2), S(.47)], [ov(.028, .024), ov(.0185, .0185), ov(.0175, .0175)], [[.68, C1], [1, C2]], { n: 10 });
        o.tube([S(.465), S(.487)], .0205, NOIR, { n: 10, trait: 0 }); o.tige(.48, .0142, NOIR);
        boitier(o, .041); pattes(o, C2);
        paires(s => { const A = [...AR, s * EC.axeAr], h = S(.37), x = o.ROUES.ar.W + .024;
          o.nom("bases"); o.hauban(A, [...BB, s * .027], ov(.0105, .0165), C2); o.nom("haubans"); o.hauban(A, [...h, s * .015], ov(.0095, .0125), C2, { par: [[mel(AR, h, .45)[0], mel(AR, h, .45)[1] + .02, s * x], [mel(AR, h, .86)[0], mel(AR, h, .86)[1] + .022, s * x]] }); });
        o.nom("cadre"); const pt = mel(AR, S(.37), .9), xp = o.ROUES.ar.W + .026; o.tube([o.P(pt[0], pt[1] + .018, -xp), o.P(pt[0], pt[1] + .018, xp)], .0085, C2, { n: 6, trait: 6 }); } },

    /* tout suspendu : gros tubes, un amortisseur à ressort au milieu, et un bras arrière massif (de dos : une arche large au-dessus du pneu) */
    vtt: { nom: "Tout suspendu", avant: "suspendue", haut: .33, bases: .014, rSelle: .021, bidon: o => [o.T(o.bas), o.BB, .033, [0, 1, -.3], .46, .16],
      faire(o) { const { S, T, C1, C2, AR, BB, EC, HB, HT_HAUT, ROUES } = o, d0 = T(o.bas - .006), st = S(.36), bras = C1, gris = "#33353D";
        o.tube([HB, HT_HAUT], [.034, .029], C1, { n: 10 });
        const m = mel(d0, BB, .5); o.tube(o.courbe([o.P(...d0), o.P(m[0] + .004, m[1] - .02), o.P(BB[0] + .012, BB[1] + .01)], 6), [ov(.024, .031), ov(.027, .032), ov(.029, .033), ov(.03, .034), ov(.031, .036), ov(.032, .038)], [[.3, C2], [1, C1]], { n: 10 });
        const h = mel(T(.026), st, .5); o.tube(o.courbe([o.P(...T(.026)), o.P(h[0], h[1] - .004), o.P(...st)], 6), [ov(.024, .025), ov(.023, .022), ov(.021, .02), ov(.02, .019), ov(.02, .019), ov(.021, .02)], [[.24, C2], [1, C1]]);
        o.tube([BB, S(.14), S(.4)], [ov(.034, .034), .0215, .0205], gris, { n: 10 }); o.tole([mel(st, T(.026), .02), mel(st, T(.026), .3), S(.255)], 0, .012, gris);   // le renfort du tube de selle
        o.tube([S(.395), S(.415)], .0245, NOIR, { n: 10 }); o.tube([S(.41), S(.565)], .0172, NOIR); o.tube([S(.555), S(.575)], .0205, "#4A4D57", { trait: 0 }); o.tige(.57, .0125, "#D8DCE2");   // la tige télescopique
        boitier(o, .046);
        // l'amortisseur : du tube oblique à la biellette, son ressort de la deuxième couleur
        const piv = S(.245), bi = [piv[0] - .062, piv[1] + .055], am = [piv[0] + .05, piv[1] + .034], bout = [mel(d0, BB, .7)[0] - .028, mel(d0, BB, .7)[1] + .03];
        o.tube([am, bout], .0085, "#D8DCE2", { trait: 0 }); const r0 = mel(am, bout, .16), r1 = mel(am, bout, .8), N = 10, sp = Array.from({ length: N + 1 }, (_, i) => mel(r0, r1, i / N));
        o.tube(sp, sp.map((_, i) => i % 2 ? .0225 : .0165), C2, { n: 8, trait: 6 }); for (const q of [r0, r1]) o.tube([mel(q, bout, -.02), mel(q, bout, .05)], .0235, NOIR, { n: 8, trait: 0 });
        o.tube([o.P(...bout, -.03), o.P(...bout, .03)], .012, NOIR, { n: 6, trait: 0 });
        paires(s => { o.tole([[am[0] + .012, am[1] + .006], [am[0] + .004, am[1] - .014], [piv[0] + .004, piv[1] - .016], [piv[0] - .014, piv[1] - .008], [bi[0] - .013, bi[1] + .002], [bi[0] - .002, bi[1] + .014]], s * .031, .009, C2);
          for (const q of [piv, bi, am]) o.tube([o.P(...q, s * .034), o.P(...q, s * .041)], .008, "#D8DCE2", { n: 6, trait: 0 }); });
        paires(s => { const A = [...AR, s * EC.axeAr]; o.nom("bases"); o.hauban(A, [BB[0] + .006, BB[1] + .062, s * .036], ov(.0125, .0175), bras); o.nom("haubans"); o.hauban(A, [...bi, s * .036], ov(.0115, .0155), bras); });
        o.nom("cadre"); pattes(o, bras); const q = mel(AR, bi, (ROUES.ar.R + .026) / Math.hypot(bi[0] - AR[0], bi[1] - AR[1])), x = ROUES.ar.W + .025; o.tube([o.P(q[0] - .004, q[1] + .008, -x), o.P(q[0] - .004, q[1] + .008, x)], ov(.013, .016), bras);   // l'arche
        o.tube([o.P(BB[0] + .006, BB[1] + .062, -.044), o.P(BB[0] + .006, BB[1] + .062, .044)], .014, "#D8DCE2", { n: 8, trait: 0 }); } },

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

    /* le pliant : une seule grosse poutre basse, sa charnière, et deux grands mâts chromés (de dos : une longue tige brillante, et rien d'autre) */
    pliant: { nom: "Pliant", unPlateau: true, haut: .22, rSelle: .021, bidon: o => [o.S(.27), o.S(.62), .0215, [0, 0, 1], .02, .6],
      faire(o) { const { S, T, C1, C2, AR, BB, EC, HB, HT_HAUT, ROUES } = o, haut = Math.max(.045, o.fond - .115), d0 = T(o.fond - .055), z1 = S(.13), ch = mel(d0, z1, .5);
        o.tube([HB, T(haut)], .0265, C1, { n: 10 }); o.tube([T(haut - .012), T(haut + .012)], .03, NOIR, { n: 10, trait: 0 }); o.tube([T(haut), HT_HAUT], .0175, CHROME, { n: 10, bouts: 0 });
        o.tube([d0, mel(d0, z1, .2), mel(d0, z1, .8), z1], [ov(.024, .03), ov(.0265, .037), ov(.0265, .037), ov(.022, .032)], [[.39, C1], [.43, C2], [.57, C1], [.61, C2], [1, C1]], { n: 10 });
        const k = o.angleUV(d0, z1); o.L.push([o.boiteA(o.P(...ch), .062, .086, .022, k), NOIR, "fort"], [o.boiteA(o.P(ch[0], ch[1] + .002, .036), .012, .02, .085, k), CHROME, "fort"]);   // la charnière et son levier
        o.tube([BB, S(.3)], .021, C1, { n: 10 }); o.tube([S(.275), S(.3)], .026, NOIR, { n: 10, trait: 0 }); o.tube([o.P(...S(.287), .02), o.P(S(.287)[0] - .012, S(.287)[1] - .03, .05)], .006, CHROME, { n: 5, trait: 6 }); o.tige(.3, .0165, CHROME, { n: 10 });
        boitier(o, .04); pattes(o);
        paires(s => { const A = [...AR, s * EC.axeAr]; o.nom("bases"); o.hauban(A, [...BB, s * .026], .0125, C1); o.nom("haubans"); o.hauban(A, [...S(.225), s * .016], .0125, C1); });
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

    /* le chopper : tubes jumeaux qui coulent de la direction jusqu'à la roue, levier de vitesses à boule, et un grand arceau chromé derrière la selle (de dos : on le reconnaît à cent mètres) */
    chopper: { nom: "Chopper", avant: "chopper", unPlateau: true, disques: true, haut: .3, rSelle: .0165, arceau: true, bidon: o => [o.S(.05), o.S(.36), .0165, [0, 0, 1], .02, .7],
      faire(o) { const { S, T, C1, C2, AR, AV, BB, EC, HB, HT_HAUT, ROUES } = o, t0 = T(.035), d0 = T(o.bas - .01), w = ROUES.ar;
        o.tube([HB, HT_HAUT], .0245, C1, { n: 10 });
        paires(s => o.tube(o.courbe([o.P(...t0, s * .012), o.P(.2, .665, s * .021), o.P(...S(.31), s * .025), o.P((S(.31)[0] + AR[0]) / 2 - .012, (S(.31)[1] + AR[1]) / 2 + .034, s * Math.max(EC.axeAr - .012, w.W + .02)), o.P(...AR, s * EC.axeAr)], 11), .0115, C1, { trait: 6 }));
        o.tube(o.courbe([d0, ecart([.33, .5], AV, o.ROUES.av.R + .055), ecart([.17, .325], AV, o.ROUES.av.R + .06), BB].map(q => o.P(...q)), 9), .0195, C1);
        o.tube([BB, S(.36)], .0165, C1); o.tube([S(.33), S(.362)], .0205, CHROME, { trait: 0 }); o.tige(.35, .0128, CHROME);
        // le réservoir : une goutte entre les deux tubes
        const r0 = [[.322, .741], [.3, .722], [.255, .692], [.195, .658], [.13, .632], [.085, .618]].map(q => o.P(...q)); o.tube(r0, [.008, ov(.026, .022), ov(.037, .034), ov(.036, .032), ov(.025, .02), .008], [[.3, C1], [.36, NOIR], [1, C2]], { n: 10, trait: 7 });
        o.nom("extra levier"); o.tube([[.055, .605], [.07, .7]], .005, CHROME, { n: 5, trait: 6 }); o.L.push([o.bouleG(o.P(.072, .71), .016, 1, 1, 1, 1), NOIR, "fort"]); o.nom("cadre");
        boitier(o, .036); pattes(o);
        paires(s => { o.nom("bases"); o.hauban([...AR, s * EC.axeAr], [...BB, s * .025], .0115, C1); });
        // l'arceau : il part de l'axe, monte derrière le dos et se referme en arrondi ; son petit dossier et sa pastille. Une charge prend sa place
        if (!o.charge) { o.nom("extra arceau"); const x = EC.axeAr + .013, h = 1.13, u1 = AR[0] - .1, pts = [o.P(...AR, x), o.P(u1 + .02, .8, x), o.P(u1, h - .06, x), o.P(u1 - .004, h - .012, x * .72), o.P(u1 - .005, h, 0)], tout = o.courbe([...pts, ...pts.slice(0, -1).reverse().map(q => q.clone().multiply(o.V3(-1, 1, 1)))], 19);
        o.tube(tout, .0078, CHROME, { n: 6, trait: 6 }); o.L.push([o.boiteG(o.P(u1 + .006, h - .085), 2 * x - .02, .1, .026), o.c.selle, "fort"]); o.tube([o.P(u1 + .035, .72, -x), o.P(u1 + .035, .72, x)], .0065, CHROME, { n: 6, trait: 0 });
        o.tube([o.P(u1 + .03, .72), o.P(u1 + .008, .72)], .024, "#D8283C", { n: 8, trait: 0 }); o.nom("cadre"); } } },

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
