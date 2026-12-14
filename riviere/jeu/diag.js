/* ============ le banc du coût fixe : ?diag=1 (12/12, Bulle, lot 4) ============
   Pour savoir combien coûte vraiment une image sur l'écran du vélo, et quelle marge il reste à 30 images/s. Rien ne change sans ?diag=1
   (une seule vérification par image). Piloté depuis le PC par velo-ecran/diag.py (protocole DevTools), ou à la main dans la console :
     __diag.course(s0, longueur, v)   le cycliste roule tout seul de s0 à s0 + longueur (mètres de décor) à v m/s, puis repart de s0
     __diag.v({...})                  une variante, sans recharger (voir VARIANTES plus bas) ; __diag.v() remet tout comme avant
     __diag.mesurer(secondes)         les chiffres des images qui suivent : intervalles (médiane, P95, P99), images en retard, temps du jeu
                                      par image (logique, dessin, interface) ; jamais de readPixels ni de gl.finish
     __diag.marge("cpu"|"px"|"dessins", pas, max, secondes)   le lest ajouté peu à peu jusqu'à ce que les 30 images/s ne tiennent plus
   ?diag=marques : en plus, des repères performance.mark / measure par image (« jeu:logique », « jeu:dessin », « jeu:hud »), lus dans une trace
   Chrome (catégorie blink.user_timing). Mode d'emploi et résultats : riviere/MOTEUR.md, « Le coût fixe d'une image ». */
const DIAG = PARAMS.has("diag") ? {marques: PARAMS.get("diag") === "marques", course: null, t0: 0, part: 0, parts: null, ips: 0, rafs: 0, f: null, var: {}, orig: {}, lestPx: null, lestD: null} : null;
function diagRaf() { DIAG.rafs++; }
function diagDebut() { DIAG.t0 = DIAG.part = performance.now(); DIAG.parts = {}; if (DIAG.marques) performance.mark("jeu:debut"); }
function diagPart(nom) { const t = performance.now(); DIAG.parts[nom] = (DIAG.parts[nom] || 0) + t - DIAG.part; DIAG.part = t; if (DIAG.marques) { performance.measure("jeu:" + nom, "jeu:debut"); performance.mark("jeu:debut"); } }
function diagFin(now, ecoule) {
  const v = DIAG.var;
  if (v.lest_cpu) { const fin = performance.now() + v.lest_cpu; while (performance.now() < fin) { /* lest : du calcul du jeu en plus, pour mesurer la marge */ } diagPart("lest"); }
  const f = DIAG.f; if (!f) return;
  f.iv.push(ecoule * 1000); f.js.push(performance.now() - DIAG.t0); for (const k in DIAG.parts) (f.p[k] = f.p[k] || []).push(DIAG.parts[k]);
  f.calls.push(renderer.info.render.calls); f.tri.push(renderer.info.render.triangles);
}
/* le cycliste roule tout seul, à vitesse fixe, sur un morceau du parcours (le même chemin de caméra pour chaque variante) */
function diagAvance(dt) {
  const c = DIAG.course; if (T < 1) return;
  S.s += c.v * dt; if (S.s > c.s0 + c.l) { S.s = c.s0; M.y = null; CAM.y = null; }
  S.vd = c.v; S.v2 = S.vL = c.v; S.v = c.v; S.t += dt;
}
const DIAG_STATS = L => { if (!L || !L.length) return null; const a = L.slice().sort((x, y) => x - y), q = p => a[Math.min(a.length - 1, Math.floor(a.length * p))];
  return {med: +q(.5).toFixed(2), p95: +q(.95).toFixed(2), p99: +q(.99).toFixed(2), max: +a[a.length - 1].toFixed(2), moy: +(a.reduce((s, x) => s + x, 0) / a.length).toFixed(2)}; };
/* le lest de carte graphique : N passes plein écran qui n'ajoutent rien à l'image (mélange additif d'une couleur multipliée par 0, que le
   compilateur ne peut pas retirer) ; leur prix se mesure à part (__diag.marge("px") en dessin vide, velo-ecran/diag.py) */
