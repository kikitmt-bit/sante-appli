// node riviere/outils/test_puys.cjs
const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm"),path=require("node:path");
const lire=f=>fs.readFileSync(path.join(__dirname,"..",f),"utf8");
const recup=(s,a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i);assert(i>=0&&j>i);return s.slice(i,j)};
const materiel=recup(lire("contenu/montures/figurine.js"),"function equipementPuys(","async function fabriquerCoureur(");
const relief=recup(lire("moteur_velo/rendu.js"),"function chainePuys(","const FINESSE =");
const c={PARAMS:new URLSearchParams(),JEU_VELO:true,hex:()=>[.2,.3,.4],Figurine:{FICHE_DEFAUT:{}},VeloPop:{FICHE_DEFAUT:{couleurs:{}}}};
vm.runInNewContext(materiel+relief,c);
for(const s of ["","monde=bd","puys=1","puys=1&monde=autre"]){
 c.PARAMS=new URLSearchParams(s);assert.equal(c.equipementPuys(false),null)
}
c.PARAMS=new URLSearchParams("monde=bd&puys=1");
c.JEU_VELO=false;assert.equal(c.equipementPuys(true),null);c.JEU_VELO=true;
assert.equal(c.equipementPuys(false).corps.profilBD,"sport");
assert.equal(c.equipementPuys(true).velo.cadre,"vtt");
c.PARAMS.set("tenue","aydat");assert.equal(c.equipementPuys(false).velo.cadre,"vtt");
assert.deepEqual(c.VeloPop.FICHE_DEFAUT,{couleurs:{}});
const pos=[],col=[],bas=[],idx=[];
c.chainePuys(pos,col,bas,idx,2500);
assert.equal(pos.length,col.length);assert.equal(pos.length,bas.length*3);
assert(pos.every(Number.isFinite)&&idx.every(i=>i>=0&&i<bas.length));
assert(idx.length>0&&idx.length%3===0);
for(let i=0;i<idx.length;i+=3){
 const [a,b,d]=idx.slice(i,i+3).map(n=>pos.slice(n*3,n*3+3));
 assert(a[1]>b[1]||d[1]>b[1]);
}
console.log("Options, isolation, inversion, indices et géométrie OK.",idx.length/3,"triangles ajoutés au panorama.");
