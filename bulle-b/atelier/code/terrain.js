// Les tâches lointaines sont traitées après le départ, en priorité dans la direction de la caméra.
const SOL_EN_ATTENTE = [];
function departProgressif() {   // (6/12) PARAMS.has("banc") et pas BANC : appelée avant que jeu/banc.js ait déclaré BANC (« Cannot access 'BANC' before initialization » sur le vélo)
  return LEGER && true && true &&
    true && VUE.mode === "jeu" && true && !PARAMS.has("s") && !PARAMS.has("fige");
}
function ecartTuile(t, x, z) {
  return Math.hypot(t.x - x, t.z - z) - t.r - t.portee;
}
function tuileAuDepart(depart, x, z, r, portee, construire) {
  const t = {x, z, r, portee, construire};
  if (depart && ecartTuile(t, depart.x, depart.z) > 65) SOL_EN_ATTENTE.push(t);
  else construire();
}
function avancerSol(x, z) {
  const fin = performance.now() + 2;
  while (SOL_EN_ATTENTE.length) {
    let meilleur = 0, marge = Infinity;
    for (let i = 0; i < SOL_EN_ATTENTE.length; i++) {
      const d = ecartTuile(SOL_EN_ATTENTE[i], x, z);
      if (d < marge) { meilleur = i; marge = d; }
    }
    if (marge > 0 && performance.now() >= fin) return;
    const t = SOL_EN_ATTENTE[meilleur];
    SOL_EN_ATTENTE[meilleur] = SOL_EN_ATTENTE[SOL_EN_ATTENTE.length - 1];
    SOL_EN_ATTENTE.pop();
    t.construire(true);
  }
}
/* ============ le terrain : les maillages du sol, d'après le champ ============ */
// Près de la piste, un ruban précis suit chaque rive (bord net, quai droit, falaise) ; au-delà, une grille de 2,5 à 3 m.
// Le monde est une île (ou des terres) : loin de la piste, le sol redescend dans la mer ou ondule en collines (champ.js).
const RB = 12;   // le ruban : ses points, en mètres depuis le bord de la piste

/* une cellule de la grille du sol : sa hauteur, le mètre de piste le plus proche (GI), sa distance au bord (GE), son côté (GC), sa nature (GK) :
   1 = le lit de la piste à ciel ouvert, 2 = le dessus d'un tunnel, 3 = les flancs d'un tunnel, 0 = le reste. Partagée avec les tronçons (troncons.js). */
