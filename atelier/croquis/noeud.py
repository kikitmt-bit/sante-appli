"""Le croquis du lacet noué : la vraie route, l'épingle de l'est remplacée par une boucle qui passe sous puis sur elle-même. -> noeud.png (en volume), noeud_plan.png (vu du ciel)"""
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from pathlib import Path
J=str(Path(__file__).resolve().parents[2])+'/'; O=J+'dist/'
a=np.fromfile(J+'niveau/route.bin','<f4').reshape(8,-1); X,Z,Y=a[:3].astype(float); N=len(X)
R=18; cx,zc=190,-146+R; i0,i1=264,346
arc=lambda cx,cz,r,t0,t1,n: [(cx+r*np.cos(t),cz+r*np.sin(t)) for t in np.linspace(t0,t1,n)]
P=[(X[s],Z[s]) for s in range(230,262,4)]+[(160,-145.6),(172,-146),(181,-146)]+arc(cx,zc,R,-np.pi/2,np.pi,40)+[(172,-137),(172,-146),(172,-155)]+arc(172-R,-185.5+R+.6,R,0,-np.pi/2,14)+[(X[s],Z[s]) for s in range(346,384,4)]
P=np.array(P); d=np.r_[0,np.cumsum(np.hypot(*np.diff(P,axis=0).T))]; t=np.arange(0,d[-1],1.); x=np.interp(t,d,P[:,0]); z=np.interp(t,d,P[:,1])
k=np.ones(9)/9; xs=np.convolve(np.pad(x,4,'edge'),k,'valid'); zs=np.convolve(np.pad(z,4,'edge'),k,'valid'); x,z=xs,zs; n=len(x)
y=Y[230]+(np.arange(n))*.072
D=np.hypot(x[:,None]-x[None],z[:,None]-z[None])+1e3*(abs(np.arange(n)[:,None]-np.arange(n)[None])<40); q,p=sorted(np.unravel_index(D.argmin(),D.shape))
print('croisement',q,p,'de route entre les deux',p-q,'hauteur',round(y[p]-y[q],1)); plus=n-(384-4-230); print('mètres en plus',plus,'montée en plus',round(y[-1]-Y[380],1))
pont=abs(np.arange(n)-p)<=17
# --- le sol : la pente de la montagne, taillée pour la route
gx=np.arange(118,222,1.5); gz=np.arange(-216,-94,1.5); GX,GZ=np.meshgrid(gx,gz); G=15.5+.27*(-146-GZ)*(GZ<-146)+.02*(GX-150)
for i in list(np.where(~pont)[0][::-1]):
    dd=np.hypot(GX-x[i],GZ-z[i]); m=np.maximum(0,dd-4.6)*.75; G=np.clip(G,y[i]-m,y[i]+m)
az=np.radians(28); el=np.radians(33); S=17; W0,H0=2000,1300
def pr(x,y,z):
    X1=x-172; Z1=z+148; dep=X1*np.cos(az)+Z1*np.sin(az); lat=-X1*np.sin(az)+Z1*np.cos(az)   # on regarde vers +x : le cycliste arrive de face au pont
    return W0/2+lat*S, H0*.60-(dep*np.sin(el)+(y-19)*np.cos(el))*S, dep
F=[]
L=np.array([-.45,.8,.4]); L/=np.linalg.norm(L)
def face(pts,c,ombre=True,rec=0,trait=None):
    pts=np.array(pts,float); nn=np.cross(pts[1]-pts[0],pts[2]-pts[0]); nn/=np.linalg.norm(nn)+1e-9; nn*=1 if nn[1]>=0 else -1
    q=pr(pts[:,0],pts[:,1],pts[:,2]); s=.72+.36*max(0,float(nn@L)) if ombre else 1
    F.append((float(np.mean(q[2]))-rec,[(float(u),float(v)) for u,v in zip(q[0],q[1])],tuple(int(min(255,v*s)) for v in c),trait))
for i in range(len(gz)-1):
    for j in range(len(gx)-1):
        h=G[i,j]; k=np.clip((h-14)/22,0,1); c=np.array([142,168,86])*(1-k)+np.array([206,188,98])*k
        face([(gx[j],G[i,j],gz[i]),(gx[j+1],G[i,j+1],gz[i]),(gx[j+1],G[i+1,j+1],gz[i+1]),(gx[j],G[i+1,j],gz[i+1])],c)
