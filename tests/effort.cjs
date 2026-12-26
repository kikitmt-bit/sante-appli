// L'effort que montre le cycliste (code/cycliste/effort.js) : node tests/effort.cjs
const assert = require("node:assert/strict"), src = require("node:fs").readFileSync(require("node:path").join(__dirname, "../code/cycliste/effort.js"), "utf8"), clamp = (x, a, b) => Math.max(a, Math.min(b, x));
function monde(garde = {}, S = {mode: "vraie"}, BT = {}) {   // dix fois par seconde, comme si on roulait
  const H = {t: 1e6}, ecrits = [], o = new Function("performance", "lireReglage", "ecrireReglage", "habituelle", "clamp", "S", "BT", "plusTard", src + "\nreturn {EFFORT, effortMaj};")(
    {now: () => H.t}, (k, d) => garde[k] ?? d, (k, v) => { garde[k] = v; ecrits.push([k, v]); }, () => 120, clamp, S, BT, f => f());
  const rouler = (s, w, {pente = 0, pedale = true, coeur = null} = {}) => { let r, debout = 0, long = 0, d = 0, fois = 0;
    for (let k = 0; k < s * 10; k++) { H.t += 100; r = o.effortMaj(.1, w, pedale, pente, coeur); if (r.danse) { if (!d) fois++; d += .1; debout += .1; long = Math.max(long, d); } else d = 0; }
    return {...r, debout, long, fois}; };
  return {...o, H, ecrits, garde, rouler};
}
{ const M = monde({bulle_effort_v1: [120, 90]}), a = M.rouler(1200, 120); assert.ok(Math.abs(a.effort - .45) < .02 && a.fatigue < .25 && !a.debout, "à son allure habituelle : ni fatigué, ni debout");
  const b = M.rouler(120, 180, {pente: .07}); assert.ok(b.effort > .7 && b.fatigue > .4, "deux minutes de côte à une fois et demie : ça se voit " + b.fatigue);
  const c = M.rouler(480, 180, {pente: .07}); assert.ok(c.effort > .62, "dix minutes de côte : forcer ne devient pas « l'habitude » " + c.effort);
  assert.ok(c.debout / 480 > .08 && c.debout / 480 < .35 && c.long < 17 && c.fois >= 5, `debout, puis assis, puis debout : ${c.debout} s en ${c.fois} fois, ${c.long} s au plus`);
  const d = M.rouler(5, 0, {pedale: false, pente: -.05}); assert.ok(!d.danse, "en roue libre, assis"); const e = M.rouler(175, 0, {pedale: false, pente: -.05}); assert.ok(e.effort === .15 && e.fatigue < .1, "trois minutes de descente : remis " + e.fatigue); }
{ const M = monde({bulle_effort_v1: [120, 90]}); M.rouler(60, 120); const r = M.rouler(4, 290); assert.ok(r.danse && r.sprint, "un sprint sur le plat"); assert.ok(!M.rouler(20, 120).danse); }
{ const M = monde({bulle_effort_v1: [120, 90]}); assert.ok(M.rouler(240, 120, {coeur: 165}).fatigue > .6, "le cœur haut : marqué, même à watts ordinaires"); assert.ok(M.rouler(240, 180, {coeur: 100, pente: .07}).fatigue < .3, "le cœur bas : frais");
  assert.ok(Math.abs(M.rouler(60, null, {coeur: 150}).fatigue - .75) < .02, "sans watts : le cœur seul");
  assert.ok(M.ecrits.length && M.ecrits.every(([k, v]) => k === "bulle_effort_v1" && v.length === 2 && v[0] >= 70 && v[0] <= 300 && v[1] <= 90), "gardé : ton allure habituelle et depuis combien de minutes, jamais le cœur"); }
for (const [S, BT] of [[{mode: "essai"}, {}], [{mode: "vraie"}, {faux: true}]]) { const M = monde({}, S, BT); M.rouler(600, 200); assert.equal(M.ecrits.length, 0, "un essai ne change pas ton allure habituelle"); }
{ const garde = {}; for (let k = 0; k < 5; k++) monde(garde).rouler(1500, 160); assert.ok(Math.abs(garde.bulle_effort_v1[0] - 160) < 8, "d'une sortie à l'autre, elle suit ta forme " + garde.bulle_effort_v1); }
{ const M = monde({bulle_effort_v1: [120, 90]}), f = M.rouler(300, 200, {pente: .07}).fatigue; M.H.t += 300000; const g = M.rouler(1, 120).fatigue; assert.ok(f > .6 && g < .15, `cinq minutes d’arrêt : reposé (${f} puis ${g})`); }
console.log("l'effort du cycliste : tout va bien");
