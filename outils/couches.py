"""Ne plus dessiner les plantes cachées derrière d'autres plantes (29/12). Un arbre du bord de la route a cent bouquets ; vu à 150 m, on n'en voit que quinze, les autres sont derrière, et l'écran du vélo les paie quand même : 2 à 4 millions
de tours de la carte graphique par image, sur 26. L'outil roule partout dans le vrai jeu, note jusqu'à quelle distance chaque carte de plante se voit, et range chaque carreau en couches : d'abord les cartes qui se voient de loin, à la fin celles
qui ne servent que de près. En roulant, le jeu (listerTrie, blocs.js) s'arrête à la bonne couche : même image, moins de cartes. Hors de la route (menu, film de fin), tout se dessine.
    python outils/couches.py col [morceaux, ex. 2,5] [--seuil 2 : sinon SEUILS] [--page dist/col-couches]     après alleger.py, puis fabriquer.py ; deux morceaux à la fois
Les coins doivent être rangés par quatre (coins.py). Refaire ne casse rien : tout est remesuré."""
import json
import shutil
import sys
import time
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import numpy as np

ICI = Path(__file__).resolve().parents[1]; sys.path[:0] = [str(ICI / "atelier"), str(ICI / "outils"), str(ICI)]
ANNEAUX = [0, 22, 40, 62, 90, 130, 190]   # les mêmes dans blocs.js (ANNEAUX) : la couche r sert à partir de cette distance du carreau
SEUILS = {"col": 14}   # à partir de combien de points (sur 1280 x 720) une carte est dessinée ; ailleurs 2. Plus haut, on la voit apparaître en roulant (outils/apparait.py)
PICS = {"col": 60}   # et celles qui ne montrent jamais autant de points, même de près, ne se dessinent plus du tout. Au petit col, Kiki a choisi moins de plantes et des bords lissés (29/12) : 60 ne se voit pas et tient la fluidité d'avant (40 : 1,5 à 2,5 % d'images en retard de plus), 100 déplume les forêts
CLAIR = {"col": (.6, 2)}   # et l'herbe éclaircie, pour de bon : une touffe simple ne reste que si moins de 2 autres sont gardées à 60 cm d'elle, les plus larges d'abord ; les espèces 3 et plus (fleurs) restent toutes. Refaire ne retire rien de plus
MARGE = 5.   # la liste ne se refait que tous les 2 m, et l'on ne s'arrête ici que tous les 3
VOIR = """async ([k, S_, allure_]) => { const allure = eval(allure_), gl = renderer.getContext(), W = 1280, H = 720, cible = new THREE.WebGLRenderTarget(W, H), noms = ["jfeuilles", "jherbe"], lire = renderer.getRenderTarget, px = new Uint8Array(W * H * 4), q32 = new Uint32Array(px.buffer);
  for (const n of noms) { const m = MATIERES[n]; m.vertexShader = m.vertexShader.replace("void main() {", "flat varying highp float vNum; void main() { vNum = float(gl_VertexID >> 2);"); m.fragmentShader = m.fragmentShader.replace("void main() {", "flat varying highp float vNum; void main() {").replace(/\\}\\s*$/, ` highp float q = floor(vNum + .5); gl_FragColor = vec4(mod(q, 256.) / 255., mod(floor(q / 256.), 256.) / 255., floor(q / 65536.) / 255., ${n === "jherbe" ? ".2" : ".4"}); }`); m.customProgramCacheKey = () => "couches" + n; m.needsUpdate = true; }
  BLOCS.toutes = true; const L = MORCEAU.L[k].mailles.filter(o => noms.some(n => o.material === MATIERES[n])).map(o => { const b = o.userData.bloc, P = b.boules, I = o.geometry.index.array, n = o.geometry.attributes.position.count >> 2, de = new Int32Array(n); for (let c = 0; c < b.combien; c++) for (let i = P[c * 7 + 4], f = i + P[c * 7 + 5]; i < f; i += 3) de[I[i] >> 2] = c; return {o, P, de, n, ici: new Uint32Array(n), max: new Float32Array(n), pic: new Uint32Array(n), al: o.material === MATIERES.jherbe ? 51 : 102}; });
  let vues = 0; const voir = () => { BLOCS.vue = null; T = 100 + vues++ * .37; suivreCiel(); majBlocs(camera); placer(); renderer.setRenderTarget(cible); renderer.getRenderTarget = () => null; renderer.clear(); renderer.render(scene, camera); renderer.getRenderTarget = lire; renderer.readRenderTargetPixels(cible, 0, 0, W, H, px); renderer.setRenderTarget(null);
    const {x, y, z} = camera.position; for (const q of L) { const vu = []; for (let i = 0; i < q32.length; i++) if (q32[i] >>> 24 === q.al) { const c = q32[i] & 0xFFFFFF; if (c < q.n && q.ici[c]++ === 0) vu.push(c); } for (const c of vu) { if (q.ici[c] > q.pic[c]) q.pic[c] = q.ici[c]; if (q.ici[c] >= SEUIL) { const j = q.de[c] * 7, d = Math.hypot(q.P[j] - x, q.P[j + 1] - y, q.P[j + 2] - z); if (d > q.max[c]) q.max[c] = d; } q.ici[c] = 0; } } };
  for (const s of S_) { __b.pose(s, 2); for (const v of [0, 7, 13]) allure(v, voir); await new Promise(r => setTimeout(r, 0)); }
  for (const q of L) for (let c = 0; c < q.n; c++) if (q.pic[c] < PIC) q.max[c] = 0;
  return [L.map(q => { let t = ""; const u = new Uint8Array(q.max.buffer); for (let i = 0; i < u.length; i += 32768) t += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(t); }), vues, gl.getError()]; }"""


