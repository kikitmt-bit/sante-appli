"""Ce que coûte chaque matière, à quelques endroits, sur l'écran du vélo (25/12) : on roule sur place (12 m, à 45 km/h, avec la vraie caméra) et on éteint une matière à la fois.
    « dist/japon?reglage=1 » : avec un réglage de plus dans l'adresse.
    python outils/velo/detail.py --libre dist/japon 1480,1560 [jfeuilles,sol+loin,… (« + » : ensemble ; cyclistes : le deuxième seulement, « moi » pour le mien) ou un essai de réglage : filtre, solAvant…]
Pour chaque ligne : images par seconde, travail de la carte graphique par image (en millions de tours : au plus ~27 pour tenir 30 images par seconde), et l'économie quand la matière est éteinte.
Mêmes règles que tour.py : le vélo libre, le PC au repos ; tout est refermé à la fin."""
import json
import os
import re
import statistics
import sys
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import cdp  # noqa: E402
import tour  # noqa: E402

VA = "(async () => { __diag.course(%d, 12, 12.5); const t = performance.now(); while (performance.now() - t < 90000) { await new Promise(r => setTimeout(r, 300)); if (typeof MORCEAU === 'undefined' || (MORCEAU.L[MORCEAU.voulu(S.s)] && MORCEAU.ici === MORCEAU.voulu(S.s) && !MORCEAU.travail)) break; } await new Promise(r => setTimeout(r, 1500)); return Math.round(S.s); })()"
ETEINT = "(() => { const N = '%s'.split('+'), sans = k => N.includes(k) || N.includes('rien'); for (const [k, m] of Object.entries(MATIERES)) { if (m.__vu === undefined) m.__vu = m.visible; m.visible = m.__vu && !sans(k); } COUREUR.g.visible = AMI.route = !sans('cyclistes'); for (const k of ['dome', 'montagnes', 'sommet']) if (CIEL[k]) CIEL[k].material.visible = !sans('ciel'); return N.every(k => !k || MATIERES[k] || ['cyclistes', 'ciel', 'rien'].includes(k)); })()"
IPS = "(async () => { const a = DIAG.rafs; const m = await __diag.mesurer(%s); return [m.ips, m.calls.med, m.tri.med]; })()"
SONDE = "for i in 1 2 3 4 5 6 7 8 9 10 11 12 13 14; do cat /proc/mali/utilization; grep -o 'g_cur_opp_freq = [0-9]*' /proc/gpufreq/gpufreq_var_dump; sleep 0.4; done"


TEX = "(() => { const gl = renderer.getContext(); for (const t of [%s]) { renderer.state.bindTexture(gl.TEXTURE_2D, renderer.properties.get(t).__webglTexture); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.%s); } renderer.state.unbindTexture(); return 1; })()"
RANG = "(() => { for (const o of scene.children) if (o.name === 'decor' && [%s].includes(o.material)) o.renderOrder = %s; return 1; })()"
# des essais de réglage : ce qu'on fait, puis comment revenir
ESSAIS = {"filtre": (TEX % ("FEUILLES.page.value, MATIERES.touffes.uniforms.uT.value", "LINEAR_MIPMAP_NEAREST"), TEX % ("FEUILLES.page.value, MATIERES.touffes.uniforms.uT.value", "LINEAR_MIPMAP_LINEAR")),
          "batiAvant": (RANG % ("MATIERES.jbati", "-2.5"), RANG % ("MATIERES.jbati", "0")), "solAvant": (RANG % ("MATIERES.jsol", "-2.5"), RANG % ("MATIERES.jsol", "1")), "herbeApres": (RANG % ("MATIERES.jherbe", "4"), RANG % ("MATIERES.jherbe", "2")),
          "grain": (TEX % ("SOL.grain.value, SOL.chemins.value", "LINEAR_MIPMAP_NEAREST"), TEX % ("SOL.grain.value, SOL.chemins.value", "LINEAR_MIPMAP_LINEAR"))}
# l'image en petit : ce qui reste est le prix des triangles et du fond ; un shader changé en route, puis remis
def shader(noms, avant, apres, ou="fragmentShader"):
    k = json.dumps([noms, avant, apres, ou])
    return (f"(() => {{ const [N, a, b, ou] = {k}; for (const n of N) {{ const m = MATIERES[n]; m.__v = m.__v || {{f: m.fragmentShader, v: m.vertexShader, c: m.customProgramCacheKey}}; if (!m[ou].includes(a)) throw n + ' : ' + a; m[ou] = m[ou].split(a).join(b); const cle = AMBIANCE.cle + m.vertexShader + m.fragmentShader; m.customProgramCacheKey = () => cle; m.needsUpdate = true; }} return 1; }})()",
            f"(() => {{ for (const n of {json.dumps(noms)}) {{ const m = MATIERES[n]; m.fragmentShader = m.__v.f; m.vertexShader = m.__v.v; m.customProgramCacheKey = m.__v.c; m.needsUpdate = true; }} return 1; }})()")
