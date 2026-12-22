const ZONE_TROTTOIR = "{ float l = vb(p / 8. + 2.), m = vb(p / 1.9 + 5.), g = h21(floor(p * 7.)); c = mix(vec3(.815, .796, .755), vec3(.785, .765, .722), step(.56, l)) * (.972 + .056 * m) * (1. + (.075 * g - .037) * pres); if (h21(floor(p * 3.5) + 7.) > .955) c *= mix(1., .935, pres); }";
const MAT_ZONE = new THREE.ShaderMaterial({uniforms: Object.assign({uSoleil: {value: SOLEIL}}, COMMUNS, null, BRUIT_PLAN_U), vertexShader: PLAN_VS, fragmentShader: planFS(ZONE_TROTTOIR, "vU * vec2(1.5, 1.9)", "clamp(1. + .9 * (dot(vN, uSoleil) - uSoleil.y), .8, 1.14)"), side: THREE.DoubleSide, extensions: {derivatives: true}});
const MAT_ZONE_PEINT = MAT_ZONE ? Object.assign(MAT_ZONE.clone(), {uniforms: MAT_ZONE.uniforms, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6}) : null;

async function ouvrirCacheZone(type) {
  let cle = await cleSolZone();
  if (type === "terrain") {
    const donnees = JSON.stringify([cle, LIEUX]);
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
    if (octets > 100663296) return;
    tx = cache.db.transaction("zone", "readwrite");
    const depot = tx.objectStore("zone");
    const lecture = depot.get("index-parcours");
    lecture.onsuccess = () => {
      try {
        const index = Array.isArray(lecture.result) ? lecture.result.filter(e => e.cle !== cache.cle) : [];
        if (!Array.isArray(lecture.result)) depot.clear(); // migration du cache à un seul parcours
        index.push({cle: cache.cle, octets});
        let total = index.reduce((somme, e) => somme + e.octets, 0);
        while (index.length > 3 || total > 100663296) {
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

let NIVEAU_CUIT = null;
function prechargerSolLivre() {
  if (((((NIVEAU_CUIT || typeof VERSION_MAILLES === "undefined"))) || !LEGER)
    || !SOLS_INCLUS.includes(NIVEAU.id) || typeof DecompressionStream === "undefined") return;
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
    if (cuit.trames) cuit.reprises = ZONE.reprendreTrames(cuit.trames);
    cuit.octets = n; cuit.ms = Math.round(performance.now() - t0);
    return cuit;
  })().catch(() => null).finally(() => clearInterval(veille));
  NIVEAU_CUIT = {controle, promesse};
}
async function niveauCuit() { return NIVEAU_CUIT ? NIVEAU_CUIT.promesse : null; }

async function construireZone(cede) {
  const Z = PLAN.zone; let tc = performance.now(); const tVille = tc;
  { const g = remplirZonePas(); let r; do { r = g.next(); if (!r.done && cede && performance.now() - tc > TRANCHE) { await cede(); tc = performance.now(); } } while (!r.done); }
  minuter("ville", tVille); { const t18 = performance.now(); sortie18(Z); minuter("sortie18", t18); } const tSol = performance.now();
  const EAUX = Z.eaux.length > 0;
  const rapide = Z.velo && LEGER && typeof VERSION_MAILLES !== "undefined" && true && true;
  const cuit = await niveauCuit(), livre = cuit && cuit.sol;
  const cache = rapide && !livre ? await lireCacheZone() : null;
  let parties = livre || (cache && cache.contenu);
  if (parties) minuter(livre ? "sol.livre" : "sol.cache", tSol);
  else { parties = paquetsSolZone(await calculerSolZone(cede), true); minuter("sol.calcul", tSol); }
  const tPose = performance.now();
  const matieres = [MAT_ZONE, MAT_ZONE_PEINT, MAT_MONDE];
  const depart = departProgressif() ? at(S.s) : null;
  function poserMaille({nom, mat, distance, attributs, index}, differe) {
      const g = new THREE.BufferGeometry();
      for (const [cle, taille, valeurs] of attributs) g.setAttribute(cle, new THREE.BufferAttribute(valeurs, taille));
      if (index) g.setIndex(new THREE.BufferAttribute(index, 1));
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
  if (EAUX) { construireEaux(Z); }
  poser(parties[1]);
  if (cache) {
    if (cache.contenu) cache.db.close(); else garderCacheZone(cache, parties);
  }
  minuter("sol.pose", tPose); const tPlantes = performance.now();
  if (Z.velo) { vegetationBD(Z); }   /* (10/12) les plantes en images plates ; ?touffes=3d : celles de l'essai 6 */   /* PARAMS et non MONDE_BD : decor.js n'est pas encore lu */
  minuter("plantes", tPlantes);
}

function planchePlantes(V) {
  const debutPlanche=performance.now(); const W = 512, H = 256, C = 128, cv = document.createElement("canvas"); cv.width = W; cv.height = H; const g = cv.getContext("2d",{willReadFrequently:true}), rgb = c => `rgb(${c.map(v => Math.round(v * 255)).join(",")})`;
  let a = 1; const h = () => { a = (a * 16807) % 2147483647; return a / 2147483647; };
  const brins = (cx, n, larg, haut, fonce, clair, inclin) => { for (let i = 0; i < n; i++) { const u = n > 1 ? i / (n - 1) - .5 : 0, x0 = cx + u * larg * .35, tip = cx + u * larg * inclin + (h() - .5) * 8, ht = haut * (.55 + .45 * (1 - Math.abs(u) * 1.6)) * (.8 + .3 * h()), w = 3.2 + 1.6 * h();
      g.fillStyle = rgb(Math.abs(u) < .18 ? clair : fonce); g.beginPath(); g.moveTo(x0 - w, C - 2); g.quadraticCurveTo(x0 + (tip - x0) * .3, C - 2 - ht * .55, tip, C - 2 - ht); g.quadraticCurveTo(x0 + (tip - x0) * .3 + w * .6, C - 2 - ht * .5, x0 + w, C - 2); g.fill(); } };
  const T = V.touffes, R = V.roseaux, G = V.galets;
  g.save(); brins(64, 9, 120, 70, T.couleur, T.pointe, 1.1); g.restore();
  g.save(); g.translate(C, 0); brins(52, 5, 83, 91, [.31,.41,.24], [.64,.67,.34], .88); g.restore();
  g.save(); g.translate(2 * C, 0); brins(64, 11, 70, 122, R.couleur, R.pointe, .55); g.restore();
  g.save(); g.translate(3 * C, 0); brins(64, 8, 60, 112, R.couleur, R.pointe, .45); g.restore();
  for (const [k, sx] of [[0, 1], [1, .75]]) { g.save(); g.translate(k * C, C); const rx = 54 * sx, ry = 34 * sx, cy = C - 2 - ry;
    g.fillStyle = rgb(G.ombre); g.beginPath(); g.ellipse(64, cy, rx, ry, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = rgb(G.couleur); g.beginPath(); g.ellipse(64 - rx * .12, cy - ry * .22, rx * .82, ry * .7, -.08, 0, Math.PI * 2); g.fill(); g.restore(); }
  for(const k of [2,3]){
    g.save();g.translate(k*C,C);
    brins(64,k===2?9:6,104,k===2?68:52,T.couleur,T.pointe,1.1);
    for(let i=0;i<(k===2?5:3);i++){
      const x=18+h()*92, y=19+h()*55;
      g.strokeStyle="#657737";g.lineWidth=2;g.beginPath();g.moveTo(64+(x-64)*.67,126);g.lineTo(x,y);g.stroke();
      g.fillStyle=k===2?"#FFE397":"#FFF5D9";
      g.beginPath();g.ellipse(x,y,5+h()*4,3+h()*3,h()-.5,0,Math.PI*2);g.fill();
      g.fillStyle=k===2?"#CC8034":"#E3B44E";g.fillRect(x-2,y,4,3);
    }
    g.restore();
  }
  minuter("atlas.dessin",debutPlanche);const lecture=performance.now();const d = g.getImageData(0, 0, W, H).data, fond = [T.couleur, T.couleur, R.couleur, R.couleur, G.ombre, G.ombre];
  minuter("atlas.lecture",lecture);for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 4; if (d[i + 3] < 250) { const f = fond[Math.min(5, Math.floor(y / C) * 4 + Math.floor(x / C))]; d[i] = f[0] * 255; d[i + 1] = f[1] * 255; d[i + 2] = f[2] * 255; } }
  const tx = new THREE.DataTexture(new Uint8Array(d.buffer.slice(0)), W, H, THREE.RGBAFormat); tx.generateMipmaps = true; tx.minFilter = THREE.LinearMipmapLinearFilter; tx.magFilter = THREE.LinearFilter; tx.needsUpdate = true; return tx; }
function vegetationBD(Z) { const debutV=performance.now();
  const presPuys=true, tailleLot=presPuys?64:40;
  const V = styleMonde().vegetation; if (!V) return; const lots = new Map(), hh = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
  const lot = (x, z) => { const c = Math.floor(x / tailleLot) + "," + Math.floor(z / tailleLot); if (!lots.has(c)) lots.set(c, {p: [], c: [], s: [], i: [], n: 0}); return lots.get(c); };
  const poser = (x, z, y, cell, w, ht) => { if (Z.exclu18 && Z.exclu18(x, z)) return; if (Z.champs(x, z).o < 1.5) return;
    if(Z.accesPres)for(const p of Z.accesPres){
      const dx=x-p.x,dz=z-p.z;
      if(Math.abs(dx)>16||Math.abs(dz)>16)continue;
      const c=Math.cos(p.lacet),s=Math.sin(p.lacet),u=dx*c-dz*s,t=dx*s+dz*c;
      if(t>=-4.3 && t<=11 && Math.abs(u-.018*Math.max(0,t-2)**2)<1.9)return;
    }   /* jamais sous un pont ni sur son tablier (o : le tablier) */ const L = lot(x, z), b = L.n; for (const [u, v] of [[-.5, 0], [.5, 0], [.5, 1], [-.5, 1]]) { L.p.push(x, y, z); L.c.push(u, v, cell); L.s.push(w, ht); } L.i.push(b, b + 1, b + 2, b, b + 2, b + 3); L.n += 4; };
  const herbeLibre = (x, z) => { const D = Z.champs(x, z); return D.e > .9 && (D.w === undefined || D.w > 1.6) && D.c > .7 && D.f > 1.1; };
  const pasDe = (q, v) => { if (typeof q.pas === "number") return q.pas; return q.pas[v.sol === "chaussee" ? v.genre || "principale" : "chemin"] || 0; };

  for (const v of Z.voies) { if (!v.L) continue; const pas = pasDe(V.touffes, v); if (!pas) continue;
    for (let s = 1; s < v.L - 1; s += 1) for (const sg of [-1, 1]) { const nappe=presPuys && hh(Math.floor(s/13),sg*7+v.k)>.54;
      if (hh(s * .37 + v.k * 13.1, sg * 7.7) > (presPuys ? nappe ? .85 : .22 : 1 / pas)) continue;
      const loin = hh(s, v.k + sg * 3) < .25, d0 = (v.l || 3) / 2 + (loin ? 3 + 9 * hh(s + 2, v.k) : .4); let P = null;
      for (let e = 0; e < 2.4; e += .3) { const q = Z.enVoie(v, s, sg * (d0 + e)); if (q && herbeLibre(q.x, q.z)) { P = q; break; } } if (!P) continue;
      const k=hh(P.x,P.z)<.5?0:1,t=.22+.4*hh(P.z,P.x);
      if(nappe) for(let j=0;j<2;j++){
        const x=P.x+hh(s,j)*2-1,z=P.z+hh(j,s)*2-1;
        if(herbeLibre(x,z)) poser(x,z,Z.sol(x,z)-.045,j===0&&hh(s,sg)<.47?6+k:k,t*(1.12+.86*hh(z,x)),t*(.68+.62*hh(x,z)));
      }
      poser(P.x, P.z, Z.sol(P.x, P.z) - .03, k, t * 1.6, t); } }
  for (const v of Z.eaux) for (let s = 0; s < v.L; s += 1) for (const sg of [-1, 1]) { const r = hh(s * .53 + 3, sg * 5.1), c = Z.enEau(v, s);
    if (V.roseaux.pas && r < 1 / V.roseaux.pas) { const u = sg * (c.h + .15 + hh(s, sg) * .5), P = Z.enEau(v, s, u), y = Z.sol(P.x, P.z) - .05, t = 1.2 + .6 * hh(P.z, s); poser(P.x, P.z, y, 2 + (hh(s, 3) < .5 ? 0 : 1), t * .75, t); }
    else if (V.galets.pas && r > 1 - 1 / V.galets.pas) { const n = 3 + Math.floor(hh(s, 9) * 3); for (let i = 0; i < n; i++) { const u = sg * (c.h + .2 + hh(s + i, sg) * .9), P = Z.enEau(v, s + i * .42, u), y = Z.sol(P.x, P.z) - .04, t = .14 + .14 * hh(i, s); poser(P.x, P.z, y, 4 + (hh(i, s + 1) < .5 ? 0 : 1), t * 2.2, t * 1.1); } } }
  minuter("atlas.positions",debutV);const mat = new THREE.ShaderMaterial({uniforms: {uT: {value: planchePlantes(V)}}, side: THREE.DoubleSide,
    vertexShader: "attribute vec3 aC; attribute vec2 aS; varying vec2 vUv; void main() { vec3 r = normalize(vec3(viewMatrix[0][0], 0., viewMatrix[2][0])); vec3 p = position + r * aC.x * aS.x + vec3(0., aC.y * aS.y, 0.); float c = aC.z, k = floor(c / 4.); vUv = vec2((mod(c, 4.) + aC.x + .5) / 4., (k + 1. - aC.y) / 2.); gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(p, 1.); }",
    fragmentShader: "precision mediump float; uniform sampler2D uT; varying vec2 vUv; void main() { vec4 t = texture2D(uT, vUv); if (t.a < .5) discard; gl_FragColor = vec4(t.rgb, 1.); }"});
  for (const L of lots.values()) { if (!L.n) continue; const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(L.p, 3)); g.setAttribute("aC", new THREE.Float32BufferAttribute(L.c, 3)); g.setAttribute("aS", new THREE.Float32BufferAttribute(L.s, 2)); g.setIndex(L.i);
    const m = new THREE.Mesh(g, mat); m.name = "touffes"; m.frustumCulled = false; voirLoin(m, 0, 110); scene.add(m); }
}


function construireEaux(Z) {
  for (const v of Z.eaux) { const y = v.y, rive = (s, sg, h) => { let e = 0; while (e < 5) { const q = Z.enEau(v, s, sg * (h + e)); if (Z.sol(q.x, q.z) > y + .01) break; e += .25; } return e; };
    let a0 = 0; const n = Math.ceil(v.L / 3), G = Array.from({length: n + 1}, (_, i) => { const s = v.L * i / n, c = Z.enEau(v, s); return {s, c, g: c.h + rive(s, -1, c.h), d: c.h + rive(s, 1, c.h)}; });
    for (; a0 < n; a0 += 20) { const pos = [], su = [], bord = [], ec = [], pente = [], voie = [], flot = [], abri = [], ind = []; let m = 0;
      for (let i = a0; i <= Math.min(n, a0 + 20); i++, m++) { const {s, c, g, d} = G[i];
        for (const [u, b] of [[-g - .9, -.9], [-g, 0], [-g + 1.2, 1.2], [-g + 4, 4], [0, Math.min(g, d)], [d - 4, 4], [d - 1.2, 1.2], [d, 0], [d + .9, -.9]]) { pos.push(c.x - c.tz * u, y, c.z + c.tx * u); su.push(s, u); bord.push(b); ec.push(1, 1); pente.push(0); voie.push(99); flot.push(.75, 0, 0); abri.push(0); } }
      for (let i = 0; i + 1 < m; i++) for (let j = 0; j < 8; j++) { const a = i * 9 + j, b = a + 9; ind.push(a, a + 1, b, a + 1, b + 1, b); }
      const o = new THREE.BufferGeometry(), at3 = (k, l, t) => o.setAttribute(k, new THREE.Float32BufferAttribute(l, t)); at3("position", pos, 3); at3("aSU", su, 2); at3("aBord", bord, 1); at3("aEc", ec, 2); at3("aPente", pente, 1); at3("aVoie", voie, 1); at3("aFlot", flot, 3);  o.setIndex(ind);
      const e = new THREE.Mesh(o, MAT_EAU); e.name = "eau"; scene.add(e); }
    for (const [s, sg] of [[0, -1], [v.L, 1]]) { const c = Z.enEau(v, s), r = c.h + 2, pos = [c.x, y, c.z], su = [s, 0], bord = [r], ec = [1, 1], pente = [0], voie = [99], flot = [0, 0, 1], abri = [0], ind = []; for (let k = 0; k <= 14; k++) { const a = -Math.PI / 2 + Math.PI * k / 14, u = Math.sin(a) * r, w = Math.cos(a) * r * sg; pos.push(c.x + c.tx * w - c.tz * u, y, c.z + c.tz * w + c.tx * u); su.push(s + w, u); bord.push(1); ec.push(1, 1); pente.push(0); voie.push(99); flot.push(0, 0, 1); abri.push(0); if (k) ind.push(0, k, k + 1); }
      const o = new THREE.BufferGeometry(), at3 = (k, l, t) => o.setAttribute(k, new THREE.Float32BufferAttribute(l, t)); at3("position", pos, 3); at3("aSU", su, 2); at3("aBord", bord, 1); at3("aEc", ec, 2); at3("aPente", pente, 1); at3("aVoie", voie, 1); at3("aFlot", flot, 3);  o.setIndex(ind); const e = new THREE.Mesh(o, MAT_EAU); e.name = "eau"; scene.add(e); } }
}

