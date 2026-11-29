/* ============ le dresseur du vélo 3D (29/11, lot 0 : trois versions à comparer ; 30/11, lot 2 : Kiki a choisi B, c'est LE dresseur) ============ */
// Kiki (29/11) : le dresseur à facettes est « horrible, terrifiant » de face, les cheveux ratés de dos ; il veut un personnage avec du
// charme, fait par le code comme le reste du monde (léger, même style), qu'on pourra habiller plus tard (garde-robe à débloquer).
// Ce qui change par rapport au dresseur à facettes de cycliste.js (plus montré depuis le 30/11 ; ses outils, la pose et le fantôme, servent encore) :
//   1. UN SEUL corps qui se plie : une peau d'un seul tenant posée sur 12 os (le bassin et le dos, la tête, les cuisses, les tibias, les
//      pieds, les bras, les avant-bras). Chaque sommet suit un ou deux os ; autour d'un genou, d'un coude, de la hanche, de l'épaule et du
//      cou, il passe en douceur de l'un à l'autre (plus de blocs rigides ni de boules aux articulations). La peau est recalculée à chaque
//      image (quelques milliers de sommets : moins d'une demi-milliseconde), les facettes restent nettes (une normale par triangle).
//   2. Un visage en pixel art, dessiné en petits carrés posés sur la tête (aucune image) : de grands yeux qui clignent, des joues, un sourire.
//   3. De vraies mèches de cheveux : des cônes courbés, aplatis, qui partent du crâne.
// La pose est celle de cycliste.js (mêmes os, même cinématique inverse : pieds sur les pédales, mains au guidon, danseuse, roue libre,
// pied à terre à l'arrêt), ses longueurs prises dans la version. Le repos des articulations = la pose d'un coup de pédale ordinaire :
// à cette pose, la peau n'est déformée nulle part.
// LOT 2 (30/11) : B se montre partout où l'on voit le vélo 3D (« Tout en 3D ») : en course, au menu, dans le film de fin, à l'arrêt, et
// en fantôme (fantome.js copie le vélo avec ses enfants : la copie du dresseur partage la même géométrie, donc reprend la pose toute seule).
// Les épaules (30/11, Kiki : « elles remontent beaucoup ») : plus basses et plus près du cou (epauleY, epauleX), un haut du buste arrondi,
// des manches plus fines en haut, qui suivent davantage le dos.
// Pour essayer les autres : ?dresseur=A (petit héros) ou C (sportif), ou ?essais=1 : en jeu, trois boutons pour changer et « Planche »
// (dos, trois-quarts, côté, face, visage, à l'arrêt, les trois versions ; aussi drPlanche() dans la console). ?regard=180 : la caméra fixe
// autour du vélo (0 = de dos).

const DR_VERSIONS = {
  A: {nom: "A · Petit héros", tete: [.19, .2, .182], cou: .43, teteH: .2, epauleY: .365, epauleX: .136, hanche: .088, torse: [.9, .94], membre: 1.12, main: 1.25, pied: 1.18,
    cheveux: "pointes", iris: "#6A3E2A", yeux: [
      "................",
      "..bbb......bbb..",
      "...kk......kk...",
      "..kwwk....kwwk..",
      "..kwpk....kwpk..",
      "..kppk....kppk..",
      "..kiik....kiik..",
      "...kk......kk...",
      ".rr..........rr.",
      "......mmmm......",
      ".......tt.......",
    ], ferme: [
      "................",
      "..bbb......bbb..",
      "................",
      "................",
      "................",
      "..kkkk....kkkk..",
      "...kk......kk...",
    ]},
  B: {nom: "B · Entre les deux", tete: [.165, .172, .156], cou: .44, teteH: .175, epauleY: .375, epauleX: .142, hanche: .092, torse: [1, 1], membre: 1, main: 1.08, pied: 1.05,
    cheveux: "meches", iris: "#3E4E86", yeux: [
      "................",
      "...bbb....bbb...",
      "..kkkk....kkkk..",
      "...wpp....wpp...",
      "...ppp....ppp...",
      "...pip....pip...",
      "................",
      "..r..........r..",
      "......m..m......",
      ".......mm.......",
    ], ferme: [
      "................",
      "...bbb....bbb...",
      "................",
      "................",
      "..kkkk....kkkk..",
      "...kkk....kkk...",
    ]},
  C: {nom: "C · Sportif", tete: [.142, .152, .136], cou: .45, teteH: .16, epauleY: .385, epauleX: .156, hanche: .095, torse: [1.05, 1.02], membre: .96, main: 1, pied: 1,
    cheveux: "court", iris: "#5A3A26", yeux: [
      "................",
      "..bbbb....bbbb..",
      "................",
      "...kkk....kkk...",
      "...wpp....wpp...",
      "...ppi....ppi...",
      "................",
      "..r..........r..",
      ".....m....m.....",
      "......mmmm......",
    ], ferme: [
      "................",
      "..bbbb....bbbb..",
      "................",
      "................",
      "...kkk....kkk...",
    ]},
};
const DR = {version: "B", essais: false, V: null, m: null, os: {}, rest: {}, inv: {}, arret: 1, lacet: 0, tangage: 0, cligne: 0, prochain: 3, regard: null, boutons: null};
const DR_OS = ["torse", "tete", "cuisse-1", "cuisse1", "tibia-1", "tibia1", "pied-1", "pied1", "bras-1", "bras1", "avantBras-1", "avantBras1"];
const DR_IDX = Object.fromEntries(DR_OS.map((n, i) => [n, i]));
(function choisirVersion() {   // B par défaut ; ?dresseur=A|B|C ou ?essais=1 : les boutons des versions et la planche
  const v = (PARAMS.get("dresseur") || "").toUpperCase(); if (DR_VERSIONS[v]) DR.version = v;
  DR.essais = !!DR_VERSIONS[v] || PARAMS.has("essais");
})();

