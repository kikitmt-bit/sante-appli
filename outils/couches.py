"""Ne plus dessiner les plantes cachées derrière d'autres plantes (29/12). Un arbre du bord de la route a cent bouquets ; vu à 150 m, on n'en voit que quinze, les autres sont derrière, et l'écran du vélo les paie quand même : 2 à 4 millions
de tours de la carte graphique par image, sur 26. L'outil roule partout dans le vrai jeu, note jusqu'à quelle distance chaque carte de plante se voit, et range chaque carreau en couches : d'abord les cartes qui se voient de loin, à la fin celles
qui ne servent que de près. En roulant, le jeu (listerTrie, blocs.js) s'arrête à la bonne couche : même image, moins de cartes. Hors de la route (menu, film de fin), tout se dessine.
    python outils/couches.py col [morceaux, ex. 2,5] [--seuil 2 : sinon SEUILS] [--page dist/col-couches] [--relire]     après alleger.py, puis fabriquer.py ; deux morceaux à la fois
Les coins doivent être rangés par quatre (coins.py). Refaire ne casse rien : tout est remesuré. Trois tours au petit col (~7 min) : ce qui se voit, ce qui se voit sans les plantes parties, puis d'où se voit chaque carreau.
Au petit col (FINS, 29/12 au soir) : couper net une carte trop petite pour compter en faisait surgir des centaines d'un coup, et derrière celles qui manquaient, le sol n'était pas dessiné non plus : on voyait le ciel, bleu, à travers la forêt (Kiki).
Donc chaque carte garde sa propre portée (aL) et grandit peu à peu en y arrivant (GRANDIR, col.js) ; et, à la fin, un dernier tour note ce qui se voit vraiment, sol et troncs compris, une fois les plantes retirées (revoir)."""
import json
import pickle
import shutil
import sys
import time
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import numpy as np