TAILLE = "(() => { const q = %s, w = Math.round(1920 * q), h = Math.round(1080 * q); renderer.setSize(w, h, false); IMAGE.demi.value.set(w / 2, h / 2); IMAGE.taille.value.set(w, h); return 1; })()"
def ensemble(*E):   # plusieurs changements d'un coup, remis tous à la fin
    return "; ".join(e[0] for e in E), "; ".join(e[1] for e in E)
UN = "gl_FragColor = vec4(mix(vS, vC, f.r), 1.);"
ESSAIS.update({"temoin": ("1", "1"), "petit": (TAILLE % .25, TAILLE % 1), "moyen": (TAILLE % .8333, TAILLE % 1),
               "feuillesPleines": shader(["jfeuilles"], "if (f.g < .46) discard;", ""), "herbePleine": shader(["jherbe"], "if (t.a < vU.z) discard;", ""),
               # l'herbe : la brume fondue dans la couleur, le seuil avec elle : deux nombres fins et quatre courts au lieu de trois et sept
               "herbeLegere": ensemble(shader(["jherbe"], "varying highp vec3 vU; varying vec4 vB; varying vec3 vC;", "varying highp vec2 vU; varying vec4 vC;"), shader(["jherbe"], "t.a < vU.z", "t.a < vC.a"), shader(["jherbe"], "t.rgb * vC + vB.rgb", "t.rgb * vC.rgb"), shader(["jherbe"], "vU.xy", "vU"),
                                       shader(["jherbe"], "varying highp vec3 vU; varying vec4 vB; varying vec3 vC;", "varying highp vec2 vU; varying vec4 vC;", "vertexShader"), shader(["jherbe"], "vU = vec3(", "vec3 u3 = vec3(", "vertexShader"), shader(["jherbe"], "vB = brumeJ(p, -q.z); vC = herbeJ(aC.rgb, lu / 3., so, p) * vB.a;", "vec4 vB = brumeJ(p, -q.z); vU = u3.xy; vC = vec4(herbeJ(aC.rgb, lu / 3., so, p) * vB.a + vB.rgb * 2.3, u3.z);", "vertexShader")),
               "feuillesNettes": ensemble(shader(["jfeuilles"], "if (f.g < .46) discard; " + UN, "if (.46 > f.g) discard; " + UN.replace("1.);", "1.0);")), ("MATIERES.jfeuilles.alphaToCoverage = false; 1", "MATIERES.jfeuilles.alphaToCoverage = true; 1")),   # avec les bords lissés : les feuilles découpées net, sans la part de point couverte (fondu, matieres.js)
               "feuillesUne": shader(["jfeuilles"], "mix(vS, vC, f.r)", "vC * f.r"), "solUni": shader(["jsol"], "gl_FragColor = vec4(c * vB.a + vB.rgb, 1.);", "gl_FragColor = vec4(vB.rgb, 1.);")})
# une matière seulement entre deux distances (en mètres de la caméra), carreau par carreau
def entre(nom, a, b):
    return (f"(() => {{ const f = window.__lister || (window.__lister = listerBloc); listerBloc = (B, x, y, z) => {{ f(B, x, y, z); if (B.__m === undefined) {{ const M = scene.children.find(o => o.userData.bloc === B); B.__m = M ? M.material : null; }} if (B.__m !== MATIERES.{nom}) return; const P = B.boules, D = new Map(); for (let i = 0; i < P.length; i += 7) D.set(P[i + 4] * B.octets, loinDe3(P[i] - x, P[i + 1] - y, P[i + 2] - z)); let n = 0, v = 0; for (let j = 0; j < B.n; j++) {{ const d = D.get(B.debuts[j]); if (d >= {a} && d < {b}) {{ B.debuts[n] = B.debuts[j]; B.nombres[n] = B.nombres[j]; v += B.nombres[n++]; }} }} B.n = n; B.vus = v; }}; BLOCS.vue = null; return 1; }})()",
            "(() => { listerBloc = window.__lister; BLOCS.vue = null; return 1; })()")
