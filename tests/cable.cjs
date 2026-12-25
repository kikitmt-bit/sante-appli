// L'arrêt et la reprise du pédalage par le câble, la résistance qui suit le rapport, les départs en côte : node tests/cable.cjs
const assert = require("node:assert/strict"), monde = require("./appareils.cjs");
async function simuler() {
  let pente = -.06, cadenceFigee; const M = monde({setTimeout() {}}), {H, S, api, dire} = M, {CABLE, BT, JAMBES, COMMANDE_CABLE: commande, VELO} = api;
  H.pente = pente; H.t = 1; Object.assign(S, {mode: "essai", lance: true, vd: 10}); CABLE.voulu = true; api.brancherCable(); dire({k: "pilote", version: 2});
  api.fauxHomeTrainer(); const velo = M.m.window.__faux; velo.connecte = true;
  api.fauxCable(m => dire({...m, cad: cadenceFigee ?? m.cad})); const trame = H.intervalles.at(-1);
  async function seconde(cadence) {   // une seconde : la trame du câble, puis la première image du jeu ; vrai si les pédales tournent
    velo.cadence = cadence; H.t += 988; trame(); H.t += 12; S.t = H.t / 1000; api.capteursMaj(.012); S.vd = 10; api.animerVelo(.012, S); await Promise.resolve(); return VELO.cadence > 0;
  }

  for (const cadence of [55, 65, 80]) {
    for (let j = 0; j < 30; j++) {
      const tourne = await seconde(cadence);
      if (j > 2) assert.ok(tourne);
    }
    cadenceFigee = cadence;
    if (cadence === 55) assert.ok(await seconde(0));
    assert.equal(await seconde(0), false);
    assert.ok(BT.v > 0);
    cadenceFigee = undefined;
    const reprise = await seconde(cadence) || await seconde(cadence);
    assert.ok(reprise);
  }
  for (const cadence of [80, 70, 65, 64, 55, 48, 40, 30, 25]) {
    for (let j = 0; j < 20; j++) assert.ok(await seconde(cadence));
  }
  assert.equal(await seconde(0), false);
  assert.ok(await seconde(80));
  dire({k: "d8", niv: 30});
  assert.equal(commande.confirme, null);
  dire({k: "d2", niv: 17});
  await seconde(80);
  const rapport = api.rapportVelo();
  assert.ok(rapport.includes("arrêt : D1 → animation 12 ms"));
  assert.ok(rapport.includes("reprise : D1 → animation 12 ms"));
  assert.equal(JAMBES.lignes.at(-1).split(";")[30], "17");   // dernier_cran_D2

  async function stabiliser(k, v) {
    BT.braquet = k;
    for (let i = 0; i < 650; i++) {
      BT.v = v;
      S.t = H.t / 1000;
      api.jambesMaj(.02, pente);
      await api.appliquerChargeCable(JAMBES.pc, JAMBES.cad);
      H.t += 20;
    }
    return commande.niveau;
  }
  BT.cadence = 65;
  for (const v of [7, 14]) {   // en descente, plus le rapport est grand plus on appuie ; à 50 km/h les plus petits tournent dans le vide (cran 1), comme en vrai
    const niveaux = [];
    for (const k of [13, 14, 15]) niveaux.push(await stabiliser(k, v));
    assert.ok(niveaux[0] <= niveaux[1] && niveaux[1] <= niveaux[2] && niveaux[0] < niveaux[2], niveaux.join(" / "));
  }
  // (21/12) en côte, la résistance suit le rapport tout de suite et ne disparaît jamais : c'était le trou de 3 s à chaque rapport plus facile
  H.pente = pente = .07;
  const juste = (k, v) => api.forceRoute(v, pente) * api.developpement(k) / 6.283;   // Nm aux pédales sur un vrai vélo
  const visee = () => JAMBES.vise / (BT.cadence * 6.283 / 60);
  JAMBES.pref = 350;
  for (const [avant, apres] of [[6, 5], [5, 3], [4, 5]]) {
    BT.cadence = 65;
    const v = 65 * api.developpement(avant) / 60;
    await stabiliser(avant, v);
    assert.ok(Math.abs(visee() / juste(avant, v) - 1) < .05, "rapport " + avant + " : " + visee());
    BT.braquet = apres; BT.v = v; api.jambesMaj(.02, pente);
    assert.ok(visee() > .72 * juste(apres, v) && visee() < 1.3 * juste(apres, v), avant + " → " + apres + " : " + visee() + " au lieu de " + juste(apres, v));
  }
  // en descente (25/12, le réalisme d'abord) : léger quand la roue file plus vite que les jambes, l'appui revient quand on la rattrape, jamais plus dur sur un rapport plus petit
  H.pente = pente = -.08;
  { const force = (k, cad, v) => { BT.cadence = cad; BT.braquet = k; BT.v = v; JAMBES.dev = 0; for (let i = 0; i < 200; i++) { BT.v = v; api.jambesMaj(.02, pente); } return visee(); }, n = api.BOITE.n;
    const calme = force(n, 70, 18), appuie = force(n, 82, 18), vite = force(n, 70, 21), dessous = force(n - 1, 70, 18);
    assert.ok(calme > 13 && calme < 22, "descente à 65 km/h, dernier rapport : " + calme);
    assert.ok(appuie > calme + 2 && vite < calme - 1 && dessous < calme, "descente : " + [calme, appuie, vite, dessous]); }
  // peu de watts dans une forte pente : tant que les jambes tournent, le vélo avance (25/12 : il restait bloqué à 0)
  for (const [p, w, cad] of [[.093, 95, 42], [.12, 120, 44], [.14, 145, 43]]) {
    let v = 0; const vj = api.developpement(1) * cad / 60; for (let i = 0; i < 1500; i++) v = api.physiqueVelo(v, w, p, .02, 0, vj);
    assert.ok(v > .8 && v < 1.3, "à " + p * 100 + " %, " + w + " W : " + v + " m/s");
  }
  H.pente = pente = .07;
  // repartir à l'arrêt dans une côte à 7 % : jamais bien plus que la pente elle-même, pendant tout le départ
  for (const k of [2, 4]) {
    BT.cadence = 0; BT.braquet = k; BT.v = 0; for (let i = 0; i < 100; i++) api.jambesMaj(.02, pente);
    BT.cadence = 60; BT.puissance = 200;
    for (let i = 0; i < 300; i++) { api.jambesMaj(.02, pente); assert.ok(visee() < Math.max(31, 1.25 * juste(k, BT.v)), "départ en côte, rapport " + k + " : " + visee()); }
  }
  // jambes bien plus lentes que la roue : vraie roue libre
  BT.braquet = 2; BT.v = 9; api.jambesMaj(.02, pente);
  assert.equal(JAMBES.vise, 0);
}
simuler().then(() => console.log("câble : tout va bien")).catch(e => { console.error(e); process.exitCode = 1; });
