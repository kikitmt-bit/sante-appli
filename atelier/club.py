"""Le club de l'aviron et le chalet du restaurant, au début de la voie verte. Mesurés sur la vidéo de Kiki (PLAN-VOIE-VERTE.md, « Le relevé ») et bâtis
dans le repère de la façade : s = le long du mur en allant vers Saint-Yorre, y = la hauteur, o = vers la rivière. Aucun visage, aucun logo, sauf celui du club sur le drapeau (demandé par Kiki) : seulement les volumes et les couleurs."""
from pathlib import Path
import numpy as np
from PIL import Image
from batiment import Maison, S, Y, O, V3

BLANC, CREPI, SOCLE, BETON, SOUS_TOIT = (238, 244, 254), (222, 218, 218), (204, 204, 204), (176, 176, 176), (230, 232, 232)
BLEU = [(24, 74, 160), (34, 98, 196), (50, 116, 210)]; BLEU_NU, JAUNE, PAILLE, ZINC = (34, 98, 196), (228, 190, 84), (224, 200, 140), (188, 194, 198)
FER = [(136, 146, 154), (172, 182, 190), (198, 206, 212)]; FER_BLEU = [(22, 66, 144), (36, 92, 178), (56, 114, 196)]; FER_GRIS = [(92, 110, 120), (116, 136, 146), (138, 156, 166)]
VERRE = [(58, 84, 82), (98, 126, 138), (138, 166, 176)]; SOMBRE, BOIS, BRUN, ROUGE = (62, 58, 62), (82, 62, 56), (104, 66, 48), (128, 54, 46)
MOUSSE = [(84, 74, 52), (130, 112, 72), (160, 150, 72)]; ROUILLE = [(92, 50, 46), (134, 76, 62), (150, 92, 72)]; GOUTTIERE = (222, 212, 192)


def fenetre(m, p, u, L, H, cols=1, rangs=1, cadre=SOMBRE, prof=.10, cote=BLANC, verre=VERRE, large=.06, sorte="vitre1", appui=None):
    """une fenêtre dans son trou : les côtés du mur, un cadre, ses montants, des vitres. p : le coin bas gauche, vu de dehors, sur le mur ; u : vers la droite"""
    p, u = V3(*p), V3(*u); n = np.cross(u, Y); f = p - n * prof
    tableau(m, p, u, L, H, prof, cote); m.surface(f - n * .03, u, Y, (L, H), verre, motif=sorte, etire=True, cache=False)
    b = lambda x0, y0, x1, y1: m.poutre(f + u * (x0 + x1) / 2 + Y * y0, f + u * (x0 + x1) / 2 + Y * y1, x1 - x0, .05, cadre, haut=n, bouts=False) if y1 - y0 >= x1 - x0 else m.poutre(f + u * x0 + Y * (y0 + y1) / 2, f + u * x1 + Y * (y0 + y1) / 2, y1 - y0, .05, cadre, haut=n, bouts=False)
    b(0, 0, large, H); b(L - large, 0, L, H); b(large, 0, L - large, large); b(large, H - large, L - large, H)
    for i in range(1, cols): x = L * i / cols; b(x - large * .4, large, x + large * .4, H - large)
    for i in range(1, rangs): y = H * i / rangs; b(large, y - large * .3, L - large, y + large * .3)
    if appui: q = p - n * .02 - Y * .035 - u * .04; m.poutre(q + n * .05, q + n * .05 + u * (L + .08), .16, .07, appui)


def tableau(m, p, u, L, H, prof, c):
    """les côtés d'un trou dans un mur, éclairés avec lui"""
    n = np.cross(u, Y); d = p - n * prof; m.surface(d, n, Y, (prof, H), c, cache=False); m.surface(p + u * L, -n, Y, (prof, H), c, cache=False); m.surface(p + Y * H, u, -n, (L, prof), c, cache=False); m.surface(d, u, n, (L, prof), c, cache=False)


