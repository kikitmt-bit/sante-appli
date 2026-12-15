// Bulle · 19P.2 · Décors originaux des prés, du village et du balcon.
// Une seule fonction globale. F est déjà posée par l'appelant : avant vers +Z, sol à y = 0, mètres.
// Chaque facette choisit entre deux teintes franches selon le soleil du monde, jamais un dégradé.
function decor19P2(F,type,variante){
 const V=Math.max(0,Math.floor(variante)||0),HAUT=[0,1,0],PI=Math.PI
 // Le soleil du monde (celui de la coloration des secteurs, un peu relevé), vu dans le repère de l'objet.
 const S=[-.64*F.cs-.43*F.sn,.64,-.64*F.sn+.43*F.cs]
 const duo=(clair,ombre)=>[hex(clair),hex(ombre)]
 const moins=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],entre=(a,b,k)=>[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k,a[2]+(b[2]-a[2])*k]
 const centre=l=>[0,1,2].map(k=>l.reduce((t,p)=>t+p[k],0)/l.length)
 function normale(l,dehors){ // Newell, tournée vers l'extérieur
  const n=[0,0,0]
  l.forEach((a,i)=>{const b=l[(i+1)%l.length];n[0]+=(a[1]-b[1])*(a[2]+b[2]);n[1]+=(a[2]-b[2])*(a[0]+b[0]);n[2]+=(a[0]-b[0])*(a[1]+b[1])})
  const d=Math.hypot(...n)||1,s=n[0]*dehors[0]+n[1]*dehors[1]+n[2]*dehors[2]<0?-1:1
  return n.map(x=>x*s/d)
 }
 const ombre=n=>n[0]*S[0]+n[1]*S[1]+n[2]*S[2]>0?0:1
 const eventail=(l,c)=>{for(let i=1;i<l.length-1;i++)F.tri(l[0],l[i],l[i+1],c,HAUT)}
 const face=(l,ton,dehors)=>eventail(l,ton[ombre(normale(l,dehors))])
 // Une peau tendue sur des anneaux. ton : deux teintes, ou une fonction du numéro de facette.
 // tache(p) > 0 peint l'autre matière ; le contour est coupé net dans les facettes, sans texture.
 function peau(anneaux,ton,{debut,fin,tache,autre}={}){
  const T=typeof ton==='function'?ton:()=>ton
  for(let i=1;i<anneaux.length;i++){
   const A=anneaux[i-1],B=anneaux[i],axe=centre([centre(A),centre(B)]),n=A.length
   for(let j=0;j<n;j++){
    const q=[A[j],A[(j+1)%n],B[(j+1)%n],B[j]],k=ombre(normale(q,moins(centre(q),axe))),fond=T(j,i)[k]
    if(!tache){eventail(q,fond);continue}
    const f=q.map(tache),dedans=f.filter(x=>x>0).length
    if(!dedans||dedans===4){eventail(q,dedans?autre[k]:fond);continue}
    const un=[],deux=[],croix=dedans===2&&f[0]>0===f[2]>0 // deux coins opposés : deux pointes séparées
    for(let c=0;c<4;c++){
     const d=(c+1)%4;(f[c]>0?un:deux).push(q[c])
     if(f[c]>0!==f[d]>0){const p=entre(q[c],q[d],f[c]/(f[c]-f[d]));un.push(p);deux.push(p)}
    }
    if(croix){const c=f[0]>0?0:1;for(const l of [[c,c+1,c+3],[c+2,c+3,c+1]])eventail(l.map((i,n)=>n?entre(q[l[0]%4],q[i%4],f[l[0]%4]/(f[l[0]%4]-f[i%4])):q[i%4]),autre[k])}
    else eventail(un,autre[k])
    eventail(deux,fond)
   }
  }
  if(debut)face(anneaux[0],T(-1,0),moins(centre(anneaux[0]),centre(anneaux[1])))
  if(fin)face(anneaux.at(-1),T(-1,anneaux.length),moins(centre(anneaux.at(-1)),centre(anneaux.at(-2))))
 }
 // Repère articulé : origine, cap (autour de Y) et tangage (vers le bas), pour une tête ou un objet penché.
 function repere(o,cap,tangage){
  const c=Math.cos(cap),s=Math.sin(cap),C=Math.cos(tangage),D=Math.sin(tangage)
  return (x,y,z)=>{const Y=y*C-z*D,Z=y*D+z*C;return [o[0]+x*c+Z*s,o[1]+Y,o[2]-x*s+Z*c]}
 }
 const carre=(p,a,b)=>[[p[0]-a,p[1],p[2]-b],[p[0]+a,p[1],p[2]-b],[p[0]+a,p[1],p[2]+b],[p[0]-a,p[1],p[2]+b]]
 const rond=(p,a,b,n,phase=0)=>Array.from({length:n},(_,i)=>{const t=(i+phase)/n*2*PI;return [p[0]+a*Math.cos(t),p[1],p[2]+b*Math.sin(t)]})

 // ---------------------------------------------------------------- les prés
 const BLANC=duo('#fff3d9','#b4b1c8'),ROSE=duo('#eaa596','#a8717f'),CORNE=duo('#ecdcb0','#91877c'),SABOT=duo('#4a4150','#2e2b3c')
 function vache(){
  const broute=V%2===1,robe=(V>>1)%4,m=(V>>3)%2?-1:1
  const POIL=[duo('#a8502f','#6b3237'),duo('#454a63','#252a42'),duo('#d0903f','#8a5739'),duo('#8a4230','#54293a')][robe]
  // Les robes : des taches rondes posées sur le corps [x, y, z, rayons], contour un peu ondulé.
  const T=[
   [[0,1.2,.78,.8,.55,.46],[.45,1.12,-.2,.42,.36,.33],[-.45,1.02,-.42,.4,.42,.5],[.2,1.3,-1,.5,.5,.2]],
   [[0,1.25,.8,.8,.75,.36],[.1,1.35,-.12,.7,.5,.34],[-.4,.95,-.8,.4,.4,.3],[.4,.85,.22,.3,.2,.2]],
   [[0,1.05,.82,.8,.8,.5],[0,1.15,-.62,.8,.62,.62]],
   [[.45,1,-.15,.34,.33,.95],[-.45,1,-.1,.34,.33,.9]]][robe]
  const tache=([x,y,z])=>Math.max(...T.map(([a,b,c,d,e,f])=>1-((x*m-a)/d)**2-((y-b)/e)**2-((z-c)/f)**2))+.1*Math.sin(9*z+5*y+4*x)
  const anneau=(z,w,yt,yb,a=.62)=>{const H=yt-yb
   return [[0,yt,z],[a*w,yt-.04,z],[w,yt-.34*H,z],[.84*w,yb+.17*H,z],[0,yb,z],[-.84*w,yb+.17*H,z],[-w,yt-.34*H,z],[-a*w,yt-.04,z]]}
  peau([anneau(-1.02,.23,1.33,.86,.7),anneau(-.83,.34,1.39,.7,.7),anneau(-.46,.42,1.41,.6,.86),anneau(-.04,.46,1.35,.5),anneau(.38,.43,1.36,.52),anneau(.7,.35,1.42,.6,.5),anneau(.95,.22,1.32,.74,.5)],BLANC,{debut:true,tache,autre:POIL})
  // Les pattes : cuisse, canon, sabot qui descend sous le sol pour les pentes.
  for(const c of [-1,1]){
   const av=c*m>0?.1:-.05
   peau([carre([c*.2,.9,.62],.085,.15),carre([c*.235,.36,.65+av*.5],.07,.085),carre([c*.235,.1,.63+av],.06,.066)],BLANC,{tache,autre:POIL})
   peau([carre([c*.235,.1,.63+av],.074,.085),carre([c*.235,-.25,.64+av],.084,.1)],SABOT)
   peau([carre([c*.2,1.06,-.72],.085,.21),carre([c*.235,.42,-.9-av*.4],.07,.095),carre([c*.23,.1,-.8-av],.058,.066)],robe===3?POIL:BLANC,{tache,autre:POIL})
   peau([carre([c*.23,.1,-.8-av],.074,.085),carre([c*.23,-.25,-.79-av],.084,.1)],SABOT)
  }
  peau([rond([0,.6,-.4],.23,.24,5),rond([0,.4,-.4],.13,.14,5)],ROSE,{fin:true})
  // La queue, qui chasse une mouche une fois sur deux.
  {const q=(robe%2?.34:.05)*m,c=[q,.6,-1.12]
   peau([rond([0,1.34,-1],.05,.05,3),rond(c,.028,.028,3)],BLANC)
   peau([rond(c,.05,.05,3),rond([q*1.12,.42,-1.12],.075,.075,3),rond([q*1.2,.24,-1.1],.012,.012,3)],POIL)}
  // L'encolure, presque dans le prolongement du dos, puis la tête dans son propre repère.
  const cap=(broute?.25:-1)*m,n=broute?1.14:.62
  const [a,b,c]=broute?[[0,1.02,.66],[.03*m,.82,1.16],[.06*m,.46,1.42]]:[[0,1.03,.66],[-.03*m,1.22,1.1],[-.1*m,1.43,1.33]]
  const tour=(p,w,h,t)=>Array.from({length:6},(_,i)=>{const u=(i+.5)/6*2*PI,y=h*Math.sin(u);return [p[0]+w*Math.cos(u),p[1]+y*Math.cos(t),p[2]-y*Math.sin(t)]})
  peau([tour(a,.29,.4,broute?-.45:.3),tour(b,.185,.31,broute?-.9:.5),tour(c,.14,.2,broute?-1.2:.7)],robe===3?BLANC:POIL)
  const R=repere(c,cap,n),t=(z,w,h,y=0)=>[[-.5*w,y+h/2,z],[.5*w,y+h/2,z],[w,y+.12*h,z],[.6*w,y-h/2,z],[-.6*w,y-h/2,z],[-w,y+.12*h,z]].map(p=>R(...p))
  // Une liste blanche sur le chanfrein, les joues de la couleur de la robe, un large mufle rose.
  const joue=robe===3?BLANC:POIL
  peau([t(-.1,.1,.2,.04),t(.05,.165,.31,.02),t(.24,.16,.3),t(.44,.112,.21,-.03)],(j,i)=>j===0&&robe!==3||i>2?BLANC:joue,{debut:true})
  peau([t(.44,.125,.22,-.035),t(.6,.112,.17,-.045)],ROSE,{fin:true})
  for(const s of [-1,1]){
   const o=(x,y,z)=>R(s*x,y,z)
   F.quad(o(.166,.085,.17),o(.172,.02,.215),o(.16,.075,.265),o(.142,.12,.22),SABOT[1],HAUT)
   F.tri(o(.03,-.005,.614),o(.078,0,.614),o(.062,-.05,.614),SABOT[1],HAUT)
   // L'oreille et sa boucle jaune.
   const e=[o(.13,.11,.0),o(.3,.14,-.02),o(.44,.03,-.01),o(.3,.0,.01)]
   F.tri(e[0],e[1],e[2],(robe===3?POIL:joue)[0],HAUT);F.tri(e[0],e[2],e[3],(robe===3?POIL:joue)[1],HAUT)
   F.quad(o(.29,.08,.02),o(.37,.07,.02),o(.37,-.02,.03),o(.29,-.02,.03),hex('#ffd23f'),HAUT)
   const g=[[.07,.15,-.03,.05],[.23,.2,-.02,.038],[.29,.36,.05,.004]].map(([x,y,z,r])=>rond(o(x,y,z),r,r,3))
   peau(g,CORNE)
  }
 }

 // L'eau : un fond franc, un reflet de ciel, de l'écume.
 const EAU=hex('#4a86a8'),REFLET=hex('#a5d3d8'),ECUME=hex('#f4f7e8')
 const ovale=(y,a,b)=>Array.from({length:10},(_,i)=>{const t=(i+.5)/10*2*PI,c=Math.cos(t),s=Math.sin(t);return [b*Math.sign(c)*Math.abs(c)**.75,y,a*Math.sign(s)*Math.abs(s)**.75]})
 function nappe(l,y){ // surface d'eau et deux reflets en biais
  const c=centre(l);eventail(l,EAU)
  for(const [a,b,w] of [[.15,.75,.1],[-.5,.1,.06]]){const p=(u,v)=>[c[0]+u,y+.02,c[2]+v]
   F.quad(p(-.16,a-w),p(.14,a+.1-w),p(.14,a+.1+w),p(-.16,a+w),REFLET,HAUT)}
 }
 function filet(a,b,w,tombe){ // un jet d'eau en ruban plié, vu de partout
  const pts=[0,.34,.7,1].map(t=>{const p=entre(a,b,t);p[1]=a[1]+(b[1]-a[1])*t*t*(tombe||1)+(b[1]-a[1])*(1-(tombe||1))*t;return p})
  const dx=b[2]-a[2],dz=a[0]-b[0],d=Math.hypot(dx,dz)||1,u=[dx/d*w,dz/d*w]
  for(let i=0;i<3;i++){const p=pts[i],q=pts[i+1],k=1+i*.25,l=1+(i+1)*.25
   F.quad([p[0]-u[0]*k,p[1],p[2]-u[1]*k],[p[0]+u[0]*k,p[1],p[2]+u[1]*k],[q[0]+u[0]*l,q[1],q[2]+u[1]*l],[q[0]-u[0]*l,q[1],q[2]-u[1]*l],i%2?REFLET:ECUME,HAUT)}
 }
 function abreuvoir(){
  const pierre=V%2===1
  const BOIS=duo('#a5714a','#5c4145'),ZINC=duo('#b9c3c4','#66718a')
  if(!pierre){
   // La vieille baignoire à pieds, finie au pré.
   const EMAIL=(V>>1)%2?duo('#7db3a8','#476b80'):duo('#fff7e6','#b7b6cd'),BORD=duo('#fffaf0','#c9c8da')
   peau([ovale(.15,.52,.2),ovale(.3,.72,.31),ovale(.62,.84,.37)],EMAIL,{debut:true})
   peau([ovale(.6,.9,.43),ovale(.68,.9,.43)],BORD)
   const e=ovale(.68,.9,.43),i=ovale(.68,.79,.32),f=ovale(.55,.78,.31)
   for(let k=0;k<10;k++){const l=(k+1)%10;F.quad(e[k],e[l],i[l],i[k],BORD[0],HAUT);face([i[k],i[l],f[l],f[k]],BORD,moins([0,.6,0],centre([i[k],i[l]])))}
   nappe(f,.55)
   for(const x of [-1,1])for(const z of [-1,1])peau([carre([x*.22,.26,z*.5],.05,.06),carre([x*.3,-.22,z*.56],.06,.07)],duo('#6f6672','#3c384b'))
  }else{
   // L'auge taillée dans un seul bloc.
   const P=duo('#b9b1a6','#6d6a80'),Q=duo('#e4d8b8','#9a93a2'),MOUSSE=duo('#8ba64b','#4a6f62'),b=(y,a,c)=>carre([0,y,0],c,a)
   const mousse=([x,y,z])=>.26-y+.16*Math.sin(5*z+V)+.1*x
   peau([b(-.4,.96,.37),b(0,.97,.38),b(.5,1.02,.42)],P,{tache:mousse,autre:MOUSSE})
   peau([b(.5,1.07,.47),b(.62,1.07,.47)],Q)
   const e=b(.62,1.07,.47),i=b(.62,.88,.29),f=b(.48,.87,.28)
   for(let k=0;k<4;k++){const l=(k+1)%4;F.quad(e[k],e[l],i[l],i[k],Q[0],HAUT);face([i[k],i[l],f[l],f[k]],P,moins([0,.5,0],centre([i[k],i[l]])))}
   nappe(f,.48)
  }
  // Le piquet et son tuyau, toujours en bout, à l'opposé de l'avant.
  const z=pierre?-1.25:-1.12
  peau([carre([0,-.35,z],.09,.09),carre([0,1.22,z],.08,.08),carre([0,1.34,z],.03,.03)],BOIS,{fin:true})
  peau([rond([.03,1.0,z+.06],.035,.035,3),rond([.02,1.1,z+.3],.035,.035,3),rond([0,1.0,z+.46],.035,.035,3)],ZINC)
  const bas=pierre?.5:.57;filet([0,1,z+.46],[0,bas,z+.6],.035)
  F.rond(0,bas+.015,z+.62,.13,.15,ECUME,5)
 }

 // ---------------------------------------------------------------- le village
 const PIERRE=duo('#cdc5b6','#7f7a93'),MARGELLE=duo('#eee4cd','#a9a1b0'),FONTE=duo('#3f5a58','#26384a'),FER=duo('#5a5f74','#343850')
 const BOISC=duo('#b87f4f','#6d4a48'),FEUILLE=duo('#7fa04a','#3c6650')
 const pave=(x,y,z,a,h,b,ton,haut)=>{peau([carre([x,y,z],a,b),carre([x,y+h,z],a,b)],ton);eventail(carre([x,y+h,z],a,b),(haut||ton)[0])}
 const anneauPlat=(A,B,c)=>A.forEach((p,i)=>{const j=(i+1)%A.length;F.quad(p,A[j],B[j],B[i],c,HAUT)})
 function massif(x,y,z,a,b,h,fleur,n=9){ // un dôme de feuilles hérissé de fleurs basses, en deux tons
  const g=(k,v)=>Array.from({length:7},(_,i)=>{const t=(i+.3*(i%2))/7*2*PI,q=k*(1+.12*(i%2));return [x+a*q*Math.cos(t),y+h*v+(i%2?.03:-.03),z+b*q*Math.sin(t)]}),ventre=g(.95,.34)
  peau([g(.84,-.06),ventre],FEUILLE);ventre.forEach((p,i)=>face([p,ventre[(i+1)%7],[x,y+h*.8,z]],FEUILLE,[0,1,0]))
  for(let i=0;i<n;i++){
   const t=i*2.4+V,q=Math.sqrt((i+.35)/n),u=[q*Math.cos(t),1.15-q*q*.8,q*Math.sin(t)],d=Math.hypot(...u),N=u.map(v=>v/d),e=.082+.02*((i*7)%3),ton=fleur[i%fleur.length]
   const c=[x+a*u[0],y+h*(.34+.58*(1-q*q))-.01,z+b*u[2]],A=[N[1],-N[0],0],k=Math.hypot(...A)||1,U=A.map(v=>v/k),W=[N[1]*U[2]-N[2]*U[1],N[2]*U[0]-N[0]*U[2],N[0]*U[1]-N[1]*U[0]]
   const s=[0,1,2].map(j=>{const o=j*2*PI/3+i*1.3;return [0,1,2].map(v=>c[v]+e*(U[v]*Math.cos(o)+W[v]*Math.sin(o)))}),bout=[0,1,2].map(v=>c[v]+N[v]*e*.8)
   for(let j=0;j<3;j++)face([s[j],s[(j+1)%3],bout],ton,moins(centre([s[j],s[(j+1)%3]]),c))
  }
 }
 const ROUGE=duo('#e2492f','#973245'),ROSEF=duo('#f08f9a','#b05f80'),JAUNE=duo('#ffd23f','#c98a3c'),CREME=duo('#fff3d9','#b9b1c2'),LILAS=duo('#a48ad0','#665a96')
 function fontaine(){
  const sorte=V%3
  if(sorte===1){
   // La fontaine-bac des villages de montagne : un long bac, un montant à boule, un arrosoir qu'on remplit.
   const P=duo('#a39f9f','#5d5f79'),Q=duo('#d8cfba','#8a859b')
   peau([carre([0,-.5,0],1.72,.98),carre([0,.1,0],1.72,.98)],P);anneauPlat(carre([0,.1,0],1.72,.98),carre([0,.1,0],1.2,.5),Q[0])
   peau([carre([0,.1,.12],1.32,.56),carre([0,.56,.12],1.4,.62)],P);peau([carre([0,.56,.12],1.46,.68),carre([0,.69,.12],1.46,.68)],Q)
   const e=carre([0,.69,.12],1.46,.68),i=carre([0,.69,.12],1.24,.46),f=carre([0,.53,.12],1.22,.44)
   anneauPlat(e,i,Q[0]);i.forEach((p,k)=>{const l=(k+1)%4;face([p,i[l],f[l],f[k]],P,moins([0,.55,.12],centre([p,i[l]])))})
   eventail(f,EAU);F.quad([.35,.55,-.2],[.8,.55,-.2],[1.05,.55,.5],[.6,.55,.5],REFLET,HAUT);F.quad([-1.05,.55,-.1],[-.9,.55,-.1],[-.7,.55,.5],[-.85,.55,.5],REFLET,HAUT)
   peau([carre([0,.1,-.72],.3,.24),carre([0,1.6,-.72],.25,.2)],P);peau([carre([0,1.6,-.72],.33,.28),carre([0,1.72,-.72],.33,.28)],Q);peau([carre([0,1.72,-.72],.33,.28),carre([0,1.88,-.72],.06,.06)],Q)
   peau([rond([0,1.84,-.72],.07,.07,6),rond([0,1.95,-.72],.17,.17,6),rond([0,2.08,-.72],.14,.14,6),rond([0,2.16,-.72],.03,.03,6)],P)
   peau([[[-.17,1.12,-.5],[.17,1.12,-.5],[.14,1.42,-.5],[-.14,1.42,-.5]],[[-.08,1.18,-.4],[.08,1.18,-.4],[.07,1.34,-.4],[-.07,1.34,-.4]]],Q,{fin:true}) // le mascaron
   peau([rond([0,1.23,-.42],.035,.035,4),rond([0,1.2,-.2],.035,.035,4)],FER)
   filet([0,1.22,-.24],[0,.55,.08],.05);F.rond(0,.565,.1,.2,.16,ECUME,6)
   for(const x of [-.36,.36])peau([[[x-.03,.71,-.58],[x+.03,.71,-.58],[x,.76,-.58]],[[x-.03,.71,.82],[x+.03,.71,.82],[x,.76,.82]]],FER)
   arrosoir([1.08,.1,1.14],.5)
   return
  }
  // La ronde : huit pans, une vasque et quatre filets. La troisième a sa vasque fleurie.
  const o=(r,y)=>rond([0,y,0],r,r,8,.5),h=(r,y)=>rond([0,y,0],r,r,6,.5)
  peau([o(2.06,-.5),o(2.06,.13)],PIERRE);anneauPlat(o(2.06,.13),o(1.4,.13),hex('#d6cbb5'))
  peau([o(1.46,.13),o(1.55,.56)],PIERRE);peau([o(1.68,.56),o(1.68,.69)],MARGELLE)
  const i=o(1.4,.69),f=o(1.4,.5);anneauPlat(o(1.68,.69),i,MARGELLE[0]);i.forEach((p,k)=>{const l=(k+1)%8;face([p,i[l],f[l],f[k]],PIERRE,moins([0,.6,0],centre([p,i[l]])))})
  eventail(f,EAU);for(const t of [.3,2.5,4.6]){const p=(r,a)=>[r*Math.cos(t+a),.52,r*Math.sin(t+a)];F.quad(p(.75,-.3),p(1.22,-.2),p(1.26,.22),p(.8,.16),REFLET,HAUT)}
  peau([h(.4,.4),h(.3,.6),h(.24,1),h(.78,1.3)],PIERRE);peau([h(.82,1.3),h(.82,1.42)],MARGELLE)
  anneauPlat(h(.82,1.42),h(.66,1.42),MARGELLE[0])
  if(sorte===2)massif(0,1.42,0,.74,.74,.46,[ROUGE,ROSEF,ROUGE,CREME],16)
  else{
   eventail(h(.66,1.385),REFLET);peau([h(.17,1.36),h(.12,1.78),h(.2,1.84),h(.1,1.92)],PIERRE)
   peau([h(.1,1.9),h(.21,2.03),h(.17,2.2),h(.015,2.36)],MARGELLE)
  }
  for(let k=0;k<4;k++){const t=(k+.5)*PI/2,c=Math.cos(t),s=Math.sin(t);filet([.76*c,1.36,.76*s],[1.12*c,.52,1.12*s],.06);F.rond(1.12*c,.535,1.12*s,.17,.17,ECUME,6)}
 }
 function arrosoir([x,y,z],cap){ // un arrosoir de zinc, posé là
  const Z=duo('#a9bcc2','#5f6c88'),R=repere([x,y,z],cap,0),r=(h,q)=>rond([0,h,0],q,q,6).map(p=>R(...p))
  peau([r(0,.15),r(.3,.13)],Z);eventail(r(.29,.12),Z[1])
  const tri=(p,e)=>[[p[0]-e,p[1],p[2]],[p[0]+e,p[1],p[2]],[p[0],p[1]+e*1.6,p[2]]].map(q=>R(...q))
  peau([tri([0,.08,.12],.03),tri([0,.33,.38],.022)],Z);face([[-.06,.31,.4],[.06,.31,.4],[.05,.4,.44],[-.05,.4,.44]].map(p=>R(...p)),Z,[0,0,1])
  for(const [a,b] of [[[-.02,.28,.1],[-.02,.44,0]],[[-.02,.44,0],[-.02,.24,-.2]],[[-.02,.24,-.2],[-.02,.1,-.14]]])F.quad(R(...a),R(a[0]+.05,a[1],a[2]),R(b[0]+.05,b[1],b[2]),R(...b),Z[0],HAUT)
 }
 function banc(){
  const sorte=V%3
  if(sorte===2){ // la dalle de pierre, et le chat qui l'a choisie
   for(const c of [-1,1])pave(c*.66,-.4,0,.14,.78,.2,duo('#a9a29e','#62627a'))
   peau([carre([0,.38,0],.98,.26),carre([.01,.5,.01],1,.27)],PIERRE);eventail(carre([.01,.5,.01],1,.27),MARGELLE[0])
   return
  }
  const B=sorte?BOISC:duo('#5f9a78','#31566a'),n=.92
  for(const z of [.21,.05,-.11]){peau([carre([0,.43,z],n,.062),carre([0,.475,z],n,.062)],B);eventail(carre([0,.475,z],n,.062),B[0])}
  for(const [y,z] of [[.62,-.235],[.8,-.285]]){const q=(x,h,d)=>[x,y+h,z+d]
   peau([[q(-n,0,-.02),q(n,0,-.02),q(n,0,.02),q(-n,0,.02)],[q(-n,.125,-.055),q(n,.125,-.055),q(n,.125,-.015),q(-n,.125,-.015)]],B,{fin:true})}
  for(const c of [-1,1]){const x=c*.74 // pieds et accoudoirs de fonte
   peau([carre([x,-.3,.2],.035,.045),carre([x,.43,.17],.035,.04),carre([x,.66,.2],.03,.035)],FONTE)
   peau([carre([x,-.3,-.22],.035,.045),carre([x,.43,-.17],.035,.04),carre([x,.95,-.34],.03,.03)],FONTE,{fin:true})
   const q=z=>[[x-.045,.635,z],[x+.045,.635,z],[x+.045,.68,z],[x-.045,.68,z]];peau([q(-.26),q(.26)],FONTE,{fin:true})}
 }
 function jardiniere(){
  const sorte=V%3,teinte=[[ROUGE,ROSEF,ROUGE],[JAUNE,CREME,LILAS],[ROSEF,ROUGE,CREME]][(V/3|0)%3]
  if(sorte===0){ // le bac de bois
   peau([carre([0,-.3,0],.6,.24),carre([0,.4,0],.66,.28)],BOISC);anneauPlat(carre([0,.4,0],.7,.32),carre([0,.4,0],.58,.2),duo('#d9a56c','#805a4c')[0]);peau([carre([0,.32,0],.7,.32),carre([0,.4,0],.7,.32)],duo('#d9a56c','#805a4c'))
   eventail(carre([0,.36,0],.6,.22),hex('#5b4347'));massif(0,.4,0,.66,.3,.36,teinte,15)
  }else if(sorte===1){ // le demi-tonneau cerclé
   const r=(y,a)=>rond([0,y,0],a,a,8)
   peau([r(-.3,.36),r(.1,.42),r(.46,.4)],BOISC);peau([r(.08,.432),r(.15,.432)],FER);anneauPlat(r(.46,.4),r(.46,.33),hex('#d9a56c'))
   massif(0,.46,0,.43,.43,.44,teinte,13)
  }else{ // la brouette fleurie, fierté des comités
   const B=duo('#4f86a0','#33506e'),q=(y,a,z0,z1)=>[[-a,y,z0],[a,y,z0],[a,y,z1],[-a,y,z1]]
   peau([q(.3,.22,-.34,.26),q(.62,.36,-.46,.46)],B,{debut:true});anneauPlat(q(.62,.36,-.46,.46),q(.6,.3,-.4,.4),duo('#79b0bd','#4b6d88')[0])
   for(const c of [-1,1]){peau([[[c*.2-.03,.3,.42],[c*.2+.03,.3,.42],[c*.2+.03,.36,.42],[c*.2-.03,.36,.42]],[[c*.33-.03,.5,-1.02],[c*.33+.03,.5,-1.02],[c*.33+.03,.56,-1.02],[c*.33-.03,.56,-1.02]]],BOISC,{fin:true})
    peau([carre([c*.26,-.25,-.36],.03,.035),carre([c*.26,.4,-.3],.03,.03)],BOISC)}
   const roue=(x,r)=>Array.from({length:8},(_,i)=>[x,.17+r*Math.sin(i/4*PI),.56+r*Math.cos(i/4*PI)])
   peau([roue(-.05,.2),roue(.05,.2)],FER);for(const x of [-1,1]){const k=x>0===S[0]>0?0:1;eventail(roue(x*.05,.2),FER[k]);eventail(roue(x*.066,.13),BOISC[k])}
   massif(0,.62,0,.36,.46,.46,teinte,16)
  }
 }
 // ---------------------------------------------------------------- la lisière et le balcon
 const alea=i=>{let h=Math.imul(i+1,374761393)+Math.imul(V+1,668265263);h=Math.imul(h^h>>>13,1274126177);return ((h^h>>>16)>>>0)/4294967296}
 function fougere(){
  // Chaque fronde est un arc dentelé en deux moitiés : celle du côté du soleil est claire, l'autre sombre. Le dessin se lit même de loin.
  // 0 la corbeille (une couronne basse, un coeur dressé), 1 la touffe couchée par le vent ; 2 et 3 les mêmes, rousses.
  const penche=V%2,T=(V>>1)%2?[duo('#b48a52','#7a5650'),duo('#cfa968','#95694f')]:[duo('#68ad62','#27655a'),duo('#93c765','#37806a')]
  function fronde(a,depart,arrivee,L,n,large,x,z,ton){
   const c=Math.cos(a),s=Math.sin(a),e=depart-arrivee
   const P=u=>{const q=.03+L*(Math.sin(depart)-Math.sin(depart-e*u))/e;return [x+c*q,-.07+L*(Math.cos(depart-e*u)-Math.cos(depart))/e,z+s*q]}
   for(let k=0;k<n;k++){const p=P(k/n),q=P((k+1)/n),b=P((k+1.25)/n),w=large*[.55,1,.95,.62,.4][k+(k&&n<4?1:0)]
    for(const m of [-1,1])F.tri(p,q,[b[0]-s*w*m,b[1]-.45*w,b[2]+c*w*m],ton[m*(c*S[2]-s*S[0])>0?0:1],HAUT)}
  }
  for(let i=0;i<6;i++)fronde(penche?-.9+i*.62+.25*alea(i):(i+.5*alea(i))*PI/3,1.3,-.34,1.25+.35*alea(i+9),4,.26,penche?.07*(i-2.5):0,penche?.05*(i%2):0,T[0])
  for(let i=0;i<4;i++)fronde(penche?-.5+i*.8+.3*alea(i+5):(i+.5*alea(i+3))*PI/2+.5,1.5,.3,.95+.2*alea(i+19),3,.23,penche?.1*(i-1.5):0,0,T[1])
 }
 function souche(){
  // 0 la hache du bûcheron, 1 la chandelle et sa chouette, 2 les champignons, 3 la chandelle creuse aux amadouviers.
  const haute=V%2===1,E=duo('#8a6750','#473a48'),COUPE=hex('#f0cb92'),CERNE=hex('#cf9a62'),MOUSSE=duo('#93ad4c','#41705e'),n=9
  const r=(y,a,b,dx=0)=>Array.from({length:n},(_,j)=>{const t=(j+.3*alea(j))/n*2*PI,q=j%3===0?a:b*(1+.14*alea(j+9));return [dx+q*Math.cos(t),y+(j%3===0&&y<.2?-.06:0),q*Math.sin(t)]})
  const mousse=([x,y,z])=>(haute?.02:-.14)-y*.8-x*S[0]*.9-z*S[2]*.9+(haute?0:.09*Math.sin(7*x-6*z))
  if(!haute){
   const haut=r(.52,.42,.4)
   peau([r(-.32,1.15,.5),r(.06,.72,.45),r(.26,.47,.41),haut],E,{tache:mousse,autre:MOUSSE})
   eventail(haut,COUPE);eventail([0,1,2,3,4,5].map(i=>[.03+.22*Math.cos(i*PI/3),.54,-.02+.2*Math.sin(i*PI/3)]),CERNE);eventail([0,1,2,3,4].map(i=>[.04+.09*Math.cos(i*1.257),.56,-.03+.08*Math.sin(i*1.257)]),COUPE)
   if(V%4===0){ // la hache, plantée de biais
    const R0=repere([.1,.5,.05],.5,0),R=(x,y,z)=>R0(1.3*x,1.3*y,1.3*z),B=duo('#d59a5c','#80534a'),A=duo('#c3ced2','#6b7893'),q=(x,y,e)=>[[x-e,y,-e],[x+e,y,-e],[x+e,y,e],[x-e,y,e]].map(p=>R(...p))
    peau([q(.1,.17,.03),q(.52,.62,.028),q(.6,.66,.036)],B,{fin:true})
    peau([[[-.02,-.03,-.012],[.13,-.06,-.012],[.13,-.06,.012],[-.02,-.03,.012]],[[-.02,.13,-.035],[.1,.11,-.035],[.1,.11,.035],[-.02,.13,.035]],[[.03,.24,-.035],[.14,.21,-.035],[.14,.21,.035],[.03,.24,.035]]].map(l=>l.map(p=>R(...p))),A,{fin:true})
   }else for(const [x,z,k] of [[.62,.42,1],[.78,.2,.7],[.5,.66,.6],[-.5,.55,.85]])champignon(x,z,k)
   return
  }
  // La chandelle : un fût presque droit, deux écorces en alternance, une cassure en esquilles, un moignon de branche.
  const E2=duo('#75553f','#392c3d'),cote=V%4===1?1:-1,X=.03*cote
  const dents=Array.from({length:n},(_,j)=>{const t=(j+.3*alea(j))/n*2*PI;return [X+.33*Math.cos(t),[1.8,2.5,1.62,2.05,2.95,1.75,1.5,2.2,1.6][(j+V)%9]+.2*alea(j+30),.32*Math.sin(t)]})
  const bas=r(.45,.41,.39),haut=r(1.35,.36,.35,X)
  peau([r(-.32,1,.5),r(.1,.6,.44),bas,haut,dents],j=>j%2?E2:E,{tache:mousse,autre:MOUSSE})
  const coeur=[X,1.4,0];dents.forEach((p,j)=>F.tri(p,dents[(j+1)%n],coeur,j%2?CERNE:COUPE,HAUT))
  {const q=(x,y,e)=>[[x*cote,y-e,.08-e],[x*cote,y-e,.08+e],[x*cote,y+e,.08+e],[x*cote,y+e,.08-e]],bout=q(.92,1.62,.085)
   peau([q(.2,1.12,.15),q(.6,1.4,.11),bout],E);eventail(bout,COUPE)}
  const devant=(a,y,q=.37)=>[q*Math.sin(a),y,q*Math.cos(a)]
  if(V%4!==1){const p=(u,v)=>entre(entre(bas[2],bas[3],u),entre(haut[2],haut[3],u),v),N=normale([p(0,0),p(1,0),p(1,1),p(0,1)],[0,0,1])
   eventail([0,1,2,3,4,5].map(i=>p(.5+.36*Math.cos(i*PI/3),.72+.2*Math.sin(i*PI/3)).map((x,k)=>x+.016*N[k])),hex('#2c2638'))}
  for(const [a,y,k] of [[-.5,.62,1.1],[-.75,.9,.85],[1.1,.76,.9]]){ // les amadouviers, en étagères
   const c=devant(a,y,.3),l=[-1,-.4,.4,1].map(u=>devant(a+u*.42*k,y-.02,.38+.2*k*(1-Math.abs(u)*.75)))
   for(let i=0;i<3;i++){F.tri(c,l[i],l[i+1],hex('#e9c58c'),HAUT);F.quad(l[i],l[i+1],[l[i+1][0]*.86,y-.1,l[i+1][2]*.86],[l[i][0]*.86,y-.1,l[i][2]*.86],hex('#8c5b4e'),HAUT)}
  }
 }
 function champignon(x,z,k){
  const r=(y,a,n=5)=>rond([x,y*k,z],a*k,a*k,n,alea(x*9|0)),c=r(.2,.13);peau([r(-.1,.05,3),r(.16,.045,3)],CREME)
  peau([r(.13,.17),c],ROUGE);c.forEach((p,i)=>face([p,c[(i+1)%5],[x,.28*k,z]],ROUGE,[0,1,0]))
 }
 // ---------------------------------------------------------------- les granges, en option
 function tracteur(){
  // Un vieux tracteur sans marque : capot rond, grandes roues crème, une aile remplacée, et une poule qui a pris le siège.
  const C=[duo('#3f978d','#26566a'),duo('#d2553c','#7b3044'),duo('#8ea8b4','#525f80')][V%3],AILE=duo('#bd7549','#6f4548'),JANTE=duo('#f2deb0','#ad9690')
  const PNEU=duo('#504e60','#2c2b3e'),CRAMPON=duo('#403e51','#222134'),NOIR=duo('#4a4c60','#292b40')
  function roue([x,y,z],r,l,n,cap,c){ // c : côté extérieur
   const R=repere([x,y,z],cap,0),q=(d,k)=>Array.from({length:n},(_,i)=>{const t=(i+.5)/n*2*PI;return R(d,k*Math.sin(t),k*Math.cos(t))})
   peau([q(-l/2,r),q(l/2,r)],j=>j%2?PNEU:CRAMPON)
   const dehors=moins(R(c,0,0),R(0,0,0)),grande=n>8,E=q(c*l/2,r),I=q(c*l*.42,r*.63),J=grande?q(c*l*.2,r*.56):I,moyeu=ombre(normale([J[0],J[4],J[7]],dehors))
   for(let i=0;i<n;i++){const j=(i+1)%n;face([E[i],E[j],I[j],I[i]],PNEU,dehors);if(grande)face([I[i],I[j],J[j],J[i]],JANTE,moins(R(c*l*.3,0,0),centre([I[i],I[j]])))}
   eventail(J,JANTE[moyeu]);eventail([0,1,2,3,4,5].map(i=>R(c*l*(grande?.27:.5),r*.2*Math.sin(i*PI/3),r*.2*Math.cos(i*PI/3))),C[moyeu])
   face(q(-c*l/2,r),PNEU,moins([x,y,z],R(c,0,0)))
  }
  for(const c of [-1,1]){roue([c*.74,.7,-.62],.79,.32,12,0,c);roue([c*.5,.34,1.14],.44,.17,8,-.3,c)}
  peau([carre([0,.36,1.14],.5,.05),carre([0,.44,1.14],.4,.05)],NOIR,{fin:true})
  // Le bloc moteur, puis le capot : cinq sections arrondies jusqu'à la calandre.
  const boite=(z,a,b,h)=>[[-a,b,z],[a,b,z],[a,h,z],[-a,h,z]]
  peau([boite(-.98,.26,.5,.96),boite(-.1,.24,.46,.96),boite(1.3,.19,.46,.86)],NOIR,{debut:true,fin:true})
  const s=(z,a,b,h)=>[[-a,b,z],[a,b,z],[a,b+.6*(h-b),z],[.62*a,h-.03,z],[0,h,z],[-.62*a,h-.03,z],[-a,b+.6*(h-b),z]]
  peau([s(-.16,.29,.78,1.36),s(.5,.29,.76,1.37),s(1.2,.27,.72,1.3),s(1.44,.22,.74,1.16)],C,{debut:true})
  const g=s(1.44,.22,.74,1.16);eventail(g,NOIR[1]);for(const x of [-.09,.09])F.quad([x-.04,.78,1.458],[x+.04,.78,1.458],[x+.04,1.08,1.458],[x-.04,1.08,1.458],JANTE[0],HAUT)
  F.quad([-.285,1.02,-.12],[-.305,1.02,-.12],[-.29,1.0,1.18],[-.272,1.0,1.18],JANTE[0],HAUT)
  for(const c of [-1,1]){ // filet crème sur le capot, phares ronds
   F.quad([c*.305,.94,-.1],[c*.305,1.04,-.1],[c*.29,1.0,1.15],[c*.29,.9,1.15],JANTE[0],HAUT)
   const p=(z,a)=>rond([0,0,0],a,a,6).map(([x,,y])=>[c*.36+x,1.02+y,z]);peau([p(1.02,.05),p(1.2,.11)],C);face(p(1.2,.11),duo('#fff0b8','#d9c58e'),[0,0,1])}
  // Les ailes : un arc large au-dessus des roues ; l'une a été refaite, jamais repeinte.
  for(const c of [-1,1]){const T=c*(V%2?-1:1)>0?C:AILE,arc=[-.45,.15,.75,1.35,1.95,2.5].map(t=>{const a=PI-t-.1;return [.7+.86*Math.sin(a),-.62+.86*Math.cos(a)]})
   for(let i=1;i<arc.length;i++){const [y,z]=arc[i-1],[Y,Z]=arc[i],q=[[c*.5,y,z],[c*.94,y,z],[c*.94,Y,Z],[c*.5,Y,Z]]
    face(q,T,[0,(y+Y)/2-.7,(z+Z)/2+.62]);face([q[1],q[2],[c*.94,Y-.1*(Y-.7)/.86,Z-.1*(Z+.62)/.86],[c*.94,y-.1*(y-.7)/.86,z-.1*(z+.62)/.86]],T,[c,0,0])
    face([q[0],q[3],[c*.3,.9,-.62]],T,[c,0,0])}}
  // Échappement vertical, volant, siège de tôle sur sa lame.
  peau([rond([-.15,1.3,.78],.05,.05,4),rond([-.15,1.62,.78],.05,.05,4)],NOIR);peau([rond([-.15,1.6,.78],.085,.085,5),rond([-.15,1.86,.78],.08,.08,5)],AILE);peau([rond([-.15,1.86,.78],.05,.05,4),rond([-.15,2.06,.74],.05,.05,4)],NOIR)
  peau([rond([0,1.25,-.2],.03,.03,3),rond([0,1.56,-.42],.03,.03,3)],NOIR)
  {const R=repere([0,1.56,-.42],0,-.62),q=k=>Array.from({length:8},(_,i)=>R(k*Math.cos(i*PI/4),0,k*Math.sin(i*PI/4)));anneauPlat(q(.25),q(.165),NOIR[0]);for(const a of [0,2,4])F.quad(...[[-.018,0,.026],[.018,0,.026],[.018,0,.19],[-.018,0,.19]].map(([x,y,z])=>R(x*Math.cos(a)+z*Math.sin(a),y-.014,z*Math.cos(a)-x*Math.sin(a))),NOIR[1],HAUT)}
  peau([carre([0,.95,-.86],.05,.05),carre([0,1.2,-.94],.05,.03)],NOIR)
  {const a=[[-.12,1.2,-.72],[.12,1.2,-.72],[.23,1.22,-.95],[.14,1.23,-1.1],[-.14,1.23,-1.1],[-.23,1.22,-.95]],h=a.map(([x,y,z])=>[x*1.12,z<-.8?1.42:1.25,z<-.8?z-.05:z+.02])
   face(a,C,[0,1,0]);for(let i=1;i<5;i++)face([a[i],a[i+1],h[i+1],h[i]],C,[0,.2,1])}
 }
 const atelier={vache,abreuvoir,souche,fougere,tracteur,fontaine,banc,jardiniere}
 if(Object.prototype.hasOwnProperty.call(atelier,type))atelier[type]()
}

