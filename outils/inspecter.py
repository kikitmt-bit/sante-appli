"""Tout un circuit en planches de photos, pour chercher ce qui cloche (30/12, la chasse aux bugs) : n'importe quel circuit, n'importe quelle heure.
    python outils/inspecter.py dist/page sortie [pas=25] [de=0] [a=fin] [heure=jour|brume|soir|nuit|neige|averse] [avec=1] [plus="&…"]
Le vrai jeu, sa vraie caméra, à 1280 x 720 ; neuf vues par planche (sortie/<heure>-00.jpg), le mètre écrit dans le coin ; chaque vue entière est dans sortie/vues/.
avec=1 : un vrai deuxième cycliste 7 m devant et, la nuit, la lumière d'un troisième 6 m derrière : le pont et la route blanche (29/12) ne se voyaient que comme ça. Deux pages à la fois ; ~1 min par heure au petit col."""
import base64, io, sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

ICI = Path(__file__).resolve().parents[1]; sys.path[:0] = [str(ICI / "outils"), str(ICI)]
import essai

HEURES = {"jour": "&ambiance=jour", "averse": "&vie=1&ambiance=pluie&temps=averse"}
AMI = """async () => { AMI.L = {autre: {roule: true, nom: "essai"}, etatDe() {}, dire() {}, sortir() {}}; await habillerAmi(null); AMI.E = {faut: () => null}; window.__devant = 7;
  AMI.T = {recevoir() {}, lire: () => ({statut: "suit", s: S.s + __devant, lat: 0, v: S.v, cadence: 80, libre: false, effort: .5, danse: false, sprint: false, arret: false})}; AMI.route = true; }"""
VUE = """([s, avec]) => { __b.pose(s, 24); if (avec && typeof lueurDevant === "function" && LUEURS.g) { const d0 = dessiner; dessiner = () => {}; S.s = s; LUEURS.n = 0; __b.image(); dessiner = d0; S.s = s; lueurDevant(s - 6, trajectoire(s - 6) - 1.6); envoyerLueurs(); }
  RENDU_TOT.pret = false; dessiner(); return renderer.domElement.toDataURL("image/jpeg", .9); }"""


def morceaux(d):
    """[(de, a, numéro)] et la longueur, lus dans la page elle-même"""
    with essai.ouvrir("leger=1&diag=1&morceaux=0&vent=0&cable=0&veille=0&adversaires=0", dossier=d, taille=(320, 180)) as (p, _):
        L, S = p.evaluate("[LONG, MORCEAUX.suite]")
    return [(a, b, k) for (a, k), (b, _) in zip(S, S[1:] + [[max(L, S[-1][0] + 1), 0]])], L


def prendre(d, sortie, M, heure="jour", avec=False, plus=""):
    """{mètre: fichier} ; M : les mètres voulus"""
    T, L = morceaux(d); O = Path(sortie) / "vues"; O.mkdir(parents=True, exist_ok=True)
    def un(k):
        X = [m for m in M if any(a <= m < b and q == k for a, b, q in T)]
        if not X: return []
        def faire():
            R = []
            with essai.ouvrir(f"leger=1&diag=1&morceaux={k}&s={X[0]:.0f}&vent=0&cable=0&veille=0&adversaires=0{HEURES.get(heure, '&ambiance=' + heure)}{plus}", dossier=d, taille=(1280, 720)) as (p, _):
                p.wait_for_function("k => MORCEAU.L[k] && MORCEAU.L[k].pret", arg=k); p.set_default_timeout(200000); avec and p.evaluate(AMI); essai.pas_a_pas(p)
                for m in X: f = O / f"{heure}{'-avec' if avec else ''}-{m:06.1f}.jpg"; f.write_bytes(base64.b64decode(p.evaluate(VUE, [m, avec]).split(",")[1])); R.append((m, f))
                if essai.perdue(p): raise essai.Perdue(f"morceau {k}")
                e = p.evaluate("__erreurs"); e and print("erreurs", k, e)
            return R
        return essai.reprendre(faire)
    with ThreadPoolExecutor(2) as E: return dict(sorted(x for r in E.map(un, sorted({k for *_, k in T})) for x in r))


def planches(F, sortie, nom):
    from PIL import Image, ImageDraw, ImageFont
    police = ImageFont.truetype("arialbd.ttf", 26); N = list(F.items()); S = []
    for i in range(0, len(N), 9):
        t = Image.new("RGB", (2400, 1350))
        for j, (m, f) in enumerate(N[i:i + 9]):
            v = Image.open(f).resize((800, 450), Image.LANCZOS); q = ImageDraw.Draw(v); q.rectangle((0, 0, 118, 34), fill=(0, 0, 0)); q.text((6, 2), f"{m:.0f} m", fill=(255, 255, 0), font=police); t.paste(v, (j % 3 * 800, j // 3 * 450))
        f = Path(sortie) / f"{nom}-{i // 9:02d}.jpg"; t.save(f, quality=88); S.append(f)
    return S


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf8"); A = [a for a in sys.argv[1:] if "=" not in a or a.startswith("dist")]; O = dict(a.split("=", 1) for a in sys.argv[1:] if "=" in a); h, avec = O.get("heure", "jour"), O.get("avec") == "1"
    de, pas = float(O.get("de", 0)), float(O.get("pas", 25)); fin = float(O["a"]) if "a" in O else morceaux(A[0])[1]; M = []; m = de
    while m < fin: M.append(m); m += pas
    F = prendre(A[0], A[1], M, h, avec, O.get("plus", "")); print(len(F), "vues,", len(planches(F, A[1], h + ("-avec" if avec else ""))), "planches :", A[1])
