/* Les instruments de mesure du rendu (1/12, la fluidité sur l'écran du vélo). Rien de tout ça n'est dans le jeu : on l'exécute dans la page
   (sur le vélo : python velo-ecran/cdp.py fichier riviere/outils/mesures.js "__dessins()" ; sur le PC : la console).
   __empreinteMonde() : l'empreinte de tout le monde immobile tel qu'il part à l'écran, triangle par triangle (chaque attribut de chaque sommet,
     dans le monde), avec la façon dont il se dessine (matériau, distance de visibilité, couche, forêt…) ; elle ne dépend pas de la façon dont
     les triangles sont rangés en maillages : regrouper ne doit pas la changer.
   __dessins() : les dessins d'une image, par sorte de maillage (nombre, sommets).
   __chrono(n) : le temps de chaque passe (ciel, monde, contour, héros), chacune répétée n fois puis attendue (gl.finish).
   __images(s) : pendant s secondes, le temps de processeur de chaque image (la boucle du jeu) et l'écart entre deux images. */
(() => {
  const gl = renderer.getContext();
  const exclus = o => { for (let p = o; p; p = p.parent) { if (typeof VELO !== "undefined" && p === VELO.g) return true; if (/^(fantome|particules|pluie|halos|voiture-roule|gouttes)/.test(p.name || "")) return true; } return false; };
  const fnv = (h, x) => { h ^= x | 0; return Math.imul(h, 16777619); };
  const texte = (h, s) => { for (let i = 0; i < s.length; i++) h = fnv(h, s.charCodeAt(i)); return h; };
  window.__empreinteMonde = () => {
    scene.updateMatrixWorld(true);
    const loin = new Map(); for (const q of (typeof LOIN !== "undefined" ? LOIN : [])) loin.set(q.m, q.min + "-" + q.max);
    const foret = new Set(MONDE.foret || []), par = {}, nm = new THREE.Matrix3(), v = new THREE.Vector3();
    let n = 0;
    scene.traverse(o => {
      if (!(o.isMesh || o.isPoints || o.isLine) || !o.geometry || exclus(o)) return;
      if (!/^(terrain|rives|cratere|decor|decor-abri|decor-net|foret|plan|plan-loin|plan-mur|plan-herbe|eau|piste|bande|mer|ponts|tunnels|sol-route)$/.test(o.name)) return;   // le monde immobile seulement (ce qui tourne, la faune, les particules bougent d'une prise à l'autre)
      const M = o.material, g = o.geometry, noms = Object.keys(g.attributes).sort();
      const sig = [M.type, M.vertexShader ? texte(2166136261, M.vertexShader + M.fragmentShader) >>> 0 : "", M.side, M.transparent, M.depthWrite, M.depthTest, M.map && M.map.image ? M.map.image.width + "x" + M.map.image.height : "",
        o.layers.mask, o.renderOrder, o.frustumCulled, loin.get(o) || "", foret.has(o) ? "foret" : "", noms.join(",")].join("|");
      const s = par[sig] || (par[sig] = {tri: 0, a: 0, b: 0, noms: {}}); s.noms[o.name || "?"] = 1;
      const mw = o.matrixWorld; nm.getNormalMatrix(mw);
      const nv = g.index ? g.index.count : g.attributes.position.count, idx = g.index ? i => g.index.getX(i) : i => i, pas = o.isMesh ? 3 : o.isLine ? 2 : 1;
      for (let t = 0; t + pas <= nv; t += pas) {
        let h1 = 2166136261, h2 = 374761393;
        for (let k = 0; k < pas; k++) { const i = idx(t + k);
          for (const a of noms) { const A = g.attributes[a];
            if (a === "position") { v.fromBufferAttribute(A, i).applyMatrix4(mw); h1 = fnv(fnv(fnv(h1, Math.round(v.x * 1e3)), Math.round(v.y * 1e3)), Math.round(v.z * 1e3)); }
            else if (a === "normal") { v.fromBufferAttribute(A, i).applyMatrix3(nm).normalize(); h1 = fnv(fnv(fnv(h1, Math.round(v.x * 1e3)), Math.round(v.y * 1e3)), Math.round(v.z * 1e3)); }
            else for (let c = 0; c < A.itemSize; c++) h1 = fnv(h1, Math.round(A.array[i * A.itemSize + c] * 1e3));
          } }
        h2 = fnv(fnv(h2, h1), 0x9e3779b9);
        s.a = (s.a + (h1 >>> 0)) >>> 0; s.b = (s.b ^ (h2 >>> 0)) >>> 0; s.tri++; n++;
      }
    });
    const L = Object.entries(par).map(([sig, s]) => ({sig: sig.slice(0, 60), tri: s.tri, h: s.a.toString(16) + "-" + s.b.toString(16), noms: Object.keys(s.noms).slice(0, 6).join(",")})).sort((x, y) => x.sig < y.sig ? -1 : 1);
    let tout = 2166136261; for (const x of L) tout = texte(tout, x.sig + x.tri + x.h);
    return {total: (tout >>> 0).toString(16), triangles: n, groupes: L.length, par: L};
  };
  window.__dessins = () => {
    const c = {}, o = renderer.renderBufferDirect;
    renderer.renderBufferDirect = function (cam, sc, geo, mat, obj) { const k = obj.name || obj.type, e = c[k] || (c[k] = [0, 0]); e[0]++; e[1] += geo.index ? geo.index.count : geo.attributes.position ? geo.attributes.position.count : 0; return o.apply(this, arguments); };
    try { dessiner(); } finally { renderer.renderBufferDirect = o; }
    const L = Object.entries(c).sort((a, b) => b[1][0] - a[1][0]);
    return {dessins: L.reduce((t, e) => t + e[1][0], 0), sommets: L.reduce((t, e) => t + e[1][1], 0), maillages: (() => { let k = 0; scene.traverse(o => { if (o.isMesh) k++; }); return k; })(), par: L.map(([k, [n, s]]) => k + " " + n + " (" + Math.round(s / 1000) + " k)")};
  };
  window.__chrono = (n = 20) => {
    const px = new Uint8Array(4), fin = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px), au = renderer.autoClear;   // (gl.finish ne fait pas attendre la carte graphique dans Chrome : lire un pixel, si)
    const t = f => { fin(); const a = performance.now(); for (let i = 0; i < n; i++) f(); fin(); return +((performance.now() - a) / n).toFixed(2); };
    const r = {};
    r.image = t(() => dessiner());
    renderer.autoClear = false;
    r.ciel = t(() => { renderer.setRenderTarget(typeof cible !== "undefined" && cible ? cible : null); renderer.render(CIEL.scene, CIEL.cam); });
    r.monde = t(() => { renderer.setRenderTarget(typeof cible !== "undefined" && cible ? cible : null); renderer.render(scene, camera); });
    if (CONTOUR) r.contour = t(() => { renderer.setRenderTarget(null); renderer.render(POST.scene, POST.cam); });
    if (NET.actif) r.heros = t(() => { renderer.setRenderTarget(null); const au2 = scene.autoUpdate; scene.autoUpdate = false; camera.layers.set(2); renderer.render(scene, camera); camera.layers.set(0); scene.autoUpdate = au2; });
    let a = performance.now(); renderer.setRenderTarget(typeof cible !== "undefined" && cible ? cible : null); renderer.render(scene, camera); r.monde_cpu = +(performance.now() - a).toFixed(2); fin();
    renderer.setRenderTarget(null); renderer.autoClear = au; dessiner();
    return Object.assign(r, {image_px: [NET.w, NET.h, NET.k], appels: renderer.info.render.calls});
  };
  /* le temps de la carte graphique pour chaque sorte de maillage dessinée seule (les autres cachés), puis le monde entier avec un matériau tout simple
     (ce qui reste = le coût des sommets et des triangles), puis dans une image minuscule (ce qui reste = les sommets seuls) */
  window.__chronoPar = (n = 8) => {
    const px = new Uint8Array(4), fin = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px), au = renderer.autoClear, cib = typeof cible !== "undefined" && cible ? cible : null;
    const t = f => { fin(); const a = performance.now(); for (let i = 0; i < n; i++) f(); fin(); return +((performance.now() - a) / n).toFixed(2); };
    const monde = (c = cib) => { renderer.setRenderTarget(c); renderer.clear(); renderer.render(scene, camera); };
    renderer.autoClear = false; dessiner();
    const vis = new Map(), noms = new Set(); scene.traverse(o => { vis.set(o, o.visible); if (o.isMesh || o.isPoints || o.isLine) noms.add(o.name || o.type); });
    const r = {tout: t(() => monde())};
    for (const nom of noms) { scene.traverse(o => { if (o.isMesh || o.isPoints || o.isLine) o.visible = vis.get(o) && (o.name || o.type) === nom; }); r[nom] = t(() => monde()); }
    for (const [o, v] of vis) o.visible = v;
    r.vide = t(() => { renderer.setRenderTarget(cib); renderer.clear(); });
    scene.overrideMaterial = new THREE.MeshBasicMaterial({color: 0x808080}); r.simple = t(() => monde()); scene.overrideMaterial = null;
    const mini = new THREE.WebGLRenderTarget(16, 8); r.minuscule = t(() => monde(mini)); mini.dispose();
    const dr = new Map(); scene.traverse(o => { if (o.geometry) { dr.set(o.geometry, o.geometry.drawRange.count); o.geometry.drawRange.count = 0; } });
    r.sans_sommets = t(() => monde());   // les mêmes appels, sans un seul sommet : le coût du processeur (le jeu, Chrome, le pilote)
    for (const [g, c] of dr) g.drawRange.count = c;
    const au2 = scene.autoUpdate; scene.autoUpdate = false; r.sans_matrices = t(() => monde()); scene.autoUpdate = au2;
    renderer.setRenderTarget(null); renderer.autoClear = au; dessiner();
    return r;
  };
  /* l'image entière, avec ou sans chacune de ses passes (le ciel, le contour, le héros), en refaisant dessiner() à la main */
  window.__variantes = (n = 8) => {
    const px = new Uint8Array(4), fin = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
    const t = f => { fin(); const a = performance.now(); for (let i = 0; i < n; i++) f(); fin(); return +((performance.now() - a) / n).toFixed(2); };
    const d = (ciel, post, heros, monde = true) => { renderer.autoClear = false; CIEL.cam.quaternion.copy(camera.quaternion);
      renderer.setRenderTarget(CONTOUR ? cible : null); renderer.clear(); if (ciel) renderer.render(CIEL.scene, CIEL.cam); renderer.clearDepth(); if (monde) renderer.render(scene, camera);
      if (CONTOUR) { renderer.setRenderTarget(null); renderer.clear(); if (post) renderer.render(POST.scene, POST.cam); }
      if (NET.actif && heros) { const au = scene.autoUpdate; scene.autoUpdate = false; camera.layers.set(2); renderer.render(scene, camera); camera.layers.set(0); scene.autoUpdate = au; } };
    const r = {dessiner: t(() => dessiner()), tout: t(() => d(1, 1, 1)), sans_ciel: t(() => d(0, 1, 1)), sans_contour: t(() => d(1, 0, 1)), sans_heros: t(() => d(1, 1, 0)), monde_seul: t(() => d(0, 0, 0)), sans_monde: t(() => d(1, 1, 1, false))};
    dessiner(); return r;
  };
  /* le contour en morceaux : l'image entière, le contour remplacé par des passes de plus en plus complètes */
  window.__post = (n = 8) => {
    const px = new Uint8Array(4), fin = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
    const t = f => { fin(); const a = performance.now(); for (let i = 0; i < n; i++) f(); fin(); return +((performance.now() - a) / n).toFixed(2); };
    const U = POST.mat.uniforms, vs = POST.mat.vertexShader, mk = (fs, prof) => new THREE.ShaderMaterial({uniforms: U, vertexShader: vs, fragmentShader: fs, depthTest: !!prof, depthWrite: !!prof, depthFunc: THREE.AlwaysDepth, extensions: {fragDepth: !!prof}});
    const tete = "uniform sampler2D tC, tD; uniform vec2 uPx; uniform float uN, uF; varying vec2 vUv;\n";
    const M = {couleur: mk(tete + "void main() { gl_FragColor = vec4(texture2D(tC, vUv).rgb, 1.); }"),
      une_prof: mk(tete + "void main() { gl_FragColor = vec4(texture2D(tC, vUv).rgb * (.5 + .5 * texture2D(tD, vUv).x), 1.); }"),
      cinq_prof: mk(tete + "void main() { float s = texture2D(tD, vUv).x + texture2D(tD, vUv + vec2(uPx.x, 0.)).x + texture2D(tD, vUv - vec2(uPx.x, 0.)).x + texture2D(tD, vUv + vec2(0., uPx.y)).x + texture2D(tD, vUv - vec2(0., uPx.y)).x; gl_FragColor = vec4(texture2D(tC, vUv).rgb * s * .2, 1.); }"),
      couleur_et_ecrit: mk(tete + "void main() { gl_FragColor = vec4(texture2D(tC, vUv).rgb, 1.); gl_FragDepthEXT = texture2D(tD, vUv).x; }", true),
      vrai: POST.mat};
    const quad = POST.scene.children[0], m0 = quad.material, r = {};
    const d = () => { renderer.autoClear = false; renderer.setRenderTarget(cible); renderer.clear(); renderer.render(CIEL.scene, CIEL.cam); renderer.clearDepth(); renderer.render(scene, camera); renderer.setRenderTarget(null); renderer.clear(); renderer.render(POST.scene, POST.cam); };
    for (const k in M) { quad.material = M[k]; r[k] = t(d); }
    const petit = new THREE.WebGLRenderTarget(NET.w, NET.h); quad.material = m0;
    r.vrai_en_petit = t(() => { renderer.autoClear = false; renderer.setRenderTarget(cible); renderer.clear(); renderer.render(CIEL.scene, CIEL.cam); renderer.clearDepth(); renderer.render(scene, camera); renderer.setRenderTarget(petit); renderer.clear(); renderer.render(POST.scene, POST.cam); });
    petit.dispose(); quad.material = m0; renderer.setRenderTarget(null); dessiner();
    return Object.assign(r, {webgl2: renderer.capabilities.isWebGL2, prof: cible.depthTexture.type, format: cible.depthTexture.format});
  };
  /* dans la vraie boucle du jeu : remplacer dessiner() par une variante pendant s secondes et compter les images (la carte graphique est à 99 % :
     les images par seconde disent son coût) */
  const D0 = dessiner;
  const ciel = () => { CIEL.cam.quaternion.copy(camera.quaternion); CIEL.cam.fov = camera.fov; CIEL.cam.aspect = camera.aspect; CIEL.cam.updateProjectionMatrix(); CIEL.m.position.y = CIEL.y - camera.position.y; CIEL.loin.position.y = -camera.position.y; };
  const heros = () => { herosAPart(); const au = scene.autoUpdate; scene.autoUpdate = false; camera.layers.set(2); renderer.render(scene, camera); camera.layers.set(0); scene.autoUpdate = au; };
  const petit = new THREE.WebGLRenderTarget(NET.w, NET.h, {minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false});
  const matContour = POST.mat.clone(); matContour.depthTest = matContour.depthWrite = false; matContour.extensions = {}; matContour.fragmentShader = POST.mat.fragmentShader.replace(/gl_FragDepthEXT[^;]*;/, ""); matContour.uniforms = POST.mat.uniforms;
  const vs = POST.mat.vertexShader, quad = POST.scene.children[0];
  const matCopie = new THREE.ShaderMaterial({uniforms: {tC: {value: petit.texture}}, vertexShader: vs, fragmentShader: "uniform sampler2D tC; varying vec2 vUv; void main() { gl_FragColor = vec4(texture2D(tC, vUv).rgb, 1.); }", depthTest: false, depthWrite: false});
  const matCopieProf = new THREE.ShaderMaterial({uniforms: {tC: {value: petit.texture}, tD: POST.mat.uniforms.tD}, vertexShader: vs, extensions: {fragDepth: true}, depthTest: true, depthWrite: true, depthFunc: THREE.AlwaysDepth,
    fragmentShader: "uniform sampler2D tC, tD; varying vec2 vUv; void main() { gl_FragColor = vec4(texture2D(tC, vUv).rgb, 1.); gl_FragDepthEXT = texture2D(tD, vUv).x; }"});
  const passe = m => { const m0 = quad.material; quad.material = m; renderer.render(POST.scene, POST.cam); quad.material = m0; };
  const V = {
    original: D0,
    sans_contour: () => { ciel(); renderer.autoClear = false; renderer.setRenderTarget(cible); renderer.clear(); renderer.render(CIEL.scene, CIEL.cam); renderer.clearDepth(); renderer.render(scene, camera); renderer.setRenderTarget(null); renderer.clear(); heros(); },
    sans_monde: () => { ciel(); renderer.autoClear = false; renderer.setRenderTarget(cible); renderer.clear(); renderer.render(CIEL.scene, CIEL.cam); renderer.clearDepth(); renderer.setRenderTarget(null); renderer.clear(); renderer.render(POST.scene, POST.cam); heros(); },
    contour_petit: () => { ciel(); renderer.autoClear = false; renderer.setRenderTarget(cible); renderer.clear(); renderer.render(CIEL.scene, CIEL.cam); renderer.clearDepth(); renderer.render(scene, camera);
      renderer.setRenderTarget(petit); passe(matContour); renderer.setRenderTarget(null); renderer.clear(); passe(matCopie); heros(); },
    contour_petit_prof: () => { ciel(); renderer.autoClear = false; renderer.setRenderTarget(cible); renderer.clear(); renderer.render(CIEL.scene, CIEL.cam); renderer.clearDepth(); renderer.render(scene, camera);
      renderer.setRenderTarget(petit); passe(matContour); renderer.setRenderTarget(null); renderer.clear(); passe(matCopieProf); heros(); },
    rien: () => { renderer.autoClear = false; renderer.setRenderTarget(null); renderer.clear(); },
    rien_heros: () => { renderer.autoClear = false; renderer.setRenderTarget(null); renderer.clear(); heros(); },
    ciel_contour: () => { ciel(); renderer.autoClear = false; renderer.setRenderTarget(cible); renderer.clear(); renderer.render(CIEL.scene, CIEL.cam); renderer.clearDepth(); renderer.setRenderTarget(null); renderer.clear(); renderer.render(POST.scene, POST.cam); },
    monde_simple: () => { scene.overrideMaterial = matCopie; D0(); scene.overrideMaterial = null; },
  };
  /* les matériaux du monde remplacés le temps d'un essai (map : ancien → nouveau) */
  const remplacer = map => { const L = []; scene.traverse(o => { if (o.isMesh && map.has(o.material) && !(o.layers.mask & 4)) { L.push([o, o.material]); o.material = map.get(o.material); } }); return () => { for (const [o, m] of L) o.material = m; }; };
  const fsUni = "varying vec3 vC; void main() { gl_FragColor = vec4(vC, 1.); }";
  const matUni = new THREE.ShaderMaterial({vertexColors: true, side: THREE.DoubleSide, vertexShader: "varying vec3 vC; void main() { vC = color; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }", fragmentShader: fsUni});
  const mats = new Set(); scene.traverse(o => { if (o.isMesh && o.material && o.material.isShaderMaterial && !(o.layers.mask & 4)) mats.add(o.material); });
  const M = {
    uni: () => new Map([...mats].map(m => [m, matUni])),
    vs_seul: () => new Map([...mats].map(m => [m, Object.assign(m.clone(), {uniforms: m.uniforms, fragmentShader: m.fragmentShader.replace(/void main\(\)\s*\{[\s\S]*$/, "void main() { gl_FragColor = vec4(.5, .5, .5, 1.); }")})])),
    sans_lumieres: () => new Map([[MAT_MONDE, Object.assign(MAT_MONDE.clone(), {uniforms: MAT_MONDE.uniforms, fragmentShader: MAT_MONDE.fragmentShader.replace("+ vC * eclaire(n) * det", "")})]]),
  };
  const parMat = new Map(); scene.traverse(o => { if (o.isMesh && mats.has(o.material)) { const e = parMat.get(o.material) || {noms: new Set(), n: 0}; e.noms.add(o.name); e.n++; parMat.set(o.material, e); } });
  window.__mats = [...parMat].map(([m, e], i) => "m" + i + " : " + [...e.noms].join(",") + " (" + e.n + ")");
  [...parMat.keys()].forEach((m, i) => { M["uni_m" + i] = () => new Map([[m, matUni]]); });
  M.varyings = () => new Map([[MAT_MONDE, Object.assign(MAT_MONDE.clone(), {uniforms: MAT_MONDE.uniforms, fragmentShader: MAT_MONDE.fragmentShader.replace(/void main\(\)\s*\{[\s\S]*$/, "void main() { gl_FragColor = vec4(vC + vN * .001 + vW * .0001 + vM * .001 + vZ * .0001, 1.); }")})]]);
  M.mediump = () => new Map([...mats].map(m => [m, Object.assign(m.clone(), {uniforms: m.uniforms, fragmentShader: "precision mediump float;\n" + m.fragmentShader})]));
  /* quelles valeurs par sommet coûtent : le monde avec un fragment qui n'en lit que certaines (le pilote jette les autres), ou sans le vent */
  const fsDe = corps => () => new Map([[MAT_MONDE, Object.assign(MAT_MONDE.clone(), {uniforms: MAT_MONDE.uniforms, fragmentShader: MAT_MONDE.fragmentShader.replace(/void main\(\)\s*\{[\s\S]*$/, "void main() { gl_FragColor = vec4(" + corps + ", 1.); }")})]]);
  M.f_c = fsDe("vC"); M.f_c_n = fsDe("vC + vN * .001"); M.f_c_w = fsDe("vC + vW * .0001"); M.f_c_m = fsDe("vC + vM * .001"); M.f_c_z = fsDe("vC + vZ * .0001");
  M.sans_vent = () => new Map([[MAT_MONDE, Object.assign(MAT_MONDE.clone(), {uniforms: MAT_MONDE.uniforms, vertexShader: MAT_MONDE.vertexShader.replace(/if \(aVent\.x > 0\.\)[\s\S]*?\* \.12; \}/, "")})]]);
  M.vs_court = () => new Map([[MAT_MONDE, Object.assign(MAT_MONDE.clone(), {uniforms: MAT_MONDE.uniforms, vertexShader: "attribute float mat; varying vec3 vC, vN, vW; varying float vM, vZ; void main() { vC = color; vN = normal; vW = position; vM = mat; vZ = 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }", fragmentShader: MAT_MONDE.fragmentShader.replace(/void main\(\)\s*\{[\s\S]*$/, "void main() { gl_FragColor = vec4(vC + vN * .001 + vW * .0001 + vM * .001 + vZ * .0001, 1.); }")})]]);
  const zones = [...parMat.keys()].filter(m => parMat.get(m).noms.has("plan") || parMat.get(m).noms.has("plan-mur"));   // le sol d'une ville libre (MAT_ZONE et sa version peinte)
  M.uni_zone = () => new Map(zones.map(m => [m, matUni]));
  M.zone_fs = () => new Map(zones.map(m => [m, Object.assign(m.clone(), {uniforms: m.uniforms, fragmentShader: m.fragmentShader.replace(/void main\(\)\s*\{[\s\S]*$/, "void main() { gl_FragColor = vec4(vW * .0001 + vN * .001 + vec3(vZ * .0001 + vT * .001, vU * .001), 1.); }")})]));
  const zoneFS = f => () => new Map(zones.map(m => [m, Object.assign(m.clone(), {uniforms: m.uniforms, fragmentShader: f(m.fragmentShader)})]));
  M.z_const = zoneFS(s => s.replace(/vec3 c;\s*if \(vT < \.5\)[\s\S]*?\n\s*c \*= vN\.y/, "vec3 c; c = vec3(.5);\n    c *= vN.y"));   // la couleur du sol d'un seul coup : il ne reste que la lumière et la brume
  M.z_bruit0 = zoneFS(s => s.replace(/float h21\(vec2 p\) \{[^}]*\}/, "float h21(vec2 p) { return .5; }").replace(/float vb\(vec2 p\) \{[^\n]*\}/, "float vb(vec2 p) { return .5; }"));   // sans aucun bruit
  M.z_sinus = zoneFS(s => s.replace(/float h21\(vec2 p\) \{[^}]*\}/, "float h21(vec2 p) { return fract(dot(p, vec2(.3183, .7071)) * 1.618); }"));   // un hasard sans sinus
  M.z_route = zoneFS(s => s.replace(/(vec3 c;\s*)if \(vT < \.5\)([\s\S]*?)\n\s*else if \(vT < 1\.5\)[\s\S]*?\n\s*c \*= vN\.y/, "$1if (vT < .5)$2\n    c *= vN.y"));   // seulement la chaussée (le reste : gris)
  /* un bruit moins cher pour le sol : un hasard sans sinus, ou une petite texture d'aléa (une lecture au lieu de quatre hasards) */
  const brTex = (() => { const N = 256, d = new Uint8Array(N * N), R = hasard(77); for (let i = 0; i < d.length; i++) d[i] = Math.floor(R() * 256);
    const t = new THREE.DataTexture(d, N, N, THREE.RedFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; t.needsUpdate = true; return t; })();
  for (const m of zones) if (!m.uniforms.uBr) m.uniforms.uBr = {value: brTex};   // (sur l'écran léger le jeu a déjà la sienne : moteur/plan_dessin.js, BRUIT_PLAN)
  const cher = "float h21(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }";
  const ANCIEN = cher + "\n  float vb(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h21(i), h21(i + vec2(1., 0.)), f.x), mix(h21(i + vec2(0., 1.)), h21(i + vec2(1., 1.)), f.x), f.y); }";
  M.z_ancien = zoneFS(s => s.replace(/uniform sampler2D uBr;\s*float h21\(vec2 p\) \{[^}]*\}\s*float vb\(vec2 p\) \{[^\n]*\}/, ANCIEN));   // le hasard par sinus d'avant l'étape 4 (pour comparer les images sur la carte graphique du vélo)
  M.z_hash = zoneFS(s => s.replace(/float h21\(vec2 p\) \{[^}]*\}/, "float h21(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }"));
  M.z_tex = zoneFS(s => s.replace(/float h21\(vec2 p\) \{[^}]*\}/, "uniform sampler2D uBr; float h21(vec2 p) { return texture2D(uBr, (p + .5) / 256.).r; }")
    .replace(/float vb\(vec2 p\) \{[^\n]*\}/, "float vb(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return texture2D(uBr, (i + f + .5) / 256.).r; }"));
  window.__zonesFS = () => zones[0].fragmentShader;
  /* une finesse précise : la hauteur du monde (h) et le grossissement du héros net (k) ; sans arguments : celle du jeu */
  window.__finesse = (h, k) => {
    if (h) PARAMS.set("h", h); else PARAMS.delete("h");
    tailleEcran();
    if (k && k !== NET.k) { NET.k = k; renderer.setSize(NET.w * k, NET.h * k, false);
      if (cible2) { cible2.dispose(); cible2 = null; }
      if (POST.petit && k > 1) { cible2 = new THREE.WebGLRenderTarget(NET.w, NET.h, {minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false}); POST.copie.uniforms.tC.value = cible2.texture; } }
    return [NET.w, NET.h, NET.k, canvas.width, canvas.height];
  };
  /* le hasard sans sinus (Hoskins : que des produits et des parties fractionnaires, juste jusqu'à ~1e5) sur d'autres matériaux : l'eau, la route, le monde */
  const HOSKINS = "float h21(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }";
  const parNom = nom => [...parMat.keys()].filter(m => parMat.get(m).noms.has(nom));
  const hashDe = ms => () => new Map(ms.map(m => [m, Object.assign(m.clone(), {uniforms: m.uniforms, fragmentShader: m.fragmentShader.replace(/float h21\(vec2 p\) \{[^}]*\}/, HOSKINS)})]));
  M.e_hash = hashDe(parNom("eau")); M.r_hash = hashDe(parNom("piste")); M.m_hash = hashDe([MAT_MONDE]);
  const SINUS = "float h21(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }";
  const sinusDe = ms => new Map(ms.map(m => [m, Object.assign(m.clone(), {uniforms: m.uniforms, fragmentShader: m.fragmentShader.replace(/float h21\(vec2 p\) \{[^}]*\}/, SINUS)})]));
  M.ancien_hasard = () => new Map([...sinusDe(parNom("eau")), ...sinusDe(parNom("piste")), ...sinusDe(parNom("bande")), ...sinusDe([MAT_MONDE])]);   // le hasard par sinus d'avant le 2/12, dans la même page (pour comparer au nouveau, au même instant)
  M.e_ancien = () => new Map(parNom("eau").map(m => [m, m.clone()]));   // (le même, recompilé : sert de témoin)
  const EN = {finesse: [() => { FINESSE.cran++; tailleEcran(); }, () => { FINESSE.cran--; tailleEcran(); }]};
  for (const k in M) EN[k] = [() => { EN[k].fin = remplacer(M[k]()); }, () => EN[k].fin()];
  EN.robuste = [() => { for (const n of ["z_tex", "e_hash", "r_hash", "m_hash"]) EN[n][0](); }, () => { for (const n of ["m_hash", "r_hash", "e_hash", "z_tex"]) EN[n][1](); }];   // tous les hasards du monde sans sinus (le sol de la ville en texture, le reste en Hoskins) : ce que donnerait la correction sur une carte graphique qui n'est pas celle du vélo
  EN.avant4 = [() => { EN.z_ancien[0](); __finesse(360, 2); }, () => { EN.z_ancien[1](); __finesse(0); }];   // le rendu d'avant l'étape 4 du vélo : monde en 360, héros à 720, hasard par sinus
  /* (2/12, phase 1, lot 1) le monde immobile avec ses triangles rangés (moteur/immobile.js, rangerGeometrie), dans une page chargée avec ?ordre=0 :
     les deux versions de chaque géométrie restent dans la carte graphique, on passe de l'une à l'autre (mesure en alternance, au même endroit) */
  const ALLER = new Map(), RETOUR = new Map(), FIXE_RE = /^(terrain|rives|cratere|decor|decor-abri|decor-net|foret|plan|plan-loin|plan-mur|plan-herbe|eau|piste|bande|mer|ponts|tunnels|sol-route)$/;
  EN.ordre = [() => { scene.traverse(o => { if (!o.isMesh || !FIXE_RE.test(o.name) || RETOUR.has(o.geometry) || !o.geometry.index || o.geometry.index.count < 300) return;
      let h = ALLER.get(o.geometry); if (!h) { h = rangerGeometrie(o.geometry.clone()); if (o.geometry.boundingSphere) h.boundingSphere = o.geometry.boundingSphere.clone(); ALLER.set(o.geometry, h); RETOUR.set(h, o.geometry); } o.geometry = h; }); },
    () => { scene.traverse(o => { if (o.isMesh && RETOUR.has(o.geometry)) o.geometry = RETOUR.get(o.geometry); }); }];
  /* (2/12, phase 1, lot 2, l'essai rapide) les normales sur 8 bits signés et les couleurs sur 8 bits (4 octets chacune au lieu de 12), positions
     inchangées : la carte graphique lit-elle moins vite ses sommets que ce qu'elle en fait ? (les deux versions restent dans la carte graphique) */
  const octets = (A, T, k = 4) => { const n = A.count, t = A.itemSize, src = A.array, d = new T(n * k), m = T === Int8Array ? 127 : T === Uint8Array ? 255 : T === Int16Array ? 32767 : 65535, signe = T === Int8Array || T === Int16Array;
    for (let i = 0; i < n; i++) for (let c = 0; c < t; c++) { const v = src[i * t + c]; d[i * k + c] = Math.round((signe ? Math.max(-1, Math.min(1, v)) : Math.max(0, Math.min(1, v))) * m); }
    return new THREE.BufferAttribute(d, k, true); };   // (une couleur à 4 composantes change le programme de three.js : couleur avec transparence ; toujours 3 pour la couleur)
  const compacter = (nom, N, C) => { const ALLER = new Map(), RETOUR = new Map();   // N, C : le type des normales et des couleurs (null : inchangé)
    EN[nom] = [() => { scene.traverse(o => { if (!o.isMesh || !FIXE_RE.test(o.name) || RETOUR.has(o.geometry)) return; const g0 = o.geometry;
        let h = ALLER.get(g0); if (!h) { h = g0.clone(); if (N && h.attributes.normal) h.setAttribute("normal", octets(h.attributes.normal, N)); if (C && h.attributes.color && h.attributes.color.itemSize === 3) h.setAttribute("color", octets(h.attributes.color, C, 3)); ALLER.set(g0, h); RETOUR.set(h, g0); }
        o.geometry = h; }); },
      () => { scene.traverse(o => { if (o.isMesh && RETOUR.has(o.geometry)) o.geometry = RETOUR.get(o.geometry); }); }]; };
  compacter("compact", Int8Array, Uint8Array); compacter("n16c8", Int16Array, Uint8Array); compacter("n8", Int8Array, null); compacter("c8", null, Uint8Array); compacter("n16", Int16Array, null);
  /* (2/12) le temps d'une image sans la limite de l'écran (60 Hz) : n images dessinées d'affilée puis attendues (lire un pixel), pour chaque
     variante en alternance ; « a+b » = deux variantes ensemble. Sert à voir le coût des sommets quand les pixels sont allégés (vs_seul, finesse) */
  const avec = nom => nom.split("+").filter(k => k !== "original").map(k => EN[k]);
  /* (lot 2) les positions sur 16 bits, comme le jeu les fait (moteur/immobile.js, positions16 : grille commune de 1/512 m), dans une page chargée avec
     ?compact=0 : les deux versions restent dans la carte graphique, on passe de l'une à l'autre (mesure en alternance, images comparées dans la même page) */
  { const ALLER = new Map(), RETOUR = new Map(), MAT0 = new Map();
    EN.pos16 = [() => { scene.traverse(o => { if (!o.isMesh || !sansEchelle(o.material) || !FIXE_RE.test(o.name) || RETOUR.has(o.geometry)) return; const g0 = o.geometry;
        let h = ALLER.get(g0); if (h === undefined) { h = positions16(g0); ALLER.set(g0, h); if (h) RETOUR.set(h, g0); } if (!h) return;
        MAT0.set(o, o.matrix.clone()); o.geometry = h; o.matrix.multiply(h.deq); o.matrixWorldNeedsUpdate = true; o.updateMatrixWorld(true); }); },
      () => { scene.traverse(o => { if (o.isMesh && RETOUR.has(o.geometry)) { o.geometry = RETOUR.get(o.geometry); o.matrix.copy(MAT0.get(o)); o.updateMatrixWorld(true); } }); }]; }
  /* (lot 3) l'anticrénelage MSAA : le monde dessiné dans une cible à n échantillons par pixel (WebGL2), puis résolue (three.js le fait à la fin de
     chaque render : une fois après le ciel, une fois après le monde) ; le contour et le héros lisent la couleur et la profondeur résolues */
  const msaa = n => { let c0 = null, m = null; return [() => { c0 = cible; if (!m || m.width !== c0.width || m.height !== c0.height) { if (m) m.dispose();
      m = new THREE.WebGLMultisampleRenderTarget(c0.width, c0.height, {minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter}); m.samples = n; m.depthTexture = new THREE.DepthTexture(c0.width, c0.height); m.depthTexture.type = THREE.UnsignedIntType; }
      cible = m; POST.mat.uniforms.tC.value = m.texture; POST.mat.uniforms.tD.value = m.depthTexture; },
    () => { cible = c0; POST.mat.uniforms.tC.value = c0.texture; POST.mat.uniforms.tD.value = c0.depthTexture; }]; };
  EN.msaa4 = msaa(4); EN.msaa2 = msaa(2);
  /* (lot 3, 3e essai) un anticrénelage par calcul (FXAA, la version courte de Timothy Lottes, domaine public) dans la passe du contour, à la finesse du
     monde : cinq lectures pour trouver un bord et sa direction, puis quatre le long du bord ; la cible du monde lue avec lissage (aux centres des
     pixels, c'est la même valeur : le contour et la copie ne changent pas) */
  const FXAA_GLSL = `vec3 fxaa(vec2 uv) { vec3 L = vec3(.299, .587, .114); vec3 m = texture2D(tC, uv).rgb;
      float nw = dot(texture2D(tC, uv + vec2(-1., -1.) * uPx).rgb, L), ne = dot(texture2D(tC, uv + vec2(1., -1.) * uPx).rgb, L), sw = dot(texture2D(tC, uv + vec2(-1., 1.) * uPx).rgb, L), se = dot(texture2D(tC, uv + vec2(1., 1.) * uPx).rgb, L), lm = dot(m, L);
      float lo = min(lm, min(min(nw, ne), min(sw, se))), hi = max(lm, max(max(nw, ne), max(sw, se))); if (hi - lo < max(.0312, hi * .125)) return m;
      vec2 d = vec2(-((nw + ne) - (sw + se)), (nw + sw) - (ne + se)); float r = max((nw + ne + sw + se) * .03125, 1. / 128.);
      d = clamp(d / (min(abs(d.x), abs(d.y)) + r), -8., 8.) * uPx;
      vec3 a = .5 * (texture2D(tC, uv + d * (1. / 3. - .5)).rgb + texture2D(tC, uv + d * (2. / 3. - .5)).rgb);
      vec3 b = a * .5 + .25 * (texture2D(tC, uv - d * .5).rgb + texture2D(tC, uv + d * .5).rgb); float lb = dot(b, L);
      return lb < lo || lb > hi ? a : b; }`;
  { let c0 = null, m = null, fs0 = null; EN.fxaa = [() => { c0 = cible; if (!m || m.width !== c0.width) { m = new THREE.WebGLRenderTarget(c0.width, c0.height, {minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter}); m.depthTexture = new THREE.DepthTexture(c0.width, c0.height); m.depthTexture.type = THREE.UnsignedIntType; }
      cible = m; POST.mat.uniforms.tC.value = m.texture; POST.mat.uniforms.tD.value = m.depthTexture; fs0 = POST.petit.fragmentShader;
      POST.petit.fragmentShader = fs0.replace("varying vec2 vUv;", "varying vec2 vUv;\n" + FXAA_GLSL).replace("vec3 c = texture2D(tC, vUv).rgb;", "vec3 c = fxaa(vUv);"); POST.petit.needsUpdate = true; },
    () => { cible = c0; POST.mat.uniforms.tC.value = c0.texture; POST.mat.uniforms.tD.value = c0.depthTexture; POST.petit.fragmentShader = fs0; POST.petit.needsUpdate = true; }]; }
  /* (lot 4) l'agrandissement : « lisse » = le monde agrandi avec lissage (au lieu de gros pixels) ; « nette » = lissage puis la netteté RCAS de FSR 1
     (AMD, licence MIT) à la finesse de l'écran : cinq lectures, chaque voisin rapproché du centre d'autant que le permet son entourage (pas de halo) */
  const RCAS_GLSL = `vec3 rcas(vec2 uv) { vec3 b = texture2D(tC, uv - vec2(0., uP2.y)).rgb, d = texture2D(tC, uv - vec2(uP2.x, 0.)).rgb, e = texture2D(tC, uv).rgb, f = texture2D(tC, uv + vec2(uP2.x, 0.)).rgb, h = texture2D(tC, uv + vec2(0., uP2.y)).rgb;
      vec3 mn = min(min(b, d), min(f, h)), mx = max(max(b, d), max(f, h)), lo = max(-mn / (4. * mx + 1e-4), (1. - mx) / (4. * mn - 4. - 1e-4));
      float l = max(-.1875, min(max(lo.r, max(lo.g, lo.b)), 0.)) * uNet; return (l * (b + d + f + h) + e) / (4. * l + 1.); }`;
  const agrandir = net => { let c0 = null, m = null, fs0 = null; return [() => { c0 = cible2; if (!c0) return; if (!m || m.width !== c0.width || m.height !== c0.height) m = new THREE.WebGLRenderTarget(c0.width, c0.height, {minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false});
      cible2 = m; const U = POST.copie.uniforms; U.tC.value = m.texture; U.uP2 = {value: new THREE.Vector2(1 / (c0.width * NET.k), 1 / (c0.height * NET.k))}; U.uNet = {value: net}; fs0 = POST.copie.fragmentShader;
      if (net) { POST.copie.fragmentShader = fs0.replace("varying vec2 vUv;", "uniform vec2 uP2; uniform float uNet; varying vec2 vUv;\n" + RCAS_GLSL).replace("vec3 c = texture2D(tC, vUv).rgb;", "vec3 c = rcas(vUv);"); POST.copie.needsUpdate = true; } },
    () => { if (!c0) return; cible2 = c0; POST.copie.uniforms.tC.value = c0.texture; if (net) { POST.copie.fragmentShader = fs0; POST.copie.needsUpdate = true; } }]; };
  EN.lisse = agrandir(0); EN.nette = agrandir(1); EN.nette8 = agrandir(.87);   // (8 : « sharpness » 0,2 de FSR, la valeur conseillée)
  /* « nette540 » : la netteté calculée à la finesse du monde (une passe de plus, quatre fois moins de pixels), puis l'agrandissement lissé */
  { const RC = new THREE.ShaderMaterial({depthTest: false, depthWrite: false, uniforms: {tC: {value: null}, uP2: {value: new THREE.Vector2()}, uNet: {value: 1}}, vertexShader: POST.mat.vertexShader,
      fragmentShader: "uniform sampler2D tC; uniform vec2 uP2; uniform float uNet; varying vec2 vUv;\n" + RCAS_GLSL + "\nvoid main() { gl_FragColor = vec4(rcas(vUv), 1.); }"}), sRC = new THREE.Scene(); sRC.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), RC));
    let c3 = null;
    V.nette540 = () => { if (!cible2) return D0(); if (!c3 || c3.width !== cible2.width) c3 = new THREE.WebGLRenderTarget(cible2.width, cible2.height, {minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false});
      if (LOIN.length) majLoin(); renderer.info.reset(); renderer.autoClear = false; ciel();
      renderer.setRenderTarget(cible); renderer.clear(); if (CIEL.m.visible) renderer.render(CIEL.scene, CIEL.cam); renderer.clearDepth(); renderer.render(scene, camera);
      renderer.setRenderTarget(cible2); renderer.render(POST.scenePetit, POST.cam);
      RC.uniforms.tC.value = cible2.texture; RC.uniforms.uP2.value.set(1 / cible2.width, 1 / cible2.height); renderer.setRenderTarget(c3); renderer.render(sRC, POST.cam);
      const t0 = POST.copie.uniforms.tC.value; POST.copie.uniforms.tC.value = c3.texture; renderer.setRenderTarget(null); renderer.clear(); renderer.render(POST.sceneCopie, POST.cam); POST.copie.uniforms.tC.value = t0;
      heros(); };
    EN.nette540 = [() => { dessiner = V.nette540; }, () => { dessiner = D0; }]; }
  /* (lot 5) une passe finale sur toute l'image (le monde agrandi, puis le héros, dans une cible de la taille de l'écran, puis copiée à l'écran) :
     ce que coûterait d'étalonner toute l'image d'un coup ; « final_lut » : la même copie, avec la lecture d'une table de couleurs 3D (16³, neutre) */
  { const T = {c: null}, mk = lut => new THREE.ShaderMaterial({depthTest: false, depthWrite: false, uniforms: {tC: {value: null}, tL: {value: null}}, vertexShader: POST.mat.vertexShader,
      fragmentShader: lut ? "precision highp sampler3D; uniform sampler2D tC; uniform sampler3D tL; varying vec2 vUv; void main() { vec3 c = texture2D(tC, vUv).rgb; gl_FragColor = vec4(texture(tL, c * (15. / 16.) + .5 / 16.).rgb, 1.); }"
        : "uniform sampler2D tC; varying vec2 vUv; void main() { gl_FragColor = vec4(texture2D(tC, vUv).rgb, 1.); }"});
    const MF = {a: mk(false), b: mk(true)}, sF = new THREE.Scene(), qF = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), MF.a); sF.add(qF);
    const N = 16, d = new Uint8Array(N * N * N * 4); for (let b = 0; b < N; b++) for (let g = 0; g < N; g++) for (let r = 0; r < N; r++) { const k = ((b * N + g) * N + r) * 4; d[k] = r * 17; d[k + 1] = g * 17; d[k + 2] = b * 17; d[k + 3] = 255; }
    const L3 = new THREE.DataTexture3D(d, N, N, N); L3.format = THREE.RGBAFormat; L3.minFilter = L3.magFilter = THREE.LinearFilter; L3.unpackAlignment = 1; L3.needsUpdate = true; MF.b.uniforms.tL.value = L3;
    const fin = lut => () => { if (!cible2) return D0(); if (!T.c || T.c.width !== canvas.width || T.c.height !== canvas.height) T.c = new THREE.WebGLRenderTarget(canvas.width, canvas.height, {minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter});
      if (LOIN.length) majLoin(); renderer.info.reset(); renderer.autoClear = false; ciel();
      renderer.setRenderTarget(cible); renderer.clear(); if (CIEL.m.visible) renderer.render(CIEL.scene, CIEL.cam); renderer.clearDepth(); renderer.render(scene, camera);
      renderer.setRenderTarget(cible2); renderer.render(POST.scenePetit, POST.cam);
      renderer.setRenderTarget(T.c); renderer.clear(); renderer.render(POST.sceneCopie, POST.cam); heros();
      qF.material = lut ? MF.b : MF.a; qF.material.uniforms.tC.value = T.c.texture; renderer.setRenderTarget(null); renderer.render(sF, POST.cam); };
    V.final = fin(false); V.final_lut = fin(true);
    EN.final = [() => { dessiner = V.final; }, () => { dessiner = D0; }]; EN.final_lut = [() => { dessiner = V.final_lut; }, () => { dessiner = D0; }]; }
  /* (lot 5) dans une page chargée avec ?lut=… : « sans_etal » = ni le monde ni le héros étalonnés (pour comparer au même instant) ; « lut_<nom> » = une
     autre ambiance, en direct (la table remplacée) */
  if (typeof ETAL_U !== "undefined" && ETAL) {
    const H0 = etalHeros; EN.sans_etal = [() => { ETAL_U.uEtalP.value = 0; etalHeros = () => []; }, () => { ETAL_U.uEtalP.value = 1; etalHeros = H0; }];
    const MANUEL = "vec3 etal(vec3 c) { vec3 p = clamp(c, 0., 1.) * 15., f = fract(p); ivec3 a = ivec3(p - f), b = min(a + 1, 15);"
      + " vec3 x00 = mix(texelFetch(uLut, a, 0).rgb, texelFetch(uLut, ivec3(b.x, a.y, a.z), 0).rgb, f.x), x10 = mix(texelFetch(uLut, ivec3(a.x, b.y, a.z), 0).rgb, texelFetch(uLut, ivec3(b.x, b.y, a.z), 0).rgb, f.x),"
      + " x01 = mix(texelFetch(uLut, ivec3(a.x, a.y, b.z), 0).rgb, texelFetch(uLut, ivec3(b.x, a.y, b.z), 0).rgb, f.x), x11 = mix(texelFetch(uLut, ivec3(a.x, b.y, b.z), 0).rgb, texelFetch(uLut, b, 0).rgb, f.x);"
      + " return floor(mix(mix(x00, x10, f.y), mix(x01, x11, f.y), f.z) * 255. + .5) / 255.; }";
    { let fs0 = null; EN.etal_manuel = [() => { fs0 = POST.petit.fragmentShader; POST.petit.fragmentShader = fs0.replace(/vec3 etal\(vec3 c\) \{[^\n]*?\}/, MANUEL); POST.petit.needsUpdate = true; }, () => { POST.petit.fragmentShader = fs0; POST.petit.needsUpdate = true; }]; }
    for (const nom of Object.keys(TABLES_ETAL)) { let t0 = null; EN["lut_" + nom] = [() => { t0 = ETAL_U.uLut.value; ETAL_U.uLut.value = tableEtal(nom); }, () => { ETAL_U.uLut.value = t0; }]; } }
  /* la force de la netteté économique (moteur/rendu.js, NETTETE = "eco") : à 1, à 0 (sans), en direct */
  if (POST.mat.uniforms.uNet) { const f = v => { let v0 = 0; return [() => { v0 = POST.mat.uniforms.uNet.value; POST.mat.uniforms.uNet.value = v; }, () => { POST.mat.uniforms.uNet.value = v0; }]; }; EN.net1 = f(1); EN.net0 = f(0); EN.net03 = f(.3); }
  /* ce que coûte l'écriture de la profondeur du monde sur tout l'écran par la copie agrandie (le héros n'en a besoin que dans son rectangle) :
     « copie_sans_prof » = la même copie sans écrire la profondeur (le héros passe alors devant tout : pour mesurer seulement) */
  if (POST.copie) { let fs0 = null, dt0, dw0, ex0; EN.copie_sans_prof = [() => { fs0 = POST.copie.fragmentShader; dt0 = POST.copie.depthTest; dw0 = POST.copie.depthWrite; ex0 = POST.copie.extensions;
      POST.copie.fragmentShader = fs0.replace(/gl_FragDepthEXT[^;]*;/, ""); POST.copie.depthTest = POST.copie.depthWrite = false; POST.copie.extensions = {}; POST.copie.needsUpdate = true; },
    () => { POST.copie.fragmentShader = fs0; POST.copie.depthTest = dt0; POST.copie.depthWrite = dw0; POST.copie.extensions = ex0; POST.copie.needsUpdate = true; }]; }
  EN.sansciel = [() => { CIEL.m.visible = false; }, () => { CIEL.m.visible = true; }];   // (le ciel a son propre render : avec le MSAA de three.js, une résolution de plus)
  window.__chronos = async (noms, n = 15, tours = 3) => { const px = new Uint8Array(4), fin = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px), r = {};
    for (let k = 0; k < tours; k++) for (const nom of noms) { const E = avec(nom); for (const e of E) e[0]();
      try { dessiner(); dessiner(); fin(); await new Promise(z => setTimeout(z, 200)); fin(); const a = performance.now(); for (let i = 0; i < n; i++) dessiner(); fin(); (r[nom] = r[nom] || []).push(+((performance.now() - a) / n).toFixed(2)); }
      finally { for (const e of E.slice().reverse()) e[1](); } await new Promise(z => setTimeout(z, 300)); }
    return r; };
  window.__essai = async (nom, s = 8) => { const e = EN[nom]; if (e) e[0](); else dessiner = V[nom]; try { await new Promise(r => setTimeout(r, 1500)); return await __images(s); } finally { if (e) e[1](); else dessiner = D0; } };
  /* l'image du jeu (sans le HUD) telle que la carte graphique la dessine, en PNG : on redessine dans la même tâche, donc elle est bien là */
  window.__capture = (nom, pos) => { if (pos !== undefined) { __aller(pos); window.__image(); } if (nom) EN[nom][0](); window.__image(); dessiner(); const u = canvas.toDataURL("image/png"); if (nom) EN[nom][1](); return u; };
  window.__variante = nom => { EN[nom][0](); return nom; };   // allumer une variante (pour une capture d'écran) ; __varianteFin(nom) la remet
  window.__varianteFin = nom => { EN[nom][1](); return nom; };
  window.__essais = async (noms, s = 8, tours = 2) => { const r = {}; for (let k = 0; k < tours; k++) for (const n of noms) (r[n] = r[n] || []).push((await __essai(n, s)).ips); return r; };
  /* le long du circuit, tous les pas mètres : les dessins et les sommets de chaque sorte (une image chacun, caméra posée) */
  window.__parcours = async (pas = 50) => {
    const L = [], tot = {};
    for (let s = 0; s < LONG; s += pas) { __aller(s); await new Promise(r => setTimeout(r, 120)); window.__image();
      const c = {}, o = renderer.renderBufferDirect;
      renderer.renderBufferDirect = function (cam, sc, geo, mat, obj) { const k = obj.name || obj.type, n = geo.index ? geo.index.count : geo.attributes.position ? geo.attributes.position.count : 0; c[k] = (c[k] || 0) + n; return o.apply(this, arguments); };
      try { dessiner(); } finally { renderer.renderBufferDirect = o; }
      const som = Object.values(c).reduce((a, b) => a + b, 0); L.push([s, renderer.info.render.calls, Math.round(som / 1000)]); for (const k in c) tot[k] = (tot[k] || 0) + c[k]; }
    const n = L.length; return {points: L.map(x => x.join(":")).join(" "), sommets_moy_k: Math.round(L.reduce((a, x) => a + x[2], 0) / n), par_k: Object.entries(tot).sort((a, b) => b[1] - a[1]).map(([k, v]) => k + " " + Math.round(v / n / 1000))};
  };
  /* le gain possible de « ce qu'on ne voit pas n'existe pas » à l'endroit où l'on est : quels morceaux du monde, dans le champ, sont entièrement
     cachés derrière d'autres (une requête d'occlusion de la carte graphique par morceau, après une image normale) ; puis l'essai sans eux */
  const CACHES = [];
  window.__occlusion = async () => {
    const g2 = gl, fixe = /^(terrain|rives|cratere|decor|decor-abri|decor-net|foret|plan|plan-loin|plan-mur|plan-herbe|eau|piste|bande|ponts|tunnels)$/, L = [], fr = new THREE.Frustum(), pm = new THREE.Matrix4(), sp = new THREE.Sphere();
    camera.updateMatrixWorld(); pm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); fr.setFromProjectionMatrix(pm);
    scene.traverse(o => { if (o.isMesh && fixe.test(o.name) && o.visible && o.parent === scene) { if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); sp.copy(o.geometry.boundingSphere).applyMatrix4(o.matrixWorld); if (fr.intersectsSphere(sp)) L.push(o); } });
    const test = new THREE.MeshBasicMaterial({colorWrite: false, depthWrite: false, side: THREE.DoubleSide}), Q = [];
    renderer.autoClear = false; renderer.setRenderTarget(cible); renderer.clear(); renderer.render(scene, camera);
    for (const o of L) { const m0 = o.material, q = g2.createQuery(); o.material = test; g2.beginQuery(g2.ANY_SAMPLES_PASSED_CONSERVATIVE, q); renderer.render(o, camera); g2.endQuery(g2.ANY_SAMPLES_PASSED_CONSERVATIVE); o.material = m0; Q.push([o, q]); }
    renderer.setRenderTarget(null);
    for (let k = 0; k < 100 && !Q.every(([, q]) => g2.getQueryParameter(q, g2.QUERY_RESULT_AVAILABLE)); k++) await new Promise(r => setTimeout(r, 30));
    CACHES.length = 0; let sv = 0, st = 0;
    for (const [o, q] of Q) { const n = o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count; st += n; if (!g2.getQueryParameter(q, g2.QUERY_RESULT)) { CACHES.push(o); sv += n; } g2.deleteQuery(q); }
    return {dans_le_champ: L.length, caches: CACHES.length, sommets_dans_le_champ_k: Math.round(st / 1000), sommets_caches_k: Math.round(sv / 1000), par: CACHES.reduce((a, o) => (a[o.name] = (a[o.name] || 0) + 1, a), {})};
  };
  EN.sans_caches = [() => { for (const o of CACHES) o.visible = false; }, () => { for (const o of CACHES) o.visible = true; }];
  /* (2/12, phase 1 du plan graphique) l'ordre des triangles du monde immobile : combien de coins la carte graphique recalcule pour chaque
     triangle (ACMR : un cache de sommets « premier entré, premier sorti » de t places ; 0,5 au mieux sur une grille, 3 sans aucun partage),
     et l'éparpillement des sommets (ATVR : sommets portés / sommets utilisés, 1 = aucun trou) ; par sorte de maillage */
  window.__acmr = (tailles = [16, 32]) => {
    const fixe = /^(terrain|rives|cratere|decor|decor-abri|decor-net|foret|plan|plan-loin|plan-mur|plan-herbe|eau|piste|bande|mer|ponts|tunnels|sol-route)$/, vus = new Set(), par = {}, tot = {tri: 0, som: 0};
    scene.traverse(o => { if (!o.isMesh || !fixe.test(o.name) || !o.geometry.index || vus.has(o.geometry)) return; vus.add(o.geometry);
      const I = o.geometry.index.array, n = o.geometry.attributes.position.count, e = par[o.name] || (par[o.name] = {tri: 0, som: 0, m: tailles.map(() => 0)});
      e.tri += I.length / 3; e.som += n; tot.tri += I.length / 3; tot.som += n;
      tailles.forEach((t, k) => { const pos = new Int32Array(n).fill(-1e9); let tic = 0, miss = 0; for (let i = 0; i < I.length; i++) { const v = I[i]; if (tic - pos[v] > t) { miss++; pos[v] = tic++; } } e.m[k] += miss; }); });
    const r = {}; for (const [k, e] of Object.entries(par)) r[k] = {tri_k: Math.round(e.tri / 1000), som_k: Math.round(e.som / 1000), acmr: e.m.map(m => +(m / e.tri).toFixed(3))};
    const m = tailles.map((_, k) => Object.values(par).reduce((a, e) => a + e.m[k], 0));
    return {triangles_k: Math.round(tot.tri / 1000), sommets_k: Math.round(tot.som / 1000), acmr: m.map(x => +(x / tot.tri).toFixed(3)), par: r};
  };
  /* (2/12) comparer des images d'un chargement à l'autre (une variante qui ne se change qu'en rechargeant la page, comme ?ordre=0|1) :
     __garder("avant", [8, 300]) range les images de ces positions dans la mémoire du navigateur (IndexedDB) ; après rechargement,
     __ecarts("avant", [8, 300]) dit pour chacune combien de pixels diffèrent, de combien au plus, et où (le rectangle qui les contient) */
  const base = () => new Promise((ok, ko) => { const q = indexedDB.open("essais", 1); q.onupgradeneeded = () => q.result.createObjectStore("img"); q.onsuccess = () => ok(q.result); q.onerror = ko; });
  const pixels = url => new Promise(ok => { const im = new Image(); im.onload = () => { const c = document.createElement("canvas"); c.width = im.width; c.height = im.height; const x = c.getContext("2d"); x.drawImage(im, 0, 0); ok(x.getImageData(0, 0, im.width, im.height)); }; im.src = url; });
  const bouge = /^(particules|pluie|halos|gouttes|voiture-roule|neige)/;   // ce qui bouge même figé (l'horloge du navigateur) : caché le temps de la prise
  // la caméra ne se pose jamais exactement au même endroit d'un chargement à l'autre (elle glisse vers sa place) : la place de la caméra est gardée
  // avec l'image et remise telle quelle pour la comparaison (sinon un dixième de pixel de décalage change tout le grain)
  const prise = async (p, nom, cam) => { __capture(nom || null, p); await new Promise(z => setTimeout(z, 1500));
    const L = []; scene.traverse(o => { if (o.visible && (bouge.test(o.name || "") || o.isPoints)) { L.push(o); o.visible = false; } });
    if (nom) EN[nom][0]();
    try { window.__image(); for (const o of (window.__sansHeros ? herosAPart() : [])) if (o.visible) { L.push(o); o.visible = false; }   // (__sansHeros = true : le monde seul ; la pose du cycliste suit l'horloge)
      if (cam) { camera.position.fromArray(cam[0]); camera.quaternion.fromArray(cam[1]); camera.fov = cam[2]; camera.updateProjectionMatrix(); camera.updateMatrixWorld(true); }
      const c = [camera.position.toArray(), camera.quaternion.toArray(), camera.fov]; dessiner(); return {u: canvas.toDataURL("image/png"), cam: c}; }
    finally { if (nom) EN[nom][1](); for (const o of L) o.visible = true; } };
  window.__garder = async (cle, pos = [8], variante) => { const db = await base();
    for (const p of pos) { const u = await prise(p, variante); await new Promise(ok => { const t = db.transaction("img", "readwrite"); t.objectStore("img").put(u, cle + ":" + p); t.oncomplete = ok; }); }
    return pos.length + " images gardées"; };
  window.__ecarts = async (cle, pos = [8], variante, garderDiff) => { const db = await base(), r = {};
    for (const p of pos) { const g0 = await new Promise(ok => { const q = db.transaction("img").objectStore("img").get(cle + ":" + p); q.onsuccess = () => ok(q.result); });
      if (!g0 || !g0.u) { r[p] = "pas d'image gardée"; continue; }
      const A = await pixels(g0.u), B = await pixels((await prise(p, variante, g0.cam)).u); if (A.width !== B.width || A.height !== B.height) { r[p] = "tailles différentes"; continue; }
      let n = 0, gros = 0, max = 0, x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1; const W = A.width;
      for (let i = 0; i < A.data.length; i += 4) { const d = Math.max(Math.abs(A.data[i] - B.data[i]), Math.abs(A.data[i + 1] - B.data[i + 1]), Math.abs(A.data[i + 2] - B.data[i + 2]));
        if (d) { n++; if (d > 3) gros++; max = Math.max(max, d); const x = (i >> 2) % W, y = ((i >> 2) / W) | 0; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } }
      r[p] = n ? {pixels: n, plus_de_3: gros, pct: +(n / (A.data.length / 4) * 100).toFixed(3), max, zone: [x0, y0, x1, y1]} : "identique";
      if (garderDiff && n) {   // l'écart montré par-dessus le jeu (rouge = différent ; le reste assombri) ; un toucher le retire
        const c = document.createElement("canvas"); c.width = W; c.height = A.height; const x = c.getContext("2d"), D = x.createImageData(W, A.height);
        for (let i = 0; i < A.data.length; i += 4) { const d = A.data[i] !== B.data[i] || A.data[i + 1] !== B.data[i + 1] || A.data[i + 2] !== B.data[i + 2]; D.data[i] = d ? 255 : B.data[i] * .35; D.data[i + 1] = d ? 0 : B.data[i + 1] * .35; D.data[i + 2] = d ? 0 : B.data[i + 2] * .35; D.data[i + 3] = 255; }
        x.putImageData(D, 0, 0); const el = document.createElement("img"); el.src = c.toDataURL(); el.style.cssText = "position:fixed;inset:0;width:100vw;height:100vh;z-index:99999"; el.onpointerdown = () => el.remove(); document.body.appendChild(el); } }
    return r; };
  window.__images = (s = 10) => new Promise(ok => {
    const B = boucle, cpu = [], ecarts = []; let der = 0;
    boucle = function (now) { const a = performance.now(); B(now); const d = performance.now() - a; if (d > .5) { cpu.push(d); if (der) ecarts.push(now - der); der = now; } };
    setTimeout(() => { boucle = B; const st = L => { const x = L.slice().sort((p, q) => p - q), m = x.reduce((p, q) => p + q, 0) / Math.max(1, x.length); return {moy: +m.toFixed(1), med: +(x[x.length >> 1] || 0).toFixed(1), p90: +(x[Math.floor(x.length * .9)] || 0).toFixed(1)}; };
      ok({images: cpu.length, ips: +(cpu.length / s).toFixed(1), cpu_ms: st(cpu), ecart_ms: st(ecarts)}); }, s * 1000);
  });
  return "instruments prêts";
})();
