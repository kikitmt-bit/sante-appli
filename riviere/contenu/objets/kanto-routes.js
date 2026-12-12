/* ============ Kanto, le bord des routes (12/11) : glissière, poteau, borne, bottes de foin ============ */
// Pour les circuits sur la terre (vélo, elliptique). Même repère que les autres objets : x le long de la route, z vers la route, y vers le haut.
Object.assign(RAYON, {glissiere: .2, poteau: .3, borne: .3, meule: 1.6, borne_km: .3, arche_arrivee: 0, bord_vide: 0, piquet: .1, flamme_rouge: 0, panneau_col: .4});
Object.assign(OBJETS, {
  glissiere(F, o) {  // une glissière de sécurité au bord d'un ravin : 5 m de lisse en acier sur ses poteaux, un catadioptre
    const L = o.long || 5, acier = hex("#B8BEC8"), sombre = hex("#7C828E");   // (17/11) chaque poteau sur le sol, la lisse suit la pente
    for (let x = -L / 2 + .3; x < L / 2; x += 1.25) F.boite(x, solLocal(F, x, -.12) - .4, -.12, .1, 1.1, .1, sombre);
    const xs = [-L / 2, -L / 4, 0, L / 4, L / 2], ys = xs.map(x => solLocal(F, x));
    for (let k = 0; k + 1 < xs.length; k++) { lisseEnPente(F, xs[k], ys[k] + .38, xs[k + 1], ys[k + 1] + .38, 0, .32, .06, acier, fonce(acier, 1.1)); lisseEnPente(F, xs[k], ys[k] + .5, xs[k + 1], ys[k + 1] + .5, -.04, .06, .06, fonce(acier, .82)); }
    F.boite(0, ys[2] + .5, .05, .1, .1, .03, hex("#F0A030")); },
  poteau(F, o, R) {  // un poteau télégraphique en bois, sa traverse et ses isolateurs
    const b = PAL.tronc, h = 6.6 + R() * .8;
    F.cyl(0, -.3, 0, .15, .11, h, 6, b[0], b[1]); F.boite(0, h - .9, 0, .14, .14, 1.7, b[0]);
    for (const z of [-.7, -.25, .25, .7]) F.cyl(0, h - .76, z, .05, .04, .2, 5, BLANC); },
  borne(F) {  // une borne de route : blanche, tête rouge, une plaque
    const blanc = hex("#F2F2EA"), rouge = hex("#D84838");
    F.boite(0, -.2, 0, .36, .75, .24, blanc); F.boite(0, .55, 0, .38, .26, .26, rouge, {haut: fonce(rouge, 1.1)});
    F.plaque(-.12, .2, .12, .38, .13, hex("#E8D890")); },
  meule(F, o, R) {  // des bottes de foin : deux ou trois en tas
    const paille = hex("#E2C46C"), lien = hex("#B8963C"), botte = (x, y, z) => { F.boite(x, y, z, 1.2, .55, .62, paille, {haut: melange(paille, BLANC, .15)}); for (const dx of [-.3, .3]) F.boite(x + dx, y - .01, z, .05, .57, .64, lien); };
    botte(0, -.1, 0); botte(.1, -.1, .68); botte(.05, .45, .34); if (R() < .5) botte(1.4, -.1, .2); },
  // (16/11, étape 8 du plan) les vraies routes de riviere/outils/gpx.py
  borne_km(F, o, R, K) {  // la borne d'un kilomètre de col, comme les vraies : « SOMMET 3 KM », la pente du kilomètre qui vient, tête à sa couleur
    const blanc = hex("#F2F2EA"), p = o.pente || 0, tete = o.tete === "jaune" ? hex("#F2C230") : hex(p >= 10 ? "#30302C" : p >= 8 ? "#D84838" : p >= 5 ? "#F0B830" : "#58A848");   // (12/12, Bulle) tete "jaune" : la borne blanche et jaune d'un col
    if (o.tete === "jaune") {   // (12/12, Bulle, lot 3, Kiki : « beaucoup trop grosses, pas belles ») à la taille des vraies : 45 cm de large, un mètre hors du sol, une tête arrondie en deux marches
      const P = {fond: "#F2F2EA", encre: "#26262A"};
      F.boite(0, -.3, 0, .44, 1.0, .2, blanc, {haut: blanc}); F.boite(0, .7, 0, .46, .2, .22, tete, {haut: fonce(tete, 1.08)}); F.boite(0, .9, 0, .3, .06, .2, tete, {haut: fonce(tete, 1.08)});
      K.etiquette(F, "SOMMET", 0, .57, .101, .36, .08, 220, P); K.etiquette(F, o.texte || "", 0, .43, .101, .38, .14, 220, P); K.etiquette(F, p + " %", 0, .26, .101, .3, .12, 220, P); return; }
    // (18/11, Kiki : illisible en passant) plus grande, le texte en trois lignes nettes ; le niveau la tourne vers qui arrive ("face": "arrivant")
    F.boite(0, -.3, 0, .95, 1.75, .42, blanc, {haut: blanc}); F.boite(0, 1.45, 0, 1.01, .42, .48, tete, {haut: fonce(tete, 1.1)});
    K.etiquette(F, "SOMMET", 0, 1.17, .22, .84, .2, 80); K.etiquette(F, o.texte || "", 0, .78, .22, .84, .36, 80); K.etiquette(F, p + " %", 0, .33, .22, .7, .34, 80); },
  /* (12/12, Bulle, lot 3) la flamme rouge : un portique fin en travers de la route, un triangle rouge bordé de blanc qui pend au milieu (posé par reperesCol,
     zone_plan.js, avant le sommet) ; et le panneau du col au sommet : le nom et l'altitude, blanc sur deux poteaux */
  flamme_rouge(F, o) {
    const d = (o.large || 4.2) / 2 + .55, gris = hex("#3A3E48"), rouge = hex("#D8342C");
    for (const x of [-d, d]) F.boite(x, -.4, 0, .14, 5.3, .14, gris);
    F.boite(0, 4.72, 0, 2 * d + .14, .16, .14, gris);
    for (const s of [1, -1]) { F.poly([[-.86, 4.72, .085 * s], [.86, 4.72, .085 * s], [0, 3.1, .085 * s]], BLANC, [0, 0, s]); F.poly([[-.7, 4.66, .095 * s], [.7, 4.66, .095 * s], [0, 3.3, .095 * s]], rouge, [0, 0, s]); } },
  panneau_col(F, o, R, K) {
    const gris = hex("#3A3E48"), P = {fond: "#F4F2EA", encre: "#26262A"};
    for (const x of [-.7, .7]) F.boite(x, -.4, -.06, .09, 2.9, .09, gris);
    F.boite(0, 1.52, 0, 1.92, .98, .07, gris);
    K.etiquette(F, String(o.nom || "COL").toUpperCase(), 0, 2.21, .04, 1.8, .44, 200, P); K.etiquette(F, "ALT. " + (o.alt || 0) + " m", 0, 1.77, .04, 1.8, .4, 200, P); },
  /* (12/12, Bulle, lot 1) le bord du vide d'une route de montagne (posé par reperesCol de moteur/zone_plan.js) : d'un seul tenant, du mètre s0 au mètre s1 de la
     voie k, du côté sg ; il suit le bord de la route et sa pente, un point par mètre (en coordonnées du monde : F.v). "glissiere" : une lisse d'acier en deux
     tons sur des poteaux tous les 2 m, qui plonge vers le sol à ses deux bouts ; "parapet" : un muret de pierre, son chaperon plus clair. Deux tons, des formes
     simples, sans trait ; couleurs : "bords" de la feuille de style (sinon celles d'ici). */
  bord_vide(F, o) {
    const Z = typeof ZONE !== "undefined" ? ZONE : null; if (!Z) return; const v = Z.voies[o.k], sg = o.sg, ST = (typeof styleMonde === "function" && styleMonde().bords) || {}, m = F.md, glis = o.sorte !== "parapet";
    const C = (k, d) => ST[k] || d, acier = C("acier", [.74, .76, .79]), acierB = C("acier_bas", [.56, .58, .63]), poteau = C("poteau", [.36, .38, .42]), pierre = C("pierre", [.66, .62, .55]), chaperon = C("chaperon", [.82, .79, .72]);
    const tri = (A, B, Cc, n, col) => { for (const q of [A, B, Cc]) F.v(q[0], q[1], q[2], n[0], n[1], n[2], col, m); }, quad = (A, B, Cc, D, n, col) => { tri(A, B, Cc, n, col); tri(A, Cc, D, n, col); };
    const L = [], u0 = v.l / 2 + (glis ? .8 : .7), e = glis ? .07 : .34; for (let s = o.s0; ; s = Math.min(o.s1, s + 1)) { L.push(s); if (s >= o.s1) break; }
    const P = L.map(s => { const c = Z.enVoie(v, s), a = Z.enVoie(v, s, sg * u0), b = Z.enVoie(v, s, sg * (u0 + e)), y = Z.sol(c.x, c.z), f = glis ? Math.min(1, (s - o.s0) / 4, (o.s1 - s) / 4) : 1;
      return {a, b, y, f, g: Math.min(Z.sol(a.x, a.z), Z.sol(b.x, b.z)), nx: sg * a.tz, nz: -sg * a.tx}; });   // n : vers la route (-sg × la droite de la voie, qui est -tz, tx)
    for (let i = 0; i + 1 < P.length; i++) { const p = P[i], q = P[i + 1];
      if (glis) { const y0 = r => r.y + .1 + .32 * r.f, y1 = r => r.y + .1 + .62 * r.f, ym = r => (y0(r) + y1(r)) / 2;
        quad([p.a.x, ym(p), p.a.z], [q.a.x, ym(q), q.a.z], [q.a.x, y1(q), q.a.z], [p.a.x, y1(p), p.a.z], [p.nx, 0, p.nz], acier);   // la face côté route : le haut clair
        quad([p.a.x, y0(p), p.a.z], [q.a.x, y0(q), q.a.z], [q.a.x, ym(q), q.a.z], [p.a.x, ym(p), p.a.z], [p.nx, 0, p.nz], acierB);   // le bas plus sombre
        quad([p.b.x, y0(p), p.b.z], [q.b.x, y0(q), q.b.z], [q.b.x, y1(q), q.b.z], [p.b.x, y1(p), p.b.z], [-p.nx, 0, -p.nz], acierB);
        quad([p.a.x, y1(p), p.a.z], [q.a.x, y1(q), q.a.z], [q.b.x, y1(q), q.b.z], [p.b.x, y1(p), p.b.z], [0, 1, 0], acier); }
      else { const yt = r => r.y + .5, yb = r => Math.min(r.g, r.y) - .35;
        quad([p.a.x, yb(p), p.a.z], [q.a.x, yb(q), q.a.z], [q.a.x, yt(q), q.a.z], [p.a.x, yt(p), p.a.z], [p.nx, 0, p.nz], pierre);
        quad([p.b.x, yb(p), p.b.z], [q.b.x, yb(q), q.b.z], [q.b.x, yt(q), q.b.z], [p.b.x, yt(p), p.b.z], [-p.nx, 0, -p.nz], pierre);
        quad([p.a.x, yt(p), p.a.z], [q.a.x, yt(q), q.a.z], [q.b.x, yt(q), q.b.z], [p.b.x, yt(p), p.b.z], [0, 1, 0], chaperon); } }
    if (!glis) for (const p of [P[0], P[P.length - 1]]) { const t = [p.a.tx, 0, p.a.tz]; quad([p.a.x, p.g - .35, p.a.z], [p.b.x, p.g - .35, p.b.z], [p.b.x, p.y + .5, p.b.z], [p.a.x, p.y + .5, p.a.z], t, pierre); }   // les deux bouts du muret
    if (glis) for (let i = 0; i < P.length; i += 2) { const p = P[i]; if (p.f < .3) continue; const cx = p.b.x + sg * -p.a.tz * .06, cz = p.b.z + sg * p.a.tx * .06, tx = p.a.tx * .05, tz = p.a.tz * .05, ox = sg * -p.a.tz * .05, oz = sg * p.a.tx * .05, y0 = Z.sol(cx, cz) - .3, y1 = p.y + .1 + .55 * p.f;
      const c4 = [[cx - tx - ox, cz - tz - oz], [cx + tx - ox, cz + tz - oz], [cx + tx + ox, cz + tz + oz], [cx - tx + ox, cz - tz + oz]];   // un poteau carré de 10 cm, derrière la lisse
      for (let k = 0; k < 4; k++) { const A = c4[k], B = c4[(k + 1) % 4], nx = (A[0] + B[0]) / 2 - cx, nz = (A[1] + B[1]) / 2 - cz; quad([A[0], y0, A[1]], [B[0], y0, B[1]], [B[0], y1, B[1]], [A[0], y1, A[1]], [nx * 20, 0, nz * 20], poteau); } }
  },
  piquet(F) {   // (12/12, Bulle, lot 1) un piquet de bord de route : blanc, une bande noire, un catadioptre orange tourné vers la route
    const blanc = hex("#EEEDE6"); F.boite(0, -.25, 0, .1, 1.3, .1, blanc, {haut: blanc}); F.boite(0, .72, 0, .11, .18, .11, PAL.cadre || hex("#2A2A2A")); F.boite(0, .78, .056, .05, .1, .01, hex("#F08A24")); },
  arche_arrivee(F, o, R, K) {  // l'arche d'arrivée en haut d'un col : deux piliers, une banderole à damier, le mot « SOMMET »
    const d = (o.large || 6) / 2 + 1.1, noir = PAL.cadre, rouge = PAL.fleurs.rouge, c = .6, n = Math.round(d * 2 / c);
    for (const x of [-d, d]) { F.boite(x, -.6, 0, .7, 6.4, .7, BLANC, {haut: BLANC}); F.boite(x, 5.5, 0, .8, .4, .8, rouge); }
    F.boite(0, 5.75, 0, 2 * d + .8, 1.05, .5, rouge, {haut: fonce(rouge, 1.1)});
    for (let k = 0; k < n; k++) for (let j = 0; j < 2; j++) { const x0 = -d + 2 * d * k / n, x1 = -d + 2 * d * (k + 1) / n; F.quad([x0, 4.3 + j * c, .27], [x1, 4.3 + j * c, .27], [x1, 4.3 + (j + 1) * c, .27], [x0, 4.3 + (j + 1) * c, .27], (k + j) % 2 ? noir : BLANC, [0, 0, 1]); }
    K.etiquette(F, o.texte || "ARRIVÉE", 0, 6.27, .27, Math.min(2 * d - .6, 4.2), .85); },
});