ICI = Path(__file__).resolve().parents[1]; sys.path[:0] = [str(ICI / "atelier"), str(ICI / "outils"), str(ICI)]
ANNEAUX = [0, 22, 40, 62, 90, 130, 190]   # les mêmes dans blocs.js (ANNEAUX) : la couche r sert à partir de cette distance du carreau
FINS = {"col": ([0, 14, 24, 34, 44, 56, 70, 86, 104, 126, 150, 180, 230], 20.)}   # treize couches (blocs.js), et sur combien de mètres une carte grandit (BANDE, col.js)
PETITES, RANGS = 1.5, (35., .75, 1.5)   # une feuille ne se juge pas seule : chacune ne montrait que neuf points, et la haie entière manquait. Parmi ses voisines, une sur deux, puis une sur quatre… reste de plus en plus loin : elles y sont toutes jusqu'à 35 fois leur taille, puis de moins en moins (la puissance : celle des petites, de moins de PETITES mètres, puis celle des grandes)
PIC_SAPIN = {"col": 30}   # un étage de sapin se garde dès 30 points : il ferme le bois, sans lui on voit la plaine à travers
LOINTAINES = {"col": (150., 10)}   # une feuille ou un étage de sapin dont la route ne passe jamais à moins de 150 m se garde dès 10 points : les arbres du sommet n'en montrent jamais 90, et sans eux on voyait le ciel à travers la crête
VU_FEUILLE = 4   # une feuille ou un étage de sapin compte dès 4 points : au-dessus, le fond pâle du paysage perçait entre les sapins de la descente
VUE_MIN = 4   # un carreau de plantes se dessine d'où il montre 4 points (sur 1280 x 720) ; le sol, les troncs, les murets : un seul
SEUILS = {"col": 10}   # à partir de combien de points (sur 1280 x 720) une carte est dessinée ; ailleurs 2. Plus haut, on la voit apparaître en roulant (outils/apparait.py)
PICS = {"col": 90, "japon": {"jherbe": 60}}   # (au Japon, l'herbe seulement : un arbre y est fait de petites feuilles, et le déplumer laissait des bouts en l'air et le ciel au travers, 30/12) et celles qui ne montrent jamais autant de points, même de près, ne se dessinent plus du tout. Au petit col, Kiki a choisi moins de plantes et des bords lissés (29/12) : jugé sur le tour entier, 90 coûte au vélo autant que 60 jugé morceau par morceau (60 sur le tour : +1 M de tours et 1,5 % d'images en retard de plus) ; avant, 60 tenait la fluidité (40 : 1,5 à 2,5 % d'images en retard de plus), 100 déplume les forêts
SIMPLES = {"japon": (0, 1, 2, 6, 7)}   # quels dessins sont de l'herbe simple ; ailleurs : 0, 1 et 2
CLAIR = {"col": (.6, 2), "japon": (.5, 2)}   # et l'herbe éclaircie, pour de bon : une touffe simple ne reste que si moins de 2 autres sont gardées à 60 cm d'elle, les plus larges d'abord ; les espèces 3 et plus (fleurs) restent toutes. Refaire ne retire rien de plus
# la vue est un peu plus large que celle du jeu (4°), et les premiers mètres d'un morceau se regardent un par un, sans la liste de ce qui se voit (elle est vide juste avant) : sans ça, l'herbe du bord de l'image manquait au passage (29/12)
MARGE = 5.   # la liste ne se refait que tous les 2 m, et l'on ne s'arrête ici que tous les 3
VOIR = """async ([k, S_, allure_, elan]) => { const bout0 = auxYeux, fin = FIN; const allure = eval(allure_), gl = renderer.getContext(), W = 1280, H = 720, cible = new THREE.WebGLRenderTarget(W, H), noms = ["jfeuilles", "jherbe"], lire = renderer.getRenderTarget, px = new Uint8Array(W * H * 4), q32 = new Uint32Array(px.buffer);
  for (const n of noms) { const m = MATIERES[n]; m.vertexShader = m.vertexShader.replace("void main() {", "flat varying highp float vNum; void main() { vNum = float(gl_VertexID >> 2);"); m.fragmentShader = m.fragmentShader.replace("void main() {", "flat varying highp float vNum; void main() {").replace(/\\}\\s*$/, ` highp float q = floor(vNum + .5); gl_FragColor = vec4(mod(q, 256.) / 255., mod(floor(q / 256.), 256.) / 255., floor(q / 65536.) / 255., ${n === "jherbe" ? ".2" : ".4"}); }`); m.customProgramCacheKey = () => "couches" + n; m.needsUpdate = true; }
  if (SANS) SAUT = 0;   // sinon les petits paquets réunis redessinent les plantes parties
  BLOCS.toutes = true; if (fin) for (const M of BLOCS.liste) { const b = M.userData.bloc; b.vue = new Uint8Array(b.vue.length).fill(255); b.ici.bout = b.apres.bout = null; } const L = MORCEAU.L[k].mailles.filter(o => noms.some(n => o.material === MATIERES[n])).map(o => { const b = o.userData.bloc, P = b.boules, I = o.geometry.index.array; if (SANS && b.couches) for (let c = 0, N = b.couches.length / b.combien; c < b.combien; c++) P[c * 7 + 5] = b.couches[c * N] * 3; const n = o.geometry.attributes.position.count >> 2, de = new Int32Array(n); for (let c = 0; c < b.combien; c++) for (let i = P[c * 7 + 4], f = i + P[c * 7 + 5]; i < f; i += 3) de[I[i] >> 2] = c; return {o, P, de, n, X: o.geometry.attributes.position.array, ici: new Uint32Array(n), max: new Float32Array(n), pic: new Uint32Array(n), al: o.material === MATIERES.jherbe ? 51 : 102}; });
  let vues = 0; const voir = () => { const champ = camera.fov; camera.fov = champ + 4; camera.updateProjectionMatrix(); BLOCS.vue = null; T = 100 + vues++ * .37; suivreCiel(); majBlocs(camera); placer(); renderer.setRenderTarget(cible); renderer.getRenderTarget = () => null; renderer.clear(); renderer.render(scene, camera); renderer.getRenderTarget = lire; renderer.readRenderTargetPixels(cible, 0, 0, W, H, px); renderer.setRenderTarget(null); camera.fov = champ; camera.updateProjectionMatrix();
    const {x, y, z} = camera.position; for (const q of L) { const vu = []; for (let i = 0; i < q32.length; i++) if (q32[i] >>> 24 === q.al) { const c = q32[i] & 0xFFFFFF; if (c < q.n && q.ici[c]++ === 0) vu.push(c); } for (const c of vu) { if (q.ici[c] > q.pic[c]) q.pic[c] = q.ici[c]; if (q.ici[c] >= (fin && q.al === 102 ? VU_FEUILLE : SEUIL)) { const j = fin ? c * 12 : q.de[c] * 7, A = fin ? q.X : q.P, d = Math.hypot(A[j] - x, A[j + 1] - y, A[j + 2] - z); if (d > q.max[c]) q.max[c] = d; } q.ici[c] = 0; } } };
  for (const [i, s] of S_.entries()) { auxYeux = i < elan ? () => -1 : bout0; __b.pose(s, i ? 4 : 40); for (const v of [0, 7, 13]) allure(v, voir); await new Promise(r => setTimeout(r, 0)); }
  return [L.flatMap(q => [q.max, q.pic]).map(v => { let t = ""; const u = new Uint8Array(v.buffer); for (let i = 0; i < u.length; i += 32768) t += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(t); }), vues, gl.getError()]; }"""


