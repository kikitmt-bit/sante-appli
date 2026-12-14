const AL = {brique: hex("#9A4236"), losange: hex("#4A2A2A"), creme: hex("#E2C79C"), creme2: hex("#D6B988"), volvic: hex("#30333C"), volvic2: hex("#282A32"),
  tuile: hex("#9E4A38"), ardoise: hex("#4B5672"), volet: hex("#4F76A6"), porte: hex("#3F6496"), bois: hex("#7A4A2C"), bois2: hex("#5E3820"), colombage: hex("#7E4A2A"),
  pierre: hex("#D2B583"), pierre2: hex("#C1A170"), socle: hex("#B9A37E"), rouge: hex("#C8402F"), bleu: hex("#3C5F92"), eau: hex("#5A8CC4"),
  cheminee: hex("#D9C6A0"), pain: hex("#D99A4E")};
const AL_F = {platane: [hex("#2C6A2C"), hex("#4A8C30"), hex("#7FB03C")], chene: [hex("#245E28"), hex("#3E7E2C"), hex("#6CA034")], peuplier: [hex("#2E6A2E"), hex("#4C8A34"), hex("#7EAE42")]};
function alCouronne(F, x, y, z, rx, ry, rz, n, t, f) {
  if (VEGE) { const a = hv(F, 41) * 6.28, T = alTouffes(F, rx, ry, rz, Math.round(n * .55), Math.cos(a) * .6, Math.sin(a) * .6, t * 1.35, 50).map(([a, b, c, r]) => [x + a, y + b, z + c, r]); alCime(F, x, y - ry * .15, z, rx * 1.1, ry * 1.15, rz * 1.1, T, f); return; }
  F.dome(x, y, z, rx * .82, ry * .8, rz * .82, f, 8);
  for (let j = 0; j < n; j++) { const v = 1 - 1.55 * (j + .5) / n, c = Math.sqrt(Math.max(0, 1 - v * v)), a = j * 2.39996 + hv(F, 50) * 6.28;
    const px = x + Math.cos(a) * c * rx, py = y + v * ry, pz = z + Math.sin(a) * c * rz, k = t * (.85 + hv(F, j + 60) * .3);
    F.dome(px, py, pz, k, k * .82, k, v > .35 ? [f[1], f[2], melange(f[2], hex("#D8E07A"), .3)] : f, 8); } }
Object.assign(RAYON, {allier_maison_brique: 5, allier_maison_volvic: 5, allier_ferme: 8, allier_grange: 6, allier_eglise: 8, allier_tabac: 5, allier_boulangerie: 5,
  allier_lavoir: 4, allier_platane: 3, allier_chene: 4, allier_peuplier: 1.6, allier_vache: 1.3, allier_haie: 3, allier_poteau: .3, allier_croix: .8, allier_monument: 1.6, allier_fontaine: 1.5, allier_chene_a: 4, allier_portail: 2.6});

const VEGE = typeof PARAMS !== "undefined" && PARAMS.get("vege") === "1";
function alSoleilLocal(F) { const S = typeof SOLEIL !== "undefined" ? SOLEIL : {x: .42, y: .76, z: .5}, c = F.cs, n = F.sn; return [S.x * c - S.z * n, S.y, S.x * n + S.z * c]; }
function alCime(F, cx, cy, cz, rx, ry, rz, touffes, f, o = {}) {
  const {V, F: FA} = ICO[0], sl = alSoleilLocal(F), m = o.m === undefined ? .7 : o.m, bas = o.bas === undefined ? -.55 : o.bas;
  const mel = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t], clair = mel(f[1], f[2], .38), ombre = mel(f[0], f[1], .45), dessous = f[0];
  for (const [bx, by, bz, br] of touffes) for (const fc of FA) for (const i of fc) { const v = V[i], px = bx + v[0] * br, py = by + v[1] * br * .86, pz = bz + v[2] * br;
    let nx = (px - cx) / rx, ny = (py - cy) / ry, nz = (pz - cz) / rz; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    const d = nx * sl[0] + ny * sl[1] + nz * sl[2], col = d > .08 ? clair : ny < bas ? dessous : ombre;
    let qx = nx * m + v[0] * (1 - m), qy = ny * m + v[1] * (1 - m), qz = nz * m + v[2] * (1 - m); const q = Math.hypot(qx, qy, qz) || 1;
    F.l([px, py, pz], [qx / q, qy / q, qz / q], col, F.md); } }
function alTouffes(F, rx, ry, rz, n, ax, az, t, graine) { const T = [[ax * rx * .25, 0, az * rz * .25, Math.min(rx, rz) * .7]];
  for (let j = 0; j < n; j++) { const v = 1 - 1.5 * (j + .5) / n, c = Math.sqrt(Math.max(0, 1 - v * v)), a = j * 2.39996 + hv(F, graine) * 6.28, cote = Math.cos(a) * ax + Math.sin(a) * az;
    T.push([Math.cos(a) * c * rx * (1 + .18 * cote) + ax * rx * .2, v * ry, Math.sin(a) * c * rz * (1 + .18 * cote) + az * rz * .2, t * (.8 + hv(F, j + graine + 7) * .4) * (1 + .15 * cote)]); }
  return T; }
function alSeg(F, xa, ya, xb, yb, z, e, col) { const L = Math.hypot(xb - xa, yb - ya) || 1, nx = -(yb - ya) / L * e / 2, ny = (xb - xa) / L * e / 2;
  F.quad([xa + nx, ya + ny, z], [xa - nx, ya - ny, z], [xb - nx, yb - ny, z], [xb + nx, yb + ny, z], col, [0, 0, z >= 0 ? 1 : -1]); }
function alSegX(F, za, ya, zb, yb, x, e, col) { const L = Math.hypot(zb - za, yb - ya) || 1, nz = -(yb - ya) / L * e / 2, ny = (zb - za) / L * e / 2;
  F.quad([x, ya + ny, za + nz], [x, ya - ny, za - nz], [x, yb - ny, zb - nz], [x, yb + ny, zb + nz], col, [x >= 0 ? 1 : -1, 0, 0]); }
function alLosanges(F, x0, x1, y0, y1, z, pas, e, col) {
  for (const sg of [1, -1]) for (let c = x0 - (y1 - y0) - pas; c < x1 + (y1 - y0) + pas; c += pas) {
    let ta = 0, tb = y1 - y0; const xa = c, xs = sg;
    const lim = (xv) => (xv - xa) / xs; const t1 = lim(x0), t2 = lim(x1); ta = Math.max(ta, Math.min(t1, t2)); tb = Math.min(tb, Math.max(t1, t2));
    if (tb - ta < .15) continue; alSeg(F, xa + xs * ta, y0 + ta, xa + xs * tb, y0 + tb, z, e, col); } }
