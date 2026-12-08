/* ============ Pathetico monde (9/12) : l'architecture à l'essai, en trois styles ============ */
// Kiki (9/12, après son premier tour du bourg) : « une maison, c'est un cube avec un toit et des fenêtres, pas d'architecture réelle ; un monde 3D
// un peu triste, sans vie, sans style ». Trois styles bien différents, chacun d'après une de ses références, à choisir sur images :
//   ?archi=conte : Sea of Thieves. Des maisons de conte, de travers : un rez-de-chaussée de pierre, des étages à colombages qui avancent sur la rue,
//                  chacun un peu décalé, un grand pignon sur rue aux tuiles en rangées qui s'affaissent, des cheminées tordues, des enseignes pendues
//                  à des potences, des oriels, des jardinières, du linge.
//   ?archi=belle : Expédition 33. Des immeubles Belle Époque : pierre crème à refends, corniches à chaque étage, hautes portes-fenêtres à balcons
//                  de fer, un toit de zinc à la Mansart percé de lucarnes, des souches de cheminée ; au rez-de-chaussée des devantures de bois peint
//                  et des stores à rayures.
//   ?archi=sud   : la Nouvelle-Orléans. Des maisons de bois de couleur franche (planches à clin), de profondes galeries sur poteaux, plafond
//                  bleu ciel, des fougères suspendues, des guirlandes d'ampoules, des volets à persiennes.
// Partout, un peu de vie : des pigeons sur les faîtages, des pots de fleurs, des vélos contre les murs.
// Sans ?archi, rien ne change. Ce fichier remplace seulement les recettes que pose une ville (maison_pente, magasin_pente, immeuble_pente,
// facade_galerie). Repère de chaque recette : la façade regarde +z, x le long de la rue, y vers le haut, 0 = le seuil.
const AR_STYLES = ["conte", "belle", "sud"];
let AR_CHOIX;
function archi() { if (AR_CHOIX === undefined) { try { const a = ARGS.get("archi"); AR_CHOIX = AR_STYLES.includes(a) ? a : null; } catch (e) { AR_CHOIX = null; } } return AR_CHOIX; }
const AR = {
  conte: {murs: ["#EEDDB6", "#E9C996", "#F3E5C8", "#DFC69A", "#EBD2A8", "#E2B98A", "#D9CFB0"].map(hex), bois: hex("#4A3122"), bois2: hex("#6B4630"),
    pierre: ["#8E8577", "#A79D8B", "#BDB29D", "#9A8F7B"].map(hex), toits: ["#58687A", "#8E4535", "#6B5443", "#4D5F51", "#7C3B33", "#3F4C5E"].map(hex),
    volets: ["#3E6B5A", "#73372F", "#3D5A80", "#8E6B2C", "#5B3F63"].map(hex), fleurs: ["#D8432F", "#F08AA0", "#F7F1E2", "#F2C440", "#A45BC0"].map(hex)},
  belle: {pierre: hex("#E8DCC3"), pierre2: hex("#D9CAAC"), pierre3: hex("#F1E8D6"), zinc: hex("#7E8C9A"), zinc2: hex("#6D7A88"), ardoise: hex("#56606C"), fer: hex("#24292E"),
    devantures: ["#2F5B45", "#6E2A2E", "#24395E", "#B88A26", "#3A3A3C", "#6E4466", "#2E5E66"].map(hex), toile: hex("#F2EAD8"),
    stores: ["#C8483C", "#2F6B4E", "#27416C", "#D69A2E", "#7A3550"].map(hex), brique: hex("#A0604A"), pots: hex("#C9743C"), portes: ["#22473A", "#3B2A22", "#1F3550", "#5A1F24"].map(hex)},
  sud: {murs: ["#E98C7E", "#F2C46B", "#7CC9B7", "#A996D6", "#79AEDB", "#EE9DBF", "#9CCB7E", "#F4A261", "#E6E08A"].map(hex), blanc: hex("#F6F1E6"),
    volets: ["#2F5D50", "#2D4E7E", "#7B2D36", "#3A3A3A", "#5E3F75"].map(hex), toits: ["#66707E", "#7E4E3E", "#4E6B5B", "#5A5F6B"].map(hex), ciel: hex("#A9D9E6"), fer: hex("#22272C")},
};
const AR_FEUILLES = ["#3F7030", "#4E8238", "#62983F"].map(hex), AR_PIGEON = ["#5E6470", "#7A818C", "#9AA1AA"].map(hex), AR_LAMPE = hex("#FFE3A0");
const arPris = (F, liste, k) => liste[Math.floor(hv(F, k) * liste.length) % liste.length];
const arNorm = (a, b, c) => { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]; return nrm([u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]); };
/* un quadrilatère à une couleur par coin (a, b, c, d dans l'ordre) ; vers : de quel côté il regarde, à peu près (sinon d'après l'ordre des coins) */
function arQuad(F, a, b, c, d, ca, cb, cc, cd, vers, mat) {
  let N = arNorm(a, b, c); if (vers && N[0] * vers[0] + N[1] * vers[1] + N[2] * vers[2] < 0) N = [-N[0], -N[1], -N[2]];
  const m = mat === undefined ? F.md : mat, i0 = F.p.length; F.l(a, N, ca, m); F.l(b, N, cb, m); F.l(c, N, cc, m); F.l(a, N, ca, m); F.l(c, N, cc, m); F.l(d, N, cd, m); F.ranger([a, b, c, d], N, i0); }
/* un bloc droit dont les murs vont d'une couleur en bas (bas) à une autre en haut (haut) : la crasse au pied, la lumière en haut */
function arBloc(F, x0, x1, y0, y1, z0, z1, col, o = {}) {
  const b = o.bas || fonce(col, .8), h = o.haut || col, bs = fonce(b, .97), hs = fonce(h, .97);
  arQuad(F, [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], b, b, h, h, [0, 0, 1]);
  if (o.dos !== false) arQuad(F, [x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], bs, bs, hs, hs, [0, 0, -1]);
  arQuad(F, [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], bs, bs, hs, hs, [1, 0, 0]);
  arQuad(F, [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], bs, bs, hs, hs, [-1, 0, 0]);
  if (o.dessus !== false) F.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], o.dessus || h, [0, 1, 0]);
  if (o.dessous) F.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], o.dessous, [0, -1, 0]); }
/* un toit de tuiles en rangées : chaque rangée dépasse un peu de celle du dessus (une marche d'ombre), d'un ton un peu différent ; le faîte peut
   s'affaisser au milieu (sag). rue : le faîte va vers la rue (un pignon sur rue), sinon le long de la rue. Rend P(u, côté, t) : un point du toit. */