for n_, m_ in (("herbe", "jherbe"), ("feuilles", "jfeuilles")):
    for a_, b_ in ((0, 30), (0, 60), (0, 100), (0, 200), (30, 9e9)): ESSAIS[f"{n_}{a_}-{b_ if b_ < 1e9 else 'fin'}"] = entre(m_, a_, b_)
# le mieux possible : ne garder que les cartes de plantes dont on voit quelques points, d'un des endroits où l'on roule sur place (12 m). Coins rangés par quatre (coins.py)
CACHEES = """(() => { const gl = renderer.getContext(), W = 960, H = 540, seuil = %d, cible = new THREE.WebGLRenderTarget(W, H), noms = %s, L = [], garde = [];
  const s0 = S.s, a = Math.floor(s0 / 12) * 12, plus = ` flat out highp int vNum;`;
  for (const n of noms) { const m = MATIERES[n]; m.__k = {f: m.fragmentShader, v: m.vertexShader, c: m.customProgramCacheKey}; m.vertexShader = m.vertexShader.replace("void main() {", "flat varying highp float vNum; void main() { vNum = float(gl_VertexID >> 2);"); m.fragmentShader = m.fragmentShader.replace("void main() {", "flat varying highp float vNum; void main() {").replace(/\\}\\s*$/, ` highp float q = floor(vNum); gl_FragColor = vec4(mod(q, 256.) / 255., mod(floor(q / 256.), 256.) / 255., floor(q / 65536.) / 255., ${n === "jherbe" ? ".2" : ".4"}); }`); const c = AMBIANCE.cle + m.vertexShader + m.fragmentShader; m.customProgramCacheKey = () => c; m.needsUpdate = true; }
  const M = BLOCS.liste.filter(o => noms.some(n => o.material === MATIERES[n])).map(o => ({o, b: o.userData.bloc, herbe: o.material === MATIERES.jherbe, vu: new Uint16Array(o.geometry.attributes.position.count >> 2)})), voir = voirBloc, lire = renderer.getRenderTarget;
  const px = new Uint8Array(W * H * 4), id = S.s; for (const d of [-1, 1, 3, 5, 7, 9, 11, 13]) { S.s = %d + d; cadrer(0, S); camera.updateMatrixWorld(true); BLOCS.vue = null; majBlocs(camera); renderer.setRenderTarget(cible); renderer.getRenderTarget = () => null; renderer.clear(); renderer.render(scene, camera); renderer.getRenderTarget = lire; renderer.readRenderTargetPixels(cible, 0, 0, W, H, px); renderer.setRenderTarget(null);
    for (const q of M) { const al = q.herbe ? 51 : 102, C = new Map(); if (!q.o.visible) continue; for (let i = 0; i < px.length; i += 4) if (px[i + 3] === al) { const k = px[i] + px[i + 1] * 256 + px[i + 2] * 65536; C.set(k, (C.get(k) || 0) + 1); } for (const [k, n] of C) if (k < q.vu.length && n > q.vu[k]) q.vu[k] = n; } }
  S.s = id; let av = 0, ap = 0; for (const q of M) { if (!q.o.visible) continue; const I = q.o.geometry.index, T = I.array, P = q.b.boules; q.o.__i = T.slice(); q.o.__p = P.slice(); for (let c = 0; c < P.length; c += 7) { let n = P[c + 4]; const f = n + P[c + 5]; for (let i = n; i < f; i += 3) { av++; if (q.vu[T[i] >> 2] >= seuil) { ap++; T[n] = T[i]; T[n + 1] = T[i + 1]; T[n + 2] = T[i + 2]; n += 3; } } P[c + 5] = n - P[c + 4]; const plein = q.o.__i[P[c + 4]]; for (; n < f; n++) T[n] = plein; } I.updateRange = {offset: 0, count: -1}; I.needsUpdate = true; }
  for (const n of noms) { const m = MATIERES[n]; m.fragmentShader = m.__k.f; m.vertexShader = m.__k.v; m.customProgramCacheKey = m.__k.c; m.needsUpdate = true; } cible.dispose(); BLOCS.vue = null; window.__cachees = M; return [av, ap]; })()"""
REMETTRE = "(() => { for (const q of window.__cachees) if (q.o.__i) { q.o.geometry.index.array.set(q.o.__i); q.o.geometry.index.needsUpdate = true; q.b.boules.set(q.o.__p); q.o.__i = null; } BLOCS.vue = null; return 1; })()"
ESSAIS.update({"sansEcran": ("(() => { document.querySelector('#planche').style.visibility = 'hidden'; return 1; })()", "(() => { document.querySelector('#planche').style.visibility = ''; return 1; })()"), "trou0": ("(() => { BLOCS.trou = 0; BLOCS.vue = null; return 1; })()", "(() => { BLOCS.trou = 900; BLOCS.vue = null; return 1; })()"),
               "unCycliste": ("(() => { AMI.route = false; return 1; })()", "(() => { AMI.route = true; return 1; })()")})

