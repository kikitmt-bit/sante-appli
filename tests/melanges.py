"""Le contrôle des mélanges du vélo : tout va avec tout, rien ne se touche.

    python tests/melanges.py [N]     toutes les pièces deux à deux, puis N vélos tirés au sort (1 000 sans rien dire) ; plusieurs fenêtres à la fois

Ce qui est regardé (`verifier` de coureur/velopop.js) : aucune pièce dans un pneu, même quand la fourche s'enfonce ou que le vélo penche sur ses deux roues avant ;
aucun accessoire là où passent les pieds ni dans un autre accessoire ; l'avant ne dépasse pas 90 cm ; rien sous la route. Puis, cycliste assis : les mains sur le
guidon et les pieds sur les pédales, avec chaque guidon, chaque position et chaque avant. Et chaque peinture se pose sur chaque cadre et chaque avant. Le même tirage à chaque fois : un défaut se retrouve."""
import os
import sys
import time
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "outils"))
from essai import ICI, fabriquer, ouvrir

PAGE = ICI / "dist"

MELANGER = """([N, M, DE]) => { const P = VeloPop.PIECES, B = equipementPuys(false).velo, K = Object.keys(P).filter(k => !P[k].plusieurs && k !== "finition"), X = Object.keys(P.extras.choix), L = P.extras.lieux, D = {}; let n = 0, rang = 0, s = 7, t0 = performance.now();
  const r = m => (s = (s * 16807) % 2147483647) % m, base = () => JSON.parse(JSON.stringify(B)), dire = (q, f) => { const c = q.replace(/ \\([\\d.]+ mm\\)/, ""); (D[c] = D[c] || {n: 0, q, ex: K.map(k => f[k]).concat(f.extras).join(" ")}).n++; };
  const voir = f => { n++; try { for (const q of VeloPop.controler(f)) dire(q, f); } catch (e) { dire("PLANTE : " + e.message, f); } };
  const V = K.concat(X), val = k => k in P ? Object.keys(P[k].choix) : [k], mettre = (f, k, v) => { if (k in P) f[k] = v; else f.extras = f.extras.filter(x => L[x] !== L[k]).concat(k); };
  for (let i = 0; i < V.length; i++) for (let j = 0; j < i; j++) for (const a of val(V[i])) for (const b of val(V[j])) { const f = base(); f.extras = []; mettre(f, V[i], a); mettre(f, V[j], b); if (rang++ % DE === M) voir(f); }
  const paires = n; for (let i = 0; i < N; i++) { const f = base(); f.extras = []; for (const k of K) { const o = Object.keys(P[k].choix); f[k] = o[r(o.length)]; } for (const x of X) if (r(3)) mettre(f, x); if (rang++ % DE === M) voir(f); }
  return {paires, n, D, ms: performance.now() - t0}; }"""
PEINDRE = """([M, DE]) => { const P = VeloPop.PIECES, B = equipementPuys(false).velo, R = []; let rang = 0, n = 0;
  for (const cadre in P.cadre.choix) for (const avant in P.avant.choix) for (const finition in P.finition.choix) { if (rang++ % DE !== M) continue; n++; const v = VeloPop.fabriquer(Object.assign({}, B, {cadre, avant, finition})).scene;
    v.traverse(o => { if (!o.isMesh) return; for (const k of ["position", "normal", "color", "motif"]) { const a = o.geometry.attributes[k]; if (a && !a.array.every(x => x === x)) R.push(`${finition} sur ${cadre} (${avant}) : ${k} faux`); } o.geometry.dispose(); }); }
  return {n, R}; }"""
ASSIS = """async ([M, DE]) => { const P = VeloPop.PIECES, B = equipementPuys(false), R = []; let n = 0, pire = 0; let rang = 0; const v = new THREE.Vector3(), w = new THREE.Vector3();
  for (const guidon in P.guidon.choix) for (const position in P.position.choix) for (const avant in P.avant.choix) { if (rang++ % DE !== M) continue; const e = await Coureur.equipage({velo: VeloPop.fabriquer(Object.assign({}, B.velo, {guidon, position, avant}))}); e.gestesAuto = false; e.prochainRegard = 1e9;
    for (const mains of ["cocottes", "haut", "bas"]) { for (let i = 0; i < 40; i++) e.poser(1 / 30, {cadence: 80, vitesse: 6, effort: .4, mains, danse: false}); e.groupe.updateMatrixWorld(true); n++;
      for (const c of ["l", "r"]) { const a = e.vo[{cocottes: "cocotte_", haut: "cintre_", bas: "bas_"}[mains] + c].getWorldPosition(v), m = e.os["hand_" + c].getWorldPosition(w), d = a.distanceTo(m), p = e.vo["appui_" + c].getWorldPosition(v).distanceTo(e.os["ball_" + c].getWorldPosition(w)); pire = Math.max(pire, d); if (d > .125) R.push(`${guidon} ${position} ${avant} ${mains} : la main ${c} à ${(d * 100).toFixed(0)} cm du guidon`); if (p > .06) R.push(`${guidon} ${position} ${avant} : le pied ${c} à ${(p * 100).toFixed(0)} cm de la pédale`); } }
    e.groupe.traverse(o => o.geometry && o.geometry.dispose()); }
  return {n, pire, R}; }"""

PARTS = 4 if os.environ.get("BULLE_CHROME") else 2   # combien de fenêtres à la fois : le même travail, partagé (deux sur le PC de Kiki : 7,7 Go)


def morceau(q):
    n, m = q
    with ouvrir("leger=1&diag=1", dossier=PAGE) as (p, s):
        p.set_default_timeout(170000)
        p.wait_for_function("COUREUR.etat === 'pret'")
        return p.evaluate(MELANGER, [n, m, PARTS]), p.evaluate(ASSIS, [m, PARTS]), p.evaluate(PEINDRE, [m, PARTS]), p.evaluate("__erreurs")


if __name__ == "__main__":
    fabriquer.page(PAGE)
    N, t0 = int(sys.argv[1]) if len(sys.argv) > 1 else 1000, time.time()
    with ProcessPoolExecutor(PARTS) as ex:
        R = list(ex.map(morceau, [(N, m) for m in range(PARTS)]))
    D, trop = {}, sorted({e for *_, E in R for e in E})
    for r, *_ in R:
        for c, d in r["D"].items():
            D.setdefault(c, dict(d, n=0))["n"] += d["n"]
    paires, tires, poses = sum(r["n"] for r, *_ in R) - N, N, sum(a["n"] for _, a, *_ in R)
    print(f"{paires} paires et {tires} vélos tirés au sort, {poses} postures, {sum(f["n"] for _, _, f, _ in R)} peintures ({time.time() - t0:.0f} s ; la main au plus loin : {max(a['pire'] for _, a, *_ in R) * 100:.0f} cm de sa prise)")
    trop += [f"{d['n']} fois : {d['q']}   par exemple : {d['ex']}" for c, d in sorted(D.items(), key=lambda x: -x[1]["n"])] + [q for _, a, *_ in R for q in a["R"]][:20] + [q for _, _, f, _ in R for q in f["R"]][:20]
    print("\n".join(["ÇA COINCE :"] + trop) if trop else "BON : tout va avec tout")
    sys.exit(bool(trop))
