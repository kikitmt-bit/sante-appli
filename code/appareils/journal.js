/* ============ le rapport du vélo : une ligne par seconde de sortie, envoyée toute seule à la fin ============ */
/* le journal du calibrage : une ligne par seconde de séance */
function journalJambes(pente, p) {
  const J = JAMBES, t = Math.floor(S.t); if (!S.lance || t === J.tLigne) return; J.tLigne = t;
  const r = x => Math.round(x), d = x => Math.round(x * 10) / 10;
  const c = veloParCable() ? COMMANDE_CABLE : null;
  J.lignes.push([t, d(BT.cadence || 0), BT.braquet, d(BT.v * 3.6), d(pente * 100), d(J.pr * 100), r(J.pc), r(BT.puissance || 0), r(J.pf), BT.resistance === null ? "" : BT.resistance,
    BT.pente === null ? "" : d(BT.pente / 100), d(p), Math.round(J.gain * 100) / 100, J.engage ? 1 : 0, Math.round(J.accroche * 100) / 100, d((BT.vitesse || 0) * 3.6),
    BT.figee ? 1 : 0, BT.nRep || 0, BT.distance === null ? "" : BT.distance, (BT.brutVelo || "").replace(/ /g, ""), d((J.pa || 0) * 100), r(J.pref), J.elan ? 1 : 0,
    // (1/12, étape 2) le câble à côté du Bluetooth : ses tours de pédale, sa cadence, arrêté ou non, l'âge de sa dernière trame (vide hors de l'écran du vélo)
    CABLE.tours === null ? "" : CABLE.tours, CABLE.tours === null ? "" : CABLE.cad, CABLE.tours === null ? "" : (CABLE.arret ? 1 : 0), CABLE.vu ? d((performance.now() - CABLE.vu) / 1000) : "", r(J.vise), c?.demande, c?.accepte, c?.confirme, c?.tConfirme != null ? r(performance.now() - c.tConfirme) : "",
    // (21/12) pour rejouer la sortie au banc (sorties.py, dans le dépôt principal) : l'endroit, le rapport en mètres par tour, la cadence attendue, la correction en Nm, le ventilateur, un ⚑
    Math.round(S.s), J.dev, r(J.cad), d(J.cor), VENT.dit, J.drapeau ? 1 : 0].join(";"));
  J.drapeau = false;
  { const st = J.st || (J.st = {vit: {}, eSom: 0, eN: 0, nMin: Infinity, nMax: -Infinity, rl: 0}), pc = r(J.pc), pw = r(BT.puissance || 0);   // (9/12) les totaux du rapport, tenus au fil de l'eau
    st.vit[BT.braquet] = (st.vit[BT.braquet] || 0) + 1; if (J.engage) { st.eSom += Math.abs(pw - pc) / Math.max(pc, 60); st.eN++; }
    if (BT.resistance > 0) { st.nMin = Math.min(st.nMin, BT.resistance); st.nMax = Math.max(st.nMax, BT.resistance); } if ((BT.cadence || 0) > 15 && J.accroche < .5) st.rl++; }
  if (J.lignes.length > 4000) J.lignes.shift();
  if (t % 30 === 0) ecrireReglage("riviere_velo_gain", Math.round(J.gain * 100) / 100);
  /* une copie de secours, chaque minute ; (9/12, Kiki : des à-coups au premier tour) dans un moment creux entre deux images, et sans plus relire
     tout le journal (60 ms d'un bloc sur le PC la première fois, et de plus en plus long au fil de la séance) */
  if (t % 60 === 0 && J.lignes.length >= 20) { const copier = () => { try { localStorage.setItem("riviere_rapport_velo", rapportVelo()); localStorage.setItem("riviere_rapport_du", "1"); } catch (e) {} };
    if (window.requestIdleCallback) requestIdleCallback(copier, {timeout: 20000}); else setTimeout(copier, 0); }
}
function pageEtMemoire() {   // (7/12) la page (téléchargée puis lue) et la mémoire de l'appareil, pour juger du poids de la page et des applis coupées
  const n = performance.getEntriesByType ? performance.getEntriesByType("navigation")[0] : null, m = performance.memory, Mo = x => Math.round(x / 1048576);
  return "Page : " + (n ? Math.round(n.responseEnd) + " ms pour la recevoir (" + Math.round((n.transferSize || 0) / 1024) + " Ko transférés), " + Math.round(n.domContentLoadedEventEnd) + " ms pour la lire" : "?")
    + " · menu à " + (CHANTIER.menuMs != null ? CHANTIER.menuMs + " ms" : "?") + " · mémoire JS " + (m ? Mo(m.usedJSHeapSize) + " / " + Mo(m.jsHeapSizeLimit) + " Mo" : "?") + (navigator.deviceMemory ? " · appareil ~" + navigator.deviceMemory + " Go" : "");
}
/* (9/12) la date du rapport écrite à la main : toLocaleString chargeait les règles de la langue la première fois (~45 ms d'un bloc sur le PC,
   en pleine course, à la première minute) */