function alFenetre(F, x, y, w, h, z, o = {}) {
  const e = o.e || .16, cad = o.cadre || AL.creme;
  F.boite(x, y - e, z - .05, w + 2 * e, e, .16, cad); F.boite(x, y + h, z - .05, w + 2 * e, e, .14, cad);
  F.boite(x - w / 2 - e / 2, y, z - .05, e, h, .12, cad); F.boite(x + w / 2 + e / 2, y, z - .05, e, h, .12, cad);
  F.matiere(3).plaque(x - w / 2, y, x + w / 2, y + h, z + .005, PAL.vitre).matiere(2);
  F.plaque(x - .035, y, x + .035, y + h, z + .02, o.bois || cad); F.plaque(x - w / 2, y + h * .58 - .03, x + w / 2, y + h * .58 + .03, z + .02, o.bois || cad);
  if (o.volet) { const vw = w * .5; for (const sg of [-1, 1]) { const cx = x + sg * (w / 2 + e + vw / 2 + .03); F.boite(cx, y - .02, z - .02, vw, h + .04, .06, o.volet);
      for (const t of [.3, .7]) F.plaque(cx - vw / 2 + .06, y + h * t - .03, cx + vw / 2 - .06, y + h * t + .03, z + .045, fonce(o.volet, .8)); } } }
function alPorte(F, x, w, h, z, col, o = {}) { const e = o.e || .16, cad = o.cadre || AL.creme;
  F.boite(x, h, z - .05, w + 2 * e, e, .16, cad); F.boite(x - w / 2 - e / 2, 0, z - .05, e, h, .12, cad); F.boite(x + w / 2 + e / 2, 0, z - .05, e, h, .12, cad);
  F.plaque(x - w / 2, 0, x + w / 2, h, z + .005, col); F.matiere(3).plaque(x - w / 2 + .12, h - .5, x + w / 2 - .12, h - .14, z + .02, PAL.vitre).matiere(2);
  F.plaque(x - w / 2 + .1, .15, x + w / 2 - .1, h - .65, z + .015, fonce(col, .86)); }
function alToitZ(F, x, y, z, lx, lz, h, deb, col, pignon) {
  const a = x - lx / 2, b = x + lx / 2, c = z - lz / 2, d = z + lz / 2, p = h / (lx / 2), bas = y - deb * p;
  F.poly([[a - deb, bas, d + deb], [a - deb, bas, c - deb], [x, y + h, c - deb], [x, y + h, d + deb]], fonce(col, .86), [-1, 1, 0]);
  F.poly([[b + deb, bas, c - deb], [b + deb, bas, d + deb], [x, y + h, d + deb], [x, y + h, c - deb]], col, [1, 1, 0]);
  for (const [zz, s] of [[d + deb, 1], [c - deb, -1]]) for (const [xa, xb] of [[a - deb, x], [x, b + deb]]) { const ya = xa === x ? y + h : bas, yb = xb === x ? y + h : bas;
    F.poly([[xa, ya, zz], [xb, yb, zz], [xb, yb - .22, zz], [xa, ya - .22, zz]], fonce(col, .7), [0, 0, s]); }
  if (pignon) { F.poly([[a, y, d], [b, y, d], [x, y + h, d]], pignon, [0, 0, 1]); F.poly([[b, y, c], [a, y, c], [x, y + h, c]], pignon, [0, 0, -1]); } }
function alCheminee(F, x, z, y0, h, col) { F.boite(x, y0, z, .7, h, .7, col || AL.cheminee); F.boite(x, y0 + h, z, .86, .16, .86, fonce(col || AL.cheminee, .72)); }
function alCorps(F, l, p, H, mur, o = {}) {
  F.boite(0, -.5, 0, l, H + .5, p, mur);
  if (o.socle) F.boite(0, -.5, 0, l + .06, .5 + o.socle, p + .06, o.socleCol || fonce(mur, .82));
  if (o.chaines) { const n = Math.floor(H / .5); for (let k = 0; k < n; k++) { const y = k * .5, lg = k % 2 ? .45 : .75;
      for (const sx of [-1, 1]) { F.boite(sx * (l / 2 - lg / 2 + .02), y, p / 2 - .1, lg + .04, .46, .26, o.chaines); F.boite(sx * (l / 2 - .1), y, p / 2 - (k % 2 ? .75 : .45) / 2 + .02, .26, .46, (k % 2 ? .75 : .45) + .04, o.chaines); } } } }

if (typeof PORTES_OBJETS !== "undefined") Object.assign(PORTES_OBJETS, {allier_maison_brique: o => ({p: o.p || 6.4, portes: [[-(o.l || 7.4) * .25, 1.05]]}),
  allier_maison_volvic: o => ({p: o.p || 6.4, portes: [[-(o.l || 7.6) * .22, 1.05]]}), allier_ferme: o => ({p: o.p || 7.2, portes: [[-(o.l || 15) * .18, 1], [(o.l || 15) * .25, 4.4]]}),
  allier_grange: o => ({p: o.p || 7.2, portes: [[0, (o.l || 9) * .44]]})});
