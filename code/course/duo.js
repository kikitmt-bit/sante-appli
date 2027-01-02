/* ============ rouler à deux : ce qui voyage entre les deux vélos (16/12, étape 19) ============
   L'état et le tampon viennent du banc d'essai du 13/12 (14H-4), essayé sur l'écran du vélo et sous de mauvaises connexions simulées.
   La liaison parle à la salle (serveur/salle.js). L'écran et l'ami sur la route : ami.js et menu.js.
   Un état = [version, n° d'ordre, heure d'envoi (ms), s (cm sur le circuit), écart latéral (cm, + = à droite), vitesse (cm/s), cadence,
   drapeaux, effort (0-100), compteur de gestes, geste, tours faits]. Un message qui commence par 2 parle d'un bot (peloton.js, « à deux »). Drapeaux : 1 roue libre, 2 danseuse, 4 sprint, 8 pied à terre, puis les mains. */
const DUO = (() => {
  const VERSION = 1, GESTES = ["", "boire", "etirer", "salut", "fete", "feteRecord", "klaxon"], MAINS = [null, "cocottes", "haut", "bas"];

  function coder(e, seq, t) {
    const f = (e.libre ? 1 : 0) | (e.danse ? 2 : 0) | (e.sprint ? 4 : 0) | (e.arret ? 8 : 0) | (Math.max(0, MAINS.indexOf(e.mains || null)) << 4);
    return [VERSION, seq, Math.round(t), Math.round(e.s * 100), Math.round((e.lat || 0) * 100), Math.round((e.v || 0) * 100), Math.round(e.cadence || 0),
      f, Math.round((e.effort == null ? .5 : e.effort) * 100), (e.geste && e.geste.n) | 0, Math.max(0, GESTES.indexOf(e.geste ? e.geste.nom : "")), e.tour | 0];
  }
  function decoder(m) {
    if (!Array.isArray(m) || m[0] !== VERSION || m.length < 11) return null;
    return {seq: m[1], t: m[2], s: m[3] / 100, lat: m[4] / 100, v: m[5] / 100, cadence: m[6], libre: !!(m[7] & 1), danse: !!(m[7] & 2), sprint: !!(m[7] & 4),
      arret: !!(m[7] & 8), mains: MAINS[(m[7] >> 4) & 3], effort: m[8] / 100, geste: {n: m[9], nom: GESTES[m[10]] || ""}, tour: m.length > 11 ? m[11] : null};   // tour : absent si son jeu est plus ancien que le mien
  }

  /* L'émetteur : 10 messages par seconde ; tout de suite quand quelque chose de discret change (un geste, la danseuse, la roue libre, l'arrêt),
     pour que le partenaire ne le voie pas 100 ms trop tard ; jamais plus de 20 par seconde. o.hz pour baisser (5 sur une connexion pauvre). */
  function Emetteur(o = {}) {
    let seq = 0, dernier = -1e9, cle = "";
    const pas = 1000 / (o.hz || 10), mini = 50;
    return {
      faut(e, t) {   // renvoie le message à envoyer maintenant, ou null
        const k = (e.libre ? 1 : 0) + "" + (e.danse ? 1 : 0) + (e.sprint ? 1 : 0) + (e.arret ? 1 : 0) + ((e.geste && e.geste.n) | 0);
        if (t - dernier < mini || (k === cle && t - dernier < pas)) return null;
        dernier = t; cle = k; return coder(e, ++seq, t);
      }
    };
  }

  /* Le tampon du récepteur. On ne montre pas le dernier message reçu (il arrive par à-coups) mais l'état d'il y a « retard » ms, interpolé entre
     deux messages ; le retard suit la gigue mesurée (120 à 400 ms). L'horloge de l'émetteur est ramenée à la nôtre par le plus petit écart vu
     (le message le plus rapide est le moins retardé) : pas besoin d'horloges réglées. Sur une boucle, s se compte modulo la longueur L.
     o.avance : ce qu'on montre est ramené à maintenant, avec sa vitesse lissée (côte à côte, 2 m de retard se voient).
     o.L : longueur d'un tour (0 = parcours ouvert) ; o.attente : après combien de ms sans rien on fige (2 000) ; o.parti : on cache (6 000). */
  function Tampon(o = {}) {
    const L = o.L || 0, N = 40, attente = o.attente || 2000, parti = o.parti || 6000;
    let msgs = [], ecart = Infinity, ecarts = [], dernierRecu = -1e9, seqVu = 0, gesteVu = null, sAff = null, vAff = 0, vLisse = 0, retard = o.retard || 150;
    const dS = (a, b) => { let d = b - a; if (L) { d = ((d % L) + L) % L; if (d > L / 2) d -= L; } return d; };   // b - a sur le circuit
    const mod = x => L ? ((x % L) + L) % L : x;
    const bilan = {recus: 0, doubles: 0, desordre: 0, invalides: 0, gestes: 0, sauts: 0};
    return {
      bilan,
      recevoir(brut, maintenant) {
        const m = decoder(brut); if (!m) { bilan.invalides++; return; }
        if (msgs.some(x => x.seq === m.seq)) { bilan.doubles++; return; }
        if (m.seq < seqVu) bilan.desordre++;
        bilan.recus++; seqVu = Math.max(seqVu, m.seq); dernierRecu = maintenant;
        const e = maintenant - m.t; ecarts.push(e); if (ecarts.length > 60) ecarts.shift();
        ecart = Math.min(...ecarts);   // le plus rapide des 60 derniers (~6 s) : suit une horloge qui dérive, oublie un vieux record
        const tri = ecarts.map(x => x - ecart).sort((a, b) => a - b), gigue = tri[Math.floor(tri.length * .9)] || 0;
        retard = Math.max(120, Math.min(400, gigue + 110));
        m.tl = m.t + ecart;   // son heure d'envoi, dans notre horloge
        msgs.push(m); msgs.sort((a, b) => a.seq - b.seq); if (msgs.length > N) msgs.shift();
      },
      /* l'état à montrer maintenant (dt en s pour le lissage) : {etat, s, lat, v, cadence, …, statut: "attente" | "direct" | "devine" | "fige" | "parti", gesteAJouer} */
      lire(maintenant, dt) {
        if (!msgs.length) return {statut: "attente"};
        const sans = maintenant - dernierRecu;
        if (sans > parti) { sAff = null; return {statut: "parti"}; }
        const tr = maintenant - retard;
        let a = null, b = null;
        for (const m of msgs) { if (m.tl <= tr) a = m; else { b = m; break; } }
        let r, statut;
        if (a && b) { const u = (tr - a.tl) / Math.max(1, b.tl - a.tl); r = Object.assign({}, a, {s: mod(a.s + dS(a.s, b.s) * u), lat: a.lat + (b.lat - a.lat) * u, v: a.v + (b.v - a.v) * u, cadence: a.cadence + (b.cadence - a.cadence) * u}); statut = "direct"; }
        else if (a) {   // plus rien de récent : on prolonge avec sa vitesse, 0,5 s au plus, puis il reste où il est (il ne file pas dans le décor)
          const d = Math.min(tr - a.tl, 500) / 1000; r = Object.assign({}, a, {s: mod(a.s + a.v * d)}); statut = sans > attente ? "fige" : "devine";
          if (statut === "fige") { r.v = 0; r.cadence = 0; }
        } else { r = Object.assign({}, b); statut = "direct"; }   // le tout premier message
        // ce qu'on montre rejoint la cible en douceur (pas de bond quand un trou se referme) ; au-delà de 15 m d'écart, on saute
        if (sAff == null) sAff = r.s;
        else { const err = dS(sAff, r.s);
          if (Math.abs(err) > 15) { sAff = r.s; bilan.sauts++; }
          else sAff = mod(sAff + (statut === "fige" ? 0 : Math.max(0, vAff) * dt) + err * Math.min(1, dt * 4)); }
        vAff = r.v;
        // le geste : une seule fois par valeur du compteur ; le premier message ne rejoue pas un geste déjà fini avant notre arrivée
        let gesteAJouer = null;
        const dernier = msgs[msgs.length - 1].geste;
        if (gesteVu === null) gesteVu = dernier.n;
        else if (dernier.n > gesteVu) { gesteVu = dernier.n; if (dernier.nom) { gesteAJouer = dernier.nom; bilan.gestes++; } }
        vLisse += (r.v - vLisse) * Math.min(1, dt * 3);
        const s = o.avance ? mod(sAff + vLisse * (retard + 60) / 1000) : sAff, ref = a || b;   // total : ses mètres depuis sa première ligne, tours compris (même quand la ligne passe entre deux messages)
        return Object.assign(r, {s, statut, retard, gesteAJouer, total: ref.tour === null ? null : ref.tour * L + ref.s + dS(ref.s, s)});
      }
    };
  }

  /* la liaison avec la salle : elle se rebranche toute seule (0,5 s, 1, 2, 4, 8…) et redit qui on est ; un autre onglet du même joueur la remplace */
  function Liaison(o) {
    const L = {etat: "coupé", moi: null, joueurs: [], fiche: {}, autre: null}, WS = o.WebSocket || WebSocket; let ws = null, voulu = false, essais = 0, minuteur = null, recu = 0;
    const dire = t => { if (ws && ws.readyState === 1) { ws.send(t); return true; } return false; };
    const change = () => o.change && o.change(L);
    setInterval(() => { if (L.etat !== "là") return; if (Date.now() - recu > 50000) ws.close(); else dire("ping"); }, 20000);   // muette : on la coupe, elle se rebranche
    function ouvrir() {
      ws = new WS(o.url); L.etat = "connexion"; change(); const ici = ws;
      ici.onopen = () => { essais = 0; recu = Date.now(); L.etat = "là"; dire(JSON.stringify({k: "ici", entre: true, ...L.fiche})); change(); };
      ici.onmessage = e => { if (ici !== ws) return; recu = Date.now(); let m; try { m = JSON.parse(e.data); } catch (x) { return; }
        if (m.e) { if (!m.m) o.tenue && o.tenue(m.tenue); else if (L.autre && m.e === L.autre.id) o.recu && o.recu(m.m); return; }
        if (m.k === "salle") { L.moi = m.moi; L.joueurs = m.joueurs; const avant = L.autre && L.autre.id; L.autre = m.joueurs.find(j => j.id !== m.moi) || null;
          if (L.autre && L.autre.id !== avant && o.arrive) o.arrive(L.autre); change(); }
        else if (m.k === "depart") { L.fiche.roule = true; o.depart && o.depart(m); } };
      ici.onclose = e => { if (ici !== ws) return; ws = null; if (e.code === 4001) { voulu = false; L.etat = "remplacé"; return change(); }
        L.etat = "coupé"; change(); if (voulu) minuteur = setTimeout(ouvrir, Math.min(8000, 500 * 2 ** essais++)); };
    }
    return Object.assign(L, {
      entrer(fiche) { Object.assign(L.fiche, fiche); if (!voulu) { voulu = true; ouvrir(); } },
      dire(fiche) { Object.assign(L.fiche, fiche); return dire(JSON.stringify({k: "ici", ...fiche})); },
      tenue: t => dire(JSON.stringify({k: "tenue", tenue: t})),
      partir: () => dire('{"k":"partir"}'), fini: () => L.dire({roule: false}),
      etatDe(m) { return dire(JSON.stringify(m)); },
      sortir() { voulu = false; clearTimeout(minuteur); if (ws) { const w = ws; ws = null; w.close(1000); } Object.assign(L, {etat: "coupé", joueurs: [], autre: null}); change(); }});
  }
  return {VERSION, GESTES, MAINS, coder, decoder, Emetteur, Tampon, Liaison};
})();
