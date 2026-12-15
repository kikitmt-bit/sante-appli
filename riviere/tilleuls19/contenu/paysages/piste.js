// Chaînage horizontal au mètre, 64 secteurs. Les deux extrémités d'une dalle
// partagent les mêmes coordonnées, y compris au retour à zéro.
const N=64,L=N*100, tau=Math.PI*2,mod=(x,n)=>(x%n+n)%n
const noms=["Le hameau","Les prés hauts","Le bois noir","La clairière","Le balcon","Les genêts","Les granges","Le retour"]
function route(){
 const pts=[],cum=[0],p=[]
 for(let i=0;i<=8192;i++){
  const t=tau*i/8192,r=1+.088*Math.sin(3*t)+.042*Math.cos(5*t)+.014*Math.sin(9*t)
  const q=[r*Math.cos(t),r*Math.sin(t)*.84]
  pts.push(q)
  if(i)cum.push(cum[i-1]+Math.hypot(q[0]-pts[i-1][0],q[1]-pts[i-1][1]))
 }
 const scale=L/cum[8192]
 for(let i=0,j=0;i<L;i++){
  while(cum[j+1]*scale<i)j++
  const t=(i/scale-cum[j])/(cum[j+1]-cum[j]),u=i*tau/L
  const [x,z]=pts[j].map((a,k)=>(a+(pts[j+1][k]-a)*t)*scale)
  p.push({x,z,y:27-26*Math.cos(u)+5*Math.sin(3*u)+1.4*Math.sin(7*u)})
 }
 for(let i=0;i<L;i++){
  const a=p[mod(i-1,L)],b=p[(i+1)%L],h=Math.hypot(b.x-a.x,b.z-a.z)
  Object.assign(p[i],{dx:(b.z-a.z)/h,dz:(a.x-b.x)/h,pente:(b.y-a.y)/h})
 }
 return p
}
const P=route()
const villages=new Set([0,1,30,48,49])
function plateau(s){
 const t=mod(s,L),i=Math.floor(t/100),d=t%100
 if(villages.has(i))return Math.min(1,d/8,(100-d)/18)
 return 0
}
function sol(s,d=0){
 const q=P[mod(s,L)],a=Math.abs(d),t=tau*s/L
 const brut=Math.max(0,a-4)
 const relief=brut*(.065+.18*Math.sin(t*5+d*.025)+.105*Math.cos(t*10)+.06*Math.sin(t*27+d*.07))*(1-plateau(s)*Math.min(1,Math.max(0,(38-a)/20)))
 return [q.x+d*q.dx,q.y-(Math.min(a,4)*.018)+relief,q.z+d*q.dz]
}
function vue(s,d=0){
 const i=Math.floor(s),t=s-i,a=sol(i,d),b=sol(i+1,d)
 return a.map((v,k)=>v+(b[k]-v)*t)
}
