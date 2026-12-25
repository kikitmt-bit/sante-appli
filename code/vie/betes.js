/* ============ les bêtes : une forme par espèce, pliée par la carte graphique ============
   Chaque espèce est un petit fichier (coureur/vie-….gz, fabriqué par atelier/vie_betes.py) : trois finesses, des os, des postures, des allures. Toutes les bêtes d'une espèce se dessinent d'un seul
   coup : leurs os sont rangés dans une petite image (une ligne par bête, trois points par os), que la carte graphique lit pour plier la forme. Même lumière et même trait que les cyclistes.
     lireEspece(nom)               le fichier, une fois
     new Troupe(E, n)              n bêtes au plus de cette espèce : .poser(liste) à chaque image, .jeter()
     nouvelleBete(E, {…})          {x, y, z, cap, robe, taille}, ses gestes : .aller("brouter", 2) */
const VIE_FINESSES = {pres: 0, milieu: 9.5, loin: 32}, VIE_MAX = [1, 3], ESPECES = new Map();
const lireEspece = nom => { if (!ESPECES.has(nom)) ESPECES.set(nom, (async () => {
  const E = await deballer(await lireFichier(`vie-${nom}.gz`, () => {}, DOSSIER_COUREUR)), n = E.os.length, noms = E.os.map(o => o[0]); E.nom = nom; E.n = n; E.rang = Object.fromEntries(noms.map((o, i) => [o, i]));
  E.parents = E.os.map(o => o[1] ? E.rang[o[1]] : -1); E.pivots = Float32Array.from(E.os.flatMap(o => o[2])); E.postures = Object.fromEntries(Object.entries(E.postures).map(([k, a]) => [k, Float32Array.from(a, v => v / 4096)]));
  E.caches = Object.fromEntries(Object.entries(E.caches || {}).map(([k, L]) => [k, L.map(o => E.rang[o])]));
  for (const a of Object.values(E.allures)) a.q = Float32Array.from(deplierNombres(a.q, n * 3 + 3), v => v / 4096);
  return E; })().catch(e => { ESPECES.delete(nom); throw e; })); return ESPECES.get(nom); };

// VIE_MAX : dans une troupe, une seule bête au plus en finesse de près, et trois en tout qui ne sont pas « loin » : un troupeau ne doit pas coûter plus qu'un cycliste
const AIR_VIE = {ballon: .30, parapente: .17, autorail: .8, tracteur: .6};   // haut dans le ciel, l'air est plus clair qu'au ras du sol : l'air compté, une part du vrai (la moitié encore le matin : le ballon est au-dessus de la brume)
const PIECES_VIE = 48;   // les couleurs d'une espèce : ses pièces, fois ses robes
const OS_VIE = `attribute vec4 aP, aN, aOs; attribute vec2 iQui; uniform highp sampler2D uOs; uniform highp vec3 uGrille;
  mat4 lireOs(float o) { float x = (o * 3. + .5) * uGrille.x, y = (iQui.x + .5) * uGrille.y; return mat4(texture2D(uOs, vec2(x, y)), texture2D(uOs, vec2(x + uGrille.x, y)), texture2D(uOs, vec2(x + 2. * uGrille.x, y)), vec4(0., 0., 0., 1.)); }
  void plier(out vec3 lieu, out vec3 normale) { float w = aP.w / 16384.; mat4 m = lireOs(aOs.x) * w + lireOs(aOs.y) * (1. - w); lieu = (vec4(aP.xyz * uGrille.z, 1.) * m).xyz; normale = (vec4(aN.xyz, 0.) * m).xyz; }\n`;
