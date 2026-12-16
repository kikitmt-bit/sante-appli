/* ============ « Tester le vélo » (28/11, le vélo DKN de Kiki, récupéré le 29/11) ============ */
// Un écran par-dessus le jeu pour les premiers essais sur place : relier le vélo, voir en direct ce qu'il envoie (vitesse, cadence, watts,
// niveau de résistance, trames brutes), ce qu'il dit savoir faire, et lui donner des ordres à la main (pente, résistance, puissance) en lisant
// sa réponse. « Copier le rapport » met tout dans le presse-papiers : à coller à Claude pour régler la suite.
// Ouvert par Réglages → « Tester le vélo », ou par l'adresse : ?test_velo=1 (avec &faux_trainer=200 pour essayer sans vélo).
const VT = {el: null, minuteur: null};
const escVT = x => String(x).replace(/&/g, "&amp;").replace(/</g, "&lt;");
const bitsVT = (n, noms) => n === null || n === undefined ? "inconnu (il ne le dit pas)" : noms.map((nom, k) => n & 1 << k ? nom : null).filter(Boolean).join(", ") || "rien";
const CHAMPS_FTMS = ["vitesse moyenne", "cadence", "distance", "inclinaison", "dénivelé", "allure", "pas", "niveau de résistance", "foulées", "énergie", "cœur", "MET", "temps écoulé", "temps restant", "puissance", "force", "mémoire"];
const CIBLES_FTMS = ["vitesse", "inclinaison", "résistance", "puissance", "cœur", "énergie", "pas", "foulées", "distance", "temps", "zones (2)", "zones (3)", "zones (5)", "pente simulée", "roue", "étalonnage", "cadence"];
const PILOTES = {pente: "le jeu lui envoie la PENTE (il durcit tout seul dans les côtes)", resistance: "le jeu lui envoie un NIVEAU DE RÉSISTANCE selon la pente", null: "le jeu LIT seulement (les + et − du guidon gardent la main)"};

