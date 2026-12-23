/* ============ la fluidité ============ */
/* celle de toute la sortie, par bouts de 50 m : images, retards (plus de 50 ms) et temps de calcul du jeu (hors carte graphique) ; elle part avec le rapport du vélo (journal.js) */
const FLUIDE = {bouts: [], avant: 0, n: 0, lentes: 0};
function mesurerTour(debut) {
  const fin = performance.now(), actif = S.mode && !S.pause && !MENU.ouvert && !FILM.actif && !document.hidden;
  if (actif && FLUIDE.avant) { const k = Math.floor(S.s / 50), b = FLUIDE.bouts[k] || (FLUIDE.bouts[k] = {n: 0, ms: 0, lentes: 0, calcul: 0}), dt = fin - FLUIDE.avant; b.n++; b.ms += dt; b.calcul += fin - debut; FLUIDE.n++; if (dt > 50) { b.lentes++; FLUIDE.lentes++; } }
  FLUIDE.avant = actif ? fin : 0;
}
function rapportFluide() {
  if (!FLUIDE.n) return []; let ms = 0, calcul = 0; FLUIDE.bouts.forEach(b => { ms += b.ms; calcul += b.calcul; });
  return ["Bulle B · toute la sortie : " + (FLUIDE.n / ms * 1000).toFixed(1) + " images/s, " + (FLUIDE.lentes / FLUIDE.n * 100).toFixed(1) + " % en retard (plus de 50 ms), calcul " + (calcul / FLUIDE.n).toFixed(1) + " ms par image · ordres groupés : " + (BLOCS.multi ? "oui" : "non"),
    "fluidité par bout de 50 m (mètre:images/s/retards/calcul en ms) : " + FLUIDE.bouts.map((b, k) => k * 50 + ":" + (b.n / b.ms * 1000).toFixed(1) + "/" + b.lentes + "/" + (b.calcul / b.n).toFixed(1)).filter(Boolean).join(" "),
    ...(PELOTON.t ? ["adversaires : ta place " + rangCourse() + " sur " + PARTANTS + " · doublés " + PELOTON.doubles + ", passé par " + PELOTON.doublePar + " · " + PELOTON.faits.join(" ; ")] : [])];
}

/* ---- les mesures, seulement avec ?diag=1 ----
   Combien coûte une image, sur le PC ou sur l'écran du vélo. Rien ne change sans ?diag=1. Dans la console, ou depuis les outils (outils/) :
     __diag.course(s0, longueur, v)   le cycliste roule tout seul de s0 à s0 + longueur (m) à v m/s, puis repart de s0
     __diag.duo(true)                 un second cycliste complet à côté (toujours mesurer avec deux vélos)
     __diag.adversaires(2)            autant d'adversaires juste devant, à notre vitesse ; combien on en voit
     __diag.v({ips: 60})              sans la limite de 30 images/s ; __diag.v() la remet
     __diag.mesurer(secondes)         images par seconde, images en retard, intervalles et temps du jeu (médiane, P95, P99) */
