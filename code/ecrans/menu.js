/* ============ le menu : une planche de BD fixe ============
   Dessinée pour 1920 x 1080 puis mise à la taille de l'écran : rien ne bouge, aucune 3D, des images toutes faites (menu/), pour laisser toute
   la machine au monde qui se construit derrière (chantier.js). L'accueil : le petit col, ton record, ton fantôme, « Rouler » qui se remplit,
   « Rouler à deux » quand la salle répond, tes sorties, ton coureur. Les Options : options.js. Le salon à deux : salon.js. */
const MENU = {ouvert: false, feuille: null, sur: 0, jet: 0};
const MB = {ecran: AMI.salon ? "duo" : "accueil", reprise: null, charge: 0, photo: false, dossier: DOSSIER_MENU};
const CLE_SORTIES = "bulle_sorties", CLE_PHOTO = "bulle_photo", DESSIN = 11, ENCRE = "#172a38";
const escM = t => String(t === undefined || t === null ? "" : t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
const kmBulle = m => (m / 1000).toFixed(m < 99950 ? 1 : 0).replace(".", ",") + " km";
const ptsBulle = q => q.map(p => p.join(",")).join(" ");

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

/* ---- l'heure : cinq petites vues du même pont, et la vraie heure. La grande image suit tout de suite ; le monde, lui, se rhabille en quelques secondes ---- */
const HEURES = [["brume", "Brume"], ["jour", "Après-midi"], ["soir", "Couchant"], ["nuit", "Nuit"], ["neige", "Neige"], ["dehors", "Vraie heure"]];
const imageBulle = () => MB.dossier + "velo-col-" + AMBIANCE.cle + ".webp";
const heuresBulle = () => `<div class="mb-heures" id="mbHeures" role="radiogroup" aria-label="L'heure et la saison">${HEURES.map(([k, nom], i) => `<button data-heure="${k}" role="radio" aria-label="${k === "dehors" ? "La vraie heure" : AMBIANCES[k].nom}" aria-checked="${AMBIANCE.choix === k}">${k === "dehors"
  ? `<svg viewBox="0 0 116 84" aria-hidden="true"><path d="M0 0h116L0 84z" fill="#8cc9dc"/><path d="M116 0v84H0z" fill="#1f3564"/><circle cx="58" cy="42" r="27" fill="#fffaf0" stroke="${ENCRE}" stroke-width="5"/><path d="M58 25v17l11 8" fill="none" stroke="${ENCRE}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>`
  : `<i style="background-image:url(${MB.dossier}heures.webp);background-position:${i * 25}% 0"></i>`}<span>${nom}</span></button>`).join("")}</div>`;
function choisirHeure(k) {
  changerAmbiance(k); document.querySelectorAll("#mbHeures button").forEach(b => b.setAttribute("aria-checked", b.dataset.heure === k));
  const f = imageBulle(), im = new Image(); im.onload = () => { if (f === imageBulle() && $("mbCol")) $("mbCol").setAttribute("href", f); }; im.src = f;
}

/* ---- le choix du circuit (24/12, Kiki) : chaque circuit est une page, avec son décor ; le premier est à la racine, les autres dans leur dossier.
   Un circuit de plus : une ligne ici, sa vignette dans menu/ (<id>-p.webp, 480 x 270), sa page dans fabriquer.py ---- */
const CIRCUITS = [["velo-col", "Le petit col", ""], ["voie-verte", "La voie verte", "voie-verte/"], ["japon", "Le Japon", "japon/"], ["grece", "L'île grecque", "grece/"]];
const vignetteBulle = id => MB.dossier + id + "-p.webp", circuitDe = id => CIRCUITS.find(c => c[0] === id);
const circuitsBulle = () => `<div class="mb-circuits" id="mbCircuits" role="radiogroup" aria-label="Le circuit">${CIRCUITS.map(([id, nom]) => `<button data-circuit="${id}" role="radio" aria-checked="${id === COL.id}"><i style="background-image:url(${vignetteBulle(id)})"></i><span>${nom}</span></button>`).join("")}</div>`;
function adresseCircuit(id) {   // la même adresse, avec ses réglages (câble, menu du vélo…), sauf le mètre de départ
  const u = new URL((COL.id === CIRCUITS[0][0] ? "./" : "../") + circuitDe(id)[2], location.href), q = new URLSearchParams(location.search); q.delete("s"); u.search = q; return u.href;
}
function choisirCircuit(b) {
  if (!b || b.dataset.circuit === COL.id) return;
  $("mbCircuits").querySelectorAll("button").forEach(x => { x.setAttribute("aria-checked", x === b); x.disabled = true; }); b.querySelector("span").textContent = "J'y vais…";
  location.replace(adresseCircuit(b.dataset.circuit));   // « retour » ramène au Menu perso, pas au circuit d'avant
}
/* ---- l'accueil ---- */
const CASES_BULLE = {
  col: [[40, 104], [1880, 104], [1880, 744], [40, 744]], rouler: [[842, 592], [1182, 592], [1164, 716], [842, 716]], duo: [[1578, 644], [1880, 644], [1880, 744], [1564, 744]],
  sorties: [[40, 766], [1368, 766], [1329, 1044], [40, 1044]], coureur: [[1390, 766], [1880, 766], [1880, 1044], [1351, 1044]]};
function accueilBulle(reprise, attend) {
  const Q = CASES_BULLE, min = Math.max(1, Math.round(COL.m / 7.5 / 60)), duo = AMI.ouverte, la = AMI.attend;   // 7,5 m/s : ton allure habituelle
  const texteDuo = la ? (la.nom || "Ton ami") + (la.roule ? " roule !" : " t'attend !") : "Rouler à deux";
  return `<svg class="mb-fond" width="1920" height="1080" viewBox="0 0 1920 1080" aria-hidden="true">
      ${caseBulle("col", Q.col, dansCase(imageBulle(), Q.col).replace("<image", `<image id="mbCol"`))}${duo ? caseBulle("duo", Q.duo, "", 6, la ? "#ffd43f" : "#fffaf0") : ""}
      ${caseBulle("coureur", Q.coureur, `<polygon points="1340,985 1890,940 1890,1060 1340,1060" fill="#5b5b72"/><image id="mbPhoto" href="${escM(photoBulle())}" x="1612" y="782" width="246" height="252"/>`, 6, "#9fd0d8")}</svg>
    <div class="mb-titre">Bulle B</div>
    <div class="mb-haut"><span id="mbCoeur" hidden><svg width="30" height="28" viewBox="0 0 30 28"><path d="M15 26C4 17 2 12 2 8.500a6.500 6.500 0 0 1 13-2 6.500 6.500 0 0 1 13 2C28 12 26 17 15 26z" fill="#c43d28" stroke="${ENCRE}" stroke-width="3"/></svg><b></b></span>
      ${boutonPlein("mb-bt")}${boutonAlbum()}${!CABLE.voulu && BT_OK ? `<button class="mb-bt" id="mbRelier"></button>` : ""}<button class="mb-bt" id="mRegl">Options</button>${menuPersoVelo ? `<a class="mb-bt" href="intent://menu#Intent;scheme=pathetico-velo;package=com.boqun.aircast;end">Menu perso</a>` : ""}</div>
    <section class="mb-carte"><h1>${COL.nom}</h1><div class="mb-faits"><span>${kmBulle(COL.m)}</span><span>+${COL.d} m</span><span>≈ ${min} min le tour</span></div>${profilBulle(366, 76)}
      <div class="mb-rec"><span>Ton record</span><b>${record ? chrono(record) : "Pas encore"}</b></div>
      <button class="mb-fantome" id="mbFantome" role="switch"><img id="mbPhotoF" src="${escM(photoBulle())}" alt=""><span></span><i></i></button></section>
    ${reprise || attend ? `<div class="mb-avis">${attend ? `<p>Une sortie attend d'être envoyée : recharge la page.</p>` : ""}
      ${reprise ? `<p><b>Sortie interrompue · ${fmt(reprise.t)}</b></p><div><button class="mb-bt on" id="mReprise">La récupérer</button><button class="mb-bt" id="mJeter">L'effacer</button></div>` : ""}</div>` : ""}
    ${circuitsBulle()}${heuresBulle()}
    <button id="mGo"><span class="mb-remplir"><span class="m-plein"></span></span><svg width="352" height="136" viewBox="836 586 352 136" aria-hidden="true"><polygon points="${ptsBulle(Q.rouler)}" fill="none" stroke="${ENCRE}" stroke-width="6" stroke-linejoin="round"/><path d="M886 626v56l46-28z" fill="${ENCRE}"/></svg><b>Rouler</b><small id="mGoTxt"></small></button>
    ${duo ? `<div class="mb-duo" style="font-size:${Math.min(40, Math.round(600 / texteDuo.length))}px">${escM(texteDuo)}</div>${zoneBulle("mbDuo", Q.duo, texteDuo)}` : ""}
    <div id="mbSorties">${sortiesBulle()}</div>
    <h2 class="mb-coureur">Ton coureur</h2><div class="mb-tenue">Tenue et vélo</div><div class="mb-neuf" id="mbNeuf" hidden></div>${zoneBulle("mbCoureur", Q.coureur, "Ton coureur : tenue et vélo")}`;
}

/* ---- tes sorties : GET /api/velo ; la dernière réponse est gardée sur l'appareil ----
   jours = [jour, secondes, mètres, dénivelé, …] ; dernieres = [début, famille, nom, secondes, mètres, dénivelé, circuit] */
const routesBulle = () => ((lireLS(CLE_SORTIES, null) || {}).dernieres || []).filter(x => x[1] === "route");
function quandBulle(iso) {
  const d = new Date(iso.slice(0, 10) + "T12:00"), a = new Date(); a.setHours(12, 0, 0, 0); const n = Math.round((a - d) / 864e5);
  const t = n <= 0 ? "aujourd'hui" : n === 1 ? "hier" : n < 7 ? d.toLocaleDateString("fr-FR", {weekday: "long"}) : d.toLocaleDateString("fr-FR", {day: "numeric", month: "short"});
  return t[0].toUpperCase() + t.slice(1);
}
function sortiesBulle() {
  const D0 = lireLS(CLE_SORTIES, null) || {}, lundi = new Date(); lundi.setDate(lundi.getDate() - (lundi.getDay() + 6) % 7); const k = isoLocal(lundi.getTime()).slice(0, 10);
  const [t, m, d] = (D0.jours || []).filter(j => j[0] >= k).reduce((s, j) => [s[0] + j[1], s[1] + j[2], s[2] + j[3]], [0, 0, 0]), l = routesBulle().slice(0, 4);
  let cases = "", textes = "";
  l.forEach((x, i) => { const g = 330 + i * 248, q = [[g + 18, 786], [g + 246, 786], [g + 228, 906], [g, 906]], c = circuitDe(x[6]);
    cases += caseBulle("s" + i, q, c ? dansCase(vignetteBulle(c[0]), q) : `<path d="M${g} 906v-30l70-38 50 22 60-40 70 46v40z" fill="#d99a4e" stroke="${ENCRE}" stroke-width="4"/>`, 4, "#9fd0d8");
    textes += `<div class="mb-s" style="left:${g + 2}px"><b>${quandBulle(x[0])}</b><span>${escM(c ? c[1] : x[2])}</span><em>${x[4] ? kmBulle(x[4]) + " · " : ""}${Math.max(1, Math.round(x[3] / 60))} min</em></div>`; });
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
    const sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(18.3, 0.9777777777777777, .1, 30), axe = new THREE.Vector3(0, 1, 0), tour = Math.atan2(SOLEIL.x, SOLEIL.z) - .78;   // lui et l'appareil photo tournent ensemble : le soleil est devant lui
    sc.add(new THREE.HemisphereLight(0xE4EEF8, 0x7A7258, .7), e.groupe); e.groupe.rotation.y = tour; cam.position.set(5.7, 1.1, 1.1).applyAxisAngle(axe, tour); cam.lookAt(new THREE.Vector3(0, .84, .06).applyAxisAngle(axe, tour));
    for (let i = 0; i < 20; i++) e.poser(.05, {cadence: 70, vitesse: 3, pente: 0, effort: .4, virage: 0});
    r.render(sc, cam); return r.domElement.toDataURL("image/webp", .85);
  } finally { e.groupe.rotation.y = 0; r.dispose(); if (r.forceContextLoss) r.forceContextLoss(); }   // remis droit : l'ami photographié pour le salon roulait ensuite de travers
}
async function majPhotoBulle() {
  const tenue = JSON.stringify(lireTenue()), p = lireLS(CLE_PHOTO, null);
  if (MB.photo || p && tenue === p.tenue && p.dessin === DESSIN || !p && tenue === "null" || COUREUR.etat !== "pret" || !CHANTIER.pret || !MENU.ouvert || VEST.el) return;
  MB.photo = true; let e = null;
  try {
    const f = tenueBulle(); e = await Coureur.equipage({velo: VeloPop.fabriquer(f.velo, undefined, 2)});
    Figurine.habiller(e, f.corps, 2); eclairerCoureur(e);
    ecrireLS(CLE_PHOTO, {tenue, dessin: DESSIN, image: photoDe(e)});   // DESSIN : à monter d'un cran quand le cycliste ou le vélo change d'allure, la photo gardée se refait
  } catch (err) { console.warn("photo du coureur :", err); ecrireLS(CLE_PHOTO, {tenue, dessin: DESSIN, image: p && p.image || ""}); }   // jamais deux essais pour la même tenue
  if (e) libererApercuBulle(e);
  MB.photo = false;
  if ($("mbPhoto")) $("mbPhoto").setAttribute("href", photoBulle()); majPortraitFantome(); majSalon();
}

