/* ============ Pathetico sur Cloudflare (étape 18 du plan, lot 2, 29/11) : les calculs, sans réseau ============
   Ce que la page reçoit au démarrage (D), calculé à partir des fichiers du joueur, exactement comme l'appli Streamlit le fait en Python
   (seances_rameur.page_tablette, riviere/jour.py). Toute règle changée là-bas doit l'être ici aussi : tests/test_pathetico.py compare les deux. */

export const MACHINES_SEANCE = ["rameur", "elliptique", "velo"];          // seances_rameur.MACHINES
export const MACHINES_JOUR = ["rameur", "velo", "elliptique"];            // riviere/jour.py : MACHINES
export const ANCIENS_JOUR = ["eau", "terre"];                             // riviere/jour.py : ANCIENS
export const MIN_COUPS_APPRENTISSAGE = 20;                                 // seances_rameur.MIN_COUPS_APPRENTISSAGE
export const KIKI = "kiki";

export const machineDe = s => MACHINES_SEANCE.includes(s && s.machine) ? s.machine : "rameur";
const vraieDistance = s => ((s.saisi || {}).distance) || ((s.capteur || {}).distance) || null;

/* mètres par coup appris sur les séances de La Rivière où la distance du rameur a été entrée (seances_rameur.m_coup_montre) */
export function mCoupMontre(seances) {
  const r = (seances || []).filter(s => (s.jeu || {}).mode === "riviere" && (s.saisi || {}).distance && (s.coups || 0) >= MIN_COUPS_APPRENTISSAGE)
    .sort((a, b) => a.debut < b.debut ? -1 : a.debut > b.debut ? 1 : 0).slice(-10);
  if (!r.length) return null;
  const d = r.reduce((t, s) => t + s.saisi.distance, 0), c = r.reduce((t, s) => t + s.coups, 0);
  return Math.round(d / c * 1000) / 1000;
}

/* « 29/11 à 18:05 », à l'heure de Paris */
export function quandParis(iso) {
  const parts = Object.fromEntries(new Intl.DateTimeFormat("fr-FR", {timeZone: "Europe/Paris", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23"})
    .formatToParts(new Date(iso)).map(p => [p.type, p.value]));
  return `${parts.day}/${parts.month} à ${parts.hour}:${parts.minute}`;
}

/* la dernière séance, pour le menu (seances_rameur.derniere) */
export function derniere(seances) {
  if (!seances || !seances.length) return null;
  const s = seances.reduce((m, x) => x.debut > m.debut ? x : m);
  return {quand: quandParis(s.debut), distance: vraieDistance(s), estime: (s.estime || {}).distance ?? null, tours: (s.jeu || {}).tours ?? null};
}

/* le classement du circuit du jour (riviere/jour.py : classement) */
export function classement(fichierJour, recordsParJoueur, dresseurs, moi) {
  const out = {};
  for (const act of [...MACHINES_JOUR, ...ANCIENS_JOUR]) {
    const niv = (fichierJour || {})[act] || {};
    if (!niv.id) continue;
    const parMachine = {};
    for (const [ident, fichier] of Object.entries(recordsParJoueur || {})) {
      for (const r of Object.values((fichier || {}).records || {})) {
        const t = ((r || {}).tour || {}).t;
        if (!r || r.niveau !== niv.id || typeof t !== "number" || !(t > 0)) continue;
        const m = String(r.machine || "rameur"), garde = parMachine[m] = parMachine[m] || {};
        if (!(ident in garde) || t < garde[ident]) garde[ident] = t;
      }
    }
    for (const [m, temps] of Object.entries(parMachine)) {
      const lignes = Object.entries(temps).sort((a, b) => a[1] - b[1]).map(([ident, t]) => {
        const d = (dresseurs || {})[ident] || {}, couleurs = {};
        for (const k of ["casquette", "veste"]) if (d[k]) couleurs[k] = d[k];
        return {nom: String(d.nom || (ident === KIKI ? "Kiki" : "Dresseur")).slice(0, 20), t: Math.round(t * 10) / 10, moi: ident === moi, couleurs};
      });
      (out[act] = out[act] || {})[m] = lignes;
    }
  }
  return out;
}

/* les circuits du jour et leur classement (riviere/jour.py : pour_le_jeu) */
export function pourLeJeu(fichierJour, classe) {
  if (!fichierJour) return null;
  const circuits = [...MACHINES_JOUR, ...ANCIENS_JOUR].map(a => fichierJour[a]).filter(n => n && typeof n === "object" && !Array.isArray(n) && n.pieces);
  return circuits.length ? {jour: fichierJour.jour ?? null, circuits, classement: classe || {}} : null;
}

/* tout ce que la page reçoit, à partir des fichiers déjà lus (seances_rameur.page_tablette) */
export function donneesDuJoueur({joueur, seances, autres, records, dresseur, lien, jour, recordsDeTous, dresseursDeTous}) {
  const s = (seances || {}).seances || [], a = (autres || {}).seances || [];
  const dernieres = {rameur: derniere(s)};
  for (const m of MACHINES_SEANCE) if (m !== "rameur") dernieres[m] = derniere(a.filter(x => machineDe(x) === m));
  const d = {lien: lien || null, m_coup: mCoupMontre(s), derniere: dernieres.rameur, kiki: joueur === KIKI,
    dernieres: Object.fromEntries(Object.entries(dernieres).filter(([, v]) => v)), records: (records || {}).records || {},
    dresseur: Object.fromEntries(["nom", "peau", "casquette", "veste", "pantalon"].filter(k => (dresseur || {})[k]).map(k => [k, dresseur[k]]))};
  const pj = jour ? pourLeJeu(jour, classement(jour, recordsDeTous, dresseursDeTous, joueur)) : null;
  if (pj) d.jour = pj;
  return d;
}

/* une séance envoyée par le jeu : la liste qu'il garde dans « pkm_rameur » ([{seance, records?}]) ; on ne vérifie que la forme, le Python fait le reste */
export function envoiValide(liste) {
  return Array.isArray(liste) && liste.length > 0 && liste.length <= 20 &&
    liste.every(e => e && typeof e === "object" && e.seance && typeof e.seance.id === "string" && /^[0-9A-Za-z_-]{6,40}$/.test(e.seance.id) && typeof e.seance.debut === "string");
}
export const signalementValide = s => s && typeof s === "object" && /^[0-9]{8}-[0-9]{6}$/.test(String(s.id));
