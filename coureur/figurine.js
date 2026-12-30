/* figurine.js : le coureur, fabriqué par le code, pièce par pièce (5/12).
   Kiki (5/12) : le corps réaliste aux habits peints sur la peau (col en pixels, gants en tache, chaussure = pied peint) n'allait
   pas avec la DA ; il veut un personnage « un peu plus cubique, plus jeu vidéo », sympa, bien animé, et surtout PERSONNALISABLE
   à l'infini, comme le vélo : yeux, coiffures, barbes, casques, lunettes, hauts, bas, chaussettes, chaussures, gants.
   Les pièces gag (viking, couronne, bonnet à pompon, cape, tutu, costume, chemise hawaïenne, bottes, chaussures de clown, gants de boxe, lunettes étoiles, nœud
   papillon, maillot de foot US) ont été retirées le 23/12 : faites trop vite. Seul le casque de football américain reste, refait. Les prochaines une par une :
   jolies, sous le poids limite (tests/poids.py), et montrées à Kiki avant.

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
  const noms = L => Object.fromEntries(Object.entries(L).filter(([, p]) => !p.reserve).map(([k, p]) => [k, p.nom]));   // reserve : la garde-robe du fantôme (fantomes.js)
  const PIECES = {
    peau: { nom: "Peau", couleurs: ["#F6D2B4", "#EDBB94", "#D49A6E", "#B47A50", "#8A5636", "#5E3A24"] },
    yeux: { nom: "Yeux", choix: noms(VISAGES.YEUX) },
    sourcils: { nom: "Sourcils", choix: noms(VISAGES.SOURCILS) },
    iris: { nom: "Couleur des yeux", couleurs: ["#3A2A1E", "#3A78C8", "#3E9A5A", "#8A5A2E", "#7A4AC8"] },
    bouche: { nom: "Bouche", choix: noms(VISAGES.BOUCHES) },
    nez: { nom: "Nez", choix: noms(VISAGES.NEZ) },
    oreilles: { nom: "Oreilles", choix: noms(VISAGES.OREILLES) },
    marques: { nom: "Petits détails", plusieurs: true, choix: noms(VISAGES.MARQUES), lieux: Object.fromEntries(Object.entries(VISAGES.MARQUES).map(([k, p]) => [k, p.lieu])) },
    coiffure: { nom: "Coiffure", choix: { rase: "Rasé", degrade: "Dégradé", courte: "Courte", meche: "Mèche", queue: "Queue de cheval", afro: "Afro", longue: "Carré", chignon: "Chignon" } },   // (lot 2e) l'identifiant « longue » est gardé (choix sur l'appareil) : c'est maintenant un carré
    cheveux: { nom: "Cheveux", couleurs: ["#2A1E18", "#6A4228", "#B87A3A", "#E8C060", "#C8442E", "#E8E4DC", "#3A7AE0", "#E85AA0"] },
    barbe: { nom: "Barbe", choix: noms(VISAGES.BARBES) },
    tete: { nom: "Sur la tête", choix: { route: CHAPEAUX.COIFFES.route.nom, aero: CHAPEAUX.COIFFES.aero.nom, foot: "Casque de foot US", ...noms(CHAPEAUX.COIFFES), aucun: "Rien" } },
    lunettes: { nom: "Lunettes", choix: { aucune: "Aucune", ...noms(CHAPEAUX.LUNETTES) } },
    haut: { nom: "Haut", choix: noms(HABITS.HAUTS) },
    motif: { nom: "Dessin", choix: noms(HABITS.MOTIFS) },
    bas: { nom: "Bas", choix: noms(HABITS.BAS) },
    chaussettes: { nom: "Chaussettes", choix: noms(HABITS.CHAUSSETTES) },
    chaussures: { nom: "Chaussures", choix: noms(HABITS.CHAUSSURES) },
    gants: { nom: "Gants", choix: noms(HABITS.GANTS) },
    extras: { nom: "Petits plus", plusieurs: true, choix: noms(HABITS.PLUS), lieux: Object.fromEntries(Object.entries(HABITS.PLUS).map(([k, p]) => [k, p.lieu])) },
  };
  const COULEURS = ["#E8483C", "#F2C230", "#2FA8B8", "#3A63C8", "#1E2B48", "#2B9A5E", "#E9579B", "#8A5CD0", "#F2F0E8", "#1C1C22", "#F08A2C", "#7FD34E"];
  const FICHE_DEFAUT = { peau: "#EDBB94", yeux: "fatigues", sourcils: "leve", iris: "#3A2A1E", bouche: "travers", nez: "rond", oreilles: "normales", marques: [], coiffure: "courte", cheveux: "#6A4228", barbe: "aucune",
    tete: "route", tete_couleur: "#F2F0E8", lunettes: "aucune", haut: "maillot", motif: "uni", couleurs: ["#E8483C", "#F2F0E8", "#1C1C22"], numero: 23,
    bas: "cuissard", bas_couleurs: ["#1C1C22", "#E8483C"], chaussettes: "basses", chaussettes_couleur: "#F2F0E8", chaussures: "velo", chaussures_couleur: "#F2F0E8",
    gants: "mitaines", gants_couleur: "#1C1C22", extras: [], dos_couleur: null, cou_couleur: null };

  /* ---------- les formes ---------- */
  // un pavé arrondi (le volume de base : « cubique » mais jamais une arête vive), centré sur 0
  function pave(sx, sy, sz, r = .02, seg = 3) {
    if (r < .008) seg = 1;   // un arrondi de quelques millimètres ne se voit pas : douze triangles au lieu de cent huit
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
  // une petite pièce posée sur une surface (z = dehors) : la moitié enfoncée n'est pas gardée
  const dehors = (g, z0 = 0) => { g = g.index ? g.toNonIndexed() : g; const a = g.attributes.position.array, garde = []; for (let i = 0; i < a.length; i += 9) if (Math.max(a[i + 2], a[i + 5], a[i + 8]) > z0) garde.push(...a.subarray(i, i + 9));
    const h = new THREE.BufferGeometry(); h.setAttribute("position", new THREE.Float32BufferAttribute(garde, 3)); return h; };
  // une boule bien ronde à la lumière (un pompon)
  const sphere = (r, n = 10, m = 7) => { const g = new THREE.SphereGeometry(r, n, m).toNonIndexed(); g.userData.normales = Array.from(g.attributes.normal.array); return g; };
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
  /* bouts : true, un bout court et plat ; 2, un bout en boule : deux tubes bout à bout y tournent l'un sur l'autre (genou, coude) sans faire d'angle */
  let FINE = 1;   // 2 : deux fois plus de côtés, au vestiaire (tailler)
  /* doux(anneaux) : au vestiaire, une courbe passe par les anneaux au lieu de segments droits (deux anneaux de plus entre deux de la même couleur) ; une marche reste une marche */
  function doux(L, seule) {
    if (FINE < 2) return L; const out = [], pente = (i, j) => { const p = L[i - 1], q = L[i + 1], a = p && L[i][0] - p[0] > 1e-6 ? p : L[i], b = q && q[0] - L[i][0] > 1e-6 ? q : L[i]; return a === b ? 0 : ((b[j] || 0) - (a[j] || 0)) / (b[0] - a[0]); };
    L.forEach((a, i) => { out.push(a); const b = L[i + 1], h = b ? b[0] - a[0] : 0; if (h < .05 || a[3] !== b[3] || seule && a[3] !== seule || a[6] || b[6]) return;
      for (const k of [1 / 3, 2 / 3]) out.push([a[0] + h * k, ...[1, 2, 3, 4, 5].map(j => j === 3 ? a[3] : (1 + 2 * k) * (1 - k) ** 2 * (a[j] || 0) + k * (1 - k) ** 2 * h * pente(i, j) + k * k * (3 - 2 * k) * (b[j] || 0) + k * k * (k - 1) * h * pente(i + 1, j))]); });
    return out;
  }
  function fuseau(A, B, f, anneaux, n = 8, bouts = [true, true], deux = false, lisse = false) {
    const K = FINE; n *= K;
    const L = A.distanceTo(B), R = anneaux.map(([t, rx, rz, c, dz = 0, dx = 0, m = 0]) => ({ y: t * L, rx, rz, c, dz, dx, m })), out = [], muet = [];   // m = 2 : pas de couture sur cet anneau (une rayure)
    const pt = (r, k) => { const a = (k + .5 * K) / n * PI * 2; return [r.dx + r.rx * Math.sin(a), r.y, r.dz + r.rz * Math.cos(a)]; };
    const coul = (r, k) => typeof r.c === "function" ? r.c(k / K | 0, n / K, r.y / L) : r.c;
    const pos = [], cols = [], nor = [], Y = V(0, 1, 0);
    const tri = (p, q, s, c, np, nq, ns) => { pos.push(...p, ...q, ...s); cols.push(c, c, c); if (lisse) nor.push(...np, ...nq, ...ns); };
    const nrm = (r, k, sl) => { const a = (k + .5 * K) / n * PI * 2, v = V(Math.sin(a) / Math.max(r.rx, 1e-4), 0, Math.cos(a) / Math.max(r.rz, 1e-4)).normalize(); v.y = -sl; return v.normalize().toArray(); };
    // 14E : une normale commune aux deux côtés de chaque anneau.
    // Les marches à hauteur identique (ourlet, chaussette) gardent leur arête.
    const boule = (r0, sg, dans) => { const m = Math.min(r0.rx, r0.rz), P = K > 1 ? [15, 30, 45, 60, 75] : [30, 60]; for (const a of P) { const c = Math.cos(a / 180 * PI), h = Math.sin(a / 180 * PI); dans({ y: r0.y + sg * m * h, rx: r0.rx * c, rz: r0.rz * c, c: r0.c, dz: r0.dz * c, dx: r0.dx * c, m: 2 }); } };
    if (bouts[0] === 2) boule(R[0], -1, q => R.unshift(q)); if (bouts[1] === 2) boule(R[R.length - 1], 1, q => R.push(q));
    if (bouts[0] === true) { const r0 = R[0], m = Math.min(r0.rx, r0.rz); R.unshift({ y: r0.y - m * .45, rx: r0.rx * .72, rz: r0.rz * .72, c: r0.c, dz: r0.dz, dx: r0.dx }); }
    if (bouts[1] === true) { const r1 = R[R.length - 1], m = Math.min(r1.rx, r1.rz); R.push({ y: r1.y + m * .45, rx: r1.rx * .72, rz: r1.rz * .72, c: r1.c, dz: r1.dz, dx: r1.dx }); }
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
        tri(a, b, c, col, na, nb, nc); tri(a, c, d, col, na, nc, nd); for (const r of [r0, r0, r1, r0, r1, r1]) muet.push(r.m || 0);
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
    if (muet.some(m => m)) { while (muet.length < pos.length / 3) muet.push(0); g.userData.coupe = muet; }
    if (lisse && !deux) g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
    placer(g, base(A, B, f));
    if (lisse && !deux) g.userData.normales = Array.from(g.attributes.normal.array);
    return g;
  }
  // des bandes [de, à, couleur] peintes sur un fuseau, là où il est de la couleur « sur »
  function teinter(R, bandes, sur) {
    const S = R.map(r => r.slice()), en = (t, c) => { for (let i = 0; i < R.length - 1; i++) { const a = R[i], b = R[i + 1]; if (t > a[0] + 1e-6 && t < b[0] - 1e-6) { if (a[3] !== sur) return null; const k = (t - a[0]) / (b[0] - a[0]), m = q => (a[q] || 0) + ((b[q] || 0) - (a[q] || 0)) * k; return [t, m(1), m(2), c, m(4), m(5), 2]; } } return null; };
    for (const [t0, t1, c] of bandes) { const a = en(t0, c), b = en(t1, sur); if (!a || !b) continue; for (const r of S) if (r[0] > t0 && r[0] < t1 && r[3] === sur) r[3] = c; S.push(a, b); }
    return S.map((r, i) => [r, i]).sort((a, b) => a[0][0] - b[0][0] || a[1] - b[1]).map(x => x[0]);
  }
  // ce qui est enfermé dans une pièce qui bouge avec elle ne se voit jamais : un triangle dont les trois coins sont « dedans » n'est pas fait
  const trier = (g, dedans) => { g = g.index ? g.toNonIndexed() : g; const P = g.attributes.position, D = Array.from({ length: P.count }, (_, i) => dedans(V().fromBufferAttribute(P, i))), garde = D.map((_, i) => i).filter(i => { const t = i - i % 3; return !(D[t] && D[t + 1] && D[t + 2]); });
    const r = new THREE.BufferGeometry(); for (const n in g.attributes) { const a = g.attributes[n], k = a.itemSize; r.setAttribute(n, new THREE.Float32BufferAttribute(garde.flatMap(i => Array.from(a.array.slice(i * k, i * k + k))), k)); } r.userData.coupe = garde.map(i => D[i] ? 1 : 0); return r; };   // ses bords coupés portent « coupe » : pas de couture
  // dans le tube A-B : son rayon au départ, ce qu'il prend d'ici t1 (la part de la longueur regardée)
  const dansTube = (p, A, B, r, dr, t1) => { const d = B.clone().sub(A), t = p.clone().sub(A).dot(d) / d.lengthSq(); return t > .01 && t < t1 && p.distanceTo(A.clone().addScaledVector(d, t)) < r + dr * t / t1; };
  /* (30/12) une pièce coupée net le long d'une ligne quelconque (une emmanchure, un décolleté) : là où d(p) < 0 elle garde sa couleur, ailleurs elle prend « col ». Les triangles à cheval sont partagés
     là où passe la ligne ; lignes reçoit les bouts de ligne trouvés, de quoi y poser une ganse. osDe(p) : l'os d'un point neuf, si la pièce en suit plusieurs */
  function decouper(g, d, col, lignes, osDe) {
    if (g.index) g = g.toNonIndexed(); const P = g.attributes.position, D = g.userData, N = D.normales || (g.attributes.normal ? g.attributes.normal.array : null), F = new Gb.Fabrique(), pt = (i, c) => ({ p: V().fromBufferAttribute(P, i), n: N ? V(N[i * 3], N[i * 3 + 1], N[i * 3 + 2]) : V(0, 1, 0), os: D.os && D.os[i], os2: D.os2 && D.os2[i], w2: D.w2 && D.w2[i], coupe: D.coupe && D.coupe[i], col: c });
    const entre = (a, b, da) => { let lo = 0, hi = 1; for (let k = 0; k < 12; k++) { const m = (lo + hi) / 2; if ((d(a.p.clone().lerp(b.p, m)) > 0) === da > 0) lo = m; else hi = m; } const t = (lo + hi) / 2, p = a.p.clone().lerp(b.p, t); return Object.assign({ p, n: a.n.clone().lerp(b.n, t).normalize(), coupe: 2 }, osDe ? osDe(p) : { os: a.os, os2: a.os2, w2: a.w2 }); };
    for (let i = 0; i < P.count; i += 3) { const c = D.couleurs ? D.couleurs[i] : null, S = [0, 1, 2].map(k => pt(i + k)), v = S.map(q => d(q.p)), T = (a, b, e, dehors) => dehors && col === null || F.tri(a, b, e, dehors ? col : c, null, true);
      if (v.every(x => x > 0) || v.every(x => x <= 0)) { T(...S, v[0] > 0); continue; }
      const k = [0, 1, 2].find(k => (v[k] > 0) !== (v[(k + 1) % 3] > 0) && (v[k] > 0) !== (v[(k + 2) % 3] > 0)), a = S[k], b = S[(k + 1) % 3], e = S[(k + 2) % 3], x = entre(a, b, v[k]), y = entre(a, e, v[k]);   // a : le coin seul de son côté
      T(a, x, y, v[k] > 0); T(x, b, e, v[k] <= 0); T(x, e, y, v[k] <= 0); if (lignes) lignes.push([x, y]); }
    const q = F.fin(); if (!D.os) { delete q.userData.os; delete q.userData.os2; delete q.userData.w2; } return q; }
  // des bouts de ligne mis bout à bout : les plus longues lignes d'un seul tenant
  function enchainer(L, pas = .008) { const cle = q => [q.p.x, q.p.y, q.p.z].map(x => Math.round(x * 5e3)).join(), M = new Map(), pris = new Set(), out = []; L.forEach((l, i) => l.forEach(q => { const k = cle(q); if (!M.has(k)) M.set(k, []); M.get(k).push(i); }));
    const suite = (i, q) => { const C = []; for (;;) { const j = (M.get(cle(q)) || []).find(j => !pris.has(j)); if (j == null) return C; pris.add(j); q = L[j][cle(L[j][0]) === cle(q) ? 1 : 0]; C.push(q); } };
    L.forEach((l, i) => { if (pris.has(i)) return; pris.add(i); const a = suite(i, l[1]), b = suite(i, l[0]); const C = [...b.reverse(), l[0], l[1], ...a], D = [C[0]]; for (let k = 1; k < C.length; k++) if (k === C.length - 1 || C[k].p.distanceTo(D[D.length - 1].p) > pas) D.push(C[k]); if (D.length > 2) out.push(D); }); return out; }
  // une forme lisse (sphère, ellipsoïde) : ses normales sont gardées telles quelles (sinon l'atelier la refait à facettes)
  const garderLisse = g => { if (g.index) g = g.toNonIndexed(); g.userData.normales = Array.from(g.attributes.normal.array); return g; };

  /* ---------- l'atelier : des pièces [géométrie, couleur, os, fiche] puis un seul maillage accroché au squelette ----------
     Une pièce faite sur un gabarit porte sa couleur et son os PAR SOMMET (le torse plie avec chaque os du dos). La fiche
     { nom, … } : son nom dit si elle flotte (flotteDe), si elle porte un trait d'encre (PLAT), et sert au contrôle (tests/habits.py). */
  /* (lot 2d) le tissu qui flotte avec la vitesse : chaque sommet porte « flotte » (0 = collé au corps ; jusqu'à 0,3 = le bas du dos du maillot,
     qui ondule de quelques millimètres).
     Le vent (uVent, 0 à 1) et le temps (uTF) sont réglés par Coureur.poser ; le même code dans le matériau du jeu (code/cycliste/matieres.js) */
  const FLOTTE_U = window.FLOTTE_U = window.FLOTTE_U || { uVent: { value: 0 }, uTF: { value: 0 } };
  const FLOTTE_TETE = "attribute float flotte;\nuniform float uVent, uTF;\n";
  const FLOTTE_DEC = "\nif (flotte > 0.) { float wF = flotte * uVent, oF = sin(uTF * 13. + position.y * 26. + position.x * 9.) * .6 + sin(uTF * 21. + position.y * 47. - position.x * 5.) * .4, lF = max(0., flotte - .3) / .7 * uVent;"
    + " transformed += objectNormal * oF * wF * .012; transformed.z -= lF * (.1 + .015 * oF); transformed.y += lF * .03; }\n";
  const flotter = vs => FLOTTE_TETE + vs.replace("#include <begin_vertex>", "#include <begin_vertex>" + FLOTTE_DEC);
  // à plat sur le tissu (quelques millimètres, moins qu'un point à la distance du jeu) : pas de trait d'encre à soi, celui du tissu suffit (coupe + 4 ; matieres.js)
  const PLAT = /^(dessin|pli|tour|tricot|chevron|chiffre|patte|fermeture|tirette|lisere|peau|rabat|bouton|bande claire|epingle|ruban|doublure|monture|branche|pont|verre|ecran|plaquette|reflet|paupiere|oeil|iris|pupille|sourcil|narine|bouche|levre|dents|langue|joue|marque|meche|ras|aeration|bague|pression|vis|jonc|joint|liseret|filet|molette|serrage|passant|boucle|sangle|elastique)$/;
  /* deux sommets identiques n'en font qu'un : le même résultat, au bit près, que mergeVertices de three.js (qui compare des textes : dix fois plus lent) */
  function souder(g, tolerance) {
    const noms = Object.keys(g.attributes), A = noms.map(n => g.attributes[n]), n = g.attributes.position.count, k = Math.pow(10, Math.log10(1 / tolerance)), t = A.reduce((s, a) => s + a.itemSize, 0), K = new Int32Array(n * t); let d = 0;
    for (const a of A) { const S = a.array, it = a.itemSize; for (let i = 0; i < n; i++) for (let c = 0; c < it; c++) K[i * t + d + c] = S[i * it + c] * k; d += it; }
    let taille = 1024; while (taille < n * 2) taille *= 2; const table = new Int32Array(taille).fill(-1), garde = [], J = g.index ? g.index.array : null, N = J ? J.length : n, ind = new Uint32Array(N);
    for (let q = 0; q < N; q++) { const i = J ? J[q] : q, a = i * t; let h = 2166136261; for (let c = 0; c < t; c++) h = Math.imul(h ^ K[a + c], 16777619);
      let p = (h ^ h >>> 15) & taille - 1, r; for (; (r = table[p]) >= 0; p = p + 1 & taille - 1) { const b = garde[r] * t; let c = 0; while (c < t && K[a + c] === K[b + c]) c++; if (c === t) break; }
      if (r < 0) { r = table[p] = garde.length; garde.push(i); } ind[q] = r; }
    const m = garde.length, out = new THREE.BufferGeometry();
    noms.forEach((nom, x) => { const { array: S, itemSize: it, normalized } = A[x], D = new S.constructor(m * it); for (let j = 0; j < m; j++) for (let c = 0; c < it; c++) D[j * it + c] = S[garde[j] * it + c]; out.setAttribute(nom, new THREE.BufferAttribute(D, it, normalized)); });
    out.setIndex(new THREE.BufferAttribute(m > 65535 ? ind : Uint16Array.from(ind), 1)); return out;
  }
  /* (27/12) de quoi est fait chaque coin et où il tombe sur l'image des plis (coureur/plis.webp, atelier/plis.py) : aTissu = (en travers, en long, force des plis, forme du corps + 16 × matière).
     La forme dit à quelle partie du corps il appartient : la lumière (code/cycliste/lumiere.js) fond les autres avec elle, là où elles se touchent. */
  const MAT = { peau: 0, maillot: 1, lycra: 2, laine: 3, cuir: 4, cheveux: 5, coque: 6, verre: 7 };
  const FORMES_OS = [[/^neck/, 2], [/^head/, 1], [/^upperarm_l/, 3], [/^upperarm_r/, 4], [/^(lowerarm|hand|thumb|index|middle|ring|pinky)\w*_l$/, 5], [/^(lowerarm|hand|thumb|index|middle|ring|pinky)\w*_r$/, 6], [/^thigh_l/, 7], [/^thigh_r/, 8], [/^(calf|foot|ball)\w*_l$/, 9], [/^(calf|foot|ball)\w*_r$/, 10]];
  const FORME = new Map(), formeDe = os => { if (!FORME.has(os)) { const q = FORMES_OS.find(([r]) => r.test(os)); FORME.set(os, q ? q[1] : 0); } return FORME.get(os); };
  const POILS = /^(cheveux|touffe|meche|queue|natte|chignon|barbe|moustache|ras)$/, VERRES = /^(verre|ecran|visiere|reflet)$/, CASQUES = /^(route|aero|foot)$/, COLLANTS = /^(cuissard|collant|corsaire)$/,
    VISAGE = /^(tete|nez|oreille|oeil|iris|pupille|paupiere|sourcil|bouche|levre|dents|langue|joue|marque)$/, DURS = /^(monture|branche|pont|boucle|vis|grille)$/, SOUPLES = /^(sangle|serrage|jugulaire|elastique)$/;   // sur la tête : la peau, ce qui brille, ce qui ne brille pas (avant, le nez prenait le reflet du casque)
  function sorteDe(nom, forme, col, f, bas) {
    if (forme === 1) return POILS.test(nom) ? MAT.cheveux : VERRES.test(nom) ? MAT.verre : col === f.peau || VISAGE.test(nom) ? MAT.peau : nom === "cuir" ? MAT.cuir : SOUPLES.test(nom) ? MAT.laine : DURS.test(nom) || CASQUES.test(f.tete) ? MAT.coque : MAT.laine;
    if (col === f.peau || nom === "pli") return MAT.peau; if (forme === 0 || forme === 2) return bas ? (COLLANTS.test(f.bas) ? MAT.lycra : MAT.laine) : MAT.maillot;
    return forme < 5 ? MAT.maillot : forme < 7 ? MAT.cuir : forme < 9 && COLLANTS.test(f.bas) ? MAT.lycra : MAT.laine;
  }
  /* un tour de la pièce, en mètres : [tour, combien de fois l'image le répète, décalage, bas, hauteur, début et part de l'image] */
  const BANDES = { buste: [2 * PI * .14, 1, 0, .86, .68, 0, .5], manche: [2 * PI * .056, 4, .5, -.10, .30, .5, .1875], cuisse: [2 * PI * .082, 4, .5, -.12, .54, .6875, .25], poil: [1, 1, 0, 0, PI, .9375, .0625] };
  function reperer(g, nom, bloc, col, f, P) {
    const p = g.attributes.position, n = p.count, T = new Float32Array(n * 4), C = g.userData.couleurs, O = g.userData.os, O2 = g.userData.os2, W = g.userData.w2, axes = reperer.axes, v = V(), q = V();
    const axe = (a, b, s) => { const k = a + s; if (!axes[k]) { const A = P(a), y = P(b).sub(A).normalize(), x = V(s, 0, 0); x.addScaledVector(y, -x.dot(y)).normalize(); const z = V(0, 0, 1); z.addScaledVector(y, -z.dot(y)).addScaledVector(x, -z.dot(x)).normalize(); axes[k] = { A, x, y, z }; } return axes[k]; };
    for (let t = 0; t < n; t += 3) { let bande = null, haut = -1e9; const u = [0, 0, 0], w = [0, 0, 0];
      for (let k = 0; k < 3; k++) { const i = t + k, a = O ? O[i] : bloc.os, b = O ? O2 && O2[i] : bloc.os2, os = (O ? W ? W[i] : 0 : bloc.w2 || 0) > .5 && b ? b : a, forme = formeDe(os || ""), c = C ? C[i] : col; v.fromBufferAttribute(p, i);
        const sorte = /^(foot|ball)/.test(os) ? MAT.cuir : /^lowerarm/.test(os) && c !== f.peau && c !== f.gants_couleur ? MAT.maillot : sorteDe(nom, forme, c, f, nom === "short" || f.bas === "salopette" && /^(salopette|poche|dessin)$/.test(nom) || nom === "torse" && v.y < OURLET(Math.atan2(v.x, v.z)) + .0125); T[i * 4 + 3] = forme + 16 * sorte;
        if (!k) { bande = sorte === MAT.cheveux ? "poil" : sorte === MAT.maillot || sorte === MAT.lycra || sorte === MAT.laine ? forme === 0 ? "buste" : forme === 3 || forme === 4 ? "manche" : forme === 7 || forme === 8 ? "cuisse" : null : null; if (bande) w.cote = /_r$/.test(os) ? -1 : 1; }
        if (!bande) continue;
        if (bande === "buste") { u[k] = Math.atan2(v.x, -v.z) * .14; w[k] = v.y; }
        else if (bande === "poil") { const A = V(.10, .93, -.35).normalize(), X = A.clone().cross(V(1, 0, 0)).normalize(), Y = A.clone().cross(X); q.copy(v).sub(reperer.tete).normalize(); u[k] = Math.atan2(q.dot(Y), q.dot(X)) / (2 * PI); w[k] = Math.acos(Math.max(-1, Math.min(1, q.dot(A)))); }
        else { const s = w.cote, R = bande === "manche" ? axe(s > 0 ? "upperarm_l" : "upperarm_r", s > 0 ? "lowerarm_l" : "lowerarm_r", s) : axe(s > 0 ? "thigh_l" : "thigh_r", s > 0 ? "calf_l" : "calf_r", s); q.copy(v).sub(R.A); u[k] = Math.atan2(q.dot(R.z), q.dot(R.x)) * (bande === "manche" ? .056 : .082); w[k] = q.dot(R.y); }
        haut = Math.max(haut, u[k]); }
      if (!bande) continue; const [tour, fois, droite, bas, long, debut, part] = BANDES[bande];
      for (let k = 0; k < 3; k++) { const i = (t + k) * 4; if (haut - u[k] > tour / 2) u[k] += tour;   // la pièce finit sur son propre début
        T[i] = (u[k] / tour + .5) / fois + (w.cote < 0 && bande !== "buste" && bande !== "poil" ? droite : 0); T[i + 1] = debut + part * Math.max(.02, Math.min(.98, (w[k] - bas) / long)); T[i + 2] = bande !== "poil" ? 1 : f.coiffure === "afro" ? .2 : .8; } }
    g.setAttribute("aTissu", new THREE.BufferAttribute(T, 4));
  }
  const TEINTES = new Map(), teinte = h => { let c = TEINTES.get(h); if (!c) { if (TEINTES.size > 4000) TEINTES.clear(); TEINTES.set(h, c = new THREE.Color(h)); } return c; };   // une couleur écrite n'est lue qu'une fois
  function Atelier(os, f, P) { this.os = os; this.f = f; this.P = P; this.pieces = []; }
  Atelier.prototype.mettre = function (g, col, nomOs, fiche) { this.pieces.push([g, col, nomOs, fiche]); return this; };
  Atelier.prototype.tisser = function (squelette) {
    const geos = [], idx = {}; squelette.bones.forEach((b, i) => idx[b.name] = i); reperer.axes = {}; reperer.tete = this.P("head").add(V(0, .10, .01));
    for (const [g0, col, nomOs, fiche] of this.pieces) {
      let g = g0.index ? g0.toNonIndexed() : g0.clone(); g.userData = g0.userData; for (const k of Object.keys(g.attributes)) if (k !== "position") g.deleteAttribute(k);
      const n = g.attributes.position.count, c = new Float32Array(n * 3), si = new Float32Array(n * 4), sw = new Float32Array(n * 4);
      const parSommet = g.userData.couleurs, parOs = g.userData.os, os2 = g.userData.os2, w2 = g.userData.w2;
      // nomOs : un nom d'os, ou un point de gabarit { os, os2, w2 } (une pièce posée d'un bloc sur le torse suit les deux os du point)
      const bloc = nomOs && typeof nomOs === "object" ? nomOs : { os: nomOs, os2: null, w2: 0 };
      for (let i = 0; i < n; i++) { const coul = teinte(parSommet ? parSommet[i] : col); c[i * 3] = coul.r; c[i * 3 + 1] = coul.g; c[i * 3 + 2] = coul.b;
        const a = parOs ? parOs[i] : bloc.os, b = parOs ? (os2 && os2[i]) : bloc.os2, w = parOs ? (w2 ? w2[i] : 0) : bloc.w2 || 0;
        si[i * 4] = idx[a] ?? 0; sw[i * 4] = 1 - (b ? w : 0); if (b && w > 0) { si[i * 4 + 1] = idx[b] ?? 0; sw[i * 4 + 1] = w; } }
      g.setAttribute("color", new THREE.BufferAttribute(c, 3)); g.setAttribute("skinIndex", new THREE.BufferAttribute(si, 4)); g.setAttribute("skinWeight", new THREE.BufferAttribute(sw, 4));
      const plat = fiche && PLAT.test(fiche.nom) ? 4 : 0; g.setAttribute("coupe", new THREE.BufferAttribute(Float32Array.from(g.userData.coupe || new Float32Array(n), c => c + plat), 1));
      g.setAttribute("flotte", new THREE.BufferAttribute(flotteDe(g, fiche && fiche.nom), 1));   // (lot 2d)
      if (g.userData.normales) g.setAttribute("normal", new THREE.Float32BufferAttribute(g.userData.normales, 3)); else g.computeVertexNormals();
      reperer(g, fiche && fiche.nom || "", bloc, col, this.f, this.P);
      geos.push(g);
    }
    // (6/12) sommets partagés : deux sommets identiques (position, normale, couleur, os) n'en font qu'un ; l'image ne change pas, la carte graphique du vélo
    // (Mali-G52, freinée par le nombre de sommets) en traite ~2 fois moins
    return souder(THREE.BufferGeometryUtils.mergeBufferGeometries(geos), 1e-6);
  };
  // (lot 2d) le poids du vent sur chaque sommet d'une pièce, d'après son nom : le bas du dos du maillot ondule à peine ; le reste ne bouge pas
  function flotteDe(g, nom) {
    const p = g.attributes.position, n = p.count, out = new Float32Array(n);
    if (g.userData.flotte) return Float32Array.from(g.userData.flotte);   // un pan de tissu (voile)
    if (!["torse", "ourlet"].includes(nom)) return out;
    let y0 = 1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < n; i++) { y0 = Math.min(y0, p.getY(i)); y1 = Math.max(y1, p.getY(i)); z0 = Math.min(z0, p.getZ(i)); z1 = Math.max(z1, p.getZ(i)); }
    const hy = Math.max(1e-6, y1 - y0), zc = (z0 + z1) / 2, hz = Math.max(1e-6, (z1 - z0) / 2);
    for (let i = 0; i < n; i++) { const bas = (y1 - p.getY(i)) / hy;
      out[i] = .3 * Math.max(0, Math.min(1, (zc - p.getZ(i)) / hz)) * Math.max(0, Math.min(1, (bas - .4) / .6)); }
    return out;
  }
  /* (lot 2d) la figurine allégée, pour le loin (au-delà de ~30 m) : les sommets proches (même os, même couleur, même case de 3,6 cm) n'en font qu'un, à leur
     position moyenne ; les triangles qui s'écrasent disparaissent. Faite une fois à l'habillage, pour n'importe quelle tenue. uni : sans regarder les couleurs, pour
     le trait d'encre, qui n'en a pas (matieres.js) : ce qui est peint sur le corps s'y fond. long(os) : la hauteur d'une case pour cet os (le tronc et les jambes, presque droits, en demandent peu). */
  // fin(os) : une case plus petite pour cet os, et ses couleurs comptent (la tête : le nez, le menton, un pompon gardent leur propre contour)
  function alleger(g, cell, uni, long, fin) {
    const P = g.attributes.position, SI = g.attributes.skinIndex, C = g.attributes.color, FL = g.attributes.flotte, n = P.count, cles = new Map(), rep = new Int32Array(n), som = [];
    const q = i => C && (!uni || fin && fin(SI.getX(i)) < cell) ? Math.round(C.getX(i) * 12) * 169 + Math.round(C.getY(i) * 12) * 13 + Math.round(C.getZ(i) * 12) : 0;   // une couleur ne bave jamais sur sa voisine
    for (let i = 0; i < n; i++) { const os = SI.getX(i), c = fin && fin(os) || cell, k = ((((os * 2 + (FL && Math.abs(FL.getX(i)) > .31 ? 1 : 0)) * 4096 + q(i)) * 1024 + Math.floor(P.getX(i) / c + (c < cell ? .5 : 0)) + 512) * 1024 + Math.floor(P.getY(i) / (long && long(os) || c)) + 512) * 1024 + Math.floor(P.getZ(i) / c) + 512;   // un seul nombre : l'os, la couleur, la case
      let j = cles.get(k); if (j === undefined) { j = som.length; cles.set(k, j); som.push([i, 0, 0, 0, 0]); }
      const s = som[j]; s[1] += P.getX(i); s[2] += P.getY(i); s[3] += P.getZ(i); s[4]++; rep[i] = j; }
    const m = som.length, out = new THREE.BufferGeometry();
    for (const nom in g.attributes) { const a = g.attributes[nom], it = a.itemSize, arr = new a.array.constructor(m * it);
      for (let j = 0; j < m; j++) { const i = som[j][0]; for (let k = 0; k < it; k++) arr[j * it + k] = a.array[i * it + k]; }
      out.setAttribute(nom, new THREE.BufferAttribute(arr, it, a.normalized)); }
    const pa = out.attributes.position.array; for (let j = 0; j < m; j++) { const s = som[j]; pa[j * 3] = s[1] / s[4]; pa[j * 3 + 1] = s[2] / s[4]; pa[j * 3 + 2] = s[3] / s[4]; }
    const ix = g.index.array, garde = [], deja = new Set();   // une peinture fondue dans le corps retombe sur les mêmes triangles : gardés une fois
    for (let t = 0; t < ix.length; t += 3) { const a = rep[ix[t]], b = rep[ix[t + 1]], c = rep[ix[t + 2]]; if (a === b || b === c || a === c) continue;
      const cle = a < b && a < c ? (a * 131072 + b) * 131072 + c : b < c ? (b * 131072 + c) * 131072 + a : (c * 131072 + a) * 131072 + b; if (!deja.has(cle)) { deja.add(cle); garde.push(a, b, c); } }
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
  const nuance = h => assombrir(h, .9);   // à peine plus sombre : une côte, un pli (sous le seuil des coutures)
  const eclaircir = (h, k = .35) => "#" + new THREE.Color(h).lerp(new THREE.Color(1, 1, 1), k).getHexString();
  const melange = (a, b, k) => "#" + new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString();
  const meta = (nom, sur, o = {}) => Object.assign({ nom, sur }, o);
  const TOUR = { u0: -PI, u1: PI, nu: 24, boucle: true };
  /* (7/12, lot 2b) le maillot de vélo : son bas descend plus bas derrière (penché, il couvre le haut du cuissard, comme un vrai maillot),
     terminé par une bande élastique  */
  const angle0 = u => Math.atan2(Math.sin(u), Math.cos(u));
  const OURLET = u => .978 - .046 * lis(PI * .42, PI * .92, Math.abs(angle0(u))), HOURLET = .03;

  // l'épaisseur des habits sur le torse en un point (pour y poser un dossard, un nœud, des bretelles… exactement dessus)
  // l'épaisseur du haut lui-même : rien au ras du cou ni sous l'ourlet ; plus large que le short, il passe par-dessus
  const SHORT = (u, y) => (.002 + .013 * lis(OURLET(u) - .001, OURLET(u) - .055, y)) * lis(.834, .868, y);   // le short : il sort de sous le haut, plus large en bas, puis se referme sous la selle
  function tissu(f, u, y) { const H = HABITS.HAUTS[f.haut]; if (!H.ep || y < OURLET(u) - .02) return 0; return H.ep(u, y) * lis(1.522, 1.478, y); }
  function couche(f, u, y, capuche = true) {   // capuche = false : une sangle passe dessous
    let e = y >= 1.505 ? .008 : 0;
    if (y >= OURLET(u) && y <= OURLET(u) + HOURLET) e = Math.max(e, .0065);
    if (f.bas === "short" && y < OURLET(u) && y > .86) e = Math.max(e, SHORT(u, y));
    const H = HABITS.HAUTS[f.haut]; if (H.relief && capuche) e = Math.max(e, H.relief(u, y));
    return e + tissu(f, u, y);
  }
  // un chemin sur le torse, posé sur les habits : des points-clés [u, y], la hauteur suit la couche en chaque point
  function surHabits(f, cles, pas = 5, plus = .003) {
    const out = [];
    for (let i = 0; i < cles.length - 1; i++) for (let k = 0; k < pas; k++) { const t = k / pas, u = cles[i][0] + (cles[i + 1][0] - cles[i][0]) * t, y = cles[i][1] + (cles[i + 1][1] - cles[i][1]) * t; out.push(TO(u, y, couche(f, u, y, false) + plus)); }
    const [u, y] = cles[cles.length - 1]; out.push(TO(u, y, couche(f, u, y, false) + plus)); return out;
  }
  function peintureTorse(f) { const [c1, c2, c3] = f.couleurs, U = HABITS.HAUTS[f.haut].uni, c = U ? U({ c1, c2, c3 }) : c1;
    return (u, y) => y < OURLET(u) + .0125 ? f.bas_couleurs[0] : c; }   // la limite tombe sous la bande élastique du maillot

  // un pan de tissu qui vole : deux faces à trois millimètres l'une de l'autre, qui ondulent ensemble (flotte : sa force ; négative sur l'envers). l(k) la demi-largeur, c(k) la couleur, w(k) la force du vent au point k. Sans trait d'encre : trop mince
  function voile(pts, l, c, w) {
    const F = new Gb.Fabrique(), N = pts.length, fl = [], S = pts.map((q, k) => { const t = pts[Math.min(N - 1, k + 1)].p.clone().sub(pts[Math.max(0, k - 1)].p).normalize(), n = q.n.clone().addScaledVector(t, -q.n.dot(t)).normalize(), x = t.clone().cross(n); return { q, n, x }; });
    for (const s of [1, -1]) for (let k = 0; k < N - 1; k++) { const pt = (i, m) => { const a = S[i]; return { p: a.q.p.clone().addScaledVector(a.x, m * l(i)).addScaledVector(a.n, s * .0015), n: a.n.clone().multiplyScalar(s), os: a.q.os, os2: a.q.os2, w2: a.q.w2, i, coupe: 4 }; };
      const A = pt(k, -1), B = pt(k, 1), C = pt(k + 1, 1), D = pt(k + 1, -1); for (let T of [[A, B, C], [A, C, D]]) { if (B.p.clone().sub(A.p).cross(C.p.clone().sub(A.p)).dot(A.n) < 0) T = [T[0], T[2], T[1]]; F.tri(...T, typeof c === "function" ? c(k) : c, null, true); for (const v of T) fl.push(s * w(v.i)); } }
    const g = F.fin(); g.userData.flotte = fl; return g;
  }
  /* un drap, une cape : une nappe à deux faces. P(u, t) → un point du squelette, u de -1 à 1 en travers, t de 0 en haut à 1 en bas ; col(i, j) sa couleur ; vent(t) : combien elle ondule (son trait d'encre ondule avec elle : matieres.js) */
  function drap(P, nu, nv, col, vent) {
    const F = new Gb.Fabrique(), fl = [], G = [], u = i => i / nu * 2 - 1;
    for (let i = 0; i <= nu; i++) { G.push([]); for (let j = 0; j <= nv; j++) { const e = .01, a = P(u(i) + e, j / nv).p.clone().sub(P(u(i) - e, j / nv).p), b = P(u(i), Math.min(1, j / nv + e)).p.clone().sub(P(u(i), Math.max(0, j / nv - e)).p), q = P(u(i), j / nv), n = a.cross(b).normalize(); if (n.dot(q.n) < 0) n.negate(); G[i].push(Object.assign({}, q, { n, w: vent(j / nv) })); } }
    for (const s of [1, -1]) { const pt = q => Object.assign({}, q, { p: q.p.clone().addScaledVector(q.n, s * .0016), n: q.n.clone().multiplyScalar(s), coupe: s < 0 ? 6 : 0 });   // l'envers n'a ni trait ni couture : ceux de l'endroit suffisent
      for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const [A, B, C, D] = [G[i][j], G[i + 1][j], G[i + 1][j + 1], G[i][j + 1]].map(pt);
        for (let T of [[A, B, C], [A, C, D]]) { if (B.p.clone().sub(A.p).cross(C.p.clone().sub(A.p)).dot(A.n) < 0) T = [T[0], T[2], T[1]]; F.tri(...T, s > 0 ? col(i, j) : assombrir(col(i, j), .86), null, true); for (const v of T) fl.push(s * v.w); } } }
    const g = F.fin(); g.userData.flotte = fl; return g; }
  /* l'établi des habits (habits.js) : de quoi poser une forme sur le tissu. TS : le tissu du haut, en (angle, hauteur, épaisseur) ; une « feuille » F(x, y, e) : le tissu mis à plat, en mètres */
  function etabli(A, f, TS, plus) {
    const [c1, c2, c3] = f.couleurs, [b1, b2] = f.bas_couleurs, H = HABITS.HAUTS[f.haut];
    const poser = (g, nom, os = null) => A.mettre(g, null, os, meta(nom, "torse", { appui: "libre" }));
    // la feuille posée en u0, y0 : x mètres le long du tour, y vers le haut
    const ici = (u0, y0) => (x, y, e = 0) => { const u = Gb.glisser(u0, y0 + y, x); return TS(u, y0 + y, e); };
    const triangles = (T, c, nom, muet) => { const F = new Gb.Fabrique(); T = T.filter(t => !t.every(q => q.sous)); if (!T.length) return; for (const [a, b, d] of T) F.tri(a, b, d, c, V().add(a.n).add(b.n).add(d.n), true); if (muet) F.coupe.fill(2); poser(F.fin(), nom); };
    const o = { A, f, c1, c2, c3, b1, b2, TS, TO, V, voile, drap: (P, nu, nv, col, vent, nom) => poser(drap(P, nu, nv, col, vent), nom), brut: nappe, balayer, ROND: Gb.ROND, repere, glisser: Gb.glisser, bloc: (M, x, y, z, r, dx, dy, dz, c, p, nom) => A.mettre(placer(pave(x, y, z, r).translate(dx, dy, dz), M), c, p, meta(nom, "libre")), objet: (M, g, c, p, nom) => A.mettre(placer(g, M), c, p, meta(nom, "libre")), col: plus.uni || c1, sombre: assombrir, clair: eclaircir, melange, nuance, feuille: melange(c1, "#3E9A5A", .62), autour: Gb.autour, couche: (u, y, capuche) => couche(f, u, y, capuche), ici,
      dos: ici(PI, 0), devant: ici(0, 0), tour: (y0, y1, e, c, nom) => A.mettre(plus.surTissu(Object.assign({ haut: y0, bas: y1, nv: 1, eps: e, col: c }, TOUR)), null, null, meta(nom, "torse")),
      nappe: (q, nom) => poser(plus.surTissu(q), nom), poser,
      bande: (u0, u1, nu, haut, bas, eps, col, nom, nv = 1, q = {}) => poser(plus.surTissu(Object.assign({ u0, u1, nu, haut, bas, nv, eps, col, lisse: true, bords: false }, q)), nom),
      // un disque, ou une fleur : n coins, bord(t) la part du rayon à cet endroit du tour (0 à 1)
      rond(F, r, c, e, q = {}) { const n = (q.n || 9) * FINE, P = Array.from({ length: n }, (_, k) => { const a = (q.tourne || 0) + 2 * PI * k / n, d = r * (q.bord ? q.bord(k / n) : 1); return F(d * Math.sin(a), d * Math.cos(a), e); }), m = F(0, 0, e); triangles(P.map((a, k) => [m, a, P[(k + 1) % n]]), c, "dessin", !q.trait); },
      // une bande entre deux lignes de points (la première à l'aller, la seconde au retour) : elle suit bien les courbes du dos
      // un trait d'épaisseur l le long d'une ligne de points (un chiffre) ; ses bouts sont droits
      trait(F, L, l, c, e) { const N = L.length, B = L.map((p, i) => { const a = L[Math.max(0, i - 1)], b = L[Math.min(N - 1, i + 1)], x = b[0] - a[0], y = b[1] - a[1], h = Math.hypot(x, y) || 1, k = i && i < N - 1 ? Math.min(1.5, 1 / Math.max(.4, Math.abs(((p[0] - a[0]) * x + (p[1] - a[1]) * y) / h / (Math.hypot(p[0] - a[0], p[1] - a[1]) || 1)))) : 1; return [-y / h * l / 2 * k, x / h * l / 2 * k]; }); o.lame(F, [...L.map((p, i) => [p[0] + B[i][0], p[1] + B[i][1]]), ...L.map((p, i) => [p[0] - B[i][0], p[1] - B[i][1]]).reverse()], c, e, { muet: true }); },
      lame(F, L, c, e, q = {}) { const P = L.map(([x, y]) => F(x, y, e)), n = P.length, T = []; for (let i = 0; i < n / 2 - 1; i++) T.push([P[i], P[i + 1], P[n - 2 - i]], [P[i], P[n - 2 - i], P[n - 1 - i]]); triangles(T, c, "dessin", q.muet); },
      // la même silhouette, plus grande de e tout autour : un liseré d'une seule épaisseur
      gonfler: (L, e) => { const S = THREE.ShapeUtils.area(L.map(([x, y]) => new THREE.Vector2(x, y))) > 0 ? 1 : -1, N = L.length; return L.map((p, i) => { const a = L[(i + N - 1) % N], b = L[(i + 1) % N], n = (p, q) => { const x = q[0] - p[0], y = q[1] - p[1], l = Math.hypot(x, y); return [S * y / l, -S * x / l]; }, u = n(a, p), v = n(p, b), k = Math.min(2.4, 1 / Math.max(.05, (1 + u[0] * v[0] + u[1] * v[1]) / 2)) / 2; return [p[0] + (u[0] + v[0]) * k * e, p[1] + (u[1] + v[1]) * k * e]; }); },
      // une silhouette quelconque ; les grands triangles sont coupés en quatre (fin : la longueur au-delà de laquelle on coupe, 0 : jamais), sinon ils entreraient dans le dos
      forme(F, L, c, e, q = {}) { const fin = q.fin ?? .05; let T = THREE.ShapeUtils.triangulateShape(L.map(([x, y]) => new THREE.Vector2(x, y)), []).map(t => t.map(i => L[i])); const long = t => Math.max(...[0, 1, 2].map(i => Math.hypot(t[i][0] - t[(i + 1) % 3][0], t[i][1] - t[(i + 1) % 3][1]))), mi = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
        while (fin && T.some(t => long(t) > fin)) T = T.flatMap(([a, b, d]) => { const x = mi(a, b), y = mi(b, d), z = mi(d, a); return [[a, x, z], [x, b, y], [z, y, d], [x, y, z]]; });
        const P = new Map(), pt = v => { const k = v[0].toFixed(5) + "," + v[1].toFixed(5); if (!P.has(k)) P.set(k, F(v[0], v[1], e)); return P.get(k); }; triangles(T.map(t => t.map(pt)), c, "dessin", q.muet); },
      ruban: (L, l, ep, c, nom) => A.mettre(balayer(L, Gb.RUBAN(l, ep), c), null, null, meta(nom, "torse")), chemin: (cles, pas = 4) => chemin(TS, cles, pas),
      cordon: (cles, r, c) => A.mettre(balayer(chemin(TS, cles, 3), Gb.ROND(r, 4), c), null, null, meta("cordon", "torse")),
      bouton: (p, r, c) => p.sous || A.mettre(placer(new THREE.CircleGeometry(r, 7).translate(0, 0, .0022), repere(p)), c, p, meta("bouton", "torse")),   // à cette taille, son épaisseur ne se voit pas
      noeud: (p, r, c, sx, sy, sz) => A.mettre(placer(boule(r, 0, sx, sy, sz), repere(p)), c, p, meta("noeud", "torse")),
      pave: (p, x, y, z, r, c, nom) => A.mettre(placer(pave(x, y, z, r), repere(p)), c, p, meta(nom, "torse")),
      /* les cols (30/12) : autour du cou, un profil par angle, du dedans vers le dehors. prof(d) (d : l'angle depuis le milieu du dos, 0 derrière, PI devant) → des points [écart au cou, hauteur, part de la tête], ou un point du tissu {p} ;
         ils sont reliés en courbe douce ; q : u0, u1, nu, nv, col(u, t, i, j), etc. La part de la tête : le haut du col la suit quand elle se relève */
      encolure(prof, q, nom = "col") { const pt = (u, r, y) => { const t = Math.max(0, Math.min(1, (y - 1.49) / .06)); return V((.076 + r) * Math.sin(u), y, .010 + .012 * t + (.073 + r) * Math.cos(u)); };
        const M = new Map(), K = u => { const k = u.toFixed(5); if (!M.has(k)) M.set(k, prof(Math.abs(PI - ((u % (2 * PI)) + 2 * PI) % (2 * PI)), u).map(a => a.p ? { p: a.p, w: 0 } : { p: pt(u, a[0], a[1]), w: a[2] || 0 })); return M.get(k); };
        const S = (u, t) => { const L = K(u), n = L.length - 1, x = Math.max(0, Math.min(1, t)) * n, i = Math.min(n - 1, Math.floor(x)), h = x - i, a = L[Math.max(0, i - 1)].p, b = L[i].p, c = L[i + 1].p, e = L[Math.min(n, i + 2)].p, m = k => .5 * (2 * b[k] + (c[k] - a[k]) * h + (2 * a[k] - 5 * b[k] + 4 * c[k] - e[k]) * h * h + (3 * b[k] - a[k] - 3 * c[k] + e[k]) * h * h * h); return { p: V(m("x"), m("y"), m("z")), w: L[i].w + (L[i + 1].w - L[i].w) * h }; };
        const f1 = (u, t, e) => { const a = S(u, t), du = S(u + .02, t).p.sub(S(u - .02, t).p), dt = S(u, t + .02).p.sub(S(u, t - .02).p), n = dt.cross(du).normalize(); return { p: a.p.addScaledVector(n, e || 0), n, os: "spine_03", os2: a.w ? "neck_01" : null, w2: a.w }; };
        poser(nappe(f1, Object.assign({ u0: -PI, u1: PI, nu: 24, boucle: true, haut: 0, bas: 1, nv: 6, eps: 0, col: c1, bords: false, lisse: true }, q)), nom); },
      epais: (u, y) => tissu(f, u, y),
      // un point du haut du buste, épaules comprises, vu du milieu du cou : u l'angle autour, a l'angle vers le haut (degrés). Un col, une capuche s'y posent sans que le trapèze les traverse
      rayon(u, a, e = 0) { const d = V(Math.sin(u) * Math.cos(a * PI / 180), Math.sin(a * PI / 180), Math.cos(u) * Math.cos(a * PI / 180)), C = V(0, 1.43, 0), D = [1, -1].map(plus.epaule), dedans = m => { const p = C.clone().addScaledVector(d, m); return D.some(t => t(p)); };
        let hi = .26; while (hi > .03 && !dedans(hi - .015)) hi -= .015; let lo = hi - .015; for (let j = 0; j < 7; j++) { const m = (lo + hi) / 2; if (dedans(m)) lo = m; else hi = m; } return { p: C.addScaledVector(d, lo + e + (H.ep ? H.ep(u, 1.43) : 0)) }; },
      // le point du tissu à w mètres du pli d'un col, en descendant : un col qui tombe garde ainsi sa largeur, à l'épaule comme devant
      tombe(u, w, e = 0) { const pli = V(.094 * Math.sin(u), 1.506, .013 + .091 * Math.cos(u)); let bas = -30, haut = 40; for (let j = 0; j < 9; j++) { const m = (bas + haut) / 2; if (o.rayon(u, m).p.distanceTo(pli) < w) haut = m; else bas = m; } return o.rayon(u, bas, e); },
      // le haut du buste mis à plat, trapèze compris (un dessin près du cou, sur l'épaule) : une feuille autour du point vu sous l'angle u et la hauteur a (degrés) ; null si le bras le couvre
      carrure(u, a, r) { const q = o.rayon(u, a).p, C = V(0, 1.43, 0), l = q.distanceTo(C), dansT = [1, -1].map(plus.trapeze); if ([1, -1].some(s => plus.bras(s).distanceTo(q) < .066 + r)) return null;
        const F = (x, y, e = 0) => { const uu = u + x / (l * Math.cos(a * PI / 180)), aa = a + y / l * 180 / PI, p = o.rayon(uu, aa).p, n = o.rayon(uu + .06, aa).p.sub(o.rayon(uu - .06, aa).p).cross(o.rayon(uu, aa + 3).p.sub(o.rayon(uu, aa - 3).p)).normalize(); if (n.dot(p.clone().sub(C)) < 0) n.negate(); const k = dansT.findIndex(t => t(p.clone().addScaledVector(n, -.004))), os = k < 0 ? TS(uu, Math.min(1.47, p.y)) : { os: k ? "clavicle_r" : "clavicle_l" }; p.addScaledVector(n, e); return { p, n, os: os.os, os2: os.os2, w2: os.w2, sous: plus.sous ? !!plus.sous(uu, Math.min(1.45, p.y)) : false }; }; return F; },
      // un point du tissu tendu entre le pli d'un col [écart au cou, hauteur] et son bord : tout droit, soulevé seulement là où le buste dépasse
      tendre(u, [r, y], bord, t, e) { const h = Math.max(0, Math.min(1, (y - 1.49) / .06)), p = V((.076 + r) * Math.sin(u), y, .010 + .012 * h + (.073 + r) * Math.cos(u)).lerp(bord.p, t), C = V(0, 1.43, 0), d = p.clone().sub(C), l = d.length(), q = o.rayon(Math.atan2(d.x, d.z), Math.asin(d.y / l) * 180 / PI, e).p; return { p: q.distanceTo(C) > l ? q : p }; },
      // une bretelle : elle passe sur l'épaule en épousant ce qu'il y a de plus haut, le buste ou le trapèze. x(k) : sa place en travers, k de 0 (devant, à la hauteur y0) à 1 (derrière, à y1)
      bretelle(s, x, y0, y1, larg, e, c, nom = "bretelle") { const n = 22, dans = plus.epaule(s), Q = []; for (let i = 0; i <= n; i++) { const k = i / n, X = s * x(k), C = V(X, 1.34, 0), a0 = Math.atan2(y0 - 1.34, .125), a1 = PI - Math.atan2(y1 - 1.34, .125), a = a0 + (a1 - a0) * k, d = V(0, Math.sin(a), Math.cos(a)); let lo = 0, hi = .3; for (let j = 0; j < 16; j++) { const m = (lo + hi) / 2; if (dans(C.clone().addScaledVector(d, m))) lo = m; else hi = m; } Q.push(C.addScaledVector(d, lo)); }
        const L = Q.map((p, i) => { const t = Q[Math.min(n, i + 1)].clone().sub(Q[Math.max(0, i - 1)]).normalize(), n0 = V(s * .15, 0, 0).addScaledVector(V(0, p.y - 1.34, p.z).normalize(), 1); n0.addScaledVector(t, -n0.dot(t)).normalize(); return Object.assign({ p: p.clone().addScaledVector(n0, e + (H.ep ? H.ep(p.z > 0 ? 0 : PI, Math.min(1.44, p.y)) : 0)), n: n0 }, Gb.osTorse(p.y)); }); o.ruban(L, larg, .005, c, nom); return L; },
      // un col droit : h sa hauteur, c sa couleur, dedans celle de l'intérieur
      colDroit(c = c2) { o.encolure(() => [[.004, 1.505], [.006, 1.522, .2], [.009, 1.534, .3], [.0145, 1.534, .3], [.0175, 1.520, .1], [.0195, 1.498]], { nu: 28, nv: 6, col: (u, t, i, j) => j < 2 ? assombrir(c, .5) : c }); },
      zip(y0, y1, l = .010) { const dU = Gb.angleDe(l / 2, 1.35); o.bande(-dU, dU, 1, y0, y1, .003, "#B9BEC8", "fermeture", 8); const p = TS(0, y0 - .012, .006); A.mettre(placer(pave(.008, .022, .006, .002), repere(p)), "#C9CED6", p, meta("tirette", "torse")); },
    };
    return o;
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
  /* la fiche complète, un seul petit plus par endroit (le dernier choisi) */
  function completer(fiche = {}) {
    const f = Object.assign({}, FICHE_DEFAUT, fiche); f.couleurs = (fiche.couleurs || FICHE_DEFAUT.couleurs).slice(); f.bas_couleurs = (fiche.bas_couleurs || FICHE_DEFAUT.bas_couleurs).slice();
    f.extras = new Set((fiche.extras || FICHE_DEFAUT.extras).filter((k, i, L) => HABITS.PLUS[k] && !L.slice(i + 1).some(q => HABITS.PLUS[q] && HABITS.PLUS[q].lieu === HABITS.PLUS[k].lieu)));
    const Q = VISAGES.MARQUES; f.marques = new Set((fiche.marques || []).filter((k, i, L) => Q[k] && !L.slice(i + 1).some(q => Q[q] && Q[q].lieu === Q[k].lieu))); return f;
  }
  // la pose de repos (pose en A) le temps de la construction
  function auRepos(e, faire) {
    const garde = e.reposC.map(([n]) => [n, n.position.clone(), n.quaternion.clone(), n.scale.clone()]);
    for (const [n, p, q, s] of e.reposC) { n.position.copy(p); n.quaternion.copy(q); n.scale.copy(s); } e.groupe.updateMatrixWorld(true);
    try { return faire(); } finally { for (const [n, p, q, s] of garde) { n.position.copy(p); n.quaternion.copy(q); n.scale.copy(s); } e.groupe.updateMatrixWorld(true); }
  }
  const corpsDe = e => { let corps = null; e.coureur.traverse(n => { if (n.name === "corps") corps = n; }); return corps; };
  /* ce que le reste du jeu doit savoir d'une tenue : ce que sa main trouve devant son visage (coureur.js : lunettes), et les pédales qui vont avec ses chaussures */
  function accorder(e, f) {
    e.lunettes = f.lunettes !== "aucune" || f.tete === "aero"; e.grille = f.tete === "foot"; e.fiche = f;
    if (e.velo) e.velo.traverse(n => { const p = n.userData && n.userData.tag; if (p === "auto" || p === "plate") n.visible = (p === "auto") === (f.chaussures === "velo"); });
  }
  function poser(e, corps, g, materiau, nom) {   // un maillage accroché à son squelette
    const m = new THREE.SkinnedMesh(g, materiau); m.name = nom; m.frustumCulled = false; m.bind(corps.skeleton, corps.bindMatrix); m.position.copy(corps.position); m.quaternion.copy(corps.quaternion); m.scale.copy(corps.scale); corps.parent.add(m); return m;
  }
  function habiller(e, fiche = {}, fin = 1) {
    const f = completer(fiche), corps = corpsDe(e); accorder(e, f);
    if (e.figurine) { e.figurine.parent.remove(e.figurine); e.figurine.geometry.dispose(); }
    if (e.figurineLoin) { e.figurineLoin.parent.remove(e.figurineLoin); e.figurineLoin.geometry.dispose(); e.figurineLoin = null; }
    return auRepos(e, () => {
      const A = e.atelier = tailler(e, f, corps, undefined, fin), m = e.figurine = poser(e, corps, A.tisser(corps.skeleton), rigide(Coureur.MATERIAU), "figurine"); m.geometry.userData.fin = fin; m.userData.triangles = m.geometry.index.count / 3;
      // (lot 2d) la version allégée, pour le loin : même squelette, même matériau, cachée tant que le jeu ne la demande pas (Coureur : detail(2))
      const ml = e.figurineLoin = poser(e, corps, alleger(m.geometry, .036), m.material, "figurine_loin"); ml.userData.triangles = ml.geometry.index.count / 3; ml.visible = e.niveau === 2; m.visible = e.niveau !== 2; return m; });
  }
  /* une partie du corps seule, pour le vestiaire (essayage.js), qui ne refait que ce qui change : sa forme, prête à être accrochée au squelette. f : la fiche complète */
  const PARTIES = ["torse", "tete", "bras", "jambes"];
  const partie = (e, f, nom, fin) => auRepos(e, () => { const corps = corpsDe(e), g = tailler(e, f, corps, n => n === nom, fin).tisser(corps.skeleton); g.userData.fin = fin; return g; });
  function tailler(e, f, corps, veut, fin = 1) { const a = FINE; FINE = fin; try { return Gb.finesse(fin, () => taillerEn(e, f, corps, veut, fin)); } finally { FINE = a; } }   // fin : 2, tout en plus fin (gabarit.js, finesse), pour le voir de près
  function taillerEn(e, f, corps, veut = () => true, fin = 1) {
    const profil = Object.prototype.hasOwnProperty.call(profilsBD,f.profilBD) ? profilsBD[f.profilBD] : null;
    const inv = new THREE.Matrix4().copy(corps.matrixWorld).invert(), P = nom => V().setFromMatrixPosition(e.os[nom].matrixWorld).applyMatrix4(inv);
    const A = new Atelier(e.os, f, P), peau = f.peau, F = V(0, 0, 1);
    // chaque partie ne lit de la fiche que ce qui la concerne : c'est ainsi que le vestiaire sait ce qu'il doit refaire
    const buste = veut("torse"), haut = buste || veut("bras"), enBas = buste || veut("jambes"), [c1, c2] = haut ? f.couleurs : [], bas = enBas && f.bas, [b1, b2] = enBas ? f.bas_couleurs : [];
    const COUPE = haut && HABITS.HAUTS[f.haut], uni = haut && COUPE.uni && COUPE.uni({ c1, c2, c3: f.couleurs[2] }), MOTIF = haut && (uni ? {} : HABITS.MOTIFS[f.motif]), motif = haut && (uni ? "uni" : f.motif);

    // l'intérieur du haut du corps, à droite ou à gauche : le buste et le trapèze (une bretelle passe par-dessus)
    const trapeze = s => { const ep = P("upperarm_" + (s > 0 ? "l" : "r")), cou = V(s * .085, 1.468, -.004), bout = ep.clone().add(V(-s * .002, -.006, 0)), d = bout.clone().sub(cou); return { cou, bout, long: d.length(), d: d.normalize() }; };
    const dansTrapeze = (s, e) => { const { cou, bout, long, d } = trapeze(s), m = cou.clone().lerp(bout, .5), plus = (COUPE.ep ? COUPE.ep(PI, 1.4) * .8 : 0) + e; return p => { const q = p.clone().sub(m), l = q.dot(d), h = q.addScaledVector(d, -l).length(); return Math.pow(l / (long * (COUPE.fin ? .86 : .74)), 2) + Math.pow(h / (.064 + plus), 2) < 1; }; };
    const epauleDe = s => { const T = dansTrapeze(s, 0); return p => Gb.distTorse(p) < 0 || T(p); };
    /* le torse : une seule surface du cou au bassin ; chaque rangée suit l'os du dos à sa hauteur (il plie sans trou) */
    // TS : le tissu, à la place de la peau ; tout ce qui se pose sur le haut part de lui
    const TS = (u, y, e = 0) => { const q = COUPE.ep ? TO(u, y, e + tissu(f, u, y)) : TO(u, y, e); if (sous && sous(u, y)) q.sous = true; return q; };
    // ce qu'on ne verra jamais : le tissu et son dessin sous la salopette, sous un sac ; sous(u, y) ou null. Rien ne s'y fabrique (vu : les coins pas encore cachés)
    const dessous = buste ? [COUPE, HABITS.BAS[bas], ...[...f.extras].map(k => HABITS.PLUS[k])].map(p => p.cache).filter(Boolean) : [], sous = dessous.length ? (u, y) => dessous.some(c => c(u, y)) : null;
    const surTissu = q => nappe(TS, sous ? Object.assign({}, q, { cache: q.cache ? (u, y) => sous(u, y) || q.cache(u, y) : sous }) : q);
    // à l'intérieur d'un col, on voit la base du cou, pas du tissu ; sauf sous un col qui tombe (fondCol) : l'intérieur du tissu, dans l'ombre
    const auCou = (g, r, c, osDe) => decouper(g, p => p.y > 1.45 ? r - Math.hypot(p.x / .0865, (p.z - .014) / .0835) : -1, c, null, osDe), dansCol = (g, osDe) => !haut || COUPE.col === false ? g : COUPE.fondCol ? auCou(auCou(g, 1, assombrir(c1, COUPE.fondCol), osDe), .84, peau, osDe) : auCou(g, 1, peau, osDe);
    // ce que la coupe laisse voir : la peau d'une encolure ou d'une emmanchure, la manche du maillot sous un gilet ; au bord, une ganse
    const nu = haut && COUPE.nu, colNu = nu && (COUPE.nuEst === "manche" ? c1 : peau), ganses = [], osDos = p => Gb.osTorse(p.y), tailleNette = (g, osDe) => { g = dansCol(g, osDe); if (!nu) return g; const L = [], D = [1, -1].flatMap(s => { const c = s > 0 ? "l" : "r"; return [dansTrapeze(s, .001), p => dansTube(p, P("upperarm_" + c), P("lowerarm_" + c), .052, -.008, 1)]; }); g = decouper(g, nu, colNu, L, osDe); ganses.push(...L.filter(l => l.some(q => !D.some(d => d(q.p))))); return g; };
    if (buste) A.mettre(tailleNette(nappe(COUPE.ep ? (u, y, e) => TO(u, y, e + tissu(f, u, y) * lis(OURLET(u) + .002, OURLET(u) + .028, y)) : TO, Object.assign({ haut: Gb.TORSE.haut, bas: Gb.TORSE.bas, nv: 28, eps: 0, col: peintureTorse(f), lisse: true, cache: (u, y) => sous && sous(u, y) || bas === "short" && y > .845 && y < OURLET(u) - .008 }, TOUR)), osDos), null, null, meta("torse", "torse", { appui: "libre" }));
    const tour = (y0, y1, eps, col, nom, o = {}) => A.mettre(nappe(TO, Object.assign({ haut: y0, bas: y1, nv: 1, eps, col }, TOUR, o)), null, null, meta(nom, "torse"));
    if (buste) {
      const peint = peintureTorse(f), liser = c2 !== c1 ? c2 : f.couleurs[2];
      // la bande élastique du bas : épaisse en bas, elle rejoint le maillot en haut (aucune marche sur le dessus)
      const hO = COUPE.ourlet || HOURLET, cO = COUPE.poignet === "cotes" ? () => assombrir(c1, .84) : (u, y, i, j) => peint(u, OURLET(u) + .02, i, j), libre = COUPE.poignet === "libre";   // d'un ton plus sombre, ou le bas libre d'une chemise
      if (!HABITS.BAS[bas].buste) A.mettre(nappe(TS, Object.assign({}, TOUR, { haut: u => OURLET(u) + hO, bas: u => OURLET(u) - (libre ? .012 : 0), nv: 3, col: cO, fond: COUPE.ep ? (u, y) => -tissu(f, u, y) : 0,
        eps: libre ? .0012 : (u, y) => { const d = (y - OURLET(u)) / hO * .03; return d < .026 ? .0065 - .0035 * d / .026 : .003 - .0025 * (d - .026) / .004; }, bords: { haut: false, bas: true }, lisse: true })), null, null, meta("ourlet", "torse"));
    }
    const o = haut && etabli(A, f, TS, { tour, uni, surTissu, sous, epaule: epauleDe, trapeze: s => dansTrapeze(s, 0), bras: s => P("upperarm_" + (s > 0 ? "l" : "r")) });
    if (buste) {
      if (MOTIF.dessus) MOTIF.dessus(o);
      COUPE.faire(o);
      if (bas === "short") A.mettre(nappe(TO, Object.assign({ haut: u => OURLET(u) + .004, bas: .832, nv: 5, eps: SHORT, col: b1, lisse: true, muet: true }, TOUR)), null, null, meta("short", "torse"));
      if (HABITS.BAS[bas].dos) HABITS.BAS[bas].dos(o);
      if (HABITS.BAS[bas].buste) HABITS.BAS[bas].buste(o);
      for (const k of f.extras) if (HABITS.PLUS[k].faire) HABITS.PLUS[k].faire(o);
      if (profil) volumeBD(A, 0, profil, false);
    }
    /* le cou et la tête */
    if (veut("tete")) {
      A.mettre(fuseau(V(0, 1.450, -.006), V(0, 1.63, .035), F, [[0, .100, .082, peau], [.44, .067, .061, peau], [1, .054, .051, peau]], 10, [false, false]), null, "neck_01");
      faireTete(A, f, fin);
    }

    /* les bras : une épaule ronde, la manche, le poignet, la main */
    if (veut("bras")) for (const [s, c] of [[1, "l"], [-1, "r"]]) {
      const ep = P("upperarm_" + c), co = P("lowerarm_" + c), po = P("hand_" + c);
      const manche = COUPE.fin === .5 && profil ? .566 : COUPE.fin, deuxTons = COUPE.manches && c2 !== c1, colM = deuxTons ? c2 : uni ? c1 : COUPE.fin ? c1 : peau, colPoignet = deuxTons ? c1 : c2, ample = COUPE.ample || 0, sorteP = COUPE.poignet || "bande";
      const bras = profil ? profil.bras : 1;
      const ra = .054 * bras, rb = (profil ? .042 : .046)*bras, rc = (profil ? .041 : .044)*bras, rd = profil ? .031 : .036, am = .008 + ample, rt = t => ra - (ra - rb) * t;
      // l'épaule (23/12) : un deltoïde allongé dans l'axe du bras, qui coiffe le haut de la manche, et le trapèze, du cou à l'épaule, d'un seul tenant (avant, la manche était une boule posée à côté du dos)
      {
        const enPlus = (COUPE.ep ? COUPE.ep(PI, 1.4) : 0) + (COUPE.couvre || 0);   // un haut épais arrondit l'épaule ; un gilet la couvre jusqu'à la manche
        const bosse = (a, dir, x, y, z, os, dedans, coul) => { let g = new THREE.SphereGeometry(1, 12 * FINE, 8 * FINE).scale(x, y, z); g.applyMatrix4(new THREE.Matrix4().compose(a, new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), dir), V(1, 1, 1)));
          if (!dedans && manche) { const Q = g.attributes.position, q = V(), LB = ep.distanceTo(co); for (let i = 0; i < Q.count; i++) { q.fromBufferAttribute(Q, i).sub(ep); const l = q.dot(dir), t = l / LB, r = q.addScaledVector(dir, -l).length(), m = rt(Math.min(1, Math.max(0, t))) + am + .024 * lis(.15, .02, t) - .003 * lis(.10, .17, t); if (r > m) q.multiplyScalar(m / r); q.addScaledVector(dir, l).add(ep); Q.setXYZ(i, q.x, q.y, q.z); } }   // passé l'aisselle, il reste sous la manche : un dessin en fait le tour sans être mangé (Kiki, 30/12)
          g = trier(g, p => dedans ? Gb.distTorse(p) < -.016 : dansTube(p, ep, co, ra + am - .004, (rb - ra) * manche, manche || 1));   // au fond du torse ou dans la manche, rien ne se voit
          const N = g.attributes.normal, n = V(); for (let i = 0; i < N.count; i++) { n.fromBufferAttribute(N, i); const k = n.dot(dir); n.addScaledVector(dir, -.85 * k); if (dedans) n.y = Math.max(n.y, .25); n.normalize(); N.setXYZ(i, n.x, n.y, n.z); }   // les deux bouts se fondent dans la manche et dans le torse : la lumière les lit comme la suite, sinon une écharde d'ombre près de l'aisselle
          g = garderLisse(g); if (dedans) { g.userData.couleurs = Array(g.attributes.position.count).fill(coul); g = dansCol(g); } if (nu && dedans) { const L = []; g = decouper(g, nu, colNu, L); for (const l of L) for (const q of l) q.os = os + c; ganses.push(...L.filter(l => l.some(q => q.p.y > 1.40 && Gb.distTorse(q.p) > .001))); } A.mettre(g, coul, os + c); };
        const dA = co.clone().sub(ep).normalize(), { cou, bout, d: dT, long } = trapeze(s);
        bosse(ep.clone().addScaledVector(dA, .034).add(V(-s * .010, -.002, 0)), dA, .060 * bras + ample * .8, .092, .058 * bras + ample * .8, "upperarm_", false, colM);
        bosse(cou.clone().lerp(bout, .5), dT, .062 + enPlus * .8, long * (COUPE.fin ? .86 : .74), .066 + enPlus * .8, "clavicle_", true, uni || c1);
      }
      let anneauxB = [];
      if (manche >= 1) anneauxB.push([0, ra + am, ra + am, colM], [1, rb + am, rb + am, colM]);
      else if (!manche) anneauxB.push([0, ra, ra, peau], [1, rb, rb, peau]);
      else if (sorteP === "libre") { const r = rt(manche) + am + .007, d = assombrir(colM, .55); anneauxB.push([0, ra + am, ra + am, colM], [manche - .1, rt(manche - .1) + am + .001, rt(manche - .1) + am + .001, colM], [manche, r, r, d], [manche, rt(manche) - .001, rt(manche) - .001, peau], [1, rb, rb, peau]); }
      else if (sorteP === "cotes") { const r = rt(manche) + .009; anneauxB.push([0, ra + am, ra + am, colM], [manche - .13, rt(manche - .13) + am + .001, rt(manche - .13) + am + .001, colM], [manche - .13, r + .002, r + .002, c2], [manche, r, r, c2], [manche, rt(manche), rt(manche), peau], [1, rb, rb, peau]); }
      else anneauxB.push([0, ra + am, ra + am, colM], [manche - .07, ra + am - (ra - rb) * manche, ra + am - (ra - rb) * manche, colM],
        [manche - .07, ra + am * 1.3 - (ra - rb) * manche, ra + am * 1.3 - (ra - rb) * manche, c2], [manche, ra + am * 1.3 - (ra - rb) * manche, ra + am * 1.3 - (ra - rb) * manche, c2],
        [manche, ra - (ra - rb) * manche, ra - (ra - rb) * manche, peau], [1, rb, rb, peau]);
      if(profil && f.haut==="maillot"){
        // Un fin rappel de la troisième teinte sur la bordure de la manche.
        const poignet=anneauxB[2];
        anneauxB.splice(3,0,[manche-.024,poignet[1],poignet[2],f.couleurs[2]]);
      }
      if (profil && manche < 1) {
        anneauxB.splice(-1,0,...[[.66,.051*bras,.055*bras,peau,.002],[.87,.042*bras,.044*bras,peau]].filter(r => r[0] > manche + .02));
      }
      // le dessin continue sur la manche : des rayures d'un bout à l'autre, ou quelques anneaux
      const LB = ep.distanceTo(co), LA = co.distanceTo(po);
      if (MOTIF.anneaux && !uni && !deuxTons && manche >= .5) anneauxB = teinter(anneauxB, MOTIF.anneaux.map(([a, b, k]) => [a, b, f.couleurs[f.ton_sur_ton ? 0 : k - 1]]), colM);
      A.mettre(fuseau(ep, co, F, doux(anneauxB, peau),8,[2,2],false,!!profil), null, "upperarm_" + c);
      if (MOTIF.bras && !deuxTons) {   // la manche mise à plat : t le long du bras, a autour (0 : devant, PI / 2 : dehors, PI : derrière)
        const Y = co.clone().sub(ep).normalize(), Z = F.clone().addScaledVector(Y, -F.dot(Y)).normalize(), X = V(s, 0, 0); X.addScaledVector(Y, -X.dot(Y)).normalize();
        const feuille = (t0, a0) => (x, y, e = 0) => { const t = t0 - y / LB, r = rt(t) + am, a = a0 + x / r, n = X.clone().multiplyScalar(Math.sin(a)).addScaledVector(Z, Math.cos(a)); return { p: ep.clone().addScaledVector(Y, t * LB).addScaledVector(n, r + e), n, os: "upperarm_" + c }; };
        // la même chose sur toute l'épaule : la boule du muscle et le bout arrondi de la manche (t un peu négatif : le haut de l'épaule) ; le plus large des deux est ce qu'on voit
        const ec = V(-s * .010, -.002, 0), rb = .059 * bras + ample * .8, dehorsDe = (t, a) => { const l = t * LB, n = X.clone().multiplyScalar(Math.sin(a)).addScaledVector(Z, Math.cos(a)), h = ec.dot(Y), w = ec.clone().addScaledVector(Y, -h), d = 1 - Math.pow((l - .034 - h) / .092, 2), tube = t > 0 ? rt(t) + am : Math.sqrt(Math.max(0, (ra + am) * (ra + am) - l * l)); let r = 0; if (d > 0) { const b = w.dot(n), q = b * b - w.lengthSq() + rb * rb * d; if (q > 0) r = b + Math.sqrt(q); if (t > 0) r = Math.min(r, rt(t) + am + .024 * lis(.15, .02, t) - .003 * lis(.10, .17, t)); } return ep.clone().addScaledVector(Y, l).addScaledVector(n, Math.max(r, tube, .012)); };
        const epaule = (t0, a0) => { const r0 = Math.max(.03, dehorsDe(t0, a0).sub(ep).addScaledVector(Y, -t0 * LB).length()); return (x, y, e = 0) => { const t = t0 - y / LB, a = a0 + x / r0, p = dehorsDe(t, a), n = dehorsDe(t, a + .05).sub(dehorsDe(t, a - .05)).cross(dehorsDe(t + .015, a).sub(dehorsDe(t - .015, a))).normalize(); if (n.dot(X.clone().multiplyScalar(Math.sin(a)).addScaledVector(Z, Math.cos(a)).addScaledVector(Y, -.3)) < 0) n.negate(); return { p: p.addScaledVector(n, e), n, os: "upperarm_" + c }; }; };
        MOTIF.bras(o, { s, fin: manche, ici: feuille, epaule });
      }
      const gant = f.gants, colG = f.gants_couleur, longG = gant === "longs";
      const sorti = r => { const w = rd + (longG ? .0022 : 0), k = longG ? colG : peau; return [[.945, r, r, assombrir(colPoignet, .55)], [.945, w, w, k], [1, w, w, k]]; };   // la manchette s'arrête avant l'articulation : le poignet en sort, et la base du pouce ne la traverse plus quand la main plie (Kiki, 30/12)
      let anneauxA = manche >= 1 ? sorteP === "cotes" ? [[0, rc + am, rc + am, colM], [.75, rd + am + .004, rd + am + .004, colM], [.82, rd + am, rd + am, colM], [.82, rd + .012, rd + .012, colPoignet], [.945, rd + .011, rd + .011, colPoignet], ...sorti(rd + .011)]
        : [[0, rc + am, rc + am, colM], [.85, rd + am, rd + am, colM], [.85, rd + am + .004, rd + am + .004, colPoignet], [.945, rd + am + .003, rd + am + .003, colPoignet], ...sorti(rd + am + .003)]
        : longG ? [[0, rc, rc, peau], [.80, rc - (rc - rd) * .80, rc - (rc - rd) * .80, peau], [.80, rd + .0075, rd + .0075, eclaircir(colG, .16)], [.86, rd + .0062, rd + .0062, eclaircir(colG, .16)], [.86, rd + .0040, rd + .0040, colG], [1, rd + .0022, rd + .0022, colG]]
        : [[0, rc, rc, peau], [1, rd, rd, peau]];
      if (profil && manche < 1) anneauxA.splice(1,0,[.10,.044*bras,.047*bras,peau,-.002],[.24,.048*bras,.050*bras,peau,-.003],[.52,.038*bras,.040*bras,peau]);
      A.mettre(fuseau(co, po, F, doux(anneauxA),8,[2,true],false,!!profil), null, "lowerarm_" + c);
      main(A, f, c, s, P);
    }

    if (nu && veut("bras") && COUPE.ganse) for (const C of enchainer(ganses, .013)) A.mettre(balayer(C, Gb.ROND(COUPE.ganse[0], 4), COUPE.ganse[1]({ c1, c2, c3: f.couleurs[2], sombre: assombrir }), () => 1, true), null, null, meta("ganse", "torse"));

    /* les jambes */
    if (veut("jambes")) for (const [s, c] of [[1, "l"], [-1, "r"]]) {
      const hi = P("thigh_" + c), ge = P("calf_" + c), ch = P("foot_" + c), bo = P("ball_" + c);
      const jambe = profil ? profil.jambe : 1;
      const rh = .088 * jambe, rg = (profil ? .052 : .062)*jambe, rm = .066*jambe, rcv = .042;
      let anneauxC;
      /* (7/12, lot 2b) le cuissard : une bande de la 2e couleur sur le côté de la cuisse, jusqu'à la bande élastique du bas (fine) */
      const dehors = s > 0 ? 7 : 2, bandeC = k => k === dehors ? b2 : b1, rr = t => rh + .006 - (rh - rg) * t;
      if (bas === "cuissard") anneauxC = [[0, .07, .07, b1], [.13, rr(.13), rr(.13), b1], [.4, rr(.4), rr(.4), b1], [.665, rr(.665), rr(.665), b1], [.665, rr(.665) + .004, rr(.665) + .004, b2],
        [.705, rr(.705) + .004, rr(.705) + .004, b2], [.705, rh - (rh - rg) * .705, rh - (rh - rg) * .705, peau], [1, rg, rg, peau]];
      else if (bas === "short") { const k = t => rh + .017 + .010 * t / .6 - (rh - rg) * t, n = t => rh - (rh - rg) * t; anneauxC = [[0, k(0), k(0), b1], [.63, k(.63), k(.63), b1], [.63, n(.63) - .002, n(.63) - .002, assombrir(b1, .5)], [.63, n(.63), n(.63) + .004, peau, .003], [.82, .0580 * jambe, .0635 * jambe, peau, .003], [.92, .0535 * jambe, .0585 * jambe, peau, .002], [1, rg, rg, peau]]; }
      else anneauxC = [[0, rh + .015, rh + .015, b1], [1, rg + .02, rg + .02, b1]];
      const B = HABITS.BAS[bas], colSo = f.chaussettes_couleur, oj = { f, botte: HABITS.CHAUSSURES[f.chaussures].tige ? .009 : 0, sombre: assombrir, clair: eclaircir, b1, b2, rh, rg, rcv, rr, cote: bandeC, colS: f.chaussettes === "aucune" ? peau : colSo };
      // le cuissard : le haut de la cuisse est une boule centrée sur la hanche, cachée dans le bassin (elle tourne sur elle-même : le bas du dos
      // ne bouge pas quand on pédale), puis la cuisse s'élargit
      // (8/12) la même chose pour tous les bas : le haut de la cuisse est une rotule cachée dans le bassin, la jambe s'élargit ensuite
      // (avant, le short et le pantalon commençaient en grosse bosse qui sortait par-dessus le maillot)
      if (B.cuisse) anneauxC = B.cuisse(oj);
      else if (bas !== "cuissard") { const a0 = anneauxC[0], a1 = anneauxC[1], t = bas === "short" ? .3 : .22, rr0 = a0[1] + (a1[1] - a0[1]) * t / a1[0];
        anneauxC = [[0, .072, .072, a0[3]], [t, rr0, rr0, a0[3]], ...anneauxC.slice(1)]; }
      if (profil && bas === "cuissard") {
        anneauxC[2] = [.4,rr(.4)*1.02,rr(.4)*1.11,b1,.004];
        anneauxC.splice(-1,0,[.80,.0585*jambe,.064*jambe,peau,.003],[.91,.0535*jambe,.0590*jambe,peau,.004]);
      }
      // la jambe mise à plat : sur(quel os)(t, a, e), t le long de l'os, a autour (0 devant, PI / 2 dehors, PI derrière) ; poseJ : une pièce entre deux lignes a0(t) et a1(t)
      const surface = (D, E, L, os) => { const LJ = E.distanceTo(D), Y = E.clone().sub(D).normalize(), Z = F.clone().addScaledVector(Y, -F.dot(Y)).normalize(), X = V(s, 0, 0); X.addScaledVector(Y, -X.dot(Y)).normalize();
        return (t, a, e = 0) => { let i = 0; while (i < L.length - 2 && L[i + 1][0] <= t) i++; const p = L[i], q = L[i + 1], k = Math.max(0, Math.min(1, (t - p[0]) / Math.max(1e-6, q[0] - p[0]))), m = j => (p[j] || 0) + ((q[j] || 0) - (p[j] || 0)) * k, n = X.clone().multiplyScalar(Math.sin(a) / m(1)).addScaledVector(Z, Math.cos(a) / m(2)).normalize();
          return { p: D.clone().addScaledVector(Y, t * LJ).addScaledVector(X, s * m(5) + m(1) * Math.sin(a)).addScaledVector(Z, m(4) + m(2) * Math.cos(a)).addScaledVector(n, e), n, os }; }; };
      const poseJ = S => (t0, t1, nv, a0, a1, e, col, bords = false) => A.mettre(nappe((x, t, k) => S(t, a0(t) + (a1(t) - a0(t)) * x, k), { u0: 0, u1: 1, nu: 4, haut: t0, bas: t1, nv, eps: e, col, bords, lisse: true }), null, null, meta("piece", "jambe"));
      const doC = doux(anneauxC); if (B.surCuisse) { const S = surface(hi, ge, doC, "thigh_" + c); B.surCuisse(Object.assign({}, oj, { s, piece: poseJ(S), sur: S, bouton: (p, r, co) => A.mettre(placer(new THREE.CylinderGeometry(r, r, .003, 8).rotateX(PI / 2), repere(p)), co, p.os, meta("bouton", "jambe")) })); }
      A.mettre(fuseau(hi, ge, F, doC,10,[false,2],false,!!profil), null, "thigh_" + c); A.mettre(trier(en(boule(.073, 1), hi.x, hi.y, hi.z), p => dansTube(p, hi, ge, anneauxC[0][1] - .004, (anneauxC[1][1] - anneauxC[0][1]) / anneauxC[1][0] * .1, .1)), anneauxC[0][3], "thigh_" + c);
      const sock = f.chaussettes, SO = HABITS.CHAUSSETTES[sock], colS = colSo, ts = SO.ts < 1 && B.hautes ? B.hautes : SO.ts, mol = t => t < .3 ? rg + (rm - rg) * (t / .3) : rm - (rm - rcv) * ((t - .3) / .7);
      let anneauxM = [];
      if (bas === "pantalon") { const l = eclaircir(b1, .13), so = sock === "aucune" ? peau : colS, g = oj.botte; anneauxM = [[0, rg + .02, rg + .02, b1], [.18, rm + .009, rm + .011, b1, -.006], [.45, rm + .001, rm + .005, b1, -.006], [.83, rcv + .017 + g * .6, rcv + .020 + g * .6, b1, -.004 + g * .5], [.83, rcv + .022 + g * .6, rcv + .025 + g, l, -.004 + g * .5], [.905, rcv + .021 + g * .6, rcv + .024 + g, l, -.004 + g * .5], [.905, rcv - .005, rcv - .002, so, -.004], [1, rcv - .006, rcv - .003, so, -.002]]; if (s < 0) anneauxM = teinter(anneauxM, [[.735, .785, b2]], b1); }   // à droite, la pince qui garde le pantalon loin de la chaîne
      else {
        /* (lot 2c) le mollet galbé : il gonfle vers l'arrière sous le genou, puis s'affine en tendon d'Achille au-dessus du talon
           (plat d'avant en arrière, tiré vers l'arrière) ; la chaussette suit le même galbe */
        const G = [[0, .062, .062, 0], [.12, .066, .068, -.006], [.27, .068, .074, -.013], [.43, .062, .064, -.01], [.6, .052, .048, -.006], [.8, .041, .034, -.006], [1, .042, .04, -.002]];
        if (profil) {
          /* (24/12) de dos, la jambe se lit à sa silhouette : le genou se resserre, le mollet gonfle (son bord du dehors plus haut, celui du dedans plus bas et plus rond), la cheville est fine */
          G.splice(0, G.length, [0,.052,.055,.003,0], [.08,.053,.059,-.002,0], [.20,.068,.076,-.013,.005], [.33,.069,.078,-.016,-.005], [.46,.055,.063,-.013,-.004], [.62,.040,.044,-.008,0], [.8,.030,.032,-.006,0], [1,.032,.035,-.002,0]);
          for (const r of G) if (r[0] < .8) { r[1]*=jambe; r[2]*=jambe; r[4]*=-s; }
          G.splice(0, G.length, ...doux(G.map(([t, x, z, d, e]) => [t, x, z, 0, d, e])).map(([t, x, z, , d, e]) => [t, x, z, d, e]));
        }
        const galbe = t => { let i = 0; while (i < G.length - 2 && G[i + 1][0] < t) i++; const [t0, x0, z0, d0, e0 = 0] = G[i], [t1, x1, z1, d1, e1 = 0] = G[i + 1], k = Math.max(0, Math.min(1, (t - t0) / (t1 - t0)));
          return [x0 + (x1 - x0) * k, z0 + (z1 - z0) * k, d0 + (d1 - d0) * k, e0 + (e1 - e0) * k]; };
        const an = (t, plus, col) => { const [x, z, d, e] = galbe(t); return [t, x + plus, z + plus, col, d, e]; };
        for (const [t] of G) if (t < ts) anneauxM.push(an(t, 0, peau));
        // la chaussette (30/12, Kiki : « horribles, la forme est tellement bizarre ») : elle épouse la jambe ; en haut un bord-côte rond, sans évasement
        if (ts <= 1) { const b = SO.bord, cote = nuance(colS); anneauxM.push(an(ts, 0, peau), an(ts, .0025, cote), an(ts + .010, .0052, cote), an(ts + b, .0052, cote), an(ts + b + .008, .0036, colS)); for (const [t] of G) if (t > ts + b + .012) anneauxM.push(an(t, .0036, colS));
          if (SO.raies) anneauxM = teinter(anneauxM, SO.raies.map(([a, h]) => [ts + a, ts + h, f.couleurs[0]]), colS); }
        // le pli derrière le genou : de près seulement (à la distance du jeu, il serait plus fin qu'un point et pétillerait)
        if (profil && FINE > 1 && !B.mollet && ts > .1) { const Y = ch.clone().add(V(0, .02, 0)).sub(ge), LJ = Y.length(); Y.normalize(); const Z = F.clone().addScaledVector(Y, -F.dot(Y)).normalize(), X = Y.clone().cross(Z), os = "calf_" + c, col = assombrir(peau, .8);
          const sur = (t, a) => { const [x, z, d, q] = galbe(t), n = X.clone().multiplyScalar(Math.sin(a) / x).addScaledVector(Z, Math.cos(a) / z).normalize(); return { p: ge.clone().addScaledVector(Y, t * LJ).addScaledVector(X, q + x * Math.sin(a)).addScaledVector(Z, d + z * Math.cos(a)).addScaledVector(n, .0012), n, os }; };
          const P = Array.from({ length: 9 }, (_, k) => { const u = k / 4 - 1; return sur(.045 - .018 * u * u, PI + .62 * u); });
          A.mettre(Gb.balayer(P, Gb.RUBAN(.0032, .0004), col, k => Math.sin(PI * (k + .5) / P.length) ** .7), null, null, meta("pli", "jambe")); }
        Object.assign(oj, { galbe: an, mollet: anneauxM });
        if (B.mollet) anneauxM = B.mollet(oj);
      }
      if (B.surMollet) { const S = surface(ge, ch.clone().add(V(0, .02, 0)), anneauxM, "calf_" + c); B.surMollet(Object.assign({}, oj, { s, piece: poseJ(S), sur: S, bouton: (p, r, co) => A.mettre(placer(new THREE.CylinderGeometry(r, r, .003, 8).rotateX(PI / 2), repere(p)), co, p.os, meta("bouton", "jambe")) })); }
      A.mettre(fuseau(ge, ch.clone().add(V(0, .02, 0)), F, anneauxM,10,[2,true],false,!!profil), null, "calf_" + c);
      chaussure(A, f, c, s, ch, bo);
    }
    return A;
  }

  /* ---------- la main : une paume galbée, quatre doigts et un pouce, d'une seule peau qui plie avec les os ----------
     boyau(anneaux, n) : une peau tendue sur une suite d'anneaux { p, x, z, rx, rz, c, os, os2, w } (son milieu, ses deux axes, ses deux rayons, sa couleur, l'os qu'il suit et la part du deuxième) ;
     deux anneaux au même endroit font une marche (le bord d'une mitaine). Le bout est fermé, arrondi. */
  function boyau(R, n = 6) {
    const pos = [], nor = [], cou = [], o1 = [], o2 = [], w2 = [], q = (r, k) => { const a = (k + .5) / n * 2 * PI; return r.p.clone().addScaledVector(r.x, r.rx * Math.sin(a)).addScaledVector(r.z, r.rz * Math.cos(a)); };
    const nm = (r, k) => { const a = (k + .5) / n * 2 * PI; return r.x.clone().multiplyScalar(Math.sin(a) / r.rx).addScaledVector(r.z, Math.cos(a) / r.rz).normalize(); };
    const met = (r, p, m, c) => { pos.push(p.x, p.y, p.z); nor.push(m.x, m.y, m.z); cou.push(c); o1.push(r.os); o2.push(r.os2 || r.os); w2.push(r.os2 ? r.w : 0); };
    for (let i = 0; i < R.length - 1; i++) { const a = R[i], b = R[i + 1], e = b.p.clone().sub(a.p), marche = e.length() < .0015, axe = marche ? a.x.clone().cross(a.z).multiplyScalar(b.rx < a.rx ? -1 : 1) : null;
      for (let k = 0; k < n; k++) { const k2 = (k + 1) % n, A = q(a, k), B = q(a, k2), C = q(b, k2), D = q(b, k), N = (r, h) => marche ? axe : nm(r, h);
        for (const [r, P, h] of [[a, A, k], [a, B, k2], [b, C, k2], [a, A, k], [b, C, k2], [b, D, k]]) met(r, P, N(r, h), a.c); } }
    const f = R[R.length - 1], av = f.p.clone().sub(R[R.length - 2].p).normalize(), bout = f.p.clone().addScaledVector(av, f.pointe == null ? Math.min(f.rx, f.rz) * .55 : f.pointe);
    for (let k = 0; k < n; k++) { const k2 = (k + 1) % n, m = h => nm(f, h).multiplyScalar(.6).add(av).normalize(); met(f, q(f, k), m(k), f.c); met(f, q(f, k2), m(k2), f.c); met(f, bout, av, f.c); }
    // tout regarde dehors, à la main gauche comme à la droite
    const u = V(pos[3] - pos[0], pos[4] - pos[1], pos[5] - pos[2]).cross(V(pos[6] - pos[0], pos[7] - pos[1], pos[8] - pos[2])), dehors = q(R[0], 0).sub(R[0].p);
    if (u.dot(dehors) < 0) for (let i = 0; i < pos.length / 3; i += 3) { for (const [T, d] of [[pos, 3], [nor, 3], [cou, 1], [o1, 1], [o2, 1], [w2, 1]]) for (let e = 0; e < d; e++) { const t = T[(i + 1) * d + e]; T[(i + 1) * d + e] = T[(i + 2) * d + e]; T[(i + 2) * d + e] = t; } }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); Object.assign(g.userData, { normales: nor, couleurs: cou, os: o1, os2: o2, w2 }); return g;
  }
  function main(A, f, c, s, P) {
    const W = P("hand_" + c), m1 = P("middle_01_" + c), F = m1.clone().sub(W).normalize(), L = P("index_01_" + c).sub(P("pinky_01_" + c)); L.addScaledVector(F, -L.dot(F)).normalize();   // F : vers les doigts ; L : vers l'index
    const N = s > 0 ? L.clone().cross(F) : F.clone().cross(L), sorte = f.gants, peau = f.peau, G = f.gants_couleur, nue = sorte === "aucun", H = "hand_" + c, cP = nue ? peau : G, cD = sorte === "longs" ? G : peau, e = nue ? 0 : .0012;
    const dans = p => { const d = p.clone().sub(W); return [d.dot(F), d.dot(N), d.dot(L)]; }, K = ["index", "middle", "ring", "pinky"].map(d => ({ d, J: [1, 2, 3].map(k => P(d + "_0" + k + "_" + c)) })), l0 = (dans(K[0].J[0])[2] + dans(K[3].J[0])[2]) / 2, pente = (dans(K[0].J[0])[0] - dans(K[3].J[0])[0]) / (dans(K[0].J[0])[2] - dans(K[3].J[0])[2]);
    // la paume : du poignet aux phalanges, plus large et plus fine vers les doigts, coupée en biais comme la ligne des phalanges
    const an = (ff, rx, rz, l, biais, n0 = 0, plus = {}) => Object.assign({ p: W.clone().addScaledVector(F, ff).addScaledVector(L, l).addScaledVector(N, n0), x: L.clone().addScaledVector(F, pente * biais).normalize(), z: N, rx: rx + e, rz: rz + e, c: cP, os: H }, plus), lp = l0 * .6;
    // le poignet : la peau (ou le gant long) continue celle du bras ; une mitaine a son bord net, et sa bande
    const cB = eclaircir(G, .28), long = sorte === "longs", haut = nue || long ? [an(-.014, nue ? .0302 : .0318, nue ? .0302 : .0318, 0, 0, 0, { os: "lowerarm_" + c }), an(.014, nue ? .0312 : .0325, nue ? .0280 : .0296, 0, 0)]
      : [an(.002, .0270, .0270, 0, 0, 0, { c: cB }), an(.002, .0350, .0335, 0, 0, 0, { c: cB }), an(.021, .0350, .0300, lp * .3, 0)];
    A.mettre(boyau([...haut, an(.052, .0425, .0265, lp, .2, -.001), an(.086, .0480, .0245, l0, .8), an(.108, .0470, .0195, l0, 1, .001, { pointe: .006 })], 10), null, H, { nom: "main" });
    // le dos du gant : une pièce plus claire, et la patte qui serre le poignet
    if (!nue && !long) { const M = new THREE.Matrix4().makeBasis(F.clone(), L.clone().multiplyScalar(-1), N).setPosition(W.clone().addScaledVector(F, .066).addScaledVector(L, l0 * .8).addScaledVector(N, .0235)); if (M.determinant() < 0) M.scale(V(1, -1, 1)); A.mettre(placer(pave(.040, .034, .007, .003), M), cB, H, { nom: "piece" }); }
    // les doigts : chacun ses trois phalanges, la jointure un peu plus large
    const doigt = (J, r, os, cols, long) => { const u = [J[1].clone().sub(J[0]).normalize(), J[2].clone().sub(J[1]).normalize()]; u.push(u[1]); const B = u.map(d => { const z = N.clone().addScaledVector(d, -N.dot(d)).normalize(); return { z, x: d.clone().cross(z).normalize() }; });
      const a = (j, t, k, c0, o2, w) => { const l = j < 2 ? J[j + 1].distanceTo(J[j]) : long; return { p: J[j].clone().addScaledVector(u[j], l * t), x: B[j].x, z: B[j].z, rx: r * k, rz: r * k, c: c0, os: os[j], os2: o2, w }; };
      const [c1, c2] = cols, bord = c1 !== c2, L_ = [Object.assign(a(0, -.25, .98, c1), { os: H }), a(0, .12, 1.04, c1, H, .35)];
      if (bord) L_.push(a(0, .50, 1.12, eclaircir(c1, .28)), a(0, .62, 1.12, c2), a(0, .62, 1.0, c2));   // l'ourlet de la mitaine, puis le doigt nu
      L_.push(Object.assign(a(1, 0, 1.0, c2, os[0], .5)), Object.assign(a(2, 0, .94, c2, os[1], .5)), Object.assign(a(2, .60, .90, c2)), Object.assign(a(2, .94, .60, c2)));   // le bout du doigt est rond (avant : coupé net)
      return boyau(L_, 6); };
    K.forEach(({ d, J }, i) => { const r = [.0126, .0128, .0124, .0112][i]; A.mettre(doigt(J, r + e * .5, [1, 2, 3].map(k => d + "_0" + k + "_" + c), sorte === "mitaines" ? [G, peau] : [cD, cD], [.024, .026, .025, .021][i]), null, H, { nom: "main" }); });
    // le pouce : il sort du gras de la main
    const T = [1, 2, 3].map(k => P("thumb_0" + k + "_" + c)), to = k => "thumb_0" + k + "_" + c, uT = [T[1].clone().sub(T[0]).normalize(), T[2].clone().sub(T[1]).normalize()], cadre = d => { const z = N.clone().addScaledVector(d, -N.dot(d)).normalize(); return { x: d.clone().cross(z).normalize(), z }; }, B = uT.map(cadre), cT = sorte === "mitaines" ? peau : cD;
    const t = (p, b, r, c0, os, os2, w, x = {}) => Object.assign({ p, x: b.x, z: b.z, rx: r, rz: r, c: c0, os, os2, w }, x), L3 = [t(T[0].clone().addScaledVector(uT[0], long ? -.010 : -.014), B[0], long ? .0150 : .0215, cP, H), t(T[0].clone().addScaledVector(uT[0], .012), B[0], .0198, cP, to(1), H, .3)];
    if (sorte === "mitaines") L3.push(t(T[0].clone().lerp(T[1], .82), B[0], .0174, peau, to(1)));
    L3.push(t(T[1], B[1], .0152, cT, to(2), to(1), .5), t(T[2], B[1], .0140, cT, to(3), to(2), .5), t(T[2].clone().addScaledVector(uT[1], .011), B[1], .0143, cT, to(3)), t(T[2].clone().addScaledVector(uT[1], .023), B[1], .0094, cT, to(3)));   // la pulpe, puis un bout rond
    A.mettre(boyau(L3, long ? 8 : 6), null, H, { nom: "main" });
  }

  /* ---------- la chaussure ----------
     (30/12, Kiki : « à refaire ») une vraie forme de pied : S(a, t) un point du dessus, a de 0 (son côté droit) à PI (son côté gauche) en passant par le cou-de-pied, t du talon (0) à la pointe (1). Le talon est droit, le bout rond et
     relevé, la pointe tirée vers le gros orteil. L'arrière monte plus haut que la chaussure, puis il est coupé net par la ligne de l'ouverture (decouper) : la cheville entre dedans, avec son bourrelet autour. */
  const T_PIED = [0, .015, .05, .11, .19, .27, .34, .41, .48, .56, .64, .72, .80, .87, .93, .97, .992, 1];
  const PIED = { large: Gb.douce([[0, .0335], [.12, .0352], [.30, .0362], [.45, .0395], [.62, .0440], [.74, .0440], [.88, .0400], [1, .0330]]), haut: Gb.douce([[0, .090], [.26, .098], [.36, .086], [.45, .070], [.56, .053], [.70, .040], [.84, .030], [1, .019]]) };   // le pied nu, le même pour toutes
  function chaussure(A, f, c, s, ch, bo) {
    const os = "foot_" + c, jambe = "calf_" + c, col = f.chaussures_couleur, CH = HABITS.CHAUSSURES[f.chaussures], z0 = ch.z - .044, lg = bo.z + .083 - z0, X = (ch.x + bo.x) / 2, hs = CH.semelle[1], met = (g, coul, nom, p = os) => A.mettre(g, coul, p, meta(nom || "chaussure", "libre"));
    const rond = (t, a, n) => t < a ? Math.pow(Math.max(0, 1 - Math.pow(1 - t / a, n)), 1 / n) : 1, LARGE = Gb.douce(CH.large || [[0, .0435], [.12, .0450], [.30, .0440], [.45, .0445], [.62, .0485], [.74, .0480], [.88, .0425], [1, .0360]]), HAUT = Gb.douce(CH.haut); let W = LARGE, H = HAUT, dansLaChaussure = 0;
    const large = t => W(t) * Math.min(rond(t, CH.talon || .16, 2.1), rond(1 - t, .20, 2)), axe = t => -s * .0085 * lis(.45, 1, t) + s * .002 * lis(.3, .6, t) * lis(.95, .6, t), leve = t => .011 * Math.pow(Math.max(0, (t - .66) / .34), 2) + (CH.cambre || 0) * lis(.60, .28, t), dessusSemelle = t => hs + (CH.compense || 0) * lis(.66, .08, t);
    const Z = CH.galbe || 0, P0 = (a, t) => { const h = H(t) * rond(1 - t, .13, 2.4), k = Math.cos(a), q = Math.max(0, Math.sin(a)), y = h * Math.pow(q, .42 + .26 * lis(.25, .7, t)), ar = Z * lis(.34, 0, t), w = large(t) * (1 - ar * (.17 * lis(.030, .095, y) + .10 * lis(.022, 0, y)));
      return V(X + axe(t) + w * Math.sign(k) * Math.pow(Math.abs(k), .86), dessusSemelle(t) - .003 + leve(t) + y, z0 + lg * t + dansLaChaussure * .009 * lis(.30, 0, t) + ar * (.017 * lis(.030, .105, y) + .006 * lis(.024, 0, y))); };
    const haut = CH.tige || 0, S = (a, t, e = 0) => { const p = P0(a, t), da = P0(Math.min(PI, a + .02), t).sub(P0(Math.max(0, a - .02), t)), dt = P0(a, Math.min(1, t + .008)).sub(P0(a, Math.max(0, t - .008))), n = da.cross(dt); if (n.lengthSq() < 1e-14) n.set(0, .2, t < .5 ? -1 : 1); n.normalize(); if (n.dot(V(p.x - X, .02, (t - .5) * .05)) < 0) n.negate();
      return Object.assign({ p: p.addScaledVector(n, e), n, os }, haut ? { os2: jambe, w2: .5 * lis(.082, haut, p.y) } : null); };   // une tige montante suit à moitié la jambe
    const R = T_PIED, N = R.length - 1, T = j => { const i = Math.min(N - 1, Math.floor(j)); return R[i] + (R[i + 1] - R[i]) * (j - i); }, dehors = a => s > 0 ? a : PI - a;
    // le dessus ; peint(t, a) sa couleur case par case (a : 0 dehors, PI dedans) ; ouvre(t) la hauteur de l'ouverture (rien : pas d'ouverture)
    // le pied, dans une chaussure basse : on voit la chaussette (ou la cheville) descendre dedans ; ouvre(t) : la hauteur de l'ouverture (rien n'est fait plus bas) ; sans elle, tout le pied, sous des brides
    const pied = (coul, ouvre) => { const entier = !ouvre; if (!entier) { W = PIED.large; H = PIED.haut; dansLaChaussure = 1; } met(entier ? nappe((a, j, e) => S(a, T(j), e), { u0: 0, u1: PI, nu: 12, haut: 0, bas: N, nv: N, eps: 0, bords: false, lisse: true, col: coul })
      : nappe((a, t, e) => S(a, t, e), { u0: .12, u1: PI - .12, nu: 8, haut: 0, bas: .48, nv: 6, eps: 0, cache: (a, t) => S(a, t).p.y < Math.min(.09, ouvre(t)) - .010, bords: false, lisse: true, col: coul }), null, "pied", null); W = LARGE; H = HAUT; dansLaChaussure = 0; };
    const angle = (t, p) => Math.asin(Math.pow(p, 1 / (.42 + .26 * lis(.25, .7, t))));   // l'angle a où l'on est à la part p de la hauteur (0 la semelle, 1 le dessus)
    const dessus = (peint, ouvre, bourrelet) => { let g = nappe((a, j, e) => S(a, T(j), e), { u0: 0, u1: PI, nu: 12, haut: 0, bas: N, nv: N, eps: 0, bords: false, lisse: true, col: (a, j, i, k) => peint((R[k] + R[k + 1]) / 2, dehors(a)) });
      if (ouvre) { const L = [], d = p => p.y - ouvre((p.z - z0) / lg), w = p => haut ? { os, os2: jambe, w2: .5 * lis(.082, haut, p.y) } : { os }; g = decouper(g, d, null, L, w); const C = enchainer(L, .011).sort((a, b) => b.length - a.length)[0];
        if (C) { if (C[0].p.distanceTo(C[C.length - 1].p) < .02) C.push(C[0], C[1]); const m = C.reduce((v, q) => v.add(q.p), V()).multiplyScalar(1 / C.length), F = new Gb.Fabrique(), noir = { p: V(m.x, m.y - .012, m.z), n: V(0, 1, 0), os };   // le noir de l'ouverture, puis le bourrelet
          for (let k = 0; k < C.length - 1; k++) F.tri(noir, C[k], C[k + 1], "#24222A", V(0, 1, 0), true); met(F.fin(), null, "ouverture", null); met(balayer(C, Gb.ROND(bourrelet[0], 4), bourrelet[1], () => 1, true), null, "bourrelet", null); } }
      met(g, null, "chaussure", null); };
    // une bande posée dessus, de t0 à t1 et de a0 à a1 (0 dehors, PI dedans) ; un point ; un cordon le long de points [t, a]
    const bande = (t0, t1, a0, a1, e, coul, biais = 0, fond = 0) => { const [u0, u1] = s > 0 ? [a0, a1] : [PI - a1, PI - a0]; met(nappe((a, t, x) => S(a, t + biais * (dehors(a) - PI / 2), x), { u0, u1, nu: 8, haut: t0, bas: t1, nv: 1, eps: e, fond, col: coul, bords: true, lisse: true }), null, "sangle", null); };
    const sur = (t, a, e = 0) => S(dehors(a), t, e), cordon = (L, r, coul) => { const q = []; for (let i = 0; i < L.length - 1; i++) for (let k = 0; k < 2; k++) { const h = k / 2; q.push(sur(L[i][0] + (L[i + 1][0] - L[i][0]) * h, L[i][1] + (L[i + 1][1] - L[i][1]) * h, r * .8)); } q.push(sur(...L[L.length - 1], r * .8)); met(balayer(q, Gb.ROND(r, 3), coul, () => 1, true), null, "lacet", null); };
    const lacets = (t0, t1, n, ecart, r, coul) => { for (let i = 0; i < n; i++) { const t = t0 + (t1 - t0) * i / Math.max(1, n - 1), g = i % 2 ? 1 : -1; cordon([[t + .022, PI / 2 - g * ecart], [t, PI / 2 + g * ecart]], r, coul); } };
    // la languette, qui dépasse contre la jambe ; h sa hauteur, a sa demi-largeur (un angle)
    const langue = (h, a, coul, t = .43) => met(nappe((u, v, e) => { const q = S(PI / 2 + u, t, .0015 + e), k = v * v; q.p.y += h * v; q.p.z -= h * .42 * k; return q; }, { u0: -a, u1: a, nu: 4, haut: 1, bas: 0, nv: 2, eps: .0032, fond: 0, col: coul, bords: { haut: true, bas: false }, lisse: true }), null, "langue", null);
    // une pièce posée entre deux lignes a0(t) et a1(t) (0 dehors, PI dedans)
    const piece = (t0, t1, nv, a0, a1, e, coul) => met(nappe((x, t, k) => { const p = a0(t), q = a1(t); return S(dehors(p + (q - p) * x), t, k); }, { u0: 0, u1: 1, nu: 3, haut: t0, bas: t1, nv, eps: e, col: coul, bords: false, lisse: true }), null, "sangle", null);
    // une barre en biais sur le flanc g (0 dehors, 1 dedans), de la part p0 à la part p1 de sa hauteur ; une boucle carrée autour de (t, a)
    const barre = (t, l, p0, p1, g, e, coul, biais = .13) => met(nappe((x, v, k) => { const q = t + l * x + biais * v, a = angle(q, p0 + (p1 - p0) * v); return S(dehors(g ? PI - a : a), q, k); }, { u0: 0, u1: 1, nu: 1, haut: 1, bas: 0, nv: 4, eps: e, col: coul, bords: false, lisse: true }), null, "sangle", null);
    const lacet = (t, l, a, e, coul) => met(nappe((u, v, k) => S(PI / 2 + u, t + v, k), { u0: -a, u1: a, nu: 3, haut: 0, bas: l, nv: 1, eps: e, fond: 0, col: coul, bords: { haut: true, bas: true, gauche: false, droite: false }, lisse: true }), null, "lacet", null);   // un lacet plat, bien en travers
    const boucle = (t, a, dt, da, r, coul) => { const q = [[-1, -1], [1, -1], [1, 1], [-1, 1], [-1, -1], [1, -1]].map(([x, y]) => sur(t + x * dt, a + y * da, .0085)); met(balayer(q, Gb.ROND(r, 4), coul, () => 1, true), null, "molette", null); };
    // le talon : un bloc sous l'arrière de la semelle, à sa forme
    const talon = (t1, h, coul) => { const F = new Gb.Fabrique(), q = [], n = 7, bas = V(X, 0, z0 + lg * t1 * .5); for (let i = -n; i <= n; i++) { const t = t1 * (1 - Math.cos(Math.abs(i) / n * PI / 2)); q.push(V(X + axe(t) + Math.sign(i) * (large(t) + .001), 0, z0 - .002 + lg * t)); } q.push(q[0].clone());
      for (let i = 0; i < q.length - 1; i++) { const [a, b] = [q[i], q[i + 1]], m = V(b.z - a.z, 0, a.x - b.x).normalize(); if (m.dot(a.clone().add(b).multiplyScalar(.5).sub(bas)) < 0) m.negate(); const p = (v, y) => ({ p: V(v.x, y, v.z), n: m, os }), [A0, B0, A1, B1] = [p(a, h), p(b, h), p(a, 0), p(b, 0)]; for (let L of [[A0, B0, B1], [A0, B1, A1]]) { if (L[1].p.clone().sub(L[0].p).cross(L[2].p.clone().sub(L[0].p)).dot(m) < 0) L = [L[0], L[2], L[1]]; F.tri(...L, coul, null, true); } }
      met(F.fin(), null, "talon"); };
    // la semelle : la même silhouette, son bord (deux couleurs si l'on veut), son dessous
    const semelle = (coul, flanc = coul, deborde = .0035) => { const bord = (u, k) => { const t = (1 - Math.cos(u)) / 2; return V(X + axe(t) + Math.sign(Math.sin(u)) * (large(t) + deborde) * k, 0, z0 - deborde + (lg + 2 * deborde) * t); }, E = [[1, hs + .001], [1.02, hs * .5], [.97, 0], [0, 0]], R0 = deborde > .004 ? 1 : 0;   // R0 : le dessus de la semelle, là où elle dépasse assez pour qu'on voie dedans
      const f1 = (u, j) => { if (j < 0) { const q = f1(u, 0), k = 1 + .14 * j; q.p.x = X + axe((1 - Math.cos(u)) / 2) + (q.p.x - X - axe((1 - Math.cos(u)) / 2)) * k; q.p.z = z0 + lg / 2 + (q.p.z - z0 - lg / 2) * k; q.n = V(0, 1, 0); return q; }
        const i = Math.min(2, Math.floor(j)), h = j - i, [k0, y0] = E[i], [k1, y1] = E[i + 1], k = k0 + (k1 - k0) * h, t = (1 - Math.cos(u)) / 2, p = bord(u, k); p.y = y0 + (y1 - y0) * h + leve(t) + (CH.compense || 0) * lis(.66, .08, t) * (i ? 0 : 1 - h * .55); if (i === 1) p.y += (CH.compense || 0) * lis(.66, .08, t) * .45 * (1 - h); if (i === 2) p.z = z0 + lg * t; const n = j > 2 ? V(0, -1, 0) : V(Math.sin(u) / .09, 0, -Math.cos(u) / .5).normalize(); return { p, n, os }; };
      met(nappe(f1, { u0: 0, u1: 2 * PI, nu: 20, boucle: true, haut: -R0, bas: 3, nv: 3 + R0, eps: 0, cache: R0 && !CH.brides ? (u, j) => j <= 0 && Math.abs(Math.cos(u)) < .85 : null, col: (u, j, i, k) => k < R0 ? assombrir(coul, .82) : k - R0 === 1 ? flanc : coul, bords: false, lisse: true }), null, "semelle", null);
      if (CH.filet) { const [y0, y1, c] = CH.filet, f2 = (u, y) => { const t = (1 - Math.cos(u)) / 2, p = bord(u, 1.028); p.z += (t - .5) * .003; p.y = y + leve(t); return { p, n: V(Math.sin(u) / .09, 0, -Math.cos(u) / .5).normalize(), os }; }; met(nappe(f2, { u0: 0, u1: 2 * PI, nu: 20, boucle: true, haut: y1, bas: y0, nv: 1, eps: 0, col: c(col), bords: false, lisse: true }), null, "sangle", null); } };
    // une bride à la même hauteur tout autour du talon, d'un côté de t à l'autre : y sa hauteur, l sa largeur
    const contour = (t1, y, l, e, coul) => { const h = (t, y) => { const q = Math.min(1, y / (H(t) * rond(1 - t, .13, 2.4))); return Math.asin(Math.pow(q, 1 / (.42 + .26 * lis(.25, .7, t)))); }, f1 = (u, v, x) => { const t = t1 * (1 - Math.cos(u)) / 2, a = h(t, v + (typeof y === "function" ? y(t) : y)); return S(u < PI ? a : PI - a, t, x); }; met(nappe(f1, { u0: PI, u1: 3 * PI, nu: 20, haut: l / 2, bas: -l / 2, nv: 1, eps: e, fond: -.003, col: coul, bords: { haut: true, bas: true }, lisse: true }), null, "sangle", null); };
    semelle(CH.semelle[0], CH.semelle[2], CH.deborde);
    CH.faire({ f, col, s, met, dessus, pied, langue, piece, barre, boucle, lacet, talon, angle, bande, contour, cordon, lacets, sur, sombre: assombrir, clair: eclaircir, colS: f.chaussettes_couleur, nu: f.chaussettes === "aucune", clarte: new THREE.Color(col).getHSL({}).l,
      rond: (t, a, r, h, coul, coul2) => { const M = repere(sur(t, a, h / 2)); met(placer(new THREE.CylinderGeometry(r * .92, r, h, 9 * FINE).rotateX(PI / 2), M), coul, "molette"); if (coul2) met(placer(new THREE.CircleGeometry(r * .6, 9 * FINE).translate(0, 0, h / 2 + .0006), M), coul2, "molette"); },
      pave: (t, y, a, b, d, r, coul) => met(en(pave(a, b, d, r), X + axe(t), y, z0 + lg * t), coul, "talon"), boule: (t, x, y, r, coul, sy = .8) => met(en(boule(r, 1, 1, sy, 1.25), X + axe(t) + x, hs + y, z0 + lg * t), coul, "orteil") });
  }

  /* ---------- la tête, sur son gabarit : visage, cheveux, barbe, couvre-chef, lunettes ----------
     Tout se place en longitude / latitude sur LA tête (Gabarit.tete) : lon 0 = le milieu du visage, ± = vers sa gauche / sa droite ;
     lat 90 = le sommet, -90 = sous le menton. Repères : yeux lon ±18 lat 1, sourcils lat 16, nez lat -11, bouche lat -29,
     oreilles lon ±90 lat -2, ligne des cheveux lat 31 devant. Les cheveux ont une épaisseur en chaque point ; tout ce qui va sur la
     tête se pose AU-DESSUS (casque), d'où « eps » = l'épaisseur des cheveux dessous + une marge. */
  const LIGNE = { normale: courbe([[0, 31], [40, 26], [70, 17], [95, 14.5], [120, -8], [150, -30], [180, -38]]),
    // (lot 2e, Kiki : les cheveux longs « buggés sur l'arrière », ils touchaient les vêtements) : un carré, coupé net à la mâchoire sur
    // les côtés et à la nuque derrière ; il couvre les oreilles et ne descend jamais jusqu'au col
    longue: courbe([[0, 31], [40, 26], [66, 14], [80, -18], [100, -27], [140, -34], [180, -37]]),
    afro: courbe([[0, 31], [40, 26], [70, 12], [92, -10], [130, -30], [180, -40]]),
    // (7/12, lot 2b) deux coiffures qui se reconnaissent de dos, même sous un casque : la courte dégagée (pattes devant l'oreille,
    // tour d'oreille net, nuque courte et fine) ; la mèche longue (elle couvre la nuque jusqu'au col et dépasse du casque en épis)
    courte: courbe([[0, 33], [24, 33], [42, 35], [56, 25], [63, 20], [67, -7], [77, -8], [81, 15], [100, 15], [125, -4], [155, -15], [180, -18]]),
    // (26/12) le dégradé : où s'arrêtent les mèches du dessus ; puis où finissent les cheveux ras de la nuque et des tempes
    degrade: courbe([[0, 35], [30, 35], [46, 32], [60, 27], [90, 24], [120, 17], [150, 9], [180, 6]]),
    ras: courbe([[0, 34], [30, 34], [44, 34], [56, 25], [63, 18], [67, -3], [77, -4], [81, 14], [100, 13], [125, -7], [155, -19], [180, -22]]),
    tiree: courbe([[0, 35], [30, 34], [52, 27], [72, 17], [95, 13], [120, -6], [150, -22], [180, -28]]),   // les cheveux tirés en arrière
    meche: courbe([[0, 31], [40, 27], [58, 20], [66, -4], [77, -6], [81, 14], [100, 10], [125, -22], [155, -38], [180, -44]]) };
  const COIFFE = f => CHAPEAUX.COIFFES[f.tete] || {}, couvert = f => f.tete !== "aucun" && !COIFFE(f).cheveux;
  // ce qui serre les cheveux sans les couvrir : le bandeau, l'élastique d'un masque ; à quelle hauteur, selon le côté
  const serre = f => { const L = [COIFFE(f).cheveux && BORD[f.tete], (CHAPEAUX.LUNETTES[f.lunettes] || {}).elastique].filter(x => x); return L.length ? a => Math.max(...L.map(h => h(a))) : null; };
  // la coiffure telle qu'on la voit : sous un couvre-chef, les cheveux sont plaqués (une couche fine), seuls dépassent queue et cheveux longs
  function coiffureVue(f) {
    const c = f.coiffure, longue = c === "longue", queue = c === "queue";
    if (!couvert(f)) return { sorte: c, c, longue, queue, tete: f.tete, serre: serre(f) };
    return { sorte: c === "rase" ? "rase" : "plaque", c, longue, queue, tete: f.tete };
  }
  const ligneDe = cv => cv.longue ? LIGNE.longue : cv.sorte === "afro" ? LIGNE.afro : cv.queue || cv.c === "chignon" ? LIGNE.tiree : cv.c === "meche" ? LIGNE.meche : cv.c === "degrade" ? LIGNE.degrade : LIGNE.courte;
  const finDe = cv => cv.c === "degrade" ? LIGNE.ras : ligneDe(cv);   // plus bas, il n'y a plus un cheveu
  // des épis : des pointes régulières le long de la tête (1 au sommet de chaque épi, 0 entre deux)
  const epis = (lon, n) => Math.pow(.5 + .5 * Math.cos(lon * Gb.D * n), 2);
  // la nuque de la courte : les cheveux s'affinent vers le bas de l'arrière (une coupe dégradée)
  const degrade = (lon, lat) => 1 - .6 * lis(105, 165, Math.abs(lon)) * (1 - lis(-14, 14, lat));
  // la mèche sous un couvre-chef : sous le bord, les cheveux ressortent en épis (sur les côtés et derrière)
  function sousLeBord(cv, lon, lat) { const b = (BORD[cv.tete] || BORD.route)(Math.abs(lon)), a = Math.abs(lon);
    return (.012 + .009 * epis(lon, 24)) * lis(b - 3, b - 13, lat) * lis(55, 95, a); }
  /* le dégradé (26/12, choisi par Kiki sur une image) : la nuque et les tempes rasées, qui s'éclaircissent jusqu'à la peau ; dessus, de grandes mèches qui partent d'un épi, derrière la tête.
     Une mèche : sa racine et sa pointe [côté, hauteur], sa demi-largeur et sa courbure (degrés), son épaisseur (m), où passe sa crête, à la racine puis à la pointe (de -1 à 1 en travers), son ton.
     C'est une lentille posée sur le crâne : ses bords et sa pointe s'enfoncent dans les cheveux du dessous, jamais un bord en l'air. Le soleil vient de devant, à droite : de dos, seul le flanc
     droit d'une mèche épaisse le prend ; d'où une grande au milieu, et des petites autour. Aux tempes elles restent minces, sinon de face il a l'air d'un champignon. La racine de la
     grande reste sous l'épi : plus haut, le trait d'encre perce en points noirs dans les cheveux. Une mèche dont on voit moins de 40 % ne sert à rien (tests/habits.py la refuse) */
  const TOUFFES = [
    // derrière : une grande au milieu, des plus petites autour ; elles tombent sur la nuque rase
    [[172, 66], [171, -5], 22, 6, .046, -.15, .2, 1], [[196, 66], [218, 0], 18, 10, .026, -.1, .3, .92], [[212, 70], [254, 15], 19, 10, .024, 0, .3, 1], [[150, 60], [137, 3], 19, -3, .025, .5, .5, .87], [[144, 62], [107, 16], 18, -6, .019, .4, .4, 1],
    // les côtés, serrés
    [[142, 69], [73, 23], 20, -6, .017, -.4, -.4, .9], [[216, 78], [290, 23], 19, 9, .016, -.2, -.2, .92],
    // devant : relevées, peignées vers sa gauche
    [[222, 80], [324, 34], 20, 9, .022, .3, .3, 1], [[196, 84], [354, 41], 20, 10, .036, .3, .3, .92], [[156, 80], [26, 38], 20, 11, .036, .3, .3, 1]].map(([[u0, v0], [u1, v1], l, c, h, x0, x1, ton]) => {
      const a = Gb.dirDe(u0, v0), b = Gb.dirDe(u1, v1), w = Math.acos(a.dot(b)), n = a.clone().cross(b).normalize(), q = n.clone().cross(a); return { a, q, n, w, l: l * Gb.D, c: c * Gb.D, h, x0, x1, ton }; });
  const largeur = courbe([[0, .55], [.38, 1], [.74, .82], [1, .08]]);
  // la hauteur d'une mèche au-dessus de ce fond, en (s, t) : s de -1 à 1 en travers, t de la racine à la pointe ; négative, elle est dedans ; k : ce qu'un bandeau ou un élastique lui laisse (elle s'arrête dessus)
  const libre = (cv, lon, lat) => cv.serre ? lis(6, 26, lat - cv.serre(Math.abs(lon))) : 1;
  const bosse = (m, s, t, k) => { const x = m.x0 + (m.x1 - m.x0) * t; return k * m.h * (1 - Math.pow((s - x) / (s > x ? 1 - x : 1 + x), 2)) * lis(-.02, .34, t) * lis(1.05, .50, t) - .003; };
  const surMeche = (m, s, t) => { const k = t * m.w, e = m.c * Math.sin(PI * t) + s * m.l * largeur(t); return m.a.clone().multiplyScalar(Math.cos(k)).addScaledVector(m.q, Math.sin(k)).multiplyScalar(Math.cos(e)).addScaledVector(m.n, Math.sin(e)); };
  // la plus haute des mèches dans une direction (sauf : sans compter celle-là)
  function hautMeches(cv, lon, lat, sauf) { const d = Gb.dirDe(lon, lat), k = libre(cv, lon, lat); let h = 0;
    for (const m of TOUFFES) { if (m === sauf) continue; const t = Math.atan2(d.dot(m.q), d.dot(m.a)) / m.w; if (t < 0 || t > 1) continue; const s = (Math.asin(d.dot(m.n)) - m.c * Math.sin(PI * t)) / m.l / largeur(t); if (Math.abs(s) < 1) h = Math.max(h, bosse(m, s, t, k)); }
    return h; }
  /* l'afro : une masse ronde et laineuse ; ses boucles sont de petites touffes semées au hasard (jamais deux du même rang, ni deux pareilles : les « écailles » du premier essai), claires au bout, foncées au pied,
     à peine penchées sur la lumière. Chacune : [côté, hauteur, rayon, relief] ; semées une fois pour toutes, les plus grosses d'abord, en se touchant */
  const BOUCLES = (() => { let g = 20261230; const h = () => (g = (g * 1103515245 + 12345) % 2147483648) / 2147483648, L = [];
    for (const [r, n] of [[.0225, 2200], [.0185, 2600], [.0145, 3000]]) for (let k = 0; k < n; k++) { const lon = h() * 360 - 180, lat = Math.asin(1 - 2 * h()) / Gb.D; if (lat < LIGNE.afro(Math.abs(lon)) + 2) continue;
      const d = Gb.dirDe(lon, lat).multiplyScalar(.158), R = r * (.88 + .24 * h()); if (L.every(q => q.d.distanceTo(d) > (q.R + R) * .60)) L.push({ d, R, lon, lat }); }
    return L.map(q => [q.lon, q.lat, q.R, .0060 + .25 * q.R + .0045 * h()]); })();
  // les cheveux sous les mèches : une couche mince, plus haute devant et au sommet (sinon un creux à l'épi, vu de côté)
  const fondMeches = (lon, lat) => { const l = LIGNE.degrade(Math.abs(lon)); return .003 + (.006 + .010 * lis(20, 66, lat) + .010 * lis(58, 80, lat) + .012 * Math.exp(-Math.pow(lon / 50, 2)) * lis(30, 46, lat) * lis(96, 60, lat)) * lis(l - 2, l + 14, lat); };
  function epsCheveux(cv, lon, lat) {
    if (lat < finDe(cv)(Math.abs(lon)) - .05) return 0;
    switch (cv.c === "degrade" && cv.sorte === "plaque" ? "ras" : cv.sorte) {
      case "ras": return .003 + .009 * lis(-2, 12, lat - LIGNE.degrade(Math.abs(lon)));
      case "degrade": return fondMeches(lon, lat) + hautMeches(cv, lon, lat);
      case "rase": return .003;
      case "plaque": return cv.c === "meche" ? .012 + sousLeBord(cv, lon, lat) : cv.c === "courte" ? .01 * degrade(lon, lat) : .012;
      case "courte": { const a = Math.abs(lon);   // une houppe peignée sur le côté, les tempes courtes
        return (.010 + .010 * lis(18, 70, lat) + meches(lon, lat) + .030 * Math.exp(-Math.pow((lon - 8) / 36, 2)) * lis(24, 46, lat) * lis(92, 58, lat)) * degrade(lon, lat); }
      case "meche": { const a = Math.abs(lon);
        return .013 + .011 * lis(20, 75, lat) + 1.3 * meches(lon, lat) + .036 * Math.exp(-Math.pow((lon - 24) / 34, 2)) * lis(20, 42, lat) * lis(92, 62, lat)
          + (.012 + .008 * epis(lon, 24)) * lis(105, 160, a) * (1 - lis(-34, 2, lat)); }   // la nuque : les cheveux longs s'écartent en épis
      case "afro": return .008 + (.040 + .012 * lis(10, 72, lat)) * Math.pow(lis(-3, 36, lat - LIGNE.afro(Math.abs(lon))), .62);   // la même épaisseur partout, qui fond vers le front et la nuque ; les boucles : BOUCLES
      case "longue": { const a = Math.abs(lon);   // le carré : du volume en bas, arrondi vers l'intérieur juste au bord (une coupe au bol)
        return .013 + .008 * lis(20, 75, lat) + meches(lon, lat) + .015 * lis(50, 92, a) * (1 - lis(-22, 18, lat)) * lis(-44, -22, lat); }
      default: return .011 + .007 * lis(20, 75, lat) + .7 * meches(lon, lat);   // tirés en arrière : queue, chignon
    }
  }
  // des mèches peignées vers l'arrière : de petites crêtes qui partent du front (le cel shading les fait lire)
  const meches = (lon, lat) => .0042 * Math.pow(.5 + .5 * Math.cos(lon * Gb.D * 15 + .6 * Math.sin(lat * .06)), 2) * lis(16, 44, lat) * (1 - .7 * lis(66, 86, lat));
  // l'épaisseur des cheveux la plus forte sous une zone (lon entre lonA et lonB, lat au-dessus de bord(|lon|) ou entre lat0 et lat1)
  function sousCheveux(cv, o) { let m = 0;
    for (let lon = o.lonA ?? -180; lon <= (o.lonB ?? 180); lon += 4) for (let lat = o.bord ? o.bord(Math.abs(lon)) : o.lat0; lat <= (o.bord ? 90 : o.lat1); lat += 3) m = Math.max(m, epsCheveux(cv, lon, lat));
    return m; }

  const TETE_NU = 28, TETE_NV = 15;   // les cases de la peau du visage
  /* la peau telle qu'elle est dessinée : des facettes, un peu en dedans de la vraie forme. Ce qui est peint dessus (un œil, un sourcil) s'y pose au plus près ; sinon, de profil, il flotte devant le visage */
  function peauFacettes(fin) {
    const nu = TETE_NU * fin, nv = TETE_NV * fin, G = new Map(), coin = (i, j) => { const k = i * 1000 + j; let s = G.get(k); if (!s) G.set(k, s = T(-180 + 360 * i / nu, 90 - 180 * j / nv).p); return s; }, C = Gb.TETE.C, a = V(), b = V(), n = V();
    return (lon, lat, eps = 0) => { const s = T(lon, lat), d = s.p.clone().sub(C), x = (lon + 180) * nu / 360, y = (90 - lat) * nv / 180, i = Math.floor(x), j = Math.min(nv - 1, Math.floor(y)); let t = 0;
      const p = coin(i, j), r = coin(i + 1, j + 1), [q1, q2] = x - i >= y - j && j > 0 || j === nv - 1 ? [coin(i + 1, j), r] : [r, coin(i, j + 1)];   // celui des deux triangles de la case qui est sous ce point
      n.crossVectors(a.subVectors(q1, p), b.subVectors(q2, p)); t = a.subVectors(p, C).dot(n) / d.dot(n);
      return { p: C.clone().addScaledVector(d, t || 1).addScaledVector(s.n, eps), n: s.n.y < 0 ? V(s.n.x, s.n.y * .3, s.n.z).normalize() : s.n, os: "head" }; };   // la même ombre que la peau (Tv)
  }
  function faireTete(A, f, fin = 1) {
    const peau = f.peau, cv = coiffureVue(f), cc = f.cheveux, M = (nom, o) => meta(nom, "tete", o), sombre = "#16131F";
    const mettre = (g, nom, o) => A.mettre(g, null, null, M(nom, o));
    // peindre à plat sur le visage : une tache (son contour, en degrés ; autour de m, son milieu), un trait (des points [lon, lat, épaisseur])
    const tri = (L, col, nom) => { const F = new Gb.Fabrique(); for (const [a, b, c] of L) F.tri(a, b, c, col, a.n.clone().add(b.n).add(c.n), true); F.coupe.fill(2); mettre(F.fin(), nom, { appui: "libre" }); };
    const peauVue = peauFacettes(fin), leve = f.barbe === "ombre" ? .0022 : 0, plat = e => .0004 + e * .36 + leve;   // les épaisseurs de visages.js ne disent qu'un ordre : elles sont serrées contre la peau
    const tache = (L, eps, col, nom, m) => { eps = plat(eps); const n = L.length, q = m || [0, 1].map(i => L.reduce((t, z) => t + z[i], 0) / n), P = L.map(([u, v]) => peauVue(u, v, eps)), M = peauVue(q[0], q[1], eps);
      if (!L.some(([u, v]) => Math.hypot(u - q[0], v - q[1]) > 5.4)) return tri(P.map((a, k) => [M, a, P[(k + 1) % n]]), col, nom);
      const R = L.map(([u, v]) => peauVue(q[0] + .52 * (u - q[0]), q[1] + .52 * (v - q[1]), eps)); tri(P.flatMap((a, k) => { const l = (k + 1) % n; return [[M, R[k], R[l]], [R[k], a, P[l]], [R[k], P[l], R[l]]]; }), col, nom); };   // une grande tache a un rang de plus : elle suit la rondeur
    const trait = (L, eps, col, nom, S = peauVue) => { if (S === peauVue) eps = plat(eps); const P = L.map(([u, v, l], k) => { const a = L[Math.max(0, k - 1)], b = L[Math.min(L.length - 1, k + 1)], dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1; return [1, -1].map(s => S(u - s * dy / d * l / 2 / (S === peauVue ? 1 : Math.max(.3, Math.cos(v * Gb.D))), v + s * dx / d * l / 2, eps)); });
      tri(P.slice(1).flatMap(([c, d], k) => { const [a, b] = P[k]; return [[a, b, d], [a, d, c]]; }), col, nom); };
    const bande = (u0, u1, haut, bas, eps, col, nom, nu = 8) => mettre(nappe(T, { u0, u1, nu, haut, bas, nv: 1, eps, col }), nom, { enfonce: true });
    const o = { A, f, V, T, peau, nappe, relief: Gb.relief, repere, Fabrique: Gb.Fabrique, mettre, tache, trait, melange, assombrir, douce: Gb.douce, peauVue, fin, piece: (g, c, nom) => A.mettre(g, c, "head", M(nom, { appui: "libre" })) }, lobes = [];

    // la tête nue
    // l'ombre du visage : sous le nez et le menton, la normale regarde moins vers le bas (sinon une ombre en barbe sur le bas du visage)
    const Tv = (lon, lat, e) => { const t = T(lon, lat, e); if (t.n.y < 0) t.n = V(t.n.x, t.n.y * .3, t.n.z).normalize(); return t; };
    // (sous les cheveux, rien : ils couvrent tout le crâne, jusqu'à leur ligne)
    const crane = ligneDe(cv), CASQUE = couvert(f) ? BORD[f.tete] : () => 90;
    mettre(nappe(Tv, { u0: -180, u1: 180, nu: TETE_NU, boucle: true, haut: 90, bas: -90, nv: TETE_NV, eps: 0, col: peau, lisse: true, cache: (u, v) => v > crane(Math.abs(u)) + 4 }), "tete", { appui: "libre" });
    if (!cv.longue && cv.sorte !== "afro" && !COIFFE(f).oreilles && !["aero", "foot"].includes(f.tete)) for (const s of [-1, 1]) lobes.push([s, VISAGES.oreille(o, s)]);   // sous les cheveux longs ou un casque qui les couvre, on ne les voit pas
    const dessusNez = VISAGES.nez(o); VISAGES.joues(o);
    // derrière un écran (des verres fumés, la visière de l'aéro), les yeux ne se voient jamais
    const masque = f.tete === "aero" || !!(CHAPEAUX.LUNETTES[f.lunettes] || {}).masque;
    if (!masque) for (const s of [1, -1]) (VISAGES.YEUX[f.yeux] || VISAGES.YEUX.fatigues).oeil(o, s);
    (VISAGES.SOURCILS[f.sourcils] || VISAGES.SOURCILS.leve).faire(o); (VISAGES.BOUCHES[f.bouche] || VISAGES.BOUCHES.travers).faire(o);
    (VISAGES.BARBES[f.barbe] || VISAGES.BARBES.aucune).faire?.(o);
    for (const k of f.marques) VISAGES.MARQUES[k].faire(o, dessusNez, lobes);

    // les cheveux : une calotte jusqu'à la ligne des cheveux, d'épaisseur variable (mèche, afro…)
    const colC = cv.sorte === "rase" ? melange(cc, peau, .3) : cc, ligne = ligneDe(cv);
    // la frange : la courte a une ligne nette ; la mèche une longue mèche qui retombe sur le front, de son côté gauche (aussi sous un casque)
    const frange = cv.sorte === "longue", meche = cv.c === "meche" && cv.sorte !== "rase";
    const dent = u => { const x = ((u / 15) % 1 + 1) % 1; return 1 - Math.abs(x * 2 - 1); };   // 1, 0, 1, 0… d'une colonne à l'autre
    const basC = u => { const a = Math.abs(u); return ligne(a) - (cv.sorte !== "rase" && a > 100 ? 2.6 * dent(u) * lis(100, 135, a) : 0) - (frange ? 5 * dent(u) * (1 - lis(46, 66, a)) : 0)
      - (cv.sorte === "courte" ? 2.6 * dent(u * .75) * lis(48, 30, a) : 0) - (meche ? (cv.sorte === "plaque" ? 8 : 11) * Math.exp(-Math.pow((u - 24) / 15, 2)) + 1.2 * dent(u * 1.5) * lis(60, 30, a) : 0); };
    // sous un casque, ils s'arrêtent un peu au-dessus de son bord
    const hautC = u => CASQUE(Math.abs(u)) + 12, couvre = couvert(f);
    // l'épaisseur s'arrondit au bord (jamais une marche nette sur le front) ; ses vraies normales : les mèches prennent la lumière
    const meches3D = cv.sorte === "degrade";
    const EC = (u, lat) => { if (meches3D) return fondMeches(u, lat); const b = basC(u), l = ligne(Math.abs(u)), e = epsCheveux(cv, u, Math.max(lat, l)); return Math.max(.004, e * (.42 + .58 * lis(b - 1, b + 10, lat)) * (cv.sorte === "meche" ? .85 : 1)); }, tour = u => u > 180 ? u - 360 : u < -180 ? u + 360 : u;
    const SC = Gb.relief(T, (u, lat) => EC(tour(u), lat), 1.2, 1.2);
    mettre(nappe(SC, { u0: -180, u1: 180, nu: couvre ? 48 : cv.sorte === "afro" ? 40 : 72, boucle: true, bords: { haut: false, bas: cv.c !== "degrade" }, haut: couvre ? u => Math.max(basC(u) + .5, hautC(u)) : 90, bas: basC, nv: couvre ? 2 : 8, col: colC, eps: 0, fond: (u, lat) => -EC(u, lat), lisse: true, muet: true, cache: couvre ? (u, v) => v >= hautC(u) - .01 : meches3D && ((u, v) => [[0, 0], [-3, 0], [3, 0], [0, -6], [0, 6]].every(([a, b]) => hautMeches(cv, tour(u + a), Math.min(90, v + b)) > .002)) }), "cheveux");
    if (cv.c === "degrade") {   // les cheveux ras : de leur couleur à celle de la peau, tout en bas ; sous un couvre-chef aussi
      const ras = u => LIGNE.ras(Math.abs(tour(u))), haut = u => LIGNE.degrade(Math.abs(tour(u))) + 3, part = (u, v) => (v - ras(u)) / (haut(u) - ras(u));
      mettre(nappe((u, v, e) => Object.assign(Tv(u, v, e), { col: melange(peau, cc, .92 * lis(0, .92, part(u, v))) }), { u0: 40, u1: 320, nu: 40, haut, bas: ras, nv: 4, eps: (u, v) => .0008 + .0022 * part(u, v), bords: false, lisse: true, muet: true, cache: couvre && ((u, v) => v >= hautC(tour(u)) - .01) }), "ras", { appui: "libre" });
    }
    if (meches3D) for (const m of TOUFFES) {   // une mèche ; ce qui passe sous une autre n'est pas fait
      const nu = 4 * fin, nv = 6 * fin, F = new Gb.Fabrique(), col = "#" + new THREE.Color(cc).multiply(new THREE.Color(m.ton, Math.pow(m.ton, 1.25), Math.pow(m.ton, 1.5))).getHexString();
      const G = Array.from({ length: nu + 1 }, (_, i) => Array.from({ length: nv + 1 }, (_, j) => { const s = i / nu * 2 - 1, t = j / nv, [lon, lat] = Gb.angles(surMeche(m, s, t)), h = bosse(m, s, t, libre(cv, lon, lat)); return Object.assign(T(lon, lat, fondMeches(lon, lat) + h), { coupe: 2, cachee: hautMeches(cv, lon, lat, m) > h + .0015 }); }));
      const N = G.map((L, i) => L.map((q, j) => { const n = G[Math.min(nu, i + 1)][j].p.clone().sub(G[Math.max(0, i - 1)][j].p).cross(L[Math.min(nv, j + 1)].p.clone().sub(L[Math.max(0, j - 1)].p)).normalize(); return n.dot(q.n) < 0 ? n.negate() : n; }));
      G.forEach((L, i) => L.forEach((q, j) => { q.n = N[i][j]; }));
      for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = G[i][j], b = G[i + 1][j], c = G[i + 1][j + 1], d = G[i][j + 1]; for (const L of [[a, b, c], [a, c, d]]) if (!L.every(q => q.cachee)) F.tri(...L, col, V().add(L[0].n).add(L[1].n).add(L[2].n), true); }
      mettre(F.fin(), "touffe", { enfonce: true });
    }
    if (cv.sorte === "afro") { const F = new Gb.Fabrique(), n = fin > 1 ? 9 : 5, Q = fin > 1 ? [.30, .56, .80, 1] : [1], TON = [.68, .80, .92, 1, 1.08].map(k => k > 1 ? eclaircir(cc, k - 1) : assombrir(cc, k));
      BOUCLES.forEach(([lon, lat, r, haut], i) => { const c = SC(lon, lat, 0), x = V(0, 1, 0).cross(c.n).normalize(), y = c.n.clone().cross(x), sens = i % 2 ? 1 : -1, clair = 2 + i * 7 % 3;
        // de près, chaque boucle s'enroule sur elle-même : un tour et demi, clair sur la crête, foncé au creux ; en course, une petite touffe au pied foncé
        const pt = (q, a) => { const d = x.clone().multiplyScalar(Math.cos(a)).addScaledVector(y, Math.sin(a)), tour = fin > 1 && q && q < 1 ? Math.cos(sens * a + q * 9.4) : 0;
          return { p: c.p.clone().addScaledVector(d, r * q).addScaledVector(c.n, haut * (1 - q * q) - .0035 - r * r * q * q / .30 + .0016 * tour), n: c.n.clone().addScaledVector(d, .8 * q + .25 * tour).normalize(), os: "head", coupe: 2, col: TON[q > .9 ? 0 : fin > 1 ? Math.max(0, Math.min(4, Math.round(clair - .5 + 1.3 * tour))) : clair] }; };
        const m = pt(0, 0), G = Q.map(q => Array.from({ length: n }, (_, k) => pt(q, 2 * PI * (k + i * .37) / n))); for (let k = 0; k < n; k++) { const l = (k + 1) % n; F.tri(m, G[0][k], G[0][l], cc, m.n, true); for (let j = 1; j < G.length; j++) F.quad(G[j - 1][k], G[j][k], G[j][l], G[j - 1][l], cc, m.n, true); } });
      mettre(F.fin(), "touffe", { enfonce: true }); }
    const rive = couvert(f) ? BORD[f.tete](180) : 90; if (cv.c === "chignon" && rive > -30) {   // le chignon : une boule, une mèche enroulée autour ; bas sur la nuque sous un couvre-chef
      const r = T(180, couvert(f) ? Math.min(-12, rive - (f.tete === "aero" ? 16 : 8)) : 34, .034), R = repere(r), rond = (lon, lat, e = 0) => { const n = Gb.dirDe(lon, lat); return { p: V(n.x * (.046 + e), n.y * (.042 + e), n.z * (.038 + e)).applyMatrix4(R), n: n.transformDirection(R), os: "head" }; };
      mettre(nappe(rond, { u0: -180, u1: 180, nu: 14, boucle: true, haut: 90, bas: -90, nv: 8, eps: 0, col: cc, bords: false, lisse: true, muet: true }), "chignon", { enfonce: true });
      // une mèche qui s'enroule une fois et demie, de la base vers le haut, et rentre sous elle-même
      const tours = Array.from({ length: 23 }, (_, k) => { const t = k / 22, a = 2.4 + t * 3 * PI, m = Math.sin(PI * Math.min(1, t * 1.04)), lat = 52 * t + 6, x = Math.cos(lat * Gb.D), n = V(Math.sin(a) * x, Math.cos(a) * x, Math.sin(lat * Gb.D)); return { p: V(n.x * .044, n.y * .040, n.z * .036).multiplyScalar(.86 + .10 * m).applyMatrix4(R), n: n.transformDirection(R), os: "head" }; });
      mettre(balayer(tours, Gb.ROND(.0135, 7), nuance(cc), k => .35 + .65 * Math.pow(Math.sin(PI * (k + .6) / 23.2), .6), true), "chignon", { enfonce: true });
    }
    if (cv.queue) {   // la queue de cheval : haute, ou sous le bord de tout couvre-chef ; elle part vers l'arrière, puis retombe
      const la = couvert(f) ? Math.min(-14, rive - 6) : 30, r = T(180, la, epsCheveux(cv, 180, la)), n = r.n, B = t => r.p.clone().addScaledVector(n, -.014 + .10 * Math.sin(Math.min(1, t * 1.15) * PI * .5)).add(V(0, -.19 * Math.pow(t, 1.7), -.035 * t));
      const pts = Array.from({ length: 13 }, (_, k) => ({ p: B(k / 12), n: V(1, 0, 0), os: "head" })), gros = Gb.courbe([[0, .66], [.10, .70], [.32, 1.10], [.55, 1.14], [.80, .72], [1, .06]]);
      mettre(balayer(pts, Gb.ROND(.034, 10), cc, k => gros(k / 12), true), "queue", { enfonce: true });
      mettre(balayer([.06, .08, .12, .14].map(t => ({ p: B(t), n: V(1, 0, 0), os: "head" })), Gb.ROND(.030, 12), f.couleurs[0], k => k % 3 ? 1 : .86, true), "elastique", { enfonce: true });
    }
    lunettes(A, f, cv, couvreChef(A, f, cv, fin), fin);
  }

  /* les couvre-chefs (refaits le 5/12 au soir, Kiki : « le casque est tordu, difforme ») : chacun a SA forme (Gabarit.coque :
     œuf du casque de route, goutte de l'aéro…), agrandie juste assez pour contenir la tête
     et les cheveux ; son bord descend jusqu'aux cheveux (l'épaisseur du casque, jamais une fente). Le bord « droit » de la casquette
     est une vraie coupe plane. */
  // le bord approché (pour savoir quoi contenir), avant de connaître la coque
  const BORD = {
    foot: courbe([[0, 18], [36, 15], [52, -10], [62, -48], [110, -46], [180, -34]]),
    ...Object.fromEntries(Object.entries(CHAPEAUX.COIFFES).map(([k, c]) => [k, courbe(c.bord)])),
  };
  function couvreChef(A, f, cv, fin) {
    const sorte = f.tete, c1 = f.couleurs[0], c2 = f.couleurs[1], hc = f.tete_couleur, M = (nom, o) => meta(nom, "tete", o);
    const mettre = (g, nom, o) => A.mettre(g, null, null, M(nom, o));
    if (sorte === "aucun") return {};
    const dessous = (lon, lat) => T(lon, lat, epsCheveux(cv, lon, lat) + .001);
    // les points à contenir : la tête et ses cheveux au-dessus du bord (et un peu en dessous), plus une marge ; en plus : [lon, lat, eps]
    const aContenir = (bord, marge, plus = []) => { const pts = [];
      for (let lon = -180; lon < 180; lon += 6) for (let lat = bord(Math.abs(lon)) - 8; lat <= 90; lat += 4) pts.push(T(lon, lat, epsCheveux(cv, lon, lat) + marge).p);
      return pts.concat(plus.map(([lo, la, e]) => T(lo, la, e).p)); };
    const oreilles = cv.longue ? [] : [90, -90].flatMap(l => [[l, -2, .044], [l, 8, .04], [l, -12, .04], [l * .93, -2, .04], [l * 1.07, -2, .04]]);
    // (tour : la bande de couleur au bord, large d'un douzième de la hauteur)
    const dome = (S, bord, o, nom) => { const b0 = u => bord(Math.abs(u)), b1 = o.tour ? u => b0(u) + (90 - b0(u)) / 12 : b0;
      if (o.tour) mettre(nappe(S, { u0: -180, u1: 180, nu: 36, boucle: true, haut: b1, bas: b0, nv: 1, eps: 0, fond: Gb.DESSOUS, bords: { haut: false, bas: true }, col: o.tour, colBord: o.colBord, lisse: true }), nom || sorte);
      mettre(nappe(S, Object.assign({ u0: -180, u1: 180, nu: 36, boucle: true, haut: 90, bas: b1, nv: 8, eps: 0,
      fond: Gb.DESSOUS, bords: { haut: false, bas: !o.tour }, lisse: true }, o)), nom || sorte); };
    // un ruban posé sur la coque, le long d'un chemin de [lon, lat]
    const ruban = (S, cles, larg, col, nom, ep = .0025) => mettre(balayer(chemin(S, cles.map(([a, b]) => [a, b, ep]), 4), Gb.RUBAN(larg, .004), col), nom);
    const sangles = (S, bord, devant, derriere) => { for (const s of [-1, 1]) {
      const noeud = [s * 86, -24, .004], ss = (l) => { const t = S(s * l, bord(l) + 1.5, -.010); return t; };
      mettre(balayer([ss(devant), ...chemin(T, [[s * 80, -6, .004], noeud], 3)], Gb.RUBAN(.011, .0035), "#1C1C22"), "sangle");
      mettre(balayer([ss(derriere), ...chemin(T, [[s * 98, -10, .004], noeud], 3)], Gb.RUBAN(.011, .0035), "#1C1C22"), "sangle");
      A.mettre(placer(pave(.016, .012, .008, .003), repere(T(s * 86, -24, .009))), "#1C1C22", "head", M("passant", { enfonce: true })); }
      // sous le menton, d'un seul tenant, et sa boucle au milieu
      mettre(balayer(chemin(T, [[86, -24, .004], [66, -50, .005], [34, -70, .006], [0, -76, .006], [-34, -70, .006], [-66, -50, .005], [-86, -24, .004]], 3), Gb.RUBAN(.012, .0035), "#1C1C22"), "sangle");
      mettre(nappe(Gb.relief(T, (u, v) => .0075 + .0045 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u) / 9, 6)), .5) * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(v + 76) / 5, 6)), .5), 1, 1), { u0: -9, u1: 9, nu: 4, haut: -71, bas: -81, nv: 3, eps: 0, fond: .003, lisse: true, col: "#33343C" }), "boucle", { enfonce: true }); };
    // derrière, sous la coque : le serrage (une bande et sa molette) posé sur la nuque ; ses bouts montent se cacher sous la coque
    const serrage = () => { const e = (lon, lat) => epsCheveux(cv, lon, lat) + .004, L = [[108, 11], [126, 0], [152, -10], [180, -14], [208, -10], [234, 0], [252, 11]].map(([a, b]) => [a, b, e(a > 180 ? a - 360 : a, b)]);
      mettre(balayer(chemin(T, L, 2), Gb.RUBAN(.009, .003), "#1C1C22"), "serrage"); A.mettre(placer(dehors(new THREE.CylinderGeometry(.015, .015, .008, 10).rotateX(PI / 2)), repere(T(180, -14, e(180, -14) + .004))), "#2A2A30", "head", M("molette", { enfonce: true })); };
    const axe = (p, ax, geo, col, nom) => A.mettre(placer(geo, new THREE.Matrix4().compose(p, new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), ax.clone().normalize()), V(1, 1, 1))), col, "head", M(nom, { enfonce: true }));

    if (sorte === "foot") {   // le casque de football américain : voir casqueFoot
      casqueFoot(A, f, cv, { fin, dessous, aContenir, oreilles, dome, mettre, M });

    } else {   // tous les autres : chapeaux.js
      const c = CHAPEAUX.COIFFES[sorte], bord = BORD[sorte], couleur = hc === "#F1ECDA" && c.couleur || hc;
      const o = { A, f, cv, V, T, hc: couleur, c1, c2, c3: f.couleurs[2], bord, sombre: assombrir, clair: eclaircir, nuance, melange, DESSOUS: Gb.DESSOUS, angles: Gb.angles, nappe, balayer, chemin, repere, voile, ROND: Gb.ROND, RUBAN: Gb.RUBAN, boule, sphere, eps: (lon, lat) => epsCheveux(cv, lon, lat), oreilles,
        coque: (q, pts) => Gb.coque(q, pts, dessous), moule: E => Gb.moule(E, dessous), aContenir, dome, ruban, sangles, serrage, Fabrique: Gb.Fabrique, fin, mettre, poser: (g, p, col, nom) => A.mettre(en(g, p.x, p.y, p.z), col, "head", M(nom, { enfonce: true })) };
      return Object.assign({ bord }, c.faire(o));
    }
    return { S: null };
  }

  /* le casque de football américain (le préféré de Kiki ; refait le 23/12, plus beau et trois fois plus léger) :
     - la coque aux couleurs du maillot (ou celle choisie) : ronde, le bord du front juste au-dessus des sourcils, les joues qui avancent jusqu'au coin de la bouche,
       le bas qui s'ouvre un peu ; l'arête du milieu, en relief, porte les bandes (une large, deux fines) : c'est ce qu'on voit de derrière ;
     - le pare-choc du front, les aérations, les trous d'oreille ; les côtés restent nus (Kiki, 29/12 : « enlever l'éclair ») ;
     - la grille : des tubes ronds sur leur propre surface devant le visage, attachée au front et aux joues ; la jugulaire et sa coque blanche ;
     - avec les lunettes de soleil : une visière miroir derrière la grille. */
  function casqueFoot(A, f, cv, h) {
    const [c1, c2, c3] = f.couleurs, hc = f.tete_couleur, clarte = x => { const c = new THREE.Color(x); return .3 * c.r + .59 * c.g + .11 * c.b; };
    const cF = hc === "#F1ECDA" ? c1 : hc;   // la couleur de départ (le crème du casque de route) laisse la place à celle du maillot
    const autres = [c2, c3, "#F2F0E8", "#1C1C22"].filter(c => Math.abs(clarte(c) - clarte(cF)) > .16), large = autres[0], fine = autres.find(c => c !== large) || large;
    const sombre = clarte(cF) < .5, noir = "#1C1C22", blanc = "#F2F0E8", C = Gb.TETE.C, tube = sombre ? "#E4E2DC" : "#3A3E4A";
    const pts = h.aContenir(BORD.foot, .013, [...h.oreilles, ...[56, 64, 75, 90, 110].flatMap(l => [[l, -28, .03], [-l, -28, .03], [l, -42, .03], [-l, -42, .03], [l, -52, .028], [-l, -52, .028]])]);
    const S = Gb.coque({ m: 2.3, A: .88, B: .96, Cz: 1.08, decal: V(0, .008, -.006), mult: (lon, lat) => 1 + .05 * lis(110, 180, Math.abs(lon)) * lis(4, 36, -lat) }, pts, h.dessous);
    const bord = courbe([[0, 17], [34, 16], [46, 10], [52, -8], [56, -30], [61, -48], [76, -56], [115, -46], [180, -35]]);
    h.dome(S, bord, { col: cF, colBord: "#3E4250", nu: 40, nv: 10, eps: (u, lat) => .005 * lis(bord(Math.abs(u)) + 12, bord(Math.abs(u)), lat) });
    const peint = (o, nom) => h.mettre(nappe(S, Object.assign({ nv: 1, bords: false, lisse: true }, o)), nom, { enfonce: true });
    // une pastille ovale posée sur la coque, dans sa vraie forme : autour de [côté, hauteur], rx en travers, ry d'avant en arrière (m)
    const pastille = (lon, lat, rx, ry, eps, col, nom, n = 5 + 5 * h.fin) => { const c = S(lon, lat, 0), av = V(0, c.n.z, -c.n.y).normalize(), y = av.addScaledVector(c.n, -av.dot(c.n)).normalize(), x = y.clone().cross(c.n), pt = (a, b) => S(...Gb.angles(c.p.clone().addScaledVector(x, a).addScaledVector(y, b).sub(S.centre)), eps);
      const F = new Gb.Fabrique(), m = pt(0, 0), L = Array.from({ length: n }, (_, k) => pt(rx * Math.cos(2 * PI * k / n), ry * Math.sin(2 * PI * k / n))); L.forEach((a, k) => F.tri(m, a, L[(k + 1) % n], col, m.n, true)); h.mettre(F.fin(), nom, { enfonce: true }); };
    // un bourrelet : une bande arrondie sur ses quatre bords, entre deux côtés et deux hauteurs
    const bourrelet = (de, a, haut, bas, ep, col, nu, nom) => { const E = (u, v) => ep * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(2 * (u - de) / (a - de) - 1), 7)), .5) * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(2 * (v - bas(u)) / (haut(u) - bas(u)) - 1), 3.2)), .5);
      h.mettre(nappe(Gb.relief(S, E, .8, .5), { u0: de, u1: a, nu, haut, bas, nv: 3, eps: .0006, bords: false, lisse: true, muet: true, col }), nom); };

    // l'arête du milieu, du front à la nuque : ses flancs, les deux bandes fines, la large
    const X = [-.0278, -.027, -.0185, .0185, .027, .0278], E = [-.004, .0035, .0045, .0045, .0035, -.004];
    const arete = (a, j) => { const [lon, lat] = Gb.angles(V(0, Math.sin(a * Gb.D), Math.cos(a * Gb.D))), r = S(lon, lat, 0), x = X[Math.round(j)], n = V(0, r.n.y, r.n.z).normalize();
      return { p: V(x, r.p.y, r.p.z).addScaledVector(n, E[Math.round(j)] - x * x / (2 * S.k)), n: n.clone().add(V(x / S.k, 0, 0)).normalize(), os: "head" }; };
    h.mettre(nappe(arete, { u0: bord(0) + 4, u1: 180 - bord(180) - 4, nu: 18, haut: 0, bas: 5, nv: 5, bords: false, lisse: true, col: (u, v, i, j) => j === 2 ? large : fine }), "bande");
    // le pare-choc du front : un bourrelet de caoutchouc (celui de la nuque est parti le 30/12, Kiki : « l'espèce de rectangle noir »)
    const pc = sombre ? assombrir(cF, .55) : "#3E4250";
    bourrelet(-40, 40, u => bord(Math.abs(u)) + 7.5, u => bord(Math.abs(u)) - 1.2, .0115, pc, 9, "pare-choc");
    // le bord roulé, tout autour de l'ouverture
    h.mettre(Gb.balayer(Array.from({ length: 34 * h.fin + 1 }, (_, k) => { const u = -180 + 360 * k / (34 * h.fin); return S(u, bord(Math.abs(u)) + .3, .0052); }), Gb.RUBAN(.0054, .0050), pc, () => 1, true), "jonc", { enfonce: true });
    // les aérations sur le dessus, de chaque côté des bandes ; les trous d'oreille et leur bague
    const bague = sombre ? eclaircir(cF, .22) : assombrir(cF, .78), trou = "#0E1018";
    for (const s of [-1, 1]) { for (const [lo, la] of [[34, 62], [139, 60]]) { pastille(s * lo, la, .0070, .0150, .0012, bague, "aeration"); pastille(s * lo, la, .0050, .0130, .0020, trou, "aeration"); }
      pastille(s * 92, -17, .0165, .0165, .0012, bague, "bague", 10 * h.fin); pastille(s * 92, -17, .0125, .0125, .0020, trou, "aeration", 10 * h.fin); }

    // la grille, sur sa surface : φ = l'angle autour du visage (0 = devant), y = la hauteur (par rapport au centre de la tête)
    // elle grandit avec la coque (une coiffure afro : coque et grille plus grandes) ; là où elle passe devant la coque (les
    // joues du casque), elle est poussée dehors : jamais un tube dans la coque
    const dk = S.k - .189, zc = C.z - .02, me = 2.6, fy = courbe([[-.15, .172], [-.13, .186], [-.085, .21], [-.03, .214], [.03, .207], [.07, .198]]), wx = y => dk + courbe([[-.15, .158], [-.12, .176], [-.075, .186], [-.03, .184], [.01, .172], [.055, .156]])(y);
    const RB = .0066;
    const Mk = (phi, y, e = 0) => { const P = phi * Gb.D, s = Math.sin(P), c = Math.cos(P), ex = 2 / me, wz = fy(y) + dk, w = wx(y);
      const x = w * Math.sign(s) * Math.pow(Math.abs(s), ex), z = wz * Math.pow(Math.abs(c), ex);
      const n = V(Math.sign(s) * Math.pow(Math.abs(s), 2 - ex) / w, 0, Math.pow(Math.abs(c), 2 - ex) / wz).normalize();
      let p = V(C.x + x, C.y + y, zc + z); const q = p.clone().sub(S.centre), [lo, la] = Gb.angles(q);
      const w8 = lis(bord(Math.abs(lo)) - 9, bord(Math.abs(lo)) - 2, la);
      if (w8 > 0) { const r = S.point(lo, la).sub(S.centre).length() + RB + .004, l = q.length(); if (l < r) p = S.centre.clone().addScaledVector(q.normalize(), l + (r - l) * w8); }
      return { p: p.addScaledVector(n, e), n, os: "head" }; };
    const ROND = Object.assign(Gb.ROND(RB, 2 + 2 * h.fin), { ouvert: true }), barre = pts => h.mettre(Gb.balayer(pts, ROND, tube, () => 1, true), "grille", { appui: "libre" });
    const le = (n, F) => Array.from({ length: n + 1 }, (_, k) => F(k / n));
    // le cadre : la barre du front (entre ±PT), puis chaque montant qui s'arrondit vers le bas et le côté (±PH à hauteur du nez)
    // en suivant l'ouverture du casque, et descend jusqu'au menton
    const PH = 60, PT = 38, yT = phi => .052 - .006 * Math.pow(phi / PT, 2), yN = -.03, yM = -.082, CR = .72, bas = a => [PH * Math.sign(Math.cos(a)) * Math.pow(Math.abs(Math.cos(a)), CR), yN - .108 * Math.pow(Math.sin(a), CR)], yB = phi => yN - .108 * Math.pow(1 - Math.pow(Math.abs(phi) / PH, 2 / CR), CR / 2);   // le bas : un rectangle aux coins très ronds
    const coin = t => [PT + (PH - PT) * Math.sin(t * PI / 2), yT(PT) - (yT(PT) - yN) * (1 - Math.cos(t * PI / 2))];
    const cadre = phi => { const a = Math.abs(phi); if (a <= PT) return yT(a); const t = Math.asin(Math.min(1, (a - PT) / (PH - PT))) * 2 / PI; return coin(t)[1]; };
    barre([...le(4, t => { const [p, y] = coin(1 - t); return Mk(-p, y); }), ...le(3 + 3 * h.fin, t => Mk(-PT + 2 * PT * t, yT(-PT + 2 * PT * t))).slice(1), ...le(4, t => { const [p, y] = coin(t); return Mk(p, y); }).slice(1), ...le(5 + 6 * h.fin, t => { const [p, y] = bas(PI * t); return Mk(p, y); }).slice(1)]);   // tout le tour, d'un seul tenant
    const PM = PH * Math.pow(1 - Math.pow((yN - yM) / .108, 2 / CR), CR / 2);
    for (const [y, p] of [[yN, PH], [yM, PM]]) barre(le(4 + 5 * h.fin, t => Mk(-p + 2 * p * t, y)));   // les barres du nez et de la bouche
    for (const p of [-22, 22]) barre(le(1 + h.fin, t => Mk(p, yN + (yB(p) - yN) * t)));   // les deux verticales
    // les attaches : au front, de la barre au pare-choc ; aux joues, des barres à la coque ; chacune sa vis
    const patte = (a, b, l) => { h.mettre(Gb.balayer([{ p: a.p.clone().addScaledVector(a.n, RB * .8), n: a.n, os: "head" }, { p: a.p.clone().lerp(b.p, .5).addScaledVector(b.n, .005), n: b.n, os: "head" }, b], Object.assign([[-l / 2, -.003], [l / 2, -.003], [l / 2 - .002, .004], [-l / 2 + .002, .004]], {}), noir), "attache", { appui: "libre" });
      A.mettre(placer(dehors(new THREE.CylinderGeometry(.0030, .0034, .003, 8).rotateX(PI / 2)), repere({ p: b.p.clone().lerp(a.p, .22).addScaledVector(b.n, .0065), n: b.n })), "#C9CBD2", "head", h.M("vis", { appui: "libre" })); };
    for (const s of [-1, 1]) { patte(Mk(s * 26, yT(26)), S(s * 24, bord(24) + 5, .0115), .016);
      for (const [y, p] of [[yN, PH], [yM, PM]]) { const b = Mk(s * p, y), [lo, la] = Gb.angles(b.p.clone().sub(S.centre)); patte(b, S(lo + s * 8, la, .004), .015); } }
    if (f.lunettes === "soleil") {   // la visière miroir et son reflet en biais
      const Vz = (u, v, e) => Mk(u, v, e - .014);
      const TON = ["#16233A", "#1F4C7E", "#2F86C6", "#74CDEB"], vb = yN + .004, verre = (u, v, e) => { const t = Math.max(0, Math.min(.999, (cadre(u) + .008 - v) / (cadre(u) + .008 - vb))) * 3, k = Math.floor(t); return Object.assign(Vz(u, v, e), { col: melange(TON[k], TON[k + 1], t - k) }); };   // le même dégradé que celle de l'aéro
      h.mettre(nappe(verre, { u0: -PH + 4, u1: PH - 4, nu: 12, haut: u => cadre(u) + .008, bas: vb, nv: 5, eps: 0, bords: false, lisse: true, muet: true, col: TON[1] }), "visiere", { appui: "libre" });
    }
    // la jugulaire : une coque qui tient le menton, et une sangle de chaque côté, jusqu'à la pression sur la joue du casque
    const poil = (VISAGES.BARBES[f.barbe] || {}).sous || 0, coqueMenton = Gb.relief(T, (u, v) => .003 + poil + .0085 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u) / 25, 4)), .5) * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(v + 60) / 15, 4)), .5), 1.5, 1.5);
    if (f.barbe !== "bouc") h.mettre(nappe(coqueMenton, { u0: -25, u1: 25, nu: 8, haut: u => -45 - 5 * Math.pow(u / 25, 2), bas: -75, nv: 5, eps: 0, fond: 0, col: blanc, colBord: "#C9C4BA", lisse: true }), "mentonniere");
    for (const s of [-1, 1]) { const a = T(s * 21, -60, .010 + poil), z = S(s * 69, -39, .007), n = h.fin > 1 ? 12 : 5;   // tendue du menton à la pression, à peine bombée pour passer sur le bord
      h.mettre(Gb.balayer(Array.from({ length: n + 1 }, (_, k) => { const t = k / n, m = a.n.clone().lerp(z.n, t).normalize(); return { p: a.p.clone().lerp(z.p, t).addScaledVector(m, (.012 + poil * .5) * Math.pow(4 * t * (1 - t), .8)), n: m, os: "head" }; }), Gb.RUBAN(.012, .0035), blanc), "jugulaire", { appui: "libre" }); pastille(s * 69, -39, .0068, .0068, .0088, "#C9CBD2", "pression", 10); }
  }

  /* les lunettes : posées devant les yeux, les branches passent au-dessus des oreilles */
  function lunettes(A, f, cv, coiffe, fin) {
    if (f.lunettes === "aucune" || f.tete === "aero" || f.tete === "foot") return;   // l'aéro a sa visière, le foot sa grille
    const M = (nom, o) => meta(nom, "tete", o), mettre = (g, nom, o) => A.mettre(g, null, null, M(nom, o));
    CHAPEAUX.LUNETTES[f.lunettes].faire({ A, f, V, T, C: Gb.TETE.C, fin, clair: eclaircir, melange, angles: Gb.angles, Fabrique: Gb.Fabrique, nappe, balayer, chemin, RUBAN: Gb.RUBAN, ROND: Gb.ROND, mettre,
      // l'élastique fait le tour de la tête à cette hauteur : par-dessus le casque ou le bonnet, sinon sur les cheveux
      elastique(h, larg, [col, de], e0) { const L = [T(de, h(de), e0)]; for (let a = Math.max(84, de + 14); a <= 276; a += 12) { const lon = a > 180 ? a - 360 : a, b = Math.abs(lon), S = coiffe.S, lat = h(b), haut = lat + (S ? 6 * lis(90, 125, b) : 0), sur = S && haut > coiffe.bord(b) - 2; L.push(sur ? S(lon, haut, (coiffe.relief || 0) + .003) : T(lon, lat, epsCheveux(cv, lon, lat) + .004)); } L.push(T(-de, h(de), e0)); mettre(balayer(L, Gb.RUBAN(larg, .004), col, () => 1, true), "elastique", { appui: "libre" }); } });
  }

  // une fiche tirée au hasard (pour les pelotons, et pour s'amuser au vestiaire)
  function auHasard(graine = 1) {
    let s = graine * 9301 + 49297; const r = () => (s = (s * 9301 + 49297) % 233280) / 233280, un = o => { const k = Object.keys(o); return k[Math.floor(r() * k.length)]; }, coul = L => L[Math.floor(r() * L.length)];
    return { peau: coul(PIECES.peau.couleurs), yeux: un(PIECES.yeux.choix), sourcils: un(PIECES.sourcils.choix), iris: coul(PIECES.iris.couleurs), bouche: un(PIECES.bouche.choix), nez: un(PIECES.nez.choix), oreilles: un(PIECES.oreilles.choix), marques: r() < .35 ? [un(PIECES.marques.choix)] : [], coiffure: un(PIECES.coiffure.choix), cheveux: coul(PIECES.cheveux.couleurs),
      barbe: r() < .6 ? "aucune" : un(PIECES.barbe.choix), tete: r() < .7 ? "route" : un(PIECES.tete.choix), tete_couleur: coul(COULEURS), lunettes: un(PIECES.lunettes.choix), haut: r() < .7 ? "maillot" : un(PIECES.haut.choix),
      motif: un(PIECES.motif.choix), couleurs: [coul(COULEURS), coul(COULEURS), coul(COULEURS)], numero: 1 + Math.floor(r() * 98), bas: r() < .75 ? "cuissard" : un(PIECES.bas.choix), bas_couleurs: ["#1C1C22", coul(COULEURS)],
      chaussettes: un(PIECES.chaussettes.choix), chaussettes_couleur: coul(COULEURS), chaussures: r() < .7 ? "velo" : un(PIECES.chaussures.choix), chaussures_couleur: coul(COULEURS), gants: un(PIECES.gants.choix), gants_couleur: coul(COULEURS),
      extras: r() < .3 ? [un(PIECES.extras.choix)] : [] };
  }
  return { habiller, completer, accorder, corpsDe, partie, PARTIES, PIECES, COULEURS, FICHE_DEFAUT, auHasard, alleger, couvert, coiffureVue, flotter, FLOTTE_U };
})();
