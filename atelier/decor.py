"""Refait niveau/ (le décor tout fait du petit col) d'après l'ancienne version de Bulle B, celle qui construisait encore le décor au chargement.

    git worktree add ../ancien 7cfb93a
    python ../ancien/riviere/outils/pathetico.py --monde C:/…/ancienne-page       (la fabriquer)
    python atelier/decor.py C:/…/ancienne-page [dossier de sortie, par défaut niveau/]

L'ancienne page s'ouvre dans un Chrome sans fenêtre, au hasard toujours pareil ; ses formes, ses images et sa route sont relues dans la carte
graphique, puis rangées. Une forme est reconnue à son nom et aux réglages de sa matière."""
import base64, gzip, io, json, math, struct, sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import numpy as np
from PIL import Image

ICI = Path(__file__).resolve().parent
sys.path.insert(0, str(ICI.parent / "outils"))
import essai

FORMES = r"""async()=>{ __b.pose(300,3);
 const b64=a=>{const u=new Uint8Array(a.buffer,a.byteOffset,a.byteLength);let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode.apply(null,u.subarray(i,i+32768));return btoa(s)};
 const T=a=>({t:a.constructor.name,d:b64(a)});
 const mailles=[], dep=o=>{ if(!o.isMesh||!o.geometry)return; const g=o.geometry, m=o.material, bl=o.userData.bloc, C=o.userData.cartes;
   mailles.push({nom:o.name,scene:o.parent&&o.parent===BORDS_LISSES.scene?'lisse':'monde',ro:o.renderOrder,def:m.defines||{},type:m.type,side:m.side,alphaTest:m.alphaTest||0,map:!!m.map,geo:g.uuid,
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
ROUTE = r"""()=>{ const b64=a=>{const u=new Uint8Array(a.buffer,a.byteOffset,a.byteLength);let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode.apply(null,u.subarray(i,i+32768));return btoa(s)};
      const P=PISTE,G=new Float32Array(513*513); let t=performance.now(); for(let j=0;j<513;j++)for(let i=0;i<513;i++)G[j*513+i]=hauteur(i-64,j-384); t=performance.now()-t;
      const e=[]; for(let s=0;s<LONG;s+=3)for(const l of [-2.4,-1.2,.5,1.8,-6,6]){const q=pose(s+.5,l);e.push(q.x,q.z,hauteur(q.x,q.z))}
      const lb=ligneRoute();
      return {X:Array.from(P.X),Z:Array.from(P.Z),H:Array.from(P.H),HFIN:P.HFIN,Y:Array.from(P.Y),W:Array.from(P.W),G:b64(G),ms:t,e:b64(new Float64Array(e)),ligne:Array.from(lb),emp:(window.empreinteTrace?empreinteTrace(P):null),pieces:P.pieces.map(p=>p.titre),PC:Array.from(P.PC)} }"""


def dec(x):
    if isinstance(x,dict) and set(x)>={'t','d'}:
        a=np.frombuffer(base64.b64decode(x['d']),dtype={'Float32Array':'<f4','Float64Array':'<f8','Uint8Array':'u1','Int8Array':'i1','Uint16Array':'<u2','Uint32Array':'<u4','Int32Array':'<i4','Int16Array':'<i2'}[x['t']])
        o={k:v for k,v in x.items() if k not in('t','d')}
        return dict(o,a=a) if o else a
    if isinstance(x,dict): return {k:dec(v) for k,v in x.items()}
    if isinstance(x,list): return [dec(v) for v in x]
    return x


if len(sys.argv) < 2:
    sys.exit(__doc__)
S = Path(sys.argv[2]) if len(sys.argv) > 2 else ICI.parent / "niveau"
S.mkdir(parents=True, exist_ok=True)
with essai.ouvrir("machine=velo&menu_perso=1&cable=0&vent=0&veille=0&leger=1&monde=bd&diag=1&duo=1&h=1080", dossier=sys.argv[1]) as (page, _):
    essai.pas_a_pas(page)
    r = dec(page.evaluate(FORMES))
    q = page.evaluate(ROUTE)
q["G"] = np.frombuffer(base64.b64decode(q["G"]), "<f4").reshape(513, 513)
F=lambda a:np.asarray(a,'<f4')
W=F(r['route']['W'] if 'W' in r['route'] else q['W']); print('W',W.min(),W.max())
assert (W==1).all(); route=np.concatenate([F(q['X']),F(q['Z']),F(q['Y']),F(q['H']),F(r['route']['PENTE']),F(r['route']['COURB']),F(q['ligne']),F(r['bainL'][:1552])])
(S/'route.bin').write_bytes(route.tobytes())
# l'empreinte du tracé (la clé des records)
def emp(X,Z,Y):
    h=2166136261
    js=lambda v:math.floor(v+.5)
    def mix(h,v): return ((h^(v&0xffffffff))*16777619)&0xffffffff
    for v in(1552,1660,1): h=mix(h,v)
    for i in range(0,1552,10):
        for t in(X,Z,Y): h=mix(h,js(float(t[i])))
    d='0123456789abcdefghijklmnopqrstuvwxyz'; s=''
    while h: s=d[h%36]+s; h//=36
    return s
print('empreinte',emp(q['X'],q['Z'],q['Y']),emp(route[:1552],route[1552:3104],route[3104:4656]))
blob=bytearray()
def T(a):
    a=np.ascontiguousarray(a); nom={'float32':'Float32Array','int8':'Int8Array','uint8':'Uint8Array','uint16':'Uint16Array','uint32':'Uint32Array'}[a.dtype.name]
    while len(blob)%8: blob.append(0)
    o=len(blob); blob.extend(a.tobytes()); return {'@':nom,'n':int(a.size),'o':o}
def geo(m,noms):
    return {n:[T(v['a']) , v['n']]+([1] if v['norm'] else []) for n,v in ((n,m['at'][n]) for n in noms)}
def g(nom, reglages=""):   # une forme : son nom et les réglages de sa matière
    L = [m for m in r["mailles"] if m["nom"] == nom and "+".join(sorted(m["def"])) == reglages]
    assert len(L) == 1, (nom, reglages, len(L)); return L[0]
O=dict(feuilles=-2,troncs=-1,route=1,terrain=3,lisse=20); mailles=[]
def pose(m,noms,matiere,ordre,**k):
    d={'matiere':matiere,'ordre':ordre,'a':geo(m,noms),'i':T(m['ix'])}
    if m['bloc']: d['carreaux']=T(F(m['bloc']['boules']))
    d.update(k); mailles.append(d)
P=['position','aSoleil']; N=['position','aOmbre','aSoleil']
m=g('plan','BORD+TILLEULS'); a=m['at']['aBord']; assert (a['a'][1::2]==-1).all(); m['at']['aBord']={'n':1,'norm':False,'a':F(a['a'][0::2])}
f=g('arbres-feuilles'); c=f['cartes']; f['ix']=c['source']; f['bloc']=None
pose(f,['position','offset','uv','pigment','bias','pose'],'feuilles',O['feuilles'],cartes={k:T(c[k]) for k in('x','y','z','r','deb')})
pose(g('arbres-troncs'),['position','pigment'],'troncs',O['troncs'])
D=[m for m in r['mailles'] if m['nom']=='decor']; assert len(D)==2
n=len(D[0]['at']['position']['a'])//3
dec={'at':{k:dict(D[0]['at'][k],a=np.concatenate([D[0]['at'][k]['a'],D[1]['at'][k]['a']])) for k in N},'ix':np.concatenate([D[0]['ix'],D[1]['ix']+n]).astype('<u2'),'bloc':None}
pose(dec,N,'loin',0)
pose(g('touffes'),['position','aC','aS'],'touffes',0)
pose(g('plan','TILLEULS'),P,'sol',O['route'])
pose(g('plan','BORD+TILLEULS'),P+['aBord'],'accotement',O['route'])
pose(g('plan-herbe','TILLEULS'),P,'sol',O['route'],crete='lisseCretes')
pose(g('plan-herbe'),N,'loin',O['route'],crete='lisseCretesLoin')
pose(g('terrain','TILLEULS'),P,'sol',O['terrain'])
pose(g('terrain'),N,'loin',O['terrain'])
pose(g('lisse-route','TILLEULS'),['position','aB','aO','aSoleil'],'lisseRoute',O['lisse'])
pose(g('lisse-aretes'),['position','aB','aN','aM','aO','aC','aD'],'lisseAretes',O['lisse']+1)
pose(g('lisse-traits'),['position','aB','aT','aC'],'lisseTraits',O['lisse']+4)
pan=[]
for m in r['mailles']:
    if not m.get('img'): continue
    im=r['imgs'][m['img']]; px=np.frombuffer(bytes(im['data']),'u1').reshape(im['h'],im['w'],4)[::-1]
    A=np.array(m['mw'],float).reshape(4,4).T; p=m['at']['position']['a'].reshape(-1,3); w=(A@np.c_[p,np.ones(len(p))].T).T[:,:3]
    pan.append({'a':{'position':[T(F(w).ravel()),3],'uv':[T(m['at']['uv']['a']),2]},'i':T(m['ix']),'image':T(px.ravel()),'w':im['w'],'h':im['h'],'loin':im['w']>100})
C=sorted(r['cour'],key=lambda c:-np.hypot(*c['pos'].reshape(-1,3)[:,[0,2]].T).mean()); print('couronnes',[round(float(np.hypot(*c['pos'].reshape(-1,3)[:,[0,2]].T).mean())) for c in C])
d=0; I=[]
for c in C:   # le jeu les peint sans profondeur, autour de la caméra : du triangle le plus loin au plus proche
    t=np.asarray(c['ix']).reshape(-1,3); p=c['pos'].reshape(-1,3)[t].mean(1); I.append((t[np.argsort(-np.hypot(p[:,0],p[:,2]),kind='stable')]+d).ravel()); d+=len(c['pos'])//3
mont={'a':{'position':[T(F(np.concatenate([c['pos'] for c in C]))),3],'teinte':[T(F(np.concatenate([c['teinte'] for c in C]))),3]},'i':T(np.concatenate(I).astype('<u2'))}
G=np.round((q['G'].astype(float)+3)/.004); assert G.min()>=0 and G.max()<65536
tete=json.dumps({'mailles':mailles,'panneaux':pan,'montagnes':mont,'palette':np.round(np.asarray(r['pal'],float),6).tolist(),'relief':T(G.astype('<u2').ravel())},separators=(',',':')).encode()
deb=(4+len(tete)+7)//8*8; tout=struct.pack('<I',len(tete))+tete; tout+=b'\0'*(deb-len(tout))+bytes(blob)
z=gzip.compress(tout,9,mtime=0); (S/'monde.gz').write_bytes(z); print('monde.gz',len(z),'brut',len(tout))
def image(nom):
    v=r['imgs'][nom]; a=np.frombuffer(bytes(v['data']),'u1').reshape(v['h'],v['w'],-1)
    if a.shape[2]==2: a=np.dstack([a,np.zeros(a.shape[:2],'u1')])
    if nom in('ciel','feuilles'): a=a[...,:3]
    b=io.BytesIO(); Image.fromarray(a.copy()).save(b,'WEBP',lossless=True,quality=100,method=6 if a.size<5e6 else 4,exact=True); (S/(nom+'.webp')).write_bytes(b.getvalue()); return nom,len(b.getvalue())
with ThreadPoolExecutor(3) as T3:   # trois images à la fois : la plus grosse prend 40 s à elle seule
    for q in T3.map(image,('chemins','nuages','feuilles','touffes','ciel','grain')): print(*q)