/* ---- la peau : chaque sommet = un os principal et sa place dans cet os, un second os et son poids ; une couleur ; un groupe (visage : 1 yeux ouverts, 2 fermés) ---- */
class Peau {
  constructor() { this.b0 = []; this.p0 = []; this.b1 = []; this.w = []; this.c = []; this.grp = []; this.nl = []; this.inf = null; this.groupe = 0; this.normale = null; }
  // normale(p) : une peau lisse (la normale de la vraie surface en chaque sommet, seulement sur un os rigide : le visage) ; sinon des facettes
  // a, b, c : dans le repère de dessin du moment (this.inf les traduit en os) ; vers : le dehors, pour tourner le triangle du bon côté
  tri(a, b, c, col, vers) {
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    if (vers && n[0] * vers[0] + n[1] * vers[1] + n[2] * vers[2] < 0) { const t = b; b = c; c = t; }
    for (const p of [a, b, c]) { const [b0, q, b1, w] = this.inf(p), nn = this.normale ? this.normale(p) : [0, 0, 0]; this.b0.push(b0); this.p0.push(q[0], q[1], q[2]); this.b1.push(b1); this.w.push(w); this.c.push(col[0], col[1], col[2]); this.grp.push(this.groupe); this.nl.push(nn[0], nn[1], nn[2]); }
  }
  quad(a, b, c, d, col, vers) { this.tri(a, b, c, col, vers); this.tri(a, c, d, col, vers); }
}
const dr3 = f => typeof THREE !== "undefined" ? f() : null;   // (le moteur tourne aussi sans dessin, pour les contrôles : rien de 3D au chargement)
const rigide = os => p => [DR_IDX[os], p, -1, 0];

// un tube le long de y : anneaux [y, a (demi-largeur sur x), b (sur z), cx, cz], col(i) la couleur du tronçon i ; bas / haut : fermés
function drTube(P, R, col, n = 8, o = {}) {
  const pt = (r, t) => [(r[3] || 0) + Math.cos(t) * r[1], r[0], (r[4] || 0) + Math.sin(t) * r[2]];
  for (let i = 0; i < R.length - 1; i++) {
    const r0 = R[i], r1 = R[i + 1], c = typeof col === "function" ? col(i) : col, dy = r1[0] - r0[0], dr = (r0[1] + r0[2] - r1[1] - r1[2]) / 2;
    for (let k = 0; k < n; k++) {
      const t0 = (k + .5) / n * Math.PI * 2, t1 = (k + 1.5) / n * Math.PI * 2, tm = (t0 + t1) / 2;
      P.quad(pt(r0, t0), pt(r0, t1), pt(r1, t1), pt(r1, t0), c, [Math.cos(tm) * dy, dr, Math.sin(tm) * dy]);
    }
  }
  const capot = (r, s, c) => { for (let k = 0; k < n; k++) { const t0 = (k + .5) / n * Math.PI * 2, t1 = (k + 1.5) / n * Math.PI * 2; P.tri([r[3] || 0, r[0], r[4] || 0], pt(r, t0), pt(r, t1), c, [0, s, 0]); } };
  if (o.bas) capot(R[0], -1, typeof col === "function" ? col(0) : col);
  if (o.haut) capot(R[R.length - 1], 1, typeof col === "function" ? col(R.length - 2) : col);
}
// une boule (ellipsoïde) à facettes ; col(m) selon la direction, garde(m) : n'en garder qu'une partie
function drBoule(P, cx, cy, cz, rx, ry, rz, col, garde = null, nl = 12, nb = 8) {
  const U = (i, j) => { const th = i / nl * Math.PI * 2, ph = -Math.PI / 2 + j / nb * Math.PI; return [Math.cos(ph) * Math.cos(th), Math.sin(ph), Math.cos(ph) * Math.sin(th)]; };
  const S = u => [cx + u[0] * rx, cy + u[1] * ry, cz + u[2] * rz], f = typeof col === "function" ? col : () => col;
  for (let j = 0; j < nb; j++) for (let i = 0; i < nl; i++) {
    const A = U(i, j), B = U(i + 1, j), C = U(i + 1, j + 1), E = U(i, j + 1), m = nrm([A[0] + B[0] + C[0] + E[0], A[1] + B[1] + C[1] + E[1], A[2] + B[2] + C[2] + E[2]]);
    if (garde && !garde(m)) continue;
    const v = [m[0] / rx, m[1] / ry, m[2] / rz];
    if (j === 0) P.tri(S(A), S(C), S(E), f(m), v); else if (j === nb - 1) P.tri(S(A), S(B), S(C), f(m), v); else P.quad(S(A), S(B), S(C), S(E), f(m), v);
  }
}
// une mèche : un cône courbé et aplati, de la racine S, partant vers d, qui se courbe de « courbe » (en mètres au bout), long de l, large de r
function drMeche(P, S, d, courbe, l, r, col, centre, n = 5, seg = 4) {
  const D = nrm(d), C = t => [S[0] + D[0] * l * t + courbe[0] * t * t, S[1] + D[1] * l * t + courbe[1] * t * t, S[2] + D[2] * l * t + courbe[2] * t * t];
  const sec = t => {
    const c = C(t), c2 = C(Math.min(1, t + .05)), c1 = C(Math.max(0, t - .05)), T = nrm([c2[0] - c1[0], c2[1] - c1[1], c2[2] - c1[2]]);
    let U = [c[0] - centre[0], c[1] - centre[1], c[2] - centre[2]]; const k = U[0] * T[0] + U[1] * T[1] + U[2] * T[2]; U = nrm([U[0] - T[0] * k, U[1] - T[1] * k, U[2] - T[2] * k]);
    const W = [T[1] * U[2] - T[2] * U[1], T[2] * U[0] - T[0] * U[2], T[0] * U[1] - T[1] * U[0]], rr = r * Math.pow(1 - t, .75);
    return {c, pts: Array.from({length: n}, (_, i) => { const a = i / n * Math.PI * 2; return [c[0] + U[0] * Math.cos(a) * rr * .5 + W[0] * Math.sin(a) * rr, c[1] + U[1] * Math.cos(a) * rr * .5 + W[1] * Math.sin(a) * rr, c[2] + U[2] * Math.cos(a) * rr * .5 + W[2] * Math.sin(a) * rr]; })};
  };
  const ss = Array.from({length: seg}, (_, i) => sec(i / seg)), bout = C(1);
  for (let i = 0; i < seg; i++) for (let k = 0; k < n; k++) {
    const a = ss[i], ka = (k + 1) % n, ton = k % 2 ? col : fonce(col, .9);
    if (i === seg - 1) { const m = a.pts[k]; P.tri(a.pts[k], a.pts[ka], bout, ton, [m[0] - a.c[0], m[1] - a.c[1], m[2] - a.c[2]]); continue; }
    const b = ss[i + 1], m = a.pts[k]; P.quad(a.pts[k], a.pts[ka], b.pts[ka], b.pts[k], ton, [m[0] - a.c[0], m[1] - a.c[1], m[2] - a.c[2]]);
  }
}

