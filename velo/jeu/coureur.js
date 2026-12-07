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
  /* (8/12, lot 2b) les mains serrent le guidon : chaque doigt se replie en trois phalanges autour de la barre (vers la paume, d'après
     le haut du vélo), le pouce passe dessous. Appelé après que la main vise sa prise : la pose de repos est remise à chaque image. */
  const SERRE = [[1, 1.0], [2, 1.1], [3, .55]], _qd = new THREE.Quaternion();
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
    const Lm = L(), B = ax.clone().cross(Lm).multiplyScalar(sgc).normalize(), sg = Math.sign(Lm.clone().cross(ax).dot(B)) || 1;
    for (const d of ["index", "middle", "ring", "pinky"]) for (const [k, a] of SERRE) { const o = os[d + "_0" + k + "_" + c];
      // (lot 2c) avant un virage serré : l'index et le majeur s'allongent vers le levier de frein (moins repliés, sauf la dernière phalange)
      const f = d === "index" ? frein : d === "middle" ? frein * .8 : 0, ak = a * (1 - f * (k === 1 ? .75 : k === 2 ? .55 : .2));
      if (o) tournerMonde(o, Lm, -sg * ak); }
    const t1 = os["thumb_01_" + c];
    if (t1 && os["thumb_03_" + c]) { const t = pos(os["thumb_03_" + c]).sub(pos(t1)); tournerMonde(t1, ax, (ax.clone().cross(t).dot(B) > 0 ? -1 : 1) * .6); }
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

  /* (lot 2c) les gestes sur le vélo, de temps en temps et seulement quand la route s'y prête : boire au bidon (sur le plat, à allure
     régulière, en ligne droite) et s'étirer (après une côte). Ils s'appliquent après la pose (jambes, bras) et la retouchent. */
  const GESTES_VELO = {
    boire: { duree: 4.4, faire(e, t, w, A) {   // la main droite va chercher le bidon dans son porte-bidon, boit, le remet
      const b = e._bidonVelo; if (!b) return;
      const tenu = t > .72 && t < 3.58, leve = ent((t - .75) / .8) * (1 - ent((t - 2.8) / .8)), wb = ent(t / .7) * (1 - ent((t - 3.6) / .8));
      const M = b.mesh.parent.matrixWorld, centre = b.centre.clone().applyMatrix4(M), axe = b.axe.clone().transformDirection(M);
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
        const inv = new THREE.Matrix4().copy(m.parent.matrixWorld).invert(), pl = paume.applyMatrix4(inv), Dl = D.transformDirection(inv);
        const q = new THREE.Quaternion().setFromUnitVectors(b.axe, Dl);
        m.matrixAutoUpdate = false; m.matrix.makeTranslation(-b.centre.x, -b.centre.y, -b.centre.z).premultiply(new THREE.Matrix4().makeRotationFromQuaternion(q)).premultiply(new THREE.Matrix4().makeTranslation(pl.x, pl.y, pl.z));
        m.updateMatrixWorld(true); }
      else e._rangerBidon();
    } },
    etirer: { duree: 4.6, mains: "haut", redresse: .12, faire(e, t, w, A) {   // redressé, le dos qui s'étire, le bras gauche au ciel, la nuque qui roule
      tournerMonde(e.os.spine_02, A.cote, -.1 * w);
      const bras = ent((t - 1.2) / .6) * (1 - ent((t - 3.1) / .6));
      e._bras("l", pos(e.os.head).addScaledVector(A.haut, .45).addScaledVector(A.cote, .12).addScaledVector(A.devant, .04), bras, A.cote.clone().addScaledVector(A.devant, -.3));
      tournerMonde(e.os.head, A.devant, .2 * Math.sin(Math.max(0, t - .8) * 2.2) * w);
    } },
  };

  /* ---------- la garde-robe (étape 5 du plan) ----------
     Les habits sont dans <coureur>_habits.glb (velo/atelier/habits.py, même squelette que le corps). Habiller = cacher la peau des zones
     couvertes (attribut « _zone » du corps), repeindre chaque habit dans son coloris (« _canal » 0 principal, 1 secondaire, 2 liseré,
     3 fixe ; × « _ombre »), puis fusionner le corps et les habits portés en UN seul maillage (un seul dessin par coureur). Les versions
     lointaines (30 m, 100 m) ne portent pas d'habits : leur peau est repeinte de la couleur principale de l'habit qui la couvre.
     Ce qui n'est pas encore gagné s'essaie en silhouette (tout sombre). Les zones cachées doivent rester celles de habits.py. */
  const ZONES = ["tete", "cou", "torse", "bassin", "cuisse1", "cuisse2", "genou", "mollet", "mollet2", "cheville", "pied",
    "epaule", "bras", "coude", "avbras", "poignet", "main", "doigts", "cheveux", "oeil"];
  const PLACES = [["casque", "Casque"], ["lunettes", "Lunettes"], ["maillot", "Maillot"], ["veste", "Veste"], ["cuissard", "Cuissard"],
    ["gants", "Gants"], ["chaussettes", "Chaussettes"], ["chaussures", "Chaussures"]];
  const OBLIGATOIRE = { maillot: true, cuissard: true };   // on ne roule pas sans
  const A_GAGNER = "Bientôt à gagner (conditions à décider)";
  // coloris : [principal, secondaire, liseré, fixe]
  const CATALOGUE = {
    casque_route: { place: "casque", nom: "Route", gagne: true, cache: ["cheveux"], coloris: [["#F4F1EA", "#2A2A30", "#E5473A", "#15151A"], ["#1B1D26", "#E5473A", "#E5473A", "#15151A"], ["#E5473A", "#F4F1EA", "#F4F1EA", "#15151A"], ["#F2C94C", "#1B1D26", "#1B1D26", "#15151A"]] },
    casque_aero: { place: "casque", nom: "Aéro", gagne: false, cache: ["cheveux"], coloris: [["#1E2B48", "#F4F1EA", "#F4F1EA", "#15151A"], ["#F4F1EA", "#1E2B48", "#E5473A", "#15151A"], ["#2E8B57", "#F4F1EA", "#F4F1EA", "#15151A"]] },
    lunettes_sport: { place: "lunettes", nom: "Sport", gagne: true, cache: [], coloris: [["#F4F1EA", "#3F5A7A", "#E5473A", "#2A3A4E"], ["#15151A", "#C9842E", "#E5473A", "#15151A"], ["#E5473A", "#5B3F7A", "#F4F1EA", "#15151A"]] },
    maillot_classique: { place: "maillot", nom: "Classique", gagne: true, cache: ["torse", "epaule"], coloris: [["#E5473A", "#F4F1EA", "#F4F1EA", "#2A2A30"], ["#1E2B48", "#F2C94C", "#F2C94C", "#15151A"], ["#2E8B57", "#F4F1EA", "#F4F1EA", "#15151A"], ["#1B1D26", "#F28C28", "#F28C28", "#F28C28"]] },
    maillot_bicolore: { place: "maillot", nom: "Bicolore", gagne: false, cache: ["torse", "epaule"], coloris: [["#1E2B48", "#F2C94C", "#F4F1EA", "#15151A"], ["#F4F1EA", "#E5473A", "#E5473A", "#15151A"], ["#5B3F7A", "#7FC8D8", "#F4F1EA", "#15151A"]] },
    maillot_flancs: { place: "maillot", nom: "Flancs", gagne: false, cache: ["torse", "epaule", "bras"], coloris: [["#F4F1EA", "#2E8B57", "#2E8B57", "#15151A"], ["#F4F1EA", "#1E2B48", "#E5473A", "#15151A"], ["#1B1D26", "#E5473A", "#E5473A", "#F4F1EA"]] },
    maillot_long: { place: "maillot", nom: "Manches longues", gagne: false, cache: ["torse", "epaule", "bras", "coude", "avbras"], coloris: [["#2F3E5C", "#E5473A", "#E5473A", "#15151A"], ["#1B1D26", "#F4F1EA", "#F4F1EA", "#F4F1EA"], ["#8B1E2D", "#F2C94C", "#F2C94C", "#15151A"]] },
    gilet: { place: "veste", nom: "Gilet", gagne: false, cache: [], couvre: ["torse"], coloris: [["#F2E94E", "#2A2A30", "#2A2A30", "#2A2A30"], ["#F28C28", "#1B1D26", "#1B1D26", "#1B1D26"], ["#1B1D26", "#F4F1EA", "#F4F1EA", "#F4F1EA"]] },
    coupe_vent: { place: "veste", nom: "Coupe-vent", gagne: false, cache: [], couvre: ["torse", "epaule", "bras", "coude", "avbras"], coloris: [["#3C6E91", "#20303F", "#F4F1EA", "#20303F"], ["#E5473A", "#1B1D26", "#F4F1EA", "#1B1D26"], ["#3F4A3C", "#1B1D26", "#F2C94C", "#1B1D26"]] },
    cuissard_court: { place: "cuissard", nom: "Court", gagne: true, cache: ["bassin", "cuisse1", "cuisse2"], coloris: [["#1B1D26", "#3A3D48", "#E5473A", "#1B1D26"], ["#1E2B48", "#3A3D48", "#F2C94C", "#1E2B48"], ["#3A3D48", "#1B1D26", "#F4F1EA", "#1B1D26"]] },
    cuissard_bande: { place: "cuissard", nom: "Bande", gagne: false, cache: ["bassin", "cuisse1", "cuisse2"], coloris: [["#1B1D26", "#E5473A", "#E5473A", "#1B1D26"], ["#1B1D26", "#F2C94C", "#F2C94C", "#1B1D26"], ["#1E2B48", "#F4F1EA", "#F4F1EA", "#1E2B48"]] },
    corsaire: { place: "cuissard", nom: "Corsaire", gagne: false, cache: ["bassin", "cuisse1", "cuisse2", "genou", "mollet"], coloris: [["#1B1D26", "#3A3D48", "#F4F1EA", "#1B1D26"], ["#1E2B48", "#3A3D48", "#E5473A", "#1E2B48"]] },
    collant: { place: "cuissard", nom: "Collant long", gagne: false, cache: ["bassin", "cuisse1", "cuisse2", "genou", "mollet", "mollet2"], coloris: [["#1B1D26", "#3A3D48", "#F4F1EA", "#1B1D26"], ["#1B1D26", "#E5473A", "#E5473A", "#1B1D26"]] },
    mitaines: { place: "gants", nom: "Mitaines", gagne: true, cache: ["main"], coloris: [["#1B1D26", "#3A3D48", "#E5473A", "#1B1D26"], ["#F4F1EA", "#3A3D48", "#E5473A", "#1B1D26"], ["#E5473A", "#1B1D26", "#F4F1EA", "#1B1D26"]] },
    chaussettes_basses: { place: "chaussettes", nom: "Basses", gagne: true, cache: ["cheville", "pied"], coloris: [["#F4F1EA", "#E5473A", "#E5473A", "#F4F1EA"], ["#1B1D26", "#F4F1EA", "#F4F1EA", "#1B1D26"], ["#F2C94C", "#1B1D26", "#1B1D26", "#F2C94C"]] },
    chaussettes_hautes: { place: "chaussettes", nom: "Hautes", gagne: false, cache: ["mollet2", "cheville", "pied"], coloris: [["#1B1D26", "#F4F1EA", "#F4F1EA", "#1B1D26"], ["#F4F1EA", "#1E2B48", "#1E2B48", "#F4F1EA"]] },
    chaussures_route: { place: "chaussures", nom: "Route", gagne: true, cache: ["pied"], coloris: [["#F4F1EA", "#1B1D26", "#E5473A", "#15151A"], ["#1B1D26", "#3A3D48", "#E5473A", "#15151A"], ["#E5473A", "#F4F1EA", "#F4F1EA", "#15151A"]] },
  };
  const TENUE_DEFAUT = { casque: ["casque_route", 0], lunettes: ["lunettes_sport", 0], maillot: ["maillot_classique", 0], veste: null,
    cuissard: ["cuissard_court", 0], gants: ["mitaines", 0], chaussettes: ["chaussettes_basses", 0], chaussures: ["chaussures_route", 0] };
  const ORDRE_LOIN = ["veste", "maillot", "gants", "cuissard", "chaussures", "chaussettes", "casque"];   // qui recouvre qui, de loin
  const SILHOUETTE = ["#1A1B20", "#1A1B20", "#1A1B20", "#1A1B20"];
  const couleurs3 = hexs => hexs.map(h => new THREE.Color(h));

  // une valeur d'attribut, ramenée entre 0 et 1 si elle est rangée en entier « normalisé » (three.js r128 ne le fait pas dans getX)
  const DIV = { Uint8Array: 255, Uint16Array: 65535, Int8Array: 127, Int16Array: 32767 };
  function lireComp(a, i, k) { const v = [a.getX(i), a.getY(i), a.getZ(i), a.getW(i)][k]; return a.normalized ? v / (DIV[a.array.constructor.name] || 1) : v; }
  function enFloat(g) {   // mêmes formats pour tous (fusion) : couleurs (3 composantes) et poids en flottants, os en entiers 16 bits
    const garder = { position: 3, normal: 3, color: 3, skinIndex: 4, skinWeight: 4 }, out = new THREE.BufferGeometry();
    for (const n in garder) { const a = g.attributes[n]; if (!a) continue; const it = garder[n], v = new Float32Array(a.count * it);
      for (let i = 0; i < a.count; i++) for (let k = 0; k < it; k++) v[i * it + k] = lireComp(a, i, k);
      out.setAttribute(n, n === "skinIndex" ? new THREE.BufferAttribute(Uint16Array.from(v), it) : new THREE.BufferAttribute(v, it)); }
    out.setIndex(new THREE.BufferAttribute(Uint32Array.from(g.index.array), 1));
    return out;
  }

  class Equipage {
    constructor(gC, gV, gH) {
      this.groupe = new THREE.Group();     // posé par le jeu : place sur la route, cap, pente
      this.pivot = new THREE.Group();      // l'inclinaison (virage, pied à terre), autour de la ligne des roues au sol
      this.groupe.add(this.pivot);
      this.velo = THREE.SkeletonUtils.clone(gV.scene);
      this.coureur = THREE.SkeletonUtils.clone(gC.scene);
      this.pivot.add(this.velo, this.coureur);
      for (const r of [this.velo, this.coureur]) r.traverse(n => { if (n.isSkinnedMesh) { n.material = MATERIAU; n.frustumCulled = false; } });
      this.os = osDe(this.coureur); this.vo = osDe(this.velo); this.gH = gH || null;
      this.mixer = new THREE.AnimationMixer(this.coureur);
      this.clips = {}; for (const c of gC.animations) this.clips[c.name] = this.mixer.clipAction(c);
      this.angle = 0; this.t = 0; this.mode = null; this.penches = {};
      this.s = { danse: 0, libre: 0, pied: 0, incline: 0, effort: .5, cocottes: 1, haut: 0, bas: 0, regard: 0, frein: 0 };
      // (lot 2c) la prise du guidon décidée seule (avec un temps de réflexion), les gestes de temps en temps, la fourche, le flou des roues
      this.prise = "cocottes"; this.priseT = 0; this.gestesAuto = true; this.prochainGeste = 60 + hasard() * 90; this.cote = 0; this.plat = 0; this.dist = 0;
      this.fz = 0; this.fv = 0;
      this.prochainRegard = 6 + hasard() * 12; this.regardT = -1;
      this.geste = null; this.auto = false; this.attente = 0; this.suite = 0;
      this.version("proche");
      // les pièces qui tournent : leur repos, et l'axe du côté (x du vélo) vu de leur parent
      this.tourne = {};
      this.reposC = memoriser(this.coureur); this.reposV = memoriser(this.velo);
      figer(this.velo, this.reposV);
      // (lot 2c) la chaîne, les rayons et leur voile, le bidon, la fourche suspendue (userData copié par SkeletonUtils : sans fonctions)
      this.rayons = []; this.voiles = [];
      this.velo.traverse(n => { if (!n.isMesh) return;
        if (n.name === "chaine" && window.VeloPop && VeloPop.lienChaine) this.majChaine = VeloPop.lienChaine(n);
        if (n.userData.tag === "rayons") this.rayons.push(n);
        if (n.userData.voile) { n.material = n.material.clone(); this.voiles.push(n); }
        if (n.userData.bidon) { const b = n.userData.bidon, v3 = o => new THREE.Vector3(o.x, o.y, o.z); this._bidonVelo = { mesh: n, centre: v3(b.centre), axe: v3(b.axe).normalize() }; } });
      const fb = this.vo.fourche_bas;
      if (fb && fb.userData.course) { const a = fb.userData.axe; this.fourche = { os: fb, axe: new THREE.Vector3(a.x, a.y, a.z).normalize(), course: fb.userData.course, repos: fb.position.clone() }; }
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
    _maillage(nom) { let m = null; this.coureur.traverse(n => { if (n.isSkinnedMesh && n.name === nom) m = n; }); return m; }
    /* tenue = { casque: [id, coloris] | null, lunettes: …, maillot: …, veste: …, cuissard: …, gants: …, chaussettes: …, chaussures: … } ;
       un 3e élément vrai = essayé en silhouette (pas encore gagné) */
    habiller(tenue) {
      if (!this.gH) return;
      this.tenue = tenue;
      const corps = this._maillage("proche");
      if (!this.geoCorps) { this.geoCorps = corps.geometry; this.baseCorps = enFloat(this.geoCorps); }
      const cache = new Set(), morceaux = [], v = tenue.veste && CATALOGUE[tenue.veste[0]];
      const sousVeste = new Set(((v && v.couvre) || []).map(z => ZONES.indexOf(z)));   // ce que la veste recouvre du maillot
      for (const [place] of PLACES) { const t = tenue[place], it = t && CATALOGUE[t[0]]; if (!it) continue;
        for (const z of it.cache) cache.add(ZONES.indexOf(z));
        const g = this._habit(t[0], it, t[1] || 0, !!t[2], place === "maillot" ? sousVeste : null); if (g) morceaux.push(g); }
      // le corps : les triangles entièrement sous un habit disparaissent (près des bords, la peau reste sous l'habit : aucun trou)
      const zo = this.geoCorps.attributes._zone, idx = this.geoCorps.index.array, garde = [], dans = i => cache.has(Math.round(zo.getX(i)));
      for (let i = 0; i < idx.length; i += 3) if (!(dans(idx[i]) && dans(idx[i + 1]) && dans(idx[i + 2]))) garde.push(idx[i], idx[i + 1], idx[i + 2]);
      const g = this.baseCorps.clone(); g.setIndex(new THREE.BufferAttribute(Uint32Array.from(garde), 1));
      g.setAttribute("motif", new THREE.BufferAttribute(new Float32Array(g.attributes.position.count), 1));   // (5/12) la peau ne porte pas de motif
      const fus = THREE.BufferGeometryUtils.mergeBufferGeometries([g].concat(morceaux));
      if (this.geoFusion) this.geoFusion.dispose();
      corps.geometry = this.geoFusion = fus;
      this.triangles = fus.index.count / 3;
      this._peindreLoin(tenue);
    }
    _habit(id, it, ci, silhouette, masque) {
      let m = null; this.gH.scene.traverse(n => { if (n.isSkinnedMesh && n.name === "h_" + id) m = n; });
      if (!m) return null;
      const g0 = m.geometry, g = enFloat(g0), col = couleurs3(silhouette ? SILHOUETTE : (it.coloris[ci] || it.coloris[0]));
      if (masque && masque.size && g0.attributes._zone) {   // le maillot sous la veste : ses triangles entièrement recouverts ne sont pas dessinés
        const zo = g0.attributes._zone, idx = g.index.array, garde = [], dans = i => masque.has(Math.round(zo.getX(i)));
        for (let i = 0; i < idx.length; i += 3) if (!(dans(idx[i]) && dans(idx[i + 1]) && dans(idx[i + 2]))) garde.push(idx[i], idx[i + 1], idx[i + 2]);
        g.setIndex(new THREE.BufferAttribute(Uint32Array.from(garde), 1)); }
      const ca = g0.attributes._canal, om = g0.attributes._ombre, c = g.attributes.color, mot = new Float32Array(c.count);
      for (let i = 0; i < c.count; i++) { const k = ca ? Math.max(0, Math.min(3, Math.round(ca.getX(i)))) : 0, o = om ? om.getX(i) : 1;
        c.setXYZ(i, col[k].r * o, col[k].g * o, col[k].b * o); if (it.place === "maillot" && k === 0) mot[i] = 1; }
      g.setAttribute("motif", new THREE.BufferAttribute(mot, 1));   // (5/12) 1 = le fond du maillot, où un style peut peindre un grand motif (velo/essais/styles)
      // même squelette que le corps, mais l'ordre des os peut différer d'un fichier à l'autre : on passe par leurs noms
      const corps = this._maillage("proche"), noms = corps.skeleton.bones.map(b => b.name), carte = m.skeleton.bones.map(b => Math.max(0, noms.indexOf(b.name)));
      const si = g.attributes.skinIndex.array; for (let i = 0; i < si.length; i++) si[i] = carte[si[i]];
      return g;
    }
    _peindreLoin(tenue) {   // de loin : la peau repeinte de la couleur principale de l'habit qui la couvre
      for (const nom of ["loin30", "loin100"]) {
        const m = this._maillage(nom); if (!m || !m.geometry.attributes._zone) continue;
        if (!m.userData.propre) { m.geometry = m.geometry.clone(); m.userData.propre = true;
          const c0 = m.geometry.attributes.color; m.userData.coul = new Float32Array(c0.count * 3);
          for (let i = 0; i < c0.count; i++) for (let k = 0; k < 3; k++) m.userData.coul[i * 3 + k] = lireComp(c0, i, k);
          m.geometry.setAttribute("color", new THREE.BufferAttribute(Float32Array.from(m.userData.coul), 3)); }
        const zo = m.geometry.attributes._zone, c = m.geometry.attributes.color, base = m.userData.coul, parZone = {};
        for (const place of ORDRE_LOIN) { const t = tenue[place], it = t && CATALOGUE[t[0]]; if (!it) continue;
          const coul = new THREE.Color((t[2] ? SILHOUETTE : (it.coloris[t[1] || 0] || it.coloris[0]))[0]);
          for (const z of it.cache) if (!(z in parZone)) parZone[z] = coul; }
        for (let i = 0; i < c.count; i++) { const z = ZONES[Math.round(zo.getX(i))], k = parZone[z], l = Math.min(1, .3 + base[i * 3 + 1] * 1.1);
          if (k) c.setXYZ(i, k.r * l, k.g * l, k.b * l); else c.setXYZ(i, base[i * 3], base[i * 3 + 1], base[i * 3 + 2]); }
        c.needsUpdate = true;
      }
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
    jouer(nom) { if (GESTES[nom] || GESTES_VELO[nom]) { this._rangerBidon(); this.geste = { nom, t: 0 }; this.attente = 0; } }
    _rangerBidon() { const b = this._bidonVelo; if (b && !b.mesh.matrixAutoUpdate) { b.mesh.matrixAutoUpdate = true; b.mesh.updateMatrix(); b.mesh.updateMatrixWorld(true); } }
    // (lot 2c) un geste sur le vélo peut-il partir maintenant ? boire : sur le plat, régulier, en ligne droite ; s'étirer : juste après une côte
    _gestePossible(nom, o, vitesse, pente) {
      const s = this.s, calme = s.danse < .05 && s.pied < .05 && Math.abs(s.incline) < .05 && (o.virageProche || 0) < .1;
      if (nom === "boire") return calme && !!this._bidonVelo && this._bidonVelo.mesh.visible && Math.abs(pente) < .02 && vitesse > 4 && vitesse < 13;
      return calme && vitesse > 2.5 && pente < .02;
    }

    /* à pied, le vélo garé à sa droite ; e.auto = true : il fait ses gestes de lui-même */
    aPied(dt) {
      if (this.mode !== "pied") { this.mode = "pied"; this.coureur.position.set(0, 0, 0); figer(this.coureur, this.reposC);
        for (const k in this.clips) this.clips[k].stop(); if (this.clips.attente) this.clips.attente.play();
        this.pivot.rotation.set(0, 0, 0); this.velo.position.set(-.58, 0, .1); this.velo.rotation.set(0, -.12, -.05); this.geste = null; this._rangerBidon(); }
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
      this.t += dt; this.dist += vitesse * dt;
      // (lot 2c) les gestes de temps en temps : boire (60 à 150 s), s'étirer après une côte (20 s de montée, puis 3 s de plat)
      if (pente > .05) { this.cote += dt; this.plat = 0; } else if (pente < .02) this.plat += dt;
      if (this.geste && !GESTES_VELO[this.geste.nom]) this.geste = null;
      if (this.gestesAuto && !this.geste) {
        if (this.cote >= 20 && this.plat > 3) { this.cote = 0; if (this._gestePossible("etirer", o, vitesse, pente)) this.jouer("etirer"); }
        else if (this.plat > 3 && this.cote < 20) this.cote = Math.max(0, this.cote - dt);
        if (!this.geste && this.t > this.prochainGeste) { if (this._gestePossible("boire", o, vitesse, pente)) { this.jouer("boire"); this.prochainGeste = this.t + 60 + hasard() * 90; } else this.prochainGeste = this.t + 5; }
      }
      const GV = this.geste && GESTES_VELO[this.geste.nom];
      if (GV && this.geste.t < 3.6 && !this._gestePossible(this.geste.nom, o, vitesse, this.geste.nom === "boire" ? 0 : Math.min(pente, 0))) this.geste.vite = true;   // la route change : on abrège
      // ce que la situation demande, puis des passages en douceur
      const arret = vitesse < .35, libre = !arret && o.cadence != null && o.cadence < 8;
      const effort = o.effort != null ? o.effort : Math.min(1, Math.max(0, .45 + pente * 7));
      const danse = arret || libre ? 0 : (o.danse != null ? +o.danse : (pente > .06 || effort > .92) ? 1 : 0);
      // (lot 2c) la prise : en bas du cintre en descente rapide et à grande vitesse, en haut dans les côtes assis, sur les cocottes sinon (et
      // avant un virage serré, où il faut les freins : jamais en haut) ; elle ne change qu'après 1,2 s de la même envie (pas de va-et-vient)
      const frein = Math.max(0, Math.min(1, ((o.virageProche || 0) - .12) / .15));
      let veut = arret || danse ? "cocottes" : (libre && vitesse > 9) || vitesse > 13.5 || (pente < -.03 && vitesse > 9) ? "bas" : pente > .045 ? "haut" : "cocottes";
      if (frein > .3 && veut === "haut") veut = "cocottes";
      if (GV && GV.mains) veut = GV.mains;
      if (veut !== this.prise) { this.priseT += dt; if (this.priseT > 1.2 || arret || (GV && GV.mains)) { this.prise = veut; this.priseT = 0; } } else this.priseT = 0;
      const mains = o.mains || this.prise;
      s.frein = lisser(s.frein, frein, dt, .25);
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
      /* (lot 2c) la cheville travaille : talon bas pendant la poussée (vers 100° après le point haut), pointe basse en remontant (vers 280°),
         un peu plus pointe basse en danseuse, à peu près à plat en roue libre ; la pédale suit la semelle */
      const pointe = th => (.30 - .2 * Math.cos(th - Math.PI - 1.75)) * (1 - s.libre) + .12 * s.libre + .1 * s.danse;
      this.inclPied = th => .2 + pointe(th);
      this._tourner("pedale_l", -this.angle + this.inclPied(this.angle) - .44); this._tourner("pedale_r", -this.angle + this.inclPied(this.angle + Math.PI) - .44);
      if (this.majChaine) this.majChaine(this.angle * .108);   // la chaîne avance avec le plateau (rayon .108)
      // les rayons s'effacent dans un voile à grande vitesse (comme l'œil les voit)
      const flou = ent((vitesse - 7) / 6);
      if (this.rayons.length) { const cache = this.rayons[0].visible ? flou > .55 : flou > .45; for (const r of this.rayons) r.visible = !cache; }
      for (const v of this.voiles) { v.visible = flou > .02; const a = (this.rayons.length ? .5 : .6) * flou;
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
      this.velo.rotation.z = -.15 * s.danse * Math.sin(this.angle);   // (lot 2c) dans un virage, le coureur penche un peu moins que le vélo (le buste, plus bas)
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
      if (GV && GV.redresse) lean *= 1 - GV.redresse * ent(this.geste.t / .8) * ent((GV.duree - this.geste.t) / .8);
      placer(hanches);
      // le souffle (plus vite et plus fort avec l'effort), les épaules qui roulent avec le pédalage quand ça force
      const souffle = Math.sin(this.t * 2 * Math.PI * (.3 + .45 * s.effort)) * (.01 + .018 * s.effort);
      pencher(lean + souffle);
      tournerMonde(os.pelvis, devant, Math.sin(this.angle) * .035 * (1 - s.danse) * (1 - s.libre) * (1 - s.pied));
      tournerMonde(os.spine_02, devant, Math.sin(this.angle) * (.025 + .05 * s.effort) * (1 - s.libre) * (1 - s.pied) + .05 * s.danse * Math.sin(this.angle));
      // (lot 2c) dans un virage, le buste se redresse un peu (le vélo penche davantage que le coureur)
      if (Math.abs(s.incline) > 1e-4) { tournerMonde(os.spine_01, devant, .1 * s.incline); tournerMonde(os.spine_02, devant, .08 * s.incline); tournerMonde(os.spine_03, devant, .07 * s.incline); }
      // (lot 2c) l'effort monte dans les épaules (haussées, avancées) ; en danseuse elles roulent à l'opposé du vélo
      const ef = s.effort * (1 - s.libre) * (1 - s.pied), hausse = .07 * ef * ef + .04 * s.danse, avance = .05 * ef + .06 * s.danse;
      if (os.clavicle_l && os.clavicle_r) { tournerMonde(os.clavicle_l, devant, hausse); tournerMonde(os.clavicle_r, devant, -hausse); tournerMonde(os.clavicle_l, haut, -avance); tournerMonde(os.clavicle_r, haut, avance); }
      if (s.danse > .01) tournerMonde(os.spine_03, haut, .06 * s.danse * Math.sin(this.angle));
      // la tête : relevée vers la route, l'horizon gardé dans les virages ; de temps en temps un coup d'œil derrière l'épaule gauche
      tournerMonde(os.neck_01, cote, -lean * .38); tournerMonde(os.head, cote, -lean * .42 + .04 + .06 * s.effort + .025 * ef * Math.sin(2 * this.angle));   // (lot 2c) la tête marque chaque coup de pédale quand ça force
      tournerMonde(os.head, devant, s.incline * .35 - .05 * s.danse * Math.sin(this.angle));
      if (!arret && this.t > this.prochainRegard && this.regardT < 0) this.regardT = 0;
      if (this.regardT >= 0) { this.regardT += dt; const r = ent(this.regardT / .45) * ent((1.7 - this.regardT) / .45);
        tournerMonde(os.spine_03, haut, .25 * r); tournerMonde(os.neck_01, haut, .45 * r); tournerMonde(os.head, haut, .35 * r);
        if (this.regardT > 1.7) { this.regardT = -1; this.prochainRegard = this.t + 9 + hasard() * 16; } }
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
        serrer(os, vo, c, s, haut, s.frein * (1 - s.haut));
      }
      if (GV) { const g = this.geste; g.t += dt * (g.vite ? 3 : 1);
        const w = ent(g.t / .6) * ent((GV.duree - g.t) / .6), ax = { cote, devant, haut };
        GV.faire(this, g.t, w, ax);
        if (g.t >= GV.duree) { this.geste = null; this._rangerBidon(); } }
    }
  }

  async function equipage(o = {}) {
    const [gC, gV, gH] = await Promise.all([charger(o.coureur || "grimpeur"), (o.velo && typeof o.velo === "object" ? Promise.resolve(o.velo) : charger(o.velo || "velo_route")),
      o.habits === false ? null : charger((o.coureur || "grimpeur") + "_habits").catch(() => null)]);
    const e = new Equipage(gC, gV, gH);
    if (gH && window.THREE.BufferGeometryUtils) e.habiller(o.tenue || TENUE_DEFAUT);
    return e;
  }
  function tenueAuHasard(n) {   // une tenue tirée au sort (les coureurs du peloton), même tirage pour un même numéro
    let s = (n * 7919 + 13) % 2147483647; const h = () => (s = (s * 16807) % 2147483647) / 2147483647, t = {};
    for (const [place] of PLACES) { const ids = Object.keys(CATALOGUE).filter(k => CATALOGUE[k].place === place);
      if (!OBLIGATOIRE[place] && (place === "veste" ? h() < .75 : place === "gants" ? h() < .4 : h() < .08)) { t[place] = null; continue; }
      const id = ids[Math.floor(h() * ids.length)]; t[place] = [id, Math.floor(h() * CATALOGUE[id].coloris.length)]; }
    return t;
  }
  return { equipage, aligner, tournerMonde, deuxOs, MATERIAU, GESTES, CATALOGUE, PLACES, TENUE_DEFAUT, OBLIGATOIRE, A_GAGNER, tenueAuHasard };
})();
