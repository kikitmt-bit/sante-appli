"""Le petit col repeint (essai du 27/12, à valider par Kiki) : la même route, le même profil, tout le reste redessiné avec les outils du parcours japonais.
    python atelier/col.py [dossier] [--roule=690,750]   écrit les fichiers du décor de ce bout de route (par défaut dans dist/col-brut/)
Le pays : col_pays.py ; ce qui pousse : col_semis.py, col_vert.py ; le sol et le pays au loin : col_sol.py ; le muret, la glissière : col_bati.py ; les dessins : col_motifs.py, col_planche.py ; le ciel : col_ciel.py ;
les matières du jeu : code/monde/col.js ; la page d'essai et la photo : outils/col_essai.py. Rien ici ne touche au petit col en ligne ni aux autres circuits."""
import inspect, sys, time, types
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
import numpy as np
from PIL import Image
sys.path.insert(0, str(Path(__file__).resolve().parent))
import col_pays as J, col_motifs, col_semis
# les outils du Japon travaillent sur le pays du petit col
sys.modules.update({"japon_pays": J, "japon_motifs": col_motifs, "japon_semis": col_semis}); sys.modules.update({n: types.ModuleType(n) for n in ("japon_riz", "japon_the", "japon_lieux", "japon_moments")})
import col_nappe, col_sol; sys.modules.update({"japon_nappe": col_nappe, "japon_sol": col_sol})
import emballage, visibilite, japon_bati as B, japon_vert as V, col_bati, col_nappe as W, col_semis as S, col_sol as G, col_vert as F
from col_pays import liss, v3

visibilite.cases = lambda *a: None; T0 = time.time()
def dire(*a): print(f"{time.time() - T0:6.1f} s", *a, flush=True)
SORTIE = J.ICI.parent / "dist" / "col-brut"; V.PLANCHES = SORTIE


# ---- les images, gardées tant que leur dessin ne change pas
def _ecrire(nom, a, q=90, **k): Image.fromarray(np.clip(np.round(np.asarray(a)), 0, 255).astype("u1")).save(SORTIE / (nom + ".webp"), "WEBP", **(dict(quality=q, method=4, exact=True) | k))
def _source(*f): return "".join(inspect.getsource(g) for g in f)
def image(nom):
    import col_ciel as C, col_planche as D, japon_ciel as K, japon_planche
    soleil = repr(J.SOLEIL.round(5).tolist())
    dessin = {"ouvrages": (col_motifs.dessiner, ["col_motifs.py"]), "feuilles": (lambda: np.dstack([(p := D.planche() * 255), p[..., :1] * 0]), [_source(D.planche), "japon_planche.py"]), "touffes": (D.touffes, [_source(D.touffes)]), "ciel": (C.fond, [_source(C.fond), soleil]), "nuages": (lambda: np.concatenate([C._moitie(0), C._moitie(1)]), [_source(C._moitie, K.nuage), repr(C.NUAGES), soleil]),
              "foret": (K.forets, [_source(K.forets), soleil]), "grain": (G.grain, [_source(G.grain, K.grain)]), "pays": (G.pays_loin, ["col_sol.py", "col_pays.py", "col_semis.py"])}[nom]
    i = J.garder("pays-loin" if nom == "pays" else nom, lambda: dict(i=np.asarray(dessin[0]()).astype("u1" if nom in ("ouvrages", "pays") else "f4")), *dessin[1])["i"]; _ecrire(nom, i, {"feuilles": 94, "ciel": 94, "touffes": 92, "pays": 90}.get(nom, 90), **(dict(lossless=True) if nom == "grain" else {})); return nom
IMAGES = ["ouvrages", "pays", "nuages", "feuilles", "touffes", "foret", "grain", "ciel"]


def semis():
    def f(): T = S.semer(); return dict(C=S.canopee(T), **T)
    r = J.garder("semis", f, "col_semis.py", "col_pays.py"); return {k: v for k, v in r.items() if k != "C"}, r["C"]


