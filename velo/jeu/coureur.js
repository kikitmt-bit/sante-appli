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
  const MAT_PROP = new THREE.MeshLambertMaterial({ vertexColors: true });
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

  // les gestes du vestiaire (à pied) : durée, et ce qu'ils font à l'instant t avec un poids w (0 → 1 → 0)
  const GESTES = {
    montre: { duree: 3.6, faire(e, t, w, A) {   // l'avant-bras gauche levé devant la poitrine, la tête penchée sur le poignet
      const cible = A.poitrine.clone().add(A.devant.clone().multiplyScalar(.42)).add(A.haut.clone().multiplyScalar(.13)).add(A.cote.clone().multiplyScalar(-.05));
      e._bras("l", cible, w, A.cote.clone().multiplyScalar(1).add(A.haut.clone().multiplyScalar(-.4)));
      tournerMonde(e.os.neck_01, A.cote, .25 * w); tournerMonde(e.os.head, A.cote, .3 * w); tournerMonde(e.os.head, A.haut, .25 * w);
    } },
    boire: { duree: 4, faire(e, t, w, A) {   // le bidon à la bouche, la tête en arrière
      const bouche = pos(e.os.head).add(A.devant.clone().multiplyScalar(.1)).add(A.haut.clone().multiplyScalar(-.045)).add(A.cote.clone().multiplyScalar(-.01));
      const leve = ent((t - .2) / 1.1) * (1 - ent((t - 2.9) / .9));
      const cible = A.poitrine.clone().add(A.devant.clone().multiplyScalar(.3)).add(A.cote.clone().multiplyScalar(-.12)).lerp(bouche.clone().add(A.devant.clone().multiplyScalar(.12)).add(A.haut.clone().multiplyScalar(-.07)), leve);
      e._bras("r", cible, w, A.cote.clone().multiplyScalar(-1).add(A.haut.clone().multiplyScalar(-.6)));
      const tete = ent((t - .9) / .5) * (1 - ent((t - 2.6) / .5));
      tournerMonde(e.os.neck_01, A.cote, -.22 * tete); tournerMonde(e.os.head, A.cote, -.28 * tete);
      e._bidon(w > .05, bouche);
    } },
    etirer: { duree: 4.6, faire(e, t, w, A) {   // les bras au ciel, le dos qui s'étire, puis penché d'un côté
      const cote = Math.sin(Math.max(0, t - 1.6) * 1.6) * ent((t - 1.4) / .8) * (1 - ent((t - 3.6) / .6));
      tournerMonde(e.os.spine_02, A.cote, -.12 * w); tournerMonde(e.os.spine_02, A.devant, .22 * cote * w);
      for (const c of ["l", "r"]) {
        const s = c === "l" ? 1 : -1, tete = pos(e.os.head);
        e._bras(c, tete.clone().add(A.haut.clone().multiplyScalar(.52)).add(A.cote.clone().multiplyScalar(s * .14)).add(A.devant.clone().multiplyScalar(.03)), w,
          A.cote.clone().multiplyScalar(s).add(A.devant.clone().multiplyScalar(-.3)));
      }
      tournerMonde(e.os.head, A.cote, -.12 * w);
    } },
  };

  class Equipage {
    constructor(gC, gV) {
      this.groupe = new THREE.Group();     // posé par le jeu : place sur la route, cap, pente
      this.pivot = new THREE.Group();      // l'inclinaison (virage, pied à terre), autour de la ligne des roues au sol
      this.groupe.add(this.pivot);
      this.velo = THREE.SkeletonUtils.clone(gV.scene);
      this.coureur = THREE.SkeletonUtils.clone(gC.scene);
      this.pivot.add(this.velo, this.coureur);
      for (const r of [this.velo, this.coureur]) r.traverse(n => { if (n.isSkinnedMesh) { n.material = MATERIAU; n.frustumCulled = false; } });
      this.os = osDe(this.coureur); this.vo = osDe(this.velo);
      this.mixer = new THREE.AnimationMixer(this.coureur);
      this.clips = {}; for (const c of gC.animations) this.clips[c.name] = this.mixer.clipAction(c);
      this.angle = 0; this.t = 0; this.mode = null; this.penches = {};
      this.s = { danse: 0, libre: 0, pied: 0, incline: 0, effort: .5, cocottes: 1, haut: 0, bas: 0, regard: 0 };
      this.prochainRegard = 6 + hasard() * 12; this.regardT = -1;
      this.geste = null; this.auto = false; this.attente = 0; this.suite = 0;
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
      // les mesures du coureur, au repos
      figer(this.coureur, this.reposC);
      const o = this.os;
      this.longBras = pos(o.upperarm_l).distanceTo(pos(o.lowerarm_l)) + pos(o.lowerarm_l).distanceTo(pos(o.hand_l));
      this.pied = pos(o.foot_l).distanceTo(pos(o.ball_l));
      this.hHanche = this.coureur.worldToLocal(pos(o.thigh_l)).y;
    }
    version(v) {   // « proche », « loin30 », « loin100 »
      this.v = v;
      for (const r of [this.velo, this.coureur]) r.traverse(n => { if (n.isSkinnedMesh) n.visible = n.name === v; });
    }
    _tourner(n, angle) { const t = this.tourne[n]; if (t) this.vo[n].quaternion.copy(_q.setFromAxisAngle(t.axe, angle)).multiply(t.repos); }
    _axes() { const G = this.groupe.matrixWorld;
      return { cote: V().set(1, 0, 0).transformDirection(G), devant: V().set(0, 0, 1).transformDirection(G), haut: V().set(0, 1, 0).transformDirection(G) }; }
    // un bras vers une cible, mélangé avec la pose qu'il a déjà (w = 0 : rien ne change)
    _bras(c, cible, w, pole) {
      if (w <= 0) return;
      const os = this.os, ici = pos(os["hand_" + c]);
      deuxOs(os["upperarm_" + c], os["lowerarm_" + c], os["hand_" + c], ici.lerp(cible, w), pole);
    }
    _bidon(visible, bouche) {
      if (!this.bidon) {   // le bidon du vestiaire (le même que sur le vélo : blanc, bouchon rouge)
        this.bidon = new THREE.Group();
        const m = (r1, r2, h, y, c) => { const g = new THREE.CylinderGeometry(r2, r1, h, 12).translate(0, y, 0); const k = new THREE.Color(c), n = g.attributes.position.count;
          g.setAttribute("color", new THREE.BufferAttribute(new Float32Array(n * 3).map((_, i) => [k.r, k.g, k.b][i % 3]), 3)); return new THREE.Mesh(g, MAT_PROP); };
        this.bidon.add(m(.034, .034, .17, 0, "#F1F0EA"), m(.03, .014, .035, .1, "#E5473A"));
        this.groupe.add(this.bidon);
      }
      this.bidon.visible = visible;
      if (!visible) return;
      const main = pos(this.os.hand_r), doigts = pos(this.os.middle_01_r), paume = main.lerp(doigts, .7);
      const dir = bouche.clone().sub(paume).normalize();
      this.bidon.position.copy(this.groupe.worldToLocal(paume.clone()));
      const qg = this.groupe.getWorldQuaternion(Q()).invert();
      this.bidon.quaternion.setFromUnitVectors(V().set(0, 1, 0), dir.applyQuaternion(qg));
    }
    jouer(nom) { if (GESTES[nom]) { this.geste = { nom, t: 0 }; this.attente = 0; } }

    /* à pied, le vélo garé à sa droite ; e.auto = true : il fait ses gestes de lui-même */
    aPied(dt) {
      if (this.mode !== "pied") { this.mode = "pied"; this.coureur.position.set(0, 0, 0); figer(this.coureur, this.reposC);
        for (const k in this.clips) this.clips[k].stop(); if (this.clips.attente) this.clips.attente.play();
        this.pivot.rotation.set(0, 0, 0); this.velo.position.set(-.58, 0, .1); this.velo.rotation.set(0, -.12, -.05); this.geste = null; }
      if (!this.libres) { const anim = new Set(); for (const k in this.clips) for (const tr of this.clips[k].getClip().tracks) anim.add(tr.name.split(".")[0]);
        this.libres = this.reposC.filter(([n]) => !anim.has(n.name)); }
      for (const [n, p, q, s] of this.libres) { n.position.copy(p); n.quaternion.copy(q); n.scale.copy(s); }   // ce que l'animation ne touche pas : remis au repos (sinon un geste s'y empile d'image en image)
      // les os que les gestes touchent : remis à la pose de l'animation (three.js ne réécrit pas un os dont la valeur animée n'a pas
      // changé ; sans ça, un avant-bras resté levé par un geste le restait après)
      if (this.poseAnim) for (const [n, q] of this.poseAnim) n.quaternion.copy(q);
      this.mixer.update(dt);
      const touches = ["upperarm_l", "upperarm_r", "lowerarm_l", "lowerarm_r", "hand_l", "hand_r", "spine_02", "neck_01", "head"];
      this.poseAnim = touches.map(k => [this.os[k], this.os[k].quaternion.clone()]);
      this.groupe.updateWorldMatrix(true, true);
      if (!this.geste && this.auto && (this.attente += dt) > 4.5) this.jouer(["montre", "etirer", "boire"][this.suite++ % 3]);
      if (this.bidon) this.bidon.visible = false;
      if (this.geste) {
        const g = this.geste, G = GESTES[g.nom]; g.t += dt;
        const w = ent(g.t / .6) * ent((G.duree - g.t) / .6), ax = this._axes();
        ax.poitrine = pos(this.os.spine_03);
        G.faire(this, g.t, w, ax);
        if (g.t >= G.duree) { this.geste = null; if (this.bidon) this.bidon.visible = false; }
      }
    }

    /* sur le vélo. o = { cadence (tr/min ; 0 = roue libre), vitesse (m/s ; ~0 = pied à terre), pente (0,08 = 8 %), effort (0 à 1),
       virage (inclinaison voulue en radians, + = à gauche), mains ("cocottes" | "haut" | "bas"), danse (true/false : sinon décidée seule) } */
    poser(dt, o = {}) {
      const s = this.s, vitesse = o.vitesse == null ? 9 : o.vitesse, pente = o.pente || 0;
      if (this.mode !== "velo") { this.mode = "velo"; for (const k in this.clips) this.clips[k].stop(); this.velo.position.set(0, 0, 0); this.velo.rotation.set(0, 0, 0);
        this.geste = null; if (this.bidon) this.bidon.visible = false; }
      this.t += dt;
      // ce que la situation demande, puis des passages en douceur
      const arret = vitesse < .35, libre = !arret && o.cadence != null && o.cadence < 8;
      const effort = o.effort != null ? o.effort : Math.min(1, Math.max(0, .45 + pente * 7));
      const danse = arret || libre ? 0 : (o.danse != null ? +o.danse : (pente > .06 || effort > .92) ? 1 : 0);
      const mains = o.mains || (arret ? "cocottes" : libre || vitesse > 13 ? "bas" : danse ? "cocottes" : pente > .045 ? "haut" : "cocottes");
      s.danse = lisser(s.danse, danse, dt, .3); s.libre = lisser(s.libre, libre ? 1 : 0, dt, .3); s.pied = lisser(s.pied, arret ? 1 : 0, dt, .3);
      for (const m of MAINS) s[m] = lisser(s[m], m === mains ? 1 : 0, dt, .3);
      s.effort = lisser(s.effort, effort, dt, 1); s.incline = lisser(s.incline, o.virage || 0, dt, .2);
      // le pédalier : il tourne, ou il se range (à plat en roue libre, pédale droite en haut devant à l'arrêt)
      if (libre || arret) {
        const per = arret ? 2 * Math.PI : Math.PI, cible = arret ? A_ARRET : A_PLAT;
        let d = (((cible - this.angle) % per) + per) % per; if (d > per / 2) d -= per;
        this.angle += d * (1 - Math.exp(-dt / .25));
      } else this.angle += (o.cadence == null ? (danse ? 68 : 88) : o.cadence) / 60 * 2 * Math.PI * dt;
      const R = .336; this.roule = (this.roule || 0) + vitesse * dt / R;
      this._tourner("roue_av", this.roule); this._tourner("roue_ar", this.roule); this._tourner("pedalier", this.angle);
      const cheville = th => .32 * Math.sin(th + .6) - .05;
      this._tourner("pedale_l", -this.angle + cheville(this.angle) * (1 - s.libre)); this._tourner("pedale_r", -this.angle + cheville(this.angle + Math.PI) * (1 - s.libre));
      // le vélo balance sous le danseur (du côté opposé à la jambe qui pousse) ; le tout penche dans les virages et à l'arrêt
      this.velo.rotation.z = -.15 * s.danse * Math.sin(this.angle);
      this.pivot.rotation.z = -(s.incline + .15 * s.pied);
      this.groupe.updateWorldMatrix(true, true);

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
      const placer = h => { this.coureur.position.set(0, 0, 0); figer(this.coureur, this.reposC);
        const ici = pos(os.thigh_l).add(pos(os.thigh_r)).multiplyScalar(.5);
        this.coureur.position.add(this.pivot.worldToLocal(h.clone()).sub(this.pivot.worldToLocal(ici))); this.coureur.updateMatrixWorld(true); };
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
      placer(hanches);
      // le souffle (plus vite et plus fort avec l'effort), les épaules qui roulent avec le pédalage quand ça force
      const souffle = Math.sin(this.t * 2 * Math.PI * (.3 + .45 * s.effort)) * (.01 + .018 * s.effort);
      pencher(lean + souffle);
      tournerMonde(os.pelvis, devant, Math.sin(this.angle) * .035 * (1 - s.danse) * (1 - s.libre) * (1 - s.pied));
      tournerMonde(os.spine_02, devant, Math.sin(this.angle) * (.025 + .05 * s.effort) * (1 - s.libre) * (1 - s.pied) + .05 * s.danse * Math.sin(this.angle));
      // la tête : relevée vers la route, l'horizon gardé dans les virages ; de temps en temps un coup d'œil derrière l'épaule gauche
      tournerMonde(os.neck_01, cote, -lean * .38); tournerMonde(os.head, cote, -lean * .42 + .04 + .06 * s.effort);
      tournerMonde(os.head, devant, s.incline * .6);
      if (!arret && this.t > this.prochainRegard && this.regardT < 0) this.regardT = 0;
      if (this.regardT >= 0) { this.regardT += dt; const r = ent(this.regardT / .45) * ent((1.7 - this.regardT) / .45);
        tournerMonde(os.spine_03, haut, .25 * r); tournerMonde(os.neck_01, haut, .45 * r); tournerMonde(os.head, haut, .35 * r);
        if (this.regardT > 1.7) { this.regardT = -1; this.prochainRegard = this.t + 9 + hasard() * 16; } }
      // les jambes : la plante du pied sur la pédale (la cheville derrière et au-dessus) ; à l'arrêt le pied gauche à terre
      const solPied = s.pied > .01 ? ent((s.pied - .15) / .7) : 0;
      for (const c of ["l", "r"]) {
        const appui = pos(vo["appui_" + c]);
        const th = this.angle + (c === "r" ? Math.PI : 0), incl = (.42 + .22 * Math.sin(th + .9)) * (1 - s.libre) + .3 * s.libre;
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
      }
    }
  }

  async function equipage(o = {}) {
    const [gC, gV] = await Promise.all([charger(o.coureur || "grimpeur"), charger(o.velo || "velo_route")]);
    return new Equipage(gC, gV);
  }
  return { equipage, aligner, tournerMonde, deuxOs, MATERIAU, GESTES };
})();