function diagPassePx() {
  if (DIAG.lestPx) return DIAG.lestPx;
  const m = new THREE.ShaderMaterial({uniforms: {uZero: {value: 0}}, depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation,
    vertexShader: "void main() { gl_Position = vec4(position.xy, 0., 1.); }",
    fragmentShader: "uniform float uZero; void main() { vec3 c = gl_FragCoord.xyx * .001; for (int i = 0; i < 4; i++) c = fract(c * 1.37 + .11); gl_FragColor = vec4(c * uZero, 0.); }"});
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  const sc = new THREE.Scene(), me = new THREE.Mesh(g, m); me.frustumCulled = false; sc.add(me);
  return DIAG.lestPx = {sc, cam: new THREE.Camera()};
}
/* le lest de dessins : N petits triangles dégénérés (aucun pixel) devant la caméra, avec le matériau du monde : le prix d'un dessin de plus
   (three.js, le processus de la carte graphique, le pilote), sans pixel */
function diagDessins(n) {
  if (!DIAG.lestD) { DIAG.lestD = new THREE.Group(); DIAG.lestD.name = "diag-dessins"; camera.add(DIAG.lestD); if (!camera.parent) scene.add(camera); }
  const G = DIAG.lestD, geo = DIAG.geoD || (DIAG.geoD = (() => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, -3, 0, 0, -3, 0, 0, -3], 3)); g.setAttribute("color", new THREE.Float32BufferAttribute([1, 1, 1, 1, 1, 1, 1, 1, 1], 3)); return g; })());
  const mat = typeof MAT_MONDE !== "undefined" ? MAT_MONDE : new THREE.MeshBasicMaterial();
  while (G.children.length < n) { const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; G.add(m); }
  while (G.children.length > n) G.remove(G.children[G.children.length - 1]);
}
/* VARIANTES (une à la fois pour mesurer ; toutes remises par __diag.v()) :
   hud: "fige" (plus récrit, toujours affiché) | "cache" (masqué, plus récrit) | "plat" (sans contour ni ombre du texte)
   profil: "fige" (le profil d'altitude n'est plus redessiné) | "cache"
   traits: false (pas de traits de vitesse) ; ciel: false ; coureur: "cache" (plus dessiné, toujours animé) | "fige" (plus animé ni dessiné)
   fantome: "detache" (le fantôme caché retiré de la scène : plus de matrices recalculées)
   dessin: "vide" (l'écran effacé seulement) | "sans" (rien : la toile n'est plus touchée)
   ips: 60 (sans la limite de 30) ; finesse: [w, h] (diagnostic seulement : la toile plus petite, agrandie par Chrome)
   lest_cpu: ms de calcul en plus par image ; lest_px: N passes plein écran ; lest_dessins: N dessins de plus */
