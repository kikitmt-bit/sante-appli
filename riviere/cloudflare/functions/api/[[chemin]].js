/* ============ Pathetico : le petit serveur de Cloudflare (étape 18 du plan, lot 2, 29/11) ============
   Il tourne chez Cloudflare (Pages Functions, formule gratuite), sur la même adresse que le jeu, donc derrière la même porte (Access).
     GET  /api/moi          ce que la page reçoit au démarrage : lien de la montre, mètres par coup, dernières séances, records, couleurs du
                            dresseur, circuit du jour et son classement (comme l'appli Streamlit)
     POST /api/seance       une séance finie : déposée telle quelle dans la boîte du joueur (data/riviere/a_ranger/ de son dossier) ; le calcul
                            de la montre (montre.py, lancé toutes les quelques minutes) la range comme celles de l'appli (seances_rameur.ranger)
     POST /api/signalement  les défauts signalés (bouton ⚑) : data/riviere/signalements/ de son dossier
   Qui parle : l'adresse vérifiée par Access (jeton signé, contrôlé ici) ; Kiki = PROPRIETAIRE_ID, un ami = son identifiant (sha256 de
   « sante:<adresse> », comme app.py) s'il est inscrit (data/joueurs.json). Chacun ne lit et n'écrit que son dossier ; des autres, seulement
   leurs records et leur carte du dresseur (le classement du jour), comme dans l'appli. Jamais aucune donnée de santé.
   Secrets (posés par .github/workflows/pathetico.yml) : GITHUB_TOKEN (lecture et écriture du dépôt privé), PROPRIETAIRE_ID. */
import {donneesDuJoueur, envoiValide, signalementValide, KIKI} from "../../logique.js";

const DEPOT = "kikitmt-bit/sante", BRANCHE = "data";
const EQUIPE = "nameless-wood-938d.cloudflareaccess.com";                                   // la porte d'entrée (Zero Trust)
const AUD = "59e3ac9e993c51033569d55497d170041e3c627c82598632865413c6528aebdb";             // l'application « Pathetico » d'Access
const FICHIERS = {seances: "data/rameur/seances.json", autres: "data/machines/seances.json", records: "data/riviere/records.json", lien: "data/riviere/lien.json"};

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
    async creer(p, contenu, message) {   // un fichier neuf (jamais d'écrasement : un nom unique à chaque fois)
      const b = new TextEncoder().encode(contenu);
      let bin = ""; for (let i = 0; i < b.length; i += 0x8000) bin += String.fromCharCode(...b.subarray(i, i + 0x8000));
      const r = await fetch(url(p), {method: "PUT", headers: {...entetes, accept: "application/vnd.github+json", "content-type": "application/json"},
        body: JSON.stringify({message, branch: BRANCHE, content: btoa(bin)})});
      return r.status === 201 || r.status === 200;
    },
  };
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
  const [seances, autres, records, lien, dresseur, registre, jourAuj, jourHier] = await Promise.all([
    gh.lire(p + FICHIERS.seances), gh.lire(p + FICHIERS.autres), gh.lire(p + FICHIERS.records), gh.lire(p + FICHIERS.lien),
    gh.lire(`data/dresseurs/${qui.joueur}.json`), gh.lire("data/joueurs.json"), gh.lire(`data/riviere/jour/${dateParis(0)}.json`), gh.lire(`data/riviere/jour/${dateParis(-1)}.json`)]);
  const jour = jourAuj || jourHier;
  let recordsDeTous = {}, dresseursDeTous = {};
  if (jour) {   // le classement du jour : le meilleur tour de chaque joueur, et sa carte (pseudo, couleurs)
    const tous = [KIKI, ...Object.keys(registre || {}).sort()];
    const lus = await Promise.all(tous.map(i => Promise.all([gh.lire((i === KIKI ? "" : `data/joueurs/${i}/`) + FICHIERS.records).catch(() => null), gh.lire(`data/dresseurs/${i}.json`).catch(() => null)])));
    tous.forEach((i, k) => { recordsDeTous[i] = lus[k][0]; dresseursDeTous[i] = lus[k][1]; });
  }
  return {api: true, inscrit: true, ...donneesDuJoueur({joueur: qui.joueur, seances, autres, records, dresseur, lien: (lien || {}).lien, jour, recordsDeTous, dresseursDeTous})};
}

export async function onRequest({request, env, params}) {
  const route = [].concat(params.chemin || []).join("/");
  if (!env.GITHUB_TOKEN) return json({erreur: "Le serveur n'est pas encore réglé (GITHUB_TOKEN)."}, 503);
  const adresse = await adresseVerifiee(request);
  if (!adresse) return json({erreur: "Connexion inconnue : recharge la page pour te reconnecter."}, 401);
  const gh = github(env);
  try {
    const qui = await quiEst(adresse, env, gh);
    if (route === "moi" && request.method === "GET") return json(qui.inscrit ? await moi(qui, gh) : {api: true, inscrit: false});
    if (!qui.inscrit) return json({erreur: "Ton compte n'est pas encore inscrit à Poké Fit : relie d'abord ta montre dans l'appli."}, 403);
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