def club(m):
    """le rez-de-chaussée : un long mur blanc et ses portes bleues ; dessus, la terrasse, puis l'étage en retrait sous son grand toit qui avance"""
    FIN, DALLE = 40.14, 2.84; portes = [(1., 4.5, 2.5), (6., 9.5, 2.5), (10.9, 14.25, 2.5), (15.8, 18., 2.5), (20.1, 22.9, 2.5), (27.5, 31.6, 2.63), (36.1, 38.3, 2.64), (39., 39.8, 2.5)]
    m.surface((0, 0, 0), S, Y, (FIN, DALLE), BLANC, trous=[(a, 0, b, h) for a, b, h in portes]); m.surface((0, 0, -20), O, Y, (20, DALLE), BLANC); m.boite((-.05, DALLE, -20), (FIN, 3.07, .12), CREPI, "d")
    for a, b, h in portes[:4]:   # les grandes portes en planches ; leurs ferrures jaunes aux quatre coins
        tableau(m, V3(a, 0, 0), S, b - a, h, .05, BLANC); m.surface((a, 0, -.05), S, Y, (b - a, h), BLEU, motif="planches", cale=((b - a) / 2 + .075, 0), cache=False); m.boite(((a + b) / 2 - .035, .04, -.05), ((a + b) / 2 + .035, h, .0), BLEU[0], "db")
        for x, d in ((a, 1), (b, -1)):
            m.boite((x - d * .06, .02, 0), (x, h + .06, .05), PAILLE, "d")
            for y in (.12, h - .34): m.boite((x, y, 0), (x + d * .16, y + .1, .05), PAILLE, "d")
        m.boite((a, h, 0), (b, h + .06, .05), PAILLE, "d")
    m.boite((5.4, 0, 0), (19., .1, .3), SOCLE, "db")
    for (a, b, h), tons, e in ((portes[4], FER, .14), (portes[6], FER_BLEU, .2), (portes[7], FER_GRIS, .2)):   # les rideaux de fer
        tableau(m, V3(a, 0, 0), S, b - a, h, e, BLANC); m.surface((a, 0, -e), S, Y, (b - a, h), tons, motif="volet", cache=False); m.boite((a, h - .16, -e), (b, h, -e + .1), tons[1], "dhsS"); m.boite((a, 0, -e), (b, .07, -e + .04), tons[0], "dbsS")
    a, b, h = portes[5]; tableau(m, V3(a, 0, 0), S, b - a, h, .18, BLANC); m.surface((a, 0, -.18), S, Y, (b - a, 2.2), BLEU_NU, cache=False); m.boite((a, 2.2, -.18), (b, 2.26, -.13), BLEU[0], "dsS")   # la porte des bateaux et ses petits carreaux
    m.surface((a, 2.26, -.18), S, Y, (b - a, h - 2.26), [(48, 62, 60), (62, 80, 72), (90, 112, 104)], motif="vitre2", etire=True, cache=False)
    for x in np.linspace(a, b, 9)[1:-1]: m.boite((x - .025, 2.26, -.18), (x + .025, h, -.13), BLEU_NU, "dhb")
    m.boite(((a + b) / 2 - .04, .03, -.18), ((a + b) / 2 + .04, h, -.11), BLEU[0], "dhb")
    for x in (14.9, 24.5): m.tube([(x, 2.62, -.05), (x, 2.6, .08), (x, 2.5, .13), (x, 1.2, .13), (x, .05, .13)], .06, (150, 158, 164))   # les descentes grises
    for k in range(3): m.boite((38.75, 0, 0), (40., .17 * (3 - k), .32 * (k + 1)), BETON, "db")
    m.boite((25.4, 1.06, 0), (27., 2.02, .05), (112, 118, 122), "d"); m.surface((25.46, 1.12, .055), S, Y, (1.48, .84), [(196, 176, 150), (226, 220, 204), (240, 236, 222)], motif="enduit", cale=(24, 0), cache=False)   # le plan de la ville
    for x0, y0, x1, y1, c in ((25.5, 1.8, 26.9, 1.92, (70, 92, 104)), (25.56, 1.2, 26.1, 1.72, (164, 190, 170)), (26.2, 1.44, 26.84, 1.72, (150, 178, 196)), (26.2, 1.2, 26.84, 1.36, (206, 150, 120))): m.surface((x0, y0, .062), S, Y, (x1 - x0, y1 - y0), c, cache=False)
    # la terrasse et son garde-corps : poteaux blancs, main courante jaune, grillage bleu
    T = 3.07; P = [-.0, 2.2, 5.5, 8.97, 12.55, 16.1, 19.6, 22.9, 26.4, 29.4, 32.4, 35.6, 39.0]; e = -.1; GR = [(40, 72, 124)] * 3
    m.surface((0, T, .12), S, -O, (FIN, 1.92), SOCLE)
    for x in P: m.boite((x - .15, T, e - .15), (x + .15, 4.06, e + .15), BLANC, "b"); m.boite((x - .17, 4.06, e - .17), (x + .17, 4.1, e + .17), CREPI, "")
    for a, b in zip(P, P[1:] + [FIN]):
        m.tube([(a + .15, 3.96, e), (b - .15 * (b < FIN), 3.96, e)], .032, JAUNE, 6); m.surface((a + .15, 3.13, e), S, Y, (b - a - .3 + .15 * (b == FIN), .76), GR, motif="grillage", cale=(0, 0), cache=False, grille=True)
        if b - a > 2: m.tube([((a + b) / 2, T, e), ((a + b) / 2, 3.96, e)], .028, JAUNE, 6)
    # l'étage : deux pans de mur, le second un peu en avant ; de grandes baies à petits carreaux, puis les fenêtres et la porte du bar
    R, A, HAUT, MUR = -1.8, -1.55, 6.25, 22.8; W = [(.9, 4.1), (5.3, 8.1), (9.6, 12.8), (14.2, 16.5), (18.3, 21.5)]; m.surface((0, T, R), S, Y, (MUR, HAUT - T), BLANC, trous=[(a, .06, b, 2.45) for a, b in W])
    for i, (a, b) in enumerate(W): fenetre(m, (a, T + .06, R), S, b - a, 2.39, 4 if b - a > 3 else 3, 3, (214, 216, 212), .14, sorte="vitre%d" % (i % 3 + 1), large=.07)
    m.surface((MUR, T, R), O, Y, (A - R, HAUT - T), BLANC); V = [(24.6, 26.4, .55, 2.35), (27., 28.2, .55, 2.35), (28.2, 29.8, .04, 2.7), (29.8, 31.2, .55, 2.35), (31.8, 33.8, .55, 2.35)]; GRIS = (92, 104, 112)
    m.surface((MUR, T, A), S, Y, (34.2 - MUR, HAUT - T), BLANC, trous=[(a - MUR, y0, b - MUR, y1) for a, b, y0, y1 in V])
    for i, (a, b, y0, y1) in enumerate(V): fenetre(m, (a, T + y0, A), S, b - a, y1 - y0, 2, 2 if i == 2 else 1, GRIS, .1, sorte="vitre%d" % (i % 3 + 1), large=.09)
    m.surface((34.2, T, A), -O, Y, (18.4, HAUT - T), BLANC); m.surface((0, T, -20), O, Y, (20 + R, HAUT - T), BLANC)
    for x in (8.6, 17.4, 28.95): m.boite((x - .09, 5.72 if x < 25 else 5.86, (R if x < 23 else A)), (x + .09, 5.94 if x < 25 else 6.06, (R if x < 23 else A) + .16), (120, 116, 112), "d")   # les lampes
    # le grand toit : il monte vers la rivière ; dessous, du béton blanc, ses nervures et ses consoles
    x0, x1, f = -.6, 35.6, .42; bas = lambda o: HAUT + (7.05 - HAUT) * (o - R) / (f - R); m.surface((x0, HAUT, R), S, V3(0, 7.05 - HAUT, f - R) / np.hypot(7.05 - HAUT, f - R), (x1 - x0, np.hypot(7.05 - HAUT, f - R)), SOUS_TOIT)
    for o in (-1.2, -.72, -.24, .2): m.poutre((x0 + .05, bas(o) - .04, o), (x1 - .05, bas(o) - .04, o), .07, .1, SOUS_TOIT, bouts=False)
    for x in (.9, 5.0, 9.2, 13.4, 17.7, 22.8, 29., 34.):
        r = R if x < MUR else A; p = [(r, 5.62), (r + .16, 5.62), (f - .22, bas(f) - .3), (f - .22, bas(f) - .04), (r, bas(r) - .02)]; m.profil(p, (x - .11, 0, 0), O, Y, S * .22, BLANC)
    m.boite((x0, 7.0, f), (x1, 7.36, f + .07), BOIS, "d"); m.boite((x0 - .04, 7.36, f - .3), (x1 + .04, 7.44, f + .16), (150, 148, 146), "d")
    for x, u in ((x0, 1), (x1, -1)): g = [(R - 3, 6.1), (f, 7.0), (f, 7.4), (R - 3, 6.5)]; m.profil(g, (x if u > 0 else x - .07, 0, 0), O, Y, S * .07, BOIS)
    m.surface((x0, 7.42, f + .1), S, V3(0, -.9, -5.3) / np.hypot(.9, 5.3), (x1 - x0, np.hypot(.9, 5.3)), (150, 148, 146)); m.surface((x0, 6.52, -5.2), S, -O, (x1 - x0, 14.8), (150, 148, 146))
    for x in (13.0, 18.2, 29.3): m.tube([(x, 7.0, f - .05), (x, 6.86, f - .1), (x, 6.72, f - .3), (x, 6.2, R + .3 if x < MUR else A + .3), (x, 5.95, (R if x < MUR else A) + .07), (x, T, (R if x < MUR else A) + .07)], .055, ZINC)


