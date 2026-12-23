/* ============ la route : une boucle, un point par mètre ============
   Ses points viennent de niveau/route.bin, écrit par l'atelier. s = le mètre sur la route (0 = la ligne) ; d = l'écart à l'axe (+ = à droite). */
const PISTE = (() => {
  const F = new Float32Array(Uint8Array.from(atob(ROUTE), c => c.charCodeAt(0)).buffer), N = F.length / 10, C = k => F.subarray(k * N, (k + 1) * N);
  return {N, X: C(0), Z: C(1), Y: C(2), H: C(3), PENTE: C(4), COURB: C(5),   // place, cap, pente, courbure
    LIGNE: C(6), OMBRE: C(7),   // la trajectoire du cycliste (son écart à l'axe), l'ombre des arbres sur lui (0 à 1)
    GAUCHE: C(8), DROITE: C(9)};   // de l'axe à chaque bord du goudron (m)
})();
const LONG = PISTE.N, SOMMET = PISTE.Y.indexOf(Math.max(...PISTE.Y));   // le tour (m), le mètre du col
const LIEUX = [[0, "La vallée"], [240, "Le bas du col"], [560, "Le premier lacet"], [690, "Le balcon"], [850, "L'épingle des bois"], [930, "Sous le mont"], [1150, "La descente"], [1480, "Les lacets"], [1990, "La vallée"]];
const idx = s => { const i = Math.round(s) % LONG; return i < 0 ? i + LONG : i; };   // le mètre entier le plus proche
const ecart = (a, b) => { const d = a - b; return d - LONG * Math.round(d / LONG); };   // de b à a, au plus court
const lieuEn = s => { const i = idx(s); let nom = ""; for (const [m, n] of LIEUX) if (m <= i) nom = n; return nom; };
/* entre deux mètres : t une des colonnes de PISTE ; fin = sa valeur en repassant la ligne (le cap y a fait un tour complet) */
function entre(t, s, fin = t[0]) { s = ((s % LONG) + LONG) % LONG; const i = Math.min(LONG - 1, Math.floor(s)); return lerp(t[i], i + 1 < LONG ? t[i + 1] : fin, s - i); }
const CAP_FIN = PISTE.H[0] + 2 * Math.PI * Math.round((PISTE.H[LONG - 1] - PISTE.H[0]) / (2 * Math.PI));   // le cap du départ, un tour complet plus tard : sinon le vélo fait un tour sur lui-même en passant la ligne
const at = s => ({x: entre(PISTE.X, s), y: entre(PISTE.Y, s), z: entre(PISTE.Z, s), h: entre(PISTE.H, s, CAP_FIN)});
function pose(s, d) { const a = at(s); a.x += Math.cos(a.h) * d; a.z += Math.sin(a.h) * d; return a; }

/* la hauteur du sol en un point du monde : une grille d'un mètre (niveau/monde.gz) */
const RELIEF = {G: null, n: 577, x0: -76, z0: -386, pas: .004, bas: -3};   // relief.py : X0, Z0, COTE
function hauteur(x, z) {
  const R = RELIEF, u = clamp(x - R.x0, 0, R.n - 1.001), v = clamp(z - R.z0, 0, R.n - 1.001), i = Math.floor(u), j = Math.floor(v), k = j * R.n + i, G = R.G;
  return R.bas + R.pas * lerp(lerp(G[k], G[k + 1], u - i), lerp(G[k + R.n], G[k + R.n + 1], u - i), v - j);
}
