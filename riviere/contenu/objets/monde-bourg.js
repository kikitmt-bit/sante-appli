/* ============ Pathetico monde (8/12, phase 1, étape 6) : le kit du bourg ============ */
// LA FAÇADE À GALERIES (les ingrédients de la Nouvelle-Orléans, sans en copier une seule) : une maison de ville de 2 ou 3 niveaux, d'une couleur
// franche (jamais deux voisines pareilles : o.ton, donné par zone_plan.js), des bandeaux clairs entre les étages, de hautes portes-fenêtres à volets,
// au rez-de-chaussée une boutique (vitrine, enseigne) ou une porte et ses fenêtres, et devant les étages une galerie de fer forgé sur de fines
// colonnettes posées sur le parvis, des fougères qui pendent. Style de rue : "galeries" (zone_plan.js, comme "boutiques"). La façade regarde z.
const BOURG_C = {facades: ["#E8A07A", "#F2D58C", "#9ED4C2", "#B8A6DA", "#85C4DA", "#F1EAD8", "#DB8B78", "#C9DA8E", "#E9B8C8", "#F4C49A"].map(hex),
  volets: ["#2F6450", "#2E5E8C", "#7C302C", "#F0E6CF", "#3E7C86"].map(hex), boiserie: hex("#F4F0E4"), fer: hex("#22272C"),
  tuiles: ["#B95A3C", "#A24C34", "#B95A3C", "#4F5866"].map(hex), toitPlat: hex("#8E8A84"), fougere: ["#3F7030", "#4E8238", "#62983F"].map(hex)};
