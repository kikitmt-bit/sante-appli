"""Le parcours japonais, les arbres. Un arbre est fait de bouquets : des cartes tournées vers la caméra, chacune avec son dessin de feuilles (japon_planche.py) et deux couleurs, à l'ombre et au soleil,
calculées une fois pour toutes (la face tournée vers le soleil, ce que les autres bouquets cachent). Près de la route, beaucoup de petits bouquets ; au loin, quelques grands."""
from functools import lru_cache
import numpy as np
from japon_pays import SOLEIL, liss


# ---- un arbre : ses bouquets (x, y, h, taille, normale, ce que les autres lui cachent), pour un pied en (0, 0, 0) et une taille de 1
def boule(h, n):
    q = h.normal(size=(n, 3)); return q / np.linalg.norm(q, axis=1, keepdims=True)
def cache(P, B, moi):
    """la part de soleil qui arrive en P à travers les boules B (x, y, z, r) ; moi : la boule à laquelle appartient chaque point"""
    v = P[:, None] - B[None, :, :3]; b = (v * SOLEIL).sum(2); d2 = (v ** 2).sum(2) - b ** 2; r = B[None, :, 3]; l = np.sqrt(np.maximum(0, r ** 2 * .92 - d2)); dans = np.clip(np.minimum(2 * l, l - b), 0, None); return np.exp(-1.15 * (dans / r.mean()).sum(1))


def cimes(P, t):
    """jamais un bouquet détaché en l'air : chacun touche ceux d'en dessous"""
    haut = -1.
    for i in np.argsort(P[:, 2]):
        if haut > 0: P[i, 2] = min(P[i, 2], haut + .52 * t[i])
        haut = max(haut, P[i, 2] + .52 * t[i])


@lru_cache(None)
def modele(sorte, graine, n):
    """n bouquets -> P (n, 3), taille (n), lumière (n) de 0 à 1, profondeur (n) de 0 (au cœur, en bas) à 1 ; l'arbre fait 1 m de haut"""
    h = np.random.default_rng(graine * 97 + len(sorte)); s = SOLEIL
    if sorte in ("feuillu", "erable", "buisson"):
        k = {"feuillu": 9, "erable": 8, "buisson": 6}[sorte]; rx, rz, zc = {"feuillu": (.30, .27, .62), "erable": (.42, .22, .66), "buisson": (.50, .38, .42)}[sorte]
        q = boule(h, k); q[:, 2] = np.where(q[:, 2] < -.35, -q[:, 2] * .7, q[:, 2]); q[0] = (0, 0, .85); B = np.c_[q[:, :2] * rx * .68, zc + q[:, 2] * rz * .72, h.uniform(.115, .165, k) * (1.35 if sorte == "buisson" else 1.08)]; B = np.r_[B, [[0, 0, zc, rx * .72]]]
        i = h.choice(len(B), n, p=(p := B[:, 3] ** 2 * np.r_[np.ones(k), .4]) / p.sum()); q = boule(h, n); q[:, 2] = np.where(q[:, 2] < -.5, -q[:, 2], q[:, 2]); P = B[i, :3] + q * B[i, 3:4] * h.uniform(.72, 1.02, n)[:, None]; g = P - [0, 0, zc]; g /= np.linalg.norm(g / [rx, rx, rz], axis=1, keepdims=True) + 1e-6; nn = q * .62 + (P - [0, 0, zc]) / [rx, rx, rz] * .5; nn /= np.linalg.norm(nn, axis=1, keepdims=True) + 1e-6
        prof = np.clip(np.linalg.norm((P - [0, 0, zc]) / [rx, rx, rz], axis=1), 0, 1.2) / 1.2; lum = np.clip((nn @ s) * .84 + .34, 0, 1) * (.26 + .74 * cache(P + s * .02, B, i)); t = 1.55 * rx / np.sqrt(n) * h.uniform(.85, 1.2, n) * (1.5 if sorte == "buisson" else 1.75) + .035
        P[:, 2] = np.maximum(P[:, 2], .02 if sorte == "buisson" else .2); return P, t, np.clip(lum * 1.35, 0, 1), np.clip(.55 * prof + .45 * liss(zc - rz, zc + rz * .5, P[:, 2]), 0, 1)
    if sorte == "cedre":   # un grand fuseau aux masses étagées
        t = h.random(n) ** .80; z = .11 + .89 * t; e = np.clip((1 - t), 0, 1) ** .88; a = h.uniform(0, 6.283, n); lobe = np.sin(a * 2 + t * 11 + graine * 1.9) * .6 + np.sin(a * 3 - t * 23 + graine) * .4; masse = .90 + .20 * lobe * (t < .88); r_ = .168 * np.clip(e, .045, None) * masse * h.uniform(.55, 1.06, n)
        P = np.c_[r_ * np.cos(a), r_ * np.sin(a), z - r_ * .22]; nn = np.c_[np.cos(a), np.sin(a), np.full(n, .5)]; nn /= np.linalg.norm(nn, axis=1, keepdims=True); lum = np.clip((nn @ s) * .92 + .34 + .22 * lobe, 0, 1) * (.50 + .50 * r_ / np.maximum(.168 * np.clip(e, .045, None) * masse, 1e-3)); ta = (.140 / np.sqrt(n / 40.) + .010) * (.30 + .95 * e) * h.uniform(.85, 1.2, n); cimes(P, ta); return P, ta, np.clip(lum * 1.2, 0, 1), np.clip(.35 + .5 * r_ / .168 + .3 * t, 0, 1)
    if sorte == "pin":   # un pin tordu : des nuages d'aiguilles plats
        k = 7; B = np.array([(np.cos(i * 2.4 + graine) * (.10 + .24 * (1 - i / k)), np.sin(i * 2.4 + graine) * (.10 + .24 * (1 - i / k)), .46 + .5 * i / (k - 1), .15 * (1.25 - .6 * i / k)) for i in range(k)]); i = h.integers(0, k, n); q = boule(h, n); q[:, 2] = np.abs(q[:, 2]) * .36; P = B[i, :3] + q * B[i, 3:4] * h.uniform(.3, 1.1, n)[:, None]; lum = np.clip(q @ s * .5 + .62, 0, 1) * (.45 + .55 * cache(P + s * .03, B * [1, 1, 1, .7], i)); return P, np.full(n, .62 / np.sqrt(n / 3.)) * h.uniform(.85, 1.2, n), np.clip(lum * 1.3, 0, 1), np.clip(.5 + q[:, 2], 0, 1)
    if sorte == "bambou":   # le plumet d'une tige : le haut penche
        t = h.random(n) ** .8; z = .34 + .66 * t; a = h.uniform(0, 6.283, n); r_ = .085 * np.sin(np.pi * np.clip(t * .9 + .1, 0, 1)) ** .7 * h.uniform(.3, 1.1, n); w = graine * 1.7; P = np.c_[r_ * np.cos(a) + .13 * t ** 2.2 * np.cos(w), r_ * np.sin(a) + .13 * t ** 2.2 * np.sin(w), z - .05 * t ** 3]; nn = np.c_[np.cos(a) * .8, np.sin(a) * .8, np.full(n, .6)]; return P, np.full(n, .155 / np.sqrt(n / 14.)) * h.uniform(.8, 1.2, n), np.clip((nn @ s) * .5 + .55, 0, 1), np.clip(.4 + .6 * t, 0, 1)
    raise ValueError(sorte)