Object.assign(OBJETS, {
  allier_maison_brique(F, o) {
    const l = o.l || 7.4, p = o.p || 6.4, d = p / 2, H = 6, h1 = 3.1;
    alCorps(F, l, p, H, AL.brique, {socle: .55, socleCol: AL.creme2});
    F.boite(0, h1 - .14, 0, l + .08, .16, p + .08, AL.creme);
    alLosanges(F, -l / 2 + .1, l / 2 - .1, .75, H - .25, d + .01, 1.5, .1, AL.losange);
    alLosanges(F, -l / 2 + .1, l / 2 - .1, .75, H - .25, -d - .01, 1.5, .1, AL.losange);
    alPorte(F, -l * .25, 1.05, 2.3, d, AL.porte);
    alFenetre(F, l * .2, 1.05, 1.0, 1.4, d, {volet: AL.volet});
    for (const x of [-l * .25, l * .2]) alFenetre(F, x, 3.75, 1.0, 1.4, d, {volet: AL.volet});
    alFenetre(F, 0, 1.2, .9, 1.2, -d, {volet: AL.volet}); alFenetre(F, 0, 3.8, .9, 1.2, -d, {volet: AL.volet});
    F.toit(0, H, 0, l, p, 3.9, .45, AL.tuile, AL.brique);
    alCheminee(F, l * .28, -d * .35, H + 1.6, 3.2);
  },
  allier_maison_volvic(F, o) {
    const l = o.l || 7.6, p = o.p || 6.4, d = p / 2, H = 6.2;
    alCorps(F, l, p, H, AL.volvic, {socle: .4, socleCol: AL.volvic2, chaines: AL.creme});
    for (const [x, porte] of [[-l * .22, true], [l * .22, false]]) { if (porte) alPorte(F, x, 1.05, 2.35, d, AL.porte, {e: .24}); else alFenetre(F, x, 1.05, 1.05, 1.45, d, {e: .24}); }
    for (const x of [-l * .22, l * .22]) alFenetre(F, x, 3.9, 1.05, 1.45, d, {e: .24});
    alFenetre(F, 0, 3.9, 1, 1.3, -d, {e: .24});
    F.toit(0, H, 0, l, p, 3.2, .4, AL.ardoise, AL.volvic);
    alCheminee(F, l * .24, -d * .2, H + 1.4, 3, AL.creme);
  },
  allier_ferme(F, o) {
    const l = o.l || 15, p = o.p || 7.2, d = p / 2, H = 4.2;
    alCorps(F, l, p, H, AL.creme, {socle: .55, socleCol: AL.socle});
    alPorte(F, -l * .18, 1, 2.2, d, AL.porte);
    for (const x of [-l * .38, -l * .05]) alFenetre(F, x, 1.05, .95, 1.25, d, {volet: AL.volet});
    for (const x of [-l * .38, -l * .18]) alFenetre(F, x, 3.0, .75, .7, d, {e: .12});
    const gx = l * .25, gw = 4.4, gh = 3.6;
    F.boite(gx, gh, d - .04, gw + .5, .3, .18, AL.bois2); F.plaque(gx - gw / 2, 0, gx + gw / 2, gh, d + .01, AL.bois);
    for (let k = 1; k < 8; k++) F.plaque(gx - gw / 2 + gw * k / 8 - .025, .05, gx - gw / 2 + gw * k / 8 + .025, gh - .05, d + .02, AL.bois2);
    F.plaque(gx - .05, 0, gx + .05, gh, d + .03, AL.bois2);
    for (const x of [l * .45]) F.matiere(3).plaque(x - .2, 2.4, x + .2, 3.1, d + .01, PAL.vitre).matiere(2);
    F.toit(0, H, 0, l, p, 3.4, .5, AL.tuile, AL.creme);
    alCheminee(F, -l * .3, -d * .25, H + 1.7, 2.8);
  },
  allier_grange(F, o) {
    const l = o.l || 9, p = o.p || 7.2, d = p / 2, H = 3.6, C = AL.colombage, e = .2;
    alCorps(F, l, p, H, AL.creme, {socle: .3, socleCol: AL.socle});
    for (const [z, s] of [[d + .01, 1], [-d - .01, -1]]) {
      for (const x of [-l / 2 + .1, -l * .25, l * .25, l / 2 - .1]) alSeg(F, x, 0, x, H, z, e, C);
      alSeg(F, -l / 2, H - .1, l / 2, H - .1, z, e, C); alSeg(F, -l / 2, 1.3, -l * .25, 1.3, z, e * .8, C); alSeg(F, l * .25, 1.3, l / 2, 1.3, z, e * .8, C);
      alSeg(F, -l / 2 + .1, 0, -l * .25, H - .1, z, e * .8, C); alSeg(F, l / 2 - .1, 0, l * .25, H - .1, z, e * .8, C); }
    for (const sx of [-1, 1]) { const x = sx * (l / 2 + .01);
      for (const z of [-d + .1, 0, d - .1]) alSegX(F, z, 0, z, H, x, e, C); alSegX(F, -d, H - .1, d, H - .1, x, e, C); alSegX(F, -d + .1, 1.6, d - .1, 1.6, x, e * .8, C);
      alSegX(F, -d, H, 0, H + 2.9, x, e, C); alSegX(F, d, H, 0, H + 2.9, x, e, C); alSegX(F, 0, H, 0, H + 2.9, x, e, C); }
    const gw = l * .44, gh = 3.1; F.plaque(-gw / 2, 0, gw / 2, gh, d + .02, AL.bois);
    for (let k = 1; k < 6; k++) F.plaque(-gw / 2 + gw * k / 6 - .025, .05, -gw / 2 + gw * k / 6 + .025, gh - .05, d + .03, AL.bois2); F.plaque(-.05, 0, .05, gh, d + .04, AL.bois2);
    F.toit(0, H, 0, l, p, 2.9, .6, AL.ardoise, AL.creme);
  },
  allier_eglise(F, o) {
    const lx = 7, lz = 13, H = 5.6, d = 0, c = -lz, zc = -lz / 2, P = AL.pierre, P2 = AL.pierre2;
    F.boite(0, -.5, zc, lx, H + .5, lz, P); F.boite(0, -.5, zc, lx + .08, .9, lz + .08, P2);
    for (const sx of [-1, 1]) for (const z of [-lz * .25, -lz * .55, -lz * .8]) F.boite(sx * (lx / 2 + .2), -.5, z, .4, H - .4, .6, P2);
    alToitZ(F, 0, H, zc, lx, lz, 3, .35, AL.ardoise, P);
    F.boite(0, -.3, .25, 3.2, 3.6, .5, P2); F.arche(0, 2.4, .51, 1.05, 1.55, P2, 10); F.arche(0, 2.4, .52, .8, 1.05, fonce(P2, .9), 10);
    F.plaque(-.8, 0, .8, 2.4, .52, AL.bois); F.disque(0, 2.4, .52, .8, .8, AL.bois, 0, Math.PI, 10);
    F.matiere(3).plaque(-.22, 4.1, .22, 5, .02, PAL.vitre).matiere(2); F.disque(0, 5, .02, .22, .22, PAL.vitre, 0, Math.PI, 6);
    for (const sx of [-1, 1]) for (const z of [-lz * .4, -lz * .68]) { F.matiere(3).plaqueX(z - .22, 2.6, z + .22, 3.8, sx * (lx / 2 + .01), PAL.vitre).matiere(2); }
    F.cyl(0, -.5, c, 2.8, 2.8, H - .3, 12, P, P); F.cyl(0, H - .8, c, 3.1, .3, 2.1, 12, AL.ardoise, fonce(AL.ardoise, .85));
    const cz = -lz * .34, w = 3.3, y0 = H + 1.2, hc = 5.2;
    F.boite(0, H - .2, cz, w, hc + 1.4, w, P); F.boite(0, y0 + 2.2, cz, w + .14, .18, w + .14, P2);
    for (const [nx, nz] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) for (const t of [-.45, .45]) {
      const bx = nx === 0 ? t : nx * (w / 2 + .01), bz = nz === 0 ? cz + t : cz + nz * (w / 2 + .01), yb = y0 + 2.75, hb = 1.15, wb = .5;
      if (nx === 0) { F.plaque(bx - wb / 2, yb, bx + wb / 2, yb + hb, bz, hex("#3A3530")); F.disque(bx, yb + hb, bz, wb / 2, wb / 2, hex("#3A3530"), 0, Math.PI, 6); }
      else { F.plaqueX(bz - wb / 2, yb, bz + wb / 2, yb + hb, bx, hex("#3A3530")); } }
    const yt = H - .2 + hc + 1.4, pts = [[-w / 2 - .25, yt, cz - w / 2 - .25], [w / 2 + .25, yt, cz - w / 2 - .25], [w / 2 + .25, yt, cz + w / 2 + .25], [-w / 2 - .25, yt, cz + w / 2 + .25]], S = [0, yt + 2.6, cz];
    for (let k = 0; k < 4; k++) { const A = pts[k], B = pts[(k + 1) % 4]; F.tri(B, A, S, k % 2 ? fonce(AL.ardoise, .86) : AL.ardoise, nrm([(A[0] + B[0]) / 2, .8, (A[2] + B[2]) / 2 - cz])); }
    F.boite(0, yt + 2.5, cz, .1, 1.1, .1, hex("#3A3530")); F.boite(0, yt + 3.15, cz, .55, .1, .1, hex("#3A3530"));
  },
  allier_tabac(F, o, R, K) {
    const l = o.l || 7.6, p = o.p || 6.4, d = p / 2, H = 6;
    alCorps(F, l, p, H, AL.creme, {socle: .25, socleCol: AL.socle});
    F.boite(0, 0, d - .02, l - .6, 2.75, .14, AL.bleu); F.matiere(3).plaque(-l / 2 + .55, .55, -.75, 2.45, d + .06, PAL.vitre).plaque(.75, .55, l / 2 - .55, 2.45, d + .06, PAL.vitre).matiere(2);
    F.plaque(-.55, 0, .55, 2.45, d + .06, fonce(AL.rouge, .7)); F.matiere(3).plaque(-.4, 1.2, .4, 2.3, d + .07, PAL.vitre).matiere(2);
    F.boite(0, 3.1, d + .02, 3.4, .62, .12, AL.rouge); if (K && K.etiquette) K.etiquette(F, "Tabac", 0, 3.41, d + .09, 3.1, .5, 96, {fond: "#C8402F", encre: "#FFF4E2", police: 'bold "Trebuchet MS", sans-serif'});
    const n = 10, x0 = -l / 2 + .35, x1 = l / 2 - .35, za = d + .1, zb = d + 1.3, ya = 2.95, yb = 2.45;
    for (let k = 0; k < n; k++) { const a = x0 + (x1 - x0) * k / n, b = x0 + (x1 - x0) * (k + 1) / n, c = k % 2 ? hex("#F4EEE2") : AL.rouge;
      F.poly([[a, ya, za], [b, ya, za], [b, yb, zb], [a, yb, zb]], c, [0, 1, 1]); F.poly([[a, yb, zb], [b, yb, zb], [b, yb - .32, zb], [a, yb - .32, zb]], c, [0, 0, 1]); }
    for (const x of [-l * .25, l * .25]) alFenetre(F, x, 3.95, 1, 1.3, d, {cadre: AL.creme2});
    F.toit(0, H, 0, l, p, 3.4, .45, AL.tuile, AL.creme);
    alCheminee(F, l * .3, -d * .3, H + 1.5, 3);
  },
  allier_boulangerie(F, o, R, K) {
    const l = o.l || 7.2, p = o.p || 6.4, d = p / 2, H = 6;
    alCorps(F, l, p, H, AL.creme, {socle: .25, socleCol: AL.socle});
    F.boite(0, 0, d + .1, l - .2, 3.2, .3, AL.bleu); F.boite(0, 3.2, d + .12, l - .1, .14, .36, fonce(AL.bleu, .8));
    if (K && K.etiquette) K.etiquette(F, "Boulangerie", 0, 2.85, d + .27, l - 1.2, .5, 96, {fond: "#3C5F92", encre: "#F7E9C8", police: 'bold "Trebuchet MS", sans-serif'});
    F.matiere(3).plaque(-l / 2 + 2.1, .7, l / 2 - .5, 2.45, d + .26, PAL.vitre).matiere(2);
    F.boite((l / 2 - .5 + -l / 2 + 2.1) / 2, .7, d + .2, l - 2.6, .12, .3, AL.creme);
    for (let k = 0; k < 5; k++) { const x = -l / 2 + 2.45 + k * (l - 3.1) / 5 + .3; F.dome(x, .9, d + .2, .28, .16, .14, [fonce(AL.pain, .8), AL.pain, melange(AL.pain, BLANC, .25)], 6); }
    F.plaque(-l / 2 + .6, 0, -l / 2 + 1.7, 2.45, d + .26, fonce(AL.bleu, .7)); F.matiere(3).plaque(-l / 2 + .75, 1.3, -l / 2 + 1.55, 2.3, d + .27, PAL.vitre).matiere(2);
    for (const x of [-l * .22, l * .22]) alFenetre(F, x, 4, 1, 1.3, d, {cadre: AL.creme2});
    F.toit(0, H, 0, l, p, 3.1, .45, AL.ardoise, AL.creme);
    alCheminee(F, -l * .28, -d * .3, H + 1.4, 2.9);
  },
  allier_lavoir(F, o) {
    const l = o.l || 7, p = o.p || 4.6, d = p / 2, H = 2.7, B = AL.bois;
    F.boite(0, -.4, 0, l + .4, .75, p + .4, AL.pierre2);
    F.boite(0, .35, 0, l - .4, .02, p - .9, AL.eau, {mat: 2});
    for (const [x0, z0, lx, lz] of [[0, d - .25, l, .5], [0, -d + .25, l, .5], [-l / 2 + .25, 0, .5, p], [l / 2 - .25, 0, .5, p]]) F.boite(x0, -.1, z0, lx, .62, lz, AL.pierre);
    const xs = [-l / 2 + .25, 0, l / 2 - .25];
    for (const x of xs) for (const z of [d - .25, -d + .25]) { F.boite(x, .5, z, .26, H - .5, .26, B);
      for (const s of [-1, 1]) if (Math.abs(x + s * .9) < l / 2) alSeg(F, x, H - .9, x + s * .9, H, z + (z > 0 ? .14 : -.14), .14, fonce(B, .85)); }
    for (const z of [d - .25, -d + .25]) F.boite(0, H, z, l, .26, .28, fonce(B, .9));
    for (const x of xs) F.boite(x, H, 0, .24, .22, p, fonce(B, .9));
    F.toit(0, H + .25, 0, l, p, 1.9, .55, AL.tuile, null);
    for (const sx of [-1, 1]) { const x = sx * (l / 2 + .01); alSegX(F, -d, H + .25, 0, H + 2.15, x, .2, B); alSegX(F, d, H + .25, 0, H + 2.15, x, .2, B); alSegX(F, -d, H + .25, d, H + .25, x, .2, B); }
  },
  allier_platane(F, o) {
    const k = o.h ? o.h / 11 : .95 + hv(F, 1) * .2, h = 3.4 * k, T = [hex("#D8CBA2"), hex("#E6DCBC")], tache = [hex("#9E9C66"), hex("#B3B07C"), hex("#8A8858")];
    F.cyl(0, -.4, 0, .5 * k, .36 * k, h + .4, 8, T[0], T[1]);
    for (let j = 0; j < 9; j++) { const a = hv(F, j + 2) * 6.283, y = .3 + hv(F, j + 20) * (h - .6), r = .47 * k - y * .03, w = .22 + hv(F, j + 30) * .2;
      F.quad([Math.cos(a - w) * r, y, Math.sin(a - w) * r], [Math.cos(a + w) * r, y, Math.sin(a + w) * r], [Math.cos(a + w) * r, y + .5, Math.sin(a + w) * r], [Math.cos(a - w) * r, y + .5, Math.sin(a - w) * r], tache[j % 3], [Math.cos(a), 0, Math.sin(a)]); }
    for (const [x, z] of [[-1, .35], [.9, -.4], [.2, 1], [-.3, -1]]) F.pointe(0, h - .5, 0, x, 1.3, z, .24 * k, 3 * k, 5, T[0], T[1]);
    F.vent(.25, h, h + 8 * k); alCouronne(F, 0, h + 2.6 * k, 0, 3.6 * k, 2.5 * k, 3.4 * k, 22, 1.25 * k, AL_F.platane);
    F.vent();
  },
  allier_chene(F, o) {
    const k = o.h ? o.h / 10 : 1 + hv(F, 1) * .2, h = 2.4 * k, T = [hex("#6A4F35"), hex("#7E6244")];
    F.cyl(0, -.4, 0, .62 * k, .48 * k, h + .4, 8, T[0], T[1]);
    for (let j = 0; j < 5; j++) { const a = j / 5 * 6.283 + hv(F, 2); F.pointe(0, h - .3, 0, Math.cos(a), .8, Math.sin(a), .3 * k, 3.4 * k, 5, T[0], T[1]); }
    F.vent(.2, h, h + 7 * k); alCouronne(F, (o.decale || 0) * k, h + 2.7 * k, 0, 4.4 * k, 2.3 * k, 4.2 * k, 26, 1.35 * k, o.repere && PAL.feuilles ? PAL.feuilles : AL_F.chene);
    F.vent();
  },
  allier_peuplier(F, o) {
    const k = o.h ? o.h / 14 : .9 + hv(F, 1) * .3, T = [hex("#B5A98A"), hex("#C9BE9F")], f = AL_F.peuplier;
    F.cyl(0, -.4, 0, .26 * k, .18 * k, 3.4 * k, 6, T[0], T[1]);
    F.vent(.3, 2 * k, 14 * k);
    for (const [y, r, ry] of [[4.2, 1.35, 2.2], [6.6, 1.25, 2.2], [8.9, 1.05, 2], [10.9, .75, 1.6]]) F.dome(0, y * k, 0, r * k, ry * k, r * k, f, 7);
    for (const [y, a] of [[5.2, .5], [7.6, 2.6], [9.6, 4.4]]) F.dome(Math.cos(a) * .7 * k, y * k, Math.sin(a) * .7 * k, .75 * k, 1.1 * k, .75 * k, [f[1], f[2], melange(f[2], hex("#E0E0A0"), .2)], 6, true);
    F.vent();
  },
});

