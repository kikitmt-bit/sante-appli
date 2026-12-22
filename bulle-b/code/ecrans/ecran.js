/* ============ l'écran : la finesse qui s'adapte, le plein écran, la veille ============ */
/* les images par seconde : comptées ici, montrées si on le demande (Options), et la finesse baisse d'un cran si l'écran ne suit pas */
const FPS = {n: 0, t: 0, v: 0, pire: 0}, QUALITE = {cran: 0, bas: 0, haut: 0, essai: null, gel: 0, bloque: 0};
function compterImages(vraiDt, ecoule) {
  FPS.n++; FPS.t += vraiDt; if (ecoule < .5) FPS.pire = Math.max(FPS.pire, ecoule * 1000); if (FPS.t < 1) return;
  const ips = FPS.v = Math.round(FPS.n / FPS.t), pire = Math.round(FPS.pire); FPS.n = 0; FPS.t = 0; FPS.pire = 0; regler(ips);
  const [w, h] = tailleImage(); if (w !== IMAGE.w || h !== IMAGE.h) tailleEcran();
  plusTard(() => { majIpsEcran(); const v = $("vFps"); v.className = "hud " + (ips >= IMAGES_MAX - 2 && pire <= 25 ? "ok" : ips >= IMAGES_MAX * .75 ? "moyen" : "mal");
    v.innerHTML = ips + " <small>i/s · pire " + pire + " ms</small>" + (PARAMS.has("perf") ? "<small><br>" + IMAGE.w + " × " + IMAGE.h + " · " + renderer.info.render.triangles + " triangles · " + renderer.info.render.calls + " objets</small>" : ""); });
}
function finesse(sens) { FINESSE.cran += sens; QUALITE.cran += sens; tailleEcran(); }
function regler(ips) {   // appelé une fois par seconde
  const q = QUALITE; if (PARAMS.has("h") || document.visibilityState !== "visible" || T < 4) { q.bas = q.haut = 0; return; }
  if (q.essai) {   // on vient de changer : trois secondes plus tard, est-ce mieux ? sinon on revient
    if (--q.essai.attente > 0) return; const e = q.essai; q.essai = null;
    if (e.sens > 0) { if (ips < (LEGER ? Math.min(e.avant * 1.12, IMAGES_MAX * .93) : e.avant * 1.12)) { finesse(-1); q.gel = 90; } }
    else if (ips < IMAGES_MAX * .87) { finesse(1); q.bloque = 180; }
    return;
  }
  if (q.gel > 0) q.gel--; if (q.bloque > 0) q.bloque--;
  q.bas = ips < IMAGES_MAX * (LEGER ? .88 : .75) && ips > 8 ? q.bas + 1 : 0; q.haut = ips >= IMAGES_MAX * .95 ? q.haut + 1 : 0;
  if (q.bas >= (LEGER ? 3 : 2) && !q.gel && !q.cran) { q.bas = 0; if (IMAGE.h > 380) { finesse(1); q.essai = {sens: 1, avant: ips, attente: 3}; } }
  else if (q.haut >= 20 && q.cran && !q.bloque) { finesse(-1); q.essai = {sens: -1, attente: 3}; q.haut = 0; }
}
const IPS_ECRAN = {voir: lireReglage("riviere_ips_ecran", 0) !== 0};
function majIpsEcran() { $("vFps").style.display = IPS_ECRAN.voir || PARAMS.has("perf") ? "" : "none"; }

/* la veille : cinq minutes sans pédaler ni toucher l'écran, et le jeu s'arrête de dessiner (?veille=0 : jamais) */
const REPOS = {t: performance.now(), on: false, pause: false, ms: (PARAMS.has("veille") ? +PARAMS.get("veille") : 5) * 60000};
function pedaleEnCe() { return CABLE.nTrames > 0 && performance.now() - CABLE.tTour < 3000 || BT.cadence > 0 || S.v > .3 || S.auto; }
function sortirVeille() { REPOS.t = performance.now(); if (!REPOS.on) return; REPOS.on = false; const e = $("veille"); if (e) e.style.display = "none"; if (REPOS.pause && S.pause) reprendre(); REPOS.pause = false; eveiller(); }
function veilleMaj(now) {
  if (!REPOS.ms || FILM.actif || pedaleEnCe()) { sortirVeille(); return false; }
  if (!REPOS.on && now - REPOS.t > REPOS.ms) {
    REPOS.on = true; if (S.mode && S.lance && !S.pause) { mettrePause(); REPOS.pause = true; } try { if (VEILLE.verrou) VEILLE.verrou.release(); } catch (e) {}
    let e = $("veille"); if (!e) { e = document.createElement("div"); e.id = "veille"; e.style.cssText = "position:fixed;inset:0;z-index:9000;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:.6em;background:rgba(14,20,40,.92);color:#F8F4E8;font:inherit;font-size:clamp(18px,3vw,30px);text-align:center";
      e.innerHTML = "<b>En veille</b><span style='font-size:.6em;opacity:.8'>Pédale ou touche l'écran pour reprendre</span>"; document.body.appendChild(e); }
    e.style.display = "flex";
  }
  return REPOS.on;
}
for (const ev of ["pointerdown", "keydown", "wheel"]) addEventListener(ev, sortirVeille, {passive: true, capture: true});
const VEILLE = {verrou: null};   // et l'appareil, lui, ne s'éteint pas pendant qu'on roule
async function eveiller() {
  if (VEILLE.verrou && !VEILLE.verrou.released) return;
  try { if (navigator.wakeLock) VEILLE.verrou = await navigator.wakeLock.request("screen"); } catch (e) {}
}
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && S.mode) eveiller(); });

