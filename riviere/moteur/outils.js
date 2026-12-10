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
