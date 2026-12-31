"""Ce qui saute aux yeux dans les plantes d'un circuit (le petit col d'abord ; tous depuis le 30/12), d'une image à la suivante (Kiki, 29/12 : « des arbres apparaissent », « des feuilles passent l'une au-dessus de l'autre, elles clignotent »).
On avance de 7 cm à la fois (le quart d'une image à 30 km/h : un mouvement normal change peu, un vrai saut reste entier) et on compte les points que montre chaque carte de feuilles ou d'herbe. Une carte qui passe d'un coup de rien à beaucoup APPARAÎT ; une carte déjà là qui gagne ou perd d'un coup plus du tiers de ses points, au profit d'une voisine, CLIGNOTE.
    python outils/sauts.py dossier [pas=90] [de=0 a=fin] [images=20] [plus="&..."]     dossier : une page déjà faite (dist, dist/col-net)
Par endroit : points (sur 921 600) qui changent ainsi, par image du jeu (28 cm), en moyenne sur `images` pas ; ~1 min pour tout le tour."""
import json, sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
ICI = Path(__file__).resolve().parent.parent; sys.path[:0] = [str(ICI), str(ICI / "outils"), str(ICI / "atelier")]
import essai
from inspecter import morceaux

SAUTS = """async ([k, S_, N]) => { const gl = renderer.getContext(), W = 1280, H = 720, cible = new THREE.WebGLRenderTarget(W, H), noms = MATIERES.jfeuilles ? ["jfeuilles", "jherbe"] : ["feuilles", "touffes"], lire = renderer.getRenderTarget, px = new Uint8Array(W * H * 4), q32 = new Uint32Array(px.buffer);
  for (const n of noms) { const m = MATIERES[n]; m.alphaToCoverage = false; m.vertexShader = m.vertexShader.replace("void main() {", "flat varying highp float vNum; void main() { vNum = float(gl_VertexID >> 2);"); m.fragmentShader = m.fragmentShader.replace("void main() {", "flat varying highp float vNum; void main() {").replace(/\\}\\s*$/, ` highp float q = floor(vNum + .5); gl_FragColor = vec4(mod(q, 256.) / 255., mod(floor(q / 256.), 256.) / 255., floor(q / 65536.) / 255., ${n === noms[1] ? ".2" : ".4"}); }`); m.customProgramCacheKey = () => "sauts" + n; m.needsUpdate = true; }
  const voir = () => { suivreCiel(); majBlocs(camera); placer(); renderer.setRenderTarget(cible); renderer.getRenderTarget = () => null; renderer.clear(); renderer.render(scene, camera); renderer.getRenderTarget = lire; renderer.readRenderTargetPixels(cible, 0, 0, W, H, px); renderer.setRenderTarget(null);
    const F = new Map(), G = new Map(); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const v = q32[y * W + x], a = v >>> 24; if (a !== 102 && a !== 51) continue; const L = a === 102 ? F : G, c = v & 0xFFFFFF; let e = L.get(c); if (!e) L.set(c, e = [0, 0, 0, 0]); e[0]++; e[1] += x; e[2] += y; if (x < 24 || x > W - 25 || y < 24 || y > H - 25) e[3] = 1; } return [F, G]; };
  const R = [], vrai = dessiner; dessiner = () => {}; DIAG.course.v = 8.3;
  for (const s of S_) { __b.pose(s, 24); BLOCS.vue = null; let avant = voir(); const c0 = camera.position.clone(), r = {s, feuilles: {apparait: 0, clignote: 0}, herbe: {apparait: 0, clignote: 0}, pires: []};
    for (let i = 1; i <= N; i++) { S.s = s + i * .07; __b.image(); const la = voir();
      for (const [j, n] of [[0, "feuilles"], [1, "herbe"]]) { const A = avant[j], B = la[j]; for (const c of new Set([...A.keys(), ...B.keys()])) { const a = A.get(c), b = B.get(c), p = a ? a[0] : 0, q = b ? b[0] : 0, e = Math.abs(p - q), bord = a && a[3] || b && b[3]; if (bord || e < 24) continue;
        const quoi = Math.min(p, q) < 4 ? "apparait" : e > .34 * Math.max(p, q) ? "clignote" : null; if (!quoi) continue; r[n][quoi] += 4 * e / N; const m = q > p ? b : a; r.pires.push([e, n, quoi, p, q, Math.round(m[1] / m[0]), H - Math.round(m[2] / m[0]), i]); } }
      avant = la; }
    r.pires.sort((a, b) => b[0] - a[0]); r.pires.length = Math.min(r.pires.length, 5); r.avance = camera.position.distanceTo(c0); r.cartes = avant.map(L => L.size); R.push(r); await new Promise(f => setTimeout(f, 0)); }
  dessiner = vrai; return R; }"""


def compter(d, L, images=20, plus="", T=()):
    def un(q):
        a, b, k = q; M = [m for m in L if a <= m < b]
        if not M: return []
        with essai.ouvrir(f"leger=1&diag=1&morceaux={k}&s={M[0]}&vent=0&cable=0&veille=0&adversaires=0{plus}", dossier=d, taille=(1280, 720)) as (p, _):
            p.wait_for_function("k => MORCEAU.L[k] && MORCEAU.L[k].pret", arg=k, timeout=90000); essai.pas_a_pas(p); p.set_default_timeout(300000); p.evaluate('s => { __b.pose(s, 24); dessiner(); }', M[0]); assert p.evaluate('MORCEAU.ici') == k; r = p.evaluate(SAUTS, [k, M, images]); assert not p.evaluate("__erreurs.length")
            if essai.perdue(p) or not all(max(v["cartes"]) for v in r): raise essai.Perdue(f"morceau {k}, des images vides")   # sinon l'outil dirait 0 partout ; se placer d'abord : sans ça, il restait dans le décor du départ (31/12)
            return r
    with ThreadPoolExecutor(2) as E: return sorted(sum(E.map(lambda q: essai.reprendre(lambda: un(q)), T), []), key=lambda r: r["s"])


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8", line_buffering=True); d, *q = sys.argv[1:]; o = dict(v.split("=", 1) for v in q); T, LONG = morceaux(d); LONG = int(LONG); pas = int(o.get("pas", 90 * LONG // 2197)); L = [m % LONG for m in range(int(o.get("de", 0)) + pas // 2, int(o.get("a", LONG)), pas)]
    R = compter(ICI / d, L, int(o.get("images", 20)), o.get("plus", ""), T)
    faux = [r['s'] for r in R if not .5 < r['avance'] / (.07 * int(o.get('images', 20))) < 2]; assert not faux, ('la caméra n\'avance pas', [(r['s'], round(r['avance'], 2), r['cartes']) for r in R])
    for r in R: print(f"{r['s']:5.0f} m : " + " | ".join(f"{n} : apparaît {r[n]['apparait']:5.0f}, clignote {r[n]['clignote']:5.0f}" for n in ("feuilles", "herbe")) + " | " + " ; ".join(f"{w[1][:4]} {w[2][:4]} {w[3]}->{w[4]} en {w[5]},{w[6]}" for w in r["pires"][:3]))
    print("en moyenne : " + " | ".join(f"{n} : apparaît {sum(r[n]['apparait'] for r in R) / len(R):.0f}, clignote {sum(r[n]['clignote'] for r in R) / len(R):.0f}" for n in ("feuilles", "herbe")))
