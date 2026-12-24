/* La salle « Rouler à deux » sur ce PC, pour essayer sans Cloudflare (16/12) : node outils/salle_locale.mjs [--ami] [port]
   Puis la page avec ?salle=8791 (?qui=autre dans un deuxième navigateur). --ami : un ami simulé entre, se prépare, part avec toi et roule à ton
   allure, un peu devant, un peu derrière ; --ami=coupe : il perd sa connexion 8 s toutes les 40 s. La vraie salle (serveur/salle.js). */
import http from "node:http"; import fs from "node:fs"; import crypto from "node:crypto";
const port = +process.argv.slice(2).find(a => /^\d+$/.test(a)) || 8791, ami = process.argv.find(a => a.startsWith("--ami"));
globalThis.WebSocketRequestResponsePair = class { constructor(a, b) { this.a = a; this.b = b; } };
globalThis.WebSocketPair = class { constructor() { this[0] = {}; this[1] = {att: null, tot: [], serializeAttachment(o) { this.att = JSON.stringify(o); }, deserializeAttachment() { return JSON.parse(this.att); },
  send(t) { if (this.prise) ecrire(this.prise, 1, Buffer.from(t)); else this.tot.push(t); }, close(c = 1000) { if (this.prise) { const b = Buffer.alloc(2); b.writeUInt16BE(c); ecrire(this.prise, 8, b); this.prise.end(); } }}; this[0].serveur = this[1]; } };
const R0 = Response; globalThis.Response = class extends R0 { constructor(b, o) { super(b, o && o.status === 101 ? {status: 200} : o); if (o && o.webSocket) this.ws = o.webSocket; } };
const ctx = {l: [], auto: null, getWebSockets() { return [...this.l]; }, acceptWebSocket(s) { this.l.push(s); }, setWebSocketAutoResponse(p) { this.auto = p; }, getWebSocketAutoResponseTimestamp: s => s.ping || null};
const {Salle} = await import("../serveur/salle.js"), salle = new Salle(ctx);
function ecrire(prise, type, d) { const h = d.length < 126 ? Buffer.from([128 | type, d.length]) : Buffer.from([128 | type, 126, d.length >> 8, d.length & 255]); try { prise.write(Buffer.concat([h, d])); } catch (e) {} }
const demande = (req, ws) => ({headers: new Headers({"x-joueur": new URL(req.url, "http://x").searchParams.get("qui") || "kiki", ...(ws ? {upgrade: "websocket"} : {})})});
const S = http.createServer(async (req, res) => { const r = await salle.fetch(demande(req)); res.writeHead(r.status, {"content-type": "application/json", "access-control-allow-origin": "*"}); res.end(await r.text()); });
S.on("upgrade", async (req, prise) => {
  const r = await salle.fetch(demande(req, true)); if (!r.ws) { prise.end("HTTP/1.1 409 Conflict\r\n\r\n"); return; }
  const s = r.ws.serveur, cle = crypto.createHash("sha1").update(req.headers["sec-websocket-key"] + "258EAFA5-E914-47DA-95CA-C5AB0DC85B11").digest("base64");
  prise.write("HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: " + cle + "\r\n\r\n"); s.prise = prise; for (const t of s.tot) s.send(t);
  let b = Buffer.alloc(0); const fin = () => { if (!ctx.l.includes(s)) return; ctx.l = ctx.l.filter(x => x !== s); s.close = () => {}; salle.webSocketClose(s); };
  prise.on("data", d => { b = Buffer.concat([b, d]);
    for (;;) { if (b.length < 6) return; let n = b[1] & 127, p = 2; if (n === 126) { n = b.readUInt16BE(2); p = 4; } if (b.length < p + 4 + n) return;
      const m = b.subarray(p, p + 4), t = Buffer.from(b.subarray(p + 4, p + 4 + n)).map((x, i) => x ^ m[i % 4]), type = b[0] & 15; b = b.subarray(p + 4 + n);
      if (type === 8) { fin(); prise.end(); } else if (type === 1) { const x = t.toString(); if (x === ctx.auto.a) { s.ping = new Date(); s.send(ctx.auto.b); } else if (ctx.l.includes(s)) salle.webSocketMessage(s, x); } } });
  prise.on("close", fin); prise.on("error", fin);
});
S.listen(port, () => console.log("salle locale sur le port " + port));

if (ami) {
  const DUO = new Function(fs.readFileSync(new URL("../code/course/duo.js", import.meta.url), "utf8") + "\nreturn DUO;")();
  let toi = null, t0 = 0, pret = 0, E = DUO.Emetteur(), e = {s: 0, lat: .6, v: 0, cadence: 0, effort: .5, geste: {n: 0, nom: ""}}, coupe = false;
  const L = DUO.Liaison({url: `ws://localhost:${port}/?qui=ami`, recu: m => { if (!coupe) toi = DUO.decoder(m); }, arrive: () => L.tenue(null), depart: m => { t0 = Date.now() + m.dans; e.s = null; L.dire({roule: true}); },
    change: l => { const moi = l.joueurs.find(j => j.id === l.moi); if (moi && moi.circuit !== l.fiche.circuit) { l.fiche.circuit = moi.circuit; pret = 0; } }});
  setTimeout(() => L.entrer({nom: "Tom", circuit: "velo-col", pret: 0}), 500);
  setInterval(() => { if (L.etat === "là" && pret < 100) { pret = Math.min(100, pret + 20); L.dire({pret}); } }, 1000);
  setInterval(() => { if (!t0 || !toi) return; const t = (Date.now() - t0) / 1000; if (e.s == null) e.s = toi.s; e.tour = toi.tour;
    const voulu = 9 * Math.sin(t / 9), d = toi.s + voulu - e.s; e.v = t < 0 ? 0 : Math.max(0, toi.v + (Math.abs(d) > 200 ? 0 : d * .4)); e.s += Math.abs(d) > 200 ? d : e.v / 30; e.cadence = e.v > .2 ? 74 : 0; e.arret = e.v < .1;
    if (Math.floor(t) % 25 === 12 && e.geste.n < Math.floor(t / 25) + 1) e.geste = {n: e.geste.n + 1, nom: "boire"};
    coupe = ami.endsWith("coupe") && t % 40 > 32; const m = E.faut(e, performance.now()); if (m && !coupe) L.etatDe(m); }, 33);
}
