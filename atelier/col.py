"""Le petit col repeint (accepté sur image par Kiki le 27/12, tout le tour à valider) : la même route, le même profil, tout le reste redessiné avec les outils du parcours japonais.
    python atelier/col.py [--morceaux=3,4]     écrit les fichiers du décor dans dist/col-brut/ : monde.gz, monde-1.gz…, chemins.webp, chemins-1.webp…, et les images communes (seulement celles dont le dessin a changé)
Ce qui borde la route, mètre par mètre : col_lieux.py ; les morceaux : col_roules.py ; le pays : col_pays.py ; ce qui pousse : col_semis.py, col_vert.py ; le sol et le pays au loin : col_sol.py, col_nappe.py ; murs, barrières, pont, bornes : col_bati.py ;
les dessins : col_motifs.py, col_planche.py ; le ciel : col_ciel.py ; les matières du jeu : code/monde/col.js ; la page d'essai et les photos : outils/col_essai.py. Ensuite, outils/alleger.py col en fait niveau-col/, le décor de la vraie page.
Ce qui vaut pour tout le tour (les arbres, les ombres, le sol, l'herbe) est calculé une fois et gardé dans dist/col-garde/ ; chaque morceau y prend ce qu'il montre.
Les autres heures (la brume, le couchant, la nuit, la neige, les averses) : col_heures.py et col_sol.py, dans ambiances-col/ : les sols clair-k, soir-k, neige-k, le pays au loin, les ciels. --sols : les sols et les ciels seulement, sans refaire les maillages."""
import hashlib, inspect, json, sys, time, types
from contextlib import nullcontext
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
import cv2, numpy as np
from PIL import Image
sys.path.insert(0, str(Path(__file__).resolve().parent))
import col_pays as J, col_motifs, col_semis
# les outils du Japon travaillent sur le pays du petit col
sys.modules.update({"japon_pays": J, "japon_motifs": col_motifs, "japon_semis": col_semis}); sys.modules.update({n: types.ModuleType(n) for n in ("japon_riz", "japon_the", "japon_lieux", "japon_moments")})
import col_nappe, col_sol; sys.modules.update({"japon_nappe": col_nappe, "japon_sol": col_sol})
import emballage, visibilite, japon_bati as B, japon_vert as V, col_bati as O, col_clos as CL, col_nappe as W, col_semis as S, col_sol as G, col_vert as F
from col_pays import liss, v3
from col_roules import ROULES, SUITE

visibilite.cases = lambda *a: None; T0 = time.time(); B.moyennes = lambda: J.garder("ouvrages", None, "col_motifs.py")["i"].mean(1)
def dire(*a): print(f"{time.time() - T0:6.1f} s", *a, flush=True)
SORTIE = J.ICI.parent / "dist" / "col-brut"; V.PLANCHES = SORTIE; HEURES = J.ICI.parent / "ambiances-col"


# ---- les images, gardées tant que leur dessin ne change pas
def _ecrire(nom, a, q=90, ou=SORTIE, **k): Image.fromarray(np.clip(np.round(np.asarray(a)), 0, 255).astype("u1")).save(ou / (nom + ".webp"), "WEBP", **(dict(quality=q, method=4, exact=True) | k))
def _source(*f): return "".join(inspect.getsource(g) for g in f)
def image(nom):
    import col_ciel as C, col_planche as D, japon_ciel as K, japon_planche
    soleil = repr(J.SOLEIL.round(5).tolist())
    dessin = {"ouvrages": (col_motifs.dessiner, ["col_motifs.py"]), "feuilles": (lambda: np.dstack([(p := D.planche() * 255), p[..., :1] * 0]), [_source(D.planche), "japon_planche.py"]), "touffes": (D.touffes, [_source(D.touffes)]), "ciel": (C.fond, [_source(C.fond), soleil]), "nuages": (lambda: np.concatenate([C._moitie(0), C._moitie(1)]), [_source(C._moitie, K.nuage), repr(C.NUAGES), soleil]),
              "foret": (K.forets, [_source(K.forets), soleil]), "grain": (G.grain, [_source(G.grain, K.grain)]), "pays": (None, [])}[nom]
    i = (pays() if nom == "pays" else J.garder(nom, lambda: dict(i=np.asarray(dessin[0]()).astype("u1" if nom == "ouvrages" else "f4")), *dessin[1])["i"]); note = J.GARDE / f"ecrite-{nom}.txt"; e = hashlib.md5(np.ascontiguousarray(i).tobytes()).hexdigest()
    if (SORTIE / (nom + ".webp")).exists() and note.exists() and note.read_text() == e: return None   # le fichier est déjà celui-là
    _ecrire(nom, i, {"feuilles": 94, "ciel": 94, "touffes": 92, "pays": 90}.get(nom, 90), **(dict(lossless=True) if nom == "grain" else {})); note.write_text(e); return nom