MAT = V3(33.2, 3.1, -.35), V3(34.9, 6.5, 1.05)
def drapeau(m):
    """le mât penché ; sa toile est une image : pavillon"""
    a, b = MAT; m.tube([a, a + (b - a) * .5, b], .032, (52, 84, 140), 6)


def toile(x, y):
    """la toile du drapeau un jour sans vent : elle ne tient que par le mât et tombe de son coin du haut, en plis droits. x : du mât (0) au bord libre (1) ; y : du haut (0) au bas (1)"""
    a, b = MAT; d = (b - a) / np.linalg.norm(b - a); L, H = 1.75, 1.2; x, y = np.asarray(x, float), np.asarray(y, float); k = 1 - (1 - x) ** 2.2; r = V3(-d[0], 0, -d[2]); r /= np.linalg.norm(r); t = V3(-r[2], 0, r[0])
    bord = b - d * .1 - d * H * y[..., None]; chute = L * x * (.97 - .42 * y) + .05 * np.sin(y * 17) * x; pied = b - d * .1 + r * .04   # le bas de la toile, déjà plus bas au mât, tombe moins loin : elle est retenue par le haut
    travers = (.42 * y + .07 * np.sin(y * 9.5 + x * 1.4)) * (.72 + .28 * x); pli = (.10 * np.sin(y * 15.5 + .8 + x * .9) + .035 * np.sin(y * 31 + 2)) * (.35 + .65 * x)
    P = pied + r * travers[..., None] + t * pli[..., None]; P[..., 1] = bord[..., 1] - chute; Q = bord.copy(); Q[..., 1] -= chute; k = k[..., None]; return Q * (1 - k) + P * k


