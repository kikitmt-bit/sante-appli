/* ============ le fantôme : ton meilleur tour, refait par un vrai cycliste tout en blanc (Kiki, 22/12) ============
   Il part à ta gauche, sur la route, et t'accompagne jusqu'à la ligne ; ensuite il refait ce tour, mètre pour mètre. second.js le pose et l'anime. */
const CLE_FANTOME = CLE_RECORD.replace(/_record$/, "_fantome"), CLE_CHOIX = "riviere_fantome_choix";
const FANTOME = {choix: "record", record: null, seance: null, actuel: null, trace: [], derniere: 0, sG: null};   // sG : où il est (m du tour), null s'il ne roule pas
try { FANTOME.choix = localStorage.getItem(CLE_CHOIX) || "record"; const r = JSON.parse(localStorage.getItem(CLE_FANTOME) || "null"); if (r && r.t && r.pts) FANTOME.record = r; } catch (e) {}
{ const ts = tourServeur(); if (ts && ts.pts && (!FANTOME.record || ts.t < FANTOME.record.t)) FANTOME.record = {t: ts.t, pts: ts.pts}; }
function choisirFantome(k) { FANTOME.choix = k; try { localStorage.setItem(CLE_CHOIX, k); } catch (e) {} habillerFantome(); }
function prendreFantome() { const F = FANTOME; F.actuel = F.choix === "aucun" || AMI.route ? null : F.choix === "record" ? (F.record || F.seance) : F.seance; }
function fantomeChoisi() { FANTOME.seance = null; FANTOME.trace = []; prendreFantome(); }
function fantomeDepart() {
  const C = FANTOME_C; C.off = C.vu && FANTOME.sG !== null ? clamp(ecart(FANTOME.sG, S.s), -120, 120) : 0;   // au passage de la ligne il revient à ta hauteur en roulant : devant, il ralentit ; derrière, il accélère
  FANTOME.trace = [0, 0]; FANTOME.derniere = 0; prendreFantome(); }
function fantomeTour(t, nouveauRecord) {
  const F = FANTOME; F.trace.push(Math.round(t * 10) / 10, LONG); const tour = {t, pts: F.trace};
  if (!F.seance || t < F.seance.t) F.seance = tour;
  if (nouveauRecord) { F.record = tour; try { localStorage.setItem(CLE_FANTOME, JSON.stringify(tour)); } catch (e) {} }
  fantomeDepart();
}
function sFantome(f, tau) {   // où il était au bout de tau secondes ; après sa ligne d'arrivée, il continue à son allure
  const p = f.pts, n = p.length / 2;
  let a = 0, b = n - 1; while (b - a > 1) { const m = (a + b) >> 1; if (p[m * 2] <= tau) a = m; else b = m; }
  if (tau >= p[b * 2]) { a = b; while (a > 0 && p[b * 2] - p[a * 2] < 2) a--; }
  const ta = p[a * 2], tb = p[b * 2]; return p[a * 2 + 1] + (p[b * 2 + 1] - p[a * 2 + 1]) * (tb > ta ? (tau - ta) / (tb - ta) : 0);
}
function tFantome(f, s) {   // l'inverse : au bout de combien de secondes il était au mètre s
  const p = f.pts, n = p.length / 2; let a = 0, b = n - 1; while (b - a > 1) { const m = (a + b) >> 1; if (p[m * 2 + 1] <= s) a = m; else b = m; }
  const sa = p[a * 2 + 1], sb = p[b * 2 + 1]; return lerp(p[a * 2], p[b * 2], sb > sa ? clamp((s - sa) / (sb - sa), 0, 1) : 0);
}
/* le vrai cycliste : ton corps, ton vélo, et tout ce qui se porte en blanc ; sauf si tu lui as choisi les siens */
const FANTOME_C = Object.assign(SECOND(), {tenue: "", off: 0, v: 0, avant: null});
const BLANC = "#FCFCFA";
/* sa garde-robe à lui (coureur/fantomes.js), gardée sur l'appareil. tenue : "simple" (tes habits de route, tout en blanc) ou une des TENUES ; ?fantome=drap pour essayer.
   corps, velo : son personnage et son vélo à lui, choisis pièce par pièce au vestiaire ; rien (null) : il te suit, repeint. Deux clés : bulle_fantome_v1 = {tenue}, bulle_fantome_v2 = {corps, velo} */
