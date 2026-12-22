/* ============ Bulle B : le sol du petit col (étape 3, 22/12) ============ */
// Le relief est peint en dégradés, comme dans Bulle : une pente douce se lit par son dégradé (Kiki, 22/12, après un essai du sol en trois aplats : « des
// taches immondes », « la même couleur pour l'ombre, la pente et le fossé, on ne comprend pas »). Chaque chose a donc sa façon d'être dite :
//   le relief et le fossé   un dégradé, toujours de la couleur de l'herbe (jamais bleu) ;
//   l'ombre d'un arbre      douce (Kiki, 22/12 : « plus réalistes, plus floues » que des ombres au bord net) : nette au pied, de plus en plus floue en
//                           s'éloignant, plus la pénombre d'une forêt serrée, qui assombrit aussi la route ; un vert foncé qui ne sert à rien d'autre.
// L'image du sol (un point tous les 50 cm) : RVB = par quoi la couleur du sommet est multipliée (128 = ×1), A = la force de
// l'ombre des arbres, de 0 à 1 (SOL_BD_GLSL, cuisson.js) : une seule lecture d'image.
//   preparerSolBD()     l'image, neutre, avant la cuisson (col20.js, peindreCol20)
//   releverSol()        la hauteur du sol vraiment dessiné (les triangles), pour poser les objets : hauteur() s'en écarte jusqu'à 30 cm (solY)
//   peindreSolBD(voies) le relief, la chaussée, le fossé ; ombreArbre, ombreRonde : une ombre de plus ; penombreBD : la forêt serrée ; terminerSolBD() : tout dans l'image
//   plancheBD(atlas)    la planche des feuillages : un ton (0, ½, 1) et une découpe, tranchés au pixel (col20.js, batch)
const SOL_BD = {N: 1024, x0: -64, z0: -384, tex: null, data: null, H: null, E: null, P: null, om: null, ms: 0,
  ombre: {herbe: [.33, .51, .52], route: [.32, .40, .65]}, repere: [.93, 1.0, .98]};   // repere : le sol moyen, pour lequel les couleurs des touffes et des buissons sont choisies
const _solBDi = (x, z) => { const S = SOL_BD, N = S.N; return clamp(Math.floor((x - S.x0) * 2), 0, N - 1) + N * clamp(Math.floor((z - S.z0) * 2), 0, N - 1); };
/* Le sol au pixel : deux lectures d'image et un mélange. Tout le reste (la couleur du sommet au soleil, vC0, et à l'ombre d'un arbre, vC1 ; les deux
   brumes, vC2) est fait au sommet : au pixel, il coûtait plus d'une milliseconde par image sur le PC. Le grain s'arrête à 42 m, avant les brumes. */