function arToit(F, x0, x1, z0, z1, y, h, col, o = {}) {
  const rue = !!o.rue, deb = o.deb === undefined ? .4 : o.deb, debB = o.debB === undefined ? deb : o.debB, sag = o.sag || 0, pas = o.pas || .45, lev = o.lev === undefined ? .07 : o.lev, nseg = o.seg || 4, jit = o.jit === undefined ? .07 : o.jit;
  const ua = (rue ? z0 : x0) - debB, ub = (rue ? z1 : x1) + debB, V = (rue ? x1 - x0 : z1 - z0) / 2, cv = rue ? (x0 + x1) / 2 : (z0 + z1) / 2, L = Math.hypot(V, h), t0 = -deb / V;
  const P = (u, s, t, e = 0) => { const m = 2 * (u - ua) / (ub - ua) - 1, yy = y + h * t - sag * Math.max(0, t) * (1 - m * m), v = cv + s * V * (1 - t), nv = s * h / L * e, ny = V / L * e; return rue ? [v + nv, yy + ny, u] : [u, yy + ny, v + nv]; };
  const out = s => rue ? [s * h, V, 0] : [0, V, s * h], nr = Math.max(2, Math.round((1 - t0) * L / pas));
  for (const s of [-1, 1]) for (let r = 0; r < nr; r++) {
    const ta = t0 + (1 - t0) * r / nr, tb = t0 + (1 - t0) * (r + 1) / nr, k = 1 + (hv(F, 40 + r * 3 + (s > 0 ? 1 : 0)) - .5) * 2 * jit, c = [col[0] * k, col[1] * k, col[2] * k], cs = fonce(c, .8);
    for (let g = 0; g < nseg; g++) { const u0 = ua + (ub - ua) * g / nseg, u1 = ua + (ub - ua) * (g + 1) / nseg; arQuad(F, P(u0, s, ta, lev), P(u1, s, ta, lev), P(u1, s, tb), P(u0, s, tb), c, c, cs, cs, out(s)); } }
  const rive = o.rive || fonce(col, .55), ep = o.ep || .22;
  for (const s of [-1, 1]) { const A = P(ua, s, t0, lev), B = P(ub, s, t0, lev); arQuad(F, A, B, [B[0], B[1] - ep, B[2]], [A[0], A[1] - ep, A[2]], rive, rive, rive, rive, rue ? [s, 0, 0] : [0, 0, s]); }   // la rive basse
  for (const u of [ua, ub]) for (const s of [-1, 1]) { const A = P(u, s, t0, lev), B = P(u, s, 1, 0), dir = u === ua ? -1 : 1; arQuad(F, A, B, [B[0], B[1] - ep, B[2]], [A[0], A[1] - ep, A[2]], rive, rive, rive, rive, rue ? [0, 0, dir] : [dir, 0, 0]); }   // les rives des pignons, épaisses
  const crete = fonce(col, .72);   // le faîtage : un boudin de tuiles
  for (let g = 0; g < nseg; g++) { const u0 = ua + (ub - ua) * g / nseg, u1 = ua + (ub - ua) * (g + 1) / nseg, T = u => { const p = P(u, 1, 1); return [p[0], p[1] + .13, p[2]]; };
    for (const s of [-1, 1]) arQuad(F, P(u0, s, .93, .06), P(u1, s, .93, .06), T(u1), T(u0), crete, crete, melange(crete, BLANC, .1), melange(crete, BLANC, .1), [rue ? s : 0, 1, rue ? 0 : s]); }
  if (o.pignon) { if (rue) for (const [z, dir] of [[z0, -1], [z1, 1]]) F.poly([[x0, y, z], [x1, y, z], [cv, y + h, z]], o.pignon, [0, 0, dir]); else for (const [x, dir] of [[x0, -1], [x1, 1]]) F.poly([[x, y, z0], [x, y, z1], [x, y + h, cv]], o.pignon, [dir, 0, 0]); }
  return P; }
/* une cheminée : sa souche (tordue : deux morceaux décalés), son chapeau, ses pots */
function arCheminee(F, x, z, y0, h, col, o = {}) {
  const w = o.w || .62, e = o.e || .62, dx = o.tord || 0, cap = o.cap || fonce(col, .75);
  F.boite(x, y0, z, w, h * .55, e, col); F.boite(x + dx, y0 + h * .55, z, w * .94, h * .45, e * .94, melange(col, BLANC, .06));
  F.boite(x + dx, y0 + h, z, w + .16, .14, e + .16, cap);
  for (let k = 0; k < (o.pots || 0); k++) { const px = x + dx + (o.pots > 1 ? (k / (o.pots - 1) - .5) * (w - .22) : 0); F.cyl(px, y0 + h + .14, z, .1, .085, .34, 7, o.potCol || hex("#C9743C"), o.potCol || hex("#D98A4E")); } }
/* une fenêtre : son encadrement (quatre côtés), sa vitre, ses petits bois, son appui ; options : volets, jardinière, rideau, arc */
function arFenetre(F, x, y, w, h, z, S) {
  const e = S.ep || .11, cad = S.cadre, xa = x - w / 2, xb = x + w / 2;
  F.matiere(3).plaque(xa, y, xb, y + h, z + .012, PAL.vitre).matiere(2);
  if (S.rideau) { const r = S.rideau, hr = h * (.28 + .2 * (S.hr || 0)); F.plaque(xa + .04, y + h - hr, xb - .04, y + h - .03, z + .02, r); F.plaque(xa + .04, y + .05, xa + w * .2, y + h - hr, z + .02, r); }
  F.boite(x, y + h, z, w + 2 * e, e, .1 + (S.saillie || 0), cad); F.boite(xa - e / 2, y, z, e, h, .1, cad); F.boite(xb + e / 2, y, z, e, h, .1, cad);
  F.boite(x, y - .1, z + .03, w + 2 * e + .14, .1, .2 + (S.saillie || 0), S.appui || cad);
  const bois = S.bois || cad; if (S.croix) { F.boite(x, y, z + .02, .06, h, .05, bois); F.boite(x, y + h * .62, z + .02, w, .06, .05, bois); }
  if (S.carreaux) { for (let k = 1; k < S.carreaux; k++) F.boite(xa + w * k / S.carreaux, y, z + .02, .05, h, .05, bois); for (let k = 1; k < 3; k++) F.boite(x, y + h * k / 3, z + .02, w, .05, .05, bois); }
  if (S.meneau) F.boite(x, y, z + .02, .06, h, .05, bois);
  if (S.volet) { const vw = w * .52; for (const sg of [-1, 1]) { const cx = x + sg * (w / 2 + e + vw / 2 + .02); F.boite(cx, y - .02, z + .02, vw, h + .04, .05, S.volet);
      const n = Math.max(3, Math.round(h / .28)); for (let k = 1; k < n; k++) F.boite(cx, y + h * k / n, z + .07, vw - .1, .045, .02, fonce(S.volet, .78)); } }
  if (S.fleurs) { const bx = w + .1; F.boite(x, y - .36, z + .2, bx, .26, .28, S.jard || fonce(cad, .7)); const n = Math.max(3, Math.round(bx / .2));
    for (let k = 0; k < n; k++) { const fx = x - bx / 2 + .08 + (bx - .16) * k / (n - 1), c = S.fleurs[(k + Math.floor((S.hr || 0) * 7)) % S.fleurs.length]; F.dome(fx, y - .1, z + .22, .13, .12, .12, AR_FEUILLES, 5); F.dome(fx + .03, y - .02, z + .26, .08, .07, .08, [fonce(c, .8), c, melange(c, BLANC, .2)], 5); } } }
/* une porte : son chambranle, son vantail à panneaux, sa poignée, son imposte vitrée, sa marche */
function arPorte(F, x, w, h, z, col, S = {}) {
  const cad = S.cadre || fonce(col, .7);
  F.boite(x, 0, z, w + .26, h + .14, .1, cad); F.boite(x, 0, z + .04, w, h - (S.imposte ? .5 : 0), .08, col);
  for (const [a, b] of [[.25, .48], [.56, .9]]) for (const sg of [-1, 1]) { const hh = h - (S.imposte ? .5 : 0); F.boite(x + sg * w * .23, hh * a, z + .1, w * .34, hh * (b - a), .03, fonce(col, .85)); }
  if (S.imposte) F.matiere(3).plaque(x - w / 2, h - .46, x + w / 2, h - .04, z + .06, PAL.vitre).matiere(2);
  F.boite(x + w * .36, h * .45, z + .13, .07, .07, .08, PAL.or ? PAL.or[1] : hex("#C9A24A"));
  F.boite(x, -.3, z + .2, w + .5, .32, .42, S.marche || PAL.pierre[2]); }
