/* velo/jeu/pedales.js — les pédales d'Échappée Belle (6/12, la Promenade, lot 1) : ce que fait le vrai vélo devient la vitesse du jeu.
   Sur l'écran du vélo DKN, tout passe par le câble (velo-ecran/app/src/main/jni/cable.c, servi sur http://127.0.0.1:8781) :
     - le flux /flux : une trame « d1 » par seconde (compteur de tours de pédale, cadence, cœur), « d2 » (niveau confirmé), « e8 » (boutons
       + et − du guidon : b = 1 monte d'un rapport, b = 2 descend), « pilote » (version du service) ;
     - POST /niveau/N (1 à 32) : la résistance ; POST /seance toutes les 1,5 s pendant qu'on roule (sinon le service revient au niveau 1).
   La physique et les rapports sont ceux de Pathetico (riviere/jeu/capteurs.js, réglés sur les essais de Kiki du 29/11 au 5/12) :
     - les watts du DKN = table du niveau × cadence^1,75 (mesurée au banc d'essai) ;
     - 15 rapports (développements en mètres par tour), la roue garde son élan, la roue libre quand les jambes tournent moins vite qu'elle ;
     - la résistance demandée = ce que la route oppose (poids × pente, air) à la vitesse des jambes ; dans une descente, un appui réservé aux grands
       rapports ; l'élan qui porte : jamais plus dur que l'effort habituel tant qu'il porte (pas de mur en sortie de descente).
   Sans câble (le PC, la tablette) : un faux vélo au clavier qui répond comme le vrai (même table, le niveau appliqué 0,5 s plus tard).
     A : pédaler tout seul à 80 tr/min (ou arrêter) ; ↑ ↓ : la cadence ; ← → (ou − +) : les rapports ; Espace : arrêter de pédaler.
   Adresse : &cable=1 (gardé sur l'appareil : eb_cable) ; &cable=0 pour l'oublier.
   Tout est dans window.Pedales. */
