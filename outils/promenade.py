"""Une page à part où l'on se promène dans un circuit, sans vélo et sans rien mettre en ligne :   python outils/promenade.py dossier "grece=L'après-midi@84" "grece-soir=Le couchant" "grece-nuit=La nuit étoilée@27" --titre "L'île grecque" --sans "ambiances/(?!nuit-etoiles)|coureur/vie-(?!lieux-grece|chat|hirondelle|passereau|papillon)"
Le vrai jeu, en mode de visite (?test=1 : vitesse, pause, reculer, toucher le trajet pour y aller). Une page d'entrée, une page par heure (ou par circuit ; @84 : quelle part de son image d'accueil on y voit, de gauche à droite), et leurs fichiers à côté : le dossier se pose tel quel.
--sans : ce que ce circuit ne demande jamais (les autres heures du petit col, les bêtes d'ailleurs), un motif sur « dossier/fichier ». Prendre d'abord les pages de dist/ (python fabriquer.py). Rien ne part de cette page : ni compte, ni record, ni signalement.
Le décor y est rangé en texte : certains serveurs ne donnent que des pages, des images et du texte. Avec le réglage BULLE_THREE (le dossier de three.js r128, comme pour les essais), la bibliothèque est rangée à côté : la page ne demande plus rien à internet."""
import base64, html, json, os, re, shutil, sys
from pathlib import Path