Object.assign(OBJETS, {
  allier_vache(F, o) {
    const C = hex("#EFE6D0"), C2 = hex("#E2D6BA"), M = hex("#E7A9A0"), S = hex("#6E5A48"), br = o.broute === undefined ? hv(F, 3) < .5 : o.broute;
    F.boite(0, .75, 0, .78, .78, 1.8, C, {haut: C}); F.boite(0, .7, -.85, .72, .5, .3, C2);
    for (const [x, z] of [[-.27, .66], [.27, .66], [-.27, -.66], [.27, -.66]]) { F.boite(x, 0, z, .17, .78, .19, C2); F.boite(x, 0, z, .18, .1, .2, S); }
    const hy = br ? .32 : 1.25, hz = br ? 1.15 : 1.12;
    F.boite(0, br ? .5 : 1.05, .95, .46, .42, .45, C);
    F.boite(0, hy, hz, .4, .44, .46, C); F.boite(0, hy - .02, hz + .27, .34, .24, .1, M);
    for (const sx of [-1, 1]) F.boite(sx * .27, hy + .3, hz - .1, .18, .08, .08, C2);
    F.boite(0, .9, -1.02, .06, .55, .06, C2);
  },
  allier_haie(F, o) {
    const l = o.l || 8, n = Math.max(2, Math.round(l / 2.2)), f = [hex("#2A6128"), hex("#3A7A2C"), hex("#4E8E32")], H = 1.25;
    F.vent(.08, .4, 1.8);
    F.boite(0, -.2, 0, l, H + .2, 1.2, f[1], {haut: f[2]});
    for (let k = 0; k < n; k++) { const x = -l / 2 + (k + .5) * l / n, r = l / n * .62; F.dome(x, H - .05, (hv(F, k + 9) - .5) * .2, r, .38 + hv(F, k + 5) * .2, .68, f, 12, true); }
    F.vent();
  },
  allier_poteau(F) { const B = hex("#7A5A3C"), I = hex("#E8E4DA");
    F.cyl(0, -.3, 0, .13, .1, 8.3, 6, B, fonce(B, 1.1)); F.boite(0, 7.3, 0, 1.6, .14, .14, fonce(B, .9));
    for (const x of [-.65, 0, .65]) F.cyl(x, 7.44, 0, .06, .05, .2, 5, I, I); },
  allier_croix(F) { const P = hex("#B9AA90"), P2 = hex("#A3947A");
    F.boite(0, -.2, 0, 1.3, .45, 1.3, P2); F.boite(0, .25, 0, .9, .45, .9, P); F.boite(0, .7, 0, .32, 2.2, .32, P); F.boite(0, 2.3, 0, 1.1, .28, .3, P); F.boite(0, 2.9, 0, .28, .3, .28, P); },
  allier_monument(F) { const P = AL.pierre, P2 = AL.pierre2;
    F.boite(0, -.2, 0, 2.6, .5, 2.6, P2); F.boite(0, .3, 0, 2, .45, 2, P); F.boite(0, .75, 0, 1.3, 1.6, 1.3, P);
    F.cyl(0, 2.35, 0, .62, .25, 3.1, 4, P, melange(P, BLANC, .1)); F.plaque(-.4, 1.2, .4, 2.05, .66, hex("#5A5046"));
    for (const [a, c] of [[0, "#2E4E9A"], [2.1, "#F2EEE6"], [4.2, "#C8302C"]]) F.dome(Math.cos(a) * .22, 1.05 + Math.sin(a) * .22, .7, .16, .16, .1, [hex(c), hex(c), hex(c)], 5); },
  allier_fontaine(F) { const P = AL.pierre, P2 = AL.pierre2;
    F.cyl(0, -.2, 0, 1.55, 1.55, .8, 8, P2, P); F.cyl(0, .55, 0, 1.3, 1.3, .03, 8, AL.eau, AL.eau);
    F.boite(0, -.2, 0, .55, 2.1, .55, P); F.cyl(0, 1.9, 0, .4, .05, .45, 4, P2, P2); F.boite(0, 1.45, .35, .08, .08, .3, hex("#5A5550")); },
});

