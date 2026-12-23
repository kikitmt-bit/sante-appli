/* ============ la sortie : le départ, la pause, la fin, l'enregistrement ============
   Une vraie sortie n'est gardée que si un vrai vélo a fait avancer le jeu. Elle attend sur l'appareil (pkm_rameur, un nom ancien que le
   serveur connaît) et part à /api/seance ; un essai n'enregistre jamais rien. */
const ATTENTE = "pkm_rameur", ENCOURS = "riviere_encours";
const lireLS = lireReglage, ecrireLS = ecrireReglage;
const isoLocal = ms => { const d = new Date(ms), o = -d.getTimezoneOffset(), z = x => String(Math.floor(Math.abs(x))).padStart(2, "0");
  return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}T${z(d.getHours())}:${z(d.getMinutes())}:${z(d.getSeconds())}${o < 0 ? "-" : "+"}${z(o / 60)}:${z(o % 60)}`; };
const metres = m => Math.round(m).toLocaleString("fr-FR");
const aDuContenu = b => b.dist > 20;   // une sortie qui vaut d'être gardée
function denivele(b) {   // les montées du tour sur la distance faite, depuis le départ (avant la ligne)
  let haut = 0, y = at(LONG - ELAN).y;
  for (let d = 5; d <= b.dist; d += 5) { const n = at((LONG - ELAN + d) % LONG).y; if (n > y) haut += n - y; y = n; }
  return Math.round(haut);
}
function panneau(html) { const p = $("panneau"); p.innerHTML = `<div class="boite">${html}</div>`; p.hidden = false; return p; }
function fermerPanneau() { $("panneau").hidden = true; $("panneau").innerHTML = ""; }
function majBoutons() { $("bAuto").hidden = S.mode !== "essai"; $("bFin").hidden = !S.mode || S.pause; $("hPret").hidden = !(S.mode === "vraie" && !S.lance && !S.pause); }

/* le départ : tout est remis à zéro, avant la ligne */
function commencer(mode) {
  if (CHANTIER.clic == null) CHANTIER.clic = performance.now();
  if (!CHANTIER.pret || AMBIANCE.vue !== AMBIANCE.cle) { CHANTIER.depart = mode; majMenuDepart(); return; }   // le monde n'est pas fini, ou change d'heure : on part dès qu'il l'est
  fermerMenu();
  Object.assign(S, {mode, s: PARAMS.has("s") ? +PARAMS.get("s") : LONG - ELAN, v: 0, v1: 0, v2: 0, vL: 0, vn: 0, t: 0, dist: 0, pedales: null, suiviPedales: false, wat: [], tour: 0, tourT0: 0, tours: [],
    lance: false, pause: false, capteur: false, capteurVu: false, debutMur: 0, t0: performance.now(), pauseTot: 0, auto: mode === "essai" && PARAMS.get("auto") === "1"});
  BT.braquet = BOITE.depart; BT.v = 0; BT.nRep = 0; BT.figee = false; for (const k in STATS_ORDRES) STATS_ORDRES[k] = 0;   // chaque sortie repart avec le braquet de départ et un journal neuf
  Object.assign(JAMBES, {lignes: [], tLigne: -1, pf: 0, pw: 0, pc: 0, pcL: 0, cadL: 0, tPed: 0, accroche: 0, envoye: null, st: null, drapeau: false});
  M.y = null; CAM.y = null; sonDemarrer(); eveiller(); fermerPanneau(); majAuto(); majBoutons(); fantomeChoisi(); pelotonDepart(); filmDepart();
  if (mode === "essai") annoncer("ESSAI : TOUCHE L'ÉCRAN");
}
const bilanDe = () => ({machine: "velo", debutMur: S.debutMur, t: S.t, pedales: S.pedales, wat: (S.wat || []).map(w => Math.round(w / 60)), dist: S.dist, tours: S.tours.slice(), capteur: !!S.capteurVu, maj: Date.now(), place: placeCourse()});
setInterval(() => { if (S.mode === "vraie" && S.lance && !S.pause) ecrireLS(ENCOURS, bilanDe()); }, 10000);   // un onglet fermé, une coupure : le menu propose de la récupérer
function mettrePause() { S.pause = true; $("annonce").classList.remove("vu"); S.pauseDebut = performance.now(); majBoutons(); }
function reprendre() { S.suiviPedales = false; S.pauseTot += performance.now() - S.pauseDebut; S.pause = false; fermerPanneau(); majBoutons(); }
$("bFin").addEventListener("pointerdown", e => { e.stopPropagation();
  if (FILM.actif) return; const b = bilanDe(); mettrePause();
  if (S.mode === "essai" || !b.capteur) return filmJouer(finEssai);   // d'abord le film de la sortie (film.js), puis le résumé
  if (S.lance) ecrireLS(ENCOURS, b); filmJouer(() => ouvrirFin(bilanDe(), false)); });

/* la fin */
const cadenceBulle = b => b.t > 0 && b.pedales > 0 ? Math.round(b.pedales * 600 / b.t) / 10 : null;   // la moyenne en mouvement et en roue libre, pauses exclues
function resume(b) {
  const rpm = cadenceBulle(b), meilleur = b.tours.length ? Math.min(...b.tours) : 0;
  return `<div class="chiffres"><div><small>TEMPS</small>${fmt(b.t)}</div><div><small>TOURS</small>${b.tours.length}</div>
    <div><small>CADENCE</small>${rpm == null ? "—" : Math.round(rpm) + '<span> tr/min</span>'}</div><div><small>DISTANCE</small>${metres(b.dist)} m</div></div>
    ${b.tours.length ? `<div class="tours">${b.tours.map((t, i) => `<span class="${t === meilleur && b.tours.length > 1 ? "mieux" : ""}">Tour ${i + 1} · ${chrono(t)}</span>`).join("")}</div>` : `<p class="petit">Aucun tour complet.</p>`}${b.place ? `<p>Tu finis à la <b>${b.place.rang === 1 ? "1re" : b.place.rang + "e"} place</b> sur ${b.place.sur}${b.place.doubles ? " · " + b.place.doubles + (b.place.doubles > 1 ? " doublés" : " doublé") : ""}${b.place.doublePar ? " · " + b.place.doublePar + (b.place.doublePar > 1 ? " t'ont doublé" : " t'a doublé") : ""}</p>` : ""}`;
}
function finEssai() {
  const essai = S.mode === "essai";
  const p = panneau(`<h1>${essai ? "Fin de l'essai" : "Fin de la séance"}</h1>${resume(bilanDe())}<p class="petit">${essai ? "Un essai n'est jamais enregistré." : "Aucun vélo n'a donné ta vitesse : sans lui, je ne sais pas ce que tu as vraiment fait, cette séance ne comptera nulle part."}</p>
    <div class="choix"><button class="fort" id="fMenu">▶ ${essai ? "Retour au menu" : "Terminer (rien n'est gardé)"}</button><button id="fReprendre">Reprendre</button>${filmRevoirBouton()}${boutonRapportVelo()}</div>`);
  relierRapportVelo(p);
  if (p.querySelector("#fFilm")) p.querySelector("#fFilm").onclick = () => { fermerPanneau(); filmJouer(finEssai); };
  p.querySelector("#fMenu").onclick = () => { ecrireLS(ENCOURS, null); ouvrirMenu(); };
  p.querySelector("#fReprendre").onclick = reprendre;
}
function ouvrirFin(b, recuperee) {
  if (!aDuContenu(b)) { ecrireLS(ENCOURS, null); ouvrirMenu(); return; }
  let jeter = 0;
  const p = panneau(`<h1>${recuperee ? "Séance interrompue" : "Fin de la séance"}</h1>
    <div class="choix"><button id="fJeter">✕ Annuler la séance (elle ne comptera pas)</button></div>${resume(b)}
    <p class="petit">Distance mesurée par ton vélo.</p><p class="alerte" id="fErreur"></p>
    <div class="choix"><button class="fort" id="fGarder">▶ Enregistrer la séance</button>${recuperee ? "" : `<button id="fReprendre">Reprendre</button>${filmRevoirBouton()}`}${boutonRapportVelo()}</div>`);
  relierRapportVelo(p);
  if (!recuperee) { p.querySelector("#fReprendre").onclick = reprendre; const f = p.querySelector("#fFilm"); if (f) f.onclick = () => { fermerPanneau(); filmJouer(() => ouvrirFin(b, false)); }; }
  p.querySelector("#fJeter").onclick = e => { if (++jeter < 2) { e.target.textContent = "Sûr ? Touche encore : rien ne sera gardé"; return; } ecrireLS(ENCOURS, null); ouvrirMenu(); };
  p.querySelector("#fGarder").onclick = () => { const err = garder(b); if (err) p.querySelector("#fErreur").textContent = err; };
}

/* l'enregistrement : le même format que toutes les séances du dépôt privé (seances_rameur.py) */
function garder(b) {
  const duree = Math.round(b.t), debut = b.debutMur || Date.now() - b.t * 1000, r1 = t => Math.round(t * 10) / 10;
  const s = {id: isoLocal(debut).slice(0, 19).replace("T", "-").replace(/:/g, ""), version: 1, machine: "velo", source: "capteur",
    debut: isoLocal(debut), fin: isoLocal(debut + duree * 1000), ...(b.maj ? {arret: isoLocal(b.maj)} : {}), duree_s: duree, actif_s: duree, coups: b.pedales || 0, cadence: cadenceBulle(b),
    ...(b.wat && b.wat.length ? {par_min: {w: b.wat}} : {}), saisi: {distance: null, temps_s: null, watts: null, kcal: null}, capteur: {distance: Math.round(b.dist)},
    jeu: {mode: "riviere", niveau: COL.id, tour_m: COL.m, dist: Math.round(b.dist), deniv: denivele(b), tours: b.tours.length,
      meilleur_tour: b.tours.length ? r1(Math.min(...b.tours)) : null, temps_tours: b.tours.map(r1), segments: [], heure: "jour", meteo: "beau"}};
  const deja = (lireLS(ATTENTE, []) || []).filter(a => a.seance && a.seance.id !== s.id), recs = recordsAEnvoyer();
  if (!ecrireLS(ATTENTE, [...deja, {seance: s, ...(recs ? {records: recs} : {})}])) return "Impossible de garder la séance sur cet appareil (plus de place ?).";
  envoyerRapportAuto(); ecrireLS(ENCOURS, null);
  const p = panneau(`<h1>Séance gardée !</h1>${resume(b)}<p id="gEnvoi">${D.inscrit ? "Je l'envoie…" : D.horsLigne ? "Le serveur n'a pas répondu au démarrage : elle reste sur cet appareil et partira au prochain lancement." : D.api ? "Ton compte n'est pas encore inscrit à Poké Fit : elle reste sur cet appareil." : "Un essai hors ligne : elle reste sur cet appareil."}</p>
    <div class="choix"><button class="fort" id="gMenu">▶ Retour au menu</button></div>`);
  p.querySelector("#gMenu").onclick = ouvrirMenu;
  if (D.inscrit) envoyerSeances().then(ok => { if (ok) chargerSorties(); const e = p.querySelector("#gEnvoi"); if (e) e.textContent = ok ? "Envoyée ! Elle compte dans Poké Fit d'ici quelques minutes." : "Pas encore envoyée (réseau ?) : elle reste sur cet appareil et repartira au prochain lancement."; });
  return null;
}
async function envoyerSeances() {
  const l = lireLS(ATTENTE, []);
  if (!D.api || !D.inscrit || !Array.isArray(l) || !l.length) return null;
  try {
    const r = await fetch("/api/seance", {method: "POST", headers: {"content-type": "application/json"}, body: JSON.stringify(l), credentials: "same-origin"});
    if (!r.ok) return false;
    const ids = (await r.json()).ids || [], reste = (lireLS(ATTENTE, []) || []).filter(a => !(a && a.seance && ids.includes(a.seance.id)));
    ecrireLS(ATTENTE, reste.length ? reste : null);
    return true;
  } catch (e) { return false; }
}
if (D.api && D.inscrit) setTimeout(envoyerSeances, 3000);
