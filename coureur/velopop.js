/* velopop.js : le vélo dans le style BD, fabriqué par le code, pièce par pièce (5/12).
   Kiki (5/12) : le vélo réaliste aux 20 rayons se noyait dans l'encre ; il veut un vélo « un peu moins réaliste mais avec du
   caractère », et surtout ENTIÈREMENT personnalisable : roues, rayons, pneus, selle, guidon, compteur,
   valves… des pièces à gagner, des plus sages aux plus folles.

   Un vélo = une fiche { cadre, roues, pneus, selle, guidon, compteur, valves, extras: [...], couleurs } (voir PIECES et FICHE_DEFAUT).
   VeloPop.fabriquer(fiche, CP) rend { scene } : un vélo (os nommés « velo », « direction »,
   « roue_av », « roue_ar », « pedalier », « pedale_l/r » et les accroches « selle », « cocotte_l/r », « cintre_l/r », « bas_l/r »,
   « appui_l/r »), donc Coureur.equipage({ velo: VeloPop.fabriquer(…) }) pose le coureur dessus sans rien changer à ses mouvements.
   Les pièces sont des maillages rigides accrochés aux os, en deux matériaux du cel shading du coureur : « fort » (encre pleine : le
   cadre, les roues, le guidon) et « fin » (encre légère : rayons, câbles, valves), pour que l'encre dessine le vélo sans le noyer.
   Géométrie : celle d'un vrai vélo de route, repère three : x = la gauche du coureur, y = haut, z = l'avant. */