/* ---- ce qui change tout seul : le cœur (16/12 : plus de « Vélo non relié », il s'affichait à tort sur le vrai vélo) ---- */
function majCoeurBulle() {
  const c = $("mbCoeur"); if (!c) return;
  const h = MONTRE.h && MONTRE.vu && performance.now() - MONTRE.vu < 12000 ? MONTRE.h : BT.coeur || 0; c.hidden = !h; c.querySelector("b").textContent = h || "";
}
/* (16/12) ailleurs que sur le vélo de Kiki (câble) : relier un home trainer (jeu/tacx.js), puis son nom */
function majRelierBulle() { const b = $("mbRelier"); if (!b) return; b.textContent = BT.appareil ? (BT.nom || "Connexion…") : "Relier mon home trainer"; b.classList.toggle("on", !!BT.appareil); }
setInterval(() => { majCoeurBulle(); majRelierBulle(); majNouveautes(); }, 1000);
function majFantomeBulle() {
  const b = $("mbFantome"); if (!b) return; const oui = FANTOME.choix !== "aucun";
  b.setAttribute("aria-checked", oui); b.querySelector("span").textContent = oui ? "Avec ton fantôme" : "Sans fantôme";
}
function cadrerBulle() {   // toute la planche, jamais coupée, au milieu de l'écran
  const p = $("mbPlanche"); if (!p) return; const k = Math.min(innerWidth / 1920, innerHeight / 1080);
  p.style.transform = `translate(${(innerWidth - 1920 * k) / 2}px, ${(innerHeight - 1080 * k) / 2}px) scale(${k})`;
}

