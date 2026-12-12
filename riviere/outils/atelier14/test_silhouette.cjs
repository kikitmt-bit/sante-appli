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
 const v=VeloPop.fabriquer();
 const e=await Coureur.equipage({coureur:"grimpeur",velo:v,habits:false});
 const equip={tete:"route",motif:"echarpe"};
 const ref=[];
 for(const profilBD of ["initial","fin","sport","solide"]){
  const x=await Coureur.equipage({coureur:"grimpeur",velo:VeloPop.fabriquer(),habits:false});
  Figurine.habiller(x,{...equip,profilBD}); x.gestesAuto=false;x.prochainRegard=1e9;x.prochainGeste=1e9;
  for(let k=0;k<120;k++){
   x.poser(1/30,{cadence:80,vitesse:9,danse:k>=45?1:0,effort:.65,braquet:7,nBraquets:15});
   x.groupe.updateMatrixWorld(true);
   const p=["hand_l","hand_r","foot_l","foot_r","pelvis"].flatMap(n=>x.os[n].matrixWorld.elements);
   assert(p.every(Number.isFinite));
   if(profilBD==="initial")ref.push(p);else assert.deepEqual(p,ref[k]);
  }
  console.log(profilBD,x.figurine.userData.triangles,x.figurineLoin.userData.triangles);
 }
 let nb=0;
 for(const profilBD of ["fin","sport","solide"]){
  const fiches=[];
  for(const haut of Object.keys(Figurine.PIECES.haut.choix))
   for(const bas of Object.keys(Figurine.PIECES.bas.choix))fiches.push({haut,bas});
  for(const tete of Object.keys(Figurine.PIECES.tete.choix))fiches.push({tete,haut:"hawai",coiffure:"afro",extras:["cape"]});
  for(const f of fiches){
   Figurine.habiller(e,{...f,profilBD});
   for(const n of [0,2,0]){
    e.detail(n);e.poser(1/30,{cadence:76,vitesse:8,danse:n===0?1:0});
    const m=n===2?e.figurineLoin:e.figurine;
    assert(m.visible);
    for(const a of Object.values(m.geometry.attributes))assert(a.array.every(Number.isFinite));
   }
   nb++;
  }
 }
 console.log(nb,"assemblages finis, matrices des appuis inchangées");
}
test().catch(err=>{console.error(err);process.exitCode=1;});
