/* ============ le fantôme : ton meilleur tour, en transparence (figurine.js le dessine) ============ */
const CLE_FANTOME = CLE_RECORD.replace(/_record$/, "_fantome"), CLE_CHOIX = "riviere_fantome_choix";
const FANTOME = {choix: "record", record: null, seance: null, actuel: null, trace: [], derniere: 0, sG: null};   // sG : où il est (m du tour), null s'il ne roule pas
try { FANTOME.choix = localStorage.getItem(CLE_CHOIX) || "record"; const r = JSON.parse(localStorage.getItem(CLE_FANTOME) || "null"); if (r && r.t && r.pts) FANTOME.record = r; } catch (e) {}
{ const ts = tourServeur(); if (ts && ts.pts && (!FANTOME.record || ts.t < FANTOME.record.t)) FANTOME.record = {t: ts.t, pts: ts.pts}; }
function choisirFantome(k) { FANTOME.choix = k; try { localStorage.setItem(CLE_CHOIX, k); } catch (e) {} }
function prendreFantome() { const F = FANTOME; F.actuel = F.choix === "aucun" || AMI.route ? null : F.choix === "record" ? (F.record || F.seance) : F.seance; }
function fantomeChoisi() { FANTOME.seance = null; FANTOME.trace = []; prendreFantome(); }
function fantomeDepart() { FANTOME.trace = [0, 0]; FANTOME.derniere = 0; prendreFantome(); }
function fantomeTour(t, nouveauRecord) {
  const F = FANTOME; F.trace.push(Math.round(t * 10) / 10, LONG); const tour = {t, pts: F.trace};
  if (!F.seance || t < F.seance.t) F.seance = tour;
  if (nouveauRecord) { F.record = tour; try { localStorage.setItem(CLE_FANTOME, JSON.stringify(tour)); } catch (e) {} }
  fantomeDepart();
}
function sFantome(f, tau) {
  const p = f.pts, n = p.length / 2; if (tau >= p[(n - 1) * 2]) return null;
  let a = 0, b = n - 1; while (b - a > 1) { const m = (a + b) >> 1; if (p[m * 2] <= tau) a = m; else b = m; }
  const ta = p[a * 2], tb = p[b * 2]; return p[a * 2 + 1] + (p[b * 2 + 1] - p[a * 2 + 1]) * (tb > ta ? (tau - ta) / (tb - ta) : 0);
}
function animerFantome() {
  const F = FANTOME;
  if (S.tour > 0 && !S.pause) { const tau = S.t - S.tourT0; if (tau - F.derniere >= .1) { F.derniere = tau; F.trace.push(Math.round(tau * 10) / 10, Math.round(S.s * 10) / 10); } }
  F.sG = F.actuel && S.tour > 0 ? sFantome(F.actuel, S.t - S.tourT0) : null;
  poserFantome(F.sG);
}
