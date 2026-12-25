"""La marche des bêtes à quatre pattes (troisième passe, 25/12 : Kiki, « leur animation quand ils marchent est à revoir »).

Une patte a quatre os : le quatrième est le pied, qui reste à plat, se soulève par le talon, puis pend pendant qu'il avance. Ce qui fait une vraie marche :
    devant    une patte qui porte est droite : le « genou » ne plie qu'en l'air ; c'est le coude qui absorbe
    derrière  le grasset et le jarret plient toujours ensemble (un tendon les relie chez la vache, le cheval, le chevreuil)
    le corps  le bassin tourne et s'incline avec les hanches, le garrot et la croupe montent chacun leur tour, la tête plonge quand une patte de devant porte tout le poids
Un pied posé ne glisse jamais : chaque patte est calculée depuis l'endroit où il touche le sol.
    P = Pattes(OS, {"av": (x, 0, z), "ar": (x, 0, z)})      la pointe de chaque pied, à gauche ; OS vient de `squelette`
    q = P.poser(q, "av", 0, z=.1)                            un pied, à 10 cm devant sa place
    P.allure(24, .8, .65, PAS, …)                            un cycle"""
import numpy as np
from vie_gestes import adoucir, cote, plier

NOMS = {"av": ("av1", "av2", "av3", "av4"), "ar": ("ar1", "ar2", "ar3", "ar4")}
PAS = {"ar_g": 0, "av_g": .24, "ar_d": .5, "av_d": .74}; TROT = {"ar_g": 0, "av_d": .02, "ar_d": .5, "av_g": .52}   # quand chaque pied se pose
tour = lambda v, d: (lambda c, s: np.array([v[0] * c - v[1] * s, v[0] * s + v[1] * c]))(np.cos(np.radians(d)), np.sin(np.radians(d)))   # (y, z), autour de x
onde = lambda u, la, n=1: np.cos(2 * np.pi * n * (u - la))   # 1 au moment « la »


def squelette(corps, bassin, cou1, cou2, tete, machoire, oreille, queue, av, ar):
    """les os ; av, ar : (épaule ou hanche, coude ou grasset, genou ou jarret, boulet), à gauche"""
    O = {"corps": (None, corps), "bassin": ("corps", bassin), "cou1": ("corps", cou1), "cou2": ("cou1", cou2), "tete": ("cou2", tete), "machoire": ("tete", machoire)}
    for s in (0, 1): O["oreille" + cote(s)] = ("tete", (oreille[0] * (1 - 2 * s), *oreille[1:]))
    for i, p in enumerate(queue): O[f"queue{i + 1}"] = ("bassin" if i == 0 else f"queue{i}", p)
    for bout, L in (("av", av), ("ar", ar)):
        for s in (0, 1):
            for i, p in enumerate(L): O[NOMS[bout][i] + cote(s)] = (("corps" if bout == "av" else "bassin") if i == 0 else NOMS[bout][i - 1] + cote(s), (p[0] * (1 - 2 * s), *p[1:]))
    return O