const CLE_GARDEROBE = "bulle_fantome_v1", CLE_FANTOME_A_LUI = "bulle_fantome_v2", GARDEROBE = {tenue: "liseres", corps: null, velo: null};
try { Object.assign(GARDEROBE, JSON.parse(localStorage.getItem(CLE_GARDEROBE) || "{}")); } catch (e) {}
{ const G = lireReglage(CLE_FANTOME_A_LUI, null) || {}; for (const x of ["corps", "velo"]) GARDEROBE[x] = G[x] && typeof G[x] === "object" ? G[x] : null; }
if (PARAMS.get("fantome")) Object.assign(GARDEROBE, {tenue: PARAMS.get("fantome"), corps: null, velo: null});
function garderGarderobe(G) { Object.assign(GARDEROBE, G); return ecrireReglage(CLE_GARDEROBE, {tenue: G.tenue}) && ecrireReglage(CLE_FANTOME_A_LUI, G.corps || G.velo ? {corps: G.corps, velo: G.velo} : null); }
function tenueFantome(t = tenueBulle(), G = GARDEROBE) {   // t : ta tenue (une copie, qu'on repeint)
  const T = FANTOMES.TENUES[G.tenue];
  if (T) { Object.assign(t.corps, T.corps); Object.assign(t.velo, T.velo); t.velo.extras = t.velo.extras.filter(k => k !== "sacoche"); }
  else Object.assign(t.corps, {haut: "maillot", motif: "uni", couleurs: [BLANC, BLANC, BLANC], bas: "cuissard", bas_couleurs: [BLANC, BLANC], chaussettes: "hautes", chaussettes_couleur: BLANC,
    chaussures: "velo", chaussures_couleur: BLANC, tete: "route", tete_couleur: BLANC, gants: "mitaines", gants_couleur: BLANC, extras: []});
  Object.assign(t.corps, {dos_couleur: BLANC, cou_couleur: BLANC});
  if (G.corps || G.velo) { const s = tenueBulle({corps: G.corps || t.corps, velo: G.velo || t.velo}, false, true, FANTOMES.A_LUI); if (G.corps) t.corps = s.corps; if (G.velo) t.velo = s.velo; }   // ce qui est à lui passe avant
  return t;
}
async function habillerFantome() {   // une fois le monde prêt, pendant le menu ; refait quand tu changes de tête ou de vélo
  const C = FANTOME_C; await new Promise(r => quandMonde(r));
  if (FANTOME.choix === "aucun" || AMI.salon || COUREUR.etat !== "pret") return;
  const f = tenueFantome(), cle = JSON.stringify(f); if (cle === C.tenue) return; C.tenue = cle;
  const gen = ++C.gen;
  try { const e = await fabriquerCycliste(f); if (gen !== C.gen) return jeterCoureur(e); monterSecond(C, "fantome", e); } catch (err) { console.warn("le fantôme :", err); C.tenue = ""; }
}
function animerFantome(dt) {
  const F = FANTOME, C = FANTOME_C;
  if (S.tour > 0 && !S.pause) { const tau = S.t - S.tourT0; if (tau - F.derniere >= .1) { F.derniere = tau; F.trace.push(Math.round(tau * 10) / 10, Math.round(S.s * 10) / 10); } }
  if (!F.actuel || !S.mode) { F.sG = C.avant = null; return cacherSecond(C); }
  // avant la ligne : à côté de toi ; ensuite : la moyenne sur une seconde, car le tour gardé n'a parfois qu'un point par seconde
  const tau = S.t - S.tourT0, ici = t => sFantome(F.actuel, Math.max(0, t));
  const s = S.tour > 0 ? (ici(tau - .5) + 2 * ici(tau) + ici(tau + .5)) / 4 : S.s;
  if (C.off && !S.pause) { const a = Math.abs(C.off), pas = dt * Math.min(.4 + a, C.off > 0 ? .7 * (ici(tau + .5) - ici(tau - .5)) : 5); C.off = a > pas ? C.off - Math.sign(C.off) * pas : 0; }
  F.sG = ((s + C.off) % LONG + LONG) % LONG;
  const v = dt > 0 && C.avant !== null ? clamp(ecart(F.sG, C.avant) / dt, 0, 25) : S.vd || 0; C.avant = F.sG; if (!S.pause) C.v += (v - C.v) * clamp(dt * 3, 0, 1);
  const pente = PISTE.PENTE[idx(F.sG)] || 0, libre = pente < -.035 && C.v > 5; C.danse = C.v > 1 && pente > (C.danse ? .085 : .10);
  roulerSecond(C, {s: F.sG, lat: trajectoire(F.sG) + PELOTON.fantome.x, v: C.v, arret: S.pause || C.v < .3, libre, danse: C.danse, sprint: false, effort: clamp(.45 + pente * 7, 0, 1),
    cadence: clamp(C.v / TOUR_PEDALE * (1 + clamp(pente / .08, 0, 1) * .9) * 60, 45, 95)}, dt);
}