"use strict";
window.VeloPop = (function () {
  const PI = Math.PI, V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  /* ---------- la géométrie (en mètres ; u vers l'avant, v vers le haut, comme velo.py) ---------- */
  const R = .336, BB = [0, R - .07], arDe = lb => [-Math.sqrt(lb ** 2 - .07 ** 2), R];
  let AR = arDe(.408), CK = null, EC = null, HB = null;   // l'axe arrière, le poste de pilotage et les écartements : posés par fabriquer() selon la fiche
  const D_SELLE = [-Math.cos(73.5 * PI / 180), Math.sin(73.5 * PI / 180)], D_DIR = [Math.cos(73 * PI / 180), -Math.sin(73 * PI / 180)];
  const long = (o, d, l) => [o[0] + d[0] * l, o[1] + d[1] * l];
  const HT_HAUT = [BB[0] + .383, BB[1] + .56], HT_BAS = long(HT_HAUT, D_DIR, .15);
  const AV = [HT_BAS[0] + (HT_BAS[1] - R) / -D_DIR[1] * D_DIR[0] + .045 / Math.sin(73 * PI / 180), R];
  const ST_HAUT = long(BB, D_SELLE, .5), SELLE = long(BB, D_SELLE, .725), UP = [-D_DIR[0], -D_DIR[1]];
  const POT0 = long(HT_HAUT, UP, .035), CINTRE = [POT0[0] + .0895, POT0[1] + .0006], MANIV = .1725;
  const P = (u, v, x = 0) => V3(x, v, u);   // un point du plan du vélo → three
  /* (8/12, lot 2b, Kiki : « un seul vélo, on change le cadre, la position, le guidon… et tout s'emboîte ») les réglages qui déplacent des pièces :
     - la position : la hauteur des bagues sous la potence et la potence elle-même (longueur, pente) ; le coureur s'y adapte tout seul
       (Coureur.equipage cherche le buste qui amène ses mains au guidon) ; « sportive » = le vélo d'avant, au point près ;
     - la largeur des pneus : le pneu grossit vers l'intérieur (le diamètre extérieur ne change pas, le coureur non plus), la jante
       rétrécit, et la fourche, les bases et les haubans s'écartent juste assez pour qu'il passe (« route » = le vélo d'avant). */
  const POSITIONS = { course: { bagues: .012, potence: [.108, -.016] }, sport: { bagues: .035, potence: [.0895, .0006] }, droite: { bagues: .07, potence: [.072, .034] } };
  function cockpit(f) {
    const q = POSITIONS[f.position] || POSITIONS.sport, pot0 = long(HT_HAUT, UP, q.bagues);
    const doux = f.guidon === "chopper" ? .5 : 1, ref = POSITIONS.sport;   // le chopper est déjà haut : la position ne le déplace qu'à moitié
    const du = (q.potence[0] - ref.potence[0]) * doux + (pot0[0] - POT0[0]) * (doux - 1), dv = (q.potence[1] - ref.potence[1]) * doux + (pot0[1] - POT0[1]) * (doux - 1);
    return { pot0, u0: CINTRE[0] + (pot0[0] - POT0[0]) + du, v0: CINTRE[1] + (pot0[1] - POT0[1]) + dv };
  }
  const PNEUS = { route: .018, chemin: .024, vtt: .031 };
  /* (lot 2c) la douille : plus courte sur le tout-terrain (son bas glisse le long de l'axe de direction : la roue avant ne bouge pas),
     pour que le té de la fourche reste au-dessus du pneu quand la fourche s'enfonce ; COURSE = ce débattement */
  const douille = f => f.cadre === "vtt" ? .11 : .15, COURSE = .025;
  const disques = f => f.cadre === "vtt" || f.largeur !== "route";   // des freins à disque (sinon des étriers sur la jante, qui ne passent pas un pneu large)
  // la cassette : ses pignons, du plus petit (dehors) au plus grand ; le petit costaud n'a qu'un pignon, sans dérailleur
  // (lot 2d) 8 pignons et deux plateaux (sauf la ville et le petit costaud) : 15 vitesses visibles, la chaîne change de pignon et de plateau
  const PIGNONS = [.024, .027, .03, .034, .038, .042, .046, .05], SUR = 4, PAS_P = .0033, R_CHAINE = .108, R_PETIT = .081, BMX_P = .036;
  const xPignon = k => -(EC.axeAr - .012 - k * PAS_P), deuxPlateaux = f => f.cadre !== "ville" && f.cadre !== "bmx";
  const pneuDe = f => PNEUS[f.largeur] || PNEUS.route;
  /* l'écartement de la fourche et des bases selon le pneu (le pneu fait 2 × rt de large) */
  function ecarts(f) { const W = pneuDe(f), plus = W - PNEUS.route;
    return { W, Rc: R + .002 - W, couronne: .03 + plus, fMilieu: .052 + plus, fAxe: .055 + plus, axeAr: .06 + plus,
      bases: .424 + plus * 2.6 + (f.cadre === "bmx" ? .006 : f.cadre === "vtt" ? .008 : 0), plateau: .066 + plus * .8 }; }
  /* le contrôle : chaque tube posé est noté (os, extrémités, rayons) pour vérifier que rien ne touche un pneu (VeloPop.controler) */
  let NOTE = null, BIDON = null;

  /* ---------- le catalogue des pièces (nom affiché, et « gagner » : comment on l'obtient, à décider avec Kiki) ---------- */
  const PIECES = {
    cadre: { nom: "Cadre", choix: { route: "Route", ville: "Col de cygne", bmx: "Petit costaud", vtt: "Tout-terrain" } },
    roues: { nom: "Roues", choix: { batons3: "Trois bâtons", branches5: "Cinq branches", pleine: "Lenticulaires", rayons: "Rayons", etoile: "Étoile" } },
    pneus: { nom: "Pneus", choix: { noir: "Noirs", creme: "Flancs caramel", ivoire: "Flancs crème", couleur: "De couleur", crampons: "À crampons" } },
    largeur: { nom: "Largeur des pneus", choix: { route: "Fins (route)", chemin: "Mixtes (chemin)", vtt: "Larges (VTT)" } },
    selle: { nom: "Selle", choix: { course: "Course", confort: "À ressorts" } },   // (lot 2e) la banane et la licorne retirées (Kiki : « buggées »)
    guidon: { nom: "Guidon", choix: { cintre: "Cintre de route", plat: "Plat", cornes: "Cornes de vache", chopper: "Chopper" } },
    position: { nom: "Position", choix: { course: "Allongée", sport: "Sportive", droite: "Droite" } },
    compteur: { nom: "Compteur", choix: { aucun: "Aucun", gps: "GPS", relief: "GPS Altitude", rond: "À aiguille", banane: "Une banane" } },
    valves: { nom: "Valves", choix: { simple: "Simples", etoile: "Étoiles", de: "Dés", cerise: "Cerises", crane: "Têtes de mort" } },
    extras: { nom: "Petits plus", plusieurs: true, choix: { bidon: "Bidon", sonnette: "Sonnette", fanion: "Fanion", rubans: "Rubans", klaxon: "Trompe", panier: "Panier", sacoche: "Sacoche de selle" } },
  };
  const COULEURS = ["#E8483C", "#F2C230", "#2FA8B8", "#3A63C8", "#1E2B48", "#2B9A5E", "#E9579B", "#8A5CD0", "#F2F0E8", "#1C1C22", "#F08A2C", "#7FD34E"];
  const FICHE_DEFAUT = { cadre: "route", roues: "batons3", pneus: "creme", largeur: "route", selle: "course", guidon: "cintre", position: "sport", compteur: "gps", valves: "simple",
    extras: ["bidon"], couleurs: { cadre: "#E8483C", cadre2: "#F2F0E8", jante: "#1C1C22", selle: "#F2F0E8", guidoline: "#F2F0E8", pneu: "#F2C230" } };

  /* ---------- outils : des géométries peintes (couleur par sommet), posées puis fusionnées par os et par matériau ---------- */
  const couleur = h => new THREE.Color(h);
  function peint(g, hex) {
    const lisse = g.userData.lisse; g = g.index ? g.toNonIndexed() : g; g.userData.lisse = lisse; if (g.attributes.uv) g.deleteAttribute("uv"); if (g.attributes.uv2) g.deleteAttribute("uv2");
    const c = couleur(hex), n = g.attributes.position.count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
    g.setAttribute("color", new THREE.BufferAttribute(a, 3)); if (!g.attributes.motif) g.setAttribute("motif", new THREE.BufferAttribute(new Float32Array(n), 1));
    if (!g.userData.lisse) g.computeVertexNormals(); return g;
  }
  // un tube droit (cylindre d'un point à l'autre) ; une rotule aux jointures (une boule) pour que les tubes s'emboîtent proprement
  function tubeG(A, B, r1, r2 = r1, n = 8) {
    if (NOTE) NOTE.push({ A: A.clone(), B: B.clone(), r: Math.max(r1, r2), os: NOTE.os, nom: NOTE.nom });
    const d = B.clone().sub(A), L = d.length(), g = new THREE.CylinderGeometry(r2, r1, L, n, 1);
    g.translate(0, L / 2, 0); g.applyMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), d.normalize())));
    return g.translate(A.x, A.y, A.z);
  }
  const bouleG = (C, r, sx = 1, sy = 1, sz = 1, det = 1) => new THREE.IcosahedronGeometry(r, det).scale(sx, sy, sz).translate(C.x, C.y, C.z);
  const boiteG = (C, w, h, d) => new THREE.BoxGeometry(w, h, d).translate(C.x, C.y, C.z);
  const rond = g => { g.userData.lisse = true; return g; };   // ses vraies normales, pas une par facette : sinon chaque pan s'allume et s'éteint en tournant
  const anneauG = (C, Rr, r, n = 24, k = 6) => rond(new THREE.TorusGeometry(Rr, r, k, n).rotateY(PI / 2).translate(C.x, C.y, C.z));   // dans le plan du vélo
  const disqueG = (C, r, e, n = 24) => rond(new THREE.CylinderGeometry(r, r, e, n).rotateZ(PI / 2).translate(C.x, C.y, C.z));
  // une ligne de tubes passant par des points, avec des rotules
  function chemin(L, pts, r, hex, mat = "fort", n = 8) { for (let i = 0; i < pts.length - 1; i++) L.push([tubeG(pts[i], pts[i + 1], r, r, n), hex, mat]);
    for (let i = 1; i < pts.length - 1; i++) L.push([bouleG(pts[i], r * 1.02, 1, 1, 1, 1), hex, mat]); }
  function courbe(ctrl, n) {   // Catmull-Rom, comme velo.py
    const pts = [ctrl[0], ...ctrl, ctrl[ctrl.length - 1]], out = [], seg = ctrl.length - 1;
    for (let i = 0; i < n; i++) { const s = i / (n - 1) * seg, j = Math.min(seg - 1, Math.floor(s)), t = s - j, [p0, p1, p2, p3] = [pts[j], pts[j + 1], pts[j + 2], pts[j + 3]];
      out.push(new THREE.Vector3().addScaledVector(p0, -.5 * t ** 3 + t * t - .5 * t).addScaledVector(p1, 1.5 * t ** 3 - 2.5 * t * t + 1).addScaledVector(p2, -1.5 * t ** 3 + 2 * t * t + .5 * t).addScaledVector(p3, .5 * t ** 3 - .5 * t * t)); }
    return out;
  }

  /* ---------- les pièces ---------- */
  const nom = n => { if (NOTE) NOTE.nom = n; };
  /* un tube qui s'écarte juste assez pour laisser passer les pneus : les points sont poussés vers l'extérieur (en x) là où le tube
     croiserait un pneu, d'après la vraie forme du pneu (un tore) ; rend null si rien ne bouge (on garde alors le tube d'origine) */
  function degager(pts, r, jeu = .005) {
    let bouge = false; const roues = [P(...AV), P(...AR)], marge = EC.W + r + jeu;
    const out = pts.map(p => { const q = p.clone(), s = Math.sign(q.x) || 1; let besoin = 0;
      for (const C of roues) { const e = Math.abs(Math.hypot(q.y - C.y, q.z - C.z) - EC.Rc); if (e < marge) besoin = Math.max(besoin, Math.sqrt(marge * marge - e * e)); }
      // jamais dans le plateau : près du boîtier, à la hauteur du plateau, le tube reste à l'intérieur (des deux côtés, pour la symétrie)
      const rb = Math.hypot(q.y - BB[1], q.z - BB[0]); if (rb > .07 - r && rb < .12 + r) besoin = Math.min(besoin, EC.plateau - .009 - r - .0025);
      if (besoin > Math.abs(q.x) + 1e-4) { q.x = s * besoin; bouge = true; } return q; });
    return bouge ? out : null;
  }
  // une ligne droite de A à B, coupée en n morceaux (pour degager)
  const ligne = (A, B, n) => Array.from({ length: n + 1 }, (_, i) => A.clone().lerp(B, i / n));
  // un tube de A à B qui contourne les pneus si besoin
  function tubeDegage(L, A, B, r1, r2, hex) {
    const d = degager(ligne(A, B, 14), Math.max(r1, r2), .013);
    if (!d) { L.push([tubeG(A, B, r1, r2), hex, "fort"]); return; }
    const rm = (r1 + r2) / 2, lisse = courbe(d.filter((_, i) => i % 2 === 0), 11), pts = degager(lisse, rm, .016) || lisse;   // lissé (un point sur deux, en courbe douce), puis encore dégagé
    for (let i = 0; i < pts.length - 1; i++) L.push([tubeG(pts[i], pts[i + 1], rm, rm), hex, "fort"]);
    for (let i = 1; i < pts.length - 1; i++) L.push([bouleG(pts[i], rm * 1.02, 1, 1, 1, 0), hex, "fort"]);
  }
  function cadre(L, f, c) {
    const C1 = c.cadre, C2 = c.cadre2, vtt = f.cadre === "vtt", r = f.cadre === "bmx" ? .034 : vtt ? .031 : .027;
    const ht0 = P(...HT_HAUT), ht1 = P(...HB), bb = P(...BB);
    // le tout-terrain (8/12) : tube horizontal plongeant (il rejoint le tube de selle plus bas : on enjambe mieux), tubes plus gros, douille conique
    const stJ = vtt ? long(BB, D_SELLE, .42) : ST_HAUT, st = P(...stJ);
    nom("cadre");
    L.push([tubeG(ht1, ht0, vtt ? .035 : .03, vtt ? .031 : .03, 10), C1, "fort"]);                                         // la douille
    if (f.cadre === "ville") {   // le col de cygne : un grand tube courbe, pas de tube horizontal
      chemin(L, courbe([P(...long(HT_HAUT, D_DIR, .03)), P(.262, .58), P(.17, .34), P(.07, .27), P(BB[0] + .02, BB[1] + .01)], 9), r * 1.1, C1);   // bas, pour enjamber
      chemin(L, courbe([P(...long(HT_HAUT, D_DIR, .12)), P(.24, .48), P(.15, .29), P(BB[0] + .05, BB[1] - .01)], 7), r * .75, C1);
    } else {
      L.push([tubeG(P(...long(HT_HAUT, D_DIR, .03)), st, r * .9), C1, "fort"]);                          // tube horizontal
      // 14K. Peinture du tube oblique, tronçons jointifs sur le même cône.
      const depart = P(...long(HT_HAUT, D_DIR, .11));
      if (f.finitionPuys) {
        const point = t => depart.clone().lerp(bb,t), rayon = t => r * (1.05 + .10*t);
        let a = 0;
        for (const [b,teinte] of [[.16,C1],[.20,C2],[.24,C1],[.36,C2],[1,C1]]) {
          L.push([tubeG(point(a),point(b),rayon(a),rayon(b)),teinte,"fort"]);
          a = b;
        }
      } else L.push([tubeG(depart, bb, r * 1.05, r * 1.15), C1, "fort"]);
      const f0 = P(...long(HT_HAUT, D_DIR, .11)).lerp(bb, .4), f1 = P(...long(HT_HAUT, D_DIR, .11)).lerp(bb, .52);   // le filet clair
      L.push([tubeG(f0, f1, r * 1.12, r * 1.18), C2, "fort"]);
      if (vtt) L.push([bouleG(st, r * .98), C1, "fort"]);                                             // la jonction, sous la selle
    }
    L.push([tubeG(bb, P(...long(stJ, D_SELLE, .04)), r * .85), C1, "fort"], [bouleG(bb, .045), C1, "fort"]);   // tube de selle, boîtier
    for (const s of [1, -1]) {   // les bases et les haubans s'écartent autour d'un pneu large (et les bases s'allongent : EC.bases)
      nom("bases"); tubeDegage(L, P(AR[0], AR[1], s * EC.axeAr), P(BB[0], BB[1], s * .025), .016, .018, C1);
      nom("haubans"); tubeDegage(L, P(AR[0], AR[1], s * EC.axeAr), P(...long(stJ, D_SELLE, -.04), s * .016), .013, .015, C1);
      nom("cadre"); L.push([boiteG(P(AR[0], AR[1], s * (EC.axeAr + .002)), .008, .04, .03), C1, "fort"]);   // la patte (l'axe y serre)
    }
    // la tige de selle (7/12, Kiki : « jour entre la selle et la tige, noir sur noir ») : en alu clair, jusque dans le chariot, sous la selle
    L.push([tubeG(st, P(...long(SELLE, D_SELLE, -.012)), .015), "#B9BFC8", "fort"]);
    L.push([boiteG(P(...long(SELLE, D_SELLE, -.012)), .05, .022, .07), "#3A3C44", "fort"]);   // le chariot : il serre les rails de la selle
  }
  /* (lot 2e, Kiki, 8/12 : « elles n'ont pas la forme de selle », le coureur rentrait dedans, les ressorts étaient à côté) : une vraie coque,
     tirée d'un plan vu de dessus (largeur, dessus, dessous le long de la selle, bouts arrondis) ; le dessus à la couleur de la selle, le
     dessous en noir ; le dessus de l'assise toujours à la même hauteur (SELLE_DESSUS), quelle que soit la selle : le coureur ne bouge pas */
  const SELLE_DESSUS = .026, SOUS_SELLE = "#2A2C33", RAILS = "#B9BFC8";
  const fil = (L, pts, r) => { for (let i = 0; i < pts.length - 1; i++) L.push([tubeG(pts[i], pts[i + 1], r, r, 5), RAILS, "fort"]); };   // un fil d'acier (sans rotules : trop chères pour un fil si fin)
  const interp = (T, V, t) => { let k = 0; while (k < T.length - 2 && t > T[k + 1]) k++; const a = (t - T[k]) / (T[k + 1] - T[k]); return V[k] + (V[k + 1] - V[k]) * Math.max(0, Math.min(1, a)); };
  function coque(L, S0, plan, C) {
    const { u0, u1, T, w, yt, yb, eb = .07, ef = .07 } = plan, N = 16, nt = 8, nb = 3, M = nt + nb, ell = x => Math.sqrt(Math.max(0, x * (2 - x)));
    const ring = [];
    for (let k = 0; k <= N; k++) {
      const t = (1 - Math.cos(PI * k / N)) / 2, u = u0 + (u1 - u0) * t, W = k === 0 || k === N ? 0 : interp(T, w, t) * ell(Math.min(1, t / eb)) * ell(Math.min(1, (1 - t) / ef));   // les deux bouts fermés (largeur nulle : pas de fente)
      const ht = interp(T, yt, t), hb = interp(T, yb, t), R = [];
      for (let i = 0; i <= nt; i++) { const th = PI * i / nt; R.push(V3(W * Math.cos(th), hb + (ht - hb) * Math.pow(Math.sin(th), .35), u)); }
      for (let i = 1; i < nb; i++) { const x = -W + 2 * W * i / nb; R.push(V3(x, hb + .004 * (W ? 1 - (x / W) ** 2 : 1), u)); }
      ring.push(R.map(q => q.add(S0)));
    }
    const haut = [], bas = [];
    for (let k = 0; k < N; k++) for (let i = 0; i < M; i++) {
      const A = ring[k][i], B = ring[k][(i + 1) % M], Cc = ring[k + 1][(i + 1) % M], D = ring[k + 1][i];
      (i < nt ? haut : bas).push(A, B, Cc, A, Cc, D);
    }
    const geo = pts => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pts.flatMap(q => [q.x, q.y, q.z]), 3)); return g; };
    L.push([geo(haut), C, "fort"], [geo(bas), SOUS_SELLE, "fort"]);
  }
  function selle(L, f, c) {
    const S0 = P(SELLE[0] + .03, SELLE[1]), C = c.selle, Y = SELLE_DESSUS, D = (u, v, x) => S0.clone().add(V3(x, v, u));   // avancée de 3 cm : l'arrière ne dépasse plus des fesses
    if (f.selle === "confort") {   // la selle de ville : large, épaisse, deux ressorts en spirale sous l'arrière, un cadre en fil d'acier
      coque(L, S0, { u0: -.125, u1: .125, T: [0, .15, .35, .55, .75, 1], w: [.092, .1, .088, .056, .036, .03], yt: [Y + .007, Y + .005, Y + .001, Y, Y, Y - .002], yb: [Y - .03, Y - .032, Y - .03, Y - .026, Y - .022, Y - .016], eb: .12, ef: .12  }, C);
      const yBas = -.05, uR = -.072;
      for (const s of [1, -1]) {
        const xr = s * .052, pts = [], tours = 3.5, n = 28, h0 = Y - .03;
        for (let k = 0; k <= n; k++) { const a = 2 * PI * tours * k / n; pts.push(D(uR + .013 * Math.sin(a), h0 + (yBas - h0) * k / n, xr + .013 * Math.cos(a))); }
        for (let k = 0; k < n; k++) L.push([tubeG(pts[k], pts[k + 1], .0024, .0024, 4), RAILS, "fort"]);
        fil(L, [D(.1, Y - .02, s * .012), D(.04, -.012, s * .022), D(-.02, -.02, s * .036), D(uR, yBas, xr)], .003);   // le fil d'acier, du nez aux ressorts, serré par le chariot
      }
      L.push([tubeG(D(uR, yBas, .052), D(uR, yBas, -.052), .003, .003, 5), RAILS, "fort"]);   // la barre qui tient le bas des ressorts
    } else {   // la selle de course : longue, fine, l'arrière un peu relevé, le nez étroit, deux rails dessous
      coque(L, S0, { u0: -.115, u1: .155, T: [0, .1, .25, .45, .6, .8, 1], w: [.068, .07, .064, .04, .026, .021, .017], yt: [Y + .008, Y + .004, Y, Y - .002, Y - .002, Y - .002, Y - .004], yb: [Y - .03, Y - .032, Y - .03, Y - .026, Y - .022, Y - .02, Y - .016], eb: .07, ef: .08  }, C);
      for (const s of [1, -1]) fil(L, [D(-.085, Y - .028, s * .028), D(-.05, -.008, s * .022), D(.06, -.006, s * .018), D(.13, Y - .018, s * .007)], .0032);
    }
  }
  /* la ligne du guidon, d'un côté (s = 1 : à gauche du coureur), du milieu vers le bout : elle sert à le dessiner, à poser la sonnette,
     la trompe et les rubans juste dessus, où qu'il soit (la position le déplace) */
  function guidonLigne(f, s) {
    const u0 = CK.u0, v0 = CK.v0;
    if (f.guidon === "plat") return [P(u0 - .01, v0 + .02, 0), P(u0 - .01, v0 + .02, s * .31)];
    if (f.guidon === "cornes") return courbe([P(u0, v0, 0), P(u0, v0, s * .17), P(u0 + .07, v0 + .01, s * .21), P(u0 + .17, v0 + .06, s * .2)], 7);
    if (f.guidon === "chopper") return [...courbe([P(u0 - .02, v0 + .02, 0), P(u0 - .02, v0 + .04, s * .12), P(u0 - .05, v0 + .2, s * .22), P(u0 - .13, v0 + .24, s * .25)], 7), P(u0 - .19, v0 + .245, s * .25)];
    return courbe([P(u0, v0, 0), P(u0, v0, s * .12), P(u0 + .005, v0, s * .19), P(u0 + .06, v0 - .008, s * .2), P(u0 + .09, v0 - .05, s * .205), P(u0 + .075, v0 - .11, s * .21),
      P(u0 + .02, v0 - .128, s * .21), P(u0 - .04, v0 - .125, s * .21)], 12);
  }
  function barreEn(f, x) {   // le point du guidon à |x| du milieu (côté du signe de x)
    const L = guidonLigne(f, x < 0 ? -1 : 1), ax = Math.abs(x);
    for (let i = 1; i < L.length; i++) { const a = Math.abs(L[i - 1].x), b = Math.abs(L[i].x);
      if (b >= ax && a <= ax) return L[i - 1].clone().lerp(L[i], b > a ? (ax - a) / (b - a) : 0); }
    return L[L.length - 1].clone();
  }
  function direction(L, f, c, Lb) {   // fourche, potence, guidon ; rend les accroches des mains (repère du vélo), et où partent les câbles (acc.lev) ; Lb : ce qui coulisse avec la roue
    const C1 = c.cadre, cour = long(HB, D_DIR, .016), noir = "#25262B", gd = c.guidoline;
    nom("fourche");
    if (f.cadre === "vtt") {   // la fourche suspendue : des fourreaux clairs qui plongent dans des jambes sombres, parallèles à la douille
      const Lf = (cour[1] - AV[1]) / -D_DIR[1], top = [AV[0] - D_DIR[0] * Lf, cour[1]], x = EC.fAxe, tete = .3;
      L.push([boiteG(P((cour[0] + top[0]) / 2, cour[1] + .004, 0), 2 * x + .03, .024, top[0] - cour[0] + .05), C1, "fort"]);   // le té de fourche
      for (const s of [1, -1]) { const a = P(top[0], top[1], s * x), b = P(AV[0], AV[1], s * x), m = a.clone().lerp(b, tete);
        L.push([tubeG(a, m.clone().lerp(b, .08), .0155, .0155, 10), "#D8DCE2", "fort"]);                      // le fourreau (le tube qui coulisse)
        Lb.push([tubeG(m, b, .021, .019, 10), "#2A2B30", "fort"], [bouleG(m, .022, 1, .5, 1, 1), "#2A2B30", "fort"]);   // la jambe, son joint : elles coulissent avec la roue (os « fourche_bas »)
      }
    } else {
      for (const s of [1, -1]) { const ctrl = [P(cour[0], cour[1], s * EC.couronne), P(cour[0] + .02, cour[1] - .11, s * EC.fMilieu), P(AV[0], AV[1], s * EC.fAxe)];
        chemin(L, degager(courbe(ctrl, 7), .017) ? courbe(degager(courbe(ctrl, 7), .017), 7) : ctrl, .017, C1); }
      L.push([tubeG(P(cour[0], cour[1], -EC.couronne - .01), P(cour[0], cour[1], EC.couronne + .01), .022), C1, "fort"]);
    }
    nom("guidon");
    const pot0 = P(...CK.pot0), u0 = CK.u0, v0 = CK.v0;
    L.push([tubeG(P(...HT_HAUT), pot0, .02), noir, "fort"]);                       // le pivot et ses bagues (plus haut en position droite)
    L.push([tubeG(pot0.clone().add(V3(0, -.012, 0)), pot0.clone().add(V3(0, .016, 0)), .023, .023, 10), noir, "fort"]);   // le serrage de la potence
    let acc;
    if (f.guidon === "plat") {
      const g0 = P(u0 - .01, v0 + .02);
      L.push([tubeG(pot0, g0, .018), noir, "fort"], [tubeG(P(u0 - .01, v0 + .02, -.3), P(u0 - .01, v0 + .02, .3), .014), noir, "fort"]);
      for (const s of [1, -1]) L.push([tubeG(P(u0 - .01, v0 + .02, s * .2), P(u0 - .01, v0 + .02, s * .31), .02), gd, "fort"]);
      acc = s => ({ cocotte: [u0 - .01, v0 + .04, s * .26], cintre: [u0 - .03, v0 + .02, s * .2], bas: [u0 - .01, v0 + .02, s * .27] });
    } else if (f.guidon === "cornes") {   // cornes de vache : les poignées pointent vers l'avant et remontent
      L.push([tubeG(pot0, P(u0, v0), .018), noir, "fort"]);
      for (const s of [1, -1]) chemin(L, guidonLigne(f, s), .015, gd);
      acc = s => ({ cocotte: [u0 + .14, v0 + .05, s * .2], cintre: [u0, v0, s * .13], bas: [u0 + .1, v0 + .03, s * .21] });
    } else if (f.guidon === "chopper") {   // le guidon de chopper : haut et large, les poignées vers l'arrière
      L.push([tubeG(pot0, P(u0 - .02, v0 + .02), .018), noir, "fort"]);
      for (const s of [1, -1]) chemin(L, guidonLigne(f, s).slice(0, -1), .014, "#C9CED6");
      for (const s of [1, -1]) L.push([tubeG(P(u0 - .1, v0 + .235, s * .25), P(u0 - .19, v0 + .245, s * .25), .019), gd, "fort"]);
      acc = s => ({ cocotte: [u0 - .14, v0 + .26, s * .25], cintre: [u0 - .1, v0 + .25, s * .25], bas: [u0 - .16, v0 + .25, s * .25] });
    } else {   // le cintre de route, ses cocottes
      L.push([tubeG(pot0, P(u0, v0), .018), noir, "fort"]);
      for (const s of [1, -1]) {
        chemin(L, guidonLigne(f, s), .016, gd);
        chemin(L, [P(u0 + .065, v0 - .005, s * .2), P(u0 + .1, v0 + .022, s * .2), P(u0 + .12, v0 + .032, s * .2)], .019, noir);   // la cocotte
      }
      acc = s => ({ cocotte: [u0 + .085, v0 + .025, s * .2], cintre: [u0, v0, s * .13], bas: [u0 + .03, v0 - .125, s * .21] });
    }
    /* (lot 2c) les leviers de frein, à portée d'index sur chaque guidon ; acc.lev = où sort chaque câble (s = 1 : le levier gauche) */
    const lev = {}, alu = "#C9CED6";
    nom("leviers");
    for (const s of [1, -1]) {
      if (f.guidon === "plat") {   // le collier contre la poignée, la lame devant elle
        const a = P(u0 - .01, v0 + .02, s * .188);
        L.push([tubeG(a.clone().add(V3(-s * .008, 0, 0)), a.clone().add(V3(s * .008, 0, 0)), .021, .021, 8), noir, "fort"]);
        L.push([boiteG(a.clone().add(V3(0, .006, .022)), .016, .016, .024), noir, "fort"], [tubeG(P(u0 + .026, v0 + .022, s * .192), P(u0 + .036, v0 + .012, s * .285), .006, .0045, 6), alu, "fort"]);
        lev[s] = a.clone().add(V3(0, .022, .02));
      } else if (f.guidon === "cornes") {   // au bout des cornes, la lame pend vers l'avant
        const a = P(u0 + .172, v0 + .062, s * .2);
        L.push([bouleG(a, .019, 1, 1, 1.2, 1), noir, "fort"], [tubeG(a.clone().add(V3(0, -.005, .012)), P(u0 + .198, v0 + .02, s * .2), .006, .006, 6), alu, "fort"],
          [tubeG(P(u0 + .198, v0 + .02, s * .2), P(u0 + .196, v0 - .035, s * .2), .006, .0045, 6), alu, "fort"]);
        lev[s] = a.clone().add(V3(0, .014, -.01));
      } else if (f.guidon === "chopper") {   // sous la poignée, la lame qui la longe
        const a = P(u0 - .093, v0 + .234, s * .25);
        L.push([tubeG(a.clone().add(V3(0, 0, .008)), a.clone().add(V3(0, 0, -.008)), .024, .024, 8), noir, "fort"]);
        L.push([tubeG(P(u0 - .1, v0 + .208, s * .25), P(u0 - .172, v0 + .2, s * .256), .006, .0045, 6), alu, "fort"]);
        lev[s] = a.clone().add(V3(0, .022, .004));
      } else {   // le cintre : la lame sort de la cocotte et descend devant le cintre ; le câble sort de sous la guidoline, près de la potence
        L.push([tubeG(P(u0 + .121, v0 + .022, s * .2), P(u0 + .129, v0 - .03, s * .2), .0068, .0062, 6), noir, "fort"],
          [tubeG(P(u0 + .129, v0 - .03, s * .2), P(u0 + .116, v0 - .083, s * .2), .0062, .0052, 6), noir, "fort"]);
        lev[s] = P(u0 + .006, v0 - .012, s * .075);
      }
    }
    acc.lev = lev;
    return acc;
  }
  /* comment la main tient chaque prise : la direction du dos de la main (repère du vélo ; x vers le dehors avec s) : dessus pour une barre
     qu'on tient paume en bas, vers le dehors sur des cocottes ou des poignées tournées vers l'avant (Coureur : serrer) */
  function dosMains(f, s) {
    if (f.guidon === "plat") return { cocotte: [s * .3, 1, 0], cintre: [s * .3, 1, 0], bas: [s * .3, 1, 0] };
    if (f.guidon === "cornes") return { cocotte: [s * .9, .45, 0], cintre: [s * .25, 1, 0], bas: [s * .7, .7, 0] };
    if (f.guidon === "chopper") return { cocotte: [s * .55, .85, 0], cintre: [s * .55, .85, 0], bas: [s * .55, .85, 0] };
    return { cocotte: [s * .75, .65, .1], cintre: [s * .25, 1, 0], bas: [s * .85, .35, -.1] };
  }
  /* le pneu, d'une seule peau lisse de 40 pans, du sommet à la jante. Jamais deux anneaux l'un dans l'autre : leurs facettes se dépassaient, en tirets orange qui
     tournaient avec la roue (Kiki, 23/12). Le flanc de couleur est peint par la matière (matieres.js) : « motif » = sa sorte (1 caramel, 2 crème) + la place
     sur le tour du boudin (0 au sommet, 0,5 au plus large, 1 à la jante) */
  const FLANCS = { creme: 1, ivoire: 2 };
  function pneuG(C, Rc, W, flanc, n = 40) {
    const demi = [0, 32, 62, 90, 112, 135].map(d => { const a = d / 180 * PI; return [Math.sin(a) * W, Math.cos(a) * W, d / 180, Math.sin(a), Math.cos(a)]; });
    demi.push([W * .4, -W - .009, .95, 1, 0]);   // le talon, enfoncé dans la jante
    const profil = demi.slice(1).reverse().map(q => [-q[0], q[1], q[2], -q[3], q[4]]).concat(demi), m = profil.length, p = [], no = [], mo = [], ix = [];
    for (let i = 0; i <= n; i++) { const a = i / n * PI * 2, ca = Math.cos(a), sa = Math.sin(a);
      for (const [x, r, t, nx, nr] of profil) { p.push(C.x + x, C.y + sa * (Rc + r), C.z + ca * (Rc + r)); no.push(nx, sa * nr, ca * nr); mo.push(flanc ? flanc + t : 0); } }
    for (let i = 0; i < n; i++) for (let j = 0; j < m - 1; j++) { const a = i * m + j, b = a + m; ix.push(a, a + 1, b, b, a + 1, b + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(no, 3)); g.setAttribute("motif", new THREE.Float32BufferAttribute(mo, 1));
    g.setIndex(ix); g.userData.lisse = true; return g;
  }
  function roue(L, f, c, Cc, avant) {   // pneu, jante, rayons (selon la fiche), moyeu, valve, disque, cassette ; Cc = le centre (repère de l'os : 0)
    const pneu = f.pneus === "couleur" ? c.pneu : "#1D1D22", jante = c.jante, W = EC.W, Rc = EC.Rc, k = W / PNEUS.route;
    L.push([pneuG(Cc, Rc, W, FLANCS[f.pneus] || 0), pneu, "fort", "pneu"]);
    if (f.pneus === "crampons") {   // les crampons restent dans la largeur du pneu : de dos, son bord est lisse et ne danse pas quand la roue tourne ; trois rangs quand il est large
      const n = k > 1.5 ? 32 : 28;
      for (let i = 0; i < n; i++) { const a = i / n * PI * 2, ca = Math.cos(a), sa = Math.sin(a);
        L.push([boiteG(Cc.clone().add(V3(0, sa * (R - .001), ca * (R - .001))), W * (k > 1.2 ? 1.1 : 1.5), .016, .016), "#1D1D22", "fort", "detail"]);
        if (k > 1.2) { const s = i % 2 ? 1 : -1, rr = Rc + W * .72, g = new THREE.BoxGeometry(W * .5, .011, .017).rotateZ(s * .75).rotateX(-a + PI / 2);
          L.push([g.translate(Cc.x + s * W * .66, Cc.y + sa * rr, Cc.z + ca * rr), "#1D1D22", "fort", "detail"]); }
      }
    }
    const rj = Rc - W - .016, sx = Math.sqrt(k), axe = avant ? EC.fAxe : EC.axeAr, mw = Math.max(.1, 2 * (axe - .012));
    L.push([anneauG(Cc, rj, .014, 28, 5).scale(sx, 1, 1), jante, "fort"], [disqueG(Cc, .028, mw, 10), "#C9CED6", "fort"]);
    /* (lot 2c) les rayons portent l'étiquette « rayons » : à grande vitesse, ils s'effacent derrière un voile (étiquette « voile », un disque
       translucide de leur couleur, Coureur : flou des roues) */
    if (f.roues === "pleine") { L.push([disqueG(Cc, rj, .03, 28), jante, "fort"], [disqueG(Cc, rj * .45, .034, 20), c.cadre2, "fort"]); }
    else if (f.roues === "rayons") { for (let k = 0; k < 16; k++) { const a = k / 16 * PI * 2, s = k % 2 ? 1 : -1;
        L.push([tubeG(Cc.clone().add(V3(s * (mw / 2 - .025), Math.sin(a) * .02, Math.cos(a) * .02)), Cc.clone().add(V3(0, Math.sin(a + .2) * rj, Math.cos(a + .2) * rj)), .0035, .0035, 4), "#B8BCC4", "fin", "rayons"]); } }
    else { const n = f.roues === "branches5" ? 5 : f.roues === "etoile" ? 5 : 3, e = f.roues === "batons3" ? .03 : .016;
      for (let k = 0; k < n; k++) { const a = k / n * PI * 2 + .3, d = V3(0, Math.sin(a), Math.cos(a));
        if (f.roues === "etoile") {   // une étoile : chaque branche va du moyeu à une pointe, puis revient à la jante entre deux pointes
          const a2 = a + PI / n, p1 = Cc.clone().addScaledVector(d, rj), p2 = Cc.clone().addScaledVector(V3(0, Math.sin(a2), Math.cos(a2)), rj * .45);
          L.push([tubeG(p2, p1, .011), c.cadre2, "fort", "rayons"], [tubeG(p1, Cc.clone().addScaledVector(V3(0, Math.sin(a - PI / n), Math.cos(a - PI / n)), rj * .45), .011), c.cadre2, "fort", "rayons"]);
        } else L.push([tubeG(Cc.clone().addScaledVector(d, .03), Cc.clone().addScaledVector(d, rj - .01), e * .9, e * 1.3, 6).scale(1, 1, 1), jante, "fort", "rayons"]);
      }
      if (f.roues === "batons3") for (const L2 of L.slice(-3)) L2[0].applyMatrix4(new THREE.Matrix4().makeScale(.6, 1, 1));   // des bâtons plats
    }
    if (f.roues !== "pleine") L.push([new THREE.RingGeometry(.032, rj - .006, 28, 1).rotateY(PI / 2).translate(Cc.x, Cc.y, Cc.z), f.roues === "rayons" ? "#B8BCC4" : f.roues === "etoile" ? c.cadre2 : jante, "voile", "voile"]);
    // (lot 2c) le disque de frein, à gauche, entre le moyeu et la fourche (ou le cadre) ; la cassette à droite, sur la roue arrière
    if (disques(f)) { const xr = axe - .021; L.push([disqueG(Cc.clone().add(V3(xr, 0, 0)), .078, .0025, 22), "#C9CED6", "fort"], [disqueG(Cc.clone().add(V3(xr, 0, 0)), .034, .006, 10), "#2A2B30", "fort"]); }
    if (!avant) {
      if (f.cadre === "bmx") L.push([disqueG(Cc.clone().add(V3(-(axe - .023), 0, 0)), BMX_P, .003, 14), "#B4BAC2", "fort"]);
      else for (let k = 0; k < PIGNONS.length; k++) L.push([disqueG(Cc.clone().add(V3(-(axe - .012 - k * PAS_P), 0, 0)), PIGNONS[k], .0022, 14), k % 2 ? "#8E949C" : "#B4BAC2", "fort", "detail"]);
      L.push([disqueG(Cc.clone().add(V3(-(axe - .023), 0, 0)), .02, .028, 10), "#3A3C44", "fort"]);   // le corps de la cassette
    }
    // la valve, sur la jante (sa coiffe selon la fiche) ; elle s'efface avec les rayons, sinon c'est un point noir qui tourne seul
    const pv = Cc.clone().add(V3(0, -(rj - .01), 0));
    L.push([tubeG(pv, pv.clone().add(V3(0, .035, 0)), .004, .004, 5), "#C9CED6", "fin", "rayons"]);
    const tv = pv.clone().add(V3(0, .045, 0));
    if (f.valves === "etoile") L.push([bouleG(tv, .016, .6, 1, 1, 0), "#F2C230", "fort", "rayons"]);
    else if (f.valves === "de") L.push([boiteG(tv, .022, .022, .022), "#F2F0E8", "fort", "rayons"]);
    else if (f.valves === "cerise") L.push([bouleG(tv.clone().add(V3(0, -.005, .012)), .012), "#D8283C", "fort", "rayons"], [bouleG(tv.clone().add(V3(0, -.008, -.01)), .012), "#D8283C", "fort", "rayons"], [tubeG(tv, tv.clone().add(V3(0, .02, 0)), .002), "#3A8A3A", "fin", "rayons"]);
    else if (f.valves === "crane") L.push([bouleG(tv, .014, 1, 1.05, 1, 1), "#F2F0E8", "fort", "rayons"], [bouleG(tv.clone().add(V3(0, -.012, 0)), .008, 1.2, .6, 1, 0), "#F2F0E8", "fort", "rayons"]);
    else L.push([tubeG(pv.clone().add(V3(0, .035, 0)), tv, .006, .006, 6), "#1C1C22", "fin", "rayons"]);
  }
  function pedalier(L, f, c) {   // plateau et manivelles (l'os « pedalier » est au boîtier : centre 0) ; le plateau s'écarte avec les bases
    const xp = -EC.plateau;
    L.push([anneauG(V3(xp, 0, 0), .095, .009, 24, 4), "#C9CED6", "fort"], [disqueG(V3(xp, 0, 0), .05, .012, 12), "#25262B", "fort"]);
    if (deuxPlateaux(f)) L.push([anneauG(V3(xp + .0065, 0, 0), .068, .007, 20, 4), "#9EA4AC", "fort"]);   // (lot 2d) le petit plateau, à l'intérieur
    for (const s of [1, -1]) L.push([tubeG(V3(s * Math.max(.07, -xp + .01), 0, 0), V3(s * .085, s > 0 ? -MANIV : MANIV, 0), .016, .011, 6), "#25262B", "fort"]);
  }
  /* (lot 2c) deux pédales sur chaque axe : automatique (fine, son nez, sa lame de serrage) pour des chaussures de vélo, plate (large, à picots)
     pour les autres ; Figurine.habiller montre la bonne (étiquettes « auto » et « plate ») ; le dessus des deux au même niveau */
  function pedale(L, s) {
    L.push([tubeG(V3(-s * .015, 0, 0), V3(s * .01, 0, 0), .006), "#C9CED6", "fin"]);
    L.push([boiteG(V3(s * .032, -.001, .002), .056, .016, .072), "#25262B", "fort", "auto"], [boiteG(V3(s * .032, .001, .046), .04, .012, .02), "#25262B", "fort", "auto"],
      [boiteG(V3(s * .032, .0075, -.02), .034, .003, .026), "#C9CED6", "fort", "auto"]);
    L.push([boiteG(V3(s * .042, 0, 0), .094, .016, .1), "#2A2B30", "fort", "plate"]);
    for (const x of [.006, .078]) for (const z of [-.042, .042]) L.push([boiteG(V3(s * x, .0095, z), .006, .005, .006), "#C9CED6", "fin", "plate"]);
  }
  /* le compteur (7/12, lot 2b, Kiki : « le GPS donne l'impression de flotter ») : posé sur un vrai support « devant la potence » : deux colliers
     serrés sur le cintre de part et d'autre de la potence, deux bras qui avancent vers une platine, le boîtier quart de tour, puis le
     compteur, un peu relevé vers le coureur. Tout est accroché à l'os « direction » : il tourne avec le guidon. Le même support sert au
     compteur à aiguille et à la banane. */
  function barreDe(f) {   // le milieu du cintre (là où serre la potence) et son rayon, selon le guidon
    const u0 = CK.u0, v0 = CK.v0;
    if (f.guidon === "plat") return { u: u0 - .01, v: v0 + .02, r: .014 };
    if (f.guidon === "chopper") return { u: u0 - .02, v: v0 + .021, r: .014 };
    if (f.guidon === "cornes") return { u: u0, v: v0, r: .015 };
    return { u: u0, v: v0, r: .016 };
  }
  function compteur(L, f, c) {
    if (f.compteur === "aucun") return;
    const B = barreDe(f), noir = "#25262B", gris = "#3A3C44", ecran = "#8FD0E0", RELEVE = -.2;
    const cx = .036, av = .066, hb = .011;   // les colliers à ±3,6 cm (la potence fait 3,6 cm), la platine 6,6 cm devant le cintre
    for (const s of [1, -1]) {
      L.push([new THREE.TorusGeometry(B.r + .004, .0042, 5, 12).rotateY(PI / 2).translate(s * cx, B.v, B.u), gris, "fort"]);   // le collier
      L.push([boiteG(V3(s * cx, B.v + B.r + .002, B.u + .004), .012, .006, .014), gris, "fort"]);                                // sa vis, dessus
      L.push([tubeG(V3(s * cx, B.v + .002, B.u + B.r + .002), V3(s * .014, B.v + hb - .004, B.u + av - .006), .0055, .0055, 6), gris, "fort"]);   // le bras
    }
    L.push([boiteG(V3(0, B.v + hb - .004, B.u + av), .042, .01, .022), gris, "fort"]);                                           // la platine
    const pied = V3(0, B.v + hb + .004, B.u + av + .004);
    const poser = (g, h) => g.rotateX(RELEVE).translate(pied.x, pied.y + h, pied.z);   // un objet posé sur la platine, relevé vers le coureur
    L.push([poser(new THREE.CylinderGeometry(.016, .016, .006, 12), .0), noir, "fort"]);                                        // le boîtier quart de tour
    if (f.compteur === "relief") {
      // Un seul repère pour le socle, le boîtier et les éléments de façade.
      const piece=(g,couleur,mat="fort")=>L.push([poser(g,0),couleur,mat]);
      const rect=(x,y,z,w,h,d,couleur,mat)=>piece(boiteG(V3(x,y,z),w,h,d),couleur,mat);
      const coque=(w,d,r,y,h,col)=>{
        const sh=new THREE.Shape(),a=w/2,b=d/2;
        sh.moveTo(-a+r,-b);sh.lineTo(a-r,-b);sh.quadraticCurveTo(a,-b,a,-b+r);
        sh.lineTo(a,b-r);sh.quadraticCurveTo(a,b,a-r,b);sh.lineTo(-a+r,b);sh.quadraticCurveTo(-a,b,-a,b-r);
        sh.lineTo(-a,-b+r);sh.quadraticCurveTo(-a,-b,-a+r,-b);
        piece(new THREE.ExtrudeGeometry(sh,{depth:h,curveSegments:2,bevelEnabled:false}).rotateX(-PI/2).translate(0,y,0),col);
      };
      coque(.056,.087,.009,.002,.013,noir);
      coque(.055,.085,.008,.014,.003,"#545B60");
      coque(.051,.081,.006,.016,.0025,noir);
      coque(.043,.065,.004,.018,.0015,"#E1EDDA");
      rect(0,.0196,.025,.040,.0007,.009,"#254449");
      for(let j=0;j<3;j++)rect(-.015+j*.004,.0201,.024+j*.0006,.002,.0005,.002+j*.0014,"#B2D987","fin");
      rect(.013,.0201,.025,.008,.0005,.003,"#E7E9C9","fin");
      const profil=[.002,.005,.003,.008,.012,.014,.012,.007,.008,.006,.01,.004];
      profil.forEach((v,i)=>rect(-.0165+i*.003,.01975,-.023+v/2,.0031,.0006,v,"#468B80","fin"));
      // Pictogramme de direction fixe. La vitesse réelle reste dans le HUD.
      for(const s of [-1,1]) piece(new THREE.BoxGeometry(.012,.0008,.003).rotateY(s*.72).translate(s*.004,.01985,.009),"#254449","fin");
      rect(0,.0198,.003,.003,.0008,.015,"#254449","fin");
      rect(0,.019,-.036,.012,.002,.004,"#E97742","fin");
      for(const s of [-1,1])rect(s*.028,.009,-.012,.003,.006,.017,gris);
    } else if (f.compteur === "gps") {
      L.push([poser(new THREE.BoxGeometry(.052, .017, .084), .011), noir, "fort"]);                                             // le boîtier
      L.push([poser(new THREE.BoxGeometry(.043, .004, .064).translate(0, .0, .004), .0205), ecran, "fort"]);                    // l'écran
      for (const [z, w] of [[-.014, .03], [.004, .022], [.02, .03]]) L.push([poser(new THREE.BoxGeometry(w, .002, .006).translate(0, 0, z), .0226), "#2E5E70", "fin"]);   // ses chiffres
      L.push([poser(new THREE.BoxGeometry(.012, .005, .006).translate(0, 0, -.038), .019), "#E8483C", "fin"]);                  // le bouton
    } else if (f.compteur === "rond") {   // le compteur à aiguille : son cadran regarde le coureur
      L.push([poser(new THREE.CylinderGeometry(.036, .033, .022, 16), .014), "#C9CED6", "fort"]);
      L.push([poser(new THREE.CylinderGeometry(.03, .03, .004, 16), .0245), "#F2F0E8", "fort"]);
      for (let k = 0; k < 8; k++) { const a = -PI * .75 + k / 7 * PI * 1.5; L.push([poser(new THREE.BoxGeometry(.003, .002, .007).translate(Math.sin(a) * .023, 0, -Math.cos(a) * .023), .027), "#1C1C22", "fin"]); }
      L.push([poser(new THREE.BoxGeometry(.003, .002, .024).translate(.006, 0, -.008).rotateY(-.5), .0275), "#D8283C", "fin"]);   // l'aiguille
    } else if (f.compteur === "banane") {   // une banane, couchée en travers sur la platine, tenue par un élastique
      const g = new THREE.TorusGeometry(.07, .02, 6, 12, PI * .8).rotateZ(PI * .1).translate(0, -.07, 0).rotateX(PI / 2);
      L.push([poser(g, .016), "#F4D34A", "fort"], [poser(new THREE.TorusGeometry(.022, .004, 4, 10).rotateY(PI / 2), .016), "#1C1C22", "fin"]);
      L.push([poser(new THREE.CylinderGeometry(.006, .008, .02, 6).rotateZ(PI / 2).translate(-.072, 0, -.02), .016), "#6A4A22", "fin"]);
    }
  }
  // un bidon le long du segment a → b (rayon du tube rT), du côté de « vers » ; le bouchon au bout tB (fraction de a vers b)
  function bidonSur(L, a, b, rT, vers, t0, tB, c) {
    const d = b.clone().sub(a), lg = d.length(); d.normalize();
    const n = vers.clone().addScaledVector(d, -vers.dot(d)).normalize(), rb = .034, lb = .19, ecart = rT + .006 + rb;
    const sens = tB > t0 ? 1 : -1, m0 = a.clone().addScaledVector(d, lg * t0), p0 = m0.clone().addScaledVector(n, ecart), p1 = p0.clone().addScaledVector(d, lb * sens);
    const ax = d.clone().multiplyScalar(sens);
    L.push([tubeG(p0, p1, rb, rb, 12), "#F2F0E8", "fort", "bidon"]);                                                       // le corps
    L.push([tubeG(p1, p1.clone().addScaledVector(ax, .022), rb * .82, rb * .82, 12), c.cadre, "fort", "bidon"]);           // le bouchon
    L.push([tubeG(p1.clone().addScaledVector(ax, .022), p1.clone().addScaledVector(ax, .036), .009, .006, 8), "#1C1C22", "fort", "bidon"]);   // la tétine
    BIDON = { centre: p0.clone().lerp(p1, .5), axe: ax.clone(), n: n.clone() };   // (lot 2c) d'où le coureur le prend
    for (const k of [.22, .72]) {   // le porte-bidon : deux colliers et leurs vis dans le tube
      const q = p0.clone().addScaledVector(ax, lb * k);
      L.push([tubeG(q.clone().addScaledVector(ax, -.008), q.clone().addScaledVector(ax, .008), rb + .005, rb + .005, 12), "#2A2B30", "fort"]);
      L.push([tubeG(q.clone().addScaledVector(n, -rb), m0.clone().addScaledVector(ax, lb * k).addScaledVector(n, rT * .5), .007, .007, 6), "#2A2B30", "fort"]);
    }
  }
  function extras(Lv, Ld, f, c) {
    const ex = new Set(f.extras || []), B = barreDe(f), gris = "#3A3C44";
    nom("extras");
    if (ex.has("bidon")) {   // le bidon dans son porte-bidon, posé SUR un vrai tube : le tube oblique, ou le tube de selle du col de cygne
      if (f.cadre === "ville") bidonSur(Lv, P(...BB), P(...ST_HAUT), .027 * .85, V3(0, 0, 1), .2, .6, c);
      else bidonSur(Lv, P(...long(HT_HAUT, D_DIR, .11)), P(...BB), (f.cadre === "bmx" ? .034 : f.cadre === "vtt" ? .031 : .027) * 1.12, V3(0, 1, -.3), .5, .2, c);
    }
    const collier = (q, r) => new THREE.TorusGeometry(r + .003, .0035, 5, 10).rotateY(PI / 2).translate(q.x, q.y, q.z);   // un collier serré sur le guidon
    if (ex.has("sonnette")) {   // la sonnette : sur le guidon, à droite, où qu'il soit
      const q = barreEn(f, f.guidon === "chopper" ? -.06 : -.09), r = f.guidon === "chopper" ? .014 : B.r;
      Ld.push([collier(q, r), gris, "fort"], [tubeG(q, q.clone().add(V3(0, r + .012, 0)), .004, .004, 5), gris, "fort"],
        [bouleG(q.clone().add(V3(0, r + .02, 0)), .026, 1, .7, 1, 1), "#E0C24A", "fort"], [boiteG(q.clone().add(V3(-.014, r + .006, -.012)), .006, .004, .016), gris, "fin"]);
    }
    if (ex.has("klaxon")) {   // la trompe : son collier sur le guidon à gauche, la poire derrière, le pavillon vers l'avant, au-dessus de la barre
      const q = barreEn(f, f.guidon === "chopper" ? .075 : .115), r = f.guidon === "chopper" ? .014 : B.r, h = q.clone().add(V3(0, r + .03, 0));
      Ld.push([collier(q, r), gris, "fort"], [tubeG(q, h, .005, .005, 6), gris, "fort"],
        [bouleG(h.clone().add(V3(0, .004, -.05)), .03, 1, 1, 1.1, 1), "#E8483C", "fort"], [tubeG(h.clone().add(V3(0, 0, -.025)), h.clone().add(V3(0, 0, .02)), .008), "#E0C24A", "fort"],
        [new THREE.ConeGeometry(.04, .12, 10, 1, true).rotateX(-PI / 2).translate(h.x, h.y, h.z + .08), "#E0C24A", "fort"]);
    }
    if (ex.has("rubans")) for (const s of [1, -1]) {   // les rubans sortent des bouchons de cintre, au bout du guidon, et flottent vers l'arrière
      const Lg = guidonLigne(f, s), E = Lg[Lg.length - 1], d = E.clone().sub(Lg[Lg.length - 2]).normalize();
      Ld.push([tubeG(E, E.clone().addScaledVector(d, .008), .017, .017, 8), "#1C1C22", "fort"]);
      for (let k = 0; k < 4; k++) { const a = E.clone().addScaledVector(d, .006).add(V3(s * (k - 1.5) * .006, -.004 * k, 0)), b = a.clone().add(V3(s * (k - 1.5) * .02, -.05 - .015 * k, -.13 - .02 * k));
        Ld.push([tubeG(a, b, .0035, .006, 4).applyMatrix4(new THREE.Matrix4()), ["#E9579B", "#F2C230", "#2FA8B8", "#7FD34E"][k], "fin"]); }
    }
    if (ex.has("sacoche")) {
      // La poche se glisse sous les rails, en arrière de la tige.
      const S0=P(SELLE[0]+.03,SELLE[1]), y=f.selle==="confort"?-.092:-.061;
      const boite=(x,h,z,w,t,d,couleur)=>Lv.push([boiteG(S0.clone().add(V3(x,h,z)),w,t,d),couleur,"fort"]);
      const ar=-.093;
      boite(0,y,ar,.093,.067,.108,"#26353F");
      boite(0,y+.024,ar,.097,.012,.111,"#475865");
      boite(0,y-.004,ar-.055,.074,.014,.004,"#E8E7CD");
      boite(0,y-.004,ar-.058,.025,.010,.003,"#D84D37");
      for(const s of [-1,1]){
        const haut=f.selle==="confort"?-.043:0;
        boite(s*.026,(haut+y)/2,-.08,.012,haut-y,.018,"#161D24");
        boite(s*.026,y,-.149,.012,.069,.005,"#161D24");
      }
    }
    if (ex.has("panier")) {   // le panier : devant le guidon et le compteur, le dessus au niveau de la barre (jamais sous les mains), au-dessus du pneu
      const zc = B.u + (f.compteur === "aucun" ? .26 : .3), bas = Math.max(B.v - .15, 2 * R + .035), C0 = V3(0, bas + .075, zc);
      for (const x of [-.09, .09]) Ld.push([tubeG(V3(x, bas, zc - .1), P(...long(HB, D_DIR, .05), x * .4), .006), "#C9CED6", "fin"],
        [tubeG(V3(x * .6, B.v, B.u + B.r), V3(x, bas + .14, zc - .13), .007), "#C9CED6", "fin"]);   // les attaches au guidon et à la fourche
      Ld.push([boiteG(C0, .3, .15, .26), "#C8945A", "fort"], [boiteG(C0.clone().add(V3(0, .075, 0)), .32, .02, .28), "#A8743E", "fort"], [bouleG(C0.clone().add(V3(.04, .1, -.02)), .07, 1, .6, 1, 1), "#E9579B", "fort"]); }
    if (ex.has("fanion")) {   // le fanion : sa hampe part de l'axe arrière et penche vers l'arrière et le dehors (jamais entre la caméra et le dos du coureur)
      const pied = P(AR[0] - .02, AR[1] + .02, -(EC.axeAr + .012)), haut = pied.clone().add(V3(-.24, 1.08, -.42));
      Lv.push([tubeG(pied, haut, .005), "#F2F0E8", "fin"],
        [new THREE.ConeGeometry(.08, .24, 3).rotateZ(-PI / 2).scale(1, 1, .08).translate(0, 0, 0).rotateY(PI / 2).translate(haut.x, haut.y - .09, haut.z - .12), "#F08A2C", "fort"]); }
  }

  /* ---------- (lot 2c) les freins, les câbles, la transmission ---------- */
  const angleUV = (A, B) => Math.atan2(B[1] - A[1], B[0] - A[0]);
  const dUV = a => V3(0, Math.sin(a), Math.cos(a));
  // une boîte tournée dans le plan du vélo : y le long de l'angle a
  const boiteA = (C, w, h, d, a) => new THREE.BoxGeometry(w, h, d).rotateX(PI / 2 - a).translate(C.x, C.y, C.z);
  /* les freins : un étrier sur la jante (pneu fin) ou un disque et son étrier (pneu large, tout-terrain) ; rend où arrive chaque câble
     (repère du vélo). Lv : le cadre ; Ld : la direction ; Lb : ce qui coulisse avec la roue avant */
  function freins(Lv, Ld, Lb, f, c) {
    const fin = {}, noir = "#2A2B30", alu = "#C9CED6", cour = long(HB, D_DIR, .016), AVp = P(...AV), ARp = P(...AR);
    const stp = long(f.cadre === "vtt" ? long(BB, D_SELLE, .42) : ST_HAUT, D_SELLE, -.04);   // le haut des haubans
    const rimX = .014 * Math.sqrt(EC.W / PNEUS.route) + .005;
    nom("freins");
    if (!disques(f)) {
      // l'étrier : son corps au-dessus du pneu, deux bras qui descendent de part et d'autre, les patins contre la jante
      const etrier = (L, C, a) => { const d = dUV(a), rb = R + .028, rp = EC.Rc - EC.W - .012, hw = EC.W + .009, corps = C.clone().addScaledVector(d, rb);
        L.push([boiteA(corps, 2 * hw + .016, .02, .03, a), noir, "fort"], [boiteA(corps.clone().addScaledVector(d, .012), .012, .008, .014, a), alu, "fort"]);
        for (const s of [1, -1]) { const h = C.clone().addScaledVector(d, rp), x0 = V3(s * hw, 0, 0);
          L.push([tubeG(corps.clone().add(x0), h.clone().add(x0), .0045, .0045, 5), noir, "fort"], [tubeG(h.clone().add(x0), h.clone().add(V3(s * rimX, 0, 0)), .0042, .0042, 5), noir, "fort"],
            [boiteA(h.clone().add(V3(s * (rimX - .002), 0, 0)), .006, .012, .032, a + PI / 2), "#1C1C22", "fort"]); }
        return corps.clone().addScaledVector(d, .016); };
      fin.av = etrier(Ld, AVp, angleUV(AV, cour) - .085);
      // derrière : un pont entre les haubans, l'étrier accroché dessous
      const a = angleUV(AR, stp), Ls = Math.hypot(stp[0] - AR[0], stp[1] - AR[1]), t = (R + .028) / Ls, xs = EC.axeAr + (.016 - EC.axeAr) * t, q = ARp.clone().addScaledVector(dUV(a), R + .028);
      Lv.push([tubeG(q.clone().add(V3(-xs, 0, 0)), q.clone().add(V3(xs, 0, 0)), .007, .007, 6), c.cadre, "fort"]);
      fin.ar = etrier(Lv, ARp, a);
    } else {
      // le disque est sur la roue (roue()) ; l'étrier sur son bord, derrière la jambe de fourche (ou entre les bases et les haubans)
      const ac = angleUV(AV, cour), xa = EC.fAxe - .021, ea = AVp.clone().addScaledVector(dUV(ac + .48), .072).add(V3(xa + .004, 0, 0)), La = f.cadre === "vtt" ? Lb : Ld;
      La.push([boiteA(ea, .026, .036, .05, ac + .48 + PI / 2), noir, "fort"], [tubeG(ea.clone().add(V3(.008, 0, 0)), AVp.clone().addScaledVector(dUV(ac), .11).add(V3(EC.fAxe, 0, 0)), .007, .007, 6), noir, "fort"]);
      fin.av = ea.clone().add(V3(.01, .0, 0)).addScaledVector(dUV(ac + .48), .024);
      const ab = angleUV(AR, BB), ah = angleUV(AR, stp), am = (ab + ah) / 2, xr = EC.axeAr - .021, er = ARp.clone().addScaledVector(dUV(am), .074).add(V3(xr + .004, 0, 0));
      const surBase = ARp.clone().addScaledVector(dUV(ab), .1).add(V3(EC.axeAr + (.025 - EC.axeAr) * .1 / EC.bases, 0, 0));
      Lv.push([boiteA(er, .026, .036, .05, am + PI / 2), noir, "fort"], [tubeG(er.clone().add(V3(.008, 0, 0)), surBase, .007, .007, 6), noir, "fort"]);
      fin.ar = er.clone().add(V3(.01, 0, 0)).addScaledVector(dUV(am), .024);
    }
    return fin;
  }
  /* (lot 2e, Kiki, 8/12) plus de câbles de frein ni de dérailleur : « on les voit quasiment pas, ça prend des ressources pour rien, ce sera
     plus joli sans » ; les leviers, les freins et les dérailleurs restent */
  /* la transmission : le dérailleur (sauf le petit costaud), le dérailleur avant (route, tout-terrain), et le tracé de la chaîne
     (le plateau, le pignon, les deux galets) ; rend { tracé, fin du câble du dérailleur } */
  function transmission(Lv, f) {
    const sans = f.cadre === "bmx", deux = deuxPlateaux(f), noir = "#2A2B30", alu = "#B4BAC2";
    const xc = sans ? -(EC.axeAr - .023) : xPignon(SUR);
    // (lot 2d) chaque façon de mettre la chaîne (plateau × pignon) : son tracé ; les galets suivent le pignon (la chape se déplace)
    const plateaux = deux ? [{ r: R_PETIT, x: -EC.plateau + .0065 }, { r: R_CHAINE, x: -EC.plateau }] : [{ r: R_CHAINE, x: -EC.plateau }];
    const pignons = sans ? [{ r: BMX_P + .004, x: xc }] : PIGNONS.map((r, k) => ({ r: r + .004, x: xPignon(k) }));
    const G1 = [AR[0] - .004, AR[1] - .066], G2 = [AR[0] + .016, AR[1] - .14];
    const configs = [];
    for (const pl of plateaux) for (const pg of pignons) { const cs = [{ c: BB, r: pl.r, s: 1, x: pl.x }, { c: AR, r: pg.r, s: 1, x: pg.x }];
      if (!sans) cs.push({ c: G1, r: .019, s: -1, x: pg.x }, { c: G2, r: .019, s: 1, x: pg.x }); configs.push(cs); }
    let der = null;
    nom("transmission");
    if (!sans) {
      const xo = -(EC.axeAr + .014);   // le corps du dérailleur, dehors ; la chape et ses galets sous la cassette (étiquette « chape » : elle suit le pignon)
      Lv.push([boiteG(P(AR[0] - .004, AR[1] - .012, -(EC.axeAr + .008)), .012, .028, .022), noir, "fort"]);
      Lv.push([boiteA(P(AR[0] - .01, AR[1] - .036, xo), .016, .04, .03, PI / 2 + .5), noir, "fort"], [boiteA(P(AR[0] - .016, AR[1] - .03, xo - .004), .006, .024, .012, PI / 2 + .5), alu, "fort"]);
      Lv.push([tubeG(P(AR[0] - .008, AR[1] - .05, xo), P(...G1, xc - .012), .006, .006, 5), noir, "fort", "chape"]);
      const mil = P((G1[0] + G2[0]) / 2, (G1[1] + G2[1]) / 2), aC = angleUV(G1, G2), lC = Math.hypot(G2[0] - G1[0], G2[1] - G1[1]);
      for (const dx of [-.0095, .0095]) Lv.push([boiteA(mil.clone().add(V3(xc + dx, 0, 0)), .003, lC + .04, .03, aC), dx < 0 ? noir : "#3A3C44", "fort", "chape"]);
      for (const G of [G1, G2]) Lv.push([disqueG(P(...G, xc), .016, .007, 12), "#1C1C22", "fort", "chape"], [disqueG(P(...G, xc), .006, .021, 8), alu, "fort", "chape"]);
      der = P(AR[0] - .008, AR[1] - .004, -(EC.axeAr + .016));
      if (f.cadre !== "ville") {   // le dérailleur avant : un collier sur le tube de selle, la chape au-dessus du plateau (étiquette « chapeAv » : elle suit le plateau)
        const q = long(BB, D_SELLE, .128), rT = f.cadre === "vtt" ? .031 : .027;
        Lv.push([tubeG(P(...long(q, D_SELLE, -.012)), P(...long(q, D_SELLE, .012)), rT * .85 + .004, rT * .85 + .004, 10), noir, "fort"]);
        for (const dx of [-.0095, .0095]) Lv.push([boiteA(P(q[0] + .02, BB[1] + R_CHAINE + .012, -EC.plateau + dx), .003, .02, .07, PI / 2 - .12), dx < 0 ? alu : noir, "fort", "chapeAv"]);
        Lv.push([boiteG(P(q[0] + .004, BB[1] + R_CHAINE + .024, (-EC.plateau - rT * .4) / 2), EC.plateau - rT * .4 + .004, .012, .016), noir, "fort"]);
      }
    }
    const defaut = (plateaux.length - 1) * pignons.length + (sans ? 0 : SUR);
    return { configs, defaut, info: { nR: plateaux.length, nP: pignons.length, def: defaut, xs: pignons.map(p => p.x), xr: plateaux.map(p => p.x), rr: plateaux.map(p => p.r) }, der };
  }
  /* la chaîne : son tracé autour des cercles (plateau, pignon, galets ; s = le sens d'enroulement), rééchantillonné tous les 2 mm, puis
     des maillons (deux flasques, alternés clair et sombre) qui avancent le long du tracé : maj(d) = les mètres de chaîne passés */
  function trace(cercles) {
    const pts = [], n = cercles.length, tan = (A, B) => {   // la tangente qui quitte A et rejoint B en respectant leurs sens
      const ra = A.s * A.r, rb = B.s * B.r, du = B.c[0] - A.c[0], dv = B.c[1] - A.c[1], L = Math.hypot(du, dv), k = (ra - rb) / L, h = Math.sqrt(Math.max(0, 1 - k * k));
      let best = null;
      for (const sg of [1, -1]) { const nu = k * du / L - sg * h * dv / L, nv = k * dv / L + sg * h * du / L, pa = [A.c[0] + ra * nu, A.c[1] + ra * nv], pb = [B.c[0] + rb * nu, B.c[1] + rb * nv];
        const vu = -(pa[1] - A.c[1]) * A.s, vv = (pa[0] - A.c[0]) * A.s, ok = vu * (pb[0] - pa[0]) + vv * (pb[1] - pa[1]);
        if (!best || ok > best.ok) best = { ok, pa, pb }; }
      return best; };
    const T = cercles.map((A, i) => tan(A, cercles[(i + 1) % n]));
    for (let i = 0; i < n; i++) {
      const A = cercles[i], arr = T[(i - 1 + n) % n].pb, dep = T[i].pa, a0 = Math.atan2(arr[1] - A.c[1], arr[0] - A.c[0]), a1 = Math.atan2(dep[1] - A.c[1], dep[0] - A.c[0]);
      let da = (a1 - a0) * A.s; da = ((da % (2 * PI)) + 2 * PI) % (2 * PI);
      const m = Math.max(2, Math.ceil(da * A.r / .003));
      for (let k = 0; k <= m; k++) { const a = a0 + A.s * da * k / m; pts.push([A.c[0] + A.r * Math.cos(a), A.c[1] + A.r * Math.sin(a)]); }
    }
    // la largeur : la chaîne va de la ligne du plateau à celle du pignon (selon la position le long du vélo)
    const xr = cercles[0].x, xp = cercles[1].x, xDe = u => xr + (xp - xr) * Math.max(0, Math.min(1, (BB[0] - u) / (BB[0] - AR[0])));
    const cum = [0]; for (let i = 1; i <= pts.length; i++) { const a = pts[i - 1], b = pts[i % pts.length]; cum.push(cum[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
    const L = cum[cum.length - 1], ds = .002, N = Math.ceil(L / ds), tab = new Float32Array(N * 3);
    for (let k = 0, j = 0; k < N; k++) { const s = k * L / N; while (cum[j + 1] < s) j++; const a = pts[j], b = pts[(j + 1) % pts.length], t = (s - cum[j]) / Math.max(1e-9, cum[j + 1] - cum[j]);
      const u = a[0] + (b[0] - a[0]) * t; tab[k * 3] = u; tab[k * 3 + 1] = a[1] + (b[1] - a[1]) * t; tab[k * 3 + 2] = xDe(u); }
    return { tab, N, L };
  }
  function chaine(tr, CP) {
    const tabs = tr.configs.map(trace), L = tabs[tr.defaut].L;
    const lien = Math.round(L / .0254), pas = L / lien, nv = lien * 8, pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), col = new Float32Array(nv * 3), idx = [];
    const c1 = couleur("#8E949C"), c2 = couleur("#3E4148");
    for (let i = 0; i < lien; i++) for (let f2 = 0; f2 < 2; f2++) { const b = (i * 2 + f2) * 4, k = i % 2 ? c2 : c1;
      for (let q = 0; q < 4; q++) { nor[(b + q) * 3] = f2 ? 1 : -1; col[(b + q) * 3] = k.r; col[(b + q) * 3 + 1] = k.g; col[(b + q) * 3 + 2] = k.b; }
      idx.push(b, b + 1, b + 2, b, b + 2, b + 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
    g.setAttribute("color", new THREE.BufferAttribute(col, 3)); g.setAttribute("motif", new THREE.BufferAttribute(new Float32Array(nv), 1)); g.setIndex(idx);
    const D = { tabs, lien, def: tr.defaut }; CHAINES.set(g.uuid, D); majChaine(g, D, 0);
    const maj = d => majChaine(g, D, d);
    const m = new THREE.Mesh(g, CP ? CP.materiauRigide(1) : new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
    m.name = "chaine"; m.frustumCulled = false; m.userData.maj = maj; m.userData.longueur = L; m.userData.triangles = idx.length / 3;
    return m;
  }

  // les maillons à leur place quand d mètres de chaîne sont passés (écrit dans les positions de la géométrie g)
  const CHAINES = new Map(), A0 = [0, 0, 0], B0 = [0, 0, 0], PROPRES = new WeakSet();
  // (lot 2d) a, b : deux tracés (plateau × pignon), t : où en est le passage de l'un à l'autre (la chaîne glisse d'un pignon au suivant)
  const A1 = [0, 0, 0], B1 = [0, 0, 0];
  function majChaine(g, D, d, a, b, t) {
    const lien = D.lien, pos = g.attributes.position.array, e = .0045, TA = D.tabs[a == null ? D.def : a], TB = D.tabs[b == null ? (a == null ? D.def : a) : b], k = t || 0;
    const P3 = (T, s, o) => { const L = T.L; s = ((s % L) + L) % L; const j = Math.min(T.N - 1, Math.floor(s / L * T.N)) * 3; o[0] = T.tab[j]; o[1] = T.tab[j + 1]; o[2] = T.tab[j + 2]; return o; };
    const pA = TA.L / lien, pB = TB.L / lien;
    for (let i = 0; i < lien; i++) { P3(TA, i * pA - d - pA * .47, A0); P3(TA, i * pA - d + pA * .47, B0);
      if (k > 0) { P3(TB, i * pB - d - pB * .47, A1); P3(TB, i * pB - d + pB * .47, B1); for (let q = 0; q < 3; q++) { A0[q] += (A1[q] - A0[q]) * k; B0[q] += (B1[q] - B0[q]) * k; } }
      const tu = B0[0] - A0[0], tv = B0[1] - A0[1], l = Math.hypot(tu, tv) || 1, nu = -tv / l * e, nvv = tu / l * e;
      for (let f2 = 0; f2 < 2; f2++) { const b = (i * 2 + f2) * 12, dx = f2 ? .0042 : -.0042;
        for (let q = 0; q < 4; q++) { const p = q === 0 || q === 3 ? A0 : B0, sg = q < 2 ? 1 : -1; pos[b + q * 3] = p[2] + dx; pos[b + q * 3 + 1] = p[1] + nvv * sg; pos[b + q * 3 + 2] = p[0] + nu * sg; } } }
    g.attributes.position.needsUpdate = true;
  }
  /* la chaîne d'un vélo cloné (SkeletonUtils.clone partage la géométrie et perd les fonctions) : sa propre géométrie, et la fonction qui
     fait avancer ses maillons ; rend null si ce n'est pas une chaîne de VeloPop */
  function lienChaine(m) {
    const D = m && CHAINES.get(m.geometry.uuid); if (!D) return null;
    if (!PROPRES.has(m)) { const g2 = m.geometry.clone(); CHAINES.set(g2.uuid, D); m.geometry = g2; PROPRES.add(m); }
    return (d, a, b, t) => majChaine(m.geometry, D, d, a, b, t);
  }

  /* ---------- le contrôle : aucun tube ne touche un pneu ni le plateau (tous les tubes notés sont dans le repère du vélo, guidon droit) ---------- */
  function contacts(notes) {
    const out = [], roues = [["avant", P(...AV)], ["arrière", P(...AR)]];
    for (const t of notes) {
      let pire = null;
      for (let i = 0; i <= 16; i++) { const q = t.A.clone().lerp(t.B, i / 16);
        for (const [nom, C] of roues) { const rho = Math.hypot(q.y - C.y, q.z - C.z), d = Math.hypot(rho - EC.Rc, q.x - C.x) - EC.W - t.r;
          if (d < .0003 && (!pire || d < pire.d)) pire = { piece: t.nom, contre: "pneu " + nom, d: +d.toFixed(4), bb: +Math.hypot(q.y - BB[1], q.z - BB[0]).toFixed(3), x: +q.x.toFixed(3) }; }
        if (q.x < 0) { const rho = Math.hypot(q.y - BB[1], q.z - BB[0]), d = Math.hypot(rho - .095, q.x + EC.plateau) - .009 - t.r;
          if (d < .0003 && (!pire || d < pire.d)) pire = { piece: t.nom, contre: "plateau", d: +d.toFixed(4) }; }
      }
      if (pire) out.push(pire);
    }
    return out;
  }

  /* ---------- l'assemblage : os, accroches, maillages ---------- */
  function fabriquer(fiche = {}, CP) {
    const f = Object.assign({}, FICHE_DEFAUT, fiche), c = Object.assign({}, FICHE_DEFAUT.couleurs, fiche.couleurs || {});
    if (!PIECES.selle.choix[f.selle]) f.selle = FICHE_DEFAUT.selle;   // (lot 2e) une selle retirée (banane, licorne) gardée sur l'appareil : la selle de course
    EC = ecarts(f); AR = arDe(EC.bases); CK = cockpit(f); HB = long(HT_HAUT, D_DIR, douille(f)); BIDON = null;   // la géométrie qui dépend de la fiche (pneus, position, cadre)
    const racine = new THREE.Group(), os = {};
    const bone = (nom, posMonde, parent) => { const b = new THREE.Bone(); b.name = nom; b.userData.monde = posMonde.clone();
      b.position.copy(parent ? posMonde.clone().sub(parent.userData.monde) : posMonde); (parent || racine).add(b); os[nom] = b; return b; };
    const velo = bone("velo", V3(0, 0, 0)), dir = bone("direction", P(...HB), velo);
    // (lot 2c) la roue avant pend à « fourche_bas », qui coulisse le long de l'axe de direction (la fourche suspendue s'enfonce : Coureur.poser)
    const fb = bone("fourche_bas", P(...AV), dir); fb.userData.axe = V3(0, -D_DIR[1], -D_DIR[0]); fb.userData.course = f.cadre === "vtt" ? COURSE : 0;
    bone("roue_av", P(...AV), fb); bone("roue_ar", P(...AR), velo); const pe = bone("pedalier", P(...BB), velo);
    for (const [s, n] of [[1, "pedale_l"], [-1, "pedale_r"]]) { const b = bone(n, P(BB[0], BB[1] + (s > 0 ? -MANIV : MANIV), s * .13), pe); bone("appui_" + n.slice(-1), b.userData.monde.clone().add(V3(0, .012, 0)), b); }
    bone("selle", P(SELLE[0] - .015, SELLE[1] + .005), velo);
    // les pièces, chacune dans le repère de son os
    const parOs = { velo: [], direction: [], fourche_bas: [], roue_av: [], roue_ar: [], pedalier: [], pedale_l: [], pedale_r: [] };
    const notes = []; NOTE = notes;   // les tubes du cadre et du guidon sont notés pour le contrôle (pas les roues ni le pédalier)
    cadre(parOs.velo, f, c); nom("selle"); selle(parOs.velo, f, c);
    const acc = direction(parOs.direction, f, c, parOs.fourche_bas); nom("compteur"); compteur(parOs.direction, f, c); extras(parOs.velo, parOs.direction, f, c);
    freins(parOs.velo, parOs.direction, parOs.fourche_bas, f, c); const tr = transmission(parOs.velo, f);
    NOTE = null;
    for (const [s, k] of [[1, "l"], [-1, "r"]]) { const a = acc(s), dm = dosMains(f, s);
      for (const m of ["cocotte", "cintre", "bas"]) bone(m + "_" + k, P(a[m][0], a[m][1], a[m][2]), dir).userData.dos = dm[m]; }
    roue(parOs.roue_av, f, c, V3(0, 0, 0), true); roue(parOs.roue_ar, f, c, V3(0, 0, 0), false);
    pedalier(parOs.pedalier, f, c); pedale(parOs.pedale_l, 1); pedale(parOs.pedale_r, -1);
    let triangles = 0;
    for (const n in parOs) {
      const b = os[n], o = b.userData.monde, parMat = {};
      // les pièces sont écrites dans le repère du vélo (direction : idem) ; les roues, le pédalier et les pédales autour de leur centre
      const local = ["roue_av", "roue_ar", "pedalier", "pedale_l", "pedale_r"].includes(n);
      // (lot 2c) une pièce peut porter une étiquette (rayons, voile, auto, plate, bidon) : un maillage à part, qu'on montre, cache ou déplace
      for (const [g, hex, mat, tag] of parOs[n]) { const gg = peint(g, hex); if (!local) gg.translate(-o.x, -o.y, -o.z); // 14K bis. La jante et le moyeu partagent le même shader opaque en BD.
        // Garder les pneus déformables, rayons, voiles et pièces mobiles indépendants.
        const jante = f.regrouperJantes && !CP && !tag && mat==="fin" && (n==="roue_av" || n==="roue_ar");
        const k = (jante ? "fort" : mat) + "|" + (tag || ""); (parMat[k] = parMat[k] || []).push(gg); }
      for (const k in parMat) { const [mat, tag] = k.split("|"), geo = THREE.BufferGeometryUtils.mergeBufferGeometries(parMat[k]);
        const voile = mat === "voile", mt = voile ? new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide })
          : CP ? CP.materiauRigide(mat === "fin" ? .25 : 1) : new THREE.MeshLambertMaterial({ vertexColors: true });
        const m = new THREE.Mesh(geo, mt); m.name = "piece_" + mat + (tag ? "_" + tag : ""); m.frustumCulled = false; b.add(m);
        if (tag) m.userData.tag = tag;
        if (tag === "pneu") { m.userData.R = R; m.userData.ecrase = .004 + .006 * Math.max(0, Math.min(1, (EC.W - PNEUS.route) / (PNEUS.vtt - PNEUS.route))); }   // (lot 2d) de 4 mm (route) à 1 cm (VTT)
        if (voile) { m.userData.voile = true; m.visible = false; m.renderOrder = 2; }
        if (tag === "plate") m.visible = false;   // les pédales automatiques par défaut (Figurine.habiller choisit selon les chaussures)
        if (tag === "bidon" && BIDON) m.userData.bidon = { centre: BIDON.centre.clone().sub(o), axe: BIDON.axe.clone(), n: BIDON.n.clone() };
        if (m.visible) triangles += geo.attributes.position.count / 3; }
    }
    // la chaîne : un maillage qui bouge (ses maillons avancent avec le pédalier)
    const ch = chaine(tr, CP); ch.userData.chaine = tr.info; os.velo.add(ch); triangles += ch.userData.triangles;
    if(f.compteur!=="aucun"){
      const B=barreDe(f);
      racine.userData.centreCompteur=V3(0,B.v+.032,B.u+.070).sub(dir.position).toArray();
    }
    racine.userData.triangles = Math.round(triangles); racine.userData.fiche = f; racine.userData.contacts = contacts(notes);
    return { scene: racine, animations: [] };
  }
  return { fabriquer, lienChaine, PIECES, COULEURS, FICHE_DEFAUT };
})();
