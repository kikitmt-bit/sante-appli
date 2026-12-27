"""Filmer la nature : la vue du jeu en roulant, puis la même bête de près.   python outils/vie_film.py dossier vaches heron@voie-verte herisson/nuit … [--page dist] [--k 0] [--qui vache_couchee] [--jeu 3] [--pres 4]
Écrit <nom>.mp4 (1280 × 720, 30 images par seconde) et <nom>.jpg ; ffmpeg dans le PATH. k : un autre endroit tiré au sort. morceau : @voie-verte:2"""
import argparse, base64, subprocess, sys, zlib
from pathlib import Path
import cv2, numpy as np
ICI = Path(__file__).resolve().parent.parent; sys.path[:0] = [str(ICI), str(ICI / "outils")]
from essai import ouvrir, pas_a_pas

LIEU = r"""async ([nom, k, v, jeu]) => {
  const F = SCENES[nom], L = VIE.L, vrai = renderer.render, rien = function (s, c) { if (renderer.getRenderTarget()) vrai.call(renderer, s, c); }; S.mode = "essai"; enVue = () => false; VIE.voulue = true; VIE.troupeau = F.clos ? {nom, clos: k % L.clos.length, robe: k, n: 5 + k * 7, petit: k % 2 === 0, dans: 1e9} : null; VIE.prochain = 1e9; VIE.rares = []; VIE.scenes = []; for (const t of VIE.troupes.values()) t.poser([]);
  const zones = PARAMS.has("morceaux") ? MORCEAUX.suite.map(([m, q], i) => [m, MORCEAUX.suite[i + 1] ? MORCEAUX.suite[i + 1][0] : LONG, q]).filter(z => +PARAMS.get("morceaux") === z[2]) : [[0, LONG]];
  let g = 7919 + nom.length * 31; Math.random = () => (g = (g * 16807) % 2147483647) / 2147483647; const P = [], loin = Math.max(9, (F.fuit || 0) + 4);
  // beaucoup de places tirées au sort, et pour chacune l'endroit de la route d'où la bête se voit le mieux ; la plus belle d'abord
  for (let e = 0; e < 160; e++) { const z = zones[Math.floor(Math.random() * zones.length)]; S.s = z[0] + Math.random() * Math.max(1, z[1] - z[0] - 260); const lieu = lieuPour(F); if (!lieu || lieu.m > z[1] - 10 || P.some(q => q.lieu.i === lieu.i)) continue;
    const G = L.lieux[lieu.genre]; let best = null; for (let q = 0; q < L.bouts; q++) { if (!seVoitDe(G, lieu.i, q)) continue; const s = q * L.bout + 4, a = at(s), d = Math.hypot(a.x - lieu.x, a.z - lieu.z), cote = Math.abs((lieu.x - a.x) * Math.cos(a.h) + (lieu.z - a.z) * Math.sin(a.h)) / d; let vu = 0; for (let j = 1; j < 4; j++) vu += !!seVoitDe(G, lieu.i, q - j); const n = Math.abs(d - loin) + Math.max(0, cote - .42) * 200 + (3 - vu) * 6; if (!best || n < best.n) best = {n, s, d}; } if (best && best.s > v * jeu + 40) P.push({lieu, ...best}); }
  P.sort((a, b) => a.n - b.n); renderer.render = rien;
  for (const q of P.slice(k, k + 12)) { const de = q.s - v * jeu * .9; VIE.scenes = []; __b.pose(de - 30, 6); nouvelleScene(nom, q.lieu); const sc = VIE.scenes[0]; for (let i = 0; i < 400 && !sc.pret && VIE.scenes.includes(sc); i++) { await new Promise(r => setTimeout(r, 15)); __b.image(); } if (!sc.pret || !sc.betes.length) continue;
    while (S.s < de) { const s0 = S.s; S.v = v; __b.image(); S.s = (s0 + v * .034) % LONG; } renderer.render = vrai; window.FILM = {sc, s: S.s, m: q.lieu.m}; return {s: Math.round(S.s), n: sc.betes.length, m: Math.round(q.lieu.m), d: Math.round(q.d), places: P.length}; }
  renderer.render = vrai; return null; }"""
SORTIR = """const gl = renderer.getContext(), W = __b.W, H = __b.H, A = new Uint8Array(W * H * 4); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, A); const B = new Uint8Array(W * H * 3); for (let i = 0, j = 0; i < A.length; i += 4) { B[j++] = A[i]; B[j++] = A[i + 1]; B[j++] = A[i + 2]; }
  const z = new Uint8Array(await new Response(new Blob([B]).stream().pipeThrough(new CompressionStream("deflate"))).arrayBuffer()); let o = ""; for (let i = 0; i < z.length; i += 32768) o += String.fromCharCode(...z.subarray(i, i + 32768)); return btoa(o); }"""