class Pattes:
    def __init__(p, OS, bouts, lie=.95): p.OS, p.bouts, p.lie, p.rate = OS, bouts, lie, 0.   # lie : de combien le jarret plie quand le grasset plie d'un degré ; rate : de combien, au pire, un pied n'a pas pu atteindre sa place

    def poser(p, q, bout, s, z=0., y=0., a=0., genou=0., x=0.):
        """la pointe du pied à z, y, x de sa place au repos ; a : le pied, + : sur la pointe ; genou : de combien plie celui de devant"""
        n = [k + cote(s) for k in NOMS[bout]]; m = np.array([1 - 2 * s, 1, 1]); A, B, C, D = (np.array(p.OS[k][1], float) for k in n); E = np.array(p.bouts[bout], float) * m; M = plier(p.OS, q)[p.OS[n[0]][0]]; R = M[:3, :3]
        t = E + [x * m[0], y, z]; t[1:] += tour((D - E)[1:], a); f = R.T @ (t - M[:3, 3]) - A; tangage = np.degrees(np.arctan2(R[2, 1], R[1, 1])); G = np.arange(-60, 125, .5)
        r2, r3 = (-G, np.full(len(G), float(genou))) if bout == "av" else (G, -p.lie * G); L = np.array([(B - A)[1:] + tour((C - B)[1:], i) + tour((D - C)[1:], i + j) for i, j in zip(r2, r3)]); d = np.hypot(*L.T)
        k = int(d.argmax()); d, L, r2, r3 = d[k:], L[k:], r2[k:], r3[k:]; veut = float(np.hypot(f[1], f[2])); lat = np.degrees(np.arcsin(np.clip((f[0] - (D - A)[0]) / veut, -.5, .5))); p.rate = max(p.rate, veut - d[0], d[-1] - veut)
        i = int(np.argmin(np.abs(d - veut))) if veut > d.min() else len(d) - 1; j = np.clip(i + (1 if d[i] > veut else -1), 0, len(d) - 1); w = 0. if i == j else np.clip((veut - d[i]) / (d[j] - d[i] + 1e-12), 0, 1); v = L[i] + (L[j] - L[i]) * w; r2, r3 = r2[i] + (r2[j] - r2[i]) * w, r3[i] + (r3[j] - r3[i]) * w
        r1 = np.degrees(np.arctan2(f[2], f[1]) - np.arctan2(v[1], v[0])); r1 = (r1 + 180) % 360 - 180; q = dict(q); q[n[0]] = (r1, 0, lat); q[n[1]] = (r2, 0, 0); q[n[2]] = (r3, 0, 0); q[n[3]] = (a - tangage - r1 - r2 - r3, 0, -lat); return q

    def debout(p, q, av=(0, 0), ar=(0, 0)):
        """les quatre pieds à plat ; av, ar : de combien le gauche et le droit sont devant leur place : personne ne se tient au garde-à-vous"""
        for bout, Z in (("av", av), ("ar", ar)):
            for s in (0, 1): q = p.poser(q, bout, s, Z[s])
        return q

    def allure(p, n, pas, appui, quand, corps, leve=(.06, .05), genou=55., talon=(24, 52), place=(0, 0), serre=(0, 0), pointe=.34, traine=0.):
        """un cycle en n postures, et les mètres qu'il parcourt. pas : la longueur parcourue pendant qu'un pied est posé ; appui : la part du cycle où il l'est ; corps(u) : ce que fait le reste ; leve : (devant, derrière) ;
        talon : le pied quand il quitte le sol, puis en l'air ; place : le milieu du pas, devant ou derrière la place au repos ; serre : les pieds se rapprochent du milieu en marchant ; pointe : quand le pied est au plus haut ; traine : au galop, de combien ceux de derrière restent en arrière avant de revenir"""
        R = []; p.rate = 0.; V = pas / appui; vol = 1 - appui
        for k in range(n):
            u0 = k / n; q = corps(u0)
            for i, bout in enumerate(("av", "ar")):
                for s in (0, 1):
                    u = (u0 - quand[bout + cote(s)]) % 1
                    if u < appui: t = u / appui; z, y, a, g = pas * (.5 - t), 0., talon[0] * adoucir(np.clip((t - .74) / .26, 0, 1)), 0.
                    else:
                        t = t1 = (u - appui) / vol; r0, r1 = -V * vol, -V * vol * .55   # il part et il arrive à la vitesse du sol : ni secousse, ni glissade
                        if traine: r0 = r1 = -V * vol * .25
                        if traine and i: t = t1 ** (1 + traine)
                        z = (2 * t ** 3 - 3 * t ** 2 + 1) * -pas / 2 + (t ** 3 - 2 * t ** 2 + t) * r0 + (3 * t ** 2 - 2 * t ** 3) * pas / 2 + (t ** 3 - t ** 2) * r1; t = t1; e = np.log(.5) / np.log(pointe); y = leve[i] * np.sin(np.pi * t ** e) ** 1.35
                        a = talon[0] + (talon[1] - talon[0]) * adoucir(t / .28) if t < .28 else talon[1] + (-7 - talon[1]) * adoucir((t - .28) / .52) if t < .8 else -7 * (1 - adoucir((t - .8) / .2)); g = genou * np.sin(np.pi * min(1, t / .92) ** .80) ** 1.25 if i == 0 else 0.
                    r = p.rate; q = p.poser(q, bout, s, z + place[i], y, a, g, -serre[i]); p.rate = p.rate if u < appui else r   # en l'air, une patte tendue à fond n'est pas une faute
            R.append(q)
        if p.rate > .012: print(f"   ! un pied n'atteint pas sa place : {p.rate * 100:.1f} cm")
        return R, V


