"""Essai du carnet : la photo en gros plan d'une bête, comme si l'on avait été à côté.   python outils/vie_carnet.py dossier renard heron@voie-verte herisson/nuit … [--k 0] [--page dist] [--recul 1]
Écrit <nom>-jeu.jpg (ce qu'on voyait en roulant) et <nom>-photo.jpg. Rien dans le jeu ne s'en sert : c'est pour juger sur images.
L'œil tourne autour de la bête, choisit l'angle où rien ne la cache, et ce qui est derrière elle devient flou, par tranches de distance."""
import argparse, base64, sys, zlib
from pathlib import Path
import cv2, numpy as np
ICI = Path(__file__).resolve().parent.parent; sys.path[:0] = [str(ICI), str(ICI / "outils")]
from essai import ouvrir, pas_a_pas
from vie_film import LIEU, SORTIR

PREPARER = r"""([recul, eclat, geste, robe]) => { if (FILM.sc.nom === "grues") for (const b of FILM.sc.betes) b.y += 160;   // si haut et si loin qu'une montagne peut les couper : la photo les monte en plein ciel
  const HERBES = ["touffes", "fleurs", "jfeuilles", "jherbe", "feuilles", "lisseFeuilles"].map(k => MATIERES[k]).filter(Boolean);
  const f = FILM, L = f.sc.betes.filter(b => !b.absent), b = f.b = (b => b.coque || b)([...L].sort((a, c) => a.dMoi - c.dMoi)[0]); 
  // la tête haute : une bête qui mange ou cache sa tête la relève pour la photo
  const mieux = geste || {picore: "perche", barbote: "nage", boit: "nage", dort: "nage", plonge: "nage", repos: "debout", tombe: "debout", brouter: "debout", tournee: "couche"}[b.a] || (b.E.nom === "papillon" && "pose"); if (robe) b.robe = Object.keys(b.E.robes).indexOf(robe);
  if (b.E.nom === "papillon") { b.y = hauteur(b.x, b.z) + .16 * b.taille; b.marche = 0; b.roulis = 0; }   // posé sur sa fleur, à la hauteur de l'herbe
  if (mieux && b.E.postures[mieux]) b.aller(mieux, .01); b.t = 1; b.avancer(0);   // t = 1 : le geste fini, jamais à mi-chemin
  for (const c of L) { if (eclat) c.bain.set(.74, .74, .70); if (c === b) c.loin = .05; } const T = VIE.troupes.get(b.troupe), meme = L.filter(c => c.troupe === b.troupe).sort((x, y) => (y === b) - (x === b)); const R = b.troupe === "aviron" && VIE.troupes.get("rameur"); if (R) { const q = L.filter(c => c.coque === b); for (const c of q) c.loin = 1; R.poser(q); T.g.add(R.g); }   // le bateau et ses rameurs ne font qu'un
  for (const t of VIE.troupes.values()) if (t !== T && t !== R) t.poser([]); T.poser([b]); f.meme = meme; COUREUR.g.visible = false; BLOCS.toutes = true; f.T = T; if (eclat) T.matieres[0].uniforms.uOeil.value = -9;   // la nuit : un petit flash ; l'œil ne luit pas
  f.herbe = []; scene.traverse(o => { if (o.isMesh && [].concat(o.material).some(m => HERBES.includes(m))) f.herbe.push(o); });
  // la place qu'elle prend vraiment : ses points, pliés par ses os
  const o = b.E.formes.loin, P = deplierNombres(...o.a.aP), Q = deplierNombres(...o.a.aOs), n = o.a.aP[1], q = o.a.aOs[1], m = new Float32Array(b.E.n * 12); b.os(m, 0); const B = new THREE.Box3(), v = new THREE.Vector3(), pt = f.points = [];
  for (let i = 0; i < P.length / n; i++) { const w = P[i * n + 3] / 16384, r = [0, 0, 0]; for (const [os, p] of [[Q[i * q], w], [Q[i * q + 1], 1 - w]]) for (let k = 0; k < 3; k++) { const j = os * 12 + k * 4; r[k] += p * (m[j] * P[i * n] * b.E.pas + m[j + 1] * P[i * n + 1] * b.E.pas + m[j + 2] * P[i * n + 2] * b.E.pas + m[j + 3]); } B.expandByPoint(v.set(...r)); if (i % 7 === 0) pt.push(r); }
  f.c = B.getCenter(new THREE.Vector3()); f.t = B.getSize(new THREE.Vector3()); f.recul = recul; f.vole = ["milan", "hirondelle", "grue"].includes(b.E.nom); f.eau = []; scene.traverse(o => { if (o.isMesh && (/^eau|riviere|mer$/.test(o.name) || o.material === MATIERES.eau)) f.eau.push(o); }); return {taille: f.t.toArray().map(x => +x.toFixed(2)), c: f.c.toArray().map(x => +x.toFixed(1)), cap: b.cap, a: b.a, etat: b.etat, n: L.length}; }"""
