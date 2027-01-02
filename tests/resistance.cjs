// Ce que les jambes sentent dans le petit col (21/12, Kiki : « 0 % d'erreur ») : node tests/resistance.cjs [--montrer]
// Le vrai code du jeu, un faux DKN (un ordre toutes les 500 ms, 0,3 s de retard, 32 crans, la cadence une fois par seconde) et 9 cyclistes inventés
// (3 puissances × 3 façons de changer de vitesse). La référence est un vrai vélo : la route + l'inertie des 85 kg, le rapport qui passe en 0,4 s.
// Trois mesures : résistance fausse (plus de 25 % d'écart, en côte) ; secousses sans avoir touché au rapport depuis 2 s ; rebonds après un changement.
const assert = require("node:assert/strict"), creer = require("./appareils.cjs");
const PROFIL = [[0,0.0],[28,1.9],[54,2.6],[80,3.1],[106,3.4],[134,3.7],[160,5.8],[185,7.1],[214,8.2],[240,8.6],[268,8.5],[293,8.3],[319,7.1],[345,8.0],[373,5.8],[399,7.5],[424,8.2],[452,8.7],[477,8.8],[503,8.4],[528,7.8],[555,8.5],[582,5.3],[610,7.6],[636,8.3],[662,8.4],[692,8.2],[720,6.8],[745,7.0],[772,5.5],[799,4.3],[829,-5.8],[863,-8.6],[896,-8.9],[934,-9.3],[963,-9.4],[993,-9.8],[1025,-10.3],[1059,-10.6],[1095,-10.9],[1132,-11.1],[1171,-9.9],[1211,-9.2],[1252,-7.4],[1292,-6.5],[1331,-5.2],[1370,-3.6],[1406,-2.7],[1441,-2.4],[1474,-2.6],[1506,-3.3],[1537,-3.2]];   // [mètres, pente en %]
const TOUR = PROFIL.at(-1)[0];
function penteEn(s) {
  s = Math.max(0, Math.min(TOUR, s)); let i = 1; while (i < PROFIL.length - 1 && PROFIL[i][0] < s) i++;
  const [a, p] = PROFIL[i - 1], [b, q] = PROFIL[i]; return (p + (q - p) * (s - a) / (b - a)) / 100;
}
async function rouler(watts, volant, bas, haut, params = "", graine = 0) {
  let t = 0, ordre = 1; const {H, S, api: a} = creer({PARAMS: new URLSearchParams(params), fetch: u => { ordre = +u.split("/").pop(); return Promise.resolve({status: 204}); }});
  const {CABLE, BT, JAMBES: J, COMMANDE_CABLE: c, BOITE} = a; H.pente = penteEn; S.lance = true;
  CABLE.voulu = true; CABLE.nTrames = 1; c.disponible = true; BT.wattsVus = true; BT.puissance = 0;
  const dt = .02, L = [], retard = [], devs = []; let w = 2 + .04 * graine, envie = .3, d1 = 0, change = 0, tBas = 0, tHaut = 0, niv = 1, acc = 0, avant = 0;
  const frein = (n, cad) => (.040 + .00482 * n) * Math.pow(Math.max(cad, 1), 1.75) / Math.max(w, .1);   // sa table, en Nm
  for (let k = 0; k < 30000 && S.s < TOUR; k++) {
    t += dt * 1000; H.t = t; S.t = t / 1000;
    const cad = w * 9.549, dev = a.developpement(BT.braquet), pente = penteEn(S.s);
    if (t - d1 >= 1000) { d1 = t; BT.cadence = Math.round(cad); BT.puissance = Math.round(a.tableNiveau(c.niveau) * Math.pow(BT.cadence, 1.75)); }
    CABLE.vu = t; S.vd = BT.v; a.jambesMaj(dt, pente); a.appliquerChargeCable(J.pc, J.cad); if (k % 5 === 0) for (let j = 0; j < 3; j++) await Promise.resolve();
    S.s += BT.v * dt; retard.push(ordre); if (retard.length > 15) niv += (retard.shift() - niv) * dt / .12;
    const T = frein(niv, cad), but = watts * (pente > .02 ? 1.12 : pente < -.02 ? .8 : 1), pousse = envie * 130 * Math.max(0, 1 - cad / 185);
    envie = Math.min(1, Math.max(.05, envie + (but - pousse * w) / 900 * dt / .45 * (cad > 88 ? .4 : 1) - (cad > 95 ? .25 * dt : 0)));   // le cycliste cherche ses watts
    w = Math.max(.6, w + (pousse - T) / volant * dt);
    if (t - change > 1500) {   // ses vitesses : plus facile quand il peine, plus dur quand il mouline
      tBas = cad < bas || pente > .02 && T > 34 ? tBas + dt : 0; tHaut = cad > haut && J.engage || cad > 92 ? tHaut + dt : 0;
      const sens = tBas > .5 && BT.braquet > 1 ? -1 : tHaut > .7 && BT.braquet < BOITE.n ? 1 : 0;
      if (sens) { a.changerVitesse(sens); change = t; tBas = tHaut = 0; }
    }
    acc += ((BT.v - avant) / dt - acc) * dt / .5; avant = BT.v; devs.push(dev); if (devs.length > 20) devs.shift();
    if (k % 5 === 0) L.push({t: S.t, pente, g: BT.braquet, T, vrai: Math.min(frein(32, cad), Math.max(frein(1, cad), (a.forceRoute(BT.v, pente) + 85 * acc) * devs[0] / 6.283))});
  }
  const R = {cote: 0, fausse: 0, libre: 0, secousse: 0, change: 0, rebond: 0}, ch = L.map((_, i) => i).filter(i => i && L[i].g !== L[i - 1].g); let dernier = -999;
  for (let i = 60; i < L.length; i++) {   // après les 6 premières secondes ; une ligne = 0,1 s
    if (ch.includes(i)) dernier = i;
    if (L[i].pente > .02) { R.cote++; if (Math.abs(L[i].T / L[i].vrai - 1) > .25) R.fausse++; }
    if (i - dernier >= 20) { R.libre++; const b = Math.abs(L[i].T - L[i - 10].T); if (b >= 5 && b > Math.abs(L[i].vrai - L[i - 10].vrai) + 2.5) { R.secousse++; if (L[i].t < 20) R.depart = (R.depart || 0) + 1; } }
  }
  ch.forEach((d, k) => {
    const f = Math.min(d + 35, (ch[k + 1] ?? L.length) - 1); if (d < 60 || f - d < 20) return;
    const s = Math.sign(L[d].g - L[d - 1].g), bout = x => s * Math.max(...L.slice(d, f + 1).map(l => s * l[x])); R.change++;
    if (s * (bout("T") - L[f].T) >= 5 && s * (bout("T") - bout("vrai")) > 2.5) R.rebond++;   // il dépasse là où il va finir, sans que le vrai vélo le fasse
  });
  return R;
}
/* (2/01) deux passages. « route » : sans le coup de pied du départ, la résistance validée le 25/12, aussi sévère qu'avant. « départ » : avec lui, trois fois, le cycliste inventé partant un rien autrement : les secousses d'un seul
   passage vont de 0,28 à 0,49 % au hasard, avec ou sans lui ; ce qui compte, c'est qu'il n'en ajoute pas dans les 20 premières secondes (7 sans lui). */