"use strict";
window.Pedales = (function () {
  const PARAMS = new URLSearchParams(location.search);
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  try { if (PARAMS.get("cable") === "1") localStorage.setItem("eb_cable", "1"); if (PARAMS.get("cable") === "0") localStorage.removeItem("eb_cable"); } catch (e) {}
  let CABLE_VOULU = PARAMS.get("cable") === "1"; try { CABLE_VOULU = CABLE_VOULU || localStorage.getItem("eb_cable") === "1"; } catch (e) {}
  const ADRESSE = "http://127.0.0.1:8781";

  const DEV = [1.73, 2.17, 2.65, 3.18, 3.75, 4.38, 5.08, 5.88, 6.8, 7.9, 9.35, 11.3, 13.8, 16, 18.5];
  const tableNiveau = n => .040 + .00482 * n;   // watts = table × cadence^1,75 (le DKN, mesuré au banc)
  // la dureté des pentes (comme « Dureté des pentes » de Pathetico) : les montées × durete pour la résistance, de 0 à 1 (&durete=, gardée : eb_durete)
  let DURETE = 1; try { const d = PARAMS.get("durete"); if (d !== null && d !== "") localStorage.setItem("eb_durete", d); const g = localStorage.getItem("eb_durete"); if (g !== null) DURETE = clamp(+g, 0, 1); } catch (e) {}
  if (!Number.isFinite(DURETE)) DURETE = 1;
  const E = { source: CABLE_VOULU ? "cable" : "faux", etat: "", cadence: 0, watts: 0, v: 0, braquet: 4, durete: DURETE, conseil: 0, nRapports: DEV.length, masse: 85, niveau: 1, coeur: 0,
    pedale: false, lance: false, accroche: 0, effort: 0, pref: 120, pw: 0, pc: 0, pente: 0 };

  /* ---------- les rapports ---------- */
  const auditeurs = [];
  function changerRapport(k) { const b = clamp(E.braquet + k, 1, DEV.length); if (b === E.braquet) return; E.braquet = b; auditeurs.forEach(f => f("rapport", b)); }

  /* ---------- le câble : trames d1 (tours), d2, e8 ; arrêt du pédalage vu en ~1-2 s (même logique que riviere/jeu/cable.js) ---------- */
  const C = { es: null, vu: 0, n: 0, tours: null, tTour: 0, periode: null, arret: true, cad: 0, hist: [], dispo: false, seance: false, accepte: null, enCours: false, prochain: 0, dernier: -Infinity };
  const seuilArret = () => Math.max(1.2, 1.5 * (C.periode || 1), C.cad > 0 ? 1.5 * 60 / C.cad : 0);
  function trame(m) {
    const ici = performance.now(), intervalle = ici - C.vu;
    if (intervalle >= 2500) { C.tours = null; C.periode = null; C.hist = []; C.arret = true; }
    C.vu = ici; C.n++;
    if (m.cad !== undefined) C.cad = m.cad;
    if (m.coeur > 0) E.coeur = m.coeur;
    if (C.tours === null) { C.tours = m.tours; C.tTour = ici; return; }
    const dn = m.tours - C.tours;
    if (dn < 0 || dn > 20) { C.tours = m.tours; C.tTour = ici; C.periode = null; C.hist = []; C.arret = true; return; }
    if (dn > 0) {
      C.hist.push([ici, m.tours]); while (C.hist.length > 5) C.hist.shift();
      const a = C.hist[0], b = C.hist[C.hist.length - 1];
      if (!C.arret && b[1] > a[1]) { const per = (b[0] - a[0]) / 1000 / (b[1] - a[1]); if (per > .2 && per < 5) C.periode = per; }
      C.tours = m.tours; C.tTour = ici;
      if (C.arret) { C.arret = false; C.periode = null; C.hist = [[ici, m.tours]]; }
      return;
    }
    const d = (ici - C.tTour) / 1000, tourAttendu = C.cad >= 65 && intervalle / 1000 >= 60 / C.cad + .05;
    if (!C.arret && (m.cad === 0 || tourAttendu || d > seuilArret())) C.arret = true;
  }
  const cableFrais = () => C.n > 0 && performance.now() - C.vu < 2500;
  function brancherCable() {
    if (C.es || typeof EventSource === "undefined") return;
    let es; try { es = C.es = new EventSource(ADRESSE + "/flux"); } catch (e) { E.etat = "câble impossible"; return; }
    E.etat = "je cherche le câble…";
    es.onopen = () => { E.etat = "relié au câble"; };
    es.onerror = () => { C.dispo = false; C.accepte = null; E.etat = "pas de réponse du câble";
      if (es.readyState === 2) { es.close(); if (C.es === es) C.es = null; setTimeout(brancherCable, 3000); } };
    es.onmessage = ev => { let m; try { m = JSON.parse(ev.data); } catch (x) { return; }
      if (m.k === "pilote") { C.dispo = m.version === 1 || m.version === 2; C.seance = m.version === 2; }
      else if (m.k === "d2" && Number.isInteger(m.niv)) E.niveauConfirme = m.niv;
      else if (m.k === "d1") trame(m);
      else if (m.k === "e8" && (m.b === 1 || m.b === 2) && E.lance !== null && !document.hidden) changerRapport(m.b === 1 ? 1 : -1); };
  }
  async function envoyerNiveau(n) {
    const ici = performance.now();
    if (!C.dispo || C.enCours || ici < C.prochain) return;
    if (n === C.accepte && ici - C.dernier < 1800) return;   // le service retombe au niveau 1 après 4,5 s de silence : on le lui redit de temps en temps
    C.enCours = true; const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 1800); let err = false;
    try { const r = await fetch(ADRESSE + "/niveau/" + n, { method: "POST", signal: ctl.signal }); if (r.status !== 204) throw Error("HTTP " + r.status); C.accepte = n; E.niveau = n; C.dernier = performance.now(); }
    catch (e) { err = true; E.etat = "commande du câble en échec"; }
    finally { clearTimeout(t); C.prochain = performance.now() + (err ? 650 : 500); C.enCours = false; }
  }
  let attente = false;
  // la séance du service : le boîtier n'envoie les tours de pédale (d1) qu'une fois sa séance ouverte (B0 01, cable.c) ; on la demande donc dès que
  // le jeu est prêt (E.actif, posé par la page), pas au premier coup de pédale (6/12, 1er essai de Kiki : « je pédale, ça ne démarre jamais »)
  setInterval(async () => {
    if (E.source !== "cable" || attente || !C.seance || !E.actif || E.pause || document.hidden) return;
    attente = true; const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 1800);
    try { await fetch(ADRESSE + "/seance", { method: "POST", signal: ctl.signal }); } catch (e) {} finally { clearTimeout(t); attente = false; }
  }, 1500);

  /* ---------- le faux vélo (PC) : il répond comme le DKN (même table, niveau appliqué 0,5 s après l'ordre) ---------- */
  const F = { auto: false, cadVoulue: 80, cad: 0, niveau: 1, file: [] };
  function fauxMaj(dt) {
    const vise = F.auto ? F.cadVoulue : 0; F.cad += (vise - F.cad) * clamp(dt / .6, 0, 1); if (F.cad < 3 && !vise) F.cad = 0;
    const ici = performance.now(); while (F.file.length && F.file[0][0] <= ici) F.niveau = F.file.shift()[1];
  }
  addEventListener("keydown", e => {
    if (E.source !== "faux") { if (e.key === "ArrowLeft" || e.key === "-") changerRapport(-1); if (e.key === "ArrowRight" || e.key === "+") changerRapport(1); return; }
    if (e.key === "a" || e.key === "A") F.auto = !F.auto;
    else if (e.key === "ArrowUp") { F.auto = true; F.cadVoulue = clamp(F.cadVoulue + 5, 30, 120); }
    else if (e.key === "ArrowDown") F.cadVoulue = clamp(F.cadVoulue - 5, 30, 120);
    else if (e.key === " ") F.auto = false;
    else if (e.key === "ArrowLeft" || e.key === "-") changerRapport(-1);
    else if (e.key === "ArrowRight" || e.key === "+") changerRapport(1);
    else return;
    e.preventDefault();
  });

  /* ---------- la physique (riviere/jeu/capteurs.js : forceRoute, physiqueVelo, jambesMaj) ---------- */
  function forceRoute(v, pente) { const pn = E.masse * 9.81 / Math.sqrt(1 + pente * pente); return pn * (pente + .005) + .5 * 1.2 * .32 * v * v; }
  function physique(v, watts, pente, dt) { const force = .97 * watts / Math.max(v, 1.2) - forceRoute(v, pente); return clamp(v + force / E.masse * dt, 0, 25); }

  /* chaque image : pente = la pente sous la roue (fraction) ; renvoie la vitesse en m/s */
  function maj(dt, pente) {
    dt = Math.min(dt, .1); E.pente = pente;
    let cad = 0, niveau = 1;
    if (E.source === "cable") { brancherCable(); const frais = cableFrais(); cad = frais && !C.arret ? (C.cad > 15 ? C.cad : C.periode ? 60 / C.periode : 50) : 0; niveau = E.niveau; E.relie = frais; }   // il repart : tout de suite, sans attendre la cadence du boîtier
    else { fauxMaj(dt); cad = F.cad; niveau = F.niveau; E.relie = true; }
    E.cadence = cad; E.pedale = cad > 15;
    const watts = cad > 15 ? tableNiveau(niveau) * Math.pow(cad, 1.75) : 0;
    E.pw += (watts - E.pw) * clamp(dt / .7, 0, 1); E.watts = E.pw < 2 ? 0 : E.pw;
    const dev = DEV[E.braquet - 1], v = E.v, vj = cad * dev / 60;
    const bande = Math.max(.12, .035 * v), acc = E.accroche = cad > 15 ? clamp((vj - v + bande) / bande, 0, 1) : 0;
    if (E.pause) return E.v;
    if (cad > 15) E.lance = true;
    E.v = E.lance ? physique(v, E.pw * acc, pente, dt) : 0;   // avant le premier coup de pédale, on reste à l'arrêt, même en descente
    // la résistance à demander : ce que la route oppose, à la vitesse des jambes
    const pa = pente > 0 ? pente * E.durete : pente;   // la pente ressentie aux pédales (la vitesse, elle, suit la vraie pente)
    const prise = cad > 15 ? clamp((vj - .94 * v) / Math.max(.12, .06 * v), 0, 1) : 0;
    const relance = clamp((vj - v) / Math.max(2, v), 0, 1), route = Math.max(0, forceRoute(v, pa));
    if (acc > .9 && E.pw > 0) E.pref += (clamp(E.pw, 80, 350) - E.pref) * clamp(dt / 30, 0, 1);
    const chargeRoute = route * vj, elan = v > 5 && forceRoute(v, pa) * v > E.pref;
    const charge = elan ? Math.min(chargeRoute, E.pref) + Math.max(0, chargeRoute - E.pref) * clamp(relance / .18, 0, 1) : chargeRoute;
    const descente = clamp(-pa / .035, 0, 1);
    const couple = (E.braquet > 13 ? 24 + 4.5 * (E.braquet - 13) : 24 * clamp((dev - 7) / 6.8, 0, 1)) * descente, coupleBase = 10.1 + 1.05 * (E.braquet - 1);
    let vise = prise * Math.max(charge + 18 * relance * vj, Math.max(coupleBase, couple) * cad * 2 * Math.PI / 60);
    const reserve = E.braquet < 14 ? 4 : E.braquet === 14 ? 2 : 0, plafond = tableNiveau(32 - reserve) * Math.pow(cad, 1.75);
    if (reserve > 0) vise -= descente * Math.max(0, vise - plafond);
    E.pc += (vise - E.pc) * (1 - Math.exp(-dt / (vise > E.pc ? .65 : .22)));
    E.effort = clamp(E.pw / Math.max(120, E.pref * 1.25), 0, 1.2);
    // le niveau qui donne ces watts à cette cadence (petite hystérésis ; on monte de 4 crans au plus à la fois, on redescend vite)
    // à l'arrêt, le niveau 1 (comme Pathetico : on repart en douceur)
    {
      const coef = cad > 15 ? E.pc / Math.pow(cad, 1.75) : 0, demande = clamp(1 + (coef - tableNiveau(1)) / (tableNiveau(2) - tableNiveau(1)), 1, 32);
      const cur = E.source === "cable" ? (C.accepte || E.niveau) : (F.file.length ? F.file[F.file.length - 1][1] : F.niveau);
      const n = Math.abs(demande - cur) < .65 ? cur : clamp(Math.round(demande), cad > 15 ? Math.max(1, cur - 8) : 1, cur + 4);
      if (E.source === "cable") { if (cableFrais() && !document.hidden) envoyerNiveau(n); }
      else if (n !== cur && (!F.dernier || performance.now() - F.dernier > 500)) { F.dernier = performance.now(); F.file.push([performance.now() + 500, n]); }
    }
    E.niveau = E.source === "cable" ? E.niveau : F.niveau;
    // un conseil discret (Pathetico, majVitesses) : −1 = passe plus facile (tu tournes sous 50), +1 = plus dur (au-delà de 100, ou tu moulines dans le vide)
    E.conseil = acc > .5 && cad > 15 && cad < 50 && E.braquet > 1 ? -1 : E.braquet < DEV.length && cad > 15 && (cad > 100 || (acc < .3 && v > 3)) ? 1 : 0;
    return E.v;
  }

  function texteSource() {
    if (E.source === "cable") return cableFrais() ? (C.arret ? "câble · arrêté" : "câble · tu pédales") : (E.etat || "câble…");
    return "essai au clavier · A : pédaler · ↑ ↓ cadence · ← → rapports";
  }

  return { E, maj, changerRapport, DEV, tableNiveau, forceRoute, texteSource, ecouter: f => auditeurs.push(f), faux: F,
    pause(b) { E.pause = !!b; }, remettre() { E.v = 0; E.lance = false; E.pw = 0; E.pc = 0; E.braquet = 4; } };
})();
