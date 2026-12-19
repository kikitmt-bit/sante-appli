// 19R.2 · uniquement dans le worker des Huit paysages.
// Le worker n'expédie qu'une graine, un repère local et une taille par arbre.
function lisiere(F,{variante:v,essence:e,plan:p}){
 const n=(v*2147483647)>>>0,k=F.k
 const espece=e===1?(n%6===0?5:4):e===2?(n%2===0?2:3):[0,1,0,1,2,5][n%6]
 const id=espece*4+((n>>>7)%4),x=F.ox,z=F.oz
 const q=P[mod(Math.round(F.s)-46,L)],d=Math.hypot(q.x-x,q.z-z)||1
 ;(F.sylve??=[]).push([x,F.oy,z,k,id,p,(q.x-x)/d,(q.z-z)/d])
}
function tapis(F,s,d){
 const vert=hex('#607943'),paille=hex('#b4c459'),p=sol(s,d)
 F.poser(0,0,0)
 const point=(a,b,h=.052)=>{const q=sol(s+Math.round(a),d+b);q[1]+=h;return q}
 const centre=point(0,0),bord=[]
 for(let i=0;i<13;i++){
  const t=i*tau/13,R=1+.22*Math.sin(5*t+s)
  bord.push(point(1.3+2.36*Math.cos(t)*R,1.42*Math.sin(t)*R))
 }
 for(let i=0;i<13;i++)F.tri(centre,bord[i],bord[(i+1)%13],vert,[0,1,0])
 for(let i=0;i<9;i++){
  const a=i*2.4+s,r=.52+.4*Math.sin(s+i)**2,x=p[0]+r*Math.cos(a),z=p[2]+r*Math.sin(a)
  for(let b=-1;b<=1;b++){
   const h=.29+.18*Math.sin(a+b*4)**2
   F.tri([x-.12,p[1]-.12,z-.06],[x+.23*b,p[1]+h,z+.16*Math.cos(a)],[x+.12,p[1]-.12,z+.08],b===0?paille:vert,[0,1,0])
  }
 }
}

function sousBois(F,o){const debutBrins=F.p.length/3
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
 F.bourg.avant.push([debutBrins,F.p.length/3])
}
OBJETS.puys_arbre=lisiere
const talusInitial=OBJETS.puys_talus
OBJETS.puys_talus=(F,o)=>o.roche?talusInitial(F,o):sousBois(F,o)
onmessage=e=>{
 const i=e.data
 const t=performance.now(),a=secteur(i),g=performance.now()
 indexer(a)
 solPrepare(a)
 a.generation=g-t;a.optimisation=performance.now()-g;a.envoi=performance.timeOrigin+performance.now()
 const buffers=[a.position.buffer,a.color.buffer]
 if(a.index)buffers.push(a.index.buffer)
 buffers.push(a.voie.buffer);postMessage(a,buffers)
}

function jardin(F,i){
 const zone=i>>3,village=villages.has(i),origine=100*i
 const densite=[.51,.48,.29,.59,.31,.38,.45,.52][zone]
 const tons=[[1,2,2],[2,3,2],[0,0,3],[1,2,3],[3,2,0],[0,1,2],[1,1,2],[1,2,1]][zone]
 const haut=[0,1,0],cartes=[]
 let seed=123+i,r=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 function pt(s,d,h=0){const p=vue(s,d);p[1]=solVu(s,d)+h;return p}
 const sideFor=d=>d>0?-1:1
 function bouquet(s,d,w,h,id){
  const u=sideFor(d)*(.24+r()*.63),v=Math.sqrt(1-u*u)
  cartes.push([...pt(s-w*u/2,d-w*v/2,-.045),...pt(s+w*u/2,d+w*v/2,-.045),h,id])
 }
 F.poser(0,0,0)
 for(const side of [-1,1]){
  const libre=s=>!village||![14,38,66].some(t=>Math.abs(s-origine-t-(side<0?8:0))<3.6)
  for(let j=0;j<32;j++){
   const s=i*100+j*3.1+r()*1.5,d=side*(3.92+r()*.74)
   if(!libre(s))continue
   const type=r()<.5?0:tons[Math.floor(r()*3)]
   const k=.54+r()*.62
   if(r()<densite){const n=2+Math.floor(r()*5);for(let b=0;b<n;b++)bouquet(s+b*.45,d+side*r()*(village?.5:zone===4?1:1.75),k*(.89+r()*.63),k*(.45+r()*.38),b%3===0?type:0)}
   if((i>=28&&i<=30)?j%6===1:h2(i*79+j,side*27)<[.075,.07,.155,.095,.16,.12,.08,.105][zone]){
    const R=.28+r()*.32,p=pt(s,d),ring=[]
    for(let b=0;b<6;b++){
     const a=b*1.0472,x=R*Math.cos(a),z=R*Math.sin(a)*.87
     ring.push([[p[0]+x,p[1]-.12,p[2]+z],[p[0]+x*.85,p[1]+R*(.42+r()*.26),p[2]+z*.8],[p[0]+x*.52-.06,p[1]+R*.86,p[2]+z*.45]])
    }
    for(let b=0;b<6;b++){
     const a=ring[b],c=ring[(b+1)%6]
     for(let l=0;l<2;l++)F.quad(a[l],c[l],c[l+1],a[l+1],hex((l?['#c4ad87','#b29d83','#e2c899']:['#796e66','#8d816d','#655d58'])[b%3]),haut)
     F.tri(a[2],c[2],[p[0]-.06,p[1]+R*.86,p[2]],hex('#ebd6ac'),haut)
    }
    bouquet(s-.49,d-.16*side,1,.48,2)
   }
  }
  if(village)for(const t of [14,38,66]){
   const s=origine+t+(side<0?8:0)
   for(const sign of [-1,1])for(let b=0;b<4;b++)bouquet(s+sign*(3.6+b*1.15),side*4.29,1.56,.85+r()*.45,b%2?3:1)
  }
 }
 return cartes
}

