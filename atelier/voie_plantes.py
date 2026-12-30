"""Ce qui pousse le long de la voie verte : les platanes de la terrasse, le talus boisé (lierre, broussailles, arbres fins penchés sur le chemin), les buissons de la rive,
le rideau d'arbres et l'Allier derrière, le bois de l'autre rive. Les gestes sont ceux de foret.py (Semis) ; ici, on dit où, combien, et comment pousse un platane."""
import numpy as np
import planche
[planche.DESSINS.pop(k, None) for k in ("sapin1", "sapin2", "sapin3")]   # leur place dans la planche sert à quatre bouquets de feuilles
planche.DESSINS.update({"platane1": (340, 512, 340, 256, 1, .753, 8), "platane2": (680, 512, 340, 256, 1, .753, 8), "rameau1": (340, 768, 340, 256, 1, .753, 7), "rameau2": (680, 768, 340, 256, 1, .753, 7)})
import voie_dessins   # la flore de la voie verte, dans une seconde moitié de la planche
planche.DESSINS.update(voie_dessins.DESSINS); planche.PALETTE[3:6] = voie_dessins.FLEURI   # pas de sapin ici : ses couleurs vont à ce qui fleurit
import emballage, foret, ouvrages, viaduc, voie_lieux, voie_ouvrages, voie_sud, voie_trace
from foret import Semis, bruit
from relief import X0, Z0, COTE, lisse
from peinture import VERS
from voie_trace import facade

BOIS = np.array([(118, 104, 88), (134, 118, 98), (102, 92, 82)], float)
LIBRE, HAUT_LIBRE = 4., 3.5
FORTES = {"aubepine": ("buisson", "noisetier", "chataigne"), "sureau": ("buisson", "noisetier", "houx"), "genet": ("buisson",), "noisetier": ("buisson", "chataigne", "buisson")}   # les plantes qu'on remarque de loin, et ce qui les remplace (pas toujours la même) quand il y en a déjà deux tout près
LOBES = {"tilleul", "hetre", "frene", "aulne", "chene"}   # les arbres en boules
PORTEE, TRONC = 130, 340   # au-delà, une branche, un tronc sont plus fins qu'un point ; comparé en dix endroits : 143 points sur 900 000 changent à peine
HAUTE, BASSE = 5., 450   # ce qui a moins de HAUTE mètres de haut ne se dessine plus passé BASSE mètres
FUITE = 1.55   # l'ombre d'une branche tombe à FUITE fois sa hauteur, vers VERS


# les arbres de la flore : (la place qu'ils prennent, la largeur de leur ombre, l'écorce, le rayon du tronc, sa hauteur, combien de troncs, de combien la cime descend)
ARBRES = {"peuplier": (2.1, .6, (150, 138, 116), .25, 3.6, 1, .3), "frene": (3.4, .95, (122, 108, 92), .27, 3.6, 1, .5), "saule": (6.6, 1.2, (116, 98, 78), .42, 4.4, 1, .2), "aulne": (2.5, .74, (98, 86, 78), .15, 3.6, 3, .5), "epicea": (1.7, .5, (128, 100, 80), .2, 5.2, 1, -3.7)}   # le conifère : quatre ou cinq mètres de tronc nu sous la cime
TEINTE = {"epicea": (.86, .93, .95)}   # un sapin est à peine plus sombre et plus bleu que les autres arbres
for nom, a in ARBRES.items(): foret.LARGE[nom], foret.ECORCE[nom], foret.ENFONCE[nom] = a[1], a[2], a[6]
# les buissons et les herbes : (dessins, largeur pour un mètre demandé, teinte, l'écart de teinte, il pousse sur un talus)
FLORE = {"buisson": (("buisson1", "buisson2", "buisson3"), 1.1, (1, 1, 1), .07, True), "aubepine": (("aubepine1", "aubepine2"), 1.05, (1, 1, .97), .03, False), "sureau": (("sureau",), 1.15, (1, 1, .92), .04, False), "genet": (("genet",), 1.05, (1.05, .93, .34), .05, False),
         "noisetier": (("noisetier1", "noisetier2"), 1.1, (1.01, 1, .92), .06, False), "osier": (("osier",), 1.05, (.88, .99, 1.12), .06, False), "houx": (("houx",), 1., (.96, .97, 1), .07, True), "ronce": (("ronce1", "ronce2"), 2., (1.06, .97, .9), .07, True), "rousse": (("ronce1", "ronce2"), 1.9, (1.3, .95, .84), .08, True),
         "ortie": (("ortie", "ortie2"), 1.8, (1, 1, .95), .05, True), "epis": (("epis",), 1.05, (1.1, 1.02, .9), .06, False), "roseau": (("roseau",), 1.05, (.98, 1.03, .9), .05, False), "ombelle": (("ombelle",), 1.05, (1, 1, 1), .03, False), "bouton": (("bouton",), 1.7, (1.1, .98, .42), .04, False), "paquerette": (("bouton",), 1.6, (1, 1, 1), .03, False),
         "sec": (("sec",), 2.6, (1.22, 1.03, .92), .08, False), "tapis": (("tapis",), 2.8, (1, 1, 1), .06, True), "pervenche": (("pervenche",), 2.6, (.66, .74, 1.14), .04, False), "ail": (("pervenche",), 2.6, (1.12, 1.16, 1.02), .03, True), "fougere": (("fougere2", "fougere3"), 1.7, (1.08, 1.06, .92), .06, False), "baliveau": (("baliveau1", "baliveau2"), .55, (.98, 1, .98), .06, False), "chataigne": (("noisetier1",), 1.1, (1.04, 1.0, .84), .04, False)}
# qui pousse avec qui : (l'espèce : combien de fois sur la somme)
RONCES = {"ronce": 5, "rousse": 2.2, "ortie": 1.2, "sec": 1.5, "buisson": 1, "houx": .5, "sureau": .6}; FLEURS = {"aubepine": 4, "sureau": 2, "ronce": 2, "buisson": 1.5, "chataigne": 1}; COUDRAIE = {"noisetier": 5, "chataigne": 2, "baliveau": 2.4, "buisson": 1, "sureau": 1, "houx": .5}; SOMBRE = {"houx": 5, "noisetier": 1, "tapis": 1.5, "buisson": 1}
GREVE = {"sec": 3, "epis": 3, "osier": 2, "roseau": .7, "bouton": .7}; RIVAGE = {"osier": 4, "roseau": 3, "sureau": 1, "buisson": 1.5, "ortie": 1}; LANDE = {"genet": 4, "epis": 3, "rousse": 1.5, "sec": 2, "ronce": 1}; SOUSBOIS = {"fougere": 4, "pervenche": 2, "ortie": 2, "tapis": 1.3, "ronce": 1.8, "houx": .9}; PRE = {"ombelle": 3, "bouton": 2, "epis": 2, "paquerette": 2, "sec": .7}
OURLET = {"ortie": .9, "ombelle": 2.5, "bouton": 1.8, "sec": 2, "paquerette": 1.8, "tapis": 1, "epis": 1.2, "fougere": .6}   # le pied d'une haie : ce qui cache la terre
CHENAIE = {"chene1": 2, "chene2": 2, "tilleul": 1, "frene": 1.5}; PEUPLERAIE = {"peuplier1": 3, "peuplier2": 3, "frene": 1}; BOIS_MELE = {"chene1": 1.2, "chene2": 1.2, "hetre": 1.2, "frene": 2, "peuplier1": 1, "aulne": 2, "tilleul": 1}; BORD_EAU = {"saule": 1.4, "aulne": 3, "peuplier2": 1.5, "frene": 1.5}; BOULAIE = {"bouleau1": 3, "bouleau2": 3, "frene": 1}
PARC = {"tilleul": 3, "frene": 2, "chene1": 1.5, "bouleau2": 1, "hetre": 1.5}; SECHE = {"rousse": 3, "sec": 2.5, "epis": 2, "genet": 1.6, "buisson": 1.4, "ronce": 1.2}; VERGER = {"tilleul": 2, "aulne": 1, "bouleau1": 1}; SAPINS = {"epicea1": 1, "epicea2": 1}; HAIE_TAILLEE = {"houx": 2, "buisson": 4}; FLEURETTES = {"paquerette": 4, "bouton": 3, "ombelle": 1.5}


AIL = {"ail": 7, "tapis": 1, "fougere": .7}   # l'ail des ours : de petites étoiles blanches sur un tapis vert
def tirer(h, mel): return list(mel)[h.choice(len(mel), p=np.array(list(mel.values())) / sum(mel.values()))]


def bouquets():
    """la planche du petit col, avec quatre bouquets légers, deux de platane et deux d'arbres de rive ; en dessous, la flore de la voie verte"""
    planche.H = 1024; P = planche.planche()
    for nom, a in (("platane1", (61, (.45, .36), 9, .165, .8, 13, 9)), ("platane2", (77, (.46, .34), 10, .15, .82, 13, 10)), ("rameau1", (83, (.46, .36), 11, .115, .74, 10, 16)), ("rameau2", (98, (.45, .37), 10, .125, .7, 10, 18))):
        g, r, n, t, plat, feuille, trous = a; x, y, l, h = planche.DESSINS[nom][:4]; P[y:y + h, x:x + l] = planche.reduire(*planche.cime(l, h, planche.bouquets(g, (.5, .5), r, n, t, plat, .1), g, feuille, 0, trous))
    for nom, a in (("epicea1", (301, 17, .5)), ("epicea2", (317, 20, .8))): x, y, l, h = planche.DESSINS[nom][:4]; P[y:y + h, x:x + l] = voie_dessins.epicea(*a).image(); P[y:y + h, [x, x + l - 1], 1] = 0
    P[512:, 336:340, 1] = 0; P[:512] = voie_dessins.sans_etoiles(P[:512]); P[512:, 340:1020] = voie_dessins.sans_etoiles(P[512:, 340:1020]); return np.concatenate([voie_dessins.au_pre(P), voie_dessins.flore()])


