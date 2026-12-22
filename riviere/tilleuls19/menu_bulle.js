/* ============ le menu de Bulle (16/12, d'après la maquette validée par Kiki) ============
   Une planche de BD fixe, dessinée pour 1920 x 1080 puis mise à la taille de l'écran : rien ne bouge, aucune 3D, des images toutes faites (dossier
   menu/ à côté de la page), pour laisser toute la machine au circuit qui se construit derrière (CHANTIER de jeu.js).
   L'accueil : le circuit choisi (record, fantôme, « Rouler » qui se remplit), un autre circuit, « Tous les circuits », tes sorties, ton coureur.
   Un circuit de plus = une ligne dans CIRCUITS_BULLE et deux images à son nom dans menu/ ; les mondes et les filtres n'apparaissent que
   lorsqu'ils servent. Ouvert par menu.js (ouvrirMenu) seulement sur la page de Bulle : Pathetico garde son menu. */
const CIRCUITS_BULLE = [
  {id: "velo-col", nom: "Le petit col", m: 1552, d: 54, monde: "Auvergne", hash: ""},
  {id: "velo-paysages", nom: "Les huit paysages", m: 6400, d: 60, monde: "Auvergne", hash: "huit-paysages"}, // @paysages-pc
];
const MB = {ecran: AMI.salon ? "duo" : "accueil", reprise: null, monde: null, relief: null, charge: 0, photo: false, dossier: PARAMS.get("menu_img") || "./menu/"};
const CLE_SORTIES = "bulle_sorties", CLE_PHOTO = "bulle_photo";
const circuitBulle = id => CIRCUITS_BULLE.find(c => c.id === id);
const imageBulle = (c, petite) => MB.dossier + c.id + (petite ? "-p" : "") + ".webp";
const kmBulle = m => (m / 1000).toFixed(m < 99950 ? 1 : 0).replace(".", ",") + " km";
const reliefBulle = c => { const p = c.d / c.m * 1000; return p < 8 ? "Plat" : p < 25 ? "Vallonné" : "Montagne"; };   // mètres montés par kilomètre
const ptsBulle = q => q.map(p => p.join(",")).join(" ");
const ENCRE = "#172a38", CREME = "#fff6da";

/* une case de BD : ce qu'il y a dedans, coupé par la case, puis le trait d'encre par-dessus */
function caseBulle(id, q, dedans, trait = 6, fond = "none") {
  const p = ptsBulle(q);
  return `<clipPath id="mb-${id}"><polygon points="${p}"/></clipPath><g clip-path="url(#mb-${id})"><polygon points="${p}" fill="${fond}"/>${dedans}</g><polygon points="${p}" fill="none" stroke="${ENCRE}" stroke-width="${trait}" stroke-linejoin="round"/>`;
}
const dansCase = (f, q) => { const x = q.map(p => p[0]), y = q.map(p => p[1]), a = Math.min(...x), b = Math.min(...y);
  return `<image href="${escM(f)}" x="${a}" y="${b}" width="${Math.max(...x) - a}" height="${Math.max(...y) - b}" preserveAspectRatio="xMidYMid slice"/>`; };
/* la case entière se touche, à sa forme */
function zoneBulle(id, q, nom) {
  const x = q.map(p => p[0]), y = q.map(p => p[1]), a = Math.min(...x), b = Math.min(...y), l = Math.max(...x) - a, h = Math.max(...y) - b;
  return `<button class="mb-zone" id="${id}" aria-label="${escM(nom)}" style="left:${a}px;top:${b}px;width:${l}px;height:${h}px;clip-path:polygon(${q.map(p => `${p[0] - a}px ${p[1] - b}px`).join(",")})"></button>`;
}
function profilBulle(l, h) {   // l'altitude le long du tour, son sommet et son drapeau
  const N = PISTE.N, n = 60, y = Array.from({length: n + 1}, (_, i) => PISTE.Y[Math.min(N - 1, Math.round(i * (N - 1) / n))]), bas = Math.min(...y), haut = Math.max(...y);
  const q = y.map((v, i) => [Math.round(i * l / n), Math.round(h - (v - bas) / Math.max(8, haut - bas) * (h - 12))]), [x, z] = q.reduce((m, p) => p[1] < m[1] ? p : m);
  return `<svg class="mb-profil" width="${l}" height="${h + 30}" viewBox="0 -30 ${l} ${h + 30}"><polygon points="0,${h} ${ptsBulle(q)} ${l},${h}" fill="#d99a4e"/><polyline points="${ptsBulle(q)}" fill="none" stroke="${ENCRE}" stroke-width="4" stroke-linejoin="round"/>
    <path d="M${x} ${z}v-28" stroke="${ENCRE}" stroke-width="4"/><path d="M${x} ${z - 28}l24 7-24 8z" fill="#c43d28" stroke="${ENCRE}" stroke-width="3" stroke-linejoin="round"/></svg>`;
}

