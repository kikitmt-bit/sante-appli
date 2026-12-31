"""Fabrique niveau-voie-verte/ : la voie verte, du club de l'aviron de Vichy au parc de Saint-Yorre, 7,4 km.   python atelier/voie_verte.py [--essai : fichier moins serré, plus vite écrit] [2 : n'emballe que le morceau 2, pour un essai ; les autres restent ceux d'avant]

    voie_trace.py     le lieu : chemin, cour, rive, talus     voie_plantes.py    ce qui pousse, et où ; voie_vert.py : comment c'est dessiné
    voie_ouvrages.py  grilles, quai, ponton, escalier         club.py            le club et le chalet
    voie_peinture.py  la surface du sol et sa lumière         voie_dessins.py    les plantes, dessinées une par une
    voie_horizon.py   la vue au loin, depuis la prairie       viaduc.py          le viaduc d'Abrest, le petit pont, la passerelle
    voie_sud.py       après 4 km : les places, le sol        voie_lieux.py      après 4 km : ce qui est bâti
Le décor est en morceaux (voie_trace.FENETRES) : chacun un paquet complet, fait par son propre programme ; code/monde/suite.js les remplace pendant qu'on roule. Près d'un changement, les deux montrent exactement la même chose :
le sol, les maisons et les plantes sont faits une seule fois pour tout le pays, puis partagés selon la distance.
Le reste (surface en triangles, lumière du sol, mise en paquet, ce qui se voit) est fait par les mêmes fichiers que le petit col, qui n'est jamais touché. Le ciel, le grain et les touffes sont les siens."""
import voie_trace   # le premier : il pose la fenêtre du pays
import ast, hashlib, inspect, json, os, shutil, sys
from concurrent.futures import ProcessPoolExecutor
from functools import lru_cache
from pathlib import Path
import numpy as np
from PIL import Image
import batiment, club, emballage, foret, motifs, niveau, planche, relief, trace, visibilite, voie_horizon, voie_nappe, voie_ouvrages, voie_peinture, voie_plantes, voie_lieux, voie_sud, voie_vert, viaduc
from niveau import dire
from relief import lisse
from voie_trace import paquets

ICI = Path(__file__).resolve().parent; SORTIE = niveau.SORTIE = ICI.parent / "niveau-voie-verte"; BRUT = ICI.parent / "dist/voie-verte-brut"   # les fichiers entiers ; ensuite, toujours : python outils/alleger.py voie-verte
SABLE, HERBE, ACCOTEMENT, BERGE, EAU, GALETS = (np.array(c, float) for c in ((196, 187, 177), (152, 162, 111), (143, 151, 104), (104, 118, 84), (98, 134, 142), (222, 216, 204)))
CHEMIN = 51   # le quatrième nombre d'un coin du sol : 85 pour l'herbe ; 51 : ce triangle porte sa couleur, il ne la lit pas dans l'image du sol (code/monde/pousse.js)
BRUME = 1000   # mesuré : à 800 m, il manquait des arbres dans la lisière du fond ; à 1 000, 21 points de l'image changent au pire
LIEUX = [[0, "Le club de l'aviron"], [68, "La terrasse"], [104, "Le talus"], [205, "Le bois de la rive"], [300, "Les prés"], [430, "La grande haie"], [655, "Le petit sentier"], [880, "Le bois de la presqu'île"], [1110, "Le grand virage"], [1205, "La grande prairie"], [1440, "La ligne droite"], [1625, "Le bord de l'Allier"], [1870, "Le jardin"], [2060, "Le petit parc"], [2190, "La petite route"], [2385, "Les grands sapins"], [2655, "Le grand pré"], [2990, "Le coteau"], [3145, "Le bois du coteau"], [3225, "Le viaduc d'Abrest"], [3335, "Le vieux talus"], [3560, "La passerelle"], [3625, "Le bois d'Abrest"], [4140, "L'ail des ours"], [4395, "Le grand platane"], [4500, "La passerelle de bois"], [4535, "Le bois frais"], [4890, "Au bord de l'eau"], [5182, "Les fougères"], [5634, "Les genêts"], [5748, "Le belvédère"], [5815, "Le bois du saule"], [6255, "La placette"], [6330, "L'avenue des Sources"], [6392, "La petite côte"], [6597, "Le pré aux deux maisons"], [6687, "Les grands troncs"], [6785, "Le parc"], [7050, "L'allée de platanes"], [7375, "Le portail"]]   # le long du chemin, depuis le départ


