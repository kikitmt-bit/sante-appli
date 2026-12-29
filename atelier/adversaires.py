"""Fabrique coureur/adversaires.gz : les cyclistes qu'on croise, allégés.   python atelier/adversaires.py   (~40 s ; à refaire si figurine.js, velopop.js ou coureur.js changent)

Un adversaire est un vrai cycliste du jeu, photographié en volume dans une page sans fenêtre (adversaires.js) : son corps et son vélo n'y font plus qu'une forme, et ses
gestes sont enregistrés une fois pour toutes. Les habitués de la route (GENS) ont chacun leur fichier, coureur/gens-….gz, lu seulement quand le tirage les choisit :
python atelier/adversaires.py gens [nino …]. Le jeu n'a plus qu'à les relire (code/cycliste/adversaire.js). Les couleurs ne sont pas dans la forme : chaque point sait seulement
de quelle pièce il est, donc un même modèle change de maillot, de peau et de vélo sans rien refabriquer.
    MODELES    les silhouettes : une tenue, un vélo, une façon de se tenir, quatre dessins de maillot
    POSTURES   les vélos sur lesquels les gestes sont enregistrés"""
import base64, hashlib, pickle, sys, time
from pathlib import Path
import numpy as np
import emballage

ICI = Path(__file__).resolve().parent; SORTIE = ICI.parent / "coureur/adversaires.gz"; N = 24   # N : les poses d'un tour de manivelle
TEINTES = 64   # les couleurs différentes d'un modèle, au plus (TEINTES_ADV d'adversaire.js : le même programme sert à tous)
ROUTE = dict(cadre="route", guidon="cintre", selle="course", pneus="noir", largeur="route", compteur="gps", regrouperJantes=True, finitionPuys=True)
CORPS = dict(profilBD="sport", haut="maillot", bas="cuissard", tete="route", lunettes="sport", coiffure="courte", barbe="aucune", chaussettes="hautes", chaussures="velo", gants="mitaines", yeux="normaux", sourcils="normaux", bouche="neutre", extras=[])
POSTURES = {"sport": dict(ROUTE, position="sport", roues="batons3", extras=[]), "aero": dict(ROUTE, position="course", roues="batons3", extras=[]), "droit": dict(ROUTE, cadre="vtt", largeur="vtt", guidon="plat", position="droite", roues="branches5", extras=[])}
MODELES = {   # posture, corps, vélo, dessins du maillot (quatre au plus)
    "rouleur": ("sport", {}, dict(roues="batons3", extras=["bidon"]), ["bandes", "flancs", "uni", "bicolore"]),
    "grimpeuse": ("sport", dict(bouche="souriante", profilBD="fin", coiffure="queue", chaussettes="basses"), dict(roues="branches5", extras=["bidon"]), ["flancs", "bandes", "uni", "bicolore"]),
    "fusee": ("aero", dict(sourcils="fronces", bouche="bourrue", profilBD="fin", haut="long", tete="aero", gants="longs"), dict(roues="pleine", extras=[]), ["bicolore", "flancs", "bandes", "uni"]),
    "costaud": ("sport", dict(sourcils="epais", bouche="travers", profilBD="solide", barbe="courte"), dict(roues="branches5", extras=["bidon", "sacoche"]), ["bandes", "bicolore", "flancs", "uni"]),
    "randonneuse": ("droit", dict(yeux="malicieux", bouche="souriante", profilBD="fin", haut="long", coiffure="longue", extras=["sac"]), dict(roues="branches5", extras=["bidon"]), ["bandes", "bicolore", "uni", "flancs"]),
    "promeneur": ("droit", dict(yeux="fatigues", sourcils="leve", bouche="travers", profilBD="solide", bas="short", chaussures="baskets", lunettes="aucune", gants="aucun", chaussettes="basses"), dict(roues="batons3", extras=["sacoche"]), ["uni", "bandes", "flancs", "bicolore"]),
}


