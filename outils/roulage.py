"""Ce qui fait des accrocs de 0,1 s sur l'écran du vélo, compté sur ce PC : python outils/roulage.py dossier [de=600] [sec=50] [vite=20]
La cadence du PC, même ralenti, ne les montre pas ; le compteur du jeu non plus (28/12 : 29,1 images/s à l'ancien petit col et au nouveau, mais 4 accrocs par tour et 17). Ce qui se compte ici, et ce qu'il faut viser :
- les ordres de dessin du décor (un par suite de carreaux, blocs.js) : 200 par image environ ; à 500, plus de marge pendant un chargement ;
- la mémoire demandée à la carte graphique en roulant (100 Ko et plus) : rien, les deux jeux de places sont faits au départ (suite.js) ;
- les grands ménages de la mémoire du navigateur, aussi petite que sur le vélo : aucun, ou un seul ;
- le décor suivant : prêt en quelques secondes. La vraie mesure reste outils/velo/tour.py, sur le vélo."""
import sys
from pathlib import Path
ICI = Path(__file__).resolve().parents[1]; sys.path[:0] = [str(ICI / "outils/velo"), str(ICI / "outils"), str(ICI)]
A = [a for a in sys.argv[1:] if "=" not in a]; O = dict(a.split("=", 1) for a in sys.argv[1:] if "=" in a); sys.argv = sys.argv[:1]
import essai, tour

COMPTER = """() => { const gl = renderer.getContext(), R = window.__roule = {demandes: [], ordres: [], prets: []}, d0 = dessiner; let rang = MORCEAU.rang, t = 0;
  for (const n of ["bufferData", "texImage2D"]) { const f = gl[n]; gl[n] = function (...a) { const o = n === "bufferData" ? (typeof a[1] === "number" ? a[1] : a[1].byteLength) : a.length > 8 ? a[3] * a[4] * 4 : 0; if (o >= 1e5) R.demandes.push([Math.round(S.s), n, Math.round(o / 1024)]); return f.apply(gl, a); }; }
  dessiner = function () { R.ordres.push(BLOCS.liste.reduce((s, M) => s + M.userData.bloc.n, 0)); return d0.apply(this, arguments); };
  setInterval(() => { if (MORCEAU.rang !== rang) { rang = MORCEAU.rang; t = performance.now(); } if (t && !MORCEAU.travail) { R.prets.push([Math.round(S.s), Math.round((performance.now() - t) / 100) / 10]); t = 0; } }, 20); }"""

if __name__ == "__main__":
    d, de, sec, v = A[0], float(O.get("de", 600)), float(O.get("sec", 50)), float(O.get("vite", 20))
    with essai.ouvrir(tour.PARAMETRES, dossier=str(ICI / d), reglages=["--js-flags=--max-old-space-size=512 --max-semi-space-size=2"]) as (p, _):
        p.evaluate(tour.DEUX); de %= p.evaluate("LONG"); p.evaluate(f"__diag.course({de}, 1e6, .01); 1"); p.wait_for_timeout(500); p.wait_for_function("MORCEAU.ici === MORCEAU.voulu(S.s) && !MORCEAU.travail", timeout=60000); p.evaluate(COMPTER)
        c = p.context.new_cdp_session(p); E = []; fini = []; c.on("Tracing.dataCollected", lambda q: E.extend(q["value"])); c.on("Tracing.tracingComplete", lambda q: fini.append(1))
        c.send("Tracing.start", {"traceConfig": {"includedCategories": ["devtools.timeline", "v8", "blink.user_timing"]}, "transferMode": "ReportEvents"}); p.evaluate("performance.mark('roulage')"); r = p.evaluate(tour.TOUR % (v, de, int(sec * 1000))); c.send("Tracing.end")
        while not fini: p.wait_for_timeout(100)
        m = next(e for e in E if e["name"] == "roulage"); G = sorted(e["dur"] / 1000 for e in E if e["name"] == "MajorGC" and e.get("ph") == "X" and (e["pid"], e["tid"]) == (m["pid"], m["tid"])); q = p.evaluate("__roule"); N = q["ordres"]; F = r["F"]
        print(f"{d}, de {F[0][0]:.0f} à {F[-1][0]:.0f} m : {len(F)} images en {(F[-1][1] - F[0][1]) / 1000:.0f} s | ordres de dessin : {sum(N) / len(N):.0f} par image, {max(N)} au pire | demandé à la carte graphique : {q['demandes'][:6] or 'rien'} | grands ménages : {len(G)}{f' ({G[-1]:.0f} ms)' if G else ''}"
              f" | décor suivant prêt en : {', '.join(f'{t} s ({s} m)' for s, t in q['prets'])} | erreurs {r['erreurs']}")