Object.assign(RAYON, {facade_galerie: 6});
Object.assign(OBJETS, {
  facade_galerie(F, o, R, K) {
    const g = solPente(F, o); F.poser(F.ox, F.oy + g.haut * F.k, F.oz, F.lacet, F.k).matiere(2);
    const C = BOURG_C, l = o.l || 8.6, p = o.p || 6, d = p / 2, W = l / 2, h = k => hv(F, k);
    const et = o.etages || (h(1) < .55 ? 3 : 2), rdc = 3.6, hEt = 3.05, H = rdc + (et - 1) * hEt;
    const coul = C.facades[(o.ton === undefined ? Math.floor(h(2) * 10) : o.ton) % C.facades.length], trim = melange(coul, C.boiserie, .7), volet = C.volets[Math.floor(h(3) * C.volets.length)];
    const galerie = o.galerie !== false && et >= 2, toit = o.toit || (h(4) < .5 ? "plat" : "deux"), fer = C.fer;
    // le corps (il descend sous le sol : jamais de jour sous une maison en pente), le soubassement, les bandeaux entre les étages
    socleEtMarches(F, o, {haut: 0, bas: g.bas - g.haut}, 0, 0, 0);
    F.boite(0, -.3, 0, l, H + .3, p, coul);
    F.boite(0, -.3, 0, l + .06, .85, p + .06, fonce(coul, .8));
    for (let f = 1; f < et; f++) F.boite(0, rdc + (f - 1) * hEt - .1, 0, l + .1, .16, p + .1, trim);
    // le toit : plat (corniche, acrotère) ou à deux pans de tuiles, une cheminée
    if (toit === "plat") { F.boite(0, H, 0, l + .36, .32, p + .36, trim); F.boite(0, H + .32, 0, l + .1, .3, p + .1, trim, {haut: C.toitPlat}); }
    else { F.boite(0, H - .25, 0, l + .24, .25, p + .24, trim); F.toit(0, H, 0, l, p, 2.3, .45, C.tuiles[Math.floor(h(5) * C.tuiles.length)], coul); }
    if (h(6) < .7) { const cx = (h(7) - .5) * (l - 2.5), cz = -d * (.2 + h(8) * .4); F.boite(cx, H, cz, .7, toit === "plat" ? 1.6 : 3.3, .7, fonce(coul, .82), {haut: trim}); }
    // les étages : de hautes portes-fenêtres (sur la galerie) ou des fenêtres, l'encadrement, le meneau, les volets ouverts
    const n = Math.max(1, Math.floor((l - .8) / 2.5)), pas = l / n, wf = 1.05;
    for (let f = 1; f < et; f++) { const y0 = rdc + (f - 1) * hEt + (galerie ? .12 : .75), hf = galerie ? 2.3 : 1.7;
      for (let k = 0; k < n; k++) { const x = -W + pas * (k + .5);
        F.plaque(x - wf / 2 - .12, y0 - .12, x + wf / 2 + .12, y0 + hf + .12, d + .03, C.boiserie);
        F.matiere(3).plaque(x - wf / 2, y0, x + wf / 2, y0 + hf, d + .06, PAL.vitre).matiere(2);
        F.plaque(x - .03, y0, x + .03, y0 + hf, d + .08, C.boiserie);
        if (pas > 2.4) for (const sg of [-1, 1]) { const a = x + sg * (wf / 2 + .14), b = a + sg * wf * .52; F.plaque(Math.min(a, b), y0 - .02, Math.max(a, b), y0 + hf + .02, d + .05, volet); } }
      if (o.pignon) for (const sx of [-1, 1]) { F.plaqueX(-.65, y0 + .5, .65, y0 + 2, sx * (W + .03), C.boiserie); F.matiere(3).plaqueX(-.53, y0 + .62, .53, y0 + 1.88, sx * (W + .06), PAL.vitre).matiere(2); } }
    // le rez-de-chaussée : une boutique (vitrine en trois, enseigne) ou une porte et des fenêtres
    if (o.boutique !== false && (o.enseigne || h(9) < .6)) { const bw = Math.min(l - 1.4, 6.4), cadre = melange(volet, fer, .3);
      F.plaque(-bw / 2 - .2, .45, bw / 2 + .2, 3.05, d + .03, cadre);
      F.matiere(3).plaque(-bw / 2, .55, bw / 2, 2.72, d + .06, PAL.vitre).matiere(2);
      for (let k = 1; k < 3; k++) { const x = -bw / 2 + bw * k / 3; F.plaque(x - .05, .55, x + .05, 2.72, d + .09, cadre); }
      F.boite(0, 2.86, d + .02, Math.min(4.2, bw), .5, .1, C.boiserie); if (o.enseigne && K && K.etiquette) K.etiquette(F, o.enseigne.toUpperCase(), 0, 3.11, d + .1, Math.min(3.9, bw - .3), .38); }
    else { const px = (h(10) - .5) * (l - 2.6);
      F.plaque(px - .78, .3, px + .78, 2.72, d + .03, C.boiserie); F.plaque(px - .62, .3, px + .62, 2.58, d + .06, fonce(volet, .8)); F.plaque(px - .4, 1.7, px + .4, 2.35, d + .09, PAL.vitre);
      for (let k = 0; k < n; k++) { const x = -W + pas * (k + .5); if (Math.abs(x - px) < 1.7) continue; F.plaque(x - .64, .98, x + .64, 2.62, d + .03, C.boiserie); F.matiere(3).plaque(x - .52, 1.1, x + .52, 2.5, d + .06, PAL.vitre).matiere(2); } }
    // la galerie de fer forgé : à chaque étage un balcon filant (sa dalle, sa rambarde à barreaux, ses côtés), des colonnettes jusqu'à l'auvent,
    // et sous la première, des poteaux jusqu'au sol du parvis ; des fougères qui pendent
    if (galerie) { const pr = 1.4, zf = d + pr - .05, m = Math.max(2, Math.round(l / 2.6));
      for (let f = 1; f < et; f++) { const y = rdc + (f - 1) * hEt;
        F.boite(0, y - .18, d + pr / 2, l - .1, .18, pr, trim);
        for (const [yy, e] of [[.06, .05], [.8, .04], [.97, .06]]) F.boite(0, y + yy, zf, l - .2, e, .05, fer);
        for (let x = -W + .2; x <= W - .19; x += .19) F.plaque(x - .014, y, x + .014, y + .97, zf, fer);
        for (const sx of [-1, 1]) { const xs = sx * (W - .12); for (const [yy, e] of [[.06, .05], [.97, .06]]) F.boite(xs, y + yy, d + pr / 2, .05, e, pr - .05, fer); for (let z = d + .2; z < zf; z += .19) F.plaqueX(z - .014, y, z + .014, y + .97, xs, fer); }
        for (let k = 0; k <= m; k++) { const x = -W + .12 + (l - .24) * k / m; F.boite(x, y, zf, .09, hEt - .18, .09, fer); }
        for (let k = 0; k < m; k++) if (h(20 + f * 7 + k) < .45) { const x = -W + .12 + (l - .24) * (k + .5) / m, y2 = y + hEt - .5; F.boite(x, y2 + .2, zf - .05, .02, .3, .02, fer); F.dome(x, y2, zf - .05, .32, .26, .32, C.fougere, 6); } }
      const yT = H - .16; F.boite(0, yT, d + (pr + .15) / 2, l, .14, pr + .15, fonce(trim, .9));
      for (let k = 0; k <= m; k++) { const x = -W + .12 + (l - .24) * k / m, s = solLocal(F, x, zf); F.boite(x, s - .3, zf, .12, rdc - .18 - s + .3, .12, fer); F.boite(x, s - .1, zf, .22, .22, .22, fer); } }
  },
});
