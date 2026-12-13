// node riviere/outils/test_lisieres.cjs [répertoire de Three r128]
const assert=require("node:assert/strict"),vm=require("node:vm"),fs=require("node:fs"),path=require("node:path");
const source=p=>fs.readFileSync(path.resolve(__dirname,"..",p),"utf8");
const ctx={OBJETS:{},hex:s=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16)/255),solLocal:(_,x,z)=>.4*x-.15*z,
  nrm:a=>a.map(v=>v/Math.hypot(...a)),EFFETS:{vent:false}};
const forme=source("moteur_velo/forme.js"), arb=source("contenu/objets/monde-allier.js");
vm.runInNewContext(forme.slice(forme.indexOf("class Forme {"),forme.indexOf("  boule("))+"}\nthis.F=Forme;\n"+arb.slice(arb.indexOf("function feuillagePuys(")),ctx);
function traiter(type,opts){
  const f=new ctx.F();f.faces=null;
  ctx.OBJETS[type](f,opts);
  for(const a of [f.p,f.n,f.c])assert(a.length>0&&a.length===f.p.length&&a.every(Number.isFinite));
  assert.equal(f.p.length%9,0);
  return f.p;
}
for(let essence=0;essence<4;essence++) for(let plan=0;plan<3;plan++) for(let i=0;i<8;i++){
  const o={essence,plan,variante:i/8,repere:!i&&!plan&&!essence};
  const p=traiter("puys_arbre",o);assert.deepEqual(p,traiter("puys_arbre",o));
  if(plan===2)assert(p.length/9<=24);
}
for(const roche of [false,true])for(const variante of [0,.5,.9])traiter("puys_talus",{roche,variante});
console.log("96 arbres, six talus, géométrie finie et arbres reproductibles");
if(process.argv[2]){
  const lib=path.resolve(process.argv[2]);global.THREE=require(path.join(lib,"three.min.js"));global.window=global;
  require(path.join(lib,"BufferGeometryUtils.js"));
  vm.runInThisContext(source("../velo/jeu/velopop.js"));
  function stats(cadre,roues,regrouperJantes){
    const e=VeloPop.fabriquer({cadre,roues,regrouperJantes,finitionPuys:true,extras:["sacoche","bidon"],compteur:"relief"});
    const verts=[],tags=[];let n=0;
    e.scene.traverse(m=>{
      if(!m.isMesh)return;n++;
      const nom=m.parent.name+"|"+(m.userData.tag||"");if(m.userData.tag)tags.push(nom);
      const a=m.geometry.attributes;
      for(let i=0;i<a.position.count;i++)verts.push([nom,...["position","normal","color"].flatMap(k=>Array.from(a[k].array.subarray(i*3,i*3+3)))].join(","));
    });
    return {verts:verts.sort(),tags:tags.sort(),n};
  }
  for(const [cadre,roues] of [["route","rayons"],["vtt","branches5"]]){
    const a=stats(cadre,roues,false),b=stats(cadre,roues,true);
    assert.deepEqual(a.tags,b.tags);assert.equal(a.verts.length,b.verts.length);
    assert(a.verts.every((v,i)=>v===b.verts[i]));assert.equal(a.n-b.n,2);
    console.log(cadre,a.n,b.n,"sommets, normales, couleurs et étiquettes conservés");
  }
}