const SOL_BD_VAR = "varying vec3 vC0, vC1, vC2; varying vec4 vUS; varying float vDep;";
const _gl3 = a => `vec3(${a.map(n => n.toFixed(4)).join(",")})`;
const SOL_BD_VS = (seuils, parts) => { const O = SOL_BD.ombre, [s0, s1, s2] = seuils, [p0, p1, p2] = parts; return `
  #ifdef TILLEULS
    { vec3 pa = clamp((vF - ${_gl3([s0, s1, s2])}) / ${_gl3([s1 - s0, s2 - s1, 1 - s2])}, 0., 1.); float b1 = .22 * smoothstep(52., 228., -mv.z), b2 = dot(pa * pa * (3. - 2. * pa), ${_gl3([p0, p1 - p0, p2 - p1])});
      vC0 = vS * (1. - b1) * (1. - b2) * 1.9921875; vC1 = vC0 * mix(${_gl3(O.route)}, ${_gl3(O.herbe)}, vAcces); vC2 = vec3(.56,.665,.76) * b1 * (1. - b2) + vBr * b2;
      vUS = vec4((w.xz + vec2(64., 384.)) / 512., w.xz * .27); vDep = -mv.z; }
  #endif
`; };
const SOL_BD_GLSL = grain => `   { vec4 k = texture2D(uChemins18, vUS.xy); c = k.rgb * mix(vC0, vC1, k.a);${grain ? `
     vec2 g = (texture2D(uDetailSol, vUS.zw, vAcces * .45).rg - .5) * clamp(1.7 - .04 * vDep, 0., 1.); c *= 1. + mix(vec3(g.r * uForceSol.x), g.g * uForceSol.y * vec3(1., .8, .3), vAcces);` : ""}
     c += vC2; }
`;
function preparerSolBD() {
  const S = SOL_BD, n = S.N * S.N; S.data = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { S.data[i * 4] = S.data[i * 4 + 1] = S.data[i * 4 + 2] = 128; }
  S.om = new Float32Array(n); const t = S.tex = new THREE.DataTexture(S.data, S.N, S.N, THREE.RGBAFormat); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; CUIT_U.uChemins18.value = t;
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
/* La peinture du sol. Le relief d'abord : lu large (tous les 4 m, sans le fossé ni le talus), la lumière vient de l'ouest-sud-ouest ; c'est la recette de
   Bulle (peindreCol20), sauf les couleurs de l'ombre : une pente sombre virait au bleu pétrole, elle reste verte. Puis la chaussée et ses reprises. Le
   fossé et le talus enfin, d'après leur coupe exacte (ZONE.coupeBord) : un creux se voit à son versant sombre et à son versant clair. */
function peindreSolBD(voies) {
  const t0 = performance.now(), S = SOL_BD, NN = S.N, planF = document.createElement("canvas"); planF.width = planF.height = NN;
  const g = planF.getContext("2d", {willReadFrequently: true}); g.scale(2, 2); g.translate(64, 384); g.fillStyle = "#808080"; g.fillRect(-64, -384, 512, 512);
  { const N = 129, M = 512, H = new Float32Array(N * N), tmp = H.slice();
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = 4 * i - 64, z = 4 * j - 384, e = S.E[_solBDi(x, z)]; H[j * N + i] = hauteur(x, z) - (e > 0 && e < 14 ? ZONE.coupeBord(x, z, e) : 0); }
    for (let k = 0; k < 2; k++) { for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const m = j * N + i; tmp[i * N + j] = (H[m] * 6 + 4 * (H[m - (i > 0)] + H[m + (i < N - 1)]) + H[m - Math.min(i, 2)] + H[m + Math.min(N - i - 1, 2)]) / 16; } H.set(tmp); }
    const un = x => x < 0 ? 0 : x > 1 ? 1 : x, smooth = x => { x = un(x); return x * x * (3 - 2 * x); };
    const at = (x, z) => { x = un(x / 512) * 127.999; z = un(z / 512) * 127.999; const i = x | 0, j = z | 0, f = x - i, t = z - j, m = j * N + i; return (H[m] * (1 - f) + H[m + 1] * f) * (1 - t) + (H[m + N] * (1 - f) + H[m + N + 1] * f) * t; };
    const buf = document.createElement("canvas"); buf.width = buf.height = M; const ctx = buf.getContext("2d"), img = ctx.createImageData(M, M);
    for (let z = 0; z < M; z++) for (let x = 0; x < M; x++) {
      const h = at(x, z), dx = at(x + 9, z) - at(x - 9, z), dz = at(x, z + 9) - at(x, z - 9), ridge = h - (at(x + 22, z) + at(x - 22, z) + at(x, z + 22) + at(x, z - 22)) * .25;
      const sun = (dx * .85 - dz * .53) / Math.sqrt(324 + dx * dx + dz * dz) + .055 * ridge, warm = smooth((h - 12) / 32), light = smooth((sun + .24) / .05) * .36 + smooth((sun + .02) / .035) * .33 + smooth((sun - .18) / .046) * .31;
      const p = 4 * (z * M + x), fade = smooth(Math.min(x, z, M - x, M - z) / 14), steep = Math.hypot(dx, dz) / 18, slate = smooth((steep - .32) / .055) * .55 + smooth((steep - .61) / .065) * .45, lip = smooth((ridge - .74) / .39) - smooth((-ridge - 1.3) / .45);
      const fold = h - .25 * (at(x - 10, z) + at(x + 10, z) + at(x, z - 10) + at(x, z + 10)), reliefL = smooth((fold - .18) / .12) - smooth((-fold - .26) / .16), sec = smooth((h - 27) / 20) * smooth((light - .37) / .48);
      const rgb = [84 + 7 * warm + 41 * light - 17 * slate + 7 * lip + 10 * sec, 109 + 3 * warm + 24 * light - 15 * slate + 5 * lip - 5 * sec, 114 - 5 * warm + 13 * light - 13 * slate - 2 * lip + 2 * sec];
      const band = (.48 + .52 * smooth((h - 17) / 16)) * reliefL * (1 - .63 * slate), pan = smooth((sun + .36) / .12) + smooth((sun - .09) / .14) - 1, model = 7 * band + 6 * Math.tanh(fold * 1.6) + 8 * pan;
      rgb[0] += model; rgb[1] += .68 * model; rgb[2] += .2 * model; for (let n = 0; n < 3; n++) img.data[p + n] = 128 + (rgb[n] - 128) * fade; img.data[p + 3] = 255;
    }
    ctx.putImageData(img, 0, 0); g.drawImage(buf, -64, -384, 512, 512); }
  // la chaussée, et ses reprises de goudron
  const trait = (a, b, u, w, c) => { g.beginPath(); for (let i = a; i <= b; i++) { const k = i % 1552, d = u + .07 * Math.sin(i * .48) + .09 * Math.sin(i * .18); g.lineTo(PISTE.X[k] + d * PISTE.CH[k], PISTE.Z[k] + d * PISTE.SH[k]); } g.lineWidth = w; g.strokeStyle = c; g.stroke(); };
  for (const v of voies) { g.beginPath(); for (const [x, z] of v.P) g.lineTo(x, z); g.lineJoin = g.lineCap = "round"; for (const [w, c] of [[4.83, "#797e77"], [4.22, "#807f78"], [3.46, "#878480"]]) { g.lineWidth = w; g.strokeStyle = c; g.stroke(); } }
  for (const [a, d, n, w] of [[44, -.7, 6, .86], [193, .58, 9, .6], [328, -1.34, 4, .85], [340, -1.5, 2, .75], [427, .28, 3, 1.9], [580, -.52, 4, 1.5], [649, .8, 8, .93], [971, -.85, 7, .6], [1122, .4, 12, .64], [1258, .28, 3, 1.7], [1456, .5, 4, .63]]) trait(a, a + n, d, w, "#747679");
  for (const [s, k, d] of [[74, 12, 1], [231, 21, -3], [352, 22, 1], [501, 7, -3], [695, 16, -3], [820, 19, 1], [1070, 11, -3], [1270, 18, 1], [1450, 15, 1]]) { trait(s, s + k, d, .52, "#979175"); trait(s + 1, s + k - 2, d * .94, .29, "#7a7772"); }
  for (const s of [157, 455, 911, 1215]) { trait(s, s + 4, -1, 3.55, "#727478"); trait(s + 5, s + 6, -1.7, 1.9, "#76777c"); }
  const P = S.P = new Float32Array(NN * NN * 3), D = g.getImageData(0, 0, NN, NN).data, l = new Float32Array(NN * NN); for (let k = 0; k < NN * NN; k++) for (let n = 0; n < 3; n++) P[k * 3 + n] = D[k * 4 + n];
  for (let k = 0; k < NN * NN; k++) { const e = S.E[k]; if (e < -.6 || e > 13) continue; const x = S.x0 + (k % NN) / 2, z = S.z0 + Math.floor(k / NN) / 2, i = S.I[k], sd = (x - PISTE.X[i]) * PISTE.CH[i] + (z - PISTE.Z[i]) * PISTE.SH[i] + 1 > 0 ? 1 : -1;
    const p = (ZONE.coupeBord(x, z, e + .25) - ZONE.coupeBord(x, z, e - .25)) / .5, face = sd * (PISTE.CH[i] * .85 - PISTE.SH[i] * .53), fond = Math.min(0, ZONE.coupeBord(x, z, e)); l[k] = .34 * p * face / Math.sqrt(1 + p * p) + .26 * fond; }
  flouter(l, NN, 1); for (let k = 0; k < NN * NN; k++) if (l[k]) { const f = 1 + clamp(l[k], -.2, .14); P[k * 3] *= f; P[k * 3 + 1] *= f; P[k * 3 + 2] *= f; }
  S.ms += performance.now() - t0;
}
/* une ombre : f(u, w) = sa force de 0 à 1, u le long de l'ombre, w en travers ; r : jusqu'où regarder ; deux ombres qui se croisent n'en font qu'une */
const VERS_X = Math.cos(-.56), VERS_Z = Math.sin(-.56);
function ombreBD(x, z, u0, u1, r, f) { const S = SOL_BD, N = S.N, X = [x + u0 * VERS_X, x + u1 * VERS_X], Z = [z + u0 * VERS_Z, z + u1 * VERS_Z];
  for (let j = Math.max(0, Math.floor((Math.min(...Z) - r - S.z0) * 2)); j <= Math.min(N - 1, (Math.max(...Z) + r - S.z0) * 2); j++) for (let i = Math.max(0, Math.floor((Math.min(...X) - r - S.x0) * 2)); i <= Math.min(N - 1, (Math.max(...X) + r - S.x0) * 2); i++) {
    const a = S.x0 + (i + .5) / 2 - x, b = S.z0 + (j + .5) / 2 - z, d = f(a * VERS_X + b * VERS_Z, b * VERS_X - a * VERS_Z), k = j * N + i; if (d > S.om[k]) S.om[k] = d; } }
