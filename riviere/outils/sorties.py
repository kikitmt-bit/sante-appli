"""Les vraies sorties de Kiki sur son vélo, relues pour juger la résistance (21/12) : python riviere/outils/sorties.py [combien] [--detail]

Chaque sortie de Bulle laisse un rapport seconde par seconde dans le dépôt PRIVÉ (branche « fichiers », envois/…-rapport-velo.txt). On le lit en
mémoire, rien n'est écrit ici (dépôt public) : jamais coller ces chiffres dans un fichier du dépôt.
La référence est la même que dans tests/ressenti_col.cjs : un vrai vélo de 85 kg, la route plus l'élan. Une mesure par seconde seulement :
  fausse    plus de 25 % d'écart avec le vrai vélo, en côte de plus de 2 % ; jamais comptée au bout du frein (cran 1 ou 32) ni 2 s après un changement
  secousse  5 Nm ou plus d'une seconde à la suivante, sans changement de rapport depuis 3 s et sans que le vrai vélo en fasse autant
  ⚑         les moments que Kiki a signalés pendant la sortie : à regarder d'abord
"""
import math
import subprocess
import sys

DEPOT = "repos/kikitmt-bit/sante"
ANCIENS = [1.73, 2.17, 2.65, 3.18, 3.75, 4.38, 5.08, 5.88, 6.8, 7.9, 9.35, 11.3, 13.8, 16, 18.5]   # les rapports d'avant le 21/12


def gh(*args):
    return subprocess.run(["gh", "api", *args], capture_output=True, text=True, encoding="utf-8", check=True).stdout


def lire(texte):
    lignes, col, sortie = texte.splitlines(), None, []
    for l in lignes:
        if l.startswith("t;cadence;"):
            col = l.split(";")
        elif col and l[:1].isdigit() and ";" in l:
            sortie.append({k: (float(v) if v.replace(".", "", 1).replace("-", "", 1).isdigit() else None) for k, v in zip(col, l.split(";"))})
    return sortie


def juger(L):
    """Les défauts d'une sortie : (nature, ligne, Nm sentis, Nm d'un vrai vélo), et les secondes comptées."""
    def dev(l): return l.get("metres_par_tour") or ANCIENS[int(l["vitesse"]) - 1]
    def frein(n, cad): return (.040 + .00482 * n) * cad ** 1.75 / (cad * math.pi / 30)   # la table du vélo : watts d'un cran, en Nm aux pédales
    defauts, cote, libre, change, avant = [], 0, 0, -9, None
    for i in range(2, len(L) - 1):
        l, p = L[i], L[i - 1]
        if l["vitesse"] != p["vitesse"]:
            change = i
        if l.get("signale"):
            defauts.append(("⚑", l, 0, 0))
        cad, n = l["cadence"] or 0, l["niveau"]
        if cad < 30 or not n or l["t"] < 6:
            avant = None
            continue
        v, pente = l["kmh"] / 3.6, l["pente"] / 100
        acc = (L[i + 1]["kmh"] - p["kmh"]) / 3.6 / max(1, L[i + 1]["t"] - p["t"])
        route = 85 * 9.81 / math.sqrt(1 + pente * pente) * (pente + .005) + .5 * 1.2 * .32 * v * v
        senti, vrai = frein(n, cad), min(frein(32, cad), max(frein(1, cad), (route + 85 * acc) * dev(l) / 6.283))
        if pente > .02 and i - change >= 2:
            cote += 1
            if abs(senti / vrai - 1) > .25 and not (n >= 32 and vrai >= senti) and not (n <= 1 and vrai <= senti):
                defauts.append(("fausse", l, senti, vrai))
        if avant and i - change >= 3:
            libre += 1
            if abs(senti - avant[0]) >= 5 and abs(senti - avant[0]) > abs(vrai - avant[1]) + 2.5:
                defauts.append(("secousse", l, senti, vrai))
        avant = senti, vrai
    return defauts, cote, libre


def main():
    combien = next((int(a) for a in sys.argv[1:] if a.isdigit()), 6)
    noms = [n for n in gh(f"{DEPOT}/git/trees/fichiers?recursive=1", "--jq", ".tree[].path").split() if n.endswith("rapport-velo.txt")]
    for nom in noms[-combien:]:
        texte = gh(f"{DEPOT}/contents/{nom}?ref=fichiers", "-H", "Accept: application/vnd.github.raw")
        tete, L = texte[:900], lire(texte)
        if "Faux home trainer" in tete or len(L) < 60:
            continue
        version = tete.split("résistance ")[1].split(" ·")[0] if "résistance " in tete else "avant le 21/12"
        D, cote, libre = juger(L)
        fluide = next((l for l in texte[:6000].splitlines() if " · toute la sortie : " in l), "")
        n = {k: sum(d[0] == k for d in D) for k in ("fausse", "secousse", "⚑")}
        print(f"{tete.splitlines()[0].split('· ')[-1]} · {tete.split('circuit : ')[1].splitlines()[0]} · résistance {version} · fausse {n['fausse']} s sur {cote} s de côte "
              f"({100 * n['fausse'] / max(cote, 1):.0f} %) · secousses {n['secousse']} sur {libre} s ({100 * n['secousse'] / max(libre, 1):.1f} %) · ⚑ {n['⚑']}" + (f"\n   {fluide}" if fluide else ""))
        if "--detail" in sys.argv:
            for quoi, l, a, b in D:
                print(f"   {quoi:9} {int(l['t']) // 60}:{int(l['t']) % 60:02d}  {int(l.get('metre') or 0)} m  {l['pente']} %  rapport {int(l['vitesse'])}  {l['cadence']:.0f} tr/min  {l['kmh']} km/h  {a:.0f} Nm (vrai vélo {b:.0f})")


if __name__ == "__main__":
    main()