# les habitués de la route : qui ils sont (corps, vélo, vraies couleurs) ; ce qu'ils font : code/course/gens.js. Personne de réel, ni par le nom, ni par le visage, ni par le maillot
C = lambda a, b, j="#1C1C22", s="#1C1C22", g="#1C1C22", p="#F2C230": dict(cadre=a, cadre2=b, jante=j, selle=s, guidoline=g, pneu=p)
CREME, NOIR, CUIR, ACIER = "#F5E9CA", "#1C1C22", "#8A5230", "#C9CED6"
GENS = {
    "gilbert": (dict(sourcils="fronces", bouche="effort", nez="droit", profilBD="solide", barbe="courte", tete="aero", tete_couleur="#D7F23A", lunettes="ski", haut="long", motif="eclair", couleurs=["#D7F23A","#E9579B",NOIR], bas="cuissard", bas_couleurs=[NOIR,"#E9579B"], chaussettes="hautes", chaussettes_couleur="#E9579B", chaussures="velo", chaussures_couleur="#D7F23A", gants="longs", gants_couleur="#E9579B", extras=["dossard"]),
      dict(cadre="aero", finition="cameleon", roues="pleine", pneus="couleur", guidon="chrono", position="course", couleurs=C("#E9579B","#D7F23A","#1C1C22","#D7F23A","#D7F23A","#D7F23A"), extras=["bidon","fanion"])),
    "marcel": (dict(yeux="fatigues", sourcils="epais", bouche="bourrue", nez="large", oreilles="grandes", profilBD="solide", barbe="brosse", cheveux="#6A4228", tete="casquette", tete_couleur="#24406E", lunettes="aucune", haut="chemise", motif="uni", couleurs=["#8FB4DC","#F2C230","#F2C230"], bas="pantalon", bas_couleurs=["#24406E","#F2C230"], chaussures="souliers", chaussures_couleur="#3A2A1E", gants="aucun", extras=[]),
      dict(cadre="ville", guidon="retour", position="droite", roues="rayons", pneus="noir", selle="cuir", couleurs=C("#F2C230","#24406E",ACIER,CUIR,CUIR), extras=["sacoches","sonnette","lampes"])),
    "sami": (dict(yeux="malicieux", bouche="dents", profilBD="fin", peau="#8A5636", cheveux="#2A1E18", coiffure="afro", tete="envers", tete_couleur="#3FC1A8", lunettes="aucune", haut="veste", motif="uni", couleurs=["#2B3240","#3FC1A8","#3FC1A8"], bas="pantalon", bas_couleurs=["#3A3D46",NOIR], chaussures="baskets", chaussures_couleur="#F2F0E8", gants="mitaines", extras=["caisse"]),
      dict(cadre="gravel", guidon="plat", position="sport", roues="batons3", pneus="flancs", couleurs=C(NOIR,"#3FC1A8",NOIR,NOIR,"#3FC1A8","#3FC1A8"), extras=[])),
    "lucie": (dict(yeux="malicieux", bouche="souriante", nez="retrousse", marques=["rousseur"], profilBD="fin", cheveux="#C8442E", coiffure="longue", tete="paille", lunettes="rondes", haut="long", motif="fleurs", couleurs=[CREME,"#C93B2E","#C93B2E"], bas="salopette", bas_couleurs=["#4E7A46","#C9D6A8"], chaussures="souliers", chaussures_couleur="#8A5230", gants="aucun", extras=["foulard"]),
      dict(cadre="ville", guidon="retour", position="droite", roues="rayons", pneus="ivoire", selle="cuir", couleurs=C("#9AD0C2",CREME,CREME,CUIR,CUIR), extras=["cageot","sonnette"])),
    "titi": (dict(yeux="percants", sourcils="fronces", bouche="langue", oreilles="decollees", profilBD="fin", peau="#D49A6E", cheveux="#2A1E18", tete="casquette", tete_couleur="#F2F0E8", lunettes="sport", haut="maillot", motif="pois", couleurs=["#F2F0E8","#E8702C","#E8702C"], bas="cuissard", bas_couleurs=["#E8702C","#F2F0E8"], chaussettes="basses", chaussettes_couleur="#F2F0E8", chaussures="velo", chaussures_couleur="#E8702C", gants="mitaines", gants_couleur="#F2F0E8", extras=[]),
      dict(cadre="route", roues="branches5", pneus="flancs", position="sport", couleurs=C("#F2F0E8","#E8702C","#E8702C","#E8702C","#F2F0E8","#E8702C"), extras=[])),
    "augustin": (dict(yeux="fatigues", sourcils="leve", bouche="neutre", nez="busque", profilBD="sport", barbe="guidon", cheveux="#6A5A48", tete="boudins", tete_couleur="#8A5E3A", lunettes="autrefois", haut="pull", motif="bandes", couleurs=["#B8A886","#5E4A36","#5E4A36"], bas="golf", bas_couleurs=["#6E6250","#4A3E30"], chaussettes="hautes", chaussettes_couleur="#D8CBAA", chaussures="souliers", chaussures_couleur="#4A3222", gants="aucun", extras=["boyau"]),
      dict(cadre="ancien", finition="rouille", avant="ancienne", selle="cuir", guidon="moustache", position="sport", roues="rayons", pneus="creme", couleurs=C("#5B6350","#B8A886","#A8926A",CUIR,CUIR), extras=["lampes","valise"])),
    "nino": (dict(yeux="normaux", bouche="dents", nez="petit", marques=["pansement"], profilBD="fin", cheveux="#B87A3A", coiffure="meche", tete="route", tete_couleur="#3A63C8", lunettes="aucune", haut="maillot", motif="eclair", couleurs=["#3A63C8","#F2C230","#D8342C"], bas="short", bas_couleurs=["#D8342C","#F2C230"], chaussettes="depareillees", chaussettes_couleur="#F2C230", chaussures="baskets", chaussures_couleur="#D8342C", gants="aucun", extras=["cape"]),
      dict(cadre="bmx", taille="petites", guidon="bmx", roues="batons3", pneus="crampons", position="droite", couleurs=C("#D8342C","#F2C230","#F2C230",NOIR,NOIR), extras=["moulin"])),
}
# autre chose qu'un vélo, très rarement (ENGINS de code/course/gens.js) : l'engin (dessiné dans adversaires.js), ses couleurs, son conducteur
ENGINS = {
    "trottinette": (dict(yeux="percants", sourcils="leve", bouche="travers", nez="petit", marques=["boucle"], profilBD="fin", peau="#EDBB94", cheveux="#6A4228", coiffure="queue", tete="bonnet", tete_couleur="#D84D37", lunettes="aucune", haut="veste", motif="uni", couleurs=["#F2B83A", "#F5E9CA", "#D84D37"], bas="pantalon", bas_couleurs=["#4A6FA5", "#24354B"], chaussettes="basses", chaussures="baskets", chaussures_couleur="#D84D37", gants="aucun", extras=["sac"]), ["#2FA8A0", "#F5E9CA", NOIR]),
    "mobilette": (dict(yeux="malicieux", sourcils="epais", bouche="souriante", profilBD="sport", peau="#EDBB94", barbe="courte", cheveux="#2A1E18", coiffure="longue", tete="boudins", tete_couleur="#A9653A", lunettes="autrefois", haut="pull", motif="uni", couleurs=["#E8DCC0", "#F5E9CA", "#C93B2E"], bas="pantalon", bas_couleurs=["#3A4A6A", NOIR], chaussettes="basses", chaussures="souliers", chaussures_couleur="#4A2C1B", gants="longs", gants_couleur="#4A2C1B", extras=["guitare", "echarpe"]), ["#8CC3C9", "#F5E9CA"]),
}


