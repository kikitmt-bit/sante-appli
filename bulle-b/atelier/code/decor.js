/* ============ les deux objets posés au bord de la route : le damier du départ et la borne du sommet ============
   Tout le reste du paysage (relief, route, arbres, touffes, horizon) vient de zone_dessin.js, terrain.js et col20.js. */
const DECOR = {borne: {x: -0.23740831477940283, z: -230.1498612927142, lacet: -1.0706487373515965, texte: "0,25 km", pente: 7}};

/* le damier du départ : deux rangées de carrés blancs peintes sur la route, d'un bord à l'autre ; 6 cm au-dessus du sol, pour ne jamais
   se battre avec la chaussée */
function damierDepart(F) {
  const {voie, q} = ZONE.voies.reduce((m, w) => { const r = ZONE.surVoieZ(w, F.ox, F.oz); return r && (!m.q || r.d < m.q.d) ? {voie: w, q: r} : m; }, {});
  const demi = voie.l / 2 - .25, c = .5, n = Math.max(2, Math.round(2 * demi / c)), cu = 2 * demi / n, blanc = [.96, .96, .93];
  for (let j = 0; j < 2; j++) for (let k = 0; k < n; k++) { if ((k + j) % 2) continue;
    const a0 = (j - 1) * c, a1 = a0 + c, u0 = -demi + k * cu, u1 = u0 + cu;
    const P = [[a0, u0], [a1, u0], [a1, u1], [a0, u1]].map(([a, u]) => { const p = ZONE.enVoie(voie, q.s + a, u); return [p.x, hauteur(p.x, p.z) + .06, p.z]; });
    for (const i of [0, 1, 2, 0, 2, 3]) F.v(P[i][0], P[i][1], P[i][2], 0, 1, 0, blanc, 2); }
}
/* la borne blanche et jaune du col, tournée vers qui arrive */
function borneSommet(F, o) {
  const blanc = hex("#F2F2EA"), tete = hex("#F2C230");
  F.boite(0, -.22, 0, .37, .79, .208, blanc); F.boite(0, -.12, 0, .41, .19, .24, hex("#b8b09a"));
  const arc = (i, z) => [.185 * Math.cos(i * Math.PI / 10), .57 + .187 * Math.sin(i * Math.PI / 10), z];
  for (let i = 0; i < 10; i++) {
    const a = arc(i, .104), b = arc(i + 1, .104), c = arc(i + 1, -.104), d = arc(i, -.104), t = (i + .5) * Math.PI / 10;
    F.tri([0, .57, .104], a, b, tete, [0, 0, 1]); F.tri([0, .57, -.104], c, d, tete, [0, 0, -1]); F.quad(a, d, c, b, tete, [Math.cos(t), Math.sin(t), 0]);
  }
  for (const [texte, y, l, h] of [["SOMMET", .48, .29, .065], [o.texte, .354, .33, .109], [o.pente + " %", .212, .25, .089]]) etiquette(F, texte, y, l, h);
}
function etiquette(F, texte, y, l, h) {   // un texte peint sur la face de la borne : une petite image, 105 points par mètre
  const k = 105, image = toile(Math.round(l * k), Math.round(h * k), x => { x.fillStyle = "#F2F2EA"; x.fillRect(0, 0, 999, 999); x.fillStyle = "#26262A"; x.textAlign = "center"; x.textBaseline = "middle";
    let px = Math.round(h * k * .8); const police = () => x.font = px + 'px "Jersey 15", monospace'; police(); while (x.measureText(texte).width > l * k - 6 && px > 6) { px--; police(); } x.fillText(texte, l * k / 2, h * k / 2 + 1); });
  const t = new THREE.CanvasTexture(image); t.magFilter = THREE.NearestFilter; t.minFilter = THREE.LinearFilter; t.generateMipmaps = false;
  const [X, Z] = F.monde(0, .106), m = new THREE.Mesh(new THREE.PlaneGeometry(l, h), new THREE.MeshBasicMaterial({map: t})); m.position.set(X, F.oy + y, Z); m.rotation.y = F.lacet; scene.add(m);
}
async function construireDecor() {
  await document.fonts.load('20px "Jersey 15"').catch(() => {});   // la police des étiquettes
  const a = at(1), D = new Forme(), F = new Forme(), b = DECOR.borne;
  damierDepart(D.poser(a.x, a.y, a.z, Math.atan2(-Math.cos(a.h), -Math.sin(a.h)), 1));
  borneSommet(F.poser(b.x, hauteur(b.x, b.z), b.z, b.lacet, 1).matiere(2), b);
  for (const f of [D, F]) { const m = f.maille(MAT_MONDE); m.name = "decor"; scene.add(m); }
}