function navigateurVT() { const m = navigator.userAgent.match(/Chrome\/([\d.]+)/), a = navigator.userAgent.match(/Android ([\d.]+)/); return (m ? "Chrome " + m[1] : "navigateur inconnu") + (a ? " · Android " + a[1] : "") + (BT_OK ? "" : " · sans Bluetooth"); }
function rapportVT() {
  const F = BT.ftms || {}, l = [];
  l.push("RAPPORT DU TEST DU VÉLO · " + new Date().toLocaleString("fr-FR"));
  l.push("Navigateur : " + navigateurVT() + " · dans l'appli : " + (window.parent !== window ? "oui" : "non") + " · Bluetooth interdit ici : " + (btBloque() ? "oui" : "non"));
  l.push("Appareil : " + (BT.appareil ? BT.nom + (BT.faux ? " (FAUX)" : "") : "aucun") + " · " + BT.etat);
  if (Object.keys(BT.infos).length) l.push("Infos : " + Object.entries(BT.infos).map(([k, v]) => k + " " + v).join(" · "));
  l.push("Lu : " + (BT.lus.join(", ") || "rien") + " · pilotage : " + (BT.pilote || "aucun") + (BT.resEnc ? " (résistance en " + BT.resEnc + ")" : ""));
  l.push("Champs annoncés : " + bitsVT(F.champs, CHAMPS_FTMS) + (F.champs !== null && F.champs !== undefined ? " [0x" + F.champs.toString(16) + "]" : ""));
  l.push("Ordres acceptés : " + bitsVT(F.cibles, CIBLES_FTMS) + (F.cibles !== null && F.cibles !== undefined ? " [0x" + F.cibles.toString(16) + "]" : ""));
  if (F.resist) l.push("Plage de résistance : " + F.resist.min + " à " + F.resist.max + ", pas " + F.resist.pas + " (dixièmes)");
  if (F.puiss) l.push("Plage de puissance : " + F.puiss.min + " à " + F.puiss.max + " W, pas " + F.puiss.pas);
  l.push("Valeurs : " + [["vitesse", BT.vitesse !== null ? (BT.vitesse * 3.6).toFixed(1) + " km/h" : "—"], ["cadence", BT.cadence !== null ? Math.round(BT.cadence) + " tr/min" : "—"], ["puissance", BT.puissance !== null ? BT.puissance + " W" : "—"],
    ["résistance", BT.resistance !== null ? BT.resistance : "—"], ["distance", BT.distance !== null ? BT.distance + " m" : "—"], ["cœur", BT.coeur || "—"]].map(([k, v]) => k + " " + v).join(" · "));
  for (const [nom, T] of Object.entries(BT.trames)) l.push("Trames « " + nom + " » : " + T.n + " · dernière [" + T.brut + "] → " + JSON.stringify(T.lu || {}) + (T.erreur ? " · ERREUR " + T.erreur : ""));
  l.push("Réponses du vélo aux ordres : " + BT.reponses);
  l.push("Câble : " + etatCable() + " · arrêts (après le dernier tour) : " + texteArrets());
  if (VT.mesure && VT.mesure.length) l.push("Mesure pente → niveau (vitesse km/h, cadence) : " + VT.mesure.map(m => m[0] + "%→" + m[1] + " (" + m[2] + ", " + m[3] + ")").join(" · "));
  l.push("— Journal —"); l.push(...BT.journal);
  return l.join("\n");
}
function ligneVT(k, v, fort) { return `<div class="vt-l"><span>${k}</span><b${fort ? ' class="vt-fort"' : ""}>${v}</b></div>`; }
function majVT() {
  if (!VT.el || VT.el.hidden) return;
  const F = BT.ftms || {}, vu = BT.appareil && performance.now() - BT.vu < 4000, frais = x => vu ? x : `<i>${x}</i>`;
  $("vtEtat").innerHTML = escVT(BT.etat || (BT_OK ? "Rien de relié." : "Ce navigateur ne parle pas Bluetooth : essaie Chrome."))
    + (BT.appareil ? ` <em class="${vu ? "vt-ok" : "vt-ko"}">${vu ? "● il envoie" : "○ il n'envoie rien en ce moment"}</em>` : "");
  $("vtOnglet").hidden = !BT.bloque;
  $("vtDirect").innerHTML = [
    ligneVT("Vitesse", frais(BT.vitesse !== null ? (BT.vitesse * 3.6).toFixed(1) + " km/h" : "—"), 1), ligneVT("Cadence", frais(BT.cadence !== null ? Math.round(BT.cadence) + " tr/min" : "—"), 1),
    ligneVT("Puissance", frais(BT.puissance !== null ? BT.puissance + " W" : "—"), 1), ligneVT("Niveau de résistance", frais(BT.resistance !== null ? BT.resistance : "—"), 1),
    ligneVT("Distance du vélo", BT.distance !== null ? BT.distance + " m" : "—"), ligneVT("Cœur", BT.coeur ? BT.coeur + " bpm" : "—"),
    ligneVT("Le jeu pilote", escVT(PILOTES[BT.pilote] || PILOTES.null)),
    ligneVT("Câble du vélo", escVT(etatCable()), 1), ligneVT("Arrêts mesurés", escVT(texteArrets()))].join("");
  $("vtSait").innerHTML = !BT.appareil ? "<p>Relie le vélo d'abord.</p>" : [
    ligneVT("Qui", escVT(BT.nom + (BT.faux ? " (faux, pour essayer)" : "") + (Object.keys(BT.infos).length ? " · " + Object.values(BT.infos).join(" · ") : ""))),
    ligneVT("Ce qu'on lit", escVT(BT.lus.join(", ") || "rien")),
    ligneVT("Il envoie", escVT(bitsVT(F.champs, CHAMPS_FTMS))), ligneVT("Il accepte", escVT(bitsVT(F.cibles, CIBLES_FTMS))),
    ligneVT("Résistance", F.resist ? (F.resist.min / 10) + " à " + (F.resist.max / 10) + " (pas " + F.resist.pas / 10 + ")" : "plage inconnue"),
    ligneVT("Puissance visée", F.puiss ? F.puiss.min + " à " + F.puiss.max + " W" : "plage inconnue")].join("")
    + Object.entries(BT.trames).map(([nom, T]) => `<p class="vt-brut">${escVT(nom)} · ${T.n} trames · <code>${escVT(T.brut || "")}</code></p>`).join("");
  $("vtOrdres").querySelectorAll("button").forEach(b => b.disabled = !(BT.ctrlC || BT.fec && b.dataset.p !== undefined));
  $("vtJournal").textContent = BT.journal.slice(-30).reverse().join("\n") || "Rien encore.";
}
function ouvrirTestVelo() {
  if (!VT.el) {
    const st = document.createElement("style");
    st.textContent = `#vTest{position:fixed;inset:0;z-index:99990;background:rgba(20,28,58,.94);overflow:auto;font-family:"Jersey 15",system-ui,sans-serif;color:#383828;padding:12px 12px 70px}
      #vTest .vt-boite{max-width:760px;margin:0 auto 10px;background:#F8F8E8;border:3px solid #484838;border-radius:12px 5px;box-shadow:3px 3px 0 #484838;padding:10px 14px}
      #vTest h2{margin:0 0 6px;font-size:1.5em;color:#C03028} #vTest h3{margin:0 0 6px;font-size:1.15em;color:#B05010}
      #vTest .vt-l{display:flex;justify-content:space-between;gap:10px;border-bottom:1px dashed #c8c8b0;padding:3px 0} #vTest .vt-l span{color:#686850} #vTest .vt-l b{text-align:right;font-weight:normal}
      #vTest .vt-fort{font-size:1.35em;color:#383828} #vTest i{color:#a0a088} #vTest .vt-ok{color:#2a8a40;font-style:normal} #vTest .vt-ko{color:#C03028;font-style:normal}
      #vTest button{font:inherit;font-size:1.05em;background:#D83830;color:#fff;border:2px solid #484838;border-radius:8px 4px;padding:6px 12px;margin:3px 4px 3px 0;cursor:pointer}
      #vTest button.vt-doux{background:#F8F8E8;color:#383828} #vTest button:disabled{opacity:.4} #vTest .vt-x{position:fixed;top:10px;right:14px;z-index:99991}
      #vTest pre{white-space:pre-wrap;font-size:.85em;max-height:260px;overflow:auto;background:#fff;border:1px solid #c8c8b0;padding:6px;margin:0}
      #vTest .vt-brut{font-size:.85em;margin:4px 0 0;word-break:break-all} #vTest code{font-size:.95em} #vTest p{margin:4px 0}`;
    document.head.appendChild(st);
    VT.el = document.createElement("div"); VT.el.id = "vTest";
    VT.el.innerHTML = `<button class="vt-x vt-doux" id="vtFermer">✕ Fermer</button>
      <div class="vt-boite"><h2>Tester le vélo</h2>
        <p>1. Sur l'écran du vélo, ouvre la tuile <b>FTMS</b> (« Service d'appareils de fitness »). 2. Touche « Relier mon vélo ». 3. Pédale : les chiffres doivent bouger.</p>
        <button id="vtRelier">Relier mon vélo</button><button class="vt-doux" id="vtTous">Voir tous les appareils Bluetooth</button><button class="vt-doux" id="vtFaux">Faux vélo (essai)</button>
        <button id="vtOnglet" hidden>Ouvrir le jeu dans son onglet</button>
        <p id="vtEtat"></p><p style="font-size:.85em;color:#686850">${escVT(navigateurVT())}</p></div>
      <div class="vt-boite"><h3>En direct</h3><div id="vtDirect"></div></div>
      <div class="vt-boite"><h3>Ce qu'il dit savoir faire</h3><div id="vtSait"></div></div>
      <div class="vt-boite" id="vtOrdres"><h3>Lui donner des ordres</h3><p>Pédale, touche un bouton, et regarde si la résistance change et ce qu'il répond (journal).</p>
        <div><button data-o="main">Prendre la main</button><button data-o="go">Démarrer</button><button class="vt-doux" data-o="reset">Lui rendre la main</button></div>
        <div>Pente : <button data-p="0">0 %</button><button data-p="5">5 %</button><button data-p="10">10 %</button><button class="vt-doux" data-p="-3">−3 %</button></div>
        <div>Résistance : <button data-r="0">la plus douce</button><button data-r=".5">au milieu</button><button data-r="1">la plus dure</button></div>
        <div>Puissance fixe : <button data-w="100">100 W</button><button data-w="150">150 W</button><button data-w="200">200 W</button></div>
        <div>Résistance brute (un octet = le niveau) : <button class="vt-doux" data-b="4">4</button><button class="vt-doux" data-b="16">16</button><button class="vt-doux" data-b="32">32</button></div></div>
      <div class="vt-boite"><h3>⏱ L'arrêt (2 min)</h3>
        <p>Sur l'écran du vélo seulement (ouvert par l'icône télé de la page FTMS). Vélo relié : pédale 15 secondes à ton rythme, <b>arrête-toi net</b>, attends 10 secondes sans bouger les pédales, et recommence 4 fois. La ligne « Arrêts mesurés » plus haut dit en combien de temps le câble a vu chaque arrêt, et le Bluetooth seul.</p></div>
      <div class="vt-boite"><h3>⚡ L'essai éclair (1 min)</h3>
        <p>Pour vérifier le réglage du 30/11. Vélo relié, page FTMS ouverte : touche « Lancer l'essai éclair » et <b>commence à pédaler avant de toucher le bouton, puis pédale à ton rythme habituel pendant 1 minute</b>, sans toucher au guidon. Le vélo durcit un peu (3 %), revient à plat, redurcit, puis descend (−1 %) : à chaque retour à plat ou en descente, il doit redevenir léger en 1 à 2 secondes. Le rapport part tout seul.</p>
        <button id="vtEclair">Lancer l'essai éclair</button> <span id="vtEclairEtat"></span></div>
      <div class="vt-boite"><h3>🧪 Le banc d'essai (5 min)</h3>
        <p>Pour mesurer ton vélo avant de régler le jeu. Vérifie que le vélo est relié et que la page FTMS est ouverte sur son écran, puis touche « Lancer le banc d'essai » et <b>pédale régulièrement vers 70 tr/min pendant 5 minutes, sans t'arrêter et sans toucher au guidon ni à l'écran</b>. Le jeu envoie tout seul des pentes de −2 à 8 %, puis des watts à produire (100 à 200 W), et note tout. Le rapport part tout seul à la fin.</p>
        <button id="vtBanc">Lancer le banc d'essai</button> <span id="vtBancEtat"></span>
        <p><button class="vt-doux" id="vtDernier">📤 Envoyer le dernier rapport de séance</button> <span id="vtDernierEtat"></span></p></div>
      <div class="vt-boite"><h3>Les 32 niveaux et le guidon</h3>
        <p><b>Mesure</b> : pédale tranquillement sans t'arrêter, touche « Mesurer » : pendant 2 minutes le jeu envoie des pentes de −1 % à 10 % et note le niveau que choisit le vélo. Ne touche pas au guidon pendant ce temps.</p>
        <button id="vtMesurer">Mesurer</button> <span id="vtMesure"></span>
        <p><b>Guidon</b> : ensuite, sans rien toucher à l'écran, appuie quelques fois sur <b>+</b> puis sur <b>−</b> du guidon en pédalant : chaque appui vu par le jeu s'écrit dans le journal (« le niveau a changé tout seul »).</p></div>
      <div class="vt-boite"><h3>Journal</h3><pre id="vtJournal"></pre>
        <p><button id="vtCopier">📋 Copier le rapport pour Claude</button></p><textarea id="vtTexte" hidden style="width:100%;height:160px"></textarea></div>`;
    document.body.appendChild(VT.el);
    const relier = async (faux, tous) => { $("vtEtat").textContent = "…"; const t = setInterval(majVT, 300); await relierCapteur(faux, tous); clearInterval(t); majVT(); if (typeof majMenuMontre === "function") majMenuMontre(); };
    $("vtRelier").onclick = () => relier(false, false); $("vtTous").onclick = () => relier(false, true); $("vtFaux").onclick = () => relier(true, false);
    $("vtOnglet").onclick = () => { if (ouvrirDansOnglet()) BT.etat = "Le jeu s'ouvre dans un nouvel onglet : continue là-bas."; majVT(); };
    $("vtFermer").onclick = () => { VT.el.hidden = true; clearInterval(VT.minuteur); };
    VT.el.querySelectorAll("[data-o]").forEach(b => b.onclick = async () => { const o = b.dataset.o;
      if (o === "main") noteBT("prendre la main : " + await prendreLaMain()); else if (o === "go") await commander([0x07]); else { await commander([0x01]); BT.pilote = null; BT.ctrl = null; } majVT(); });
    VT.el.querySelectorAll("[data-p]").forEach(b => b.onclick = async () => { const r = await envoyerPente(+b.dataset.p * 100); if (r === 1) { BT.pilote = "pente"; BT.ctrl = BT.fec || BT.ctrlC; } majVT(); });
    VT.el.querySelectorAll("[data-r]").forEach(b => b.onclick = async () => { const R = plageResistance(), r = await envoyerResistance(R.min + (R.max - R.min) * +b.dataset.r); if (r === 1 && BT.pilote !== "pente") { BT.pilote = "resistance"; BT.ctrl = BT.ctrlC; } majVT(); });
    VT.el.querySelectorAll("[data-b]").forEach(b => b.onclick = async () => { await commander([0x04, +b.dataset.b]); majVT(); });
    $("vtMesurer").onclick = () => mesurerNiveaux();
    $("vtBanc").onclick = () => bancVelo();
    $("vtEclair").onclick = () => essaiEclair();
    $("vtDernier").onclick = async () => { let txt = null; try { txt = localStorage.getItem("riviere_rapport_velo"); if (txt && txt[0] === '"') txt = JSON.parse(txt); } catch (e) {}
      if (!txt) { $("vtDernierEtat").textContent = "Aucun rapport gardé sur cet appareil."; return; }
      $("vtDernierEtat").textContent = "Envoi…"; const r = await envoyerTexteClaude(txt, "rapport-velo.txt");
      $("vtDernierEtat").textContent = r === "envoye" ? "✓ Envoyé à Claude" : r === "copie" ? "Copié : colle-le à Claude" : "Raté"; };
    VT.el.querySelectorAll("[data-w]").forEach(b => b.onclick = async () => { await commander(ordrePuissance(+b.dataset.w)); majVT(); });
    $("vtCopier").onclick = async () => { const txt = rapportVT(), ta = $("vtTexte"); ta.value = txt;
      try { await navigator.clipboard.writeText(txt); $("vtCopier").textContent = "✓ Copié : colle-le à Claude"; } catch (e) { ta.hidden = false; ta.select(); $("vtCopier").textContent = "Copie-le à la main (ci-dessous)"; } };
  }
  VT.el.hidden = false; clearInterval(VT.minuteur); VT.minuteur = setInterval(majVT, 500); majVT();
}
/* (29/11, Kiki : avoir accès aux 32 niveaux du vélo) la pente envoyée → le niveau que le vélo choisit, de −1 % à 10 % (fin vers le bas,
   où un dixième de pour cent compte), 2,5 s par palier : de quoi faire correspondre chaque vitesse du jeu à un vrai niveau */