function angleDecor(o){const q=P[mod(o.s,L)],c=o.d<0?-1:1
 return o.angle!==undefined?o.angle:Math.atan2(-c*q.dx,-c*q.dz)-c*(o.cap||0)}
// La hauteur du sol tel qu'il est dessiné : fabrique.js tend des facettes entre ces bandes, tous les 4 m.
// Entre deux bandes, la formule lisse sol(s,d) s'en écarte ; un objet posé dessus flotterait ou s'enfoncerait.
const BANDES=[-110,-76,-48,-28,-16,-9,-5,-3.47,-3.06,-2.95,-2.86,-1.7,0,1.7,2.86,2.95,3.06,3.47,5,9,16,28,48,76,110]
function solVu(s,d){
 const j=Math.max(1,BANDES.findIndex(b=>d<=b)),A=BANDES[j-1],B=BANDES[j],s0=Math.floor(s/4)*4,u=(d-A)/(B-A),v=(s-s0)/4,y=(s,d)=>sol(s,d)[1]
 return u>=v?y(s0,A)*(1-u)+y(s0,B)*(u-v)+y(s0+4,B)*v:y(s0,A)*(1-v)+y(s0+4,B)*u+y(s0+4,A)*(v-u)
}
function solVuLocal(F,x,z){
 const [X,Z]=F.monde(x,z),q=P[F.s],d=(X-q.x)*q.dx+(Z-q.z)*q.dz
 return (solVu(F.s+(X-q.x)*-q.dz+(Z-q.z)*q.dx,d)-F.oy)/F.k
}
function poserDecor(F,o){
 const s=mod(o.s,L),a=sol(s,o.d);F.poser(a[0],solVu(s,o.d)+(o.h||0),a[2],angleDecor(o),o.k||1);F.s=s
 if(OMBRES[o.type])piedOmbre(F,...OMBRES[o.type])
 decor19P2(F,o.type,o.variante||0)
}
// Le pied d'ombre de 19P (même vert, même hauteur que sous les arbres), mais ovale dans le repère de l'objet.
// Il suit le terrain : c'est donc à l'appelant de le faire, pas au module. [demi-largeur x, demi-longueur z, décalage z]
const OMBRES={"vache":[0.62,1.35,0.1],"abreuvoir":[0.62,1.2,-0.1],"souche":[0.95,0.95],"fougere":[0.8,0.8],"tracteur":[1.2,1.75],"fontaine":[2.45,2.45],"banc":[1.15,0.5],"jardiniere":[0.85,0.6]}
function piedOmbre(F,a,b,z0=0){
 const p=(x,z)=>[x,solVuLocal(F,x,z)+.045/F.k,z],t=j=>p(a*Math.cos(j*tau/8),z0+b*Math.sin(j*tau/8)),c=p(0,z0)
 for(let j=0;j<8;j++)F.tri(c,t(j),t(j+1),hex('#546b42'),[0,1,0])
}

