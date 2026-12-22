/* ============ le film de fin : 20 à 30 s de ta sortie rejouées dans le décor ============
   Pendant la sortie, le jeu garde en mémoire ton trajet (toutes les 0,2 s : le temps, le mètre du tour, la distance) et tes tours. À « Fin »,
   3 à 5 moments sont choisis (record, meilleur tour, plus gros effort, paysages) et rejoués d'environ 5 s chacun, la caméra changeant de
   place à chaque fois ; puis tes chiffres. Rien n'est enregistré ni envoyé. « Passer » à tout moment.
   Pour le regarder sans rouler : __filmEssai(minutes). */
const FILM = {t: [], s: [], d: [], ev: [], prochain: 0, actif: false, plans: [], k: 0, tau: 0, phase: null, ensuite: null, avant: null, el: null};
const FILM_PAS = .2, FILM_MIN = 50;   // au moins 10 s de trajet

function filmDepart() { Object.assign(FILM, {t: [], s: [], d: [], ev: [], prochain: 0}); }   // une nouvelle sortie
function filmNoter() {   // à chaque image d'une sortie lancée, hors pause
  if (FILM.actif || S.fige || S.t < FILM.prochain) return;
  FILM.prochain = S.t + FILM_PAS; FILM.t.push(S.t); FILM.s.push(S.s); FILM.d.push(S.dist);
}
function filmEvenement(e) { if (FILM.actif || !S.mode) return; e.t = S.t; FILM.ev.push(e); }   // un tour fini (jeu.js)

/* ---- lire le trajet : où étais-tu au temps tau de la sortie ---- */
function filmIndice(tau) { const T_ = FILM.t; let a = 0, b = T_.length - 1; if (tau <= T_[0]) return 0; if (tau >= T_[b]) return b; while (b - a > 1) { const m = (a + b) >> 1; if (T_[m] <= tau) a = m; else b = m; } return a; }
function filmPoint(tau) {   // le mètre du tour et la vitesse (m/s)
  const F = FILM, n = F.t.length, i = filmIndice(tau), j = Math.min(n - 1, i + 1), dt = F.t[j] - F.t[i] || 1, u = clamp((tau - F.t[i]) / dt, 0, 1);
  const s0 = F.s[i]; let s1 = F.s[j]; if (s1 < s0 - LONG / 2) s1 += LONG;
  return {s: (lerp(s0, s1, u) % LONG + LONG) % LONG, v: Math.max(0, (F.d[j] - F.d[i]) / dt)};
}

/* ---- choisir les moments ---- */
function filmChoisir() {
  const F = FILM, n = F.t.length, t0 = F.t[0], t1 = F.t[n - 1], C = [];
  const ajoute = c => { c.ta = Math.max(t0, c.tc - c.av); c.tb = Math.min(t1, c.tc + c.ap); if (c.tb - c.ta >= 2.5) C.push(c); };
  const meilleur = F.ev.length ? Math.min(...F.ev.map(e => e.tl)) : 0;
  for (const e of F.ev) { const best = e.tl === meilleur;
    ajoute({tc: e.t, av: 3.2, ap: 1.8, plan: "face", cle: "tour" + e.n, score: e.record ? 100 : best ? 55 : 15, titre: "TOUR " + e.n + " · " + chrono(e.tl), sous: e.record ? "RECORD !" : best && F.ev.length > 1 ? "Ton meilleur tour de la séance" : ""}); }
  let avant = lieuEn(F.s[0]);   // les nouveaux paysages
  for (let i = 1; i < n; i++) { const ti = lieuEn(F.s[i]); if (ti && ti !== avant) ajoute({tc: F.t[i] + 4, av: 2.5, ap: 2.5, plan: "cote", cle: "p" + ti, score: 10, titre: ti.toUpperCase(), sous: ""}); avant = ti; }
  const fen = Math.round(4 / FILM_PAS), moy = (F.d[n - 1] - F.d[0]) / Math.max(1, t1 - t0); let mx = 0, im = -1;   // ton plus gros effort : les 4 secondes les plus rapides, si elles dépassent nettement ta moyenne
  for (let i = fen; i < n; i++) { const v = (F.d[i] - F.d[i - fen]) / Math.max(.1, F.t[i] - F.t[i - fen]); if (v > mx) { mx = v; im = i; } }
  if (im > 0 && moy > .3 && mx > moy * 1.12) ajoute({tc: F.t[im] - 1, av: 3, ap: 2, plan: "cote", cle: "sprint", score: 40, titre: "TON PLUS GROS EFFORT", sous: (mx * 3.6).toFixed(1) + " km/h"});
  C.sort((a, b) => b.score - a.score);   // les meilleurs, assez loin les uns des autres, jamais deux fois le même endroit
  const pris = [], cles = new Set();
  for (const c of C) { if (pris.length >= 5) break; if (cles.has(c.cle) || pris.some(p => c.ta < p.tb + .5 && c.tb > p.ta - .5)) continue; pris.push(c); cles.add(c.cle); }
  pris.sort((a, b) => a.tc - b.tc);
  const PLANS = ["cote", "haut", "face", "jeu"];
  for (let k = 1; k < pris.length; k++) if (pris[k].plan === pris[k - 1].plan) pris[k].plan = PLANS[(PLANS.indexOf(pris[k].plan) + 1) % PLANS.length];
  return pris;
}

