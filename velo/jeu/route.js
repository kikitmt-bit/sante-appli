/* velo/jeu/route.js — la route d'Échappée Belle (6/12, la Promenade, lot 1).
   Un parcours = des points de passage (x, z) en mètres, et un relief (une fonction x, z → hauteur). La route passe en courbe douce par les
   points ; son profil suit le relief, lissé, sans jamais dépasser une pente maximale ; le terrain se raccorde à la route en douceur
   (talus et bas-côtés). Tout est échantillonné au mètre : Route.at(s) donne la position, la direction, la pente et la courbure au mètre s.
   Le dessin passe par le style BD pop (velo/jeu/pop.js) : le sol en une nappe aux sommets partagés, la chaussée en bandes de 2 m.
   three.js r128 (script classique). Tout est dans window.Route. */
"use strict";
window.Route = (function () {
  const { sst, mix, mixc, mulc, fbm, bruit, h2, PAL } = Pop;

  /* une courbe de Catmull-Rom centripète par les points (pas de boucle ni de pointe, même avec des points inégalement espacés) */
  function courbe(pts, pas = .25) {
    const P = [pts[0].map((v, k) => 2 * v - pts[1][k]), ...pts, pts[pts.length - 1].map((v, k) => 2 * v - pts[pts.length - 2][k])], L = [];
    const tj = (a, b) => Math.pow(Math.hypot(b[0] - a[0], b[1] - a[1]), .5) || 1e-4;
    for (let i = 1; i < P.length - 2; i++) {
      const [p0, p1, p2, p3] = [P[i - 1], P[i], P[i + 1], P[i + 2]], t1 = tj(p0, p1), t2 = t1 + tj(p1, p2), t3 = t2 + tj(p2, p3);
      const n = Math.max(2, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / pas));
      for (let k = 0; k < n; k++) { const t = t1 + (t2 - t1) * k / n, q = [];
        for (let c = 0; c < 2; c++) {
          const a1 = (t1 - t) / t1 * p0[c] + t / t1 * p1[c], a2 = (t2 - t) / (t2 - t1) * p1[c] + (t - t1) / (t2 - t1) * p2[c], a3 = (t3 - t) / (t3 - t2) * p2[c] + (t - t2) / (t3 - t2) * p3[c];
          const b1 = (t2 - t) / t2 * a1 + t / t2 * a2, b2 = (t3 - t) / (t3 - t1) * a2 + (t - t1) / (t3 - t1) * a3;
          q.push((t2 - t) / (t2 - t1) * b1 + (t - t1) / (t2 - t1) * b2); }
        L.push(q); }
    }
    L.push(pts[pts.length - 1].slice()); return L;
  }

  /* construire : o = { points: [[x, z], …], relief(x, z), penteMax (0,08), lissage (m), largeur (demi-chaussée, 3 m) } */
  function construire(o) {
    const brut = courbe(o.points), X = [], Z = [];
    let acc = 0, cible = 0;
    for (let i = 1; i < brut.length; i++) { const a = brut[i - 1], b = brut[i], d = Math.hypot(b[0] - a[0], b[1] - a[1]); if (d < 1e-9) continue;
      while (cible <= acc + d) { const t = (cible - acc) / d; X.push(mix(a[0], b[0], t)); Z.push(mix(a[1], b[1], t)); cible += 1; } acc += d; }
    const N = X.length, TX = new Float32Array(N), TZ = new Float32Array(N), Y = new Float32Array(N), PENTE = new Float32Array(N), COURBURE = new Float32Array(N);
    for (let i = 0; i < N; i++) { const a = Math.max(0, i - 2), b = Math.min(N - 1, i + 2), dx = X[b] - X[a], dz = Z[b] - Z[a], n = Math.hypot(dx, dz) || 1; TX[i] = dx / n; TZ[i] = dz / n; }
    for (let i = 0; i < N; i++) { const a = Math.max(0, i - 6), b = Math.min(N - 1, i + 6);   // la courbure (rad/m), positive quand la route tourne à gauche
      const ca = Math.atan2(TX[a], TZ[a]), cb = Math.atan2(TX[b], TZ[b]); let d = cb - ca; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; COURBURE[i] = d / Math.max(1, b - a); }
    // le profil : le relief sous la route, lissé sur ±lissage mètres (moyenne glissante, deux passes), puis la pente bornée dans les deux sens
    const relief = o.relief || (() => 0), R = o.lissage || 45, brutY = Float32Array.from({ length: N }, (_, i) => relief(X[i], Z[i]));
    let tmp = brutY;
    for (let passe = 0; passe < 2; passe++) { const out = new Float32Array(N); let s = 0, n = 0;
      for (let i = -R; i < N; i++) { const ajout = i + R, retrait = i - R - 1; if (ajout < N) { s += tmp[ajout]; n++; } if (retrait >= 0) { s -= tmp[retrait]; n--; } if (i >= 0) out[i] = s / n; }
      tmp = out; }
    Y.set(tmp);
    const pm = o.penteMax || .08;
    for (let k = 0; k < 3; k++) { for (let i = 1; i < N; i++) Y[i] = Math.min(Y[i - 1] + pm, Math.max(Y[i - 1] - pm, Y[i])); for (let i = N - 2; i >= 0; i--) Y[i] = Math.min(Y[i + 1] + pm, Math.max(Y[i + 1] - pm, Y[i])); }
    for (let i = 0; i < N; i++) { const a = Math.max(0, i - 4), b = Math.min(N - 1, i + 4); PENTE[i] = (Y[b] - Y[a]) / Math.max(1, b - a); }

    // la grille des mètres de route, pour trouver vite le mètre le plus proche d'un point
    const GR = 16, grille = new Map();
    for (let i = 0; i < N; i++) { const k = Math.floor(X[i] / GR) + "," + Math.floor(Z[i] / GR); let L = grille.get(k); if (!L) grille.set(k, L = []); L.push(i); }
    function proche(x, z, portee = 3) {
      const cx = Math.floor(x / GR), cz = Math.floor(z / GR); let best = Infinity, bi = -1;
      for (let a = -portee; a <= portee; a++) for (let b = -portee; b <= portee; b++) { const L = grille.get((cx + a) + "," + (cz + b)); if (!L) continue;
        for (const i of L) { const d = (X[i] - x) ** 2 + (Z[i] - z) ** 2; if (d < best) { best = d; bi = i; } } }
      if (bi < 0) return { d: Infinity, i: -1, y: 0, cote: 0 };
      return { d: Math.sqrt(best), i: bi, y: Y[bi], cote: Math.sign((x - X[bi]) * -TZ[bi] + (z - Z[bi]) * TX[bi]) };   // cote : +1 à droite de la route, −1 à gauche
    }
    const W = o.largeur || 3, ADOU = o.adoucir || 22;
    // le sol : la route (un peu en dessous de la chaussée) près d'elle, le relief au loin, un raccord doux entre les deux
    function hSol(x, z) { const r = proche(x, z, 3), h = relief(x, z); if (r.d > ADOU + 1) return h; return mix(r.y - .25, h, sst(W + 2.2, ADOU, r.d)); }
    function at(s) { const i = Math.max(0, Math.min(N - 1, Math.floor(s))), j = Math.min(N - 1, i + 1), t = Math.max(0, Math.min(1, s - i));
      return { x: mix(X[i], X[j], t), y: mix(Y[i], Y[j], t), z: mix(Z[i], Z[j], t), tx: mix(TX[i], TX[j], t), tz: mix(TZ[i], TZ[j], t), pente: mix(PENTE[i], PENTE[j], t), courbure: mix(COURBURE[i], COURBURE[j], t) }; }
    const bornes = { x0: Math.min(...X), x1: Math.max(...X), z0: Math.min(...Z), z1: Math.max(...Z) };
    return { N, longueur: N - 1, X, Z, Y, TX, TZ, PENTE, COURBURE, proche, hSol, relief, at, W, bornes,
      denivele: (() => { let d = 0; for (let i = 1; i < N; i++) d += Math.max(0, Y[i] - Y[i - 1]); return d; })() };
  }

  /* le sol : une nappe (sommets partagés) sur tout le rectangle du parcours plus une marge ; couleur(x, z, r) où r = proche(x, z) */
  function sol(R, scene, couleur, o = {}) {
    const m = o.marge || 260, pas = o.pas || 6, b = R.bornes;
    const g = Pop.nappe(b.x0 - m, b.z0 - m, b.x1 + m, b.z1 + m, pas, R.hSol, (x, z) => couleur(x, z, R.proche(x, z, 2)), null, o.encre == null ? .5 : o.encre);
    scene.add(g); return g;
  }
  async function solEnPas(R, scene, couleur, o = {}, pause) {   // (6/12) le même, en rendant la main (barre de chargement)
    const m = o.marge || 260, pas = o.pas || 6, b = R.bornes;
    const g = await Pop.nappeEnPas(pause, b.x0 - m, b.z0 - m, b.x1 + m, b.z1 + m, pas, R.hSol, (x, z) => couleur(x, z, R.proche(x, z, 2)), null, o.encre == null ? .5 : o.encre);
    scene.add(g); return g;
  }

  /* la chaussée : bandes de 2 m ; profil en travers (bas-côté, accotement de gravier, enrobé), rives blanches continues, axe jaune en tirets ;
     o.profil(s) peut changer le décor d'un tronçon (« ville » : trottoirs et bordures) */
  function chaussee(R, o = {}) {
    const W = R.W, lc = o.ligne || "ligne_blanche", la = o.axe || "ligne";
    const PROF = {
      campagne: [[-W - 3.5, -.9, "herbe2"], [-W - 1.3, -.12, "herbe2"], [-W - .55, -.02, "gravier"], [-W, .03, "route"], [W, .03, "route"], [W + .55, -.02, "gravier"], [W + 1.3, -.12, "herbe2"], [W + 3.5, -.9, "herbe2"]],
      ville: [[-W - 5.6, .16, "trottoir"], [-W - .25, .16, "trottoir"], [-W - .25, .03, "bordure"], [-W, .03, "route"], [W, .03, "route"], [W + .25, .03, "bordure"], [W + .25, .16, "bordure"], [W + 5.6, .16, "trottoir"]],
    };
    const profil = o.profil || (() => "campagne");
    for (let i0 = 0; i0 < R.N - 2; i0 += 2) {
      const A = R.at(i0), B = R.at(i0 + 2), nA = [-A.tz, A.tx], nB = [-B.tz, B.tx], P = PROF[profil(i0)], tache = .96 + .06 * h2(i0 >> 3, 77);
      const pt = (p, n, off, h) => [p.x + n[0] * off, p.y + h, p.z + n[1] * off];
      for (let k = 0; k < P.length - 1; k++) {
        const [o0, h0, t0] = P[k], [o1, h1] = P[k + 1];
        Pop.quad(pt(A, nA, o0, h0), pt(A, nA, o1, h1), pt(B, nB, o1, h1), pt(B, nB, o0, h0), t0 === "route" ? mulc(Pop.coul("route"), tache) : t0, 1, false, t0 === "route" ? .25 : .45);
      }
      const bande = (off, w, col) => Pop.quad(pt(A, nA, off - w, .055), pt(A, nA, off + w, .055), pt(B, nB, off + w, .055), pt(B, nB, off - w, .055), col, 1, true, 0);
      bande(-W + .2, .07, lc); bande(W - .2, .07, lc);
      if (i0 % 12 < 4) bande(0, .07, la);
    }
  }

  return { construire, sol, solEnPas, chaussee, courbe };
})();