PLANCHERS = [(4526, 4542, 2.5, 2.5), (5768.5, 5817.5, 5.6, 2.95)]   # la passerelle de bois, le belvédère : du mètre au mètre de l'axe, jusqu'où à gauche, à droite
def peindre(R, paquet, peint, nappe):
    P, h, T = nappe; c = P[T].mean(1); f, w = paquets(R.roule, *c.T), R.eau(*c.T); S = np.c_[P[:, 0], h, P[:, 1]]; eau = w < 0; route = (f < 0) & ~eau; fp, wp = paquets(R.roule, *P.T), R.eau(*P.T)
    n = np.cross(S[T[:, 1]] - S[T[:, 0]], S[T[:, 2]] - S[T[:, 0]])[:, 1]; T = np.where((n > 0)[:, None], T[:, ::-1], T); C = np.where(eau[:, None, None], EAU, SABLE) * np.ones((1, 3, 1)); plat = route | eau
    x0, z0, c0 = relief.X0, relief.Z0, relief.COTE; D = ((P[:, 0] > x0) & (P[:, 0] < x0 + c0) & (P[:, 1] > z0) & (P[:, 1] < z0 + c0))[T].all(1); q = emballage.octets
    F = R.bords_eau[1]; b, u, _, cote = F.place(*P.T)[:4]; rive = np.c_[-voie_trace.droite(F.P[:, :2])[np.round(u).astype(int)], np.maximum(b * cote, 0), 11.5 + 2.2 * np.sin(u * .11) + 1.8 * np.sin(u * .26 + 1)]; paquet.maille("eau", 1, {"position": S, "aRive": rive, "aBord": np.maximum(-wp, 0)[:, None]}, T[eau])   # l'eau, à part : eau.js
    k = np.flatnonzero(route); q_ = P[T[k]]; m_ = np.broadcast_to(q_.mean(1, keepdims=True), q_.shape); C[k] *= np.concatenate([voie_peinture.ton_chemin(R, *a.reshape(-1, 2).T, *b.reshape(-1, 2).T) for a, b in zip(np.array_split(q_, 40), np.array_split(m_, 40))]).reshape(-1, 3, 3) / 128 * voie_vert.milieu(R, q_)   # la couleur du chemin, coin par coin
    def dur(k, ton=1.): t, c = T[k], C[k] * ton; A = {"position": S[t.ravel()], "aSoleil": q(np.c_[np.minimum(c.reshape(-1, 3), 255), np.full(len(t) * 3, CHEMIN)])}; m = np.c_[np.round(A["position"] * 1000), A["aSoleil"]].astype(np.int64); _, u, v = np.unique(m, axis=0, return_index=True, return_inverse=True); return {k: a[u] for k, a in A.items()}, v.ravel()
    t = lisse(0, .9, fp)[:, None]; e = lisse(1.6, .5, wp)[:, None]; vert = (ACCOTEMENT * (1 - t) + HERBE * t) * (1 - e) + BERGE * e; galets = R.en_ile(*P.T) & (wp > -.05); vert[galets] = GALETS; paquet.maille("sol", 1, *dur(route & D)); sol = {"position": S, "aSoleil": q(np.c_[vert, np.full(len(S), 85)])}
    e1, e2 = S[T[:, 1]] - S[T[:, 0]], S[T[:, 2]] - S[T[:, 0]]; v = np.cross(e1, e2); raide = np.hypot(v[:, 0], v[:, 2]) > .2 * np.abs(v[:, 1]); _, car = np.unique(np.floor(c / 32).astype(int) @ [4096, 1], return_inverse=True); bosse = (np.bincount(car, raide) > 0)[car]   # une crête se lisse là où le sol en a : dans un carreau tout plat, rien ne se découpe
    paquet.maille("sol", 1, sol, T[~plat & D & bosse], crete="lisseCretes"); paquet.maille("sol", 1, sol, T[~plat & D & ~bosse])
    ton = np.clip(peint.ton_loin(P[:, 0], P[:, 1]), 0, 2); sol = {"position": S, "aSoleil": q(np.c_[vert * ton, np.full(len(S), 85)])}; paquet.maille("loin", 3, sol, T[~plat & ~D & bosse], crete="lisseCretesLoin"); paquet.maille("loin", 3, sol, T[~plat & ~D & ~bosse]); paquet.maille("loin", 1, *dur(route & ~D, .72))
    pris = trace.cKDTree(np.c_[R.chemin[0], R.chemin[1]]); I, J, U, Q = [], [], [], []
    for masque, champ in ((route, fp), (eau, wp)):   # les bords lissés : une arête qui n'a cette matière que d'un côté
        t = T[masque & D]; col = C[masque & D]; a = np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]); o = np.concatenate([t[:, 2], t[:, 0], t[:, 1]]); s = np.sort(a, 1); _, u, m = np.unique(s[:, 0].astype(np.int64) * len(P) + s[:, 1], return_index=True, return_counts=True); u = u[m == 1]; a, o, cc = a[u], o[u], np.concatenate([col[:, [0, 1]], col[:, [1, 2]], col[:, [2, 0]]])[u]
        g = pris.query(P[a].mean(1))[0] < 142
        g &= np.abs(champ[a]).max(1) < .08
        q = R.voie.place(*P[a].mean(1).T)[1]; g &= ~np.any([(q > b) & (q < e) for b, e, *_ in PLANCHERS], 0)   # sous un plancher de bois, le bord du chemin ne se dessine pas : de loin, il passerait au travers
        a, o, cc = a[g], o[g], cc[g]; p, r, k = S[a[:, 0]], S[a[:, 1]], S[o]; d = (r - p) / np.linalg.norm(r - p, axis=1, keepdims=True); v = k - p; v = d * (v * d).sum(1)[:, None] - v; I.append(p); J.append(r); U.append(v / np.linalg.norm(v, axis=1, keepdims=True)); Q.append(np.concatenate([cc, np.full((len(cc), 2, 1), CHEMIN if masque is route else 85)], 2))
    paquet.maille("lisseRoute", 20, *emballage.liseres(*(np.concatenate(v) for v in (I, J, U, Q))), portee=140); return dict(chemin=int(route.sum()), eau=int(eau.sum()), herbe=int((~plat & D).sum()), loin=int((~D).sum()))


