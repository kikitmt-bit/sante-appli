"""Fabrique niveau-japon/ : le parcours japonais, 5,2 km.   python atelier/japon.py [--essai : fichiers moins serrés] [5 : n'emballe que le morceau 5] [images : refait aussi le ciel et les dessins]
Le pays : japon_pays.py ; les lieux : japon_lieux.py ; ce qui pousse : japon_semis.py ; les matières du jeu : code/monde/japon.js. Rien ici ne touche au petit col ni à la voie verte."""
import json, os, shutil, sys, time
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
import numpy as np
from PIL import Image
sys.path.insert(0, str(Path(__file__).resolve().parent))
import emballage, visibilite, japon_pays as J
from japon_pays import AR, L1, L2, LA, N, PN, PO, R, RA, SO, SV, TU, VI, liss

visibilite.cases = lambda *a: None   # le calcul du petit col ne sert pas ici
SORTIE = J.ICI.parent / "niveau-japon"; BRUT = J.ICI.parent / "dist/japon-brut"; T0 = time.time(); COTE = 768
def dire(*a): print(f"{time.time() - T0:6.1f} s", *a, flush=True)
# les morceaux : les mètres où l'on y roule
from japon_roules import ROULES
LIEUX = [(0, "La gare du lac"), (300, "Au bord du lac"), (570, "Le vieux tunnel"), (640, "L'ancienne route"), (1200, "La cabane du pêcheur"), (1425, "Les bambous"), (1880, "Le pont rouge"), (2190, "Le village"), (2600, "Le vallon de thé"), (2980, "Le belvédère"), (3100, "La montée"), (3330, "Le portail rouge"), (3690, "Les lanternes"), (4030, "Le tunnel"), (4200, "Le lac d'en haut"), (4820, "L'auberge"), (5060, "Le ponton")]


def fenetre(k):
    """le coin de la grille de hauteurs du morceau, dans le jeu (X, Z)"""
    a, b = ROULES[k]; Q = J.P[max(0, int(a) - 30):min(N, int(b) + 60)]; c = (Q.min(0) + Q.max(0)) / 2; return [int(round(c[0] - COTE / 2)), int(round(-c[1] - COTE / 2))]


ELAN = 20   # les mètres d'avant la ligne, à la fin de route.bin ; N + ELAN est un multiple de 8 (les bouts de route)
def piste():
    """route.bin : place, cap, pente, courbure, la trajectoire (à gauche de la route : on roule à gauche), l'ombre des arbres, la place de chaque côté"""
    import japon_lieux as K, japon_semis as S
    s = semis(); C = s["C"]; X, Z, Y = J.P[:, 0], -J.P[:, 1], J.h - J.ALT0; H = np.unwrap(np.arctan2(J.TA[:, 0], J.TA[:, 1])); u = np.arange(N); ligne = -(1.42 + .10 * np.sin(u * .021) + .05 * np.sin(u * .053 + 1)); q = J.pos(np.minimum(u, N - 1.01), -ligne); v = S.voile(C, *q.T, J.h + 1.2)
    for a, b in ((J.VT[0], J.VT[1]), (TU, SO)): v = np.where((u > a) & (u < b), 0, v)
    om = J.gaussian_filter1d(1 - v, 1.5); L = [X, Z, Y, H, J.PENTE, J.gaussian_filter1d(np.gradient(H), 1.), ligne, om, np.full(N, J.DEMI), np.full(N, J.DEMI)]
    k = np.arange(-ELAN, 0.); avant = [X[0] + J.TA[0, 0] * k, Z[0] - J.TA[0, 1] * k, Y[0] + 0 * k, *(np.full(ELAN, v[0]) for v in L[3:])]; avant[4] *= 0; avant[5] *= 0   # le jeu ne connaît que des boucles : les derniers points sont l'élan, juste avant la ligne de départ (comme la voie verte)
    A = np.stack([np.r_[a, b] for a, b in zip(L, avant)]).astype("<f4"); (SORTIE / "route.bin").write_bytes(A.tobytes()); return A


