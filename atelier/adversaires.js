/* dans la page du jeu, appelé par adversaires.py : un cycliste du jeu (figurine.js, velopop.js) devient des tableaux.
   La pose de référence : assis, mains aux cocottes, manivelle à 0. Tout est donné dans le repère du groupe (les roues au sol, l'avant vers +Z). */
window.ATELIER_ADV = (() => {
  const CORPS = ["pelvis", "spine_01", "spine_02", "spine_03", "neck_01", "head", ...["l", "r"].flatMap(c => ["clavicle", "upperarm", "lowerarm", "hand", "thigh", "calf", "foot", "ball"].map(n => n + "_" + c))];
  const VELO = ["velo", "pedalier", "pedale_l", "pedale_r"], OS = [...CORPS, ...VELO], ROUES = ["roue_av", "roue_ar", "rayons_av", "rayons_ar"], TOUS = [...OS, ...ROUES], num = n => TOUS.indexOf(n);
  const CLE = {peau: 1, iris: 2, cheveux: 3, tete_couleur: 4, couleurs: [5, 6, 7], bas_couleurs: [8, 9], chaussettes_couleur: 10, chaussures_couleur: 11, gants_couleur: 15}, CLEV = {cadre: 17, cadre2: 18, jante: 19, selle: 20, guidoline: 21, pneu: 22};
  const hex = (n, b) => "#" + [b ? 40 + n * 9 : 250 - n * 7, b ? 230 - n * 8 : 60 + n * 5, b ? 255 - n * 9 : 30 + n * 9].map(v => v.toString(16).padStart(2, "0")).join("");   // deux jeux de couleurs témoins : on y lit d'où vient chaque couleur
  const temoins = (C, b) => Object.fromEntries(Object.entries(C).map(([k, n]) => [k, Array.isArray(n) ? n.map(x => hex(x, b)) : hex(n, b)]));
  const CALME = {effort: .5, fatigue: 0, vent: 0, routeBulle: true, regardCourbe: 0, virage: 0, danse: false, sprint: false};
  function installer(e, o) { e.gestesAuto = false; e.prochainRegard = 1e9; for (let i = 0; i < 160; i++) { e.arretT = 0; e.poser(.05, Object.assign({}, CALME, o)); } }
  function tenir(e, a, o, dt = 1e-4) { e.angle = a; e.phS = 0; e.arretT = 0; e.departT = 0; e.poser(dt, Object.assign({}, CALME, o)); e.groupe.updateMatrixWorld(true); }
  const REF = {cadence: 85, vitesse: 5, mains: "cocottes"}, b64 = a => { const u = new Uint8Array(a.buffer, a.byteOffset, a.byteLength); let s = ""; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); };
  /* b : un des deux jeux de témoins ; rien : ses vraies couleurs (les personnages) */
  async function monter(f, b) { const vrai = b === undefined, e = await Coureur.equipage({velo: VeloPop.fabriquer(Object.assign({}, f.velo, vrai ? {} : {couleurs: temoins(CLEV, b)}))}); Figurine.habiller(e, Object.assign({}, f.corps, vrai ? {} : temoins(CLE, b))); return e; }
  const osDe = (e, n) => CORPS.includes(n) ? e.os[n] : e.vo[n];
  /* ce qui ne se voit jamais (les cheveux sous le casque, l'intérieur d'un tube) : chaque pièce rigide est regardée seule, de 60 côtés ; un triangle qu'aucune image ne montre est jeté */
  function visibles(P, O, S) {
    const n = S.length / 3, vu = new Uint8Array(n).fill(1), T = 1024, cible = new THREE.WebGLRenderTarget(T, T), D = new Uint8Array(T * T * 4), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 4), sc = new THREE.Scene(), mat = new THREE.ShaderMaterial({side: THREE.DoubleSide,
      vertexShader: "attribute vec3 aId; varying vec3 vId; void main() { vId = aId; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }", fragmentShader: "varying vec3 vId; void main() { gl_FragColor = vec4(gl_FrontFacing ? vId : vec3(0.), 1.); }"});
    const fond = new THREE.Color(), a0 = renderer.getClearAlpha(); renderer.getClearColor(fond); renderer.setClearColor(0, 1);
    for (const nom of ["head", "velo", "pedalier"]) { const L = []; for (let k = 0; k < n; k++) if (O[9 * k] === num(nom) && S[3 * k] < 9 && [0, 1, 2].every(j => O[9 * k + 3 * j + 2] === 1)) L.push(k);
      const q = new Float32Array(L.length * 9), id = new Float32Array(L.length * 9); L.forEach((k, i) => { for (let j = 0; j < 9; j++) q[9 * i + j] = P[9 * k + j]; for (let j = 0; j < 3; j++) { id[9 * i + 3 * j] = (i + 1 & 255) / 255; id[9 * i + 3 * j + 1] = (i + 1 >> 8 & 255) / 255; id[9 * i + 3 * j + 2] = 0; } });
      const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(q, 3)); g.setAttribute("aId", new THREE.BufferAttribute(id, 3)); g.computeBoundingSphere(); const {center: c, radius: r} = g.boundingSphere, m = new THREE.Mesh(g, mat); m.frustumCulled = false; sc.add(m);
      const Z = new Uint8Array(L.length + 1); Object.assign(cam, {left: -r, right: r, top: r, bottom: -r, far: 3 * r}); cam.updateProjectionMatrix();
      for (let i = 0; i < 60; i++) { const y = 1 - (i + .5) / 30, s = Math.sqrt(1 - y * y), f = i * 2.399963; cam.position.set(c.x + 1.4 * r * s * Math.cos(f), c.y + 1.4 * r * y, c.z + 1.4 * r * s * Math.sin(f)); cam.lookAt(c); cam.updateMatrixWorld();
        renderer.setRenderTarget(cible); renderer.clear(); renderer.render(sc, cam); renderer.readRenderTargetPixels(cible, 0, 0, T, T, D); for (let j = 0; j < D.length; j += 4) Z[D[j] + 256 * D[j + 1]] = 1; }
      L.forEach((k, i) => { vu[k] = Z[i + 1]; }); sc.remove(m); g.dispose(); }
    renderer.setRenderTarget(null); renderer.setClearColor(fond, a0); cible.dispose(); return vu;
  }
  /* les couleurs de tous les coins d'une pièce du vélo. Le flanc d'un pneu, la rouille : peints au point près dans le jeu (matieres.js, FLANC) ; ici, triangle par triangle */
  const GOMME = [.1137, .1137, .1333], PEINT = {1: [.72, .475, .286], 2: [.94, .886, .76], 7: [.56, .29, .15]};
  function couleurs(g) {
    const A = g.attributes, n = g.index ? g.index.count : A.position.count, J = k => g.index ? g.index.getX(k) : k, L = [];
    for (let k = 0; k < n; k += 3) { const I = [J(k), J(k + 1), J(k + 2)], M = I.map(i => A.motif ? A.motif.getX(i) : 0), s = Math.floor(Math.min(...M)), f = M.reduce((a, m) => a + m - s, 0) / 3 > .56;
      for (const i of I) { const c = [A.color.getX(i), A.color.getY(i), A.color.getZ(i)]; L.push(...(PEINT[s] ? f ? PEINT[s] : c : s === 3 ? f ? c : GOMME : s === 4 ? f ? GOMME : c : c)); } }
    return L;
  }
  /* tous les coins de tous les triangles, dans la pose de référence */
  function coins(e) {
    const P = [], N = [], C = [], O = [], S = [], F = [], v = new THREE.Vector3(), w = new THREE.Vector3(), m = new THREE.Matrix4(), M3 = new THREE.Matrix3(), fig = e.figurine, g = fig.geometry, A = g.attributes, sk = fig.skeleton;
    const parent = {}; sk.bones.forEach((b, i) => { let q = b; while (q && num(q.name) < 0) q = q.parent; parent[i] = q ? num(q.name) : 0; });   // les doigts suivent la main
    const M = sk.bones.map((b, i) => new THREE.Matrix4().multiplyMatrices(b.matrixWorld, sk.boneInverses[i])), L = M.map(x => new THREE.Matrix3().getNormalMatrix(x));
    for (let k = 0; k < g.index.count; k++) { const i = g.index.getX(k); let p = [0, 0, 0], n = [0, 0, 0]; const b = [A.skinIndex.getX(i), A.skinIndex.getY(i)], q = [A.skinWeight.getX(i), A.skinWeight.getY(i)];
      for (let j = 0; j < 2; j++) if (q[j] > 0) { v.fromBufferAttribute(A.position, i).applyMatrix4(M[b[j]]); w.fromBufferAttribute(A.normal, i).applyMatrix3(L[b[j]]); p = [p[0] + v.x * q[j], p[1] + v.y * q[j], p[2] + v.z * q[j]]; n = [n[0] + w.x * q[j], n[1] + w.y * q[j], n[2] + w.z * q[j]]; }
      P.push(...p); N.push(...n); C.push(A.color.getX(i), A.color.getY(i), A.color.getZ(i)); const b1 = parent[b[0]], b2 = q[1] > 0 ? parent[b[1]] : b1; O.push(b1, b2, b1 === b2 ? 1 : q[0]); S.push(0); const fl = A.flotte ? A.flotte.getX(i) : 0; F.push(Math.abs(fl) > .31 ? fl : 0); }   // F : une cape qui ondule
    e.velo.traverse(o => { if (!o.isMesh) return; const voile = !!o.userData.voile, tag = o.userData.tag || ""; if (!voile && !o.visible) return; const h = o.geometry, B = h.attributes, n = h.index ? h.index.count : B.position.count;
      let q = o.parent; while (q && !["velo", "direction", "fourche_bas", "roue_av", "roue_ar", "pedalier", "pedale_l", "pedale_r"].includes(q.name)) q = q.parent; const nom = q ? q.name : "velo", os = num(tag === "rayons" ? nom.replace("roue", "rayons") : ["direction", "fourche_bas"].includes(nom) ? "velo" : nom);
      const sorte = voile ? 9 : tag === "pneu" ? 2 : o.name === "piece_fort" && /^(direction|velo)$/.test(nom) ? 3 : o.name === "chaine" || ["detail", "chape", "chapeAv"].includes(tag) ? 5 : tag === "rayons" ? 6 : 4;   // 2, 3 : cernés d'un trait (cerne, matieres.js) ; 5 : jamais repris
      M3.getNormalMatrix(o.matrixWorld); for (const c of couleurs(h)) C.push(c);
      for (let k = 0; k < n; k++) { const i = h.index ? h.index.getX(k) : k; v.fromBufferAttribute(B.position, i).applyMatrix4(o.matrixWorld); w.fromBufferAttribute(B.normal, i).applyMatrix3(M3).normalize(); P.push(v.x, v.y, v.z); N.push(w.x, w.y, w.z); O.push(os, os, 1); S.push(sorte); F.push(0); } });
    return {V: b64(visibles(P, O, S)), P: b64(new Float32Array(P)), N: b64(new Float32Array(N)), C: b64(new Float32Array(C)), O: b64(new Float32Array(O)), S: b64(new Uint8Array(S)), F: b64(new Float32Array(F)), n: S.length};
  }
  /* un modèle : ses formes une fois, puis ses seules couleurs, pour chaque dessin de maillot et chaque jeu de témoins */
  async function modele(f, motifs) {
    const r = {motifs: []};
    for (const m of motifs) { const L = []; for (const b of motifs.length > 1 ? [false, true] : [undefined]) {   // un seul dessin : un personnage, à ses vraies couleurs
      const e = await monter({velo: f.velo, corps: Object.assign({}, f.corps, {motif: m})}, b); if (!r.formes) { installer(e, REF); tenir(e, 0, REF); r.formes = coins(e); }
      const C = [], prendre = (g, A) => { for (let k = 0, n = g.index ? g.index.count : A.count; k < n; k++) { const i = g.index ? g.index.getX(k) : k; C.push(A.getX(i), A.getY(i), A.getZ(i)); } };
      prendre(e.figurine.geometry, e.figurine.geometry.attributes.color); e.velo.traverse(o => { if (o.isMesh && (o.visible || o.userData.voile)) for (const c of couleurs(o.geometry)) C.push(c); }); L.push({C: b64(new Float32Array(C)), n: C.length / 3}); } r.motifs.push(L); }
    return r;
  }
  /* une façon de se tenir : ce que fait chaque os (par rapport à la pose de référence) pendant un tour de manivelle, assis, en haut du cintre, en bas, en danseuse ; pied à terre ; un signe de chaque main */
  async function posture(f, N, vrai) {
    const e = await monter(f, vrai ? undefined : false); installer(e, REF); tenir(e, 0, REF); const inv = OS.map(n => new THREE.Matrix4().copy(osDe(e, n).matrixWorld).invert()), poses = [], m = new THREE.Matrix4();
    const noter = () => { for (let i = 0; i < OS.length; i++) { const t = m.multiplyMatrices(osDe(e, OS[i]).matrixWorld, inv[i]).elements; poses.push(t[0], t[4], t[8], t[12], t[1], t[5], t[9], t[13], t[2], t[6], t[10], t[14]); } };
    const tours = {assis: REF, haut: {cadence: 75, vitesse: 4, pente: .07, mains: "haut", effort: .75}, bas: {cadence: 90, vitesse: 13, mains: "bas", effort: .7}, danse: {cadence: 66, vitesse: 3.5, pente: .09, mains: "cocottes", danse: true, effort: .95}}, ou = {};
    for (const [nom, o] of Object.entries(tours)) { ou[nom] = poses.length / 12 / OS.length; installer(e, o); for (let k = 0; k < N; k++) { tenir(e, k / N * 2 * Math.PI, o); noter(); } }
    ou.arret = poses.length / 12 / OS.length; const A = {cadence: 0, vitesse: 0, mains: "cocottes"}; installer(e, A); e.arretT = 0; e.poser(1e-4, Object.assign({}, CALME, A)); e.groupe.updateMatrixWorld(true); noter();
    for (const [nom, c] of [["salut_l", "l"], ["salut_r", "r"]]) { installer(e, REF); ou[nom] = poses.length / 12 / OS.length; e.salutCote = c; e.jouer("salut"); for (let k = 0; k < 23; k++) { tenir(e, 1.2, REF, .1); noter(); } e.geste = null; }
    const lieu = n => new THREE.Vector3().setFromMatrixPosition(osDe(e, n).matrixWorld).toArray(); installer(e, REF); tenir(e, 0, REF);
    return {poses: b64(new Float32Array(poses)), ou, os: TOUS, roue_av: lieu("roue_av"), roue_ar: lieu("roue_ar"), tete: lieu("head"), cou: lieu("neck_01"), rayons: [lieu("roue_av")[1], lieu("roue_ar")[1]]};
  }
  return {modele, posture, temoins: b => Object.assign(temoins(CLE, b), temoins(CLEV, b))};
})();
