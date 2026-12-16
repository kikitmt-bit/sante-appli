// Depuis la racine du dépôt : node tests/salle_duo.mjs
// Deux joueurs dans la vraie salle (salle.js) avec la vraie liaison du jeu (duo.js) ; seul le réseau est faux (80 ms + gigue, coupures). Temps simulé.
import fs from "node:fs"; import assert from "node:assert/strict";
let T = 0, n = 0; const agenda = [], plus = (f, ms, rep) => { const a = {t: T + ms, f, rep, n: ++n}; agenda.push(a); return a; };
const avancer = ms => { const fin = T + ms; for (;;) { agenda.sort((a, b) => a.t - b.t || a.n - b.n); if (!agenda.length || agenda[0].t > fin) break; const a = agenda.shift(); T = a.t; if (a.rep) plus(a.f, a.rep, a.rep); a.f(); } T = fin; };
let g = 7; const hasard = () => (g = g * 16807 % 2147483647) / 2147483647;
globalThis.setTimeout = (f, ms) => plus(f, ms); globalThis.clearTimeout = a => { const i = agenda.indexOf(a); if (i >= 0) agenda.splice(i, 1); }; globalThis.setInterval = (f, ms) => plus(f, ms, ms); Date.now = () => 1e12 + T;

// le morceau de Cloudflare dont la salle se sert
globalThis.WebSocketRequestResponsePair = class { constructor(a, b) { this.a = a; this.b = b; } };
globalThis.WebSocketPair = class { constructor() { this[0] = {}; this[1] = {att: null, serializeAttachment(o) { this.att = JSON.stringify(o); }, deserializeAttachment() { return JSON.parse(this.att); }, send(t) { if (this.vers) this.vers.arrive(t); else (this.tot = this.tot || []).push(t); }, close(c = 1000) { this.vers.ferme(c); }}; this[0].serveur = this[1]; } };
const R0 = Response; globalThis.Response = class extends R0 { constructor(b, o) { super(b, o && o.status === 101 ? {status: 200} : o); if (o && o.webSocket) { this.ws = o.webSocket; } } };
const ctx = {l: [], auto: null, getWebSockets() { return [...this.l]; }, acceptWebSocket(s) { this.l.push(s); }, setWebSocketAutoResponse(p) { this.auto = p; }, getWebSocketAutoResponseTimestamp: s => s.ping || null};
const {Salle} = await import("../riviere/cloudflare/salle/salle.js"), DUO = new Function(fs.readFileSync("riviere/jeu/duo.js", "utf8") + "\nreturn DUO;")();
let salle = new Salle(ctx); const reveiller = () => { salle = new Salle(ctx); };   // Cloudflare l'endort et la recrée : elle ne doit rien perdre
const demander = (id, ws) => salle.fetch({headers: new Headers({"x-joueur": id, ...(ws ? {upgrade: "websocket"} : {})})});

