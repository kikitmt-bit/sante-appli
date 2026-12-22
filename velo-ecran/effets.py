"""Ce que coûte chaque effet du petit col à la carte graphique de l'écran du vélo (22/12, Bulle B, chantier 1) : la page chargée une fois, les effets
éteints un par un sur les deux mêmes bouts de route, sans la limite de 30 images/s (le temps d'une image = celui de la carte graphique, la plus lente).
Aller puis retour dans la liste : la chaleur qui monte ne favorise personne.
    python velo-ecran/effets.py --libre nom=dossier[?réglages] …      les effets sont essayés sur la première page, les autres sont mesurées entières
--court : seulement tout, sans aucun liseré, sans crêtes (2 min au lieu de 5).
--libre = Kiki vient de dire que le vélo est libre (obligatoire). Mêmes règles que tour.py : rien touché, rien d'envoyé, tout refermé à la fin."""
import json
import os
import statistics
import sys

import cdp
import tour

BOUTS, SEC = (560, 880), 6   # deux bouts de route (mètres de décor), secondes par mesure
PREPARER = """(() => { const F0 = window.BORDS_LISSES || typeof BORDS_LISSES !== "undefined" ? BORDS_LISSES.fixes.slice() : [], V0 = F0.length ? BLOCS.velos.map(V => V.lisses) : [];
  const mat = n => { const M = new Set(); for (const s of [scene, ...F0]) s.traverse(o => { if (o.material && (o.name === n || n === "arbres-feuilles" && o.name === "lisse-feuilles")) M.add(o.material); }); return [...M]; };
  const lis = (g, c) => { BORDS_LISSES.fixes.length = 0; BORDS_LISSES.fixes.push(...F0.filter(g)); BLOCS.velos.forEach((V, i) => { V.lisses = c ? V0[i] : []; }); }, cache = (n, v) => { for (const m of mat(n)) m.visible = v; };
  const aniso = n => { const t = CUIT_U.uDetailSol && CUIT_U.uDetailSol.value; if (t) { t.anisotropy = n; t.needsUpdate = true; } }, sans = n => [() => lis(M => M.name !== n, true), () => lis(() => true, true)];
  window.__E = {"tout": [() => {}, () => {}], "sans aucun liseré": [() => lis(() => false, false), () => lis(() => true, true)], "sans crêtes": sans("lisse-cretes"), "sans feuilles lissées": sans("lisse-feuilles"), "sans arêtes": sans("lisse-aretes"),
    "sans bord de route": sans("lisse-route"), "sans coureur lissé": [() => lis(() => true, false), () => lis(() => true, true)], "grain plus simple": [() => aniso(1), () => aniso(2)],
    "(jeu) sans feuillages": [() => cache("arbres-feuilles", false), () => cache("arbres-feuilles", true)], "(jeu) sans touffes": [() => cache("touffes", false), () => cache("touffes", true)], "(jeu) sans le 2e cycliste": [() => { AMI.route = false; }, () => { AMI.route = true; }], "(jeu) sans ciel": [() => { CIEL.scene.visible = false; }, () => { CIEL.scene.visible = true; }]};
  window.__M = async (nom, s0, sec) => { const e = __E[nom], ips = DIAG.ips, r0 = requestAnimationFrame, d0 = dessiner; let n = 0, t0 = 0, t1 = 0, c = 0; e[0](); DIAG.ips = 60; __diag.course(s0, 1e6, 12.5);
    await new Promise(r => setTimeout(r, 1200)); dessiner = function () { const a = performance.now(); if (t0) n++; else t0 = a; t1 = a; d0.apply(this, arguments); c += performance.now() - a; };
    await new Promise(r => setTimeout(r, sec * 1000)); dessiner = d0; e[1](); DIAG.ips = ips; return [(t1 - t0) / n, renderer.info.render.triangles, renderer.info.render.calls, c / n]; };
  return Object.keys(__E); })()"""


def serie(noms, evaluer, sec=SEC):
    R = {n: [] for n in noms}
    for bout in BOUTS:
        for n in (noms if bout == BOUTS[0] else noms[::-1]):
            R[n].append(evaluer(f"__M({json.dumps(n)}, {bout}, {sec})"))
    return R


def montrer(titre, R, ref=None):
    ref = ref or statistics.mean(x[0] for x in R["tout"]); print(titre)
    for n, L in R.items():
        ms = statistics.mean(x[0] for x in L)
        print(f"   {n:24s} {ms:5.1f} ms  {ms - ref:+5.1f}   ({' / '.join(f'{x[0]:.1f}' for x in L)})  {round(statistics.mean(x[1] for x in L) / 1000)} k triangles, {round(statistics.mean(x[2] for x in L))} dessins")
    return ref


def main():
    sys.stdout.reconfigure(encoding="utf-8", line_buffering=True)
    if "--libre" not in sys.argv:
        raise SystemExit("Demande d'abord à Kiki si le vélo est libre, puis relance avec --libre.")
    pages = tour.lire_pages(sys.argv[1:]); cdp.adb("connect", cdp.VELO)
    if "lanceur.Accueil" not in tour.sh("dumpsys window | grep mCurrentFocus"):
        raise SystemExit("le vélo n'est pas sur le Menu perso : quelqu'un s'en sert peut-être, rien lancé")
    srv = tour.serveur(pages); os.environ["PORT_PC"] = str(srv.server_address[1]); cdp.preparer(); ref = None
    try:
        for i, nom in enumerate(pages):
            tour.ouvrir(nom); noms = tour.evaluer(PREPARER) if i == 0 else tour.evaluer(PREPARER)[:2 if "sol_net=0" in tour.EN_PLUS[nom] else 1]
            noms = [n for n in noms if "--court" not in sys.argv or n in ("tout", "sans aucun liseré", "sans crêtes", "(jeu) sans le 2e cycliste")]; R = serie(noms, tour.evaluer); quoi = tour.evaluer(tour.SEUL)
            if quoi:
                raise RuntimeError(f"{nom} : mesure à jeter, {quoi}")
            ref = montrer(nom + "   " + tour.sh("echo $(($(cat /sys/class/thermal/thermal_zone0/temp) / 1000)) °C; grep -o 'g_cur_opp_freq = [0-9]*' /proc/gpufreq/gpufreq_var_dump").replace("\n", " "), R, ref)
    finally:
        tour.rendre(srv)


if __name__ == "__main__":
    main()
