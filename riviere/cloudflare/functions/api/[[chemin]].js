/* ============ Pathetico : le petit serveur de Cloudflare (étape 18 du plan, lot 2, 29/11) ============
   Il tourne chez Cloudflare (Pages Functions, formule gratuite), sur la même adresse que le jeu, donc derrière la même porte (Access).
     GET  /api/moi          ce que la page reçoit au démarrage : lien de la montre, mètres par coup, dernières séances, records, couleurs du
                            dresseur, circuit du jour et son classement (comme l'appli Streamlit) ; (24/12) sa dernière pesée, pour les
                            côtes du jeu de vélo : la sienne seulement
     GET  /api/velo         (15/12) les sorties à vélo du joueur, pour l'accueil du Menu perso du vélo (logique.js : statsVelo) : jour par jour,
                            et les dernières ; avec celles qui attendent encore d'être rangées
     POST /api/seance       une séance finie : déposée telle quelle dans la boîte du joueur (data/riviere/a_ranger/ de son dossier) ; le calcul
                            de la montre (montre.py, lancé toutes les quelques minutes) la range comme celles de l'appli (seances_rameur.ranger)
     POST /api/signalement  les défauts signalés (bouton ⚑) : data/riviere/signalements/ de son dossier
     GET  /api/redzone      (7/12, Kiki seul) la Red Zone à vélo : le résumé des pronos NFL de la semaine (data/redzone.json, écrit par
                            redzone.py) : pronos de chacun, classement d'avant la semaine, Match of the Week, lanterne
     POST /api/coeur        (14/12, Kiki seul) {a: "debut" | "encore" | "fin", m: "velo" | "rameur" | "elliptique"} : le jeu réveille l'appli de la montre par un message
                            Firebase (FCM, gratuit) envoyé au sujet « coeur-<lien> » ; la montre envoie alors son cœur au jeu par les relais MQTT,
                            sans que Kiki lance rien (montre/…/CoeurVelo.kt) ; réponse {ok, lien} : où l'écouter (riviere/coeur.js). Secret FCM_COMPTE = la clé du compte de service Firebase (JSON).
     GET  /api/envoyer      (29/11, Kiki seul) une page pour envoyer un fichier depuis un appareil sans PC (l'écran du vélo DKN : l'appli
     POST /api/fichier      (un ami : seulement le rapport de son vélo, rapportAmi) iConsole+ à étudier) ; le fichier va dans la branche « fichiers » du dépôt privé (jamais data : chaque copie de data
                            le porterait), dossier envois/. Le navigateur l'encode en base64, le serveur le fait passer sans le lire (le temps
                            de calcul de la formule gratuite est de 10 ms) : nom et branche choisis ici, jamais par la page. Au-delà de ~15 Mo, la page
                            envoie des morceaux (GitHub a refusé 39 Mo : 403) (« nom.partie1sur6 »…), à recoller dans l'ordre ; 800 Mo au plus.
   Qui parle : l'adresse vérifiée par Access (jeton signé, contrôlé ici) ; Kiki = PROPRIETAIRE_ID, un ami = son identifiant (sha256 de
   « sante:<adresse> », comme app.py) s'il est inscrit (data/joueurs.json). Chacun ne lit et n'écrit que son dossier ; des autres, seulement
   leurs records et leur carte du dresseur (le classement du jour), comme dans l'appli. Jamais aucune donnée de santé d'un autre ; de lui-même,
   seulement son poids (GET /api/moi).
   Secrets (posés par .github/workflows/pathetico.yml) : GITHUB_TOKEN (lecture et écriture du dépôt privé), PROPRIETAIRE_ID, FCM_COMPTE (facultatif). */
import {donneesDuJoueur, envoiValide, poidsValide, signalementValide, statsVelo, KIKI} from "../../logique.js";