async function mesurerNiveaux() {
  if (!BT.ctrlC) { $("vtMesure").textContent = "Relie d'abord le vélo."; return; }
  const paliers = []; for (let p = -1; p <= 6.01; p += .25) paliers.push(Math.round(p * 100) / 100); for (const p of [7, 8, 9, 10]) paliers.push(p);
  VT.mesure = []; $("vtMesurer").disabled = true; noteBT("mesure des niveaux : " + paliers.length + " paliers");
  for (let k = 0; k < paliers.length; k++) {
    if (VT.el.hidden) break;
    await commander(ordrePente(Math.round(paliers[k] * 100)), 1500);
    await attendreMs(2500);
    VT.mesure.push([paliers[k], BT.resistance, BT.vitesse !== null ? (BT.vitesse * 3.6).toFixed(1) : "—", BT.cadence !== null ? Math.round(BT.cadence) : "—"]);
    $("vtMesure").textContent = (k + 1) + " / " + paliers.length + " · pente " + paliers[k] + " % → niveau " + BT.resistance;
  }
  await commander(ordrePente(0), 1500);
  $("vtMesurer").disabled = false; $("vtMesure").textContent += " · fini : copie le rapport pour Claude";
  noteBT("mesure finie : " + VT.mesure.map(m => m[0] + "→" + m[1]).join(" "));
}
/* (30/11, après 4 essais à l'aveugle : « on tâtonne, c'est de pire en pire ») LE BANC D'ESSAI : mesurer le vélo avant de régler le jeu.
   Kiki pédale régulièrement (~70 tr/min) 5 min sans rien toucher ; le jeu envoie une suite d'ordres et note, à la milliseconde, chaque trame du
   vélo (cadence, watts, niveau, vitesse, trame brute) et chaque ordre (sa réponse et son délai). Il mesure : le délai entre un ordre et le
   changement de niveau, les ordres ignorés, comment une pente devient un niveau (pentes « sans frottements », comme le jeu), et le pilotage
   par les WATTS (FTMS « puissance visée », 0x05 : le vélo règle lui-même sa résistance). Un ordre toutes les 12 à 15 s seulement : on mesure
   le vélo, pas notre envoi. Le rapport part tout seul (Pathetico : `envois/*-banc-velo.txt`), sinon il se copie. */
