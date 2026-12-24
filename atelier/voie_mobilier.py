"""Le petit mobilier de la voie verte, d'après la vidéo : poubelles, tables, lampadaires, poteaux fléchés, bornes de bois. Des formes simples et nettes, posées sur le sol ; rien de personnel, aucune marque."""
import numpy as np
from batiment import Maison, V3, S, Y, O, couper

LATTE, SOMBRE, ZINC, PEINT = [(146, 112, 78), (176, 138, 98), (200, 164, 122)], (58, 70, 72), (150, 156, 160), (238, 238, 234)
RONDIN, COUPE = (206, 184, 148), (224, 206, 172); BLEU, BAC, JAUNE = (44, 84, 164), (44, 148, 148), (236, 190, 60)


def repere(R, u, d):
    """un repère au bord du chemin : s dans le sens de la marche, o vers la droite ; -> la maison vide, le sol en (s, o)"""
    P = R.voie.P; w = P[u + 2, :2] - P[u - 2, :2]; w = w / np.hypot(*w); c = P[u, :2] + np.array([-w[1], w[0]]) * d; m = Maison(c, w); return m, lambda s=0., o=0.: float(R.hauteur(*[[v] for v in m.poser(V3(s, 0, o))[[0, 2]]])[0])


def cylindre(m, c, r, h, couleur, n=14, bas=0., dessus=None):
    c = V3(*c); a = np.arange(n) * 2 * np.pi / n; F = np.c_[np.cos(a), np.sin(a)]; m.profil(r * F, c + Y * bas, S, -O, Y * (h - bas), couleur, bouts=False, lisse_=True, pas=9); m.surface(c + Y * h, S, -O, r * F, couleur if dessus is None else dessus, cache=False)


def poubelle(m, x, y, z, genre="ronde"):
    """ronde et sombre sur sa dalle ; « bois » : carrée, en lattes brunes ; « bac » : le gros bac bleu-vert des entrées"""
    if genre == "bois":
        m.boite((x - .27, y, z - .27), (x + .27, y + .8, z + .27), (104, 76, 58), "bh", cache=True); m.boite((x - .31, y + .8, z - .31), (x + .31, y + .88, z + .31), (128, 96, 74), ""); m.surface((x - .19, y + .885, z + .19), S, -O, (.38, .38), (44, 40, 38), cache=False); return
    if genre == "bac": cylindre(m, (x, y, z), .36, .78, BAC, 16, -.1, (30, 104, 106)); cylindre(m, (x, y + .7, z), .39, .09, (70, 172, 170), 16, 0, (30, 104, 106)); return
    m.boite((x - .42, y - .1, z - .42), (x + .42, y + .05, z + .42), (190, 188, 180), "b"); cylindre(m, (x, y + .05, z), .29, .82, (62, 70, 66), 16, 0, (34, 38, 36)); cylindre(m, (x, y + .78, z), .32, .08, (84, 94, 88), 16, 0, (34, 38, 36))


def table(m, x, y, z, angle=0.):
    """une table de pique-nique : un plateau de lattes, deux bancs, deux chevalets"""
    a = np.radians(angle); u, v = V3(np.cos(a), 0, np.sin(a)), V3(-np.sin(a), 0, np.cos(a)); p = lambda s, h, o: V3(x, y + h, z) + u * s + v * o
    for o, h, l in ((-.24, .74, .22), (0, .74, .22), (.24, .74, .22), (-.72, .44, .25), (.72, .44, .25)): m.poutre(p(-.92, h, o), p(.92, h, o), l, .05, LATTE[1 + (o == 0)])
    for s in (-.62, .62):
        for g in (-1, 1): m.poutre(p(s, -.1, g * .62), p(s, .72, g * .2), .09, .06, LATTE[0], haut=u)
        m.poutre(p(s, .4, -.8), p(s, .4, .8), .05, .09, LATTE[0]); m.poutre(p(s, .69, -.34), p(s, .69, .34), .05, .07, LATTE[0])


