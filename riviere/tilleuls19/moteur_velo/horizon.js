// Panorama cylindrique fixe, dessiné une fois. Bord gauche et droit raccordés.
function panorama(T) {
 const W=2048,H=256,c=document.createElement("canvas")
 c.width=W;c.height=H
 const g=c.getContext("2d"),sin=Math.sin
 const pol=(col,pts)=>{g.fillStyle=col;g.beginPath();for(const [x,y] of pts)g.lineTo(x,y);g.closePath();g.fill()}
 const ciel=g.createLinearGradient(0,0,0,155)
 ciel.addColorStop(0,"#529acc");ciel.addColorStop(.52,"#91ccdf");ciel.addColorStop(1,"#ffedc5")
 g.fillStyle=ciel;g.fillRect(0,0,W,H)
 // Cumuli en aplats, base ombrée et liserés de lumière.
 for(let i=0;i<16;i++){
  const x=i*128+60+22*sin(29*i),y=55+43*sin(i*8.6),k=.58+.26*sin(17*i)
  for(const off of [-W,0,W]){
   g.save();g.translate(x+off,y);g.scale(k,k)
   const arc=(a,b,r,h,col)=>{g.fillStyle=col;g.beginPath();g.ellipse(a,b,r,h,0,0,tau);g.fill()}
   const blanc="#fff7df"
   arc(0,0,97,5,blanc);arc(-32,-7,34,11,blanc);arc(-9,-16,23,19,blanc);arc(19,-12,28,12,blanc);arc(48,-6,19,7,blanc)
   pol("#d6e5df",[[-78,0],[-36,-4],[-14,-3],[3,-12],[21,-8],[27,-5],[68,1],[9,5]])
   arc(-91,10,26,1.3,blanc);arc(115,-3,19,2,blanc)
   g.restore()
  }
 }
 // Crêtes successives, avec facettes sur les versants et des bois sur les cols.
 const courbes=[
  ["#94aec4","#b5c6cf",107,14,9],["#668ca7","#87acb7",123,11,7],
  ["#427787","#629494",143,9,5],["#548276","#80a080",158,7,4]]
 courbes.forEach(([ombre,clair,y,a,b],i)=>{
  const ligne=x=>{const t=x*tau/W;return y+a*sin(t*(7+i)+i)+b*sin(t*(17-i)+2*i)+3*sin(35*t+i)+2*sin(t*53)}
  const pts=Array.from({length:257},(_,j)=>[j*8,ligne(j*8)])
  pol(ombre,[...pts,[W,H],[0,H]])
  for(let j=0;j<256;j++){
   const [x,h]=pts[j],[u,v]=pts[j+1]
   if(v>h+.4)pol(clair,[[x,h],[u,v],[u+5,v+5],[x-8,h+11],[x+2,h+4]])
  }
  if(i>=2)for(let x=0;x<W;x+=2){
   const h=ligne(x),r=2+1.6*sin(x*17)+1.2*sin(x*.13)
   pol(ombre,[[x-2,h+2],[x,h-r],[x+2,h+2]])
  }
 })
 // Petits damiers agricoles et rangées de haies dans le fond de vallée.
 for(let i=0;i<4;i++){
  const y=170+i*9,ligne=x=>y+5*sin(x*tau/W*14+i)+3*sin(x*tau/W*27)
  for(let x=0;x<W;x+=32){
   const h=ligne(x),v=ligne(x+32)
   pol(["#759476","#a3ae72","#96a666","#759b80"][(x/32*7+i)%4],[[x,h],[x+32,v],[x+32,H],[x,H]])
   pol("#567e6c",[[x,h],[x+32,v],[x+32,v+1],[x,h+1]])
  }
 }
 const tex=new T.CanvasTexture(c)
 tex.wrapS=T.RepeatWrapping
 return tex
}
