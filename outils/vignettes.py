"""Les images des pièces du vestiaire : python outils/vignettes.py [famille …]   (toutes : ~1 min 30 ; à relancer pour une famille quand une de ses pièces change, ou qu'il y en a une de plus)

Une bande par famille, coureur/v-<famille>.webp : une case de 288 x 192 par pièce, dans l'ordre du catalogue, fond transparent. Prises dans le vrai jeu (studio.py), avec les vraies matières.
Ce qui se range où, et les noms des familles : code/cycliste/rayons.js. Une famille de plus là-bas = une ligne dans FAMILLES."""
import io, sys, time
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

ICI = Path(__file__).resolve().parent
sys.path.insert(0, str(ICI))
from PIL import Image
from studio import studio

L, H = 288, 192
v = lambda a, h, c, f, d=3.4: dict(a=a, h=h, c=c, d=d, f=f)
NU = dict(tete="aucun", lunettes="aucune")
PUYS = dict(couleurs=["#173E50", "#F5E9CA", "#F29D43"])
# famille : (sur quoi : corps ou velo, la clé du catalogue, la vue (ou une par pièce), ce qu'on change d'autre, le vélo seul ?)
FAMILLES = {
    "tete": ("corps", "tete", v(306, 1.75, [0, 1.525, .35], 7.8), {}, False),
    "lunettes": ("corps", "lunettes", v(318, 1.55, [0, 1.475, .37], 5.0), dict(tete="aucun"), False),
    "coiffure": ("corps", "coiffure", v(262, 1.67, [0, 1.52, .30], 7.8), NU, False),
    "barbe": ("corps", "barbe", v(326, 1.42, [0, 1.435, .39], 3.7), NU, False),
    "yeux": ("corps", "yeux", v(338, 1.45, [0, 1.475, .4], 3.1), NU, False),
    "sourcils": ("corps", "sourcils", v(338, 1.47, [0, 1.495, .4], 3.1), NU, False),
    "bouche": ("corps", "bouche", v(338, 1.40, [0, 1.42, .4], 3.1), NU, False),
    "nez": ("corps", "nez", v(300, 1.47, [0, 1.475, .425], 2.7), NU, False),
    "oreilles": ("corps", "oreilles", v(284, 1.5, [0, 1.50, .28], 4.2), NU, False),
    "marques": ("corps", "marques", v(334, 1.47, [0, 1.47, .40], 3.4), NU, False),
    "profilBD": ("corps", "profilBD", v(235, 1.3, [0, .84, 0], 15.2, 7), {}, False),
    "haut": ("corps", "haut", v(222, 1.85, [0, 1.14, .13], 13.5), dict(motif="uni", couleurs=["#D95134", "#F5E9CA", "#F29D43"]), False),
    "motif": ("corps", "motif", v(196, 2.15, [0, 1.16, .06], 10.6), PUYS, False),
    "dos": ("corps", "extras", v(214, 2.0, [0, 1.26, .0], 16.5), dict(motif="uni"), False),
    "gants": ("corps", "gants", v(318, 1.35, [-.2, .93, .52], 6.6, 2.8), {}, False),
    "bas": ("corps", "bas", v(252, 1.0, [0, .74, .0], 15, 3.8), dict(motif="uni"), False),
    "chaussettes": ("corps", "chaussettes", v(256, .62, [0, .33, .06], 8.6), dict(chaussettes_couleur="#E8483C"), False),
    "chaussures": ("corps", "chaussures", v(256, .62, [-.1, .275, .06], 6.2), dict(chaussettes="basses", chaussures_couleur="#2FA8B8"), False),
    "cadre": ("velo", "cadre", v(270, .75, [0, .53, 0], 8.6, 9.4), {}, True),
    "finition": ("velo", "finition", v(262, .8, [0, .62, .12], 7.6, 5), dict(extras=[], couleurs=dict(cadre="#2FA8B8")), True),
    "avant": ("velo", "avant", v(292, .7, [0, .52, .52], 7.6, 5.4), {}, True),
    "roues": ("velo", "roues", v(262, .45, [0, .336, -.5], 7.6, 5.6), {}, True),
    "pneus": ("velo", "pneus", v(238, .78, [0, .5, -.6], 4.6, 5.0), {}, True),
    "largeur": ("velo", "largeur", v(200, .75, [0, .42, -.6], 5.6, 5.0), {}, True),
    "taille": ("velo", "taille", v(270, .75, [0, .5, 0], 8.8, 9.4), {}, True),
    "guidon": ("velo", "guidon", v(312, 1.55, [0, .93, .48], 13, 2.6), dict(compteur="aucun"), True),
    "position": ("velo", "position", v(270, .95, [0, .87, 0], 11, 9.4), {}, False),
    "compteur": ("velo", "compteur", v(200, 2.0, [0, .925, .50], 4.2, 2.0), {}, True),
    "selle": ("velo", "selle", v(236, 1.25, [0, .955, -.19], 6.0, 3.0), dict(extras=[], couleurs=dict(selle="#7A4A2A")), True),
    "plus": ("velo", "extras", dict(
        bidon=v(264, .75, [0, .55, .1], 5, 5), sacoche=v(232, 1.05, [0, .86, -.24], 6, 3.4), pompe=v(264, .75, [0, .58, .08], 6, 5),
        sacoches=v(232, .9, [0, .55, -.52], 11, 4), cageot=v(232, 1.0, [0, .78, -.5], 11, 4), valise=v(232, 1.0, [0, .78, -.5], 11, 4),
        garde=v(262, .6, [0, .4, -.45], 9, 5.6), lampes=v(306, 1.0, [0, .82, .5], 7.6, 3.4), fanion=v(214, 1.2, [-.10, 1.10, -.42], 14, 5), moulin=v(206, 1.15, [-.14, 1.02, -.42], 10, 4)), dict(extras=[]), True),
    "klaxons": ("velo", "extras", {**dict.fromkeys(("sonnette", "klaxon", "canard", "trompe"), v(24, 1.25, [-.10, .925, .48], 4.4, 2.6)), "grelots": v(24, 1.25, [-.11, .925, .48], 4.4, 2.6), "clarine": v(200, 1.35, [-.09, .855, .46], 5.6, 2.6)}, dict(extras=[]), True),
    "fantome": ("fantome", "", v(228, 1.4, [0, .86, 0], 15.4, 7), {}, False),
    "rayons": ("rayons", "", None, {}, False),
}
# les images du menu de gauche : une par rayon, dans l'ordre
RAYONS = [dict(vue=v(306, 1.72, [0, 1.47, .35], 7.6)), dict(vue=v(330, 1.45, [0, 1.45, .39], 4.6), corps=NU), dict(vue=v(205, 2.0, [0, 1.15, .1], 12)), dict(vue=v(252, 1.0, [0, .72, .0], 13, 3.8)),
          dict(vue=v(270, .75, [0, .55, .02], 6.2, 9.4), seul=True), dict(vue=v(262, .45, [0, .336, -.5], 7.6, 5.6), seul=True), dict(vue=v(312, 1.45, [0, .92, .5], 12, 2.6), seul=True),
          dict(vue=v(236, 1.25, [0, .945, -.19], 6.4, 3.0), seul=True, velo=dict(extras=[])), dict(vue=v(232, .9, [0, .6, -.45], 13, 4), seul=True, velo=dict(extras=["sacoches", "lampes", "garde", "sonnette"]))]


