/* velo/jeu/coureur.js — le coureur du nouveau jeu de vélo, sur son vélo (velo/PERSONNAGE.md, étape 3).
   Premier morceau du jeu lui-même : charger le coureur (velo/modeles/<coureur>.glb) et son vélo (<velo>.glb), les assembler, et les
   poser à chaque image :
   - les roues et le pédalier tournent (os « roue_av », « roue_ar », « pedalier » ; les pédales restent à plat, la cheville joue) ;
   - les pieds sur les vraies pédales (cinématique inverse à deux os : hanche → genou → cheville, puis le pied vers l'avant de la pédale) ;
   - le bassin sur la selle (os d'accroche « selle »), le buste penché juste assez pour que les mains tombent sur les cocottes
     (« cocotte_l/r », angle trouvé une fois par dichotomie), les coudes souples, la tête relevée vers la route ;
   - à pied : l'animation « attente » du coureur, le vélo posé à côté.
   three.js r128 + GLTFLoader + SkeletonUtils (examples/js). Usage :
     const e = await Coureur.equipage({ coureur: "grimpeur", velo: "velo_route" }); scene.add(e.groupe);
     chaque image : e.poser(dt, { cadence: 88, vitesse: 9 });   (ou e.aPied(dt))
   Le vélo et le coureur regardent vers +Z ; leur gauche est en +X. */
