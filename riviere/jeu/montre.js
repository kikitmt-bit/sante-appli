/* ============ la montre : chaque geste reconnu au poignet (un coup de rame, un tour d'elliptique) arrive ici, en direct ============ */
// La montre (appli « Capteurs », Rameur, ● Enregistrer) envoie ses coups sur deux relais publics (MQTT) ; la page écoute les deux par WebSocket
// et ne garde chaque coup qu'une fois (numéro du coup). Le sujet = D.lien (le même nom que l'ancien lien téléphone → tablette). Sans lien : rien.
const MONTRE = {fa: [], n: 0, vu: 0, h: 0, coups: 0, rattrapes: 0, suivi: false, sujet: (PARAMS.get("lien") || D.lien) ? "pokefit/" + MACHINE_NOM + "/" + (PARAMS.get("lien") || D.lien) : null};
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
      ws.send(paquet(0x10, [...ch("MQTT"), 4, 2, 0, 60, ...ch("pokefit-jeu-" + Math.random().toString(36).slice(2, 10))]));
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

/* un message de la montre : son état (toutes les 5 s) ou un geste. Chaque geste porte son numéro : si des messages se sont perdus
   en route (les deux relais à la fois), le trou se voit et les gestes manquants sont rattrapés, sans éclaboussure : la distance reste juste. */
function rattraper(n) {
  const manque = n - MONTRE.n; MONTRE.n = n;
  if (!MONTRE.suivi || manque < 1 || manque > 12) return 0;   // au premier contact, ou après un trop grand trou : on repart de ce numéro, sans rien inventer
  MONTRE.coups += manque; MONTRE.rattrapes += manque; for (let k = 0; k < manque; k++) coup(.5, true, facteurAmpli());
  return manque;
}
/* (18/11) l'amplitude du geste (cm, montre v28) → combien de fois les mètres habituels d'un geste. Médiane des 3 derniers : un geste mal
   mesuré ne fait pas sauter la vitesse. */
function facteurAmpli(a) {
  const A = MACHINE.ampli; if (!A) return 1;
  if (a > 0) { MONTRE.fa.push(clamp(a / A.ref, A.min, A.max)); if (MONTRE.fa.length > 3) MONTRE.fa.shift(); }
  if (!MONTRE.fa.length) return 1;
  const t = MONTRE.fa.slice().sort((x, y) => x - y); return t[(t.length - 1) >> 1];
}
/* (19/12, Kiki : 140 à la montre, 50 une seconde sur deux à l'écran) les poignées du vélo mesurent aussi un cœur, souvent faux, chaque seconde :
   dès que la montre a donné le sien, elle seule compte (si elle se tait, la case montre « -- », jamais celui des poignées). */
function coeurDuVelo(h) {
  if (!(h > 0) || MONTRE.coeurMontre) return;
  BT.coeur = h; MONTRE.h = h; MONTRE.vu = performance.now();
}
function recu(m) {
  if (!m) return;   // jamais de tri à l'heure : les relais ne gardent rien, et l'horloge du PC de Kiki avait 14 s d'avance le 11/11
  MONTRE.vu = performance.now(); if (m.h > 0) { MONTRE.h = m.h; MONTRE.coeurMontre = true; }
  const n = +m.n || 0;
  if (m.k === "etat" || m.k === "fin") {
    if (n < MONTRE.n - 3) MONTRE.n = n;          // une nouvelle séance sur la montre : ses gestes repartent de 1
    else if (n > MONTRE.n) rattraper(n);
    MONTRE.suivi = true; return;
  }
  if (m.k !== "coup" && m.k !== "tour") return;
  if (n <= MONTRE.n && MONTRE.n - n < 50) return;   // déjà reçu par l'autre relais (ou déjà rattrapé)
  if (n > MONTRE.n + 1) rattraper(n - 1);
  MONTRE.n = n; MONTRE.suivi = true; MONTRE.coups++;
  S.auto = false; majAuto();
  coup(clamp(.6 + ((+m.f || 1.9) - 1.9) * .8, .3, 1), false, facteurAmpli(+m.a || 0));   // la force relative du geste (vers 1,9 d'habitude), lue au poignet : elle compte peu
}

/* l'état à l'écran : la montre est-elle là ? */
function majMontre() {
  const el = $("hMontre"); if (!el) return;
  const la = MONTRE.vu && performance.now() - MONTRE.vu < 12000;
  if (MACHINE_NOM === "velo") { el.hidden = true; return; }   // à vélo, la montre n'envoie que le cœur (case CŒUR), sans rien lancer sur elle
  el.classList.toggle("la", !!la);
  el.textContent = la ? "MONTRE RELIÉE" : "Montre : ouvre « Capteurs », " + (MACHINE.montre || MACHINE.nom) + ", ● Enregistrer";
}
/* (14/12, Kiki) la montre se réveille seule : dès que le jeu s'ouvre (le menu : le temps de choisir son circuit, elle est prête au premier
   geste), il demande au petit serveur (POST /api/coeur, Pathetico sur Cloudflare) de réveiller l'appli de la montre par un message Firebase,
   avec la machine ; elle envoie alors son cœur, et au rameur et au marcheur elliptique ses gestes, comme l'appli Capteurs (qu'on n'a plus à
   lancer). « encore » toutes les 8 min (sinon la montre s'arrête seule après 15 min) ; « fin » après 10 min de menu sans course, ou quand la
   page se cache ou se ferme ; une course qui commence (ou la page qui revient) le relance. */
const REVEIL = {actif: false, dernier: 0, depuis: 0, vu: Date.now(), MENU: 10 * 60e3};
function reveilMontre(a) {
  try { fetch("/api/coeur", {method: "POST", headers: {"content-type": "application/json"}, body: JSON.stringify({a, m: MACHINE_NOM}), credentials: "same-origin", keepalive: true}).catch(() => {}); } catch (e) {}
}
function majReveil() {
  const visible = document.visibilityState === "visible";
  if (S.mode && visible) REVEIL.vu = Date.now();   // en course : les 10 min de menu repartent de maintenant
  const voulu = visible && Date.now() - REVEIL.vu < REVEIL.MENU;
  if (voulu && (!REVEIL.actif || Date.now() - REVEIL.dernier > 8 * 60e3)) {
    if (!REVEIL.actif) REVEIL.depuis = performance.now();
    reveilMontre(REVEIL.actif ? "encore" : "debut"); REVEIL.actif = true; REVEIL.dernier = Date.now();
  } else if (!voulu && REVEIL.actif) { reveilMontre("fin"); REVEIL.actif = false; }
}
if (MONTRE.sujet && D.api && D.inscrit) {
  majReveil(); setInterval(majReveil, 5000);
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") REVEIL.vu = Date.now(); majReveil(); });
  addEventListener("pagehide", () => { if (REVEIL.actif) { reveilMontre("fin"); REVEIL.actif = false; } });
}
if (MONTRE.sujet) { $("hMontre").hidden = false; RELAIS.forEach(ecouterRelais); majMontre(); setInterval(majMontre, 1000); }
window.__montre = () => Object.assign({}, MONTRE);