const DIAG_VAR = {
  hud(val) { document.body.classList.toggle("diag-hud-cache", val === "cache"); document.body.classList.toggle("diag-hud-plat", val === "plat"); },
  profil(val) { $("profil").style.visibility = val === "cache" ? "hidden" : ""; },
  traits(val) { if (val === false) { DIAG.orig.traits = DIAG.orig.traits || dessinerTraits; dessinerTraits = () => {}; } else if (DIAG.orig.traits) dessinerTraits = DIAG.orig.traits; },
  ciel(val) { CIEL.m.visible = val !== false; },
  coureur(val) { for (const g of scene.children.filter(o => /^(coureur|tache-coureur|velo)/.test(o.name)).concat(COUREUR.g ? [COUREUR.g] : [])) g.visible = !val; if (val === "fige") { DIAG.orig.anim = DIAG.orig.anim || animerMonture; animerMonture = () => {}; } else if (DIAG.orig.anim) animerMonture = DIAG.orig.anim; },
  fantome(val) { const g = FANTOME_C.g; if (!g) return; if (val === "detache") { if (g.parent) { DIAG.orig.fParent = g.parent; g.parent.remove(g); } } else if (DIAG.orig.fParent && !g.parent) DIAG.orig.fParent.add(g); },
  dessin(val) { if (!DIAG.orig.dessiner) DIAG.orig.dessiner = dessiner;
    dessiner = val === "vide" ? () => { renderer.setRenderTarget(null); renderer.autoClear = false; renderer.clear(); diagApres(); } : val === "sans" ? () => {} : () => { DIAG.orig.dessiner(); diagApres(); }; },
  ips() {}, lest_cpu() {}, lest_px() {},
  finesse(val) { if (val) renderer.setSize(val[0], val[1], false); else tailleEcran(); },
  lest_dessins(val) { diagDessins(val || 0); },
};
function diagApres() { const n = DIAG.var.lest_px | 0; if (!n) return; const P = diagPassePx(); for (let i = 0; i < n; i++) renderer.render(P.sc, P.cam); }
if (DIAG) {
  const st = document.createElement("style");
  st.textContent = "body.diag-hud-cache .hud, body.diag-hud-cache #profil, body.diag-hud-cache #hVitesses { visibility: hidden !important; } body.diag-hud-plat .hud, body.diag-hud-plat .hud *, body.diag-hud-plat #hVitesses .vit { -webkit-text-stroke: 0 !important; text-shadow: none !important; }";
  document.head.appendChild(st);
  const hud0 = hud, majProfil0 = majProfil;
  hud = () => { const v = DIAG.var.hud; if (v === "fige" || v === "cache") return; hud0(); };
  majProfil = () => { const v = DIAG.var.profil; if (v === "fige" || v === "cache") { if (MACHINE.physique && S.mode && DIAG.var.hud !== "fige") majPenteVelo(); return; } majProfil0(); };
  const appliquer = (o) => { for (const k of Object.keys(DIAG.var)) if (!(k in o) && DIAG_VAR[k]) DIAG_VAR[k](undefined); DIAG.var = Object.assign({}, o); for (const k in o) if (DIAG_VAR[k]) DIAG_VAR[k](o[k]); else throw new Error("variante inconnue : " + k); DIAG.ips = o.ips || 0; };
  DIAG_VAR.dessin(undefined);
  window.__diag = {
    course(s0 = 0, l = LONG, v = 10) { if (!S.mode) commencer("essai"); S.auto = false; DIAG.course = {s0, l, v}; S.s = s0; M.y = null; CAM.y = null; return "en route"; },
    v(o = {}) { appliquer(o); return JSON.stringify(DIAG.var); },
    async mesurer(sec = 8) {
      const r0 = DIAG.rafs, t0 = performance.now(); DIAG.f = {iv: [], js: [], p: {}, calls: [], tri: []};
      await new Promise(r => setTimeout(r, sec * 1000)); const f = DIAG.f; DIAG.f = null; const dur = (performance.now() - t0) / 1000;
      const plafond = DIAG.ips || IMAGES_MAX, vs = f.iv.filter(x => x > 1000 / plafond * 1.35).length, p = {};
      for (const k in f.p) p[k] = DIAG_STATS(f.p[k]);
      return {var: DIAG.var, n: f.iv.length, ips: +(f.iv.length / dur).toFixed(2), rafs: +((DIAG.rafs - r0) / dur).toFixed(1), retard: +(vs / Math.max(1, f.iv.length) * 100).toFixed(2),
        iv: DIAG_STATS(f.iv), js: DIAG_STATS(f.js), parts: p, calls: DIAG_STATS(f.calls), tri: DIAG_STATS(f.tri), s: Math.round(S.s), mem: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1e6) : null};
    },
    async marge(sorte = "cpu", pas = 2, max = 40, sec = 6, base = {}) {
      const cle = {cpu: "lest_cpu", px: "lest_px", dessins: "lest_dessins"}[sorte], L = [];
      for (let x = 0; x <= max; x += pas) { appliquer(Object.assign({}, base, {[cle]: x})); await new Promise(r => setTimeout(r, 1200));
        const m = await this.mesurer(sec); L.push({[cle]: x, ips: m.ips, retard: m.retard, iv_p95: m.iv.p95, js_med: m.js.med});
        if (m.retard > 2 || m.ips < (DIAG.ips || IMAGES_MAX) * .93) break; }
      appliquer(base); return L;
    },
  };
}

