"""Les ciels : fabrique coureur/vie-ciel-….webp, des nuages sans couleur (le ton, et l'opacité).   python atelier/vie_ciels.py [beau pommele voiles pur couvert]   (~1 min)
Le jeu les peint aux couleurs de l'heure (code/vie/ciels.js) : un seul dessin sert le matin, le soir, la nuit et sous la neige. Même découpe que niveau/nuages.webp : tout le tour, de l'horizon à 42°.
Même style : des aplats au bord net, deux ou trois tons, rien de flou ; les nuages rapetissent vers l'horizon."""
import sys, time
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
import numba as nb
import numpy as np
from PIL import Image

W, H, HAUT = 4096, 768, .7330383; SORTIE = Path(__file__).resolve().parent.parent / "coureur"
U, Y = np.meshgrid((np.arange(W) + .5) / W * 2 * np.pi, (np.arange(H) + .5) / H * HAUT); lisse = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
PT = 2 * np.pi / W   # un point de l'image, en radians
R = 1 / np.tan(Y + .035); X, Z = R * np.cos(U), R * np.sin(U)   # le plafond, vu d'en dessous : le point au-dessus de nous où regarde chaque point de l'image


def bruit(x, z, g):
    h = lambda i, j: np.modf(np.sin(i * 127.1 + j * 311.7 + g * 74.7) * 43758.5453)[0] % 1; i, j = np.floor(x), np.floor(z); u, v = x - i, z - j; u, v = u * u * u * (u * (u * 6 - 15) + 10), v * v * v * (v * (v * 6 - 15) + 10)
    return (h(i, j) * (1 - u) + h(i + 1, j) * u) * (1 - v) + (h(i, j + 1) * (1 - u) + h(i + 1, j + 1) * u) * v


def monts(x, z, g, n=4, gain=.5):
    s = a = 0; k = 1
    for o in range(n): s = s + k * bruit(x * 2 ** o + 17 * o, z * 2 ** o - 31 * o, g + o); a += k; k *= gain
    return s / a


def bord(f, de=1.2):
    """un bord net, large d'un point ou deux, quelle que soit la pente du dessin"""
    gy, gx = np.gradient(f); return np.clip(f / (np.hypot(gx, gy) * de + 1e-5) + .5, 0, 1)


def plus_haut(f, k=.055):
    """le même dessin, vu un peu plus bas : ce qui est au bord d'en bas d'un nuage est à l'ombre"""
    y = np.clip((Y - .004 - k * Y) / HAUT * H - .5, 0, H - 1.001); j = y.astype(int); w = y - j; i = np.arange(W)[None]; return f[j, i] * (1 - w) + f[j + 1, i] * w


# ---------------------------------------------------------------- les cumulus (Kiki, 25/12 : les premiers, des boules empilées, étaient « à revoir ») : un vrai volume, une base plate, un dos bombé ;
# de chaque point de l'image on avance tout droit jusqu'au premier nuage, on regarde s'il est tourné vers le soleil, et on ne garde que trois tons
@nb.njit(cache=True,inline='always')
def hache(i,j,k,g):
    n=(i*374761393+j*668265263+k*2147483647+g*1274126177)&0xffffffff; n=((n^(n>>13))*1274126177)&0xffffffff; return ((n^(n>>16))&0xffff)/65535.
@nb.njit(cache=True)
def boules(x,y,z,g):
    """la distance à la boule la plus proche : des bosses rondes"""
    i0,j0,k0=int(np.floor(x)),int(np.floor(y)),int(np.floor(z)); m=9.
    for i in range(i0-1,i0+2):
        for j in range(j0-1,j0+2):
            for k in range(k0-1,k0+2):
                a=i+.15+.7*hache(i,j,k,g)-x; b=j+.15+.7*hache(i,j,k,g+1)-y; c=k+.15+.7*hache(i,j,k,g+2)-z; d=a*a+b*b+c*c
                if d<m: m=d
    return 1-min(1.,m*1.35)
@nb.njit(cache=True)
def doux(x,z,g):
    i,j=int(np.floor(x)),int(np.floor(z)); u,v=x-i,z-j; u=u*u*u*(u*(u*6-15)+10); v=v*v*v*(v*(v*6-15)+10)
    return (hache(i,j,0,g)*(1-u)+hache(i+1,j,0,g)*u)*(1-v)+(hache(i,j+1,0,g)*(1-u)+hache(i+1,j+1,0,g)*u)*v
