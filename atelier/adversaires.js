/* dans la page du jeu, appelé par adversaires.py : un cycliste du jeu (figurine.js, velopop.js) devient des tableaux.
   La pose de référence : assis, mains aux cocottes, manivelle à 0. Tout est donné dans le repère du groupe (les roues au sol, l'avant vers +Z). */
window.ATELIER_ADV = (() => {
  const CORPS = ["pelvis", "spine_01", "spine_02", "spine_03", "neck_01", "head", ...["l", "r"].flatMap(c => ["clavicle", "upperarm", "lowerarm", "hand", "thigh", "calf", "foot", "ball"].map(n => n + "_" + c))];
  const VELO = ["velo", "pedalier", "pedale_l", "pedale_r"], OS = [...CORPS, ...VELO], ROUES = ["roue_av", "roue_ar", "rayons_av", "rayons_ar"], TOUS = [...OS, ...ROUES], num = n => TOUS.indexOf(n);
  const CLE = {peau: 1, iris: 2, cheveux: 3, tete_couleur: 4, couleurs: [5, 6, 7], bas_couleurs: [8, 9], chaussettes_couleur: 10, chaussures_couleur: 11, gants_couleur: 15}, CLEV = {cadre: 17, cadre2: 18, jante: 19, selle: 20, guidoline: 21, pneu: 22};
  const hex = (n, b) => "#" + [b ? 40 + n * 9 : 250 - n * 7, b ? 230 - n * 8 : 60 + n * 5, b ? 255 - n * 9 : 30 + n * 9].map(v => v.toString(16).padStart(2, "0")).join("");   // deux jeux de couleurs témoins : on y lit d'où vient chaque couleur
  const temoins = (C, b) => Object.fromEntries(Object.entries(C).map(([k, n]) => [k, Array.isArray(n) ? n.map(x => hex(x, b)) : hex(n, b)]));
  const CALME = {effort: .5, fatigue: 0, vent: 0, routeBulle: true, regardCourbe: 0, virage: 0, danse: false, sprint: false};
  const formes = e => { const F = formesDe(e.figurine.skeleton, true); return F.a.map((a, i) => [a.x, a.y, a.z, F.b[i].x, F.b[i].y, F.b[i].z].map(v => +v.toFixed(4))); };   // ses formes simples dans la pose de référence, pour la lumière (code/cycliste/lumiere.js, FORMES)
  function installer(e, o) { e.gestesAuto = false; e.prochainRegard = 1e9; for (let i = 0; i < 160; i++) { e.arretT = 0; e.poser(.05, Object.assign({}, CALME, o)); } }
  function tenir(e, a, o, dt = 1e-4) { e.angle = a; e.phS = 0; e.arretT = 0; e.departT = 0; e.poser(dt, Object.assign({}, CALME, o)); e.groupe.updateMatrixWorld(true); }
  const REF = {cadence: 85, vitesse: 5, mains: "cocottes"}, b64 = a => { const u = new Uint8Array(a.buffer, a.byteOffset, a.byteLength); let s = ""; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); };
  /* b : un des deux jeux de témoins ; rien : ses vraies couleurs (les personnages) */
  async function monter(f, b) { const vrai = b === undefined, e = await Coureur.equipage({velo: VeloPop.fabriquer(Object.assign({}, f.velo, vrai ? {} : {couleurs: temoins(CLEV, b)}))}); Figurine.habiller(e, Object.assign({}, f.corps, vrai ? {} : temoins(CLE, b))); return e; }
  /* ---- les engins ---- : pas un vélo, mais le même squelette de pièces (selle, prises, appuis des pieds) : le cycliste du jeu s'y pose tout seul (coureur.js, poser).
     Une pièce : [os, forme, couleur, étiquette]. Repère du vélo : x à gauche, y en haut, z devant. mains, pieds, selle : où il se tient ; angle : sa manivelle ne tourne pas */
  const ENGINS = {
    trottinette(q, v) {
      const {tuyau, tubeG, boiteG, bouleG, disqueG, courbe} = VeloPop.outils, R = .115, AR = v(0, R, -.43), AV = v(0, R, .46), Z = y => .465 - (y - .235) * .185, T = [v(0, .235, Z(.235)), v(0, 1.045, Z(1.045))], zb = Z(1.045), [G, G2, S] = q.teintes, N = "#24262E", n2 = "#3A3C44";
      for (const [os, C] of [["roue_ar", AR], ["roue_av", AV]]) { q(os, tuyau([[-.024, .094], [-.019, .110], [0, .115], [.019, .110], [.024, .094]].map(([x]) => v(C.x + x, C.y, C.z)), [.094, .110, .115, .110, .094], 20), N, "pneu"); q(os, disqueG(C, .062, .054, 14), G2); q(os, disqueG(C, .024, .066, 10), n2); for (let k = 0; k < 3; k++) { const a = k * 2.0944; q(os, disqueG(v(C.x, C.y + Math.cos(a) * .043, C.z + Math.sin(a) * .043), .0095, .057, 6), N); } }
      const L = [[-.375, .150], [-.33, .138], [-.1, .132], [.20, .132], [.285, .150], [.355, .205], [.432, .262]].map(([z, y]) => v(0, y, z));   // le plateau, qui remonte vers la direction
      q("velo", tuyau(courbe(L, 17), courbe([[.070, .020], [.082, .0225], [.086, .023], [.086, .023], [.070, .022], [.040, .022], [.030, .026]].map(([x, y]) => v(x, y, 0)), 17).map(w => ({x: w.x, y: w.y})), 12), G);
      q("velo", boiteG(v(0, .1575, -.055), .128, .006, .56), N, "detail"); for (const z of [-.24, -.14, -.04, .06, .16]) q("velo", boiteG(v(0, .162, z), .118, .003, .012), n2, "detail");
      for (const s of [1, -1]) q("velo", tubeG(v(s * .046, .150, -.36), v(s * .046, R, -.43), .014, .015, 6), n2);
      const F = []; for (let k = 0; k <= 7; k++) { const a = 1.15 + k * .235; F.push(v(0, R + Math.sin(a) * .142, -.43 + Math.cos(a) * .142)); } q("velo", tuyau(F, {x: .036, y: .006}, 8), N); q("velo", boiteG(v(0, .185, -.561), .042, .020, .014), "#E0342A", "detail");
      const f = []; for (let k = 0; k <= 7; k++) { const a = .35 + k * .27; f.push(v(0, R + Math.sin(a) * .142, .46 + Math.cos(a) * .142)); } q("direction", tuyau(f, {x: .036, y: .006}, 8), N);
      for (const s of [1, -1]) q("direction", tuyau([v(s * .044, R, .46), v(s * .044, .215, .465), v(s * .018, .250, .463)], .013, 6), n2);
      q("direction", tubeG(T[0], T[1], .027, .021, 10), G); q("direction", tubeG(v(0, .30, Z(.30)), v(0, .375, Z(.375)), .036, .034, 10), N); q("direction", tubeG(v(0, .52, Z(.52)), v(0, .66, Z(.66)), .0268, .026, 10), G2);
      q("direction", tubeG(v(-.255, 1.045, zb), v(.255, 1.045, zb), .013, .013, 8), N); for (const s of [1, -1]) { q("direction", tubeG(v(s * .150, 1.045, zb), v(s * .262, 1.045, zb), .0185, .0195, 8), G2); q("direction", tuyau([v(s * .135, 1.040, zb + .01), v(s * .16, 1.030, zb + .04), v(s * .235, 1.022, zb + .05)], .006, 5), n2, "detail"); }
      q("direction", boiteG(v(0, 1.068, zb - .003), .075, .020, .052), N, "detail"); q("direction", boiteG(v(0, 1.0795, zb - .004), .056, .003, .036), "#8FE3D4", "detail"); q("direction", bouleG(v(0, .955, Z(.955) + .035), .034, 1, 1, .7), N); q("direction", bouleG(v(0, .955, Z(.955) + .051), .026, 1, 1, .6), "#FFF3C4", "detail");
      return {AR, AV, R, selle: v(0, .905, -.180), prises: s => ({p: v(s * .205, 1.045, zb), axe: [-s, 0, 0], r: .019, dos: [s * .3, 1, 0]}), pieds: {l: v(.030, .170, .150), r: v(-.030, .170, -.115)}, angle: 0, danse: true, feu: [0, .185, -.57]};
    },
    mobilette(q, v) {
      const {tuyau, tubeG, boiteG, bouleG, disqueG, anneauG, courbe} = VeloPop.outils, R = .30, AR = v(0, R, -.50), AV = v(0, R, .66), [C1, C2] = q.teintes, N = "#24262E", F = "#3A3C44", X = "#C9CED6", CUIR = "#8A5230", deux = f => { for (const s of [1, -1]) f(s); };
      for (const [os, C] of [["roue_ar", AR], ["roue_av", AV]]) { q(os, anneauG(C, R - .031, .031, 30, 8), N, "pneu"); deux(s => q(os, anneauG(v(s * .012, C.y, C.z), R - .043, .022, 30, 5), "#F0E6CE")); q(os, anneauG(C, R - .064, .012, 28, 5), X); q(os, disqueG(C, .062, .078, 14), X); q(os, disqueG(C, .020, .110, 8), F);
        for (let k = 0; k < 14; k++) { const a = k / 14 * 6.2832, b = a + (k % 2 ? .5 : -.5), s = k % 4 < 2 ? 1 : -1; q(os, tubeG(v(s * .030, C.y + Math.sin(b) * .055, C.z + Math.cos(b) * .055), v(0, C.y + Math.sin(a) * (R - .066), C.z + Math.cos(a) * (R - .066)), .0028, .0028, 4, 0), X, "rayons"); }
        q(os, disqueG(C, R - .066, .002, 24), "#AEB4BE", "voile"); }
      const aile = (C, a, b, r, l, n = 12) => tuyau(Array.from({length: n + 1}, (_, k) => { const t = a + (b - a) * k / n; return v(0, C.y + Math.sin(t) * r, C.z + Math.cos(t) * r); }), {x: l, y: .010}, 8);
      q("velo", aile(AR, .75, 3.45, R + .030, .056), C1); q("direction", aile(AV, .55, 3.05, R + .030, .052), C1);
      // la poutre : elle descend de la direction, passe sous le réservoir et remonte sous la selle
      const P = courbe([[.405, .790], [.330, .660], [.215, .535], [.060, .470], [-.110, .490], [-.250, .580], [-.330, .640]].map(([z, y]) => v(0, y, z)), 17); q("velo", tuyau(P, P.map((_, k) => { const t = k / 16; return {x: .040 + .026 * Math.sin(Math.PI * t), y: .044 + .046 * Math.sin(Math.PI * Math.min(1, t * 1.15))}; }), 12), C1);
      deux(s => q("velo", tuyau(P.slice(2, 13).map(w => v(s * .0635, w.y + .004, w.z)), {x: .006, y: .026}, 6), C2)); q("velo", tubeG(v(0, .655, .262), v(0, .676, .272), .024, .024, 10), X);   // le filet clair, le bouchon
      // le moteur, son carter, le cylindre à ailettes, l'échappement
      q("velo", disqueG(v(0, .315, .015), .098, .120, 16), F); deux(s => { q("velo", disqueG(v(s * .064, .315, .015), .082, .018, 16), C2); q("velo", disqueG(v(s * .075, .315, .015), .030, .010, 10), X); });
      for (let k = 0; k < 5; k++) q("velo", tubeG(v(0, .352 + k * .019, .105 + k * .021), v(0, .359 + k * .019, .113 + k * .021), .054 - k * .002, .054 - k * .002, 10), k % 2 ? F : X); q("velo", boiteG(v(0, .40, -.04), .07, .12, .10), F);
      q("velo", tuyau(courbe([[-.035, .335, .165], [-.075, .250, .175], [-.095, .175, .080], [-.105, .165, -.12]].map(a => v(...a)), 10), .014, 7), X); q("velo", tuyau([v(-.105, .165, -.10), v(-.108, .167, -.14), v(-.114, .182, -.52), v(-.115, .186, -.60)], [.016, .034, .034, .020], 10), X);
      deux(s => { q("velo", tuyau([v(s * .062, .345, -.05), v(s * .066, .325, -.28), v(s * .062, R, -.50)], .016, 7), C1); q("velo", tubeG(v(s * .078, .615, -.335), v(s * .078, .330, -.475), .019, .019, 8), F); q("velo", tubeG(v(s * .078, .500, -.391), v(s * .078, .350, -.465), .026, .026, 8), X); });
      // la selle, large, sur ses ressorts
      q("velo", tubeG(v(0, .600, -.290), v(0, .775, -.275), .020, .018, 8), X); q("velo", tuyau([[-.425, .822], [-.405, .826], [-.330, .826], [-.250, .820], [-.170, .816], [-.095, .814], [-.070, .806]].map(([z, y]) => v(0, y, z)), [[.060, .020], [.108, .034], [.124, .038], [.104, .035], [.062, .030], [.040, .024], [.022, .012]].map(([x, y]) => ({x, y})), 14), N); deux(s => q("velo", tubeG(v(s * .070, .728, -.355), v(s * .070, .800, -.355), .018, .018, 8), X)); q("velo", boiteG(v(0, .735, -.320), .150, .016, .100), F);
      // le porte-bagages et ses sacoches de cuir
      deux(s => { q("velo", tuyau([v(s * .062, .700, -.42), v(s * .066, .700, -.60), v(s * .058, .700, -.80)], .0075, 6), X); q("velo", tubeG(v(s * .066, .700, -.72), v(s * .060, R, -.51), .0065, .0065, 5), X); for (const [y, h, x, e, c] of [[.545, .235, .132, .078, CUIR], [.632, .085, .136, .088, "#6E3F24"]]) q("velo", tuyau([v(s * x, y, -.735), v(s * x, y, -.715), v(s * x, y, -.475), v(s * x, y, -.455)], [[e * .42, h * .42], [e * .66, h * .60], [e * .66, h * .60], [e * .42, h * .42]].map(([a, b]) => ({x: a, y: b})), 8), c); for (const z of [-.655, -.535]) q("velo", boiteG(v(s * (.136 + .055), .600, z), .010, .110, .022), "#D9A25A", "detail"); });
      for (const z of [-.47, -.60, -.78]) q("velo", tubeG(v(-.064, .700, z), v(.064, .700, z), .006, .006, 5), X); q("velo", tubeG(v(-.112, .748, -.625), v(.112, .748, -.625), .048, .048, 12), "#7A8A5A"); deux(s => q("velo", tubeG(v(s * .066 - .006, .748, -.625), v(s * .066 + .006, .748, -.625), .0505, .0505, 12), CUIR));   // une couverture roulée
      q("velo", boiteG(v(0, .625, -.808), .066, .040, .030), "#E0342A"); q("velo", boiteG(v(0, .625, -.79), .080, .054, .020), X); q("velo", boiteG(v(0, .510, -.836), .150, .105, .006), "#F2F1EA");   // le feu, une plaque blanche
      // la fourche, le phare, le grand guidon, un rétroviseur
      deux(s => { q("direction", tuyau([v(s * .064, .800, .405), v(s * .066, .560, .515), v(s * .062, R, .66)], [.022, .021, .015], 8), C1); q("direction", tubeG(v(s * .0665, .470, .5585), v(s * .064, .370, .616), .0245, .0225, 8), X); }); q("direction", tubeG(v(0, .770, .418), v(0, .930, .352), .030, .030, 10), F); q("direction", boiteG(v(0, .800, .408), .160, .030, .060), C1);
      q("direction", tuyau([v(0, .885, .385), v(0, .890, .420), v(0, .892, .500), v(0, .893, .530)], [.034, .066, .078, .078], 14), C1); q("direction", tubeG(v(0, .893, .528), v(0, .893, .542), .081, .078, 14), X); q("direction", disqueG(v(0, .893, .541), .001, .001, 4), X, "detail"); q("direction", bouleG(v(0, .893, .536), .070, 1, 1, .28), "#FFF3C4", "detail");
      deux(s => { q("direction", tuyau(courbe([[0, .940, .350], [.090, .965, .365], [.190, 1.030, .310], [.270, 1.045, .230], [.355, 1.040, .155]].map(([x, y, z]) => v(s * x, y, z)), 13), .0125, 8), X); q("direction", tubeG(v(s * .262, 1.045, .238), v(s * .362, 1.040, .149), .0185, .0195, 8), N); q("direction", tuyau([v(s * .250, 1.040, .275), v(s * .300, 1.026, .262), v(s * .350, 1.018, .205)], .0055, 5), X, "detail"); });
      q("direction", tuyau([v(.235, 1.045, .260), v(.285, 1.110, .285), v(.330, 1.160, .285)], .0055, 5), X); q("direction", bouleG(v(.345, 1.185, .285), .044, 1, 1, .35), F); q("direction", bouleG(v(.345, 1.185, .278), .038, 1, 1, .28), "#CFE3EC", "detail");
      deux(s => { q("velo", tubeG(v(s * .06, .262, .150), v(s * .215, .262, .150), .011, .011, 6), F); q("velo", tubeG(v(s * .120, .266, .150), v(s * .218, .266, .150), .018, .018, 7), N); });
      return {AR, AV, R, selle: v(0, .855, -.245), prises: s => ({p: v(s * .312, 1.0425, .1935), axe: v(-s * .1, .005, .089).normalize().toArray(), r: .019, dos: [s * .45, .9, .1]}), pieds: {l: v(.168, .290, .165), r: v(-.168, .290, .165)}, angle: Math.PI / 2, feu: [0, .625, -.825]};
    }};
  function engin(nom, teintes) {
    const v = (x, y, z) => new THREE.Vector3(x, y, z), par = {}, os = {}, scene = new THREE.Group(), q = (n, g, c, tag) => { (par[n] = par[n] || []).push([g, c, "fort", tag]); }; q.teintes = teintes; const E = ENGINS[nom](q, v);
    const bone = (n, p, pere) => { const b = new THREE.Bone(); b.name = n; b.userData.monde = p; b.position.copy(pere ? p.clone().sub(pere.userData.monde) : p); (pere || scene).add(b); return os[n] = b; };
    const V = bone("velo", v(0, 0, 0)), D = bone("direction", E.prises(0).p.clone(), V); bone("roue_av", E.AV, bone("fourche_bas", E.AV, D)); bone("roue_ar", E.AR, V); const pe = bone("pedalier", v(0, .3, 0), V); bone("selle", E.selle, V);
    for (const c of ["l", "r"]) { const s = c === "l" ? 1 : -1; bone("appui_" + c, E.pieds[c], bone("pedale_" + c, E.pieds[c], pe)); for (const m of ["cocotte", "cintre", "bas"]) bone(m + "_" + c, E.prises(s).p, D).userData.prise = E.prises(s); }
    for (const n in par) { const M = {}; for (const [g, c, , tag] of VeloPop.outils.enfouis(par[n].map(p => [p[0], p[1], "fort", p[3]]))) (M[tag || ""] = M[tag || ""] || []).push(VeloPop.outils.peint(g, c)); const o = os[n].userData.monde;
      for (const t in M) { const g = THREE.BufferGeometryUtils.mergeBufferGeometries(M[t].map(h => { for (const a in h.attributes) if (!["position", "normal", "color", "motif"].includes(a)) h.deleteAttribute(a); return h; })).translate(-o.x, -o.y, -o.z), voile = t === "voile", m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({vertexColors: true, transparent: voile, side: voile ? 2 : 0})); m.name = "piece_fort" + (t && "_" + t); if (t) m.userData.tag = t; if (voile) { m.userData.voile = 1; m.visible = false; } os[n].add(m); } }
    scene.userData.rayons = {av: E.R, ar: E.R}; return {scene, animations: [], E};
  }
  /* ses gestes : g(t) pour chaque instant du cycle (t de 0 à 1) → où vont la selle (le bassin), les pieds, de combien le corps penche, tourne ; tete : la tête qui bat la mesure */
  const GESTES_ENGIN = {
    trottinette: {   // les genoux jouent ; dans une côte, il pousse du pied droit pour aider le moteur
      assis: t => { const s = Math.sin(2 * Math.PI * t), c = Math.cos(2 * Math.PI * t); return {selle: [.006 * c, -.012 - .012 * s, .008 * c], penche: .012 * c, o: {effort: .3}}; },
      haut: t => { const l = (a, b) => { const x = Math.max(0, Math.min(1, (t - a) / (b - a))); return x * x * (3 - 2 * x); }, avant = l(0, .26) - l(.26, .50), leve = Math.sin(Math.PI * l(.50, .92)), z = -.115 + .30 * l(0, .26) - .78 * l(.26, .50) + .48 * l(.50, .92), sol = l(.04, .26) * (1 - l(.50, .62)), cote = l(.02, .18) * (1 - l(.74, .96));
        return {selle: [.018 * cote, -.030 - .060 * sol, .02 + .03 * sol], penche: .05 * cote, r: [-.030 - .125 * cote, .170 - .145 * sol + .10 * leve + .05 * Math.sin(Math.PI * l(0, .26)), z], o: {effort: .8, fatigue: .8}}; },
      bas: null, tete: t => .02 * Math.sin(4 * Math.PI * t)},
    mobilette: {   // il chantonne : la tête bat la mesure ; dans une côte, il encourage la machine d'avant en arrière
      assis: t => { const s = Math.sin(2 * Math.PI * t); return {selle: [0, .003 * s, 0], penche: .010 * s, o: {effort: .3}}; },
      haut: t => { const s = Math.sin(2 * Math.PI * t); return {selle: [0, 0, .035 * s], penche: 0, o: {effort: .8, fatigue: .9 + .9 * s}}; }, bas: t => { const s = Math.sin(2 * Math.PI * t); return {selle: [0, .004 * s, -.02], penche: .008 * s, o: {effort: .4, fatigue: .35}}; }, tete: t => .07 * Math.pow(Math.max(0, Math.sin(4 * Math.PI * t)), 2)}};
  async function monterEngin(f) { const s = engin(f.engin, f.teintes), e = await Coureur.equipage({velo: s}); e.engin = s.E; e.gestes = GESTES_ENGIN[f.engin]; Figurine.habiller(e, f.corps); return e; }
  function tenirEngin(e, G, t, arret, dt = 1e-4) {
    const E = e.engin, vo = e.vo, o = Object.assign({cadence: 0, vitesse: arret ? 0 : 5, mains: "cocottes", danse: !!E.danse}, G.o), d = (b, p) => vo[b].position.copy(p).sub(vo[b].parent.userData.monde); vo.selle.position.set(E.selle.x + G.selle[0], E.selle.y + G.selle[1], E.selle.z + G.selle[2]);
    const pieds = {l: E.pieds.l, r: G.r ? new THREE.Vector3(...G.r) : E.pieds.r}; for (const c of ["l", "r"]) { d("pedale_" + c, pieds[c]); vo["appui_" + c].position.set(0, 0, 0); }
    e.angle = arret ? .9 : E.angle; e.phS = 0; e.arretT = 0; e.departT = 0; e.poser(dt, Object.assign({}, CALME, o, {virage: G.penche * -1})); e.groupe.updateMatrixWorld(true); }
  function retoucher(e, a) { const m = e.os.head.matrixWorld, p = new THREE.Vector3().setFromMatrixPosition(m); m.premultiply(new THREE.Matrix4().makeTranslation(-p.x, -p.y, -p.z)).premultiply(new THREE.Matrix4().makeRotationX(a)).premultiply(new THREE.Matrix4().makeTranslation(p.x, p.y, p.z)); }
  function installerEngin(e, G, arret) { e.gestesAuto = false; e.prochainRegard = 1e9; for (let i = 0; i < 160; i++) tenirEngin(e, G, 0, arret, .05); }
  const REPOS = {selle: [0, 0, 0], penche: 0, o: {effort: .3}};
  async function modeleEngin(f) {
    const e = await monterEngin(f); installerEngin(e, REPOS); tenirEngin(e, REPOS, 0); const formes = coins(e), C = Float32Array.from(atob(formes.C), c => c.charCodeAt(0)), n = formes.n; return {formes, motifs: [[{C: formes.C, n}]]};
  }
  async function postureEngin(f, N) {
    const e = await monterEngin(f), g = e.gestes, m = new THREE.Matrix4(), poses = [], ou = {}; installerEngin(e, REPOS); tenirEngin(e, REPOS, 0); const inv = OS.map(n => new THREE.Matrix4().copy(osDe(e, n).matrixWorld).invert()), lieu = n => new THREE.Vector3().setFromMatrixPosition(osDe(e, n).matrixWorld).toArray(), L = {roue_av: lieu("roue_av"), roue_ar: lieu("roue_ar"), tete: lieu("head"), cou: lieu("neck_01"), feu: e.engin.feu, formes: formes(e)};
    const noter = () => { for (let i = 0; i < OS.length; i++) { const t = m.multiplyMatrices(osDe(e, OS[i]).matrixWorld, inv[i]).elements; poses.push(t[0], t[4], t[8], t[12], t[1], t[5], t[9], t[13], t[2], t[6], t[10], t[14]); } }, ici = () => poses.length / 12 / OS.length;
    for (const nom of ["assis", "haut", "bas"]) { if (!g[nom]) { ou[nom] = ou.assis; continue; } ou[nom] = ici(); installerEngin(e, g[nom](0)); for (let k = 0; k < N; k++) { const G = g[nom](k / N); for (let i = 0; i < 12; i++) tenirEngin(e, G, k / N, false, .05); tenirEngin(e, G, k / N); retoucher(e, g.tete(k / N)); noter(); } } ou.danse = ou.assis;
    ou.arret = ici(); installerEngin(e, REPOS, true); tenirEngin(e, REPOS, 0, true); noter();
    for (const [nom, c] of [["salut_l", "l"], ["salut_r", "r"]]) { installerEngin(e, REPOS); ou[nom] = ici(); e.salutCote = c; e.jouer("salut"); for (let k = 0; k < 23; k++) { tenirEngin(e, REPOS, 0, false, .1); noter(); } e.geste = null; }
    return Object.assign(L, {poses: b64(new Float32Array(poses)), ou, os: TOUS, rayons: [e.engin.R, e.engin.R]});
  }
  const osDe = (e, n) => CORPS.includes(n) ? e.os[n] : e.vo[n];
  /* ce qui ne se voit jamais (les cheveux sous le casque, l'intérieur d'un tube) : chaque pièce rigide est regardée seule, de 60 côtés ; un triangle qu'aucune image ne montre est jeté */
  function visibles(P, O, S) {
    const n = S.length / 3, vu = new Uint8Array(n).fill(1), T = 1024, cible = new THREE.WebGLRenderTarget(T, T), D = new Uint8Array(T * T * 4), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 4), sc = new THREE.Scene(), mat = new THREE.ShaderMaterial({side: THREE.DoubleSide,
      vertexShader: "attribute vec3 aId; varying vec3 vId; void main() { vId = aId; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }", fragmentShader: "varying vec3 vId; void main() { gl_FragColor = vec4(gl_FrontFacing ? vId : vec3(0.), 1.); }"});
    const fond = new THREE.Color(), a0 = renderer.getClearAlpha(); renderer.getClearColor(fond); renderer.setClearColor(0, 1);
    for (const nom of ["head", "velo", "pedalier"]) { const L = []; for (let k = 0; k < n; k++) if (O[9 * k] === num(nom) && S[3 * k] < 9 && [0, 1, 2].every(j => O[9 * k + 3 * j + 2] === 1)) L.push(k); if (!L.length) continue;   // un engin n'a pas de pédalier
      const q = new Float32Array(L.length * 9), id = new Float32Array(L.length * 9); L.forEach((k, i) => { for (let j = 0; j < 9; j++) q[9 * i + j] = P[9 * k + j]; for (let j = 0; j < 3; j++) { id[9 * i + 3 * j] = (i + 1 & 255) / 255; id[9 * i + 3 * j + 1] = (i + 1 >> 8 & 255) / 255; id[9 * i + 3 * j + 2] = 0; } });
      const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(q, 3)); g.setAttribute("aId", new THREE.BufferAttribute(id, 3)); g.computeBoundingSphere(); const {center: c, radius: r} = g.boundingSphere, m = new THREE.Mesh(g, mat); m.frustumCulled = false; sc.add(m);
      const Z = new Uint8Array(L.length + 1); Object.assign(cam, {left: -r, right: r, top: r, bottom: -r, far: 3 * r}); cam.updateProjectionMatrix();
      for (let i = 0; i < 60; i++) { const y = 1 - (i + .5) / 30, s = Math.sqrt(1 - y * y), f = i * 2.399963; cam.position.set(c.x + 1.4 * r * s * Math.cos(f), c.y + 1.4 * r * y, c.z + 1.4 * r * s * Math.sin(f)); cam.lookAt(c); cam.updateMatrixWorld();
        renderer.setRenderTarget(cible); renderer.clear(); renderer.render(sc, cam); renderer.readRenderTargetPixels(cible, 0, 0, T, T, D); for (let j = 0; j < D.length; j += 4) Z[D[j] + 256 * D[j + 1]] = 1; }
      L.forEach((k, i) => { vu[k] = Z[i + 1]; }); sc.remove(m); g.dispose(); }
    renderer.setRenderTarget(null); renderer.setClearColor(fond, a0); cible.dispose(); return vu;
  }
  /* les couleurs de tous les coins d'une pièce du vélo. Le flanc d'un pneu, la rouille : peints au point près dans le jeu (matieres.js, FLANC) ; ici, triangle par triangle */
  const GOMME = [.1137, .1137, .1333], PEINT = {1: [.72, .475, .286], 2: [.94, .886, .76], 7: [.56, .29, .15]};
  function couleurs(g) {
    const A = g.attributes, n = g.index ? g.index.count : A.position.count, J = k => g.index ? g.index.getX(k) : k, L = [];
    for (let k = 0; k < n; k += 3) { const I = [J(k), J(k + 1), J(k + 2)], M = I.map(i => A.motif ? A.motif.getX(i) : 0), s = Math.floor(Math.min(...M)), f = M.reduce((a, m) => a + m - s, 0) / 3 > .56;
      for (const i of I) { const c = [A.color.getX(i), A.color.getY(i), A.color.getZ(i)]; L.push(...(PEINT[s] ? f ? PEINT[s] : c : s === 3 ? f ? c : GOMME : s === 4 ? f ? GOMME : c : c)); } }
    return L;
  }
  /* tous les coins de tous les triangles, dans la pose de référence */
  function coins(e) {
    const P = [], N = [], C = [], O = [], S = [], F = [], v = new THREE.Vector3(), w = new THREE.Vector3(), m = new THREE.Matrix4(), M3 = new THREE.Matrix3(), fig = e.figurine, g = fig.geometry, A = g.attributes, sk = fig.skeleton;
    const parent = {}; sk.bones.forEach((b, i) => { let q = b; while (q && num(q.name) < 0) q = q.parent; parent[i] = q ? num(q.name) : 0; });   // les doigts suivent la main
    const M = sk.bones.map((b, i) => new THREE.Matrix4().multiplyMatrices(b.matrixWorld, sk.boneInverses[i])), L = M.map(x => new THREE.Matrix3().getNormalMatrix(x));
    for (let k = 0; k < g.index.count; k++) { const i = g.index.getX(k); let p = [0, 0, 0], n = [0, 0, 0]; const b = [A.skinIndex.getX(i), A.skinIndex.getY(i)], q = [A.skinWeight.getX(i), A.skinWeight.getY(i)];
      for (let j = 0; j < 2; j++) if (q[j] > 0) { v.fromBufferAttribute(A.position, i).applyMatrix4(M[b[j]]); w.fromBufferAttribute(A.normal, i).applyMatrix3(L[b[j]]); p = [p[0] + v.x * q[j], p[1] + v.y * q[j], p[2] + v.z * q[j]]; n = [n[0] + w.x * q[j], n[1] + w.y * q[j], n[2] + w.z * q[j]]; }
      P.push(...p); N.push(...n); C.push(A.color.getX(i), A.color.getY(i), A.color.getZ(i)); const b1 = parent[b[0]], b2 = q[1] > 0 ? parent[b[1]] : b1; O.push(b1, b2, b1 === b2 ? 1 : q[0]); S.push(0); const fl = A.flotte ? A.flotte.getX(i) : 0; F.push(Math.abs(fl) > .31 ? fl : 0); }   // F : une cape qui ondule
    e.velo.traverse(o => { if (!o.isMesh) return; const voile = !!o.userData.voile, tag = o.userData.tag || ""; if (!voile && !o.visible) return; const h = o.geometry, B = h.attributes, n = h.index ? h.index.count : B.position.count;
      let q = o.parent; while (q && !["velo", "direction", "fourche_bas", "roue_av", "roue_ar", "pedalier", "pedale_l", "pedale_r"].includes(q.name)) q = q.parent; const nom = q ? q.name : "velo", os = num(tag === "rayons" ? nom.replace("roue", "rayons") : ["direction", "fourche_bas"].includes(nom) ? "velo" : nom);
      const sorte = voile ? 9 : tag === "pneu" ? 2 : o.name === "piece_fort" && /^(direction|velo)$/.test(nom) ? 3 : o.name === "chaine" || ["detail", "chape", "chapeAv"].includes(tag) ? 5 : tag === "rayons" ? 6 : 4;   // 2, 3 : cernés d'un trait (cerne, matieres.js) ; 5 : jamais repris
      M3.getNormalMatrix(o.matrixWorld); for (const c of couleurs(h)) C.push(c);
      for (let k = 0; k < n; k++) { const i = h.index ? h.index.getX(k) : k; v.fromBufferAttribute(B.position, i).applyMatrix4(o.matrixWorld); w.fromBufferAttribute(B.normal, i).applyMatrix3(M3).normalize(); P.push(v.x, v.y, v.z); N.push(w.x, w.y, w.z); O.push(os, os, 1); S.push(sorte); F.push(0); } });
    return {V: b64(visibles(P, O, S)), P: b64(new Float32Array(P)), N: b64(new Float32Array(N)), C: b64(new Float32Array(C)), O: b64(new Float32Array(O)), S: b64(new Uint8Array(S)), F: b64(new Float32Array(F)), n: S.length};
  }
  /* un modèle : ses formes une fois, puis ses seules couleurs, pour chaque dessin de maillot et chaque jeu de témoins */
  async function modele(f, motifs) {
    const r = {motifs: []};
    for (const m of motifs) { const L = []; for (const b of motifs.length > 1 ? [false, true] : [undefined]) {   // un seul dessin : un personnage, à ses vraies couleurs
      const e = await monter({velo: f.velo, corps: Object.assign({}, f.corps, m === "uni" && motifs.length > 1 ? {motif: "bandes", ton_sur_ton: true} : {motif: m})}, b); if (!r.formes) { installer(e, REF); tenir(e, 0, REF); r.formes = coins(e); }
      const C = [], prendre = (g, A) => { for (let k = 0, n = g.index ? g.index.count : A.count; k < n; k++) { const i = g.index ? g.index.getX(k) : k; C.push(A.getX(i), A.getY(i), A.getZ(i)); } };
      prendre(e.figurine.geometry, e.figurine.geometry.attributes.color); e.velo.traverse(o => { if (o.isMesh && (o.visible || o.userData.voile)) for (const c of couleurs(o.geometry)) C.push(c); }); L.push({C: b64(new Float32Array(C)), n: C.length / 3}); } r.motifs.push(L); }
    return r;
  }
  /* une façon de se tenir : ce que fait chaque os (par rapport à la pose de référence) pendant un tour de manivelle, assis, en haut du cintre, en bas, en danseuse ; pied à terre ; un signe de chaque main */
  async function posture(f, N, vrai) {
    const e = await monter(f, vrai ? undefined : false); installer(e, REF); tenir(e, 0, REF); const inv = OS.map(n => new THREE.Matrix4().copy(osDe(e, n).matrixWorld).invert()), poses = [], m = new THREE.Matrix4();
    const noter = () => { for (let i = 0; i < OS.length; i++) { const t = m.multiplyMatrices(osDe(e, OS[i]).matrixWorld, inv[i]).elements; poses.push(t[0], t[4], t[8], t[12], t[1], t[5], t[9], t[13], t[2], t[6], t[10], t[14]); } };
    const tours = {assis: REF, haut: {cadence: 75, vitesse: 4, pente: .07, mains: "haut", effort: .75}, bas: {cadence: 90, vitesse: 13, mains: "bas", effort: .7}, danse: {cadence: 66, vitesse: 3.5, pente: .09, mains: "cocottes", danse: true, effort: .95}}, ou = {};
    for (const [nom, o] of Object.entries(tours)) { ou[nom] = poses.length / 12 / OS.length; installer(e, o); for (let k = 0; k < N; k++) { tenir(e, k / N * 2 * Math.PI, o); noter(); } }
    ou.arret = poses.length / 12 / OS.length; const A = {cadence: 0, vitesse: 0, mains: "cocottes"}; installer(e, A); e.arretT = 0; e.poser(1e-4, Object.assign({}, CALME, A)); e.groupe.updateMatrixWorld(true); noter();
    for (const [nom, c] of [["salut_l", "l"], ["salut_r", "r"]]) { installer(e, REF); ou[nom] = poses.length / 12 / OS.length; e.salutCote = c; e.jouer("salut"); for (let k = 0; k < 23; k++) { tenir(e, 1.2, REF, .1); noter(); } e.geste = null; }
    const lieu = n => new THREE.Vector3().setFromMatrixPosition(osDe(e, n).matrixWorld).toArray(); installer(e, REF); tenir(e, 0, REF);
    return {poses: b64(new Float32Array(poses)), ou, os: TOUS, roue_av: lieu("roue_av"), roue_ar: lieu("roue_ar"), tete: lieu("head"), cou: lieu("neck_01"), formes: formes(e), rayons: [lieu("roue_av")[1], lieu("roue_ar")[1]]};
  }
  return {modele, posture, modeleEngin, postureEngin, monterEngin, tenirEngin, installerEngin, REPOS, temoins: b => Object.assign(temoins(CLE, b), temoins(CLEV, b))};
})();
