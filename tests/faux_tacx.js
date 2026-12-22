/* Un faux Tacx Flow avec un VTT dessus, pour essayer code/appareils/tacx.js sans appareil. Jamais dans la page du jeu.
   Dans un navigateur : coller ce fichier dans la console, puis __fauxTacx({watts: 180}) ; « Relier mon home trainer » le trouve.
   Il parle FE-C sur Bluetooth comme le vrai (page 25 et page 16 en alternance, 4 messages par seconde), vérifie chaque ordre reçu (longueur,
   somme de contrôle), et imite : un frein qui suit la pente reçue avec 1,5 s de retard, 6 % au plus, et qui manque de prise à basse vitesse ;
   un petit volant (8 kg ramenés au pneu) ; un cycliste qui vise ses watts, garde ~75 tr/min et change de vitesse sur un VTT 3 × 8. */
function creerFauxTacx(o = {}) {
  const F = {watts: o.watts || 180, pedale: true, ordres: [], erreurs: [], pente: 0, crr: 0, air: 0, masse: 0, v: 0, w: 0, cad: 0, dev: 4.4, frein: 0, branche: false, echelle: o.echelle || 1,
    ftms: !!o.ftms, sansCadence: !!o.sansCadence, maintenant: o.maintenant || (() => performance.now())};
  const DEVS = [22, 32, 42].flatMap(p => [32, 28, 24, 21, 18, 15, 13, 11].map(c => p / c * 2.1)).sort((a, b) => a - b);   // roue de 26 pouces
  const uuid = n => "6e40fec" + n + "-b5a3-f393-e0a9-e50e24dcca9e", sorties = [], evs = [], file = [];
  function recevoir(b) {
    const u = new Uint8Array(b.buffer || b); if (u.length !== 13 || u[0] !== 0xA4 || u[1] !== 9 || u[2] !== 0x4F || u.reduce((x, y) => x ^ y, 0)) { F.erreurs.push([...u]); return; }
    const p = u.slice(4, 12), n16 = (i) => p[i] | p[i + 1] << 8;
    if (p[0] === 51) { const g = n16(5) / 100 - 200; file.push([F.maintenant() + 1500, g]); F.crr = p[7] * .00005; F.ordres.push({t: F.maintenant(), pente: +g.toFixed(2)}); }
    else if (p[0] === 50) F.air = p[5] / 100;
    else if (p[0] === 55) F.masse = n16(1) / 100 + ((p[4] >> 4) | p[5] << 4) * .05;
    else F.erreurs.push([...u]);
  }
  const carac = ecrire => ({addEventListener: (t, f) => sorties.push(f), startNotifications: async () => {}, writeValue: async b => { if (!ecrire) throw new Error("lecture seule"); recevoir(b); }});
  const fec = {[uuid(2)]: carac(false), [uuid(3)]: carac(true)};
  const app = {name: "Tacx Flow 46731", addEventListener: (t, f) => evs.push(f), gatt: {connect: async () => { F.branche = true; return {getPrimaryService: async u => {
    if (u !== uuid(1)) throw new Error("absent"); return {getCharacteristic: async c => { if (!fec[c]) throw new Error("absent"); return fec[c]; }}; }}; }}};
  function emettre(page) { const b = [0xA4, 9, 0x4E, 5, ...page]; b.push(b.reduce((x, y) => x ^ y, 0)); const dv = new DataView(new Uint8Array(b).buffer); sorties.forEach(f => f({target: {value: dv}})); }
  F.avancer = dt => {   // le rouleau, le frein et le cycliste
    while (file.length && file[0][0] <= F.maintenant()) F.pente = file.shift()[1];
    const g = Math.min(F.pente, 6) / 100, voulu = Math.max(0, F.masse * 9.81 * (g + F.crr) + .5 * F.air * F.v * F.v);
    F.frein = Math.min(voulu, 9 * F.v + 6) + 4;   // peu de prise quand le rouleau tourne lentement ; 4 N de rouleau toujours
    F.cad = F.pedale ? F.v / F.dev * 60 : 0;
    if (F.pedale) { const k = DEVS.reduce((m, d, i) => Math.abs(Math.log(F.v / d * 60 / 75)) < Math.abs(Math.log(F.v / DEVS[m] * 60 / 75)) ? i : m, 0); if (Math.abs(F.cad - 75) > 12) F.dev = DEVS[k]; }
    const pousse = F.pedale ? Math.min(F.watts / Math.max(F.v, .8), 260) : 0;
    F.w = F.v > .3 ? F.frein * F.v : 0;   // le Tacx mesure au frein
    F.v = Math.max(0, F.v + (pousse - F.frein) / 8 * dt);
  };
  let n = 0, total = 0;
  F.trame = () => { if (!F.branche) return; n++;
    const w = Math.round(F.w * F.echelle), c = F.sansCadence ? 255 : Math.round(F.cad), v = Math.round(F.v * 1000);
    if (n % 2) { total = total + w & 0xFFFF; emettre([25, n & 255, c, total & 255, total >> 8, w & 255, w >> 8 & 15, 0x20]); }
    else emettre([16, 25, n & 255, 0, v & 255, v >> 8, 255, 0x30]); };
  F.couper = () => { F.branche = false; evs.forEach(f => f()); };
  F.app = app; return F;
}
if (typeof module !== "undefined") module.exports = creerFauxTacx;
else window.__fauxTacx = o => { const F = window.__tacx = creerFauxTacx(o); setInterval(() => { for (let k = 0; k < 10; k++) F.avancer(.025); F.trame(); }, 250); navigator.bluetooth.requestDevice = async () => F.app; return F; };