def un(a):
    import essai; return essai.reprendre(lambda: _un(a))
def _un(a):
    import base64
    k, circuit, page, seuil, (u0, u1), long, sans = a; sys.argv = ["couches", circuit]; import alleger, emballage, essai
    t0 = time.time(); f = ICI / f"niveau-{circuit}" / (f"monde-{k}.gz" if k else "monde.gz"); S = [round(float(s) % long, 1) for s in [*np.arange(u0 - 8, u0 + 5, 1.), *np.arange(u0 + 7, u1 + 4, 3.)]]
    with essai.ouvrir(f"leger=1&diag=1&morceaux={k}&s={S[2]}&vent=0&cable=0&veille=0&adversaires=0", dossier=page, taille=(1280, 720)) as (p, _):
        p.wait_for_function("k => MORCEAU.L[k] && MORCEAU.L[k].pret", arg=k, timeout=90000); essai.pas_a_pas(p); p.set_default_timeout(900000); R, vues, err = p.evaluate(VOIR.replace("SEUIL", str(seuil)).replace("SANS", str(sans).lower()).replace("VU_FEUILLE", str(VU_FEUILLE)).replace("FIN;", f"{str(circuit in FINS).lower()};"), [k, S, alleger.ALLURE, 13])
        if err or essai.perdue(p) or not all(np.frombuffer(base64.b64decode(m), "u4").any() for m in R[1::2]): raise essai.Perdue(f"morceau {k}, des images vides (erreur {err})")
    return k, f"morceau {k} : {vues} vues, {time.time() - t0:.0f} s", [(np.frombuffer(base64.b64decode(a), "f4"), np.frombuffer(base64.b64decode(b), "u4")) for a, b in zip(R[::2], R[1::2])]


