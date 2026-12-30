/* ============ photographier les bêtes ============
   Kiki, 30/12 : « clique dessus physiquement », une photo « comme si on l'avait pris à 2 mètres », et « pendant la sortie, on fait juste le petit clic ».
     en roulant   toucher une bête : le clic, et une ligne notée (qui, où, l'heure, le temps qu'il fait). Rien d'autre : aucune image, aucun calcul.
     à l'arrivée  developper() va là où elle était, avec le décor de là-bas, la remet en place et fait sa photo (la règle : PLAN-VIE.md, « Le carnet de photos ») ; une étape à la fois, l'écran répond toujours. S'il en reste, elles se font au menu.
   Rien que des animaux : ni train, ni tracteur, ni ballon, ni parapente, ni rameurs (Kiki). Les photos restent sur l'appareil, rien n'est envoyé ; l'album : ecrans/album.js.
   Gardé sur l'appareil : bulle_photos_attente, les photos pas encore développées ; les images, dans la base « bulle_album ». */
const CLE_PELLICULE = "bulle_photos_attente", PHOTO = {w: 960, h: 640, max: 12, garde: 4, travail: null, pause: 0, dit: null, faite: [], prises: 0};
/* qui est qui : la sculpture, et parfois la robe, disent l'animal */
const QUI_EST = {chevrette: "chevreuil", charolaise: "vache", veau: "vache", passereau: ["rougegorge", "mesange", "pinson", "moineau"], papillon: ["citron", "pieride", "argus", "tortue"], heron: ["heron", "aigrette"]}, PAS_BETES = ["autorail", "aviron", "rameur", "tracteur", "ballon", "parapente"];
const especeDe = (troupe, robe) => { const t = troupe.replace(/_.*/, ""), q = QUI_EST[t] || t; return PAS_BETES.includes(t) ? null : typeof q === "string" ? q : q[robe] || q[0]; };
const pellicule = () => lireLS(CLE_PELLICULE, null) || [];

/* ---- le toucher ---- large : un doigt n'est pas précis, et on pédale. La bête la plus proche du doigt */
function beteSous(px, py) {
  const e = camera.matrixWorld.elements, H = innerHeight, f = H / 2 / Math.tan(camera.fov * Math.PI / 360); let mieux = null, note = 1e9;
  for (const sc of VIE.scenes) for (const b of sc.pret ? sc.betes : []) {
    if (!b.vue || b.absent || !especeDe(b.troupe, b.robe)) continue; const r = (b.E.rayon || 1) * b.taille, x = b.x - e[12], y = b.y + .5 * Math.min(1, b.E.rayon || 1) * b.taille - e[13], z = b.z - e[14], w = -(e[8] * x + e[9] * y + e[10] * z); if (w < .3) continue;
    const d = Math.hypot(innerWidth / 2 + (e[0] * x + e[1] * y + e[2] * z) / w * f - px, H / 2 - (e[4] * x + e[5] * y + e[6] * z) / w * f - py) - r / w * f * .7; if (d < .085 * H && d < note) { note = d; mieux = {sc, b}; }
  }
  return mieux;
}
function photographierBete({sc, b}) {
  sonUn("declic", .5, {bus: "sortie"}); PHOTO.prises++; if (!SON.actif) { const d = $("declic"); d.hidden = false; clearTimeout(PHOTO.dit); PHOTO.dit = setTimeout(() => { d.hidden = true; }, 900); }   // le son coupé : un petit appareil photo, une seconde
  const e = especeDe(b.troupe, b.robe); sc.photos = sc.photos || new Set(); if (sc.photos.has(e)) return; sc.photos.add(e);   // une photo par animal et par rencontre
  const vole = ["milan", "hirondelle", "grue"].includes(b.E.nom), parti = !vole && (b.vol || /vole|part|court|grimpe|terrier/.test(b.etat || "")), n = v => Math.round(v * 1000) / 1000, L = c => { const p = c === b && parti ? b.nid : [c.x, c.y, c.z]; return [c.troupe, c.robe, n(c.taille), ...p.map(n), n(c.cap), n(vole ? c.tangage : 0), n(vole ? c.roulis : 0), c === b && parti ? "" : c.a]; };   // envolée, elle est photographiée là où elle était posée
  const autres = sc.betes.filter(c => c !== b && !c.absent && !c.vol && especeDe(c.troupe, c.robe) === e).sort((p, q) => Math.hypot(p.x - b.x, p.z - b.z) - Math.hypot(q.x - b.x, q.z - b.z)).slice(0, 10);
  const p = {id: Date.now(), e, pays: LIEUX_VIE, nom: COL.nom, amb: AMBIANCE.vue, s: n(S.s), scene: sc.nom, eau: sc.F.genre === "eau", vole, sol: !!b.pose, nid: b.nid.map(n), bain: b.bain.toArray().map(n), gris: n(METEO.gris.value), mouille: n(METEO.mouille.value), b: L(b), autres: autres.map(L)};
  ecrireLS(CLE_PELLICULE, [...pellicule(), p].slice(-PHOTO.max));
}
addEventListener("pointerdown", e => { if (!S.mode || S.pause || MENU.ouvert || !VIE.scenes.length || e.target.closest("button, #panneau, #menu, #album")) return; sansRisque(() => { const q = beteSous(e.clientX, e.clientY); if (q) photographierBete(q); }); });