# ce que coûte la lecture des images dans la mémoire : toutes remplacées par leur réduction n° 5 (floues), ou toutes lues sans mélanger deux réductions
def images(quoi, valeur, avant):
    f = "(() => { const gl = renderer.getContext(), T = new Set(); for (const m of Object.values(MATIERES)) for (const u of Object.values(m.uniforms || {})) if (u && u.value && u.value.isTexture) T.add(u.value); for (const t of T) { const w = renderer.properties.get(t).__webglTexture; if (!w || !t.generateMipmaps) continue; renderer.state.bindTexture(gl.TEXTURE_2D, w); gl.texParameter%s; } renderer.state.unbindTexture(); return T.size; })()"
    return f % (quoi % valeur), f % (quoi % avant)
ESSAIS.update({"floues": images("f(gl.TEXTURE_2D, gl.TEXTURE_MIN_LOD, %s)", "5", "-1000"), "simples": images("i(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.%s)", "LINEAR_MIPMAP_NEAREST", "LINEAR_MIPMAP_LINEAR")})

ESSAIS.update({n: (TEX % (f, "LINEAR_MIPMAP_NEAREST"), TEX % (f, "LINEAR_MIPMAP_LINEAR")) for n, f in {
    "simplesCol": "FEUILLES.page.value, MATIERES.touffes.uniforms.uT.value, MATIERES.jbati.uniforms.uBati.value, MATIERES.jloin.uniforms.uForet.value", "simplesBati": "MATIERES.jbati.uniforms.uBati.value", "simplesLoin": "MATIERES.jloin.uniforms.uForet.value"}.items()})

# la fin d'une image : dire que la profondeur ne servira plus ; le début : tout effacer
ESSAIS.update({n: ("(() => { const gl = renderer.getContext(), f = window.__des || (window.__des = dessiner); dessiner = (...a) => { %s f(...a); %s }; return 1; })()" % q, "(() => { dessiner = window.__des; return 1; })()") for n, q in {
    "oublier": ("", "gl.invalidateFramebuffer(gl.FRAMEBUFFER, [gl.DEPTH, gl.STENCIL]);"), "effacer": ("renderer.state.buffers.depth.setMask(true); renderer.state.buffers.color.setMask(true); renderer.state.buffers.stencil.setMask(255); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT);", ""),
    "effacerOublier": ("renderer.state.buffers.depth.setMask(true); renderer.state.buffers.color.setMask(true); renderer.state.buffers.stencil.setMask(255); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT);", "gl.invalidateFramebuffer(gl.FRAMEBUFFER, [gl.DEPTH, gl.STENCIL]);")}.items()})

# la nuit (31/12) : le phare enlevé des calculs (du sol, point par point ; de tout, coin par coin aussi), la lumière et les feux rouges posés par-dessus, le ciel en entier (étoiles et lune comprises)
def sans_phare(tout):
    partout = r"""A.glsl = A.glsl.replace(/float phare\(vec3 w\) \{ vec4 p.*/, "float phare(vec3 w) { return 0.; }"); if (A.glsl === window.__gl) throw "phare"; scene.traverse(o => { for (const m of [].concat(o.material || [])) if (m.customProgramCacheKey) L.add(m); });""" if tout else ""
    return (r"""(async () => { const A = AMBIANCE.A, j = MATIERES.jsol, L = window.__sp = new Set([j]); window.__gl = A.glsl; window.__sol = j.fragmentShader; %s
        j.fragmentShader = j.fragmentShader.replace(/@NUIT c \+= k.rgb \* vLampe.*?NUIT@/, ""); if (j.fragmentShader === window.__sol) throw "sol";
        for (const m of L) { const k = m.__cle = m.customProgramCacheKey; m.customProgramCacheKey = () => k.call(m) + "|sansphare"; m.needsUpdate = true; } await new Promise(r => setTimeout(r, 3000)); return L.size; })()""" % partout,
            """(async () => { AMBIANCE.A.glsl = window.__gl; MATIERES.jsol.fragmentShader = window.__sol; for (const m of window.__sp) { m.customProgramCacheKey = m.__cle; m.needsUpdate = true; } await new Promise(r => setTimeout(r, 3000)); return 1; })()""")
