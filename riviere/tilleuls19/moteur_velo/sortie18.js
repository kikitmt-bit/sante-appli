// Même terrassement dans le jeu et dans la préparation du sol sur PC.
function parcellesTilleuls(Z){
 const terrain=Z.sol;
 const lots=[{s:1280,village:false,min:-32,max:32,g:34,d:4},{s:1406,village:true,min:-34,max:46,g:31,d:31}];
 for(const l of lots){
  const A=at(l.s),B=at(l.s+1),f=Math.hypot(B.x-A.x,B.z-A.z);
  const u=(B.x-A.x)/f,v=(B.z-A.z)/f;
  l.rep=(x,z)=>[(x-A.x)*u+(z-A.z)*v,(z-A.z)*u-(x-A.x)*v];
  l.pt=(x,z)=>[A.x+u*x-v*z,A.z+v*x+u*z];
  l.garde=(x,z,m=0)=>x>=l.min-m&&x<=l.max+m&&z>=-l.g-m&&z<=l.d+m;
  l.y=x=>at(l.s+x).y;
  l.A=A;
  const L=typeof SOLEIL==='undefined'?{x:.42,y:.76,z:.5}:SOLEIL;
  l.lx=L.x*u+L.z*v; l.lz=L.z*u-L.x*v; l.ly=Math.max(.15,L.y);
 }
 function dedans(x,z,m){
  return lots.some(l=>Math.abs(x-l.A.x)<75&&Math.abs(z-l.A.z)<75&&l.garde(...l.rep(x,z),m))
 }
 // Le lit de la chaussée ne change pas. Terrassement limité aux parcelles et à une transition.
 Z.sol=(x,z)=>{
  const y=terrain(x,z);
  for(const l of lots){
   if(Math.abs(x-l.A.x)>74||Math.abs(z-l.A.z)>74)continue;
   const [u,v]=l.rep(x,z);
   const t=Math.min(1,(u-l.min+10)/10,(l.max+10-u)/10,(v+l.g+9)/9,(l.d+9-v)/9,(Math.abs(v)-2.15)/1.45);
   if(t>0)return y+(l.y(u)-.018-y)*t*t*(3-2*t);
  }
  return y
 };
 Z.exclu18=(x,z)=>dedans(x,z,1.9);
 return {lots,dedans};
}
// 19A. Seul le circuit d'essai peut réserver les parcelles.
function tilleuls19(){
 if (typeof PAYSAGES !== "undefined" && PAYSAGES.actif) return true; // @paysages-pc
 return typeof JEU_VELO!=='undefined' && JEU_VELO && NIVEAU.id==='velo-col' &&
   MONDE_BD && PARAMS.get('puys')==='1' && PARAMS.get('tilleuls')==='1';
}
// Lot 18. Le repère longitudinal suit les deux lignes droites du retour du Petit col.
function sortie18(Z){
 if(col20Actif())return peindreCol20(Z);
 if(!tilleuls19() || PARAMS.get('etape')==='0')return;
 const T=THREE;
 const vitrages=[];
 let seul=false,vie=true,seed,mode,variante=0,p,c,mesh,M,axe,unit={},focus,theta,phi,r,ride=false,dist=0;
const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
function local(x,y,z,a,fn){
 const prev=M;M=M.clone().multiply(new T.Matrix4().makeTranslation(x,y,z)).multiply(new T.Matrix4().makeRotationY(a));fn();M=prev;
}
function tri(a,b,d,col){
 const rgb=new T.Color(col);
 for(const v of M.determinant()<0?[a,d,b]:[a,b,d]){const q=new T.Vector3(...v).applyMatrix4(M);p.push(q.x,q.y,q.z);c.push(rgb.r,rgb.g,rgb.b)}
}
function quad(a,b,d,e,col){tri(a,b,d,col);tri(a,d,e,col)}
function forme(g,x,y,z,w,h,d,col,a=0,b=0){
 const pos=g.attributes.position,pt=i=>new T.Vector3().fromBufferAttribute(pos,g.index?g.index.getX(i):i).multiply(new T.Vector3(w,h,d)).applyEuler(new T.Euler(a,0,b)).add(new T.Vector3(x,y,z)).toArray();
 for(let i=0;i<(g.index?g.index.count:pos.count);i+=3)tri(pt(i),pt(i+1),pt(i+2),col);
}
const cube=new T.BoxGeometry(),icos=new T.IcosahedronGeometry(),cyl=new T.CylinderGeometry(1,1,1,12);
function box(x,y,z,w,h,d,col,a=0,b=0){forme(cube,x,y,z,w,h,d,col,a,b)}
function roche(x,y,z,w,h,d,col){forme(icos,x,y,z,w,h,d,col,rand()*.45,rand()*.45)}
function rond(x,y,z,r,h,col,dir){forme(cyl,x,y,z,r,h,r,col,dir==='z'?1.571:0,dir==='x'?1.571:0)}
function pousse(x,z,fleur){
 for(let i=-1;i<=1;i++)tri([x-.05,0,z],[x+.07,0,z+.04],[x+i*.2,.2+rand()*.24,z+.08],i?'#788842':'#c6c657');
 if(fleur){
  const co=rand()<.5?'#fff5cd':'#edaa46',a=[x,.315,z];
  rand();rand();
  const b=[x-.072,.382,z-.042],d=[x+.064,.383,z-.035],e=[x,.365,z+.077];
  tri(a,b,d,co);tri(a,d,e,co);tri(a,e,b,co);tri(b,e,d,co)
 }
}
// Deux valeurs peintes sur des volumes opaques. Aucune feuille transparente.
let feuilles=[];
const tons=[['#355e4b','#8eaa46'],['#355c54','#6c974d'],['#526d3e','#a6b542']];
function boisEntre(a,b,r,s,col,n=5){
 const u=new T.Vector3(...a),v=new T.Vector3(...b),dir=v.clone().sub(u).normalize();
 const ex=new T.Vector3(0,0,1);if(Math.abs(dir.z)>.92)ex.set(1,0,0);
 ex.cross(dir).normalize();const ey=dir.clone().cross(ex);
 const pt=(o,l,t)=>o.clone().addScaledVector(ex,l*Math.cos(t)).addScaledVector(ey,l*Math.sin(t)).toArray();
 for(let i=0;i<n;i++){
  const t=i*6.28318530718/n,k=(i+1)*6.28318530718/n;
  quad(pt(u,r,t),pt(u,r,k),pt(v,s,k),pt(v,s,t),col)
 }
}
function bouquet(x,y,z,w,h,d,pal,n,det,rotation){
 const start=p.length/3,haut=[x-w*.12,y+h,z+h*.11],bas=[x,y-h*.86,z],anneau=[],crete=[];
 for(let i=0;i<n;i++){
   const t=rotation+i*2*Math.PI/n,cs=Math.cos(t),sn=Math.sin(t),a=.81+rand()*.32;
   const e=.02+.17*cs-.17*sn+.43*(rand()-.5);
   anneau.push([x+w*cs*a,y+h*e,z+d*sn*a]);
   crete.push([x+w*(cs*.67-.09),y+h*(.54+rand()*.29),z+d*(sn*.71+.04)])
 }
 for(let i=0;i<n;i++){
   const j=(i+1)%n,a=anneau[i],b=anneau[j],u=crete[i],v=crete[j];
   tri(bas,a,b,pal[0]);
   if(det&&n>=10&&i%3===0){
     const f=(t,g,r)=>[x+(a[0]-x)*g+(b[0]-a[0])*t,a[1]+h*r,z+(a[2]-z)*g+(b[2]-a[2])*t];
     const o=f(.3,.87,.17),co=i%3?pal[1]:pal[0];
     let v0=f(-.11,.95,.01);
     for(const [t,g,r] of [[-.08,1.08,.085],[.14,1.16,.19],[.32,1.19,.13],[.45,1.12,.071],[.63,1.16,.12],[.78,1.09,.025],[.84,.89,-.06]]){
      const v1=f(t,g,r);tri(o,v0,v1,co);v0=v1
     }
   }
   if(det){
     const shade=((a[0]-x)/w-(a[2]-z)/d)>.46;
     tri(a,u,b,shade?pal[0]:pal[1]);tri(b,u,v,shade&&i%3?pal[0]:pal[1]);tri(haut,v,u,pal[1]);
   }else tri(haut,b,a,pal[1]);
 }
 feuilles.push([start,p.length/3])
}
function arbre(x,z,h,moyen=false){
 const old=seed;seed=(Math.round(x*1311+z*732+h*87)+variante*12345)>>>0;
 const a=rand()*6.28,brun='#69523e',pal=tons[Math.floor(rand()*3)],w=.86+rand()*.29;
 const fourche=[x+h*.034*Math.cos(a),.324*h,z+h*.044*Math.sin(a)];
 boisEntre([x,-.06,z],fourche,.041*h,.032*h,brun,7);
 for(let i=0;i<5;i++){
  const t=a+1.257*i;
  boisEntre([x,.082*h,z],[x+.104*h*Math.cos(t),-.024,z+.111*h*Math.sin(t)],.029*h,.009*h,brun,4)
 }
 for(let i=0;i<5;i++){
  const t=a+1.2566*i+rand()*.34,cx=Math.cos(t),sz=Math.sin(t),l=h*(.19+rand()*.13);
  const coude=[fourche[0]+l*cx*.67,(.39+rand()*.087)*h,fourche[2]+l*sz*.56];
  const bout=[x+l*cx,(.567+rand()*.14)*h,z+l*sz];
  boisEntre(fourche,coude,h*.021,h*.014,brun);boisEntre(coude,bout,h*.014,h*.007,brun,4);
  bouquet(...bout,.267*h*w,.189*h,.243*h,pal,10,true,t);
  for(let j=0;j<(moyen?1:4);j++){
    const g=t+(j-1.6)*.72;
    bouquet(bout[0]+Math.cos(g)*h*.19,bout[1]+h*(rand()*.164-.098),bout[2]+Math.sin(g)*h*.165,h*(.079+rand()*.074),h*.089,h*.123,j%2?pal:tons[0],7,false,g)
  }
 }
 for(let i=0;i<4;i++){
  const t=a+i*1.67;
  bouquet(x+Math.cos(t)*h*.168,(.724+rand()*.169)*h,z+Math.sin(t)*h*.117,.218*h,.153*h,.193*h,i===1?tons[0]:pal,13,true,t);
  for(let j=0;j<(moyen?0:3);j++){
    const u=t+(j-1)*.84;
    bouquet(x+Math.cos(u)*h*.274,h*(.727+.094*rand()),z+Math.sin(u)*h*.273,h*.118,h*.088,h*.115,j===1?tons[0]:pal,8,true,u)
  }
 }
 // Conserver les tirages historiques pour la disposition des autres objets.
 seed=old;for(let i=0;i<27;i++)rand()
}
function lointain(x,z,h,i){
 const old=seed;seed=Math.abs(Math.round(31*x+53*z+17*h))>>>0;
 boisEntre([x,-.02,z],[x+.23,h*.61,z],.25,.12,'#745d48',4);
 const pal=tons[i%3];
 bouquet(x,h*.64,z,.44*h,.32*h,.4*h,pal,7,true,i);
 bouquet(x+h*.19,h*.749,z+.4,.3*h,.26*h,.32*h,pal,6,true,i+1);
 seed=old
}
function cloture(a,b,z){
 const n=Math.ceil((b-a)/2.7);
 for(let j=0;j<=n;j++)box(a+j*(b-a)/n,.56,z,.14,1.12,.14,'#745242');
 for(const y of [.42,.87])box((a+b)/2,y,z,b-a,.09,.08,'#996c47');
}
function section(n,fn){const i=p.length;fn();unit[n]=(p.length-i)/9}
const pierre='#c6ad86',creme='#ffebbf',bois='#674536',nuit='#283944',ardoise='#445363';
function maison(type,n=0){
 const gr=type==='Grange',petit=type==='Remise',haut=type==='Bourg'||type==='Café',w=gr?12:petit?5:haut?8:10,d=petit?4:gr?7:6,h=haut?5.8:gr?4.6:petit?2.45:3.24,z=d/2;
 const v=(variante+n)%3,tuile=v===1&&!gr?ardoise:['#b05437','#8d4032','#ae593c'][v],mur=gr?['#ba9776','#a69984','#dfc59a'][v]:[pierre,'#98897d','#e4c495'][v],volet=['#42787b','#8b493a','#5b795c'][v];
 const pente=petit?.54:gr?.68:[.74,.94,.65][v];
 box(0,h/2,0,w,h,d,mur);patine(w,z,h,pente,tuile,mur,v,type==='Café');
 for(let i of [-1,1]){
  const X=i*w*.257;
  for(let j=0;j<(haut?2:1);j++){
   box(X,1.58+2.7*j,-z-.06,1.27,1.59,.18,creme);
   box(X,1.58+2.7*j,-z-.17,1.02,1.32,.08,gr?bois:nuit);
   box(X,1.58+2.7*j,-z-.23,.07,1.32,.06,creme)
  }
 }
 box(0,.19,0,w+.09,.38,d+.08,'#95806a');
 for(const k of [-1,1]){
  const x=k*w/2;
  tri([x,h,-z],[x,h,z],[x,h+z*pente,0],mur);
  for(const s of [-1,1]){
   for(let j=0;j<h-.26;j+=.47)box(x-k*.13,j+.22,z*s,.36+(j%1>.5?.24:0),.43,.16,creme);
  }
  const b=z+.47;
  box(0,h+(z-b/2)*pente,k*b/2,w+.62,.17,b*Math.hypot(1,pente),tuile,k*Math.atan(pente));
  box(0,h-.34,k*b,w+.66,.17,.14,bois);
  if(!petit)box(x+k*.02,h+.44,0,.1,.76,.53,nuit);
  for(let i=0;i<3;i++)box(x+k*.05,1.66,(i-1)*1.6,.12,.87,.28,gr?bois:nuit);
 }
 rond(0,h+z*pente+.08,0,.15,w+.77,tuile,'x');
 if(!gr&&!petit){
  box(w*.32,h+z*pente-.16,-.63,.65,2.4,.74,'#9b5039');
  box(w*.32,h+z*pente+1.05,-.63,.79,.19,.85,creme);
 }
 function vitre(x,y){const debut=p.length/3;
  box(x,y,z+.03,1.31,1.65,.14,creme);box(x,y,z+.11,1.04,1.4,.08,nuit);
  box(x,y,z+.18,.052,1.42,.05,creme);box(x,y+.23,z+.18,1.06,.058,.05,creme);
  box(x,y-.8,z+.13,1.44,.13,.33,creme);
  for(let k of [-1,1]){
   box(x+k*.88,y,z+.1,.5,1.46,.11,volet);
   for(let t of [-1,1])box(x+k*.88,y+t*.48,z+.17,.5,.068,.04,bois);
  }
 vitrages.push([debut,p.length/3]);}
 if(gr||petit){
   const b=gr?4.6:3.5,H=gr?3.7:2.18;
   box(0,H/2,z+.06,b,H,.16,nuit);
   for(let k of [-1,1]){
    box(k*b*.31,H/2,z+.18,b*.38,H,.15,'#895737');
    for(let i=-1;i<=1;i++)box(k*b*.31+i*.113*b,H/2,z+.27,.04,H,.03,bois);
    box(k*b*.31,H/2,z+.33,.14,H,.11,bois,0,k*.4);
    box(k*b*.51,H/2,z+.25,.22,H,.27,bois)
   }
   box(0,H,z+.24,b+.75,.26,.35,bois);
   if(gr){
    for(let k of [-1,1]){
     box(k*4.25,2.43,z+.05,1.38,1.16,.13,creme);box(k*4.25,2.43,z+.14,1.15,.92,.11,bois);
     box(k*4.25,2.43,z+.22,1.19,.095,.07,creme);
     for(let j=0;j<3;j++)box(k*(.9+1.76*j),4.03,z+.22,.15,.61,.19,bois,0,k*.68)
    }
   }
 }else{
   if(type==='Café'){for(let i=-1;i<=1;i++)vitre(i*2.49,4.43);return}
   if(haut&&n===1){
    for(let i=-7;i<=7;i++)for(let j of [-1,1])box(i*.49,3+j*.205,3.04,.26,.26,.09,i%2?'#894332':ardoise,0,.785)
   }
   if(!haut&&!petit&&v!==2){
    // La maçonnerie monte à mi-épaisseur des deux pans. Le pignon
    // et les jambages partagent leurs sommets, sans surface superposée.
    const angle=.46,largeur=.78,centre=-1.5,demiPortee=.46;
    const sommet=h+1.6+demiPortee*Math.tan(angle);
    const rive=sommet-largeur*Math.tan(angle);
    const face=zLocal=>[[centre-largeur,h+.125,zLocal],[centre+largeur,h+.125,zLocal],
      [centre+largeur,rive,zLocal],[centre,sommet,zLocal],[centre-largeur,rive,zLocal]];
    const av=face(2.4),ar=face(1.56);
    quad(av[0],av[1],av[2],av[4],pierre);
    tri(av[4],av[2],av[3],pierre);
    quad(ar[4],ar[2],ar[1],ar[0],pierre);
    tri(ar[3],ar[2],ar[4],pierre);
    for(let i=0;i<5;i++){const j=(i+1)%5;quad(av[i],ar[i],ar[j],av[j],pierre)}
    const vit=p.length/3;box(-1.5,h+1.02,2.446,.87,.88,.072,nuit);
    box(-1.5,h+1.02,2.511,.079,.88,.042,creme);vitrages.push([vit,p.length/3]);
    for(let k of [-1,1])box(centre+k*demiPortee,h+1.6,1.87,1.16,.13,1.62,tuile,0,-k*angle);
   }
   for(let k of [-1,1])vitre(k*(haut?2.49:3.09),1.61);
   if(haut)for(let k=-1;k<=1;k++)vitre(k*2.49,4.35);
   box(0,1.19,z+.06,1.66,2.38,.2,creme);box(0,1.1,z+.18,1.29,2.2,.15,volet);
   box(0,1.68,z+.27,.83,.63,.055,nuit);box(.43,1,z+.31,.13,.07,.07,'#efba54');
   box(0,.08,z+.45,1.85,.16,.75,'#ad9d86');
   if(!haut)for(let k of [-1,1])for(let i=0;i<4;i++)box(k*(1.7+i*.43),2.88,z+.05,.24,.24,.09,'#a75942',0,.785);
 }
}
const volant=new T.TorusGeometry(.24,.027,4,12);
function tracteur(){
 const rouge=['#c84328','#386c67','#df8726'][variante];
 box(0,.79,0,1.27,.45,2.88,'#393b3e');
 box(0,1.27,.7,1.28,.73,1.75,rouge);
 for(const k of [-1,1]){
  for(let j of [-1,1]){
   const r=j<0?.84:.49;
   rond(k*.92,r,j*1.04,r,.47,'#303038','x');rond(k*1.17,r,j*1.04,r*.56,.08,'#ead2a4','x');rond(k*1.22,r,j*1.04,r*.26,.08,rouge,'x');
  }
  box(k*.9,1.75,-1.03,.62,.12,1.6,rouge);
  rond(k*.49,1.45,1.61,.12,.12,creme,'z')
 }
 box(0,1.21,1.59,.66,.54,.07,nuit);
 for(let i=-2;i<=2;i++)box(i*.12,1.21,1.64,.04,.48,.04,pierre);
 rond(.38,2.06,1,.065,1.18,nuit);
 box(0,1.33,-1,.76,.18,.69,bois);box(0,1.6,-1.32,.8,.58,.13,bois);
 rond(0,1.52,-.32,.04,.47,nuit);forme(volant,0,1.76,-.32,1,1,1,nuit,1.1);box(0,1.76,-.32,.52,.032,.04,nuit)
}
function bassin(){
 box(0,.32,0,2.6,.64,1.32,'#958979');box(0,.65,0,2.35,.03,1.1,'#539096');
 for(let s of [-1,1]){box(s*1.26,.66,0,.18,.16,1.44,pierre);box(0,.66,s*.63,2.46,.16,.18,pierre)}
}
function fontaine(){
 bassin();box(0,1.02,-.88,.55,2.04,.55,[pierre,ardoise,creme][variante]);box(0,2.05,-.88,.76,.19,.76,creme);roche(0,2.28,-.88,.25,.25,.25,pierre);
 rond(0,1.33,-.43,.053,.51,bois,'z');rond(0,1,-.2,.022,.67,'#b3e1d8')
}
function lavoir(){
 rond(0,3.87,0,.112,7.06,'#943f2b','x');box(0,.12,0,6,.24,4,pierre);box(0,.25,0,5.25,.04,3.38,'#4e9295');
 for(let k of [-1,1]){
  for(let x of [-2.85,0,2.85])box(x,1.36,1.89*k,.19,2.72,.19,bois);
  box(0,2.676,1.89*k,6.51,.211,.21,bois);box(0,3.18,1.24*k,6.94,.16,2.84,['#ae5337',ardoise,'#934332'][variante],k*.5);
  box(0,.41,1.74*k,5.36,.18,.66,creme,-k*.36)
 }
}
function piece(t){section(t,()=>local(0,0,-10,0,()=>({
 'Café':cafe,'Clocher':clocher,'Chêne':()=>arbre(0,0,7),'Tracteur':tracteur,'Fontaine':fontaine,'Lavoir':lavoir
}[t]||(()=>maison(t)))()))}
// Pré d'élevage adossé à la ferme. Zéro nouvel objet Three.js dans la boucle de rendu.
function murBasalte(a,b,z){
 const n=Math.ceil((b-a)/1.07),pas=(b-a)/n;
 box((a+b)/2,.26,z,b-a,.65,.46,'#49464a');
 for(let i=0;i<n;i++){
  const x=a+(i+.5)*pas,h=.09+.07*(1+Math.sin(i*17+a));
  box(x,.57+h*.5,z,pas-.014,h,.52,['#77716b','#656364','#827869','#66646a'][i%4]);
  for(let j=0;j<2;j++){
   const l=x-pas*.45+j*.24,r=Math.min(b-.02,l+pas*.72+.1*Math.sin(i*15+j)),y=.065+.26*j;
   quad([l,y,z+.238],[r,y+.02,z+.238],[r-.06,y+.22,z+.238],[l+.04,y+.21,z+.238],['#645f5d','#59555a','#78716b'][(i+2*j)%3])
  }
 }
}
function salers(x,z,cap,broute,k){
 local(x,0,z,cap,()=>{
  const robe=k?'#984527':'#863a26',ombre='#572d23',museau='#c38d74',corne='#ffe4b9';
  forme(icos,0,1.02,0,1.13,.61,.58,robe);
  for(const a of [-1,1])for(const s of [-1,1]){
   const u=a*.63+s*.07;
   box(u,.5,s*.265,.17,.97,.16,ombre);box(u,.094,s*.265,.2,.19,.19,'#342c29')
  }
  forme(icos,.82,broute?.77:1.16,0,.49,.5,.42,robe,0,broute?-.58:.25);
  local(1.16,broute?.46:1.34,0,0,()=>{
   forme(icos,0,0,0,.34,.38,.32,robe);
   forme(icos,broute?.12:.29,-.23,0,.23,.17,.215,museau);
   for(const s of [-1,1]){
    box(.16,.047,.236*s,.084,.085,.064,'#221d1b');
    box(-.12,.08,.32*s,.14,.12,.23,ombre);
    box(-.04,.24,.346*s,.084,.088,.36,corne,s*-.34);
    box(-.04,.38,.534*s,.062,.22,.061,corne,s*.25)
   }
  });
  box(-1.03,.82,0,.071,.86,.075,ombre,0,-.17);
  forme(icos,-1.11,.36,0,.09,.16,.085,ombre)
 })
}
function preFerme(){
 // La clôture avant et le côté ouest appartiennent déjà à la cour.
 cloture(-29,-19,-27.8);
 for(let i=1;i<7;i++)box(-19,.52,-6.8-i*3,.14,1.14,.14,'#745242');
 for(const y of [.42,.87])box(-19,y,-18.8,.09,.094,18,'#996c47');
 for(const y of [.24,.57,.9])box(-19,y,-8.3,.105,.1,3,'#385754');
 box(-19.07,.57,-8.3,.06,.085,2.95,'#385754',-.22);
 salers(-24.6,-10.2,-.55,false,0);
 salers(-25.9,-15.8,2.35,true,1);
 for(let i=0;i<17;i++)pousse(-28+.49*i,-8.1-9*Math.sin(2.35*i)**2,i%2===0);
}
function potager(){
 for(let j=0;j<3;j++){
  const z=-8.05-j*.76;
  box(-14.65,.061,z,4.52,.17,.58,'#86593f');
  for(let i=0;i<7;i++){
   const x=-16.56+i*.635;
   forme(icos,x,.226,z,.3,.245,.28,['#6d853d','#97a545','#526a39'][j]);
   if(j===0&&i%2===0)forme(icos,x,.45,z,.109,.115,.118,'#e7743b')
  }
 }
}

function ferme(){
 section('Cour',()=>{
  cloture(-29,-19,-6.8);murBasalte(-19,-1.5,-6.8);cloture(3.5,26,-6.8);
  for(const x of [-29,26]){
   for(let i=0;i<=7;i++){
    const z=-6.8-3*i;
    if(i)box(x,.5,z,.15,1.12,.15,'#87563e');
    if(i<7)for(const y of [.42,.87])box(x,y,z-1.5,.093,.094,3,'#9b6949')
   }
  }
  const graineCour=seed;
  preFerme();potager();
  seed=graineCour;
  arbre(-5.3,-8.4,6.1+rand());
  for(let i=0;i<3;i++)for(let j=0;j<3-i;j++){
   const x=8.3+j*1.67+i*.83,y=.82+1.44*i;
   rond(x,y,-19.7,.83,1.64,'#dbad4e','z');rond(x,y,-18.865,.57,.04,'#ebc461','z')
  }
  local(7,0,-8,.1,bassin);
  for(let i=0;i<14;i++){
   const x=-9.2+rand()*.45,z=-19.2+i*.61;
   if(z<-16.6||z>-13.5){roche(x,.32,z,.48,.42,.49,'#687d3b');roche(x+.14,.7,z,.17,.19,.16,i%2?'#fabe4a':'#d96549')}
  }
  // La haie laisse les trois mètres de l'entrée libres, y compris le débattement du battant.
  for(let i=0;i<12;i++)roche(-19,.65,-25.1+i*1.22,1.04,.87+rand()*.57,1.13,i%2?'#768945':'#627f49');
 });
 section('Maison',()=>local(-13,0,-15,variante===2?1.77:1.48,()=>maison('Maison')));
 section('Grange',()=>local(1,0,-24.95,0,()=>maison('Grange')));
 section('Remise',()=>local(14,0,variante===2?-18:-14,-1.57,()=>maison('Remise')));
 section('Tracteur',()=>local(4.5+variante,0,-14,-.61,tracteur));
}
function hameau(){
 section('Place',()=>{dallage();
  for(let i=0;i<10;i++)box(6.42+i*.795,.072,-3.49,.77,.07,.29,'#e5d1aa');
  
  local(3.2,0,-8.7,0,fontaine);local(-2.2,0,-11,0,lavoir);
  arbre(2.45,-16.05,7.3);arbre(-4.81,-16.93,6.3);
  banc(.64,-7.55);massif(-2.01,-7.6,2.44);massif(4.52,-7.64,1.83);
  for(let i=0;i<8;i++){
   const x=-5+i*1.35;
   box(x,.025,-6.32,1.29,.033,.39,'#b7a283')
  }
  for(let k of [-1,1])for(let i=0;i<3;i++){
    box(k*11,.09,-14-i*1.24,5.4,.18,.93,'#896043');
    for(let j=-2;j<=2;j++)roche(k*11+j,.37,-14-i*1.24,.49,.42,.49,i%2?'#547445':'#8fa349')
  }
  for(const [a,b,z] of [[-16,-13.3,-7],[-10.6,-7,-7],[-6,-1.35,7],[1.35,3,7],[9,11.3,7],[16.8,22,7],[-29,-25.5,-6.2],[-22.4,-21.5,-6.2],[-18,-15.5,6.45],[-12.5,-11,6.45]]){
    const h=z<0?.54:.42;
    box((a+b)/2,h/2,z,b-a,h,.39,'#9b8772');box((a+b)/2,h+.058,z,b-a+.06,.116,.48,'#d7c6a7');
    const x=Math.abs(a+Math.round(-a/2)*2)>.4?a:b;
    box(x,.465,z,.5,.93,.49,'#b49d7d');box(x,.993,z,.58,.13,.58,creme);
  }
 });
 section('Maisons',()=>{
  for(const [j,x,k,t] of [[0,-24,-1,'Maison'],[1,-12,-1,'Bourg'],[3,21,-1,'Maison'],[4,-14,1,'Maison'],[5,0,1,'Bourg'],[6,14,1,'Grange']]){
    local(x,0,axe(x)+k*(11.2+rand()),(k>0?Math.PI:0)+rand()*.16-.08,()=>maison(t,j))
  }
 });
 section('Café',()=>local(10,0,-10.65,0,cafe));
 section('Clocher',()=>local(32,0,-11.55,-1.15,()=>{
    clocher();
    for(let i=0;i<2;i++)box(0,.072+i*.081,4.02-i*.42,3.55-i*.22,.144+i*.162,.42,i?'#c5b495':'#a89884');
  }));
  banc(32.8,-5.72);
  for(let x of [25.9,27.7,30.9,32.7]){
   rond(x,.32,-3.02,.105,.64,'#786f64');rond(x,.65,-3.02,.121,.09,'#c9b99b')
  }
 section('Jardins',()=>{
   for(let [x,z] of [[-14.65,-8.1],[-9,-8.1],[-2.92,6.45],[2.65,6.45],[18.1,-5.7],[24.1,-5.99]])massif(x,z,1.84);
   for(let x of [39.5,42.4,47.1])peuplier(x,-6.1-rand()*1.5,6.6+rand()*3.5);
   for(let x of [-31,-29,-27.5])peuplier(x,7+rand(),8+rand()*3);
   for(let x of [-26,-22,19,23])for(let i=0;i<4;i++)roche(x+i*.46-1,.55,-7.42,.51,.67,.54,i%2?'#71934e':'#547345')
 });
 for(let x of [-24,-12,10,21,-14,0,14]){
    let k=[-14,0,14].includes(x)?1:-1;
    for(let i=0;i<6;i++)roche(x-3.5+i*1.35,.86,axe(x)+k*17,1.3,1+rand()*.65,1.21,i%2?'#597547':'#819448');
  }
  for(let x of [-29,-21,23,29]){
   lointain(x,15,6+rand()*2,Math.abs(x)%3);
   for(let j=0;j<27;j++)rand()
 }
 murBasalte(22,39,6.2);
 for(let i=0;i<12;i++){
   const x=22+1.37*i;
   roche(x,.69,7.34,1.26,.72+rand()*.84,1.04,i%3?'#718448':'#4f744c')
 }
 for(const [x,k] of [[-19,-1],[6,1],[15,-1]]){
  const z=axe(x);
  for(let i=0;i<6;i++)roche(x+2.65,.58,z+k*(17+i*1.65),1,.89,1.25,'#628047');
 }
 for(const [x,k] of [[-24,-1],[-12,-1],[10,-1],[21,-1],[-14,1],[0,1],[14,1]]){
 }
}
// L'enseigne est tracée en géométrie, sans texture ni police.
function enseigne(){
 const glyphes=['111100100100111','010101111101101','111100110100100','111100110100111'];
 for(let i=0;i<4;i++)for(let j=0;j<15;j++)if(glyphes[i][j]==='1'){
   const x=(i*4.5+j%3-7.75)*.089,y=3.015+(2-Math.floor(j/3))*.087;
   quad([x,y,3.257],[x+.09,y,3.257],[x+.09,y+.09,3.257],[x,y+.09,3.257],creme)
 }
 box(.78,3.335,3.26,.14,.045,.02,creme,0,.62)
}
function cafe(){
 maison('Café');
 const vert=['#225d58','#25465b','#734030'][variante],rouge=['#bf4631','#337869','#b04427'][variante];
 box(0,1.58,3.07,7.88,3.16,.22,vert);box(0,3.05,3.20,7.94,.69,.1,vert);
 box(0,3.425,3.19,7.96,.07,.29,creme);enseigne();
 for(let i of [-1,0,1]){
  const vit=p.length/3,x=i*2.35,w=i?2.36:1.26;
  box(x,1.4,3.22,w+.13,2.4,.08,creme);box(x,1.4,3.29,w,2.29,.08,nuit);
  box(x,.49,3.37,w,.55,.04,vert);box(x,2,3.37,w,.072,.04,creme);
  if(i)box(x,1.63,3.414,.072,1.68,.038,creme);vitrages.push([vit,p.length/3]);
 }
 for(let k of [-1,1]){
   const x=k*2.36;
   // Les rayures se touchent. Garder les deux flancs extérieurs uniquement.
   const bande=(j,y,z,h,d,col,a=0)=>{
     // BoxGeometry de Three r128 range +X et -X avant les quatre faces restantes.
     const debut=j===4?0:j===-4?6:12;
     const g={attributes:cube.attributes,index:{
       count:j===4?30:36-debut,
       getX:i=>cube.index.getX(j===4 && i>=6?i+6:debut+i)
     }};
     forme(g,x+j*.346,y,z,.346,h,d,col,a);
   };
   for(let j=-4;j<=4;j++){
    const col=j%2?creme:rouge;
    bande(j,2.53,4.14,.065,1.92,col,.21);
    bande(j,2.235,5.07,.2,.08,col)
   }
   rond(x,.81,4.54,.48,.07,creme);box(x,.42,4.54,.09,.8,.09,vert);
   for(let s of [-1,1]){
     const X=x+s*.79;
     box(X,.46,4.54,.45,.065,.51,rouge);box(X+s*.205,.79,4.54,.05,.22,.52,rouge);
     for(let q of [-1,1])box(X+q*.17,.23,4.54,.046,.46,.39,vert);
     box(X+s*.2,.62,4.54,.04,.32,.045,vert)
   }
   rond(x,.92,4.54,.076,.15,rouge);roche(x,1.06,4.54,.13,.105,.12,'#e6ae34');
 }
 box(0,.085,3.43,1.58,.17,.72,pierre);
}
function clocher(){
 const ocre='#bf9370',s='#485369';
 box(0,3,-4.6,6.6,6,9.3,pierre);
 for(let k of [-1,1]){
  box(k*1.76,7.04,-4.6,4.24,.19,9.76,s,0,-k*.56);
  for(let i=0;i<3;i++)box(k*3.31,3,-1.7-i*2.72,.18,2.43,.68,nuit)
 }
 box(0,5.7,1,4.3,11.4,4.3,ocre);
 for(let y of [6.8,9.15,11.35])box(0,y,1,4.68,.22,4.68,creme);
 for(let k=0;k<4;k++)local(0,0,1,k*Math.PI/2,()=>{
   for(let a of [-1,1]){
    box(a*1.91,5.66,2.16,.36,11.32,.19,pierre);
    box(a*.53,10.06,2.18,.63,1.32,.14,nuit);rond(a*.53,10.72,2.18,.315,.14,nuit,'z')
   }
   rond(0,8,2.19,.89,.16,s,'z');rond(0,8,2.29,.77,.07,creme,'z');
   box(.2,8.18,2.355,.068,.59,.04,nuit,0,-.8);box(-.17,8.11,2.355,.071,.45,.04,nuit,0,.97);
   tri([-2.47,11.51,2.47],[2.47,11.51,2.47],[0,17.4,0],s)
 });
 box(0,1.43,3.21,2.25,2.86,.24,bois);rond(0,2.83,3.195,1.12,.24,bois,'z');
 box(0,1.93,3.349,.06,3.85,.055,nuit);
 for(let k of [-1,1]){
  box(k*1.27,1.4,3.246,.28,2.8,.26,creme);
  for(let y of [.61,2.42])box(k*.73,y,3.36,.74,.088,.05,nuit);
 }
 for(let i=0;i<11;i++){
  const t=(i+.5)*Math.PI/11;
  box(1.27*Math.cos(t),2.8+1.27*Math.sin(t),3.24,.27,.325,.28,creme,0,t)
 }
 box(0,17.68,1,.112,1.31,.112,bois);box(0,17.91,1,.81,.11,.11,bois)
}
function massif(x,z,L){
 box(x,.18,z,L,.36,.53,'#9b6445');
 for(let i=0;i<L*3;i++){
  const u=x-L/2+.18+i*.33;
  roche(u,.47,z,.3,.22,.31,'#446738');
  for(let j=0;j<3;j++){
   const X=u+rand()*.31-.15,Y=.59+rand()*.17,Z=z+rand()*.35-.17;
   const co=['#ffe9a4','#d44029','#f68755'][Math.floor(rand()*3)];
   tri([X-.105,Y-.08,Z],[X+.105,Y-.08,Z],[X,Y+.09,Z],co);
   tri([X,Y-.07,Z-.085],[X,Y-.07,Z+.11],[X,Y+.093,Z],co)
  }
 }
}
function banc(x,z){
 for(let q of [-1,1])box(x+q*.76,.235,z,.13,.47,.51,ardoise);
 box(x,.49,z,2.06,.1,.49,bois);box(x,.81,z-.21,2.06,.28,.09,bois);
 for(let q of [-1,1])box(x+q*.76,.65,z-.21,.06,.36,.09,ardoise)
}
function peuplier(x,z,h){
 box(x,h*.24,z,.34,h*.48,.32,bois);
 const old=seed;
 for(let i=0;i<5;i++)bouquet(x+.18*Math.sin(i),h*(.34+i*.133),z,1.53-i*.197,h*.205,1.29-i*.135,tons[1],8,true,i);
 seed=old;for(let i=0;i<8;i++)rand()
}

// L'enduit et les tuiles restent des aplats dans le maillage commun.
function patine(w,z,h,pente,tuile,mur,v,estCafe){
 const old=seed;seed=347+v*501+Math.floor(w*61+h*82);
 const brique=['#aa6846','#77685e','#bb845c'][v];
 for(const k of [-1,1]){
  const X=(w*.5+.016)*k;
  function pierreVue(u,y,l,a,co){
   const pts=[[u,y],[u+l,y+.013],[u+l-.041,y+a],[u+.023,y+a-.009]].map(([U,Y])=>[X,Y,U]);
   if(k===1)pts.reverse();quad(...pts,co)
  }
  for(const [u,y] of [[-z+.45,.49],[z-1.15,.59],[-z+.63,h-.78],[z-1.37,h-.99],[-.69,h+.48]]){
   for(let j=0;j<3;j++){
    const l=.29+rand()*.21;
    pierreVue(u+(j===2?.24:j*.5),y+(j===2?.21:0),l,.175,j===1?brique:'#92775d')
   }
  }
  // Rangées discontinues, alignées avec les pans du toit.
  const teinte=tuile===ardoise?'#394657':'#97472e';
  const pnt=(x,t)=>[x,h+(z-t)*pente+.085*Math.hypot(1,pente)+.014,k*t];
  for(let i=0;i<5;i++){
   const x=-w/2+.24+rand()*(w-1.45),t=.56+Math.floor(rand()*5)*.49;
   for(let j=0;j<2+(i%2);j++){
    const xx=x+j*.395,pts=[pnt(xx,t),pnt(xx+.34,t),pnt(xx+.34,t+.18),pnt(xx,t+.19)];
    if(k===1)pts.reverse();quad(...pts,teinte)
   }
  }
 }
 if(estCafe){
   // Emblème de vélo peint sur le pignon aveugle.
   const bleu='#356963',X=-w/2-.039;
   const pt=(u,y)=>[X,y,u];
   function trait(u,y,U,Y,r,col){
    const L=Math.hypot(U-u,Y-y),a=(Y-y)*r/L,b=(u-U)*r/L;
    quad(pt(u-a,y-b),pt(U-a,Y-b),pt(U+a,Y+b),pt(u+a,y+b),col)
   }
   for(let k of [-1,1])for(let i=0;i<18;i++){
    const a=2*Math.PI*i/18,b=a+Math.PI/9;
    trait(k*.89+.58*Math.cos(a),3.57+.58*Math.sin(a),k*.89+.58*Math.cos(b),3.57+.58*Math.sin(b),.044,bleu)
   }
   for(const [x,y,a,b] of [[-.89,0,-.17,0],[-.89,0,-.42,.74],[-.42,.74,.5,.74],[.5,.74,-.17,0],[-.17,0,-.51,1.02],[.89,0,.4,1.02],[.4,1.02,.82,1.02],[-.73,1.02,-.31,1.02]])trait(x,y+3.57,a,b+3.57,.055,'#a4472f');
 }
 seed=old
}
function dallage(){
 const old=seed;seed=8213;
 for(let i=0;i<9;i++){
   const x=-5.66+i*1.27,z=-5.91+rand()*.18;
   for(let j=0;j<4;j++){
    const u=x+j*.242,w=.2+rand()*.025,a=z+rand()*.04;
    quad([u,.021,a],[u,.021,a+.21],[u+w,.021,a+.199],[u+w,.021,a],j%2?'#b49a73':'#cfb996')
   }
 }
 for(let i=0;i<16;i++){
  const x=6.1+rand()*7.45,z=-4.87+rand()*.98;
  quad([x,.061,z],[x+.07,.061,z+.11],[x+.32,.061,z+.1],[x+.38,.061,z],i%3?'#b49e78':'#dcc19c')
 }
 seed=old
}
// Le lot optionnel est ajouté en dernier pour comparer exactement la même scène.
function instantane(){
 const peau='#b87752',veste='#d75229',bleu='#243853',ocre='#b76532',os='#f8eaca';
 const ovale=(x,y,z,w,h,d,col)=>forme(icos,x,y,z,w,h,d,col);
 // Une cycliste en pause, sur la chaise de gauche, face à la table.
 local(10-2.36-.79,0,-10.65+4.54,0,()=>{
  ovale(.012,.591,0,.203,.127,.201,bleu);
  boisEntre([.015,.599,0],[.102,1.043,0],.148,.201,veste,8);
  boisEntre([.102,1.041,0],[.127,1.143,0],.18,.065,os,7);
  ovale(.164,1.224,0,.14,.179,.137,peau);
  ovale(.129,1.302,0,.162,.13,.159,'#4a302c');
  ovale(-.021,1.303,0,.082,.088,.087,'#4a302c');
  ovale(.153,1.349,0,.169,.108,.166,bleu);
  ovale(.302,1.332,0,.137,.018,.137,bleu);
  ovale(.28,1.245,0,.033,.039,.116,nuit);
  for(const k of [-1,1]){
    const z=k*.115;
    boisEntre([.015,.565,z],[.333,.512,z],.086,.072,bleu);
    boisEntre([.333,.512,z],[.285,.148,z],.064,.044,peau);
    ovale(.337,.119,z,.141,.064,.071,os);
    const ep=[.075,1.003,k*.173],mil=[.221,.855,k*.212],fin=[.412,.886,k*.174];
    boisEntre(ep,mil,.079,.059,veste);boisEntre(mil,fin,.051,.035,peau);
    ovale(...fin,.066,.044,.039,peau)
  }
  rond(.55,.905,.144,.069,.119,os);rond(.55,.968,.144,.055,.009,bois)
 });
 // Chat assis sur le banc. Pieds posés sur le dessus de l'assise.
 local(.053,.54,-7.47,-.5,()=>{
  ovale(0,.141,0,.137,.185,.126,ocre);
  ovale(0,.2,.073,.082,.143,.078,os);
  ovale(0,.354,.058,.132,.113,.113,ocre);
  for(let k of [-1,1]){
   const x=k*.082;
   tri([x-.05,.414,.075],[x+.05,.414,.075],[x*1.27,.516,.04],ocre);
   ovale(x*.72,.025,.113,.04,.031,.053,os)
  }
  boisEntre([-.03,.082,0],[-.29,.032,.051],.04,.028,ocre);
  boisEntre([-.29,.032,.051],[-.377,.042,.163],.028,.018,ocre)
 })
}

 const atlas=typeof document==='undefined'?null:document.createElement('canvas');
 if(atlas){atlas.width=1024;atlas.height=512}
 const pinceau=atlas&&atlas.getContext('2d');
 if(pinceau){pinceau.fillStyle='#000';pinceau.fillRect(0,0,1024,512)}
 
 const {lots,dedans}=parcellesTilleuls(Z);
 const objs=PLAN.objets;
 for(let i=objs.length-1;i>=0;i--){
  const q=objs[i];
  if(q.o==='bord_vide'){
   const v=Z.voies[q.k];
   for(let s=q.s0;s<=q.s1;s+=2){const a=Z.enVoie(v,s,q.sg*(v.l/2+.8));if(a&&dedans(a.x,a.z,0)){let debut=q.s0;const morceaux=[];for(let u=q.s0;u<=q.s1;u+=.5){const r=Z.enVoie(v,u,q.sg*(v.l/2+.8));if(r&&dedans(r.x,r.z,0)){if(u-debut>2)morceaux.push({...q,s0:debut,s1:u});debut=u+.5}}if(q.s1-debut>2)morceaux.push({...q,s0:debut,s1:q.s1});objs.splice(i,1,...morceaux);break}}
  }else if(['puys_arbre','puys_talus','puys_pre','piquet','pokemon'].includes(q.o)&&dedans(q.x,q.z,q.o==='puys_pre'?27:3))objs.splice(i,1);
 }
 const materiau=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
 materiau.onBeforeCompile=shader=>{
  shader.vertexShader='attribute float aVitre;\n'+shader.vertexShader.replace('#include <color_vertex>', '#include <color_vertex>\nfloat d18=length((modelViewMatrix*vec4(position,1.)).xyz); vColor.rgb=mix(vColor.rgb,vec3(.39,.425,.413),smoothstep(27.,79.,d18)*aVitre); vColor.rgb=mix(vColor.rgb,vec3(.59,.575,.5),smoothstep(60.,235.,d18)*.68);');
 };
 const stats=window.etape18={lots:[],vie(oui){const h=this.lots[1];h.mesh.geometry.setDrawRange(0,h.n-(oui?0:h.extra))}};
 for(const l of lots){
  vitrages.length=0;mode=l.village?'Hameau':'Ferme';seed=983;variante=0;axe=()=>0;p=[];c=[];feuilles=[];M=new T.Matrix4();unit={};
  if(l.village)hameau();else ferme();
  // Talus discontinus et touffes en dehors des passages.
  const ranges=l.village?[[1,-31,-17],[1,-6,-2],[1,1.8,3.2],[1,9.3,10.6],[1,18,23],[-1,-32,-26],[-1,-16,-14],[-1,23,26]]:[[-1,-27,-3],[-1,5,21]];
  for(const [k,a,b] of ranges){
   for(let x=a;x<b;x+=.46+.38*rand()){
    const z=k*(3.92+rand()*1.14);
    pousse(x,z,true);pousse(x+.23,z+.13,false);
    if(rand()<.52)bouquet(x,.26,k*5.56,.73,.32+rand()*.31,.57,tons[1],9,true,x)
   }
  }
  const fin=p.length;
  // Peinture dans l'atlas XZ du terrain. Le vert garde les ombres, le rouge les chemins.
  if(pinceau){
   const ctx=pinceau,[ox,oz]=l.pt(0,0),[xx,xz]=l.pt(1,0),[zx,zz]=l.pt(0,1);
   ctx.setTransform(4*(xx-ox),4*(xz-oz),4*(zx-ox),4*(zz-oz),4*(ox-8),4*(oz-8));
   function poly(pts,color='#ff0000'){
    ctx.fillStyle=color;ctx.beginPath();
    for(const [x,z] of pts)ctx.lineTo(x,z);
    ctx.closePath();ctx.fill()
   }
   function chemin(x,k,w,fin,decalage){
    const cotes=[[],[]];
    for(let i=0;i<=24;i++){
     const t=i/24,d=1.48+(fin-1.48)*t;
     const centre=x+decalage*Math.pow(1-t,2)+.18*Math.sin(t*5+x)*Math.sin(t*3.14);
     const r=w*.5+(w<2?.21:.73)*Math.pow(1-t,6)+.19*Math.pow(t,3);
     for(const j of [0,1])cotes[j].push([centre+(j?1:-1)*(r+.086*Math.sin(i*1.41+x+j)),k*d])
    }
    poly(cotes[0].concat(cotes[1].reverse()))
   }
   if(l.village){
    poly([[-6.3,-4.3],[-5.7,-2.8],[-1,-2.5],[6,-2.32],[13,-2.5],[15,-4.7],[13.2,-8.7],[6.5,-8.6],[5.3,-13.6],[-5.8,-13.2]]);
    for(const [x,k,w,d,dx] of [[-19,-1,3.35,27,-.88],[6,1,3.25,27,.56],[15,-1,3.1,27,.38],[-9,1,2.4,12,1],[-24,-1,1.35,9.5,.36],[-12,-1,1.42,9.5,-.4],[21,-1,1.55,9,.54],[-14,1,1.34,9.5,.27],[0,1,1.5,9,-.6],[14,1,4.05,9,.13],[29,-1,3.44,11,1]])if(x!==29)chemin(x,k,w,d,dx);
    poly([[24,-10],[24.4,-5.1],[25.6,-2.16],[33.5,-2.16],[35.4,-4.8],[34,-10.9],[25,-11.6]],"#0000ff");
    ctx.save();ctx.clip();
    for(let i=0;i<11;i++){
      const x=24.2+i*.93;
      poly([[x,-2.27],[x+.88,-2.27],[x+.88,-2.69],[x,-2.69]],'#ff008c');
    }
    for(let i=0;i<9;i++){
     const x=24.8+i*1.08;poly([[x,-5.7],[x+.99,-5.7],[x+.99,-5.99],[x,-5.99]],'#ff00b8')
    }
    ctx.restore();
    poly([[-5.4,-3.9],[-4.7,-1.62],[12.1,-1.62],[13.4,-4.9]]);
    for(let i=0;i<10;i++)poly([[6+i*.795,-3.3],[6.74+i*.795,-3.3],[6.74+i*.795,-3.6],[6+i*.795,-3.6]],'#de0000')
   }else{
    poly([[-10.6,-19.6],[-5,-21.4],[7,-21.9],[10.5,-19.2],[12.4,-14.5],[10.8,-8.4],[6,-7.2],[2,-6.7],[-2,-6.5],[-8,-7.9],[-10.9,-12.1]]);
    // Sentier qui rejoint la barrière de la pâture depuis la cour.
    poly([[-19,-7.91],[-16.9,-7.25],[-12,-7.21],[-8.3,-7.7],[-5.7,-8.7],[-6.3,-9.6],[-9,-8.39],[-12,-7.69],[-16.9,-7.69],[-19,-8.61]]);
    chemin(1,-1,3.24,10,-.86)
   }
   if(PARAMS.get('ombres18')!=='0'){

    // Rassembler les triangles en vert avant la fusion avec les accès peints en rouge.
    const feuille=document.createElement('canvas');feuille.width=atlas.width;feuille.height=atlas.height;
    const masque=feuille.getContext('2d',{willReadFrequently:true});
    masque.setTransform(ctx.getTransform());
        masque.fillStyle='#00ff00';
    for(let i=0;i<fin;i+=9){
     if(Math.max(p[i+1],p[i+4],p[i+7])<.17)continue;
     masque.beginPath();
     for(let j=i;j<i+9;j+=3)masque.lineTo(p[j]-p[j+1]*l.lx/l.ly,p[j+2]-p[j+1]*l.lz/l.ly);
     masque.closePath();masque.fill()
    }

    ctx.save();ctx.resetTransform();ctx.globalCompositeOperation='lighten';
    ctx.drawImage(feuille,0,0);ctx.restore();
     ctx.globalCompositeOperation='source-over'
   }
  }
  if(l.village)instantane();
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.computeVertexNormals();
  const normales=g.attributes.normal.array,vert=new Uint8Array(p.length/3);
  for(const [a,b] of feuilles)vert.fill(1,a,b);
  for(let i=0;i<p.length;i+=3){
    const x=p[i],z=p[i+2],h=p[i+1],[X,Z0]=l.pt(x,z);
    p[i]=X;p[i+1]=l.y(x)+h+.012;p[i+2]=Z0;
    const nx=normales[i],ny=normales[i+1],nz=normales[i+2];
    const ombre=!vert[i/3]&&ny*l.ly+nx*l.lx+nz*l.lz<.05;
    c[i]*=ombre?.71:1;c[i+1]*=ombre?.76:.985;c[i+2]*=ombre?.85:.95;
  }
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));
  g.setAttribute('color',new T.Float32BufferAttribute(c,3));
  const verres=new Uint8Array(p.length/3);
  for(const [a,b] of vitrages)verres.fill(1,a,b);
  g.setAttribute('aVitre',new T.BufferAttribute(verres,1));
  g.deleteAttribute('normal');g.computeBoundingSphere();
  const m=new T.Mesh(g,materiau);m.name='18 '+mode;scene.add(m);voirLoin(m,0,288/LOIN_K);
  stats.lots.push({mesh:m,n:p.length/3,extra:(p.length-fin)/3});
 }
 if(atlas){const tex=new T.CanvasTexture(atlas);tex.flipY=false;CUIT_U.uChemins18.value=tex;stats.atlas=atlas}
 stats.vie(PARAMS.get('vie')!=='0')
}
