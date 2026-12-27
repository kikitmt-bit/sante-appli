"""Regarder une scène de la nature dans le vrai décor, sans attendre le hasard.
   python outils/vie_scene.py dossier vaches heron@voie-verte renard/nuit … [--n 2] [--page dist] [--sec 4]
Pour chacune : n endroits tirés au sort ; l'image du jeu, à l'endroit de la route d'où l'on voit le mieux la bête, et la même de près."""
import argparse, base64, json, sys, zlib
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import cv2, numpy as np
ICI = Path(__file__).resolve().parent.parent; sys.path[:0] = [str(ICI), str(ICI / "outils")]
from essai import ouvrir, pas_a_pas

JS = r"""async ([nom, k, sec, pres]) => {
  const F = SCENES[nom], L = VIE.L, vrai = renderer.render, rien = function (s, c) { if (renderer.getRenderTarget()) vrai.call(renderer, s, c); }; let lieu = null; enVue = () => false; VIE.voulue = true; VIE.troupeau = F.clos ? {nom, clos: k % L.clos.length, robe: k, n: 5 + k * 7, petit: k % 2 === 0, dans: 1e9} : null; VIE.prochain = 1e9; VIE.scenes = []; for (const t of VIE.troupes.values()) t.poser([]); const zones = PARAMS.has("morceaux") ? MORCEAUX.suite.map(([m, q], i) => [m, MORCEAUX.suite[i + 1] ? MORCEAUX.suite[i + 1][0] : LONG, q]).filter(z => +PARAMS.get("morceaux") === z[2]) : [[0, LONG]];
  let g = 7919 * (k + 1) + nom.length * 31; Math.random = () => (g = (g * 16807) % 2147483647) / 2147483647;
  for (let e = 0; e < 80 && !lieu; e++) { const z = zones[Math.floor(Math.random() * zones.length)]; S.s = z[0] + Math.random() * Math.max(1, z[1] - z[0] - 260); lieu = lieuPour(F); if (lieu && (lieu.m > z[1] - 10)) lieu = null; } if (!lieu) return {rien: true};
  const G = L.lieux[lieu.genre]; let best = null; const loin = F.avance ? 60 : pres || Math.max(9, (F.fuit || 0) + 4); for (let q = 0; q < L.bouts; q++) { if (!seVoitDe(G, lieu.i, q)) continue; const s = q * L.bout + 4, a = at(s), d = Math.hypot(a.x - lieu.x, a.z - lieu.z), cote = Math.abs((lieu.x - a.x) * Math.cos(a.h) + (lieu.z - a.z) * Math.sin(a.h)) / d, n = Math.abs(d - loin) + Math.max(0, cote - .42) * 200; if (!best || n < best.n) best = {n, s, d}; }
  renderer.render = rien; __b.pose(Math.max(0, best.s - 60), 6); nouvelleScene(nom, lieu); const sc = VIE.scenes[0]; for (let i = 0; i < 400 && !sc.pret; i++) { await new Promise(r => setTimeout(r, 15)); __b.image(); } if (!sc.pret || !sc.betes.length) { renderer.render = vrai; return {vide: true, erreurs: __erreurs}; }
  for (let i = 0; i < 20; i++) __b.image(); __b.pose(best.s, Math.round(sec * 30)); for (const b of sc.betes) if (b.absent) b.parti = 1; renderer.render = vrai; const ph = await __b.photo(best.s), W = __b.W, H = __b.H; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; const v = new THREE.Vector3();
  for (const b of sc.betes) { if (b.absent) continue; const r = .6 * b.taille * (b.E.rayon || 1); for (const [dx, dy] of [[-r, 0], [r, 0], [0, 0], [0, 1.6 * r]]) { v.set(b.x + dx * camera.matrixWorld.elements[0], b.y + dy, b.z + dx * camera.matrixWorld.elements[2]).project(camera); if (v.z > 1 || Math.abs(v.x) > 1 || Math.abs(v.y) > 1) continue; const x = (v.x + 1) / 2 * W, y = (1 - v.y) / 2 * H; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } }
  const T = renderer.info.render; return {ph, W, H, cadre: [x0, y0, x1, y1], s: Math.round(best.s), d: +best.d.toFixed(1), n: sc.betes.length, vues: VIE.vues, etats: sc.betes.map(b => (b.etat || "") + "/" + b.a).join(" "), tri: T.triangles, dessins: T.calls, erreurs: __erreurs}; }"""


def image(r):
    I = np.frombuffer(zlib.decompress(base64.b64decode(r["ph"])), np.uint8).reshape(r["H"], r["W"], 3)[::-1, :, ::-1].copy(); x0, y0, x1, y1 = r["cadre"]; H, W = I.shape[:2]
    if x1 < x0: return np.concatenate([cv2.resize(I, (960, 540), interpolation=cv2.INTER_AREA)] * 2, 1)
    l = min(max(90, (x1 - x0) * 1.5, (y1 - y0) * 1.5 * 16 / 9), W); h = l * 9 / 16; cx, cy = np.clip((x0 + x1) / 2, l / 2, W - l / 2), np.clip((y0 + y1) / 2, h / 2, H - h / 2); z = I[int(cy - h / 2):int(cy + h / 2), int(cx - l / 2):int(cx + l / 2)]
    return np.concatenate([cv2.resize(I, (960, 540), interpolation=cv2.INTER_AREA), cv2.resize(z, (960, 540), interpolation=cv2.INTER_CUBIC)], 1)


if __name__ == "__main__":
    A = argparse.ArgumentParser(); A.add_argument("dossier"); A.add_argument("scenes", nargs="+"); A.add_argument("--n", type=int, default=2); A.add_argument("--page", default="dist"); A.add_argument("--h", type=int, default=720); A.add_argument("--sec", type=float, default=4); A.add_argument("--pres", type=float, default=0); A.add_argument("--morceau", type=int, default=0); a = A.parse_args(); D = Path(a.dossier); D.mkdir(parents=True, exist_ok=True); lots = {}
    for q in a.scenes: nom, _, amb = q.partition("/"); nom, _, c = nom.partition("@"); lots.setdefault((c or "petit-col", amb or "jour"), []).append(nom)
    def un(lot):
        (c, amb), noms = lot; vv = c != "petit-col"; R = []
        with ouvrir(f"leger=1&diag=1&vent=0&cable=0&adversaires=0&vie=1&ambiance={amb}" + f"&morceaux={a.morceau}", dossier=ICI / a.page / (c if vv else ""), taille=(a.h * 16 // 9, a.h)) as (p, _):
            p.on("console", lambda m: print("   !", m.text[:300], flush=True) if "nature" in m.text else None)
            p.wait_for_function("k => MORCEAU.L[k] && MORCEAU.L[k].pret", arg=a.morceau)
            p.wait_for_function("VIE.L"); pas_a_pas(p)
            for nom in noms:
                L = []
                for k in range(a.n):
                    r = p.evaluate(JS, [nom, k, a.sec, a.pres]); print(nom, amb, c, k, json.dumps({q: v for q, v in r.items() if q not in ("ph", "W", "H", "cadre")}, ensure_ascii=False), flush=True)
                    if "ph" in r: L.append(image(r))
                if L: cv2.imwrite(str(D / f"{nom}-{amb}-{c}.png"), np.concatenate(L))
    with ThreadPoolExecutor(2) as T: list(T.map(un, lots.items()))
