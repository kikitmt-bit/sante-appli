"""Le sol a-t-il des trous ? (30/12 : à 1125 m du petit col, un bout de pré manquait et l'on voyait le ciel au travers.) Tous les 3 m, la vraie vue du jeu sans ciel, avec le sol seul : un vide entouré de sol est un trou ; on ne garde que ce qui se voit aussi avec tout le décor.
    python outils/trous_sol.py dist/page [pas=3] [images=dossier] [heure=neige]     n'importe quel circuit ; ~1 min au petit col ; à passer après alleger.py (c'est lui qui retire du sol)"""
import base64, sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

ICI = Path(__file__).resolve().parents[1]; sys.path[:0] = [str(ICI / "outils"), str(ICI)]
import essai
from inspecter import HEURES, morceaux

VIDE = """([s, voir]) => { __b.pose(s, 3); const gl = renderer.getContext(), W = __b.W, H = __b.H, N = new Map(Object.entries(MATIERES).map(([a, b]) => [b, a])), cache = [];
  const lire = () => { RENDU_TOT.pret = false; dessiner(); const A = new Uint8Array(W * H * 4); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, A); const V = new Uint8Array(W * H); for (let i = 0; i < W * H; i++) V[i] = A[4 * i] > 250 && A[4 * i + 1] < 5 && A[4 * i + 2] > 250 ? 1 : 0; return V; };
  const eteindre = f => scene.children.forEach(o => { if (o.visible && f(o)) { o.visible = false; cache.push(o); } }), sol = o => o.name === "decor" && !/feuilles|herbe|touffes|bati|troncs|dessins|grilles|arete|crete|fils|mobile/i.test(N.get([].concat(o.material)[0]) || "");
  renderer.setClearColor(0xff00ff, 1); eteindre(o => o.name !== "decor"); const T = lire(); eteindre(o => !sol(o)); const V = lire(); cache.forEach(o => o.visible = true);
  const P = []; const suivre = (i, f) => { P.push(i); V[i] = 2; while (P.length) { const j = P.pop(), x = j % W; f && f(j); for (const q of [x > 0 ? j - 1 : -1, x < W - 1 ? j + 1 : -1, j - W, j + W]) if (q >= 0 && q < W * H && V[q] === 1) { V[q] = 2; P.push(q); } } };
  for (let x = 0; x < W; x++) if (V[(H - 1) * W + x] === 1) suivre((H - 1) * W + x); const R = [];
  for (let i = 0; i < W * H; i++) if (V[i] === 1) { let n = 0, vu = 0, X = 0, Y = 0; suivre(i, j => { n++; vu += T[j]; X += j % W; Y += H - 1 - (j / W | 0); }); if (vu > 2) R.push([vu, Math.round(X / n), Math.round(Y / n)]); }
  let im = null; if (voir && R.length) { dessiner(); im = renderer.domElement.toDataURL("image/png"); } return [R.sort((a, b) => b[0] - a[0]).slice(0, 5), im]; }"""


def chercher(d, pas=3, images=None, heure="jour"):
    T, L = morceaux(d)
    def un(q):
        a, b, k = q; M = []; m = max(1, a)
        while m < min(b, L): M.append(m); m += pas
        R = []
        with essai.ouvrir(f"leger=1&diag=1&morceaux={k}&s={M[0]:.0f}&vent=0&cable=0&veille=0&adversaires=0{HEURES.get(heure, '&ambiance=' + heure)}", dossier=d, taille=(960, 540)) as (p, _):
            p.wait_for_function("k => MORCEAU.L[k] && MORCEAU.L[k].pret", arg=k); p.set_default_timeout(200000); essai.pas_a_pas(p)
            for m in M:
                F, im = p.evaluate(VIDE, [m, bool(images)]); R += [(m, *f) for f in F]
                if im: Path(images).mkdir(parents=True, exist_ok=True); (Path(images) / f"{m:06.1f}.png").write_bytes(base64.b64decode(im.split(",")[1]))
            if essai.perdue(p): raise essai.Perdue(f"morceau {k}")
            assert not p.evaluate("__erreurs.length"), p.evaluate("__erreurs")
        return R
    with ThreadPoolExecutor(2) as E: return sorted(sum(E.map(lambda q: essai.reprendre(lambda: un(q)), T), []))


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8", line_buffering=True); d, *q = sys.argv[1:]; o = dict(v.split("=", 1) for v in q); R = chercher(d, float(o.get("pas", 3)), o.get("images"), o.get("heure", "jour"))
    for m, n, x, y in R: print(f"{m:7.1f} m : un trou de {n} points en {x},{y} (sur 960 x 540)")
    print(len({r[0] for r in R}), "vues avec un trou dans le sol")