def formes():
    """la liste des formes simples de la lumière : leurs places au repos sont enregistrées avec chaque posture"""
    s = (ICI.parent / "code" / "cycliste" / "lumiere.js").read_text(encoding="utf-8"); return s[s.index("const FORMES"):s.index("/* fondre")].encode()


def photographier_gens(noms):
    """gardés dans dist/, chacun tant que lui et le cycliste du jeu ne changent pas"""
    code = b"".join(f.read_bytes() for f in sorted((ICI.parent / "coureur").glob("*.js"))) + (ICI / "adversaires.js").read_bytes() + formes(); d = ICI.parent / "dist"
    cle = {n: d / f"gens-{n}-{hashlib.md5(code + repr((GENS.get(n) or ENGINS[n], N)).encode()).hexdigest()[:10]}.pkl" for n in noms}; a_faire = [n for n in noms if not cle[n].exists()]
    if a_faire:
        sys.path.insert(0, str(ICI.parent / "outils")); import essai
        with essai.ouvrir("leger=1&diag=1") as (p, _):
            p.evaluate((ICI / "adversaires.js").read_text(encoding="utf-8"))
            for n in a_faire:
                corps, velo = GENS.get(n) or ENGINS[n]; f = dict(corps=dict(CORPS, **corps), velo=dict(ROUTE, **velo)) if n in GENS else dict(corps=dict(CORPS, **corps), engin=n, teintes=velo); r = p.evaluate("async ([f,n])=>[await ATELIER_ADV.postureEngin(f,n),await ATELIER_ADV.modeleEngin(f)]", [f, N]) if n in ENGINS else p.evaluate("async ([f,n,m])=>[await ATELIER_ADV.posture(f,n,true),await ATELIER_ADV.modele(f,[m])]", [f, N, corps.get("motif", "uni")])
                assert not p.evaluate("__erreurs.length"), p.evaluate("__erreurs"); [v.unlink() for v in d.glob(f"gens-{n}-*.pkl")]; cle[n].write_bytes(pickle.dumps(r))
    return {n: pickle.loads(cle[n].read_bytes()) for n in noms}


