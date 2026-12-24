/* ============ l'essayage : habiller vite, pour le vestiaire ============
   Au vestiaire, un choix ne refait que ce qu'il change. Le corps est en quatre parties (Figurine.PARTIES : torse, tete, bras, jambes) et le vélo d'un bloc ; chacun garde ce qu'il a
   déjà fait. Aucune liste à tenir à jour : pendant qu'une partie se fabrique, on note ce qu'elle lit de la fiche (espionner) ; tant que tout ce qu'elle a lu n'a pas changé,
   elle resservira. Le jeu, lui, garde son cycliste d'une seule pièce (fabriquerCoureur) : mêmes formes, mêmes matières. */
const ESSAYAGE = {parties: {}, velos: new Map(), PARTIES: 14, FINES: 5, VELOS: 6};   // combien de parties de chaque sorte (dont combien de fines), et de vélos, sont gardées
function espionner(f, lu) {
  const liste = (nom, L) => new Proxy(L, {get(t, i) { if (typeof i === "string" && /^\d+$/.test(i)) lu.push([nom, i, t[i]]); return t[i]; }});
  return new Proxy(f, {get(t, k) { const v = t[k]; if (typeof k !== "string") return v; if (Array.isArray(v)) return liste(k, v); lu.push([k, null, v instanceof Set ? [...v].join() : v]); return v; }});
}
const memeLecture = (lu, f) => lu.every(([k, i, v]) => { const w = i === null ? f[k] : f[k][i]; return (w instanceof Set ? [...w].join() : w) === v; });
function jeterFormes(o) { o.traverse(x => { if (x.isMesh && x.geometry) x.geometry.dispose(); }); }
/* une partie du corps : [déjà faite ?, la faire]. e : un équipage, pour ses os ; f : la fiche complète (Figurine.completer) */
function partieGardee(nom, f) { const L = ESSAYAGE.parties[nom] || (ESSAYAGE.parties[nom] = []), i = L.findIndex(p => memeLecture(p.lu, f)); if (i < 0) return null; const [p] = L.splice(i, 1); L.push(p); return p.m; }
/* fin = 2 : la même en plus fin, pour la voir de près (affiner, vestiaire.js) */
function fairePartie(e, nom, f, fin = 1) {
  const lu = [], g = Figurine.partie(e, espionner(f, lu), nom, fin), corps = Figurine.corpsDe(e), m = new THREE.SkinnedMesh(g, INVISIBLE), L = ESSAYAGE.parties[nom] || (ESSAYAGE.parties[nom] = []);
  m.name = "figurine_" + nom; m.userData.partie = nom; m.userData.fin = fin; m.frustumCulled = false; m.bind(corps.skeleton, corps.bindMatrix); eclairerCoureur({groupe: m});
  const vus = new Set(); L.push({lu: lu.filter(([k, i]) => { const c = k + "." + i; return vus.has(c) ? false : vus.add(c); }), m}); if (L.length > ESSAYAGE.PARTIES) jeterFormes(L.shift().m);
  if (fin > 1) { const F = L.filter(p => p.m.userData.fin > 1); if (F.length > ESSAYAGE.FINES) { L.splice(L.indexOf(F[0]), 1); jeterFormes(F[0].m); } } return m;
}
/* le vélo, avec un équipage sans corps (ses os seulement) */
function veloGarde(cle) { const V = ESSAYAGE.velos, e = V.get(cle); if (e) { V.delete(cle); V.set(cle, e); } return e; }
function faireVelo(cle, piece) {
  const e = Coureur.monter(piece), V = ESSAYAGE.velos; eclairerCoureur(e); e.gestesAuto = false; e.fin = piece.scene.userData.fin; V.delete(cle); V.set(cle, e);
  if (V.size > ESSAYAGE.VELOS) { const [k, vieux] = V.entries().next().value; V.delete(k); monterParties(vieux, []); jeterFormes(vieux.velo); } return e;
}
/* les quatre parties sur les os de cet équipage */
function monterParties(e, parties, f) {
  const corps = Figurine.corpsDe(e), P = corps.parent; for (const o of P.children.filter(o => o.userData.partie)) P.remove(o);
  for (const m of parties) { m.traverse(x => { if (x.isSkinnedMesh) x.bind(corps.skeleton, corps.bindMatrix); }); P.add(m); }
  if (f) Figurine.accorder(e, f);
}
function viderEssayage() { for (const n in ESSAYAGE.parties) for (const p of ESSAYAGE.parties[n]) jeterFormes(p.m); for (const e of ESSAYAGE.velos.values()) jeterFormes(e.velo); ESSAYAGE.parties = {}; ESSAYAGE.velos.clear(); }
