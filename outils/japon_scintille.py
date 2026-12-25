"""Le parcours japonais, ce qui clignote :   python outils/japon_scintille.py [morceaux]
La même image, la caméra décalée de 2 mm, tous les 6 m : ce qui change d'un coup en paquet, ce sont deux faces au même endroit, ou un dessin plus fin qu'un point. Une ligne par morceau : (force sur 81, points, mètre, x, y) ;
l'image, avec ces points en rose, dans dist/scintille/. Un brin d'herbe tout près ou une touffe de feuilles lointaine, c'est normal."""
import sys, json, base64, numpy as np, cv2
from pathlib import Path
ICI = Path(__file__).resolve().parent.parent; sys.path[:0] = [str(ICI), str(ICI / 'outils'), str(ICI / 'atelier')]; sys.stdout.reconfigure(encoding='utf8')
import essai, fabriquer; from japon_roules import ROULES
D=ICI/'dist/scintille'; D.mkdir(exist_ok=True); page=fabriquer.page(ICI/'dist'/next((a[7:] for a in sys.argv if a.startswith('--page=')), 'japon'), 'niveau-japon').parent; L=[]
for k in [int(a) for a in sys.argv[1:] if a.isdigit()] or range(9):
    u0,u1=ROULES[k]
    with essai.ouvrir(f"diag=1&fige&s={max(u0,5)}&adversaires=0&morceaux={k}",dossier=page,taille=(1280,720),avant="window.__couleurs = 1; ") as (p,_):
        p.evaluate("(async () => { const k = +PARAMS.get('morceaux'); for (let i = 0; i < 900 && !(MORCEAU.L[k] && MORCEAU.L[k].pret); i++) { rangerMorceaux(); await new Promise(r => setTimeout(r, 100)); } })()"); essai.pas_a_pas(p); p.set_default_timeout(280000)
        p.evaluate("""() => { const gl = renderer.getContext(); window.__sc = s => { __b.pose(s, 3); const {W, H} = __b, lire = () => { dessiner(); const A = new Uint8Array(W * H * 4); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, A); return A; }, X = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0);
          const A = lire(), M = new Uint8Array(W * H); for (const [d, h] of [[.002, 0], [-.002, .001], [.001, -.002]]) { const q = camera.position.clone(); camera.position.addScaledVector(X, d); camera.position.y += h; camera.updateMatrixWorld(true); const B = lire(); camera.position.copy(q); camera.updateMatrixWorld(true); for (let i = 0, j = 0; j < M.length; i += 4, j++) if (Math.max(Math.abs(A[i] - B[i]), Math.abs(A[i + 1] - B[i + 1]), Math.abs(A[i + 2] - B[i + 2])) > 38) M[j] = 255; }
          const b = a => { let o = ''; for (let i = 0; i < a.length; i += 32768) o += String.fromCharCode(...a.subarray(i, i + 32768)); return btoa(o); }; return [W, H, b(M), b(A)]; }; }""")
        for s in np.arange(max(u0,4),u1,6.):
            W,H,m,a=p.evaluate("s=>__sc(s)",float(s)); m=np.frombuffer(base64.b64decode(m),'u1').reshape(H,W)[::-1]; mm=(m>0).astype('f4'); mm[320:710,430:610]=0; d=cv2.boxFilter(mm,-1,(9,9),normalize=False); v=float(d.max())
            if v>=48:
                y,x=np.unravel_index(d.argmax(),d.shape); L.append((round(v),int((d>=48).sum()),int(s),int(x),int(y))); im=np.frombuffer(base64.b64decode(a),'u1').reshape(H,W,4)[::-1,:,2::-1].copy(); im[m>0]=(255,0,255); cv2.imwrite(str(D/f'{int(s)}.jpg'),im)
        print(k,'endroits :',sum(1 for l in L if u0<=l[2]<u1),sorted([l for l in L if u0<=l[2]<u1],key=lambda l:-l[1])[:8],flush=True)
