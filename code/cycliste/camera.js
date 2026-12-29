/* ============ la caméra : derrière le vélo, plus loin et plus large avec la vitesse ============ */
const CADRAGE = (PARAMS.get("cadre") || "0,0,0").split(",").map(Number);   // un essai de cadrage : mètres de recul, de hauteur, degrés d'angle, en plus ; 29/12 : Kiki veut le plus fluide, la vue de toujours reste (PLAN.md, 5g)
const CAM = {y: null, ly: 0, roulis: 0, u: null, u1: 0};
const VITRINE = {f: 1, a: 0, l: 0}, cam_cv = new THREE.Vector3(), cam_cb = new THREE.Vector3(), cam_cr = new THREE.Vector3();
/* avant le départ, la caméra tourne autour du cycliste ; au départ, elle glisse derrière lui */
function vitrine(dt, S) {
  const voulue = S.mode ? 0 : 1, V = VITRINE;
  V.f += (voulue - V.f) * (dt > 0 ? 1 - Math.exp(-dt / (voulue ? .5 : .85)) : 1); V.a += (dt || 0) * .16;
  const f = lisse(0, 1, V.f); if (f < .002) return 0;
  const b = VELO.g.position, h = at(S.s).h, fx = Math.sin(h), fz = -Math.cos(h), rx = Math.cos(h), rz = Math.sin(h);
  const ox = camera.position.x - b.x, oz = camera.position.z - b.z, bn = Math.atan2(ox * rx + oz * rz, ox * fx + oz * fz), Rn = Math.hypot(ox, oz), Hn = camera.position.y - b.y;
  V.l += ((!S.mode && innerWidth > 900 && innerWidth > innerHeight ? 1 : 0) - V.l) * (dt > 0 ? 1 - Math.exp(-dt / .85) : 1);
  const large = lisse(0, 1, V.l), bo = .45 + 1.05 * (.5 - .5 * Math.cos(V.a)), Ro = lerp(2.75, 5, large) + .25 * Math.sin(V.a * .7), Ho = 1.15 + .25 * Math.sin(V.a * .5);
  let db = bo - bn; db -= Math.round(db / (Math.PI * 2)) * Math.PI * 2;
  const be = bn + db * f, R = lerp(Rn, Ro, f), H = lerp(Hn, Ho, f);
  camera.position.set(b.x + (Math.cos(be) * fx + Math.sin(be) * rx) * R, b.y + H, b.z + (Math.cos(be) * fz + Math.sin(be) * rz) * R);
  cam_cb.set(b.x + fx * .2, b.y + .85, b.z + fz * .2);
  if (large > .001) { cam_cr.set(cam_cb.z - camera.position.z, 0, camera.position.x - cam_cb.x).normalize(); cam_cb.addScaledVector(cam_cr, -2.3 * large); }
  cam_cv.lerp(cam_cb, f); return f;
}
function cadrer(dt, S) {
  const net = CAM.y === null || S.fige || !(dt > 0), kz = net ? 1 : 1 - Math.exp(-dt / 1.4), k = net ? 1 : 1 - Math.exp(-dt / .16);
  const uc = clamp(((S.v2 || 0) - 2.5) / 10, 0, 1);   // 0 à l'arrêt, 1 à pleine vitesse, en deux filtres pour ne jamais donner d'à-coup
  if (CAM.u === null || kz === 1) CAM.u = CAM.u1 = uc; else { CAM.u1 += (uc - CAM.u1) * kz; CAM.u += (CAM.u1 - CAM.u) * kz; }
  const P = PISTE, B = camBD(dt, S), recul = 4.4 + CAM.u * 3.1 + CADRAGE[0], c = pose(S.s - recul, M.d * .6), d = pose(S.s + 7, M.d * .3);
  const yc = c.y + 1.95 + .8 + CAM.u * .35 + CADRAGE[1] - (B ? B.bas : 0), yl = d.y - (d.y - c.y) * .88 - .25;
  if (CAM.y === null) { CAM.y = yc; CAM.ly = yl; }
  CAM.y += (yc - CAM.y) * k; CAM.ly += (yl - CAM.ly) * k;
  camera.position.set(c.x, CAM.y + (B ? B.dy : 0), c.z); cam_cv.set(d.x, CAM.ly, d.z);
  if (S.s > SOMMET - 100 && S.s < SOMMET + 6) {   // en haut du col : la caméra s'écarte et monte un peu, la vallée s'ouvre
    const q = lisse(SOMMET - 100, SOMMET - 50, S.s) * (1 - lisse(SOMMET - 30, SOMMET + 6, S.s)), a = at(S.s - 7), b = at(S.s + 7), dx = b.x - a.x, dz = b.z - a.z, u = q / Math.hypot(dx, dz);
    camera.position.x += (-1.25 * dx + 1.05 * dz) * u; camera.position.z += (-1.25 * dz - 1.05 * dx) * u; camera.position.y += .52 * q;
    cam_cv.x -= dz * 1.35 * u; cam_cv.z += dx * 1.35 * u; cam_cv.y -= .1 * q;
  }
  { // dans un virage serré, le regard ne s'écarte jamais du cycliste de plus de .2 rad : il reste dans l'image
    const m = pose(S.s, M.d), a0 = Math.atan2(m.x - c.x, m.z - c.z), dx = d.x - c.x, dz = d.z - c.z; let e = Math.atan2(dx, dz) - a0; e -= Math.round(e / (Math.PI * 2)) * Math.PI * 2;
    if (Math.abs(e) > .2) { const a1 = a0 + Math.sign(e) * .2, l = Math.hypot(dx, dz); cam_cv.x = c.x + Math.sin(a1) * l; cam_cv.z = c.z + Math.cos(a1) * l; }
  }
  const vit = vitrine(dt, S); camera.lookAt(cam_cv); camera.rotateX(.055 * (1 - vit));
  const roulis = clamp(-P.COURB[idx(S.s + 3)] * 1.5, -.11, .11) * (.35 + .65 * Math.min(1, S.vn));
  CAM.roulis += (roulis - CAM.roulis) * (net ? 1 : 1 - Math.exp(-dt / .35));
  camera.rotateZ((CAM.roulis + (B ? B.rz : 0)) * (1 - vit));
  let fov = lerp(54 + CAM.u * 14 + CADRAGE[2] + (B ? B.fov : 0), 46, vit);
  if (camera.aspect < 1) fov = Math.min(92, 2 * Math.atan(Math.tan(fov * Math.PI / 360) / camera.aspect) * 180 / Math.PI);
  if (Math.abs(fov - camera.fov) > .05) { camera.fov = fov; camera.updateProjectionMatrix(); }
}
