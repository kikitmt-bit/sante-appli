"""Le banc de captures du coureur (Pathetico, lot 2b, 7/12) : toujours les mêmes vues, pour comparer avant / après.
    python velo/essais/banc/banc.py <étiquette> [--port 8781] [--seul nom,nom]
Écrit les planches dans velo/planches/banc/<étiquette>/ (hors dépôt) : une image par planche, plus mesures.json (triangles, sommets, défauts
du contrôle de la figurine). riviere/serveur.py doit tourner sur le port donné.
Les planches : chaque vue fixe du coureur, les guidons (le compteur de près), les têtes (coiffures × casque × lunettes), et un tour de
pédale assis puis en danseuse (une image tous les 30°, et un GIF)."""
import argparse
import io
import json
import sys
from pathlib import Path

from PIL import Image

ICI = Path(__file__).resolve().parent
RACINE = ICI.parent.parent.parent

TETES = [  # coiffure, casque, lunettes, cheveux
    ("courte", "aucun", "aucune", "6A4228"), ("meche", "aucun", "aucune", "2A1E18"), ("queue", "aucun", "aucune", "B87A3A"),
    ("courte", "route", "sport", "6A4228"), ("meche", "route", "sport", "2A1E18"), ("queue", "route", "aucune", "B87A3A"),
    ("meche", "route", "rondes", "2A1E18"), ("courte", "aero", "aucune", "6A4228"),
]
VUES = "jeu,dos,tqar,tq,profil,face"


def planches():
    p = []
    p.append(("vues", f"vues={VUES}&case=440x440&cols=3"))
    p.append(("vues-danse", f"vues={VUES}&case=440x440&cols=3&pose=danse&phase=60"))
    p.append(("bassin", "vues=bassin,bassincote,dos&case=440x440&cols=3"))
    p.append(("bassin-danse", "vues=bassin,bassincote,dos&case=440x440&cols=3&pose=danse&phase=60"))
    for g in ("cintre", "plat", "cornes", "chopper"):
        for c in ("gps", "rond", "banane"):
            p.append((f"guidon-{g}-{c}", f"vues=gps,gpsbas,gpshaut,gpsface&case=320x320&cols=4&guidon={g}&compteur={c}"))
        p.append((f"guidon-{g}-braque", f"vues=gps,gpsbas,gpshaut,gpsface&case=320x320&cols=4&guidon={g}&compteur=gps&braque=25"))
    for i, (co, te, lu, ch) in enumerate(TETES):
        p.append((f"tete-{i}-{co}-{te}-{lu}", f"vues=tete,tetecote,tetedos,jeu&case=300x300&cols=4&f_coiffure={co}&f_tete={te}&f_lunettes={lu}&f_cheveux={ch}"))
    for pose in ("assis", "danse"):
        for ph in range(0, 360, 30):
            p.append((f"tour-{pose}-{ph:03d}", f"vues=dos,bassincote,tq&case=320x320&cols=3&pose={pose}&phase={ph}"))
    return p


# le catalogue : chaque choix de chaque pièce du coureur, une à une sur la fiche par défaut (une planche par pièce)
CATALOGUE = {
    "haut": ["maillot", "long", "foot", "hawai", "costume"], "motif": ["uni", "bandes", "flancs", "bicolore", "pois", "echarpe"],
    "bas": ["cuissard", "short", "pantalon", "tutu"], "chaussettes": ["basses", "hautes", "aucune"], "chaussures": ["velo", "baskets", "bottes", "clown"],
    "gants": ["mitaines", "longs", "aucun", "boxe"], "extras": ["dossard", "cape", "sac", "noeud"],
    "tete": ["route", "aero", "foot", "casquette", "bonnet", "viking", "couronne", "aucun"], "lunettes": ["aucune", "sport", "rondes", "etoiles"],
    "coiffure": ["rase", "courte", "meche", "crete", "queue", "afro", "longue"], "barbe": ["aucune", "courte", "moustache", "longue"],
    "yeux": ["points", "ovales", "grands", "mi"], "bouche": ["sourire", "dents", "o", "neutre"],
}
VUES_CAT = {"tete": "tete,tetecote,tetedos,jeu", "lunettes": "tete,tetecote,tetedos,jeu", "coiffure": "tete,tetecote,tetedos,jeu", "barbe": "tete,tetecote,tetedos,jeu",
            "yeux": "tete,tetecote,tetedos,jeu", "bouche": "tete,tetecote,tetedos,jeu"}


