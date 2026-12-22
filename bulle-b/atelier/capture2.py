import sys,json,os,base64,pickle
A="C:/Users/kikit/AppData/Local/Temp/claude/s/652924082175/scratchpad/audit3d"; sys.path.insert(0,A)
import base, numpy as np
from pathlib import Path
D=Path("C:/Users/kikit/Desktop/sante-appli/.claude/worktrees/bulle-b/riviere/cloudflare/dist")
with base.ouvrir(page=D/"ref-avant") as (pg,i):
    r=pg.evaluate("""()=>{ const b64=a=>{const u=new Uint8Array(a.buffer,a.byteOffset,a.byteLength);let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode.apply(null,u.subarray(i,i+32768));return btoa(s)};
      const P=PISTE,G=new Float32Array(513*513); let t=performance.now(); for(let j=0;j<513;j++)for(let i=0;i<513;i++)G[j*513+i]=hauteur(i-64,j-384); t=performance.now()-t;
      const e=[]; for(let s=0;s<LONG;s+=3)for(const l of [-2.4,-1.2,.5,1.8,-6,6]){const q=pose(s+.5,l);e.push(q.x,q.z,hauteur(q.x,q.z))}
      const lb=ligneRoute();
      return {X:Array.from(P.X),Z:Array.from(P.Z),H:Array.from(P.H),HFIN:P.HFIN,Y:Array.from(P.Y),W:Array.from(P.W),G:b64(G),ms:t,e:b64(new Float64Array(e)),ligne:Array.from(lb),emp:(window.empreinteTrace?empreinteTrace(P):null),pieces:P.pieces.map(p=>p.titre),PC:Array.from(P.PC)} }""")
G=np.frombuffer(base64.b64decode(r['G']),'<f4').reshape(513,513); e=np.frombuffer(base64.b64decode(r['e']),'<f8').reshape(-1,3)
r['G']=G; r['e']=e; pickle.dump(r,open('capture2.pkl','wb')); print(r['ms'],G.min(),G.max(),np.isnan(G).sum(),r['HFIN'],r['H'][0],r['H'][-1],r['emp'])
u=e[:,0]+64; v=e[:,1]+384; i=u.astype(int); j=v.astype(int); a=u-i; b=v-j
h=(G[j,i]*(1-a)+G[j,i+1]*a)*(1-b)+(G[j+1,i]*(1-a)+G[j+1,i+1]*a)*b
d=(h-e[:,2]).reshape(-1,6); print('écart grille',abs(d).max(0),np.percentile(abs(d),99,axis=0))
