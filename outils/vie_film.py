"""Filmer la nature : la vue du jeu en roulant, puis la même bête de près.   python outils/vie_film.py dossier vaches heron@voie-verte herisson/nuit … [--page dist] [--k 0] [--jeu 3] [--pres 4]
Écrit <nom>.mp4 (1280 × 720, 30 images par seconde) et <nom>.jpg ; ffmpeg dans le PATH. k : un autre endroit tiré au sort. morceau : @voie-verte:2"""
import argparse, base64, subprocess, sys, zlib
from pathlib import Path
import cv2, numpy as np
ICI = Path(__file__).resolve().parent.parent; sys.path[:0] = [str(ICI), str(ICI / "outils")]
from essai import ouvrir, pas_a_pas

LIEU = r"""async ([nom, k, v, jeu]) => {
  const F = SCENES[nom], L = VIE.L, vrai = renderer.render, rien = function (s, c) { if (renderer.getRenderTarget()) vrai.call(renderer, s, c); }; let lieu = null; S.mode = "essai"; VIE.voulue = true; VIE.prochain = 1e9; VIE.rares = []; VIE.scenes = []; for (const t of VIE.troupes.values()) t.poser([]);
  const zones = PARAMS.has("morceaux") ? MORCEAUX.suite.map(([m, q], i) => [m, MORCEAUX.suite[i + 1] ? MORCEAUX.suite[i + 1][0] : LONG, q]).filter(z => +PARAMS.get("morceaux") === z[2]) : [[0, LONG]];
  let g = 7919 * (k + 1) + nom.length * 31; Math.random = () => (g = (g * 16807) % 2147483647) / 2147483647;
  for (let e = 0; e < 120 && !lieu; e++) { const z = zones[Math.floor(Math.random() * zones.length)]; S.s = z[0] + Math.random() * Math.max(1, z[1] - z[0] - 260); lieu = lieuPour(F); if (lieu && lieu.m > z[1] - 10) lieu = null; } if (!lieu) return null;
  const G = L.lieux[lieu.genre], loin = Math.max(9, (F.fuit || 0) + 4); let best = null; for (let q = 0; q < L.bouts; q++) { if (!seVoitDe(G, lieu.i, q)) continue; const s = q * L.bout + 4, a = at(s), d = Math.hypot(a.x - lieu.x, a.z - lieu.z), cote = Math.abs((lieu.x - a.x) * Math.cos(a.h) + (lieu.z - a.z) * Math.sin(a.h)) / d, n = Math.abs(d - loin) + Math.max(0, cote - .42) * 200; if (!best || n < best.n) best = {n, s, d}; }
  renderer.render = rien; const de = Math.max(0, best.s - v * jeu * .8); __b.pose(Math.max(0, de - 30), 6); nouvelleScene(nom, lieu); const sc = VIE.scenes[0]; for (let i = 0; i < 400 && !sc.pret; i++) { await new Promise(r => setTimeout(r, 15)); __b.image(); } if (!sc.pret || !sc.betes.length) return null;
  while (S.s < de) { S.s += v * .034; __b.image(); } renderer.render = vrai; window.FILM = {sc, s: S.s}; return {s: Math.round(S.s), n: sc.betes.length, m: Math.round(lieu.m)}; }"""
SORTIR = """const gl = renderer.getContext(), W = __b.W, H = __b.H, A = new Uint8Array(W * H * 4); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, A); const B = new Uint8Array(W * H * 3); for (let i = 0, j = 0; i < A.length; i += 4) { B[j++] = A[i]; B[j++] = A[i + 1]; B[j++] = A[i + 2]; }
  const z = new Uint8Array(await new Response(new Blob([B]).stream().pipeThrough(new CompressionStream("deflate"))).arrayBuffer()); let o = ""; for (let i = 0; i < z.length; i += 32768) o += String.fromCharCode(...z.subarray(i, i + 32768)); return btoa(o); }"""
