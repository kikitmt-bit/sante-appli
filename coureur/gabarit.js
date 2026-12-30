/* gabarit.js : les gabarits du coureur figurine (5/12, Kiki : « que ce soit propre, quoi qu'il arrive »).

   Toutes les têtes ont LA MÊME forme, et tous les torses aussi. On connaît donc leur surface exactement, et chaque objet est
   construit À PARTIR d'elle, jamais posé au jugé :
   - un point de la tête se demande par longitude / latitude (degrés ; lon 0 = devant, + = vers sa gauche ; lat 90 = le sommet),
     un point du torse par angle (radians, 0 = devant) et hauteur ; on reçoit la position, la normale et l'os ;
   - « eps » = la distance à la peau, le long de la normale : un casque à eps 3 cm ne peut pas rentrer dans la tête ;
   - une NAPPE est un morceau de surface posé sur un gabarit, entre deux bords qui suivent la forme (le bord d'un casque, d'une
     barbe, d'une veste…) ; ses bords sont refermés jusqu'à la peau (ou jusqu'à « fond ») : jamais de fente ni de bord dans le vide ;
   - un BALAYAGE (ruban, tube) suit un chemin de points de surface : sangles, branches de lunettes, cornes, grille.
   Les formes : la tête = une super-ellipsoïde (un cube aux bords très arrondis, un peu plus étroit vers le menton) ; le torse =
   des sections en super-ellipse le long de la hauteur. Repère du coureur au repos (pose en A) : x = sa gauche, y = haut, z = devant. */
