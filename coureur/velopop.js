/* velopop.js : le vélo dans le style BD, fabriqué par le code, pièce par pièce (5/12).
   Kiki (5/12) : le vélo réaliste aux 20 rayons se noyait dans l'encre ; il veut un vélo « un peu moins réaliste mais avec du
   caractère », et surtout ENTIÈREMENT personnalisable : cadre, roues, pneus, selle, guidon, compteur. Les pièces gag (guidon de chopper, banane, rubans, trompe,
   panier, fanion, valves en têtes de mort) ont été retirées le 23/12 : faites trop vite. Les prochaines une par une, jolies, sous le poids limite
   (tests/poids.py) et montrées à Kiki avant.

   Un vélo = une fiche { cadre, roues, pneus, selle, guidon, compteur, extras: [...], couleurs } (voir PIECES et FICHE_DEFAUT).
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
  /* le socle (chantier du garage) : la selle, les pédales et le guidon ne bougent JAMAIS (le coureur non plus) ; tout le reste se mesure à partir d'eux.
     Chaque roue a sa taille (TAILLES), et le bas de la direction suit : rien n'est écrit pour une roue de 33,6 cm. */
  const GRANDE = .336, PETITE = .254, BB = [0, GRANDE - .07];
  const TAILLES = { grandes: [GRANDE, GRANDE], petites: [PETITE, PETITE], devant: [GRANDE, PETITE], derriere: [PETITE, GRANDE] };   // [avant, arrière] : le rayon, pneu compris
  const arDe = (lb, R) => [-Math.sqrt(lb ** 2 - (BB[1] - R) ** 2), R];   // l'axe arrière, au bout de bases de longueur lb
  // les réglages du vélo en cours, posés par fabriquer() selon la fiche : les axes, les roues, le poste de pilotage, les écartements, le bas de la douille, l'angle de la direction
  let AR = null, AV = null, ROUES = null, CK = null, EC = null, HB = null, D_DIR = null, UP = null;
  const D_SELLE = [-Math.cos(73.5 * PI / 180), Math.sin(73.5 * PI / 180)], dirDe = a => [Math.cos(a * PI / 180), -Math.sin(a * PI / 180)], D73 = dirDe(73);
  const long = (o, d, l) => [o[0] + d[0] * l, o[1] + d[1] * l];
  const HT_HAUT = [BB[0] + .383, BB[1] + .56];
  /* l'avant : l'angle de la direction, la chasse, la course de la suspension, et où sont les roues (x) */
  const AVANTS = { fine: {}, ancienne: { chasse: .055 }, suspendue: { course: .025, disques: true }, chopper: { angle: 60, chasse: .03, disques: true } };
  const modele = f => CADRES_VELO[f.cadre] || {};   // ce que le cadre décide (cadres.js)
  const avantDe = f => f.avant && f.avant !== "cadre" ? f.avant : modele(f).avant || "fine";   // « cadre » : la fourche qui va avec le cadre
  const axeAvant = (R, A) => { const [c, s] = dirDe(A.angle || 73); return [HT_HAUT[0] + (HT_HAUT[1] - R) / -s * c + (A.chasse || .045) / -s, R]; };
  const ST_HAUT = long(BB, D_SELLE, .5), SELLE = long(BB, D_SELLE, .725), UP73 = [-D73[0], -D73[1]];
  const POT0 = long(HT_HAUT, UP73, .035), CINTRE = [POT0[0] + .0895, POT0[1] + .0006], MANIV = .1725;
  const P = (u, v, x = 0) => V3(x, v, u);   // un point du plan du vélo → three
  /* (8/12, lot 2b, Kiki : « un seul vélo, on change le cadre, la position, le guidon… et tout s'emboîte ») les réglages qui déplacent des pièces :
     - la position : la hauteur des bagues sous la potence et la potence elle-même (longueur, pente) ; le coureur s'y adapte tout seul
       (Coureur.equipage cherche le buste qui amène ses mains au guidon) ; « sportive » = le vélo d'avant, au point près ;
     - la largeur des pneus : le pneu grossit vers l'intérieur (le diamètre extérieur ne change pas, le coureur non plus), la jante
       rétrécit, et la fourche, les bases et les haubans s'écartent juste assez pour qu'il passe (« route » = le vélo d'avant). */
  const POSITIONS = { course: { bagues: .012, potence: [.108, -.016] }, sport: { bagues: .035, potence: [.0895, .0006] }, droite: { bagues: .07, potence: [.072, .034] } };
  function cockpit(f) {
    const q = POSITIONS[f.position] || POSITIONS.sport, pot0 = long(HT_HAUT, UP73, q.bagues);   // les mains : toujours d'après la direction à 73°, même si la fourche penche davantage
    const ref = POSITIONS.sport, du = q.potence[0] - ref.potence[0], dv = q.potence[1] - ref.potence[1];
    return { pot0: long(HT_HAUT, UP, q.bagues), u0: CINTRE[0] + (pot0[0] - POT0[0]) + du, v0: CINTRE[1] + (pot0[1] - POT0[1]) + dv };
  }
  const PNEUS = { route: .018, chemin: .024, vtt: .031, ballon: .045 };
  /* (lot 2c) la douille : plus courte sur le tout-terrain (son bas glisse le long de l'axe de direction : la roue avant ne bouge pas),
     pour que le té de la fourche reste au-dessus du pneu quand la fourche s'enfonce (sa course : AVANTS). Une petite roue avant : la douille descend d'autant */
  const douille = f => (avantDe(f) === "suspendue" ? .11 : .15) + (GRANDE - ROUES.av.R);
  const departOblique = f => douille(f) - .04 + (avantDe(f) === "suspendue" ? .005 : 0);   // où le tube oblique quitte la douille : assez haut pour le pneu, même fourche enfoncée
  const disques = f => modele(f).disques || f.largeur !== "route" || !!AVANTS[avantDe(f)].disques;   // des freins à disque (sinon des étriers sur la jante, qui ne passent pas un pneu large)
  // la cassette : ses pignons, du plus petit (dehors) au plus grand ; le petit costaud n'a qu'un pignon, sans dérailleur
  // (lot 2d) 8 pignons et deux plateaux (sauf la ville et le petit costaud) : 15 vitesses visibles, la chaîne change de pignon et de plateau
  const PIGNONS = [.024, .027, .03, .034, .038, .042, .046, .05], SUR = 4, PAS_P = .0033, R_CHAINE = .108, R_PETIT = .081, BMX_P = .036;
  const xPignon = k => -(EC.axeAr - .012 - k * PAS_P), deuxPlateaux = f => !modele(f).mono && !modele(f).unPlateau;
  const pneuDe = f => PNEUS[f.largeur] || PNEUS.route;
  /* l'écartement de la fourche et des bases selon le pneu (le pneu fait 2 × rt de large) */
  function ecarts(f) { const W = pneuDe(f), plus = W - PNEUS.route;
    return { W, couronne: .03 + plus, fMilieu: .052 + plus, fAxe: .055 + plus, axeAr: .06 + plus,
      bases: ROUES.ar.R + .088 + plus * 2.6 + (typeof modele(f).bases === "function" ? modele(f).bases(ROUES.ar.R) : modele(f).bases || 0), plateau: .066 + Math.min(.0104 + (plus - .013) * .25, plus * .8) }; }
  // une roue : son rayon, la demi-largeur du pneu, le rayon de l'âme du boudin et son axe
  const roueDe = (R, W) => ({ R, W, Rc: R + .002 - W, C: null });
  let NOM = "", BIDON = null;   // NOM : la pièce en cours de fabrication (pour le contrôle)

  /* ---------- le catalogue des pièces (nom affiché, et « gagner » : comment on l'obtient, à décider avec Kiki) ---------- */
  const PIECES = {
    cadre: { nom: "Cadre", choix: Object.assign({}, ...Object.keys(CADRES_VELO).map(k => ({ [k]: CADRES_VELO[k].nom }))) },
    finition: { nom: "Peinture", choix: Object.fromEntries(Object.keys(FINITIONS_VELO).map(k => [k, FINITIONS_VELO[k].nom])) },
    roues: { nom: "Roues", choix: Object.fromEntries(Object.keys(ROUES_VELO).map(k => [k, ROUES_VELO[k].nom])) },
    pneus: { nom: "Pneus", choix: { noir: "Noirs", creme: "Flancs caramel", ivoire: "Flancs crème", flancs: "Flancs de couleur", bande: "Bande de couleur", couleur: "Tout en couleur", crampons: "À crampons" } },
    taille: { nom: "Taille des roues", choix: { grandes: "Grandes", petites: "Petites", devant: "Grande devant", derriere: "Grande derrière" } },
    avant: { nom: "L'avant", choix: { cadre: "Celle du cadre", fine: "Fourche fine", ancienne: "Fourche d'époque", suspendue: "Fourche suspendue", chopper: "Fourche de chopper" } },
    largeur: { nom: "Largeur des pneus", choix: { route: "Fins (route)", chemin: "Mixtes (chemin)", vtt: "Larges (VTT)", ballon: "Énormes" } },
    selle: { nom: "Selle", choix: Object.fromEntries(Object.keys(SELLES_VELO).map(k => [k, SELLES_VELO[k].nom])) },
    guidon: { nom: "Guidon", choix: Object.fromEntries(Object.keys(GUIDONS_VELO).map(k => [k, GUIDONS_VELO[k].nom])) },
    position: { nom: "Position", choix: { course: "Allongée", sport: "Sportive", droite: "Droite" } },
    compteur: { nom: "Compteur", choix: Object.assign({ aucun: "Aucun" }, ...Object.keys(COMPTEURS_VELO).map(k => ({ [k]: COMPTEURS_VELO[k].nom }))) },
    extras: { nom: "Petits plus", plusieurs: true, choix: Object.assign({ bidon: "Bidon" }, ...Object.keys(ACCESSOIRES_VELO).map(k => ({ [k]: ACCESSOIRES_VELO[k].nom }))),
      lieux: Object.assign({ bidon: "cadre" }, ...Object.keys(ACCESSOIRES_VELO).map(k => ({ [k]: ACCESSOIRES_VELO[k].lieu }))) },   // une seule pièce par emplacement : la dernière choisie prend la place
  };
  const COULEURS = ["#E8483C", "#F2C230", "#2FA8B8", "#3A63C8", "#1E2B48", "#2B9A5E", "#E9579B", "#8A5CD0", "#F2F0E8", "#1C1C22", "#F08A2C", "#7FD34E"];
  const FICHE_DEFAUT = { cadre: "route", finition: "satine", roues: "batons3", pneus: "creme", largeur: "route", taille: "grandes", avant: "cadre", selle: "course", guidon: "cintre", position: "sport", compteur: "gps",
    extras: ["bidon"], couleurs: { cadre: "#E8483C", cadre2: "#F2F0E8", jante: "#1C1C22", selle: "#F2F0E8", guidoline: "#F2F0E8", pneu: "#F2C230" } };

  /* ---------- outils : des géométries peintes (couleur par sommet), posées puis fusionnées par os et par matériau ---------- */
  const couleur = h => new THREE.Color(h);
  let FIN = 1;   // 2 : deux fois plus de côtés à tout ce qui est rond, pour voir le vélo de près (fabriquer, affiner de vestiaire.js)
  const pans = n => n < 6 ? n : n * FIN;   // un rayon de roue (quatre côtés) reste ce qu'il est
  const pres = (a, b) => FIN > 1 ? a : b;   // ce qu'on fait de près (au vestiaire), et en roulant : la même forme, moins de coins
  /* la matière d'un coin (motif : matieres.js). Un métal se reconnaît à sa couleur : 8 + son poli ; la peinture du cadre reçoit 9 + son vernis (finitions.js) */
  const METAUX = { "#DDE2EA": 8.9, "#D8DCE2": 8.9, "#C9CED6": 8.5, "#B9BFC8": 8.5, "#B4BAC2": 8.35, "#9EA4AC": 8.35, "#8E949C": 8.35, "#E0B04A": 8.75, "#C98B4E": 8.7, "#6F7680": 8.6 };   // les trois derniers : l'or, le cuivre, l'acier sombre
  const marquer = (g, m) => { g.setAttribute("motif", new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(m), 1)); return g; };
  function peint(g, hex) {
    const { lisse, teintes } = g.userData, I = g.index; g = I ? g.toNonIndexed() : g; Object.assign(g.userData, { lisse, teintes: teintes && I ? Float32Array.from({ length: I.count * 3 }, (_, i) => teintes[I.getX((i / 3) | 0) * 3 + i % 3]) : teintes }); if (g.attributes.uv) g.deleteAttribute("uv"); if (g.attributes.uv2) g.deleteAttribute("uv2");
    const n = g.attributes.position.count, a = new Float32Array(n * 3);
    if (typeof hex === "function") { const q = g.attributes.position.array, T = {};   // une peinture par zones : la couleur de chaque triangle, d'après son milieu (x, y, z du vélo)
      for (let i = 0; i < n; i += 3) { const k = i * 3, h = hex((q[k] + q[k + 3] + q[k + 6]) / 3, (q[k + 1] + q[k + 4] + q[k + 7]) / 3, (q[k + 2] + q[k + 5] + q[k + 8]) / 3), c = T[h] = T[h] || couleur(h); for (let j = 0; j < 3; j++) a.set([c.r, c.g, c.b], k + j * 3); } }
    else if (g.userData.teintes) a.set(g.userData.teintes);   // une couleur par coin (la peinture dégradée)
    else { const c = couleur(hex); for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; } }
    g.setAttribute("color", new THREE.BufferAttribute(a, 3)); if (!g.attributes.motif) marquer(g, typeof hex === "string" && METAUX[hex] || 0);
    if (!g.userData.lisse) g.computeVertexNormals(); return g;
  }
  /* un tube qui suit des points, d'un seul tenant : un anneau de n côtés par point, de vraies normales rondes (la limite de l'ombre court le long du tube, au lieu
     de sauter d'une facette à l'autre), aucune rotule ni bout caché aux raccords. r : son rayon, ou un rayon par point ; {x, y} : un tube ovale (x en largeur, y dans le plan du vélo). bouts : 0 ouvert, 1 fermé au départ, 2 à l'arrivée,
     3 des deux côtés. Un bout enfermé dans une autre pièce est retiré tout seul (enfouis). */
  /* biais : par point, de combien l'anneau s'avance d'un côté (un nombre : une coupe en biais ; { p } : une pointe au milieu de chaque flanc) : c'est ce qui dessine les bandes obliques et les flèches de la peinture */
  function tuyau(pts, r, n = 8, bouts = 3, biais) {
    n = pans(n); const avance = (k, sa) => { const b = biais && biais[k]; return !b ? 0 : b.p ? b.p * (1 - 2 * Math.abs(sa)) : b * sa; };
    const m = pts.length, R = k => Array.isArray(r) ? r[k] : r, X = k => R(k).x || R(k), Y = k => R(k).y || R(k), p = [], no = [], ix = [], d = k => pts[Math.min(m - 1, k + 1)].clone().sub(pts[Math.max(0, k - 1)]).normalize();
    let ax = d(0), u = Math.abs(ax.x) > .9 ? V3(0, 1, 0) : V3(1, 0, 0); u.addScaledVector(ax, -u.dot(ax)).normalize();
    for (let k = 0; k < m; k++) {
      const a2 = d(k); u.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(ax, a2)).addScaledVector(a2, -u.dot(a2)).normalize(); ax = a2; const w = ax.clone().cross(u);
      const ref = biais && Math.abs(ax.x) < .9 ? ax.clone().cross(V3(1, 0, 0)).normalize() : null;   // la coupe en biais se mesure dans le plan du vélo, même quand le tube a tourné sur lui-même
      const pli = k && k < m - 1 ? 1 / Math.max(.7, pts[k + 1].clone().sub(pts[k]).normalize().dot(ax)) : 1;   // au coude, l'anneau s'ouvre juste assez pour que le tube garde son épaisseur
      for (let i = 0; i < n; i++) { const a = (i + .5) / n * 2 * PI, ca = Math.cos(a), sa = Math.sin(a), q = u.clone().multiplyScalar(ca / X(k)).addScaledVector(w, sa / Y(k)).normalize(); no.push(q.x, q.y, q.z);
        q.copy(u).multiplyScalar(ca * X(k)).addScaledVector(w, sa * Y(k)).multiplyScalar(pli).add(pts[k]); if (biais) q.addScaledVector(ax, avance(k, ref ? ca * u.dot(ref) + sa * w.dot(ref) : sa)); p.push(q.x, q.y, q.z); }
    }
    for (let k = 0; k < m - 1; k++) for (let i = 0; i < n; i++) { const A = k * n + i, B = k * n + (i + 1) % n; ix.push(A, B, B + n, A, B + n, A + n); }
    const bout = (k, s) => { const o = p.length / 3, v = d(k).multiplyScalar(s); for (let i = 0; i < n; i++) { p.push(...p.slice((k * n + i) * 3, (k * n + i) * 3 + 3)); no.push(v.x, v.y, v.z); } for (let i = 1; i < n - 1; i++) s > 0 ? ix.push(o, o + i, o + i + 1) : ix.push(o, o + i + 1, o + i); };
    if (bouts & 1) bout(0, -1); if (bouts & 2) bout(m - 1, 1);
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(no, 3)); g.setIndex(ix); g.userData.lisse = true;
    g.userData.pleins = []; for (let k = 0; k < m - 1; k++) g.userData.pleins.push({ A: pts[k], B: pts[k + 1], a: Math.min(X(k), Y(k)) * Math.cos(PI / n), b: Math.min(X(k + 1), Y(k + 1)) * Math.cos(PI / n) });
    return g;
  }
  /* la forme qui sert au trait d'encre d'un tube : six côtés, sans bouts. Le trait est dessiné deux fois ; son contour, à l'écran, est le même */
  const bord = (n, f) => Math.max(...Array.from({ length: n }, (_, i) => Math.abs(f((i + .5) / n * 2 * PI))));   // jusqu'où va un tube à n côtés, en largeur (cos) et dans le plan du vélo (sin)
  const contourTube = (pts, r, n, m) => { m = Math.min(n, m); const N = pans(n), M = pans(m), kx = bord(N, Math.cos) / bord(M, Math.cos), ky = bord(N, Math.sin) / bord(M, Math.sin), k = q => ({ x: (q.x || q) * kx, y: (q.y || q) * ky }); return tuyau(pts, Array.isArray(r) ? r.map(k) : k(r), m, 0); };
  const cerner = (g, pts, r, n) => { if (n > 6) g.userData.contour = contourTube(pts, r, n, 6); return g; };
  // un tube droit de A à B
  function tubeG(A, B, r1, r2 = r1, n = 8, bouts = 3) {
    return cerner(tuyau([A, B], [r1, r2], n, bouts), [A, B], [r1, r2], n);
  }
  const bouleG = (C, r, sx = 1, sy = 1, sz = 1, det = 1) => { const g = rond(new THREE.IcosahedronGeometry(r, det && det + FIN - 1).scale(sx, sy, sz).translate(C.x, C.y, C.z)); g.userData.pleins = [{ C, x: r * sx * .93, y: r * sy * .93, z: r * sz * .93 }]; return g; };
  const boiteG = (C, w, h, d) => { const g = new THREE.BoxGeometry(w, h, d).translate(C.x, C.y, C.z); g.userData.pleins = [{ C, boite: true, x: w / 2, y: h / 2, z: d / 2 }]; return g; };
  /* une peau tendue sur des rangs de points, aux normales douces : tour : chaque rang se referme ; un rang fait d'un seul point est une pointe ; un rang donné deux fois de suite (le même objet) est une arête vive */
  function peauG(G, { tour = true, dedans } = {}) {
    const p = [], ix = [], R = G.map(R => { const o = p.length / 3, Q = Array.isArray(R) ? R : [R]; for (const q of Q) p.push(q.x, q.y, q.z); return [o, Q.length]; });
    for (let i = 0; i < G.length - 1; i++) { if (G[i] === G[i + 1]) continue; const [a, n] = R[i], [b, m] = R[i + 1], N = Math.max(n, m); for (let j = 0; j < (tour ? N : N - 1); j++) { const k = (j + 1) % N; if (m > 1) ix.push(n > 1 ? a + j : a, b + j, b + k); if (n > 1) ix.push(a + j, m > 1 ? b + k : b, a + k); } }
    const c = [0, 1, 2].map(k => { let s = 0; for (let i = k; i < p.length; i += 3) s += p[i]; return s * 3 / p.length; }); let vol = 0; for (let i = 0; i < ix.length; i += 3) { const [A, B, C] = [0, 1, 2].map(j => [0, 1, 2].map(k => p[ix[i + j] * 3 + k] - c[k])); vol += A[0] * (B[1] * C[2] - B[2] * C[1]) + A[1] * (B[2] * C[0] - B[0] * C[2]) + A[2] * (B[0] * C[1] - B[1] * C[0]); }
    if (dedans ? vol > 0 : vol < 0) for (let i = 0; i < ix.length; i += 3) [ix[i], ix[i + 1]] = [ix[i + 1], ix[i]];   // l'endroit dehors ; dedans : on regarde l'intérieur (le fond d'un pavillon)
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return rond(g);
  }
  /* une forme tournée autour de A → B : prof = [[à combien de A, rayon], …] (rayon 0 : une pointe ; la même ligne deux fois : une arête vive) ; plat : aplatie, [en travers, l'autre sens] ; haut : où regarde « en travers » */
  function tourAG(A, B, prof, n = 10, { plat = [1, 1], haut, dedans } = {}) {
    n = pans(n); const d = B.clone().sub(A).normalize(), u = (haut || (Math.abs(d.x) > .9 ? V3(0, 1, 0) : V3(1, 0, 0))).clone(); u.addScaledVector(d, -u.dot(d)).normalize(); const w = d.clone().cross(u), M = new Map();
    const rang = q => { if (!M.has(q)) { const c = A.clone().addScaledVector(d, q[0]); M.set(q, q[1] ? Array.from({ length: n }, (_, i) => { const a = (i + .5) / n * 2 * PI; return c.clone().addScaledVector(u, Math.cos(a) * q[1] * plat[0]).addScaledVector(w, Math.sin(a) * q[1] * plat[1]); }) : c); } return M.get(q); };
    return peauG(prof.map(rang), { dedans });
  }
  /* un coussin : une boîte aux arêtes rondes, [largeur, hauteur, longueur], r le rayon de ses arêtes, k leur finesse (0 : une boîte simple) ; forme(x, y, z) → [x, y, z] la déforme ; posé en C, penché de a dans le plan du vélo */
  function coussinG(C, [w, h, d], r, { k = pres(2, 0), forme, a = 0 } = {}) {
    if (FIN < 2 && k === 1) {   // en roulant : un galet à huit pans, deux fois moins de coins, aussi rond de loin
      const f = forme || ((x, y, z) => [x, y, z]), ca = Math.cos(a), sa = Math.sin(a), p = (x, y, z) => { [x, y, z] = f(x, y, z); return V3(C.x + x, C.y + y * ca + z * sa, C.z - y * sa + z * ca); }, e = [[-h / 2, r], [-h / 2 + r * .7, 0], [h / 2 - r * .7, 0], [h / 2, r]];
      const rang = ([y, i]) => { const X = w / 2 - i, Z = d / 2 - i, c = Math.min(r, X * .8, Z * .8); return [[X, Z - c], [X - c, Z], [c - X, Z], [-X, Z - c], [-X, c - Z], [c - X, -Z], [X - c, -Z], [X, c - Z]].map(([x, z]) => p(x, y, z)); }; return peauG([p(0, -h / 2, 0), ...e.map(rang), p(0, h / 2, 0)]); }
    const s = 2 * k + 1, g = k ? new THREE.BoxGeometry(2, 2, 2, s, s, s) : new THREE.BoxGeometry(w, h, d), p = g.attributes.position, N = g.attributes.normal, D = [w / 2, h / 2, d / 2];
    for (let i = 0; i < p.count; i++) { let q = [p.getX(i), p.getY(i), p.getZ(i)];
      if (k) { const e = q.map(c => { const j = Math.round((c + 1) / 2 * s); return j <= k ? -Math.tan((k - j) / k * PI / 4) : Math.tan((j - k - 1) / k * PI / 4); }), l = Math.hypot(...e); q = q.map((c, j) => Math.sign(c) * (D[j] - r) + e[j] / l * r); N.setXYZ(i, e[0] / l, e[1] / l, e[2] / l); }
      if (forme) q = forme(...q); p.setXYZ(i, ...q); }
    if (k) rond(g); return g.rotateX(-a).translate(C.x, C.y, C.z);
  }
  /* ce qui est enfermé dans une autre pièce ne se voit jamais : un triangle dont les trois coins sont dans le même volume plein (tous convexes : il y est donc en entier)
     est retiré. Seules les pièces sans étiquette cachent, car les autres bougent ou s'effacent. Vaut pour toute nouvelle pièce, sans rien y faire. */
  function dedans(s, x, y, z, e = .0004) {
    if (s.C) { const u = Math.abs(x - s.C.x), v = Math.abs(y - s.C.y), w = Math.abs(z - s.C.z); return s.boite ? u < s.x - e && v < s.y - e && w < s.z - e : (u / s.x) ** 2 + (v / s.y) ** 2 + (w / s.z) ** 2 < 1 - e / Math.min(s.x, s.y, s.z); }
    if (!s.l) { const d = s.B.clone().sub(s.A); s.l = d.length() || 1e-9; s.d = d.divideScalar(s.l); }
    const u = x - s.A.x, v = y - s.A.y, w = z - s.A.z, t = u * s.d.x + v * s.d.y + w * s.d.z; if (t < e || t > s.l - e) return false; const r = s.a + (s.b - s.a) * t / s.l - e; return r > 0 && u * u + v * v + w * w - t * t < r * r;
  }
  // la boîte qui contient un volume plein (un peu large) : un coin dehors n'a pas besoin du vrai calcul
  const boiteDe = s => s.boite_ || (s.boite_ = s.C ? [s.C.x - s.x, s.C.y - s.y, s.C.z - s.z, s.C.x + s.x, s.C.y + s.y, s.C.z + s.z] : (r => [Math.min(s.A.x, s.B.x) - r, Math.min(s.A.y, s.B.y) - r, Math.min(s.A.z, s.B.z) - r, Math.max(s.A.x, s.B.x) + r, Math.max(s.A.y, s.B.y) + r, Math.max(s.A.z, s.B.z) + r])(Math.max(s.a, s.b)));
  function enfouis(L) {
    const S = []; L.forEach(([g, , mat, tag], k) => { if (mat === "fort" && !tag) for (const s of g.userData.pleins || []) S.push([k, s, boiteDe(s)]); });
    L.forEach((q, k) => { const g = q[0]; if (q[2] === "voile" || q[3] && q[3] !== "rayons" && q[3] !== "detail") return; const P = g.attributes.position.array, I = g.index ? g.index.array : null, n = I ? I.length : P.length / 3, garde = []; let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9;
      for (let i = 0; i < P.length; i += 3) { const x = P[i], y = P[i + 1], z = P[i + 2]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z; }
      const pres = S.filter(([j, , b]) => j !== k && b[0] <= x1 && b[3] >= x0 && b[1] <= y1 && b[4] >= y0 && b[2] <= z1 && b[5] >= z0); if (!pres.length) return;
      const cache = (a, b, c) => { const x = P[a], y = P[a + 1], z = P[a + 2]; for (const [, s, B] of pres) if (x >= B[0] && x <= B[3] && y >= B[1] && y <= B[4] && z >= B[2] && z <= B[5] && dedans(s, x, y, z) && dedans(s, P[b], P[b + 1], P[b + 2]) && dedans(s, P[c], P[c + 1], P[c + 2])) return true; return false; };
      for (let i = 0; i < n; i += 3) { const a = I ? I[i] * 3 : i * 3, b = I ? I[i + 1] * 3 : i * 3 + 3, c = I ? I[i + 2] * 3 : i * 3 + 6;
        if (!cache(a, b, c)) garde.push(a / 3, b / 3, c / 3); }
      if (garde.length < n) g.setIndex(garde); });
    return L.filter(([g]) => !g.index || g.index.count);
  }
  const rond = g => { g.userData.lisse = true; return g; };   // ses vraies normales, pas une par facette : sinon chaque pan s'allume et s'éteint en tournant
  const anneauG = (C, Rr, r, n = 24, k = 6) => rond(new THREE.TorusGeometry(Rr, r, k, n * FIN).rotateY(PI / 2).translate(C.x, C.y, C.z));   // dans le plan du vélo
  const disqueG = (C, r, e, n = 24, bouts = 3) => tuyau([C.clone().add(V3(-e / 2, 0, 0)), C.clone().add(V3(e / 2, 0, 0))], r, n, bouts);   // bouts : 1 la face de droite (côté chaîne), 2 celle de gauche
  // un tube courbe
  function chemin(L, pts, r, hex, mat = "fort", n = 8, bouts = 3) {
    L.push([cerner(tuyau(pts, r, n, bouts), pts, r, n), hex, mat]); }
  function courbe(ctrl, n) {   // Catmull-Rom, comme velo.py
    const pts = [ctrl[0], ...ctrl, ctrl[ctrl.length - 1]], out = [], seg = ctrl.length - 1;
    for (let i = 0; i < n; i++) { const s = i / (n - 1) * seg, j = Math.min(seg - 1, Math.floor(s)), t = s - j, [p0, p1, p2, p3] = [pts[j], pts[j + 1], pts[j + 2], pts[j + 3]];
      out.push(new THREE.Vector3().addScaledVector(p0, -.5 * t ** 3 + t * t - .5 * t).addScaledVector(p1, 1.5 * t ** 3 - 2.5 * t * t + 1).addScaledVector(p2, -1.5 * t ** 3 + 2 * t * t + .5 * t).addScaledVector(p3, .5 * t ** 3 - .5 * t * t)); }
    return out;
  }

  /* l'étal : les outils de tout ce qui se pose sur le vélo (guidons.js, selles.js, accessoires.js, compteurs.js) ; Q : ce qui change une place [vers l'avant, vers le haut, de côté] en point du vélo.
     trait : le bord adouci, pour les grandes pièces seulement (il coûte autant que la pièce) */
  const sansTrait = g => { g.userData.contour = null; return g; }, sombre = (hex, k = .74) => "#" + new THREE.Color(hex).multiplyScalar(k).getHexString();
  function etal(L, Q) {
    const V = q => q.isVector3 ? q : Q(q), met = (g, hex, trait) => { L.push([trait ? g : sansTrait(g), hex, "fort"]); return g; }, etale = (r, t) => { if (!Array.isArray(r)) return r; const x = t * (r.length - 1), i = Math.min(r.length - 2, Math.floor(x)), u = x - i, a = r[i], b = r[i + 1], m = (p, q) => p + (q - p) * u; return a.x || b.x ? { x: m(a.x || a, b.x || b), y: m(a.y || a, b.y || b) } : m(a, b); };
    const o = { V, pres, sombre, met,
      courbe: (pts, n) => courbe(pts.map(V), n),
      // un tube courbe qui passe par tous ces points ; r : un rayon, ou un par point ; pas : ses anneaux [de près, en roulant] ; hex : une couleur, ou [[jusqu'où, couleur, sa coupe], …] (tube)
      fil(pts, r, hex, { n = 6, pas = [pts.length * 3, pts.length], bouts = 3, trait = 0 } = {}) { const m = pres(...pas), P = pts.length > 2 ? courbe(pts.map(V), m) : pts.map(V); tube(L, P, Array.isArray(r) ? P.map((_, i) => etale(r, i / (P.length - 1))) : r, hex, { n, bouts, trait }); return P; },
      tourne: (A, B, prof, hex, { n = 10, trait = 0, ...q } = {}) => met(tourAG(V(A), V(B), prof, n, q), hex, trait),
      coussin: (q, [d, h, w], r, hex, { trait = 0, ...p } = {}) => met(coussinG(V(q), [w, h, d], r, p), hex, trait),   // [longueur, hauteur, largeur]
      peau: (G, hex, { trait = 0, ...q } = {}) => { const M = new Map(); return met(peauG(G.map(R => { if (!M.has(R)) M.set(R, Array.isArray(R[0]) ? R.map(V) : V(R)); return M.get(R); }), q), hex, trait); },
      boulette: (q, r, hex, det = pres(1, 0)) => { const [a, b, d] = Array.isArray(r) ? r : [r, r, r]; return met(bouleG(V(q), 1, d, b, a, det), hex); },
      // un dessin plat, vu d'un côté : ses coins dans l'ordre, l'endroit vers « vers »
      plat(pts, hex, vers) { const P = pts.map(V), n = V3(0, 0, 0); for (let i = 1; i < P.length - 1; i++) n.add(P[i].clone().sub(P[0]).cross(P[i + 1].clone().sub(P[0]))); n.normalize(); if (vers && n.dot(vers.isVector3 ? vers : V3(vers[2], vers[1], vers[0])) < 0) { P.reverse(); n.negate(); }
        const u = P[1].clone().sub(P[0]).normalize(), w = n.clone().cross(u), t = []; for (const T of THREE.ShapeUtils.triangulateShape(P.map(q => new THREE.Vector2(q.dot(u), q.dot(w))), [])) for (const i of T) t.push(P[i].x, P[i].y, P[i].z);
        const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(t, 3)); return met(g, hex); } };
    return o;
  }

  /* ---------- les pièces ---------- */
  const nom = n => { NOM = n; };
  const liste = () => { const L = []; L.push = (...q) => { for (const x of q) x.nom = NOM; return Array.prototype.push.apply(L, q); }; return L; };   // les pièces d'un os ; chacune sait qui elle est (pour le contrôle)
  /* un tube qui s'écarte juste assez pour laisser passer les pneus : les points sont poussés vers l'extérieur (en x) là où le tube
     croiserait un pneu, d'après la vraie forme du pneu (un tore) ; rend null si rien ne bouge (on garde alors le tube d'origine) */
  function degager(pts, r, jeu = .005) {
    let bouge = false; const marge = EC.W + r + jeu;
    const out = pts.map(p => { const q = p.clone(), s = Math.sign(q.x) || 1; let besoin = 0;
      for (const w of [ROUES.av, ROUES.ar]) { const e = Math.abs(Math.hypot(q.y - w.C[1], q.z - w.C[0]) - w.Rc); if (e < marge) besoin = Math.max(besoin, Math.sqrt(marge * marge - e * e)); }
      // jamais dans le plateau : près du boîtier, à la hauteur du plateau, le tube reste à l'intérieur (des deux côtés, pour la symétrie)
      const rb = Math.hypot(q.y - BB[1], q.z - BB[0]); if (rb > .07 - r && rb < .12 + r) besoin = Math.min(besoin, EC.plateau - .009 - r - .0025);
      if (besoin > Math.abs(q.x) + 1e-4) { q.x = s * besoin; bouge = true; } return q; });
    return bouge ? out : null;
  }
  /* ---- les outils des cadres (cadres.js) : trait = le nombre de côtés de la forme qui sert au trait d'encre (dessinée deux fois : elle a droit à moins de côtés, et sans bouts) ; 0 : pas de trait */
  function tube(L, pts, r, hex, { n = 8, bouts = 3, trait = 6, tag, droit, biais } = {}) {   // droit : un tube droit coupé en morceaux pour sa peinture (son contour n'a besoin que des deux bouts)
    const contour = () => trait ? droit ? contourTube([pts[0], pts[pts.length - 1]], Array.isArray(r) ? [r[0], r[r.length - 1]] : r, n, trait) : contourTube(pts, r, n, trait) : null;
    pts = pts.map(q => q.isVector3 ? q : P(...q));
    if (Array.isArray(hex)) {   // plusieurs couleurs le long du tube : [[jusqu'où (0 à 1), couleur, sa coupe (tuyau, biais)], …], coupé net
      const l = [0]; for (let i = 1; i < pts.length; i++) l.push(l[i - 1] + pts[i].distanceTo(pts[i - 1])); const R = i => Array.isArray(r) ? r[i] : r, mix = (a, b, t) => a.x || b.x ? { x: (a.x || a) + ((b.x || b) - (a.x || a)) * t, y: (a.y || a) + ((b.y || b) - (a.y || a)) * t } : a + (b - a) * t;
      const en = d => { let i = 0; while (i < pts.length - 2 && d > l[i + 1]) i++; const t = (d - l[i]) / (l[i + 1] - l[i]); return [pts[i].clone().lerp(pts[i + 1], t), mix(R(i), R(i + 1), t)]; };
      const marge = b => .004 + (b ? Math.abs(b.p || b) : 0);
      let a = 0, ba = 0; hex.forEach(([t, h, b = 0], k) => { const d0 = a * l[l.length - 1], d1 = t * l[l.length - 1], Q = [en(d0)]; for (let i = 0; i < pts.length; i++) if (l[i] > d0 + marge(ba) && l[i] < d1 - marge(b)) Q.push([pts[i], R(i)]); Q.push(en(d1));
        tube(L, Q.map(q => q[0]), Q.map(q => q[1]), h, { n, bouts: (k ? 0 : bouts & 1) | (k === hex.length - 1 ? bouts & 2 : 0), trait: 0, tag, biais: ba || b ? Q.map((_, i) => i ? i === Q.length - 1 ? b : 0 : ba) : null }); ba = b; if (!k) L[L.length - 1][0].userData.contour = contour(); a = t; }); return;
    }
    const g = tuyau(pts, r, n, bouts, biais); g.userData.contour = contour(); L.push(tag ? [g, hex, "fort", tag] : [g, hex, "fort"]);
  }
  // une tôle découpée dans le plan du vélo : son bord [[u, v], …], sa place en largeur, son épaisseur
  function tole(L, bord, x, e, hex, { trait = true, tag } = {}) {
    const B = bord.map(q => new THREE.Vector2(q[0], q[1])); if (THREE.ShapeUtils.isClockWise(B)) B.reverse(); const p = [], met = (q, dx) => p.push(x + dx, q.y, q.x), n = B.length;
    for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(B, [])) { for (const i of [a, b, c]) met(B[i], -e / 2); for (const i of [a, c, b]) met(B[i], e / 2); }
    for (let i = 0; i < n; i++) { const a = B[i], b = B[(i + 1) % n]; met(a, -e / 2); met(b, e / 2); met(b, -e / 2); met(a, -e / 2); met(a, e / 2); met(b, e / 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); if (!trait) g.userData.contour = null; L.push(tag ? [g, hex, "fort", tag] : [g, hex, "fort"]);
  }
  // la même en beau : bords arrondis, faces un peu bombées, percée si on veut (plaqueG)
  function plaque(L, bord, x, e, hex, { trous, tag, ...o } = {}) { const g = plaqueG(V3(x, 0, 0), bord, e, trous, o); L.push(tag ? [g, hex, "fort", tag] : [g, hex, "fort"]); }
  // une base ou un hauban de A à B (ovale ou rond), qui contourne le pneu ; par : des points de passage [u, v, x] pour un tube courbé
  function hauban(L, A, B, r, hex, o = {}) {
    o = Object.assign({ n: pres(8, 6) }, o);
    const A0 = P(...A), B0 = P(...B), rx = r.x || r, base = o.par ? courbe([A0, ...o.par.map(q => P(...q)), B0], 13) : ligne(A0, B0, 14), d = degager(base, rx, .013);
    if (!d) return tube(L, o.par ? courbe([A0, ...o.par.map(q => P(...q)), B0], 8) : [A0, B0], r, hex, o);
    const lisse = courbe(d.filter((_, i) => i % 2 === 0), 9); tube(L, degager(lisse, rx, .016) || lisse, r, hex, o);
  }
  /* un garde-boue : une coque qui suit la roue w de l'angle a0 à l'angle a1 (0 : vers l'avant, PI / 2 : en haut), bombée ; hex : une couleur, ou une peinture par zones */
  function coqueRoue(L, w, a0, a1, hex, { n = 12, large = w.W + .011, haut = .013, jeu = .011, x = 0, C = P(...w.C), trait = true, tag } = {}) {
    n *= FIN; const r0 = w.R + jeu, bande = profil => { const m = profil.length, p = [], no = [], ix = [];
      for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n, ca = Math.cos(a), sa = Math.sin(a), fin = i === 0 || i === n ? .8 : 1;
        for (const [px, py, nx, nr] of profil) { const r = r0 + py * haut, l = Math.hypot(nx, nr); p.push(C.x + x + px * large * fin, C.y + sa * r, C.z + ca * r); no.push(nx / l, sa * nr / l, ca * nr / l); } }
      const s = a1 > a0; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * m + j, b = i * m + (j + 1) % m, c = a + m, d = b + m; s ? ix.push(a, c, b, b, c, d) : ix.push(a, b, c, b, d, c); }
      const g = rond(new THREE.BufferGeometry()); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(no, 3)); g.setIndex(ix); return g; };
    const g = bande([[-1, 0, -1, .3], [-.66, .82, -.6, .8], [0, 1.1, 0, 1], [.66, .82, .6, .8], [1, 0, 1, .3], [.6, .45, 0, -1], [-.6, .45, 0, -1]]);
    g.userData.contour = trait ? bande([[-1, 0, -1, .1], [-.6, .95, -.5, 1], [.6, .95, .5, 1], [1, 0, 1, .1]]) : null; L.push(tag ? [g, hex, "fort", tag] : [g, hex, "fort"]);   // le trait : quatre arêtes suffisent
  }
  // la tige de selle, de S(t) à la selle, et son chariot
  function tige(L, t, r, hex, { chariot = "#3A3C44", ...o } = {}) { tube(L, [long(BB, D_SELLE, t), long(SELLE, D_SELLE, -.012)], r, hex, o); const q = P(...long(SELLE, D_SELLE, -.012));   // le chariot : deux mâchoires sur les rails, leur vis
    if (FIN < 2) return L.push([sansTrait(boiteG(q, .054, .020, .052)), chariot, "fort"]); L.push([sansTrait(coussinG(q.clone().add(V3(0, .0055, 0)), [.058, .0085, .050], .0035)), chariot, "fort"], [sansTrait(coussinG(q.clone().add(V3(0, -.0055, 0)), [.054, .0095, .040], .0040)), chariot, "fort"]); for (const s of [1, -1]) L.push([sansTrait(tubeG(q.clone().add(V3(0, -.016, s * .017)), q.clone().add(V3(0, .012, s * .017)), .0036, .0036, 6)), "#C9CED6", "fort"]); }
  // tout ce dont un cadre a besoin : S(t) = le point à t mètres du boîtier, le long du tube de selle ; T(t) = à t mètres du haut de la douille, le long de la direction
  const etabli = (L, f, c) => ({ L, f, c, C1: c.cadre, C2: c.cadre2, BB, AR, AV, HB, HT_HAUT, SELLE, EC, ROUES, P, V3, S: t => long(BB, D_SELLE, t), T: t => long(HT_HAUT, D_DIR, t), bas: departOblique(f), fond: douille(f), porte: aUnPorte(f), charge: aUnPorte(f) || (f.extras || []).includes("longue"), long, courbe, nom, pres, sansTrait, tuyau, tubeG, boiteG, boiteA, bouleG, disqueG, anneauG, dUV, angleUV,
    ...Object.fromEntries(Object.entries({ tube, tole, plaque, ecrou, hauban, coqueRoue, tige }).map(([k, faire]) => [k, (...a) => faire(L, ...a)])) });
  // une ligne droite de A à B, coupée en n morceaux (pour degager)
  const ligne = (A, B, n) => Array.from({ length: n + 1 }, (_, i) => A.clone().lerp(B, i / n));
  // un tube de A à B qui contourne les pneus si besoin
  function tubeDegage(L, A, B, r1, r2, hex) {
    const d = degager(ligne(A, B, 14), Math.max(r1, r2), .013);
    if (!d) { L.push([tubeG(A, B, r1, r2), hex, "fort"]); return; }
    const rm = (r1 + r2) / 2, lisse = courbe(d.filter((_, i) => i % 2 === 0), 11), pts = degager(lisse, rm, .016) || lisse;   // lissé (un point sur deux, en courbe douce), puis encore dégagé
    chemin(L, pts, rm, hex);
  }
  function cadre(L, f, c) {
    nom("cadre"); modele(f).faire(etabli(L, f, c)); }
  /* (lot 2e, Kiki, 8/12 : « elles n'ont pas la forme de selle », le coureur rentrait dedans, les ressorts étaient à côté) : une vraie coque,
     tirée d'un plan vu de dessus (largeur, dessus, dessous le long de la selle, bouts arrondis) ; le dessus à la couleur de la selle, le
     dessous en noir ; le dessus de l'assise toujours à la même hauteur (SELLE_DESSUS), quelle que soit la selle : le coureur ne bouge pas */
  const SELLE_DESSUS = .026, SOUS_SELLE = "#2A2C33", RAILS = "#B9BFC8";
  const fil = (L, pts, r) => { chemin(L, pts, r, RAILS, "fort", 5, 0); };   // un fil d'acier
  const interp = (T, V, t) => { let k = 0; while (k < T.length - 2 && t > T[k + 1]) k++; const a = (t - T[k]) / (T[k + 1] - T[k]); return V[k] + (V[k + 1] - V[k]) * Math.max(0, Math.min(1, a)); };
  function coque(L, S0, plan, C, dessous = SOUS_SELLE) {
    const { u0, u1, T, w, yt, yb, xc, eb = .07, ef = .07, galbe = .4, canal, plis } = plan, N = pres(plan.N > 20 ? plan.N : 26, Math.min(plan.N || 11, 13)), nt = pres(18, 8), ell = x => Math.sqrt(Math.max(0, x * (2 - x))), doux = (V, t) => (interp(T, V, Math.max(0, t - .03)) + interp(T, V, t) + interp(T, V, Math.min(1, t + .03))) / 3, cl = x => Math.max(0, Math.min(1, x));
    // la surface : t de l'arrière au nez, th d'un bord à l'autre par-dessus ; les deux bouts s'arrondissent et se referment
    const F = (t, th, e = 0, lisse = 0) => { const W = doux(w, t) * ell(Math.min(1, t / eb)) * ell(Math.min(1, (1 - t) / ef)), bas = doux(yb, t), haut = bas + (doux(yt, t) - bas) * (1 - .55 * (1 - ell(Math.min(1, t / (eb * .8)))) - .45 * (1 - ell(Math.min(1, (1 - t) / ef)))), sn = Math.max(0, Math.sin(th)), X = (W + e) * Math.sign(Math.cos(th)) * Math.pow(Math.abs(Math.cos(th)), .86); let y = bas + (haut + e - bas) * Math.pow(sn, galbe);
      if (canal) y -= canal.p * Math.exp(-Math.pow(X / canal.w, 2)) * cl((t - canal.a) / .10) * cl((canal.b - t) / .12) * sn; if (plis && !lisse) y -= plis.p * Math.pow(Math.abs(Math.cos(PI * plis.n * t)), 6) * cl((t - plis.a) / .05) * cl((plis.b - t) / .05) * Math.pow(sn, .5);
      return V3((xc ? doux(xc, t) : 0) + X, y, u0 + (u1 - u0) * t).add(S0); };
    const G = [], bas = []; for (let k = 0; k <= N; k++) { const t = plis ? k / N : (1 - Math.cos(PI * k / N)) / 2, R = Array.from({ length: nt + 1 }, (_, i) => F(t, PI * (i / nt - Math.sin(4 * PI * i / nt) * .035))); G.push(R); if (!plis || k % 2 === 0) bas.push([R[0], R[0].clone().lerp(R[nt], .5).add(V3(0, .004, 0)), R[nt]]); }
    const dessus = peauG(G, { tour: false }), I = [0, 1, 3, Math.floor(nt / 2), nt - 3, nt - 1, nt].filter((x, i, A) => i === 0 || x > A[i - 1]);
    dessus.userData.contour = peauG(G.filter((_, k) => k % pres(3, 2) === 0 || k === N).map(R => I.map(i => R[i])));   // le bord adouci : bien moins de coins
    L.push([dessus, C, "fort"], [sansTrait(peauG(bas, { tour: false })), dessous, "fort"]); return F;
  }
  function selle(L, f, c) {   // selles.js
    const S0 = P(SELLE[0] + .03, SELLE[1]), D = ([u, v, x]) => S0.clone().add(V3(x, v + SELLE_DESSUS, u));   // avancée de 3 cm : l'arrière ne dépasse plus des fesses
    const o = etal(L, D), grille = (n, m, faire) => Array.from({ length: n + 1 }, (_, i) => Array.from({ length: m + 1 }, (_, j) => faire(i / n, j / m)));
    SELLES_VELO[f.selle].faire(Object.assign(o, { C: c.selle, C2: c.cadre2, coque: (plan, hex, dessous) => coque(L, S0, Object.assign({}, plan, { yt: plan.yt.map(v => v + SELLE_DESSUS), yb: plan.yb.map(v => v + SELLE_DESSUS) }), hex, dessous),
      empiecement: (F, t0, t1, a0, a1, hex) => o.met(peauG(grille(pres(10, 3), pres(4, 1), (i, j) => { const b = .02 * (j - .5); return F(t0 + b + (t1 - t0 - 2 * Math.abs(j - .5) * .05) * i, a0 + (a1 - a0) * j, pres(.0007, .0016)); }), { tour: false }), hex),
      pastille(F, t, a, r, h, hex) { const q = F(t, a), n = F(t, a, .004).sub(q); const n2 = F(t, a + .05).sub(F(t, a - .05)).cross(F(Math.min(.99, t + .02), a).sub(F(Math.max(.004, t - .02), a))); if (n2.dot(n) < 0) n2.negate(); n2.normalize(); o.met(tourAG(q, q.clone().add(n2), pres([[-.001, r], [h * .35, r * .98], [h * .8, r * .66], [h, 0]], [[-.001, r], [h * .7, r * .7], [h, 0]]), pres(6, 5)), hex); },
      couture: (F, t0, t1, a, r, hex) => { const n = pres(30, 6); L.push([sansTrait(tuyau(Array.from({ length: n + 1 }, (_, i) => F(t0 + (t1 - t0) * i / n, a, r * .5)), r, 5, 0)), hex, "fort"]); },
      ressort: (a, b, R, r, tours, hex) => { const A = D(a), B = D(b), n = tours * pres(20, 5); L.push([sansTrait(tuyau(Array.from({ length: n + 1 }, (_, k) => { const t = 2 * PI * tours * k / n; return A.clone().lerp(B, k / n).add(V3(Math.cos(t) * R, 0, Math.sin(t) * R)); }), r, pres(6, 3), 0)), hex, "fort"]); } }));
  }
  /* la ligne du guidon, d'un côté (s = 1 : à gauche du coureur), du milieu vers le bout : elle sert à le dessiner et à poser la sonnette
     juste dessus, où qu'il soit (la position le déplace) */
  const auGuidon = f => { const [du, dv] = GUIDONS_VELO[f.guidon].centre || [0, 0]; return ([u, v, x]) => P(CK.u0 + du + u, CK.v0 + dv + v, x); };   // une place de guidons.js dans le repère du vélo
  function guidonLigne(f, s) { const G = GUIDONS_VELO[f.guidon], pts = G.ligne(s).map(auGuidon(f)); return G.droit ? pts : courbe(pts, G.tour); }
  function barreEn(f, x) {   // le point du guidon à |x| du milieu (côté du signe de x)
    const L = guidonLigne(f, x < 0 ? -1 : 1), ax = Math.abs(x);
    for (let i = 1; i < L.length; i++) { const a = Math.abs(L[i - 1].x), b = Math.abs(L[i].x);
      if (b >= ax && a <= ax) return L[i - 1].clone().lerp(L[i], b > a ? (ax - a) / (b - a) : 0); }
    return L[L.length - 1].clone();
  }
  // une planche : ses quatre coins (a, b en bas, h, d en haut, vus du dehors) et son épaisseur ; sans trait
  function plancheG(L, a, b, h, d, hex, e = .008) {
    const dehors = b.clone().sub(a).cross(d.clone().sub(a)).normalize().multiplyScalar(-e), p = [], Q = [a, b, h, d], I = Q.map(q => q.clone().add(dehors)), met = (...q) => { for (const x of q) p.push(x.x, x.y, x.z); };
    met(Q[0], Q[1], Q[2], Q[0], Q[2], Q[3], I[1], I[0], I[3], I[1], I[3], I[2], Q[3], Q[2], I[2], Q[3], I[2], I[3], Q[1], Q[0], I[0], Q[1], I[0], I[1]);
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.userData.contour = null; L.push([g, hex, "fort"]);
  }
  function direction(L, f, c, Lb) {   // fourche, potence, guidon (guidons.js) ; rend les accroches des mains (repère du vélo) ; Lb : ce qui coulisse avec la roue
    const C1 = modele(f).peinture ? modele(f).peinture(c.cadre) : c.cadre, chrome = modele(f).chrome || "#DDE2EA", cour = long(HB, D_DIR, .016), noir = "#25262B", gd = c.guidoline, avant = avantDe(f);
    nom("fourche");
    const C2 = c.cadre2, noirF = "#2A2B30", OR = "#E0B04A", ov = (x, y) => ({ x, y }), mel = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), av = (q, d) => [q[0] - D_DIR[1] * d, q[1] + D_DIR[0] * d];   // av : un point décalé de d vers l'avant, d'équerre avec la direction
    if (avant !== "chopper") L.push([sansTrait(tuyau([P(...long(HB, D_DIR, -.002)), P(...long(HB, D_DIR, .006))], .0285, 10, 2)), "#6F7680", "fort"]);   // le roulement, entre la douille et la fourche
    if (avant === "ancienne") {   // deux lames fines qui partent droit puis se courbent vers l'avant ; une tête plate et ses deux manchons en pointe, le bas chromé, coupé en flèche
      const x = EC.fAxe, l = Math.hypot(cour[0] - AV[0], cour[1] - AV[1]), m = long(cour, D_DIR, l * .56), q = long(cour, D_DIR, l * .8), pas = courbe([P(...cour), P(...long(cour, D_DIR, l * .28)), P(...m), P(q[0] + .003, q[1]), P(...mel(q, AV, .62)), P(...AV)], pres(23, 11)), N = pas.length - 1, xb = i => EC.couronne + .004 + (x - EC.couronne - .004) * Math.min(1, 1.5 * i / N);
      for (const s of [1, -1]) { const d = pas.map((p, i) => p.clone().add(V3(s * xb(i), 0, 0))), lame = degager(d, .012) || d; tube(L, lame, lame.map((_, i) => ov(.0112 - .004 * i / N, .0145 - .0068 * i / N)), typeof C1 === "function" ? C1 : [[.60, C1, { p: -.016 }], [1, chrome]]);
        const a = lame[0], b = a.clone().lerp(lame[1], .2), e = a.clone().lerp(lame[1], 1.25); tube(L, [a.clone().lerp(lame[1], -.35), b, e], [ov(.0138, .0172), ov(.0138, .0172), ov(.0121, .0152)], chrome, { n: 8, bouts: 1, biais: [0, 0, { p: .013 }] });   // le manchon
        L.push([sansTrait(plaqueG(P(...AV, s * (x + .001)), [[-.013, .004], [-.004, .016], [.008, .012], [.011, -.002], [.004, -.012], [-.008, -.009]], .005)), chrome, "fort"]); ecrou(L, AV, x + .003, s); }
      const h = EC.couronne + .006; tube(L, [P(...long(cour, D_DIR, .001), -h), P(...long(cour, D_DIR, -.003), 0), P(...long(cour, D_DIR, .001), h)], [ov(.0105, .016), ov(.0115, .022), ov(.0105, .016)], chrome, { n: 8 });
    } else if (avant === "chopper") {   // la fourche à parallélogramme des vieux choppers : deux longues jambes, deux tiges chromées devant, leurs ressorts en haut, une biellette à l'axe
      const x = EC.fAxe, h0 = long(HT_HAUT, D_DIR, -.012), ch = chrome;
      for (const s of [1, -1]) {
        tube(L, [P(...cour, s * x * .97), P(...mel(cour, AV, .5), s * x), P(...AV, s * x)], [.0145, .0135, .0105], typeof C1 === "function" ? C1 : pres([[.12, C2, .012], [.14, C1, .012], [.155, C2, .012], [.86, C1, -.01], [.875, C2, -.01], [1, C1]], [[.145, C2, .012], [1, C1]]), { n: pres(8, 6) });
        const a = av(h0, .046), b = av(long(cour, D_DIR, .02), .046), z = av(AV, .036); tube(L, [P(...long(a, D_DIR, -.012), s * x * .82), P(...long(a, D_DIR, .1), s * x * .82), P(...b, s * x), P(...z, s * x)], [.007, .0078, .0085, .0078], ch, { n: 6, trait: 6 });
        const r0 = long(a, D_DIR, .004), r1 = long(a, D_DIR, .1), X = s * x * .82;   // le ressort : un vrai fil enroulé, de près ; en roulant, ses spires en relief
        if (FIN > 1) L.push([sansTrait(tuyau(Array.from({ length: 73 }, (_, i) => { const t = i / 72, q = mel(r0, r1, t), w = 6 * 2 * PI * t, e = av(q, Math.sin(w) * .0135); return P(...e, X + Math.cos(w) * .0135); }), .0036, 5, 0)), C2, "fort"]);
        else { const n = 8; L.push([sansTrait(tuyau(Array.from({ length: n + 1 }, (_, i) => P(...mel(r0, r1, i / n), X)), Array.from({ length: n + 1 }, (_, i) => i % 2 ? .0172 : .0115), 5, 0)), C2, "fort"]); }
        for (const q of [r0, r1]) L.push([sansTrait(tuyau([P(...long(q, D_DIR, -.004), X), P(...long(q, D_DIR, .004), X)], .0185, pres(10, 6))), ch, "fort"]);
        L.push([plaqueG(P(...AV, s * (x + .008)), [[-.016, -.004], [-.008, .014], [.006, .016], [z[0] - AV[0] + .004, z[1] - AV[1] + .013], [z[0] - AV[0] + .013, z[1] - AV[1]], [z[0] - AV[0] + .004, z[1] - AV[1] - .011], [.002, -.015]], .008), ch, "fort"]); ecrou(L, AV, x + .010, s, ch); }
      const te = (q, d, l, hex) => tube(L, [P(...av(q, d), -l), P(...av(q, d * .35), -l * .45), P(...av(q, d * .35), l * .45), P(...av(q, d), l)], [ov(.0115, .016), ov(.0125, .024), ov(.0125, .024), ov(.0115, .016)], hex, { n: pres(8, 6) });
      te(cour, 0, x + .004, C1); te(long(h0, D_DIR, .108), .046, x * .82 + .006, ch);
    }
    else if (avant === "suspendue") {   // la fourche suspendue : deux tubes dorés qui plongent dans des jambes sombres, parallèles à la douille ; un té noir, un arceau devant le pneu
      const Lf = (cour[1] - AV[1]) / -D_DIR[1], top = [AV[0] - D_DIR[0] * Lf, cour[1]], x = EC.fAxe, tete = .27, bas = mel(top, AV, tete);
      tube(L, [P(...long(top, D_DIR, .006), -x), P(...mel(top, cour, .55), -x * .52), P(...cour), P(...mel(top, cour, .55), x * .52), P(...long(top, D_DIR, .006), x)], [ov(.0135, .019), ov(.0145, .023), ov(.016, .03), ov(.0145, .023), ov(.0135, .019)], noirF, { n: 8 });   // le té, forgé
      const ang = Math.atan2(-D_DIR[1], -D_DIR[0]) - .19, haut = [AV[0] + Math.cos(ang) * (ROUES.av.R + .017), AV[1] + Math.sin(ang) * (ROUES.av.R + .017)], pied = long(bas, D_DIR, .035);
      for (const s of [1, -1]) { const a = P(...long(top, D_DIR, -.016), s * x), b = P(...AV, s * x), m = P(...bas, s * x);
        L.push([tubeG(a, m.clone().lerp(b, .08), .0155, .0155, pres(10, 8)), OR, "fort"], [tubeG(P(...long(top, D_DIR, -.012), s * x), P(...long(top, D_DIR, .024), s * x), .0205, .0205, pres(10, 8)), noirF, "fort"]);   // le tube qui coulisse, le manchon du té
        L.push([sansTrait(tubeG(P(...long(top, D_DIR, -.026), s * x), P(...long(top, D_DIR, -.012), s * x), .0125, .0155, 8)), s > 0 ? C2 : "#C9CED6", "fort"]);   // la molette
        tube(Lb, [m, m.clone().lerp(b, .12), m.clone().lerp(b, .8), b.clone().lerp(m, .02)], [.0215, .0205, .0185, .0135], pres([[.2, noirF, .012], [.225, C2, .012], [.255, noirF, .012], [.44, C2, .012], [1, noirF]], [[.22, noirF, .012], [.44, C2, .012], [1, noirF]]), { n: pres(10, 8) });   // la jambe : elle coulisse avec la roue (os « fourche_bas »)
        Lb.push([sansTrait(tubeG(m.clone().lerp(b, -.012), m.clone().lerp(b, .035), .0235, .0235, pres(10, 8))), "#4A4D57", "fort"]); ecrou(Lb, AV, x + .010, s, OR); }   // son joint
      tube(Lb, [P(...pied, x * .99), P(...mel(pied, haut, .62), x * .97), P(...haut, x * .52), P(...haut, -x * .52), P(...mel(pied, haut, .62), -x * .97), P(...pied, -x * .99)], [ov(.009, .015), ov(.0085, .014), ov(.0085, .015), ov(.0085, .015), ov(.0085, .014), ov(.009, .015)], noirF, { n: 8, bouts: 0 });   // l'arceau
    } else {   // la fourche fine : d'un seul tenant, d'un axe à l'autre ; les épaules passent au-dessus du pneu, les lames s'affinent ; le bout de la deuxième couleur, coupé en biais
      const W = EC.W, xs = W + .0215, dir = q => long(cour, D_DIR, q), bas = Math.hypot(cour[0] - AV[0], cour[1] - AV[1]), cote = [P(...cour), P(...dir(.004), xs * .62), P(...dir(.034), xs), P(...mel(dir(bas * .42), mel(cour, AV, .42), .5), W + .028), P(...mel(dir(bas * .78), mel(cour, AV, .78), .72), W + .034), P(...AV, EC.fAxe)];
      const demi = courbe(cote, pres(15, 7)), R = [[0, .0175, .0235], [.2, .0165, .0225], [.36, .0122, .0212], [.62, .0100, .0168], [.84, .0086, .0128], [1, .0072, .0100]], sec = t => { let k = 0; while (k < R.length - 2 && t > R[k + 1][0]) k++; const u = (t - R[k][0]) / (R[k + 1][0] - R[k][0]); return ov(R[k][1] + (R[k + 1][1] - R[k][1]) * u, R[k][2] + (R[k + 1][2] - R[k][2]) * u); };
      const D = degager(demi, .0118) || demi, pts = [...D].reverse().concat(D.slice(1).map(q => V3(-q.x, q.y, q.z))), n = D.length - 1, sections = pts.map((_, i) => sec(Math.abs(i - n) / n));
      tube(L, pts, sections, typeof C1 === "function" ? C1 : pres([[.155, C2, .014], [.17, C1, .014], [.18, C2, .014], [.82, C1, -.014], [.83, C2, -.014], [.845, C1, -.014], [1, C2]], [[.165, C2, .014], [.835, C1, -.014], [1, C2]]), { n: 8 });
      for (const s of [1, -1]) ecrou(L, AV, EC.fAxe + .003, s);
    }
    nom("guidon");
    const G = GUIDONS_VELO[f.guidon], A = auGuidon(f), o = etal(L, A), pot0 = P(...CK.pot0), bar = A([0, 0, 0]), H = V3(0, 1, 0), acier = "#6F7680", rb = G.r + .0075;
    // la potence : le pivot et ses bagues, le serrage et son capuchon de la deuxième couleur, le corps qui file jusqu'au cintre, l'étrier et ses quatre vis
    L.push([tubeG(P(...HT_HAUT), pot0, .0195, .0195, 8), noir, "fort"]); if (FIN > 1) { const l = pot0.y - .017 - HT_HAUT[1]; for (let k = 1; k * .009 < l; k++) { const q = P(...HT_HAUT).lerp(pot0, k * .009 / (pot0.y - HT_HAUT[1])); o.met(tubeG(q, q.clone().add(V3(0, .0012, 0)), .0204, .0204, 8), acier); } }
    o.tourne(pot0, pot0.clone().add(H), pres([[-.0185, .0205], [-.0165, .0230], [.0125, .0230], [.0165, .0212], [.0190, .0165]], [[-.0175, .0228], [.0135, .0228], [.0190, .0165]]), noir, { n: 8 }); o.tourne(pot0, pot0.clone().add(H), [[.0185, .0160], [.0212, .0145], [.0218, 0]], c.cadre2, { n: 8 });
    L.push([cerner(tuyau([pot0, pot0.clone().lerp(bar, .5), bar], [{ x: .0165, y: .0180 }, { x: .0145, y: .0155 }, { x: .0175, y: .0150 }], 8, 0), [pot0, bar], [.0165, .0165], 8), noir, "fort"]);
    L.push([sansTrait(disqueG(bar, rb, .040, 10)), noir, "fort"]);
    if (FIN > 1) { const d = bar.clone().sub(pot0).setX(0).normalize(), w = V3(0, d.z, -d.y); o.met(tourAG(pot0.clone().add(V3(0, .0212, 0)), pot0.clone().add(H), [[0, .0055], [.0022, .0050], [.0022, 0]], 6), "#C9CED6"); for (const x of [-.013, .013]) for (const s of [-1, 1]) { const q = bar.clone().addScaledVector(w, s * rb * .66).add(V3(x, 0, 0)); o.met(tubeG(q.clone().addScaledVector(d, rb * .5), q.clone().addScaledVector(d, rb * .86), .0034, .0034, 6), "#C9CED6"); } }
    const metal = G.tube || noir;
    for (const s of [1, -1]) { const pts = G.droit ? guidonLigne(f, s) : courbe(G.ligne(s).map(A), (G.tour - 1) * pres(3, 1) + 1), l = [0]; pts.forEach((p, i) => { if (i) l.push(l[i - 1] + p.distanceTo(pts[i - 1])); });
      const lg = l[l.length - 1], en = d => { const k = Math.max(1, l.findIndex(x => x >= d - 1e-9)); return pts[k - 1].clone().lerp(pts[k], (d - l[k - 1]) / (l[k] - l[k - 1])); }, bout = d => [...pts.filter((_, i) => l[i] < d - .003), en(d)], suite = d => [en(d), ...pts.filter((_, i) => l[i] > d + .003)], rg = G.rPoignee || G.r + .0012, d0 = G.poignee * lg, R = G.aile ? q => G.aile(Math.abs(q.x)) : () => G.r;
      const nu = bout(d0 + .004), pris = suite(d0), L2 = lg - d0; tube(L, nu, nu.map(R), metal, { n: 8, bouts: 0 });
      // la prise : une guidoline enroulée (de près, le bord de chaque tour), ou une poignée (ses bagues, ses rainures)
      const gs = sombre(gd, .60), poignee = G.prise === "poignee", gal = q => G.galbe ? rg * G.galbe(Math.min(1, q.distanceTo(pris[0]) / L2)) : rg, r0 = poignee ? .012 : 0;
      const tour = (a, b, biais) => { const q = (biais ? [0, .25, .5, .75, 1] : [0, .5, 1]).map(t => en(d0 + a + (b - a) * t)); tube(L, q, q.map(gal), gd, { n: 8, bouts: 0, trait: 0, biais: biais && q.map((_, i) => biais * Math.min(1, (a + (b - a) * i / (q.length - 1)) / .02)) }); };
      if (FIN < 2) tube(L, pris, pris.map(gal), poignee ? [[r0 / L2, c.cadre2], [1 - r0 / L2, gd], [1, c.cadre2]] : gd, { n: 8 });
      else { const pas = poignee ? .0058 : .0165, jour = poignee ? .0014 : .0011; const peau = poignee ? [en(d0 + r0 * .6), ...pris.slice(1, -1), en(lg - r0 * .6)] : pris; tube(L, peau, peau.map(q => gal(q) - .0011), gs, { n: 8, bouts: 0 }); for (let d = r0; d < L2 - r0 - .003; d += pas) tour(d, Math.min(L2 - r0, d + pas - jour), poignee ? 0 : .005);   // la peau sombre dessous, les tours par-dessus : elle se voit entre deux tours, même dans un virage du tube
        if (poignee) for (const [a, b] of [[0, r0], [L2 - r0, L2]]) o.met(tubeG(en(d0 + a), en(d0 + b), gal(en(d0 + a)) + .0008, gal(en(d0 + b)) + .0008, 8), c.cadre2); }
      if (!poignee) o.met(tubeG(en(d0 - .003), en(d0 + .005), rg + .0006, rg + .0006, 8), noir); else {
        if (G.collerette) o.met(tubeG(en(d0 - .001), en(d0 + .004), rg + G.collerette, rg + G.collerette - .001, 8), gd); }
      { const a = pts[pts.length - 1], d = a.clone().sub(pts[pts.length - 2]).normalize(), q = a.clone().addScaledVector(d, .0065); G.franges ? G.franges(Object.assign({ gd, C1: c.cadre, C2: c.cadre2, fin: q, dir: d, s }, o)) : 0; if (!G.sansBouchon) o.met(tourAG(a.clone().addScaledVector(d, -.001), q, pres([[0, rg * .80], [.004, rg * .76], [.0065, rg * .5], [.0070, 0]], [[0, rg * .80], [.005, rg * .62], [.0062, 0]]), pres(8, 6)), G.prise === "poignee" ? noir : "#C9CED6"); }
      /* les leviers de frein, à portée d'index : le collier, le corps, une lame courbe et sa petite boule au bout */
      if (G.levier) { nom("leviers"); const [a, b, e] = G.levier(s).map(A), t = pts.reduce((m, p, i) => i && p.distanceTo(a) < pts[m].distanceTo(a) ? i : m, 1), d = pts[t].clone().sub(pts[t - 1]).normalize().multiplyScalar(.0075), alu = "#C9CED6", lg = b.distanceTo(e), n = b.clone().sub(a); n.addScaledVector(e.clone().sub(b).normalize(), -n.dot(e.clone().sub(b).normalize())).normalize();
        o.met(tubeG(a.clone().sub(d), a.clone().add(d), R(a) + .0062, R(a) + .0062, 8), noir); if (FIN > 1) o.met(tubeG(a.clone().addScaledVector(n, -R(a) - .003).addScaledVector(d, -.35), a.clone().addScaledVector(n, -R(a) - .003).addScaledVector(d, .35), .0075, .0075, 6), noir);
        o.fil([a, a.clone().lerp(b, .55), b, b.clone().lerp(e, .10)], [.0088, .0095, .0092, .0070], noir, { pas: [7, 3] });
        o.fil([b.clone().lerp(e, .02), b.clone().lerp(e, .22).addScaledVector(n, lg * .045), b.clone().lerp(e, .62).addScaledVector(n, lg * .02), b.clone().lerp(e, .88), e], [{ x: .0062, y: .0050 }, { x: .0072, y: .0042 }, { x: .0072, y: .0040 }, { x: .0060, y: .0040 }, { x: .0050, y: .0042 }], alu, { pas: [13, 4] }); o.boulette(e, .0064, alu); if (FIN > 1) o.met(tubeG(b.clone().add(V3(0, -.0105, 0)), b.clone().add(V3(0, .0105, 0)), .0042, .0042, 6), alu); nom("guidon"); } }
    if (G.faire) G.faire(Object.assign({ gd, C1: c.cadre, C2: c.cadre2, r: G.r }, o));
    return s => prises(f, s);
  }
  /* ce que tient chaque main, pour chaque prise (Coureur : saisir) : p, le milieu de la main, sur l'axe de la barre ; axe, la direction de la barre, vers l'index ; r, son rayon ;
     dos, où regarde le dos de la main ; coude et plie : voir guidons.js. Dans le repère du vélo */
  function prises(f, s) {
    const G = GUIDONS_VELO[f.guidon], A = auGuidon(f), dos = G.dos(s), L = guidonLigne(f, s), l = [0], R = {}; L.forEach((p, i) => { if (i) l.push(l[i - 1] + p.distanceTo(L[i - 1])); });
    for (const [m, q] of Object.entries(G.mains(s))) { let p, d, r = q.r;
      if (q.de) { const a = A(q.de), b = A(q.a); p = a.clone().lerp(b, .5); d = b.sub(a).normalize(); }
      else { const v = A(q); let mieux = 1e9; for (let i = 1; i < L.length; i++) { const u = L[i].clone().sub(L[i - 1]), t = Math.max(0, Math.min(1, v.clone().sub(L[i - 1]).dot(u) / u.lengthSq())), c = L[i - 1].clone().addScaledVector(u, t), e = c.distanceTo(v); if (e < mieux) { mieux = e; p = c; const w = l[i - 1] + t * u.length(), ici = x => { const k = Math.max(1, l.findIndex(y => y >= x - 1e-9)); return L[k - 1].clone().lerp(L[k], (x - l[k - 1]) / (l[k] - l[k - 1])); }, bout = l[l.length - 1]; d = ici(Math.min(bout, w + .035)).sub(ici(Math.max(0, w - .035))).normalize(); r = G.poignee && w > G.poignee * bout ? G.rPoignee || G.r + .001 : G.r; } } }
      if (d.z - s * d.x < 0) d.negate();
      R[m] = { p, axe: d.toArray(), r, dos: dos[m], plie: q.plie, coude: q.coude && A(q.coude).toArray() }; }
    return R;
  }
  /* le pneu, d'une seule peau lisse de 40 pans, du sommet à la jante. Jamais deux anneaux l'un dans l'autre : leurs facettes se dépassaient, en tirets orange qui
     tournaient avec la roue (Kiki, 23/12). Le flanc de couleur est peint par la matière (matieres.js) : « motif » = sa sorte (1 caramel, 2 crème) + la place
     sur le tour du boudin (0 au sommet, 0,5 au plus large, 1 à la jante) */
  const FLANCS = { creme: 1, ivoire: 2, flancs: 3, bande: 4 };   // 3 : les flancs de couleur, le dessus noir ; 4 : le dessus de couleur, les flancs noirs (matieres.js)
  const DECALE = .3;   // la bande s'arrête bien avant l'endroit le plus large du pneu
  // la coupe du boudin à l'angle a (0 : au sommet) ; les crampons : une coupe presque carrée, aux épaules franches, qui se reconnaît de dos
  const boudin = (a, W, carre) => { const s = Math.sin(a), c = Math.cos(a), k = carre ? 1 / Math.max(Math.abs(s), Math.abs(c)) ** .55 : 1; return [s * W * k, c * W * k]; };
  function pneuG(C, Rc, W, flanc, carre, n = 40 * FIN) {
    const demi = [0, 40, 78, 112, 135].map(d => { const a = d / 180 * PI, [x, y] = boudin(a, W, carre); return [x, y, d / 180, Math.sin(a), Math.cos(a)]; });
    demi.push([W * .4, -W - .009, .95, 1, 0]);   // le talon, enfoncé dans la jante
    const profil = demi.slice(1).reverse().map(q => [-q[0], q[1], q[2], -q[3], q[4]]).concat(demi), m = profil.length, p = [], no = [], mo = [], ix = [];
    for (let i = 0; i <= n; i++) { const a = i / n * PI * 2, ca = Math.cos(a), sa = Math.sin(a);
      for (const [x, r, t, nx, nr] of profil) { p.push(C.x + x, C.y + sa * (Rc + r), C.z + ca * (Rc + r)); no.push(nx, sa * nr, ca * nr); mo.push(flanc ? flanc + Math.min(.99, flanc === 4 ? t + DECALE : t) : 0); } }
    for (let i = 0; i < n; i++) for (let j = 0; j < m - 1; j++) { const a = i * m + j, b = a + m; ix.push(a, a + 1, b, b, a + 1, b + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(no, 3)); g.setAttribute("motif", new THREE.Float32BufferAttribute(mo, 1));
    g.setIndex(ix); g.userData.lisse = true; return g;
  }
  /* la forme qui sert au trait d'encre du pneu (dessinée deux fois : tracer, matieres.js) : seulement la moitié du boudin qui se découpe sur le décor, 320 triangles au lieu de 800, même contour */
  function contourPneu({ Rc, W }, carre, n = 40 * FIN) {
    const p = [], no = [], ix = [];
    for (let i = 0; i <= n; i++) { const a = i / n * PI * 2, ca = Math.cos(a), sa = Math.sin(a); for (let j = -2; j < 3; j++) { const [x, y] = boudin(j * PI / 4, 1, carre); p.push(x * W, sa * (Rc + y * W), ca * (Rc + y * W)); no.push(Math.sin(j * PI / 4), sa * Math.cos(j * PI / 4), ca * Math.cos(j * PI / 4)); } }
    for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) { const a = i * 5 + j, b = a + 5; ix.push(a, a + 1, b, b, a + 1, b + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(no, 3)); g.setIndex(ix); return g;
  }
  /* une plaque découpée dans le plan du vélo ou d'une roue ([vers l'avant, vers le haut]), percée si on veut ; e : son épaisseur. Ses bords sont arrondis (biseau, en mètres) et ses faces un peu bombées
     (galbe : de combien leur lumière penche au bord ; 0 : plates) : une tôle découpée à plat faisait carton. fond(r) : sa demi-épaisseur selon la distance au centre, pour une plaque creusée ou bombée */
  function plaqueG(C, bord, e, trous = [], { biseau = .0026, galbe = .5, fond } = {}) {
    const V = (q, horaire) => { const B = q.map(([z, y]) => new THREE.Vector2(z, y)); if (THREE.ShapeUtils.isClockWise(B) !== horaire) B.reverse(); return B; }, B = V(bord, false), T = trous.map(t => V(t, true)), p = [], no = [], met = (q, x, n) => { p.push(C.x + x, C.y + q.y, C.z + q.x); const l = Math.hypot(...n); no.push(n[0] / l, n[1] / l, n[2] / l); };
    if (FIN < 2) biseau = Math.min(biseau, .0001);   // en roulant : un bord droit, deux fois moins de triangles
    const dehors = Q => Q.map((q, i) => { const n = Q.length, a = Q[(i + n - 1) % n], b = Q[(i + 1) % n], u = q.clone().sub(a).normalize(), v = b.clone().sub(q).normalize(), m = new THREE.Vector2(u.y + v.y, -u.x - v.x); return m.lengthSq() < 1e-6 ? new THREE.Vector2(u.y, -u.x) : m.normalize(); });   // vers où regarde la tranche, à chaque coin
    const Q = [B, ...T].map(q => ({ q, m: dehors(q) })), face = Q.map(({ q, m }) => q.map((v, i) => v.clone().addScaledVector(m[i], -biseau))), tout = [].concat(...face), M = [].concat(...Q.map(x => x.m)), x = q => fond ? fond(q.length()) : e / 2;
    const G = fond ? tout.map(q => { const r = q.length() || 1, d = (fond(r + .003) - fond(r - .003)) / .006; return [-d * q.y / r, -d * q.x / r]; }) : null;   // une plaque creusée : sa lumière suit le creux
    for (const t of THREE.ShapeUtils.triangulateShape(face[0], face.slice(1))) for (const s of [-1, 1]) for (const i of s < 0 ? t : [t[0], t[2], t[1]]) met(tout[i], s * x(tout[i]), [s, galbe * M[i].y + (G ? G[i][0] : 0), galbe * M[i].x + (G ? G[i][1] : 0)]);
    Q.forEach(({ q, m }, k) => q.forEach((a, i) => { const j = (i + 1) % q.length, F = face[k], N = (i, s) => [s, 1.2 * m[i].y, 1.2 * m[i].x], O = i => [0, m[i].y, m[i].x];
      if (biseau > .001) for (const s of [-1, 1]) { const L = [[F[i], s * x(F[i]), N(i, s)], [q[j], 0, O(j)], [F[j], s * x(F[j]), N(j, s)], [F[i], s * x(F[i]), N(i, s)], [q[i], 0, O(i)], [q[j], 0, O(j)]]; for (const t of s < 0 ? [0, 1, 2, 3, 4, 5] : [0, 2, 1, 3, 5, 4]) met(...L[t]); }
      else { const A = s => [F[i], s * x(F[i]), O(i)], D = s => [F[j], s * x(F[j]), O(j)]; for (const t of [A(-1), D(1), D(-1), A(-1), A(1), D(1)]) met(...t); } }));
    const g = rond(new THREE.BufferGeometry()); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(no, 3)); g.userData.contour = null; return g;
  }
  // un anneau plat (un plateau, un disque de frein) : deux faces, un peu bombées par la lumière, et sa tranche
  function rondelleG(C, r0, r1, e, n, galbe = .2, tranche = true) {
    n = pans(n); const p = [], no = [], ix = [], rang = (r, x, nx, nr) => { for (let i = 0; i <= n; i++) { const a = i / n * PI * 2, s = Math.sin(a), c = Math.cos(a), l = Math.hypot(nx, nr); p.push(C.x + x, C.y + s * r, C.z + c * r); no.push(nx / l, s * nr / l, c * nr / l); } return p.length / 3 - n - 1; };
    const bande = (a, b) => { for (let i = 0; i < n; i++) ix.push(a + i, b + i, a + i + 1, b + i, b + i + 1, a + i + 1); }, h = e / 2;
    bande(rang(r1, -h, -1, galbe), rang(r0, -h, -1, -galbe)); bande(rang(r0, h, 1, -galbe), rang(r1, h, 1, galbe)); if (tranche) { bande(rang(r1, h, 0, 1), rang(r1, -h, 0, 1)); if (FIN > 1) bande(rang(r0, -h, 0, -1), rang(r0, h, 0, -1)); }
    const g = rond(new THREE.BufferGeometry()); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(no, 3)); g.setIndex(ix); return g;
  }
  // un écrou d'axe, dehors (s : de quel côté) : ce qui serre la roue
  const ecrou = (L, q, x, s, hex = "#C9CED6") => { L.push([sansTrait(tuyau([P(...q, s * x), P(...q, s * (x + .008))], .0105, 6, 2)), hex, "fort"]); if (FIN > 1) L.push([sansTrait(tuyau([P(...q, s * (x + .006)), P(...q, s * (x + .014))], .0055, 6, 2)), hex, "fort"]); };
  // une forme tournée autour de l'axe : [[rayon, demi-épaisseur], …] du bord vers le centre, les deux faces
  function tourneG(C, profil, n = 28 * FIN) {
    const Q = profil.map(([r, x]) => [r, -x]).concat(profil.slice().reverse()), m = Q.length, no = Q.map((_, j) => { const f = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; }; return f(Q[j < m / 2 ? Math.max(0, j - 1) : Math.max(m / 2, j - 1)], Q[j < m / 2 ? Math.min(m / 2 - 1, j + 1) : Math.min(m - 1, j + 1)]); }), p = [], nn = [], ix = [];
    for (let i = 0; i <= n; i++) { const a = i / n * PI * 2, ca = Math.cos(a), sa = Math.sin(a); Q.forEach(([r, x], j) => { p.push(C.x + x, C.y + sa * r, C.z + ca * r); nn.push(-no[j][1], no[j][0] * sa, no[j][0] * ca); }); }
    for (let i = 0; i < n; i++) for (let j = 0; j < m - 1; j++) { const a = i * m + j, b = a + m; ix.push(a, b, a + 1, b, b + 1, a + 1); }
    const g = rond(new THREE.BufferGeometry()); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(nn, 3)); g.setIndex(ix); return g;
  }
  function roue(L, f, c, Cc, avant, w) {   // pneu, jante et rayons (roues.js), moyeu, valve, disque, cassette ; Cc = le centre (repère de l'os : 0) ; w = sa taille (ROUES)
    const R = w.R, W = w.W, Rc = w.Rc, k = W / PNEUS.route, carre = f.pneus === "crampons", noir = "#1D1D22";
    L.push([pneuG(Cc, Rc, W, FLANCS[f.pneus] || 0, carre, carre ? pres(80, 32) : 40 * FIN), /^(couleur|flancs|bande)$/.test(f.pneus) ? c.pneu : noir, "fort", "pneu"]);
    if (carre) {   // des pavés taillés, posés en flèche sur le dessus ; aux épaules, un rang de chaque côté quand le pneu est large. Ils restent dans la largeur du pneu : de dos, son bord ne danse pas quand la roue tourne
      const n = pres(k > 1.2 ? 22 : 20, 16), h = .006 + .1 * W, haut = [], cote = [], D = PI / 180;
      const pave = (T, a, la, c0, c1, biais, h) => { const pt = (c, e, t) => { const m = (c0 + c1) / 2, q = m + (c - m) * (t ? .80 : 1), [x, y] = boudin(q, W, true), b = a + e * la * (t ? .36 : .5) - biais * Math.abs(q), s = t ? h : -.004, X = Math.max(-W, Math.min(W, x + Math.sin(q) * s)), r = Rc + y + Math.cos(q) * s; return [Cc.x + X, Cc.y + Math.sin(b) * r, Cc.z + Math.cos(b) * r]; };
        const [A, B, C, E] = [[c0, -1], [c1, -1], [c1, 1], [c0, 1]].map(([c, e]) => [pt(c, e, 0), pt(c, e, 1)]), sens = c1 > c0, face = (p, q, r, s) => T.push(...(sens ? [p, r, q, p, s, r] : [p, q, r, p, r, s])); face(A[1], E[1], C[1], B[1]); for (const [p, q] of [[A, B], [B, C], [C, E], [E, A]]) face(p[0], p[1], q[1], q[0]); };
      for (let i = 0; i < n; i++) { const a = i / n * PI * 2; for (const s of [1, -1]) { pave(haut, a, .62 * 2 * PI / n, s * 3 * D, s * 43 * D, .17, h); if (k > 1.2 && (i + (s > 0)) % 2) pave(cote, a + .9 * PI / n, .8 * 2 * PI / n, s * 51 * D, s * 74 * D, .05, h * .8); } }
      const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute([...haut, ...cote].flat(), 3)); L.push([g, "#33343B", "fort", "detail"]); }
    const rj = Rc - W - .016, sx = Math.sqrt(k), axe = avant ? EC.fAxe : EC.axeAr, mw = Math.max(.1, 2 * (axe - .012)), M = ROUES_VELO[f.roues], pt = (x, r, a) => V3(Cc.x + x, Cc.y + Math.sin(a) * r, Cc.z + Math.cos(a) * r);
    if (M.moyeu !== 0) { const h = mw / 2, Q = pres([[-h, .0125], [-h + .018, .0135], [-h + .021, .028], [-h + .029, .028], [-h + .034, .0165], [0, .0145]], [[-h, .024], [-h + .034, .0145]]), T = Q.concat(Q.slice(0, pres(-1, 2)).reverse().map(([x, r]) => [-x, r]));   // le moyeu : deux joues où s'accrochent les rayons, un fût plus fin
      L.push([tuyau(T.map(([x]) => V3(Cc.x + x, Cc.y, Cc.z)), T.map(q => q[1]), pres(12, 8)), "#C9CED6", "fort"]); }
    /* (lot 2c) ce qui est découpé porte l'étiquette « rayons » : à grande vitesse, il s'efface derrière un voile (étiquette « voile », un disque translucide, Coureur : flou des roues) */
    const met = (g, hex, tag) => L.push(tag ? [g, hex, "fort", tag] : [g, hex, "fort"]), place = V3(Cc.x, Cc.y, Cc.z);
    M.faire({ C: Cc, rj, W, mw, avant, C1: c.jante, C2: c.cadre2, pres,
      jante: (hex = c.jante) => met(anneauG(Cc, rj, .014, 28, 5).scale(sx, 1, 1), hex),
      tourner: (profil, hex, large = 1) => met(tourneG(Cc, profil.map(([r, x]) => [r, x * sx])), hex),
      lame: (pts, sec, hex, n = 6, x = 0) => met(tuyau(pts.map(([z, y]) => V3(Cc.x + x, Cc.y + y, Cc.z + z)), sec, n, 0), hex, "rayons"),   // sec : { x : sa demi-épaisseur, y : sa demi-largeur } par point, ou un rayon
      plaque: (bord, e, hex, trous, o = {}) => met(plaqueG(Cc, bord, e, trous, Object.assign({}, o, o.fond ? { fond: r => o.fond(r) * sx } : {})), hex, "rayons"),
      /* une étoile à n branches, taillée en facettes : une arête du coeur à chaque pointe (R) et à chaque creux (r) ; e, e1 : sa demi-épaisseur au coeur et au bord ; deux couleurs, une facette sur deux */
      facettes(n, R, r, a0, e, e1, teintes) { const T = teintes.map(() => []); for (let k = 0; k < 2 * n; k++) { const q = i => { const a = a0 + i * PI / n, l = i % 2 ? r : R; return [Math.cos(a) * l, Math.sin(a) * l]; }, A = q(k), B = q(k + 1), p = T[k % teintes.length], f = ([z, y], x) => p.push(Cc.x + x, Cc.y + y, Cc.z + z);
          for (const s of [-1, 1]) for (const t of s < 0 ? [[[0, 0], -e], [A, -e1], [B, -e1]] : [[[0, 0], e], [B, e1], [A, e1]]) f(...t); for (const t of [[A, -e1], [B, e1], [B, -e1], [A, -e1], [A, e1], [B, e1]]) f(...t); }
        T.forEach((p, i) => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); met(g, teintes[i], "rayons"); }); },
      /* un pétale, ses deux faces d'une seule peau : a sa direction ; forme(t, s) : [loin du centre, en travers] ; e(t, s) sa demi-épaisseur (t : 0 au coeur, 1 au bout ; s : -1 à 1 en travers), x(t, s) de combien il sort du plan, teinte(t, s) sa couleur */
      petale({ a, forme, e, x = () => 0, teinte, T, V }) { const p = [], no = [], col = [], ix = [], n = V.length, m = T.length, ca = Math.cos(a), sa = Math.sin(a), pt = (t, s, f) => { const [r, d] = forme(t, s); return new THREE.Vector3((x(t, s) + f * e(t, s)) * sx, sa * r + ca * d, ca * r - sa * d); };
        for (const f of [-1, 1]) { const o0 = p.length / 3; for (const t of T) for (const s of V) { const q = pt(t, s, f), h = .02, u = pt(Math.min(1, t + h), s, f).sub(pt(Math.max(0, t - h), s, f)), v = pt(t, Math.min(1, s + h * 2), f).sub(pt(t, Math.max(-1, s - h * 2), f)), N = v.cross(u).normalize(); if (N.x * f < 0) N.negate(); p.push(Cc.x + q.x, Cc.y + q.y, Cc.z + q.z); no.push(N.x, N.y, N.z); const c = couleur(teinte(t, s)); col.push(c.r, c.g, c.b); }
          for (let i = 0; i < m - 1; i++) for (let j = 0; j < n - 1; j++) { const A = o0 + i * n + j, B = A + n; f < 0 ? ix.push(A, B, A + 1, A + 1, B, B + 1) : ix.push(A, A + 1, B, A + 1, B + 1, B); } }
        const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(no, 3)); g.setIndex(ix); Object.assign(g.userData, { lisse: true, teintes: Float32Array.from(col) }); sansTrait(g); met(g, teinte(.5, 0), "rayons"); },
      // un dessin posé sur les deux faces, à la demi-épaisseur x(rayon)
      dessin(bord, hex, x) { const p = [], no = [], B = bord.map(q => new THREE.Vector2(...q)); if (THREE.ShapeUtils.isClockWise(B)) B.reverse(); const f = (q, s) => { p.push(Cc.x + s * x(q.length()) * sx, Cc.y + q.y, Cc.z + q.x); no.push(s, .1 * q.y / rj, .1 * q.x / rj); };
        for (const [a, b, d] of THREE.ShapeUtils.triangulateShape(B, [])) { for (const i of [a, b, d]) f(B[i], -1); for (const i of [a, d, b]) f(B[i], 1); } const g = rond(new THREE.BufferGeometry()); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(no, 3)); met(g, hex, "rayons"); },
      // un morceau d'anneau peint sur la jante, de l'angle a0 à a1, du rayon r0 à r1, ses bouts en biais ; x(r) : la demi-épaisseur de la jante à cet endroit
      ecusson(a0, a1, r0, r1, biais, hex, x) { const n = Math.max(1, Math.round((a1 - a0) / (2 * PI) * 28 * FIN)), m = 2, p = [], no = [], ix = []; for (const s of [-1, 1]) { const o0 = p.length / 3; for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const r = r0 + (r1 - r0) * j / m, a = a0 + (a1 - a0) * i / n + biais * (j / m - .5), d = (x(r + .002) - x(r - .002)) / .004; p.push(Cc.x + s * (x(r) + .0008) * sx, Cc.y + Math.sin(a) * r, Cc.z + Math.cos(a) * r); const l = Math.hypot(1, d); no.push(s / l, -d * Math.sin(a) / l, -d * Math.cos(a) / l); }
          for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = o0 + i * (m + 1) + j, b = a + m + 1; s < 0 ? ix.push(a, a + 1, b, b, a + 1, b + 1) : ix.push(a, b, a + 1, b, b + 1, a + 1); } }
        const g = rond(new THREE.BufferGeometry()); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(no, 3)); g.setIndex(ix); met(g, hex, "rayons"); },
      // le coeur : bombé des deux côtés ; Q : [où (0 le milieu, 1 le bout), rayon] ; long : jusqu'où il va de chaque côté
      dome(Q, hex, long = Math.min(.03, mw / 2 - .012)) { long = Math.min(long, mw / 2 - .01); for (const s of [-1, 1]) { const T = s < 0 ? Q.slice().reverse() : Q; met(sansTrait(tuyau(T.map(([t]) => place.clone().add(V3(s * t * long, 0, 0))), T.map(q => q[1]), pres(16, 10), s < 0 ? 1 : 2)), hex); } },
      // des grains posés sur le coeur, des deux côtés : [rayon, combien, à quelle hauteur, grosseur]
      grains(G, hex) { for (const [r, n, h, q] of G) for (let k = 0; k < n; k++) for (const s of [-1, 1]) { const a = (k + (n % 2) * .5) / n * 2 * PI; met(sansTrait(bouleG(V3(Cc.x + s * h, Cc.y + Math.sin(a) * r, Cc.z + Math.cos(a) * r), q, 1, 1, .7, 1)), hex); } },
      // la virgule peinte sur le cône d'un réacteur ; r : son rayon, long : la hauteur du cône
      virgule(r, long, hex) { long = Math.min(long, mw / 2 - .01); const n = pres(16, 8); for (const s of [-1, 1]) { const p = [], no = [], ix = [], X = q => long * Math.sqrt(Math.max(0, 1 - Math.pow(q / .061, 1.7))) + .0018; for (let i = 0; i <= n; i++) { const t = i / n, a = s * (.4 + 4.4 * t), q0 = r * (.12 + .74 * t), l = .0085 * Math.sin(PI * Math.min(1, .1 + t * .9)); for (const d of [-1, 1]) { const q = Math.max(.001, q0 + d * l); p.push(Cc.x + s * X(q), Cc.y + Math.sin(a) * q, Cc.z + Math.cos(a) * q); no.push(s, 1.1 * Math.sin(a) * q / .06, 1.1 * Math.cos(a) * q / .06); } }
          for (let i = 0; i < n; i++) { const a = 2 * i; ix.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } const g = rond(new THREE.BufferGeometry()); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(no, 3)); g.setIndex(ix); met(g, hex, "rayons"); } },
      fil: (a, b, r, hex) => met(sansTrait(tuyau([pt(...a), pt(...b)], r, 4, 0)), hex, "rayons"), anthere: (q, r, hex) => met(sansTrait(bouleG(pt(...q), r, 1, 1, .8, pres(1, 0))), hex, "rayons"),
      rayon: (a, b, r, hex, mat = "fort") => L.push([tubeG(pt(...a), pt(...b), r, r, 4, 0), hex, mat, "rayons"]),
      moyeu: (Q, hex) => L.push([tuyau(Q.map(([x]) => V3(Cc.x + x * (mw - .008), Cc.y, Cc.z)), Q.map(q => q[1]), pres(12, 8)), hex, "fort"]),
      voile: Q => Q.forEach(([a, b, hex], i) => L.push([new THREE.RingGeometry(a, b, 28, 1).rotateY(PI / 2).translate(Cc.x + i * .002, Cc.y, Cc.z), hex, "voile", "voile"])) });
    // (lot 2c) le disque de frein, à gauche, entre le moyeu et la fourche (ou le cadre) ; la cassette à droite, sur la roue arrière
    if (disques(f)) { const xr = axe - .021; const D = Cc.clone().add(V3(xr, 0, 0));   // une piste d'acier, cinq bras en biais, un coeur noir
      L.push([rondelleG(D, .058, .078, .0025, 22, .16, false), "#C9CED6", "fort"], [disqueG(D, .032, .006, 10), "#2A2B30", "fort"]);
      for (let k = 0; k < 5; k++) { const a = k * PI * .4, q = (r, d) => [Math.cos(a + d) * r, Math.sin(a + d) * r]; L.push([plaqueG(D, [q(.028, -.3), q(.06, .16), q(.06, .34), q(.028, .12)], .003, [], { biseau: 0 }), "#2A2B30", "fort", "rayons"]); } }
    if (!avant) {
      if (modele(f).mono) L.push([disqueG(Cc.clone().add(V3(-(axe - .023), 0, 0)), BMX_P, .003, 14), "#B4BAC2", "fort"]);
      else for (let k = 0; k < PIGNONS.length; k++) L.push([disqueG(Cc.clone().add(V3(-(axe - .012 - k * PAS_P), 0, 0)), PIGNONS[k], .0022, 14, k < PIGNONS.length - 1 ? 1 : 3), k % 2 ? "#8E949C" : "#B4BAC2", "fort", "detail"]);
      L.push([disqueG(Cc.clone().add(V3(-(axe - .023), 0, 0)), .02, .028, 10), "#3A3C44", "fort"]);   // le corps de la cassette
    }
    if (!M.voile || M.valve === 0) return;   // une roue pleine : sa valve ne se voit pas
    // la valve, sur la jante, à la couleur d'un rayon ; elle s'efface avec eux. Pas de bouchon noir : de loin, c'était un point qui flottait seul dans la roue
    const pv = Cc.clone().add(V3(0, -(rj - .01), 0));
    L.push([tubeG(pv, pv.clone().add(V3(0, .042, 0)), .004, .0032, 5, 2), "#A9AFB8", "fin", "rayons"]);
  }
  function pedalier(L, f, c) {   // plateau et manivelles (l'os « pedalier » est au boîtier : centre 0) ; le plateau s'écarte avec les bases
    const xp = -EC.plateau;
    // les plateaux tiennent à une étoile à cinq branches, noire (des anneaux qui flottaient, jusqu'au 30/12)
    L.push([rondelleG(V3(xp, 0, 0), .0835, .1035, .005, pres(24, 20)), "#C9CED6", "fort"]); if (deuxPlateaux(f)) L.push([rondelleG(V3(xp + .0068, 0, 0), .0605, .0765, .0045, pres(20, 18), .2, FIN > 1), "#9EA4AC", "fort"]);   // (lot 2d) le petit plateau, à l'intérieur
    const etoile = []; for (let k = 0; k < 5; k++) for (const [q, d] of pres([[.034, -.5], [.05, -.2], [.0905, -.1], [.0905, .1], [.05, .2]], [[.036, -.45], [.0905, -.1], [.0905, .1]])) etoile.push([Math.cos(k * PI * .4 + d + .3) * q, Math.sin(k * PI * .4 + d + .3) * q]);
    L.push([plaqueG(V3(xp - .001, 0, 0), etoile, .0095, [], { biseau: .002 }), "#25262B", "fort"], [disqueG(V3(xp - .004, 0, 0), .026, .016, 12, 1), "#25262B", "fort"]);
    for (const s of [1, -1]) {   // une manivelle : large au milieu, qui s'affine jusqu'à la pédale, les deux bouts arrondis
      const x0 = Math.max(.07, -xp + .01), d = s > 0 ? -1 : 1, q = (t, x) => V3(s * x, d * MANIV * t, 0), o = (x, y) => ({ x, y });
      L.push([sansTrait(tuyau(pres([q(-.11, x0), q(-.085, x0), q(0, x0), q(.2, x0 + .003), q(.6, .083), q(.94, .086), q(1.03, .086), q(1.065, .086)], [q(-.09, x0), q(.05, x0), q(.35, x0 + .004), q(1.05, .086)]),
        pres([o(.006, .009), o(.0085, .0155), o(.0105, .0195), o(.0095, .0145), o(.0082, .0108), o(.0082, .0112), o(.0075, .0098), o(.005, .006)], [o(.008, .0135), o(.0105, .0190), o(.0092, .0130), o(.0075, .0100)]), 8)), "#25262B", "fort"]);
      if (FIN > 1) L.push([sansTrait(disqueG(V3(s * (x0 + .0095), 0, 0), .0085, .005, 10, s > 0 ? 2 : 1)), "#C9CED6", "fort"]); }   // sa vis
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
     compteur à aiguille. */
  function barreDe(f) {   // le milieu du cintre (là où serre la potence) et son rayon, selon le guidon
    const G = GUIDONS_VELO[f.guidon], q = auGuidon(f)([0, 0, 0]); return { u: q.z, v: q.y, r: G.r };
  }
  function compteur(L, f, c) {
    if (f.compteur === "aucun") return;
    const M = COMPTEURS_VELO[f.compteur], B = barreDe(f), noir = "#25262B", gris = "#3A3C44", penche = M.penche || -.24, pied = V3(0, B.v + .015 + (M.monte || 0), B.u + .068), o = etal(L, ([u, v, x]) => V3(x, v, u).applyAxisAngle(V3(1, 0, 0), penche).add(pied));
    // la monture : deux colliers de part et d'autre de la potence, un bras courbe chacun, une platine
    for (const s of [1, -1]) { const x = s * .0345; o.met(disqueG(V3(x, B.v, B.u), B.r + .0045, .0085, 9), gris); o.met(tuyau(courbe([V3(x, B.v + .004, B.u + B.r), V3(x * .94, B.v + .010, B.u + B.r + .018), V3(x * .42, pied.y - .008, pied.z - .010), V3(0, pied.y - .006, pied.z)], pres(9, 4)), pres(.0050, .0056), pres(6, 5), 0), gris); }
    o.tourne([0, -.0085, 0], [0, 1, 0], [[0, .012], [.004, .0165], [.0095, .0165]], noir, { n: 8 });
    // l'écran, vu par le coureur : [vers la droite, vers le haut de l'écran] ; son dessus regarde le ciel
    const H = V3(0, 1, 0).applyAxisAngle(V3(1, 0, 0), penche), dalle = (bord, h, hex) => o.plat(bord.map(([x, y]) => [y, h, -x]), hex, H), rect = (x, y, l, t, h, hex) => dalle([[x, y], [x + l, y], [x + l, y + t], [x, y + t]], h, hex);
    const { coussin } = o; M.faire(Object.assign(o, { C1: c.cadre, C2: c.cadre2, dalle, rect, coussin: (q, d, r, hex, p) => coussin(q, d, r, hex, Object.assign({ a: -penche }, p)),
      arrondi: (l, t, r) => { const n = pres(4, 1), Q = []; [[1, 1], [-1, 1], [-1, -1], [1, -1]].forEach(([a, b], k) => { for (let i = 0; i <= n; i++) { const q = (k + i / n) * PI / 2; Q.push([a * (l / 2 - r) + r * Math.cos(q), b * (t / 2 - r) + r * Math.sin(q)]); } }); return Q; },
      ligne(P, l, h, hex) { const n = P.length, m = i => { const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / d * l / 2, (b[0] - a[0]) / d * l / 2]; }; for (let i = 0; i < n - 1; i++) { const p = m(i), q = m(i + 1), a = P[i], b = P[i + 1]; dalle([[a[0] - p[0], a[1] - p[1]], [b[0] - q[0], b[1] - q[1]], [b[0] + q[0], b[1] + q[1]], [a[0] + p[0], a[1] + p[1]]], h, hex); } },
      chiffres(t, x, y, g, h, hex) { const l = g * .55, e = g * .15, S = { a: [0, g - e, l, e], g: [0, (g - e) / 2, l, e], d: [0, 0, l, e], f: [0, g / 2, e, g / 2], b: [l - e, g / 2, e, g / 2], e: [0, 0, e, g / 2], c: [l - e, 0, e, g / 2] }, N = ["abcdef", "bc", "abged", "abgcd", "fgbc", "afgcd", "afgedc", "abc", "abcdefg", "abcdfg"]; [...t].forEach((k, i) => { for (const q of N[+k]) { const [a, b, w, v] = S[q]; rect(x + i * g * .76 + a, y + b, w, v, h, hex); } }); } }));
  }
  // un bidon le long du segment a → b (rayon du tube rT), du côté de « vers » ; le bouchon au bout tB (fraction de a vers b)
  function bidonSur(L, a, b, rT, vers, t0, tB, c) {
    const d = b.clone().sub(a), lg = d.length(); d.normalize();
    const n = vers.clone().addScaledVector(d, -vers.dot(d)).normalize(), rb = .034, lb = .19, ecart = rT + .006 + rb;
    const sens = tB > t0 ? 1 : -1, m0 = a.clone().addScaledVector(d, lg * t0), p0 = m0.clone().addScaledVector(n, ecart), p1 = p0.clone().addScaledVector(d, lb * sens);
    const ax = d.clone().multiplyScalar(sens), lat = ax.clone().cross(n), blanc = "#F2F0E8";
    // la gourde : un fond rond, la taille où la main se ferme, une épaule ; sa bande de couleur, son bouchon, sa tétine. h, r le long de son axe
    const corps = [[0, .0290], [.0035, .0335], [.012, rb], [.074, rb], [.083, .0308], [.092, .0296], [.108, .0296], [.117, .0308], [.126, rb], [.170, rb], [.181, .0315], [.188, .0265]], tour = (Q, hex, n = pres(12, 8)) => L.push([sansTrait(tourAG(p0, p1, Q, n)), hex, "fort", "bidon"]), fond = [0, 0];
    if (FIN > 1) { tour([fond, corps[0], ...corps.slice(1, 3), [.018, rb]], blanc); tour([[.018, rb], [.064, rb]], c.cadre); tour([[.064, rb], [.069, rb]], c.cadre2); tour([[.069, rb], ...corps.slice(3)], blanc); for (const h of [.140, .150, .160]) tour([[h - .0011, rb + .0001], [h, rb + .0009], [h + .0011, rb + .0001]], "#D5D3CB");
      const cr = [.1885, .0292]; tour([[.1885, .0262], cr, cr, [.207, .0292], [.2105, .0272], [.2140, .0190], [.2150, .0100]], c.cadre2); tour([[.2145, .0098], [.2220, .0092], [.2235, .0112], [.2280, .0112], [.2295, .0080], [.2300, 0]], "#1C1C22", 8); }
    else { tour([fond, [0, .030], [.012, rb], [.020, rb]], blanc); tour([[.020, rb], [.066, rb]], c.cadre); tour([[.066, rb], [.100, .0296], [.126, rb], [.176, rb], [.188, .027]], blanc); tour([[.186, .0290], [.207, .0290], [.2140, .0180]], c.cadre2); tour([[.212, .0110], [.2285, .0100], [.2290, 0]], "#1C1C22", 6); }
    BIDON = { centre: p0.clone().lerp(p1, .5), axe: ax.clone(), n: n.clone(), r: rb, haut: p0.distanceTo(p1) / 2 + .036 };   // (lot 2c) d'où le coureur le prend
    // la cage : une platine vissée sur le tube, deux bras qui partent du pied, embrassent la gourde et se rejoignent devant
    const o = etal(L, q => q), en = (h, r, th) => p0.clone().addScaledVector(ax, h).addScaledVector(n, -Math.cos(th) * r).addScaledVector(lat, Math.sin(th) * r), noir = "#2A2B30", R = rb + .0042;
    o.fil([en(.002, R - .001, 0), en(.075, R - .001, 0), en(.140, R - .001, 0)], pres([{ x: .0105, y: .0028 }, { x: .0120, y: .0028 }, { x: .0085, y: .0028 }], .0062), noir, { n: pres(8, 5), pas: [7, 2] });
    for (const h of [.036, .108]) L.push([sansTrait(tubeG(en(h, R, 0), en(h, ecart - rT * .6, 0), .0062, .0062, pres(8, 5))), "#6F7680", "fort"]);
    for (const s of [1, -1]) o.fil([en(.004, R, 0), en(.010, R, s * .7), en(.040, R + .0012, s * 1.45), en(.085, R + .0006, s * 1.95), en(.118, R - .0012, s * 2.55), en(.124, R - .0010, s * PI)], .0034, noir, { n: pres(6, 4), pas: [31, 5], bouts: 0 });
    o.fil([en(-.0035, R * .72, 0), en(-.0045, R * .3, PI), en(.004, R + .0005, PI), en(.018, R + .0008, PI)], pres([.0040, .0036, .0036, .0022], .0036), noir, { n: pres(6, 4), pas: [13, 4] });   // le talon, sous la gourde
  }
  /* ---- les outils des accessoires (accessoires.js) : pour une liste de pièces L, tout se place en [u, v, x] */
  const outils = L => { const Q = q => P(...q); return Object.assign(etal(L, Q), {
    tube: (pts, r, hex, n = 8, trait = true) => tube(L, pts.map(Q), r, hex, { n, trait: trait ? 6 : 0 }),
    boite: (q, w, h, d, hex) => L.push([sansTrait(boiteG(Q(q), w, h, d)), hex, "fort"]),   // largeur, hauteur, longueur ; un détail, sans trait
    boule: (q, [a, b, d], hex, { det = 1, dome } = {}) => { const g = bouleG(Q(q), 1, d, b, a, det); if (a < .05) sansTrait(g);
      if (dome) { const I = g.index, A = g.attributes.position, t = [], n = I ? I.count : A.count; for (let i = 0; i < n; i += 3) { const k = [0, 1, 2].map(j => I ? I.getX(i + j) : i + j); if (k.some(j => A.getY(j) > q[1] - b * .3)) t.push(...k); } g.setIndex(t); }   // dome : posée dans une caisse, son dessous ne se voit pas
      L.push([g, hex, "fort"]); },
    disque: ([u, v, x], r, e, hex, [c, s] = [-1, 0]) => L.push([sansTrait(tuyau([P(u - c * e / 2, v - s * e / 2, x), P(u + c * e / 2, v + s * e / 2, x)], r, 12, 2)), hex, "fort"]),   // tourné vers l'arrière, ou vers [c, s]
    // un bloc aux coins coupés : son milieu, ses trois demi-mesures [longueur, hauteur, largeur], et ce qu'il garde en bas de sa longueur et de sa largeur
    bloc([u, v, x], [a, h, l], hex, [ka, kl]) { const m = Math.min(a, l) * .45, B = [[a, l - m], [a - m, l], [m - a, l], [-a, l - m], [-a, m - l], [m - a, -l], [a - m, -l], [a, m - l]], bas = B.map(([p, q]) => P(u + p * ka, v - h, x + q * kl)), haut = B.map(([p, q]) => P(u + p, v + h, x + q)), t = [], met = (...q) => { for (const e of q) t.push(e.x, e.y, e.z); };
      for (let i = 0; i < 8; i++) { const j = (i + 1) % 8; met(bas[i], haut[j], haut[i], bas[i], bas[j], haut[j]); if (i > 1) met(haut[0], haut[i - 1], haut[i], bas[0], bas[i], bas[i - 1]); }
      const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(t, 3)); L.push([g, hex, "fort"]); },
    // un cageot : son pied [u, v], ses demi-mesures en bas puis en haut, sa hauteur, une couleur par rang, l'épaisseur, le fond, le jour entre deux rangs
    caisson([u, v], [a0, l0], [a1, l1], h, rangs, e, fond, jour = 0) { const coin = (t, p, q) => P(u + p * (a0 + (a1 - a0) * t), v + h * t, q * (l0 + (l1 - l0) * t)), n = rangs.length;
      for (const [A, B] of [[[1, -1], [1, 1]], [[1, 1], [-1, 1]], [[-1, 1], [-1, -1]], [[-1, -1], [1, -1]]]) rangs.forEach((hex, i) => { const t0 = i / n + (i ? jour : 0), t1 = (i + 1) / n - (i < n - 1 ? jour : 0); plancheG(L, coin(t0, ...A), coin(t0, ...B), coin(t1, ...B), coin(t1, ...A), hex, e); });
      plancheG(L, coin(.02, 1, 1), coin(.02, 1, -1), coin(.02, -1, -1), coin(.02, -1, 1), fond, e); },
    toile(q, hex) { const [a, b, d, e] = q.map(Q), t = []; for (const w of [a, b, d, a, d, e, a, d, b, a, e, d]) t.push(w.x, w.y, w.z); const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(t, 3)); L.push([g, hex, "fort"]); },   // un tissu, visible des deux côtés
    // un tissu léger : une peau vue des deux côtés, ses plis doux
    voile(G, hex, envers = hex) { const a = peauG(G.map(R => R.map(Q)), { tour: false }), b = a.clone(), I = Array.from(b.index.array); for (let i = 0; i < I.length; i += 3) [I[i], I[i + 1]] = [I[i + 1], I[i]]; b.setIndex(I); const N = b.attributes.normal.array; for (let i = 0; i < N.length; i++) N[i] = -N[i]; rond(b); L.push([sansTrait(a), hex, "fort"]); if (envers) L.push([sansTrait(b), envers, "fort"]); },
    aile: (w, a0, a1, hex, n) => coqueRoue(L, w, a0, a1, hex, { n }) }); };
  const aUnPorte = f => (f.extras || []).some(x => (ACCESSOIRES_VELO[x] || {}).porte);
  function accessoires(parOs, f, c) {
    const Lv = parOs.velo, E = etabli(Lv, f, c), v = outils(Lv), B = modele(f).bidon ? modele(f).bidon(E) : [long(HT_HAUT, D_DIR, departOblique(f)), BB, .027 * 1.12, [0, 1, -.3]], d = [B[1][0] - B[0][0], B[1][1] - B[0][1]], l = Math.hypot(...d), k = (B[3][2] * d[0] + B[3][1] * d[1]) / l / l, n = [B[3][2] - k * d[0], B[3][1] - k * d[1]], m = Math.hypot(...n);
    const o = Object.assign(E, { v, d: outils(parOs.direction), r: outils(parOs.fourche_bas), cote: [[...B[0], 0], [...B[1], 0], B[2], [n[0] / m, n[1] / m, 0]], barre: x => { const q = barreEn(f, x); return [q.z, q.y, x]; }, cloche: GUIDONS_VELO[f.guidon].cloche || .09, rBarre: (GUIDONS_VELO[f.guidon].rPoignee || GUIDONS_VELO[f.guidon].r) + .0004, poche: SELLES_VELO[f.selle].poche || [-.061, 0], CS: c.selle, sombre, attache: faire => { const x = NOM; nom("attache"); faire(); nom(x); }, gardeBoue: modele(f).gardeBoue, basSelle: (SELLES_VELO[f.selle].poche || [-.061])[0] - .012,
      /* une hampe souple, comme sur les vélos d'enfant : boulonnée à l'axe de la roue arrière, à droite, elle s'écarte en montant : jamais devant son dos ; ou plantée au bout du porte-bagages */
      mat(h, x1) { const r = AR[0] - .222, X = EC.axeAr + .015, blanc = "#E9E7DF", poser = () => {
          const Q = E.porte ? [[AR[0] - .190, .752, -.055], [r + .006, .757, -.061], [r - .012, .785, -.066], [r - .022, .90, -.066 + (x1 + .066) * .115 / (h - .785)], [r - .030, h, x1]] : [[AR[0], AR[1] - .012, -X], [AR[0] - .004, AR[1] + .05, -X], [AR[0] - .034, .62, -X + (x1 + X) * .27 / (h - AR[1])], [AR[0] - .052, .90, -X + (x1 + X) * .55 / (h - AR[1])], [AR[0] - .070, h, x1]];
          if (E.porte) v.tourne([r + .010, .757, -.060], [r - .012, .780, -.066], [[-.004, .0085], [.022, .0085]], "#3A3C44", { n: 6 }); else v.tourne([AR[0], AR[1], -X + .008], [AR[0], AR[1], -1], pres([[0, .0130], [.0125, .0130], [.0125, .0080], [.0165, .0080], [.0175, 0]], [[0, .0130], [.0145, .0110], [.0155, 0]]), "#3A3C44", { n: 8 });
          v.fil(Q, Q.map((_, i) => .0056 - .0026 * i / (Q.length - 1)), blanc, { n: 5, pas: [41, Q.length + 1] }); const [p0, p1, p2] = Q.slice(-3), R = Q[Q.length - 1].slice(), l = Math.hypot(...p2.map((c, i) => c - p1[i]));
          R.sur = d => { const t = 1 - d / l; return p0.map((a, i) => (-.5 * t ** 3 + t * t - .5 * t) * a + (1.5 * t ** 3 - 2.5 * t * t + 1) * p1[i] + (1.5 * t * t + .5 * t - t ** 3) * p2[i]); }; return R; }; let R; o.attache(() => { R = poser(); }); return R; },   // elle a le droit de toucher ce qui tient à l'axe : les repose-pieds, l'arceau, les tiges d'un garde-boue
      /* un moulin de papier : chaque aile est un coin de la feuille, sa pointe à plat, l'autre moitié rabattue en cornet jusqu'au bouton : on y voit l'envers, de l'autre couleur */
      moulin(q, r, teintes) { const L = parOs.moulin, w = outils(L); L.centre = P(...q); const n = 6, m = pres(10, 3), k = pres(5, 1), l0 = L.length, bez = (a, b, c, d, t) => a * (1 - t) ** 3 + 3 * b * t * (1 - t) ** 2 + 3 * c * t * t * (1 - t) + d * t ** 3;
        const bord = t => [bez(r, r * .99, r * .74, r * .20, t), bez(0, r * .46, r * .88, r * .34, t)];   // le tour d'une aile, de sa pointe au pli
        for (let i = 0; i < n; i++) { const a = i / n * 2 * PI, ca = Math.cos(a), sa = Math.sin(a), aile = (t0, t1, m, k, z) => Array.from({ length: m + 1 }, (_, i) => { const [x, y] = bord(t0 + (t1 - t0) * i / m); return Array.from({ length: k + 1 }, (_, j) => { const e = .04 + .96 * j / k; return [z(e, i / m), (sa * x + ca * y) * e, (ca * x - sa * y) * e]; }); });
          w.voile(aile(0, 1, m, 1, e => .004 * e), teintes[0], teintes[1]);
          w.voile(aile(.30, 1, m, k, (e, t) => -.004 - .026 * (1 - e) - .024 * Math.sqrt(Math.max(0, 1 - e * e)) * Math.sin(PI * (.12 + .60 * t))), teintes[1], pres(teintes[1], null)); }
        w.tourne([.012, 0, 0], [-1, 0, 0], pres([[-.020, .005], [.060, .005], [.060, .0130], [.065, .0155], [.071, .0125], [.0735, 0]], [[-.020, .006], [.062, .014], [.073, 0]]), "#F2B82E", { n: 8 }); for (let i = l0; i < L.length; i++) L[i][3] = "detail"; } });
    for (const x of f.extras) if (ACCESSOIRES_VELO[x]) { nom("extra " + x); ACCESSOIRES_VELO[x].faire(o); }
  }
  function extras(Lv, Ld, f, c) {
    const ex = new Set(f.extras || []);
    nom("extra bidon");
    if (ex.has("bidon")) {   // le bidon dans son porte-bidon, posé SUR un vrai tube : le tube oblique, ou le tube de selle du col de cygne
      const B = modele(f).bidon && modele(f).bidon(etabli(Lv, f, c));   // [A, B, rayon du tube, vers où, départ, bouchon]
      if (B) bidonSur(Lv, P(...B[0]), P(...B[1]), B[2], V3(...B[3]), B[4], B[5], c);
      else bidonSur(Lv, P(...long(HT_HAUT, D_DIR, departOblique(f))), P(...BB), .027 * 1.12, V3(0, 1, -.3), .5, .2, c);
    }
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
    const stp = long(BB, D_SELLE, (modele(f).haut || .5) - .04), avant = avantDe(f);   // stp : le haut des haubans
    const rimX = .014 * Math.sqrt(EC.W / PNEUS.route) + .005;
    nom("freins");
    if (!disques(f)) {
      // l'étrier : son corps au-dessus du pneu, deux bras qui descendent de part et d'autre, les patins contre la jante
      const etrier = (L, C, a, w) => { const d = dUV(a), rb = w.R + .028, rp = w.Rc - w.W - .012, hw = EC.W + .009, corps = C.clone().addScaledVector(d, rb);
        const h = C.clone().addScaledVector(d, rp), q = (x, t) => corps.clone().lerp(h, t).add(V3(x, 0, 0)), o = (x, y) => ({ x, y });   // un arceau d'un seul tenant : d'un patin à l'autre, par-dessus le pneu
        L.push([sansTrait(tuyau(pres([q(-hw, 1.02), q(-hw - .001, .35), q(-hw * .62, -.22), q(0, -.3), q(hw * .62, -.22), q(hw + .001, .35), q(hw, 1.02)], [q(-hw, 1.02), q(-hw - .001, .2), q(0, -.34), q(hw + .001, .2), q(hw, 1.02)]), pres([o(.0042, .006), o(.0048, .0075), o(.0052, .0095), o(.0056, .0115), o(.0052, .0095), o(.0048, .0075), o(.0042, .006)], [o(.0042, .006), o(.0048, .008), o(.0056, .0115), o(.0048, .008), o(.0042, .006)]), 6)), noir, "fort"]);
        if (FIN > 1) L.push([sansTrait(tuyau([corps.clone().addScaledVector(d, .004).add(V3(0, 0, .009)), corps.clone().addScaledVector(d, .004).add(V3(0, 0, .017))], .0055, 8, 2)), alu, "fort"]);
        for (const s of [1, -1]) L.push([sansTrait(boiteA(h.clone().add(V3(s * (rimX + (hw - rimX) * .45), 0, 0)), Math.max(.006, hw - rimX), .012, .032, a + PI / 2)), "#1C1C22", "fort"]);
        return corps.clone().addScaledVector(d, .016); };
      fin.av = etrier(Ld, AVp, angleUV(AV, cour) - .085, ROUES.av);
      // derrière : un pont entre les haubans, l'étrier accroché dessous
      const a = angleUV(AR, stp), Ls = Math.hypot(stp[0] - AR[0], stp[1] - AR[1]), t = (ROUES.ar.R + .028) / Ls, xs = EC.axeAr + (.016 - EC.axeAr) * t, q = ARp.clone().addScaledVector(dUV(a), ROUES.ar.R + .028);
      Lv.push([tubeG(q.clone().add(V3(-xs, 0, 0)), q.clone().add(V3(xs, 0, 0)), .007, .007, 6), c.cadre, "fort"]);
      fin.ar = etrier(Lv, ARp, a, ROUES.ar);
    } else {
      // le disque est sur la roue (roue()) ; l'étrier sur son bord, derrière la jambe de fourche (ou entre les bases et les haubans)
      const ac = angleUV(AV, cour), xa = EC.fAxe - .021, ea = AVp.clone().addScaledVector(dUV(ac + .48), .072).add(V3(xa + .004, 0, 0)), La = avant === "suspendue" ? Lb : Ld;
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
    const sans = !!modele(f).mono, deux = deuxPlateaux(f), noir = "#2A2B30", alu = "#B4BAC2";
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
      Lv.push([plaqueG(V3(-(EC.axeAr + .009), 0, 0), [[.012, .002], [.004, .011], [-.010, .006], [-.021, -.020], [-.012, -.030], [-.001, -.022]].map(([z, y]) => [AR[0] + z, AR[1] + y]), .009), noir, "fort"]);   // la patte, puis le corps : un losange articulé, sa face claire
      Lv.push([sansTrait(tuyau([P(AR[0] - .017, AR[1] - .018, xo), P(AR[0] - .014, AR[1] - .032, xo - .003), P(AR[0] - .007, AR[1] - .055, xo)], [{ x: .010, y: .0125 }, { x: .0115, y: .0155 }, { x: .009, y: .0125 }], 8)), noir, "fort"],
        [plaqueG(V3(xo - .013, 0, 0), [[-.022, -.022], [-.012, -.019], [-.002, -.046], [-.010, -.052]].map(([z, y]) => [AR[0] + z, AR[1] + y]), .006, [], { biseau: .002 }), alu, "fort"]);
      Lv.push([tubeG(P(AR[0] - .008, AR[1] - .05, xo), P(...G1, xc - .012), .006, .006, 5), noir, "fort", "chape"]);
      const aC = angleUV(G1, G2);
      for (const dx of [-.0095, .0095]) { const m = pres(9, 3), d = [Math.cos(aC), Math.sin(aC)], bord = [];   // une joue de la chape : arrondie autour de chaque galet, plus fine au milieu
        for (const [G, s, r] of [[G1, -1, .0165], [G2, 1, .0145]]) for (let i = 0; i <= m; i++) { const t = aC + (s > 0 ? -PI / 2 : PI / 2) + PI * i / m; bord.push([G[0] + Math.cos(t) * r, G[1] + Math.sin(t) * r]); }
        Lv.push([plaqueG(V3(xc + dx, 0, 0), bord, .003, [], { biseau: .001 }), dx < 0 ? noir : "#3A3C44", "fort", "chape"]); }
      for (const G of [G1, G2]) Lv.push([disqueG(P(...G, xc), .016, .007, 12), "#1C1C22", "fort", "chape"], [disqueG(P(...G, xc), .006, .021, 8), alu, "fort", "chape"]);
      der = P(AR[0] - .008, AR[1] - .004, -(EC.axeAr + .016));
      if (deux) {   // le dérailleur avant : un collier sur le tube de selle, la chape au-dessus du plateau (étiquette « chapeAv » : elle suit le plateau)
        const q = long(BB, D_SELLE, .128), rT = modele(f).rSelle ? modele(f).rSelle / .85 : .027;
        Lv.push([tubeG(P(...long(q, D_SELLE, -.012)), P(...long(q, D_SELLE, .012)), rT * .85 + .004, rT * .85 + .004, 10), noir, "fort"]);
        const m = pres(9, 2), arc = (r, s) => Array.from({ length: m + 1 }, (_, i) => { const a = 1.78 - .72 * (s > 0 ? i : m - i) / m, k = r + (r > .12 ? .004 * Math.sin(PI * i / m) : 0); return [BB[0] + Math.cos(a) * k, BB[1] + Math.sin(a) * k]; });   // la fourchette suit l'arrondi du plateau
        for (const dx of [-.0095, .0095]) Lv.push([plaqueG(V3(-EC.plateau + dx, 0, 0), [...arc(R_CHAINE + .003, 1), ...arc(R_CHAINE + .019, -1)], .003, [], { biseau: .001 }), dx < 0 ? alu : noir, "fort", "chapeAv"]);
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
    const c1 = couleur("#6E747D"), c2 = couleur(FIN > 1 ? "#454952" : "#676C75");   // en roulant, une teinte presque unie : de loin, des maillons contrastés feraient un pointillé qui scintille
    for (let i = 0; i < lien; i++) for (let f2 = 0; f2 < 2; f2++) { const b = (i * 2 + f2) * 4, k = i % 2 ? c2 : c1;
      for (let q = 0; q < 4; q++) { nor[(b + q) * 3] = f2 ? 1 : -1; col[(b + q) * 3] = k.r; col[(b + q) * 3 + 1] = k.g; col[(b + q) * 3 + 2] = k.b; }
      if (f2) idx.push(b, b + 1, b + 2, b, b + 2, b + 3); else idx.push(b, b + 2, b + 1, b, b + 3, b + 2); }   // chaque flasque regarde dehors : jusqu'au 24/12, celle de droite regardait le cadre, et le vélo semblait sans chaîne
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

  /* le contrôle complet d'un mélange (tests/melanges.py) : la surface de chaque pièce, semée de points tous les 8 mm, ne doit entrer ni dans un pneu (même quand la
     fourche s'enfonce), ni là où passent les chaussures ; deux accessoires ne se mélangent pas ; rien de plus large que 90 cm. */
  let CONTROLE = null;
  function semer(g, voir, loin) {   // loin(centre, rayon) : vrai si un triangle est trop loin de tout pour qu'on le sème
    const a = g.attributes.position.array, I = g.index ? g.index.array : null, n = I ? I.length : a.length / 3;
    for (let i = 0; i < n; i += 3) { const j = I ? I[i] * 3 : i * 3, k = I ? I[i + 1] * 3 : i * 3 + 3, l = I ? I[i + 2] * 3 : i * 3 + 6, ax = a[j], ay = a[j + 1], az = a[j + 2], bx = a[k], by = a[k + 1], bz = a[k + 2], cx = a[l], cy = a[l + 1], cz = a[l + 2];
      const c = Math.max(Math.hypot(ax - bx, ay - by, az - bz), Math.hypot(bx - cx, by - cy, bz - cz), Math.hypot(ax - cx, ay - cy, az - cz)); if (loin((ax + bx + cx) / 3, (ay + by + cy) / 3, (az + bz + cz) / 3, c * .67)) continue;
      const m = Math.min(60, Math.max(1, Math.ceil(c / .008))); for (let u = 0; u <= m; u++) for (let v = 0; v <= m - u; v++) { const w = m - u - v; voir((ax * u + bx * v + cx * w) / m, (ay * u + by * v + cy * w) / m, (az * u + bz * v + cz * w) / m); } }
  }
  function verifier(parOs, f, A) {
    const D = new Map(), dire = (quoi, mm) => { if (!D.has(quoi) || D.get(quoi) < mm) D.set(quoi, mm); }, cadres = Object.keys(parOs).filter(n => /^(velo|direction|fourche_bas)/.test(n));
    // les places que prennent les roues : [nom, la roue, x, y, z] ; l'avant monte avec sa suspension
    const roues = [["arrière", ROUES.ar, 0, AR[1], AR[0]]];
    for (const dy of A.course ? [0, A.course] : [0]) roues.push(["avant", ROUES.av, 0, AV[1] + dy, AV[0] - dy * D_DIR[0]]);
    const plateau = ["plateau", { Rc: .095, W: .0085 }, -EC.plateau, ...[BB[1], BB[0]]];
    const places = {}; let large = 0;
    for (const os of cadres) for (const q of parOs[os]) { const [g, , , tag] = q, qui = q.nom === "cadre" ? "cadre " + f.cadre : q.nom || os, acc = /^extra /.test(qui); if (tag === "chape" || tag === "chapeAv") continue;
      const R = roues.filter(([n, , , wy]) => !(os === "fourche_bas" && n === "avant" && wy !== AV[1])).concat(/^(cadre|bases|haubans)/.test(qui) ? [plateau] : []), S = places[qui] = places[qui] || new Set();
      if (os !== "velo") { const a = g.attributes.position.array; for (let i = 0; i < a.length; i += 3) if (a[i + 2] > .3) large = Math.max(large, Math.abs(a[i])); }
      semer(g, (x, y, z) => {
        if (!(x === x && y === y && z === z)) return dire(`${qui} : un point qui n'existe pas`, 999);
        if (y < .02) dire(`${qui} sous la route`, (.02 - y) * 1000);
        for (const [n, w, wx, wy, wz] of R) { const e = w.W - Math.hypot(Math.hypot(y - wy, z - wz) - w.Rc, x - wx); if (e > .0008) dire(`${qui} dans ${w.C ? "le pneu " + n : "le plateau"}`, e * 1000); }
        if (!acc) return; const ax = Math.abs(x);   // les chaussures : 28 cm de long, le talon 18 cm derrière l'axe de la pédale, qui fait le tour du pédalier
        if (ax > .085 && ax < .18) for (let k = 0; k < 24; k++) { const a = k / 12 * PI, u = z - BB[0] - MANIV * Math.cos(a), v = y - BB[1] - MANIV * Math.sin(a); if (u > -.175 && u < .1 && v > -.005 && v < .09) { dire(`${qui} dans les pieds`, 1000 * Math.min(u + .175, .1 - u, ax - .085)); break; } }
        S.add(Math.round(x * 125) + "," + Math.round(y * 125) + "," + Math.round(z * 125)); },   // ses cases de 8 mm : deux accessoires n'en partagent aucune
        acc ? () => false : (x, y, z, r) => y - r > .02 && R.every(([, w, wx, wy, wz]) => Math.hypot(Math.hypot(y - wy, z - wz) - w.Rc, x - wx) > w.W + r)); }
    if (large > .45) dire(`l'avant fait ${Math.round(large * 200)} cm de large`, large * 1000 - 450);
    const N = Object.keys(places).filter(n => places[n].size); for (let i = 0; i < N.length; i++) for (let j = 0; j < i; j++) { let e = 0; for (const c of places[N[i]]) if (places[N[j]].has(c)) e++; if (e) dire(`${N[j]} et ${N[i]} se touchent`, e); }
    return [...D].map(([q, mm]) => `${q} (${mm.toFixed(1)} mm)`);
  }
  const controler = f => { CONTROLE = []; try { fabriquer(f); return CONTROLE; } finally { CONTROLE = null; } };   // la liste des défauts : vide = propre

  /* ---------- l'assemblage : os, accroches, maillages ---------- */
  function fabriquer(fiche, CP, fin = 1) { const a = FIN; FIN = fin; try { const q = fabriquerEn(fiche, CP); if (q) q.scene.userData.fin = fin; return q; } finally { FIN = a; } }
  function fabriquerEn(fiche = {}, CP) {
    const f = Object.assign({}, FICHE_DEFAUT, fiche), c0 = Object.assign({}, FICHE_DEFAUT.couleurs, fiche.couleurs || {}), c = (FINITIONS_VELO[f.finition] || {}).teintes ? FINITIONS_VELO[f.finition].teintes(c0) : c0;
    f.extras = (L => L.filter((x, i) => x in PIECES.extras.choix && !L.slice(i + 1).some(y => PIECES.extras.lieux[y] === PIECES.extras.lieux[x])))([].concat(f.extras || []));   // une seule par emplacement
    for (const k in PIECES) if (!PIECES[k].plusieurs && !(f[k] in PIECES[k].choix)) f[k] = FICHE_DEFAUT[k];   // une pièce retirée du catalogue, encore gardée sur un appareil : celle par défaut
    const A = AVANTS[avantDe(f)], T = TAILLES[f.taille];
    D_DIR = dirDe(A.angle || 73); UP = [-D_DIR[0], -D_DIR[1]]; ROUES = { av: roueDe(T[0], pneuDe(f)), ar: roueDe(T[1], pneuDe(f)) };
    EC = ecarts(f); AV = ROUES.av.C = axeAvant(T[0], A); AR = ROUES.ar.C = arDe(EC.bases, T[1]); CK = cockpit(f); HB = long(HT_HAUT, D_DIR, douille(f)); BIDON = null;   // la géométrie qui dépend de la fiche (pneus, position, cadre)
    const racine = new THREE.Group(), os = {};
    const bone = (nom, posMonde, parent) => { const b = new THREE.Bone(); b.name = nom; b.userData.monde = posMonde.clone();
      b.position.copy(parent ? posMonde.clone().sub(parent.userData.monde) : posMonde); (parent || racine).add(b); os[nom] = b; return b; };
    const velo = bone("velo", V3(0, 0, 0)), dir = bone("direction", P(...HB), velo);
    // (lot 2c) la roue avant pend à « fourche_bas », qui coulisse le long de l'axe de direction (la fourche suspendue s'enfonce : Coureur.poser)
    const fb = bone("fourche_bas", P(...AV), dir); fb.userData.axe = V3(0, -D_DIR[1], -D_DIR[0]); fb.userData.course = A.course || 0;
    bone("roue_av", P(...AV), fb);
    bone("roue_ar", P(...AR), velo); const pe = bone("pedalier", P(...BB), velo);
    for (const [s, n] of [[1, "pedale_l"], [-1, "pedale_r"]]) { const b = bone(n, P(BB[0], BB[1] + (s > 0 ? -MANIV : MANIV), s * .13), pe); bone("appui_" + n.slice(-1), b.userData.monde.clone().add(V3(0, .012, 0)), b); }
    bone("selle", P(SELLE[0] - .015, SELLE[1] + .005), velo);
    // les pièces, chacune dans le repère de son os
    const parOs = {}; for (const n of ["velo", "direction", "fourche_bas", "roue_av", "roue_ar", "pedalier", "pedale_l", "pedale_r"].concat(f.extras.includes("moulin") ? ["moulin"] : [])) parOs[n] = liste();
    cadre(parOs.velo, f, c); nom("selle"); selle(parOs.velo, f, c);
    const acc = direction(parOs.direction, f, c, parOs.fourche_bas); nom("compteur"); compteur(parOs.direction, f, c); extras(parOs.velo, parOs.direction, f, c); accessoires(parOs, f, c);
    freins(parOs.velo, parOs.direction, parOs.fourche_bas, f, c); const tr = transmission(parOs.velo, f);
    NOM = ""; if (CONTROLE) { CONTROLE = verifier(parOs, f, A); return null; }
    for (const [s, k] of [[1, "l"], [-1, "r"]]) { const a = acc(s); for (const m of ["cocotte", "cintre", "bas"]) bone(m + "_" + k, a[m].p, dir).userData.prise = a[m]; }
    const O = V3(0, 0, 0); roue(parOs.roue_av, f, c, O, true, ROUES.av); roue(parOs.roue_ar, f, c, O, false, ROUES.ar);
    if (parOs.moulin) bone("moulin", parOs.moulin.centre, velo);
    pedalier(parOs.pedalier, f, c); pedale(parOs.pedale_l, 1); pedale(parOs.pedale_r, -1);
    let triangles = 0;
    const F = FINITIONS_VELO[f.finition];
    for (const n in parOs) if (/^(velo|direction|fourche_bas)/.test(n)) { const L = liste(); for (const q of parOs[n]) { const peinte = q[2] === "fort" && !q[3] && (q[1] === c.cadre || q[1] === c.cadre2) && /^(cadre|bases|haubans|fourche|extra garde)/.test(q.nom); nom(q.nom); for (const [g, hex] of peinte && F.peindre ? F.peindre(q[0], q[1], { C1: c.cadre, C2: c.cadre2, dir: { O: HT_HAUT, D: D_DIR }, pres }) : [[q[0], q[1]]]) { if (peinte && !g.attributes.motif) marquer(g, 9 + (F.vernis || 0)); L.push([g, hex, q[2], ...q.slice(3)]); } } parOs[n] = L; }
    for (const n in parOs) {
      parOs[n] = enfouis(parOs[n]); const b = os[n], o = b.userData.monde, parMat = {};
      // les pièces sont écrites dans le repère du vélo (direction : idem) ; les roues, le pédalier et les pédales autour de leur centre
      const local = ["roue_av", "roue_ar", "pedalier", "pedale_l", "pedale_r", "moulin"].includes(n);
      // (lot 2c) une pièce peut porter une étiquette (rayons, voile, auto, plate, bidon) : un maillage à part, qu'on montre, cache ou déplace
      let contour = null;   // la forme du trait d'encre du cadre ou du guidon, quand des pièces en ont une plus simple que la leur (à faire avant que peint() ne déplace les formes)
      if (/^(velo|direction)$/.test(n) && parOs[n].some(([g]) => g.userData.contour !== undefined)) contour = THREE.BufferGeometryUtils.mergeBufferGeometries(enfouis(parOs[n].filter(([g, , mat, tag]) => mat === "fort" && !tag && g.userData.contour !== null).map(([g, hex]) => [g.userData.contour || g, hex, "fort"])).map(([q]) => {
        const h = q.index ? q.toNonIndexed() : q.clone(); if (!h.attributes.normal) h.computeVertexNormals(); for (const a in h.attributes) if (a !== "position" && a !== "normal") h.deleteAttribute(a); return h.translate(-o.x, -o.y, -o.z); }));
      for (const [g, hex, mat, tag] of parOs[n]) { const gg = peint(g, hex); if (!local) gg.translate(-o.x, -o.y, -o.z); // 14K bis. La jante et le moyeu partagent le même shader opaque en BD.
        // Garder les pneus, rayons, voiles et pièces mobiles indépendants.
        const jante = f.regrouperJantes && !CP && !tag && mat==="fin" && /^roue_/.test(n);
        const k = (jante ? "fort" : mat) + "|" + (tag || ""); (parMat[k] = parMat[k] || []).push(gg); }
      for (const k in parMat) { const [mat, tag] = k.split("|"), geo = THREE.BufferGeometryUtils.mergeBufferGeometries(parMat[k]);
        const voile = mat === "voile", mt = voile ? new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide })
          : CP ? CP.materiauRigide(mat === "fin" ? .25 : 1) : new THREE.MeshLambertMaterial({ vertexColors: true });
        const m = new THREE.Mesh(geo, mt); m.name = "piece_" + mat + (tag ? "_" + tag : ""); m.frustumCulled = false; b.add(m);
        if (k === "fort|" && contour) geo.userData.contour = contour;
        if (tag === "pneu") geo.userData.contour = contourPneu(n === "roue_ar" ? ROUES.ar : ROUES.av, f.pneus === "crampons");
        if (tag) m.userData.tag = tag;
        if (voile) { m.userData.voile = ROUES_VELO[f.roues].voile || 1; m.visible = false; m.renderOrder = 2; }
        if (tag === "plate") m.visible = false;   // les pédales automatiques par défaut (Figurine.habiller choisit selon les chaussures)
        if (tag === "bidon" && BIDON) m.userData.bidon = { centre: BIDON.centre.clone().sub(o), axe: BIDON.axe.clone(), n: BIDON.n.clone(), r: BIDON.r, haut: BIDON.haut };
        if (m.visible) triangles += geo.attributes.position.count / 3; }
    }
    // la chaîne : un maillage qui bouge (ses maillons avancent avec le pédalier)
    const ch = chaine(tr, CP); ch.userData.chaine = tr.info; os.velo.add(ch); triangles += ch.userData.triangles;
    if(f.compteur!=="aucun"){
      const B=barreDe(f);
      racine.userData.centreCompteur=V3(0,B.v+.032,B.u+.070).sub(dir.position).toArray();
    }
    racine.userData.sprint = GUIDONS_VELO[f.guidon].sprint || "bas"; racine.userData.rayons = { av: T[0], ar: T[1] };   // Coureur.poser : chaque roue tourne à sa vitesse
    racine.userData.triangles = Math.round(triangles); racine.userData.fiche = f;
    return { scene: racine, animations: [] };
  }
  return { fabriquer, controler, lienChaine, PIECES, COULEURS, FICHE_DEFAUT, outils: { tuyau, tubeG, boiteG, bouleG, disqueG, anneauG, courbe, peint, enfouis } };   // outils : atelier/adversaires.js s'en sert pour les engins (gens.js)
})();
