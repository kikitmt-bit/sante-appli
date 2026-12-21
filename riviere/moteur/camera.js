/* ============ la caméra : derrière ta monture, elle suit la pente, se penche dans les virages et accompagne les sauts ============ */
// Une pièce du niveau peut la régler : "camera": {"haut": 1.5, "recul": 2} (plus haute au-dessus d'un lac, plus loin dans une descente).
const VUE = {mode: PARAMS.get("vue") || "jeu"};
const PENTE_VUE = typeof PLAN !== "undefined" && PLAN && PLAN.zone ? .4 : 1;   // (24/11, étape 13) dans une ville en pente, la caméra ne suit la pente qu'à 40 % : la rue monte devant soi, ou plonge (ailleurs : en entier, comme avant)
const CAM = {y: null, ly: 0, roulis: 0, saut: 0, choc: 0, z1: null, z2: 0, g: null, h: 1.95};
/* le zoom de la vitesse (Kiki, 11/11) : à l'arrêt la caméra est plus près, à l'allure de croisière comme avant, en turbo un peu plus loin.
   Il suit la vitesse du DÉCOR (une côte freine : elle se rapproche) à travers deux filtres lents : on ne le voit jamais bouger. */
// S.croisiere : les m/s de décor à l'allure habituelle (donnés par le jeu, qui connaît la machine).
/* la vitrine (12/11) : au menu, à vélo, la caméra tourne lentement autour de ton dresseur et de son Pokémon, de face puis de côté ;
   au départ, elle glisse derrière lui en 2 à 3 secondes (en tournant autour, jamais à travers). ?vitrine=1 : la garder pendant la course. */