/* un pigeon : un corps, une tête, posé sur (x, y, z) et tourné de « a » */
function arPigeon(F, x, y, z, a) { const c = Math.cos(a), s = Math.sin(a); F.dome(x, y + .09, z, .1, .08, .07, AR_PIGEON, 5); F.boule(x + c * .09, y + .17, z + s * .09, .045, .045, .045, AR_PIGEON, 0); F.boite(x - c * .12, y + .08, z - s * .12, .06, .03, .06, AR_PIGEON[0]); }
/* un vélo garé, de profil contre un mur (le long de x), devant z */
function arVelo(F, x, z, col) { const r = .33, fer = hex("#2A2E33"); for (const dx of [-.52, .52]) { F.arche(x + dx, r, z, r - .045, r, fer, 10); F.arche(x + dx, r, z + .001, -r + .045, -r, fer, 10); }
  const Q = (a, b, e = .045) => { const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy), nx = -dy / L * e, ny = dx / L * e; F.quad([a[0] + nx, a[1] + ny, z + .01], [a[0] - nx, a[1] - ny, z + .01], [b[0] - nx, b[1] - ny, z + .01], [b[0] + nx, b[1] + ny, z + .01], col, [0, 0, 1]); };
  const R = [x - .52, r], Av = [x + .52, r], Pe = [x - .05, r], Se = [x - .2, r + .52], Gu = [x + .38, r + .62]; Q(R, Pe); Q(Pe, Se); Q(R, Se); Q(Se, Gu); Q(Pe, Gu); Q(Gu, Av);
  F.boite(Se[0] - .02, Se[1] + .04, z + .01, .26, .07, .12, fer); F.boite(Gu[0] + .02, Gu[1] + .1, z + .01, .08, .05, .5, fer); F.boite(x + .7, r + .3, z, .28, .2, .3, hex("#B88A4E")); }
/* le coin de vie devant une boutique : selon la boutique, des tonneaux, des caisses de fruits, un chevalet, un vélo, des pots de fleurs */
function arDevant(F, x0, x1, z, nom, sty, h) {
  const k = Math.floor(h * 997);
  if (k % 3 === 0) arVelo(F, x0 + 1.2, z + .25, sty === "belle" ? hex("#2F5B45") : sty === "sud" ? hex("#D8432F") : hex("#6E3B2A"));
  if (sty === "conte") { if (k % 2) for (const [dx, dz] of [[0, .4], [.7, .5]]) F.cyl(x1 - .9 - dx, -.1, z + dz, .3, .3, .85, 8, hex("#7A5232"), hex("#8C6240"), hex("#5E3E26")); else { F.boite(x1 - 1.1, -.05, z + .4, .7, .5, .5, hex("#9C7448")); F.dome(x1 - 1.1, .45, z + .4, .32, .12, .22, [hex("#B8362A"), hex("#D8432F"), hex("#F07A5E")], 6); } }
  if (sty === "belle") { F.cyl(x0 + .4, 0, z + .35, .26, .3, .5, 8, AR.belle.pots, fonce(AR.belle.pots, 1.1)); F.dome(x0 + .4, .55, z + .35, .38, .5, .38, AR_FEUILLES, 6); F.cyl(x1 - .4, 0, z + .35, .26, .3, .5, 8, AR.belle.pots, fonce(AR.belle.pots, 1.1)); F.dome(x1 - .4, .55, z + .35, .38, .5, .38, AR_FEUILLES, 6); }
  if (sty === "sud" && k % 2) { const c = hex("#3A3530"); F.boite(x1 - 1, 0, z + .5, .6, 1, .06, c); F.boite(x1 - 1, .55, z + .54, .5, .35, .02, hex("#F4F0E4")); } }