ICI = Path(__file__).resolve().parent.parent
SANS = re.compile(r"^v-.*\.webp$|\.txt$")   # les photos du vestiaire : on n'y va pas d'ici
EN_TEXTE = re.compile(r"\.(gz|bin)$")
DELIER = r"""const EN_TEXTE = /\.(gz|bin)$/, delier = async b => { const t = await b.text(), M = []; if (Uint8Array.fromBase64) return new Blob([Uint8Array.fromBase64(t)]);
  for (let i = 0; i < t.length; i += 262144) { const c = atob(t.slice(i, i + 262144)), o = new Uint8Array(c.length); for (let k = 0; k < o.length; k++) o[k] = c.charCodeAt(k); M.push(o); await new Promise(r => setTimeout(r)); } return new Blob(M); };   // par petits bouts : on continue de rouler pendant ce temps
"""
TROIS = ("build/three.min.js", "examples/js/utils/SkeletonUtils.js", "examples/js/utils/BufferGeometryUtils.js")
STYLE = """
#vDrap, #vFini { display:none!important }
@media (max-width:1000px) { #visite { height:52px!important;gap:6px!important;font-size:13px!important;bottom:max(10px,env(safe-area-inset-bottom))!important } #visite button { min-width:48px!important } #visite svg { width:26px!important;height:26px!important }
  #visite .vit button { min-width:42px!important;font-size:28px!important } #visite .vit b { width:52px!important;font-size:20px!important } #visite .vit small { font-size:11px!important }
  #vTrajet span { top:7px!important;font-size:13px!important } #vTrajet i { top:33px!important;height:7px!important;left:12px!important;right:12px!important } #vOu { left:12px!important } #vSens { right:12px!important } #vPoint { width:17px!important;height:17px!important;margin-left:-8px!important;top:-5px!important } }
@media (max-width:1000px) and (orientation:landscape) { #hLieu { bottom:70px!important } #planche .pp { top:70px!important } }
@media (max-width:1000px) and (orientation:portrait) { #visite { flex-wrap:wrap;height:auto!important } #visite > * { height:52px } #vRecule, #vPause { flex:1 } #visite .vit { flex:2;justify-content:space-between } #vTrajet { flex:1 0 100%!important }
  #planche :is(.pv,.pp) { left:10px!important;width:112px!important;font-size:13px!important;padding:8px 4px!important } #planche .pv { top:14px!important } #planche .pp { top:78px!important } #planche .pv b { font-size:32px!important } #planche .pp b { font-size:24px!important }
  body.visite #annonce { top:22%!important;font-size:10vw!important } #vLieu { font-size:15px!important } }
"""
ENTREE = """<!DOCTYPE html>
<html lang="fr"><head><meta charset="utf-8"><title>__TITRE__, promenade</title>
<meta name="claude:search" content="__RESUME__">
<meta name="viewport" content="width=device-width,initial-scale=1">
<style>
@font-face { font-family:Londrina;font-weight:900;font-display:swap;src:url(menu/londrina-900.woff2) format("woff2") }
@font-face { font-family:Barlow;font-weight:600;font-display:swap;src:url(menu/barlow-600.woff2) format("woff2") }
:root { --encre:#172a38;--papier:#fff6da;--jaune:#ffd43f;color-scheme:light }
* { box-sizing:border-box;margin:0;min-width:0 }
html, body { height:100% } body { background:var(--encre);color:var(--encre);font:600 17px/1.35 Barlow,"Arial Narrow",sans-serif;overflow:hidden }
#choix { height:100%;display:grid;grid-template-rows:auto 1fr auto } [hidden] { display:none!important }
header, footer { background:var(--papier);padding:14px clamp(16px,3vw,40px);display:flex;flex-wrap:wrap;gap:4px 24px;align-items:baseline } h1 { font:900 clamp(34px,5vw,52px)/1 Londrina,Impact,sans-serif } footer { font-size:16px }
#heures { display:flex;gap:4px;padding:4px 0;min-height:0 }
#heures button { flex:1;border:0;padding:0;cursor:pointer;position:relative;overflow:hidden;background:var(--encre) 50%/cover;font:900 clamp(26px,3.4vw,44px)/1 Londrina,Impact,sans-serif;transition:flex .35s;touch-action:manipulation }
#heures button:hover, #heures button:focus-visible { flex:1.25 } #heures button:focus-visible { outline:5px solid var(--jaune);outline-offset:-5px }
#heures span { position:absolute;left:0;bottom:18px;background:var(--papier);padding:10px 20px 12px;border:4px solid var(--encre);border-left:0;border-radius:0 10px 10px 0 } #heures button:hover span { background:var(--jaune) }
#jeu { position:fixed;inset:0;background:var(--papier) } iframe { border:0;width:100%;height:100%;display:block }
#retour { position:absolute;right:14px;top:14px;min-height:44px;padding:0 18px;font:900 22px/1 Londrina,Impact,sans-serif;color:var(--encre);background:var(--papier);border:3px solid var(--encre);border-radius:10px;cursor:pointer } #retour:hover, #retour:focus-visible { background:var(--jaune) }
@media (orientation:portrait) { #heures { flex-direction:column } }
@media (prefers-reduced-motion:reduce) { * { transition:none!important } }
</style></head><body>
<main id="choix"><header><h1>__TITRE__</h1><p>__MOT__</p></header><div id="heures"></div><footer>En bas de l'image : reculer, pause, la vitesse, et le trajet. Touche un endroit du trajet pour y aller.</footer></main>
<div id="jeu" hidden><iframe title="La promenade" allow="autoplay; fullscreen 'none'"></iframe><button id="retour">__RETOUR__</button></div>
<script>{
const H = __HEURES__, $ = q => document.querySelector(q);
H.forEach(([page, nom, image, ou]) => { const b = document.createElement("button"), s = document.createElement("span"); s.textContent = nom; b.append(s); b.style.backgroundImage = `url(${image})`; b.style.backgroundPosition = ou + "% 50%";
  b.onclick = () => { $("#choix").hidden = true; $("#jeu").hidden = false; try { $("#jeu").requestFullscreen().catch(() => {}); } catch (e) {} $("iframe").src = page; $("iframe").focus(); }; $("#heures").append(b); });   // plein écran, le bouton de retour avec : le jeu, lui, n'a pas le droit d'y passer seul
$("#retour").onclick = () => { if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); $("iframe").src = "about:blank"; $("#jeu").hidden = true; $("#choix").hidden = false; };
}</script></body></html>
"""


def constante(jeu, nom, valeur):
    motif = re.compile(rf"\b{nom} = \"[^\"]*\""); assert len(motif.findall(jeu)) == 1, nom
    return motif.sub(lambda _: f"{nom} = {json.dumps(valeur)}", jeu)


def remplacer(jeu, avant, apres):
    assert jeu.count(avant) == 1, f"{avant} : {jeu.count(avant)} fois"
    return jeu.replace(avant, apres)