/* le plein écran : au premier toucher, sauf si on l'a quitté exprès pendant cette visite */
const PLEIN = {non: false, voulu: false, possible: !!(document.fullscreenEnabled || document.webkitFullscreenEnabled)};
try { PLEIN.non = sessionStorage.getItem("riviere_plein_non") === "1"; } catch (e) {}
const enPlein = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
function pleinEcran(oui) {
  const el = document.documentElement;
  try {
    if (oui && !enPlein()) { const f = el.requestFullscreen || el.webkitRequestFullscreen; if (f) { PLEIN.voulu = true; const r = f.call(el, {navigationUI: "hide"}); if (r && r.catch) r.catch(() => {}); } }
    else if (!oui && enPlein()) { const f = document.exitFullscreen || document.webkitExitFullscreen; if (f) f.call(document); }
  } catch (e) {}
}
function pasEnPlein(oui) { PLEIN.non = oui; try { sessionStorage.setItem("riviere_plein_non", oui ? "1" : "0"); } catch (e) {} }
for (const ev of ["pointerup", "click"]) addEventListener(ev, e => { if (!PLEIN.non && !enPlein() && !(e.target.closest && e.target.closest(".b-plein, #mBT, #mbRelier, #vtRelier, #vtTous"))) pleinEcran(true); }, true);   // relier un appareil Bluetooth a besoin de ce toucher pour lui seul
for (const ev of ["fullscreenchange", "webkitfullscreenchange"]) document.addEventListener(ev, () => { if (!enPlein() && PLEIN.voulu) pasEnPlein(true); document.querySelectorAll(".b-plein").forEach(b => b.textContent = enPlein() ? "🗗" : "⛶"); });
const menuPersoVelo = PARAMS.get("menu_perso") === "1";   // ouvert par le lanceur de l'écran du vélo : déjà en plein écran
const boutonPlein = cls => !menuPersoVelo && PLEIN.possible ? `<button class="${cls} b-plein" title="Plein écran">${enPlein() ? "🗗" : "⛶"}</button>` : "";
document.addEventListener("click", e => { const b = e.target.closest && e.target.closest(".b-plein"); if (!b) return; e.stopPropagation(); const oui = !enPlein(); pasEnPlein(!oui); pleinEcran(oui); }, true);

/* 📺 la vidéo en petite fenêtre : seulement sur l'écran du vélo, par son lanceur (velo-ecran) */
if (menuPersoVelo) {
  const b = $("bVideo"), lien = app => `intent://video?app=${app}#Intent;scheme=pathetico-velo;package=com.boqun.aircast;end`;
  b.hidden = false; b.addEventListener("pointerdown", e => e.stopPropagation());
  b.addEventListener("click", e => {
    e.stopPropagation(); let p = $("pVideo");
    if (!p) {
      p = document.createElement("div"); p.id = "pVideo";
      p.innerHTML = `<div class="pv"><b>Une vidéo en petite fenêtre</b><p>Choisis ta vidéo et lance-la, puis touche « Retour au jeu » en haut de l'écran.</p><a href="${lien("smarttube")}">YouTube</a><a href="${lien("stremio")}">Stremio</a><br><button>Annuler</button></div>`;
      p.addEventListener("pointerdown", e => e.stopPropagation());
      p.addEventListener("click", e => { e.stopPropagation(); if (e.target === p || e.target.closest("a, button")) p.hidden = true; });
      document.body.appendChild(p);
    }
    p.hidden = false;
  });
}