/* ---------- le style « conte » (Sea of Thieves) ---------- */
function arConte(F, o, sorte) {
  const S = AR.conte, l = o.l || 8.4, p = o.p || 6, d = p / 2, W = l / 2, h = k => hv(F, k), boutique = sorte === "boutique" && o.boutique !== false;
  const et = sorte === "immeuble" ? 4 : h(1) < .5 ? 3 : 2, rdc = boutique ? 3.3 : 3, hEt = 2.75, mur = arPris(F, S.murs, 2), pierre = arPris(F, S.pierre, 3), bois = h(4) < .7 ? S.bois : S.bois2, toit = arPris(F, S.toits, 5), volet = arPris(F, S.volets, 6);
  // le rez-de-chaussée de pierre, ses pierres de toutes les teintes, ses chaînes d'angle
  arBloc(F, -W, W, -.5, rdc, -d, d, pierre, {bas: fonce(pierre, .66), haut: melange(pierre, BLANC, .08)});
  for (let r = 0, y = .1; y < rdc - .3; r++, y += .46) for (let x = -W + (r % 2 ? .35 : 0); x < W - .3; x += .72) { const t = h(60 + r * 11 + Math.round(x * 3)); if (t < .45) continue; const c = t < .7 ? fonce(pierre, .9) : melange(pierre, BLANC, .14); F.boite(Math.min(x + .33, W - .36), y, d + .005, .62, .38, .04, c); }
  // les étages à colombages : chacun avance sur la rue et se décale un peu
  let ox = 0, oz = 0, y = rdc, x0 = -W, x1 = W, z1 = d;
  for (let f = 1; f < et; f++) {
    ox += (h(10 + f) - .5) * .34; oz += .3; x0 = -W + ox - .06 * f; x1 = W + ox + .06 * f; z1 = d + oz;
    F.quad([x0, y - .02, d], [x1, y - .02, d], [x1, y - .02, z1], [x0, y - .02, z1], fonce(bois, .8), [0, -1, 0]);   // le dessous de l'avancée
    for (let x = x0 + .3; x < x1 - .1; x += .62) F.boite(x, y - .22, (d + z1) / 2 + .05, .16, .2, z1 - d + .1, bois);   // les bouts des solives
    arBloc(F, x0, x1, y, y + hEt, -d, z1, mur, {bas: fonce(mur, .86), haut: mur});
    F.boite((x0 + x1) / 2, y, z1 + .03, x1 - x0 + .04, .2, .1, bois); F.boite((x0 + x1) / 2, y + hEt - .2, z1 + .03, x1 - x0 + .04, .2, .1, bois);   // la sablière, la panne
    const n = Math.max(2, Math.floor((x1 - x0 - .4) / 2.15)), pas = (x1 - x0) / n;
    for (let k = 0; k <= n; k++) F.boite(x0 + pas * k + (k === 0 ? .1 : k === n ? -.1 : 0), y + .2, z1 + .03, .2, hEt - .4, .1, bois);   // les poteaux
    for (const sx of [x0, x1]) for (let k = 0; k <= 2; k++) { const zz = -d + .2 + (z1 + d - .4) * k / 2; F.boite(sx, y + .2, zz, .1, hEt - .4, .2, bois); }   // ceux des côtés
    for (let k = 0; k < n; k++) { const cx = x0 + pas * (k + .5), fen = h(20 + f * 5 + k) < .82, wf = .82, hf = 1.12, yf = y + .78;
      if (fen) { arFenetre(F, cx, yf, wf, hf, z1 + .02, {cadre: bois, croix: true, volet: f === 1 && h(30 + k) < .6 ? volet : null, fleurs: h(33 + f + k) < .55 ? S.fleurs : null, jard: fonce(bois, 1.2), rideau: h(36 + k * 2 + f) < .5 ? hex("#F4EEE2") : null, hr: h(37 + k), saillie: .02});
        for (const sg of [-1, 1]) { const a = [cx + sg * (wf / 2 + .2), yf - .15, z1 + .07], b = [cx + sg * (pas / 2 - .12), y + .25, z1 + .07]; arQuad(F, [a[0] - .07, a[1], a[2]], [a[0] + .07, a[1], a[2]], [b[0] + .07, b[1], b[2]], [b[0] - .07, b[1], b[2]], bois, bois, bois, bois, [0, 0, 1]); } }   // les écharpes sous l'appui
      else { const a = [cx - pas / 2 + .15, y + .25, z1 + .07], b = [cx + pas / 2 - .15, y + hEt - .25, z1 + .07]; arQuad(F, [a[0], a[1], a[2]], [a[0] + .2, a[1], a[2]], [b[0], b[1], b[2]], [b[0] - .2, b[1], b[2]], bois, bois, bois, bois, [0, 0, 1]); F.boite(cx, y + hEt / 2 - .1, z1 + .03, pas - .3, .16, .08, bois); } }
    for (const sx of [-1, 1]) arCote(F, sx > 0 ? x1 : x0, (z1 - d) / 2, sx, () => arFenetre(F, 0, y + .78, .72, 1.05, .02, {cadre: bois, croix: true, volet: h(38 + f) < .5 ? volet : null, rideau: hex("#F4EEE2"), hr: h(39 + f + sx)}));
    y += hEt; }
  // le grand toit : un pignon sur rue (sept fois sur dix), raide, qui s'affaisse ; ou le long de la rue
  const rue = h(7) < .7, ht = rue ? (x1 - x0) * (.72 + h(8) * .2) : (z1 + d) * .62;
  const P = arToit(F, x0, x1, -d, z1, y, ht, toit, {rue, deb: .5, debB: rue ? .55 : .45, sag: .18 + h(9) * .22, pas: .42, rive: bois, pignon: mur, seg: 5});
  if (rue) {   // le pignon sur rue : ses bois, sa lucarne ronde ou carrée, la poutre du palan
    const cx = (x0 + x1) / 2, zf = z1 + .03; F.boite(cx, y + .1, zf, .2, ht * .78, .1, bois);
    const hp = ht * .5; arFenetre(F, cx + (x1 - x0) * .22, y + .5, .6, Math.min(.9, hp * .6), zf, {cadre: bois, croix: true}); arFenetre(F, cx - (x1 - x0) * .22, y + .5, .6, Math.min(.9, hp * .6), zf, {cadre: bois, croix: true});
    if (h(12) < .5) { F.boite(cx, y + ht * .62, zf + .5, .2, .2, 1.1, bois); F.boite(cx, y + ht * .62 - .7, zf + .96, .03, .7, .03, hex("#8C7A5A")); }
    if (h(13) < .6) for (let k = 0; k < 3; k++) arPigeon(F, cx - .5 + k * .45 + h(70 + k) * .2, y + ht - (.18 + h(9) * .22) * 0 + .1 - .02, -d + (z1 + d) * (.2 + .25 * k), 1.5 + h(71 + k)); }
  else if (h(13) < .6) for (let k = 0; k < 3; k++) arPigeon(F, x0 + (x1 - x0) * (.25 + .22 * k), y + ht + .08, (z1 - d) / 2, h(71 + k) * 6);
  // les cheminées, tordues
  for (let k = 0; k < (h(14) < .5 ? 2 : 1); k++) { const cx = rue ? (k ? x0 + .7 : x1 - .7) : x0 + 1.2 + (x1 - x0 - 2.4) * h(15 + k), cz = rue ? -d + 1 + (z1 + d - 2) * h(16 + k) : -d + .9; arCheminee(F, cx, cz, y + (rue ? ht * .3 : ht * .45), rue ? ht * .95 : ht * .85, fonce(pierre, 1.05), {tord: (h(17 + k) - .5) * .34, pots: 1 + Math.floor(h(18 + k) * 2)}); }
  // le rez-de-chaussée : une boutique à oriel et son enseigne pendue, ou une porte sous un auvent
  if (boutique) {
    const bw = Math.min(3.9, l - 3.3), bx = -W + .4 + bw / 2, fd = d + .45, col = volet;
    arBloc(F, bx - bw / 2, bx + bw / 2, .55, 2.75, d - .1, fd, col, {bas: fonce(col, .8), dessus: false, dos: false});
    F.matiere(3).plaque(bx - bw / 2 + .12, .75, bx + bw / 2 - .12, 2.6, fd + .012, PAL.vitre).matiere(2);
    for (let k = 1; k < 6; k++) F.boite(bx - bw / 2 + .12 + (bw - .24) * k / 6, .75, fd + .015, .06, 1.85, .05, fonce(col, .7)); F.boite(bx, 1.67, fd + .015, bw - .24, .06, .05, fonce(col, .7));
    arToit(F, bx - bw / 2 - .1, bx + bw / 2 + .1, d - .3, fd + .12, 2.75, .5, toit, {deb: .12, debB: .1, pas: .25, seg: 2, lev: .04, ep: .1});
    if (o.enseigne) { F.boite(bx, 3.0, d + .06, Math.min(bw, 3.6), .4, .1, fonce(bois, 1.15)); if (K_AR && K_AR.etiquette) K_AR.etiquette(F, o.enseigne.toUpperCase(), bx, 3.2, d + .12, Math.min(bw, 3.6) - .3, .3); }
    arPorte(F, W - 1.25, 1.05, 2.35, d, fonce(volet, .9), {cadre: bois, imposte: true});
    const sx = W - .35, sy = rdc + .35; F.boite(sx, sy, d + .55, .08, .08, 1.1, S.bois); F.boite(sx, sy - .5, d + .25, .06, .5, .06, S.bois);   // la potence
    const sc = arPris(F, S.volets, 19); F.boite(sx, sy - .78, d + .78, .06, .62, .74, sc); F.boite(sx, sy - .78, d + .78, .1, .1, .8, melange(sc, BLANC, .5)); F.boite(sx, sy - .23, d + .6, .02, .2, .02, S.bois); F.boite(sx, sy - .23, d + .96, .02, .2, .02, S.bois);
    if (h(25) < .7) { F.boite(-W + .2, 2.4, d + .25, .06, .06, .4, S.bois); F.matiere(7).boite(-W + .2, 2.05, d + .45, .22, .3, .22, AR_LAMPE).matiere(2); F.boite(-W + .2, 2.35, d + .45, .3, .07, .3, S.bois); }
    arDevant(F, -W, W, d + .1, o.enseigne, "conte", h(26)); }
  else {
    const px = sorte === "boutique" ? W - 1.3 : -l * .27; arPorte(F, px, 1.05, 2.3, d, fonce(volet, .9), {cadre: bois});
    F.boite(px, 2.55, d + .55, 1.7, .1, 1.1, toit); F.boite(px - .7, 2.1, d + .9, .1, .45, .1, bois); F.boite(px + .7, 2.1, d + .9, .1, .45, .1, bois);   // l'auvent sur deux consoles
    for (const fx of [px + 1.7, px - 1.7]) if (Math.abs(fx) < W - .8) arFenetre(F, fx, 1.05, .95, 1.15, d, {cadre: bois, croix: true, volet, fleurs: h(27) < .5 ? S.fleurs : null, hr: h(28), rideau: hex("#F4EEE2")});
    if (h(29) < .5) { const yy = rdc + hEt - .4, zz = d + .35 + .3; F.boite(x0 + .25, yy, zz - .3, .05, .05, .6, bois); F.boite(x1 - .25, yy, zz - .3, .05, .05, .6, bois);   // du linge qui sèche, d'une fenêtre à l'autre
      F.boite((x0 + x1) / 2, yy + .02, zz, x1 - x0 - .5, .02, .02, hex("#D8D2C4")); for (let k = 0; k < 4; k++) { const c = [hex("#F4F0E4"), hex("#C8483C"), hex("#5B8BC8"), hex("#F2C440")][(k + Math.floor(h(30) * 4)) % 4]; F.boite(x0 + .8 + k * (x1 - x0 - 1.6) / 4, yy - .55, zz, .5, .55, .02, c); } } } }

