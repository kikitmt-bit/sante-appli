"use strict";
/* (16/12, Kiki) Ton cœur pendant la vidéo, le résumé NBA et la Red Zone, « exactement comme pour Bulle » : la montre se réveille seule à l'ouverture
   (POST /api/coeur → message Firebase → CoeurVelo.kt), puis envoie ton cœur toutes les 5 s par les deux relais MQTT, comme dans riviere/jeu/montre.js.
   Servi à /coeur.js (riviere/outils/pathetico.py, riviere/serveur.py), chargé par serie/, nba/ et redzone/ avant leur propre script.
   La page appelle COEUR.tic(dt, pedale) dans sa boucle (→ le cœur du moment, 0 = inconnu) et COEUR.fin() à la fin ; COEUR.moyenne() pour la séance.
   Batterie de la montre : 10 min sans pédaler, ou une page cachée avant le premier coup de pédale, et elle s'arrête ; elle repart dès qu'on repédale.
   Essais : ?coeur=128 (un faux cœur), ?lien=… (écouter sans réveiller). */
const COEUR = (() => {
  const Q = new URLSearchParams(location.search), FAUX = +Q.get("coeur") || 0, ESSAI = FAUX || Q.has("demo") || Q.has("lien"), REPOS = 10 * 60e3, ENCORE = 8 * 60e3;
  const ici = () => performance.now();
  let h = 0, vu = -1e9, cableH = 0, cableVu = -1e9, somme = 0, duree = 0;
  let pedale = Date.now(), parti = false, fini = false, actif = false, dernier = 0, refuse = false, sujet = null;

  function ecouter(url) {   // un client MQTT 3.1.1 minimal, qui se reconnecte tout seul
    const enc = new TextEncoder(), dec = new TextDecoder();
    const lg = n => { const o = []; do { let d = n % 128; n = Math.floor(n / 128); if (n) d |= 128; o.push(d); } while (n); return o; };
    const ch = s => { const b = enc.encode(s); return [b.length >> 8, b.length & 255, ...b]; };
    const paquet = (type, corps) => new Uint8Array([type, ...lg(corps.length), ...corps]);
    let ws, ping, tampon = new Uint8Array(0);
    const ouvrir = () => {
      if (fini) return;
      try { ws = new WebSocket(url, "mqtt"); } catch (e) { setTimeout(ouvrir, 5000); return; }
      ws.binaryType = "arraybuffer";
      ws.onopen = () => {
        ws.send(paquet(0x10, [...ch("MQTT"), 4, 2, 0, 60, ...ch("pokefit-jeu-" + Math.random().toString(36).slice(2, 10))]));
        ws.send(paquet(0x82, [0, 1, ...ch(sujet), 0]));
        ping = setInterval(() => { try { ws.send(new Uint8Array([0xC0, 0])); } catch (e) {} }, 30000);
      };
      ws.onmessage = e => {   // les paquets peuvent arriver coupés ou collés
        const n0 = new Uint8Array(e.data), t = new Uint8Array(tampon.length + n0.length); t.set(tampon); t.set(n0, tampon.length); tampon = t;
        for (;;) {
          let i = 1, n = 0, m = 1, d; do { if (i >= tampon.length) return; d = tampon[i++]; n += (d & 127) * m; m *= 128; } while (d & 128);
          if (tampon.length < i + n) return;
          const tete = tampon[0], p = tampon.slice(i, i + n); tampon = tampon.slice(i + n);
          if (tete >> 4 === 3) { const l = (p[0] << 8) | p[1], q = (tete >> 1) & 3; try { const o = JSON.parse(dec.decode(p.subarray(2 + l + (q ? 2 : 0)))); if (o.h > 0) { h = o.h; vu = ici(); } } catch (x) {} }
        }
      };
      ws.onclose = () => { clearInterval(ping); tampon = new Uint8Array(0); setTimeout(ouvrir, 4000); };
      ws.onerror = () => { try { ws.close(); } catch (e) {} };
    };
    ouvrir();
  }
  function brancher(lien) {
    if (sujet || !lien) return;
    sujet = "pokefit/velo/" + lien; ["wss://broker.hivemq.com:8884/mqtt", "wss://broker.emqx.io:8084/mqtt"].forEach(ecouter);
  }
  async function demander(a) {
    dernier = Date.now();
    try {
      const r = await fetch("/api/coeur", {method: "POST", headers: {"content-type": "application/json"}, body: JSON.stringify({a, m: "velo"}), credentials: "same-origin", keepalive: true});
      if (r.ok) brancher((await r.json()).lien); else if (r.status < 500) { refuse = true; actif = false; }   // pas Kiki, ou pas de montre reliée : on n'insiste pas
      else if (a === "debut") actif = false;
    } catch (e) { if (a === "debut") actif = false; }   // pas de réseau : nouvel essai dans 30 s
  }
  function maj() {
    const voulu = !fini && Date.now() - pedale < REPOS && (parti || document.visibilityState === "visible");
    if (voulu && !refuse && (actif ? Date.now() - dernier > ENCORE : Date.now() - dernier > 30e3)) { const a = actif ? "encore" : "debut"; actif = true; demander(a); }
    else if (!voulu && actif) { actif = false; demander("fin"); dernier = 0; }
  }
  if (Q.has("lien")) brancher(Q.get("lien"));
  if (!ESSAI) {
    maj(); setInterval(maj, 5000);
    document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") pedale = Date.now(); maj(); });
    addEventListener("pagehide", () => { if (actif) { actif = false; demander("fin"); } });
  }
  const bpm = () => FAUX || (ici() - vu < 15000 ? h : ici() - cableVu < 5000 ? cableH : 0);   // la montre d'abord, sinon les capteurs du guidon
  return {
    bpm, cable(x) { cableH = x; cableVu = ici(); },
    tic(dt, oui) { const x = bpm(); if (oui) { pedale = Date.now(); parti = true; if (x) { somme += x * dt; duree += dt; } } return x; },
    moyenne: () => duree ? Math.round(somme / duree) : 0,
    fin() { fini = true; if (!ESSAI) maj(); },
  };
})();