"use strict";
window.Gabarit = (function () {
  const PI = Math.PI, D = PI / 180, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
  const cl = (x, a, b) => Math.max(a, Math.min(b, x));
  const lis = (a, b, x) => { const t = cl((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  // une courbe par points [[x, y], …] (x croissants), lissée entre les points
  const courbe = pts => x => { if (x <= pts[0][0]) return pts[0][1]; for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i]; return y0 + (y1 - y0) * lis(x0, x1, x); } return pts[pts.length - 1][1]; };

  /* la même, sans palier à chaque point : la pente se continue d'un point à l'autre, sans jamais dépasser (27/12 : avec une lumière en dégradés, les paliers de courbe se voyaient en rides sur la joue) */
  const douce = pts => { const n = pts.length, P = i => (pts[i + 1][1] - pts[i][1]) / (pts[i + 1][0] - pts[i][0]), m = pts.map((_, i) => { if (!i) return P(0); if (i === n - 1) return P(n - 2); const a = P(i - 1), b = P(i); return a * b <= 0 ? 0 : 2 * a * b / (a + b); });
    return x => { if (x <= pts[0][0]) return pts[0][1]; for (let i = 1; i < n; i++) if (x <= pts[i][0]) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], h = x1 - x0, t = (x - x0) / h, u = t * t, v = u * t; return y0 * (2 * v - 3 * u + 1) + m[i - 1] * h * (v - 2 * u + t) + y1 * (3 * u - 2 * v) + m[i] * h * (v - u); } return pts[n - 1][1]; }; };

  /* un gabarit ne change jamais : le point et la normale d'une direction déjà demandée se relisent (la même tenue les redemande des milliers de fois, et la suivante aussi).
     Une table de taille fixe (2 Mo) : une place par direction, la dernière venue garde la place. Le résultat est le même au bit près. */
  function memoire(calcul) {
    const N = 32768, cles = new Int32Array(N * 4), val = new Float64Array(N * 6), plein = new Uint8Array(N), d = new Float64Array(2), b = new Int32Array(d.buffer);
    return (u, v) => { d[0] = u; d[1] = v; let h = 0; for (let i = 0; i < 4; i++) { h = Math.imul(h ^ b[i] ^ b[i] >>> 16, 2654435761); h ^= h >>> 15; } h &= N - 1; const k = h * 4, q = h * 6;
      if (!plein[h] || cles[k] !== b[0] || cles[k + 1] !== b[1] || cles[k + 2] !== b[2] || cles[k + 3] !== b[3]) { cles[k] = b[0]; cles[k + 1] = b[1]; cles[k + 2] = b[2]; cles[k + 3] = b[3]; plein[h] = 1;
        const { p, n } = calcul(u, v); val[q] = p.x; val[q + 1] = p.y; val[q + 2] = p.z; val[q + 3] = n.x; val[q + 4] = n.y; val[q + 5] = n.z; }
      return { p: V(val[q], val[q + 1], val[q + 2]), n: V(val[q + 3], val[q + 4], val[q + 5]) }; };
  }

  /* ===================== la tête ===================== */
  /* (refaite le 25/12, Kiki : « la tête, c'est vraiment pas notre point fort » : avant, un cube arrondi, écrasé après coup)
     Une vraie tête : le crâne rond, l'arrière plein, les joues, la mâchoire qui s'affine et un menton. Vue du centre C, chaque
     direction a sa largeur A, sa profondeur devant (AV) et derrière (AR), selon la hauteur e = sin(latitude), reliées en
     super-ellipse. G ne dépend que de la direction, à la distance près : la peau se calcule d'un coup, sans tâtonner. */
  // (27/12, Kiki : « le visage paraît un peu trop poupon ») les joues un peu moins rondes, la mâchoire et le menton un peu plus marqués
  const TETE = { C: V(0, 1.716, .036), haut: .134, bas: .1365,
    A: douce([[-1, .060], [-.80, .0725], [-.55, .0850], [-.25, .0912], [.12, .0955], [.6, .0955], [1, .090]]),
    AV: douce([[-1, .150], [-.82, .148], [-.66, .1205], [-.48, .1135], [-.2, .1115], [.15, .1125], [.6, .108], [1, .1]]),
    AR: douce([[-1, .070], [-.6, .088], [-.3, .104], [0, .116], [.25, .121], [.6, .118], [1, .1]]),
    m: douce([[-1, 2.7], [-.5, 2.6], [0, 2.3], [1, 2.2]]) };
  function G(x, y, z) {   // 1 sur la peau, < 1 dedans ; ~ la distance au centre rapportée à la taille
    const r = Math.sqrt(x * x + y * y + z * z) || 1, e = y / r, h = Math.sqrt(x * x + z * z) || 1, c = TETE.AR(e) + (TETE.AV(e) - TETE.AR(e)) * lis(-.6, .6, z / h), m = TETE.m(e);
    return Math.pow(Math.pow(Math.abs(x / TETE.A(e)), m) + Math.pow(Math.abs(y / (y > 0 ? TETE.haut : TETE.bas)), m) + Math.pow(Math.abs(z / c), m), 1 / m);
  }
  const formeTete = p => G(p.x - TETE.C.x, p.y - TETE.C.y, p.z - TETE.C.z);
  function normaleTete(p) { const h = 1e-3, x = p.x - TETE.C.x, y = p.y - TETE.C.y, z = p.z - TETE.C.z;
    return V(G(x + h, y, z) - G(x - h, y, z), G(x, y + h, z) - G(x, y - h, z), G(x, y, z + h) - G(x, y, z - h)).normalize(); }
  const surTete = memoire((lon, lat) => { const L = lon * D, B = cl(lat, -90, 90) * D, d = V(Math.sin(L) * Math.cos(B), Math.sin(B), Math.cos(L) * Math.cos(B)), p = TETE.C.clone().addScaledVector(d, 1 / G(d.x, d.y, d.z)); return { p, n: normaleTete(p) }; });
  function tete(lon, lat, eps = 0) { const { p, n } = surTete(lon, lat); return { p: p.addScaledVector(n, eps), n, os: "head" }; }
  /* une surface qui a du relief : f gonflée de E(u, v), avec ses VRAIES normales (un nez, des cheveux, des sourcils : le cel shading les lit) */
  function relief(f, E, hu = .5, hv = .5) {
    const P = (u, v, e) => f(u, v, E(u, v) + e).p;
    return (u, v, e = 0) => { const s = f(u, v, 0), v1 = Math.min(v, 89), p = P(u, v, e), n = P(u + hu, v1, e).sub(P(u - hu, v1, e)).cross(P(u, v1 + hv, e).sub(P(u, v1 - hv, e)));
      if (v > 89.5 || n.lengthSq() < 1e-16) n.copy(s.n); else { n.normalize(); if (n.dot(s.n) < 0) n.negate(); } return Object.assign(s, { p, n }); };
  }

  /* ===================== les coques (casques, casquette) =====================
     Une coque a SA forme, jamais celle de la tête : une super-ellipsoïde d'exposant m (2 = ellipsoïde),
     de proportions A : B : Cz, centrée sur la tête (+ decal), étirée par mult(lon, lat) (la pointe d'un casque aéro). Elle est
     agrandie JUSTE ASSEZ pour contenir les points donnés (la tête, les cheveux, une marge) : elle ne peut pas rentrer dedans.
     f(lon, lat, eps) → {p, n, os} comme la tête ; eps <= DESSOUS donne le point d'en dessous (dessous(lon, lat)) : un rebord
     de nappe avec fond: DESSOUS descend donc jusqu'aux cheveux ou à la peau (l'épaisseur du casque, sans fente). */
  const DESSOUS = -1;
  const dirDe = (lon, lat) => { const L = lon * D, B = cl(lat, -90, 90) * D; return V(Math.sin(L) * Math.cos(B), Math.sin(B), Math.cos(L) * Math.cos(B)); };
  const angles = q => { const r = q.length() || 1; return [Math.atan2(q.x, q.z) / D, Math.asin(cl(q.y / r, -1, 1)) / D]; };
  function coque(o, pts, dessous) {
    const Cs = TETE.C.clone().add(o.decal || V()), m = o.m || 2, A = o.A || 1, B = o.B || 1, Cz = o.Cz || 1, mult = o.mult || (() => 1);
    const g = q => Math.pow(Math.pow(Math.abs(q.x / A), m) + Math.pow(Math.abs(q.y / B), m) + Math.pow(Math.abs(q.z / Cz), m), 1 / m);
    let k = 0; for (const p of pts) { const q = p.clone().sub(Cs), [lo, la] = angles(q); k = Math.max(k, g(q) / mult(lo, la)); }
    const point = (lon, lat) => { const d = dirDe(lon, lat); return Cs.clone().addScaledVector(d, k * mult(lon, lat) / g(d)); };
    const f = (lon, lat, eps = 0) => {
      if (eps <= DESSOUS + 1e-6) return dessous(lon, lat);
      const p = point(lon, lat), h = .4, la = cl(lat, -89.5, 89.5);
      const n = point(lon + h, la).sub(point(lon - h, la)).cross(point(lon, la + h).sub(point(lon, la - h))).normalize();
      if (n.dot(p.clone().sub(Cs)) < 0) n.negate();
      return { p: p.addScaledVector(n, eps), n, os: "head" };
    };
    f.k = k; f.centre = Cs; f.point = point; return f;
  }

  /* un moule : la tête elle-même, épaissie de E(lon, lat) mètres (les cheveux plaqués, le rembourrage, la coque). Un casque ou un bonnet y épouse toujours le crâne : jamais ovale, jamais gros. Même mode d'emploi qu'une coque. */
  function moule(E, dessous) {
    const S = relief(tete, (u, v) => E(Math.abs(u) > 180 ? 360 - Math.abs(u) : Math.abs(u), v, u), 1.5, 1.5), f = (lon, lat, eps = 0) => eps <= DESSOUS + 1e-6 ? dessous(lon, lat) : S(lon, lat, eps);
    f.centre = TETE.C.clone(); f.point = (lon, lat) => f(lon, lat).p; f.k = .135; return f;
  }

  /* ===================== le torse ===================== */
  // [hauteur, demi-largeur, demi-profondeur, décalage devant] du cou au bas du bassin
  const SECTIONS = [[1.525, .062, .056, .01], [1.505, .1, .074, .006], [1.465, .172, .108, .003], [1.41, .196, .122, .005], [1.3, .186, .127, .006],
    [1.2, .17, .122, .005], [1.1, .158, .115, 0], [1.03, .162, .116, -.004], [.95, .182, .121, 0], [.87, .17, .114, 0], [.83, .07, .05, 0]];
  const MT = 2.7, TORSE = { haut: 1.525, bas: .83 };
  function section(y) {
    const S = SECTIONS; if (y >= S[0][0]) return S[0].slice(1); if (y <= S[S.length - 1][0]) return S[S.length - 1].slice(1);
    for (let i = 1; i < S.length; i++) if (y >= S[i][0]) { const t = (y - S[i][0]) / (S[i - 1][0] - S[i][0]); return [1, 2, 3].map(k => S[i][k] + (S[i - 1][k] - S[i][k]) * t); }
  }
  /* (7/12, lot 2b) les fessiers : le bas du dos s'arrondit vers l'arrière (le haut des cuisses s'y cache quand on pédale) */
  const fesses = y => .2 * Math.max(0, 1 - Math.abs(y - .9) / .085);
  function torse0(u, y) { const [rx, rz0, dz] = section(y), s = Math.sin(u), c = Math.cos(u), rz = c < 0 ? rz0 * (1 + fesses(y) * Math.pow(-c, 1.5)) : rz0;
    const r = Math.pow(Math.pow(Math.abs(s / rx), MT) + Math.pow(Math.abs(c / rz), MT), -1 / MT); return V(r * s, y, dz + r * c); }
  /* (7/12, lot 2b, Kiki : « la chemise traverse le pantalon ») : avant, chaque rangée du torse suivait UN os du dos ; penché, le bassin tourne
     bien plus que le dos (pencher() de coureur.js), et les rangées se croisaient à la jointure (le ventre passait dans le cuissard, le dos
     s'ouvrait en marches). Maintenant chaque point suit deux os voisins, en douceur d'un milieu d'os au suivant : le torse plie comme un dos.
     os = l'os qui pèse le plus (pour une pièce posée tout d'un bloc), os2 et w2 = le second et son poids. */
  const MILIEUX = [["pelvis", 1.0], ["spine_01", 1.075], ["spine_02", 1.136], ["spine_03", 1.23]];
  function osTorse(y) {
    const M = MILIEUX; if (y <= M[0][1]) return { os: M[0][0], os2: null, w2: 0 };
    for (let i = 0; i < M.length - 1; i++) if (y < M[i + 1][1]) { const t = lis(M[i][1], M[i + 1][1], y);
      return t < .5 ? { os: M[i][0], os2: M[i + 1][0], w2: t } : { os: M[i + 1][0], os2: M[i][0], w2: 1 - t }; }
    return { os: M[M.length - 1][0], os2: null, w2: 0 };
  }
  const surTorse = memoire((u, y) => {
    const h = 1e-3, p = torse0(u, y), du = torse0(u + h, y).sub(torse0(u - h, y)), dv = torse0(u, y + h).sub(torse0(u, y - h)), n = du.cross(dv).normalize();
    if (n.dot(V(p.x, 0, p.z - section(y)[2])) < 0) n.negate(); return { p, n }; });
  function torse(u, y, eps = 0) { const { p, n } = surTorse(u, y); return Object.assign({ p: p.addScaledVector(n, eps), n }, osTorse(y)); }
  // sur le tissu, le long d'une ligne de niveau : l'angle où l'on arrive en partant de u, dx mètres plus loin ; et n angles à égale distance les uns des autres
  const pasTorse = (u, y) => torse0(u - .02, y).distanceTo(torse0(u + .02, y)) / .04;
  function glisser(u, y, dx) { const n = Math.max(1, Math.ceil(Math.abs(dx) / .03)), h = dx / n; for (let k = 0; k < n; k++) { const m = u + h / 2 / pasTorse(u, y); u += h / pasTorse(m, y); } return u; }
  function autour(n, dec, y) { const N = 96, S = [0]; for (let k = 0; k < N; k++) S.push(S[k] + torse0(-PI + 2 * PI * k / N, y).distanceTo(torse0(-PI + 2 * PI * (k + 1) / N, y)));
    return Array.from({ length: n }, (_, i) => { const l = ((i + dec) / n % 1) * S[N]; let k = 0; while (k < N - 1 && S[k + 1] < l) k++; return -PI + 2 * PI * (k + (l - S[k]) / (S[k + 1] - S[k])) / N; }); }
  // la distance (m) au torse, approchée (négative dedans)
  function distTorse(p) { if (p.y > TORSE.haut || p.y < TORSE.bas) return 1; const [rx, rz0, dz] = section(p.y), x = p.x, z = p.z - dz, rz = z < 0 ? rz0 * (1 + fesses(p.y) * Math.pow(Math.min(1, -z / Math.hypot(x, z) || 0), 1.5)) : rz0;
    const g = Math.pow(Math.pow(Math.abs(x / rx), MT) + Math.pow(Math.abs(z / rz), MT), 1 / MT); return (g - 1) * Math.min(rx, rz); }
  // u (radians) pour une demi-largeur en mètres, au milieu du devant (ou du dos) : l'arc vaut à peu près le rayon × l'angle
  const angleDe = (m, y) => m / section(y)[1];

  /* ===================== la nappe ===================== */
  /* f(u, v, eps) → {p, n, os} : un gabarit (tete, torse, ou une fonction à soi) ;
     o = { u0, u1, nu, haut, bas, nv, eps, col, boucle, bords, fond, colBord, lisse (ombré en douceur, d'après la normale du gabarit) } — haut / bas : nombre ou fonction de u ;
     eps(u, v) et col(u, v, i, j) : nombre / texte ou fonction (i, j = la case : on peint par case, donc à bords nets) ;
     bords = { haut, bas, gauche, droite } (true : un rebord jusqu'à « fond », 0 = la peau ; par défaut, tous les bords ouverts) ; false : aucun rebord (une peinture) ;
     cache(u, v) : vrai là où une autre pièce la recouvre toujours ; une case cachée à ses quatre coins n'est pas faite
     (ces coins portent « coupe » : la découpe est sous l'autre pièce, on n'y coud rien) ; muet : aucune couture, ni au bord ni entre deux couleurs (coupe = 2). */
  let FIN = 1;   // 2 : deux fois plus de cases dans chaque sens (la tête vue de près, au vestiaire)
  const finesse = (k, faire) => { const a = FIN; FIN = k; try { return faire(); } finally { FIN = a; } };
  function nappe(f, o) {
    if (FIN > 1) { const c = o.col, k = FIN; o = Object.assign({}, o, { nu: o.nu * k, nv: o.nv * k, col: typeof c === "function" ? (u, v, i, j) => c(u, v, Math.floor(i / k), Math.floor(j / k)) : c }); }
    const nu = o.nu, nv = o.nv, E = typeof o.eps === "function" ? o.eps : () => o.eps ?? 0, C = typeof o.col === "function" ? o.col : () => o.col;
    const H = typeof o.haut === "function" ? o.haut : () => o.haut, B = typeof o.bas === "function" ? o.bas : () => o.bas, F = typeof o.fond === "function" ? o.fond : () => o.fond ?? 0;
    const tous = o.bords !== false, bords = Object.assign({ haut: tous, bas: tous, gauche: tous && !o.boucle, droite: tous && !o.boucle }, o.bords || {});
    const ni = o.boucle ? nu : nu + 1, U = i => o.u0 + (o.u1 - o.u0) * i / nu, Vv = (i, j) => { const u = U(i); return H(u) + (B(u) - H(u)) * j / nv; };
    const P = [], P0 = [];
    for (let i = 0; i < ni; i++) { P.push([]); P0.push([]); for (let j = 0; j <= nv; j++) { const u = U(i), v = Vv(i, j); P[i].push(f(u, v, E(u, v))); P0[i].push(bords.haut && !j || bords.bas && j === nv || bords.gauche && !i || bords.droite && i === nu ? f(u, v, F(u, v)) : null); } }   // P0 : le pied des rebords, seulement là où il y en a un
    const I = i => o.boucle ? ((i % nu) + nu) % nu : i;
    const geo = new Fabrique();
    const cache = o.cache && ((i, j) => o.cache(U(i), Vv(i, j)));
    if (cache || o.muet) P.forEach((L, i) => L.forEach((s, j) => { s.coupe = o.muet ? 2 : cache(i, j); }));
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
      if (cache && cache(i, j) && cache(i + 1, j) && cache(i + 1, j + 1) && cache(i, j + 1)) continue;
      const a = P[I(i)][j], b = P[I(i + 1)][j], c = P[I(i + 1)][j + 1], d = P[I(i)][j + 1];
      const col = C((U(i) + U(i + 1)) / 2, (Vv(i, j) + Vv(i, j + 1) + Vv(i + 1, j) + Vv(i + 1, j + 1)) / 4, i, j), ref = V().add(a.n).add(b.n).add(c.n).add(d.n);
      geo.quad(a, b, c, d, col, ref, o.lisse);
    }
    const colBord = (i, j) => o.colBord || C(U(Math.min(i, nu - 1)) , Vv(Math.min(i, nu - 1), Math.min(j, nv - 1)), Math.min(i, nu - 1), Math.min(j, nv - 1));
    const mur = (s1, s2, q1, q2, col, dedans) => { const m = V().add(s1.p).add(s2.p).multiplyScalar(.5), ref = m.clone().sub(dedans); geo.quad(s1, s2, q2, q1, col, ref); };
    if (bords.bas) for (let i = 0; i < nu; i++) mur(P[I(i)][nv], P[I(i + 1)][nv], P0[I(i)][nv], P0[I(i + 1)][nv], colBord(i, nv - 1), V().add(P[I(i)][nv - 1].p).add(P[I(i + 1)][nv - 1].p).multiplyScalar(.5));
    if (bords.haut) for (let i = 0; i < nu; i++) mur(P[I(i)][0], P[I(i + 1)][0], P0[I(i)][0], P0[I(i + 1)][0], colBord(i, 0), V().add(P[I(i)][1].p).add(P[I(i + 1)][1].p).multiplyScalar(.5));
    if (!o.boucle) {
      if (bords.gauche) for (let j = 0; j < nv; j++) mur(P[0][j], P[0][j + 1], P0[0][j], P0[0][j + 1], colBord(0, j), V().add(P[1][j].p).add(P[1][j + 1].p).multiplyScalar(.5));
      if (bords.droite) for (let j = 0; j < nv; j++) mur(P[nu][j], P[nu][j + 1], P0[nu][j], P0[nu][j + 1], colBord(nu - 1, j), V().add(P[nu - 1][j].p).add(P[nu - 1][j + 1].p).multiplyScalar(.5));
    }
    return geo.fin();
  }

  /* le balayage : un contour [[a, b], …] (a le long du côté, b le long de la normale) promené le long de points {p, n, os} ;
     ech(k) = l'échelle du contour au point k ; les deux bouts fermés (un RUBAN est couché sur une autre pièce : ni dessous ni bouts ; contour.ouvert : pas de bouts) ; lisse : ombré en douceur (un tube rond, la grille du casque de foot). */
  function balayer(pts, contour, col, ech = () => 1, lisse = false) {
    const geo = new Fabrique(), N = pts.length, M = contour.length, S = [];
    for (let k = 0; k < N; k++) {
      const t = pts[Math.min(N - 1, k + 1)].p.clone().sub(pts[Math.max(0, k - 1)].p).normalize();
      const n = pts[k].n.clone().addScaledVector(t, -pts[k].n.dot(t)).normalize(), c = t.clone().cross(n).normalize(), e = ech(k);
      S.push(contour.map(([a, b]) => ({ p: pts[k].p.clone().addScaledVector(c, a * e).addScaledVector(n, b * e), n: lisse ? c.clone().multiplyScalar(a).addScaledVector(n, b).normalize() : n, os: pts[k].os, os2: pts[k].os2, w2: pts[k].w2 })));
    }
    for (let k = 0; k < N - 1; k++) for (let m = contour.couche ? 1 : 0; m < M; m++) {
      const a = S[k][m], b = S[k][(m + 1) % M], c = S[k + 1][(m + 1) % M], d = S[k + 1][m];
      const mil = V().add(pts[k].p).add(pts[k + 1].p).multiplyScalar(.5), ref = V().add(a.p).add(b.p).add(c.p).add(d.p).multiplyScalar(.25).sub(mil);
      geo.quad(a, b, c, d, typeof col === "function" ? col(k) : col, ref, lisse);
    }
    for (const [k, sens] of contour.couche || contour.ouvert ? [] : [[0, -1], [N - 1, 1]]) {   // les bouts
      const t = pts[Math.min(N - 1, k + 1)].p.clone().sub(pts[Math.max(0, k - 1)].p).normalize().multiplyScalar(sens), cen = { p: pts[k].p, n: t, os: pts[k].os, os2: pts[k].os2, w2: pts[k].w2 };
      for (let m = 0; m < M; m++) geo.tri(cen, Object.assign({}, S[k][m], { n: t }), Object.assign({}, S[k][(m + 1) % M], { n: t }), typeof col === "function" ? col(k) : col, t, lisse);
    }
    return geo.fin();
  }
  const RUBAN = (l, e) => Object.assign([[-l / 2, -e / 2], [l / 2, -e / 2], [l / 2, e / 2], [-l / 2, e / 2]], { couche: true });
  const ROND = (r, n = 6) => Array.from({ length: n }, (_, k) => [r * Math.cos((k + .5) / n * PI * 2), r * Math.sin((k + .5) / n * PI * 2)]);
  // un chemin sur un gabarit : des points-clés [u, v, eps] reliés (pas = sous-divisions par segment)
  function chemin(f, cles, pas = 4) {
    const out = [];
    for (let i = 0; i < cles.length - 1; i++) for (let k = 0; k < pas; k++) { const t = k / pas, A = cles[i], B = cles[i + 1]; out.push(f(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t)); }
    const Z = cles[cles.length - 1]; out.push(f(Z[0], Z[1], Z[2])); return out;
  }

  // un repère posé sur la surface : z = la normale, y au plus près de « haut »
  function repere(s, haut = V(0, 1, 0)) {
    const z = s.n.clone().normalize(), x = haut.clone().cross(z).normalize(), y = z.clone().cross(x).normalize();
    return new THREE.Matrix4().makeBasis(x, y, z).setPosition(s.p);
  }

  /* la fabrique : des triangles orientés vers « ref » (dehors), une couleur et un os par sommet */
  function Fabrique() { this.pos = []; this.cols = []; this.os = []; this.os2 = []; this.w2 = []; this.nor = []; this.coupe = []; this.lisse = false; }
  Fabrique.prototype.tri = function (a, b, c, col, ref, lisse) {
    const nn = V().subVectors(b.p, a.p).cross(V().subVectors(c.p, a.p)); if (nn.lengthSq() < 1e-14) return;
    if (ref && nn.dot(ref) < 0) { const t = b; b = c; c = t; nn.negate(); }
    nn.normalize(); if (lisse) this.lisse = true;
    for (const s of [a, b, c]) { this.pos.push(s.p.x, s.p.y, s.p.z); this.cols.push(s.col || col); this.os.push(s.os); this.os2.push(s.os2 || null); this.w2.push(s.w2 || 0); this.coupe.push(+s.coupe || 0); const n = lisse ? s.n : nn; this.nor.push(n.x, n.y, n.z); }
  };
  Fabrique.prototype.quad = function (a, b, c, d, col, ref, lisse) { this.tri(a, b, c, col, ref, lisse); this.tri(a, c, d, col, ref, lisse); };
  Fabrique.prototype.fin = function () {
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(this.pos, 3));
    g.userData.couleurs = this.cols; g.userData.os = this.os; if (this.w2.some(w => w > 0)) { g.userData.os2 = this.os2; g.userData.w2 = this.w2; } if (this.lisse) g.userData.normales = this.nor; if (this.coupe.some(c => c)) g.userData.coupe = this.coupe; return g;
  };

  return { finesse, Fabrique, glisser, autour, osTorse, TETE, TORSE, DESSOUS, coque, moule, dirDe, angles, tete, torse, section, angleDe, formeTete, distTorse, normaleTete, relief, nappe, balayer, chemin, repere, RUBAN, ROND, courbe, douce, lis, cl, D };
})();
