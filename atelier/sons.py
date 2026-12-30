"""Les sons du jeu : python atelier/sons.py [--ecoute dossier]   (~20 s ; numpy, scipy, ffmpeg)

Tout est fabriqué ici par le calcul : aucun enregistrement, aucune musique. Écrit coureur/sons.bin : la longueur de l'en-tête (4 octets), l'en-tête (JSON : {nom: [début, taille,
durée de la boucle en s, 0 si le son ne se répète pas]}), puis les sons, en mp3 (lu partout, l'iPhone compris). Le jeu les mélange : code/course/son.js. --ecoute : chaque son en .wav.

Une boucle est fabriquée en rond : sa fin rejoint son début, sans couture. Elle est rangée avec un bout de plus de chaque côté (BORD), parce qu'un mp3 décale un peu le début.
La force d'un son est réglée ici une fois (RMS pour une boucle, pointe pour un coup) ; le jeu ne donne que son volume.
Pour que ce soit agréable une heure : presque rien au-dessus de 5 000 Hz, des grains arrondis, jamais deux coups pareils, rien qui batte la mesure."""
import json, struct, subprocess, sys, time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import numpy as np
from scipy.signal import butter, fftconvolve, sosfilt

ICI = Path(__file__).resolve().parent
FS, BORD, FORCE, POINTE = 32000, .15, .09, .6
PI2 = 2 * np.pi
SONS = {}


def son(boucle=0):
    def pose(f):
        SONS[f.__name__] = (f, boucle)
        return f
    return pose


# ---- les outils ; tout ce qui sert aux boucles tourne en rond (transformée de Fourier : le début suit la fin) ----
def temps(d):
    return np.arange(int(round(d * FS))) / FS


def souffle(h, d, courbe):
    """un bruit doux et rond : courbe(fréquences) donne sa couleur"""
    n = int(round(d * FS)); f = np.fft.rfftfreq(n, 1 / FS); s = np.fft.irfft(courbe(np.maximum(f, .01)) * np.exp(1j * h.uniform(0, PI2, len(f))), n)
    return s / s.std()


def bosse(f0, largeur):
    """une bosse autour de f0 ; largeur en octaves"""
    return lambda f: np.exp(-.5 * (np.log2(f / f0) / largeur) ** 2)


def houle(h, d, f1, creux):
    """une force qui va et vient lentement, entre creux et 1, sans jamais se répéter dans la boucle ; f1 : pas plus vite que ça (Hz)"""
    s = souffle(h, d, lambda f: (f > .8 / d) * (f < f1) * 1.); return creux + (1 - creux) * (.5 + .5 * np.tanh(s * .9))


def rond(d, ou, grains):
    """pose des grains [(s, son), …] sur une boucle, en rond"""
    s = np.zeros(int(round(d * FS)))
    for t, g in zip(ou, grains):
        i = int(t * FS) + np.arange(len(g)); np.add.at(s, i % len(s), g)
    return s


def tinte(modes, d, attaque=.0004):
    """un objet qu'on frappe : [(Hz, force, durée s), …]"""
    t = temps(d); return sum(a * np.sin(PI2 * f * t) * np.exp(-t / q) for f, a, q in modes) * np.minimum(1, t / attaque) * np.minimum(1, (d - t) / d * 6)   # il s'éteint tout à fait : pas de petit clic à la fin


def grain(h, f, q, d, bruit=.5):
    t = temps(d); return (np.sin(PI2 * f * t + h.uniform(0, PI2)) * (1 - bruit) + bruit * h.normal(size=len(t))) * np.exp(-t / q) * np.minimum(1, t / .0011)


def passe(s, bas=None, haut=None, ordre=2):
    """garde ce qui est entre bas et haut (Hz) ; une boucle passe deux fois dans le filtre pour rester ronde"""
    n = len(s); x = np.r_[s, s]
    if bas: x = sosfilt(butter(ordre, bas, "high", fs=FS, output="sos"), x)
    if haut: x = sosfilt(butter(ordre, haut, "low", fs=FS, output="sos"), x)
    return x[n:]


def coup(s, bas=None, haut=None, ordre=2):
    """le même filtre pour un son qui ne se répète pas"""
    if bas: s = sosfilt(butter(ordre, bas, "high", fs=FS, output="sos"), s)
    if haut: s = sosfilt(butter(ordre, haut, "low", fs=FS, output="sos"), s)
    return s


def dehors(s, h, part=.16, d=.5):
    """un peu d'air autour : quelques échos très doux, comme dans une vallée"""
    t = temps(d); r = coup(h.normal(size=len(t)) * np.exp(-t / (d * .24)), 250, 2600); r[: int(.018 * FS)] = 0; r /= np.sqrt((r ** 2).sum()); s = np.r_[s, np.zeros(len(r))]
    return s + part * fftconvolve(s, r)[: len(s)]


def poser(d, L):
    """assemble des coups : [(s, son), …]"""
    s = np.zeros(int(d * FS))
    for t, g in L:
        i = int(t * FS); g = g[: max(0, len(s) - i)]; s[i: i + len(g)] += g
    return s


