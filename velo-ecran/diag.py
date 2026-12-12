"""Le banc du coût fixe sur l'écran du vélo (12/12, Bulle lot 4) : des variantes mesurées une par une, à chemin de caméra identique.

    PORT_PC=8785 python velo-ecran/diag.py [--ouvrir "/dist/monde/?cable=0&diag=1"] [--course 200,400,10] [--sec 8] [--repete 2]
                                           [--sortie fichier.json] variante [variante …]
    PORT_PC=8785 python velo-ecran/diag.py --marge cpu 2 30 [--base ips60]     la marge : du lest ajouté jusqu'à ce que ça décroche

Une variante = un nom de VARIANTES (plusieurs avec « + » : « ips60+hud_cache ») ou un objet JSON ({"lest_px": 4}) ; voir jeu/diag.js.
Pour chaque variante : appliquée sans recharger, 2 s pour se poser, puis `--sec` secondes mesurées dans la page (__diag.mesurer : intervalles
entre images, images en retard, temps du jeu par image) et, en même temps, sur l'appareil : l'occupation de la carte graphique
(/proc/mali/utilization, toutes les 0,5 s), celle des 4 cœurs (/proc/stat), la fréquence de la carte graphique et la température.
--repete 2 : la liste deux fois (A B C A B C), pour voir la dérive de la chaleur. Il faut un onglet d'essai ouvert avec ?diag=1
(--ouvrir le fait : rallume l'écran, attend qu'il soit froid, plein écran, attend le monde). Jamais un autre onglet (cdp.py refuse).
Résultats : riviere/outils/planches/diag/<date>.json (hors dépôt) et un tableau à l'écran."""
import asyncio
import json
import os
import re
import subprocess
import sys
import threading
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import cdp  # noqa: E402

ICI = Path(__file__).resolve().parent
VARIANTES = {
    "base": {}, "hud_fige": {"hud": "fige"}, "hud_cache": {"hud": "cache"}, "hud_plat": {"hud": "plat"},
    "profil_fige": {"profil": "fige"}, "profil_cache": {"profil": "cache"}, "traits_off": {"traits": False}, "ciel_off": {"ciel": False},
    "coureur_cache": {"coureur": "cache"}, "coureur_fige": {"coureur": "fige"}, "fantome_detache": {"fantome": "detache"},
    "vide": {"dessin": "vide"}, "sans": {"dessin": "sans"}, "ips60": {"ips": 60}, "f720": {"finesse": [1280, 720]},
}


def variante(nom):
    if nom.startswith("{"):
        return json.loads(nom)
    o = {}
    for k in nom.split("+"):
        o.update(VARIANTES[k])
    return o


def sh(cmd, timeout=40):
    return subprocess.run([cdp.ADB, "-s", cdp.VELO, "shell", cmd], capture_output=True, text=True, timeout=timeout).stdout


def temperature():
    t = sh("cat /sys/class/thermal/thermal_zone0/temp").strip()
    return round(int(t) / 1000, 1) if t.isdigit() else None


class Sondes(threading.Thread):
    """Pendant une mesure : la carte graphique toutes les 0,5 s, les cœurs au début et à la fin (un seul « adb shell » qui boucle)."""
    def __init__(self, sec):
        super().__init__(daemon=True)
        self.sec, self.sortie = sec, ""

    def run(self):
        n = int(self.sec * 2)
        cmd = ("head -1 /proc/stat; i=0; while [ $i -lt %d ]; do cat /proc/mali/utilization; grep -o 'g_cur_opp_freq = [0-9]*' /proc/gpufreq/gpufreq_var_dump; "
               "sleep 0.5; i=$((i+1)); done; head -1 /proc/stat") % n
        self.sortie = sh(cmd, timeout=self.sec + 30)

    def bilan(self):
        u = [int(x) for x in re.findall(r"gpu/cljs0/cljs1=(\d+)", self.sortie)]
        f = [int(x) for x in re.findall(r"g_cur_opp_freq = (\d+)", self.sortie)]
        cpu = [list(map(int, l.split()[1:])) for l in self.sortie.splitlines() if l.startswith("cpu ")]
        occ = None
        if len(cpu) >= 2:
            a, b = cpu[0], cpu[-1]
            tot = sum(b) - sum(a)
            idle = (b[3] + b[4]) - (a[3] + a[4])
            occ = round(100 * (tot - idle) / tot, 1) if tot else None
        # la carte graphique baisse sa fréquence quand elle a peu à faire (800 → 450 MHz…) : son occupation seule trompe. eq800 = le temps
        # qu'elle aurait passé à 800 MHz (occupation × fréquence / 800), en ms par seconde (divisé par les images/s : ms par image)
        eq = [ui * fi / 800000 for ui, fi in zip(u, f)] if u and len(u) == len(f) else []
        return {"gpu_pct": round(sum(u) / len(u), 1) if u else None, "gpu_pct_max": max(u) if u else None,
                "gpu_mhz": round(sum(f) / len(f) / 1000) if f else None, "gpu_eq800_ms_s": round(10 * sum(eq) / len(eq), 1) if eq else None, "cpu_pct": occ}