const POSES_19P2=[
 {"type":"vache","variante":8,"s":1256,"d":-6.9,"cap":0.25,"k":1},
 {"type":"vache","variante":13,"s":1266,"d":-8.6,"cap":-0.6,"k":1},
 {"type":"abreuvoir","variante":1,"s":1262,"d":-6.4,"cap":0.15,"k":1},
 {"type":"souche","variante":2,"s":1999,"d":-7.2,"cap":0.4,"k":1},
 {"type":"fougere","variante":0,"s":1997,"d":-6.1,"cap":0,"k":1.1},
 {"type":"fougere","variante":1,"s":2001,"d":-8.6,"cap":0,"k":1.2},
 {"type":"tracteur","variante":1,"s":4839,"d":-7.2,"cap":0.85,"k":1},
 {"type":"fontaine","variante":1,"s":4856,"d":10.4,"cap":0.42,"k":1},
 {"type":"banc","variante":0,"s":4861,"d":7.9,"cap":1.45,"k":1},
 {"type":"jardiniere","variante":1,"s":4853,"d":6,"cap":0,"k":1},
 {"type":"jardiniere","variante":2,"s":4863,"d":-6.4,"cap":2.3,"k":1}
]
function agrementer(F,i){for(const o of POSES_19P2)if(Math.floor(o.s/100)===i)poserDecor(F,o)}
