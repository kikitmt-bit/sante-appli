/* (12/12, Bulle lot 5) la clé du sol et du niveau cuit : la recette du moteur, le circuit, sa région, ses lieux, et toutes les options de l'adresse qui
   peuvent changer le monde (?talus=0, ?nu…). Celles qui ne touchent qu'au jeu, au réseau ou à la mesure n'y sont pas : le vélo de Kiki ouvre la page
   avec ?cable=1&menu_perso=1, le PC la prépare sans (outils/preparer_sols.cjs). Une option oubliée ici : le fichier n'est pas trouvé et le vélo calcule. */
const OPTIONS_SANS_MONDE = ["cable", "faux_cable", "faux_trainer", "faux_pente", "test_velo", "menu_perso", "leger", "ips", "veille", "perf", "s", "fige", "auto",
  "banc", "essais", "eco", "lut", "nettete", "net", "compact", "ordre", "delai_velo", "coureur", "tenue", "habits", "velo", "son", "aa", "regard", "cuit_niveau",
  "diag", "traits", "vibre", "son_velo", "vitesse_essai", "gl_alpha", "gl_desync", "os_paresseux", "hud_ms", "rendu_tot", "hud_entre", "hud_grouper"];   /* (Bulle, lot 4) le banc du coût fixe (jeu/diag.js) et les réglages du lot 3 ne changent pas le monde */
async function cleSolZone() {
  const options = [...PARAMS.entries()].filter(([k]) => !OPTIONS_SANS_MONDE.includes(k)).sort((a, b) => a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : a[1] < b[1] ? -1 : 1);
  const recette = JSON.stringify(["cuit2", VERSION_MAILLES, NIVEAU, BIOME, typeof LIEUX !== "undefined" ? LIEUX : null, LEGER, SOLS.herbe.c, options].concat(MONDE_BD ? ["bd", styleMonde()] : []));
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(recette));
  return Array.from(new Uint8Array(hash), n => n.toString(16).padStart(2, "0")).join("");
}