/* ---- la chambre noire : là-bas, elle seule ---- tout se fait d'une traite, puis tout est remis comme avant : la sortie peut reprendre */
const PLANTES = ["touffes", "fleurs", "jfeuilles", "jherbe", "feuilles", "lisseFeuilles"], TETE_HAUTE = {picore: "perche", barbote: "nage", boit: "nage", dort: "nage", plonge: "nage", repos: "debout", tombe: "debout", brouter: "debout", tournee: "couche", pique: "debout"};
function chambre(p, faire) {
  const cam = {p: camera.position.clone(), q: camera.quaternion.clone(), fov: camera.fov, aspect: camera.aspect, near: camera.near}, vus = scene.children.map(o => [o, o.visible]), {w, h} = IMAGE, k = Math.min(1, w / PHOTO.w, h / PHOTO.h), W = Math.round(PHOTO.w * k), H = Math.round(PHOTO.h * k);
  const garde = {pause: S.pause, v: S.v, gris: METEO.gris.value, mouille: METEO.mouille.value, toutes: BLOCS.toutes, photo: ARRIVEE.photo, phare: LAMPE.on && PHARE.uPhare.value.clone()}; let r;
  try {
    S.pause = true; S.v = 0; ARRIVEE.photo = true; METEO.gris.value = p.gris; METEO.mouille.value = p.mouille; BLOCS.toutes = true; camera.up.set(0, 1, 0); camera.aspect = W / H; IMAGE.taille.value.set(W, H); IMAGE.demi.value.set(W / 2, H / 2); renderer.setViewport(0, 0, W, H);
    photoLaBas({s: p.s}, () => { for (const o of scene.children) if (o.name !== "decor" && o.name !== "ciel") o.visible = false; if (LAMPE.on && COUREUR.etat === "pret") eclairerRoute({position: at(p.s)}, COUREUR.e); LUEURS.n = 0; r = faire(W, H); });
  } finally {
    Object.assign(S, {pause: garde.pause, v: garde.v}); ARRIVEE.photo = garde.photo; METEO.gris.value = garde.gris; METEO.mouille.value = garde.mouille; BLOCS.toutes = garde.toutes; if (garde.phare) PHARE.uPhare.value.copy(garde.phare);
    for (const [o, v] of vus) if (o.name !== "decor") o.visible = v; for (const t of VIE.troupes.values()) { t.poser([]); t.vide = true; } BLOCS.vue = BLOCS.vueCartes = null; IMAGE.taille.value.set(w, h); IMAGE.demi.value.set(w / 2, h / 2); renderer.setViewport(0, 0, w, h);
    camera.position.copy(cam.p); camera.quaternion.copy(cam.q); Object.assign(camera, {fov: cam.fov, aspect: cam.aspect, near: cam.near}); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  }
  return r;
}
/* la bête de la photo, remise en place, la tête haute ; f : ce qu'il faut pour la cadrer */
function installerModele(p, T, ou = null) {
  const faire = (l, elle) => { const [, robe, taille, x, y, z, cap, tangage, roulis, geste] = l, b = new Bete(T.E, {robe, taille, x, y, z, cap, tangage, roulis}); b.troupe = l[0]; b.bain.fromArray(p.bain); if (p.amb === "nuit") b.bain.set(.74, .74, .70); if (elle && ou) [b.x, b.y, b.z] = ou;
    if (T.E.nom === "papillon") { b.y = hauteur(b.x, b.z) + .16 * b.taille; b.roulis = 0; } else if (p.sol) auSol(b); if (p.scene === "grues") b.y += 160;   // un papillon : posé sur sa fleur. Les grues, si haut et si loin qu'une montagne peut les couper : en plein ciel
    const P = T.E.postures, a = T.E.nom === "papillon" ? "pose" : p.vole ? "plane" : !geste || /plane|saut|file/.test(geste) ? ["perche", "nage", "debout"].find(k => P[k]) : TETE_HAUTE[geste] || geste; if (P[a]) b.aller(a, .01); b.t = 1; b.marche = 0; b.loin = elle ? .05 : 3; b.avancer(0); return b; };
  const b = faire(p.b, true), f = {p, T, b, autres: p.autres.filter(l => l[0] === p.b[0]).map(l => faire(l, false)), petit: T.E.nom === "papillon", vole: p.vole};
  // la place qu'elle prend vraiment : ses points, pliés par ses os
  const E = T.E, o = E.formes.loin, P = deplierNombres(...o.a.aP), Q = deplierNombres(...o.a.aOs), n = o.a.aP[1], q = o.a.aOs[1], m = new Float32Array(E.n * 12), B = new THREE.Box3(), v = new THREE.Vector3(); b.os(m, 0);
  for (let i = 0; i < P.length / n; i++) { const w = P[i * n + 3] / 16384, r = [0, 0, 0]; for (const [os, c] of [[Q[i * q], w], [Q[i * q + 1], 1 - w]]) for (let k = 0; k < 3; k++) { const j = os * 12 + k * 4; r[k] += c * ((m[j] * P[i * n] + m[j + 1] * P[i * n + 1] + m[j + 2] * P[i * n + 2]) * E.pas + m[j + 3]); } B.expandByPoint(v.set(...r)); }
  f.c = B.getCenter(new THREE.Vector3()); f.t = B.getSize(new THREE.Vector3()); return f;
}
/* l'appareil, à l'angle a autour d'elle et h au-dessus ; rend sa distance */
function viserBete(f, a, h) {
  const k = Math.tan(12 * Math.PI / 180), {c, t, petit, vole} = f, d = Math.max(t.y / 2 / k, Math.hypot(t.x, t.z) / 2 / k / (vole ? 1.1 : 1.5)) * (petit ? 1.3 : 1.45) + (petit ? .02 : .25), x = c.x + Math.sin(a) * d * Math.cos(h), z = c.z + Math.cos(a) * d * Math.cos(h);
  camera.position.set(x, Math.max(c.y + Math.sin(h) * d, hauteur(x, z) + Math.min(.35, .12 + d * .05)), z); camera.lookAt(c.x, c.y + t.y * .06, c.z); camera.fov = 24; camera.near = .05; camera.updateProjectionMatrix(); camera.updateMatrixWorld(); BLOCS.vue = BLOCS.vueCartes = null; return camera.position.distanceTo(c);
}
const pointsDe = (W, H) => { const gl = renderer.getContext(), A = new Uint8Array(W * H * 4); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, A); return A; };
const sansPlantes = f => { const M = PLANTES.map(k => MATIERES[k]).filter(Boolean), L = scene.children.filter(o => o.isMesh && o.visible && [].concat(o.material).some(m => M.includes(m))); L.forEach(o => { o.visible = false; }); try { return f(); } finally { L.forEach(o => { o.visible = true; }); } };
/* un angle : combien d'elle on voit, comptée en points, en petit */
function essayerAngle(f, a, h, e, nu) {
  return chambre(f.p, (W, H) => {
    const w = W >> 2, l = H >> 2, D = (A, B) => { let n = 0; for (let i = 0; i < A.length; i += 4) if (Math.abs(A[i] - B[i]) + Math.abs(A[i + 1] - B[i + 1]) + Math.abs(A[i + 2] - B[i + 2]) > 24) n++; return n; }, prendre = oui => { f.T.g.visible = oui; dessiner(); return pointsDe(w, l); };
    IMAGE.taille.value.set(w, l); IMAGE.demi.value.set(w / 2, l / 2); renderer.setViewport(0, 0, w, l); f.T.poser([f.b]); viserBete(f, a, h);
    const deux = () => D(prendre(true), prendre(false)), vu = nu ? sansPlantes(deux) : deux(), V = scene.children.map(o => o.visible); scene.children.forEach(o => { o.visible = false; }); const tout = deux(); scene.children.forEach((o, i) => { o.visible = V[i]; });
    const s = CIEL.versAstre && AMBIANCE.A.astre ? CIEL.versAstre : SOLEIL, jour = f.p.amb === "nuit" ? 0 : .12 * (Math.sin(a) * s.x + Math.cos(a) * s.z) / Math.hypot(s.x, s.y, s.z), part = vu / Math.max(1, tout);
    return {a, h, tout, part, n: Math.min(part, .95) - .16 * Math.abs(Math.abs(e) - .85) + jour - (h > .2 && !f.petit && !f.vole ? .02 : 0)};
  });
}
/* de trois quarts avant, entière, le soleil plutôt dans le dos ; en vol, jamais par la tranche */
async function choisirAngle(f, nu, souffle) {
  const L = []; for (const e of [.7, -.7, 1.1, -1.1, 1.55, -1.55, .3, -.3]) for (const h of f.petit ? [.75, .95] : f.vole ? [-.6, -.4, -.2] : [.10, .24]) { L.push(essayerAngle(f, f.b.cap + e, h, e, nu)); await souffle(); }
  if (f.vole) { const M = Math.max(...L.map(q => q.tout)); for (const q of L) q.n += .5 * q.tout / Math.max(1, M); } return L.reduce((a, b) => b.n > a.n ? b : a);
}
/* une vue de la même photo sans ce qui est plus près que la tranche k ; nu : sans les plantes ; sans : sans la bête ; sec : sans l'eau */
function tranche(f, q, k, nu, sans, sec) {
  return chambre(f.p, (W, H) => {
    const d = viserBete(f, q.a, q.h), r = Math.hypot(f.t.x, f.t.z) / 2, X = camera.position, nuit = f.p.amb === "nuit", u = f.T.matieres[0].uniforms.uOeil, oeil = u.value; camera.near = [.05, d + r * 1.15, d * 1.9 + r, d * 4 + r, d * 12 + r, Math.max(.05, d - r * 1.05)][k]; camera.updateProjectionMatrix();
    // les autres du groupe : seulement ceux qui sont derrière elle, et chez les grandes bêtes
    f.T.poser((k === 0 || k === 5) && !sans ? [f.b, ...(f.p.eau || !f.vole && r < .6 ? [] : f.autres.filter(c => Math.hypot(c.x - X.x, c.y - X.y, c.z - X.z) > d + r * 1.6))] : []);
    const eau = sec ? scene.children.filter(o => o.visible && o.isMesh && (/^eau|riviere|mer$/.test(o.name) || o.material === MATIERES.eau)) : []; eau.forEach(o => { o.visible = false; }); if (nuit) u.value = -9;   // la nuit : un petit flash sur elle, l'œil ne luit pas
    try { nu ? sansPlantes(dessiner) : dessiner(); f.W = W; f.H = H; return pointsDe(W, H); } finally { eau.forEach(o => { o.visible = true; }); u.value = oeil; }
  });
}
async function faireLaPhoto(p, souffle) {   // rend l'image (un Blob), ou lance une erreur
  if (!await decorDe(p.s)) throw new Error("pas de décor pour cette photo"); await souffle(); const T = await troupe(p.b[0], (SCENES[p.scene] || {especes: {}}).especes[p.b[0]] || 6); await souffle();
  const la = async ou => { const f = installerModele(p, T, ou); let q = f.petit ? null : await choisirAngle(f, false, souffle); const nu = !q || q.part < .92; if (nu) q = await choisirAngle(f, true, souffle); return {f, q, nu}; };
  let R = await la(null); if (R.q.part < .6 && !p.vole && Math.hypot(p.nid[0] - p.b[3], p.nid[2] - p.b[5]) > .5) { const S2 = await la(p.nid); if (S2.q.part > R.q.part) R = S2; }   // enfuie dans un fourré : là où on l'avait trouvée
  if (p.sol && R.nu) for (let k = 0; k < 9 && R.q.part < .95; k++) { const y = R.f.t.y * .04; R.f.b.y += y; R.f.c.y += y; const q = essayerAngle(R.f, R.q.a, R.q.h, 0, true); await souffle(); if (q.part <= R.q.part + .004 && k > 1) break; R.q.part = q.part; }   // le sol dessiné passe parfois un peu au-dessus du vrai : on la remonte juste assez
  const {f, q, nu} = R, prendre = async (...x) => { const A = tranche(f, q, ...x); await souffle(); return A; }, v = {fort: f.petit ? 3 : 1, T: [await prendre(0, true)]}; for (let k = 1; k < 5; k++) v.T.push(await prendre(k));
  v.nu1 = await prendre(1, true); if (!nu) { v.seche = await prendre(5, true); v.T5 = await prendre(5); } if (p.eau) v.eau = [await prendre(0, true, true), await prendre(0, true, true, true)];
  const {W, H} = Object.assign(v, {W: f.W, H: f.H}), o = await tirage(v), t = document.createElement("canvas"); t.width = W; t.height = H; const I = t.getContext("2d").createImageData(W, H); I.data.set(o); t.getContext("2d").putImageData(I, 0, 0);
  const b = await new Promise(r => t.toBlob(r, "image/jpeg", .88)); if (!b) throw new Error("l'image ne s'écrit pas"); return b;
}

