/* velo/jeu/velopop.js — le vélo d'Échappée Belle dans le style BD pop, fabriqué par le code, pièce par pièce (5/12).
   Kiki (5/12) : le vélo réaliste aux 20 rayons se noyait dans l'encre ; il veut un vélo « un peu moins réaliste mais avec du
   caractère », comme celui de Pathetico, et surtout ENTIÈREMENT personnalisable : roues, rayons, pneus, selle, guidon, compteur,
   valves… des pièces à gagner, des plus sages aux plus folles.

   Un vélo = une fiche { cadre, roues, pneus, selle, guidon, compteur, valves, extras: [...], couleurs } (voir PIECES et FICHE_DEFAUT).
   VeloPop.fabriquer(fiche, CP) rend { scene } : la même forme que le vélo glTF de l'atelier (os nommés « velo », « direction »,
   « roue_av », « roue_ar », « pedalier », « pedale_l/r » et les accroches « selle », « cocotte_l/r », « cintre_l/r », « bas_l/r »,
   « appui_l/r »), donc Coureur.equipage({ velo: VeloPop.fabriquer(…) }) pose le coureur dessus sans rien changer à ses mouvements.
   Les pièces sont des maillages rigides accrochés aux os, en deux matériaux du cel shading du coureur : « fort » (encre pleine : le
   cadre, les roues, le guidon) et « fin » (encre légère : rayons, câbles, valves), pour que l'encre dessine le vélo sans le noyer.
   Géométrie : celle du vélo de route de l'atelier (velo/atelier/velo.py), repère three : x = la gauche du coureur, y = haut, z = l'avant. */