OEIL = r"""const f = FILM, b = f.b, viser = (a, h) => { const fov = 24, k = Math.tan(fov * Math.PI / 360), asp = __b.W / __b.H; let d = 1; const R = Math.max(f.t.y / 2 / k, Math.hypot(f.t.x, f.t.z) / 2 / k / (f.vole ? 1.1 : asp)) * (b.E.nom === "papillon" ? 1.3 : 1.45) * f.recul + (b.E.nom === "papillon" ? .02 : .25); d = R; const x = f.c.x + Math.sin(a) * d * Math.cos(h), z = f.c.z + Math.cos(a) * d * Math.cos(h), y = Math.max(f.c.y + Math.sin(h) * d, hauteur(x, z) + Math.min(.35, .12 + d * .05));
    camera.position.set(x, y, z); camera.up.set(0, 1, 0); camera.lookAt(f.c.x, f.c.y + f.t.y * .06, f.c.z); camera.fov = fov; camera.near = .05; camera.updateProjectionMatrix(); camera.updateMatrixWorld(); return camera.position.distanceTo(f.c); },
  pixels = () => { const gl = renderer.getContext(), A = new Uint8Array(__b.W * __b.H * 4); gl.readPixels(0, 0, __b.W, __b.H, gl.RGBA, gl.UNSIGNED_BYTE, A); return A; };"""
# l'angle : de trois quarts avant, la bête entière, le soleil plutôt dans le dos ; « cachée » se compte en points
CHOISIR = "([nu]) => { " + OEIL + r""" const L = [], V0 = f.herbe.map(o => o.visible); if (nu) f.herbe.forEach(o => o.visible = false); for (const e of [.7, -.7, 1.1, -1.1, 1.55, -1.55, .3, -.3]) for (const h of b.E.nom === "papillon" ? [.75, .95] : f.vole ? [-.6, -.4, -.2] : [.10, .24]) { const a = b.cap + e; viser(a, h); f.T.g.visible = true; dessiner(); const A = pixels(); f.T.g.visible = false; dessiner(); const B = pixels(); f.T.g.visible = true; let vu = 0; for (let i = 0; i < A.length; i += 16) if (Math.abs(A[i] - B[i]) + Math.abs(A[i + 1] - B[i + 1]) + Math.abs(A[i + 2] - B[i + 2]) > 24) vu++;
    const M = scene.children.map(o => o.visible); scene.children.forEach(o => o.visible = o === f.T.g); dessiner(); const C = pixels(); f.T.g.visible = false; dessiner(); const D = pixels(); scene.children.forEach((o, i) => o.visible = M[i]); f.T.g.visible = true; let tout = 0; for (let i = 0; i < C.length; i += 16) if (Math.abs(C[i] - D[i]) + Math.abs(C[i + 1] - D[i + 1]) + Math.abs(C[i + 2] - D[i + 2]) > 24) tout++;
    const s = AMBIANCE.cle === "nuit" ? 0 : .12 * Math.sin(a) * SOLEIL_ICI[0] + .12 * Math.cos(a) * SOLEIL_ICI[1]; L.push({a, h, e, tout, part: +(vu / Math.max(1, tout)).toFixed(2), n: Math.min(vu / Math.max(1, tout), .95) - .16 * Math.abs(Math.abs(e) - .85) + s - (h > .2 ? .02 : 0)}); }
  if (f.vole) { const M = Math.max(...L.map(q => q.tout)); for (const q of L) q.n += .5 * q.tout / M; }   // en vol : jamais par la tranche, on voit le dessous des ailes
 
  L.sort((x, y) => y.n - x.n); f.mieux = L[0];
  // les autres du groupe : seulement ceux qui sont derrière elle, jamais devant ni collés à l'objectif ; dans l'eau (son reflet) ou petite (l'autre se perd dans l'herbe), elle seule
  const d = viser(L[0].a, L[0].h), r = Math.hypot(f.t.x, f.t.z) / 2, X = camera.position; f.T.poser([b, ...(f.sc.F.genre === "eau" || !f.vole && r < .6 ? [] : f.meme.filter(c => c !== b && Math.hypot(c.x - X.x, c.y - X.y, c.z - X.z) > d + r * 1.6))]); f.herbe.forEach((o, i) => o.visible = V0[i]); return L.slice(0, 4); }"""
