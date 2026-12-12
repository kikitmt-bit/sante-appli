/* (12/12, Bulle lot 4) Le contrôle des os « paresseux » de velo/jeu/coureur.js : deux équipages identiques, posés image après image avec
   les mêmes demandes (plat, côte en danseuse, sprint, virages, descente rapide, roue libre, arrêt et départ, fête, salut, boire), l'un à
   l'ancienne (Coureur.paresseux = false), l'autre en paresseux ; après chaque image, on compare au bit près la place de chaque os et de
   chaque pièce (position, rotation, échelle locales) et leur place dans le monde après une mise à jour complète ; et on chronomètre.
   Dans la page du jeu (PC ou vélo), une fois le coureur chargé :
     const s = document.createElement("script"); s.src = "/outils/coureur_paresseux.js"; document.head.appendChild(s);
     puis : await __coureurParesseux(600)   →  {images, ecarts, pire, ms_avant, ms_apres}
   ecarts doit valoir 0 (le même calcul, dans le même ordre : rien ne change à l'image). */
window.__coureurParesseux = async function (N = 600, dt = 1 / 30) {
  const fab = async () => {
    const e = await Coureur.equipage({coureur: "grimpeur", velo: VeloPop.fabriquer(ficheVeloEB()), habits: false});
    Figurine.habiller(e, ficheCoureur());
    e.gestesAuto = false; e.prochainRegard = 1e9; e.prochainGeste = 1e9;
    const g = new THREE.Group(); g.add(e.groupe); g.updateMatrixWorld(true);
    return {e, g};
  };
  const A = await fab(), B = await fab();
  const noeuds = x => { const L = []; x.g.traverse(o => L.push(o)); return L; };
  const LA = noeuds(A), LB = noeuds(B);
  if (LA.length !== LB.length) return {erreur: "pas le même nombre de pièces", a: LA.length, b: LB.length};
  const demande = i => {   // une sortie qui passe par tout : la phase change toutes les 50 images
    const ph = Math.floor(i / 50) % 12, t = i * dt;
    const o = {cadence: 88, vitesse: 9, pente: 0, effort: .55, virage: 0, cahots: .08, choc: 0};
    if (ph === 1) Object.assign(o, {pente: .09, cadence: 68, effort: .9});                    // côte : danseuse, mains en haut
    if (ph === 2) Object.assign(o, {sprint: true, danse: true, cadence: 105, vitesse: 14, effort: 1});
    if (ph === 3) Object.assign(o, {virage: .35 * Math.sin(t * 1.3), virageProche: .4});      // virages, doigts aux freins
    if (ph === 4) Object.assign(o, {pente: -.07, vitesse: 16, cadence: 0});                   // descente rapide en roue libre : en bas du cintre
    if (ph === 5) Object.assign(o, {vitesse: .1, cadence: 0});                                 // arrêt : pied à terre, il regarde autour
    if (ph === 6) Object.assign(o, {vitesse: 4, cadence: 70});                                 // départ debout
    if (ph === 7) Object.assign(o, {fete: i % 50 < 2 ? "record" : null});                     // bras levés
    if (ph === 8) Object.assign(o, {salut: i % 50 < 2 ? "d" : null});                         // salut au fantôme
    if (ph === 9) Object.assign(o, {regard: i % 50 < 2 ? "g" : null, cahots: .6, choc: i % 7 === 0 ? .8 : 0});
    if (ph === 10) Object.assign(o, {braquet: 1 + (i % 14), nBraquets: 14});
    if (ph === 11 && i % 50 === 0) { A.e.jouer("boire"); B.e.jouer("boire"); }
    return o;
  };
  const egal = (a, b) => a.length === b.length && a.every((v, k) => Object.is(v, b[k]));
  let ecarts = 0, pire = 0, tA = 0, tB = 0, premier = null;
  for (let i = 0; i < N; i++) {
    const o = demande(i);
    Coureur.paresseux = false; let t0 = performance.now(); A.e.poser(dt, Object.assign({}, o)); tA += performance.now() - t0;
    Coureur.paresseux = true; t0 = performance.now(); B.e.poser(dt, Object.assign({}, o)); tB += performance.now() - t0;
    A.g.updateMatrixWorld(true); B.g.updateMatrixWorld(true);
    for (let k = 0; k < LA.length; k++) {
      const a = LA[k], b = LB[k];
      const ok = egal(a.position.toArray(), b.position.toArray()) && egal(a.quaternion.toArray(), b.quaternion.toArray()) && egal(a.scale.toArray(), b.scale.toArray())
        && egal(a.matrixWorld.elements, b.matrixWorld.elements) && a.visible === b.visible;
      if (!ok) { ecarts++; const d = Math.max(...a.matrixWorld.elements.map((v, j) => Math.abs(v - b.matrixWorld.elements[j]))); pire = Math.max(pire, d);
        if (!premier) premier = {image: i, piece: a.name || a.type}; }
    }
  }
  Coureur.paresseux = true;
  return {images: N, pieces: LA.length, ecarts, pire, premier, ms_avant: +(tA / N).toFixed(3), ms_apres: +(tB / N).toFixed(3)};
};