async function calculerSolZone(cede) {
  const P = PLAN, Z = P.zone, D = Z.D, V = Z.voies; let tc = performance.now();
  const longue = !!NIVEAU.sorte, EAUX = Z.eaux.length > 0, lots = [new Map(), new Map(), new Map(), new Map()], morceau = (q, x, z) => { const M = lots[q], k = Math.floor(x / 64) + "," + Math.floor(z / 64); if (!M.has(k)) M.set(k, {p: [], n: [], t: [], u: []}); return M.get(k); };
  // (1/12) la pente d'un point (4 mesures du sol) gardée au point exact (même x, même z) : un point de la trame sert à plusieurs triangles
  const normale0 = (x, z) => Z.rame && Math.abs(Z.rampeEn(x, z)) < 1.3 ? [0, 1, 0] : nrm([(Z.sol(x - .7, z) - Z.sol(x + .7, z)) / 1.4, 1, (Z.sol(x, z - .7) - Z.sol(x, z + .7)) / 1.4]), NM = new Map(), NX0 = new Map(), normale = !EAUX ? (x, z) => { let m = NX0.get(x); if (!m) NX0.set(x, m = new Map()); let n = m.get(z); if (!n) m.set(z, n = normale0(x, z)); return n; } : (x, z) => { const k = Math.round((x - Z.xa) * 64) * 1048576 + Math.round((z - Z.za) * 64); let n = NM.get(k); if (!n) NM.set(k, n = normale0(x, z)); return n; };   // (lot 2b) au bord de l'eau, une normale demande quatre hauteurs : chaque sommet n'est calculé qu'une fois
  const CH0 = new Map(), chaussee = (x, z) => { let m = CH0.get(x); if (!m) CH0.set(x, m = new Map()); let y = m.get(z); if (y === undefined) m.set(z, y = chaussee0(x, z)); return y; };   // (1/12) gardée au point exact : un point sert à plusieurs triangles
  const chaussee0 = (x, z) => { Z.champs(x, z); if (Z.velo) { const cr = Z.creux(x, z); return Z.sol(x, z) - cr; } const k = D.k; return Z.sol(x, z) - (k < 0 ? P.MARCHE : P.MARCHE * (1 - P.surPlat(k, Z.place(k, x, z).s))); };   // la hauteur de la chaussée (plus bas que le trottoir, sauf sur un plateau)
  const tri = (a, b, c, t, N, U, q = 0) => { const M = morceau(q, (a[0] + b[0] + c[0]) / 3, (a[2] + b[2] + c[2]) / 3); [a, b, c].forEach((v, k) => { const n = N || normale(v[0], v[2]); M.p.push(v[0], v[1], v[2]); M.n.push(n[0], n[1], n[2]); M.t.push(t); M.u.push(U ? U[k][0] : 0, U ? U[k][1] : 0); }); };
  // l'herbe, avec la matière du monde (les deux tons en taches), par carrés
  const CH = longue ? 64 : 96, HB = new Map(), forme = (x, z) => { const k = Math.floor(x / CH) + "," + Math.floor(z / CH); if (!HB.has(k)) HB.set(k, new Forme()); return HB.get(k); }, tons = SOLS.herbe.c, TON_AIRE = {foret: ["#5E9C46", "#7C8E4A"], clairiere: ["#8ED65E", "#80C852"], pre: ["#A2D868", "#94CC5C"], ble: ["#DCC268", "#CDB058"], tournesols: ["#8DB44C", "#A08A54"], lavande: ["#A8A070", "#8FA060"], vignes: ["#B49A66", "#9CAE5E"], lande: ["#8EAE58", "#A4907C"]}, tonsAire = Object.fromEntries(Object.entries(TON_AIRE).map(([k, l]) => [k, l.map(hex)]));
  // l'aire d'un point, gardée au mètre près (des centaines de milliers de sommets la demandent)
  const ANX = Math.ceil(Z.xb - Z.xa) + 3, ANZ = Math.ceil(Z.zb - Z.za) + 3, AG = Z.aires.length ? new Int8Array(ANX * ANZ).fill(-1) : null, GENRES = [null].concat(Z.aires.map(a => a.culture || a.genre));
  const genreEn = (x, z) => { if (!AG) return null; const i = clamp(Math.round(x - Z.xa), 0, ANX - 1), j = clamp(Math.round(z - Z.za), 0, ANZ - 1), k = j * ANX + i; if (AG[k] < 0) { const a = Z.aireEn(Z.xa + i, Z.za + j, 4); AG[k] = a ? Z.aires.indexOf(a) + 1 : 0; } return GENRES[AG[k]]; };
  const BD_AIRE = MONDE_BD ? Object.assign({herbe: [styleMonde().pre.couleurs[0]]}, styleMonde().aires) : {};   // (10/12) les verts de la feuille de style du pays   // (9/12, Kiki : « exactement les images de ChatGPT ») les verts sauge des images   // (?monde=bd) de vrais verts de jeu vidéo (le soleil doré y ajoute du jaune)
  const SBD = typeof SOLEIL !== "undefined" ? [SOLEIL.x, SOLEIL.y, SOLEIL.z] : [.42, .76, .5];
  /* (?monde=bd, d'après les images de ChatGPT) le pré : de grandes parcelles de verts différents (un ton par parcelle nommée, sinon par grandes taches de 50 à 90 m,
     bord net), et les vallons qui se lisent : un versant tourné vers le soleil plus clair et plus jaune, un versant à l'abri plus sombre (n : la normale du triangle) */
  const ton = MONDE_BD ? (x, z, n) => { const g = genreEn(x, z), T = BD_AIRE[g] || BD_AIRE.herbe, a = Z.aireEn ? Z.aireEn(x, z) : null; let h = 0;
      if (a && a.nom) for (const ch of a.nom) h = (h * 31 + ch.charCodeAt(0)) % 9973;
      let c = T[h % T.length]; if (n && false) { const s = n[0] * SBD[0] + n[1] * SBD[1] + n[2] * SBD[2] - SBD[1]; if (s > .018) c = [c[0] * 1.1 + .03, c[1] * 1.08 + .02, c[2] * 1.02]; else if (s < -.018) c = [c[0] * .84, c[1] * .88, c[2] * .9]; } return c; }   // (?monde=bd) un aplat par parcelle, plus de taches
    : (x, z) => { const T = tonsAire[genreEn(x, z)] || tons; return T[(bruit(x / 5.5 + 9, z / 5.5 + 2) > .56 ? 1 : 0) % T.length]; };   // (étape 14) l'herbe d'un pré, le sol d'un bois
  const avecMarches = V.some(v => v.marches), creux = (x, z) => avecMarches && P.enMarches(x, z, -.1) && Math.abs(D.u) < V[D.k].l / 2 + .42 ? .34 : 0;   // (lot 3) l'herbe ne dépasse pas des marches, au pied de leurs murets
  Z.tonHerbe = ton;   // (9/12, étape 3) le vert du pré, pour l'herbe du milieu d'un chemin (cuisson.js)
  const herbe = L => { if (PRE) return herbeBD(L); const F = forme(L[0].x, L[0].z); for (let i = 1; i + 1 < L.length; i++) { const cT = MONDE_BD ? (() => { const cx = (L[0].x + L[i].x + L[i + 1].x) / 3, cz = (L[0].z + L[i].z + L[i + 1].z) / 3; return ton(cx, cz, normale(cx, cz)); })() : null; for (const q of [L[0], L[i], L[i + 1]]) { const n = normale(q.x, q.z), c = cT || ton(q.x, q.z), f = MONDE_BD ? 0 : Z.fosseEn(q.x, q.z); F.v(q.x, Z.sol(q.x, q.z) - creux(q.x, q.z), q.z, n[0], n[1], n[2], f > .02 ? [c[0] * (1 - .2 * f), c[1] * (1 - .13 * f), c[2] * (1 - .2 * f)] : c, 0); } } };   // (?monde=bd) une couleur par triangle : la limite d'une parcelle est nette, jamais fondue   // (9/12, étape 4) l'herbe du fond d'un fossé, un peu plus sombre
  /* (10/12, Pathetico monde : la feuille de style) le pré peint par des règles qui suivent les voies et l'eau, au lieu de taches au hasard. Chaque sommet porte
     quatre mesures : b, la place dans les bandes du pré (la distance au bord de la voie ou de l'eau la plus proche, un peu ondulée) ; o, la distance au
     goudron du côté du fossé d'une petite route (99 ailleurs, et qui s'éloigne en douceur là où le fossé s'interrompt) ; e, la distance à l'eau ; et le
     polygone est coupé net à chaque seuil : des bandes parallèles aux voies, aux bords francs, une couleur par morceau. Tout est cuit au chargement. */
  const ST = MONDE_BD ? styleMonde() : null, PRE = ST && ST.pre, FO = ST && ST.fosse, BE = ST && ST.berge, TL = ST && ST.talus && Z.talusEn ? ST.talus : null;   /* (12/12, Bulle, lot 2) t : le talus raide entre deux lacets (zone.js), sa pente × combien la règle s'y applique */
  const MESB = new Map(), mesure = (x, z) => { const k = Math.round(x * 8) * 1e7 + Math.round(z * 8); let o = MESB.get(k); if (o) return o;
    const em = Z.emEn(x, z), WW = EAUX ? Z.eauEn(x, z) : null, we = WW ? WW.e : 99, eb = WW && BE && we < BE.largeur * 2 ? Math.max(we / BE.largeur, (Z.sol(x, z) - WW.y) / BE.hauteur) : 99, ond = (bruit(x / 37 + 5, z / 37 + 2) - .5) * 2 * (PRE.ondule || 0);
    let fo = 99; if (FO && em < FO.a + 3) { Z.champs(x, z); const k2 = D.k, v = k2 >= 0 ? V[k2] : null;
      if (v && v.sol === "chaussee" && (FO.genres || ["petite"]).includes(v.genre) && we > 6) { Z.place(k2, x, z); const s0 = D.s, u0 = D.u; let cote = FO.cote === "droite" ? 1 : -1;
        { pres(x, z); if (Math.abs(Q.d) < 20) { const A = Z.enVoie(v, Math.max(0, s0 - 1)), B = Z.enVoie(v, Math.min(v.L, s0 + 1)), h = PISTE.H[Q.i]; if ((B.x - A.x) * Math.sin(h) - (B.z - A.z) * Math.cos(h) < 0) cote = -cote; } }   // le côté se lit dans le sens où roule le cycliste (sinon, dans le sens où la voie est dessinée)
        Z.champs(x, z); Z.place(k2, x, z);
        if (u0 * cote > 0) { const pr = Z.proches(); let autre = 99; for (const kk in pr) if (+kk !== k2) autre = Math.min(autre, pr[kk]);   // près d'un carrefour : plus de fossé
          const trou = lisse(FO.trous - .06, FO.trous + .06, bruit(D.s / 19 + k2 * 3.1, k2 * 1.7)), bout = Math.min(lisse(1.5, 0, D.s), lisse(v.L - 1.5, v.L, D.s));
          fo = Z.champs(x, z).r + 3 * Math.max(1 - trou, 1 - lisse(3, 9, autre), bout); } } }   // champs encore : place() et proches() le gardent ; r : la distance au bord de l'accotement (le fossé commence où l'herbe commence)
    let tl = 0; if (TL) { const w = Z.talusEn(x, z); if (w > .02) { const n = normale(x, z); tl = w * Math.sqrt(Math.max(0, 1 - n[1] * n[1])) / Math.max(.2, n[1]); } }
    o = {x, z, b: Math.min(em, we) + ond * lisse(4, 12, Math.min(em, we)), o: fo, e: eb, t: tl}; MESB.set(k, o); return o; };   // e : la berge (moins de 1 : assez près de l'eau et assez bas au-dessus d'elle)
  const coupe = (L, c, val) => { const A = [], B = []; for (let i = 0; i < L.length; i++) { const p = L[i], q = L[(i + 1) % L.length], vp = p[c] - val, vq = q[c] - val; (vp < 0 ? A : B).push(p);
      if (vp < 0 !== vq < 0) { const w = vp / (vp - vq), m = {x: p.x + (q.x - p.x) * w, z: p.z + (q.z - p.z) * w, b: p.b + (q.b - p.b) * w, o: p.o + (q.o - p.o) * w, e: p.e + (q.e - p.e) * w, t: p.t + (q.t - p.t) * w}; m[c] = val; A.push(m); B.push(m); } }
    return [A.length > 2 ? A : null, B.length > 2 ? B : null]; };
  const couleurPre = (P, cx, cz) => {   // la couleur d'un morceau déjà coupé : sa place, lue en son milieu
    const n = P.length, mb = P.reduce((s, q) => s + q.b, 0) / n, mo = P.reduce((s, q) => s + q.o, 0) / n, me = P.reduce((s, q) => s + q.e, 0) / n;
    if (FO && mo > FO.de && mo < FO.a) return FO.couleur;
    if (BE && me < 1) return BE.couleur;
    if (TL && P.reduce((s, q) => s + q.t, 0) / n >= TL.pente) return TL.couleur;
    const g = genreEn(cx, cz); if (g && ST.aires && ST.aires[g]) { const T = ST.aires[g], a = Z.aireEn ? Z.aireEn(cx, cz) : null; let h = 0; if (a && a.nom) for (const ch of a.nom) h = (h * 31 + ch.charCodeAt(0)) % 9973; return T[h % T.length]; }
    const S = PRE.bandes; let i = 0; while (i < S.length && mb >= S[i]) i++; return PRE.couleurs[Math.min(i, PRE.couleurs.length - 1)]; };
  const herbeBD = L0 => { const F = forme(L0[0].x, L0[0].z); let P = [L0.map(q => mesure(q.x, q.z))];
    const seuils = [["b", PRE.bandes]].concat(FO ? [["o", [FO.de, FO.a]]] : []).concat(BE && EAUX ? [["e", [1]]] : []).concat(TL ? [["t", [TL.pente]]] : []);
    for (const [c, vals] of seuils) for (const val of vals) { const R = []; for (const Q of P) { if (Q.every(q => q[c] < val) || Q.every(q => q[c] >= val)) { R.push(Q); continue; } const [a, b] = coupe(Q, c, val); if (a) R.push(a); if (b) R.push(b); } P = R; }
    for (const Q of P) { const cx = Q.reduce((s, q) => s + q.x, 0) / Q.length, cz = Q.reduce((s, q) => s + q.z, 0) / Q.length, col = couleurPre(Q, cx, cz);
      for (let i = 1; i + 1 < Q.length; i++) for (const q of [Q[0], Q[i], Q[i + 1]]) { const nn = normale(q.x, q.z); F.v(q.x, Z.sol(q.x, q.z) - creux(q.x, q.z), q.z, nn[0], nn[1], nn[2], col, 0); } } };
  // couper un polygone convexe là où un champ vaut « val » : [le morceau dessous, le morceau dessus, les deux points de la coupe]
  const CHAMPS = ["x", "z", "f", "t", "p", "a", "c", "y", "b", "g", "w", "o", "m", "r"];
  const couper = (L, c, val) => {
    let dedans = 0, dehors = 0; for (const q of L) if (q[c] < val) dedans++; else dehors++;
    if (!dehors) return [L, null, null]; if (!dedans) return [null, L, null];
    const A = [], B = [], T = [];
    for (let i = 0; i < L.length; i++) { const p = L[i], q = L[(i + 1) % L.length], vp = p[c] - val, vq = q[c] - val; (vp < 0 ? A : B).push(p);
      if (vp < 0 !== vq < 0) { const w = vp / (vp - vq), m = {k: p.k, v: p.v}; for (const k of CHAMPS) m[k] = p[k] + (q[k] - p[k]) * w; m[c] = val; A.push(m); B.push(m); T.push(m); } }
    return [A.length > 2 ? A : null, B.length > 2 ? B : null, T.length === 2 ? T : null]; };
  // les sommets de la trame, gardés (chaque point n'est mesuré qu'une fois) ; i, j : en demi-mètres
  const NX = Math.ceil(Z.xb - Z.xa) + 2, NZ = Math.ceil(Z.zb - Z.za) + 2, memo = new Map(), sommet = (i, j) => { const k = j * NX * 2 + i; let o = memo.get(k); if (!o) { const x = Z.xa + i / 2, z = Z.za + j / 2; Z.champs(x, z); o = {x, z, f: D.f, t: D.t, p: D.p, a: D.a, c: D.ct, r: D.r, y: D.y, b: D.b, w: D.w, o: D.o, m: D.m, k: D.e < 6 ? D.k : -1, v: Z.proches()}; memo.set(k, o); } return o; };
  let kC = -1, kA = -1, kB = -1;   // la voie du petit carré en cours : ses dalles la suivent ; à un coin de rue, il y en a deux (kA, kB) et les dalles se coupent sur la ligne à égale distance des deux
  const bande = q => { const r = Z.place(kC, q.x, q.z); return [r.s, Math.abs(r.u) - V[kC].l / 2]; }, ruelle = q => { const r = Z.place(kC, q.x, q.z); return [r.u, r.s]; }, libre = q => [q.x, q.z], pisteU = q => { const r = Z.place(kC, q.x, q.z); return [r.s, kC >= 0 && V[kC].sol === "cyclable" ? Math.abs(r.u) - V[kC].l / 2 : q.y]; };
  const dur = (L, t, U) => { const pts = L.map(q => [q.x, Z.sol(q.x, q.z) - (t === 6 && kC >= 0 && V[kC].marches && P.enMarches(q.x, q.z, -.2) ? .32 : 0), q.z]), u = U ? L.map(U) : null; for (let i = 1; i + 1 < L.length; i++) tri(pts[0], pts[i], pts[i + 1], t, null, u ? [u[0], u[i], u[i + 1]] : null); };
  const route = L => { const pts = L.map(q => [q.x, chaussee(q.x, q.z), q.z]); let plat = true; if (Z.velo) for (const q of L) { Z.champs(q.x, q.z); if (D.k < 0 || P.rampe(D.k, Z.place(D.k, q.x, q.z).s) < -.02 || EAUX && Z.plats.some(p => p.k === D.k && p.raison === "piste" && D.s > p.s0 - 1 && D.s < p.s1 + 1)) { plat = false; break; } } for (const q of pts) { if (Z.sol(q[0], q[2]) - q[1] > .004) plat = false; } for (let i = 1; i + 1 < L.length; i++) tri(pts[0], pts[i], pts[i + 1], plat ? 9 : 0); };
  const flanc = (T, L) => {   // la face de la bordure, de la chaussée jusqu'au trottoir
    const [A, B] = T, ya = chaussee(A.x, A.z), yb = chaussee(B.x, B.z), ha = Z.sol(A.x, A.z), hb = Z.sol(B.x, B.z); if (ha - ya < .003 && hb - yb < .003) return;
    let nx = B.z - A.z, nz = A.x - B.x; const l = Math.hypot(nx, nz) || 1, m = L.reduce((t, q) => t + (q.x - A.x) * nx + (q.z - A.z) * nz, 0), N = [nx / l * (m < 0 ? -1 : 1), 0, nz / l * (m < 0 ? -1 : 1)];
    const a = [A.x, ya - .03, A.z], b = [B.x, yb - .03, B.z], c = [B.x, hb, B.z], d = [A.x, ha, A.z]; tri(a, b, c, 3, N); tri(a, c, d, 3, N); };
  const bois = (x, z) => genreEn(x, z) === "foret" ? 1 : 0;
  // (étape 15, lot 2) l'eau : le sol s'arrête net à son bord (le mur d'un quai part de cette coupe même), sauf sous le tablier d'un pont
  const bordEau = q => [Z.eauEn(q.x, q.z).s / 1.7, 0], mur = T => { const [A, B] = T, y0 = Z.eauEn((A.x + B.x) / 2, (A.z + B.z) / 2).y, v = Z.eaux[Z.W.k], e = Z.enEau(v, Z.W.s), sg = Z.W.u > 0 ? -1 : 1, sa = Z.eauEn(A.x, A.z).s, sb0 = Z.eauEn(B.x, B.z).s, sb = Z.rame && Math.abs(sb0 - sa) > 3 ? sa + Math.hypot(B.x - A.x, B.z - A.z) : sb0, ya = Z.sol(A.x, A.z), yb = Z.sol(B.x, B.z), N = Z.rame ? normaleRive(Z, (A.x + B.x) / 2, (A.z + B.z) / 2) : nrm([-e.tz * sg, 0, e.tx * sg]); if (Math.max(ya, yb) < y0 - .25) return;
    const a = [A.x, y0 - .7, A.z], b = [B.x, y0 - .7, B.z], c = [B.x, yb, B.z], d = [A.x, ya, A.z], U = [[sa, -.7], [sb, -.7], [sb, yb - y0], [sa, ya - y0]]; tri(a, b, c, 16, N, [U[0], U[1], U[2]], 3); tri(a, c, d, 16, N, [U[0], U[2], U[3]], 3); };
  const carre = L0 => {
    if (!EAUX || L0.every(q => q.w > .6)) return peindre(L0); let dehors = L0, tab = null; if (L0.some(q => q.o < 0)) [tab, dehors] = couper(L0, "o", 0); if (tab) peindre(tab); if (!dehors) return;
    const [, terre, T] = couper(dehors, "w", 0); if (T) mur(T); if (terre) peindre(terre); };
  const peindre = L0 => {   // un triangle de la trame, coupé selon ce qu'il y a dessous
    let reste = L0, r, T;
    if (EAUX && reste.some(q => q.m < 0)) { [r, reste] = couper(reste, "m", 0); if (r) dur(r, 2, bordEau); if (!reste) return; }
    [r, reste, T] = couper(reste, "f", 0); if (r) route(r); if (T) flanc(T, r); if (!reste) return;
    [r, reste] = couper(reste, "t", 0);
    if (r) { let pierre; [pierre, r] = couper(r, "f", .2); if (pierre) dur(pierre, 2, bande);
      if (r && Z.velo) { let cy, bo; [cy, r] = couper(r, "y", 0); if (cy) dur(cy, 12, pisteU); if (r) { [bo, r] = couper(r, "b", 0); if (bo) { let he; [he, bo] = couper(bo, "b", -.16); if (bo) dur(bo, 2, bande); if (he) herbe(he); } } }   // (étape 15) la piste cyclable, la bande plantée et sa bordure
      if (r) dur(r, 1, bande); } if (!reste) return;
    if (EAUX && Z.velo && reste.some(q => q.y < 0)) { [r, reste] = couper(reste, "y", 0); if (r) dur(r, 12, pisteU); if (!reste) return; }   // une piste cyclable à elle seule
    [r, reste] = couper(reste, "p", 0); if (r) dur(r, 6, kC >= 0 && V[kC].sol === "paves" && Z.ecart(kC) < .6 ? ruelle : libre); if (!reste) return;
    [r, reste] = couper(reste, "a", 0); if (r) { let bo; [r, bo] = couper(r, "a", -.18); if (bo) dur(bo, 5); if (r) dur(r, 4); } if (!reste) return;
    herbe(reste);
    [r] = couper(reste, "c", .62); if (r) { const u = r.map(q => [bois(q.x, q.z), q.c]), pts = r.map(q => [q.x, Z.sol(q.x, q.z) + .015, q.z]); for (let i = 1; i + 1 < r.length; i++) { const m = r.reduce((a, q) => [a[0] + q.x / r.length, a[1] + q.z / r.length], [0, 0]); Z.champs(m[0], m[1]); const tt = D.k >= 0 && V[D.k].lt ? 20 : 10; if (tt === 20) for (const w of u) w[0] += 2 * (D.k % 7); for (let i = 1; i + 1 < r.length; i++) tri(pts[0], pts[i], pts[i + 1], tt, null, [u[0], u[i], u[i + 1]], 1); }   /* 20 : ux = l'ombre du bois + 2 × (le numéro du chemin, modulo 7) : sa teinte (cuisson.js) */ }   // (9/12, le monde nu, étape 3) 20 : la terre d'un chemin à lt, fondue dans le pré (cuisson.js)
    if (reste.some(q => q.r < .62)) { [r] = couper(reste, "r", .62); if (r) { const u = r.map(q => { Z.champs(q.x, q.z); return [MONDE_BD ? (D.kr >= 0 && V[D.kr].genre === "principale" && D.ar < D.ct ? 0 : 1) : D.k >= 0 && V[D.k].genre === "petite" ? 1 : 0, q.r]; })   /* (?monde=bd) la route à qui est l'accotement, pas la voie la plus proche (au débouché d'un chemin, elle changeait de couleur) */, pts = r.map(q => [q.x, Z.sol(q.x, q.z) + .012, q.z]); for (let i = 1; i + 1 < r.length; i++) tri(pts[0], pts[i], pts[i + 1], 17, null, [u[0], u[i], u[i + 1]], 1); } } };   // (9/12, le monde nu) l'accotement de gravier d'une route à genre (zone.js), ses touffes d'herbe et son bord effiloché dans le shader   // (étape 14) un chemin de terre : posé sur l'herbe, ses bords s'effilochent dans le shader (aucun trait entre la terre et l'herbe)
  // trois finesses de trame côte à côte : là où deux se touchent, la plus grosse prend les points de la plus fine (un éventail depuis son milieu), donc jamais une fente
  const G = 4, FIN = new Map(), finEn = (a, b) => { const k = b * NX + a; let v = FIN.get(k); if (v === undefined) { Z.champs(Z.xa + a + .5, Z.za + b + .5); v = Math.abs(D.f) < .8 && Z.arrondi() || EAUX && Math.abs(D.w) < 1.2 && Math.abs(D.o) < 1.6 ? 1 : 2; if (v === 2 && Z.rame) { const r = Z.rampeEn(Z.xa + a + .5, Z.za + b + .5); if (r > -.9 && r < 1.5) v = 1; } if (v === 2 && D.f < 0 && D.k >= 0) { const r = P.rampe(D.k, Z.place(D.k, Z.xa + a + .5, Z.za + b + .5).s); if (r > -1.8 && r < .7) v = 1; } FIN.set(k, v); } return v; };
  const BL = new Map(), bloc = (i, j) => { const k = j * NX + i; let v = BL.get(k); if (v === undefined) { const x = Z.xa + i + G / 2, z = Z.za + j + G / 2; if (Z.bord(x, z) > 1) v = 0; else { Z.champs(x, z); v = Math.min(D.t, D.p, D.a, D.c, D.y, EAUX ? Math.max(Math.abs(D.w) - 1.5, 0) : 99) > 4.2 ? 1 : 2; if (v === 1 && Z.rame && Math.abs(Z.rampeEn(x, z)) < 5) v = 2; if (EAUX && D.w < (Z.rame ? -5.6 : -3.2)) { v = 0; if (Z.PORTS.length) for (const [ex, ez] of [[0, 0], [G, 0], [0, G], [G, G], [G / 2, G / 2]]) if (Z.champs(Z.xa + i + ex, Z.za + j + ez).o < 3) v = 2; } } BL.set(k, v); } return v; };   // 0 : hors de la zone · 1 : de l'herbe · 2 : à couper
  const eventail = (c, L, f) => { for (let k = 0; k < L.length; k++) f([c, L[k], L[(k + 1) % L.length]]); };
  for (let j = 0; j + G < NZ; j += G) { if (cede && performance.now() - tc > TRANCHE) { await cede(); tc = performance.now(); }
   for (let i = 0; i + G < NX; i += G) {
    const sorte = bloc(i, j); if (!sorte) continue;
    if (sorte === 1) { const L = [], pt = (a, b) => ({x: Z.xa + i + a, z: Z.za + j + b}); let n = 0;
      for (const [a, b, da, db, vi, vj] of [[0, 0, 1, 0, 0, -G], [G, 0, 0, 1, G, 0], [G, G, -1, 0, 0, G], [0, G, 0, -1, -G, 0]]) { L.push(pt(a, b)); if (bloc(i + vi, j + vj) === 2) { n++; for (let k = 1; k < G; k++) L.push(pt(a + da * k, b + db * k)); } }
      if (n) eventail(pt(G / 2, G / 2), L, herbe); else herbe(L); continue; }
    if (!EAUX || [[0, 0], [G, 0], [G, G], [0, G]].every(([a, b]) => Z.eauEn(Z.xa + i + a, Z.za + j + b).e > .4)) { const sb = EAUX && Z.eauEn(Z.xa + i, Z.za + j).e < 40 ? 1.4 : Z.donnees.relief ? 1.2 : .3, q = [[0, 0], [G, 0], [G, G], [0, G]].map(([a, b]) => [Z.xa + i + a, Z.sol(Z.xa + i + a, Z.za + j + b) - sb, Z.za + j + b]); tri(q[0], q[1], q[2], 8, [0, 1, 0]); tri(q[0], q[2], q[3], 8, [0, 1, 0]); }   // une sous-couche : là où le sol est partagé entre deux rues, un pixel qui manquerait laisse voir du gris, jamais le ciel
    for (let b = j; b < j + G; b++) for (let a = i; a < i + G; a++) {
      const fin = finEn(a, b), deux = L0 => {   // un polygone de la trame : à quelles voies sont ses dalles
        let S = L0; const ks = [...new Set(S.map(q => q.k))].filter(k => k >= 0 && V[k].sol === "chaussee"); kB = -1; kC = (S.find(q => q.k >= 0) || S[0]).k;
        if (ks.length > 1) { kA = ks[0]; kB = ks[1]; S = S.map(q => Object.assign({}, q, {g: (q.v[kA] === undefined ? 14 : q.v[kA]) - (q.v[kB] === undefined ? 14 : q.v[kB])})); }
        Z.champs(S[0].x, S[0].z); if (kB < 0) return carre(S); const [A, B] = couper(S, "g", 0); if (A) { kC = kA; carre(A); } if (B) { kC = kB; carre(B); } };
      if (fin === 1) { for (let jj = 0; jj < 2; jj++) for (let ii = 0; ii < 2; ii++) { const I = a * 2 + ii, J = b * 2 + jj, S = [sommet(I, J), sommet(I + 1, J), sommet(I + 1, J + 1), sommet(I, J + 1)]; deux([S[0], S[1], S[2]]); deux([S[0], S[2], S[3]]); } continue; }
      const I = a * 2, J = b * 2, L = []; let n = 0;
      for (const [x, z, mx, mz, va, vb] of [[0, 0, 1, 0, 0, -1], [2, 0, 2, 1, 1, 0], [2, 2, 1, 2, 0, 1], [0, 2, 0, 1, -1, 0]]) { L.push(sommet(I + x, J + z)); if (finEn(a + va, b + vb) === 1) { n++; L.push(sommet(I + mx, J + mz)); } }
      if (n) eventail(sommet(I + 1, J + 1), L, deux); else { deux([L[0], L[1], L[2]]); deux([L[0], L[2], L[3]]); } } } }
  // la peinture et les petits chemins, posés sur le sol
  const ruban = (L, w, y, t, U, ku = 1) => {   // ku : l'écart en travers, multiplié (les traces d'un chemin plus large que 0,9 m gardent les bornes de leur shader)   // L : une ligne [[x, z], …] ; un ruban large de w, à y(x, z)
    const n = L.length, O = L.map((q, i) => { const a = L[Math.max(0, i - 1)], b = L[Math.min(n - 1, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / d * w / 2, (b[0] - a[0]) / d * w / 2]; }); let s = 0;
    for (let i = 0; i + 1 < n; i++) { const l = Math.hypot(L[i + 1][0] - L[i][0], L[i + 1][1] - L[i][1]), P4 = [[L[i][0] + O[i][0], L[i][1] + O[i][1], s, 0], [L[i][0] - O[i][0], L[i][1] - O[i][1], s, w], [L[i + 1][0] - O[i + 1][0], L[i + 1][1] - O[i + 1][1], s + l, w], [L[i + 1][0] + O[i + 1][0], L[i + 1][1] + O[i + 1][1], s + l, 0]]; s += l; if (ku !== 1) for (const p of P4) p[3] *= ku;
      const q = P4.map(p => [p[0], y(p[0], p[1]), p[1]]), u = P4.map(p => [p[2], p[3]]); tri(q[0], q[1], q[2], t, null, U ? [u[0], u[1], u[2]] : null, 1); tri(q[0], q[2], q[3], t, null, U ? [u[0], u[2], u[3]] : null, 1); } };
  const yPeint = (x, z) => chaussee(x, z) + .012, yChemin = (x, z) => Z.sol(x, z) + .025, droite = (x0, z0, x1, z1, n) => Array.from({length: n + 1}, (_, i) => [lerp(x0, x1, i / n), lerp(z0, z1, i / n)]);
  for (const p of P.passages) { if (!p.velo) continue;   // (étape 15) la piste traverse la rue : sa couleur, et des carrés blancs de chaque côté
    const L = Array.from({length: 13}, (_, i) => { const a = (i / 12 - .5) * 2 * p.l; return [p.x + p.dx * a, p.z + p.dz * a]; }), y = (x, z) => chaussee(x, z) + .008; ruban(L, p.w * 2, y, 13, true);
    for (const sg of [-1, 1]) for (let a = -p.l + .4; a < p.l - .3; a += 1.1) { const ex = -p.dz * sg * (p.w - .12), ez = p.dx * sg * (p.w - .12); ruban([[p.x + p.dx * a + ex, p.z + p.dz * a + ez], [p.x + p.dx * (a + .5) + ex, p.z + p.dz * (a + .5) + ez]], .3, yPeint, 7); } }
  for (const v of V) { if (!v.piste) continue; const u0 = v.l / 2 + v.piste.b + v.piste.l / 2, y = (x, z) => Z.sol(x, z) + .012;   // le vélo peint au sol, de loin en loin
    for (let s0 = 20; s0 < v.L - 10; s0 += 46) for (const sg of [-1, 1]) { let s = s0; const ds = sg > 0 ? 1 : -1, pt = (a, b) => { const q = Z.enVoie(v, s + a * ds, sg * u0 + b * ds); return [q.x, q.z]; }, tient = () => [-3, -1.5, 0, 1.5, 3, 4.5].every(a => [-1.05, 0, 1.05].every(b => P.nature(...pt(a, b)) === "piste"));   // (24/11, Kiki : « un logo débordait sur la route ») il tient en entier sur la piste, loin de son bout : sinon un peu plus loin
      while (s < s0 + 24 && !tient()) s += 1.5; if (!tient()) continue;
      const tr = (L, w = .1) => ruban(L, w, y, 7), rond = (a, b) => Array.from({length: 11}, (_, i) => pt(a + Math.sin(i / 10 * 6.2832) * .62, b + Math.cos(i / 10 * 6.2832) * .36)); tr(rond(0, -.48)); tr(rond(0, .48)); tr([pt(0, -.48), pt(0, 0), pt(1.05, .28), pt(1.05, -.2), pt(0, -.48)]); tr([pt(0, 0), pt(1.05, -.2)]); tr([pt(0, .48), pt(1.35, .25), pt(1.4, .45)]); tr([pt(1.05, -.2), pt(1.3, -.25), pt(1.3, -.42)]); } }
  if (MONDE_BD) {   // (?monde=bd, Kiki : « pas tout à fait droite ») l'herbe du milieu d'un chemin : nette, sans trait, du vert du pré ; elle ondule et change de largeur
    /* (Kiki, 9/12 : « un léger dégradé entre la terre et la bande verte ») quatre lignes : le bord gauche, le cœur, le bord droit ; sur 20 cm de chaque bord, l'herbe se défait en points (ux) */
    const U4 = [[1, 0], [0, 0], [0, 0], [1, 0]], TR = V.filter(v => v.lt && v.traces), offs = (v, s) => { const c = .07 * (2 * bruit(s / 4.3 + v.k * 7, 3) - 1) + .04 * (2 * bruit(s / 1.1 + v.k, 9) - 1), w = .8 + .2 * (2 * bruit(s / 3.1 + v.k * 3, 5) - 1); return [c - w / 2 - .06, c - w / 2 + .06, c + w / 2 - .06, c + w / 2 + .06]; },
      pt3 = (x, z) => [x, Z.sol(x, z) + .03, z], bord = (v, s) => offs(v, s).map(u => { const A = Z.enVoie(v, s, u); return pt3(A.x, A.z); }), bande = (A, B) => { for (let j = 0; j < 3; j++) { tri(A[j], A[j + 1], B[j + 1], 19, null, [U4[j], U4[j + 1], U4[j + 1]], 1); tri(A[j], B[j + 1], B[j], 19, null, [U4[j], U4[j + 1], U4[j]], 1); } };
    /* (10/12, Kiki : « la bande d'herbe s'arrête alors qu'elle devrait prendre le virage et rejoindre celle du deuxième chemin ») le bout d'un chemin à traces qui débouche sur un autre :
       sa bande s'arrête R mètres avant, puis une courbe la mène à la bande de l'autre, R mètres plus loin, du côté où va le parcours (des deux côtés si le parcours n'y passe pas) */
    const R = 5, coupe = new Map(), courbes = [], vu = new Set();
    for (const v of TR) for (const fin of [0, 1]) { const s0 = fin ? v.L : 0, E = Z.enVoie(v, s0);
      for (const w of TR) { if (w === v) continue; const q = Z.surVoieZ(w, E.x, E.z); if (!q || q.d > 1.5) continue; const cle = [v.k, w.k].sort().join("-") + "@" + Math.round(E.x) + "," + Math.round(E.z); if (vu.has(cle)) break; vu.add(cle);
        coupe.set(v.k * 2 + fin, R); const C = [-1, 1].map(sg => q.s + sg * R).filter(s => s > 1 && s < w.L - 1), pres2 = s => { const A = Z.enVoie(w, s); pres(A.x, A.z); return Math.abs(Q.d) < 2.5; }, sur = C.filter(pres2);
        for (const s of (sur.length === 1 ? sur : C)) courbes.push({v, w, sv: fin ? v.L - R : R, dv: fin ? 1 : -1, sw: s, dw: s > q.s ? 1 : -1, J: [E.x, E.z]});
        for (const [fw, sw] of [[0, 0], [1, w.L]]) if (Math.abs(q.s - sw) < 2) coupe.set(w.k * 2 + fw, R);   // deux chemins bout à bout : l'autre bande s'arrête aussi
        break; } }
    for (const v of TR) { let av = null; const a = coupe.get(v.k * 2) || 1, b = v.L - (coupe.get(v.k * 2 + 1) || 1);
      for (let s = a; s <= b + 1e-6; s += Math.min(.5, Math.max(.01, b - s)) || .5) { const q = Z.enVoie(v, s); if (Z.champs(q.x, q.z).f < 3.2) { av = null; if (s >= b) break; continue; } const n = bord(v, s); if (av) bande(av, n); av = n; if (s >= b) break; } }
    for (const c of courbes) { const A = Z.enVoie(c.v, c.sv), B = Z.enVoie(c.w, c.sw), N0 = Z.enVoie(c.v, c.sv, 1), N1 = Z.enVoie(c.w, c.sw, 1);
      const P = t => { const m = 1 - t; return [m * m * A.x + 2 * m * t * c.J[0] + t * t * B.x, m * m * A.z + 2 * m * t * c.J[1] + t * t * B.z]; }, T = t => { const a = P(Math.max(0, t - .01)), b = P(Math.min(1, t + .01)), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
      const sgN = (T0, Px, Nx) => Math.sign(T0[0] * (Nx.z - Px.z) - T0[1] * (Nx.x - Px.x)) || 1, sg = sgN(T(0).map(x => x * c.dv), A, N0);   // de quel côté du sens de la voie est u > 0
      const u0 = offs(c.v, c.sv).map(u => u * c.dv).sort((a, b) => a - b), sgW = sgN(T(1).map(x => x * c.dw), B, N1) * sg, u1 = offs(c.w, c.sw).map(u => u * c.dw * sgW).sort((a, b) => a - b);
      /* (10/12, Kiki : « un tout petit peu plus importante à l'intersection, et que de l'herbe au milieu ») la bande s'élargit de moitié au milieu du virage,
         et le coin entre la courbe et le croisement des deux chemins (un petit triangle de terre) est tout en herbe */
      const J3 = pt3(c.J[0], c.J[1]), cc = []; let av = null; for (let k = 0; k <= 16; k++) { const t = k / 16, p = P(t), d = T(t), N = sg > 0 ? [-d[1], d[0]] : [d[1], -d[0]], g = 1 + .5 * Math.sin(Math.PI * t), n = u0.map((u, j) => { const e = (u + (u1[j] - u) * t) * g; return pt3(p[0] + N[0] * e, p[1] + N[1] * e); }); if (av) bande(av, n); av = n; cc.push(pt3(p[0], p[1])); }
      for (let k = 0; k + 1 < cc.length; k++) { tri(J3, cc[k], cc[k + 1], 19, null, [[0, 0], [0, 0], [0, 0]], 1); tri(J3, cc[k + 1], cc[k], 19, null, [[0, 0], [0, 0], [0, 0]], 1); } } }
  for (const v of V) if (v.traces && !(MONDE_BD && v.lt)) { const L = []; for (let s = 1; s < v.L - 1; s += 1) { const q = Z.enVoie(v, s); if (Z.champs(q.x, q.z).f > 1.2) L.push([q.x, q.z]); } { const w = typeof v.traces === "number" ? v.traces : .9; for (let i = 0; i + 1 < L.length; i += 24) ruban(L.slice(i, i + 25), w, (x, z) => Z.sol(x, z) + .03, v.lt ? 19 : 14, true, .9 / w); } }   // l'herbe au milieu d'un chemin carrossable
  for (const p of P.passages) { if (p.coin || p.velo) continue; const L = 2 * (p.l - (p.route ? .7 : 0)), n = Math.max(3, Math.round(L)); for (let k = 0; k < n; k++) { const a = -L / 2 + (k + .5) * L / n, cx = p.x + p.dx * a, cz = p.z + p.dz * a, w = p.w - .1, e = Z.enVoie(V[p.k], p.s), l = L / n / 4;
    // (24/11, Kiki : « le passage piéton déborde sur le trottoir ») chaque bande est parallèle à sa rue, même si l'on traverse de biais, et s'arrête avant la bordure
    const libre = u => { for (const v of [-l, l]) { Z.champs(cx + e.tx * u - e.tz * v, cz + e.tz * u + e.tx * v); if (D.f > -.1) return false; } return true; }; let u0 = -w, u1 = w; while (u0 < u1 && !libre(u0)) u0 += .05; while (u1 > u0 && !libre(u1)) u1 -= .05; if (u1 - u0 < .5) continue;
    ruban(droite(cx + e.tx * u0, cz + e.tz * u0, cx + e.tx * u1, cz + e.tz * u1, 3), 2 * l, yPeint, 7); } }
  for (const v of V) { if (v.sol !== "chaussee") continue;
    if (v.l >= (Z.velo ? 5.8 : 6.6) && (v.t || v.genre === "principale")) for (let s = 2; s < v.L - 4; s += 6) { if (P.rampe(v.k, s) > -2.5 || P.rampe(v.k, s + 3) > -2.5 || Z.velo && (Z.noeuds.some(n => !n.bout && n.v.some(q => q.k === v.k && Math.abs(q.s - s - 1.5) < 10.5 + n.v.reduce((m, w) => w.k === v.k ? m : Math.max(m, V[w.k].l / 2), 0) && (!MONDE_BD || v.genre !== "principale" || q.s < 1.5 || q.s > v.L - 1.5 || n.v.some(w => w.k !== v.k && V[w.k].genre === "principale" && w.s > 1.5 && w.s < V[w.k].L - 1.5)))) || (Z.donnees.vides || []).some(w => w.travaux && w.v === v.id && s > w.s0 && s < w.s1))) continue; ruban(Array.from({length: 5}, (_, i) => { const q = Z.enVoie(v, s + i * .75); return [q.x, q.z]; }), .14, yPeint, 7); }   // (?monde=bd, 10/12, Kiki : « la route principale reste une route principale ») sa ligne pointillée ne s'arrête pas quand une petite route ou un chemin en part : seulement si elle finit là, ou qu'une autre principale la traverse
    for (const p of P.plateaux) { if (p.k !== v.k || p.raison === "travaux" || p.raison === "piste") continue; for (const [s, dir] of [[p.s0, -1], [p.s1, 1]]) { if (s < 4 || s > v.L - 4) continue; const m = Z.enVoie(v, s + dir * .5); Z.champs(m.x, m.z); if (D.k !== v.k) continue;   // les dents de requin, sur chaque rampe
      for (let k = 0; k < 3; k++) { const u = v.l * ((k + .5) / 3 - .5), w = Math.min(.5, v.l / 9), A = Z.enVoie(v, s + dir * P.RAMPE * .9, u - w), B = Z.enVoie(v, s + dir * P.RAMPE * .9, u + w), C = Z.enVoie(v, s + dir * .12, u); tri([A.x, yPeint(A.x, A.z), A.z], [B.x, yPeint(B.x, B.z), B.z], [C.x, yPeint(C.x, C.z), C.z], 7, null, null, 1); } } } }
  /* (9/12, le monde nu, étape 2) les plaques de goudron reprises : nombreuses sur une petite route, rares sur la principale ; trois sortes (un carré rapiécé,
     une longue bande au bord, une tranchée en travers), chacune de taille, de place, de forme et de ton tirés au sort : jamais deux pareilles, jamais à intervalle fixe */
  for (const v of V) { if (v.sol !== "chaussee" || !v.genre || v.t) continue; const R = hasard(9137 + v.k * 31), tire = (a, b) => a + (b - a) * R(), petite = v.genre === "petite", demiL = v.l / 2 - (petite ? .5 : .3);
    const PAS = ST && ST.reprises.pas ? ST.reprises.pas[v.genre] || [25, 70] : petite ? [3, 16] : [25, 70];   // (10/12) l'écart d'une plaque à la suivante : la feuille de style du pays
    for (let s = tire(2, PAS[0] + 10); s < v.L - 3; s += tire(PAS[0], PAS[1])) { if (Z.noeuds.some(n => n.v.some(q => q.k === v.k && Math.abs(q.s - s) < 7))) continue;
      const g = R(), sorte = g < .6 ? 0 : g < .85 ? 1 : 2; let L, W, u;
      if (sorte === 0) { L = tire(.7, 3.6); W = tire(.5, Math.min(2.2, demiL)); u = tire(-demiL + W / 2, demiL - W / 2); }
      else if (sorte === 1) { L = tire(4, 13); W = tire(.35, .8); u = (R() < .5 ? -1 : 1) * (demiL - W / 2 - tire(0, .25)); }
      else { L = tire(.45, 1.1); W = demiL * 2 * tire(.55, 1); u = tire(-demiL + W / 2, demiL - W / 2); }
      if (s + L / 2 > v.L - 2) break; const ton = R(), j = () => tire(-.22, .22) * Math.min(1, W);
      const F = [[-L / 2, -W / 2 + j()], [tire(-.2, .2) * L, -W / 2 + j()], [L / 2, -W / 2 + j()], [L / 2 + j(), W / 2], [tire(-.2, .2) * L, W / 2 + j()], [-L / 2 + j(), W / 2]];
      const pts = F.map(([a, b]) => { const q = Z.enVoie(v, s + a, u + b); return [q.x, yPeint(q.x, q.z), q.z]; }), c = Z.enVoie(v, s, u), C = [c.x, yPeint(c.x, c.z), c.z], U = [ton, 0];
      for (let i = 0; i < 6; i++) tri(C, pts[i], pts[(i + 1) % 6], 18, null, [U, U, U], 1); } }
  /* (9/12, Pathetico monde : le monde nu, étape 5) au ras de l'eau, une bande de terre mouillée par-dessus l'herbe de la berge : chaque case d'un mètre qui
     touche la ligne de l'eau ; aU.y = la hauteur au-dessus de l'eau, le shader coupe la bande net et ondulée (cuisson.js, type 21). Seulement avec "relief". */
  if (EAUX && Z.donnees.relief && !(typeof PARAMS !== "undefined" && PARAMS.get("boue") === "0")) for (let bz = Z.za; bz < Z.zb; bz += 4) for (let bx = Z.xa; bx < Z.xb; bx += 4) { const w = Z.eauEn(bx + 2, bz + 2); if (w.e > 9 || w.e < -9) continue; const wy = w.y;
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const C = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([a, b]) => { const x = bx + i + a, z = bz + j + b, y = Z.sol(x, z); return [x, y + .01, z, y - wy]; });
      const hb = Math.min(...C.map(c => c[3])), hh = Math.max(...C.map(c => c[3])); if (hh < -.05 || hb > .45) continue; Z.champs(bx + i + .5, bz + j + .5); if (Math.min(D.f, D.c, D.r, D.t) < 1.5) continue;
      const U = C.map(c => [0, c[3]]), Pq = C.map(c => [c[0], c[1], c[2]]); tri(Pq[0], Pq[1], Pq[2], 21, null, [U[0], U[1], U[2]], 1); tri(Pq[0], Pq[2], Pq[3], 21, null, [U[0], U[2], U[3]], 1); } }
  // (lot 3) les marches d'un escalier : de vraies contremarches de 16 cm le long de la voie, d'un bord à l'autre ; la pente du sol passe au milieu de chacune
  for (const v of V) { if (!v.marches) continue; const y = s => { const q = Z.enVoie(v, s); return Z.sol(q.x, q.z); }, {a, b} = v.marches, monte = y(b) > y(a) ? 1 : -1, n = Math.max(3, Math.round(Math.abs(y(b) - y(a)) / .16)), w = v.l / 2 + .33, dh = Math.abs(y(b) - y(a)) / n, S = []; let s = a;
    for (let k = 0; k <= n; k++) { const ya = y(a) + monte * k * dh; while (s < b && (y(s) - ya) * monte < 0) s += .02; S.push(k === n ? b : s); }
    const pt = (s, u, y) => { const q = Z.enVoie(v, s, u); return [q.x, y, q.z]; };
    for (let k = 0; k < n; k++) { const s0 = S[k], s1 = S[k + 1], y1 = y(a) + monte * (k + (monte > 0 ? .55 : .45)) * dh, av = monte > 0 ? s0 : s1, q = Z.enVoie(v, av), N = [-q.tx * monte, 0, -q.tz * monte], A = pt(s0, -w, y1), B = pt(s0, w, y1), C = pt(s1, w, y1), E = pt(s1, -w, y1), U = [[0, .2], [.5, .2], [.5, .6], [0, .6]];
      tri(A, B, C, 2, [0, 1, 0], [U[0], U[1], U[2]]); tri(A, C, E, 2, [0, 1, 0], [U[0], U[2], U[3]]);   // le giron, puis la contremarche, puis les deux flancs
      const c0 = pt(av, -w, y1 - dh - .04), c1 = pt(av, w, y1 - dh - .04), c2 = pt(av, w, y1), c3 = pt(av, -w, y1); tri(c0, c1, c2, 3, N); tri(c0, c2, c3, 3, N);
      for (const u of [-w, w]) { const sg = Math.sign(u), M = [-q.tz * sg, 0, q.tx * sg], d0 = pt(s0, u, y1 - .6), d1 = pt(s1, u, y1 - .6), d2 = pt(s1, u, y1), d3 = pt(s0, u, y1); tri(d0, d1, d2, 3, M); tri(d0, d2, d3, 3, M); } } }
  for (const s of P.sols) { const n = Math.max(1, Math.round(Math.hypot(s.x1 - s.x0, s.z1 - s.z0) / .8)); ruban(droite(s.x0, s.z0, s.x1, s.z1, n), s.w, yChemin, 1, true); }
  // (lot 3) une longue ville : le sol fin ne se voit qu'à moins de 135 m ; au-delà, un ruban par rue et une herbe en grands carrés, un peu plus bas (donc cachés tant que le sol fin est là)
  let HL = null; if (longue) { HL = new Forme(); const pas = 8, bas = .5, pt = (x, z, d) => [x, Z.sol(x, z) - d, z];
    for (let x = Z.xa; x < Z.xb; x += pas) for (let z = Z.za; z < Z.zb; z += pas) { if (Z.bord(x + pas / 2, z + pas / 2) > 3) continue; let L = [[x, z], [x + pas, z], [x + pas, z + pas], [x, z + pas]]; if (EAUX) { const q = L.map(([X, Y]) => ({x: X, z: Y, w: Z.eauEn(X, Y).e})); if (q.some(o => o.w < .4)) { const [, r] = couper(q, "w", .4); if (!r) continue; L = r.map(o => [o.x, o.z]); } } const IX = []; for (let k = 1; k + 1 < L.length; k++) IX.push(0, k, k + 1); for (const i of IX) { const [X, Y] = L[i], n = normale(X, Y); HL.v(X, (Z.rame && Z.rampeEn(X, Y) < 3 ? Math.min(Z.sol(X, Y), Z.eaux[0].y + (Z.eauEn(X, Y).e < 2 ? .1 : 1)) : Z.sol(X, Y)) - bas, Y, n[0], n[1], n[2], ton(X, Y), 0); } }
    const bandeLoin = (v, u0, u1, t, d) => { let a = null; for (let s = 0; s <= v.L + 3.9; s += 4) { const q = Math.min(s, v.L); if (Z.rame && Z.surPont(v, q, 1.5)) { a = null; continue; } const A = Z.enVoie(v, q, u0), B = Z.enVoie(v, q, u1), b = [pt(A.x, A.z, d), pt(B.x, B.z, d)]; if (a) { tri(a[0], a[1], b[1], t, null, null, 2); tri(a[0], b[1], b[0], t, null, null, 2); } a = b; } };
    for (const v of V) { const r = v.l / 2; if (v.sol === "chaussee") { const pi = v.piste, a = pi ? r + pi.b : r, e = pi ? a + pi.l : r; if (pi) { bandeLoin(v, a, e, 15, .34); bandeLoin(v, -e, -a, 15, .34); } if (v.t) { bandeLoin(v, -r - v.t, -e, 1, .34); bandeLoin(v, e, r + v.t, 1, .34); } bandeLoin(v, -r, r, 0, .26); } else bandeLoin(v, -r, r, v.sol === "paves" ? 6 : v.sol === "terre" ? 11 : v.sol === "cyclable" ? 15 : 4, .34); }
    for (const p of Z.places) { const c = pt(p.cx, p.cz, .3); for (let i = 0; i + 1 < p.C.length; i += 1) tri(c, pt(p.C[i][0], p.C[i][1], .3), pt(p.C[i + 1][0], p.C[i + 1][1], .3), 6, null, null, 2); } }
  return {lots, HB, HL};
}

