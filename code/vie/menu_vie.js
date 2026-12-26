/* ============ le menu du monde vivant : « Averses », « Au hasard », et « La nature » dans les Options ============
   Deux boutons de plus dans le choix de l'heure. « Au hasard » : le jeu choisit, jamais deux fois de suite la même chose ; après chaque sortie il en tire une autre.
   « La nature » coupée : plus de bêtes, ni pluie, ni vent, ni nuages qui avancent, ni leurs sons ; le jeu d'avant. Ici plutôt que dans menu.js et options.js, qui restent tels quels. */
const HASARDS = {jour: 3, pluie: 2.4, soir: 2, brume: 1.8, nuit: 1.6, neige: 1};
function tirerHeure() { const a = AMBIANCE.cle; return auSort(Object.entries(HASARDS).map(([k, n]) => [k, k === a ? 0 : n]).filter(l => l[1])); }
{ const noter0 = noterAmbiance; noterAmbiance = c => { if (c !== "hasard") return noter0(c); const k = tirerHeure(); noter0(k); AMBIANCE.choix = "hasard"; };
  if (typeof M_ARRIVEE === "undefined" && !PARAMS.has("ambiance") && lireReglage(CLE_AMBIANCE, "jour") === "hasard") noterAmbiance("hasard"); }
let sortieFaite = false;
{ const menu0 = ouvrirMenu, options0 = ouvrirOptions, partir0 = commencer;
  commencer = (...a) => { sortieFaite = true; return partir0(...a); };
  ouvrirMenu = (...a) => { const r = menu0(...a); sansRisque(() => {
    const el = $("mbHeures"); if (!el || !el.querySelector("[data-heure=dehors]")) return;   // la voie verte n'a pas (encore) ce choix ; l'île a le sien, ses trois heures
    const bouton = (k, nom, dit, dessin) => `<button data-heure="${k}" role="radio" aria-label="${dit}" aria-checked="${AMBIANCE.choix === k}">${dessin}<span>${nom}</span></button>`, vraie = el.querySelector("[data-heure=dehors]");
    vraie.insertAdjacentHTML("beforebegin", bouton("pluie", "Averses", "Averses", `<i style="background-image:url(${MB.dossier}pluie-p.webp);background-size:100% 100%"></i>`));
    vraie.insertAdjacentHTML("afterend", bouton("hasard", "Au hasard", "Au hasard : le jeu choisit", `<svg viewBox="0 0 116 84" aria-hidden="true"><path d="M0 0h116v84H0z" fill="#e9b44c"/><g transform="rotate(-9 58 42)"><rect x="33" y="17" width="50" height="50" rx="9" fill="#fffaf0" stroke="${ENCRE}" stroke-width="5"/>${[[46, 30], [70, 30], [58, 42], [46, 54], [70, 54]].map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="4.6" fill="${ENCRE}"/>`).join("")}</g></svg>`));
    el.insertAdjacentHTML("beforeend", "<style>#menu .mb-heures{gap:8px}#menu .mb-heures button{width:88px}#menu .mb-heures :is(i,svg){flex:none;width:108px;margin-left:-14px}#menu .mb-heures span{font-size:17.5px;letter-spacing:-.2px}</style>");   // huit au lieu de six, dans la même place
    if (AMBIANCE.choix === "hasard" && sortieFaite) { sortieFaite = false; choisirHeure("hasard"); } }); return r; };
  ouvrirOptions = (...a) => { const r = options0(...a), f = $("mFeuille"), apres = f && f.querySelector("[data-tab]"); if (!apres || !LIEUX_VIE) return r;
    apres.closest(".m-opts").insertAdjacentHTML("afterend", `<div class="m-sous">La nature <em>des bêtes dans les prés, le vent, des nuages qui avancent ; jamais deux sorties pareilles</em></div><div class="m-opts">${choixBoutons([["1", "Avec"], ["0", "Sans"]], VIE.voulue ? "1" : "0", "nature")}</div>`);
    f.querySelectorAll("[data-nature]").forEach(b => b.onclick = () => { VIE.voulue = b.dataset.nature === "1"; ecrireReglage(CLE_VIE, VIE.voulue ? 1 : 0); if (VIE.voulue && !VIE.L) lireLieux().catch(() => {}); changerCiel(); f.querySelectorAll("[data-nature]").forEach(x => x.classList.toggle("on", x === b)); }); return r; }; }