/* ---- ouvrir et fermer ---- */
function ouvrirMenu() {
  if (CHANTIER.menuMs == null) CHANTIER.menuMs = Math.round(performance.now());   // depuis l'ouverture de la page jusqu'au menu (rapport du vélo)
  S.mode = null; S.pause = false; BAIN.value.set(1, 1, 1); majBoutons(); fermerPanneau(); MENU.ouvert = true; MENU.sur = MENU.jet = 0; document.body.classList.add("au-menu");
  const enc = lireLS(ENCOURS, null), reprise = enc && aDuContenu(enc) && enc.capteur && Date.now() - enc.maj < 43200000 ? enc : null, attend = (lireLS(ATTENTE, []) || []).length, el = $("menu");
  if (enc && !reprise) ecrireLS(ENCOURS, null);   // trop vieille, ou faite sans vélo : rien à récupérer
  MB.reprise = reprise;
  if (AMI.route) { AMI.route = false; cacherSecond(AMI); AMI.L.dire({roule: false, pret: pretMoi()}); }   // la sortie est finie : retour au salon, l'ami le sait
  el.innerHTML = `<div id="mbPlanche" class="${MB.ecran}">${MB.ecran === "duo" ? "" : accueilBulle(reprise, attend)}</div><div class="m-voile" id="mVoile" hidden><div class="m-feuille" id="mFeuille"></div></div>`;
  el.hidden = false; cadrerBulle(); quandMonde(() => setTimeout(majPhotoBulle, 600));
  if (MB.ecran === "duo") { MB.salon = ""; entrerSalon(); majSalon(); return; }
  $("mRegl").onclick = ouvrirOptions; $("mbAlbum").onclick = () => ouvrirAlbum(); majBoutonAlbum(); brancherRelierBulle();
  if ($("mbDuo")) $("mbDuo").onclick = () => { MB.ecran = "duo"; ouvrirMenu(); };
  $("mbCoureur").onclick = ouvrirVestiaire;
  $("mbCircuits").onclick = e => choisirCircuit(e.target.closest("button"));
  $("mbHeures").onclick = e => { const b = e.target.closest("button"); if (b) choisirHeure(b.dataset.heure); };
  if (AMBIANCE.choix === "dehors" && ambianceDehors() !== AMBIANCE.cle) choisirHeure("dehors");   // la nuit est tombée pendant la sortie
  $("mbFantome").onclick = () => { choisirFantome(FANTOME.choix === "aucun" ? "record" : "aucun"); majFantomeBulle(); };
  $("mGo").onclick = () => { if (reprise && ++MENU.sur < 2) { $("mGo").querySelector("b").textContent = "Sûr ?"; el.querySelector(".mb-avis").insertAdjacentHTML("beforeend", "<p>Rouler efface la sortie interrompue : touche encore.</p>"); return; } ecrireLS(ENCOURS, null); commencer("vraie"); };
  brancherRepriseBulle(reprise); majFantomeBulle(); majPortraitFantome(); majCoeurBulle(); majRelierBulle(); majMenuDepart(); chargerSorties();
}
function fermerMenu() { MENU.ouvert = false; document.body.classList.remove("au-menu"); const el = $("menu"); el.hidden = true; el.innerHTML = ""; }
/* « Rouler » se remplit pendant que le monde se construit ; pas d'animation du navigateur : sur l'écran du vélo, une barre animée en continu
   ralentissait la construction d'un tiers */