Object.assign(OBJETS, {
  allier_chene_a(F, o) {
    const k = (o.h ? o.h / 10 : .85 + hv(F, 1) * .35) * (o.ech || 1), a = hv(F, 2) * 6.28, ax = Math.cos(a), az = Math.sin(a), T = [hex("#5E4632"), hex("#735A40")];
    const h = 2.2 * k, lx = ax * .35 * k, lz = az * .35 * k;
    F.cyl(0, -.4, 0, .55 * k, .42 * k, h + .4, 7, T[0], T[1]);
    for (const [da, dy, lg] of [[0, .85, 3.6], [2.2, .7, 2.6], [-2, .6, 2.4]]) { const b = a + da; F.pointe(lx * .5, h - .25, lz * .5, Math.cos(b), dy, Math.sin(b), .26 * k, lg * k, 5, T[0], T[1]); }
    const rx = 4.6 * k, ry = 2.5 * k, rz = 4 * k, cy = h + 2.6 * k, f = AL_F.chene;
    F.vent(.2, h, cy + ry);
    alCime(F, lx * 2.2, cy, lz * 2.2, rx * 1.05, ry * 1.2, rz * 1.05, alTouffes(F, rx, ry, rz, 11, ax * .8, az * .8, 1.9 * k, 70).map(([x, y, z, r]) => [x + lx * 2.2, y + cy, z + lz * 2.2, r]), f);
    F.vent();
  },
});
if (VEGE) {
  const haieAvant = OBJETS.allier_haie;
  OBJETS.allier_haie = function (F, o) {
    const l = o.l || 8, H = .95, f = [hex("#2A6128"), hex("#3A7A2C"), hex("#5E9634")], n = Math.max(2, Math.round(l / 1.6));
    F.vent(.06, .3, 1.4); F.boite(0, -.2, 0, l, H + .2, 1.1, f[1], {haut: f[2]});
    const T = []; for (let j = 0; j < n; j++) T.push([-l / 2 + (j + .5) * l / n, H - .05 + hv(F, j + 3) * .08, (hv(F, j + 9) - .5) * .15, Math.min(.75, l / n * .7)]);
    alCime(F, 0, H - .5, 0, l / 2 + .6, .9, .9, T, f, {m: .8, bas: -.2}); F.vent(); };
  OBJETS.arbre = (F, o, R, K) => OBJETS.allier_chene_a(F, Object.assign({}, o, {ech: .72 * (o.ech || 1)}), R, K);
  OBJETS.allier_chene = OBJETS.allier_chene_a;
}