const DEPOT = "kikitmt-bit/sante", BRANCHE = "data";
const EQUIPE = "nameless-wood-938d.cloudflareaccess.com";                                   // la porte d'entrée (Zero Trust)
const AUD = "59e3ac9e993c51033569d55497d170041e3c627c82598632865413c6528aebdb";             // l'application « Pathetico » d'Access
const FICHIERS = {seances: "data/rameur/seances.json", autres: "data/machines/seances.json", records: "data/riviere/records.json", lien: "data/riviere/lien.json", poids: "data/riviere/poids.json"};

const BRANCHE_FICHIERS = "fichiers", FICHIER_MAX = 95e6;   // (en base64 : ~70 Mo de fichier ; GitHub en accepte 100 au plus)
const PAGE_ENVOI = `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Envoyer un fichier</title>
<style>body{font:20px system-ui,sans-serif;background:#22315A;color:#F8F8E8;margin:0;padding:24px}main{max-width:640px;margin:auto}button,input{font:inherit}
button{padding:.5em 1.2em;color:#fff;background:#D83830;border:3px solid #484838;border-radius:12px 5px;box-shadow:3px 3px 0 #1B2440}button:disabled{opacity:.5}
#etat{margin-top:1em;white-space:pre-wrap}</style><main><h1>Envoyer un fichier à Claude</h1>
<p>Choisis le fichier (par exemple dans <b>backups/apps</b>), puis touche « Envoyer ». Il va dans ton dépôt privé, nulle part ailleurs.</p>
<p><input type="file" id="f"></p><p><button id="b">Envoyer</button></p>
<h2>Ou coller un texte</h2><p><textarea id="tx" rows="6" style="width:100%;font:16px monospace" placeholder="Colle ici un journal copié"></textarea></p>
<p><button id="bt">Envoyer le texte</button></p><div id="etat"></div></main>
<script>
var f=document.getElementById("f"),b=document.getElementById("b"),e=document.getElementById("etat"),tx=document.getElementById("tx"),bt=document.getElementById("bt");
/* (29/11) un texte : collé dans la case, ou arrivé tout seul dans l'adresse (#texte=… en base64url, posé par l'appli du vélo : « Envoyer le journal à Claude ») */
function envoyerTexte(t,nom){if(!t){e.textContent="La case est vide.";return;}bt.disabled=true;e.textContent="Envoi du texte…";
 var o8=new TextEncoder().encode(t),s="";for(var i=0;i<o8.length;i+=8192)s+=String.fromCharCode.apply(null,o8.subarray(i,i+8192));
 var q=new XMLHttpRequest();q.open("POST","/api/fichier?nom="+encodeURIComponent(nom));q.setRequestHeader("content-type","text/plain");
 q.onload=function(){var o={};try{o=JSON.parse(q.responseText)}catch(z){}bt.disabled=false;
  e.textContent=o.ok?"C'est envoyé ! Tu peux le dire à Claude.\\n"+o.chemin:"Raté : "+(o.erreur||q.status)+". Dis-le à Claude.";};
 q.onerror=function(){bt.disabled=false;e.textContent="L'envoi a échoué (connexion coupée ?). Réessaie.";};q.send(btoa(s));}
bt.onclick=function(){envoyerTexte(tx.value,"texte.txt");};
if(location.hash.indexOf("#texte=")===0){try{var h=location.hash.slice(7).replace(/-/g,"+").replace(/_/g,"/");h+="===".slice((h.length+3)%4);
 var bb=atob(h),u=new Uint8Array(bb.length);for(var j=0;j<bb.length;j++)u[j]=bb.charCodeAt(j);tx.value=new TextDecoder().decode(u);
 history.replaceState(null,"",location.pathname);envoyerTexte(tx.value,"journal-velo.txt");}catch(z){e.textContent="Le journal reçu est illisible ("+z.message+").";}}
b.onclick=function(){var x=f.files&&f.files[0];if(!x){e.textContent="Choisis d'abord un fichier.";return;}
 if(x.size>800e6){e.textContent="Trop gros ("+Math.round(x.size/1e6)+" Mo, 800 au plus) : dis-le à Claude.";return;}
 b.disabled=true;var morceau=786432,piece=morceau*20,n=Math.max(1,Math.ceil(x.size/piece)),k=0,faits=[],essai=0;
 function rate(m){e.textContent="Impossible de lire ce fichier ("+m+"). Essaie de le choisir autrement (voir Claude).";b.disabled=false;}
 function unePiece(){var debut=k*piece,fin=Math.min(x.size,debut+piece),pos=debut,parts=[],nom=n>1?x.name+".partie"+(k+1)+"sur"+n:x.name;
  function suivant(){if(pos>=fin)return envoyer();e.textContent=(n>1?"Morceau "+(k+1)+" sur "+n+" · ":"")+"lecture… "+Math.round((pos-debut)/(fin-debut)*100)+" %";
   var r=new FileReader();r.onerror=function(){rate((r.error&&(r.error.name||r.error.message))||"erreur inconnue");};
   r.onload=function(){var o=new Uint8Array(r.result),t="";for(var i=0;i<o.length;i+=8192)t+=String.fromCharCode.apply(null,o.subarray(i,i+8192));parts.push(btoa(t));pos+=morceau;setTimeout(suivant,0);};
   try{r.readAsArrayBuffer(x.slice(pos,Math.min(fin,pos+morceau)));}catch(z){rate(z.name||z.message);}}
  function envoyer(){var q=new XMLHttpRequest();q.open("POST","/api/fichier?nom="+encodeURIComponent(nom));q.setRequestHeader("content-type","text/plain");
   q.upload.onprogress=function(v){if(v.lengthComputable)e.textContent=(n>1?"Morceau "+(k+1)+" sur "+n+" · ":"")+"envoi… "+Math.round(v.loaded/v.total*100)+" %";};
   q.onload=function(){var o={};try{o=JSON.parse(q.responseText)}catch(z){}
    if(!o.ok){if(essai<3){essai++;e.textContent="GitHub refuse"+(n>1?" le morceau "+(k+1):"")+" ("+(o.erreur||q.status)+") : nouvel essai "+essai+" sur 3 dans 15 s…";return setTimeout(envoyer,15000);}
     e.textContent="Raté"+(n>1?" au morceau "+(k+1)+" sur "+n:"")+" : "+(o.erreur||q.status)+". Dis-le à Claude.";b.disabled=false;return;}
    essai=0;faits.push(o.chemin);k++;if(k<n)return setTimeout(unePiece,3000);
    e.textContent="C'est envoyé ! Tu peux le dire à Claude :\\n"+faits.join("\\n");b.disabled=false;};
   q.onerror=function(){e.textContent="L'envoi a échoué (connexion coupée ?). Réessaie.";b.disabled=false;};q.send(new Blob(parts,{type:"text/plain"}));}
  suivant();}
 unePiece();};
</script>`;
const json = (o, statut = 200) => new Response(JSON.stringify(o), {status: statut, headers: {"content-type": "application/json; charset=utf-8", "cache-control": "no-store"}});
const octets64url = s => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4)), c => c.charCodeAt(0));
const texte64url = s => new TextDecoder().decode(octets64url(s));
async function sha256(t) { return [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t)))].map(b => b.toString(16).padStart(2, "0")).join(""); }

