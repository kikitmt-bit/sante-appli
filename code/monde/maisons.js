/* ============ les maisons : portes en planches, volets, tuiles moussues, vitres, grillages (atelier/motifs.py, batiment.py) ============
   Un dessin en trois tons, comme les feuillages : chaque face donne ses trois couleurs, l'image dit lequel des trois à chaque point. Net de près, à n'importe quelle distance ;
   au loin (plus d'un point du dessin par point de l'écran), les trois tons se fondent, et rien ne pétille. */
const FACADES = {page: {value: null}};
const facade = grille => ({uniforms: FACADES, vertexShader: `${LUMIERE} attribute vec3 tonA, tonB, tonC; varying vec3 cA, cB, cC; varying vec2 vU;
    void main() { vU = uv; vec4 q = viewMatrix * vec4(position, 1.); cA = fini(tonA, -q.z, position); cB = fini(tonB, -q.z, position); cC = fini(tonC, -q.z, position); gl_Position = projectionMatrix * q; }`,
  fragmentShader: `precision mediump float; uniform sampler2D page; varying vec3 cA, cB, cC; varying highp vec2 vU;
    void main() { vec4 f = texture2D(page, vU); highp vec2 g = fwidth(vU) * 1024.; float loin = max(g.x, g.y), w = max(fwidth(f.r), clamp(loin * .4 - .1, .02, .5));
      vec3 c = mix(mix(cA, cB, clamp((f.r - .25) / w + .5, 0., 1.)), cC, clamp((f.r - .75) / w + .5, 0., 1.));
      gl_FragColor = vec4(c, ${grille ? "mix(clamp((f.g - .5) / max(fwidth(f.g), .02) + .5, 0., 1.), f.g, clamp(loin - .6, 0., 1.))" : "1."}); }`});
MATIERES.dessins = matiere(Object.assign(facade(false), {side: deux}));
MATIERES.grilles = lisere(facade(true));
IMAGES.facades = [FACADES.page, {rg: true, ani: 4}];
