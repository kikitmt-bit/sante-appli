"""Un tour entier du petit col sur l'écran du vélo, sans personne dessus (22/12, Bulle B, chantier 1) : images par seconde, retards, calcul et
carte graphique par bout de 50 m, plusieurs versions l'une après l'autre.
    python outils/velo/tour.py --libre nom=dossier [nom=dossier …]      (dossier = une page déjà fabriquée, avec index.html)
    nom=dossier?sol_net=0        un réglage en plus pour cette version-là
    nom=dossier?adversaires=2    deux adversaires allégés à la place du deuxième cycliste (?adversaires=2&fantome=1 : en plus d'un cycliste complet ; &glisse=1 : le tableau de course change d'ordre toutes les 2 s)
    nom=dossier?sans_ecran=1     l'écran de course caché, pour savoir ce qu'il coûte
    nom=dossier?son=1            le son en route (il s'entend sur le vélo) ; sans ça, la mesure est muette
    nom=dossier?vie=1&ambiance=pluie&temps=averse   sous l'averse, du début à la fin ; vie=vaches : ces bêtes-là
    --calme                      sans questions à la carte graphique toutes les 2 s : pour compter les vrais trous (« trous » : à quelle seconde, combien de trames)
    --trames                     après rangement, imprimer par image [présentation relative en ms, attente depuis image prête en ms ou null] sans lecture supplémentaire
    --sec 40                     seulement le début du tour (~500 m) : assez pour comparer ce que coûte un effet ; 560 au plus
    --de 1450                    partir de ce mètre du tour, pour ne mesurer qu'une partie d'un long circuit
Un circuit en morceaux lit et oublie ses décors en roulant, comme en vrai.
Le deuxième cycliste complet, ajouté après coup, déclenche deux grands ménages du navigateur, vers 100 et 206 s : deux accrocs qui sont à la mesure, pas au décor (30/12, attraper.py).
Pour compter les accrocs d'une vraie sortie : --calme et « ?adversaires=2 » (une minute au menu, puis deux adversaires).
Toujours deux cyclistes à l'écran (Kiki, 22/12 : c'est souvent le cas en vrai, le décor se règle avec eux) ; --seul : un seul, pour comparer.
Jamais toucher l'écran pour le plein écran (22/12 : le toucher ouvrait le vestiaire, dont l'image 3D tournait pendant toute la mesure : essai à jeter) ;
SEUL refuse de mesurer si autre chose que la course est affiché.
--libre = Kiki vient de dire que le vélo est libre (obligatoire). Câble et ventilateur coupés, rien d'envoyé ; à la fin, onglets fermés et Menu perso.
La version donnée en dernier est mesurée la plus chaude : mettre la nouvelle en dernier, le doute est alors contre elle."""
import asyncio
import concurrent.futures
import functools
import http.server
import json
import os
import re
import statistics
import subprocess
import sys
import threading
import time
import urllib.request
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import cdp  # noqa: E402
import ecran  # noqa: E402

PARAMETRES = "machine=velo&menu_perso=1&cable=0&vent=0&veille=0&leger=1&monde=bd&diag=1&ami=0&h=1080&tous=0"   # h=1080 : la même finesse pour toutes les versions (le régulateur en baissait une en route, le 22/12)
VITESSE = 12.5   # m/s (45 km/h) : le tour en 2 min
# à chaque image du jeu : [mètre, moment, calcul de l'image en ms]
TOUR = """(async () => { const v = %s, F = [], d0 = dessiner, r0 = window.requestAnimationFrame.bind(window); let vu = false;
  dessiner = function () { vu = true; return d0.apply(this, arguments); };
  const neuf = typeof uneImage === "function", u0 = neuf && uneImage; if (neuf) uneImage = t => { const a = performance.now(); u0(t); F.push([S.s, a, performance.now() - a]); }; else
  window.requestAnimationFrame = f => r0(t => { vu = false; const a = performance.now(); f(t); if (vu) F.push([S.s, a, performance.now() - a]); });
  __diag.course(%s, LONG * 2, v); await new Promise(r => setTimeout(r, 4000)); const s0 = S.s; F.length = 0;
  await new Promise(r => setTimeout(r, %s)); dessiner = d0; if (neuf) uneImage = u0; else window.requestAnimationFrame = r0; DIAG.course.v = 0;
  return {L: LONG, s0, F: F.map(q => [Math.round(q[0] * 10) / 10, Math.round(q[1] * 10) / 10, Math.round(q[2] * 10) / 10]), blocs: !!window.__blocs, ordres: window.__blocs ? __blocs.multi : null, lisse: !!window.__lisse,
    ecran: [innerWidth, innerHeight, renderer.domElement.width, renderer.domElement.height], erreurs: window.__erreurs || []}; })()"""