# __b.image fait déjà avancer le vélo : on fixe sa place, sinon il roule deux fois trop vite
JEU = "async ([v]) => { const s0 = S.s; S.v = v; __b.image(); S.s = (s0 + v * .034) % LONG; dessiner(); " + SORTIR
# de près : la caméra suit la bête la plus belle à voir ; le cycliste, lui, reste où il est ; avec --fuite 1, à mi-film, il arrive à côté
PRES = """async ([i, n, recul, fuite, phare, vise, qui]) => { const f = FILM, L = f.sc.betes.filter(b => !b.absent); if (!f.b || f.b.absent) f.b = (qui && L.find(b => b.troupe === qui)) || [...L].sort((a, b) => a.dMoi - b.dMoi)[0] || f.b || f.sc.betes[0]; const b = f.b, R = renderer.render; renderer.render = function (s, c) { if (renderer.getRenderTarget()) R.call(renderer, s, c); };
  if (phare && i === 0) S.s = f.m - phare; if (fuite && i === Math.round(n * .5)) S.s = f.m; __b.image(); COUREUR.g.visible = false; const r = Math.max(.12, (b.E.long || 1.2 * (b.E.rayon || 1)) * b.taille), a = at(f.s), p = f.p = f.p || {x: b.x, y: b.y, z: b.z, a: Math.atan2(a.x - b.x, a.z - b.z)}; if (i === 0) { const c = b.cap || 0; const de = e => Math.abs(tourner(0, c + e - p.a, 1)); p.a = c + (de(.95) < de(-.95) ? .95 : -.95); }   // de trois quarts, jamais de dos
  const k = 1 - Math.exp(-.034 / .12); p.x += (b.x - p.x) * k; f.y0 = f.y0 === undefined ? b.y : f.y0; p.y += ((f.sc.nom === "ecureuil" ? Math.min(b.y, f.y0 + .9) : b.y) - p.y) * k; p.z += (b.z - p.z) * k; const an = p.a + .10 * (i / n - .5), d = r * recul, haut = vise || Math.min(r * .42, (b.E.haut || 9) * b.taille * .5), cx = p.x + Math.sin(an) * d, cz = p.z + Math.cos(an) * d, sol = hauteur(cx, cz) + .12; camera.position.set(cx, Math.max(sol, p.y + haut + d * .10), cz); camera.up.set(0, 1, 0); camera.lookAt(p.x, p.y + haut * .85, p.z); camera.fov = 34; camera.near = Math.min(camera.near, .05); camera.updateProjectionMatrix(); camera.updateMatrixWorld(); vieMaj(0); renderer.render = R; dessiner(); """ + SORTIR


def film(p, nom, dossier, a, lot):
    r = p.evaluate(LIEU, [lot, a.k, a.v, a.jeu])
    if not r: return print(nom, ": rien trouvé", flush=True)
    W, H = p.evaluate("[__b.W, __b.H]"); lire = lambda js, arg: np.frombuffer(zlib.decompress(base64.b64decode(p.evaluate(js, arg))), np.uint8).reshape(H, W, 3)[::-1]
    f = subprocess.Popen(["ffmpeg", "-loglevel", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", "30", "-i", "-", "-c:v", "libx264", "-preset", "medium", "-crf", str(a.crf), "-pix_fmt", "yuv420p", "-movflags", "+faststart", str(dossier / f"{nom}.mp4")], stdin=subprocess.PIPE)
    for i in range(int(a.jeu * 30)): f.stdin.write(lire(JEU, [a.v]).tobytes())
    n = int(a.pres * 30); p.evaluate(LIEU, [lot, a.k, a.v, a.jeu])   # la même place, la même bête, encore tranquille
    for i in range(n):
        im = lire(PRES, [i, n, a.recul, a.fuite, a.phare, a.vise, a.qui]); f.stdin.write(im.tobytes())
        if i == n // 3: cv2.imwrite(str(dossier / f"{nom}.jpg"), im[:, :, ::-1], [cv2.IMWRITE_JPEG_QUALITY, 86])
    f.stdin.close(); f.wait(); print(nom, r, (dossier / f"{nom}.mp4").stat().st_size // 1024, "Ko", p.evaluate("__erreurs"), flush=True)


if __name__ == "__main__":
    A = argparse.ArgumentParser(); A.add_argument("dossier"); A.add_argument("scenes", nargs="+"); A.add_argument("--page", default="dist"); A.add_argument("--k", type=int, default=0); A.add_argument("--qui", default="");   # qui : la troupe à suivre de près (vache_couchee)
    A.add_argument("--jeu", type=float, default=3); A.add_argument("--pres", type=float, default=4); A.add_argument("--v", type=float, default=6); A.add_argument("--recul", type=float, default=2.1); A.add_argument("--fuite", type=int, default=0); A.add_argument("--vise", type=float, default=0); A.add_argument("--phare", type=float, default=0); A.add_argument("--crf", type=int, default=24); A.add_argument("--h", type=int, default=720); a = A.parse_args(); D = Path(a.dossier); D.mkdir(parents=True, exist_ok=True)
    for q in a.scenes:
        nom, _, amb = q.partition("/"); nom, _, c = nom.partition("@"); c, _, m = c.partition(":"); vv = bool(c)
        with ouvrir(f"leger=1&diag=1&vent=0&cable=0&adversaires=0&vie=1&ciel=beau&ambiance={amb or 'jour'}" + f"&morceaux={m or 0}", dossier=ICI / a.page / (c if vv else ""), taille=(a.h * 16 // 9, a.h)) as (p, _):
            p.wait_for_function("k => MORCEAU.L[k] && MORCEAU.L[k].pret", arg=int(m or 0))
            p.wait_for_function("VIE.L"); pas_a_pas(p); film(p, nom, D, a, nom)