function reseau(id) {   // le WebSocket d'un joueur : tout arrive dans l'ordre, en retard ; couper() ferme, muet = le Wi-Fi meurt sans prévenir
  const N = {retard: 80, muet: false, ws: null, refus: 0};
  const file = f => { const t = Math.max(N.dernier || 0, T + N.retard + hasard() * 60); N.dernier = t; plus(f, t - T); };
  N.WS = class { constructor() { this.readyState = 0; N.ws = this; if (N.muet) { this.mort = true; plus(() => this.onclose({code: 1006}), 5000); return; } N.attente = demander(id, true).then(r => { if (!r.ws) { N.refus++; this.mort = true; return plus(() => this.onclose({code: 1006}), 10); }
      this.s = r.ws.serveur; this.s.vers = this; file(() => { this.readyState = 1; this.onopen(); }); for (const t of [...this.s.tot || [], ...this.avant || []]) this.arrive(t); }); }
    send(t) { if (N.muet) return; const s = this.s; file(() => { if (!ctx.l.includes(s)) return; if (t === ctx.auto.a) { s.ping = new Date(Date.now()); return this.arrive(ctx.auto.b); } salle.webSocketMessage(s, t); }); }
    arrive(t) { if (!this.s) return (this.avant = this.avant || []).push(t); if (!N.muet) file(() => { if (!this.mort) this.onmessage({data: t}); }); }
    ferme(c) { ctx.l = ctx.l.filter(x => x !== this.s); if (!this.mort && !N.muet) file(() => { if (this.mort) return; this.mort = true; this.readyState = 3; this.onclose({code: c}); }); }
    close() { if (this.mort) return; this.mort = true; this.readyState = 3; const s = this.s; plus(() => { if (ctx.l.includes(s)) { s.close = () => {}; ctx.l = ctx.l.filter(x => x !== s); salle.webSocketClose(Object.assign(s, {})); } }, N.muet ? 1e9 : 50); plus(() => this.onclose({code: 1006}), 1); } };
  return N;
}
// webSocketClose retire la connexion (Cloudflare le fait après l'appel)
const pas = async ms => { for (let k = 0; k < ms; k += 10) { avancer(10); await Promise.resolve(); await Promise.resolve(); await Promise.resolve(); await null; } };
function joueur(id, nom, retard) {
  const N = reseau(id); N.retard = retard; const J = {N, recus: [], departs: [], arrives: 0};
  J.L = DUO.Liaison({url: "x", WebSocket: N.WS, recu: m => { J.recus.push(m); J.T && J.T.recevoir(m, T); }, depart: () => J.departs.push(T), tenue: t => J.tenue = t, arrive: () => { J.arrives++; J.L.tenue({maillot: nom}); }}); return J;
}

const k = joueur("kiki", "Kiki", 30), a = joueur("ami", "Ami", 90);
k.L.entrer({nom: "Kiki", circuit: "velo-col", pret: 100}); await pas(1000);
assert.deepEqual(await (await demander("ami")).json(), {joueurs: [{nom: "Kiki", circuit: "velo-col", roule: false}]});   // l'accueil de l'ami : « Kiki t'attend »
assert.deepEqual(await (await demander("kiki")).json(), {joueurs: []});
k.L.partir(); await pas(500); assert.equal(k.departs.length, 0);   // seul, on ne part pas
a.L.entrer({nom: "<b>Ami</b>", circuit: "velo-paysages", pret: 40}); await pas(1000);
assert.deepEqual(a.L.joueurs.find(j => j.id === "ami"), {...a.L.joueurs.find(j => j.id === "ami"), circuit: "velo-col", pret: 0});   // il arrive avec un autre circuit : il prend le tien, à charger
assert.equal(k.L.autre.nom, "bAmi/b"); assert.equal(k.L.joueurs.find(j => j.id === "kiki").circuit, "velo-col");   // arriver ne change pas le circuit de l'autre
assert.equal(a.tenue.maillot, "Kiki"); assert.equal(k.tenue.maillot, "Ami"); assert.equal(k.arrives, 1);
a.L.dire({circuit: "velo-col", pret: 100}); await pas(500); k.L.dire({circuit: "velo-paysages"}); await pas(500); k.L.partir(); await pas(500);
assert.deepEqual(a.L.joueurs.map(j => [j.circuit, j.pret]), [["velo-paysages", 0], ["velo-paysages", 0]]); assert.equal(k.departs.length, 0);   // circuit changé pour les deux, plus personne n'est prêt
k.L.dire({pret: 100}); a.L.dire({pret: 100}); reveiller(); await pas(1000); a.L.partir(); await pas(1000);
assert.equal(k.departs.length, 1); assert.equal(a.departs.length, 1); const decalage = Math.abs(k.departs[0] - a.departs[0]); assert.ok(decalage < 200, decalage);
assert.equal((await demander("tiers", true)).status, 409);

