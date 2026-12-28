"""Ce que l'écran du vélo montre vraiment (12/12, Bulle lot 4) : les moments où chaque image de Chrome est arrivée à l'écran (SurfaceFlinger),
relevés pendant N secondes, sur n'importe quelle page (le vrai jeu compris : rien n'est touché dans la page).
    python outils/velo/ecran.py 30
Le jeu vise une image toutes les 2 trames de l'écran (~58 Hz → 34,4 ms). Une image montrée 1 trame après la précédente puis la suivante 3 trames
après = une petite saccade (le même nombre d'images par seconde, mais pas à intervalles réguliers) : le compteur d'images de la page ne la voit
pas (« en_retard_pct » : les images du jeu montrées au moins une trame trop tard). Colonnes de SurfaceFlinger (--latency) : moment voulu, moment où l'image a été montrée, moment où elle était prête (carte graphique finie)."""
import json
import subprocess
import sys
import time

ADB = r"C:\Users\kikit\Android\sdk\platform-tools\adb.exe"
VELO = "192.168.0.42:5555"


def sh(c):
    return subprocess.run([ADB, "-s", VELO, "shell", c], capture_output=True, text=True, timeout=30).stdout


def lire():
    noms = [l.strip() for l in sh("dumpsys SurfaceFlinger --list").splitlines() if "ChromeChildSurface" in l]
    if not noms:
        return None, []
    L = sh('dumpsys SurfaceFlinger --latency "%s"' % noms[-1]).split()
    if len(L) < 4:
        return None, []
    per = int(L[0]) / 1e6
    rows = [(int(L[i + 1]), int(L[i + 2])) for i in range(1, len(L) - 2, 3)]
    return per, [(a / 1e6, p / 1e6) for a, p in rows if 0 < a < 9e18]


def releve(sec, trames=None):
    vus, per, fin = {}, None, time.time() + sec
    while True:
        p, rows = lire()
        per = per or p
        for a, pr in rows:
            vus[round(a, 3)] = pr
        if time.time() >= fin:
            break
        time.sleep(min(1, max(0, fin - time.time())))   # 128 images gardées par SurfaceFlinger : 4,4 s à 29 images/s, mais 2,2 s quand l'écran dessine à 58 (une ligne du tableau qui glisse) ; relire trop tard = des images perdues, comptées en accrocs
    t = sorted(vus)
    iv = [b - a for a, b in zip(t, t[1:])]
    if not iv or not per:
        return None
    k = [round(x / per) for x in iv]
    if trames is not None:
        # Après la dernière lecture uniquement. Horloge relative à la première présentation.
        trames.update(per_ms=per, images=[[round(a - t[0], 3), round(a - vus[a], 3) if 0 < vus[a] < 9e12 else None] for a in t])
    c = {n: k.count(n) for n in sorted(set(k))}
    pret = sorted(a - vus[a] for a in t)   # combien de temps une image a attendu, prête, avant d'être montrée
    # une image montrée en retard laisse un écart de 3 trames ou plus ; une mise à jour du HUD seule entre deux images (Bulle : le HUD est écrit
    # dans la trame libre) coupe un « 2 » en deux « 1 » sans retard : (n1 - n3) / 2 présentations ne sont pas des images du jeu
    n3 = sum(v for n, v in c.items() if n >= 3)
    images = len(k) - max(0, c.get(1, 0) - n3) / 2
    return {"trame_ms": round(per, 2), "images": len(iv), "en_trames": c, "irregulier_pct": round(100 * (len(k) - c.get(2, 0)) / len(k), 1), "en_retard_pct": round(100 * n3 / images, 1),
            "images_par_s": round(len(iv) / ((t[-1] - t[0]) / 1000), 2), "trous": [[round((t[i + 1] - t[0]) / 1000, 1), k[i]] for i in range(len(k)) if k[i] >= 5], "debut_ms": round(t[0]), "attente_prete_med_ms": round(pret[len(pret) // 2], 1)}


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    print(json.dumps(releve(float(sys.argv[1]) if len(sys.argv) > 1 else 20), ensure_ascii=False))
