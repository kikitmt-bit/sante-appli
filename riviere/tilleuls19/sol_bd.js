/* ============ Bulle B : un seul coup de crayon (étape 3, 22/12) ============ */
// Les arbres et le cycliste sont dessinés en trois tons francs, au bord net ; le sol était peint en dégradés flous. Ici le sol suit la même règle :
// trois tons (à l'ombre, moyen, au soleil) et des ombres d'arbres au bord net. L'image du sol (un point tous les 50 cm) ne porte plus des couleurs
// mais trois mesures douces : R = la clarté du relief, V = la distance au bord d'une ombre, B = l'altitude (l'herbe blondit). La carte graphique
// tranche elle-même, au pixel (SOL_BD_GLSL, cuisson.js) : le bord reste net à toute distance, avec une seule lecture d'image, comme avant.
//   preparerSolBD()     l'image, neutre, avant la cuisson (col20.js, peindreCol20)
//   releverSol()        la hauteur du sol vraiment dessiné (les triangles), pour poser les objets : hauteur() s'en écarte jusqu'à 30 cm (solY)
//   clarteBD()          le relief → la clarté ; ombreBD, ombreRonde : une ombre de plus ; terminerSolBD() : tout dans l'image
//   plancheBD(atlas)    la planche des feuillages, de la même façon : un ton (0, ½, 1) et une découpe, tranchés au pixel (col20.js, batch)
const SOL_BD = {N: 1024, x0: -64, z0: -384, tex: null, data: null, H: null, E: null, v: null, om: null, ms: 0,
  // la feuille de style : par quoi la couleur de l'herbe est multipliée à l'ombre, au milieu, au soleil ; « arbre » : la route à l'ombre d'un arbre (l'herbe, elle, y prend simplement son ton d'ombre)
  tons: [[.53, .75, 1.02], [.785, .93, .92], [1.0, 1.085, .93]], blond: [1.075, .995, .93], arbre: [.68, .755, .95], seuils: [-.15, .115]};
const _solBDi = (x, z) => { const S = SOL_BD, N = S.N; return clamp(Math.floor((x - S.x0) * 2), 0, N - 1) + N * clamp(Math.floor((z - S.z0) * 2), 0, N - 1); };
/* Le sol au pixel : deux lectures d'image, trois seuils, deux additions. Tout le reste (les trois tons multipliés par la couleur du sommet, le blond des
   hauteurs, les deux brumes) est fait au sommet, SOL_BD_VS : vC0 à l'ombre d'un arbre, + vC1 dès le ton du milieu, + vC2 au soleil. Mesuré le 22/12 :
   fait au pixel, il coûtait 1,25 ms par image sur le PC. Le grain s'arrête à 42 m, avant les brumes : l'image est la même. */
const SOL_BD_VAR = "varying vec3 vC0, vC1, vC2; varying vec4 vUS; varying float vDep;";
const _gl3 = a => `vec3(${a.map(n => n.toFixed(4)).join(",")})`, _ecart3 = (a, b) => _gl3(a.map((n, i) => n - b[i]));
const SOL_BD_VS = (seuils, parts) => { const T = SOL_BD.tons, [s0, s1, s2] = seuils, [p0, p1, p2] = parts; return `
  #ifdef TILLEULS
    { vec2 bo = vec2(256.) - abs(w.xz + vec2(-192., 128.)); vec3 te = vS * mix(vec3(1.), ${_gl3(SOL_BD.blond)}, vAcces * smoothstep(16., 46., w.y) * smoothstep(0., 15., min(bo.x, bo.y)));
      vec3 pa = clamp((vF - ${_gl3([s0, s1, s2])}) / ${_gl3([s1 - s0, s2 - s1, 1 - s2])}, 0., 1.); float b1 = .22 * smoothstep(52., 228., -mv.z), b2 = dot(pa * pa * (3. - 2. * pa), ${_gl3([p0, p1 - p0, p2 - p1])}), r = (1. - b1) * (1. - b2);
      vC0 = mix(mix(te * mix(${_gl3(SOL_BD.arbre)}, ${_gl3(T[0])}, vAcces), vec3(.56,.665,.76), b1), vBr, b2);
      vC1 = te * r * mix(${_ecart3([1, 1, 1], SOL_BD.arbre)}, ${_ecart3(T[1], T[0])}, vAcces); vC2 = te * r * vAcces * ${_ecart3(T[2], T[1])};
      vUS = vec4((w.xz + vec2(64., 384.)) / 512., w.xz * .27); vDep = -mv.z; }
  #endif
`; };
const SOL_BD_GLSL = grain => `   { vec2 k = texture2D(uChemins18, vUS.xy).rg, l = max(fwidth(k), vec2(.003)); vec3 n = clamp((k.rrg - vec3(.2, .8, .5)) / l.xxy + vec3(99.5 - 99. * vAcces, .5, .5), 0., 1.); n.xy *= 1. - n.z;
     c = vC0 + n.x * vC1 + n.y * vC2;${grain ? `
     vec2 g = (texture2D(uDetailSol, vUS.zw, vAcces * .45).rg - .5) * clamp(1.7 - .04 * vDep, 0., 1.); c *= 1. + mix(vec3(g.r * uForceSol.x), g.g * uForceSol.y * vec3(1., .8, .3), vAcces);` : ""} }
`;
function preparerSolBD() {
  const S = SOL_BD, n = S.N * S.N; S.data = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { S.data[i * 4] = 128; S.data[i * 4 + 3] = 255; }
  S.om = new Float32Array(n).fill(-9); const t = S.tex = new THREE.DataTexture(S.data, S.N, S.N, THREE.RGBAFormat); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; CUIT_U.uChemins18.value = t;
}
/* les triangles du sol, posés dans une grille de 50 cm : le plus haut gagne. E : la distance au bord de la chaussée (jusqu'à 14 m), I : le mètre du
   parcours le plus proche */
