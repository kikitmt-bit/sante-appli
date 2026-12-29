/* La famille de visages choisie par Kiki (29/12/2026, « la ligne du blasé est très bien ») : quatre yeux, quatre sourcils, quatre bouches. Un croquis, chargé par aucune page du jeu.
   Dans le studio (outils/studio.py) : st.page.evaluate(ce fichier), puis __visage(yeux, sourcils, bouche), de 0 à 3 ou par leur nom ; ensuite st.photo(…).
   Déjà en version légère : 780 à 950 triangles de plus en jeu que le visage d'aujourd'hui. Validée, elle passe dans coureur/visages.js, les sourcils avec leur propre choix au vestiaire. */
() => {
  const PI = Math.PI, ENCRE = "#1B1722", BLANC = "#FBF6E9";
  const clarte = o => { const n = parseInt(o.peau.slice(1), 16); return .3 * (n >> 16) + .59 * (n >> 8 & 255) + .11 * (n & 255); }, levre = o => clarte(o) < 80 ? "#C27C6E" : clarte(o) < 110 ? "#2E1012" : "#4A1A20";   // une bouche qui se lit sur toutes les peaux
  // une courbe douce qui passe par des points [x, y, épaisseur] ; deux fois moins de coins en jeu qu'au vestiaire
  const doux = (P, n) => { const R = [], N = P.length; for (let i = 0; i < N - 1; i++) { const z = P[Math.max(0, i - 1)], a = P[i], b = P[i + 1], c = P[Math.min(N - 1, i + 2)]; for (let k = 0; k < n; k++) { const t = k / n; R.push(a.map((_, q) => .5 * (2 * a[q] + (b[q] - z[q]) * t + (2 * z[q] - 5 * a[q] + 4 * b[q] - c[q]) * t * t + (3 * a[q] - z[q] - 3 * b[q] + c[q]) * t * t * t))); } } R.push(P[N - 1]); return R; };
  const pas = o => o.fin > 1 ? 5 : 2;
  const ligne = (o, L, col, nom = "bouche", eps = .003, n = pas(o)) => o.trait(doux(L, n).map(([x, y, e]) => [x, y, Math.max(.12, e)]), eps, col, nom);
  const creux = (o, k) => clarte(o) < 110 ? o.melange(o.peau, "#1A0B08", k * .85) : o.melange(o.peau, "#7A3A2A", k);   // un pli dans la peau : plus chaud, plus foncé
  const rond = (x, y, rx, ry, n) => Array.from({ length: n }, (_, k) => { const a = 2 * PI * (k + .5) / n; return [x + rx * Math.cos(a), y + ry * Math.sin(a)]; });
  const amande = (h, p) => x => h * Math.pow(Math.max(0, 1 - x * x), p);

  /* un oeil : haut(x) et bas(x), x de -1 (le nez) à 1 (la tempe) ; creuse : la paupière foncée, jusqu'où elle monte ; plis : [points, force] */
  const oeil = (o, s, q) => {
    const N = o.fin > 1 ? 18 : 10, X = Array.from({ length: N + 1 }, (_, k) => -Math.cos(PI * k / N)), P = L => L.map(([x, y, ...e]) => [s * (q.cx + x), q.cy + y, ...e]), r = q.r;
    const H = x => Math.max(q.bas(x), Math.min(q.haut(x), q.plein ? q.plein(x) : 99)), coupe = L => L.map(([x, y]) => { const u = Math.max(-1, Math.min(1, x / r)); return [x, Math.max(q.bas(u), Math.min(H(u), y))]; }), I = X.slice(1, -1).reverse();
    if (q.creuse) o.tache(P([...X.map(x => [x * (r + .5), Math.max(q.creuse(x), q.haut(x))]), ...I.map(x => [x * (r + .3), q.haut(x) - .4])]), .0018, creux(o, q.fonce || .26), "oeil", P([[0, (q.creuse(0) + q.haut(0)) / 2]])[0]);
    o.tache(P([...X.map(x => [x * r, H(x)]), ...I.map(x => [x * r, q.bas(x)])]), .0024, BLANC, "oeil", P([[0, (H(0) + q.bas(0)) / 2]])[0]);
    o.tache(P([...X.map(x => [x * r, H(x)]), ...I.map(x => [x * r, Math.max(q.bas(x), H(x) - q.ombre * Math.sqrt(1 - x * x))])]), .0030, o.melange(BLANC, "#5B6B8C", .38), "oeil", P([[0, H(0) - q.ombre / 2]])[0]);
    const [ix, iy, rx, ry] = q.iris, n = o.fin > 1 ? 28 : 14;
    o.tache(P(coupe(rond(ix, iy, rx, ry, n))), .0040, o.assombrir(o.f.iris, .55), "iris"); o.tache(P(coupe(rond(ix, iy, rx * .8, ry * .8, n))), .0048, o.f.iris, "iris");
    o.tache(P(coupe(rond(ix, iy, q.pupille, q.pupille, n - 4))), .0064, ENCRE, "pupille"); o.tache(P(rond(ix - 1.3, iy + q.reflet, .78, .78, 8)), .0074, "#FFFFFF", "reflet");
    ligne(o, P(q.cil), ENCRE, "paupiere", .0084); for (const [L, k] of q.plis) ligne(o, P(L), creux(o, k), "paupiere", .0084, o.fin > 1 ? 5 : 2);
  };
  const Y = {
    fatigues: { nom: "Fatigués", oeil: (o, s) => oeil(o, s, { cx: 18.2, cy: 1.2, r: 9.2, haut: x => 1.9 - 1.1 * x - x * x, plein: x => 9 * Math.sqrt(1 - x * x) + .2, bas: x => -amande(6.4, .55)(x), creuse: amande(8, .55), ombre: 1.5, iris: [-1, -.9, 4.2, 4.4], pupille: 1.9, reflet: 1.2,
      cil: [[-9.6, 1.0, .6], [-5, 2.7, 1.7], [1, 2.0, 2.1], [6, .5, 2.0], [10.6, -1.9, .7]],
      plis: [[[[-7.6, 6.6, .2], [-2, 8.7, .8], [4.5, 7.8, .8], [9.6, 3.6, .2]], .62], [[[-7.6, -4.8, .2], [0, -6.8, .7], [8.2, -4.2, .2]], .75], [[[-8.2, -7.4, .2], [-3, -10.6, 1.1], [3, -10.8, 1.1], [8.4, -8.0, .2]], .46], [[[-4.2, -13.0, .2], [1.5, -13.8, .8], [6.4, -11.9, .2]], .34]] }) },
    normaux: { nom: "Normaux", oeil: (o, s) => oeil(o, s, { cx: 18.2, cy: 1.0, r: 9.0, haut: amande(4.5, .55), bas: x => -amande(5.5, .6)(x), creuse: amande(7.2, .6), fonce: .16, ombre: 1.4, iris: [-.8, -.1, 4.1, 4.3], pupille: 1.85, reflet: 1.5,
      cil: [[-9.4, -.1, .5], [-6.2, 3.5, 1.5], [-.5, 4.8, 2.0], [5.6, 3.5, 2.0], [10.3, -.4, .6]],
      plis: [[[[-6.8, 6.2, .2], [-.6, 8.0, .8], [5.4, 6.6, .8], [9.8, 3.0, .2]], .54], [[[-7.0, -4.1, .2], [0, -5.9, .6], [7.8, -3.6, .2]], .7], [[[-5.8, -8.0, .2], [-.6, -9.2, .7], [4.6, -8.6, .2]], .26]] }) },
    percants: { nom: "Perçants", oeil: (o, s) => oeil(o, s, { cx: 18.4, cy: .8, r: 9.4, haut: x => 2.5 + .9 * x - 1.2 * x * x, plein: x => amande(7, .55)(x) - .6 * (1 - x), bas: x => -amande(3.9, .6)(x) - .5 * (1 - x), creuse: x => amande(5.4, .6)(x) + .5 * x, fonce: .22, ombre: 1.3, iris: [-1, -.6, 3.9, 4.1], pupille: 1.75, reflet: 1.2,
      cil: [[-9.8, -1.6, .5], [-6.4, 1.2, 1.7], [-.6, 2.7, 2.2], [5.4, 2.9, 2.2], [10.6, 1.2, .7]],
      plis: [[[[-6.4, 4.4, .2], [0, 6.2, .8], [6, 6.0, .8], [10.4, 3.6, .2]], .55], [[[-7.4, -4.2, .2], [0, -4.9, .8], [8.4, -1.8, .2]], .8], [[[-7.8, -6.2, .2], [-2.4, -8.2, 1.0], [4.4, -7.4, .2]], .42]] }) },
    malicieux: { nom: "Malicieux", oeil: (o, s) => oeil(o, s, { cx: 18.2, cy: 1.0, r: 9.0, haut: amande(4.9, .6), bas: x => -1.7 - .5 * x + 1.5 * x * x, plein: amande(9, .5), creuse: amande(6.9, .6), fonce: .16, ombre: 1.4, iris: [-.4, .5, 4.1, 4.3], pupille: 1.85, reflet: 1.4,
      cil: [[-9.4, -.6, .5], [-6, 3.8, 1.5], [-.5, 5.2, 1.9], [5.4, 3.8, 1.9], [10.2, -.9, .6]],
      plis: [[[[-6.6, 6.2, .2], [-.6, 8.1, .8], [5.4, 6.6, .8], [9.8, 3.0, .2]], .5], [[[-8.2, -1.2, .3], [-1, -2.1, 1.0], [8.2, -1.2, .3]], .8], [[[-7.6, -4.6, .2], [-1, -6.4, 1.2], [7.6, -4.4, .2]], .46], [[[11.8, .4, .15], [14.2, 1.6, .8], [16.4, 3.6, .15]], .42], [[[11.8, -1.8, .15], [14.4, -2.2, .8], [17, -1.8, .15]], .42]] }) },
  };
  const paire = (G, D = G) => o => [[1, G], [-1, D]].forEach(([s, L]) => ligne(o, L.map(([x, y, e]) => [s * x, y, e]), o.assombrir(o.f.cheveux, .62), "sourcil", .0095, o.fin > 1 ? 5 : 3));
  const C = {
    leve: { nom: "Un sourcil levé", faire: paire([[7.8, 14.2, 1.2], [9.4, 15.8, 3.0], [13, 18.6, 3.9], [19, 20.8, 3.7], [25, 19.2, 2.9], [30, 15.2, 1.2]], [[7.6, 11.2, 1.4], [9.2, 11.8, 3.2], [13.5, 13.2, 3.9], [20, 13.8, 3.6], [26, 12.0, 2.7], [30.5, 8.8, 1.1]]) },
    normaux: { nom: "Normaux", faire: paire([[8.0, 13.6, 1.2], [9.6, 14.6, 2.9], [14, 16.4, 3.6], [20, 17.2, 3.3], [25.6, 15.6, 2.4], [30, 12.4, .9]]) },
    fronces: { nom: "Froncés", faire: paire([[6.4, 9.6, 1.4], [8.2, 10.6, 3.6], [13.5, 13.2, 4.0], [20, 15.6, 3.5], [26, 15.8, 2.5], [30.6, 13.6, .8]]) },
    epais: { nom: "Broussailleux", faire: o => { const c = o.assombrir(o.f.cheveux, .62); paire([[6.6, 13.2, 2.4], [8.4, 14.2, 4.9], [14, 15.6, 5.9], [20.5, 16.0, 5.5], [26.5, 14.0, 4.0], [31.5, 10.0, 1.4]])(o);
      for (const s of [1, -1]) for (const [x, y, a, b] of [[8.4, 15.0, 9.4, 19.0], [13.0, 17.0, 16.4, 19.9], [19.4, 17.4, 23.6, 19.2], [25.4, 14.8, 30.0, 15.6]]) o.trait([[s * x, y, 3.0], [s * (x + a) / 2, (y + b) / 2, 1.7], [s * a, b, .15]], .0095, c, "sourcil"); } },
  };
  const menton = (o, y, k = .42) => ligne(o, [[-4.6, y + 1, .2], [0, y, 1.3], [4.8, y + 1.2, .2]], creux(o, k));
  const B = {
    travers: { nom: "De travers", faire(o) { ligne(o, [[-13.4, -36.0, .9], [-9, -34.6, 1.5], [-2, -34.6, 1.7], [5, -34.0, 1.7], [10.5, -31.8, 1.5], [13.6, -29.2, .7]], levre(o)); ligne(o, [[13.6, -26.0, .2], [15.8, -28.6, 1], [15.6, -32, .2]], creux(o, .6)); ligne(o, [[-13.6, -33.2, .2], [-15.2, -36, .9], [-14.4, -38.6, .2]], creux(o, .6)); menton(o, -40.2); } },
    neutre: { nom: "Neutre", faire(o) { ligne(o, [[-12.4, -33.5, .7], [-7, -34.0, 1.5], [0, -34.1, 1.7], [7, -33.8, 1.5], [12.4, -33.0, .7]], levre(o)); for (const s of [1, -1]) ligne(o, [[s * 13.6, -31.4, .2], [s * 14.4, -33.4, .8], [s * 13.8, -35.4, .2]], creux(o, .5)); menton(o, -39.8); } },
    sourire: { nom: "Petit sourire", faire(o) { ligne(o, [[-13.6, -31.6, .8], [-9.4, -33.6, 1.5], [-3, -34.5, 1.7], [4, -34.2, 1.7], [9.8, -32.6, 1.5], [13.6, -30.2, .7]], levre(o)); ligne(o, [[13.8, -26.8, .2], [15.8, -29.4, 1], [15.4, -32.6, .2]], creux(o, .6)); ligne(o, [[-13.8, -28.4, .2], [-15.6, -31.0, 1], [-15.2, -34.0, .2]], creux(o, .6)); menton(o, -40.0); } },
    bourrue: { nom: "Bourrue", faire(o) { ligne(o, [[-13.6, -36.4, .8], [-9.6, -34.6, 1.6], [-3, -33.8, 1.8], [4, -33.8, 1.8], [9.8, -34.4, 1.6], [13.4, -35.8, .8]], levre(o)); for (const [s, d] of [[1, .4], [-1, 0]]) ligne(o, [[s * 14.4, -32.8 + d, .2], [s * 16.0, -36.0 + d, 1.0], [s * 15.4, -39.6 + d, .2]], creux(o, .6)); ligne(o, [[-7.4, -38.4, .2], [0, -37.6, 1.4], [7.6, -38.2, .2]], creux(o, .55)); ligne(o, [[-3.6, -43.4, .2], [0, -44.0, .8], [3.6, -43.4, .2]], creux(o, .3)); } },
  };
  window.__famille = { Y, C, B, noms: [Y, C, B].map(L => Object.values(L).map(x => x.nom)) };
  window.__visage = (y, c, b) => { const v = (L, i) => typeof i === "number" ? Object.values(L)[i] : L[i]; VISAGES.YEUX.ovales.oeil = v(Y, y).oeil; VISAGES.sourcils = v(C, c).faire; VISAGES.BOUCHES.sourire.faire = v(B, b).faire; };
}