REVOIR = """async ([k, S_, allure_, lignes]) => { const allure = eval(allure_), gl = renderer.getContext(), W = 1280, H = 720, cible = new THREE.WebGLRenderTarget(W, H), lire = renderer.getRenderTarget, px = new Uint8Array(W * H * 4), q32 = new Uint32Array(px.buffer), S1 = new THREE.Scene(); S1.autoUpdate = false;
  const D = MORCEAU.L[k].mailles.filter(o => o.userData.bloc), L = D.map((o, i) => { const b = o.userData.bloc, I = o.geometry.index.array, P = b.boules, de = new Int32Array(o.geometry.attributes.position.count).fill(-1), m = o.material.clone();
    b.vue = new Uint8Array(b.vue.length).fill(255); b.ici.bout = b.apres.bout = null; for (let c = 0; c < b.combien; c++) for (let j = P[c * 7 + 4], f = j + P[c * 7 + 5]; j < f; j++) de[I[j]] = c;
    m.onBeforeCompile = o.material.onBeforeCompile; m.customProgramCacheKey = () => "revoir" + Object.keys(MATIERES).find(n => MATIERES[n] === o.material); m.uniforms = Object.assign({}, o.material.uniforms, {uNum: {value: i + 1}}); m.blending = THREE.NoBlending; m.transparent = false;
    m.vertexShader = m.vertexShader.replace(/void main\\(\\) *\\{/, "flat varying highp float vNum; void main() { vNum = float(gl_VertexID);"); m.fragmentShader = m.fragmentShader.replace(/void main\\(\\) *\\{/, "flat varying highp float vNum; uniform highp float uNum; void main() {").replace(/\\}\\s*$/, " highp float n_ = floor(vNum + .5); gl_FragColor = vec4(mod(n_, 256.) / 255., mod(floor(n_ / 256.), 256.) / 255., floor(n_ / 65536.) / 255., uNum / 255.); }");
    const q = new THREE.Mesh(o.geometry, m); q.frustumCulled = false; q.renderOrder = o.renderOrder; q.onBeforeRender = o.onBeforeRender; q.userData = o.userData; q.matrixAutoUpdate = false; q.matrixWorld.copy(o.matrixWorld); S1.children.push(q);
    return {de, ici: new Uint32Array(b.combien), touche: [], bouts: new Uint8Array(b.combien * lignes), min: MOINS[Object.keys(MATIERES).find(n => MATIERES[n] === o.material)] || 1}; });
  let vues = 0; const voir = () => { const champ = camera.fov; camera.fov = champ + 4; camera.updateProjectionMatrix(); BLOCS.vue = null; T = 100 + vues++ * .37; suivreCiel(); majBlocs(camera); const bout = BLOCS.bout; renderer.setRenderTarget(cible); renderer.getRenderTarget = () => null; renderer.setClearColor(0, 0); renderer.clear(); renderer.render(S1, camera); renderer.getRenderTarget = lire; renderer.readRenderTargetPixels(cible, 0, 0, W, H, px); renderer.setRenderTarget(null); camera.fov = champ; camera.updateProjectionMatrix(); if (bout < 0) return;
    for (let i = 0; i < q32.length; i++) { const v = q32[i], l = L[(v >>> 24) - 1]; if (!l) continue; const c = l.de[v & 0xffffff]; if (c >= 0 && l.ici[c]++ === 0) l.touche.push(c); }
    const N = Math.ceil(LONG / BOUT); for (const l of L) { for (const c of l.touche) { if (l.ici[c] >= l.min) for (let d = -1; d < 2; d++) { const b = (bout + d + N) % N; l.bouts[c * lignes + (b >> 3)] |= 1 << (b & 7); } l.ici[c] = 0; } l.touche.length = 0; } };
  for (const [i, s] of S_.entries()) { __b.pose(s, i ? 4 : 40); for (const v of [0, 7, 13]) allure(v, voir); await new Promise(r => setTimeout(r, 0)); }
  return [L.map(l => { let t = ""; for (let i = 0; i < l.bouts.length; i += 32768) t += String.fromCharCode(...l.bouts.subarray(i, i + 32768)); return btoa(t); }), vues, gl.getError()]; }"""
def revoir(a):
    import essai; return essai.reprendre(lambda: _revoir(a))
def _revoir(a):
    """d'où se voit chaque carreau, sol, troncs et plantes, dans le décor fini"""
    import base64
    k, circuit, page, (u0, u1), long = a; sys.argv = ["couches", circuit]; import alleger, essai; t0 = time.time(); S = [round(float(s) % long, 1) for s in np.arange(u0 - 8, u1 + 6, 2.)]
    with essai.ouvrir(f"leger=1&diag=1&morceaux={k}&s={S[2]}&vent=0&cable=0&veille=0&adversaires=0", dossier=page, taille=(1280, 720)) as (p, _):
        p.wait_for_function("k => MORCEAU.L[k] && MORCEAU.L[k].pret", arg=k, timeout=90000); essai.pas_a_pas(p); p.set_default_timeout(900000); R, vues, err = p.evaluate(REVOIR.replace("MOINS", json.dumps(dict.fromkeys(PLANTES, VUE_MIN))), [k, S, alleger.ALLURE, p.evaluate("LIGNES_VUE")])
        L = [np.frombuffer(base64.b64decode(v), "u1") for v in R]
        if err or essai.perdue(p) or not sum(v.any() for v in L) > len(L) / 2: raise essai.Perdue(f"morceau {k}, des images vides (erreur {err})")
    return k, f"morceau {k}, le dernier tour : {vues} vues, {time.time() - t0:.0f} s", L