TRANCHE = "async ([k, nu, sans, sansEau]) => { " + OEIL + r""" const d = viser(f.mieux.a, f.mieux.h), r = Math.hypot(f.t.x, f.t.z) / 2; camera.near = [.05, d + r * 1.15, d * 1.9 + r, d * 4 + r, d * 12 + r, Math.max(.05, d - r * 1.05)][k]; camera.updateProjectionMatrix(); f.T.g.visible = (k === 0 || k === 5) && !sans; if (sansEau) f.eau.forEach(o => o.visible = false); if (TACHES_VIE.o) TACHES_VIE.o.visible = true; const V = f.herbe.map(o => o.visible); if (nu) f.herbe.forEach(o => o.visible = false); dessiner(); f.herbe.forEach((o, i) => o.visible = V[i]); f.T.g.visible = true; f.eau.forEach(o => o.visible = true); """ + SORTIR


def ecart(A, B, s=4):
    """où deux images diffèrent, sans les miettes de quelques points"""
    m = (np.abs(A.astype(int) - B).sum(2) > s).astype("u1"); n, q, st, _ = cv2.connectedComponentsWithStats(m, connectivity=8); garde = st[:, 4] >= A.shape[0] ** 2 / 15000; garde[0] = False; return garde[q]


def flou(T, nu1, seche, fort=1):
    """T : l'image, puis la même sans ce qui est plus près que chaque tranche ; du plus loin au plus près, chaque tranche sur le flou de la suivante.
    La tranche de la bête : le sol et elle, sans plantes ; puis (sauf si elles la cachaient, `seche`) les plantes à sa hauteur : jamais un brin flou collé à l'objectif"""
    H = T[0].shape[0]; fond = cv2.GaussianBlur(T[4].astype("f4"), (0, 0), H * .013 * fort); T = list(T); m0 = ecart(T[0], nu1)
    if seche is not None: h = ecart(T[5], seche) & ecart(T[5], T[1]); T[0] = np.where(h[..., None], T[5], T[0]); m0 |= h
    for k, s in ((3, .0095), (2, .006), (1, .003), (0, 0)):
        m = (m0 if k == 0 else ecart(T[k], T[k + 1])).astype("f4"); m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((5, 5)))
        if k > 1: m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((4, 4)))
        im = T[k].astype("f4")
        if s:   # sa couleur ne vient que de ses propres points ; pleine jusqu'à son bord, sinon un filet clair marque la coupe entre deux tranches
            q = cv2.GaussianBlur(m, (0, 0), H * s * fort); c = cv2.GaussianBlur(im * m[..., None], (0, 0), H * s * fort) / np.maximum(q, 1e-3)[..., None]; q = np.clip(q * 2, 0, 1)[..., None]; fond = fond * (1 - q) + c * q
        else: q = cv2.GaussianBlur(m, (0, 0), .9)[..., None]; fond = fond * (1 - q) + im * q
    return fond.clip(0, 255).astype("u1")