def glisse(points, d, forme=1.):
    """une note qui se déplace : points [(s, Hz), …] ; renvoie la phase"""
    t = temps(d); x, y = zip(*points); return PI2 * np.cumsum(np.exp(np.interp(t, x, np.log(y)))) / FS


def fenetre(d, monte, tombe):
    t = temps(d); return np.sin(np.clip(t / monte, 0, 1) * np.pi / 2) ** 2 * np.sin(np.clip((d - t) / tombe, 0, 1) * np.pi / 2) ** 2


# ---- les sols : le bruit du pneu, à 18 km/h ----
@son(6)
def lisse(h):   # un beau goudron : un souffle, presque rien
    return souffle(h, 6, lambda f: bosse(420, .85)(f) + .12 * bosse(1500, .7)(f)) * houle(h, 6, 1.2, .8)


def semis(h, d, parS, f, q, bruit=.5, relief=.5):
    """une pluie de petits grains : combien par seconde, entre quelles hauteurs (Hz), de quelle durée (s)"""
    n = int(parS * d); return rond(d, h.uniform(0, d, n), [h.lognormal(0, relief) * grain(h, np.exp(h.uniform(*np.log(f))), h.uniform(*q), q[1] * 6, bruit) for _ in range(n)])


@son(6)
def grain_(h):   # un goudron fatigué : le même souffle, plus rauque, et son grain
    a = souffle(h, 6, lambda f: bosse(520, .9)(f) + .3 * bosse(1500, .6)(f)); b = passe(semis(h, 6, 210, (500, 1900), (.0015, .005)), 300, 3200)
    return (a + .55 * b / b.std()) * houle(h, 6, 2.5, .72)


@son(7)
def gravier(h):   # de petits cailloux qui roulent : des grains ronds, quelques-uns plus gros
    a = passe(semis(h, 7, 95, (700, 3200), (.002, .007), .35, .8), 350, 4200); b = passe(semis(h, 7, 14, (380, 900), (.006, .014), .3, .5), 200, 1800); c = souffle(h, 7, bosse(380, .8))
    return (a / a.std() + .5 * b / b.std() + .55 * c) * houle(h, 7, 3, .6)


@son(6)
def terre(h):   # un chemin damé : sourd, un grain de temps en temps
    a = passe(semis(h, 6, 42, (320, 1200), (.004, .011), .4, .7), 180, 2000); return (.55 * a / a.std() + souffle(h, 6, bosse(300, .8))) * houle(h, 6, 2.5, .68)


@son(6)
def herbe(h):   # l'herbe couchée sous la roue : un froissement doux, qui respire
    a = souffle(h, 6, lambda f: bosse(1900, .6)(f)) * houle(h, 6, 9, .25); return .6 * a + .8 * souffle(h, 6, bosse(260, .7)) * houle(h, 6, 3, .6)


def planches(h, d, parS, modes, ecart, haut, souple):
    """des lames de bois : chaque planche sonne creux, chacune un peu à sa hauteur"""
    n = int(round(parS * d)); ou = (np.arange(n) + h.uniform(-.13, .13, n)) / parS; L = []
    for k in range(n):
        k0 = np.exp(h.normal(0, ecart)); L.append(h.uniform(.55, 1) * tinte([(f * k0 * np.exp(h.normal(0, .015)), a, q) for f, a, q in modes], .22, .0022))
    a = passe(rond(d, ou, L), 110, haut); b = souffle(h, d, bosse(330, .8)); return a / a.std() + souple * b


@son(6)
def bois(h):   # un pont ou une passerelle : grave et creux
    return planches(h, 6, 13, [(172, 1, .042), (287, .7, .03), (505, .35, .018), (880, .12, .01)], .07, 1500, .7)


@son(6)
def terrasse(h):   # des lames fines : plus clair, plus serré
    return planches(h, 6, 19, [(318, 1, .02), (610, .6, .013), (1130, .25, .008)], .05, 2200, .75)


@son(6)
def pave(h):   # des pavés : de petits coups sourds, irréguliers
    n = 66; ou = (np.arange(n) + h.uniform(-.25, .25, n)) / 11; L = [h.uniform(.4, 1) * tinte([(h.uniform(92, 135), 1, .03), (h.uniform(260, 420), .4, .012), (h.uniform(700, 1000), .12, .005)], .15, .003) for _ in range(n)]
    a = passe(rond(6, ou, L), 60, 1600); return a / a.std() + .75 * souffle(h, 6, lambda f: bosse(430, .9)(f))


@son(6)
def pont(h):   # la route sur un pont de pierre : le goudron, avec du creux dessous
    return souffle(h, 6, lambda f: bosse(420, .9)(f) + 1.5 * bosse(165, .3)(f) + .7 * bosse(290, .15)(f)) * houle(h, 6, 1.5, .8)


@son(7)
def neige(h):   # la neige tassée : feutrée, elle craque un peu
    a = passe(semis(h, 7, 60, (600, 2100), (.004, .012), .75, .6), 350, 2600); return (.5 * a / a.std() * houle(h, 7, 5, .2) + souffle(h, 7, bosse(260, .7))) * houle(h, 7, 2, .7)


