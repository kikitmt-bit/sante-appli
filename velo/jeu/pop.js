/* velo/jeu/pop.js — le style « BD pop » d'Échappée Belle (choisi par Kiki le 5/12, style E de velo/essais/styles/).
   Ce que le jeu et ses pages d'essai partagent pour dessiner le monde dans ce style :
   - la palette (des couleurs franches, nommées) et le soleil du matin ;
   - la lumière cuite dans les sommets, en deux tons nets (cel shading) : le pixel du monde ne lit qu'une couleur, aucune texture ;
   - l'atelier : des pièces (géométries three à facettes) assemblées en modèles, posés en vrac dans des sacs de triangles rangés par tuile ;
   - le rendu : le monde dans une cible avec sa profondeur, puis UNE passe d'image qui encre les contours et les arêtes (effacés au loin),
     pose la trame de points dans les ombres, les traits de vitesse au-delà de 30 km/h et un léger décalage des couleurs sur les bords ;
   - le ciel turquoise, l'eau (reflet du ciel en dégradé, rides arrondies, écume fine contre la rive), le coureur en cel shading.
   L'encre par objet (5/12, après l'avis de Kiki : « les traits noirs absorbent tout » sur le vélo) : chaque triangle porte un poids
   d'encre (attribut « encre », écrit dans l'alpha de l'image du monde) ; les pièces fines (rayons, câbles, métal) en ont peu.
   Le coureur (choisi par Kiki le 5/12 sur la planche des trois encres : « épaisse + BD ») : encre pleine, une coque de contour
   épaisse (2,4 cm, amincie sur la tête pour ne pas salir le visage), la tête +20 % et les mains +30 % (Pop.coureurPop(…).finir(e)
   après chaque pose). Son vélo est fait pour ce style (velo/jeu/velopop.js). Le monde : palette calmée, bêtes carrées de BD.
   Règles de la Mali-G52 (l'écran du vélo) : aucun sinus dans un shader (hasard H21) ; le prix des traits est fixe (une passe sur
   l'image), on ne double jamais la géométrie du décor.
   three.js r128 (script classique). Tout est dans window.Pop. */
