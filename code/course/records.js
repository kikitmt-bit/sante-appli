/* ============ ton record et son fantôme, gardés sur le serveur ============
   Ils te suivent d'un appareil à l'autre : le serveur donne les siens au départ (D.records), l'appareil en garde une copie (localStorage), et
   ce qui bat le serveur part avec la prochaine sortie enregistrée (seance.js). Un essai ne fait jamais de record.
   CLE_CIRCUIT est le nom du petit col dans tous ces endroits. Elle ne doit JAMAIS changer (records et fantôme seraient perdus), sauf si le
   tracé lui-même change : ses derniers caractères sont une empreinte du tracé, contrôlée par les tests (empreinteTrace). */
const COL = {id: "velo-col", nom: "Le petit col", m: 1552, d: 54};
const CLE_CIRCUIT = "velo_velo-col_1660m_1p3y3en";
function empreinteTrace(P = PISTE) {
  let h = 2166136261; const mix = v => { h = Math.imul(h ^ (v | 0), 16777619); };
  mix(P.N); mix(1660); mix(1); for (let i = 0; i < P.N; i += 10) { mix(Math.round(P.X[i])); mix(Math.round(P.Z[i])); mix(Math.round(P.Y[i])); }
  return (h >>> 0).toString(36);
}
const SERVEUR = (D.records || {})[CLE_CIRCUIT] || {};   // {tour: {t, jour, pts}}
const tourServeur = () => SERVEUR.tour && SERVEUR.tour.t > 0 ? SERVEUR.tour : null;
function alleger(pts) {   // la trace du fantôme pour le serveur : un point par seconde (au lieu de dix), le dernier toujours gardé (la ligne)
  const o = [pts[0], pts[1]]; let sec = Math.floor(pts[0]);
  for (let i = 2; i < pts.length - 2; i += 2) if (Math.floor(pts[i]) > sec) { sec = Math.floor(pts[i]); o.push(pts[i], pts[i + 1]); }
  if (pts.length > 2) o.push(pts[pts.length - 2], pts[pts.length - 1]);
  return o;
}
function recordsAEnvoyer() {   // ce qui bat le serveur (null : rien)
  const ts = tourServeur(); if (!record || ts && record >= ts.t - .05) return null;
  const f = FANTOME.record && Math.abs(FANTOME.record.t - record) < .05 && FANTOME.record.pts && FANTOME.record.pts.length >= 4 ? FANTOME.record : null;
  return {[CLE_CIRCUIT]: {machine: "velo", niveau: COL.id, tour: {t: Math.round(record * 10) / 10, ...(f ? {pts: alleger(f.pts)} : {})}}};
}
