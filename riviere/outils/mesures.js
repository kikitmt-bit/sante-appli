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
  window.__images = (s = 10) => new Promise(ok => {
    const B = boucle, cpu = [], ecarts = []; let der = 0;
    boucle = function (now) { const a = performance.now(); B(now); const d = performance.now() - a; if (d > .5) { cpu.push(d); if (der) ecarts.push(now - der); der = now; } };
    setTimeout(() => { boucle = B; const st = L => { const x = L.slice().sort((p, q) => p - q), m = x.reduce((p, q) => p + q, 0) / Math.max(1, x.length); return {moy: +m.toFixed(1), med: +(x[x.length >> 1] || 0).toFixed(1), p90: +(x[Math.floor(x.length * .9)] || 0).toFixed(1)}; };
      ok({images: cpu.length, ips: +(cpu.length / s).toFixed(1), cpu_ms: st(cpu), ecart_ms: st(ecarts)}); }, s * 1000);
  });
  return "instruments prêts";
})();
