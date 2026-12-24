/* ============ ce qui passe au loin, et qu'on ne voit pas à chaque sortie ============
   Au départ, on tire au sort ce que cette sortie-là aura d'exceptionnel (RARES) : l'autorail sur le viaduc d'Abrest, une fois sur dix ; un ou deux bateaux du club ; un tracteur qui rentre son foin ;
   des montgolfières, des parapentes devant le puy de Dôme. Le plus souvent : une chose, ou rien. Mêmes bêtes que les autres (betes.js), mêmes règles : rien n'apparaît sous nos yeux.
     ?vie=train, aviron, tracteur, ballon, parapente : celui-là, à coup sûr. */
const VOIE = () => typeof M_ARRIVEE !== "undefined";
const VIADUC = {a: [667, 2112], b: [563, 2406], l: 312, y: 17.5, sous: 3262};   // l'axe des rails, du coteau à l'autre rive ; on passe dessous au mètre 3262
/* chance : par sortie ; ou : à quels mètres de la route (null : dès le départ) */
const RARES = {
  train: {ici: VOIE, chance: JOURNEE(.1, .1, .1, .12, .1)},
  aviron: {ici: VOIE, chance: JOURNEE(.4, .45, .42, 0, .06), ou: () => parmi([[1, 420], [1, 420], [1180, 1700], [1750, 2050], [4250, 4900], [4250, 5200]])},
  tracteur: {chance: JOURNEE(.3, .15, .3, 0, 0), ou: () => VOIE() ? [600, 6300] : [60, 1900]},
  ballon: {chance: JOURNEE(.14, .34, .3, 0, .08)},
  parapente: {ici: () => !VOIE(), chance: JOURNEE(.42, .05, .24, 0, .14)}
};
/* l'eau où un bateau passe : jusqu'où, tout droit */
const eauLibre = (x, z) => { const q = VIE.L.large, i = Math.floor((x - q.x0) / q.pas), j = Math.floor((z - q.z0) / q.pas), k = j * q.w + i; return i >= 0 && j >= 0 && i < q.w && j < q.h && !!(q.bits[k >> 3] >> (k & 7) & 1); };
const filDeLeau = (x, z, cap, max) => { const dx = Math.sin(cap), dz = Math.cos(cap); let l = 0; while (l < max && eauLibre(x + dx * (l + 4), z + dz * (l + 4))) l += 4; return l; };
/* ce qui est posé dans le ciel dès le départ : jamais au milieu de l'image, sauf dans la toute première seconde */
const poseAuLoin = (b, h) => { if (b.pasLa !== false) b.pasLa = VIE.t - VIE.t0 > 1.2 && dansLImage(b.x, b.y + h, b.z, 1.25); return !b.pasLa; };
/* un coin du ciel qu'on verra vraiment depuis la route : ni derrière une colline, ni au-dessus de l'image ; de : cherche(k) propose une place, on garde celle qui se voit du plus de mètres de route */
function coinDeCiel(essais, cherche) {
  let mieux = null, note = -1; const n = 48, long = VOIE() ? M_ARRIVEE : LONG; for (let k = 0; k < essais; k++) { const p = cherche(k); let v = Math.random() * 2; for (let i = 0; i < n; i++) {
    const a = at(long * i / n), dx = p.x - a.x, dz = p.z - a.z, d = Math.hypot(dx, dz), w = (dx * Math.sin(a.h) - dz * Math.cos(a.h)) / d, e = (p.y - a.y - 2) / d; if (d > 1500 || d < 120 || w < .80 || e < .035 || e > .20) continue; let cache = false; if (!VOIE()) for (let q = 14; q < Math.min(d, 260) && !cache; q += 14) cache = hauteur(a.x + dx / d * q, a.z + dz / d * q) > a.y + 2 + e * q; if (!cache) v++; }
    if (v > note) { note = v; mieux = p; } } mieux.note = note; return mieux; }
