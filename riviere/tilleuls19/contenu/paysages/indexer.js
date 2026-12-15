// Indexation exacte des octets de position et de couleur. Collision résolue par comparaison.
function indexer(a){
 const p=a.position,c=a.color,u=new Uint32Array(p.buffer,p.byteOffset,p.length),n=p.length/3
 let taille=1;while(taille<2*n)taille*=2
 const table=new Int32Array(taille),index=n>=65535?new Uint32Array(n):new Uint16Array(n)
 let m=0
 for(let i=0;i<n;i++){
  const k=i*3,rgb=c[k]<<16|c[k+1]<<8|c[k+2]
  let h=Math.imul(u[k]^rgb,73856093)^Math.imul(u[k+1],19349663)^Math.imul(u[k+2],83492791)
  h=(h^(h>>>16))&(taille-1)
  while(table[h]){
   const j=3*(table[h]-1)
   if(u[j]===u[k]&&u[j+1]===u[k+1]&&u[j+2]===u[k+2]&&c[j]===c[k]&&c[j+1]===c[k+1]&&c[j+2]===c[k+2])break
   h=(h+1)&(taille-1)
  }
  if(!table[h]){
   for(let b=0;b<3;b++){u[3*m+b]=u[k+b];c[3*m+b]=c[k+b]}
   table[h]=++m
  }
  index[i]=table[h]-1
 }
 if(15*m+index.byteLength>=15*n)throw Error('Index non rentable')
 a.position=p.slice(0,3*m);a.color=c.slice(0,3*m);a.index=index
 return a
}
