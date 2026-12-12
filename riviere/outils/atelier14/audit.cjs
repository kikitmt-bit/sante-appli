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
// Dans Node avec Three r128 et ses trois modules examples/js, ou dans une page de diagnostic de Bulle.
async function auditEquipages() {
  const fabriquer = async (fiche={}, velo={}) => {
    const v=VeloPop.fabriquer(velo);
    const e=await Coureur.equipage({coureur:"grimpeur",velo:v,habits:false});
    Figurine.habiller(e,fiche);
    e.gestesAuto=false; e.prochainRegard=1e9; e.prochainGeste=1e9;
    return e;
  };
  const cout=e=>{
    let maillages=0,triangles=0,sommets=0;
    e.groupe.traverseVisible(o=>{
      if(!o.isMesh) return;
      const g=o.geometry, n=g.attributes.position.count;
      maillages++; triangles+=(g.index?g.index.count:n)/3; sommets+=n;
    });
    return {maillages,triangles,sommets};
  };
  function pose(e,cadence,dt=1/30){
    e.poser(dt,{cadence,vitesse:9,effort:.55,braquet:7,nBraquets:15});
    e.groupe.updateMatrixWorld(true);
  }
  const a=await fabriquer(), b=await fabriquer({haut:"hawai",bas:"pantalon"},{guidon:"plat",roues:"rayons"});
  const erreurs=[], profils=[], contacts=[], habits=[];
  if(a.figurine.skeleton===b.figurine.skeleton) throw Error("Squelette partagé");
  const capturer=e=>{
    const v=[];
    e.groupe.traverse(o=>{v.push(...o.matrixWorld.elements, +o.visible);});
    if(!v.every(Number.isFinite)) throw Error("Transformation non finie");
    return v;
  };
  for(let i=0;i<120;i++){
    pose(a,68); const avant=capturer(a);
    pose(b,97); capturer(b); a.groupe.updateMatrixWorld(true);
    if(capturer(a).some((x,j)=>x!==avant[j])) throw Error("Influence du partenaire à "+i);
  }
  for(const n of [0,1,2,0]) {
    a.detail(n); pose(a,68);
    profils.push({niveau:n,...cout(a),corps:a.figurine.visible,loin:a.figurineLoin.visible});
  }
  for(const guidon of Object.keys(VeloPop.PIECES.guidon.choix))
    for(const position of Object.keys(VeloPop.PIECES.position.choix))
      for(const compteur of Object.keys(VeloPop.PIECES.compteur.choix)){
        const v=VeloPop.fabriquer({guidon,position,compteur});
        const alertes=v.scene.userData.contacts;
        if(alertes.length) erreurs.push({guidon,position,compteur,alertes});
        contacts.push(alertes.length);
      }
  for(const haut of Object.keys(Figurine.PIECES.haut.choix))
    for(const bas of Object.keys(Figurine.PIECES.bas.choix)){
      Figurine.habiller(b,{haut,bas});
      const alertes=Figurine.controler(b);
      if(alertes.length) erreurs.push({haut,bas,alertes});
      habits.push(alertes.length);
    }
  return {profils,images:120,postes:contacts.length,tenues:habits.length,erreurs};
}
// Prototype isolé. Aucune modification du jeu ou des maillages affichés.
function indexExact(g){
  const a=Object.entries(g.attributes);
  if(g.index || g.groups.length || a.some(([,v])=>!(v.array instanceof Float32Array)||v.isInterleavedBuffer))return null;
  const n=g.attributes.position.count;
  const table=new Map(),orig=[],index=[];
  const bits=a.map(([,v])=>new Uint32Array(v.array.buffer,v.array.byteOffset,v.array.length));
  for(let i=0;i<n;i++){
    let k="";
    for(let j=0;j<a.length;j++){
      const d=a[j][1].itemSize;
      for(let t=0;t<d;t++)k+=bits[j][i*d+t]+",";
    }
    if(!table.has(k)){table.set(k,orig.length);orig.push(i);}
    index.push(table.get(k));
  }
  const compact=new THREE.BufferGeometry();
  compact.setIndex(index);
  let avant=0,apres=compact.index.array.byteLength;
  for(const [nom,v] of a){
    const d=v.itemSize,arr=new Float32Array(orig.length*d);
    orig.forEach((i,j)=>arr.set(v.array.subarray(i*d,(i+1)*d),j*d));
    compact.setAttribute(nom,new THREE.BufferAttribute(arr,d,v.normalized));
    avant+=v.array.byteLength;apres+=arr.byteLength;
    for(let i=0;i<n;i++)for(let t=0;t<d;t++)
      if(!Object.is(arr[compact.index.array[i]*d+t],v.array[i*d+t]))throw Error("Différence sur "+nom);
  }
  return {avant,apres,n,uniques:orig.length};
}
function potentiel(){
 const resultats=[];
 for(const cadre of Object.keys(VeloPop.PIECES.cadre.choix)){
  const v=VeloPop.fabriquer({cadre}),total={cadre,avant:0,apres:0,n:0,uniques:0};
  v.scene.traverseVisible(o=>{
    if(!o.isMesh||o.name==="chaine"||o.userData.tag==="pneu")return;
    const r=indexExact(o.geometry);
    if(r && r.avant>r.apres)for(const k in r)total[k]+=r[k];
  });
  resultats.push(total);
 }
 return resultats;
}
auditEquipages().then(r=>{console.log(JSON.stringify({...r,indexation:potentiel()},null,2));if(r.erreurs.length)process.exitCode=1;}).catch(e=>{console.error(e);process.exitCode=1;});