Object.assign(OBJETS, {
  allier_portail(F, o) {
    if (typeof SOLS_PILOTE === "undefined" || !SOLS_PILOTE) return;
    const B = hex("#8C6A48"), B2 = hex("#A0805C"), G = [hex("#ADA48E"), hex("#9C937D")], l = o.l || 3.6;
    for (let j = 0; j < 9; j++) { const z0 = .15 + j * .55, w = l / 2 + 1.9 - j * .18 + (hv(F, j + 20) - .5) * .9, dx = (hv(F, j + 30) - .5) * .6; F.tapis(-w + dx, z0, w + dx, z0 + .6, j % 3 ? G[0] : G[1], .72, 2); }
    for (const sx of [-1, 1]) F.boite(sx * (l / 2 + .12), -.3, 0, .2, 1.55, .2, B);
    const ou = 1.05, dx = Math.cos(ou), dz = -Math.sin(ou), hx = -l / 2 + .12, nx = dz, nz = -dx;
    const latte = (a, b, ya, yb, e) => { const A = [hx + dx * a, ya, dz * a], Bq = [hx + dx * b, yb, dz * b], q = [[A[0], A[1], A[2]], [Bq[0], Bq[1], Bq[2]], [Bq[0], Bq[1] + e, Bq[2]], [A[0], A[1] + e, A[2]]];
      F.quad(q[0], q[1], q[2], q[3], B2, [nx, 0, nz]); F.quad(q[1], q[0], q[3], q[2], B2, [-nx, 0, -nz]); };
    for (let j = 0; j < 5; j++) latte(0, l - .2, .22 + j * .26, .22 + j * .26, .09);
    for (const a of [.05, l - .3]) for (let y = .12; y < 1.4; y += .2) latte(a, a + .1, y, y, .2);
    latte(.1, l - .35, .25, 1.2, .08);
  },
});