def empreinte(A):
    """la même que empreinteTrace de records.js : elle finit la clé des records"""
    h = 2166136261
    def mix(v): nonlocal h; h = ((h ^ (int(v) & 0xffffffff)) * 16777619) & 0xffffffff
    mix(A.shape[1]); mix(1)
    for i in range(0, A.shape[1], 10): [mix(np.floor(float(A[j, i]) + .5)) for j in (0, 1, 2)]
    s = ""
    while h: h, r = divmod(h, 36); s = "0123456789abcdefghijklmnopqrstuvwxyz"[r] + s
    return s


def semis():
    import japon_lieux as K, japon_semis as S
    def f(): T = S.semer(K.places()); return dict(C=S.canopee(T), **{k: v for k, v in T.items()})
    r = J.garder("semis", f, "japon_semis.py", "japon_pays.py", "japon_lieux.py", "japon_the.py"); return dict(T={k: v for k, v in r.items() if k != "C"}, C=r["C"])


def lieux():
    import japon_lieux as K
    def f(): L = K.ouvrages(); a = np.empty(len(L), object); a[:] = L; return dict(o=a)
    return J.garder("lieux", f, "japon_lieux.py", "japon_moments.py", "japon_bati.py", "japon_motifs.py", "japon_pays.py", "japon_the.py")["o"]