function celluleSol(x, z, k, HH, GI, GE, GC, GK, sousPlan) {
  const bord = PLAN.bord(x, z);
  if (sousPlan) sousPlan[k] = bord < -8 ? 2 : 1;
  if (ZONE.eaux.length && bord < -26) { HH[k] = ZONE.sol(x, z) - .26; GI[k] = 0; GE[k] = 50; GC[k] = 0; GK[k] = 0; return; }   // (25/11) loin sous une ville au bord de l'eau : jamais dessiné, inutile de faire voter la piste
  // (1/12) au fond d'une ville dessinée (à plus de 30 m de son bord, vers l'intérieur) : aucun triangle du terrain n'est dessiné (construireTerrain les
  // saute à moins de -8 m) et aucun voisin dessiné ne lit cette hauteur ; on ne fait donc pas voter la piste (un tiers du chargement sur le vélo).
  // La place sur la piste (GI, GE, GC) reste exacte : la taille des mailles d'un carreau en dépend. Le monde dessiné est identique au bit près.
  if (bord < -30) { pres(x, z); HH[k] = -9; GI[k] = Q.i; GE[k] = Q.e; GC[k] = Q.d > 0 ? 1 : 0; GK[k] = 0; return; }
  const P = PISTE, h = hSol(x, z, bord), e = Q.e, pi = Q.i, cote = Q.d > 0 ? 1 : 0, tun = P.TUN[pi], culee = Q.bout === 2;
  GI[k] = pi; GE[k] = e; GC[k] = cote;
  const bec = culee && Q.av > -3 && Math.abs(Q.d) < P.W[pi] + .8;   // juste au bout d'un pont, dans le couloir de la piste : le sol passe sous le tablier (11/11 : deux coins d'herbe sur l'eau ; puis un trou sous le pont, d'où la culée)
  if (bec) { HH[k] = Math.min(h, P.Y[pi] - 1); GK[k] = 0; }   // juste sous le tablier (la culée de pierre cache le reste : surfaces.js)
  else if (e < .8 && !culee) { if (tun) { HH[k] = h; GK[k] = 2; } else { HH[k] = P.Y[pi] - 1.5; GK[k] = 1; } }
  else if (tun || e >= RB || culee) { HH[k] = h; GK[k] = tun && e < RB ? 3 : 0; }
  else {   // sous le ruban des rives : un peu plus bas, pour ne jamais dépasser
    const f = 1 - lisse(RB - 5, RB, e);
    HH[k] = h - .9 * f - Math.max(0, hRive(pi, cote, e) - hRive(pi, cote, Math.max(0, e - 3 * f)));
  }
}
function sommetSol(F, x, z, h, hx, hz, gi, gc, gk, ge) {   // un sommet du sol : sa pente (hx, hz) donne sa normale, donc sa couleur (la paroi si c'est raide)
  const N = nrm([-hx, 1, -hz]), c = couleurSol(gi, gc, gk === 2 ? 3 : Math.max(ge, 0), N[1], x, z); F.v(x, h, z, N[0], N[1], N[2], c, c[3]);
}
/* (12/12, Bulle lot 5) la grille du sol : sa place et sa taille (d'après la piste), puis ses cellules votées. Calculée ici, sur le vélo, ou une fois
   sur le PC et livrée avec le niveau cuit (outils/preparer_sols.cjs : même fonction, mêmes données). */
