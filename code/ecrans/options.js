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
    <div class="m-sous">Ton poids <em>il compte surtout dans les côtes ; le jeu ajoute 10 kg pour le vélo</em></div><div class="m-opts" id="mPoids"></div>
    <div class="m-sous">Ta taille <em>elle compte un peu sur le plat : une grande taille prend plus de vent</em></div><div class="m-opts" id="mTaille"></div>
    ${lireReglage("riviere_watts_moy", 0) ? `<div class="m-sous">Ta puissance moyenne <em>${lireReglage("riviere_watts_moy", 0)} W sur les 3 dernières minutes entières de ta dernière sortie</em></div>` : ""}
    ${!CABLE.voulu ? `<div class="m-sous">Accorder ton home trainer <em>${BT.aCalibrer ? "il demande à être calibré dans l'appli Tacx · " : ""}plus haut si tu roules trop lentement pour ton effort, plus bas sinon</em></div><div class="m-opts">${choixBoutons([.8, .9, .95, 1, 1.05, 1.1, 1.2, 1.3].map(k => [String(k), Math.round(k * 100) + " %"]), String(BT.etalon), "watts")}</div>` : ""}
    <div class="m-sous">Les images par seconde <em>en haut à droite pendant la course : vert = fluide, orange = juste, rouge = ça rame</em></div><div class="m-opts">${choixBoutons([["1", "Les afficher"], ["0", "Les cacher"]], IPS_ECRAN.voir ? "1" : "0", "ips")}</div>
    <div class="m-sous">Les adversaires <em>des cyclistes tirés au sort sur ta route, jamais les mêmes</em></div><div class="m-opts">${choixBoutons([["1", "Avec"], ["0", "Sans"]], PELOTON.voulu ? "1" : "0", "adv")}</div>
    <div class="m-sous">Le tableau de course <em>qui est autour de toi, et ton record</em></div><div class="m-opts">${choixBoutons([["1", "Avec"], ["0", "Sans"]], TABLEAU.voulu ? "1" : "0", "tab")}</div>
    <div class="m-sous">Le son <em>de petits bruitages, jamais de musique</em></div><div class="m-opts">${choixBoutons([...Object.entries(SON_CHOIX).map(([k, [nom]]) => [k, nom]), ["0", "Coupé"]], SON.actif ? SON.choix : "0", "son")}</div>
    <div class="m-sous">Sans le vélo</div><div class="m-opts"><button class="m-opt" id="mEssai">Essayer sans pédaler<small>rien n'est enregistré</small></button></div>`;
  optionPoids(); optionTaille();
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
/* un chiffre à régler : − et + au doigt, ou au clavier (nom : ce qu'on règle, pour les identifiants) */
const reglette = (nom, unite, aide) => `<span class="m-poids" id="m${nom}Regle"><button id="m${nom}Moins" aria-label="${aide}, un de moins">−</button><label><input id="m${nom}Lu" inputmode="decimal" maxlength="5" autocomplete="off" aria-label="${aide}"> ${unite}</label><button id="m${nom}Plus" aria-label="${aide}, un de plus">+</button></span>`;
function reglerReglette(nom, G, voulu, lire, ecrire, maj) {
  const fait = x => { ecrire(x); maj(); };
  $(`m${nom}Moins`).onclick = () => fait(Math.max(G.min, Math.ceil(voulu()) - 1)); $(`m${nom}Plus`).onclick = () => fait(Math.min(G.max, Math.floor(voulu()) + 1));
  $(`m${nom}Lu`).onchange = e => fait(lire(e.target.value.replace(",", ".")) || G.main);   // un chiffre impossible ne change rien
  $(`m${nom}Lu`).onkeydown = e => { if (e.key === "Enter") e.target.blur(); };
  maj();
}
/* ton poids : celui de Poké Fit (il suit tes pesées), ou celui que tu règles ici ; ta taille : ici seulement. Gardés sur cet appareil. */
function optionPoids() {
  const p = PESEE.pese, dit = x => String(x).replace(".", ","), jour = p && p.jour.split("-");
  $("mPoids").innerHTML = (p ? `<button class="m-opt" id="mPese">Celui de Poké Fit<small>${dit(p.kg)} kg${jour.length === 3 ? `, pesée du ${jour[2]}/${jour[1]}` : ""}</small></button>` : "") + reglette("Kg", "kg", "Ton poids en kilos");
  const maj = () => { const auto = !!p && !PESEE.main; if (p) $("mPese").classList.toggle("on", auto); $("mKgRegle").classList.toggle("on", !!PESEE.main); $("mKgLu").value = dit(poidsVoulu()); };
  if (p) $("mPese").onclick = () => { reglerPoids(0); maj(); };
  reglerReglette("Kg", PESEE, poidsVoulu, poidsLu, reglerPoids, maj);
}
function optionTaille() {
  $("mTaille").innerHTML = reglette("Cm", "cm", "Ta taille en centimètres");
  reglerReglette("Cm", TAILLE, tailleVoulue, tailleLue, reglerTaille, () => { $("mCmRegle").classList.toggle("on", !!TAILLE.main); $("mCmLu").value = tailleVoulue(); });
}
function fermerOptions() { const v = $("mVoile"); if (v) v.hidden = true; MENU.feuille = null; }