/* le jeton d'Access : signé par Cloudflare, pour cette application, pas expiré -> l'adresse de la personne (sinon null) */
let CERTS = null;
async function adresseVerifiee(request) {
  const cookie = (request.headers.get("cookie") || "").match(/(?:^|;\s*)CF_Authorization=([^;]+)/);
  const jwt = request.headers.get("cf-access-jwt-assertion") || (cookie && cookie[1]);
  if (!jwt) return null;
  try {
    const [h, p, s] = jwt.split("."), tete = JSON.parse(texte64url(h)), corps = JSON.parse(texte64url(p));
    if (tete.alg !== "RS256") return null;
    if (!CERTS || !CERTS.keys.some(k => k.kid === tete.kid)) CERTS = await (await fetch(`https://${EQUIPE}/cdn-cgi/access/certs`)).json();
    const jwk = CERTS.keys.find(k => k.kid === tete.kid);
    if (!jwk) return null;
    const cle = await crypto.subtle.importKey("jwk", jwk, {name: "RSASSA-PKCS1-v1_5", hash: "SHA-256"}, false, ["verify"]);
    if (!await crypto.subtle.verify("RSASSA-PKCS1-v1_5", cle, octets64url(s), new TextEncoder().encode(h + "." + p))) return null;
    const aud = Array.isArray(corps.aud) ? corps.aud : [corps.aud];
    if (!aud.includes(AUD) || !(corps.exp * 1000 > Date.now()) || (corps.iss && corps.iss !== `https://${EQUIPE}`)) return null;
    return String(corps.email || "").trim().toLowerCase() || null;
  } catch (e) { return null; }
}

