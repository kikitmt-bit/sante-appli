const local = location.hostname === "127.0.0.1" || location.hostname === "localhost"
const simulation = local && new URLSearchParams(location.search).get("cable")==="0"
const actif = location.hash === "#huit-paysages"
let watts=150
let api=null
function niveau(col){
 return {...col,id:"velo-paysages",nom:"Les huit paysages",zone:null,plan:null,boucle:"droite",elan:40,peuple:[],surface:"goudron",
  pieces:noms.map(nom=>({nom,long:800,virage:45,large:6.12,g:"plan",d:"plan"}))}
}
function menu(el){
 el.querySelector(".m-nom").textContent="Bulle · 19N.9"
 const b=document.createElement("button")
 b.id="changerParcours";b.className="m-sec"
 b.textContent=actif?"↔ Petit col":"↔ Les huit paysages · 6,4 km"
 b.onclick=()=>{
  const u=new URL(location.href)
  u.hash=actif?"":"huit-paysages"
  b.disabled=true
  api?.fermer()
  history.replaceState(null,"",u)
  location.reload()
 }
 el.querySelector(".m-tete").append(b)
 if(location.hash==="#retour-pc")b.textContent="Parcours indisponible · Réessayer"
 if(simulation){
  el.querySelector(".m-menu-perso")?.remove()
  $("mRegl").style.display="none"
  for(const id of ["bSignal","bVideo"])if($(id))$(id).style.display="none"
  const effort=el.querySelector('[data-f="course"]')
  if(effort){
   const afficher=()=>effort.textContent="Effort simulé · "+watts+" W ↻"
   effort.onclick=()=>{watts=watts===250?100:watts+50;afficher()}
   afficher()
  }
  $("mGo").querySelector("b").textContent="▶ Rouler sur PC"
  $("mGo").onclick=()=>commencer("essai")
  $("mEssai").hidden=true
 }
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
const ciel=new T.Mesh(new T.SphereGeometry(274,40,20),new T.ShaderMaterial({
 side:T.BackSide,depthWrite:false,
 vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec3 d;
 void main(){
 vec3 q=normalize(d);float h=q.y,a=atan(q.z,q.x);
 vec3 c=mix(vec3(1.,.905,.73),vec3(.39,.695,.84),smoothstep(.0,.54,h));
 float f=.024*sin(7.*a)+.014*cos(21.*a)+.005*sin(46.*a);
 if(h<.13+f+.05*cos(3.*a))c=vec3(.54,.65,.71);
 if(h<.102+f*.7+.047*cos(5.*a+.9))c=vec3(.36,.525,.59);
 if(h<.065+.017*sin(11.*a)+.012*cos(24.*a))c=vec3(.31,.47,.45);
 if(h<.022+.014*cos(16.*a))c=vec3(.51,.605,.415);
 if(h<-.08)c=vec3(.4,.51,.32);
 gl_FragColor=vec4(c,1.);
 }`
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
    const o=actifs.get(i);scene.remove(o);o.geometry.dispose();actifs.delete(i);bilan.liberes++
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
  actifs.set(a.i,mesh);scene.add(mesh);bilan.crees++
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
 for(const o of actifs.values()){scene.remove(o);o.geometry.dispose();bilan.liberes++}
 actifs.clear();mat.dispose()
 scene.remove(ciel);ciel.material.dispose();ciel.geometry.dispose()
 scene.fog=ancien.fog;camera.far=ancien.far;camera.updateProjectionMatrix();POST.mat.uniforms.uF.value=ancien.uF
 removeEventListener("pagehide",fermer)
}
addEventListener("pagehide",fermer)
addEventListener("pageshow",e=>{if(e.persisted && ferme)location.reload()})
function brume(){
 if(ferme)return
 scene.fog.near=125;scene.fog.far=268;scene.fog.color.setHex(0x829b89)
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