def photographies():
    """gardées dans dist/ tant que le cycliste du jeu et les listes ci-dessus ne changent pas"""
    cle = hashlib.md5(b"".join((ICI.parent / f).read_bytes() for f in ["atelier/adversaires.js", *sorted(str(f.relative_to(ICI.parent)) for f in (ICI.parent / "coureur").glob("*.js"))]) + formes() + repr((POSTURES, MODELES, CORPS, N)).encode()).hexdigest()[:10]; c = ICI.parent / "dist" / f"adversaires-{cle}.pkl"
    if not c.exists(): r = photographier(); [v.unlink() for v in c.parent.glob("adversaires-*.pkl")]; c.write_bytes(pickle.dumps(r))
    return pickle.loads(c.read_bytes())


def photographier():
    sys.path.insert(0, str(ICI.parent / "outils")); import essai
    with essai.ouvrir("leger=1&diag=1") as (p, _):
        p.evaluate((ICI / "adversaires.js").read_text(encoding="utf-8"))
        P = {k: p.evaluate("([v,n])=>ATELIER_ADV.posture({velo:v,corps:{}},n)", [v, N]) for k, v in POSTURES.items()}
        M = {k: p.evaluate("([c,v,m])=>ATELIER_ADV.modele({corps:c,velo:v},m)", [dict(CORPS, **c), dict(POSTURES[q], **v), m]) for k, (q, c, v, m) in MODELES.items()}
        assert not p.evaluate("__erreurs.length"), p.evaluate("__erreurs")
        return P, M, [p.evaluate("b=>ATELIER_ADV.temoins(b)", b) for b in (False, True)]


lire = lambda s, t="f4": np.frombuffer(base64.b64decode(s), t)
un = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)


