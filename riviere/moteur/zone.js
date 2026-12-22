/* ============ la zone : une ville libre, posée dans le monde (rues courbes, en diagonale, en pente) ============ */
// (24/11, étape 13 du plan) « plan » (plan.js) dessinait une ville plate, à angles droits, qui prenait tout le circuit. Ici, "zone" dans un niveau décrit
// des VOIES, chacune une courbe quelconque, à la hauteur qu'on veut. Le sol n'est jamais assemblé morceau par morceau : en chaque point, on mesure la
// distance à chaque voie, et cette distance dit ce qu'il y a sous les pieds (chaussée, trottoir, pavés, allée, jardin). Aucune jointure ne peut s'ouvrir.
// La hauteur du sol, elle, est votée par les voies voisines : une rue est toujours plate en travers, deux rues qui se croisent se rejoignent en douceur.
// La zone (mètres, x vers la droite, z vers le bas ; le départ du parcours est en 0, 0 et regarde vers -z) :
//   graine · voies: [{id, nom, sol: "chaussee" (défaut) | "paves" (une ruelle) | "sable" (une allée) | "terre" (un chemin de campagne, étape 14), l: la largeur, t: ses trottoirs (3 m ; 0 sans chaussée),
//     pts: [{x, z, r: l'arrondi, y: la hauteur}, …], g, d: ce qui borde chaque côté (zone_plan.js)}] · places: [{nom, pts: [{x, z, r}], …}]
//   (étape 14) nature: [{genre: "foret" | "clairiere" | "pre" | "verger" | "potagers", nom, pts: [{x, z, r}]}] : ce qu'il y a autour des chemins (zone_plan.js) ; la dernière écrite l'emporte
//   (étape 15, à vélo) velo: true : on roule sur la chaussée. rc : l'arrondi des coins (6 m) · d'une voie : t: 0 = une route de campagne (ni trottoir ni bordure, un accotement), piste: {b, l} = de chaque
//     côté une bande plantée de b mètres puis une piste cyclable de l mètres, traces: true = un chemin carrossable (l'herbe au milieu) · bateaux: [{v, s0, s1, raison}] : la chaussée monte au niveau du trottoir
//   (étape 15, lot 2, l'eau) eaux: [{id, nom, y: la hauteur de l'eau, l: sa largeur, pts: [{x, z, r, l: la largeur ici}], g, d: ses berges (d : à droite du fil de l'eau) [{a, b, style: "quai" (un mur droit) | "talus"
//     (défaut : le sol descend jusque dans l'eau), prom: la largeur de la promenade sablée au bord d'un quai, garde: "fer" | "muret", arbres: l'essence}]}]. Une voie qui passe au-dessus de l'eau est un pont, sans rien
//     dire de plus : le sol y est le tablier, l'eau continue dessous. sol "cyclable" d'une voie : une piste cyclable à elle seule (le long de l'eau)
//   (étape 15, lot 3, le rameur) rame: true : on rame SUR l'eau (avec les mêmes voies qu'à vélo autour). Plusieurs eaux qui se touchent n'en font qu'une, l'angle de leur jonction arrondi (rj : 5 m) ; toutes à la même hauteur.
//     D'une eau : courant (m/s, + : dans son sens). D'une berge : tal: la largeur d'un talus (m) ; voir zone_rame.js
//   Une hauteur donnée à un point vaut pour lui ; entre deux, la pente est douce. Là où une voie en croise une autre écrite avant elle, elle prend sa hauteur.
// Ce fichier ne connaît pas la piste (c'est elle qui se pose sur la zone : piste.js) et ne dessine rien : il se contrôle sans navigateur.

/* une ligne brisée aux coins arrondis → ses points, tous les « pas » mètres : {pts: [[x, z], …], s: [la distance depuis le début], som: [la distance de chaque sommet]} */
function courbeZone(pts, pas = 1, nom = "") {
  const o = [], som = [0], n = pts.length; let dx = pts[0].x, dz = pts[0].z; o.push([dx, dz]);
  const droit = (x, z) => { const l = Math.hypot(x - dx, z - dz), k = Math.max(1, Math.round(l / pas)); if (l > 1e-6) for (let t = 1; t <= k; t++) o.push([lerp(dx, x, t / k), lerp(dz, z, t / k)]); dx = x; dz = z; };
  for (let i = 1; i < n - 1; i++) {
    const A = pts[i - 1], B = pts[i], C = pts[i + 1], la = Math.hypot(B.x - A.x, B.z - A.z), lc = Math.hypot(C.x - B.x, C.z - B.z), ux = (B.x - A.x) / la, uz = (B.z - A.z) / la, vx = (C.x - B.x) / lc, vz = (C.z - B.z) / lc;
    const th = Math.atan2(ux * vz - uz * vx, ux * vx + uz * vz), r = B.r || 4, d = r * Math.tan(Math.abs(th) / 2);
    if (Math.abs(th) < .005) { droit(B.x, B.z); som.push(o.length - 1); continue; }
    if ((B.x - ux * d - dx) * ux + (B.z - uz * d - dz) * uz < -.02 || d > lc + .02) throw new Error("« " + nom + " » : l'arrondi du point " + i + " (" + r + " m) n'a pas la place.");
    droit(B.x - ux * d, B.z - uz * d);
    const sg = Math.sign(th), cx = dx - uz * r * sg, cz = dz + ux * r * sg, a0 = Math.atan2(dz - cz, dx - cx), k = Math.max(2, Math.round(r * Math.abs(th) / pas)), i0 = o.length - 1;
    for (let t = 1; t <= k; t++) o.push([cx + Math.cos(a0 + th * t / k) * r, cz + Math.sin(a0 + th * t / k) * r]);
    som.push(i0 + Math.round(k / 2)); dx = B.x + vx * d; dz = B.z + vz * d;
  }
  droit(pts[n - 1].x, pts[n - 1].z); som.push(o.length - 1);
  const s = [0]; for (let i = 1; i < o.length; i++) s.push(s[i - 1] + Math.hypot(o[i][0] - o[i - 1][0], o[i][1] - o[i - 1][1]));
  return {pts: o, s, som: som.map(i => s[i])};
}
/* une courbe douce par des hauteurs données (jamais au-delà d'elles) : C = [[s, y], …] triés ; doux : [au début, à la fin], la rue y rejoint une autre : elle part presque à plat */
function profilZone(C, doux = [false, false]) {
  if (!C.length) return () => 0; if (C.length === 1) return () => C[0][1];
  const n = C.length, p = [], m = new Array(n); for (let i = 0; i + 1 < n; i++) p.push((C[i + 1][1] - C[i][1]) / (C[i + 1][0] - C[i][0]));
  m[0] = p[0] * (doux[0] ? .3 : 1); m[n - 1] = p[n - 2] * (doux[1] ? .3 : 1); for (let i = 1; i < n - 1; i++) m[i] = p[i - 1] * p[i] <= 0 ? 0 : 2 * p[i - 1] * p[i] / (p[i - 1] + p[i]);
  return s => {
    if (s <= C[0][0]) return C[0][1]; if (s >= C[n - 1][0]) return C[n - 1][1];
    let i = 0; while (s > C[i + 1][0]) i++; const h = C[i + 1][0] - C[i][0], u = (s - C[i][0]) / h, u2 = u * u, u3 = u2 * u;
    return (2 * u3 - 3 * u2 + 1) * C[i][1] + (u3 - 2 * u2 + u) * h * m[i] + (3 * u2 - 2 * u3) * C[i + 1][1] + (u3 - u2) * h * m[i + 1]; };
}
const unionRonde = (a, b, r) => Math.max(r, Math.min(a, b)) - Math.hypot(Math.max(r - a, 0), Math.max(r - b, 0));   // deux distances réunies, l'angle rentrant arrondi (le coin d'un trottoir)

/* (9/12, scène pilote de Pathetico, ?sols=1) l'accotement d'une route de campagne : de 20 cm à 1,4 m, il s'élargit et se resserre en douceur
   (une onde de ~100 m) au lieu d'un ruban de 30 cm partout pareil ; sans ?sols=1 (et sans navigateur) : 30 cm, comme avant */
const SOLS_PILOTE = typeof PARAMS !== "undefined" && PARAMS.get("sols") === "1";
const ACCOT = SOLS_PILOTE ? (x, z) => .2 + 1.2 * Math.max(0, Math.sin(x * .061 + Math.sin(z * .043) * 2.1) * Math.sin(z * .057 + x * .021 + 1.3)) : () => .3;
/* (9/12, Pathetico monde : le monde nu, étape 2) le genre d'une route de campagne (une voie à "genre", sans trottoir ; les autres voies ne changent pas) :
   "principale" : large, lisse, ligne pointillée (zone_mailles.js), un accotement de gravier de 35 cm à 1,2 m ; "petite" : la départementale, ses bords
   grignotés (jusqu'à 40 cm de goudron en moins, par endroits), un accotement de 15 à 70 cm, plus d'herbe dedans, des plaques de goudron reprises.
   Le gravier n'est plus de la terre (D.c le compte toujours, pour ce qu'on pose ; D.ct : la terre seule, D.r : le gravier seul). D'un chemin de terre :
   lt = la largeur où l'on voit la terre (l reste celle du chemin pour le parcours) ; traces : deux traces de roues, l'herbe au milieu. */
/* (Kiki, 9/12 : le bord de la grande route « parfait à 95 % » : seules les routes à trottoir sont droites) la principale perd au plus 11 cm, en ondulations lentes */
const GRIGNOTE = (v, x, z) => (typeof col20Actif==="function" && col20Actif()) ? .075+.22*(bruit(x/29+5,z/33)-.5)+.086*bruit(x/5,z/5)+.037*bruit(x/1.9,z/2.1) : v.genre === "petite" ? .3 * bruit(x / 1.7 + v.k * 13.1, z / 1.7 + 5) + .1 * bruit(x / 3.3 + 2, z / 3.3 + v.k * 7.7)
  : .08 * bruit(x / 2.6 + v.k * 13.1, z / 2.6 + 5) + .03 * bruit(x / .9 + 2, z / .9 + v.k * 7.7);
