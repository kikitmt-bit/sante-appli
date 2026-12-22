/* ============ les outils : petites fonctions partagées par tous les modules ============ */
const $ = id => document.getElementById(id);
const PARAMS = new URLSearchParams(location.search);   // les options de l'adresse (?diag=1, ?s=300, ?leger=1…)
const styleMonde = () => STYLE;   // la feuille de style du monde (niveau/style.json) : toutes ses couleurs et ses réglages
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const CHRONO = {}, minuter = (nom, t0) => { CHRONO[nom] = Math.round((CHRONO[nom] || 0) + performance.now() - t0); };   // (12/12, Bulle lot 5) le détail du chargement, en ms par sous-étape (jeu.js : CHANTIER.detail)
/* (12/12, Bulle lot 5) un paquet de données (le niveau cuit sur le PC) : un en-tête JSON où chaque tableau typé est remplacé par {"@": sa sorte, n, o},
   puis les octets de ces tableaux, alignés sur 8. Le même code fait le paquet sur le PC (outils/preparer_sols.cjs) et l'ouvre sur le vélo. */
const SORTES_PAQUET = {Float32Array, Float64Array, Int8Array, Int16Array, Int32Array, Uint8Array, Uint16Array, Uint32Array};
function deballer(buffer) {   // un ArrayBuffer (les tableaux rendus en sont des vues : rien n'est recopié)
  const t = new DataView(buffer).getUint32(0, true), debut = Math.ceil((4 + t) / 8) * 8;
  return JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 4, t)), (k, v) => v && typeof v === "object" && typeof v["@"] === "string" && SORTES_PAQUET[v["@"]]
    ? new SORTES_PAQUET[v["@"]](buffer, debut + v.o, v.n) : v);
}
/* (12/12, Bulle lot 5) les sommets en double d'une maille (mêmes valeurs au bit près dans tous ses attributs, Float32) : chacun gardé une fois, dans l'ordre
   où il apparaît, et la liste des coins de chaque triangle. Renvoie {m, garde, ind} ; m > 90 % de n : rien à gagner (null). immobile.js (partagerSommets)
   le fait au chargement ; le PC le fait d'avance pour le sol livré : même calcul, même résultat. */
