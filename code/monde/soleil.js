/* le soleil de la fin d'après-midi, derrière nous, et une couleur écrite pour un shader */
const SOLEIL = (() => { const az = 212 * Math.PI / 180, el = 31 * Math.PI / 180; return new THREE.Vector3(Math.cos(el) * Math.cos(az), Math.sin(el), -Math.cos(el) * Math.sin(az)).normalize(); })();
const glsl = v => "vec3(" + (typeof v === "string" ? hex(v) : v.toArray()).map(x => x.toFixed(7)).join(",") + ")";