const MATIERES_VIE = {
  corps: {vertexShader: `${LUMIERE} attribute vec3 iBain; ${OS_VIE} uniform vec3 uPieces[${PIECES_VIE}]; uniform float uOeil, uLueur, uAir; varying vec3 vClair, vSombre; varying float vJour;
    void main() { vec3 w, n; plier(w, n); vec4 q = viewMatrix * vec4(w, 1.); vJour = max(dot(normalize(n), SOLEIL), 0.); vec3 couleur = uPieces[int(aOs.z + iQui.y + .5)];
      vec3 clair = couleur * vec3(1., .985882, .965294), sombre = couleur * vec3(.66, .69, .84); float l = dot(clair, vec3(.3, .59, .11)); clair += (1. - clair) * vec3(.4, .4, .3) * l * l; vec3 b = (w - cameraPosition) * uAir; float z = -q.z * uAir;
      vClair = perso(clair * iBain, b, z); vSombre = perso(sombre * mix(vec3(1.), iBain, .74), b, z);
      @NUIT float ph = phare(w); vec3 eclat = couleur * vec3(1.5, 1.34, 1.02) * ph; vClair += eclat; vSombre += eclat * .72; if (abs(aOs.z - uOeil) < .5) { vClair = vSombre = mix(vClair, vec3(.86, .95, .58), min(1., ph * 5.)); } if (abs(aOs.z - uLueur) < .5) vClair = vSombre = vec3(1., .85, .55); NUIT@ gl_Position = projectionMatrix * q; }`,
    fragmentShader: "precision mediump float; varying vec3 vClair, vSombre; varying float vJour; void main() { gl_FragColor = vec4(mix(vSombre, vClair, clamp((vJour - .2) / max(fwidth(vJour), 1e-4) + .5, 0., 1.)), 1.); }"},
  trait: lisse => ({side: THREE.BackSide, vertexShader: `${OS_VIE} ${TRAIT_LOIN(lisse)}
    void main() { vec3 w, n; plier(w, n); vec4 v = viewMatrix * vec4(w, 1.), q = projectionMatrix * v; vec2 d = (mat3(viewMatrix) * n).xy; float l = length(d); float e = epais(v.z), plein = 1.15 * clamp(projectionMatrix[1][1] * uTaille.y * .0078 / max(-v.z, .1), 0., 1.);
      ${lisse ? "if (plein < .95) { float k = 1. - smoothstep(.7, .95, plein); e = mix(e, 1.3, k); vTrait = mix(vTrait, plein * .85, k); }" : "e *= smoothstep(.7, .95, plein);"} if (plein < .22) e = 0.;   /* dès 25 m, un trait plein serait plus fin qu'un point : il ferait des pointillés. Seul reste le liseré, large d'un point, de plus en plus léger ; passé 90 m, plus rien. Jamais retiré point par point : un long train serait coupé en deux, et des éclats noirs s'étireraient */
      if (l > 1e-4) q.xy += d / l * e * uTaille.y / 1080. * 2. / uTaille * q.w;
      vec4 r = projectionMatrix * vec4(v.xy, v.z - .04, 1.); q.z = r.z / r.w * q.w; gl_Position = q; }`, ...ENCRE_TRAIT(lisse)})
};
function formeBete(E, nom, qui, bain) {
  const o = E.formes[nom], g = new THREE.InstancedBufferGeometry(), garde = E.gardes = E.gardes || {}, t = (k, a, n, norme) => garde[nom + k] = garde[nom + k] || new THREE.BufferAttribute(deplierNombres(a, n), n, norme);
  for (const [k, [a, n]] of Object.entries(o.a)) g.setAttribute(k, t(k, a, n, k === "aN")); g.setIndex(t("i", o.i, 1)); g.setAttribute("iQui", qui); g.setAttribute("iBain", bain); g.instanceCount = 0; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5); return g;
}
/* l'ombre à leurs pieds : la même ellipse que sous le vélo, posée sur la pente ; toutes d'un seul dessin */
const TACHES_VIE = {n: 0, max: 72, g: null, o: null, a: null, b: null,
  faire() {
    const g = this.g = new THREE.InstancedBufferGeometry(), n = 14, P = [0, 0, 0], I = []; for (let i = 0; i < n; i++) { const a = i / n * 6.28319; P.push(Math.cos(a) * 1.03, 0, Math.sin(a) * 1.03); I.push(0, 1 + (i + 1) % n, 1 + i); }
    g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); this.a = new THREE.InstancedBufferAttribute(new Float32Array(this.max * 4), 4); this.b = new THREE.InstancedBufferAttribute(new Float32Array(this.max * 4), 4); this.a.usage = this.b.usage = THREE.DynamicDrawUsage; g.setAttribute("iLieu", this.a); g.setAttribute("iForme", this.b);
    const m = matiere({transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8, vertexShader: `attribute vec4 iLieu, iForme; varying vec2 vU; varying float vF; void main() { vU = position.xz; vF = iLieu.w; vec2 s = vec2(sin(iForme.x), cos(iForme.x)), u = position.xz * iForme.yz, d = u.y * s + u.x * vec2(s.y, -s.x);
      vec4 q = viewMatrix * vec4(iLieu.xyz + vec3(d.x, 0., d.y) + vec3(0., u.y * fract(iForme.w) * 4. - 2. * u.y + u.x * floor(iForme.w) / 64. - 2. * u.x, 0.), 1.); vF *= 1. - smoothstep(45., 90., -q.z); q.xyz *= 1. - min(.2, (.03 + .08 * iForme.z) / length(q.xyz)); gl_Position = projectionMatrix * q; }`,   // un peu plus près de l'œil : le sol dessiné n'est pas toujours, au centimètre, celui qu'on calcule
      fragmentShader: LUMIERE + "varying vec2 vU; varying float vF; void main() { float d = length(vU), a = 1. - clamp((d - .86) / max(fwidth(d), 1e-3), 0., 1.); gl_FragColor = vec4(etalonner(vec3(.08, .1, .16)), a * vF * (1. - .35 * smoothstep(.2, .86, d))); }"});
    this.o = new THREE.Mesh(g, m); this.o.name = "bete"; this.o.frustumCulled = false; this.o.matrixAutoUpdate = false; scene.add(this.o);
  },
  /* demi-longueur, demi-largeur ; av, co : la pente du sol devant, et à gauche (de -2 à 2) */
  noter(x, y, z, cap, long, large, av, co, force) { if (this.n >= this.max) return; this.a.setXYZW(this.n, x, y, z, force); this.b.setXYZW(this.n, cap, large, long, Math.round((clamp(co, -1.9, 1.9) + 2) * 64) + clamp((clamp(av, -1.9, 1.9) + 2) / 4, 0, .98)); this.n++; },
  montrer() { if (!this.o) return; this.o.visible = this.n > 0; this.g.instanceCount = this.n; if (this.n) this.a.needsUpdate = this.b.needsUpdate = true; }};