# rien d'autre que la course à l'écran, et la vraie finesse ; sinon une phrase qui dit quoi
SEUL = """(() => { const m = [[960, 540], [240, 135], [480, 270], [720, 405]].map(([x, y]) => document.elementFromPoint(x * innerWidth / 960, y * innerHeight / 540)).filter(e => e && e !== renderer.domElement && e.tagName !== "BODY" && e.tagName !== "HTML").map(e => (e.id || e.className || e.tagName) + "");
  if (typeof VEST !== "undefined" && VEST.r) return "le vestiaire est ouvert"; if (S.mode !== "essai" || S.pause) return "pas en course";
  const g = [...document.querySelectorAll("canvas")].filter(c => c !== renderer.domElement && c.offsetWidth > 400 && c.offsetHeight > 250); if (g.length) return "une autre grande image est affichée"; if (m.length > 1) return "un écran recouvre le jeu : " + m.join(", ");
  const e = renderer.domElement; return e.width === 1920 && e.height === 1080 ? "" : "finesse " + e.width + " × " + e.height; })()"""


# le vrai deuxième cycliste du jeu (celui de « Rouler à deux »), 3 m devant, sans réseau : il pédale à notre vitesse
DEUX = """(async () => { AMI.L = {autre: {roule: true, nom: "essai"}, etatDe() {}, dire() {}, sortir() {}}; await habillerAmi(null); AMI.E = {faut: () => null};
  AMI.T = {recevoir() {}, lire: () => ({statut: "suit", s: S.s + 3, lat: 0, v: S.v, cadence: 80, libre: false, effort: .5, danse: false, sprint: false, arret: false})}; AMI.route = true;
  await new Promise(r => setTimeout(r, 1500)); return !!(AMI.g && AMI.g.visible); })()"""
# le pire du tableau de course : quatre lignes, un écart qui change sans cesse, et l'ordre toutes les deux secondes
GLISSE = """(() => { const f = lignesTableau; lignesTableau = dt => { const L = f(dt), n = Math.floor(performance.now() / 2000) % 2, l = (cle, nom, s) => ({cle, cote: 0, s, rond: "#3F7D5A", nom, mot: n ? "se rapproche" : "s'éloigne", ton: n ? "bien" : "gare", ecart: dureeCourte(performance.now() / 500 % 40)});
  const M = [...L, l("x", "Lucie", -1), l("y", "Achille", -2)]; return n ? [M[1], M[0], M[3], M[2]] : M; }; })()"""
# tout ce que le jeu écrit par-dessus l'image (les cadres, le profil, le tableau) : caché, pour savoir ce que ça coûte
SANS_ECRAN = """(() => { const c = renderer.domElement; for (const e of document.body.children) if (!e.contains(c) && !/^(SCRIPT|STYLE)$/.test(e.tagName)) e.style.display = "none"; for (const e of c.parentElement.children) if (e !== c) e.style.display = "none";
  return ![...document.querySelectorAll("body *")].some(e => e !== c && !e.contains(c) && e.offsetWidth > 0 && getComputedStyle(e).visibility !== "hidden"); })()"""
