/* ============ la salle « Rouler à deux » de Bulle (16/12, étape 19 du plan) ============
   Une seule salle, pour Kiki et ses amis. Elle ne calcule rien de la course : elle dit qui est là, donne le départ et fait passer à l'autre
   l'état de chacun (jeu/duo.js). Rien n'est enregistré : ce qu'elle sait d'un joueur vit avec sa connexion (serializeAttachment), donc elle
   peut s'endormir entre deux messages sans rien perdre. Qui parle : « x-joueur », posé par functions/api/salle.js après Access ; jamais la page.
     GET sans WebSocket   {joueurs: [{nom, circuit, roule}]} : pour dire « Kiki t'attend » à l'accueil
     un joueur envoie     [1, n, …] son état (duo.js), relayé tel quel ; {k: "ici", nom, circuit, pret, roule} tout ou partie ; {k: "tenue", tenue} relayé ;
                          {k: "partir"} ; « ping » toutes les 20 s
     (arriver, « entre », prend le circuit de celui qui est déjà là ; changer de circuit ensuite vaut pour les deux)
     la salle envoie      {k: "salle", moi, joueurs: […]} à chaque changement ; {k: "depart", dans: ms, circuit} ; {e: id, m: [état]} ; {e: id, tenue} */
const PLACES = 2, DECOMPTE = 3500;   // jamais « export » ici : Cloudflare refuse tout export qui n'est ni une classe ni un serveur
const ETAT = /^\[[-\d,]{10,160}\]$/, CIRCUIT = /^[a-z0-9-]{1,40}$/;
const json = (o, status = 200) => new Response(JSON.stringify(o), {status, headers: {"content-type": "application/json; charset=utf-8", "cache-control": "no-store"}});

/* une connexion morte sans le dire (Wi-Fi coupé) : la page envoie « ping » toutes les 20 s ; plus rien depuis 65 s = parti */
const MUET = 65000;

export {Partage} from "./partage.js";   // (24/12) la boîte du partage de Bulle B : une autre classe, la salle n'en sait rien
export class Salle {
  constructor(ctx) { this.ctx = ctx; ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair("ping", "pong")); }   // répondu sans réveiller la salle
  /* les présents : une connexion par joueur (la dernière) */
  liste() { return this.ctx.getWebSockets().map(ws => ({ws, j: ws.deserializeAttachment()}))
    .filter(x => x.j && !x.j.parti && Date.now() - Math.max(x.j.arrive, +(this.ctx.getWebSocketAutoResponseTimestamp(x.ws) || 0)) < MUET); }
  dire(ws, o) { try { ws.send(typeof o === "string" ? o : JSON.stringify(o)); } catch (e) {} }
  annoncer() { const l = this.liste(), joueurs = l.map(x => x.j); for (const {ws, j} of l) this.dire(ws, {k: "salle", moi: j.id, joueurs}); }

  async fetch(request) {
    const l = this.liste(), id = request.headers.get("x-joueur");
    if (request.headers.get("upgrade") !== "websocket") return json({joueurs: l.filter(x => x.j.id !== id).map(({j}) => ({nom: j.nom, circuit: j.circuit, roule: j.roule}))});
    if (!id) return json({erreur: "Joueur inconnu."}, 401);
    const avant = l.filter(x => x.j.id === id);
    if (!avant.length && l.length >= PLACES) return json({erreur: "La salle est pleine."}, 409);
    const [client, serveur] = Object.values(new WebSocketPair());
    // le même joueur revient (coupure, autre onglet) : il reprend sa place, l'ancienne connexion se tait
    const reste = avant.length ? avant[0].j : {id, nom: "", circuit: null, pret: 0, roule: false};
    for (const a of avant) { a.ws.serializeAttachment({parti: true}); try { a.ws.close(4001, "remplacé"); } catch (e) {} }
    this.ctx.acceptWebSocket(serveur); serveur.serializeAttachment({...reste, arrive: Date.now()}); this.annoncer();
    return new Response(null, {status: 101, webSocket: client});
  }

  webSocketMessage(ws, texte) {
    const j = ws.deserializeAttachment(); if (!j || j.parti || typeof texte !== "string" || texte.length > 6000) return;
    if (texte[0] === "[") { if (ETAT.test(texte)) for (const x of this.liste()) if (x.ws !== ws) this.dire(x.ws, `{"e":"${j.id}","m":${texte}}`); return; }
    let o; try { o = JSON.parse(texte); } catch (e) { return; }
    if (!o || typeof o !== "object") return;
    const l = this.liste();
    if (o.k === "ici") {
      if (typeof o.nom === "string") j.nom = o.nom.replace(/[<>&"]/g, "").trim().slice(0, 20);
      if (typeof o.roule === "boolean") j.roule = o.roule;   // après une coupure, il roulait encore ; ou il a fini
      if (Number.isFinite(o.pret)) j.pret = Math.max(0, Math.min(100, Math.round(o.pret)));
      if (typeof o.circuit === "string" && CIRCUIT.test(o.circuit) && o.circuit !== j.circuit) {   // changer de circuit vaut pour les deux, chacun le prépare
        const la = o.entre && l.find(x => x.ws !== ws && x.j.circuit);
        j.circuit = la ? la.j.circuit : o.circuit; if (!Number.isFinite(o.pret) || j.circuit !== o.circuit) j.pret = 0;
        if (!o.entre) for (const x of l) if (x.ws !== ws && x.j.circuit !== o.circuit && !x.j.roule) { x.j.circuit = o.circuit; x.j.pret = 0; x.ws.serializeAttachment(x.j); }
      }
    } else if (o.k === "partir") {
      if (l.length < 2 || l.some(x => x.j.pret < 100 || x.j.circuit !== j.circuit || x.j.roule)) return this.annoncer();   // tout le monde est là, prêt, sur le même circuit
      for (const x of l) { x.j.roule = true; x.ws.serializeAttachment(x.j); this.dire(x.ws, {k: "depart", dans: DECOMPTE, circuit: j.circuit}); }
      this.annoncer(); return;
    } else if (o.k === "tenue") { for (const x of l) if (x.ws !== ws) this.dire(x.ws, {e: j.id, tenue: o.tenue || null}); return; }
    else return;
    ws.serializeAttachment(j); this.annoncer();
  }
  webSocketClose(ws) { ws.serializeAttachment({parti: true}); try { ws.close(); } catch (e) {} this.annoncer(); }
  webSocketError(ws) { this.webSocketClose(ws); }
}
export default {fetch: () => new Response("Rien ici.", {status: 404})};