/* ---- l'accueil ---- */
const CASES_BULLE = {
  choisi: [[40, 104], [1302, 104], [1212, 744], [40, 744]], autre: [[1324, 104], [1880, 104], [1880, 622], [1251, 622]], tous: [[1248, 644], [1880, 644], [1880, 744], [1234, 744]],
  tous2: [[1248, 644], [1556, 644], [1542, 744], [1234, 744]], duo: [[1578, 644], [1880, 644], [1880, 744], [1564, 744]],   // (16/12) « Rouler à deux », dès que la salle répond (ami.js)
  sorties: [[40, 766], [1368, 766], [1329, 1044], [40, 1044]], coureur: [[1390, 766], [1880, 766], [1880, 1044], [1351, 1044]], rouler: [[842, 592], [1182, 592], [1164, 716], [842, 716]]};

function accueilBulle(reprise, attend) {
  const Q = CASES_BULLE, ici = circuitBulle(NIVEAU.id) || CIRCUITS_BULLE[0], vu = derniersCircuits().find(id => id !== ici.id), autre = circuitBulle(vu) || CIRCUITS_BULLE.find(c => c !== ici);
  MB.autre = autre;
  const r = recordDe(ici.id), min = Math.max(1, Math.round(TOUR_VRAI / vitesseHabituelle() / 60)), perdu = location.hash === "#retour-pc", duo = AMI.ouverte, la = AMI.attend, qTous = duo ? Q.tous2 : Q.tous;
  const texteDuo = la ? (la.nom || "Ton ami") + (la.roule ? " roule !" : " t'attend !") : "Rouler à deux";
  return `<svg class="mb-fond" width="1920" height="1080" viewBox="0 0 1920 1080" aria-hidden="true">
      ${caseBulle("choisi", Q.choisi, dansCase(imageBulle(ici), Q.choisi))}
      ${autre ? caseBulle("autre", Q.autre, dansCase(imageBulle(autre), Q.autre)) : ""}
      ${caseBulle("tous", qTous, "", 6, ENCRE)}${duo ? caseBulle("duo", Q.duo, "", 6, la ? "#ffd43f" : "#fffaf0") : `<path d="M1820 675l20 19-20 19" fill="none" stroke="${CREME}" stroke-width="7"/>`}
      ${caseBulle("coureur", Q.coureur, `<polygon points="1340,985 1890,940 1890,1060 1340,1060" fill="#5b5b72"/><image id="mbPhoto" href="${escM(photoBulle())}" x="1612" y="782" width="246" height="252"/>`, 6, "#9fd0d8")}</svg>
    <div class="mb-titre">Bulle B</div>
    <div class="mb-haut"><span id="mbCoeur" hidden><svg width="30" height="28" viewBox="0 0 30 28"><path d="M15 26C4 17 2 12 2 8.500a6.500 6.500 0 0 1 13-2 6.500 6.500 0 0 1 13 2C28 12 26 17 15 26z" fill="#c43d28" stroke="${ENCRE}" stroke-width="3"/></svg><b></b></span>
      ${boutonPlein("mb-bt")}${!CABLE.voulu && BT_OK ? `<button class="mb-bt" id="mbRelier"></button>` : ""}<button class="mb-bt" id="mRegl">Options</button>${menuPersoVelo ? `<a class="mb-bt m-menu-perso" href="intent://menu#Intent;scheme=pathetico-velo;package=com.boqun.aircast;end">Menu perso</a>` : ""}</div>
    <section class="mb-carte"><h1 style="font-size:${Math.min(78, Math.round(890 / ici.nom.length))}px">${escM(ici.nom)}</h1><div class="mb-faits"><span>${kmBulle(ici.m)}</span><span>+${ici.d} m</span><span>≈ ${min} min le tour</span></div>${profilBulle(366, 76)}
      <div class="mb-rec"><span>Ton record</span><b>${r ? chrono(r) : "Pas encore"}</b></div>
      <button class="mb-fantome" id="mbFantome" role="switch"><img id="mbPhotoF" src="${escM(photoBulle())}" alt=""><span></span><i></i></button></section>
    ${reprise || attend || perdu ? `<div class="mb-avis">${perdu ? `<p>« Les huit paysages » ne s'est pas chargé. Réessaie, ou roule ici.</p>` : ""}${attend ? `<p>Une sortie attend d'être envoyée : recharge la page.</p>` : ""}
      ${reprise ? `<p><b>Sortie interrompue · ${fmt(reprise.t)}</b></p><div><button class="mb-bt on" id="mReprise">La récupérer</button><button class="mb-bt" id="mJeter">L'effacer</button></div>` : ""}</div>` : ""}
    <button id="mGo"><span class="mb-remplir"><span class="m-plein"></span></span><svg width="352" height="136" viewBox="836 586 352 136" aria-hidden="true"><polygon points="${ptsBulle(Q.rouler)}" fill="none" stroke="${ENCRE}" stroke-width="6" stroke-linejoin="round"/><path d="M886 626v56l46-28z" fill="${ENCRE}"/></svg><b>Rouler</b><small id="mGoTxt"></small></button>
    ${autre ? `<div class="mb-nom"><h2>${escM(autre.nom)}</h2><p><span>${kmBulle(autre.m)}</span><span>+${autre.d} m</span></p></div>${zoneBulle("mbAutre", Q.autre, autre.nom)}` : ""}
    <div class="mb-tous${duo ? " petit" : ""}">Tous les circuits</div>${zoneBulle("mbTous", qTous, "Tous les circuits")}
    ${duo ? `<div class="mb-tous petit mb-duo" style="font-size:${Math.min(40, Math.round(600 / texteDuo.length))}px">${escM(texteDuo)}</div>${zoneBulle("mbDuo", Q.duo, texteDuo)}` : ""}
    <div id="mbSorties">${sortiesBulle()}</div>
    <h2 class="mb-coureur">Ton coureur</h2><div class="mb-tenue">Tenue et vélo</div>${zoneBulle("mbCoureur", Q.coureur, "Ton coureur : tenue et vélo")}`;
}