/* ---------- le style « belle » (Expédition 33) ---------- */
function arBelle(F, o, sorte) {
  const S = AR.belle, l = o.l || 8.4, p = o.p || 6, d = p / 2, W = l / 2, h = k => hv(F, k), boutique = sorte === "boutique" && o.boutique !== false;
  const et = sorte === "immeuble" ? 5 : sorte === "boutique" ? 4 + (h(1) < .4 ? 1 : 0) : 3, rdc = boutique ? 3.9 : 3.4, hEt = 3.0, H = rdc + (et - 1) * hEt;
  const pierre = melange(S.pierre, h(2) < .5 ? S.pierre3 : S.pierre2, h(3) * .6), corn = melange(pierre, BLANC, .18), ombre = fonce(pierre, .82);
  arBloc(F, -W, W, -.5, H, -d, d, pierre, {bas: fonce(pierre, .78), haut: melange(pierre, BLANC, .05)});
  // les refends du rez-de-chaussée et de l'entresol : des bandes de pierre en saillie, de fins joints d'ombre
  for (let y = boutique ? rdc - .02 : .35; y < rdc + hEt - .3; y += .5) F.boite(0, y, d, l + .02, .43, .06, y < rdc ? melange(pierre, BLANC, .04) : pierre);
  // les chaînes d'angle des étages
  for (const sx of [-1, 1]) for (let y = rdc + hEt; y < H - .3; y += .6) F.boite(sx * (W - .32), y, d, (Math.round(y / .6) % 2 ? .62 : .44), .5, .07, melange(pierre, BLANC, .06));
  // les corniches : un bandeau à chaque étage, une grande corniche à deux ressauts sous le toit
  for (let f = 1; f < et; f++) F.boite(0, rdc + (f - 1) * hEt - .2, d, l + .2, .22, .3, corn, {haut: melange(corn, BLANC, .2)});
  F.boite(0, H - .3, d - .02, l + .36, .3, .56, corn); F.boite(0, H, d - .02, l + .56, .26, .8, melange(corn, BLANC, .1));
  for (let x = -W + .3; x < W - .2; x += .45) F.boite(x, H - .48, d + .1, .14, .18, .26, ombre);   // les modillons
  // les étages : de hautes portes-fenêtres à encadrement mouluré, une clé, des balcons de fer ; un grand balcon filant au deuxième et au dernier
  const n = Math.max(2, Math.round((l - .6) / 2.05)), pas = l / n, wf = 1.08, hf = 2.15, fer = S.fer;
  for (let f = 1; f < et; f++) { const y0 = rdc + (f - 1) * hEt + .28, filant = f === 2 || f === et - 1;
    for (let k = 0; k < n; k++) { const x = -W + pas * (k + .5);
      arFenetre(F, x, y0, wf, hf, d + .02, {cadre: corn, meneau: true, bois: hex("#EDE6D8"), ep: .16, rideau: h(40 + f * 7 + k) < .45 ? hex("#F7F2E6") : null, hr: h(41 + k), appui: corn});
      F.boite(x, y0 + hf + .16, d + .04, .3, .32, .12, melange(corn, BLANC, .1));   // la clé
      if (f !== 2) F.boite(x, y0 + hf + .32, d + .05, wf + .5, .1, .16, corn);   // le petit fronton plat
      if (!filant) { F.boite(x, y0 - .04, d + .2, wf + .3, .08, .36, corn); for (const [yy, e] of [[.05, .05], [.86, .06]]) F.boite(x, y0 + yy, d + .36, wf + .26, e, .05, fer); for (let b = -wf / 2; b <= wf / 2 + .01; b += .18) F.boite(x + b, y0 + .05, d + .36, .045, .81, .045, fer); }
      if (h(44 + f * 3 + k) < .22 && f < et - 1) { const c = S.stores[k % S.stores.length]; F.boite(x, y0 + .9, d + .38, wf + .1, .06, .06, fer); F.dome(x - .3, y0 + .98, d + .3, .18, .18, .16, AR_FEUILLES, 5); F.dome(x + .25, y0 + .98, d + .3, .16, .16, .14, [fonce(c, .8), c, melange(c, BLANC, .3)], 5); } }
    if (filant) { const yb = y0 - .12; F.boite(0, yb, d + .45, l - .3, .14, .9, corn, {haut: melange(corn, BLANC, .15)}); for (let x = -W + .4; x < W - .3; x += .6) F.boite(x, yb - .25, d + .3, .16, .25, .5, ombre);
      for (const [yy, e] of [[.18, .05], [1.0, .07]]) F.boite(0, yb + yy, d + .86, l - .4, e, .05, fer); for (let x = -W + .25; x <= W - .25; x += .18) F.boite(x, yb + .18, d + .86, .045, .82, .045, fer);
      for (let x = -W + .7; x < W - .6; x += 1.4) { F.boite(x, yb + .5, d + .86, .3, .3, .045, fer); } } }
  for (let f = 1; f < et; f++) for (const sx of [-1, 1]) arCote(F, sx * W, 0, sx, () => arFenetre(F, 0, rdc + (f - 1) * hEt + .35, .95, 1.95, .02, {cadre: corn, meneau: true, bois: hex("#EDE6D8"), ep: .14, rideau: h(45 + f) < .5 ? hex("#F7F2E6") : null, hr: h(46 + f)}));
  // le toit à la Mansart : le brisis de zinc à côtes, ses lucarnes de pierre ; le terrasson d'ardoise ; les souches de cheminée
  const yb = H + .26, hb = 2.7, ret = .85, zf = d + .2, zb = -d - .2, xa = -W - .2, xb = W + .2, cols = Math.max(4, Math.round(l / .5));
  for (let k = 0; k < cols; k++) { const t0 = k / cols, t1 = (k + 1) / cols, c = k % 2 ? S.zinc : S.zinc2, cc = melange(c, BLANC, .12), X = t => lerp(xa, xb, t), Xr = t => lerp(xa + ret, xb - ret, t);
    arQuad(F, [X(t0), yb, zf], [X(t1), yb, zf], [Xr(t1), yb + hb, zf - ret], [Xr(t0), yb + hb, zf - ret], c, c, cc, cc, [0, .3, 1]);
    arQuad(F, [X(t1), yb, zb], [X(t0), yb, zb], [Xr(t0), yb + hb, zb + ret], [Xr(t1), yb + hb, zb + ret], c, c, cc, cc, [0, .3, -1]); }
  for (const sx of [-1, 1]) { const X0 = sx < 0 ? xa : xb, X1 = sx < 0 ? xa + ret : xb - ret; arQuad(F, [X0, yb, zb], [X0, yb, zf], [X1, yb + hb, zf - ret], [X1, yb + hb, zb + ret], S.zinc2, S.zinc2, S.zinc, S.zinc, [sx, .3, 0]); }
  F.biseau(0, yb + hb, (zf + zb) / 2, xb - xa - 2 * ret, zf - zb - 2 * ret, .7, 1.4, S.ardoise, fonce(S.ardoise, .9));
  F.boite(0, yb + hb - .06, (zf + zb) / 2, xb - xa - 2 * ret + .12, .12, zf - zb - 2 * ret + .12, fonce(S.zinc, .7));
  for (let k = 0; k < n; k++) { if (n > 3 && k % 2 && h(50 + k) < .5) continue; const x = -W + pas * (k + .5), zl = zf - ret * .42, yl = yb + .45;   // une lucarne
    F.boite(x, yl - .4, zl - .5, 1.3, 2.05, 1, corn); arFenetre(F, x, yl, .78, 1.3, zl, {cadre: melange(corn, BLANC, .1), meneau: true, bois: hex("#EDE6D8"), ep: .12, rideau: h(52 + k) < .4 ? hex("#F7F2E6") : null, hr: h(53 + k)});
    F.disque(x, yl + 1.55, zl + .06, .72, .5, corn, 0, Math.PI, 8); F.arche(x, yl + 1.55, zl + .07, .62, .74, fonce(S.zinc, .8), 8); F.boite(x, yl + 1.55, zl - .5, 1.5, .1, 1.1, fonce(S.zinc, .8)); }
  for (const sx of [-1, 1]) arCheminee(F, sx * (W - .45), -d + 1.2, yb + 1, hb + .9, S.brique, {w: .7, e: 1.6, pots: 3, potCol: S.pots, cap: corn});
  if (h(56) < .5) for (let k = 0; k < 2; k++) arPigeon(F, -1 + k * .5, yb + hb + .78, (zf + zb) / 2, h(57 + k) * 6);
  // le rez-de-chaussée : une devanture de bois peint, son enseigne, son store à rayures ; ou une porte cochère
  if (boutique) { const col = arPris(F, S.devantures, 60), x0 = -W + .25, x1 = W - .25, yf = rdc - .9, st = arPris(F, S.stores, 61);
    F.boite(0, 0, d + .05, l - .5, rdc - .25, .14, col); for (const sx of [x0 + .2, x1 - .2]) F.boite(sx, 0, d + .1, .4, rdc - .2, .22, fonce(col, .9), {haut: corn});
    F.boite(0, yf, d + .14, l - .9, .72, .16, fonce(col, .85)); F.boite(0, yf + .72, d + .14, l - .7, .1, .22, melange(col, BLANC, .2));
    if (o.enseigne && K_AR && K_AR.etiquette) K_AR.etiquette(F, o.enseigne.toUpperCase(), 0, yf + .36, d + .24, Math.min(l - 1.6, 5), .44);
    const gw = l - 3.3; F.matiere(3).plaque(x0 + .45, .7, x0 + .45 + gw, yf - .2, d + .13, PAL.vitre).matiere(2); F.boite(x0 + .45 + gw / 2, .1, d + .14, gw, .6, .06, fonce(col, .8));
    for (let k = 1; k < 3; k++) F.boite(x0 + .45 + gw * k / 3, .7, d + .14, .07, yf - .9, .05, col);
    arPorte(F, x1 - .95, 1, yf - .25, d + .12, fonce(col, .8), {cadre: col, imposte: true, marche: corn});
    const zs = d + .2, ys = yf - .1, dz = 1.7, dy = .75, nb = Math.max(6, Math.round((l - .6) / .42));   // le store : des lés de toile, deux tons, un lambrequin festonné
    for (let k = 0; k < nb; k++) { const a = -W + .3 + (l - .6) * k / nb, b = -W + .3 + (l - .6) * (k + 1) / nb, c = k % 2 ? S.toile : st; arQuad(F, [a, ys, zs], [b, ys, zs], [b, ys - dy, zs + dz], [a, ys - dy, zs + dz], fonce(c, .86), fonce(c, .86), c, c, [0, .9, .5]);
      F.poly([[a, ys - dy, zs + dz], [b, ys - dy, zs + dz], [(a + b) / 2, ys - dy - .28, zs + dz]], c, [0, 0, 1]); }
    F.boite(0, ys - .04, zs - .02, l - .5, .08, .08, fer); for (const sx of [-W + .35, W - .35]) arQuad(F, [sx, ys - .3, zs], [sx, ys - .2, zs], [sx, ys - dy, zs + dz], [sx, ys - dy - .08, zs + dz], fer, fer, fer, fer, [1, 0, 0]);
    arDevant(F, -W + .4, W - .4, d + .3, o.enseigne, "belle", h(62)); }
  else { const px = sorte === "boutique" ? W - 1.6 : -l * .27, pc = arPris(F, S.portes, 63); F.boite(px, 0, d + .04, 2.1, 3, .1, corn); arPorte(F, px, 1.7, 2.8, d + .08, pc, {cadre: corn, imposte: true, marche: corn}); F.arche(px, 2.95, d + .15, .85, 1.05, corn, 8);
    for (let k = 0; k < n; k++) { const x = -W + pas * (k + .5); if (Math.abs(x - px) < 1.6) continue; arFenetre(F, x, .9, wf, 1.9, d + .08, {cadre: corn, meneau: true, bois: hex("#EDE6D8"), ep: .14, rideau: hex("#F7F2E6"), hr: h(64 + k)}); for (let b = -wf / 2 + .1; b < wf / 2; b += .2) F.boite(x + b, .9, d + .2, .05, 1.2, .05, fer); } } }