const VITRINE = {f: 1, a: 0, l: 0}, cam_cv = new THREE.Vector3(), cam_cb = new THREE.Vector3(), cam_cr = new THREE.Vector3();
function vitrine(dt, S, ancre = null) {   // ancre : autour de qui tourner (le vélo 3D, sinon le cycliste en sprite)
  const voulue = (!S.mode && VUE.mode === "jeu" && !(typeof BANC !== "undefined" && BANC)) || PARAMS.has("vitrine") ? 1 : 0, V = VITRINE;
  V.f += (voulue - V.f) * (dt > 0 ? 1 - Math.exp(-dt / (voulue ? .5 : .85)) : 1); V.a += (dt || 0) * .16;
  const f = lisse(0, 1, V.f); if (f < .002) return 0;
  const b = ancre || VELO.g.position, h = at(S.s).h, fx = Math.sin(h), fz = -Math.cos(h), rx = Math.cos(h), rz = Math.sin(h);   // l'avant et la droite du vélo
  // la caméra normale, vue depuis le vélo : son angle autour de lui, sa distance, sa hauteur
  const ox = camera.position.x - b.x, oz = camera.position.z - b.z, bn = Math.atan2(ox * rx + oz * rz, ox * fx + oz * fz), Rn = Math.hypot(ox, oz), Hn = camera.position.y - b.y;
  V.l += ((!S.mode && innerWidth > 900 && innerWidth > innerHeight ? 1 : 0) - V.l) * (dt > 0 ? 1 - Math.exp(-dt / .85) : 1);   // au menu, sur une tablette : le cycliste en entier, à gauche du panneau
  const large = lisse(0, 1, V.l), bo = .45 + 1.05 * (.5 - .5 * Math.cos(V.a)), Ro = lerp(2.75, 5, large) + .25 * Math.sin(V.a * .7), Ho = 1.15 + .25 * Math.sin(V.a * .5);   // de trois-quarts face à profil, à droite (le côté du pied à terre)
  let db = bo - bn; db -= Math.round(db / (Math.PI * 2)) * Math.PI * 2;
  const be = bn + db * f, R = lerp(Rn, Ro, f), H = lerp(Hn, Ho, f);
  camera.position.set(b.x + (Math.cos(be) * fx + Math.sin(be) * rx) * R, b.y + H, b.z + (Math.cos(be) * fz + Math.sin(be) * rz) * R);
  cam_cb.set(b.x + fx * .2, b.y + .85, b.z + fz * .2);
  if (large > .001) { cam_cr.set(cam_cb.z - camera.position.z, 0, camera.position.x - cam_cb.x).normalize(); cam_cb.addScaledVector(cam_cr, -2.3 * large); }
  cam_cv.lerp(cam_cb, f); return f;
}
function cadrer(dt, S, T) {   // S : l'état du jeu (s, vn, fige) ; T : le temps des animations
  if (VUE.mode === "haut") {   // le plan vu du ciel
    const G = CASES, cx = (G.xa + G.xb) / 2, cz = (G.za + G.zb) / 2, h = Math.max(G.xb - G.xa, G.zb - G.za) * .75 + 260;
    camera.position.set(cx, h, cz + 1); camera.lookAt(cx, 0, cz); return;
  }
  if (VUE.mode === "dessus") {   // (17/11) vu du ciel, juste au-dessus de soi (&alt= : la hauteur, 60 m) : pour vérifier un carrefour, un rond-point
    const c = at(S.s), h = +(PARAMS.get("alt") || 60); camera.position.set(c.x, c.y + h, c.z + .01); camera.lookAt(c.x, c.y, c.z); return;
  }
  if (VUE.mode === "gauche" || VUE.mode === "droite") {   // pour vérifier une rive, de face
    const sg = VUE.mode === "gauche" ? -1 : 1, c = pose(S.s, -sg * 3), d = pose(S.s, sg * 30);
    camera.position.set(c.x, c.y + 2.6, c.z); camera.lookAt(d.x, d.y + 3, d.z); return;
  }
  const zc = clamp((S.vd || 0) / (S.croisiere || 3.6 * ALLURE), 0, 1.4), kz = CAM.z1 === null || S.fige || !(dt > 0) ? 1 : 1 - Math.exp(-dt / 1.4);
  if (CAM.z1 === null) { CAM.z1 = zc; CAM.z2 = zc; }
  CAM.z1 += (zc - CAM.z1) * kz; CAM.z2 += (CAM.z1 - CAM.z2) * kz;
  const dz = CAM.z2 - 1;   // -1 à l'arrêt, 0 en croisière, jusqu'à +0,4 en turbo
  // à vélo : un peu plus haut, pour voir le vélo, ses roues et ses pédales (12/11) ; (29/11, Kiki : « s'inspirer de Zwift ») droit derrière lui,
  // un peu plus loin et plus haut, la route se voit au-dessus de lui : avant, la caméra était à 1,05 m sur sa droite, de trois-quarts
  const velo = typeof VELO !== "undefined" && VELO.g && VELO.g.visible, lat = 0;
  // (30/11, Kiki : « moins on va vite, plus la caméra est proche ; plus on va vite, plus elle s'écarte, de façon légère ») à vélo (3D ou en pixels) :
  // de ~4,4 m derrière et un champ serré à l'arrêt et en côte, jusqu'à ~7,5 m et un champ ouvert vers 45 km/h, en douceur (1,4 s, deux fois)
  const cyc = velo || (typeof cycActif === "function" && cycActif());
  if (cyc) { const uc = clamp(((S.v2 || 0) - 2.5) / 10, 0, 1); if (CAM.u === undefined || kz === 1) { CAM.u = CAM.u1 = uc; } else { CAM.u1 += (uc - CAM.u1) * kz; CAM.u += (CAM.u1 - CAM.u) * kz; } }
  // le gabarit (14/11) : chaque Pokémon nage à sa vraie taille ; pour un grand, la caméra recule et monte (elle se rapproche d'un petit), sans à-coup.
  // Sous une voûte, elle ne monte pas plus haut que 2,9 m : elle reste dans le tunnel.
  const P = PISTE, i = idx(S.s), gab = velo ? 1 : GABARIT.f, kg = CAM.g === null || S.fige || !(dt > 0) ? 1 : 1 - Math.exp(-dt / .9);
  if (CAM.g === null) CAM.g = gab;
  CAM.g += (gab - CAM.g) * kg;
  // (18/11) une monture peut demander une caméra plus près, plus basse, et juste dans son axe (CAM.fr, CAM.fh, CAM.fl : monture.js) ; sinon comme avant
  const fr = velo ? 1 : CAM.fr || 1, fh = velo ? 1 : CAM.fh || 1, fl = velo || CAM.fl === null || CAM.fl === undefined ? null : CAM.fl;
  const B = cyc && typeof camBD === "function" ? camBD(dt, S) : null;   // (12/12, Bulle, lot 3) la caméra de descente et sa vibration (jeu/vitesse.js)
  const g = CAM.g, recul = (cyc ? (4.4 + CAM.u * 3.1) * (velo ? 1 : g) : (5.5 + S.vn * .8 + dz * .7) * g) * fr + P.CAMR[i], c = pose(S.s - recul, (fl === null ? M.d * .6 : M.d * fl) + lat), d = pose(S.s + (velo ? 7 : 10 * g * (fl === null ? 1 : .85)), (fl === null ? M.d * .3 : M.d * fl) - lat * .1);
  const voute = g > 1.05 && (P.TUN[i] || P.TUN[idx(S.s + 16)] || P.TUN[idx(S.s - recul)]);
  CAM.h += ((voute ? Math.min(1.95 * g * fh, 2.9) : 1.95 * g * fh) - CAM.h) * kg;
  const plaf = typeof ZONE !== "undefined" && ZONE && ZONE.rame ? plafondRame(S.s - recul) : 99;   // (étape 15, lot 3) sous un pont, sous des maisons : la caméra se baisse
  const yc = Math.min(c.y + CAM.h + (velo ? .8 : 0) + (cyc ? CAM.u * .35 : dz * .15) + P.CAMH[i] - (B ? B.bas : 0), c.y + plaf - .35), yl = d.y - (d.y - c.y) * (1 - (velo && typeof ZONE_BD === "function" && ZONE_BD() ? .12 : PENTE_VUE)) + (velo ? -.25 : .8 * g * (fl === null ? 1 : .7)), net = CAM.y === null || S.fige || !(dt > 0), k = net ? 1 : 1 - Math.exp(-dt / .16);
  if (CAM.y === null) { CAM.y = yc; CAM.ly = yl; }
  CAM.y += (yc - CAM.y) * k; CAM.ly += (yl - CAM.ly) * k;
  CAM.saut += ((M.y === null ? 0 : M.y - at(S.s).y) * .55 - CAM.saut) * k;   // un saut : la caméra le suit à moitié
  CAM.choc = Math.max(0, CAM.choc - (dt || 0) * 1.6);                          // une retombée : une petite secousse
  camera.position.set(c.x, CAM.y + CAM.saut - CAM.choc * Math.abs(Math.sin(T * 30)) * .25 + (B ? B.dy : 0), c.z);
  cam_cv.set(d.x, CAM.ly + CAM.saut * .6, d.z);
 if(velo&&(typeof col20Actif==="function" && col20Actif())&&PAYS_PUYS&&VUE.mode==='jeu'&&S.s>704&&S.s<843){
  const k=lisse(704,771,S.s)*(1-lisse(797,843,S.s))
  const a=at(S.s-7),b=at(S.s+7),dx=b.x-a.x,dz=b.z-a.z,u=k/Math.hypot(dx,dz)
  camera.position.x+=(-1.25*dx+1.05*dz)*u;camera.position.z+=(-1.25*dz-1.05*dx)*u
  camera.position.y+=.52*k
  cam_cv.x-=dz*1.35*u;cam_cv.z+=dx*1.35*u;cam_cv.y-=.1*k
 }
  if ((fl !== null || typeof ZONE !== "undefined" && ZONE && ZONE.velo) && VUE.mode === "jeu") {   // (24/11) à pied, un coin de rue tourne à 90° en 4 m : on ne regarde jamais à plus de 12° de son Pokémon, sinon il sort de l'image
    const m = pose(S.s, M.d), a0 = Math.atan2(m.x - c.x, m.z - c.z), dx = d.x - c.x, dz2 = d.z - c.z; let e = Math.atan2(dx, dz2) - a0; e -= Math.round(e / (Math.PI * 2)) * Math.PI * 2;
    const em = fl !== null ? .21 : .2; if (Math.abs(e) > em) { const a1 = a0 + Math.sign(e) * em, l = Math.hypot(dx, dz2); cam_cv.x = c.x + Math.sin(a1) * l; cam_cv.z = c.z + Math.cos(a1) * l; } }
  const spr = !velo && typeof cycActif === "function" && cycActif(), vit = velo || spr ? vitrine(dt, S, spr ? CYC_PL.velo.m.position : null) : 0; camera.lookAt(cam_cv);   // (17/11) le cycliste en sprite : contenu/montures/cycliste_sprite.js
  // 15C. Laisser respirer le sommet en montée, sans changer l'orbite de départ.
  if (velo && typeof PAYS_PUYS !== "undefined" && PAYS_PUYS && VUE.mode === "jeu") camera.rotateX(.055 * (1 - vit));
  const roulis = clamp(-P.COURB[idx(S.s + 3)] * 1.5, -.11, .11) * (.35 + .65 * Math.min(1, S.vn));   // elle se penche dans le virage, d'autant plus qu'on va vite
  CAM.roulis += (roulis - CAM.roulis) * (net ? 1 : 1 - Math.exp(-dt / .35));
  camera.rotateZ(CAM.roulis * (1 - vit) * (CAM.roulisF === undefined ? 1 : CAM.roulisF) + (B ? B.rz * (1 - vit) : 0));
  let fov = lerp(cyc ? 54 + CAM.u * 14 + (B ? B.fov : 0) : 58 + S.vn * 9 + dz * 7, 46, vit);   // plus on va vite, plus le champ s'ouvre : le décor file sur les côtés
  if (camera.aspect < 1) fov = Math.min(92, 2 * Math.atan(Math.tan(fov * Math.PI / 360) / camera.aspect) * 180 / Math.PI);   // en portrait : on garde la largeur de vue
  if (Math.abs(fov - camera.fov) > .05) { camera.fov = fov; camera.updateProjectionMatrix(); }
}
