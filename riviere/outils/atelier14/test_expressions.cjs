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
 const e=await Coureur.equipage({coureur:"grimpeur",velo:VeloPop.fabriquer(),habits:false});
 for(const profilBD of ["fin","sport","solide"]){
  for(const tete of ["foot","route","aucun"]){
   Figurine.habiller(e,{profilBD,tete,mimiquesBD:true});
   const m=e.figurine, p=m.geometry.attributes.position, ref=p.array.slice();
   if(tete==="foot"){
    const bandes=e.atelier.pieces.filter(t=>t[3]?.nom==="bande");
    assert.equal(bandes.length,3);
    const centres=bandes.map(([g])=>{
      const x=g.attributes.position, liste=Array.from({length:x.count},(_,i)=>x.getX(i));
      assert(liste.every(Number.isFinite));
      const lo=Math.min(...liste),hi=Math.max(...liste);
      assert(hi-lo<.029);
      return (lo+hi)/2;
    });
    console.log(profilBD,"bandes",centres);
    assert(Math.abs(centres[0])<1e-6&&Math.abs(centres[1]+centres[2])<1e-6);
   }
   assert(m.geometry.attributes.motif.array.every(x=>x===0));
   const formes=new Set();
   for(const nom of ["effort","souffle","joie","calme","malice","repos"]){
    for(let i=0;i<36;i++){e.expressionBD(nom,1/30);e.poser(1/30,{cadence:80,vitesse:9});}
    e.expressionBD(nom);
    assert(p.array.every(Number.isFinite));
    assert.equal(m,e.figurine);
    formes.add(require("crypto").createHash("sha256").update(p.array).digest("hex"));
   }
   assert.equal(formes.size,6);
   assert.deepEqual(p.array,ref);
  }
 }
 console.log("OK : 3 profils, 3 équipements, 6 expressions sans reconstruction");
}
test().catch(err=>{console.error(err);process.exitCode=1;});