const BANC_VELO = {actif: false, t0: 0, trames: [], ordres: [], phase: "", seconde: 1000};   // seconde : plus court pour essayer (console)
async function bancVelo() {
  if (BANC_VELO.actif) return;
  if (!BT.ctrlC) { $("vtBancEtat").textContent = "Relie d'abord le vélo (et prends la main)."; return; }
  const etapes = [["échauffement", "pente", 0, 20]];
  for (const p of [0, 2, 4, 6, 8, 6, 4, 2, 0, -2, 0]) etapes.push(["pentes par paliers", "pente", p, 12]);
  for (const p of [8, 0, 8, 0]) etapes.push(["grands sauts de pente", "pente", p, 12]);
  for (const w of [100, 150, 200, 150, 100]) etapes.push(["watts à produire", "watts", w, 15]);
  etapes.push(["retour à la pente", "pente", 0, 12]);
  const total = etapes.reduce((a, e) => a + e[3], 0);
  Object.assign(BANC_VELO, {actif: true, t0: performance.now(), trames: [], ordres: [], phase: ""}); BT.banc = true; $("vtBanc").disabled = true;
  noteBT("banc d'essai : " + etapes.length + " ordres, " + total + " s");
  if (BT.pilote !== "pente" && BT.pilote !== "resistance") noteBT("prendre la main : " + await prendreLaMain());
  let ecoule = 0;
  for (const [phase, sorte, val, duree] of etapes) {
    if (VT.el.hidden) break;
    BANC_VELO.phase = phase; const t = performance.now() - BANC_VELO.t0;
    const ordre = sorte === "pente" ? ordrePente(Math.round(val * 100), true) : ordrePuissance(val);
    const r = await commander(ordre, 2500);
    BANC_VELO.ordres.push([Math.round(t), sorte, val, r, Math.round(performance.now() - BANC_VELO.t0 - t)]);
    for (let k = 0; k < duree; k++) { if (VT.el.hidden) break; await attendreMs(BANC_VELO.seconde); ecoule++;
      $("vtBancEtat").textContent = Math.floor((total - ecoule) / 60) + " min " + String((total - ecoule) % 60).padStart(2, "0") + " · " + phase + " : " + (sorte === "pente" ? val + " %" : val + " W") + " · niveau " + BT.resistance + " · " + Math.round(BT.cadence || 0) + " tr/min · " + (BT.puissance || 0) + " W"; }
  }
  await commander(ordrePente(0, true), 1500);
  BANC_VELO.actif = false; BT.banc = false; $("vtBanc").disabled = false;
  const txt = rapportBanc(); try { localStorage.setItem("riviere_banc_velo", txt); } catch (e) {}
  $("vtBancEtat").textContent = "Fini · envoi du rapport…";
  const r = await envoyerTexteClaude(txt, "banc-velo.txt");
  $("vtBancEtat").textContent = r === "envoye" ? "✓ Fini, rapport envoyé à Claude" : r === "copie" ? "Fini : rapport copié, colle-le à Claude" : "Fini, mais l'envoi a raté : « Copier le rapport pour Claude » plus bas";
}
function bancTrame(o) { if (BANC_VELO.actif) BANC_VELO.trames.push([Math.round(performance.now() - BANC_VELO.t0), o.cadence, o.puissance, o.resistance, o.vitesse === undefined ? "" : Math.round(o.vitesse * 36) / 10, BT.brutVelo || ""]); }
function rapportBanc() {
  const T = BANC_VELO.trames.filter(x => x[3] !== undefined && x[3] !== null), O = BANC_VELO.ordres, l = ["BANC D'ESSAI DU VÉLO · " + new Date().toLocaleString("fr-FR"), "appareil : " + (BT.nom || "?") + " · " + T.length + " trames · " + O.length + " ordres", ""];
  l.push("ORDRE → RÉPONSE, puis le niveau : délai jusqu'au premier changement, niveau 5 s après, watts moyens des 5 dernières secondes, cadence");
  O.forEach(([t, sorte, val, r, rep], i) => {
    const fin = i + 1 < O.length ? O[i + 1][0] : t + 15000, avant = T.filter(x => x[0] < t).slice(-1)[0], n0 = avant ? avant[3] : null;
    const ch = T.find(x => x[0] > t && x[3] !== n0), a5 = T.filter(x => x[0] > t && x[0] <= t + 5000).slice(-1)[0], der = T.filter(x => x[0] > fin - 5000 && x[0] <= fin);
    const moy = k => der.length ? Math.round(der.reduce((a, x) => a + (x[k] || 0), 0) / der.length) : "?";
    l.push((t / 1000).toFixed(1) + " s · " + (sorte === "pente" ? "pente " + val + " %" : "watts " + val) + " · réponse " + (RESULTATS[r] || r) + " en " + rep + " ms · niveau " + n0 + " → "
      + (ch ? ch[3] + " après " + ((ch[0] - t) / 1000).toFixed(1) + " s" : "inchangé") + " · à 5 s : " + (a5 ? a5[3] : "?") + " · fin : " + moy(2) + " W, " + moy(1) + " tr/min, niveau " + moy(3));
  });
  l.push("", "TRAMES (ms ; cadence ; watts ; niveau ; km/h ; trame brute)", ...T.map(x => x.join(";")), "", "JOURNAL DU BLUETOOTH", ...BT.journal);
  return l.join("\n");
}
/* (30/11, tâche n° 2) L'ESSAI ÉCLAIR : vérifie en 1 minute ce que le banc d'essai a appris. Son vélo DKN ignorait une pente de 0 % pile (le jeu
   envoie désormais 0,1 %) ; et une descente (−1 %) ? Pentes « sans frottements », comme le jeu. Kiki pédale à son rythme ; une ligne par seconde. */