def groupes(M):
    """les lignes identiques d'un tableau d'entiers : (la première de chacune, le numéro de groupe de chaque ligne)"""
    M = np.asarray(M, np.int64); M = M - M.min(0); k = np.zeros(len(M), np.int64)
    for c in M.T: k = np.unique(k, return_inverse=True)[1].ravel() * (c.max() + 1) + c
    return np.unique(k, return_index=True, return_inverse=True)[1:]


class Teintes:
    """d'où vient chaque couleur : une couleur fixe, ou une pièce qu'on peut repeindre (une part de sa couleur, plus une couleur fixe), lue en comparant deux jeux de couleurs témoins"""
    def __init__(s, temoins):
        rgb = lambda h: np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)]) / 255; plat = lambda T: {f"{k}{i}" if isinstance(v, list) else k: rgb(x) for k, v in T.items() for i, x in enumerate(v if isinstance(v, list) else [v])}
        a, b = map(plat, temoins); s.noms, s.a, s.b, s.table, s.cles = list(a), a, b, [], {}

    def une(s, ca, cb):
        cle = tuple(np.round(np.r_[ca, cb] * 255).astype(int))
        if cle in s.cles: return s.cles[cle]
        v = [-1, 0, *ca]
        if np.abs(ca - cb).max() > .012:   # une part k de cette pièce, plus une couleur fixe
            E = []
            for i, n in enumerate(s.noms): d = s.a[n] - s.b[n]; k = (ca - cb) @ d / (d @ d); reste = ca - k * s.a[n]; E.append((not (.04 < k < 1.05 and reste.min() > -.015 and reste.max() < 1.015 - k), np.abs(ca - cb - k * d).max(), i, k))   # le reste : une couleur fixe, à sa juste part (sinon une peau rosie passe pour des cheveux)
            non, e, i, k = min(E); assert e < .016 and not non, f"une couleur d'origine inconnue : {ca * 255} / {cb * 255}, au mieux {s.noms[i]} ({k:.2f} fois, à {e:.3f} près)"; v = [i, k, *(ca - k * s.a[n] for n in (s.noms[i],))]; v = [i, k, *np.where(np.abs(v[2]) < .02, 0, v[2])]
        proche = [j for j, w in enumerate(s.table) if w[0] == v[0] and np.abs(np.subtract(w[1:], v[1:])).max() < .03]; s.cles[cle] = proche[0] if proche else len(s.table)
        if not proche: s.table.append([round(float(x), 3) for x in v])
        return s.cles[cle]

    def lire(s, A, B):
        U = np.round(np.c_[A, B] * 255); d, i = groupes(U); return np.array([s.une(u[:3] / 255, u[3:] / 255) for u in U[d]])[i.ravel()]


def lisses(P, N):
    """la même normale pour tous les coins au même endroit"""
    i = groupes(np.round(P * 2e3))[1].ravel(); S = np.zeros((i.max() + 1, 3)); np.add.at(S, i, N); return un(S)[i]