/* ---- la pose (celle de cycliste.js, aux longueurs de la version) : remplit DR.os[nom] = une matrice dans le repère du vélo ---- */
const dr_P = dr3(() => new THREE.Vector3()), dr_Y = dr3(() => new THREE.Vector3()), dr_X = dr3(() => new THREE.Vector3()), dr_Z = dr3(() => new THREE.Vector3(1, 0, 0)), dr_H = dr3(() => new THREE.Vector3()), dr_T = dr3(() => new THREE.Vector3()),
  dr_A = dr3(() => new THREE.Vector3()), dr_f = dr3(() => new THREE.Vector3()), dr_po = dr3(() => new THREE.Vector3()), dr_p = dr3(() => new THREE.Vector3()), dr_q = dr3(() => new THREE.Vector3()), dr_e = dr3(() => new THREE.Euler(0, 0, 0, "YZX")), dr_qt = dr3(() => new THREE.Quaternion()), dr_un = dr3(() => new THREE.Vector3(1, 1, 1));
/* (lot 3, 29/11) les points d'appui viennent du vélo (VELO.accroches, fabriqués par moteur/cadre.js) : un VTT ou un vélo de course ont
   d'autres appuis, le dresseur s'y pose tout seul. Une « posture » facultative (VELO.accroches.posture) : dos (penché du dos assis, en radians),
   danseuse, groupe (ramassé en descente), coudes (1 = comme le vélo de ville, plus = coudes plus ouverts). Sans elles : le vélo de ville. */
const DR_POSTURE = {dos: .52, danseuse: .8, groupe: .98, coudes: 1};
function drAppuis() {
  const a = (typeof VELO !== "undefined" && VELO.accroches) || {};
  if (DR.ap && DR.apDe === a) return DR.ap;
  const s = a.selle || [-.22, .955], pd = a.pedalier || [-.02, .3], pg = a.poignees || [-.08, .99, .26];
  DR.apDe = a;
  return DR.ap = {sx: s[0], sy: s[1], px: pd[0], py: pd[1], man: a.manivelle || .17, ped: a.pedale || .135, gx: pg[0], gy: pg[1], gz: Math.abs(pg[2]), po: Object.assign({}, DR_POSTURE, a.posture || {})};
}
function drAvant(x, y, z, out) { const a = VELO.avant.rotation.y, c = Math.cos(a), s = Math.sin(a), piv = VELO.avant.position.x; return out.set(piv + x * c + z * s, y, -x * s + z * c); }
function drPose(t, dt, S, e, repos = false) {
  const V = DR.V, B = DR.os, A = drAppuis(), po = A.po, k = x => clamp(dt * x, 0, 1), c = e.c, deb = repos ? 0 : VELO.debout, grp = repos ? 0 : VELO.groupe || 0, air = repos ? 0 : M.sorti || 0, choc = repos ? 0 : VELO.choc;
  if (!repos) { DR.arret += ((e.roule ? 0 : 1) - DR.arret) * k(2.2); CY.arret = DR.arret; }
  const arr = repos ? 0 : lisse(0, 1, DR.arret), pedale = 1 - arr, AS = A.sy + .08;   // AS : le bassin assis, 8 cm au-dessus du dessus de la selle
  dr_P.set(A.sx - .015, AS + .008 * Math.abs(Math.sin(c)) * (1 - deb) * pedale, 0);
  dr_P.lerp(dr_p.set(A.sx + .09, A.sy + .145, -e.balance * .07), deb).lerp(dr_p.set(A.sx - .055, AS - .01, 0), grp * (1 - deb)).lerp(dr_p.set(A.sx + .12, .925, .03), arr);
  dr_P.y += .05 * air - .06 * choc;
  const th = lerp(lerp(lerp(po.dos, po.danseuse, deb), po.groupe, grp * (1 - deb)), .2, arr) + .22 * choc, ro = (.05 * Math.sin(c) * (1 - deb) - e.balance * .16) * pedale;
  dr_Y.set(Math.sin(th), Math.cos(th) * Math.cos(ro), Math.cos(th) * Math.sin(ro));
  orienter(B.torse, dr_P, dr_Y, dr_Z); dr_X.setFromMatrixColumn(B.torse.matrix, 0);
  // la tête : au bout du cou, plus droite que le dos ; elle regarde dans le virage, son Pokémon ou toi à l'arrêt ; elle cligne des yeux
  dr_H.copy(dr_P).addScaledVector(dr_Y, V.cou).addScaledVector(dr_p.copy(dr_Y).lerp(dr_q.set(0, 1, 0), .75).normalize(), V.teteH);
  let lv = repos ? 0 : -VELO.braq * 1.4, tv = lerp(-.1, .12, grp);
  if (arr > .5) {
    const toi = ((t * .16) % 1) > .42; tv = -.42; lv = 0;
    if (toi) { VELO.g.updateMatrixWorld(); dr_p.copy(camera.position); VELO.g.worldToLocal(dr_p).sub(dr_H);
      lv = clamp(-Math.atan2(dr_p.z, dr_p.x), -1.15, 1.15); tv = clamp(Math.atan2(dr_p.y, Math.hypot(dr_p.x, dr_p.z)), -.3, .35); }
  }
  if (repos) { DR.lacet = 0; DR.tangage = -.1; } else { DR.lacet += (lv - DR.lacet) * k(5); DR.tangage += (tv - DR.tangage) * k(5); }
  const roulis = repos ? 0 : -(VELO.incl + e.balance * .09) * .55 + ro * .3;
  dr_e.set(roulis, DR.lacet, DR.tangage + Math.sin(c * 2) * .012 * pedale); B.tete.matrix.compose(dr_H, dr_qt.setFromEuler(dr_e), dr_un);
  // les jambes : les pieds sur les pédales ; à l'arrêt, le pied du côté où le vélo penche se pose par terre
  const pied = VELO.incl >= 0 ? 1 : -1;
  for (const s of [-1, 1]) {
    const phi = s > 0 ? c : c + Math.PI, px = A.px - s * A.man * Math.sin(c), py = A.py - s * A.man * Math.cos(c) + .015, tf = -.08 - .14 * Math.cos(phi);
    let fx = Math.cos(tf), fy = Math.sin(tf);
    dr_T.set(px - fx * .095 - fy * .075, py - fy * .095 + fx * .075, s * A.ped);
    if (s === pied && arr > 0) { const zs = s * .33; dr_T.lerp(dr_p.set(A.sx + .09, -zs * Math.tan(VELO.incl) + .08, zs), arr); fx = lerp(fx, 1, arr); fy = lerp(fy, 0, arr); }
    dr_A.copy(dr_P).addScaledVector(dr_X, -s * V.hanche).addScaledVector(dr_Y, -.02);
    dr_po.set(1, .25, s * .3).normalize();
    deuxOs(B["cuisse" + s], B["tibia" + s], dr_A, dr_T, V.cuisse, V.tibia, dr_po, dr_f);
    orienter(B["pied" + s], dr_f, dr_q.set(fx, fy, 0), dr_p.set(-fy, fx, 0));
  }
  // les bras : des épaules aux poignées, les coudes vers l'extérieur
  for (const s of [-1, 1]) {
    dr_A.copy(dr_P).addScaledVector(dr_Y, V.epauleY).addScaledVector(dr_X, -s * V.epauleX);
    drAvant(A.gx, A.gy, s * A.gz, dr_T);
    dr_po.set(-.55 - grp * .3, -.35, s * (1 + grp) * po.coudes).normalize();
    deuxOs(B["bras" + s], B["avantBras" + s], dr_A, dr_T, V.bras, V.avantBras, dr_po, dr_f);
  }
}