async function essaiEclair() {
  if (BANC_VELO.actif) return;
  if (!BT.ctrlC) { $("vtEclairEtat").textContent = "Relie d'abord le vélo (et prends la main)."; return; }
  const etapes = [["dur", 300, 12], ["plat", 0, 12], ["dur", 300, 12], ["descente", -100, 12], ["plat", 0, 8]];
  BANC_VELO.actif = true; BT.banc = true; $("vtEclair").disabled = true;
  if (BT.pilote !== "pente" && BT.pilote !== "resistance") noteBT("prendre la main : " + await prendreLaMain());
  const l = ["ESSAI ÉCLAIR DU VÉLO · " + new Date().toLocaleString("fr-FR"), "appareil : " + (BT.nom || "?") + " · une ligne par seconde : étape ; pente demandée ; niveau ; cadence ; watts", ""], bilan = [];
  for (const [nom, c, duree] of etapes) {
    if (VT.el.hidden) break;
    const r = await commander(ordrePente(c, true), 2500), n0 = BT.resistance; let leger = null, dur = null;
    l.push("→ " + nom + " " + c / 100 + " % (envoyé " + Math.max(c, 10) / 100 + " %) : réponse " + (RESULTATS[r] || r) + " · niveau avant " + n0);
    for (let k = 1; k <= duree; k++) { if (VT.el.hidden) break; await attendreMs(1000);
      if (k % 3 === 0) await commander(ordrePente(c, true), 1500);   // comme le jeu : la même pente renvoyée toutes les 3 s
      if (dur === null && c > 0 && BT.resistance > 3 && (BT.cadence || 0) > 30) dur = k;
      l.push(nom + ";" + c / 100 + ";" + BT.resistance + ";" + Math.round(BT.cadence || 0) + ";" + (BT.puissance || 0));
      if (leger === null && c <= 0 && BT.resistance !== null && BT.resistance <= 3) leger = k;
      $("vtEclairEtat").textContent = nom + " · niveau " + BT.resistance + " · " + Math.round(BT.cadence || 0) + " tr/min"; }
    if (c <= 0 && n0 > 3) bilan.push(nom + " depuis le niveau " + n0 + " : " + (leger ? "léger en " + leger + " s ✓" : "RESTÉ DUR (" + BT.resistance + ") ✗"));
    if (c > 0) bilan.push(nom + " : " + (dur ? "durci en " + dur + " s ✓" : "RESTÉ LÉGER (" + BT.resistance + ") ✗"));
  }
  BANC_VELO.actif = false; BT.banc = false; $("vtEclair").disabled = false;
  const ok = bilan.length && bilan.every(b => b.endsWith("✓"));
  l.splice(2, 0, "VERDICT : " + (bilan.length ? (ok ? "RÉUSSI" : "RATÉ") : "rien à juger (le vélo n'a pas durci : pédale un peu plus vite)") + (bilan.length ? " · " + bilan.join(" · ") : ""));
  l.push("", "JOURNAL DU BLUETOOTH", ...BT.journal.slice(-60));
  const txt = l.join("\n"); try { localStorage.setItem("riviere_eclair_velo", txt); } catch (e) {}
  $("vtEclairEtat").textContent = (bilan.length ? (ok ? "✓ Réussi" : "✗ Raté") : "Rien à juger") + " · envoi du rapport…";
  const e = await envoyerTexteClaude(txt, "eclair-velo.txt");
  $("vtEclairEtat").textContent = (bilan.length ? (ok ? "✓ Réussi : " : "✗ Raté : ") + bilan.join(" · ") : "Rien à juger") + (e === "envoye" ? " · rapport envoyé à Claude" : e === "copie" ? " · rapport copié" : " · envoi raté");
}
// l'adresse demande le test (?test_velo=1) ; ou le jeu vient d'être rechargé pour avoir le droit au Bluetooth (capteurs.js, bluetoothBloque) : on rouvre le test
(() => { let rouvrir = false; try { rouvrir = sessionStorage.getItem("riviere_bt_permis") === "1" && !sessionStorage.getItem("riviere_bt_rouvert"); if (rouvrir) sessionStorage.setItem("riviere_bt_rouvert", "1"); } catch (e) {}
  if (PARAMS.has("test_velo") || rouvrir) setTimeout(() => { ouvrirTestVelo(); if (rouvrir) { BT.etat = btBloque() ? "Toujours interdit dans l'appli : ouvre le jeu dans son onglet." : "Le Bluetooth est permis maintenant : touche encore « Relier mon vélo »."; if (btBloque()) BT.bloque = true; majVT(); } }, 400); })();