PLANTES = ("jfeuilles", "jherbe")
def places(m):
    """à quoi l'on reconnaît une carte d'un morceau de décor à l'autre : sa place, au bit près ; l'herbe, sans sa hauteur : elle est posée sur le sol dessiné, qui n'est pas découpé pareil partout (30/12 : sinon la même touffe était gardée ici, retirée là)"""
    P = np.array(m["a"]["position"][0].reshape(-1, 4, 3)[:, 0], "f4"); P[:, 1] *= m["matiere"] != "jherbe"; return np.ascontiguousarray(P + 0.).view("V12").ravel()
def sapins(m): u, v = (m["a"]["uv"][0].reshape(-1, 4, 2).mean(1) / 65535).T; return (u < .5) & (v > .25) & (v < .5) | (u > .75) & (v > .75)
def rangs(m, loin, pic):
    """-> jusqu'à quelle distance chaque feuille reste, d'après son rang parmi ses voisines ; et à partir d'où celles qui restent grandissent (0 : jamais, les sapins, faits d'étages)"""
    a = m["a"]; n = len(loin); P = a["position"][0].reshape(n, 12)[:, :3]; C = a["aCoin"][0].reshape(n, 4, 2) * (12 / 32767); t = np.sqrt((C.max(1) - C.min(1)).prod(1))
    sapin = sapins(m); bon = (pic > 0) & ~sapin; cote = np.maximum(np.exp2(np.round(np.log2(np.maximum(t, .1)))) * 2.5, .8); cle = np.c_[np.floor(P / cote[:, None]), cote]; _, g = np.unique(cle, axis=0, return_inverse=True); g = np.where(bon, g.ravel(), -1)
    o = np.lexsort((-pic.astype(float), -loin, g)); d = np.r_[True, g[o][1:] != g[o][:-1]]; i = np.arange(n) - np.maximum.accumulate(np.where(d, np.arange(n), 0)); nb = np.bincount(g + 1)[g[o] + 1]; rang = np.empty(n); rang[o] = i / nb
    k, petite, grande = RANGS; return np.where(bon, np.minimum(k * t * np.maximum(rang, 1e-3) ** (-1 / np.where(t < PETITES, petite, grande)), 1e4), 0), np.where(bon, k * t, 0)


def accorder(N, mesures, passages):
    """au changement de décor, une carte vue de là par l'un des deux morceaux se voit autant dans l'autre : sinon elle changerait de taille d'un coup. passages : (de, vers, où est la caméra)"""
    for a, b, P in passages:
        for i, n in enumerate(PLANTES):
            (ca, la, da), (cb, lb, db) = ((places(m), mesures[k][i][0], np.linalg.norm(m["a"]["position"][0].reshape(-1, 12)[:, :3] - P, axis=1)) for k in (a, b) for m in [next(m for m in N[k] if m["matiere"] == n)]); _, x, y = np.intersect1d(ca, cb, return_indices=True)
            k = (da[x] < 240) & (np.maximum(la[x], lb[y]) > da[x]); la[x[k]] = np.maximum(la[x[k]], da[x[k]] + 5); lb[y[k]] = np.maximum(lb[y[k]], da[x[k]] + 5)