def catalogue():
    p = []
    for k, choix in CATALOGUE.items():
        for v in choix:
            extra = "&f_tete=aucun" if k in ("coiffure",) else ""
            p.append((f"cat-{k}-{v}", f"vues={VUES_CAT.get(k, 'dos,tqar,tq,profil')}&case=300x300&cols=4&f_{k}={v}{extra}&titre_dos={v}&titre_tete={v}"))
    return p


# le vélo modulable (8/12) : chaque cadre avec chaque largeur de pneus, chaque guidon dans chaque position (avec le coureur), les petits plus
CADRES, LARGEURS, GUIDONS, POSITIONS = ["route", "ville", "bmx", "vtt"], ["route", "chemin", "vtt"], ["cintre", "plat", "cornes", "chopper"], ["course", "sport", "droite"]


def velos():
    p = []
    for c in CADRES:
        for l in LARGEURS:
            p.append((f"velo-cadre-{c}-{l}", f"vues=veloprofil,pneuar,veloav&case=300x300&cols=3&cadre={c}&largeur={l}&pneus=crampons&titre_veloprofil={c}+{l}"))
    for g in GUIDONS:
        for po in POSITIONS:
            p.append((f"velo-guidon-{g}-{po}", f"vues=profilg,mainsface,cockpitnu,maindessus&case=300x300&cols=4&guidon={g}&position={po}&extras=bidon,sonnette,klaxon,rubans&titre_profilg={g}+{po}"))
        p.append((f"velo-extras-{g}", f"vues=tq,cockpitnu,veloprofil,dos&case=300x300&cols=4&guidon={g}&extras=bidon,sonnette,klaxon,rubans,panier,fanion&titre_tq={g}"))
        p.append((f"velo-danse-{g}", f"vues=profilg,mainsface,dos,tq&case=300x300&cols=4&guidon={g}&pose=danse&phase=60&titre_profilg={g}+danse"))
    return p


# le lot 2c (8/12) : les gestes et la finesse, sur les mêmes vues avant / après
def vivant():
    p = [("2c-vues", f"vues={VUES},transmission&case=440x440&cols=4"),
         ("2c-detail", "vues=chaine,freins,freinar,pedalier,jambe,jambedos,main,mainext&case=360x360&cols=4"),
         ("2c-virage", "vues=jeu,dos,face,tq&case=360x360&cols=4&virage=.38"),
         ("2c-vitesse", "vues=veloprofil,jeu,tq,dos&case=360x360&cols=4&vitesse=13"),
         ("2c-fourche0", "vues=veloprofil,veloav,profil,freins&case=360x360&cols=4&cadre=vtt&largeur=vtt&fourche=0"),
         ("2c-fourche1", "vues=veloprofil,veloav,profil,freins&case=360x360&cols=4&cadre=vtt&largeur=vtt&fourche=1"),
         ("2c-boire", "vues=dos,tq,profil,face&case=360x360&cols=4&geste=boire&gt=2.2"),
         ("2c-etirer", "vues=dos,tq,profil,face&case=360x360&cols=4&geste=etirer&gt=2.4"),
         ("2c-danse", "vues=dos,face,tq,profil&case=360x360&cols=4&pose=danse&phase=60&effort=.95"),
         ("2c-effort", "vues=dos,face,tq,profil&case=360x360&cols=4&effort=1&pente=.07"),
         ("2c-pedales-plates", "vues=pedalier,pedalierd,pied,piedar&case=360x360&cols=4&f_chaussures=baskets"),
         ("2c-pedales-auto", "vues=pedalier,pedalierd,pied,piedar&case=360x360&cols=4")]
    for c in CADRES:
        for l in LARGEURS:
            p.append((f"2c-cadre-{c}-{l}", f"vues=veloprofil,transmission,freins,freinar&case=300x300&cols=4&cadre={c}&largeur={l}&titre_veloprofil={c}+{l}"))
    for g in GUIDONS:
        for po in POSITIONS:
            p.append((f"2c-guidon-{g}-{po}", f"vues=cockpitnu,mainsface,mainext,maindessus&case=300x300&cols=4&guidon={g}&position={po}&frein=.4&titre_cockpitnu={g}+{po}"))
    for pose in ("assis", "danse"):
        for ph in range(0, 360, 30):
            p.append((f"tour2c-{pose}-{ph:03d}", f"vues=pedalier,dos,tq&case=320x320&cols=3&pose={pose}&phase={ph}"))
    return p


