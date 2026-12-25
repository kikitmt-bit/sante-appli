/* ============ les prés clos, et le troupeau du jour ============
   Vaches, chevaux et moutons vivent derrière une clôture qui fait tout le tour (Kiki, 25/12 : « il faut que ce soit cohérent dans le monde »). Sur la voie verte, les deux pâtures du décor ;
   au petit col, trois prés dont la clôture est posée ici (atelier/vie_lieux.py : piquets, deux lisses de bois, une barrière). Le plus souvent les prés sont vides : une sortie sur six ou sept, on tire au sort
   un troupeau au départ, et il reste toute la sortie dans le même pré, tour après tour.   ?vie=vaches, chevaux, moutons : à coup sûr. */
const CLOTURES = [];
function poserClotures() {
  const C = VIE.L.cloture; if (!C || CLOTURES.length) return;
  for (const [de, n, x, y, z, r] of C.blocs) { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(C.position.slice(de * 3, (de + n) * 3), 3)); g.setAttribute("pigment", new THREE.BufferAttribute(C.pigment.slice(de * 4, (de + n) * 4), 4, true));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(x, y, z), r); const o = new THREE.Mesh(g, MATIERES.troncs); o.name = "cloture"; o.matrixAutoUpdate = false; o.renderOrder = ORDRE.troncs; scene.add(o); CLOTURES.push(o); }
}
const TROUPEAUX = {vaches: JOURNEE(3, 3, 3, 2, 0), chevaux: JOURNEE(1.6, 1.6, 1.8, 1, 1), moutons: JOURNEE(2, 2, 2, 1.4, 0)}, UN_TROUPEAU = JOURNEE(.16, .16, .16, .10, .06);
const UNE_VACHE = VV ? "charolaise" : "vache";
/* couchée, c'est une autre sculpture (atelier/vie_couchees.py) : elle rumine, la tête droite ou tournée vers son flanc */
const COUCHEES = {vache: "vache_couchee", charolaise: "charolaise_couchee", veau: "veau_couche", mouton: "mouton_couche"};
function coucher(b) { const nom = COUCHEES[b.troupe], tournee = Math.random() < .35; b.devenir(VIE.troupes.get(nom).E, nom, tournee ? "tournee" : "couche"); b.couchee = true; b.queue = 0; if (tournee) b.curieuse = false; auSol(b); }
Object.assign(SCENES, {
  vaches: {clos: true, ici: lisiere(6, 255), especes: {[UNE_VACHE]: 6, [COUCHEES[UNE_VACHE]]: 6, veau: 2, veau_couche: 2}, genre: "pres", net: [24, 85], de: 14, a: 100, avance: [70, 620], ecart: 15, rayon: 15, serre: 3.6, posture: "brouter", voit: 34, pas: .55, gestes: paisible, installe(sc) {
    const robe = VV ? VIE.troupeau.robe % 2 : 0, dort = AMBIANCE.cle === "nuit" ? .8 : .25, L = troupeau(sc, UNE_VACHE, () => robe, VIE.troupeau.n % 4 + 3, this); for (const b of L) { b.queue = .5; b.curieuse = Math.random() < .5; if (Math.random() < dort) coucher(b); }
    if (VIE.troupeau.petit) for (const m of L.slice(0, 1 + VIE.troupeau.n % 2)) { const p = autour({...m, clos: sc.lieu.clos}, 3.6, 1.9, sc.betes, this.ecart); if (!p) continue; const v = sc.bete("veau", {...p, cap: m.cap + entre2(-.7, .7), robe: VV ? robe + 1 : 0, taille: entre2(.94, 1.06), posture: "debout"}); v.queue = .7; v.curieuse = true; v.quand = entre2(6, 14); if (Math.random() < (m.couchee ? .7 : .2)) coucher(v); } }},   // un veau reste près de sa mère
  moutons: {clos: true, ici: lisiere(6, 255), especes: {mouton: 13, mouton_couche: 13}, genre: "pres", net: [20, 75], de: 13, a: 90, avance: [70, 620], ecart: 14, rayon: 11, serre: 1.6, posture: "brouter", voit: 26, pas: .5, gestes: paisible, installe(sc) { const r = VIE.troupeau.robe, dort = AMBIANCE.cle === "nuit" ? .8 : .15; for (const [i, b] of troupeau(sc, "mouton", k => k % 7 === 6 ? (r + 1) % 3 : r, 6 + VIE.troupeau.n % 7, this).entries()) { b.curieuse = Math.random() < .5; if (VIE.troupeau.petit && i % 4 === 3) { b.robe = 3; b.taille = .55; } if (Math.random() < dort) coucher(b); } }},
  chevaux: {clos: true, ici: lisiere(6, 255), especes: {cheval: 3}, genre: "pres", net: [24, 85], de: 14, a: 100, avance: [70, 620], ecart: 15, rayon: 12, serre: 3.6, posture: "brouter", voit: 34, pas: .8, gestes: paisible, installe(sc) { troupeau(sc, "cheval", k => (VIE.troupeau.robe + k) % 3, 1 + VIE.troupeau.n % 3, this).forEach(b => { b.queue = .35; b.curieuse = Math.random() < .8; if (Math.random() < .2) { b.aller("repos", .01); b.quand = entre2(20, 60); } }); }}
});
/* au départ : y a-t-il un troupeau aujourd'hui, lequel, dans quel pré ? */
function troupeauDepart() {
  VIE.troupeau = null; const voulu = TROUPEAUX[VIE_VEUT] ? VIE_VEUT : null; if (!VIE.L || !VIE.L.clos.length || !voulu && (VIE_VEUT || Math.random() > chanceVie("vaches", UN_TROUPEAU))) return;
  const nom = voulu || auSort(Object.entries(TROUPEAUX).map(([k, c]) => [k, chanceVie(k, c) * (VIE.derniers.includes(k) ? .4 : 1)]).filter(l => l[1] > 0)); if (nom) VIE.troupeau = {nom, clos: Math.floor(Math.random() * VIE.L.clos.length), robe: Math.floor(Math.random() * 3), n: Math.floor(Math.random() * 84), petit: Math.random() < .45, dans: 0};
}
function troupeauMaj() {   // il s'installe tant qu'on ne voit pas encore son pré ; derrière nous, il s'efface ; au tour d'après, il est toujours là
  const t = VIE.troupeau; if (!t || VIE.t < t.dans || ARRIVEE.photo || VIE.scenes.some(s => s.nom === t.nom)) return; t.dans = VIE.t + .7; if (nouvelleScene(t.nom)) VIE.vus = [t.nom, ...VIE.vus.filter(k => k !== t.nom)];
}