EN_PLUS = {}   # par version : les réglages ajoutés à l'adresse


def sh(c):
    return cdp.adb("shell", c)


async def _evaluer(c, js, geste):
    if geste:   # comme si on touchait l'écran, sans toucher à rien (le plein écran ne s'ouvre qu'après un geste)
        await c.envoyer("Runtime.evaluate", expression=js, userGesture=True); return None
    return await cdp.evaluer(c, js)


def evaluer(js, attente=30, geste=False):
    r = asyncio.run(asyncio.wait_for(cdp.avec_onglet(lambda c: _evaluer(c, js, geste)), attente))
    if isinstance(r, dict) and "erreur" in r:
        raise SystemExit("dans la page : " + r["erreur"])
    return r


def serveur(pages):
    class H(http.server.SimpleHTTPRequestHandler):
        def do_GET(self):
            if self.path.split("?")[0].startswith("/api/"):   # aucune donnée perso, aucun envoi
                o = b'{"api": true, "inscrit": true, "records": {}, "dernieres": {}, "dresseur": {}}' if self.path.startswith("/api/moi") else b'{"v": 1, "jours": [], "dernieres": []}'
                self.send_response(200); self.send_header("Content-Type", "application/json"); self.send_header("Content-Length", str(len(o))); self.end_headers(); self.wfile.write(o); return
            super().do_GET()

        def do_POST(self):
            self.send_response(204); self.end_headers()

        def translate_path(self, path):
            nom, _, reste = path.split("?")[0].split("#")[0].lstrip("/").partition("/")
            racine = pages.get(nom, Path(__file__).parent / "rien").resolve(); f = (racine / reste).resolve()
            return str(f if f == racine or racine in f.parents else racine / "rien") + ("/" if path.split("?")[0].endswith("/") else "")

        def log_message(self, *a):
            pass
    s = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(H, directory=str(Path(__file__).parent)))
    threading.Thread(target=s.serve_forever, daemon=True).start()
    return s


def fermer(garder=0):
    L = sorted((o for o in cdp.onglets() if "localhost:8780/" in o.get("url", "")), key=lambda o: int(o["id"]) if o["id"].isdigit() else 0)
    for o in L[:len(L) - garder]:
        urllib.request.urlopen(f"http://127.0.0.1:{cdp.PORT}/json/close/{o['id']}", timeout=10).read()


def ouvrir(nom):
    t = time.time(); sh("input keyevent KEYCODE_WAKEUP")
    sh(f"am start -a android.intent.action.VIEW -d '\"http://localhost:8780/{nom}/?{PARAMETRES}{EN_PLUS.get(nom, '')}&t={int(t)}\"' com.android.chrome".replace("'\"", "'").replace("\"'", "'"))
    time.sleep(3); fermer(garder=1)   # jamais fermer le dernier avant d'en avoir ouvert un autre
    while time.time() - t < 150:
        try:
            if evaluer("(typeof CHANTIER) !== 'undefined' && CHANTIER.pret && COUREUR.etat === 'pret'"):
                charge = time.time() - t; evaluer("document.documentElement.requestFullscreen({navigationUI: 'hide'})", geste=True); time.sleep(60 if "--calme" in sys.argv and "adversaires=" in EN_PLUS.get(nom, "") else 2)   # une minute au menu, comme en vrai (30/12)
                evaluer("__diag.course(0, LONG * 2, 12.5); 1"); time.sleep(4); quoi = evaluer(SEUL)
                adv = re.search(r"adversaires=([1-9])", EN_PLUS.get(nom, ""))
                if not quoi and adv:
                    complet = "fantome=1" in EN_PLUS[nom]
                    if "glisse=1" in EN_PLUS[nom]:
                        evaluer(GLISSE)
                    if evaluer(f"(async () => {{ if ({str(complet).lower()}) await __diag.duo(true); return await __diag.adversaires({adv[1]}); }})()", 60) != int(adv[1]):
                        quoi = "les adversaires ne sont pas là"
                elif not quoi and "--seul" not in sys.argv and not evaluer(DEUX, 60):
                    quoi = "le deuxième cycliste n'est pas là"
                if not quoi and "sans_ecran=1" in EN_PLUS.get(nom, "") and not evaluer(SANS_ECRAN):
                    quoi = "l'écran de course n'est pas caché"
                if not quoi and "son=1" in EN_PLUS.get(nom, ""):
                    evaluer("sonDemarrer()", geste=True); time.sleep(5)
                    if not evaluer("!!(sonPret() && SON.ctx.state === 'running' && Object.keys(SON.L).length)"):
                        quoi = "le son ne part pas"
                if not quoi and "temps=averse" in EN_PLUS.get(nom, "") and not evaluer("METEO.pluie > .5 && !!PLUIE.gouttes && PLUIE.gouttes.visible"):
                    quoi = "il ne pleut pas"
                if quoi:
                    raise RuntimeError(f"{nom} : mesure refusée, {quoi}")
                return charge
        except (SystemExit, OSError, KeyError, asyncio.TimeoutError):
            pass
        time.sleep(1)
    raise SystemExit("la page n'est pas prête au bout de 150 s")