/* le dépôt privé, branche data */
function github(env) {
  const entetes = {"authorization": `Bearer ${env.GITHUB_TOKEN}`, "user-agent": "pathetico", "x-github-api-version": "2022-11-28"};
  const url = p => `https://api.github.com/repos/${DEPOT}/contents/${p.split("/").map(encodeURIComponent).join("/")}`;
  return {
    async lire(p) {
      const r = await fetch(url(p) + `?ref=${BRANCHE}`, {headers: {...entetes, accept: "application/vnd.github.raw+json"}});
      if (r.status === 404) return null;
      if (!r.ok) throw new Error("GitHub " + r.status);
      return r.json();
    },
    async lister(p) {   // les fichiers d'un dossier (vide s'il n'existe pas)
      const r = await fetch(url(p) + `?ref=${BRANCHE}`, {headers: {...entetes, accept: "application/vnd.github+json"}});
      if (r.status === 404) return [];
      if (!r.ok) throw new Error("GitHub " + r.status);
      const l = await r.json(); return Array.isArray(l) ? l.filter(f => f.type === "file").map(f => f.name) : [];
    },
    async creer(p, contenu, message) {   // un fichier neuf (jamais d'écrasement : un nom unique à chaque fois)
      const b = new TextEncoder().encode(contenu);
      let bin = ""; for (let i = 0; i < b.length; i += 0x8000) bin += String.fromCharCode(...b.subarray(i, i + 0x8000));
      const r = await fetch(url(p), {method: "PUT", headers: {...entetes, accept: "application/vnd.github+json", "content-type": "application/json"},
        body: JSON.stringify({message, branch: BRANCHE, content: btoa(bin)})});
      return r.status === 201 || r.status === 200;
    },
  };
}

/* (14/12) Firebase Cloud Messaging : un jeton OAuth signé avec la clé du compte de service (gardé une heure), puis le message au sujet de la montre.
   Priorité haute : Android réveille l'appli de la montre et la laisse lancer son service du cœur. */
let JETON_FCM = null;
const b64url = octets => { let s = ""; for (let i = 0; i < octets.length; i += 0x8000) s += String.fromCharCode(...octets.subarray(i, i + 0x8000)); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); };
async function jetonFcm(compte) {
  if (JETON_FCM && JETON_FCM.fin > Date.now() + 60e3) return JETON_FCM.t;
  const enc = new TextEncoder(), maint = Math.floor(Date.now() / 1000);
  const corps = b64url(enc.encode(JSON.stringify({alg: "RS256", typ: "JWT"}))) + "." + b64url(enc.encode(JSON.stringify({iss: compte.client_email,
    scope: "https://www.googleapis.com/auth/firebase.messaging", aud: "https://oauth2.googleapis.com/token", iat: maint, exp: maint + 3600})));
  const der = Uint8Array.from(atob(compte.private_key.replace(/-----[^-]+-----|\s/g, "")), c => c.charCodeAt(0));
  const cle = await crypto.subtle.importKey("pkcs8", der, {name: "RSASSA-PKCS1-v1_5", hash: "SHA-256"}, false, ["sign"]);
  const jwt = corps + "." + b64url(new Uint8Array(await crypto.subtle.sign("RSASSA-PKCS1-v1_5", cle, enc.encode(corps))));
  const r = await fetch("https://oauth2.googleapis.com/token", {method: "POST", headers: {"content-type": "application/x-www-form-urlencoded"},
    body: "grant_type=urn%3Aietf%3Aparams%3Aoauth%3Agrant-type%3Ajwt-bearer&assertion=" + jwt});
  if (!r.ok) throw new Error("Google " + r.status);
  const o = await r.json();
  JETON_FCM = {t: o.access_token, fin: Date.now() + (o.expires_in || 3600) * 1000};
  return JETON_FCM.t;
}
async function reveillerMontre(env, lien, a, m = "velo") {
  const compte = JSON.parse(env.FCM_COMPTE);
  const r = await fetch(`https://fcm.googleapis.com/v1/projects/${compte.project_id}/messages:send`, {method: "POST",
    headers: {authorization: `Bearer ${await jetonFcm(compte)}`, "content-type": "application/json"},
    body: JSON.stringify({message: {topic: "coeur-" + lien, data: {a, m, t: String(Date.now())}, android: {priority: "high", ttl: "120s"}}})});
  return r.ok;
}