def marges(R):
    """la place libre à gauche et à droite du cycliste, mètre par mètre : au pas de 5 cm, une bonne minute"""
    X, Z, _ = R.chemin; n = voie_trace.droite(np.c_[X, Z], True); d = np.arange(0, 7, .05); return [np.r_[np.array([paquets(R.roule, X + n[:, 0] * k * c, Z + n[:, 1] * k * c) < 0 for k in d]), np.zeros((1, len(X)), bool)].argmin(0) * .05 for c in (-1, 1)]


def piste(R, peint, M):
    """route.bin, comme pour le petit col ; la place à gauche et à droite du cycliste est contrôlée partout : 2,3 m et 0,9 m au moins"""
    X, Z, _ = R.chemin; W = lambda a: (a + np.pi) % (2 * np.pi) - np.pi; s, p = (lambda v: np.roll(v, -1)), (lambda v: np.roll(v, 1)); j = R.saut; Y = R.hauteur(X, Z); Y = np.r_[trace.flouter(Y[:j], 1.6), trace.flouter(Y[j:], 1.6)]; H = np.arctan2(s(X) - p(X), p(Z) - s(Z))
    H[[j - 1, j]] = H[[j - 2, j + 1]]; C = W(s(H) - H); H = H[0] + np.r_[0, np.cumsum(C[:-1])]; C[j - 2:j + 2] = 0; pente = (s(Y) - p(Y)) / 2; pente[[j - 1, j]] = 0   # le saut du bout de l'esplanade au départ : personne n'y roule, on n'y met ni virage ni pente
    G = niveau.garder("voie-marges", ("voie_trace.py", "relief.py", "trace.py"), lambda: marges(R)); G = [np.where(np.abs(np.arange(len(X)) - j) < 3, np.maximum(g, 2.3), g) for g in G]; dire("au plus étroit : à gauche %.2f m (mètre %d), à droite %.2f m (mètre %d)" % (G[0].min(), G[0].argmin(), G[1].min(), G[1].argmin())); assert G[0].min() >= 2.25 and G[1].min() >= .9, "le chemin est trop étroit"
    t = np.arange(len(X)) / len(X) * 2 * np.pi; ligne = .03 + .05 * np.sin(9 * t + 1.3 * np.sin(4 * t)); om = niveau.ndimage_flou(np.max([np.where((X > x) & (X < x + relief.COTE) & (Z > z) & (Z < z + relief.COTE), peint.lire(m["om"] / 255., X - x + relief.X0, Z - z + relief.Z0), 0) for (x, z), m in zip(voie_trace.FENETRES, M)], 0)) * .67;   # l'ombre des arbres sur le cycliste, dans toutes les fenêtres
    (SORTIE / "route.bin").write_bytes(np.concatenate([X, Z, Y, H, pente, trace.flouter(C, 1, True), ligne, om, *G]).astype("<f4").tobytes()); return Y


