/* Le hasard par sinus des shaders, sur la carte graphique où l'on est (2/12) : python velo-ecran/cdp.py fichier riviere/outils/hasard_gpu.js
   Un petit programme à part (une toile de 128 × 128, aucun lien avec le jeu) calcule h21(case) = fract(sin(dot(case, (127.1, 311.7))) × 43758.5453)
   pour 16 384 cases voisines, à plusieurs distances de l'origine (en cases entières), puis dit si les valeurs sont bien réparties : un bon hasard donne
   une moyenne de 0,5, un écart de ~0,29, 1,2 % de valeurs sous 0,012 et 1,5 % au-dessus de 0,985 (les seuils que le sol, l'eau, les routes utilisent
   pour leurs cailloux, reflets et flocons), et une entropie proche de 6 bits sur 64 classes (6 bits au plus, 6,0 = parfait). « différentes » = combien de valeurs distinctes. */
(() => {
  const c = document.createElement("canvas"); c.width = c.height = 128;
  const g = c.getContext("webgl2", {antialias: false, preserveDrawingBuffer: true}); if (!g) return "pas de WebGL2";
  const sh = (t, s) => { const o = g.createShader(t); g.shaderSource(o, s); g.compileShader(o); if (!g.getShaderParameter(o, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(o)); return o; };
  const pr = g.createProgram();
  g.attachShader(pr, sh(g.VERTEX_SHADER, "#version 300 es\nvoid main() { vec2 q = vec2(float(gl_VertexID & 1), float((gl_VertexID >> 1) & 1)); gl_Position = vec4(q * 2. - 1., 0., 1.); }"));
  g.attachShader(pr, sh(g.FRAGMENT_SHADER, `#version 300 es
precision highp float; uniform vec2 uO; out vec4 o;
float h21(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
void main() { float h = h21(floor(gl_FragCoord.xy) + uO); o = vec4(floor(h * 255.99) / 255., 0., 0., 1.); }`));
  g.linkProgram(pr); g.useProgram(pr);
  const R = {}, px = new Uint8Array(128 * 128 * 4);
  for (const x0 of [0, 100, 500, 1000, 2000, 5000, 10000, 20000]) {
    g.uniform2f(g.getUniformLocation(pr, "uO"), x0, x0 * .6 + 37); g.drawArrays(g.TRIANGLE_STRIP, 0, 4); g.readPixels(0, 0, 128, 128, g.RGBA, g.UNSIGNED_BYTE, px);
    const n = 128 * 128, bin = new Array(64).fill(0), vus = new Set(); let m = 0, bas = 0, haut = 0;
    for (let i = 0; i < n; i++) { const v = px[i * 4]; vus.add(v); m += v; bin[v >> 2]++; if (v / 255 < .012) bas++; if (v / 255 > .985) haut++; }
    m /= n; let s = 0; for (let i = 0; i < n; i++) s += (px[i * 4] - m) ** 2;
    let e = 0; for (const b of bin) if (b) { const p = b / n; e -= p * Math.log2(p); }
    R["cases à " + x0] = {moyenne: +(m / 255).toFixed(3), ecart: +(Math.sqrt(s / n) / 255).toFixed(3), sous_012_pct: +(bas / n * 100).toFixed(2), sur_985_pct: +(haut / n * 100).toFixed(2), entropie: +e.toFixed(2), differentes: vus.size};
  }
  return JSON.stringify({gpu: (() => { const x = g.getExtension("WEBGL_debug_renderer_info"); return x ? g.getParameter(x.UNMASKED_RENDERER_WEBGL) : "?"; })(), R});
})()