/* qui est connecté -> {joueur, prefixe, inscrit} */
async function quiEst(adresse, env, gh) {
  const id = (await sha256("sante:" + adresse)).slice(0, 12);
  if (env.PROPRIETAIRE_ID && id === env.PROPRIETAIRE_ID) return {joueur: KIKI, prefixe: "", inscrit: true};
  const registre = await gh.lire("data/joueurs.json") || {};
  return registre[id] ? {joueur: id, prefixe: `data/joueurs/${id}/`, inscrit: true} : {joueur: id, prefixe: null, inscrit: false};
}

const dateParis = decalage => new Intl.DateTimeFormat("en-CA", {timeZone: "Europe/Paris"}).format(new Date(Date.now() + decalage * 864e5));
const nomUnique = () => new Date().toISOString().replace(/[-:T]/g, "").slice(0, 14) + "-" + crypto.randomUUID().slice(0, 8);

async function moi(qui, gh) {
  const p = qui.prefixe;
  const [seances, autres, records, lien, dresseur, registre, jourAuj, jourHier, pese] = await Promise.all([
    gh.lire(p + FICHIERS.seances), gh.lire(p + FICHIERS.autres), gh.lire(p + FICHIERS.records), gh.lire(p + FICHIERS.lien),
    gh.lire(`data/dresseurs/${qui.joueur}.json`), gh.lire("data/joueurs.json"), gh.lire(`data/riviere/jour/${dateParis(0)}.json`), gh.lire(`data/riviere/jour/${dateParis(-1)}.json`),
    gh.lire(p + FICHIERS.poids).catch(() => null)]);
  const jour = jourAuj || jourHier;
  let recordsDeTous = {}, dresseursDeTous = {};
  if (jour) {   // le classement du jour : le meilleur tour de chaque joueur, et sa carte (pseudo, couleurs)
    const tous = [KIKI, ...Object.keys(registre || {}).sort()];
    const lus = await Promise.all(tous.map(i => Promise.all([gh.lire((i === KIKI ? "" : `data/joueurs/${i}/`) + FICHIERS.records).catch(() => null), gh.lire(`data/dresseurs/${i}.json`).catch(() => null)])));
    tous.forEach((i, k) => { recordsDeTous[i] = lus[k][0]; dresseursDeTous[i] = lus[k][1]; });
  }
  return {api: true, inscrit: true, poids: poidsValide(pese), ...donneesDuJoueur({joueur: qui.joueur, seances, autres, records, dresseur, lien: (lien || {}).lien, jour, recordsDeTous, dresseursDeTous})};
}

