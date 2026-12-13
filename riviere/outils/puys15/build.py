from pathlib import Path as P
import sys,re,base64,os
here=P(__file__).resolve().parent
lib=P(sys.argv[1]).resolve()
out=P(sys.argv[2]).resolve()
os.chdir(here.parents[2])
sys.path.insert(0,str(P("riviere").resolve()))
import page
page.habitant=page.planche=lambda *a:None
src=page.page(donnees={'params':dict(monde='bd',diag='1',duo='1',cable='0',puys='1',force='1',pokemon='0')},niveau='velo-col',velo=True)

def script(p):return '<script>'+p.read_text('utf8').replace('</script','<\\/script')+'</script>\n'
libs=''.join(script(lib/(n+'.js')) for n in ('three.min','GLTFLoader','SkeletonUtils','BufferGeometryUtils'))+''.join(script(P('velo/jeu/'+n+'.js')) for n in ['coureur','gabarit','figurine','velopop'])
libs+='<script>THREE.GLTFLoader.prototype.load=function(url,ok,progress,ko){this.parse(Uint8Array.from(atob("'+base64.b64encode(P('velo/modeles/grimpeur.glb').read_bytes()).decode()+'"),c=>c.charCodeAt(0)).buffer,"",ok,ko)}</script>'
src=re.sub(r'<script src="https://cdnjs[^>]+></script>',lambda m:libs,src,count=1)
src=src.replace('function scriptCoureur(src) {','function scriptCoureur(src) { return Promise.resolve();')
src=src.replace('const PARAMS = new URLSearchParams(location.search);','const PARAMS = new URLSearchParams("diag=1&monde=bd&duo=1&puys=1&cable=0");if(new URLSearchParams(location.hash.slice(1)).get("bois")==="0")PARAMS.set("lisiere","0");')
src=src.replace('localStorage','window.__puysStore')
src=src.replace('<head>',"""<head><script>window.__puysStore={getItem(k){return this[k]??null},setItem(k,v){this[k]=String(v)},removeItem(k){delete this[k]}}</script>""",1)
src=src.replace('</body>',(here/'bar.html').read_text('utf8')+'</body>')
out.write_text(src,'utf8')
print(len(src),src.count('window.__diag ='),src.count('return Promise.resolve();'),src.count('puysStore'))