"use strict";
window.Coureur = (function () {
  const RACINE = (document.currentScript && document.currentScript.src) ? new URL("../modeles/", document.currentScript.src).href : "/velo/modeles/";
  const cache = {};
  const charger = nom => cache[nom] || (cache[nom] = new Promise((ok, ko) => new THREE.GLTFLoader().load(RACINE + nom + ".glb", ok, undefined, ko)));
  const MATERIAU = new THREE.MeshLambertMaterial({ vertexColors: true, skinning: true });
  const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion();
  const _a = V(), _b = V(), _q = Q(), _qp = Q(), _qw = Q(), _p = V(), _s = V();
  // (2/12, mesuré sur le vélo : le processeur était à 93 % avec 5 coureurs) on lit les positions et rotations déjà calculées
  // (matrixWorld) au lieu de getWorldPosition, qui recalcule toute la chaîne des parents à chaque lecture ; chaque geste remet à
  // jour l'os qu'il touche et ce qu'il porte, donc ce qu'on lit ensuite est juste
  const pos = o => V().setFromMatrixPosition(o.matrixWorld);
  const quat = (o, q) => { o.matrixWorld.decompose(_p, q, _s); return q; };

  /* ---------- les gestes de base (monde) ---------- */
  function aligner(os, enfant, cible) {   // tourne un os pour que la direction os → enfant vise la cible
    _a.setFromMatrixPosition(os.matrixWorld); _b.setFromMatrixPosition(enfant.matrixWorld);
    const d0 = _b.sub(_a).normalize(), d1 = cible.clone().sub(_a).normalize();
    _q.setFromUnitVectors(d0, d1); quat(os, _qw); quat(os.parent, _qp);
    os.quaternion.copy(_qp.invert().multiply(_q.multiply(_qw))); os.updateMatrixWorld(true);
  }
  function tournerMonde(os, axe, angle) {
    _q.setFromAxisAngle(axe, angle); quat(os, _qw); quat(os.parent, _qp);
    os.quaternion.copy(_qp.invert().multiply(_q.multiply(_qw))); os.updateMatrixWorld(true);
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
  // la pose de repos : copiée une fois, remise par simple copie (skeleton.pose() inverse chaque matrice, et trois fois : une par version)
  function memoriser(racine) { let sq = null; racine.traverse(n => { if (n.isSkinnedMesh && !sq) sq = n.skeleton; }); if (sq) sq.pose();
    const L = []; racine.traverse(n => { if (n.isBone) L.push([n, n.position.clone(), n.quaternion.clone(), n.scale.clone()]); }); return L; }
  function figer(racine, L) { for (const [n, p, q, s] of L) { n.position.copy(p); n.quaternion.copy(q); n.scale.copy(s); } racine.updateMatrixWorld(true); }

  class Equipage {
    constructor(gC, gV) {
      this.groupe = new THREE.Group();
      this.velo = THREE.SkeletonUtils.clone(gV.scene);
      this.coureur = THREE.SkeletonUtils.clone(gC.scene);
      this.groupe.add(this.velo, this.coureur);
      for (const r of [this.velo, this.coureur]) r.traverse(n => { if (n.isSkinnedMesh) { n.material = MATERIAU; n.frustumCulled = false; } });
      this.os = osDe(this.coureur); this.vo = osDe(this.velo);
      this.mixer = new THREE.AnimationMixer(this.coureur);
      this.clips = {}; for (const c of gC.animations) this.clips[c.name] = this.mixer.clipAction(c);
      this.angle = 0; this.t = 0; this.penche = null; this.mode = null;
      this.version("proche");
      // les pièces qui tournent : leur repos, et l'axe du côté (x du vélo) vu de leur parent
      this.tourne = {};
      this.reposC = memoriser(this.coureur); this.reposV = memoriser(this.velo);
      figer(this.velo, this.reposV);
      const qv = this.velo.getWorldQuaternion(Q()).invert();
      for (const n of ["roue_av", "roue_ar", "pedalier", "pedale_l", "pedale_r"]) {
        const b = this.vo[n]; if (!b) continue;
        const qp = qv.clone().multiply(b.parent.getWorldQuaternion(Q()));
        this.tourne[n] = { repos: b.quaternion.clone(), axe: new THREE.Vector3(1, 0, 0).applyQuaternion(qp.invert()) };
      }
    }
    version(v) {   // « proche », « loin30 », « loin100 »
      this.v = v;
      for (const r of [this.velo, this.coureur]) r.traverse(n => { if (n.isSkinnedMesh) n.visible = n.name === v; });
    }
    _tourner(n, angle) { const t = this.tourne[n]; if (t) this.vo[n].quaternion.copy(_q.setFromAxisAngle(t.axe, angle)).multiply(t.repos); }

    /* à pied, le vélo garé à sa droite */
    aPied(dt) {
      if (this.mode !== "pied") { this.mode = "pied"; this.coureur.position.set(0, 0, 0); figer(this.coureur, this.reposC);
        for (const k in this.clips) this.clips[k].stop(); if (this.clips.attente) this.clips.attente.play();
        this.velo.position.set(-.58, 0, .1); this.velo.rotation.set(0, -.12, -.05); }
      this.mixer.update(dt);
    }

    /* sur le vélo : cadence en tours par minute, vitesse en m/s */
    poser(dt, o = {}) {
      const cadence = o.cadence == null ? 88 : o.cadence, vitesse = o.vitesse == null ? 9 : o.vitesse;
      if (this.mode !== "velo") { this.mode = "velo"; for (const k in this.clips) this.clips[k].stop(); this.velo.position.set(0, 0, 0); this.velo.rotation.set(0, 0, 0); }
      this.t += dt; this.angle += cadence / 60 * 2 * Math.PI * dt;
      const R = .336, roule = (this.roule || 0) + vitesse * dt / R; this.roule = roule;
      this._tourner("roue_av", roule); this._tourner("roue_ar", roule); this._tourner("pedalier", this.angle);
      const cheville = th => .32 * Math.sin(th + .6) - .05;   // la pédale bascule un peu au fil du tour (talon bas en haut, pointe basse en bas)
      this._tourner("pedale_l", -this.angle + cheville(this.angle)); this._tourner("pedale_r", -this.angle + cheville(this.angle + Math.PI));
      this.groupe.updateWorldMatrix(true, true);

      const os = this.os, vo = this.vo, G = this.groupe;
      this.coureur.position.set(0, 0, 0); figer(this.coureur, this.reposC);
      const cote = V().set(1, 0, 0).transformDirection(G.matrixWorld), devant = V().set(0, 0, 1).transformDirection(G.matrixWorld), haut = V().set(0, 1, 0).transformDirection(G.matrixWorld);
      // le bassin sur la selle : les hanches 9 cm au-dessus du dessus de la selle, 4 cm devant le point d'accroche
      const hanches = pos(os.thigh_l).add(pos(os.thigh_r)).multiplyScalar(.5);
      const assise = pos(vo.selle).add(haut.clone().multiplyScalar(.09)).add(devant.clone().multiplyScalar(.04));
      this.coureur.position.add(G.worldToLocal(assise.clone()).sub(G.worldToLocal(hanches.clone()))); this.coureur.updateMatrixWorld(true);
      // le buste : l'angle qui amène les épaules à 92 % de la longueur des bras des cocottes (cherché une fois)
      const poignet = c => pos(vo["cocotte_" + c]).add(devant.clone().multiplyScalar(-.055)).add(haut.clone().multiplyScalar(.015));   // le poignet, derrière la main qui tient la cocotte
      const mains = poignet("l").add(poignet("r")).multiplyScalar(.5);
      const longBras = pos(os.upperarm_l).distanceTo(pos(os.lowerarm_l)) + pos(os.lowerarm_l).distanceTo(pos(os.hand_l));
      const pencher = a => { tournerMonde(os.pelvis, cote, a * .55); tournerMonde(os.spine_01, cote, a * .17); tournerMonde(os.spine_02, cote, a * .15); tournerMonde(os.spine_03, cote, a * .13); };
      if (this.penche == null) {
        let bas = .1, hautA = 1.5;
        for (let i = 0; i < 14; i++) {
          const m = (bas + hautA) / 2; figer(this.coureur, this.reposC); pencher(m);
          const ep = pos(os.upperarm_l).add(pos(os.upperarm_r)).multiplyScalar(.5);
          if (ep.distanceTo(mains) > longBras * .92) bas = m; else hautA = m;
        }
        this.penche = (bas + hautA) / 2; figer(this.coureur, this.reposC);
      }
      const souffle = Math.sin(this.t * 2 * Math.PI * .45);
      pencher(this.penche + souffle * .012);
      // le bassin roule un peu avec le pédalier
      tournerMonde(os.pelvis, devant, Math.sin(this.angle) * .035);
      // la tête : relevée vers la route
      tournerMonde(os.neck_01, cote, -this.penche * .38); tournerMonde(os.head, cote, -this.penche * .42 + .04);
      // les jambes : la plante du pied sur la pédale, la cheville derrière et au-dessus, le genou vers l'avant
      for (const c of ["l", "r"]) {
        const appui = pos(vo["appui_" + c]), pied = this._pied || (this._pied = pos(os.foot_l).distanceTo(pos(os.ball_l)));
        const th = this.angle + (c === "r" ? Math.PI : 0), incl = .42 + .22 * Math.sin(th + .9);   // le talon plus bas en haut du tour
        const chev = appui.clone().add(haut.clone().multiplyScalar(Math.sin(incl) * pied + .02)).add(devant.clone().multiplyScalar(-Math.cos(incl) * pied));
        deuxOs(os["thigh_" + c], os["calf_" + c], os["foot_" + c], chev, devant.clone().add(cote.clone().multiplyScalar(c === "l" ? .12 : -.12)));
        aligner(os["foot_" + c], os["ball_" + c], appui.clone().add(haut.clone().multiplyScalar(.02)));
      }
      // les bras : les mains sur les cocottes, les coudes vers l'extérieur et vers le bas
      for (const c of ["l", "r"]) {
        const s = c === "l" ? 1 : -1, cible = poignet(c);
        deuxOs(os["upperarm_" + c], os["lowerarm_" + c], os["hand_" + c], cible, cote.clone().multiplyScalar(s * .32).add(haut.clone().multiplyScalar(-.6)).add(devant.clone().multiplyScalar(-.45)));
        if (os["middle_01_" + c]) aligner(os["hand_" + c], os["middle_01_" + c], pos(vo["cocotte_" + c]).add(devant.clone().multiplyScalar(.04)).add(haut.clone().multiplyScalar(-.02)));
      }
    }
  }

  async function equipage(o = {}) {
    const [gC, gV] = await Promise.all([charger(o.coureur || "grimpeur"), charger(o.velo || "velo_route")]);
    return new Equipage(gC, gV);
  }
  return { equipage, aligner, tournerMonde, deuxOs, MATERIAU };
})();