function placeGrille() {
  const P = PISTE, C = 3, M = 185; let xa = 1e9, xb = -1e9, za = 1e9, zb = -1e9;
  for (let i = 0; i < P.M; i++) { xa = Math.min(xa, P.X[i]); xb = Math.max(xb, P.X[i]); za = Math.min(za, P.Z[i]); zb = Math.max(zb, P.Z[i]); }
  const x0 = Math.floor((xa - M) / C) * C, z0 = Math.floor((za - M) / C) * C, nx = Math.ceil((xb + M - x0) / C) + 1, nz = Math.ceil((zb + M - z0) / C) + 1;
  return {nx, nz, x0, z0, C};
}
function grilleValable(g, avecPlan) {   // une grille gardée (le cache de l'appareil) ou livrée (le niveau cuit) : à la même place, de la bonne taille
  const {nx, nz, x0, z0, C} = placeGrille(), n = nx * nz;
  return !!g && g.nx === nx && g.nz === nz && g.x0 === x0 && g.z0 === z0 && g.C === C
    && [[g.HH, Float32Array], [g.GI, Int32Array], [g.GE, Float32Array], [g.GC, Uint8Array], [g.GK, Uint8Array]].every(([v, type]) => v instanceof type && v.length === n)
    && (!avecPlan || (g.sousPlan instanceof Uint8Array && g.sousPlan.length === n));
}
async function voterGrille(cede) {   // les cellules de la grille, votées (le plus long du terrain : ~5 s sur le vélo pour le petit col)
  let tc = performance.now(); const souffle = async () => { if (cede && performance.now() - tc > TRANCHE) { await cede(); tc = performance.now(); } };
  const P = PISTE, T = 24, {nx, nz, x0, z0, C} = placeGrille(), n = nx * nz, avecPlan = true;
  const HH = new Float32Array(n), GI = new Int32Array(n), GE = new Float32Array(n), GC = new Uint8Array(n), GK = new Uint8Array(n), sousPlan = avecPlan ? new Uint8Array(n) : null;
  const demi = T * C * .71;
    // (16/11, étape 8 : une vraie route de 5 km tient dans un rectangle de 2 à 4 km de côté, presque vide) les carreaux de la grille à plus de
    // VU_LOIN m de toute la piste ne sont jamais vus (la caméra ne voit pas plus loin) : ni vote ni triangle. Sur un circuit de 2 km, aucun ou presque.
    const ntx = Math.ceil(nx / T), ntz = Math.ceil(nz / T), LOINT = new Uint8Array(ntx * ntz), VU = LEGER ? 320 : VU_LOIN;   // (1/12) l'écran léger ne voit pas plus loin que 280 m
    for (let b = 0; b < ntz; b++) for (let a = 0; a < ntx; a++) {
      const cx = x0 + (a + .5) * T * C, cz = z0 + (b + .5) * T * C; let d = Infinity;
      for (let i = 0; i < P.M && d > VU + demi; i += 4) d = Math.min(d, Math.hypot(P.X[i] - cx, P.Z[i] - cz));
      LOINT[b * ntx + a] = d > VU + demi + 4 ? 1 : 0;
    }
    for (let j = 0; j < nz; j++) { for (let i = 0; i < nx; i++) {
      if (LOINT[Math.floor(j / T) * ntx + Math.floor(i / T)]) { const k = j * nx + i; HH[k] = -9; GE[k] = 999; continue; }   // jamais vu : sous la « mer », rien n'est dessiné
      celluleSol(x0 + i * C, z0 + j * C, j * nx + i, HH, GI, GE, GC, GK, sousPlan);
    } await souffle(); }
  return {nx, nz, x0, z0, C, HH, GI, GE, GC, GK, sousPlan};
}
async function construireTerrain(cede) {   // cede (17/11) : rendre la main toutes les 40 ms (le menu reste vivant pendant que le monde se construit derrière) ; le résultat est le même
  let tc = performance.now(); const souffle = async () => { if (cede && performance.now() - tc > TRANCHE) { await cede(); tc = performance.now(); } };
  const P = PISTE, T = 24, avecPlan = true, tVote = performance.now();
  const cuit = await niveauCuit();   // (12/12, Bulle lot 5) le niveau cuit sur le PC : sa grille, ses trames (déjà reprises), son sol
  if (cuit) { CHRONO["cuit.recu"] = cuit.ms; CHRONO["cuit.ko"] = Math.round(cuit.octets / 1024); CHRONO["cuit.trames"] = cuit.reprises; }
  let G = cuit && grilleValable(cuit.grille, avecPlan) ? cuit.grille : null, source = "terrain.livre";
  if (!G) {
    const cache = !cuit && departProgressif() && typeof VERSION_MAILLES !== "undefined" ? await lireCacheZone("terrain") : null;
    if (cache && grilleValable(cache.contenu, avecPlan)) { G = cache.contenu; cache.db.close(); source = "terrain.grille_cache"; }
    else { G = await voterGrille(cede); source = "terrain.vote"; if (cache) garderCacheZone(cache, G, G.nx * G.nz * (avecPlan ? 16 : 15)); }
  }
  const {nx, nz, x0, z0, C, HH, GI, GE, GC, GK, sousPlan} = G, demi = T * C * .71;
  minuter(source, tVote); const tMailles = performance.now();
  function sousVille(k) {
    if (!sousPlan[k]) sousPlan[k] = PLAN.bord(x0 + (k % nx) * C, z0 + Math.floor(k / nx) * C) < -8 ? 2 : 1;
    return sousPlan[k] === 2;
  }
  function construireCarreau(ti, tj, differe) {
    const F = new Forme();
    // Les triangles voisins partagent position, normale et couleur. Réutiliser le premier
    // sommet dessiné dans ce carreau sans modifier l'ordre des triangles.
    const premiers = new Uint16Array((T + 1) ** 2);
    const som = (i, j) => {
      const local = (j - tj) * (T + 1) + i - ti;
      if (premiers[local]) {
        const v = premiers[local] - 1, q = v * 3;
        F.p.push(F.p[q], F.p[q + 1], F.p[q + 2]);
        F.n.push(F.n[q], F.n[q + 1], F.n[q + 2]);
        F.c.push(F.c[q], F.c[q + 1], F.c[q + 2]);
        F.m.push(F.m[v]);
        return;
      }
      premiers[local] = F.m.length + 1;
      const k = j * nx + i, hx = (HH[j * nx + Math.min(nx - 1, i + 1)] - HH[j * nx + Math.max(0, i - 1)]) / (2 * C), hz = (HH[Math.min(nz - 1, j + 1) * nx + i] - HH[Math.max(0, j - 1) * nx + i]) / (2 * C);
      sommetSol(F, x0 + i * C, z0 + j * C, HH[k], hx, hz, GI[k], GC[k], GK[k], GE[k]);
    };
    let loin = true, tresLoin = P.N > 3000;   // (16/11) une vraie route de plus de 3 km : au-delà de 160 m, des mailles quatre fois plus grandes (les circuits de 2 km ne changent pas)
    for (let j = tj; j <= Math.min(tj + T, nz - 1) && loin; j += 4) for (let i = ti; i <= Math.min(ti + T, nx - 1); i += 4) { if (GE[j * nx + i] < 160) tresLoin = false; if (GE[j * nx + i] < 75) { loin = false; break; } }
    const plein = tj + T <= nz - 1 && ti + T <= nx - 1, pas = tresLoin && plein ? 4 : loin && plein ? 2 : 1;   // loin de la piste, des mailles deux fois plus grandes : quatre fois moins de triangles
    for (let j = tj; j < Math.min(tj + T, nz - 1); j += pas) for (let i = ti; i < Math.min(ti + T, nx - 1); i += pas) {
      const a = j * nx + i, b = a + pas, c = a + pas * nx, d = c + pas;
      for (const [p, q, r] of [[a, c, b], [b, c, d]]) {
        if (HH[p] < -.3 && HH[q] < -.3 && HH[r] < -.3) continue;   // sous la mer : rien à dessiner
        if (GK[p] === 1 && GK[q] === 1 && GK[r] === 1) continue;   // sous la piste : rien à dessiner
        if (sousPlan && sousVille(p) && sousVille(q) && sousVille(r)) continue;   // sous une ville dessinée (plan.js)
        const k1 = GK[p] === 1 || GK[q] === 1 || GK[r] === 1, k2 = GK[p] >= 2 || GK[q] >= 2 || GK[r] >= 2; if (k1 && k2) continue;   // à cheval sur l'entrée d'un tunnel : la façade prend le relais
        for (const k of [p, q, r]) som(k % nx, Math.floor(k / nx));
      }
    }
    const m = F.maille(); if (m) { m.name = "terrain"; if (differe) figerMailleDifferee(m); scene.add(m); }
  }
  const depart = departProgressif() ? at(S.s) : null;
  for (let tj = 0; tj < nz - 1; tj += T) for (let ti = 0; ti < nx - 1; ti += T) {
    await souffle();
    tuileAuDepart(depart, x0 + (ti + T / 2) * C, z0 + (tj + T / 2) * C, demi, 520,
      differe => construireCarreau(ti, tj, differe));
  }
  minuter("terrain.mailles", tMailles);
}

function construireRives() {
  return;   // (24/11) une ville dessinée : la piste n'a pas de rives
  
  // la ligne, de s0 à s1 ; puis la voie « force » de chaque fourche, entre les deux mêmes mètres (idx et at la suivent : surLaVoie)
  
  
  
  
}

/* le cratère d'une montagne au milieu du circuit (champ.js : MASSIF) : de la lave au fond, sa lueur, une fumée qui monte */
function construireMassif() {
  return;
  
  
  
   
  
  
}