/* ---- développer ---- une photo après l'autre, tant qu'on ne roule pas ; on repart : la photo en cours attendra la prochaine fois. suivre(p, quoi) : l'arrivée montre où l'on en est */
class Repart extends Error {}
const chambreLibre = () => CHANTIER.pret && AMBIANCE.vue === AMBIANCE.cle && !document.hidden && !PHOTO.pause && !naturePanne && (S.mode ? S.pause : MENU.ouvert && MB.ecran !== "duo" && !VEST.el);   // au menu, ni salon ni vestiaire
const aDevelopper = () => pellicule().filter(p => p.pays === LIEUX_VIE && p.amb === AMBIANCE.vue);   // ici, à cette heure-ci : on ne triche jamais là-dessus
function developper(suivre = () => {}) {
  return PHOTO.travail = PHOTO.travail || (async () => {
    const souffle = async () => { await souffler(); if (!chambreLibre()) throw new Repart(); };
    try {
      for (;;) {
        const p = aDevelopper()[0]; if (!p || !chambreLibre()) break; suivre(p, "commence"); const oter = () => ecrireLS(CLE_PELLICULE, pellicule().filter(x => x.id !== p.id));
        try { const t = performance.now(), image = await faireLaPhoto(p, souffle), f = {id: p.id, e: p.e, image, nom: p.nom, amb: p.amb, pluie: p.gris > .4}; await garderPhoto(f); oter(); PHOTO.ms = Math.round(performance.now() - t); PHOTO.faite.push(f); suivre(p, f); }
        catch (e) { if (e instanceof Repart) break; console.warn("la photo :", e); const n = (p.essais || 0) + 1; if (n > 2) { oter(); suivre(p, "ratee"); } else ecrireLS(CLE_PELLICULE, pellicule().map(x => x.id === p.id ? {...x, essais: n} : x)); await souffler(); }
      }
    } finally { PHOTO.travail = null; if (MORCEAU.pour !== null) decorDe(null); }
  })();
}
/* « Partager » refait lui aussi des photos là-bas : chacun son tour */
async function laisserLaPlace(f) { PHOTO.pause++; try { if (PHOTO.travail) await PHOTO.travail; return await f(); } finally { PHOTO.pause--; } }
/* ce qui restait : au menu, quand tout est calme depuis quelques secondes */
setInterval(() => { if (!PHOTO.travail && MENU.ouvert && !S.mode && !MORCEAU.travail && !DIAG && performance.now() - REPOS.t > 4000 && chambreLibre() && aDevelopper().length) developper(); }, 3000);