# les couleurs : à l'ombre la feuille sombre, à l'ombre la feuille claire ; au soleil la sombre, au soleil la claire (mesurées sur l'image validée)
TEINTES = {"feuillu": ((24, 58, 44), (52, 98, 50), (64, 118, 40), (188, 226, 74)), "clair": ((34, 70, 40), (72, 118, 48), (92, 146, 40), (212, 240, 86)), "bleu": ((22, 54, 42), (48, 94, 52), (56, 108, 46), (160, 210, 88)), "cedre": ((14, 44, 40), (34, 82, 58), (42, 100, 48), (152, 210, 92)), "erable": ((36, 70, 38), (84, 128, 48), (112, 156, 40), (222, 238, 98)), "rouge": ((66, 20, 34), (124, 34, 38), (150, 44, 34), (238, 116, 66)), "pin": ((20, 50, 44), (46, 88, 56), (56, 104, 48), (156, 196, 84)),
           "bambou": ((40, 76, 42), (92, 136, 54), (112, 156, 48), (220, 236, 112)), "buisson": ((26, 62, 40), (58, 106, 46), (76, 132, 38), (196, 232, 74))}
def couleurs(teinte, lum, fond, h, var=.07, voile=1.):
    """-> sombre et clair (n, 3), de 0 à 255. lum : le soleil reçu ; fond : 0 au cœur du feuillage, 1 dehors ; voile : l'ombre des autres arbres"""
    a, b, c, d = (np.array(v, float) for v in TEINTES[teinte]); l = (lum * voile)[:, None]; f = (.62 + .38 * fond)[:, None] * (1 + h.normal(0, var, len(lum)))[:, None]; l = np.clip(l * 1.18, 0, 1); l = l * l * (3 - 2 * l); s, k = (a * (1 - l) + c * l) * f, (b * (1 - l) + d * l) * f; return np.clip(s, 0, 255), np.clip(k, 0, 255)
