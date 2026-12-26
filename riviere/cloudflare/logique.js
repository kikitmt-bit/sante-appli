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

/* (24/12) la dernière pesée du joueur (écrite par montre.py), pour le jeu de vélo : {kg, jour}, ou null si le fichier manque ou ne va pas */
export const poidsValide = p => p && typeof p.kg === "number" && p.kg >= 20 && p.kg <= 300 ? {kg: p.kg, jour: /^\d{4}-\d\d-\d\d$/.test(p.jour) ? p.jour : null} : null;

/* tout ce que la page reçoit, à partir des fichiers déjà lus (seances_rameur.page_tablette) */
export function donneesDuJoueur({joueur, seances, autres, records, dresseur, lien, jour, recordsDeTous, dresseursDeTous}) {
  const s = (seances || {}).seances || [], a = ((autres || {}).seances || []).filter(x => x.source !== "ajout");  // "ajout" = sortie dehors : compte dans Poké Fit, jamais ici
  const dernieres = {rameur: derniere(s)};
  for (const m of MACHINES_SEANCE) if (m !== "rameur") dernieres[m] = derniere(a.filter(x => machineDe(x) === m));
  const d = {lien: lien || null, m_coup: mCoupMontre(s), derniere: dernieres.rameur, kiki: joueur === KIKI,
    dernieres: Object.fromEntries(Object.entries(dernieres).filter(([, v]) => v)), records: (records || {}).records || {},
    dresseur: Object.fromEntries(["nom", "peau", "casquette", "veste", "pantalon"].filter(k => (dresseur || {})[k]).map(k => [k, dresseur[k]]))};
  const pj = jour ? pourLeJeu(jour, classement(jour, recordsDeTous, dresseursDeTous, joueur)) : null;
  if (pj) d.jour = pj;
  return d;
}

/* (15/12) les sorties à vélo pour le Menu perso du vélo (GET /api/velo) : ce que Kiki veut voir d'un coup d'œil, rien d'autre (ni cœur ni watts).
   Deux familles, jamais additionnées : « route » (Bulle, Pathetico : temps, mètres, dénivelé) et l'écran (vidéo, NBA, Red Zone : le temps seulement,
   leurs kilomètres ne veulent pas dire la même chose). jours = [jour, route_s, route_m, route_dénivelé, sorties sans dénivelé, vidéo_s, nba_s, redzone_s] ;
   dernieres = [début, famille, nom, secondes, mètres, dénivelé, circuit] (route seulement pour les trois derniers ; le circuit : pour le menu de Bulle), la plus récente d'abord. */
const BULLE = ["velo-col", "velo-paysages", "velo-bourg", "velo-allier", "velo-deux-ponts", "voie-verte", "japon", "grece"];   // les parcours de Bulle (avant le 15/12, le dénivelé n'était pas noté :
const MONTEE_AVANT = {"velo-col": 54};                                                          //  un tour du petit col monte de 54 m, les autres restent « non noté »)
export function sortieVelo(s) {
  const j = s.jeu || {}, t = Math.max(0, Math.round(s.actif_s || s.duree_s || 0)), debut = String(s.debut);
  if (j.mode === "riviere") {
    const bulle = BULLE.includes(j.niveau) || /^bulle-/.test(j.niveau || ""), avant = MONTEE_AVANT[j.niveau];
    return {debut, genre: "route", nom: bulle ? "Bulle" : "Pathetico", t, m: Math.round(j.dist || vraieDistance(s) || 0), d: typeof j.deniv === "number" ? j.deniv : avant ? avant * (j.tours || 0) : null, niveau: j.niveau};
  }
  if (j.mode === "nba") return {debut, genre: "nba", nom: "Résumé NBA", t};
  if (j.mode === "redzone") return {debut, genre: "redzone", nom: "Red Zone", t};
  const l = Object.entries(j.lecteurs || {}).sort((a, b) => b[1] - a[1])[0], nom = l ? String(l[0]).slice(0, 24) : "Vidéo";
  return {debut, genre: nom === "NBA Extra" ? "nba" : "video", nom, t};
}
export function statsVelo(seances, combien = 60) {
  const parId = new Map();
  for (const s of seances || []) if (s && s.source !== "ajout" && machineDe(s) === "velo" && /^\d{4}-\d\d-\d\dT/.test(String(s.debut))) parId.set(s.id, s);   // déposée et déjà rangée : une seule fois
  const l = [...parId.values()].map(sortieVelo).filter(x => x.t > 0).sort((a, b) => Date.parse(b.debut) - Date.parse(a.debut)), jours = {};
  for (const x of l) {
    const k = x.debut.slice(0, 10), o = jours[k] = jours[k] || [k, 0, 0, 0, 0, 0, 0, 0];
    if (x.genre === "route") { o[1] += x.t; o[2] += x.m; if (x.d === null) o[4]++; else o[3] += x.d; }
    else o[{video: 5, nba: 6, redzone: 7}[x.genre]] += x.t;
  }
  return {v: 1, jours: Object.values(jours).sort((a, b) => a[0] < b[0] ? -1 : 1), dernieres: l.slice(0, combien).map(x => [x.debut, x.genre, x.nom, x.t, x.m ?? null, x.d ?? null, x.niveau ?? null])};
}

/* une séance envoyée par le jeu : la liste qu'il garde dans « pkm_rameur » ([{seance, records?}]) ; on ne vérifie que la forme, le Python fait le reste */
export function envoiValide(liste) {
  return Array.isArray(liste) && liste.length > 0 && liste.length <= 20 &&
    liste.every(e => e && typeof e === "object" && e.seance && typeof e.seance.id === "string" && /^[0-9A-Za-z_-]{6,40}$/.test(e.seance.id) && typeof e.seance.debut === "string");
}
export const signalementValide = s => s && typeof s === "object" && /^[0-9]{8}-[0-9]{6}$/.test(String(s.id));
