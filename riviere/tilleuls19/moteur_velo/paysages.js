const local = location.hostname === "127.0.0.1" || location.hostname === "localhost"
const simulation = local && new URLSearchParams(location.search).get("cable")==="0"
const actif = location.hash === "#huit-paysages"
let watts=150
let api=null
function niveau(col){
 return {...col,id:"velo-paysages",nom:"Les huit paysages",zone:null,plan:null,boucle:"droite",elan:40,peuple:[],surface:"goudron",
  pieces:noms.map(nom=>({nom,long:800,virage:45,large:6.12,g:"plan",d:"plan"}))}
}
function menu(el){ // l'essai sur PC, sans vélo (menu_bulle.js)
 if(!simulation)return
 el.querySelector(".m-menu-perso")?.remove()
 $("mRegl").style.display="none"
 for(const id of ["bSignal","bVideo"])if($(id))$(id).style.display="none"
 const effort=document.createElement("button")
 effort.className="mb-bt"
 const afficher=()=>effort.textContent="Effort simulé · "+watts+" W"
 effort.onclick=()=>{watts=watts===250?100:watts+50;afficher()}
 afficher()
 el.querySelector(".mb-haut").append(effort)
}
function axe(N,X,Z,Y0,H,K0){
if(N!==P.length)throw Error('Longueur de piste incohérente')
  for(let i=0;i<N;i++){
    const q=P[i], cap=Math.atan2(-q.dz,-q.dx)
    X[i]=q.x;Z[i]=q.z;Y0[i]=q.y
    H[i]=i?cap+Math.round((H[i-1]-cap)/(2*Math.PI))*2*Math.PI:cap
  }
  for(let i=0;i<N;i++){
    const dh=H[(i+1)%N]-H[i]
    K0[i]=Math.atan2(Math.sin(dh),Math.cos(dh))
  }

}
async function init(scene){
 const T=THREE,ancien={fog:scene.fog,far:camera.far,uF:POST.mat.uniforms.uF.value}
 let ferme=false,alarme
scene.fog=new T.Fog(0x899f9b,115,268)
const mat=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
const pre=(()=>{
 let seed=1253480341,r=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 // Garder exactement les fleurs après retrait de la toile de prairie 19S.3.

 const f=document.createElement('canvas');f.width=f.height=512
 const c=f.getContext('2d')
 function rond(x,y,a,b,col,t=0){c.fillStyle=col;c.beginPath();c.ellipse(x,y,a,b,t,0,Math.PI*2);c.fill()}
 for(let i=0;i<4;i++){
  c.save();c.translate(i%2*256,Math.floor(i/2)*256)
  for(let j=0;j<70;j++){
   const x=35+r()*186,y=255-r()*12,h=(69+r()*122)*Math.sin(x*.012),d=r()*60-30
   c.fillStyle=['#486439','#6e923a','#96b743','#c9ce57','#78983b'][j%5]
   c.beginPath();c.moveTo(x-6,y);c.quadraticCurveTo(x-10,y-h*.51,x+d,y-h);c.quadraticCurveTo(x+4,y-h*.46,x+7,y);c.fill()
  }
  if(i)for(let j=0;j<14;j++){
   const x=30+r()*196,y=134-r()*108*Math.sin(x*.012),k=5+r()*7
   c.strokeStyle='#547132';c.lineWidth=3;c.beginPath();c.moveTo(x,y);c.lineTo(x+6,200);c.stroke()
   rond(x-4,y+29,6,16,'#a4bf49',-.8)
   const col=['','#e84522','#fff9da','#9675cc'][i]
   rond(x,y+4,k*1.33,k,['','#ad3022','#deb264','#584b96'][i])
   for(let b=0;b<5;b++){const a=b*1.257;rond(x+k*.73*Math.cos(a),y+k*.68*Math.sin(a),k*.86,k*.56,col,a)}
   rond(x,y,k*.46,k*.4,i===1?'#432936':'#f7b52d')
  }
  c.restore()
 }
 const fleurs=new T.MeshBasicMaterial({map:new T.CanvasTexture(f),side:T.DoubleSide,alphaTest:.44})
 function installer(m,a){
  const p=[],uv=[],ix=[]
  for(const [x,y,z,X,Y,Z,h,id] of a.fleurs){
   const b=p.length/3,u=id%2*.5,v=.5-Math.floor(id/2)*.5
   p.push(x,y,z,X,Y,Z,X,Y+h,Z,x,y+h,z);uv.push(u,v,u+.5,v,u+.5,v+.5,u,v+.5);ix.push(b,b+1,b+2,b,b+2,b+3)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(ix)
  const o=new T.Mesh(geo,fleurs);m.add(o)
  m.userData.octets+=p.length*4+uv.length*4+ix.length*2

  terrain(m,a,o,geo)
 }
const toile=document.createElement('canvas');toile.width=toile.height=512
const brosse=toile.getContext('2d')
function peindre(){
 let n=9304
 const rnd=()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)
 brosse.fillStyle='#b9b9b9';brosse.fillRect(0,0,512,512)
 function touche(x,y,w,h,t,col){
  const k=w+h
  brosse.fillStyle=col
  for(let u=x-k<0?1:0;u>=(x+k>512?-1:0);u--)for(let v=y-k<0?1:0;v>=(y+k>512?-1:0);v--){
   brosse.save();brosse.translate(x+512*u,y+512*v);brosse.rotate(t)
   brosse.beginPath();brosse.moveTo(-w,0);brosse.quadraticCurveTo(-w*.27,-h*1.6,w,-.22*h)
   brosse.lineTo(w*.44,h*.29);brosse.lineTo(w*.66,h*.34)
   brosse.quadraticCurveTo(-w*.25,h,-w,0);brosse.fill();brosse.restore()
  }
 }
 for(let j=0;j<175;j++){
  const x=rnd()*512,y=rnd()*512,t=rnd()*3,w=14+rnd()*46
  const sombre=rnd()<.48
  touche(x,y,w,w*.69,t,sombre?'#627b8530':'#f1eecc30')
  for(let k=0;k<11;k++)touche(x+(rnd()-.5)*w*1.4,y+(rnd()-.5)*w,3+rnd()*17,2+rnd()*5,t+rnd()*.6,sombre?'#6998873b':'#ede6ba35')
 }
 for(let j=0;j<770;j++){
  const x=rnd()*512,y=rnd()*512,t=rnd()*6
  for(let k=0;k<4;k++)touche(x+rnd()*13,y+rnd()*9,1+rnd()*3,1,t+k*.28,k%2?'#f8ecaeb0':'#66847683')
 }
}
peindre()
const nuancier=new T.CanvasTexture(toile);nuancier.wrapS=nuancier.wrapT=T.RepeatWrapping
function planBourg(){
 const t=document.createElement('canvas');t.width=t.height=512
 const g=t.getContext('2d')
 let seed=771
 const r=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 function rect(x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h)}
 function ligne(x,y,X,Y,e,c){g.strokeStyle=c;g.lineWidth=e;g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.stroke()}
 function rond(x,y,a,b,c){g.fillStyle=c;g.beginPath();g.ellipse(x,y,a,b,0,0,7);g.fill()}
 function grain(n,w,h){
  for(let i=0;i<n;i++)rect(128*r(),128*r(),1+w*r(),.5+h*r(),r()<.55?'#ffe9b222':'#5a384324')
 }
 const blanc='#ffe5ad',ombre='#553e43'
 function bois(x,y,w,h,c){
  rect(x,y,w,h,c)
  for(let j=1;j<w;j+=4)rect(x+j,y,1,h,'#33263768')
  for(const a of [.18,.8])rect(x,y+a*h,w,1.3,ombre)
 }
 function vitre(x,y,w,h,v,fleur){
  rect(x-w*.5-2,y-2,w+6,h+7,'#54383e78')
  rect(x-w*.5-2,y-2,w+4,h+4,blanc)
  rect(x-w*.5,y,w,h,'#233342');rect(x-w*.5+1,y+2,w-2,h*.46,'#7197a0')
  rect(x-w*.5+1,y+h*.63,w-2,h*.28,'#465f64')
  rect(x-.65,y,1.3,h,blanc);rect(x-w*.5,y+h*.5,w,1.2,blanc)
  for(const a of [-1,1])bois(x+(a<0?-w-2:w*.5+2),y,w*.5,h,v)
  rect(x-w*.5-3,y+h+1,w+6,2.4,'#fff0c8')
  if(fleur){
   rect(x-w*.54,y+h+2,w*1.1,4,'#90422c')
   for(let j=0;j<20;j++)rond(x+(r()-.5)*w*1.34,y+h+r()*3,2,2,j<12?'#426344':j%2?'#f65739':'#fff1c1')
  }
 }
 function pierres(y,h,pas){
  rect(0,y,128,h,'#776656')
  for(let j=y;j<y+h;j+=pas){
   let x=-r()*18
   while(x<128){let w=9+r()*17;rect(x,j,w-.85,pas-.8,['#baa588','#958878','#d0b694','#b29d80'][Math.floor(r()*4)]);rect(x,j,w-1,.9,'#f1dab566');x+=w}
  }
 }
 for(let i=0;i<16;i++){
  g.save();g.translate(i%4*128,Math.floor(i/4)*128);g.beginPath();g.rect(0,0,128,128);g.clip()
  const type=i%3,volet=['#3c8279','#6d8392','#8e5133'][type]
  if(i<6){
   rect(0,0,128,128,['#edbc87','#e9d8b8','#e4bc83'][type])
   grain(300,10,3)
   const haut=i<3?0:41
   for(let k=0;k<32;k++){
    const x=r()*128,y=haut+r()*(110-haut)
    if(x>15&&x<109&&y<87)continue
    rect(x,y,4+r()*8,2+r()*2,'#ac654351')
   }
   pierres(110,19,6)
   for(let j=haut;j<112;j+=7)for(const x of [1,116])rect(x+(j%2?2:0),j,10-(j%2?3:0),6.4,type===1?'#8f8276':'#ffdfaa')
   if(i<3){rect(0,0,128,13,'#6c434163');rect(0,0,128,6,'#553b38')}
   else{
    for(const a of [-1,1])ligne(64,1,64+a*64,46,9,'#583b3e79')
    rond(64,23,7,6,blanc);rond(64,23,4.7,4.3,'#334452')
    ligne(64,18,64,28,1,blanc);ligne(59,23,69,23,1,blanc)
   }
   if(type===2){
    for(const x of [6,34,94,122])rect(x-2,haut,4,112-haut,'#694137')
    for(const a of [-1,1])ligne(64+a*29,haut+2,64+a*56,108,4,'#694137')
    rect(0,haut+2,128,5,'#694137')
    if(i===5){
     rect(33,91,62,4,'#674338')
     for(const a of [-1,1])ligne(64,93,64+a*24,109,3,'#76503d')
     bois(48,57,32,28,'#774335')
     rect(46,83,36,3,'#553b32')
     for(let k=0;k<75;k++){let x=r()*45; rond(x,117-r()*(1-x/45)*31,3,2,['#576332','#808636','#adb24e'][k%3])}
    }else{
    bois(38,haut+16,52,109-haut,'#925835')
    rect(62,haut+16,3,111-haut,ombre)
    for(const a of [-1,1])ligne(64+a*24,haut+23,64+a*2,113,3,'#633c31')
    rect(34,haut+12,60,6,'#543a32')
    }
   }else if(i<3){
    for(const x of [26,64,101])vitre(x,24,14,24,volet,x!==64)
    for(const x of [26,101])vitre(x,77,14,24,volet,true)
    rect(50,72,28,54,blanc);bois(53,76,22,50,volet)
    rect(55,78,18,10,'#293c47');rond(70,99,1.6,1.6,'#fbd575')
    rect(47,68,34,5,'#79523e')
   }else{
    for(const x of [34,94])vitre(x,55,15,16,volet,false)
    vitre(64,86,17,19,volet,true)
    for(let k=0;k<64;k++){
     const y=118-r()*70,x=9+r()*14*(y-45)/65
     rond(x,y,2+r()*3,2+r()*2,['#547139','#82913d','#a0aa4b'][k%3])
    }
   }
  }else if(i<=7){
   rect(0,0,128,128,i===6?'#944b39':'#354554')
   for(let j=0;j<16;j++)for(let k=-1;k<16;k++){
    const x=k*9+j%2*4,y=j*8
    rect(x,y,8.5,7.2,(i===6?['#c66340','#d47a4f','#b55739']:['#546479','#5b6c81','#435668'])[Math.floor(r()*3)])
    rect(x+1,y,1.6,7,'#fff0c33d');rect(x,y+6,9,1.5,'#30223352')
   }
  }else if(i===10||i===12){if(i===10){
   rect(0,0,128,128,'#766253')
   for(let j=0;j<4;j++)for(let x=-r()*5;x<128;){
    const l=4+6*r(),y=j*32
    rect(x,y,l-.5,29,['#b1a08a','#96836c','#d0b592','#a2937f'][Math.floor(r()*4)])
    rect(x,y,l-.5,4,'#ffecbe77');x+=l
   }
   grain(320,2,7)
  }else{pierres(0,128,19);grain(250,6,2)}}
  else{
   rect(0,0,128,128,i===13?'#734936':i===15?'#e4be87':'#be8751')
   for(let j=0;j<100;j++){
    const x=r()*128,y=r()*128
    ligne(x,y,x+8+r()*55,y+3*r()-1.5,.4+r()*2,r()>.45?'#643a2d57':'#ffdda249')
   }
   for(let j=0;j<5;j++){const x=r()*128,y=r()*128;rond(x,y,7,3,'#60351d68');rond(x,y,4,1.5,'#e1ac75')}
   rect(0,0,128,10,'#ffe7b150');rect(0,108,128,20,'#542c2957')
   if(i===8||i===9){
    for(let k=0;k<12;k++){const x=128*r(),y=128*r();ligne(x,y,x+12+r()*30,y+r()*10-5,3,'#69392570')}
    for(let x of [4,124])rond(x,58,1.35,11,'#483530')
   }
   if(i===11){for(let j=0;j<30;j++){const x=r()*128;ligne(x,r()*128,x+r()*6,128,2,'#5938285e')}}
  }
  g.restore()
 }
 return new T.CanvasTexture(t)
}
const patine=new T.MeshBasicMaterial({map:planBourg(),side:T.DoubleSide,vertexColors:true})

function fenaison(){
 const t=document.createElement('canvas');t.width=t.height=512
 const c=t.getContext('2d');c.drawImage(patine.map.image,0,0)
 let seed=279;const r=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 for(const id of [9,14]){
  c.save();c.translate((id%4)*128,Math.floor(id/4)*128);c.beginPath();c.rect(0,0,128,128);c.clip()
  c.fillStyle='#c1893c';c.fillRect(0,0,128,128)
  for(let i=0;i<1450;i++){
   const x=128*r(),y=128*r(),a=id===9?1.57+r()*.42-.21:Math.atan2(y-64,x-64)+1.55+(r()-.5)*.8
   const l=2+16*r();c.lineWidth=.6+1.6*r();c.strokeStyle=['#7b472775','#ffe18e99','#faaf487d','#a9622a80'][i%4]
   c.beginPath();c.moveTo(x,y);c.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l);c.stroke()
  }
  if(id===14){
   for(let j=0;j<3;j++){
    c.strokeStyle=['#744221b3','#ffe592ae','#9a5d2d88'][j];c.lineWidth=j?1.9:3;c.beginPath()
    for(let n=0;n<550;n++){
     const a=n*.081,d=1.33*a+Math.sin(a*3)*.65+j*2
     c.lineTo(64+d*Math.cos(a),64+d*Math.sin(a))
    }
    c.stroke()
   }
  }else for(let u of [26,101]){
   c.fillStyle='#724525';c.fillRect(u,0,3.8,128);c.fillStyle='#ffe2a0';c.fillRect(u,0,1.6,128)
  }
  c.restore()
 }
 return new T.CanvasTexture(t)
}
const paille=fenaison()
patine.map.dispose();patine.map=paille

function construireBourg(m,lot,neuf){
 let couleur=[1,1,1]
 const pos=[],uv=[],col=[],idx=[]
 let monde=p=>p
 function face(A,B,C,D,id,k=1,haut=0,bas=1){
  const n=pos.length/3,tri=!D
  const u=(id%4*128+2)/512,v=1-((id>>2)*128+2)/512,w=124/512
  for(const p of tri?[A,B,C]:[A,B,C,D]){
   pos.push(...monde(p));if(neuf&&id<=5)col.push(...couleur.map(x=>k*x));else col.push(k,k,k)
  }
  uv.push(u,v-bas*w,u+w,v-bas*w,u+(tri?.5:1)*w,v-haut*w)
  idx.push(n,n+1,n+2)
  if(D){uv.push(u,v-haut*w);idx.push(n,n+2,n+3)}
 }
 function boite(x,y,z,l,h,p,id,k=1){
  const a=x-l/2,b=x+l/2,c=z-p/2,d=z+p/2,Y=y+h
  const A=[a,y,d],B=[b,y,d],C=[b,y,c],D=[a,y,c],E=[a,Y,d],F=[b,Y,d],G=[b,Y,c],H=[a,Y,c]
  face(A,B,F,E,id,k);face(B,C,G,F,id,k*.77);face(C,D,H,G,id,k*.86);face(D,A,E,H,id,k*.95);face(E,F,G,H,id,k*1.12)
 }
 function maison([X,Y,Z,angle,t],j){
  const rang=({0:0,1:3,30:1,48:4,49:2}[lot.i]+[0,4,2,1,5,3][j])%6
  couleur=[[1,1,1],[.84,.93,.95],[1,.83,.76],[.91,1,.91],[1,.93,.78],[.85,.89,1]][rang]
  const c=Math.cos(angle),s=Math.sin(angle)
  monde=([x,y,z])=>[X+c*x+s*z,Y+y,Z+c*z-s*x]
  const L=[3.7,3.8,4.5][t],D=t===2?3.6:3.2,H=[6,6.2,3.6][t]*(neuf?[.96,.89,1.07,1,.92,1.03][rang]:1),h=[2.95,3.2,2.1][t]*(neuf?[.87,1.12,.73,1.01,.92,.78][rang]:1),toit=neuf?(rang===1||rang===3||rang===5?7:6):t===1?7:6
  for(const a of [-1,1]){
   const x=L*a,z=D*a,teinte=a>0?.94:1
   face([-x,-.17,z],[x,-.17,z],[x,H,z],[-x,H,z],t,teinte)
   face([x,-.17,z],[x,-.17,-z],[x,H,-z],[x,H,z],t+3,a>0?.8:.93,41/128,1)
   face([x,H,z],[x,H,-z],[x,H+h,0],null,t+3,a>0?.8:.93,0,41/128)
   const W=L+.36,R=(D+.45)*a,V=H-.45*h/D
   face([-W,V,R],[W,V,R],[W,H+h,0],[-W,H+h,0],toit,a>0?.92:1.04)
   boite(0,V-.16,R,2*W,.18,.13,13,.83)
   for(const b of [-1,1]){
    const q=b*W
    face([q,V-.18,R],[q,H+h-.18,0],[q,H+h,0],[q,V,R],13,.9)
   }
   if(neuf&&a===1&&t!==2){
    if(rang===2||rang===4){
     const y=H*.49
     boite(0,y,D+.42,5.92,.17,.89,13)
     boite(0,y+.72,D+.84,5.95,.095,.105,15)
     for(let j=-5;j<=5;j++)boite(j*.56,y+.15,D+.84,.085,.58,.085,13)
    }
    if(rang===1||rang===5){
     const y=H*.48
     face([-1.52,y-.35,D+1],[1.52,y-.35,D+1],[1.52,y,D],[ -1.52,y,D],toit,.94)
     boite(0,y-.44,D+1,3.08,.12,.1,13)
     for(const sx of [-1,1])boite(sx*1.35,-.1,D+.84,.14,y-.26,.14,11)
    }
   }
   if(t!==2&&a===1){
    const u=q=>L*(q-64)/62,v=q=>H-(H+.17)*(q-2)/124
    for(const [cx,y] of [[26,24],[64,24],[101,24],[26,77],[101,77]])for(const sens of [-1,1]){
     const l=cx+(sens<0?-16:9),r=l+7
     const A=[u(l),v(y+24),D+(sens<0?.155:.04)],B=[u(r),v(y+24),D+(sens<0?.04:.155)]
     face(A,B,[B[0],v(y),B[2]],[A[0],v(y),A[2]],t,sens<0?.87:1.04)
     const off=uv.length-8,x0=(t*128+l)/512,x1=x0+7/512,v0=1-(y+24)/512,v1=1-y/512
     uv.splice(off,8,x0,v0,x1,v0,x1,v1,x0,v1)
    }
   }
   if(t!==2){
    boite(0,H*.39,z+.14*a,2.03,.15,.46,13)
    for(const q of [-1,1]){
     boite(q*L*.59,H*.161,z+.08*a,1.3,.12,.31,15)
     boite(q*L*.59,H*.575,z+.08*a,1.28,.115,.31,15)
    }
    boite(x+.095*a,H*.13,0,.32,.13,1.34,15)
   }else boite(0,H*.86,z+.17*a,4.9,.18,.54,13)
  }
  boite(0,H+h-.08,0,L*2+.84,.18,.22,toit,.87)
  if(t!==2){
   const x=L*(neuf&&rang%2?-.51:.61),b=H+h-.96
   boite(x,b,-.76,.72,1.84,.7,12)
   boite(x,b+1.79,-.76,.88,.17,.88,13)
   boite(x,b+1.96,-.76,.68,.12,.68,15)
  }
 }
 function limite([a,b,mur,dernier]){
  const [x,y,z]=a,[X,Y,Z]=b,L=Math.hypot(X-x,Z-z),dx=(X-x)/L,dz=(Z-z)/L
  monde=([u,h,v])=>[x+dx*u-dz*v,y+h+(Y-y)*u/L,z+dz*u+dx*v]
  for(const p of dernier?[0,L]:[0]){
   if(mur){
    boite(p,-.21,0,.61,1.15,.61,12);boite(p,.94,0,.73,.11,.73,15)
   }else{
    boite(p,-.13,0,.205,1.24,.205,11,.69)
    boite(p,1.11,0,.23,.065,.23,15,.92)
   }
  }
  if(mur){
   boite(L/2,-.22,0,L-.54,.81,.41,10,.95)
   boite(L/2,.59,0,L-.54,.125,.51,15,.94)
  }else for(const h of [.43,.85])for(const a of [-1,1]){
   const z=a*.116,d=L-.04
   face([.04,h,z],[d,h+.02,z],[d,h+.176,z],[.04,h+.16,z],neuf?8:h<.6?8:9,a>0?.86:1)
   if(a>0)face([.04,h+.16,z],[d,h+.176,z],[d,h+.176,-z],[.04,h+.16,-z],15,1.04)
  }
 }
  function meule([X,Y,Z,angle,pente,cote],j){
  const c=Math.cos(angle),s=Math.sin(angle),R=.77+.10*Math.sin(5*j+lot.i),D=.705+.11*Math.cos(8*j)
  monde=([x,y,z])=>[X+c*x+s*z,Y+y+z*pente,Z+c*z-s*x]
  const p=(a,z)=>[R*Math.cos(a),R*.89+R*Math.sin(a),z]
  const ombre=(x,z)=>[x,.036+x*cote,z]
  const debut=col.length
  face(ombre(-.52,-D*.94),ombre(.47,-D*1.07),ombre(.66,D*.84),ombre(-.44,D*1.06),15)
  for(let i=debut;i<col.length;i+=3){col[i]=.46;col[i+1]=.59;col[i+2]=.44}
  for(let i=0;i<12;i++){
   const a=i*Math.PI/6,b=a+Math.PI/6
   face(p(a,-D),p(a,D),p(b,D),p(b,-D),9,.92+.38*Math.sin(a+.1)+.09*Math.cos(a),i/12,(i+1)/12)
   for(const z of [-D,D]){
    face([0,R*.89,z],p(a,z),p(b,z),null,14,z>0?1.06:.84)
    const U=(x,y)=>[(320+58*x)/512,1-(448-58*y)/512]
    uv.splice(uv.length-6,6,...U(0,0),...U(Math.cos(a),Math.sin(a)),...U(Math.cos(b),Math.sin(b)))
   }
  }
 }
 if(neuf)lot.foin.forEach(meule)

 lot.maisons.forEach(maison)
 for(const v of lot.barres)limite(v)
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setAttribute('color',new T.Float32BufferAttribute(col,3));geo.setIndex(idx)
 const o=new T.Mesh(geo,patine);m.add(o)
 m.userData.octets+=(pos.length+uv.length+col.length)*4+idx.length*2
 return o
}


function peindreChemin(){
 const t=document.createElement('canvas');t.width=t.height=512
 const c=t.getContext('2d')
 let z=71263
 const r=()=>((z=Math.imul(z,1664525)+1013904223>>>0)/4294967296)
 function trait(x,y,w,h,ang,col){
  c.fillStyle=col
  for(let dy=y-h-w<0?512:0;dy>=(y+h+w>512?-512:0);dy-=512){
   c.save();c.translate(x,y+dy);c.rotate(ang);c.beginPath()
   c.moveTo(-w,-.46*h);c.lineTo(.18*w,-h);c.lineTo(w,-.2*h)
   c.lineTo(.67*w,.53*h);c.lineTo(-.31*w,h);c.lineTo(-w,.18*h);c.fill();c.restore()
  }
 }
 c.fillStyle='#bd9c6e';c.fillRect(0,0,512,512)
 for(let i=0;i<3200;i++){
  const x=r()*512,y=r()*512
  if(x>151&&x<361)continue
  const k=i<400?8:1.75
  trait(x,y,k*(.5+r()*1.5),k*(.4+r()*.9),r()*.57-.28,r()<.5?'#90684828':'#f3d9a12a')
 }
 for(const sign of [-1,1]){
  const X=d=>256+sign*d
  for(let j=-3;j<=3;j++){
   const Y=256+j*102.4
   for(const w of [-30,30])trait(X(193),Y+w,52,8,0,'#8c644525')
  }
  for(let i=0;i<450;i++){
   const x=X(123+r()*30),y=r()*512,k=.72+r()**3*2.8
   trait(x,y+1,k,k*1.14,0,'#71492c39');trait(x,y,k,k*1.07,0,r()<.4?'#d3b480':'#b18a62')
  }
  for(let i=0;i<270;i++)trait(X(139+r()*7),r()*512,1+r()*4,1+r()*2,r()-.5,r()<.45?'#86934c60':'#b8ae6460')
 }
 c.save();c.beginPath();c.rect(134,0,244,512);c.clip()
 c.fillStyle='#565869';c.fillRect(134,0,244,512)
 for(let i=0;i<700;i++){
  const x=134+r()*244,y=r()*512
  trait(x,y,2+r()*13,5+r()*29,r()*.12-.06,r()<.5?'#b8b2a60a':'#2f34410c')
 }
 for(let i=0;i<7500;i++){
  const x=134+r()*244,y=r()*512
  trait(x,y,.4+r()*1.2,.36+r(),r(),r()<.5?'#c5bfaa18':'#24253624')
 }
 for(const sign of [-1,1]){
  for(let i=0;i<180;i++){
   const x=256+sign*(r()<.5?25:86)+r()*14-7
   trait(x,r()*512,1+r()*5,3+r()*24,.04*r(),'#b5b4ab0b')
  }
  for(let i=0;i<300;i++)trait(256+sign*(119+r()*5),r()*512,1+r()*3,1+r()*4,r()*.6,r()<.4?'#b1967526':'#4c454142')
 }
 c.restore()
 // Patine dans le sens de roulement et teinte ocre au contact de l'herbe.
 for(const signe of [-1,1]){
  for(let i=0;i<32;i++)trait(256+signe*(129+r()*7),r()*512,2+r()*4,8+r()*27,.015,i%2?'#8f694111':'#ffe6af17')
 }

 // Filtre uniquement la texture à sa création, dans l’axe du déplacement.
 const im=c.getImageData(0,0,512,512),p=im.data,orig=p.slice()
 for(let x=0;x<512;x++){
  const d=Math.abs(x-255.5)
  if(d<115)continue
  for(let y=0;y<512;y++)for(let canal=0;canal<3;canal++){
   const k=4*(512*y+x)+canal
   const moyenne=(orig[(k-4096)&1048575]+orig[(k+4096)&1048575]+2*orig[(k-2048)&1048575]+2*orig[(k+2048)&1048575])/6
   p[k]=orig[k]*.52+moyenne*.48
  }
 }
 c.putImageData(im,0,0)
 const tex=new T.CanvasTexture(t);tex.wrapT=T.RepeatWrapping
 return tex
}

const chemin=peindreChemin(),choixRoute={value:chemin}
const rive=mat.clone()
rive.customProgramCacheKey=()=>'bulle-rive-19S5'
rive.onBeforeCompile=s=>{
 s.uniforms.champ19={value:nuancier};s.uniforms.route19=choixRoute
 s.vertexShader='attribute vec2 voie; varying vec4 chemin;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n chemin=vec4(voie,position.xz/18.);')
 s.fragmentShader='uniform sampler2D champ19,route19; varying vec4 chemin;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 if(chemin.x>0.){
   vec3 goudron=texture2D(route19,vec2(chemin.x/8192.,chemin.y/320.)).rgb;
   diffuseColor.rgb=goudron;
 }else if(chemin.x> -1.5){
   vec3 pre19=texture2D(champ19,chemin.zw).rgb;
   diffuseColor.rgb*=mix(vec3(.987,.99,1.02),pre19*vec3(1.29,1.31,1.54),.65);
 }`)
}
function planche(){
 const data=c.getImageData(0,0,512,512).data
 const rects=[]
 for(let id=0;id<4;id++){
  const X=id%2*256,Y=(id>>1)*256
  let l=255,u=255,d=0,b=0
  for(let y=0;y<256;y++)for(let x=0;x<256;x++){
   if(!data[4*((Y+y)*512+X+x)+3])continue
   l=Math.min(l,x);u=Math.min(u,y);d=Math.max(d,x);b=Math.max(b,y)
  }
  rects.push([Math.max(0,l-2)/256,Math.max(0,255-b-2)/256,Math.min(256,d+3)/256,Math.min(256,258-u)/256])
 }
 for(let i=0;i<data.length;i+=4)if(!data[i+3]){data[i]=119;data[i+1]=146;data[i+2]=58}
 const tex=new T.DataTexture(new Uint8Array(data.buffer),512,512)
 tex.flipY=true;tex.generateMipmaps=true;tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter;tex.needsUpdate=true
 const matF=fleurs.clone();matF.map=tex
 return {matF,rects}
}
const {matF,rects}=planche()
function tailler(geo,liste){
 const g=geo,p=g.attributes.position,uv=g.attributes.uv
 liste.forEach(([x,y,z,X,Y,Z,h,id],i)=>{
  const [l,b,d,t]=rects[id],u=id%2*.5,v=.5-(id>>1)*.5
  ;[[l,b],[d,b],[d,t],[l,t]].forEach(([a,q],j)=>{
   p.setXYZ(i*4+j,x+(X-x)*a,y+(Y-y)*a+q*h,z+(Z-z)*a)
   uv.setXY(i*4+j,u+a*.5,v+q*.5)
  })
 })
 return g
}
function chauffer(){
 const cible=new T.WebGLRenderTarget(4,4),avant=renderer.getRenderTarget()
 const sc=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,.1,3)
 sc.fog=scene.fog
 const g=new T.PlaneGeometry(1,1)
 g.setAttribute('color',new T.BufferAttribute(new Uint8Array(12).fill(255),3,true))
 g.setAttribute('voie',new T.BufferAttribute(new Int16Array(8).fill(1),2))
 try{
  renderer.setRenderTarget(cible)
  for(const a of [rive,patine,matF]){
   if(PARAMS.get('etal_px')!=='0')etalGAMateriau(a)
   const o=new T.Mesh(g,a);o.position.z=-1;sc.add(o);renderer.render(sc,cam);sc.remove(o)
  }
 }finally{renderer.setRenderTarget(avant);g.dispose();cible.dispose()}
}
chauffer()



function terrain(m,a,o,geo){
 const coupe=tailler(geo,a.fleurs)
 m.geometry.setAttribute('voie',new T.BufferAttribute(a.voie,2));m.userData.octets+=a.voie.byteLength
 o.geometry=coupe;o.material=matF
 const lot=a.bourg,bati=lot.maisons.length||lot.barres.length
 if(bati||lot.foin.length)construireBourg(m,lot,true)
 m.material=rive
 o.geometry.computeBoundingSphere()
 const sphere=o.geometry.boundingSphere
 m.userData.floraison=cam=>{o.visible=cam.distanceToSquared(sphere.center)<(sphere.radius+125)**2}
 m.userData.floraison(camera.position)
}
 return {installer,liberer(){for(const q of [rive,matF,fleurs,patine,nuancier]){q.map?.dispose();q.dispose()}chemin.dispose()}}
})()
// Atelier B inchangé dans le premier plan. Matrices des sujets préparées une seule fois.
const vegetation=await (async()=>{
 const mat=o=>new T.MeshBasicMaterial({side:T.DoubleSide,...o})
 const hex=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)/255)
 const tau=2*Math.PI,cos=Math.cos,sin=Math.sin
function hasard(n){return ()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)}
const essences=['Chêne','Tilleul','Bouleau','Peuplier','Sapin','Pin sylvestre']
const ports=['Branches étalées','Couronne ronde','Ramure légère','Port élancé','Flèche dense','Cime en parasol']
const dimensions=[[8.3,4.35,.43],[8.8,3.55,.34],[9.2,2.7,.215],[11,1.96,.29],[10.7,2.82,.31],[9.2,3.65,.36]]
const V=(...a)=>new T.Vector3(...a)
function construireBois(F,e,seed,version){
 const r=hasard(9287+seed*479+e*13),j=n=>(r()-.5)*n
 const [h,w,rac]=dimensions[e],H=h*(1+j(.12)),W=w*(1+j(.16)),pin=e===4,large=e===0||e===5,fin=e===2||e===3
 const tons=(e===2?['#6f6260','#a29785','#e1d9be','#fff0ce']:e===5?['#412e37','#744033','#aa5e39','#da9451']:['#382e38','#593c39','#85543c','#c68b53']).map(hex)
 F.uv=[];F.cartes=[]
 // Une section commune aux deux segments du coude. Repère transporté le long de la branche.
 function bois(points,n,ecorce=1){
  const axes=points.map(a=>V(...a)),anneaux=[]
  let u=null,long=0
  for(let k=0;k<points.length;k++){
   const dir=axes[Math.min(k+1,axes.length-1)].clone().sub(axes[Math.max(0,k-1)]).normalize()
   if(!u)u=Math.abs(dir.y)>.9?V(1,0,0):V(0,1,0)
   u.addScaledVector(dir,-u.dot(dir)).normalize()
   const v=dir.clone().cross(u),R=points[k][3],a=[]
   if(k)long+=axes[k].distanceTo(axes[k-1])
   for(let i=0;i<=n;i++){
    const t=i*tau/n,normal=u.clone().multiplyScalar(cos(t)).addScaledVector(v,sin(t))
    const pt=axes[k].clone().addScaledVector(normal,R*(1+.085*sin(3*t+k*.47+seed)))
    a.push({p:pt.toArray(),normal,uv:[i/n,long/(ecorce?2.45:4)]})
   }
   anneaux.push(a)
  }
  for(let k=1;k<anneaux.length;k++)for(let i=0;i<n;i++){
   const a=anneaux[k-1],b=anneaux[k],N=a[i].normal.clone().add(a[i+1].normal).normalize()
   const l=-N.x*.72+N.y*.52+N.z*.45
   const c=tons[l<-.33?0:l<.14?1:l<.76?2:3]
   for(const q of [a[i],a[i+1],b[i],b[i],a[i+1],b[i+1]]){
    F.l(q.p,[0,1,0],c,2);F.uv.push(...q.uv)
   }
  }
 }
 const lean=(e===5?.96:pin?.14:fin?.43:.61)*(seed%2?1:-1)
 const axis=y=>[lean*(.75*y/H+.31*sin(y*.94)),y,.19*sin(y*.99)*Math.min(1,y)]
 const Y=pin?.93:e===5?.74:e===0?.63:.79
 const base=[0,-.17,0,rac*1.52],liste=[base,[0,.24,0,rac*1.13]]
 for(const f of [.12,.24,.39,.53,.69,.8,.93])if(f<Y)liste.push([...axis(f*H),rac*(1.07-f/Y*.91)])
 liste.push([...axis(Y*H),.035])
 bois(liste,version===2?9:7)
 function ancrage(y){
  const k=liste.findIndex(a=>a[1]>=y)
  if(k<1)return axis(y)
  const a=liste[k-1],b=liste[k],f=(y-a[1])/(b[1]-a[1])
  return [a[0]+(b[0]-a[0])*f,y,a[2]+(b[2]-a[2])*f]
 }
 for(let i=0;i<(fin?4:6);i++){
  const t=tau*i/(fin?4:6)+j(.48),L=rac*(2.5+r()*1.7)
  const pt=(d,y,R)=>[cos(t)*d,y,sin(t)*d,R]
  bois([pt(.09,.55,rac*.63),pt(.43*L,.1,rac*.4),pt(L,-.067,.025)],4)
 }
 function feuillage(pt,L,D,slot){
  F.cartes.push([pt[0],pt[1]-D*.48,pt[2],L,D,e*6+slot])
 }
 if(pin){
  for(let i=0;i<11;i++){
   const f=i/11,t=i*2.39+seed,y=H*(.225+f*.68+j(.039)),L=W*(1-.79*f)*(.9+j(.28))
   const a=ancrage(y),b=[a[0]+cos(t)*L*.59,y-L*.18,a[2]+sin(t)*L*.59],c=[a[0]+cos(t)*L*.91,y-L*.09,a[2]+sin(t)*L*.91]
   bois([[...a,.091*(1-.54*f)],[...b,.042],[...c,.009]],4,0)
   feuillage([b[0]*.78,y+.17,b[2]*.78],L*1.73,L*1.06+.42,i%5)
   if(version===2&&i%2===0)feuillage([a[0]-cos(t)*L*.24,y+.28,a[2]-sin(t)*L*.24],L*1.66,L*1.16+.42,(i+2)%5)
  }
  feuillage(axis(.876*H),W*.72,H*.29,5)
  return
 }
 const n=[7,7,7,8,0,6][e],depart=[.245,.24,.289,.218,0,.49][e]
 for(let i=0;i<n;i++){
  const k=i/(n-1),t=seed*1.68+2.4*i,f=depart+k*(Y-depart)*.76
  const y=H*f,a=ancrage(y),l=W*(.63+j(.23))*(1-(fin?.48:.24)*k)
  const cy=H*([.48,.46,.44,.36,0,.695][e]+k*[.32,.36,.41,.5,0,.173][e]+j(.088))
  const point=(d,m,q=0)=>[a[0]+cos(t+q)*l*d,y+(cy-y)*m,a[2]+sin(t+q)*l*d]
  const b=point(.36,.29,j(.55)),c=point(.78,.62,j(.39)),finB=point(1,1)
  const R=rac*(.44-.23*k)
  bois([[...a,R],[...b,R*.8],[...c,R*.49],[...finB,.018]],5,0)
  const U=W*(.81+r()*.29),D=U*(e===5?.59:large?.79:1.02)
  feuillage(finB,U,D,i%5)
  if(version===2||i%3===0){
   const q=i%4?-1:1,bb=point(.87,.86,.54*q),cc=point(1.09,1.08,.74*q)
   bois([[...b,R*.56],[...bb,R*.34],[...cc,.011]],4,0)
   if(version===2)feuillage(cc,U*.65,D*.65,(i+2)%5)
  }
 }
 const U=W*(fin?1.06:1.22)
 feuillage(axis(H*(e===5?.88:.81)),U,U*(e===5?.61:e===0?.75:1),5)
}

function texture(n,m,paint){
 const ca=document.createElement('canvas');ca.width=n;ca.height=m;paint(ca.getContext('2d'),n,m)
 return new T.CanvasTexture(ca)
}
function ecorce(clair){
 const map=texture(256,512,(g,w,h)=>{
  const r=hasard(751)
  g.fillStyle='#fff9eb';g.fillRect(0,0,w,h)
  for(let i=0;i<230;i++){
   const x=r()*w,y=r()*h,L=clair?2+r()*9:8+r()*127,b=clair?3+r()*39:.75+r()*10
   g.fillStyle=clair?(i%4?'#827975':'#45414a'):(i%4?'#dfd2c4':'#846c6e')
   g.beginPath();g.moveTo(x,y);g.lineTo(x+b,y+L*.27);g.lineTo(x+b*.56,y+L*.42);g.lineTo(x+b*.77,y+L*.82);g.lineTo(x,y+L);g.lineTo(x+b*.18,y+L*.51);g.fill()
  }
 })
 map.wrapS=map.wrapT=T.RepeatWrapping
 return mat({map,vertexColors:true})
}

 const longueurs=[10.35,10.4,10.85,10.5,9.7,10,10,10.35,9.6,9.7,10,10.55,11.05,11.55,11.9,11.25,11.45,11.7,12,12.25,10.1,10.15,10.45,10.55]
 const decoupe=[[[0.203125,0.78125,0.734375,0.984375],[0.078125,0.046875,0.9296875,0.78125]],[[0.015625,0.09375,0.9765625,0.921875]],[[0.0390625,0.0625,0.953125,0.9375]],[[0.03125,0.046875,0.984375,0.921875]],[[0.0859375,0.09375,0.9609375,0.953125]],[[0.1796875,0.671875,0.8359375,0.953125],[0.015625,0.171875,0.9609375,0.671875],[0.3046875,0.03125,0.78125,0.171875]],[[0.203125,0.8125,0.7421875,0.984375],[0.0390625,0.234375,0.96875,0.8125],[0.1875,0.046875,0.7734375,0.234375]],[[0.0546875,0.21875,0.9609375,0.921875],[0.2421875,0.015625,0.78125,0.21875]],[[0.046875,0.078125,0.96875,0.921875]],[[0.046875,0.15625,0.9609375,0.90625],[0.34375,0,0.7109375,0.15625]],[[0.2421875,0.796875,0.7109375,0.984375],[0.0546875,0.09375,0.953125,0.796875]],[[0.21875,0.734375,0.8046875,0.96875],[0.0703125,0.21875,0.96875,0.734375],[0.28125,0.046875,0.7578125,0.21875]],[[0.0390625,0.09375,0.9453125,0.890625]],[[0.109375,0.0625,0.9609375,0.890625]],[[0.1015625,0.109375,0.8828125,0.890625]],[[0.0703125,0.0625,0.90625,0.875]],[[0.0859375,0.09375,0.921875,0.875]],[[0.1015625,0.078125,0.921875,0.859375]],[[0.234375,0.8125,0.71875,1],[0.0390625,0.09375,0.984375,0.8125]],[[0.015625,0.0625,0.9296875,0.9375]],[[0.3359375,0.859375,0.65625,0.96875],[0.0234375,0.078125,0.984375,0.859375]],[[0.03125,0.171875,1,0.9375],[0.2578125,0.015625,0.65625,0.171875]],[[0.078125,0.078125,0.96875,0.953125]],[[0.1875,0.671875,0.84375,0.984375],[0.0703125,0.03125,0.9609375,0.671875]],[[0.2265625,0.53125,0.78125,0.765625],[0.078125,0.15625,0.953125,0.53125]],[[0.125,0.109375,0.8984375,0.765625]],[[0.109375,0.109375,0.8671875,0.765625]],[[0.15625,0.40625,0.8125,0.78125],[0.078125,0.140625,0.9453125,0.40625]],[[0.25,0.5625,0.7578125,0.765625],[0.0703125,0.15625,0.90625,0.5625]],[[0.296875,0.546875,0.7109375,0.984375],[0.1171875,0.078125,0.859375,0.546875]],[[0.0625,0.140625,0.9765625,0.875]],[[0.03125,0.15625,0.984375,0.875]],[[0.015625,0.125,0.9296875,0.859375]],[[0.0390625,0.140625,1,0.828125]],[[0.21875,0.734375,0.734375,0.890625],[0.0390625,0.140625,0.984375,0.734375]],[[0.078125,0.09375,0.984375,0.84375]],[[0.109375,0.3125,0.921875,0.828125],[0.3359375,0,0.6328125,0.3125]],[[0.0703125,0.265625,0.9375,0.84375],[0.3515625,0,0.6875,0.265625]],[[0.0625,0.3125,0.921875,0.84375],[0.34375,0,0.7265625,0.3125]],[[0.2578125,0.765625,0.6328125,0.875],[0.0625,0.25,0.9140625,0.765625],[0.3671875,0,0.6484375,0.25]],[[0.1796875,0.3125,0.828125,0.953125],[0.375,0,0.640625,0.3125]],[[0.1171875,0.28125,0.8359375,0.953125],[0.3515625,0,0.625,0.28125]],[[0.171875,0.328125,0.8359375,0.953125],[0.375,0,0.609375,0.328125]],[[0.1015625,0.25,0.859375,0.953125],[0.3515625,0,0.6484375,0.25]],[[0.2578125,0.328125,0.7734375,0.921875],[0.40625,0,0.59375,0.328125]],[[0.2109375,0.328125,0.796875,0.921875],[0.3984375,0,0.6015625,0.328125]],[[0.2734375,0.3125,0.7421875,0.921875],[0.421875,0,0.59375,0.3125]],[[0.25,0.296875,0.78125,0.921875],[0.4296875,0,0.578125,0.296875]],[[0.328125,0,0.6953125,0.9375]],[[0.296875,0,0.65625,0.9375]],[[0.328125,0.296875,0.671875,0.9375],[0.4140625,0,0.59375,0.296875]],[[0.28125,0.28125,0.703125,0.9375],[0.4140625,0,0.6171875,0.28125]],[[0.3828125,0.609375,0.625,0.9375],[0.2578125,0,0.7578125,0.609375]],[[0.375,0.515625,0.625,0.9375],[0.265625,0,0.71875,0.515625]],[[0.375,0.546875,0.6171875,0.9375],[0.2578125,0,0.7265625,0.546875]],[[0.390625,0.59375,0.5859375,0.9375],[0.28125,0,0.7109375,0.59375]],[[0.125,0.546875,0.859375,0.90625],[0.375,0,0.640625,0.546875]],[[0.140625,0.546875,0.859375,0.90625],[0.34375,0,0.625,0.546875]],[[0.109375,0.515625,0.8984375,0.90625],[0.375,0,0.6015625,0.515625]],[[0.125,0.53125,0.875,0.90625],[0.34375,0,0.6484375,0.53125]],[[0.21875,0.796875,0.765625,0.984375],[0.0703125,0.25,0.921875,0.796875],[0.140625,0.0625,0.6953125,0.25]],[[0.3203125,0.84375,0.7578125,1],[0.0703125,0.109375,0.90625,0.84375]],[[0.1640625,0.734375,0.7734375,0.96875],[0.078125,0.234375,0.9765625,0.734375],[0.2265625,0.0625,0.8046875,0.234375]],[[0.0859375,0.140625,0.859375,0.96875]]]
 let image=new Image()
 image.src='atlas19s.png'
 await image.decode()
 function haies(source){
 const toile=document.createElement('canvas');toile.width=toile.height=1024
 const c=toile.getContext('2d');c.drawImage(source,0,0)
 let seed=2983;const r=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 function feuille(x,y,w,h,t,col){
  c.fillStyle=col;c.beginPath();c.ellipse(x,y,w,h,t,0,Math.PI*2);c.fill()
 }
 const gammes=[
 ['#304b38','#466e36','#789736','#a5b845','#e8d963'],
 ['#233f41','#346245','#528644','#89a941','#c7cb55'],
 ['#2b4935','#456d3e','#799437','#a9ae3a','#f7ca46'],
 ['#273e37','#3a6149','#659047','#93b23e','#cccd63']]
 for(let i=0;i<4;i++){
  const p=gammes[i]
  c.save();c.translate((4+i)*128,896);c.clearRect(0,0,128,128)
  c.beginPath();c.rect(3,3,122,122);c.clip()
  feuille(64,106,51,15,0,p[0])
  for(let j=0;j<20;j++){
   const x=17+r()*92,y=108-(.4+r()*.6)*72*Math.sin(x/126*Math.PI)
   c.strokeStyle='#523e30';c.lineWidth=2;c.beginPath();c.moveTo(64,120);c.lineTo(x,y);c.stroke()
  }
  for(const [x,y,a] of [[61,44,31],[32,65,21],[88,60,26],[56,73,30],[25,88,17],[99,86,19],[76,93,22],[44,98,19]]){
   const X=x+r()*7-3,Y=y+r()*12-6
   feuille(X,Y,a,a*.91,0,p[0])
   for(let j=0;j<85;j++){
    const t=r()*6.28,k=Math.sqrt(r()),u=Math.cos(t)*k,v=Math.sin(t)*k
    const l=Math.max(0,Math.min(4,Math.floor(2.59-.62*u-1.39*v-1.04*k+.72*r())))
    feuille(X+u*a,Y+v*a,3+r()*5,2+r()*4,t*.46,p[l])
   }
   for(let j=0;j<26;j++){
    const t=r()*6.28,u=Math.cos(t),v=Math.sin(t)
    feuille(X+u*a*.89,Y+v*a*.86,3+r()*3,1.3+r()*1.3,t,p[v+u*.44<-.61?4:v<0?3:1])
   }
   if(i!==1)for(let j=0;j<6;j++){
    const u=X+(r()-.5)*a*1.38,v=Y+(r()-.6)*a
    feuille(u,v+1,2.4,2,0,p[0]);feuille(u,v,1.9,1.7,0,['#f9eabe','#c8cf8e','#ffd838','#e8704c'][i])
   }
  }
  c.restore()
 }
 return new T.CanvasTexture(toile)
}
const atlas=haies(image),largeurAtlas=image.width
image=null
 const papier=new T.MeshBasicMaterial({map:atlas,alphaTest:.49,side:T.DoubleSide})
papier.onBeforeCompile=s=>{
 s.uniforms.oeil={value:camera.position};s.vertexShader='uniform vec3 oeil; attribute vec2 ecart;\n'+s.vertexShader.replace('#include <begin_vertex>',`
 vec2 face=normalize(oeil.xz-position.xz);
 vec3 transformed=position+vec3(face.y*ecart.x,ecart.y,-face.x*ecart.x);
 `)
}

 const ecorces=document.createElement('canvas');ecorces.width=ecorces.height=512
 const ctx=ecorces.getContext('2d')
 for(const clair of [false,true]){
  const m=ecorce(clair);ctx.drawImage(m.map.image,clair?256:0,0);m.map.dispose();m.dispose()
 }
 const peau=new T.CanvasTexture(ecorces);peau.wrapT=T.RepeatWrapping
 const bois=mat({map:peau,vertexColors:true})
 const modeles=longueurs.map((L,i)=>{
  const P=[],U=[],C=[],I=[],map=new Map(),F={l(q,N,c){P.push(...q);C.push(...c)}}
  construireBois(F,Math.floor(i/4),i%4+1,2)
  const pts=[],uv=[],col=[]
  for(let j=0;j<P.length/3;j++){
   const o=3*j,cle=[P[o],P[o+1],P[o+2],C[o],C[o+1],C[o+2],F.uv[2*j],F.uv[2*j+1]].join()
   if(!map.has(cle)){
    map.set(cle,pts.length/3);pts.push(...P.slice(o,o+3));col.push(...C.slice(o,o+3).map(x=>Math.round(x*255)))
    uv.push((i>>2===2?.5:0)+.004+F.uv[2*j]*.492,F.uv[2*j+1])
   }
   I.push(map.get(cle))
  }
  return {pts,uv,col,I,cartes:F.cartes,L}
 })
 const simple=[[0,0,1,1]]
 
 const cadre=new T.Frustum(),matrice=new T.Matrix4()
 
 function cadrage(cam){
  cam.updateMatrixWorld()
  cadre.setFromProjectionMatrix(matrice.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
 }
 function boule(x,y,z,w,h){return new T.Sphere(new T.Vector3(x,y+h*.5,z),.51*Math.hypot(w,h)+.7)}
 const economique=true,seuil=[46,52]
 function lot(){
  return {p:[],uv:[],couleur:[],e:[],indices:[],octets:0}
 }
 function ancrer(B,tree){
  const [x,y,z,k,id,p,s,c]=tree,m=modeles[id],n=B.p.length/3
  for(let i=0;i<m.pts.length;i+=3){
   const X=m.pts[i],Z=m.pts[i+2]
   B.p.push(x+k*(X*c+Z*s),y+k*m.pts[i+1],z+k*(Z*c-X*s))
  }
  B.uv.push(...m.uv);B.couleur.push(...m.col)
  return Uint16Array.from(m.I,v=>v+n)
 }
 function panneau(A,x,y,z,w,h,id){
  const n=A.p.length/3,plein=[],coupe=[]
  for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){
   A.p.push(x,y,z);A.e.push((u-.5)*w,v*h)
   const pad=2/(largeurAtlas/8),f=1-2*pad
   A.uv.push((id%8+pad+f*(.005+.99*u))/8,1-(Math.floor(id/8)+pad+f*(.995-.99*v))/8)
  }
  plein.push(n,n+1,n+2,n,n+2,n+3)
  for(const [a,b,c,d] of decoupe[id]){
   const j=A.p.length/3,pad=2/(largeurAtlas/8),f=1-2*pad
   for(const [u,v] of [[a,b],[c,b],[c,d],[a,d]]){
    A.p.push(x,y,z);A.e.push(((u-pad)/f-.005)/.99*w-w*.5,((v-pad)/f-.005)/.99*h)
    A.uv.push((id%8+u)/8,1-(Math.floor(id/8)+1-v)/8)
   }
   coupe.push(j,j+1,j+2,j,j+2,j+3)
  }
  return {plein,coupe,b:boule(x,y,z,w,h),visible:true}
 }
 function creer(A,material,mesh,n){
  if(!A.p.length)return null
  const g=new T.BufferGeometry()
  for(const [key,a,d] of [['position',A.p,3],['uv',A.uv,2],['ecart',A.e,2],['color',A.couleur,3]]){
   if(!a.length)continue
   const attr=key==='color'?new T.Uint8BufferAttribute(a,d,true):new T.Float32BufferAttribute(a,d)
   g.setAttribute(key,attr);mesh.userData.octets+=attr.array.byteLength
  }
  if(A.p.length/3>65535)throw Error('trop de sommets')
  const index=new T.BufferAttribute(new Uint16Array(n),1).setUsage(T.DynamicDrawUsage)
  g.setIndex(index);mesh.userData.octets+=index.array.byteLength
  g.computeBoundingSphere();g.boundingSphere.radius+=22
  const o=new T.Mesh(g,material);mesh.add(o)
  return o
 }
 function remplir(o,compte){
  if(!o)return
  const g=o.geometry;o.visible=!!compte;g.setDrawRange(0,compte)
  if(compte){g.index.updateRange.count=compte;g.index.needsUpdate=true}
 }
 function planter(mesh,a){
  const A=lot(),B=lot(),liste=[],fixes=[]
  for(const [x,y,z,w,h,id] of a.cartes){
   const q=panneau(A,x,y+.04,z,w*1.13,Math.max(1.17,h*1.35),60+(id+a.i)%4)
   fixes.push({...q,coupe:q.plein})
  }
  for(const [x,y,z,w,h,id] of a.bourg.haies){
   const q=panneau(A,x,y,z,w,h,60+id)
   fixes.push({...q,coupe:q.plein})
  }
  for(const t of a.sylve){
   const [x,y,z,k,id,p,s,c]=t,m=modeles[id],l=k*m.L
   const loin=panneau(A,x,y-.36*k,z,l,l,id+36)
   if(p===2){fixes.push(loin);continue}
   const proche=m.cartes.map(([u,v,r,w,h,j])=>panneau(A,x+k*(c*u+s*r),y+k*v,z+k*(c*r-s*u),k*w,k*h,j))
   liste.push({id,x,z,loin,proche,indices:ancrer(B,t),pres:false})
  }
  const arbre=creer(B,bois,mesh,liste.reduce((n,t)=>n+t.indices.length,0)),feuilles=creer(A,papier,mesh,A.p.length/2)
  if(!feuilles)return
  cadrage(camera)
  let ancien=-1
  mesh.userData.maj=(cam,force=false)=>{
   const filtre=true
   let change=force||ancien!==economique
   for(const t of liste){
    const d2=(t.x-cam.x)**2+(t.z-cam.z)**2
    const pres=!economique||d2<((Array.isArray(seuil)?seuil[t.id>=16&&t.id<=19?0:1]:seuil)+(t.pres?4:0))**2
    if(pres!==t.pres){t.pres=pres;change=true}
   }
   for(const t of liste){
    const visible=!filtre||cadre.intersectsSphere(t.loin.b)
    if(t.visible!==visible){t.visible=visible;change=true}
   }
   for(const t of fixes){
    const visible=!filtre||cadre.intersectsSphere(t.b)
    if(t.visible!==visible){t.visible=visible;change=true}
   }
   if(!change)return
   ancien=economique
   let i=0,j=0
   function ajouter(q){const a=economique?q.coupe:q.plein;feuilles.geometry.index.array.set(a,j);j+=a.length}
   for(const t of liste)if(t.visible&&t.pres){
    arbre.geometry.index.array.set(t.indices,i);i+=t.indices.length
    for(const a of t.proche)ajouter(a)
   }
   for(const t of liste)if(t.visible&&!t.pres)ajouter(t.loin)
   for(const a of fixes)if(a.visible)ajouter(a)
   remplir(arbre,i);remplir(feuilles,j)
  }
  mesh.userData.liste=liste
  mesh.userData.maj(camera.position,true)
 }
 return {cadrage,planter,atlas,papier,peau,bois}
})()

const fond=panorama(T)
const ciel=new T.Mesh(new T.SphereGeometry(274,48,24),new T.ShaderMaterial({
 side:T.BackSide,depthWrite:false,uniforms:{pano:{value:fond}},
 vertexShader:'varying vec2 coord;void main(){coord=vec2(uv.x,.40+position.y/274.*1.34);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:'varying vec2 coord;uniform sampler2D pano;void main(){gl_FragColor=texture2D(pano,coord);}'
}))
ciel.renderOrder=-10;scene.add(ciel)
const actifs=new Map(),bilan={crees:0,liberes:0,pic:0,maxOctets:0,ignores:0}
const url=URL.createObjectURL(new Blob([source],{type:'text/javascript'}))
let w
try {w=new Worker(url)} catch(e){erreur(e.message);return} finally {URL.revokeObjectURL(url)}
function erreur(m){
 console.warn("Paysages indisponibles", m || "délai de génération")
 if(ferme)return
 // Une panne de génération ne doit pas abandonner une activité en cours.
 if(S.mode==="vraie" && S.lance && MACHINE.enregistre && !S.pause){
  const bilan=bilanDe()
  ecrireLS(ENCOURS,bilan)
  if(lireLS(ENCOURS,null)?.maj!==bilan.maj){
   clearTimeout(alarme)
   annoncer("Décor indisponible · termine la séance")
   return
  }
 }
 fermer()
 const u=new URL(location.href)
 u.hash="retour-pc"
 history.replaceState(null,"",u)
 location.reload()
}
w.onerror=e=>{e.preventDefault();erreur(e.message)};w.onmessageerror=erreur
const bornes=Array.from({length:N},(_,i)=>{
 const xs=[],zs=[]
 for(let k=0;k<=100;k+=4)for(const d of [-110,110]){
  const [x,y,z]=sol(i*100+k,d);xs.push(x);zs.push(z)
 }
 return [Math.min(...xs)-12,Math.max(...xs)+12,Math.min(...zs)-12,Math.max(...zs)+12]
})
let courant=null,cible=0,besoin=[]
function priorites(){
 const [x,,z]=vue(cible),id=Math.floor(mod(cible,L)/100)
 const proches=[]
 for(let i=0;i<N;i++){
  const [a,b,c,d]=bornes[i],r=Math.hypot(Math.max(a-x,0,x-b),Math.max(c-z,0,z-d))
  if(r<=386)proches.push({i,r,ordre:mod(i-id,N)})
  else if(r>455&&actifs.has(i)){
    const o=actifs.get(i);scene.remove(o);o.children.forEach(c=>c.geometry.dispose());o.geometry.dispose();actifs.delete(i);bilan.liberes++
  }
 }
 besoin=proches.sort((a,b)=>a.r-b.r||a.ordre-b.ordre)
}
function produire(){
 if(ferme||courant!==null)return
 const p=besoin.find(o=>!actifs.has(o.i))
 if(p){courant=p.i;w.postMessage(p.i);alarme=setTimeout(erreur,20000)}
}
w.onmessage=({data:a})=>{try{if(ferme)return;clearTimeout(alarme)
 courant=null
 if(besoin.some(o=>o.i===a.i)){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(a.position,3))
  g.setAttribute('color',new T.BufferAttribute(a.color,3,true))
  g.setIndex(new T.BufferAttribute(a.index,1));g.computeBoundingSphere()
  const mesh=new T.Mesh(g,mat);mesh.userData.octets=a.position.byteLength+a.color.byteLength+(a.index?.byteLength||0)
  vegetation.planter(mesh,a);if(a.fleurs)pre.installer(mesh,a);actifs.set(a.i,mesh);scene.add(mesh);bilan.crees++
  bilan.pic=Math.max(bilan.pic,actifs.size)
  bilan.maxOctets=Math.max(bilan.maxOctets,octets())
 }else bilan.ignores++
 produire()
 }catch(e){erreur(e)}
}
function octets(){let n=0;for(const o of actifs.values())n+=o.userData.octets;return n}
function complet(){return besoin.every(o=>o.r>286||actifs.has(o.i))}
let dernierCalcul=-Infinity
function aller(s){
 cible=s
 // Avec 100 m de marge de préparation, un contrôle tous les 4 m suffit.
 if(Math.abs(s-dernierCalcul)>=4||Math.floor(s/100)!==Math.floor(dernierCalcul/100)){priorites();produire();dernierCalcul=s}
}

function fermer(){
 if(ferme)return
 ferme=true;clearTimeout(alarme)
 if(w){w.onmessage=w.onerror=w.onmessageerror=null;w.terminate()}
 for(const o of actifs.values()){scene.remove(o);o.children.forEach(c=>c.geometry.dispose());o.geometry.dispose();bilan.liberes++}
 actifs.clear();mat.dispose();vegetation.papier.dispose();pre.liberer();vegetation.atlas.dispose();vegetation.peau.dispose();vegetation.bois.dispose()
 scene.remove(ciel);fond.dispose();ciel.material.dispose();ciel.geometry.dispose()
 scene.fog=ancien.fog;camera.far=ancien.far;camera.updateProjectionMatrix();POST.mat.uniforms.uF.value=ancien.uF
 removeEventListener("pagehide",fermer)
}
addEventListener("pagehide",fermer)
addEventListener("pageshow",e=>{if(e.persisted && ferme)location.reload()})
function brume(){
 if(ferme)return
 scene.fog.near=90;scene.fog.far=251;scene.fog.color.setHex(0x86a9a0)
 if(camera.far!==285){camera.far=285;camera.updateProjectionMatrix()}
 POST.mat.uniforms.uF.value=285
}
api={actifs,aller,complet:()=>!ferme&&complet(),bilan,fermer,stable:()=>!ferme&&courant===null&&besoin.every(o=>actifs.has(o.i)),
 suivre(s,cam){if(!ferme){aller(s);vegetation.cadrage(cam);for(const m of actifs.values()){m.userData.maj?.(cam.position);m.userData.floraison?.(cam.position)}ciel.position.copy(cam.position);brume()}}}
brume();aller(L-40)
while(!complet()){
 if(ferme)throw Error("Parcours fermé")
 await new Promise(ok=>setTimeout(ok,16))
}
}
return {actif,simulation,niveau,axe,init,menu,P,get watts(){return watts},get api(){return api}}