def un(a):
    import base64
    k, circuit, page, seuil, (u0, u1), long = a; sys.argv = ["couches", circuit]; import alleger, emballage, essai
    t0 = time.time(); f = ICI / f"niveau-{circuit}" / (f"monde-{k}.gz" if k else "monde.gz"); S = [round(float(s) % long, 1) for s in np.arange(u0 - 4, u1 + 4, 3.)]
    with essai.ouvrir(f"leger=1&diag=1&morceaux={k}&s={S[2]}&vent=0&cable=0&veille=0&adversaires=0", dossier=page, taille=(1280, 720)) as (p, _):
        p.wait_for_function("k => MORCEAU.L[k] && MORCEAU.L[k].pret", arg=k, timeout=90000); essai.pas_a_pas(p); p.set_default_timeout(900000); R, vues, err = p.evaluate(VOIR.replace("SEUIL", str(seuil)).replace("< PIC)", f"< {PICS.get(circuit, 0)})"), [k, S, alleger.ALLURE]); assert not err, err
    R = iter(np.frombuffer(base64.b64decode(r), "f4") for r in R); dit = []
    def tri(m):
        if m["matiere"] in ("jfeuilles", "jherbe"): m, mot = ranger(m, next(R)); dit.append(mot)
        return m
    refaire(f, tri); return f"morceau {k} : {vues} vues, {time.time() - t0:.0f} s ; " + " ; ".join(dit)


def refaire(f, change):
    """relit un morceau de décor, change ses maillages et le réécrit"""
    import alleger, emballage
    T = alleger.lire(f); P = emballage.Paquet(); g = lambda q: P.tableau(q) if isinstance(q, np.ndarray) else {a: g(v) for a, v in q.items()} if isinstance(q, dict) else [g(v) for v in q] if isinstance(q, list) else q
    for m in T["mailles"]: P.mailles.append(g(change(m)))
    P.panneaux = g(T["panneaux"]); reste = {a: g(v) for a, v in T.items() if a not in ("mailles", "panneaux")}
    for essai in range(6):   # Windows refuse parfois d'ouvrir un fichier qu'un autre programme regarde (29/12)
        try: return P.ecrire(f, 9, **reste)
        except OSError: time.sleep(1.5)
    raise OSError(f"impossible d'écrire {f}")


