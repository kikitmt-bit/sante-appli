/* figurine.js : le coureur, fabriqué par le code, pièce par pièce (5/12).
   Kiki (5/12) : le corps réaliste aux habits peints sur la peau (col en pixels, gants en tache, chaussure = pied peint) n'allait
   pas avec la DA ; il veut un personnage « un peu plus cubique, plus jeu vidéo », sympa, bien animé, et surtout PERSONNALISABLE
   à l'infini, comme le vélo : yeux, coiffures, barbes, casques, lunettes, hauts, bas, chaussettes, chaussures, gants… jusqu'aux
   objets les plus fous (casque et maillot de football américain, cape, tutu, couronne…).

   Comment : on garde le squelette du grimpeur (53 os) et toutes ses animations (coureur.js : pédalage, danseuse, mains
   au cintre, pied à terre…). Dessus, un seul maillage fait de volumes francs (pavés arrondis,
   fuseaux à 8 pans), chaque sommet accroché à un seul os : une figurine articulée, dessinée en UN appel (5 coureurs restent
   légers sur l'écran du vélo). Chaque vêtement est un vrai volume posé sur le corps (col, poignets, gants à doigts, chaussures
   à semelle), pas une couleur sur la peau.

   Figurine.habiller(e, fiche) : e = un équipage de Coureur ; fiche = { peau, yeux, iris, sourcils, bouche, coiffure, cheveux,
   barbe, tete, lunettes, haut, motif, couleurs: [c1, c2, c3], numero, bas, bas_couleurs, chaussettes, chaussettes_couleur,
   chaussures, chaussures_couleur, gants, gants_couleur, extras: [...] } (voir PIECES et FICHE_DEFAUT). Rappelable à volonté.
   Repère : celui du coureur au repos (pose en A) : x = sa gauche, y = haut, z = devant ; en mètres. */