def lampadaire(m, x, y, z, vers, haut=7.2):
    """un grand mât gris-vert, sa crosse courte et sa lanterne plate, au-dessus de la chaussée ; vers : (x, z)"""
    w = V3(vers[0], 0, vers[1]); w /= np.linalg.norm(w); C = (92, 108, 106); cylindre(m, (x, y, z), .13, .9, C, 10, -.3); t = np.linspace(0, 1, 6); L = [(x, y + .8, z), (x, y + haut - .7, z), *(V3(x, y + haut - .7 + .7 * np.sin(q * np.pi / 2), z) + w * 1.3 * (1 - np.cos(q * np.pi / 2)) for q in t[1:])]; m.tube(L, np.interp(np.arange(len(L)), (0, 1, len(L) - 1), (.085, .06, .04)), C, 8)
    e = V3(*L[-1]); m.poutre(e - w * .08, e + w * .62, .24, .1, (176, 184, 184)); m.poutre(e + w * .06 - Y * .06, e + w * .56 - Y * .06, .18, .02, (240, 238, 220))


def fleche(m, x, y, z, vers, plaques, haut=2.15, mat=JAUNE):
    """un poteau de balisage et ses petites plaques en flèche ; plaques : (couleur, de quel côté elle pointe : -1, 1) ; aucun texte : on ne les lit pas"""
    w = V3(vers[0], 0, vers[1]); w /= np.linalg.norm(w); u = np.cross(Y, w); m.poutre((x, y - .3, z), (x, y + haut, z), .1, .1, mat, haut=w)
    for i, (ton, g) in enumerate(plaques):
        h = y + haut - .2 - .24 * i; c = V3(x, h, z) + w * .07; F = np.array([(-.3, -.09), (.3, -.09), (.42, 0), (.3, .09), (-.3, .09)]) * [g, 1]; m.surface(c, u, Y, F[:: g], ton, cache=False); m.surface(c - w * .02, -u, Y, (F * [-1, 1])[:: -g], (200, 200, 196), cache=False); m.surface(c + w * .008 - u * g * .26 - Y * .015 if g > 0 else c + w * .008 - u * .24 - Y * .015, u, Y, (.5, .03), PEINT, cache=False)


def carres(m, x, y, z, vers, tons, haut=2.5, cote=.62):
    """un mât et ses panneaux carrés, l'un sous l'autre ; tons : la couleur de chacun, bordée de blanc"""
    w = V3(vers[0], 0, vers[1]); w /= np.linalg.norm(w); u = np.cross(Y, w); m.tube([(x, y - .3, z), (x, y + haut + cote / 2, z)], .035, ZINC, 6)
    for i, (ton, signe) in enumerate(tons):
        c = V3(x, y + haut - i * (cote + .06), z) + w * .05; a = cote / 2; face = lambda r, e, t: m.surface(c + w * e - u * r - Y * r, u, Y, (2 * r, 2 * r), t, cache=False); face(a, 0, PEINT); face(a * .9, .01, ton); m.surface(c - w * .012 + u * a - Y * a, -u, Y, (cote, cote), (160, 164, 166), cache=False)
        if signe == "passage": m.surface(c + w * .02, u, Y, a * np.array([(-.66, -.55), (.66, -.55), (0, .66)]), PEINT, cache=False); m.surface(c + w * .028, u, Y, a * np.array([(-.12, -.42), (.2, -.42), (.1, .3), (-.06, .3)]), (40, 48, 60), cache=False)
        if signe == "fin": m.surface(c + w * .02, u, Y, a * np.array([(-.86, -.6), (-.6, -.86), (.86, .6), (.6, .86)]), (204, 44, 44), cache=False)


def balise(m, x, y, z, vers, g=1, l=.36, h=1.05, bas=.42):
    """la balise rayée bleu et blanc qui annonce le mur d'un pont : une planche debout, ses bandes en biais ; g : vers quel côté elles descendent"""
    w = V3(vers[0], 0, vers[1]); w /= np.linalg.norm(w); u = np.cross(Y, w); c = V3(x, y + bas, z) - u * l / 2; m.tube([(x, y - .3, z), (x, y + bas + .1, z)], .035, ZINC, 6); m.surface(c, u, Y, (l, h), PEINT, cache=False); m.surface(c + u * l - w * .02, -u, Y, (l, h), (160, 164, 166), cache=False)
    t = .19
    for k in range(-2, int(h / t) + 2, 2):
        F = np.array([(0, k * t), (l, k * t + l * .8), (l, (k + 1) * t + l * .8), (0, (k + 1) * t)]) if g > 0 else np.array([(0, k * t + l * .8), (l, k * t), (l, (k + 1) * t), (0, (k + 1) * t + l * .8)])
        F = couper(couper(F, 1, .03, 1), 1, h - .03, -1)
        if len(F) > 2: m.surface(c + w * .012, u, Y, F, BLEU, cache=False)