def pavillon(paquet, m):
    """le drapeau blanc au logo du club (logo-aviron.png, donné par Kiki). Pas de vent : il pend (Kiki, 23/12), et le logo se devine dans les plis"""
    n, k, W, T = 9, 25, 384, 264; P = toile(*np.meshgrid(np.linspace(0, 1, n), np.linspace(0, 1, k), indexing="ij")); u, v = np.meshgrid((np.arange(W) + .5) / W, (np.arange(T) + .5) / T)
    im = Image.new("RGB", (W, T), (255, 255, 255)); logo = Image.open(Path(__file__).with_name("logo-aviron.png")).convert("RGB"); h = 232; l = round(logo.width * h / logo.height); im.paste(logo.resize((l, h), Image.LANCZOS), ((W - l) // 2, (T - h) // 2))
    G = toile(u, v); N = np.cross(np.gradient(G, axis=1), np.gradient(G, axis=0)); N /= np.maximum(np.linalg.norm(N, axis=2, keepdims=True), 1e-9); s = np.abs(N @ V3(.55, .25, .8)); s = np.clip((s - .42) * 3.2, 0, 1)[..., None]   # les plis : une face claire, une face à l'ombre, le bord entre les deux doux
    I = np.asarray(im) / 255 * (np.array([.70, .755, .85]) * (1 - s) + np.array([.965, .965, .955]) * s); I = np.dstack([np.round(I * 255), np.full((T, W), 255)]).astype("u1")[::-1]
    q = m.poser(P.reshape(-1, 3)); uv = np.array([(x, 1 - y) for x in np.linspace(0, 1, n) for y in np.linspace(0, 1, k)]); i = np.array([(j * k + e, j * k + e + 1, j * k + k + e + 1, j * k + k + e) for j in range(n - 1) for e in range(k - 1)]); t = np.r_[i[:, [0, 1, 2]], i[:, [0, 2, 3]]]
    paquet.panneau(np.r_[q, q], np.r_[uv, uv * [-1, 1] + [1, 0]], np.r_[t, t[:, ::-1] + len(q)], I)


def pan(m, P, tons, motif, u, cache=True, pas=.9):
    """un pan de toit : un polygone plat dans l'espace ; u : la direction des rangs de tuiles"""
    P, u = np.array(P, float), V3(*u); u /= np.linalg.norm(u); n = sum(np.cross(P[i] - P[0], P[i + 1] - P[0]) for i in range(1, len(P) - 1)); n = n if n[1] > 0 else -n; n /= np.linalg.norm(n); v = np.cross(n, u); bas = P[P[:, 1].argmin()]; q = np.c_[(P - bas) @ u, (P - bas) @ v]; m.surface(bas, u, v, q, tons, motif=motif, cache=cache, pas=pas)


def chalet(m):
    """l'étage à colombages, sous un toit de tuiles moussues et un pignon tourné vers la rivière ; devant, la véranda du restaurant"""
    U = lambda u: 39.5 + u; A, B, F, EG = 40.14, 59.1, -6.3, 5.1; BAS = 3.0
    W = [(.8, 1.6), (1.8, 3.6), (4.4, 6.2), (7.3, 8.), (12.6, 13.3), (14., 15.7), (16.3, 18.), (18.6, 19.3)]; bois = [.72, 1.7, 3.72, 6.95, 8.18, 12.42, 13.45, 15.9, 18.3, 19.5]
    m.surface((A, 0, 0), S, Y, (B - A, EG), CREPI, trous=[(U(a) - A, 4., U(b) - A, 4.9) for a, b in W] + [(U(8.5) - A, 3.9, U(12.) - A, 4.95)]); m.surface((A, 3.07, F), O, Y, (-F, EG - 3.07), CREPI, trous=[(3.6, .95, 5.4, 1.8)]); m.surface((B, 0, 0), -O, Y, (-F, EG), CREPI)
    for i, (a, b) in enumerate(W): fenetre(m, (U(a), 4., 0), S, b - a, .9, 2 if b - a > 1.2 else 1, 1, (70, 66, 70), .09, CREPI, sorte="vitre%d" % (i % 3 + 1), large=.055)
    fenetre(m, (A, 4.02, F + 3.6), O, 1.8, .85, 4, 2, (214, 210, 200), .08, CREPI, large=.05)
    for u in bois: m.boite((U(u) - .06, BAS, 0), (U(u) + .06, EG, .035), BOIS, "dbh")
    m.boite((A, 3.94, 0), (U(8.18), 4., .05), BOIS, "d"); m.boite((U(12.42), 3.94, 0), (B, 4., .05), BOIS, "d"); m.boite((A - .035, BAS, -.02), (A + .1, EG, .05), BOIS, "bh"); m.boite((A - .035, 3.07, -2.2), (A, EG, -2.08), BOIS, "Sbh"); m.boite((A - .035, 3.07, -4.8), (A, EG, -4.68), BOIS, "Sbh")
    # la grande baie, sous le pignon
    a, b, e = U(8.5), U(12.), .2; m.surface((a, 3., e), S, Y, (b - a, 1.98), CREPI, trous=[(.08, .92, b - a - .08, 1.9)]); m.surface((a, 3., 0), O, Y, (e, 1.98), CREPI); m.surface((b, 3., e), -O, Y, (e, 1.98), CREPI); fenetre(m, (a + .08, 3.92, e), S, b - a - .16, .98, 4, 2, (232, 228, 218), .07, CREPI, sorte="vitre2", large=.06, appui=(232, 228, 218)); m.boite((a - .06, 4.96, 0), (b + .06, 5.08, e + .1), (232, 228, 218), "d")
    # le toit : quatre pans, cassés près du bord comme un chapeau ; le faîte court le long de la façade
    d = .5; x0, x1, z0, z1 = A - d, B + d, F - d, d; M_, HT = (z0 + z1) / 2, 7.6; r0, r1 = x0 + 4.1, x1 - 4.1; k = .26; CS = 5.5   # k : où le pan se casse
    G0, G1 = [V3(x0, EG, z1), V3(x1, EG, z1), V3(x1, EG, z0), V3(x0, EG, z0)], None; faite = [V3(r0, HT, M_), V3(r1, HT, M_)]; vers = [faite[0], faite[1], faite[1], faite[0]]; G1 = [np.r_[p[0] + (q[0] - p[0]) * k, CS, p[2] + (q[2] - p[2]) * k] for p, q in zip(G0, vers)]
    for i in range(4):
        j = (i + 1) % 4; axe = G0[j] - G0[i]; pan(m, [G0[i], G0[j], G1[j], G1[i]], MOUSSE, "tuiles" if i in (0, 3) else "tuiles2", axe); pan(m, [G1[i], G1[j], vers[j]] + ([vers[i]] if i in (0, 2) else []), MOUSSE, "tuiles" if i in (0, 3) else "tuiles2", axe)
    for i in (0, 1, 3): m.tube([G0[i], G1[i], vers[i]], .075, MOUSSE[1], 6)
    m.tube([faite[0] - S * .1, faite[1] + S * .1], .09, (150, 128, 74), 6); m.boite((x0, EG - .1, z0), (x1, EG, z1), BOIS, "h"); m.boite((x0 - .06, EG - .02, z1), (x1 + .06, EG + .07, z1 + .1), (112, 96, 88), "")
    # l'aile qui part vers l'arrière
    m.surface((A, 3.07, -20), O, Y, (13.7, EG - 3.07), CREPI); a0, a1 = A - .4, A + 4.; mi = (a0 + a1) / 2; pan(m, [(a0, EG, -20), (a0, EG, -5.), (mi, 6.5, -5.), (mi, 6.5, -20)], MOUSSE, "tuiles", O); pan(m, [(a1, EG, -20), (a1, EG, -5.), (mi, 6.5, -5.), (mi, 6.5, -20)], MOUSSE, "tuiles2", O); m.boite((a0, EG - .1, -20), (a0 + .3, EG, -6), BOIS, "")
    # le pignon : ses rives se relèvent en bas ; il avance de 65 cm, et l'on voit le bois dessous
    c = U(11.); h = np.array([(0, 7.62), (.9, 6.72), (1.8, 5.98), (2.7, 5.47), (3.75, 5.17)]); av, ar = .72, -3.2
    for sg in (-1, 1):
        for (p, y), (q, z) in zip(h, h[1:]):
            g = lambda o0, o1, dy=0., p=p, y=y, q=q, z=z: [(c + sg * q, z + dy, o0), (c + sg * q, z + dy, o1), (c + sg * p, y + dy, o1), (c + sg * p, y + dy, o0)]
            fond = lambda y: M_ + (z1 - M_) * np.clip((HT - y) / (HT - CS), 0, 1) if y > CS else z1 * .4; pan(m, [(c + sg * q, z, av), (c + sg * p, y, av), (c + sg * p, y, min(fond(y), 0) - .9), (c + sg * q, z, min(fond(z), 0) - .9)], MOUSSE, "tuiles" if sg < 0 else "tuiles2", O, cache=False)
            P = np.array(g(0., av, -.09)); u = P[1] - P[0]; w = P[3] - P[0]; L1, L2 = np.linalg.norm(u), np.linalg.norm(w); m.surface(P[0], u / L1, w / L2, (L1, L2), (146, 116, 92)) if sg > 0 else m.surface(P[1], -u / L1, w / L2, (L1, L2), (146, 116, 92))
            t = V3(sg * (q - p), z - y, 0); m.poutre((c + sg * p, y - .06, av + .02), (c + sg * q, z - .06, av + .02), .07, .22, (126, 98, 78), haut=O)
    m.tube([(c, 7.64, av + .02), (c, 7.64, ar)], .09, (150, 128, 74), 6)
    m.surface((c - 2.5, 5.1, .02), S, Y, [(0, 0), (5., 0), (2.5, 2.28)], VERRE, motif="vitre3", etire=True)
    for sg in (-1, 1):   # les colombages : un poinçon, des jambes de force, la traverse
        m.surface((c, 5.1, .03), S, Y, [(sg * 1.75, 0), (sg * 2.9, 0), (sg * 2.72, .3), (sg * 1.75, .84)], CREPI, cache=False)
        for a, b, l in (((1.72, 5.1), (1.72, 5.96), .13), ((.12, 5.2), (1.05, 6.4), .13), ((.9, 5.12), (.9, 6.55), .1)): m.poutre((c + sg * a[0], a[1], .07), (c + sg * b[0], b[1], .07), l, .08, BOIS, haut=O)
        for (p, y), (q, z) in zip(h, h[1:]): m.poutre((c + sg * p, y - .2, .07), (c + sg * q, z - .2, .07), .16, .1, BOIS, haut=O)
    m.poutre((c, 5.1, .08), (c, 7.4, .08), .15, .1, BOIS, haut=O); m.boite((c - 2.95, 5.06, 0), (c + 2.95, 5.2, .12), BOIS, "d"); m.boite((c - 1.5, 5.93, .03), (c + 1.5, 6.03, .1), BOIS, "d")
    veranda(m, U)


def veranda(m, U):
    a, b, o, H, T = 40.2, 61.6, 2.8, 2.28, 2.02; MURET, BRIQUE, NOIR = .95, (172, 112, 90), (72, 54, 50); P = [(1.0, 4.0, 2), (4.3, 7.4, 2), (15., 16.7, 1), (17., 19.1, 2)]
    trous = [(U(x) - a, MURET, U(y) - a, T) for x, y, _ in P] + [(U(8.) - a, 0, U(10.3) - a, T), (U(11.) - a, 0, U(13.6) - a, T), (U(19.5) - a, 0, U(20.4) - a, 1.98)]; m.surface((a, 0, o), S, Y, (b - a, H), BLANC, trous=trous)
    for i, (x, y, n) in enumerate(P): fenetre(m, (U(x), MURET, o), S, y - x, T - MURET, n, 1, NOIR, .1, BLANC, sorte="vitre%d" % (i % 3 + 1), large=.08); m.boite((U(x) - .06, MURET - .07, o - .02), (U(y) + .06, MURET, o + .07), BRIQUE, "d")
    for x, y, n, c in ((8., 10.3, 2, BRUN), (11., 13.6, 3, NOIR)):   # la double porte brune, puis les portes vitrées
        fenetre(m, (U(x), 0, o), S, y - x, T, n, 1, c, .12, BLANC, sorte="vitre3", large=.11)
        if c is BRUN: [m.boite((U(x) + .11 + k * (y - x) / 2, .1, o - .14), (U(x) + (k + 1) * (y - x) / 2 - .06, .92, o - .1), c, "db") for k in (0, 1)]
    x, y = U(19.5), U(20.4); tableau(m, V3(x, 0, o), S, y - x, 1.98, .06, BLANC); m.surface((x, 0, o - .06), S, Y, (y - x, 1.98), (214, 208, 198), cache=False); m.surface((b, 0, o), -O, Y, (o, H), BLANC); m.surface((b, H, o), -O, Y, [(0, 0), (2.8, 0), (2.8, .72)], BLANC)
    # le bout, tourné vers le club : une grande vitre sur son muret, la porte brune, le poteau du coin
    m.surface((a, 0, 0), O, Y, (.25, 2.5), BLANC); m.surface((a, 2.5, 0), O, Y, (.2, .5), BLANC); m.surface((a, 0, .25), O, Y, (1.35, .85), BLANC); m.boite((a - .05, .82, .2), (a + .04, .89, 1.62), BRIQUE, "S"); m.surface((a, 0, 2.62), O, Y, (.18, 2.4), BLANC); m.boite((a - .04, 2.36, .2), (a + .06, 2.52, 2.66), NOIR, "S")
    m.boite((a - .03, 0, 1.56), (a + .05, 2.4, 1.66), NOIR, "S"); fenetre(m, (a, .89, .25), O, 1.35, 1.48, 2, 2, NOIR, .06, BLANC, sorte="vitre1", large=.07); fenetre(m, (a, 0, 1.6), O, 1.02, 2.36, 1, 1, NOIR, .06, BLANC, sorte="vitre2", large=.1); m.boite((a - .02, .05, 1.7), (a + .03, 1.12, 2.52), BRUN, "S"); m.surface((a - .012, 2.5, .2), O, Y, [(0, 0), (2.5, 0), (2.5, .02), (0, .52)], NOIR, cache=False)
    # son toit : une seule pente, un bandeau rouge au bout, la gouttière claire et sa descente
    x0, x1, h0, h1, f = a - .25, b + .3, 3.04, 2.2, 3.12; q = np.hypot(h0 - h1, f); v = V3(0, h0 - h1, -f) / q; m.surface((x0 + .03, h1, f), S, v, (x1 - x0 - .06, q), ROUILLE, motif="tuiles2"); m.surface((x0 + .03, h0 - .1, 0), S, -v, (x1 - x0 - .06, q), NOIR, cache=False)
    for x in (x0, x1 - .06): m.profil([(0, h0 - .16), (f + .02, h1 - .16), (f + .02, h1 + .05), (0, h0 + .05)], (x, 0, 0), O, Y, S * .06, ROUGE)
    for x in np.arange(x0 + .9, x1 - .3, 1.12): m.poutre((x, h1 - .1 + .27 * (3.1 - 2.72) , 2.72), (x, h1 - .12, 3.08), .09, .1, NOIR)
    g = np.linspace(np.pi, 2 * np.pi, 8); g = [(np.cos(t) * .085, np.sin(t) * .085) for t in g]; m.profil(g + [(.085, .02), (-.085, .02)], (x0 - .05, h1 - .02, f + .1), O * -1, Y, S * (x1 - x0 + .1), GOUTTIERE, lisse_=False)
    m.tube([(x0 + .18, h1 - .08, f + .1), (x0 + .2, h1 - .2, f + .06), (x0 + .24, h1 - .42, o + .16), (x0 + .3, h1 - .56, o + .08), (x0 + .3, 1., o + .08), (x0 + .3, .04, o + .08)], .042, GOUTTIERE); m.tube([(x1 - .1, h1 - .08, f + .1), (x1 - .1, h1 - .3, f), (x1 - .34, h1 - .5, o + .08), (x1 - .34, .04, o + .08)], .042, GOUTTIERE)


def batir(origine, sens):
    m = Maison(origine, sens); club(m); drapeau(m); chalet(m); return m


# les vues d'essai (outils/maisons.py) : la caméra de la vidéo, seconde par seconde (retrouvée en calant quatre images sur le plan), puis celle du jeu et des gros plans
_vid = lambda s, o, lacet, tangage: ((s, 1.13, o), (s + np.cos(np.radians(lacet)), 1.13 + np.tan(np.radians(tangage)), o + np.sin(np.radians(lacet))), 38.93)
_jeu = lambda s, o: ((s, 2.9, o), (s + 14, 1.5, o - 1.5), 58, (s + 6.8, o - .7))
VUES = {"v06": _vid(-6.75, 14.79, -15.4, -1.), "v08": _vid(2.84, 11.9, -16.5, -.8), "v10": _vid(11.77, 9.79, -15.8, -1.1), "v12": _vid(20.72, 7.88, -14.4, -1.6), "v13": _vid(27.27, 6.49, -14., -1.), "v15": _vid(33.9, 5.5, -11.9, -1.),
        "jeu1": _jeu(2, 9.5), "jeu2": _jeu(14, 6.8), "jeu3": _jeu(24, 6.), "pignon": ((45, 4, 11), (50.5, 5.4, 0), 45), "face_club": ((20, 4, 30), (20, 3.5, 0), 40), "face_chalet": ((50, 4, 24), (50, 3.5, 0), 40)}
