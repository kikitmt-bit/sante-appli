/* /api/partage (24/12) : l'image de ta sortie, du vélo à ton téléphone. À poser dans riviere/cloudflare/functions/api/partage.js (voir LISEZMOI.md).
   Access dit qui parle ; chacun n'a que sa propre image, gardée par le Worker bulle-salle (partage.js), la dernière seulement. Rien ne va dans GitHub.
     POST /api/partage         le jeu dépose l'image (JPEG)
     GET  /api/partage         la page que le téléphone ouvre en visant le code : l'image, « Partager » (WhatsApp, Messenger… au choix du téléphone), « Garder l'image »
     GET  /api/partage?image   l'image seule */
import {adresseVerifiee, json, sha256} from "./[[chemin]].js";

const PAGE = `<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><meta name="theme-color" content="#fff6da"><title>Ta sortie</title>
<style>[hidden]{display:none!important}*{box-sizing:border-box}body{margin:0;min-height:100vh;background:#fff6da;color:#172a38;font:600 18px/1.35 system-ui,sans-serif}main{max-width:460px;margin:auto;padding:18px;display:grid;gap:14px}h1{font-size:28px;line-height:1.1;margin:0}p{margin:0}
img{display:block;width:100%;height:auto;border:3px solid #172a38}button,a{display:grid;place-content:center;min-height:62px;border:3px solid #172a38;background:#fffaf0;color:inherit;font:inherit;font-weight:700;font-size:20px;text-decoration:none}button{background:#ffd43f;font-size:24px}</style>
<main><h1>Ta sortie</h1><p id="dit">J'ouvre l'image…</p><img id="image" alt="Ta sortie en images" hidden><button id="partager" hidden>Partager</button><a id="garder" download="ma-sortie.jpg" hidden>Garder l'image</a></main>
<script>
(async function(){
  var $=function(i){return document.getElementById(i)},dit=$("dit");
  try{
    var r=await fetch("/api/partage?image",{credentials:"same-origin",cache:"no-store"});
    if(r.status===404){dit.textContent="Pas encore d'image. Termine une sortie, enregistre-la, puis touche « Partager » sur le vélo.";return}
    if(!r.ok)throw 0;
    var b=await r.blob(),u=URL.createObjectURL(b),f=new File([b],"ma-sortie.jpg",{type:"image/jpeg"});
    $("image").src=u;$("image").hidden=false;$("garder").href=u;$("garder").hidden=false;dit.hidden=true;
    if(navigator.canShare&&navigator.canShare({files:[f]})){$("partager").hidden=false;$("partager").onclick=function(){navigator.share({files:[f]}).catch(function(){})}}
  }catch(e){dit.textContent="L'image ne vient pas. Recharge la page."}
})();
</script></html>`;

export async function onRequest({request, env}) {
  if (!env.PARTAGE) return json({erreur: "Le partage n'est pas encore ouvert."}, 503);
  const adresse = await adresseVerifiee(request);
  if (!adresse) return json({erreur: "Connexion inconnue : recharge la page pour te reconnecter."}, 401);
  const url = new URL(request.url), depot = request.method === "POST";
  if (!depot && request.method !== "GET") return json({erreur: "Demande inconnue."}, 405);
  if (depot && request.headers.get("origin") !== url.origin) return json({erreur: "Page inconnue."}, 403);
  if (!depot && !url.searchParams.has("image")) return new Response(PAGE, {headers: {"content-type": "text/html; charset=utf-8", "cache-control": "no-store", "content-security-policy": "default-src 'none'; img-src blob:; connect-src 'self'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; frame-ancestors 'none'"}});
  if (depot && !(+request.headers.get("content-length") <= 1.5e6)) return json({erreur: "Image trop grosse."}, 413);
  const boite = env.PARTAGE.get(env.PARTAGE.idFromName((await sha256("sante:" + adresse)).slice(0, 12)));
  return boite.fetch(depot ? new Request("https://boite/", {method: "POST", body: await request.arrayBuffer()}) : new Request("https://boite/"));
}