/* (Kiki, 9/12 : sur la petite route, des plaques grises détachées, « certaines carrées ») le bord d'une petite route ne descend plus sous 30 cm : il est continu */
const ZONE_BD = () => typeof PARAMS !== "undefined" && PARAMS.get("monde") === "bd";   // (?monde=bd, decor.js)
const ACCOT_GENRE = (v, x, z) => (typeof col20Actif==="function" && col20Actif()) ? .18+.31*bruit(x/9+3,z/8)+.11*bruit(x/2,z/2) : v.genre === "petite" ? .3 + .3 * bruit(x / 7 + v.k * 3.1, z / 7 + 4) : .35 + .85 * bruit(x / 11 + 3, z / 11 + v.k * 2.3);
const ZONE = (() => {
  const z0 = NIVEAU.zone; if (!z0) return null;
  const RAME = !!z0.rame, VEL = !!z0.velo || RAME, RJ = z0.rj || 5, RC = z0.rc || 3, RT = VEL ? Math.max(.4, RC - 3.5) : .4, MARGE_Z = z0.marge || 46;   // l'arrondi d'une bordure à un coin de rue ; ce que la zone garde autour de ses rues (parcelles, jardins, arbres)
  const voies = z0.voies.map((v, k) => {
    const sol = v.sol || "chaussee", c = courbeZone(v.pts, 1, v.nom || v.id);
    return Object.assign({}, v, {k, sol, l: v.l || (sol === "chaussee" ? 6.2 : sol === "terre" ? 2.4 : sol === "cyclable" ? 2.6 : 2.8), t: sol === "chaussee" ? (v.piste ? v.piste.b + v.piste.l + 2.7 : v.t === undefined ? 3 : v.t) : 0, P: c.pts, S: c.s, som: c.som, L: c.s[c.s.length - 1], n: c.pts.length});
  });
  /* (12/12, Bulle, lot 2 ; Kiki : au col, « un renfoncement avant le virage, là où deux voies se raccordent bout à bout en angle ») deux voies du même sol
     dont les bouts se touchent, seules à cet endroit, et qui font un angle (12° ou plus) : la courbe de rayonBout (outils.js) les relie. Chacune garde ses
     points et sa hauteur au raccord ; son bout recule jusqu'au début de la courbe, puis en suit la moitié : elles se rejoignent au milieu de l'arc, dans
     le même axe, et n'en font qu'une (paires, plus bas). jeu/villes.js (cheminDeZone) fait tourner le parcours sur le même rayon. Pas pour le rameur. */
  if (VEL && !RAME) { const bouts = []; for (const v of voies) for (const fin of [0, 1]) bouts.push({v, fin, x: v.pts[fin ? v.pts.length - 1 : 0].x, z: v.pts[fin ? v.pts.length - 1 : 0].z});
    for (const a of bouts) for (const b of bouts) { if (a.v.k >= b.v.k || a.v.sol !== b.v.sol || Math.hypot(a.x - b.x, a.z - b.z) > .6) continue;
      if (voies.some(w => w !== a.v && w !== b.v && w.P.some(([x, z]) => Math.hypot(x - a.x, z - a.z) < w.l / 2 + 3))) continue;
      const q = rayonBout(a.v, !!a.fin, b.v, !!b.fin); if (!q) continue;
      const sg = Math.sign(q.th), tx = a.x - q.ux * q.d, tz = a.z - q.uz * q.d, cx = tx - q.uz * q.R * sg, cz = tz + q.ux * q.R * sg, a0 = Math.atan2(tz - cz, tx - cx), k = Math.max(2, Math.round(q.R * Math.abs(q.th) / 2)), arc = [];
      for (let t = 0; t <= k; t++) arc.push([cx + Math.cos(a0 + q.th / 2 * t / k) * q.R, cz + Math.sin(a0 + q.th / 2 * t / k) * q.R]);   // de la fin de la droite qui arrive au milieu de l'arc
      const arc2 = []; for (let t = 0; t <= k; t++) arc2.push([cx + Math.cos(a0 + q.th / 2 + q.th / 2 * t / k) * q.R, cz + Math.sin(a0 + q.th / 2 + q.th / 2 * t / k) * q.R]);   // du milieu au début de la droite qui repart
      const refaire = (v, fin, moitie) => {   // v reprend ses points sans les d derniers (ou premiers) mètres, puis la moitié de l'arc ; S et som recalculés
        const L0 = v.L, garde = fin ? v.P.filter((_, i) => v.S[i] < L0 - q.d - .02) : v.P.filter((_, i) => v.S[i] > q.d + .02);
        v.P = fin ? garde.concat(moitie) : moitie.concat(garde); v.n = v.P.length; v.S = [0]; for (let i = 1; i < v.n; i++) v.S.push(v.S[i - 1] + Math.hypot(v.P[i][0] - v.P[i - 1][0], v.P[i][1] - v.P[i - 1][1]));
        const L1 = v.S[v.n - 1], dl = L1 - L0; v.som = v.som.map((s, i) => fin ? (i === v.som.length - 1 ? L1 : s) : (i === 0 ? 0 : s + dl)); v.L = L1; };
      refaire(a.v, a.fin, a.fin ? arc : arc.slice().reverse());
      refaire(b.v, b.fin, b.fin ? arc2.slice().reverse() : arc2); } }
  if (typeof col20Actif==="function" && col20Actif())   for(const v of voies){
 const prev=v.S.slice();v.P=arrondiF(v.P.map(([x,z])=>colF(x,z)))
 for(let i=1;i<v.n;i++)v.S[i]=v.S[i-1]+Math.hypot(v.P[i][0]-v.P[i-1][0],v.P[i][1]-v.P[i-1][1])
 v.som=v.som.map(s=>{let i=prev.findIndex(u=>u>=s);if(i<0)return v.S[v.n-1];if(!i)return 0;return lerp(v.S[i-1],v.S[i],(s-prev[i-1])/(prev[i]-prev[i-1]))});v.L=v.S[v.n-1]
}
  for (const v of voies) { v.bx0 = v.bz0 = 1e9; v.bx1 = v.bz1 = -1e9; for (const [x, z] of v.P) { v.bx0 = Math.min(v.bx0, x); v.bx1 = Math.max(v.bx1, x); v.bz0 = Math.min(v.bz0, z); v.bz1 = Math.max(v.bz1, z); } }
  for (const v of voies) { v.h = v.l / 2 + v.t; v.TX = new Float32Array(v.n); v.TZ = new Float32Array(v.n);
    for (let i = 0; i < v.n; i++) { const a = v.P[Math.max(0, i - 1)], b = v.P[Math.min(v.n - 1, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; v.TX[i] = (b[0] - a[0]) / d; v.TZ[i] = (b[1] - a[1]) / d; } }
  /* le point d'une voie le plus proche : {d, s, u (écart, + = à droite de son sens), i} */
  const surVoieZ = (v, x, z, i0 = 0, i1 = v.n - 2) => { let b = 1e18, o = null; for (let i = Math.max(0, i0); i <= Math.min(v.n - 2, i1); i++) { const [ax, az] = v.P[i], [bx, bz] = v.P[i + 1], ux = bx - ax, uz = bz - az, l2 = ux * ux + uz * uz || 1, t = clamp(((x - ax) * ux + (z - az) * uz) / l2, 0, 1), ex = x - ax - ux * t, ez = z - az - uz * t, q = ex * ex + ez * ez;
    if (q < b) { b = q; const l = Math.sqrt(l2); o = {d: Math.sqrt(q), s: v.S[i] + t * l, u: (ez * ux - ex * uz) / l, i}; } } return o; };
  // les croisements : là où une voie en coupe une autre, ou s'arrête sur elle. [{x, z, v: [{k, s}]}]
  const noeuds = [], noter = (x, z, k, s, k2, s2) => { let n = noeuds.find(q => Math.hypot(q.x - x, q.z - z) < 6); if (!n) { n = {x, z, v: []}; noeuds.push(n); } for (const [a, b] of [[k, s], [k2, s2]]) if (!n.v.some(q => q.k === a)) n.v.push({k: a, s: b}); };
  for (let k = 0; k < voies.length; k++) for (let j = 0; j < k; j++) {
    const A = voies[j], B = voies[k];
    for (const bout of [0, B.n - 1]) { const q = surVoieZ(A, B.P[bout][0], B.P[bout][1]); if (q.d < A.l / 2 + .5) noter(B.P[bout][0], B.P[bout][1], j, q.s, k, B.S[bout]); }
    for (const bout of [0, A.n - 1]) { const q = surVoieZ(B, A.P[bout][0], A.P[bout][1]); if (q.d < B.l / 2 + .5) noter(A.P[bout][0], A.P[bout][1], j, A.S[bout], k, q.s); }
    if (A.bx0 > B.bx1 + 3 || B.bx0 > A.bx1 + 3 || A.bz0 > B.bz1 + 3 || B.bz0 > A.bz1 + 3) continue;
    for (let i = 0; i + 1 < B.n; i++) { const [ax, az] = B.P[i], [bx, bz] = B.P[i + 1]; if (ax < A.bx0 - 3 || ax > A.bx1 + 3 || az < A.bz0 - 3 || az > A.bz1 + 3) continue;
      for (let m = 0; m + 1 < A.n; m++) { const [cx, cz] = A.P[m]; { const dd = Math.max(Math.abs(cx - ax), Math.abs(cz - az)); if (dd > 8) { m += Math.floor(dd) - 6; continue; } } if (Math.abs(cx - ax) > 3 || Math.abs(cz - az) > 3) continue; const [dx, dz] = A.P[m + 1], r1 = bx - ax, r2 = bz - az, s1 = dx - cx, s2 = dz - cz, den = r1 * s2 - r2 * s1; if (Math.abs(den) < 1e-9) continue;
        const t = ((cx - ax) * s2 - (cz - az) * s1) / den, w = ((cx - ax) * r2 - (cz - az) * r1) / den; if (t < 0 || t >= 1 || w < 0 || w >= 1) continue;
        noter(ax + r1 * t, az + r2 * t, j, lerp(A.S[m], A.S[m + 1], w), k, lerp(B.S[i], B.S[i + 1], t)); } }
  }
  // (étape 15, lot 1b, retour de Kiki du 25/11 : « quand la route se rétrécit, c'est assez bizarre ») deux voies qui se suivent bout à bout, dans le même sens, n'en font qu'une : la plus étroite part de la largeur
  // de l'autre et s'affine en douceur (evase), sans jamais gonfler ; le goudron finit net sur la terre (net) ; le trottoir d'une rue qui devient une route s'arrête en biais (finT)
  const paires = new Set(), AFFINE = {chaussee: 30, terre: 12}; if (VEL) for (const n of noeuds) { if (n.v.length !== 2) continue; const L = n.v.map(q => { const v = voies[q.k], fin = q.s > v.L - 1.5 ? 1 : q.s < 1.5 ? 0 : -1, i = fin ? v.n - 1 : 0; return {v, fin, tx: v.TX[i], tz: v.TZ[i]}; }); if (L.some(q => q.fin < 0) || Math.abs(L[0].tx * L[1].tx + L[0].tz * L[1].tz) < .95) continue;
    const [A, B] = L.sort((a, b) => b.v.l - a.v.l), r = L.find(q => q.v.sol === "chaussee" && !q.v.t || q.v.sol === "cyclable"), c = L.find(q => q.v.sol === "terre"), rue = L.find(q => q.v.t); if (L.some(q => q.v.sol !== "chaussee" && q.v.sol !== "terre" && q.v.sol !== "cyclable")) continue;
    paires.add(A.v.k * 512 + B.v.k).add(B.v.k * 512 + A.v.k); if (A.v.l > B.v.l) { B.v.evase = B.v.evase || []; B.v.evase.push({s: B.fin ? B.v.L : 0, h: A.v.l / 2, l: AFFINE[A.v.sol === "terre" || B.v.sol === "terre" ? "terre" : "chaussee"]}); }
    if (r && c) { r.v.net = r.v.net || [false, false]; r.v.net[r.fin] = true; } if (rue && r && rue !== r) { rue.v.finT = rue.v.finT || [false, false]; rue.v.finT[rue.fin] = true; } }
  // la hauteur de chaque voie : ses points, puis les voies déjà réglées qu'elle croise
  for (const v of voies) {
    let C = v.pts.map((q, i) => [v.som[i], q.y]).filter(q => typeof q[1] === "number");
    for (const n of noeuds) { const ici = n.v.find(q => q.k === v.k), avant = n.v.filter(q => q.k < v.k).sort((a, b) => a.k - b.k)[0]; if (!ici || !avant) continue; C = C.filter(q => Math.abs(q[0] - ici.s) > 5); C.push([ici.s, voies[avant.k].yEn(avant.s)]); }
    C.sort((a, b) => a[0] - b[0]); const joint = s => noeuds.some(n => n.v.some(q => q.k === v.k && Math.abs(q.s - s) < 1.5)); v.yEn = profilZone(C, [joint(0), joint(v.L)]); v.Y = Float32Array.from(v.S, v.yEn);
  }
  // (étape 15, lot 2) les eaux : une courbe, une largeur, une hauteur. eauEn(x, z) -> W : e (la distance au bord, négative : dans l'eau), k, s (le long), u (l'écart, + = à droite), y, q (1 : un quai, 0 : un talus)
  const eaux = (z0.eaux || []).map((v, k) => { const c = courbeZone(v.pts, 2, v.nom || v.id), L = v.pts.map(q => q.l || v.l || 20), n = c.pts.length, m = Object.assign({}, v, {k, P: c.pts, S: c.s, som: c.som, n, L: c.s[n - 1], H: new Float32Array(n), TX: new Float32Array(n), TZ: new Float32Array(n)});
    for (let i = 0; i < n; i++) { let j = 0; while (j < L.length - 2 && c.s[i] > c.som[j + 1]) j++; m.H[i] = lerp(L[j], L[j + 1], lisse(c.som[j], c.som[j + 1], c.s[i])) / 2; const a = c.pts[Math.max(0, i - 1)], b = c.pts[Math.min(n - 1, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; m.TX[i] = (b[0] - a[0]) / d; m.TZ[i] = (b[1] - a[1]) / d; }
    m.hMax = Math.max(...L) / 2; return m; });
  const W = {e: 999, k: -1, s: 0, u: 0, y: 0, q: 0, i: 0, h: 0, gx: 0, gz: 0, e2: 999, k2: -1, s2: 0, u2: 0}, CE = 4, casesE = new Map(), bergesDe = (v, u) => (u > 0 ? v.d : v.g) || [];
  const quaiEn = (v, u, s) => { let q = 0; for (const b of bergesDe(v, u)) if (b.style === "quai") q = Math.max(q, lisse(-11, 11, Math.min(s - (b.a || 0), (b.b === undefined ? 1e6 : b.b) - s))); return q; };   // 1 : un quai, 0 : un talus ; entre les deux, le mur sort de terre sur 22 m
  const bergeEn = (v, u, s) => bergesDe(v, u).find(b => s >= (b.a || 0) && s < (b.b === undefined ? 1e6 : b.b)) || null;
  /* (lot 3) deux eaux qui se touchent n'en font qu'une : la distance au bord de leur réunion, l'angle rentrant arrondi (unionRonde) ; W.k, s, u : celle dont le bord est le plus près, W.k2… : l'autre */
  const bE = new Float64Array(eaux.length), bN = new Int32Array(eaux.length), reunir = (x, z, L) => { W.e = 999; W.k = -1; W.e2 = 999; W.k2 = -1; bE.fill(1e9);
    const un = (n, o) => { const v = eaux[L[n]], i = L[n + 1], A = v.P[i], B = v.P[i + 1], dx = B[0] - A[0], dz = B[1] - A[1], ex = x - A[0], ez = z - A[1]; let t = (ex * dx + ez * dz) / (dx * dx + dz * dz || 1); t = t < 0 ? 0 : t > 1 ? 1 : t; const gx = ex - dx * t, gz = ez - dz * t, d = Math.sqrt(gx * gx + gz * gz), h = v.H[i] + (v.H[i + 1] - v.H[i]) * t; if (!o) return d - h;
      o.k = v.k; o.s = v.S[i] + (v.S[i + 1] - v.S[i]) * t; o.u = ez * dx - ex * dz > 0 ? d : -d; o.i = i; o.h = h; o.gx = gx / (d || 1); o.gz = gz / (d || 1); return d - h; };
    for (let n = 0; n < L.length; n += 2) { const k = L[n], e = un(n, null); if (e < bE[k]) { bE[k] = e; bN[k] = n; } }
    let a = -1, b = -1; for (let k = 0; k < bE.length; k++) { if (bE[k] > 1e8) continue; if (a < 0 || bE[k] < bE[a]) { b = a; a = k; } else if (b < 0 || bE[k] < bE[b]) b = k; } if (a < 0) return;
    un(bN[a], W); W.e = bE[a]; W.y = eaux[a].y; if (b >= 0 && bE[b] < RJ) { const o = {}; un(bN[b], o); W.k2 = b; W.s2 = o.s; W.u2 = o.u; W.e2 = bE[b]; if (W.e < RJ) W.e = unionRonde(bE[a], bE[b], RJ); } };
  const exact = RAME ? reunir : (x, z, L) => { W.e = 999; W.k = -1;
    for (let n = 0; n < L.length; n += 2) { const v = eaux[L[n]], i = L[n + 1], A = v.P[i], B = v.P[i + 1], dx = B[0] - A[0], dz = B[1] - A[1], ex = x - A[0], ez = z - A[1]; let t = (ex * dx + ez * dz) / (dx * dx + dz * dz || 1); t = t < 0 ? 0 : t > 1 ? 1 : t; const gx = ex - dx * t, gz = ez - dz * t, d = Math.sqrt(gx * gx + gz * gz), h = v.H[i] + (v.H[i + 1] - v.H[i]) * t;
      if (d - h < W.e) { W.e = d - h; W.k = v.k; W.i = i; W.h = h; W.s = v.S[i] + (v.S[i + 1] - v.S[i]) * t; W.u = ez * dx - ex * dz > 0 ? d : -d; W.gx = gx / (d || 1); W.gz = gz / (d || 1); } }
    if (W.k >= 0) W.y = eaux[W.k].y; };
  function eauEn(x, z) {   // par carrés de 4 m : près de l'eau, les seuls segments qui comptent ; à plus de 24 m, la distance du milieu du carré et sa pente (un demi-million de demandes)
    const ca = Math.floor(x / CE), cb = Math.floor(z / CE), cle = ca * 16384 + cb; let o = casesE.get(cle);
    if (!o) { const mx = (ca + .5) * CE, mz = (cb + .5) * CE, r = []; for (const v of eaux) { let b = 1e18, k = 0; for (let i = 0; i < v.n; i += 4) { const dx = mx - v.P[i][0], dz = mz - v.P[i][1], d = dx * dx + dz * dz; if (d < b) { b = d; k = i; } } if (Math.sqrt(b) - v.hMax > 150) continue; for (let i = Math.max(0, k - 4), f = Math.min(v.n - 1, k + 4); i <= f; i++) { const dx = mx - v.P[i][0], dz = mz - v.P[i][1], d = dx * dx + dz * dz; if (d < b) { b = d; k = i; } }
        for (let i = Math.max(0, k - 5); i < Math.min(v.n - 1, k + 5); i++) r.push(v.k, i); }
      exact(mx, mz, r); o = {L: Int32Array.from(r), loin: W.k < 0 || W.e > 24, e: W.e, k: W.k, s: W.s, u: W.u, h: W.h, i: W.i, gx: W.gx, gz: W.gz, x: mx, z: mz}; casesE.set(cle, o); }
    if (!o.loin) exact(x, z, o.L); else { const d = o.k < 0 ? 0 : (x - o.x) * o.gx + (z - o.z) * o.gz; W.e = o.e + d; W.k = o.k; W.s = o.s; W.u = o.u + (o.u > 0 ? d : -d); W.h = o.h; W.i = o.i; if (o.k >= 0) W.y = eaux[o.k].y; }
    W.q = W.k >= 0 && W.e < 24 ? quaiEn(eaux[W.k], W.u, W.s) : 0; if (RAME && W.k2 >= 0 && !o.loin && W.e < 24 && W.e2 < RJ) { const t = .5 + .5 * lisse(0, RJ, W.e2 - bE[W.k]); if (t < 1) W.q = lerp(quaiEn(eaux[W.k2], W.u2, W.s2), W.q, t); } return W; }
  // les ponts : là où une voie passe au-dessus de l'eau
  for (const v of voies) { if (!eaux.length) break; let a = null; for (let i = 0; i < v.n; i++) { const dans = eauEn(v.P[i][0], v.P[i][1]).e < 0; if (dans && a === null) a = v.S[i]; if (a !== null && (!dans || i === v.n - 1)) { if (v.S[i] - a > 4) { v.ponts = v.ponts || []; const k = Math.round((i + v.S.indexOf(a)) / 2); eauEn(v.P[k][0], v.P[k][1]); const kA = W.k, sA = W.s, bordDe = (ia, ib) => { let t0 = 0, t1 = 1; for (let n = 0; n < 12; n++) { const m = (t0 + t1) / 2; if ((eauEn(lerp(v.P[ia][0], v.P[ib][0], m), lerp(v.P[ia][1], v.P[ib][1], m)).e < 0) === (eauEn(v.P[ib][0], v.P[ib][1]).e < 0)) t1 = m; else t0 = m; } return lerp(v.S[ia], v.S[ib], t1); }, ka = v.S.indexOf(a);
      v.ponts.push(RAME ? {a: bordDe(ka - 1, ka) + .07, b: bordDe(i - 1, i) - .07, eau: kA, se: sA} : {a, b: v.S[i], eau: kA, se: sA}); } a = null; } }   // (lot 3) vu d'en bas : les culées exactement au droit des murs
    v.hp = v.sol === "chaussee" && v.t ? v.h : v.l / 2 + .55; }   // la demi-largeur du tablier : les trottoirs d'une rue, l'accotement d'une route (le parapet y est posé)
  if (RAME) for (const v of voies) for (const p of v.ponts || []) {   // (lot 3) une berge un peu de biais, ou qui s'élargit : les culées se mettent devant elle sur toute la largeur du tablier (jamais un bout de sol devant une culée)
    const libre = (s, u) => { let i = 0; while (i < v.n - 2 && v.S[i + 1] < s) i++; const w = (s - v.S[i]) / (v.S[i + 1] - v.S[i] || 1); return eauEn(lerp(v.P[i][0], v.P[i + 1][0], w) - v.TZ[i] * u, lerp(v.P[i][1], v.P[i + 1][1], w) + v.TX[i] * u).e < -.05; }, U = [-1, -.5, 0, .5, 1].map(q => q * (v.hp + .2));
    let a = p.a, b = p.b; while (a < p.a + 1.6 && !U.every(u => libre(a, u))) a += .05; while (b > p.b - 1.6 && !U.every(u => libre(b, u))) b -= .05; p.a = a; p.b = b; }
  for (const v of voies) for (const p of v.ponts || []) { const i = v.S.findIndex(q => q >= (p.a + p.b) / 2); p.x = v.P[i][0]; p.z = v.P[i][1]; p.r = (p.b - p.a) / 2 + 12; p.i0 = v.S.findIndex(q => q >= p.a - 6); p.i1 = i + (i - p.i0) + 2; }
  const PORTS = voies.filter(v => v.ponts), surPont = (v, s, plus = 3) => { for (const p of v.ponts || []) if (s > p.a - plus && s < p.b + plus) return p; return null; };
  // les places, et la nature : un contour arrondi, sa boîte
  const contour = (p, pas) => { const q = p.pts, m = {x: (q[0].x + q[1].x) / 2, z: (q[0].z + q[1].z) / 2}, C = courbeZone([m].concat(q.slice(1), [q[0], m]), pas, p.nom).pts; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (const [x, z] of C) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
    return Object.assign({}, p, {C, x0, x1, z0, z1, cx: C.reduce((t, a) => t + a[0], 0) / C.length, cz: C.reduce((t, a) => t + a[1], 0) / C.length}); }, places = (z0.places || []).map(p => contour(p, 1)), aires = (z0.nature || []).map(p => contour(p, 5));
  const distPlace = (p, x, z) => {   // la distance au bord d'une place (négative : dedans)
    const hx = Math.max(p.x0 - x, x - p.x1, 0), hz = Math.max(p.z0 - z, z - p.z1, 0); if (hx > 16 || hz > 16) return Math.hypot(hx, hz);
    let b = 1e18, dedans = false; const C = p.C; for (let i = 0, j = C.length - 1; i < C.length; j = i++) { const [ax, az] = C[j], [bx, bz] = C[i], ux = bx - ax, uz = bz - az, t = clamp(((x - ax) * ux + (z - az) * uz) / (ux * ux + uz * uz || 1), 0, 1); b = Math.min(b, (x - ax - ux * t) ** 2 + (z - az - uz * t) ** 2); if ((bz > z) !== (az > z) && x < (ax - bx) * (z - bz) / (az - bz) + bx) dedans = !dedans; }
    return (dedans ? -1 : 1) * Math.sqrt(b); };
  const dansPlace = (p, x, z) => { let o = false; const C = p.C; for (let i = 0, j = C.length - 1; i < C.length; j = i++) { const bz = C[i][1], az = C[j][1]; if (bz > z !== az > z) { const bx = C[i][0]; if (x < (C[j][0] - bx) * (z - bz) / (az - bz) + bx) o = !o; } } return o; };   // dedans ou dehors, sans la distance (bien plus vite)
  /* (étape 14) ce qu'il y a là : "foret", "pre"… ou null (la ville, ses jardins) ; flou : le bord de l'aire ondule de tant de mètres */
  const CA = 48, casesA = new Map(); aires.forEach((a, i) => { for (let u = Math.floor((a.x0 - 12) / CA); u <= Math.floor((a.x1 + 12) / CA); u++) for (let w = Math.floor((a.z0 - 12) / CA); w <= Math.floor((a.z1 + 12) / CA); w++) { const k = u * 4096 + w; if (!casesA.has(k)) casesA.set(k, []); casesA.get(k).push(a); } });   // les aires, rangées par cases (un long chemin en a une soixantaine)
  const VIDE_A = [], airesPres = (x, z) => casesA.get(Math.floor(x / CA) * 4096 + Math.floor(z / CA)) || VIDE_A;
  const aireEn = (x, z, flou = 0) => { const L = airesPres(x, z); if (!L.length) return null; const X = flou ? x + (fbm(x / 9 + 3, z / 9) - .5) * flou * 2 : x, W = flou ? z + (fbm(x / 9, z / 9 + 7) - .5) * flou * 2 : z; for (let i = L.length - 1; i >= 0; i--) { const a = L[i]; if (X > a.x0 && X < a.x1 && W > a.z0 && W < a.z1 && dansPlace(a, X, W)) return a; } return null; };
  // de combien on est entré dans la nature (12 m au plus), gardé sur une trame de 6 m : demandé des centaines de milliers de fois
  const PA = 6, profA = new Map(), profEn = (i, j) => { const k = i * 65536 + j; let d = profA.get(k); if (d !== undefined) return d; const x = i * PA, z = j * PA; d = 0; for (const a of airesPres(x, z)) { if (x < a.x0 || x > a.x1 || z < a.z0 || z > a.z1) continue; d = Math.max(d, -distPlace(a, x, z)); if (d > 12) break; } d = Math.min(13, d); profA.set(k, d); return d; };
  const bosse = (x, z, em) => { if (em < 2) return 0; const u = x / PA, w = z / PA, i = Math.floor(u), j = Math.floor(w), a = u - i, b = w - j, d = lerp(lerp(profEn(i, j), profEn(i + 1, j), a), lerp(profEn(i, j + 1), profEn(i + 1, j + 1), a), b); return d <= 0 ? 0 : lisse(2, 12, em) * lisse(0, 12, d) * (fbm(x / 17 + 5, z / 17 + 1) - .5) * 2.4; };   // le sol d'un bois ou d'un pré n'est jamais lisse (loin du chemin)
  // tout ce qui est dur, en points (tous les 2 m) : pour la hauteur et pour le bord de la zone
  let xa = 1e9, xb = -1e9, za = 1e9, zb = -1e9; const PT = [];
  /* (12/12, Bulle, lot 2) "flanc" d'une voie : {cote: "droite" | "gauche" (le côté du vide, dans le sens où la voie est dessinée), pente: 0,3 (la pente du sol
     de ce côté, au-delà d'un mètre du bord), prof: 10 (de combien il descend au plus)} : une route à flanc de montagne. Le vide descend, l'autre côté monte
     un peu moins (0,8 ×). Entre dans le vote de la hauteur (chaque point de la voie propose son sol) : rien ne se casse là où deux voies se partagent un
     endroit. Sans "flanc" : rien ne change. */
  const flancDe = v => v.flanc ? [v.flanc.cote === "gauche" ? -1 : 1, v.flanc.pente || .3, v.flanc.prof || 10] : null;
  for (const v of voies) { const fl = VEL && !RAME ? flancDe(v) : null; for (let i = 0; i < v.n; i++) { const [x, z] = v.P[i]; if (i % 2 === 0 || i === v.n - 1) { const a = Math.max(0, i - 25), b = Math.min(v.n - 1, i + 25), k = fl ? lisse(.02, .045, Math.abs(v.Y[b] - v.Y[a]) / (v.S[b] - v.S[a] || 1)) : 0;   /* le flanc n'existe que là où la route monte ou descend (3 % ou plus sur 50 m) */
      PT.push(k > 0 ? [x, z, v.Y[i], v.h, v.TX[i], v.TZ[i], [fl[0], fl[1] * k, fl[2] * k]] : [x, z, v.Y[i], v.h]); } xa = Math.min(xa, x); xb = Math.max(xb, x); za = Math.min(za, z); zb = Math.max(zb, z); } }
  for (const p of places) if (typeof p.y === "number") for (let x = p.x0; x <= p.x1; x += 2) for (let z = p.z0; z <= p.z1; z += 2) if (distPlace(p, x, z) < -1) PT.push([x, z, p.y, 1]);
  for (const p of places) { xa = Math.min(xa, p.x0); xb = Math.max(xb, p.x1); za = Math.min(za, p.z0); zb = Math.max(zb, p.z1); }
  for (const v of eaux) for (const [x, z] of v.P) { xa = Math.min(xa, x - v.hMax); xb = Math.max(xb, x + v.hMax); za = Math.min(za, z - v.hMax); zb = Math.max(zb, z + v.hMax); }
  xa -= MARGE_Z + 20; xb += MARGE_Z + 20; za -= MARGE_Z + 20; zb += MARGE_Z + 20;
  const CP = 16, npx = Math.ceil((xb - xa) / CP) + 1, npz = Math.ceil((zb - za) / CP) + 1, casesP = Array.from({length: npx * npz}, () => []);
  PT.forEach((q, i) => casesP[clamp(Math.floor((q[1] - za) / CP), 0, npz - 1) * npx + clamp(Math.floor((q[0] - xa) / CP), 0, npx - 1)].push(i));
  const R0 = {em: 0, y: 0, wt: 0}, VE = new Float64Array(PT.length), VY = new Float64Array(PT.length), VX = new Float64Array(PT.length), VZ = new Float64Array(PT.length), VF = new Float64Array(PT.length);
  /* (12/12, Bulle, lot 2 ; Kiki : dans les lacets « on ne voit pas la route d'en dessous ») entre deux routes proches (moins de 60 m d'un bord à l'autre) et de
     hauteurs différentes (3 m et plus), le sol n'est plus la moyenne douce des deux : il reste presque à plat en quittant la route du bas, puis monte en talus
     raide jusqu'au bord de celle du haut (une route sur son remblai : d'en bas on voit le talus et le bord de la route au-dessus, d'en haut le vide et la
     route d'en dessous). « Entre » : la route la plus proche et l'autre sont de part et d'autre du point (jamais la même route un peu plus loin). R0.wt :
     de 0 à 1, combien la règle s'applique (le relief et les montagnes s'effacent d'autant) ; sous 3 m d'écart, ou au-delà de 60 m : rien ne change. ?talus=0 : sans. */
  const TALUS = VEL && !RAME && z0.talus !== false && !(typeof PARAMS !== "undefined" && PARAMS.get("talus") === "0"), talusY = (yL, eL, yH, eH) => { const t = eL / (eL + eH || 1); return yL + (yH - yL) * (.2 * t + .8 * lisse(.5, 1, t)); };
  function voter_(x, z) {   // la hauteur votée, et la distance au bord de la voie la plus proche (R0.em)
    const cx = clamp(Math.floor((x - xa) / CP), 0, npx - 1), cz = clamp(Math.floor((z - za) / CP), 0, npz - 1); let em = 1e9, fait = -1, nv = 0;
    for (let r = 0; r < 60; r++) {
      for (let j = cz - r; j <= cz + r; j++) { if (j < 0 || j >= npz) continue; const pas = j === cz - r || j === cz + r ? 1 : 2 * r || 1; for (let i = cx - r; i <= cx + r; i += pas) { if (i < 0 || i >= npx) continue; const L = casesP[j * npx + i]; for (let n = 0; n < L.length; n++) { const q = PT[L[n]], dx = x - q[0], dz = z - q[1], e = Math.max(0, Math.sqrt(dx * dx + dz * dz) - q[3]); VE[nv] = e; VX[nv] = dx; VZ[nv] = dz; VY[nv] = q[2]; VF[nv++] = q[6] ? (() => { const f = q[6], u = dz * q[4] - dx * q[5], c = Math.max(0, Math.abs(u) - q[3] - 1) * f[1]; return (u > 0) === (f[0] > 0) ? -Math.min(f[2], c) : .8 * Math.min(f[2], c); })() : 0;   /* l'écart en travers de la voie (jamais le long d'elle : la route garde son profil) */ if (e < em) em = e; } } }
      if (em < 1e8 && fait < 0) fait = r + Math.ceil((15 + 1.1 * em) / CP) + 1; if (fait >= 0 && r >= fait) break; }
    const B = 9 + 1.1 * em, lim = em + B; let sw = 0, sy = 0; for (let i = 0; i < nv; i++) { if (VE[i] >= lim) continue; const u = 1 - (VE[i] - em) / B, w = u * u * u; sw += w; sy += w * (VY[i] + VF[i]); }   // VF : ce que le flanc de la voie ajoute ou retire ici
    R0.em = em; R0.y = sw ? sy / sw : 0; R0.wt = 0;
    if (TALUS && em > .85) { let i0 = -1; for (let i = 0; i < nv; i++) if (i0 < 0 || VE[i] < VE[i0]) i0 = i;
      const l0 = Math.hypot(VX[i0], VZ[i0]) || 1; let i1 = -1, w1 = 0;
      for (let i = 0; i < nv; i++) { if (VE[i] + em > 60 || Math.abs(VY[i] - VY[i0]) < 3) continue; const c = (VX[i] * VX[i0] + VZ[i] * VZ[i0]) / ((Math.hypot(VX[i], VZ[i]) || 1) * l0); if (c > -.3) continue;
        if (i1 < 0 || VE[i] < VE[i1]) { i1 = i; w1 = lisse(-.3, -.6, c); } }
      if (i1 >= 0) { const lo = VY[i0] < VY[i1], w = w1 * lisse(3, 6, Math.abs(VY[i1] - VY[i0])) * (1 - lisse(40, 60, em + VE[i1]));
        if (w > 0) { R0.wt = w; R0.y = lerp(R0.y, lo ? talusY(VY[i0], em, VY[i1], VE[i1]) : talusY(VY[i1], VE[i1], VY[i0], em), w); } } }
    return R0;
  }
  // la hauteur du sol, gardée sur deux trames (calculées au premier besoin) : de 8 m partout, de 1 m à moins de 26 m d'une rue, l'une passant à l'autre en douceur.
  // Partout la même fonction, lissée entre ses points : jamais deux sols qui se croisent.
  const etangs = VEL ? (z0.objets || []).filter(q => q.o === "mare" && q.r > 4).map(q => ({x: q.x, z: q.z, y: null})) : [], aplat = (x, z, y, em) => { for (const q of etangs) { const d = Math.hypot(q.x - x, q.z - z); if (d > 17 || em < 2) continue; if (q.y === null) { const Y = R0.y, E0 = R0.em; voter_(q.x, q.z); q.y = R0.y; R0.y = Y; R0.em = E0; } y = lerp(y, q.y - .12, (1 - lisse(9.5, 17, d)) * lisse(2, 5, em)); } return y; };   // (lot 1b) un étang est à plat
  /* (9/12, Pathetico monde : le monde nu, étape 4) "relief" d'une zone : le sol hors des voies n'est plus plat. em : la distance au bord de la voie la plus
     proche ; jusqu'à 85 cm du bord rien ne bouge : la route garde sa pente. Puis un fossé (jusqu'à 1 m, rare, à ~2 m du bord ; la trame fine passe à 1 m),
     plus loin le pré qui monte en talus ou descend en contrebas (± 2,2 m, tirés par un bruit lent : chaque côté a le sien), au loin des ondulations
     (± 3,5 m, longues de ~70 m). Rien près de l'eau (la berge : étape 5) ni dans les cercles "sauf" (le bourg). Sans "relief" : rien ne change. */
  const fosseA = (x, z, em) => { const f = Math.abs(em - 1.9); return f < 1 ? lisse(.6, .72, bruit(x / 31 + 11, z / 31 + 3)) * (1 - lisse(0, 1, f)) : 0; };   // 0 à 1 : le fond d'un fossé (Kiki, 9/12 : plus rares, plus près de la route, un peu plus profonds)
  /* le fond d'un fossé (0 à 1), pour assombrir son herbe (zone_mailles.js) */
  const fosseEn = (x, z) => { if (!RELIEF) return 0; const em = fine(x, z).e; if (em < .8 || em > 3) return 0; let m = 1; for (const [cx, cz, r] of RELIEF.sauf || []) m = Math.min(m, lisse(r, r + 40, Math.hypot(x - cx, z - cz))); if (m > 0 && eaux.length) { eauEn(x, z); m *= lisse(10, 45, W.e); } return m * fosseA(x, z, em); };
  const RELIEF = VEL && z0.relief && !(typeof PARAMS !== "undefined" && PARAMS.get("relief") === "0") ? z0.relief : null, relief = (x, z, em) => { if (em < .85) return 0;
    let m = 1; for (const [cx, cz, r] of RELIEF.sauf || []) m = Math.min(m, lisse(r, r + 40, Math.hypot(x - cx, z - cz))); if (m <= 0) return 0; let col = 0; if (eaux.length) { eauEn(x, z);
      const B = ZONE_BD() ? styleMonde().berge : null;   /* (10/12, la feuille de style) le long de l'eau, une petite colline parallèle au chemin, du côté opposé à l'eau */
      if (B && B.colline && W.e > em + 1) col = m * B.colline * lisse(B.colline_de, B.colline_de + 3, em) * (1 - lisse(B.colline_a - 4, B.colline_a, em)) * (1 - lisse(22, 40, W.e));
      m *= lisse(10, 45, W.e); } if (m <= 0) return col;
    const n2 = bruit(x / 29 + 7, z / 29 + 19), fosse = ZONE_BD() ? 0 : -1 * fosseA(x, z, em),   /* (?monde=bd) pas de fossé : son fond à l'ombre faisait une tache floue */ talus = (n2 - .5) * 4.4 * lisse(3.5, 10, em), loin = (fbm(x / 70 + 3, z / 70 + 8) - .5) * (ZONE_BD() ? styleMonde().relief.vallons : 7) * lisse(12, 50, em);   /* (?monde=bd) des vallons plus marqués, comme les images de ChatGPT */
    return m * (fosse + talus + loin) + col; };
  /* (10/12, Kiki : un col de montagne) "monts" d'une zone : [{x, z, r, h}] = une montagne de h mètres, large de r (une cloche, un peu cabossée) ; elle ne touche jamais
     une route (rien à moins de 8 m de son bord, toute sa hauteur passé 45 m) : les routes gardent leur profil, la montagne s'élève autour. Sans "monts" : rien ne change */
  const col20 = (typeof col20Actif==="function" && col20Actif());
  const MONTS = z0.monts || [], montEn = (x, z, em) => { const m = lisse(8, 45, em); if (m <= 0) return 0; let h = 0; for (const q of MONTS) { const d = Math.hypot(x - q.x, z - q.z); if (d < q.r) h += q.h * (.5 + .5 * Math.cos(Math.PI * d / q.r)) * ((col20 ? .91 : .82) + (col20 ? .18 : .36) * fbm(x / 41 + q.x * .01, z / 41 + q.z * .01)); } return h * m; };
  const trame = (pas, avecRelief) => { const nx = Math.ceil((xb - xa) / pas) + 2, nz = Math.ceil((zb - za) / pas) + 2, H = new Float32Array(nx * nz).fill(NaN), E = new Float32Array(nx * nz), T = new Float32Array(nx * nz), R = {y: 0, e: 0, wt: 0}; const n = (i, j) => { const k = j * nx + i; if (H[k] !== H[k]) { voter_(xa + i * pas, za + j * pas); const y = R0.y, em = R0.em; const wt = R0.wt; H[k] = y + (aires.length ? bosse(xa + i * pas, za + j * pas, em) : 0) + (1 - wt) * ((avecRelief ? relief(xa + i * pas, za + j * pas, em) : 0) + (MONTS.length ? montEn(xa + i * pas, za + j * pas, em) : 0)); if (etangs.length) H[k] = aplat(xa + i * pas, za + j * pas, H[k], em); E[k] = em; T[k] = wt; } return k; };
    return Object.assign((x, z) => { const u = clamp((x - xa) / pas, 0, nx - 1.001), w = clamp((z - za) / pas, 0, nz - 1.001), i = Math.floor(u), j = Math.floor(w), a = u - i, b = w - j, k0 = n(i, j), k1 = n(i + 1, j), k2 = n(i, j + 1), k3 = n(i + 1, j + 1), p = (1 - a) * (1 - b), q = a * (1 - b), r = (1 - a) * b, s = a * b; R.y = H[k0] * p + H[k1] * q + H[k2] * r + H[k3] * s; R.e = E[k0] * p + E[k1] * q + E[k2] * r + E[k3] * s; R.wt = T[k0] * p + T[k1] * q + T[k2] * r + T[k3] * s; return R; }, {T: {pas, nx, nz, H, E, T}}); };   /* (12/12, Bulle lot 5) T : ses tableaux, que le PC exporte et que le vélo reprend (ZONE.trames, reprendreTrames) */
  const large = trame(8, !!RELIEF), fine = trame(VEL ? 2 : 1, false);
  /* (étape 4) le relief près des voies, sur sa propre trame d'un mètre (la trame fine de 2 m l'aurait étalé jusque sur le bord de la chaussée) ; em lu dans
     la trame fine : rien à voter, le chargement ne s'allonge presque pas */
  const RTR = RELIEF ? (() => { const nx = Math.ceil(xb - xa) + 2, nz = Math.ceil(zb - za) + 2, H = new Float32Array(nx * nz).fill(NaN), n = (i, j) => { const k = j * nx + i; if (H[k] !== H[k]) { const x = xa + i, z = za + j; const f = fine(x, z); H[k] = relief(x, z, f.e) * (1 - f.wt); } return H[k]; };
    return Object.assign((x, z) => { const u = clamp(x - xa, 0, nx - 1.001), w = clamp(z - za, 0, nz - 1.001), i = Math.floor(u), j = Math.floor(w), a = u - i, b = w - j; return n(i, j) * (1 - a) * (1 - b) + n(i + 1, j) * a * (1 - b) + n(i, j + 1) * (1 - a) * b + n(i + 1, j + 1) * a * b; }, {T: {pas: 1, nx, nz, H}}); })() : null;
  const relief20 = col20 ? reliefCol20(large,fine,RTR) : null;
  const solSec = col20 ? relief20.solSec : (x, z) => { const g = large(x, z), e = g.e, y = g.y; if (e >= 26) return y; const f = fine(x, z).y + (RTR ? RTR(x, z) : 0); return e <= 16 ? f : lerp(f, y, lisse(16, 26, e)); };
  /* (lot 2) le sol au bord de l'eau : un quai garde sa hauteur jusqu'au mur ; un talus descend jusque dans l'eau, sans jamais toucher à une voie (plate en travers). Dans l'eau : le prolongement de la berge (le tablier
     d'un pont est une voie : il garde sa hauteur) */
  const talDe = (k, u, s, b) => { let t = 0; for (let d = -6; d <= 6; d += 3) { const q = bergeEn(eaux[k], u, s + d); t += q && q.tal ? q.tal : clamp(2.2 * (b - W.y), 5, 24); } return t / 5; }, talusEn = b => { if (W.e > 26 || W.k < 0) return clamp(2.2 * (b - W.y), 5, 24); const t = talDe(W.k, W.u, W.s, b); if (W.k2 < 0 || W.e > RJ) return t; const c = .5 + .5 * lisse(0, RJ, W.e2 - bE[W.k]); return c < 1 ? lerp(talDe(W.k2, W.u2, W.s2, b), t, c) : t; };   // (lot 3) tal : la largeur d'un talus, qui passe en douceur de l'une à l'autre
  /* (lot 3) la rampe d'une rue vers son pont : sa chaussée garde sa pente jusqu'à son bord exact, le quai (ou le talus) reste à plat juste à côté ; un mur tient la rampe (rampesRame). rampeEn : la distance à ce bord (négative : dessus), 99 ailleurs */
  const RP = RAME ? PORTS.flatMap(v => v.ponts.map(p => ({v, p, i0: Math.max(0, p.i0 - 34), i1: p.i1 + 34}))) : [], rq = {d: 99, v: null, q: null};
  for (const o of RP) { const L = o.v.P.slice(Math.max(0, o.i0 - 1), o.i1 + 2), m = o.v.hp + 15; o.x0 = Math.min(...L.map(q => q[0])) - m; o.x1 = Math.max(...L.map(q => q[0])) + m; o.z0 = Math.min(...L.map(q => q[1])) - m; o.z1 = Math.max(...L.map(q => q[1])) + m; o.k = Math.min(o.v.n - 2, o.i1); o.ax = o.v.P[o.i0][0]; o.az = o.v.P[o.i0][1]; const B = o.v.P[o.k + 1], d = Math.hypot(B[0] - o.ax, B[1] - o.az); o.tx = (B[0] - o.ax) / d; o.tz = (B[1] - o.az) / d; o.f = Math.max(...L.map(q => Math.abs((q[1] - o.az) * o.tx - (q[0] - o.ax) * o.tz))) + m; }   // f : au-delà de cet écart à la corde, c'est loin (99)
  const rampeEn = (x, z) => { rq.d = 99; for (const o of RP) { if (x < o.x0 || x > o.x1 || z < o.z0 || z > o.z1 || Math.abs((z - o.az) * o.tx - (x - o.ax) * o.tz) > o.f) continue; const ie = o.i0 + Math.round((x - o.ax) * o.tx + (z - o.az) * o.tz), q = surVoieZ(o.v, x, z, Math.max(o.i0, Math.min(ie, o.k) - 12), Math.min(o.i1, Math.max(ie, o.i0) + 12)); if (!q || q.s < o.p.a - 33 || q.s > o.p.b + 33 || q.s < .5 || q.s > o.v.L - .5) continue; if (q.d - o.v.hp < rq.d) { rq.d = q.d - o.v.hp; rq.v = o.v; rq.q = q; } } return rq.d; };
  const solBerge = (x, z) => {
    if (PORTS.length) for (const v of PORTS) for (const p of v.ponts) { if ((x - p.x) ** 2 + (z - p.z) ** 2 > p.r * p.r) continue; const q = surVoieZ(v, x, z, p.i0, p.i1); if (q.d > v.hp + .06 || q.s < p.a - 3 || q.s > p.b + 3) continue; const k = Math.min(1, (v.h - .2) / (q.d || 1)), A = v.P[q.i], B = v.P[q.i + 1], t = (q.s - v.S[q.i]) / (v.S[q.i + 1] - v.S[q.i]), ax = lerp(A[0], B[0], t), az = lerp(A[1], B[1], t); return solSec(ax + (x - ax) * k, az + (z - az) * k); }   // le tablier d'un pont, plat jusqu'à son bord
    const rd = RP.length ? rampeEn(x, z) : 99, mur = rd > .12 && rd < 14; if (rd <= .12) { const v = rq.v, q = rq.q, k = Math.min(1, (v.h - .2) / (q.d || 1)), A = v.P[q.i], B = v.P[q.i + 1], t = (q.s - v.S[q.i]) / (v.S[q.i + 1] - v.S[q.i]), ax = lerp(A[0], B[0], t), az = lerp(A[1], B[1], t); return solSec(ax + (x - ax) * k, az + (z - az) * k); }
    const y = solSec(x, z); eauEn(x, z); if (W.e > 60) return y; const em = mur ? Math.max(6, fine(x, z).e) : fine(x, z).e; if (em <= .4) return y;
    const e = Math.max(0, W.e), b0 = lerp(Math.max(y, W.y + .6), y, lisse(22, 60, e)), b = RAME ? lerp(b0, lerp(Math.min(b0, W.y + 1.5), W.y + (z0.quai || 1.15), W.q), (1 - lisse(11, 23, e)) * (mur ? 1 : lerp(lisse(.5, 7, em), lisse(.4, .7, em), W.q))) : b0, T = RAME ? talusEn(b) : clamp(2.2 * (b - W.y), 5, 24), k = e <= 0 ? 0 : Math.max(lisse(0, T, e), lisse(0, 1, e / (e + em - .4)));
    const ond = RELIEF && !RAME && e < 4 && em > 1.5 ? (bruit(x / 2.7 + 3, z / 2.7 + 8) - .5) * .3 * (1 - lisse(0, 4, e)) * lisse(1.5, 3, em) : 0;   // (9/12, étape 5) la ligne de l'eau ondule (± 15 cm de sol : ± 70 cm sur la berge)
    return lerp(W.y - .35, b, lerp(k, 1, W.q)) + ond; };
  const sol = eaux.length ? solBerge : solSec;
  const bord = (x, z) => { const hx = Math.max(xa - x, x - xb, 0), hz = Math.max(za - z, z - zb, 0); let d = large(x, z).e; if (eaux.length) d = Math.min(d, Math.max(0, eauEn(x, z).e)); for (const p of places) if (d > 0) d = Math.min(d, Math.max(0, distPlace(p, x, z))); return d - MARGE_Z + Math.hypot(hx, hz); };   // la distance au bord de la zone (négative : dedans)
  // les distances à chaque voie, en un point. Après l'appel, D : f (bord de chaussée, négatif : dessus), t (bord extérieur du trottoir), p (pavés), a (sable), c (chemin de terre), et la voie la plus proche (k, s, u)
  const C8 = 8, grille = new Map();
  // une rue qui s'arrête sur une autre : son bout (un demi-disque) ne doit pas dépasser de l'autre côté, sinon la bordure d'en face fait une bosse
  for (const v of voies) { v.a0 = 0; v.a1 = v.L; for (const n of noeuds) { const q = n.v.find(o => o.k === v.k); if (!q || !n.v.some(o => o.k !== v.k && voies[o.k].sol === "chaussee" && !(VEL && (o.s < 1.5 || o.s > voies[o.k].L - 1.5)))) continue; if (q.s < 1.5) v.a0 = v.l / 2; if (q.s > v.L - 1.5) v.a1 = v.L - v.l / 2; } }
  /* (?monde=bd, 10/12, Kiki : « dès que tu fais une intersection, ça fait une bosse au trottoir d'en face ») une voie qui s'arrête sur une autre : son influence s'arrête net
     au milieu de l'autre (un demi-plan, pente 8 : continu). Le raccord reste arrondi de son côté ; de l'autre, la bordure et le trottoir restent droits */
  if (VEL && ZONE_BD()) for (const n of noeuds) for (const q of n.v) { const v = voies[q.k], fin = q.s < 1.5 ? 0 : q.s > v.L - 1.5 ? 1 : -1; if (fin < 0) continue;
    const o = n.v.find(w => w.k !== q.k && w.s > 1.5 && w.s < voies[w.k].L - 1.5); if (!o) continue; const w = voies[o.k]; let i = 0; while (i < w.n - 2 && w.S[i + 1] < o.s) i++;
    const tx = w.P[i + 1][0] - w.P[i][0], tz = w.P[i + 1][1] - w.P[i][1], l = Math.hypot(tx, tz) || 1, nx = -tz / l, nz = tx / l, jx = n.x, jz = n.z, j = fin ? Math.max(0, v.n - 8) : Math.min(v.n - 1, 7), sg = Math.sign((v.P[j][0] - jx) * nx + (v.P[j][1] - jz) * nz) || 1;
    (v.tee = v.tee || []).push({x: jx, z: jz, nx: nx * sg, nz: nz * sg}); }
  for (const v of voies) for (let i = 0; i + 1 < v.n; i++) { if (v.S[i + 1] < v.a0 || v.S[i] > v.a1) continue; const cle = Math.floor(v.P[i][0] / C8) * 4096 + Math.floor(v.P[i][1] / C8); if (!grille.has(cle)) grille.set(cle, []); grille.get(cle).push(v.k, i); }
  // pour chaque carré de 4 m : les seuls petits segments qui peuvent être les plus proches d'un de ses points (une dizaine au lieu de deux cents)
  const C4 = 4, CAND = new Map(), PORTEE_V = 17, carreV = (x, z) => {
    const ca = Math.floor(x / C4), cb = Math.floor(z / C4), cle = ca * 8192 + cb; let L = CAND.get(cle); if (L) return L;
    const mx = (ca + .5) * C4, mz = (cb + .5) * C4, cx = Math.floor(mx / C8), cz = Math.floor(mz / C8), par = new Map();
    for (let a = -3; a <= 3; a++) for (let c = -3; c <= 3; c++) { const G = grille.get((cx + a) * 4096 + cz + c); if (!G) continue;
      for (let n = 0; n < G.length; n += 2) { const k = G[n], i = G[n + 1], P = voies[k].P, ax = P[i][0], az = P[i][1], ux = P[i + 1][0] - ax, uz = P[i + 1][1] - az, t = clamp(((mx - ax) * ux + (mz - az) * uz) / (ux * ux + uz * uz || 1), 0, 1), d = Math.hypot(mx - ax - ux * t, mz - az - uz * t); let o = par.get(k); if (!o) { o = {b: 1e9, l: []}; par.set(k, o); } if (d < o.b) o.b = d; o.l.push([d, i]); } }
    const r = []; for (const k of [...par.keys()].sort((a, b) => a - b)) { const o = par.get(k); if (o.b > PORTEE_V + 2.9) continue; for (const [d, i] of o.l) if (d <= o.b + 5.7) r.push(k, i); }
    L = Int32Array.from(r); CAND.set(cle, L); return L; };
  const bD = new Float64Array(voies.length), bI = new Int32Array(voies.length), vu = new Int32Array(voies.length), pris = new Int32Array(voies.length); let tour = 0, np = 0;
  const parvis = [];   // (zone_plan.js) {k, sg, s0, s1, e} : le trottoir élargi de e mètres, d'un côté d'une voie, entre deux distances
  const D = {f: 99, t: 99, p: 99, a: 99, c: 99, ct: 99, r: 99, y: 99, b: 99, w: 99, o: 99, m: 99, k: -1, s: 0, u: 0, e: 99};
  const demi = (v, k, x, z) => { if (!v.evase) return v.l / 2; const i = bI[k], A = v.P[i], B = v.P[i + 1], ux = B[0] - A[0], uz = B[1] - A[1], w = clamp(((x - A[0]) * ux + (z - A[1]) * uz) / (ux * ux + uz * uz || 1), 0, 1), s = lerp(v.S[i], v.S[i + 1], w); let h = v.l / 2; for (const e of v.evase) h = Math.max(h, lerp(e.h, v.l / 2, lisse(0, e.l, Math.abs(s - e.s)))); return h; };
  const trottoirFini = (v, k, x, z, d) => { const i = bI[k]; let t = d - v.l / 2 - v.t; for (const w of [0, 1]) if (v.finT[w] && (w ? i > v.n - 12 : i < 10)) { const j = w ? v.n - 1 : 0, ex = x - v.P[j][0], ez = z - v.P[j][1], o = (ex * v.TX[j] + ez * v.TZ[j]) * (w ? 1 : -1), u = Math.abs(ez * v.TX[j] - ex * v.TZ[j]); if (o > -9) t = Math.max(t, o + Math.max(0, u - v.l / 2) * .8); } return t; };   // le trottoir s'arrête en biais, au bout de sa rue
  const coupeNette = (v, k, x, z) => { const d = Math.sqrt(bD[k]), i = bI[k]; for (const w of [0, 1]) if (v.net[w] && (w ? i > v.n - 4 : i < 2)) { const j = w ? v.n - 1 : 0, o = ((x - v.P[j][0]) * v.TX[j] + (z - v.P[j][1]) * v.TZ[j]) * (w ? 1 : -1); return Math.max(d, o + demi(v, k, x, z)); } return d; };   // au-delà du bout, la distance compte à partir de la coupe
  function champs(x, z) {
    tour++; np = 0; const L = carreV(x, z);
    for (let n = 0; n < L.length; n += 2) { const k = L[n], i = L[n + 1], P = voies[k].P, A = P[i], B = P[i + 1], ux = B[0] - A[0], uz = B[1] - A[1], ex = x - A[0], ez = z - A[1]; let t = (ex * ux + ez * uz) / (ux * ux + uz * uz || 1); t = t < 0 ? 0 : t > 1 ? 1 : t; const q = (ex - ux * t) ** 2 + (ez - uz * t) ** 2;
      if (vu[k] !== tour) { vu[k] = tour; bD[k] = q; bI[k] = i; pris[np++] = k; } else if (q < bD[k]) { bD[k] = q; bI[k] = i; } }
    const BD_Z = ZONE_BD();
    let f = 99, t = 99, p = 99, al = 99, ch = 99, cy = 99, e = 99, ko = -1, m = 0, kc = -1, kf = -1, gr = 99, ct = 99, kg = -1, kr = -1, ar = 99, grT = 99;
    for (let n = 0; n < np; n++) { const k = pris[n]; if (bD[k] > PORTEE_V * PORTEE_V) { vu[k] = 0; continue; } pris[m++] = k; const v = voies[k]; let d = v.net ? coupeNette(v, k, x, z) : Math.sqrt(bD[k]); if (v.tee) for (const c of v.tee) { const ex = x - c.x, ez = z - c.z; if (ex * ex + ez * ez < 900) { const sd = ex * c.nx + ez * c.nz; if (sd < 0) d = Math.max(d, -sd * 8); } } const dh = d - v.h; if (dh < e) { e = dh; ko = k; }
      if (v.sol === "chaussee") { const h = (VEL ? demi(v, k, x, z) : v.l / 2) - (v.genre ? GRIGNOTE(v, x, z) : 0), p2 = VEL && kf >= 0 && paires.has(k * 512 + kf); f = unionRonde(f, d - h, p2 ? .05 : RC); t = unionRonde(t, v.finT ? trottoirFini(v, k, x, z, d) : d - h - v.t, p2 ? .05 : RT); kf = k; if (VEL && !v.t) { const a = d - h - (v.genre ? ACCOT_GENRE(v, x, z) : ACCOT(x, z)), r = kc >= 0 && paires.has(k * 512 + kc) ? .05 : 5; ch = unionRonde(ch, a, r); if (v.genre) { gr = unionRonde(gr, a, kg >= 0 && paires.has(k * 512 + kg) ? .05 : 5); kg = k; if (a < ar) { ar = a; kr = k; } } else ct = unionRonde(ct, a, r); kc = k; } } else if (v.sol === "paves") p = unionRonde(p, d - v.l / 2, 1); else if (v.sol === "cyclable") cy = unionRonde(cy, d - v.l / 2, 3); else if (v.sol === "terre") { const a = d - (VEL ? demi(v, k, x, z) : v.l / 2) + (v.lt ? (v.l - v.lt) / 2 : 0), r = VEL ? (kc >= 0 && paires.has(k * 512 + kc) ? .05 : 5) : 2; ch = unionRonde(ch, a, r); ct = unionRonde(ct, a, r); if (VEL && BD_Z) grT = Math.min(grT, a); kc = k; } else al =   /* (?monde=bd) l'accotement passe aussi sous un chemin : au débouché, la terre s'efface en points sur lui, dans la même courbe */ unionRonde(al, d - v.l / 2, 2.5); }
    np = m;
    if (grT < 99) gr = unionRonde(gr, Math.max(grT, f - 4), 1.5);   // (10/12, Kiki : un liseré gris tout le long des chemins de terre) l'accotement d'un chemin n'existe qu'à son débouché sur une route (4 m), pour que la terre s'y efface en points ; ailleurs l'herbe arrive droit sur la terre
    // (étape 15) les pistes cyclables : une bande plantée, puis la piste ; là où une rue coupe l'avenue, la bande s'arrête avant elle et la piste s'évase pour qu'on y tourne
    let y = cy < 7 && f < 7 ? unionRonde(cy, f, 4) : cy, bn = 99; if (VEL) for (let n = 0; n < np; n++) { const k = pris[n], v = voies[k]; if (!v.piste) continue; const eb = Math.sqrt(bD[k]) - v.l / 2; if (eb > 16) continue; let fo = 99; for (let j = 0; j < np; j++) { const o = voies[pris[j]]; if (pris[j] !== k && o.sol === "chaussee") fo = Math.min(fo, Math.sqrt(bD[pris[j]]) - o.l / 2); }
      y = Math.min(y, unionRonde(Math.abs(eb - v.piste.b - v.piste.l / 2) - v.piste.l / 2, fo, 4)); bn = Math.min(bn, Math.max(.2 - eb, eb - v.piste.b, 7 - fo)); }
    for (const q of places) if (x > q.x0 - 17 && x < q.x1 + 17 && z > q.z0 - 17 && z < q.z1 + 17) p = unionRonde(p, distPlace(q, x, z), .5);
    if (parvis.length && t < 12) for (const q of parvis) { if (vu[q.k] !== tour) continue; const v = voies[q.k], w = surVoieZ(v, x, z, bI[q.k] - 1, bI[q.k] + 1), o = q.sg * w.u - v.h; t = Math.min(t, Math.max(q.s0 - w.s, w.s - q.s1, o - q.e, -o - 2)); }   // le trottoir élargi devant les boutiques
    // (lot 2) l'eau : w la distance au bord, o la distance au tablier d'un pont, m la pierre du bord d'un quai ; la promenade sablée d'un quai compte comme une allée
    if (eaux.length) { eauEn(x, z); let o = 99; if (W.e < 9 && PORTS.length) for (let n = 0; n < np; n++) { const v = voies[pris[n]]; if (v.ponts && surPont(v, v.S[bI[v.k]])) o = Math.min(o, Math.sqrt(bD[v.k]) - v.hp); }
      D.w = W.e; D.o = o; D.m = 99; const b = W.e < 22 && W.k >= 0 ? bergeEn(eaux[W.k], W.u, W.s) : null; if (W.e < 12 && W.q > 0) D.m = Math.max(W.e - (b && b.pierre || .55), (.8 - W.q) * 18, -o);
      { const t = RAME && b && b.bouts ? b.bouts.find(q => W.s >= q.a && W.s < q.b) || b : b; if (t && t.prom) al = unionRonde(al, Math.max(W.e - t.prom, (t.a || 0) + 5 - W.s, W.s - (t.b === undefined ? 1e6 : t.b) + 5), 1); } }
    D.f = f; D.t = t; D.p = p; D.a = al; D.c = ch; D.ct = ct; D.r = gr; D.kr = kr; D.ar = ar; D.y = y; D.b = bn; D.k = ko; D.e = e; return D;
  }
  /* la place d'un point le long de la voie k : D.s (la distance depuis son début), D.u (l'écart, + = à droite) ; à demander juste après champs(x, z) */
  const place = (k, x, z) => { const v = voies[k], ici = vu[k] === tour, q = surVoieZ(v, x, z, ici ? bI[k] - 3 : 0, ici ? bI[k] + 3 : v.n); D.s = q.s; D.u = q.u; return D; };
  const proches = () => { const o = {}; for (let n = 0; n < np; n++) { const k = pris[n]; o[k] = Math.sqrt(bD[k]) - voies[k].h; } return o; };   // la distance au bord de chaque voie proche ; à demander juste après champs(x, z)
  const arrondi = () => { let n = 0; for (let i = 0; i < np; i++) { const k = pris[i]; if (voies[k].sol === "chaussee" && Math.sqrt(bD[k]) - voies[k].l / 2 < RC + .4) n++; } return n > 1; };   // est-on dans l'arrondi d'un coin de rue ? à demander juste après champs(x, z)
  const ecart = k => vu[k] === tour ? Math.sqrt(bD[k]) - voies[k].l / 2 : 99;   // la distance au bord de la voie k ; à demander juste après champs(x, z)
  const enVoie = (v, s, u = 0) => { s = clamp(s, 0, v.L); let i = Math.min(v.n - 2, Math.max(0, Math.floor(s / v.L * (v.n - 1)))); while (i > 0 && v.S[i] > s) i--; while (i < v.n - 2 && v.S[i + 1] < s) i++; const w = (s - v.S[i]) / (v.S[i + 1] - v.S[i] || 1), tx = lerp(v.TX[i], v.TX[i + 1], w), tz = lerp(v.TZ[i], v.TZ[i + 1], w), d = Math.hypot(tx, tz) || 1;
    return {x: lerp(v.P[i][0], v.P[i + 1][0], w) - tz / d * u, z: lerp(v.P[i][1], v.P[i + 1][1], w) + tx / d * u, tx: tx / d, tz: tz / d}; };   // un point de la voie (u : l'écart, + = à droite), et sa direction
  // (étape 15) à vélo, la chaussée est une marche plus bas que les trottoirs, sauf : au bout d'une rue qui devient une route, sur une route de campagne, sur un « bateau », et là où une piste cyclable la traverse
  const enEau = (v, s, u = 0) => { s = clamp(s, 0, v.L); let i = Math.min(v.n - 2, Math.max(0, Math.floor(s / v.L * (v.n - 1)))); while (i > 0 && v.S[i] > s) i--; while (i < v.n - 2 && v.S[i + 1] < s) i++; const w = (s - v.S[i]) / (v.S[i + 1] - v.S[i] || 1), tx = lerp(v.TX[i], v.TX[i + 1], w), tz = lerp(v.TZ[i], v.TZ[i + 1], w), d = Math.hypot(tx, tz) || 1; return {x: lerp(v.P[i][0], v.P[i + 1][0], w) - tz / d * u, z: lerp(v.P[i][1], v.P[i + 1][1], w) + tx / d * u, tx: tx / d, tz: tz / d, h: lerp(v.H[i], v.H[i + 1], w)}; };   // un point de l'eau (s le long, u : l'écart, + = à droite), et sa demi-largeur
  const plats = [], croisements = [], boutsV = voies.map(() => []), avec = voies.map(() => []), RAMPE = 1.1;
  if (VEL) {
    const auBout = q => q.s < 1.5 || q.s > voies[q.k].L - 1.5, rues = n => n.v.filter(q => voies[q.k].sol === "chaussee");
    for (const n of noeuds) { const L = rues(n); if (L.length < 2) continue; n.bout = L.length === 2 && L.every(auBout);
      for (const q of L) for (const w of L) { if (w === q) continue; const v = voies[q.k], o = voies[w.k];
        if (n.bout) { if (v.t && !o.t) boutsV[q.k].push(q.s); continue; } if (!v.t && o.t) avec[q.k].push([q.s, o.h]);
        if (!o.piste || auBout(w)) continue; const e = enVoie(v, q.s), f = enVoie(o, w.s), sn = Math.max(.35, Math.abs(e.tx * f.tz - e.tz * f.tx)), mi = o.l / 2 + o.piste.b + o.piste.l / 2;
        for (const sg of [-1, 1]) { const s = q.s + sg * mi / sn; if (s < 0 || s > v.L) continue; const a = q.s + sg * (mi - 2.1) / sn, b = q.s + sg * (mi + 4.4) / sn, p = enVoie(v, s); plats.push({k: q.k, s0: Math.min(a, b), s1: Math.max(a, b)}); croisements.push({k: q.k, s, ka: w.k, x: p.x, z: p.z, dx: f.tx, dz: f.tz, l: v.l / 2 / sn, w: o.piste.l / 2}); } } }
    // (lot 2) une piste cyclable à elle seule qui touche ou coupe une rue : la chaussée monte au niveau du trottoir, et la traversée est peinte
    for (const n of noeuds) { const c = n.v.find(q => voies[q.k].sol === "cyclable"); if (!c) continue; for (const q of rues(n)) { const v = voies[q.k], o = voies[c.k], e = enVoie(v, q.s), f = enVoie(o, c.s), sn = Math.max(.35, Math.abs(e.tx * f.tz - e.tz * f.tx)); if (sn < .8) continue; const m = surVoieZ(v, f.x, f.z), p = enVoie(v, m.s); plats.push({k: q.k, s0: m.s - 4.2, s1: m.s + 4.2, raison: "piste"}); if (c.s < 1.5 || c.s > o.L - 1.5) continue;   // (25/11, Kiki) une piste qui part d'une rue commence pile au trottoir, rien de peint sur la chaussée ; seule une piste qui la coupe y est peinte
      croisements.push({k: q.k, s: m.s, ka: c.k, x: p.x, z: p.z, dx: f.tx, dz: f.tz, l: v.l / 2 / sn, w: o.l / 2}); } }
    for (const b of z0.bateaux || []) plats.push({k: voies.findIndex(v => v.id === b.v), s0: b.s0, s1: b.s1, raison: b.raison}); }
  const platsDe = voies.map((v, k) => plats.filter(p => p.k === k)), rampe = (k, s) => { let m = -99; for (const p of platsDe[k]) m = Math.max(m, Math.min(s - p.s0, p.s1 - s)); return m; };
  const marche = (k, s) => { let m = voies[k].t ? 1 : 0; for (const b of boutsV[k]) m *= lisse(0, 16, Math.abs(s - b)); for (const [b, h] of avec[k]) m = Math.max(m, 1 - lisse(h + 1, h + 10, Math.abs(s - b))); return .12 * m * (1 - clamp(1 + rampe(k, s) / RAMPE, 0, 1)); };
  /* de combien la chaussée est plus basse que le sol voisin, au point de champs(x, z) ; entre deux rues, un mélange : jamais une marche au milieu d'un carrefour */
  const creux = (x, z) => { let w = 0, y = 0; for (let n = 0; n < np; n++) { const k = pris[n], v = voies[k]; if (v.sol !== "chaussee") continue; const e = Math.sqrt(bD[k]) - v.l / 2; if (e > 2.5) continue; const q = (2.5 - e) ** 3; w += q; y += q * marche(k, surVoieZ(v, x, z, bI[k] - 2, bI[k] + 2).s); } return w ? y / w : 0; };
  const emEn = (x, z) => { const g = large(x, z).e; return g >= 26 ? g : g <= 16 ? fine(x, z).e : lerp(fine(x, z).e, g, lisse(16, 26, g)); };   // (10/12) la distance au bord de la voie la plus proche, partout (les règles du sol de la feuille de style)
  /* (12/12, Bulle lot 5, le niveau cuit sur le PC) les hauteurs déjà votées des trames (calculées au premier besoin : NaN = pas encore), pour que le
     PC les livre toutes faites (outils/preparer_sols.cjs) ; reprendreTrames les recopie avant tout calcul, seulement si les dimensions sont les mêmes.
     Une case reprise vaut exactement ce que le vote aurait donné (même code, mêmes données : la clé du niveau cuit le garantit). */
  const TRAMES = {large, fine, rtr: RTR}, trames = () => Object.fromEntries(Object.entries(TRAMES).filter(([, t]) => t).map(([k, t]) => [k, t.T])),
    reprendreTrames = o => { let n = 0; for (const [k, t] of Object.entries(TRAMES)) { const a = t && t.T, b = o && o[k]; if (!a || !b || a.pas !== b.pas || a.nx !== b.nx || a.nz !== b.nz) continue;
      for (const c of ["H", "E", "T"]) if (a[c] && b[c] && a[c].length === b[c].length) a[c].set(b[c]); n++; } return n; };
  return {creuxL:relief20 && relief20.creuxL,coupeBord:relief20 && relief20.coupeBord,trames, reprendreTrames, talusEn: (x, z) => TALUS ? fine(x, z).wt : 0, emEn, velo: VEL, rame: RAME, RJ, rampeEn, plats, fosseEn, croisements, rampe, creux, RAMPE, zone: true, graine: z0.graine || 1, donnees: z0, voies, places, noeuds, RC, MARGE: MARGE_Z, xa, xb, za, zb, parvis, sol, bord, champs, place, ecart, proches, arrondi, surVoieZ, enVoie, distPlace, aires, aireEn, D, eaux, W, eauEn, enEau, quaiEn, bergeEn, bergesDe, surPont, PORTS};
})();
const SUR_PLAN = !!(NIVEAU.plan || NIVEAU.zone);   // la piste est posée sur une ville (plan.js ou zone.js) : ses longueurs sont exactes
