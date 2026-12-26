/* ============ le cycliste sur son vélo : comment il bouge ============
   Le squelette (squelette.js) et le vélo (velopop.js) sont assemblés, puis posés à chaque image, tout par le calcul :
   - les roues et le pédalier tournent (os « roue_av », « roue_ar », « pedalier » ; les pédales restent à plat, la cheville joue) ;
   - les pieds sur les vraies pédales (cinématique inverse à deux os : hanche → genou → cheville, puis le pied vers l'avant de la pédale) ;
   - le bassin sur la selle (os d'accroche « selle »), le buste penché juste assez pour que les mains tombent sur les cocottes
     (« cocotte_l/r », angle trouvé une fois par dichotomie), les coudes souples, la tête relevée vers la route.
   Sa peau et ses habits : figurine.js. Usage :
     const e = await Coureur.equipage({velo: VeloPop.fabriquer(fiche)}); Figurine.habiller(e, tenue); scene.add(e.groupe);
     chaque image : e.poser(dt, {cadence: 88, vitesse: 9})
   Le vélo et le coureur regardent vers +Z ; leur gauche est en +X. */
"use strict";
window.Coureur = (function () {
  const MATERIAU = new THREE.MeshLambertMaterial({ vertexColors: true, skinning: true });
  const V = (x, y, z) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion();
  const _a = V(), _b = V(), _d = V(), _q = Q(), _r = Q(), _p = V(), _s = V();
  /* ---------- le squelette, sans calcul inutile (23/12 : une pose coûte moitié moins, au même geste près) ----------
     Un os qui tourne ne recalcule rien : il se note, avec tout ce qu'il porte, « à refaire ». Sa place (frais) et sa rotation dans le monde (tour) ne sont calculées
     que quand on les lit, une seule fois.
       __m : sa matrice locale est à refaire ; __p : sa place ; __r : sa rotation dans le monde (__w) ; __t : il a quitté la pose de repos.
     On écrit ses rotations sans passer par three.js (tourner), qui recalculerait à chaque fois des angles d'Euler dont personne ne se sert. */
  function frais(o) {
    if (o.__p) { if (o.__m) { o.updateMatrix(); o.__m = false; } o.matrixWorld.multiplyMatrices(frais(o.parent), o.matrix); o.__p = false; }
    return o.matrixWorld;
  }
  function tour(o) { if (o.__r) { o.__w.multiplyQuaternions(tour(o.parent), o.quaternion); o.__r = false; } return o.__w; }
  function perimer(o) { const L = o.children; for (let i = 0; i < L.length; i++) { const c = L[i]; if (c.__p && c.__r) continue; c.__p = c.__r = true; perimer(c); } }   // déjà à refaire : tout ce qu'il porte l'est aussi
  function tourner(o, q) { const t = o.quaternion; t._x = q._x; t._y = q._y; t._z = q._z; t._w = q._w; }
  function ecrire(os) {   // sa rotation dans le monde (__w) vient d'être choisie : la sienne, vue de son parent
    tourner(os, _r.copy(tour(os.parent)).conjugate().multiply(os.__w)); os.__m = os.__p = os.__t = true; perimer(os);
  }
  const pos = o => V().setFromMatrixPosition(frais(o));
  const quat = (o, q) => { o.matrixWorld.decompose(_p, q, _s); return q; };   // la rotation d'une pièce du vélo

  /* ---------- les gestes de base (monde) ---------- */
  function aligner(os, enfant, cible) {   // tourne un os pour que la direction os → enfant vise la cible
    _a.setFromMatrixPosition(frais(os)); _b.setFromMatrixPosition(frais(enfant)).sub(_a).normalize(); _d.copy(cible).sub(_a).normalize();
    tour(os).premultiply(_q.setFromUnitVectors(_b, _d)); ecrire(os);
  }
  function tournerMonde(os, axe, angle) { tour(os).premultiply(_q.setFromAxisAngle(axe, angle)); ecrire(os); }
  /* ---------- la prise : la barre dans la paume, les doigts refermés autour, le pouce dessous ----------
     Tout se dit dans le repère de la main : F vers les doigts, N le dos de la main, L vers l'index (mesurer : une fois par main, sur le squelette au repos).
     saisir(H, B, A) : H, la main ; B, la barre { p, axe (vers l'index), r, dos } ; A, la direction de l'avant-bras → où va le poignet, comment la main est tournée, et chaque doigt.
     La main roule autour de la barre et la prend un peu en biais pour que le poignet reste souple ; chaque phalange se replie jusqu'à toucher la barre. Calculé une fois par
     prise et par posture, puis gardé dans le repère du guidon : en route, les mains ne glissent jamais dessus et rien n'est refait. */
  const DOIGTS = ["index", "middle", "ring", "pinky"], PAUME = { f: .088, n: .0215, doigt: .0115 }, _M4 = new THREE.Matrix4();
  const repere = (F, N) => Q().setFromRotationMatrix(_M4.makeBasis(F, N, F.clone().cross(N)));
  const auPlan = (v, n) => v.clone().addScaledVector(n, -v.dot(n) / n.lengthSq()), angleAutour = (a, b, n) => Math.atan2(a.clone().cross(b).dot(n), a.dot(b));
  function mesurer(os, c) {
    const W = pos(os["hand_" + c]), sg = c === "l" ? 1 : -1, F = pos(os["middle_01_" + c]).sub(W).normalize(), L = auPlan(pos(os["index_01_" + c]).sub(pos(os["pinky_01_" + c])), F).normalize(), N = L.clone().cross(F).multiplyScalar(sg);
    const inv = repere(F, N).invert(), H = { sg, main: inv.clone().multiply(tour(os["hand_" + c])), D: {} };
    for (const d of [...DOIGTS, "thumb"]) { const O = [1, 2, 3].map(k => os[d + "_0" + k + "_" + c]), J = O.map(o => pos(o).sub(W).applyQuaternion(inv));   // les jointures : (f, n, l), l compté vers l'index à gauche, à l'opposé à droite
      H.D[d] = O.map((o, k) => { const u = J[Math.min(2, k + 1)].clone().sub(J[Math.min(1, k)]).normalize(), n = auPlan(V(0, 1, 0), u).normalize();
        return { nom: d + "_0" + (k + 1) + "_" + c, p: J[k], l: k < 2 ? J[k + 1].distanceTo(J[k]) : d === "thumb" ? .026 : .030, u, r: repere(u, n).invert().multiply(inv).multiply(tour(o)) }; }); }
    H.l0 = (H.D.index[0].p.z + H.D.pinky[0].p.z) / 2; return H;
  }
  // la rotation de chaque phalange, vue de son parent, d'après sa direction dans le repère de la main
  function plier(H, dirs) { const R = {}; for (const d in dirs) { let par = H.main; H.D[d].forEach((o, k) => { const u = dirs[d][k], n = d === "thumb" ? auPlan(V(0, 1, 0), u) : V(-u.y, u.x, 0), q = repere(u, n.normalize()).multiply(o.r); R[o.nom] = par.clone().invert().multiply(q); par = q; }); } return R; }
  const doigtPlie = L => { let a = 0; return L.map(x => { a += x; return V(Math.cos(a), -Math.sin(a), 0); }); };
  // des mains toutes faites : ouverte (un salut), poing (la victoire), pouce levé
  const mainFaite = (H, plis, pouce) => plier(H, Object.assign(Object.fromEntries(DOIGTS.map((d, i) => [d, doigtPlie(plis[i])])), { thumb: pouce.map(([f, n, l]) => V(f, n, l * H.sg).normalize()) }));
  const FAITES = { ouverte: [[[.02, .06, .05], [0, .05, .05], [.03, .06, .05], [.08, .08, .06]], [[.55, -.25, .8], [.75, -.12, .6], [.85, -.05, .45]]], souple: [[[.35, .45, .3], [.42, .5, .32], [.5, .55, .35], [.58, .6, .35]], [[.8, -.45, .45], [.9, -.4, .15], [.95, -.35, 0]]],
    index: [[[.12, .12, .08], [1.15, 1.5, .9], [1.3, 1.6, .95], [1.4, 1.6, .95]], [[.8, -.5, .35], [.7, -.65, -.2], [.4, -.7, -.6]]],
    poing: [[[1.35, 1.65, .95], [1.4, 1.65, .95], [1.42, 1.65, .95], [1.45, 1.6, .95]], [[.75, -.6, .55], [.62, -.7, -.25], [.25, -.55, -.8]]], pouce: [[[1.35, 1.65, .95], [1.4, 1.65, .95], [1.42, 1.65, .95], [1.45, 1.6, .95]], [[.45, -.1, .9], [.1, .05, 1], [-.05, .1, 1]]] };
  function saisir(H, B, A, droit) {
    const T = B.axe.clone().normalize(), N = auPlan(B.dos, T).normalize(), F = N.clone().cross(T).multiplyScalar(H.sg), tourne = (n, a) => { _q.setFromAxisAngle(n, a); F.applyQuaternion(_q); N.applyQuaternion(_q); };
    const a = auPlan(A, T); if (!droit && a.length() > .25) { const x = angleAutour(F, a, T); tourne(T, Math.abs(x) < .8 ? .55 * x : x - .36 * Math.sign(x)); }   // au-delà d'un pli confortable, elle roule autant qu'il faut
    const b = auPlan(A, N); if (!droit && b.length() > .25) tourne(N.clone(), Math.max(-.55, Math.min(.55, .62 * angleAutour(F, b, N))));
    const K = F.clone().cross(N), t = T.dot(F) / (T.dot(K) || 1), biais = Math.hypot(1, t), rb = B.r * (1 + biais) / 2, n0 = -(PAUME.n + B.r), G = { q: repere(F, N).multiply(H.main), p: B.p.clone().addScaledVector(F, -PAUME.f).addScaledVector(N, -n0).addScaledVector(K, -H.l0), d: null, f: null };
    const dirs = {}, frein = {}, loinDe = (f, n, ang, l, cf) => { const c = Math.cos(ang), s = -Math.sin(ang), k = Math.max(0, Math.min(l, (cf - f) * c + (n0 - n) * s)); return Math.hypot(f + c * k - cf, n + s * k - n0); };
    DOIGTS.forEach((d, i) => { const J = H.D[d], cf = PAUME.f + (J[0].p.z - H.l0) * t, ro = rb + PAUME.doigt; let f = J[0].p.x, n = J[0].p.y, a = -.25; const P = [];
      J.forEach((o, k) => { const max = a + [1.75, 1.9, 1.3][k], a0 = a; while (a < max && loinDe(f, n, a, o.l, cf) > ro) a += .03; if (k && a - a0 < .12) a = a0 + .12; P.push(a - (k ? a0 : 0)); f += o.l * Math.cos(a); n -= o.l * Math.sin(a); });
      dirs[d] = doigtPlie(P); const w = [1, .8, 0, 0][i]; frein[d] = doigtPlie([P[0] * (1 - .62 * w), P[1] * (1 - .5 * w), P[2] * (1 - .15 * w)]); });
    // le pouce : de l'autre côté de la barre, puis dessous, vers l'index
    const J = H.D.thumb, ro = rb + .0135, lp = H.D.index[0].p.z, sur = (phi, l) => V(PAUME.f + (l - H.l0) * t - ro * Math.cos(phi), n0 - ro * Math.sin(phi), l), P0 = J[0].p.clone(), but = sur(.75, lp + H.sg * .006), v = but.clone().sub(P0), D = Math.min(v.length(), (J[0].l + J[1].l) * .985), u = v.normalize(), x = (J[0].l ** 2 - J[1].l ** 2 + D * D) / (2 * D), h = Math.sqrt(Math.max(0, J[0].l ** 2 - x * x)), pole = auPlan(V(-.5, .1, H.sg), u).normalize();
    const coude = P0.clone().addScaledVector(u, x).addScaledVector(pole, h), fin = P0.clone().addScaledVector(u, D), bout = sur(1.75, lp - H.sg * .012);
    dirs.thumb = [coude.clone().sub(P0).normalize(), fin.clone().sub(coude).normalize(), bout.sub(fin).normalize()];
    G.d = plier(H, dirs); G.f = Object.assign({}, G.d, plier(H, Object.assign(frein, { thumb: dirs.thumb }))); return G;
  }
  function deuxOs(haut, milieu, bout, cible, pole) {   // la jambe ou le bras : le genou (coude) placé pour que le bout touche la cible
    const H = pos(haut), L1 = H.distanceTo(pos(milieu)), L2 = pos(milieu).distanceTo(pos(bout));
    const v = cible.clone().sub(H), d = Math.min(v.length(), (L1 + L2) * .999), dir = v.normalize();
    const a = (L1 * L1 - L2 * L2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, L1 * L1 - a * a));
    const p = pole.clone().sub(dir.clone().multiplyScalar(pole.dot(dir))).normalize();
    aligner(haut, milieu, H.clone().add(dir.clone().multiplyScalar(a)).add(p.multiplyScalar(h)));
    aligner(milieu, bout, H.add(dir.multiplyScalar(d)));
  }
  function osDe(racine) { const o = {}; racine.traverse(n => { if (n.isBone) o[n.name] = n; }); return o; }
  // la pose de repos : copiée une fois ; ensuite, seuls les os qui ont bougé y reviennent
  function memoriser(racine) { let sq = null; racine.traverse(n => { if (n.skeleton && !sq) sq = n.skeleton; }); if (sq) sq.pose();
    const L = []; racine.traverse(n => { if (n.isBone) { n.updateMatrix(); n.__repos = [n.quaternion.clone(), n.matrix.clone()]; n.__w = Q(); n.__p = n.__r = true; L.push([n, n.position.clone(), n.quaternion.clone(), n.scale.clone()]); } }); return L; }
  function reposer(n) { const [q, M] = n.__repos; tourner(n, q); n.matrix.copy(M); n.__m = n.__t = false; if (!(n.__p && n.__r)) { n.__p = n.__r = true; perimer(n); } }

  /* ---------- les mouvements (étape 4 du plan) ----------
     D'après la biomécanique du cyclisme (aucune image copiée) : assis, le genou presque tendu en bas du tour (~30° de flexion) et très plié
     en haut ; la cheville joue (pointe basse en bas et derrière, talon plus bas devant) ; en danseuse (côtes, relances) la cadence baisse
     (~65-75 tr/min), les hanches montent et avancent au-dessus du pédalier, le vélo balance sous le coureur (~8°, du côté opposé à la
     jambe qui pousse) pendant que le buste reste droit ; en roue libre les pédales se mettent à plat ; en descente et à grande vitesse
     les mains vont en bas du cintre, dans les côtes assis en haut du cintre, sinon sur les cocottes ; dans un virage le vélo et le
     coureur penchent ensemble (la tête garde l'horizon) ; à l'arrêt, pied gauche à terre, vélo penché à gauche, pédale droite en haut
     devant pour repartir. */
  const lisser = (x, cible, dt, tau) => x + (cible - x) * (1 - Math.exp(-dt / tau));
  const ent = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
  const A_ARRET = .9, A_PLAT = Math.PI / 2;   // pédale droite en haut devant ; pédales à plat
  let graine = 7;
  const hasard = () => { graine = (graine * 16807) % 2147483647; return graine / 2147483647; };
  const MAINS = ["cocottes", "haut", "bas"];
  /* (lot 2d) la vitesse engagée (1 = la plus facile, n = la plus dure) → [plateau, pignon] du vélo (pignon 0 = le plus petit, dehors) :
     deux plateaux : le petit pour les premières vitesses (du plus grand pignon au 2e plus petit), puis le grand (du plus grand au plus petit) :
     chaque appui sur + ou − fait bouger la chaîne ; un seul plateau : les vitesses réparties sur les pignons */
  function rapport(b, n, I) {
    b = Math.max(1, Math.min(n, Math.round(b)));
    if (I.nR === 2 && n > I.nP) { const ns = n - I.nP;
      if (b <= ns) return [0, I.nP - 1 - Math.round((b - 1) * (I.nP - 2) / Math.max(1, ns - 1))];
      return [1, I.nP - 1 - (b - ns - 1)]; }
    return [I.nR - 1, Math.round((n - b) / Math.max(1, n - 1) * (I.nP - 1))];
  }
  const ASSISE = { haut: .09, avant: .04 }, PEDALE = .0;   // les hanches au-dessus de la selle ; le dessus de la pédale au-dessus de l'accroche « appui »
  const PRIO = { boire: 1, etirer: 1, lunettes: 1, paysage: 1, secouer: 1, salut: 2, fete: 3, feteRecord: 3 };

  /* (lot 2c) les gestes sur le vélo, de temps en temps et seulement quand la route s'y prête : boire au bidon (sur le plat, à allure
     régulière, en ligne droite) et s'étirer (après une côte). Ils s'appliquent après la pose (jambes, bras) et la retouchent. */
  /* Un geste : duree ; faire(e, t, w, A), appelé une fois le corps posé (t : son temps, w : 0 → 1 → 0 au début et à la fin, A : les axes) ; corps(…), avant les bras et les jambes, pour ce que le buste y met ;
     redresse : de combien il se relève ; mains : la prise de l'autre main ; enAir : les mains qui lâchent. Un bras va vers sa place (_bras), puis la main se tourne et se ferme (_main) : la barre est lâchée et reprise en douceur. */
  const part = (t, a, b) => ent((t - a) / (b - a)), entre = (t, a, b, c, d) => part(t, a, b) * (1 - part(t, c, d));
  const GESTES = {
    boire: { enAir: () => "r", duree: 4.8, corps(e, t, w, A) {   // il se penche un peu du côté du bidon pour l'attraper, puis se redresse pour boire
      const va = entre(t, .1, .7, .95, 1.5) + entre(t, 3.0, 3.5, 3.8, 4.5), boit = entre(t, 1.2, 1.8, 2.9, 3.4);
      tournerMonde(e.os.spine_01, A.cote, .16 * va - .08 * boit); tournerMonde(e.os.spine_02, A.devant, .12 * va); tournerMonde(e.os.spine_03, A.haut, -.10 * va); tournerMonde(e.os.neck_01, A.cote, .10 * va);
    }, faire(e, t, w, A) {   // la main droite va chercher le bidon dans son porte-bidon, boit, le remet
      const b = e._bidonVelo; if (!b) return;
      const tenu = t > .82 && t < 3.72, leve = entre(t, .9, 1.7, 2.9, 3.65), W = part(t, 0, .75) * (1 - part(t, 3.8, 4.6)), M = frais(b.mesh.parent), C0 = b.centre.clone().applyMatrix4(M), U0 = b.axe.clone().transformDirection(M);
      const tete = entre(t, 1.55, 1.95, 2.75, 3.15); tournerMonde(e.os.neck_01, A.cote, -.20 * tete); tournerMonde(e.os.head, A.cote, -.30 * tete); tournerMonde(e.os.head, A.haut, -.10 * tete);
      const T = tour(e.os.head), bouche = V(0, 1.647, .152).sub(e.teteRepos).applyQuaternion(_q.copy(T).multiply(e.teteInv)).add(pos(e.os.head));
      const U1 = A.devant.clone().multiplyScalar(-.80).addScaledVector(A.haut, -.42 - .25 * tete).addScaledVector(A.cote, .22).normalize(), C1 = bouche.clone().addScaledVector(U1, -(b.haut || .1) - .004);
      const C = C0.clone().lerp(C1, leve).addScaledVector(A.cote, -.11 * Math.sin(Math.PI * leve)).addScaledVector(A.devant, .05 * Math.sin(Math.PI * leve)), U = U0.clone().applyQuaternion(Q().slerp(Q().setFromUnitVectors(U0, U1), leve));
      const G = saisir(e.mainsH.r, { p: C.clone().addScaledVector(U, .012), axe: U, r: b.r || .036, dos: A.cote.clone().multiplyScalar(-1).addScaledVector(A.devant, .15) }, U, true), va = G.p.clone().addScaledVector(A.cote, -.07 * (1 - part(t, .35, .75) * (1 - part(t, 3.75, 4.1))));
      e._bras("r", va, W, A.cote.clone().multiplyScalar(-.9).addScaledVector(A.haut, -.6 + .2 * leve).addScaledVector(A.devant, -.45 * (1 - leve)));
      e._main("r", G.q, FAITE(e, "r", "souple"), W); e._main("r", null, G.d, entre(t, .55, .8, 3.72, 3.95));
      // le bidon suit la main (sa matrice posée à la main, remise à zéro quand il retourne dans son porte-bidon)
      if (tenu) { const m = b.mesh, inv = new THREE.Matrix4().copy(frais(m.parent)).invert(), pl = C.applyMatrix4(inv), q = Q().setFromUnitVectors(b.axe, U.transformDirection(inv));
        m.matrixAutoUpdate = false; m.matrix.makeTranslation(-b.centre.x, -b.centre.y, -b.centre.z).premultiply(new THREE.Matrix4().makeRotationFromQuaternion(q)).premultiply(new THREE.Matrix4().makeTranslation(pl.x, pl.y, pl.z)); m.updateMatrixWorld(true); }
      else e._rangerBidon();
    } },
    // (lot 2d) un signe de la main à quelqu'un qu'on double (la main de son côté lâche le guidon, la tête se tourne vers lui) ; une fois sur trois, le pouce levé
    salut: { enAir: e => e.salutCote || "r", duree: 2.3, redresse: .12, corps(e, t, w, A) { const sg = e.salutCote === "l" ? 1 : -1; tournerMonde(e.os.spine_03, A.haut, sg * .14 * w); }, faire(e, t, w, A) {
      const c = e.salutCote || "r", sg = c === "l" ? 1 : -1, W = entre(t, .05, .55, 1.65, 2.25), pouce = e.variante % 3 === 0, bat = pouce ? .10 * Math.sin(Math.max(0, t - .5) * 7) : .38 * Math.sin(Math.max(0, t - .45) * 11.5) * entre(t, .4, .65, 1.45, 1.7);
      const dehors = A.cote.clone().multiplyScalar(sg), E = pos(e.os["upperarm_" + c]);
      e._bras(c, E.addScaledVector(dehors, pouce ? .16 : .27 + .05 * bat).addScaledVector(A.devant, pouce ? .34 : .20).addScaledVector(A.haut, pouce ? .06 : .16), W, dehors.clone().addScaledVector(A.haut, -.9).addScaledVector(A.devant, -.2));
      if (pouce) e._main(c, e._versMain(c, A.devant.clone().addScaledVector(dehors, .55).addScaledVector(A.haut, .1 + bat), dehors.clone().addScaledVector(A.devant, -.5)), FAITE(e, c, "pouce"), W);
      else e._main(c, e._versMain(c, A.haut.clone().addScaledVector(dehors, .18 + bat), A.devant.clone().multiplyScalar(-.75).addScaledVector(dehors, -.65)), FAITE(e, c, "ouverte"), W);
      tournerMonde(e.os.neck_01, A.haut, sg * .32 * W); tournerMonde(e.os.head, A.haut, sg * .30 * W); tournerMonde(e.os.head, A.cote, .10 * Math.sin(Math.PI * part(t, .5, 1.1)) * w);
    } },
    // (lot 2d) au passage de la ligne : le poing gauche, serré, qui tire deux fois vers le bas ; sur un record, les deux bras au ciel, redressé, les mains ouvertes, qui secouent de joie
    fete: { enAir: () => "l", duree: 2.8, redresse: .35, faire(e, t, w, A) {
      const W = entre(t, .1, .55, 2.2, 2.75), tire = Math.pow(Math.max(0, Math.sin((t - .55) * 5.4)), 2) * entre(t, .5, .6, 1.75, 1.9), E = pos(e.os.upperarm_l);
      e._bras("l", E.addScaledVector(A.haut, .46 - .26 * tire).addScaledVector(A.cote, .13 + .06 * tire).addScaledVector(A.devant, .12 + .06 * tire), W, A.cote.clone().addScaledVector(A.devant, .15).addScaledVector(A.haut, -.5));
      e._main("l", e._versMain("l", A.haut.clone().addScaledVector(A.devant, .12), A.cote.clone().multiplyScalar(.5).addScaledVector(A.devant, -.8)), FAITE(e, "l", "poing"), W);
      tournerMonde(e.os.spine_03, A.cote, .07 * tire); tournerMonde(e.os.head, A.cote, (-.14 + .10 * tire) * W);
    } },
    feteRecord: { enAir: () => "lr", duree: 3.6, redresse: .8, faire(e, t, w, A) {
      const W = entre(t, .15, .7, 2.9, 3.5), bat = Math.sin(t * 8.5) * entre(t, .7, .9, 2.6, 2.9), poing = part(t, .9, 1.2);
      for (const c of ["l", "r"]) { const sg = c === "l" ? 1 : -1, E = pos(e.os["upperarm_" + c]), dehors = A.cote.clone().multiplyScalar(sg);
        e._bras(c, E.addScaledVector(A.haut, .455 + .02 * bat * sg).addScaledVector(dehors, .15 + .02 * bat).addScaledVector(A.devant, .05), W, dehors.clone().addScaledVector(A.devant, .25));
        e._main(c, e._versMain(c, A.haut.clone().addScaledVector(dehors, .30 + .16 * bat * sg), A.devant.clone().multiplyScalar(-1).addScaledVector(dehors, .2)), FAITE(e, c, "ouverte"), W); if (e.variante % 2) e._main(c, null, FAITE(e, c, "poing"), W * poing); }
      tournerMonde(e.os.neck_01, A.cote, -.12 * W); tournerMonde(e.os.head, A.cote, -.18 * W); tournerMonde(e.os.head, A.devant, .08 * bat);
    } },
    // après une côte : redressé, le dos qui s'étire, la nuque qui roule ; un bras au ciel, ou la main au creux des reins
    etirer: { enAir: () => "l", duree: 4.6, mains: "haut", redresse: .25, corps(e, t, w, A) { tournerMonde(e.os.spine_02, A.cote, -.12 * w); tournerMonde(e.os.spine_03, A.devant, (e.variante % 2 ? .02 : -.12) * entre(t, .8, 1.5, 3.0, 3.7)); }, faire(e, t, w, A) {
      const W = entre(t, .6, 1.4, 3.2, 4.1), E = pos(e.os.upperarm_l);
      if (e.variante % 2) { const R = pos(e.os.spine_01), dos = A.devant.clone().multiplyScalar(-1);   // la main au creux des reins, le coude dehors
        e._bras("l", R.addScaledVector(A.cote, .165).addScaledVector(dos, .115).addScaledVector(A.haut, .045), W, A.cote.clone().addScaledVector(dos, .7).addScaledVector(A.haut, -.2));
        e._main("l", e._versMain("l", A.cote.clone().multiplyScalar(-1).addScaledVector(A.haut, -.55), dos.clone().addScaledVector(A.haut, .35)), FAITE(e, "l", "souple"), W); }
      else { e._bras("l", E.addScaledVector(A.haut, .475).addScaledVector(A.cote, .02 + .05 * Math.sin(t * 2)).addScaledVector(A.devant, .03), W, A.cote.clone().addScaledVector(A.devant, -.3));
        e._main("l", e._versMain("l", A.haut.clone().addScaledVector(A.cote, -.25), A.cote.clone().multiplyScalar(.6).addScaledVector(A.devant, -.8)), FAITE(e, "l", "ouverte"), W); }
      tournerMonde(e.os.neck_01, A.cote, -.08 * w); tournerMonde(e.os.head, A.devant, .22 * Math.sin(Math.max(0, t - .8) * 2.2) * w);
    } },
    // il remonte ses lunettes d'un doigt (ou s'essuie le front, sans lunettes)
    lunettes: { enAir: () => "r", duree: 2.2, faire(e, t, w, A) {
      const W = entre(t, .05, .7, 1.35, 2.1), pousse = entre(t, .7, .9, 1.1, 1.3), q = _q.copy(tour(e.os.head)).multiply(e.teteInv).clone(), T = p => V(...p).sub(e.teteRepos).applyQuaternion(q).add(pos(e.os.head));
      const devant = V(0, 0, 1).applyQuaternion(q), haut = V(0, 1, 0).applyQuaternion(q), cote = V(-1, 0, 0).applyQuaternion(q), front = !e.lunettes, x = front ? .07 * Math.cos(t * 3.2) : 0;   // la main droite, le bout de l'index sur le pont
      const F = haut.clone().multiplyScalar(.55).addScaledVector(cote, -.8).addScaledVector(devant, -.25).normalize(), but = T(front ? [x, 1.775, .150] : [-.010, 1.722 + .006 * pousse, .172 + .016 * (1 - pousse)]);
      e._bras("r", but.addScaledVector(F, front ? -.13 : -.197).addScaledVector(devant, .02), W, cote.clone().addScaledVector(A.haut, -.9).addScaledVector(A.devant, .1));
      e._main("r", e._versMain("r", F, devant.clone().addScaledVector(haut, .3)), FAITE(e, "r", front ? "souple" : "index"), W);
      tournerMonde(e.os.head, A.cote, (.07 - .05 * pousse) * W);
    } },
    // il se relève un peu et regarde le paysage, d'un côté puis de l'autre
    paysage: { duree: 5.2, mains: "haut", redresse: .16, corps(e, t, w, A) { const y = e.variante % 2 ? 1 : -1, r = y * (entre(t, .5, 1.2, 2.2, 2.9) - .7 * entre(t, 2.5, 3.2, 4.0, 4.7)); tournerMonde(e.os.spine_03, A.haut, .16 * r); tournerMonde(e.os.neck_01, A.haut, .30 * r); tournerMonde(e.os.head, A.haut, .38 * r); tournerMonde(e.os.head, A.cote, -.08 * w); }, faire() { } },
    // une main fatiguée : elle lâche le guidon et se secoue sur le côté
    secouer: { enAir: e => e.variante % 2 ? "l" : "r", duree: 2.6, faire(e, t, w, A) {
      const c = e.variante % 2 ? "l" : "r", sg = c === "l" ? 1 : -1, W = entre(t, .05, .6, 1.8, 2.5), v = entre(t, .55, .75, 1.6, 1.85), b = Math.sin(t * 21) * v, dehors = A.cote.clone().multiplyScalar(sg), E = pos(e.os["upperarm_" + c]);
      e._bras(c, E.addScaledVector(dehors, .13).addScaledVector(A.devant, .10).addScaledVector(A.haut, -.44 + .008 * b), W, dehors.clone().addScaledVector(A.devant, -.8));
      e._main(c, e._versMain(c, A.haut.clone().multiplyScalar(-1).addScaledVector(A.devant, .2 + .42 * b), dehors.clone().addScaledVector(A.devant, .2)), FAITE(e, c, "souple"), W);
    } },
  };
  const FAITE = (e, c, n) => e.mainsH[c][n];

  /* les 53 os (squelette.js) et « corps », qui les tient : la figurine s'y attache */
  function squelette() {
    const Q_ = SQUELETTE, os = Q_.os.map(([nom, , p, q, t]) => { const b = new THREE.Bone(); b.name = nom; b.position.fromArray(p); b.quaternion.fromArray(q); b.scale.fromArray(t); return b; });
    Q_.os.forEach(([, enfants], i) => enfants.forEach(k => os[i].add(os[k])));
    const corps = new THREE.Object3D(), racine = new THREE.Group(); corps.name = "corps"; racine.add(corps, os[0]); racine.updateMatrixWorld(true);
    corps.skeleton = new THREE.Skeleton(os, os.map((_, i) => new THREE.Matrix4().fromArray(Q_.repos, i * 16))); corps.bindMatrix = new THREE.Matrix4(); return racine;
  }

  const RIENS = [1.2, 1.9, 2.8];   // combien de secondes dure chacun : se recaler sur la selle, décontracter les épaules, étirer sa nuque
  class Equipage {
    constructor(gV) {
      this.groupe = new THREE.Group();     // posé par le jeu : place sur la route, cap, pente
      this.pivot = new THREE.Group();      // l'inclinaison (virage, pied à terre), autour de la ligne des roues au sol
      this.groupe.add(this.pivot);
      this.velo = THREE.SkeletonUtils.clone(gV.scene);
      this.coureur = squelette();
      this.pivot.add(this.velo, this.coureur);
      for (const r of [this.velo, this.coureur]) r.traverse(n => { if (n.isSkinnedMesh) { n.material = MATERIAU; n.frustumCulled = false; } });
      this.os = osDe(this.coureur); this.vo = osDe(this.velo);
      this.angle = 0; this.t = 0; this.penches = {};
      this.s = { danse: 0, libre: 0, pied: 0, incline: 0, effort: .5, cocottes: 1, haut: 0, bas: 0, regard: 0, frein: 0, sprint: 0 };
      // (lot 2d) la cadence lissée, la fatigue, le départ en danseuse, l'arrêt, le souffle (sa phase), les regards de côté, le niveau de détail
      this.cad = 88; this.fatigue = 0; this.departT = 0; this.arretT = 0; this.phS = 0; this.regardSg = 1; this.niveau = 0; this.salutCote = "r"; this.rien = { k: 0, t: -1, dans: 12, sg: 1 };
      // (lot 2c) la prise du guidon décidée seule (avec un temps de réflexion), les gestes de temps en temps, la fourche, le flou des roues
      this.prise = "cocottes"; this.priseT = 0; this.gestesAuto = true; this.prochainGeste = 60 + hasard() * 90; this.cote = 0; this.plat = 0; this.dist = 0;
      this.fz = 0; this.fv = 0;
      this.balance = Math.max(.35, 1 - 2.6 * Math.max(0, this.vo.cocotte_l.getWorldPosition(V()).y - this.vo.selle.getWorldPosition(V()).y - .15));   // plus les mains sont hautes, moins le vélo balance en danseuse
      this.variante = 0; this.lunettes = true; this.prochainRegard = 6 + hasard() * 12; this.regardT = -1;
      this.geste = null;
      // les pièces qui tournent : leur repos, et l'axe du côté (x du vélo) vu de leur parent
      this.tourne = {};
      this.reposC = memoriser(this.coureur);
      this.velo.updateMatrixWorld(true);
      // (lot 2c) la chaîne, les rayons et leur voile, le bidon, la fourche suspendue (userData copié par SkeletonUtils : sans fonctions)
      this.rayons = []; this.voiles = []; this.details = []; this.dChaine = 0; this.vit = null;
      this.velo.traverse(n => { if (!n.isMesh) return;
        if (n.name === "chaine" && window.VeloPop && VeloPop.lienChaine) { this.majChaine = VeloPop.lienChaine(n); this.infoChaine = n.userData.chaine || null; this.details.push(n); }
        // (lot 2d) la chape du dérailleur (elle suit le pignon), celle du dérailleur avant (le plateau), les petits détails cachés de loin
        const tg = n.userData.tag;
        if (tg === "chape") this.chape = n; if (tg === "chapeAv") this.chapeAv = n;
        if (tg === "detail" || tg === "chape" || tg === "chapeAv") this.details.push(n);
        if (n.userData.tag === "rayons") this.rayons.push(n);
        if (n.userData.voile) { n.material = n.material.clone(); this.voiles.push(n); }
        if (n.userData.bidon) { const b = n.userData.bidon, v3 = o => new THREE.Vector3(o.x, o.y, o.z); this._bidonVelo = { mesh: n, centre: v3(b.centre), axe: v3(b.axe).normalize(), r: b.r, haut: b.haut }; } });
      if (this.infoChaine) { const I = this.infoChaine; this.vit = { r: Math.floor(I.def / I.nP), p: I.def % I.nP }; }
      const fb = this.vo.fourche_bas;
      if (fb && fb.userData.course) { const a = fb.userData.axe; this.fourche = { os: fb, axe: new THREE.Vector3(a.x, a.y, a.z).normalize(), course: fb.userData.course, repos: fb.position.clone() }; }
      const qv = this.velo.getWorldQuaternion(Q()).invert();
      const T = this.velo.userData.rayons || { av: .336, ar: .336 }; this.tours = [["roue_av", 1 / T.av], ["roue_ar", 1 / T.ar]].filter(([n]) => this.vo[n]);
      for (const n of ["roue_av", "roue_ar", "pedalier", "pedale_l", "pedale_r"]) {
        const b = this.vo[n]; if (!b) continue;
        const qp = qv.clone().multiply(b.parent.getWorldQuaternion(Q()));
        this.tourne[n] = { repos: b.quaternion.clone(), axe: new THREE.Vector3(1, 0, 0).applyQuaternion(qp.invert()) };
      }
      if (this.vo.moulin) this.tourne.moulin = { repos: this.vo.moulin.quaternion.clone(), axe: new THREE.Vector3(0, 0, 1) };
      // les mesures du coureur, au repos
      this.coureur.updateMatrixWorld(true); for (const [n] of this.reposC) n.__p = n.__r = false;
      const o = this.os;
      this.longBras = pos(o.upperarm_l).distanceTo(pos(o.lowerarm_l)) + pos(o.lowerarm_l).distanceTo(pos(o.hand_l));
      this.teteRepos = this.coureur.worldToLocal(pos(o.head)); { const f = pos(o.foot_l), b = pos(o.ball_l), y = this.coureur.position.y; this.semelle = { l: b.z - f.z, hb: b.y - y, hf: f.y - y }; }   // du talon à la plante, et la hauteur de chacune au-dessus de la semelle (à plat, au repos)
      this.hHanche = this.coureur.worldToLocal(pos(o.thigh_l)).y; this.milieu = pos(o.thigh_l).add(pos(o.thigh_r)).multiplyScalar(.5);
      this.racine = this.reposC[0][0]; this.coureur.__w = Q(); for (const [n] of this.reposC) n.__p = n.__r = true;
      this.mainsH = { l: mesurer(o, "l"), r: mesurer(o, "r") }; this.teteInv = tour(o.head).clone().invert(); this.prises = {}; this.tenue = { l: null, r: null };   // les deux mains, leurs prises (saisir), et comment elles sont fermées en ce moment
      for (const c of ["l", "r"]) for (const n in FAITES) this.mainsH[c][n] = mainFaite(this.mainsH[c], ...FAITES[n]);
      // les pièces du vélo qui ne bougent pas sur leur os : leur matrice locale est faite une fois
      this.velo.traverse(n => { if (n.isMesh && n !== this.chape && n !== this.chapeAv && !n.userData.bidon) { n.updateMatrix(); n.matrixAutoUpdate = false; } });
    }
    _tourner(n, angle) { const t = this.tourne[n]; if (t) tourner(this.vo[n], _q.setFromAxisAngle(t.axe, angle).multiply(t.repos)); }
    _axes() { const G = this.groupe.matrixWorld;
      return { cote: V().set(1, 0, 0).transformDirection(G), devant: V().set(0, 0, 1).transformDirection(G), haut: V().set(0, 1, 0).transformDirection(G) }; }
    // un bras vers une cible, mélangé avec la pose qu'il a déjà (w = 0 : rien ne change)
    _bras(c, cible, w, pole) {
      if (w <= 0) return;
      const os = this.os, ici = pos(os["hand_" + c]), E = pos(os["upperarm_" + c]), but = ici.clone().lerp(cible, w).addScaledVector(this._axes().cote, (c === "l" ? .32 : -.32) * w * (1 - w) * Math.min(1, ici.distanceTo(cible) / .5)), u = but.clone().sub(E).normalize();   // elle passe un peu au large du corps
      const avant = auPlan(pos(os["lowerarm_" + c]).sub(E), ici.sub(E)); if (avant.lengthSq() > 1e-8) avant.normalize();   // le coude part d'où il est
      deuxOs(os["upperarm_" + c], os["lowerarm_" + c], os["hand_" + c], but, auPlan(avant.lerp(auPlan(pole, u).normalize(), w), u));
    }
    // la main tournée vers q et fermée comme d (null : comme elle est), mélangée avec ce qu'elle a déjà
    _main(c, q, d, w) {
      if (w <= 0) return; const os = this.os, h = os["hand_" + c]; if (q) { tour(h).slerp(q, w); ecrire(h); }
      if (d) { for (const n in d) { const o = os[n]; tourner(o, _q.copy(o.quaternion).slerp(d[n], w)); o.__m = o.__p = o.__r = true; perimer(o); } this.tenue[c] = null; }
    }
    // une main tournée d'après ses doigts et son dos (monde)
    _versMain(c, F, N) { const f = F.clone().normalize(); return repere(f, auPlan(N, f).normalize()).multiply(this.mainsH[c].main); }
    // les doigts se ferment sur ce que tient la main : rien à refaire tant que rien ne change
    _fermer(c, L, frein) {
      const cle = L.map(([G, w]) => G.n + ":" + w.toFixed(2)).join() + (frein > .01 ? frein.toFixed(2) : ""); if (this.tenue[c] === cle) return; this.tenue[c] = cle;
      for (const n in L[0][0].d) { const o = this.os[n]; let t = 0; for (const [G, w] of L) { t += w; _r.copy(G.d[n]); if (frein > .01) _r.slerp(G.f[n], frein); if (t === w) _q.copy(_r); else _q.slerp(_r, w / t); } tourner(o, _q); o.__m = o.__p = o.__r = true; perimer(o); }
    }
    jouer(nom) { if (GESTES[nom]) { this._rangerBidon(); this.geste = { nom, t: 0 }; this.variante = Math.floor(hasard() * 12); } }
    /* (lot 2d) le niveau de détail selon la distance à la caméra : 0 = tout (moins de ~12 m) ; 1 = sans chaîne, câbles, dérailleurs, cassette,
       rayons (un voile à la place), doigts au repos ; 2 = en plus la figurine allégée (au-delà de ~30 m). Rien d'autre ne change. */
    detail(n) {
      if (n === this.niveau) return; this.niveau = n;
      for (const m of this.details) m.visible = n === 0;
      if (this.figurineLoin && this.figurine) { this.figurineLoin.visible = n === 2; this.figurine.visible = n !== 2; }
    }
    _rangerBidon() { const b = this._bidonVelo; if (b && !b.mesh.matrixAutoUpdate) { b.mesh.matrixAutoUpdate = true; b.mesh.updateMatrix(); b.mesh.updateMatrixWorld(true); } }
    // (lot 2c) un geste sur le vélo peut-il partir maintenant ? boire : sur le plat, régulier, en ligne droite ; s'étirer : juste après une côte
    _gestePossible(nom, o, vitesse, pente) {
      const s = this.s, calme = s.danse < .05 && s.pied < .05 && Math.abs(s.incline) < .05 && (o.virageProche || 0) < .1;
      if (nom === "boire") return calme && !!this._bidonVelo && this._bidonVelo.mesh.visible && Math.abs(pente) < .02 && vitesse > 4 && vitesse < 13;
      if (nom === "paysage") return calme && vitesse > 3 && vitesse < 11 && pente < .03;
      if (nom === "lunettes" && this.grille) return false;
      if (nom === "lunettes" || nom === "secouer") return calme && vitesse > 2.5 && vitesse < 12 && pente < .05;
      return calme && vitesse > 2.5 && pente < .02;
    }

    /* sur le vélo. o = { cadence (tr/min ; 0 = roue libre), vitesse (m/s ; ~0 = pied à terre), pente (0,08 = 8 %), effort (0 à 1),
       virage (inclinaison voulue en radians, + = à gauche), mains ("cocottes" | "haut" | "bas"), danse (true/false : sinon décidée seule) } */
    poser(dt, o = {}) {
      const s = this.s, vitesse = o.vitesse == null ? 9 : o.vitesse, pente = o.pente || 0;
      this.t += dt; this.dist += vitesse * dt;
      // (lot 2c) les gestes de temps en temps : boire (60 à 150 s), s'étirer après une côte (20 s de montée, puis 3 s de plat)
      if (pente > .05) { this.cote += dt; this.plat = 0; } else if (pente < .02) this.plat += dt;
      if (this.gestesAuto && !this.geste) {
        // o.calme === false : trop de choses à l'image, ou quelqu'un à côté ; le geste attend son tour (s'étirer : 20 s au plus après la côte)
        const calme = o.calme !== false;
        if (this.cote >= 20 && this.plat > 3) { if (calme && this._gestePossible("etirer", o, vitesse, pente)) { this.cote = 0; this.jouer("etirer"); } else if (this.plat > 20) this.cote = 0; }
        else if (this.plat > 3 && this.cote < 20) this.cote = Math.max(0, this.cote - dt);
        if (!this.geste && this.t > this.prochainGeste) { const L = calme ? ["boire", "boire", "lunettes", "paysage", "secouer"].filter(n => n !== this.dernier && this._gestePossible(n, o, vitesse, pente)) : [];   // jamais deux fois le même à la suite
          if (L.length) { this.dernier = L[Math.floor(hasard() * L.length)]; this.jouer(this.dernier); this.prochainGeste = this.t + 45 + hasard() * 70; } else this.prochainGeste = this.t + 5; }
      }
      // (lot 2d) ce que le jeu demande : fêter le passage de la ligne, saluer le fantôme qu'on double, regarder derrière quand il revient
      const veutG = o.fete === "record" ? "feteRecord" : o.fete ? "fete" : o.salut && !(vitesse < .35) ? "salut" : null;
      if (veutG && (!this.geste || (PRIO[veutG] || 0) > (PRIO[this.geste.nom] || 0))) { if (veutG === "salut") this.salutCote = o.salut === "g" ? "l" : "r"; this.jouer(veutG); }
      if (o.regard && this.regardT < 0) { this.regardT = 0; this.regardSg = o.regard === "d" ? -1 : 1; }
      const GV = this.geste && GESTES[this.geste.nom];
      if (GV && PRIO[this.geste.nom] === 1 && this.geste.t < 3.6 && !this._gestePossible(this.geste.nom, o, vitesse, this.geste.nom === "boire" ? 0 : Math.min(pente, 0))) this.geste.vite = true;   // la route change : on abrège
      // ce que la situation demande, puis des passages en douceur
      const arret = vitesse < .35, libre = !arret && o.cadence != null && o.cadence < 8;
      // (lot 2d) le départ : après un arrêt, le premier coup de pédale se donne debout (environ une seconde), puis il se rassoit
      if (arret) this.arretT += dt; else { if (this.arretT > .6) this.departT = 1.1; this.arretT = 0; }
      this.departT = Math.max(0, this.departT - dt);
      const effort = o.effort != null ? o.effort : Math.min(1, Math.max(0, .45 + pente * 7));
      const danse = arret || libre ? 0 : (o.danse != null ? +o.danse : (pente > .06 || effort > .92) ? 1 : 0) || (this.departT > 0 ? 1 : 0);
      const sprint = !!o.sprint && danse && !arret;
      // (lot 2c) la prise : en bas du cintre en descente rapide et à grande vitesse, en haut dans les côtes assis, sur les cocottes sinon (et
      // avant un virage serré, où il faut les freins : jamais en haut) ; elle ne change qu'après 1,2 s de la même envie (pas de va-et-vient)
      const frein = Math.max(0, Math.min(1, ((o.virageProche || 0) - .12) / .15));
      let veut = sprint ? this.velo.userData.sprint || "bas" : arret || danse ? "cocottes" : (libre && vitesse > 9) || vitesse > 13.5 || (pente < -.03 && vitesse > 9) ? "bas" : pente > .045 ? "haut" : "cocottes";
      if (frein > .3 && veut === "haut") veut = "cocottes";
      if (GV && GV.mains) veut = GV.mains;
      if(o.routeBulle){
        // Une demande différente repart de zéro pour éviter une prise fugitive au sommet.
        if(this.ciblePrise!==veut){this.ciblePrise=veut;this.priseT=0}
        this.vueCourbe=lisser(this.vueCourbe||0,o.regardCourbe||0,dt,.32);
        const descente=Math.min(1,Math.max(0,(-pente-.018)*23))*Math.min(1,Math.max(0,(vitesse-6)/5));
        const montee=Math.min(1,Math.max(0,(pente-.02)*20));
        this.appuiRoute=lisser(this.appuiRoute||0,arret||danse?0:.066*descente*(1-frein)-.034*montee,dt,.72);
      }
      if (veut !== this.prise) { this.priseT += dt; if (this.priseT > 1.2 || arret || (GV && GV.mains)) { this.prise = veut; this.priseT = 0; } } else this.priseT = 0;
      const mains = o.mains || this.prise;
      s.frein = lisser(s.frein, frein, dt, .25);
      s.danse = lisser(s.danse, danse, dt, .3); s.libre = lisser(s.libre, libre ? 1 : 0, dt, .3); s.pied = lisser(s.pied, arret ? 1 : 0, dt, .3);
      for (const m of MAINS) s[m] = lisser(s[m], m === mains ? 1 : 0, dt, .3);
      s.effort = lisser(s.effort, effort, dt, 1); s.incline = lisser(s.incline, o.virage || 0, dt, .2); s.sprint = lisser(s.sprint, sprint ? 1 : 0, dt, .3);
      // (lot 2d) la fatigue : elle monte quand l'effort dépasse l'habitude, redescend quand il récupère (roue libre, arrêt, allure tranquille)
      if (o.fatigue != null) this.fatigue = o.fatigue;
      else if (!arret) { const e2 = s.effort * (1 - s.libre); this.fatigue = Math.max(0, Math.min(1, this.fatigue + (e2 > .62 ? (e2 - .62) / 110 : -(.62 - e2) / 70) * dt)); }
      else this.fatigue = Math.max(0, this.fatigue - dt / 50);
      const fat = this.fatigue;
      /* (26/12) assis, tout le corps accompagne le coup de pédale, du côté de la jambe qui pousse : le bassin d'abord, puis les épaules, puis la tête, chacun un peu en retard sur l'autre.
         Presque rien à l'allure tranquille, beaucoup à fond, davantage encore épuisé ; plus ample quand les jambes tournent lentement.
         elan(calme, à fond, ce qu'ajoute la fatigue) : une ampleur ; onde(retard) : où l'on en est du coup de pédale. gestesAuto : jamais deux coups de pédale pareils, sauf quand on
         enregistre ses gestes (adversaires.js) : le tour doit se refermer */
      const vivant = this.gestesAuto ? 1 : 0, assis = (1 - s.danse) * (1 - s.libre) * (1 - s.pied), derive = vivant * Math.sin(this.t * .29) * Math.sin(this.t * .13 + 2);
      const ample = assis * Math.max(.75, Math.min(1.15, 1.35 - this.cad / 230)) * (1 + vivant * .2 * Math.sin(this.t * .83) * Math.sin(this.t * .37 + 1));
      const elan = (calme, fond, use = 0) => ample * (calme + (fond - calme) * s.effort ** 1.5 + use * fat), onde = retard => Math.sin(this.angle - retard), force = ent((s.effort - .55) / .45) * assis;
      // de petits riens, toutes les quinze à trente-cinq secondes : il se recale sur la selle, décontracte les épaules, étire sa nuque ; jamais pendant un geste
      const R = this.rien, rien = R.t < 0 ? 0 : Math.sin(Math.PI * Math.min(1, R.t += dt / RIENS[R.k])) ** 2 * assis; if (R.t >= 1) { R.t = -1; R.dans = 15 + 20 * hasard(); }
      if (R.t < 0 && vivant && assis > .95 && !this.geste && (R.dans -= dt) < 0) { R.t = 0; R.k = Math.floor(hasard() * 3); R.sg = hasard() < .5 ? 1 : -1; }
      const recale = R.k === 0 ? rien : 0, souleve = R.k === 1 ? rien : 0, nuque = R.k === 2 ? rien * R.sg : 0;
      if (window.FLOTTE_U) { window.FLOTTE_U.uVent.value = o.vent != null ? o.vent : Math.max(0, Math.min(1, (vitesse - 2) / 12)); window.FLOTTE_U.uTF.value = (window.FLOTTE_U.uTF.value + dt) % 600; }
      // le pédalier : il tourne, ou il se range (à plat en roue libre, pédale droite en haut devant à l'arrêt)
      const a0 = this.angle;
      if (libre || arret) { this.cad = lisser(this.cad, 45, dt, .6);
        const tourne = !arret && Math.abs(s.incline) > .13, per = arret || tourne ? 2 * Math.PI : Math.PI, cible = arret ? A_ARRET : tourne ? (s.incline > 0 ? Math.PI : 0) : A_PLAT;   // dans un virage en roue libre : le pied du dehors en bas
        let d = (((cible - this.angle) % per) + per) % per; if (d > per / 2) d -= per;
        this.angle += d * (1 - Math.exp(-dt / .25));
      } else { this.cad = lisser(this.cad, o.cadence == null ? (danse ? 68 : 88) : o.cadence, dt, .45); this.angle += this.cad / 60 * 2 * Math.PI * dt; }   // (lot 2d) la cadence du vélo arrive par à-coups (une fois par seconde) : les jambes changent de rythme en douceur
      this.roule = (this.roule || 0) + vitesse * dt;   // en mètres : chaque roue tourne selon sa taille
      for (const [n, k] of this.tours) this._tourner(n, this.roule * k); this._tourner("pedalier", this.angle);
      if (this.vo.moulin) { this.tourVent = (this.tourVent || 0) + Math.min(9, vitesse * .9) * dt; this._tourner("moulin", -this.tourVent); }   // le moulin à vent : jamais plus d'un tour et demi par seconde
      /* (lot 2c) la cheville travaille : talon bas pendant la poussée (vers 100° après le point haut), pointe basse en remontant (vers 280°),
         un peu plus pointe basse en danseuse, à peu près à plat en roue libre ; la pédale suit la semelle */
      this.inclPied = th => (.12 - .2 * Math.cos(th - Math.PI - 1.75)) * (1 - s.libre) - .06 * s.libre + .1 * s.danse;   // la semelle : 0 à plat, + le talon levé
      this._tourner("pedale_l", -this.angle + this.inclPied(this.angle)); this._tourner("pedale_r", -this.angle + this.inclPied(this.angle + Math.PI));
      // (lot 2d) les vitesses : quand la vitesse engagée change (et seulement en pédalant), la chape du dérailleur glisse et la chaîne passe de
      // pignon en pignon (~0,1 s chacun) ; un changement de plateau d'abord (~0,35 s). La chaîne avance avec le plateau où elle est.
      if (this.majChaine && this.niveau === 0) {
        const I = this.infoChaine, V = this.vit; let ia = null, ib = null, tt = 0, Rr = .108;
        if (I && V && I.nP > 1) {
          let cr = Math.floor(I.def / I.nP), cp = I.def % I.nP;
          if (o.braquet != null && o.nBraquets > 1) [cr, cp] = rapport(o.braquet, o.nBraquets, I);
          if (!arret && !libre) { if (Math.abs(V.r - cr) > 1e-4) V.r += Math.sign(cr - V.r) * Math.min(Math.abs(cr - V.r), dt / .35);
            else { V.r = cr; if (Math.abs(V.p - cp) > 1e-4) V.p += Math.sign(cp - V.p) * Math.min(Math.abs(cp - V.p), dt / .09); else V.p = cp; } }
          if (o.passage != null) { V.r = cr; V.p = cp; }
          const r0 = Math.min(I.nR - 1, Math.floor(V.r + 1e-6)), fr = V.r - r0, p0 = Math.min(I.nP - 1, Math.floor(V.p + 1e-6)), fp = V.p - p0;
          const r1 = Math.min(I.nR - 1, r0 + 1), p1 = Math.min(I.nP - 1, p0 + 1);
          if (fr > 1e-4) { const pr = Math.round(V.p); ia = r0 * I.nP + pr; ib = r1 * I.nP + pr; tt = fr; } else { ia = r0 * I.nP + p0; ib = r0 * I.nP + p1; tt = fp; }
          Rr = I.rr[r0] + (I.rr[r1] - I.rr[r0]) * fr;
          if (this.chape) this.chape.position.x = I.xs[p0] + (I.xs[p1] - I.xs[p0]) * fp - I.xs[I.def % I.nP];
          if (this.chapeAv) this.chapeAv.position.x = I.xr[r0] + (I.xr[r1] - I.xr[r0]) * fr - I.xr[I.nR - 1];
        }
        this.dChaine += (this.angle - a0) * Rr;
        this.majChaine(this.dChaine, ia, ib, tt);
      }
      // les rayons s'effacent dans un voile dès qu'ils tournent trop vite pour l'œil : cachés à 21 km/h (37 avant : au pas de la montée ils papillotaient, Kiki, 23/12)
      const loin = this.niveau > 0, flou = loin ? .8 : ent((vitesse - 3) / 5);   // (lot 2d) de loin : le voile seul
      if (this.rayons.length) { const cache = loin || (this.rayons[0].visible ? flou > .55 : flou > .45); for (const r of this.rayons) r.visible = !cache; }
      for (const v of this.voiles) { v.visible = flou > .02; const a = Math.min(.92, .5 * v.userData.voile) * flou;
        if (v.material.uniforms && v.material.uniforms.uAlpha) v.material.uniforms.uAlpha.value = a; else v.material.opacity = a; }
      // la fourche suspendue : un ressort amorti, qui s'enfonce aux réceptions (o.choc) et sur les cahots (o.cahots), un peu sous le poids
      if (this.fourche) { const F = this.fourche, C = F.course;
        if (o.fourche != null) { this.fz = o.fourche * C; this.fv = 0; }
        else { const bruit = (Math.sin(this.dist * 7.3) * Math.sin(this.dist * 3.1 + 1) + .6 * Math.sin(this.dist * 13.7 + 2)) * (o.cahots || 0);
          const cible = C * Math.max(0, Math.min(1, .18 + .15 * s.danse + .9 * (o.choc || 0) + .35 * bruit)), K = 191, Cd = 15.2, n = Math.max(1, Math.ceil(dt / .01)), h = dt / n;
          for (let i = 0; i < n; i++) { this.fv += (K * (cible - this.fz) - Cd * this.fv) * h; this.fz = Math.max(0, Math.min(C, this.fz + this.fv * h)); } }
        F.os.position.copy(F.repos).addScaledVector(F.axe, this.fz);
        const a = this.fz * .96 / .99; this.velo.rotation.x = a; this.velo.position.y = -.41 * a;   // l'avant s'abaisse d'autant (autour de la roue arrière)
      }
      // le vélo balance sous le danseur (du côté opposé à la jambe qui pousse) ; le tout penche dans les virages et à l'arrêt
      this.velo.rotation.z = -(.15 + .1 * s.sprint) * this.balance * s.danse * Math.sin(this.angle) - elan(.002, .012, .004) * onde(0);   // (lot 2d) au sprint, le vélo balance plus fort   // (lot 2c) dans un virage, le coureur penche un peu moins que le vélo (le buste, plus bas)
      this.pivot.rotation.z = -(s.incline + .15 * s.pied);
      this.pivot.updateWorldMatrix(true, false); this.velo.updateMatrixWorld(true);

      const os = this.os, vo = this.vo, G = this.groupe, { cote, devant, haut } = this._axes();
      // où sont les hanches : assis, en danseuse, debout au-dessus du cadre
      const selle = pos(vo.selle), versAvant = (S, m) => { const g = G.worldToLocal(pos(vo.cocotte_l)); return Math.max(.0, Math.min(m, .62 * (g.z - S.z) - .06 - 1.1 * Math.max(0, g.y - S.y - .12))); };
      const ouSont = {
        assis: () => pos(vo.selle).addScaledVector(V(0, 1, 0).transformDirection(this.pivot.matrixWorld), ASSISE.haut).addScaledVector(devant, ASSISE.avant),
        // debout sur les pédales : devant la selle (moins loin si le guidon revient vers lui), presque tendu quand une pédale est en bas ; le vélo balance dessous, lui reste au milieu, porté vers la jambe qui pousse
        danse: () => { const S = G.worldToLocal(pos(vo.selle)); return G.localToWorld(V().set(.32 * S.x, S.y + .078 + .014 * Math.cos(2 * this.angle), S.z + versAvant(S, .27))); },
        pied: () => G.localToWorld(V().set(.04, this.hHanche - .06, G.worldToLocal(pos(vo.selle)).z + .3)),
      };
      const H = { assis: ouSont.assis(), danse: ouSont.danse(), pied: ouSont.pied() };
      const wA = Math.max(0, 1 - s.danse - s.pied), poidsH = { assis: wA, danse: s.danse, pied: s.pied };
      const hanches = V(); for (const k in H) hanches.add(H[k].clone().multiplyScalar(poidsH[k]));
      if (assis > .001) hanches.addScaledVector(cote, .006 * derive * assis - elan(.003, .015, .006) * onde(.1)).addScaledVector(haut, elan(.0005, .005, .002) * Math.cos(2 * this.angle + .6) + .024 * recale).addScaledVector(devant, -.018 * recale);
      const placer = h => { const C = this.coureur; for (const L of this.reposC) if (L[0].__t) reposer(L[0]);   // au repos, le milieu des hanches amené en h
        C.position.copy(this.pivot.worldToLocal(_a.copy(h))).sub(this.milieu); C.updateMatrix(); C.matrixWorld.multiplyMatrices(this.pivot.matrixWorld, C.matrix); quat(C, C.__w); this.racine.__p = this.racine.__r = true; perimer(this.racine); };
      const pencher = a => { const x = V(1, 0, 0).transformDirection(this.pivot.matrixWorld); tournerMonde(os.pelvis, x, a * .55); tournerMonde(os.spine_01, x, a * .17); tournerMonde(os.spine_02, x, a * .15); tournerMonde(os.spine_03, x, a * .13); };   // autour de l'axe du vélo, même penché dans un virage
      // où vont les coudes : vers le dehors et vers le bas, un peu plus écartés en danseuse ; sur les repose-coudes s'il y en a
      const versLeCoude = (c, B, dan) => { const sg = c === "l" ? 1 : -1; return cote.clone().multiplyScalar(sg * (.32 + .25 * dan)).addScaledVector(haut, -.6).addScaledVector(devant, -.45); };
      const barre = (c, m) => { const b = vo[(m === "cocottes" ? "cocotte_" : m === "haut" ? "cintre_" : "bas_") + c], P0 = b.userData.prise || { axe: [1, 0, 0], r: .018, dos: [0, 1, 0] }, q = quat(b, Q()), sg = c === "l" ? 1 : -1, axe = V().fromArray(P0.axe);
        if (axe.z - sg * axe.x < 0) axe.negate(); return { os: b, p: pos(b), axe: axe.applyQuaternion(q), dos: V().fromArray(P0.dos).applyQuaternion(q), r: P0.r, plie: P0.plie, coude: P0.coude && this.velo.localToWorld(V().fromArray(P0.coude)) }; };
      /* le buste et les mains : pour chaque façon d'être (assis, danseuse, debout) et chaque prise, l'angle qui amène les épaules à 92 % de la longueur des bras des poignets (cherché une fois par dichotomie),
         puis la prise de chaque main d'après l'avant-bras ainsi trouvé (deux tours suffisent) */
      const penche = (etat, m) => {
        const k = etat + ":" + m; if (this.penches[k] != null) return this.penches[k];
        const rv = this.velo.rotation.z, rp = this.pivot.rotation.z, droit = (a, b) => { this.velo.rotation.z = a; this.pivot.rotation.z = b; this.pivot.updateWorldMatrix(false, false); this.velo.updateMatrixWorld(true); }; droit(0, 0);   // cherché vélo bien droit : la même prise à gauche et à droite
        const ici = ouSont[etat](), selleY = pos(vo.selle).y;
        const B = { l: barre("l", m), r: barre("r", m) }, G = {}, dan = etat === "danse" ? 1 : 0; let a = 0;
        for (const c of ["l", "r"]) G[c] = saisir(this.mainsH[c], B[c], devant.clone().multiplyScalar(.75).addScaledVector(haut, -.6));
        for (let tour_ = 0; tour_ < 2; tour_++) {
          const mains = G.l.p.clone().add(G.r.p).multiplyScalar(.5), part = B.l.plie && etat === "assis" ? B.l.plie : { assis: .92, danse: .78 + .10 * ent((B.l.p.y - selleY - .1) / .2), pied: .86 }[etat];   // en danseuse les coudes plient davantage, le buste reste plus haut
          let bas = -.2, hautA = 1.6;
          for (let i = 0; i < 14; i++) { a = (bas + hautA) / 2; placer(ici); pencher(a);
            const ep = pos(os.upperarm_l).add(pos(os.upperarm_r)).multiplyScalar(.5);
            if (ep.distanceTo(mains) > this.longBras * part) bas = a; else hautA = a; }
          for (const c of ["l", "r"]) { const E = pos(os["upperarm_" + c]), W = G[c].p, L1 = pos(os["lowerarm_" + c]).distanceTo(E), L2 = this.longBras - L1, v = W.clone().sub(E), d = Math.min(v.length(), this.longBras * .999), u = v.normalize(), x = (L1 * L1 - L2 * L2 + d * d) / (2 * d);
            const pl = B[c].coude ? B[c].coude.clone().sub(E) : versLeCoude(c, B[c], dan), co = E.clone().addScaledVector(u, x).addScaledVector(auPlan(pl, u).normalize(), Math.sqrt(Math.max(0, L1 * L1 - x * x)));
            G[c] = saisir(this.mainsH[c], B[c], W.clone().sub(co).normalize()); }
        }
        for (const c of ["l", "r"]) { const g = G[c], b = B[c].os; g.n = k; g.os = b; g.p.applyMatrix4(_M4.copy(b.matrixWorld).invert()); g.q.premultiply(quat(b, Q()).invert()); g.coude = B[c].coude ? 1 : 0; }   // gardée dans le repère du guidon
        droit(rv, rp); this.prises[k] = G; return (this.penches[k] = a);
      };
      let lean = 0;
      for (const e in poidsH) if (poidsH[e] > .001) for (const m of MAINS) if (s[m] > .001) lean += poidsH[e] * s[m] * penche(e, m);
      lean /= (s.cocottes + s.haut + s.bas);
      // la prise de chaque main en ce moment : une seule, ou le passage de l'une à l'autre
      const tenues = c => { const L = []; for (const e in poidsH) if (poidsH[e] > .001) for (const m of MAINS) if (s[m] > .001) L.push([this.prises[e + ":" + m][c], poidsH[e] * s[m]]); const n = L.reduce((t, x) => t + x[1], 0); for (const x of L) x[1] /= n; return L; };
      if(o.routeBulle && !GV)lean+=this.appuiRoute*(1-s.pied)*(1-s.danse);
      const recup = fat * (1 - ent((s.effort - .2) / .35)) * (1 - s.danse) * (1 - s.pied) * (1 - s.bas);
      lean += (.1 * fat + .12 * s.sprint) * (1 - s.pied) + .10 * force - .20 * recup;   // (lot 2d) fatigué, il se tasse ; au sprint, il plonge sur le guidon ; (26/12) à fond il se couche, et juste après il se redresse pour souffler
      if (GV && GV.redresse) lean *= 1 - GV.redresse * ent(this.geste.t / .8) * ent((GV.duree - this.geste.t) / .8);
      placer(hanches);
      // le souffle (plus vite et plus fort avec l'effort, et quand il est fatigué), les épaules qui roulent avec le pédalage quand ça force
      this.phS = (this.phS + 2 * Math.PI * (.3 + .45 * s.effort + .3 * fat) * dt) % (2 * Math.PI);   // (lot 2d) la phase avance : le rythme peut changer sans à-coup
      const souffle = Math.sin(this.phS) * (.01 + .018 * s.effort + .022 * fat), poumons = (.5 + .5 * Math.sin(this.phS - .4)) * (.012 + .02 * s.effort + .085 * fat) * (1 - s.danse);   // (26/12) les épaules montent avec l'air : de dos, c'est ce qui se voit
      pencher(lean + souffle + elan(.001, .012, .006) * Math.sin(2 * this.angle - .4));
      const roule = (1 + fat) * (1 - s.libre) * (1 - s.pied), bassin = elan(.014, .06, .02) * onde(.1), dos = elan(.006, .042, .035) * onde(.35);   // (lot 2d) fatigué, il se dandine davantage
      if (assis > .001) { tournerMonde(os.pelvis, devant, bassin); tournerMonde(os.spine_01, haut, -elan(.01, .05, .02) * onde(.3)); }
      tournerMonde(os.spine_02, devant, dos + s.danse * Math.sin(this.angle) * ((.025 + .05 * s.effort) * roule + .05));
      // (lot 2c) dans un virage, le buste se redresse un peu (le vélo penche davantage que le coureur)
      if (Math.abs(s.incline) > 1e-4) { tournerMonde(os.spine_01, devant, .1 * s.incline); tournerMonde(os.spine_02, devant, .08 * s.incline); tournerMonde(os.spine_03, devant, .07 * s.incline); }
      // (lot 2c) l'effort monte dans les épaules (haussées, avancées) ; en danseuse elles roulent à l'opposé du vélo
      const ef = s.effort * (1 - s.libre) * (1 - s.pied), hausse = (.07 * ef * ef + .04 * s.danse) * (1 - .6 * fat), avance = .05 * ef + .06 * s.danse;
      const leve = hausse + poumons + .17 * souleve, epaules = elan(0, .04, .03) * onde(.5);
      if (os.clavicle_l && os.clavicle_r) { tournerMonde(os.clavicle_l, devant, epaules + leve); tournerMonde(os.clavicle_r, devant, epaules - leve); tournerMonde(os.clavicle_l, haut, -avance); tournerMonde(os.clavicle_r, haut, avance); }
      if (s.danse > .01) tournerMonde(os.spine_03, haut, .06 * s.danse * Math.sin(this.angle));
      const poignet = c => { const W = V(); for (const [G, w] of tenues(c)) W.addScaledVector(_a.copy(G.p).applyMatrix4(G.os.matrixWorld), w); return W; };
      if (GV && GV.corps) GV.corps(this, this.geste.t, ent(this.geste.t / .6) * ent((GV.duree - this.geste.t) / .6), { cote, devant, haut });
      // jamais plus relevé (ou plus tourné) que le bras qui tient ne le permet : sinon la main ne toucherait plus la barre
      const enAir = GV && GV.enAir ? GV.enAir(this) : "";
      for (const c of ["l", "r"]) if (!enAir.includes(c)) { const W = poignet(c); for (let i = 0; i < 4; i++) { const trop = pos(os["upperarm_" + c]).distanceTo(W) - this.longBras * .985; if (trop < .001) break; const a = Math.min(.25, trop * 2.2); pencher(a); lean += a; } }
      // la tête : relevée vers la route, l'horizon gardé dans les virages ; de temps en temps un coup d'œil derrière l'épaule gauche
      tournerMonde(os.neck_01, cote, -lean * .38); tournerMonde(os.head, cote, -lean * .42 + .04 + .06 * s.effort + .025 * ef * s.danse * Math.sin(2 * this.angle) + elan(.008, .05, .03) * Math.sin(2 * this.angle - .5) + .2 * fat - .06 * s.sprint);   // (lot 2d) fatigué, la tête tombe   // (lot 2c) la tête marque chaque coup de pédale quand ça force
      if (assis > .001) tournerMonde(os.neck_01, devant, -(bassin + dos) * Math.max(.1, .65 - .35 * s.effort - .3 * fat) + .14 * nuque);   // (26/12) frais, elle reste droite ; à bout, elle suit et ballotte
      tournerMonde(os.head, devant, s.incline * .35 - .05 * s.danse * Math.sin(this.angle) + elan(0, .05, .07) * onde(.95) + .025 * derive * assis + .2 * nuque);
      if(o.routeBulle && !GV && this.regardT<0){
        tournerMonde(os.neck_01,haut,this.vueCourbe*.38);
        tournerMonde(os.head,haut,this.vueCourbe*.62);
      }
      if (!arret && (!o.routeBulle || (Math.abs(this.vueCourbe)<.055 && s.frein<.15)) && this.t > this.prochainRegard && this.regardT < 0) this.regardT = 0;
      if (this.regardT >= 0) { this.regardT += dt; const r = ent(this.regardT / .45) * ent((1.7 - this.regardT) / .45) * this.regardSg;
        tournerMonde(os.spine_03, haut, .25 * r); tournerMonde(os.neck_01, haut, .45 * r); tournerMonde(os.head, haut, .35 * r);
        if (this.regardT > 1.7) { this.regardT = -1; this.regardSg = 1; this.prochainRegard = this.t + 9 + hasard() * 16; } }
      // (lot 2d) arrêté depuis un moment : il regarde autour de lui, lentement
      if (arret && this.arretT > 2.5) { const r = ent((this.arretT - 2.5) / .8), y = Math.sin((this.arretT - 2.5) * .55) * .5 * r;
        tournerMonde(os.neck_01, haut, y * .5); tournerMonde(os.head, haut, y * .5); }
      // les jambes : la plante du pied sur la pédale (la cheville derrière et au-dessus) ; à l'arrêt le pied gauche à terre
      const ouvre = sg => .9 * s.libre * Math.max(0, Math.min(1, (s.incline * sg - .1) / .2));   // … et le genou du dedans qui s'ouvre
      const solPied = s.pied > .01 ? ent((s.pied - .15) / .7) : 0;
      for (const c of ["l", "r"]) {
        // la semelle posée à plat sur la pédale : la plante juste au-dessus de l'axe, la cheville derrière
        const P = this.semelle, th = this.angle + (c === "r" ? Math.PI : 0), i = this.inclPied(th), long = devant.clone().multiplyScalar(Math.cos(i)).addScaledVector(haut, -Math.sin(i)), dessus = haut.clone().multiplyScalar(Math.cos(i)).addScaledVector(devant, Math.sin(i));
        const bout = pos(vo["appui_" + c]).addScaledVector(dessus, P.hb + PEDALE), chev = bout.clone().addScaledVector(long, -P.l).addScaledVector(dessus, P.hf - P.hb);
        if (c === "l" && solPied > 0) {   // le pied gauche posé au sol, à plat, à côté du vélo
          const zSel = G.worldToLocal(selle.clone()).z, terre = G.localToWorld(V().set(.27, P.hf, zSel + .42));
          chev.lerp(terre.clone().addScaledVector(haut, .07 * Math.sin(Math.PI * solPied)), solPied);
          bout.lerp(terre.clone().addScaledVector(devant, P.l).addScaledVector(haut, P.hb - P.hf), solPied);
        }
        const pole = devant.clone().add(cote.clone().multiplyScalar(c === "l" ? .12 + .3 * solPied + ouvre(1) : -.12 - ouvre(-1))).add(haut.clone().multiplyScalar(.15 * s.danse));
        deuxOs(os["thigh_" + c], os["calf_" + c], os["foot_" + c], chev, pole);
        aligner(os["foot_" + c], os["ball_" + c], bout);
      }
      // les bras : la main bien posée sur sa barre (sa place et sa rotation suivent le guidon), les coudes souples ; d'une prise à l'autre, elle se soulève un peu
      for (const c of ["l", "r"]) {
        const L = tenues(c), W = V(), q = Q(), h = os["hand_" + c]; let t = 0, coude = 0, vers = null;
        for (const [G, w] of L) { t += w; W.addScaledVector(_a.copy(G.p).applyMatrix4(G.os.matrixWorld), w); quat(G.os, _r).multiply(G.q); if (t === w) q.copy(_r); else q.slerp(_r, w / t); if (G.coude) { coude += w; vers = G; } }
        const pole = versLeCoude(c, null, Math.max(s.danse, .8 * force)); if (coude > .01) { const E = pos(os["upperarm_" + c]); pole.normalize().lerp(this.velo.localToWorld(V().fromArray(vers.os.userData.prise.coude)).sub(E).normalize(), coude); }
        const fort = Math.max(...L.map(x => x[1])); if (fort < .98) W.addScaledVector(haut, .05 * Math.min(1, (1 - fort) * 2.2));
        deuxOs(os["upperarm_" + c], os["lowerarm_" + c], h, W, pole);
        h.__w.copy(q); ecrire(h); this._fermer(c, L, s.frein * (1 - s.haut) * (1 - s.pied));
      }
      if (GV) { const g = this.geste; g.t += dt * (g.vite ? 3 : 1);
        const w = ent(g.t / .6) * ent((GV.duree - g.t) / .6), ax = { cote, devant, haut };
        GV.faire(this, g.t, w, ax);
        if (g.t >= GV.duree) { this.geste = null; this._rangerBidon(); } }
      // la place de chaque os, puis celle des formes attachées au squelette (la même pour toutes) ; le vélo a déjà la sienne
      for (let i = 0; i < this.reposC.length; i++) frais(this.reposC[i][0]);
      let modele = null; const C = this.coureur.matrixWorld, attacher = L => { for (const n of L) { if (!n.isSkinnedMesh) { if (n.isBone || n === this.coureur) continue; n.matrixWorld.copy(C); if (n.children.length) attacher(n.children); continue; }
        if (!n.visible) continue; n.matrixWorld.copy(C); if (modele) n.bindMatrixInverse.copy(modele.bindMatrixInverse); else { n.bindMatrixInverse.copy(C).invert(); modele = n; } if (n.children.length) attacher(n.children); } };
      attacher(this.coureur.children);
      if (this.groupe.parent) this.groupe.parent.aJour = true;   // image.js : rien à refaire avant de dessiner
    }
  }

  const monter = velo => new Equipage(velo);   // velo : ce que rend VeloPop.fabriquer
  async function equipage({ velo }) { return monter(velo); }
  return { equipage, monter, MATERIAU };
})();
