/* ============ le départ : quel circuit, quelle région, quels réglages gardés sur cette machine ============ */
// La page arrive avec TOUS les circuits du jeu (NIVEAUX), toutes les régions (BIOMES) et tous leurs lieux (LIEUX_TOUS).
// Le circuit joué est, dans l'ordre : un brouillon envoyé par l'éditeur (une seule fois), le circuit choisi au menu
// (gardé sur cette machine : riviere_niveau), sinon celui que l'appli a servi (NIVEAU_SERVI).
// Les circuits faits dans l'éditeur sont gardés sur la machine (riviere_circuits) : on crée, on joue, sans rien envoyer nulle part.
// Une région peut hériter d'une autre ("herite": "kanto") : elle ne redit que ce qui change (ses couleurs, ses arbres…).
const lireReglage = (k, d) => { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } };
const ecrireReglage = (k, v) => { try { if (v === null || v === undefined) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };
const CIRCUITS_PERSO = (() => { const c = lireReglage("riviere_circuits", {}); return c && typeof c === "object" ? c : {}; })();
const FORCE = !!(D.force || (D.params && D.params.force));   // l'adresse demande CE circuit : le choix gardé ne passe pas devant

function fusion(a, b) {   // b par-dessus a : les objets se complètent, tout le reste est remplacé
  if (!a || !b || typeof a !== "object" || typeof b !== "object" || Array.isArray(a) || Array.isArray(b)) return b === undefined ? a : b;
  const o = Object.assign({}, a);
  for (const k of Object.keys(b)) o[k] = fusion(a[k], b[k]);
  return o;
}
function region(nom, vus = []) {
  const b = BIOMES[nom];
  if (!b) throw new Error("Région inconnue : « " + nom + " ».");
  if (!b.herite) return b;
  if (vus.includes(nom)) throw new Error("La région « " + nom + " » hérite d'elle-même.");
  const parent = region(b.herite, vus.concat(nom)), o = fusion(parent, b);
  o.regles = b.regles || (parent.regles || []).concat(b.regles_plus || []);   // regles : à la place de celles du parent ; regles_plus : en plus
  return o;
}
/* deux activités, deux sortes de circuits (Kiki, 12/11) : « eau » (le rameur, sur une rivière) et « terre » (vélo, elliptique : routes, chemins, rues).
   Un circuit est de l'une ou de l'autre ("discipline" ; sinon : terre si sa surface est terre, goudron ou pavés) ; la machine choisie au menu
   dit de laquelle on veut : le circuit gardé pour cette activité (riviere_niveau_eau / riviere_niveau_terre), sinon le premier qui convient. */
const disciplineDe = n => n ? n.discipline || (["terre", "goudron", "paves"].includes(n.surface) ? "terre" : "eau") : "eau";
const ARGS = (() => { const a = new URLSearchParams(location.search); for (const [k, v] of Object.entries((D && D.params) || {})) if (!a.has(k)) a.set(k, v); return a; })();
// la machine : celle choisie au menu pendant cette visite, sinon celle de l'adresse, sinon celle gardée sur l'appareil
const ACCUEIL_BULLE = typeof JEU_VELO !== "undefined" && JEU_VELO && NIVEAU_SERVI === "velo-col" && typeof tilleuls19 === "function" && ARGS.get("tilleuls") === "1" && ARGS.get("puys") === "1";
const MACHINE_MENU = ACCUEIL_BULLE ? "velo" : (() => { try { return sessionStorage.getItem("riviere_machine_menu"); } catch (e) { return null; } })();
const MACHINE_CHOISIE = !!(MACHINE_MENU || ARGS.get("machine") || lireReglage("riviere_machine", null));   // sinon le menu demande d'abord la machine
const MACHINE_VOULUE = MACHINE_MENU || ARGS.get("machine") || lireReglage("riviere_machine", null) || D.machine || "rameur";
/* (7/12, Kiki : plan Pathetico, lot 1) plus aucun Pokémon à vélo : ni faune, ni Pokémon du décor, ni habitants des jeux, ni Ronflex, ni compagnon,
   ni adversaires Pokémon, ni raretés Pokémon. Le reste du monde est le même (rien n'est retiré des plans : les contrôles ne changent pas).
   ?pokemon=1 pour les revoir à vélo, ?pokemon=0 pour les retirer partout */
const SANS_POKEMON = ARGS.get("pokemon") === "1" ? false : ARGS.get("pokemon") === "0" || MACHINE_VOULUE === "velo";
const DISC_VOULUE = MACHINE_VOULUE === "rameur" ? "eau" : "terre";
const pourMachine = (n, m = MACHINE_VOULUE) => !n || !Array.isArray(n.machines) || n.machines.includes(m);   // (18/11) "machines" : un circuit fait pour certaines machines seulement (le footing : le marcheur elliptique)
const VIDE = {id: "vide", vide: true, cache: true, nom: "", biome: DISC_VOULUE === "eau" ? "kanto" : "kanto-routes", lieux: "kanto", discipline: DISC_VOULUE, surface: DISC_VOULUE === "eau" ? "eau" : "goudron", graine: 1, pieces: [{nom: "", long: 200, virage: 0, large: 8, g: DISC_VOULUE === "eau" ? "pre" : "bas_cote", d: DISC_VOULUE === "eau" ? "pre" : "bas_cote"}]};
const NIVEAU = (() => {
  if (ACCUEIL_BULLE && PAYSAGES.actif) return PAYSAGES.niveau(NIVEAUX["velo-col"]); // @paysages-pc
  if (ACCUEIL_BULLE && NIVEAUX["velo-col"]) return NIVEAUX["velo-col"];
  let brouillon = null, unefois = null;
  try { brouillon = JSON.parse(sessionStorage.getItem("riviere_essai") || "null"); sessionStorage.removeItem("riviere_essai"); } catch (e) {}
  if (brouillon && Array.isArray(brouillon.pieces)) return Object.assign(brouillon, {brouillon: true});
  try { unefois = sessionStorage.getItem("riviere_niveau_une_fois"); sessionStorage.removeItem("riviere_niveau_une_fois"); } catch (e) {}
  const garde = unefois || (FORCE ? null : lireReglage("riviere_niveau_" + DISC_VOULUE, null) || (DISC_VOULUE === "eau" ? lireReglage("riviere_niveau", null) : null));
  const duJour = garde && /^jour-/.test(garde) && !NIVEAUX[garde] ? Object.values(NIVEAUX).find(x => x.jour && disciplineDe(x) === DISC_VOULUE && pourMachine(x)) : null;   // le circuit du jour d'hier, choisi la veille : celui d'aujourd'hui
  let n = CIRCUITS_PERSO[garde] || NIVEAUX[garde] || duJour || NIVEAUX[NIVEAU_SERVI] || Object.values(NIVEAUX)[0];
  if (!unefois && !FORCE && (disciplineDe(n) !== DISC_VOULUE || n.cache || !pourMachine(n))) {   // (17/11) un circuit caché (ceux qui servent aux essais du moteur) ne se choisit qu'à l'adresse   // la machine d'une autre activité : un circuit de son activité
    const bon = [NIVEAUX[NIVEAU_SERVI]].concat(Object.values(NIVEAUX), Object.values(CIRCUITS_PERSO)).find(x => x && !x.cache && disciplineDe(x) === DISC_VOULUE && pourMachine(x)); n = bon || VIDE; }   // (24/11) aucun circuit pour cette machine : un bout de route caché derrière le menu, qui propose d'en créer un
  return Object.values(CIRCUITS_PERSO).includes(n) ? Object.assign({}, n, {perso: true}) : n;
})();
const DISCIPLINE = disciplineDe(NIVEAU);
const BIOME = region(BIOMES[NIVEAU.biome] ? NIVEAU.biome : Object.keys(BIOMES)[0]);
const LIEUX = LIEUX_TOUS[NIVEAU.lieux] || LIEUX_TOUS[BIOME.lieux] || LIEUX_TOUS[NIVEAU.biome] || {};
/* relancer la page (changer de circuit, de machine) : dans l'appli, la page est dans un cadre qu'on recharge sans recharger l'appli */
function relancer() {
  try { const f = window.frameElement; if (f && f.srcdoc) { const s = f.srcdoc; f.srcdoc = s; return; } } catch (e) {}
  location.reload();
}

/* ---- les effets du rendu (étape 9 du plan, 15/11) : l'eau qui coule, le vent, les forêts en masse, les ombres portées ----
   Allumés partout, sauf là où quelqu'un dit non, dans cet ordre : la région ("effets": false, ou {"ombres": false}), le circuit (de même :
   kanto-1km dit false, il reste identique à l'œil), le choix du menu gardé sur la machine (riviere_effets = "0"), et enfin l'adresse :
   ?effets=0 (aucun), ?effets=1 (tous, même sur un circuit qui dit non : pour comparer), ?effets=eau,vent (seulement ceux-là). */
/* ---- l'écran léger (1/12) : une petite carte graphique, comme l'écran du vélo DKN (Mali-G52 MC2 : 20 à 33 images/s, contre 60 sur la tablette).
   Mesuré sur le vélo : c'est la quantité de monde à dessiner qui coûte (même en couleur unie, 45 images/s au plus), pas la taille de l'image.
   Alors on vise 30 images/s qui tiennent (plus régulier que 20 à 33), sans ombres portées ni forêt en masse dès le départ, une vue un peu
   plus courte et le HUD 10 fois par seconde (jeu.js). Reconnu tout seul ; l'adresse passe devant (?leger=1, ?leger=0), puis le réglage gardé
   sur la machine (riviere_leger = 1 ou 0). */
const LEGER = (() => {
  const a = ARGS.get("leger"); if (a === "1" || a === "0") return a === "1";
  const g = String(lireReglage("riviere_leger", "")); if (g === "1" || g === "0") return g === "1";
  try { const gl = document.createElement("canvas").getContext("webgl"), e = gl && gl.getExtension("WEBGL_debug_renderer_info"), r = e ? String(gl.getParameter(e.UNMASKED_RENDERER_WEBGL)) : "";
    const x = gl && gl.getExtension("WEBGL_lose_context"); if (x) x.loseContext();
    return /Mali-(G31|G51|G52|G57 MC[12]|G68 MC[12]|T\d)|PowerVR|Adreno ?\(TM\) ?[345]\d\d/i.test(r); } catch (e) { return false; }
})();
// la construction rend la main au menu toutes les TRANCHE ms (17/11) ; sur l'écran léger, moins souvent : chaque pause coûte une image du menu
const TRANCHE = LEGER ? 150 : 40;
const EFFETS_NOMS = ["eau", "vent", "foret", "ombres"];
const EFFETS = (() => {
  const o = {}, tous = v => { for (const k of EFFETS_NOMS) o[k] = v; };
  const dire = v => { if (v === false || v === true) tous(v); else if (v && typeof v === "object") for (const k of EFFETS_NOMS) if (k in v) o[k] = !!v[k]; };
  tous(true); dire(BIOME.effets); dire(NIVEAU.effets);
  o.circuit = EFFETS_NOMS.some(k => o[k]);   // ce circuit en a-t-il ? (le menu le dit)
  if (lireReglage("riviere_effets", "1") === "0") tous(false);
  if (LEGER) o.ombres = o.foret = false;   // l'écran léger : les deux effets les plus chers (une 2e passe de tout le décor ; des milliers d'arbres)
  const a = ARGS.get("effets");
  if (a === "0") tous(false); else if (a === "1") tous(true); else if (a) { const l = a.split(","); for (const k of EFFETS_NOMS) o[k] = l.includes(k); }
  return o;
})();
/* ---- le rendu plus réaliste (18/11, Kiki : « mi-pixel, mi un peu plus réaliste », à essayer) : trois interrupteurs, éteints par défaut ----
   lumiere : une lumière douce (plus de paliers), un ciel bleu frais à l'ombre et un soleil chaud, des ombres au bord flou, un ciel sans bandes et
   un halo autour du soleil, des couleurs un peu plus riches ; reflets : l'eau reflète le ciel (plus au loin, moins à ses pieds), le soleil y
   scintille, les rives la foncent ; matieres : l'herbe, la terre et la roche ont du grain et des taches de couleur, de près comme au loin.
   Gardés sur la machine (riviere_reel = "lumiere,reflets,matieres") ; l'adresse passe devant : ?reel=1 (tous), ?reel=0, ?reel=lumiere,reflets.
   Éteints, ils n'ajoutent pas une ligne aux shaders : le monde est celui d'avant, au bit près, sur tous les circuits (kanto-1km compris). */
const REEL_NOMS = ["lumiere", "reflets", "matieres"];
const REEL = (() => {
  const o = {}, liste = l => { for (const k of REEL_NOMS) o[k] = l.includes(k); };
  const g = lireReglage("riviere_reel", ""); liste(typeof g === "string" ? g.split(",") : []);
  const a = ARGS.get("reel");
  if (a === "0") liste([]); else if (a === "1") liste(REEL_NOMS); else if (a) liste(a.split(","));
  return o;
})();
const VENT_DIR = [.894, .447];   // d'où à où souffle le vent, dans le monde (le même que celui qui pousse les feuilles et la pluie : ambiance.js)