const banc = async (params, graine) => {
  const total = {};
  for (const r of await Promise.all([170, 230, 280].flatMap(w => [[4, 52, 76], [7, 58, 84], [12, 66, 95]].map(async q => { const r = await rouler(w, ...q, params, graine); if (process.argv.includes("--montrer")) console.log(w + " W", JSON.stringify(r)); return r; })))) for (const k in r) total[k] = (total[k] || 0) + r[k];
  const fausse = 100 * total.fausse / total.cote, secousse = 100 * total.secousse / total.libre;
  console.log(`${params ? "route " : "départ"} : résistance fausse ${fausse.toFixed(2)} % de la montée · secousses ${secousse.toFixed(2)} %, ${total.depart || 0} au départ · rebonds ${total.rebond} sur ${total.change} changements de rapport`);
  return {fausse, secousse, rebond: total.rebond, depart: total.depart || 0};
};
(async () => {
  const q = await banc("depart=0", 0); assert.ok(q.fausse < .5 && q.secousse < .3 && q.rebond <= 1);
  for (const g of [0, 2, 3]) { const d = await banc("", g); assert.ok(d.fausse < .5 && d.secousse < .5 && d.rebond <= 1 && d.depart <= 8); }
  // le départ lui-même : à plat, 65 tr/min tout de suite (ses sorties) : 8 km/h au bout de 2 s au moins, jamais plus vite que 12 ; en roulant, aucune poussée
  const {H, S, api: a} = creer({}), {BT, CABLE, JAMBES: J} = a, pas = n => { for (let k = 0; k < n * 50; k++) { H.t += 20; CABLE.vu = H.t; a.jambesMaj(.02, 0); if (BT.v > .3) S.lance = true; S.vd = BT.v; } return BT.v * 3.6; };
  CABLE.voulu = true; CABLE.nTrames = 1; BT.wattsVus = true; BT.puissance = 75; BT.cadence = 0; assert.equal(pas(1), 0);
  BT.cadence = 65; const v2 = pas(2); assert.ok(v2 > 8 && v2 < 12, v2); pas(20); BT.cadence = 0; BT.puissance = 0; pas(2); const v = BT.v; BT.cadence = 65; BT.puissance = 75; pas(1); assert.ok(J.pousse === 0 && J.don < .01 && BT.v < v + .5);
  console.log("départ : " + v2.toFixed(1) + " km/h au bout de 2 s ; aucune poussée en roulant");
})().catch(e => { console.error(e); process.exitCode = 1; });
