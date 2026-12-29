"""Essai de netteté (29/12) : le petit col avec moins de plantes, sur une copie (dist/net-<nom>-decor), page dist/net-<nom> ; morceaux 2 et 5 seulement. À ouvrir avec ?msaa=1.   python outils/eclaircir.py c2 40 40 .6 2
    eclaircir.py nom seuil_feuilles seuil_herbe rayon reste : en plus, dans l'herbe simple, une touffe ne reste que si moins de `reste` autres sont gardées à `rayon` m d'elle (les fleurs restent toutes)"""
import sys, shutil, time
from pathlib import Path
import numpy as np
from scipy.spatial import cKDTree
R=Path(__file__).resolve().parents[1]; sys.path[:0]=[str(R),str(R/"outils"),str(R/"atelier")]
import couches, fabriquer
from col_roules import LONG, ROULES
nom,sf,sh,ray,reste=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),float(sys.argv[4]),int(sys.argv[5]); t=time.time(); d=R/f"dist/net-{nom}-decor"; shutil.rmtree(d,ignore_errors=True); shutil.copytree(R/"niveau-col",d/"niveau-col")
page=fabriquer.page(R/f"dist/net-{nom}").parent; couches.ICI=d; ranger=couches.ranger
def clair(m,loin):
    if m["matiere"]=="jherbe":
        P=m["a"]["position"][0].reshape(-1,4,3)[:,0]; e=m["a"]["aC"][0].reshape(-1,4,4)[:,0,3]&7; W=m["a"]["aQ"][0].reshape(-1,4,4)[:,0,2]/100.
        L=cKDTree(P[:,[0,2]]).query_ball_point(P[:,[0,2]],ray); garde=np.zeros(len(P),bool); o=np.lexsort((-W,e<3)); 
        for c in o: garde[c]= e[c]>=3 or garde[L[c]].sum()<reste
        loin=np.where(garde,loin,0); print(nom,"touffes gardees",round(garde.mean()*100),"%")
    return ranger(m,loin)
couches.ranger=clair
for k in (2,5): print(nom,couches.un((k,"col",str(page),f"(q.al === 51 ? {sh} : {sf})",ROULES[k],LONG)),flush=True)
fabriquer.page(R/f"dist/net-{nom}",decor=(d/"niveau-col").relative_to(R).as_posix()); print(nom,f"{time.time()-t:.0f} s")
