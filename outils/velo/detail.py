"""Ce que coûte chaque matière, à quelques endroits, sur l'écran du vélo (25/12) : on roule sur place (12 m, à 45 km/h, avec la vraie caméra) et on éteint une matière à la fois.
    « dist/japon?reglage=1 » : avec un réglage de plus dans l'adresse.
    python outils/velo/detail.py --libre dist/japon 1480,1560 [jfeuilles,sol+loin,… (« + » : ensemble) ou un essai de réglage : filtre, solAvant…]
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
ETEINT = "(() => { const N = '%s'.split('+'), sans = k => N.includes(k) || N.includes('rien'); for (const [k, m] of Object.entries(MATIERES)) m.visible = !sans(k); COUREUR.g.visible = AMI.route = !sans('cyclistes'); for (const k of ['dome', 'montagnes', 'sommet']) if (CIEL[k]) CIEL[k].material.visible = !sans('ciel'); return N.every(k => !k || MATIERES[k] || ['cyclistes', 'ciel', 'rien'].includes(k)); })()"
IPS = "(async () => { const a = DIAG.rafs; const m = await __diag.mesurer(%s); return [m.ips, m.calls.med, m.tri.med]; })()"
SONDE = "for i in 1 2 3 4 5 6 7 8; do cat /proc/mali/utilization; grep -o 'g_cur_opp_freq = [0-9]*' /proc/gpufreq/gpufreq_var_dump; sleep 0.4; done"


TEX = "(() => { const gl = renderer.getContext(); for (const t of [%s]) { renderer.state.bindTexture(gl.TEXTURE_2D, renderer.properties.get(t).__webglTexture); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.%s); } renderer.state.unbindTexture(); return 1; })()"
RANG = "(() => { for (const o of scene.children) if (o.name === 'decor' && [%s].includes(o.material)) o.renderOrder = %s; return 1; })()"
# des essais de réglage : ce qu'on fait, puis comment revenir
ESSAIS = {"filtre": (TEX % ("FEUILLES.page.value, MATIERES.touffes.uniforms.uT.value", "LINEAR_MIPMAP_NEAREST"), TEX % ("FEUILLES.page.value, MATIERES.touffes.uniforms.uT.value", "LINEAR_MIPMAP_LINEAR")),
          "batiAvant": (RANG % ("MATIERES.jbati", "-2.5"), RANG % ("MATIERES.jbati", "0")), "solAvant": (RANG % ("MATIERES.jsol", "-2.5"), RANG % ("MATIERES.jsol", "1")), "herbeApres": (RANG % ("MATIERES.jherbe", "4"), RANG % ("MATIERES.jherbe", "2")),
          "grain": (TEX % ("SOL.grain.value, SOL.chemins.value", "LINEAR_MIPMAP_NEAREST"), TEX % ("SOL.grain.value, SOL.chemins.value", "LINEAR_MIPMAP_LINEAR"))}
# l'image en petit : ce qui reste est le prix des triangles et du fond ; un shader changé en route, puis remis
def shader(noms, avant, apres, ou="fragmentShader"):
    k = json.dumps([noms, avant, apres, ou])
    return (f"(() => {{ const [N, a, b, ou] = {k}; for (const n of N) {{ const m = MATIERES[n]; m.__v = m.__v || {{f: m.fragmentShader, v: m.vertexShader, c: m.customProgramCacheKey}}; if (!m[ou].includes(a)) throw n + ' : ' + a; m[ou] = m[ou].split(a).join(b); m.customProgramCacheKey = () => AMBIANCE.cle + b + ou; m.needsUpdate = true; }} return 1; }})()",
            f"(() => {{ for (const n of {json.dumps(noms)}) {{ const m = MATIERES[n]; m.fragmentShader = m.__v.f; m.vertexShader = m.__v.v; m.customProgramCacheKey = m.__v.c; m.needsUpdate = true; }} return 1; }})()")
TAILLE = "(() => { const q = %s, w = Math.round(1920 * q), h = Math.round(1080 * q); renderer.setSize(w, h, false); IMAGE.demi.value.set(w / 2, h / 2); IMAGE.taille.value.set(w, h); return 1; })()"
ESSAIS.update({"petit": (TAILLE % .25, TAILLE % 1), "moyen": (TAILLE % .8333, TAILLE % 1),
               "feuillesPleines": shader(["jfeuilles"], "if (f.g < .46) discard;", ""), "herbePleine": shader(["jherbe"], "if (t.a < vU.z) discard;", ""),
               "feuillesVides": shader(["jfeuilles"], "vec4 f = texture2D(page, vU); if (f.g < .46) discard;", "vec4 f = vec4(.5);")})



def mesure():
    import concurrent.futures
    with concurrent.futures.ThreadPoolExecutor(1) as ex:
        page = ex.submit(tour.evaluer, IPS % 4, 30); time.sleep(.4); s = tour.sh(SONDE); ips, _, tri = page.result()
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
            for n in matieres:
                if n in ESSAIS:
                    tour.evaluer(ETEINT % ""); tour.evaluer(ESSAIS[n][0]); time.sleep(.6); i, w, p, t = mesure(); tour.evaluer(ESSAIS[n][1]); print(f"    essai {n:14s} {i:5.1f} images/s, {w:5.1f} M : {w0 - w:+5.1f} M"); continue
                assert tour.evaluer(ETEINT % n), f'aucune matière de ce nom : {n}'; time.sleep(.6); i, w, p, t = mesure(); print(f"    sans {n:16s} {i:5.1f} images/s, {w:5.1f} M : {w0 - w:+5.1f} M ({t0 - t} triangles)")
    finally:
        tour.rendre(srv)


if __name__ == "__main__":
    main()