def vivant2d():
    """(lot 2d) les vitesses (la chaîne sur 4 rapports), la fatigue, le sprint, le regard, le salut, la fête, l'arrêt, le loin, la cape au vent, les pneus"""
    p = []
    for b in (1, 7, 8, 15):
        p.append((f"2d-braquet-{b:02d}", f"vues=cam,transmission&cam=-.16,.3,-1.0,-.05,.27,-.4,13&case=360x360&cols=2&braquet={b}&titre_cam=vitesse+{b}"))
    p += [("2d-fatigue0", "vues=profil,dos,tq,face&case=360x360&cols=4&fatigue=0"),
          ("2d-fatigue1", "vues=profil,dos,tq,face&case=360x360&cols=4&fatigue=1"),
          ("2d-sprint", "vues=dos,face,tq,profil&case=360x360&cols=4&pose=danse&sprint=1&phase=60&effort=1"),
          ("2d-regard", "vues=dos,tq,face,jeu&case=360x360&cols=4&regard=d"),
          ("2d-salut", "vues=dos,tq,face,jeu&case=360x360&cols=4&geste=salut&gt=1.0"),
          ("2d-fete", "vues=dos,tq,face,jeu&case=360x360&cols=4&geste=fete&gt=1.2"),
          ("2d-feterecord", "vues=dos,tq,face,jeu&case=360x360&cols=4&geste=feteRecord&gt=1.6"),
          ("2d-arret", "vues=dos,tq,face,profil&case=360x360&cols=4&pose=arret"),
          ("2d-loin0", "vues=profil,face,tq,jeu&case=360x360&cols=4&detail=0"),
          ("2d-loin1", "vues=profil,face,tq,jeu&case=360x360&cols=4&detail=1"),
          ("2d-loin2", "vues=profil,face,tq,jeu&case=360x360&cols=4&detail=2"),
          ("2d-loin2-catalogue", "vues=profil,face,tq,dos&case=300x300&cols=4&detail=2&f_haut=hawai&f_bas=short&f_tete=viking&f_extras=cape"),
          ("2d-cape0", "vues=profil,dos,tq,tqar&case=360x360&cols=4&f_extras=cape&vent=0"),
          ("2d-cape1", "vues=profil,dos,tq,tqar&case=360x360&cols=4&f_extras=cape&vent=1"),
          ("2d-maillot1", "vues=dos,tqar,profil&case=360x360&cols=3&vent=1"),
          ("2d-pneus", "vues=cam&cam=.55,.06,-.41,0,.04,-.41,18&case=420x420&cols=1&cadre=vtt&largeur=vtt"),
          ("2d-pneus-route", "vues=cam&cam=.55,.06,-.41,0,.04,-.41,18&case=420x420&cols=1")]
    return p