def morceau(k, essai=False):
    import japon_bati as B, japon_lieux as K, japon_moments as MO, japon_riz as RZ, japon_the as TH, japon_nappe as W, japon_semis as S, japon_sol as G, japon_vert as F
    a, b = ROULES[k]; s = semis(); T, C = s["T"], s["C"]; paquet = emballage.Paquet(); A = J.cKDTree(J.P[int(max(0, a - 10)):int(min(N, b + 40)):3]); im = G.Image(a, b); sol = G.Sol(K.cours()); compte = {}
    # ce qui est bâti à portée
    tout, faces = B.Bati(), []; lots = {}
    for nom, o, portee, u0, u1 in lieux():
        P = np.concatenate(o.P); d = A.query(P[:: max(1, len(P) // 60), 0, :2])[0].min()
        if d > portee: continue
        proche = d < 90; m = lots.setdefault((portee, proche), B.Bati()); m.ajouter(o)
        if d < 260: faces += [p[om] for p, om in zip(o.P, o.O) if om.any()]
    fl = F.Bouquets(); [F.massif(fl, C, *m) for m in K.massifs() if A.query([m[:2]])[0][0] < 160]; F.legumes(fl, C, [p for p in TH.legumes()[0] if A.query([p[:2]])[0][0] < 60]); vert, compte["bouquets"] = F.arbres(T, C, a, b, lots.setdefault((160., False), B.Bati()), lots.setdefault((300., False), B.Bati())); dire(k, "arbres")
    for (portee, proche), m in lots.items():
        if not m.P: continue
        n = B.emballer(paquet, m, C, portee, (lambda x, z: J.cKDTree(J.P[int(max(0, a - 10)):int(min(N, b + 60)):3]).query(np.stack([x, -z], 1))[0] < 45) if proche else None); compte["bâti"] = compte.get("bâti", 0) + n[0]; compte["fils"] = compte.get("fils", 0) + B.emballer_fils(paquet, m)
    fleurs = [l for l in fl.L + vert.fins.L]; F.emballer(paquet, ((vert, np.inf), (vert.fins, 240.), (fl, 170.))); dire(k, "bâti", compte)
    # le sol : son image, puis ses nappes
    P = np.concatenate([l[0] for l in vert.L + fleurs]); r = np.concatenate([l[1] for l in vert.L + fleurs]); d = A.query(P[:, :2])[0]; q = d < 170; n = 6000; img = G.peindre(sol, im, (*P[q].T, r[q] * .8), np.concatenate(faces) if faces else [], C); Image.fromarray(img).save(SORTIE / f"chemins{f'-{k}' if k else ''}.webp", "WEBP", quality=90, method=3 if essai else 6); dire(k, "sol peint")
    V, U, O, I = W.ruban(im); sol_ = [V, I]; paquet.maille("jsol", 1, {"position": W.jeu(*V.T), "uv": U, "aO": O[:, None]}, I); compte["route"] = len(I)
    V, I, D = W.pays(im, a, b); sol_ = np.concatenate([sol_[0], V]), np.concatenate([sol_[1], I + len(sol_[0])]); A_, Bv, ok = im.pays(V[:, 0], V[:, 1]); t = ok[I].all(1); G_ = W.jeu(*V.T); paquet.maille("jsol", 1, {"position": G_, "uv": np.stack([A_, Bv], 1) / 2048., "aO": np.full((len(V), 1), 9.)}, I[t]); c, bois = W.lointain(V, D); compte["pays"] = int(t.sum()); compte["loin"] = int((~t).sum())
    ok2 = np.zeros(len(V), bool); ok2[I[t].ravel()] = True; loin = V.copy(); loin[:, 2] += np.where(ok2, 0, bois * (4 + 5 * J.bruit(V[:, 0], V[:, 1], 40, 54, 2)) * liss(300, 500, D)); paquet.maille("jloin", 3, *W.projeter(W.jeu(*loin.T), emballage.octets(np.c_[c, bois * 255]), I[~t]))
    if a < RZ.U1 + 420 and b > RZ.U0 - 420: _, _, V, I = RZ.nappe(); paquet.maille("jeau", 1, {"position": W.jeu(*V.T)}, I)
    if a < J.PN + 700 and b > J.PN - 300: V, I = MO.riviere(); paquet.maille("jeau", 1, {"position": W.jeu(*V.T)}, I)
    V, I = W.lacs(a, b); paquet.maille("jeau", 1, {"position": W.jeu(*V.T)}, I); compte["eau"] = len(I); compte["herbe"] = F.herbe(paquet, sol, C, a, b, None, im, lambda q: W.dessus(*sol_, q)); dire(k, "nappes", compte)
    # ce qui se voit : pour l'instant, tout, depuis les bouts de route où ce morceau sert
    bouts = np.arange(0, -(-(N + ELAN) // 8)) * 8 + 4; ici = (bouts > a - 20) & (bouts < b + 20) | ((k == 0) & (bouts > N)); ligne = np.packbits(ici, bitorder="little")
    for m in paquet.mailles: m["vue"] = paquet.tableau(np.tile(ligne, m["carreaux"]["n"] // 7))
    x0, z0 = fenetre(k); g = np.arange(COTE + 1.); X, Z = np.meshgrid(x0 + g, z0 + g); x, y = X.ravel(), -Z.ravel(); h = J.sol(x, y); d, u, o = J.place(x, y); q = d < 11.9; h[q] = J.bande(u[q], o[q]); h = np.clip(np.round((h - J.ALT0 + 3) / .004), 0, 65535).astype("<u2"); plus = {}
    if not k: plus = vide(paquet); w = MO.wagon(); [B.emballer_mobile(paquet, q, i) for i, q in enumerate((w, w, MO.bras(), MO.bras()))]; plus["voie"] = dict(p=[[round(float(x), 2), round(float(-y), 2)] for x, y in J.VOIE[::2]], h=round(J.HV - J.ALT0, 3), croix=J.VCROIX, bout=J.VBOUT, bras=[[*map(float, W.jeu(*J.pos(q, o), float(J.bande(q, o)) + .95)), float(np.arctan2(*J.TA[int(q)][::-1])), s] for q, o, s in ((J.CROIX - 9.5, 4.25, -1), (J.CROIX + 9.5, -4.25, 1))])
    BRUT.mkdir(exist_ok=True); f = f"monde{f'-{k}' if k else ''}.gz"; n = paquet.ecrire(BRUT / f, 1, **plus, relief=paquet.tableau(h)); shutil.copy(BRUT / f, SORTIE / f); dire(k, "écrit", n // 1024, "Ko"); return compte


def vide(paquet):
    """ce que la page attend du premier morceau et que ce circuit n'a pas : les volcans, le puy, la palette"""
    p = np.array([[0, -900, 0], [1, -900, 0], [0, -900, 1]], "f4"); t = lambda a: paquet.tableau(np.asarray(a).ravel())
    return dict(montagnes={"a": {"position": [t(p), 3], "teinte": [t(p * 0), 3]}, "i": t(np.arange(3, dtype="u4"))}, sommet={"a": {"position": [t(p), 3], "uv": [t(p[:, :2] * 0), 2]}, "i": t(np.arange(3, dtype="u2")), "image": t(np.zeros((2, 2, 4), "u1")), "w": 2, "h": 2}, palette=[[.3, .5, .3]] * 27)


# ---- les images communes à tous les morceaux
def _ecrire(nom, a, q=90, **k): a = np.asarray(a); Image.fromarray(np.clip(np.round(a), 0, 255).astype("u1")).save(SORTIE / (nom + ".webp"), "WEBP", **(dict(quality=q, method=6, exact=True) | k))
def ciel(nom, K):   # gardé tant que son dessin ne change pas
    import inspect; return J.garder(nom, lambda: dict(i=getattr(K, nom)().astype("f4")), "".join(inspect.getsource(getattr(K, n)) for n in ([nom, "_moitie", "nuage"] if nom == "nuages" else [nom])))["i"]
def image(nom):
    import japon_ciel as K
    if nom == "feuilles": import japon_planche as D; p = D.planche() * 255; _ecrire(nom, np.dstack([p, p[..., :1] * 0]), 94)
    elif nom == "ouvrages": import japon_bati as B; B.moyennes(); _ecrire(nom, J.garder("ouvrages", None, "japon_motifs.py")["i"], 90)
    elif nom == "nuages": _ecrire(nom, ciel("nuages", K), 90, alpha_quality=90)
    elif nom == "ciel": _ecrire(nom, ciel("fond", K), 94)
    elif nom == "mont": _ecrire(nom, ciel("montagne", K), 92)
    elif nom == "reflets": _ecrire(nom, K.reflets(ciel("fond", K), ciel("nuages", K), ciel("montagne", K)), 88)
    elif nom in ("rides", "grain"): _ecrire(nom, {"rides": K.rides, "grain": K.grain}[nom](), lossless=True)   # deux dessins indépendants dans le rouge et le vert : une image serrée les mélangerait
    else: _ecrire(nom, {"foret": K.forets, "touffes": K.touffes}[nom](), 92)
    return nom
IMAGES = ["nuages", "ciel", "mont", "ouvrages", "feuilles", "foret", "rides", "grain", "touffes"]


def circuit(faits):
    Y = J.h; d = int(round(np.clip(np.diff(Y[:AR]), 0, None).sum())); e = empreinte(piste()); suite = [[0, 0]] + [[int(ROULES[k][0]), k] for k in range(1, len(ROULES))] + [[N, 0]]; x0, z0 = fenetre(0)
    (SORTIE / "circuit.json").write_text(json.dumps(dict(id="japon", nom="Le Japon", m=AR, d=d, elan=.5, arrivee=AR, demi=J.DEMI, cle=f"velo_japon_{N + ELAN}m_{e}", altitude=836, allure=5.4, note="Le Japon, 5,2 km, l'après-midi : deux lacs, un village, un portail rouge et une grande montagne. On roule à gauche. Le relief vient de l'Autorité géospatiale du Japon, les rives de © les contributeurs d'OpenStreetMap.", lieux=[list(l) for l in LIEUX], x0=x0, z0=z0, n=COTE + 1, japon=True, morceaux=dict(suite=suite, fenetres=[fenetre(k) for k in range(len(ROULES))])), ensure_ascii=False, indent=1), encoding="utf-8", newline="\n")


def principal():
    SORTIE.mkdir(exist_ok=True); essai = "--essai" in sys.argv; seuls = [int(a) for a in sys.argv[1:] if a.isdigit()]; J.sol(np.zeros(1), np.zeros(1))
    if "images" in sys.argv or not (SORTIE / "reflets.webp").exists():
        with ProcessPoolExecutor(4) as E: [dire("image", n) for n in E.map(image, IMAGES)]
        dire("image", image("reflets"))
    semis(); lieux(); circuit(None); dire("semis, route"); L = seuls or list(range(len(ROULES)))
    if len(L) == 1: morceau(L[0], essai)
    else:
        with ProcessPoolExecutor(2) as E:
            F = [(k, E.submit(morceau, k, essai)) for k in L]; rates = 0
            for k, f in F:
                try: f.result()
                except Exception: import traceback; rates += 1; dire(k, "RATÉ"); traceback.print_exc(file=sys.stdout)   # les autres continuent
            assert not rates, f"{rates} morceaux ratés"
    dire("fini", sum(f.stat().st_size for f in SORTIE.iterdir()) // 1024, "Ko")


if __name__ == "__main__": sys.stdout.reconfigure(encoding="utf8"); principal()
