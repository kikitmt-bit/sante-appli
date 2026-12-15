onmessage=e=>{
 const t=performance.now(),a=secteur(e.data),g=performance.now()
 indexer(a)
 a.generation=g-t;a.optimisation=performance.now()-g;a.envoi=performance.timeOrigin+performance.now()
 const buffers=[a.position.buffer,a.color.buffer]
 if(a.index)buffers.push(a.index.buffer)
 postMessage(a,buffers)
}
