/* ============ un home trainer Tacx avec un vrai vélo posé dessus (16/12 : l'ami de Kiki, Tacx Flow et vieux VTT) ============ */
// Deux différences avec le vélo DKN de Kiki :
// 1. La langue. Le Flow Smart n'annonce pas FTMS (tableau de Garmin) : il parle « FE-C sur Bluetooth », les messages ANT+ FE-C mis dans un
//    service à lui. On l'écoute sur fec2 (page 25 : watts et cadence ; page 16 : vitesse du rouleau), on lui écrit sur fec3 (page 55 : poids ;
//    50 : air ; 51 : pente). S'il n'a pas ce service, le chemin FTMS ordinaire sert (capteurs.js), avec les mêmes règles de vrai vélo.
// 2. Les vitesses. Il change de vitesse sur son VTT : pas de rapports virtuels. Mais tout ce qui fait la VITESSE est celui de Kiki : mêmes watts
//    → même physique (physiqueVelo, même masse, même air), donc même allure à effort égal. La taille de sa roue n'y entre pas : le rouleau
//    mesure la vitesse du pneu.
// L'étalonnage (BT.etalon, Options) : les watts du DKN sont une table, ceux du Tacx une mesure au rouleau ; un facteur les met d'accord.
// Essai sans appareil : tests/faux_tacx.js. Mode d'emploi : riviere/CAPTEUR.md, « Le Tacx Flow de l'ami ».
const uuidFEC = n => "6e40fec" + n + "-b5a3-f393-e0a9-e50e24dcca9e", TACX_SERVICE = uuidFEC(1);
Object.assign(BT, {reel: false, fec: null, tFec: 0, aCalibrer: false, etalon: clamp(+lireReglage("riviere_watts_k", 1) || 1, .6, 1.6)});

/* un message : A4, longueur 9, 4F (reçu confirmé), canal 5, les 8 octets de la page, puis le « ou exclusif » de tout */
function messageFEC(page) { const b = [0xA4, 9, 0x4F, 5, ...page]; b.push(b.reduce((x, o) => x ^ o, 0)); return b; }
const deuxOctets = n => [n & 255, n >> 8 & 255];
const pagePente = centiemes => [51, 255, 255, 255, 255, ...deuxOctets(clamp(Math.round(centiemes), -2000, 2000) + 20000), 100];   // roulement 0,005 (par 0,00005), comme forceRoute
const pageAir = () => [50, 255, 255, 255, 255, 38, 127, 100];   // 0,38 kg/m = 1,2 × 0,32 (forceRoute), pas de vent, pas d'abri
function pagePoids(masse) { const velo = 10 / .05; return [55, ...deuxOctets(Math.round((masse - 10) * 100)), 255, (velo & 15) << 4 | 15, velo >> 4, 70, 0]; }   // le vélo compte pour 10 kg

function lireFEC(d) {
  if (d.byteLength < 13 || d.getUint8(0) !== 0xA4) return {};
  const o = {}, p = d.getUint8(4);
  if (p === 25) {
    const cad = d.getUint8(6), w = U16(d, 9) & 0xFFF; BT.tFec = performance.now(); BT.aCalibrer = !!(d.getUint8(10) >> 4 & 3);
    if (cad !== 255) o.cadence = cad; if (w !== 0xFFF) o.puissance = w;
  } else if (p === 16) { const v = U16(d, 8); if (v !== 0xFFFF) o.vitesse = v / 1000; }
  return o;
}
/* ses services de secours (puissance, cadence ordinaires) : seulement tant que la page 25 ne dit rien */
const siPasFEC = lire => d => performance.now() - BT.tFec < 4000 ? {} : lire(d);

