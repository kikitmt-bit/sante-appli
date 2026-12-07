/* ============ le vestiaire (Pathetico, lot 2, 7/12) ============
   À vélo, la vignette « Ton coureur » du menu ouvre le vestiaire : ton coureur en 3D qui pédale sur un podium (il tourne tout seul, ou au doigt),
   et à côté tout ce qui se choisit : le coureur (peau, yeux, coiffure, barbe, sur la tête, lunettes, haut, motif, bas, chaussettes, chaussures,
   gants, petits plus, et leurs couleurs) et le vélo (cadre, roues, pneus, selle, guidon, compteur, valves, petits plus, couleurs).
   Les choix viennent du catalogue d'Échappée Belle (Figurine.PIECES, VeloPop.PIECES) ; ils sont gardés sur l'appareil (pathetico_coureur,
   pathetico_velo) et le coureur du jeu est refait en fermant. Tout est ouvert pour l'instant : comment on gagne les habits et les pièces
   sera décidé avec Kiki. L'aperçu a son propre petit moteur 3D, en pause entre deux visites, libéré en quittant le menu. */
const VEST = {el: null, r: null, scene: null, cam: null, e: null, onglet: "coureur", angle: .7, auto: true, raf: 0, fc: null, fv: null, veloAffiche: null, tenueAffichee: null, charge: null, maj: false, change: false, glisse: null, reprise: 0};
function vestiaireDispo() { return typeof coureurVoulu === "function" && coureurVoulu() && MACHINE.monture === "cycliste" && COUREUR.etat !== "echec"; }
/* les couleurs, rangées sous la pièce qu'elles peignent : [clé, index ou null, nom] */
const VEST_COULEURS = {
  tete: [["tete_couleur", null, "Couleur"]], motif: [["couleurs", 0, "Couleur 1"], ["couleurs", 1, "Couleur 2"], ["couleurs", 2, "Couleur 3"]],
  bas: [["bas_couleurs", 0, "Couleur 1"], ["bas_couleurs", 1, "Couleur 2"]], chaussettes: [["chaussettes_couleur", null, "Couleur"]],
  chaussures: [["chaussures_couleur", null, "Couleur"]], gants: [["gants_couleur", null, "Couleur"]]};
const VEST_VELO_COUL = [["cadre", "Cadre"], ["cadre2", "Filet du cadre"], ["jante", "Jantes"], ["selle", "Selle"], ["guidoline", "Guidoline"], ["pneu", "Pneus (de couleur)"]];
const VEST_CSS = `
#vestiaire { position: fixed; inset: 0; z-index: 30; display: flex; background: #22315A; color: #383828; font-size: clamp(15px, 2.1vh, 21px); line-height: 1.1; }
#vestiaire .v-scene { position: relative; flex: 1 1 46%; min-width: 0; }
#vestiaire .v-scene canvas { position: absolute; inset: 0; width: 100%; height: 100%; touch-action: none; display: block; }
#vestiaire .v-aide { position: absolute; left: 0; right: 0; bottom: 14px; text-align: center; color: #F8F8E8; opacity: .75; font-size: .85em; pointer-events: none; text-shadow: 2px 2px 0 #1B2440; }
#vestiaire .v-titre { position: absolute; left: 16px; top: 12px; color: #F8C838; font-size: 1.9em; text-shadow: 3px 3px 0 #1B2440; pointer-events: none; }
#vestiaire .v-panneau { flex: 1 1 54%; min-width: 0; display: flex; flex-direction: column; gap: 8px; padding: 12px 14px 14px 0; box-sizing: border-box; }
#vestiaire .v-haut { display: flex; gap: 8px; flex-wrap: wrap; flex: none; }
#vestiaire button { font: inherit; color: inherit; cursor: pointer; border: 3px solid #484838; border-radius: 12px 5px; box-shadow: 3px 3px 0 #1B2440; background: #F8F8E8; padding: .3em .7em; }
#vestiaire button:active { transform: translate(2px, 2px); box-shadow: 1px 1px 0 #1B2440; }
#vestiaire .v-haut .on { background: #F8C838; }
#vestiaire .v-ok { margin-left: auto; background: #D83830; color: #F8F8E8; }
#vestiaire .v-liste { flex: 1; overflow-y: auto; background: #F8F8E8; border: 3px solid #484838; border-radius: 12px 5px; box-shadow: 3px 3px 0 #1B2440; padding: 6px 14px 14px; }
#vestiaire h3 { margin: 12px 0 5px; font-weight: normal; color: #C03028; font-size: 1.15em; }
#vestiaire .v-choix { display: flex; flex-wrap: wrap; gap: 6px; }
#vestiaire .v-choix button { padding: .2em .55em; font-size: .9em; box-shadow: 2px 2px 0 #1B2440; border-width: 2px; }
#vestiaire .v-choix button.on { background: #F8C838; }
#vestiaire .v-coul { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin-top: 6px; }
#vestiaire .v-coul small { color: #686850; min-width: 5.5em; font-size: .78em; }
#vestiaire .v-coul button { width: 1.7em; height: 1.7em; padding: 0; border-radius: 50%; border-width: 2px; box-shadow: 1px 1px 0 #1B2440; }
#vestiaire .v-coul button.on { outline: 3px solid #F8C838; outline-offset: 1px; }
#vestiaire .v-petit { color: #686850; font-size: .8em; margin: 10px 0 0; }
#vestiaire .v-attente { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; color: #F8F8E8; text-shadow: 2px 2px 0 #1B2440; }
@media (orientation: portrait) { #vestiaire { flex-direction: column; } #vestiaire .v-scene { flex: 0 0 40%; } #vestiaire .v-panneau { padding: 0 10px 10px; } }`;