def voir(objets):   # des choses de la nuit, éteintes par leur matière (le jeu, lui, rallume l'objet à chaque image)
    return tuple("(() => { for (const o of [%s]) if (o) o.material.visible = %s; return 1; })()" % (objets, v) for v in ("false", "true"))
ESSAIS.update({"phareSol": sans_phare(False), "phare": sans_phare(True), "lueurs": voir("LUEURS.m"), "feux": voir("LAMPE.feux"), "etoiles": voir("CIEL.etoiles"), "lune": voir("CIEL.astre"), "toutCiel": voir("CIEL.dome, CIEL.montagnes, CIEL.sommet, CIEL.etoiles, CIEL.astre, CIEL.eclat")})
# mon cycliste : la caméra le rallume à chaque image, « cyclistes » n'éteint donc que le deuxième (vu le 31/12). « vide » : plus rien du tout que l'écran de course ; « videSansEcran » : ce que coûte une page noire
MOI = "window.__des = window.__des || dessiner; dessiner = (...a) => { COUREUR.g.visible = false; __des(...a); COUREUR.g.visible = true; };", "dessiner = window.__des;"
VIDE = ESSAIS["toutCiel"][0] + "; " + ETEINT % "rien" + "; " + MOI[0], MOI[1] + " " + ESSAIS["toutCiel"][1] + "; " + ETEINT % ""
ESSAIS.update({"moi": tuple(x + " 1" for x in MOI), "vide": tuple(x + " 1" if x.endswith(";") else x for x in VIDE), "videSansEcran": (VIDE[0] + " " + ESSAIS["sansEcran"][0], VIDE[1] + "; " + ESSAIS["sansEcran"][1])})


def mesure():
    import concurrent.futures
    with concurrent.futures.ThreadPoolExecutor(1) as ex:
        page = ex.submit(tour.evaluer, IPS % 7, 30); time.sleep(.4); s = tour.sh(SONDE); ips, _, tri = page.result()
    p = [int(x) for x in re.findall(r"gpu/cljs0/cljs1=(\d+)", s)]; f = [int(x) / 1000 for x in re.findall(r"g_cur_opp_freq = (\d+)", s)]
    return ips, statistics.mean(a * b / 100 for a, b in zip(p, f)) / max(ips, 1), statistics.mean(p), tri


def main():
    sys.stdout.reconfigure(encoding="utf-8", line_buffering=True)
    if "--libre" not in sys.argv:
        raise SystemExit("Demande d'abord à Kiki si le vélo est libre, puis relance avec --libre.")
    a = [x for x in sys.argv[1:] if x != "--libre"]; dossier, _, plus = a[0].partition("?"); plus = "&" + plus if plus else ""; page, metres = Path(dossier), [int(x) for x in a[1].split(",")]; matieres = a[2].split(",") if len(a) > 2 else ["jfeuilles", "jfeuillesLisse", "jherbe", "jsol", "jloin", "jbati", "jeau", "ciel", "cyclistes"]
    cdp.adb("connect", cdp.VELO); tour.EN_PLUS["page"] = "&tous=0" + plus; srv = tour.serveur({"page": page}); os.environ["PORT_PC"] = str(srv.server_address[1]); cdp.preparer()
    try:
        tour.ouvrir("page")
        for m in metres:
            tour.evaluer(VA % m, 100); tour.evaluer(ETEINT % ""); time.sleep(.5); i0, w0, p0, t0 = mesure(); print(f"{m} m : {i0:.1f} images/s, {w0:.1f} M de tours par image, carte graphique {p0:.0f} %, {t0} triangles")
            for q in (1, 6): ESSAIS[f'vues{q}'] = (CACHEES % (q, json.dumps(['jfeuilles', 'jherbe']), m), REMETTRE); ESSAIS[f'vuesF{q}'] = (CACHEES % (q, json.dumps(['jfeuilles']), m), REMETTRE)
            for n in matieres:
                if n in ESSAIS:
                    tour.evaluer(ETEINT % ""); tour.evaluer(ESSAIS[n][0]); time.sleep(.6); i, w, p, t = mesure(); tour.evaluer(ESSAIS[n][1]); print(f"    essai {n:14s} {i:5.1f} images/s, {w:5.1f} M : {w0 - w:+5.1f} M"); continue
                assert tour.evaluer(ETEINT % n), f'aucune matière de ce nom : {n}'; time.sleep(.6); i, w, p, t = mesure(); print(f"    sans {n:16s} {i:5.1f} images/s, {w:5.1f} M : {w0 - w:+5.1f} M ({t0 - t} triangles)")
    finally:
        tour.rendre(srv)


if __name__ == "__main__":
    main()
