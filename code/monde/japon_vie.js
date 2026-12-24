/* ============ le parcours japonais : ce qui bouge ============  (fabriquer.py : cette page seulement ; on y roule à gauche et l'on double par la droite, voir JAPON de fabriquer.py)
   Le train du départ : il attend au quai, part quand tu pars, longe le lac avec toi, coupe la route au passage à niveau et entre dans la montagne ; la barrière se relève juste avant que tu arrives.
   Il se règle sur l'endroit où tu en es, jamais sur une heure : que tu ailles vite ou lentement, il passe toujours devant toi. Si tu t'arrêtes, lui continue. */
const TRAIN = {voie: null, p: 0, v: 0, bras: 0, L: [], QUAI: 184, DERRIERE: 31, PRET: 205};
{
  const noter0 = noterMorceau, poser0 = poserImage, _m = new THREE.Matrix4(), _r = new THREE.Matrix4();
  noterMorceau = (k, n, paquet) => { if (paquet.voie) { TRAIN.voie = paquet.voie; TRAIN.L = JAPON.mobiles.sort((a, b) => a.userData.num - b.userData.num); } return noter0(k, n, paquet); };
  const lieuVoie = s => { const P = TRAIN.voie.p, x = clamp(s / 2, 0, P.length - 1.001), i = Math.floor(x), f = x - i; return [lerp(P[i][0], P[i + 1][0], f), lerp(P[i][1], P[i + 1][1], f)]; };
  const vu = (o, v) => { o.visible = v && MORCEAU.ici === 0; };
  TRAIN.maj = dt => {
    const T = TRAIN, V = T.voie; if (!V || MORCEAU.ici !== 0) return; const s = S.s, but = V.croix + T.DERRIERE + 6, course = !!S.mode && !MENU.ouvert;
    if (s < 6 || !course) { if (s < 6 || T.p === 0) { T.p = T.QUAI; T.v = 0; } }
    else if (s > 340 || T.p === 0) T.p = V.bout + 60;
    else if (T.p < V.bout + 60) {   // en route
      const x = clamp((s - 6) / (T.PRET - 6), 0, 1), cible = T.QUAI + (but - T.QUAI) * Math.pow(x, 1.45), v = x < 1 ? clamp((cible - T.p) * .9 + (S.v2 || 0) * 1.1, 3.5, 24) : Math.max(T.v, 9); T.v += (v - T.v) * clamp(dt * 1.3, 0, 1); T.p += T.v * dt; if (x >= 1 && T.p < but) T.p = Math.min(but, T.p + 14 * dt); }
    const ferme = T.p > T.QUAI + 45 && T.p < but - 2; T.bras += clamp((ferme ? 0 : 1) - T.bras, -dt / 2.6, dt / 2.4);
    for (let i = 0; i < 2; i++) { const o = T.L[i], q = T.p - i * 20.75; if (!o) return; vu(o, q < V.bout + 12); const a = lieuVoie(q + 6.6), b = lieuVoie(q - 6.6); _m.makeRotationY(Math.atan2(-(a[1] - b[1]), a[0] - b[0])); _m.setPosition((a[0] + b[0]) / 2, V.h, (a[1] + b[1]) / 2); o.matrixWorld.copy(_m); }
    for (let i = 0; i < 2; i++) { const o = T.L[2 + i], [x, y, z, cap, c] = V.bras[i], e = T.bras * T.bras * (3 - 2 * T.bras); vu(o, s < 420); _m.makeRotationY(cap + (c < 0 ? Math.PI : 0)); _m.multiply(_r.makeRotationX(e * 1.45)); _m.setPosition(x, y, z); o.matrixWorld.copy(_m); }
  };
  poserImage = dt => { poser0(dt); TRAIN.maj(dt); };
}
