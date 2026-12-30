/* ============ les finitions de peinture du garage ============
   Une finition = une ligne de FINITIONS_VELO ; elle va sur tous les cadres et toutes les fourches, parce qu'elle travaille sur leurs formes déjà faites.
     teintes(c)             les couleurs du vélo, retouchées (mat)
     peindre(g, hex, o)     une forme peinte de la couleur du cadre (ou du filet) → la liste de ses morceaux [forme, couleur] ; o : { C1, C2, dir } (dir : la direction, [vers l'avant, vers le haut] ; pres(a, b) : a au vestiaire, b en roulant)
     vernis                 ce que la peinture renvoie de lumière : 0 rien (mate), .3 une lueur (satinée), .95 une vraie laque, où le ciel se reflète
   La sorte de peinture passe par motif, coin par coin (matieres.js) : 6 le caméléon, 7 la rouille, 9 + le vernis pour toutes les autres. */
const FINITIONS_VELO = (function () {
  "use strict";
  const melange = (a, b, k) => "#" + new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString();
  const aPlat = g => { const u = g.userData, r = g.index ? g.toNonIndexed() : g.clone(); r.userData = Object.assign({}, u, { contour: u.contour === undefined ? g : u.contour }); return r; };   // le trait garde la forme d'origine
  const NOMS = ["position", "normal"];
  function refaire(g, T, premier) {   // T : des coins [x, y, z, nx, ny, nz]
    const r = new THREE.BufferGeometry(), L = g.userData.lisse; r.setAttribute("position", new THREE.Float32BufferAttribute(T.flatMap(q => q.slice(0, 3)), 3)); if (L) r.setAttribute("normal", new THREE.Float32BufferAttribute(T.flatMap(q => q.slice(3)), 3));
    r.userData = premier ? Object.assign({}, g.userData) : { lisse: L, contour: null }; return r;
  }
  const coins = g => { const [P, N] = NOMS.map(n => g.attributes[n]), T = []; for (let i = 0; i < P.count; i++) T.push([P.getX(i), P.getY(i), P.getZ(i), N ? N.getX(i) : 0, N ? N.getY(i) : 0, N ? N.getZ(i) : 0]); return T; };
  const entre = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t);
  /* coupe une forme net, là où d(x, y, z) passe par chacune des limites (rangées) : une liste de tranches, de la plus basse à la plus haute */
  function trancher(g, d, limites) {
    let reste = coins(g); const R = [];
    for (const l of limites) { const A = [], B = []; for (let i = 0; i < reste.length; i += 3) { const t = [reste[i], reste[i + 1], reste[i + 2]], v = t.map(q => d(q[0], q[1], q[2]) - l), bas = v.filter(x => x <= 0).length;
        if (bas === 3) { A.push(...t); continue; } if (!bas) { B.push(...t); continue; }
        const k = v.findIndex(x => (x <= 0) === (bas === 1)), [p, q, r] = [t[k], t[(k + 1) % 3], t[(k + 2) % 3]], [a, b, c] = [v[k], v[(k + 1) % 3], v[(k + 2) % 3]], m = entre(p, q, a / (a - b)), n = entre(p, r, a / (a - c));   // p est seul de son côté
        (bas === 1 ? A : B).push(p, m, n); (bas === 1 ? B : A).push(m, q, r, m, r, n); }
      R.push(A); reste = B; }
    R.push(reste); return R;
  }
  /* raccourcit les grandes arêtes, sans fente : une arête se coupe de la même façon des deux côtés */
  function raffiner(T, max) {
    const l = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
    for (let tour = 0; tour < 6; tour++) { const R = []; let n = 0;
      for (let i = 0; i < T.length; i += 3) { const [a, b, c] = [T[i], T[i + 1], T[i + 2]], L = [l(a, b), l(b, c), l(c, a)], m = Math.max(...L), k = L.indexOf(m); if (m <= max) { R.push(a, b, c); continue; }
        const [p, q, r] = [[a, b, c], [b, c, a], [c, a, b]][k], x = entre(p, q, .5); R.push(p, x, r, x, q, r); n++; }
      T = R; if (!n) break; }
    return T;
  }
  const marquer = (g, f) => { const P = g.attributes.position, N = g.attributes.normal, a = new Float32Array(P.count); for (let i = 0; i < P.count; i++) a[i] = f(P.getX(i), P.getY(i), P.getZ(i)); g.setAttribute("motif", new THREE.BufferAttribute(a, 1)); return g; };

  const SOUDURES = [[0, .266], [.42, .70], [.385, .80], [-.14, .745], [-.41, .336], [.57, .34]];   // là où l'eau reste
  return {
    satine: { nom: "Satinée", vernis: .32 },
    /* poudrée, sans éclat ; le filet se fond ton sur ton */
    mat: { nom: "Mate", vernis: 0, teintes: c => { const p = melange(c.cadre, "#7F8388", .2); return Object.assign({}, c, { cadre: p, cadre2: melange(p, new THREE.Color(c.cadre).getHSL({}).l > .45 ? "#1C1C22" : "#F2F0E8", .24) }); } },
    /* laquée, plusieurs couches : l'horizon se reflète le long des tubes, le soleil y fait un point vif */
    brillant: { nom: "Brillante", vernis: .97 },
    /* l'avant d'une couleur, l'arrière de l'autre ; on passe de l'une à l'autre par des bandes en biais, de plus en plus larges ; les filets du cadre s'effacent : une seule idée à la fois */
    deux: { nom: "Deux couleurs", vernis: .6, peindre(g, hex, { C1, C2, dir, pres }) { const h = aPlat(g), T = trancher(h, (x, y, z) => (z - dir.O[0]) * .91 + (y - dir.O[1]) * .415, pres([-.327, -.319, -.302, -.286, -.276], [-.322, -.306, -.280])); let p = true;
        return T.map((t, i) => [t, i % 2 ? C1 : C2]).filter(([t]) => t.length).map(([t, c]) => { const r = refaire(h, t, p); p = false; return [r, c]; }); } },
    /* du filet, en bas, à la couleur du cadre, en haut : on le voit aussi de dos, sur les haubans */
    degrade: { nom: "Dégradée", vernis: .5, peindre(g, hex, { C1, C2 }) { if (hex !== C1) return [[g, hex]]; const h = aPlat(g), P = h.attributes.position, a = new THREE.Color(C1), b = new THREE.Color(C2), c = new THREE.Color(), D = new Float32Array(P.count * 3);
        for (let i = 0; i < P.count; i++) { c.copy(b).lerp(a, Math.max(0, Math.min(1, (P.getY(i) - .33) / .44))); D.set([c.r, c.g, c.b], i * 3); } h.userData.teintes = D; return [[h, hex]]; } },
    /* nacrée : de face, la couleur du cadre ; vers les bords, elle glisse vers les teintes voisines (l'orange vers le rose puis le violet, le bleu vers le violet puis le rose) */
    cameleon: { nom: "Caméléon", vernis: .8, peindre(g, hex) { const s = new THREE.Color(hex).getHSL({}), h = s.s < .15 ? .5 : s.h, monte = h > .25 && h < .7; return [[marquer(aPlat(g), () => 6 + (Math.min(.98, h) + (monte ? 0 : 1)) / 2), hex]]; } },
    /* oubliée dehors : la peinture passe, la rouille la mange depuis les soudures et vers le bas ; un coeur brun, un bord orangé (matieres.js, ROUILLE) */
    rouille: { nom: "Rouillée", vernis: 0, teintes: c => Object.assign({}, c, { cadre: melange(c.cadre, "#A8A08C", .3), cadre2: melange(c.cadre2, "#A8A08C", .3) }),
      peindre(g, hex) { const h = aPlat(g), r = refaire(h, raffiner(coins(h), .13), true); return [[marquer(r, (x, y, z) => 7 + Math.max(0, Math.min(.99, .56 + .3 * ((Math.sin(z * 47 + y * 38 + x * 110) + Math.sin(y * 61 - z * 43 + x * 150 + 1.7)) * .55 - .62 - (y - .5) * .7 + 1.1 * Math.exp(-11 * Math.min(...SOUDURES.map(([u, v]) => Math.hypot(z - u, y - v)))))))), hex]]; } },
  };
})();
