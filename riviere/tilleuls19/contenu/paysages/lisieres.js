// Interpolation périodique des couleurs et densités sur les 110 m autour des lisières.
const verts=['#91a95c','#aec064','#557d55','#a0b85d','#acb675','#929c44','#b2af60','#8fa955'].map(hex)
const densites=[.68,.37,1,.46,.21,.53,.45,.69]
function milieu(s){
 const t=mod(s+55,L),i=Math.floor(t/800),j=(i+7)%8,x=Math.min(1,t%800/110),k=x*x*(3-2*x)
 return {teinte:verts[i].map((c,n)=>verts[j][n]*(1-k)+c*k),densite:densites[j]*(1-k)+densites[i]*k}
}
function bordures(F,i){
 const lot=F.bourg;const zone=i>>3,debut=i*100,village=villages.has(i),haut=[0,1,0]
 let graine=331+91*i
 const r=()=>((graine=Math.imul(graine,1664525)+1013904223>>>0)/4294967296)
 const pose=(s,d,angle=0)=>{const a=sol(s,d);F.poser(...a,angle);F.s=mod(s,L)}
 const point=(s,d,h)=>{const p=sol(s,d);p[1]+=h;return p}
 // Les lisses et chaperons suivent la pente entre deux poteaux.
 function ruban(s,t,d,h,w,e,col,face){
  const a=point(s,d-w,h),b=point(t,d-w,h),c=point(t,d+w,h),f=point(s,d+w,h)
  const bas=p=>[p[0],p[1]-e,p[2]]
  F.quad(a,b,c,f,hex(col),haut)
  F.quad(a,b,bas(b),bas(a),hex(face),haut);F.quad(f,c,bas(c),bas(f),hex(face),haut)
 }
 if(i===1){
  const s=182,q=P[s],a=Math.atan2(q.dz,-q.dx),encre=hex('#32394e')
  pose(s,-16,a)
  F.boite(0,-2,0,4.6,13,4.6,hex('#d5ae79'))
  F.boite(0,7.8,0,4.8,.22,4.8,hex('#826657'))
  F.boite(0,11,0,5,.36,5,encre)
  F.cyl(0,11.36,0,3.55,.14,6,8,encre)
  F.cyl(0,17.36,0,.15,.06,1.15,5,hex('#654947'))
  for(let j=0;j<4;j++){
   pose(s,-16,a+j*Math.PI/2)
   F.disque(0,9.52,2.32,1.24,1.24,encre)
   F.disque(0,9.52,2.35,1.05,1.05,hex('#ffedbf'))
   F.plaque(-.085,9.46,.085,10.41,2.39,encre)
   F.plaque(-.66,9.44,.05,9.61,2.4,encre)
   for(const x of [-.61,.61]){
    F.plaque(x-.35,5,x+.35,6.6,2.33,encre)
    F.disque(x,6.6,2.33,.35,.35,encre,0,Math.PI,7)
   }
  }
 }
 for(const side of [-1,1]){
  const genets=zone===5
  const fleur=hex(genets?'#ffd337':zone===2?'#bbca68':zone===3?'#fff5cf':zone===7?'#ef6040':'#ffce57')
  for(let j=0;j<(genets?22:13);j++){
   const s=debut+Math.floor(r()*99),d=side*(3.74+r()*(genets?4:1.55))
   if(village&&[14,38,66].some(t=>Math.abs(s-debut-t-(side<0?8:0))<5))continue
   const h=genets?.42+r()*.55:.15+r()*.22
   pose(s,d,r()*tau)
   for(let b=0;b<5;b++){
    const x=(b-2)*h*.39,y=h*(.55+r()*.6),w=h*.38,z=(r()-.5)*h
    F.tri([x-w,-.08,z],[x+w,-.08,z+.13],[x+.09,y,z],hex(b%2?'#527439':'#708931'),haut)
    if(genets||b%2===0)F.tri([x-w*.6,y*.7,z+.04],[x+w*.74,y*.85,z-.04],[x+.13*w,y*1.14,z],fleur,haut)
   }
  }
  F.poser(0,0,0)
  const avantBois=F.p.length/3; if(village && zone!==6){
   const d=side*4.65
   for(const t of [14,38,66]){
    const s=debut+t+(side<0?8:0)
    for(const sign of [-1,1]){
     const a=s+sign*3,b=s+sign*10
     lot.barres.push([sol(a,d),sol(b,d),1,1]);ruban(a,b,d,.58,.21,.84,'#c9bb9a','#756c67')
     ruban(a,b,d,.67,.26,.12,'#e1cf9f','#544e4d')
     for(const m of [a,b]){
      const q=P[m];pose(m,d,Math.atan2(q.dz,-q.dx))
      F.boite(0,-.17,0,.62,1.08,.61,hex('#948574'))
      F.boite(0,.91,0,.73,.11,.73,hex('#f6d9a4'))
     }
     F.poser(0,0,0)
    }
   }
  }else if(!village&&((zone===4&&side===1)||([0,1,3,6,7].includes(zone)&&side===(i%2?1:-1)))){
   const d=side*4.58
   const a=debut+8+Math.floor(r()*15),n=zone===4?15:9
   for(let j=0;j<=n;j++){
    const s=a+j*5;if(j<n)lot.barres.push([sol(s,d),sol(s+5,d),0,j===n-1])
    pose(s,d)
    F.boite(0,-.12,0,.17,1.17,.17,hex('#695340'))
    F.poser(0,0,0)
    if(j<n)for(const h of [.48,.87])ruban(s,s+5,d,h,.058,.115,'#ebc689','#94613f')
   }
  }
  if(avantBois<F.p.length/3)lot.plages.push([avantBois,F.p.length/3]);if(zone===6||zone===1){
   for(let j=0;j<(village?3:4);j++){
    const s=debut+(village?38+(side<0?8:0)+j*2+4:8+j*22+Math.floor(r()*9)),d=side*(village?5.4:11+r()*5)
    pose(s,d,village?Math.atan2(P[s].dz,-P[s].dx):r()*tau)
    lot.foin.push([F.ox,solVu(s,d),F.oz,F.lacet,(solVuLocal(F,0,.7)-solVuLocal(F,0,-.7))/1.4,(solVuLocal(F,.7,0)-solVuLocal(F,-.7,0))/1.4])
    const debutFoin=F.p.length/3
    const p=(a,z,k=.87)=>[k*Math.cos(a),.78+k*Math.sin(a),z]
    for(let b=0;b<10;b++){
     const a=b*tau/10,t=(b+1)*tau/10
     F.quad(p(a,-.75),p(t,-.75),p(t,.75),p(a,.75),hex(b<4?'#efbf53':'#ba7a35'),haut)
     for(const z of [-.75,.75])F.tri(p(a,z),p(t,z),[0,.78,z],hex('#f5d274'),haut)
    }lot.avant.push([debutFoin,F.p.length/3])
   }
  }
 }
}
