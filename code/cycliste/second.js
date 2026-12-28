/* ============ un deuxième cycliste sur la route : ton fantôme, ou l'ami avec qui tu roules ============
   Un vrai cycliste, avec ses gestes à lui. fantome.js et ami.js disent où il est et ce qu'il fait ; ici on le fabrique, on le pose et on l'anime.
   Jamais les deux à la fois : un cycliste de plus coûte ~3 ms par image sur le vélo. */
const SECOND = () => ({g: null, e: null, vu: false, lat: 0, incl: 0, detail: -1, tache: {m: null}, gen: 0});
async function fabriquerCycliste(f) { const e = await Coureur.equipage({velo: VeloPop.fabriquer(f.velo)}); Figurine.habiller(e, f.corps); eclairerCoureur(e); return e; }
function monterSecond(C, nom, e) {   // le nouvel équipage prend la place de l'ancien
  if (C.e) { C.g.remove(C.e.groupe); jeterCoureur(C.e); }
  if (!C.g) { C.g = new THREE.Group(); C.g.name = nom; C.g.rotation.order = "YZX"; C.g.visible = false; scene.add(C.g); }
  if (PEINT) e.bain = {value: new THREE.Vector3(1, 1, 1)};
  C.g.add(e.groupe); C.e = e; C.detail = -1; prechauffer(C.g); veloEnUn(e, () => C.e === e);
}
function cacherSecond(C) { C.vu = false; if (C.g) C.g.visible = false; if (C.tache.m) C.tache.m.visible = false; }
const _second = {d: new THREE.Vector3(), c: new THREE.Vector3()};
/* r : {s (m du tour), lat, v, cadence, libre, effort, danse, sprint, arret, geste} */
function roulerSecond(C, r, dt) {
  const g = C.g, d = ecart(r.s, S.s); C.vu = true; if (!g || !C.e) return;
  // jamais l'un dans l'autre : quand on est proches, il se tient à ma gauche. On roule à droite : la piste n'est qu'une bande de 2 m, mais la chaussée continue d'au moins 2,4 m à sa gauche (contrôlé tous les 3 m)
  const pres = clamp((12 - Math.abs(d)) / 6, 0, 1), libre = Math.min(r.lat, M.d - 1.2);
  C.lat += (clamp(lerp(r.lat, libre, pres), -2.4, .5) - C.lat) * clamp(dt * 3, 0, 1);
  const p = pose(r.s, C.lat);   // à la hauteur de la route, jamais à celle du terrain : aux bouts d'un pont, il plongeait de 40 cm (Kiki, 23/12)
  const pente = PISTE.PENTE[idx(r.s)] || 0, v = r.arret ? 0 : Math.max(0, r.v);
  C.incl += ((v > .25 ? clamp(Math.atan(v * v * (PISTE.COURB[idx(r.s + 3)] || 0) / 9.8) * 1.5, -.42, .42) : 0) - C.incl) * clamp(dt * 4, 0, 1);
  g.position.set(p.x, p.y, p.z); g.rotation.set(-Math.atan(pente), Math.PI - p.h, 0);
  lueurDevant(r.s, C.lat);
  // derrière la caméra ou perdu dans la brume : ni pose ni dessin
  const loin = _second.d.copy(g.position).sub(camera.position).length();
  g.visible = loin < 240 && _second.d.dot(camera.getWorldDirection(_second.c)) > -1.5; if (!g.visible) { if (C.tache.m) C.tache.m.visible = false; return; }
  if (PEINT && g.name !== "fantome") lumiereDuLieu(r.s, C.e.bain.value);
  const det = loin > 30 ? 2 : loin > 12 ? 1 : 0; if (det !== C.detail) C.e.detail(C.detail = det);
  if (r.geste) { C.e.salutCote = M.d > C.lat ? "r" : "l"; C.e.jouer(r.geste); }
  C.e.poser(dt, {cadence: r.libre ? 0 : r.cadence, vitesse: v, pente, effort: r.effort, danse: r.danse, sprint: r.sprint, virage: -C.incl, braquet: clamp(Math.round(v * 1.1), 1, 15), nBraquets: 15});
  tacheCoureur(g, C.tache); feuSecond(C.e);
}
