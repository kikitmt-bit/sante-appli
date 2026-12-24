/* ============ la boîte du partage de Bulle B (24/12) ============
   La dernière image de sortie d'un joueur, et rien d'autre : la suivante la remplace. Un Durable Object par joueur, dans le même Worker que la salle (salle.js), sans rien lui changer.
   Aucune adresse publique : seul le serveur de Pages lui parle (pages_partage.js), après Access.
     POST  une image JPEG (1,5 Mo au plus) -> {ok: true} ;   GET  l'image, ou 404 */
const PLUS_GROS = 1.5e6, ENTETES = {"cache-control": "no-store", "x-content-type-options": "nosniff"};
const dire = (o, status = 200) => new Response(JSON.stringify(o), {status, headers: {...ENTETES, "content-type": "application/json; charset=utf-8"}});

export class Partage {
  constructor(ctx) { this.ctx = ctx; }
  async fetch(request) {
    if (request.method === "POST") {
      const o = new Uint8Array(await request.arrayBuffer());
      if (o.length > PLUS_GROS || o[0] !== 0xff || o[1] !== 0xd8 || o[2] !== 0xff) return dire({erreur: "Ce n'est pas une image JPEG de moins de 1,5 Mo."}, 400);
      await this.ctx.storage.put("image", o); return dire({ok: true});
    }
    const o = await this.ctx.storage.get("image");
    return o ? new Response(o, {headers: {...ENTETES, "content-type": "image/jpeg"}}) : dire({erreur: "Pas encore d'image."}, 404);
  }
}
