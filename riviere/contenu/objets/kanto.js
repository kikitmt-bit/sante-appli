/* ============ le kit d'objets : chacun est une petite recette de volumes, dans son repère (z = vers la rivière, x = dans le sens du courant, y = vers le haut) ============ */
// Ajouter un objet au jeu = ajouter une recette ici, ou déposer un autre fichier dans ce dossier (Object.assign(OBJETS, {…})) : page.py les ramasse tous. Les niveaux, les régions et les lieux n'utilisent que des noms d'objets.
// F : la Forme où dessiner (déjà placée et tournée) ; o : ses réglages (venus du fichier) ; R : le hasard du niveau ; K : le monde (étiquettes, sprites, objets animés).
Object.assign(RAYON, {arbre_masse: 1.7, arbre: 2.3, arbre_loin: 3.1, buisson: 1, rocher: 1.2, roseaux: .5, maison: 6, labo: 11, centre: 8, boutique: 7, eolienne: 2, panneau: 1.6, barriere: .3, boite_lettres: .4, lampadaire: .4, pokemon: .8, habitant: .6, chemin: 0, tronc: 0, rondins: 0, ligne: 0});
const BLANC = [1, 1, 1];
Object.assign(EVENEMENTS, {tronc: "saut", rondins: "plongee"});   // ces objets font réagir ton Pokémon quand il arrive dessus
/* (17/11, Kiki : dans les côtes, les barrières s'enfonçaient dans le sol puis flottaient) ce qui suit le sol, poteau par poteau */
/* (7/12, Kiki : « l'arche énorme, très moche » ; plan Pathetico, lot 1) la ligne sur la terre : un damier peint sur la route, d'un bord à l'autre de la voie
   (la voie de la zone la plus proche ; sinon o.large mètres de chaque côté), deux rangées de carrés blancs ; entre eux, la route elle-même. Posé 6 cm
   au-dessus du sol (comme les ombres et les chemins : tapis de forme.js), jamais à fleur : il ne peut pas se battre avec la route */
function damierDepart(F, o) {
  let v = null, q = null;
  if (typeof ZONE !== "undefined" && ZONE) for (const w of ZONE.voies) { const r = ZONE.surVoieZ(w, F.ox, F.oz); if (r && (!q || r.d < q.d)) { q = r; v = w; } }
  if (v && q.d > v.l / 2 + .5) v = null;
  const pt = (a, u) => { if (v) { const p = ZONE.enVoie(v, q.s + a, u); return [p.x, p.z]; } return F.monde(a, u); };
  const demi = v ? v.l / 2 - .25 : (o.large || 3), c = .5, n = Math.max(2, Math.round(2 * demi / c)), cu = 2 * demi / n, col = [.96, .96, .93];
  F.va = 0;
  for (let j = 0; j < 2; j++) for (let k = 0; k < n; k++) { if ((k + j) % 2) continue;
    const a0 = (j - 1) * c, a1 = a0 + c, u0 = -demi + k * cu, u1 = u0 + cu;
    const P = [[a0, u0], [a1, u0], [a1, u1], [a0, u1]].map(([a, u]) => { const [X, Z] = pt(a, u); return [X, hauteur(X, Z) + .06, Z]; });
    for (const i of [0, 1, 2, 0, 2, 3]) F.v(P[i][0], P[i][1], P[i][2], 0, 1, 0, col, 2); }
}
function solLocal(F, x, z = 0) { const [wx, wz] = F.monde(x, z); return (hauteur(wx, wz) - F.oy) / F.k; }   // la hauteur du sol sous un point de l'objet (dans son repère)
function lisseEnPente(F, x0, y0, x1, y1, z, h, e, col, haut) {   // une lisse de x0 à x1, sa base à y0 puis y1 (elle suit la pente) ; h de haut, e d'épaisseur
  const c = z - e / 2, d = z + e / 2, A = (x, y, zz) => [x, y, zz];
  F.quad(A(x0, y0, d), A(x1, y1, d), A(x1, y1 + h, d), A(x0, y0 + h, d), col, [0, 0, 1]); F.quad(A(x1, y1, c), A(x0, y0, c), A(x0, y0 + h, c), A(x1, y1 + h, c), col, [0, 0, -1]);
  F.quad(A(x0, y0 + h, d), A(x1, y1 + h, d), A(x1, y1 + h, c), A(x0, y0 + h, c), haut || col, [0, 1, 0]); F.quad(A(x1, y1, d), A(x0, y0, d), A(x0, y0, c), A(x1, y1, c), col, [0, -1, 0]); }