@nb.njit(cache=True)
def nuage(x,h,z,g,taille,seuil,epais,detail):
    """> 0 : dans un nuage. h : au-dessus de la base (0 à 1)"""
    c=.60*doux(x/taille,z/taille,g)+.28*doux(x/taille*2.1+7,z/taille*2.1,g+5)+.12*doux(x/taille*.33+3,z/taille*.33,g+9)-seuil
    if c<-.05: return c*3-.02
    f=min(c*4.2,.55+c)+detail*(.40*(boules(x*2.1/taille*1.5,h*epais*2.1/taille*1.5,z*2.1/taille*1.5,g+11)-.62)+.12*(boules(x*4.9/taille*1.5,h*epais*4.9/taille*1.5,z*4.9/taille*1.5,g+17)-.62))
    return f-1.0*h**1.5-(.10 if h<.04 else 0.)*(1-h/.04)
@nb.njit(parallel=True,cache=True)
def tracer(W, H, HAUT, g,taille,seuil,epais,detail,pres,loin,L,su,sy):
    ton=np.ones((H,W)); a=np.zeros((H,W)); prof=np.zeros((H,W))
    for j in nb.prange(H):
        el=(j+.5+sy)/H*HAUT+.030; ta=np.tan(el)
        for i in range(W):
            u=(i+.5+su)/W*2*np.pi; cu,sv=np.cos(u),np.sin(u); r=1/ta; fin=(1+epais)/ta; 
            if r<pres*.6 or r>loin*1.3: continue
            pas=.012*r+.012; avant=-1.
            while r<fin:
                h=(r*ta-1)/epais; s=seuil+.25*max(0.,1-(r-pres*.6)/(pres*.5))+.20*max(0.,(r-loin)/(loin*.3)); d=nuage(r*cu,h,r*sv,g,taille,s,epais,detail)
                if d>0:
                    if avant<0 and r>1/ta+1e-6:
                        r0,r1=r-pas,r
                        for _ in range(7):
                            rm=(r0+r1)/2
                            if nuage(rm*cu,(rm*ta-1)/epais,rm*sv,g,taille,s,epais,detail)>0: r1=rm
                            else: r0=rm
                        r=r1; h=(r*ta-1)/epais
                    e=.05*taille; x,z=r*cu,r*sv; 
                    nx=nuage(x-e,h,z,g,taille,s,epais,detail*.75)-nuage(x+e,h,z,g,taille,s,epais,detail*.75); nz=nuage(x,h,z-e,g,taille,s,epais,detail*.75)-nuage(x,h,z+e,g,taille,s,epais,detail*.75); q=e/epais; nh=nuage(x,max(h-q,.05),z,g,taille,s,epais,detail*.75)-nuage(x,h+q,z,g,taille,s,epais,detail*.75)
                    n=np.sqrt(nx*nx+nz*nz+nh*nh)+1e-9; ec=(nx*L[0]+nh*L[1]+nz*L[2])/n
                    if h<.05: ec=-1.
                    ton[j,i]=ec+.35*(h-.35); a[j,i]=1; prof[j,i]=r; break
                avant=d; r+=pas
    return ton,a,prof