IMAGES = ["ouvrages", "nuages", "feuilles", "touffes", "foret", "grain", "ciel"]
def ciel_de(nom):
    """le ciel d'une autre heure : le dégradé, les nuages ; la nuit, les étoiles ; sous la neige, les touffes"""
    import col_ciel as C, col_heures as H; q = repr((H.CIELS[nom], H.NUIT, H.SAZ, H.LUNE)) + (hashlib.md5((SORTIE / "touffes.webp").read_bytes()).hexdigest() if nom == "neige" else ""); note = J.GARDE / f"ecrite-ciel-{nom}.txt"; e = hashlib.md5((q + _source(H.fond, H.fond_en, H.lune, H.nuit_entiere, H.teindre, H.nuages_de, H.etoiles, H.touffes_neige, H._lactee, C._moitie)).encode()).hexdigest()
    if (HEURES / f"{nom}-nuages.webp").exists() and note.exists() and note.read_text() == e: return None
    _ecrire(nom + "-ciel", H.fond(nom), 94, HEURES); N = np.concatenate([H.nuages_de(0, nom), H.nuages_de(1, nom)]) if nom == "nuit" else np.array(Image.open(SORTIE / "nuages.webp")).astype("f4"); T_ = H.teindre(N, nom); _ecrire(nom + "-nuages", H.nuit_entiere(None, T_) if nom == "nuit" else T_, 95 if nom == "nuit" else 88, HEURES, exact=True)
    if nom == "nuit": (HEURES / "nuit-etoiles.bin").write_bytes(H.etoiles(T_))
    if nom == "neige": _ecrire("neige-touffes", H.touffes_neige(np.array(Image.open(SORTIE / "touffes.webp"))), 90, HEURES)
    note.write_text(e); return nom


# ---- ce qui vaut pour tout le tour, calculé une fois
def semis():
    def f(): T = S.semer(); return dict(C=S.canopee(T), **T)
    r = J.garder("semis", f, "col_semis.py", "col_lieux.py", "col_pays.py"); return {k: v for k, v in r.items() if k != "C"}, r["C"]
def plantes(C):
    """les genêts, les fougères, le lierre"""
    s = V.Bouquets(); F.genets(s, C, F.ou_genets()); Q = F.ou_fougeres(); F.fougeres(s, C, Q[:, :3], Q[:, 3]); Q = F.ou_lierre(); F.bouquets(s, C, Q[:, :3], Q[:, 3], "lierre", "lierre", 7, .5, .9); return s
_FEUILLES = (F.arbres, F.modele, F.combien, F.genets, F.fougeres, F.bouquets, F.ou_genets, F.ou_fougeres, F.ou_lierre, F.pied); _BATI = ("col_bati.py", "col_semis.py", "col_lieux.py", "col_pays.py")
def ombres():
    """-> celles de l'après-midi, celles du couchant. Les troncs et les grosses branches comptent (Kiki, 29/12) : sans eux, l'ombre d'un arbre seul était une tache sur la route, loin de son pied"""
    def f():
        T, C = semis(); vert, _ = F.arbres(T, C, 0, J.N, troncs := B.Bati()); L = vert.L + vert.fins.L + vert.etages.L + plantes(C).L; P, r = (np.concatenate([l[i] for l in L]) for i in (0, 1)); k = lambda m: (P[:, 0] > G.PAYS[0] - m) & (P[:, 0] < G.PAYS[0] + 940 + m) & (P[:, 1] > G.PAYS[1] - 20 - m) & (P[:, 1] < G.PAYS[1] + 660 + m); dire("bouquets", len(P)); bois, pierre = B.Bati(), B.Bati(); O.murs(pierre, (-9e9, 9e9)); O.pont(pierre, sous := B.Bati()); O.lisses(bois, (-9e9, 9e9)); O.bornes(bois); O.pancartes(bois)
        bati = [(np.concatenate([p[o] for p, o in zip(q.P, q.O) if o.any()]), force, q is sous) for q, force in ((sous, 1.), (pierre, 1.), (bois, .66))] + [(np.concatenate(troncs.P), 1., False)]; q = k(20); M = G.ombres((*P[q].T, r[q] * .8), bati); dire("ombres de l'après-midi"); q = k(140)
        with J.couchant(): return {**M, **{"soir-" + n: m for n, m in G.ombres((*P[q].T, r[q] * .8), bati).items()}}
    M = J.garder("ombres", f, *_BATI, *J._textes(*_FEUILLES, G.ombres, G.porter, G.dentelle, G._plaques), repr((G.LONGS, G.PAYS, F.IMAGE, J.SOIR.round(5).tolist(), "les troncs aussi"))); return {n: M[n] for n in G.COUCHES}, {n: M["soir-" + n] for n in G.COUCHES}
