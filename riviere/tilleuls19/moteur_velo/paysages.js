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
const vegetation=(()=>{
// 36 dessins dans une texture de 1024². Les coordonnées de chaque case vont de 0 à 256.
const toile=document.createElement('canvas')
toile.width=toile.height=1024
const g=toile.getContext('2d')
const feuilles=[
 ['193f42','26584b','488050','83ae4b','c8d965'],
 ['273b45','416158','668862','9eb66b','dce088'],
 ['313841','555d39','89852e','cb9d32','ffda62'],
 ['223a42','2f5952','54886b','88b579','cddd85'],
 ['273c3e','405d37','7e9637','b6c23e','e6de68'],
 ['363445','6c4338','ad5933','e78a35','ffbc55']]
const pins=[
 ['142f3a','194543','266353','499455','96bd55'],
 ['192f42','254856','356668','619687','acd09a'],
 ['1a353c','2e5144','467848','81a940','ccce55']]
for(let id=0;id<36;id++){
 g.save();g.scale(2/3,2/3);g.translate(id%6*256,Math.floor(id/6)*256)
 g.beginPath();g.rect(3,3,250,250);g.clip()
 let seed=1474+id*73491
 const r=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),j=n=>(r()-.5)*n
 const pin=id>=6&&id<18,bras=id>=12&&id<18,entier=id<12,arbre=id<6,ton=id<6?id:id>=30?[0,1,2,3,4,0][id-30]:Math.floor((id-18)/2)
 const p=(pin?pins[id%3]:feuilles[ton]).map(c=>'#'+c)
 function trait(x,y,u,v,l,c){
  g.strokeStyle=c;g.lineWidth=l;g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke()
 }
 function touche(x,y,w,h,a,c){
  g.fillStyle=c;g.beginPath();g.ellipse(x,y,w,h,a,0,Math.PI*2);g.fill()
 }
 function bois(x,y,u,v,l){
  trait(x,y,u,v,l,'#372e36');trait(x-l*.14,y,u-l*.14,v,l*.59,'#79503b')
 }
 if(pin){
  // Les rameaux secondaires pendent en éventail autour d'un axe sinueux.
  function palme(x,y,s,w,h,ombre){
   const f=j(20),n=7+Math.floor(w/9)
   const Y=t=>y+h*(Math.sin(t*1.95)*.89+t*.16)+f*t*t
   for(let i=1;i<=n;i++)trait(x+s*w*(i-1)/n,Y((i-1)/n),x+s*w*i/n,Y(i/n),3,p[0])
   for(let i=n;i>=0;i--){
    const t=i/n,X=x+s*w*t,B=Y(t),l=(.48+r()*.81)*(1-.59*t)*(bras?34:22),a=(.35+.7*t+j(.7))*s
    for(let k=0;k<4;k++){
     const c=p[k===3&&ombre?2:k],u=X+s*l*(.21+t*.33),v=B+l*(.75-.25*k)-.32*l*t
     g.fillStyle=c;g.beginPath();g.moveTo(X-s*l*.33,B-l*.39)
     g.quadraticCurveTo(X+s*l*.52,B-l*.48,u,v)
     g.quadraticCurveTo(X-s*l*.32,B+l*(.31-.14*k),X-s*l*.33,B-l*.39);g.fill()
     touche(X,B-l*(.13+.11*k),l*.46,l*.17,a*.44,c)
    }
    for(let m=0;m<7;m++){
     const U=X+j(l*.73),V=B+j(l*.42),L=l*(.43+.75*r())
     const ax=s*(.25+.46*t+r()*.44)
     g.fillStyle=p[m<3?1:m<5?2:ombre?2:3]
     g.beginPath();g.moveTo(U-L*.16,V-L*.29);g.lineTo(U+ax*L*.55,V+L*.76);g.lineTo(U+L*.24,V-L*.26);g.fill()
    }
    if(!ombre&&r()>.48)touche(X,B-l*.53,l*.2,l*.059,a*.43,p[4])
   }
  }
  if(bras){
   const s=id<15?1:-1
   for(let k=0;k<7;k++)palme(128-s*(91-k*19),79+k*9+j(38),s,176-k*24,41+j(56),k<3)
  }else{
   const penche=j(9),axe=y=>128+penche*(1-y/256)+Math.sin(y*.056+id)*3
   for(let y=250;y>=20;y-=10)bois(axe(y),y+4,axe(y-10),y-9,3+y*.023)
   const bas=[208,182,196,170,175,207][id-6]
   for(let side of [-1,1]){
    let y=bas+j(22)
    while(y>21){
     const w=(y/bas)**.78*(74+34*r())
     palme(axe(y),y,side,w,(.19+r()*.22)*w,side>0&&r()<.8)
     y-=7+r()*13
    }
   }
   for(let i=0;i<32;i++){
    const y=12+i*4.5
    touche(axe(y)+j(y*.34),y,4+y*.066,3+y*.026,.75*(i%2?1:-1),p[i%4])
   }
   trait(axe(15),6,axe(20),32,3,p[2])
  }
 }else{
  const mince=ton===1||ton===3
  function nuage(x,y,w,h,soleil){
   const lobes=[]
   for(let i=0;i<13;i++){
    const a=6.28*i/13,z=.57+r()*.27
    lobes.push([Math.cos(a)*w*z,Math.sin(a)*h*z,.19+.26*r()])
   }
   for(let q=0;q<4;q++){
    const f=[1,.94,.8,.54][q],X=x-w*q*.074,Y=y-h*q*.14,c=p[q]
    touche(X,Y,w*.79*f,h*.75*f,-.2,c)
    for(const [u,v,b] of lobes){
     const xx=X+u*f,yy=Y+v*f
     touche(xx,yy,w*b*f,h*b*f,j(1),c)
     for(let i=0;i<5;i++)touche(xx+j(w*b*2.7),yy+j(h*b*2.4),w*.122,h*.077,j(1.7),c)
    }
   }
   for(let i=0;i<(soleil?17:5);i++){
    const X=x+j(w*1.28)-.22*w,Y=y+j(h*.88)-.53*h
    touche(X,Y,w*.125,h*.056,-.55,p[4])
    if(i%2)touche(X+w*.15,Y+h*.1,w*.068,h*.05,.25,p[4])
   }
  }
  const X=128+j(22),Y=arbre?94:128
  if(arbre){bois(128,254,X,159,15);bois(X,160,X+j(25),74,9)}
  const groupes=[]
  for(let i=0;i<10;i++){
   const a=2.4*i,rho=.55+r()*.45,x=128+Math.cos(a)*rho*70,y=Y+Math.sin(a)*rho*(arbre?mince?65:48:72)
   if(arbre)bois(X,161+j(38),x,y,4+r()*3)
   groupes.push([x,y,28+r()*19,(arbre?21:29)+r()*15])
  }
  nuage(124,Y,71,arbre?46:68,false)
  for(const [x,y,w,h] of groupes.sort((a,b)=>b[1]-a[1]))nuage(x,y,w,h,y<Y&&x<154)
  if(id>=30)for(let i=0;i<25;i++)touche(128+j(156),112+j(99),4,3,j(1),id%2?'#f9db70':'#fff6d0')
 }
 g.restore()
}
const atlas=new T.CanvasTexture(toile)
const papier=new T.MeshBasicMaterial({map:atlas,alphaTest:.49,side:T.DoubleSide})
papier.onBeforeCompile=s=>{
 s.uniforms.oeil={value:camera.position};s.vertexShader='uniform vec3 oeil; attribute vec2 ecart;\n'+s.vertexShader.replace('#include <begin_vertex>',`
 vec2 face=normalize(oeil.xz-position.xz);
 vec3 transformed=position+vec3(face.y*ecart.x,ecart.y,-face.x*ecart.x);
 `)
}
function planter(mesh,cartes){
 if(!cartes.length)return
 const g=new T.BufferGeometry(),pts=[],uv=[],ec=[],indices=[]
 for(const [x,y,z,w,h,id] of cartes){
  const n=pts.length/3
  for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){
   pts.push(x,y,z);ec.push((u-.5)*w,v*h)
   uv.push((id%6+.005+.99*u)/6,1-(Math.floor(id/6)+.995-.99*v)/6)
  }
  indices.push(n,n+1,n+2,n,n+2,n+3)
 }
 for(const [name,arr,size] of [['position',pts,3],['uv',uv,2],['ecart',ec,2]])g.setAttribute(name,new T.Float32BufferAttribute(arr,size))
 g.setIndex(indices);g.computeBoundingSphere();g.boundingSphere.radius+=22
 mesh.userData.octets+=(pts.length+ec.length+uv.length)*4+g.index.array.byteLength
 mesh.add(new T.Mesh(g,papier))
}
return {planter,atlas,papier}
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
  vegetation.planter(mesh,a.cartes);actifs.set(a.i,mesh);scene.add(mesh);bilan.crees++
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
 actifs.clear();mat.dispose();vegetation.papier.dispose();vegetation.atlas.dispose()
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
 suivre(s,cam){if(!ferme){aller(s);ciel.position.copy(cam.position);brume()}}}
brume();aller(L-40)
while(!complet()){
 if(ferme)throw Error("Parcours fermé")
 await new Promise(ok=>setTimeout(ok,16))
}
}
return {actif,simulation,niveau,axe,init,menu,P,get watts(){return watts},get api(){return api}}
