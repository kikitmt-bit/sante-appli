/* ============ la monture : ton Pokémon sur la piste. Il nage, il court, il prend la corde, il saute pour de vrai ============ */
// La surface de la piste choisit la monture (SURFACES.eau.monture = "nageur") : le même Pokémon nage dans l'eau et court sur la terre.
// Ajouter une monture = ajouter une entrée à MONTURES (dans contenu/montures/ : « animer » = sa propre animation, « trace » = les mètres entre deux poussières).
const MONTURES = {
  nageur: {enfonce: .42, foulee: 0},     // dans l'eau jusqu'à mi-corps
  coureur: {enfonce: 0, foulee: .09},    // posé sur le sol, il rebondit à chaque foulée
  cycliste: {enfonce: 0, foulee: 0, velo: true},   // sur un vélo (velo.js) : la machine « vélo » le demande, sur la terre
};
const PESANTEUR = 7;   // celle du jeu (m/s²) : un peu plus douce que la vraie, les sauts durent
const M = {y: null, vy: 0, air: false, d: 0, sorti: 0, trace: 0, liquide: true, couleur: null};

/* la corde : dans un virage, il se décale vers l'intérieur */
function trajectoire(s) {
  const P = PISTE, L = !surface(s).liquide && ligneRoute(), i0 = Math.floor(s);
  if (L && i0 >= 0 && i0 < P.N) { const a = idx(i0), b = idx(i0 + 1); if (a < P.N && b < P.N) return lerp(L[a], L[b], s - i0); }
  const i = idx(s + 4); return clamp(P.COURB[i] * 60, -1, 1) * P.W[i] * .42; }
/* (17/11, Kiki : « comme un vrai cycliste sur route fermée ») sur la terre, la ligne de ta monture, calculée une fois, mètre par mètre :
   la plus coulée possible (on élargit avant un virage, on coupe à la corde, on ressort large : la ligne est tirée vers le plus court, par
   lissages successifs de 24 m, 12 m, 6 m puis 3 m), sans jamais toucher le bord ; et sur le droit, elle flâne doucement d'un côté à l'autre
   (pas la trajectoire parfaite). À gauche, 1,7 m de marge : ton Pokémon court à côté du vélo. Sur l'eau, et sur l'autre voie d'une fourche : la corde d'avant. */