/* ---- tous les circuits ---- */
function listeBulle() {
  const mondes = [...new Set(CIRCUITS_BULLE.map(c => c.monde))], reliefs = ["Plat", "Vallonné", "Montagne"].filter(r => CIRCUITS_BULLE.some(c => reliefBulle(c) === r));
  const l = CIRCUITS_BULLE.filter(c => (!MB.monde || c.monde === MB.monde) && (!MB.relief || reliefBulle(c) === MB.relief)), bande = mondes.length > 1, larg = (1840 - 22 * (mondes.length - 1)) / mondes.length;
  const tuile = i => { const x = 40 + i * (larg + 22), d = i ? 24 : 0, f = i < mondes.length - 1 ? 24 : 0; return [[x + d, 108], [x + larg + f, 108], [x + larg, 290], [x, 290]]; };
  return `<button class="mb-bt mb-retour" id="mbRetour">${FLECHE_RETOUR}Retour</button><div class="mb-titre2">Tous les circuits</div>
    ${CIRCUITS_BULLE.length > 8 && reliefs.length > 1 ? `<div class="mb-haut mb-filtres">${[null, ...reliefs].map(r => `<button class="mb-bt${MB.relief === r ? " on" : ""}" data-relief="${r || ""}">${r || "Tous"}</button>`).join("")}</div>` : ""}
    ${bande ? `<svg class="mb-fond" width="1920" height="1080" viewBox="0 0 1920 1080" aria-hidden="true">${mondes.map((m, i) => caseBulle("monde" + i, tuile(i), dansCase(imageBulle(CIRCUITS_BULLE.find(c => c.monde === m), true), tuile(i)))).join("")}</svg>
      ${mondes.map((m, i) => `<div class="mb-monde${MB.monde === m ? " on" : ""}" style="left:${tuile(i)[3][0] + 14}px">${escM(m)}<small>${CIRCUITS_BULLE.filter(c => c.monde === m).length}</small></div>${zoneBulle("mbMonde" + i, tuile(i), m)}`).join("")}` : ""}
    <div class="mb-grille n${l.length < 3 ? 2 : l.length < 7 ? 3 : 4}" style="top:${bande ? 312 : 108}px">${l.map(c => { const r = recordDe(c.id);
      return `<button class="mb-niv${c.id === NIVEAU.id ? " on" : ""}" data-niv="${c.id}"><img src="${escM(imageBulle(c, l.length > 6))}" alt="" loading="lazy"><b>${escM(c.nom)}</b><span><em>${kmBulle(c.m)} · +${c.d} m</em><i>${r ? "Record " + chrono(r) : "Pas encore de record"}</i></span></button>`; }).join("") || "<p>Aucun circuit comme ça dans ce monde pour l'instant.</p>"}</div>`;
}

