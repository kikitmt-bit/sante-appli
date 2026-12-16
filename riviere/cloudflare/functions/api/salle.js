/* /api/salle (16/12) : la porte de la salle « Rouler à deux ». Access dit qui parle, puis tout passe au Worker bulle-salle (../../salle/). */
import {adresseVerifiee, json, sha256} from "./[[chemin]].js";
export async function onRequest({request, env}) {
  if (!env.SALLE) return json({erreur: "La salle n'est pas encore ouverte."}, 503);
  const origine = request.headers.get("origin");
  if (request.headers.get("upgrade") === "websocket" && origine !== new URL(request.url).origin) return json({erreur: "Page inconnue."}, 403);
  const adresse = await adresseVerifiee(request);
  if (!adresse) return json({erreur: "Connexion inconnue : recharge la page pour te reconnecter."}, 401);
  const entetes = new Headers(request.headers); entetes.delete("cookie"); entetes.delete("cf-access-jwt-assertion");
  entetes.set("x-joueur", (await sha256("sante:" + adresse)).slice(0, 12));
  return env.SALLE.get(env.SALLE.idFromName("bulle")).fetch(new Request(request, {headers: entetes}));
}
