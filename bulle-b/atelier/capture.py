"""Le décor fini de la page de référence : maillages, listes de carreaux, images, route."""
import sys,json,os,base64,pickle
A="C:/Users/kikit/AppData/Local/Temp/claude/s/652924082175/scratchpad/audit3d"; sys.path.insert(0,A)
import base, fluidite as F
from pathlib import Path
D=Path("C:/Users/kikit/Desktop/sante-appli/.claude/worktrees/bulle-b/riviere/cloudflare/dist")
JS=r"""async()=>{ __b.pose(300,3);
 const b64=a=>{const u=new Uint8Array(a.buffer,a.byteOffset,a.byteLength);let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode.apply(null,u.subarray(i,i+32768));return btoa(s)};
 const T=a=>({t:a.constructor.name,d:b64(a)});
 const mailles=[], dep=o=>{ if(!o.isMesh||!o.geometry)return; const g=o.geometry, m=o.material, bl=o.userData.bloc, C=o.userData.cartes;
   mailles.push({nom:o.name,scene:o.parent&&o.parent===BORDS_LISSES.scene?'lisse':'monde',ro:o.renderOrder,def:m.defines||{},type:m.type,mat:m.uuid.slice(0,4),side:m.side,alphaTest:m.alphaTest||0,map:!!m.map,geo:g.uuid,
     pos:o.position.toArray(),mw:o.matrixWorld.toArray(),
     at:Object.fromEntries(Object.entries(g.attributes).map(([k,a])=>[k,Object.assign(T(a.array),{n:a.itemSize,norm:a.normalized})])),ix:g.index&&T(g.index.array),
     bloc:bl&&{boules:T(bl.boules),combien:bl.combien,octets:bl.octets,tout:Array.from(bl.tout.nombres)}, cartes:C&&{n:C.n,x:T(C.x),y:T(C.y),z:T(C.z),r:T(C.r),deb:T(C.deb),source:T(C.source)}}); };
 const sauter=new Set(); [COUREUR.g,FANTOME_C.g].forEach(g=>g&&g.traverse(o=>sauter.add(o)));
 scene.children.forEach(c=>{ if(sauter.has(c)||/^(velo-|tache|fantome|diag)/.test(c.name))return; c.traverse(dep) });
 BORDS_LISSES.fixes.forEach(o=>{dep(o); mailles[mailles.length-1].scene='lisse'});
 const imgs={}, tex=(n,t)=>{const i=t.image; imgs[n]={w:i.width,h:i.height,f:t.format,flip:t.flipY,ws:t.wrapS,mag:t.magFilter,min:t.minFilter,an:t.anisotropy,data:T(i.data?new Uint8Array(i.data.buffer,i.data.byteOffset,i.data.byteLength):new Uint8Array((i.getContext('2d')).getImageData(0,0,i.width,i.height).data.buffer))}};
 tex('chemins',CUIT_U.uChemins18.value); tex('grain',CUIT_U.uDetailSol.value); 
 const chercher=(n,u)=>{let r=null;scene.traverse(o=>{if(!r&&o.name===n&&o.material.uniforms&&o.material.uniforms[u])r=o.material.uniforms[u].value});return r};
 tex('feuilles',chercher('arbres-feuilles','page')); tex('touffes',chercher('touffes','uT')); tex('nuages',CIEL.U.uN.value);
 let np=0; scene.traverse(o=>{ if(o.material&&o.material.map&&!sauter.has(o)){ const nom='panneau'+np++; tex(nom,o.material.map); const q=mailles.find(m=>m.map&&!m.img&&m.pos.join()===o.position.toArray().join()&&m.geo===o.geometry.uuid); if(q)q.img=nom; } });
 // le fond du ciel : relu point par point
 { const W=2048,H=512, rt=new THREE.WebGLRenderTarget(W,H,{minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter,depthBuffer:false}), sc=new THREE.Scene(), cam=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
   sc.add(new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({uniforms:{t:CIEL.U.uF},depthTest:false,vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'uniform sampler2D t;varying vec2 v;void main(){gl_FragColor=vec4(texture2D(t,v).rgb,1.);}'})));
   const r0=renderer.getRenderTarget(); renderer.setRenderTarget(rt); renderer.render(sc,cam); const px=new Uint8Array(W*H*4); renderer.readRenderTargetPixels(rt,0,0,W,H,px); renderer.setRenderTarget(r0); imgs.ciel={w:W,h:H,f:1023,flip:false,data:T(px)}; }
 const pal=chercher('arbres-feuilles','uPal');
 const cour=CIEL.couronnes.children.map(c=>({pos:T(c.geometry.attributes.position.array),teinte:T(c.geometry.attributes.teinte.array),ix:T(c.geometry.index.array)}));
 const P=PISTE, route={}; for(const k in P){ if(ArrayBuffer.isView(P[k])) route[k]=T(P[k]); }
 const dv=[]; for(let i=0;i<P.N;i++){const p=(l)=>{const q=pose(i,l);return hauteur(q.x,q.z)}; dv.push([p(-3),p(-1.8),p(-.9),p(0),p(.9),p(1.8),p(3)].map(v=>v-P.Y[i]))}
 return {mailles,imgs,cour,route,N:P.N,LONG,dv,pal:pal.map(v=>v.toArray?v.toArray():v),base:CIEL_GA.base,flare:{p:CIEL.flare.position.toArray(),s:CIEL.flare.scale.x},sol:SOLEIL.toArray(),lieux:PISTE.lieux||null,bainL:window.bainL?T(new Float32Array(window.bainL)):null};
}"""
with base.ouvrir(page=D/"ref-avant") as (pg,i):
    r=pg.evaluate(JS)
import numpy as np
def dec(x):
    if isinstance(x,dict) and set(x)>={'t','d'}:
        a=np.frombuffer(base64.b64decode(x['d']),dtype={'Float32Array':'<f4','Float64Array':'<f8','Uint8Array':'u1','Int8Array':'i1','Uint16Array':'<u2','Uint32Array':'<u4','Int32Array':'<i4','Int16Array':'<i2'}[x['t']])
        o={k:v for k,v in x.items() if k not in('t','d')}
        return dict(o,a=a) if o else a
    if isinstance(x,dict): return {k:dec(v) for k,v in x.items()}
    if isinstance(x,list): return [dec(v) for v in x]
    return x
r=dec(r); pickle.dump(r,open('capture.pkl','wb'))
