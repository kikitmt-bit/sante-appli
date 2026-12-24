/* ============ l'eau d'une rivière calme : le bois d'en face s'y reflète, le ciel vers nous, et les rides cassent la limite entre les deux ============
   Trois tons francs, comme les feuillages et les nuages : le reflet des arbres, l'entre-deux, le ciel. Chaque coin sait où est la rive d'en face (aRive : sa direction,
   sa distance, la hauteur de ses arbres) ; vu d'ici, un point de l'eau montre les arbres si le rayon qu'il renvoie passe sous leur cime. Les rides sont une image
   posée à plat (niveau-…/eau.webp), étirée en travers de la rivière : vues de loin elles s'écrasent toutes seules en traits horizontaux, et leurs versions réduites s'effacent avant de pétiller.
   Deux lectures d'image par point, comme le sol : l'eau ne coûte pas plus cher que l'herbe qu'elle remplace. Elle coule vers le nord, à 12 cm/s, sans jamais clignoter. */
const EAU = {rides: {value: null}, temps: {get value() { return T % 6000; }}};
MATIERES.eau = matiere({side: deux, uniforms: {rides: EAU.rides, uTemps: EAU.temps}, vertexShader: `${LUMIERE} attribute vec4 aRive; attribute float aBord; uniform float uTemps; varying vec3 cA, cB, cC; varying highp vec4 vR; varying highp vec3 vK;
    void main() { vec3 d = position - cameraPosition; vec4 q = viewMatrix * vec4(position, 1.); float loin = -q.z, raide = clamp(-d.y / max(1., length(d)), 0., 1.), sombre = mix(.72, 1., smoothstep(0., 3.5, aBord));
      cA = fini(vec3(.155, .30, .285) * sombre, loin * .6, position); cB = fini(vec3(.235, .395, .41) * sombre, loin * .6, position); cC = fini(mix(vec3(.45, .61, .645), vec3(.275, .445, .47), smoothstep(.10, .40, raide)) * sombre, loin * .6, position);
      vK = vec3(max(0., dot(d.xz, aRive.xy)) * aRive.w / max(1., -d.y), aRive.z, 1. / (1. + loin * loin * .0011));   // une ride de 2 m n'a plus que 3 points de haut à 55 m : elle s'efface avant
      vec2 e = vec2(dot(position.xz, vec2(.6, .8)) + uTemps * .12, dot(position.xz, vec2(-.8, .6)) * .42); vR = vec4(e / 27., (mat2(.96, .28, -.28, .96) * e + vec2(uTemps * .05, 0.)) / 14.); gl_Position = projectionMatrix * q; }`,
  fragmentShader: `precision mediump float; uniform sampler2D rides; varying vec3 cA, cB, cC; varying highp vec4 vR; varying highp vec3 vK;
    void main() { float r = texture2D(rides, vR.xy).r + texture2D(rides, vR.zw).g - 1., f = vK.x / (vK.x + vK.y + .01); f += r * (.17 + .62 * f) * min(1., vK.z * 1.9); float w = max(fwidth(f) * 1.4, .34 - .33 * min(1., vK.z * 1.7));
      gl_FragColor = vec4(mix(mix(cC, cB, clamp((f - .43) / w + .5, 0., 1.)), cA, clamp((f - .56) / w + .5, 0., 1.)), 1.); }`});
IMAGES.eau = [EAU.rides, {rg: true, repete: true, ani: 4}];