function indexerSommets(tableaux, tailles, n) {
  if (n < 6) return null;
  const B = tableaux.map((a, k) => new Uint32Array(a.buffer, a.byteOffset, n * tailles[k])), na = B.length;   // les nombres comparés au bit près
  let taille = 1024; while (taille < n * 2) taille *= 2;
  const table = new Int32Array(taille).fill(-1), masque = taille - 1, garde = new Int32Array(n), ind = new Uint32Array(n);
  let m = 0;
  for (let i = 0; i < n; i++) {
    let h = 2166136261;
    for (let a = 0; a < na; a++) { const x = B[a], t = tailles[a], o = i * t; for (let c = 0; c < t; c++) h = Math.imul(h ^ x[o + c], 16777619); }
    let p = (h ^ (h >>> 16)) & masque;
    for (;;) {
      const j = table[p];
      if (j < 0) { table[p] = m; garde[m] = i; ind[i] = m; m++; break; }
      const r = garde[j]; let pareil = true;
      for (let a = 0; a < na && pareil; a++) { const x = B[a], t = tailles[a], ro = r * t, io = i * t; for (let c = 0; c < t; c++) if (x[ro + c] !== x[io + c]) { pareil = false; break; } }
      if (pareil) { ind[i] = j; break; }
      p = (p + 1) & masque;
    }
  }
  return m > n * .9 ? null : {m, garde, ind};
}
const VU_LOIN = 440;   // (16/11) jamais rien de vu au-delà de ces mètres de la piste : la brume est pleine à 400 m (rendu.js : B1), la caméra s'arrête à 420
const lisse = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
function hasard(g) { let a = (g >>> 0) || 1; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const h2 = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
function bruit(x, y) { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf); return lerp(lerp(h2(xi, yi), h2(xi + 1, yi), u), lerp(h2(xi, yi + 1), h2(xi + 1, yi + 1), u), v); }
const fbm = (x, y) => bruit(x, y) * .55 + bruit(x * 2.1 + 7, y * 2.1 + 3) * .3 + bruit(x * 4.3 + 1, y * 4.3 + 9) * .15;
const hex = h => { const n = parseInt(h.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
const couleurs = o => typeof o === "string" ? hex(o) : Array.isArray(o) ? o.map(couleurs) : Object.fromEntries(Object.entries(o).map(([k, v]) => [k, couleurs(v)]));  // toute une palette d'un coup
const fonce = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
const melange = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
function toile(w, h, dessin) { const c = document.createElement("canvas"); c.width = w; c.height = h; if (dessin) dessin(c.getContext("2d")); return c; }
const fmt = s => { s = Math.max(0, s); return Math.floor(s / 60) + ":" + String(Math.floor(s % 60)).padStart(2, "0"); };
/* (12/12, Bulle, lot 2) deux voies d'une zone raccordées bout à bout en angle (le bout de l'une est le bout de l'autre) : le rayon de la courbe qui les
   relie (moteur/zone.js la dessine, jeu/villes.js y fait tourner le parcours : les deux du même calcul). fin1 : le
   raccord est le dernier point de P1 (sinon le premier) ; fin2 : le dernier de P2. Le rayon voulu : le plus grand "r" des deux points du raccord, sinon
   25 m (12 m si l'une est une rue à trottoirs), réduit s'il n'a pas la place (45 % de la ligne droite libre de chaque côté). null : sous 12° (presque dans l'axe, les deux
   voies n'en font déjà qu'une) ou pas la place pour 3 m. {R, d : le recul depuis le raccord, th : l'angle tourné (+ = à gauche, comme courbeZone),
   ux, uz : la direction qui arrive, vx, vz : celle qui repart}. V1, V2 : les deux voies ({pts, sol, t}) */
function rayonBout(V1, fin1, V2, fin2) {
  const P1 = V1.pts, P2 = V2.pts, rue = v => (v.sol || "chaussee") === "chaussee" && (v.t === undefined || v.t > 0);
  const n1 = P1.length, n2 = P2.length, C = fin1 ? P1[n1 - 1] : P1[0], A = fin1 ? P1[n1 - 2] : P1[1], A2 = fin1 ? P1[n1 - 3] : P1[2], B = fin2 ? P2[n2 - 2] : P2[1], B2 = fin2 ? P2[n2 - 3] : P2[2];
  if (!A || !B) return null; const r = Math.max(C.r || 0, (fin2 ? P2[n2 - 1] : P2[0]).r || 0) || (rue(V1) || rue(V2) ? 12 : 25);
  const la = Math.hypot(C.x - A.x, C.z - A.z), lb = Math.hypot(B.x - C.x, B.z - C.z), ux = (C.x - A.x) / la, uz = (C.z - A.z) / la, vx = (B.x - C.x) / lb, vz = (B.z - C.z) / lb;
  const th = Math.atan2(ux * vz - uz * vx, ux * vx + uz * vz); if (Math.abs(th) < 12 * Math.PI / 180) return null;
  const recul = (P, Q, Q2) => { if (!Q2) return 0; const l1 = Math.hypot(Q.x - Q2.x, Q.z - Q2.z), l2 = Math.hypot(P.x - Q.x, P.z - Q.z), a = Math.atan2(((Q.x - Q2.x) * (P.z - Q.z) - (Q.z - Q2.z) * (P.x - Q.x)) / (l1 * l2), ((Q.x - Q2.x) * (P.x - Q.x) + (Q.z - Q2.z) * (P.z - Q.z)) / (l1 * l2)); return Math.abs(a) < .005 ? 0 : (Q.r || 4) * Math.tan(Math.abs(a) / 2); };
  const libre = Math.min(la - recul(C, A, A2), lb - recul(C, B, B2)) * .45, t = Math.tan(Math.abs(th) / 2), R = Math.min(r, libre / t);
  return R < 3 ? null : {R, d: R * t, th, ux, uz, vx, vz};
}
