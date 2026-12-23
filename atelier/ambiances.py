"""Fabrique ambiances/ : ce que chaque heure et la neige changent au petit col.   python atelier/ambiances.py [ciels] [soir] [neige]   (rien : tout, ~1 min)

    ciels   le ciel et les nuages de chaque ambiance, repeints d'après ceux de la fin d'après-midi (niveau/ciel.webp, nuages.webp) ; les étoiles
    soir    les longues ombres du coucher de soleil (soir-chemins.webp) et l'ombre sur le cycliste (soir-ombre.bin)
    neige   la lumière sur les prés blancs (neige-chemins.webp) et les herbes sèches (neige-touffes.webp)
À refaire après chaque atelier/niveau.py : les ombres suivent les arbres. Les lumières elles-mêmes sont dans code/monde/ambiances.js."""
import json, sys, time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage
import relief
from relief import lisse

ICI = Path(__file__).resolve().parent; NIVEAU, SORTIE = ICI.parent / "niveau", ICI.parent / "ambiances"; T0 = time.time(); dire = lambda *a: print(f"{time.time() - T0:5.1f} s ", *a, flush=True)
lire = lambda nom: np.array(Image.open(NIVEAU / (nom + ".webp"))).astype(float) / 255
V = lambda *c: np.array(c, float); mele = lambda a, b, t: a * (1 - t[..., None]) + b * t[..., None]
AZ = 212 / 360   # le soleil et la lune sont du même côté que le soleil de l'après-midi : les ombres du sol gardent leur sens


