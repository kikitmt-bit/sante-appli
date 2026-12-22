/* ============ l'écran de course : la vitesse, la pente, le cœur et la cadence à gauche, le bilan en bas, le profil à droite ============
   hud() est appelé quatre fois par seconde (jeu.js). Un chiffre n'est écrit que s'il a changé : sur le vélo, récrire le même texte refait
   quand même la mise en page. */
function texte(id, v) { const e = $(id), s = String(v); if (e.textContent !== s) e.textContent = s; }
let majPlanche = null;
function hud() { if (!S.mode) return; if (!majPlanche) majPlanche = creerPlanche(); majPlanche(); }
const coeurVu = () => MONTRE.h && performance.now() - MONTRE.vu < 15000 ? MONTRE.h : null;
const wattsVus = () => BT.appareil && BT.puissance !== null && performance.now() - BT.vu < 4000 ? BT.puissance : S.auto && S.mode === "essai" ? 150 : null;

function creerPlanche() {
  const el = document.createElement("div"); el.id = "planche";
  el.innerHTML = `
    <div class="pv"><b id="pVit"></b> km/h</div>
    <div class="pp"><b id="pPente"></b><div id="pSuite"></div><div id="pEffort"></div></div>
    <div class="pc"><strong id="pBat">♥ <span id="pCoeur"></span> <small>bpm</small></strong>
      <div><b id="pCad"></b> tr/min</div><div id="pRap"></div></div>
    <button class="pt" id="pBilan" type="button" aria-expanded="false" aria-controls="pAutres vTour vTours" aria-label="Détails du tour, puissance et altitude"><span><small>DURÉE</small><b id="pTemps"></b></span>
      <span><small>DISTANCE</small><b id="pKm"></b> km</span><span><small>D+</small><b id="pUp"></b> m</span><b id="pVoir">＋</b></button>
    <div class="po" id="pOutils"></div>
    <div class="pa" id="pAutres"></div>
    <button id="pGraph" aria-label="Changer la portée du profil" type="button">
      <span id="pAmi" hidden><b id="pAmiNom"></b><b id="pAmiEcart"></b></span>
      <span><b id="pPortee"></b><b id="pReste"></b></span>
      <canvas id="pTrace" width="640" height="114"></canvas>
      <progress id="pAvance" value="0" aria-label="Progression dans le tour"></progress></button>`;
  $("c").after(el); document.body.classList.add("planche");
  // les boutons : une rangée d'icônes sans texte (le son et le plein écran sont au menu, les rapports au guidon)
  const icone = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  for (const [id, nom, d] of [["bAuto"], ["bVideo", "Regarder une vidéo", '<rect x="3" y="8" width="18" height="12" rx="2"/><path d="M8 3l4 5 4-5"/>'],
    ["bSignal", "Signaler un défaut du décor", '<path d="M6 21V4h12l-3 4.500 3 4.500H6"/>'], ["bFin", "Finir la sortie", '<rect x="6" y="6" width="12" height="12" rx="1.500" fill="currentColor"/>']]) {
    const b = $(id); $("pOutils").append(b); if (d) { b.innerHTML = icone(d); b.title = nom; b.setAttribute("aria-label", nom); } }

  const N = PISTE.N, Y = PISTE.Y, bas = Math.min(...Y), haut = Math.max(...Y), monte = new Float64Array(N + 1);   // monte : les mètres montés depuis la ligne
  for (let i = 0; i < N; i++) monte[i + 1] = monte[i] + Math.max(0, Y[(i + 1) % N] - Y[i]);
  const cumul = s => { const i = Math.floor(s); return lerp(monte[i], monte[i + 1], s - i); };
  const decimal = x => x.toFixed(2).replace(".", ","), distance = x => x < 1000 ? Math.round(x) + " m" : decimal(x / 1000).replace(/,00$/, "") + " km";
  const pente = s => Math.round(100 * PISTE.PENTE[idx(s)]), signe = n => (n > 0 ? "+" : n < 0 ? "−" : "") + Math.abs(n) + " %";
  const c = $("pTrace").getContext("2d"), encre = "#172a38", rouge = "#ad361b", barre = $("pAvance"); barre.max = LONG;
  let echelle = 0, session, avant, origine, cle;

  // le profil : un seul ruban dessiné d'avance, refait seulement au changement d'échelle
  const ruban = document.createElement("canvas"), py = h => 82 - 68 * (h - bas) / Math.max(1, haut - bas); let largeur = 0;
  function preparer(w) {
    largeur = w; ruban.width = Math.ceil(612 * (1 + LONG / w)) + 2; ruban.height = 86;
    const g = ruban.getContext("2d"); g.beginPath();
    for (let j = 0; j <= ruban.width; j++) { const s = j * w / 612 % LONG, i = Math.floor(s), y = py(lerp(Y[i], Y[(i + 1) % N], s - i)); if (j) g.lineTo(j, y); else g.moveTo(j, y); }
    g.strokeStyle = encre; g.lineWidth = 4; g.lineJoin = "round"; g.stroke();
    g.lineTo(ruban.width, 85); g.lineTo(0, 85); g.closePath(); g.fillStyle = "#98bf91"; g.fill();
  }
  function profil(x) {
    const w = [1000, 2000, LONG][echelle], a = echelle === 2 ? 0 : x, px = d => 14 + 612 * d / w, points = [];
    if (largeur !== w) preparer(w);
    const point = (s, couleur, r) => { for (let d = (s - a + LONG) % LONG; d <= w; d += LONG) points.push([px(d), py(Y[idx(s)]), couleur, r]); };
    if (FANTOME.sG != null) point(FANTOME.sG, "#cfe2ff", 6);
    if (AMI.route && AMI.sA != null && AMI.statut !== "parti") point(AMI.sA, "#286ecd", 9);
    const joueur = px(x - a), y = py(Y[idx(S.s)]), k = [echelle, Math.round(a * 1224 / w), Math.round(joueur * 2), y, ...points].join("/");
    if (k === cle) return; cle = k;
    c.clearRect(0, 0, 640, 114); c.strokeStyle = "#bcae8c"; c.lineWidth = 2; c.setLineDash([4, 5]); c.beginPath();
    for (let i = 1; i < 4; i++) { c.moveTo(px(i * w / 4), 4); c.lineTo(px(i * w / 4), 84); }
    c.stroke(); c.setLineDash([]); c.drawImage(ruban, Math.round(a * 612 / w), 0, 612, 86, 14, 0, 612, 86);
    for (let d = LONG - a; d < w; d += LONG) { c.fillStyle = encre; c.fillRect(px(d) - 1, 7, 2, 78); }   // la ligne
    c.fillStyle = rouge; c.fillRect(joueur - 2, 3, 4, 82); points.push([joueur, y, rouge, 10]);
    for (const [u, v, couleur, r] of points) { c.beginPath(); c.arc(u, v, r, 0, 7); c.fillStyle = couleur; c.fill(); c.strokeStyle = r === 10 ? "#fff6da" : encre; c.lineWidth = 3; c.stroke(); }
    c.fillStyle = encre; c.font = "bold 22px Arial";
    for (let j = 0; j <= 2; j++) { c.textAlign = ["left", "center", "right"][j]; c.fillText(echelle === 2 ? distance(j * w / 2) : j ? "+" + distance(j * w / 2) : "Ici", px(j * w / 2), 110); }
  }
  const details = voir => { document.body.classList.toggle("details", voir); $("pBilan").setAttribute("aria-expanded", String(voir)); texte("pVoir", voir ? "−" : "＋"); };

  function afficher() {
    const mesure = DIAG && DIAG.course, x = S.s, depart = !mesure && !S.lance && S.dist === 0, elan = !mesure && !S.tour, t = Math.floor(S.t), ici = pente(S.s), n = S.tours.length;
    if (session !== S.tours) { details(false); session = S.tours; echelle = depart ? 2 : 0; avant = depart; origine = cumul(PARAMS.has("s") ? +PARAMS.get("s") : LONG - ELAN); }   // une nouvelle sortie
    if (avant && !depart) echelle = 0; avant = depart;
    texte("pVit", (S.vL * 3.6).toFixed(1).replace(".", ","));
    texte("pPente", signe(ici)); texte("pSuite", "À 50 m　" + signe(pente((x + 50) % LONG)));
    texte("pEffort", BT.difficulte < 1 && ici > 0 ? "Jambes " + signe(Math.round(ici * BT.difficulte)) : "");
    const coeur = coeurVu(), cad = cadence(), zone = !JAMBES.actif || cad <= 5 ? "" : cad >= 60 && cad <= 90 ? "ok" : cad < 50 ? "bas" : "";
    if (coeur) texte("pCoeur", coeur); if ($("pBat").hidden === !!coeur) $("pBat").hidden = !coeur;
    texte("pCad", Math.round(cad)); if ($("pCad").dataset.zone !== zone) $("pCad").dataset.zone = zone;
    texte("pRap", JAMBES.actif ? "Rapport " + BT.braquet + "/" + BOITE.n : "");
    texte("pTemps", [Math.floor(t / 3600), Math.floor(t / 60) % 60, t % 60].map(v => String(v).padStart(2, "0")).join(":"));
    texte("pKm", decimal(S.dist / 1000)); texte("pUp", mesure ? "—" : Math.max(0, Math.round(S.tour * monte[N] + cumul(x) - origine)));
    if (document.body.classList.contains("details")) { const w = wattsVus(); texte("pAutres", (w === null ? "" : Math.round(w) + " W　") + "Alt. " + Math.round(ALTITUDE + Y[idx(x)] - bas) + " m"); }
    texte("vLieu", lieuEn(x));
    texte("vTour", S.tour ? "Tour " + S.tour + "  " + chrono(S.t - S.tourT0) : "Élan · " + Math.max(0, Math.round(LONG - x)) + " m");
    texte("vTours", (n ? "Dernier " + chrono(S.tours[n - 1]) : "") + (record ? (n ? " · " : "") + "Record " + chrono(record) : ""));
    texte("pPortee", ["PROFIL · 1 KM", "PROFIL · 2 KM", "TOUR COMPLET"][echelle]);
    texte("pReste", elan ? "Départ dans " + distance(LONG - x) : distance(LONG - x) + " avant la ligne");
    if ($("pAmi").hidden === AMI.route) $("pAmi").hidden = !AMI.route;
    if (AMI.route) { texte("pAmiNom", nomAmi()); texte("pAmiEcart", texteEcartAmi()); }
    const v = elan ? 0 : Math.floor(x); if (barre.value !== v) barre.value = v;
    profil(x);
  }
  $("pGraph").addEventListener("click", () => { echelle = (echelle + 1) % 3; afficher(); });
  $("pBilan").addEventListener("click", () => { details(!document.body.classList.contains("details")); afficher(); });
  for (const id of ["pBilan", "pGraph"]) $(id).addEventListener("keydown", e => { if (e.code === "Space") e.stopPropagation(); });
  return afficher;
}