function releverSol() {
  const t0 = performance.now(), S = SOL_BD, N = S.N, H = S.H = new Float32Array(N * N).fill(-1e3), a = new THREE.Vector3();
  scene.traverse(o => { if (!o.isMesh || !/^(terrain|plan|plan-herbe)$/.test(o.name)) return; const A = o.geometry.attributes.position, J = o.geometry.index ? o.geometry.index.array : null, m = J ? J.length : A.count, P = new Float32Array(A.count * 3);
    for (let i = 0; i < A.count; i++) { a.fromBufferAttribute(A, i).applyMatrix4(o.matrixWorld); P[i * 3] = (a.x - S.x0) * 2; P[i * 3 + 1] = a.y; P[i * 3 + 2] = (a.z - S.z0) * 2; }
    for (let t = 0; t < m; t += 3) { const p = (J ? J[t] : t) * 3, q = (J ? J[t + 1] : t + 1) * 3, r = (J ? J[t + 2] : t + 2) * 3, x1 = P[p], z1 = P[p + 2], x2 = P[q], z2 = P[q + 2], x3 = P[r], z3 = P[r + 2], d = (z2 - z3) * (x1 - x3) + (x3 - x2) * (z1 - z3); if (Math.abs(d) < 1e-6) continue;
      const i0 = Math.max(0, Math.ceil(Math.min(x1, x2, x3) - 1e-3)), i1 = Math.min(N - 1, Math.floor(Math.max(x1, x2, x3) + 1e-3)), j0 = Math.max(0, Math.ceil(Math.min(z1, z2, z3) - 1e-3)), j1 = Math.min(N - 1, Math.floor(Math.max(z1, z2, z3) + 1e-3));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const u = ((z2 - z3) * (i - x3) + (x3 - x2) * (j - z3)) / d, v = ((z3 - z1) * (i - x3) + (x1 - x3) * (j - z3)) / d; if (u < -1e-3 || v < -1e-3 || u + v > 1.001) continue; const y = u * P[p + 1] + v * P[q + 1] + (1 - u - v) * P[r + 1], k = j * N + i; if (y > H[k]) H[k] = y; } } });
  for (let k = 0; k < N * N; k++) if (H[k] < -999) H[k] = hauteur(S.x0 + k % N / 2, S.z0 + Math.floor(k / N) / 2);
  const E = S.E = new Float32Array(N * N).fill(99), I = S.I = new Int16Array(N * N);
  for (let i = 0; i < PISTE.X.length; i++) { const x = (PISTE.X[i] - PISTE.CH[i] - S.x0) * 2, z = (PISTE.Z[i] - PISTE.SH[i] - S.z0) * 2; for (let j = Math.max(0, Math.ceil(z - 32)); j <= Math.min(N - 1, z + 32); j++) for (let l = Math.max(0, Math.ceil(x - 32)); l <= Math.min(N - 1, x + 32); l++) { const e = Math.sqrt((l - x) ** 2 + (j - z) ** 2) / 2 - 2.1, k = j * N + l; if (e < E[k]) { E[k] = e; I[k] = i; } } }
  S.ms += performance.now() - t0;
}
function solY(x, z) { const S = SOL_BD, N = S.N; if (x < S.x0 || z < S.z0 || x > S.x0 + 511 || z > S.z0 + 511) return hauteur(x, z); const u = clamp((x - S.x0) * 2, 0, N - 1.001), w = clamp((z - S.z0) * 2, 0, N - 1.001), i = Math.floor(u), j = Math.floor(w), a = u - i, b = w - j, k = j * N + i, H = S.H; return lerp(lerp(H[k], H[k + 1], a), lerp(H[k + N], H[k + N + 1], a), b); }
const bordRoute = (x, z) => SOL_BD.E[_solBDi(x, z)];
/* moyenne glissante de large 2r+1, dans les deux sens */
function flouter(A, N, r) { const B = new Float32Array(N * N), L = 2 * r + 1; for (let s = 0; s < 2; s++) { const S = s ? B : A, D = s ? A : B; for (let j = 0; j < N; j++) { let m = 0; for (let i = -r; i <= r; i++) m += S[j * N + clamp(i, 0, N - 1)]; for (let i = 0; i < N; i++) { D[i * N + j] = m / L; m += S[j * N + Math.min(N - 1, i + r + 1)] - S[j * N + Math.max(0, i - r)]; } } } return A; }
/* La lumière vient de l'ouest-sud-ouest, comme les ombres des arbres : une pente tournée vers elle est claire, une pente qui lui tourne le dos est à
   l'ombre, le plat est moyen. Le relief est lu large (des pans, pas des bosses), plus la coupe du fossé et du talus au bord de la route. */