/* les pièces communes aux bâtiments */
function fenetre(F, x, y, w, h, z, barres = 1) {  // un cadre blanc, une vitre bleue, des montants
  F.plaque(x - w / 2 - .12, y - .12, x + w / 2 + .12, y + h + .12, z + .03, BLANC); F.matiere(3).plaque(x - w / 2, y, x + w / 2, y + h, z + .06, PAL.vitre); F.matiere(2);
  for (let k = 1; k <= barres; k++) { const X = x - w / 2 + w * k / (barres + 1); F.plaque(X - .05, y, X + .05, y + h, z + .09, BLANC); } }
function pokeball(F, x, y, z, r, fond, trait) {  // l'emblème : une Poké Ball vue de face
  F.disque(x, y, z, r, r, fond, 0, Math.PI * 2, 18); F.plaque(x - r, y - r * .09, x + r, y + r * .09, z + .03, trait); F.disque(x, y, z + .05, r * .36, r * .36, trait, 0, Math.PI * 2, 12); F.disque(x, y, z + .08, r * .2, r * .2, fond, 0, Math.PI * 2, 10); }
function batimentPokemon(F, l, p, teinte) {  // le Centre Pokémon et la Boutique : murs blancs, grandes vitres, toit bombé de couleur vive, fronton à la Poké Ball
  const h = 3.5, d = p / 2, clair = melange(teinte, BLANC, .16), sombre = fonce(teinte, .74), cadre = PAL.cadre, v = PAL.vitre_claire;
  F.tapis(-l / 2 - 1, -d - 1, l / 2 + 1, d + 1.4, null, .74, 3);
  F.boite(0, -1.2, 0, l + .3, 1.6, p + .3, PAL.pierre[1]); F.boite(0, .4, 0, l, h - .4, p, PAL.murs.blanc);
  for (const s of [-1, 1]) { const x0 = s * 1.9, x1 = s * (l / 2 - .5), a = Math.min(x0, x1), b = Math.max(x0, x1);   // les grandes vitres, de chaque côté de la porte
    F.plaque(a, .95, b, 2.95, d + .03, cadre); F.plaque(a + .12, 1.07, b - .12, 2.83, d + .06, v); for (let k = 1; k < 3; k++) { const X = lerp(a, b, k / 3); F.plaque(X - .06, 1.07, X + .06, 2.83, d + .09, cadre); }
    F.plaqueX(-d + .8, .95, d - .8, 2.95, s * (l / 2 + .03), cadre); F.plaqueX(-d + .92, 1.07, d - .92, 2.83, s * (l / 2 + .06), v); }
  F.plaque(-1.3, .4, 1.3, 3.05, d + .03, BLANC); F.plaque(-1.15, .4, 1.15, 2.9, d + .06, v); F.plaque(-.05, .4, .05, 2.9, d + .09, cadre); F.boite(0, 0, d + .7, 3, .4, 1.4, PAL.pierre[2]);   // la porte vitrée et sa marche
  F.boule(0, 2.95, d, 1.55, .85, 1.15, [sombre, teinte, clair], 1, true);                                             // l'auvent rond, au-dessus de la porte
  F.boite(0, h, 0, l + 1, .26, p + 1, PAL.murs.blanc); F.biseau(0, h + .26, 0, l + 1, p + 1, .6, .4, teinte, teinte); F.biseau(0, h + .86, 0, l + .2, p + .2, .45, 1.2, clair, clair);   // le toit bombé
  F.boite(0, h - .05, d + .35, 4.6, 1.3, .5, teinte, {haut: clair}); F.disque(0, h + 1.2, d + .6, 2.3, 1.15, teinte, 0, Math.PI, 14); F.disque(0, h + 1.2, d + .1, 2.3, 1.15, sombre, 0, Math.PI, 14);   // le fronton
  pokeball(F, 0, h + 1.05, d + .63, .92, BLANC, sombre);
}
Object.assign(OBJETS, {
  arbre(F, o, R) {  // l'arbre de Kanto : trois étages bien ronds, du plus large au plus petit, vert clair, la pointe en haut
    const esp = especeArbre(F, o); if (esp) return OBJETS[esp](F, o, R);   // (17/11) par bosquets, une autre essence (kanto-ville.js)
    const t = PAL.feuilles; F.ombre(0, 0, 2.5, 2.3);
    F.cyl(0, -.4, 0, .38, .32, 1.6, 5, PAL.tronc[0], PAL.tronc[1]);
    F.vent(.3, .9, 5.8).dome(0, 2.05, 0, 2.35, 1.4, 2.35, t, 8); F.dome(0, 2.9, 0, 1.8, 1.55, 1.8, t, 7, true); F.dome(0, 4.05, 0, 1.2, 1.75, 1.2, t, 6, true); F.vent(); },   // (le feuillage plie au vent, la pointe le plus : effets.js)
  arbre_loin(F, o, R) { const t = PAL.feuilles; F.cyl(0, -.5, 0, .45, .35, 1.8, 4, PAL.tronc[0]); F.vent(.4, .8, 7.1).dome(0, 2.6, 0, 3.1, 1.9, 3.1, t, 6); F.dome(0, 3.9, 0, 2.2, 3.2, 2.2, t, 6, true); F.vent(); },
  // la forêt en masse (decor.js, « forets » de la région) : un arbre réduit à sa silhouette, pour les milliers d'arbres du fond ; un ton plus sombre que les arbres du bord, qui s'en détachent ; o.pres : deux étages
  arbre_masse(F, o, R) { const t = tonsMasse(F) || PAL.feuilles, k = .8 + R() * .2, tons = [fonce(t[0], k * .9), fonce(melange(t[0], t[1], .5), k), fonce(melange(t[1], t[2], .3), k)], r = 2.5 + R() * .9, h = 5.4 + R() * 2.4;
    F.vent(.45, .5, h + 1).dome(0, .4, 0, r, o.pres ? h * .62 : h, r, tons, 5, true); if (o.pres) F.dome(0, .4 + h * .42, 0, r * .62, h * .58, r * .62, tons, 5, true); F.vent(); },
  buisson(F, o, R) { const t = PAL.feuilles; F.ombre(.2, 0, 1.3, 1); F.vent(.07, 0, 1.2).boule(0, .45, 0, 1, .75, .9, t, 0); F.boule(.7, .35, .2, .65, .55, .6, t, 0); F.vent(); },
  rocher(F, o, R) { F.ombre(.2, 0, 1.4, 1.2); F.caillou(0, .25, 0, 1.1, .8, .95, PAL.pierre, R); if (R() < .5) F.caillou(.9, DECOR_NEUF ? Math.min(.1, solLocal(F, .9, .4) + .08) : .1, .4, .5, .4, .5, PAL.pierre, R); },   // (24/11) le petit caillou d'à côté suit son propre sol
  // (hautes herbes en pyramides et fleurs en cubes : retirées, Kiki, 11/11)
  roseaux(F, o, R) { F.vent(.2, -.1, 1.1); for (let k = 0; k < 4; k++) { const x = (R() - .5) * 1.4, z = (R() - .5) * .5, h = .55 + R() * .5; F.boite(x, -.4, z, .06, h + .4, .06, PAL.herbes[1]); if (k % 2) F.boite(x, h - .05, z, .11, .26, .11, PAL.tronc[1]); } },
  barriere(F, o) { const L = o.long || 6, n = Math.max(2, Math.round(L / 1.25) + 1), b = PAL.blanc;   // chaque poteau sur le sol à sa place, les lisses suivent la pente (17/11)
    const xs = Array.from({length: n}, (_, k) => -L / 2 + L * k / (n - 1)), ys = xs.map(x => solLocal(F, x));
    for (let k = 0; k < n; k++) F.boite(xs[k], ys[k] - .3, 0, .16, 1.15, .16, b, {haut: BLANC});
    for (let k = 0; k + 1 < n; k++) for (const hy of [.28, .6]) lisseEnPente(F, xs[k] - (k ? 0 : .04), ys[k] + hy, xs[k + 1] + (k + 2 < n ? 0 : .04), ys[k + 1] + hy, 0, .12, .08, b); },
  boite_lettres(F) {
    if (typeof DECOR_NEUF !== "undefined" && !DECOR_NEUF) { F.boite(0, -.3, 0, .12, 1.2, .12, PAL.pierre[0]); F.boite(0, .85, 0, .5, .36, .36, PAL.pierre[2], {haut: BLANC}); F.boite(.27, .95, 0, .06, .2, .12, PAL.fleurs.rouge); return; }
    // (18/11) une boîte aux lettres de Kanto : un poteau de bois, une boîte au toit rond, sa fente, son petit drapeau rouge levé
    const bois = PAL.tronc[1], c = [hex("#E8483C"), hex("#4A7FD0"), hex("#F6F6F2"), hex("#4FA36B")][Math.floor(h2(Math.round(F.ox * 3.1), Math.round(F.oz * 2.3)) * 4)], c2 = melange(c, BLANC, .25);
    F.boite(0, -.3, 0, .11, 1.15, .11, bois); F.boite(0, .8, 0, .3, .05, .2, fonce(bois, .8)); F.boite(0, .85, 0, .52, .2, .34, c, {haut: c2});
    for (let k = 0; k < 6; k++) { const a0 = k / 6 * Math.PI, a1 = (k + 1) / 6 * Math.PI, y0 = 1.05 + Math.sin(a0) * .17, y1 = 1.05 + Math.sin(a1) * .17, z0 = Math.cos(a0) * .17, z1 = Math.cos(a1) * .17;
      F.quad([-.26, y0, z0], [.26, y0, z0], [.26, y1, z1], [-.26, y1, z1], k > 1 && k < 4 ? c2 : c, [0, Math.sin((a0 + a1) / 2), Math.cos((a0 + a1) / 2)]);
      for (const sx of [-1, 1]) F.tri([sx * .26, 1.05, 0], [sx * .26, y0, z0], [sx * .26, y1, z1], c, [sx, 0, 0]); }
    F.plaque(-.15, .98, .15, 1.02, .175, fonce(c, .5));                                                    // la fente
    F.boite(.29, .9, -.08, .03, .38, .03, PAL.cadre); F.boite(.3, 1.18, -.01, .02, .12, .16, hex("#E8483C")); },
  lampadaire(F, o, R, K) {  // un réverbère : socle, fût à bagues, lanterne vitrée à quatre montants, chapeau pointu
    const c = PAL.cadre, c2 = fonce(c, 1.35);
    F.cyl(0, -.3, 0, .24, .2, .45, 8, c); F.cyl(0, .15, 0, .1, .07, 2.9, 6, c); for (const y of [.25, 1.3, 2.75]) F.cyl(0, y, 0, .13, .13, .1, 6, c2);
    F.cyl(0, 3.05, 0, .07, .2, .18, 6, c); F.matiere(7).boite(0, 3.2, 0, .36, .5, .36, PAL.lumiere).matiere(2);
    for (const [dx, dz] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) F.boite(dx * .19, 3.2, dz * .19, .05, .5, .05, c);
    F.cyl(0, 3.7, 0, .3, .3, .06, 4, c); F.cyl(0, 3.76, 0, .27, 0, .32, 4, c); F.cyl(0, 4.08, 0, .04, .04, .14, 4, c2);
    K.lumiere(F, 0, 3.45, 0, PAL.lumiere, 5.5); },
  panneau(F, o, R, K) { const L = o.large || 3.4, H = 1.05, b = PAL.tronc;
    F.boite(-L / 2 + .25, -.3, 0, .2, 1.9, .2, b[0]); F.boite(L / 2 - .25, -.3, 0, .2, 1.9, .2, b[0]); F.boite(0, .75, .05, L, H, .14, b[1], {devant: PAL.planche});
    K.etiquette(F, o.texte || "", 0, .75 + H / 2, .14, L - .3, H - .2); },
  chemin(F, o) { F.tapis(-(o.large || 1.6) / 2, 0, (o.large || 1.6) / 2, o.long || 6, PAL.chemin, 1, Math.ceil((o.long || 6) / 2)); },
  maison(F, o) {  // la maison de Kanto : large, à étage, murs clairs à lames, grandes fenêtres bleues, grand toit de couleur franche qui déborde
    if (o.varie && DECOR_NEUF) o = Object.assign(varieMaison(F), o);   // (17/11) couleurs, étage et taille selon sa place
    const l = o.l || 8.4, p = o.p || 6.2, h = o.etage === false ? 3 : 5.2, mur = PAL.murs[o.mur || "creme"], toit = PAL.toits[o.toit || "rouge"], d = p / 2;
    F.tapis(-l / 2 - .8, -d - .8, l / 2 + .8, d + 1, null, .74, 3);
    F.boite(0, -1.2, 0, l + .2, 1.55, p + .2, PAL.pierre[1]); F.boite(0, .35, 0, l, h - .35, p, mur);
    for (let y = .95; y < h - .2; y += .62) F.plaque(-l / 2, y, l / 2, y + .05, d + .015, fonce(mur, .88));   // les lames du mur
    F.toitMaison(0, h, 0, l, p, .7, toit, mur);
    F.plaque(-l * .27 - .72, .35, -l * .27 + .72, 2.55, d + .03, BLANC); F.plaque(-l * .27 - .6, .35, -l * .27 + .6, 2.43, d + .06, o.porte ? PAL.portes[o.porte] : PAL.portes.gris); F.plaque(-l * .27 - .32, 1.55, -l * .27 + .32, 2.15, d + .09, PAL.vitre);
    F.boite(-l * .27, 0, d + .5, 1.9, .35, 1, PAL.pierre[2]);
    fenetre(F, l * .22, 1.1, 2.4, 1.3, d); if (o.etage !== false) { fenetre(F, -l * .24, 3.35, 2.4, 1.3, d); fenetre(F, l * .22, 3.35, 2.4, 1.3, d); }
    for (const sx of [-1, 1]) { F.plaqueX(-.75, 1.1, .75, 2.4, sx * (l / 2 + .03), BLANC); F.plaqueX(-.63, 1.22, .63, 2.28, sx * (l / 2 + .06), PAL.vitre); } },
  labo(F, o, R, K) {  // le laboratoire du Professeur Chen : une haute façade ronde sous un toit en demi-rond brun, une aile basse à côté
    const mur = PAL.murs.pierre, brun = PAL.toits.brun, x = 3.2, d = 4.5, hm = 4;
    F.tapis(-9.8, -5.4, 7.6, 5.8, null, .74, 3);
    // l'aile basse
    F.boite(-4.65, -1.2, 0, 8.9, 1.6, 6.6, PAL.pierre[1]); F.boite(-4.65, .4, 0, 8.7, 2.7, 6.4, mur, {mat: 0}); F.toit(-4.65, 3.1, 0, 8.7, 6.4, 1.9, .5, PAL.toits.paille, mur);
    fenetre(F, -6.7, 1.15, 1.5, 1.4, 3.2); fenetre(F, -3.3, 1.15, 1.5, 1.4, 3.2);
    // le corps rond
    F.boite(x, -1.2, 0, 7.2, 1.6, 9.2, PAL.pierre[1]); F.boite(x, .4, 0, 7, hm - .4, 9, mur, {mat: 0});
    F.disque(x, hm, d, 3.5, 3.5, mur, 0, Math.PI, 16); F.disque(x, hm, -d, 3.5, 3.5, mur, 0, Math.PI, 16);
    F.voute(x, hm, -d - .3, d + .5, 3.8, brun, fonce(brun, .9), 14); F.arche(x, hm, d + .5, 3.4, 3.8, fonce(brun, .74), 14); F.arche(x, hm, -d - .3, 3.4, 3.8, fonce(brun, .74), 14);
    F.boite(x - 3.65, hm - .25, .1, .5, .3, 9.8, fonce(brun, .74)); F.boite(x + 3.65, hm - .25, .1, .5, .3, 9.8, fonce(brun, .74));
    F.disque(x, hm + .2, d + .03, 2, 2, BLANC, 0, Math.PI, 14); F.disque(x, hm + .2, d + .06, 1.8, 1.8, PAL.vitre, 0, Math.PI, 14);                 // la grande fenêtre en éventail
    for (const a of [.5, 1.05, 1.57, 2.09, 2.64]) F.poly([[x - .05 * Math.sin(a), hm + .2 + .05 * Math.cos(a), d + .09], [x + .05 * Math.sin(a), hm + .2 - .05 * Math.cos(a), d + .09], [x + Math.cos(a) * 1.8, hm + .2 + Math.sin(a) * 1.8, d + .09]], BLANC, [0, 0, 1]);
    F.boite(x, hm - .15, d + .35, 4.4, .3, .7, PAL.pierre[2]);                                                                                    // le linteau
    F.plaque(x - 1, .4, x + 1, 3.3, d + .03, BLANC); F.plaque(x - .85, .4, x + .85, 3.15, d + .06, PAL.portes.violet); F.disque(x, 2.1, d + .09, .46, .46, BLANC); F.disque(x, 2.1, d + .12, .34, .34, PAL.vitre);
    F.boite(x, 0, d + .6, 2.6, .4, 1.2, PAL.pierre[2]);
    F.boite(x + 1.9, hm + 2.2, -1.6, .95, 2.4, .95, PAL.pierre[2], {mat: 0}); F.boite(x + 1.9, hm + 4.6, -1.6, 1.2, .25, 1.2, PAL.pierre[0]);        // la cheminée
    F.boite(-.6, -.2, d + 3.4, 2.8, 1.25, .55, PAL.pierre[1], {haut: PAL.pierre[2]}); pokeball(F, -.6, .5, d + 3.7, .36, PAL.pierre[2], PAL.pierre[0]); },   // la pierre gravée, devant
  centre(F) { batimentPokemon(F, 12, 8, PAL.toits.rouge); },
  boutique(F) { batimentPokemon(F, 10, 7, PAL.toits.bleu); },
  eolienne(F, o, R, K) { F.ombre(0, 0, 1.2, 1.2); F.cyl(0, -1, 0, .36, .2, 12, 7, PAL.blanc, BLANC); F.boite(0, 10.8, .2, .7, .7, 1.5, PAL.blanc);
    K.anime(F, 0, 11.15, 1.05, P => { for (let k = 0; k < 3; k++) { const a = k / 3 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), q = (r, t) => [c * r - s * t, s * r + c * t, 0];
      P.poly([q(.2, -.28), q(4.6, -.1), q(4.6, .1), q(.2, .28)], BLANC, [0, 0, 1]); } P.boule(0, 0, 0, .42, .42, .42, [PAL.fleurs.rouge, PAL.fleurs.rouge, PAL.fleurs.rouge], 0); }, 1.6); },
  tronc(F, o, R) {  // un tronc qui flotte en travers : ton Pokémon saute par-dessus
    const b = PAL.tronc; F.boite(0, -.3, 0, .95, .8, 6.5, b[0], {haut: b[1]}); F.boite(.1, .3, 1.6, .28, .5, .28, b[0]); F.boite(-.1, .3, -1.9, .26, .4, .26, b[0]);
    for (const z of [-3.26, 3.26]) F.disque(0, .1, z, .34, .34, PAL.planche, 0, Math.PI * 2, 8); },
  rondins(F, o, R) {  // une ligne de rondins d'une rive à l'autre, au ras de l'eau : ton Pokémon passe dessous
    const b = PAL.tronc, L = (o.eau || 12) + 1.5, n = Math.round(L / 2.2);
    for (let k = 0; k < n; k++) { const z = -L / 2 + L * (k + .5) / n; F.boite(0, -.25, z, .7, .62, L / n - .12, k % 2 ? b[0] : b[1], {haut: PAL.planche}); F.boite(0, .3, z, .16, .5, .16, PAL.fleurs.rouge, {haut: BLANC}); } },
  ligne(F, o) {  // la ligne de départ et d'arrivée : deux mâts, une banderole à damier au-dessus de l'eau
    if ((o.eau || 12) < 1) return damierDepart(F, o);   // (7/12) sur la terre : un damier peint sur la route, plus d'arche
    const d = (o.eau || 12) / 2 + 1.2, c = .7, n = Math.round(d * 2 / c), noir = PAL.cadre;
    for (const z of [-d, d]) { F.cyl(0, -1, z, .3, .24, 8.2, 7, PAL.blanc, BLANC); F.boule(0, 7.3, z, .5, .5, .5, [PAL.fleurs.rouge, PAL.fleurs.rouge, PAL.fleurs.rouge], 0); }
    for (let k = 0; k < n; k++) for (let j = 0; j < 2; j++) { const z0 = -d + 2 * d * k / n, z1 = -d + 2 * d * (k + 1) / n; F.quad([0, 5.2 + j * c, z0], [0, 5.2 + j * c, z1], [0, 5.2 + (j + 1) * c, z1], [0, 5.2 + (j + 1) * c, z0], (k + j) % 2 ? noir : BLANC, [0, 1, 0]); } },
  pokemon(F, o, R, K) { K.sprite(F, String(o.num).padStart(4, "0") + "/" + (o.anim || (o.bouge ? "Walk" : "Idle")), o); },
  habitant(F, o, R, K) { K.sprite(F, "h/" + o.nom, o); },
});