/* les sorties à vélo, celles qui viennent d'être déposées comprises (20 au plus : montre.py les range toutes les quelques minutes) */
async function velo(qui, gh) {
  const boite = `${qui.prefixe}data/riviere/a_ranger`;
  const [autres, noms] = await Promise.all([gh.lire(qui.prefixe + FICHIERS.autres), gh.lister(boite).catch(() => [])]);
  const deposees = await Promise.all(noms.slice(-20).map(n => gh.lire(`${boite}/${n}`).catch(() => null)));
  return statsVelo([...((autres || {}).seances || []), ...deposees.flat().map(e => e && e.seance).filter(Boolean)]);
}

/* un fichier envoyé depuis la page /api/envoyer : le corps (du base64) passe tel quel vers GitHub, encadré par ce que le serveur choisit */
async function envoyerFichier(request, env) {
  const taille = +request.headers.get("content-length") || 0;
  if (!request.body || taille > FICHIER_MAX) return json({erreur: taille ? "Fichier trop gros." : "Fichier vide."}, 413);
  const nom = (new URL(request.url).searchParams.get("nom") || "fichier").normalize("NFKD").replace(/[^\w.+-]+/g, "_").slice(-80) || "fichier";
  const chemin = `envois/${nomUnique()}-${nom}`, enc = new TextEncoder();
  const tete = enc.encode(JSON.stringify({message: "pathetico : un fichier envoyé par Kiki", branch: BRANCHE_FICHIERS}).slice(0, -1) + ',"content":"'), fin = enc.encode('"}');
  const {readable, writable} = new FixedLengthStream(tete.length + taille + fin.length);
  (async () => { const w = writable.getWriter(); await w.write(tete); const r = request.body.getReader();
    for (;;) { const {done, value} = await r.read(); if (done) break; await w.write(value); } await w.write(fin); await w.close(); })().catch(() => {});
  const r = await fetch(`https://api.github.com/repos/${DEPOT}/contents/${chemin}`, {method: "PUT", body: readable,
    headers: {"authorization": `Bearer ${env.GITHUB_TOKEN}`, "user-agent": "pathetico", "x-github-api-version": "2022-11-28", accept: "application/vnd.github+json", "content-type": "application/json"}});
  return r.status === 201 || r.status === 200 ? json({ok: true, chemin: `${BRANCHE_FICHIERS} / ${chemin}`}) : json({erreur: "GitHub refuse (" + r.status + ")."}, 502);
}

/* (2/01/2027) le rapport du vélo d'un ami (Bulle B, son home trainer) : rangé à côté de ceux de Kiki, sous un nom à part. Un ami n'envoie que ça : 700 Ko au plus, du
   base64 vérifié (celui de Kiki passe sans être lu), nom et branche choisis ici */
export const rapportValide = (nom, t) => nom === "rapport-velo.txt" && t.length > 0 && t.length <= 700000 && t.length % 4 === 0 && /^[A-Za-z0-9+/]+={0,2}$/.test(t);
async function rapportAmi(request, env, qui) {
  if (+request.headers.get("content-length") > 700000) return json({erreur: "Rapport trop gros."}, 413);
  const t = await request.text(); if (!rapportValide(new URL(request.url).searchParams.get("nom"), t)) return json({erreur: "Réservé à Kiki."}, 403);
  const chemin = `envois/${nomUnique()}-ami-${qui.joueur.slice(0, 6)}-rapport.txt`;
  const r = await fetch(`https://api.github.com/repos/${DEPOT}/contents/${chemin}`, {method: "PUT", body: JSON.stringify({message: "bulle : le rapport du vélo d'un ami", branch: BRANCHE_FICHIERS, content: t}),
    headers: {"authorization": `Bearer ${env.GITHUB_TOKEN}`, "user-agent": "pathetico", "x-github-api-version": "2022-11-28", accept: "application/vnd.github+json", "content-type": "application/json"}});
  return r.status === 201 ? json({ok: true}) : json({erreur: "GitHub refuse (" + r.status + ")."}, 502);
}

