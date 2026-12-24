/* ============ ce qui est nouveau au vestiaire ============
   Une pièce est nouvelle tant qu'on n'a pas ouvert sa famille. Elle porte l'étiquette « Nouveau », son rayon un compte, le menu aussi, et l'entrée du vestiaire la montre en premier.
   Vaut pour ce qui arrive avec une nouvelle version du jeu comme, un jour, pour ce qui se gagne en roulant : une pièce fermée (GAINS, rayons.js) n'est notée nulle part ;
   dès qu'elle s'ouvre, elle est donc nouvelle, sans rien écrire de plus.
   Gardé sur l'appareil : bulle_vus_v1 = ["nez:rond", "velo.cadre:vtt", …], les pièces déjà vues. */
const CLE_VUS = "bulle_vus_v1", CUEILLIR = L => L.split(" ");
/* la première fois, rien n'est noté : tout passe pour déjà vu, sauf ce qui arrive avec cette version-ci */
const ARRIVAGE = {nez: CUEILLIR("petit retrousse droit busque large"), oreilles: CUEILLIR("petites grandes decollees"), marques: CUEILLIR("supporter creme rousseur pansement boucle grain"), barbe: CUEILLIR("guidon gauloise bouc brosse ombre fine favoris")};   // les plus drôles d'abord
const NOUVEAU = {vus: null, n: null};
const cleFamille = f => (f.velo ? "velo." : "") + f.k, ouvertes = f => Object.keys(piecesDe(f).choix).filter(v => pieceOuverte(f.k, v));
function vusVestiaire() {
  if (NOUVEAU.vus) return NOUVEAU.vus; const L = lireReglage(CLE_VUS, null); if (Array.isArray(L)) return NOUVEAU.vus = new Set(L);
  NOUVEAU.vus = new Set(RAYONS.flatMap(R => R.familles).flatMap(f => ouvertes(f).filter(v => f.velo || !(ARRIVAGE[f.k] || []).includes(v)).map(v => cleFamille(f) + ":" + v))); garderVus(); return NOUVEAU.vus;
}
const garderVus = () => ecrireReglage(CLE_VUS, [...NOUVEAU.vus]);
const estNeuve = (f, v) => pieceOuverte(f.k, v) && !vusVestiaire().has(cleFamille(f) + ":" + v), rangNeuf = (f, v) => f.velo ? 0 : (ARRIVAGE[f.k] || []).indexOf(v), neuvesDe = f => ouvertes(f).filter(v => estNeuve(f, v)).sort((a, b) => rangNeuf(f, a) - rangNeuf(f, b));
/* toutes : [{r, i, f, v}, …], une de chaque famille d'abord, puis la deuxième de chacune… */
function neuvesToutes() {
  const L = RAYONS.flatMap((R, r) => R.familles.map((f, i) => neuvesDe(f).map((v, n) => ({r, i, f, v, n})))).flat(); NOUVEAU.n = L.length; return L.sort((a, b) => a.n - b.n);
}
function marquerVues(f) { const L = neuvesDe(f); if (!L.length) return; for (const v of L) NOUVEAU.vus.add(cleFamille(f) + ":" + v); garderVus(); NOUVEAU.n = null; }
/* au menu, sur « Ton coureur » */
function majNouveautes() {
  const p = $("mbNeuf"); if (!p || COUREUR.etat !== "pret") return; const n = NOUVEAU.n ?? neuvesToutes().length;
  p.hidden = !n; const t = n > 1 ? n + " nouveautés" : "1 nouveauté"; if (p.textContent !== t) p.textContent = t;
}
