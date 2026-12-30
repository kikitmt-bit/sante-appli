/* ============ la voie verte repeinte (31/12) : la lumière et les matières de ce circuit, au niveau du petit col ============
   Chargé par la page de la voie verte seulement (« modules » de circuit.json, écrit par atelier/voie_verte.py). Rien ici ne touche aux autres circuits : la lumière d'origine (JOUR) et matieres.js restent tels quels, on n'en change que le texte de cette page.
   L'air, le ciel et les nuages sont ceux du petit col (col.js) : un soleil franc, des ombres bleutées, un lointain bleu. Les couleurs du décor sont écrites par l'atelier dans l'ancienne gamme, pâlie (planche.py, teinte) : « vrai » leur rend leur force. */
AMBIANCES.jour = Object.assign({}, AMBIANCES.jour, {eclat: false,
  /* les feuillages encore à l'ancienne : sombre, moyen, clair, neuf familles (l'ordre de PALETTE, planche.py) */
  palette: [[30, 66, 48], [66, 112, 50], [184, 218, 80], [16, 48, 46], [38, 86, 60], [124, 176, 84], [70, 112, 50], [104, 146, 54], [168, 196, 78], [112, 132, 58], [150, 162, 70], [204, 198, 96],
    [70, 112, 50], [104, 146, 54], [255, 250, 232], [28, 64, 46], [62, 110, 50], [168, 208, 78], [24, 62, 42], [52, 104, 50], [140, 190, 74], [28, 64, 44], [62, 112, 50], [196, 226, 84], [54, 94, 56], [108, 152, 68], [208, 232, 110]],
  glsl: JOUR.replace(/vec3 etalonner\(.*\n/, "").replace(/vec3 fini\(.*\n/, "").replace(/vec3 finiPoint\(.*\n/, "").replace(/vec3 perso\(.*\n/, "").replace(/vec3 air\(.*\n/, "").replace(/void teinterSol\(.*\n/, "").replace(/void teinterLoin\(.*/, "") + `
  /* l'air : bleu, un peu doré vers le soleil ; à plat, l'horizon se perd plus tôt qu'au col */
  vec4 brumeJ(vec3 w, float d) { vec3 r = normalize(w - cameraPosition); float s = max(dot(r, SOLEIL), 0.), f = min(1. - exp(-max(d - 60., 0.) / 1150.), .9);
    vec3 c = mix(mix(vec3(.46, .66, .86), vec3(.66, .81, .93), smoothstep(300., 4200., d)), vec3(1., .93, .78), smoothstep(.42, 1., s) * .7); return vec4(c * f, 1. - f); }
  vec3 etalonner(vec3 c) { return max((c - vec3(.1219, .13455, .1012)) * 1.2987, 0.) * vec3(1.03, 1.0, .95); }
  vec3 fini(vec3 c, float d, vec3 w) { vec4 b = brumeJ(w, d); return etalonner(c) * b.a + b.rgb; }
  vec3 air(vec3 c, float d) { return c; }
  vec3 finiPoint(vec3 c, float d, float p) { float f = min(1. - exp(-max(d - 60., 0.) / 1150.), .9); return mix(etalonner(c), vec3(.46, .66, .86), f); }
  vec3 perso(vec3 c, vec3 d, float z) { vec4 b = brumeJ(cameraPosition + d, z); return c * b.a + b.rgb; }
  /* le sol : l'herbe au soleil d'un vert chaud, à l'ombre d'un vert bleu ; le chemin de sable clair, son ombre bleutée */
  void teinterSol(vec3 s, float d, float herbe, inout vec3 clair, inout vec3 ombre, inout vec3 voile) { vec3 g = pow(s, vec3(mix(1.12, 1.25, herbe))) * mix(vec3(.94, .98, 1.), vec3(.95, 1.0, .60), herbe); clair = g * 1.9921875; ombre = clair * mix(vec3(.40, .47, .66), vec3(.31, .45, .74), herbe); }
  void teinterLoin(float d, inout vec3 clair, inout vec3 voile) {}`});
AMBIANCE.A = AMBIANCES[AMBIANCE.cle];
{ const mot = (m, ou, ...L) => { for (const [a, b] of L) { if (!m[ou].includes(a)) throw "la voie verte repeinte : le texte d'une matière a changé (" + a + ")"; m[ou] = m[ou].replace(a, b); } };
  /* le sol prend le même air que le reste */
  for (const n of ["sol", "lisseRoute", "lisseCretes"]) mot(MATIERES[n], "vertexShader", ["teinterSol(s, loin, vHerbe, vClair, vOmbre, vVoile);", "teinterSol(s, loin, vHerbe, vClair, vOmbre, vVoile); { vec4 bJ = brumeJ(ici, loin); vClair *= bJ.a; vOmbre *= bJ.a; vVoile = bJ.rgb; }"]);
  for (const n of ["loin", "lisseCretesLoin"]) mot(MATIERES[n], "vertexShader", ["teinterLoin(loin, vClair, vVoile);", "{ vec3 o; teinterSol(s * .50196, loin, step(.1, aSoleil.g - aSoleil.b), vClair, o, vVoile); vec4 bJ = brumeJ(ici, loin); vClair *= bJ.a; vVoile = bJ.rgb; }"]);
  /* l'Allier : le bleu du ciel vers nous, plus clair au loin ; le bois d'en face s'y reflète en vert profond */
  mot(MATIERES.eau, "vertexShader", ["cA = fini(vec3(.155, .30, .285) * sombre, loin * .6, position);", "vec4 bJ = brumeJ(position, loin); cA = vec3(.085, .235, .20) * sombre * bJ.a + bJ.rgb;"],
    ["cB = fini(vec3(.235, .395, .41) * sombre, loin * .6, position);", "cB = vec3(.19, .42, .46) * sombre * bJ.a + bJ.rgb;"],
    ["cC = fini(mix(vec3(.45, .61, .645), vec3(.275, .445, .47), smoothstep(.10, .40, raide)) * sombre, loin * .6, position);", "cC = mix(vec3(.55, .77, .93), vec3(.22, .50, .66), smoothstep(.06, .40, raide)) * sombre * bJ.a + bJ.rgb;"]);
  /* le ciel du petit col : deux rangées de nuages, de 0 à 32 degrés (atelier/col_ciel.py) */
  const construire0 = construireCiel; construireCiel = (...a) => { construire0(...a); CIEL.dome.material.fragmentShader = `precision mediump float; uniform sampler2D uFond, uNuages; varying highp vec2 vU; void main() { vec3 c = texture2D(uFond, vec2(vU.x, (vU.y + .1047198) * .7538918)).rgb; highp vec2 q = vec2(fract(vU.x) * 2., vU.y / .5585054);
      if (q.y > 0. && q.y < .995) { highp float r = floor(q.x); vec4 n = texture2D(uNuages, vec2(clamp(q.x - r, .0002, .9998), (r + clamp(q.y, .001, .999)) * .5)); float a = clamp((n.a - .5) * 1.7 + .5, 0., 1.) * smoothstep(0., .03, q.y); c = mix(c, n.rgb, a); } gl_FragColor = vec4(c, 1.); }`; };
  IMAGES.nuages[1] = {loin: false}; }
