/* ============ (8/12, Pathetico monde, phase 1, étape 4) l'eau du vélo « en aplats », celle de la scène d'essai choisie par Kiki ============ */
// Seulement avec la lumière cuite (rendu.js : GA). Trois tons nets : le fond, le reflet du ciel au loin (une limite franche qui ondule avec les rides),
// les rides claires qui suivent le courant (le long de la rivière : aSU) ; l'ombre de la berge d'un trait ; le soleil en éclats découpés par les rides.
// Bords nets lissés sur un pixel (aa() : fwidth ; jamais smoothstep(0., 0., x), indéfini). Les rides et les éclats s'effacent au loin (sinon ils
// fourmilleraient). Aucun sinus, rien au hasard d'une image à l'autre : les rides glissent doucement avec le temps. Les couleurs sont celles de la
// scène d'essai pour l'eau de la région ; une autre eau (un marais) garde son écart à celle-ci. On garde l'écume des rapides et des chutes ;
// pas de sillage ni de ronds (personne ne rame à vélo), pas de pluie (il fait toujours beau quand la lumière est cuite).
if (GA) {
  const v3 = c => ({value: new THREE.Vector3(...c)});
  const EAU_GA_U = {uEauP: v3(GA.eau[0]), uEauL: v3(GA.eau[1]), uCielBa: v3(GA.ciel[1]), uRef1: v3(hex(BIOME.eau.c1)), uRef2: v3(hex(BIOME.eau.c2))};
  /* (9/12, phase 1, étape 2) l'étalonnage de l'eau, calculé une fois par sommet sur ses quelques tons (le fond, le reflet du ciel au loin, les rides,
     l'éclat du soleil, l'écume, la brume) au lieu d'une fois par pixel sur la couleur finale : le pixel ne fait plus que les mêler (en aplats, il ne
     montre presque que ces tons purs : l'écart avec l'étalonnage au pixel n'apparaît que sur les bords lissés et l'ombre de la berge). Sur le vélo,
     l'étalonnage au pixel de l'eau coûtait ~2,3 ms là où elle remplit l'écran. ?eau_etal=pixel : l'ancienne façon. */
  const EAU_SOMMET = !!(GA.etal) && PARAMS.get("eau_etal") !== "pixel";
  const VS = EAU_SOMMET ? `uniform vec3 uEauP, uEauL, uCielBa, uRef1, uRef2, uC1, uC2, uClair, uEcume, uTeinte, uLueurB, uBrume, uSolB; uniform float uLuit, uSombre, uLK;
    varying vec3 vTF, vTL, vTC, vTS, vTE, vTK, vBr;
    ${BRUME_DIR_GLSL}
    ${ETAL_GA_GLSL}
    ${VIG_SOMMET_GLSL}
    ` + PISTE_VS.replace(/gl_Position = projectionMatrix \* mv; }\s*$/, `
    #ifdef PARSOMMET
      vec3 C1 = aC1, C2 = aC2, CL = aCl, EC = aEcu; float LU = aLuit;
    #else
      vec3 C1 = uC1, C2 = uC2, CL = uClair, EC = uEcume; float LU = uLuit;
    #endif
      vec3 P = uEauP * clamp(C1 / max(uRef1, vec3(.02)), .5, 1.6), L = uEauL * clamp(C2 / max(uRef2, vec3(.02)), .5, 1.6), R = mix(L, uCielBa, .55), cl = mix(R, vec3(1.), .2);
      vec3 k = mix(uSombre * uTeinte, vec3(1.), LU); gl_Position = projectionMatrix * mv; float vg = vigSommet(gl_Position);
      vTF = etalGA(mix(P, R, .2) * k) * vg; vTL = etalGA(mix(P, R, .48) * k) * vg; vTC = etalGA(cl * k) * vg; vTS = etalGA(mix(cl, uLueurB, .45) * k) * vg;
      vTE = etalGA(EC * k) * vg; vTK = etalGA(CL * k) * vg; vBr = etalGA(brumeDir(w.xyz - cameraPosition)) * vg; }`) : null;
  /* (9/12, phase 1, alléger) les rides : leurs deux bruits doux (16 hasards par pixel) lus dans une seule image cuite au chargement (512 × 512,
     64 cases de rides, la 2e couche à 2,25 fois la 1re au lieu de 2,3 pour que l'image se répète sans couture ; ses réductions effacent les rides au
     loin au lieu de les laisser fourmiller) ; et un seul fwidth sur quatre valeurs au lieu de quatre. ?eau_bruit=calcul : l'ancienne façon. */
  const EAU_TEX = PARAMS.get("eau_bruit") !== "calcul";
  if (EAU_TEX) { const N = 512, C = 8, d = new Uint8Array(N * N), h = (x, y, P) => { let n = Math.imul(((x % P) + P) % P, 374761393) + Math.imul(((y % P) + P) % P + 977 * P, 668265263);
      n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
    const vn = (x, y, P) => { const xi = Math.floor(x), yi = Math.floor(y); let fx = x - xi, fy = y - yi; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
      const a = h(xi, yi, P), b = h(xi + 1, yi, P), c = h(xi, yi + 1, P), e = h(xi + 1, yi + 1, P); return a + (b - a) * fx + (c - a) * fy + (a - b - c + e) * fx * fy; };
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const u = (i + .5) / C, v = (j + .5) / C;
      d[j * N + i] = Math.round(255 * (vn(u, v, 64) * .6 + vn(u * 2.25 + 7.1, v * 2.25 + 7.1, 144) * .4)); }
    const T = new THREE.DataTexture(d, N, N, THREE.LuminanceFormat, THREE.UnsignedByteType); T.wrapS = T.wrapT = THREE.RepeatWrapping;
    T.magFilter = THREE.LinearFilter; T.minFilter = THREE.LinearMipmapLinearFilter; T.generateMipmaps = true; T.needsUpdate = true; EAU_GA_U.uEauN = {value: T}; }
  const AA = EAU_TEX ? "aaW" : "aa";
  const FS = `${EAU_TEX ? "uniform sampler2D uEauN;" : ""} ${EFFETS.eau ? "varying vec3 vFlot;" : ""} ${ABRI_PISTE ? "varying float vAbri;" : ""} ${EAU_SOMMET ? "varying vec3 vTF, vTL, vTC, vTS, vTE, vTK, vBr;" : ""}
  uniform float uT, uB0, uB1, uSombre, uLuit, uLK; uniform vec3 uC1, uC2, uClair, uEcume, uBrume, uTeinte, uSolB, uLueurB, uEauP, uEauL, uCielBa, uRef1, uRef2;
  varying vec3 vW; varying float vZ, vBord, vPente, vVoie; varying vec2 vSU, vEc;
  #ifdef PARSOMMET
  varying vec3 vC1, vC2, vCl, vRe, vEcu; varying float vLuit;
  #endif
  ${H21_GLSL}
  float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h21(i), h21(i + vec2(1., 0.)), f.x), mix(h21(i + vec2(0., 1.)), h21(i + 1.), f.x), f.y); }
  float aa(float k) { return clamp(k / max(fwidth(k), 1e-4) * .5 + .5, 0., 1.); }
  float aaW(float k, float w) { return clamp(k / max(w, 1e-4) * .5 + .5, 0., 1.); }
  ${BRUME_DIR_GLSL}
  void main() {
  #ifdef PARSOMMET
    vec3 C1 = vC1, C2 = vC2, CL = vCl, EC = vEcu; float LU = vLuit;
  #else
    vec3 C1 = uC1, C2 = uC2, CL = uClair, EC = uEcume; float LU = uLuit;
  #endif
    ${EAU_SOMMET ? "" : "vec3 P = uEauP * clamp(C1 / max(uRef1, vec3(.02)), .5, 1.6), L = uEauL * clamp(C2 / max(uRef2, vec3(.02)), .5, 1.6);"}
    vec3 d = normalize(vW - cameraPosition);
    float lo = 1. - smoothstep(30., 260., vZ);
  #ifdef MER
    vec2 q = vW.xz * vec2(.22, .55) + vec2(uT * .35, 0.);
  #else
    vec2 q = vec2(vSU.x * .22 - uT * .35, vSU.y * .55);
  #endif
    float rr = ${EAU_TEX ? "texture2D(uEauN, q * .015625).r" : "vn(q) * .6 + vn(q * 2.3 + 7.1) * .4"} - .5, r = rr * lo;
    float fr = pow(1. - max(-d.y, 0.), 4.) * .8;
    vec3 rf = reflect(d, normalize(vec3(r * .35, 1., r * .2))); float s = max(dot(rf, uSolB), 0.), s40 = pow(s, 40.);
    ${EAU_TEX ? `vec4 W = fwidth(vec4(rr, fr, s40, ${PARAMS.get("eau_bruit") === "x" ? "0." : "vBord"}));` : ""}
    ${EAU_SOMMET ? "vec3 fond = vTF, loin = vTL, clair = vTC, sol = vTS; EC = vTE; CL = vTK;" : "vec3 R = mix(L, uCielBa, .55), fond = mix(P, R, .2), loin = mix(P, R, .48), clair = mix(R, vec3(1.), .2), sol = mix(clair, uLueurB, .45);"}
    vec3 c = mix(fond, loin, ${AA}(fr + rr * .15 - .55${EAU_TEX ? ", W.y + .15 * W.x" : ""}));
    c = mix(c, clair, ${AA}(rr - .2${EAU_TEX ? ", W.x" : ""}) * lo * .8);
  #ifndef MER
    if ((vSU.y < 0. ? vEc.x : vEc.y) > .5) c *= mix(.74, 1., ${AA}(vBord - 2.8 + rr * 1.6${EAU_TEX ? ", W.w + 1.6 * W.x" : ""}));   // le long d'une vraie berge : son ombre, d'un trait
  #endif
    ${ABRI_PISTE ? "float dehors = 1. - vAbri;" : "float dehors = 1.;"}
    c = mix(c, sol, ${AA}(s40 + rr * .9 * lo - .62${EAU_TEX ? ", W.z + .9 * lo * W.x" : ""}) * dehors);
    float raide = abs(vPente), rap = smoothstep(.02, .11, raide);
    if (rap > 0.) { float sens = vPente < 0. ? 1. : -1.;   // l'eau qui dévale : des traits d'écume qui filent vers le bas de la pente
      vec2 r2 = vec2(vSU.x * .9 - sens * uT * 4.5, vSU.y * 4.6), k = floor(r2); r2.x += h21(vec2(k.y, 7.)); k = floor(r2);
      if (h21(k) < rap * .26 && fract(r2.x) < .45 + .5 * h21(k + 3.) && fract(r2.y) > .2) c = mix(c, EC, .5 + .35 * h21(k + 9.));
      float chute = smoothstep(.3, .7, raide);
      if (chute > 0.) { vec2 t = floor(vec2(vSU.y * 3.5, vSU.x * .6 - sens * uT * 9.)); c = mix(c, mix(CL, EC, step(.4, h21(t))), chute); } }
    ${PARAMS.get("monde") === "bd" ? "c = dot(c, vec3(.3, .59, .11)) > .6 ? vec3(" + styleMonde().eau.rides.map(v => v.toFixed(3)) + ") : vec3(" + styleMonde().eau.fond.map(v => v.toFixed(3)) + ");   /* (?monde=bd, les images de ChatGPT) l'eau bleu ardoise, ses rides en un seul ton plus clair */" : ""}
    ${EAU_SOMMET ? "gl_FragColor = vec4(mix(c, vBr, smoothstep(uB0, uB1, vZ) * (1. - .5 * LU)), 1.); }" : `c *= mix(uSombre * uTeinte, vec3(1.), LU);
    gl_FragColor = vec4(mix(c, brumeDir(vW - cameraPosition), smoothstep(uB0, uB1, vZ) * (1. - .5 * LU)), 1.); }`}`;
  const eaux = new Set([MAT_EAU, MAT_MER, MAT_EAUX]);
  for (const e of Object.values(SURFACES)) if (e && e.liquide && e.materiau && e.materiau.isShaderMaterial) eaux.add(e.materiau);
  for (const m of eaux) { Object.assign(m.uniforms, EAU_GA_U); m.fragmentShader = FS; if (VS) { m.vertexShader = VS; m.userData.etal = true; } m.extensions = Object.assign({}, m.extensions, {derivatives: true}); m.needsUpdate = true; }
}