class Toile:
    def __init__(s): s.ton, s.a = np.ones((H, W)), np.zeros((H, W))
    def nuage(s, az, el, l, h, hasard, bosses=9, ton=1., ourle=False):
        """un cumulus : la base plate, des bosses rondes dessus ; az, el : le milieu de sa base ; l, h : sa demi-largeur et sa hauteur (radians). Le soleil vient d'en haut, un peu de côté"""
        n = max(4, int(bosses)); k = h / l; cote = s.cote(az)   # k : ce que vaut une hauteur, comptée en largeurs ; tout se mesure en largeurs
        T = np.clip(np.linspace(-.84, .84, n) + hasard.normal(size=n) * .05, -.88, .88); haut = np.maximum(.10, (1 - np.abs(T - .12 * hasard.normal()) ** 2.1).clip(.0) ** .7 * (.70 + .42 * hasard.random(n))) * k; ray = np.clip(haut * .56, .10, .36) * (.9 + .25 * hasard.random(n)); cy = np.maximum(haut - ray, .02)
        x = (U - az + np.pi) % (2 * np.pi) - np.pi; M = (np.abs(x) < l * 1.45) & (Y > el - .02) & (Y < el + h * 1.35 + .1 * l); j, i = np.nonzero(M); a, b = x[j, i] / l, (Y[j, i] - el) / l; e = PT / l
        d = np.minimum(np.interp(a, T, cy, -1, -1) + .02 - b, 9); o = np.full(len(a), -9.)
        for q in range(n): d = np.maximum(d, ray[q] - np.hypot(a - T[q], b - cy[q]))
        for q in range(n - 1): d = np.maximum(d, ray[q:q + 2].mean() * .92 - np.hypot(a - T[q:q + 2].mean(), b - cy[q:q + 2].mean() * .8))
        # l'ombre : une masse sous le nuage, au dos rond elle aussi
        for q in np.linspace(-.95, .95, n + 2): r = (.17 + .10 * hasard.random()) * min(1, k * 1.5); o = np.maximum(o, r - np.hypot((a - q - .05 * hasard.normal()) * .8, b - .10 * k * hasard.random()))
        d = np.minimum(d, b + .010 * np.sin(a * 9 + az * 40) + .006 * np.sin(a * 21)); m = np.clip(d / (e * 1.5) + .5, 0, 1); w = 1 - np.clip(o / (e * 1.6) + .5, 0, 1)
        pied = np.clip((d + .10) / .02, 0, 1) * (b > .16 * k); s.ton[j, i] = s.ton[j, i] * (1 - pied) if ourle else s.ton[j, i]   # ce qui est juste derrière lui est à l'ombre : les tours se détachent
        s.ton[j, i] = s.ton[j, i] * (1 - m) + (w * ton) * m; s.a[j, i] = np.maximum(s.a[j, i], m)
    cote = staticmethod(lambda az: 1. if np.sin(212 * np.pi / 180 - az) > 0 else -1.)
    def ecrire(s, nom, fondu=(.012, .10)):
        a = s.a * (.0 + 1. * lisse(*fondu, Y)); q = SORTIE / f"vie-ciel-{nom}.webp"; Image.fromarray(np.round(np.dstack([s.ton] * 3 + [a]).clip(0, 1) * 255).astype("u1")).save(q, "WEBP", quality=72, alpha_quality=80, method=6, exact=False); print(f"{nom:9}", q.stat().st_size // 1024, "Ko, couvert à", round(float(s.a[:460].mean() * 100)), "%", flush=True)


def champ(T, h, n, pres, loin, l, serre=1.):
    """un ciel semé de cumulus à la même hauteur, du plus lointain au plus proche, jamais deux l'un sur l'autre de près"""
    L = []; e = 0
    while len(L) < n and e < 40000:
        e += 1; r = np.sqrt(h.random() * (loin ** 2 - pres ** 2) + pres ** 2); az = h.random() * 2 * np.pi; w = l * (.45 + 1.1 * h.random() ** 1.6); p = (r * np.cos(az), r * np.sin(az))
        if all(np.hypot(p[0] - q[0], p[1] - q[1]) > serre * (w + q[2]) for q in L): L.append((*p, w, r, az))
    for x, z, w, r, az in sorted(L, key=lambda q: -q[3]): el = np.arctan(1 / r) - .035; T.nuage(az, max(.004, el), w / r, w / r * (.48 + .36 * h.random()), h, 4 + 3 * w / l)


def cumulus(nom, hasard, taille, seuil, epais, pres, loin, fondu):
    """taille : celle des nuages ; seuil : plus il est haut, plus il y a de bleu ; epais : leur hauteur ; pres, loin : où il y en a (1 = la hauteur de leur base au-dessus de nous)"""
    A, E = np.radians(212), np.radians(34); L = np.array([np.cos(A) * np.cos(E), np.sin(E), np.sin(A) * np.cos(E)]); T = np.zeros((H, W)); Q = np.zeros((H, W))
    for u, v in ((-.25, -.25), (.25, .25), (-.25, .25), (.25, -.25)): t, a, _ = tracer(W, H, HAUT, hasard, taille, seuil, epais, 1., pres, loin, L, u, v); T += np.where(t > .38, 1., np.where(t > -.05, .62, .22)) * a; Q += a
    s = Toile(); s.ton, s.a = np.where(Q > 0, T / np.maximum(Q, 1), 1), Q / 4; s.ecrire(nom, fondu)


def beau():
    """le beau temps : des cumulus au dos bombé, à la base plate, beaucoup de bleu"""
    cumulus("beau", 3, 1.2, .635, .8, 3., 15., (.0, .05))


def pur():
    """presque rien : un grand ciel vide, et quelques longs nuages plats, couchés au ras de l'horizon (Kiki, 25/12 : les petites boules seules au milieu du ciel étaient « à revoir »)"""
    T = Toile(); h = np.random.default_rng(11); onde = lambda a, g, k: monts(a * k + 40, np.zeros_like(a) + g * 1.7, 3, 4, .6); J = slice(0, int(.32 / HAUT * H)); L = []
    for az in np.arange(8) * 2 * np.pi / 8:   # huit bancs tout autour, un long et parfois un ou deux courts, à côté et un peu plus haut, jamais empilés
        m = az + h.normal() * .16; e = .100 + .080 * h.random() ** 1.3; l = .20 + .22 * h.random(); L.append((m, e, l)); c = h.choice((-1, 1)); L += [(m + c * (l * (.55 + .5 * q) + .06 * h.random()), e + .026 + .022 * q + .012 * h.random(), l * (.42 - .14 * q)) for q in range(int(h.integers(0, 3)))]
    for m, e, l in sorted(L, key=lambda q: -q[1]):
        g = h.random() * 90; x = ((U[:1] - m + np.pi) % (2 * np.pi) - np.pi) / l; b = Y[J, :1] - e; r = np.maximum(0, np.abs(x) + .22 * (onde(x, g + 7, 2.2) - .5)); env = np.clip(1 - r ** 1.5, 0, 1); f = l / .3
        dos = (.007 + .010 * f) * env ** .7 * np.clip(2.6 * onde(x, g, 5. * f) - .55, .12, 1.7); ventre = -.0030 * env * (.3 + 1.4 * onde(x, g + 3, 4. * f)); d = np.where(np.abs(x) < 1.15, np.minimum(dos - b, b - ventre), -1); a = np.clip(d / (PT * 1.3) + .5, 0, 1) * (env > .02)
        w = np.clip((b - ventre - .0035 - (dos - ventre) * .22 * onde(x + .04, g + 5, 7. * f)) / (PT * 1.5) + .5, 0, 1); T.ton[J] = T.ton[J] * (1 - a) + (.60 + .40 * w) * a; T.a[J] = np.maximum(T.a[J], a)
    T.ecrire("pur", (.0, .02))


def pommele():
    """le ciel pommelé : des petits pavés en rangs, serrés ici, plus rares là"""
    T = Toile(); x, z = X * .92 + Z * .39, Z * .92 - X * .39; x, z = x + .35 * monts(X * .7, Z * .7, 3, 2), z + .5 * monts(X * .7 + 9, Z * .7, 5, 2); c = .55 * monts(x * 2.6, z * 4.2, 1, 2, .35) + .45 * (.5 + .5 * np.sin(z * 9.5 + 2.2 * bruit(x * 1.1, z * .6, 8)) * np.sin(x * 5.6 + 3 * bruit(x * .5, z * 2, 6)))
    f = c - .50 - .34 * (.52 - monts(X * .22 + 5, Z * .22, 13, 2)) * 2.2 - .10 * lisse(5, 14, R); T.a = bord(f); T.ton = .55 + .45 * np.maximum(bord(plus_haut(f, .030) + .006), lisse(.16, .06, Y));  T.ecrire("pommele", (.035, .14))


def voiles():
    """des cirrus : de longs cheveux blancs, peignés par le vent d'en haut"""
    T = Toile(); w = monts(X * .25, Z * .25, 2, 3); x, z = X * .80 + Z * .60 + w * 1.6, Z * .80 - X * .60 + w * 2.2; g = monts(X * .20 + 11, Z * .20, 31, 2); f = .62 * monts(x * .34, z * 3.1, 41, 3, .55) + .38 * monts(x * .9, z * 7.5, 47, 2) - .575 - .55 * (.50 - g) - .06 * lisse(5, 13, R)
    T.a = .50 * bord(f + .035) + .42 * bord(f - .030); T.ton = np.ones_like(f); champ(T, np.random.default_rng(3), 14, 8, 15, .7, 1.6); T.ecrire("voiles", (.02, .11))


def couvert():
    """la pluie : un plafond bas, sans un trou, des ventres plus sombres qui avancent"""
    T = Toile(); w = monts(X * .55, Z * .55, 51, 2); f = monts(X * .50 + .9 * w, Z * .72 + .7 * w, 61, 4, .48); g = monts(X * .9 + 5, Z * 1.3 + w, 71, 3); T.a[:] = 1; T.ton = .30 + .36 * bord(f - .47 + .02) + .20 * bord(f - .585) - .22 * bord(.40 - f) + .10 * bord(g - .60); T.ton = T.ton * lisse(.03, .16, Y) + .72 * (1 - lisse(.03, .16, Y)); T.ecrire("couvert", (.0, .012))


CIELS = dict(beau=beau, pommele=pommele, voiles=voiles, pur=pur, couvert=couvert)
def un(n): t = time.time(); CIELS[n](); return n, time.time() - t


if __name__ == "__main__":
    with ProcessPoolExecutor(3) as E:
        for n, t in E.map(un, sys.argv[1:] or CIELS): print(f"{n:9} {t:.1f} s")
