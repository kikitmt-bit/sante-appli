/* ============ l'écran de course : ce que tu fais en bas à gauche, ce que fait la route en bas à droite, la balade et qui t'entoure en haut ============
   (2/01, maquette validée par Kiki : les chiffres près du vélo, le paysage libre au-dessus.) hud() est appelé quatre fois par seconde (jeu.js).
   Rien n'est écrit que ce qui a changé : sur le vélo, récrire le même texte refait quand même la mise en page. Le rapport suit tout de suite ; la puissance, la cadence et la
   vitesse, deux fois par seconde ; la route, tous les 6 mètres. Le profil est un ruban dessiné d'avance : avancer, c'est en recopier un bout. SIMPLE : ce petit dessin se fait
   par le processeur, dans la couche de son cadre ; confié à la carte graphique, il en prenait une de plus. */
function texte(id, v) { const e = $(id), s = String(v); if (e.textContent !== s) e.textContent = s; }
let majPlanche = null;
function hud() { if (!S.mode) return; if (!majPlanche) majPlanche = creerPlanche(); majPlanche(); }
const coeurVu = () => MONTRE.h && performance.now() - MONTRE.vu < 15000 ? MONTRE.h : null;
const wattsVus = () => (BT.appareil || veloParCable()) && BT.puissance !== null && performance.now() - BT.vu < 4000 ? BT.puissance : S.auto && S.mode === "essai" ? 150 : null;

const FIN = {m: LONG, boucle: true, mot: "la ligne"};   // où finit le parcours : une boucle, ou une arrivée (remplacé par fabriquer.py)
const TEINTES_PENTE = [[-2, "#8cc4de"], [2, "#a8cf9c"], [5, "#ffd43f"], [8, "#f7a23c"], [99, "#e5623f"]], teintePente = p => TEINTES_PENTE.find(t => p < t[0])[1];   // p : en %