/* ---- rouler à deux : le salon (croquis validé le 16/12) ; ce qui s'y passe : ami.js ---- */
const FLECHE_RETOUR = `<svg width="18" height="28"><path d="M15 3L4 14l11 11" fill="none" stroke="${ENCRE}" stroke-width="5"/></svg>`;
function salonBulle() {
  const Q = {c: [[40, 104], [1880, 104], [1880, 430], [40, 430]], a: [[40, 452], [994, 452], [934, 1044], [40, 1044]], b: [[1016, 452], [1880, 452], [1880, 1044], [956, 1044]], partir: [[742, 874], [1192, 874], [1166, 1018], [742, 1018]]};
  const L = AMI.L || {}, ici = circuitBulle(NIVEAU.id) || CIRCUITS_BULLE[0], autre = L.autre, la = L.etat === "là", E = etatSalon(), p = pretMoi(), nom = nomMoi();
  const cav = (f, x, plus = "") => `<image href="${escM(f)}" x="${x}" y="490" width="500" height="511" ${plus}/>`;
  const etiquette = (pret, texte) => `<div class="mb-pret${pret ? " ok" : ""}">${texte}</div>`;
  return `<svg class="mb-fond" width="1920" height="1080" viewBox="0 0 1920 1080" aria-hidden="true">
      ${caseBulle("c", Q.c, `<image href="${escM(imageBulle(ici))}" x="40" y="-330" width="1840" height="1000" preserveAspectRatio="xMidYMid slice"/>`)}
      ${caseBulle("a", Q.a, `<polygon points="0,930 1000,880 1000,1060 0,1060" fill="#5b5b72"/>${cav(photoBulle(), 236)}`, 6, "#9fd0d8")}
      ${caseBulle("b", Q.b, `<polygon points="940,880 1890,930 1890,1060 940,1060" fill="${autre ? "#5b5b72" : "#2b4353"}"/>${autre && AMI.photo ? cav(AMI.photo, 1350) : cav(MB.dossier + "coureur.webp", 1350, 'style="filter:brightness(0)" opacity=".28"')}`, 6, autre ? "#f2c9a0" : "#3d5666")}
      <polygon points="${ptsBulle(Q.partir)}" fill="${E.ok ? "#ffd43f" : "#fff0b8"}" stroke="${ENCRE}" stroke-width="6" stroke-linejoin="round"/><path d="M800 914v64l54-32z" fill="${ENCRE}"${E.ok ? "" : ` opacity=".35"`}/></svg>
    <button class="mb-bt mb-retour" id="mbRetour">${FLECHE_RETOUR}Retour</button><div class="mb-titre2">Rouler à deux</div>
    <div class="mb-haut">${!CABLE.voulu && BT_OK ? `<button class="mb-bt" id="mbRelier"></button>` : ""}</div>
    <div class="mb-nom mb-salon-c"><h2>${escM(ici.nom)}</h2><p><span>${kmBulle(ici.m)}</span><span>+${ici.d} m</span></p></div><button class="mb-bt mb-changer" id="mbChanger">Changer de circuit</button>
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
  $("mbChanger").onclick = () => { MB.ecran = "circuits"; MB.monde = MB.relief = null; ouvrirMenu(); };
  $("mbPartir").onclick = () => { const E = etatSalon(); if (E.ok) E.rejoindre ? rejoindreAmi() : L.partir(); };
  if (nom) { nom.onchange = () => { const v = nom.value.replace(/[<>&"]/g, "").trim().slice(0, 14); ecrireReglage("bulle_nom", v); L.dire({nom: v}); }; nom.onkeydown = e => { e.stopPropagation(); if (e.key === "Enter") nom.blur(); }; nom.onblur = () => { MB.nomme = false; setTimeout(majSalon, 0); }; }
  else $("mbRenommer").onclick = () => { MB.nomme = true; majSalon(); $("mbNom").focus(); };   // toucher son nom : le corriger
  brancherRepriseBulle(MB.reprise); brancherRelierBulle();
}

/* ---- tes sorties : GET /api/velo (les mêmes chiffres que l'accueil du Menu perso) ; la dernière réponse est gardée sur l'appareil ----
   jours = [jour, secondes, mètres, dénivelé, …] ; dernieres = [début, famille, nom, secondes, mètres, dénivelé, circuit] (le circuit seulement
   si le serveur le donne : sans lui, la sortie a son nom et un dessin neutre, jamais l'image d'un autre circuit) */
const routesBulle = () => ((lireLS(CLE_SORTIES, null) || {}).dernieres || []).filter(x => x[1] === "route");
const derniersCircuits = () => routesBulle().map(x => x[6]).filter(circuitBulle);
function quandBulle(iso) {
  const d = new Date(iso.slice(0, 10) + "T12:00"), a = new Date(); a.setHours(12, 0, 0, 0); const n = Math.round((a - d) / 864e5);
  const t = n <= 0 ? "aujourd'hui" : n === 1 ? "hier" : n < 7 ? d.toLocaleDateString("fr-FR", {weekday: "long"}) : d.toLocaleDateString("fr-FR", {day: "numeric", month: "short"});
  return t[0].toUpperCase() + t.slice(1);
}
function sortiesBulle() {
  const D0 = lireLS(CLE_SORTIES, null) || {}, lundi = new Date(); lundi.setDate(lundi.getDate() - (lundi.getDay() + 6) % 7); const k = isoLocal(lundi.getTime()).slice(0, 10);
  const [t, m, d] = (D0.jours || []).filter(j => j[0] >= k).reduce((s, j) => [s[0] + j[1], s[1] + j[2], s[2] + j[3]], [0, 0, 0]), l = routesBulle().slice(0, 4);
  let cases = "", textes = "";
  l.forEach((x, i) => { const g = 330 + i * 248, q = [[g + 18, 786], [g + 246, 786], [g + 228, 906], [g, 906]], c = circuitBulle(x[6]);
    cases += caseBulle("s" + i, q, c ? dansCase(imageBulle(c, true), q) : `<path d="M${g} 906v-30l70-38 50 22 60-40 70 46v40z" fill="#d99a4e" stroke="${ENCRE}" stroke-width="4"/>`, 4, "#9fd0d8");
    textes += `<div class="mb-s" style="left:${g + 2}px"><b>${quandBulle(x[0])}</b><span>${escM(c ? c.nom : x[2])}</span><em>${x[4] ? kmBulle(x[4]) + " · " : ""}${Math.max(1, Math.round(x[3] / 60))} min</em></div>`; });
  return `<svg class="mb-fond" width="1920" height="1080" viewBox="0 0 1920 1080" aria-hidden="true">${caseBulle("sorties", CASES_BULLE.sorties, "", 6, "#fffaf0")}${cases}</svg>${textes}
    <div class="mb-semaine"><h2>Tes sorties</h2>${!D0.v ? "</div>" : `<p>Cette semaine</p><strong>${!m ? "0 km" : m < 9950 ? kmBulle(m) : Math.round(m / 1000) + " km"}</strong><b>+${Math.round(d)} m · ${Math.round(t / 60)} min</b></div>`}${l.length ? "" : `<div class="mb-vide">${D0.v ? "Ta prochaine sortie s'affichera ici." : D.api && !D.horsLigne ? "Je vais chercher tes sorties…" : "Tes sorties s'afficheront ici une fois en ligne."}</div>`}`;
}
async function chargerSorties() {
  if (!D.api || !D.inscrit) return;
  const n = ++MB.charge;
  try {
    const r = await fetch("/api/velo", {cache: "no-store"}), o = r.ok ? await r.json() : null;
    if (!o || !Array.isArray(o.dernieres) || n !== MB.charge) return;
    ecrireLS(CLE_SORTIES, o);
  } catch (e) { return; }   // hors ligne : celles de la dernière fois restent affichées
  const el = $("mbSorties"); if (el) el.innerHTML = sortiesBulle();
}

/* ---- la photo du coureur : prise une seule fois par tenue, quand le monde est prêt et que le menu attend, puis gardée sur l'appareil ---- */
const photoBulle = () => { const p = lireLS(CLE_PHOTO, null); return p && p.image || MB.dossier + "coureur.webp"; };
function photoDe(e) {
  const r = new THREE.WebGLRenderer({antialias: true, alpha: true, preserveDrawingBuffer: true});
  try {
    r.setSize(440, 450, false); r.setClearColor(0, 0);
    const sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(17.5, 440 / 450, .1, 30);
    sc.add(new THREE.HemisphereLight(0xE4EEF8, 0x7A7258, .7), e.groupe); cam.position.set(5.7, 1.1, 1.1); cam.lookAt(0, .82, .02);
    for (let i = 0; i < 20; i++) e.poser(.05, {cadence: 70, vitesse: 7, pente: 0, effort: .4, virage: 0});
    r.render(sc, cam); return r.domElement.toDataURL("image/webp", .85);
  } finally { r.dispose(); if (r.forceContextLoss) r.forceContextLoss(); }
}
async function majPhotoBulle() {
  const tenue = JSON.stringify(lireReglage(CLE_TENUE_BULLE, null)), p = lireLS(CLE_PHOTO, null);
  if (MB.photo || tenue === (p ? p.tenue : "null") || COUREUR.etat !== "pret" || !CHANTIER.pret || !MENU.ouvert || VEST.el) return;
  MB.photo = true; let e = null;
  try {
    const f = tenueBulle(); e = await Coureur.equipage({coureur: "grimpeur", velo: VeloPop.fabriquer(f.velo), habits: false});
    Figurine.habiller(e, f.corps); eclairerCoureur(e);
    ecrireLS(CLE_PHOTO, {tenue, image: photoDe(e)});
  } catch (err) { console.warn("photo du coureur :", err); ecrireLS(CLE_PHOTO, {tenue, image: p && p.image || ""}); }   // jamais deux essais pour la même tenue
  if (e) libererApercuBulle(e);
  MB.photo = false;
  if ($("mbPhoto")) $("mbPhoto").setAttribute("href", photoBulle()); if ($("mbPhotoF")) $("mbPhotoF").src = photoBulle(); majSalon();
}

/* ---- ce qui change tout seul : le cœur (16/12 : plus de « Vélo non relié », il s'affichait à tort sur le vrai vélo) ---- */
function majCoeurBulle() {
  const c = $("mbCoeur"); if (!c) return;
  const h = MONTRE.h && MONTRE.vu && performance.now() - MONTRE.vu < 12000 ? MONTRE.h : BT.coeur || 0; c.hidden = !h; c.querySelector("b").textContent = h || "";
}
/* (16/12) ailleurs que sur le vélo de Kiki (câble) : relier un home trainer (jeu/tacx.js), puis son nom */
function majRelierBulle() { const b = $("mbRelier"); if (!b) return; b.textContent = BT.appareil ? (BT.nom || "Connexion…") : "Relier mon home trainer"; b.classList.toggle("on", !!BT.appareil); }
setInterval(() => { majCoeurBulle(); majRelierBulle(); }, 1000);
function majFantomeBulle() {
  const b = $("mbFantome"); if (!b) return; const oui = FANTOME.choix !== "aucun";
  b.setAttribute("aria-checked", oui); b.querySelector("span").textContent = oui ? "Avec ton fantôme" : "Sans fantôme";
}
function cadrerBulle() {   // toute la planche, jamais coupée, au milieu de l'écran
  const p = $("mbPlanche"); if (!p) return; const k = Math.min(innerWidth / 1920, innerHeight / 1080);
  p.style.transform = `translate(${(innerWidth - 1920 * k) / 2}px, ${(innerHeight - 1080 * k) / 2}px) scale(${k})`;
}

function ouvrirMenuBulle(el, reprise, attend) {
  el.classList.add("bulle"); MENU.sur = MENU.jet = 0; MB.reprise = reprise;
  if (AMI.route) { AMI.route = false; cacherAmi(); AMI.L.dire({roule: false, pret: pretMoi()}); }   // la sortie est finie : retour au salon, l'ami le sait
  el.innerHTML = `<div id="mbPlanche" class="${MB.ecran}">${MB.ecran === "duo" ? "" : MB.ecran === "accueil" ? accueilBulle(reprise, attend) : listeBulle()}</div><div class="m-voile" id="mVoile" hidden><div class="m-feuille" id="mFeuille"></div></div>`;
  el.hidden = false; cadrerBulle();
  const aller = (ecran, o = {}) => { Object.assign(MB, {ecran}, o); ouvrirMenu(); };
  if (MB.ecran === "duo") { MB.salon = ""; entrerSalon(); majSalon(); quandMonde(() => setTimeout(majPhotoBulle, 600)); return; }
  const maison = AMI.salon ? "duo" : "accueil";
  const choisir = id => { if (id === NIVEAU.id) return aller(maison);
    if (AMI.salon && AMI.L.dire({circuit: id, pret: 0})) { el.classList.add("attend"); return; }   // la salle le dit aux deux pages, chacune repart avec lui (ami.js)
    el.classList.add("attend"); changerBulle(circuitBulle(id)); };
  if (MB.ecran !== "accueil") {
    $("mbRetour").onclick = () => aller(maison);
    el.querySelectorAll("[data-relief]").forEach(b => b.onclick = () => aller("circuits", {relief: b.dataset.relief || null}));
    [...new Set(CIRCUITS_BULLE.map(c => c.monde))].forEach((m, i) => { const b = $("mbMonde" + i); if (b) b.onclick = () => aller("circuits", {monde: MB.monde === m ? null : m}); });
    el.querySelectorAll("[data-niv]").forEach(b => b.onclick = () => choisir(b.dataset.niv));
    return;
  }
  $("mRegl").onclick = () => ouvrirFeuille("reglages");
  brancherRelierBulle();
  if ($("mbDuo")) $("mbDuo").onclick = () => aller("duo");
  $("mbTous").onclick = () => aller("circuits", {monde: null, relief: null});
  $("mbCoureur").onclick = () => ouvrirFeuille("compagnon");
  if ($("mbAutre")) $("mbAutre").onclick = () => choisir(MB.autre.id);
  $("mbFantome").onclick = () => { choisirFantome(FANTOME.choix === "aucun" ? "record" : "aucun"); majFantomeBulle(); };
  $("mGo").onclick = () => { if (reprise && ++MENU.sur < 2) { $("mGo").querySelector("b").textContent = "Sûr ?"; el.querySelector(".mb-avis").insertAdjacentHTML("beforeend", "<p>Rouler efface la sortie interrompue : touche encore.</p>"); return; } ecrireLS(ENCOURS, null); commencer("vraie"); };
  brancherRepriseBulle(reprise);
  PAYSAGES.menu(el); // @paysages-pc
  majFantomeBulle(); majCoeurBulle(); majRelierBulle(); majMenuDepart(); chargerSorties(); quandMonde(() => setTimeout(majPhotoBulle, 600));
}
function brancherRepriseBulle(reprise) {
  if (!reprise) return;
  $("mReprise").onclick = () => { fermerMenu(); ouvrirFin(reprise, true); };
  $("mJeter").onclick = e => { if (++MENU.jet < 2) { e.target.textContent = "Sûr ?"; return; } ecrireLS(ENCOURS, null); ouvrirMenu(); };
}
function brancherRelierBulle() {
  if ($("mbRelier")) $("mbRelier").onclick = async () => { if (!await relierCapteur() && BT.etat !== "Aucun appareil choisi." && MB.ecran === "accueil") ouvrirFeuille("reglages"); majRelierBulle(); };   // raté : les Options disent pourquoi
  majRelierBulle();
}
function changerBulle(c) {   // la page repart avec l'autre circuit : le menu revient tout de suite, son monde se construit derrière
  const u = new URL(location.href); u.hash = c.hash;
  PAYSAGES.api?.fermer(); // @paysages-pc
  history.replaceState(null, "", u); location.reload();
}
