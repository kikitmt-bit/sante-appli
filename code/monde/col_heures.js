/* ============ le petit col aux autres heures : la brume, le couchant, la nuit, la neige, les averses ============
   L'atelier a peint l'après-midi, soleil et ombre compris, et noté à côté la part de soleil que reçoit chaque chose (atelier/col*.py) : ici, on enlève cette lumière et on met celle de l'heure. Tout se calcule aux coins des triangles, sauf le sol.
   Le sol a ses propres images (ambiances-col/) : « clair », sa couleur sans lumière et sa part de soleil (la brume, la nuit, les averses) ; « soir » et « neige », déjà éclairés. Les ciels et le pays au loin aussi. ambiances.js dit ce qu'une heure change au reste du jeu.
     ombre, soleil : ce qui multiplie une couleur à l'ombre, au soleil ; brume : d'une place et d'une distance, la couleur de l'air et ce qui passe au travers */
{
  const v = c => `vec3(${c.map(x => x.toFixed(4)).join(", ")})`, bas = new THREE.Vector3(SOLEIL.x, .16 * Math.hypot(SOLEIL.x, SOLEIL.z), SOLEIL.z).normalize();
  /* l'air : pres, loin : sa couleur ; vers : du côté du soleil ; de, epais : à partir de combien de mètres, en combien il s'épaissit ; la vallée en a plus que les hauteurs */
  const air = ({pres, loin, vers, de, epais, fond = 5600, plein = .92, force = .8}) => `vec3 r = normalize(w - cameraPosition); float s = max(dot(r, ${v(bas.toArray())}), 0.), f = max((1. - exp(-max(d - ${de.toFixed(1)}, 0.) / ${epais.toFixed(1)})) * clamp(1.05 - w.y / 260., .16, 1.), 1. - exp(-max(d - 300., 0.) / ${fond.toFixed(1)}));
    vec3 c = mix(mix(${v(pres)}, ${v(loin)}, smoothstep(200., 3600., d)), ${v(vers)}, smoothstep(.38, 1., s) * ${force.toFixed(2)}); f = min(f, ${plein.toFixed(2)}); return vec4(c * f, 1. - f);`;
  /* ce qui est peint en blanc (la dernière bande de l'image des ouvrages) : l'atelier lui a donné sa propre ombre, celle du goudron pour les traits (ils regardent le ciel : h = 7), plus claire pour les bornes. Sans cela, ils viraient à l'orange là où l'après-midi est à l'ombre */
  const PEINT = "mix(O_J, S_J, l) / mix(h > 6.5 ? vec3(.52, .55, .70) : vec3(.695, .754, .835), vec3(1.02, 1., .94), l)";
  const heure = (cle, images, {ombre, soleil, soir = false, brume, gris = 0, sol = "return k.rgb;", loin = "return vec3(1.);", grain = 1, pied = .6, perso = "c", plus = {}}, reste = {}) => {
    const A = AMBIANCES[cle], mots = Object.assign({
      heure: `vec3 k = c / mix(O_J, S_J, l); return ${gris ? `mix(k, vec3(dot(k, vec3(.3, .59, .11))), ${gris.toFixed(2)})` : "k"} * mix(OMBRE_J, SOLEIL_J, ${soir ? "e" : "l"})${A.lampe ? " + k * LAMPE_J * .72 * phare(w)" : ""};`, feuilles: "s = heureJ(s, l, e, w); c = heureJ(c, l, e, w);", herbe: "return heureJ(c, l, e, w) * 1.66;", peint: PEINT}, plus);
    const ligne = (nom, texte) => { const n = A.glsl, r = new RegExp("  vec3 " + nom + "\\(.*\\n"); A.glsl = n.replace(r, () => texte + "\n"); if (A.glsl === n) console.error("les heures du col :", cle, nom); };
    A.glsl = A.glsl.replace("uniform mat4 uPhare;", "uniform highp mat4 uPhare;");
    ligne("air", `  const vec3 O_J = vec3(.44, .56, .80), S_J = vec3(1.07, 1., .88), OMBRE_J = ${v(ombre)}, SOLEIL_J = ${v(soleil)}, LAMPE_J = vec3(1.42, 1.27, .97); const float LUNE_J = .62; const float GRAINJ = ${grain.toFixed(2)}, PIED_J = ${pied.toFixed(2)};
  vec4 brumeJ(vec3 w, float d) { ${brume} }
  vec3 air(vec3 c, float d) { vec4 b = brumeJ(cameraPosition + vec3(d, min(d * .11, 480.), 0.), d); return c * b.a + b.rgb; }`);
    ligne("fini", `  vec3 heureJ(vec3 c, float l, float e, vec3 w) { ${mots.heure} }
  vec3 peintJ(vec3 c, float l, float h) { return c * ${mots.peint}; }
  vec3 solJ(vec4 k, float r) { ${sol} } vec3 loinJ() { ${loin} }
  void feuillesJ(inout vec3 s, inout vec3 c, float l, float e, vec3 w) { ${mots.feuilles} } vec3 herbeJ(vec3 c, float l, float e, vec3 w) { ${mots.herbe} }
  vec3 fini(vec3 c, float d, vec3 w) { vec4 b = brumeJ(w, d); return heureJ(c, .75, .6, w) * b.a + b.rgb; }`);
    ligne("finiPoint", `  vec3 finiPoint(vec3 c, float d, float p) { return air(heureJ(c, .8, .7, vec3(0., -9999., 0.))${A.lampe ? " + c * LAMPE_J * p" : ""}, d); }`);
    ligne("perso", `  vec3 perso(vec3 c, vec3 d, float z) { vec4 b = brumeJ(cameraPosition + d, z); return ${perso} * b.a + b.rgb; }`);
    Object.assign(A, {images}, reste);
  };
  /* le matin : la brume dort dans la vallée ; en montant, on en sort, et les volcans dépassent */
  heure("brume", {ciel: "brume-ciel", nuages: "brume-nuages", chemins: "clair"}, {ombre: [.66, .73, .78], soleil: [.90, .91, .86], sol: "return k.rgb * mix(OMBRE_J, SOLEIL_J, .25 + .6 * k.a);", loin: "return vec3(.86, .90, .90);",
    brume: `vec3 r = normalize(w - cameraPosition); float s = max(dot(r, SOLEIL), 0.), q = (w.y - cameraPosition.y) * .034, m = abs(q) < .02 ? 1. : (1. - exp(-q)) / q, f = 1. - exp(-(max(d - 6., 0.) * .0125 * exp(-max(cameraPosition.y, 0.) * .034) * m + max(d - 200., 0.) * .00012));
      vec3 c = mix(vec3(.895, .905, .868), vec3(1., .968, .86), smoothstep(.35, 1., s) * .75); return vec4(c * f, 1. - f);`});
  heure("soir", {ciel: "soir-ciel", nuages: "soir-nuages", chemins: "soir", pays: "pays-soir"}, {ombre: [.52, .43, .62], soleil: [1.30, .84, .44], soir: true, brume: air({pres: [.62, .46, .58], loin: [.80, .56, .60], vers: [1, .68, .42], de: 40, epais: 1050, fond: 4300, plein: .90, force: .85}),
    plus: {heure: "vec3 k = c / mix(O_J, S_J, l); float m = max(k.r, max(k.g, k.b)), g = smoothstep(.40, .08, (m - min(k.r, min(k.g, k.b))) / max(m, .01)); return k * mix(OMBRE_J, mix(SOLEIL_J, vec3(1.14, .84, .64), g), e);"}});   // ce qui est gris ou blanc (la pierre, les lignes, les bornes) rosit comme la route ; le reste se dore
  heure("nuit", {ciel: "nuit-ciel", nuages: "nuit-nuages", chemins: "clair"}, {ombre: [.105, .160, .305], soleil: [.215, .305, .49], gris: .38, sol: "return mix(k.rgb, vec3(dot(k.rgb, vec3(.3, .59, .11))), .38) * mix(OMBRE_J, SOLEIL_J, LUNE_J);", loin: "return vec3(.17, .24, .40);", brume: air({pres: [.075, .125, .235], loin: [.105, .170, .305], vers: [.18, .26, .42], de: 40, epais: 700, fond: 3600, plein: .90, force: .7}),
    /* pas d'ombre d'arbre au sol la nuit (Kiki, 29/12) : le sol, l'herbe et les traits de la route reçoivent tous la même lune ; les feuilles et les murs gardent leur côté clair et leur côté sombre */
    plus: {herbe: "vec3 k = c / mix(O_J, S_J, l); return (mix(k, vec3(dot(k, vec3(.3, .59, .11))), .38) * mix(OMBRE_J, SOLEIL_J, LUNE_J) + k * LAMPE_J * .72 * phare(w)) * 1.66;"}});
  heure("neige", {ciel: "neige-ciel", nuages: "neige-nuages", chemins: "neige", pays: "pays-neige", touffes: "neige-touffes"}, {ombre: [.655, .74, .915], soleil: [.995, .98, .95], gris: .28, grain: .22, pied: 0, brume: air({pres: [.66, .78, .92], loin: [.76, .85, .94], vers: [1, .97, .90], de: 60, epais: 1500}),
    plus: {
      /* un épicéa garde ses rameaux sombres sous la neige ; un feuillu n'a plus que ses branches, givrées */
      feuilles: "vec3 t = s; float n = smoothstep(-.05, .05, t.b / max(t.g, .02) - .90 + l * (.80 - .40 * l)), g = dot(t, vec3(.3, .59, .11)); vec3 k = mix(vec3(.70, .76, .87), SOLEIL_J, l); s = mix(vec3(.52, .53, .56), vec3(.15, .25, .27), n) * (.62 + 1.5 * g) * mix(vec3(.80, .87, .97), vec3(1.05, 1.02, .98), l); c = mix(mix(vec3(.93, .95, .985), vec3(.86, .90, .95), n), vec3(.34, .46, .50), n * mix(.75, .30, l)) * k;",
      herbe: "return mix(OMBRE_J, SOLEIL_J, l) * (.72 + .55 * dot(c, vec3(.3, .59, .11)));"}});
  heure("pluie", {chemins: "clair"}, {ombre: [.56, .63, .68], soleil: [.60, .665, .70], sol: "return k.rgb * mix(mix(mix(O_J, vec3(.50, .52, .66), r), S_J, k.a), mix(OMBRE_J, SOLEIL_J, k.a), uGris);", loin: "return mix(vec3(1.), vec3(.66, .73, .78), uGris);",
    brume: `${/vec4 brumeJ\(vec3 w, float d\) \{ ((?:.|\n)*?) return vec4\(c \* f, 1\. - f\); \}/.exec(AMBIANCES.jour.glsl)[1]} float g = min(1. - exp(-max(d - 15., 0.) / 340.), .96); vec3 a = mix(c * f, vec3(.665, .715, .735) * g, uGris); return vec4(a, 1. - mix(f, g, uGris));`, perso: "c * mix(vec3(1.), vec3(.80, .87, .93), uGris)",
    plus: {heure: "return c * mix(vec3(1.), mix(OMBRE_J, SOLEIL_J, l) / mix(O_J, S_J, l), uGris);", peint: `mix(vec3(1.), ${PEINT}, uGris)`}}, {eclat: false});
}
/* ---- le ciel : le soleil bas et la lune sont au sud-ouest, comme le soleil de l'après-midi ; ce qui passe derrière les nuages les cherche dans l'image de ce décor, sur deux rangées (col.js) ---- */
{
  const NUAGE_J = "float nuageJ(highp vec2 v) { highp vec2 q = vec2(fract(v.x) * 2., v.y * 1.3125); if (q.y <= 0. || q.y >= .995) return 0.; highp float r = floor(q.x); return clamp((texture2D(uNuages, vec2(clamp(q.x - r, .0002, .9998), (r + clamp(q.y, .001, .999)) * .5)).a - .5) * 1.7 + .5, 0., 1.) * smoothstep(0., .03, q.y); } ";
  const mot = (m, ou, ...L) => { let s = m[ou]; for (const [a, b] of L) { if (!s.includes(a)) return console.error("le ciel du col :", a); s = s.replace(a, () => b); } m[ou] = s; };
  const construire0 = construireCiel, ciel0 = ciel, ruban0 = ruban;
  construireCiel = (...a) => { construire0(...a); mot(CIEL.astre.material, "fragmentShader", ["void main()", NUAGE_J + "void main()"], ["texture2D(uNuages, vN).a * smoothstep(0., .04, vN.y)", "nuageJ(vN)"]);
    /* la nuit : une seule image, le fond, la lune et les nuages déjà peints ensemble (atelier/col_heures.py, nuit_entiere) ; ils ne bougent pas */
    const D = CIEL.dome, jour = D.material; CIEL.nuit = matiere({depthWrite: false, side: THREE.BackSide, uniforms: {uNuages: CIEL.images.uNuages}, vertexShader: "varying highp vec2 vU; void main() { vU = vec2(uv.x + .5, (uv.y - .5) * 5.6250); gl_Position = (projectionMatrix * modelViewMatrix * vec4(position, 1.)).xyww; }",
      fragmentShader: "precision mediump float; uniform sampler2D uNuages; varying highp vec2 vU; void main() { highp float x = fract(vU.x) * 2., r = floor(x); gl_FragColor = vec4(texture2D(uNuages, vec2(clamp(x - r, .0002, .9998), (r + clamp(vU.y, .001, .999)) * .5)).rgb, 1.); }"}); CIEL.jour = jour; };
  ciel = (A, E) => { ciel0(A, E); CIEL.dome.material = A.lampe ? CIEL.nuit : CIEL.jour; if (A.lampe) CIEL.astre.visible = false;
    if (A.astre) { const az = 236 * Math.PI / 180, h = A.astre.haut * Math.PI / 180; CIEL.versAstre.set(Math.cos(h) * Math.cos(az), Math.sin(h), -Math.cos(h) * Math.sin(az)); CIEL.astre.material.uniforms.uAz.value = az; }
    if (CIEL.etoiles) CIEL.etoiles.material.vertexShader = "attribute float eclat; uniform vec2 uTaille; varying float vE, vP; void main() { vE = eclat; gl_Position = (projectionMatrix * modelViewMatrix * vec4(position, 1.)).xyww; vP = mix(3.2, 6.8, eclat * eclat) * uTaille.y / 1080.; gl_PointSize = vP; }"; };   // aucune n'est derrière un nuage, et ils ne bougent pas
  ruban = (...a) => { const r = ruban0(...a); mot(r.material, "fragmentShader", ["void main()", NUAGE_J + "void main()"], ["vN.y < 1. ? texture2D(uNuages, vN).a : 0.", "nuageJ(vN)"]); return r; };
  for (const k in CIELS_VIE) if (k !== "origine") delete CIELS_VIE[k]; CIELS_VIE.origine.ombre = 0;   // un seul ciel par heure : les autres sont dessinés pour l'ancien décor
  const peindre0 = peindreCiel; peindreCiel = async nom => { await peindre0(nom); if (AMBIANCE.cle !== "nuit" && !PARAMS.has("diag")) TEMPS.decale.value = (Math.random() - .5) * .16; };   // d'une sortie à l'autre, ses nuages sont un peu ailleurs : 29° au plus, ils restent éclairés du bon côté
}
/* ---- changer d'heure : les morceaux déjà lus portent le sol de l'heure d'avant. On revient au premier, les autres repartent, et reviennent en roulant avec le bon ---- */
{
  const lire0 = lireFichier, habiller0 = habiller;
  lireFichier = (nom, lu, dossier = DOSSIER_NIVEAU) => { const h = AMBIANCE.A.images.chemins, m = h && dossier === DOSSIER_NIVEAU && /^chemins(-\d+)\.webp$/.exec(nom); return m ? lire0(h + m[1] + ".webp", lu, DOSSIER_AMBIANCES) : lire0(nom, lu, dossier); };
  habiller = async lu => {
    if (MORCEAU.L[0]) { while (MORCEAU.travail) await MORCEAU.travail; const s = S.s; S.s = 0; choisirMorceau(); S.s = s; await Promise.all(Object.keys(MORCEAU.L).map(Number).filter(k => k).map(oublierMorceau)); }
    await habiller0(lu); if (AMBIANCE.cle === "nuit") PISTE.OMBRE = new Float32Array(PISTE.OMBRE0.length);   // pas d'ombre d'arbre sur le cycliste non plus
    if (MORCEAU.L[0]) MORCEAU.L[0].sol = SOL.chemins.value; MORCEAU.rang = -1;
  };
}
/* ---- les phares des autres, la nuit (Kiki, 29/12) ; au petit col seulement, les autres circuits gardent phare.js tel quel ----
   Leur lumière s'ajoutait à la mienne : à plusieurs, la route devenait blanche. Elle s'efface maintenant là où mon phare éclaire déjà, et ne s'additionne plus tout à fait (« écran » : jamais plus que la pleine lumière).
   Et sur le pont, la route n'a pas de bords d'herbe (largeur zéro dans route.bin) : le halo s'y pinçait en pointe, d'où des triangles sombres. Il y garde maintenant la largeur du goudron et s'arrête aux murets.
   Chacun vise 10 m devant lui, et non plus 17 : au carrefour de la vallée, le faisceau passait par-dessus le virage et éclairait le pré (30/12).
   Ailleurs, il s'éteint à un mètre de la route : tendu plus loin dans l'herbe, il coupait chaque touffe en deux, le pied clair et le haut sombre. */
{
  LAMPE.loin = 10; const PONT = [47.5, 71.9], creer0 = creerLueurs, devant0 = lueurDevant, surPont = t => { const m = (t % LONG + LONG) % LONG; return m > PONT[0] && m < PONT[1]; };
  const bords = n => { const B = Float32Array.from(PISTE[n]); let v = B.find(x => x > 0); for (let i = 0; i < B.length; i++) if (B[i] > 0) v = B[i]; else B[i] = v; PISTE[n] = B; };
  creerLueurs = () => { creer0(); bords("GAUCHE"); bords("DROITE"); const m = LUEURS.m.material; m.uniforms.uPhare = PHARE.uPhare; m.blendDst = THREE.OneMinusSrcColorFactor;
    m.vertexShader = m.vertexShader.replace("varying vec3 vP;", "varying vec3 vP; varying vec4 vMoi;").replace("vP = vise;", "vP = vise; vMoi = uPhare * vec4(position, 1.);");
    m.fragmentShader = m.fragmentShader.replace("varying vec3 vC;", "varying vec3 vC; varying highp vec4 vMoi;").replace("void main() {", "void main() { float n = clamp(1. - vMoi.w / 62., 0., 1.), moi = vMoi.w < .3 ? 0. : texture2D(uFaisceau, vMoi.xy / vMoi.w * .5 + .5).r * n * n;").replace("vec4(vC *", "vec4(vC * (1. - .9 * min(1., moi * 1.6)) *"); };
  lueurDevant = (s, lat) => {
    const k0 = LUEURS.n; devant0(s, lat); if (LUEURS.n === k0) return; const {m, rangs, cols} = LUEURS, P = m.geometry.attributes.position, H = m.geometry.attributes.herbe, i0 = k0 * rangs.length * cols, T_ = rangs.map(r => s + .55 + r), y = T_.map(t => at(t).y);
    const creux = T_.map((t, r) => r + 1 < T_.length ? Math.max(0, at((t + T_[r + 1]) / 2).y - (y[r] + y[r + 1]) / 2) : 0);   // de combien la route dépasse la ligne droite entre deux rangées
    T_.forEach((t, r) => { const plus = Math.max(creux[r], r ? creux[r - 1] : 0), pont = surPont(t) || r + 1 < T_.length && surPont(T_[r + 1]) && !surPont(t) || r > 0 && surPont(T_[r - 1]), i = i0 + r * cols;
      for (let q = 0; q < cols; q++) { const j = i + q, bord = q < 4 ? i + 4 : q > 7 ? i + 7 : j; if (pont && bord !== j) { P.setXYZ(j, P.getX(bord), P.getY(bord), P.getZ(bord)); H.setXY(j, 0, 0); } else if (bord !== j) H.setX(j, 1), H.setY(j, q === 3 || q === 8 ? .8 : q === 2 || q === 9 ? .12 : 0); if (plus || pont) P.setY(j, P.getY(j) + plus + (pont ? .04 : 0)); } });
  };
}
