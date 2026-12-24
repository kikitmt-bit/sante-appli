/* ============ le parcours japonais : ce qui bouge ============  (fabriquer.py : cette page seulement ; on y roule à gauche et l'on double par la droite, voir JAPON de fabriquer.py)
   Le train du départ : il attend au quai, part quand tu pars, longe le lac avec toi, coupe la route au passage à niveau et entre dans la montagne ; la barrière se relève juste avant que tu arrives.
   Il se règle sur l'endroit où tu en es, jamais sur une heure : que tu ailles vite ou lentement, il passe toujours devant toi. Si tu t'arrêtes, lui continue. */
const TRAIN = {voie: null, p: 0, v: 0, bras: 1, L: [], QUAI: 184, DERRIERE: 31, PRET: 205};
{
  const noter0 = noterMorceau, poser0 = poserImage, _m = new THREE.Matrix4(), _r = new THREE.Matrix4();
  noterMorceau = (k, n, paquet) => { if (paquet.voie) { TRAIN.voie = paquet.voie; TRAIN.L = JAPON.mobiles.sort((a, b) => a.userData.num - b.userData.num); } return noter0(k, n, paquet); };
  const lieuVoie = s => { const P = TRAIN.voie.p, x = clamp(s / 2, 0, P.length - 1.001), i = Math.floor(x), f = x - i; return [lerp(P[i][0], P[i + 1][0], f), lerp(P[i][1], P[i + 1][1], f)]; };
  const vu = (o, v) => { o.visible = v && MORCEAU.ici === 0; };
  TRAIN.maj = dt => {
    const T = TRAIN, V = T.voie; if (!V || MORCEAU.ici !== 0) return; const s = S.s > LONG - 30 ? S.s - LONG : S.s, but = V.croix + T.DERRIERE + 6, course = !!S.mode && !MENU.ouvert;
    if (s < 6 || !course) { if (s < 6 || T.p === 0) { T.p = T.QUAI; T.v = 0; } }
    else if (s > 340 || T.p === 0) T.p = V.bout + 60;
    else if (T.p < V.bout + 60) {   // en route
      const x = clamp((s - 6) / (T.PRET - 6), 0, 1), cible = T.QUAI + (but - T.QUAI) * Math.pow(x, 1.25), pente = (but - T.QUAI) * 1.25 * Math.pow(x, .25) / (T.PRET - 6), v = x < 1 ? clamp((cible - T.p) * .8 + (S.v2 || 0) * pente, 2.5, 22) : Math.max(T.v, 9); T.v += (v - T.v) * clamp(dt * 1.6, 0, 1); T.p += T.v * dt; }
    const ferme = T.p > T.QUAI + 45 && T.p < but - 2; T.bras += clamp((ferme ? 0 : 1) - T.bras, -dt / 2.6, dt / 2.4);
    for (let i = 0; i < 2; i++) { const o = T.L[i], q = T.p - i * 20.75; if (!o) return; vu(o, q < V.bout + 12); const a = lieuVoie(q + 6.6), b = lieuVoie(q - 6.6); _m.makeRotationY(Math.atan2(-(a[1] - b[1]), a[0] - b[0])); _m.setPosition((a[0] + b[0]) / 2, V.h, (a[1] + b[1]) / 2); o.matrixWorld.copy(_m); }
    for (let i = 0; i < 2; i++) { const o = T.L[2 + i], [x, y, z, cap, c] = V.bras[i], e = T.bras * T.bras * (3 - 2 * T.bras); vu(o, s < 420); _m.makeRotationY(cap + (c < 0 ? Math.PI : 0)); _m.multiply(_r.makeRotationX(e * 1.45)); _m.setPosition(x, y, z); o.matrixWorld.copy(_m); }
  };
  // les autres cyclistes (peloton.js, par JAPON de fabriquer.py) : à combien ils peuvent rouler, d mètres devant toi. Ils s'arrêtent à la barrière fermée, repartent quand elle se relève, et mettent pied à terre au ponton, juste après la ligne
  TRAIN.attendre = d => { const s = (S.s > LONG - 30 ? S.s - LONG : S.s) + d, e = 258 - s, fin = M_ARRIVEE + 13 - s; return TRAIN.bras < .9 && e > -2 && e < 45 ? Math.max(0, e * .6) : fin < 45 ? Math.max(0, fin * .3) : 99; };
  poserImage = dt => { poser0(dt); TRAIN.maj(dt); };
}
/* ce qu'on entend : le tintement du passage à niveau et le roulement du train (faits ici, sans fichier, de près seulement), les tunnels et le pont qui résonnent, le vent dans les bambous et les cèdres. Sobre, comme le reste (son.js) */
Object.assign(SONS_ICI, {sols: [[0, "lisse"], [577, "pont"], [625, "grain"], [1196, "lisse"], [1926, "pont"], [1952, "lisse"], [4034, "pont"], [4199, "lisse"]], eaux: [[1939, 0, 3, .3]],
  bois: [[300, 480, .4], [640, 1190, .5], [1430, 1662, 1], [2690, 2760, .6], [3205, 3300, .7], [3420, 3480, .4], [3690, 4034, 1], [4205, 4420, .6], [4620, 4830, .4], [4900, 5200, .5]], hauts: []});
{
  const nature0 = sonNature, T = TRAIN; let tinte = 0, coup = 0, rail = null, joint = 0;
  sonNature = (dt, e) => {
    nature0(dt, e); if (!T.voie || !SON.ctx || !S.mode) return; const c = SON.ctx, t = c.currentTime, ici = MORCEAU.ici === 0 && S.s < 420;
    if (ici && T.bras < .5 && T.p > T.QUAI + 45 && (tinte -= dt) <= 0) {   // deux cloches qui se répondent
      tinte = .52; const d = Math.abs(267 - S.s), f = .030 / (1 + Math.pow(d / 45, 2)); coup ^= 1;
      if (f > .0008) for (const [h, k] of [[1, 1], [2.76, .35]]) { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = (coup ? 705 : 660) * h; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(f * k, t + .006); g.gain.exponentialRampToValueAtTime(1e-4, t + .42 / h); o.connect(g); g.connect(SON.nature); o.start(t); o.stop(t + .5); } }
    const q = T.voie.p[Math.min(T.voie.p.length - 1, Math.max(0, Math.round(T.p / 2)))], ou = at(S.s), loin = ici && q ? Math.hypot(q[0] - ou.x, q[1] - ou.z) : 999, v = ici && T.p < T.voie.bout + 20 ? Math.min(1, T.v / 9) * .30 / (1 + Math.pow(loin / 20, 2)) : 0;
    if (v > .001 && !rail) { const s = c.createBufferSource(), g = c.createGain(), b = c.createBiquadFilter(); s.buffer = SON.bruit; s.loop = true; b.type = "lowpass"; b.frequency.value = 260; g.gain.value = 0; s.connect(b); b.connect(g); g.connect(SON.nature); s.start(); rail = {s, g, c}; }
    if (v > .004 && Math.floor(T.p / 12.5) !== joint) {   // les roues passent un joint des rails : ta-tam
      for (const [q_, f] of [[0, 1], [2.1 / Math.max(2, T.v), .8]]) { const s = c.createBufferSource(), g = c.createGain(), b = c.createBiquadFilter(), a = t + .02 + q_; s.buffer = SON.bruit; b.type = "bandpass"; b.frequency.value = 340; b.Q.value = 1.1; g.gain.setValueAtTime(0, a); g.gain.linearRampToValueAtTime(v * 1.1 * f, a + .008); g.gain.exponentialRampToValueAtTime(1e-4, a + .11); s.connect(b); b.connect(g); g.connect(SON.nature); s.start(a, Math.random()); s.stop(a + .13); } }
    joint = Math.floor(T.p / 12.5);
    if (rail) { if (rail.c !== c || v <= .001 && rail.muet) { try { rail.s.stop(); } catch (_) {} rail = null; } else { rail.g.gain.setTargetAtTime(v, t, .35); rail.muet = v <= .001; } }
  };
}
