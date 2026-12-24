/* ============ la garde-robe du fantôme ============
   Le fantôme, c'est toi : ton corps, ton visage, tes cheveux. Seuls ses habits et la peinture de son vélo sont à lui, et ne se voient nulle part ailleurs (reserve).
   Ce qui dit « fantôme » d'un coup d'oeil, dans toutes ses tenues : tout en blanc, un liseré pâle, et la nuit ce liseré luit (LISERE : matieres.js reconnaît cette couleur-là, à la valeur près).
     TENUES_FANTOME   nom, corps et velo : ce qui change par rapport à toi ; son : les pièces de son vélo à lui (sinon c'est le tien, repeint)
   Une tenue de plus = une ligne de TENUES_FANTOME, et au besoin une pièce ci-dessous (même vocabulaire que habits.js et chapeaux.js). */
const FANTOMES = (function () {
  "use strict";
  const PI = Math.PI, BLANC = "#FCFCFA", LISERE = "#A9E4F0", NOIR = "#1C1C22";
  const lis = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const milieu = u => Math.abs(Math.atan2(Math.sin(u), Math.cos(u))), dent = x => { const t = ((x % 1) + 1) % 1; return 1 - Math.abs(2 * t - 1); };   // comme dans habits.js
  const paires = f => { for (const s of [1, -1]) f(s); };
  /* le petit fantôme brodé : un corps rond, trois festons, deux yeux */
  const broderie = (o, F, k) => { const H = [], n = 9; for (let i = 0; i <= n; i++) { const a = PI * i / n; H.push([-k * .62 * Math.cos(a), k * (.32 + .62 * Math.sin(a))]); }
    const B = [[.62, -.62], [.42, -.9], [.21, -.62], [0, -.9], [-.21, -.62], [-.42, -.9], [-.62, -.62]].map(([x, y]) => [k * x, k * y]);
    o.forme(F, [...H, ...B], o.c2, .0032, { fin: .04 }); paires(s => o.rond((x, y, e) => F(x + s * k * .23, y + k * .36, e), k * .13, NOIR, .0052, { n: 7 })); };

  Object.assign(HABITS.MOTIFS, {
    /* la combinaison : deux longs liserés qui partent des épaules et se resserrent à la taille, un autour de l'ourlet, un le long de chaque manche, le petit fantôme entre les épaules */
    liseres: { nom: "Liserés", reserve: true, dessus(o) {
      const X = y => .058 + .085 * Math.pow(Math.max(0, (y - 1.10) / .36), 1.6) + .035 * lis(1.10, .99, y);
      for (const F of [o.dos, o.devant]) paires(s => { const H = [], B = []; for (let k = 0; k <= 10; k++) { const y = 1.455 - k * .0465; H.push([s * (X(y) + .009), y]); B.push([s * (X(y) - .009), y]); } o.lame(F, [...H, ...B.reverse()], o.c2, .003); });
      broderie(o, (x, y, e) => o.dos(x, 1.325 + y, e), .072); o.tour(1.004, .990, .004, o.c2, "lisere"); },
      cote: true },
  });
  Object.assign(HABITS.HAUTS, {
    combinaison: { ...HABITS.HAUTS.long, nom: "Combinaison", reserve: true, poches: false },
    /* le maillot de laine d'autrefois : col rabattu, trois boutons, deux poches devant */
    ancien: { nom: "Laine blanche", reserve: true, fin: .72, ep: () => .004, ample: .003, poignet: "cotes", ourlet: .045, faire(o) {
      const bas = u => { const a = milieu(u); return a > .95 ? 1.482 : 1.482 - .034 * lis(.95, .5, a) + .05 * lis(.46, .12, a); };
      for (const s of [1, -1]) o.nappe({ u0: s > 0 ? .10 : -PI, u1: s > 0 ? PI : -.10, nu: 12, haut: 1.524, bas, nv: 2, eps: (u, y) => .010 - .003 * lis(1.49, 1.524, y), col: o.c2, lisse: true }, "col");
      for (let k = 0; k < 3; k++) o.bouton(o.TS(0, 1.445 - k * .036, .003), .006, o.c2);
      paires(s => { const a = s > 0 ? .28 : -1.0, b = s > 0 ? 1.0 : -.28; o.bande(a, b, 4, () => 1.394, u => 1.366 - .012 * dent((u - a) / (b - a)), .004, o.sombre(o.c1, .78), "rabat"); o.bouton(o.TS(s * .64, 1.366, .005), .006, o.c2); }); } },
    /* sous le drap : des manches larges, rien d'autre */
    drap: { nom: "Drap", reserve: true, fin: 1, ep: () => .010, ample: .018, poignet: "libre", faire() {} },
  });
  /* le bas de la combinaison : jusqu'à la cheville, une bande sur toute la jambe */
  Object.assign(HABITS.BAS, {
    collant: { nom: "Collant", reserve: true, cuisse: o => [[0, .07, .07, o.b1], [.13, o.rr(.13), o.rr(.13), o.cote], [.4, o.rr(.4) * 1.02, o.rr(.4) * 1.08, o.cote, .004], [.84, o.rg + .008, o.rg + .010, o.cote, .003], [1, o.rg + .004, o.rg + .004, o.b1]],
      mollet: o => [[0, .062, .062, o.cote], ...[.12, .29, .43, .6, .8].map(t => o.galbe(t, .005, o.cote)), o.galbe(.93, .007, o.b2), o.galbe(.965, .007, o.colS), o.galbe(1, .004, o.colS)] },
  });
  Object.assign(HABITS.PLUS, {
    /* le dos du drap : il tombe des épaules, s'évase en plis et finit en festons qui volent derrière la selle */
    drap: { nom: "Drap", lieu: "dos", reserve: true, faire(o) { const L = .90, nu = 30, nv = 11, fest = u => Math.abs(Math.sin((u * 2.5 + .5) * PI));
      const P = (u, t) => { const y = 1.512 - t * (L - .085 * (1 - fest(u)) * lis(.6, 1, t) - .06 * u * u * t), a = 1.22 + .22 * lis(.1, .55, t), yy = Math.max(.985, y), k = Math.max(0, .985 - y), pli = .022 * lis(.25, 1, t) * Math.cos(u * 2.5 * 2 * PI);
        const q = o.TO(PI + u * a, yy, o.couche(PI + u * a, yy) + .010 + .030 * lis(.05, .5, t) + pli); const p = q.p.clone(); p.y = y; p.x += u * (.03 * t + .10 * k); p.z -= k * (.16 + .10 * (1 - u * u)) - k * k * .35; return { p, n: q.n, os: k > 0 ? "spine_01" : q.os, os2: k > 0 ? null : q.os2, w2: k > 0 ? 0 : q.w2 }; };
      o.drap(P, nu, nv, (i, j) => j === nv - 1 ? o.c2 : o.c1, t => 1.7 * lis(.3, 1, t), "voile du drap");
      // du bas de la cagoule aux épaules : le cou ne se voit pas
      const C = (u, v) => { const a = PI * u, e = o.TO(a, 1.462, o.couche(a, 1.462) + .013), h = o.V(.098 * Math.sin(a), 1.606, .026 + .104 * Math.cos(a)), k = Math.pow(v, 1.5), p = o.V(h.x + (e.p.x - h.x) * k, h.y + (e.p.y - h.y) * v, h.z + (e.p.z - h.z) * k); return { p, n: o.V(Math.sin(a), .3, Math.cos(a)), os: "spine_03", os2: "head", w2: 1 - lis(.1, .9, v) }; };
      o.drap(C, 20, 4, () => o.c1, () => 0, "cou du drap"); } },
  });
  Object.assign(CHAPEAUX.COIFFES, {
    /* la tête du drap : une grosse goutte ronde, deux grands yeux noirs, une petite bouche qui souffle */
    drap: { nom: "Drap", reserve: true, oreilles: true, couleur: BLANC, bord: [[0, -30], [60, -36], [90, -46], [130, -44], [180, -40]], faire(o) {
      const S = o.coque({ m: 2.1, A: 1.02, B: 1.12, Cz: 1.04, decal: o.V(0, .006, .002) }, o.aContenir(o.bord, .012)), b = u => o.bord(Math.abs(u));
      o.dome(S, b, { nu: 36, nv: 8, col: o.hc, colBord: o.sombre(o.hc, .6) }, "drap");
      const oeil = (u0, v0, l, h, n) => o.mettre(o.nappe(S, { u0: u0 - l, u1: u0 + l, nu: n, haut: u => v0 + h * Math.sqrt(Math.max(0, 1 - Math.pow((u - u0) / l, 2))), bas: u => v0 - h * Math.sqrt(Math.max(0, 1 - Math.pow((u - u0) / l, 2))), nv: 3, eps: .003, bords: false, muet: true, col: NOIR, lisse: true }), "yeux", { appui: "libre" });
      paires(s => oeil(s * 23, 15, 11, 18, 8)); oeil(0, -14, 7.5, 9, 6);
      return { S, relief: .002 }; } },
  });
  /* tout ce qui se peint en blanc sur un vélo ; ses pneus gardent leur flanc pâle, donc deux anneaux qui luisent la nuit */
  const PEINT = { finition: "satine", couleurs: { cadre: BLANC, cadre2: LISERE, jante: BLANC, selle: BLANC, guidoline: BLANC, pneu: LISERE } };
  const base = { couleurs: [BLANC, LISERE, LISERE], bas_couleurs: [BLANC, LISERE], tete_couleur: BLANC, chaussettes_couleur: BLANC, chaussures_couleur: BLANC, gants_couleur: BLANC, extras: [] };
  const TENUES = {
    liseres: { nom: "La combinaison", corps: { ...base, haut: "combinaison", motif: "liseres", bas: "collant", tete: "aero", lunettes: "aucune", gants: "longs", chaussures: "velo", chaussettes: "basses" }, velo: { ...PEINT, pneus: "bande" } },
    autrefois: { nom: "Le coureur d'autrefois", corps: { ...base, haut: "ancien", motif: "uni", bas: "golf", tete: "boudins", lunettes: "autrefois", gants: "aucun", chaussures: "souliers", chaussettes: "hautes", extras: ["boyau"] }, velo: { ...PEINT, pneus: "flancs" },
      son: { cadre: "ancien", avant: "ancienne", selle: "cuir", guidon: "cintre", roues: "rayons", extras: ["lampes"] } },
    drap: { nom: "Le drap", corps: { ...base, haut: "drap", motif: "uni", bas: "cuissard", tete: "drap", lunettes: "aucune", gants: "mitaines", chaussures: "velo", chaussettes: "hautes", extras: ["drap"] }, velo: { ...PEINT, pneus: "flancs" } },
  };
  return { BLANC, LISERE, TENUES };
})();
window.FANTOMES = FANTOMES;
