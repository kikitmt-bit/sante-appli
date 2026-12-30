"""Une page presque vide sur l'écran du vélo, sans le jeu : a-t-elle aussi des accrocs ?  python outils/velo/temoin.py --libre [300]
30/12, 299 s : 29,1 images/s, 0,2 % en retard, un trou de 6 trames, comme ceux du jeu. Celui-là vient sans doute de Chrome, qui mesure sa mémoire (vu une fois sur le fait, attraper.py) ; les deux qui se suivent à 106 s, du deuxième cycliste ajouté par la mesure."""
import json, os, sys, time
from pathlib import Path
ICI = Path(__file__).resolve().parent; sys.path.insert(0, str(ICI)); import cdp, ecran, tour  # noqa: E401, E402
PAGE = r"""<!DOCTYPE html><meta charset="utf-8"><title>temoin</title><style>html,body{margin:0;background:#000;overflow:hidden}canvas{width:100vw;height:100vh;display:block}</style><canvas width="1920" height="1080"></canvas><script>
const c=document.querySelector("canvas"),g=c.getContext("webgl2",{antialias:false,alpha:false}),N=+(new URLSearchParams(location.search).get("n")||24);
const s=(t,x)=>{const o=g.createShader(t);g.shaderSource(o,x);g.compileShader(o);return o},p=g.createProgram();
g.attachShader(p,s(g.VERTEX_SHADER,"#version 300 es\nvoid main(){vec2 a=vec2(gl_VertexID&1,gl_VertexID>>1)*4.-1.;gl_Position=vec4(a,0.,1.);}"));
g.attachShader(p,s(g.FRAGMENT_SHADER,"#version 300 es\nprecision mediump float;uniform float t;out vec4 o;void main(){float a=t;for(int i=0;i<"+N+";i++)a=fract(sin(a+gl_FragCoord.x*.001)*1.7+.3);o=vec4(vec3(.2+.1*a),1.);}"));
g.linkProgram(p);g.useProgram(p);const u=g.getUniformLocation(p,"t");window.pret=g.getProgramParameter(p,g.LINK_STATUS);window.F=[];let k=0;
const f=t=>{requestAnimationFrame(f);if(k++&1)return;F.push(performance.now());g.uniform1f(u,(k%600)/600);g.drawArrays(g.TRIANGLES,0,3)};requestAnimationFrame(f);
</script>"""
if "--libre" not in sys.argv: raise SystemExit("Demande d'abord à Kiki si le vélo est libre, puis relance avec --libre.")
sec = int(sys.argv[-1]) if sys.argv[-1].isdigit() else 300; d = ICI.parents[1] / "dist/temoin"; d.mkdir(parents=True, exist_ok=True); (d / "index.html").write_text(PAGE, "utf8")
cdp.adb("connect", cdp.VELO); srv = tour.serveur({"temoin": d}); os.environ["PORT_PC"] = str(srv.server_address[1]); cdp.preparer()
try:
    tour.sh("input keyevent KEYCODE_WAKEUP"); tour.sh(f"am start -a android.intent.action.VIEW -d 'http://localhost:8780/temoin/?t={int(time.time())}' com.android.chrome"); time.sleep(6)
    assert tour.evaluer("window.pret"), "la page témoin ne dessine pas"
    tour.evaluer("document.documentElement.requestFullscreen({navigationUI: 'hide'})", geste=True); time.sleep(5); print(json.dumps(ecran.releve(sec)))
finally: tour.rendre(srv)