/* ---------- le style « sud » (la Nouvelle-Orléans) ---------- */
/* un mur de planches à clin, de x0 à x1 et de y0 à y1, dans le plan z (vers = +1 : il regarde +z) ; chaque planche déborde un peu en bas */
function arClin(F, x0, x1, y0, y1, z, col, vers = 1, axeX = false) {
  const n = Math.max(1, Math.round((y1 - y0) / .27)), dh = (y1 - y0) / n;
  for (let k = 0; k < n; k++) { const a = y0 + dh * k, b = a + dh, c = melange(col, BLANC, .06), cs = fonce(col, .86), e = .035 * vers;
    if (axeX) arQuad(F, [z + e, a, x0], [z + e, a, x1], [z, b, x1], [z, b, x0], c, c, cs, cs, [vers, 0, 0]);
    else arQuad(F, [x0, a, z + e], [x1, a, z + e], [x1, b, z], [x0, b, z], c, c, cs, cs, [0, 0, vers]); } }
function arSud(F, o, sorte) {
  const S = AR.sud, l = o.l || 8.4, p = o.p || 6, d = p / 2, W = l / 2, h = k => hv(F, k), boutique = sorte === "boutique" && o.boutique !== false, ton = o.ton === undefined ? Math.floor(h(2) * 97) : o.ton;
  const et = sorte === "immeuble" ? 3 : sorte === "boutique" ? 2 : h(1) < .55 ? 2 : 1, pied = sorte === "boutique" ? 0 : .7, hEt = 3.2, H = pied + et * hEt, mur = S.murs[ton % S.murs.length], blanc = S.blanc, volet = arPris(F, S.volets, 3), toit = arPris(F, S.toits, 4);
  F.boite(0, -.5, 0, l + .1, pied + .5, p + .1, hex("#B9AE9C"));   // les piliers de brique, le soubassement
  arBloc(F, -W, W, pied, H, -d, d, mur, {bas: fonce(mur, .9), haut: mur}); arClin(F, -W, W, pied, H, d, mur, 1); arClin(F, -d, d, pied, H, W, mur, 1, true); arClin(F, -d, d, pied, H, -W, mur, -1, true);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) F.boite(sx * (W - .07), pied, sz * (d - .07), .2, H - pied, .2, blanc);   // les planches d'angle
  // les portes-fenêtres à volets pleine hauteur, à chaque niveau
  const n = Math.max(2, Math.round(l / 2.4)), pas = l / n;
  for (let f = 0; f < et; f++) { const y0 = pied + f * hEt + .25, hf = f === 0 && boutique ? 2.5 : 2.3;
    for (let k = 0; k < n; k++) { const x = -W + pas * (k + .5);
      if (f === 0 && !boutique && sorte !== "boutique" && Math.abs(x + l * .27) < pas / 2) { arPorte(F, x, 1.05, 2.45, d + .03, volet, {cadre: blanc, imposte: true, marche: hex("#B9AE9C")}); continue; }
      arFenetre(F, x, y0, f === 0 && boutique ? 1.5 : .95, hf, d + .04, {cadre: blanc, carreaux: f === 0 && boutique ? 3 : 2, bois: blanc, volet: f === 0 && boutique ? null : volet, ep: .12, rideau: h(30 + f * 5 + k) < .4 ? hex("#FBF3DF") : null, hr: h(31 + k)});
      F.boite(x, y0 + hf + .14, d + .05, (f === 0 && boutique ? 1.5 : .95) + .5, .16, .12, blanc); } }
  for (let f = 0; f < et; f++) for (const sx of [-1, 1]) arCote(F, sx * W, -d * .3, sx, () => arFenetre(F, 0, pied + f * hEt + .5, .85, 1.7, .05, {cadre: blanc, carreaux: 2, bois: blanc, volet, ep: .12, hr: h(32 + f)}));
  // la galerie : sur poteaux blancs, au plafond bleu ciel ; balustrade, consoles découpées, fougères suspendues, guirlande d'ampoules
  const pr = sorte === "boutique" ? 1.5 : 2.3, zg = d + pr, m = Math.max(2, Math.round(l / 2.4));
  for (let f = 0; f < et; f++) { const yb = pied + f * hEt, yt = yb + hEt - .1;
    F.boite(0, yt - .05, d + pr / 2, l + .3, .14, pr + .15, blanc, {haut: blanc}); F.quad([-W - .15, yt - .06, d], [W + .15, yt - .06, d], [W + .15, yt - .06, zg + .07], [-W - .15, yt - .06, zg + .07], S.ciel, [0, -1, 0]);
    F.boite(0, yt - .3, zg, l + .3, .26, .14, blanc);
    if (f > 0 || pied > .1) { F.boite(0, yb - .02, d + pr / 2, l + .2, .14, pr + .05, hex("#8A7A66")); const yr = yb + .12; for (const [yy, e] of [[0, .08], [.92, .1]]) F.boite(0, yr + yy, zg, l + .2, e, .1, blanc);
      for (let x = -W + .15; x <= W - .1; x += .2) F.boite(x, yr + .08, zg, .06, .84, .06, blanc); for (const sx of [-1, 1]) { F.boite(sx * (W + .05), yr + .92, d + pr / 2, .1, .1, pr, blanc); for (let z = d + .25; z < zg - .1; z += .2) F.boite(sx * (W + .05), yr + .08, z, .06, .84, .06, blanc); } }
    for (let k = 0; k <= m; k++) { const x = -W - .05 + (l + .1) * k / m; F.boite(x, f === 0 ? -.4 + pied : yb, zg, .17, yt - (f === 0 ? -.4 + pied : yb) - .3, .17, blanc);
      for (const sg of [-1, 1]) if ((k > 0 || sg > 0) && (k < m || sg < 0)) F.poly([[x + sg * .08, yt - .3, zg], [x + sg * .62, yt - .3, zg], [x + sg * .08, yt - .84, zg]], blanc, [0, 0, 1]); }
    for (let k = 0; k < m; k++) { const x = -W + (l + .1) * (k + .5) / m; if (h(80 + f * 9 + k) < .6) arFougere(F, x, yt - .7, zg - .3);
      if (f === et - 1 || h(85 + f) < .5) { const x0 = -W - .05 + (l + .1) * k / m, x1 = -W - .05 + (l + .1) * (k + 1) / m, nbu = 6;   // la guirlande, qui pend d'un poteau à l'autre
        for (let b = 0; b <= nbu; b++) { const t = b / nbu, xx = lerp(x0, x1, t), yy = yt - .38 - Math.sin(Math.PI * t) * .32; if (b < nbu) { const t2 = (b + 1) / nbu, x2 = lerp(x0, x1, t2), y2 = yt - .38 - Math.sin(Math.PI * t2) * .32; arQuad(F, [xx, yy, zg + .1], [x2, y2, zg + .1], [x2, y2 + .025, zg + .1], [xx, yy + .025, zg + .1], hex("#2A2622"), hex("#2A2622"), hex("#2A2622"), hex("#2A2622"), [0, 0, 1]); }
          if (b > 0 && b < nbu) F.matiere(7).boite(xx, yy - .12, zg + .1, .09, .12, .09, AR_LAMPE).matiere(2); } } } }
  // le toit : un pignon sur rue à rive blanche découpée, ou une croupe basse ; un oculus dans le pignon
  const rue = sorte !== "immeuble" && h(6) < .65, ht = rue ? l * .55 : 2.2;
  arToit(F, -W, W, -d, d, H, ht, toit, {rue, deb: .55, debB: .45, sag: .05, pas: .5, rive: blanc, pignon: mur, jit: .04, lev: .05});
  if (rue) { F.disque(0, H + ht * .45, d + .04, .45, .45, blanc, 0, Math.PI * 2, 12); F.disque(0, H + ht * .45, d + .06, .33, .33, fonce(mur, .7), 0, Math.PI * 2, 12); for (let k = -2; k <= 2; k++) F.boite(k * .3, H + ht * .45 - .3, d + .08, .05, .6 - Math.abs(k) * .1, .03, blanc); }
  if (h(7) < .55) for (let k = 0; k < 3; k++) arPigeon(F, rue ? h(72 + k) * .3 - .15 : -1.5 + k * .9, H + ht + .1, rue ? -d + (p) * (.25 + .2 * k) : 0, h(73 + k) * 6);
  if (boutique) { if (o.enseigne && K_AR && K_AR.etiquette) { F.boite(0, pied + hEt - .62, zg + .09, Math.min(l - 1, 4.4), .46, .06, volet); K_AR.etiquette(F, o.enseigne.toUpperCase(), 0, pied + hEt - .39, zg + .13, Math.min(l - 1.4, 4), .34); }
    arDevant(F, -W, W, zg + .25, o.enseigne, "sud", h(88)); } }