const DIAG = PARAMS.has("diag") ? {course: null, t0: 0, part: 0, parts: null, ips: 0, rafs: 0, f: null, duo: null} : null;
function diagRaf() { DIAG.rafs++; }
function diagDebut() { DIAG.t0 = DIAG.part = performance.now(); DIAG.parts = {}; }
function diagPart(nom) { const t = performance.now(); DIAG.parts[nom] = (DIAG.parts[nom] || 0) + t - DIAG.part; DIAG.part = t; }
function diagFin(now, ecoule) {
  const f = DIAG.f; if (!f) return;
  f.iv.push(ecoule * 1000); f.js.push(performance.now() - DIAG.t0); for (const k in DIAG.parts) (f.p[k] = f.p[k] || []).push(DIAG.parts[k]);
  f.calls.push(renderer.info.render.calls); f.tri.push(renderer.info.render.triangles);
}
function diagAvance(dt) {   // une image du cycliste qui roule tout seul
  const c = DIAG.course; if (T < 1) return;
  S.s += c.v * dt; if (S.s > c.s0 + c.l) { S.s = c.s0; M.y = null; CAM.y = null; }
  S.v = S.v2 = S.vL = S.vd = c.v; S.t += dt;
}
function diagDuo(dt, S) {   // le second cycliste, à 1,10 m, sur la même trajectoire (velo.js)
  const D2 = DIAG.duo, g = D2.g, v = DIAG.course ? DIAG.course.v : 0, relief = PISTE.PENTE[idx(S.s)] || 0; if (!D2.actif) return;
  g.position.copy(COUREUR.g.position); g.rotation.copy(COUREUR.g.rotation); g.translateX(1.1); if (v > 0) g.translateZ(.64 * Math.sin(S.s * .046) + .19 * Math.sin(S.s * .13));
  const y = hauteur(g.position.x, g.position.z); if (Math.abs(y - g.position.y) < .45) g.position.y = y;
  g.visible = COUREUR.g.visible; tacheCoureur(g, D2.tache);
  D2.e.poser(dt, {cadence: v > 0 ? Math.max(0, 82 + 4 * Math.sin(S.s * .07) - relief * 65) : 0, vitesse: v, pente: relief, virage: -VELO.incl || 0, effort: clamp(.48 + relief * 6, .18, .94), routeBulle: v > 0, braquet: 7, nBraquets: 15});
  feuSecond(D2.e);
}
if (DIAG) {
  const stats = L => { if (!L || !L.length) return null; const a = L.slice().sort((x, y) => x - y), q = p => +a[Math.min(a.length - 1, Math.floor(a.length * p))].toFixed(2);
    return {med: q(.5), p95: q(.95), p99: q(.99), max: q(1), moy: +(a.reduce((s, x) => s + x, 0) / a.length).toFixed(2)}; };
  window.__diag = {
    course(s0 = 0, l = LONG, v = 10) { if (!S.mode) commencer("essai"); S.auto = false; DIAG.course = {s0, l, v}; S.s = s0; M.y = null; CAM.y = null; return "en route"; },
    v(o = {}) { DIAG.ips = o.ips || 0; return DIAG.ips; },
    async duo(oui = true) {
      if (oui && !DIAG.duo) { const f = equipementPuys(true), e = await Coureur.equipage({velo: VeloPop.fabriquer(f.velo)}), g = new THREE.Group();
        Figurine.habiller(e, f.corps); eclairerCoureur(e); g.name = "duo"; g.rotation.order = "YZX"; g.add(e.groupe); e.detail(0); scene.add(g); DIAG.duo = {e, g, tache: {m: null}}; }
      if (DIAG.duo) { DIAG.duo.actif = oui; DIAG.duo.g.visible = oui; if (DIAG.duo.tache.m) DIAG.duo.tache.m.visible = oui; }
      return this.duoEtat();
    },
    async adversaires(n = 2) {
      await preparerAdversaires(); PELOTON.voulu = true; pelotonDepart(); Object.assign(PELOTON, {neuf: false, parti: true, prochain: 1e9});
      for (let i = 0; i < n; i++) { const b = recruter(3.5 + 3.5 * i); Object.defineProperties(b, {vl: {get: () => S.vd, set() {}}, d: {get: () => 3.5 + 3.5 * i, set() {}}}); b.v = S.vd; }
      await new Promise(r => setTimeout(r, 1500)); return PELOTON.L.filter(b => b.corps && b.corps.g.visible).length;
    },
    duoEtat: () => ({actif: !!(DIAG.duo && DIAG.duo.actif), place: !!(DIAG.duo && DIAG.duo.actif && DIAG.duo.g.visible)}),
    async mesurer(sec = 8) {
      const r0 = DIAG.rafs, t0 = performance.now(); DIAG.f = {iv: [], js: [], p: {}, calls: [], tri: []};
      await new Promise(r => setTimeout(r, sec * 1000)); const f = DIAG.f, dur = (performance.now() - t0) / 1000, p = {}; DIAG.f = null;
      for (const k in f.p) p[k] = stats(f.p[k]);
      return {n: f.iv.length, ips: +(f.iv.length / dur).toFixed(2), rafs: +((DIAG.rafs - r0) / dur).toFixed(1), retard: +(f.iv.filter(x => x > 1350 / (DIAG.ips || IMAGES_MAX)).length / Math.max(1, f.iv.length) * 100).toFixed(2),
        iv: stats(f.iv), js: stats(f.js), parts: p, calls: stats(f.calls), tri: stats(f.tri), s: Math.round(S.s), mem: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1e6) : null};
    }
  };
}
