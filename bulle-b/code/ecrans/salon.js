/* ============ rouler à deux : le salon ============
   L'écran d'avant le départ : toi à gauche, l'ami à droite, « Partir » quand les deux sont prêts. Ce qui s'y passe : course/ami.js. */
const FLECHE_RETOUR = `<svg width="18" height="28"><path d="M15 3L4 14l11 11" fill="none" stroke="${ENCRE}" stroke-width="5"/></svg>`;
function salonBulle() {
  const Q = {c: [[40, 104], [1880, 104], [1880, 430], [40, 430]], a: [[40, 452], [994, 452], [934, 1044], [40, 1044]], b: [[1016, 452], [1880, 452], [1880, 1044], [956, 1044]], partir: [[742, 874], [1192, 874], [1166, 1018], [742, 1018]]};
  const L = AMI.L || {}, autre = L.autre, la = L.etat === "là", E = etatSalon(), p = pretMoi(), nom = nomMoi();
  const cav = (f, x, plus = "") => `<image href="${escM(f)}" x="${x}" y="490" width="500" height="511" ${plus}/>`;
  const etiquette = (pret, texte) => `<div class="mb-pret${pret ? " ok" : ""}">${texte}</div>`;
  return `<svg class="mb-fond" width="1920" height="1080" viewBox="0 0 1920 1080" aria-hidden="true">
      ${caseBulle("c", Q.c, `<image href="${escM(MB.dossier + "velo-col.webp")}" x="40" y="-330" width="1840" height="1000" preserveAspectRatio="xMidYMid slice"/>`)}
      ${caseBulle("a", Q.a, `<polygon points="0,930 1000,880 1000,1060 0,1060" fill="#5b5b72"/>${cav(photoBulle(), 236)}`, 6, "#9fd0d8")}
      ${caseBulle("b", Q.b, `<polygon points="940,880 1890,930 1890,1060 940,1060" fill="${autre ? "#5b5b72" : "#2b4353"}"/>${autre && AMI.photo ? cav(AMI.photo, 1350) : cav(MB.dossier + "coureur.webp", 1350, 'style="filter:brightness(0)" opacity=".28"')}`, 6, autre ? "#f2c9a0" : "#3d5666")}
      <polygon points="${ptsBulle(Q.partir)}" fill="${E.ok ? "#ffd43f" : "#fff0b8"}" stroke="${ENCRE}" stroke-width="6" stroke-linejoin="round"/><path d="M800 914v64l54-32z" fill="${ENCRE}"${E.ok ? "" : ` opacity=".35"`}/></svg>
    <button class="mb-bt mb-retour" id="mbRetour">${FLECHE_RETOUR}Retour</button><div class="mb-titre2">Rouler à deux</div>
    <div class="mb-haut">${!CABLE.voulu && BT_OK ? `<button class="mb-bt" id="mbRelier"></button>` : ""}</div>
    <div class="mb-nom mb-salon-c"><h2>${COL.nom}</h2><p><span>${kmBulle(COL.m)}</span><span>+${COL.d} m</span></p></div>
    <div class="mb-joueur" style="left:76px">${nom && !MB.nomme ? `<h1 id="mbRenommer">${escM(nom)}</h1>` : `<input id="mbNom" maxlength="14" placeholder="Ton prénom" autocomplete="off" spellcheck="false" aria-label="Ton prénom" value="${escM(nom)}">`}
      ${MB.reprise ? `<p>Ta dernière sortie s'est interrompue<br>(${fmt(MB.reprise.t)}) : on fait quoi ?</p><button class="mb-bt on" id="mReprise">La récupérer</button><br><button class="mb-bt" id="mJeter">L'effacer</button>` : etiquette(p === 100, p === 100 ? "Prêt" : `Se prépare… ${p} %`)}</div>
    <div class="mb-joueur${autre ? "" : " sombre"}" style="left:1060px"><h1>${escM(autre ? nomAmi() : AMI.nom || "Ton ami")}</h1>
      ${autre ? etiquette(autre.pret === 100, autre.roule ? "Sur la route" : autre.pret === 100 ? "Prêt" : `Se prépare… ${autre.pret} %`)
        : `<p>${la ? `Pas encore là.<br>Dis-lui d'ouvrir Bulle :<br>il verra « ${escM(nom || "Ton ami")} t'attend ».` : L.etat === "remplacé" ? "Le salon est ouvert<br>sur un autre écran." : "Je me connecte…"}</p>`}</div>
    <b class="mb-partir${E.ok ? "" : " non"}" style="font-size:${E.texte.length > 8 ? 62 : 90}px">${E.texte}</b>${zoneBulle("mbPartir", Q.partir, E.texte)}`;
}
/* le bouton : « Partir » quand les deux sont prêts ; « Rejoindre » s'il roule déjà */
function etatSalon() {
  const L = AMI.L || {}, o = L.etat === "là" && L.autre, moi = pretMoi() === 100;
  return o && o.roule ? {texte: "Rejoindre", ok: moi, rejoindre: true} : {texte: "Partir", ok: !!(moi && o && o.pret === 100)};
}
function majSalon() {   // redessiné seulement si quelque chose a changé, jamais pendant qu'on écrit son prénom
  const p = $("mbPlanche"); if (!p || MB.ecran !== "duo" || !MENU.ouvert || document.activeElement && document.activeElement.id === "mbNom") return;
  const h = salonBulle(); if (h === MB.salon) return; MB.salon = h; p.innerHTML = h;
  const L = AMI.L, nom = $("mbNom");
  $("mbRetour").onclick = () => { quitterSalon(); MB.ecran = "accueil"; ouvrirMenu(); };
  $("mbPartir").onclick = () => { const E = etatSalon(); if (E.ok) E.rejoindre ? rejoindreAmi() : L.partir(); };
  if (nom) { nom.onchange = () => { const v = nom.value.replace(/[<>&"]/g, "").trim().slice(0, 14); ecrireReglage("bulle_nom", v); L.dire({nom: v}); }; nom.onkeydown = e => { e.stopPropagation(); if (e.key === "Enter") nom.blur(); }; nom.onblur = () => { MB.nomme = false; setTimeout(majSalon, 0); }; }
  else $("mbRenommer").onclick = () => { MB.nomme = true; majSalon(); $("mbNom").focus(); };   // toucher son nom : le corriger
  brancherRepriseBulle(MB.reprise); brancherRelierBulle();
}