JEU = "async ([v]) => { S.s = (S.s + v * .034) % LONG; __b.image(); dessiner(); " + SORTIR
# de près : la caméra suit la bête la plus belle à voir ; le cycliste, lui, reste où il est (rien ne s'enfuit, sauf à la fin, au klaxon)
PRES = """async ([i, n, recul, fuite]) => { const f = FILM, L = f.sc.betes.filter(b => !b.absent); if (!f.b || f.b.absent) f.b = [...L].sort((a, b) => a.dMoi - b.dMoi)[0] || f.b; const b = f.b, R = renderer.render; renderer.render = function (s, c) { if (renderer.getRenderTarget()) R.call(renderer, s, c); };
  if (fuite && i === Math.round(n * .55)) vieBruit(); __b.image(); COUREUR.g.visible = false; const r = Math.max(.12, (b.E.long || 1.2 * (b.E.rayon || 1)) * b.taille), a = at(f.s), p = f.p = f.p || {x: b.x, y: b.y, z: b.z, a: Math.atan2(a.x - b.x, a.z - b.z)}; if (i === 0) { const c = b.cap || 0; for (const e of [1.05, -1.05, .9, -.9]) if (Math.abs(tourner(0, c + e - p.a, 1)) < 1.6) { p.a = c + e; break; } }
  const k = 1 - Math.exp(-.034 / .12); p.x += (b.x - p.x) * k; p.y += (b.y - p.y) * k; p.z += (b.z - p.z) * k; const an = p.a + .10 * (i / n - .5), d = r * recul, haut = r * .42, cx = p.x + Math.sin(an) * d, cz = p.z + Math.cos(an) * d, sol = hauteur(cx, cz) + .12; camera.position.set(cx, Math.max(sol, p.y + haut + d * .16), cz); camera.up.set(0, 1, 0); camera.lookAt(p.x, p.y + haut * .85, p.z); camera.fov = 34; camera.near = Math.min(camera.near, .05); camera.updateProjectionMatrix(); camera.updateMatrixWorld(); vieMaj(0); renderer.render = R; dessiner(); """ + SORTIR


def film(p, nom, dossier, a, lot):
    r = p.evaluate(LIEU, [lot, a.k, a.v, a.jeu]);
    if not r: return print(nom, ": rien trouvé", flush=True)
    W, H = p.evaluate("[__b.W, __b.H]"); lire = lambda js, arg: np.frombuffer(zlib.decompress(base64.b64decode(p.evaluate(js, arg))), np.uint8).reshape(H, W, 3)[::-1]
    f = subprocess.Popen(["ffmpeg", "-loglevel", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", "30", "-i", "-", "-c:v", "libx264", "-preset", "medium", "-crf", str(a.crf), "-pix_fmt", "yuv420p", "-movflags", "+faststart", str(dossier / f"{nom}.mp4")], stdin=subprocess.PIPE)
    for i in range(int(a.jeu * 30)): f.stdin.write(lire(JEU, [a.v]).tobytes())
    n = int(a.pres * 30)
    for i in range(n):
        im = lire(PRES, [i, n, a.recul, a.fuite]); f.stdin.write(im.tobytes())
        if i == n // 3: cv2.imwrite(str(dossier / f"{nom}.jpg"), im[:, :, ::-1], [cv2.IMWRITE_JPEG_QUALITY, 86])
    f.stdin.close(); f.wait(); print(nom, r, (dossier / f"{nom}.mp4").stat().st_size // 1024, "Ko", p.evaluate("__erreurs"), flush=True)


if __name__ == "__main__":
    A = argparse.ArgumentParser(); A.add_argument("dossier"); A.add_argument("scenes", nargs="+"); A.add_argument("--page", default="dist"); A.add_argument("--k", type=int, default=0); A.add_argument("--jeu", type=float, default=3); A.add_argument("--pres", type=float, default=4); A.add_argument("--v", type=float, default=6); A.add_argument("--recul", type=float, default=2.1); A.add_argument("--fuite", type=int, default=0); A.add_argument("--crf", type=int, default=24); A.add_argument("--h", type=int, default=720); a = A.parse_args(); D = Path(a.dossier); D.mkdir(parents=True, exist_ok=True)
    for q in a.scenes:
        nom, _, amb = q.partition("/"); nom, _, c = nom.partition("@"); c, _, m = c.partition(":"); vv = bool(c)
        with ouvrir(f"leger=1&diag=1&vent=0&cable=0&adversaires=0&vie=1&ciel=beau&ambiance={amb or 'jour'}" + (f"&morceaux={m or 0}" if vv else ""), dossier=ICI / a.page / (c if vv else ""), taille=(a.h * 16 // 9, a.h)) as (p, _):
            if vv: p.evaluate("MORCEAU.suivant")
            p.wait_for_function("VIE.L"); pas_a_pas(p); film(p, nom, D, a, nom)
