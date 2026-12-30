/* ============ le tirage : ce qui fait d'une image du jeu une photo ============
   photo.js prend la même vue plusieurs fois, en retirant à chaque fois ce qui est plus près (les tranches) ; ici, on les remet l'une sur l'autre, chacune plus floue que celle d'avant, puis l'eau se ride et la bête s'y reflète.
   Rien que des nombres : ça tourne sur un autre fil, l'écran répond toujours. La règle et ses raisons : PLAN-VIE.md, « Le carnet de photos ». Même recette que l'outil d'essai (outils/vie_carnet.py).
     v : {W, H, T: [tranches 0 à 4], nu1, T5, seche, eau: [sans la bête, sans la bête ni l'eau], fort} ; des images de la carte graphique, la ligne du bas en premier. Rend les points de la photo, la ligne du haut en premier */
function tirer(v) {
  const {W, H, fort} = v, N = W * H;
  const lire = A => { const o = new Uint8ClampedArray(N * 4); for (let y = 0; y < H; y++) o.set(A.subarray((H - 1 - y) * W * 4, (H - y) * W * 4), y * W * 4); return o; };
  /* où deux images diffèrent, sans les miettes de quelques points */
  const ecart = (A, B, s = 4) => {
    const m = new Uint8Array(N), pile = new Int32Array(N), mini = H * H / 15000; for (let i = 0, j = 0; i < N; i++, j += 4) if (Math.abs(A[j] - B[j]) + Math.abs(A[j + 1] - B[j + 1]) + Math.abs(A[j + 2] - B[j + 2]) > s) m[i] = 1;
    for (let i = 0; i < N; i++) { if (m[i] !== 1) continue; let n = 1, k = 0; pile[0] = i; m[i] = 2;
      while (k < n) { const p = pile[k++], x = p % W, y = (p - x) / W; for (let b = Math.max(0, y - 1); b <= Math.min(H - 1, y + 1); b++) for (let a = Math.max(0, x - 1); a <= Math.min(W - 1, x + 1); a++) { const q = b * W + a; if (m[q] === 1) { m[q] = 2; pile[n++] = q; } } }
      if (n < mini) for (k = 0; k < n; k++) m[pile[k]] = 0; }
    for (let i = 0; i < N; i++) m[i] = m[i] ? 1 : 0; return m;
  };
  /* gonfler (veut = 1) ou creuser (0) un masque, d'un carré : a points avant, b après */
  const etaler = (m, a, b, veut) => {
    const passe = (S, n, lignes, pas, saut) => { const o = new Uint8Array(N).fill(1 - veut); for (let l = 0; l < lignes; l++) { const d = l * saut; let der = -1e9, q = 0; for (let i = 0; i < n; i++) { for (; q < n && q <= i + b; q++) if (S[d + q * pas] === veut) der = q; if (der >= i - a) o[d + i * pas] = veut; } } return o; };
    return passe(passe(m, W, H, 1, W), H, W, W, 1);
  };
  const fermer = (m, r) => etaler(etaler(m, r, r, 1), r, r, 0), ouvrir = m => etaler(etaler(m, 2, 1, 0), 1, 2, 1);
  /* un flou doux : trois moyennes glissantes, sur une image plus petite quand il est grand. F : c nombres par point */
  const flou = (F, c, s) => {
    const k = s > 7 ? 4 : s > 3.5 ? 2 : 1, w = Math.ceil(W / k), h = Math.ceil(H / k); let A = F;
    if (k > 1) { A = new Float32Array(w * h * c); const n = new Float32Array(w * h); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const q = (y / k | 0) * w + (x / k | 0), i = y * W + x; n[q]++; for (let j = 0; j < c; j++) A[q * c + j] += F[i * c + j]; } for (let q = 0; q < w * h; q++) for (let j = 0; j < c; j++) A[q * c + j] /= n[q]; }
    const r = Math.max(.5, (Math.sqrt(4 * (s / k) ** 2 + 1) - 1) / 2), R = Math.floor(r), bout = r - R, total = 2 * r + 1;   // une moyenne de largeur 2r + 1, ses deux bouts comptés en partie
    const passe = (S, n, lignes, pas, saut) => { const o = new Float32Array(S.length), a = i => i < 0 ? 0 : i >= n ? n - 1 : i; for (let l = 0; l < lignes; l++) for (let j = 0; j < c; j++) { const d = l * saut * c + j, p = pas * c; let t = 0; for (let i = -R; i <= R; i++) t += S[d + a(i) * p]; for (let i = 0; i < n; i++) { o[d + i * p] = (t + bout * (S[d + a(i - R - 1) * p] + S[d + a(i + R + 1) * p])) / total; t += S[d + a(i + R + 1) * p] - S[d + a(i - R) * p]; } } return o; };
    for (let i = 0; i < 3; i++) A = passe(passe(A, w, h, 1, w), h, w, w, 1); if (k === 1) return A;
    const o = new Float32Array(N * c); for (let y = 0; y < H; y++) { const v = Math.max(0, Math.min(h - 1.001, (y + .5) / k - .5)), b = v | 0, g = v - b; for (let x = 0; x < W; x++) { const u = Math.max(0, Math.min(w - 1.001, (x + .5) / k - .5)), a = u | 0, f = u - a, q = (b * w + a) * c, i = (y * W + x) * c; for (let j = 0; j < c; j++) o[i + j] = (A[q + j] * (1 - f) + A[q + c + j] * f) * (1 - g) + (A[q + w * c + j] * (1 - f) + A[q + w * c + c + j] * f) * g; } }
    return o;
  };
  const nombres = (I, m) => { const o = new Float32Array(N * 4); for (let i = 0, j = 0; i < N; i++, j += 4) { const k = m ? m[i] : 1; if (k) { o[j] = I[j] * k; o[j + 1] = I[j + 1] * k; o[j + 2] = I[j + 2] * k; o[j + 3] = k; } } return o; };
  /* un point entre les points (x, y) ; au bord, ça repart en arrière */
  const pris = [0, 0, 0, 0], prendre = (A, x, y) => { x = Math.abs(x); y = Math.abs(y); if (x > W - 1) x = Math.max(0, 2 * (W - 1) - x); if (y > H - 1) y = Math.max(0, 2 * (H - 1) - y); const a = Math.min(W - 2, x | 0), b = Math.min(H - 2, y | 0), f = x - a, g = y - b, q = (b * W + a) * 4; for (let j = 0; j < 4; j++) pris[j] = (A[q + j] * (1 - f) + A[q + 4 + j] * f) * (1 - g) + (A[q + W * 4 + j] * (1 - f) + A[q + W * 4 + 4 + j] * f) * g; return pris; };
  const borne = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;

  /* ---- les tranches, de la plus lointaine à la bête ---- la sienne : le sol et elle, sans plantes ; puis, sauf si elles la cachaient, les plantes à sa hauteur : jamais un brin flou collé à l'objectif */
  const T = v.T.map(lire), m0 = ecart(T[0], lire(v.nu1));
  if (v.T5) { const T5 = lire(v.T5), a = ecart(T5, lire(v.seche)), b = ecart(T5, T[1]); for (let i = 0; i < N; i++) if (a[i] && b[i]) { m0[i] = 1; for (let j = i * 4; j < i * 4 + 3; j++) T[0][j] = T5[j]; } }
  const fond = flou(nombres(T[4]), 4, H * .013 * fort);
  for (const [k, s] of [[3, .0095], [2, .006], [1, .003], [0, 0]]) {
    let m = fermer(k ? ecart(T[k], T[k + 1]) : m0, 2); if (k > 1) m = ouvrir(m);
    if (s) { const q = flou(nombres(T[k], m), 4, H * s * fort); for (let j = 0; j < N * 4; j += 4) { const a = Math.min(1, 2 * q[j + 3]), t = Math.max(q[j + 3], 1e-3); if (a > 0) for (let i = j; i < j + 3; i++) fond[i] += (q[i] / t - fond[i]) * a; } }   // sa couleur ne vient que de ses propres points ; pleine jusqu'à son bord, sinon un filet clair marque la coupe
    else { const q = flou(Float32Array.from(m), 1, .9); for (let i = 0, j = 0; i < N; i++, j += 4) for (let c = j; c < j + 3; c++) fond[c] += (T[k][c] - fond[c]) * q[i]; }
  }
  if (v.eau) baigner();
  const S = new Uint8ClampedArray(N * 4); for (let j = 0; j < N * 4; j++) S[j] = j % 4 === 3 ? 255 : fond[j]; return S;

  /* ---- l'eau de près ---- la berge d'en face s'y reflète, des rides à plat, plus serrées au loin ; puis le reflet de la bête, et un rond autour de ses pattes */
  function baigner() {
    const B = lire(v.eau[0]), bete = ecart(T[0], B, 24), e0 = ecart(B, lire(v.eau[1]), 12); for (let i = 0; i < N; i++) if (bete[i]) e0[i] = 0; const eau = fermer(e0, 4), haut = [], ou = [];
    for (let x = 0; x < W; x++) for (let y = 0; y < H; y++) if (eau[y * W + x]) { ou.push(x / W); haut.push(y); break; }
    if (ou.length >= W * .3) {
      // la ligne de l'eau : la courbe la plus proche de son bord (a + b x + c x²)
      const M = [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]; ou.forEach((x, i) => { const p = [1, x, x * x]; for (let a = 0; a < 3; a++) { for (let b = 0; b < 3; b++) M[a][b] += p[a] * p[b]; M[a][3] += p[a] * haut[i]; } }); for (let a = 0; a < 3; a++) { M[a][a] += 1e-9; for (let b = 0; b < 3; b++) if (b !== a) { const k = M[b][a] / M[a][a]; for (let c = 0; c < 4; c++) M[b][c] -= k * M[a][c]; } }
      const P = M.map((l, a) => l[3] / l[a]), bord = Float32Array.from({length: W}, (_, x) => Math.min(P[0] + P[1] * x / W + P[2] * (x / W) ** 2, H * .8)), plus = bord.reduce((a, b) => Math.min(a, b), 1e9);
      const dehors = etaler(bete, 4, 4, 1), sans = nombres(fond); for (let i = 0; i < N; i++) if (dehors[i]) for (let j = i * 4; j < i * 4 + 3; j++) sans[j] = B[j]; const berge = flou(sans, 4, H * .008);
      const R = [[1.483, 9.898, 2.347, 1], [1.981, 10.311, 3.1, .8], [3.844, 7.438, 2.584, .7], [3.121, 12.611, 3.521, .6], [1.511, 7.023, 4.427, .5]], bruit = new Float32Array(N); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (eau[y * W + x]) { const z = borne((y - plus) / H, .02, 1), a = (x / W - .5) / (z + .25) * 3, b = 7 / (z + .25); let t = 0; for (const [p1, p2, p3, f] of R) t += f * Math.sin(a * p1 + b * p2 + p3 + 1.4 * Math.sin(a * p2 * .3 + p3)); bruit[y * W + x] = t; }
      const rides = flou(bruit, 1, 1.2), doux = flou(Float32Array.from(eau, (e, i) => e && !bete[i] ? 1 : 0), 1, 1);
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x, q = doux[i]; if (q < .004) continue; const d = Math.max(0, y - bord[x]), w = .42 * borne(1 - d / (H * .62)), c = prendre(berge, x + Math.sin(d / H * 120) * d * .03, Math.max(bord[x] - 3 - d * .8, 0)), pres = borne(d / (H * .05)), b = rides[i], sombre = 1 - .20 * pres * borne((b - 1.35) * 5), clair = .26 * pres * borne((-b - 1.75) * 5);
        for (let j = 0; j < 3; j++) { const k = i * 4 + j; let o = (fond[k] * (1 - w) + (c[j] * .62 + [30, 48, 62][j] * .38) * w) * sombre; o += ([172, 196, 205][j] - o) * clair; fond[k] += (o - fond[k]) * q; } }
    }
    let ligne = -1; for (let i = N - 1; i >= 0 && ligne < 0; i--) if (bete[i]) ligne = i / W | 0; if (ligne < 0) return;
    const elle = nombres(fond, bete), copie = Float32Array.from(fond), glace = new Float32Array(N * 4); for (let y = ligne + 1; y < H; y++) for (let x = 0; x < W; x++) { const d = y - ligne, c = prendre(elle, x + Math.sin(d / H * 95 + Math.sin(x / W * 5)) * (H * .0012 + d * .035), ligne - d * 1.12), k = borne(1 - d / (H * .55)) * .5, j = (y * W + x) * 4; for (let q = 0; q < 4; q++) glace[j + q] = c[q] * k; }
    const g = flou(glace, 4, 1.3); for (let j = 0; j < N * 4; j += 4) for (let c = j; c < j + 3; c++) fond[c] = copie[c] * (1 - g[j + 3]) + g[c] * .85;
    let a = 1e9, b = -1, t = 0, n = 0; for (let y = Math.max(0, ligne - 14); y <= ligne; y++) for (let x = 0; x < W; x++) if (bete[y * W + x]) { a = Math.min(a, x); b = Math.max(b, x); t += x; n++; } if (!n) return; const cx = t / n, l = (b - a) / 2 + H * .02;
    for (const [k, f] of [[1.3, .5], [2.3, .28]]) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (bete[i]) continue; const e = Math.abs(Math.hypot((x - cx) / (l * k), (y - ligne) / (l * k * .17)) - 1) * l * k * .17, w = borne(1.6 - e / (H / 960)) * f; if (w > 0) for (let j = 0; j < 3; j++) fond[i * 4 + j] += ([195, 215, 225][j] - fond[i * 4 + j]) * w; }
  }
}
/* sur un autre fil ; s'il est interdit, ici même */
function tirage(v) {
  return new Promise((oui, non) => {
    const ici = () => { try { oui(tirer(v)); } catch (e) { non(e); } }; let f = null, u = null;
    try { u = URL.createObjectURL(new Blob([`const tirer = ${tirer}; onmessage = e => { const o = tirer(e.data); postMessage(o, [o.buffer]); };`])); f = new Worker(u); } catch (e) { return ici(); }
    const fini = () => { f.terminate(); URL.revokeObjectURL(u); }; f.onmessage = e => { fini(); oui(e.data); }; f.onerror = e => { e.preventDefault(); fini(); ici(); }; f.postMessage(v);
  });
}