function majMenuDepart() {
  const g = $("mGo"); if (!g || !MENU.ouvert) return; const part = CHANTIER.part, pret = CHANTIER.pret;
  g.querySelector(".m-plein").style.transform = "scaleX(" + (pret ? 1 : part).toFixed(4) + ")"; g.classList.toggle("pret", pret);
  $("mGoTxt").textContent = pret ? "" : (CHANTIER.depart ? "On part bientôt… " : "Je prépare… ") + Math.round(part * 100) + " %";
}
CHANTIER.suivis.push(majMenuDepart);
function brancherRepriseBulle(reprise) {
  if (!reprise) return;
  $("mReprise").onclick = () => { fermerMenu(); ouvrirFin(reprise, true); };
  $("mJeter").onclick = e => { if (++MENU.jet < 2) { e.target.textContent = "Sûr ?"; return; } ecrireLS(ENCOURS, null); ouvrirMenu(); };
}
function brancherRelierBulle() {
  if ($("mbRelier")) $("mbRelier").onclick = async () => { if (!await relierCapteur() && BT.etat !== "Aucun appareil choisi." && MB.ecran === "accueil") ouvrirOptions(); majRelierBulle(); };   // raté : les Options disent pourquoi
  majRelierBulle();
}
addEventListener("resize", () => { if (MENU.ouvert) cadrerBulle(); });
addEventListener("keydown", e => { if (MENU.ouvert && e.key === "Escape" && MENU.feuille) fermerOptions(); });
