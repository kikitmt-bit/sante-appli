"""Où peuvent vivre les bêtes : fabrique coureur/vie-lieux-….gz, un fichier par circuit.   python atelier/vie_lieux.py [petit-col voie-verte]   (~1 min chacun ; à refaire quand le décor change)

1. Le décor tout fait (niveau…/monde*.gz) dit où il y a de l'herbe, de l'eau, des troncs, des piquets et des murs, et où il n'y a rien dans le passage.
2. Le jeu dit ce qui se voit : à chaque bout de route de 8 m, une image de la profondeur ; un endroit caché par une haie ou une colline ne compte pas.
Le tirage au sort (code/vie/vie.js) choisit ensuite dedans. Rien n'est écrit à la main : un nouveau circuit n'a qu'à passer par ici.

Le fichier : prés, eau, perchoirs, troncs = {n, x, y, z (m), l (la place libre autour, dm ; le rayon ou la largeur, cm, pour un tronc ou un perchoir), o (l'ombre, 0 à 15 ; os : au couchant, au petit col), d (son écart à la route, + à droite), m (à quel mètre), v (d'où on le voit, un bit par bout de 8 m), b (à combien de mètres d'un arbre), c (dans quel pré clos, 0 : aucun)} ;
clos : les prés fermés (leur tour) ; maisons : un bit par bout de route, là où il y a des maisons ;
libre, large : une carte d'un bit par carré de 2 m, là où l'on peut marcher ; une autre, de 4 m, là où un bateau passe."""
import base64, gzip, json, os, struct, sys, time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import cv2
import numpy as np
from scipy import ndimage
import emballage

ICI = Path(__file__).resolve().parent.parent; sys.path.insert(0, str(ICI / "outils")); BOUT = 8
TYPES = {"Float32Array": "f4", "Int8Array": "i1", "Int16Array": "i2", "Uint8Array": "u1", "Uint16Array": "u2", "Uint32Array": "u4"}


def ouvrir_paquet(f):
    B = gzip.decompress(f.read_bytes()); n, = struct.unpack("<I", B[:4]); o = (4 + n + 7) // 8 * 8
    return json.loads(B[4:4 + n], object_hook=lambda d: np.frombuffer(B, TYPES[d["@"]], d["n"], o + d["o"]) if "@" in d else d)


def peindre(T, V, x0, z0, G, H, quoi):
    """des triangles vus d'en haut, sur la grille d'un mètre ; V : une hauteur par coin (le plus haut gagne)"""
    X, Z = T[:, :, 0] - x0, T[:, :, 2] - z0; D = (X[:, 1] - X[:, 0]) * (Z[:, 2] - Z[:, 0]) - (X[:, 2] - X[:, 0]) * (Z[:, 1] - Z[:, 0])
    i0, i1, j0, j1 = np.maximum(0, np.ceil(X.min(1) - .501)).astype(int), np.minimum(G.shape[1] - 1, X.max(1) - .499).astype(int), np.maximum(0, np.ceil(Z.min(1) - .501)).astype(int), np.minimum(G.shape[0] - 1, Z.max(1) - .499).astype(int)
    for t in np.flatnonzero((abs(D) >= 1e-6) & (i1 >= i0) & (j1 >= j0)):   # les autres ne couvrent le milieu d'aucun carré
        ici = np.s_[j0[t]:j1[t] + 1, i0[t]:i1[t] + 1]; px, pz = np.arange(i0[t], i1[t] + 1) + .5 - X[t, 0], np.arange(j0[t], j1[t] + 1)[:, None] + .5 - Z[t, 0]; ux, uz, vx, vz = X[t, 1] - X[t, 0], Z[t, 1] - Z[t, 0], X[t, 2] - X[t, 0], Z[t, 2] - Z[t, 0]
        u, v = (px * vz - vx * pz) / D[t], (ux * pz - px * uz) / D[t]; a, b, c = T[t, :, 1]; y = a + (b - a) * u + (c - a) * v; q = (u >= -1e-6) & (v >= -1e-6) & (u + v <= 1.000001) & (y > H[ici]); H[ici][q] = y[q]; G[ici][q] = quoi[t] if V[t, 0] < 0 else (V[t, 0] + (V[t, 1] - V[t, 0]) * u + (V[t, 2] - V[t, 0]) * v)[q]