// sur la route : 5 min, l'ami coupé 3 s puis 20 s, la salle endormie au milieu
const L = 6400, faire = (v0, w) => { const e = {s: 0, v: 0, geste: {n: 0, nom: ""}}; return dt => { e.v = v0 + 3 * Math.sin(T / w); e.s = (e.s + e.v * dt) % L; e.cadence = e.v > 8 ? 75 : 68; return e; }; };
const ek = faire(7, 9000), ea = faire(7.2, 7000), Ek = DUO.Emetteur(), Ea = DUO.Emetteur(); k.T = DUO.Tampon({L, avance: true}); a.T = DUO.Tampon({L, avance: true});
const ecarts = [], sauts = [], statuts = {}; let prec = null, coupe = 0, octets = 0, messages = 0;
for (let i = 0; i < 300 * 30; i++) {
  const t = i / 30; await pas(i % 3 ? 30 : 40);
  const a1 = ea(1 / 30), k1 = ek(1 / 30); if (i === 3000) { a1.geste = {n: 1, nom: "salut"}; } if (i === 4500) reveiller();
  if (t === 60 || t === 120) { coupe = t === 60 ? 3 : 20; a.N.muet = true; const w = a.N.ws; w.mort = true; w.readyState = 3; plus(() => { const s = w.s; ctx.l = ctx.l.filter(x => x !== s); s.vers = {arrive() {}, ferme() {}}; salle.webSocketClose(s); }, 200); plus(() => { a.N.muet = false; w.onclose({code: 1006}); }, coupe * 1000); }
  const m = Ea.faut(a1, T + 5e6), q = Ek.faut(k1, T); if (m) { messages++; octets += JSON.stringify(m).length; a.L.etatDe(m); } if (q) k.L.etatDe(q);
  const vu = k.T.lire(T, 1 / 30); statuts[vu.statut] = (statuts[vu.statut] || 0) + 1;
  if (vu.s !== undefined && t > 3 && vu.statut === "direct") { let d = a1.s - vu.s; d -= Math.round(d / L) * L; ecarts.push(Math.abs(d)); }
}
ecarts.sort((x, y) => x - y); const p = q => ecarts[Math.floor(ecarts.length * q)];
console.log(`départ décalé de ${Math.round(decalage)} ms · ${(messages / 300).toFixed(1)} messages/s de ${Math.round(octets / messages)} octets · écart à sa vraie place : ${p(.5).toFixed(1)} m (médiane), ${p(.95).toFixed(1)} m (95 %) · ${JSON.stringify(statuts)} · gestes ${k.T.bilan.gestes}`);
assert.ok(p(.5) < 1 && p(.95) < 2); assert.equal(k.T.bilan.gestes, 1); assert.equal(k.T.bilan.invalides, 0);
assert.equal(a.L.etat, "là"); assert.ok(k.L.joueurs.every(j => j.roule));   // après les coupures, il roule toujours avec toi
assert.ok(k.recus.length > 2500 && a.recus.length > 2500);

// deuxième onglet du même joueur : le premier se tait sans se rebrancher ; Wi-Fi mort sans prévenir : il disparaît au bout d'une minute
const a2 = joueur("ami", "Ami", 40); a2.L.entrer({nom: "Ami", pret: 100}); await pas(1500); assert.equal(a.L.etat, "remplacé"); assert.equal(a2.L.etat, "là"); assert.equal(ctx.l.length, 2); assert.ok(k.L.autre.roule);
a2.N.muet = true; await pas(80000); assert.deepEqual((await (await demander("tiers")).json()).joueurs.map(j => j.nom), ["Kiki"]);
k.L.fini(); await pas(500); assert.equal(k.L.joueurs.find(j => j.id === "kiki").roule, false);
k.L.sortir(); await pas(500); assert.equal(k.L.etat, "coupé");
console.log("salle : tout va bien"); process.exit(0);
