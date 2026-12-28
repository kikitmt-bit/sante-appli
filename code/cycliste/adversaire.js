/* ============ un adversaire : un cycliste allégé, pour ceux qu'on croise ============
   Un cycliste complet coûte ~3 ms par image sur le vélo, surtout pour calculer ses gestes et poser ses ~60 os. Ici rien ne se calcule : ses gestes ont été enregistrés une fois
   pour toutes (atelier/adversaires.py : un tour de manivelle en 24 poses, assis, en haut du cintre, en bas, en danseuse), le jeu mélange deux poses voisines, et le corps et le vélo
   ne font qu'une forme. Les couleurs sont à part : un même modèle change de maillot, de peau et de vélo sans rien refabriquer.
     quandAdversaires(f)           f() dès que le fichier est lu
     nouvelAdversaire(i)           un corps vide, à garder et à réutiliser : {g, habiller(fiche), poser(dt, o), cacher()}
     ficheAdversaire(hasard, …)    une allure tirée au sort (modèle, dessin du maillot, couleurs) */
const ADV = {pret: false, attend: [], P: null, matieres: null, corps: []};
const quandAdversaires = f => ADV.pret ? f() : ADV.attend.push(f);
function deplierNombres(a, n) {   // les colonnes et les écarts de serrer (atelier/adversaires.py) redeviennent un tableau
  const N = a.length / n, r = new a.constructor(a.length); for (let c = 0; c < n; c++) for (let i = 0, v = 0; i < N; i++) r[i * n + c] = v = v + a[c * N + i] << 16 >> 16; return r;
}
/* tout est déplié et envoyé à la carte graphique avant le départ, forme par forme : rien n'accroche quand quelqu'un arrive */
let chargementAdversaires = null, fichierAdversaires = null; const lireAdversaires = () => fichierAdversaires = fichierAdversaires || lireFichier("adversaires.gz", () => {}, DOSSIER_COUREUR).catch(e => { fichierAdversaires = null; throw e; }); const preparerAdversaires = () => chargementAdversaires = chargementAdversaires || chargerAdversaires().catch(e => { console.warn("les adversaires :", e); chargementAdversaires = null; });
function deplierPostures(P) { for (const p of Object.values(P.postures)) { const n = P.os.length - 4; p.poses = Float32Array.from(deplierNombres(p.poses, n * 12), v => v / 8192); } P.formes = new Map(); return P; }
async function chargerAdversaires() {
  const P = ADV.P = deplierPostures(await deballer(await lireAdversaires())), essai = new Adversaire(0);
  for (const m of Object.keys(P.modeles)) await envoyerFormes(essai, ficheAdversaire(Math.random, m));
  essai.jeter(true); ADV.pret = true; for (const f of ADV.attend.splice(0)) f();
}
/* ses trois finesses, dessinées une fois dans un coin : la carte graphique les a, rien n'accrochera */
async function envoyerFormes(essai, fiche) {
  const P = essai.P, cible = new THREE.WebGLRenderTarget(4, 4); scene.remove(essai.g);
  for (const f of ["pres", "milieu", "loin"]) {
    essai.habiller(fiche); essai.affiner(f); essai.poser(0, {v: 5}, f === "pres" ? 5 : f === "milieu" ? 20 : 50); essai.g.visible = essai.voile.visible = true; essai.g.updateMatrixWorld(true);
    const e = scene.children; scene.children = [essai.g]; renderer.setRenderTarget(cible); renderer.render(scene, camera); renderer.setRenderTarget(null); scene.children = e; await souffler();
  }
  cible.dispose(); P.modeles[fiche.modele].formes = {}; essai.cacher(); scene.add(essai.g);
}
/* une forme d'un modèle (pres, milieu, loin, leur trait, le voile des roues), envoyée une fois à la carte graphique */
function formeAdversaire(P, modele, nom) {
  const cle = modele + "/" + nom; if (P.formes.has(cle)) return P.formes.get(cle); const o = P.modeles[modele].formes[nom]; if (!o) return null;
  const g = new THREE.BufferGeometry(); for (const [k, [a, n]] of Object.entries(o.a)) g.setAttribute(k, new THREE.BufferAttribute(deplierNombres(a, n), n, k === "aN"));
  g.setIndex(new THREE.BufferAttribute(deplierNombres(o.i, 1), 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5); P.formes.set(cle, g); return g;
}
/* les matières : la lumière et le trait du cycliste (matieres.js), avec des os lus dans uOs (trois lignes de matrice par os) et des couleurs lues dans uPieces */
const TEINTES_ADV = 64;   // au plus, pour tous (atelier/adversaires.py) : un seul programme sert à tous
const OS_ADV = n => `attribute vec4 aP, aN, aOs; uniform vec4 uOs[${n * 3}]; ${TISSU}   /* aN.w : une cape qui ondule */
  vec3 osAdv(float o, vec4 p) { int i = int(o + .5) * 3; return vec3(dot(uOs[i], p), dot(uOs[i + 1], p), dot(uOs[i + 2], p)); }
  vec3 plier(vec4 p) { float w = aP.w / 8192.; return osAdv(aOs.x, p) * w + osAdv(aOs.y, p) * (1. - w); }
  #define LIEU (modelMatrix * vec4(plier(vec4(tissu(aP.xyz / 8192., aN.xyz, aN.w * 2.), 1.)), 1.))
  #define NORMALE (mat3(modelMatrix) * plier(vec4(aN.xyz, 0.)))\n`;
function matieresAdversaire() {
  if (ADV.matieres) return ADV.matieres; const n = ADV.P.os.length, m = TEINTES_ADV;
  const corps = {vertexShader: `${LUMIERE} ${TONS} attribute vec4 aPiece; ${OS_ADV(n)} uniform vec3 uPieces[${m}], uBain; uniform vec4 uDessin; varying vec3 vClair, vSombre; varying float vJour;
    void main() { vec4 w = LIEU, q = viewMatrix * w; vJour = max(dot(normalize(NORMALE), SOLEIL), 0.); vec3 couleur = uPieces[int(dot(aPiece, uDessin) + .5)];
      vec3 b = w.xyz - cameraPosition;
      vClair = perso(tonJour(couleur) * uBain, b, -q.z); vSombre = perso(tonOmbre(couleur) * mix(vec3(1.), uBain, .74), b, -q.z); gl_Position = projectionMatrix * q; }`,
    fragmentShader: "precision mediump float; varying vec3 vClair, vSombre; varying float vJour; void main() { gl_FragColor = vec4(mix(vSombre, vClair, clamp((vJour - .2) / max(fwidth(vJour), 1e-4) + .5, 0., 1.)), 1.); }"};
  /* la lumière du cycliste (lumiere.js), en dégradés : ses quinze formes viennent de ses matrices ; uForme : à quelle partie du corps est chaque os (-1 : le vélo) */
  const peint = {vertexShader: `${LUMIERE} ${TONS} ${CREUX_GL} attribute vec4 aPiece; ${OS_ADV(n)} uniform vec3 uPieces[${m}], uBain; uniform vec4 uDessin; uniform float uForme[${n}]; ${RELIEF_MAILLOT} varying vec3 vJ, vO, vN, vV, vD; varying vec4 vBrume; varying vec3 vCreux, vSorte;
    void main() { vec4 w = LIEU, q = viewMatrix * w; vN = normalize(NORMALE); vec3 b = w.xyz - cameraPosition, demi; vV = -normalize(b); demi = SOLEIL + vV; vD = demi / max(length(demi), 1e-3); vec3 teinte = uPieces[int(dot(aPiece, uDessin) + .5)]; float forme = uForme[int((aP.w > 4096. ? aOs.x : aOs.y) + .5)], peau = clamp((teinte.r - teinte.b) * 1.6, 0., 1.) * step(teinte.b, teinte.g) * step(.14, teinte.b) * step(0., forme);
      if (forme >= 0.) vN = fondre(w.xyz, vN, forme); vec3 jour = tonJour(teinte); ${NOIR_CLAIR} vec3 obscur = tonOmbre(teinte); vJ = jour * uBain; vO = obscur * mix(vec3(1.), uBain, .74);
      lumiereTissu(teinte, jour, obscur, vN, forme == 0. ? 0. : peau, forme == 0. ? 1. - peau : 0., vJ, vO); vCreux = vec3(creux(w.xyz, vN), peau); vSorte = forme < 0. ? vec3(.30, 26., 0.) : forme == 1. ? vec3(.30, 40., 0.) : vec3(.08, 12., .10) * (1. - peau);
      gl_Position = projectionMatrix * q; vec3 b0 = perso(vec3(0.), b, -q.z); vBrume = vec4(b0, perso(vec3(1.), b, -q.z).g - b0.g); }`,
    fragmentShader: `${LUMIERE} ${PEINDRE} ${TONS} uniform highp vec3 uBain; varying vec3 vJ, vO, vN, vV, vD; varying vec4 vBrume; varying vec3 vCreux, vSorte; void main() { float j; vec3 c = peindre(vJ, vO, normalize(vN), vV, vD, vCreux.xy, vCreux.z, vSorte, ${REFLET}, j); gl_FragColor = vec4(c * vBrume.a + vBrume.rgb, 1.); }`};
  const trait = lisse => ({side: THREE.BackSide, vertexShader: `${OS_ADV(n)} ${TRAIT_LOIN(lisse)}
    void main() { vec4 v = viewMatrix * LIEU, q = projectionMatrix * v; vec2 d = (mat3(viewMatrix) * NORMALE).xy; float l = length(d); if (l > 1e-4) q.xy += d / l * epais(v.z) * uTaille.y / 1080. * 2. / uTaille * q.w;
      vec4 r = projectionMatrix * vec4(v.xy, v.z - .04, 1.); q.z = r.z / r.w * q.w; gl_Position = q; }`, ...ENCRE_TRAIT(lisse)});
  const voile = {side: THREE.DoubleSide, transparent: true, depthWrite: false, vertexShader: `attribute vec4 aPiece; ${OS_ADV(n)} uniform vec3 uPieces[${m}]; varying vec3 vC, vN; varying float vLoin;
    void main() { vC = uPieces[int(aPiece.x + .5)]; vN = NORMALE; vec4 q = viewMatrix * LIEU; vLoin = -q.z; gl_Position = projectionMatrix * q; }`, fragmentShader: matiereVoile().fragmentShader};
  const bord = trait(true); if (PEINT) bord.vertexShader = bord.vertexShader.replace(/vTrait = .5 \* mix\(.3, 1., k\); return mix\(.7, 2.05, k\);/, "vTrait = mix(.18, .34, k); return mix(.6, 1.1, k);");   // plus de trait noir : un bord d'un point, à peine foncé, qui adoucit l'escalier
  return ADV.matieres = {corps: PEINT ? peint : corps, trait: trait(false), lisere: bord, voile};
}
class Adversaire {
  constructor(i, P = ADV.P) {   // P : son fichier, déplié (adversaires.gz, ou celui d'une rencontre)
    this.P = P; const n = P.os.length, M = matieresAdversaire(), communs = {...FLOTTE, uCielTissu: CIEL_TISSU, uOs: {value: new Float32Array(n * 12)}, uPieces: {value: Array.from({length: TEINTES_ADV}, () => new THREE.Vector3())}, uDessin: {value: new THREE.Vector4(1, 0, 0, 0)}, uBain: {value: new THREE.Vector3(1, 1, 1)}, uTaille: IMAGE.taille, uAlpha: {value: 0}, uFa: {value: null}, uFb: {value: null}, uForme: {value: Float32Array.from(P.os, o => /^(velo|ped|roue|rayons)/.test(o) ? -1 : formeOs(o))}};
    this.formes = {a: LOIN_FORME(), b: LOIN_FORME(), image: -1}; communs.uFa.value = this.formes.a; communs.uFb.value = this.formes.b;
    this.u = communs; this.g = new THREE.Group(); this.g.name = "adversaire" + i; this.g.rotation.order = "YZX"; this.g.visible = false; scene.add(this.g); this.tache = {m: null}; this.finesse = ""; this.modele = "";
    const u = noms => Object.fromEntries(noms.map(k => [k, communs[k]])), piece = (m, ordre) => { const o = new THREE.Mesh(new THREE.BufferGeometry(), m); o.frustumCulled = false; o.renderOrder = ordre; o.name = "adversaire"; this.g.add(o); return o; };
    this.corps = piece(matiere(Object.assign({uniforms: u(["uOs", "uPieces", "uDessin", "uBain", "uVent", "uTF"].concat(PEINT ? ["uFa", "uFb", "uForme", "uCielTissu"] : []))}, M.corps)), ORDRE.cycliste); this.trait = piece(matiere(Object.assign({uniforms: u(["uOs", "uTaille", "uVent", "uTF"])}, M.trait)), ORDRE.cycliste);
    this.lisere = piece(lisere(Object.assign({uniforms: u(["uOs", "uTaille", "uVent", "uTF"])}, M.lisere)), ORDRE.lisse + 3); this.voile = piece(matiere(Object.assign({uniforms: u(["uOs", "uPieces", "uAlpha", "uVent", "uTF"])}, M.voile)), ORDRE.lisse + 2);
    if (PEINT) { this.trait.visible = false; const formes = () => formesEnregistrees(this.formes, P.os, this.posture, this.u.uOs.value, this.g); avecFormes(this.corps, null, formes);
      this.g.userData.ombre = {bain: () => this.u.uBain.value.y, formes: () => formesEnregistrees(this.formes, P.os, this.posture, this.u.uOs.value, this.g, true), get av() { return this.de.posture.roue_av; }, get ar() { return this.de.posture.roue_ar; }, get engin() { return !!this.de.posture.engin; }, de: this}; }
    this.part = new Float32Array(5); this.repartir();
  }
  repartir() { this.angle = Math.random() * 6.283; this.roue = 0; this.incl = 0; this.part.fill(0); this.part[0] = 1; this.signe = null; this.regard = 0; }
  /* fiche : {modele, dessin (0 à 3), couleurs: {peau: "#…", …}} */
  habiller(f) {
    const P = this.P, c = P.pieces.map(k => new THREE.Color(f.couleurs[k] || "#888888")); this.fiche = f; this.modele = f.modele; this.posture = P.postures[P.modeles[f.modele].posture]; this.finesse = "";
    P.teintes.forEach(([i, k, r, v, b], j) => { const x = i < 0 ? {r: 0, g: 0, b: 0} : c[i]; this.u.uPieces.value[j].set(clamp(x.r * k + r, 0, 1), clamp(x.g * k + v, 0, 1), clamp(x.b * k + b, 0, 1)); });
    this.u.uDessin.value.set(...[0, 1, 2, 3].map(i => +(i === f.dessin))); this.repartir();
  }
  affiner(nom) {
    if (nom === this.finesse) return; this.finesse = nom; this.corps.geometry = formeAdversaire(this.P, this.modele, nom); this.trait.geometry = this.lisere.geometry = formeAdversaire(this.P, this.modele, nom + "T");
    const v = formeAdversaire(this.P, this.modele, "voile"); if (v) this.voile.geometry = v; this.sansVoile = !v;
  }
  baigner(ombre) {
    let s = S.s;
    for (const b of PELOTON.L) if (b.corps === this) { s += b.d; break; }
    lumiereDuLieu(s, this.u.uBain.value, ombre);
  }   // sous les arbres, il s'assombrit comme moi
  pointVelo(p) { if (this.posture.feu) p.set(...this.posture.feu); const V = this.u.uOs.value, i = 22 * 12, {x, y, z} = p, l = k => V[i + k] * x + V[i + k + 1] * y + V[i + k + 2] * z + V[i + k + 3]; return p.set(l(0), l(4), l(8)); }   // un point du vélo, là où il est penché
  saluer(cote) { this.signe = {t: 0, cote}; }   // un signe de la main ("l" ou "r")
  jeter(sesFormes) {   // il ne reviendra pas ; sesFormes : elles servent encore à d'autres
    this.cacher(); scene.remove(this.g); if (this.tache.m) scene.remove(this.tache.m); for (const o of this.g.children) o.material.dispose(); if (!sesFormes) for (const g of this.P.formes.values()) g && g.dispose(); }
  cacher() { this.g.visible = false; if (this.tache.m) this.tache.m.visible = false; }
  /* ses os ; o : {v, cadence, libre, pente, danse, arret, virage (rad), regard (rad, + = à gauche)} ; loin : la distance à la caméra (m) */
  poser(dt, o, loin) {
    const p = this.posture, D = p.poses, n = this.P.os.length, nv = n - 4, L = nv * 12, N = this.P.N, V = this.u.uOs.value, W = this.part, ou = p.ou, doux = 1 - Math.exp(-dt / .3);
    this.affiner(loin > 42 ? "loin" : loin > 12 ? "milieu" : "pres");
    // les jambes : elles tournent ; en roue libre, elles se mettent à plat
    if (o.arret) this.angle += dt * 0; else if (o.libre) { let d = ((Math.PI / 2 - this.angle) % Math.PI + Math.PI) % Math.PI; if (d > Math.PI / 2) d -= Math.PI; this.angle += d * (1 - Math.exp(-dt / .25)); } else this.angle = (this.angle + (o.cadence || 80) / 60 * 6.28318 * dt) % 6.28318;
    // la façon de se tenir : assis, en haut du cintre dans une côte, en bas dans une descente, en danseuse, pied à terre
    const veut = o.arret ? 4 : o.danse ? 3 : o.v > 11 || o.pente < -.03 && o.v > 8 ? 2 : o.pente > .045 ? 1 : 0; let somme = 0; for (let k = 0; k < 5; k++) { W[k] += ((k === veut ? 1 : 0) - W[k]) * doux; if (W[k] < .004) W[k] = 0; somme += W[k]; }
    V.fill(0); const a = this.angle / 6.28318 * N, i0 = Math.floor(a) % N, i1 = (i0 + 1) % N, f = a - Math.floor(a), ajouter = (pose, w) => { if (w > 0) for (let i = 0, j = pose * L; i < L; i++, j++) V[i] += D[j] * w; };
    ["assis", "haut", "bas", "danse"].forEach((nom, k) => { const w = W[k] / somme; ajouter(ou[nom] + i0, w * (1 - f)); ajouter(ou[nom] + i1, w * f); }); ajouter(ou.arret, W[4] / somme);
    if (this.signe) {   // un signe : le buste, la tête et ce bras-là suivent l'enregistrement
      const s = this.signe, x = s.t * 10, k = Math.floor(x); s.t += dt; if (k >= 21) this.signe = null;
      else { const e = lisse(0, .25, s.t) * lisse(2.2, 1.9, s.t), j = (ou["salut_" + s.cote] + k) * L, g = x - k; this.P.os.forEach((nom, b) => { if (b >= nv || !(b >= 2 && b < 6 || nom.endsWith("_" + s.cote) && /clav|arm|hand/.test(nom))) return; for (let i = b * 12; i < b * 12 + 12; i++) V[i] += ((D[j + i] * (1 - g) + D[j + L + i] * g) - V[i]) * e; }); }
    }
    this.regard += ((o.regard || 0) - this.regard) * (1 - Math.exp(-dt / .25)); if (Math.abs(this.regard) > .01) { this.tourner(4, p.cou, this.regard * .4); this.tourner(5, p.tete, this.regard, p.cou, this.regard * .4); }
    // les roues : sur le vélo, tournées de ce qu'il a roulé ; les bâtons s'effacent dans un voile dès qu'ils vont trop vite pour l'œil
    if (!o.arret) this.roue = (this.roue + o.v * dt / (p.rayons ? p.rayons[0] * this.g.scale.x : .336)) % 6.28318; const flou = loin > 12 ? .8 : lisse(3, 8, o.v), voile = !this.sansVoile && flou > .02 && loin < 60; const vu = this.batons = loin < 12 && flou < (this.batons ? .55 : .45);
    const c = Math.cos(this.roue), s = Math.sin(this.roue), b = 22 * 12; for (let r = 0; r < 4; r++) { const q = r % 2 ? p.roue_ar : p.roue_av, d = (nv + r) * 12, y = q[1] - c * q[1] + s * q[2], z = q[2] - s * q[1] - c * q[2];
      for (let l = 0; l < 3; l++) { const h = b + l * 4, A = V[h], B = V[h + 1], C = V[h + 2]; if (r > 1 && !vu && !this.sansVoile) { V[d + l * 4] = V[d + l * 4 + 1] = V[d + l * 4 + 2] = 0; V[d + l * 4 + 3] = l === 1 ? -9999 : 0; continue; } V[d + l * 4] = A; V[d + l * 4 + 1] = B * c + C * s; V[d + l * 4 + 2] = -B * s + C * c; V[d + l * 4 + 3] = V[h + 3] + B * y + C * z; } }
    this.voile.visible = voile; this.u.uAlpha.value = .5 * flou;
  }
  /* un os tourne sur lui-même (la tête, autour de la verticale) ; q, a2 : le petit mouvement de l'os qui le porte */
  tourner(os, q, a, q2, a2) {
    const V = this.u.uOs.value, i = os * 12, m = (q, a) => { const x = V[i] * q[0] + V[i + 1] * q[1] + V[i + 2] * q[2] + V[i + 3], z = V[i + 8] * q[0] + V[i + 9] * q[1] + V[i + 10] * q[2] + V[i + 11], c = Math.cos(a), s = Math.sin(a);
      for (let k = 0; k < 4; k++) { const X = V[i + k] - (k === 3 ? x : 0), Z = V[i + 8 + k] - (k === 3 ? z : 0); V[i + k] = c * X + s * Z + (k === 3 ? x : 0); V[i + 8 + k] = -s * X + c * Z + (k === 3 ? z : 0); } }; m(q, a); if (q2) m(q2, a2);
  }
}
const nouvelAdversaire = i => { const a = new Adversaire(i); ADV.corps.push(a); return a; };

/* ---- une allure tirée au sort ---- : des couleurs qui vont ensemble, jamais tout en blanc (c'est le fantôme) */
const PEAUX = ["#F6D2B4", "#EDBB94", "#EDBB94", "#D49A6E", "#B47A50", "#8A5636", "#5E3A24"], CHEVEUX = ["#2A1E18", "#2A1E18", "#6A4228", "#B87A3A", "#E8C060", "#C8442E", "#8E8A84"];
const MAILLOTS = [["#C8452E", "#F5E9CA", "#1E2B48"], ["#2F7FA8", "#F2F0E8", "#F29D43"], ["#E3B23C", "#24354B", "#F5E9CA"], ["#3F7D5A", "#F5E9CA", "#E3B23C"], ["#24354B", "#E8764A", "#F5E9CA"], ["#8A3B52", "#F2D7C4", "#24354B"], ["#5B5FA8", "#F2F0E8", "#E8C060"],
  ["#D97B8F", "#2B3550", "#F5E9CA"], ["#4FA3A5", "#24354B", "#F5E9CA"], ["#E08A3C", "#F5E9CA", "#5A3A2C"], ["#6E8F3C", "#24302A", "#F2F0E8"], ["#3A3F4C", "#D9503C", "#E8E4DC"]], CADRES = ["#D95134", "#2F6F98", "#24354B", "#E3B23C", "#3F7D5A", "#F0E6CE", "#8A3B52", "#4A4F5C", "#72ADA7"];
function ficheAdversaire(hasard, modele) {
  const un = L => L[Math.floor(hasard() * L.length)], noms = Object.keys(ADV.P.modeles), m = modele || un(noms), [a, b, c] = un(MAILLOTS), cadre = un(CADRES), clair = "#F2EDDE", sombre = "#1E2430";
  return {modele: m, dessin: Math.floor(hasard() * 4), couleurs: {peau: un(PEAUX), iris: "#3A2A1E", cheveux: un(CHEVEUX), tete_couleur: un([clair, sombre, b, b]), couleurs0: a, couleurs1: b, couleurs2: c, bas_couleurs0: un([sombre, sombre, "#24354B", "#2C2C34"]), bas_couleurs1: a,
    chaussettes_couleur: un([clair, a, sombre]), chaussures_couleur: un([clair, sombre, b]), gants_couleur: un([sombre, a]), cadre, cadre2: un([clair, sombre, cadre]), jante: "#1C1C22", selle: un([sombre, "#5A3A2C"]), guidoline: un([sombre, clair, cadre]), pneu: "#1D1D22"}};
}