def alleger(P, N, B, W, T, case, dur):
    """des coins (3 par triangle) à des sommets partagés, à la finesse voulue : les coins d'une même case (case, en m), d'un même os et d'une même pièce n'en font qu'un, posé là
    où leurs faces se croisent au mieux (un tube reste rond au lieu de fondre). dur : ses arêtes vives gardent une normale de chaque côté"""
    c = groupes(np.c_[np.floor(P / case[:, None]), B, T])[1].ravel(); n = c.max() + 1; somme = lambda v: np.stack([np.bincount(c, x, n) for x in v.reshape(len(v), -1).T], 1); nb = np.bincount(c, minlength=n)[:, None]
    F = P.reshape(-1, 3, 3); g = np.cross(F[:, 1] - F[:, 0], F[:, 2] - F[:, 0]); aire = np.repeat(np.linalg.norm(g, axis=1), 3); g = np.repeat(un(g), 3, 0); g *= np.sqrt(aire)[:, None]; m = somme(P) / nb; r = P - m[c]
    A = somme(g[:, :, None] * g[:, None]).reshape(-1, 3, 3); s = np.trace(A, axis1=1, axis2=2)[:, None, None] * .08 + 1e-12; x = np.linalg.solve(A + s * np.eye(3), somme(g * (g * r).sum(1)[:, None])[:, :, None])[:, :, 0]
    cm = np.zeros(n); cm[c] = case; l = np.linalg.norm(x, axis=1); x *= np.minimum(1, .8 * cm / np.maximum(l, 1e-9))[:, None]; Q = m + x; w = somme(W) / nb
    d, i = groupes(np.c_[c, np.round(N * 1.3) * dur[:, None]]); i = i.ravel(); K = np.stack([np.bincount(i, N[:, k], len(d)) for k in range(3)], 1)
    I = i.reshape(-1, 3); J = c.reshape(-1, 3); I = I[(J[:, 0] != J[:, 1]) & (J[:, 1] != J[:, 2]) & (J[:, 0] != J[:, 2])]; I = I[groupes(np.sort(I, 1))[0]]; vu, I = np.unique(I, return_inverse=True); X, K, B, w, T, I = Q[c[d]][vu], un(K)[vu], B[d][vu], w[c[d]][vu], T[d][vu], I.reshape(-1, 3)
    h = np.floor((X[I].mean(1) + 2) / .02).astype(np.int64); r = np.zeros(len(I), np.int64)   # les triangles voisins se suivent, et leurs sommets aussi : la carte graphique les garde en mémoire, et le fichier se serre mieux
    for b in range(9): r |= sum(((h[:, a] >> b & 1) << 3 * b + a) for a in range(3))
    I = I[np.argsort(r, kind="stable")]; _, d, i = np.unique(I.ravel(), return_index=True, return_inverse=True); o = np.argsort(d); place = np.empty_like(o); place[o] = np.arange(len(o)); return X[o], K[o], B[o], w[o], T[o], place[i.ravel()].reshape(-1, 3)


def attributs(P, N, B, W, T=None):
    """20 octets par sommet : la place (1/8192 m) et le poids du premier os ; la normale et l'ondulation (une cape) ; les deux os ; la pièce, pour chacun des quatre dessins"""
    A = {"aP": np.c_[np.round(P * 8192), np.round(W[:, 0] * 8192)].astype("i2"), "aN": np.c_[np.round(N * 127), np.round(W[:, 1] / 2 * 127)].astype("i1"), "aOs": np.c_[B, np.zeros((len(P), 2))].astype("u1")}
    if T is not None: A["aPiece"] = np.c_[T, np.zeros((len(P), 4 - T.shape[1]))].astype("u1")
    return A


def modeler(m, T):
    f = m["formes"]; P, N, O = (lire(f[k]).reshape(-1, 3).astype(float) for k in "PNO"); S = lire(f["S"], "u1").copy(); S[np.repeat(lire(f["V"], "u1") == 0, 3)] = 5; B, W = O[:, :2].astype(int), np.c_[O[:, 2], lire(f["F"])]; n = f["n"]; assert all(c["n"] == n for L in m["motifs"] for c in L), f"{[L[0]['n'] // 3 for L in m['motifs']]} triangles : un dessin de maillot change la forme : le mettre dans un autre modèle"
    C = np.stack([T.lire(*(lire(c["C"]).reshape(-1, 3) for c in (L * 2)[:2])) for L in m["motifs"]], 1); C = np.c_[C, np.repeat(C[:, :1], 4 - C.shape[1], 1)]
    corps = O[:, 0] < 22; L = np.where(corps[:, None], 0, N); L[corps] = lisses(P[corps], N[corps]); K = np.zeros_like(N)
    for s in (0, 2, 3): K[S == s] = lisses(P[S == s], N[S == s])
    # trois finesses : de près (moins de 12 m), à mi-distance, au loin (plus de 35 m). Ce qui est cerné d'un trait : le corps, les pneus, le cadre (sortes 0, 2, 3)
    V = np.where(corps[:, None], L, N); dur = (~corps).astype(int); zero = np.zeros((len(P), 1), int); formes = {}
    for nom, sortes, fc, fv, tc, tv in (("pres", (0, 2, 3, 4, 6), .012, .011, .036, .02), ("milieu", (0, 2, 3, 4), .036, .026, .045, .03), ("loin", (0, 2, 3, 4), .08, .06, .09, .065)):
        g = np.isin(S, sortes); formes[nom] = alleger(P[g], un(V[g]), B[g], W[g], C[g], np.where(corps, fc, fv)[g], dur[g])
        g = np.isin(S, (0, 2, 3)); f = alleger(P[g], un(K[g]), B[g], W[g], np.where(corps[:, None], C, zero)[g], np.where(corps, tc, tv)[g], dur[g] * 0); formes[nom + "T"] = (*f[:4], None, f[5])
    v = S == 9
    if v.any(): formes["voile"] = alleger(P[v], N[v], B[v], W[v], C[v], np.full(v.sum(), .001), dur[v])
    return formes