tx=np.gradient(x); tz=np.gradient(z); l=np.hypot(tx,tz); nx,nz=-tz/l,tx/l; w=2.6
b=lambda i,e,h=0:(x[i]+nx[i]*e,y[i]+h,z[i]+nz[i]*e)
for i in range(n-1):
    r=2.2 if not pont[i] else 3.2
    face([b(i,-w,.12),b(i+1,-w,.12),b(i+1,w,.12),b(i,w,.12)],(98,97,112),False,r)
    if i%6<3: face([b(i,-.12,.16),b(i+1,-.12,.16),b(i+1,.12,.16),b(i,.12,.16)],(236,226,190),False,r+.3)
    if pont[i]:
        u=(i-p)/17*1.5; f=abs(((u+.5)%1)-.5)*2   # trois arches
        for e in (-w-.5,w+.5):
            ar=2.6+5.2*np.sqrt(max(0,1-f*f*1.12)) if f<.94 else 0
            sol=[float(G[abs(gz-(z[k]+nz[k]*e)).argmin(),abs(gx-(x[k]+nx[k]*e)).argmin()])-.6 for k in (i,i+1)]
            bas=[max(so,y[i]-1.5) if ar>2.7 else so for so in sol]
            face([b(i,e,.95),b(i+1,e,.95),(b(i+1,e)[0],bas[1],b(i+1,e)[2]),(b(i,e)[0],bas[0],b(i,e)[2])],(214,196,164),True,3.3 if e*(nx[i]*np.cos(az)+nz[i]*np.sin(az))<0 else 2.4)
F.sort(key=lambda f:-f[0]); im=Image.new('RGB',(W0,H0),(247,241,222)); g=ImageDraw.Draw(im)
for _,qq,c,_t in F: g.polygon(qq,fill=c,outline=c)
font=ImageFont.truetype('C:/Windows/Fonts/arialbd.ttf',44)
def rond(i,txt,dy=0,dx=0):
    u,v,_=pr(x[i],y[i],z[i]); u+=dx; v+=dy; g.ellipse((u-34,v-34,u+34,v+34),fill=(224,92,44),outline=(28,36,51),width=5); g.text((u,v),txt,font=font,fill='white',anchor='mm')
rond(q-22,'1'); rond((q+p)//2-6,'2'); rond(p,'3',-52)
im.resize((1400,910),Image.LANCZOS).save(O+'noeud.png')
# --- vu du ciel : tout le circuit
K=3.4; ox,oz=-30,-320; w2,h2=int(420*K),int(430*K); im=Image.new('RGB',(w2,h2),(247,241,222)); g=ImageDraw.Draw(im); f=lambda x,z:[((a-ox)*K,(b-oz)*K) for a,b in zip(x,z)]
[g.ellipse((a-8.5,b-8.5,a+8.5,b+8.5),fill=(98,97,112)) for a,b in f(X,Z)]; g.line(f(X[i0:i1],Z[i0:i1]),fill=(247,241,222),width=21); g.line(f(X[i0:i1],Z[i0:i1]),fill=(200,194,178),width=5)
u=slice(30,n-30); g.line(f(x[u],z[u]),fill=(224,92,44),width=17,joint='curve'); g.line(f(x[p-9:p+9],z[p-9:p+9]),fill=(28,36,51),width=27); g.line(f(x[p-10:p+10],z[p-10:p+10]),fill=(224,92,44),width=17)
s=ImageFont.truetype('C:/Windows/Fonts/arialbd.ttf',38)
for m,txt,dx,dz in ((0,'Départ',62,0),(790,'Le col',30,-34),(1150,'La descente',-250,0)): q0=f([X[m]],[Z[m]])[0]; g.text((q0[0]+dx,q0[1]+dz),txt,font=s,fill=(28,36,51),anchor='lm'); m%790==0 and g.ellipse((q0[0]-15,q0[1]-15,q0[0]+15,q0[1]+15),fill=(28,36,51))
im.resize((w2//2,h2//2),Image.LANCZOS).save(O+'noeud_plan.png'); print(im.size)