# ---- le vélo ----
@son(4)
def crampons(h):   # le ronron des gros pneus sur la route : à 18 km/h, 46 crampons par seconde
    t = temps(4); p = PI2 * 46 * t + .5 * np.cumsum(souffle(h, 4, lambda f: (f < 3) * 1.)) / FS * 6; p += np.linspace(0, 1, len(t)) * (PI2 * np.round((p[-1] - p[0]) / PI2) - (p[-1] - p[0]))
    s = sum(a * np.sin(k * p + q) for k, a, q in ((1, .5, 0), (2, 1, .7), (3, .8, 2), (4, .55, 1.1), (5, .3, 3), (6, .16, .2))); return passe(s, 60, 700) * houle(h, 4, 4, .55)


@son(5)
def carbone(h):   # la roue haute ou pleine : un souffle creux qui tourne avec elle
    t = temps(5); tour = .5 + .5 * np.sin(PI2 * 2.4 * t + .6 * np.sin(PI2 * .4 * t)); return souffle(h, 5, lambda f: bosse(235, .16)(f) + .55 * bosse(470, .13)(f) + .22 * bosse(790, .2)(f)) * (.42 + .58 * tour ** 1.6)


def cliquets(h, d, parS, modes, hasard, force, haut):
    n = int(round(parS * d)); ou = (np.arange(n) + h.uniform(-hasard, hasard, n)) / parS; q = .06
    return passe(rond(d, ou, [h.uniform(force, 1) * tinte([(f * np.exp(h.normal(0, .02)), a, u) for f, a, u in modes], q, .0002) for _ in range(n)]), 250, haut)


@son(3)
def libre_fine(h):   # une roue de course : serrée, régulière, un ronronnement clair
    return cliquets(h, 3, 40, [(2750, 1, .0011), (1450, .6, .0016), (4100, .3, .0007)], .04, .8, 5200)


@son(3)
def libre_douce(h):   # une roue de ville : tic tic tic, tranquille
    return cliquets(h, 3, 21, [(1500, 1, .0028), (2350, .45, .0016), (720, .4, .003)], .06, .65, 3600)


@son(3)
def libre_forte(h):   # un tout-terrain : franche, un peu creuse
    a = cliquets(h, 3, 30, [(1150, 1, .003), (2300, .7, .0016), (560, .5, .004)], .05, .7, 4300); return a


@son(4)
def libre_vieille(h):   # un vieux clou : tac, tac… et un cliquet qui traîne
    return cliquets(h, 4, 13, [(880, 1, .005), (1750, .5, .0025), (430, .6, .007)], .16, .3, 2800)


@son(3.2)
def chaine_vieille(h):   # une chaîne sèche : plus basse, avec un petit frottement à chaque tour ; elle ne grince pas ici (« couine », rarement)
    t = temps(3.2); a = passe(semis(h, 3.2, 110, (900, 2400), (.0015, .004), .5, .6), 600, 3000); tour = np.clip(np.sin(PI2 * 1.25 * t), 0, 1) ** 6; return a / a.std() * (.5 + .3 * np.sin(PI2 * 2.5 * t) ** 2) + .45 * souffle(h, 3.2, bosse(1300, .35)) * tour


def clac(h, modes):
    """un changement de vitesse : un seul petit « clac », rond et très court (Kiki, 24/12 : « même en vrai, ça ne fait pratiquement aucun bruit »)"""
    return coup(tinte([(f * np.exp(h.normal(0, .02)), a, q) for f, a, q in modes], .1, .0012), None, 3200)


@son()
def vitesse_fine(h):   # un vélo de route
    return clac(h, [(1500, 1, .004), (2600, .25, .0016), (780, .5, .006)])


@son()
def vitesse_forte(h):   # un tout-terrain : plus plein
    return clac(h, [(1050, 1, .006), (2000, .3, .0025), (500, .7, .009)])


@son()
def vitesse_ronde(h):   # dans le moyeu : « toc »
    return clac(h, [(760, 1, .008), (1480, .3, .004), (380, .6, .011)])


@son()
def vitesse_vieille(h):   # un vieux dérailleur : « cloc »
    return clac(h, [(620, 1, .011), (1240, .35, .005), (320, .6, .014)])


@son()
def couine(h):   # un petit couinement de vieux vélo, arrondi
    d = .19; p = glisse([(0, 1180), (.06, 1520), (.13, 1460), (.19, 1180)], d); return (np.sin(p) + .22 * np.sin(2 * p + .4) + .06 * np.sin(3 * p)) * fenetre(d, .035, .07)


@son()
def craque(h):   # la selle ou le cadre qui travaille : quelques craquements de bois et de cuir
    d = .42; t, L = 0., []
    while t < .3:
        L.append((t, h.uniform(.3, 1) * np.sin(np.pi * (t + .04) / .36) * tinte([(h.uniform(330, 420), 1, .008), (h.uniform(760, 940), .5, .005), (h.uniform(1400, 1700), .15, .003)], .07, .001))); t += h.uniform(.012, .034) * (1 + t * 2)
    return coup(poser(d, L), 200, 2200)