/* ---- l'album, sur l'appareil ---- une petite base de données : les images sont trop lourdes pour les réglages. Interdite (navigation privée) : l'album dure le temps de la visite */
const ALBUM = {base: null, L: null};
const baseAlbum = () => ALBUM.base = ALBUM.base || new Promise((oui, non) => { const r = indexedDB.open("bulle_album", 1); r.onupgradeneeded = () => r.result.createObjectStore("photos", {keyPath: "id"}); r.onsuccess = () => oui(r.result); r.onerror = r.onblocked = () => non(r.error || new Error("album occupé")); });
const dansAlbum = async (mode, f) => { const b = await baseAlbum(); return new Promise((oui, non) => { const t = b.transaction("photos", mode), r = f(t.objectStore("photos")); t.oncomplete = () => oui(r && r.result); t.onerror = t.onabort = () => non(t.error); }); };
async function lireAlbum() { if (!ALBUM.L) { let L = []; try { L = await dansAlbum("readonly", s => s.getAll()); } catch (e) { console.warn("l'album :", e); ALBUM.base = null; } ALBUM.L = ALBUM.L || L.sort((a, b) => b.id - a.id); } return ALBUM.L; }   // la plus récente d'abord
async function garderPhoto(f) {
  await lireAlbum(); ALBUM.L.unshift(f); const trop = ALBUM.L.filter(x => x.e === f.e).slice(PHOTO.garde); ALBUM.L = ALBUM.L.filter(x => !trop.includes(x));
  try { await dansAlbum("readwrite", s => { s.put(f); trop.forEach(x => s.delete(x.id)); }); if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); } catch (e) { console.warn("l'album ne se garde pas :", e); ALBUM.base = null; }
}