def onde(I, eau, bete, graine=3):
    """l'eau de près : la berge d'en face s'y reflète, et des rides à plat, plus serrées au loin"""
    H, W = I.shape[:2]; eau = cv2.morphologyEx(eau.astype("u1"), cv2.MORPH_CLOSE, np.ones((9, 9))) > 0; col = eau.any(0)
    if col.sum() < W * .3: return I
    haut = np.where(col, eau.argmax(0), 0).astype("f4"); x = np.arange(W); p = np.polyfit(x[col], haut[col], 2); bord = np.minimum(np.polyval(p, x), H * .8).astype("f4"); Y, X = np.mgrid[0:H, 0:W].astype("f4"); d = np.maximum(Y - bord, 0)
    F = I.astype("f4"); sans = cv2.inpaint(cv2.resize(I, (W // 4, H // 4)), cv2.resize(cv2.dilate(bete.astype("u1"), np.ones((9, 9))), (W // 4, H // 4), interpolation=cv2.INTER_NEAREST), 5, cv2.INPAINT_TELEA); sans = cv2.GaussianBlur(cv2.resize(sans, (W, H)), (0, 0), H * .008)
    M = cv2.remap(sans.astype("f4"), X + np.sin(d / H * 120) * d * .03, np.maximum(bord - 3 - d * .8, 0), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT); w = (.42 * np.clip(1 - d / (H * .62), 0, 1))[..., None]; o = F * (1 - w) + (M * .62 + np.array([62, 48, 30]) * .38) * w
    g = np.random.default_rng(graine); Z = np.clip((Y - bord.min()) / H, .02, 1); u, v = (X / W - .5) / (Z + .25) * 3, 1 / (Z + .25) * 7; bruit = sum(a * np.sin(u * p1 + v * p2 + p3 + 1.4 * np.sin(u * p2 * .3 + p3)) for a, p1, p2, p3 in zip([1, .8, .7, .6, .5], g.uniform(1.2, 4.5, 5), g.uniform(6, 15, 5), g.uniform(0, 6, 5)))
    b = cv2.GaussianBlur(bruit.astype("f4"), (0, 0), 1.2); pres = np.clip(d / (H * .05), 0, 1); sombre, clair = pres * np.clip((b - 1.35) * 5, 0, 1), pres * np.clip((-b - 1.75) * 5, 0, 1); o = o * (1 - .20 * sombre[..., None]) + (np.array([205, 196, 172]) - o) * .26 * clair[..., None]
    q = cv2.GaussianBlur((eau & ~bete).astype("f4"), (0, 0), 1)[..., None]; return (F * (1 - q) + o * q).clip(0, 255).astype("u1")


def reflet(I, m, y):
    """une bête dans l'eau (m : ses points, y : la ligne de l'eau) : son reflet, qui ondule et s'efface, et un rond autour des pattes"""
    H, W = I.shape[:2]; m = m.astype("f4"); Y, X = np.mgrid[0:H, 0:W].astype("f4"); d = np.maximum(Y - y, 0); mx = X + np.sin(d / H * 95 + np.sin(X / W * 5)) * (H * .0012 + d * .035); my = y - d * 1.12
    c = cv2.remap(I * m[..., None], mx, my, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT); a = cv2.remap(m, mx, my, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT); a = cv2.GaussianBlur(a * (Y > y) * np.clip(1 - d / (H * .55), 0, 1) * .5, (0, 0), 1.3)[..., None]; c = cv2.GaussianBlur(c.astype("f4"), (0, 0), 1.3); o = I.astype("f4"); o = o * (1 - a) + c * a * .85
    P = np.argwhere(m[int(y) - 14:int(y) + 2] > 0)
    if len(P):
        cx, l = P[:, 1].mean(), np.ptp(P[:, 1]) / 2 + H * .02
        for k, f in ((1.3, .5), (2.3, .28)): e = np.abs(np.hypot((X - cx) / (l * k), (Y - y) / (l * k * .17)) - 1) * l * k * .17; w = (np.clip(1.6 - e / (H / 960), 0, 1) * f * (1 - m))[..., None]; o = o * (1 - w) + np.array([225, 215, 195]) * w
    return o.clip(0, 255).astype("u1")


if __name__ == "__main__":
    A = argparse.ArgumentParser(); A.add_argument("dossier"); A.add_argument("scenes", nargs="+"); A.add_argument("--k", type=int, default=0); A.add_argument("--page", default="dist"); A.add_argument("--recul", type=float, default=1); A.add_argument("--geste", default=""); A.add_argument("--robe", default=""); A.add_argument("--h", type=int, default=960); a = A.parse_args(); D = Path(a.dossier); D.mkdir(parents=True, exist_ok=True)
    for q in a.scenes:
        nom, _, amb = q.partition("/"); nom, _, c = nom.partition("@"); c, _, m = c.partition(":"); amb = amb or "jour"
        with ouvrir(f"leger=1&diag=1&vent=0&cable=0&adversaires=0&vie=1&ciel=beau&ambiance={amb}&morceaux={m or 0}", dossier=ICI / a.page / (c if c != "petit-col" else ""), taille=(a.h * 3 // 2, a.h)) as (p, _):
            p.wait_for_function("k => MORCEAU.L[k] && MORCEAU.L[k].pret", arg=int(m or 0)); p.wait_for_function("VIE.L"); pas_a_pas(p)
            r = p.evaluate(LIEU, [nom, a.k, 6, 3])
            if not r: print(nom, ": rien trouvé", p.evaluate("__erreurs")); continue
            W, H = p.evaluate("[__b.W, __b.H]"); lire = lambda js, arg=None: np.frombuffer(zlib.decompress(base64.b64decode(p.evaluate(js, arg))), np.uint8).reshape(H, W, 3)[::-1, :, ::-1]
            cv2.imwrite(str(D / f"{nom}{a.robe or a.k}-jeu.jpg"), lire("async () => { S.s = FILM.s; __b.image(); S.s = FILM.s; dessiner(); " + SORTIR), [cv2.IMWRITE_JPEG_QUALITY, 90])
            p.evaluate("() => { window.SOLEIL_ICI = (v => [v.x || 0, v.z || 0])((CIEL.versAstre || new THREE.Vector3()).clone().normalize()); }"); print(nom, r, p.evaluate(PREPARER, [a.recul, int(amb == "nuit"), a.geste, a.robe]), flush=True); L = p.evaluate(CHOISIR, [False]); petit = nom == "papillons"; nu = petit or L[0]["part"] < .92; L = p.evaluate(CHOISIR, [True]) if nu else L; print("  angles", L, "| herbe devant ôtée" if nu else "", flush=True)
            t = lambda *x: lire(TRANCHE, (list(x) + [False] * 4)[:4]).copy(); T = [t(0, True)] + [t(k) for k in (1, 2, 3, 4)]; seche = None if nu else t(5, True)
            if not nu: T.append(t(5))
            I = flou(T, t(1, True), seche, 3 if petit else 1)   # petit : si près, l'herbe derrière n'est plus que des taches de couleur
            if p.evaluate("FILM.sc.F.genre") == "eau":
                B = t(0, True, True); m = ecart(T[0], B, 24); eau = ecart(B, t(0, True, True, True), 12) & ~m; I = onde(I, eau, m); I = reflet(I, m, float(np.argwhere(m.any(1)).max()))
            cv2.imwrite(str(D / f"{nom}{a.robe or a.k}-photo.jpg"), I, [cv2.IMWRITE_JPEG_QUALITY, 92]); print("  erreurs", p.evaluate("__erreurs"), flush=True)