// Silhouettes irrégulières. Couronnes fermées et anneaux sans inversion de hauteur.
function feuillagePuys(F,o){
 const {variante:v,essence:e,plan:p}=o;
 const ton=(c,n)=>hex(c).map(t=>t*n);
 const a=ton(['#3f6651','#295857','#456b53','#586f45'][e],.9+.2*v);
 const b=ton(['#8ba64b','#518973','#7fa453','#abab54'][e],.91+.14*v);
 const bois=hex(e===2?'#887557':'#564638'),haut=[0,1,0],bas=[0,-1,0],loin=p===2;
 const tau=Math.PI*2;
 function masse(x,y,z,r,h,d,n,k){
  const bascule=k*2.7,vent=.16*Math.sin(7*v+k);
  const pied=[x+.08*r,y-h*.74,z],tete=[x+r*(vent-.11),y+h*.93,z+.15*d],bord=[],dos=[];
  for(let i=0;i<n;i++){
   const t=tau*i/n+bascule,C=Math.cos(t),S=Math.sin(t),R=.96+.16*Math.sin(3*t+k)+.09*Math.cos(5*t-k);
   bord.push([x+r*C*R,y+h*(.12*Math.sin(3*t+k)+.086*C-.06),z+d*S*R]);
   dos.push([x+r*(.78*C*R+vent-.06),y+h*(.62+.18*Math.sin(t*3-k)),z+d*(.77*S*R+.03)])
  }
  for(let i=0;i<n;i++){
   const j=(i+1)%n,u=bord[i],w=bord[j],U=dos[i],W=dos[j];
   const lit=Math.sin(tau*(i+.4)/n+bascule-.56)>-.36;
   F.tri(pied,u,w,a,bas);
   F.tri(u,U,w,lit?b:a,lit?haut:bas);
   F.tri(w,U,W,lit?b:a,lit?haut:bas);
   F.tri(U,tete,W,b,haut)
  }
 }
 if(loin){
  F.cyl(0,-1.4,0,.26,.092,6.6,3,bois);
  const conif=e===1,N=conif?6:9;
  for(let j=0;j<(conif?2:1);j++){
   const Y=conif?2.12+2.67*j:5.15+v*.74,R=conif?2.78-j*.99:3.34;
   const sommet=[(v-.53)*(conif?1.2:2.4),Y+(conif?4.6+v:1.75+v),.4*Math.cos(17*v)],pied=[0,Y-(conif?.12:2.08),0],ring=[];
   for(let i=0;i<N;i++){
    const t=i*tau/N+v*3+j*.52,r=R*(1+.18*Math.sin(t*3+v)+.09*Math.cos(5*t+v*13));
    ring.push([r*Math.cos(t),Y+(conif?.54:.95)*Math.cos(t*3+.6)+.19*Math.sin(t),r*Math.sin(t)])
   }
   for(let i=0;i<N;i++){
    const u=ring[i],w=ring[(i+1)%N],lit=(u[2]+w[2])-.45*(u[0]+w[0])>-.72*R;
    F.tri(u,sommet,w,lit?b:a,lit?haut:bas);
    if(!conif||!j)F.tri(pied,u,w,a,bas)
   }
  }
  return
 }
 if(!loin){
  const sol=(x,z)=>[x,solLocal(F,x,z)+.034/F.k,z],c=sol(.15,0),ombre=hex('#496744');
  for(let i=0;i<7;i++){
   const t=i*tau/7,u=(i+1)*tau/7;
   F.tri(c,sol(Math.cos(u)*1.13,Math.sin(u)*.86),sol(Math.cos(t)*1.13,Math.sin(t)*.86),ombre,bas)
  }
 }
 F.cyl(0,-.7,0,e===0?.34:.24,.115,5.75,loin?4:6,bois);
 if(e===1){
  // Une peau continue, sans cônes emboîtés. Deux niveaux de rameaux et une flèche.
  const n=p?7:10,etages=3,hauteur=8.35+2.35*v,rayon=2.63+.54*Math.sin(10*v);
  const axe=h=>[(v-.5)*h*.104,h,.22*Math.sin(h*.4+v)];
  let prev;
  function couronne(y,r,phase,decoupe,ombre){
    const pts=[];
    for(let i=0;i<n;i++){
      const t=tau*(v+i/n)+phase, pointe=i%2===0;
      const hauteurLocale=y+(pointe?-.32:.18)*decoupe+.18*Math.sin(3*t+phase+v*6);
      const a0=axe(hauteurLocale),R=r*((pointe?1:.73)+.16*Math.sin(3*t+phase*2)+.09*Math.sin(5*t+v*8));
      pts.push([a0[0]+R*Math.cos(t),hauteurLocale,a0[2]+R*Math.sin(t)])
    }
    for(let i=0;i<n;i++){
      const j=(i+1)%n,u=pts[i],w=pts[j],clair=!ombre&&u[2]+w[2]-.63*(u[0]+w[0])>-.64*r;
      const col=clair?b:a,nor=clair?haut:bas;
      if(prev){
        F.tri(prev[i],u,prev[j],col,nor);
        F.tri(prev[j],u,w,col,nor);
      }else F.tri(axe(y+.29),u,w,a,bas)
    }
    prev=pts
  }
  for(let j=0;j<etages;j++){
    const y=1.52+v*.49+j*(hauteur-4.81)/(etages-1),r=rayon*(1-.54*j/(etages-1))*(1+.09*Math.sin(j*4+v*16)),phase=.24*j;
    // Rameaux décalés en hauteur, sans ajouter un étage complet.
    if(!p){
      const a=v*tau+j*2.39,x=Math.cos(a)*r*.86,z=Math.sin(a)*r*.86;
      masse(x,y+.27,z,r*.42,.61,r*.44,5,a);
    }
    couronne(y,r,phase,1,true);
    if(j+1<etages)couronne(y+1.26,r*.61,phase+.1,.33,false)
  }
  for(let i=0;i<n;i++){
    const u=prev[i],w=prev[(i+1)%n],l=u[2]+w[2]-.63*(u[0]+w[0])>-.54;
    F.tri(u,axe(hauteur),w,l?b:a,l?haut:bas)
  }
  return
 }
 // Ports élancé, étalé et arrondi. Répartir les volumes existants sur les charpentières.
 const hautPort=e===2,R=hautPort?1.46+v*.45:e===3?3.16:2.77,H=hautPort?3.53:e===3?1.83:2.2;
 const y=5.8+v*.76;
 masse(-.27+.42*Math.sin(9*v),y,.32*Math.cos(11*v),R,H,R*.94,p?7:10,v);
 for(let i=0;i<(loin?2:p?2:4);i++){
  const t=v*tau+i*2.4,r=R*(.76+.18*Math.sin(3*t)),x=r*Math.cos(t),z=r*Math.sin(t),cy=y-.55+1.16*Math.sin(t*2.13);
  if(!loin)F.pointe(0,2.1,0,x,cy-2.1,z,.157,Math.hypot(x,cy-2.1,z),5,bois);
  masse(x,cy,z,R*(.71+.12*Math.cos(t*3)),H*(.78+.14*Math.sin(t*4)),R*.65,p?5:7,t);
  if(p===0&&i%2===0)masse(x*1.32,cy+.68,z*1.32,R*.405,H*.44,R*.44,6,t+.9)
 }
}


