/* velo/jeu/kit.js — le kit d'objets d'Échappée Belle, dans le style « BD pop » (pop.js). Tout est fait par le code, aucune image.
   Chaque recette rend un modèle (Pop.modele : des pièces à facettes), le sol en y = 0, l'avant vers +z ; on le pose avec Pop.poser.
   Familles : MAISONS (des maisons qui ont du caractère : haute et étroite, de guingois, à colombages en encorbellement, tour ronde,
   toit en vague, mansarde) et BOUTIQUES (boulangerie à baguette géante, vélociste à roue sur le toit, guinguette), ARBRES (platane,
   pin parasol, sapin, peuplier, pommier, bouleau, saule pleureur, palmier, arbre d'automne), NATURE (rochers, orgues de falaise,
   cascade, montagne, roseaux, nénuphars, foin, tournesols, haies), CÔTE (phare, cabines, péniche, barque, parasols), VIE (vache,
   mouton, chien, canard, mouette, chat, montgolfière, moulin), VÉLOS « fun » (hollandais à panier, cargo et son chien, tandem).
   Règle : des formes simples, franches, un peu exagérées ; les arêtes et les contours sont encrés par la passe d'image (pop.js),
   donc une forme lisible de loin vaut mieux que des détails fins. */
"use strict";
window.Kit = (function () {
  const { G, modele, dehors, h2 } = Pop;
  const PI = Math.PI;

  /* ---------- petits outils de construction ---------- */
  // une pièce posée sur une face d'un bloc W × D (le bloc centré en 0) : face av (+z), ar (−z), d (+x), g (−x) ; u = le long de la face, v = la hauteur du centre
  function surFace(W, D, face, u, v, w, h, p, y0 = 0) {
    const c = face === "av" ? [u, D / 2 + p / 2, 0] : face === "ar" ? [-u, -D / 2 - p / 2, PI] : face === "d" ? [W / 2 + p / 2, -u, PI / 2] : [-W / 2 - p / 2, u, -PI / 2];
    const [x, z, ry] = face === "av" || face === "ar" ? [c[0], c[1], c[2]] : [c[0], c[1], c[2]];
    return G.boite(w, h, p, x, y0 + v - h / 2, z, ry);
  }
  // une fenêtre : cadre, vitre, volets, appui, et parfois une jardinière fleurie
  function fenetre(L, W, D, face, u, v, o = {}) {
    const w = o.w || 1.0, h = o.h || 1.35;
    L.push([surFace(W, D, face, u, v, w + .2, h + .2, .07), o.cadre || "cadre"]);
    L.push([surFace(W, D, face, u, v, w, h, .12), o.vitre || "vitre", 1, 0, !!o.allumee]);
    L.push([surFace(W, D, face, u, v, .07, h, .15), o.cadre || "cadre"]);   // le meneau
    if (o.volet !== false) for (const s of [-1, 1]) L.push([surFace(W, D, face, u + s * (w * .5 + .32), v, .5, h + .1, .1), o.volet || "volet"]);
    L.push([surFace(W, D, face, u, v - h / 2 - .06, w + .4, .1, .28), o.cadre || "cadre"]);
    if (o.fleurs) { L.push([surFace(W, D, face, u, v - h / 2 + .02, w + .1, .26, .34), o.fleursBac || "bois"]);
      for (let k = 0; k < 4; k++) { const uu = u + (k - 1.5) * w * .28, b = surFace(W, D, face, uu, v - h / 2 + .32, .22, .22, .44); b.computeBoundingBox(); const ctr = new THREE.Vector3(); b.boundingBox.getCenter(ctr);
        L.push([G.boule(.17, ctr.y, 1, .8, 1, ctr.x, ctr.z, 0), k % 2 ? (o.fleurs2 || "fleur_r") : (o.fleurs || "fleur_j")]); } }
  }
  function porte(L, W, D, face, u, o = {}) {
    const w = o.w || 1.1, h = o.h || 2.2;
    L.push([surFace(W, D, face, u, h / 2 + .1, w + .24, h + .2, .08), o.cadre || "cadre"]);
    L.push([surFace(W, D, face, u, h / 2, w, h, .12), o.col || "porte"]);
    L.push([surFace(W, D, face, u, h + .35, w + .6, .14, .5), o.cadre || "cadre"]);   // la marquise
    L.push([surFace(W, D, face, u + w * .3, h * .48, .08, .08, .2), "jaune"]);         // la poignée
  }
  // un pan de toit épais (une dalle en parallélogramme) de (x0, y0) à (x1, y1) dans la section, extrudé de z0 à z1
  const pan = (x0, y0, x1, y1, ep, z0, z1) => dehors(G.prisme([[x0, y0], [x1, y1], [x1, y1 + ep], [x0, y0 + ep]], z0, z1));
  const pignon = (W, hT, z0, z1) => dehors(G.prisme([[-W / 2, 0], [W / 2, 0], [0, hT]], z0, z1));
  // les toits : section dans le plan x, y (faîtage le long de z), posés en y = 0
  function toit(L, type, W, D, o = {}) {
    const col = o.col || "tuile", mur = o.mur || "mur_creme", deb = o.deb ?? .45, ep = o.ep || .32, z0 = -D / 2 - deb * .7, z1 = D / 2 + deb * .7;
    if (type === "deux" || type === "pentu") {
      const hT = o.h || (type === "pentu" ? W * .95 : W * .42);
      L.push([pignon(W, hT, -D / 2, D / 2), mur]);
      const k = hT / (W / 2), yb = -deb * k;
      L.push([pan(-W / 2 - deb, yb, 0, hT, ep, z0, z1), col], [pan(W / 2 + deb, yb, 0, hT, ep, z0, z1), col]);
      return hT;
    }
    if (type === "vague") {   // un toit qui ondule, comme une vague figée (la folie douce du bourg)
      const n = 8, A = o.h || 1.4, pts = [];
      for (let i = 0; i <= n; i++) { const t = i / n, x = -W / 2 - deb + t * (W + 2 * deb); pts.push([x, A * (.55 + .45 * Math.cos(t * PI * 2.2 + .6))]); }
      for (let i = 0; i < n; i++) L.push([pan(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], ep, z0, z1), i % 2 ? col : (o.col2 || col)]);
      const mPts = [[-W / 2, 0], [W / 2, 0], ...pts.filter(p => Math.abs(p[0]) <= W / 2).reverse()];
      for (let i = 0; i < mPts.length - 2; i++) {}   // (le dessous est fermé par une simple dalle)
      L.push([G.boite(W, Math.min(...pts.map(p => p[1])) + .05, D, 0, 0, 0), mur]);
      for (let i = 0; i < n; i++) { const a = pts[i], b = pts[i + 1]; if (a[0] < -W / 2 || b[0] > W / 2) continue;
        const lo = Math.min(...pts.map(p => p[1])); L.push([dehors(G.prisme([[a[0], lo], [b[0], lo], [b[0], b[1]], [a[0], a[1]]], -D / 2, D / 2)), mur]); }
      return A;
    }
    if (type === "plat") {
      L.push([G.boite(W + .3, .35, D + .3, 0, 0, 0), o.rebord || "cadre"]);
      L.push([G.boite(W - .2, .12, D - .2, 0, .35, 0), "zinc"]);
      return .35;
    }
    if (type === "mansarde") {
      const hT = o.h || 3.0, r = W * .14, sec = [[-W / 2 - .2, 0], [W / 2 + .2, 0], [W / 2 - .7, hT * .72], [r, hT], [-r, hT], [-W / 2 + .7, hT * .72]];
      L.push([dehors(G.prisme(sec, -D / 2 - .2, D / 2 + .2)), col]);
      L.push([G.boite(W - 1.1, .16, D + .1, 0, hT * .72 - .08, 0), o.rebord || "cadre"]);
      return hT;
    }
    return 0;
  }
  const cheminee = (L, x, y, z, col = "mur_brique") => { L.push([G.boite(.7, 1.6, .7, x, y, z), col], [G.boite(.9, .2, .9, x, y + 1.6, z), "cadre"]); };

  /* ---------- les maisons ----------
     o : W, D, etages, hEt (hauteur d'un étage), mur, toit (type), toitCol, volet, guingois (radians), porteU, fleurs */
  function maison(o) {
    const W = o.W || 7, D = o.D || 7, N = o.etages || 2, hE = o.hEt || 2.9, L = [], mur = o.mur || "mur_creme";
    for (let k = 0; k < N; k++) {
      const Lk = [], y = k * hE, Wk = W + (o.encorbellement && k > 0 ? .7 : 0), Dk = D + (o.encorbellement && k > 0 ? .7 : 0);
      Lk.push([G.boite(Wk, hE, Dk, 0, y, 0), k === 0 && o.socle ? o.socle : mur, k === 0 ? .8 : 1]);
      if (o.encorbellement && k > 0) Lk.push([G.boite(Wk + .1, .22, Dk + .1, 0, y, 0), "colombage"]);
      const nf = Math.max(1, Math.round(Wk / 2.6));
      for (let i = 0; i < nf; i++) { const u = (i - (nf - 1) / 2) * (Wk / nf);
        if (k === 0 && Math.abs(u - (o.porteU || 0)) < Wk / nf * .5) continue;
        fenetre(Lk, Wk, Dk, "av", u, y + hE * .55, { volet: o.volet || "volet", fleurs: k > 0 && o.fleurs ? o.fleurs : null, h: o.hFen || 1.3, w: o.wFen || .95 }); }
      for (const f of ["d", "g"]) if (Dk > 4.5) fenetre(Lk, Wk, Dk, f, 0, y + hE * .55, { volet: o.volet || "volet", w: .8, h: 1.1 });
      if (k === 0) porte(Lk, Wk, Dk, "av", o.porteU || 0, { col: o.porte || o.volet || "porte" });   // la porte reprend la couleur des volets : une seule touche vive
      if (o.colombage && k > 0) {   // les poutres apparentes : poteaux, sablière, croix de Saint-André
        const ec = Wk / 4;
        for (let i = 0; i <= 4; i++) Lk.push([surFace(Wk, Dk, "av", -Wk / 2 + i * ec, y + hE / 2, .18, hE, .1), "colombage"]);
        Lk.push([surFace(Wk, Dk, "av", 0, y + hE - .1, Wk, .2, .1), "colombage"]);
        for (const s of [-1, 1]) { const zf = Dk / 2 + .06; Lk.push([G.entre([s * Wk * .5, y + .2, zf], [s * Wk * .25, y + hE - .2, zf], .07, .07, 4), "colombage"], [G.entre([s * Wk * .25, y + .2, zf], [s * Wk * .5, y + hE - .2, zf], .07, .07, 4), "colombage"]); }
      }
      if (o.balcon && k === 1) { Lk.push([surFace(Wk, Dk, "av", 0, y + .1, Wk * .6, .18, 1.0), "cadre"]);
        for (let i = 0; i <= 8; i++) Lk.push([G.boite(.06, .9, .06, -Wk * .3 + i * Wk * .6 / 8, y + .28, Dk / 2 + .95), "fer"]);
        Lk.push([G.boite(Wk * .6 + .1, .08, .1, 0, y + 1.15, Dk / 2 + .95), "fer"]); }
      const r = (o.guingois || 0) * (k % 2 ? -1 : 1) * Math.min(k, 1) * (1 + k * .4), dx = (o.guingois ? .22 : 0) * k * (k % 2 ? 1 : -1);
      for (const pc of Lk) { if (k > 0 && o.guingois) pc[0].rotateY(r).translate(dx, 0, 0); L.push(pc); }
    }
    const yT = N * hE, T = [];
    const Wt = W + (o.encorbellement && N > 1 ? .7 : 0), Dt = D + (o.encorbellement && N > 1 ? .7 : 0);
    const hT = toit(T, o.toit || "deux", Wt, Dt, { col: o.toitCol || "tuile", col2: o.toitCol2, mur, h: o.hToit });
    if (o.cheminee !== false && o.toit !== "plat") cheminee(T, Wt * .22, Math.max(0, hT * .35), -Dt * .2);
    if (o.toit === "plat") { T.push([G.cyl(.8, .8, 1.6, 8, .35, Wt * .25, -Dt * .2), "metal"], [G.cone(.95, .5, 8, 1.95, Wt * .25, -Dt * .2), "toit_vert"]); }   // le château d'eau du toit-terrasse
    if (o.toit === "mansarde") for (const u of [-W * .22, W * .22]) { const lz = Dt / 2 - .35;   // deux lucarnes
      T.push([G.boite(1.1, 1.2, 1.0, u, hT * .25, lz), mur], [G.boite(.7, .8, .1, u, hT * .3, lz + .5), "vitre"]);
      T.push([dehors(G.prisme([[u - .75, hT * .25 + 1.2], [u + .75, hT * .25 + 1.2], [u, hT * .25 + 1.9]], lz - .6, lz + .65)), o.toitCol || "ardoise"]); }
    const rT = (o.guingois || 0) * (N % 2 ? 1 : -1) * 1.6, dxT = o.guingois ? -.3 : 0;
    for (const pc of T) { pc[0].translate(0, yT, 0); if (o.guingois) pc[0].rotateY(rT).translate(dxT, 0, 0); L.push(pc); }
    if (o.jardin) { L.push([G.boite(W + 3, .7, .12, 0, 0, D / 2 + 2.2), "cadre"]); for (let i = 0; i < 9; i++) L.push([G.boite(.12, .95, .12, -W / 2 - 1.5 + i * (W + 3) / 8, 0, D / 2 + 2.2), "cadre"]); }
    return modele(L);
  }
  // la tour ronde (un pigeonnier devenu maison) : un fût, des fenêtres tout autour, un grand chapeau pointu
  function tourRonde(o = {}) {
    const R = o.R || 3.2, H = o.H || 9, L = [];
    L.push([G.cyl(R, R * .94, H, 12), o.mur || "mur_pierre", .8]);
    L.push([G.cyl(R + .15, R + .15, .3, 12, H * .45), "cadre"]);
    for (let k = 0; k < 2; k++) for (let i = 0; i < 4; i++) { const a = i * PI / 2 + k * PI / 4 + .3, y = 2.6 + k * 3.4, x = Math.sin(a) * R, z = Math.cos(a) * R;
      L.push([G.boite(.9, 1.3, .3, x, y - .65, z, a), "vitre"], [G.boite(1.1, .12, .4, x * 1.02, y - .8, z * 1.02, a), "cadre"]); }
    L.push([G.boite(1.1, 2.1, .4, 0, 0, R - .05), o.porte || "porte2"]);
    L.push([G.tour([[R + .9, 0], [R * .55, 1.6], [.05, 5.4]], 12).translate(0, H, 0), o.toit || "tuile"]);
    L.push([G.cyl(.06, .06, 1.2, 4, H + 5.2), "fer"], [G.boule(.22, H + 6.5, 1, 1, 1, 0, 0, 0), "jaune"]);
    return modele(L);
  }

  /* ---------- les boutiques ---------- */
  function store(L, W, D, y, prof = 1.6, cols = ["store_r", "store_b"]) {   // un store à rayures, bord festonné
    const n = Math.max(4, Math.round(W / .7)), w = W / n;
    for (let i = 0; i < n; i++) { const x = -W / 2 + (i + .5) * w;
      L.push([dehors(G.prisme([[-w / 2, 0], [w / 2, 0], [w / 2, -.35], [-w / 2, -.35]], 0, .02)).rotateX(0).translate(x, y - prof * .45, D / 2 + prof), cols[i % 2]]);
      L.push([pan(-w / 2, 0, w / 2, 0, .1, 0, prof).rotateY(PI / 2).rotateY(-PI / 2), cols[i % 2]]);
      const g = G.prisme([[0, 0], [prof, -prof * .45], [prof, -prof * .45 + .1], [0, .1]], -w / 2, w / 2); dehors(g); g.rotateY(-PI / 2).translate(x, y, D / 2);
      L[L.length - 1] = [g, cols[i % 2]]; }
  }
  function boulangerie() {
    const W = 8, D = 7, L = [];
    const base = maison({ W, D, etages: 2, mur: "mur_jaune", socle: "mur_saumon", toit: "deux", toitCol: "tuile", volet: "volet4", fleurs: "fleur_r" });
    // la vitrine du rez-de-chaussée et son store, puis la baguette géante couchée sur le toit
    L.push([surFace(W, D, "av", -1.6, 1.4, 3.6, 1.9, .14), "vitre_jour"], [surFace(W, D, "av", -1.6, 1.4, 3.9, 2.2, .08), "bois2"]);
    store(L, W * .92, D, 2.9);
    // la baguette géante, l'enseigne : couchée au-dessus du store, tenue par deux potences de fer
    const yB = 4.15, zB = D / 2 + 1.0;
    L.push([G.fuseau(.55, 7.2, 0, 9).rotateZ(PI / 2).translate(3.6, yB, zB), "pain"]);
    for (let i = 0; i < 5; i++) L.push([G.boite(.35, .1, .7, -2.6 + i * 1.3, yB + .5, zB, .6), "pain2"]);   // les grignes
    for (const x of [-2.2, 2.2]) L.push([G.boite(.08, .08, 1.1, x, yB + .1, D / 2 + .5), "fer"], [G.boite(.08, .7, .08, x, yB - .45, D / 2 + 1.0), "fer"]);
    return { base, deco: modele(L) };
  }
  function velociste() {
    const W = 7.5, D = 7, L = [];
    const base = maison({ W, D, etages: 2, mur: "mur_menthe", toit: "plat", volet: "volet3", balcon: true });
    L.push([surFace(W, D, "av", 1.4, 1.35, 3.4, 1.9, .14), "vitre_jour"], [surFace(W, D, "av", 1.4, 1.35, 3.7, 2.2, .08), "vert"]);
    store(L, W * .9, D, 2.9, 1.4, ["store_v", "store_b"]);
    // la grande roue de vélo dressée sur le toit, face à la rue
    const yR = 2 * 2.9 + .35 + 3.1, R = 2.7;
    L.push([G.anneau(R, .28, 0, yR, D / 2 - 1.2, 0, 20), "roue"], [G.anneau(R - .32, .1, 0, yR, D / 2 - 1.2, 0, 20), "rayon"]);
    for (let i = 0; i < 8; i++) { const a = i * PI / 8; L.push([G.entre([Math.cos(a) * (R - .3), yR + Math.sin(a) * (R - .3), D / 2 - 1.2], [-Math.cos(a) * (R - .3), yR - Math.sin(a) * (R - .3), D / 2 - 1.2], .04, .04, 4), "rayon"]); }
    L.push([G.cyl(.35, .35, .3, 10, -.15).rotateX(PI / 2).translate(0, yR, D / 2 - 1.2), "jaune"]);
    L.push([G.boite(.25, 2.4, .25, -1.2, 2 * 2.9 + .35, D / 2 - 1.2), "fer"], [G.boite(.25, 2.4, .25, 1.2, 2 * 2.9 + .35, D / 2 - 1.2), "fer"]);
    // devant : un râtelier
    for (let i = 0; i < 4; i++) L.push([G.anneau(.45, .05, -2.5 + i * .9, .45, D / 2 + 1.9, PI / 2, 10), "metal"]);
    return { base, deco: modele(L) };
  }
  function guinguette() {
    const W = 9, D = 6, L = [];
    const base = maison({ W, D, etages: 1, hEt: 3.4, mur: "mur_ciel", toit: "vague", toitCol: "toit_jaune", toitCol2: "orange", volet: "volet4", cheminee: false });
    store(L, W * .95, D, 3.0, 1.8, ["store_bl", "store_b"]);
    for (let i = 0; i < 3; i++) { const x = -3 + i * 3, z = D / 2 + 4.2;   // les tables et leurs parasols
      L.push([G.cyl(.05, .05, .75, 5, 0, x, z), "fer"], [G.cyl(.45, .45, .05, 10, .75, x, z), "cadre"], [G.cyl(.04, .04, 2.4, 5, .8, x, z), "fer"],
        [G.cone(1.5, .7, 8, 2.5, x, z), i % 2 ? "store_r" : "store_v"]);
      for (const s of [-1, 1]) L.push([G.boite(.4, .45, .4, x + s * .8, 0, z), "rouge"], [G.boite(.4, .5, .08, x + s * .8, .45, z + s * .2), "rouge"]); }
    // les fanions entre deux mâts
    L.push([G.cyl(.06, .06, 4.5, 5, 0, -5, D / 2 + 6.5), "fer"], [G.cyl(.06, .06, 4.5, 5, 0, 5, D / 2 + 6.5), "fer"]);
    const F = ["rouge", "jaune", "bleu", "vert", "rose", "orange"];
    for (let i = 0; i < 14; i++) { const t = (i + .5) / 14, x = -5 + 10 * t, y = 4.4 - 1.0 * (1 - (2 * t - 1) ** 2), z = D / 2 + 6.5;
      L.push([dehors(G.prisme([[-.22, 0], [.22, 0], [0, -.55]], -.02, .02)).translate(x, y, z), F[i % F.length]]); }
    return { base, deco: modele(L) };
  }

  /* ---------- le mobilier du bourg ---------- */
  const lampadaire = () => modele([[G.cyl(.12, .08, 3.8, 6), "fer"], [G.entre([0, 3.7, 0], [.7, 4.3, 0], .06, .06, 5), "fer"], [G.entre([.7, 4.3, 0], [1.1, 4.0, 0], .06, .06, 5), "fer"],
    [G.cone(.32, .4, 8, 3.65, 1.1, 0).rotateX(PI).translate(0, 7.7, 0), "toit_vert"], [G.boule(.18, 3.5, 1, 1, 1, 1.1, 0, 0), "jaune", 1, 0, true]]);
  const banc = () => modele([[G.boite(1.9, .1, .5, 0, .45, 0), "rouge"], [G.boite(1.9, .45, .08, 0, .6, -.24), "rouge"], [G.boite(.1, .45, .45, -.85, 0, 0), "fer"], [G.boite(.1, .45, .45, .85, 0, 0), "fer"]]);
  const boiteLettres = () => modele([[G.cyl(.05, .05, 1.0, 4), "fer"], [G.boite(.4, .45, .55, 0, 1.0, 0), "jaune"], [dehors(G.prisme([[-.2, 0], [.2, 0], [0, .2]], -.28, .28)).translate(0, 1.45, 0), "jaune"]]);
  const fontaine = () => modele([[G.cyl(1.6, 1.7, .6, 12), "mur_pierre", .8], [G.cyl(1.3, 1.3, .1, 12, .55), "eau2", 1, 0, true], [G.cyl(.25, .3, 1.6, 8), "mur_pierre"], [G.cyl(.6, .3, .3, 8, 1.6), "mur_pierre"], [G.boule(.25, 2.05, 1, 1.4, 1, 0, 0, 0), "eau2", 1, 0, true]]);
  const panneauVillage = () => modele([[G.cyl(.06, .06, 1.6, 5, 0, -.9, 0), "fer"], [G.cyl(.06, .06, 1.6, 5, 0, .9, 0), "fer"], [G.boite(2.3, .8, .1, 0, 1.3, 0), "blanc"], [G.boite(2.1, .62, .12, 0, 1.39, 0), "rouge"], [G.boite(1.9, .44, .14, 0, 1.48, 0), "blanc"]]);

  /* ---------- les arbres (5/12, refaits après l'avis de Kiki : rien de recopié de Pathetico, des volumes « réalistes stylisés ») ----------
     Le feuillage est fait de touffes : des boules à facettes cabossées (jamais des sphères lisses ni des cubes). Les essences sont choisies
     pour leur silhouette, reconnaissable de loin : chêne, érable d'automne, pin parasol, sapin, cyprès, olivier, saule pleureur, pin du bord
     de mer couché par le vent, et deux topiaires pour la touche de folie des jardins. Variante v : 0, 1, 2. */
  // cabosser : pousse chaque sommet le long de sa direction depuis le centre, d'une quantité tirée de sa position (deux sommets au même
  // endroit bougent pareil : la forme reste fermée, indexée ou non)
  function cabosser(g, amp, graine = 0, cy = null) {
    const a = g.attributes.position.array; g.computeBoundingBox(); const c = new THREE.Vector3(); g.boundingBox.getCenter(c); if (cy != null) c.y = cy;
    for (let i = 0; i < a.length; i += 3) { const k = 1 + amp * (h2(Math.round(a[i] * 97) * 7 + Math.round(a[i + 1] * 89) * 13 + Math.round(a[i + 2] * 83) * 31, graine + 17) - .5);
      a[i] = c.x + (a[i] - c.x) * k; a[i + 1] = c.y + (a[i + 1] - c.y) * k; a[i + 2] = c.z + (a[i + 2] - c.z) * k; }
    return g;
  }
  // une touffe de feuillage : une boule à facettes cabossée, un peu aplatie dessous
  function touffe(r, y, sx = 1, sy = 1, sz = 1, dx = 0, dz = 0, graine = 0) {
    const g = new THREE.IcosahedronGeometry(1, r * Math.max(sx, sz) > 1.3 ? 2 : 1), a = g.attributes.position.array;   // les grosses touffes plus rondes
    for (let i = 1; i < a.length; i += 3) if (a[i] < -.3) a[i] = -.3 + (a[i] + .3) * .55;
    return cabosser(g, .2, graine).scale(r * sx, r * sy, r * sz).translate(dx, y, dz);
  }
  // un tronc qui se tord un peu : des tronçons d'un point à l'autre, de plus en plus fins
  function branche(L, pts, r0, r1, col = "tronc", ao = .7) { for (let i = 0; i < pts.length - 1; i++) { const t0 = i / (pts.length - 1), t1 = (i + 1) / (pts.length - 1);
      L.push([G.entre(pts[i], pts[i + 1], r0 + (r1 - r0) * t0, r0 + (r1 - r0) * t1, 6), col, ao]); } }

  function chene(v = 0, cols = ["feuille", "feuille3", "feuille2"]) {   // le grand arbre des prés : tronc épais, couronne large et bosselée
    const L = [], s = v * 1.7;
    branche(L, [[0, 0, 0], [.15, 2.0, .05], [.05, 4.0, -.1]], .55, .38, "tronc", .55);
    const bouts = [];
    for (let k = 0; k < 4; k++) { const a = k * 1.6 + s, r = 2.2 + (k % 2) * .5, B = [Math.cos(a) * r, 6.4 + (k % 3) * .5, Math.sin(a) * r];
      branche(L, [[.05, 3.8, -.1], [B[0] * .5, 5.2, B[2] * .5], B], .3, .14, "tronc", .75); bouts.push(B); }
    L.push([touffe(2.6, 8.2, 1.15, .78, 1.1, 0, 0, v * 10 + 1), cols[0], .9]);
    bouts.forEach((B, i) => L.push([touffe(1.8 + .3 * (i % 2), B[1] + .9, 1.1, .8, 1.1, B[0] * 1.15, B[2] * 1.15, v * 10 + i + 2), cols[1 + (i % 2)], .82]));
    L.push([touffe(1.6, 9.7, 1.1, .7, 1, .4, -.2, v * 10 + 9), cols[2], 1]);   // le dessus, plus clair : la lumière du matin
    return modele(L);
  }
  const erable = v => chene(v + 3, ["automne", "automne2", "automne3"]);
  function pinParasol(v = 0) {   // le tronc nu qui se penche, le parasol plat de touffes
    const L = [], Cc = [1.4 + v * .3, 7.4, -.2];
    branche(L, [[0, 0, 0], [.5, 2.6, .2], [1.0, 5.0, .2], Cc], .42, .26, "tronc2", .6);
    branche(L, [[1.0, 5.0, .2], [-.6, 6.6, .4]], .16, .1, "tronc2");
    for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2 + v, r = i ? 1.9 : 0; L.push([touffe(i ? 1.35 : 1.7, Cc[1] + .55 + (i % 2) * .25, 1.25, .42, 1.2, Cc[0] + Math.cos(a) * r, Cc[2] + Math.sin(a) * r, v * 20 + i), i % 3 ? "pin" : "pin2", .85]); }
    return modele(L);
  }
  function sapin(v = 0) {   // des étages de branches dentelées, du plus large au plus étroit
    const L = [[G.cyl(.26, .18, 1.6, 6), "tronc", .6]], n = 5;
    for (let i = 0; i < n; i++) {
      const r = 2.3 - i * .4, h = 3.1 - i * .2, y = 1.0 + i * 1.75, g = new THREE.ConeGeometry(r, h, 12, 1, false).translate(0, y + h / 2, 0), a = g.attributes.position.array;
      for (let j = 0; j < a.length; j += 3) if (Math.abs(a[j + 1] - y) < 1e-3 && Math.hypot(a[j], a[j + 2]) > .1) {   // le bord du bas : une pointe sur deux rentre et remonte
        const ang = Math.atan2(a[j + 2], a[j]), dent = Math.round(ang / (PI * 2) * 12) % 2 === 0; if (dent) { a[j] *= .72; a[j + 2] *= .72; a[j + 1] += .45; } }
      L.push([cabosser(g, .1, v * 7 + i, y + h / 2), i % 2 ? "sapin2" : "sapin", .7 + i * .06]);
    }
    return modele(L);
  }
  function cypres(v = 0) {   // la flamme sombre des jardins du Sud
    const pts = []; for (let k = 0; k <= 10; k++) { const t = k / 10; pts.push(new THREE.Vector2(1.05 * Math.pow(Math.sin(PI * Math.min(.97, t * .9 + .05)), .7) * (1 - .45 * t), .6 + t * 9.5)); }
    pts.push(new THREE.Vector2(.001, 10.4));
    const g = cabosser(new THREE.LatheGeometry(pts, 9), .22, v * 3 + 5, 5);
    return modele([[G.cyl(.18, .14, 1.0, 6), "tronc", .6], [g, v % 2 ? "sapin2" : "sapin", .75]]);
  }
  function olivier(v = 0) {   // un tronc noueux qui se dédouble, un feuillage gris-vert léger
    const L = [], s = v * 2.1;
    branche(L, [[0, 0, 0], [.35, .9, .1], [.1, 1.7, -.15]], .42, .3, "tronc_gris", .55);
    for (const [k, a] of [[0, s], [1, s + 2.5], [2, s + 4.4]]) { const B = [Math.cos(a) * 1.7, 3.3 + k * .3, Math.sin(a) * 1.7];
      branche(L, [[.1, 1.6, -.15], [B[0] * .45, 2.5, B[2] * .45], B], .22, .1, "tronc_gris", .75);
      L.push([touffe(1.45, B[1] + .5, 1.2, .6, 1.15, B[0] * 1.1, B[2] * 1.1, v * 5 + k), k % 2 ? "olive2" : "olive", .85]); }
    L.push([touffe(1.6, 4.0, 1.2, .55, 1.2, 0, 0, v * 5 + 4), "olive", .9]);
    return modele(L);
  }
  function saulePleureur(v = 0) {   // la couronne d'où tombent de longs rideaux, jusqu'au ras de l'herbe
    const L = []; branche(L, [[0, 0, 0], [.3, 1.6, .1], [.2, 3.0, 0]], .42, .3, "tronc", .55);
    L.push([touffe(2.7, 4.6, 1.2, .62, 1.2, .2, 0, v + 40), "saule", .9]);
    for (let i = 0; i < 18; i++) { const a = i / 18 * PI * 2 + v, r = 2.35 + (i % 3) * .3, hh = 3.0 + (i % 2) * .5;
      const g = cabosser(G.fuseau(.55, hh, 0, 6), .15, i + v * 30).rotateX(PI).rotateZ(.12 * Math.cos(a)).rotateX(-.12 * Math.sin(a)).translate(.2 + Math.cos(a) * r, 4.6, Math.sin(a) * r);
      L.push([g, i % 2 ? "saule" : "feuille2", .8]); }
    return modele(L);
  }
  function pinMer(v = 0) {   // le pin du bord de mer, couché par le vent du large (le vent vient de −x)
    const L = [], P = [[0, 0, 0], [.6, 1.8, 0], [1.6, 3.4, .1], [3.0, 4.5, .1]];
    branche(L, P, .3, .16, "tronc2", .6); branche(L, [[1.6, 3.4, .1], [1.2, 4.8, -.6]], .14, .08, "tronc2");
    for (let i = 0; i < 6; i++) L.push([touffe(1.3 + (i % 2) * .3, 4.6 + (i % 3) * .3, 1.4, .45, 1.0, 1.0 + i * .55, (i % 2 ? .5 : -.5), v * 9 + i), i % 2 ? "pin" : "pin2", .85]);
    return modele(L);
  }
  function topiaire(sorte = 0) {   // le jardin qui s'amuse : une boule sur sa tige, ou une spirale taillée, dans un pot de terre cuite
    const L = [[G.cyl(.55, .7, .8, 10), "mur_brique", .8], [G.cyl(.72, .72, .12, 10, .78), "mur_brique"], [G.cyl(.62, .62, .06, 10, .8), "terre"]];
    if (sorte === 0) { L.push([G.cyl(.06, .06, 1.6, 5, .8), "tronc"], [touffe(.8, 2.8, 1, 1, 1, 0, 0, 51), "feuille3", .85], [touffe(.45, 1.35, 1, .8, 1, 0, 0, 52), "feuille3", .85]); }
    else for (let i = 0; i < 22; i++) { const t = i / 21, a = t * PI * 6, r = .75 * (1 - t) + .12; L.push([touffe(.42 * (1 - t * .55), 1.1 + t * 3.2, 1, .8, 1, Math.cos(a) * r, Math.sin(a) * r, 60 + i), i % 2 ? "feuille3" : "feuille", .9]); }
    return modele(L);
  }
  const buisson = (v = 0, col = "feuille") => modele([[touffe(1.25, .85, 1.25, .78, 1.1, 0, 0, v * 3), col, .65], [touffe(.95, 1.15, 1.1, .8, 1, .85, .25 + v * .2, v * 3 + 1), "feuille3", .7],
    [touffe(.8, .7, 1, .8, 1, -.8, .3, v * 3 + 2), "feuille2", .75]]);
  function haie(lg = 6) {   // une haie taillée mais vivante : une masse continue, cabossée, et des touffes qui dépassent du dessus
    const base = new THREE.IcosahedronGeometry(1, 2), a = base.attributes.position.array;
    for (let i = 0; i < a.length; i += 3) { const ax = Math.abs(a[i]); a[i] = Math.sign(a[i]) * Math.pow(ax, .45); if (a[i + 1] < -.4) a[i + 1] = -.4; }   // un pain allongé aux bouts arrondis
    const L = [[cabosser(base.scale(lg / 2, .78, .55), .14, 7).translate(0, .62, 0), "feuille3", .6]];
    for (let i = 0; i * .8 < lg - .6; i++) { const x = -lg / 2 + .55 + i * .8 + (h2(i, 9) - .5) * .25;
      L.push([touffe(.42 + .1 * h2(i, 3), 1.2 + .1 * h2(i, 6), 1, .7, 1.1, x, (h2(i, 7) - .5) * .2, i + 100), i % 3 ? "feuille" : "feuille2", .9]); }
    return modele(L);
  }


  function palmier(v = 0) {   // un tronc en anneaux qui se courbe, des palmes qui retombent
    const L = [], n = 8; let P = [0, 0, 0];
    for (let i = 0; i < n; i++) { const t = (i + 1) / n, Q = [Math.pow(t, 2) * (1.6 + v * .4), t * 7.5, 0]; L.push([G.entre(P, Q, .3 - i * .02, .27 - i * .02, 6), i % 2 ? "tronc2" : "tronc", .8]); P = Q; }
    for (let i = 0; i < 7; i++) { const a = i / 7 * PI * 2 + v, g = G.prisme([[0, 0], [1.2, .5], [3.0, -.6], [3.4, -1.6], [1.6, -.3]], -.35, .35);
      dehors(g); g.rotateY(-a).translate(P[0], P[1], P[2]); L.push([g, i % 2 ? "palme" : "palme2", 1]); }
    L.push([G.boule(.35, P[1] - .2, 1, 1, 1, P[0] + .2, .3, 0), "tronc2"], [G.boule(.35, P[1] - .3, 1, 1, 1, P[0] - .2, -.2, 0), "tronc2"]);
    return modele(L);
  }

  /* ---------- la nature ---------- */
  function rocher(v = 0, col = "roche") {   // un bloc à grosses facettes, cabossé, assis dans le sol
    const g = new THREE.IcosahedronGeometry(1, 0), a = g.attributes.position.array;
    for (let i = 0; i < a.length; i += 3) { const k = .75 + .5 * h2(Math.round(a[i] * 7 + a[i + 1] * 13 + a[i + 2] * 29 + 50), v + 11); a[i] *= k * 1.3; a[i + 1] *= k * .8; a[i + 2] *= k; }
    g.translate(0, .45, 0); return modele([[g, col, .75], [G.boule(.5, .95, 1.3, .35, 1, -.3, .2, 0), "mousse", 1]]);
  }
  function orgues(v = 0) {   // une falaise en orgues : des colonnes violettes serrées, de hauteurs différentes, un peu de mousse dessus
    const L = [];
    for (let i = 0; i < 14; i++) for (let j = 0; j < 3; j++) { const x = (i - 7) * 1.5 + (j % 2) * .75, z = -j * 1.3, h = 6 + 7 * Pop.fbm(i * .4 + v, j * .7, 2) + j * 1.5;
      L.push([G.cyl(.85, .8, h, 6, 0, x, z), (i + j) % 3 ? "falaise" : "falaise2", .65]);
      if (h2(i, j + v) > .55) L.push([G.cyl(.8, .7, .25, 6, h, x, z), "mousse"]); }
    return modele(L);
  }
  function cascade(h = 9) {   // l'eau qui tombe en rubans plats, l'écume en boules au pied
    const L = [];
    for (let i = 0; i < 7; i++) { const x = (i - 3) * .55, w = .5; L.push([G.boite(w, h, .3, x, 0, 0), i % 2 ? "eau2" : "ecume", 1, 0, true]); }
    for (let i = 0; i < 9; i++) L.push([G.boule(.7 + h2(i, 4) * .5, .3, 1.3, .7, 1, (i - 4) * .55, .4 + h2(i, 9) * .6, 0), "ecume", 1, 0, true]);
    return modele(L);
  }
  function montagne(v = 0) {   // un grand pic à facettes, le haut enneigé
    const g = new THREE.ConeGeometry(60, 90, 7, 3).toNonIndexed(), a = g.attributes.position.array;
    for (let i = 0; i < a.length; i += 3) { const y = a[i + 1]; if (y < 44) { const k = .85 + .3 * h2(Math.round(a[i] + a[i + 2] * 3), v); a[i] *= k; a[i + 2] *= k; } }
    g.translate(0, 45, 0);
    const n = new THREE.ConeGeometry(21, 32, 7, 1).translate(0, 74.5, 0);
    return modele([[g, "falaise2", .8], [n, "neige", 1]]);
  }
  function roseaux(v = 0) { const L = []; for (let i = 0; i < 9; i++) { const x = (h2(i, v) - .5) * 1.6, z = (h2(v, i) - .5) * 1.2, h = 1.4 + h2(i + 3, v) * .8;
      L.push([G.entre([x, 0, z], [x + .15, h, z], .04, .03, 3), "roseau"]); if (i % 2) L.push([G.cyl(.08, .08, .4, 5, h - .2, x + .15, z), "roseau2"]); } return modele(L); }
  function nenuphars(v = 0) { const L = []; for (let i = 0; i < 6; i++) { const x = (h2(i, v) - .5) * 3, z = (h2(v, i) - .5) * 3; L.push([G.cyl(.45, .45, .05, 7, 0, x, z), "feuille2"]); if (i % 3 === 0) L.push([G.boule(.15, .15, 1, .7, 1, x, z, 0), "fleur_r"]); } return modele(L); }
  const botteFoin = () => modele([[G.cyl(.85, .85, 1.3, 10).rotateZ(PI / 2).translate(0, .85, 0), "foin", .85], [G.cyl(.86, .86, .1, 10).rotateZ(PI / 2).translate(-.3, .85, 0), "foin2"], [G.cyl(.86, .86, .1, 10).rotateZ(PI / 2).translate(.3, .85, 0), "foin2"]]);
  function tournesols(v = 0) { const L = []; for (let i = 0; i < 7; i++) { const x = (i % 4) * .7 - 1, z = Math.floor(i / 4) * .8 + (h2(i, v) - .5) * .3, h = 1.5 + h2(i, v + 1) * .5;
      L.push([G.cyl(.04, .04, h, 4, 0, x, z), "roseau"], [G.cyl(.35, .35, .06, 10, -.03).rotateX(PI / 2 - .3).translate(x, h, z + .05), "tournesol"], [G.cyl(.16, .16, .08, 8, -.04).rotateX(PI / 2 - .3).translate(x, h + .01, z + .1), "coeur_t"]); }
    return modele(L); }
  function massif(v = 0) { const L = [[G.boite(2.2, .3, 1.2), "terre"]]; const F = ["fleur_j", "fleur_r", "fleur_m", "fleur_b"];
    for (let i = 0; i < 12; i++) L.push([G.boule(.2, .45, 1, .8, 1, -.95 + (i % 6) * .38, -.35 + Math.floor(i / 6) * .7, 0), F[(i + v) % 4]]); return modele(L); }

  /* ---------- la côte ---------- */
  function phare() {
    const L = [];
    for (let i = 0; i < 6; i++) L.push([G.cyl(2.0 - i * .17, 1.83 - i * .17, 2.6, 12, i * 2.6), i % 2 ? "phare_b" : "phare_r", .9]);
    const y = 15.6; L.push([G.cyl(1.6, 1.6, .3, 12, y), "fer"]); for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2; L.push([G.cyl(.05, .05, .9, 4, y + .3, Math.cos(a) * 1.5, Math.sin(a) * 1.5), "fer"]); }
    L.push([G.cyl(.9, .9, 1.6, 8, y + .3), "jaune", 1, 0, true], [G.cone(1.15, 1.2, 8, y + 1.9), "phare_r"], [G.boule(.2, y + 3.2, 1, 1, 1, 0, 0, 0), "fer"]);
    L.push([G.boite(4, 2.6, 3.5, 0, 0, 3.2), "phare_b", .8], [dehors(G.prisme([[-2.3, 0], [2.3, 0], [0, 1.4]], 1.4, 5.0)).translate(0, 2.6, 0), "phare_r"]);
    return modele(L);
  }
  function cabine(v = 0) { const L = [], C = [["phare_r", "phare_b"], ["bleu", "blanc"], ["jaune", "blanc"], ["vert", "blanc"]][v % 4];
    for (let i = 0; i < 6; i++) L.push([G.boite(.3, 2.0, 1.6, -.75 + i * .3, 0, 0), C[i % 2], .9]);
    L.push([dehors(G.prisme([[-1.1, 0], [1.1, 0], [0, .8]], -1.0, 1.0)).translate(0, 2.0, 0), C[0]], [G.boite(.7, 1.5, .1, 0, 0, .82), "bois2"]); return modele(L); }
  /* une coque effilée : des sections en trapèze le long de z, qui se resserrent en pointe à l'avant (+z) et un peu à l'arrière */
  function coque(lg, w, h, arriere = .7, fond = .72) {
    const n = 10, Z = [], S = [], P = [];
    for (let k = 0; k <= n; k++) { const t = k / n, z = -lg / 2 + t * lg, f = t > .62 ? Math.max(.04, Math.cos((t - .62) / .38 * PI / 2)) : t < .12 ? arriere + (1 - arriere) * Math.sin(t / .12 * PI / 2) : 1;
      Z.push(z); S.push([[-w * fond * f, h * (t > .62 ? (t - .62) * .6 : 0)], [w * fond * f, h * (t > .62 ? (t - .62) * .6 : 0)], [w * f, h], [-w * f, h]]); }
    const tri = (a, b, c) => P.push(...a, ...b, ...c);
    for (let k = 0; k < n; k++) for (let i = 0; i < 4; i++) { const a = S[k][i], b = S[k][(i + 1) % 4], c = S[k + 1][(i + 1) % 4], d = S[k + 1][i];
      const A = [a[0], a[1], Z[k]], B = [b[0], b[1], Z[k]], C = [c[0], c[1], Z[k + 1]], D = [d[0], d[1], Z[k + 1]]; tri(A, B, C); tri(A, C, D); }
    for (const k of [0, n]) { const q = S[k], z = Z[k]; tri([q[0][0], q[0][1], z], [q[1][0], q[1][1], z], [q[2][0], q[2][1], z]); tri([q[0][0], q[0][1], z], [q[2][0], q[2][1], z], [q[3][0], q[3][1], z]); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); return dehorsCoque(g);
  }
  function dehorsCoque(g) {   // une coque n'est pas convexe vue de son centre : on oriente chaque triangle vers dehors par rapport à l'axe z
    const a = g.attributes.position.array;
    for (let i = 0; i < a.length; i += 9) { const ux = a[i + 3] - a[i], uy = a[i + 4] - a[i + 1], uz = a[i + 5] - a[i + 2], vx = a[i + 6] - a[i], vy = a[i + 7] - a[i + 1], vz = a[i + 8] - a[i + 2];
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, mx = (a[i] + a[i + 3] + a[i + 6]) / 3, my = (a[i + 1] + a[i + 4] + a[i + 7]) / 3 - .35, mz = (a[i + 2] + a[i + 5] + a[i + 8]) / 3;
      const dz = Math.abs(nz) > .7 * Math.hypot(nx, ny, nz) ? mz : 0;
      if (nx * mx + ny * my + nz * dz < 0) for (let k = 0; k < 3; k++) { const t = a[i + 3 + k]; a[i + 3 + k] = a[i + 6 + k]; a[i + 6 + k] = t; } }
    return g;
  }
  // une géométrie faite de triangles qu'on oriente vers dehors (ou vers dedans) par rapport à un point
  function triangles(liste, O, versDehors = true) {
    const P = [];
    for (const [A, B, Cc] of liste) { const u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], w = [Cc[0] - A[0], Cc[1] - A[1], Cc[2] - A[2]], n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
      const m = [(A[0] + B[0] + Cc[0]) / 3 - O[0], (A[1] + B[1] + Cc[1]) / 3 - O[1], (A[2] + B[2] + Cc[2]) / 3 - O[2]], ok = (n[0] * m[0] + n[1] * m[1] + n[2] * m[2] > 0) === versDehors;
      P.push(...A, ...(ok ? B : Cc), ...(ok ? Cc : B)); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); return g;
  }
  // reprendre les pièces d'un autre modèle (un vélo posé sur le pont, un chien dans une caisse), déplacées par f(géométrie)
  function inclure(L, mod, f) { for (const pc of mod.pieces) { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(Float32Array.from(pc.a), 3)); L.push([f(g), pc.col, pc.ao, pc.tache, pc.plein, pc.encre]); } }
  const hublot = (L, x, y, z, ry, r = .17) => { L.push([G.cyl(r * 1.3, r * 1.3, .05, 10).rotateX(PI / 2).rotateY(ry).translate(x, y, z), "cuivre"], [G.cyl(r, r, .07, 10).rotateX(PI / 2).rotateY(ry).translate(x, y, z), "vitre_jour", 1, 0, false, .4]); };
  const pot = (L, x, y, z, fleur = "fleur_r", graine = 0) => { L.push([G.cyl(.16, .22, .3, 7, y, x, z), "mur_brique", .8], [touffe(.24, y + .38, 1, .7, 1, x, z, graine), "feuille", .9]);
    for (let i = 0; i < 3; i++) { const a = i * 2.1 + graine; L.push([ell(.06, .05, .06, x + Math.cos(a) * .12, y + .52, z + Math.sin(a) * .12, [0, 0, 0], 1), fleur, 1, 0, true]); } };
  function peniche(lg = 16) {   // une péniche habitée : coque à liseré, hublots, cabine aux fenêtres fleuries, un vélo sur le pont, du linge qui sèche
    const L = [[coque(lg, 2.2, 1.5, .8).translate(0, -.6, 0), "coque2", .8]], zc = -lg / 2 + 3.2;
    L.push([coque(lg + .06, 2.24, .22, .8, 1).translate(0, .62, 0), "blanc"]);   // le liseré
    L.push([coque(lg - .5, 1.98, .08, .8, 1).translate(0, .84, -.1), "bois", .95]);   // le pont en planches
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) hublot(L, s * 1.92, .2, -2.6 + i * 1.6, s * PI / 2);
    // la cabine : bois verni, une porte vitrée devant, deux fenêtres de chaque côté avec leur jardinière
    L.push([G.boite(3.3, 1.9, 5.2, 0, .9, zc), "mur_bois", .85], [G.boite(3.7, .16, 5.7, 0, 2.8, zc), "toit_vert"], [G.boite(3.4, .2, 5.3, 0, 2.96, zc), "toit_vert"]);
    L.push([G.boite(1.0, 1.75, .06, 0, .9, zc + 2.6), "cadre"], [G.boite(.84, 1.62, .08, 0, .9, zc + 2.61), "rouge"], [G.boite(.5, .5, .1, 0, 1.85, zc + 2.62), "vitre_jour", 1, 0, false, .4]);
    for (const s of [-1, 1]) for (let i = 0; i < 2; i++) { const z = zc - 1.2 + i * 2.4;
      L.push([G.boite(.06, .75, 1.1, s * 1.66, 1.45, z), "cadre"], [G.boite(.07, .58, .92, s * 1.67, 1.54, z), "vitre_jour", 1, 0, false, .4], [G.boite(.3, .22, 1.1, s * 1.8, 1.2, z), "mur_brique", .9]);
      for (let k = 0; k < 4; k++) L.push([ell(.1, .09, .1, s * 1.82, 1.46, z - .4 + k * .27, [0, 0, 0], 1), k % 2 ? "fleur_r" : "fleur_j", 1, 0, true]); }
    L.push([G.cyl(.08, .08, .9, 6, 3.0, .9, zc - 1.5), "fer"], [G.cyl(.13, .1, .12, 6, 3.9, .9, zc - 1.5), "fer"]);   // le tuyau du poêle
    L.push([new THREE.TorusGeometry(.32, .08, 5, 12).rotateY(PI / 2).translate(-1.72, 1.55, zc + 2.0), "phare_r"]);   // la bouée contre la cabine
    // la barre, sur le toit, et le fanion à l'arrière
    L.push([new THREE.TorusGeometry(.38, .04, 4, 12).translate(0, 3.65, zc + 2.0), "bois2"], [G.cyl(.05, .05, .5, 5, 3.05, 0, zc + 1.95), "bois2"]);
    for (let i = 0; i < 4; i++) { const a = i * PI / 4; L.push([G.entre([Math.cos(a) * .48, 3.65 + Math.sin(a) * .48, zc + 2.0], [-Math.cos(a) * .48, 3.65 - Math.sin(a) * .48, zc + 2.0], .025, .025, 4), "bois2"]); }
    L.push([G.cyl(.04, .04, 2.0, 5, .9, 0, -lg / 2 + .4), "fer"], [dehors(G.prisme([[0, 0], [0, .5], [.9, .25]], -.02, .02)).rotateY(PI / 2).translate(0, 2.4, -lg / 2 + .4), "rouge"]);
    // sur le pont : des pots de fleurs, un vélo couché contre le bastingage, le linge sur son fil
    for (let i = 0; i < 4; i++) pot(L, (i % 2 ? 1 : -1) * 1.45, .9, lg / 2 - 2.6 - i * 1.3, ["fleur_r", "fleur_j", "rose", "fleur_r"][i], i * 3);
    inclure(L, hollandais("jaune"), g => g.translate(1.35, .92, -.8));
    const zl = 1.2; L.push([G.cyl(.04, .04, 1.9, 5, .9, -1.2, zl - 1.6), "bois2"], [G.cyl(.04, .04, 1.9, 5, .9, -1.2, zl + 1.6), "bois2"], [G.entre([-1.2, 2.7, zl - 1.6], [-1.2, 2.6, zl + 1.6], .01, .01, 3), "blanc", 1, 0, false, .2]);
    [["rouge", .5, .6], ["blanc", .4, .45], ["bleu", .55, .7], ["jaune", .35, .4], ["rose", .45, .5]].forEach(([c, w, h], i) => { const z = zl - 1.2 + i * .62;
      L.push([G.boite(.03, h, w, -1.2, 2.62 - h, z), c, 1, 0, false, .5]); });
    return modele(L);
  }
  function barque(v = 0) {   // une barque ouverte : la coque peinte, le liseré, le fond en planches, deux bancs, les rames dans leurs tolets
    const [cq, ls] = [["coque", "blanc"], ["coque3", "bleu"], ["coque2", "jaune"]][v % 3], L = [[coque(4, .95, .55, .55, .7), cq, .8]];
    L.push([coque(4.04, .98, .1, .55, 1).translate(0, .47, 0), ls], [coque(3.5, .8, .02, .6, .95).translate(0, .545, -.05), "bois2", .7]);
    for (const z of [-.7, .5]) L.push([G.boite(1.6, .06, .32, 0, .62, z), "bois"], [G.boite(.08, .08, .3, 0, .55, z), "bois2"]);
    for (const s of [-1, 1]) { L.push([G.cyl(.03, .03, .12, 4, .58, s * .9, 0), "fer"]);
      L.push([G.entre([s * .9, .66, 0], [s * (v % 2 ? 2.2 : .55), v % 2 ? .1 : .7, v % 2 ? .3 : -1.6], .025, .025, 4), "bois", 1, 0, false, .6]);
      L.push([G.boite(.16, .025, .5, s * (v % 2 ? 2.25 : .52), v % 2 ? .08 : .7, v % 2 ? .35 : -1.75), "bois", 1, 0, false, .6]); }
    L.push([G.cyl(.04, .04, .2, 5, .5, 0, 1.95), "fer"], [G.entre([0, .62, 1.95], [.3, .3, 2.6], .012, .012, 3), "blanc", 1, 0, false, .2]);   // l'anneau et l'amarre
    return modele(L);
  }
  function parasol(v = 0) {   // un parasol à pans rayés, festonné, penché ; la serviette à rayures, un transat sur deux
    const [c1, c2] = [["store_r", "store_b"], ["store_bl", "store_b"], ["store_v", "jaune"], ["orange", "store_b"]][v % 4], L = [], R = 1.55, y = 2.15, h = .5, n = 8, O = [0, y - 2.5, 0];
    const Y = r => y + h * (1 - Math.pow(r / R, 1.5));
    for (let k = 0; k < n; k++) {
      const haut = [], bas = [], a0 = k / n * PI * 2, a1 = (k + 1) / n * PI * 2, am = (a0 + a1) / 2, pt = (a, r, dy = 0) => [Math.cos(a) * r, Y(r) + dy, Math.sin(a) * r];
      for (let j = 0; j < 3; j++) { const r0 = j / 3 * R, r1 = (j + 1) / 3 * R;
        haut.push([pt(a0, r0), pt(a0, r1), pt(am, r1)], [pt(a0, r0), pt(am, r1), pt(am, r0)], [pt(am, r0), pt(am, r1), pt(a1, r1)], [pt(am, r0), pt(a1, r1), pt(a1, r0)]);
        bas.push([pt(a0, r0, -.04), pt(a0, r1, -.04), pt(am, r1, -.04)], [pt(a0, r0, -.04), pt(am, r1, -.04), pt(am, r0, -.04)], [pt(am, r0, -.04), pt(am, r1, -.04), pt(a1, r1, -.04)], [pt(am, r0, -.04), pt(a1, r1, -.04), pt(a1, r0, -.04)]); }
      const f0 = pt(a0, R), f1 = pt(a1, R), fm = pt(am, R * .99, -.2);   // le feston : une pointe qui pend au milieu de chaque pan
      haut.push([f0, fm, f1]);
      L.push([triangles(haut, O, true), k % 2 ? c2 : c1, 1, 0, false, .7], [triangles(bas, O, false), k % 2 ? c2 : c1, .7, 0, false, .7]);
      bas.length = 0; bas.push([f0, f1, fm]); L.push([triangles(bas, [0, y + 3, 0], true), k % 2 ? c2 : c1, .8, 0, false, .7]);
    }
    L.push([ell(.06, .06, .06, 0, y + h + .03, 0, [0, 0, 0], 1), "bois"], [G.cyl(.035, .035, y + h, 5), "bois", 1, 0, false, .5]);
    const parasolGeo = L.splice(0); for (const pc of parasolGeo) { pc[0].rotateZ(.12).rotateX(-.06); L.push(pc); }
    for (let i = 0; i < 5; i++) L.push([G.boite(.36, .02, 1.8, .9 + i * .36 - .72, .04, .9), i % 2 ? "blanc" : ["bleu", "rose", "jaune", "rouge"][v % 4], 1, 0, false, .3]);
    if (v % 2 === 0) {   // le transat : le cadre de bois, la toile qui ploie
      L.push([G.entre([-1.4, 0, -.2], [-1.4, .75, -1.1], .03, .03, 4), "bois"], [G.entre([-.8, 0, -.2], [-.8, .75, -1.1], .03, .03, 4), "bois"], [G.entre([-1.4, .35, .5], [-1.4, 0, .3], .03, .03, 4), "bois"], [G.entre([-.8, .35, .5], [-.8, 0, .3], .03, .03, 4), "bois"]);
      const prof = [[.5, .37], [.1, .27], [-.4, .32], [-1.11, .77]];   // la toile : des lattes qui suivent le creux du transat
      for (let i = 0; i < 3; i++) { const [z0, y0] = prof[i], [z1, y1] = prof[i + 1], lg = Math.hypot(z1 - z0, y1 - y0);
        L.push([G.boite(.58, .03, lg).rotateX(-Math.atan2(y1 - y0, z1 - z0)).translate(-1.1, (y0 + y1) / 2, (z0 + z1) / 2), c1, .9, 0, false, .6]); }
    }
    return modele(L);
  }

  /* ---------- les arbres du lot 1, gardés à côté des nouveaux (Kiki, 5/12 : « ça peut même être un mélange des deux ») ---------- */
  function platane(v = 0, cols = ["feuille", "feuille2", "feuille3"]) {
    const L = [[G.cyl(.45, .32, 3.4, 7), "tronc_clair", .55, "tronc2"]], bouts = [];
    for (let k = 0; k < 3; k++) { const a = k * 2.1 + v * 1.3, B = [Math.cos(a) * 1.8, 5.4 + .5 * (k % 2), Math.sin(a) * 1.8]; L.push([G.entre([0, 3.0, 0], B, .28, .16, 5), "tronc_clair", .75, "tronc2"]); bouts.push(B); }
    L.push([G.boule(3.4, 7.8, 1.15, .8, 1.1, 0, 0, 1), cols[0], .9]);
    for (const [i, B] of bouts.entries()) L.push([G.boule(2.6 + .3 * (i % 2), B[1] + .7, 1.1, .85, 1.1, B[0] * 1.35, B[2] * 1.35, 1), cols[1 + (i % 2)], .8]);
    return modele(L);
  }
  const automne = v => platane(v, ["automne", "automne3", "automne2"]);
  function peuplier(v = 0) {   // une colonne de boules serrées qui s'affinent vers le haut
    const L = [[G.cyl(.24, .18, 2.4, 6), "tronc", .6]];
    for (let i = 0; i < 6; i++) { const t = i / 5, r = 1.55 - t * .9, y = 3.2 + i * 1.9 + v * .2 * i; L.push([G.boule(r, y, 1, 1.5, 1, (h2(i, v) - .5) * .5, (h2(v, i) - .5) * .4, 1), i % 2 ? "feuille2" : "feuille", .75 + t * .2]); }
    return modele(L);
  }
  function pommier(v = 0) {
    const L = [[G.cyl(.25, .2, 1.6, 6), "tronc", .6], [G.entre([0, 1.4, 0], [.6, 2.4, 0], .17, .12, 5), "tronc"], [G.entre([0, 1.4, 0], [-.5, 2.3, .3], .17, .12, 5), "tronc"],
      [G.boule(1.9, 3.0, 1.15, .9, 1.1, 0, 0, 1), "feuille2", .85], [G.boule(1.3, 3.4, 1, .9, 1, .9, .5, 1), "feuille", .9]];
    for (let i = 0; i < 9; i++) { const a = i * 2.4 + v, y = 2.3 + (i % 3) * .7, r = 1.9 * Math.sqrt(1 - ((y - 3) / 1.8) ** 2) + .05; L.push([G.boule(.2, y, 1, 1, 1, Math.cos(a) * r * 1.1, Math.sin(a) * r, 0), "pomme", 1]); }
    return modele(L);
  }
  function bouleau(v = 0) {
    const L = [[G.cyl(.17, .1, 7.5, 6), "bouleau", .7, "bouleau_tache"]];
    for (let i = 0; i < 3; i++) L.push([G.boule(1.25 - i * .15, 4.8 + i * 1.4, .95, 1.25, .95, (h2(i, v) - .5) * .8, (h2(v, i) - .5) * .8, 1), i % 2 ? "saule" : "feuille2", .85]);
    return modele(L);
  }

  /* ---------- la vie : les bêtes carrées du lot 1, revenues (Kiki, 5/12 : « le style un peu carré… beaucoup plus de charme ») ;
     les arrondies du lot 1b sont abandonnées. Le mouton est refait carré lui aussi, la vache a deux robes. ---------- */
  // un ellipsoïde tourné puis posé (rx, ry, rz : les demi-axes ; rot = [x, y, z] en radians) : sert encore aux pots et aux fleurs
  const ell = (rx, ry, rz, x, y, z, rot = [0, 0, 0], det = 2) => new THREE.IcosahedronGeometry(1, det).scale(rx, ry, rz).rotateX(rot[0]).rotateY(rot[1]).rotateZ(rot[2]).translate(x, y, z);
  function vache(v = 0) {   // pie noire (v pair) ou pie rouge (v impair)
    const T = v % 2 ? "vache_r" : "vache_t", L = [[G.boite(1.0, .9, 2.0, 0, .75, 0), "vache", .9]];
    for (const [x, z] of [[-.35, .7], [.35, .7], [-.35, -.7], [.35, -.7]]) L.push([G.boite(.22, .78, .22, x, 0, z), "vache"], [G.boite(.24, .14, .24, x, 0, z), "vache_t"]);
    L.push([G.boite(1.02, .5, .6, 0, 1.1, -.3 + (v % 3) * .2), T], [G.boite(.4, .45, .9, .32, .95, .5), T]);   // les taches
    L.push([G.boite(.7, .7, .7, 0, 1.25, 1.25), "vache"], [G.boite(.72, .32, .3, 0, 1.25, 1.62), "museau"], [G.cone(.08, .3, 5).rotateZ(.5).translate(-.3, 1.92, 1.2), "corne"], [G.cone(.08, .3, 5).rotateZ(-.5).translate(.3, 1.92, 1.2), "corne"]);
    L.push([G.boite(.2, .14, .3).rotateZ(.3).translate(-.43, 1.75, 1.15), T], [G.boite(.2, .14, .3).rotateZ(-.3).translate(.43, 1.75, 1.15), T]);   // les oreilles
    L.push([G.boule(.2, .45, 1.2, .6, 1, 0, -.2, 0), "museau"], [G.entre([0, 1.4, -1], [0, .7, -1.25], .04, .04, 4), "vache_t"], [G.boite(.12, .2, .12, 0, .62, -1.27), T]);
    return modele(L);
  }
  function mouton(v = 0) {   // un pavé de laine bouclée en gros flocons carrés, la tête et les pattes noires, les oreilles à l'horizontale
    const L = [[G.boite(.82, .62, 1.12, 0, .55, 0), "mouton", .9]];
    for (let i = 0; i < 10; i++) { const x = ((i % 3) - 1) * .3 + (h2(i, v) - .5) * .06, z = (Math.floor(i / 3) - 1.3) * .34, y = 1.12 + h2(v, i) * .06;   // les flocons du dos
      L.push([G.boite(.32, .2, .32).rotateY((h2(i + 5, v) - .5) * .6).translate(x, y, z), "mouton", .95]); }
    for (const s of [-1, 1]) for (let k = 0; k < 3; k++) L.push([G.boite(.16, .3, .3).rotateY((h2(k, v + s) - .5) * .4).translate(s * .42, .72 + (k % 2) * .1, -.35 + k * .35), "mouton", .9]);   // ceux des flancs
    L.push([G.boite(.32, .36, .4, 0, .82, .66), "mouton_t"], [G.boite(.36, .14, .22, 0, 1.14, .62), "mouton"],   // la tête, sa frange de laine
      [G.boite(.2, .07, .1, -.26, 1.0, .62), "mouton_t"], [G.boite(.2, .07, .1, .26, 1.0, .62), "mouton_t"],
      [G.boite(.06, .06, .02, -.08, 1.03, .865), "blanc"], [G.boite(.06, .06, .02, .08, 1.03, .865), "blanc"]);
    for (const [x, z] of [[-.25, .36], [.25, .36], [-.25, -.4], [.25, -.4]]) L.push([G.boite(.12, .36, .12, x, 0, z), "mouton_t"]);
    return modele(L);
  }
  function chien(assis = false) { const L = [[G.boite(.4, .38, .8, 0, .32, 0), "chien", .9], [G.boite(.42, .2, .4, 0, .52, .05), "chien2"], [G.boite(.36, .36, .4, 0, .62, .5), "chien"], [G.boite(.2, .18, .22, 0, .64, .78), "chien2"],
    [G.boite(.08, .08, .08, 0, .78, .9), "noir"], [G.boite(.1, .22, .16).rotateZ(.4).translate(-.17, .9, .45), "chien3"], [G.boite(.1, .22, .16).rotateZ(-.4).translate(.17, .9, .45), "chien3"],
    [G.entre([0, .55, -.38], [0, .95, -.6], .05, .03, 4), "chien"]];
    for (const [x, z] of [[-.13, .28], [.13, .28], [-.13, -.28], [.13, -.28]]) L.push([G.boite(.11, .34, .11, x, 0, z), "chien"]);
    return modele(L); }
  const chat = (v = 0) => { const c = v % 2 ? "chat_r" : "noir";
    return modele([[G.boite(.28, .26, .55, 0, .15, 0), c, .9], [G.boite(.26, .24, .24, 0, .38, .28), c], [G.cone(.06, .12, 4, .62, -.08, .28), c], [G.cone(.06, .12, 4, .62, .08, .28), c], [G.boite(.04, .04, .02, -.06, .43, .41), "chat_y"], [G.boite(.04, .04, .02, .06, .43, .41), "chat_y"],
      [G.entre([0, .3, -.27], [0, .65, -.42], .04, .03, 4), c]]); };
  const canard = () => modele([[G.boule(.32, .3, 1.2, .8, 1.5, 0, 0, 1), "canard", .9], [G.boule(.19, .62, 1, 1, 1, 0, .3, 1), "canard_t"], [G.cone(.08, .2, 5, 0, 0, 0).rotateX(PI / 2).translate(0, .6, .5), "bec"], [G.boule(.18, .38, 1.4, .5, 1, 0, -.4, 0), "canard_t"]]);
  const mouette = () => modele([[G.boule(.22, 0, 1, .8, 1.8, 0, 0, 0), "mouette"], [dehors(G.prisme([[0, 0], [1.1, .25], [1.0, .1]], -.18, .18)), "mouette_a"], [dehors(G.prisme([[0, 0], [-1.1, .25], [-1.0, .1]], -.18, .18)), "mouette_a"], [G.cone(.05, .15, 4, 0, 0, 0).rotateX(PI / 2).translate(0, 0, .45), "bec"]]);
  function montgolfiere() {   // un ballon à côtes de couleurs, la nacelle d'osier
    const L = [], C = ["rouge", "jaune", "bleu", "blanc", "orange", "turquoise"], prof = [[.1, 0], [2.2, 1.2], [4.6, 4.2], [5.6, 7.6], [5.0, 10.6], [3.0, 12.6], [.1, 13.2]];
    for (let i = 0; i < 12; i++) { const g = new THREE.LatheGeometry(prof.map(p => new THREE.Vector2(p[0], p[1])), 1, i / 12 * PI * 2, PI * 2 / 12); g.translate(0, 4, 0); L.push([g, C[i % C.length], 1]); }
    L.push([G.boite(1.5, 1.1, 1.5), "bois", .8], [G.boite(1.6, .15, 1.6, 0, 1.0, 0), "bois2"]);
    for (const [x, z] of [[-.7, -.7], [.7, -.7], [-.7, .7], [.7, .7]]) L.push([G.entre([x, 1.1, z], [x * .2, 4.1, z * .2], .03, .03, 3), "fer"]);
    return modele(L);
  }
  function moulin() {   // la tour du moulin, son chapeau ; les ailes sont un modèle à part, qui tourne
    const tour = modele([[G.cyl(2.8, 2.2, 8, 10), "mur_creme", .8], [G.cone(2.8, 2.6, 10, 8), "tuile"], [G.boite(1.1, 2.0, .4, 0, 0, 2.6), "porte2"], [G.boite(.8, 1.0, .3, 0, 4.5, 2.35), "vitre"]]);
    const L = [[G.cyl(.4, .4, .6, 8).rotateX(PI / 2), "fer"]];
    for (let i = 0; i < 4; i++) { const a = i * PI / 2, g = G.boite(1.4, 5.6, .1, 0, .5, 0); g.translate(.5, 0, 0).rotateZ(a); L.push([g, i % 2 ? "blanc" : "voile"]);
      const b = G.boite(.16, 6.2, .14, 0, 0, 0); b.rotateZ(a); L.push([b, "bois2"]); }
    return { tour, ailes: modele(L), hautAiles: 7.2 };
  }

  /* ---------- les vélos « fun » (posés, pas encore montés : la vraie version passera par velo.py) ---------- */
  function roue(L, x, y, z, R = .34, col = "roue") { L.push([G.anneau(R, .045, x, y, z, PI / 2, 16), col], [G.cyl(.05, .05, .12, 6).rotateZ(PI / 2).translate(x, y, z), "metal"]);
    for (let i = 0; i < 6; i++) { const a = i * PI / 6; L.push([G.entre([x, y + Math.sin(a) * R, z + Math.cos(a) * R], [x, y - Math.sin(a) * R, z - Math.cos(a) * R], .012, .012, 3), "rayon"]); } }
  function hollandais(col = "turquoise") {   // cadre ouvert, guidon haut, panier fleuri, garde-boue, carter
    const L = [], yR = .36, za = .55, zr = -.55;
    roue(L, 0, yR, za); roue(L, 0, yR, zr);
    const P = { pedal: [0, .32, -.05], selle: [0, .98, -.3], douille: [0, .95, .42], guid: [0, 1.15, .32] };
    L.push([G.entre(P.pedal, [0, .9, .38], .035, .035, 6), col], [G.entre(P.pedal, P.selle, .035, .035, 6), col], [G.entre(P.pedal, [0, yR, zr], .025, .025, 5), col],
      [G.entre(P.selle, [0, yR, zr], .022, .022, 5), col], [G.entre([0, .9, .38], [0, yR, za], .03, .03, 5), col], [G.entre(P.douille, P.guid, .03, .03, 5), col]);
    L.push([G.entre([-.32, 1.18, .2], [.32, 1.18, .2], .02, .02, 5), "metal"], [G.entre([-.32, 1.18, .2], [-.3, 1.15, .32], .02, .02, 5), "metal"], [G.entre([.32, 1.18, .2], [.3, 1.15, .32], .02, .02, 5), "metal"]);
    L.push([G.boite(.2, .07, .3, 0, .98, -.32), "bois2"], [G.boite(.4, .3, .32, 0, .85, .72), "bois", 1], [G.boule(.12, 1.16, 1, 1, 1, -.1, .72, 0), "fleur_r"], [G.boule(.12, 1.18, 1, 1, 1, .1, .7, 0), "fleur_j"], [G.boule(.1, 1.14, 1, 1, 1, 0, .8, 0), "fleur_m"]);
    L.push([G.boite(.05, .12, .5, .06, .3, -.3), col]);   // le carter
    for (const z of [za, zr]) { const g = new THREE.TorusGeometry(.4, .03, 3, 10, PI * .8).rotateY(PI / 2).rotateX(PI * .1).translate(0, yR, z); L.push([g, col]); }
    return modele(L);
  }
  function cargo() {   // le vélo cargo : une caisse devant, et le chien dedans qui regarde la route
    const L = [], yR = .3;
    roue(L, 0, yR, 1.15, .26); roue(L, 0, .36, -.6);
    L.push([G.entre([0, .3, -.05], [0, .32, 1.15], .04, .04, 6), "orange"], [G.entre([0, .3, -.05], [0, .98, -.35], .035, .035, 6), "orange"], [G.entre([0, .3, -.05], [0, .36, -.6], .03, .03, 5), "orange"],
      [G.entre([0, .98, -.35], [0, .36, -.6], .025, .025, 5), "orange"], [G.entre([0, .32, .2], [0, 1.1, .1], .035, .035, 5), "orange"], [G.entre([-.3, 1.12, .05], [.3, 1.12, .05], .02, .02, 5), "metal"]);
    L.push([G.boite(.22, .07, .3, 0, .98, -.36), "noir"], [G.boite(.7, .45, .75, 0, .42, .62), "bois", .9], [G.boite(.72, .08, .77, 0, .87, .62), "bois2"]);
    const ch = chien(); for (const pc of ch.pieces) { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(Float32Array.from(pc.a), 3)); g.scale(.8, .8, .8).translate(0, .62, .55); L.push([g, pc.col]); }
    return modele(L);
  }
  function tandem() {
    const L = [], yR = .36; roue(L, 0, yR, .95); roue(L, 0, yR, -.95);
    const col = "rouge";
    for (const z of [.25, -.55]) L.push([G.entre([0, .32, z], [0, .98, z - .25], .03, .03, 5), col], [G.boite(.2, .07, .3, 0, .98, z - .27), "noir"]);
    L.push([G.entre([0, .32, .25], [0, .32, -.55], .03, .03, 5), col], [G.entre([0, .95, 0], [0, .95, -.8], .03, .03, 5), col], [G.entre([0, .95, 0], [0, .9, .75], .03, .03, 5), col],
      [G.entre([0, .9, .75], [0, yR, .95], .03, .03, 5), col], [G.entre([0, .32, -.55], [0, yR, -.95], .025, .025, 5), col], [G.entre([0, .95, -.8], [0, yR, -.95], .022, .022, 5), col],
      [G.entre([0, .32, .25], [0, .9, .75], .03, .03, 5), col], [G.entre([0, .9, .75], [0, 1.08, .7], .03, .03, 5), col], [G.entre([-.25, 1.08, .65], [.25, 1.08, .65], .02, .02, 5), "metal"],
      [G.entre([0, .95, -.05], [0, 1.05, .0], .03, .03, 5), col], [G.entre([-.2, 1.05, -.02], [.2, 1.05, -.02], .02, .02, 5), "metal"]);
    return modele(L);
  }

  return {
    maison, tourRonde, boulangerie, velociste, guinguette, lampadaire, banc, boiteLettres, fontaine, panneauVillage,
    chene, erable, pinParasol, sapin, cypres, olivier, saulePleureur, pinMer, topiaire, palmier, buisson, haie,
    platane, automne, peuplier, pommier, bouleau,
    rocher, orgues, cascade, montagne, roseaux, nenuphars, botteFoin, tournesols, massif,
    phare, cabine, peniche, barque, parasol,
    vache, mouton, chien, canard, mouette, chat, montgolfiere, moulin,
    hollandais, cargo, tandem,
  };
})();
