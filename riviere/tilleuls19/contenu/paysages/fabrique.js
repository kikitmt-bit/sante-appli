// Code exécuté dans le worker, sans WebGL. Un seul envoi de buffers par secteur.
const RAYON={},OBJETS={},EFFETS={vent:false},hex=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)/255)
const fonce=(c,k)=>c.map(x=>x*k),clamp=(x,a,b)=>Math.max(a,Math.min(x,b))
function solLocal(f,x,z){
 const [X,Z]=f.monde(x,z),q=P[f.s],d=(X-q.x)*q.dx+(Z-q.z)*q.dz
 return (sol(f.s+Math.round((X-q.x)*-q.dz+(Z-q.z)*q.dx),d)[1]-f.oy)/f.k
}
function secteur(i){
 let seed=127*i+157,rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const F=new Forme(),bourg=F.bourg={i,foin:[],avant:[],haies:[],maisons:[],barres:[],plages:[]},debut=i*100,ciel=[0,1,0],zone=i>>3
 const pres=[],points=[],taches=[];const bande=[-110,-76,-48,-28,-16,-9,-5,-3.47,-3.06,-2.95,-2.86,-1.7,0,1.7,2.86,2.95,3.06,3.47,5,9,16,28,48,76,110]
 const gris=hex('#555669'),ligne=hex('#e8dbbd'),ocre=hex('#b69b6b')
 function dalle(a,b,c,d,col){F.quad(a,b,c,d,col,ciel)}
 for(let s=debut;s<debut+100;s+=4){
  const u=tau*(s+2)/L,m=milieu(s+2)
  for(let k=1;k<bande.length;k++){
   const a=bande[k-1],b=bande[k],d=(a+b)/2,r=Math.abs(d)
   const prairie=fonce(m.teinte,r<5?.91:r<9?.81:d<0?1:.92)
   const cour=villages.has(i)&&r<10&&[14,38,66].includes(s+2-debut-(d<0?8:0))
   const couleur=r<2.86?gris:r<2.95?ligne:r<3.06?gris:r<3.47||cour?ocre:fonce(prairie,.96+.055*Math.sin(u*11+d*.09)+.045*Math.sin(u*5+d*.4))
   {
    const j=F.p.length/3;if(r>3.47&&!cour)pres.push([j,s,d],[j+3,s,d])
    const A=[s,a],B=[s,b],C=[s+4,b],D=[s+4,a]
    for(const [k,p] of [A,B,C,A,C,D].entries())points[j+k]=p
   }
   dalle(sol(s,a),sol(s,b),sol(s+4,b),sol(s+4,a),couleur)
  }
 }
 function place(s,d,h=0,angle=0,k=1){
  const q=P[s],a=sol(s,d)
  F.poser(a[0],a[1]+h,a[2],angle,k);F.s=s
 }
 function ombre(s,d,w,r){
  F.poser(0,0,0);const p=sol(s,d);p[1]+=.055
  for(let j=0;j<8;j++){
   const point=j=>{let a=j*tau/8,b=sol(s+Math.round(w*Math.sin(a)),d+r*Math.cos(a));b[1]+=.045;return b}
   F.tri(p,point(j),point(j+1),hex('#546b42'),ciel)
  }
 }
 const village=villages.has(i),foret=zone===2||zone===5
 for(const side of [-1,1]){
  const pas=foret?6:9
  for(let t=4;t<99;t+=pas){
   const s=debut+t
   if(village && t<85)continue
   const d=side*(5.8+rand()*4)
   if(rand()<milieu(s).densite*.77){
    const avantPied=F.p.length/3;tapis(F,s,d);taches.push([avantPied,F.p.length/3-9*3*3])
    place(s,d,-.08,rand()*tau,.78+.43*rand())
    OBJETS.puys_arbre(F,{plan:1,variante:rand(),essence:foret&&rand()<.78?1:rand()<.33?2:0})
   }else if(rand()<.6){
    place(s,side*(4.9+rand()),0,rand()*tau,.9);OBJETS.puys_talus(F,{roche:rand()<.4,variante:rand()})
   }
  }
  for(let j=0;j<Math.round(8+milieu(debut+50).densite*32);j++){
   const s=debut+Math.floor(rand()*100),d=side*(18+rand()*52)
   if(village&&Math.abs(d)<24||zone===4&&side===1&&Math.abs(d)<53)continue
   place(s,d,-.32,rand()*tau,.85+rand()*.65)
   OBJETS.puys_arbre(F,{plan:2,essence:rand()<(foret?.8:.21)?1:0,variante:rand()})
  }
  if(village)for(const t of [14,38,66]){
    const s=debut+t+(side<0?8:0),d=side*(9.6+rand()*1.45),q=P[s]
    place(s,d,.035,Math.atan2(-side*q.dx,-side*q.dz))
    const genre=t===38?'allier_grange':(t===14)===(side<0)?'allier_maison_brique':'allier_maison_volvic'
    const avantMaison=F.p.length/3; bourg.maisons.push([F.ox,F.oy,F.oz,F.lacet,genre.endsWith("brique")?0:genre.endsWith("volvic")?1:2]);F.boite(0,-.52,0,genre==='allier_grange'?9:genre==='allier_maison_brique'?7.4:7.6,.53,genre==='allier_grange'?7.2:6.4,hex('#655956'))
    OBJETS[genre](F,{});bourg.plages.push([avantMaison,F.p.length/3])
    const bord=side*5.7
    if(zone!==6||t!==38)for(let k=4;k<=8;k+=2){
     place(s+k,bord,-.09)
     const depart=F.p.length/3
     bourg.haies.push([F.ox,F.oy,F.oz,2.34,1.28+.28*(k%4),(k+side+9)%4])
     F.cyl(0,0,0,.94,.71,.72+(k%4)*.11,7,hex(k===6?'#637442':'#758840'));bourg.avant.push([depart,F.p.length/3])
    }
    place(s+10,side*7.4,-.08,rand()*tau,.74)
    OBJETS.puys_arbre(F,{plan:1,variante:rand(),essence:2})
  }
  for(let t=10;t<100;t+=50){
   if(village)continue
   place(debut+t,side*3.94,-.06)
   F.cyl(0,0,0,.115,.098,.78,6,hex('#f6eed5'))
   F.cyl(0,.78,0,.099,.098,.16,6,hex('#bf4939'))
   F.cyl(0,.94,0,.098,.078,.115,6,hex('#f6eed5'))
  }
 }
 bordures(F,i)
 agrementer(F,i)
 const avant=F.p.length/3,fleurs=jardin(F,i);const position=new Float32Array(F.p),color=new Uint8Array(F.c.length)
 for(let j=0;j<color.length;j+=3){
  const f=.84+.16*F.n[j+1]-.07*F.n[j]+.05*F.n[j+2]
  for(let k=j;k<j+3;k++)color[k]=clamp(Math.round(F.c[k]*255*f),0,255)
 }
 return {i,bourg,pres,points,tapis:taches,avant,fleurs,position,color,sylve:F.sylve||[],cartes:F.cartes||[]}
}
const PAL={vitre:hex("#304557")}
function h2(x,y){const t=Math.sin(x*12.98+y*78.23)*43758;return t-Math.floor(t)}