"use strict";
window.VeloPop = (function () {
  const PI = Math.PI, V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  /* ---------- la géométrie (en mètres ; u vers l'avant, v vers le haut, comme velo.py) ---------- */
  const R = .336, BB = [0, R - .07], arDe = lb => [-Math.sqrt(lb ** 2 - .07 ** 2), R];
  let AR = arDe(.408), CK = null, EC = null;   // l'axe arrière, le poste de pilotage et les écartements : posés par fabriquer() selon la fiche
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
  const pneuDe = f => PNEUS[f.largeur] || PNEUS.route;
  /* l'écartement de la fourche et des bases selon le pneu (le pneu fait 2 × rt de large) */
  function ecarts(f) { const W = pneuDe(f), plus = W - PNEUS.route;
    return { W, Rc: R + .002 - W, couronne: .03 + plus, fMilieu: .052 + plus, fAxe: .055 + plus, axeAr: .06 + plus,
      bases: .424 + plus * 2.6 + (f.cadre === "bmx" ? .006 : f.cadre === "vtt" ? .008 : 0), plateau: .066 + plus * .8 }; }
  /* le contrôle : chaque tube posé est noté (os, extrémités, rayons) pour vérifier que rien ne touche un pneu (VeloPop.controler) */
  let NOTE = null;

  /* ---------- le catalogue des pièces (nom affiché, et « gagner » : comment on l'obtient, à décider avec Kiki) ---------- */
  const PIECES = {
    cadre: { nom: "Cadre", choix: { route: "Route", ville: "Col de cygne", bmx: "Petit costaud", vtt: "Tout-terrain" } },
    roues: { nom: "Roues", choix: { batons3: "Trois bâtons", branches5: "Cinq branches", pleine: "Lenticulaires", rayons: "Rayons", etoile: "Étoile" } },
    pneus: { nom: "Pneus", choix: { noir: "Noirs", creme: "Flancs crème", couleur: "De couleur", crampons: "À crampons" } },
    largeur: { nom: "Largeur des pneus", choix: { route: "Fins (route)", chemin: "Mixtes (chemin)", vtt: "Larges (VTT)" } },
    selle: { nom: "Selle", choix: { course: "Course", confort: "À ressorts", banane: "Banane", licorne: "Licorne" } },
    guidon: { nom: "Guidon", choix: { cintre: "Cintre de route", plat: "Plat", cornes: "Cornes de vache", chopper: "Chopper" } },
    position: { nom: "Position", choix: { course: "Allongée", sport: "Sportive", droite: "Droite" } },
    compteur: { nom: "Compteur", choix: { aucun: "Aucun", gps: "GPS", rond: "À aiguille", banane: "Une banane" } },
    valves: { nom: "Valves", choix: { simple: "Simples", etoile: "Étoiles", de: "Dés", cerise: "Cerises", crane: "Têtes de mort" } },
    extras: { nom: "Petits plus", plusieurs: true, choix: { bidon: "Bidon", sonnette: "Sonnette", fanion: "Fanion", rubans: "Rubans", klaxon: "Trompe", panier: "Panier" } },
  };
  const COULEURS = ["#E8483C", "#F2C230", "#2FA8B8", "#3A63C8", "#1E2B48", "#2B9A5E", "#E9579B", "#8A5CD0", "#F2F0E8", "#1C1C22", "#F08A2C", "#7FD34E"];
  const FICHE_DEFAUT = { cadre: "route", roues: "batons3", pneus: "creme", largeur: "route", selle: "course", guidon: "cintre", position: "sport", compteur: "gps", valves: "simple",
    extras: ["bidon"], couleurs: { cadre: "#E8483C", cadre2: "#F2F0E8", jante: "#1C1C22", selle: "#F2F0E8", guidoline: "#F2F0E8", pneu: "#F2C230" } };

  /* ---------- outils : des géométries peintes (couleur par sommet), posées puis fusionnées par os et par matériau ---------- */
  const couleur = h => new THREE.Color(h);
  function peint(g, hex) {
    g = g.index ? g.toNonIndexed() : g; if (g.attributes.uv) g.deleteAttribute("uv"); if (g.attributes.uv2) g.deleteAttribute("uv2");
    const c = couleur(hex), n = g.attributes.position.count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
    g.setAttribute("color", new THREE.BufferAttribute(a, 3)); g.setAttribute("motif", new THREE.BufferAttribute(new Float32Array(n), 1));
    g.computeVertexNormals(); return g;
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
  const anneauG = (C, Rr, r, n = 24, k = 6) => new THREE.TorusGeometry(Rr, r, k, n).rotateY(PI / 2).translate(C.x, C.y, C.z);   // dans le plan du vélo
  const disqueG = (C, r, e, n = 24) => new THREE.CylinderGeometry(r, r, e, n).rotateZ(PI / 2).translate(C.x, C.y, C.z);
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
    const ht0 = P(...HT_HAUT), ht1 = P(...HT_BAS), bb = P(...BB);
    // le tout-terrain (8/12) : tube horizontal plongeant (il rejoint le tube de selle plus bas : on enjambe mieux), tubes plus gros, douille conique
    const stJ = vtt ? long(BB, D_SELLE, .42) : ST_HAUT, st = P(...stJ);
    nom("cadre");
    L.push([tubeG(ht1, ht0, vtt ? .035 : .03, vtt ? .031 : .03, 10), C1, "fort"]);                                         // la douille
    if (f.cadre === "ville") {   // le col de cygne : un grand tube courbe, pas de tube horizontal
      chemin(L, courbe([P(...long(HT_HAUT, D_DIR, .03)), P(.262, .58), P(.17, .34), P(.07, .27), P(BB[0] + .02, BB[1] + .01)], 9), r * 1.1, C1);   // bas, pour enjamber
      chemin(L, courbe([P(...long(HT_HAUT, D_DIR, .12)), P(.24, .48), P(.15, .29), P(BB[0] + .05, BB[1] - .01)], 7), r * .75, C1);
    } else {
      L.push([tubeG(P(...long(HT_HAUT, D_DIR, .03)), st, r * .9), C1, "fort"]);                          // tube horizontal
      L.push([tubeG(P(...long(HT_HAUT, D_DIR, .11)), bb, r * 1.05, r * 1.15), C1, "fort"]);            // tube oblique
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
  function selle(L, f, c) {
    const S0 = P(SELLE[0], SELLE[1]), C = c.selle;
    if (f.selle === "confort") {   // large, à ressorts
      L.push([bouleG(S0.clone().add(V3(0, .02, -.02)), .12, 1.1, .32, 1.05, 2), C, "fort"], [bouleG(S0.clone().add(V3(0, .02, .1)), .06, .9, .3, 1.4, 1), C, "fort"]);
      for (const s of [1, -1]) for (let k = 0; k < 4; k++) L.push([anneauG(S0.clone().add(V3(s * .06, -.025 - k * .018, -.07)), .018, .005, 8, 3).rotateY(PI / 2), "#B8BCC4", "fin"]);
    } else if (f.selle === "banane") {   // la selle banane des vélos d'enfants, avec son dosseret
      L.push([bouleG(S0.clone().add(V3(0, .02, -.08)), .2, .38, .2, 1, 2), C, "fort"], [tubeG(S0.clone().add(V3(0, 0, -.25)), S0.clone().add(V3(0, .3, -.33)), .012), "#C9CED6", "fin"],
        [bouleG(S0.clone().add(V3(0, .3, -.33)), .02), "#C9CED6", "fin"]);
    } else if (f.selle === "licorne") {   // une selle-licorne : la tête devant, la crinière, la corne dorée
      L.push([bouleG(S0.clone().add(V3(0, .02, 0)), .14, .5, .25, 1, 2), "#FFFFFF", "fort"], [bouleG(S0.clone().add(V3(0, .1, .15)), .065, .8, 1, 1.3, 1), "#FFFFFF", "fort"],
        [new THREE.ConeGeometry(.018, .11, 6).rotateX(.6).translate(S0.x, S0.y + .18, S0.z + .2), "#F2C230", "fort"]);
      for (let k = 0; k < 4; k++) L.push([bouleG(S0.clone().add(V3(0, .1 - k * .02, .08 - k * .05)), .028, 1, 1, 1, 0), ["#E9579B", "#8A5CD0", "#2FA8B8", "#F2C230"][k], "fort"]);
    } else {   // la selle de course : longue, fine
      L.push([bouleG(S0.clone().add(V3(0, .012, .0)), .14, .44, .14, 1, 2), C, "fort"]);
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
  function direction(L, f, c) {   // fourche, potence, guidon ; rend les accroches des mains (repère du vélo)
    const C1 = c.cadre, cour = long(HT_BAS, D_DIR, .016), noir = "#25262B", gd = c.guidoline;
    nom("fourche");
    if (f.cadre === "vtt") {   // la fourche suspendue : des fourreaux clairs qui plongent dans des jambes sombres, parallèles à la douille
      const Lf = (cour[1] - AV[1]) / -D_DIR[1], top = [AV[0] - D_DIR[0] * Lf, cour[1]], x = EC.fAxe, tete = .3;
      L.push([boiteG(P((cour[0] + top[0]) / 2, cour[1] + .004, 0), 2 * x + .03, .03, top[0] - cour[0] + .05), C1, "fort"]);   // le té de fourche
      for (const s of [1, -1]) { const a = P(top[0], top[1], s * x), b = P(AV[0], AV[1], s * x), m = a.clone().lerp(b, tete);
        L.push([tubeG(a, m.clone().lerp(b, .08), .0155, .0155, 10), "#D8DCE2", "fort"]);                      // le fourreau (le tube qui coulisse)
        L.push([tubeG(m, b, .021, .019, 10), "#2A2B30", "fort"], [bouleG(m, .022, 1, .5, 1, 1), "#2A2B30", "fort"]);   // la jambe, son joint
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
  function roue(L, f, c, Cc, avant) {   // pneu, jante, rayons (selon la fiche), moyeu, valve ; Cc = le centre (repère de l'os : 0)
    const pneu = f.pneus === "couleur" ? c.pneu : "#1D1D22", jante = c.jante, W = EC.W, Rc = EC.Rc, k = W / PNEUS.route;
    L.push([anneauG(Cc, Rc, W, 28, k > 1.5 ? 8 : 6), pneu, "fort"]);
    if (f.pneus === "creme") L.push([anneauG(Cc, Rc - W, .7 * W, 28, 5), "#EFE2C2", "fort"]);
    if (f.pneus === "crampons") {   // les crampons : plus gros et sur trois rangs quand le pneu est large
      const n = k > 1.5 ? 32 : 28;
      for (let i = 0; i < n; i++) { const a = i / n * PI * 2, ca = Math.cos(a), sa = Math.sin(a);
        L.push([boiteG(Cc.clone().add(V3(0, sa * (R - .001), ca * (R - .001))), W * 2.33 * (k > 1.5 ? .55 : 1), .016, .016), "#1D1D22", "fort"]);
        if (k > 1.2) { const s = i % 2 ? 1 : -1, rr = Rc + W * .7, g = new THREE.BoxGeometry(W * .55, .015, .017).rotateZ(s * .75).rotateX(-a + PI / 2);
          L.push([g.translate(Cc.x + s * W * .72, Cc.y + sa * rr, Cc.z + ca * rr), "#1D1D22", "fort"]); }
      }
    }
    const rj = Rc - W - .016, sx = Math.sqrt(k), axe = avant ? EC.fAxe : EC.axeAr, mw = Math.max(.1, 2 * (axe - .012));
    L.push([anneauG(Cc, rj, .014, 28, 5).scale(sx, 1, 1), jante, "fort"], [disqueG(Cc, .028, mw, 10), "#C9CED6", "fort"]);
    if (f.roues === "pleine") { L.push([disqueG(Cc, rj, .03, 28), jante, "fort"], [disqueG(Cc, rj * .45, .034, 20), c.cadre2, "fort"]); }
    else if (f.roues === "rayons") { for (let k = 0; k < 16; k++) { const a = k / 16 * PI * 2, s = k % 2 ? 1 : -1;
        L.push([tubeG(Cc.clone().add(V3(s * (mw / 2 - .025), Math.sin(a) * .02, Math.cos(a) * .02)), Cc.clone().add(V3(0, Math.sin(a + .2) * rj, Math.cos(a + .2) * rj)), .0035, .0035, 4), "#B8BCC4", "fin"]); } }
    else { const n = f.roues === "branches5" ? 5 : f.roues === "etoile" ? 5 : 3, e = f.roues === "batons3" ? .03 : .016;
      for (let k = 0; k < n; k++) { const a = k / n * PI * 2 + .3, d = V3(0, Math.sin(a), Math.cos(a));
        if (f.roues === "etoile") {   // une étoile : chaque branche va du moyeu à une pointe, puis revient à la jante entre deux pointes
          const a2 = a + PI / n, p1 = Cc.clone().addScaledVector(d, rj), p2 = Cc.clone().addScaledVector(V3(0, Math.sin(a2), Math.cos(a2)), rj * .45);
          L.push([tubeG(p2, p1, .011), c.cadre2, "fort"], [tubeG(p1, Cc.clone().addScaledVector(V3(0, Math.sin(a - PI / n), Math.cos(a - PI / n)), rj * .45), .011), c.cadre2, "fort"]);
        } else L.push([tubeG(Cc.clone().addScaledVector(d, .03), Cc.clone().addScaledVector(d, rj - .01), e * .9, e * 1.3, 6).scale(1, 1, 1), jante, "fort"]);
      }
      if (f.roues === "batons3") for (const L2 of L.slice(-3)) L2[0].applyMatrix4(new THREE.Matrix4().makeScale(.6, 1, 1));   // des bâtons plats
    }
    // la valve, sur la jante (sa coiffe selon la fiche)
    const pv = Cc.clone().add(V3(0, -(rj - .01), 0));
    L.push([tubeG(pv, pv.clone().add(V3(0, .035, 0)), .004, .004, 5), "#C9CED6", "fin"]);
    const tv = pv.clone().add(V3(0, .045, 0));
    if (f.valves === "etoile") L.push([bouleG(tv, .016, .6, 1, 1, 0), "#F2C230", "fort"]);
    else if (f.valves === "de") L.push([boiteG(tv, .022, .022, .022), "#F2F0E8", "fort"]);
    else if (f.valves === "cerise") L.push([bouleG(tv.clone().add(V3(0, -.005, .012)), .012), "#D8283C", "fort"], [bouleG(tv.clone().add(V3(0, -.008, -.01)), .012), "#D8283C", "fort"], [tubeG(tv, tv.clone().add(V3(0, .02, 0)), .002), "#3A8A3A", "fin"]);
    else if (f.valves === "crane") L.push([bouleG(tv, .014, 1, 1.05, 1, 1), "#F2F0E8", "fort"], [bouleG(tv.clone().add(V3(0, -.012, 0)), .008, 1.2, .6, 1, 0), "#F2F0E8", "fort"]);
    else L.push([tubeG(pv.clone().add(V3(0, .035, 0)), tv, .006, .006, 6), "#1C1C22", "fin"]);
  }
  function pedalier(L, f, c) {   // plateau et manivelles (l'os « pedalier » est au boîtier : centre 0) ; le plateau s'écarte avec les bases
    const xp = -EC.plateau;
    L.push([anneauG(V3(xp, 0, 0), .095, .009, 24, 4), "#C9CED6", "fort"], [disqueG(V3(xp, 0, 0), .05, .012, 12), "#25262B", "fort"]);
    for (const s of [1, -1]) L.push([tubeG(V3(s * Math.max(.07, -xp + .01), 0, 0), V3(s * .085, s > 0 ? -MANIV : MANIV, 0), .016, .011, 6), "#25262B", "fort"]);
  }
  const pedale = (L, s) => L.push([boiteG(V3(s * .03, 0, 0), .07, .02, .09), "#25262B", "fort"], [tubeG(V3(-s * .015, 0, 0), V3(s * .01, 0, 0), .006), "#C9CED6", "fin"]);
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
    if (f.compteur === "gps") {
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
    L.push([tubeG(p0, p1, rb, rb, 12), "#F2F0E8", "fort"]);                                                       // le corps
    L.push([tubeG(p1, p1.clone().addScaledVector(ax, .022), rb * .82, rb * .82, 12), c.cadre, "fort"]);           // le bouchon
    L.push([tubeG(p1.clone().addScaledVector(ax, .022), p1.clone().addScaledVector(ax, .036), .009, .006, 8), "#1C1C22", "fort"]);   // la tétine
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
    if (ex.has("panier")) {   // le panier : devant le guidon et le compteur, le dessus au niveau de la barre (jamais sous les mains), au-dessus du pneu
      const zc = B.u + (f.compteur === "aucun" ? .26 : .3), bas = Math.max(B.v - .15, 2 * R + .035), C0 = V3(0, bas + .075, zc);
      for (const x of [-.09, .09]) Ld.push([tubeG(V3(x, bas, zc - .1), P(...long(HT_BAS, D_DIR, .05), x * .4), .006), "#C9CED6", "fin"],
        [tubeG(V3(x * .6, B.v, B.u + B.r), V3(x, bas + .14, zc - .13), .007), "#C9CED6", "fin"]);   // les attaches au guidon et à la fourche
      Ld.push([boiteG(C0, .3, .15, .26), "#C8945A", "fort"], [boiteG(C0.clone().add(V3(0, .075, 0)), .32, .02, .28), "#A8743E", "fort"], [bouleG(C0.clone().add(V3(.04, .1, -.02)), .07, 1, .6, 1, 1), "#E9579B", "fort"]); }
    if (ex.has("fanion")) {   // le fanion : sa hampe part de l'axe arrière et penche vers l'arrière et le dehors (jamais entre la caméra et le dos du coureur)
      const pied = P(AR[0] - .02, AR[1] + .02, -(EC.axeAr + .012)), haut = pied.clone().add(V3(-.24, 1.08, -.42));
      Lv.push([tubeG(pied, haut, .005), "#F2F0E8", "fin"],
        [new THREE.ConeGeometry(.08, .24, 3).rotateZ(-PI / 2).scale(1, 1, .08).translate(0, 0, 0).rotateY(PI / 2).translate(haut.x, haut.y - .09, haut.z - .12), "#F08A2C", "fort"]); }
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
    EC = ecarts(f); AR = arDe(EC.bases); CK = cockpit(f);   // la géométrie qui dépend de la fiche (pneus, position)
    const racine = new THREE.Group(), os = {};
    const bone = (nom, posMonde, parent) => { const b = new THREE.Bone(); b.name = nom; b.userData.monde = posMonde.clone();
      b.position.copy(parent ? posMonde.clone().sub(parent.userData.monde) : posMonde); (parent || racine).add(b); os[nom] = b; return b; };
    const velo = bone("velo", V3(0, 0, 0)), dir = bone("direction", P(...HT_BAS), velo);
    bone("roue_av", P(...AV), dir); bone("roue_ar", P(...AR), velo); const pe = bone("pedalier", P(...BB), velo);
    for (const [s, n] of [[1, "pedale_l"], [-1, "pedale_r"]]) { const b = bone(n, P(BB[0], BB[1] + (s > 0 ? -MANIV : MANIV), s * .13), pe); bone("appui_" + n.slice(-1), b.userData.monde.clone().add(V3(0, .012, 0)), b); }
    bone("selle", P(SELLE[0] - .015, SELLE[1] + .005), velo);
    // les pièces, chacune dans le repère de son os
    const parOs = { velo: [], direction: [], roue_av: [], roue_ar: [], pedalier: [], pedale_l: [], pedale_r: [] };
    const notes = []; NOTE = notes;   // les tubes du cadre et du guidon sont notés pour le contrôle (pas les roues ni le pédalier)
    cadre(parOs.velo, f, c); nom("selle"); selle(parOs.velo, f, c);
    const acc = direction(parOs.direction, f, c); nom("compteur"); compteur(parOs.direction, f, c); extras(parOs.velo, parOs.direction, f, c);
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
      for (const [g, hex, mat] of parOs[n]) { const gg = peint(g, hex); if (!local) gg.translate(-o.x, -o.y, -o.z); (parMat[mat] = parMat[mat] || []).push(gg); }
      for (const mat in parMat) { const geo = THREE.BufferGeometryUtils.mergeBufferGeometries(parMat[mat]); triangles += geo.attributes.position.count / 3;
        const m = new THREE.Mesh(geo, CP ? CP.materiauRigide(mat === "fin" ? .25 : 1) : new THREE.MeshLambertMaterial({ vertexColors: true })); m.name = "piece_" + mat; m.frustumCulled = false; b.add(m); }
    }
    racine.userData.triangles = Math.round(triangles); racine.userData.fiche = f; racine.userData.contacts = contacts(notes);
    return { scene: racine, animations: [] };
  }
  return { fabriquer, PIECES, COULEURS, FICHE_DEFAUT };
})();