function clarteBD() {
  const t0 = performance.now(), S = SOL_BD, N = S.N, M = 257, G = new Float32Array(M * M), V = new Float32Array(M * M);
  for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) G[j * M + i] = S.H[Math.min(N - 1, j * 4) * N + Math.min(N - 1, i * 4)];
  flouter(G, M, 1); flouter(G, M, 2); const g = (i, j) => G[clamp(j, 0, M - 1) * M + clamp(i, 0, M - 1)];
  for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) { const dx = (g(i + 3, j) - g(i - 3, j)) / 12, dz = (g(i, j + 3) - g(i, j - 3)) / 12, creux = g(i, j) - .25 * (g(i + 6, j) + g(i - 6, j) + g(i, j + 6) + g(i, j - 6));
    V[j * M + i] = (dx * .85 - dz * .53) / Math.sqrt(1 + dx * dx + dz * dz) + .045 * clamp(creux, -3, 3) - .1 * lisse(.45, .8, Math.hypot(dx, dz)); }
  flouter(V, M, 1); const v = S.v = new Float32Array(N * N);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const u = i / 4, w = j / 4, a = Math.floor(u), b = Math.floor(w), k = b * M + a; v[j * N + i] = lerp(lerp(V[k], V[k + 1], u - a), lerp(V[k + M], V[k + M + 1], u - a), w - b); }
  flouter(v, N, 4); flouter(v, N, 4);
  // le fossé et le talus : leur coupe exacte (col20.js, coupeBord), pas les triangles, dont la grille d'un mètre faisait des dents de scie
  const l = new Float32Array(N * N); for (let k = 0; k < N * N; k++) { const e = S.E[k]; if (e < -.6 || e > 7.5) continue; const x = S.x0 + (k % N) / 2, z = S.z0 + Math.floor(k / N) / 2, i = S.I[k], sd = (x - PISTE.X[i]) * PISTE.CH[i] + (z - PISTE.Z[i]) * PISTE.SH[i] + 1 > 0 ? 1 : -1;
    const p = (ZONE.coupeBord(x, z, e + .2) - ZONE.coupeBord(x, z, e - .2)) / .4, face = sd * (PISTE.CH[i] * .85 - PISTE.SH[i] * .53); l[k] = 1.25 * p * face / Math.sqrt(1 + p * p); }
  flouter(l, N, 1); for (let k = 0; k < N * N; k++) v[k] += l[k];
  S.ms += performance.now() - t0;
}
/* une ombre : f(u, w) = la distance en mètres au bord (positive dedans), u le long de l'ombre, w en travers ; r : jusqu'où regarder */
const VERS_X = Math.cos(-.56), VERS_Z = Math.sin(-.56);
function ombreBD(x, z, u0, u1, r, f) { const S = SOL_BD, N = S.N, X = [x + u0 * VERS_X, x + u1 * VERS_X], Z = [z + u0 * VERS_Z, z + u1 * VERS_Z];
  for (let j = Math.max(0, Math.floor((Math.min(...Z) - r - S.z0) * 2)); j <= Math.min(N - 1, (Math.max(...Z) + r - S.z0) * 2); j++) for (let i = Math.max(0, Math.floor((Math.min(...X) - r - S.x0) * 2)); i <= Math.min(N - 1, (Math.max(...X) + r - S.x0) * 2); i++) {
    const a = S.x0 + (i + .5) / 2 - x, b = S.z0 + (j + .5) / 2 - z, d = f(a * VERS_X + b * VERS_Z, b * VERS_X - a * VERS_Z), k = j * N + i; if (d > S.om[k]) S.om[k] = d; } }