let LIGNE_ = null;
function ligneRoute() {
  if (LIGNE_) return LIGNE_;
  const P = PISTE, N = P.N, d = new Float64Array(N), lo = new Float64Array(N), hi = new Float64Array(N), fl = new Float64Array(N), nx = new Float64Array(N), nz = new Float64Array(N);
  const k = j => BOUCLE ? ((j % N) + N) % N : clamp(j, 0, N - 1);
  const seul = typeof MACHINE !== "undefined" && MACHINE.monture === "trotteur", mg = seul ? .55 : 1.7, md = seul ? .55 : .9;   // (18/11) un trotteur court seul : la même marge des deux côtés (sur un trottoir de 2,6 m, il restait collé à droite)
  for (let i = 0; i < N; i++) { nx[i] = Math.cos(P.H[i]); nz[i] = Math.sin(P.H[i]); lo[i] = -Math.max(0, P.W[i] - mg); hi[i] = Math.max(0, P.W[i] - md);
    fl[i] = clamp((bruit(i / 85 + 3.3, 7.1) - .5) * 2.4, -1, 1) * P.W[i] * .35; d[i] = clamp(fl[i], lo[i], hi[i]); }
  for (const [pas, n] of [[24, 50], [12, 50], [6, 50], [3, 30]]) for (let it = 0; it < n; it++) for (let i = 0; i < N; i++) {
    const a = k(i - pas), b = k(i + pas), px = (P.X[a] + nx[a] * d[a] + P.X[b] + nx[b] * d[b]) / 2, pz = (P.Z[a] + nz[a] * d[a] + P.Z[b] + nz[b] * d[b]) / 2;
    const t = lerp((px - P.X[i]) * nx[i] + (pz - P.Z[i]) * nz[i], fl[i], .05); d[i] = clamp(lerp(d[i], t, .6), lo[i], hi[i]); }
  for (let it = 0; it < 4; it++) { const c = Float64Array.from(d); for (let i = 0; i < N; i++) { let m = 0; for (let j = -5; j <= 5; j++) m += c[k(i + j)]; d[i] = clamp(m / 11, lo[i], hi[i]); } }   // aucune cassure là où elle frôle le bord
  return (LIGNE_ = d);
}
function retomber(S, choc) {
  gerbe(S.s, clamp(choc / 5, .4, 1.4), M.d, M.y); sonPlouf(clamp(choc / 6, .35, 1), M.liquide); CAM.choc = Math.min(.5, choc * .07); VELO.choc = Math.min(1, choc * .25);
}
function animerMonture(t, dt, S) {
  const a = at(S.s), sol = a.y, surf = surface(S.s), nomM = !surf.liquide && typeof MACHINE !== "undefined" && MACHINE.monture || surf.monture, mt = MONTURES[nomM] || MONTURES.nageur;
  M.liquide = !!surf.liquide;
  const couleur = M.liquide ? "#F2FBFF" : surf.poussiere || "#D9B886";
  if (couleur !== M.couleur) { M.couleur = couleur; GOUTTES.m.material.color.set(couleur); }
  M.d += (trajectoire(S.s) - M.d) * clamp(dt * (M.liquide ? 1.5 : 4), 0, 1);   // (sur la terre, la ligne est déjà coulée : il la suit de près)
  // le vrai saut : quand le sol se dérobe plus vite qu'il ne tombe, il s'envole, puis retombe
  if (M.y === null || S.fige || !(dt > 0)) { M.y = sol; M.vy = 0; M.air = false; }
  else if (M.air) {
    M.vy -= PESANTEUR * dt; M.y += M.vy * dt;
    if (M.y <= sol) { const choc = -M.vy; M.y = sol; M.vy = 0; M.air = false; retomber(S, choc); }
  } else {
    const vSol = (sol - M.y) / Math.max(dt, S.ecoule || 0), libre = M.vy - PESANTEUR * dt;   // (22/12) le vrai temps écoulé : après un gel, la route semblait bondir et il s'envolait
    if (vSol < libre - 1 && S.vd > .5) { M.air = true; M.vy = libre; M.y += M.vy * dt; gerbe(S.s, .7, M.d, M.y); }
    else { M.vy = clamp(vSol, -12, 12); M.y = sol; }
  }
  // un tronc : il saute par-dessus, comme un dauphin ; des rondins : il passe dessous (la hauteur dépend de sa position, pas du temps)
  let bond = 0;
  for (const e of MONDE.evenements) {
    if (e.vo && PISTE.VO[idx(e.s)] !== e.vo) continue;   // il est sur l'autre voie d'une fourche
    const d = ecart(S.s, e.s);
    if (e.type === "saut" && d > -4.5 && d < 4.5) bond = Math.sin((d + 4.5) / 9 * Math.PI) * 1.9;
    else if (e.type === "plongee" && d > -3.5 && d < 4) bond = -Math.sin((d + 3.5) / 7.5 * Math.PI) * 1.7;
  }
  const bondit = Math.abs(bond) > .25;
  if (bondit !== M.bondit) { M.bondit = bondit; gerbe(S.s, .9, M.d, sol); sonPlouf(.5, M.liquide); }
  S.enAir = M.air || bondit;
  M.sorti += ((M.air ? 1 : 0) - M.sorti) * clamp(dt * 8, 0, 1);
  // la poussière de la course, sur la terre
  if (!M.liquide && !S.enAir && S.vd > 1) {
    M.trace += S.vd * dt;
    if (M.trace > (mt.velo ? (surfaceEn(S.s) === "terre" || surChemin(S.s) ? .9 : 4) : mt.trace || 1.1)) {   // à vélo : la poussière part de la roue arrière, beaucoup sur un chemin, un peu sur la route
      M.trace = 0; const p = pose(S.s - (mt.velo ? .65 * ECH_VELO : .4), M.d), G = GOUTTES;
      for (let j = 0; j < 3; j++) {
        const k = G.k = (G.k + 1) % G.n; G.p[k * 3] = p.x + (Math.random() - .5) * .5; G.p[k * 3 + 1] = M.y + .08; G.p[k * 3 + 2] = p.z + (Math.random() - .5) * .5; G.sol[k] = M.y - .1;
        G.v[k * 3] = (Math.random() - .5) * 1.2; G.v[k * 3 + 1] = 1 + Math.random() * 1.4; G.v[k * 3 + 2] = (Math.random() - .5) * 1.2; G.vie[k] = 1;
      }
    }
  }
  EAU_U.uNag.value.set(S.s, M.d, S.vn, S.enAir || !M.liquide ? 1 : 0); EAU_U.uCorps.value.set(GABARIT.hw, 0, 0, 0);
  if (PISTE.NF) EAU_U.uVoie.value = PISTE.VO[idx(S.s + 4)] || PISTE.VO[idx(S.s)] || PISTE.VO[idx(S.s - 38)];   // dans une fourche : le sillage et l'ombre ne se dessinent que sur ta voie
  OMBRE_U.uOmbre.value.set(M.liquide ? 0 : mt.velo ? 1 : .55, Math.max(0, M.y + bond - sol), mt.velo ? 1 : 0);   // l'ombre au sol (et, à vélo, la trace du pneu)
  CAM.roulisF = mt.roulis === undefined ? 1 : mt.roulis;   // (18/11) à pied, la caméra se penche moins dans les virages (MONTURES.trotteur.roulis)
  const mc = mt.camera || {}; CAM.fr = mc.recul || 1; CAM.fh = mc.haut || 1; CAM.fl = mc.suit === undefined ? null : mc.suit;   // (18/11, Kiki : « il est vraiment petit à l'écran ») une monture peut rapprocher la caméra (MONTURES.trotteur.camera)
  if (mt.velo) { animerVelo(t, dt, S, pose(S.s, M.d), M.y + Math.max(0, bond), nageur); return; }
  cacherVelo();
  const N = nageur, p = pose(S.s, M.d), k = PISTE.COURB[idx(S.s + 2)];
  if (mt.animer && !M.liquide) { mt.animer(N, t, dt, S, p, sol, bond, k); return; }   // une monture du contenu (contenu/montures/) : elle s'anime elle-même (N peut manquer : le cycliste en sprite)
  if (!N) return;
  if (typeof orienterPantin === "function") orienterPantin(N, S.s, M.d); else N.rangee(k > .028 ? 3 : k < -.028 ? 5 : 4);   // vu de la caméra (contenu/montures/directions.js) ; derrière toi : tourné du côté d'un virage serré
  if (N.fiche && M.liquide) { nager(N, t, dt, S, sol, bond, k); return; }
  if (N.fiche) { N.mouiller(sol, false); N.m.rotation.z = 0; N.m.scale.set(N.l, N.h, 1); }   // un nageur sur la terre ferme : le sprite entier, il court
  N.image(N.pl.image(t * (M.liquide ? .45 + S.vn * .2 : .7 + S.vn * 1.2)));
  const corps = M.liquide ? (-N.h * mt.enfonce + Math.sin(t * 3) * .03 + S.elan * .03) * (1 - M.sorti) : Math.abs(Math.sin(t * (5 + S.vn * 7))) * mt.foulee * (S.vd > .4 ? 1 : 0) * (1 - M.sorti);
  N.m.position.set(p.x, M.y + corps + bond * (bond > 0 ? 1 : N.h), p.z); N.regarder();
}
/* ---- la nage (14/11, Kiki : « plus immersif ») : ton Pokémon nage au rythme de TES coups de rame. À chaque coup il s'élance vers l'avant,
   sort un peu de l'eau, roule d'un bord sur l'autre et s'étire ; puis il glisse et se renfonce. Son animation fait un cycle par coup
   (vite pendant la poussée) ; sans coup depuis un moment, elle tourne au ralenti. S.phi (jeu.js) : où on en est du coup, 0 = il vient
   de partir, 1 = le suivant est attendu. La fiche du Pokémon (contenu/nageurs.json) choisit sa façon de nager : "style". ---- */