_FOND = []
def fond():
    """le sol de tout le tour, peint, et ses ombres"""
    if not _FOND: M, MS = ombres(); e = hashlib.md5(b"".join(m.tobytes() for m in (*M.values(), *MS.values()))).hexdigest(); _FOND.append(G.Fond(J.garder("fond", lambda: G.peindre(G.Sol(), semis()[1], M, MS), "col_sol.py", "col_semis.py", "col_lieux.py", "col_pays.py", e), M, MS))
    return _FOND[0]
def pays(heure="jour"):
    """le pays au loin et, au milieu, le vrai dessin du col, réduit : d'un morceau de décor au suivant, le sol ne change plus"""
    L = G.pays_garde(heure).astype("f4"); D = np.ascontiguousarray(fond().I["pays"][..., G.TOUTES[heure]]); h, w = D.shape[:2]; (x0, y0, p), (X0, Y0), q = G.LOIN, G.PAYS[:2], G.PAS; i0, j0 = int(np.ceil((X0 - x0) / p)), int(np.ceil((Y0 - y0) / p)); m, n = int((X0 + w * q - x0) / p) - i0, int((Y0 + h * q - y0) / p) - j0; k = p / q
    M = np.array([[k, 0, (x0 + (i0 + .5) * p - X0) / q - .5], [0, k, (y0 + (j0 + .5) * p - Y0) / q - .5]]); V_ = cv2.warpAffine(cv2.GaussianBlur(D, (0, 0), k * .4), M, (m, n), flags=cv2.INTER_LINEAR | cv2.WARP_INVERSE_MAP, borderMode=cv2.BORDER_REPLICATE); a, b = np.arange(m), np.arange(n)[:, None]
    f = liss(0, 12, np.minimum(np.minimum(a, m - 1 - a), np.minimum(b, n - 1 - b)))[..., None]; L[j0:j0 + n, i0:i0 + m] = L[j0:j0 + n, i0:i0 + m] * (1 - f) + np.dstack([V_, V_[..., :1] * 0.]) * f; return np.clip(np.round(L), 0, 255).astype("u1")
def _touffes(u0): return F.touffes(G.Sol(), semis()[1], u0, fond())
def touffes():
    def f():
        with ProcessPoolExecutor(3) as E: L = list(E.map(_touffes, range(0, J.N, 100)))
        return {k: np.concatenate([l[k] for l in L]) for k in L[0]}
    return J.garder("touffes", f, "col_vert.py", "col_sol.py", "col_semis.py", "col_lieux.py", "col_pays.py", hashlib.md5(fond().M["tour"].tobytes()).hexdigest())


# ---- un morceau de décor
def sols(k):
    """ses sols, à toutes les heures"""
    im = G.Image(*ROULES[k]); nom = f"-{k}" if k else ""
    for h, f, q in (("jour", SORTIE / f"chemins{nom}.webp", 92), *((h, HEURES / f"{h}{nom}.webp", q) for h, q in (("clair", 88), ("soir", 90), ("neige", 88)))): Image.fromarray(im.composer(fond(), h)).save(f, "WEBP", quality=q, method=3, **(dict(exact=True, alpha_quality=80) if h == "clair" else {}))
    dire("sols", k)
