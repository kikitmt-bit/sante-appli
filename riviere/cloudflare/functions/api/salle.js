/* /api/salle (16/12) : la porte de la salle « Rouler à deux ». Access dit qui parle, puis tout passe au Worker bulle-salle (../../salle/).
   (17/12) ?faux_ami=1 : pour Kiki seul (PROPRIETAIRE_ID), une 2e place à son nom, « l'ami d'essai » (son téléphone qui joue l'ami) ; ignoré pour les autres. */
import {adresseVerifiee, json, sha256} from "./[[chemin]].js";
export async function onRequest({request, env}) {
  if (!env.SALLE) return json({erreur: "La salle n'est pas encore ouverte."}, 503);
  const origine = request.headers.get("origin");
  if (request.headers.get("upgrade") === "websocket" && origine !== new URL(request.url).origin) return json({erreur: "Page inconnue."}, 403);
  const adresse = await adresseVerifiee(request);
  if (!adresse) return json({erreur: "Connexion inconnue : recharge la page pour te reconnecter."}, 401);
  const entetes = new Headers(request.headers); entetes.delete("cookie"); entetes.delete("cf-access-jwt-assertion");
  const id = (await sha256("sante:" + adresse)).slice(0, 12), essai = new URL(request.url).searchParams.get("faux_ami") === "1" && env.PROPRIETAIRE_ID && id === env.PROPRIETAIRE_ID;
  entetes.set("x-joueur", essai ? "essai-" + id.slice(0, 6) : id);
  return env.SALLE.get(env.SALLE.idFromName("bulle")).fetch(new Request(request, {headers: entetes}));
}
