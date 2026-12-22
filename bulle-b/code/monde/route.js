/* ============ la route : une boucle de 1 552 m, un point par mètre ============
   Ses points viennent de niveau/route.bin, écrit par l'atelier. s = le mètre sur la route (0 = la ligne) ; d = l'écart à l'axe (+ = à droite). */
const PISTE = (() => {
  const F = new Float32Array(Uint8Array.from(atob(ROUTE), c => c.charCodeAt(0)).buffer), N = F.length / 8, C = k => F.subarray(k * N, (k + 1) * N);
  return {N, X: C(0), Z: C(1), Y: C(2), H: C(3), PENTE: C(4), COURB: C(5),   // place, cap, pente, courbure
    LIGNE: C(6), OMBRE: C(7)};   // la trajectoire du cycliste (son écart à l'axe), l'ombre des arbres sur lui (0 à 1)
})();
const LONG = PISTE.N;
const LIEUX = [[0, "La vallée"], [264, "Le premier lacet"], [327, "L'épingle de l'est"], [476, "Le deuxième lacet"], [533, "L'épingle de l'ouest"], [683, "Le dernier lacet"], [791, "La descente"], [1511, "La vallée"]];
const idx = s => { const i = Math.round(s) % LONG; return i < 0 ? i + LONG : i; };   // le mètre entier le plus proche
const ecart = (a, b) => { const d = a - b; return d - LONG * Math.round(d / LONG); };   // de b à a, au plus court
const lieuEn = s => { const i = idx(s); let nom = ""; for (const [m, n] of LIEUX) if (m <= i) nom = n; return nom; };
/* entre deux mètres : t une des colonnes de PISTE ; fin = sa valeur en repassant la ligne (le cap y a fait un tour complet) */
function entre(t, s, fin = t[0]) { s = ((s % LONG) + LONG) % LONG; const i = Math.min(LONG - 1, Math.floor(s)); return lerp(t[i], i + 1 < LONG ? t[i + 1] : fin, s - i); }
const at = s => ({x: entre(PISTE.X, s), y: entre(PISTE.Y, s), z: entre(PISTE.Z, s), h: entre(PISTE.H, s, 0)});
function pose(s, d) { const a = at(s); a.x += Math.cos(a.h) * d; a.z += Math.sin(a.h) * d; return a; }

/* la hauteur du sol en un point du monde : une grille d'un mètre (niveau/monde.gz) */
const RELIEF = {G: null, n: 513, x0: -64, z0: -384, pas: .004, bas: -3};
function hauteur(x, z) {
  const R = RELIEF, u = clamp(x - R.x0, 0, R.n - 1.001), v = clamp(z - R.z0, 0, R.n - 1.001), i = Math.floor(u), j = Math.floor(v), k = j * R.n + i, G = R.G;
  return R.bas + R.pas * lerp(lerp(G[k], G[k + 1], u - i), lerp(G[k + R.n], G[k + R.n + 1], u - i), v - j);
}