def promenade(sortie, pages, titre, mot, retour, sans):
    sortie = Path(sortie); inutile = re.compile(sans or "^$"); shutil.rmtree(sortie, ignore_errors=True); sortie.mkdir(parents=True); heures = []
    trois = os.environ.get("BULLE_THREE")
    if trois: (sortie / "trois").mkdir(); [shutil.copyfile(Path(trois) / f, sortie / "trois" / Path(f).name) for f in TROIS]

    def copier(de, vers):
        vers.mkdir(exist_ok=True)
        for f in de.iterdir():
            if SANS.search(f.name) or inutile.search(f"{vers.name}/{f.name}"): continue
            if EN_TEXTE.search(f.name): (vers / f"{f.name}.txt").write_bytes(base64.b64encode(f.read_bytes()))
            else: shutil.copyfile(f, vers / f.name)
    for page, nom in pages:
        d = ICI / "dist" / page; jeu = (d / "index.html").read_text(encoding="utf-8")
        for cle, vers in (("DOSSIER_NIVEAU", page), ("DOSSIER_COUREUR", "coureur"), ("DOSSIER_MENU", "menu"), ("DOSSIER_AMBIANCES", "ambiances")):
            la = re.search(rf"\b{cle} = \"\./([^\"]*)/\"", jeu).group(1); jeu = jeu.replace(f"./{la}/", f"./{vers}/")
            if not (sortie / vers).exists(): copier(d / la, sortie / vers)
        jeu = remplacer(jeu, "const PARAMS = new URLSearchParams(location.search);", 'const PARAMS = new URLSearchParams("test=1");'); jeu = remplacer(jeu, "async function lireFichier(", DELIER + "async function lireFichier(")
        jeu = remplacer(jeu, "await fetch(dossier + nom)", 'await fetch(dossier + nom + (EN_TEXTE.test(nom) ? ".txt" : ""))'); jeu = remplacer(jeu, "M.push(value); lu(value.length); }\n    return new Blob(M);", "M.push(value); lu(value.length * (EN_TEXTE.test(nom) ? .75 : 1)); }\n    return EN_TEXTE.test(nom) ? delier(new Blob(M)) : new Blob(M);")
        if trois: jeu = remplacer(jeu, "https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js", "trois/three.min.js"); jeu = remplacer(jeu, '["utils/SkeletonUtils", "utils/BufferGeometryUtils"].map(n => "https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/" + n + ".js")', '["SkeletonUtils", "BufferGeometryUtils"].map(n => "trois/" + n + ".js")')
        jeu = remplacer(jeu, 'fetch("/api/moi", {credentials: "same-origin", cache: "no-store"}).then(r => r.ok ? r.json() : null).then(lancer, () => lancer(null));', "lancer(null);")
        jeu = jeu.replace("</head>", f"<style>{STYLE}</style></head>", 1); (sortie / f"{page}.html").write_text(jeu, encoding="utf-8", newline="\n"); nom, _, ou = nom.partition("@"); heures.append([f"{page}.html", nom, f"{page}/accueil.webp", int(ou or 50)])
    e = ENTREE
    for repere, texte in (("__TITRE__", html.escape(titre)), ("__MOT__", html.escape(mot)), ("__RETOUR__", html.escape(retour)), ("__RESUME__", html.escape(f"{titre} : une promenade à vélo dans le décor dessiné du jeu Bulle B, sans pédaler. On choisit l'heure, puis on avance tout seul, avec pause, vitesse et retour en arrière.", True)), ("__HEURES__", json.dumps(heures, ensure_ascii=False))): e = e.replace(repere, texte)
    (sortie / "index.html").write_text(e, encoding="utf-8", newline="\n")
    F = [f for f in sortie.rglob("*") if f.is_file()]; print(f"{sortie} : {len(F)} fichiers, {sum(f.stat().st_size for f in F) / 1e6:.0f} Mo, le plus gros {max(f.stat().st_size for f in F) / 1e6:.0f} Mo")


if __name__ == "__main__":
    A = sys.argv[1:]; O = {"--titre": "Promenade", "--mot": "Choisis une heure, puis laisse-toi rouler.", "--retour": "Changer d'heure", "--sans": ""}
    for cle in O:
        if cle in A:
            i = A.index(cle); O[cle] = A[i + 1]; del A[i:i + 2]
    promenade(A[0], [a.split("=", 1) for a in A[1:]], *O.values())