function dateRapport() { const d = new Date(), z = n => String(n).padStart(2, "0"); return z(d.getDate()) + "/" + z(d.getMonth() + 1) + "/" + d.getFullYear() + " " + z(d.getHours()) + ":" + z(d.getMinutes()) + ":" + z(d.getSeconds()); }
function rapportVelo() {
  const J = JAMBES; if (J.lignes.length < 20) return null;
  const st = J.st || {vit: {}, eSom: 0, eN: 0, nMin: Infinity, nMax: -Infinity, rl: 0};   // (9/12) les totaux tenus par journalJambes : plus de relecture de tout le journal
  const parVit = st.vit, ecart = st.eN ? Math.round(st.eSom / st.eN * 100) : 0, niv = st.nMax >= st.nMin ? [st.nMin, st.nMax] : [];
  return ["RAPPORT DU VÉLO (calibrage des vitesses) · " + dateRapport(), "appareil : " + (BT.nom || "?") + " · circuit : " + COL.id + " · " + fmt(S.t) + " · ambiance " + AMBIANCE.cle,
    "masse " + MASSE + " kg · air " + AIR.toFixed(3) + " · dureté des pentes " + Math.round(BT.difficulte * 100) + " % · boîte " + BOITE.n + " vitesses de " + BOITE.min + " à " + BOITE.max + " m · résistance " + RESISTANCE + " · gain appris " + J.gain.toFixed(2) + " · anticipation " + delaiResistance() + " s",
    "Départ : " + (Number.isFinite(CHANTIER.jouableMs) ? CHANTIER.jouableMs + " ms entre Jouer et la première image jouable" : "non mesuré") + " · construction : " + CHANTIER.ms + " ms · étapes : " + CHANTIER.etapes.map(([nom, ms]) => nom + " " + ms + " ms").join(", "),
    pageEtMemoire(),
    ...(CHANTIER.imagesDepart?.n ? ["Fluidité sur " + (CHANTIER.imagesDepart.ms / 1000).toFixed(1) + " s actives : " + CHANTIER.imagesDepart.n + " intervalles, " + CHANTIER.imagesDepart.lentes + " au-dessus de 50 ms, pire " + Math.round(CHANTIER.imagesDepart.max) + " ms."] : []),
    ...(rapportFluide()),
    "temps par vitesse (s) : " + Object.keys(parVit).sort((a, b) => a - b).map(k => k + "=" + parVit[k]).join(" "),
    "ordres Bluetooth : " + STATS_ORDRES.envoyes + " envoyés, " + STATS_ORDRES.ok + " d'accord, " + STATS_ORDRES.refus + " refusés, " + STATS_ORDRES.sansReponse + " sans réponse, " + STATS_ORDRES.echecs + " ratés, " + STATS_ORDRES.relances + " relances (niveau coincé)",
    (veloParCable() ? "écart watts estimés / visés (en pédalant) : " : "écart watts mesurés / visés (en pédalant) : ") + ecart + " % · roue libre en pédalant " + st.rl + " s · niveau " + (niv.length ? Math.min(...niv) + " à " + Math.max(...niv) : "?"),
    "Charge cible avant lissage, watts_vises après lissage. En filaire, watts estimés et niveau issu du service. D2 = dernier niveau signalé par le vélo, avec son âge en ms (vide si absent).",
    "câble du vélo : " + etatCable() + " · arrêts (après le dernier tour) : " + (CABLE.arrets.length || CABLE.enCours ? CABLE.arrets.concat(CABLE.enCours || []).map(x => "câble " + x.cable.toFixed(1) + " / BT " + (x.bt === null ? "—" : x.bt.toFixed(1)) + " / 0 " + (x.zero === null ? "—" : x.zero.toFixed(1)) + " (" + x.cadAvant + " tr/min)").join(" · ") : "aucun"),
    "", "JOURNAL VÉLO (les 300 dernières lignes)", ...BT.journal, "", "t;cadence;vitesse;kmh;pente;pente_ressentie;watts_vises;watts;watts_lisses;niveau;pente_envoyee;pente_calculee;gain;engage;accroche;kmh_velo;arret_repere;repetitions;distance_velo;trame;pente_anticipee;effort_habituel;elan;cable_tours;cable_cadence;cable_arret;cable_age;charge_cible_W;cran_demande;cran_accepte_service;dernier_cran_D2;age_D2_ms;metre;metres_par_tour;cadence_attendue;correction_Nm;ventilateur;signale", ...J.lignes].join("\n");
}
/* à la fin de la séance : le rapport part au dépôt privé (`/api/fichier`, Kiki seul), sinon il se copie.
   (30/11, 4e essai : Kiki a oublié de toucher le bouton, le rapport était perdu) il part désormais TOUT SEUL quand la séance est enregistrée ou
   l'essai fini (`envoyerRapportAuto`), et une copie est gardée sur l'appareil chaque minute (« Envoyer le dernier rapport » dans Tester le vélo). */