# ---- les genêts, les fougères : le mètre, l'écart, le rayon, la hauteur
GENETS = [(717.2, 6.6, .85, 1.15), (719.4, 7.6, 1.05, 1.45), (721.8, 6.4, .70, .95), (728.6, 7.2, 1.10, 1.50), (731.0, 6.2, .75, 1.0), (739.5, 7.6, 1.15, 1.55), (742.2, 6.6, .90, 1.2), (745.6, 7.9, 1.2, 1.6), (755., 7.4, 1.1, 1.5), (708.6, 7.4, .9, 1.2),
          (712.5, -6.4, .80, 1.0), (714.8, -7.6, 1.05, 1.30), (717.6, -6.8, .70, .85), (726.5, -8.4, 1.15, 1.35), (729.4, -7.4, .85, 1.05), (741., -8.8, 1.2, 1.4), (744.6, -7.6, .95, 1.1), (752., -9.6, 1.25, 1.45), (733., -11.4, 1.1, 1.2), (722.6, -11.8, 1.2, 1.25), (762., -7.2, 1.1, 1.25), (767., -8.8, 1.2, 1.35)]
def poses(L): return [(*J.pos(float(u), o), float(J.bande(np.array([u]), np.array([o]))[0]) if abs(o) < 11.9 else float(J.sol(*J.pos(float(u), o)))) for u, o, *_ in L]
def sous_bois(C, a, b):
    """les fougères à la lisière et au-dessus du muret, le lierre qui retombe -> deux semis"""
    g = np.random.default_rng(31); m = 560; u = g.uniform(a - 20, b + 60, m); o = g.uniform(4.6, 12.5, m); x, y = J.pos(u, o).T; lim = J.ouvert(u, np.ones(m)); k = (J.bruit(x, y, 4.2, 411, 2) > .06) & (o > lim - 4.6) & (o < lim + 1.5) | (J.bruit(x, y, 2.6, 412, 2) > .27) & (o < 6.4); u, o, x, y = u[k], o[k], x[k], y[k]; P = np.c_[x, y, J.bande(u, np.minimum(o, 11.9))]; t = g.uniform(.34, .62, len(P)) * np.where(o < 6.4, .74, 1)
    m = 2400; u = g.uniform(a - 20, b + 60, m); O, H = J.mur(u, 1); n = np.maximum(J.bruit(u, u * 0, 2.6, 413, 2), np.max([k - .42 * np.abs(u - c) for c, k in ((704.0, .60), (727.4, .50), (752., .50))], 0)); r = g.random(m) ** 1.7; k = (H > .5) & (n > .20 + .30 * r); u, O, H, r = u[k], O[k], H[k], r[k]; q = J.pos(u, O - .05 + .12 * (1 - r) + g.normal(0, .03, len(u))); return (P, t), (np.c_[q, J.alt(u) + H * (1.12 - .95 * r)], g.uniform(.10, .17, len(u)))