/* le contexte (K) de la recette qui tourne : pour écrire les enseignes */
let K_AR = null;
const AR_AVANT = {};
for (const nom of ["maison_pente", "magasin_pente", "immeuble_pente", "facade_galerie"]) {
  AR_AVANT[nom] = OBJETS[nom];
  const sorte = nom === "maison_pente" ? "maison" : nom === "immeuble_pente" ? "immeuble" : "boutique";
  OBJETS[nom] = function (F, o, R, K) {
    const a = archi(); if (!a) return AR_AVANT[nom](F, o, R, K);
    const g = solPente(F, o); F.poser(F.ox, F.oy + g.haut * F.k, F.oz, F.lacet, F.k).matiere(2); socleEtMarches(F, o, {haut: 0, bas: g.bas - g.haut}, 0, 0, 0);
    K_AR = K; const oo = nom === "magasin_pente" && o.boutique === undefined ? Object.assign({}, o, {boutique: true}) : nom === "facade_galerie" ? Object.assign({}, o) : o;
    if (nom === "facade_galerie" && oo.boutique === undefined) oo.boutique = !!oo.enseigne;
    (a === "conte" ? arConte : a === "belle" ? arBelle : arSud)(F, oo, sorte); K_AR = null; };
}

/* ---------- les murs de côté, la halle du marché, les étals de la place ---------- */
/* dessiner dans le repère tourné vers le côté sx (-1 : à gauche, +1 : à droite) d'un bâtiment, au point (x, z) de sa base : +z y regarde dehors */
function arCote(F, x, z, sx, dessin) { const sv = [F.ox, F.oy, F.oz, F.lacet, F.k], [X, Z] = F.monde(x, z); F.poser(X, F.oy, Z, F.lacet + sx * Math.PI / 2, F.k).matiere(2); dessin(); F.poser(sv[0], sv[1], sv[2], sv[3], sv[4]).matiere(2); }
/* dessiner une autre recette au point (x, z) du repère, tournée de « a » */
function arDans(F, x, z, a, dessin) { const sv = [F.ox, F.oy, F.oz, F.lacet, F.k], [X, Z] = F.monde(x, z); F.poser(X, F.oy + solLocal(F, x, z) * F.k, Z, F.lacet + a, F.k).matiere(2); dessin(); F.poser(sv[0], sv[1], sv[2], sv[3], sv[4]).matiere(2); }
/* une fougère suspendue : sa corde, son pot, une touffe et des frondes qui retombent */
function arFougere(F, x, y, z) { F.boite(x, y + .05, z, .02, .45, .02, hex("#4A4036")); F.cyl(x, y - .22, z, .14, .19, .26, 7, hex("#8A5A3A"), hex("#9C6A44")); F.dome(x, y + .02, z, .28, .2, .28, AR_FEUILLES, 7);
  for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2 + .4; F.pointe(x + Math.cos(a) * .2, y, z + Math.sin(a) * .2, Math.cos(a) * .7, -1, Math.sin(a) * .7, .07, .55, 4, AR_FEUILLES[1], AR_FEUILLES[2]); } }