const NAGES = {glisse: {leve: .08, elan: .3, roulis: .035}, brasse: {leve: .14, elan: .22, roulis: .07}, ondule: {leve: .06, elan: .3, roulis: .1}};
const elanCoup = f => f < .22 ? Math.sin(f / .22 * Math.PI / 2) : f < 1 ? Math.pow(1 - (f - .22) / .78, 2) : 0;
const rythmeCoup = f => f < .4 ? .62 * f / .4 : .62 + .38 * (Math.min(f, 1) - .4) / .6;
function nager(N, t, dt, S, sol, bond, k) {
  const st = NAGES[N.fiche.style] || NAGES.brasse, f = S.phi === undefined ? 9 : S.phi, e = elanCoup(f), g = Math.sqrt(N.h), dans = 1 - M.sorti;
  if (f > 1.7 && !M.repos) M.reposT = t;
  M.repos = f > 1.7;
  N.image(N.pl.image(M.repos ? (t - M.reposT) * .35 : rythmeCoup(f) * N.pl.total * .999));
  const avance = e * st.elan * g, enf = Math.max(0, N.enfonce - st.leve * e), p = pose(S.s + avance, M.d), emerge = N.h * (1 - enf);
  const haut = bond > 0 ? bond * clamp(g, 1, 1.6) : bond / 1.7 * (emerge + .3);   // un tronc : un grand Pokémon saute plus haut ; des rondins : il plonge juste assez pour passer dessous
  N.m.position.set(p.x, M.y + (-N.h * enf + Math.sin(t * 2.2) * .02 * g) * dans + haut, p.z); N.regarder();
  N.m.rotation.z = ((S.nb % 2 ? 1 : -1) * e * st.roulis - clamp(k * 2.2, -.12, .12) * Math.min(1, S.vn)) * dans;
  N.m.scale.set(N.l * (1 - .03 * e), N.h * (1 + .05 * e), 1);
  N.mouiller(sol, M.sorti < .5);
  EAU_U.uNag.value.x = S.s + avance; EAU_U.uCorps.value.set(GABARIT.hw, e, 0, 0);
  if (dt > 0 && S.vn > .8 && !S.enAir && Math.random() < dt * 30 * (S.vn - .7)) gerbe(S.s + avance, .25, M.d, M.y, GABARIT.hw, 2);   // à fond : des embruns sans arrêt
}
/* à quelle hauteur dessiner un autre pantin au mètre s (le fantôme) */
function hauteurPantin(s, N, t) { return at(s).y + (surface(s).liquide ? -N.h * (N.enfonce === undefined ? .42 : N.enfonce) + Math.sin(t * 3 + 1) * .03 : 0); }
function surChemin(p) { if (typeof ZONE === "undefined" || !ZONE || !ZONE.velo) return false; const q = at(p), n = PLAN.nature(q.x, q.z); return n === "chemin" || n === "allee"; }   // (étape 15) dans une zone, la piste est « libre » : c'est le sol qui dit si l'on soulève de la poussière