"use strict";
window.Pop = (function () {
  /* ---------- hasard (sans sinus) et petits outils ---------- */
  let SEED = 5;
  function h2(x, y) { let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(SEED, 2246822519)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
  function bruit(x, y) { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    const a = h2(xi, yi), b = h2(xi + 1, yi), c = h2(xi, yi + 1), d = h2(xi + 1, yi + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
  function fbm(x, y, o = 4) { let s = 0, a = .5, f = 1, n = 0; for (let i = 0; i < o; i++) { s += a * bruit(x * f + i * 17.3, y * f - i * 9.1); n += a; a *= .5; f *= 2.03; } return s / n; }
  let RS = 91; const rnd = () => { RS = (RS + 0x6D2B79F5) | 0; let t = Math.imul(RS ^ (RS >>> 15), 1 | RS); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const semer = n => { RS = n | 0; };
  const sst = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const mix = (a, b, t) => a + (b - a) * t;
  const hex = h => [(h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255];
  const mixc = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
  const mulc = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
  const v3 = c => new THREE.Vector3(c[0], c[1], c[2]);

  /* ---------- la palette : chaque couleur a un nom ; un objet demande « tuile » ou « mur_menthe », jamais un nombre ---------- */
  /* (5/12, après l'avis de Kiki : « un tout petit peu trop coloré, trop flashy », le cycliste est réaliste) : des tons plus naturels ;
     une seule touche vive par maison, la folie est dans les formes, pas dans la saturation. */
  const PAL_HEX = {
    // le sol et la nature
    herbe: 0x5A9A46, herbe2: 0x6FAE52, pre: 0x98B45C, prairie: 0xAEC264, terre: 0xC07848, sable: 0xF4D58A, sable2: 0xE8C070,
    route: 0x8E8EA6, route2: 0x7E7E96, ligne: 0xF2CC48, ligne_blanche: 0xF4F2EA, trottoir: 0xD6D2E2, bordure: 0xB8B4C8, gravier: 0x9C94A8,
    roche: 0x7A7290, roche2: 0x9C94A8, roche3: 0x5E5874, falaise: 0x8A6E9C, falaise2: 0x6E5888, neige: 0xF6FAFF, mousse: 0x6E9E3A,
    tronc: 0x8A5A3C, tronc2: 0xA8744E, tronc_clair: 0xE8DCC0, tronc_gris: 0x7A6E62, olive: 0x8A9A6A, olive2: 0xA2B07E, corne: 0xEDE4D0, cuivre: 0xC89048, mur_bois: 0xD2A272, bouleau: 0xF4F0E4, bouleau_tache: 0x2A2830,
    feuille: 0x58963E, feuille2: 0x7DB451, feuille3: 0x427A3A, pin: 0x3A7458, pin2: 0x4A8C64, sapin: 0x2E6452, sapin2: 0x3C7A5E,
    automne: 0xE07A36, automne2: 0xC8502E, automne3: 0xEDB04A, saule: 0x9CBF62, palme: 0x5EA24A, palme2: 0x468E40,
    pomme: 0xE8402E, fleur_j: 0xF2CC48, fleur_r: 0xE84A5E, fleur_m: 0xD86AE8, fleur_b: 0xF8F4F0, tournesol: 0xFFC21E, coeur_t: 0x6A3A1E,
    foin: 0xF2C45A, foin2: 0xD8A040, eau: 0x2A6EB8, eau2: 0x5AAAD8, ecume: 0xF6FAFF, roseau: 0x7EA24A, roseau2: 0xA8783E,
    // les maisons (des façades franches, des toits qui se voient de loin)
    mur_creme: 0xF4EAD6, mur_jaune: 0xEBC98A, mur_saumon: 0xE3A48E, mur_menthe: 0xB3D6C2, mur_ciel: 0xB4CCD8, mur_lilas: 0xC9BCD8, mur_rose: 0xE8BFC2,
    mur_brique: 0xC0674E, mur_pierre: 0xDCD0BC, colombage: 0x4A3A4E, tuile: 0xC65A3E, tuile2: 0xA84A36, ardoise: 0x4A5070, zinc: 0x98A4B4,
    toit_vert: 0x4E8466, toit_bleu: 0x4A6E96, toit_jaune: 0xD3A54C, volet: 0x2E8FA0, volet2: 0x6A9A4A, volet3: 0xE0B33C, volet4: 0xC9503C,
    vitre: 0x34406E, vitre_jour: 0x8CC0DA, cadre: 0xF4EEE2, porte: 0x2E8FA0, porte2: 0xC9503C, bois: 0xB8783E, bois2: 0x8A5A3C,
    fer: 0x2A2A3A, metal: 0xB8C0D0, store_r: 0xD8504E, store_b: 0xF4EEE2, store_v: 0x4E8C66, store_bl: 0x4A70A8,
    pain: 0xE8A040, pain2: 0xC8782E, enseigne: 0xFFF6E6, roue: 0x2A2A3A, rayon: 0xD8DCE8,
    // la côte et la vie
    phare_r: 0xD24A3A, phare_b: 0xFFF6E6, coque: 0xC9503C, coque2: 0x3A6CB8, coque3: 0xE6BE4A, voile: 0xFFF6E6,
    vache: 0xF6EFE4, vache_t: 0x2A2830, vache_r: 0x9A4A2E, museau: 0xE8A8A8, mouton: 0xFFFBF0, mouton_t: 0x3A3440, chien: 0xC8783E, chien2: 0xF6ECDA, chien3: 0x7A4A2C, chat_r: 0xD88A44, chat_y: 0xE8D040,
    canard: 0xBDB6AA, canard_a: 0x9C9488, canard_p: 0x8E5C46, canard_t: 0x2E8A5A, bec: 0xFF9A2E, mouette: 0xF8FAFF, mouette_a: 0x8C9CB4,
    noir: 0x22202C, blanc: 0xFAFAF6, rouge: 0xD24A3A, jaune: 0xF0C84A, bleu: 0x3A6CB8, turquoise: 0x2EA8B8, vert: 0x3E8C62, orange: 0xE8863A, rose: 0xE88AAE, violet: 0x8A6AC8,
  };
  const PAL = {}; for (const k in PAL_HEX) PAL[k] = hex(PAL_HEX[k]);
  const coul = c => typeof c === "string" ? (PAL[c] || (console.warn("couleur inconnue : " + c), [1, 0, 1])) : Array.isArray(c) ? c : hex(c);

  /* ---------- le style : ciel, brume, lumière, étalonnage, encre, effets ---------- */
  const S = {
    ciel: [0x3FB4CF, 0xDCF1EE], soleil: 0xFFF4D8, lueur: .22, disque: .9,
    brume: 0xC8E6E4, densite: .0010, basse: [0xE4FAF4, 2.5, .15, .3], amb: [0x9FD8E8, 0x3A4A6A], ombre: 0x3A3E70,
    etal: { gain: [1, 1, 1], lift: [0, 0, .01], sat: 1.04, vig: .2, contraste: 1.05 },
    eau: { prof: 0x1A6FD8, clair: 0x52BDF2 },
    encre: { coul: 0x16131F, seuil: [.018, .05], bord: [.06, .16], loin: [180, 700], loinArete: [35, 110], force: 1, ep: 2 },
    effets: { trame: 0, vitesse: 0, decalage: 0 },   // (6/12, Kiki : « flou, bavé, tout clignote ») éteints : la trame faisait des moirés, les traits de vitesse changeaient 14 fois par seconde, le décalage des couleurs bavait
  };
  // le soleil de 8 h : à l'est (+x), un peu au sud (+z), bas (11°) ; le nord est vers −z
  let SOL = new THREE.Vector3();
  function soleil(azimutDeg = 22, hauteurDeg = 24) { const a = azimutDeg * Math.PI / 180, e = hauteurDeg * Math.PI / 180; SOL.set(Math.cos(e) * Math.cos(a), Math.sin(e), Math.cos(e) * Math.sin(a)).normalize(); return SOL; }
  soleil();
  const C = { sun: hex(S.soleil), omb: hex(S.ombre), ciel: hex(S.ciel[1]) };

  /* La lumière cuite : deux tons nets. d = le soleil sur la face, h = la face tournée vers le ciel, ao = l'occlusion (le bas des choses). */
  function cuire(base, nx, ny, nz, ao) {
    const d = Math.max(0, nx * SOL.x + ny * SOL.y + nz * SOL.z), h = ny * .5 + .5, t = sst(.13, .19, d) * sst(.72, .78, ao), o = [0, 0, 0];
    // (6/12, Kiki : « plus de belle lumière ») l'ombre garde la couleur de l'objet, bleutée par le ciel et plus saturée (avant : un gris violacé) ; le soleil est plus chaud
    const lb = .2126 * base[0] + .7152 * base[1] + .0722 * base[2], TO = [.9, .95, 1.1];
    for (let k = 0; k < 3; k++) {
      const sat = lb + (base[k] - lb) * 1.22;
      const ombre = mix(sat * .64 * TO[k], C.omb[k], .12) * (.9 + .12 * h), lumi = base[k] * mix(1, C.sun[k], .7) * 1.1;
      o[k] = Math.max(0, Math.min(1.2, mix(ombre, lumi, t) + C.ciel[k] * .06 * Math.max(0, ny)));
    }
    return o;
  }

  /* ---------- l'atelier : sacs de triangles en vrac, rangés par tuile ---------- */
  const TUILE = 128;
  let sacs = new Map(), NB_TRI = 0, NB_OBJ = 0;
  function sac(x, z) { const k = Math.floor(x / TUILE) + "," + Math.floor(z / TUILE); let s = sacs.get(k); if (!s) sacs.set(k, s = { p: [], c: [], e: [] }); return s; }
  /* L'encre au cas par cas (5/12, après l'avis de Kiki : « les traits noirs absorbent tout » sur le vélo) : chaque triangle porte un poids d'encre,
     écrit dans l'alpha de l'image du monde ; la passe d'image n'encre un pixel qu'à proportion de ce poids. 1 = contour franc (maisons, arbres,
     rochers), 0 = jamais (ciel, collines lointaines), entre les deux pour ce qui est fin : un trait plus épais que l'objet le noierait. */
  const FINS = { fer: .25, rayon: .15, metal: .35, roseau: .3, roseau2: .3, roue: .45, cadre: .7, store_r: .6, store_b: .6, store_v: .6, store_bl: .6 };
  const encreDe = (col, e) => e != null ? e : typeof col === "string" && FINS[col] != null ? FINS[col] : 1;
  function face(A, B, Cc, col, ao = 1, plein = false, encre) {   // A, B, C dans le sens direct vu de dehors ; plein = couleur sans lumière
    const base = coul(col);
    const ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2], vx = Cc[0] - A[0], vy = Cc[1] - A[1], vz = Cc[2] - A[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const n = Math.hypot(nx, ny, nz) || 1; nx /= n; ny /= n; nz /= n;
    const c = plein ? base : cuire(base, nx, ny, nz, ao), s = sac((A[0] + B[0] + Cc[0]) / 3, (A[2] + B[2] + Cc[2]) / 3);
    const en = encreDe(col, encre); s.p.push(...A, ...B, ...Cc); s.c.push(...c, ...c, ...c); s.e.push(en, en, en); NB_TRI++;
  }
  const quad = (A, B, Cc, D, col, ao, plein, encre) => { face(A, B, Cc, col, ao, plein, encre); face(A, Cc, D, col, ao, plein, encre); };

  /* Un modèle = des pièces [géométrie three, couleur, ao, tache, plein, encre] dans son repère (le sol en y = 0, l'avant vers +z). */
  function modele(pieces) {
    const L = []; let hmax = 0;
    for (const pc of pieces) { if (!pc) continue; const [g, col, ao = 1, tache = 0, plein = false, encre] = pc; const geo = g.index ? g.toNonIndexed() : g; const a = geo.attributes.position.array;
      for (let i = 1; i < a.length; i += 3) hmax = Math.max(hmax, a[i]); L.push({ a: Float32Array.from(a), col, ao, tache, plein, encre: encreDe(col, encre) }); }
    return { pieces: L, h: hmax };
  }
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3();
  function poser(mod, x, y, z, rot = 0, ech = 1, o = {}) {   // o : { sx, sy, sz, penche (radians, autour de x), teinte, encre (multiplie le poids d'encre) }
    NB_OBJ++;
    _m.compose(_v.set(x, y, z), _q.setFromEuler(_e.set(o.penche || 0, rot, o.roule || 0, "YXZ")), _s.set(ech * (o.sx || 1), ech * (o.sy || 1), ech * (o.sz || 1)));
    const e = _m.elements, aoH = mod.h * .4, teinte = o.teinte || 1;
    for (const pc of mod.pieces) {
      const a = pc.a, base = mulc(coul(pc.col), teinte), b2 = pc.tache ? coul(pc.tache) : null, en = pc.encre * (o.encre == null ? 1 : o.encre);
      for (let i = 0; i < a.length; i += 9) {
        const P = [];
        for (let j = 0; j < 9; j += 3) { const px = a[i + j], py = a[i + j + 1], pz = a[i + j + 2];
          P.push([e[0] * px + e[4] * py + e[8] * pz + e[12], e[1] * px + e[5] * py + e[9] * pz + e[13], e[2] * px + e[6] * py + e[10] * pz + e[14], py]); }
        const bc = b2 && h2(i, NB_OBJ) < .45 ? b2 : base;
        const ux = P[1][0] - P[0][0], uy = P[1][1] - P[0][1], uz = P[1][2] - P[0][2], vx = P[2][0] - P[0][0], vy = P[2][1] - P[0][1], vz = P[2][2] - P[0][2];
        let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const n = Math.hypot(nx, ny, nz) || 1; nx /= n; ny /= n; nz /= n;
        const s = sac(P[0][0], P[0][2]);
        const yM = (P[0][3] + P[1][3] + P[2][3]) / 3, ao = pc.ao < 1 ? mix(pc.ao, 1, sst(0, aoH, yM)) : 1;
        const c = pc.plein ? bc : cuire(bc, nx, ny, nz, ao);
        for (const q of P) { s.p.push(q[0], q[1], q[2]); s.c.push(c[0], c[1], c[2]); s.e.push(en); }
        NB_TRI++;
      }
    }
  }
  /* Les pièces de base, dans le repère du modèle. */
  const G = {
    boite: (w, h, d, x = 0, y = 0, z = 0, ry = 0) => new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0).rotateY(ry).translate(x, y, z),
    cyl: (r1, r2, h, n = 8, y = 0, x = 0, z = 0) => new THREE.CylinderGeometry(r2, r1, h, n, 1).translate(x, y + h / 2, z),
    cone: (r, h, n = 8, y = 0, x = 0, z = 0) => new THREE.ConeGeometry(r, h, n, 1).translate(x, y + h / 2, z),
    boule: (r, y = 0, sx = 1, sy = 1, sz = 1, dx = 0, dz = 0, det = 1) => new THREE.IcosahedronGeometry(r, det).scale(sx, sy, sz).translate(dx, y, dz),
    entre: (A, B, r1, r2, n = 6) => {   // un cylindre d'un point à l'autre (une branche, un tube de vélo)
      const d = new THREE.Vector3(B[0] - A[0], B[1] - A[1], B[2] - A[2]), L = d.length();
      const g = new THREE.CylinderGeometry(r2, r1, L, n, 1).translate(0, L / 2, 0);
      g.applyMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()))); return g.translate(A[0], A[1], A[2]); },
    fuseau: (r, h, y = 0, n = 7) => { const pts = []; for (let k = 0; k <= 8; k++) { const t = k / 8; pts.push(new THREE.Vector2(r * Math.pow(Math.sin(Math.PI * Math.min(.98, t * .92 + .04)), .75) * (1 - .25 * t), y + h * t)); }
      pts.push(new THREE.Vector2(0.001, y + h * 1.02)); return new THREE.LatheGeometry(pts, n); },
    tour: (pts, n = 8) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), n),   // un profil [r, y] qu'on fait tourner
    anneau: (R, r, x, y, z, ry = 0, n = 14) => new THREE.TorusGeometry(R, r, 4, n).rotateY(ry).translate(x, y, z),
    /* un prisme dont la section (dans le plan x, y) est extrudée le long de z, de z0 à z1 : toits, ailes, enseignes en forme */
    prisme: (pts, z0, z1) => { const g = new THREE.BufferGeometry(), P = [], n = pts.length;
      const tri = (a, b, c) => P.push(...a, ...b, ...c);
      for (let i = 1; i < n - 1; i++) { tri([pts[0][0], pts[0][1], z1], [pts[i][0], pts[i][1], z1], [pts[i + 1][0], pts[i + 1][1], z1]); tri([pts[0][0], pts[0][1], z0], [pts[i + 1][0], pts[i + 1][1], z0], [pts[i][0], pts[i][1], z0]); }
      for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n];
        tri([a[0], a[1], z0], [b[0], b[1], z0], [b[0], b[1], z1]); tri([a[0], a[1], z0], [b[0], b[1], z1], [a[0], a[1], z1]); }
      g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); return g; },
    // pour tourner / déplacer une pièce déjà faite
    tourner: (g, ry) => g.rotateY(ry), deplacer: (g, x, y, z) => g.translate(x, y, z),
  };
  // le sens des triangles d'un prisme dépend du sens de la section : on le remet dans le bon sens (normales vers dehors) d'après le centre
  function dehors(g) { const a = g.attributes.position.array; let cx = 0, cy = 0, cz = 0; const n = a.length / 3; for (let i = 0; i < a.length; i += 3) { cx += a[i]; cy += a[i + 1]; cz += a[i + 2]; } cx /= n; cy /= n; cz /= n;
    for (let i = 0; i < a.length; i += 9) { const ux = a[i + 3] - a[i], uy = a[i + 4] - a[i + 1], uz = a[i + 5] - a[i + 2], vx = a[i + 6] - a[i], vy = a[i + 7] - a[i + 1], vz = a[i + 8] - a[i + 2];
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, mx = (a[i] + a[i + 3] + a[i + 6]) / 3 - cx, my = (a[i + 1] + a[i + 4] + a[i + 7]) / 3 - cy, mz = (a[i + 2] + a[i + 5] + a[i + 8]) / 3 - cz;
      if (nx * mx + ny * my + nz * mz < 0) for (let k = 0; k < 3; k++) { const t = a[i + 3 + k]; a[i + 3 + k] = a[i + 6 + k]; a[i + 6 + k] = t; } }
    return g; }

  /* ---------- les matériaux du monde : la couleur cuite + la brume par sommet (le pixel ne fait que lire) ---------- */
  /* (6/12, étape A du plan beauté) les ombres portées : le soleil ne bouge pas pendant une partie, donc l'ombre de tout le parcours
     est calculée UNE fois au chargement (rendu.cuireOmbres : une image de profondeur vue du soleil) ; chaque pixel du monde n'y fait
     que cinq lectures. Les uniformes sont partagés par tous les maillages du monde (MAT). */
  const OMBRE = { uOT: { value: null }, uOM: { value: new THREE.Matrix4() }, uOn: { value: 0 }, uOP: { value: .3 }, uOTx: { value: new THREE.Vector2(1, 1) },
    uTO: { value: new THREE.Vector3(.6, .63, .78) } };
  function materiauMonde(densite = S.densite, ombres = false) {
    const b = S.basse, O = ombres ? OMBRE : { uOT: { value: null }, uOM: { value: new THREE.Matrix4() }, uOn: { value: 0 }, uOP: { value: 0 }, uOTx: { value: new THREE.Vector2(1, 1) }, uTO: { value: new THREE.Vector3(1, 1, 1) } };
    return new THREE.ShaderMaterial({
      extensions: { derivatives: true },
      uniforms: Object.assign({ uSol: { value: SOL }, uBrume: { value: v3(hex(S.brume)) }, uLueur: { value: v3(C.sun) }, uK: { value: S.lueur }, uD: { value: densite },
        uBasse: { value: v3(hex(b[0])) }, uBH: { value: b[1] }, uBK: { value: b[2] }, uBF: { value: b[3] } }, O),
      vertexShader: `attribute vec3 teinte; attribute float encre; uniform vec3 uSol, uBrume, uLueur; uniform float uK, uD, uBH, uBK, uBF;
        varying vec3 vT, vB, vW; varying float vF, vBa, vE;
        void main() { vec4 w = modelMatrix * vec4(position, 1.); vec3 d = w.xyz - cameraPosition; float L = length(d);
          vF = 1. - exp(-L * uD);
          float s = max(dot(d / L, uSol), 0.), g = (pow(s, 5.) + .35 * pow(s, 2.)) * uK;   // l'air se dore du côté du soleil
          vB = mix(uBrume, uLueur, min(g, 1.));
          vBa = uBF * exp(-max(w.y - uBH, 0.) * uBK) * smoothstep(20., 300., L);
          vT = teinte; vE = encre; vW = w.xyz;
          gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `precision highp float; precision highp sampler2D;
        uniform sampler2D uOT; uniform mat4 uOM; uniform float uOn, uOP; uniform vec2 uOTx; uniform vec3 uTO, uSol, uBasse;
        varying vec3 vT, vB, vW; varying float vF, vBa, vE;
        float cache(vec2 u, float z) { return step(texture2D(uOT, u).x, z); }
        void main() { vec3 c = vT;
          if (uOn > .5) {
            vec3 n = normalize(cross(dFdx(vW), dFdy(vW))); if (dot(n, cameraPosition - vW) < 0.) n = -n;
            float k = smoothstep(.1, .19, dot(n, uSol));   // les faces déjà à l'ombre du soleil le sont dans leur couleur cuite
            if (k > 0.) {
              vec3 q = (uOM * vec4(vW + n * uOP, 1.)).xyz * .5 + .5;
              if (q.x > 0. && q.x < 1. && q.y > 0. && q.y < 1. && q.z < 1.) {
                // le bord interpolé entre les quatre points voisins de l'image (plus d'escalier de près), puis resserré : net comme une ombre de BD
                float z = q.z - .00015; vec2 t = q.xy / uOTx - .5, f = fract(t), u0 = (floor(t) + .5) * uOTx;
                float o = mix(mix(cache(u0, z), cache(u0 + vec2(uOTx.x, 0.), z), f.x), mix(cache(u0 + vec2(0., uOTx.y), z), cache(u0 + uOTx, z), f.x), f.y);
                o = smoothstep(.3, .7, o) * k;
                float l = dot(c, vec3(.2126, .7152, .0722)); c = mix(c, (l + (c - l) * 1.18) * uTO, o);
              }
            }
          }
          c = mix(c, vB, vF); c = mix(c, uBasse, min(vBa, .8));
          gl_FragColor = vec4(c, vE); }`,
    });
  }
  let MAT = null;
  /* Vide les sacs dans la scène : un maillage par tuile (le moteur ne dessine que les tuiles devant la caméra). */
  /* (6/12) finir et nappe existent aussi « en pas » (finirEnPas, nappeEnPas) : même résultat, mais ils rendent la main de temps en temps
     (pause(fraction) attendue) pour qu'une barre de chargement avance pendant les longs calculs (sur le vélo, ~10 s chacun) */
  const vider = gen => { let r; do r = gen.next(); while (!r.done); return r.value; };
  async function enPas(gen, pause) { let r; while (!(r = gen.next()).done) await pause(r.value); return r.value; }
  function finir(scene, o = {}) { return vider(finirG(scene, o)); }
  function finirEnPas(scene, o, pause) { return enPas(finirG(scene, o), pause); }
  function* finirG(scene, o = {}) {   // o.partager : sommets partagés (identiques au bit près : même place, même couleur), moins de sommets pour la carte graphique
    MAT = MAT || materiauMonde(S.densite, true); const tuiles = [], nS = sacs.size; let iS = 0;
    for (const [k, s] of sacs) { iS++; if (!s.p.length) continue; yield iS / nS;
      const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(s.p, 3)); g.setAttribute("teinte", new THREE.Float32BufferAttribute(s.c, 3)); g.setAttribute("encre", new THREE.Float32BufferAttribute(s.e, 1)); g.computeBoundingSphere();
      const gg = o.partager && THREE.BufferGeometryUtils ? THREE.BufferGeometryUtils.mergeVertices(g, 1e-5) : g; if (gg !== g) { gg.computeBoundingSphere(); g.dispose(); }
      const m = new THREE.Mesh(gg, MAT); m.userData.tuile = k; scene.add(m); tuiles.push(m); }
    const n = { triangles: NB_TRI, objets: NB_OBJ, tuiles }; sacs = new Map(); return n;
  }
  /* Un maillage à part (qui bouge : une éolienne, un bateau), même lumière cuite, même brume. */
  function maillage(mod) {
    const pos = [], col = [], enc = [];
    const ancien = sacs; sacs = new Map(); poser(mod, 0, 0, 0); for (const [, s] of sacs) { pos.push(...s.p); col.push(...s.c); enc.push(...s.e); } sacs = ancien;
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("teinte", new THREE.Float32BufferAttribute(col, 3)); g.setAttribute("encre", new THREE.Float32BufferAttribute(enc, 1)); g.computeBoundingSphere();
    MAT = MAT || materiauMonde(S.densite, true); const m = new THREE.Mesh(g, MAT); m.userData.bouge = true; return m;   // il bouge : il reçoit les ombres sans en faire
  }

  /* Une nappe de sol (grille) : une hauteur et une couleur par sommet, la lumière cuite au sommet. Les taches d'herbe y sont douces
     (la couleur glisse d'un sommet à l'autre) au lieu de marches d'escalier. hauteur(x, z) → y ; couleur(x, z) → [r, g, b]. */
  function nappe(...a) { return vider(nappeG(...a)); }
  function nappeEnPas(pause, ...a) { return enPas(nappeG(...a), pause); }
  function* nappeG(x0, z0, x1, z1, pas, hauteur = () => 0, couleur = () => PAL.herbe, garder = null, encre = .5) {   // garder(x, z) : false = pas de case ici (un trou)
    const nx = Math.ceil((x1 - x0) / pas), nz = Math.ceil((z1 - z0) / pas), pos = [], col = [], idx = [];
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { if (i === 0 && j) yield j / (nz + 1); const x = x0 + i * pas, z = z0 + j * pas, y = hauteur(x, z), e = pas * .5;
      const gx = (hauteur(x + e, z) - hauteur(x - e, z)) / (2 * e), gz = (hauteur(x, z + e) - hauteur(x, z - e)) / (2 * e), n = Math.hypot(gx, 1, gz);
      pos.push(x, y, z); col.push(...cuire(couleur(x, z), -gx / n, 1 / n, -gz / n, 1)); }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { if (garder && !garder(x0 + (i + .5) * pas, z0 + (j + .5) * pas)) continue; const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("teinte", new THREE.Float32BufferAttribute(col, 3)); g.setAttribute("encre", new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3).fill(encre), 1)); g.setIndex(idx); g.computeBoundingSphere();
    NB_TRI += nx * nz * 2; MAT = MAT || materiauMonde(S.densite, true); return new THREE.Mesh(g, MAT);
  }

  /* ---------- le ciel ---------- */
  function ciel() {
    const m = new THREE.Mesh(new THREE.SphereGeometry(5000, 24, 12), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false,
      uniforms: { uH: { value: v3(hex(S.ciel[0])) }, uB: { value: v3(hex(S.ciel[1])) }, uS: { value: v3(C.sun) }, uSol: { value: SOL }, uK: { value: S.lueur }, uBr: { value: v3(hex(S.brume)) }, uDisque: { value: S.disque } },
      vertexShader: `varying vec3 vD; void main() { vD = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.); gl_Position = p.xyww; }`,
      fragmentShader: `precision mediump float; uniform vec3 uH, uB, uS, uSol, uBr; uniform float uK, uDisque; varying vec3 vD;
        void main() { vec3 d = normalize(vD); float y = d.y; float t = smoothstep(.0, .55, y);
          vec3 c = mix(uB, uH, t); c = mix(c, uBr, smoothstep(.06, -.03, y));
          float s = max(dot(d, uSol), 0.);
          float r = .9996 - .00025 * (uDisque - 1.);
          c += uS * (pow(s, 8.) * .35 * uK + pow(s, 90.) * .4 * min(uK * 2., 1.) + smoothstep(r - .0003, r, s) * 1.2);
          gl_FragColor = vec4(c, 0.); }`,
    }));
    m.renderOrder = -1; m.frustumCulled = false; return m;
  }
  /* Des nuages plats, blancs, bleutés dessous ; et des couronnes de collines au loin. */
  function lointain(scene, o = {}) {
    const mat = materiauMonde(S.densite * .16);
    (o.couronnes || [[1300, 70, 0x5A9E86], [2400, 190, 0x7EB6A4], [4300, 380, 0xA8D2C8]]).forEach(([R, hautM, c], k) => {
      const pos = [], col = [], N = 240, base = hex(c);
      for (let i = 0; i <= N; i++) { const a = i / N * Math.PI * 2, x = Math.cos(a), z = Math.sin(a), crete = Math.pow(fbm(x * 1.7 + k * 5, z * 1.7 + k * 3.3, 4), 1.5) * 2.2;
        pos.push(x * R, 30 + hautM * crete, z * R, x * R, -80, z * R); col.push(...base, ...base); }
      const idx = []; for (let i = 0; i < N; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); }
      const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("teinte", new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx);
      const m = new THREE.Mesh(g, mat); m.frustumCulled = false; scene.add(m); });
    const nuages = [], base = hex(0xFBF8F0), dessous = hex(0xA8D4EE);
    for (let k = 0; k < 14; k++) { const a = rnd() * 6.283, R = 2400 + rnd() * 1600, y = 650 + rnd() * 450;
      for (let b = 0; b < 4; b++) { const g = new THREE.IcosahedronGeometry(1, 1); const p = g.attributes.position.array, sx = 150 + rnd() * 200, sy = 20 + rnd() * 16, sz = 70 + rnd() * 60, dx = (b - 1.5) * sx * .6;
        for (let i = 0; i < p.length; i += 3) { const yy = p[i + 1]; nuages.push(Math.cos(a) * R + p[i] * sx + dx * -Math.sin(a), y + yy * sy, Math.sin(a) * R + p[i + 2] * sz + dx * Math.cos(a), ...mixc(dessous, base, sst(-.6, .6, yy))); } } }
    const pos = [], col = []; for (let i = 0; i < nuages.length; i += 6) { pos.push(nuages[i], nuages[i + 1], nuages[i + 2]); col.push(nuages[i + 3], nuages[i + 4], nuages[i + 5]); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("teinte", new THREE.Float32BufferAttribute(col, 3));
    const m = new THREE.Mesh(g, materiauMonde(S.densite * .05)); m.frustumCulled = false; scene.add(m); NUAGES.push(m);
  }
  const NUAGES = [];

  /* ---------- l'eau (refaite le 5/12 après l'avis de Kiki : plus de carrés ni de tirets blancs) : le ciel qui s'y reflète en dégradé
     doux, des rides arrondies et allongées qui dérivent avec le courant (bruit lissé, sans sinus pour la Mali), le soleil en reflets
     ronds, et l'écume seulement contre les berges (bord = false : sans écume, pour une eau qui continue hors du plan) ---------- */
  const EAUX = [];
  function eau(x, y, z, w, d, courant = [0, -1], bord = true) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
      uniforms: { uSol: { value: SOL }, uT: { value: 0 }, uP: { value: v3(hex(S.eau.prof)) }, uL: { value: v3(hex(S.eau.clair)) }, uS: { value: v3(C.sun) }, uBr: { value: v3(hex(S.brume)) }, uD: { value: S.densite },
        uCiel: { value: v3(hex(S.ciel[1])) }, uCou: { value: new THREE.Vector2(courant[0], courant[1]) }, uDim: { value: new THREE.Vector3(w, d, bord ? Math.min(w, d) * (typeof bord === "number" ? bord : .38) : 0) } },
      vertexShader: `varying vec3 vW; varying vec2 vU; void main() { vU = uv; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `precision highp float; uniform vec3 uSol, uP, uL, uS, uBr, uCiel, uDim; uniform float uT, uD; uniform vec2 uCou; varying vec3 vW; varying vec2 vU;
        float h21(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
        float bruit(vec2 p) { vec2 i = floor(p), f = fract(p), u = f * f * (3. - 2. * f);
          return mix(mix(h21(i), h21(i + vec2(1., 0.)), u.x), mix(h21(i + vec2(0., 1.)), h21(i + vec2(1., 1.)), u.x), u.y); }
        void main() { vec3 d = vW - cameraPosition; float L = length(d); d /= L;
          vec2 a = normalize(uCou + 1e-5), b = vec2(-a.y, a.x);
          vec2 q = vec2(dot(vW.xz, b) * .32, dot(vW.xz, a) * .9 - uT * .55);   // les rides : allongées en travers du courant
          float n = bruit(q) * .65 + bruit(q * 2.1 + vec2(3.7, uT * .4)) * .35, pres = smoothstep(320., 25., L), lisse = .025 + L * .0007;
          float fr = pow(1. - max(-d.y, 0.), 3.) + (n - .5) * .35 * pres;   // le ciel qui s'y reflète, troublé par les rides
          vec3 c = mix(uP, mix(uL, uCiel, .35), smoothstep(.05, .95, fr));
          c = mix(c, uL * 1.06, smoothstep(.66 - lisse, .66 + lisse, n) * .45 * pres);   // le dos clair des rides
          c = mix(c, uP * .9, smoothstep(.3 + lisse, .3 - lisse, n) * .35 * pres);    // le creux, un peu plus sombre
          vec3 r = reflect(d, vec3(0., 1., 0.)); float s = pow(max(dot(r, uSol), 0.), 6.);
          c = mix(c, uS * 1.12, smoothstep(.5, .55, s) * smoothstep(.72 - lisse, .72 + lisse, n));   // le soleil en reflets ronds
          if (uDim.z > .5) {   // un plan d'eau aux bords arrondis (rectangle aux coins ronds, bord qui ondule), l'écume fine contre la rive
            vec2 p = (vU - .5) * uDim.xy, k = abs(p) - (uDim.xy * .5 - uDim.z); float rr = uDim.z;
            float sd = length(max(k, 0.)) + min(max(k.x, k.y), 0.) - rr + (bruit(vW.xz * .45) - .5) * .7;
            if (sd > 0.) discard;
            float e = -sd, m2 = .1 + bruit(vec2((p.x + p.y) * 1.3, uT * .7)) * .22;
            c = mix(c, uP * .82, smoothstep(m2 + .9, m2 + .05, e) * .35);
            c = mix(c, vec3(.92, .96, 1.), smoothstep(m2, m2 - .06, e) * .85); }
          c = mix(c, mix(uBr, uS, pow(max(dot(d, uSol), 0.), 5.) * .8), 1. - exp(-L * uD * .8));
          gl_FragColor = vec4(c, .5); }`,
    }));
    m.scale.set(w, 1, d); m.position.set(x, y, z); m.frustumCulled = false; EAUX.push(m); return m;
  }

  /* ---------- le rendu : le monde dans une cible (couleur + profondeur), puis la passe d'image ---------- */
  function rendu(o = {}) {
    const H_MONDE = o.hMonde || 1080;
    // (6/12) la netteté d'abord : o.ss = sur-échantillonnage (2 : le monde dessiné deux fois plus fin puis réduit, le plus net) ; o.aa = lissage FXAA des bords (oui par défaut)
    const SS = o.ss >= 1.9 ? 2 : 1, AA = o.aa !== false;
    const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: "high-performance" });
    renderer.debug.checkShaderErrors = false;
    // (6/12) o.ecranMonde : l'écran a la finesse du monde (l'encre et l'étalonnage ne sont plus calculés sur les 2 millions de pixels de l'écran du vélo, le navigateur agrandit l'image)
    const DPR = o.ecranMonde ? Math.min(H_MONDE, 1080) / Math.max(1, innerHeight) : Math.min(window.devicePixelRatio || 1, 1080 / Math.max(1, Math.min(innerWidth, innerHeight)) * 1.0001, 2);
    renderer.setPixelRatio(DPR); renderer.setSize(innerWidth, innerHeight);
    (o.parent || document.body).appendChild(renderer.domElement);
    const camera = new THREE.PerspectiveCamera(o.champ || 52, innerWidth / innerHeight, o.pres || .3, 6500);
    const scene = new THREE.Scene();
    const rt = new THREE.WebGLRenderTarget(16, 16, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: true, stencilBuffer: false });
    rt.depthTexture = new THREE.DepthTexture(); rt.depthTexture.type = THREE.UnsignedIntType;
    const rt2 = new THREE.WebGLRenderTarget(16, 16, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, stencilBuffer: false });
    function taille() { renderer.setSize(innerWidth, innerHeight);
      const h = Math.min(H_MONDE, Math.round(innerHeight * DPR)) * SS, w = Math.round(h * innerWidth / innerHeight);
      rt.setSize(w, h); rt2.setSize(w, h); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }
    addEventListener("resize", taille); taille();
    const E = S.encre, F = Object.assign({}, S.effets, o.effets || {});
    const passe = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
      depthTest: false, depthWrite: false,
      uniforms: { t: { value: rt.texture }, tD: { value: rt.depthTexture }, uInk: { value: v3(hex(E.coul)) },
        uSeuil: { value: new THREE.Vector2(...E.seuil) }, uBord: { value: new THREE.Vector2(...E.bord) }, uLoin: { value: new THREE.Vector2(...E.loin) }, uLoinA: { value: new THREE.Vector2(...E.loinArete) },
        uForce: { value: E.force }, uEp: { value: E.ep }, uNF: { value: new THREE.Vector2(camera.near, camera.far) },
        uPop: { value: new THREE.Vector3(F.trame, F.vitesse, F.decalage) }, uVit: { value: 0 }, uTemps: { value: 0 },
        uG: { value: v3(S.etal.gain) }, uL: { value: v3(S.etal.lift) }, uSat: { value: S.etal.sat }, uV: { value: S.etal.vig }, uK: { value: S.etal.contraste }, uR: { value: new THREE.Vector2(1, 1) }, uEcH: { value: 1080 } },
      vertexShader: `varying vec2 vU; void main() { vU = uv; gl_Position = vec4(position.xy, 0., 1.); }`,
      fragmentShader: `precision highp float; precision highp sampler2D; uniform sampler2D t, tD; uniform vec3 uG, uL, uInk, uPop; uniform float uSat, uV, uK, uForce, uEp, uVit, uTemps, uEcH; uniform vec2 uR, uSeuil, uLoin, uNF, uBord, uLoinA; varying vec2 vU;
        float h21(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
        // (6/12) « precision highp sampler2D » : sans elle, la carte du vélo (Mali) lit la profondeur en demi-précision : stries dans l'herbe, points sur les bas-côtés, contours qui changent en roulant
        float w(vec2 u) { return (uNF.y - texture2D(tD, u).x * (uNF.y - uNF.x)) / (uNF.x * uNF.y); }   // 1/distance : droit sur un plan
        void main() { vec4 c4 = texture2D(t, vU); vec3 c = c4.rgb; vec2 q = vU - .5;
          if (uPop.z > .5) { vec2 o = q * dot(q, q) * .012; c.r = texture2D(t, vU + o).r; c.b = texture2D(t, vU - o).b; }   // le léger décalage des couleurs sur les bords
          // l'encre : les arêtes vives (dérivée seconde) s'effacent tôt, les contours (le bord d'une forme devant un fond plus loin) tard
          vec2 e = uEp / uR; float w0 = w(vU), wE = w(vU + vec2(e.x, 0.)), wW = w(vU - vec2(e.x, 0.)), wN = w(vU + vec2(0., e.y)), wS = w(vU - vec2(0., e.y));
          float iw = 1. / max(w0, 1e-6);
          float arete = (abs(wE + wW - 2. * w0) + abs(wN + wS - 2. * w0)) * iw;
          float bord = 1. - min(min(wE, wW), min(wN, wS)) * iw;
          float devant = max(max(wE, wW), max(wN, wS)) * iw - 1.;   // un voisin bien plus proche : ce pixel est le fond, le trait appartient à l'objet devant
          float a = max(smoothstep(uSeuil.x, uSeuil.y * 1.8, arete) * step(.75, c4.a) * (1. - smoothstep(uLoinA.x, uLoinA.y, iw)) * (1. - smoothstep(uBord.x, uBord.y, devant)), smoothstep(uBord.x, uBord.y, bord) * (1. - smoothstep(uLoin.x, uLoin.y, iw)));
          c = mix(c, uInk, a * uForce * c4.a);
          float l = dot(c, vec3(.2126, .7152, .0722)); c = mix(vec3(l), c, uSat);
          c = (c - .5) * uK + .5;
          c = c * uG + uL * (1. - c);
          if (uPop.x > .5) { float l2 = dot(c, vec3(.2126, .7152, .0722)); vec2 g = gl_FragCoord.xy / (5.5 * uEcH / 1080.);   // (6/12) la même taille de points à l'écran, quelle que soit la finesse de l'écran g = vec2(g.x + g.y, g.x - g.y) * .7071;   // la trame dans les ombres
            float rr = length(fract(g) - .5), rp = .52 * smoothstep(.46, .16, l2); c *= 1. - .2 * step(rr, rp); }
          if (uPop.y > .5) { vec2 v = vec2((vU.x - .5) * uR.x / uR.y, vU.y - .56); float ang = atan(v.y, v.x) * 36.; float sg = floor(ang * 1.7);   // les traits de vitesse (manga)
            float hh = h21(vec2(sg, floor(uTemps * 14.))), fin = abs(fract(ang * 1.7) - .5);
            float k = smoothstep(7.5, 11.5, uVit) * step(.9, hh) * smoothstep(.5, .95, length(v)) * smoothstep(.2, .05, fin);
            c = mix(c, vec3(1.), k * .55); }
          c *= 1. - uV * dot(q, q);
          gl_FragColor = vec4(c, 1.); }`,
    }));
    passe.frustumCulled = false; const ecran = new THREE.Scene(); ecran.add(passe); const camEcran = new THREE.Camera();
    // (6/12) la dernière passe : FXAA (les bords et les traits lissés, plus d'escaliers qui sautent d'un pixel à l'autre en roulant) ; avec ss = 2, la réduction suffit
    const lisse = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
      depthTest: false, depthWrite: false, uniforms: { t: { value: rt2.texture }, uR: { value: new THREE.Vector2(1, 1) }, uFx: { value: SS > 1 ? 0 : 1 } },
      vertexShader: `varying vec2 vU; void main() { vU = uv; gl_Position = vec4(position.xy, 0., 1.); }`,
      fragmentShader: `precision highp float; uniform sampler2D t; uniform vec2 uR; uniform float uFx; varying vec2 vU;
        float lu(vec3 c) { return dot(c, vec3(.299, .587, .114)); }
        void main() { vec4 cM = texture2D(t, vU); if (uFx < .5) { gl_FragColor = cM; return; }
          vec2 px = 1. / uR;
          float lNW = lu(texture2D(t, vU + vec2(-1., -1.) * px).rgb), lNE = lu(texture2D(t, vU + vec2(1., -1.) * px).rgb),
                lSW = lu(texture2D(t, vU + vec2(-1., 1.) * px).rgb), lSE = lu(texture2D(t, vU + vec2(1., 1.) * px).rgb), lM = lu(cM.rgb);
          float lMin = min(lM, min(min(lNW, lNE), min(lSW, lSE))), lMax = max(lM, max(max(lNW, lNE), max(lSW, lSE)));
          if (lMax - lMin < max(.0312, lMax * .125)) { gl_FragColor = cM; return; }
          vec2 d = vec2(-((lNW + lNE) - (lSW + lSE)), (lNW + lSW) - (lNE + lSE));
          float r = max((lNW + lNE + lSW + lSE) * .03125, 1. / 128.), m = 1. / (min(abs(d.x), abs(d.y)) + r);
          d = clamp(d * m, vec2(-8.), vec2(8.)) * px;
          vec3 a = .5 * (texture2D(t, vU + d * (1. / 3. - .5)).rgb + texture2D(t, vU + d * (2. / 3. - .5)).rgb);
          vec3 b = a * .5 + .25 * (texture2D(t, vU - d * .5).rgb + texture2D(t, vU + d * .5).rgb);
          float lb = lu(b); gl_FragColor = vec4((lb < lMin || lb > lMax) ? a : b, 1.); }`,
    }));
    lisse.frustumCulled = false; const ecran2 = new THREE.Scene(); ecran2.add(lisse); const FINIR = AA || SS > 1;
    renderer.autoClear = false;
    const etat = { triangles: 0 };
    /* (6/12) l'image des ombres, vue du soleil, sur tout le parcours : o.res = la finesse au sol (m), o.max = la plus grande image */
    function cuireOmbres(o = {}) {
      const res = o.res || .22, MAXT = Math.min(o.max || 4096, renderer.capabilities.maxTextureSize || 4096), porteurs = [];
      scene.traverse(m => { if (m.isMesh && MAT && m.material === MAT && !m.userData.bouge) porteurs.push(m); });
      if (!porteurs.length) return null;
      const box = new THREE.Box3(), b = new THREE.Box3();
      for (const m of porteurs) { m.updateMatrixWorld(); if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); box.union(b.copy(m.geometry.boundingBox).applyMatrix4(m.matrixWorld)); }
      if (o.bornes) { box.min.x = Math.max(box.min.x, o.bornes.x0); box.max.x = Math.min(box.max.x, o.bornes.x1); box.min.z = Math.max(box.min.z, o.bornes.z0); box.max.z = Math.min(box.max.z, o.bornes.z1); }   // seulement autour de la route : plus fin
      const ctr = box.getCenter(new THREE.Vector3()), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 10);
      cam.position.copy(ctr).addScaledVector(SOL, 4000); cam.up.set(0, 1, 0); cam.lookAt(ctr); cam.updateMatrixWorld();
      let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9; const v = new THREE.Vector3();
      for (let i = 0; i < 8; i++) { v.set(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z).applyMatrix4(cam.matrixWorldInverse);
        x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); z0 = Math.min(z0, v.z); z1 = Math.max(z1, v.z); }
      Object.assign(cam, { left: x0, right: x1, bottom: y0, top: y1, near: -z1 - 2, far: -z0 + 2 }); cam.updateProjectionMatrix();
      const el = Math.max(.12, SOL.y), W = Math.min(MAXT, Math.ceil((x1 - x0) / res)), H = Math.min(MAXT, Math.ceil((y1 - y0) / (res * el)));
      const rtO = new THREE.WebGLRenderTarget(W, H, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: true, stencilBuffer: false });
      rtO.depthTexture = new THREE.DepthTexture(W, H); rtO.depthTexture.type = THREE.UnsignedIntType;
      const vus = []; scene.traverse(m => { if (m === scene) return; vus.push([m, m.visible]); m.visible = !(m.isMesh || m.isPoints || m.isLine || m.isSprite) || porteurs.includes(m); });
      for (const m of porteurs) { let p = m; while (p) { p.visible = true; p = p.parent; } }
      const surcharge = scene.overrideMaterial; scene.overrideMaterial = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, colorWrite: false });
      renderer.setRenderTarget(rtO); renderer.clear(); renderer.render(scene, cam); renderer.setRenderTarget(null);
      scene.overrideMaterial.dispose(); scene.overrideMaterial = surcharge; for (const [m, vis] of vus) m.visible = vis;
      const tex = Math.max((x1 - x0) / W, (y1 - y0) / (H * el));   // la taille d'un point de l'image au sol, en mètres
      OMBRE.uOT.value = rtO.depthTexture; OMBRE.uOM.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); OMBRE.uOTx.value.set(1 / W, 1 / H);
      OMBRE.uOP.value = Math.max(.12, tex * 1.6); OMBRE.uOn.value = o.eteindre ? 0 : 1;
      return { largeur: W, hauteur: H, point_m: +tex.toFixed(3), porteurs: porteurs.length };
    }
    function dessiner(vitesse = 0, temps = 0) {
      for (const m of EAUX) m.material.uniforms.uT.value = temps;
      for (const m of NUAGES) m.rotation.y = temps * .0012;   // les nuages passent, lentement
      renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, camera); etat.triangles = renderer.info.render.triangles;
      const U = passe.material.uniforms; U.uR.value.set(rt.width, rt.height); U.uEp.value = E.ep * Math.max(1, rt.height / 1080); U.uEcH.value = renderer.domElement.height * 1080 / Math.max(1, Math.round(innerHeight * Math.min(window.devicePixelRatio || 1, 1080 / Math.max(1, Math.min(innerWidth, innerHeight)) * 1.0001, 2))); U.uVit.value = vitesse; U.uTemps.value = temps;
      if (FINIR) { renderer.setRenderTarget(rt2); renderer.clear(); renderer.render(ecran, camEcran);
        lisse.material.uniforms.uR.value.set(rt2.width, rt2.height); renderer.setRenderTarget(null); renderer.clear(); renderer.render(ecran2, camEcran); }
      else { renderer.setRenderTarget(null); renderer.clear(); renderer.render(ecran, camEcran); }
    }
    return { renderer, camera, scene, rt, passe, dessiner, cuireOmbres, ombres: OMBRE, etat, canvas: renderer.domElement };
  }

  /* ---------- le coureur : cel shading à trois valeurs, grand motif sur le maillot, contour épais ----------
     À appeler AVANT la création de l'équipage (le matériau partagé Coureur.MATERIAU est modifié une fois), puis contour(e) sur chaque équipage. */
  function coureurPop(o = {}) {
    const RC = Object.assign({ m1: "#1F2F78", m2: "#FFF6E0", m3: "#F6C343", contour: .024, poids: 1, tete: 1.2, mains: 1.3, encre: S.encre.coul, motif: 2 }, o);   // contour = la coque (0 : non) ; poids = l'encre de la passe ; tete, mains = l'agrandissement BD
    const sunL = Math.PI * .95 * (C.sun[0] + C.sun[1] + C.sun[2]) / 3;
    const U = { uSunL: { value: sunL }, uOmbre: { value: v3(mixc([.5, .5, .5], hex(S.ombre), .45)) }, uLit: { value: v3(mixc([1.06, 1.06, 1.06], C.sun, .45)) }, uMid: { value: v3(mixc([.9, .9, .9], C.sun, .3)) },
      uMotif: { value: RC.motif }, uPoids: { value: RC.poids }, uM1: { value: new THREE.Color(RC.m1) }, uM2: { value: new THREE.Color(RC.m2) }, uM3: { value: new THREE.Color(RC.m3) } };
    const patcher = U2 => sh => {
      Object.assign(sh.uniforms, U2);
      sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute float motif; varying float vMotif; varying vec3 vRest;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nvRest = position; vMotif = motif;");
      sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>
        uniform float uSunL, uMotif, uPoids; uniform vec3 uOmbre, uLit, uMid, uM1, uM2, uM3; varying float vMotif; varying vec3 vRest;
        vec4 motifDe(vec3 p) {   // le grand motif du maillot, dessiné dans la pose de repos (il suit le corps)
          if (uMotif < .5) return vec4(0.);
          if (uMotif < 1.5) { if (p.y > 1.245 && p.y < 1.37) return vec4(uM1, 1.); if (p.y > 1.2 && p.y < 1.222) return vec4(uM2, 1.); return vec4(0.); }
          float s = p.y + abs(p.x) * .9;   // un grand chevron, la pointe vers le bas, liseré clair
          if (s > 1.36) return vec4(uM1, 1.); if (s > 1.32) return vec4(uM2, 1.); return vec4(0.); }`)
        .replace("#include <color_fragment>", `#include <color_fragment>
          if (vMotif > .5) { vec4 m = motifDe(vRest); float ao = clamp(dot(vColor.rgb, vec3(1.)) / max(dot(uM3, vec3(1.)), .01), 0., 1.2); diffuseColor.rgb = mix(diffuseColor.rgb, m.rgb * ao, m.a); }`)
        .replace("vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;", `vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
          { float d = dot(vLightFront, vec3(.3333)) / uSunL; vec3 b = diffuseColor.rgb; outgoingLight = d < .16 ? b * uOmbre : d < .5 ? b * uMid : b * uLit; }`)
        .replace("#include <dithering_fragment>", "#include <dithering_fragment>\n  gl_FragColor.a = uPoids;");
    };
    Coureur.MATERIAU.onBeforeCompile = patcher(U);
    // (5/12) le même cel shading pour les pièces rigides (le vélo fait par le code : velo/jeu/velopop.js), chacune avec son poids d'encre
    const rigides = {};
    const materiauRigide = (poids = 1) => rigides[poids] || (rigides[poids] = (() => {
      const m = new THREE.MeshLambertMaterial({ vertexColors: true }); m.onBeforeCompile = patcher(Object.assign({}, U, { uPoids: { value: poids } }));
      m.customProgramCacheKey = () => "rigide" + poids; return m; })());
    const matContour = new THREE.ShaderMaterial({ side: THREE.BackSide, skinning: true, uniforms: { uW: { value: RC.contour }, uTete: { value: -1 }, uC: { value: v3(hex(RC.encre)) } },
      vertexShader: `#include <common>
        #include <skinning_pars_vertex>
        uniform float uW, uTete;
        void main() {
          #include <skinbase_vertex>
          #include <begin_vertex>
          float tete = dot(skinWeight, vec4(equal(skinIndex, vec4(uTete))));   // la part de la tête dans ce sommet : la coque s'y amincit (visage propre)
          transformed += normalize(normal) * uW * (1. - .65 * tete);
          #include <skinning_vertex>
          #include <project_vertex>
        }`,
      fragmentShader: `precision mediump float; uniform vec3 uC; void main() { gl_FragColor = vec4(uC, 1.); }` });
    return {
      RC, materiauRigide, U, matContour,
      lumiere(scene) {   // la lumière que lit le matériau Lambert du coureur
        scene.add(new THREE.HemisphereLight(new THREE.Color(...hex(S.amb[0])), new THREE.Color(...hex(S.amb[1])), .55 * 1.15));
        const l = new THREE.DirectionalLight(new THREE.Color(...C.sun), .95); l.position.copy(SOL).multiplyScalar(10); scene.add(l);
      },
      preparer(e) {   // après chargement : l'attribut « motif » partout (sinon WebGL refuse de dessiner), puis le contour encré
        e.groupe.traverse(n => { if (n.isMesh && n.geometry && !n.geometry.attributes.motif) n.geometry.setAttribute("motif", new THREE.BufferAttribute(new Float32Array(n.geometry.attributes.position.count), 1)); });
        if (!RC.contour) return;   // (5/12) plus de coque par défaut : la passe d'image fait un contour fin, au poids RC.poids
        const L = []; e.groupe.traverse(n => { if (n.isSkinnedMesh && n.name === "proche") L.push(n); });
        for (const n of L) { const c = new THREE.SkinnedMesh(n.geometry, matContour); c.bind(n.skeleton, n.bindMatrix); c.frustumCulled = false; c.name = "contour"; n.parent.add(c);
          const i = n.skeleton.bones.findIndex(b => b.name === "head"); if (i >= 0) matContour.uniforms.uTete.value = i; }
      },
      finir(e) {   // après chaque pose : la tête et les mains un peu plus grosses, comme en BD
        if (RC.tete !== 1 && e.os.head) e.os.head.scale.setScalar(RC.tete);
        if (RC.mains !== 1) for (const c of ["l", "r"]) if (e.os["hand_" + c]) e.os["hand_" + c].scale.setScalar(RC.mains);
      },
    };
  }

  /* ---------- une ombre au sol, nette (pour ce qui bouge : coureur, bêtes) ---------- */
  /* (6/12, étape A) l'ombre portée du coureur, dans le même sens et de la même teinte que les ombres du décor : une ellipse sous le vélo,
     et le corps allongé à l'opposé du soleil ; elle multiplie le sol (comme l'ombre cuite) et ne fonce pas un sol déjà à l'ombre. */
  function ombreCoureur(o = {}) {
    const H = o.haut || 1.55, lg = Math.min(6, H / Math.max(.15, Math.tan(Math.asin(SOL.y))));
    const sx = -SOL.x, sz = -SOL.z, n = Math.hypot(sx, sz) || 1;
    const U = Object.assign({ uDir: { value: new THREE.Vector2(0, 1) }, uS: { value: new THREE.Vector2(sx / n * lg, sz / n * lg) } }, OMBRE);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(16, 16).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: U,
      blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.DstColorFactor, blendDst: THREE.ZeroFactor,
      vertexShader: `varying vec2 vP; varying vec3 vW; void main() { vP = position.xz; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `precision highp float; precision highp sampler2D; uniform vec2 uDir, uS; uniform vec3 uTO; uniform sampler2D uOT; uniform mat4 uOM; uniform float uOn; varying vec2 vP; varying vec3 vW;
        void main() { vec2 r = uDir, q = vec2(-r.y, r.x);
          float a = length(vec2(dot(vP, r) / .95, dot(vP, q) / .3));                       // le vélo
          float t = clamp(dot(vP, uS) / dot(uS, uS), 0., 1.); vec2 c = vP - uS * t;
          float lv = abs(dot(normalize(uS), q)), wd = mix(.2, .36, lv) * (1. - .45 * t);   // le corps (plus large vu de côté), la tête au bout
          float b = length(c) / wd;
          float k = 1. - smoothstep(.85, 1., min(a, b));
          if (uOn > .5) { vec3 p = (uOM * vec4(vW, 1.)).xyz * .5 + .5; if (p.x > 0. && p.x < 1. && p.y > 0. && p.y < 1. && texture2D(uOT, p.xy).x < p.z - .0004) k = 0.; }
          gl_FragColor = vec4(mix(vec3(1.), uTO * .95, k), 1.); }` }));
    m.renderOrder = 2; m.frustumCulled = false;
    m.maj = (x, y, z, dx, dz) => { m.position.set(x, y + .03, z); const l = Math.hypot(dx, dz) || 1; U.uDir.value.set(dx / l, dz / l); };
    return m;
  }
  function ombreNette(l = 1.9, w = .62, a = .62) {
    return new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).scale(w, 1, l), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { uC: { value: v3(mulc(hex(S.ombre), .55)) }, uA: { value: a } },
      vertexShader: `varying vec2 vU; void main() { vU = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
      fragmentShader: `precision mediump float; uniform vec3 uC; uniform float uA; varying vec2 vU; void main() { gl_FragColor = vec4(uC, step(length(vU), .75) * uA); }` }));
  }

  return { S, PAL, PAL_HEX, coul, SOL: () => SOL, soleil, cuire, face, quad, modele, poser, G, dehors, finir, finirEnPas, maillage, nappe, nappeEnPas, materiauMonde, ciel, lointain, eau, rendu, coureurPop, ombreNette, ombreCoureur,
    h2, bruit, fbm, rnd, semer, sst, mix, hex, mixc, mulc, v3, stats: () => ({ triangles: NB_TRI, objets: NB_OBJ }) };
})();