Object.assign(RAYON, {halle_marche: 6, etal_place: 1.3});
Object.assign(OBJETS, {
  /* (9/12) la halle de la place du Marché : seulement avec ?archi= (sans, rien : la place reste vide comme avant). lx, lz : sa taille */
  halle_marche(F, o, R, K) {
    const a = archi(); if (!a) return; F.matiere(2); const lx = o.lx || 15, lz = o.lz || 9, X = lx / 2, Z = lz / 2, h = k => hv(F, k);
    const etals = () => { for (const [x, z, r] of [[-3.8, 1.6, 0], [0, -1.6, Math.PI], [3.8, 1.6, 0]]) arDans(F, x, z, r, () => OBJETS.etal(F, {})); };
    if (a === "conte") { const S = AR.conte, bois = S.bois, pi = S.pierre[2], toit = S.toits[1], nx = 5, nz = 2;
      for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) { const x = -X + lx * i / nx, z = -Z + lz * j / nz; F.boite(x, -.3, z, .6, .65, .6, pi, {haut: melange(pi, BLANC, .15)}); F.boite(x, .35, z, .32, 3, .32, bois);
        for (const sg of [-1, 1]) if (i + sg >= 0 && i + sg <= nx) { const a2 = [x + sg * .16, 2.6, z], b2 = [x + sg * .9, 3.3, z]; arQuad(F, [a2[0], a2[1], z - .1], [a2[0], a2[1] + .2, z - .1], [b2[0], b2[1], z - .1], [b2[0], b2[1] - .2, z - .1], bois, bois, bois, bois, [0, 0, -1]); } }
      for (let j = 0; j <= nz; j++) F.boite(0, 3.35, -Z + lz * j / nz, lx + .4, .3, .34, bois); for (let i = 0; i <= nx; i++) F.boite(-X + lx * i / nx, 3.35, 0, .3, .28, lz + .4, bois);
      arToit(F, -X, X, -Z, Z, 3.65, 4.2, toit, {deb: 1.2, debB: .9, sag: .35, pas: .5, seg: 7, rive: bois, pignon: S.bois2});
      F.boite(0, 7.4, 0, 1.3, 1.6, 1.3, S.murs[0]); for (const sg of [-1, 1]) { F.boite(0, 7.9, sg * .66, .55, .8, .03, fonce(bois, .6)); F.boite(sg * .66, 7.9, 0, .03, .8, .55, fonce(bois, .6)); }
      F.cyl(0, 9, 0, 1.05, 0, 1.9, 4, S.toits[0], fonce(S.toits[0], 1.2)); F.boite(0, 10.85, 0, .06, .7, .06, hex("#2A2E33")); F.boite(.15, 11.35, 0, .4, .25, .03, hex("#C9A24A"));
      for (let k = 0; k < 4; k++) arPigeon(F, -5 + k * 2.8 + h(90 + k), 3.65 + 4.2 - .35 * (1 - Math.pow((-5 + k * 2.8) / X, 2)) + .1, 0, h(91 + k) * 6);
      etals(); }
    else if (a === "belle") { const S = AR.belle, fer = hex("#2E4A3C"), nx = 6, nz = 3, hc = 4.6;
      for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) { if (j > 0 && j < nz && i > 0 && i < nx) continue; const x = -X + lx * i / nx, z = -Z + lz * j / nz; F.cyl(x, 0, z, .3, .24, .5, 8, S.pierre2, S.pierre2); F.cyl(x, .5, z, .12, .12, hc - .5, 8, fer, fer); F.cyl(x, hc - .3, z, .14, .3, .35, 8, fer, fer); }
      for (const z of [-Z, Z]) for (let i = 0; i < nx; i++) { const x = -X + lx * (i + .5) / nx; F.arche(x, hc - .9, z + (z > 0 ? .02 : -.02), lx / nx / 2 - .08, lx / nx / 2 + .06, fer, 10); }
      for (const x of [-X, X]) for (let j = 0; j < nz; j++) arCote(F, x, -Z + lz * (j + .5) / nz, x > 0 ? 1 : -1, () => F.arche(0, hc - .9, .02, lz / nz / 2 - .08, lz / nz / 2 + .06, fer, 10));
      F.boite(0, hc, 0, lx + .5, .35, lz + .5, fer); F.biseau(0, hc + .35, 0, lx + 1.2, lz + 1.2, 1.3, 1.6, S.zinc, S.zinc2);
      const lw = lx - 4.6, lzz = lz - 4.4; F.boite(0, hc + 1.6, 0, lw, 1.5, lzz, fer); F.matiere(3); for (let k = 0; k < 8; k++) { const x = -lw / 2 + lw * (k + .5) / 8; F.plaque(x - .5, hc + 1.75, x + .5, hc + 2.95, lzz / 2 + .02, PAL.vitre); F.plaque(x - .5, hc + 1.75, x + .5, hc + 2.95, -lzz / 2 - .02, PAL.vitre); } F.matiere(2);
      F.biseau(0, hc + 3.1, 0, lw + .8, lzz + .8, .9, 1.3, S.zinc, S.zinc2); F.boite(0, hc + 4, 0, .3, .9, .3, fer); F.boule(0, hc + 5, 0, .2, .2, .2, [S.pots, S.pots, hex("#E8C46A")], 0);
      if (K && K.etiquette) { F.boite(0, hc + .02, Z + .27, 5, .55, .06, fer); K.etiquette(F, "HALLE DU MARCHÉ", 0, hc + .3, Z + .32, 4.6, .42); }
      etals(); }
    else { const S = AR.sud, bl = S.blanc, vert = hex("#3F6B55"), nx = 5, nz = 2, hc = 4;
      for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) { const x = -X + lx * i / nx, z = -Z + lz * j / nz; F.boite(x, -.3, z, .24, hc + .3, .24, bl); for (const sg of [-1, 1]) if (i + sg >= 0 && i + sg <= nx) F.poly([[x + sg * .12, hc - .1, z], [x + sg * .8, hc - .1, z], [x + sg * .12, hc - .78, z], [x + sg * .12, hc - .78, z]].slice(0, 3), bl, [0, 0, 1]); }
      F.boite(0, hc - .1, 0, lx + .4, .3, lz + .4, vert); arToit(F, -X, X, -Z, Z, hc + .2, 2.6, hex("#9AA3AC"), {deb: 1, debB: .8, sag: .04, pas: .22, jit: .03, lev: .035, seg: 6, rive: vert, pignon: vert});
      F.quad([-X - .2, hc - .12, Z + .2], [X + .2, hc - .12, Z + .2], [X + .2, hc - .12, -Z - .2], [-X - .2, hc - .12, -Z - .2], S.ciel, [0, -1, 0]);
      if (K && K.etiquette) { F.boite(0, hc + .25, Z + 1.25, 6, .75, .08, vert); K.etiquette(F, "MARCHÉ", 0, hc + .62, Z + 1.3, 5.2, .55); }
      for (const z of [-Z, Z]) for (let i = 0; i < nx; i++) { const x0 = -X + lx * i / nx, x1 = -X + lx * (i + 1) / nx; arFougere(F, (x0 + x1) / 2, hc - .9, z);
        for (let b = 0; b <= 8; b++) { const t = b / 8, xx = lerp(x0, x1, t), yy = hc - .55 - Math.sin(Math.PI * t) * .4; if (b > 0 && b < 8) F.matiere(7).boite(xx, yy - .12, z + .05, .09, .12, .09, AR_LAMPE).matiere(2); if (b < 8) { const x2 = lerp(x0, x1, (b + 1) / 8), y2 = hc - .55 - Math.sin(Math.PI * (b + 1) / 8) * .4, c = hex("#2A2622"); arQuad(F, [xx, yy, z + .05], [x2, y2, z + .05], [x2, y2 + .025, z + .05], [xx, yy + .025, z + .05], c, c, c, c, [0, 0, 1]); } } }
      etals(); } },
  etal_place(F, o) { if (!archi()) return; OBJETS.etal(F, o); },
});
