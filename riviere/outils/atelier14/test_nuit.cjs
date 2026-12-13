const fs=require("fs"), path=require("path"),vm=require("vm"),assert=require("node:assert/strict");
global.window=global; global.self=global;global.document={currentScript:null};global.location={search:""};
global.THREE=require("./three.min.js");
for(const file of ["GLTFLoader","SkeletonUtils","BufferGeometryUtils"])require("./"+file+".js");
const base=path.resolve(process.argv[2]||"velo");
THREE.GLTFLoader.prototype.load=function(url,ok,progress,ko){
 const buf=fs.readFileSync(path.join(base,"modeles",path.basename(url)));
 this.parse(buf.buffer.slice(buf.byteOffset,buf.byteOffset+buf.byteLength),"",ok,ko);
};
for(const n of ["coureur","gabarit","figurine","velopop"])vm.runInThisContext(fs.readFileSync(path.join(base,"jeu",n+".js"),"utf8"),{filename:n+".js"});

async function test(){
 let postes=0,tenues=0,alertes=[];
 for (const cadre of Object.keys(VeloPop.PIECES.cadre.choix))
 for (const guidon of Object.keys(VeloPop.PIECES.guidon.choix))
 for (const position of Object.keys(VeloPop.PIECES.position.choix))
 for (const selle of Object.keys(VeloPop.PIECES.selle.choix)){
  const v=VeloPop.fabriquer({cadre,guidon,position,selle,compteur:"relief",extras:["sacoche","bidon"]});
  assert(v.scene.userData.centreCompteur.every(Number.isFinite));
  if(v.scene.userData.contacts.length)alertes.push({cadre,guidon,position,selle,contacts:v.scene.userData.contacts});
  v.scene.traverse(m=>{if(m.isMesh)for(const a of Object.values(m.geometry.attributes))assert(a.array.every(Number.isFinite));});
  postes++;
 }
 console.log("Postes vérifiés",postes,"alertes de contact",alertes.length,JSON.stringify(alertes.slice(0,1)));
 const e=await Coureur.equipage({coureur:"grimpeur",velo:VeloPop.fabriquer({compteur:"relief",extras:["sacoche","bidon"]}),habits:false});
 for(const profilBD of ["fin","sport","solide"])for(const haut of ["maillot","long"])for(const bas of ["cuissard","short","pantalon","tutu"])for(const extras of [[],["dossard"]]){
  Figurine.habiller(e,{profilBD,haut,bas,extras,motif:"puys",mimiquesBD:true});
  assert.equal(e.atelier.pieces.filter(t=>t[3]?.nom==="antenne").length,1);
  assert.equal(e.atelier.pieces.filter(t=>t[3]?.nom==="poche").length,3);
  for (const n of [0,1,2,0]){
   e.detail(n);
   for(let j=0;j<8;j++){
    e.poser(1/30,{cadence:85,vitesse:9,danse:n===1?1:0});
    e.groupe.updateMatrixWorld(true);
    for(const nom of ["head","hand_l","foot_r","pelvis"])assert(e.os[nom].matrixWorld.elements.every(Number.isFinite));
   }
   const m=n===2?e.figurineLoin:e.figurine;
   assert(m.visible);
   for(const a of Object.values(m.geometry.attributes))assert(a.array.every(Number.isFinite));
  }
  tenues++;
 }
 console.log("Tenues vérifiées",tenues);
 for(const motif of ["echarpe","puys"]){
  Figurine.habiller(e,{profilBD:"sport",motif});
  console.log(motif,e.figurine.userData.triangles,e.figurineLoin.userData.triangles);
 }
 for(const compteur of ["gps","relief"])for(const extras of [["bidon"],["bidon","sacoche"]]){
  console.log(compteur,extras,VeloPop.fabriquer({compteur,extras,roues:"rayons"}).scene.userData.triangles);
 }
 assert.equal(alertes.length,0);
}
test().catch(err=>{console.error(err);process.exitCode=1;});