// Banc duo Bulle. Installation à la demande, après chargement du coureur.
// Un second squelette et un vélo complet, sans capteur, inventaire ni enregistrement.
if (DIAG && PARAMS.get("duo") === "1" && PARAMS.get("monde") === "bd" && PARAMS.get("cable") === "0") {
  let charge = null, second = null, demande = 0, actif = false, poses = 0, cadence = 82;
  const essaiDuo = () => S.mode === "essai" && DIAG.course && COUREUR.etat === "pret";
  const ombrePartenaire = {m:null};
  function masquerPartenaire(g) {
    g.visible=false;
    if(ombrePartenaire.m) ombrePartenaire.m.visible=false;
  }
  function retirerDuo() {
    if(second) masquerPartenaire(second.g);
    actif = false;
    if (second && second.g.parent) second.g.parent.remove(second.g);
  }
  async function construireDuo() {
    const essai = typeof equipementPuys === "function" ? equipementPuys(true) : null;
    const e = await Coureur.equipage({coureur: "grimpeur", velo: VeloPop.fabriquer(essai ? essai.velo : ficheVeloEB()), habits: false});
    Figurine.habiller(e, essai ? essai.corps : ficheCoureur());
    eclairerCoureur(e);
    const g = new THREE.Group();
    g.name = "diag-duo";
    g.rotation.order = "YZX";
    g.visible = false;
    g.add(e.groupe);
    e.detail(0);
    // NET peut restreindre scene.children à la liste renvoyée par herosAPart.
    const liste = herosAPart, poser = poserCoureur, debut = diagDebut;
    herosAPart = function () {
      const groupes = liste();
      if (actif) groupes.push(g);
      return groupes;
    };
    diagDebut = function () {
      debut();
      if (!actif) return;
      if (!essaiDuo()) retirerDuo();
      // RENDU_TOT dessine maintenant la pose précédente, avant le prochain poserCoureur.
      // Conserver sa visibilité jusque-là, y compris pendant une pause.
      else if (!COUREUR.g.visible) masquerPartenaire(g);
    };
    poserCoureur = function (t, dt, etat, mouvement) {
      const retour = poser(t, dt, etat, mouvement);
      if (!actif || !essaiDuo()) return retour;
      if (!COUREUR.g.visible) { masquerPartenaire(g); return retour; }
      // Même trajectoire décalée de 1,10 m sur l'axe local du vélo. Aucun calcul réseau.
      g.position.copy(COUREUR.g.position);
      g.rotation.copy(COUREUR.g.rotation);
      g.translateX(1.10);
      // Prototype du compagnon, réservé au banc et opt-in. Même voie, pas de dépassement.
      const vivant=PARAMS.get("compagnon")==="1" && DIAG.course.v>0;
      const relief=PISTE.PENTE[idx(etat.s)]||0;
      if(vivant)g.translateZ(.64*Math.sin(etat.s*.046)+.19*Math.sin(etat.s*.13));
      g.visible = true;
      if (essai && typeof hauteur === "function") {
        const y = hauteur(g.position.x,g.position.z);
        if(Number.isFinite(y) && Math.abs(y-g.position.y)<.45) g.position.y=y;
        if (typeof DA_CEL!=="undefined" && DA_CEL && PARAMS.get("tache")!=="0" && PARAMS.get("tache_duo")!=="0")
          tacheCoureur(g,ombrePartenaire);
      }
      e.poser(dt, {cadence: DIAG.course.v > 0 ? (vivant ? Math.max(0,cadence+4*Math.sin(etat.s*.07)-relief*65) : cadence) : 0, vitesse: DIAG.course.v, pente: PISTE.PENTE[idx(etat.s)] || 0,
        virage: -VELO.incl || 0, effort: vivant?Math.max(.18,Math.min(.94,.48+relief*6)):.5, routeBulle:vivant, braquet: 7, nBraquets: 15});
      g.updateMatrixWorld(true);
      poses++;
      return retour;
    };
    return {g};
  }
  window.__diag.duoEtat = () => ({actif, poses, cadence, place: !!(actif && second.g.visible)});
  window.__diag.duo = async (oui = true, rpm = 82) => {
    const ordre = ++demande;
    retirerDuo();
    if (!oui) return window.__diag.duoEtat();
    if (!essaiDuo() || !Number.isFinite(rpm) || rpm < 0 || rpm > 180)
      throw Error("Lancer __diag.course en essai avec le coureur prêt. Cadence de 0 à 180.");
    if (!charge) charge = construireDuo().catch(err => { charge = null; throw err; });
    const modele = await charge;
    if (ordre !== demande || !essaiDuo()) return window.__diag.duoEtat();
    second = modele;
    cadence = rpm;
    second.g.visible = false;
    second.g.traverse(o => { o.layers.mask = COUREUR.g.layers.mask; });
    scene.add(second.g);
    actif = true;
    return window.__diag.duoEtat();
  };
}