@son(5)
def vent(h):   # l'air aux oreilles : grave, sans sifflement
    return souffle(h, 5, lambda f: 1 / (1 + (f / 330) ** 1.7) * (f > 70)) * houle(h, 5, 1.6, .5)


@son()
def frole(h):   # quelqu'un passe : son souffle et ses pneus
    d = 1.5; t = temps(d); e = np.exp(-.5 * ((t - .6) / np.where(t < .6, .2, .32)) ** 2); a = coup(h.normal(size=len(t)), 260, 1500); b = coup(h.normal(size=len(t)), 1200, 3000); return (a / a.std() + .3 * b / b.std() * e) * e


# ---- les engins ----
@son(4)
def electrique(h):   # une trottinette : un sifflement rond, qui monte avec la vitesse, et ses petites roues
    t = temps(4); p = PI2 * 340 * t + 1.1 * np.sin(PI2 * .75 * t) + .5 * np.sin(PI2 * 1.75 * t); s = np.sin(p) + .42 * np.sin(2 * p + .6) + .2 * np.sin(3 * p + 2) + .07 * np.sin(5 * p); s *= 1 + .1 * np.sin(PI2 * 7 * t)
    return s * .8 + .45 * souffle(h, 4, lambda f: bosse(620, .7)(f))


# ---- la nature ----
@son(9)
def eau(h):   # un ruisseau : des bulles, chacune sa petite note qui remonte, sur un fond qui coule
    d, L, ou = 9, [], []
    for _ in range(int(62 * d)):
        f = np.exp(h.uniform(np.log(420), np.log(1900))); q = h.uniform(.012, .05) * (700 / f) ** .5; t = temps(q * 5); p = PI2 * f * (t + h.uniform(.4, 2.2) * t ** 2); L.append(h.lognormal(0, .7) * np.sin(p) * np.exp(-t / q) * np.minimum(1, t / .003) * (500 / f) ** .35); ou.append(h.uniform(0, d))
    a = rond(d, ou, L); return a / a.std() * houle(h, d, 1.5, .7) + .6 * souffle(h, d, lambda f: bosse(700, .9)(f)) * houle(h, d, 2, .7)


@son(8)
def feuilles(h):   # le vent dans les arbres : un froissement qui va et vient
    return souffle(h, 8, lambda f: bosse(2100, .65)(f) + .5 * bosse(900, .7)(f)) * houle(h, 8, .55, .12)


@son(8)
def grillons(h):   # une nuit d'été, au loin : trois grillons qui ne chantent jamais ensemble
    d, s = 8, 0
    for f, pas, force in ((3950, .47, 1), (4240, .61, .6), (3720, .83, .5)):
        n = int(round(d / pas)); g = []; ou = []
        for k in range(n):
            if h.random() < .12: continue
            u = temps(.105); e = np.zeros_like(u)
            for j in range(3): e += np.exp(-.5 * ((u - .016 - j * .032) / .0062) ** 2)
            g.append(h.uniform(.7, 1) * e * np.sin(PI2 * f * u)); ou.append((k + h.uniform(-.06, .06)) * pas)
        s = s + force * rond(d, np.mod(ou, d), g)
    return s


def oiseau(h, d, notes, air=.2, doux=5200):
    """un chant : notes [(s, durée, [(part, Hz), …], force, tremblement (Hz, part)), …]"""
    L = []
    for t, q, P, a, *v in notes:
        u = temps(q); p = glisse([(x * q, f) for x, f in P], q)
        if v: p = p + v[0][1] * np.mean([f for _, f in P]) / v[0][0] * np.sin(PI2 * v[0][0] * u)
        L.append((t, a * (np.sin(p) + .07 * np.sin(2 * p)) * fenetre(q, min(.02, q * .3), min(.05, q * .45))))
    return dehors(coup(poser(d, L), 200, doux), h, air)


@son()
def mesange(h):   # la charbonnière : « ti-tu, ti-tu, ti-tu »
    N = []
    for k in range(4): N += [(.02 + k * .33, .1, [(0, 4150), (1, 4050)], .8), (.02 + k * .33 + .135, .13, [(0, 3150), (1, 3060)], 1)]
    return oiseau(h, 1.5, N)


@son()
def pinson(h):   # une cascade qui descend, puis une pirouette
    N, t = [], .02
    for k in range(11): f = 4300 - 165 * k; N.append((t, .062, [(0, f * 1.1), (.5, f), (1, f * .86)], .5 + .04 * k)); t += .092 - .002 * k
    return oiseau(h, 1.7, N + [(t, .09, [(0, 2500), (1, 3500)], 1), (t + .1, .17, [(0, 3700), (.35, 3900), (1, 2300)], 1)])


def flute(h, phrase, d):
    N, t = [], .02
    for q, a, b, s in phrase: N.append((t, q, [(0, a), (.45, (a + b) / 2 * 1.03), (1, b)], h.uniform(.8, 1), (24, .012))); t += q + s
    return oiseau(h, d, N, .26, 4200)


