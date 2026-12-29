"""Que faisait la page quand l'écran du vélo a eu un trou ? python outils/velo/accrocs.py --libre dist/page <mètre> <secondes> [réglages, "&chauffe=0"]

Pour chaque trou de quatre trames ou plus : ce que le jeu envoyait à la carte graphique à ce moment-là (29/12 : c'est ainsi qu'on a trouvé la première écriture dans une image neuve).
Un départ au milieu du circuit charge deux décors d'un coup : les trous avant 0 ms, et ceux du premier décor lu ensuite, viennent de là. Pour juger un vrai changement de décor, partir de 0. Essayer une opération seule : OPS=fichier.js, joué dans la page."""
import sys,os,json,time,concurrent.futures; from pathlib import Path; sys.path[:0]=["outils/velo"]; import tour,cdp,ecran
if "--libre" not in sys.argv: raise SystemExit("Demande d'abord à Kiki si le vélo est libre, puis relance avec --libre.")
sys.argv.remove("--libre")
d,de,sec=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]); plus=sys.argv[4] if len(sys.argv)>4 else ""
ESPION="""(() => { const J = window.__J = [], gl = renderer.getContext(); const note = (n, t) => { const f = performance.now(); J.push([+(t).toFixed(1), +(f - t).toFixed(1), n]); };
 for (const n of ["poserPaquet", "ouvrirPaquet", "noterMorceau", "montrerMorceau", "dessiner", "oublierMorceau"]) { let f; try { f = eval(n); } catch (e) { continue; } const g = (...a) => { const t = performance.now(), r = f(...a); if (performance.now() - t > (n === "dessiner" ? 14 : 3)) note(n, t); return r; }; eval(n + " = g"); }
 for (const n of ["generateMipmap", "texSubImage2D", "bufferSubData", "bufferData", "compileShader", "linkProgram"]) { const f = gl[n].bind(gl); gl[n] = (...a) => { const t = performance.now(), r = f(...a); if (n !== "bufferSubData" && n !== "texSubImage2D" || performance.now() - t > 3) note(n, t); return r; }; }
 for (const n of ["envoyerSol", "lireMonde", "envoyerMailles", "preparerJeu", "lireMorceau", "oublierMorceau"]) { let f; try { f = eval(n); } catch (e) { continue; } const g = async (...a) => { note("> " + n, performance.now()); try { return await f(...a); } finally { note("< " + n, performance.now()); } }; try { eval(n + " = g"); } catch (e) { J.push([0, 0, "pas " + n]); } }
 { const f = demander; demander = async (m, ...a) => { const t = performance.now(), r = await f(m, ...a); J.push([+t.toFixed(1), +(performance.now() - t).toFixed(1), "fil " + m[0] + (m[0] === "bande" ? " " + m[1] : "")]); return r; }; const g = lireFichier; lireFichier = async (...a) => { const t = performance.now(), r = await g(...a); J.push([+t.toFixed(1), +(performance.now() - t).toFixed(1), "fichier " + a[0]]); return r; }; }
 { const f = gl.texSubImage2D, g = gl.bufferSubData; gl.texSubImage2D = (...a) => { note("bande", performance.now()); return f(...a); }; gl.bufferSubData = (...a) => { note("octets " + Math.round((a[4] || a[2].byteLength) / 1024), performance.now()); return g(...a); }; }
 try { new PerformanceObserver(l => l.getEntries().forEach(e => J.push([+e.startTime.toFixed(1), Math.round(e.duration), "longue"]))).observe({entryTypes: ["longtask"]}); } catch (e) {} return 1; })()"""
cdp.adb("connect",cdp.VELO); tour.EN_PLUS["page"]="&tous=0"+plus; srv=tour.serveur({"page":Path(d)}); os.environ["PORT_PC"]=str(srv.server_address[1]); cdp.preparer(); T={}
try:
    tour.ouvrir("page"); tour.evaluer(ESPION)
    if os.environ.get('OPS'): print('webgl2', tour.evaluer(open(os.environ['OPS'],encoding='utf-8').read()))
    a=time.time(); p0=tour.evaluer("performance.now()"); b=time.time(); u=float(tour.sh("cat /proc/uptime").split()[0])*1000; c=time.time(); dec=u-((b+c)/2-(a+b)/2)*1000-p0
    with concurrent.futures.ThreadPoolExecutor(2) as ex:
        pg=ex.submit(tour.evaluer,tour.TOUR%(tour.VITESSE,de,sec*1000),sec+40); time.sleep(2); r0=time.time(); v=ecran.releve(sec-3,T); r=pg.result()
    J=tour.evaluer("window.__J",20)
finally: tour.rendre(srv)
F=r["F"]; deb=v["debut_ms"]; per=T["per_ms"]; im=[i[0] for i in T["images"]]; print({k:v[k] for k in ("images_par_s","en_retard_pct","en_trames")})
js=[(t,u2-t) for (_,t,_),(_,u2,_) in zip(F,F[1:])]
import numpy as np
A=np.array([deb+x-dec for x in im]); X=np.array([t for t,_ in js]); G=[(A[i],round((A[i+1]-A[i])/per)) for i in range(len(A)-1)]
for t,k in G:
    if k>=4: s=np.interp(t,[f[1] for f in F],np.unwrap([f[0] for f in F])); print(f"TROU {k} trames à {t-F[0][1]:.0f} ms (vers {s:.0f} m) :", [q for q in J if -200<q[0]-t<120 and not q[2].startswith('octets')][:16], "images js longues", [(round(x-t),round(y)) for x,y in js if y>42 and -300<x-t<200])
print("étapes :", [(round(q[0]-F[0][1]),q[1],q[2]) for q in J if q[2][0] in "<>" or q[2][:4] in ("fich","fil ") and q[2]!="fil plie" and (q[1]>25 or "image" in q[2]) or q[2] in ("generateMipmap","poserPaquet","montrerMorceau","longue","bufferData")][:60])

for q in J:
    if q[2][:2]=="X ": print(f"{q[2][2:]:20s} js {q[1]:6.1f} ms  trames :", [k for g,k in G if -40<g-q[0]<160])
print("mémoire :", [(round((q[0]-F[0][1])/1000,1),q[2]) for q in J if q[2][:2]=="M "][:60])
print("trous à (s) :", [(round((t-F[0][1])/1000,1),k) for t,k in G if k>=4 and t>F[0][1]])
