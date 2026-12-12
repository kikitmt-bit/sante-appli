import base64,pathlib
p=pathlib.Path
scripts=[p(f+'.js') for f in ['three.min','GLTFLoader','SkeletonUtils','BufferGeometryUtils']]+[p('velo/jeu/'+f+'.js') for f in ['coureur','gabarit','figurine','velopop']]
glb=base64.b64encode(p('velo/modeles/grimpeur.glb').read_bytes()).decode()
s=''.join('<script>'+f.read_text('utf8').replace('</script','<\\/script')+'</script>\n' for f in scripts)
s+='<script>THREE.GLTFLoader.prototype.load=function(url,ok,progress,ko){this.parse(Uint8Array.from(atob("'+glb+'"),c=>c.charCodeAt(0)).buffer,"",ok,ko)}</script>'
p('Bulle-Atelier.html').write_text(p('studio.html').read_text('utf8').replace('<!-- LIBS -->',s),'utf8')