def lire(circuit):
    if circuit == "petit-col": import col_vie; return col_vie.lire()
    d = ICI / f"niveau-{circuit}"; F = np.frombuffer((d / "route.bin").read_bytes(), "f4").reshape(10, -1); R = dict(zip("x z y h pente courb ligne ombre gauche droite".split(), F.astype(float)))
    c = json.loads((d / "circuit.json").read_text()) if (d / "circuit.json").exists() else dict(x0=-76, z0=-386, n=577); mor = c.get("morceaux"); fen = mor["fenetres"] if mor else [[c["x0"], c["z0"]]]; P = [ouvrir_paquet(d / f"monde{f'-{k}' if k else ''}.gz") for k in range(len(fen))]; n = int(len(P[0]["relief"]) ** .5)
    x0, z0 = min(f[0] for f in fen), min(f[1] for f in fen); W, H = max(f[0] for f in fen) + n - x0, max(f[1] for f in fen) + n - z0; sol = np.full((H, W), np.nan); G = np.zeros((H, W), "f4"); Hs = np.full((H, W), -1e9); eau = np.full((H, W), -1., "f4"); He = np.full((H, W), -1e9); ombre = np.zeros((H, W), "f4"); obs, bois = np.zeros((2, H, W), bool); haut = []
    for k, (p, (fx, fz)) in enumerate(zip(P, fen)):
        a, b = fz - z0, fx - x0; g = (-3 + .004 * p["relief"].astype(float)).reshape(n, n) if not mor else (p["relief"].astype(float) * c.get("pas", .004) + c.get("bas", -3)).reshape(n, n); s = sol[a:a + n, b:b + n]; s[:] = np.where(np.isnan(s), g, s)
        im = cv2.imread(str(d / f"chemins{f'-{k}' if k else ''}.webp"), cv2.IMREAD_UNCHANGED); al = cv2.resize(im[:, :, 3], (n, n), interpolation=cv2.INTER_AREA) / 255; ombre[a:a + n, b:b + n] = al
    for p in P:
        for m in p["mailles"]:
            A = {q: v[0].reshape(-1, v[1]) for q, v in m["a"].items()}; I = m["i"].reshape(-1, 3).astype(int)
            if m["matiere"] == "sol": q = A["aSoleil"].astype(int); herbe = (q[:, 1] - q[:, 2] > 25); peindre(A["position"][I].astype(float), np.full((len(I), 3), -1.), x0, z0, G, Hs, np.where(herbe[I].sum(1) >= 2, 1., 2.))
            elif m["matiere"] == "eau": peindre(A["position"][I].astype(float), A["aBord"][:, 0][I].astype(float), x0, z0, eau, He, np.zeros(len(I)))
            elif m["matiere"] in ("troncs", "dessins", "grilles"):
                T = A["position"][I].astype(float); haut.append(T); V = T.reshape(-1, 3); milieu = np.concatenate([V, (T[:, [0, 1, 2]] + T[:, [1, 2, 0]]).reshape(-1, 3) / 2]); i, j = np.floor(milieu[:, 0] - x0).astype(int), np.floor(milieu[:, 2] - z0).astype(int); ok = (i >= 0) & (j >= 0) & (i < W) & (j < H); y = milieu[ok, 1] - sol[j[ok], i[ok]]; b = (y > .12) & (y < 3); obs[j[ok][b], i[ok][b]] = True
            elif m["matiere"] == "jfeuilles":   # la voie verte repeinte (31/12) : un bouquet, son milieu et son rayon ; bois : un feuillage plus haut que 3,5 m ; obs : ce qui descend jusqu'à nous
                q = A["position"][::4]; r = np.abs(A["aCoin"].reshape(-1, 4, 2) / 32767 * 12).max((1, 2)); i, j = np.floor(q[:, 0] - x0).astype(int), np.floor(q[:, 2] - z0).astype(int); ok = (i >= 0) & (j >= 0) & (i < W) & (j < H); i, j, r, h = i[ok], j[ok], r[ok], q[ok, 1] - sol[j[ok], i[ok]]; bois[j[h > 3.5], i[h > 3.5]] = True; b = (h - .8 * r < 1.3) & (h < 2.8)
                for i, j, r in np.unique(np.c_[i[b], j[b], np.ceil(r[b] * .8)].astype(int), axis=0): obs[max(0, j - r):j + r + 1, max(0, i - r):i + r + 1] = True
            elif m["matiere"] == "feuilles":
                o, q = A["offset"], A["position"]; i, j = np.floor(q[:, 0] - x0).astype(int), np.floor(q[:, 2] - z0).astype(int); ok = (i >= 0) & (j >= 0) & (i < W) & (j < H); grand = o[ok, 1] > 2.5; bois[j[ok][grand], i[ok][grand]] = True; bas = q[ok, 1] + np.minimum(0, o[ok, 1]) - sol[j[ok], i[ok]]; b = (bas < 1.3) & (o[ok, 1] <= 0); L = np.unique(np.c_[i[ok][b], j[ok][b], np.ceil(np.abs(o[ok][b, 0]) * .8)].astype(int), axis=0)
                for i, j, r in L: obs[max(0, j - r):j + r + 1, max(0, i - r):i + r + 1] = True
    maisons = np.zeros((0, 2))
    if circuit == "voie-verte": import voie_ouvrages, voie_trace; maisons = np.array([v[:2] for v in voie_ouvrages.VILLAGE] + [np.mean(b, 0) for b in voie_trace.BATIS], float)
    return dict(R=R, x0=x0, z0=z0, sol=sol, G=G, eau=eau, He=He, ombre=ombre, obs=obs, bois=bois, maisons=maisons, T=np.concatenate(haut), mor=mor, n=len(R["x"]))