def presentation():
    """Les vrais moments où l'écran a montré une image (SurfaceFlinger, les 128 dernières images de la surface de Chrome) : intervalles en
    nombre de rafraîchissements de l'écran (~17,2 ms). Le jeu en produit une toutes les 2 ; un « 3 » suivi d'un « 1 » = un petit à-coup."""
    noms = [l.strip() for l in sh("dumpsys SurfaceFlinger --list").splitlines() if "ChromeChildSurface" in l]
    if not noms:
        return None
    L = sh('dumpsys SurfaceFlinger --latency "%s"' % noms[-1]).split()
    if len(L) < 10:
        return None
    periode = int(L[0]) / 1e6
    t = sorted(int(L[i + 1]) / 1e6 for i in range(1, len(L) - 2, 3) if L[i + 1] not in ("0", "9223372036854775807") and int(L[i + 1]) > 0)
    iv = [b - a for a, b in zip(t, t[1:])]
    if not iv:
        return None
    k = [round(x / periode) for x in iv]
    c = {str(n): k.count(n) for n in sorted(set(k))}
    s = sorted(iv)
    return {"periode_ms": round(periode, 2), "n": len(iv), "en_vsync": c, "p95": round(s[int(len(s) * .95)], 1), "max": round(s[-1], 1),
            "a_coups": sum(1 for n in k if n != 2)}


async def evaluer(js):
    return await cdp.avec_onglet(lambda c: cdp.evaluer(c, js))


def ev(js):
    r = asyncio.run(evaluer(js))
    if isinstance(r, dict) and "erreur" in r:
        raise SystemExit("erreur dans la page : " + str(r["erreur"]))
    return r


def mesurer(nom, o, sec):
    ev("__diag.v(%s)" % json.dumps(o))
    time.sleep(2)
    t0 = temperature()
    s = Sondes(sec)
    s.start()
    r = ev("__diag.mesurer(%s)" % sec)
    s.join()
    r.update(s.bilan())
    r["temp"] = [t0, temperature()]
    r["nom"] = nom
    r["ecran"] = presentation()
    return r


def ligne(r):
    p = r.get("parts") or {}
    g = lambda k: (p.get(k) or {}).get("med", "-")
    return (f"{r['nom']:<24} {r['ips']:>6} i/s  retard {r['retard']:>5} %  intervalle méd/P95/P99 {r['iv']['med']}/{r['iv']['p95']}/{r['iv']['p99']} ms  "
            f"jeu méd/P95 {r['js']['med']}/{r['js']['p95']} (log {g('logique')} dessin {g('dessin')} hud {g('hud')})  "
            f"dessins {r['calls']['med'] if r['calls'] else '-'}  carte graph. {r['gpu_pct']} % à {r['gpu_mhz']} MHz = {gpu_image(r)} ms/image à 800 MHz  "
            f"cœurs {r['cpu_pct']} %  {r['temp'][0]}→{r['temp'][1]} °C  écran {(r.get('ecran') or {}).get('en_vsync')}")


def gpu_image(r):
    return round(r["gpu_eq800_ms_s"] / r["ips"], 1) if r.get("gpu_eq800_ms_s") and r.get("ips") else "-"


def main():
    sys.stdout.reconfigure(encoding="utf-8")
    os.environ.setdefault("MSYS_NO_PATHCONV", "1")
    cdp.preparer()
    a = sys.argv[1:]
    opt = lambda k, d=None: (a.pop(a.index(k) + 1), a.remove(k))[0] if k in a else d
    url, course, sec = opt("--ouvrir"), opt("--course", "200,400,10"), float(opt("--sec", "8"))
    repete, sortie, base = int(opt("--repete", "1")), opt("--sortie"), opt("--base", "base")
    marge = None
    if "--marge" in a:
        i = a.index("--marge")
        marge = a[i + 1:i + 4]
        del a[i:i + 4]
    if url:
        subprocess.run(["sh", str(ICI / "ouvrir.sh"), url], check=True, timeout=900)
    s0, l, v = course.split(",")
    print(ev(f"__diag.course({s0}, {l}, {v})"))
    time.sleep(3)
    res = []
    if marge:
        sorte, pas, mx = marge[0], float(marge[1]), float(marge[2])
        t0 = temperature()
        L = ev(f"__diag.marge({json.dumps(sorte)}, {pas}, {mx}, {sec}, {json.dumps(variante(base))})")
        res = {"marge": sorte, "base": base, "paliers": L, "temp": [t0, temperature()]}
        for x in L:
            print(x)
    else:
        for k in range(repete):
            for nom in a:
                r = mesurer(nom, variante(nom), sec)
                res.append(r)
                print(ligne(r), flush=True)
        ev("__diag.v({})")
    d = ICI.parent / "riviere" / "outils" / "planches" / "diag"
    d.mkdir(parents=True, exist_ok=True)
    f = Path(sortie) if sortie else d / (time.strftime("%Y%m%d-%H%M%S") + ".json")
    f.write_text(json.dumps(res, ensure_ascii=False, indent=1), encoding="utf-8")
    print("→", f)


if __name__ == "__main__":
    main()