Object.assign(SCENES, {
  train: {especes: {autorail: 2}, cache: false, fond: true, porte: 900, garde: 700, vieMax: 60, gestes(b, dt, sc) {
      sc.k = sc.k === undefined ? VIADUC.l + 210 : sc.k; if (b === sc.betes[0]) { const reste = VIADUC.sous - 4 - S.s, veut = reste > 0 ? sc.k / Math.max(.5, reste / Math.max(3, S.v || 0)) : 16; sc.v = lerp(sc.v || 16, clamp(veut, 11, 20), 1 - Math.exp(-dt / 2)); sc.k -= sc.v * dt; }   // il se règle un peu sur nous, pour passer au-dessus quand on arrive dessous
      const t = sc.k + b.derriere, [ax, az] = VIADUC.a, [bx, bz] = VIADUC.b; b.x = ax + (bx - ax) * t / VIADUC.l; b.z = az + (bz - az) * t / VIADUC.l; b.y = VIADUC.y; if (t < -170) b.absent = true; b.avancer(0); },
    installe(sc) { const cap = Math.atan2(VIADUC.a[0] - VIADUC.b[0], VIADUC.a[1] - VIADUC.b[1]); for (const k of [0, 1]) { const b = sc.bete("autorail", {x: VIADUC.b[0], y: VIADUC.y, z: VIADUC.b[1], fixe: true, cap: cap + k * Math.PI}); b.derriere = k * 21.9; } }},
  aviron: {especes: {aviron: 2, rameur: 4}, genre: "eau", ici: i => i.l >= 40, de: 10, a: 110, vu: 8, avance: [90, 420], porte: 460, garde: 70, gestes(b, dt, sc) {
      const c = b.coque; if (c) { b.x = c.x + Math.sin(c.cap) * b.recul; b.z = c.z + Math.cos(c.cap) * b.recul; b.y = c.y; b.cap = c.cap; b.roulis = c.roulis; b.marche = 1; b.avancer(dt); return; }
      // il suit la rivière : de temps en temps, il choisit la direction où il y a le plus d'eau devant lui, sans virer court
      b.quand = (b.quand || 0) - dt; if (b.quand < 0) { b.quand = .7; let best = -1e9; for (let k = -8; k <= 8; k++) { const a = b.cap + k * .09, l = filDeLeau(b.x, b.z, a, 110), n = Math.min(l, filDeLeau(b.x, b.z, a - .10, 60) + 40, filDeLeau(b.x, b.z, a + .10, 60) + 40) - Math.abs(k) * 2.2; if (n > best) { best = n; b.vers = a; b.reste = l; } } }
      const v = b.reste < 14 ? .4 : 4.1; b.v = lerp(b.v === undefined ? 4.1 : b.v, v, 1 - Math.exp(-dt / 2)); const d = tourner(0, b.vers - b.cap, 1); b.cap += clamp(d, -.16, .16) * (1 - Math.exp(-dt / .9)); const coup = Math.sin(b.equipe ? b.equipe.phase * 6.283 - 1 : 0) * .45; b.x += Math.sin(b.cap) * (b.v + coup) * dt; b.z += Math.cos(b.cap) * (b.v + coup) * dt; b.y = sc.lieu.y + .012 * Math.sin(T * 1.1 + b.phase0); b.roulis = .02 * Math.sin(T * .9 + b.phase0); b.avancer(0); },
    installe(sc) { const L = sc.lieu; let cap = 0, best = -1; for (let k = 0; k < 24; k++) { const a = k / 24 * 6.283, l = Math.min(filDeLeau(L.x, L.z, a, 160), 110) + Math.random() * 60; if (l > best) { best = l; cap = a; } } if (best < 60) return;
      const double = Math.random() < .55, c = sc.bete("aviron", {x: L.x, y: L.y, z: L.z, fixe: true, cap, robe: Math.floor(Math.random() * 3), taille: double ? 1 : .88}); c.vers = cap; const r = parmi([0, 0, 1]), phase = Math.random(), rythme = entre2(.92, 1.12);
      for (const z of double ? [.62, -.72] : [0]) { const b = sc.bete("rameur", {x: L.x, y: L.y, z: L.z, fixe: true, cap, robe: double && Math.random() < .5 ? (r + 1) % 3 : r}); b.recul = z; b.coque = c; b.phase = phase; b.rythme = rythme; c.equipe = b; } }},
  tracteur: {especes: {tracteur: 1}, genre: "pres", de: 22, a: 130, large: 60, vu: 14, avance: [80, 420], porte: 420, garde: 60, gestes(b, dt, sc) {   // il va au bout du pré, fait demi-tour, revient à côté
      const c = b.buts[b.i], d = Math.hypot(c.x - b.x, c.z - b.z); if (d < 4) b.i = (b.i + 1) % b.buts.length; const veut = tourner(0, Math.atan2(c.x - b.x, c.z - b.z) - b.cap, 1), tour = clamp(veut * 1.4, -.42, .42); b.braque = lerp(b.braque || 0, tour, 1 - Math.exp(-dt / .5)); const v = 2.3 * (1 - .35 * Math.abs(b.braque) / .42); b.cap += b.braque * dt; b.x += Math.sin(b.cap) * v * dt; b.z += Math.cos(b.cap) * v * dt; auSol(b); b.tangage *= .8; b.roulis *= .6;
      b.suit = b.suit === undefined ? b.cap : b.suit + v / 2.8 * Math.sin(b.cap - b.suit) * dt; b.roule = (b.roule || 0) + v * dt; b.ajouter("remorque", 0, clamp(tourner(0, b.suit - b.cap, 1), -.8, .8)); b.ajouter("roue_ar", b.roule / .82 % 6.28318); b.ajouter("roue_av", b.roule / .52 % 6.28318); b.ajouter("roue_re", b.roule / .48 % 6.28318); b.avancer(0); },
    installe(sc) { const L = sc.lieu; let best = null; for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI, u = champLibre(L.x, L.z, a, 90), w = champLibre(L.x, L.z, a + Math.PI, 90), l = u + w; if ((!best || l > best.l)) best = {a, u, w, l}; } if (best.l < 42) return; const {a, u, w} = best, X = (t, e) => ({x: L.x + Math.sin(a) * t + Math.cos(a) * e, z: L.z + Math.cos(a) * t - Math.sin(a) * e}), e = 3.6;
      const buts = [X(u - 11, -e), X(u - 5, 0), X(u - 11, e), X(-w + 11, e), X(-w + 5, 0), X(-w + 11, -e)]; const p = X(0, -e), b = sc.bete("tracteur", {x: p.x, z: p.z, cap: a, robe: Math.floor(Math.random() * 3)}); b.buts = buts; b.i = 0; }},
  ballon: {especes: {ballon: 4}, cache: false, fond: true, porte: 2900, garde: 1e9, gestes(b, dt, sc) { b.quand = (b.quand === undefined ? entre2(0, 40) : b.quand) - dt; if (b.quand < 0) { b.quand = entre2(20, 60); b.monte = entre2(-.5, .55); } b.vy = lerp(b.vy || 0, b.y < sc.base + 30 ? .5 : b.y > sc.base + 130 ? -.4 : b.monte || 0, 1 - Math.exp(-dt / 6)); b.x += Math.sin(sc.cap) * sc.v * dt; b.z += Math.cos(sc.cap) * sc.v * dt; b.y += b.vy * dt; b.cap += .012 * dt; if (poseAuLoin(b, 12)) b.avancer(0); },
    installe(sc) { sc.cap = Math.random() * 6.283; sc.v = entre2(.4, 1); const n = AMBIANCE.cle === "neige" ? 1 : parmi([1, 2, 2, 3, 4]), c = coinDeCiel(26, () => { const a = at(VOIE() ? entre2(700, 6200) : Math.random() * LONG), h = Math.random() * 6.283, d = entre2(300, 560); return {x: a.x + Math.sin(h) * d, z: a.z + Math.cos(h) * d, y: a.y + entre2(45, 110)}; }); sc.base = c.y - 60; for (let k = 0; k < n; k++) { const x = c.x + entre2(-130, 130) * k * .8, z = c.z + entre2(-130, 130) * k * .8, y = c.y + entre2(-22, 45) * (k ? 1 : 0); sc.bete("ballon", {x, z, y, fixe: true, ombre: 0, cap: Math.random() * 6.28, robe: (k + Math.floor(sc.v * 100)) % 4, taille: entre2(.9, 1.08)}); } }},
  parapente: {especes: {parapente: 4}, cache: false, fond: true, porte: 2600, garde: 1e9, gestes(b, dt, sc) { b.tourne += dt * b.sens * 9 / b.r; const m = T * .017 + b.phase0; b.x = b.cx + Math.sin(b.tourne) * b.r + 60 * Math.sin(m); b.z = b.cz + Math.cos(b.tourne) * b.r + 60 * Math.cos(m * 1.3); b.y = b.cy + 22 * Math.sin(T * .031 + b.phase0 * 2); b.cap = b.tourne + b.sens * 1.5708; b.roulis = -b.sens * .20; if (poseAuLoin(b, 5)) b.avancer(0); },
    installe(sc) { const p = CIEL.sommet.geometry; if (!p.boundingSphere) p.computeBoundingSphere(); const o = p.boundingSphere.center, a = Math.atan2(o.x, o.z), n = 2 + Math.floor(Math.random() * 3), c = coinDeCiel(20, () => { const d = entre2(480, 820), e = a + entre2(-.22, .22); return {x: PISTE.X[0] + Math.sin(e) * d, z: PISTE.Z[0] + Math.cos(e) * d, y: PISTE.Y[0] + d * entre2(.08, .30)}; }); for (let k = 0; k < n; k++) { const b = sc.bete("parapente", {x: 0, y: 0, z: 0, fixe: true, ombre: 0, robe: k % 3, posture: "debout"}); b.cx = c.x + entre2(-70, 70); b.cz = c.z + entre2(-70, 70); b.cy = c.y + entre2(-15, 25); b.r = entre2(24, 46); b.sens = Math.random() < .5 ? 1 : -1; b.tourne = Math.random() * 6.28; b.x = b.cx; b.z = b.cz; b.y = b.cy; } }},
  papillons: {grand: 1.9, chance: JOURNEE(2.4, .3, 1.4, 0, 0), especes: {papillon: 6}, genre: "pres", de: 3.4, a: 6.5, porte: 60, gestes(b, dt, sc) {   // il hésite : trois directions à la fois, jamais la même
      const L = sc.lieu, t = T + b.phase0 * 7; b.vers = Math.sin(t * .9) * 2.4 + Math.sin(t * .37 + 1) * 3.1; if (Math.hypot(b.x - L.x, b.z - L.z) > 2.6) b.vers = Math.atan2(L.x - b.x, L.z - b.z); b.cap = tourner(b.cap, b.vers, 1 - Math.exp(-dt / .25)); const v = .75 + .35 * Math.sin(t * 2.3); b.x += Math.sin(b.cap) * v * dt; b.z += Math.cos(b.cap) * v * dt; b.y = hauteur(b.x, b.z) + .75 + .32 * Math.sin(t * 1.7) + .16 * Math.sin(t * 4.1); b.roulis = .25 * Math.sin(t * 3.1); b.marche = 1; b.avancer(dt); },
    installe(sc) { const n = 2 + Math.floor(Math.random() * 3), r = Math.floor(Math.random() * 4); for (let k = 0; k < n; k++) { const b = sc.bete("papillon", {x: sc.lieu.x + entre2(-1.5, 1.5), z: sc.lieu.z + entre2(-1.5, 1.5), y: sc.lieu.y + .8, fixe: true, cap: Math.random() * 6.28, robe: (r + (Math.random() < .4 ? 1 : 0)) % 4}); b.allure = "vol"; } }}
});
/* ---- le programme de la sortie ---- */
function loinDepart() {
  VIE.rares = []; const avant = VIE.derniers; for (const [nom, R] of Object.entries(RARES)) { if (R.ici && !R.ici()) continue; const voulu = VIE_VEUT === nom; if (!voulu && (VIE_VEUT || Math.random() > chanceVie(nom, R.chance) * (avant.includes(nom) ? .4 : 1))) continue;
    const ou = R.ou && R.ou(); VIE.rares.push({nom, m: ou && !voulu ? entre2(ou[0], ou[1]) : 0, essais: 0}); }
  if (!VIE_VEUT && VIE.rares.length > 2) VIE.rares.length = 2;
}
function loinMaj() {
  if (!VIE.L || !VIE.rares || ARRIVEE.photo) return;
  for (const r of VIE.rares) { if (r.fait || r.quand > VIE.t) continue; const ici = VOIE() ? S.s : VIE.m;
    if (r.nom === "train") { const v = Math.max(3, S.v || 0), reste = VIADUC.sous - S.s; if (reste < 40) r.fait = true; if (reste > 32 * v) continue; } else if (ici < r.m) continue;
    const F = SCENES[r.nom]; r.quand = VIE.t + 3; if (F.fond) { r.fait = nouvelleScene(r.nom, {x: 0, y: 0, z: 0, o: 0, genre: "rien"}); } else { r.fait = nouvelleScene(r.nom); if (++r.essais > 25) r.fait = true; } if (r.fait) VIE.vus = [r.nom, ...VIE.vus]; }
}
