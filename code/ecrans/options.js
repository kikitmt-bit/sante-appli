/* ============ les Options, par-dessus le menu ============ */
const choixBoutons = (liste, choisi, attr) => liste.map(([k, t]) => `<button class="m-opt${choisi === k ? " on" : ""}" data-${attr}="${k}">${t}</button>`).join("");
function ouvrirOptions() {
  const v = $("mVoile"), f = $("mFeuille"); if (!v) return; MENU.feuille = "options";
  f.innerHTML = `<button class="m-fermer" id="mFermer">✕</button><h2>Options</h2>
    ${CABLE.voulu ? `<p class="m-petit">${veloParCable() ? (cableActif() ? "Vélo relié par câble" : "Câble prêt · démarre une séance rapide iConsole+ pour pédaler") : "Connexion au câble du vélo…"} · ${escM(COMMANDE_CABLE.erreur || "Appairage Bluetooth facultatif")}</p>` : ""}
    <div class="m-sous">Capteur Bluetooth <em>Vélo et ceinture cardio</em></div>
    <div class="m-opts"><button class="m-opt" id="mBT" ${BT_OK ? "" : "disabled"}>Relier un capteur</button><button class="m-opt" id="mFaux">Faux home trainer<small>pour essayer : ne compte jamais</small></button><button class="m-opt" id="mTestVelo">🔧 Tester le vélo<small>ce qu'il envoie, ce qu'il accepte</small></button></div>
    <p class="m-petit" id="mBTetat">${BT_OK ? escM(BT.etat || "Rien de relié.") : "Ce navigateur ne parle pas Bluetooth (Chrome ou Edge le font)."}</p>
    <div class="m-sous">Dureté des pentes <em>100 % = la vraie pente (avec les vitesses, c'est le plus réaliste)</em></div><div class="m-opts">${choixBoutons([["0", "0 %"], ["0.25", "25 %"], ["0.5", "50 %"], ["0.75", "75 %"], ["1", "100 %"]], String(BT.difficulte), "dur")}</div>
    ${lireReglage("riviere_watts_moy", 0) ? `<div class="m-sous">Ta puissance moyenne <em>${lireReglage("riviere_watts_moy", 0)} W sur les 3 dernières minutes entières de ta dernière sortie</em></div>` : ""}
    ${!CABLE.voulu ? `<div class="m-sous">Accorder ton home trainer <em>${BT.aCalibrer ? "il demande à être calibré dans l'appli Tacx · " : ""}plus haut si tu roules trop lentement pour ton effort, plus bas sinon</em></div><div class="m-opts">${choixBoutons([.8, .9, .95, 1, 1.05, 1.1, 1.2, 1.3].map(k => [String(k), Math.round(k * 100) + " %"]), String(BT.etalon), "watts")}</div>` : ""}
    <div class="m-sous">Les images par seconde <em>en haut à droite pendant la course : vert = fluide, orange = juste, rouge = ça rame</em></div><div class="m-opts">${choixBoutons([["1", "Les afficher"], ["0", "Les cacher"]], IPS_ECRAN.voir ? "1" : "0", "ips")}</div>
    <div class="m-sous">Les adversaires <em>des cyclistes tirés au sort sur ta route, jamais les mêmes</em></div><div class="m-opts">${choixBoutons([["1", "Avec"], ["0", "Sans"]], PELOTON.voulu ? "1" : "0", "adv")}</div>
    <div class="m-sous">Le tableau de course <em>qui est autour de toi, et ton record</em></div><div class="m-opts">${choixBoutons([["1", "Avec"], ["0", "Sans"]], TABLEAU.voulu ? "1" : "0", "tab")}</div>
    <div class="m-sous">Le son <em>de petits bruitages, jamais de musique</em></div><div class="m-opts">${choixBoutons([...Object.entries(SON_CHOIX).map(([k, [nom]]) => [k, nom]), ["0", "Coupé"]], SON.actif ? SON.choix : "0", "son")}</div>
    <div class="m-sous">Sans le vélo</div><div class="m-opts"><button class="m-opt" id="mEssai">Essayer sans pédaler<small>rien n'est enregistré</small></button></div>`;
  $("mEssai").onclick = () => { fermerOptions(); commencer("essai"); };
  f.querySelectorAll("[data-ips]").forEach(b => b.onclick = () => { IPS_ECRAN.voir = b.dataset.ips === "1"; ecrireReglage("riviere_ips_ecran", IPS_ECRAN.voir ? 1 : 0); majIpsEcran(); f.querySelectorAll("[data-ips]").forEach(x => x.classList.toggle("on", x === b)); });
  f.querySelectorAll("[data-adv]").forEach(b => b.onclick = () => { PELOTON.voulu = b.dataset.adv === "1"; ecrireReglage(CLE_ADVERSAIRES, PELOTON.voulu ? 1 : 0); if (PELOTON.voulu) preparerAdversaires(); f.querySelectorAll("[data-adv]").forEach(x => x.classList.toggle("on", x === b)); });
  f.querySelectorAll("[data-tab]").forEach(b => b.onclick = () => { TABLEAU.voulu = b.dataset.tab === "1"; ecrireReglage(CLE_TABLEAU, TABLEAU.voulu ? 1 : 0); f.querySelectorAll("[data-tab]").forEach(x => x.classList.toggle("on", x === b)); });
  f.querySelectorAll("[data-son]").forEach(b => b.onclick = () => { sonRegler(b.dataset.son); f.querySelectorAll("[data-son]").forEach(x => x.classList.toggle("on", x === b)); });
  f.querySelectorAll("[data-dur]").forEach(b => b.onclick = () => { BT.difficulte = +b.dataset.dur; BT.pente = null; ecrireReglage("riviere_durete", BT.difficulte); f.querySelectorAll("[data-dur]").forEach(x => x.classList.toggle("on", x === b)); });
  f.querySelectorAll("[data-watts]").forEach(b => b.onclick = () => { BT.etalon = +b.dataset.watts; ecrireReglage("riviere_watts_k", BT.etalon); f.querySelectorAll("[data-watts]").forEach(x => x.classList.toggle("on", x === b)); });
  $("mFaux").onclick = async () => { await relierCapteur(true); const el = $("mBTetat"); if (el) el.textContent = BT.etat; };
  $("mBT").onclick = async () => { const el = $("mBTetat"), t = setInterval(() => { if (el.isConnected) el.textContent = BT.etat; }, 300); await relierCapteur(); clearInterval(t); if (el.isConnected) el.textContent = BT.etat; };
  $("mTestVelo").onclick = () => { fermerOptions(); ouvrirTestVelo(); };
  v.hidden = false; $("mFermer").onclick = fermerOptions; v.onclick = e => { if (e.target === v) fermerOptions(); };
}
function fermerOptions() { const v = $("mVoile"); if (v) v.hidden = true; MENU.feuille = null; }