def ecrire(nom, a, perte=None):
    a = np.clip(np.round(a * 255), 0, 255).astype("u1"); f = SORTIE / (nom + ".webp")
    Image.fromarray(a).save(f, "WEBP", **(dict(lossless=True, quality=100, method=4, exact=True) if perte is None else dict(quality=perte, method=6))); dire(f.name, f.stat().st_size // 1024, "Ko")


# bas, milieu, haut : le dégradé du ciel ; sombre, clair : les deux tons des nuages ; soleil : (hauteur en radians, couleur, force) ; reste : ce qui reste du ciel d'origine ; brume : jusqu'à quelle hauteur elle monte ; nuages : leur force
CIELS = {
    "brume": dict(bas=V(.905, .908, .868), milieu=V(.85, .888, .876), haut=V(.60, .75, .84), sombre=V(.835, .872, .876), clair=V(.95, .945, .91), soleil=(.27, V(1, .90, .66), .42), reste=.12, brume=(V(.885, .895, .86), .42), nuages=.75),
    "soir": dict(bas=V(1, .64, .36), milieu=V(.91, .48, .48), haut=V(.33, .30, .56), sombre=V(.52, .31, .50), clair=V(1, .68, .46), soleil=(.143, V(1, .60, .26), .9), reste=0, brume=None, nuages=1),
    "nuit": dict(bas=V(.142, .218, .362), milieu=V(.060, .106, .228), haut=V(.020, .041, .112), sombre=V(.058, .097, .18), clair=V(.16, .222, .348), soleil=(.183, V(.25, .33, .5), .5), reste=0, brume=None, nuages=1),
    "neige": dict(bas=V(.90, .925, .945), milieu=V(.66, .795, .905), haut=V(.27, .50, .76), sombre=V(.735, .80, .885), clair=V(.965, .98, 1.), soleil=(.40, V(1, .95, .84), .22), reste=0, brume=(V(.87, .91, .95), .10), nuages=1),
}


def ciels(nom):
    C = CIELS[nom]; F, N = lire("ciel"), lire("nuages"); lum = lambda c: c @ [.2126, .7152, .0722]
    def grille(h, l, bas, haut): return np.meshgrid((np.arange(l) + .5) / l, bas + (np.arange(h) + .5) / h * (haut - bas))
    def halo(u, y): h, coul, k = C["soleil"]; x, z = ((u - AZ + .5) % 1 - .5) * 6.2832 * np.cos(y), y - h; q = np.hypot(x, z); return coul, k, (.55 * np.exp(-q * q * 9) + .35 * np.exp(-np.abs(z) * 7) * np.exp(-x * x * .8)) * k, np.exp(-q * q * 5) * .35 * k, q
    u, y = grille(*F.shape[:2], -.1047198, 1.2217)   # de -6 à 70 degrés
    c = mele(mele(C["bas"], C["milieu"], lisse(0, .3, y)), C["haut"], lisse(.18, .95, y)); c = c * (1 - C["reste"]) + F * C["reste"]; coul, k, g, _, q = halo(u, y); c = c + coul * g[..., None]
    if nom == "nuit":   # la voie lactée : une bande pâle, en travers, à l'opposé de la lune ; et la lueur de la lune
        c += V(.10, .13, .2) * np.exp(-q * q * 30)[..., None]; w = y - .72 - .34 * np.sin((u - .06) * 6.2832); b = np.exp(-(w / .12) ** 2) * (.62 + .38 * np.sin(u * 46 + 3 * np.sin(y * 9)) * np.sin(y * 21 + 2 * np.sin(u * 25))); c += V(.052, .062, .105) * b[..., None]
    if C["brume"]: c = mele(c, C["brume"][0], 1 - lisse(0, C["brume"][1], y))
    ecrire(nom + "-ciel", c)
    u, y = grille(*N.shape[:2], 0, .7330383); a = N[..., 3]; r = lum(N[..., :3]) / np.maximum(a, .01); n = mele(C["sombre"], C["clair"], lisse(.80, .955, r)); _, _, _, g, _ = halo(u, y); n = n + coul * g[..., None]; f = (eclaircie() if nom == "nuit" else a) * C["nuages"]
    if C["brume"]: n = mele(n, C["brume"][0], 1 - lisse(0, C["brume"][1], y))
    ecrire(nom + "-nuages", np.dstack([np.minimum(n, 1) * f[..., None], f]))


def eclaircie():
    """les nuages de la nuit : les mêmes, amincis plus ou moins selon l'endroit, pour laisser voir les étoiles"""
    a = lire("nuages")[..., 3]; h, l = a.shape; b = np.concatenate([a[:, -200:], a, a[:, :200]], 1); d = ndimage.distance_transform_edt(b > .5)[:, 200:-200]; u, y = np.meshgrid(np.arange(l) / l * 6.2832, np.arange(h) / h)
    m = 26 + 15 * np.sin(3 * u + 2 * np.sin(2 * u)) + 9 * np.sin(7 * u + 5 * y); return ndimage.gaussian_filter(lisse(m - 1, m + 1, d), .5)


def etoiles(n=640):
    """leur place (azimut, hauteur) et leur éclat : jamais sur un nuage, jamais collées, plus nombreuses dans la voie lactée"""
    h = np.random.default_rng(23); A = eclaircie(); L = []
    while len(L) < n:
        u, y = h.random(), .035 + 1.1 * h.random() ** 2.1   # surtout près de l'horizon : c'est là qu'on regarde en roulant
        w = y - .72 - .34 * np.sin((u - .06) * 6.2832); x = ((u - AZ + .5) % 1 - .5) * 6.2832 * np.cos(y)
        if h.random() > .4 + .6 * np.exp(-(w / .16) ** 2) or np.hypot(x, y - .183) < .075: continue
        if y < .7330383 and A[max(0, int(y / .7330383 * A.shape[0]) - 4):int(y / .7330383 * A.shape[0]) + 5, max(0, int(u * A.shape[1]) - 5):int(u * A.shape[1]) + 6].max() > .1: continue
        if any(np.hypot(((u - a + .5) % 1 - .5) * 6.28 * np.cos(y), y - b) < .017 for a, b, _ in L): continue
        L.append((u, y, h.random() ** 3.2))
    E = np.array(L); E[:, 1] /= 1.2; (SORTIE / "nuit-etoiles.bin").write_bytes(np.round(E * 65535).astype("<u2").tobytes()); dire(n, "étoiles")


def soir():
    """le soleil est à 7 degrés : les ombres sont trois fois plus longues, plus encore quand le terrain descend. Tout le semis est refait, seules ses ombres sont gardées"""
    import emballage, foret, niveau, ouvrages
    from foret import LARGE; from peinture import PX, N, douce, ovale; X0, Z0, COTE = relief.X0, relief.Z0, relief.COTE
    def longue(s, x, z, k, sorte):
        y = s.sol(x, z); pente = (s.sol(min(x + 6.78, X0 + COTE - 2), max(z - 4.24, Z0 + 2)) - y) / 8; e = np.clip(.72 / max(.16, .27 + pente), .9, 3.4); L = LARGE[sorte]; ph = x * 1.7 + z
        if sorte == "sapin": l, a = 9.2 * k * e, 2.25 * k * L; return s.p.ombre(x, z, 0, l, a + 2.4, lambda u, w: douce(np.where(u < 0, a * .8 - np.hypot(u, w), np.minimum(((a * .82 + .2 * a * np.sin(u * 3.1 / k + ph)) * (1 - u / l) - np.abs(w)) * .97, (1 - u / l) * l)), u, k))
        c, a, b = 7.4 * k * e, 3.4 * k * min(2.6, e), 3.1 * k * L; s.p.ombre(x, z, 0, c + a, max(a, b) + 2.4, lambda u, w: douce(np.maximum(np.where((u > -.3) & (u < c), .36 * k - np.abs(w), -9), ovale(u - c, w, a, b) + .16 * b * np.sin(np.arctan2(w, u - c) * 5 + ph)), u, k))
    foret.Semis.ombre_arbre = longue; R = niveau.pays(); peint = niveau.peinture_gardee(); paquet = emballage.Paquet(); foret.semer(R, paquet, peint, ouvrages.poser(R, paquet, peint), False)
    niveau.ecrire_image("soir-chemins", peint.image(), SORTIE / "soir-chemins.webp"); X, Z, _ = R.chemin; o = niveau.ndimage_flou(peint.lire(peint.om, X, Z)) * .67; (SORTIE / "soir-ombre.bin").write_bytes(np.round(np.clip(o, 0, 1) * 255).astype("u1").tobytes())


def neige():
    """des prés blancs : les bosses au soleil presque blanches, les creux et les versants à l'ombre bleutés ; un bourrelet le long de la route dégagée"""
    import niveau; p = niveau.peinture_gardee(); from peinture import PX
    a = np.array(Image.open(NIVEAU / "chemins.webp")).astype(float); clair = lisse(76, 128, ndimage.gaussian_filter(p.C[..., 0] * .5 + p.C[..., 1] * .5, 1.1))
    H = ndimage.gaussian_filter(p.H, 1.3); dz, dx = np.gradient(H, PX); raide = np.hypot(dx, dz); grand = ndimage.gaussian_filter(p.H, 9); creux = np.clip((H - grand) * .16, -.12, .1)
    n = mele(V(.74, .82, .955), V(1.02, 1.01, .995), np.clip(clair + creux, 0, 1)) * (1 - .10 * lisse(.45, .95, raide))[..., None]; f = np.minimum(p.f, 40)
    n *= (1 - .10 * lisse(1.9, .9, np.abs(f - 1.1)) + .055 * lisse(1.3, .4, np.abs(f - 2.5)))[..., None]   # le bourrelet poussé par le chasse-neige : son ombre contre la route, puis son dos clair
    k = lisse(.5, -.1, p.dur)[..., None]; eau = lisse(.3, -.2, niveau.pays().eau(p.X, p.Z).reshape(p.X.shape))[..., None]; o = a[..., :3] / 128; n = n * (1 - np.maximum(k, eau)) + o * np.maximum(k, eau)
    q = np.dstack([n * 128 / 255, a[..., 3] / 255]); q[:6, :6] = np.array([133, 131, 127, 0]) / 255; ecrire("neige-chemins", q)
    t = lire("touffes"); l = t[..., :3] @ [.3, .59, .11]; vert = (t[..., 1] > t[..., 0] * 1.04) & (t[..., 1] > t[..., 2] * 1.1); c = t[..., :3].copy(); c[vert] = mele(V(.50, .45, .34), V(.86, .80, .62), lisse(.22, .62, l))[vert]; c[~vert] = mele(V(.60, .64, .72), V(.95, .97, 1.), lisse(.5, .72, l))[~vert]; ecrire("neige-touffes", np.dstack([c, t[..., 3]]))


if __name__ == "__main__":
    SORTIE.mkdir(exist_ok=True); quoi = sys.argv[1:] or ["ciels", "soir", "neige"]
    with ThreadPoolExecutor(2) as E:
        J = ([E.submit(ciels, n) for n in CIELS] + [E.submit(etoiles)] if "ciels" in quoi else []) + [E.submit(globals()[n]) for n in ("neige",) if n in quoi]; [j.result() for j in J]
    if "soir" in quoi: soir()   # en dernier : il change la peinture gardée en mémoire