def eclaircir(m, rayon, reste):
    """l'herbe simple qui se chevauche, retirée ; avant de regarder ce qui se voit : une plante cachée derrière une touffe retirée redevient utile"""
    from scipy.spatial import cKDTree
    P = m["a"]["position"][0].reshape(-1, 4, 3)[:, 0, [0, 2]]; e = m["a"]["aC"][0].reshape(-1, 4, 4)[:, 0, 3] & 7; W = m["a"]["aQ"][0].reshape(-1, 4, 4)[:, 0, 2] / 100.; L = cKDTree(P).query_ball_point(P, rayon); garde = np.zeros(len(P), bool)
    for c in np.lexsort((-W, e < 3)): garde[c] = e[c] >= 3 or garde[L[c]].sum() < reste
    I = m["i"].reshape(-1, 3); B = m["carreaux"].reshape(-1, 7).copy(); de = np.repeat(np.arange(len(B)), (B[:, 5] / 3).astype(int)); assert len(de) == len(I); g = garde[I[:, 0] >> 2]; n = np.bincount(de[g], minlength=len(B)) * 3; B[:, 5] = n; B[:, 4] = np.cumsum(n) - n
    return ranger({**m, "i": I[g].ravel(), "carreaux": B.ravel()}, np.full(len(P), 1e6))[0]


def ranger(m, loin):
    """loin : par carte, la plus grande distance d'où on la voit (0 : jamais)"""
    I = m["i"].astype(np.int64); B = m["carreaux"].reshape(-1, 7); n = len(loin); assert len(m["a"]["position"][0]) // 12 == n; coin = I & 3; carte = (I >> 2).reshape(-1, 3)[:, 0]
    r = np.where(loin > 0, np.searchsorted(ANNEAUX, loin + MARGE, "right") - 1, -1)   # la couche la plus lointaine où elle sert ; -1 : jamais vue de la route
    t = np.repeat(np.arange(len(B)), (B[:, 5] / 3).astype(int)); assert len(t) == len(carte); o = np.lexsort((np.arange(len(t)), -r[carte], t)); carte, coin = carte[o], coin.reshape(-1, 3)[o]
    C = np.stack([np.bincount(t, r[carte] >= q, len(B)) for q in range(len(ANNEAUX))], 1).astype("u2")   # combien de triangles par carreau, couche par couche
    _, debut, place = np.unique(carte, return_index=True, return_inverse=True); rang = np.empty(len(debut), int); rang[np.argsort(debut)] = np.arange(len(debut)); neuf = rang[place]; vieux = np.empty(len(debut), int); vieux[neuf] = carte   # les coins dans l'ordre des triangles : la carte graphique calcule tous ceux d'un ordre, du premier au dernier
    de = (vieux[:, None] * 4 + np.arange(4)).ravel(); A = {k: [w[0].reshape(-1, w[1])[de].ravel(), *w[1:]] for k, w in m["a"].items()}; i = neuf[:, None] * 4 + coin
    return {**m, "a": A, "i": i.ravel().astype("u2" if len(de) < 65536 else "u4"), "couches": C.ravel()}, f"{m['matiere']} {len(t)} triangles, " + " ".join(f"{100 * v / len(t):.0f} %" for v in C.sum(0))


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8", line_buffering=True); circuit = sys.argv[1]; reste = sys.argv[2:]; opt = lambda n, d: reste[reste.index(n) + 1] if n in reste else d
    page = ICI / opt("--page", f"dist/{circuit}-couches")
    if circuit == "col":
        from col_roules import LONG as long, ROULES as roules
    else:   # d'un endroit à un autre : le morceau va jusqu'au suivant, et le dernier jusqu'au bout
        c = json.loads((ICI / f"niveau-{circuit}" / "circuit.json").read_text(encoding="utf-8")); suite, long = c["morceaux"]["suite"], c["m"] + 30; roules = [(a, b) for (a, _), (b, _) in zip(suite, suite[1:])]; assert [k for _, k in suite[:-1]] == list(range(len(roules)))   # le dernier de la liste : le départ, pour la sortie suivante
    choix = [int(v) for v in reste[0].split(",")] if reste and reste[0][0].isdigit() else range(len(roules))
    for k in choix if circuit in CLAIR else (): sys.argv = ["couches", circuit]; refaire(ICI / f"niveau-{circuit}" / (f"monde-{k}.gz" if k else "monde.gz"), lambda m: eclaircir(m, *CLAIR[circuit]) if m["matiere"] == "jherbe" else m)
    import fabriquer; fabriquer.page(page, None if circuit == "col" else f"niveau-{circuit}")
    with ProcessPoolExecutor(2) as E:
        for r in E.map(un, [(k, circuit, str(page), int(opt("--seuil", SEUILS.get(circuit, 2))), roules[k], long) for k in choix]): print(r)
