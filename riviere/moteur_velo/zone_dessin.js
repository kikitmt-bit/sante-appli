/* ============ la zone, dessinée : le sol d'une ville libre, d'un seul tenant (moteur/zone.js dit où sont les rues, zone_plan.js ce qu'on y pose) ============ */
// Le sol est une trame de petits triangles (50 cm aux coins des rues, 1 m près d'elles, 4 m dans l'herbe), coupés exactement là où la distance à une rue change de signe : la bordure,
// le bord du trottoir, celui d'une allée. Chaque coupe tombe sur une arête partagée par deux triangles : aucune fente possible, quelle que soit la courbe.
// La bordure et les pavés d'une ruelle suivent leur rue (s le long, u en travers) ; le goudron, le trottoir et les pavés d'une place, le monde.
// (24/11, Kiki : « dans un virage, on voit le raccord du quadrillage », et entre le trottoir et les allées des maisons) Le trottoir n'a donc plus de dalles :
// un enrobé clair, sans direction, avec un grain et de grandes taches ; le même, au même endroit du monde, pour les allées des maisons. Aucun raccord possible.
const ZONE_TROTTOIR = "{ float l = vb(p / 8. + 2.), m = vb(p / 1.9 + 5.), g = h21(floor(p * 7.)); c = mix(vec3(.815, .796, .755), vec3(.785, .765, .722), step(.56, l)) * (.972 + .056 * m) * (1. + (.075 * g - .037) * pres); if (h21(floor(p * 3.5) + 7.) > .955) c *= mix(1., .935, pres); }";
const MAT_ZONE = PLAN && PLAN.zone ? new THREE.ShaderMaterial({uniforms: Object.assign({uSoleil: {value: SOLEIL}}, COMMUNS, EFFETS.ombres ? PORTEE_U : null, BRUIT_PLAN_U), vertexShader: PLAN_VS, fragmentShader: planFS(ZONE_TROTTOIR, "vU * vec2(1.5, 1.9)", "clamp(1. + .9 * (dot(vN, uSoleil) - uSoleil.y), .8, 1.14)"), side: THREE.DoubleSide, extensions: {derivatives: true}}) : null;
const MAT_ZONE_PEINT = MAT_ZONE ? Object.assign(MAT_ZONE.clone(), {uniforms: MAT_ZONE.uniforms, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6}) : null;

// Une seule zone vélo en cache. La clé couvre la recette du moteur, le niveau et le biome.
// Les tampons graphiques sont locaux à l'appareil. La logique du parcours est reconstruite à chaque départ.
async function ouvrirCacheZone(type) {
  let cle = await cleSolZone();
  if (type === "terrain") {
    const donnees = JSON.stringify([cle, LIEUX, [...PARAMS.entries()]]);
    const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(donnees));
    cle = Array.from(new Uint8Array(hash), n => n.toString(16).padStart(2, "0")).join("");
  }
  const db = await new Promise((resolve, reject) => {
    const req = indexedDB.open(type === "terrain" ? "pathetico-grille-velo" : "pathetico-sol-velo", 1);
    req.onupgradeneeded = () => req.result.createObjectStore("zone");
    req.onerror = () => reject(req.error);
    req.onsuccess = () => resolve(req.result);
  });
  db.onversionchange = () => db.close();
  return {db, cle};
}