@son()
def merle(h):   # le merle : une phrase flûtée, lente
    return flute(h, [(.2, 1950, 2250, .04), (.16, 2250, 1800, .05), (.26, 1700, 1720, .06), (.13, 2300, 2600, .03), (.24, 2450, 1950, .05), (.09, 3000, 3300, .03), (.1, 3400, 2900, 0)], 1.9)


@son()
def merle2(h):   # le même, une autre phrase
    return flute(h, [(.24, 2150, 2150, .05), (.2, 1750, 1980, .05), (.3, 2380, 2050, .09), (.18, 1820, 1650, .04), (.2, 2050, 2350, 0)], 1.8)


@son()
def rougegorge(h):   # le rouge-gorge : un filet de notes qui ruisselle
    N, t = [], .02
    for k in range(17): a = h.uniform(2900, 4300); q = h.uniform(.045, .13); N.append((t, q, [(0, a), (1, a * h.uniform(.78, 1.2))], h.uniform(.35, .9))); t += q + h.uniform(.004, .05)
    return oiseau(h, 2.3, N, .24)


@son()
def coucou(h):   # loin, dans la vallée
    N = []
    for k in range(3): N += [(.03 + k * 1.15, .2, [(0, 655), (.3, 668), (1, 650)], 1), (.03 + k * 1.15 + .33, .34, [(0, 530), (.3, 536), (1, 522)], .85)]
    return oiseau(h, 3.5, N, .42)


@son()
def tourterelle(h):   # « hou-houou-hou », deux fois
    N = []
    for k in range(2): b = .03 + k * 1.45; N += [(b, .24, [(0, 480), (1, 500)], .7), (b + .32, .5, [(0, 505), (.25, 570), (1, 520)], 1, (13, .006)), (b + .92, .28, [(0, 485), (1, 465)], .65)]
    return oiseau(h, 3.1, N, .3)


@son()
def pic(h):   # un pic sur un tronc, dans le bois
    L, t = [], .01
    for k in range(17): L.append((t, np.sin(np.pi * (k + 2.5) / 20) * tinte([(980 * np.exp(h.normal(0, .02)), 1, .011), (1630, .5, .006), (560, .6, .014)], .1, .0008))); t += .046 - .0009 * k
    return dehors(coup(poser(.85, L), 300, 2800), h, .5, .9)


@son()
def buse(h):   # très haut, au-dessus du col
    d = 1.; p = glisse([(0, 2100), (.1, 2550), (.35, 2350), (1, 1650)], d); s = (np.sin(p) + .3 * np.sin(2 * p) + .1 * np.sin(3 * p)) * fenetre(d, .07, .5) * (1 + .15 * np.sin(PI2 * 31 * temps(d))); return dehors(coup(s, 500, 3800), h, .4, .8)


@son()
def alouette(h):   # au-dessus des prés : un long ruban de notes, tout là-haut
    N, t = [], .02
    while t < 2.6:
        f = h.uniform(2900, 4200); m = h.integers(2, 6); q = h.uniform(.035, .06)
        for _ in range(m): N.append((t, q, [(0, f), (.5, f * 1.13), (1, f)], .55 * np.sin(np.pi * min(1, (t + .3) / 3))  + .2)); t += q + .012
        t += h.uniform(.01, .05)
    return oiseau(h, 3., N, .3, 4600)


@son()
def chouette(h):   # la hulotte : « hou… hou-hou-houuu »
    N = [(.03, .55, [(0, 425), (.3, 452), (1, 430)], .9), (1.7, .12, [(0, 420), (1, 430)], .45), (1.95, .12, [(0, 425), (1, 432)], .5), (2.2, .95, [(0, 425), (.2, 455), (1, 418)], 1, (6.5, .012))]
    return oiseau(h, 3.4, N, .5, 2200)


def cloche(modes, force, d):
    return force * tinte(modes, d, .0012)


@son()
def troupeau(h):   # deux ou trois clarines, au loin, sans aucun rythme
    L = []; t = .05
    while t < 2.6: k = h.choice([1., 1.19, .86]); L.append((t, cloche([(560 * k, 1, .22), (842 * k, .6, .16), (1295 * k, .35, .09), (2020 * k, .1, .05)], h.uniform(.35, 1), .9))); t += h.uniform(.14, .62)
    return dehors(coup(poser(3.4, L), 250, 2400), h, .5, .9)


@son()
def declic(h):   # l'appareil photo : le miroir qui monte, puis qui retombe ; feutré
    souffle_ = lambda d: h.normal(0, .5, int(d * FS)) * np.exp(-temps(d) / (d / 4)); return coup(poser(.22, [(.006, souffle_(.03)), (.078, .7 * souffle_(.035)), (.004, clac(h, [(1250, .7, .012), (2350, .45, .008), (640, .5, .016)])), (.074, .8 * clac(h, [(980, .8, .014), (1900, .4, .009), (520, .5, .018)]))]), 350, 5000)