def au_pas(h, tete=4., cou=(6., 0, -3.), bas=.012, queue=4., tenue=None, vif=1., oreilles=True):
    """le corps d'une bête de h mètres au garrot qui marche. tete : de combien l'encolure plonge à chaque appui de devant (degrés) ; cou : comment elle est portée ; bas : de combien le corps descend, en part de sa hauteur"""
    def corps(u):
        q = dict(tenue or {}); q["place"] = (.006 * h * onde(u, .325), -bas * h + .0035 * h * onde(u, .20, 2), .004 * h * onde(u, .1, 2)); lacet = -1.6 * vif * onde(u, .22); plonge = onde(u, .075, 2)
        q["corps"] = (1.0 * vif * onde(u, .325, 2), lacet, .8 * onde(u, .575)); q["bassin"] = (.7 * vif * onde(u, .30, 2), -lacet - 3.6 * vif * onde(u, .98), -2.6 * vif * onde(u, .80)); q["cou1"] = (cou[0] + tete * .75 * plonge, -lacet * .7, 0); q["cou2"] = (cou[1] + tete * .35 * plonge, 0, 0); q["tete"] = (cou[2] - tete * .55 * onde(u, .10, 2), 0, 0)
        for i, k in enumerate(("queue1", "queue2", "queue3")): x = q.get(k, (0, 0, 0)); q[k] = (x[0], x[1], x[2] + queue * (1 - .1 * i) * onde(u, .92 + .07 * i))
        return q
    return corps


def au_trot(h, tete=1.5, cou=(4., 0, -2.), bas=.02, saute=.018, queue=3., tenue=None):
    """au trot : le corps rebondit deux fois par cycle, le dos reste tendu, la tête ne bouge presque pas"""
    def corps(u):
        q = dict(tenue or {}); q["place"] = (0, -bas * h - saute * h * onde(u, .20, 2), 0); lacet = -1.2 * onde(u, .02); q["corps"] = (.6 * onde(u, .1, 2), lacet, 0); q["bassin"] = (0, -lacet - 3 * onde(u, .98), -1.8 * onde(u, .74)); q["cou1"] = (cou[0] + tete * onde(u, .24, 2), -lacet * .8, 0); q["cou2"] = (cou[1], 0, 0); q["tete"] = (cou[2] - tete * onde(u, .24, 2), 0, 0)
        for i, k in enumerate(("queue1", "queue2", "queue3")): x = q.get(k, (0, 0, 0)); q[k] = (x[0] + queue * onde(u, .30 + .06 * i, 2), x[1] + queue * .8 * onde(u, .95 + .08 * i), x[2])
        return q
    return corps


def au_galop(h, plie=20., creuse=-5., tangage=6., saute=.10, bas=.06, porte=(.32, .86), cou=(2., 0, 0), tenue=None, plus=None):
    """en bonds : les pieds de derrière se posent autour de u = 0 et poussent, il s'allonge en l'air, retombe sur ceux de devant, puis se ramasse, le dos rond, pour ramener les autres loin devant. saute : la hauteur des deux vols (h : au garrot) ; porte : quand il est au plus haut"""
    def corps(u):
        q = dict(tenue or {}); vol = sum(k * np.exp(-((((u - m + .5) % 1) - .5) / .13) ** 2) for m, k in zip(porte, (1., .62))); t = tangage * onde(u, .70); rond = onde(u, .95)
        q["place"] = (0, -bas * h + saute * h * vol, 0); q["corps"] = (t + plie * .22 * rond, 0, 0); q["bassin"] = (-plie * rond + creuse, 0, 0); q["cou1"] = (cou[0] - t * .8 - plie * .12 * rond, 0, 0); q["cou2"] = (cou[1], 0, 0); q["tete"] = (cou[2] - t * .2, 0, 0)
        for k, v in (plus(u) if plus else {}).items(): q[k] = v
        return q
    return corps


BOND = {"ar_g": .98, "ar_d": .03, "av_g": .44, "av_d": .53}


def membre(s, P, bout, cuisse, jambe, canon, pied, fond=.05, fin=.6):
    """les volumes d'une patte. cuisse : l'épaule ou la cuisse, muscles compris, jusqu'au ventre ; jambe : jusqu'au genou ou au jarret ; canon : jusqu'au boulet ; pied : le paturon et le sabot ; des lignes (x, y, z, en travers, d'avant en arrière)"""
    n = [k + "_g" for k in NOMS[bout]]
    for os, A, f in zip(n, (cuisse, jambe, canon, pied), (fond * 1.7, fond, fond * fin, fond * fin * .5)): s.tube(os, A, miroir=True, fond=f)
    return s