/* ---- la fabrication : le corps, les habits de base (t-shirt, pantalon, baskets, bracelets), la tête, le visage, les cheveux ---- */
function drConstruire() {
  if (DR.m) { DR.m.parent && DR.m.parent.remove(DR.m); DR.m.geometry.dispose(); DR.m = null; }
  const V = DR.V = Object.assign({cuisse: .46, tibia: .45, bras: .29, avantBras: .28}, DR_VERSIONS[DR.version]), T = tenue();
  for (const n of DR_OS) DR.os[n] = {matrix: new THREE.Matrix4(), matrixWorldNeedsUpdate: false};
  // le repos : la pose d'un coup de pédale ordinaire (manivelle à plat)
  const av0 = VELO.avant.rotation.y; VELO.avant.rotation.y = 0;
  drPose(0, 0, {}, {c: Math.PI / 2, v: 5, roule: true, libre: false, balance: 0, vibre: 0}, true);
  VELO.avant.rotation.y = av0;
  for (const n of DR_OS) { DR.rest[n] = DR.os[n].matrix.clone(); DR.inv[n] = DR.rest[n].clone().invert(); }
  const P = new Peau(), g = V.membre, [lt, pt] = V.torse;
  // passer d'un os à l'autre en douceur : w = le poids de l'os b1 (0 à 1) ; p est dans le repère de b0
  const vers = (b0, p, b1, w) => [DR_IDX[b0], p, w > .001 ? DR_IDX[b1] : -1, w > .001 ? w : 0];

  // le bassin et le dos (repère du torse : y le long du dos, z vers l'avant, x vers sa gauche), le cou qui passe à la tête
  P.inf = p => vers("torse", p, "tete", lisse(V.cou + .02, V.cou + .13, p[1]));
  const R = [[-.085, .118, .094, 0, -.004], [-.04, .132, .104, 0, 0], [.02, .146, .11, 0, .004], [.055, .148, .112, 0, .006], [.055, .156, .118, 0, .006], [.07, .156, .118, 0, .006],
    [.16, .148, .112, 0, .008], [V.cou - .15, .156, .114, 0, .006], [V.cou - .085, .154, .114, 0, .004], [V.cou - .05, .136, .106, 0, 0],
    [V.cou - .028, .104, .086, 0, -.004], [V.cou - .018, .072, .064, 0, -.002], [V.cou - .018, .056, .052, 0, 0]]
    .map(r => [r[0], r[1] * lt, r[2] * pt, r[3], r[4]]);
  drTube(P, R, i => i < 3 ? T.pan : i < 5 ? T.vesO : T.ves, 10, {bas: true});
  drTube(P, [[V.cou - .06, .08, .07, 0, .006], [V.cou - .018, .074, .064, 0, .002]], T.acc, 10);   // le col rond
  drTube(P, [[V.cou - .03, .056, .052], [V.cou + .06, .052, .05], [V.cou + .16, .05, .048]], T.peau, 8);   // le cou (le haut rentre dans la tête)

  // les jambes : un seul tube de la hanche à la cheville, qui passe de la cuisse au tibia autour du genou ; le haut suit un peu le bassin
  for (const s of [-1, 1]) {
    const L1 = V.cuisse, L2 = V.tibia, cu = "cuisse" + s, ti = "tibia" + s;
    P.inf = p => {
      const u = p[1], wt = lisse(L1 - .07, L1 + .07, u), wb = (1 - lisse(-.07, .1, u)) * .6;
      if (u < L1) return wb > .001 ? vers(cu, p, "torse", wb) : vers(cu, p, ti, wt);
      return vers(ti, [p[0], u - L1, p[2]], cu, 1 - wt);
    };
    const J = [[-.08, .088, .088], [-.02, .096, .098], [.12, .094, .096], [.3, .082, .084], [L1, .068, .07], [L1 + .1, .066, .07], [L1 + .26, .058, .061], [L1 + L2 - .07, .056, .058], [L1 + L2 - .07, .066, .068], [L1 + L2 - .025, .066, .068], [L1 + L2 - .025, .044, .046], [L1 + L2 + .02, .042, .044]]
      .map(r => [r[0], r[1] * g, r[2] * g]);
    drTube(P, J, i => i === 10 ? T.blanc : i >= 7 ? T.panC : T.pan, 8, {bas: true});   // (30/11) fermé en haut : jamais de trou si le haut de la cuisse sort du bassin
  }
  // les bras : un seul tube de l'épaule au poignet (manche, peau, bracelet), qui suit un peu le dos à l'épaule ; la main fermée sur la poignée
  for (const s of [-1, 1]) {
    const L1 = V.bras, L2 = V.avantBras, br = "bras" + s, ab = "avantBras" + s;
    P.inf = p => {
      const u = p[1], wt = lisse(L1 - .05, L1 + .05, u), wb = (1 - lisse(-.04, .13, u)) * .7;
      if (u < L1) return wb > .001 ? vers(br, p, "torse", wb) : vers(br, p, ab, wt);
      return vers(ab, [p[0], u - L1, p[2]], br, 1 - wt);
    };
    const A = [[-.032, .048, .048], [.004, .066, .066], [.1, .066, .066], [.125, .066, .066], [.125, .07, .07], [.15, .068, .068], [.15, .05, .05], [.24, .046, .046], [L1, .043, .043], [L1 + .1, .045, .044], [L1 + L2 - .045, .036, .035],
      [L1 + L2 - .045, .042, .041], [L1 + L2 - .005, .042, .041], [L1 + L2 - .005, .034, .033], [L1 + L2 + .01, .034, .033]].map(r => [r[0], r[1] * g, r[2] * g]);
    drTube(P, A, i => i < 3 ? T.ves : (i >= 3 && i <= 5) || (i >= 10 && i <= 12) ? T.acc : T.peau, 8, {bas: true});   // (30/11, Kiki : un point blanc sur l'épaule) le haut de la manche est fermé : ouvert, il dépassait de l'épaule quand le bras bouge et laissait voir le dedans de la bande blanche
    P.inf = rigide(ab);
    const mn = V.main, L = L2;
    drBoule(P, 0, L + .032 * mn, .004, .044 * mn, .056 * mn, .042 * mn, T.peau, null, 9, 6);
    drBoule(P, -s * .004, L + .018 * mn, .04 * mn, .017 * mn, .03 * mn, .017 * mn, T.peau, null, 6, 4);   // le pouce, par-dessus la poignée
  }
  // les baskets (repère du pied : y vers la pointe, z vers le haut) : semelle blanche épaisse, dessus arrondi à la couleur d'accent, bande, languette
  for (const s of [-1, 1]) {
    P.inf = rigide("pied" + s); const f = V.pied, c = T.chaussure;
    drBoule(P, 0, .055 * f, -.058, .064 * f, .172 * f, .022, T.blanc, null, 12, 6);                       // la semelle
    drBoule(P, 0, .045 * f, -.028, .058 * f, .158 * f, .05 * f, m => m[1] > .55 ? T.blanc : c, m => m[2] > -.35, 12, 7);   // le dessus, le bout blanc
    drBoule(P, 0, -.005, .01, .048, .062, .05, fonce(c, .85), m => m[2] > -.2, 8, 5);                       // le col, autour de la cheville
    for (const sx of [-1, 1]) drBoule(P, sx * .052 * f, .03 * f, -.04, .01, .07 * f, .016, T.blanc, null, 6, 4);   // la bande sur le côté
  }

  // la tête (repère de la tête : x vers l'avant, y en haut, z vers sa droite) : un crâne rond, des joues et un menton doux, les oreilles
  P.inf = rigide("tete");
  const [rx, ry, rz] = V.tete, J = [.03 * rx / .16, -.075 * ry / .17, 0], Jr = [rx * .8, ry * .6, rz * .82];
  // (la peau du visage est lisse : à facettes, elle se couvrait de taches claires et sombres)
  const face = n => n[0] > 0 ? nrm([n[0] + n[0] * 1.6, n[1], n[2]]) : n;   // le devant de la tête tourné un peu plus vers l'avant : une lumière égale sur le visage, sans bande d'ombre en travers
  P.normale = p => face(nrm([p[0] / rx ** 2, p[1] / ry ** 2, p[2] / rz ** 2])); drBoule(P, 0, 0, 0, rx, ry, rz, T.peau, null, 18, 12);
  P.normale = p => face(nrm([(p[0] - J[0]) / Jr[0] ** 2, (p[1] - J[1]) / Jr[1] ** 2, p[2] / Jr[2] ** 2])); drBoule(P, J[0], J[1], 0, Jr[0], Jr[1], Jr[2], T.peau, null, 16, 10);
  P.normale = null;
  for (const s of [-1, 1]) drBoule(P, -.01, -.02 * ry / .17, s * rz * .97, .026, .04 * ry / .17, .022, fonce(T.peau, .95), null, 6, 4);
  // le visage en pixel art : chaque case de la grille est un petit carré posé sur la surface de la tête
  const surf = (y, z) => {   // le point du visage le plus en avant à cette hauteur (y) et ce côté (z), et sa normale
    const h = 1 - (y / ry) ** 2 - (z / rz) ** 2, j = 1 - ((y - J[1]) / Jr[1]) ** 2 - (z / Jr[2]) ** 2;
    const xh = h > 0 ? rx * Math.sqrt(h) : -1, xj = j > 0 ? J[0] + Jr[0] * Math.sqrt(j) : -1;
    return xj > xh ? [xj + .004, nrm([(xj - J[0]) / Jr[0] ** 2, (y - J[1]) / Jr[1] ** 2, z / Jr[2] ** 2])] : [xh + .004, nrm([xh / rx ** 2, y / ry ** 2, z / rz ** 2])];
  };
  const pal = {k: T.oeil, p: hex("#1E1A2A"), i: hex(V.iris), w: hex("#FFFFFF"), b: fonce(T.cheveux, .85), m: hex("#7A2E34"), t: hex("#E8707A"), r: melange(T.peau, hex("#FF6A6A"), .4)};
  const px = rz * .78 / 8, haut = ry * .2;   // la taille d'une case ; la hauteur de la première ligne (les sourcils)
  const poserGrille = (G, grp, seulement) => {
    P.groupe = grp; P.normale = p => face(surf(p[1], p[2])[1]);
    G.forEach((ligne, li) => [...ligne].forEach((ch, co) => {
      if (ch === "." || !pal[ch] || (seulement && !seulement.includes(ch))) return;
      const z0 = (8 - co) * px, z1 = z0 - px, y0 = haut - li * px, y1 = y0 - px, Q = [[y0, z0], [y0, z1], [y1, z1], [y1, z0]].map(([y, z]) => { const [x] = surf(y, z); return [x, y, z]; });
      const [, n] = surf((y0 + y1) / 2, (z0 + z1) / 2); P.quad(Q[0], Q[1], Q[2], Q[3], pal[ch], n);
    }));
    P.groupe = 0; P.normale = null;
  };
  poserGrille(V.yeux, 0, "rmtb");      // sourcils, joues, bouche : toujours là
  poserGrille(V.yeux, 1, "kpiw");      // les yeux ouverts
  poserGrille(V.ferme, 2, "k");        // les yeux fermés (un clignement)
  // les cheveux : une calotte sur le crâne (jamais sur le visage) puis des mèches
  const ch = T.cheveux, ch2 = fonce(ch, .82), cc = [-.01, .01, 0], kc = 1.07;
  drBoule(P, cc[0], cc[1], 0, rx * kc, ry * kc, rz * kc, m => m[1] > .5 ? melange(ch, [1, 1, 1], .08) : ch,
    m => (m[0] < .25 && m[1] > -.35) || m[1] > .42 || (m[0] < .55 && m[1] > .05 && Math.abs(m[2]) > .55) || (m[0] < -.2 && m[1] > -.7), 16, 10);
  const C3 = [cc[0], cc[1], 0], sur = (x, y, z) => [x * rx, y * ry, z * rz];   // une place sur le crâne, en fractions du rayon
  const M = (S, d, cb, l, r, col = ch) => drMeche(P, sur(...S), d, cb, l, r, col, C3);
  const k0 = rx / .16;
  if (V.cheveux === "pointes") {   // le petit héros : de grandes pointes rabattues vers l'arrière par le vent, une frange en pointes
    for (const [y, z, l] of [[.55, 0, .2], [.35, -.42, .19], [.35, .42, .19], [.1, -.6, .17], [.1, .6, .17], [-.2, -.35, .15], [-.2, .35, .15], [.7, -.4, .15], [.7, .4, .15], [-.45, 0, .13], [.15, 0, .2]])
      M([-.55, y, z], [-1, .25 - y * .35, z * 1.3], [0, -.05 * l / .2, 0], l * k0, .075 * k0, (y * 7 + z * 3) % 2 > 1 ? ch : ch2);
    for (const [z, l, a] of [[-.55, .08, -.5], [-.25, .09, -.15], [.08, .095, .15], [.4, .085, .45], [.68, .07, .7]]) M([.55, .72, z], [.8, -.55, a], [-.02, -.01, 0], l * k0, .06 * k0);
    for (const s of [-1, 1]) M([.35, .05, s * .88], [.15, -1, s * .2], [0, 0, 0], .08 * k0, .04 * k0, ch2);
    M([.15, .97, 0], [-.3, 1, .2], [-.05, 0, 0], .1 * k0, .05 * k0);   // un épi sur le dessus
  } else if (V.cheveux === "meches") {   // entre les deux : des mèches souples, une frange balayée sur le côté
    for (const [y, z] of [[.5, 0], [.3, -.45], [.3, .45], [0, -.65], [0, .65], [-.3, -.4], [-.3, .4], [-.25, 0], [.7, -.3], [.7, .3]])
      M([-.6, y, z], [-1, -.35 - y * .2, z * .9], [0, -.06, 0], .13 * k0, .07 * k0, (y * 9 + z * 4) % 2 > 1 ? ch : ch2);
    for (const [z, l, a] of [[-.6, .085, -.3], [-.3, .11, .1], [0, .12, .4], [.3, .11, .6], [.58, .085, .8]]) M([.62, .62, z], [.55, -.7, a], [-.015, -.03, .02], l * k0, .065 * k0);
    for (const s of [-1, 1]) M([.3, .05, s * .9], [.05, -1, s * .1], [0, 0, 0], .09 * k0, .045 * k0, ch2);
    M([0, .98, .1], [-.2, 1, .5], [-.03, -.02, 0], .07 * k0, .05 * k0);
  } else {   // le sportif : court sur les côtés, un peu de volume dessus, la raie sur le côté
    for (const [y, z] of [[.6, -.2], [.6, .3], [.35, -.55], [.35, .55], [.1, 0], [.75, 0]])
      M([-.5, y, z], [-1, .1, z * .6], [0, -.02, 0], .07 * k0, .06 * k0, (y * 9 + z * 4) % 2 > 1 ? ch : ch2);
    for (const [z, l, a] of [[-.45, .09, .5], [-.15, .11, .6], [.15, .12, .7], [.45, .1, .8]]) M([.55, .75, z], [.65, .1, a], [0, -.04, .02], l * k0, .065 * k0);
  }

  // la maille : les positions et normales sont recalculées à chaque image (drPeau)
  const n = P.b0.length, geo = new THREE.BufferGeometry();
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), mat = new Float32Array(n).fill(2);
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3)); geo.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
  geo.setAttribute("color", new THREE.Float32BufferAttribute(P.c, 3)); geo.setAttribute("mat", new THREE.BufferAttribute(mat, 1));
  // la place de chaque sommet dans son second os : passer par le repos (p dans b0 → le vélo → b1)
  const p1 = new Float32Array(n * 3), v = new THREE.Vector3();
  for (let i = 0; i < n; i++) { if (P.b1[i] < 0) continue; v.set(P.p0[i * 3], P.p0[i * 3 + 1], P.p0[i * 3 + 2]).applyMatrix4(DR.rest[DR_OS[P.b0[i]]]).applyMatrix4(DR.inv[DR_OS[P.b1[i]]]); p1[i * 3] = v.x; p1[i * 3 + 1] = v.y; p1[i * 3 + 2] = v.z; }
  DR.peau = {n, b0: Int8Array.from(P.b0), b1: Int8Array.from(P.b1), w: Float32Array.from(P.w), p0: Float32Array.from(P.p0), p1, grp: Int8Array.from(P.grp), nl: Float32Array.from(P.nl)};
  const m = DR.m = new THREE.Mesh(geo, MAT_MONDE); m.name = "dresseur"; m.frustumCulled = false; VELO.g.add(m);
  drPeau();
  // le fantôme est une copie du vélo et de ses enfants (cycliste.js : copierCycliste) : refait avec ce dresseur-ci au prochain passage
  if (typeof FANTOME_VELO !== "undefined" && FANTOME_VELO.g) { scene.remove(FANTOME_VELO.g); Object.assign(FANTOME_VELO, {g: null, src: [], dst: [], avant: null}); }
}
/* la peau suit les os : chaque sommet = (1 - w) × os principal × sa place + w × second os × sa place ; puis une normale par triangle */
function drPeau() {
  const Q = DR.peau, E = DR_OS.map(nm => DR.os[nm].matrix.elements), geo = DR.m.geometry, pos = geo.attributes.position.array, nor = geo.attributes.normal.array, cache = DR.cligne > 0 ? 1 : 2;
  for (let i = 0; i < Q.n; i++) {
    const j = i * 3;
    if (Q.grp[i] === cache) { pos[j] = pos[j + 1] = pos[j + 2] = 0; continue; }
    const a = E[Q.b0[i]], x = Q.p0[j], y = Q.p0[j + 1], z = Q.p0[j + 2];
    let X = a[0] * x + a[4] * y + a[8] * z + a[12], Y = a[1] * x + a[5] * y + a[9] * z + a[13], Z = a[2] * x + a[6] * y + a[10] * z + a[14];
    const w = Q.w[i];
    if (w > 0) { const b = E[Q.b1[i]], u = Q.p1[j], vv = Q.p1[j + 1], s = Q.p1[j + 2];
      X += w * (b[0] * u + b[4] * vv + b[8] * s + b[12] - X); Y += w * (b[1] * u + b[5] * vv + b[9] * s + b[13] - Y); Z += w * (b[2] * u + b[6] * vv + b[10] * s + b[14] - Z); }
    pos[j] = X; pos[j + 1] = Y; pos[j + 2] = Z;
  }
  for (let t = 0; t < Q.n; t += 3) {
    const j = t * 3, ux = pos[j + 3] - pos[j], uy = pos[j + 4] - pos[j + 1], uz = pos[j + 5] - pos[j + 2], vx = pos[j + 6] - pos[j], vy = pos[j + 7] - pos[j + 1], vz = pos[j + 8] - pos[j + 2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    for (let k = 0; k < 9; k += 3) {
      const i = t + k / 3, a = Q.nl[i * 3], b = Q.nl[i * 3 + 1], c = Q.nl[i * 3 + 2];
      if (a || b || c) { const m = E[Q.b0[i]]; nor[j + k] = m[0] * a + m[4] * b + m[8] * c; nor[j + k + 1] = m[1] * a + m[5] * b + m[9] * c; nor[j + k + 2] = m[2] * a + m[6] * b + m[10] * c; }   // lisse (os rigide)
      else { nor[j + k] = nx; nor[j + k + 1] = ny; nor[j + k + 2] = nz; }
    }
  }
  geo.attributes.position.needsUpdate = true; geo.attributes.normal.needsUpdate = true;
}
function animerDresseur(t, dt, S, e) {
  if (!DR.m || DR.m.parent !== VELO.g) drConstruire();
  if (typeof CY !== "undefined" && CY.g) CY.g.visible = false;
  DR.m.visible = true;
  DR.prochain -= dt; if (DR.prochain <= 0) { DR.cligne = .13; DR.prochain = 2.5 + Math.random() * 3.5; } DR.cligne = Math.max(0, DR.cligne - dt);
  drPose(t, dt, S, e); drPeau();
}

/* ---- le branchement : velo.js demande cyclisteSurVelo avant le dresseur à facettes ; en « Vélo 3D » (mixte), le dresseur en pixels ---- */
if (typeof THREE !== "undefined" && typeof cyclisteSurVelo === "function") {   // (sans dessin, pour les contrôles : rien à brancher)
  const avant = cyclisteSurVelo;
  cyclisteSurVelo = function (t, dt, S, e) { if (CYC.mode === "mixte") { if (DR.m) DR.m.visible = false; return avant(t, dt, S, e); } animerDresseur(t, dt, S, e); return true; };
  if (PARAMS.has("dresseur") && CYC.mode === "sprite" && MONTURES.cycliste3D) { CYC.mode = "3d"; MONTURES.cycliste = MONTURES.cycliste3D; }   // ?dresseur= : la version se voit sur le vélo 3D (sans changer le réglage gardé)
  DR.regard = PARAMS.has("regard") ? +PARAMS.get("regard") : null;
}
if (typeof THREE !== "undefined" && (DR.essais || PARAMS.has("regard"))) {
  // la caméra fixe autour du vélo (?regard=degrés, 0 = de dos ; &recul=, &hauteur=) : posée juste avant le dessin, remise ensuite
  const dessin0 = dessiner, sp = new THREE.Vector3(), sq = new THREE.Quaternion();
  dessiner = function () {
    if (DR.pl) return drPlancheImage(dessin0);
    if (DR.regard === null || !VELO.g || !VELO.g.visible) return dessin0();
    sp.copy(camera.position); sq.copy(camera.quaternion); drCamera(DR.regard, +(PARAMS.get("recul") || 2.6), +(PARAMS.get("hauteur") || 1.25)); dessin0();
    camera.position.copy(sp); camera.quaternion.copy(sq);
  };
  if (DR.essais) window.addEventListener("load", () => setTimeout(drBoutons, 300));
}
const dr_f2 = dr3(() => new THREE.Vector3()), dr_r2 = dr3(() => new THREE.Vector3()), dr_b = dr3(() => new THREE.Vector3());
function drCamera(deg, recul, haut, visee = .85) {   // deg : 0 = de dos, 90 = de son côté droit, 180 = de face
  const g = VELO.g; g.updateMatrixWorld(); dr_f2.setFromMatrixColumn(g.matrixWorld, 0).setY(0).normalize(); dr_r2.setFromMatrixColumn(g.matrixWorld, 2).setY(0).normalize();
  const a = deg * Math.PI / 180, b = g.position;
  camera.position.set(b.x - dr_f2.x * Math.cos(a) * recul + dr_r2.x * Math.sin(a) * recul, b.y + haut, b.z - dr_f2.z * Math.cos(a) * recul + dr_r2.z * Math.sin(a) * recul);
  if (typeof visee === "number") camera.lookAt(b.x + dr_f2.x * .1, b.y + visee, b.z + dr_f2.z * .1); else camera.lookAt(visee);
  camera.updateMatrixWorld();
}
/* ---- en jeu : trois boutons pour changer de version, et la planche ---- */
function drBoutons() {
  if (DR.boutons) return;
  const d = DR.boutons = document.createElement("div");
  d.style.cssText = "position:fixed;left:50%;top:64px;transform:translateX(-50%);z-index:50;display:flex;gap:6px;font:16px 'Jersey 15',system-ui;";
  const b = (txt, f) => { const x = document.createElement("button"); x.textContent = txt; x.style.cssText = "padding:6px 12px;border:2px solid #484838;border-radius:12px 5px;background:#F8F8E8;color:#383828;box-shadow:3px 3px 0 #484838;font:inherit;cursor:pointer"; x.onpointerdown = ev => { ev.stopPropagation(); f(x); }; d.appendChild(x); return x; };
  const maj = () => [...d.children].forEach(x => { x.style.background = x.dataset.v === DR.version ? "#F8C838" : "#F8F8E8"; });
  for (const v of Object.keys(DR_VERSIONS)) b(DR_VERSIONS[v].nom, () => { DR.version = v; if (VELO.g) drConstruire(); maj(); }).dataset.v = v;
  b("Planche", () => drPlanche());
  document.body.appendChild(d); maj();
}
/* la planche : chaque version, de dos, de trois-quarts arrière, de côté, de trois-quarts face, de face, le visage de près, et à l'arrêt.
   Une vue par image du jeu (plusieurs dessins dans la même image laissaient des taches) : la boucle du jeu tourne, dessiner() pose
   la version, la pose figée et la caméra, dessine, puis recopie le centre de l'image dans la planche. */
const DR_VUES = [["De dos", 0, 3.2, 1.35], ["Trois-quarts", 40, 3.2, 1.3], ["Côté", 90, 3.2, 1.2], ["Trois-quarts face", 145, 3.1, 1.25], ["De face", 180, 3.1, 1.25], ["Visage", 160, .95, 1.55, "tete"], ["À l'arrêt", 150, 3, 1.25, "arret"]];
function drPlanche() {
  if (!DR.essais || !VELO.g || !VELO.g.visible || DR.pl) return;   // (seulement avec ?essais=1 ou ?dresseur= : c'est là que dessiner() la prend en charge)
  const W = renderer.domElement.width, H = renderer.domElement.height, cw = Math.round(Math.min(W, H * .75) * .62), chh = Math.round(cw * 1.3), titre = 34, marge = 110, vers = Object.keys(DR_VERSIONS);
  const can = document.createElement("canvas"); can.width = marge + DR_VUES.length * cw; can.height = titre + vers.length * chh; const x = can.getContext("2d");
  x.fillStyle = "#22315A"; x.fillRect(0, 0, can.width, can.height); x.fillStyle = "#F8F8E8"; x.font = "22px 'Jersey 15', system-ui"; x.textBaseline = "middle";
  DR_VUES.forEach((v, i) => x.fillText(v[0], marge + i * cw + 10, titre / 2)); vers.forEach((v, r) => x.fillText(v, 40, titre + r * chh + chh / 2));
  DR.pl = {can, x, W, H, cw, chh, titre, marge, vers, i: 0, f: 0, avant: DR.version};
  if (DR.boutons) DR.boutons.style.visibility = "hidden";
}
const dr_sp = dr3(() => new THREE.Vector3()), dr_sq = dr3(() => new THREE.Quaternion());
function drPlancheImage(dessin0) {
  const L = DR.pl, n = DR_VUES.length, ver = L.vers[Math.floor(L.i / n)], v = DR_VUES[L.i % n], arret = v[4] === "arret";
  if (DR.version !== ver) { DR.version = ver; drConstruire(); }
  const fant = typeof FANTOME_VELO !== "undefined" && FANTOME_VELO.g; if (fant) fant.visible = false;
  const e = {c: arret ? 1 : 1.1, v: 5, roule: !arret, libre: false, balance: 0, vibre: 0};
  DR.arret = arret ? 1 : 0; DR.cligne = 0; VELO.incl = arret ? .12 : 0; VELO.avant.rotation.y = 0; VELO.g.rotation.x = VELO.incl; VELO.pedalier.rotation.z = -e.c; VELO.g.updateMatrixWorld();
  if (arret) { DR.lacet = .5; DR.tangage = -.05; drPose(0, 0, S, e, false); } else drPose(0, 0, S, e, true);
  if (typeof animerPanier === "function" && typeof nageur !== "undefined" && nageur) animerPanier(0, 0, S, nageur, e);
  drPeau();
  dr_sp.copy(camera.position); dr_sq.copy(camera.quaternion);
  if (v[4] === "tete") { const h = dr_b.setFromMatrixPosition(DR.os.tete.matrix); VELO.g.localToWorld(h); drCamera(v[1], v[2], v[3], h); } else drCamera(v[1], v[2], v[3], 1.08);
  dessin0();
  if (++L.f >= 3) { L.x.drawImage(renderer.domElement, (L.W - L.cw) / 2, (L.H - L.chh) / 2, L.cw, L.chh, L.marge + (L.i % n) * L.cw, L.titre + Math.floor(L.i / n) * L.chh, L.cw, L.chh); L.f = 0; L.i++; }
  camera.position.copy(dr_sp); camera.quaternion.copy(dr_sq);
  if (L.i >= n * L.vers.length) {   // fini : la version d'avant revient, la planche s'affiche (la toucher la ferme)
    DR.pl = null; DR.version = L.avant; drConstruire(); if (DR.boutons) DR.boutons.style.visibility = "";
    const o = document.createElement("div"); o.style.cssText = "position:fixed;inset:0;z-index:99;background:#22315A;display:flex;align-items:center;justify-content:center;";
    L.can.style.cssText = "max-width:100%;max-height:100%;image-rendering:pixelated"; o.appendChild(L.can); o.onpointerdown = ev => { ev.stopPropagation(); o.remove(); };
    document.body.appendChild(o); DR.planche = L.can;
  }
}