# ---- les klaxons : courts, francs, jamais stridents ----
@son()
def k_sonnette(h):   # la sonnette de ville : « dring-dring »
    L = []
    for b in (0, .3):
        for k in range(6): L.append((.004 + b + k * .033, (.6 + .4 * (k % 2)) * tinte([(2093, 1, .42), (2108, .55, .38), (3480, .3, .14), (5010, .22, .09)], 1.3, .0006)))
    return coup(poser(1.5, L), 600, 6500) * fenetre(1.5, .001, .4)


@son()
def k_klaxon(h):   # la poire : « pou-ète »
    def pouet(d, f):
        p = glisse([(0, f * .86), (.05, f), (d * .75, f * .985), (d, f * .8)], d); s = sum(np.sin(k * p + k * .3) / k ** .9 for k in range(1, 15)); a = coup(s, 420, 900); b = coup(s, 900, 2100); u = np.clip(temps(d) / .09, 0, 1)
        return (a * (1.25 - .5 * u) + b * (.25 + .75 * u)) * fenetre(d, .022, .07)
    return dehors(poser(.8, [(.004, pouet(.17, 262)), (.23, 1.1 * pouet(.36, 311))]), h, .1, .3)


@son()
def k_grelots(h):   # des grelots
    L = [];
    for b in (0, .19, .38, .57):
        for _ in range(9): f = h.uniform(3300, 5600); L.append((.004 + b + abs(h.normal(0, .018)), h.uniform(.3, 1) * tinte([(f, 1, .07), (f * 1.51, .3, .035), (f * .52, .16, .03)], .4, .0008)))
    return coup(poser(1.15, L), 900, 6800)


@son()
def k_clarine(h):   # la cloche de vache : « clong, clong »
    M = [(523, 1, .32), (790, .75, .24), (1240, .45, .13), (1905, .22, .07), (2720, .1, .04)]; return dehors(coup(poser(1.35, [(.004, .85 * tinte(M, 1., .0012)), (.27, tinte([(f * 1.004, a, q) for f, a, q in M], 1., .0012))]), 250, 4200), h, .12, .4)


@son()
def k_canard(h):   # « coin-coin »
    def coin(d, f):
        p = glisse([(0, f * 1.02), (.05, f * 1.12), (d, f * .78)], d); s = np.tanh(3 * (np.sin(p) + .5 * np.sin(2 * p + .8))) + .25 * h.normal(size=int(round(d * FS))) * (.5 + .5 * np.sin(p)); a = coup(coup(s, 850), None, 1500, 3); b = coup(coup(s, 1900), None, 2900); return (a + .4 * b) * fenetre(d, .012, .08)
    return poser(.62, [(.004, coin(.17, 245)), (.27, 1.05 * coin(.24, 232))])


@son()
def k_trompe(h):   # l'auto d'autrefois : « a-ou-ga »
    d = 1.05; p = glisse([(0, 190), (.16, 330), (.3, 470), (.56, 485), (.7, 330), (1.05, 215)], d); s = sum(np.sin(k * p + .5 * k) / k ** .75 for k in range(1, 13)); s = coup(s, 330, 1900) * (1 + .22 * np.sin(PI2 * 38 * temps(d))); return dehors(s * fenetre(d, .05, .2) * np.interp(temps(d), [0, .14, .2, .32, .6, 1.05], [.8, 1, .62, 1, 1, .7]), h, .12, .35)


# ---- le temps qu'il fait et les bêtes du monde vivant (code/vie/sons_vie.js) : au loin, rares, jamais au premier plan ----
@son(9)
def pluie(h):   # la pluie sur l'herbe et la route : un froissement doux, et de petites gouttes par-dessus
    d, L, ou = 9, [], []
    for _ in range(int(130 * d)): f = np.exp(h.uniform(np.log(900), np.log(3600))); L.append(h.lognormal(0, .6) * grain(h, f, 3, .02, .8)); ou.append(h.uniform(0, d))
    a = rond(d, ou, L); return passe(.55 * a / a.std() + souffle(h, d, lambda f: bosse(1900, .95)(f) + .25 * bosse(600, .7)(f)) * houle(h, d, .7, .75), None, 5200)


@son(8)
def mouille(h):   # la route mouillée : la même route, plus feutrée, avec un filet d'eau sous le pneu ; ni goutte, ni battement, rien d'aigu (Kiki, 25/12 : les deux premiers étaient « à revoir »)
    d = 8; return passe(souffle(h, d, lambda f: bosse(520, .60)(f) + .20 * bosse(1250, .45)(f)) * houle(h, d, .45, .78), 220, 2000)


@son()
def tonnerre(h):   # très loin, derrière les collines : un roulement qui s'éteint
    d = 6.5; t = temps(d); e = sum(a * np.exp(-.5 * ((t - c) / np.where(t < c, w * .45, w)) ** 2) for c, a, w in [(.6, 1, .5), (1.5, .75, .6), (2.4, .5, .7), (3.6, .3, .9)]); s = coup(h.normal(size=len(t)), 42, 190, 3); return dehors(s * e * (1 + .3 * np.sin(PI2 * 3.1 * t + 1)), h, .4, 1.2)