/* ---- l'écran du film : bandes de cinéma, le titre du moment, « Passer », le noir entre deux plans, tes chiffres à la fin ---- */
function filmEcran() {
  if (FILM.el) return FILM.el;
  const st = document.createElement("style");
  st.textContent = "#film{position:fixed;inset:0;pointer-events:none;z-index:40;font-family:inherit}#film .bande{position:absolute;left:0;right:0;height:9vh;background:#000;transition:transform .5s}#film .b1{top:0;transform:translateY(-100%)}#film .b2{bottom:0;transform:translateY(100%)}#film.on .b1,#film.on .b2{transform:none}#film .noir{position:absolute;inset:0;background:#000;opacity:0}#film .tete{position:absolute;left:max(2.2vw,env(safe-area-inset-left,0px));top:2.2vh;font-size:min(4vh,3vw);color:#F8C838;letter-spacing:.08em}#film .titre{position:absolute;left:50%;bottom:13vh;transform:translateX(-50%);text-align:center;white-space:nowrap;font-size:min(9vh,7vw);opacity:0;transition:opacity .4s}#film .titre small{font-size:.45em;color:#F8C838;-webkit-text-stroke:.1em #1B2440}#film .titre.vu{opacity:1}#film .fin{position:absolute;left:50%;top:36%;transform:translate(-50%,-50%);text-align:center;white-space:nowrap;font-size:min(8vh,6vw);opacity:0;transition:opacity .5s}#film .fin.vu{opacity:1}#film .fin small{font-size:.45em;color:#F8C838;margin-bottom:.3em}#film .fin p{margin:.25em 0 0;font-size:.55em}#film button{position:absolute;right:max(2.2vw,env(safe-area-inset-right,0px));bottom:calc(9vh + 1.5vh);pointer-events:auto;font:inherit;font-size:min(4.4vh,3.6vw);padding:.15em .9em;color:#383828;background:#F8F8E8;border:2px solid #484838;border-radius:12px 5px;box-shadow:3px 3px 0 #1B2440}body.film .hud,body.film #planche,body.film #panneau{display:none!important}body.film #film .hud{display:block!important}";
  document.head.appendChild(st);
  const el = document.createElement("div"); el.id = "film"; el.hidden = true;
  el.innerHTML = "<div class=\"noir\"></div><div class=\"bande b1\"></div><div class=\"bande b2\"></div><div class=\"hud tete\">LE RÉSUMÉ DE TA SÉANCE</div><div class=\"hud titre\"><span></span><small></small></div><div class=\"hud fin\"></div><button type=\"button\">Passer ▶</button>";
  document.body.appendChild(el);
  el.querySelector("button").addEventListener("pointerdown", e => { e.stopPropagation(); filmFinir(); });
  return FILM.el = el;
}

