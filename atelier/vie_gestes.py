"""Plier une bête : ses os tournent autour de leurs articulations. Les pattes sont calculées à rebours, depuis l'endroit où le sabot se pose : il ne glisse jamais.

Une posture : {os: (x, y, z) en degrés, "place": (x, y, z) du corps en mètres}. Tourner autour de x : + pique du nez, et envoie une patte en arrière.
Le jeu (code/vie/betes.js) refait exactement le même calcul que `plier`."""
import numpy as np

cote = lambda s: ("_g", "_d")[s]


def matrice(x, y, z):   # Y, puis X, puis Z : l'ordre du jeu
    x, y, z = np.radians([x, y, z]); cx, sx, cy, sy, cz, sz = np.cos(x), np.sin(x), np.cos(y), np.sin(y), np.cos(z), np.sin(z)
    return np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]]) @ np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]]) @ np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]])


def plier(OS, q):
    M = {}
    for nom, (parent, p) in OS.items():
        R = matrice(*q.get(nom, (0, 0, 0))); p = np.array(p, float); A = np.eye(4); A[:3, :3] = R; A[:3, 3] = p - R @ p
        if parent is None: A[:3, 3] += q.get("place", (0, 0, 0)); M[nom] = A
        else: M[nom] = M[parent] @ A
    return M


def tendre(OS, q, chaine, bout, cible, angle, sens=None):
    """trois os à la suite (une patte, ou le cou et la tête) : leur bout va en cible (y, z), le dernier os penché de `angle` degrés. Le reste de la posture est gardé"""
    a, b, c = chaine; parent = OS[a][0]; M = plier(OS, q)[parent]; H, K, C, F = (np.array(p, float) for p in (OS[a][1], OS[b][1], OS[c][1], bout)); x = q.get(a, (0, 0, 0))
    R = M[:3, :3]; tangage = np.degrees(np.arctan2(R[2, 1], R[1, 1])); f = R.T @ (np.array([F[0] + M[0, 3], *cible]) - M[:3, 3]); phi = np.radians(angle - tangage)
    tourne = lambda v, t: np.array([v[0] * np.cos(t) - v[1] * np.sin(t), v[0] * np.sin(t) + v[1] * np.cos(t)]); th = lambda v: np.arctan2(v[1], v[0]); H, K, C, F, f = H[1:], K[1:], C[1:], F[1:], f[1:]
    c2 = f - tourne(F - C, phi); l1, l2 = np.linalg.norm(K - H), np.linalg.norm(C - K); d = np.linalg.norm(c2 - H); d2 = np.clip(d, abs(l1 - l2) + 1e-3, (l1 + l2) * .9985); u = (K - H)[0] * (C - K)[1] - (K - H)[1] * (C - K)[0]; s = np.sign(u) if sens is None else sens
    k2 = H + l1 * np.array([np.cos(th(c2 - H) - s * np.arccos(np.clip((l1 ** 2 + d2 ** 2 - l2 ** 2) / (2 * l1 * d2), -1, 1))), np.sin(th(c2 - H) - s * np.arccos(np.clip((l1 ** 2 + d2 ** 2 - l2 ** 2) / (2 * l1 * d2), -1, 1)))])
    c3 = H + (c2 - H) * d2 / max(d, 1e-9); r1 = th(k2 - H) - th(K - H); r2 = th(c3 - k2) - th(C - K) - r1; r3 = phi - r1 - r2; w = lambda t: float(np.degrees((t + np.pi) % (2 * np.pi) - np.pi))
    q = dict(q); q[a] = (w(r1), x[1], x[2]); q[b] = (w(r2), 0, 0); q[c] = (w(r3), *q.get(c, (0, 0, 0))[1:]); return q


PATTE = {"av": ("av1", "av2", "av3"), "ar": ("ar1", "ar2", "ar3")}


def pied(OS, PIEDS, q, bout, s, z=0., y=0., angle=0.):
    """pose un pied : z et y, l'écart avec sa place au repos ; angle : le canon (0 : comme au repos, + : plié vers l'arrière)"""
    p = PIEDS[bout]; return tendre(OS, q, [n + cote(s) for n in PATTE[bout]], (p[0] * (1 - 2 * s), p[1], p[2]), (p[1] + y, p[2] + z), angle)


def adoucir(t): return t * t * (3 - 2 * t)


def allure(OS, PIEDS, n, pas, appui, leve, phases, tenue, av=(-14, 24, 62), ar=(-10, 26, 48), corps=None):
    """un cycle en n postures. pas : la longueur parcourue pendant qu'un pied est posé ; appui : la part du cycle où il est posé ; leve : (avant, arrière) ; phases : quand chaque pied se pose
    {"ar_g": 0, …} ; av, ar : l'angle du canon quand le pied se pose, quand il part, quand il est en l'air ; corps(u) : ce que fait le reste du corps. Rend les postures et les mètres d'un cycle"""
    R = []
    for k in range(n):
        u0 = k / n; q = dict(tenue); q.update(corps(u0) if corps else {})
        for bout, (pose, part, vole), h in (("av", av, leve[0]), ("ar", ar, leve[1])):
            for s in (0, 1):
                u = (u0 - phases[bout + cote(s)]) % 1
                if u < appui: t = u / appui; z, y, a = pas * (.5 - t), 0., pose + (part - pose) * adoucir(t)
                else: t = (u - appui) / (1 - appui); z = pas * (-.5 + adoucir(t)); y = h * np.sin(np.pi * t ** .85) ** 1.3; a = part + (vole - part) * adoucir(t / .4) if t < .4 else vole + (pose - vole) * adoucir((t - .4) / .6)
                q = pied(OS, PIEDS, q, bout, s, z, y, a)
        R.append(q)
    return R, pas / appui


def ranger(OS, q):
    """une posture en nombres : trois angles (radians) par os, puis la place du corps"""
    return np.r_[np.radians([q.get(n, (0, 0, 0)) for n in OS]).ravel(), q.get("place", (0, 0, 0))]