const ovale = (u, w, a, b) => { const q = Math.hypot(u / a, w / b); return (1 - q) * Math.min(a, b) * (q > 1 ? 1 : 1.2); };
// d : la distance au bord, positive dedans → la force ; le flou s'élargit en s'éloignant du pied (u), l'ombre pâlit un peu
const douce = (d, u, k) => { const p = .45 + .085 * Math.max(0, u) / k; return (.76 - .022 * Math.max(0, u) / k) * lisse(-p, 1.25 * p, d); };
const ombreRonde = (x, z, r) => { if (r < .34) return; ombreBD(x, z, 0, r, r + 2, (u, w) => .8 * douce(ovale(u - .4 * r, w, .95 * r, .6 * r), 0, 1)); };
/* l'ombre d'un arbre : le tronc puis la cime ; celle d'un sapin est un long triangle */
function ombreArbre(o) {
  const k = o.ech || 1, L = o.largeur || 1, sapin = o.essence === 1, pente = (solY(o.x + 6.78, o.z - 4.24) - solY(o.x, o.z)) / 8, e = clamp(.72 / Math.max(.3, .58 + pente), .55, 1.6), ph = (o.variante || 0) * 6;
  if (o.plan === 2) return ombreBD(o.x, o.z, 0, 4 * k, 5 * k, (u, w) => douce(ovale(u - 2.2 * k, w, 3.4 * k, 2.2 * k * L), 2, k));
  if (sapin) { const l = 9.2 * k * e, a = 2.25 * k * L; ombreBD(o.x, o.z, 0, l, a + 2.4, (u, w) => { const t = u / l, dent = .2 * a * Math.sin(u * 3.1 / k + ph); return douce(t < 0 ? a * .8 - Math.hypot(u, w) : Math.min(((a * .82 + dent) * (1 - t) - Math.abs(w)) * .97, (1 - t) * l), u, k); }); return; }
  const c = 7.4 * k * e, a = 3.4 * k * Math.min(1.25, e), b = 3.1 * k * L; ombreBD(o.x, o.z, 0, c, Math.max(a, b) + 2.4, (u, w) => douce(Math.max(u > -.3 && u < c ? .36 * k - Math.abs(w) : -9, ovale(u - c, w, a, b) + .16 * b * Math.sin(Math.atan2(w, u - c) * 5 + ph)), u, k));
}
/* la pénombre : là où les arbres sont serrés, leurs ombres s'ajoutent en une masse très douce, sur l'herbe comme sur la route (dessinée en petit, agrandie) */
function penombreBD() {
  const S = SOL_BD, N = S.N, toile = n => { const c = document.createElement("canvas"); c.width = c.height = n; return c.getContext("2d", {willReadFrequently: true}); }, p = toile(256), g = toile(N);
  p.scale(.5, .5); p.translate(64, 384); p.fillStyle = "rgba(255,255,255,.34)";
  for (const o of window.sylve) { const r = o.ech * (o.essence === 1 ? 4.6 : 5.25); p.beginPath(); p.ellipse(o.x + 1.4, o.z - .7, r * 1.35, r, -.56, 0, 6.284); p.fill(); }
  g.filter = "blur(3px)"; g.drawImage(p.canvas, 0, 0, N, N); const D = g.getImageData(0, 0, N, N).data;
  for (let k = 0; k < N * N; k++) S.om[k] = 1 - (1 - S.om[k]) * (1 - .85 * D[k * 4 + 3] / 255);
}
/* le ton du sol en un point : par quoi l'herbe y est multipliée (les touffes et les buissons le suivent), et un simple niveau de 0 (ombre) à 1 (soleil) */
function tonSolBD(x, z) { const S = SOL_BD, k = _solBDi(x, z), o = S.om[k], T = [0, 1, 2].map(n => S.P[k * 3 + n] / 128 * lerp(1, S.ombre.herbe[n], o)); return {niveau: clamp((S.P[k * 3] - 63) / 79, 0, 1) * (1 - .8 * o), rgb: T}; }
function terminerSolBD() {
  const t0 = performance.now(), S = SOL_BD, N = S.N, D = S.data;
  for (let k = 0; k < N * N; k++) { for (let n = 0; n < 3; n++) D[k * 4 + n] = clamp(Math.round(S.P[k * 3 + n]), 0, 255); D[k * 4 + 3] = Math.round(255 * S.om[k]); }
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
