/* ============ le jeu se met à jour tout seul (Kiki, 29/12) ============
   Le menu du vélo ne ferme pas le jeu : il ramène la page déjà ouverte. Kiki roulait donc sur l'ancienne version juste après une mise en ligne.
   Quand la page revient devant, elle lit version.txt (écrit par fabriquer.py) ; s'il a changé, elle se recharge. Seulement à l'accueil : jamais pendant une sortie, même en pause, ni avec
   une feuille, le vestiaire ou le salon ouverts, ni avec un vélo relié en Bluetooth (il faudrait le relier à la main). Une seule fois par version : si le site donne encore l'ancienne page, pas de boucle.
   Sans réseau, ou connexion au site expirée : rien ne se passe. */
const A_JOUR = {cle: "bulle_version_essayee", enCours: false};
const auCalme = () => !S.mode && MENU.ouvert && !MENU.feuille && MB.ecran !== "duo" && !VEST.el && !OUVERT.el && !PHOTO.travail && $("panneau").hidden && !($("pVideo") && !$("pVideo").hidden) && !(BT.appareil && !CABLE.voulu);
async function seMettreAJour() {
  if (A_JOUR.enCours || document.visibilityState !== "visible" || !auCalme()) return; A_JOUR.enCours = true;
  try {
    const r = await fetch("version.txt", {cache: "no-store", redirect: "error"}), v = r.ok ? (await r.text()).trim() : "";
    if (/^[0-9a-f]{12}$/.test(v) && v !== VERSION_PAGE && sessionStorage.getItem(A_JOUR.cle) !== v && auCalme()) { sessionStorage.setItem(A_JOUR.cle, v); location.reload(); }
  } catch (e) {} finally { A_JOUR.enCours = false; }
}
document.addEventListener("visibilitychange", seMettreAJour);