def bilan(r, v=None, sonde="", pas=50):
    F, B = r["F"], {}
    for (s, t, c), (_, u, _) in zip(F, F[1:]):
        B.setdefault(int(s % r["L"] // pas * pas), []).append((u - t, c))
    ips = lambda q: 1000 * len(q) / sum(x[0] for x in q)   # noqa: E731
    tout = [x for q in B.values() for x in q]; tard = lambda q: 100 * sum(x[0] > 50 for x in q) / len(q)   # noqa: E731
    gpu = [int(x) for x in re.findall(r"gpu/cljs0/cljs1=(\d+)", sonde)]; mhz = [int(x) // 1000 for x in re.findall(r"g_cur_opp_freq = (\d+)", sonde)]; deg = [int(x) / 1000 for x in re.findall(r"T (\d+)", sonde)]
    d = {"images": len(tout), "ips": round(ips(tout), 1), "tard_pct": round(tard(tout), 1), "pire_ms": round(max(x[0] for x in tout)), "calcul_ms": round(statistics.mean(x[1] for x in tout), 1),
         "calcul_95": round(sorted(x[1] for x in tout)[int(len(tout) * .95)], 1), "ecran": r["ecran"], "blocs": r["blocs"], "ordres_groupes": r["ordres"], "lisse": r["lisse"], "erreurs": r["erreurs"]}
    if gpu:
        d |= {"gpu_pct": round(statistics.mean(gpu)), "gpu_max": max(gpu), "mhz": round(statistics.mean(mhz)) if mhz else None, "mhz_min": min(mhz) if mhz else None, "travail_gpu": round(statistics.mean(g * m / 100 for g, m in zip(gpu, mhz))) if mhz else None, "degres": [round(deg[0]), round(deg[-1])] if deg else None}
    if v:
        d |= {"ecran_ips": v["images_par_s"], "ecran_tard_pct": v["en_retard_pct"], "accrocs": len(v["trous"]), "trous": v["trous"], "en_trames": v["en_trames"]}
    return d, {m: (round(ips(q), 1), round(tard(q), 1), round(statistics.mean(x[1] for x in q), 1)) for m, q in sorted(B.items())}


def lire_pages(args):
    pages = {}
    for a in (a for a in args if "=" in a):
        nom, _, d = a.partition("="); d, _, q = d.partition("?"); pages[nom] = Path(d); EN_PLUS[nom] = "&" + q if q else ""
    assert pages and all((p / "index.html").is_file() for p in pages.values()), pages
    return pages


def rendre(srv):
    """Le vélo rendu comme on l'a trouvé."""
    try:
        sh("input keyevent KEYCODE_HOME"); time.sleep(1); fermer()   # la touche accueil = le Menu perso
    except Exception as e:  # noqa: BLE001
        print("à ranger à la main sur le vélo :", e)
    cdp.adb("forward", "--remove", f"tcp:{cdp.PORT}"); cdp.adb("reverse", "--remove", "tcp:8780"); srv.shutdown()


def main():
    sys.stdout.reconfigure(encoding="utf-8", line_buffering=True)
    if "--libre" not in sys.argv:
        raise SystemExit("Demande d'abord à Kiki si le vélo est libre, puis relance avec --libre.")
    court = int(sys.argv[sys.argv.index("--sec") + 1]) if "--sec" in sys.argv else 0; pages = lire_pages(sys.argv[1:]); de = int(sys.argv[sys.argv.index("--de") + 1]) if "--de" in sys.argv else 0
    if court > 560:
        raise SystemExit("pas plus de 560 s d'un coup (la page ne répond plus après 10 min) : mesurer le tour en deux fois, avec --de")
    cdp.adb("connect", cdp.VELO)
    if "mali" not in sh("ls /proc/mali/utilization"):
        raise SystemExit("l'écran du vélo ne répond pas (adb connect 192.168.0.42:5555)")
    srv = serveur(pages); os.environ["PORT_PC"] = str(srv.server_address[1]); cdp.preparer(); R = {}
    traces = {}
    try:
        for nom in pages:
            charge = ouvrir(nom); sec = court or round((Path(__file__).resolve().parents[2] / "niveau/route.bin").stat().st_size / 40 / VITESSE) + 1
            with concurrent.futures.ThreadPoolExecutor(3) as ex:
                page = ex.submit(evaluer, TOUR % (VITESSE, de, sec * 1000), sec + 40); time.sleep(5)
                vu = ex.submit(ecran.releve, sec - 4, traces.setdefault(nom, {}) if "--trames" in sys.argv else None)
                sondes = []
                while time.time() and not vu.done():   # une question courte toutes les 2 s (adb coupe à 30 s)
                    sondes.append("" if "--calme" in sys.argv else sh("cat /proc/mali/utilization; grep -o 'g_cur_opp_freq = [0-9]*' /proc/gpufreq/gpufreq_var_dump; echo T $(cat /sys/class/thermal/thermal_zone0/temp)")); time.sleep(2)
                r, v = page.result(), vu.result()
            if evaluer(SEUL):
                raise RuntimeError(f"{nom} : mesure à jeter, {evaluer(SEUL)}")
            d, B = bilan(r, v, "\n".join(sondes)); d["chargement_s"] = round(charge); R[nom] = {"bilan": d, "bouts": B}
            print(nom, json.dumps(d, ensure_ascii=False))
            if os.environ.get("PHOTOS"):   # l'écran du vélo, tel qu'il est, à deux endroits (après la mesure)
                for m in (404, 592):
                    evaluer(f"__diag.course({m}, 1e6, .01); 1"); time.sleep(2.5)
                    Path(os.environ["PHOTOS"], f"velo_{nom}_{m}.png").write_bytes(subprocess.run([cdp.ADB, "-s", cdp.VELO, "exec-out", "screencap", "-p"], capture_output=True, timeout=30).stdout)
        noms = list(R)
        print("mètre : " + " | ".join(f"{n} images/s, tard %, calcul ms" for n in noms))
        for m in R[noms[0]]["bouts"]:
            print(f"{m:5d} : " + " | ".join("{:5.1f} {:5.1f} {:5.1f}".format(*R[n]["bouts"].get(m, (0, 0, 0))) for n in noms))
    finally:
        rendre(srv)
    if traces:
        print("TRAMES", json.dumps(traces, separators=(",", ":")))


if __name__ == "__main__":
    main()
