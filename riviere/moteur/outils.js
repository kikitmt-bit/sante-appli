/* ============ les outils : petites fonctions partagées par tous les modules ============ */
const $ = id => document.getElementById(id);
const PARAMS = new URLSearchParams(location.search);   // les options (?banc=1, ?surface=terre…) : dans l'adresse de la page, ou données par l'appli (D.params) quand la page est dans son cadre
for (const [k, v] of Object.entries((typeof D === "object" && D && D.params) || {})) if (!PARAMS.has(k)) PARAMS.set(k, v);
/* (10/12, Pathetico monde) la feuille de style du pays (contenu/styles/<nom>.json) : toutes les couleurs et les réglages du monde en aplats (?monde=bd).
   ?style=nom, sinon "style" du niveau, sinon celle qui porte le nom de sa région (biome), sinon l'Allier. "herite" : une feuille qui part d'une autre. */
let STYLE_ = null;
function styleMonde() {
  if (STYLE_) return STYLE_; const S = typeof STYLES !== "undefined" && STYLES ? STYLES : {}, N = typeof NIVEAU !== "undefined" && NIVEAU ? NIVEAU : {};
  const fondre = (a, b) => { if (!b || typeof b !== "object" || Array.isArray(b) || !a || typeof a !== "object" || Array.isArray(a)) return b === undefined ? a : b; const o = Object.assign({}, a); for (const k of Object.keys(b)) o[k] = fondre(a[k], b[k]); return o; };
  const lire = (n, vus = []) => { const f = S[n]; if (!f || vus.includes(n)) return {}; return f.herite ? fondre(lire(f.herite, vus.concat(n)), f) : f; };
  const nom = [PARAMS.get("style"), N.style, N.biome, "allier"].find(n => n && S[n]); STYLE_ = Object.assign({id: nom || ""}, nom ? lire(nom) : {}); return STYLE_; }
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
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