async function lireCacheZone(type = "zone") {
  let expire = false, horloge, cache;
  const lecture = async () => {
    cache = await ouvrirCacheZone(type);
    if (expire) { cache.db.close(); return null; }
    const contenu = await new Promise((resolve, reject) => {
      const req = cache.db.transaction("zone").objectStore("zone").get(cache.cle);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    return {db: cache.db, cle: cache.cle, contenu};
  };
  try {
    return await Promise.race([lecture(), new Promise(resolve => {
      horloge = setTimeout(() => { expire = true; if (cache) cache.db.close(); resolve(null); }, 4000);
    })]);
  } catch { if (cache) cache.db.close(); return null; }
  finally { clearTimeout(horloge); }
}

function garderCacheZone(cache, contenu, octets) {
  let tx;
  try {
    if (octets === undefined) {
      octets = 0;
      for (const lot of contenu) for (const m of lot) for (const [, , valeurs] of m.attributs) octets += valeurs.byteLength;
    }
    if (octets > 96 * 1024 * 1024) return;
    tx = cache.db.transaction("zone", "readwrite");
    const depot = tx.objectStore("zone");
    // L'index et les données sont écrits dans la même transaction, y compris entre onglets.
    const lecture = depot.get("index-parcours");
    lecture.onsuccess = () => {
      try {
        const index = Array.isArray(lecture.result) ? lecture.result.filter(e => e.cle !== cache.cle) : [];
        if (!Array.isArray(lecture.result)) depot.clear(); // migration du cache à un seul parcours
        index.push({cle: cache.cle, octets});
        let total = index.reduce((somme, e) => somme + e.octets, 0);
        while (index.length > 3 || total > 96 * 1024 * 1024) {
          const ancien = index.shift();
          depot.delete(ancien.cle); total -= ancien.octets;
        }
        depot.put(contenu, cache.cle);
        depot.put(index, "index-parcours");
      } catch { tx.abort(); }
    };
  } catch { if (tx) { try { tx.abort(); } catch {} } }
  finally { cache.db.close(); }
}

/* (12/12, Bulle lot 5 : le niveau cuit sur le PC) ce que le vélo calculait au chargement (~25 s au premier départ sur le petit col) arrive tout fait, en un
   fichier par circuit, sols/<clé>.bin.gz (outils/preparer_sols.cjs, avec le code et les données de la page elle-même : même résultat au bit près) :
   - les hauteurs des trames de la ville (moteur/zone.js, ZONE.trames), reprises avant tout calcul (le vote du sol, ~5 s) ;
   - la grille du terrain (terrain.js, voterGrille : ~5 s) ;
   - le sol de la ville (calculerSolZone : ~15 s), ses sommets déjà partagés (immobile.js n'a plus rien à faire pour lui).
   Demandé dès le début de la construction (jeu.js, batirMonde), attendu par le terrain. S'il n'arrive pas (rien reçu pendant 3,5 s, 25 s en tout) ou s'il
   manque (circuit pas préparé, autre option dans l'adresse) : le vélo calcule comme avant, avec son cache. ?cuit_niveau=0 : sans lui (pour comparer). */
let NIVEAU_CUIT = null;
function prechargerSolLivre() {
  if (NIVEAU_CUIT || typeof VERSION_MAILLES === "undefined" || !PLAN || !PLAN.zone || !PLAN.zone.velo || !LEGER || MACHINE_NOM !== "velo"
    || !SOLS_INCLUS.includes(NIVEAU.id) || typeof DecompressionStream === "undefined" || PARAMS.get("cuit_niveau") === "0") return;
  const controle = new AbortController(), t0 = performance.now(); let dernier = t0;
  const veille = setInterval(() => { const t = performance.now(); if (t - dernier > 3500 || t - t0 > 25000) controle.abort(); }, 250);
  const promesse = (async () => {
    const reponse = await fetch("./sols/" + await cleSolZone() + ".bin.gz", {signal: controle.signal});
    if (!reponse.ok) return null;
    const lecteur = reponse.body.pipeThrough(new DecompressionStream("gzip")).getReader(), morceaux = []; let n = 0;
    for (;;) { const {done, value} = await lecteur.read(); if (done) break; morceaux.push(value); n += value.length; dernier = performance.now(); }
    const tout = new Uint8Array(n); let o = 0; for (const m of morceaux) { tout.set(m, o); o += m.length; }
    const cuit = deballer(tout.buffer);
    if (!cuit || !Array.isArray(cuit.sol) || cuit.sol.length !== 2) return null;
    if (cuit.trames && ZONE) cuit.reprises = ZONE.reprendreTrames(cuit.trames);   // avant tout autre calcul de hauteur
    cuit.octets = n; cuit.ms = Math.round(performance.now() - t0);
    return cuit;
  })().catch(() => null).finally(() => clearInterval(veille));
  NIVEAU_CUIT = {controle, promesse};
}
async function niveauCuit() { return NIVEAU_CUIT ? NIVEAU_CUIT.promesse : null; }

async function construireZone(cede) {   // cede : rendre la main toutes les 40 ms (le menu reste vivant pendant que le monde se construit derrière) ; le résultat est le même
  const Z = PLAN.zone; let tc = performance.now(); const tVille = tc;
  { const g = remplirZonePas(); let r; do { r = g.next(); if (!r.done && cede && performance.now() - tc > TRANCHE) { await cede(); tc = performance.now(); } } while (!r.done); }   // (1/12) la ville se remplit par morceaux : le menu se redessine entre deux
  minuter("ville", tVille); const tSol = performance.now();
  const EAUX = Z.eaux.length > 0;
  const rapide = Z.velo && LEGER && typeof VERSION_MAILLES !== "undefined" && typeof MACHINE_NOM !== "undefined" && MACHINE_NOM === "velo";
  const cuit = await niveauCuit(), livre = cuit && cuit.sol;   // (12/12, Bulle lot 5) le sol cuit sur le PC
  const cache = rapide && !livre ? await lireCacheZone() : null;
  let parties = livre || (cache && cache.contenu);
  if (parties) minuter(livre ? "sol.livre" : "sol.cache", tSol);
  else { parties = paquetsSolZone(await calculerSolZone(cede), !!NIVEAU.sorte); minuter("sol.calcul", tSol); }
  const tPose = performance.now();
  const matieres = [MAT_ZONE, MAT_ZONE_PEINT, MAT_MONDE];
  const depart = departProgressif() ? at(S.s) : null;
  function poserMaille({nom, mat, distance, attributs, index}, differe) {
      const g = new THREE.BufferGeometry();
      for (const [cle, taille, valeurs] of attributs) g.setAttribute(cle, new THREE.BufferAttribute(valeurs, taille));
      if (index) g.setIndex(new THREE.BufferAttribute(index, 1));   // (12/12) le sol livré : ses sommets déjà partagés (immobile.js, partagerSommets, le laisse tel quel)
      const m = new THREE.Mesh(g, matieres[mat]); m.name = nom;
      if (distance) voirLoin(m, 0, distance);
      if (differe) figerMailleDifferee(m);
      scene.add(m);
  }
  function poser(lot) {
    for (const m of lot) {
      if (!depart || !m.cercle) poserMaille(m, false);
      else tuileAuDepart(depart, ...m.cercle, m.distance ? m.distance * LOIN_K : 520, differe => poserMaille(m, differe));
    }
  }
  poser(parties[0]);
  if (EAUX) { if (Z.rame) construireEauxUnies(Z); else construireEaux(Z); }
  poser(parties[1]);
  if (cache) {
    if (cache.contenu) cache.db.close(); else garderCacheZone(cache, parties);
  }
  minuter("sol.pose", tPose); const tPlantes = performance.now();
  if (PARAMS.get("monde") === "bd" && Z.velo && PARAMS.get("touffes") !== "0") { if (PARAMS.get("touffes") === "3d") touffesBD(Z); else vegetationBD(Z); }   /* (10/12) les plantes en images plates ; ?touffes=3d : celles de l'essai 6 */   /* PARAMS et non MONDE_BD : decor.js n'est pas encore lu */
  minuter("plantes", tPlantes);
}

/* ---- (10/12, Pathetico monde : la feuille de style) la végétation en vraies images plates, comme sur les images de ChatGPT : une touffe, des roseaux,
   des galets, dessinés une fois par le code (deux tons, bord net, aucun trait) dans une petite planche, posés debout et toujours tournés vers la caméra
   (autour de l'axe vertical). Très peu : la feuille de style dit combien de mètres de bord pour une plante (styleMonde().vegetation). Un dessin par lot de 40 m. ---- */
function planchePlantes(V) {
  const W = 512, H = 256, C = 128, cv = document.createElement("canvas"); cv.width = W; cv.height = H; const g = cv.getContext("2d"), rgb = c => `rgb(${c.map(v => Math.round(v * 255)).join(",")})`;
  let a = 1; const h = () => { a = (a * 16807) % 2147483647; return a / 2147483647; };
  const brins = (cx, n, larg, haut, fonce, clair, inclin) => { for (let i = 0; i < n; i++) { const u = n > 1 ? i / (n - 1) - .5 : 0, x0 = cx + u * larg * .35, tip = cx + u * larg * inclin + (h() - .5) * 8, ht = haut * (.55 + .45 * (1 - Math.abs(u) * 1.6)) * (.8 + .3 * h()), w = 3.2 + 1.6 * h();
      g.fillStyle = rgb(Math.abs(u) < .18 ? clair : fonce); g.beginPath(); g.moveTo(x0 - w, C - 2); g.quadraticCurveTo(x0 + (tip - x0) * .3, C - 2 - ht * .55, tip, C - 2 - ht); g.quadraticCurveTo(x0 + (tip - x0) * .3 + w * .6, C - 2 - ht * .5, x0 + w, C - 2); g.fill(); } };
  const T = V.touffes, R = V.roseaux, G = V.galets;
  g.save(); brins(64, 9, 120, 70, T.couleur, T.pointe, 1.1); g.restore();
  g.save(); g.translate(C, 0); brins(64, 7, 96, 56, T.couleur, T.pointe, 1.25); g.restore();
  g.save(); g.translate(2 * C, 0); brins(64, 11, 70, 122, R.couleur, R.pointe, .55); g.restore();
  g.save(); g.translate(3 * C, 0); brins(64, 8, 60, 112, R.couleur, R.pointe, .45); g.restore();
  for (const [k, sx] of [[0, 1], [1, .75]]) { g.save(); g.translate(k * C, C); const rx = 54 * sx, ry = 34 * sx, cy = C - 2 - ry;
    g.fillStyle = rgb(G.ombre); g.beginPath(); g.ellipse(64, cy, rx, ry, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = rgb(G.couleur); g.beginPath(); g.ellipse(64 - rx * .12, cy - ry * .22, rx * .82, ry * .7, -.08, 0, Math.PI * 2); g.fill(); g.restore(); }
  // 16C. Deux cases inutilisées de la planche existante, sans texture ni passe supplémentaire.
  if(PARAMS.get("puys")==="1" && PARAMS.get("lisiere")!=="0") for(const k of [2,3]){
    g.save();g.translate(k*C,C);
    brins(64,14,104,75,T.couleur,T.pointe,1.1);
    for(let i=0;i<9;i++){
      const x=18+h()*92, y=19+h()*55;
      g.strokeStyle="#657737";g.lineWidth=2;g.beginPath();g.moveTo(64+(x-64)*.67,126);g.lineTo(x,y);g.stroke();
      g.fillStyle=k===2?"#FFE397":"#FFF5D9";
      g.beginPath();g.ellipse(x,y,5+h()*4,3+h()*3,h()-.5,0,Math.PI*2);g.fill();
      g.fillStyle=k===2?"#CC8034":"#E3B44E";g.fillRect(x-2,y,4,3);
    }
    g.restore();
  }
  const d = g.getImageData(0, 0, W, H).data, fond = [T.couleur, T.couleur, R.couleur, R.couleur, G.ombre, G.ombre];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 4; if (d[i + 3] < 250) { const f = fond[Math.min(5, Math.floor(y / C) * 4 + Math.floor(x / C))]; d[i] = f[0] * 255; d[i + 1] = f[1] * 255; d[i + 2] = f[2] * 255; } }   // jamais de liseré sombre au bord (le noir des pixels vides, mêlé par le lissage)
  const tx = new THREE.DataTexture(new Uint8Array(d.buffer.slice(0)), W, H, THREE.RGBAFormat); tx.generateMipmaps = true; tx.minFilter = THREE.LinearMipmapLinearFilter; tx.magFilter = THREE.LinearFilter; tx.needsUpdate = true; return tx; }
function vegetationBD(Z) {
  const presPuys=PARAMS.get("puys")==="1" && PARAMS.get("lisiere")!=="0", tailleLot=presPuys?64:40;
  const V = styleMonde().vegetation; if (!V) return; const lots = new Map(), hh = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
  const lot = (x, z) => { const c = Math.floor(x / tailleLot) + "," + Math.floor(z / tailleLot); if (!lots.has(c)) lots.set(c, {p: [], c: [], s: [], i: [], n: 0}); return lots.get(c); };
  const poser = (x, z, y, cell, w, ht) => { if (Z.champs(x, z).o < 1.5) return;   /* jamais sous un pont ni sur son tablier (o : le tablier) */ const L = lot(x, z), b = L.n; for (const [u, v] of [[-.5, 0], [.5, 0], [.5, 1], [-.5, 1]]) { L.p.push(x, y, z); L.c.push(u, v, cell); L.s.push(w, ht); } L.i.push(b, b + 1, b + 2, b, b + 2, b + 3); L.n += 4; };
  const herbeLibre = (x, z) => { const D = Z.champs(x, z); return D.e > .9 && (D.w === undefined || D.w > 1.6) && D.c > .7 && D.f > 1.1; };
  const pasDe = (q, v) => { if (typeof q.pas === "number") return q.pas; return q.pas[v.sol === "chaussee" ? v.genre || "principale" : "chemin"] || 0; };

  // les touffes : au bord de l'herbe, le long des voies (juste au-delà de l'accotement), et quelques-unes dans le pré
  for (const v of Z.voies) { if (!v.L) continue; const pas = pasDe(V.touffes, v); if (!pas) continue;
    for (let s = 1; s < v.L - 1; s += 1) for (const sg of [-1, 1]) { const nappe=presPuys && hh(Math.floor(s/13),sg*7+v.k)>.54;
      if (hh(s * .37 + v.k * 13.1, sg * 7.7) > (presPuys ? nappe ? .85 : .22 : 1 / pas)) continue;
      const loin = hh(s, v.k + sg * 3) < .25, d0 = (v.l || 3) / 2 + (loin ? 3 + 9 * hh(s + 2, v.k) : .4); let P = null;
      for (let e = 0; e < 2.4; e += .3) { const q = Z.enVoie(v, s, sg * (d0 + e)); if (q && herbeLibre(q.x, q.z)) { P = q; break; } } if (!P) continue;
      const k = hh(P.x, P.z) < .5 ? 0 : 1, t = .38 + .22 * hh(P.z, P.x);
      if(nappe) for(let j=0;j<2;j++){
        const x=P.x+hh(s,j)*2-1,z=P.z+hh(j,s)*2-1;
        if(herbeLibre(x,z)) poser(x,z,Z.sol(x,z)-.045,j===0?6+k:k,t*1.72,t*(1+.33*hh(x,z)));
      }
      poser(P.x, P.z, Z.sol(P.x, P.z) - .03, k, t * 1.6, t); } }
  // le bord de l'eau : des roseaux, des galets par petits tas, posés sur la berge juste au-dessus de l'eau
  for (const v of Z.eaux) for (let s = 0; s < v.L; s += 1) for (const sg of [-1, 1]) { const r = hh(s * .53 + 3, sg * 5.1), c = Z.enEau(v, s);
    if (V.roseaux.pas && r < 1 / V.roseaux.pas) { const u = sg * (c.h + .15 + hh(s, sg) * .5), P = Z.enEau(v, s, u), y = Z.sol(P.x, P.z) - .05, t = 1.2 + .6 * hh(P.z, s); poser(P.x, P.z, y, 2 + (hh(s, 3) < .5 ? 0 : 1), t * .75, t); }
    else if (V.galets.pas && r > 1 - 1 / V.galets.pas) { const n = 3 + Math.floor(hh(s, 9) * 3); for (let i = 0; i < n; i++) { const u = sg * (c.h + .2 + hh(s + i, sg) * .9), P = Z.enEau(v, s + i * .42, u), y = Z.sol(P.x, P.z) - .04, t = .14 + .14 * hh(i, s); poser(P.x, P.z, y, 4 + (hh(i, s + 1) < .5 ? 0 : 1), t * 2.2, t * 1.1); } } }
  const mat = new THREE.ShaderMaterial({uniforms: {uT: {value: planchePlantes(V)}}, side: THREE.DoubleSide,
    vertexShader: "attribute vec3 aC; attribute vec2 aS; varying vec2 vUv; void main() { vec3 r = normalize(vec3(viewMatrix[0][0], 0., viewMatrix[2][0])); vec3 p = position + r * aC.x * aS.x + vec3(0., aC.y * aS.y, 0.); float c = aC.z, k = floor(c / 4.); vUv = vec2((mod(c, 4.) + aC.x + .5) / 4., (k + 1. - aC.y) / 2.); gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(p, 1.); }",
    fragmentShader: "precision mediump float; uniform sampler2D uT; varying vec2 vUv; void main() { vec4 t = texture2D(uT, vUv); if (t.a < .5) discard; gl_FragColor = vec4(t.rgb, 1.); }"});
  for (const L of lots.values()) { if (!L.n) continue; const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(L.p, 3)); g.setAttribute("aC", new THREE.Float32BufferAttribute(L.c, 3)); g.setAttribute("aS", new THREE.Float32BufferAttribute(L.s, 2)); g.setIndex(L.i);
    const m = new THREE.Mesh(g, mat); m.name = "touffes"; m.frustumCulled = false; voirLoin(m, 0, 110); scene.add(m); }
}

/* ---- (9/12, ?monde=bd, d'après les images de ChatGPT) les petites touffes d'herbe, les roseaux et les galets du bord de l'eau, en 2D :
   des aplats à deux tons, sans lumière ni trait (deux plans en croix pour une touffe, un petit dôme à facettes pour un galet).
   Posés une fois pour toutes (hasard tiré du lieu), seulement dans l'herbe, par lots de 40 m que l'on ne dessine qu'à moins de 70 m. ---- */
function touffesBD(Z) {
  const lots = new Map(), h = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
  const lot = (x, z) => { const c = Math.floor(x / 40) + "," + Math.floor(z / 40); if (!lots.has(c)) lots.set(c, {p: [], c: []}); return lots.get(c); };
  const tri = (L, a, b, c, k) => { L.p.push(...a, ...b, ...c); for (let n = 0; n < 3; n++) L.c.push(...k); };
  const herbeLibre = (x, z) => { const D = Z.champs(x, z); return D.e > .9 && (D.w === undefined || D.w > 1.6) && D.c > .9 && D.f > 1.2; };
  const solEn = (x, z) => Z.sol(x, z);
  function touffe(x, z, y, taille, r, fonce, clair, n) {   // des brins en éventail, dans deux plans en croix
    const L = lot(x, z);
    for (const q of [r, r + Math.PI / 2]) { const cx = Math.cos(q), cz = Math.sin(q);
      for (let i = 0; i < n; i++) { const u = (i / (n - 1) - .5), b0 = u * .3 * taille, w = .05 * taille, tip = u * 1.5 * taille + (h(x + i, z + q) - .5) * .15 * taille, ht = taille * (.35 + .5 * (1 - Math.abs(u) * 1.7)) * (.75 + .5 * h(z + i, x - q));
        tri(L, [x + cx * (b0 - w), y, z + cz * (b0 - w)], [x + cx * (b0 + w), y, z + cz * (b0 + w)], [x + cx * tip, y + ht, z + cz * tip], Math.abs(u) < .2 ? clair : fonce); } } }
  function galet(x, z, y, r, q) {   // un dôme bas à 7 facettes : le dessus clair, le flanc plus sombre
    const L = lot(x, z), n = 7, sx = 1 + .4 * h(x, z), H = r * .55, cs = [.70, .69, .66], cf = [.52, .51, .50];
    const pt = (k, f, yy) => { const a = q + k / n * Math.PI * 2; return [x + Math.cos(a) * r * f * sx, yy, z + Math.sin(a) * r * f]; };
    for (let k = 0; k < n; k++) { const a0 = pt(k, 1, y - .02), a1 = pt(k + 1, 1, y - .02), b0 = pt(k, .62, y + H * .7), b1 = pt(k + 1, .62, y + H * .7);
      tri(L, a0, a1, b1, cf); tri(L, a0, b1, b0, cf); tri(L, b0, b1, [x, y + H, z], cs); } }
  const VERT = [[.27, .38, .21], [.31, .42, .22]], CLAIR = [[.55, .64, .33], [.60, .67, .36]];
  // l'herbe : le long de chaque voie, de chaque côté, de 1 à 14 m du bord
  for (const v of Z.voies) { if (!v.L) continue;
    for (let s = 0; s < v.L; s += 1.1) for (const sg of [-1, 1]) { const r = h(s * .37 + v.k * 13.1, sg * 7.7);
      if (r > .42) continue; const d = (v.l || 3) / 2 + .5 + 11 * h(s, v.k + sg) ** 2.6, P = Z.enVoie ? Z.enVoie(v, s, sg * d) : null; if (!P) continue;
      if (!herbeLibre(P.x, P.z)) continue; const k = Math.floor(h(P.x, P.z) * 2);
      touffe(P.x, P.z, solEn(P.x, P.z), .32 + .2 * h(P.z, P.x), h(P.x * 3, P.z) * 3, VERT[k], CLAIR[k], 9); } }
  // le bord de l'eau : des roseaux, des galets par petits tas, posés sur la berge juste au-dessus de l'eau
  for (const v of Z.eaux) for (let s = 0; s < v.L; s += 1.8) for (const sg of [-1, 1]) { const r = h(s * .53 + 3, sg * 5.1), c = Z.enEau(v, s);
    if (r < .3) { const u = sg * (c.h + (h(s, sg) - .6) * .7), P = Z.enEau(v, s, u), y = Math.max(solEn(P.x, P.z), v.y);
      touffe(P.x, P.z, y, .9 + .6 * h(P.z, s), h(s, P.x) * 3, [.22, .36, .26], [.44, .57, .32], 7); }
    else if (r > .9) { for (let i = 0; i < 2 + Math.floor(h(s, 9) * 3); i++) { const u = sg * (c.h + .15 + h(s + i, sg) * .9), P = Z.enEau(v, s + i * .45, u), y = Math.max(solEn(P.x, P.z), v.y);
        galet(P.x, P.z, y, .16 + .18 * h(i, s), h(s, i) * 6); } } }
  const mat = new THREE.MeshBasicMaterial({vertexColors: true, side: THREE.DoubleSide});
  for (const L of lots.values()) { if (!L.p.length) continue; const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(L.p, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(L.c, 3));
    const m = new THREE.Mesh(g, mat); m.name = "touffes"; voirLoin(m, 0, 70); scene.add(m); }
}

/* ---- (étape 15, lot 2) l'eau d'une zone : un ruban sur toute sa longueur, avec la matière de l'eau du rameur (reflets, courant, écume au bord). Il passe sous les ponts et un peu sous les berges : c'est le sol qui le coupe. ---- */
function construireEaux(Z) {
  for (const v of Z.eaux) { const y = v.y, rive = (s, sg, h) => { let e = 0; while (e < 5) { const q = Z.enEau(v, s, sg * (h + e)); if (Z.sol(q.x, q.z) > y + .01) break; e += .25; } return e; };   // rive : de combien l'eau avance sur un talus
    let a0 = 0; const n = Math.ceil(v.L / 3), G = Array.from({length: n + 1}, (_, i) => { const s = v.L * i / n, c = Z.enEau(v, s); return {s, c, g: c.h + rive(s, -1, c.h), d: c.h + rive(s, 1, c.h)}; });
    for (; a0 < n; a0 += 20) { const pos = [], su = [], bord = [], ec = [], pente = [], voie = [], flot = [], abri = [], ind = []; let m = 0;
      for (let i = a0; i <= Math.min(n, a0 + 20); i++, m++) { const {s, c, g, d} = G[i];
        for (const [u, b] of [[-g - .9, -.9], [-g, 0], [-g + 1.2, 1.2], [-g + 4, 4], [0, Math.min(g, d)], [d - 4, 4], [d - 1.2, 1.2], [d, 0], [d + .9, -.9]]) { pos.push(c.x - c.tz * u, y, c.z + c.tx * u); su.push(s, u); bord.push(b); ec.push(1, 1); pente.push(0); voie.push(99); flot.push(.75, 0, 0); abri.push(0); } }
      for (let i = 0; i + 1 < m; i++) for (let j = 0; j < 8; j++) { const a = i * 9 + j, b = a + 9; ind.push(a, a + 1, b, a + 1, b + 1, b); }
      const o = new THREE.BufferGeometry(), at3 = (k, l, t) => o.setAttribute(k, new THREE.Float32BufferAttribute(l, t)); at3("position", pos, 3); at3("aSU", su, 2); at3("aBord", bord, 1); at3("aEc", ec, 2); at3("aPente", pente, 1); at3("aVoie", voie, 1); if (EFFETS.eau) at3("aFlot", flot, 3); if (ABRI_PISTE) at3("aAbri", abri, 1); o.setIndex(ind);
      const e = new THREE.Mesh(o, MAT_EAU); e.name = "eau"; scene.add(e); }
    // les deux bouts, ronds : loin de tout, dans les arbres
    for (const [s, sg] of [[0, -1], [v.L, 1]]) { const c = Z.enEau(v, s), r = c.h + 2, pos = [c.x, y, c.z], su = [s, 0], bord = [r], ec = [1, 1], pente = [0], voie = [99], flot = [0, 0, 1], abri = [0], ind = []; for (let k = 0; k <= 14; k++) { const a = -Math.PI / 2 + Math.PI * k / 14, u = Math.sin(a) * r, w = Math.cos(a) * r * sg; pos.push(c.x + c.tx * w - c.tz * u, y, c.z + c.tz * w + c.tx * u); su.push(s + w, u); bord.push(1); ec.push(1, 1); pente.push(0); voie.push(99); flot.push(0, 0, 1); abri.push(0); if (k) ind.push(0, k, k + 1); }
      const o = new THREE.BufferGeometry(), at3 = (k, l, t) => o.setAttribute(k, new THREE.Float32BufferAttribute(l, t)); at3("position", pos, 3); at3("aSU", su, 2); at3("aBord", bord, 1); at3("aEc", ec, 2); at3("aPente", pente, 1); at3("aVoie", voie, 1); if (EFFETS.eau) at3("aFlot", flot, 3); if (ABRI_PISTE) at3("aAbri", abri, 1); o.setIndex(ind); const e = new THREE.Mesh(o, MAT_EAU); e.name = "eau"; scene.add(e); } }
}

/* ---- (étape 15, lot 3, le rameur) l'eau d'une zone où l'on rame : UNE seule nappe pour toutes les eaux, une trame de 2 m posée sur leur réunion (jamais deux rubans l'un sur l'autre, jamais de couture à une jonction).
   Chaque sommet sait à quel mètre du parcours il est (le sillage, les ronds des coups de rame), à quelle distance de la berge, dans quel sens file le courant, et s'il est sous un pont (l'eau y est sombre). ---- */
function normaleRive(Z, x, z) { const e = .4, a = Z.eauEn(x - e, z).e, b = Z.eauEn(x + e, z).e, c = Z.eauEn(x, z - e).e, d = Z.eauEn(x, z + e).e; return nrm([a - b, 0, c - d]); }   // vers l'eau
function construireEauxUnies(Z) {
  const y = Z.eaux[0].y, PAS = 2, P = PISTE, E = BIOME.eau, base = [E.c1, E.c2, E.clair, E.reflet, E.ecume].map(hex), memo = new Map(), rives = new Map(), lots = new Map(), D = Z.D;
  const rive = (k, s, u) => { const c = k + "," + Math.round(s / 2) + (u > 0 ? "d" : "g"); let e = rives.get(c); if (e !== undefined) return e; const v = Z.eaux[k], q0 = Z.enEau(v, s), sg = u > 0 ? 1 : -1; e = 0; while (e < 5) { const q = Z.enEau(v, s, sg * (q0.h + e)); if (Z.sol(q.x, q.z) > y + .01) break; e += .25; } rives.set(c, e); return e; };   // de combien l'eau avance sur un talus
  const sommet = (i, j) => { const c = i * 65536 + j; let o = memo.get(c); if (o) return o; const x = Z.xa + i * PAS, z = Z.za + j * PAS, w = Z.eauEn(x, z), e = w.e, k = w.k, s = w.s, u = w.u, h = w.h; o = {x, z, e, k, s, u, h, vu: false};
    if (k >= 0 && e < 8) { o.vu = e < .9 || Z.sol(x, z) < y + .05; { const v = Z.eaux[k], f = Z.enEau(v, s); o.bord = rive(k, s, u) - e; pres(x, z); o.p = sLigne(Q.i) + Q.av; o.pu = Q.d; const a = P.H[Q.i], co = f.tx * Math.sin(a) - f.tz * Math.cos(a), cv = v.courant === undefined ? .6 : v.courant; o.calme = lisse(10, 16, h); o.flot = cv * co * (1 - .8 * o.calme); o.ab = 0;
      if (Z.PORTS.length) { Z.champs(x, z); o.ab = 1 - lisse(-.8, 1.4, D.o); } for (const q of PLAN.couverts || []) { const ex = x - q.x, ez = z - q.z, a1 = Math.abs(ex * q.dx + ez * q.dz) - q.l, a2 = Math.abs(ez * q.dx - ex * q.dz) - q.w; o.ab = Math.max(o.ab, 1 - lisse(-1, 1.5, Math.max(a1, a2))); } } }
    memo.set(c, o); return o; };
  const lot = (x, z) => { const c = Math.floor(x / 64) + "," + Math.floor(z / 64); if (!lots.has(c)) lots.set(c, {pos: [], su: [], bord: [], ec: [], pente: [], voie: [], flot: [], abri: [], C: [[], [], [], [], []], luit: []}); return lots.get(c); };
  const tri = L => { if (!L.some(o => o.vu) || L.some(o => o.bord === undefined)) return; const A = L[0], M = lot((A.x + L[1].x + L[2].x) / 3, (A.z + L[1].z + L[2].z) / 3), pr = L.every(o => Math.abs(o.pu) < 26 && Math.hypot(o.x - A.x, o.z - A.z) < 9); let S, U;
    if (pr) { S = L.map(o => A.p + (d => d > LONG / 2 ? d - LONG : d < -LONG / 2 ? d + LONG : d)(o.p - A.p)); U = L.map(o => o.pu); if (S.some((s, n) => Math.abs(s - A.p) > 7 || Math.abs(U[n] - A.pu) > 7)) { const a = P.H[Math.round(idx(A.p))] , sn = Math.sin(a), cs = Math.cos(a); S = L.map(o => A.p + (o.x - A.x) * sn - (o.z - A.z) * cs); U = L.map(o => A.pu + (o.x - A.x) * cs + (o.z - A.z) * sn); } }   // deux bouts du parcours se font face : le triangle garde le repère de son premier sommet
    else { const f = Z.enEau(Z.eaux[A.k], A.s); S = L.map(o => -9000 - A.s + (o.x - A.x) * f.tx + (o.z - A.z) * f.tz); U = L.map(o => A.u - (o.x - A.x) * f.tz + (o.z - A.z) * f.tx); }   // loin du parcours : le fil de l'eau
    L.forEach((o, n) => { const no = 1 - .5 * o.ab; M.pos.push(o.x, y, o.z); M.su.push(S[n], U[n]); M.bord.push(o.bord); M.ec.push(1, 1); M.pente.push(0); M.voie.push(0); M.flot.push(pr ? o.flot : .4, 0, o.calme); M.abri.push(o.ab > .6 ? 1 : 0); base.forEach((c, m) => M.C[m].push(c[0] * no, c[1] * no, c[2] * no)); M.luit.push(0); }); };
  const i0 = new Set(); for (const v of Z.eaux) for (let n = 0; n < v.n; n += 2) { const r = Math.ceil((v.H[n] + 8) / PAS), ci = Math.round((v.P[n][0] - Z.xa) / PAS), cj = Math.round((v.P[n][1] - Z.za) / PAS); for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) i0.add((ci + a) * 65536 + cj + b); }
  for (const c of i0) { const j = c % 65536, i = (c - j) / 65536; if (i < 0 || j < 0) continue; const a = sommet(i, j), b = sommet(i + 1, j), d = sommet(i + 1, j + 1), e = sommet(i, j + 1); tri([a, b, d]); tri([a, d, e]); }
  for (const M of lots.values()) { const g = new THREE.BufferGeometry(), at = (k, l, t) => g.setAttribute(k, new THREE.Float32BufferAttribute(l, t)); at("position", M.pos, 3); at("aSU", M.su, 2); at("aBord", M.bord, 1); at("aEc", M.ec, 2); at("aPente", M.pente, 1); at("aVoie", M.voie, 1); if (EFFETS.eau) at("aFlot", M.flot, 3); if (ABRI_PISTE) at("aAbri", M.abri, 1);
    ["aC1", "aC2", "aCl", "aRe", "aEcu"].forEach((k, n) => at(k, M.C[n], 3)); at("aLuit", M.luit, 1); const m = new THREE.Mesh(g, MAT_EAUX); m.name = "eau"; scene.add(m); }
}
