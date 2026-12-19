// 19R.2 · uniquement dans le worker des Huit paysages.
function lisiere(F,{variante:v,essence:e,plan:p}){
 const pin=e===1,mince=e===2,t=v*Math.PI*2
 let seed=(v*2147483647)|0
 const r=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),j=n=>(r()-.5)*n
 const teinte=pin?Math.floor(r()*6):mince?(r()<.62?1:3):[0,0,1,2,3,4,4,5,0,0][Math.floor(r()*10)]
 const h=pin?8.6+r()*4.6:mince?8.8+r()*2.9:6.9+r()*2.5
 const w=pin?3.7+r()*2.1:mince?3.2+r()*1.5:6.3+r()*2.4
 function plan(x,y,z,l,H,id){
  const [X,Z]=F.monde(x,z)
  ;(F.cartes??=[]).push([X,F.oy+y*F.k,Z,l*F.k,H*F.k,id])
 }
 if(p===2){plan(0,-.38,0,w,h+.6,pin?6+teinte:teinte);return}
 const brun=hex(pin?'#453338':mince?'#846451':'#583e34')
 function branche(a,b,r){
  const [x,y,z]=b.map((q,i)=>q-a[i])
  F.pointe(...a,x,y,z,r,Math.hypot(x,y,z),4,brun)
 }
 if(pin){
  F.cyl(0,-.5,0,.24,.085,h*.6,5,brun)
  plan(0,.64,0,w,h-.64,6+teinte)
  // Les deux côtés ne partent pas de la même hauteur.
  for(let i=0;i<5;i++){
   const a=t+2.4*i,d=w*(.15-.012*i),y=h*(.32+.088*i+j(.065)),x=d*Math.cos(a),z=d*Math.sin(a)
   const L=w*(.56-.053*i+j(.1)),H=h*(.205+j(.055))
   branche([0,y+.34,0],[x,y,z],.085)
   plan(x,y-H*.64,z,L,H,12+teinte%3+(i%2?3:0))
  }
 }else{
  const b=[j(.49),2.27,j(.4)]
  F.cyl(0,-.52,0,mince?.21:.35,.16,2.88,6,brun)
  branche([0,1.3,0],b,.24)
  const n=mince?4:5,port=j(.9)
  for(let i=0;i<=n;i++){
   const a=t+2.4*i,d=i?w*(.19+r()*.13):0,x=d*Math.cos(a)+port*.39,z=d*Math.sin(a)
   const y=i?h*(.43+.06*i+j(.12)):h*.8
   const c=[x*.59,y*.7,z*.59]
   branche(b,c,.17);branche(c,[x,y,z],.123)
   const H=h*(mince?.53:.4)*(1+j(.28)),L=w*(.42+r()*.19)
   plan(x,y-H*.49,z,L,H,18+2*teinte+(i%2))
  }
 }
}
function sousBois(F,o){
 const v=o.variante
 for(let j=0;j<4;j++){
  const a=v*6+j*2.4,x=.82*Math.cos(a),z=.82*Math.sin(a),y=solLocal(F,x,z),h=.39+.46*Math.sin(a*4)**2
  
   const [X,Z]=F.monde(x,z)
   ;(F.cartes??=[]).push([X,F.oy+(y-.17)*F.k,Z,1.62*F.k,h*1.55*F.k,30+(Math.floor(v*6)+j)%6])
  
  for(let i=0;i<5;i++){
   const X=x+.6*Math.sin(a+i),Z=z+.6*Math.cos(a+i),Y=solLocal(F,X,Z),H=Y+.35+.33*Math.sin(i+a)**2
   F.tri([X-.07,Y-.05,Z],[X+.15,H,Z+.09],[X+.08,Y-.05,Z+.07],hex(i%2?'#ddd679':'#769039'),[0,1,0])
  }
 }
}
OBJETS.puys_arbre=lisiere
const talusInitial=OBJETS.puys_talus
OBJETS.puys_talus=(F,o)=>o.roche?talusInitial(F,o):sousBois(F,o)
onmessage=e=>{
 const t=performance.now(),a=secteur(e.data),g=performance.now()
 indexer(a)
 a.generation=g-t;a.optimisation=performance.now()-g;a.envoi=performance.timeOrigin+performance.now()
 const buffers=[a.position.buffer,a.color.buffer]
 if(a.index)buffers.push(a.index.buffer)
 postMessage(a,buffers)
}