function creerPlanche() {
  const N = PISTE.N, Y = PISTE.Y, F = FIN.m, lieu = m => FIN.boucle ? ((Math.floor(m) % N) + N) % N : clamp(Math.floor(m), 0, F), monte = new Float64Array(N + 1);   // monte : les mètres montés depuis la ligne
  for (let i = 0; i < N; i++) monte[i + 1] = monte[i] + Math.max(0, Y[(i + 1) % N] - Y[i]);
  const cumul = s => { const i = Math.floor(s); return lerp(monte[i], monte[i + 1], s - i); }, moyenne = m => { let t = 0; for (let k = -25; k <= 25; k += 5) t += PISTE.PENTE[lieu(m + k)]; return 100 * t / 11; };
  const distance = m => m < 1000 ? Math.round(m / 10) * 10 + " m" : (m / 1000).toFixed(1).replace(".", ",") + " km", signe = n => (n < 0 ? "−" : "") + Math.abs(n);
  const E = $("planche"), G = $("pGraph"), toile = $("pTrace"), SIMPLE = {alpha: false, willReadFrequently: true}, c = toile.getContext("2d", SIMPLE), k = clamp(innerWidth * (devicePixelRatio || 1) / 1920, .6, 2), W = toile.width = Math.round(334 * k), H = toile.height = Math.round(84 * k);
  let tout = false, session, avant, origine, cle, plat = null, nuit = null, pas = 0, jauge = -1, avance = -1;

  /* le ruban : tout le parcours à l'échelle voulue (w : les mètres dans la largeur du cadre), la route colorée par sa pente */
  const ruban = document.createElement("canvas"), R = {w: 0, ech: 1, haut: 0};
  function preparer(w) {
    let bas = 1e9, haut = -1e9, ecart = 25; for (let i = 0; i < F; i++) { bas = Math.min(bas, Y[i]); haut = Math.max(haut, Y[i]); }
    if (w < F) for (let a = 0; a < F; a += 50) { let b = 1e9, h = -1e9; for (let m = 0; m <= w; m += 10) { const y = Y[lieu(a + m)]; b = Math.min(b, y); h = Math.max(h, y); } ecart = Math.max(ecart, h - b); } else ecart = Math.max(ecart, haut - bas);
    Object.assign(R, {w, haut, ech: (H - 12 * k) / ecart}); ruban.width = Math.ceil(W * (1 + (w < F ? F / w : 0))) + 2; ruban.height = Math.ceil((haut - bas) * R.ech) + 2 * H;
    const g = ruban.getContext("2d", SIMPLE), nuit = E.classList.contains("nuit"), y = m => H + (haut - Y[lieu(m)]) * R.ech; g.fillStyle = nuit ? "#1b2c39" : "#fff6da"; g.fillRect(0, 0, ruban.width, ruban.height);
    for (let j = 0; j < ruban.width; j++) { g.fillStyle = teintePente(moyenne(j * w / W)); g.fillRect(j, y(j * w / W), 1, ruban.height); }
    g.beginPath(); for (let j = 0; j < ruban.width; j++) g.lineTo(j, y(j * w / W)); g.strokeStyle = nuit ? "#fff6da" : "#172a38"; g.lineWidth = 4 * k; g.lineJoin = "round"; g.stroke();
  }
  function profil(x) {
    const w = tout ? F : 1000, a = tout ? 0 : x; if (R.w !== w) preparer(w);
    let bas = 1e9; for (let m = 0; m <= w; m += 5) bas = Math.min(bas, Y[lieu(a + m)]);
    const encre = E.classList.contains("nuit") ? "#fff6da" : "#172a38", trait = (m, l) => { c.fillStyle = encre; c.fillRect(Math.round(m * W / w) - l / 2, 0, l, H); };
    c.drawImage(ruban, Math.round(a * W / w), Math.round(H + (R.haut - bas) * R.ech - H + 6 * k), W, H, 0, 0, W, H);
    if (tout) trait(x, 5 * k); else if (F - a < w && F - a > 0) trait(F - a, 2 * k);   // où tu es, ou la ligne
  }
  /* la route : tous les 6 m, sinon quand on change de portée */
  function route(x, depart) {
    let raide = 0, sommet = 0; for (let d = 0; d < 1000; d += 20) raide = Math.max(raide, Math.abs(moyenne(x + d)));
    for (let d = 0; d < 1400 && (FIN.boucle || x + d <= F); d += 5) if (Y[lieu(x + d)] > Y[lieu(x + sommet)]) sommet = d;
    const montee = Math.round(Y[lieu(x + sommet)] - Y[lieu(x)]), reste = distance(Math.max(0, F - x)) + " avant " + FIN.mot, p = !depart && !tout && raide < (plat ? 2.5 : 2); if (plat !== p) G.classList.toggle("plat", plat = p);
    texte("pReste", VIT.note || (depart ? distance(F) + ", " + COL.d + " m de montée" : plat ? "Plat, " + reste : !tout && montee > 4 && sommet > 30 ? "Sommet dans " + distance(sommet) + ", +" + montee + " m" : reste));
    if (!plat) profil(x); else { const v = Math.round(100 * x / F); if (avance !== v) { avance = v; $("pAvance").style.transform = `scaleX(${v / 100})`; } }
  }
  const details = voir => { document.body.classList.toggle("details", voir); $("pBilan").setAttribute("aria-expanded", String(voir)); };

  function afficher() {
    const mesure = DIAG && DIAG.course, x = FIN.boucle ? S.s : S.s > F + 40 ? 0 : Math.min(S.s, F), depart = !mesure && !S.lance && S.dist === 0, t = Math.floor(S.t), n = S.tours.length, lampe = !!AMBIANCE.A.lampe;
    if (nuit !== lampe) { E.classList.toggle("nuit", nuit = lampe); R.w = 0; cle = ""; }
    if (session !== S.tours) { details(false); session = S.tours; tout = avant = depart; cle = ""; origine = cumul(PARAMS.has("s") ? +PARAMS.get("s") : LONG - ELAN); }   // une nouvelle sortie
    if (avant && !depart) { tout = false; cle = ""; } avant = depart;
    const boite = JAMBES.actif && !(BT.reel && !veloParCable()); if ($("pRap").hidden === boite) { $("pRap").hidden = !boite; $("pRap").parentNode.classList.toggle("seul", !boite); }
    if (boite) { texte("pVitesse", BT.braquet); texte("pSur", "sur " + BOITE.n); }
    if (pas++ % 2 === 0) {
      const w = wattsVus(), v = Math.round(S.vL * 3.6), coeur = coeurVu(), part = w === null ? 0 : Math.round(clamp(w / (EFFORT.ref || habituelle()) / 2, 0, 1) * 50) / 50;   // le repère au milieu : ta puissance de tous les jours
      texte("pW", w === null ? v : Math.round(w)); texte("pUnite", w === null ? "km/h" : "W"); texte("pVit", v); if ($("pVit").parentNode.hidden !== (w === null)) $("pVit").parentNode.hidden = w === null; texte("pCad", Math.round(cadence()));
      if (coeur) texte("pCoeur", coeur); if ($("pBat").hidden === !!coeur) $("pBat").hidden = !coeur;
      if (jauge !== part) { jauge = part; $("pJauge").style.transform = `scaleX(${part})`; }
    }
    texte("pTemps", (t >= 3600 ? Math.floor(t / 3600) + ":" + String(Math.floor(t / 60) % 60).padStart(2, "0") : Math.floor(t / 60)) + ":" + String(t % 60).padStart(2, "0"));
    texte("pKm", (S.dist / 1000).toFixed(1).replace(".", ",") + " km"); texte("pUp", (mesure ? 0 : Math.max(0, Math.round(S.tour * monte[N] + cumul(S.s) - origine))) + " m D+");
    const ici = Math.round(100 * PISTE.PENTE[idx(S.s)]);
    if (document.body.classList.contains("details")) {
      texte("vTour", S.tour ? "Tour " + S.tour + "  " + chrono(S.t - S.tourT0) : "Élan · " + Math.max(0, Math.round(LONG - S.s)) + " m");
      texte("vTours", (n ? "Dernier " + chrono(S.tours[n - 1]) : "") + (record ? (n ? " · " : "") + "Record " + chrono(record) : ""));
      texte("pAutres", "Altitude " + Math.round(ALTITUDE + Y[idx(S.s)] - Math.min(...Y)) + " m" + (BT.difficulte < 1 && ici > 0 ? " · dans les jambes " + Math.round(ici * BT.difficulte) + " %" : ""));
    }
    const q = Math.round(x / 6) + "/" + tout + depart + (VIT.note || ""); if (q !== cle) { cle = q; route(x, depart); }
    if (!plat) { texte("pPente", signe(ici)); const f = teintePente(ici); if ($("pTuile").dataset.f !== f) $("pTuile").style.background = $("pTuile").dataset.f = f; }
    majTableau();
  }
  G.addEventListener("click", () => { tout = !tout; cle = ""; afficher(); });   // le prochain kilomètre, ou tout le parcours
  $("pBilan").addEventListener("click", () => { details(!document.body.classList.contains("details")); afficher(); });
  for (const id of ["pBilan", "pGraph"]) $(id).addEventListener("keydown", e => { if (e.code === "Space") e.stopPropagation(); });
  return afficher;
}