def regards(paquet, route, roule):
    """ce qui se dessine depuis chaque bout de chemin de 8 m. Le pays est plat : le relief n'y cache que 3 % des choses, le calcul du petit col (visibilite.py) n'en vaut pas la peine. Deux règles : passé BRUME mètres, un arbre a la couleur du fond ;
    passé BASSE mètres (voie_plantes.py), un buisson fait trois points de haut. roule : les bouts où ce morceau sert ; ailleurs, rien"""
    b = np.minimum(np.arange(0, len(route[0]), visibilite.BOUT) + visibilite.BOUT // 2, len(route[0]) - 1); V, n, m = {}, 0, 0; ici = np.flatnonzero(roule[b]); X, Z = (v[b][ici].astype("f4") for v in route[:2])
    for k, B in paquet.boites.items():
        D = np.zeros((int(B[-1, 0]) + 1, len(b)), bool)
        if paquet.mailles[k]["matiere"] != "feuilles": D[:, ici] = True
        else:
            for i in range(0, len(B), 4000): q = B[i:i + 4000].astype("f4"); D[np.ix_(range(i, i + len(q)), ici)] = np.hypot(q[:, 1:2] - X, q[:, 2:3] - Z) - q[:, 3:4] < np.where(paquet.basses[i:i + 4000], voie_plantes.BASSE, BRUME)[:, None]
        V[k] = np.packbits(D, axis=1, bitorder="little"); n += D.sum(); m += len(D) * len(ici)
    return V, n / m


def horizon():
    """pas de volcans ici : deux rangs de collines basses et boisées tout autour ; derrière elles, du nord-est au sud, la côte et son village (voie_horizon.py)"""
    P, C, I = niveau.collines(np.zeros((0, 3), "f4"), np.zeros((0, 3), "f4"), np.zeros((0, 3), "u4")); P[:, 1] = np.where(P[:, 1] > -200, P[:, 1] * .42 - 2, P[:, 1]); return P, C, I


SOURCES = ("relief.py", "trace.py", "peinture.py", "voie_peinture.py")
PLANTES = SOURCES + ("planche.py", "dessins.png", "voie_dessins.py", "foret.py", "ouvrages.py")
MOI = voie_trace.MORCEAU; NOMBRE = len(voie_trace.FENETRES)
def nappe_gardee(): return niveau.garder("voie-nappe", ("voie_trace.py", "relief.py", "trace.py", "maillage.py", "voie_nappe.py"), lambda: voie_nappe.surface(voie_trace.Lieu()))
@lru_cache
def endroit(k):
    """le pays tel qu'il est autour de la fenêtre du morceau k (un point tous les 3 m : hauteurs, bords, eau ; les lignes ; les places) : tant que rien n'y bouge, on garde sa peinture et ses plantes, même si le chemin s'allonge plus loin"""
    V = voie_trace; R = V.Lieu(); g = np.arange(-60, relief.COTE + 60, 3.); X, Z = np.meshgrid(V.FENETRES[k][0] + g, V.FENETRES[k][1] + g); pres = lambda P: P[(np.abs(P[:, :2] - V.FENETRES[k] - relief.COTE / 2) < relief.COTE / 2 + 450).all(1)]
    A = [*R.hauteur(X, Z, True), R.eau(X, Z), *(pres(l.P) for l in (R.voie, *R.tours, *R.bords_eau, R.ville))]; loin = {"FENETRES", "ROULES", "AXE", "SUITES", "RIVE", "FACE", "AVENUE", "NIVEAUX", "BUTTES", "COTEAU", "MORCEAU", "RAIL", "RAIL_HAUT", "PLATE", "TALUTE", "RUS", "PLACETTE", "PARVIS", "ROUTES", "GL", "GH", "PORTAIL", "LARGEURS", "PONCEAU", "FOSSE", "CREUX", "APPARAIT"}   # ceux-là se lisent dans les hauteurs et les lignes
    A += [pres(l.P) for l in (*R.branches.values(), R.rail)] if k > 1 else []; sud = inspect.getsource(voie_sud.peindre) + repr((V.PLACETTE, V.PARVIS)) if k > 1 else ""
    return hashlib.md5(sud.encode() + b"".join(np.round(np.asarray(a, float), 3).tobytes() for a in A) + repr({n: v for n, v in vars(V).items() if n.isupper() and n not in loin and not callable(v)}).encode()).hexdigest()[:10]
def garder(nom, cle, sources, f):
    """comme niveau.garder ; ce qui dépend d'autre chose que d'un fichier est dans la clé"""
    def g(): [v.unlink() for v in (ICI.parent / "dist").glob(nom + "-*.pkl")]; return f()
    return niveau.garder(f"{nom}-{cle}", sources, g)
def fond_garde(): return garder(f"voie-peinture{MOI}", cles()[MOI][0], SOURCES, lambda: voie_peinture.Fond(voie_trace.Lieu()))
@lru_cache
def semis(k):
    """ce dont dépend ce qui pousse le long du morceau k, et rien d'autre : les lignes du tableau des paysages jusqu'à lui, la place que prennent les ouvrages. Retoucher le dernier morceau, ou un mur, ne resème pas tout le pays"""
    P, O, V = voie_plantes, voie_ouvrages, viaduc; T = {"PAYSAGES", "SEULS", "SEULES", "BOIS_LOIN", "BOSQUETS"}; code = [n for n in ast.parse((ICI / "voie_plantes.py").read_text(encoding="utf-8")).body if not (isinstance(n, ast.Assign) and T & {getattr(c, "id", "") for c in n.targets})]
    lignes = [[q for q in L if P.part(q[0]) <= k] for L in (P.PAYSAGES, P.SEULS, P.SEULES)], P.BOIS_LOIN[:k]; cotes = [{n: repr(v) for n, v in vars(m).items() if n.isupper() and not callable(v)} for m in (O, V)]; formes = [inspect.getsource(f) for f in (O.sur_cale, O.platane, V.volume, V.ombre)] + ([inspect.getsource(f) for f in (O.rue, O.clos_de_la_rue, O.allees_de_la_rue, O.plantes_de_la_rue, O.arbres_de_la_rue)] if k else [])
    if k > 2: formes.append((ICI / "voie_sud.py").read_text(encoding="utf-8"))
    return hashlib.md5(repr((ast.unparse(ast.Module(code, [])), lignes, cotes, formes, endroit(k), [relief.GX, relief.GZ, relief.GL, relief.GH], [[np.round(q, 3).tolist() for q in L if q is not None] for L in O.terrains(voie_trace.Lieu())])).encode()).hexdigest()[:10]
@lru_cache
def cles():
    """les clés de tous les morceaux : 25 s de calcul, une seule fois pour tous les programmes"""
    return niveau.garder("voie-cles", ("voie_verte.py", "voie_trace.py", "relief.py", "trace.py", "voie_plantes.py", "voie_ouvrages.py", "voie_sud.py", "viaduc.py", "club.py", "batiment.py"), lambda: [(endroit(k), semis(k)) for k in range(NOMBRE)])
def moisson(k):
    """ce qui pousse le long du morceau k : semé par le programme qui a la fenêtre de ce morceau"""
    m = garder(f"voie-moisson{k}", cles()[k][1], PLANTES, lambda: voie_plantes.semer(voie_trace.Lieu(), fond_garde(), niveau.garder, k, moisson(k - 1) if k else None)); T = m["touffes"]
    d, u, _, c = voie_trace.Lieu().voie.place(T[:, 0], T[:, 2])[:4]; m["touffes"] = T[~np.any([(u > a) & (u < b) & (d * c > -g) & (d * c < e) for a, b, g, e in PLANCHERS], 0)]; return m   # pas d'herbe entre les planches
def maisons():
    """-> le viaduc, ce qui se voit de loin, le reste"""
    def f(): return [m.eclairer(sol=y) for m, y in voie_ouvrages.batir(voie_trace.Lieu())]
    L = niveau.garder("voie-maisons", ("voie_ouvrages.py", "viaduc.py", "club.py", "batiment.py", "motifs.py", "voie_trace.py"), f); n = voie_ouvrages.GRANDES; A, B = lieux(); return L[:1], L[1:n] + A, L[n:] + B
def lieux():
    def f(): return [[m.eclairer(sol=y) for m, y in L] for L in voie_lieux.batir(voie_trace.Lieu())]
    return niveau.garder("voie-lieux", ("voie_lieux.py", "voie_sud.py", "voie_ouvrages.py", "viaduc.py", "club.py", "batiment.py", "motifs.py", "voie_trace.py"), f)


def ombres(peint, M):
    """les ombres semées avec les autres morceaux, là où leurs fenêtres se recouvrent"""
    P = voie_peinture.PX; N = voie_peinture.N; O = np.zeros((N, N))
    for (x, z), m in zip(voie_trace.FENETRES, M):
        i, j = (int(round(v / P)) for v in (x - relief.X0, z - relief.Z0))
        if max(abs(i), abs(j)) >= N: continue   # deux fenêtres qui ne se touchent pas
        a, b = (slice(max(0, v), min(N, N + v)) for v in (j, i)); c, d = (slice(max(0, -v), min(N, N - v)) for v in (j, i)); O[a, b] = np.maximum(O[a, b], m["om"][c, d] / 255.)
    peint.om = O


def assembler(k, essai):
    """le paquet du morceau k : le sol, l'eau, les maisons et les plantes à portée de ce qu'on y roule"""
    R = voie_trace.Lieu(); peint, M = fond_garde(), [moisson(i) for i in range(NOMBRE)]; ombres(peint, M); voie_vert.verdir(R, peint); u0, u1 = voie_trace.ROULES[k]; A = trace.cKDTree(R.voie.P[int(u0):int(min(u1, R.n)), :2])
    loin = lambda x, z: A.query(np.c_[x, z], workers=2)[0]; pres = lambda x, z, d: loin(x, z) < d; paquet = emballage.Paquet(); P, h, T = nappe_gardee(); T = T[pres(*P[T].mean(1).T, 700)]; compte = peindre(R, paquet, peint, (P, h, T))
    if not k: club.pavillon(paquet, batiment.Maison(voie_trace.ORIGINE, voie_trace.SENS))
    viaducs, grandes, petites = maisons(); bord = lambda x, z: R.arbre.query(np.c_[x, z])[0] < 60
    for lot, d in ((viaducs, 900), (grandes, 450), (petites, 190)):   # le viaduc se voit de très loin ; passé 190 m, une clôture est plus fine qu'un point
        lot = [m for m in lot if min(loin(*np.concatenate([s["P"] for s in m if s]).reshape(-1, 3)[::7, [0, 2]].T)) < d + 20]
        if lot: dire(k, batiment.emballer(paquet, lot, bord, d))
    voie_plantes.dessins(niveau.garder); plantes = voie_vert.deposer(paquet, R, peint, M, k, u0, u1, pres, loin, lambda x, z: R.arbre.query(np.c_[x, z])[0] < 26); dire(k, plantes, compte)
    g = np.arange(relief.COTE + 1.); X, Z = np.meshgrid(relief.X0 + g, relief.Z0 + g); G = np.round((R.hauteur(X, Z) + 3) / .004); assert G.min() >= 0 and G.max() < 65536
    route = np.frombuffer((SORTIE / "route.bin").read_bytes(), "<f4").reshape(10, -1)[:4]; u = R.voie.place(*R.chemin[:2])[1]; V, part = regards(paquet, route, (u >= u0 - 16) & (u <= u1 + 16))
    for i, v in V.items(): paquet.mailles[i]["vue"] = paquet.tableau(v.ravel())
    dire(k, f"visibles depuis le chemin : {part:.0%}"); plus = {}; bout = f"-{k}" if k else ""
    if not k:
        p, c, i = horizon(); plus = dict(montagnes={"a": {"position": [paquet.tableau(p.astype("f4").ravel()), 3], "teinte": [paquet.tableau(c.astype("f4").ravel()), 3]}, "i": paquet.tableau(i.astype("u4").ravel())}, sommet=voie_horizon.panneau(paquet), palette=np.round(planche.PALETTE, 6).tolist())
        [shutil.copy(ICI.parent / "niveau-col" / f"{n}.webp", SORTIE) for n in ("ciel", "nuages")]   # feuilles.webp, touffes.webp : voie_touffes.py
        niveau.ecrire_image("grain", voie_vert.grain()); Image.fromarray(voie_peinture.rides()).save(SORTIE / "eau.webp", "WEBP", quality=92, method=6); Image.fromarray(motifs.image(motifs.planche())).save(SORTIE / "facades.webp", "WEBP", lossless=True, exact=True)
    niveau.ecrire_image("chemins" + bout, peint.image()); n = paquet.ecrire(SORTIE / f"monde{bout}.gz", 1 if essai else 9, **plus, relief=paquet.tableau(G.astype("<u2").ravel())); BRUT.mkdir(parents=True, exist_ok=True); shutil.copy(SORTIE / f"monde{bout}.gz", BRUT); dire(k, f"monde{bout}.gz", n // 1024, "Ko")


def principal():
    SORTIE.mkdir(exist_ok=True); essai = "--essai" in sys.argv; seuls = [int(a) for a in sys.argv[1:] if a.isdigit()] or list(range(NOMBRE))
    def ouvrir(k): os.environ["VOIE_MORCEAU"] = str(k); e = ProcessPoolExecutor(1); e.submit(int).result(); return e   # un programme par morceau : chacun a sa fenêtre ; deux ou trois ouverts à la fois, pas plus : la mémoire de ce PC
    with ouvrir(0) as a, ouvrir(1) as b, ouvrir(2) as c: [j.result() for j in (a.submit(nappe_gardee), b.submit(maisons), c.submit(cles))]
    dire("le sol, les maisons"); E = [ouvrir(0)]; E[0].submit(garder_fond)
    for k in range(NOMBRE):   # ce qui pousse, l'un après l'autre : le suivant tient compte des arbres du précédent ; pendant ce temps, on peint déjà le sol du suivant
        if k + 1 < NOMBRE: E.append(ouvrir(k + 1)); E[-1].submit(garder_fond)
        E[k].submit(garder_moisson, k).result(); E[k].shutdown(); dire("ce qui pousse, morceau", k)
    with ouvrir(0) as e: e.submit(faire_piste).result()
    for i in range(0, len(seuls), 2):   # deux à la fois
        E = [(ouvrir(k), k) for k in seuls[i:i + 2]]; [j.result() for j in [e.submit(assembler, k, essai) for e, k in E]]; [e.shutdown() for e, _ in E]
    R = voie_trace.Lieu(); X, Z = R.chemin[:2]; Y = np.frombuffer((SORTIE / "route.bin").read_bytes(), "<f4").reshape(10, -1)[2]; e = niveau.empreinte(X, Z, Y); m = len(Y); d = int(round(np.maximum(np.diff(Y[:R.arrivee]), 0).sum()))
    u = R.voie.place(X, Z)[1]; u[R.saut:] = u[0]; ou = np.maximum(np.searchsorted([k for k, _ in LIEUX], u - u[0], "right") - 1, 0); lieux = [[int(i), LIEUX[ou[i]][1]] for i in np.flatnonzero(np.r_[True, np.diff(ou) != 0])]
    morceaux = dict(suite=[[0, 0], *([int(np.flatnonzero(u >= voie_trace.ROULES[k][0])[0]), k] for k in range(1, NOMBRE)), [R.saut, 0]], fenetres=voie_trace.FENETRES)   # suite : à partir de quel mètre du tour, quel morceau
    (SORTIE / "circuit.json").write_text(json.dumps(dict(id="voie-verte", nom="La voie verte", m=R.arrivee, d=d, elan=.5, arrivee=R.arrivee, demi=round(float(voie_trace.demi(voie_trace.PORTAIL)), 2), cle=f"velo_voie-verte_{m}m_{e}", altitude=245, modules=["monde/pousse", "monde/voie"], note=f"Un essai : {R.arrivee / 1000:.1f} km".replace(".", ",") + ", du club de l'aviron au portail de Saint-Yorre, dans un seul sens, l'après-midi seulement. Le tracé vient de la carte © les contributeurs d'OpenStreetMap.", lieux=lieux, x0=relief.X0, z0=relief.Z0, n=relief.COTE + 1, morceaux=morceaux), ensure_ascii=False, indent=1), encoding="utf-8", newline="\n"); dire("balade", R.arrivee, "m ; +", d, "m ; empreinte", e, morceaux["suite"])


def faire_piste(): piste(voie_trace.Lieu(), fond_garde(), [moisson(k) for k in range(NOMBRE)])
def garder_fond(): fond_garde()
def garder_moisson(k): moisson(k)   # le résultat reste dans dist/ : il est trop gros pour voyager d'un programme à l'autre


if __name__ == "__main__": principal()