async function envoyerTexteClaude(txt, nom) {
  if (D.api) try {
    const r = await fetch("/api/fichier?nom=" + encodeURIComponent(nom), {method: "POST", headers: {"content-type": "text/plain"}, body: btoa(unescape(encodeURIComponent(txt))), credentials: "same-origin"});
    const o = await r.json().catch(() => ({})); if (o.ok) return "envoye";
  } catch (e) {}
  try { await navigator.clipboard.writeText(txt); return "copie"; } catch (e) { return "rate"; }
}
function envoyerRapportAuto() {
  if (JAMBES.lignes.length < 20 || JAMBES.envoye === JAMBES.lignes.length) return JAMBES.envoi; const txt = rapportVelo(); if (!txt) return;
  JAMBES.envoye = JAMBES.lignes.length; try { localStorage.setItem("riviere_rapport_velo", txt); } catch (e) {}
  return JAMBES.envoi = D.api ? envoyerTexteClaude(txt, "rapport-velo.txt").then(r => { noteBT("rapport du vélo : " + r); if (r === "envoye") localStorage.removeItem("riviere_rapport_du"); return r; }) : undefined;
}
/* (21/12) une sortie quittée sans « Fin » (écran éteint, page fermée) : sa copie de la dernière minute part au lancement suivant */
if (typeof D !== "undefined" && D.api) setTimeout(() => { try {
  const txt = localStorage.getItem("riviere_rapport_velo"); if (S.mode || !txt || !localStorage.getItem("riviere_rapport_du")) return;
  envoyerTexteClaude(txt, "rapport-velo.txt").then(r => { if (r === "envoye") localStorage.removeItem("riviere_rapport_du"); });
} catch (e) {} }, 6000);
function boutonRapportVelo() { return JAMBES.lignes.length >= 20 ? `<button id="fRapportVelo">📤 Envoyer le rapport du vélo</button>` : ""; }
function relierRapportVelo(p) {
  const b = p.querySelector("#fRapportVelo"); if (!b) return;
  const auto = envoyerRapportAuto(); if (auto) auto.then(r => { if (r === "envoye" && !b.disabled) b.textContent = "✓ Rapport du vélo parti tout seul (renvoyer)"; });   // dit seulement s'il est vraiment parti
  b.onclick = async () => {
    const txt = rapportVelo(); if (!txt) return; b.disabled = true; b.textContent = "Envoi…";
    const r = await envoyerTexteClaude(txt, "rapport-velo.txt");
    b.textContent = r === "envoye" ? "✓ Rapport envoyé à Claude" : r === "copie" ? "Rapport copié : colle-le à Claude" : "Envoi raté (gardé sur la tablette)"; b.disabled = r === "rate" ? false : true;
  };
}
