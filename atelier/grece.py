"""Fabrique niveau-grece/ : l'île grecque, du petit port au monastère, 4,1 km.   python atelier/grece.py [--essai : fichiers moins serrés, plus vite écrits] [0 2 : ces morceaux-là seulement]

    grece_trace.py     la route, le rivage, le relief          grece_lumiere.py   le soleil, les ombres, la clarté des murs blancs
    grece_nappe.py     la surface, en triangles                grece_ciel.py      le ciel, la roche, les dalles, les îles au loin
    grece_peinture.py  les couleurs du sol                     grece_terre.py     la terre vue de près : brins et cailloux
    grece_haltes.py    terrasses, fontaine, ruches, moulin     code/monde/grece.js  la mer, les matières
Le décor est en morceaux (grece_trace.FENETRES), échangés en roulant par code/monde/suite.js. Il faut numpy, scipy, opencv, Pillow, embreex. Rien n'y touche aux autres circuits."""
import grece_trace   # le premier : il pose la fenêtre du pays
import json, multiprocessing, sys, time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import cv2, numpy as np
from PIL import Image
from scipy import ndimage
import emballage, foret, grece_camera, grece_ciel, grece_formes, grece_lanternes, grece_lumiere, grece_motifs, grece_nappe, grece_ordre, grece_paquet, grece_peinture, grece_plantes, grece_terre, grece_village, motifs, niveau, planche, relief, trace
from grece_trace import FENETRES, bruit, demi, droite, paquets
from niveau import dire
from relief import lisse
cv2.setNumThreads(1)   # des fils d'OpenCV lancés avant un « fork » le bloqueraient (a_part)

