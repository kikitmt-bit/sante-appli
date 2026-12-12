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
  for(const yeux of ["ovales","mi","grands","points"])for(const [i,lunettes] of ["aucune","sport","rondes","etoiles"].entries())
    fiches.push({yeux,lunettes,barbe:["aucune","moustache","courte","longue"][i],coiffure:["meche","courte","queue","rase"][i],bouche:["sourire","neutre","dents","o"][i]});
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
 // Variation sur une même jambe, mêmes triangles et mêmes poses. Compter les
 // changements de teinte simultanés aux trois sommets sur deux images consécutives.
 Figurine.habiller(e,{profilBD:"sport"});
 const m=e.figurine,idx=m.skeleton.bones.indexOf(e.os.calf_l);
 const g=m.geometry.toNonIndexed(),p=g.attributes.position;
 const plat=g.clone();plat.computeVertexNormals();
 const ids=[];
 for(let i=0;i<p.count;i+=3)if([0,1,2].every(j=>g.attributes.skinIndex.getX(i+j)===idx))ids.push(i);
 assert(ids.length>0);
 const lumiere=new THREE.Vector3(3,5,-2).normalize(),temp=new THREE.Vector3();
 const inv=m.skeleton.boneInverses[idx].clone().multiply(m.bindMatrix);
 const avant=[[],[]], bascules=[0,0];
 e.gestesAuto=false;e.prochainRegard=1e9;e.prochainGeste=1e9;
 for(let k=0;k<180;k++){
   e.poser(1/30,{cadence:78,vitesse:8,danse:0});
   e.groupe.updateMatrixWorld(true);
   const monde=e.os.calf_l.matrixWorld.clone().multiply(inv);
   for(const [j,obj] of [plat,g].entries())for(const i of ids){
     let noirs=0,clairs=0;
     for(let q=0;q<3;q++){
       const val=temp.fromBufferAttribute(obj.attributes.normal,i+q).transformDirection(monde).dot(lumiere)*Math.PI*.74;
       if(val<(j?.082:.12))noirs++;if(val>=(j?.158:.12))clairs++;
     }
     const ton=noirs===3?-1:clairs===3?1:0;
     if(ton*avant[j][i]===-1)bascules[j]++;
     avant[j][i]=ton;
   }
 }
 console.log("Mollet gauche : triangles, bascules facettes / lissage",ids.length,bascules);
 assert(bascules[1]<bascules[0]);
 console.log(nb,"assemblages finis, matrices des appuis inchangées");
}
test().catch(err=>{console.error(err);process.exitCode=1;});
