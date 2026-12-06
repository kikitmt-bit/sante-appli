/* ============ la douane du décor (7/12, plan Pathetico, lot 1) : chaque objet tient-il debout ? ============ */
// Collé à la place de controle.js (outils/douane.py). Le décor est posé comme dans le jeu ; chaque objet posé est repéré dans la géométrie
// (OBJETS enveloppé : de quel sommet à quel sommet il a écrit), puis on cherche :
//  - les faces superposées : deux triangles du même objet dans le même plan (à 5 mm près) qui se recouvrent sur plus de 2 cm × 2 cm et ne
//    sont pas dessinés pareil (couleur, éclairage ou côté). À l'écran, ils se battent : un volet, un balcon, une vitre qui scintille en roulant ;
//  - les objets qui flottent (MONDE.poses : flotte, mesuré par decor.js).
// Il écrit une ligne « DOUANE {…} ».
(() => {
  const INST = []; let prof = 0;
  for (const k of Object.keys(OBJETS)) {
    const f = OBJETS[k]; if (typeof f !== "function") continue;
    OBJETS[k] = function (F, o) {
      const dehors = prof++ === 0 && F && F.p, a = dehors ? F.p.length : 0;
      try { return f.apply(this, arguments); }
      finally { prof--; if (dehors && F.p.length > a) INST.push({nom: k, F, a, b: F.p.length, x: F.ox, z: F.oz, s: o && o._s}); }
    };
  }
  const t0 = Date.now(); poserDecor();
  const MAX_PAR_OBJET = +(PARAMS.get("douane_max") || 6), parNom = {};
  for (const I of INST) (parNom[I.nom] = parNom[I.nom] || []).push(I);
  const aire2 = P => { let s = 0; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length]; s += p[0] * q[1] - q[0] * p[1]; } return Math.abs(s) / 2; };
  const couper = (P, a, b) => {   // garder la partie du polygone P à gauche de a → b
    const o = [], cote = p => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
    for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length], cp = cote(p), cq = cote(q);
      if (cp >= 0) o.push(p); if ((cp >= 0) !== (cq >= 0)) { const t = cp / (cp - cq); o.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } }
    return o; };
  const recouvre = (A, B) => { let P = A; const sens = aire2s(B) > 0 ? 1 : -1; for (let i = 0; i < 3 && P.length; i++) { const a = B[i], b = B[(i + 1) % 3]; P = sens > 0 ? couper(P, a, b) : couper(P, b, a); } return P.length > 2 ? aire2(P) : 0; };
  const aire2s = P => (P[1][0] - P[0][0]) * (P[2][1] - P[0][1]) - (P[2][0] - P[0][0]) * (P[1][1] - P[0][1]);
  const rapport = {}; let conflits = 0, objetsVus = 0;
  for (const [nom, L] of Object.entries(parNom)) {
    const choisis = L.length <= MAX_PAR_OBJET ? L : Array.from({length: MAX_PAR_OBJET}, (_, i) => L[Math.floor(i * L.length / MAX_PAR_OBJET)]);
    let n = 0, pire = null;
    for (const I of choisis) {
      objetsVus++; const p = I.F.p, c = I.F.c, nn = I.F.n, T = [], seaux = new Map();
      for (let v = I.a; v + 9 <= I.b; v += 9) {
        const A = [p[v], p[v + 1], p[v + 2]], B = [p[v + 3], p[v + 4], p[v + 5]], C = [p[v + 6], p[v + 7], p[v + 8]];
        const u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], w = [C[0] - A[0], C[1] - A[1], C[2] - A[2]];
        let N = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; const l = Math.hypot(N[0], N[1], N[2]); if (l < 2e-5) continue;
        N = N.map(x => x / l); const m = [0, 1, 2].reduce((a, b) => Math.abs(N[b]) > Math.abs(N[a]) ? b : a, 0); if (N[m] < 0) N = N.map(x => -x);
        const d = N[0] * A[0] + N[1] * A[1] + N[2] * A[2];
        // une base du plan, pour passer en 2D
        const e1 = m === 1 ? [1, 0, 0] : [0, 1, 0], b1 = [e1[1] * N[2] - e1[2] * N[1], e1[2] * N[0] - e1[0] * N[2], e1[0] * N[1] - e1[1] * N[0]], lb = Math.hypot(...b1), U = b1.map(x => x / lb), V = [N[1] * U[2] - N[2] * U[1], N[2] * U[0] - N[0] * U[2], N[0] * U[1] - N[1] * U[0]];
        const en2 = P => [P[0] * U[0] + P[1] * U[1] + P[2] * U[2], P[0] * V[0] + P[1] * V[1] + P[2] * V[2]];
        const k = T.length, ci = v / 3 * 3; T.push({N, d, P: [en2(A), en2(B), en2(C)], col: [c[ci], c[ci + 1], c[ci + 2]], sn: [nn[ci], nn[ci + 1], nn[ci + 2]], m: I.F.m[v / 3], A, Q: [A, B, C]});
        const cle = m + ",0,0," + Math.round(d * 20);
        (seaux.get(cle) || seaux.set(cle, []).get(cle)).push(k);
      }
      const vus = new Set();
      for (const [cle, L1] of seaux) {
        const [a, b, cc, dd] = cle.split(",").map(Number), L2 = [];
        for (const e of [-1, 0, 1]) { const q = seaux.get(a + "," + b + "," + cc + "," + (dd + e)); if (q) L2.push(...q); }
        for (const i of L1) for (const j of L2) {
          if (j <= i || vus.has(i * 1e6 + j)) continue; vus.add(i * 1e6 + j);
          const s = T[i], t = T[j]; if (Math.abs(s.N[0] * t.N[0] + s.N[1] * t.N[1] + s.N[2] * t.N[2]) < .9995 || Math.abs(s.d - t.d) > .05) continue;
          if (t.Q.some(q => Math.abs(s.N[0] * q[0] + s.N[1] * q[1] + s.N[2] * q[2] - s.d) > .005) || s.Q.some(q => Math.abs(t.N[0] * q[0] + t.N[1] * q[1] + t.N[2] * q[2] - t.d) > .005)) continue;   // chaque coin de l'un à moins de 5 mm du plan de l'autre
          const pareil = Math.abs(s.col[0] - t.col[0]) + Math.abs(s.col[1] - t.col[1]) + Math.abs(s.col[2] - t.col[2]) < .03 && s.sn[0] * t.sn[0] + s.sn[1] * t.sn[1] + s.sn[2] * t.sn[2] > .99 && s.m === t.m;
          if (pareil) continue;
          // dos à dos (l'une regarde en haut, l'autre en bas) : deux volumes qui se touchent (bûches empilées, parapet posé sur le tablier).
          // La partie commune est prise entre les deux volumes, donc invisible : ce n'est pas un scintillement
          if (s.sn[0] * t.sn[0] + s.sn[1] * t.sn[1] + s.sn[2] * t.sn[2] < -.5) continue;
          const ar = recouvre(s.P, t.P); if (ar < 4e-4) continue;
          n++; conflits++; if (PARAMS.get("douane_detail") === nom && n <= 12) console.log("PAIRE " + JSON.stringify({aire: +ar.toFixed(4), a: s.A.map(x => +x.toFixed(2)), N: s.N.map(x => +x.toFixed(2)), ca: s.col.map(x => +x.toFixed(2)), cb: t.col.map(x => +x.toFixed(2)), sa: s.sn.map(x => +x.toFixed(2)), sb: t.sn.map(x => +x.toFixed(2)), ma: s.m, mb: t.m, d: +(s.d - t.d).toFixed(4), Pa: s.P.map(q => q.map(x => +x.toFixed(2))), Pb: t.P.map(q => q.map(x => +x.toFixed(2)))})); if (!pire || ar > pire.aire) pire = {aire: +ar.toFixed(4), ou: s.A.map(x => +x.toFixed(2)), s: I.s === undefined ? null : Math.round(I.s)};
        }
      }
    }
    const flottent = MONDE.poses.filter(q => q.nom === nom && q.flotte > .15).length;
    if (n || flottent) rapport[nom] = {poses: L.length, vus: choisis.length, superposees: n, flottent, pire};
  }
  const flottants = MONDE.poses.filter(q => q.flotte > .15).length;
  console.log("DOUANE " + JSON.stringify({niveau: NIVEAU.id, objets: objetsVus, recettes: Object.keys(parNom).length, conflits, flottants, ms: Date.now() - t0, rapport}));
})();