export {adresseVerifiee, json, sha256};   // pour salle.js
export async function onRequest({request, env, params}) {
  const route = [].concat(params.chemin || []).join("/");
  if (!env.GITHUB_TOKEN) return json({erreur: "Le serveur n'est pas encore réglé (GITHUB_TOKEN)."}, 503);
  const adresse = await adresseVerifiee(request);
  if (!adresse) return json({erreur: "Connexion inconnue : recharge la page pour te reconnecter."}, 401);
  const gh = github(env);
  try {
    const qui = await quiEst(adresse, env, gh);
    if (route === "envoyer" && request.method === "GET") return qui.joueur === KIKI ? new Response(PAGE_ENVOI, {headers: {"content-type": "text/html; charset=utf-8", "cache-control": "no-store"}}) : json({erreur: "Réservé à Kiki."}, 403);
    if (route === "fichier" && request.method === "POST") return qui.joueur === KIKI ? await envoyerFichier(request, env) : await rapportAmi(request, env, qui);
    if (route === "redzone" && request.method === "GET") return qui.joueur === KIKI ? json(await gh.lire("data/redzone.json") || {erreur: "Pas encore de résumé des pronos."}) : json({erreur: "Réservé à Kiki."}, 403);
    if (route === "coeur" && request.method === "POST") {
      if (qui.joueur !== KIKI) return json({erreur: "Réservé à Kiki."}, 403);
      if (!env.FCM_COMPTE) return json({erreur: "Le réveil de la montre n'est pas encore réglé (FCM_COMPTE)."}, 503);
      let a = null, m = "velo"; try { const o = JSON.parse(await request.text()) || {}; a = o.a; if (o.m) m = o.m; } catch (e) { /* illisible */ }
      if (!["velo", "rameur", "elliptique"].includes(m)) return json({erreur: "Machine inconnue."}, 400);
      if (!["debut", "encore", "fin"].includes(a)) return json({erreur: "Demande inconnue."}, 400);
      const lien = String((await gh.lire(FICHIERS.lien) || {}).lien || "");
      if (!/^[0-9a-f]{8,64}$/.test(lien)) return json({erreur: "Pas encore de lien de la montre."}, 409);
      return await reveillerMontre(env, lien, a, m) ? json({ok: true, lien}) : json({erreur: "Firebase refuse."}, 502);
    }
    if (route === "moi" && request.method === "GET") return json(qui.inscrit ? await moi(qui, gh) : {api: true, inscrit: false});
    if (!qui.inscrit) return json({erreur: "Ton compte n'est pas encore inscrit à Poké Fit : relie d'abord ta montre dans l'appli."}, 403);
    if (route === "velo" && request.method === "GET") return json(await velo(qui, gh));
    if (route === "seance" && request.method === "POST") {
      const corps = await request.text();
      if (corps.length > 900000) return json({erreur: "Séance trop grosse."}, 413);
      let liste; try { liste = JSON.parse(corps); } catch (e) { return json({erreur: "Séance illisible."}, 400); }
      if (!envoiValide(liste)) return json({erreur: "Séance mal formée."}, 400);
      const ok = await gh.creer(`${qui.prefixe}data/riviere/a_ranger/${nomUnique()}.json`, JSON.stringify(liste), "pathetico : une séance à ranger");
      return ok ? json({ok: true, ids: liste.map(e => e.seance.id)}) : json({erreur: "GitHub refuse l'écriture : réessaie plus tard."}, 502);
    }
    if (route === "signalement" && request.method === "POST") {
      let liste; try { liste = JSON.parse(await request.text()); } catch (e) { return json({erreur: "Illisible."}, 400); }
      liste = (Array.isArray(liste) ? liste : []).filter(signalementValide).slice(0, 20);
      const faits = [];
      for (const s of liste) if (await gh.creer(`${qui.prefixe}data/riviere/signalements/${s.id}-${crypto.randomUUID().slice(0, 4)}.json`, JSON.stringify(s), "riviere : un défaut signalé")) faits.push(s.id);
      return json({ok: true, ids: faits});
    }
    return json({erreur: "Adresse inconnue."}, 404);
  } catch (e) {
    return json({erreur: "Le serveur n'arrive pas à lire tes fichiers pour l'instant."}, 502);
  }
}