async function ouvrirVestiaire() {
  if (VEST.el) return;
  if (!document.getElementById("vestiaireCss")) { const st = document.createElement("style"); st.id = "vestiaireCss"; st.textContent = VEST_CSS; document.head.appendChild(st); }
  const el = VEST.el = document.createElement("div"); el.id = "vestiaire";
  el.innerHTML = `<div class="v-scene"><canvas></canvas><div class="v-titre">Le vestiaire</div><div class="v-aide">Fais-le tourner du doigt</div><div class="v-attente">Ton coureur arrive…</div></div>
    <div class="v-panneau"><div class="v-haut"><button data-o="coureur">Le coureur</button><button data-o="velo">Le vélo</button><button class="v-hasard">🎲 Au hasard</button><button class="v-ok">✓ C'est parti</button></div>
    <div class="v-liste"></div></div>`;
  document.body.appendChild(el);
  if (!CHANTIER.pret) CHANTIER.attenteVestiaire = new Promise(ok => { VEST.rendreChantier = ok; });
  el.querySelectorAll("[data-o]").forEach(b => b.onclick = () => { VEST.onglet = b.dataset.o; dessinerVestiaire(); });
  el.querySelector(".v-ok").onclick = fermerVestiaire;
  el.querySelector(".v-hasard").onclick = () => vestiaireHasard();
  el.querySelector(".v-liste").onclick = e => { const b = e.target.closest("button[data-k]"); if (b) vestiaireChoisir(b); };
  // le coureur attend ses fichiers (chargés au démarrage de la page, figurine.js)
  for (let i = 0; i < 300 && COUREUR.etat !== "pret" && COUREUR.etat !== "echec" && VEST.el === el; i++) await new Promise(r => setTimeout(r, 100));
  if (VEST.el !== el) return;
  if (COUREUR.etat !== "pret" || !window.Figurine) { el.querySelector(".v-attente").textContent = "Le vestiaire n'a pas pu se charger (réseau ?)."; return; }
  VEST.fc = ficheCoureur(); VEST.fv = ficheVeloEB(); VEST.change = false;
  dessinerVestiaire();
  try { apercuVestiaire(); } catch (err) { erreurVestiaire(err); }
}
function fermerVestiaire() {
  const el = VEST.el; if (!el) return;
  cancelAnimationFrame(VEST.raf); clearTimeout(VEST.reprise);
  if (VEST.r) {
    const cv = VEST.r.domElement;
    cv.onpointerdown = cv.onpointermove = cv.onpointerup = cv.onpointercancel = null;
    cv.remove();
  }
  Object.assign(VEST, {el: null, fc: null, fv: null, charge: null, raf: 0, glisse: null, auto: true});
  if (VEST.rendreChantier) {
    CHANTIER.attenteVestiaire = null; VEST.rendreChantier(); VEST.rendreChantier = null;
  }
  el.remove();
  if (VEST.change) { VEST.change = false; actualiserCoureurDeRoute(); }
  if (typeof majTuiles === "function") majTuiles();
}
async function actualiserCoureurDeRoute() {
  VEST.routeDemandee = true;
  if (VEST.routeEnCours) return;
  VEST.routeEnCours = true;
  try {
    while (VEST.routeDemandee) {
      VEST.routeDemandee = false;
      try { await fabriquerCoureur(); }
      catch (err) { console.warn("coureur pas refait :", err); }
    }
  } finally { VEST.routeEnCours = false; }
}
/* la liste de ce qui se choisit, pour l'onglet ouvert */
function dessinerVestiaire() {
  const el = VEST.el; if (!el || !VEST.fc) return;
  el.querySelectorAll("[data-o]").forEach(b => b.classList.toggle("on", b.dataset.o === VEST.onglet));
  const velo = VEST.onglet === "velo", P = velo ? VeloPop.PIECES : Figurine.PIECES, f = velo ? VEST.fv : VEST.fc, palette = velo ? VeloPop.COULEURS : Figurine.COULEURS;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"})[c]);
  const pastilles = (liste, val, k, i) => liste.map(c => `<button data-k="${k}" data-c="${c}"${i != null ? ` data-i="${i}"` : ""} class="${String(val).toLowerCase() === c.toLowerCase() ? "on" : ""}" style="background:${c}" title="${c}"></button>`).join("");
  let h = "";
  for (const k in P) {
    const p = P[k];
    h += `<h3>${esc(p.nom)}</h3>`;
    if (p.couleurs) h += `<div class="v-coul">${pastilles(p.couleurs, f[k], k)}</div>`;
    else h += `<div class="v-choix">${Object.entries(p.choix).map(([v, nom]) => `<button data-k="${k}" data-v="${v}" class="${(p.plusieurs ? (f[k] || []).includes(v) : f[k] === v) ? "on" : ""}">${esc(nom)}</button>`).join("")}</div>`;
    if (!velo) for (const [ck, i, nom] of VEST_COULEURS[k] || []) h += `<div class="v-coul"><small>${esc(nom)}</small>${pastilles(palette, i == null ? f[ck] : f[ck][i], ck, i)}</div>`;
  }
  if (velo) { h += `<h3>Les couleurs</h3>`; for (const [ck, nom] of VEST_VELO_COUL) h += `<div class="v-coul"><small>${esc(nom)}</small>${pastilles(palette, f.couleurs[ck], "vc:" + ck)}</div>`; }
  h += `<p class="v-petit">Tout est ouvert pour l'instant ; plus tard, des habits et des pièces se gagneront en roulant. Les records ne changent pas.</p>`;
  const L = el.querySelector(".v-liste"), y = L.scrollTop; L.innerHTML = h; L.scrollTop = y;
}
function vestiaireChoisir(b) {
  const d = b.dataset;
  const velo = VEST.onglet === "velo", f = velo ? VEST.fv : VEST.fc, P = velo ? VeloPop.PIECES : Figurine.PIECES, k = d.k;
  const multiple = P[k] && P[k].plusieurs;
  if (!multiple && b.classList.contains("on")) return;
  if (k.startsWith("vc:")) f.couleurs[k.slice(3)] = d.c;
  else if (d.c != null) { if (d.i != null) f[k][+d.i] = d.c; else f[k] = d.c; }
  else if (P[k] && P[k].plusieurs) { const s = new Set(f[k] || []); s.has(d.v) ? s.delete(d.v) : s.add(d.v); f[k] = [...s]; }
  else f[k] = d.v;
  ecrireReglage(velo ? "pathetico_velo" : "pathetico_coureur", f);
  if (!multiple) for (const voisin of b.parentElement.querySelectorAll(".on")) voisin.classList.remove("on");
  b.classList.toggle("on", !multiple || f[k].includes(d.v));
  VEST.change = VEST.maj = true;
}
function vestiaireHasard() {
  if (!VEST.fc) return;
  if (VEST.onglet === "velo") {
    const r = L => L[Math.floor(Math.random() * L.length)], un = o => r(Object.keys(o)), P = VeloPop.PIECES, f = VEST.fv;
    for (const k in P) if (!P[k].plusieurs) f[k] = un(P[k].choix);
    f.extras = Object.keys(P.extras.choix).filter(() => Math.random() < .3);
    for (const [ck] of VEST_VELO_COUL) f.couleurs[ck] = r(VeloPop.COULEURS);
    ecrireReglage("pathetico_velo", f);
  } else { VEST.fc = Object.assign(VEST.fc, Figurine.auHasard(1 + Math.floor(Math.random() * 99999))); ecrireReglage("pathetico_coureur", VEST.fc); }
  VEST.change = VEST.maj = true; dessinerVestiaire();
}
/* l'aperçu : un podium dans la lumière du matin, le coureur qui pédale doucement */
function creerPodium(cv) {
  const r = VEST.r = new THREE.WebGLRenderer({canvas: cv, antialias: true});
  r.setPixelRatio(Math.min(devicePixelRatio || 1, LEGER ? 1 : 1.5)); r.setClearColor(0x8FC4E4, 1);
  const sc = VEST.scene = new THREE.Scene(); sc.fog = new THREE.Fog(0x8FC4E4, 8, 22);
  sc.add(new THREE.HemisphereLight(0xE4EEF8, 0x7A7258, .7));
  const sol = new THREE.DirectionalLight(0xFFF2DC, .85); sol.position.set(2.5, 5, 3); sc.add(sol);
  const podium = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.32, .12, 40), new THREE.MeshLambertMaterial({color: 0xBDB497})); podium.position.y = -.06; sc.add(podium);
  const pelouse = new THREE.Mesh(new THREE.CircleGeometry(12, 40).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({color: 0x6E9A56})); pelouse.position.y = -.121; sc.add(pelouse);
  const ombre = new THREE.Mesh(new THREE.CircleGeometry(1, 32).rotateX(-Math.PI / 2).scale(.45, 1, 1.05), new THREE.MeshBasicMaterial({color: 0x1B2440, transparent: true, opacity: .22, depthWrite: false})); ombre.position.y = .003; sc.add(ombre);
  VEST.cam = new THREE.PerspectiveCamera(30, 1, .1, 60);
}
function apercuVestiaire() {
  const el = VEST.el;
  if (!VEST.r) creerPodium(el.querySelector("canvas"));
  else el.querySelector("canvas").replaceWith(VEST.r.domElement);
  const r = VEST.r, cv = r.domElement;
  // tourner au doigt (et la rotation automatique reprend 4 s après)
  cv.onpointerdown = e => { clearTimeout(VEST.reprise); VEST.glisse = {x: e.clientX, a: VEST.angle}; VEST.auto = false; cv.setPointerCapture(e.pointerId); };
  cv.onpointermove = e => { if (VEST.glisse) VEST.angle = VEST.glisse.a + (e.clientX - VEST.glisse.x) * .012; };
  cv.onpointerup = cv.onpointercancel = () => { VEST.glisse = null; clearTimeout(VEST.reprise); VEST.reprise = setTimeout(() => { VEST.auto = true; }, 4000); };
  VEST.maj = true;
  if (VEST.e) VEST.e.groupe.visible = VEST.veloAffiche === JSON.stringify(VEST.fv) && VEST.tenueAffichee === JSON.stringify(VEST.fc);
  let avant = -Infinity, largeur = 0, hauteur = 0;
  const boucle = now => {
    if (VEST.el !== el) return;
    VEST.raf = requestAnimationFrame(boucle);
    if (VEST.maj && !VEST.charge) refaireApercu();
    if (!VEST.e || !VEST.e.groupe.visible || now - avant < 1000 / IMAGES_MAX - 1.2) return;
    const dt = Math.min(.1, (now - avant) / 1000); avant = now;
    const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return;
    if (w !== largeur || h !== hauteur) { largeur = w; hauteur = h; r.setSize(w, h, false); VEST.cam.aspect = w / h; VEST.cam.updateProjectionMatrix(); }
    if (VEST.auto) VEST.angle += dt * .32;
    const d = h > w ? 4.6 : 3.7; VEST.cam.position.set(Math.sin(VEST.angle) * d, 1.35, Math.cos(VEST.angle) * d); VEST.cam.lookAt(0, .82, 0);
    if (VEST.e) VEST.e.poser(dt, {cadence: 62, vitesse: 5.5, pente: 0, effort: .35, virage: 0});
    r.render(VEST.scene, VEST.cam);
  };
  VEST.raf = requestAnimationFrame(boucle);
}
// Un seul aperçu pendant le menu. Ses géométries de vélo viennent de VeloPop.fabriquer.
function jeterVeloVestiaire(velo) {
  velo.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } });
}
function jeterEquipageVestiaire(e) {
  if (!e) return;
  if (e.groupe.parent) e.groupe.parent.remove(e.groupe);
  jeterVeloVestiaire(e.velo);
  if (e.figurine) e.figurine.geometry.dispose();
  if (e.figurineLoin) e.figurineLoin.geometry.dispose();
  if (e.bidon) e.bidon.traverse(o => { if (o.isMesh) o.geometry.dispose(); });
  const squelettes = new Set();
  e.coureur.traverse(o => { if (o.isSkinnedMesh) squelettes.add(o.skeleton); });
  for (const squelette of squelettes) squelette.dispose();
  // Les géométries du GLB et le matériau de la figurine sont partagés avec la route.
}
function libererVestiaire() {
  if (VEST.el) fermerVestiaire();
  if (!VEST.r) return;
  jeterEquipageVestiaire(VEST.e);
  VEST.scene.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } });
  VEST.r.dispose(); VEST.r.forceContextLoss();
  Object.assign(VEST, {r: null, e: null, scene: null, cam: null, veloAffiche: null, tenueAffichee: null});
}
function erreurVestiaire(err) {
  console.warn("vestiaire :", err);
  if (!VEST.el) return;
  let a = VEST.el.querySelector(".v-attente");
  if (!a) { a = document.createElement("div"); a.className = "v-attente"; VEST.el.querySelector(".v-scene").appendChild(a); }
  a.textContent = "Aperçu indisponible. Essaie une autre pièce ou rouvre le vestiaire.";
}
async function refaireApercu() {
  const el = VEST.el, velo = JSON.stringify(VEST.fv);
  VEST.maj = false;
  let nouveau = null;
  try {
    if (!VEST.e || VEST.veloAffiche !== velo) {
      VEST.charge = el;
      const modele = VeloPop.fabriquer(VEST.fv);
      try { nouveau = await Coureur.equipage({coureur: "grimpeur", velo: modele, habits: false}); }
      catch (err) { jeterVeloVestiaire(modele.scene); throw err; }
      if (VEST.el !== el || velo !== JSON.stringify(VEST.fv)) return;
    }
    const tenue = JSON.stringify(VEST.fc);
    if (nouveau || tenue !== VEST.tenueAffichee) Figurine.habiller(nouveau || VEST.e, VEST.fc);
    if (nouveau) {
      jeterEquipageVestiaire(VEST.e);
      VEST.scene.add(nouveau.groupe); VEST.e = nouveau; nouveau = null;
    }
    VEST.e.groupe.visible = true;
    VEST.veloAffiche = velo; VEST.tenueAffichee = tenue; VEST.maj = false;
    const a = el.querySelector(".v-attente"); if (a) a.remove();
  } catch (err) { if (VEST.el === el) erreurVestiaire(err); }
  finally {
    jeterEquipageVestiaire(nouveau);
    if (VEST.charge === el) VEST.charge = null;
  }
}
/* la vignette du menu : ton maillot, à tes couleurs (dessiné en gros pixels, comme le reste du menu) */
function portraitMaillot(cv) {
  const f = lireReglage("pathetico_coureur", null) || {}, c = f.couleurs || ["#E8483C", "#F2F0E8", "#1C1C22"], x = cv.getContext("2d"), k = cv.width / 14;
  const M = ["..aaabbaaa..", ".aaaabbaaaa.", "aaaaabbaaaaa", "aa.aabbaa.aa", "...aabbaa...", "...aabbaa...", "...aabbaa...", "...aabbaa...", "...cccccc...", "...cccccc..."];
  x.clearRect(0, 0, cv.width, cv.height);
  M.forEach((l, j) => [...l].forEach((ch, i) => { if (ch === ".") return; x.fillStyle = ch === "a" ? c[0] : ch === "b" ? c[1] : c[2] || "#1C1C22"; x.fillRect(Math.round((i + 1) * k), Math.round((j + 2) * k), Math.ceil(k), Math.ceil(k)); }));
}