class Troupe {
  constructor(E, n) {
    this.E = E; this.n = n; const L = E.n * 3; this.os = new Float32Array(L * n * 4); this.image = new THREE.DataTexture(this.os, L, n, THREE.RGBAFormat, THREE.FloatType); this.image.internalFormat = "RGBA32F"; this.g = new THREE.Group(); this.g.name = "bete"; this.g.matrixAutoUpdate = false; scene.add(this.g);
    const u = {uOs: {value: this.image}, uGrille: {value: new THREE.Vector3(1 / L, 1 / n, E.pas)}, uTaille: IMAGE.taille, uOeil: {value: E.pieces.indexOf("oeil")}, uLueur: {value: E.pieces.indexOf("lampe")}, uAir: {value: AIR_VIE[E.nom] || 1}, uPieces: {value: Array.from({length: PIECES_VIE}, () => new THREE.Vector3())}}; this.robes = Object.keys(E.robes);
    this.robes.forEach((r, i) => E.pieces.forEach((p, k) => { const c = new THREE.Color(E.robes[r][p] || E.robes[r].robe); u.uPieces.value[i * E.pieces.length + k].set(c.r, c.g, c.b); }));
    const de = (o, noms) => Object.assign({uniforms: Object.fromEntries(noms.map(k => [k, u[k]]))}, o), M = this.matieres = [matiere(de(MATIERES_VIE.corps, ["uOs", "uGrille", "uPieces", "uOeil", "uLueur", "uAir"])), matiere(de(MATIERES_VIE.trait(false), ["uOs", "uGrille", "uTaille"])), lisere(de(MATIERES_VIE.trait(true), ["uOs", "uGrille", "uTaille"]))];
    this.formes = Object.keys(VIE_FINESSES).map(nom => {
      const qui = new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2), bain = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3), g = formeBete(E, nom, qui, bain); qui.usage = bain.usage = THREE.DynamicDrawUsage;
      const L = M.map((m, i) => { const o = new THREE.Mesh(g, m); o.name = "bete"; o.frustumCulled = false; o.matrixAutoUpdate = false; o.renderOrder = i === 2 ? ORDRE.lisse + 3 : 0; o.visible = false; this.g.add(o); return o; }); return {nom, g, qui, bain, L};
    });
  }
  /* les bêtes à dessiner : leurs os, leur finesse ; celles qui ne sont pas dans la liste ne coûtent rien */
  poser(liste, apres = 0) {   // apres : une autre troupe est plus près ; c'est elle qui a la finesse de près
    const E = this.E, P = E.pieces.length; for (const f of this.formes) { f.g.instanceCount = 0; f.pres = 1e9; } if (AIR_VIE[E.nom] < .5) this.matieres[0].uniforms.uAir.value = AIR_VIE[E.nom] * (AMBIANCE.cle === "brume" ? .5 : 1); for (const b of liste) { b.vise2 = b.loin / (b.taille * (E.vue || 1)); }
    if (liste.length > 1) liste.sort((a, b) => a.vise2 - b.vise2);
    liste.slice(0, this.n).forEach((b, i) => {
      b.os(this.os, i * E.n * 12); const h = b.fin || 0, d = b.vise2, j = b.fin = Math.max(i + apres < VIE_MAX[0] ? 0 : i + apres < VIE_MAX[1] ? 1 : 2, d > VIE_FINESSES.loin * (h === 2 ? .92 : 1) ? 2 : d > VIE_FINESSES.milieu * (h ? .9 : 1) ? 1 : 0), f = this.formes[j], k = f.g.instanceCount++; f.pres = Math.min(f.pres, b.loin - (E.rayon || 0) * b.taille); f.qui.setXY(k, i, b.robe * P); f.bain.setXYZ(k, b.bain.x, b.bain.y, b.bain.z);
    });
    for (const f of this.formes) { const vu = f.g.instanceCount > 0; f.L.forEach((o, i) => o.visible = vu && (i === 0 || f.pres < (E.nom === "papillon" ? 0 : i === 1 ? 32 : 92))); if (vu) f.qui.needsUpdate = f.bain.needsUpdate = true; } this.g.visible = liste.length > 0; if (liste.length) this.image.needsUpdate = true;
  }
  jeter() { scene.remove(this.g); this.image.dispose(); for (const f of this.formes) f.g.dispose(); for (const m of this.matieres) m.dispose(); }
}
/* une bête : où elle est, sa posture (elle passe de l'une à l'autre en douceur), son allure, et ce que ses gestes ajoutent par-dessus (oreilles, queue, regard) */
class Bete {
  constructor(E, o) {
    this.E = E; Object.assign(this, {x: 0, y: 0, z: 0, cap: 0, tangage: 0, roulis: 0, robe: 0, taille: 1, loin: 10, bain: new THREE.Vector3(1, 1, 1), bascule: 0, leve: 0, phase: Math.random(), marche: 0, rythme: 1, allure: Object.keys(E.allures)[0]}, o);
    const n = E.n * 3 + 3; this.q = new Float32Array(n); this.de = new Float32Array(n); this.plus = new Float32Array(n); this.a = this.posture || Object.keys(E.postures)[0]; this.t = 1; this.duree = 1; this.q.set(E.postures[this.a]); this.base = this.q.slice();
  }
  aller(nom, duree = 1) { if (nom === this.a) return; this.de.set(this.base); this.a = nom; this.t = 0; this.duree = duree; }
  /* assis et debout sont deux sculptures (le lièvre, le renard, la marmotte…) : passer de l'une à l'autre */
  devenir(E, nom, posture) { const n = E.n * 3 + 3; this.E = E; this.troupe = nom; for (const k of ["q", "de", "plus", "base"]) this[k] = new Float32Array(n); this.a = posture; this.t = this.duree = 1; this.base.set(E.postures[posture]); this.q.set(this.base); if (!E.allures[this.allure]) this.allure = Object.keys(E.allures)[0]; }
  ajouter(os, x = 0, y = 0, z = 0) { const i = this.E.rang[os] * 3; if (i >= 0) { this.plus[i] += x; this.plus[i + 1] += y; this.plus[i + 2] += z; } }
  /* v : sa vitesse au sol (m/s) ; marche : 0 à l'arrêt, 1 quand toute son allure compte. À moitié en marche, elle fait des pas deux fois plus courts : les pieds ne glissent ni au départ ni à l'arrêt */
  avancer(dt, v = 0) {
    const E = this.E, n = this.q.length, B = this.base, A = E.postures[this.a]; this.t = Math.min(1, this.t + dt / this.duree); const k = this.t * this.t * (3 - 2 * this.t); for (let i = 0; i < n; i++) B[i] = this.de[i] + (A[i] - this.de[i]) * k; if (this.t >= 1) B.set(A);
    const C = E.allures[this.allure], q = this.q; if (C && this.marche > .001) { this.phase = (this.phase + (C.hz ? C.hz * this.rythme * dt : v * dt / (C.pas * this.taille * Math.max(.2, this.marche)))) % 1; const f = this.phase * C.n, i0 = Math.floor(f) % C.n, i1 = (i0 + 1) % C.n, w = f - Math.floor(f), m = this.marche; for (let i = 0; i < n; i++) { const c = C.q[i0 * n + i] + (C.q[i1 * n + i] - C.q[i0 * n + i]) * w; q[i] = B[i] + (c - B[i]) * m; } } else q.set(B);
    for (let i = 0; i < n; i++) q[i] += this.plus[i]; this.plus.fill(0);
  }
  /* ses os, en trois lignes de quatre nombres chacun, déjà à leur place dans le monde */
  os(V, o) {
    const E = this.E, n = E.n, q = this.q, P = E.pivots, W = Bete.W, s = this.taille; if (W.length < (n + 1) * 12) Bete.W = new Float64Array((n + 1) * 12);
    { const m = Bete.monde, e = Bete.e; e.set(this.tangage + this.bascule, this.cap, this.roulis, "YXZ"); m.makeRotationFromEuler(e); const T = m.elements, i = n * 12; for (let r = 0; r < 3; r++) { for (let c = 0; c < 3; c++) Bete.W[i + r * 4 + c] = T[c * 4 + r] * s; Bete.W[i + r * 4 + 3] = r === 0 ? this.x : r === 1 ? this.y + this.leve : this.z; } }
    const M = Bete.W;
    for (let b = 0; b < n; b++) {
      const x = q[b * 3], y = q[b * 3 + 1], z = q[b * 3 + 2], cx = Math.cos(x), sx = Math.sin(x), cy = Math.cos(y), sy = Math.sin(y), cz = Math.cos(z), sz = Math.sin(z), px = P[b * 3], py = P[b * 3 + 1], pz = P[b * 3 + 2], p = (E.parents[b] < 0 ? n : E.parents[b]) * 12, i = b * 12;
      const a0 = cy * cz + sy * sx * sz, a1 = sy * sx * cz - cy * sz, a2 = sy * cx, b0 = cx * sz, b1 = cx * cz, b2 = -sx, c0 = cy * sx * sz - sy * cz, c1 = sy * sz + cy * sx * cz, c2 = cy * cx;
      let tx = px - a0 * px - a1 * py - a2 * pz, ty = py - b0 * px - b1 * py - b2 * pz, tz = pz - c0 * px - c1 * py - c2 * pz; if (E.parents[b] < 0) { tx += q[n * 3]; ty += q[n * 3 + 1]; tz += q[n * 3 + 2]; }
      for (let r = 0; r < 3; r++) { const u = M[p + r * 4], v = M[p + r * 4 + 1], w = M[p + r * 4 + 2], j = i + r * 4; M[j] = u * a0 + v * b0 + w * c0; M[j + 1] = u * a1 + v * b1 + w * c1; M[j + 2] = u * a2 + v * b2 + w * c2; M[j + 3] = u * tx + v * ty + w * tz + M[p + r * 4 + 3]; }
    }
    for (const b of E.caches[this.cachee || this.a] || []) for (let r = 0, i = b * 12, k = b * 3; r < 12; r += 4) { M[i + r + 3] += M[i + r] * P[k] + M[i + r + 1] * P[k + 1] + M[i + r + 2] * P[k + 2]; M[i + r] = M[i + r + 1] = M[i + r + 2] = 0; }   // une aile repliée ou ouverte : jamais les deux ; l'autre tient dans un point
    for (let i = 0; i < n * 12; i++) V[o + i] = M[i];
  }
}
Bete.W = new Float64Array(26 * 12); Bete.monde = new THREE.Matrix4(); Bete.e = new THREE.Euler();
