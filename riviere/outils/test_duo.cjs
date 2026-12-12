// node riviere/outils/test_duo.cjs — branchement et états, sans GPU.
const assert = require("node:assert/strict"), vm = require("node:vm");
const src = require("node:fs").readFileSync(__dirname + "/../jeu/diag.js","utf8");
const start = src.indexOf("// Banc duo Bulle.");
assert(start > 0);
const url = "diag=1&monde=bd&duo=1&cable=0";
function banc(query) {
  const PARAMS = new URLSearchParams(query), enfants = [], gestes = [];
  class Group {
    layers = {mask:4};
    position = {copy(){}};
    rotation = {copy(){}};
    add() {}
    traverse(f){ f(this); }
    translateX(x){ assert.equal(x,1.1); }
    updateMatrixWorld(){}
  }
  const b = {PARAMS, DIAG: PARAMS.has("diag") && {course:{v:10}}, window:{__diag:{}},
    S:{mode:"essai",s:1}, COUREUR:{etat:"pret",g:new Group()}, THREE:{Group},
    VeloPop:{fabriquer(){}}, ficheVeloEB(){}, Figurine:{habiller(){}}, ficheCoureur(){}, eclairerCoureur(){},
    constructions:0, Coureur:{async equipage(){ b.constructions++; return {detail(){},poser(dt,o){ gestes.push(o); }}; }},
    scene:{add(o){ enfants.push(o); o.parent=this; },remove(o){ enfants.splice(enfants.indexOf(o),1); o.parent=null; }},
    PISTE:{PENTE:[.05]}, idx:()=>0, VELO:{incl:0}, diagDebut(){}, herosAPart:()=>[b.COUREUR.g],
    joueur:0, poserCoureur(){ b.joueur++; b.COUREUR.g.visible=true; }, enfants, gestes};
  vm.runInNewContext(src.slice(start), b);
  return b;
}
(async () => {
  for (const p of url.split("&")) assert.equal(banc(url.replace(p,"")).window.__diag.duo,undefined);
  const b = banc(url), d = b.window.__diag, frame = () => { b.diagDebut(); b.poserCoureur(0,.033,b.S,{}); };
  b.S.mode="vraie"; await assert.rejects(d.duo()); b.S.mode="essai";
  await assert.rejects(d.duo(true,NaN));
  assert.equal(b.constructions,0);
  const attente=d.duo(); await d.duo(false); await attente;
  assert.equal(b.enfants.length,0);
  await d.duo(true,73); frame();
  assert.equal(b.herosAPart()[1],b.enfants[0]); assert.equal(b.gestes[0].cadence,73);
  assert.equal(d.duoEtat().poses,1);
  // Ordre réel du mode BD par défaut : diagDebut, dessin de la pose N, pose N+1.
  assert.equal(b.enfants[0].visible,true);
  b.diagDebut();
  assert.equal(b.enfants[0].visible,true,"partenaire masqué au dessin anticipé");
  b.COUREUR.g.visible=false;
  b.diagDebut();
  assert.equal(b.enfants[0].visible,false);
  b.COUREUR.g.visible=true;
  await d.duo(false); frame(); assert.equal(b.enfants.length,0); assert.equal(b.herosAPart().length,1);
  assert.equal(b.gestes.length,1); assert.equal(b.joueur,2);
  await d.duo(true,95); frame(); assert.equal(b.gestes[1].cadence,95); assert.equal(b.constructions,1);
  b.S.mode="vraie"; frame(); assert.equal(b.enfants.length,0); assert.equal(b.gestes.length,2);
  console.log("OK duo : conditions, annulation, cadence, liste de rendu, arrêt, réemploi, sortie");
})().catch(err=>{console.error(err);process.exitCode=1;});