def decider(fichiers, mesures, pic, fin=None, passages=(), pic_sapin=None, loin_de=None):
    """une carte reste si elle montre un jour `pic` points, n'importe où sur le tour. Morceau par morceau, un arbre encore petit était retiré de l'un, et surgissait au passage du suivant (Kiki, 29/12 : 138 000 points d'un coup à 330 m)"""
    import alleger
    N = {k: [m for m in alleger.lire(f)["mailles"] if m["matiere"] in PLANTES] for k, f in fichiers.items()}; ou = {n: {} for n in PLANTES}
    for k, L in N.items():
        for m, (_, q) in zip(L, mesures[k]):
            d = ou[m["matiere"]]
            for c, v in zip(places(m).tolist(), q.tolist()): d[c] = max(d.get(c, 0), v)
    def au_moins(m):
        if isinstance(pic, dict): return pic.get(m["matiere"], 0)
        if not loin_de or m["matiere"] != "jfeuilles": return pic
        arbre, (route, metres, peu) = m["a"]["position"][0].reshape(-1, 12)[:, :3], loin_de; return np.where(route.query(arbre)[0] > metres, peu, np.where(sapins(m), pic_sapin, pic) if pic_sapin else pic)
    mesures = {k: [(a.copy(), b) for a, b in L] for k, L in mesures.items()}; combler = {}
    if fin:
        for k, L in N.items():
            for m, (a, b) in zip(L, mesures[k]):
                if m["matiere"] == "jfeuilles": tour = np.array([ou["jfeuilles"][c] for c in places(m).tolist()]); r, combler[k] = rangs(m, a, np.where((tour >= au_moins(m)) & (b > 0), b, 0)); a[:] = np.maximum(a, r)
    accorder(N, mesures, passages)
    for k, f in fichiers.items():
        R = iter(mesures[k]); dit = []
        def tri(m):
            if m["matiere"] in PLANTES: m, mot = ranger(m, np.where(np.array([ou[m["matiere"]][c] for c in places(m).tolist()]) >= au_moins(m), next(R)[0], 0), fin, combler.get(k) if m["matiere"] == "jfeuilles" else None); dit.append(mot)
            return m
        refaire(f, tri); print(f"morceau {k} : " + " ; ".join(dit))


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


def eclaircir(fichiers, rayon, reste, fin=None, simples=(0, 1, 2)):
    """l'herbe simple qui se chevauche, retirée, la même dans tous les morceaux ; avant de regarder ce qui se voit : une plante cachée derrière une touffe retirée redevient utile"""
    from scipy.spatial import cKDTree
    import alleger
    L = [m for f in fichiers.values() for m in alleger.lire(f)["mailles"] if m["matiere"] == "jherbe"]; A = [np.concatenate(q) for q in zip(*((places(m), m["a"]["position"][0].reshape(-1, 4, 3)[:, 0, [0, 2]], m["a"]["aC"][0].reshape(-1, 4, 4)[:, 0, 3] & 7, m["a"]["aQ"][0].reshape(-1, 4, 4)[:, 0, 2] / 100.) for m in L))]
    cle, un = np.unique(A[0], return_index=True); P, e, W = (q[un] for q in A[1:]); V = cKDTree(P).query_ball_point(P, rayon); garde = np.zeros(len(P), bool)
    s = np.isin(e, simples)
    for c in np.lexsort((-W, s)): garde[c] = not s[c] or garde[V[c]].sum() < reste
    print(f"herbe : {len(P)} touffes, {garde.sum()} gardées")
    def tri(m):
        if m["matiere"] != "jherbe": return m
        g0 = garde[np.searchsorted(cle, places(m))]; I = m["i"].reshape(-1, 3); B = m["carreaux"].reshape(-1, 7).copy(); de = np.repeat(np.arange(len(B)), (B[:, 5] / 3).astype(int)); assert len(de) == len(I); g = g0[I[:, 0] >> 2]; n = np.bincount(de[g], minlength=len(B)) * 3; B[:, 5] = n; B[:, 4] = np.cumsum(n) - n
        return ranger({**m, "i": I[g].ravel(), "carreaux": B.ravel()}, np.full(len(g0), 1e6), fin)[0]
    for f in fichiers.values(): refaire(f, tri)