OBJETS.puys_arbre = feuillagePuys;

OBJETS.puys_talus = function(F,o) {
  const roche=o.roche, v=o.variante;
  const gris=hex("#555764"), reflet=hex("#969087"), vert=hex("#496645"), or=hex(v>.87?"#A69840":"#829748");
  // Remplacer la troisième masse par des touffes larges, ancrées au terrain.
  const sec=hex(v>.65?"#B4A65D":"#95A354");
  for(let i=0;i<7;i++){
    const t=i*2.4+v*8,r=.66+.59*Math.sin(i*7+v)**2;
    const x=r*Math.cos(t),z=r*Math.sin(t),h=.16+.25*Math.cos(i*13+v*3)**2;
    for(let j=-1;j<=1;j++){
      const a=t+j*1.94,dx=.105*Math.cos(a),dz=.105*Math.sin(a);
      const X=x+j*.095,Z=z+.06*j,y=solLocal(F,X,Z)-.055;
      F.tri([X-dx,y,Z-dz],[X+.11*j+.08,y+h*(j?1:1.32),Z-dx],[X+dx,y,Z+dz],j===1?vert:j?or:sec,[0,1,0]);
    }
  }
  for(let i=0;i<2;i++){
    const x=[0,-.71,.66][i], z=[0,.23,-.33][i], h=[.85,.48,.46][i]*(.6+v*.42)*(roche?1.21:.76);
    const y=solLocal(F,x,z), n=5;
    const anneau=(r,dy)=>Array.from({length:n},(_,k)=>{
      const u=6.2831853*k/n+v;
      return [x+r*Math.cos(u)*(1+.18*Math.cos(3*u)),y+dy+h*.14*Math.sin(3*u),z+.78*r*Math.sin(u)];
    });
    const base=anneau(h,-.88),milieu=anneau(h*.91,h*.44),dessus=anneau(h*.64,h*.83);
    for(let k=0;k<n;k++){
      const l=(k+1)%n;
      F.quad(base[k],milieu[k],milieu[l],base[l],roche?gris:vert,[0,-1,0]);
      F.quad(milieu[k],dessus[k],dessus[l],milieu[l],roche?gris:or,[0,1,0]);
      F.tri(dessus[k],[x,y+h,z],dessus[l],roche?reflet:or,[0,1,0]);
    }
  }
};

OBJETS.puys_pre=function(F,o){
  const bois=hex("#795544"), soleil=hex("#C19462"), vert=hex("#356660"), fer=hex("#263D42");
  const sol=(x,z)=>solLocal(F,x,z), h=.98;
  function poteau(x,z,fort=false){
    const l=fort ? .21:.135, y=sol(x,z);
    F.boite(x,y-.25,z,l,h+.4+(fort ? .18:0),l,bois,{haut:soleil,devant:soleil});
  }
  function traverse(x,z,X,Z,y,Y,r,c){
    const L=Math.hypot(X-x,Z-z),dx=(Z-z)*r/L,dz=(x-X)*r/L;
    const a=[x+dx,y,z+dz],b=[X+dx,Y,Z+dz],d=[x-dx,y,z-dz],e=[X-dx,Y,Z-dz];
    const up=p=>[p[0],p[1]+r*2,p[2]];
    F.quad(a,b,up(b),up(a),c,[dx/r,0,dz/r]);
    F.quad(e,d,up(d),up(e),c,[-dx/r,0,-dz/r]);
    F.quad(up(a),up(b),up(e),up(d),c===bois?soleil:c,[0,1,0]);
  }
  for(const cote of [-1,1]){
    let x=2*cote,z=0;
    poteau(x,z,true);
    const segment=(X,Z)=>{
      poteau(X,Z);
      for(const hauteur of [.43,.86])traverse(x,z,X,Z,sol(x,z)+hauteur,sol(X,Z)+hauteur,.044,bois);
      x=X;z=Z;
    };
    for(let i=5;i<=o.max;i+=3)segment(i*cote,0);
    for(let j=2.7;j<=11;j+=2.7)segment(x,j);
  }
  const a=sol(-2,0),b=sol(2,0);
  for(const h of [.22,.64,1.06])traverse(-1.92,0,1.92,0,a+h,b+h,.061,vert);
  traverse(-1.92,-.065,1.92,-.065,a+.22,b+1.06,.048,vert);
  for(const x of [-1.87,1.87])F.boite(x,(x<0?a:b)+.21,0,.1,.97,.135,fer);

  for(const sg of [-1,1]){
    function tranche(i){
      const z=-2.25+i*.51, x=sg*.81+.04*Math.sin(i*.88+sg)+.023*Math.max(0,z)**2;
      const w=.245*Math.sin(Math.PI*(i+.1)/12.2)*(.89+.1*Math.sin(i*2+sg));
      return [x-w,x+w].map(u=>[u,sol(u,z)+.024,z])
    }
    for(let i=0;i<12;i++){
      const [a,b]=tranche(i),[d,c]=tranche(i+1);
      const t=Math.abs(i-4.5);
      F.quad(a,d,c,b,hex(t<1.6?'#A89C66':t<3.6?'#909659':'#809154'),[0,1,0]);
    }
  }
};