def lisse_(t, a, b):
    u = np.clip((t - a) / (b - a), 0, 1); return u * u * (3 - 2 * u)


def voix(p, formants, n=22, pente=1.15):
    """une gorge : une note et ses harmoniques, à travers des formants [(Hz, largeur, force)]"""
    f0 = np.gradient(p) * FS / PI2; s = 0
    for k in range(1, n): f = f0 * k; s = s + np.sin(k * p + 1.7 * k) / k ** pente * sum(a * np.exp(-.5 * ((f - c) / w) ** 2) for c, w, a in formants) * (f < 7000)
    return s


def chemin(P, d):
    """une valeur qui passe en douceur par les points (s, valeur)"""
    t = temps(d); x = np.interp(t, *zip(*P)); k = int(.09 * FS); return np.convolve(np.pad(x, k, "edge"), np.hanning(2 * k + 1) / np.hanning(2 * k + 1).sum(), "valid")


def gorge(h, f0, d, tube, bouche, rauque, souffle_=.02):
    """une vraie gorge : des bouffées d'air, une par battement, jamais deux pareilles, dans un tube dont les résonances bougent.
    f0(t) : la note ; tube : [(Hz bouche fermée, Hz ouverte, largeur)] ; bouche(t) : 0 fermée, 1 ouverte ; rauque : de combien un battement sur deux est plus faible"""
    n = int(d * FS); s = np.zeros(n); T = 0.; k = 0; derive = 0.
    while T < d - .02:   # le battement : l'air s'ouvre un chemin, puis se referme d'un coup ; c'est ce coup qui sonne
        derive = .92 * derive + .008 * h.normal(); f = f0(T) * (1 + derive + .004 * h.normal()); N = FS / f; i = int(T * FS); m = int(N * .62); u = np.arange(m) / m; o = bouche(T); g = (1 - rauque * o * (k % 2)) * (1 + .06 * h.normal())
        x = np.where(u < .70, .5 * (1 - np.cos(np.pi * u / .70)), np.cos(np.pi / 2 * (u - .70) / .30)); x = x + souffle_ * (1 + 2 * o) * h.normal(size=m) * x; e = min(n, i + m) - i; s[i: i + e] += g * x[:e]; T += 1 / f; k += 1
    s = np.diff(s, prepend=0.); y = [0.] * n; x = s.tolist(); B = [bouche(i / FS) for i in range(0, n, 64)]
    for a, b, w in tube:   # les résonances, l'une après l'autre ; elles glissent quand la bouche s'ouvre
        y1 = y2 = 0.; y = [0.] * n
        for i in range(n):
            if i % 64 == 0: F = a + (b - a) * B[i // 64]; r = np.exp(-np.pi * w / FS); c1 = float(2 * r * np.cos(PI2 * F / FS)); c2 = float(-r * r); g = 1 - c1 - c2
            v = g * x[i] + c1 * y1 + c2 * y2; y2 = y1; y1 = v; y[i] = v
        x = y
    return np.array(y)


@son()
def vache(h):   # une vache, de l'autre côté du pré (Kiki, 25/12 : la première sonnait comme une corne, la deuxième n'allait pas non plus) : basse, courte, la bouche fermée d'abord, puis qui s'ouvre à moitié
    d = 1.9; c = lambda P: (lambda t: float(np.interp(t, *zip(*P)))); f0 = c([(0, 92), (.35, 98), (.75, 121), (1.15, 126), (1.5, 108), (1.9, 84)]); o = c([(0, 0), (.42, .02), (.72, .7), (1.15, .85), (1.5, .45), (1.9, .05)])
    s = gorge(h, f0, d, [(190, 265, 55), (420, 560, 80), (760, 905, 110), (1120, 1240, 150), (1500, 1580, 210)], o, .16); e = chemin([(0, 0), (.10, .30), (.45, .45), (.85, 1), (1.2, .92), (1.55, .42), (1.9, 0)], d)
    return dehors(coup(s * e[:len(s)], 75, 1250), h, .5, 1.2)


def tole(h, f, d=.7, mat=1., etoffe=0.):
    """une cloche de tôle rivetée : beaucoup de partiels serrés, sans rapport simple entre eux, qui s'éteignent vite, et le petit choc du battant ; etoffe : ses aigus en moins"""
    M = [(1, 1., .15), (1.27, .62, .12), (1.61, .72, .10), (2.08, .40, .07), (2.55, .34, .055), (3.17, .22, .04), (3.9, .13, .028), (4.7, .07, .02)]; t = temps(d)
    s = tinte([(f * q * (1 + .012 * h.normal()), a * h.uniform(.55, 1.2) * np.exp(-etoffe * (q - 1)), r * mat * h.uniform(.85, 1.15)) for q, a, r in M], d, .0016)
    return s + .35 * coup(h.normal(size=len(t)), 500, 1700) * np.exp(-t / .006) * np.minimum(1, t / .001)


def battant(h, n, serre=(.16, .34), pause=(1.1, 2.4)):
    """deux ou trois coups rapprochés quand elle tire sur l'herbe, puis plus rien : [(s, force), …]"""
    T = []; t = .06
    while len(T) < n:
        for k in range(h.integers(1, 4)): T.append((t, (1, .55, .35)[k] * h.uniform(.7, 1))); t += h.uniform(*serre)
        t += h.uniform(*pause)
    return T[:n]


@son()
def clarines(h):   # un troupeau qui broute, là-bas : trois cloches de tôle, mates, fondues dans l'air (deuxième version : la première, trop grave, sonnait comme un xylophone)
    L = [(t + o, v * g * tole(h, f, mat=.85, etoffe=.25)) for f, o, v in ((470, 0, 1.), (610, .55, .7), (805, 1.2, .45)) for t, g in battant(h, 4)]
    return dehors(coup(poser(6.4, L), 230, 1700, 1), h, .60, 1.3)


@son()
def clarine_seule(h):   # une seule vache, une cloche de tôle sèche : deux ou trois petits coups, puis plus rien
    h = np.random.default_rng(7); return dehors(coup(poser(4.6, [(t, g * tole(h, 545, mat=1., etoffe=.12)) for t, g in battant(h, 6, pause=(.9, 2.))]), 260, 2600, 1), h, .30, .9)


@son()
def clarine_ronde(h):   # une cloche de bronze, plus douce, qui sonne un peu plus longtemps
    h = np.random.default_rng(7); M = lambda: tinte([(655 * (1 + .001 * h.normal()), 1, .42), (655 * 2.0, .42, .26), (655 * 2.42, .26, .24), (655 * 3.05, .10, .14)], 2.2, .003)
    return dehors(coup(poser(5.4, [(.06, .9 * M()), (.62, .45 * M()), (2.5, .8 * M()), (3.2, .35 * M())]), 240, 2200, 1), h, .30, 1.1)


@son(6)
def train(h):   # l'autorail sur son viaduc : un ronron grave, et les joints des rails, tac-tam… tac-tam
    d = 6; g = [(95, 1, .10), (170, .6, .07), (410, .25, .03), (900, .08, .012)]; ou, L = [], []
    for k in range(6):
        for u, a in ((0, .8), (.13, 1), (.46, .55), (.59, .7)): ou.append(k + u + h.normal(0, .004)); L.append(a * tinte([(f * h.uniform(.97, 1.03), q, r) for f, q, r in g], .5, .004))
    a = rond(d, ou, L); m = rond(d, [0], [np.sin(PI2 * 74 * temps(d)) + .5 * np.sin(PI2 * 111 * temps(d) + 1) + .22 * np.sin(PI2 * 222 * temps(d))]); return passe(.9 * a / a.std() + .7 * m / m.std() * houle(h, d, 2, .8) + .5 * souffle(h, d, lambda f: bosse(420, .9)(f)), None, 1600)


# ---- la mise en paquet ----
def faire(nom):
    f, d = SONS[nom]; h = np.random.default_rng(sum(ord(c) * 31 ** i for i, c in enumerate(nom)) % 2 ** 32); s = f(h); s = s - s.mean()
    if d:
        s = s / s.std() * FORCE; e = np.percentile(np.abs(s), 99.97); s = np.tanh(s / max(e, .5) / 1.2) * max(e, .5) * 1.2 if e > .5 else s; k = int(BORD * FS); assert len(s) == round(d * FS), nom
        return np.r_[s[-k:], s, s[:k]]
    s = s / np.abs(s).max() * POINTE; fin = np.nonzero(np.abs(s) > .0012)[0][-1] + 1; s = s[:fin]; k = min(len(s), int(.02 * FS)); s[-k:] *= np.linspace(1, 0, k); return s


def serrer(x):
    return subprocess.run(["ffmpeg", "-loglevel", "error", "-f", "f32le", "-ar", str(FS), "-ac", "1", "-i", "-", "-c:a", "libmp3lame", "-b:a", "56k", "-f", "mp3", "-map_metadata", "-1", "-"], input=x.astype("<f4").tobytes(), capture_output=True, check=True).stdout


if __name__ == "__main__":
    t0 = time.time()
    with ThreadPoolExecutor(4) as ex:
        X = dict(zip(SONS, ex.map(faire, SONS))); M = dict(zip(SONS, ex.map(serrer, X.values())))
    if "--ecoute" in sys.argv:
        from scipy.io import wavfile
        d = Path(sys.argv[sys.argv.index("--ecoute") + 1]); d.mkdir(parents=True, exist_ok=True)
        for n, x in X.items(): wavfile.write(d / f"{n.rstrip('_')}.wav", FS, (np.clip(x, -1, 1) * 32767).astype(np.int16))
    T, o = {}, 0
    for n, m in M.items(): T[n.rstrip("_")] = [o, len(m), SONS[n][1]]; o += len(m)
    e = json.dumps(T, separators=(",", ":")).encode(); (ICI.parent / "coureur/sons.bin").write_bytes(struct.pack("<I", len(e)) + e + b"".join(M.values()))
    print(f"{len(T)} sons, {sum(len(x) for x in X.values()) / FS:.0f} s, {(4 + len(e) + o) // 1024} Ko, en {time.time() - t0:.0f} s")
