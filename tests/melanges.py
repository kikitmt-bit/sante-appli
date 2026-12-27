"""Le contrôle des mélanges du vélo : tout va avec tout, rien ne se touche.

    python tests/melanges.py [N]     toutes les pièces deux à deux, puis N vélos tirés au sort (1 000 sans rien dire) ; plusieurs fenêtres à la fois

Ce qui est regardé (`verifier` de coureur/velopop.js) : aucune pièce dans un pneu, même quand la fourche s'enfonce ou que le vélo penche sur ses deux roues avant ;
aucun accessoire là où passent les pieds ni dans un autre accessoire ; l'avant ne dépasse pas 90 cm ; rien sous la route. Puis, cycliste en selle : chaque main
posée sur sa barre, les doigts refermés dessus, le poignet souple, les pieds sur les pédales, les mains loin des cuisses, tout un tour de pédale, avec chaque guidon, chaque position, chaque avant et chaque prise (danseuse et virage compris). Et chaque peinture se pose sur chaque cadre et chaque avant. Le même tirage à chaque fois : un défaut se retrouve."""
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
ASSIS = """async ([M, DE]) => { const P = VeloPop.PIECES, B = equipementPuys(false), R = []; let n = 0, pire = 0, rang = 0; const V = () => new THREE.Vector3(), au = o => V().setFromMatrixPosition(o.matrixWorld), deg = 180 / Math.PI, coin = (a, o, b) => a.clone().sub(o).angleTo(b.clone().sub(o)) * deg;
  const loin = (p, a, b) => { const d = b.clone().sub(a), t = Math.max(0, Math.min(1, p.clone().sub(a).dot(d) / d.lengthSq())); return p.distanceTo(a.clone().addScaledVector(d, t)); };
  for (const guidon in P.guidon.choix) for (const position in P.position.choix) for (const avant in P.avant.choix) { if (rang++ % DE !== M) continue; const e = await Coureur.equipage({velo: VeloPop.fabriquer(Object.assign({}, B.velo, {guidon, position, avant}))}); e.gestesAuto = false; e.prochainRegard = 1e9;
    for (const m of ["cocottes", "haut", "bas", "danse", "virage"]) { const prise = {haut: "cintre_", bas: "bas_", virage: "bas_"}[m] || "cocotte_", o = {cadence: 80, vitesse: 6, effort: .4, mains: {haut: "haut", bas: "bas", virage: "bas"}[m] || "cocottes", danse: m === "danse", virage: m === "virage" ? .3 : 0};
      for (let i = 0; i < 40; i++) e.poser(1 / 30, o);
      for (let k = 0; k < 8; k++) { e.poser(1 / 11, o); e.groupe.updateMatrixWorld(true); n++; const dit = q => R.push(`${guidon} ${position} ${avant} ${m} : ${q}`);
        for (const c of ["l", "r"]) { const O = x => au(e.os[x + "_" + c]), b = e.vo[prise + c], q = b.userData.prise, a = au(b), T = V().fromArray(q.axe).transformDirection(b.matrixWorld), main = O("hand"), co = O("lowerarm"), dd = O("middle_01"), nom = c === "l" ? "gauche" : "droite";
          const axe = p => { const d = p.clone().sub(a); return d.addScaledVector(T, -d.dot(T)).length(); }, tenu = a.distanceTo(main), plie = 180 - coin(co, main, dd); pire = Math.max(pire, tenu);
          if (tenu > .115 || tenu < .075) dit(`la main ${nom} à ${(tenu * 100).toFixed(1)} cm de sa barre`);
          if (plie > (m === "danse" ? 76 : 60)) dit(`le poignet ${nom} plié de ${plie.toFixed(0)} degrés`);
          for (const d of ["index", "middle", "ring", "pinky", "thumb"]) { const x = axe(O(d + "_03")); if (x < q.r + .004 || x > q.r + .034) dit(`${d} ${nom} : ${x < q.r + .004 ? "dans la barre" : "ne touche pas la barre"} (${((x - q.r) * 100).toFixed(1)} cm)`); }
          const pied = au(e.vo["appui_" + c]).distanceTo(O("ball")); if (pied > .02) dit(`le pied ${nom} à ${(pied * 100).toFixed(1)} cm de la pédale`);
          const g = coin(O("thigh"), O("calf"), O("foot")); if (g > 177 || g < 55) dit(`le genou ${nom} à ${g.toFixed(0)} degrés`);
          for (const h of ["l", "r"]) { const x = loin(au(e.os["middle_01_" + h]), O("thigh"), O("calf")); if (x < .075) dit(`une main dans la cuisse (${(x * 100).toFixed(1)} cm)`); } } } }
    e.groupe.traverse(o => o.geometry && o.geometry.dispose()); }
  return {n, pire, R}; }"""

PARTS = 4 if os.environ.get("BULLE_CHROME") else 2   # combien de fenêtres à la fois : le même travail, partagé (deux sur le PC de Kiki : 7,7 Go)


def morceau(q):
    n, m = q
    with ouvrir("leger=1&diag=1&morceaux=0", dossier=PAGE) as (p, s):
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