/* ---- jouer, et tout remettre comme avant ---- */
function filmJouer(ensuite) {
  let plans = [];
  try { plans = !S.fige && FILM.t.length >= FILM_MIN ? filmChoisir() : []; } catch (e) { console.error(e); }
  if (!plans.length) { ensuite(); return; }
  const F = FILM;
  F.avant = {s: S.s, v: S.v2, v1: S.v1, v2: S.v2, vL: S.vL, vd: S.vd, M: Object.assign({}, M), fov: camera.fov};
  Object.assign(F, {plans, ensuite, actif: true, phase: "plan"}); cacherFantome();
  const el = filmEcran(); el.hidden = false; el.querySelector(".fin").classList.remove("vu"); document.body.classList.add("film");
  requestAnimationFrame(() => el.classList.add("on")); filmPlan(0);
}
function filmPlan(k) {   // aller au début du plan k
  const F = FILM, p = F.plans[k]; F.k = k; F.tau = p.ta; S.s = filmPoint(p.ta).s; M.y = null; M.d = trajectoire(S.s); CAM.y = CAM.u = null;
  const ti = F.el.querySelector(".titre"), sous = ti.querySelector("small"); ti.classList.remove("vu"); ti.querySelector("span").textContent = p.titre; sous.textContent = p.sous; sous.hidden = !p.sous;
}
function filmAvance(dt) {   // à chaque image du film, à la place de la sortie
  const F = FILM, p = F.plans[F.k];
  if (F.phase === "fin") { F.finT += dt; F.tau = Math.min(F.tau + dt, F.t[F.t.length - 1]); if (F.finT > 4.2) { filmFinir(); return; } }
  else {
    F.tau += dt; if (F.tau - p.ta > .4) F.el.querySelector(".titre").classList.add("vu");
    if (F.tau >= p.tb) {
      if (F.k + 1 < F.plans.length) { filmPlan(F.k + 1); return; }
      F.phase = "fin"; F.finT = 0; F.el.querySelector(".titre").classList.remove("vu");
      const b = bilanDe(), fin = F.el.querySelector(".fin");
      fin.innerHTML = `<small>TA SÉANCE</small>${fmt(b.t)} · ${metres(b.dist)} m<p>${b.tours.length ? b.tours.length + (b.tours.length > 1 ? " tours" : " tour") + " · meilleur " + chrono(Math.min(...b.tours)) : "Aucun tour complet"}</p>`;
      fin.classList.add("vu");
    }
  }
  const q = filmPoint(F.tau); S.s = q.s; S.v = S.v1 = S.v2 = S.vd = q.v;
  // le noir entre deux plans, et un voile pendant les chiffres de la fin
  const noir = F.phase === "fin" ? .45 * lisse(0, .6, F.finT) + lisse(3.6, 4.2, F.finT) * .55 : clamp(Math.max(1 - (F.tau - p.ta) / .35, F.k + 1 < F.plans.length ? 1 - (p.tb - F.tau) / .35 : 0), 0, 1);
  F.el.querySelector(".noir").style.opacity = noir.toFixed(3);
}
function filmCadrer() {   // après cadrer() : le plan du moment remplace la caméra de jeu
  const F = FILM, fini = F.phase === "fin", p = F.plans[F.k], plan = fini ? "haut" : p.plan; if (plan === "jeu") return;
  const cible = pose(S.s, M.d), u = fini ? F.finT / 4.2 : clamp((F.tau - p.ta) / Math.max(.1, p.tb - p.ta), 0, 1); cible.y = (M.y === null ? cible.y : M.y) + .55;
  const sur = (c, h) => { c.y = Math.max(c.y + h, hauteur(c.x, c.z) + 1.1); return c; };
  let c;
  if (plan === "face") c = sur(pose(S.s + 7 + 2 * (1 - u), M.d * .4), 1.25);
  else if (plan === "cote") c = sur(pose(S.s + lerp(5, -3, u), ((M.d || 0) > 0 ? -1 : 1) * Math.max(2.4, at(S.s).w * .78)), 1.5);
  else { c = pose(S.s - lerp(7, 4, u), 0); c.y += lerp(8, fini ? 18 : 12, u); }
  camera.position.set(c.x, c.y, c.z); camera.lookAt(cible.x, cible.y, cible.z);
  let fov = plan === "haut" ? 55 : 50; if (camera.aspect < 1) fov = Math.min(92, 2 * Math.atan(Math.tan(fov * Math.PI / 360) / camera.aspect) * 180 / Math.PI);
  if (Math.abs(fov - camera.fov) > .05) { camera.fov = fov; camera.updateProjectionMatrix(); }
}
function filmFinir() {   // fini, ou passé : tout comme avant, puis la suite (le résumé)
  const F = FILM; if (!F.actif) return; F.actif = false; F.phase = null;
  const {M: m, fov, ...s} = F.avant; Object.assign(S, s); Object.assign(M, m); CAM.y = CAM.u = null; camera.fov = fov; camera.updateProjectionMatrix();
  const el = F.el; el.classList.remove("on"); el.querySelector(".fin").classList.remove("vu"); el.querySelector(".titre").classList.remove("vu"); el.querySelector(".noir").style.opacity = 0;
  document.body.classList.remove("film"); el.hidden = true;
  const suite = F.ensuite; F.ensuite = null; if (suite) suite();
}
const filmRevoirBouton = () => FILM.t.length >= FILM_MIN && !S.fige ? `<button class="sec" id="fFilm">🎬 Revoir le film</button>` : "";

window.__filmEssai = (minutes = 4) => {   // une fausse sortie, sans rouler
  if (!S.mode) commencer("essai"); mettrePause(); filmDepart();
  let s = LONG - ELAN, d = 0, tour = 0, tt = 0; const tours = [];
  for (let t = 0; t <= minutes * 60; t += FILM_PAS) {
    const pas = 7 * (1 + .15 * Math.sin(t / 23)) * FILM_PAS; s += pas; d += pas;
    if (s >= LONG) { s -= LONG; if (tour > 0) { tours.push(t - tt); FILM.ev.push({n: tour, tl: t - tt, record: tours.length === 2, t}); } tour++; tt = t; }
    FILM.t.push(t); FILM.s.push(s); FILM.d.push(d);
  }
  Object.assign(S, {t: minutes * 60, dist: d, tours, s}); filmJouer(() => {});
  return FILM.plans.map(p => [p.plan, p.titre, Math.round(p.ta), Math.round(p.tb)]);
};
