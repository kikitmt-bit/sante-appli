"""Essai du carnet : la photo en gros plan d'une bête, comme si l'on avait été à côté.   python outils/vie_carnet.py dossier renard heron@voie-verte herisson/nuit … [--k 0] [--page dist] [--recul 1]
Écrit <nom>-jeu.jpg (ce qu'on voyait en roulant) et <nom>-photo.jpg. Rien dans le jeu ne s'en sert : c'est pour juger sur images.
L'œil tourne autour de la bête, choisit l'angle où rien ne la cache, et ce qui est derrière elle devient flou, par tranches de distance."""
import argparse, base64, sys, zlib
from pathlib import Path
import cv2, numpy as np
ICI = Path(__file__).resolve().parent.parent; sys.path[:0] = [str(ICI), str(ICI / "outils")]
from essai import ouvrir, pas_a_pas
from vie_film import LIEU, SORTIR

PREPARER = r"""([recul, eclat, geste]) => { const HERBES = ["touffes", "fleurs", "jfeuilles", "jherbe"].map(k => MATIERES[k]).filter(Boolean);
  const f = FILM, L = f.sc.betes.filter(b => !b.absent), b = f.b = [...L].sort((a, c) => a.dMoi - c.dMoi)[0]; if (geste && b.E.postures[geste]) { b.aller(geste, .01); b.avancer(.1); }
  for (const c of L) { if (eclat) c.bain.set(.74, .74, .70); c.loin = 1; } const T = VIE.troupes.get(b.troupe), meme = L.filter(c => c.troupe === b.troupe).sort((x, y) => (y === b) - (x === b)); T.poser(meme); COUREUR.g.visible = false; BLOCS.toutes = true; f.T = T; if (eclat) T.matieres[0].uniforms.uOeil.value = -9;   // la nuit : un petit flash ; l'œil ne luit pas
  f.herbe = []; scene.traverse(o => { if (o.isMesh && [].concat(o.material).some(m => HERBES.includes(m))) f.herbe.push(o); });
  // la place qu'elle prend vraiment : ses points, pliés par ses os
  const o = b.E.formes.loin, P = deplierNombres(...o.a.aP), Q = deplierNombres(...o.a.aOs), n = o.a.aP[1], q = o.a.aOs[1], m = new Float32Array(b.E.n * 12); b.os(m, 0); const B = new THREE.Box3(), v = new THREE.Vector3(), pt = f.points = [];
  for (let i = 0; i < P.length / n; i++) { const w = P[i * n + 3] / 16384, r = [0, 0, 0]; for (const [os, p] of [[Q[i * q], w], [Q[i * q + 1], 1 - w]]) for (let k = 0; k < 3; k++) { const j = os * 12 + k * 4; r[k] += p * (m[j] * P[i * n] * b.E.pas + m[j + 1] * P[i * n + 1] * b.E.pas + m[j + 2] * P[i * n + 2] * b.E.pas + m[j + 3]); } B.expandByPoint(v.set(...r)); if (i % 7 === 0) pt.push(r); }
  f.c = B.getCenter(new THREE.Vector3()); f.t = B.getSize(new THREE.Vector3()); f.recul = recul; return {taille: f.t.toArray().map(x => +x.toFixed(2)), c: f.c.toArray().map(x => +x.toFixed(1)), cap: b.cap, a: b.a, etat: b.etat, n: L.length}; }"""
OEIL = r"""const f = FILM, b = f.b, viser = (a, h) => { const fov = 24, k = Math.tan(fov * Math.PI / 360), asp = __b.W / __b.H; let d = 1; const R = Math.max(f.t.y / 2 / k, Math.hypot(f.t.x, f.t.z) / 2 / k / asp) * 1.45 * f.recul + .25; d = R; const x = f.c.x + Math.sin(a) * d * Math.cos(h), z = f.c.z + Math.cos(a) * d * Math.cos(h), y = Math.max(f.c.y + Math.sin(h) * d, hauteur(x, z) + Math.min(.35, .12 + d * .05));
    camera.position.set(x, y, z); camera.up.set(0, 1, 0); camera.lookAt(f.c.x, f.c.y + f.t.y * .06, f.c.z); camera.fov = fov; camera.near = .05; camera.updateProjectionMatrix(); camera.updateMatrixWorld(); return camera.position.distanceTo(f.c); },
  pixels = () => { const gl = renderer.getContext(), A = new Uint8Array(__b.W * __b.H * 4); gl.readPixels(0, 0, __b.W, __b.H, gl.RGBA, gl.UNSIGNED_BYTE, A); return A; };"""
