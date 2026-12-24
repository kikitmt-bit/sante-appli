/* Le vrai code des appareils (code/appareils), dans un faux monde sans écran ni réseau : pour les autres essais de ce dossier.
   const {S, H, api} = require("./appareils.cjs")({...}) ; H.t : l'heure (ms), qu'on avance soi-même ; H.pente : la pente sous la roue. */
const fs = require("node:fs"), path = require("node:path"), lire = n => fs.readFileSync(path.join(__dirname, "../code", n + ".js"), "utf8");
const CODE = [...["montre", "bluetooth", "tacx", "jambes", "journal", "faux_velo", "cable"].map(n => "appareils/" + n), "cycliste/velo"].map(lire).join("\n");
const NOMS = "BT MONTRE JAMBES BOITE CABLE COMMANDE_CABLE STATS_ORDRES VENT VELO MASSE AIR PESEE reglerPoids poidsVoulu reglerTaille tailleVoulue pageAir brancherCable fauxCable fauxHomeTrainer relierCapteur capteursMaj jambesMaj changerVitesse appliquerChargeCable tableNiveau developpement forceRoute physiqueVelo pedalageReel pagePente pagePoids messageFEC rapportVelo ventMaj recu coeurDuVelo animerVelo".split(" ");
module.exports = function (plus = {}, reglages = {}) {
  const H = {t: 0, pente: 0, flux: null, app: null, intervalles: [], ordres: []}, S = {mode: "vraie", lance: false, pause: false, fige: false, s: 0, t: 0, v: 0, vd: 0, vL: 0, tour: 1, wat: []};
  const vecteur = () => ({set() {}, x: 0, y: 0, z: 0});
  const m = {S, D: {}, COL: {id: "velo-col"}, AMBIANCE: {cle: "jour"}, AMI: {route: false, vu: null}, ARRIVEE: {photo: false}, CHANTIER: {etapes: []}, DIAG: null, AbortController, THREE: {Group: class { constructor() { this.position = vecteur(); this.rotation = vecteur(); } }},
    PISTE: {PENTE: new Proxy({}, {get: (_, k) => typeof H.pente === "function" ? H.pente(+k) : H.pente}), COURB: new Proxy({}, {get: () => 0}), LIGNE: null}, idx: s => s, entre: () => 0, at: () => ({x: 0, y: 0, z: 0, h: 0}), pose: () => ({x: 0, y: 0, z: 0}),
    poserCoureur() {}, amiSurRoute() {}, pelotonRouler() {}, PELOTON: {moi: {x: 0, vx: 0}}, bancTrame() {}, rapportFluide: () => "", performance: {now: () => H.t}, document: {getElementById: () => null, hidden: false, addEventListener() {}}, navigator: {userAgent: "", bluetooth: {requestDevice: async () => H.app}},
    window: {}, addEventListener() {}, localStorage: {getItem: () => null, setItem() {}}, PARAMS: new URLSearchParams(), $: () => null, clamp: (x, a, b) => Math.max(a, Math.min(b, x)), fmt: String,
    lireReglage: (k, d) => reglages[k] ?? d, ecrireReglage(k, v) { reglages[k] = v; }, setInterval(f) { H.intervalles.push(f); }, setTimeout() {}, clearTimeout() {},
    EventSource: class { constructor() { H.flux = this; } }, fetch: async url => { H.ordres.push([H.t, Number(String(url).split("/").pop())]); return {status: 204}; },
    vitesseCapteur(v) { S.v = S.vd = v; }, demarrerChrono() { S.lance = true; }, annoncer() {}, majAuto() {}, sonOui: () => false, ...plus};
  const api = new Function(...Object.keys(m), CODE + "\nreturn {" + NOMS.join(", ") + "};")(...Object.values(m));
  return {H, S, m, api, reglages, dire: o => H.flux.onmessage({data: JSON.stringify(o)})};
};