def serrer(Q, a, n=1):
    """un tableau rangé par colonnes, chaque valeur remplacée par son écart avec celle d'avant : il se serre deux fois mieux (déplié par depaqueter, adversaire.js)"""
    a = np.asarray(a); b = a.reshape(-1, n).T; e = b.copy(); e[:, 1:] = b[:, 1:] - b[:, :-1]; return Q.tableau(e.ravel())


def ecrire(sortie, P, M, posture, T, **plus):
    Q = emballage.Paquet(); modeles, postures = {}, {}
    for nom, m in M.items():
        F = modeler(m, T); modeles[nom] = {**plus, "posture": posture[nom], "formes": {k: {"a": {n: [serrer(Q, v, v.shape[1]), v.shape[1]] for n, v in attributs(*f[:5]).items()}, "i": serrer(Q, f[5].astype("u2").ravel())} for k, f in F.items()}}
        print(f"  {nom:12}", "  ".join(f"{k} {len(f[5])} triangles, {len(f[0])} sommets" for k, f in F.items()))
    for nom, p in P.items():
        a = lire(p["poses"]).reshape(-1, len(p["os"]) - 4, 12); assert np.abs(a).max() < 3.99
        postures[nom] = {"poses": serrer(Q, np.round(a * 8192).astype("i2").reshape(len(a), -1), a[0].size), **{k: p[k] for k in ("ou", "roue_av", "roue_ar", "tete", "cou", "rayons", "feu", "formes") if k in p}}
    poids = Q.ecrire(sortie, modeles=modeles, postures=postures, os=next(iter(P.values()))["os"], N=N, teintes=T.table, pieces=T.noms); print(f"{sortie.name} : {poids // 1024} Ko (déplié : {len(Q.blob) // 1024} Ko), {len(T.table)} teintes")


def gens(noms):
    for n, (p, m) in photographier_gens(noms).items():
        T = Teintes(({}, {})); ecrire(SORTIE.with_name(f"gens-{n}.gz"), {n: p}, {n: m}, {n: n}, T, pastille=(GENS.get(n) or ENGINS[n])[0]["couleurs"][0]); assert len(T.table) <= TEINTES, f"{n} : {len(T.table)} teintes, {TEINTES} au plus"


def principal():
    P, M, temoins = photographies(); T = Teintes(temoins); ecrire(SORTIE, P, M, {n: m[0] for n, m in MODELES.items()}, T); assert len(T.table) <= TEINTES, f"{len(T.table)} teintes, {TEINTES} au plus"


if __name__ == "__main__":
    t0 = time.time(); gens(sys.argv[2:] or [*GENS, *ENGINS]) if "gens" in sys.argv[1:2] else (principal(), gens([*GENS, *ENGINS])); print(f"{time.time() - t0:.0f} s")