def morceau(a, b):
    """le décor vu quand on roule entre les mètres a et b de la route du col"""
    T, C = semis(); paquet = emballage.Paquet(); A = J.cKDTree(J.P[int(max(0, a - 10)):int(min(J.N, b + 40)):3]); im = G.Image(a, b); sol = G.Sol(); compte = {}
    mur, lisse = B.Bati(), B.Bati(); proche = (a - 12, b + 6); col_bati.murs(mur, proche); col_bati.lisses(lisse, proche); ombre = [(np.concatenate([p[om] for p, om in zip(q.P, q.O) if om.any()]), f) for q, f in ((mur, 1.), (lisse, .66))]; troncs = B.Bati(); vert, compte["bouquets"] = F.arbres(T, C, a, b, troncs); dire("arbres", len(T["x"]), compte)
    fl = V.Bouquets(); F.genets(fl, C, [(*p, r, h) for p, (_, _, r, h) in zip(poses(GENETS), GENETS)]); (P, t), (Q, t2) = sous_bois(C, a, b); F.fougeres(fl, C, P, t); F.bouquets(fl, C, Q, t2, "lierre", "lierre", 7, .5, .9)
    pres = lambda x, z: J.cKDTree(J.P[int(max(0, a - 10)):int(min(J.N, b + 60)):3]).query(np.stack([x, -z], 1))[0] < 12
    compte["muret"] = B.emballer(paquet, mur, C, 420., None); compte["glissière"] = B.emballer(paquet, lisse, C, 420., pres); compte["troncs"] = B.emballer(paquet, troncs, C, 160., None); F_ = fl.L + vert.fins.L; V.emballer(paquet, ((vert, np.inf), (vert.fins, 240.), (fl, 170.))); dire("bâti", compte)
    P = np.concatenate([l[0] for l in vert.L + F_]); r = np.concatenate([l[1] for l in vert.L + F_]); q = A.query(P[:, :2])[0] < 170; img = G.peindre(sol, im, (*P[q].T, r[q] * .8), ombre, C); Image.fromarray(img).save(SORTIE / "chemins.webp", "WEBP", quality=92, method=3); dire("sol peint")
    X, U, O, I = W.ruban(im); paquet.maille("jsol", 1, {"position": W.jeu(*X.T), "uv": U, "aO": O[:, None]}, I); compte["route"] = len(I)
    X, I, D = W.pays(im, a, b); A_, Bv, ok = im.pays(X[:, 0], X[:, 1]); t = ok[I].all(1); paquet.maille("jsol", 1, {"position": W.jeu(*X.T), "uv": np.stack([A_, Bv], 1) / 2048., "aO": np.full((len(X), 1), 9.)}, I[t]); compte["pays"], compte["loin"] = int(t.sum()), int((~t).sum())
    paquet.maille("jloin", 3, *W.projeter(W.jeu(*X.T), I[~t])); compte["herbe"] = F.herbe(paquet, sol, C, a, b, im); dire("nappes", compte)
    for m in paquet.mailles: m["vue"] = paquet.tableau(np.full(m["carreaux"]["n"] // 7 * 35, 255, "u1"))
    g = np.arange(577.); X_, Z_ = np.meshgrid(-76 + g, -386 + g); h = J.sol(X_.ravel(), -Z_.ravel()); h = np.clip(np.round((h + 3) / .004), 0, 65535).astype("<u2")
    p = np.array([[0, -900, 0], [1, -900, 0], [0, -900, 1]], "f4"); t = lambda q: paquet.tableau(np.asarray(q).ravel()); n = paquet.ecrire(SORTIE / "monde.gz", 1, montagnes={"a": {"position": [t(p), 3], "teinte": [t(p * 0), 3]}, "i": t(np.arange(3, dtype="u4"))}, sommet=antenne(paquet), palette=[[.3, .5, .3]] * 27, relief=paquet.tableau(h)); dire("écrit", n // 1024, "Ko", compte)


def antenne(paquet):
    """le sommet du puy de Dôme, celui du petit col (sommet.py), posé en haut du volcan"""
    import sommet
    I, N = sommet.dessin(); (a, b), (c, d) = sommet.LARGE, sommet.HAUT; e = .94; x, y = J.DOME; h = float(J.sol(np.array([x - 84.]), np.array([y]))[0]) + .5; P = np.array([(x - 82, h + v * e, -y + u * e) for u, v in ((a, c), (b, c), (b, d), (a, d))], "f4"); im = np.ascontiguousarray(np.concatenate([I[::-1], N[::-1]]))
    return {"a": paquet.attributs({"position": P, "uv": np.array([[0, 0], [1, 0], [1, 1], [0, 1]], "f4")}), "i": paquet.tableau(np.array([0, 1, 2, 0, 2, 3], "u2")), "image": paquet.tableau(im.ravel()), "w": im.shape[1], "h": im.shape[0]}


def principal():
    global SORTIE
    opt = {x[2:].split("=")[0]: x.split("=")[-1] for x in sys.argv[1:] if x.startswith("--")}; a, b = (float(v) for v in opt.get("roule", "690,750").split(",")); SORTIE.mkdir(parents=True, exist_ok=True); J.sol(np.zeros(1), np.zeros(1)); semis(); dire("pays, semis")
    if "images" in opt: L = opt["images"].split(",") if opt["images"] != "images" else IMAGES
    else: L = [n for n in IMAGES if not (SORTIE / (n + ".webp")).exists()]
    if len(L) > 1 or L and L[0] == "ouvrages":
        reste = [n for n in L if n != "ouvrages"]
        with ProcessPoolExecutor(4) as E: [dire("image", n) for n in E.map(image, reste)]
        L = [n for n in L if n == "ouvrages"]
    [dire("image", image(n)) for n in L]
    B.moyennes = lambda: J.garder("ouvrages", None, "col_motifs.py")["i"].mean(1); morceau(a, b)


if __name__ == "__main__": sys.stdout.reconfigure(encoding="utf8"); principal()
