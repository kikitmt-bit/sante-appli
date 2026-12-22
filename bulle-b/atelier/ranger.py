import pickle,numpy as np,json,gzip,io,base64,math
from pathlib import Path
from PIL import Image
r=pickle.load(open('capture.pkl','rb')); q=pickle.load(open('capture2.pkl','rb')); S=Path('niveau'); S.mkdir(exist_ok=True)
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
M={(m['nom'],m['mat'],m['ro']):m for m in r['mailles'] if m['mat']!='0EE2' and m['nom'] not in('decor','')}
g=lambda nom,mat:next(m for m in r['mailles'] if m['nom']==nom and m['mat']==mat)
O=dict(feuilles=-2,troncs=-1,route=1,terrain=3,lisse=20); mailles=[]
def pose(m,noms,matiere,ordre,**k):
    d={'matiere':matiere,'ordre':ordre,'a':geo(m,noms),'i':T(m['ix'])}
    if m['bloc']: d['carreaux']=T(F(m['bloc']['boules']))
    d.update(k); mailles.append(d)
P=['position','aSoleil']; N=['position','aOmbre','aSoleil']
m=g('plan','F20C'); a=m['at']['aBord']; assert (a['a'][1::2]==-1).all(); m['at']['aBord']={'n':1,'norm':False,'a':F(a['a'][0::2])}
f=g('arbres-feuilles','C06B'); c=f['cartes']; f['ix']=c['source']; f['bloc']=None
pose(f,['position','offset','uv','pigment','bias','pose'],'feuilles',O['feuilles'],cartes={k:T(c[k]) for k in('x','y','z','r','deb')})
pose(g('arbres-troncs','06FE'),['position','pigment'],'troncs',O['troncs'])
D=[m for m in r['mailles'] if m['nom']=='decor']; assert len(D)==2
n=len(D[0]['at']['position']['a'])//3
dec={'at':{k:dict(D[0]['at'][k],a=np.concatenate([D[0]['at'][k]['a'],D[1]['at'][k]['a']])) for k in N},'ix':np.concatenate([D[0]['ix'],D[1]['ix']+n]).astype('<u2'),'bloc':None}
pose(dec,N,'loin',0)
pose(g('touffes','1A0D'),['position','aC','aS'],'touffes',0)
pose(g('plan','0F50'),P,'sol',O['route'])
pose(g('plan','F20C'),P+['aBord'],'accotement',O['route'])
pose(g('plan-herbe','0F50'),P,'sol',O['route'],crete='lisseCretes')
pose(g('plan-herbe','CB53'),N,'loin',O['route'],crete='lisseCretesLoin')
pose(g('terrain','0F50'),P,'sol',O['terrain'])
pose(g('terrain','CB53'),N,'loin',O['terrain'])
pose(g('lisse-route','5266'),['position','aB','aO','aSoleil'],'lisseRoute',O['lisse'])
pose(g('lisse-aretes','3798'),['position','aB','aN','aM','aO','aC','aD'],'lisseAretes',O['lisse']+1)
pose(g('lisse-traits','0765'),['position','aB','aT','aC'],'lisseTraits',O['lisse']+4)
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
import struct
deb=(4+len(tete)+7)//8*8; tout=struct.pack('<I',len(tete))+tete; tout+=b'\0'*(deb-len(tout))+bytes(blob)
z=gzip.compress(tout,9,mtime=0); (S/'monde.gz').write_bytes(z); print('monde.gz',len(z),'brut',len(tout))
import sys
if 'images' not in sys.argv: sys.exit()
for nom in('chemins','grain','feuilles','touffes','nuages','ciel'):
    v=r['imgs'][nom]; a=np.frombuffer(bytes(v['data']),'u1').reshape(v['h'],v['w'],-1)
    if a.shape[2]==2: a=np.dstack([a,np.zeros(a.shape[:2],'u1')])
    if nom in('ciel','feuilles'): a=a[...,:3]
    b=io.BytesIO(); Image.fromarray(a.copy()).save(b,'WEBP',lossless=True,quality=100,method=6 if a.size<5e6 else 4,exact=True); (S/(nom+'.webp')).write_bytes(b.getvalue()); print(nom,len(b.getvalue()))