def ranger(m, loin, fin=None, combler=None):
    """loin : par carte, la plus grande distance d'où on la voit (0 : jamais) ; fin : une valeur de FINS, chaque carte grandit alors d'elle-même"""
    I = m["i"].astype(np.int64); B = m["carreaux"].reshape(-1, 7); n = len(loin); assert len(m["a"]["position"][0]) // 12 == n; coin = I & 3; carte = (I >> 2).reshape(-1, 3)[:, 0]
    ANN, bande = fin or (ANNEAUX, 0); a = {k: w for k, w in m["a"].items() if k != "aL"}; jusque = loin + MARGE
    if fin:
        X = a["position"][0].reshape(n, 12)[:, :3]; c0 = np.zeros(n, int); c0[carte] = np.repeat(np.arange(len(B)), (B[:, 5] / 3).astype(int)); de = np.linalg.norm(X - B[c0, :3], axis=1); loin = np.where(loin >= 250, 1e4, loin); bout = loin + .85 * bande
        if m["matiere"] == "jherbe": bout = np.minimum(bout, np.minimum(62 + a["aQ"][0].reshape(n, 16)[:, 2] * (130. / 255), 190) * np.array([1, .9, .8, .7])[(a["aC"][0].reshape(n, 16)[:, 3] >> 3) & 3])   # sa portée à elle (jherbe, col.js)
        jusque = bout + 2 + .7 * de; a["aL"] = [np.repeat(np.c_[np.where(loin >= 250, 0, np.clip(255 - np.ceil(loin), 1, 255)), np.zeros(n) if combler is None else np.where((combler > 0) & (combler < 250), np.maximum(combler, 1), 0)], 4, 0).astype("u1").ravel(), 2, 1]
    m = {**m, "a": a}; r = np.where(loin > 0, np.searchsorted(ANN, jusque, "right") - 1, -1)   # la couche la plus lointaine où elle sert ; -1 : jamais vue de la route
    t = np.repeat(np.arange(len(B)), (B[:, 5] / 3).astype(int)); assert len(t) == len(carte); o = np.lexsort((np.arange(len(t)), -r[carte], t)); carte, coin = carte[o], coin.reshape(-1, 3)[o]
    C = np.stack([np.bincount(t, r[carte] >= q, len(B)) for q in range(len(ANN))], 1).astype("u2")   # combien de triangles par carreau, couche par couche
    _, debut, place = np.unique(carte, return_index=True, return_inverse=True); rang = np.empty(len(debut), int); rang[np.argsort(debut)] = np.arange(len(debut)); neuf = rang[place]; vieux = np.empty(len(debut), int); vieux[neuf] = carte   # les coins dans l'ordre des triangles : la carte graphique calcule tous ceux d'un ordre, du premier au dernier
    de = (vieux[:, None] * 4 + np.arange(4)).ravel(); A = {k: [w[0].reshape(-1, w[1])[de].ravel(), *w[1:]] for k, w in m["a"].items()}; i = neuf[:, None] * 4 + coin
    return {**m, "a": A, "i": i.ravel().astype("u2" if len(de) < 65536 else "u4"), "couches": C.ravel()}, f"{m['matiere']} {len(t)} triangles, " + " ".join(f"{100 * v / len(t):.0f} %" for v in C.sum(0))


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8", line_buffering=True); circuit = sys.argv[1]; reste = sys.argv[2:]; opt = lambda n, d: reste[reste.index(n) + 1] if n in reste else d
    page = ICI / opt("--page", f"dist/{circuit}-couches")
    if circuit == "col":
        from col_roules import LONG as long, ROULES as roules
    else:   # d'un endroit à un autre : le morceau va jusqu'au suivant, et le dernier jusqu'au bout
        c = json.loads((ICI / f"niveau-{circuit}" / "circuit.json").read_text(encoding="utf-8")); suite, long = c["morceaux"]["suite"], (ICI / f"niveau-{circuit}" / "route.bin").stat().st_size // 40; roules = [(a, b) for (a, _), (b, _) in zip(suite, suite[1:])]; assert [k for _, k in suite[:-1]] == list(range(len(roules)))   # le dernier de la liste : le départ, pour la sortie suivante
    choix = [int(v) for v in reste[0].split(",")] if reste and reste[0][0].isdigit() and circuit not in PICS else range(len(roules)); sys.argv = ["couches", circuit]   # un circuit qui retire des plantes se juge en entier
    fichiers = {k: ICI / f"niveau-{circuit}" / (f"monde-{k}.gz" if k else "monde.gz") for k in choix}
    depart = ICI / f"dist/couches-{circuit}"; relire = "--relire" in reste   # le décor d'avant et ce qu'on y a mesuré : --relire essaie un autre dosage (PICS, FINS) sans refaire le premier tour
    if relire:
        for f in fichiers.values(): shutil.copy2(depart / f.name, f)
    elif circuit in CLAIR: (depart / "allege").mkdir(parents=True, exist_ok=True); [shutil.copy2(f, depart / "allege" / f.name) for f in fichiers.values()]; eclaircir(fichiers, *CLAIR[circuit], FINS.get(circuit), SIMPLES.get(circuit, (0, 1, 2)))
    import fabriquer; refaire_page = lambda: fabriquer.page(page, None if circuit == "col" else f"niveau-{circuit}"); refaire_page()
    def regarder(sans):
        L = {}
        with ProcessPoolExecutor(2) as E:
            for k, mot, m in E.map(un, [(k, circuit, str(page), int(opt("--seuil", SEUILS.get(circuit, 2))), roules[k], long, sans) for k in choix]): L[k] = m; print(mot)
        return L
    if relire: mesures = pickle.loads((depart / "mesures.pkl").read_bytes())
    else:
        depart.mkdir(parents=True, exist_ok=True); [shutil.copy2(f, depart / f.name) for f in fichiers.values()]; mesures = regarder(False); (depart / "mesures.pkl").write_bytes(pickle.dumps(mesures))
    fin = FINS.get(circuit); passages, loin_de = (), None; deux = fin or circuit in PICS   # des plantes s'en vont pour de bon : il faut regarder de nouveau, celles de derrière et le sol
    if fin or circuit in PICS:
        import essai; from scipy.spatial import cKDTree
        if circuit == "col": from col_roules import SUITE, lequel; bords = [(lequel(m - 5), k, m) for m, k in SUITE[1:]]
        else: bords = [(a, b, m) for (_, a), (m, b) in zip(suite, suite[1:-1])]
        with essai.ouvrir("leger=1&diag=1&morceaux=0&vent=0&cable=0&veille=0&adversaires=0", dossier=str(page), taille=(1280, 720)) as (p, _): essai.pas_a_pas(p); passages = [(a, b, np.array(p.evaluate("s => { __b.pose(s, 20); return camera.position.toArray(); }", m))) for a, b, m in bords]; loin_de = circuit in LOINTAINES and (cKDTree(p.evaluate("() => { const L = []; for (let s = 0; s < LONG; s += 5) { const a = at(s); L.push([a.x, a.y + 3, a.z]); } return L; }")), *LOINTAINES[circuit])
    decider(fichiers, mesures, PICS.get(circuit, 0), fin, passages, PIC_SAPIN.get(circuit), loin_de)
    if deux: refaire_page(); decider(fichiers, regarder(True), 1, fin, passages); refaire_page()   # une fois les plantes inutiles parties, celles de derrière se voient de plus loin
    if deux:
        with ProcessPoolExecutor(2) as E:
            for k, mot, V in E.map(revoir, [(k, circuit, str(page), roules[k], long) for k in choix]):
                L = iter(V); dit = {}
                def mettre(m):
                    if "carreaux" not in m or m["matiere"] == "jmobile": return m   # le train et les barrières bougent : toujours là
                    v = next(L); assert len(v) == len(m["vue"])
                    if m["matiere"] == "jeau": return m   # l'eau, d'où l'atelier l'a dit
                    c = m["carreaux"].reshape(-1, 7)[:, 5:6] / 3; dit[m["matiere"]] = dit.get(m["matiere"], 0) + (np.unpackbits(v.reshape(len(c), -1), axis=1, bitorder="little") * c).sum() / max(1, (roules[k][1] - roules[k][0]) / 8); return {**m, "vue": v}
                refaire(fichiers[k], mettre); print(mot + " ; triangles par endroit : " + ", ".join(f"{a} {b:.0f}" for a, b in dit.items()))
    if deux: refaire_page()   # avec ce dernier tour, sinon la page montre encore les trous
