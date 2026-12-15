"""Les raids (Kiki, 15/12/2026 ; le premier : « Cadoizo géant », du vendredi 18 au dimanche 20/12/2026).

Un Pokémon géant, des points de vie, tous les joueurs ensemble : 1 point d'effort = 1 dégât, du premier au dernier jour du raid. Battu à
temps = une Shiny Ball pour chaque joueur qui a fait au moins `mini` dégâts ; sinon il s'enfuit, et personne ne perd rien. Les points d'effort
de la semaine sont déjà visibles par tous (la course de la semaine) : le raid ne montre rien de nouveau.

Deux fichiers de la branche data (jamais d'identifiant dans ce dépôt public) :
- `data/raids.json`, écrit à la main : {"2026-12-18": {"nom": "Cadoizo géant", "pokemon": 225, "pv": 1500, "jours": 3, "mini": 100}}
- `data/raids_degats.json`, écrit par montre.py à chaque calcul : {"2026-12-18": {"<joueur>": {"2026-12-18": 120}}}. Chaque partie est calculée à
  part : sans ce fichier, il faudrait rejouer les parties de tous les joueurs pour en ouvrir une. Un chiffre n'y baisse jamais : un raid gagné le reste.
Les points de PV se règlent sur les vrais week-ends : du vendredi au dimanche, à quatre, 945 à 1 687 points sur les cinq premiers."""
import datetime as dt

FICHIER = "data/raids.json"
DEGATS = "data/raids_degats.json"
ANNONCE, APRES = 2, 2  # jours avant le raid où on l'annonce ; jours après où l'on voit encore le résultat (les montres des autres arrivent en retard)
MINI = 100


def lire_tout(racine):
    """(les raids, les dégâts connus). Une erreur de lecture = pas de raid : le jeu ne plante jamais pour ça."""
    try:
        f = racine([FICHIER, DEGATS])
        return f.get(FICHIER) or {}, f.get(DEGATS) or {}
    except Exception:  # noqa: BLE001
        return {}, {}


def bornes(debut, r):
    """(premier jour, dernier jour) d'un raid, ou None si le fichier est mal écrit."""
    try:
        d = dt.date.fromisoformat(debut)
        int(r["pv"])
        return d, d + dt.timedelta(days=int(r.get("jours") or 3) - 1)
    except (KeyError, TypeError, ValueError):
        return None


def _jours(d0, d1):
    return [str(d0 + dt.timedelta(days=k)) for k in range((d1 - d0).days + 1)]


def avec_moi(degats, moi, points):
    """Les dégâts de tous, les miens à jour : le plus grand du fichier et de ma partie, jour par jour. points = {jour: mes points d'effort}."""
    miens = degats.get(moi) or {}
    return {**degats, moi: {j: max(miens.get(j) or 0, round(points.get(j) or 0)) for j in {*miens, *points}}}


def battu_le(r, d0, d1, degats):
    """Le jour où le Pokémon tombe : le premier où les dégâts de tous, additionnés, valent ses PV. None : encore debout."""
    total = 0
    for j in _jours(d0, d1):
        total += sum(max(x.get(j) or 0, 0) for x in degats.values())
        if total >= int(r["pv"]):
            return j
    return None


def du_jour(raids, degats, moi, points, jour):
    """La Shiny Ball due ce jour-là : [(clé, ball)]. Le premier jour où le Pokémon est battu ET où j'ai fait mes dégâts. points = les miens, jusqu'à ce jour."""
    out = []
    for debut, r in raids.items():
        b = bornes(debut, r)
        if not b or not b[0] <= jour <= b[1]:
            continue
        d = avec_moi(degats.get(debut) or {}, moi, {j: p for j, p in points.items() if str(b[0]) <= j <= str(jour)})
        battu = battu_le(r, *b, d)
        if not battu or battu > str(jour):
            continue
        fait = lambda fin: sum(n for j, n in d[moi].items() if str(b[0]) <= j <= fin)  # noqa: E731
        hier, mini = str(jour - dt.timedelta(days=1)), int(r.get("mini") or MINI)
        if fait(str(jour)) >= mini and not (battu <= hier and fait(hier) >= mini):
            out.append({"cle": cle(debut), "ball": "shiny", "types": None, "raison": f"⚔️ Raid gagné : {r.get('nom') or 'Pokémon géant'}"})
    return out


def cle(debut):
    return f"raid{debut.replace('-', '')}"


def etat(raids, degats, moi, points, aujourd):
    """Ce que l'écran montre : le raid annoncé, en cours, ou tout juste fini ; None sinon."""
    for debut, r in sorted(raids.items(), reverse=True):
        b = bornes(debut, r)
        if not b or not b[0] - dt.timedelta(days=ANNONCE) <= aujourd <= b[1] + dt.timedelta(days=APRES):
            continue
        d = avec_moi(degats.get(debut) or {}, moi, {j: p for j, p in points.items() if str(b[0]) <= j <= str(b[1])})
        faits = {i: sum(max(x.get(j) or 0, 0) for j in _jours(*b)) for i, x in d.items()}
        return {"nom": r.get("nom") or "Pokémon géant", "pokemon": r.get("pokemon"), "decor": r.get("decor"), "pv": int(r["pv"]), "mini": int(r.get("mini") or MINI),
                "debut": debut, "fin": str(b[1]), "quand": "avant" if aujourd < b[0] else "fini" if aujourd > b[1] else "pendant",
                "degats": faits, "moi": moi, "total": sum(faits.values()), "battu": battu_le(r, *b, d)}
    return None


def noter(raids, degats, points, aujourd):
    """Les dégâts à écrire, avec les points d'effort de chacun ({joueur: {jour: points}}) : seulement les raids du moment, jamais à la baisse."""
    out = {k: {i: dict(x) for i, x in v.items()} for k, v in degats.items()}
    for debut, r in raids.items():
        b = bornes(debut, r)
        if not b or not b[0] <= aujourd <= b[1] + dt.timedelta(days=APRES):
            continue
        for qui, pts in points.items():
            mien = out.setdefault(debut, {}).setdefault(qui, {})
            for j in _jours(*b):
                if j in pts and j <= str(aujourd):
                    mien[j] = max(mien.get(j) or 0, round(pts[j]))
    return out