async function ecrireFEC(page, nom) {
  const c = BT.fec, octets = new Uint8Array(messageFEC(page)); if (!c) return -1;
  BT.enCours = (BT.enCours || 0) + 1; STATS_ORDRES.envoyes++;
  const p = (BT.file || Promise.resolve()).then(async () => {
    for (let n = 0; ; n++) try { await c.writeValue(octets); BT.dernierOrdre = performance.now(); noteBT("→ " + nom); STATS_ORDRES.ok++; return 1; }
      catch (e) { if (n < 3 && BT.fec === c) { await attendreMs(250); continue; } noteBT("→ " + nom + " : écriture impossible (" + (e && e.message || e) + ")"); STATS_ORDRES.echecs++; return -1; }
  }).finally(() => BT.enCours--);
  BT.file = p; return p;
}
/* la pente, dans la langue de l'appareil : 1 = partie */
const envoyerPente = (centiemes, nu) => BT.fec ? ecrireFEC(pagePente(centiemes), "pente " + (centiemes / 100).toFixed(1) + " %") : commander(ordrePente(centiemes, nu), 1500);

/* appelé par brancher : vrai si l'appareil parle FE-C (alors FTMS ne sert pas) */
async function brancherTacx(app, serveur, ecouter) {
  BT.reel = /tacx/i.test(app.name || ""); BT.fec = null; BT.tFec = 0; BT.aCalibrer = false;
  if (!await ecouter(TACX_SERVICE, uuidFEC(2), lireFEC, "Tacx")) return false;
  BT.reel = true;
  try { BT.fec = await (await serveur.getPrimaryService(TACX_SERVICE)).getCharacteristic(uuidFEC(3)); } catch (e) { return true; }   // lecture seule : ses watts suffisent pour rouler
  await ecrireFEC(pagePoids(MACHINE.masse || 85), "poids"); await ecrireFEC(pageAir(), "air");
  if (await ecrireFEC(pagePente(0), "pente 0 %") === 1) { BT.ctrl = BT.fec; BT.pilote = "pente"; BT.pente = 0; }
  return true;
}

/* la pente demandée au frein. En côte, l'élan te porte d'abord, comme sur le vélo de Kiki (J.pref) : tant que la route demande plus que ce que tu
   donnes, le frein ne demande que ton effort (+10 %), et il durcit à mesure que la vitesse tombe, sans mur. En descente : la moitié, pour garder un appui. */
function penteVraiVelo(v) {
  const J = JAMBES, p = J.pa = penteRessentie(S.s + (S.vd || 0) * DELAI_VELO);
  if (p <= 0) return p / 2;
  const effort = 1.1 * Math.max(J.pref, J.pw), poids = (MACHINE.masse || 85) * 9.81;
  J.elan = forceRoute(v, p) * v > effort;
  return J.elan ? clamp(p - (forceRoute(v, p) - effort / v) / poids, 0, p) : p;
}
/* le pendant de jambesMaj pour un vrai vélo : mêmes watts lissés, même physique ; rend la pente à envoyer (en centièmes de %) */
function vraiVeloMaj(dt, pente) {
  const J = JAMBES, w = BT.puissance || 0, roue = J.vj = BT.vitesse || 0;
  J.pf += (w - J.pf) * clamp(dt / 2, 0, 1); J.pw += (w - J.pw) * clamp(dt / .7, 0, 1);
  J.engage = (BT.cadence || 0) > 15 || w > 20; J.accroche = J.engage ? 1 : 0; J.tPed = J.engage ? J.tPed + dt : 0;   // la cadence du Flow est devinée au rouleau : elle peut manquer
  if (J.tPed > 5 && w > 0) J.pref += (clamp(w, 80, 350) - J.pref) * clamp(dt / 30, 0, 1);
  J.pr = penteRessentie(S.s);
  BT.v = S.lance || w > 10 ? physiqueVelo(BT.v, J.pw, pente, dt, aspirationVelo()) : 0;
  if (S.lance) S.pedales = (S.pedales || 0) + (BT.cadence || 0) / 60 * dt;   // la cadence moyenne du bilan
  const g = penteVraiVelo(BT.v);
  J.pc = J.vise = Math.max(0, forceRoute(roue, (BT.pente || 0) / 1e4) * roue) * BT.etalon;   // ce que son frein devrait demander à cette vitesse : le rapport du vélo compare avec ses watts
  journalJambes(pente, g * 100);
  return Math.round(clamp(g * 1e4, -1000, 2000) / 10) * 10;
}