# l'angle : de trois quarts avant, la bête entière, le soleil plutôt dans le dos ; « cachée » se compte en points
CHOISIR = "([nu]) => { " + OEIL + r""" const L = [], V0 = f.herbe.map(o => o.visible); if (nu) f.herbe.forEach(o => o.visible = false); for (const e of [.7, -.7, 1.1, -1.1, 1.55, -1.55, .3, -.3]) for (const h of [.10, .24]) { const a = b.cap + e; viser(a, h); f.T.g.visible = true; dessiner(); const A = pixels(); f.T.g.visible = false; dessiner(); const B = pixels(); f.T.g.visible = true; let vu = 0; for (let i = 0; i < A.length; i += 16) if (Math.abs(A[i] - B[i]) + Math.abs(A[i + 1] - B[i + 1]) + Math.abs(A[i + 2] - B[i + 2]) > 24) vu++;
    const M = scene.children.map(o => o.visible); scene.children.forEach(o => o.visible = o === f.T.g); dessiner(); const C = pixels(); f.T.g.visible = false; dessiner(); const D = pixels(); scene.children.forEach((o, i) => o.visible = M[i]); f.T.g.visible = true; let tout = 0; for (let i = 0; i < C.length; i += 16) if (Math.abs(C[i] - D[i]) + Math.abs(C[i + 1] - D[i + 1]) + Math.abs(C[i + 2] - D[i + 2]) > 24) tout++;
    const s = AMBIANCE.cle === "nuit" ? 0 : .12 * Math.sin(a) * SOLEIL_ICI[0] + .12 * Math.cos(a) * SOLEIL_ICI[1]; L.push({a, h, e, part: +(vu / Math.max(1, tout)).toFixed(2), n: Math.min(vu / Math.max(1, tout), .95) - .16 * Math.abs(Math.abs(e) - .85) + s - (h > .2 ? .02 : 0)}); }
  L.sort((x, y) => y.n - x.n); f.mieux = L[0]; f.herbe.forEach((o, i) => o.visible = V0[i]); return L.slice(0, 4); }"""
TRANCHE = "async ([k, nu]) => { " + OEIL + r""" const d = viser(f.mieux.a, f.mieux.h), r = Math.hypot(f.t.x, f.t.z) / 2; camera.near = [.05, d + r * 1.15, d * 1.9 + r, d * 4 + r, d * 12 + r][k]; camera.updateProjectionMatrix(); f.T.g.visible = k === 0; if (TACHES_VIE.o) TACHES_VIE.o.visible = true; const V = f.herbe.map(o => o.visible); if (nu) f.herbe.forEach(o => o.visible = false); dessiner(); f.herbe.forEach((o, i) => o.visible = V[i]); """ + SORTIR


def flou(T, nu):
    """T : l'image entière, puis la même sans ce qui est plus près que chaque tranche ; du plus loin au plus près, chaque tranche sur le flou de la suivante"""
    H = T[0].shape[0]; fond = cv2.GaussianBlur(T[-1].astype("f4"), (0, 0), H * .013)
    for k, s in ((3, .0095), (2, .006), (1, .003), (0, 0)):
        m = (np.abs(T[k].astype(int) - (nu if k == 0 and nu is not None else T[k + 1])).sum(2) > 4).astype("f4"); m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((5, 5)))
        im = T[k].astype("f4")
        if s:   # sa couleur ne vient que de ses propres points ; pleine jusqu'à son bord, sinon un filet clair marque la coupe entre deux tranches
            q = cv2.GaussianBlur(m, (0, 0), H * s); c = cv2.GaussianBlur(im * m[..., None], (0, 0), H * s) / np.maximum(q, 1e-3)[..., None]; q = np.clip(q * 2, 0, 1)[..., None]; fond = fond * (1 - q) + c * q
        else: q = cv2.GaussianBlur(m, (0, 0), .9)[..., None]; fond = fond * (1 - q) + im * q
    return fond.clip(0, 255).astype("u1")