def bande(nom):
    sorte, k, vue, plus, seul = FAMILLES[nom]
    cases = []
    with studio(dossier=str(ICI.parent / "dist")) as st:
        P = lambda **o: cases.append(Image.open(io.BytesIO(st.photo(w=L, h=H, q=1, fond="", ombre=False, **o))).convert("RGBA"))
        if sorte == "rayons":
            for r in RAYONS:
                P(fin=2, **r)
        elif sorte == "fantome":
            for t in st.page.evaluate("['simple', ...Object.keys(FANTOMES.TENUES)].map(k => tenueFantome(copieDe(equipementPuys(false)), {tenue: k}))"):
                P(vue=vue, fin=2, corps=t["corps"], velo=t["velo"])
        else:
            objet = {"corps": "Figurine", "velo": "VeloPop"}[sorte]
            liste = ["fin", "sport", "solide"] if k == "profilBD" else st.page.evaluate("([o, k, i]) => { const f = RAYONS.flatMap(r => r.familles).find(f => f.images === i); return Object.keys(f ? piecesDe(f).choix : window[o].PIECES[k].choix); }", [objet, k, nom])
            for c in liste:
                choix = {**plus, k: [c] if k in ("extras", "marques") else c}
                P(vue=vue[c] if c in vue else vue, seul=seul, fin=2, **{sorte: choix})
    im = Image.new("RGBA", (L * len(cases), H))
    for i, c in enumerate(cases):
        im.paste(c, (i * L, 0))
    f = ICI.parent / "coureur" / f"v-{nom}.webp"
    o = io.BytesIO(); im.save(o, "webp", quality=82, method=6, alpha_quality=90)
    for essai in range(40):   # si git lit l'image au même instant, Windows refuse de l'écrire : on attend un peu
        try:
            f.write_bytes(o.getvalue()); break
        except OSError:
            if essai == 39: raise
            time.sleep(.25)
    return nom, len(cases), f.stat().st_size


if __name__ == "__main__":
    t0, noms = time.time(), sys.argv[1:] or list(FAMILLES)
    with ProcessPoolExecutor(3) as ex:
        R = list(ex.map(bande, noms))
    for n, c, p in R:
        print(f"v-{n}.webp : {c} pièces, {p // 1024} Ko")
    print(f"{sum(c for _, c, _ in R)} pièces, {sum(p for *_, p in R) // 1024} Ko, {time.time() - t0:.0f} s")