def vivant2e():
    """(lot 2e) les deux selles refaites (de près, sans le coureur, et le coureur assis dessus), le carré (avec et sans casque)"""
    p = []
    for se, c in (("course", ""), ("course", "&c_selle=1C1C22"), ("confort", "&c_selle=8A4B2A")):
        nom = f"2e-selle-{se}" + ("-noire" if c.endswith("1C1C22") else "")
        p.append((nom, f"vues=cam,cam2,cam3&cam=1.3,1.45,-1.3,0,.97,-.17,13&cam2=1.6,1.2,.9,0,.97,-.17,13&cam3=.001,2.6,-.06,0,.95,-.17,16&case=360x360&cols=3&nu=1&selle={se}{c}"))
        p.append((nom + "-assis", f"vues=cam,cam2,tq&cam=6,1.0,-.15,0,1.0,-.15,4.5&cam2=0,1.0,-6,0,1.0,-.15,4.5&case=360x360&cols=3&selle={se}{c}"))
    p += [("2e-carre", "vues=tete,tetecote,tetedos,jeu&case=300x300&cols=4&f_coiffure=longue&f_tete=aucun"),
          ("2e-carre-casque", "vues=tete,tetecote,tetedos,jeu&case=300x300&cols=4&f_coiffure=longue&f_tete=route")]
    return p


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("etiquette")
    ap.add_argument("--port", type=int, default=8781)
    ap.add_argument("--seul", default="")
    a = ap.parse_args()
    from playwright.sync_api import sync_playwright
    sortie = RACINE / "velo" / "planches" / "banc" / a.etiquette
    sortie.mkdir(parents=True, exist_ok=True)
    seul = [s for s in a.seul.split(",") if s]
    mesures = {}
    with sync_playwright() as pw:
        nav = pw.chromium.launch(channel="chrome", headless=True, args=["--use-gl=angle", "--use-angle=d3d11", "--ignore-gpu-blocklist"])
        pg = nav.new_page(viewport={"width": 1400, "height": 1000})
        for nom, q in planches() + catalogue() + velos() + vivant() + vivant2d() + vivant2e():
            if seul and not any(nom.startswith(s) for s in seul):
                continue
            pg.goto(f"http://127.0.0.1:{a.port}/velo/essais/banc/?{q}")
            pg.wait_for_function("window.__pret", timeout=60000)
            if pg.evaluate("window.__pret") != "ok":
                print(nom, pg.evaluate("window.__pret"))
                continue
            png = pg.locator("canvas").screenshot()
            Image.open(io.BytesIO(png)).save(sortie / f"{nom}.png")
            m = pg.evaluate("window.__mesures")
            mesures[nom] = m
            print(nom, m["coureur_tri"], m["coureur_som"], m["velo_tri"], len(m["defauts"]) and m["defauts"][:3], (m.get("contacts") or [])[:2] or "")
        nav.close()
    (sortie / "mesures.json").write_text(json.dumps(mesures, ensure_ascii=False, indent=1), encoding="utf-8")
    for k in CATALOGUE:  # une planche par pièce : une rangée par choix
        imgs = [Image.open(sortie / f"cat-{k}-{v}.png") for v in CATALOGUE[k] if (sortie / f"cat-{k}-{v}.png").exists()]
        if imgs:
            w, h = imgs[0].size
            out = Image.new("RGB", (w, h * len(imgs)))
            for i, im in enumerate(imgs):
                out.paste(im, (0, i * h))
            out.save(sortie / f"catalogue-{k}.png")
    for nom, motif in (("velo-cadres", "velo-cadre-"), ("velo-guidons", "velo-guidon-"), ("velo-extras", "velo-extras-"), ("velo-danse", "velo-danse-")):   # une planche par famille
        imgs = [Image.open(f) for f in sorted(sortie.glob(motif + "*.png"))]
        if imgs:
            w, h = imgs[0].size
            out = Image.new("RGB", (w, h * len(imgs)))
            for i, im in enumerate(imgs):
                out.paste(im, (0, i * h))
            out.save(sortie / f"planche-{nom}.png")
    for t in ("tour", "tour2c"):
        for pose in ("assis", "danse"):  # le tour de pédale : une planche et un GIF
            imgs = [Image.open(f) for f in sorted(sortie.glob(f"{t}-{pose}-*.png"))]
            if imgs:
                imgs[0].save(sortie / f"{t}-{pose}.gif", save_all=True, append_images=imgs[1:], duration=90, loop=0)
    for nom, motif in (("2c-cadres", "2c-cadre-"), ("2c-guidons", "2c-guidon-"), ("2d-vitesses", "2d-braquet-")):
        imgs = [Image.open(f) for f in sorted(sortie.glob(motif + "*.png"))]
        if imgs:
            w, h = imgs[0].size
            out = Image.new("RGB", (w, h * len(imgs)))
            for i, im in enumerate(imgs):
                out.paste(im, (0, i * h))
            out.save(sortie / f"planche-{nom}.png")
    print("->", sortie)


if __name__ == "__main__":
    sys.exit(main())