class Plantes(Semis):
    def place(s, u, d):
        """un point du chemin : u mètres depuis son début, d à droite de son milieu"""
        a = s.R.voie.P; i = np.clip(u, 0, len(a) - 1.001); k = int(i); p = a[k, :2] + (a[k + 1, :2] - a[k, :2]) * (i - k); w = a[min(k + 3, len(a) - 1), :2] - a[max(k - 3, 0), :2]; w = w / np.hypot(*w); return p[0] - w[1] * d, p[1] + w[0] * d, w

    def simples(s):
        """les buissons et l'herbe : une case droite, deux triangles au lieu de six (ils sont des milliers, et petits)"""
        for k, q in s.coins.items():
            if planche.DESSINS[k][6] in (2, 3, 4, 5, 6) or k.startswith(("buisson", "fougere", "herbe", "haute", "basse", "fleurs")): (a, b), (c, d) = q.min(0), q.max(0); s.coins[k] = np.array([(a, b), (c, b), (c, d), (a, d)])

    def eau(s, x, z):
        if s.dedans(x, z): return s.lire(s.p.w, x, z)
        i, j = int((x - voie_trace.relief.GX) / 5 + .5), int((z - voie_trace.relief.GZ) / 5 + .5); return s.large[j, i] if 0 <= j < s.large.shape[0] and 0 <= i < s.large.shape[1] else -9.   # au loin, tous les 5 m

    menues, court = False, None
    def pole(s, a, b, r, q, c, n, t, fine=None):
        """règle : une branche est rangée à part, et n'est plus dessinée au-delà de PORTEE"""
        if s.court and n == 4:   # le bout d'une branche ne sort jamais devant le feuillage
            X, Z, r_ = s.court; e = np.hypot(b[0] - X, b[2] - Z); b = (X + (b[0] - X) * r_ / e, b[1], Z + (b[2] - Z) * r_ / e) if e > r_ else b
        gros = s.S; s.S = s.fines if (s.menues and n == 4 if fine is None else fine) else gros; super().pole(a, b, r, q, c, n, t); s.S = gros

    nuance = 1.
    def carte(s, *a, ton=1., **k): return super().carte(*a, ton=ton * s.nuance, **k)

    def vert(s, x, z): v = np.clip(.62 * np.sin(x / 41 + 1.3 * np.sin(z / 57)) + s.h.uniform(-.75, .75), -1, 1); return (np.array([1.11, 1.02, .84]) if v > 0 else np.array([.88, .965, 1.05])) ** abs(v)

    def arbre(s, x, z, k, essence, y, d):
        """règle : deux arbres voisins n'ont jamais le même vert ; du jaune au bleuté, par coins de pays et arbre par arbre"""
        h = s.h; sorte = essence.rstrip("123"); s.nuance = s.vert(x, z) * TEINTE.get(sorte, 1.); s.menues = d <= 48; essence, tourne, i0 = *s.autre(x, z, essence), len(s.cartes["x"])
        if sorte not in ARBRES: s.court = (x, z, 1.3 * k); super().arbre(x, z, k, essence, y, d); s.court = None
        else:
            _, _, c, gros, haut, n, bas = ARBRES[sorte]; l, a = planche.DESSINS[essence][4:6]; t = s.carte(x, y - bas * k, z, l * k * h.uniform(.92, 1.1), a * k * h.uniform(.94, 1.07), essence, h.random()); s.cartes["miroir"][-1] = h.random() < .5; e = min(1., t[1] / np.broadcast_to(s.nuance, 3)[1] * .98); s.arbres.append((x, z, k, sorte)); c = np.array(c) * h.uniform(.88, 1.1); gros *= k * h.uniform(.85, 1.2); w0 = h.uniform(0, 6.283)
            for i in range(n):
                w = w0 + i * 2.1; r = .16 * k if n > 1 else 0; f = h.uniform(.25, .6) * k if n > 1 else h.uniform(.03, .2) * k; p = lambda q, m: (x + (r + f * m) * np.cos(w), y + k * q, z + (r + f * m) * np.sin(w))
                if d > 95: s.pole(p(-1.2, 0), p(haut + .6, 1), gros * .8, gros * .45, c, 3, e); continue
                if d > 48: s.pole(p(-1.2, 0), p(haut + 1.2, 1), gros, gros * .5, c, 4, e); continue
                s.pole(p(-1.2, 0), p(.34, .06), gros * 1.4, gros * .92, c, 6, e); s.pole(p(.34, .06), p(haut, .8), gros * .92, gros * .66, c, 6, e); s.pole(p(haut, .8), p(haut + 2.6, 1.1), gros * .66, gros * .3, c, 5, e)
        for c, k_ in (("l", 1.09 if tourne else .93), ("a", .96 if tourne else 1.05)): s.cartes[c][i0] *= k_
        s.cartes["miroir"][i0] = tourne; f = s.forme
        if d < 60 and sorte in LOBES and f.random() < .8:   # une seconde boule de feuilles, plus petite, sur le côté : aucune silhouette ne se répète
            l, a = s.cartes["l"][i0], s.cartes["a"][i0]; w, m = f.uniform(0, 6.283), f.uniform(.5, .66); r = f.uniform(.2, .32) * l; s.carte(x + r * np.cos(w), s.cartes["y"][i0] + a * f.uniform(.14, .3), z + r * np.sin(w), l * m, a * m * f.uniform(.9, 1.08), essence, h.random(), ton=f.uniform(.93, 1.05)); s.cartes["miroir"][-1] = not tourne
        s.menues = False; s.nuance = 1.; d < 14 and s.degager(i0, x, z)
        if d < 40 and sorte in ("chene", "frene", "peuplier", "hetre", "tilleul") and h.random() < s.lierre: r = {"chene": .4, "peuplier": .25}.get(sorte, .29) * k; s.manchon(x, z, y, h.uniform(2.6, 4.6) * min(1.3, k), r)
    def autre(s, x, z, essence):
        """règle (Kiki, 30/12 : « deux arbres côte à côte, exactement le même ») : parmi les dessins de cette essence, à l'endroit ou retournés, celui dont le semblable le plus proche est le plus loin"""
        sorte = essence.rstrip("123"); i, j = int(x // 30), int(z // 30); P = [q for a in (-1, 0, 1) for b in (-1, 0, 1) for q in s.semblables.get((i + a, j + b), ()) if q[2].rstrip("123") == sorte]
        def loin(e, m): return min([np.hypot(q[0] - x, q[1] - z) for q in P if q[2] == e and q[3] == m], default=99.)
        c = max([(e, m) for e in planche.DESSINS if e.rstrip("123") == sorte for m in (False, True)], key=lambda c: loin(*c) + (.5 if c[0] == essence else 0) + 1.5 * s.forme.random()); s.semblables.setdefault((i, j), []).append((x, z, *c)); return c
    lierre = .16   # la part des troncs où il monte

    def manchon(s, x, z, y, haut, r):
        """du lierre autour d'un tronc : une carte juste devant l'écorce"""
        s.carte(x, y - .15, z, 2.7 * r + .3, haut, "lierre", s.h.random(), ton=s.h.uniform(.92, 1.08)); s.cartes["biais"][-1] = r * 1.15 + .1; s.cartes["miroir"][-1] = s.h.random() < .5

    def touffe(s, x, z, *a): return s.eau(x, z) > .4 and not voie_ouvrages.sur_cale(x, z) and s.vide(x, z, .5) and super().touffe(x, z, *a)   # règle : pas d'herbe dans l'eau, ni sur une dalle, ni dans un mur

    def vide(s, x, z, r):
        """rien de bâti à moins de r mètres (7 au plus) : ni clôture, ni mur, ni bassin"""
        return not s.dedans(x, z) or s.libre[int((z - Z0) * 2), int((x - X0) * 2)] > min(r, 7)

    def releve(s, clos, bati):
        """la distance à ce qui est bâti, tous les 50 cm ; clos : les clôtures, dont on ne touche que le trait ; bati : ce qui est plein"""
        n = int(COTE * 2); s.clos, s.libre = clos, np.full((n, n), 8.)
        for P, plein in [(P, False) for P in clos] + [(P, True) for P in bati]:
            (a, b), (c, d) = np.clip(((P.min(0) - 8 - (X0, Z0)) * 2).astype(int), 0, n), np.clip(((P.max(0) + 9 - (X0, Z0)) * 2).astype(int), 0, n); X, Z = np.meshgrid(X0 + (np.arange(a, c) + .5) / 2, Z0 + (np.arange(b, d) + .5) / 2)
            if X.size: v = voie_trace.polygone(P, X.ravel(), Z.ravel()).reshape(X.shape); s.libre[b:d, a:c] = np.minimum(s.libre[b:d, a:c], v if plein else abs(v))

    def plante(s, x, z, g, espece, ton=1., enfonce=.05, ombre=.4):
        """une plante de la FLORE, haute de g mètres à peu près ; sa teinte bouge un peu, une sur deux est retournée"""
        D, large, teinte, ecart, talus = FLORE[espece]; h = s.h
        if s.dedans(x, z) and not talus and np.hypot(*s.pente(x, z)) > .42: espece = ("ronce", "tapis", "buisson")[h.integers(3)]; D, large, teinte, ecart, talus = FLORE[espece]   # règle : en pente raide, ce qui pousse droit serait coupé par le sol
        a = h.uniform(-1, 1, 2) * ecart; i = h.integers(len(D))
        if espece in FORTES and s.redite(x, z, espece, g):
            L = [e for e in FORTES[espece] if e not in FORTES or not s.redite(x, z, e, g)]; D, _, teinte, *_ = FLORE[L[int(x * 7 + z * 11) % len(L)]]
        return s.fourre(x, z, g * large, D[i % len(D)], ton * np.array(teinte) * [1 + a[0], 1 + a[1], 1 - a[0]], enfonce, ombre)

    def redite(s, x, z, espece, g):
        """règle (Kiki, 30/12 : « des éléments forts qui se répètent, deux ou trois fois dans la même image ») : à moins de 24 m, jamais plus de deux touffes d'une plante qu'on remarque ; si leurs feuillages se touchent (.8 fois leur taille, 2 m au plus), elles n'en font qu'une : une haie fleurie reste une haie, quatre boules blanches en ligne n'en sont pas une"""
        i, j = int(x // 24), int(z // 24); P = [p for a in (-1, 0, 1) for b in (-1, 0, 1) for p in s.fortes.get((espece, i + a, j + b), ()) if np.hypot(p[0] - x, p[1] - z) < 24]; G = []
        if not any(np.hypot(p[0] - x, p[1] - z) < min(2, .8 * g) for p in P):
            for p in P: G and min(np.hypot(p[0] - q[0], p[1] - q[1]) for q in G) < 6 or G.append(p)
            if len(G) > 1: return True
        s.fortes.setdefault((espece, i, j), []).append((x, z)); return False

    def degager(s, i0, x, z):
        """règle (30/12) : au-dessus du chemin, le feuillage d'un gros arbre reste plus haut que la caméra (HAUT_LIBRE) ; plus bas, il passait devant l'image, coupé d'un trait droit"""
        d, u, y0 = (float(v[0]) for v in s.R.voie.place(np.array([x]), np.array([z]))[:3]); monte = 0.
        for i in range(i0, len(s.cartes["x"])):
            c = {k: s.cartes[k][i] for k in ("x", "y", "z", "l", "a", "dessin")}; q = s.coins[c["dessin"]]; q = np.concatenate([a + (b - a) * np.linspace(0, 1, 12)[:, None] for a, b in zip(q, np.roll(q, -1, 0))]); e = abs(float(s.R.voie.place(np.array([c["x"]]), np.array([c["z"]]))[0][0]))
            bas = q[np.abs(q[:, 0] - .5) * c["l"] > e - .8, 1]
            if len(bas): monte = max(monte, y0 + HAUT_LIBRE - c["y"] - bas.min() * c["a"])
        for i in range(i0, len(s.cartes["x"])) if monte > 0 else (): s.cartes["y"][i] += min(monte, 1.8)

    def enclos(s, x, z): return 145 < x < 210 and 220 < z < 260 and any(voie_trace.polygone(P, np.array([x]), np.array([z]))[0] < 1.5 for P in s.clos[:2])   # dans les terrains clos du passage, on ne plante qu'à dessein

    def fourre(s, x, z, l, dessin, ton=1., enfonce=.12, ombre=.5):
        """un buisson du talus ou de la rive : droit, le pied dans la pente"""
        if not s.dedans(x, z) or s.bord(x, z) < .35 + l * .42 or voie_ouvrages.sur_cale(x, z, l * .5) or not s.vide(x, z, l * .4): return False
        p = min(1., np.hypot(*s.pente(x, z))); f = planche.DESSINS[dessin]; f = f[5] / f[4]
        if s.talus is not None and p > .42 and l > .8:   # règle (Kiki, 24/12) : sur une pente raide, un grand dessin serait coupé droit par le sol ; à sa place, une grappe de touffes plus petites
            g, h, b = np.array(s.pente(x, z)), s.h, (x, z); g = g / np.hypot(*g); s.h = s.talus; q = s.h.choice((-1, 1))   # règle (30/12) : une grande et deux petites à ses côtés, l'une un peu plus bas, l'autre un peu plus haut ; quatre pareilles, l'une derrière l'autre dans le sens où l'on roule, faisaient à l'écran une colonne ou une échelle
            for k, e, m in ((.02, 0, .8), (-.42, .1 * q, .48), (.36, -.08 * q, .54)) if f > .4 else ((.02, .06 * q, .74), (-.34, .16 * q, .44), (.34, -.16 * q, .5)): e = e + s.h.uniform(-.06, .06); s.touffe_de_talus(x + l * (g[0] * k - g[1] * e), z + l * (g[1] * k + g[0] * e), l * m * s.ampleur * s.h.uniform(.85, 1.15), dessin, ton)
            s.h = h; h.random(2); s.poses.append((x, z))
            if ombre: s.p.ombre(x, z, 0, l * .7, l * .7 + 1.5, lambda u, w: ombre * foret.douce(foret.ovale(u - .1 * l, w, .56 * l, .42 * l), 0, 1))
            return True
        s.poses.append((x, z)); pose, k = s.penche(x, z, f); s.carte(x, s.sol(x, z) - l * (min(enfonce, .02) + .1 * p) * min(1, f), z, l * (1 + .1 * p) * (1 - .05 * k), l * f * (1 + .1 * p) * (1 + .1 * k * (f < .6)), dessin, s.h.random(), pose, ton=ton); s.cartes["miroir"][-1] = s.h.random() < .5
        if f <= .35: a = s.forme.uniform(.62, 1.05); s.cartes["l"][-1] *= a; s.cartes["a"][-1] *= s.forme.uniform(.85, 1.2) * (.8 + .2 * a)   # règle (30/12) : un coussin n'a jamais deux fois la même forme
        s.cartes["biais"][-1] = min(s.devant(x, z), l * max(.14, .22 * min(1, 2 * p) * (1 + 1.6 * k)))   # règle (30/12) : posé sur le sol et devant lui, même à plat ; enfoncé, le sol le coupait d'un trait droit et l'arrondi de son pied ne se voyait jamais
        if ombre: s.p.ombre(x, z, 0, l * .7, l * .7 + 1.5, lambda u, w: ombre * foret.douce(foret.ovale(u - .1 * l, w, .56 * l, .42 * l), 0, 1))
        return True

    def penche(s, x, z, f=.5):
        """règle : à plat, le pied d'un buisson serait coupé droit par la pente ; couché tout à fait dans la pente, il a l'air d'une traînée. Il la suit donc à moitié (Kiki, 30/12 : « ils n'épousent pas bien la pente » ; un tiers ne suffisait pas, davantage faisait des losanges), et passe devant le sol ; un grand buisson (f : sa hauteur en largeurs), lui, reste droit, sinon il a l'air d'un œuf qui roule. Rend (de combien il penche, la part de cette règle : 0 à plat, 1 sur un talus)"""
        if not s.dedans(x, z): return (0, 0), 0.
        g = np.clip(np.array(s.pente(x, z)) * .96, -.9, .9); k = float(np.clip((np.hypot(*g) - .12) / .3, 0, 1)); return tuple(g * (1 - .56 * k) * min(1, (.5 / f) ** 1.5)), k
    def devant(s, x, z):
        """règle (30/12) : une plante passe devant le sol, jamais devant un tronc planté juste devant elle : de combien on peut l'avancer ici"""
        n = len(s.arbres), len(s.pieds_fins)
        if s.troncs is None or s.troncs[0] != n: P = [(a[0], a[1], .5 * a[2]) for a in s.arbres] + list(s.pieds_fins); s.troncs = n, voie_trace.trace.cKDTree([p[:2] for p in P]) if P else None, np.array([p[2] for p in P])
        if s.troncs[1] is None: return 9.
        d, i = s.troncs[1].query((x, z)); return max(.06, .85 * (d - s.troncs[2][i]))
    troncs = None
    talus, ampleur = None, 1.   # le hasard des touffes de talus, à part ; et de combien elles sont plus larges que prévu
    def touffe_de_talus(s, x, z, l, dessin, ton):
        if not s.dedans(x, z) or s.bord(x, z) < .3 + l * .42 or not s.vide(x, z, l * .4): return
        f = planche.DESSINS[dessin]; f = f[5] / f[4]; pose, k = s.penche(x, z, f); s.carte(x, s.sol(x, z) - l * .16 * min(1, f), z, l * 1.05 * (1 - .05 * k * (f < .6)), l * f * (1.05 if f < .6 else .95) * (1 + .1 * k * (f < .6)), dessin, s.h.random(), pose, ton=ton * s.h.uniform(.95, 1.05)); s.cartes["miroir"][-1] = s.h.random() < .5; s.cartes["biais"][-1] = min(s.devant(x, z), .25 * l * (1 + 1.6 * k))

    def fin(s, x, z, haut, penche, gros, d, sorte="rameau", feuillage=5, large=4.2):
        """un arbre de rive : un tronc fin qui part en biais puis se redresse, des branches, et des bouquets légers dans le haut. penche : de combien il avance (x, z).
        Règle : rien ne passe au-dessus du chemin à moins de LIBRE mètres du sol, ni un tronc, ni une feuille (la caméra roule là) ; et aucun tronc
        ne pousse sur ce qui se roule, la cour et les places comprises"""
        h = s.h; poles, cartes = [], []; y = s.sol(x, z) - .35; penche = np.array(penche, float); libre = lambda q: abs(float(s.R.voie.place(np.array([q[0]]), np.array([q[2]]))[0][0])) - voie_trace.DEMI - .5
        while np.hypot(*penche) > .3 and min(libre((x + penche[0] * t ** .8, 0, z + penche[1] * t ** .8)) for t in np.linspace(0, LIBRE / haut, 5)) < 0: penche *= .85
        c = BOIS[h.integers(3)] * h.uniform(.9, 1.08); e = min(1., .8 + .25 * (1 - s.lire(s.p.om, x, z))); w = np.array(penche, float); axe = lambda t: np.array([x + w[0] * t ** .8, y + haut * t, z + w[1] * t ** .8]); r = lambda t: gros * (1.25 - .95 * t) if t > .04 else gros * 1.6
        T = np.array([0, .05, .3, .58, .86]) if d < 11 else np.array([0, .4, .86]); n = 6 if d < 8 else 5 if d < 11 else 4
        for a, b in zip(T, T[1:]): poles.append((axe(a), axe(b), r(a), r(b), c, n, e))
        traits, taches = [(axe(a), axe(b), gros * 1.1) for a, b in zip(T, T[1:])], []
        for i in range(feuillage):
            t = .42 + .58 * (i + h.uniform(0, .5)) / feuillage; v = h.uniform(0, 6.283); q = h.uniform(.5, 1.7) * (1.25 - .5 * t) * large / 4.6; a = axe(min(t, .86) - .14); b = axe(t) + [q * np.cos(v), h.uniform(.1, .6), q * np.sin(v)]
            if d < 60: poles.append((a, b, gros * .42, gros * .16, c, 3 if d > 11 else 4, e, True))
            l = large * h.uniform(.8, 1.2) * (1.15 - .35 * abs(t - .7) / .3); b[1] = max(b[1], s.sol(*np.clip((b[0], b[2]), (X0 + 2, Z0 + 2), (X0 + COTE - 2, Z0 + COTE - 2))) + LIBRE + l * .34) if libre(b) < l * .5 else b[1]; cartes.append((b[0], b[1] - l * .32, b[2], l, l * .74, sorte + str(h.integers(1, 3)), h.random(), h.uniform(.92, 1.06))); traits.append((a, b, gros * .3)); taches.append((b, l * .72))
        if sorte == "rameau" and s.forme.random() < .36: k = s.forme.uniform(.86, 1.); cartes = [(a, b, c_, l_ * k, a_ * k, q.replace("rameau", "platane"), *r_) for a, b, c_, l_, a_, q, *r_ in cartes]   # règle (30/12) : un arbre fin sur trois a un autre feuillage
        if s.dedans(x, z) and s.bord(x, z) < .6: return   # après les tirages au sort : les autres arbres ne bougent pas
        d < 14 and s.dedans(x, z) and s.pieds_fins.append((x, z, 1.45 * gros))
        s.nuance = s.vert(x, z); [s.pole(*p) for p in poles]; [s.carte(*q[:-1], ton=q[-1]) for q in cartes]; s.nuance = 1.; s.ombres(x, z, s.sol(x, z), traits, taches, .74)

    def pieds(s, g):
        """les gros arbres (Semis), et les fins : deux ou trois brins du côté du chemin cachent la ligne nette entre le tronc et le sol"""
        super().pieds(g)
        for x, z, r in s.pieds_fins:
            b = s.R.arbre.data[s.R.arbre.query((x, z))[1]]
            for a in np.arctan2(b[1] - z, b[0] - x) + np.array([-1., 0, 1.])[:g.integers(2, 4)] + g.uniform(-.4, .4): k = g.uniform(.26, .42); u, v = x + 1.1 * r * np.cos(a), z + 1.1 * r * np.sin(a); s.dedans(u, v) and s.bord(u, v) > .8 * k and s.touffe(u, v, k * 1.5, k * .95, "basse")

    def ombres(s, x, z, y, traits, taches, force=.8):
        """l'ombre d'un arbre, morceau par morceau : traits = [(a, b, rayon)] les branches, taches = [(milieu, largeur)] les bouquets ; des coins dans le pays, y : le sol à son pied"""
        P = lambda p: ((p[0] - x) * VERS[0] + (p[2] - z) * VERS[1] + FUITE * max(0, p[1] - y), (p[2] - z) * VERS[0] - (p[0] - x) * VERS[1]); T = [(*P(a), *P(b), r) for a, b, r in traits]; B = [(*P(c), l) for c, l in taches]; U = [v for q in T for v in (q[0], q[2])] + [q[0] for q in B]; W = [abs(v) for q in T for v in (q[1], q[3])] + [abs(q[1]) + q[2] for q in B]
        def f(u, w):
            d = np.full(u.shape, -9.)
            for a, b, c, e, r in T: k = np.clip(((u - a) * (c - a) + (w - b) * (e - b)) / max(1e-6, (c - a) ** 2 + (e - b) ** 2), 0, 1); d = np.maximum(d, r - np.hypot(u - a - k * (c - a), w - b - k * (e - b)))
            for a, b, l in B: d = np.maximum(d, foret.ovale(u - a, w - b, .5 * l, .36 * l) + .05 * l * np.sin(np.arctan2(w - b, u - a) * 7 + a))
            return force * foret.douce(d, u * .5, 1.)
        s.p.ombre(x, z, min(U) - 3, max(U) + 3, max(W) + 3, f)

    def platane(s, x, z, k, graine):
        """les feuilles et l'ombre d'un platane ; son tronc et ses branches sont dans voie_ouvrages.py"""
        F, B = voie_ouvrages.platane(k, graine); o = np.array([x, 0, z]); h = s.h
        for q, l in B: q = q + o; l = l * h.uniform(.9, 1.1); s.carte(q[0], q[1] - l * .3, q[2], l, l * .75, "platane" + str(h.integers(1, 3)), h.random(), ton=h.uniform(.96, 1.06))
        s.ombres(x, z, 0, [(o + p, o + q, (a + b) / 2) for P, r in F for p, q, a, b in zip(P, P[1:], r, r[1:])], [(o + q, l * .8) for q, l in B])

    def fruitier(s, x, z, k, f):
        """un petit arbre de verger : un tronc court, trois branches, deux boules de feuilles ; en fleur ou vert"""
        y = s.sol(x, z) - .1; e = min(1., .8 + .25 * (1 - s.lire(s.p.om, x, z))); w0 = f.uniform(0, 6.283); fleuri = f.random() < .5; c = BOIS[2] * f.uniform(.92, 1.08); s.menues = True; p = np.array([f.uniform(-.12, .12), 0, f.uniform(-.12, .12)]); o = np.array([x, y, z]); t = o + p * k + [0, 1.15 * k, 0]; s.nuance = s.vert(x, z)
        s.pole(o - [0, .3, 0], o + p * .4 + [0, .3 * k, 0], .15 * k, .1 * k, c, 8, e); s.pole(o + p * .4 + [0, .3 * k, 0], t, .1 * k, .085 * k, c, 8, e)
        for i in range(3): w = w0 + 2.1 * i; s.pole(t - [0, .08, 0], t + k * np.array([.62 * np.cos(w), .75, .62 * np.sin(w)]), .06 * k, .03 * k, c, 5, e, True)
        for i, (r, h_, l) in enumerate(((0, .72, 2.9), (.55, 1.05, 1.9))): w = w0 + 1.; s.carte(x + r * k * np.cos(w), y + h_ * k, z + r * k * np.sin(w), l * k, l * k * f.uniform(.84, .96), ("aubepine1", "aubepine2")[(i + int(w0 * 9)) % 2] if fleuri else ("noisetier2", "buisson2")[i], f.random(), ton=f.uniform(.96, 1.08)); s.cartes["miroir"][-1] = f.random() < .5
        s.menues = False; s.nuance = 1.; s.pieds_fins.append((x, z, .17 * k)); s.ombres(x, z, y, [(o, t, .1 * k)], [(t + [0, .9 * k, 0], 2.5 * k)], .7)

    def houppier(s, x, z, F, B):
        """les feuilles et l'ombre d'un platane posé dans le pays ; F, B : sa charpente et le bout de ses branches"""
        y = s.sol(x, z) - .1; o = np.array([x, y, z]); h = s.h; s.nuance = s.vert(x, z)
        for q, l in B: q = q + o; l = l * h.uniform(.9, 1.1); s.carte(q[0], q[1] - l * .36, q[2], l, l * .75, "platane" + str(h.integers(1, 3)), h.random(), ton=h.uniform(.96, 1.06)); s.cartes["miroir"][-1] = h.random() < .5
        s.nuance = 1.; s.ombres(x, z, y, [(o + p, o + q, (a + b) / 2) for P, r in F for p, q, a, b in zip(P, P[1:], r, r[1:])], [(o + q, l * .8) for q, l in B])


# la suite du parcours, d'après la vidéo (PLAN-VOIE-VERTE.md, « Le relevé, de la deuxième à la huitième minute ») : (du mètre, au mètre de l'axe, à gauche, à droite).
# De chaque côté, des rangs, tous écrits pareil : (sorte, distance au milieu du chemin, un tous les tant de mètres, combien restent, petit, grand, qui)
#   haie : des buissons et des herbes, hauts de petit à grand ; fins : des arbres minces qui montent droit ; arbres : de vrais arbres, de taille petit à grand ; un pré n'a besoin de rien
# Règle (Kiki, 23/12 : « des buissons identiques pendant une minute ») : un paysage ne dure pas plus de 80 m sans changer ; dans une haie, une espèce tient quelques mètres puis laisse la place, la hauteur ondule, et là où elle est basse on voit au travers.
LIMITES = [1782, 2945, 4050, 5130, 6020, 6900]   # à quel mètre de l'axe on change de morceau : chacun sème son bout de chemin, et ce qui est en face
def ouverte(x, z): t, o = voie_trace.en_viaduc(x, z); return (50 < t) & (t < 234) & (-12 < o) & (o < 125) | (2036 < x) & (x < 2114) & (4735 < z) & (z < 4905)   # règle : une vue qui vaut le détour reste ouverte ; du banc, les arches et l'Allier : ni arbre ni bois devant ; dans la montée, les voies et le hangar
def part(u): return np.searchsorted(LIMITES, u, side="right")   # le morceau qui sème au mètre u
BAS = lambda d, g=.7, m=OURLET, sens=1: ("haie", d, 1.1, g, .45, .95, m)   # le pied de la haie
PAYSAGES = [
    (470, 540, [BAS(3.2), ("haie", 4.4, 1.2, .9, 1., 1.9, RONCES), ("haie", 6.2, 1.6, .8, 1.6, 2.8, RONCES), ("arbres", 14, 11, .7, .8, 1.3, CHENAIE)], [("arbres", 13, 9, .7, 1., 1.5, CHENAIE), ("haie", 11, 2.2, .6, 1.2, 2.2, RIVAGE)]),   # les ronces, rousses et basses, le pré derrière ; à droite, deux grands chênes, l'eau
    (540, 612, [BAS(3.2), ("haie", 4.6, 1.5, .92, 1.9, 3., FLEURS), ("haie", 6.6, 1.8, .85, 2.6, 3.8, FLEURS), ("fins", 9.5, 7, .6, 6, 9, None), ("arbres", 16, 10, .6, .9, 1.3, CHENAIE)], [("arbres", 15, 10, .7, 1.1, 1.5, BORD_EAU), ("haie", 12, 2., .6, 1.2, 2.4, RIVAGE)]),   # les aubépines en fleur
    (612, 672, [BAS(3.2, .9, PRE), ("haie", 4.6, 1.7, .55, .6, 1.1, RONCES), ("arbres", 26, 17, .7, .9, 1.4, CHENAIE)], [("arbres", 15, 12, .6, 1., 1.4, PEUPLERAIE), ("haie", 13, 2.4, .5, 1.2, 2., RIVAGE)]),   # une fenêtre : la haie s'abaisse, le pré s'ouvre ; à droite, le grand chêne à deux troncs
    (672, 748, [BAS(3.3), ("haie", 4.9, 1.6, .95, 2.6, 4., COUDRAIE), ("haie", 7.2, 2., .9, 3.2, 4.8, COUDRAIE), ("arbres", 14, 9, .7, 1., 1.5, BOIS_MELE)], [("arbres", 12.5, 8, .8, 1.1, 1.5, PEUPLERAIE), ("arbres", 18, 7, .8, 1.2, 1.7, PEUPLERAIE), ("haie", 19, 2.4, .5, 1.2, 2.2, RIVAGE)]),   # les noisetiers ; à droite, le bouquet de peupliers
    (748, 822, [BAS(3.4), ("haie", 4.7, 1.4, .8, .9, 1.6, RONCES), ("haie", 6.6, 1.9, .5, 1.4, 2.4, LANDE), ("fins", 9, 4.6, .8, 7, 11, None), ("arbres", 15, 9, .75, 1., 1.5, BOIS_MELE), ("arbres", 24, 9, .7, 1.2, 1.7, BOIS_MELE)], [("arbres", 15, 12, .6, 1.2, 1.7, PEUPLERAIE), ("arbres", 22, 10, .6, 1.2, 1.6, BORD_EAU), ("haie", 20, 2.6, .5, 1.4, 2.4, RIVAGE)]),   # les vieux piquets de la pâture, le bois clair derrière
    (822, 880, [BAS(3.4, .8, PRE), ("haie", 5., 1.6, .75, 1.6, 2.8, FLEURS), ("haie", 7.4, 2., .7, 2., 3.2, RIVAGE), ("arbres", 14, 8, .8, 1., 1.5, BOULAIE), ("arbres", 24, 9, .7, 1.2, 1.7, BOIS_MELE)], [("arbres", 17, 11, .7, 1.1, 1.5, BORD_EAU), ("haie", 15, 2.6, .5, 1.2, 2.2, RIVAGE)]),   # des bouleaux ; à droite, les saules et l'eau
    (880, 948, [BAS(3.3, .7, SOUSBOIS), ("haie", 5., 1.5, .97, 3., 4.4, SOMBRE), ("haie", 7.6, 2., .95, 3.8, 5.4, SOMBRE), ("arbres", 13, 7, .85, 1.2, 1.7, BOIS_MELE), ("arbres", 23, 8, .8, 1.3, 1.8, BOIS_MELE)], [("fins", 8.5, 5, .7, 9, 13, None), ("arbres", 13, 7, .8, 1.2, 1.6, PEUPLERAIE), ("haie", 6., 1.8, .5, .8, 1.3, PRE), ("arbres", 21, 8, .8, 1.3, 1.7, PEUPLERAIE)]),   # le mur sombre des houx ; à droite, la peupleraie claire et l'herbe haute
    (948, 1080, [BAS(3.2, .75, SOUSBOIS), ("haie", 4.9, 1.7, .7, .6, 1.2, SOUSBOIS), ("haie", 7.5, 2.4, .5, 1.4, 2.8, COUDRAIE), ("fins", 6.5, 4., .75, 8, 12, None), ("fins", 10, 4.6, .75, 9, 13, None), ("arbres", 14, 7, .8, 1.1, 1.7, BOIS_MELE), ("arbres", 24, 8, .8, 1.3, 1.8, BOIS_MELE)], [BAS(4.2, .5, SOUSBOIS), ("fins", 8.5, 5, .65, 9, 13, None), ("arbres", 13, 8, .8, 1.2, 1.7, BOIS_MELE), ("arbres", 22, 8, .8, 1.3, 1.8, BOIS_MELE), ("haie", 11, 2.2, .6, .9, 2., SOUSBOIS)]),   # le bois : fougères, pervenches, lierre
    (1080, 1180, [BAS(3.4, .7, SOUSBOIS), ("haie", 5.4, 1.8, .6, 1.1, 2., RONCES), ("fins", 7.5, 4.4, .7, 8, 12, None), ("arbres", 14, 8, .8, 1.1, 1.7, BOIS_MELE), ("arbres", 24, 9, .8, 1.3, 1.8, BOIS_MELE)], [("haie", 7., 2.2, .5, .7, 1.2, PRE), ("haie", 14, 3., .4, .8, 1.3, PRE), ("fins", 23, 5, .7, 10, 14, None), ("arbres", 26, 7, .85, 1.1, 1.6, BOULAIE), ("haie", 22, 2.4, .6, 1.3, 2.4, FLEURS)]),   # à droite, une clairière fleurie et ses bouleaux
    (1180, 1262, [BAS(4., .6, LANDE), ("haie", 12, 2., .7, 1.3, 2.2, LANDE), ("fins", 15, 5, .7, 8, 12, None), ("arbres", 20, 8, .8, 1.1, 1.6, BOULAIE)], [("fins", 11, 4., .8, 10, 14, None), ("arbres", 17, 7, .8, 1.2, 1.8, BOIS_MELE), BAS(8., .5, SOUSBOIS), ("haie", 12, 2., .6, 1., 2., COUDRAIE)]),   # le grand virage, les genêts
    (1262, 1385, [("haie", 5.2, 2.4, .5, .5, 1., PRE), ("haie", 9, 4.2, .5, .8, 1.5, LANDE), ("haie", 17, 6.5, .5, 1.1, 1.9, LANDE)], [BAS(4.4, .5, SOUSBOIS), ("fins", 7.4, 3.6, .75, 10, 14, None), ("fins", 11, 4., .8, 10, 14, None), ("arbres", 16, 8, .7, 1.2, 1.7, BOIS_MELE), ("haie", 9, 2.4, .5, .8, 1.6, SOUSBOIS)]),   # la grande prairie et les collines à gauche, un rideau d'arbres à droite
    (1385, 1500, [("arbres", 15, 24, .6, .9, 1.3, CHENAIE), ("haie", 7, 3., .5, .8, 1.5, LANDE), ("arbres", 30, 16, .5, 1., 1.4, BOULAIE)], [("fins", 6.6, 6, .7, 10, 13.5, None), ("arbres", 14, 9, .7, 1.2, 1.7, BOIS_MELE), ("haie", 12, 2.4, .6, 1., 2., SOUSBOIS)]),   # des arbres isolés ; à droite, les troncs sur le talus d'herbe
    (1500, 1565, [BAS(3.3, .8, PRE), ("haie", 4.8, 1.5, .85, 1.4, 2.4, FLEURS), ("haie", 6.6, 1.9, .7, 1.8, 2.8, FLEURS), ("arbres", 13, 15, .7, .8, 1.2, CHENAIE)], [("arbres", 10.5, 15, .75, 1., 1.5, PEUPLERAIE), ("haie", 13, 2.6, .5, 1.1, 2., RIVAGE)]),   # la ligne droite : fleurie d'abord
    (1565, 1625, [BAS(3.4, .7, LANDE), ("haie", 5., 2.2, .5, .8, 1.5, LANDE), ("arbres", 22, 16, .6, .9, 1.4, CHENAIE)], [("arbres", 12, 14, .7, 1.1, 1.4, BORD_EAU), ("haie", 11, 2.2, .7, 1.1, 2.2, RIVAGE)]),   # puis ouverte, l'Allier à droite entre les saules
    (1625, 1692, [BAS(3.3), ("haie", 4.9, 1.6, .9, 2.2, 3.4, COUDRAIE), ("haie", 7., 2., .8, 2.4, 3.8, COUDRAIE), ("arbres", 14, 10, .7, 1., 1.4, BOIS_MELE)], [("arbres", 10, 13, .75, 1., 1.4, CHENAIE), ("haie", 12, 2.6, .5, 1., 2., RIVAGE)]),   # puis ombragée
    (1692, 1782, [("arbres", 7.5, 12, .85, 1.1, 1.5, CHENAIE), ("arbres", 15, 11, .7, 1.1, 1.6, BOIS_MELE), ("haie", 13, 2.6, .6, 1., 2., COUDRAIE), BAS(5.5, .4, PRE)], [("arbres", 9.5, 12, .8, 1.1, 1.5, CHENAIE), ("haie", 12, 2.8, .5, 1., 2., RIVAGE)]),   # l'allée au bord de l'Allier
    (1782, 1888, [("arbres", 8.5, 13, .8, 1., 1.5, CHENAIE), ("haie", 6.4, 1.8, .6, .9, 1.7, COUDRAIE), ("arbres", 17, 11, .7, 1.1, 1.6, BOIS_MELE), BAS(4., .5, PRE)], [("arbres", 10.5, 13, .75, 1.1, 1.5, BORD_EAU), ("haie", 12, 2.8, .5, 1., 2., RIVAGE)]),   # l'allée, plus claire
    (1890, 2076, [("haie", 4.1, .8, 2., 1.7, 1.9, HAIE_TAILLEE), ("arbres", 11, 13, .8, .62, .85, VERGER), ("arbres", 17, 16, .6, .7, 1., VERGER), ("haie", 23.5, 1.7, .95, 1.7, 2.6, COUDRAIE), ("arbres", 30, 12, .6, 1., 1.4, CHENAIE)], [BAS(4.6, .55, PRE), ("haie", 13.5, 2.2, .6, 1.2, 2.2, RIVAGE), ("arbres", 14.5, 26, .7, 1., 1.4, BORD_EAU)]),   # le jardin : sa haie taillée derrière le grillage vert ; à droite, le talus d'herbe
    (2080, 2188, [("arbres", 8, 10.5, 1.5, .85, 1.25, {"tilleul": 2, "chene1": 1.2, "hetre": 1.4, "frene": .8}), ("arbres", 18, 10.5, 1.5, .95, 1.4, {"tilleul": 1.5, "chene2": 1.5, "hetre": 1, "bouleau2": .8}), ("haie", 28, 1.7, .95, 1.7, 2.8, FLEURS), ("arbres", 34, 12, .7, 1., 1.4, CHENAIE)], [("haie", 5., 1.5, .75, .9, 1.5, PRE), ("haie", 7.6, 1.9, .7, 1.1, 1.9, LANDE), ("haie", 12, 2.2, .6, 1.2, 2.2, RIVAGE), ("arbres", 13.5, 13, .7, 1.1, 1.5, PEUPLERAIE)]),   # le petit parc : deux rangs de tilleuls sur l'herbe tondue ; à droite, les hautes herbes
    (2190, 2258, [BAS(4.2, .6), ("haie", 6., 1.4, .9, 1.8, 2.8, COUDRAIE), ("arbres", 14, 10, .7, 1., 1.4, BOIS_MELE)], [BAS(4.4, .6, SOUSBOIS), ("arbres", 7.5, 8, 1.5, 1.2, 1.6, PEUPLERAIE), ("haie", 11, 2.2, .6, 1., 2., RIVAGE)]),   # la petite route : une ligne de peupliers sur le talus
    (2262, 2334, [("haie", 4.3, .8, 2., 1.15, 1.3, {"rousse": 1, "buisson": 1}), ("arbres", 12, 14, .7, .7, .95, VERGER), ("haie", 36, 1.8, .9, 1.8, 2.8, COUDRAIE)], [("haie", 4.9, 1.5, .8, 1., 1.8, RONCES), ("haie", 7., 2., .7, 1.4, 2.4, RONCES), ("arbres", 8.5, 10, .85, 1.1, 1.6, BOIS_MELE), ("arbres", 15, 9, .7, 1.1, 1.6, BORD_EAU)]),   # le jardin de la maison blanche ; à droite, les ronces sous les grands arbres
    (2338.5, 2344, [("haie", 5., .6, 2., 1.75, 1.85, HAIE_TAILLEE)], []),   # la haie taillée au-dessus du muret
    (2334, 2382, [("arbres", 24, 12, .6, .8, 1.1, VERGER), ("haie", 36, 1.8, .9, 1.8, 2.8, COUDRAIE)], [("haie", 4.9, 1.5, .8, 1., 1.8, RONCES), ("haie", 7., 2., .7, 1.2, 2.2, COUDRAIE), ("arbres", 8.5, 10, .85, 1.1, 1.6, BOIS_MELE), ("arbres", 15, 9, .7, 1.1, 1.6, BORD_EAU)]),
    (2384, 2438, [("haie", 9, 3., .5, .45, .8, FLEURETTES)], [BAS(4.8, .5, PRE), ("haie", 8., 2.8, .5, .6, 1.1, PRE), ("arbres", 12, 12, .7, .9, 1.3, BOULAIE), ("haie", 13, 2.4, .6, 1., 2., RIVAGE)]),   # la fourche
    (2440, 2508, [("arbres", 7.2, 3.9, 2., 1., 1.25, SAPINS), ("haie", 7.4, 1.3, .8, .35, .6, {"tapis": 4, "pervenche": 1.5}), BAS(4., .35, FLEURETTES)], [BAS(4.8, .5, FLEURETTES), ("haie", 8., 2.6, .5, .6, 1.1, PRE), ("arbres", 11, 12, .7, .9, 1.4, BOULAIE), ("haie", 13, 2.4, .6, 1., 2., RIVAGE)]),   # les grands sapins, serrés
    (2512, 2572, [("arbres", 5.8, 17, 1.5, .55, .7, {"tilleul": 2, "bouleau1": 1}), ("haie", 6.9, 2.6, .5, .45, .8, FLEURETTES)], [("haie", 5., 1.7, .7, .8, 1.4, FLEURS), ("arbres", 10, 13, .7, 1., 1.4, PEUPLERAIE), ("haie", 12, 2.4, .6, 1., 2., RIVAGE)]),   # les vestiaires, derrière de jeunes arbres
    (2576, 2626, [("arbres", 7.2, 3.9, 2., 1., 1.25, SAPINS), ("haie", 7.4, 1.3, .8, .35, .6, {"tapis": 4, "pervenche": 1.5}), BAS(4., .35, FLEURETTES)], [BAS(4.8, .6, PRE), ("arbres", 9, 11, .8, 1., 1.5, BORD_EAU), ("haie", 11, 2.4, .6, 1.2, 2.2, RIVAGE)]),
    (2628, 2700, [("arbres", 8.5, 14, .7, .8, 1.2, PARC), ("haie", 6., 3., .45, .45, .8, FLEURETTES), ("arbres", 24, 14, .6, 1., 1.4, PARC)], [("arbres", 10, 14, .7, 1., 1.4, PEUPLERAIE), ("haie", 7, 3., .4, .5, .9, FLEURETTES), ("haie", 13, 2.4, .6, 1., 2., RIVAGE)]),   # les bancs de pierre
    (2700, 2812, [("haie", 6., 3.2, .5, .45, .8, FLEURETTES), ("haie", 11, 4.2, .45, .5, .95, FLEURETTES), ("haie", 18, 5., .4, .6, 1., PRE), ("arbres", 34, 17, .6, 1., 1.5, PARC)], [("arbres", 9., 14, .7, 1.1, 1.5, PEUPLERAIE), ("arbres", 13, 17, .6, .9, 1.2, SAPINS), ("haie", 7., 3., .5, .5, .9, PRE), ("haie", 15, 2.6, .5, 1., 2., RIVAGE)]),   # le grand pré fleuri
    (2814, 2944, [("arbres", 8, 15, .7, .6, 1.05, PARC), ("haie", 5.6, 3.2, .45, .45, .8, FLEURETTES), ("arbres", 20, 14, .6, 1., 1.5, PARC), ("haie", 12, 4.5, .4, .5, .9, FLEURETTES)], [("arbres", 8.5, 17, .7, .6, 1.1, PARC), ("haie", 6., 3.2, .45, .45, .8, FLEURETTES), ("arbres", 19, 13, .6, 1., 1.5, PARC), ("haie", 21, 2.6, .5, 1., 2., FLEURS)]),   # le sable rose, un parc aux arbres dispersés
    # --- le troisième morceau : le coteau, le viaduc, le petit pont, le bois (d'après la vidéo, de 11 min 00 à 14 min 10)
    (2946, 3008, [("haie", 5.6, 3., .5, .45, .85, FLEURETTES), ("arbres", 9.5, 15, .7, .55, .95, PARC), ("haie", 13, 3.6, .5, .5, 1., PRE), ("arbres", 26, 13, .6, .9, 1.4, PARC)], [("haie", 5.4, 2.6, .5, .45, .9, FLEURETTES), ("arbres", 10, 14, .7, 1., 1.5, PARC), ("haie", 15, 2.4, .6, 1., 2., FLEURS), ("arbres", 19, 10, .7, 1., 1.5, BOIS_MELE)]),   # le sable, large et rose ; de jeunes arbres
    (3010, 3092, [("haie", 5.2, 1.9, .7, .45, .85, FLEURETTES), ("haie", 9.5, 2.4, .65, .5, .95, FLEURETTES), ("haie", 15, 3., .55, .55, 1., PRE), ("haie", 25, 3.4, .7, 1.4, 2.4, FLEURS), ("haie", 34, 2.6, .8, 1.8, 3., COUDRAIE), ("arbres", 40, 15, .6, .8, 1.3, PARC)], [BAS(4.4, .5, FLEURETTES), ("arbres", 8.5, 11, .75, 1., 1.6, CHENAIE), ("haie", 12, 2., .6, .9, 1.8, FLEURS), ("arbres", 15, 9, .7, 1., 1.6, BORD_EAU)]),   # le coteau en fleurs, des buissons ronds tout en haut
    (3094, 3158, [("haie", 3.8, 1.1, .8, .7, 1.2, {"epis": 4, "ombelle": 1.5, "sec": 1.5, "bouton": 1}), ("haie", 6.6, 1.5, .7, .8, 1.4, {"epis": 3, "ronce": 1.5, "genet": 1.2, "sec": 1}), ("haie", 13, 1.7, .85, 1.5, 2.6, COUDRAIE), ("arbres", 16, 8, .8, 1., 1.5, CHENAIE)], [BAS(3.4, .6, SOUSBOIS), ("haie", 5.2, 1.5, .75, .9, 1.6, RONCES), ("arbres", 7.6, 9, .85, 1.2, 1.7, CHENAIE), ("haie", 9.5, 2., .7, 1.2, 2.2, COUDRAIE), ("arbres", 14, 8, .7, 1.1, 1.6, BORD_EAU)]),   # la pente devient raide, de hautes herbes
    (3160, 3222, [("haie", 3.1, .9, .85, .5, .9, SOUSBOIS), ("haie", 4.6, 1.2, .8, .7, 1.3, {"tapis": 3, "ronce": 2, "houx": 1.4, "fougere": 1.5}), ("fins", 5.4, 5.5, .8, 8, 11.5, None), ("haie", 8.5, 1.6, .8, 1.2, 2.2, SOMBRE), ("arbres", 11, 8, .8, 1.1, 1.7, BOIS_MELE)], [BAS(3.2, .75, SOUSBOIS), ("fins", 4.6, 6., .75, 8, 11, None), ("haie", 5.8, 1.6, .7, 1., 1.8, COUDRAIE), ("arbres", 9, 8, .8, 1.1, 1.7, BOIS_MELE), ("haie", 11, 2.2, .6, 1.2, 2.2, RIVAGE)]),   # l'entrée du bois, le lierre au pied des troncs
    (3224, 3296, [("haie", 3.3, 1., .8, .6, 1.1, SECHE), ("haie", 5.2, 1.3, .8, .9, 1.7, SECHE), ("haie", 8., 1.6, .7, 1.1, 2., SECHE), ("fins", 7.5, 13, .7, 5.5, 8., None), ("haie", 13, 2.2, .7, 1.4, 2.6, COUDRAIE)], [BAS(3.4, .55, FLEURETTES), ("haie", 7.5, 2.6, .5, .5, .9, PRE), ("haie", 11, 3., .4, .7, 1.2, RIVAGE)]),   # la pente sèche ; à droite on a ouvert la vue : l'Allier et les arches
    (3298, 3331, [("haie", 3.6, 1.2, .75, .6, 1.2, RONCES), ("haie", 6., 1.5, .7, 1., 1.8, {"noisetier": 3, "buisson": 2, "ronce": 2})], [BAS(3.4, .4, SOUSBOIS)]),   # au pied de la grande arche
    (3333, 3404, [("haie", 3.3, 1.1, .8, .6, 1.2, SECHE), ("haie", 5.4, 1.4, .8, 1., 1.9, RONCES), ("fins", 6.6, 8, .8, 7, 10, None), ("haie", 10, 1.9, .7, 1.4, 2.4, COUDRAIE), ("arbres", 15, 10, .7, .9, 1.4, CHENAIE)], [BAS(3.3, .7, OURLET), ("haie", 4.8, 1.3, .8, 1.1, 2., COUDRAIE), ("fins", 6., 6., .8, 8, 11.5, None), ("arbres", 11, 9, .75, 1., 1.6, BORD_EAU)]),   # après l'arche : le coteau et ses buissons
    (3406, 3482, [("haie", 3.1, 1., .8, .5, .9, {"tapis": 1.6, "pervenche": 1.6, "fougere": 2, "ortie": 1.6, "ronce": .8}), ("fins", 4.8, 6.5, .85, 8, 11, None), ("haie", 6.2, 1.6, .7, .9, 1.7, SOMBRE), ("arbres", 9.5, 9, .8, 1.1, 1.6, CHENAIE)], [BAS(3.2, .7, SOUSBOIS), ("haie", 5.4, 1.2, .85, 1.3, 2.4, COUDRAIE), ("haie", 8., 1.7, .7, 1.6, 2.8, FLEURS), ("arbres", 13, 9, .7, 1., 1.6, BOIS_MELE)]),   # des troncs gainés de lierre, l'ombre et la lumière
    (3484, 3546, [("haie", 3.4, 1.1, .75, .6, 1.1, SECHE), ("haie", 6., 1.6, .7, .9, 1.8, SECHE), ("haie", 9.5, 2., .7, 1.3, 2.4, FLEURS), ("arbres", 13, 12, .7, .8, 1.3, VERGER)], [BAS(3.4, .7, PRE), ("arbres", 7., 7.5, .8, 1., 1.5, BOULAIE), ("haie", 9., 1.9, .6, .9, 1.7, RONCES), ("arbres", 14, 9, .7, 1., 1.6, BORD_EAU)]),   # une trouée : la pente en herbe sèche, des bouleaux
    (3548, 3600, [("haie", 3.3, 1.1, .8, .6, 1.2, RONCES), ("haie", 5.6, 1.4, .7, 1.1, 2., RONCES), ("fins", 6.5, 9, .8, 7, 9.5, None)], [BAS(3.4, .7, OURLET), ("arbres", 7.5, 9, .8, 1.1, 1.7, CHENAIE), ("haie", 9.5, 2.1, .7, 1., 2., COUDRAIE)]),   # vers le vieux mur
    (3602, 3622, [("haie", 4., 1., .85, .5, .9, {"epis": 4, "ombelle": 2, "ortie": 1, "bouton": 1}), ("haie", 6.5, 1.1, .85, .6, 1., {"epis": 4, "ombelle": 2, "ortie": 1.5}), ("haie", 9., 1.3, .7, .6, 1., {"epis": 3, "ortie": 2})], [("haie", 4.4, 1.2, .8, .5, .9, {"epis": 3, "ombelle": 3, "bouton": 1.5}), ("haie", 7., 1.6, .7, .7, 1.2, RIVAGE)]),   # le fossé, tout en hautes herbes
    (3625, 3688, [("haie", 3.4, 1.2, .7, .5, .9, {"sec": 3, "epis": 2, "tapis": 1.5}), ("arbres", 6.8, 7, .85, .8, 1.2, {"tilleul": 3, "aulne": 2, "frene": 1}), ("haie", 9., 1.8, .7, 1.1, 2., SOMBRE), ("arbres", 14, 9, .7, 1.1, 1.6, CHENAIE)], [BAS(3.4, .75, OURLET), ("haie", 5.4, 1.7, .6, .8, 1.5, FLEURS), ("fins", 6.4, 7.5, .8, 8, 11, None), ("arbres", 12, 8, .75, 1.1, 1.7, BOIS_MELE)]),   # un bouquet de tilleuls au bord
    (3690, 3764, [("haie", 3., .85, .9, .45, .8, {"tapis": 2.5, "pervenche": 2.5, "ortie": 1.5, "fougere": 1.5, "ronce": 1}), ("haie", 4.6, 1.1, .85, .5, .95, {"tapis": 4, "fougere": 2, "pervenche": 1.5}), ("fins", 5.2, 7, .85, 9, 12, None), ("arbres", 10, 8, .8, 1.2, 1.8, CHENAIE)], [BAS(3.1, .8, SOUSBOIS), ("fins", 4.7, 6.5, .8, 9, 12, None), ("haie", 6.8, 2.1, .6, .9, 1.7, SOMBRE), ("arbres", 10, 8, .8, 1.2, 1.7, BOIS_MELE)]),   # le tapis de lierre, sous les grands troncs
    (3766, 3842, [("haie", 3.3, 1.2, .7, .5, 1., {"fougere": 4, "sec": 2, "tapis": 1.5}), ("haie", 5.8, 1.9, .6, .9, 1.7, {"houx": 3, "noisetier": 2}), ("arbres", 8.5, 8, .85, 1.1, 1.7, {"hetre": 4, "chene1": 1, "frene": 1})], [BAS(3.4, .7, SOUSBOIS), ("haie", 5.4, 1.4, .75, 1.1, 2.1, {"aubepine": 2, "noisetier": 2, "baliveau": 3}), ("arbres", 9.5, 8.5, .8, 1., 1.6, BORD_EAU)]),   # des hêtres, les fougères
    (3844, 3914, [("haie", 3.2, 1., .8, .5, 1., {"tapis": 3, "ortie": 1.5, "fougere": 1}), ("fins", 5., 6., .85, 8, 11.5, None), ("haie", 7., 1.8, .7, 1.1, 2., RONCES), ("arbres", 11, 9, .8, 1.1, 1.6, CHENAIE)], [BAS(3.4, .6, OURLET), ("haie", 6., 3., .45, .6, 1.1, PRE), ("arbres", 11, 9, .8, 1.1, 1.6, BOIS_MELE), ("haie", 12.5, 2., .6, 1.2, 2.2, COUDRAIE)]),   # une petite clairière, un arbre tombé
    (3916, 3984, [("haie", 3.2, 1., .8, .5, .9, {"pervenche": 4, "tapis": 2.5, "fougere": 1}), ("haie", 5.2, 1.5, .7, .9, 1.6, SOMBRE), ("arbres", 8., 8, .85, 1.2, 1.8, CHENAIE)], [BAS(3.2, .75, SOUSBOIS), ("haie", 5.4, 1.6, .7, 1., 1.9, COUDRAIE), ("fins", 5.6, 8., .7, 9, 12, None), ("arbres", 12, 8, .8, 1.1, 1.7, PEUPLERAIE)]),   # la pervenche ; un tronc énorme à droite
    (3986, 4084, [("haie", 3.4, 1.1, .75, .5, 1., OURLET), ("haie", 5.4, 1.5, .75, 1., 1.9, COUDRAIE), ("fins", 6., 8, .8, 8, 11, None), ("arbres", 11, 9, .75, 1.1, 1.6, BOIS_MELE)], [BAS(3.4, .75, SOUSBOIS), ("haie", 5., 1.4, .75, .9, 1.7, RONCES), ("arbres", 8.5, 8, .8, 1.1, 1.7, CHENAIE), ("haie", 11, 2., .6, 1.2, 2.2, RIVAGE)]),   # les petites courbes
    # --- de 4 km à Saint-Yorre (d'après la vidéo, de 14 min 10 à 28 min 50)
    (4086, 4160, [("haie", 3.3, 1., .85, .4, .75, AIL), ("haie", 5., 1.3, .75, .5, .95, SOUSBOIS), ("fins", 6., 6.5, .8, 8, 11, None), ("arbres", 10.5, 8, .8, 1.1, 1.7, BOIS_MELE)], [BAS(3.3, .7, SOUSBOIS), ("fins", 5.4, 7, .8, 8, 11.5, None), ("haie", 7.4, 1.8, .7, 1.1, 2., COUDRAIE), ("arbres", 11, 9, .75, 1.1, 1.7, CHENAIE)]),   # le bois s'éclaircit, l'ail des ours commence
    (4162, 4236, [("haie", 3., .8, .95, .4, .7, AIL), ("haie", 4.6, 1., .9, .4, .75, AIL), ("haie", 7., 1.4, .75, .45, .9, AIL), ("fins", 6.6, 9, .8, 9, 12, None), ("arbres", 12, 9, .75, 1.2, 1.8, {"hetre": 3, "chene1": 2, "frene": 1})], [("haie", 3.2, 1.1, .8, .4, .8, AIL), ("haie", 5.6, 2., .6, .8, 1.5, RONCES), ("arbres", 8., 9, .8, 1.1, 1.6, PEUPLERAIE), ("haie", 11, 2.2, .6, 1.2, 2.2, COUDRAIE)]),   # le tapis blanc de l'ail des ours, sous le taillis clair
    (4238, 4312, [("haie", 3.2, 1., .8, .5, 1., {"tapis": 4, "ortie": 1.5, "pervenche": 1.5}), ("haie", 5.2, 1.6, .75, 1.1, 2., SOMBRE), ("arbres", 8., 9, .85, 1.1, 1.6, BOIS_MELE), ("arbres", 15, 9, .7, 1.2, 1.7, CHENAIE)], [BAS(3.2, .7, OURLET), ("fins", 4.9, 5.5, .85, 9, 12, None), ("haie", 6.8, 1.7, .7, .9, 1.7, SOMBRE), ("arbres", 11, 8, .8, 1.1, 1.7, BOIS_MELE)]),   # le lierre, le vieux tronc penché
    (4314, 4388, [("haie", 3.4, 1.3, .7, .45, .85, {"sec": 3, "fougere": 3, "tapis": 1.2}), ("haie", 6.4, 2., .55, .7, 1.4, {"fougere": 3, "sec": 2, "houx": 1}), ("arbres", 7.6, 8, .85, 1.2, 1.8, {"hetre": 5, "frene": 1}), ("arbres", 14, 9, .8, 1.2, 1.7, {"hetre": 3, "chene2": 2})], [BAS(3.4, .6, PRE), ("haie", 5.6, 1.3, .75, 1.2, 2.4, {"baliveau": 4, "noisetier": 2}), ("arbres", 10, 9, .75, 1., 1.5, BOULAIE)]),   # les hêtres, les feuilles mortes
    (4390, 4464, [BAS(3.3, .75, OURLET), ("haie", 4.9, 1.4, .85, 1.6, 2.8, COUDRAIE), ("haie", 7.2, 1.8, .8, 2., 3.4, COUDRAIE), ("arbres", 12, 9, .7, 1., 1.5, BOIS_MELE)], [BAS(3.6, .5, FLEURETTES), ("haie", 10, 2.6, .5, .6, 1.2, PRE), ("arbres", 13, 11, .7, 1., 1.6, PEUPLERAIE), ("haie", 15, 2.2, .6, 1.2, 2.2, RIVAGE)]),   # les noisetiers ; à droite, le gros platane tacheté
    (4466, 4522, [("haie", 5.4, 1.4, .8, .7, 1.3, {"tapis": 3, "ortie": 2, "ronce": 2}), ("fins", 7., 7, .8, 8, 11, None), ("arbres", 11, 9, .8, 1.1, 1.6, CHENAIE)], [BAS(3.5, .7, {"ortie": 2, "ombelle": 3, "epis": 2}), ("haie", 5.6, 1.6, .7, 1., 1.9, FLEURS), ("arbres", 9.5, 9, .75, 1., 1.6, BORD_EAU)]),   # avant la passerelle, le banc
    (4524, 4545, [("haie", 6.5, 1.3, .8, .7, 1.3, {"ortie": 2, "fougere": 3, "osier": 1.5}), ("haie", 9, 1.6, .7, 1.2, 2., RIVAGE)], [("haie", 5.4, 1.3, .8, .7, 1.2, {"roseau": 2, "ortie": 1.5, "fougere": 2}), ("haie", 8.5, 1.6, .7, 1., 1.9, RIVAGE)]),   # le ruisseau : fougères et osiers
    (4548, 4606, [("haie", 3.3, .9, .85, .5, .95, {"fougere": 5, "tapis": 2, "pervenche": 1.5}), ("haie", 5.2, 1.6, .75, 1.3, 2.4, COUDRAIE), ("arbres", 8.5, 8, .85, 1.1, 1.7, CHENAIE)], [("haie", 3.4, 1.1, .75, .5, 1., SOUSBOIS), ("fins", 6.4, 8, .8, 8, 11.5, None), ("arbres", 12, 9, .8, 1.1, 1.7, BOIS_MELE)]),   # le sous-bois frais ; à droite, le chemin de terre qui descend à l'eau
    (4608, 4680, [("haie", 3.2, 1., .85, .5, .9, {"pervenche": 5, "tapis": 2}), ("haie", 5., 1.7, .6, .8, 1.5, {"noisetier": 3, "fougere": 2}), ("fins", 5.8, 7, .8, 9, 12, None), ("arbres", 11, 8, .8, 1.2, 1.7, BOIS_MELE)], [BAS(3.3, .75, OURLET), ("haie", 5., 1.4, .8, 1.3, 2.4, COUDRAIE), ("arbres", 9, 8, .8, 1.1, 1.6, CHENAIE), ("arbres", 17, 9, .75, 1.2, 1.7, PEUPLERAIE)]),   # la pervenche, les troncs droits
    (4682, 4752, [BAS(3.3, .7, SOUSBOIS), ("haie", 4.8, 1.3, .85, .9, 1.7, RONCES), ("haie", 7., 1.7, .75, 1.3, 2.4, RONCES), ("arbres", 11, 9, .8, 1.1, 1.6, BOIS_MELE)], [("haie", 3.2, 1., .85, .45, .85, {"tapis": 5, "ortie": 1}), ("fins", 4.8, 5, .85, 9, 12.5, None), ("fins", 8., 5.5, .8, 9, 13, None), ("arbres", 13, 9, .75, 1.2, 1.7, PEUPLERAIE)]),   # les ronces ; à droite, une futaie sur le lierre
    (4754, 4830, [("haie", 3.6, 1.4, .65, .5, .95, FLEURETTES), ("haie", 7., 2.2, .55, .6, 1.1, PRE), ("arbres", 12, 10, .8, 1., 1.5, BOULAIE), ("haie", 15, 2., .7, 1.4, 2.4, FLEURS)], [BAS(3.3, .7, OURLET), ("haie", 5.2, 1.5, .75, 1.1, 2., SOMBRE), ("arbres", 8.5, 8, .85, 1.1, 1.7, CHENAIE)]),   # une petite clairière en fleurs
    (4832, 4905, [("haie", 3.2, 1., .8, .5, .95, SOUSBOIS), ("fins", 4.8, 6, .85, 8, 11.5, None), ("haie", 6.6, 1.6, .75, 1.4, 2.6, {"noisetier": 3, "baliveau": 3}), ("arbres", 11, 8, .8, 1.1, 1.6, CHENAIE)], [BAS(3.2, .75, SOUSBOIS), ("haie", 5., 1.6, .65, .8, 1.5, {"fougere": 3, "ronce": 2}), ("arbres", 7.8, 8, .85, 1.2, 1.7, {"hetre": 2, "frene": 3}), ("haie", 11, 2., .6, 1.2, 2.2, RIVAGE)]),   # le taillis
    (4907, 4980, [("haie", 3.1, .9, .85, .45, .85, {"tapis": 5, "fougere": 1.5}), ("haie", 4.8, 1.3, .8, .8, 1.5, SOMBRE), ("arbres", 7.6, 9, .8, 1.1, 1.6, BOIS_MELE)], [BAS(3.1, .7, OURLET), ("haie", 4.6, 1.3, .75, .9, 1.7, RIVAGE), ("fins", 4.6, 6.5, .8, 8, 11, None), ("arbres", 8., 11, .6, .9, 1.4, BORD_EAU)]),   # l'eau se rapproche, on la devine
    (4982, 5046, [("haie", 3.3, 1., .8, .5, 1., OURLET), ("haie", 5., 1.4, .8, 1.2, 2.2, FLEURS), ("fins", 6.4, 8, .8, 7.5, 10.5, None)], [("haie", 3.2, 1.4, .6, .4, .75, {"epis": 3, "ortie": 1.5, "roseau": 1}), ("fins", 4.2, 5.5, .8, 8, 11, None), ("haie", 5.4, 1.8, .55, .8, 1.5, RIVAGE)]),   # au ras de l'eau
    (5048, 5120, [("haie", 3.4, 1.5, .55, .4, .8, {"sec": 3, "fougere": 2}), ("haie", 6., 2., .5, .6, 1.2, {"sec": 3, "ronce": 1.5, "houx": 1}), ("fins", 5.4, 6.5, .8, 8, 11.5, None), ("arbres", 11, 9, .75, 1., 1.5, CHENAIE)], [("haie", 3.1, 1.6, .5, .4, .7, FLEURETTES), ("fins", 3.9, 3.6, .85, 8, 12, None), ("haie", 5., 2.2, .45, .7, 1.2, RIVAGE)]),   # la pente, ses feuilles mortes ; une rangée de troncs minces, l'eau juste derrière
    (5122, 5196, [("haie", 3.2, 1.2, .7, .45, .9, SECHE), ("haie", 5.4, 1.6, .65, .8, 1.5, SECHE), ("haie", 8.5, 2., .6, 1.2, 2.2, {"houx": 3, "noisetier": 2}), ("fins", 6.6, 11, .7, 7, 9.5, None)], [("haie", 3.2, 1.2, .65, .4, .8, {"epis": 3, "ombelle": 2, "bouton": 1}), ("fins", 4.1, 5., .8, 9, 12, None), ("haie", 5., 1.6, .6, .9, 1.7, {"osier": 4, "roseau": 2})]),   # l'herbe sèche, des troncs penchés
    (5198, 5270, [("haie", 3.2, 1., .85, .5, 1., {"fougere": 6, "tapis": 1.5}), ("haie", 5., 1.3, .75, .6, 1.2, {"fougere": 4, "ronce": 1.5, "noisetier": 1}), ("arbres", 8.5, 8, .85, 1., 1.6, {"frene": 3, "aulne": 3, "tilleul": 1})], [("haie", 3.3, 1.5, .6, .5, .9, {"roseau": 3, "epis": 2, "ortie": 1}), ("haie", 4.8, 1.8, .6, .9, 1.6, {"roseau": 4, "osier": 2}), ("arbres", 5.2, 19, .8, .7, 1., {"aulne": 1})]),   # les fougères de la pente ; les roseaux, l'eau grande ouverte
    (5272, 5345, [("haie", 3., .85, .9, .45, .85, {"tapis": 5, "pervenche": 1.5, "ortie": 1}), ("haie", 4.6, 1.3, .8, .9, 1.7, {"houx": 4, "tapis": 1.5}), ("fins", 5.2, 7, .85, 8, 11, None), ("arbres", 10, 9, .8, 1.1, 1.6, BOIS_MELE)], [("haie", 3.1, 1.1, .7, .4, .8, SOUSBOIS), ("fins", 3.9, 4.6, .8, 8.5, 12, None), ("haie", 5., 1.6, .6, .8, 1.5, RIVAGE)]),   # le lierre, les houx
    (5347, 5420, [BAS(3.3, .8), ("haie", 4.8, 1.3, .85, 1.4, 2.6, COUDRAIE), ("haie", 7.2, 1.8, .7, 1.5, 2.6, FLEURS), ("arbres", 12, 10, .7, .9, 1.4, CHENAIE)], [("haie", 3.2, 1.3, .65, .45, .85, PRE), ("haie", 4.8, 1.8, .5, .8, 1.4, {"ortie": 2, "osier": 2}), ("fins", 4.4, 13, .7, 8, 11, None)]),   # les noisetiers ; à droite, un gros buisson de lierre
    (5422, 5496, [("haie", 3.5, 1.3, .7, .5, 1., {"epis": 3, "sec": 2, "ombelle": 1.5}), ("haie", 6., 1.8, .6, .7, 1.3, {"rousse": 2, "epis": 3, "genet": .6}), ("fins", 7., 9, .8, 7, 10, None), ("arbres", 13, 10, .7, .9, 1.4, BOULAIE)], [("haie", 3.2, 1.2, .7, .45, .85, OURLET), ("fins", 4., 5.8, .8, 8, 11.5, None), ("haie", 5., 1.8, .55, 1., 1.8, {"osier": 5, "sureau": 1})]),   # la pente s'éclaire
    (5498, 5570, [("haie", 3.3, 1.1, .8, .6, 1.2, RONCES), ("haie", 5.4, 1.5, .75, 1., 1.8, RONCES), ("haie", 8.5, 2., .6, 1.2, 2.2, SECHE)], [("haie", 3.3, 1.4, .6, .4, .75, FLEURETTES), ("arbres", 5.4, 9, .8, .8, 1.2, {"aulne": 3, "saule": .6, "frene": 1.2, "bouleau2": .8}), ("haie", 5., 1.8, .5, .7, 1.3, RIVAGE)]),   # les ronces ; les aulnes
    (5572, 5648, [("haie", 3.6, 1.5, .6, .45, .9, {"epis": 4, "ombelle": 1.5, "bouton": 1.5}), ("haie", 6.5, 1.8, .6, .8, 1.5, {"rousse": 3, "ronce": 1.5, "epis": 2}), ("arbres", 12, 12, .7, .8, 1.3, VERGER)], [("haie", 3.2, 1.1, .7, .5, .9, {"ortie": 2, "epis": 2, "ombelle": 2}), ("fins", 4.2, 6.2, .8, 8, 11, None), ("haie", 5.2, 2., .5, .8, 1.5, {"roseau": 3, "osier": 2})]),   # l'herbe de la pente
    (5650, 5760, [("haie", 3.6, 1.4, .7, .7, 1.3, {"genet": 5, "epis": 1.5, "sec": 1}), ("haie", 5.6, 1.5, .8, 1.1, 2., {"genet": 5, "rousse": 1.5}), ("haie", 9., 2.1, .7, 1.2, 2.2, {"genet": 3, "buisson": 1.5, "ronce": 1.5}), ("arbres", 14, 13, .7, .9, 1.4, CHENAIE)], [("haie", 3.3, 1.8, .5, .4, .75, PRE), ("haie", 4.8, 2.4, .45, .7, 1.2, RIVAGE)]),   # les genêts en fleur ; à droite un grand chêne, et l'eau grande ouverte
    (5762, 5830, [("haie", 7.4, 1.3, .8, .7, 1.3, {"fougere": 3, "ronce": 2, "tapis": 2}), ("haie", 10, 1.7, .75, 1.1, 2., RONCES), ("arbres", 15, 9, .8, 1., 1.5, BOIS_MELE)], []),   # le belvédère
    (5834, 5900, [("haie", 3.5, 1., .85, .9, 1.7, SECHE), ("haie", 5.2, 1.4, .9, 1.7, 2.8, {"rousse": 2, "noisetier": 3, "buisson": 2}), ("haie", 7.4, 1.8, .8, 2., 3.2, COUDRAIE), ("arbres", 13, 10, .7, 1., 1.5, BOIS_MELE)], [("haie", 3.2, 1.2, .7, .5, .9, OURLET), ("fins", 4.3, 5.2, .8, 8, 12, None), ("haie", 5.2, 1.8, .6, .9, 1.6, RIVAGE)]),   # la haie haute et sèche
    (5902, 5975, [("haie", 3.3, 1., .8, .5, .9, SOUSBOIS), ("fins", 5.6, 6, .85, 9, 12, None), ("haie", 7., 1.6, .75, 1.2, 2.2, SOMBRE), ("arbres", 11, 8, .85, 1.1, 1.7, CHENAIE)], [BAS(3.3, .7, SOUSBOIS), ("fins", 4.8, 5.4, .85, 9, 12, None), ("haie", 6., 1.8, .6, .8, 1.5, RIVAGE), ("arbres", 8.5, 13, .6, 1., 1.4, BORD_EAU)]),   # le bois, l'eau verte entre les troncs
    (5977, 6050, [("haie", 3.4, 1.2, .75, .5, 1., OURLET), ("haie", 5.6, 1.5, .8, 1.2, 2.2, FLEURS), ("arbres", 10, 9, .8, 1., 1.5, BOIS_MELE)], [BAS(3.6, .6, PRE), ("haie", 7., 2., .55, .8, 1.5, {"osier": 3, "roseau": 2, "ortie": 1}), ("arbres", 13, 12, .6, .9, 1.3, BORD_EAU)]),   # le grand saule
    (6052, 6125, [("haie", 3.3, 1., .8, .5, 1., {"tapis": 3, "ortie": 1, "fougere": 2}), ("fins", 5.4, 7, .85, 8, 11, None), ("haie", 7., 1.7, .8, 1.3, 2.4, COUDRAIE), ("arbres", 12, 9, .8, 1.1, 1.6, CHENAIE)], [("haie", 5., 2.6, .5, .4, .8, FLEURETTES), ("haie", 10, 3.2, .45, .5, 1., PRE), ("arbres", 27, 10, .8, 1., 1.6, PEUPLERAIE), ("haie", 24, 2.2, .7, 1.2, 2.2, FLEURS)]),   # une clairière d'herbe, à droite
    (6127, 6200, [("haie", 3., .85, .9, .45, .85, {"tapis": 2.5, "pervenche": 2, "ortie": 1.5, "fougere": 1.5, "ronce": 1}), ("fins", 4.7, 5.5, .85, 9, 12.5, None), ("haie", 6.4, 1.6, .75, .9, 1.7, SOMBRE), ("arbres", 10, 8, .85, 1.2, 1.8, BOIS_MELE)], [("haie", 3.2, .9, .85, .45, .9, {"tapis": 4, "fougere": 2}), ("fins", 5., 6, .85, 9, 12, None), ("arbres", 9, 8, .8, 1.1, 1.7, CHENAIE), ("arbres", 18, 9, .75, 1.1, 1.6, BOIS_MELE)]),   # le bois, les troncs habillés de lierre
    (6202, 6268, [BAS(3.4, .75, OURLET), ("haie", 5.2, 1.5, .8, 1., 1.9, RONCES), ("arbres", 9., 8, .85, 1.1, 1.6, {"hetre": 3, "tilleul": 2, "frene": 1})], [BAS(3.4, .7, OURLET), ("haie", 5.2, 1.5, .75, .9, 1.7, {"noisetier": 3, "aubepine": 2}), ("arbres", 8.5, 8, .85, 1.1, 1.6, {"tilleul": 3, "chene2": 2})]),   # l'allée se dessine
    (6270, 6322, [BAS(3.8, .6, PRE), ("haie", 7., 2., .6, .8, 1.5, FLEURS), ("arbres", 11, 9, .8, 1., 1.5, CHENAIE)], [BAS(3.8, .6, FLEURETTES), ("haie", 9., 2.4, .5, .6, 1.2, PRE), ("arbres", 13, 11, .8, 1., 1.5, PARC)]),   # l'allée s'ouvre entre deux gros troncs, la lumière au bout
    (6324, 6352, [("haie", 5.4, 1.4, .75, .5, 1., {"epis": 3, "ombelle": 2, "ortie": 1}), ("haie", 9., 1.6, .75, .9, 1.7, RONCES), ("haie", 13, 2., .7, 1.2, 2.2, COUDRAIE)], []),   # la placette
    (6416, 6482, [("haie", 3.3, 1., .7, .35, .7, {"epis": 3, "sec": 2, "bouton": 1.5, "tapis": 1}), ("haie", 5.6, 2.6, .5, .6, 1.2, RONCES), ("haie", 8.5, 1.9, .7, .9, 1.7, {"ronce": 3, "rousse": 2, "buisson": 1.5}), ("fins", 11, 4.5, .85, 7, 10, None), ("haie", 13, 1.6, .85, 1.3, 2.4, {"noisetier": 3, "rousse": 2, "buisson": 1}), ("arbres", 15, 7, .85, .9, 1.4, CHENAIE)], [BAS(3.6, .55, PRE), ("haie", 6.5, 2.2, .5, .5, .95, {"epis": 4, "ombelle": 2, "sec": 1})]),   # la montée : le talus ocre, ses ronces, ses arbres en haut
    (6484, 6550, [("haie", 3.4, 1.1, .65, .35, .7, {"epis": 3, "sec": 2, "bouton": 1.5}), ("haie", 7., 2.6, .5, .6, 1.2, {"sec": 3, "rousse": 2, "ronce": 1}), ("fins", 10, 5.5, .8, 7, 10, None), ("arbres", 11, 8, .85, .9, 1.4, {"bouleau1": 2, "frene": 3})], [("haie", 4.6, 2.4, .5, .4, .8, FLEURETTES), ("haie", 8., 2.6, .5, .5, .9, PRE)]),   # le talus de terre ; à droite, la voie ferrée en contrebas, le hangar au loin
    (6552, 6612, [("haie", 4., 1., .85, .7, 1.3, {"sec": 5, "epis": 3}), ("haie", 6.5, 1.1, .85, .9, 1.6, {"sec": 5, "epis": 3, "rousse": 1}), ("haie", 10, 1.4, .8, .9, 1.7, {"sec": 5, "epis": 3}), ("arbres", 17, 6, 1., 1.1, 1.5, {"peuplier1": 2, "peuplier2": 2})], [("haie", 4.4, 1.5, .7, .7, 1.4, {"genet": 2, "epis": 2, "rousse": 1.5}), ("haie", 7.4, 1.9, .65, 1., 1.9, FLEURS)]),   # la friche de tiges sèches, une rangée de peupliers
    (6614, 6702, [("haie", 5., 3., .45, .4, .8, FLEURETTES), ("haie", 10, 3.6, .4, .45, .85, PRE), ("haie", 47, 2., .8, 1.4, 2.4, COUDRAIE)], [BAS(3.5, .7, OURLET), ("haie", 5.4, 1.4, .85, 1.5, 2.8, COUDRAIE), ("arbres", 9.5, 8, .85, 1.1, 1.6, BOIS_MELE), ("arbres", 17, 9, .75, 1.1, 1.6, CHENAIE)]),   # le pré et ses deux belles maisons
    (6704, 6768, [("haie", 3.3, 1., .8, .45, .9, {"fougere": 3, "tapis": 3}), ("fins", 4.8, 3.4, .85, 10, 14, None), ("fins", 8., 3.8, .85, 10, 14, None), ("arbres", 13, 8, .8, 1.2, 1.7, PEUPLERAIE)], [BAS(3.3, .75, SOUSBOIS), ("fins", 4.9, 3.8, .85, 10, 14, None), ("fins", 8.4, 4.2, .85, 10, 14, None), ("haie", 11, 1.8, .8, 1.4, 2.6, COUDRAIE), ("arbres", 14, 8, .8, 1.1, 1.6, BOIS_MELE)]),   # le bois de grands troncs minces
    (6770, 6806, [("haie", 3.6, 1.1, .75, .5, .95, OURLET), ("arbres", 7.5, 9, .8, 1., 1.5, {"hetre": 2, "tilleul": 2})], [("haie", 3.6, 1.1, .8, .6, 1.1, OURLET), ("haie", 5.4, 1.4, .85, 1.3, 2.4, FLEURS), ("arbres", 9.5, 8, .8, 1.1, 1.6, CHENAIE)]),   # le virage, on sort du bois
    (6808, 6898, [("arbres", 17, 17, .8, 1., 1.5, PARC), ("haie", 13, 5., .35, .4, .7, FLEURETTES)], [("arbres", 14, 13, .8, 1.1, 1.7, PARC), ("haie", 19, 1.8, .9, 1.6, 2.8, COUDRAIE), ("haie", 9, 4.4, .35, .4, .7, FLEURETTES)]),   # le parc : la pelouse, les boules de buis, le kiosque
    (6902, 6985, [("arbres", 20, 16, .8, 1., 1.5, {"tilleul": 2, "hetre": 2, "chene1": 1, "epicea1": 1}), ("haie", 9, 4.6, .4, .4, .7, FLEURETTES)], [("haie", 5.2, .8, 2., 1.25, 1.4, HAIE_TAILLEE), ("arbres", 11, 12, .85, 1.1, 1.6, PARC), ("haie", 17, 1.8, .85, 1.6, 2.8, FLEURS)]),   # la haie taillée ; les grands arbres du parc
    (6987, 7068, [("arbres", 9.5, 14, .8, .8, 1.3, {"tilleul": 3, "bouleau2": 2}), ("haie", 6., 3.6, .4, .4, .7, FLEURETTES), ("arbres", 24, 14, .7, 1., 1.5, PARC)], [BAS(4.8, .6, PRE), ("haie", 7.4, 1.6, .8, 1.2, 2.2, {"buisson": 3, "aubepine": 2, "houx": 1}), ("arbres", 11, 11, .8, 1., 1.6, PARC)]),   # pelouse et arbres ; à droite, des buissons
    (7072, 7150, [("haie", 7.5, 4., .4, .4, .7, FLEURETTES), ("arbres", 15, 8, .85, 1.1, 1.5, SAPINS), ("arbres", 26, 13, .7, 1., 1.5, PARC)], [("haie", 7.6, .8, 2., 1.3, 1.45, HAIE_TAILLEE), ("arbres", 21, 9, .8, 1., 1.5, BOULAIE)]),   # l'allée de platanes : des sapins derrière, une haie taillée à droite
    (7152, 7232, [("haie", 8., 1.7, .75, .9, 1.6, FLEURS), ("arbres", 14, 12, .8, .7, 1., VERGER), ("haie", 24, 1.8, .9, 1.7, 2.8, COUDRAIE)], [("haie", 8., 3.2, .45, .4, .75, PRE), ("haie", 13.6, 1.3, .85, .9, 1.7, {"tapis": 2, "ronce": 2, "houx": 2}), ("arbres", 21, 9, .8, 1.1, 1.6, CHENAIE)]),   # les fruitiers ; le mur clair au bout de l'herbe
    (7234, 7314, [("arbres", 13, 6, .95, 1., 1.35, SAPINS), ("haie", 7.6, 3.4, .45, .4, .75, FLEURETTES), ("arbres", 22, 12, .7, 1., 1.5, PARC)], [("haie", 7.6, 1.5, .8, .8, 1.5, {"aubepine": 3, "buisson": 2, "chataigne": 1}), ("arbres", 21, 8, .8, 1., 1.5, PEUPLERAIE)]),   # les grands sapins
    (7316, 7398, [("haie", 7.4, .8, 2., 1.15, 1.3, HAIE_TAILLEE), ("arbres", 13, 13, .8, .8, 1.2, {"tilleul": 2, "hetre": 1}), ("arbres", 24, 11, .75, 1., 1.4, PARC)], [("haie", 8., 3.2, .45, .4, .75, FLEURETTES), ("arbres", 11, 16, .8, .6, .8, VERGER), ("arbres", 21, 9, .8, 1.1, 1.6, CHENAIE)])]   # le portail au bout
SEULS = [(590, 9, "chene1", 1.5), (667, 7.3, "chene2", 1.35), (673, 8.4, "chene1", 1.45), (650, -19, "frene", 1.35), (800, 11.5, "peuplier1", 1.5), (806, 10.8, "peuplier2", 1.35), (812, 12.2, "peuplier1", 1.25), (858, 17, "saule", 1.15), (1322, -46, "chene2", 1.2), (1410, -9, "tilleul", 1.25), (1470, -12, "frene", 1.2), (1600, 13.5, "saule", 1.1),
         (1985, 8.6, "chene2", 1.45), (2150, 8.2, "peuplier1", 1.6), (2154, 9.6, "peuplier2", 1.4), (2224, -8.2, "epicea1", 1.45), (2424, -7., "tilleul", .62), (2733, -13, "epicea2", 1.5), (2738, -14.5, "epicea1", 1.2), (2850, -9, "tilleul", .8), (2876, 9.5, "frene", .9),
         (2990, 9., "chene2", 1.5), (3046, -27, "peuplier1", 1.7), (3126, 8., "chene1", 1.65), (3171, 6.8, "chene2", 1.5), (3352, 14, "saule", 1.05), (3428, -6.6, "chene1", 1.35), (3594, 8.6, "frene", 1.5), (3632, -7.2, "tilleul", 1.1), (3718, 7.2, "chene2", 1.7), (3800, -8.4, "hetre", 1.7), (3942, 7.4, "chene1", 1.95), (4010, -7.6, "frene", 1.5),
         (4276, -6.6, "chene2", 1.7), (4640, 7.6, "chene1", 1.6), (4800, -9, "chene2", 1.6), (5724, 5.4, "chene1", 1.05), (6012, 9.6, "saule", 1.5), (6606, -33, "tilleul", 1.15), (6641, -39, "bouleau1", 1.2), (6640, -27, "tilleul", .8), (6672, -34, "hetre", 1.2), (6664, -47, "chene2", 1.4), (6622, -46, "bouleau2", 1.25), (6636, 7.2, "chene2", 1.8), (6824, -16, "hetre", 1.7), (6940, -22, "chene1", 1.8), (6975, 10, "tilleul", 1.6), (7392, 9.5, "tilleul", 1.3), (7396, -8.5, "tilleul", .8)]   # les arbres qu'on reconnaît : (mètre, à droite de l'axe, lequel, sa taille)

# là où il n'y avait que de la pelouse (Kiki, 24/12 : « si des zones sont vides… ») : des fleurs et des herbes hautes par plages, des bouquets d'arbustes plus loin ; (du mètre, au mètre, le côté, à combien du milieu, tous les, combien, de, à, quoi)
PLUS = [(1388, 1498, 1, 5.2, 1.6, .8, .5, 1., PRE), (1388, 1498, 1, 9., 2.2, .7, .6, 1.2, FLEURETTES), (1388, 1498, -1, 5.4, 1.8, .7, .5, .9, PRE), (1567, 1624, 1, 5., 1.6, .75, .5, 1., PRE), (1567, 1624, 1, 8., 2.4, .7, .6, 1.1, FLEURETTES),
        (1694, 1780, 1, 4.8, 1.5, .8, .5, 1., PRE), (1694, 1780, 1, 8.5, 2.4, .6, .6, 1.1, FLEURETTES), (1694, 1780, -1, 4.6, 1.4, .8, .5, 1., PRE), (1694, 1780, -1, 9.5, 2.4, .6, 1., 1.9, FLEURS), (1784, 1886, 1, 4.6, 1.8, .7, .45, .9, PRE), (1784, 1886, -1, 5., 2., .6, .45, .9, FLEURETTES),
        (2702, 2810, -1, 4.4, 1.3, .85, .45, .8, FLEURETTES), (2702, 2810, 1, 4.4, 1.4, .8, .45, .8, FLEURETTES), (2702, 2810, -1, 8.4, 1.8, .75, .5, .95, PRE), (2716, 2806, -1, 25, 3., .7, 1.2, 2.3, FLEURS),
        (2816, 2942, -1, 4.2, 1.4, .8, .45, .8, FLEURETTES), (2816, 2942, 1, 4.3, 1.5, .8, .45, .8, FLEURETTES), (2816, 2942, -1, 15, 2.8, .65, 1.1, 2., FLEURS), (2816, 2942, 1, 13, 2.8, .65, 1., 1.9, FLEURS), (2948, 3006, -1, 4.1, 1.4, .8, .45, .8, FLEURETTES), (2948, 3006, 1, 4.1, 1.5, .8, .45, .85, FLEURETTES),
        (4560, 4604, 1, 15, 2.4, .7, .5, 1., PRE), (4560, 4604, 1, 8.5, 2.2, .7, .45, .9, OURLET), (6054, 6123, 1, 7.4, 1.8, .75, .45, .9, PRE), (6486, 6548, 1, 6., 1.6, .8, .5, .95, PRE), (6810, 6896, -1, 6.2, 1.9, .7, .4, .65, FLEURETTES), (6810, 6896, 1, 5.8, 1.9, .7, .4, .65, FLEURETTES), (6904, 7066, -1, 5.4, 2., .7, .4, .65, FLEURETTES)]
# ce qui est planté à dessein : au portillon de la maison, au bout du mur, près des bancs de pierre
SEULES = [(2335.2, -4.4, .8, "paquerette"), (2340.5, -2.75, .4, "paquerette"), (2343, -2.75, .4, "bouton"), (2354, -4.6, 1.5, "aubepine"), (2358, -5., 1.3, "sureau"), (2363, -4.8, 1.2, "aubepine"), (2368, -5.2, 1.4, "chataigne"), (2650.6, 4.4, .7, "ombelle"), (2660, 4.6, .8, "ombelle"), (2655, 4.9, .6, "bouton"), (5411, 4.6, 3.1, "houx"), (5412.6, 5.4, 2.6, "buisson"), (5409.2, 5.2, 2.4, "houx"), (5182, -5.2, 2.2, "houx"), (5183.4, -6., 1.7, "buisson")]
# les bois au loin : autour du village, et au-delà du bout du chemin
BOSQUETS = [(682, 2233, 45), (728, 2285, 54), (845, 2432, 60), (916, 2490, 60), (1007, 2567, 66), (1078, 2599, 60), (1133, 2655, 60)]   # dans la plaine à droite, entre le chemin et l'Allier ; une grande ouverture autour du petit pont
BOIS_LOIN = [[(320, 970, 30), (310, 1070, 40), (440, 1160, 30), (520, 1230, 40), (570, 1330, 50), (600, 1440, 50), (620, 1540, 50), (660, 1640, 50), (640, 1760, 60)],
             [(700, 1900, 50), (760, 2010, 60), (830, 2130, 60), (930, 2230, 60), (1040, 2330, 60), (1170, 2400, 60), (1280, 2500, 60), (1360, 2620, 60), (1420, 2760, 60), (1300, 2850, 50), *BOSQUETS, (520, 2440, 60), (640, 2560, 60), (780, 2680, 60)],
             [(1420, 2560, 60), (1560, 2700, 60), (1700, 2880, 60), (1820, 3030, 60), (1900, 3200, 60), (1980, 3320, 50), (1150, 2950, 60), (1290, 3130, 60), (1420, 3300, 60), (1560, 3500, 60), (1080, 2870, 50), (1640, 3620, 50)],
             [(2060, 3420, 60), (2150, 3560, 60), (2230, 3740, 60), (2300, 3920, 60), (2350, 4110, 60), (1700, 3700, 60), (1770, 3850, 60), (1830, 3990, 60), (1850, 4130, 60), (1660, 3560, 50)],
             [(2380, 4290, 60), (2390, 4470, 60), (2290, 4560, 50), (2360, 4800, 50), (2000, 4460, 60), (1920, 4580, 60), (1990, 4560, 50), (1880, 4760, 60), (1860, 4900, 60)],
             [(2330, 5010, 50), (2300, 5170, 60), (2220, 5330, 60), (2130, 5470, 60), (1940, 5080, 60), (1860, 5210, 60), (1790, 5340, 60), (1730, 5470, 60), (2100, 5660, 60), (1960, 5760, 60), (1800, 5760, 60)]]


def onde(u, d): return .5 + .5 * np.sin(u / 11.3 + 2.1 * np.sin(u / 29 + d) + d * 2.7) * (.75 + .25 * np.sin(u / 5.1 + d))   # de 0 à 1 : là où une haie est haute, là où elle s'abaisse


def massif(u, e): return .5 + .5 * np.sin(u / 1.9 + 1.8 * np.sin(u / 6.3 + 1.7 * e) + 3.1 * e)   # de 0 à 1 : là où les plantes basses se serrent, là où il n'y en a pas


def grouper(s, g, u, e, suite, plante):
    """règle (30/12) : ce qui est bas pousse par massifs, de tailles inégales, avec des vides ; posé un par un à pas régulier, le même coussin fait une échelle le long du chemin. plante : ce que s.plante attend ; g : son hasard à lui, le reste ne bouge pas"""
    x, z, l, qui, *fin = plante; m = massif(u, e)
    if g.random() > lisse(.3, .55, m): return
    _, _, w = s.place(u, e); a = g.uniform(-.6, .6); x, z = x - w[1] * a, z + w[0] * a; l *= g.uniform(.7, 1.3); suite.append((s.plante, (x, z, l, qui, *fin)))
    if g.random() < .85 * m: k = l * FLORE[qui][1] * g.uniform(.3, .5); t = g.uniform(0, 6.283); suite.append((s.plante, (x + k * np.cos(t), z + k * np.sin(t), l * g.uniform(.5, .8), qui, *fin)))


def suivre(s, arbre, morceau=0):
    """sème PAYSAGES : d'abord les vrais arbres ; renvoie de quoi semer le reste une fois leurs ombres faites"""
    h = np.random.default_rng(1892 + morceau); q = np.random.default_rng(5200 + morceau); suite = []
    for u, d, e, k in SEULS: part(u) == morceau and arbre(*s.place(u, d)[:2], e, k)
    for u0, u1, *cotes in PAYSAGES:
        if part(u0) != morceau: continue
        for sens, rangs in zip((-1, 1), cotes):
            for sorte, d, pas, garde, a, b, mel in rangs:
                fin = -1
                for u in np.arange(u0 + h.uniform(0, pas), u1, pas):
                    if u > fin: qui, fin = mel and tirer(h, mel), u + h.gamma(2.6, 2.6 if sorte == "haie" else 9)   # une espèce tient quelques mètres
                    o = onde(u, d * sens)
                    if h.random() > garde * (.62 + .5 * o if sorte == "haie" else 1): continue
                    x, z, w = s.place(u + h.uniform(-.35, .35) * pas, sens * (d + h.uniform(-.13, .13) * d)); g = a + (b - a) * np.clip(.75 * o + h.uniform(-.1, .4), 0, 1.1)
                    if sorte == "arbres": arbre(x, z, qui if h.random() < .7 else tirer(h, mel), h.uniform(a, b), .6)
                    elif sorte == "haie": p = (x, z, g, qui if h.random() < .8 else tirer(h, mel), h.uniform(.92, 1.08), .05, .4 if 3.5 < d < 7 else 0); grouper(s, q, u, d * sens, suite, p) if b < 1.35 and garde <= 1 else suite.append((s.plante, p))
                    else: p = h.uniform(-1., 1., 2); suite.append((s.fin, (x, z, h.uniform(a, b), p, h.uniform(.08, .16), d, "rameau", 5 if d < 12 else 4, 3.9)))
    return suite


def dessins(garder):
    """la planche des feuillages, prête à servir"""
    foret.PLANCHE = garder("planche-voie", ("planche.py", "dessins.png", "herbes.py", "voie_dessins.py"), bouquets); planche.H = voie_dessins.HAUT; return foret.PLANCHE


def ombres_des_objets(s, R, morceau):
    """règle (30/12) : un banc, une poubelle, une table, une borne ont une petite ombre à leur pied, du même côté que celle des arbres ; sans elle, ils flottent"""
    TAILLES = {"ronde": (.34, .85), "verte": (.34, .85), "bois": (.3, .85), "bac": (.4, .85), "table": (.95, .75), "borne feu": (.25, .9)}; L = voie_lieux.Long(R)
    for u, d, r, h in [(u, d, .85, .8) for u, d in voie_ouvrages.BANCS + voie_ouvrages.BELVEDERE + voie_sud.BANCS] + [(u, d, *TAILLES[q]) for q, u, d, _ in voie_ouvrages.MEUBLES + voie_sud.MEUBLES if d] + [(u, d, .55, .55) for u, d in voie_ouvrages.BLOCS] + [(voie_trace.PORTAIL + 9 + 6 * i, d, .24, .82) for i in range(5) for d in (-3.5, 3.5)] + [(*voie_sud.DISQUE, 1.2, 1.6)]:
        if part(min(u, voie_trace.PORTAIL)) != morceau: continue
        x, z = L.xz(u, d); l = 1.3 * h; s.p.ombre(x, z, -r - .8, l + r + .8, r + 1.2, lambda a, b: .7 * foret.douce(foret.ovale(a - .42 * l, b, .5 * l + r + .3, r + .3), 0, .8 * r + .1))


def semer(R, peint, garder, morceau=0, avant=None):
    """sème ce qui pousse le long d'un morceau, et le rend tel quel ; voie_verte.py en fait des paquets : près d'un changement de morceau, les deux décors montrent les mêmes plantes. avant : ce qui a poussé dans le morceau d'avant"""
    dessins(garder); S = ouvrages.Solides(); s = Plantes(R, peint, S); s.fines = ouvrages.Solides(); s.simples(); s.poses, s.pieds_fins = [], []; s.talus = np.random.default_rng(3100 + morceau); s.semblables, s.fortes = {}, {}; s.forme = np.random.default_rng(3200 + morceau); T = voie_ouvrages.terrains(R); sud = morceau > 2; sud and [a.extend(b) for a, b in zip(T, voie_sud.terrains(R))]; s.releve(*T); G = voie_trace.relief; s.large = R.eau(*np.meshgrid(np.arange(G.GX, G.GX + G.GL + 1, 5.), np.arange(G.GZ, G.GZ + G.GH + 1, 5.))).reshape(int(G.GH // 5) + 1, -1); h = s.h; A = []; U = 470; loin = lambda x, z: float(R.arbre.query((x, z))[0]); tout = voie_trace.trace.cKDTree(R.voie.P[:, :2]); mien = lambda P: part(tout.query(P)[1]) == morceau   # à qui est ce coin de pays
    voisins = {}   # les arbres déjà là, rangés par cases de 20 m
    for a in avant["A"] if avant else (): voisins.setdefault((int(a[0] // 20), int(a[1] // 20)), []).append(a)
    def arbre(x, z, e, k, serre=.72):   # un arbre ordinaire, s'il a la place
        r = k * {"chene": 3.6, "hetre": 2.8, "tilleul": 2.6, "bouleau": 1.7, **{n: a[0] for n, a in ARBRES.items()}}[e.rstrip("123")]
        i, j = int(x // 20), int(z // 20)
        if not ouverte(x, z) and all((x - p[0]) ** 2 + (z - p[1]) ** 2 > (serre * (r + p[4])) ** 2 for a in (-1, 0, 1) for b in (-1, 0, 1) for p in voisins.get((i + a, j + b), ())) and (not s.dedans(x, z) or s.bord(x, z) > 1.6 + r * .5) and s.eau(x, z) > .8 and s.vide(x, z, r * .8) and not s.enclos(x, z): A.append((x, z, k, e, r)); voisins.setdefault((i, j), []).append(A[-1]); return True
    def bosquet(x, z, l, w, n, mel, t): [any(arbre(x + l * np.sqrt(h.random()) * np.cos(q), z + w * np.sqrt(h.random()) * np.sin(q), h.choice(list(mel), p=np.array(list(mel.values())) / sum(mel.values())), t * h.uniform(.75, 1.25)) for q in h.uniform(0, 6.283, 6)) for _ in range(n)]
    RIVE_ = {"chene1": 2, "chene2": 2, "tilleul": 1.5, "hetre": 1.5, "bouleau1": 1, "bouleau2": 1, "frene": 1.5, "peuplier1": 1, "peuplier2": 1, "aulne": 2}
    # les arbres qu'on reconnaît : ceux des deux boucles, celui de la rive avant le club, le grand sombre derrière le chalet
    habilles = []
    for x, z, e, k in voie_sud.forces(R, morceau) if sud else (): A.append((x, z, k, e, 2.6 * k)); voisins.setdefault((int(x // 20), int(z // 20)), []).append(A[-1])
    for u, d, e, k in voie_sud.LIERRES if sud else (): part(u) == morceau and arbre(*s.place(u, d)[:2], e, k, .3) and habilles.append((*s.place(u, d)[:2], k))
    if not morceau: arbre(*R.c0, "tilleul", 1.15); s.fin(*facade((-9.5, 21.3))[0], 8.5, (-1.6, 1.2), .2, 8, feuillage=8, large=3.6); s.fin(*(facade((-9.5, 21.3))[0] + [.3, .2]), 7.5, (2.2, -.6), .14, 8, feuillage=5, large=3.3); arbre(*facade((67.5, -10.5))[0], "chene2", 1.75); arbre(*facade((93, -14))[0], "chene1", 1.7); arbre(*facade((103, -13))[0], "chene2", 1.6)
    for x, z, e, k in voie_ouvrages.arbres_de_la_rue(R) if morceau == 1 else (): arbre(x, z, e, k, .5)
    F = R.bords_eau[1].P[:, :2]; w = voie_trace.droite(F); ici = np.flatnonzero((R.arbre.query(F)[0] < 330) & mien(F))   # l'autre rive : trois rangs serrés, un rideau continu
    for rang, (d, pas, k) in enumerate(((-3.5, 5, 1.55), (-10, 6, 2.1), (-19, 8, 2.5))):
        for i in ici[::int(pas)]:
            if rang == 2 and loin(*F[i]) > 200: continue   # de si loin, deux rangs suffisent
            x, z = F[i] + w[i] * (d + h.uniform(-2, 2)); arbre(x, z, h.choice(list(RIVE_), p=np.array(list(RIVE_.values())) / sum(RIVE_.values())), k * h.uniform(.75, 1.25), .4)
    V = R.ville.P[:, :2]; w = voie_trace.droite(V)   # l'avenue, en haut du talus
    for i in () if morceau else np.flatnonzero((np.abs(V[:, 0] - 60) < 330) & (np.abs(V[:, 1] - 150) < 330))[::11]:
        for d in (2.65, -12):   # une rangée au bord du trottoir, une autre derrière la rue
            q = V[i] + w[i] * (d + h.uniform(-1, 1) * (.12 if d > 0 else 1)); e, k = h.choice(("tilleul", "hetre", "chene1")), h.uniform(1.3, 1.8); 77 < voie_trace.en_facade(*q)[0] < 90 and d > 0 or arbre(*q, e, k, .55)
    for x, z, l, w, n, k in () if morceau else ((100, 245, 20, 48, 34, 1.7), (142, 240, 10, 22, 14, 1.5), (148, 278, 8, 12, 6, 1.4), (192, 316, 13, 22, 22, 1.6), (208, 262, 10, 14, 10, 1.7), (192, 232, 12, 5, 5, 1.5), (120, 330, 16, 14, 10, 1.6), (166, 356, 12, 12, 9, 1.5), (-108, -82, 26, 14, 14, 1.6), (-50, -74, 12, 14, 9, 1.6)): bosquet(x, z, l, w, n, RIVE_, k)
    for x, z, n in BOIS_LOIN[morceau - 1] if morceau else ((-150, 180, 60), (-190, 40, 40), (-100, 260, 40), (-200, 330, 40), (150, 470, 70), (40, 520, 60), (-60, 580, 60), (-180, 640, 60), (-290, 700, 60), (-600, 880, 70), (-560, 960, 60), (-560, 760, 50), (-640, 740, 40), (-20, 860, 40), (120, 900, 60), (-420, 330, 60), (-560, 420, 60), (-900, 720, 40), (-420, 1180, 60), (-180, 1130, 60), (40, 1180, 60), (260, 980, 40), (260, 440, 30), (330, 120, 40), (240, 20, 40), (110, -120, 40), (-220, -210, 40), (-60, -230, 30)): bosquet(x, z, 70, 60, n // 3, RIVE_, 2.2)
    for u in () if morceau else np.arange(386, U, 5.5):   # le bois à gauche, quelques grands arbres à droite
        for d, k, garde in ((-7.5, 1.05, .9), (-13, 1.5, .9), (-21, 1.8, .8), (9, 1.2, .3), (17, 1.6, .45)):
            x, z, _ = s.place(u + h.uniform(-2, 2), d + h.uniform(-1.5, 1.5)); h.random() < garde and arbre(x, z, h.choice(list(RIVE_)), k * h.uniform(.8, 1.2), .5)
    for q in (voie_trace.ILES[:1], voie_trace.ILES[1:4], voie_trace.ILES[2:3] + voie_trace.ILES[4:], voie_trace.ILES[4:], (), (), ())[morceau]:   # seule la grande île a des arbres, quelques-uns, en son milieu ; les petites sont des bancs de galets (Kiki, 30/12)
        if np.ptp(q, 0).prod() < 6e4: continue
        a, b = q.min(0), q.max(0); G = h.uniform(a, b, (int((b - a).prod() / 420), 2)); G = G[(voie_trace.polygone(q, *G.T) < -21) & (R.arbre.query(G)[0] < 330) & (part(tout.query(G)[1]) == morceau)]; [arbre(x, z, h.choice(list(RIVE_), p=np.array(list(RIVE_.values())) / sum(RIVE_.values())), h.uniform(1., 1.7), .5) for x, z in G]
    for u, d, e, k in () if morceau else ((121, -8.6, "bouleau1", .95), (134, -10.4, "chene1", 1.), (147, -8.2, "frene", .85), (163, -10., "hetre", 1.), (178, -8.4, "bouleau2", 1.05), (191, -10.6, "aulne", 1.1), (206, -9., "chene2", .95), (222, -8.4, "bouleau1", 1.), (239, -9.6, "frene", 1.05), (257, -8.4, "hetre", .9), (274, -9.4, "bouleau2", 1.), (292, -8.8, "chene1", .95), (311, -9.2, "aulne", 1.)): arbre(*s.place(u, d)[:2], e, k, .5)   # au-dessus du talus, de vrais arbres entre les fins : toutes les cimes se ressemblaient (Kiki, 30/12)
    suite = suivre(s, arbre, morceau); g = np.random.default_rng(77 + morceau)
    G = voie_trace.relief; l, p = (2976, 3840) if morceau < 2 else (G.GL, G.GH); X, Z = np.meshgrid(np.arange(G.GX + 40, G.GX + l - 40, 40.), np.arange(G.GZ + 40, G.GZ + p - 40, 40.)); q = np.c_[X.ravel(), Z.ravel()] + g.uniform(-9, 9, (X.size, 2)); d = tout.query(q)[0]
    for x, z in q[(d > 235) & (d < 315) & (R.eau(*q.T) > 12) & mien(q)]: bosquet(x, z, 22, 18, 3, RIVE_, 2.2)   # règle : au loin, toujours une lisière, jamais le bord du pays
    K = R.bords_eau[0].P[:, :2]; w = voie_trace.droite(K); d, u = tout.query(K)   # règle : la rive n'est jamais nue ; ses buissons laissent voir l'eau
    for i in np.flatnonzero((d > 9) & (d < 95) & (u > 470) & (part(u) == morceau))[::2]:
        if g.random() < .15 + .75 * lisse(.35, .6, bruit(*K[i])): suite.append((s.plante, (*(K[i] - w[i] * g.uniform(.3, 2.2)), g.uniform(1.1, 2.3), tirer(g, RIVAGE), g.uniform(.94, 1.08), .08, 0)))
    for q in voie_trace.ILES:   # sur les îles, là où le gravier porte de l'herbe : des touffes sèches et des osiers bas ; ailleurs, rien que des galets
        G = g.uniform(q.min(0), q.max(0), (int(np.ptp(q, 0).prod() / 9), 2)); G = G[mien(G) & R.en_ile(*G.T) & (tout.query(G)[0] < 260)]; w = R.eau(*G.T) if len(G) else ()
        for (x, z), w_ in zip(G, w):
            c = s.lire(s.p.C, x, z) if s.dedans(x, z) else (128, 128, 128); vert = lisse(6, 24, c[1] - c[2]); coeur = lisse(11, 19, w_)
            if g.random() < .02 + .3 * vert * (1 - .45 * coeur): suite.append((s.plante, (x, z, g.uniform(.35, .9) * (1 + 1.3 * coeur), tirer(g, GREVE if coeur < .5 else RIVAGE), g.uniform(.94, 1.08), .08, 0)))
    if morceau: viaduc.ombre(peint, R)
    A = [a for a in A if loin(*a[:2]) < 325]   # plus loin, la lisière les cache
    s.cases = {}
    for x, z, k, e, _ in avant["A"] if avant else ():   # l'ombre des arbres d'avant tombe aussi dans cette fenêtre
        if s.dedans(x, z) and loin(x, z) < 130: s.ombre_arbre(x, z, k, e.rstrip("123"))
    for x, z, k, e, _ in A:
        for i in range(-1, 2):
            for j in range(-1, 2): s.cases.setdefault((int(x // 8) + i, int(z // 8) + j), []).append((x, z, k, e))
        if s.dedans(x, z) and loin(x, z) < 130: s.ombre_arbre(x, z, k, e.rstrip("123"))
    P = np.array([a[:2] for a in A]); D, Y = R.arbre.query(P)[0], R.hauteur(*P.T)
    for (x, z, k, e, _), y, d in zip(A, Y, D): s.arbre(x, z, k, e, y, d if d < 22 else max(d, 50))
    for i, ((x, z), k) in () if morceau else enumerate(zip(voie_ouvrages.PLATANES, voie_ouvrages.TAILLES)): s.platane(x, z, k, i)
    if sud:   # les platanes : le gros au bord du chemin, l'allée taillée ; puis le lierre sur les gros troncs
        for i, (u, d, k) in enumerate(voie_sud.ALLEE): part(u) == morceau and s.houppier(*s.place(u, d)[:2], *voie_sud.taille(k, i))
        u, d, k = voie_sud.PLATANE; part(u) == morceau and s.houppier(*s.place(u, d)[:2], *voie_ouvrages.platane(k, 41))
        for x, z, k in habilles: [s.manchon(x, z, s.sol(x, z) + h, 3.3, (.44 - .05 * i) * k) for i, h in enumerate((0, 2., 4.))]
    TALUS = {"tapis": 2.2, "fougere": 2.5, "ortie": 2, "pervenche": 1.5, "ronce": 1.6}, {"ronce": 3, "houx": 1.5, "tapis": 2, "fougere": 1, "buisson": 2}, {"houx": 2.5, "buisson": 3, "rousse": 1.5, "ronce": 2, "noisetier": 1}
    secs = lambda x, z: (lambda u: 3222 < u < 3405 or 3485 < u < 3580 or 5122 < u < 5200 or 5498 < u < 5760 or 6404 < u < 6570)(tout.query((x, z))[1])   # les pentes sèches du coteau
    marches = lambda x, z: (lambda a, b: 79.6 < a < 86.4 and b < -5.5 or 71 < a < 80 and -10.5 < b < -2)(*voie_trace.en_facade(x, z))   # l'escalier et la cabane
    # le talus : des arbres fins, par touffes de deux ou trois, qui se penchent vers la lumière jusqu'au-dessus du chemin ; lierre et broussailles à leur pied
    for u0, u1, pas in () if morceau else ((112, 170, 4.6), (170, 326, 3.6), (326, 350, 5.)):
        for u in np.arange(u0, u1, pas):
            d = -(3.3 + 6.5 * h.random() ** 1.2); x, z, w = s.place(u + h.uniform(-1, 1), d)
            for i in range(h.choice((1, 2, 3), p=(.45, .4, .15))):
                p = h.uniform(2.2, 5.6) * (1 if d > -7 else .7); X, Z = x + i * h.uniform(.4, .9), z + i * h.uniform(-.8, .8); marches(X, Z) or s.fin(X, Z, h.uniform(8.5, 12.5), (-w[1] * p + w[0] * h.uniform(-1.6, 1.6), w[0] * p + w[1] * h.uniform(-1.6, 1.6)), h.uniform(.07, .15), -d, feuillage=(6, 4, 3)[i])
    for u in () if morceau else np.arange(210, 324, 2.7):   # le rideau de la rive, l'eau derrière
        d = h.uniform(3.2, 6.); x, z, w = s.place(u + h.uniform(-.8, .8), d); p = h.uniform(-1.8, 1.4)
        if s.eau(x, z) > .4: s.fin(x, z, h.uniform(9, 13.5), (-w[1] * p + w[0] * h.uniform(-1.4, 1.4), w[0] * p + w[1] * h.uniform(-1.4, 1.4)), h.uniform(.07, .15), d, large=3.8)
    ombres_des_objets(s, R, morceau); [f(*v) for f, v in suite if f == s.fin]; s.penombre(); [f(*v) for f, v in suite if f != s.fin]; sud and [s.plante(x, z, l, e, h.uniform(.96, 1.05)) for x, z, l, e in voie_sud.plantations(R, morceau)]; B = ("buisson1", "buisson2", "buisson3")
    for u, d, g, e in [q for q in SEULES if part(q[0]) == morceau] if morceau else ((356, 8.5, .7, "ombelle"), (357, 9.4, .8, "ombelle"), (366, 10.5, .75, "ombelle"), (375, 6.2, .5, "bouton"), (363, 6.4, .45, "paquerette"), (369, 7.6, .45, "bouton"), (374, -5., .45, "bouton"), (377, -7.5, .5, "paquerette"), (355.5, -4.6, .45, "paquerette")): s.plante(*s.place(u, d)[:2], g, e)   # dans les deux terrains clos
    if not morceau:   # le verger, derrière le grillage : trois rangs de petits fruitiers, un sur deux en fleur ; une allée depuis le portillon
        f = np.random.default_rng(359)
        for d in (6.6, 11., 15.4):
            for u in (356.6, 361., 368.2, 372.6): (d, u) != (15.4, 372.6) and s.fruitier(*s.place(u + f.uniform(-.35, .35), d + f.uniform(-.3, .3))[:2], f.uniform(.85, 1.12), f)
    s.ampleur = 1.2   # serrées : espacées, elles faisaient des losanges posés sur l'herbe
    for u in () if morceau else np.arange(104, 347, .85):   # le talus, du pied jusqu'en haut : le lierre, sombre et bas, puis les broussailles
        for e, l0, l1, garde, ton in ((2.5, .7, 1.2, .8, 1.), (3.5, 1.1, 1.8, .85, .9), (4.8, 1.4, 2.3, .85, .84), (6.6, 1.7, 2.7, .8, .86), (8.8, 1.8, 3., .7, .92), (11.5, 2., 3.2, .5, .96)):
            if h.random() < garde * (.78 + .4 * bruit(u * 2.2, e * 9)): x, z, _ = s.place(u + h.uniform(-.6, .6), -(e + h.uniform(-.6, .9))); marches(x, z) or s.plante(x, z, h.uniform(l0, l1) * .8, tirer(h, TALUS[min(2, int(e / 3.2))]) if h.random() < .35 or bruit(u * 3.1, e * 23) > .5 else "buisson", ton * h.uniform(.9, 1.1), ombre=.4 if e < 5 else 0)
    s.ampleur = 1.
    for u in () if morceau else np.arange(112, 330, .8):   # la rive : une haie basse d'où l'on voit l'eau
        for e, l0, l1, garde in ((2.7, 1., 1.7, .85), (3.6, 1.7, 2.6, .95), (4.8, 2., 3., .85)):
            x, z, _ = s.place(u + h.uniform(-.5, .5), e + h.uniform(-.4, .5))
            if h.random() < garde * (.6 + .5 * bruit(u * 2.4 + 60, e * 7)) and s.eau(x, z) > -.1: s.plante(x, z, h.uniform(l0, l1) * .85, tirer(h, OURLET if e < 3 else RIVAGE if bruit(u * 2.9, e) > .42 else FLEURS), h.uniform(.98, 1.1), .08)
    for u in () if morceau else np.arange(98, 348, 2.4):   # et l'herbe haute, par plages, entre les buissons
        x, z, _ = s.place(u, -h.uniform(2.6, 6.5)); marches(x, z) or np.hypot(*s.pente(x, z)) > .3 or h.random() > .35 + .6 * lisse(200, 300, u) or s.plage(x, z, h.uniform(.9, 1.7), h.uniform(.5, .9), h.integers(5, 10), h.uniform(.5, .75), ("haute", "herbe")[h.integers(2)])
    for u in () if morceau else np.arange(383, U + 6, .9):   # le bout du chemin : une haie sauvage à gauche, plus basse à droite
        for e, l0, l1, garde in ((-3.4, 1., 1.7, .7), (-4.8, 1.6, 2.6, .85), (-6.6, 1.8, 3., .7), (3.6, 1., 1.6, .5), (5., 1.4, 2.4, .5)):
            x, z, _ = s.place(min(u, U - 1), e + h.uniform(-.5, .5)); u < U - 1 and h.random() < garde * (.4 + .9 * bruit(u * 1.7 + 31, e * 8)) and s.plante(x, z, h.uniform(l0, l1) * .85, tirer(h, OURLET if abs(e) < 3.7 else FLEURS if bruit(u * 2.3, 7) > .5 else COUDRAIE), h.uniform(.94, 1.08), .08)
    X, Z = np.meshgrid(np.arange(X0 + 4, X0 + COTE - 4, 2.3), np.arange(Z0 + 4, Z0 + COTE - 4, 2.3)); q = np.c_[X.ravel(), Z.ravel()] + h.uniform(-1, 1, (X.size, 2)); g = np.hypot(*(s.p.lire(v, *q.T) for v in (s.gx, s.gz))); q = q[(g > .3) & (R.arbre.query(q)[0] < 48) & (s.p.lire(s.p.w, *q.T) > 2) & (lambda u: u < 480 if not morceau else (u > 3150) & (part(u) == morceau))(R.voie.place(*q.T)[1])]   # règle : une pente raide n'est jamais nue
    for (x, z), d in zip(q, voie_trace.trace.cKDTree(np.array(s.poses)).query(q)[0] if len(q) else ()): d > 1.7 and h.random() < .8 and not marches(x, z) and s.plante(x, z, h.uniform(1.4, 2.6), tirer(h, SECHE if morceau and secs(x, z) else TALUS[2]), h.uniform(.8, .98), ombre=0)
    for a, b, n in () if morceau else ((facade((67.5, 9.2))[0], facade((84, .8))[0], 22), (facade((-34, 23.6))[0], facade((38, 11.2))[0], 16), (facade((80.5, -7.6))[0], facade((90, -9.5))[0], 9), (facade((-24, 11.6))[0], facade((-8, 5.5))[0], 6)):   # la haie après la terrasse, quelques buissons sur la rive de la cour, le pied de l'escalier
        for t in np.linspace(0, 1, n): x, z = a + (b - a) * t + h.uniform(-.7, .7, 2); s.eau(x, z) > .1 and s.plante(x, z, h.uniform(.9, 1.6), tirer(h, {"osier": 2, "roseau": 2, "buisson": 2, "aubepine": 1.5, "sureau": 1}), h.uniform(.98, 1.08))
    for i in ici[::4]:   # le pied du bois d'en face
        x, z = F[i] + voie_trace.droite(F)[i] * -h.uniform(.8, 2.2); l = h.uniform(2.6, 4.4); s.carte(x, voie_trace.EAU - .3, z, l * 1.3, l * .8, B[h.integers(3)], h.random(), ton=h.uniform(.82, .96))
    for u in () if morceau else np.arange(4, 40, 5.):   # les prés du bout
        for sd in (-1, 1):
            x, z, _ = s.place(u, sd * h.uniform(4, 13)); l = h.uniform(1.2, 2.4)
            if h.random() < .4 and s.eau(x, z) > 1: s.plante(x, z, l * .8, tirer(h, FLEURS))
    sorte = lambda x, z: "basse" if voie_trace.en_facade(x, z)[0] < 95 else "fleurs" if bruit(x + 90, z) > .72 and np.hypot(*s.pente(x, z)) < .3 else ("herbe", "herbe", "haute", "basse")[h.integers(4)]
    X, Z, _ = R.chemin; n = len(X); Hc = np.arctan2(np.roll(X, -1) - X, Z - np.roll(Z, -1)); cote = lambda i, e: (X[i % n] + np.cos(Hc[i % n]) * e, Z[i % n] + np.sin(Hc[i % n]) * e); sec = lambda x, z: s.dedans(x, z) and s.eau(x, z) > .4; I = np.flatnonzero(mien(np.c_[X, Z]))
    for i in I[::7]:   # l'herbe, en plages : au large seulement
        e = 3.2 + 22 * h.random() ** 1.4; x, z = cote(i + h.integers(7), h.choice((-1, 1)) * e)
        if not sec(x, z) or s.bord(x, z) < 1.2 or np.hypot(*s.pente(x, z)) > .5 or h.random() > .25 + .75 * lisse(.35, .62, bruit(x, z)): continue
        k = .55 + .75 * h.random() * (.5 + bruit(x, z)); L = (1.4 + 2.4 * k) * (1 + e / 45); s.plage(x, z, L, L * h.uniform(.42, .72), round(4 + 13 * k), h.uniform(.56, .8), sorte(x, z))
    T = []
    for _ in range(int(8.3 * len(I))):   # les petites touffes devant la roue
        x, z = cote(I[h.integers(len(I))], h.choice((-1, 1)) * (1.2 + 15 * h.random() ** 1.6))
        if s.dedans(x, z) and s.bord(x, z) > .3 and h.random() < .1 + .4 * lisse(.3, .8, bruit(x + 31, z + 12)): T.append((x, s.sol(x, z) - .02, z, *(np.array([1, .63]) * h.uniform(.28, 1.1)), h.choice((0, 1, 6, 7), p=(.42, .45, .06, .07))))
    T = np.array(T); T = T[(R.eau(T[:, 0], T[:, 2]) > .3) & np.array([s.bord(x, z) > .45 * l and not voie_ouvrages.sur_cale(x, z, l * .5) for x, _, z, l in T[:, :4]])]; g = np.random.default_rng(27 + morceau); T[(T[:, 5] < 2) & (g.random(len(T)) > .72), 5] = 4; s.pieds(g)   # un peu d'herbe rase, et le pied des gros arbres
    s.h = h = np.random.default_rng(4100 + morceau)   # ce qui s'ajoute après coup a son propre hasard : le reste ne bouge pas
    for x, z, l, e in voie_ouvrages.plantes_de_la_rue(R) if morceau == 1 else (): s.plante(x, z, l, e, h.uniform(.96, 1.05))
    for u0, u1, sens, d, pas, garde, a, b, mel in PLUS:
        fin = -1
        for u in np.arange(u0 + h.uniform(0, pas), u1, pas) if part(u0) == morceau else ():
            if u > fin: qui, fin = tirer(h, mel), u + h.gamma(2.4, 3.)
            o = onde(u + 40, d * sens); x, z, _ = s.place(u + h.uniform(-.4, .4) * pas, sens * d * (1 + h.uniform(-.2, .2)))
            if h.random() < garde * (.35 + .9 * o):
                p = (x, z, a + (b - a) * np.clip(.7 * o + h.uniform(-.1, .4), 0, 1.1), qui if h.random() < .8 else tirer(h, mel), h.uniform(.94, 1.08), .05, 0); L = []; grouper(s, g, u, d * sens, L, p) if b < 1.35 else L.append((s.plante, p)); [f(*v) for f, v in L]
    V = lambda v: (*(a.astype("f4") for a in v.tableaux()), v.fondus().astype("f4")) if v.T else None
    return dict(A=A, cartes=s.cartes, touffes=T, troncs=V(S), fines=V(s.fines), marques=V(s.marques), om=np.round(s.p.om * 255).astype("u1"))


def coins():
    """le contour de chaque dessin ; les buissons et l'herbe : une case droite"""
    s = Plantes.__new__(Plantes); s.coins = {k: foret.contour(k) for k in planche.DESSINS}; s.simples(); return s.coins


def deposer(paquet, moissons, pres, arbres):
    """les moissons de tous les morceaux, dans le paquet d'un seul : pres(x, z, d) dit ce qui est à moins de d mètres de ce qu'on y roule ; arbres(x, z) : assez près pour lisser les contours"""
    C = {k: [v for m in moissons for v in m["cartes"][k]] for k in moissons[0]["cartes"]}; x, z, a = (np.array(C[k]) for k in ("x", "z", "a")); g = np.flatnonzero(pres(x, z, np.where(a > HAUTE, 1000, BASSE))); s = Plantes.__new__(Plantes); s.cartes = {k: [v[i] for i in g] for k, v in C.items()}; s.coins = coins()
    T = np.concatenate([m["touffes"] for m in moissons]); T = T[pres(T[:, 0], T[:, 2], 85)]; k = len(T); r4 = lambda v: np.repeat(v, 4, 0)
    paquet.maille("touffes", 0, {"position": r4(T[:, :3]), "aC": np.c_[np.tile([[-.5, 0], [.5, 0], [.5, 1], [-.5, 1]], (k, 1)), r4(T[:, 5:])], "aS": r4(T[:, 3:5])}, np.arange(k)[:, None, None] * 4 + np.array([[0, 1, 2], [0, 2, 3]]), portee=62)
    paquet.basses = np.array(s.cartes["a"]) <= HAUTE; foret.feuillages(s, paquet); L = []
    for noms, portee in ((("troncs",), TRONC), (("fines", "marques"), PORTEE)):   # marques : ce qui est dessiné sur l'écorce des bouleaux ; pas de contour à lisser
        M = [(m[n], n != "marques") for n in noms for m in moissons if m[n]]; T0, C0, F0 = (np.concatenate(v) for v in zip(*(m for m, _ in M))); trait = np.concatenate([np.full(len(m[0]), t) for m, t in M]); q = pres(T0[:, 0, 0], T0[:, 0, 2], portee + 60); T0, C0, F0, trait = T0[q], C0[q], F0[q], trait[q]; L.append((T0[trait], C0[trait])); K = emballage.octets(np.c_[C0.reshape(-1, 3), np.repeat(F0, 3)] * 255); q = np.c_[np.round(T0.reshape(-1, 3) * 500), K].astype(np.int64); _, a, v = np.unique(q, axis=0, return_index=True, return_inverse=True); paquet.maille("troncs", -1, {"position": T0.reshape(-1, 3)[a], "pigment": K[a]}, v.ravel(), portee)
    T0, C0 = (np.concatenate(v) for v in zip(*L)); paquet.maille("lisseAretes", 21, *emballage.aretes(T0, C0.mean(1), arbres), portee=60)
    return dict(cartes=len(g), touffes=k, troncs=len(T0))