def morceau(k):
    """ce qu'on voit quand on roule dans le morceau k -> ce qu'il pèse"""
    a, b = ROULES[k]; nom = f"-{k}" if k else ""; T, C = semis(); paquet = emballage.Paquet(); im = G.Image(a, b); compte = {}; sols(k)
    ici = J.cKDTree(J.bout(a - 10, b + 60, 3)); pres = lambda x, z: ici.query(np.stack([x, -z], 1))[0] < 12; proche = (a - 12, b + 70); en_m = lambda q: J.deplier(q, (a + b) / 2)
    pierre, bois, petits, blanc, troncs = (B.Bati() for _ in range(5)); O.murs(pierre, proche); O.pont(pierre, pierre, bool(((q := en_m(np.array(J.PONT_[:2]))) > a - 20).any() and (q < b + 120).any())); O.lisses(bois, proche); CL.clotures(bois, lambda x, y: ici.query((x, y))[0] < 230); O.bornes(petits, lambda x, y: ici.query((x, y))[0] < 14); images = O.pancartes(bois); au_sol = lambda x, y: fond().ombre(x, y, *J.place(x, y)); O.traits(blanc, lambda x, y: ici.query((x, y))[0] < 170, au_sol)
    D, B_ = F.finesses(T, ROULES); vert, compte["bouquets"] = F.arbres(T, C, a, b, troncs, (D[k], B_[k])); fl = plantes(C); loin = J.cKDTree(J.bout(a - 10, b + 130, 3)); fl.L = [tuple(v[q] for v in l) for l in fl.L if (q := loin.query(l[0][:, :2])[0] < 172).any()]
    for n, q, portee, p in (("pierre", pierre, 420., None), ("bois", bois, 420., pres), ("bornes", petits, 300., pres), ("traits", blanc, 200., None), ("troncs", troncs, 160., None)): B.eclairer = O.eclairer_blanc if n == "bornes" else O.eclairer; B.QUATRE = O.soleils_au_sol(au_sol) if n == "traits" else O.soleils; compte[n] = B.emballer(paquet, q, C, portee, p) if q.P else 0
    for coins, q in images: P = np.array(coins); paquet.panneau(np.c_[P[:, 0], P[:, 2], -P[:, 1]], [[0, 0], [1, 0], [1, 1], [0, 1]], [0, 1, 2, 0, 2, 3], np.array(q.transpose(Image.Transpose.FLIP_TOP_BOTTOM)))
    V.emballer(paquet, ((vert, np.inf), (vert.cimes, np.inf), (vert.fins, 240.), (fl, 170.))); L = W.bandes(im); X, U, E, I = W.ruban(im, L); route = X, I; paquet.maille("jsol", 1, {"position": W.jeu(*X.T), "uv": U, "aO": E[:, None]}, I); compte["route"] = len(I)
    X, I = W.pays(im, a, b, L); H_ = dict(CL.brouter(touffes())); q = np.c_[H_["x"], H_["y"]]; q_ = loin.query(q)[0] < 150; h = W.dessus(np.concatenate([route[0], X]), np.concatenate([route[1], I + len(route[0])]), q[q_]); H_["z"] = H_["z"].copy(); H_["z"][q_] = np.where(np.isnan(h), H_["z"][q_], h)   # l'herbe est posée sur le sol tel qu'il est dessiné, en triangles : 0,6 % des touffes flottaient, jusqu'à 60 cm (30/12)
    (P, U, E, t), I = W.etaler(im, X, I); paquet.maille("jsol", 1, {"position": W.jeu(*P.T), "uv": U, "aO": E[:, None]}, t); compte["pays"], compte["loin"] = len(t), len(I); paquet.maille("jloin", 3, *W.projeter(W.jeu(*X.T), I)); compte["herbe"] = F.herbe(paquet, H_, a, b)
    v = np.arange(-(-J.N // 8)) * 8 + 4.; v = np.abs(J.deplier(v, (a + b) / 2) - (a + b) / 2) < (b - a) / 2 + 20; vue = np.packbits(np.r_[v, np.zeros(-len(v) % 8, bool)], bitorder="little")   # d'où ce morceau se voit : les bouts de route où l'on y roule
    for m in paquet.mailles: m["vue"] = paquet.tableau(np.tile(vue, m["carreaux"]["n"] // 7))
    g = np.arange(577.); x, y = (q.ravel() for q in np.meshgrid(-76 + g, 386 - g)); h = J.sol(x, y); d, u, o = J.place(x, y); q = d < 11.9; h[q] = J.haut(x[q], y[q], u[q], o[q]); q = (d < 3.3) & (u > J.PONT_[0] - 3) & (u < J.PONT_[1] + 3); h[q] = J.alt(u[q]); h = np.clip(np.round((h + 3) / .004), 0, 65535).astype("<u2"); plus = {}
    if not k: p = np.array([[0, -900, 0], [1, -900, 0], [0, -900, 1]], "f4"); t = lambda q: paquet.tableau(np.asarray(q).ravel()); plus = dict(montagnes={"a": {"position": [t(p), 3], "teinte": [t(p * 0), 3]}, "i": t(np.arange(3, dtype="u4"))}, sommet=antenne(paquet), palette=[[.3, .5, .3]] * 27)
    n = paquet.ecrire(SORTIE / f"monde{nom}.gz", 1, **plus, relief=paquet.tableau(h)); dire("morceau", k, (a, b), n // 1024, "Ko", compte); return compte


def piste():
    """route.bin : la route du petit col, au bit près (les records et la résistance en dépendent) ; seule l'ombre des arbres sur le cycliste est celle de ce décor. Du guidon au casque, il est à l'ombre quand l'est, derrière lui, le point du sol que touche le même rayon de soleil"""
    A = np.frombuffer((J.ICI.parent / "niveau" / "route.bin").read_bytes(), "<f4").reshape(10, -1).copy(); u = np.arange(J.N); s = J.SOLEIL / J.SOLEIL[2]; q = J.pos(u, -A[6])
    v = np.mean([fond().ombre(*(p := q - s[:2] * z).T, *J.place(*p.T)) for z in (.5, .8, 1.1, 1.4, 1.7)], 0); A[7] = J.gaussian_filter1d(v, 1., mode="wrap")
    with J.couchant(): s = J.SOLEIL / J.SOLEIL[2]; v = np.mean([fond().ombre(*(p := q - s[:2] * z).T, *J.place(*p.T)) for z in (.5, .8, 1.1, 1.4, 1.7)], 0); (HEURES / "soir-ombre.bin").write_bytes(np.round(255 * np.clip(J.gaussian_filter1d(v, 1.2, mode="wrap"), 0, 1)).astype("u1").tobytes())
    (SORTIE / "route.bin").write_bytes(A.astype("<f4").tobytes()); dire(f"la route : le cycliste est à l'ombre sur {(A[7] > .5).mean():.0%} du tour"); return A
def ranger():
    """les morceaux, pour la page (fabriquer.py, suite.js) : à partir de quel mètre du tour, lequel ; le coin de leur relief ; la finesse de leur sol"""
    (SORTIE / "morceaux.json").write_text(json.dumps({"suite": SUITE, "fenetres": [[-76, -386]] * len(ROULES), "ani": 4}) + "\n", encoding="utf-8", newline="\n")
def antenne(paquet):
    """le sommet du puy de Dôme, celui du petit col (sommet.py), posé en haut du volcan"""
    import sommet
    I, N = sommet.dessin(); (a, b), (c, d) = sommet.LARGE, sommet.HAUT; e = .94; x, y = J.DOME; h = float(J.sol(np.array([x - 84.]), np.array([y]))[0]) + .5; P = np.array([(x - 82, h + v * e, -y + u * e) for u, v in ((a, c), (b, c), (b, d), (a, d))], "f4"); im = np.ascontiguousarray(np.concatenate([I[::-1], N[::-1]]))
    return {"a": paquet.attributs({"position": P, "uv": np.array([[0, 0], [1, 0], [1, 1], [0, 1]], "f4")}), "i": paquet.tableau(np.array([0, 1, 2, 0, 2, 3], "u2")), "image": paquet.tableau(im.ravel()), "w": im.shape[1], "h": im.shape[0]}


def principal():
    opt = {x[2:].split("=")[0]: x.split("=")[-1] for x in sys.argv[1:] if x.startswith("--")}; SORTIE.mkdir(parents=True, exist_ok=True); HEURES.mkdir(exist_ok=True); L = [int(k) for k in opt["morceaux"].split(",")] if opt.get("morceaux") else list(range(len(ROULES))); J.sol(np.zeros(1), np.zeros(1)); J.champs_(np.zeros(1), np.zeros(1)); semis(); O.signes(); dire("le pays, les arbres")
    with ProcessPoolExecutor(3) as E: [n and dire("image", n) for n in E.map(image, IMAGES)]; [n and dire("ciel", n) for n in E.map(ciel_de, ("nuit", "soir", "brume", "neige"))]   # seules celles dont le dessin a changé sont refaites
    ombres(); dire("les ombres"); fond(); dire("le sol"); image("pays") and dire("image pays"); [_ecrire("pays-" + h, pays(h), 88, HEURES) for h in ("soir", "neige")]; dire("le pays aux autres heures"); piste()
    if "sols" not in opt: touffes(); dire("l'herbe"); ranger()
    quoi = sols if "sols" in opt else morceau
    if len(L) == 1: quoi(L[0])
    else:
        with ProcessPoolExecutor(2) as E: list(E.map(quoi, L))
    dire("fini")


if __name__ == "__main__": sys.stdout.reconfigure(encoding="utf8"); principal()