function paquetsSolZone({lots, HB, HL}, longue) {
  const parties = [[], []];
  const attribut = (nom, taille, valeurs) => [nom, taille, new Float32Array(valeurs)];
  lots.forEach((groupe, q) => {
    for (const m of groupe.values()) parties[0].push({
      nom: q === 2 ? "plan-loin" : q === 3 ? "plan-mur" : "plan",
      mat: q === 1 ? 1 : 0, distance: longue && q < 2 && !MONDE_BD ? (q ? 100 : 135) : 0,   // (10/12, Kiki : des bouts de route « apparaissaient ») avec le monde aux règles du cycliste, le sol détaillé se voit jusqu'à la brume
      attributs: [attribut("position", 3, m.p), attribut("normal", 3, m.n), attribut("aT", 1, m.t), attribut("aU", 2, m.u)]
    });
  });
  function herbe(F, nom, distance) {
    if (!F || !F.p.length) return;
    parties[1].push({nom, mat: 2, distance, attributs: [
      attribut("position", 3, F.p), attribut("normal", 3, F.n), attribut("color", 3, F.c), attribut("mat", 1, F.m)
    ]});
  }
  for (const F of HB.values()) herbe(F, "plan-herbe", longue && !MONDE_BD ? 135 : 0);   // (10/12) de même
  herbe(HL, "plan-loin", 0);
  for (const lot of parties) for (const m of lot) {
    const points = m.attributs[0][2];
    let xa = Infinity, xb = -Infinity, za = Infinity, zb = -Infinity;
    for (let i = 0; i < points.length; i += 3) {
      xa = Math.min(xa, points[i]); xb = Math.max(xb, points[i]);
      za = Math.min(za, points[i + 2]); zb = Math.max(zb, points[i + 2]);
    }
    m.cercle = [(xa + xb) / 2, (za + zb) / 2, Math.hypot(xb - xa, zb - za) / 2];
  }
  return parties;
}
