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
  /* (8/12, lot 2b) les mains serrent le guidon : chaque doigt se replie en trois phalanges autour de la barre (vers la paume, d'après
     le haut du vélo), le pouce passe dessous. Appelé après que la main vise sa prise : la pose de repos est remise à chaque image.
     Les doigts repliés, eux, restent en place (vus de la main, ils ne changent pas) : refaits seulement quand ils vont vers les freins ou en reviennent. */
  const SERRE = [[1, 1.0], [2, 1.1], [3, .55]], DOIGTS = ["index", "middle", "ring", "pinky"], _qd = new THREE.Quaternion();
  function deplier(os, c) { for (const d of [...DOIGTS, "thumb"]) for (let k = 1; k < 4; k++) { const o = os[d + "_0" + k + "_" + c]; if (o) reposer(o); } os["hand_" + c].__serre = null; }
  function serrer(os, vo, c, s, haut, frein = 0) {
    if (!os["index_01_" + c]) return;
    const main = os["hand_" + c], sgc = c === "l" ? -1 : 1;
    const ax = pos(os["middle_01_" + c]).sub(pos(main)).normalize(), L = () => pos(os["index_01_" + c]).sub(pos(os["pinky_01_" + c])).normalize();
    // 1. la main tourne sur elle-même pour que son dos regarde où le guidon le veut (dessus pour une barre, dehors sur les cocottes) :
    //    chaque prise du vélo porte ce « dos » (userData.dos, repère du vélo, il tourne avec le guidon) ; sans lui, la main ne tourne pas
    const D = new THREE.Vector3(); let n = 0;
    for (const m of MAINS) { const b = vo[(m === "cocottes" ? "cocotte" : m === "haut" ? "cintre" : "bas") + "_" + c], w = s[m];
      if (w > .001 && b && b.userData.dos) { D.addScaledVector(new THREE.Vector3(...b.userData.dos).applyQuaternion(quat(b, _qd)), w); n += w; } }
    if (n > 0) { D.addScaledVector(ax, -D.dot(ax)); if (D.lengthSq() > 1e-6) { D.normalize();
      const B = ax.clone().cross(L()).multiplyScalar(sgc).normalize(), ang = Math.atan2(B.clone().cross(D).dot(ax), B.dot(D)); tournerMonde(main, ax, ang); } }
    // 2. les doigts se replient vers la paume (à l'opposé du dos), en trois phalanges ; le pouce passe dessous
    if (main.__serre != null && Math.abs(main.__serre - frein) < .004) return;
    deplier(os, c); main.__serre = frein;
    const Lm = L(), B = ax.clone().cross(Lm).multiplyScalar(sgc).normalize(), sg = Math.sign(Lm.clone().cross(ax).dot(B)) || 1;
    for (const d of DOIGTS) for (const [k, a] of SERRE) { const o = os[d + "_0" + k + "_" + c];
      // (lot 2c) avant un virage serré : l'index et le majeur s'allongent vers le levier de frein (moins repliés, sauf la dernière phalange)
      const f = d === "index" ? frein : d === "middle" ? frein * .8 : 0, ak = a * (1 - f * (k === 1 ? .75 : k === 2 ? .55 : .2));
      if (o) { tournerMonde(o, Lm, -sg * ak); o.__t = false; } }
    const t1 = os["thumb_01_" + c];
    if (t1 && os["thumb_03_" + c]) { const t = pos(os["thumb_03_" + c]).sub(pos(t1)); tournerMonde(t1, ax, (ax.clone().cross(t).dot(B) > 0 ? -1 : 1) * .6); t1.__t = false; }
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
  const PRIO = { boire: 1, etirer: 1, salut: 2, fete: 3, feteRecord: 3 };

  /* (lot 2c) les gestes sur le vélo, de temps en temps et seulement quand la route s'y prête : boire au bidon (sur le plat, à allure
     régulière, en ligne droite) et s'étirer (après une côte). Ils s'appliquent après la pose (jambes, bras) et la retouchent. */
  const GESTES = {
    boire: { duree: 4.4, faire(e, t, w, A) {   // la main droite va chercher le bidon dans son porte-bidon, boit, le remet
      const b = e._bidonVelo; if (!b) return;
      const tenu = t > .72 && t < 3.58, leve = ent((t - .75) / .8) * (1 - ent((t - 2.8) / .8)), wb = ent(t / .7) * (1 - ent((t - 3.6) / .8));
      const M = frais(b.mesh.parent), centre = b.centre.clone().applyMatrix4(M), axe = b.axe.clone().transformDirection(M);
      const prise = centre.clone().addScaledVector(axe, .02).addScaledVector(A.haut, .055).addScaledVector(A.cote, -.035);
      const bouche = pos(e.os.head).addScaledVector(A.devant, .1).addScaledVector(A.haut, -.045);
      const cible = prise.lerp(bouche.clone().addScaledVector(A.devant, .07).addScaledVector(A.haut, -.02), leve);   // le poignet devant la bouche, le bidon cul en l'air
      e._bras("r", cible, wb, A.cote.clone().multiplyScalar(-1).addScaledVector(A.haut, -.5).addScaledVector(A.devant, -.3));
      const tete = ent((t - 1.6) / .5) * (1 - ent((t - 2.8) / .5));
      tournerMonde(e.os.neck_01, A.cote, -.22 * tete); tournerMonde(e.os.head, A.cote, -.28 * tete);
      // le bidon suit la paume (sa matrice posée à la main, remise à zéro quand il retourne dans son porte-bidon)
      const m = b.mesh;
      if (tenu) { const paume = pos(e.os.hand_r).lerp(pos(e.os.middle_01_r), .7), D = axe.clone().lerp(bouche.clone().sub(paume).normalize(), leve).normalize();
        paume.lerp(bouche.clone().addScaledVector(D, -.085), .55 * leve);   // à la bouche, le bidon glisse dans la main : le bouchon aux lèvres
        const inv = new THREE.Matrix4().copy(frais(m.parent)).invert(), pl = paume.applyMatrix4(inv), Dl = D.transformDirection(inv);
        const q = new THREE.Quaternion().setFromUnitVectors(b.axe, Dl);
        m.matrixAutoUpdate = false; m.matrix.makeTranslation(-b.centre.x, -b.centre.y, -b.centre.z).premultiply(new THREE.Matrix4().makeRotationFromQuaternion(q)).premultiply(new THREE.Matrix4().makeTranslation(pl.x, pl.y, pl.z));
        m.updateMatrixWorld(true); }
      else e._rangerBidon();
    } },
    // (lot 2d) un petit signe de la main au fantôme qu'on double (la main de son côté lâche le guidon, la tête se tourne vers lui)
    salut: { duree: 2.2, lache: true, faire(e, t, w, A) {
      const c = e.salutCote || "r", sg = c === "l" ? 1 : -1, leve = ent((t - .1) / .45) * (1 - ent((t - 1.55) / .45));
      const cible = pos(e.os["upperarm_" + c]).addScaledVector(A.cote, sg * .3).addScaledVector(A.devant, .2).addScaledVector(A.haut, .1);
      e._bras(c, cible, leve, A.cote.clone().multiplyScalar(sg).addScaledVector(A.haut, -.6));
      tournerMonde(e.os["hand_" + c], A.devant, sg * .45 * Math.sin(Math.max(0, t - .45) * 11) * leve);
      tournerMonde(e.os.neck_01, A.haut, sg * .32 * leve); tournerMonde(e.os.head, A.haut, sg * .28 * leve);
    } },
    // (lot 2d) au passage de la ligne : le bras gauche levé, poing serré ; sur un record, les deux bras au ciel, redressé, qui secouent de joie
    fete: { duree: 2.8, redresse: .35, faire(e, t, w, A) {
      const leve = ent((t - .15) / .5) * (1 - ent((t - 2.2) / .5));
      e._bras("l", pos(e.os.head).addScaledVector(A.haut, .4).addScaledVector(A.cote, .2).addScaledVector(A.devant, .12 + .03 * Math.sin(t * 8)), leve, A.cote.clone().addScaledVector(A.devant, -.4));
      tournerMonde(e.os.head, A.cote, -.1 * leve);
    } },
    feteRecord: { duree: 3.4, redresse: .75, lache: "deux", faire(e, t, w, A) {
      const leve = ent((t - .2) / .55) * (1 - ent((t - 2.8) / .5)), sec = .035 * Math.sin(t * 9) * leve;
      for (const c of ["l", "r"]) { const sg = c === "l" ? 1 : -1;
        e._bras(c, pos(e.os.head).addScaledVector(A.haut, .42 + sec * sg).addScaledVector(A.cote, sg * .26).addScaledVector(A.devant, .06), leve, A.cote.clone().multiplyScalar(sg).addScaledVector(A.devant, -.4)); }
      tournerMonde(e.os.neck_01, A.cote, -.12 * leve); tournerMonde(e.os.head, A.cote, -.16 * leve);
    } },
    etirer: { duree: 4.6, mains: "haut", redresse: .12, faire(e, t, w, A) {   // redressé, le dos qui s'étire, le bras gauche au ciel, la nuque qui roule
      tournerMonde(e.os.spine_02, A.cote, -.1 * w);
      const bras = ent((t - 1.2) / .6) * (1 - ent((t - 3.1) / .6));
      e._bras("l", pos(e.os.head).addScaledVector(A.haut, .45).addScaledVector(A.cote, .12).addScaledVector(A.devant, .04), bras, A.cote.clone().addScaledVector(A.devant, -.3));
      tournerMonde(e.os.head, A.devant, .2 * Math.sin(Math.max(0, t - .8) * 2.2) * w);
    } },
  };

  /* les 53 os (squelette.js) et « corps », qui les tient : la figurine s'y attache */
  function squelette() {
    const Q_ = SQUELETTE, os = Q_.os.map(([nom, , p, q, t]) => { const b = new THREE.Bone(); b.name = nom; b.position.fromArray(p); b.quaternion.fromArray(q); b.scale.fromArray(t); return b; });
    Q_.os.forEach(([, enfants], i) => enfants.forEach(k => os[i].add(os[k])));
    const corps = new THREE.Object3D(), racine = new THREE.Group(); corps.name = "corps"; racine.add(corps, os[0]); racine.updateMatrixWorld(true);
    corps.skeleton = new THREE.Skeleton(os, os.map((_, i) => new THREE.Matrix4().fromArray(Q_.repos, i * 16))); corps.bindMatrix = new THREE.Matrix4(); return racine;
  }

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
      this.cad = 88; this.fatigue = 0; this.departT = 0; this.arretT = 0; this.phS = 0; this.regardSg = 1; this.niveau = 0; this.salutCote = "r";
      // (lot 2c) la prise du guidon décidée seule (avec un temps de réflexion), les gestes de temps en temps, la fourche, le flou des roues
      this.prise = "cocottes"; this.priseT = 0; this.gestesAuto = true; this.prochainGeste = 60 + hasard() * 90; this.cote = 0; this.plat = 0; this.dist = 0;
      this.fz = 0; this.fv = 0;
      this.prochainRegard = 6 + hasard() * 12; this.regardT = -1;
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
        if (n.userData.bidon) { const b = n.userData.bidon, v3 = o => new THREE.Vector3(o.x, o.y, o.z); this._bidonVelo = { mesh: n, centre: v3(b.centre), axe: v3(b.axe).normalize() }; } });
      if (this.infoChaine) { const I = this.infoChaine; this.vit = { r: Math.floor(I.def / I.nP), p: I.def % I.nP }; }
      const fb = this.vo.fourche_bas;
      if (fb && fb.userData.course) { const a = fb.userData.axe; this.fourche = { os: fb, axe: new THREE.Vector3(a.x, a.y, a.z).normalize(), course: fb.userData.course, repos: fb.position.clone() }; }
      const qv = this.velo.getWorldQuaternion(Q()).invert();
      const T = this.velo.userData.rayons || { av: .336, ar: .336 }; this.tours = [["roue_av", 1 / T.av], ["roue_av2", 1 / T.av], ["roue_ar", 1 / T.ar]].filter(([n]) => this.vo[n]);
      this.bras = ["l", "r"].filter(k => this.vo["bras_" + k]).map(k => ({ bras: this.vo["bras_" + k], train: this.vo["train_" + k], x: this.vo["bras_" + k].position.x + this.vo["bras_" + k].userData.bras, l: this.vo["bras_" + k].userData.bras }));   // deux roues avant
      for (const n of ["roue_av", "roue_av2", "roue_ar", "pedalier", "pedale_l", "pedale_r"]) {
        const b = this.vo[n]; if (!b) continue;
        const qp = qv.clone().multiply(b.parent.getWorldQuaternion(Q()));
        this.tourne[n] = { repos: b.quaternion.clone(), axe: new THREE.Vector3(1, 0, 0).applyQuaternion(qp.invert()) };
      }
      if (this.vo.moulin) this.tourne.moulin = { repos: this.vo.moulin.quaternion.clone(), axe: new THREE.Vector3(0, 0, 1) };
      // les mesures du coureur, au repos
      this.coureur.updateMatrixWorld(true); for (const [n] of this.reposC) n.__p = n.__r = false;
      const o = this.os;
      this.longBras = pos(o.upperarm_l).distanceTo(pos(o.lowerarm_l)) + pos(o.lowerarm_l).distanceTo(pos(o.hand_l));
      this.pied = pos(o.foot_l).distanceTo(pos(o.ball_l));
      this.hHanche = this.coureur.worldToLocal(pos(o.thigh_l)).y; this.milieu = pos(o.thigh_l).add(pos(o.thigh_r)).multiplyScalar(.5);
      this.racine = this.reposC[0][0]; this.coureur.__w = Q(); for (const [n] of this.reposC) n.__p = n.__r = true;
      // les pièces du vélo qui ne bougent pas sur leur os : leur matrice locale est faite une fois
      this.velo.traverse(n => { if (n.isMesh && n !== this.chape && n !== this.chapeAv && !n.userData.bidon) { n.updateMatrix(); n.matrixAutoUpdate = false; } });
    }
    _tourner(n, angle) { const t = this.tourne[n]; if (t) tourner(this.vo[n], _q.setFromAxisAngle(t.axe, angle).multiply(t.repos)); }
    _axes() { const G = this.groupe.matrixWorld;
      return { cote: V().set(1, 0, 0).transformDirection(G), devant: V().set(0, 0, 1).transformDirection(G), haut: V().set(0, 1, 0).transformDirection(G) }; }
    // un bras vers une cible, mélangé avec la pose qu'il a déjà (w = 0 : rien ne change)
    _bras(c, cible, w, pole) {
      if (w <= 0) return;
      const os = this.os, ici = pos(os["hand_" + c]);
      deuxOs(os["upperarm_" + c], os["lowerarm_" + c], os["hand_" + c], ici.lerp(cible, w), pole);
    }
    jouer(nom) { if (GESTES[nom]) { this._rangerBidon(); this.geste = { nom, t: 0 }; } }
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
        if (!this.geste && this.t > this.prochainGeste) { if (calme && this._gestePossible("boire", o, vitesse, pente)) { this.jouer("boire"); this.prochainGeste = this.t + 60 + hasard() * 90; } else this.prochainGeste = this.t + 5; }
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
      if (window.FLOTTE_U) { window.FLOTTE_U.uVent.value = o.vent != null ? o.vent : Math.max(0, Math.min(1, (vitesse - 2) / 12)); window.FLOTTE_U.uTF.value = (window.FLOTTE_U.uTF.value + dt) % 600; }
      // le pédalier : il tourne, ou il se range (à plat en roue libre, pédale droite en haut devant à l'arrêt)
      const a0 = this.angle;
      if (libre || arret) { this.cad = lisser(this.cad, 45, dt, .6);
        const per = arret ? 2 * Math.PI : Math.PI, cible = arret ? A_ARRET : A_PLAT;
        let d = (((cible - this.angle) % per) + per) % per; if (d > per / 2) d -= per;
        this.angle += d * (1 - Math.exp(-dt / .25));
      } else { this.cad = lisser(this.cad, o.cadence == null ? (danse ? 68 : 88) : o.cadence, dt, .45); this.angle += this.cad / 60 * 2 * Math.PI * dt; }   // (lot 2d) la cadence du vélo arrive par à-coups (une fois par seconde) : les jambes changent de rythme en douceur
      this.roule = (this.roule || 0) + vitesse * dt;   // en mètres : chaque roue tourne selon sa taille
      for (const [n, k] of this.tours) this._tourner(n, this.roule * k); this._tourner("pedalier", this.angle);
      if (this.vo.moulin) { this.tourVent = (this.tourVent || 0) + Math.min(9, vitesse * .9) * dt; this._tourner("moulin", -this.tourVent); }   // le moulin à vent : jamais plus d'un tour et demi par seconde
      /* (lot 2c) la cheville travaille : talon bas pendant la poussée (vers 100° après le point haut), pointe basse en remontant (vers 280°),
         un peu plus pointe basse en danseuse, à peu près à plat en roue libre ; la pédale suit la semelle */
      const pointe = th => (.30 - .2 * Math.cos(th - Math.PI - 1.75)) * (1 - s.libre) + .12 * s.libre + .1 * s.danse;
      this.inclPied = th => .2 + pointe(th);
      this._tourner("pedale_l", -this.angle + this.inclPied(this.angle) - .44); this._tourner("pedale_r", -this.angle + this.inclPied(this.angle + Math.PI) - .44);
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
      this.velo.rotation.z = -(.15 + .1 * s.sprint) * s.danse * Math.sin(this.angle);   // (lot 2d) au sprint, le vélo balance plus fort   // (lot 2c) dans un virage, le coureur penche un peu moins que le vélo (le buste, plus bas)
      this.pivot.rotation.z = -(s.incline + .15 * s.pied);
      // deux roues avant : elles penchent avec le vélo, mais chacune monte ou descend pour rester posée par terre
      for (const b of this.bras) { const d = -b.x * Math.tan(this.velo.rotation.z + this.pivot.rotation.z), a = Math.asin(Math.max(-.6, Math.min(.6, d / b.l))); b.bras.rotation.z = a; b.train.rotation.z = -a; }
      this.pivot.updateWorldMatrix(true, false); this.velo.updateMatrixWorld(true);

      const os = this.os, vo = this.vo, G = this.groupe, { cote, devant, haut } = this._axes();
      // où sont les hanches : assis, en danseuse, debout au-dessus du cadre
      const selle = pos(vo.selle);
      const H = {
        assis: selle.clone().add(haut.clone().multiplyScalar(.09)).add(devant.clone().multiplyScalar(.04)),
        danse: selle.clone().add(haut.clone().multiplyScalar(.075)).add(devant.clone().multiplyScalar(.27)),   // debout sur les pédales : les hanches à peine plus haut que la selle, devant le pédalier
        pied: G.localToWorld(V().set(.04, this.hHanche - .06, G.worldToLocal(selle.clone()).z + .3)),
      };
      const wA = Math.max(0, 1 - s.danse - s.pied), poidsH = { assis: wA, danse: s.danse, pied: s.pied };
      const hanches = V(); for (const k in H) hanches.add(H[k].clone().multiplyScalar(poidsH[k]));
      // où vont les poignets : derrière les cocottes, sur le haut du cintre, en bas du cintre
      const P = {
        cocottes: c => pos(vo["cocotte_" + c]).add(devant.clone().multiplyScalar(-.055)).add(haut.clone().multiplyScalar(.015)),
        haut: c => pos(vo["cintre_" + c]).add(devant.clone().multiplyScalar(-.035)).add(haut.clone().multiplyScalar(.025)),
        bas: c => pos(vo["bas_" + c]).add(devant.clone().multiplyScalar(-.05)).add(haut.clone().multiplyScalar(.01)),
      };
      const poignet = c => { const p = V(); for (const m of MAINS) p.add(P[m](c).multiplyScalar(s[m])); return p.multiplyScalar(1 / (s.cocottes + s.haut + s.bas)); };
      const placer = h => { const C = this.coureur; for (const L of this.reposC) if (L[0].__t) reposer(L[0]);   // au repos, le milieu des hanches amené en h
        C.position.copy(this.pivot.worldToLocal(_a.copy(h))).sub(this.milieu); C.updateMatrix(); C.matrixWorld.multiplyMatrices(this.pivot.matrixWorld, C.matrix); quat(C, C.__w); this.racine.__p = this.racine.__r = true; perimer(this.racine); };
      const pencher = a => { tournerMonde(os.pelvis, cote, a * .55); tournerMonde(os.spine_01, cote, a * .17); tournerMonde(os.spine_02, cote, a * .15); tournerMonde(os.spine_03, cote, a * .13); };
      // le buste : pour chaque façon d'être (assis, danseuse, debout) et chaque prise du cintre, l'angle qui amène les épaules à 92 %
      // de la longueur des bras des poignets (cherché une fois par dichotomie)
      const penche = (etat, m) => {
        const k = etat + ":" + m; if (this.penches[k] != null) return this.penches[k];
        const mains = P[m]("l").add(P[m]("r")).multiplyScalar(.5);
        let bas = -.2, hautA = 1.6;
        for (let i = 0; i < 14; i++) { const a = (bas + hautA) / 2; placer(H[etat]); pencher(a);
          const ep = pos(os.upperarm_l).add(pos(os.upperarm_r)).multiplyScalar(.5);
          if (ep.distanceTo(mains) > this.longBras * ({ assis: .92, danse: .78, pied: .86 })[etat]) bas = a; else hautA = a; }   // en danseuse les coudes plient davantage, le buste reste plus haut
        return (this.penches[k] = (bas + hautA) / 2);
      };
      let lean = 0;
      for (const e in poidsH) if (poidsH[e] > .001) for (const m of MAINS) if (s[m] > .001) lean += poidsH[e] * s[m] * penche(e, m);
      lean /= (s.cocottes + s.haut + s.bas);
      if(o.routeBulle && !GV)lean+=this.appuiRoute*(1-s.pied)*(1-s.danse);
      lean += (.1 * fat + .12 * s.sprint) * (1 - s.pied);   // (lot 2d) fatigué, il se tasse ; au sprint, il plonge sur le guidon
      if (GV && GV.redresse) lean *= 1 - GV.redresse * ent(this.geste.t / .8) * ent((GV.duree - this.geste.t) / .8);
      placer(hanches);
      // le souffle (plus vite et plus fort avec l'effort, et quand il est fatigué), les épaules qui roulent avec le pédalage quand ça force
      this.phS = (this.phS + 2 * Math.PI * (.3 + .45 * s.effort + .3 * fat) * dt) % (2 * Math.PI);   // (lot 2d) la phase avance : le rythme peut changer sans à-coup
      const souffle = Math.sin(this.phS) * (.01 + .018 * s.effort + .022 * fat);
      pencher(lean + souffle);
      const roule = (1 + fat) * (1 - s.libre) * (1 - s.pied);   // (lot 2d) fatigué, il se dandine davantage
      tournerMonde(os.pelvis, devant, Math.sin(this.angle) * .035 * (1 - s.danse) * roule);
      tournerMonde(os.spine_02, devant, Math.sin(this.angle) * (.025 + .05 * s.effort) * roule + .05 * s.danse * Math.sin(this.angle));
      // (lot 2c) dans un virage, le buste se redresse un peu (le vélo penche davantage que le coureur)
      if (Math.abs(s.incline) > 1e-4) { tournerMonde(os.spine_01, devant, .1 * s.incline); tournerMonde(os.spine_02, devant, .08 * s.incline); tournerMonde(os.spine_03, devant, .07 * s.incline); }
      // (lot 2c) l'effort monte dans les épaules (haussées, avancées) ; en danseuse elles roulent à l'opposé du vélo
      const ef = s.effort * (1 - s.libre) * (1 - s.pied), hausse = (.07 * ef * ef + .04 * s.danse) * (1 - .6 * fat), avance = .05 * ef + .06 * s.danse;
      if (os.clavicle_l && os.clavicle_r) { tournerMonde(os.clavicle_l, devant, hausse); tournerMonde(os.clavicle_r, devant, -hausse); tournerMonde(os.clavicle_l, haut, -avance); tournerMonde(os.clavicle_r, haut, avance); }
      if (s.danse > .01) tournerMonde(os.spine_03, haut, .06 * s.danse * Math.sin(this.angle));
      // la tête : relevée vers la route, l'horizon gardé dans les virages ; de temps en temps un coup d'œil derrière l'épaule gauche
      tournerMonde(os.neck_01, cote, -lean * .38); tournerMonde(os.head, cote, -lean * .42 + .04 + .06 * s.effort + .025 * ef * Math.sin(2 * this.angle) + .2 * fat - .06 * s.sprint);   // (lot 2d) fatigué, la tête tombe   // (lot 2c) la tête marque chaque coup de pédale quand ça force
      tournerMonde(os.head, devant, s.incline * .35 - .05 * s.danse * Math.sin(this.angle));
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
      const solPied = s.pied > .01 ? ent((s.pied - .15) / .7) : 0;
      for (const c of ["l", "r"]) {
        const appui = pos(vo["appui_" + c]);
        const th = this.angle + (c === "r" ? Math.PI : 0), incl = this.inclPied(th);
        let chev = appui.clone().add(haut.clone().multiplyScalar(Math.sin(incl) * this.pied + .02)).add(devant.clone().multiplyScalar(-Math.cos(incl) * this.pied));
        let bout = appui.clone().add(haut.clone().multiplyScalar(.02));
        if (c === "l" && solPied > 0) {   // le pied gauche posé au sol, à plat, à côté du vélo
          const zSel = G.worldToLocal(selle.clone()).z, terre = G.localToWorld(V().set(.27, .085, zSel + .42));
          chev.lerp(terre.clone().add(haut.clone().multiplyScalar(.07 * Math.sin(Math.PI * solPied))), solPied);
          bout.lerp(terre.clone().add(devant.clone().multiplyScalar(this.pied)).add(haut.clone().multiplyScalar(-.055)), solPied);
        }
        const pole = devant.clone().add(cote.clone().multiplyScalar(c === "l" ? .12 + .3 * solPied : -.12)).add(haut.clone().multiplyScalar(.15 * s.danse));
        deuxOs(os["thigh_" + c], os["calf_" + c], os["foot_" + c], chev, pole);
        aligner(os["foot_" + c], os["ball_" + c], bout);
      }
      // les bras : les poignets à leur prise, les coudes souples (plus pliés en danseuse)
      for (const c of ["l", "r"]) {
        const sg = c === "l" ? 1 : -1, cible = poignet(c);
        deuxOs(os["upperarm_" + c], os["lowerarm_" + c], os["hand_" + c], cible,
          cote.clone().multiplyScalar(sg * (.32 + .25 * s.danse)).add(haut.clone().multiplyScalar(-.6)).add(devant.clone().multiplyScalar(-.45)));
        const prise = V(); for (const m of MAINS) prise.add((m === "cocottes" ? pos(vo["cocotte_" + c]).add(devant.clone().multiplyScalar(.04)).add(haut.clone().multiplyScalar(-.02))
          : m === "haut" ? pos(vo["cintre_" + c]).add(devant.clone().multiplyScalar(.06)).add(haut.clone().multiplyScalar(-.03))
          : pos(vo["bas_" + c]).add(devant.clone().multiplyScalar(.07))).multiplyScalar(s[m]));
        if (os["middle_01_" + c]) aligner(os["hand_" + c], os["middle_01_" + c], prise.multiplyScalar(1 / (s.cocottes + s.haut + s.bas)));
        const lache = GV && GV.lache && (GV.lache === "deux" || (c === "l") === (this.salutCote === "l")) && this.geste.t > .25 && this.geste.t < GV.duree - .35;
        if (this.niveau === 0 && !lache) serrer(os, vo, c, s, haut, s.frein * (1 - s.haut)); else if (os["hand_" + c].__serre != null) deplier(os, c);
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

  async function equipage({ velo }) { return new Equipage(velo); }   // velo : ce que rend VeloPop.fabriquer
  return { equipage, MATERIAU };
})();
