/* ============ le cœur de la montre, en direct ============
   La montre envoie son cœur sur deux relais publics (MQTT), que la page écoute tous les deux ; le sujet est D.lien, donné par le serveur
   (sans lien : rien). Elle se réveille toute seule quand le jeu s'ouvre (POST /api/coeur). */
const LIEN = PARAMS.get("lien") || D.lien;
const MONTRE = {vu: 0, h: 0, coeurMontre: false, sujet: LIEN ? "pokefit/velo/" + LIEN : null};
const RELAIS = ["wss://broker.hivemq.com:8884/mqtt", "wss://broker.emqx.io:8084/mqtt"];

/* un client MQTT 3.1.1 minimal : se connecter, s'abonner, recevoir ; il se reconnecte tout seul */
function ecouterRelais(url) {
  const enc = new TextEncoder(), dec = new TextDecoder();
  const lg = n => { const o = []; do { let d = n % 128; n = Math.floor(n / 128); if (n) d |= 128; o.push(d); } while (n); return o; };
  const ch = s => { const b = enc.encode(s); return [b.length >> 8, b.length & 255, ...b]; };
  const paquet = (type, corps) => new Uint8Array([type, ...lg(corps.length), ...corps]);
  let ws, ping, tampon = new Uint8Array(0);
  const ouvrir = () => {
    try { ws = new WebSocket(url, "mqtt"); } catch (e) { setTimeout(ouvrir, 5000); return; }
    ws.binaryType = "arraybuffer";
    ws.onopen = () => {
      ws.send(paquet(0x10, [...ch("MQTT"), 4, 2, 0, 60, ...ch("bulle-" + Math.random().toString(36).slice(2, 10))]));
      ws.send(paquet(0x82, [0, 1, ...ch(MONTRE.sujet), 0]));
      ping = setInterval(() => { try { ws.send(new Uint8Array([0xC0, 0])); } catch (e) {} }, 30000);
    };
    ws.onmessage = e => {   // les paquets peuvent arriver coupés ou collés : on les recolle, puis on les lit un par un
      const b = new Uint8Array(e.data), t = new Uint8Array(tampon.length + b.length); t.set(tampon); t.set(b, tampon.length); tampon = t;
      for (;;) {
        let i = 1, n = 0, m = 1, d; do { if (i >= tampon.length) return; d = tampon[i++]; n += (d & 127) * m; m *= 128; } while (d & 128);
        if (tampon.length < i + n) return;
        const tete = tampon[0], p = tampon.slice(i, i + n), type = tete >> 4; tampon = tampon.slice(i + n);
        if (type === 3) { const l = (p[0] << 8) | p[1], q = (tete >> 1) & 3; try { recu(JSON.parse(dec.decode(p.subarray(2 + l + (q ? 2 : 0))))); } catch (x) {} }
      }
    };
    ws.onclose = () => { clearInterval(ping); tampon = new Uint8Array(0); setTimeout(ouvrir, 4000); };
    ws.onerror = () => { try { ws.close(); } catch (e) {} };
  };
  ouvrir();
}

function recu(m) { if (!m) return; MONTRE.vu = performance.now(); if (m.h > 0) { MONTRE.h = m.h; MONTRE.coeurMontre = true; } }   // jamais de tri à l'heure : l'horloge de l'appareil peut être décalée
/* les poignées du vélo mesurent aussi un cœur, souvent faux : dès que la montre a donné le sien, elle seule compte (si elle se tait, la case
   disparaît, jamais celui des poignées) */
function coeurDuVelo(h) {
  if (!(h > 0) || MONTRE.coeurMontre) return;
  BT.coeur = h; MONTRE.h = h; MONTRE.vu = performance.now();
}
/* « debut » à l'ouverture, « encore » toutes les 8 min (sinon la montre s'arrête seule après 15 min), « fin » après 10 min de menu sans
   rouler, ou quand la page se cache ou se ferme */
const REVEIL = {actif: false, dernier: 0, depuis: 0, vu: Date.now(), MENU: 600000};
function reveilMontre(a) {
  try { fetch("/api/coeur", {method: "POST", headers: {"content-type": "application/json"}, body: JSON.stringify({a, m: "velo"}), credentials: "same-origin", keepalive: true}).catch(() => {}); } catch (e) {}
}
function majReveil() {
  const visible = document.visibilityState === "visible";
  if (S.mode && visible) REVEIL.vu = Date.now();   // en course : les 10 min de menu repartent de maintenant
  const voulu = visible && Date.now() - REVEIL.vu < REVEIL.MENU;
  if (voulu && (!REVEIL.actif || Date.now() - REVEIL.dernier > 480000)) {
    if (!REVEIL.actif) REVEIL.depuis = performance.now();
    reveilMontre(REVEIL.actif ? "encore" : "debut"); REVEIL.actif = true; REVEIL.dernier = Date.now();
  } else if (!voulu && REVEIL.actif) { reveilMontre("fin"); REVEIL.actif = false; }
}
if (MONTRE.sujet && D.api && D.inscrit) {
  majReveil(); setInterval(majReveil, 5000);
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") REVEIL.vu = Date.now(); majReveil(); });
  addEventListener("pagehide", () => { if (REVEIL.actif) { reveilMontre("fin"); REVEIL.actif = false; } });
}
if (MONTRE.sujet) RELAIS.forEach(ecouterRelais);