def reflet(I, B, y):
    """une bête dans l'eau (B : la même image sans elle, y : la ligne de l'eau) : son reflet, qui ondule et s'efface, et un rond autour des pattes"""
    H, W = I.shape[:2]; m = (np.abs(I.astype(int) - B).sum(2) > 24).astype("f4"); Y, X = np.mgrid[0:H, 0:W].astype("f4"); d = np.maximum(Y - y, 0); mx = X + np.sin(d / H * 95 + np.sin(X / W * 5)) * (H * .0012 + d * .035); my = y - d * 1.12
    c = cv2.remap(I * m[..., None], mx, my, cv2.INTER_LINEAR); a = cv2.remap(m, mx, my, cv2.INTER_LINEAR); a = cv2.GaussianBlur(a * (Y > y) * np.clip(1 - d / (H * .55), 0, 1) * .5, (0, 0), 1.3)[..., None]; c = cv2.GaussianBlur(c.astype("f4"), (0, 0), 1.3); o = I.astype("f4"); o = o * (1 - a) + c * a * .85
    P = np.argwhere(m[int(y) - 14:int(y) + 2] > 0)
    if len(P):
        cx, l = P[:, 1].mean(), np.ptp(P[:, 1]) / 2 + H * .02
        for k, f in ((1.3, .5), (2.3, .28)): e = np.abs(np.hypot((X - cx) / (l * k), (Y - y) / (l * k * .17)) - 1) * l * k * .17; w = (np.clip(1.6 - e / (H / 960), 0, 1) * f * (1 - m))[..., None]; o = o * (1 - w) + np.array([225, 215, 195]) * w
    return o.clip(0, 255).astype("u1")


if __name__ == "__main__":
    A = argparse.ArgumentParser(); A.add_argument("dossier"); A.add_argument("scenes", nargs="+"); A.add_argument("--k", type=int, default=0); A.add_argument("--page", default="dist"); A.add_argument("--recul", type=float, default=1); A.add_argument("--geste", default=""); A.add_argument("--h", type=int, default=960); a = A.parse_args(); D = Path(a.dossier); D.mkdir(parents=True, exist_ok=True)
    for q in a.scenes:
        nom, _, amb = q.partition("/"); nom, _, c = nom.partition("@"); c, _, m = c.partition(":"); amb = amb or "jour"
        with ouvrir(f"leger=1&diag=1&vent=0&cable=0&adversaires=0&vie=1&ciel=beau&ambiance={amb}&morceaux={m or 0}", dossier=ICI / a.page / (c if c != "petit-col" else ""), taille=(a.h * 3 // 2, a.h)) as (p, _):
            p.wait_for_function("k => MORCEAU.L[k] && MORCEAU.L[k].pret", arg=int(m or 0)); p.wait_for_function("VIE.L"); pas_a_pas(p)
            r = p.evaluate(LIEU, [nom, a.k, 6, 3])
            if not r: print(nom, ": rien trouvé", p.evaluate("__erreurs")); continue
            W, H = p.evaluate("[__b.W, __b.H]"); lire = lambda js, arg=None: np.frombuffer(zlib.decompress(base64.b64decode(p.evaluate(js, arg))), np.uint8).reshape(H, W, 3)[::-1, :, ::-1]
            cv2.imwrite(str(D / f"{nom}{a.k}-jeu.jpg"), lire("async () => { S.s = FILM.s; __b.image(); S.s = FILM.s; dessiner(); " + SORTIR), [cv2.IMWRITE_JPEG_QUALITY, 90])
            p.evaluate("() => { window.SOLEIL_ICI = (v => [v.x || 0, v.z || 0])((CIEL.versAstre || new THREE.Vector3()).clone().normalize()); }"); print(nom, r, p.evaluate(PREPARER, [a.recul, int(amb == "nuit"), a.geste]), flush=True); L = p.evaluate(CHOISIR, [False]); nu = L[0]["part"] < .92; L = p.evaluate(CHOISIR, [True]) if nu else L; print("  angles", L, "| herbe devant ôtée" if nu else "", flush=True)
            T = [lire(TRANCHE, [k, nu and k == 0]).copy() for k in range(5)]; I = flou(T, lire(TRANCHE, [1, True]).copy() if nu else None)
            if p.evaluate("FILM.sc.F.genre") == "eau":
                B = lire("async () => { " + OEIL[OEIL.index("const f"):] + " viser(f.mieux.a, f.mieux.h); f.T.g.visible = false; dessiner(); f.T.g.visible = true; " + SORTIR).copy(); m = np.abs(T[0].astype(int) - B).sum(2) > 24; I = reflet(I, np.where(m[..., None], 255 - I, I), float(np.argwhere(m.any(1)).max()))
            cv2.imwrite(str(D / f"{nom}{a.k}-photo.jpg"), I, [cv2.IMWRITE_JPEG_QUALITY, 92]); cv2.imwrite(str(D / f"{nom}{a.k}-net.jpg"), T[0]); print("  erreurs", p.evaluate("__erreurs"), flush=True)