// Fond continu entre les huit palettes, y compris au retour à zéro.
const prairies=[[145,168,79],[175,184,86],[91,126,79],[152,175,82],[171,171,105],[151,158,62],[173,163,87],[138,166,79]]
function printemps(s){
 const t=mod(s+75,L),i=Math.floor(t/800),u=Math.min(1,t%800/150),k=u*u*(3-2*u)
 return prairies[i].map((c,j)=>c*k+prairies[(i+7)%8][j]*(1-k))
}
function solPrepare(a){
 const palette=Array.from({length:26},(_,j)=>printemps(100*a.i+j*4))
 const voie=new Int16Array(a.position.length/3*2)
 for(let j=0;j<voie.length;j+=2)voie[j]=-2
 for(let j=0;j<a.points.length;j+=3){
  const r=Math.abs((a.points[j][1]+a.points[j+1][1]+a.points[j+2][1])/3)
  if(r>2.86&&r<2.95)continue
  for(let k=j;k<j+3;k++){
   const [s,d]=a.points[k],v=a.index[k],b=Math.abs(d)
   const x=b<=3.06?b*39.54:b<=3.47?121+(b-3.06)*44:139+(b-3.47)*17.5
   voie[v*2]=Math.round(16*(256+Math.sign(d)*x));voie[v*2+1]=Math.round((s-a.i*100)*16)
  }
 }
const xyz=a.position,couleurs=a.color;
 const historique=new Set(),temoin=[]
 for(const [x,y] of a.bourg.avant)for(let k=x;k<y;k+=3)historique.add(k)
 const cache=new Set(),vieux=[];for(const [a0,b0] of a.bourg.plages)for(let k=a0;k<b0;k+=3)cache.add(k);const ordre=[],autres=[],pieds=[],zones=new Map(a.pres.map(([k,s,d])=>[k,[s,d]]))
 const retire=new Set()
 for(const [deb,fin] of a.tapis)for(let k=deb;k<fin;k+=3)retire.add(k)
 for(let i=0;i<a.index.length;i+=3){
  const terrain=zones.get(i)
  const dest=historique.has(i)?temoin:terrain?ordre:retire.has(i)?pieds:cache.has(i)?vieux:autres
  for(let j=i;j<i+3;j++){
   const v=a.index[j];dest.push(v)
   if(!terrain)continue;voie[2*v]=-1
   const x=xyz[v*3],z=xyz[v*3+2]
   
   const [s,d]=a.points[j],r=Math.abs(d)
   const mouvement=Math.sin(.117*x+.04*z)+.57*Math.cos(.21*z-.07*x)+.38*Math.sin(.63*x+.52*z)
   const bord=Math.exp(-((r-5.8)**2)/7)
   let ombre=0
   for(const [X,Y,Z,k,id,plan] of a.sylve){
    const R=(x-X-1.6)**2+(z-Z+.65)**2
    if(R<58)ombre=Math.max(ombre,Math.exp(-R/(k*k*14))*Math.min(1,(s-a.i*100)/4,(100+a.i*100-s)/4))
   }
   const f=Math.min(1,(r-3.47)/16)
   const ton=[152+11*mouvement+12*f-18*bord-56*ombre,175+9*mouvement+7*f-12*bord-38*ombre,82+4*mouvement+13*f-3*bord+2*ombre]
   for(let c=0;c<3;c++)couleurs[3*v+c]=clamp(Math.round(ton[c]+palette[(s-a.i*100)/4][c]-prairies[3][c]),0,255)
  }
 }
 a.index.set(ordre);a.index.set(autres,ordre.length)
 // 19S.10 · garder l’ordre du dessin et retirer les sommets sans triangle visible.
 a.index=a.index.slice(0,ordre.length+autres.length)
 const rang=new Uint32Array(xyz.length/3)
 let n=0
 for(const v of a.index)rang[v]=1
 for(let v=0;v<rang.length;v++)if(rang[v]){
  rang[v]=n
  for(let k=0;k<3;k++){
   xyz[3*n+k]=xyz[3*v+k]
   couleurs[3*n+k]=couleurs[3*v+k]
  }
  voie[2*n]=voie[2*v];voie[2*n+1]=voie[2*v+1]
  n++
 }
 for(let i=0;i<a.index.length;i++)a.index[i]=rang[a.index[i]]
 a.position=xyz.slice(0,3*n);a.color=couleurs.slice(0,3*n);a.voie=voie.slice(0,2*n)
 delete a.pres;delete a.points;delete a.tapis;delete a.bourg.plages;delete a.bourg.avant
}