def candidats(D):
    R, x0, z0, sol, G = D["R"], D["x0"], D["z0"], D["sol"], D["G"]; H, W = sol.shape; route = np.ones((H, W), bool); i, j = np.floor(R["x"] - x0).astype(int), np.floor(R["z"] - z0).astype(int); route[np.clip(j, 0, H - 1), np.clip(i, 0, W - 1)] = False; loin = ndimage.distance_transform_edt(route)
    y = np.nan_to_num(sol, nan=-99.); gz, gx = np.gradient(ndimage.gaussian_filter(y, 1.)); pente = np.hypot(gx, gz); eau = D["eau"] >= 0; herbe = (G == 1) & ~D["obs"] & ~eau & (pente < .55) & ~np.isnan(sol); large = ndimage.distance_transform_edt(herbe); D["libre"] = herbe & (loin > 4.2) & (loin < 170)
    C = {}; grille = lambda pas: (np.add.outer(np.arange(H), np.arange(W) * 0) % pas == pas // 2) & (np.add.outer(np.arange(H) * 0, np.arange(W)) % pas == pas // 2)
    def rang(M, h, l): j, i = np.nonzero(M); return np.c_[i + .5 + x0, h[j, i], j + .5 + z0, l[j, i], D["ombre"][j, i], loin[j, i]]
    C["pres"] = rang(herbe & (large >= 1.4) & (loin > 3.4) & (loin < 130) & grille(3), sol, large); bord = np.where(eau, D["eau"], 0)
    C["eau"] = rang(eau & (loin < 120) & (loin > 2) & grille(3), D["He"], bord)
    if "perchoirs" in D: return {**C, "perchoirs": D["perchoirs"], "troncs": D["troncs"]}   # l'atelier du petit col les connaît (col_vie.py)
    # les perchoirs : les dessus plats, entre 60 cm et 2,2 m du sol ; leur largeur : la place qu'il y a dessus
    T = D["T"]; n = np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]); l = np.linalg.norm(n, axis=1); c = T.mean(1); i, j = np.floor(c[:, 0] - x0).astype(int), np.floor(c[:, 2] - z0).astype(int); ok = (i >= 0) & (j >= 0) & (i < W) & (j < H) & (l > 1e-7) & (np.abs(n[:, 1]) > .97 * l); T, c, l, i, j = T[ok], c[ok], l[ok], i[ok], j[ok]
    h = c[:, 1] - sol[j, i]; ok = (h > .55) & (h < 2.3) & (loin[j, i] < 45) & (loin[j, i] > 1.5); T, c, l, h = T[ok], c[ok], l[ok], h[ok]; bords = np.stack([np.linalg.norm(T[:, a] - T[:, b], axis=1) for a, b in ((0, 1), (1, 2), (2, 0))], 1); etroit = l / np.maximum(bords.max(1), 1e-6)
    P = []
    for t, e, b in zip(T, etroit, bords):   # un point au milieu de l'arête du fond, tous les 2 m sur ce qui est long
        a = np.argmax(b); p, q, r = t[a], t[(a + 1) % 3], t[(a + 2) % 3]; k = max(1, int(b[a] // 2)); m = (np.arange(k) + .5) / k; dedans = (r - p) - (q - p) * ((r - p) @ (q - p)) / max(b[a] ** 2, 1e-9); P += [np.r_[p + (q - p) * x + dedans * .5, e] for x in m]
    P = np.array(P) if P else np.zeros((0, 4)); P = P[P[:, 3] > .035]; u = np.unique(np.round(P[:, :3] / [.8, .4, .8]), axis=0, return_index=True)[1]; P = P[u]; i, j = np.floor(P[:, 0] - x0).astype(int), np.floor(P[:, 2] - z0).astype(int); C["perchoirs"] = np.c_[P, D["ombre"][j, i], loin[j, i]]
    # les troncs : ce qui monte droit, entre 50 cm et 1,5 m, et ne fait pas plus de 70 cm
    V = D["T"].reshape(-1, 3); i, j = np.floor(V[:, 0] - x0).astype(int), np.floor(V[:, 2] - z0).astype(int); ok = (i >= 0) & (j >= 0) & (i < W) & (j < H); V, i, j = V[ok], i[ok], j[ok]; h = V[:, 1] - sol[j, i]; ok = (h > -.6) & (h < 2.6) & (loin[j, i] < 40) & (loin[j, i] > 2.2); V, h = V[ok], h[ok]
    q = np.round(V[:, [0, 2]] / .25).astype(int); q -= q.min(0) - 2; M = np.zeros(q.max(0) + 3, bool); M[q[:, 0], q[:, 1]] = True; E, k = ndimage.label(M, np.ones((3, 3))); e = E[q[:, 0], q[:, 1]]; o = np.argsort(e, kind="stable"); e, V, h = e[o], V[o], h[o]; b = np.r_[0, np.nonzero(np.diff(e))[0] + 1, len(e)]; L = []
    for a, z in zip(b[:-1], b[1:]):
        v, hh = V[a:z], h[a:z]; t = np.ptp(v[:, [0, 2]], 0)
        if z - a < 12 or t.max() > 1.5 or hh.max() < 2.2 or hh.min() > .5: continue
        m = v[hh >= np.percentile(hh, 40)]; c = (m.max(0) + m.min(0)) / 2; r = np.ptp(m[:, [0, 2]], 0).mean() / 2
        if .07 < r < .5: L.append([c[0], v[:, 1].min() + max(0, -hh.min()), c[2], r])
    L = np.array(L) if L else np.zeros((0, 4)); i, j = np.floor(L[:, 0] - x0).astype(int), np.floor(L[:, 2] - z0).astype(int); C["troncs"] = np.c_[L[:, 0], sol[j, i], L[:, 2], L[:, 3], D["ombre"][j, i], loin[j, i]]
    return C


JS = r"""async ([C, de, a, BOUT]) => {   // C : [x, y, z] des endroits, à la hauteur d'une bête ; rend, pour chacun, un bit par bout de route
  const W = 640, H = 360, b64 = s => new Float32Array(Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer), P = b64(C), n = P.length / 3, L = a - de, R = new Uint8Array(n * L);
  const c1 = new THREE.WebGLRenderTarget(W, H), c2 = new THREE.WebGLRenderTarget(W, H, {minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter}); c1.depthTexture = new THREE.DepthTexture(W, H); c1.depthTexture.type = THREE.UnsignedIntType;
  const m = new THREE.ShaderMaterial({uniforms: {t: {value: c1.depthTexture}}, vertexShader: "varying vec2 u; void main() { u = uv; gl_Position = vec4(position.xy, 0., 1.); }", fragmentShader: "#include <packing>\n varying vec2 u; uniform highp sampler2D t; void main() { gl_FragColor = packDepthToRGBA(texture2D(t, u).r); }", depthTest: false, depthWrite: false}), sc = new THREE.Scene(); const pl = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); pl.frustumCulled = false; sc.add(pl);
  const O = new Uint8Array(W * H * 4), K = [255 / 256 / 16777216, 255 / 256 / 65536, 255 / 256 / 256, 255 / 256];
  for (let q = de; q < a; q++) {
    __b.pose(Math.min(LONG - 1, q * BOUT + BOUT / 2), 2); const cachees = scene.children.filter(o => o.visible && o.name !== "decor" && o.name !== "ciel"); for (const o of cachees) o.visible = false;
    renderer.setRenderTarget(c1); renderer.render(scene, camera); for (const o of cachees) o.visible = true; renderer.setRenderTarget(c2); renderer.render(sc, camera); renderer.readRenderTargetPixels(c2, 0, 0, W, H, O); renderer.setRenderTarget(null);
    const e = new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).elements, A = camera.projectionMatrix.elements[10], B = camera.projectionMatrix.elements[14];
    for (let i = 0; i < n; i++) {
      const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], w = e[3] * x + e[7] * y + e[11] * z + e[15]; if (w < 2 || w > 260) continue; const u = (e[0] * x + e[4] * y + e[8] * z + e[12]) / w, v = (e[1] * x + e[5] * y + e[9] * z + e[13]) / w; if (Math.abs(u) > .98 || Math.abs(v) > .98) continue;
      const k = (Math.floor((v * .5 + .5) * H) * W + Math.floor((u * .5 + .5) * W)) * 4, d = (O[k] * K[0] + O[k + 1] * K[1] + O[k + 2] * K[2] + O[k + 3] * K[3]) / 255 / .99, prof = B / (A + d * 2 - 1); if (d >= .9999 || prof > w - .5 - w * .015) R[i * L + q - de] = 1; }
  }
  c1.dispose(); c2.dispose(); let s = ""; for (let i = 0; i < R.length; i += 32768) s += String.fromCharCode(...R.subarray(i, i + 32768)); return btoa(s); }"""


def voir(circuit, D, C, page=None):
    """de chaque bout de route, ce qui se voit vraiment ; page : une page déjà faite de ce circuit"""
    from essai import ouvrir, pas_a_pas
    if not page: import fabriquer; fabriquer.tout(ICI / "dist"); page = ICI / "dist" / ("" if circuit == "petit-col" else circuit)
    P = np.concatenate([np.c_[c[:, 0], c[:, 1] + {"pres": .45, "troncs": 1.4}.get(k, .25), c[:, 2]] for k, c in C.items()]).astype("f4"); L = int(np.ceil(D["n"] / BOUT))
    if D["mor"]: S = D["mor"]["suite"] + [[D["n"], 0]]; J = [(k, a // BOUT + (a > 0), min(L, z // BOUT + 1)) for (a, k), (z, _) in zip(S[:-1], S[1:]) if a < D["n"]]
    else: J = [(None, L * k // 3, L * (k + 1) // 3) for k in range(3)]
    X, Z, garde = D["R"]["x"], D["R"]["z"], ICI / "dist" / f"vie-{circuit}-vu.npz"; V = np.zeros((len(P), L), "u1")   # ce qui se voit est gardé : on ne le recalcule que si le décor a changé
    if garde.exists() and (g := np.load(garde))["P"].shape == P.shape and (g["P"] == P).all(): V = np.unpackbits(g["V"], axis=1)[:, :L]; print("  (vu : gardé)")
    else:
        def un(j):
            k, a, z = j; r = slice(a * BOUT, min(D["n"], z * BOUT), 12); I = np.nonzero(np.hypot(P[:, 0, None] - X[r], P[:, 2, None] - Z[r]).min(1) < 240)[0]; b = base64.b64encode(P[I].tobytes()).decode()
            with ouvrir("leger=1&diag=1&vent=0&cable=0&adversaires=0" + (f"&morceaux={k}" if k is not None else ""), dossier=page, taille=(640, 360)) as (p, _):
                p.set_default_timeout(600000)
                if D["mor"]: p.wait_for_function("k => MORCEAU.L[k] && MORCEAU.L[k].pret", arg=k)
                pas_a_pas(p); v = np.frombuffer(base64.b64decode(p.evaluate(JS, [b, a, z, BOUT])), "u1").reshape(len(I), z - a); print(f"  morceau {k} : {len(I)} endroits, bouts {a} à {z}", flush=True); return I, a, z, v
        with ThreadPoolExecutor(2) as T:
            for I, a, z, v in T.map(un, J): V[I, a:z] |= v
        np.savez_compressed(garde, P=P, V=np.packbits(V, axis=1))
    r, o = {}, 0
    for k, c in C.items(): r[k] = V[o:o + len(c)]; o += len(c)
    return r


# ---------------------------------------------------------------- les prés clos (Kiki, 25/12 : « les vaches, il faut qu'on les voie forcément derrière les clôtures »)
def dedans(P, x, z, marge=0.):
    """les points (x, z) dans le contour P, à plus de `marge` mètres de ses bords"""
    x, z = np.asarray(x, float), np.asarray(z, float); Q = np.roll(P, -1, 0); n = np.zeros(x.shape, bool); d = np.full(x.shape, 1e9)
    for (ax, az), (bx, bz) in zip(P, Q):
        n ^= ((az > z) != (bz > z)) & (x < (bx - ax) * (z - az) / ((bz - az) or 1e-9) + ax); ux, uz = bx - ax, bz - az; k = np.clip(((x - ax) * ux + (z - az) * uz) / (ux * ux + uz * uz), 0, 1); d = np.minimum(d, np.hypot(x - ax - k * ux, z - az - k * uz))
    return n & (d > marge)


def pres_clos(circuit, D, C, V, chercher=False):
    """les prés que le décor a fermés : deux pâtures sur la voie verte, trois au petit col (col_clos.py). chercher : là où l'on pourrait en fermer un, l'herbe libre, qu'on voit longtemps de la route, jamais collé à elle"""
    R = D["R"]; X = np.c_[R["x"], R["z"]]
    if circuit == "voie-verte":
        import voie_ouvrages as O
        n = np.c_[np.cos(R["h"]), np.sin(R["h"])]; return [dict(P=np.r_[X[a:b + 1:9] - n[a:b + 1:9] * O.PIQUETS, (X[a:b + 1:18] - n[a:b + 1:18] * l)[::-1]]) for a, b, l in O.PATURES]
    if not chercher: import col_clos; return [dict(P=np.array(P, float) * [1, -1]) for P in col_clos.CLOS]
    L, x0, z0 = D["libre"], D["x0"], D["z0"]; route = np.ones(L.shape, bool); route[np.clip(np.floor(X[:, 1] - z0).astype(int), 0, L.shape[0] - 1), np.clip(np.floor(X[:, 0] - x0).astype(int), 0, L.shape[1] - 1)] = False; loin = ndimage.distance_transform_edt(route)
    def en(T, P): i, j = np.floor(P[..., 0] - x0).astype(int), np.floor(P[..., 1] - z0).astype(int); ok = (i >= 0) & (j >= 0) & (i < L.shape[1]) & (j < L.shape[0]); return np.where(ok, T[np.clip(j, 0, L.shape[0] - 1), np.clip(i, 0, L.shape[1] - 1)], 0)
    c = C["pres"]; vu = V["pres"].sum(1); S = []; h = np.random.default_rng(12); I = np.nonzero((c[:, 5] > 20) & (c[:, 5] < 62) & (vu > 6))[0]
    for i in I:
        m = np.hypot(X[:, 0] - c[i, 0], X[:, 1] - c[i, 2]).argmin(); a = R["h"][m]; u, v = np.array([np.sin(a), -np.cos(a)]), np.array([np.cos(a), np.sin(a)]); q = c[i, [0, 2]]
        for l, p in ((58, 36), (48, 32), (40, 26), (34, 22)):
            G = np.stack(np.meshgrid(np.linspace(-.5, .5, l // 2), np.linspace(-.5, .5, p // 2), indexing="ij"), -1).reshape(-1, 2); K = q + G[:, :1] * l * u + G[:, 1:] * p * v
            if en(L, K).mean() < .9: continue
            T = np.array([(-.5, -.5), (.5, -.5), (.5, .5), (-.5, .5)]); T = q + T[:, :1] * l * u + T[:, 1:] * p * v; T = T + h.uniform(-2.5, 2.5, T.shape); B = np.concatenate([a_ + (b_ - a_) * np.linspace(0, 1, 60)[:, None] for a_, b_ in zip(T, np.roll(T, -1, 0))])
            if not all(en(L, B + d).all() for d in ((0, 0), (1, 0), (-1, 0), (0, 1), (0, -1))) or en(loin, B).min() < 9: continue
            k = dedans(T, c[:, 0], c[:, 2], 3); S.append((vu[k].mean() * (l * p) ** .35, m, T)); break
    S.sort(key=lambda s: -s[0]); pris = []
    for note, m, T in S:
        if all(min(abs(m - q), D["n"] - abs(m - q)) > 330 and np.hypot(*(T.mean(0) - o.mean(0))) > 95 for q, o in pris): pris.append((m, T)); print(f"  pré clos au mètre {m} : {round(np.hypot(*(T[1] - T[0])))} × {round(np.hypot(*(T[2] - T[1])))} m, note {note:.0f}")
        if len(pris) == 3: break
    return [dict(P=T) for m, T in sorted(pris, key=lambda q: q[0])]


CLASSES = {"pres": [(.34, lambda c: c[:, 5] < 9), (.36, lambda c: (c[:, 5] >= 9) & (c[:, 5] < 30)), (.30, lambda c: (c[:, 5] >= 30) & (c[:, 3] > 4))],   # le bord de la route, le pré, plus loin
           "eau": [(.4, lambda c: c[:, 3] < 2.6), (.6, lambda c: c[:, 3] >= 2.6)], "perchoirs": [(.75, lambda c: c[:, 3] < .14), (.25, lambda c: c[:, 3] >= .14)]}   # la rive, l'eau ; une barrière, un mur


def choisir(genre, C, V, D, espace, combien, clos=()):
    """garde des endroits bien répartis : près de la route, serrés ; loin, espacés"""
    R = D["R"]; ok = V.sum(1) >= 2; C, V = C[ok], V[ok]; rng = np.random.default_rng(3); pris = []; X = np.zeros((0, 2))
    for o in clos if genre == "pres" else ():   # dans un pré clos : des places partout, à l'écart de la clôture et de la route
        for i in rng.permutation(np.nonzero(dedans(o["P"], C[:, 0], C[:, 2], 4) & (C[:, 5] > 13))[0]):
            if not len(X) or np.hypot(*(X - C[i, [0, 2]]).T).min() > 7: pris.append(i); X = np.r_[X, [C[i, [0, 2]]]]
    for part, classe in CLASSES.get(genre, [(1, lambda c: np.ones(len(c), bool))]):
        n = 0; L = np.nonzero(classe(C))[0]
        for i in rng.permutation(L):
            if len(X) and (np.hypot(*(X - C[i, [0, 2]]).T) < espace * (1 + C[i, 5] / 45)).any(): continue
            pris.append(i); X = np.r_[X, [C[i, [0, 2]]]]; n += 1
            if n >= combien * part: break
    C, V = C[pris], V[pris]; d = np.hypot(C[:, 0, None] - R["x"], C[:, 2, None] - R["z"]); m = d.argmin(1); a, h = d.min(1), R["h"][m]; cote = np.sign((C[:, 0] - R["x"][m]) * np.cos(h) + (C[:, 2] - R["z"][m]) * np.sin(h)); o = np.argsort(m); return C[o], V[o], (a * cote)[o], m[o]


def soir(D, c, Q):
    """os : l'ombre au couchant et au clair de lune, là où l'atelier la connaît (le petit col) : le soleil bas n'éclaire pas les mêmes places"""
    if "soir" not in D: return {}
    H, W = D["sol"].shape; j, i = np.clip(np.floor(c[:, 2] - D["z0"]).astype(int), 0, H - 1), np.clip(np.floor(c[:, 0] - D["x0"]).astype(int), 0, W - 1); return dict(os=Q.tableau(np.round(D["soir"][j, i] * 15).astype("u1")))


def main(circuit, page=None):
    t = time.time(); D = lire(circuit); C = candidats(D); print(circuit, {k: len(c) for k, c in C.items()}, f"{time.time() - t:.0f} s", flush=True); V = voir(circuit, D, C, page); clos = pres_clos(circuit, D, C, V); print(f"  vu : {time.time() - t:.0f} s", flush=True); Q = emballage.Paquet(); S = {}; k_ = D["n"] / 2300
    j, i = np.nonzero(D["bois"]); arbres = np.ones(D["sol"].shape, bool); arbres[j, i] = False; arbres = ndimage.distance_transform_edt(arbres)
    for k, espace, n in (("pres", 5, 420), ("eau", 5, 260), ("perchoirs", 1.4, 260), ("troncs", 1.5, 200)):
        c, v, a, m = choisir(k, C[k], V[k], D, espace, int(n * k_), clos); pre = sum(((g + 1) * dedans(o["P"], c[:, 0], c[:, 2]) for g, o in enumerate(clos)), np.zeros(len(c), int)); dm = lambda x: Q.tableau(np.round(np.asarray(x), 1).astype("f4")); S[k] = dict(n=len(c), x=dm(c[:, 0]), y=Q.tableau(np.round(c[:, 1], 2).astype("f4")), z=dm(c[:, 2]), l=Q.tableau(np.clip(np.round(c[:, 3] * (100 if k in ("perchoirs", "troncs") else 10)), 0, 255).astype("u1")), o=Q.tableau(np.round(c[:, 4] * 15).astype("u1")), **soir(D, c, Q), d=dm(a), m=Q.tableau(m.astype("u2")), b=Q.tableau(np.clip(arbres[np.clip(np.floor(c[:, 2] - D["z0"]).astype(int), 0, arbres.shape[0] - 1), np.clip(np.floor(c[:, 0] - D["x0"]).astype(int), 0, arbres.shape[1] - 1)], 0, 255).astype("u1")), c=Q.tableau(pre.astype("u1")), v=Q.tableau(np.packbits(v, axis=1, bitorder="little").ravel())); print(f"  {k:10} {len(c)}" + (f", dont {(pre > 0).sum()} dans un pré clos" if pre.any() else ""))
    for o in clos:   # personne ne traverse une clôture
        for a, b in zip(o["P"], np.roll(o["P"], -1, 0)): q = a + (b - a) * np.linspace(0, 1, int(np.hypot(*(b - a)) * 3) + 2)[:, None]; D["libre"][np.clip(np.floor(q[:, 1] - D["z0"]).astype(int), 0, D["libre"].shape[0] - 1), np.clip(np.floor(q[:, 0] - D["x0"]).astype(int), 0, D["libre"].shape[1] - 1)] = False
    L = D["libre"]; h, w = L.shape; L = L[:h // 2 * 2, :w // 2 * 2]; L = L[::2, ::2] & L[1::2, ::2] & L[::2, 1::2] & L[1::2, 1::2]; libre = dict(x0=int(D["x0"]), z0=int(D["z0"]), pas=2, w=L.shape[1], h=L.shape[0], bits=Q.tableau(np.packbits(L.ravel(), bitorder="little")))
    B = np.nan_to_num(D["eau"], nan=-1)[:h // 4 * 4, :w // 4 * 4]; B = B.reshape(h // 4, 4, w // 4, 4).min((1, 3)) > 3.2; large = dict(x0=int(D["x0"]), z0=int(D["z0"]), pas=4, w=B.shape[1], h=B.shape[0], bits=Q.tableau(np.packbits(B.ravel(), bitorder="little")))   # là où une coque passe
    u = np.arange(0, D["n"], BOUT) + BOUT // 2; u = np.minimum(u, D["n"] - 1); M = D["maisons"]; maisons = np.packbits(np.array([len(M) > 0 and np.hypot(M[:, 0] - D["R"]["x"][q], M[:, 1] - D["R"]["z"][q]).min() < 48 for q in u]), bitorder="little")
    o = Q.ecrire(ICI / "coureur" / f"vie-lieux-{circuit}.gz", lieux=S, libre=libre, large=large, bout=BOUT, long=D["n"], maisons=Q.tableau(maisons), clos=[Q.tableau(np.round(o["P"], 2).astype("f4").ravel()) for o in clos]); np.savez_compressed(ICI / "dist" / f"vie-{circuit}.npz", libre=L, x0=D["x0"], z0=D["z0"], G=D["G"], obs=D["obs"], mare=D["eau"] >= 0, X=D["R"]["x"], Z=D["R"]["z"], **{k: C_[:, [0, 2]] for k, C_ in C.items()}, **{k + "_vu": v.sum(1) for k, v in V.items()}); print(f"  {o // 1024} Ko, {time.time() - t:.0f} s")


if __name__ == "__main__":
    A = [a for a in sys.argv[1:] if a[:2] != "--"]; page = next((a[7:] for a in sys.argv[1:] if a.startswith("--page=")), None)   # --page=dist/col-repeint : une page déjà faite
    for c in A or ["petit-col", "voie-verte"]: main(c, page and ICI / page)
