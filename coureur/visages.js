/* ============ le visage : le nez, les oreilles, les yeux, les sourcils, la bouche, les joues ============
   (25/12, Kiki : « le nez est mal fait, les oreilles sont mal faites, les expressions sont mal faites, c'est pas très fun ») Un visage de
   bande dessinée : un vrai nez rond, des oreilles à ourlet, de grands yeux nets, une bouche et des sourcils qui jouent ensemble.
     YEUX      yeux(o, s) dessine l'œil du côté s ; rien : c'est un œil fermé
     BOUCHES   faire(o) la dessine ; sourcils : l'humeur qui va avec (HUMEURS), pour que tout le visage dise la même chose
   Tout est en degrés sur la tête (gabarit.js : lon 0 = le milieu du visage, lat 90 = le sommet). Repères : yeux ±19.5 / 1, sourcils 16, bout du nez -13,
   bas du nez -21, bouche -33, menton -55, oreilles ±94 / -4. L'établi o (figurine.js) : T la tête, tache et trait (peindre à plat), nappe, relief, mettre. */
const VISAGES = (function () {
  "use strict";
  const PI = Math.PI, D = PI / 180, ENCRE = "#1B1722", BLANC = "#FFFBF0", ROUGE = "#7E2430", LANGUE = "#E07A78";
  const lis = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const OEIL = 19.5, HAUT = 1;
  // un ovale : n coins, coupé en haut à la hauteur h (une paupière) ; carre : 2 un ovale, plus : des coins plus pleins
  const ovale = (x, y, rx, ry, n = 14, q = {}) => Array.from({ length: n }, (_, k) => { const a = 2 * PI * (k + .5) / n, c = Math.cos(a), s = Math.sin(a), e = 2 / (q.carre || 2), px = Math.sign(c) * Math.pow(Math.abs(c), e), py = Math.sign(s) * Math.pow(Math.abs(s), e);
    return [x + rx * px, Math.min(q.h ?? 99, y + ry * py * (py < 0 ? q.bas || 1 : 1))]; });

  /* ---------- le nez : l'arête, le bout rond, les deux ailes ; une seule surface, avec ses vraies normales ---------- */
  function nez(o) {
    const RX = .112, RY = .119, cap = (d2, r) => d2 < r * r ? Math.sqrt(r * r - d2) : 0;
    const E = (u, v) => { const x = u * D * RX, y = v * D * RY, w = .0085 + .003 * lis(.004, -.024, y), arete = (.003 + .0125 * lis(.012, -.020, y)) * Math.exp(-Math.pow(x / w, 2)) * lis(-.036, -.028, y) * lis(.021, .008, y);
      const bout = 1.42 * cap(x * x + Math.pow(y + .0275, 2), .0178), ailes = cap(Math.pow(Math.abs(x) - .0155, 2) + Math.pow(y + .0330, 2), .0098) * 1.15;
      return Math.pow(Math.pow(arete, 3) + Math.pow(bout, 3) + Math.pow(ailes, 3), 1 / 3) - .0012; };
    const chaud = o.melange(o.peau, "#E4573D", .13), S = o.relief(o.T, E, .35, .35), X = [-13.6, -10.5, -7.6, -4, 0, 4, 7.6, 10.5, 13.6], Y = [9, 2, -4.5, -8, -12, -16, -19.3, -21.6, -23.8];
    o.mettre(o.nappe((i, j, e) => S(X[Math.round(i)], Y[Math.round(j)], e), { u0: 0, u1: 8, nu: 8, haut: 0, bas: 8, nv: 8, eps: 0, bords: false, lisse: true, muet: true, col: (u, v, i, j) => j > 1 ? chaud : o.peau }), "nez", { appui: "libre" });
  }

  /* ---------- l'oreille : décollée vers l'arrière, un ourlet, un creux plus sombre, un lobe ---------- */
  function oreille(o, s) {
    const R = o.repere(o.T(s * 95, -4, -.001)), N = 12, ourlet = o.melange(o.peau, "#E4573D", .10), creux = o.melange(o.assombrir(o.peau, .86), "#B8432E", .22), F = new o.Fabrique(), arr = s;   // arr : le sens de « vers l'arrière » dans ce repère
    const bord = (a, r) => { const c = Math.cos(a), h = Math.sin(a), l = .0195 * (1 + .16 * h) * (c < 0 ? .78 : 1), b = c * l * r, y = h * .0335 * r * (h < 0 ? .95 : 1); return [b + .16 * y, y]; };
    const pt = (a, r, z) => { const [b, y] = bord(a, r), dehors = .005 + .30 * (b + .015); return o.V(arr * b, y, dehors + z).applyMatrix4(R); };
    const lobe = a => lis(-.55, -.95, Math.sin(a)), RANGS = [[0, .001], [.46, a => .0005 + .004 * lobe(a)], [.72, a => .0065], [.94, .0062], [1, .001], [.62, -.018]];
    const G = RANGS.map(([r, z]) => Array.from({ length: N }, (_, k) => { const a = 2 * PI * k / N; return pt(a, r, typeof z === "function" ? z(a) : z); }));
    const n = G.map((L, j) => L.map((p, k) => { const a = G[Math.max(0, j - 1)][k], b = G[Math.min(G.length - 1, j + 1)][k], c = L[(k + 1) % N], d = L[(k + N - 1) % N]; const v = j ? b.clone().sub(a).cross(c.clone().sub(d)).normalize() : o.V(0, 0, 1).transformDirection(R); if (v.dot(j < 4 ? o.V(0, 0, 1).transformDirection(R) : p.clone().sub(G[0][0])) < 0) v.negate(); return v; }));
    const P = (j, k) => ({ p: G[j][k % N], n: n[j][k % N], os: "head", coupe: 2 });
    for (let j = 0; j < G.length - 1; j++) for (let k = 0; k < N; k++) { const c = j === 0 || j === 1 && Math.sin(2 * PI * (k + .5) / N) > -.62 ? creux : ourlet, ref = n[j][k].clone().add(n[j + 1][k]); if (j) F.quad(P(j, k), P(j, k + 1), P(j + 1, k + 1), P(j + 1, k), c, ref, true); else F.tri(P(0, 0), P(1, k), P(1, k + 1), c, ref, true); }
    o.mettre(F.fin(), "oreille", { appui: "libre" });
  }

  /* ---------- les yeux ---------- */
  // la paupière du haut : un trait plein, plus épais vers la tempe, qui dépasse un peu ; h(x) son arc, x de -1 (vers le nez) à 1 (la tempe)
  const cils = (o, s, rx, h, ep, x0 = -1, x1 = 1.12) => o.trait(Array.from({ length: 9 }, (_, k) => { const x = x0 + (x1 - x0) * k / 8; return [s * (OEIL + rx * x), h(x), ep * (.35 + .65 * lis(-1, .7, x)) * lis(1.25, .8, x) + .25]; }), .0052, ENCRE, "paupiere");
  const ouvert = (o, s, rx, ry, q = {}) => { const x = s * OEIL, bas = q.bas || .82, regard = x - s * rx * .10, haut = q.haut ?? 1, y = HAUT, arc = t => y + ry * haut * Math.sqrt(Math.max(0, 1 - Math.min(1, t * t))), h = q.haut === undefined ? undefined : y + ry * haut;
    const coupe = L => h === undefined ? L : L.map(([a, b]) => [a, Math.min(b, y + ry * haut * (1 - .25 * Math.pow((a - x) / rx, 2)))]);
    o.tache(coupe(ovale(x, y, rx, ry, 16, { bas })), .0022, BLANC, "oeil"); const ri = q.iris || .56;
    o.tache(coupe(ovale(regard, y - ry * .02, rx * ri, ry * ri * 1.02, 12)), .0032, o.f.iris, "iris"); o.tache(coupe(ovale(regard, y - ry * .02, rx * ri * .62, ry * ri * .66, 10)), .0042, ENCRE, "pupille");
    if (haut > .5) o.tache(ovale(regard - rx * .17, y + ry * .26 * haut, rx * .16, ry * .17, 7), .0052, "#FFFFFF", "reflet");
    cils(o, s, rx, h === undefined ? t => y + (ry + .5) * Math.sqrt(Math.max(0, 1 - Math.min(1, Math.pow(t / 1.14, 2)))) : t => y + ry * haut * (1 - .25 * t * t), q.trait || 2.1); };
  const rieur = (o, s, l = 7.4) => o.trait(Array.from({ length: 9 }, (_, k) => { const x = -1 + k / 4; return [s * OEIL + l * x, HAUT - 2.2 + 5.6 * (1 - x * x), 2.1 * (1 - .55 * x * x)]; }), .004, ENCRE, "paupiere");
  const YEUX = {
    ovales: { nom: "Vifs", oeil: (o, s) => ouvert(o, s, 6.7, 7, { haut: .86 }) },
    grands: { nom: "Grands", oeil: (o, s) => ouvert(o, s, 8.8, 10.4, { iris: .60 }) },
    points: { nom: "Points", oeil(o, s) { o.tache(ovale(s * OEIL, HAUT, 2.7, 4.2, 12), .003, ENCRE, "oeil"); o.tache(ovale(s * OEIL - .7, HAUT + 1.7, .85, 1.1, 6), .0042, "#FFFFFF", "reflet"); } },
    mi: { nom: "Tranquilles", oeil: (o, s) => ouvert(o, s, 7.2, 7.4, { haut: .22, trait: 1.9 }) },
    rieurs: { nom: "Rieurs", oeil: (o, s) => rieur(o, s) },
    clin: { nom: "Clin d'œil", oeil: (o, s) => s < 0 ? rieur(o, s, 7) : ouvert(o, s, 7, 7.6) },
  };

  /* ---------- les sourcils : [milieu, bout du nez, bout de la tempe] (degrés), son arc ; un[1] : seulement celui de gauche ---------- */
  const HUMEURS = { content: { h: 16, i: -.2, e: -2.2, arc: 1.6 }, ravi: { h: 18.4, i: -1.2, e: -3.2, arc: 2 }, surpris: { h: 20.5, i: -.8, e: -2.6, arc: 2.4 }, resolu: { h: 13.6, i: -2.6, e: .9, arc: .5 }, malin: { h: 14.4, i: -1.8, e: .4, arc: .8, un: { h: 19, i: -1, e: -1.6, arc: 2.2 } }, tranquille: { h: 14.6, i: .3, e: -2, arc: .9 } };
  function sourcils(o, humeur, grands) {
    const col = o.assombrir(o.f.cheveux, .62), H = HUMEURS[humeur] || HUMEURS.content;
    for (const s of [1, -1]) { const q = s > 0 && H.un || H, l = 8.6, dy = grands ? 2.6 : 0;
      o.trait(Array.from({ length: 8 }, (_, k) => { const x = -1 + 2 * k / 7, bout = x < 0 ? q.i * x * x : q.e * x * x; return [s * (OEIL + .6 + l * x), q.h + dy + bout + q.arc * (1 - x * x) - .6, (3.3 - 1.5 * lis(-.2, 1, x)) * lis(-1.35, -.8, x) * lis(1.3, .75, x)]; }), .0046, col, "sourcil"); }
  }

  /* ---------- la bouche ---------- */
  const B = -33, courbure = (l, c, dec = 0, n = 11) => Array.from({ length: n }, (_, k) => { const x = -1 + 2 * k / (n - 1); return [l * x, B - c + c * x * x * (1 + .12 * Math.abs(x)) + dec * x]; });
  const levres = o => { const n = parseInt(o.peau.slice(1), 16), c = .3 * (n >> 16) + .59 * (n >> 8 & 255) + .11 * (n & 255); return c < 95 ? "#D08478" : ROUGE; };   // sur une peau sombre, une bouche claire
  const levre = (o, L, ep, nom = "bouche") => o.trait(L.map(([x, y], k) => [x, y, ep * (.35 + .65 * Math.sin(PI * (k + .35) / (L.length - .3)))]), .003, levres(o), nom);
  const fossettes = (o, l, y, d = 0) => { for (const s of [1, -1]) o.trait([[s * (l - .4), y + d * s - 1.5, .5], [s * (l + 1.1), y + d * s + .3, 1.15], [s * (l + 1.2), y + d * s + 2.2, .5]], .003, levres(o), "bouche"); };
  const ouverte = (o, l, haut, creux, q = {}) => {   // une bouche ouverte en demi-lune : le fond, la langue, les dents du haut
    const n = 9, H = x => haut + 1.7 * x * x, X = Array.from({ length: n }, (_, k) => -1 + 2 * k / (n - 1)), Bas = x => H(x) - creux * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(x), 2.3)), .62);
    o.tache([...X.map(x => [l * x, H(x)]), ...X.slice(1, -1).reverse().map(x => [l * x, Bas(x)])], .003, "#5E1A28", "bouche", [0, haut - creux * .4]);
    const m = X.slice(2, -2); if (!q.sansLangue) o.tache([...m.map(x => [l * x * .92, Math.max(Bas(x) + .9, haut - creux + creux * .42 * (1 - Math.pow(x / .62, 2)))]), ...m.slice().reverse().map(x => [l * x * .92, Bas(x) + .7])], .004, LANGUE, "langue");
    const d = X.slice(1, -1); o.tache([...d.map(x => [l * x * .97, H(x) - .15]), ...d.slice().reverse().map(x => [l * x * .95, Math.max(H(x) - creux * .34, Bas(x) + .2)])], .0045, BLANC, "dents", [0, haut - creux * .14]);
    fossettes(o, l, haut + 1.7); };
  const BOUCHES = {
    sourire: { nom: "Sourire", humeur: "content", faire(o) { levre(o, courbure(12, 3.6, .5), 1.9); fossettes(o, 12, B + .4, .5); o.trait([[-4, -40.2, .5], [0, -40.8, 1.1], [4, -40.2, .5]], .002, o.assombrir(o.peau, .80), "levre"); } },
    dents: { nom: "Grand sourire", humeur: "ravi", faire(o) { ouverte(o, 13.5, -29.6, 12.5); } },
    malin: { nom: "En coin", humeur: "malin", faire(o) { levre(o, Array.from({ length: 11 }, (_, k) => { const x = -1 + k / 5; return [1.5 + 11 * x, B - 2.4 + 1.2 * x * x + 2.7 * x + 1.4 * Math.max(0, x) ** 3]; }), 1.9); o.trait([[12, B + .8, .5], [13.6, B + 2.4, 1.2], [13.4, B + 4.6, .5]], .003, ROUGE, "bouche"); } },
    langue: { nom: "Concentré", humeur: "resolu", faire(o) { levre(o, courbure(11, 2, .8), 1.9); o.tache([[3.6, -33.6], [6, -32.9], [9.2, -32], [10.2, -35], [9.4, -38.6], [7, -40.2], [4.4, -39], [3.2, -36.4]], .0042, LANGUE, "langue"); o.trait([[6.6, -34.2, .4], [6.8, -36, .7], [6.7, -37.6, .3]], .0052, "#B5484E", "langue"); fossettes(o, 11, B + .1, .8); } },
    effort: { nom: "À fond", humeur: "resolu", faire(o) { const L = ovale(0, B - 1.4, 12.5, 4.6, 16, { carre: 3 }); o.tache(L, .003, "#5E1A28", "bouche"); o.tache(ovale(0, B - 1.4, 11.4, 3.7, 16, { carre: 3 }), .004, BLANC, "dents"); o.trait([[-11, B - 1.6, .7], [0, B - 1.9, .8], [11, B - 1.6, .7]], .005, "#8A6A62", "dents"); for (const x of [-7, -2.4, 2.4, 7]) o.tache([[x - .28, B + 1.9], [x + .28, B + 1.9], [x + .28, B - 4.7], [x - .28, B - 4.7]], .005, "#8A6A62", "dents"); } },
    o: { nom: "Oh !", humeur: "surpris", faire(o) { o.tache(ovale(0, B - 1.6, 5.6, 6.2, 14), .0028, ROUGE, "bouche"); o.tache(ovale(0, B - 1.6, 4.2, 4.9, 12), .0038, "#4A1420", "bouche"); o.tache(ovale(0, B - 4.4, 2.8, 1.7, 8), .0048, LANGUE, "langue"); } },
    neutre: { nom: "Sérieux", humeur: "tranquille", faire(o) { levre(o, courbure(10, -.4, 0), 1.9); o.trait([[-4, -38.6, .5], [0, -39.2, 1.1], [4, -38.6, .5]], .002, o.assombrir(o.peau, .80), "levre"); } },
  };

  // les pommettes : à peine plus roses que la peau
  const joues = o => { const c = o.melange(o.peau, "#E5533F", .17); for (const s of [1, -1]) o.tache(ovale(s * 35, -16.5, 8, 6.2, 14), .0014, c, "joue"); };
  return { YEUX, BOUCHES, nez, oreille, sourcils, joues, HUMEURS };
})();
window.VISAGES = VISAGES;