"use strict";
window.Figurine = (function () {
  const PI = Math.PI, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

  /* ---------- le catalogue (ce qui se choisit ; plus tard, ce qui se gagne) ---------- */
  const PIECES = {
    peau: { nom: "Peau", couleurs: ["#F6D2B4", "#EDBB94", "#D49A6E", "#B47A50", "#8A5636", "#5E3A24"] },
    yeux: { nom: "Yeux", choix: { points: "Points", ovales: "Ovales", grands: "Grands yeux BD", mi: "Mi-clos" } },
    iris: { nom: "Couleur des yeux", couleurs: ["#3A2A1E", "#3A78C8", "#3E9A5A", "#8A5A2E", "#7A4AC8"] },
    bouche: { nom: "Bouche", choix: { sourire: "Sourire", dents: "Grand sourire", o: "Oh !", neutre: "Sérieux" } },
    coiffure: { nom: "Coiffure", choix: { rase: "Rasé", courte: "Courte", meche: "Mèche", crete: "Crête", queue: "Queue de cheval", afro: "Afro", longue: "Carré" } },   // (lot 2e) l'identifiant « longue » est gardé (choix sur l'appareil) : c'est maintenant un carré
    cheveux: { nom: "Cheveux", couleurs: ["#2A1E18", "#6A4228", "#B87A3A", "#E8C060", "#C8442E", "#E8E4DC", "#3A7AE0", "#E85AA0"] },
    barbe: { nom: "Barbe", choix: { aucune: "Aucune", courte: "Courte", moustache: "Moustache", longue: "Carré" } },   // (lot 2e) l'identifiant « longue » est gardé (choix sur l'appareil) : c'est maintenant un carré
    tete: { nom: "Sur la tête", choix: { route: "Casque de route", aero: "Casque aéro", foot: "Casque de foot US", casquette: "Casquette", bonnet: "Bonnet à pompon", viking: "Viking", couronne: "Couronne", aucun: "Rien" } },
    lunettes: { nom: "Lunettes", choix: { aucune: "Aucune", sport: "De sport", rondes: "Rondes", etoiles: "Étoiles" } },
    haut: { nom: "Haut", choix: { maillot: "Maillot", long: "Manches longues", foot: "Maillot de foot US", hawai: "Chemise hawaïenne", costume: "Costume" } },
    motif: { nom: "Motif", choix: { uni: "Uni", bandes: "Bande", flancs: "Flancs", bicolore: "Bicolore", pois: "Pois", echarpe: "Écharpe", puys: "Chaîne des Puys" } },
    bas: { nom: "Bas", choix: { cuissard: "Cuissard", short: "Short de plage", pantalon: "Pantalon", tutu: "Tutu" } },
    chaussettes: { nom: "Chaussettes", choix: { basses: "Basses", hautes: "Hautes", aucune: "Sans" } },
    chaussures: { nom: "Chaussures", choix: { velo: "Vélo", baskets: "Baskets montantes", bottes: "Bottes", clown: "Clown" } },
    gants: { nom: "Gants", choix: { mitaines: "Mitaines", longs: "Longs", aucun: "Sans", boxe: "De boxe" } },
    extras: { nom: "Petits plus", plusieurs: true, choix: { dossard: "Dossard", cape: "Cape", sac: "Sac à dos", noeud: "Nœud pap'" } },
  };
  const COULEURS = ["#E8483C", "#F2C230", "#2FA8B8", "#3A63C8", "#1E2B48", "#2B9A5E", "#E9579B", "#8A5CD0", "#F2F0E8", "#1C1C22", "#F08A2C", "#7FD34E"];
  const FICHE_DEFAUT = { peau: "#EDBB94", yeux: "ovales", iris: "#3A2A1E", bouche: "sourire", coiffure: "courte", cheveux: "#6A4228", barbe: "aucune",
    tete: "route", tete_couleur: "#F2F0E8", lunettes: "sport", haut: "maillot", motif: "uni", couleurs: ["#E8483C", "#F2F0E8", "#1C1C22"], numero: 23,
    bas: "cuissard", bas_couleurs: ["#1C1C22", "#E8483C"], chaussettes: "basses", chaussettes_couleur: "#F2F0E8", chaussures: "velo", chaussures_couleur: "#F2F0E8",
    gants: "mitaines", gants_couleur: "#1C1C22", extras: [] };

  /* ---------- les formes ---------- */
  // un pavé arrondi (le volume de base : « cubique » mais jamais une arête vive), centré sur 0
  function pave(sx, sy, sz, r = .02, seg = 3) {
    const g = new THREE.BoxGeometry(sx, sy, sz, seg, seg, seg), a = g.attributes.position.array;
    r = Math.min(r, sx / 2 - 1e-4, sy / 2 - 1e-4, sz / 2 - 1e-4);
    const ix = sx / 2 - r, iy = sy / 2 - r, iz = sz / 2 - r, v = V(), q = V();
    for (let i = 0; i < a.length; i += 3) {
      v.set(a[i], a[i + 1], a[i + 2]); q.set(Math.max(-ix, Math.min(ix, v.x)), Math.max(-iy, Math.min(iy, v.y)), Math.max(-iz, Math.min(iz, v.z)));
      const d = v.clone().sub(q); if (d.lengthSq() > 1e-12) v.copy(q).addScaledVector(d.normalize(), r);
      a[i] = v.x; a[i + 1] = v.y; a[i + 2] = v.z;
    }
    return g;
  }
  const boule = (r, det = 1, sx = 1, sy = 1, sz = 1) => new THREE.IcosahedronGeometry(r, det).scale(sx, sy, sz);
  // le repère d'un segment : y le long de A→B, z au plus près de « devant » f
  function base(A, B, f = V(0, 0, 1)) {
    const y = B.clone().sub(A).normalize(), z = f.clone().addScaledVector(y, -f.dot(y)).normalize(), x = y.clone().cross(z).normalize();
    return new THREE.Matrix4().makeBasis(x, y, z).setPosition(A);
  }
  const placer = (g, M) => g.applyMatrix4(M);
  const en = (g, x, y, z) => g.translate(x, y, z);
  /* un fuseau à n pans le long de A→B : des anneaux [t, rx, rz, couleur, dz, dx] (t de 0 à 1 ; couleur = texte, ou fonction (pan, n, t)
     pour un motif) ; deux anneaux au même t font une marche franche (le bord d'une manche, d'une chaussette) ; bouts arrondis. */
  // (8/12) lisse : ombré en douceur (normales calculées pour chaque anneau : les bras et les jambes ont le même modelé que le buste)
  function fuseau(A, B, f, anneaux, n = 8, bouts = [true, true], deux = false, lisse = false) {
    const L = A.distanceTo(B), R = anneaux.map(([t, rx, rz, c, dz = 0, dx = 0]) => ({ y: t * L, rx, rz, c, dz, dx })), out = [];
    const pt = (r, k) => { const a = (k + .5) / n * PI * 2; return [r.dx + r.rx * Math.sin(a), r.y, r.dz + r.rz * Math.cos(a)]; };
    const coul = (r, k) => typeof r.c === "function" ? r.c(k, n, r.y / L) : r.c;
    const pos = [], cols = [], nor = [], Y = V(0, 1, 0);
    const tri = (p, q, s, c, np, nq, ns) => { pos.push(...p, ...q, ...s); cols.push(c, c, c); if (lisse) nor.push(...np, ...nq, ...ns); };
    const nrm = (r, k, sl) => { const a = (k + .5) / n * PI * 2, v = V(Math.sin(a) / Math.max(r.rx, 1e-4), 0, Math.cos(a) / Math.max(r.rz, 1e-4)).normalize(); v.y = -sl; return v.normalize().toArray(); };
    // 14E : une normale commune aux deux côtés de chaque anneau.
    // Les marches à hauteur identique (ourlet, chaussette) gardent leur arête.
    if (bouts[0]) { const r0 = R[0], m = Math.min(r0.rx, r0.rz); R.unshift({ y: r0.y - m * .45, rx: r0.rx * .72, rz: r0.rz * .72, c: r0.c, dz: r0.dz, dx: r0.dx }); }
    if (bouts[1]) { const r1 = R[R.length - 1], m = Math.min(r1.rx, r1.rz); R.push({ y: r1.y + m * .45, rx: r1.rx * .72, rz: r1.rz * .72, c: r1.c, dz: r1.dz, dx: r1.dx }); }
    function normaleAnneau(i,k){
      const r=R[i], avant=R[i-1], apres=R[i+1];
      const a=avant && r.y-avant.y>1e-6 ? avant:r;
      const b=apres && apres.y-r.y>1e-6 ? apres:r;
      if(a===b)return nrm(r,k,0);
      const n=nrm(r,k,0), p=pt(a,k), q=pt(b,k);
      return nrm(r,k,(n[0]*(q[0]-p[0])+n[2]*(q[2]-p[2]))/(b.y-a.y));
    }
    for (let i = 0; i < R.length - 1; i++) {
      const r0 = R[i], r1 = R[i + 1], dy = r1.y - r0.y, dr = (r1.rx + r1.rz - r0.rx - r0.rz) / 2;
      const marche = Math.abs(dy) < 1e-6, nm = [0, dr > 0 ? -1 : 1, 0], sl = marche ? 0 : dr / dy;
      for (let k = 0; k < n; k++) {
        const a = pt(r0, k), b = pt(r0, (k + 1) % n), c = pt(r1, (k + 1) % n), d = pt(r1, k), col = coul(r0, k);
        const N=(j,c)=>marche ? nm : lisse ? normaleAnneau(j,c) : nrm(R[j],c,sl);
        const na=N(i,k),nb=N(i,(k+1)%n),nc=N(i+1,(k+1)%n),nd=N(i+1,k);
        tri(a, b, c, col, na, nb, nc); tri(a, c, d, col, na, nc, nd);
      }
    }
    const bout = (r, k, sg) => { const v = V(...nrm(r, k, 0)).multiplyScalar(.55).add(V(0, sg * .85, 0)).normalize(); return v.toArray(); };
    if (bouts[0]) { const r = R[0], m = Math.min(r.rx, r.rz), c = [r.dx, r.y - m * .3, r.dz]; for (let k = 0; k < n; k++) tri(c, pt(r, (k + 1) % n), pt(r, k), coul(r, k), [0, -1, 0], bout(r, (k + 1) % n, -1), bout(r, k, -1)); }
    if (bouts[1]) { const r = R[R.length - 1], m = Math.min(r.rx, r.rz), c = [r.dx, r.y + m * .3, r.dz]; for (let k = 0; k < n; k++) tri(c, pt(r, k), pt(r, (k + 1) % n), coul(r, k), [0, 1, 0], bout(r, k, 1), bout(r, (k + 1) % n, 1)); }
    // vu des deux côtés (le tulle) : l'envers est décalé d'1,5 mm sous l'endroit (sinon les deux faces se battent et le tulle sort noir par taches)
    if (deux) for (let i = 0, m = pos.length; i < m; i += 9) { const A0 = V(...pos.slice(i, i + 3)), B0 = V(...pos.slice(i + 3, i + 6)), C0 = V(...pos.slice(i + 6, i + 9));
      const nn = B0.clone().sub(A0).cross(C0.clone().sub(A0)).normalize().multiplyScalar(-.0015);
      pos.push(...A0.add(nn).toArray(), ...C0.add(nn).toArray(), ...B0.add(nn).toArray()); cols.push(cols[i / 3], cols[i / 3], cols[i / 3]); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.userData.couleurs = cols;
    if (lisse && !deux) g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
    placer(g, base(A, B, f));
    if (lisse && !deux) g.userData.normales = Array.from(g.attributes.normal.array);
    return g;
  }
  // une forme lisse (sphère, ellipsoïde) : ses normales sont gardées telles quelles (sinon l'atelier la refait à facettes)
  const garderLisse = g => { if (g.index) g = g.toNonIndexed(); g.userData.normales = Array.from(g.attributes.normal.array); return g; };

  /* ---------- l'atelier : des pièces [géométrie, couleur, os, fiche] puis un seul maillage accroché au squelette ----------
     Une pièce faite sur un gabarit porte sa couleur et son os PAR SOMMET (le torse plie avec chaque os du dos). La fiche
     { nom, sur: "tete" | "torse" | "libre", enfonce, appui } sert au contrôle (Figurine.controler). */
  /* (lot 2d) le tissu qui flotte avec la vitesse : chaque sommet porte « flotte » (0 = collé au corps ; jusqu'à 0,3 = le bas du dos du maillot,
     qui ondule de quelques millimètres ; au-delà = ce qui pend librement, la cape, la cravate : ça ondule et ça se soulève vers l'arrière).
     Le vent (uVent, 0 à 1) et le temps (uTF) sont réglés par Coureur.poser ; le même code dans le matériau du jeu (code/cycliste/matieres.js) */
  const FLOTTE_U = window.FLOTTE_U = window.FLOTTE_U || { uVent: { value: 0 }, uTF: { value: 0 } };
  const FLOTTE_TETE = "attribute float flotte;\nuniform float uVent, uTF;\n";
  const FLOTTE_DEC = "\nif (flotte > 0.) { float wF = flotte * uVent, oF = sin(uTF * 13. + position.y * 26. + position.x * 9.) * .6 + sin(uTF * 21. + position.y * 47. - position.x * 5.) * .4, lF = max(0., flotte - .3) / .7 * uVent;"
    + " transformed += objectNormal * oF * wF * .012; transformed.z -= lF * (.1 + .015 * oF); transformed.y += lF * .03; }\n";
  const flotter = vs => FLOTTE_TETE + vs.replace("#include <begin_vertex>", "#include <begin_vertex>" + FLOTTE_DEC);
  function Atelier(os) { this.os = os; this.pieces = []; }
  Atelier.prototype.mettre = function (g, col, nomOs, fiche) { this.pieces.push([g, col, nomOs, fiche]); return this; };
  Atelier.prototype.maillage = function (squelette, materiau) {
    const geos = [], idx = {}; squelette.bones.forEach((b, i) => idx[b.name] = i);
    for (const [g0, col, nomOs, fiche] of this.pieces) {
      let g = g0.index ? g0.toNonIndexed() : g0.clone(); g.userData = g0.userData; for (const k of Object.keys(g.attributes)) if (k !== "position") g.deleteAttribute(k);
      const n = g.attributes.position.count, c = new Float32Array(n * 3), si = new Float32Array(n * 4), sw = new Float32Array(n * 4);
      const parSommet = g.userData.couleurs, parOs = g.userData.os, os2 = g.userData.os2, w2 = g.userData.w2, coul = new THREE.Color();
      // nomOs : un nom d'os, ou un point de gabarit { os, os2, w2 } (une pièce posée d'un bloc sur le torse suit les deux os du point)
      const bloc = nomOs && typeof nomOs === "object" ? nomOs : { os: nomOs, os2: null, w2: 0 };
      for (let i = 0; i < n; i++) { coul.set(parSommet ? parSommet[i] : col); c[i * 3] = coul.r; c[i * 3 + 1] = coul.g; c[i * 3 + 2] = coul.b;
        const a = parOs ? parOs[i] : bloc.os, b = parOs ? (os2 && os2[i]) : bloc.os2, w = parOs ? (w2 ? w2[i] : 0) : bloc.w2 || 0;
        si[i * 4] = idx[a] ?? 0; sw[i * 4] = 1 - (b ? w : 0); if (b && w > 0) { si[i * 4 + 1] = idx[b] ?? 0; sw[i * 4 + 1] = w; } }
      g.setAttribute("color", new THREE.BufferAttribute(c, 3)); g.setAttribute("skinIndex", new THREE.BufferAttribute(si, 4)); g.setAttribute("skinWeight", new THREE.BufferAttribute(sw, 4));
      g.setAttribute("motif", new THREE.BufferAttribute(new Float32Array(n).fill(this.mimiques && fiche ? traitsBD[fiche.nom] || 0 : 0), 1));
      g.setAttribute("flotte", new THREE.BufferAttribute(flotteDe(g, fiche && fiche.nom), 1));   // (lot 2d)
      if (g.userData.normales) g.setAttribute("normal", new THREE.Float32BufferAttribute(g.userData.normales, 3)); else g.computeVertexNormals();
      geos.push(g);
    }
    // (6/12) sommets partagés : deux sommets identiques (position, normale, couleur, os) n'en font qu'un ; l'image ne change pas, la carte graphique du vélo
    // (Mali-G52, freinée par le nombre de sommets) en traite ~2 fois moins
    const geo = THREE.BufferGeometryUtils.mergeVertices(THREE.BufferGeometryUtils.mergeBufferGeometries(geos), 1e-6);
    const m = new THREE.SkinnedMesh(geo, rigide(materiau)); m.name = "figurine"; m.frustumCulled = false; m.userData.triangles = geo.index.count / 3;
    return m;
  };
  // (lot 2d) le poids du vent sur chaque sommet d'une pièce, d'après son nom : la cape et la cravate pendent (de 0 en haut à 1 en bas),
  // le bas du dos du maillot ondule à peine ; le reste ne bouge pas
  function flotteDe(g, nom) {
    const p = g.attributes.position, n = p.count, out = new Float32Array(n);
    if (!["cape", "cravate", "torse", "ourlet"].includes(nom)) return out;
    let y0 = 1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < n; i++) { y0 = Math.min(y0, p.getY(i)); y1 = Math.max(y1, p.getY(i)); z0 = Math.min(z0, p.getZ(i)); z1 = Math.max(z1, p.getZ(i)); }
    const hy = Math.max(1e-6, y1 - y0), zc = (z0 + z1) / 2, hz = Math.max(1e-6, (z1 - z0) / 2);
    for (let i = 0; i < n; i++) { const bas = (y1 - p.getY(i)) / hy;
      if (nom === "cape") out[i] = .3 + .7 * bas; else if (nom === "cravate") out[i] = .3 + .4 * bas;
      else out[i] = .3 * Math.max(0, Math.min(1, (zc - p.getZ(i)) / hz)) * Math.max(0, Math.min(1, (bas - .4) / .6)); }
    return out;
  }
  /* (lot 2d) la figurine allégée, pour le loin (au-delà de ~30 m) : les sommets proches (même os, même couleur, même case de 3,6 cm) n'en font qu'un, à leur
     position moyenne ; les triangles qui s'écrasent disparaissent. Faite une fois à l'habillage, pour n'importe quelle tenue. */
  function alleger(g, cell) {
    const P = g.attributes.position, SI = g.attributes.skinIndex, C = g.attributes.color, n = P.count, cles = new Map(), rep = new Int32Array(n), som = [];
    const q = i => C ? Math.round(C.getX(i) * 12) * 169 + Math.round(C.getY(i) * 12) * 13 + Math.round(C.getZ(i) * 12) : 0;   // une couleur ne bave jamais sur sa voisine
    for (let i = 0; i < n; i++) { const k = SI.getX(i) + ":" + q(i) + ":" + Math.floor(P.getX(i) / cell) + ":" + Math.floor(P.getY(i) / cell) + ":" + Math.floor(P.getZ(i) / cell);
      let j = cles.get(k); if (j === undefined) { j = som.length; cles.set(k, j); som.push([i, 0, 0, 0, 0]); }
      const s = som[j]; s[1] += P.getX(i); s[2] += P.getY(i); s[3] += P.getZ(i); s[4]++; rep[i] = j; }
    const m = som.length, out = new THREE.BufferGeometry();
    for (const nom in g.attributes) { const a = g.attributes[nom], it = a.itemSize, arr = new a.array.constructor(m * it);
      for (let j = 0; j < m; j++) { const i = som[j][0]; for (let k = 0; k < it; k++) arr[j * it + k] = a.array[i * it + k]; }
      out.setAttribute(nom, new THREE.BufferAttribute(arr, it, a.normalized)); }
    const pa = out.attributes.position.array; for (let j = 0; j < m; j++) { const s = som[j]; pa[j * 3] = s[1] / s[4]; pa[j * 3 + 1] = s[2] / s[4]; pa[j * 3 + 2] = s[3] / s[4]; }
    const ix = g.index.array, garde = [];
    for (let t = 0; t < ix.length; t += 3) { const a = rep[ix[t]], b = rep[ix[t + 1]], c = rep[ix[t + 2]]; if (a !== b && b !== c && a !== c) garde.push(a, b, c); }
    out.setIndex(garde); return out;
  }
  /* (6/12) le matériau « rigide » : chaque sommet de la figurine suit un seul os (poids 1), donc le dessin ne lit qu'une matrice d'os au lieu de quatre.
     (7/12, lot 2b) deux au plus : le torse plie entre deux os du dos (Gabarit.osTorse) ; ailleurs le second poids vaut 0.
     Même rendu que le matériau du coureur (son cel shading compris), à partir de lui. */
  const RIGIDES = new Map();
  function rigide(base) {
    const cle = base.onBeforeCompile; if (RIGIDES.has(cle)) return RIGIDES.get(cle);
    const m = base.clone(); m.skinning = true;
    m.onBeforeCompile = (sh, r) => { if (cle) cle(sh, r);
      sh.vertexShader = sh.vertexShader
        .replace("#include <skinbase_vertex>", "mat4 osX = getBoneMatrix( skinIndex.x ) * skinWeight.x + getBoneMatrix( skinIndex.y ) * skinWeight.y; mat4 skinOs = bindMatrixInverse * osX * bindMatrix;")
        .replace("#include <skinnormal_vertex>", "objectNormal = ( skinOs * vec4( objectNormal, 0.0 ) ).xyz;")
        .replace("#include <skinning_vertex>", "transformed = ( skinOs * vec4( transformed, 1.0 ) ).xyz;");
      sh.vertexShader = flotter(sh.vertexShader); sh.uniforms.uVent = FLOTTE_U.uVent; sh.uniforms.uTF = FLOTTE_U.uTF; };   // (lot 2d) le tissu qui flotte
    m.customProgramCacheKey = () => "figurine-rigide3";
    RIGIDES.set(cle, m); return m;
  }
  /* ---------- le corps et ses habits, posés sur les gabarits (gabarit.js) ---------- */
  const Gb = window.Gabarit, T = Gb.tete, TO = Gb.torse, nappe = Gb.nappe, balayer = Gb.balayer, chemin = Gb.chemin, repere = Gb.repere, courbe = Gb.courbe, lis = Gb.lis;
  const assombrir = (h, k = .72) => "#" + new THREE.Color(h).multiplyScalar(k).getHexString();
  const eclaircir = (h, k = .35) => "#" + new THREE.Color(h).lerp(new THREE.Color(1, 1, 1), k).getHexString();
  const melange = (a, b, k) => "#" + new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString();
  const meta = (nom, sur, o = {}) => Object.assign({ nom, sur }, o);
  const VH = u => 1.525 - .1 * Math.max(0, 1 - Math.abs(u) / .55);   // l'encolure en V de la chemise hawaïenne
  const VC = u => 1.525 - .3 * Math.max(0, 1 - Math.abs(u) / .5);    // celle de la veste du costume
  const TOUR = { u0: -PI, u1: PI, nu: 24, boucle: true };
  /* (7/12, lot 2b) le maillot de vélo : son bas descend plus bas derrière (penché, il couvre le haut du cuissard, comme un vrai maillot),
     terminé par une bande élastique ; trois poches dans le bas du dos, leur liseré ; l'écharpe = une bande en biais, de l'épaule gauche à
     la hanche droite, devant comme derrière (elle se lit de loin, de dos). */
  const angle0 = u => Math.atan2(Math.sin(u), Math.cos(u));
  const OURLET = u => .978 - .046 * lis(PI * .42, PI * .92, Math.abs(angle0(u))), HOURLET = .03;
  const ECHARPE = u => 1.245 + .155 * Math.sin(u), LECH = .058;
  const POCHES = { bas: OURLET(PI) + HOURLET + .004, haut: 1.1, dU: .335 };   // dU : la demi-largeur d'une poche (radians, ~5 cm)
  const cycliste = f => f.haut === "maillot" || f.haut === "long";
  const dansPoche = (u, y) => { const a = Math.abs(angle0(u - PI)); return y >= POCHES.bas && y <= POCHES.haut && a <= POCHES.dU * 3.1; };

  // l'épaisseur des habits sur le torse en un point (pour y poser un dossard, un nœud, des bretelles… exactement dessus)
  function couche(f, u, y) {
    const h = f.haut; let e = 0;
    if ((h === "maillot" || h === "long") && y >= 1.505) e = .008;
    if (h === "foot" && y >= 1.33) e = .04;
    if (h === "hawai" && y >= .975 && y <= VH(u)) e = y > VH(u) - .03 ? .018 : .011;
    if (h === "costume" && y >= .93 && y <= VC(u)) e = y > VC(u) - .045 ? .019 : .013;
    if (h === "foot" && y >= .985 && y <= 1.01) e = Math.max(e, .006);
    if (cycliste(f)) { if (f.motif==="puys" && y>1.10 && y<1.50) e=Math.max(e,.005);
      if (y >= OURLET(u) && y <= OURLET(u) + HOURLET) e = Math.max(e, .0065);
      if (f.motif === "echarpe" && Math.abs(y - ECHARPE(u)) <= LECH) e = Math.max(e, .0035);
      if (dansPoche(u, y)) e = Math.max(e, .011); }
    if (f.bas === "short" && y < 1 && y > .86) e = Math.max(e, .02);
    return e;
  }
  // un chemin sur le torse, posé sur les habits : des points-clés [u, y], la hauteur suit la couche en chaque point
  function surHabits(f, cles, pas = 5, plus = .003) {
    const out = [];
    for (let i = 0; i < cles.length - 1; i++) for (let k = 0; k < pas; k++) { const t = k / pas, u = cles[i][0] + (cles[i + 1][0] - cles[i][0]) * t, y = cles[i][1] + (cles[i + 1][1] - cles[i][1]) * t; out.push(TO(u, y, couche(f, u, y) + plus)); }
    const [u, y] = cles[cles.length - 1]; out.push(TO(u, y, couche(f, u, y) + plus)); return out;
  }
  // une plaque épaisse (les deux faces et leurs bords) : visière, cape, cheveux longs
  function plaque(A, f, o, nom, sur) {
    A.mettre(nappe(f, Object.assign({}, o, { eps: o.ep, fond: -o.ep })), null, null, meta(nom, sur));
    const inv = (u, v, e) => { const s = f(u, v, -e); return { p: s.p, n: s.n.clone().negate(), os: s.os, os2: s.os2, w2: s.w2 }; };
    A.mettre(nappe(inv, Object.assign({}, o, { eps: o.ep, bords: { haut: false, bas: false, gauche: false, droite: false } })), null, null, meta(nom, sur, { appui: "libre" }));
  }
  function peintureTorse(f) {
    const [c1, c2, c3] = f.couleurs, bas = f.bas, [b1, b2] = f.bas_couleurs, haut = f.haut;
    const colBas = bas === "tutu" ? "#F6E6EE" : bas === "pantalon" && haut === "costume" ? "#25252E" : b1;
    return (u, y, i, j) => {
      if (cycliste(f) ? y < OURLET(u) + .0125 : y < 1) return colBas;   // (un maillot de vélo : la limite tombe sous sa bande élastique)
      if (haut === "costume") return "#F6F2EA";                                     // la chemise blanche sous la veste
      if (haut === "hawai") return Math.abs(u) < .7 && y > 1.3 ? f.peau : c1;       // le torse dans l'encolure
      const cote = Math.abs(Math.sin(u)) > .72;
      switch (f.motif) {
        case "bandes": return y > 1.24 && y < 1.33 ? c2 : y > 1.215 && y < 1.24 ? c3 : c1;
        case "flancs": return cote ? c2 : c1;
        case "bicolore": return y > 1.28 ? c1 : c2;
        case "pois": return ((i * 3 + j * 5) % 7 === 0) ? c2 : c1;
        default: return c1;
      }
    };
  }

  // Étude 14D. La morphologie change les volumes au montage, jamais la cinématique.
  // Une fiche sans profilBD garde le modèle initial. Les valeurs sont des coefficients, pas des cm.
  const profilsBD = Object.freeze({
    fin:     {bras: .85, jambe: .86, taille: .89, poitrine: .95},
    sport:   {bras: .93, jambe: .94, taille: .94, poitrine: 1},
    solide:  {bras: 1.06, jambe: 1.04, taille: 1.03, poitrine: 1.045}
  });
  function volumeBD(A, debut, profil, tete) {
    // Transformer ensemble toutes les couches, y compris les lunettes, sangles et coiffures.
    // Les données de l'atelier restent dans le repère du gabarit pour ses contrôles de contact.
    for (let k = debut; k < A.pieces.length; k++) {
      const g = A.pieces[k][0], pos = g.attributes.position;
      const normales = g.userData.normales;
      for (let j = 0; j < pos.count; j++) {
        const y = pos.getY(j);
        let xz, profondeur, hauteur = 1, pente = 0;
        if (tete) {
          // Tempe et mâchoire. Toutes les couches partagent la déformation.
          const h=Math.max(0,Math.min(1,(1.72-y)/.139));
          const machoire=h*h*(3-2*h);
          xz=.811-.166*machoire; profondeur=.89-.058*machoire; hauteur=.945;
          // Rentrer les flancs du visage sous les pommettes et marquer le menton.
          const front=Math.max(0, Math.min(1,(pos.getZ(j)-.038)/.095));
          const bas=Math.max(0,Math.min(1,(1.67-y)/.091));
          xz-=.084*front*bas;
          pos.setX(j,pos.getX(j)*(1-.046*front));
          pos.setZ(j,pos.getZ(j)+.01*machoire+.012*front*bas);
          pos.setY(j, 1.588 + (y - 1.588) * hauteur);
        } else {
          // Bassin et col inchangés. Transition douce entre taille et cage thoracique.
          const courbe = (centre, rayon) => {
            const t = (y-centre)/rayon;
            return Math.abs(t)>=1 ? [0,0] : [(1-t*t)**2,-4*t*(1-t*t)/rayon];
          };
          const [a,da]=courbe(1.13,.185), [b,db]=courbe(1.385,.145);
          xz=1+(profil.taille-1)*a+(profil.poitrine-1)*b;
          profondeur=1+(xz-1)*.7;
          pente=(profil.taille-1)*da+(profil.poitrine-1)*db;
        }
        const x=pos.getX(j), z=pos.getZ(j), centre=tete ? .035 : 0;
        pos.setXYZ(j,x*xz,pos.getY(j),centre+(z-centre)*profondeur);
        if (normales) {
          const i=j*3, nx=normales[i]/xz, nz=normales[i+2]/profondeur;
          const ny=(normales[i+1]-pente*(x*nx+.7*z*nz))/hauteur;
          const d=Math.hypot(nx,ny,nz)||1;
          normales[i]=nx/d; normales[i+1]=ny/d; normales[i+2]=nz/d;
        }
      }
    }
  }
  // 14E.1 : l'atelier anime le visage proche sans reconstruire la tenue.
  // Les marqueurs temporaires sont effacés avant la préparation du modèle lointain.
  const traitsBD = {sourcil:1,bouche:2,levre:3,oeil:4,iris:4,pupille:4,reflet:4,paupiere:4};
  function mimiquesBD(m) {
    const g=m.geometry, p=g.attributes.position, t=g.attributes.motif;
    const points=[];
    for(let i=0;i<t.count;i++)if(t.getX(i)){
      points.push([i,t.getX(i),p.getX(i),p.getY(i)]);
      t.setX(i,0);
    }
    const plage=k=>{
      const a=points.filter(v=>v[1]===k).map(v=>v[3]);
      return a.length ? (Math.min(...a)+Math.max(...a))/2 : 0;
    };
    const yc=plage(2),ye=plage(4);
    // Sourcils, inclinaison, sourire, ouverture, asymétrie, ouverture des yeux.
    const poses={repos:[0,0,0,1,0,1],calme:[.002,-.002,-.004,1,-.002,1],
      effort:[-.003,.003,-.006,2.1,-.002,.76],joie:[.005,-.002,.005,2.2,-.001,.85],
      souffle:[.003,.001,-.004,3.8,-.002,1.04],malice:[.001,0,.001,1,.004,.93]};
    const v=poses.repos.slice();
    return function(nom,dt){
      const cible=Object.prototype.hasOwnProperty.call(poses,nom)?poses[nom]:poses.repos;
      let change=false;
      for(let j=0;j<v.length;j++)if(v[j]!==cible[j]){
        const d=cible[j]-v[j];
        v[j]=dt==null||Math.abs(d)<.00001?cible[j]:v[j]+d*(1-Math.exp(-dt*12));
        change=true;
      }
      if(!change||!points.length)return;
      for(const [i,k,x,y] of points){
        const u=Math.max(-1,Math.min(1,x/.024));
        let dy=0;
        if(k===1)dy=v[0]+v[1]*(Math.abs(x)-.038)/.018+(x>0 ? Math.max(0,v[4]) : 0);
        if(k===2)dy=v[2]*u*u+v[4]*u+(v[3]-1)*(y-yc)*(1-u*u);
        if(k===3)dy=-(v[3]-1)*.0015;
        if(k===4)dy=(v[5]-1)*(y-ye);
        p.setY(i,y+dy);
      }
      p.updateRange.offset=points[0][0]*3;
      p.updateRange.count=(1+points[points.length-1][0]-points[0][0])*3;
      p.needsUpdate=true;
    };
  }
  function habiller(e, fiche = {}) {
    const profil = Object.prototype.hasOwnProperty.call(profilsBD,fiche.profilBD) ? profilsBD[fiche.profilBD] : null;
    const f = Object.assign({}, FICHE_DEFAUT, fiche); f.couleurs = (fiche.couleurs || FICHE_DEFAUT.couleurs).slice(); f.bas_couleurs = (fiche.bas_couleurs || FICHE_DEFAUT.bas_couleurs).slice();
    f.extras = new Set(fiche.extras || FICHE_DEFAUT.extras);
    // la pose de repos (pose en A) le temps de la construction
    const garde = e.reposC.map(([n]) => [n, n.position.clone(), n.quaternion.clone(), n.scale.clone()]);
    for (const [n, p, q, s] of e.reposC) { n.position.copy(p); n.quaternion.copy(q); n.scale.copy(s); }
    e.groupe.updateMatrixWorld(true);
    let corps = null; e.coureur.traverse(n => { if (n.name === "corps") corps = n; });
    if (e.figurine) { e.figurine.parent.remove(e.figurine); e.figurine.geometry.dispose(); }
    if (e.figurineLoin) { e.figurineLoin.parent.remove(e.figurineLoin); e.figurineLoin.geometry.dispose(); e.figurineLoin = null; }
    const inv = new THREE.Matrix4().copy(corps.matrixWorld).invert(), P = nom => V().setFromMatrixPosition(e.os[nom].matrixWorld).applyMatrix4(inv);
    const A = new Atelier(e.os), peau = f.peau, F = V(0, 0, 1);
    const haut = f.haut, [c1, c2] = f.couleurs, bas = f.bas, [b1, b2] = f.bas_couleurs, colBas = bas === "pantalon" && haut === "costume" ? "#25252E" : b1;

    /* le torse : une seule surface du cou au bassin ; chaque rangée suit l'os du dos à sa hauteur (il plie sans trou) */
    A.mettre(nappe(TO, Object.assign({ haut: Gb.TORSE.haut, bas: Gb.TORSE.bas, nv: 28, eps: 0, col: peintureTorse(f), lisse: true }, TOUR)), null, null, meta("torse", "torse", { appui: "libre" }));
    const tour = (y0, y1, eps, col, nom, o = {}) => A.mettre(nappe(TO, Object.assign({ haut: y0, bas: y1, nv: 1, eps, col }, TOUR, o)), null, null, meta(nom, "torse"));
    if (haut === "foot") tour(1.01, .985, .006, c1, "ourlet");
    if (cycliste(f)) {
      const peint = peintureTorse(f), liser = c2 !== c1 ? c2 : f.couleurs[2];
      // la bande élastique du bas : épaisse en bas, elle rejoint le maillot en haut (aucune marche sur le dessus)
      A.mettre(nappe(TO, Object.assign({}, TOUR, { nu: 48, haut: u => OURLET(u) + HOURLET, bas: OURLET, nv: 5, col: (u, y, i, j) => peint(u, OURLET(u) + .02, i, j),
        eps: (u, y) => { const d = y - OURLET(u); return d < .026 ? .0065 - .0035 * d / .026 : .003 - .0025 * (d - .026) / .004; }, bords: { haut: false, bas: true }, lisse: true })), null, null, meta("ourlet", "torse"));
      if (f.motif === "echarpe") A.mettre(nappe(TO, Object.assign({}, TOUR, { nu: 36, haut: u => ECHARPE(u) + LECH, bas: u => ECHARPE(u) - LECH, nv: 8, eps: .0035,
        col: (u, y) => Math.abs(y - ECHARPE(u)) > LECH - .015 ? f.couleurs[2] : c2, lisse: true })), null, null, meta("echarpe", "torse"));
      // 14F. Le panorama suit les poids du dos, même en danseuse. Aucune texture ajoutée.
      if(f.motif==="puys"){
        const c3=f.couleurs[2];
        const arriere=(u0,u1,nu,haut,bas,nv,eps,col,nom)=>A.mettre(nappe(TO,{
          u0:PI+u0,u1:PI+u1,nu,nv,eps,col,lisse:true,
          haut:u=>haut(u-PI),bas:u=>bas(u-PI),
          bords:{haut:false,bas:false,gauche:false,droite:false}
        }),null,null,meta(nom,"torse",{appui:"libre"}));
        const lointain=courbe([[-1.42,1.14],[-1.22,1.205],[-.96,1.245],[-.78,1.22],[-.52,1.246],[-.34,1.34],[-.18,1.384],[-.05,1.389],[.1,1.375],[.30,1.28],[.48,1.25],[.78,1.295],[.98,1.245],[1.42,1.15]]);
        const proche=courbe([[-1.42,1.12],[-.95,1.155],[-.67,1.205],[-.44,1.195],[-.15,1.158],[.15,1.175],[.46,1.225],[.66,1.233],[.93,1.188],[1.42,1.12]]);
        const disque=x=>.053*Math.sqrt(Math.max(0,1-((x-.59)/.245)**2));
        arriere(.345,.835,16,x=>1.35+disque(x),x=>1.35-disque(x),3,.0036,c3,"soleil");
        arriere(-1.42,1.42,36,lointain,()=>1.111,7,.0048,c2,"cretes");
        arriere(-.151,-.089,2,()=>1.424,()=>1.38,2,.0052,c2,"tour");
        arriere(-.137,-.103,1,()=>1.451,()=>1.415,2,.0056,c2,"antenne");
        arriere(-1.42,1.42,28,proche,()=>1.11,4,.0061,c3,"puy");
        // Rappel sur la poitrine et sur les brassards.
        for(const s of [-1,1])A.mettre(nappe(TO,{u0:s<0?-.92:.10,u1:s<0?-.1:.92,nu:8,nv:2,
          haut:u=>1.37-.049*Math.abs(u),bas:u=>1.347-.049*Math.abs(u),eps:.004,col:c2,lisse:true}),null,null,meta("chevron","torse"));
      }
      // les trois poches : un peu bombées vers le bas, le liseré en haut
      for (const k of [-1, 0, 1]) { const uc = PI + k * POCHES.dU * 2.08;
        A.mettre(nappe(TO, { u0: uc - POCHES.dU, u1: uc + POCHES.dU, nu: 4, haut: POCHES.haut, bas: POCHES.bas, nv: 4, lisse: true, bords: { haut: false, bas: false, gauche: false, droite: false },   // sans pied rentré dans le tissu : la couture suit le bord qu'on voit
          eps: (u, y) => .0045 + .0065 * lis(POCHES.haut, POCHES.bas + .02, y) * (1 - Math.pow((angle0(u - uc)) / POCHES.dU, 2)),
          col: (u, y, i, j) => profil ? (j===0 ? assombrir(c1,.77) : peint(u,y,i,j)) : j === 0 ? liser : peint(u, y, i, j) }), null, null, meta("poche", "torse")); }
    }
    if (haut === "maillot" || haut === "long") {
      tour(1.525, 1.505, .008, c2, "col");
      A.mettre(nappe(TO, { u0: -.025, u1: .025, nu: 1, haut: 1.505, bas: 1.29, nv: 8, eps: .003, col: "#C9CED6" }), null, null, meta("fermeture", "torse"));
      const s = TO(0, 1.488, .009); A.mettre(placer(pave(.018, .03, .012, .005), repere(s)), "#C9CED6", s, meta("tirette", "torse"));
    }
    if (haut === "foot") {   // les épaulières (une coque sur le haut du torse, deux sur les épaules), le numéro devant et derrière
      A.mettre(nappe(TO, Object.assign({ haut: Gb.TORSE.haut, bas: 1.33, nv: 6, eps: .04, col: (u, y, i, j) => j === 5 ? c2 : c1 }, TOUR)), null, null, meta("epaulieres", "torse"));
      for (const [s, c] of [[1, "l"], [-1, "r"]]) { const ep = P("upperarm_" + c); A.mettre(en(boule(1, 2, .1, .078, .105), ep.x + s * .005, ep.y + .012, ep.z), c1, "clavicle_" + c, meta("epaule", "libre")); }
      chiffresTorse(A, String(f.numero), 1.19, .11, .004, c2, true);
      chiffresTorse(A, String(f.numero), 1.2, .13, .004, c2, false);
    }
    if (haut === "hawai") {
      const fleur = (u, y, i, j) => {   // des fleurs en croix, bien rangées : 4 pétales blancs, un cœur jaune
        const r = Math.floor((j + 1) / 5), di = ((i + (r % 2) * 3 + 1) % 6) - 1, dj = ((j + 1) % 5) - 1;
        return di === 0 && dj === 0 ? "#F2C230" : Math.abs(di) + Math.abs(dj) === 1 ? "#F6F2EA" : c1; };
      A.mettre(nappe(TO, Object.assign({}, TOUR, { nu: 48, haut: VH, bas: .975, nv: 20, eps: .011, col: fleur })), null, null, meta("chemise", "torse"));
      A.mettre(nappe(TO, Object.assign({}, TOUR, { nu: 48, haut: VH, bas: u => VH(u) - .03, nv: 1, eps: .018, col: eclaircir(c1, .3) })), null, null, meta("col", "torse"));
      for (const y of [1.36, 1.27, 1.18, 1.09]) { const s = TO(0, y, .015); A.mettre(en(boule(.008, 0), s.p.x, s.p.y, s.p.z), "#F6F2EA", s, meta("bouton", "torse", { enfonce: true })); }
    }
    if (haut === "costume") {
      A.mettre(nappe(TO, Object.assign({}, TOUR, { nu: 40, haut: VC, bas: .93, nv: 14, eps: .013, col: "#25252E" })), null, null, meta("veste", "torse"));
      A.mettre(nappe(TO, Object.assign({}, TOUR, { nu: 48, haut: VC, bas: u => VC(u) - .045, nv: 1, eps: .019, col: "#16161C" })), null, null, meta("revers", "torse"));
      tour(1.525, 1.505, .008, "#F6F2EA", "col-chemise");
      if (!f.extras.has("noeud")) {   // la cravate : posée sur la chemise, large en bas, pointue au bout
        const larg = courbe([[1.25, 0], [1.285, .021], [1.44, .015], [1.48, .011]]);
        A.mettre(nappe((s, y, ep) => TO(s * Gb.angleDe(larg(y), y), y, ep), { u0: -1, u1: 1, nu: 4, haut: 1.48, bas: 1.25, nv: 10, eps: .004, col: "#C8202E" }), null, null, meta("cravate", "torse"));
        A.mettre(nappe((s, y, ep) => TO(s * Gb.angleDe(.015, y), y, ep), { u0: -1, u1: 1, nu: 3, haut: 1.503, bas: 1.478, nv: 2, eps: .009, col: "#A8101E" }), null, null, meta("noeud-cravate", "torse"));
      }
      for (const y of [1.16, 1.08]) { const s = TO(0, y, .016); A.mettre(en(boule(.009, 0), s.p.x, s.p.y, s.p.z), "#101014", s, meta("bouton", "torse", { enfonce: true })); }
    }
    if (bas === "short") A.mettre(nappe(TO, Object.assign({ haut: 1, bas: .86, nv: 4, eps: .02, col: b1 }, TOUR)), null, null, meta("short", "torse"));
    if (f.extras.has("noeud")) {   // le nœud papillon, posé sur ce que porte le cou
      const L = Math.max(couche(f, 0, 1.49), haut === "foot" ? .04 : 0), s = TO(0, 1.49, L + .008), M = repere(s);
      for (const k of [-1, 1]) A.mettre(placer(pave(.05, .036, .016, .008), new THREE.Matrix4().makeRotationZ(k * .3).setPosition(k * .027, 0, 0).premultiply(M)), "#C8202E", s, meta("noeud", "torse"));
      A.mettre(placer(pave(.022, .026, .02, .008), M), "#A0101E", s, meta("noeud", "torse"));
    }
    if (f.extras.has("dossard") && haut !== "foot") {   // le dossard épinglé dans le dos, exactement sur le haut
      const L = Math.max(couche(f, PI, 1.2), couche(f, PI, 1.27)), dU = Gb.angleDe(.085, 1.2);
      A.mettre(nappe(TO, { u0: PI - dU, u1: PI + dU, nu: 6, haut: 1.275, bas: 1.125, nv: 4, eps: L + .004, fond: L, col: "#F6F2EA" }), null, null, meta("dossard", "torse"));
      chiffresTorse(A, String(f.numero), 1.2, .075, L + .006, "#1C1C22", false, L + .004);
      for (const [du, dy] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) { const s = TO(PI + du * (dU - .1), 1.2 + dy * .058, L + .006); A.mettre(en(boule(.006, 0), s.p.x, s.p.y, s.p.z), "#C9CED6", s, meta("epingle", "torse", { enfonce: true })); }
    }
    if (f.extras.has("sac") && !f.extras.has("cape")) {   // (la cape passe avant le sac : on ne porte pas les deux)   // le petit sac à dos et ses bretelles, qui passent sur les épaules
      // (8/12) plus bas et plus plat : il se pose au milieu du dos (avant, il était perché sur la nuque une fois penché)
      const s = TO(PI, 1.21, couche(f, PI, 1.21)), M = repere(s);
      A.mettre(placer(pave(.24, .27, .085, .04).translate(0, 0, .041), M), "#F08A2C", s, meta("sac", "torse"));
      A.mettre(placer(pave(.17, .1, .03, .014).translate(0, -.055, .094), M), "#E06A1C", s, meta("poche", "libre"));
      A.mettre(placer(pave(.2, .012, .012, .005).translate(0, .1, .087), M), "#1C1C22", s, meta("fermeture", "libre"));
      for (const k of [1, -1]) A.mettre(balayer(surHabits(f, [[k * .55, 1.17], [k * .55, 1.46], [k * 1.5, 1.492], [k * 2.6, 1.46], [k * 2.6, 1.3]], 5), Gb.RUBAN(.034, .006), "#1C1C22"), null, null, meta("bretelle", "torse"));
    }
    if (f.extras.has("cape")) {   // la cape : accrochée sous les épaules, elle descend le long du dos ; deux cordons et leurs agrafes
      const fC = (s, t, ep) => { const u = PI - s * (1.15 + .3 * t), y = 1.47 - .44 * t, r = TO(u, y, couche(f, u, y) + (f.extras.has("dossard") ? .014 : .008) + .03 * t * t + ep);
        return { p: r.p, n: r.n, os: r.os, os2: r.os2, w2: r.w2 }; };
      // (8/12) la cape tranche sur le maillot : rouge, ou bleu roi si le maillot est déjà rouge
      const teinte = new THREE.Color(c1).getHSL({}), rougeMaillot = teinte.s > .35 && (teinte.h < .06 || teinte.h > .92);
      const capeC = rougeMaillot ? "#2A4FB8" : "#C8283A", capeB = rougeMaillot ? "#1E3A8A" : "#A81E2E";
      plaque(A, fC, { u0: -1, u1: 1, nu: 10, haut: 0, bas: 1, nv: 8, ep: .004, col: capeC, colBord: capeB }, "cape", "libre");
      for (const k of [1, -1]) {
        A.mettre(balayer(surHabits(f, [[k * (PI - 1.15), 1.47], [k * 1.2, 1.49], [k * .62, 1.48]], 4), Gb.ROND(.005, 5), "#F2C230"), null, null, meta("cordon", "torse"));
        const s = TO(k * .62, 1.48, couche(f, k * .62, 1.48) + .012); A.mettre(en(boule(.014, 1), s.p.x, s.p.y, s.p.z), "#F2C230", s, meta("agrafe", "torse", { enfonce: true }));
      }
    }

    if (profil) volumeBD(A, 0, profil, false);
    /* le cou et la tête */
    A.mettre(fuseau(V(0, 1.49, .008), V(0, 1.63, .035), F, [[0, .068, .062, peau], [.3, .066, .06, peau], [1, .054, .051, peau]], 10, [false, false]), null, "neck_01");
    const debutTete = A.pieces.length;
    faireTete(A, f, !!profil);
    if (profil) volumeBD(A, debutTete, profil, true);

    /* les bras : une épaule ronde, la manche, le poignet, la main */
    for (const [s, c] of [[1, "l"], [-1, "r"]]) {
      const ep = P("upperarm_" + c), co = P("lowerarm_" + c), po = P("hand_" + c), M1 = P("middle_01_" + c), M3 = P("middle_03_" + c);
      const ample = haut === "hawai" ? .015 : haut === "foot" ? .03 : haut === "costume" ? .012 : 0;
      const manche = { maillot: profil ? .566 : .5, long: 1, foot: .45, hawai: .55, costume: 1 }[haut], colM = haut === "costume" ? "#25252E" : c1, colPoignet = haut === "costume" ? "#F6F2EA" : c2;
      const bras = profil ? profil.bras : 1;
      const ra = .054 * bras, rb = (profil ? .042 : .046)*bras, rc = (profil ? .041 : .044)*bras, rd = profil ? .031 : .036, am = .008 + ample * .6;
      // l'épaule (23/12) : un deltoïde allongé dans l'axe du bras, qui coiffe le haut de la manche, et le trapèze, du cou à l'épaule, d'un seul tenant (avant, la manche était une boule posée à côté du dos)
      if (haut !== "foot") {
        const bosse = (a, dir, x, y, z, os) => { const g = new THREE.SphereGeometry(1, 14, 10).scale(x, y, z); g.applyMatrix4(new THREE.Matrix4().compose(a, new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), dir), V(1, 1, 1))); A.mettre(garderLisse(g), colM, os + c); };
        const dA = co.clone().sub(ep).normalize(), cou = V(s * .085, 1.468, -.004), bout = ep.clone().add(V(-s * .002, -.006, 0)), dT = bout.clone().sub(cou), long = dT.length();
        bosse(ep.clone().addScaledVector(dA, .034).add(V(-s * .010, -.002, 0)), dA, .060 * bras, .092, .058 * bras, "upperarm_");
        bosse(cou.clone().lerp(bout, .5), dT.normalize(), .062, long * .86, .066, "clavicle_");
      }
      const anneauxB = [];
      if (manche >= 1) anneauxB.push([0, ra + am, ra + am, colM], [1, rb + am, rb + am, colM]);
      else anneauxB.push([0, ra + am, ra + am, colM], [manche - .07, ra + am - (ra - rb) * manche, ra + am - (ra - rb) * manche, colM],
        [manche - .07, ra + am * 1.3 - (ra - rb) * manche, ra + am * 1.3 - (ra - rb) * manche, c2], [manche, ra + am * 1.3 - (ra - rb) * manche, ra + am * 1.3 - (ra - rb) * manche, c2],
        [manche, ra - (ra - rb) * manche, ra - (ra - rb) * manche, peau], [1, rb, rb, peau]);
      if(profil && haut==="maillot"){
        // Un fin rappel de la troisième teinte sur la bordure de la manche.
        const poignet=anneauxB[2];
        anneauxB.splice(3,0,[manche-.024,poignet[1],poignet[2],f.couleurs[2]]);
      }
      if (profil && manche < 1) {
        anneauxB.splice(-1,0,[.66,.052*bras,.056*bras,peau,.002],[.87,.043*bras,.044*bras,peau]);
      }
      A.mettre(fuseau(ep, co, F, anneauxB,8,[true,true],false,!!profil), null, "upperarm_" + c);
      const gant = f.gants, colG = f.gants_couleur, longG = gant === "longs";
      const anneauxA = manche >= 1 ? [[0, rc + am, rc + am, colM], [.9, rd + am, rd + am, colM], [.9, rd + am + .004, rd + am + .004, colPoignet], [1, rd + am + .004, rd + am + .004, colPoignet]]
        : longG ? [[0, rc, rc, peau], [.62, rc - (rc - rd) * .62, rc - (rc - rd) * .62, peau], [.62, rd + .01, rd + .01, colG], [1, rd + .006, rd + .006, colG]]
        : [[0, rc, rc, peau], [1, rd, rd, peau]];
      if (profil && manche < 1) anneauxA.splice(1,0,[.20,.046*bras,.049*bras,peau,-.003],[.46,.039*bras,.041*bras,peau]);
      A.mettre(fuseau(co, po, F, anneauxA,8,[true,true],false,!!profil), null, "lowerarm_" + c);
      main(A, f, c, s, po, M1, M3, P("index_01_" + c), P("pinky_01_" + c), P("thumb_01_" + c), P("thumb_03_" + c), P("middle_02_" + c), e.os["index_02_" + c] ? P("index_02_" + c) : null);
    }

    /* les jambes */
    for (const [s, c] of [[1, "l"], [-1, "r"]]) {
      const hi = P("thigh_" + c), ge = P("calf_" + c), ch = P("foot_" + c), bo = P("ball_" + c);
      const jambe = profil ? profil.jambe : 1;
      const rh = .088 * jambe, rg = (profil ? .057 : .062)*jambe, rm = .066*jambe, rcv = .042;
      let anneauxC;
      /* (7/12, lot 2b) le cuissard : une bande de la 2e couleur sur le côté de la cuisse, jusqu'à la bande élastique du bas (fine) */
      const dehors = s > 0 ? 7 : 2, bandeC = k => k === dehors ? b2 : b1, rr = t => rh + .006 - (rh - rg) * t;
      if (bas === "cuissard") anneauxC = [[0, .07, .07, b1], [.13, rr(.13), rr(.13), bandeC], [.4, rr(.4), rr(.4), bandeC], [.665, rr(.665), rr(.665), b1], [.665, rr(.665) + .004, rr(.665) + .004, b2],
        [.705, rr(.705) + .004, rr(.705) + .004, b2], [.705, rh - (rh - rg) * .705, rh - (rh - rg) * .705, peau], [1, rg, rg, peau]];
      else if (bas === "short") { const k = t => rh + .03 + .004 * t / .5 - (rh - rg) * t; anneauxC = [[0, k(0), k(0), b1], [.42, k(.42), k(.42), b1], [.42, k(.42) + .003, k(.42) + .003, b2], [.5, k(.5) + .003, k(.5) + .003, b2], [.5, rh - (rh - rg) * .5, rh - (rh - rg) * .5, peau], [1, rg, rg, peau]]; }
      else if (bas === "pantalon") anneauxC = [[0, rh + .015, rh + .015, colBas], [1, rg + .02, rg + .02, colBas]];
      else anneauxC = [[0, rh + .004, rh + .004, "#F6E6EE"], [1, rg + .003, rg + .003, "#F6E6EE"]];   // le tutu : un collant clair dessous
      // le cuissard : le haut de la cuisse est une boule centrée sur la hanche, cachée dans le bassin (elle tourne sur elle-même : le bas du dos
      // ne bouge pas quand on pédale), puis la cuisse s'élargit
      // (8/12) la même chose pour tous les bas : le haut de la cuisse est une rotule cachée dans le bassin, la jambe s'élargit ensuite
      // (avant, le short et le pantalon commençaient en grosse bosse qui sortait par-dessus le maillot)
      if (bas !== "cuissard") { const a0 = anneauxC[0], a1 = anneauxC[1], t = bas === "short" ? .3 : bas === "pantalon" ? .22 : .13, rr0 = a0[1] + (a1[1] - a0[1]) * t / a1[0];
        anneauxC = [[0, .072, .072, a0[3]], [t, rr0, rr0, a0[3]], ...anneauxC.slice(1)]; }
      if (profil && bas === "cuissard") {
        anneauxC[2] = [.4,rr(.4)*1.02,rr(.4)*1.11,bandeC,.004];
        anneauxC.splice(-1,0,[.84,.061*jambe,.065*jambe,peau,.003]);
      }
      A.mettre(fuseau(hi, ge, F, anneauxC,10,[false,true],false,!!profil), null, "thigh_" + c); A.mettre(en(boule(.072, 2), hi.x, hi.y, hi.z), anneauxC[0][3], "thigh_" + c);
      // (lot 2c) la rotule : une bosse douce devant le genou (elle suit la cuisse : devant l'articulation quand le genou plie)
      if (bas !== "pantalon") A.mettre(garderLisse(new THREE.SphereGeometry(1, 7, 5).scale(.028, .032, .018).translate(ge.x, ge.y + .012, ge.z + .05)), anneauxC[anneauxC.length - 1][3], "thigh_" + c);
      const sock = f.chaussettes, colS = f.chaussettes_couleur, ts = sock === "hautes" ? .45 : sock === "basses" ? .78 : 2, mol = t => t < .3 ? rg + (rm - rg) * (t / .3) : rm - (rm - rcv) * ((t - .3) / .7);
      const peauM = bas === "tutu" ? "#F6E6EE" : peau;
      let anneauxM = [];
      if (bas === "pantalon") anneauxM = [[0, rg + .02, rg + .02, colBas], [.92, rcv + .028, rcv + .028, colBas], [.92, rcv + .01, rcv + .01, colS], [1, rcv + .008, rcv + .008, colS]];
      else if (f.chaussures === "bottes") anneauxM = [[0, rg, rg, peauM], [.4, mol(.4), mol(.4), peauM], [.4, mol(.4) + .016, mol(.4) + .016, "#5A3A24"], [.47, mol(.47) + .016, mol(.47) + .016, "#4A2E1C"], [1, rcv + .02, rcv + .02, "#6A4428"]];
      else {
        /* (lot 2c) le mollet galbé : il gonfle vers l'arrière sous le genou, puis s'affine en tendon d'Achille au-dessus du talon
           (plat d'avant en arrière, tiré vers l'arrière) ; la chaussette suit le même galbe */
        const G = [[0, .062, .062, 0], [.12, .066, .068, -.006], [.27, .068, .074, -.013], [.43, .062, .064, -.01], [.6, .052, .048, -.006], [.8, .041, .034, -.006], [1, .042, .04, -.002]];
        if (profil) {
          G[0] = [0,.057,.057,0]; G[1] = [.12,.056,.060,-.004];
          G[2] = [.29,.063,.074,-.014]; G[3] = [.43,.057,.065,-.013];
          G[4] = [.6,.044,.046,-.008]; G[5] = [.8,.034,.033,-.006];
          for (const r of G) if (r[0] < .8) { r[1]*=jambe; r[2]*=jambe; }
        }
        const galbe = t => { let i = 0; while (i < G.length - 2 && G[i + 1][0] < t) i++; const [t0, x0, z0, d0] = G[i], [t1, x1, z1, d1] = G[i + 1], k = Math.max(0, Math.min(1, (t - t0) / (t1 - t0)));
          return [x0 + (x1 - x0) * k, z0 + (z1 - z0) * k, d0 + (d1 - d0) * k]; };
        const an = (t, plus, col) => { const [x, z, d] = galbe(t); return [t, x + plus, z + plus, col, d]; };
        for (const [t] of G) if (t < ts) anneauxM.push(an(t, 0, peauM));
        if (ts <= 1) { const t2 = Math.min(1, ts + .06);
          anneauxM.push(an(ts, 0, peauM), an(ts, .006, colS), an(t2, .006, sock === "hautes" ? f.couleurs[0] : colS));
          if (ts + .06 < 1) { anneauxM.push(an(ts + .06, .005, colS)); for (const [t] of G) if (t > ts + .06) anneauxM.push(an(t, .005, colS)); } }
      }
      A.mettre(fuseau(ge, ch.clone().add(V(0, .02, 0)), F, anneauxM,8,[true,true],false,!!profil), null, "calf_" + c);
      chaussure(A, f, c, s, ch, bo);
    }
    // le tutu : deux volants de tulle qui s'évasent ; (8/12) penchés de 30° vers l'arrière au repos : sur le vélo, le bassin bascule de ~35° vers
    // l'avant et le tulle reste à plat (avant, il se dressait derrière et on en voyait le dessous, sombre)
    const PENCHE_TUTU = new THREE.Matrix4().makeTranslation(0, .961, .007).multiply(new THREE.Matrix4().makeRotationX(-.52)).multiply(new THREE.Matrix4().makeTranslation(0, -.961, -.007));
    if (bas === "tutu") for (let r = 0; r < 2; r++)
      A.mettre(placer(fuseau(V(0, 1.0 - r * .035, 0), V(0, .96 - r * .035, 0), F, [[0, .175, .13, r ? "#F4BCD6" : "#F6A8C8"], [1, .32 - r * .02, .27 - r * .02, r ? "#F4BCD6" : "#F6A8C8"], [1, .3 - r * .02, .25 - r * .02, "#E888B0"]], 14, [false, false], true), PENCHE_TUTU), null, "pelvis");

    A.mimiques=!!profil && f.mimiquesBD===true;
    const m = A.maillage(corps.skeleton, Coureur.MATERIAU);
    e.expressionBD=A.mimiques?mimiquesBD(m):null;
    m.bind(corps.skeleton, corps.bindMatrix); m.position.copy(corps.position); m.quaternion.copy(corps.quaternion); m.scale.copy(corps.scale);
    corps.parent.add(m); e.figurine = m; e.fiche = f; e.atelier = A;
    // (lot 2d) la version allégée, pour le loin : même squelette, même matériau, cachée tant que le jeu ne la demande pas (Coureur : detail(2))
    const ml = new THREE.SkinnedMesh(alleger(m.geometry, .036), m.material); ml.name = "figurine_loin"; ml.frustumCulled = false;
    ml.bind(corps.skeleton, corps.bindMatrix); ml.position.copy(m.position); ml.quaternion.copy(m.quaternion); ml.scale.copy(m.scale);
    ml.userData.triangles = ml.geometry.index.count / 3; ml.visible = e.niveau === 2; m.visible = e.niveau !== 2; corps.parent.add(ml); e.figurineLoin = ml;
    if (e.velo) e.velo.traverse(n => { const p = n.userData && n.userData.tag; if (p === "auto" || p === "plate") n.visible = (p === "auto") === (f.chaussures === "velo"); });   // (lot 2c)
    for (const [n, p, q, s] of garde) { n.position.copy(p); n.quaternion.copy(q); n.scale.copy(s); }
    e.groupe.updateMatrixWorld(true);
    return m;
  }

  /* les chiffres posés sur le torse (numéro de maillot, de dossard) : des segments épais, en nappes qui épousent le torse */
  const SEG = { 0: "abcdef", 1: "bc", 2: "abged", 3: "abgcd", 4: "fgbc", 5: "afgcd", 6: "afgedc", 7: "abc", 8: "abcdefg", 9: "abcfgd" };
  function chiffresTorse(A, txt, cy, h, eps, col, devant, fond = 0) {
    const n = txt.length, w = h * .55, ep = h * .17, pas = w + h * .2;
    for (let i = 0; i < n; i++) {
      const cx = (i - (n - 1) / 2) * pas, S = { a: [0, h / 2 - ep / 2, w, ep], g: [0, 0, w, ep], d: [0, -h / 2 + ep / 2, w, ep],
        f: [-w / 2 + ep / 2, h / 4, ep, h / 2], b: [w / 2 - ep / 2, h / 4, ep, h / 2], e: [-w / 2 + ep / 2, -h / 4, ep, h / 2], c: [w / 2 - ep / 2, -h / 4, ep, h / 2] };
      for (const k of SEG[txt[i]] || "") {
        const [x, y, ww, hh] = S[k], xa = cx + x - ww / 2, xb = cx + x + ww / 2, u = xv => devant ? Gb.angleDe(xv, cy) : PI + Gb.angleDe(xv, cy);
        A.mettre(nappe(TO, { u0: Math.min(u(xa), u(xb)), u1: Math.max(u(xa), u(xb)), nu: 2, haut: cy + y + hh / 2, bas: cy + y - hh / 2, nv: 2, eps, fond, col }), null, null, meta("chiffre", "torse"));
      }
    }
  }


  /* ---------- la main : un gant (paume, bloc des doigts, pouce), qui suit les os des doigts ---------- */
  function main(A, f, c, s, po, M1, M3, I1, P1, T1, T3, M2, I2) {
    const d = M1.clone().sub(po), lat = I1.clone().sub(P1).normalize(), ax = d.clone().normalize(), nrm = ax.clone().cross(lat).normalize();
    const cadre = (C, X, Y, Z) => new THREE.Matrix4().makeBasis(X, Y, Z).setPosition(C);
    const gant = f.gants, peau = f.peau, colG = f.gants_couleur, X = lat.clone().cross(nrm).normalize().multiplyScalar(-1);   // X ≈ en travers, Y = le long, Z = dos de la main
    const dos = nrm.clone(), Ymain = ax, Xmain = Ymain.clone().cross(dos).normalize();
    if (gant === "boxe") {   // un gros gant de boxe rouge, son poignet blanc
      A.mettre(placer(pave(.12, .17, .11, .05), cadre(po.clone().addScaledVector(ax, .08), Xmain, Ymain, dos)), "#D8283C", "hand_" + c);
      A.mettre(placer(pave(.1, .05, .095, .025), cadre(po.clone().addScaledVector(ax, -.01), Xmain, Ymain, dos)), "#F6F2EA", "hand_" + c);
      return;
    }
    const cPaume = gant === "aucun" ? peau : colG, cDoigts = gant === "longs" ? colG : peau;
    A.mettre(placer(pave(.098, d.length() + .035, .048, .018, 2), cadre(po.clone().addScaledVector(ax, d.length() * .55), Xmain, Ymain, dos)), cPaume, "hand_" + c);
    if (gant === "mitaines") A.mettre(placer(pave(.06, .02, .01, .004), cadre(po.clone().addScaledVector(ax, d.length() * .45).addScaledVector(dos, .025), Xmain, Ymain, dos)), eclaircir(colG, .25), "hand_" + c);   // le scratch du dos
    const dd = M3.clone().sub(M1).normalize(), Xd = dd.clone().cross(dos).normalize(), dosD = Xd.clone().cross(dd).normalize();
    // les doigts en deux morceaux (8/12) : la première phalange suit middle_01, le reste middle_02 ; ils se replient sur le guidon (Coureur : serrer)
    const l1 = M2.clone().sub(M1).dot(dd), d1 = l1 + .016, d2 = .1 - l1 + .004;
    /* (lot 2c, « des blocs ») l'index à part, sur ses os (il se tend vers le levier de frein), les trois autres doigts ensemble ; un petit jour
       entre les deux. sI : le côté de l'index dans le repère des doigts */
    const sI = Math.sign(Xd.dot(lat)) || 1, oI = sI * .035, oR = -sI * .013, os1 = I2 ? "index_01_" + c : "middle_01_" + c, os2 = I2 ? "index_02_" + c : "middle_02_" + c;
    A.mettre(placer(pave(.066, d1, .04, .016, 2), cadre(M1.clone().addScaledVector(dd, -.005 + d1 / 2).addScaledVector(Xd, oR), Xd, dd, dosD)), cDoigts, "middle_01_" + c);
    A.mettre(placer(pave(.064, d2, .036, .015, 2), cadre(M1.clone().addScaledVector(dd, l1 - .006 + d2 / 2).addScaledVector(Xd, oR), Xd, dd, dosD)), cDoigts, "middle_02_" + c);
    A.mettre(placer(pave(.024, d1, .036, .011, 2), cadre(M1.clone().addScaledVector(dd, -.005 + d1 / 2).addScaledVector(Xd, oI), Xd, dd, dosD)), cDoigts, os1);
    A.mettre(placer(pave(.022, d2 - .006, .032, .01, 2), cadre(M1.clone().addScaledVector(dd, l1 - .006 + (d2 - .006) / 2).addScaledVector(Xd, oI), Xd, dd, dosD)), cDoigts, os2);
    if (gant === "mitaines") { A.mettre(placer(pave(.07, .026, .044, .01, 2), cadre(M1.clone().addScaledVector(dd, .005).addScaledVector(Xd, oR), Xd, dd, dosD)), colG, "middle_01_" + c);   // le bout de mitaine
      A.mettre(placer(pave(.028, .026, .04, .009, 2), cadre(M1.clone().addScaledVector(dd, .005).addScaledVector(Xd, oI), Xd, dd, dosD)), colG, os1); }
    const tb = T3.clone().sub(T1).normalize();
    A.mettre(fuseau(T1, T3.clone().addScaledVector(tb, .02), dos, [[0, .022, .022, gant === "aucun" ? peau : gant === "longs" ? colG : peau], [1, .019, .019, gant === "longs" ? colG : peau]], 6), null, "thumb_01_" + c);
  }

  /* ---------- la chaussure : une vraie chaussure (semelle, empeigne, talon, serrage), selon la fiche ---------- */
  function chaussure(A, f, c, s, ch, bo) {
    const sorte = f.chaussures, col = f.chaussures_couleur, os = "foot_" + c;
    const talon = ch.z - .07, bout = bo.z + .085, lg = bout - talon, cz = (talon + bout) / 2, x = (ch.x + bo.x) / 2, y0 = 0;
    if (sorte === "clown") {   // la chaussure de clown : énorme, ronde, rouge, la semelle jaune
      A.mettre(en(pave(.17, .035, lg + .2, .015), x, y0 + .018, cz + .09), "#F2C230", os);
      A.mettre(en(pave(.13, .1, lg * .55, .045), x, y0 + .08, talon + lg * .3), "#D8283C", os);
      A.mettre(en(boule(.1, 1, 1, .7, 1.15), x, y0 + .075, bout + .07), "#D8283C", os);
      A.mettre(en(pave(.06, .02, .02, .008), x, y0 + .13, talon + lg * .45), "#F6F2EA", os);
      return;
    }
    /* (8/12, avant : deux pavés empilés, « des cailloux » de près) une seule forme galbée, du talon à la pointe : une suite de sections
       ovales posées à plat sur la semelle (le talon haut, le cou-de-pied, l'avant qui s'affine, la pointe arrondie) */
    const semelle = sorte === "baskets" ? "#F6F2EA" : sorte === "bottes" ? "#2A1E16" : "#22232A", hs = sorte === "baskets" ? .03 : sorte === "bottes" ? .026 : .016;
    const colU = sorte === "bottes" ? "#6A4428" : col, H = V(0, 1, 0);
    // forme(profil, couleur, plus) : profil = [t, demi-largeur, demi-hauteur] du talon (0) à la pointe (1), posé sur la semelle
    const forme = (profil, coul, plus = 0, z0 = talon, z1 = bout, b = [true, true]) => A.mettre(fuseau(V(x, y0 + hs, z0), V(x, y0 + hs, z1), H,
      profil.map(([t, rx, rz, cc]) => [t, rx + plus, rz + plus, cc || coul, rz]), 10, b), null, os);
    const pied = [[0, .04, .046], [.18, .047, .056], [.42, .05, .048], [.66, .051, .034], [.86, .046, .025], [1, .03, .017]];
    // la semelle : la même silhouette, plate
    A.mettre(fuseau(V(x, y0, talon - .004), V(x, y0, bout + .004), H, pied.map(([t, rx]) => [t, rx + .004, hs / 2, semelle, hs / 2]), 12), null, os);
    if (sorte === "velo") {   // la chaussure de vélo : fine et basse, un talon renforcé, deux sangles, une molette, la cale sous l'avant
      forme(pied, colU);
      forme([[0, .042, .03], [.2, .048, .034], [.3, .049, .03]], "#1C1C22", .003, talon - .002, talon + lg * .3, [true, false]);   // le talon renforcé
      for (const t of [.56, .7]) { const z = talon + lg * t, r = pied.find(p => p[0] >= t) || pied[3];
        A.mettre(placer(pave(.106, .012, .026, .005), new THREE.Matrix4().makeRotationX(-.3).setPosition(x, y0 + hs + 2 * r[2] * .92, z)), "#1C1C22", os); }
      A.mettre(placer(new THREE.CylinderGeometry(.015, .015, .012, 10).rotateZ(PI / 2).rotateY(0), new THREE.Matrix4().setPosition(x + s * .05, y0 + hs + .05, talon + lg * .38)), "#1C1C22", os);   // la molette, sur le côté
      A.mettre(en(pave(.05, .012, .06, .004), x, y0 - .006, bo.z - .005), "#1C1C22", os);   // la cale
    } else if (sorte === "baskets") {   // la basket montante : semelle épaisse, la tige qui monte au-dessus de la cheville, le bout blanc, les lacets
      forme(pied, colU);
      forme([[0, .046, .045], [.5, .052, .05], [1, .05, .045]], colU, 0, talon + .005, talon + .11);
      A.mettre(fuseau(V(x, y0 + hs + .06, talon + .045), V(x, y0 + hs + .14, talon + .05), V(0, 0, 1), [[0, .055, .058, colU], [1, .05, .052, colU], [1, .052, .054, "#F6F2EA"], [1.06, .052, .054, "#F6F2EA"]], 10, [false, false]), null, os);   // la tige, son col blanc
      forme([[.82, .047, .022], [1, .031, .016]], "#F6F2EA", .002, talon, bout, [false, true]);   // le bout
      for (let i = 0; i < 4; i++) A.mettre(en(pave(.05, .006, .01, .003), x, y0 + hs + .098 - i * .012, talon + lg * (.36 + i * .08)), "#F6F2EA", os);
      A.mettre(en(boule(.02, 0, 1, 1, .3), x + s * .053, y0 + hs + .05, talon + lg * .42), eclaircir(col, .5), os);   // la pastille sur le côté
    } else if (sorte === "bottes") {   // la botte : l'avant de cuir, le talon carré
      forme(pied, colU);
      A.mettre(en(pave(.08, .04, .05, .01), x, y0 + .02, talon + .025), "#2A1E16", os);
      forme([[.5, .051, .042], [.62, .051, .037]], "#4A2E1C", .002, talon, bout, [false, false]);   // la couture du cou-de-pied
    }
  }

  /* ---------- la tête, sur son gabarit : visage, cheveux, barbe, couvre-chef, lunettes ----------
     Tout se place en longitude / latitude sur LA tête (Gabarit.tete) : lon 0 = le milieu du visage, ± = vers sa gauche / sa droite ;
     lat 90 = le sommet, -90 = sous le menton. Repères : yeux lon ±21 lat 3, sourcils lat 16, nez lat -11, bouche lat -29,
     oreilles lon ±90 lat -2, ligne des cheveux lat 31 devant. Les cheveux ont une épaisseur en chaque point ; tout ce qui va sur la
     tête se pose AU-DESSUS (casque, couronne), d'où « eps » = l'épaisseur des cheveux dessous + une marge. */
  const LIGNE = { normale: courbe([[0, 31], [40, 26], [70, 17], [95, 14.5], [120, -8], [150, -30], [180, -38]]),
    // (lot 2e, Kiki : les cheveux longs « buggés sur l'arrière », ils touchaient les vêtements) : un carré, coupé net à la mâchoire sur
    // les côtés et à la nuque derrière ; il couvre les oreilles et ne descend jamais jusqu'au col
    longue: courbe([[0, 31], [40, 26], [66, 14], [80, -18], [100, -27], [140, -34], [180, -37]]),
    afro: courbe([[0, 31], [40, 26], [70, 12], [92, -10], [130, -30], [180, -40]]),
    // (7/12, lot 2b) deux coiffures qui se reconnaissent de dos, même sous un casque : la courte dégagée (pattes devant l'oreille,
    // tour d'oreille net, nuque courte et fine) ; la mèche longue (elle couvre la nuque jusqu'au col et dépasse du casque en épis)
    courte: courbe([[0, 30], [40, 27], [60, 22], [66, -9], [77, -10], [81, 15], [100, 15], [125, -4], [155, -15], [180, -18]]),
    meche: courbe([[0, 31], [40, 26], [60, 20], [66, -6], [77, -7], [81, 14], [100, 10], [125, -22], [155, -40], [180, -46]]) };
  const couvert = f => !["aucun", "couronne"].includes(f.tete);
  // la coiffure telle qu'on la voit : sous un couvre-chef, les cheveux sont plaqués (une couche fine), seuls dépassent queue et cheveux longs
  function coiffureVue(f) {
    const c = f.coiffure, longue = c === "longue", queue = c === "queue";
    if (!couvert(f)) return { sorte: c, c, longue, queue, tete: f.tete };
    return { sorte: c === "rase" || c === "crete" ? "rase" : "plaque", c, longue, queue, tete: f.tete };
  }
  const ligneDe = cv => cv.longue ? LIGNE.longue : cv.sorte === "afro" ? LIGNE.afro : cv.sorte === "rase" ? LIGNE.normale : cv.c === "courte" ? LIGNE.courte : cv.c === "meche" ? LIGNE.meche : LIGNE.normale;
  // des épis : des pointes régulières le long de la tête (1 au sommet de chaque épi, 0 entre deux)
  const epis = (lon, n) => Math.pow(.5 + .5 * Math.cos(lon * Gb.D * n), 2);
  // la nuque de la courte : les cheveux s'affinent vers le bas de l'arrière (une coupe dégradée)
  const degrade = (lon, lat) => 1 - .6 * lis(105, 165, Math.abs(lon)) * (1 - lis(-14, 14, lat));
  // la mèche sous un couvre-chef : sous le bord, les cheveux ressortent en épis (sur les côtés et derrière)
  function sousLeBord(cv, lon, lat) { const b = (BORD[cv.tete] || BORD.route)(Math.abs(lon)), a = Math.abs(lon);
    return (.012 + .009 * epis(lon, 24)) * lis(b - 3, b - 13, lat) * lis(55, 95, a); }
  function epsCheveux(cv, lon, lat) {
    if (lat < ligneDe(cv)(Math.abs(lon)) - .05) return 0;
    switch (cv.sorte) {
      case "rase": case "crete": return .003;
      case "plaque": return cv.c === "meche" ? .012 + sousLeBord(cv, lon, lat) : cv.c === "courte" ? .01 * degrade(lon, lat) : .012;
      case "courte": return (.009 + .009 * lis(20, 75, lat) + .6 * meches(lon, lat) + .008 * Math.exp(-Math.pow(lon / 40, 2)) * lis(28, 40, lat) * (1 - lis(60, 85, lat))) * degrade(lon, lat);
      case "meche": { const a = Math.abs(lon);
        return .014 + .012 * lis(20, 75, lat) + 1.6 * meches(lon, lat) + .045 * Math.exp(-Math.pow((lon - 22) / 34, 2)) * lis(22, 40, lat) * (1 - lis(62, 90, lat))
          + (.016 + .01 * epis(lon, 24)) * lis(105, 160, a) * (1 - lis(-34, 2, lat)); }   // la nuque : les cheveux longs s'écartent en épis
      case "afro": { const l = LIGNE.afro(Math.abs(lon)); return .012 + (.068 + .02 * lis(10, 70, lat)) * Math.pow(lis(l, l + 34, lat), .7); }
      case "longue": { const a = Math.abs(lon);   // le carré : du volume en bas, arrondi vers l'intérieur juste au bord (une coupe au bol)
        return .013 + .008 * lis(20, 75, lat) + meches(lon, lat) + .016 * lis(55, 95, a) * (1 - lis(-25, 15, lat)); }
      default: return .012 + .01 * lis(20, 75, lat) + meches(lon, lat);   // courte, queue
    }
  }
  // des mèches peignées vers l'arrière : de petites crêtes qui partent du front (le cel shading les fait lire)
  const meches = (lon, lat) => .0045 * Math.pow(.5 + .5 * Math.cos(lon * Gb.D * 16), 2) * lis(22, 46, lat) * (1 - .6 * lis(70, 88, lat));
  // l'épaisseur des cheveux la plus forte sous une zone (lon entre lonA et lonB, lat au-dessus de bord(|lon|) ou entre lat0 et lat1)
  function sousCheveux(cv, o) { let m = 0;
    for (let lon = o.lonA ?? -180; lon <= (o.lonB ?? 180); lon += 4) for (let lat = o.bord ? o.bord(Math.abs(lon)) : o.lat0; lat <= (o.bord ? 90 : o.lat1); lat += 3) m = Math.max(m, epsCheveux(cv, lon, lat));
    return m; }

  function faireTete(A, f, adulte) {
    const peau = f.peau, cv = coiffureVue(f), cc = f.cheveux, M = (nom, o) => meta(nom, "tete", o), sombre = "#16131F";
    const mettre = (g, nom, o) => A.mettre(g, null, null, M(nom, o));
    const ovale = (lc, bc, rw, rh, eps, col, nom) => { const hh = u => rh * Math.sqrt(Math.max(0, 1 - Math.pow((u - lc) / rw, 2)));
      mettre(nappe(T, { u0: lc - rw, u1: lc + rw, nu: 10, haut: u => bc + hh(u), bas: u => bc - hh(u), nv: 2, eps, col }), nom, { enfonce: true }); };
    const bande = (u0, u1, haut, bas, eps, col, nom, nu = 8) => mettre(nappe(T, { u0, u1, nu, haut, bas, nv: 1, eps, col }), nom, { enfonce: true });

    // la tête nue
    // l'ombre du visage : sous le nez et le menton, la normale regarde moins vers le bas (sinon une ombre en barbe sur le bas du visage)
    const Tv = (lon, lat, e) => { const t = T(lon, lat, e); if (t.n.y < 0) t.n = V(t.n.x, t.n.y * .3, t.n.z).normalize(); return t; };
    mettre(nappe(Tv, { u0: -180, u1: 180, nu: 32, boucle: true, haut: 90, bas: -90, nv: 16, eps: 0, col: peau, lisse: true }), "tete", { appui: "libre" });
    // les oreilles (sous les cheveux longs, on ne les voit pas)
    if (!cv.longue && cv.sorte !== "afro") for (const s of [-1, 1]) {   // l'oreille : un ovale arrondi, un creux plus sombre
      const r = T(s * 90, -2, .006);
      A.mettre(placer(boule(1, 1, .025, .037, .014), repere(r)), assombrir(peau, .93), "head", M("oreille", { enfonce: true }));
      A.mettre(placer(boule(1, 1, .012, .021, .006).translate(-s * .003, -.002, .011), repere(r)), assombrir(peau, .8), "head", M("oreille", { enfonce: true })); }
    // le nez
    if(adulte){
      const nez=lat=>Math.max(0,Math.min(1,(12-lat)/25,(lat+18)/5));
      mettre(nappe(T,{u0:-8,u1:8,haut:12,bas:-18,nu:6,nv:6,lisse:true,
        eps:(u,b)=>.001+.028*nez(b)*Math.max(0,1-Math.abs(u)/8),
        col:(u,b)=>b < -13 ? assombrir(peau,.73) : u>2 && b < -4 ? assombrir(peau,.90) : peau}),"nez",{enfonce:true});
      for(const s of [-1,1])ovale(s*3.2,-15.5,1.45,.65,.011,assombrir(peau,.46),"narine");
    } else A.mettre(placer(pave(.029, .044, .03, .012), repere(T(0, -11, .007))), assombrir(peau, .93), "head", M("nez", { enfonce: true }));
    // les yeux et les sourcils
    const grands = f.yeux === "grands";
    for (const s of [1, -1]) {
      const lc = s * (adulte?20:21), bc = adulte?4:3;
      if(adulte && !grands && f.yeux!=="points"){
        // Un œil en amande, un trait de paupière et un sourcil distinct.
        const x=u=>(u-lc)/8.8,arc=u=>Math.sqrt(Math.max(0,1-x(u)**2));
        const pli=u=>bc+.23*s*x(u)+3.85*arc(u);
        if(f.yeux!=="mi"){
          mettre(nappe(T,{u0:lc-8.8,u1:lc+8.8,haut:pli,bas:u=>bc+.23*s*x(u)-3.22*arc(u),nu:8,nv:2,eps:.003,col:"#FFF4DA"}),"oeil",{enfonce:true});
          ovale(lc-s*.9,bc+.35,3.55,3.4,.005,f.iris,"iris");
          ovale(lc-s*.9,bc+.6,1.94,2.4,.006,sombre,"pupille");
          ovale(lc-s*.9-1,bc+1.8,.78,.85,.007,"#FFF9E5","reflet");
        }
        bande(lc-9,lc+9,u=>pli(u)+.85,u=>pli(u)-.65,.008,sombre,"paupiere");
        const sourcil=u=>14.6+.45*s*x(u)-1.28*x(u)**2;
        bande(lc-10,lc+10,sourcil,u=>sourcil(u)-3.1+.85*s*x(u),.005,assombrir(cc,.57),"sourcil",6);
        continue;
      }
      if (f.yeux === "points") { ovale(lc, bc, 3.3, 6, .004, sombre, "oeil"); ovale(lc + s * .6, bc + 2.6, 1.1, 1.6, .006, "#FFFFFF", "reflet"); }
      else if (f.yeux === "mi") bande(lc - 7, lc + 7, u => bc + 1.8 - .03 * Math.pow(u - lc, 2), u => bc - .2 - .03 * Math.pow(u - lc, 2), .004, sombre, "paupiere");
      else if (grands) { ovale(lc, bc + 1, 9, 14, .003, "#FFFFFF", "oeil"); ovale(lc - s * 1, bc, 6.2, 9.5, .005, f.iris, "iris"); ovale(lc - s * 1, bc, 3.2, 5.2, .007, sombre, "pupille"); ovale(lc + s * .8, bc + 3.6, 1.5, 2.2, .009, "#FFFFFF", "reflet"); }
      else { ovale(lc, bc, 6.5, 10, .003, "#FFFFFF", "oeil"); ovale(lc - s * 1.2, bc - 1, 3.4, 6.2, .005, sombre, "pupille"); ovale(lc - s * .2, bc + 1.8, 1.2, 1.7, .007, "#FFFFFF", "reflet"); }
      const hs = grands ? 19.5 : 16.5;
      // les sourcils : décidés (le bout intérieur plus bas, puis à plat vers l'extérieur), un peu plus épais
      const hb = u => hs + .14 * (u - lc) * s - .02 * Math.pow(u - lc, 2);
      bande(lc - 8, lc + 8, hb, u => hb(u) - 3.4, .004, assombrir(cc, .85), "sourcil", 4);
    }
    // la bouche
    const levre = "#5A2A2A";
    if (f.bouche === "dents") { bande(-12, 12, u => -26.5 + .006 * u * u, u => -33 + .03 * u * u, .003, "#5A1E22", "bouche"); bande(-10, 10, u => -26.9 + .006 * u * u, u => -29.3 + .006 * u * u, .005, "#FFFFFF", "dents"); }
    else if (f.bouche === "o") ovale(0, -30, 4, 5, .003, "#5A1E22", "bouche");
    else if (f.bouche === "neutre") bande(-10, 10, -28.5, -30.3, .003, levre, "bouche", 4);
    else if(adulte) {
      bande(-12,13,u=>-28+.009*u*u+.027*u,u=>-29.5+.011*u*u+.027*u,.004,levre,"bouche");
      bande(-5,5,u=>-32+.012*u*u,u=>-33+.04*u*u,.002,assombrir(peau,.8),"levre",4);
    }
    else bande(-13, 13, u => -27.6 + .012 * u * u, u => -29.8 + .012 * u * u, .003, levre, "bouche");
    // la barbe et la moustache
    if (f.barbe === "courte" || f.barbe === "longue") {
      const bord = courbe([[0, -37.5], [16, -36], [28, -25], [55, -9], [78, 8], [84, 10]]);
      mettre(nappe(T, { u0: -84, u1: 84, nu: 18, haut: u => bord(Math.abs(u)), bas: -90, nv: 10, col: cc,
        eps: (u, lat) => .01 + (f.barbe === "longue" ? .055 * lis(-48, -90, lat) * (1 - lis(35, 80, Math.abs(u))) : 0) }), "barbe");
    }
    if (f.barbe !== "aucune") mettre(nappe(T, { u0: -20, u1: 20, nu: 8, haut: u => -18.5 - .004 * u * u, bas: u => -23.2 - .018 * u * u, nv: 1, eps: .008, col: cc }), "moustache");

    // les cheveux : une calotte jusqu'à la ligne des cheveux, d'épaisseur variable (mèche, afro…)
    const colC = cv.sorte === "rase" || cv.sorte === "crete" ? melange(cc, peau, .3) : cc, ligne = ligneDe(cv);
    // la frange : la courte a une ligne nette ; la mèche une longue mèche qui retombe sur le front, de son côté gauche (aussi sous un casque)
    const frange = ["queue", "longue"].includes(cv.sorte), meche = cv.c === "meche" && cv.sorte !== "rase";
    const dent = u => { const x = ((u / 15) % 1 + 1) % 1; return 1 - Math.abs(x * 2 - 1); };   // 1, 0, 1, 0… d'une colonne à l'autre
    const basC = u => ligne(Math.abs(u)) - (adulte && cv.c!=="rase" && Math.abs(u)>100 ? 5*dent(u)*lis(100,135,Math.abs(u)) : 0) - (frange ? 4.5 * dent(u) * (1 - lis(46, 72, Math.abs(u))) : 0) - (meche ? (cv.sorte === "plaque" ? 8 : 10.5) * Math.exp(-Math.pow((u - 24) / 15, 2)) + (adulte ? .65 : 2.5) * dent(u * 1.5) * (1 - lis(30, 60, Math.abs(u))) : 0);
    mettre(nappe(T, { u0: -180, u1: 180, nu: 72, boucle: true, haut: 90, bas: basC, nv: 7, col: colC,
      eps: (u, lat) => { const l = ligne(Math.abs(u)); const ep = lat < l ? Math.max(.004, epsCheveux(cv, u, l) * (.35 + .65 * lis(basC(u), l, lat))) : epsCheveux(cv, u, lat); return adulte && cv.sorte==="meche" ? ep*.79 : ep; } }), "cheveux");
    if (cv.sorte === "crete") {   // la crête : une bande du front à la nuque, des pointes plantées dedans
      mettre(nappe(T, { u0: -9, u1: 9, nu: 2, haut: 89, bas: 22, nv: 6, eps: .02, col: cc }), "crete");
      mettre(nappe(T, { u0: 171, u1: 189, nu: 2, haut: 89, bas: 6, nv: 6, eps: .02, col: cc }), "crete");
      for (const [lon, lat] of [[0, 34], [0, 50], [0, 66], [0, 82], [180, 80], [180, 64], [180, 48], [180, 32], [180, 16]]) {
        const s = T(lon, lat, .02), ax = s.n.clone().add(V(0, 0, -.35)).normalize(), h = .11 - Math.abs(lat - 60) * .0006;
        A.mettre(placer(new THREE.ConeGeometry(.03, h, 6), new THREE.Matrix4().compose(s.p.clone().addScaledVector(ax, h / 2 - .008), new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), ax), V(1, 1, 1))), cc, "head", M("pointe", { enfonce: true }));
      }
    }
    if (cv.queue) {   // la queue de cheval : elle part de la nuque, sous le bord de tout couvre-chef
      const r = T(180, -18, epsCheveux(cv, 180, -18)), n = r.n, B = (t) => r.p.clone().addScaledVector(n, -.012 + .075 * Math.sin(t * PI * .6)).add(V(0, -.2 * t, 0));
      const pts = Array.from({ length: 8 }, (_, k) => ({ p: B(k / 7), n: V(1, 0, 0), os: "head" }));
      mettre(balayer(pts, Gb.ROND(.036, 7), cc, k => [1, 1.15, 1.2, 1.1, .95, .75, .5, .25][k]), "queue", { enfonce: true });
      mettre(balayer([{ p: B(.07), n: V(1, 0, 0), os: "head" }, { p: B(.15), n: V(1, 0, 0), os: "head" }], Gb.ROND(.044, 7), f.couleurs[0]), "elastique", { enfonce: true });
    }
    if(adulte && cv.c!=="rase" && cv.sorte!=="afro" && !cv.longue)for(const s of [-1,1]){
      const a=s*72;
      bande(a-6,a+6,19,u=>-9+Math.abs(u-a)*1.5,.008,cc,"patte",4);
    }
    couvreChef(A, f, cv, adulte);
    lunettes(A, f);
  }

  /* les couvre-chefs (refaits le 5/12 au soir, Kiki : « le casque est tordu, difforme ») : chacun a SA forme (Gabarit.coque :
     œuf du casque de route, goutte de l'aéro, demi-sphère du viking, dôme du bonnet…), agrandie juste assez pour contenir la tête
     et les cheveux ; son bord descend jusqu'aux cheveux (l'épaisseur du casque, jamais une fente). Les bords « droits » (bonnet,
     viking, casquette) sont de vraies coupes planes ; les bandes ont la même épaisseur partout. */
  // le bord approché (pour savoir quoi contenir), avant de connaître la coque
  const BORD = {
    route: courbe([[0, 30], [60, 25], [90, 17], [135, 0], [180, -10]]),
    aero: courbe([[0, 26], [55, 22], [78, -24], [130, -30], [180, -20]]),
    foot: courbe([[0, 18], [36, 15], [52, -10], [62, -48], [110, -46], [180, -34]]),
    casquette: courbe([[0, 26], [90, 16], [180, 8]]),
    bonnet: courbe([[0, 22], [90, 4], [180, -16]]),
    viking: courbe([[0, 28], [90, 14], [180, 0]]),
  };
  // un bord plan : la coupe de la coque S par le plan qui passe à la latitude latAv devant et latAr derrière (et reste horizontal de côté)
  function bordPlan(S, latAv, latAr) {
    const P0 = S.point(0, latAv), P1 = S.point(180, latAr), n = P0.clone().sub(P1).cross(V(1, 0, 0)).normalize();
    const dist = (lon, lat) => S.point(lon, lat).sub(P0).dot(n), tab = [];
    for (let a = 0; a <= 180.01; a += 2.5) { let lo = -89, hi = 89; const sh = Math.sign(dist(a, 89));
      for (let k = 0; k < 30; k++) { const m = (lo + hi) / 2; if (Math.sign(dist(a, m)) === sh) hi = m; else lo = m; } tab.push((lo + hi) / 2); }
    return a => { const x = Gb.cl(Math.abs(a), 0, 180) / 2.5, i = Math.min(tab.length - 2, Math.floor(x)), t = x - i; return tab[i] + (tab[i + 1] - tab[i]) * t; };
  }
  function couvreChef(A, f, cv, adulte) {
    const sorte = f.tete, c1 = f.couleurs[0], c2 = f.couleurs[1], hc = f.tete_couleur, M = (nom, o) => meta(nom, "tete", o);
    const mettre = (g, nom, o) => A.mettre(g, null, null, M(nom, o));
    if (sorte === "aucun") return;
    const dessous = (lon, lat) => T(lon, lat, epsCheveux(cv, lon, lat) + .001);
    // les points à contenir : la tête et ses cheveux au-dessus du bord (et un peu en dessous), plus une marge ; en plus : [lon, lat, eps]
    const aContenir = (bord, marge, plus = []) => { const pts = [];
      for (let lon = -180; lon < 180; lon += 6) for (let lat = bord(Math.abs(lon)) - 8; lat <= 90; lat += 4) pts.push(T(lon, lat, epsCheveux(cv, lon, lat) + marge).p);
      return pts.concat(plus.map(([lo, la, e]) => T(lo, la, e).p)); };
    const oreilles = cv.longue ? [] : [90, -90].flatMap(l => [[l, -2, .044], [l, 8, .04], [l, -12, .04], [l * .93, -2, .04], [l * 1.07, -2, .04]]);
    const dome = (S, bord, o, nom) => mettre(nappe(S, Object.assign({ u0: -180, u1: 180, nu: 48, boucle: true, haut: 90, bas: u => bord(Math.abs(u)), nv: 12, eps: 0,
      fond: Gb.DESSOUS, bords: { haut: false, bas: true }, lisse: true }, o)), nom || sorte);
    // une bande sur la coque, au-dessus du bord : hauteur h en mètres, épaisseur ep partout pareille ; son bas descend jusqu'aux cheveux
    const bande = (S, bord, h, ep, col, nom, jusquAuBord = true) => { const dl = h / S.k * 57.3;
      mettre(nappe(S, { u0: -180, u1: 180, nu: 48, boucle: true, haut: u => bord(Math.abs(u)) + dl, bas: u => bord(Math.abs(u)), nv: 2, eps: ep,
        fond: (u, v) => v < bord(Math.abs(u)) + dl * .5 && jusquAuBord ? Gb.DESSOUS : 0, bords: { haut: true, bas: true }, col, lisse: true }), nom); };
    // un ruban posé sur la coque, le long d'un chemin de [lon, lat]
    const ruban = (S, cles, larg, col, nom, ep = .0025) => mettre(balayer(chemin(S, cles.map(([a, b]) => [a, b, ep]), 4), Gb.RUBAN(larg, .004), col), nom);
    const sangles = (S, bord, devant, derriere) => { for (const s of [-1, 1]) {
      const noeud = [s * 86, -24, .004], ss = (l) => { const t = S(s * l, bord(l) + 1.5, -.004); return t; };
      mettre(balayer([ss(devant), ...chemin(T, [[s * 80, -6, .004], noeud], 3)], Gb.RUBAN(.011, .0035), "#1C1C22"), "sangle");
      mettre(balayer([ss(derriere), ...chemin(T, [[s * 98, -10, .004], noeud], 3)], Gb.RUBAN(.011, .0035), "#1C1C22"), "sangle");
      mettre(balayer(chemin(T, [noeud, [s * 66, -50, .005], [s * 34, -73, .006], [0, -82, .006]], 4), Gb.RUBAN(.012, .0035), "#1C1C22"), "sangle");
      A.mettre(placer(pave(.016, .012, .008, .003), repere(T(s * 86, -24, .009))), "#1C1C22", "head", M("passant", { enfonce: true })); }
      A.mettre(placer(pave(.028, .02, .012, .005), repere(T(0, -82, .011), V(0, 0, 1))), "#2A2A30", "head", M("boucle", { enfonce: true })); };
    const axe = (p, ax, geo, col, nom) => A.mettre(placer(geo, new THREE.Matrix4().compose(p, new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), ax.clone().normalize()), V(1, 1, 1))), col, "head", M(nom, { enfonce: true }));

    if (sorte === "couronne") {   // la couronne : un bandeau droit d'or (un cylindre ovale qui s'évase un peu), huit pointes plates, des perles, des pierres
      const C = Gb.TETE.C, yb = C.y + .096, h = .036, r0 = 1.06; let s = 0;
      for (let lon = -180; lon < 180; lon += 5) for (let lat = 0; lat <= 90; lat += 2) { const p = T(lon, lat, epsCheveux(cv, lon, lat) + .004).p;
        if (p.y >= yb - .004 && p.y <= yb + h) s = Math.max(s, Math.hypot(p.x - C.x, (p.z - C.z) / r0)); }
      const or = "#F2C230", orS = "#D8A420";
      const fC = (lon, t, eps = 0) => { const L = lon * Gb.D, fl = 1 + .1 * t, n = V(Math.sin(L), -.1, Math.cos(L) / r0).normalize();
        return { p: V(C.x + s * fl * Math.sin(L), yb + h * t, C.z + s * r0 * fl * Math.cos(L)).addScaledVector(n, eps), n, os: "head" }; };
      plaque(A, fC, { u0: -180, u1: 180, nu: 64, boucle: true, haut: 1, bas: 0, nv: 2, ep: .0025, col: (u, v, i, j) => j === 1 ? orS : or, colBord: orS }, "couronne", "libre");
      // le dessous : un anneau du bandeau jusqu'aux cheveux (on ne voit pas de jour entre les deux)
      const sous = lon => { const q = fC(lon, 0, -.0025).p, [lo, la] = Gb.angles(q.clone().sub(C)); return dessous(lo, la).p; };
      mettre(nappe((lon, v) => ({ p: fC(lon, 0, -.0025).p.lerp(sous(lon), v), n: V(0, 1, 0), os: "head" }), { u0: -180, u1: 180, nu: 64, boucle: true, haut: 0, bas: 1, nv: 1, eps: 0, col: orS, bords: { haut: false, bas: false } }), "couronne_dessous", { appui: "libre" });
      for (let k = 0; k < 8; k++) { const lc = -180 + 22.5 + k * 45, w = 13, sh = 1.15;
        plaque(A, fC, { u0: lc - w, u1: lc + w, nu: 6, haut: u => 1 + sh * (1 - Math.abs(u - lc) / w), bas: .98, nv: 3, ep: .0025, col: or, colBord: orS }, "pointe", "libre");
        const b = fC(lc, 1 + sh, .002).p; A.mettre(en(boule(.011, 1), b.x, b.y + .006, b.z), k % 2 ? "#D8283C" : "#F6F2EA", "head", M("perle", { appui: "libre" })); }
      for (const [lon, col] of [[0, "#D8283C"], [90, "#3A63C8"], [180, "#D8283C"], [-90, "#3A63C8"], [45, "#2B9A5E"], [-45, "#2B9A5E"], [135, "#2B9A5E"], [-135, "#2B9A5E"]])
        A.mettre(placer(new THREE.CylinderGeometry(lon % 90 ? .008 : .012, lon % 90 ? .008 : .012, .006, 8).rotateX(PI / 2), repere(fC(lon, .5, .004))), col, "head", M("pierre", { appui: "libre" }));
      return;
    }

    if (sorte === "route") {   // le casque de route : un œuf allongé, une petite pointe derrière, des aérations en rangées, son liser, des sangles en Y
      const S = Gb.coque({ m: 2.3, A: 1, B: .86, Cz: 1.16, decal: V(0, .006, -.014), mult: (lon, lat) => 1 + .07 * lis(120, 180, Math.abs(lon)) * Math.exp(-Math.pow((lat - 6) / 26, 2)) },
        aContenir(BORD.route, .014, oreilles.filter(o => o[1] > 4)), dessous);
      const bord = courbe([[0, 30], [55, 26], [90, 18], [135, 2], [180, -8]]);
      dome(S, bord, { col: (u, lat) => lat < bord(Math.abs(u)) + 4.5 ? c1 === hc ? c2 : c1 : hc, colBord: "#2A2A30" });
      // les aérations : des fentes allongées d'avant en arrière, en colonnes symétriques (repère tourné : u = vers le côté, v = de l'avant au sommet à l'arrière)
      const fV = (v, u, e) => { const U = u * Gb.D, Vr = v * Gb.D, d = V(Math.sin(U), Math.cos(U) * Math.sin(Vr), Math.cos(U) * Math.cos(Vr)), [lo, la] = Gb.angles(d); return S(lo, la, e); };
      // (7/12, lot 2b, avant : des taches noires) de longues fentes de l'avant à l'arrière, chacune dans un rebord plus sombre que la
      // coque : de dos, on lit les rainures d'un vrai casque de route
      const nuance = assombrir(hc, .76), fond = "#22252D", sans = { haut: false, bas: false, gauche: false, droite: false };
      for (const [uc, v0, v1] of [[0, 38, 74], [0, 88, 138], [0, 150, 170], [16, 38, 72], [16, 84, 132], [16, 146, 166], [32, 46, 80], [32, 92, 132], [32, 142, 160], [48, 62, 102], [48, 114, 140]].filter(([u])=>!adulte||u!==0))
        for (const s of uc ? [-1, 1] : [1]) for (const [w, e, col, nom] of [[4, .0012, nuance, "rebord"], [2.5, .0024, fond, "aeration"]]) {
          const lg = v => w * Math.sqrt(Math.max(0, Math.sin(PI * (v - v0) / (v1 - v0))));
          mettre(nappe(fV, { u0: v0 - (w - 2.5) * .8, u1: v1 + (w - 2.5) * .8, nu: 5, haut: v => s * uc + lg(Math.min(v1, Math.max(v0, v))), bas: v => s * uc - lg(Math.min(v1, Math.max(v0, v))), nv: 1, eps: e, col, bords: sans }), nom, { appui: "libre" }); }
      if(adulte){
        // Repère vermillon sur l'axe du casque, entre les fentes latérales.
        mettre(nappe(fV, {u0:35,u1:179,haut:5,bas:-5,nu:24,nv:2,eps:.002,col:c1===hc?c2:c1}),"bande casque",{appui:"libre"});
      }
      sangles(S, bord, 62, 120);
      // derrière, sous la coque : le serrage (une bande et sa molette) posé sur la nuque
      const eN = (lon, lat) => epsCheveux(cv, lon, lat) + .004;
      mettre(balayer(chemin(T, [[-128, -6, eN(-128, -6)], [-155, -12, eN(-155, -12)], [180, -14, eN(180, -14)], [155, -12, eN(155, -12)], [128, -6, eN(128, -6)]], 3), Gb.RUBAN(.009, .003), "#1C1C22"), "serrage");
      A.mettre(placer(new THREE.CylinderGeometry(.015, .015, .008, 10).rotateX(PI / 2), repere(T(180, -14, eN(180, -14) + .004))), "#2A2A30", "head", M("molette", { enfonce: true }));

    } else if (sorte === "aero") {   // le casque aéro : une goutte qui file vers l'arrière, les oreilles couvertes, une visière qui prolonge la coque
      // (8/12, Kiki : « le casque aéro mange le visage ») la coque gonfle sur les côtés pour couvrir les oreilles (au lieu de gonfler partout) :
      // elle reste près du front, et la visière ne couvre que les yeux
      const S = Gb.coque({ m: 3.2, A: 1, B: 1.14, Cz: 1.06, decal: V(0, .004, -.01), mult: (lon, lat) => (1 + .95 * Math.pow(lis(100, 180, Math.abs(lon)), 1.4) * Math.exp(-Math.pow((lat - 8) / 22, 2)))
        * (1 + .2 * Math.exp(-Math.pow((Math.abs(lon) - 92) / 34, 2)) * Math.exp(-Math.pow((lat + 6) / 24, 2))) },
        aContenir(BORD.aero, .012, [...oreilles, ...[-50, -25, 0, 25, 50].flatMap(l => [[l, 10, .018]])]), dessous);
      const bord = courbe([[0, 24], [55, 21], [76, -22], [125, -30], [180, -18]]);
      dome(S, bord, { col: (u, lat) => Math.abs(u) > 150 && lat > -12 && lat < 4 ? c1 : hc, colBord: "#2A2A30" });
      plaque(A, (u, v, e) => S(u, v, .003 + e), { u0: -74, u1: 74, nu: 16, haut: u => bord(Math.abs(u)) + 2, bas: u => -4 - 7 * lis(20, 74, Math.abs(u)), nv: 4, ep: .002, col: (u, v, i, j) => ["#22344A", "#2F6FA8", "#3A9ADA", "#55B8E0"][j], colBord: "#22344A", lisse: true }, "visiere", "libre");
      sangles(S, bord, 92, 110);

    } else if (sorte === "foot") {   // le casque de football américain : voir casqueFoot
      casqueFoot(A, f, cv, { dessous, aContenir, oreilles, dome, ruban, axe, mettre, M });

    } else if (sorte === "casquette") {   // la casquette : un dôme bas en six pans, un bouton, une visière qui part droit devant
      // ses proportions suivent celles de la tête (plus haute que large) : elle l'épouse de près, sans gonfler
      const S = Gb.coque({ m: 2.6, A: 1, B: 1.14, Cz: 1.08, decal: V(0, -.035, -.004) }, aContenir(BORD.casquette, .005), dessous);
      const bord = bordPlan(S, 33, 16);
      dome(S, bord, { col: hc, colBord: assombrir(hc, .8) });
      for (const lon of [0, 60, 120, 180, -60, -120]) ruban(S, [[lon, bord(Math.abs(lon)) + 1], [lon, 70], [lon, 88]], .004, assombrir(hc, .82), "couture", .0012);
      const t = S(0, 90, .004); A.mettre(en(boule(.013, 1), t.p.x, t.p.y, t.p.z), c1, "head", M("bouton", { enfonce: true }));
      const fB = (lon, v, ep) => { const s = S(lon, bord(Math.abs(lon)) + .8, -.003), fw = V(s.p.x - S.centre.x, 0, s.p.z - S.centre.z).normalize(), L = .08 * Math.pow(Math.max(0, Math.cos(lon / 54 * PI / 2)), .4), n = V(0, 1, 0).addScaledVector(fw, .22).normalize(), cote = Math.pow(Math.abs(lon) / 52, 2);
        return { p: s.p.clone().addScaledVector(fw, L * v).add(V(0, -(.01 + .014 * cote) * v * v, 0)).addScaledVector(n, ep), n, os: "head" }; };   // la visière se courbe vers le bas sur les côtés
      plaque(A, fB, { u0: -50, u1: 50, nu: 14, haut: 0, bas: 1, nv: 3, ep: .004, col: c1, colBord: assombrir(c1, .8) }, "visiere", "libre");

    } else if (sorte === "bonnet") {   // le bonnet : un dôme à côtes, un revers droit de la même épaisseur partout, un pompon
      const S = Gb.coque({ m: 2.1, A: 1, B: 1.08, Cz: 1.04, decal: V(0, .01, -.004) }, aContenir(BORD.bonnet, .008), dessous);
      const bord = bordPlan(S, 21, -15), cb = hc === "#F2F0E8" ? c1 : hc;
      dome(S, bord, { col: (u, lat, i) => i % 2 ? cb : assombrir(cb, .87), colBord: assombrir(cb, .8) });
      bande(S, bord, .042, .014, (u, v, i) => i % 2 ? "#F6F2EA" : "#E6E0D6", "revers");
      const t = S(0, 90, 0), n = t.n; A.mettre(en(boule(.05, 1), t.p.x + n.x * .04, t.p.y + n.y * .04, t.p.z + n.z * .04), "#F6F2EA", "head", M("pompon", { enfonce: true }));

    } else if (sorte === "viking") {   // le casque viking : une vraie demi-sphère de métal, coupée droit ; bandeau de cuir et rivets, bandes croisées, nasal, cornes
      const S = Gb.coque({ m: 2, A: 1, B: .98, Cz: 1.03, decal: V(0, .004, -.004) }, aContenir(BORD.viking, .008), dessous);
      const bord = bordPlan(S, 27, 3), metal = "#A8AEB8", metalS = "#8A909A", cuir = "#8A5A36";
      dome(S, bord, { col: metal, colBord: metalS });
      bande(S, bord, .03, .009, cuir, "bandeau");
      const dl = .03 / S.k * 57.3;
      for (let lon = -165; lon <= 180; lon += 30) { const s = S(lon, bord(Math.abs(lon)) + dl / 2, .009); A.mettre(en(boule(.0075, 0), s.p.x, s.p.y, s.p.z), "#D8DCE2", "head", M("rivet", { enfonce: true })); }
      ruban(S, [[0, bord(0) + dl], [0, 60], [0, 89.5], [180, 60], [180, bord(180) + dl]], .026, metalS, "bande");
      ruban(S, [[90, bord(90) + dl], [90, 60], [90, 89.5], [-90, 60], [-90, bord(90) + dl]], .026, metalS, "bande");
      for (const [lon, lat] of [[0, 55], [0, 75], [180, 55], [180, 75], [90, 55], [90, 75], [-90, 55], [-90, 75]]) { const s = S(lon, lat, .0055); A.mettre(en(boule(.0065, 0), s.p.x, s.p.y, s.p.z), "#D8DCE2", "head", M("rivet", { enfonce: true })); }
      // le nasal : il part du bandeau et se couche sur l'arête du nez (jamais en l'air devant le visage)
      const bas = f.lunettes === "aucune" ? 2 : 14, haut0 = S(0, bord(0) + dl * .5, .004);
      mettre(balayer([haut0, ...chemin(T, [[0, bord(0) - 2, .02], [0, bas, .016]], 4)], Gb.RUBAN(.024, .005), metal, k => 1 - .25 * k / 8), "nasal");
      for (const s of [-1, 1]) {   // les cornes : plantées dans la coque, elles partent sur le côté puis remontent
        const r = S(s * 78, bord(78) + dl + 12, -.006), n = r.n, up = V(0, 1, 0), P0 = r.p, P1 = P0.clone().addScaledVector(n, .05), P2 = P0.clone().addScaledVector(n, .085).addScaledVector(up, .045), P3 = P0.clone().addScaledVector(n, .09).addScaledVector(up, .125).add(V(0, 0, .02));
        const pts = Array.from({ length: 9 }, (_, k) => { const t = k / 8, a = (1 - t) ** 3, b = 3 * t * (1 - t) ** 2, c = 3 * t * t * (1 - t), d = t ** 3;
          return { p: P0.clone().multiplyScalar(a).addScaledVector(P1, b).addScaledVector(P2, c).addScaledVector(P3, d), n: V(0, 0, 1), os: "head" }; });
        mettre(balayer(pts, Gb.ROND(.03, 8), "#F2E6CC", k => 1 - .84 * k / 8), "corne", { enfonce: true });
        mettre(balayer(pts.slice(0, 2), Gb.ROND(.034, 8), metalS), "bague", { enfonce: true });
      }
    }
  }

  /* le casque de football américain (un des objets préférés de Kiki ; refait le 5/12 au soir d'après les vrais casques) :
     - la coque : ronde, le bord du front juste au-dessus des sourcils, les joues (« mâchoires ») qui avancent jusqu'au coin de
       la bouche, la nuque qui s'évase un peu ; la mousse à l'intérieur, le pare-choc du front et celui de la nuque, les aérations,
       les trous d'oreille, la bande du milieu, et le logo sur les côtés (un éclair, tourné vers l'avant des deux côtés) ;
     - la grille : des tubes ronds sur leur propre surface devant le visage (une super-ellipse qui avance vers le bas) : la barre du
       front, les deux montants des côtés, la barre du nez, celle de la bouche, le « U » du menton, les verticales ; accrochée au
       front par deux clips sur le pare-choc et sur chaque joue par deux attaches à vis ;
     - la jugulaire : la coque blanche du menton, deux sangles de chaque côté jusqu'aux pressions de la coque ;
     - avec les lunettes « de sport » : une visière fumée derrière la grille. */
  function casqueFoot(A, f, cv, h) {
    const c1 = f.couleurs[0], c2 = f.couleurs[1], c3 = f.couleurs[2], hc = f.tete_couleur, cF = hc === "#F2F0E8" ? c1 : hc, liser = c2 === cF ? c3 : c2;
    const C = Gb.TETE.C, mousse = "#474754", gris = "#B2B7C0", noir = "#1C1C22", blanc = "#F2F0E8", clair = cF === blanc || cF === "#F2C230" || cF === "#7FD34E";
    const pts = h.aContenir(BORD.foot, .013, [...h.oreilles, ...[56, 64, 75, 90, 110].flatMap(l => [[l, -28, .03], [-l, -28, .03], [l, -42, .03], [-l, -42, .03], [l, -52, .028], [-l, -52, .028]])]);
    const S = Gb.coque({ m: 2.2, A: 1, B: .97, Cz: 1.14, decal: V(0, .008, -.012), mult: (lon, lat) => 1 + .05 * lis(110, 180, Math.abs(lon)) * lis(4, 36, -lat) }, pts, h.dessous);
    const bord = courbe([[0, 17], [34, 16], [46, 10], [52, -8], [56, -30], [61, -48], [76, -56], [115, -46], [180, -35]]);
    h.dome(S, bord, { col: cF, colBord: mousse, nv: 11, nu: 40 });

    // un ovale posé sur la coque (aérations, pressions…)
    const ovaleS = (lc, bc, rw, rh, eps, col, nom) => { const hh = u => rh * Math.sqrt(Math.max(0, 1 - Math.pow((u - lc) / rw, 2)));
      h.mettre(nappe(S, { u0: lc - rw, u1: lc + rw, nu: 6, haut: u => bc + hh(u), bas: u => bc - hh(u), nv: 2, eps, col, lisse: true }), nom, { enfonce: true }); };
    // la bande du milieu, de l'avant à la nuque : une large, deux fines de chaque côté
    // Un seul angle sur le méridien. Changer de longitude par interpolation
    // au sommet courbait la bande latéralement vers la tempe.
    const axeBande = Array.from({length:41},(_,i)=>{
      const v=(bord(0)+6+(180-bord(180)-6-bord(0)-6)*i/40)*Gb.D;
      const [lon,lat]=Gb.angles(V(0,Math.sin(v),Math.cos(v)));
      const r=S(lon,lat,.0025);
      r.p.x=0; r.n.x=0; r.n.normalize();
      return r;
    });
    const milieu = (dx,l,col)=>h.mettre(Gb.balayer(axeBande.map(r=>({
      p: V(dx,r.p.y,r.p.z), n:r.n, os:r.os
    })), Gb.RUBAN(l,.004),col),"bande");
    milieu(0, .028, liser); for (const s of [-1, 1]) milieu(s * .023, .007, c3 === cF || c3 === liser ? (cF === blanc ? noir : blanc) : c3);
    // les pare-chocs : au front (sous la bande, il porte les clips de la grille) et à la nuque
    const pc = assombrir(cF, .7);
    h.mettre(nappe(S, { u0: -40, u1: 40, nu: 12, haut: u => bord(Math.abs(u)) + 6, bas: u => bord(Math.abs(u)), nv: 2, eps: .007, fond: 0, col: pc, lisse: true }), "pare-choc");
    h.mettre(nappe(S, { u0: 150, u1: 210, nu: 10, haut: bord(180) + 7, bas: bord(180), nv: 2, eps: .006, fond: 0, col: pc, lisse: true }), "pare-choc");
    // les aérations : deux fentes sur le dessus, deux à l'arrière
    for (const s of [-1, 1]) { ovaleS(s * 30, 60, 8, 3.2, .0015, mousse, "aeration"); ovaleS(s * 150, 42, 7, 3, .0015, mousse, "aeration"); }
    // les trous d'oreille et leurs bagues
    for (const s of [-1, 1]) { const t = S(s * 92, -18, 0); A.mettre(placer(new THREE.CylinderGeometry(.017, .017, .004, 10).rotateX(PI / 2), repere(t)), "#16131F", "head", h.M("oreille", { enfonce: true }));
      A.mettre(placer(new THREE.TorusGeometry(.0185, .0038, 4, 10), repere(t)), assombrir(cF, .82), "head", h.M("bague", { enfonce: true })); }
    // le logo : un éclair, peint sur la coque (en relief d'un poil), bordé de sombre ; la pointe vers l'avant des deux côtés
    const ECLAIR = [[-1.5, 5], [2.5, 5], [.8, 1.2], [3.2, 1.2], [-2.5, -5], [-.6, -.6], [-3, -.6]].map(([x, y]) => [-y * .0088, x * .0088]);   // tourné : la pointe devant
    const decaler = (P, d) => P.map((p, i) => { const a = P[(i + P.length - 1) % P.length], b = P[(i + 1) % P.length];
      const n1 = [-(p[1] - a[1]), p[0] - a[0]], n2 = [-(b[1] - p[1]), b[0] - p[0]], l1 = Math.hypot(...n1), l2 = Math.hypot(...n2);
      const m = [n1[0] / l1 + n2[0] / l2, n1[1] / l1 + n2[1] / l2], lm = Math.hypot(...m), c = (m[0] * n1[0] + m[1] * n1[1]) / (lm * l1);
      return [p[0] + m[0] / lm * d / Math.max(.35, c), p[1] + m[1] / lm * d / Math.max(.35, c)]; });
    const aire = P => P.reduce((s, p, i) => { const q = P[(i + 1) % P.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0);
    const logo = (P, s, eps, col, nom) => {   // P en mètres : x = vers l'avant, y = vers le haut, autour du point (lon ±86, lat 24)
      const sh = new THREE.Shape(); P.forEach(([x, y], i) => i ? sh.lineTo(x, y) : sh.moveTo(x, y));
      let tris = []; const g0 = new THREE.ShapeGeometry(sh).toNonIndexed(), a = g0.attributes.position.array;
      for (let i = 0; i < a.length; i += 9) tris.push([[a[i], a[i + 1]], [a[i + 3], a[i + 4]], [a[i + 6], a[i + 7]]]);
      for (let k = 0; k < 3; k++) tris = tris.flatMap(t => { const L = Math.max(...[0, 1, 2].map(j => Math.hypot(t[j][0] - t[(j + 1) % 3][0], t[j][1] - t[(j + 1) % 3][1])));
        if (L < .034) return [t]; const m = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], [A0, B0, C0] = t, ab = m(A0, B0), bc = m(B0, C0), ca = m(C0, A0);
        return [[A0, ab, ca], [ab, B0, bc], [ca, bc, C0], [ab, bc, ca]]; });
      const R = S.k, latC = 24, lonC = s * 86, sur = ([x, y]) => S(lonC - s * x / (R * Math.cos(latC * Gb.D)) / Gb.D, latC + y / R / Gb.D, eps);
      const pos = [];
      for (const t of tris) { let q = t.map(sur); const nn = q[1].p.clone().sub(q[0].p).cross(q[2].p.clone().sub(q[0].p)); if (nn.dot(q[0].n) < 0) q = [q[0], q[2], q[1]];
        for (const v of q) pos.push(v.p.x, v.p.y, v.p.z); }
      const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      A.mettre(g, col, "head", h.M(nom, { enfonce: true }));
    };
    const sens = aire(ECLAIR) > 0 ? 1 : -1;
    for (const s of [-1, 1]) { logo(decaler(ECLAIR, -sens * .0055), s, .0016, noir, "logo"); logo(ECLAIR, s, .0032, liser === cF ? blanc : liser, "logo"); }

    // la grille, sur sa surface : φ = l'angle autour du visage (0 = devant), y = la hauteur (par rapport au centre de la tête)
    // elle grandit avec la coque (une coiffure afro : coque et grille plus grandes) ; là où elle passe devant la coque (les
    // joues du casque), elle est poussée dehors : jamais un tube dans la coque
    const dk = S.k - .189, zc = C.z - .02, me = 2.6, fy = courbe([[-.15, .172], [-.13, .186], [-.085, .21], [-.03, .214], [.03, .207], [.07, .198]]), wx = y => dk + courbe([[-.15, .158], [-.12, .176], [-.075, .186], [-.03, .184], [.01, .172], [.055, .156]])(y);
    const RB = .0063;
    const Mk = (phi, y, e = 0) => { const P = phi * Gb.D, s = Math.sin(P), c = Math.cos(P), ex = 2 / me, wz = fy(y) + dk, w = wx(y);
      const x = w * Math.sign(s) * Math.pow(Math.abs(s), ex), z = wz * Math.pow(Math.abs(c), ex);
      const n = V(Math.sign(s) * Math.pow(Math.abs(s), 2 - ex) / w, 0, Math.pow(Math.abs(c), 2 - ex) / wz).normalize();
      let p = V(C.x + x, C.y + y, zc + z); const q = p.clone().sub(S.centre), [lo, la] = Gb.angles(q);
      const w8 = lis(bord(Math.abs(lo)) - 9, bord(Math.abs(lo)) - 2, la);
      if (w8 > 0) { const r = S.point(lo, la).sub(S.centre).length() + RB + .004, l = q.length(); if (l < r) p = S.centre.clone().addScaledVector(q.normalize(), l + (r - l) * w8); }
      return { p: p.addScaledVector(n, e), n, os: "head" }; };
    const barre = pts => h.mettre(Gb.balayer(pts, Gb.ROND(RB, 5), gris, () => 1, true), "grille", { appui: "libre" });
    const le = (n, F) => Array.from({ length: n + 1 }, (_, k) => F(k / n));
    // le cadre : la barre du front (entre ±PT), puis chaque montant qui s'arrondit vers le bas et le côté (±PH à hauteur du nez)
    // en suivant l'ouverture du casque, et descend jusqu'au menton
    const PH = 60, PT = 38, yT0 = .052, yT = phi => yT0 - .006 * Math.pow(phi / PT, 2), yN = -.03, yM = -.082, yB = phi => -.138 + .05 * Math.pow(Math.abs(phi) / PH, 1.6);
    const coin = t => [PT + (PH - PT) * Math.sin(t * PI / 2), yT(PT) - (yT(PT) - yN) * (1 - Math.cos(t * PI / 2))];
    const cadre = phi => { const a = Math.abs(phi); if (a <= PT) return yT(a); const t = Math.asin(Math.min(1, (a - PT) / (PH - PT))) * 2 / PI; return coin(t)[1]; };
    barre(le(10, t => Mk(-PT + 2 * PT * t, yT(-PT + 2 * PT * t))));                                   // la barre du front
    for (const s of [-1, 1]) barre([...le(6, t => { const [p, y] = coin(t); return Mk(s * p, y); }),   // les montants des côtés
      ...le(4, t => Mk(s * (PH - 2 * Math.sin(t * PI)), yN + (yB(PH) - yN) * t)).slice(1)]);
    barre(le(14, t => Mk(-PH + 2 * PH * t, yN)));                                                     // la barre du nez
    barre(le(14, t => Mk(-PH + 2 * PH * t, yM)));                                                     // la barre de la bouche
    barre(le(14, t => { const p = -PH + 2 * PH * t; return Mk(p, yB(p)); }));                         // le « U » du menton
    barre(le(3, t => Mk(0, yN + (yB(0) - yN) * t)));                                                  // la verticale du milieu
    for (const p of [-24, 24]) barre(le(2, t => Mk(p, yM + (yB(p) - yM) * t)));                       // les verticales de la bouche
    // les clips du front : une patte sombre de la barre au pare-choc, et sa vis
    for (const s of [-1, 1]) { const b = Mk(s * 26, yT(26)), top = S(s * 24, bord(24) + 3, .0085);
      h.mettre(Gb.balayer([{ p: b.p.clone().add(V(0, .003, 0)), n: b.n, os: "head" }, { p: b.p.clone().lerp(top.p, .5).addScaledVector(top.n, .002), n: top.n, os: "head" }, top], Gb.RUBAN(.018, .005), "#3A3A44", () => 1, true), "clip", { appui: "libre" });
      A.mettre(placer(new THREE.CylinderGeometry(.0045, .0045, .004, 7).rotateX(PI / 2), repere(S(s * 24, bord(24) + 3, .0115))), gris, "head", h.M("vis", { enfonce: true })); }
    // les attaches des joues : de la barre du nez et de celle de la bouche jusqu'à la coque, une vis au bout
    for (const s of [-1, 1]) for (const y of [yN, yM]) { const b = Mk(s * PH, y), [lo, la] = Gb.angles(b.p.clone().sub(S.centre)), t = S(lo + s * 5, la, .004);
      h.mettre(Gb.balayer([b, { p: b.p.clone().lerp(t.p, .5).addScaledVector(t.n, .004), n: t.n, os: "head" }, t], Gb.RUBAN(.016, .006), noir), "attache", { appui: "libre" });
      A.mettre(placer(new THREE.CylinderGeometry(.0065, .0065, .004, 8).rotateX(PI / 2), repere(S(lo + s * 5, la, .008))), gris, "head", h.M("vis", { enfonce: true })); }
    // la visière fumée (avec les lunettes de sport), derrière la grille, du front à la barre du nez
    if (f.lunettes === "sport") {
      // fumée sombre, un reflet en biais (deux traits clairs) : le « miroir » des visières
      const Vz = (u, v, e) => Mk(u, v, e - .014);
      plaque(A, Vz, { u0: -PH + 4, u1: PH - 4, nu: 18, haut: u => cadre(u) + .008, bas: yN + .004, nv: 3, ep: .0015, col: (u, v, i, j) => j === 0 ? "#1C1A2C" : "#2A2644" }, "visiere", "libre");
      for (const [p0, l] of [[-30, .014], [-12, .006]]) h.mettre(Gb.balayer(le(6, t => Vz(p0 + 16 * t, cadre(p0) + .002 + (yN + .006 - cadre(p0) - .002) * t, .0028)), Gb.RUBAN(l, .0008), "#6E6896"), "reflet", { appui: "libre" });
    }
    // la jugulaire : la coque du menton et deux sangles de chaque côté jusqu'aux pressions de la coque
    h.mettre(nappe(T, { u0: -24, u1: 24, nu: 8, haut: -52, bas: -80, nv: 5, eps: .013, fond: 0, col: blanc, colBord: "#C9C4BA", lisse: true }), "mentonniere");
    for (const s of [-1, 1]) {   // une sangle de chaque côté, de la coque du menton à la pression, sur la joue du casque
      const haut = S(s * 62, -38, .004);
      h.mettre(Gb.balayer([T(s * 22, -62, .015), T(s * 38, -54, .022), S(s * 54, -42, .007), haut], Gb.RUBAN(.012, .0035), blanc), "jugulaire", { appui: "libre" });
      for (const t of [haut]) A.mettre(placer(new THREE.CylinderGeometry(.008, .008, .004, 8).rotateX(PI / 2), repere(S(...Gb.angles(t.p.clone().sub(S.centre)), .007))), clair ? noir : blanc, "head", h.M("pression", { enfonce: true }));
    }
  }

  /* les lunettes : posées devant les yeux, les branches passent au-dessus des oreilles */
  function etoile(R, r, ep) { const sh = new THREE.Shape(); for (let k = 0; k < 10; k++) { const a = PI / 2 + k * PI / 5, rr = k % 2 ? r : R; if (k) sh.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); else sh.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); }
    return new THREE.ExtrudeGeometry(sh, { depth: ep, bevelEnabled: false }).translate(0, 0, -ep / 2); }
  function lunettes(A, f) {
    const sorte = f.lunettes, M = (nom, o) => meta(nom, "tete", o), mettre = (g, nom, o) => A.mettre(g, null, null, M(nom, o));
    if (sorte === "aucune" || f.tete === "aero" || f.tete === "foot") return;   // l'aéro a sa visière, le foot sa grille   // le casque aéro a sa visière
    const branche = (cles, col, larg = .011) => mettre(balayer(cles.map(c => c.p ? c : T(c[0], c[1], c[2])), Gb.RUBAN(larg, .006), col), "branche");
    if (sorte === "sport") {   // (7/12, lot 2b, avant : un bandeau de ski) de vraies lunettes de vélo : un écran qui enveloppe, échancré
      // sur le nez, plus haut aux tempes, verre miroir dégradé, demi-monture en haut, plaquettes sur le nez, branches au-dessus des oreilles
      const haut = u => 15 - 3 * lis(40, 80, Math.abs(u)), bas = u => courbe([[0, 5], [8, 1], [22, -9], [44, -8], [62, -3], [78, 4]])(Math.abs(u));
      const ep = (u, lat) => .018 + .004 * (1 - lis(0, 30, Math.abs(u))) - .009 * lis(50, 78, Math.abs(u));
      mettre(nappe(T, { u0: -78, u1: 78, nu: 26, haut, bas, nv: 3, eps: ep, col: (u, lat, i, j) => ["#22344A", "#2F6FA8", "#55B8E0"][j], colBord: "#22344A" }), "ecran");
      mettre(nappe(T, { u0: -79, u1: 79, nu: 26, haut: u => haut(u) + .6, bas: u => haut(u) - 2, nv: 1, eps: (u, lat) => ep(u, lat) + .003, col: "#1C1C22" }), "monture");
      for (const s of [-1, 1]) mettre(nappe(T, { u0: s > 0 ? 3 : -9, u1: s > 0 ? 9 : -3, nu: 2, haut: 3, bas: -3, nv: 1, eps: .016, col: "#1C1C22" }), "plaquette");
      for (const s of [-1, 1]) branche(chemin(T, [[s * 78, 11, ep(78, 11)], [s * 90, 14, .014], [s * 106, 11, .004]], 3), "#1C1C22", .009);
      return;
    }
    const R = sorte === "rondes" ? .034 : .03, col = sorte === "rondes" ? "#2A2A30" : "#E9579B", eG = .016, verres = [];
    for (const s of [1, -1]) {
      const c = T(s * 21, 3, eG), Mx = repere(c), x = V().setFromMatrixColumn(Mx, 0);
      if (sorte === "rondes") { A.mettre(placer(new THREE.TorusGeometry(R, .0055, 5, 16), Mx), col, "head", M("monture"));
        A.mettre(placer(new THREE.CylinderGeometry(R - .002, R - .002, .003, 16).rotateX(PI / 2).translate(0, 0, -.001), Mx), "#8FD0E0", "head", M("verre", { appui: "libre" })); }
      else { A.mettre(placer(etoile(.046, .022, .008), Mx), col, "head", M("monture"));
        A.mettre(placer(etoile(.03, .015, .004).translate(0, 0, .004), Mx), "#2A1E3A", "head", M("verre", { appui: "libre" })); }
      verres.push({ c, x, s });
    }
    const [G, D] = verres, k = sorte === "rondes" ? R : .024;
    const pont = [{ p: G.c.p.clone().addScaledVector(G.x, -k), n: G.c.n, os: "head" }, T(0, 6, .02), { p: D.c.p.clone().addScaledVector(D.x, k), n: D.c.n, os: "head" }];
    mettre(balayer(pont, Gb.ROND(.005, 5), col), "pont");
    for (const v of verres) { const s = v.s, out = { p: v.c.p.clone().addScaledVector(v.x, s * (sorte === "rondes" ? R : .03)), n: v.c.n, os: "head" };
      branche([out, ...chemin(T, [[s * 44, 6, .014], [s * 68, 10, .012], [s * 90, 15, .016], [s * 104, 12, .004]], 3)], col, .009); }
  }

  /* ---------- le contrôle : aucune pièce dans la tête ou le torse, aucune pièce dans le vide ----------
     Après habiller(e, fiche) : Figurine.controler(e) → la liste des défauts (vide = propre). Une pièce « enfonce » a le droit
     d'entrer dans la peau (un œil, une oreille, une corne plantée) ; toute autre doit rester dehors (2,5 mm de tolérance) et
     toucher la peau ou une autre pièce (4 mm). */
  function controler(e) {
    const A = e.atelier, err = [], pas = .005, cle = (x, y, z) => Math.floor(x / pas) + "," + Math.floor(y / pas) + "," + Math.floor(z / pas), grille = new Map();
    const noter = (k, x, y, z) => { const c = cle(x, y, z); if (!grille.has(c)) grille.set(c, new Set()); grille.get(c).add(k); };
    A.pieces.forEach(([g0], k) => {   // chaque triangle est semé de points tous les ~5 mm (une grande face compte partout, pas seulement à ses coins)
      const g = g0.index ? g0.toNonIndexed() : g0, a = g.attributes.position.array;
      for (let i = 0; i < a.length; i += 9) { const A0 = V(a[i], a[i + 1], a[i + 2]), B0 = V(a[i + 3], a[i + 4], a[i + 5]), C0 = V(a[i + 6], a[i + 7], a[i + 8]);
        const n = Math.min(12, Math.ceil(Math.max(A0.distanceTo(B0), B0.distanceTo(C0), C0.distanceTo(A0)) / pas));
        for (let u = 0; u <= n; u++) for (let v = 0; v <= n - u; v++) { const w = n - u - v; noter(k, (A0.x * u + B0.x * v + C0.x * w) / n, (A0.y * u + B0.y * v + C0.y * w) / n, (A0.z * u + B0.z * v + C0.z * w) / n); } }
    });
    const voisin = (k, x, y, z) => { for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (let dz = -1; dz <= 1; dz++) { const s = grille.get(cle(x + dx * pas, y + dy * pas, z + dz * pas)); if (s) for (const q of s) if (q !== k) return true; } return false; };
    A.pieces.forEach(([g, , , m], k) => {
      if (!m || !m.sur || m.sur === "libre") return;
      const a = g.attributes.position.array, dist = m.sur === "tete" ? Gb.distTete : Gb.distTorse; let dmin = 1, dedans = 0, pire = 0;
      for (let i = 0; i < a.length; i += 3) { const d = dist(V(a[i], a[i + 1], a[i + 2])); dmin = Math.min(dmin, d); if (d < -.0025) { dedans++; pire = Math.min(pire, d); } }
      if (!m.enfonce && dedans) err.push(`${m.nom} : ${dedans} sommets dans ${m.sur === "tete" ? "la tête" : "le torse"} (${(-pire * 1000).toFixed(1)} mm)`);
      if (m.appui !== "libre" && dmin > .004) { let touche = false; for (let i = 0; i < a.length && !touche; i += 3) touche = voisin(k, a[i], a[i + 1], a[i + 2]);
        if (!touche) err.push(`${m.nom} flotte (${(dmin * 1000).toFixed(0)} mm de la peau, ne touche rien)`); }
    });
    return err;
  }
  // une fiche tirée au hasard (pour les pelotons, et pour s'amuser au vestiaire)
  function auHasard(graine = 1) {
    let s = graine * 9301 + 49297; const r = () => (s = (s * 9301 + 49297) % 233280) / 233280, un = o => { const k = Object.keys(o); return k[Math.floor(r() * k.length)]; }, coul = L => L[Math.floor(r() * L.length)];
    return { peau: coul(PIECES.peau.couleurs), yeux: un(PIECES.yeux.choix), iris: coul(PIECES.iris.couleurs), bouche: un(PIECES.bouche.choix), coiffure: un(PIECES.coiffure.choix), cheveux: coul(PIECES.cheveux.couleurs),
      barbe: r() < .6 ? "aucune" : un(PIECES.barbe.choix), tete: r() < .7 ? "route" : un(PIECES.tete.choix), tete_couleur: coul(COULEURS), lunettes: un(PIECES.lunettes.choix), haut: r() < .7 ? "maillot" : un(PIECES.haut.choix),
      motif: un(PIECES.motif.choix), couleurs: [coul(COULEURS), coul(COULEURS), coul(COULEURS)], numero: 1 + Math.floor(r() * 98), bas: r() < .75 ? "cuissard" : un(PIECES.bas.choix), bas_couleurs: ["#1C1C22", coul(COULEURS)],
      chaussettes: un(PIECES.chaussettes.choix), chaussettes_couleur: coul(COULEURS), chaussures: r() < .7 ? "velo" : un(PIECES.chaussures.choix), chaussures_couleur: coul(COULEURS), gants: un(PIECES.gants.choix), gants_couleur: coul(COULEURS),
      extras: r() < .3 ? [un(PIECES.extras.choix)] : [] };
  }
  return { habiller, controler, PIECES, COULEURS, FICHE_DEFAUT, auHasard, couvert, coiffureVue, flotter, FLOTTE_U };
})();