ICI = Path(__file__).resolve().parent; JOUR, SOIR, NUIT = grece_lumiere.HEURE == "jour", grece_lumiere.SOIR, grece_lumiere.NUIT; SORTIE = niveau.SORTIE = ICI.parent / ("niveau-grece" + grece_lumiere.selon("", "-soir", "-nuit")); COTE, N = relief.COTE, 2048; PX = COTE / N
ROULES = [(0, 1985), (1985, 2690), (2690, 3440), (3440, 9999)]   # chaque morceau : le bout de l'axe qu'on y roule
LIEUX = [[0, "Le petit port"], [205, "La route de la falaise"], [590, "Le premier lacet"], [700, "La côte rouge"], [860, "Les figuiers de barbarie"], [1085, "Le troisième lacet"], [1265, "La ruelle des moulins"], [1420, "Les moulins"], [1545, "La place du couchant"], [1640, "Les maisons blanches"], [1755, "La place de l'église"], [1850, "Les coupoles bleues"], [2090, "Le balcon"], [2420, "Le bord du volcan"], [2660, "Les vignes"], [2850, "Le vieux chemin"], [3010, "La chapelle du cap"], [3140, "La dernière montée"], [3560, "Les cyprès"], [3890, "Le grand virage"], [4010, "Le monastère"]]
SOURCES = ("grece_trace.py", "grece_hauteurs.npy", "trace.py", "relief.py")
ecrire = lambda nom, a, q=92: (Image.fromarray(np.clip(np.round(a), 0, 255).astype("u1")).save(SORTIE / (nom + ".webp"), "WEBP", quality=q or 100, lossless=not q, method=6), dire(nom, (SORTIE / (nom + ".webp")).stat().st_size // 1024, "Ko"))[1]


def nappes(R, k): return niveau.garder(f"grece-nappe{k}", SOURCES + ("grece_nappe.py", "maillage.py"), lambda: grece_nappe.surface(R, *ROULES[k], [nappes(R, k + 1)[i] for i in (0, 3, 2)] if k + 1 < len(ROULES) else None))   # une par morceau : serrée près de ce qu'on y roule, large au loin ; devant son passage, elle reprend celle du suivant
def nappe(R, k): return nappes(R, k)[:3]


def sol_entier(R):
    """le sol de tout le pays pour la lumière : chaque bout pris dans la nappe la plus serrée à cet endroit"""
    def f():
        L = []
        for k in range(len(ROULES)):
            P, h, T = nappe(R, k); c = P[T].mean(1); u = R.voie.place(*c.T)[1]; a, b = ROULES[k]; L.append(np.c_[P[:, 0], h, P[:, 1]][T][(u >= a) & (u < b)])
        return np.concatenate(L).astype("f4")
    return niveau.garder("grece-sol", SOURCES + ("grece_nappe.py", "maillage.py", "grece.py"), f)


def piste(R, scene):
    """route.bin, comme pour les autres circuits ; la place à gauche et à droite du cycliste est contrôlée partout"""
    X, Z, _ = R.chemin; W = lambda a: (a + np.pi) % (2 * np.pi) - np.pi; s, p = (lambda v: np.roll(v, -1)), (lambda v: np.roll(v, 1)); j = R.saut; Y = R.hauteur(X, Z); Y = np.r_[trace.flouter(Y[:j], 1.6), trace.flouter(Y[j:], 1.6)]; H = np.arctan2(s(X) - p(X), p(Z) - s(Z))
    H[[j - 1, j]] = H[[j - 2, j + 1]]; C = W(s(H) - H); H = H[0] + np.r_[0, np.cumsum(C[:-1])]; C[j - 2:j + 2] = 0; pente = (s(Y) - p(Y)) / 2; pente[[j - 1, j]] = 0
    def marges(): n = droite(np.c_[X, Z], True); d = np.arange(0, 7, .05); return [np.r_[np.array([paquets(R.roule, X + n[:, 0] * k * c, Z + n[:, 1] * k * c) < 0 for k in d]), np.zeros((1, len(X)), bool)].argmin(0) * .05 for c in (-1, 1)]
    G = niveau.garder("grece-marges", SOURCES, marges); G = [np.where(np.abs(np.arange(len(X)) - j) < 3, np.maximum(g, 2.5), g) for g in G]; dire("au plus étroit : à gauche %.2f m (mètre %d), à droite %.2f m (mètre %d)" % (G[0].min(), G[0].argmin(), G[1].min(), G[1].argmin())); assert G[0].min() >= 2.4 and G[1].min() >= .95, "la route est trop étroite"
    P = np.c_[X, Y + 1.1, Z]; ombre = 1 - scene.soleil(P, np.broadcast_to([0, 1., 0], P.shape), 8, .05); om = trace.flouter(ombre, 1.) * .67; om = om if not NUIT else trace.flouter(np.clip(scene.feux(P, 0 * P, boule=True)[:, 0] * 2.2, 0, 1), 1.2) - .3 * trace.flouter(ombre, 1.);   # la nuit : ce que les lanternes donnent au cycliste, ou, au-dessous de zéro, l'ombre de la lune
    t = np.arange(len(X)) / len(X) * 2 * np.pi; ligne = .03 + .05 * np.sin(9 * t + 1.3 * np.sin(4 * t))
    (SORTIE / "route.bin").write_bytes(np.concatenate([X, Z, Y, H, pente, trace.flouter(C, 1, True), ligne, om, *G]).astype("<f4").tobytes()); return Y


def normales(P, T):
    """la normale adoucie de chaque sommet d'une nappe"""
    n = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); M = np.zeros_like(P); [np.add.at(M, T[:, i], n) for i in range(3)]; return M / np.maximum(np.linalg.norm(M, axis=1, keepdims=True), 1e-9)


def peindre(R, scene, x0, z0, pas, n, m, falaise, fenetre=True, bati=None, jardin=None):
    """une image du sol, n lignes, m colonnes. fenetre : ce que la couleur des triangles sera multipliée ; sinon, la couleur elle-même (pays.webp) -> l'image, et ce qu'est le sol, de 0 à 1 : 0 l'herbe dorée, un demi la terre nue, 1 la roche.
    Le bord de la falaise est net, à un demi-mètre près, quels que soient les triangles. jardin : une ombre douce au pied de chaque plante"""
    X, Z = np.meshgrid(x0 + (np.arange(m) + .5) * pas, z0 + (np.arange(n) + .5) * pas); x, z = X.ravel(), Z.ravel(); h, f = R.hauteur(x, z, True)[:2]; H = h.reshape(X.shape); gz, gx = np.gradient(ndimage.gaussian_filter(H, .8), pas); raide = np.hypot(gx, gz).ravel(); gz3, gx3 = np.gradient(ndimage.gaussian_filter(H, 2.6 / pas), pas); raide = np.minimum(raide, 1.3 * np.hypot(gx3, gz3).ravel())
    with ThreadPoolExecutor(4) as E: herbe = np.concatenate(list(E.map(lambda i: grece_peinture.garrigue(R, x[i:i + 60000], z[i:i + 60000], f[i:i + 60000]), range(0, len(x), 60000)))); muret = grece_peinture.entiers(np.concatenate(list(E.map(lambda i: grece_peinture.terrasses(R, x[i:i + 60000], z[i:i + 60000], h[i:i + 60000], raide[i:i + 60000])[0], range(0, len(x), 60000)))).reshape(n, m), f.reshape(n, m), pas).ravel(); C = np.concatenate(list(E.map(lambda i: grece_peinture.couleurs(R, x[i:i + 60000], z[i:i + 60000], h[i:i + 60000], raide[i:i + 60000], falaise, bati, herbe[i:i + 60000], muret[i:i + 60000]), range(0, len(x), 60000)))); C = grece_peinture.buissonner(R, C.reshape(n, m, 3), x0, z0, pas).reshape(-1, 3)
    tour = grece_nappe.pave(R, x, z, f); roule = (f < 0) | tour; S = grece_nappe.sorte(R, x[roule], z[roule]); S[tour[roule]] = grece_nappe.RUELLE; g = np.concatenate([grece_peinture.nuance(R, x[roule][i:i + 60000], z[roule][i:i + 60000], S[i:i + 60000]) for i in range(0, roule.sum(), 60000)])[:, None]; bord = lisse(1.1, 0, f)[:, None]; C = C * (1 - bord) + grece_peinture.SOL * bord   # tout contre la route, la terre : le bord reste net
    A = np.stack([grece_peinture.ROULE[k] for k in range(1, 5)]); C[roule] = grece_peinture.SOL * g if fenetre else A[S - 1] * g
    r = scene.socle.S.run(np.c_[x, np.full(len(x), 900.), z].astype("f4"), np.broadcast_to(np.array([0, -1, 0], "f4"), (len(x), 3)), output=1); y = np.where(r["primID"] < 0, h, 900. - r["tfar"]); muret = (r["primID"] >= scene.sol) & (y - h > .12) & (y - h < 2.6); y = np.where(muret | (np.abs(y - h) > 2.2), h, y)   # posé sur les triangles, pas dedans
    N3 = np.stack([-gx, np.ones_like(gx), -gz], -1).reshape(-1, 3); N3 /= np.linalg.norm(N3, axis=1, keepdims=True); L = grece_lumiere.ton(scene.clarte(np.c_[x, y, z] + N3 * (.06 + .10 * pas), N3, 20, 12 if fenetre else 5, flou=pas * 1.25)[0]).astype("f4"); m3 = muret.reshape(n, m); L = L.reshape(n, m, 3); q = cv2.erode(np.where(m3[..., None], 9., L).astype("f4"), np.ones((3, 3), "u1")); L = np.where(m3[..., None] & (q < 8), q, L).reshape(-1, 3)   # sous un muret : la lumière de son pied, du côté de l'ombre
    I = (C * L).reshape(n, m, 3)
    if not fenetre: return I, None
    r = np.concatenate([grece_peinture.roche(R, x[i:i + 60000], z[i:i + 60000], raide[i:i + 60000], f[i:i + 60000]) for i in range(0, len(x), 60000)]); a = .5 + .5 * r - .5 * herbe * (1 - r); a[f < 0] = .5; return I if jardin is None else jardin.pieds(I, x0, z0, pas), a.reshape(X.shape)


def degager(R, scene, Y):
    """rien dans le couloir où passent le cycliste et la caméra : ni mur, ni feuille ; des rayons le suivent d'un bout à l'autre"""
    X, Z, H = R.chemin; P = np.c_[X, Y, Z][:R.arrivee + 26]; D = np.diff(P, axis=0); P = P[:-1]; l = np.linalg.norm(D, axis=1); w = np.c_[-D[:, 2], np.zeros(len(D)), D[:, 0]] / l[:, None]; mal = {}
    for c in (-1., -.5, 0., .5, 1.):
        for e in (.5, 1.1, 1.8, 2.6, 3.4):
            for s in np.flatnonzero(scene.S.run((P + w * c + [0, e, 0]).astype("f4"), (D / l[:, None]).astype("f4"), query="DISTANCE") < l + .05): mal.setdefault(int(s) // 10 * 10, (round(c, 1), e))
    assert not mal, f"quelque chose barre la route : {mal}"


def assembler(R, scene, v, I, k, essai):
    """le paquet du morceau k"""
    x0, z0 = FENETRES[k]; paquet = grece_paquet.Paquet(R, k); P, h, T = nappe(R, k); grece_paquet.sol(R, paquet, scene, P, h, T, x0, z0); L = [b for b in v.L if b.vus[k]]; paquet.yeux, paquet.scene = scene.yeux[k], scene; paquet.passages = np.abs(R.voie.place(paquet.yeux[:, 0], paquet.yeux[:, 2], 99.)[1][:, None] - [r[0] for r in ROULES[1:]]).min(1) < 26; grece_formes.emballer(paquet, L, I, v.glisse); v.jardin.emballer(paquet, k); JOUR or grece_lanternes.emballer(paquet, v); dire(f"morceau {k} :", len(L), "maisons et murets sur", len(v.L)); route = np.frombuffer((SORTIE / "route.bin").read_bytes(), "<f4").reshape(10, -1)[:4]; u = R.voie.place(*R.chemin[:2])[1]; a, b = ROULES[k]; paquet.regards(scene, route, (u >= a - 24) & (u <= b + 24)); plus = {}; bout = f"-{k}" if k else ""
    if not k:
        p, c, q, i = grece_ciel.iles(); t = paquet.tableau; vide = {"a": {"position": [t(np.zeros(9, "f4")), 3], "uv": [t(np.zeros(6, "f4")), 2]}, "i": t(np.zeros(3, "u2")), "image": t(np.zeros(16, "u1")), "w": 2, "h": 2}
        plus = dict(montagnes={"a": {"position": [t(p.ravel()), 3], "teinte": [t(c.ravel()), 3], "aCouche": [t(q.ravel()), 4]}, "i": t(i.ravel())}, sommet=vide, palette=np.round(grece_plantes.PALETTE, 6).tolist())
    g = np.arange(COTE + 1.); X, Z = np.meshgrid(x0 + g, z0 + g); G = np.round((np.maximum(R.hauteur(X, Z), -2.9) + 3) / .004); G = np.minimum(G, 65535); n = paquet.ecrire(SORTIE / f"monde{bout}.gz", 1 if essai else 9, **plus, relief=paquet.tableau(G.astype("<u2").ravel())); dire(f"monde{bout}.gz", n // 1024, "Ko", paquet.compte)


def eclairer(R, scene, v):
    """clarte.webp : la lumière de tout ce qui est blanc ; les petites pièces et les dessins gardent la leur"""
    X, Z, Y, H = np.frombuffer((SORTIE / "route.bin").read_bytes(), "<f4").reshape(10, -1)[:4]
    def yeux(k, pas, places):   # la caméra, le long du morceau k, un peu à gauche, un peu à droite ; et autour du départ et de l'arrivée : le menu, le film de fin
        s = np.arange(0, R.arrivee + 8, pas); u = R.voie.place(X[s], Z[s])[1]; s = s[(u > ROULES[k][0] - 30) & (u < ROULES[k][1] + 30)]; a = np.arange(8) * np.pi / 4; tour = lambda s, r, h: np.c_[X[s] + r * np.cos(a), np.full(8, Y[s] + h), Z[s] + r * np.sin(a)]
        return np.concatenate([np.c_[X[s] - np.sin(H[s]) * r + np.cos(H[s]) * c, Y[s] + h, Z[s] + np.cos(H[s]) * r + np.sin(H[s]) * c] for r, c, h in places] + ([tour(12, 14, 6)] if not k else []) + ([tour(R.arrivee - 6, 16, 8), tour(R.arrivee - 6, 30, 22)] if k == 3 else []))
    dist = lambda x, z: R.arbre.query(np.c_[x, z])[0]; m = range(len(FENETRES)); p = grece_formes.regarder(v.L, scene, [yeux(k, 9, ((5.5, 0, 2.3), (6.5, -1.4, 3.5), (6.5, 1.4, 3.5))) for k in m], [yeux(k, 3, ((4.6, 0, 1.9), (7.4, -1.5, 3.7), (7.4, 1.5, 3.7), (6, 0, 2.8))) for k in m], dist)
    qui, n = grece_formes.proprietaires(v.L); u = R.voie.place(X, Z)[1][:R.arrivee + 26]; q = grece_formes.garder_vus(v.L, grece_camera.Camera((X, Z, Y, H)).murs(scene, qui, n, n + len(v.L), [(np.flatnonzero(u >= a - 30)[0] - 8 * (k == 0), np.flatnonzero(u <= b + 30)[-1]) for k, (a, b) in enumerate(ROULES)], R.arrivee + 26), n); dire(q, "murs de plus, que la caméra voit")
    scene.yeux = [yeux(k, 5, ((4.6, 0, 1.6), (6.5, -2.5, 2.4), (6.5, 2.5, 2.4), (7.4, 0, 4.2))) for k in m]; dire(f"{p:.0%} des faces se voient"); I, note = grece_formes.cuire(v.L, scene, dist); dire("la lumière des murs", note); grece_formes.eclairer(v.L, scene); dire("la lumière des petites pièces et des plantes ;", v.jardin.enfermees, "plantes ôtées d'une maison,", v.jardin.ecartees + v.jardin.serrees, "cartes écartées d'un mur,", "{} gardent un biais plus petit, {} à cheval sur un mur ôtées, {} écartées pour ne plus le traverser,".format(*v.jardin.recollees), v.jardin.sur_pente, "sur un talus ;", "{} avancées pour garder leur rang, {} de trop ; {} branches tournées pour cacher leur bout, {} se voient encore".format(*v.jardin.rang, *v.jardin.bouts))
    q = I * .75 * 255; g = q[..., 1:2]; Image.fromarray(np.clip(np.round(g) + np.round((q - g) / 2) * 2, 0, 255).astype("u1")).save(SORTIE / "clarte.webp", "WEBP", lossless=True, quality=100, method=6)   # sans perte, la teinte arrondie de deux en deux : comprimée, la couleur du mur d'à côté débordait sur le bord de chaque mur (jusqu'à 33 niveaux sur 255)
    dire("clarte", (SORTIE / "clarte.webp").stat().st_size // 1024, "Ko"); return I


def images(R, scene, v, seuls, essai):
    """les images peintes : chaque fenêtre, l'île entière, le bord de l'eau (à qualité 90, le pavé prenait des taches roses et vertes)"""
    fal = grece_ciel.falaise(); JOUR and ecrire("falaise", fal, 90); bati = grece_village.emprise(v, relief.GX, relief.GZ, relief.GL, relief.GH)
    for k in seuls: x0, z0 = FENETRES[k]; I, roche = peindre(R, scene, x0, z0, PX, N, N, fal, bati=bati, jardin=v.jardin); nom = "chemins" + (f"-{k}" if k else "") + ".webp"; Image.fromarray(np.dstack([np.clip(np.round(I / grece_peinture.SOL * 128), 0, 255), np.round(roche * 42.5) * 6]).astype("u1")).save(SORTIE / nom, "WEBP", quality=98, method=0 if essai else 5, exact=True); dire(nom, (SORTIE / nom).stat().st_size // 1024, "Ko")
    I, _ = peindre(R, scene, relief.GX, relief.GZ, 2., relief.GH // 2, relief.GL // 2, fal, False, bati); ecrire("pays", I * 255, 90); JOUR and ecrire("rive", grece_peinture.rive(R) * 255, 95)


def fixes():
    """ce qui ne dépend pas du terrain ; le soir et la nuit, le ciel et les nuages seulement : fabriquer.py prend le reste dans niveau-grece/ (« base »)"""
    exacte = lambda nom, a: Image.fromarray(a).save(SORTIE / (nom + ".webp"), "WEBP", lossless=True, quality=100, method=6, exact=True)   # sans perte : des dessins en aplats, plus nets, et plus légers aussi (comprimés, les lames d'un volet bavaient l'une sur l'autre)
    ecrire("ciel", grece_ciel.ciel(), 0); exacte("nuages", grece_ciel.nuages())
    if not JOUR: return
    exacte("feuilles", planche.image(grece_plantes.dessiner())); exacte("touffes", grece_plantes.touffes()); exacte("facades", motifs.image(grece_motifs.planche()))
    ecrire("rides", grece_ciel.rides(), 92); [ecrire(nom, np.dstack([d, d[..., :1] * 0 + 128]), 93) for nom, d in (("dalles", grece_ciel.dalles()), ("quai", grece_ciel.quai()))]; ecrire("grain", grece_terre.grain(), 92)


def a_part(f, *a):
    """le même travail, dans un autre processus : les morceaux se font en même temps"""
    sys.stdout.flush(); p = multiprocessing.get_context("fork").Process(target=f, args=a); p.start(); return p


def principal():
    SORTIE.mkdir(exist_ok=True); essai = "--essai" in sys.argv; seuls = [int(a) for a in sys.argv[1:] if a.isdigit()] or list(range(len(FENETRES))); quoi = {a[2:] for a in sys.argv[1:] if a.startswith("--")} - {"essai", "soir", "nuit"}
    R = grece_trace.Lieu(); dire("le lieu"); v = grece_village.batir(R); dire("bâti :", len(v.L), "maisons et murets,", len(v.plantes), "plantes"); T = sol_entier(R); B, C = grece_formes.triangles(v.L); F = np.r_[v.jardin.ombres(), grece_formes.ecrans(v.L)]; scene = grece_lumiere.Scene(np.r_[T, B, F], np.r_[np.full((len(T), 3), .62), C, np.tile([[.36, .46, .28]], (len(F), 1))]); scene.socle, scene.sol = grece_lumiere.Scene(np.r_[T, B], np.full((len(T) + len(B), 3), .5)), len(T); dire("la scène,", len(T), "triangles de sol,", len(B), "de murs ;", *v.lanternes, "lanternes : aux piliers, au portail, près des portes"); JOUR or scene.allumer([q for q in v.lampes if NUIT or not q.get("nuit")]); Y = piste(R, scene); degager(R, scene, Y); v.jardin.eclairer(scene); v.jardin.rang = grece_ordre.ordonner(v.jardin)   # avant de peindre le sol : l'ombre au pied d'une plante s'en va avec elle
    L = []
    if not quoi or "fixes" in quoi: L.append(a_part(fixes))
    if not quoi or "images" in quoi: L.append(a_part(images, R, scene, v, seuls, essai))
    if not quoi or "monde" in quoi: I = eclairer(R, scene, v); v.glisse = grece_formes.glisser(v.L); dire(grece_formes.ranger(v.L, v.glisse)); L += [a_part(assembler, R, scene, v, I, k, essai) for k in seuls]
    [p.join() for p in L]; assert not any(p.exitcode for p in L), "un des morceaux n'est pas fini"
    X, Z = R.chemin[:2]; e = niveau.empreinte(X, Z, Y); m = len(Y); d = int(round(np.maximum(np.diff(Y[:R.arrivee]), 0).sum())); u = R.voie.place(X, Z)[1]; morceaux = dict(suite=[[0, 0], *([int(np.flatnonzero(u >= ROULES[k][0])[0]), k] for k in range(1, len(FENETRES))), [R.saut, 0]], fenetres=FENETRES, soir=SOIR, nuit=NUIT)
    (SORTIE / "circuit.json").write_text(json.dumps(dict(id="grece", nom="L'île grecque", m=R.arrivee, d=d, elan=.5, arrivee=R.arrivee, demi=round(float(demi(R.portail)), 2), cle=f"velo_grece_{m}m_{e}", altitude=2, allure=3.6, heures=[["grece", "Après-midi"], ["grece-soir", "Couchant"], ["grece-nuit", "Nuit étoilée"]], adversaires=True, note="Du petit port au monastère, dans un seul sens. Carte © les contributeurs d'OpenStreetMap, hauteurs Terrain Tiles.", modules=["monde/grece"], **({} if JOUR else dict(base="niveau-grece")), lieux=LIEUX + [[R.saut, LIEUX[0][1]]], x0=FENETRES[0][0], z0=FENETRES[0][1], n=COTE + 1, morceaux=morceaux), ensure_ascii=False, indent=1), encoding="utf-8", newline="\n"); dire("balade", R.arrivee, "m ; +", d, "m ; empreinte", e, morceaux["suite"])


if __name__ == "__main__": principal()