const ovale = (u, w, a, b) => { const q = Math.hypot(u / a, w / b); return (1 - q) * Math.min(a, b) * (q > 1 ? 1 : 1.2); };
const ombreRonde = (x, z, r) => { if (r < .34) return; ombreBD(x, z, 0, r, r + 2, (u, w) => ovale(u - .4 * r, w, .95 * r, .55 * r)); };
/* l'ombre d'un arbre : le tronc puis la cime ; celle d'un sapin est un long triangle dentelé */
function ombreArbre(o) {
  const k = o.ech || 1, L = o.largeur || 1, sapin = o.essence === 1, pente = (solY(o.x + 6.78, o.z - 4.24) - solY(o.x, o.z)) / 8, e = clamp(.72 / Math.max(.3, .58 + pente), .55, 1.6), ph = (o.variante || 0) * 6;
  if (o.plan === 2) return ombreBD(o.x, o.z, 0, 4 * k, 5 * k, (u, w) => ovale(u - 2.2 * k, w, 3.4 * k, 2.2 * k * L));
  if (sapin) { const l = 9.2 * k * e, a = 2.25 * k * L; ombreBD(o.x, o.z, 0, l, a + 2.4, (u, w) => { const t = u / l, dent = .16 * a * Math.sin(u * 5.2 / k + ph); return t < 0 ? a * .8 - Math.hypot(u, w) : Math.min((a * .82 * (1 - t) + dent * (1 - t) - Math.abs(w)) * .97, (1 - t) * l); }); return; }
  const c = 7.4 * k * e, a = 3.4 * k * Math.min(1.25, e), b = 3.1 * k * L; ombreBD(o.x, o.z, 0, c, Math.max(a, b) + 2.4, (u, w) => Math.max(u > -.3 && u < c ? .36 * k - Math.abs(w) : -9, ovale(u - c, w, a, b) + .13 * b * Math.sin(Math.atan2(w, u - c) * 6 + ph)));
}
/* le ton du sol en un point : par quoi l'herbe y est multipliée (les touffes et les buissons le suivent), et un simple niveau de 0 (ombre) à 1 (soleil) */
function tonSolBD(x, z) { const S = SOL_BD, k = _solBDi(x, z), v = S.v[k], o = S.om[k] > 0, T = S.tons[o || v < S.seuils[0] ? 0 : v > S.seuils[1] ? 2 : 1]; return {niveau: o ? .12 : v < S.seuils[0] ? .3 : v > S.seuils[1] ? 1 : .72, rgb: T}; }
function terminerSolBD() {
  const t0 = performance.now(), S = SOL_BD, N = S.N, D = S.data;
  for (let k = 0; k < N * N; k++) { const i = k % N, j = (k - i) / N, bord = lisse(0, 30, Math.min(i, j, N - 1 - i, N - 1 - j)), v = S.v[k] * bord;
    D[k * 4] = clamp(Math.round(255 * (.5 + .3 * (v < 0 ? -v / S.seuils[0] : v / S.seuils[1]))), 0, 255); D[k * 4 + 1] = clamp(Math.round(255 * (.5 + S.om[k] / 3)), 0, 255); D[k * 4 + 2] = Math.round(255 * lisse(16, 46, S.H[k]) * bord); }
  S.tex.needsUpdate = true; S.ms += performance.now() - t0;
}
/* ---- la planche des feuillages : R = le ton, V = la découpe ; les couleurs viennent de la palette (col20.js) ---- */
// bornes : par case de 512, la clarté des trois tons du dessin d'origine ; les cases dessinées par le jeu sont déjà en gris (0, ½, 1)
function plancheBD(atlas) {
  const t0 = performance.now(), W = atlas.width, H = atlas.height, P = atlas.getContext("2d").getImageData(0, 0, W, H).data, n = W * H, T = new Float32Array(n), A = new Float32Array(n);
  for (let y = 0, k = 0; y < H; y++) for (let x = 0; x < W; x++, k++) { const a = P[k * 4 + 3] / 255; if (a === 0) continue; A[k] = a; const c = (x >> 9) + 4 * (y >> 9), d = c < 3 ? 64 : c < 6 ? 50 : 0, m = c < 3 ? 108 : c < 6 ? 84 : 128, h = c < 3 ? 174 : c < 6 ? 141 : 255, l = .3 * P[k * 4] + .59 * P[k * 4 + 1] + .11 * P[k * 4 + 2], t = l < m ? (l - d) / (m - d) * .5 : .5 + (l - m) / (h - m) * .5; T[k] = a < .02 ? 0 : a * (t < 0 ? 0 : t > 1 ? 1 : t); }
  // chaque point : la moyenne de ses voisins opaques, 1-2-1 dans un sens puis dans l'autre (le bord d'un ton, un peu adouci, se tranche ensuite sans marches d'escalier)
  const passe = F => { const G = new Float32Array(n); for (let y = 0; y < H; y++) for (let x = 0, k = y * W; x < W; x++, k++) G[k] = 2 * F[k] + (x ? F[k - 1] : 0) + (x < W - 1 ? F[k + 1] : 0); return G; }, a1 = passe(A), t1 = passe(T), D = new Uint8Array(n * 2);
  for (let y = 0, k = 0; y < H; y++) { const haut = y ? -W : 0, bas = y < H - 1 ? W : 0, qy = 2 + (haut ? 1 : 0) + (bas ? 1 : 0); let o = (H - 1 - y) * W * 2;
    for (let x = 0; x < W; x++, k++, o += 2) { let a = 2 * a1[k], t = 2 * t1[k]; if (haut) { a += a1[k - W]; t += t1[k - W]; } if (bas) { a += a1[k + W]; t += t1[k + W]; } D[o] = a > 0 ? 255 * t / a + .5 : 70; D[o + 1] = 255 * a / (qy * (x && x < W - 1 ? 4 : 3)) + .5; } }
  const t = new THREE.DataTexture(D, W, H, THREE.RGFormat); t.internalFormat = "RG8"; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; SOL_BD.ms += performance.now() - t0; return t;
}
window.__solBD = SOL_BD;
/* ---- l'ombre du cycliste, du même soleil que celle des arbres ---- */
// Une seule forme plate, presque gratuite : sa silhouette de côté et de dos (dessinées une fois), couchées sur la route dans le sens du soleil. Vu de
// côté par le soleil, on lit le vélo ; vu de dos, le corps. À l'ombre d'un arbre, elle s'efface : il ne reste que la tache sous les roues.
function silhouetteBD() {
  const c = document.createElement("canvas"); c.width = 512; c.height = 256; const g = c.getContext("2d"); g.fillStyle = "#000"; g.fillRect(0, 0, 512, 256); g.strokeStyle = g.fillStyle = "#fff"; g.lineCap = g.lineJoin = "round";
  const vue = (X, larg) => { const x = a => X + 128 + a / larg * 256, y = h => 256 - (h + .15) / 2.1 * 256, e = 256 / 2.1; return {trait: (w, ...P) => { g.save(); g.lineWidth = w * e; g.beginPath(); P.forEach(([a, h]) => g.lineTo(x(a), y(h))); g.stroke(); g.restore(); }, rond: (a, h, r, w) => { g.beginPath(); g.ellipse(x(a), y(h), r / larg * 256, r * e, 0, 0, 6.3); if (w) { g.lineWidth = w * e; g.stroke(); } else g.fill(); }}; };
  const C = vue(0, 2.4), D = vue(256, 1.4);
  C.rond(-.5, .34, .32, .055); C.rond(.5, .34, .32, .055); C.trait(.05, [-.5, .34], [-.1, .3], [.36, .8], [-.17, .82], [-.5, .34]); C.trait(.05, [.5, .34], [.38, .92], [.5, .98]); C.trait(.05, [-.1, .3], [-.2, .92]);
  C.trait(.17, [-.2, 1], [.1, .68]); C.trait(.11, [.1, .68], [-.02, .2], [.1, .16]); C.trait(.17, [-.2, 1], [.14, .84]); C.trait(.11, [.14, .84], [-.06, .46]); C.trait(.29, [-.16, 1.08], [.18, 1.36]); C.trait(.1, [.22, 1.36], [.32, 1.12], [.5, 1.02]); C.trait(.1, [.24, 1.42], [.34, 1.52]); C.rond(.38, 1.6, .13);
  D.trait(.06, [0, .03], [0, .7]); D.trait(.13, [.09, .25], [.11, .98]); D.trait(.13, [-.09, .42], [-.11, .98]); D.trait(.3, [-.03, 1.08], [-.05, 1.32]); D.trait(.3, [.03, 1.08], [.05, 1.32]); D.trait(.1, [-.2, 1.38], [-.27, 1.18], [-.2, 1]); D.trait(.1, [.2, 1.38], [.27, 1.18], [.2, 1]); D.rond(0, 1.6, .125);
  const t = new THREE.CanvasTexture(c); t.flipY = true; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; return t;
}
function ombrePlateBD(g, support) {
  if (!support.m) {
    SOL_BD.silhouette = SOL_BD.silhouette || silhouetteBD();
    const mat = new THREE.ShaderMaterial({transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8, extensions: {derivatives: true},
      uniforms: {uO: {value: SOL_BD.silhouette}, uS: {value: new THREE.Vector2()}, uC: {value: new THREE.Vector4()}, uF: {value: 1}},
      vertexShader: "uniform vec4 uC; varying vec2 vP; void main() { vP = uC.xy + position.xz * 2. * uC.zw; gl_Position = projectionMatrix * modelViewMatrix * vec4(vP.x, position.y, vP.y, 1.); }",
      fragmentShader: `uniform sampler2D uO; uniform vec2 uS; uniform float uF; varying vec2 vP;
        float vue(float h, float a, float dx) { return texture2D(uO, vec2(clamp(a + .5, .004, .996) * .5 + dx, (h + .15) / 2.1)).r * step(-.02, h) * step(h, 1.9); }
        void main() { vec2 s = vec2(abs(uS.x) < .02 ? .02 : uS.x, abs(uS.y) < .02 ? .02 : uS.y); float h = vP.x / s.x, k = vP.y / s.y;
          float f = max(vue(h, (vP.y - h * s.y) / 2.4, 0.) * step(.2, abs(s.x)), vue(k, (vP.x - k * s.x) / 1.4, .5) * step(.2, abs(s.y))), t = 1.5 - length(vP / vec2(.17, .74));
          float o = clamp((f - .5) / max(fwidth(f), .03) + .5, 0., 1.) * uF, b = clamp((t - .5) / max(fwidth(t), .003) + .5, 0., 1.), a = max(o, b); if (a < .01) discard; gl_FragColor = vec4(.09, .12, .27, a * .42); }`});
    support.m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), mat); support.m.frustumCulled = false; support.m.name = "ombre-cycliste"; support.f = 1; scene.add(support.m);
  }
  const t = support.m; t.visible = g.visible; if (!t.visible) return;
  const U = t.material.uniforms, a = g.rotation.y, L = 1.3, x = L * (VERS_X * Math.cos(a) - VERS_Z * Math.sin(a)), z = L * (VERS_X * Math.sin(a) + VERS_Z * Math.cos(a));   // x : à sa gauche, z : devant lui
  const libre = lisse(.25, -.25, SOL_BD.om[_solBDi(g.position.x + .8 * VERS_X, g.position.z + .8 * VERS_Z)]); support.f += (libre - support.f) * .25; U.uF.value = support.f;
  U.uS.value.set(x, z); U.uC.value.set(x * .88, z * .88, Math.abs(x) * .92 + .45, Math.abs(z) * .92 + 1);
  t.position.set(g.position.x, g.position.y + .02, g.position.z); t.rotation.order = "YZX"; t.rotation.set(g.rotation.x, a, 0); t.scale.set(1, 1, 1); t.updateMatrixWorld();
}
