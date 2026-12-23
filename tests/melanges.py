"""Le contrôle des mélanges du vélo : tout va avec tout, rien ne se touche.

    python tests/melanges.py [N]     toutes les pièces deux à deux, puis N vélos tirés au sort (1 000 sans rien dire, ~45 s)

Ce qui est regardé (`verifier` de coureur/velopop.js) : aucune pièce dans un pneu, même quand la fourche s'enfonce ou que le vélo penche sur ses deux roues avant ;
aucun accessoire là où passent les pieds ni dans un autre accessoire ; l'avant ne dépasse pas 90 cm ; rien sous la route. Puis, cycliste assis : les mains sur le
guidon et les pieds sur les pédales, avec chaque guidon, chaque position et chaque avant. Le même tirage à chaque fois : un défaut se retrouve."""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "outils"))
from essai import ouvrir

MELANGER = """N => { const P = VeloPop.PIECES, B = equipementPuys(false).velo, K = Object.keys(P).filter(k => !P[k].plusieurs), X = Object.keys(P.extras.choix), L = P.extras.lieux, D = {}; let n = 0, s = 7, t0 = performance.now();
  const r = m => (s = (s * 16807) % 2147483647) % m, base = () => JSON.parse(JSON.stringify(B)), dire = (q, f) => { const c = q.replace(/ \\([\\d.]+ mm\\)/, ""); (D[c] = D[c] || {n: 0, q, ex: K.map(k => f[k]).concat(f.extras).join(" ")}).n++; };
  const voir = f => { n++; try { for (const q of VeloPop.controler(f)) dire(q, f); } catch (e) { dire("PLANTE : " + e.message, f); } };
  const V = K.concat(X), val = k => k in P ? Object.keys(P[k].choix) : [k], mettre = (f, k, v) => { if (k in P) f[k] = v; else f.extras = f.extras.filter(x => L[x] !== L[k]).concat(k); };
  for (let i = 0; i < V.length; i++) for (let j = 0; j < i; j++) for (const a of val(V[i])) for (const b of val(V[j])) { const f = base(); f.extras = []; mettre(f, V[i], a); mettre(f, V[j], b); voir(f); }
  const paires = n; for (let i = 0; i < N; i++) { const f = base(); f.extras = []; for (const k of K) { const o = Object.keys(P[k].choix); f[k] = o[r(o.length)]; } for (const x of X) if (r(3)) mettre(f, x); voir(f); }
  return {paires, n, D, ms: performance.now() - t0}; }"""
ASSIS = """async () => { const P = VeloPop.PIECES, B = equipementPuys(false), R = []; let n = 0, pire = 0; const v = new THREE.Vector3(), w = new THREE.Vector3();
  for (const guidon in P.guidon.choix) for (const position in P.position.choix) for (const avant in P.avant.choix) { const e = await Coureur.equipage({velo: VeloPop.fabriquer(Object.assign({}, B.velo, {guidon, position, avant}))}); e.gestesAuto = false; e.prochainRegard = 1e9;
    for (const mains of ["cocottes", "haut", "bas"]) { for (let i = 0; i < 40; i++) e.poser(1 / 30, {cadence: 80, vitesse: 6, effort: .4, mains, danse: false}); e.groupe.updateMatrixWorld(true); n++;
      for (const c of ["l", "r"]) { const a = e.vo[{cocottes: "cocotte_", haut: "cintre_", bas: "bas_"}[mains] + c].getWorldPosition(v), m = e.os["hand_" + c].getWorldPosition(w), d = a.distanceTo(m), p = e.vo["appui_" + c].getWorldPosition(v).distanceTo(e.os["ball_" + c].getWorldPosition(w)); pire = Math.max(pire, d); if (d > .125) R.push(`${guidon} ${position} ${avant} ${mains} : la main ${c} à ${(d * 100).toFixed(0)} cm du guidon`); if (p > .06) R.push(`${guidon} ${position} ${avant} : le pied ${c} à ${(p * 100).toFixed(0)} cm de la pédale`); } }
    e.groupe.traverse(o => o.geometry && o.geometry.dispose()); }
  return {n, pire, R}; }"""

if __name__ == "__main__":
    with ouvrir("leger=1&diag=1") as (p, s):
        p.set_default_timeout(170000)
        p.wait_for_function("COUREUR.etat === 'pret'")
        r, a = p.evaluate(MELANGER, int(sys.argv[1]) if len(sys.argv) > 1 else 1000), p.evaluate(ASSIS)
        trop = p.evaluate("__erreurs")
    print(f"{r['paires']} paires et {r['n'] - r['paires']} vélos tirés au sort ({r['ms'] / 1000:.0f} s) ; {a['n']} postures (la main au plus loin : {a['pire'] * 100:.0f} cm de sa prise)")
    trop += [f"{d['n']} fois : {d['q']}   par exemple : {d['ex']}" for c, d in sorted(r["D"].items(), key=lambda x: -x[1]["n"])] + a["R"][:20]
    print("\n".join(["ÇA COINCE :"] + trop) if trop else "BON : tout va avec tout")
    sys.exit(bool(trop))
