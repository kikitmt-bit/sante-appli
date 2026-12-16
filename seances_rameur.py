"""Les séances de rameur enregistrées par le téléphone posé sur le siège (pour ceux qui ont coché le rameur dans Mon matériel, sans Streamlit).

data/rameur/seances.json = le résumé de chaque séance (lu par l'appli et par montre.py) ; data/rameur/brut/<séance>.json = les capteurs, pour régler
la détection après coup. Pour le jeu, une séance devient une vraie séance de rameur de la journée (`fusionner`) : points, défis et missions n'ont
aucune règle à part, et une séance que la montre a aussi enregistrée ne compte qu'une fois.
"""
import datetime as dt
import json
import statistics
from html import escape
from zoneinfo import ZoneInfo

import seances_danse as sd

TZ = ZoneInfo("Europe/Paris")
FICHIER = "data/rameur/seances.json"
BRUT = "data/rameur/brut/{}.json"
MIN_COUPS_APPRENTISSAGE = 20  # en dessous, le rapport distance / coups ne veut rien dire

# Toutes les machines de « La Rivière » (14/11, étape 1 du plan) : une séance a le même format sur chacune, avec "machine" en plus (absent = le rameur).
# Le rameur reste dans FICHIER (son apprentissage, Carapuce, la mission Otaria, la carte de Santé ne lisent que lui) ; les autres vont dans AUTRES.
# Pour Poké Fit, chacune devient la séance de la montre qui lui ressemble, avec ses règles à elle (aucune règle nouvelle) :
# machine -> (type de séance Google, nom, ce qu'on compte). Distance : celle lue sur la machine (`saisi`) ou mesurée par un capteur Bluetooth
# (`capteur`) compte ; celle que le jeu estime (`estime`, le marcheur elliptique n'a pas d'écran) s'affiche avec ≈ et ne compte jamais.
AUTRES = "data/machines/seances.json"
MACHINES = {"rameur": ("ROWING_MACHINE", "Rameur", "coups"), "elliptique": ("ELLIPTICAL", "Marcheur elliptique", "tours"), "velo": ("BIKING_STATIONARY", "Vélo", "tours")}


def machine_de(s):
    return s.get("machine") if s.get("machine") in MACHINES else "rameur"


def _date(iso):
    return dt.datetime.fromisoformat(iso.replace("Z", "+00:00"))


def _intervalle(point):
    iv = (sd_contenu(point).get("interval") or {})
    return _date(iv["startTime"]), _date(iv["endTime"])


def sd_contenu(point):
    """Le contenu d'une séance du résumé : {"exercise": {...}}."""
    return point.get("exercise") or {}


def _recouvre(a0, a1, b0, b1):
    """Deux séances sont la même si elles se recouvrent sur plus de la moitié de la plus courte."""
    commun = (min(a1, b1) - max(a0, b0)).total_seconds()
    return commun > 0 and commun > min((a1 - a0).total_seconds(), (b1 - b0).total_seconds()) / 2


def _vraie_distance(s):
    """La distance qui compte : lue sur la machine, sinon mesurée par un capteur. Jamais celle que le jeu estime."""
    return (s.get("saisi") or {}).get("distance") or (s.get("capteur") or {}).get("distance")


def texte_details(s):
    d = s.get("saisi") or {}
    out = []
    if _vraie_distance(s):
        out.append(f"{round(_vraie_distance(s))} m")
    elif (s.get("estime") or {}).get("distance"):
        out.append(f"≈ {round(s['estime']['distance'])} m")
    if s.get("cadence"):
        out.append(f"{round(s['cadence'])} {MACHINES[machine_de(s)][2]}/min")
    watts = d.get("watts") or (s.get("capteur") or {}).get("watts")
    if watts:
        out.append(f"{round(watts)} W")
    return out


# Le rameur compte à la minute près (Kiki, 18/11) : le cœur met une ou deux minutes à monter, et 10 min ramées donnaient 7 à 10 min « en zone »,
# impossible à savoir avant. Chaque minute ramée à au moins CADENCE_SPORT coups (seuil choisi par Kiki) = une minute de sport dans Poké Fit
# (missions.avec_coeur l'ajoute au sport du jour, sans compter deux fois le cœur haut de la séance). Seulement le rameur : les autres machines n'ont
# pas de coups qui disent l'effort aussi bien.
CADENCE_SPORT = 20
# Le vélo aussi (Kiki, 9/12) : sur un vélo d'appartement le cœur monte moins (46 min le 8/12, 5 min à 132 bpm ou plus). Chaque minute à
# WATTS_SPORT watts de moyenne ou plus (par_min.w, envoyé par Pathetico, Bulle, la Red Zone, le résumé NBA et Vélo + série) = une minute de sport. Réglé sur sa séance
# du 8/12 : ~100 W au rythme tranquille, 150 à 200 W quand le cœur passait 132. Une séance sans watts par minute ne compte que par le cœur. 120 W jusqu'au 15/12, 115 depuis (Kiki : jamais sous 110).
WATTS_SPORT = 115


def minutes_sport(s):
    """Les minutes de sport d'une séance de rameur : ses minutes à CADENCE_SPORT coups ou plus (par_min.cad, une case par minute depuis le premier
    coup, pauses retirées) ; sans le détail minute par minute, tout son temps ramé si sa cadence moyenne y est, sinon rien. À vélo : ses minutes
    à WATTS_SPORT watts ou plus (par_min.w)."""
    if machine_de(s) == "velo":
        return sum(1 for w in (s.get("par_min") or {}).get("w") or [] if (w or 0) >= WATTS_SPORT)
    if machine_de(s) != "rameur":
        return 0
    cad = (s.get("par_min") or {}).get("cad") or []
    if cad:
        return sum(1 for c in cad if (c or 0) >= CADENCE_SPORT)
    if (s.get("cadence") or 0) >= CADENCE_SPORT:
        return int((s.get("actif_s") or s.get("duree_s") or 0) // 60)
    return 0


def point_de(s, montre=None):
    """Une séance d'une machine -> une séance comme celles de la montre, dont elle garde le cœur et les calories si elle l'a vue aussi.
    La clé "rameur" (le nom vient du premier, le rameur) = ce qu'on en sait, en texte, pour la page Santé."""
    debut, fin = _date(s["debut"]).astimezone(dt.timezone.utc), _date(s["fin"]).astimezone(dt.timezone.utc)
    resume = dict(sd_contenu(montre).get("metricsSummary") or {}) if montre else {}
    saisi = s.get("saisi") or {}
    if _vraie_distance(s):
        resume["distanceMillimeters"] = _vraie_distance(s) * 1000
    if saisi.get("kcal"):
        resume["caloriesKcal"] = saisi["kcal"]
    coeur = s.get("coeur") or {}  # le cœur 24 h sur 24 de la montre pendant la séance (ajouter_coeurs), si la montre ne l'a pas enregistrée
    if coeur.get("moy") and not resume.get("averageHeartRateBeatsPerMinute"):
        resume["averageHeartRateBeatsPerMinute"] = coeur["moy"]
    if coeur.get("max") and not resume.get("maxHeartRateBeatsPerMinute"):
        resume["maxHeartRateBeatsPerMinute"] = coeur["max"]
    type_, nom, _ = MACHINES[machine_de(s)]
    return {"exercise": {"exerciseType": type_, "displayName": nom, "activeDuration": f"{round(s['duree_s'])}s",
                         "interval": {"startTime": debut.strftime("%Y-%m-%dT%H:%M:%SZ"), "endTime": fin.strftime("%Y-%m-%dT%H:%M:%SZ")},
                         "metricsSummary": resume, "rameur": texte_details(s), "minutes_sport": minutes_sport(s)}}


# ---------- Le cœur de la montre pendant une séance (14/12, Kiki) ----------
# Les séances de Pathetico, de Bulle, de la Red Zone… n'ont pas de cœur : la montre ne les a pas enregistrées. Mais elle mesure le cœur 24 h sur 24
# (fichier du jour, minute par minute) : montre.py (ajouter_coeurs) recopie dans chaque séance d'une machine le cœur de ses minutes, une fois que la
# montre les a envoyées : s["coeur"] = {"moy", "max", "courbe": [bpm de chaque minute depuis la minute du début]}. {} = la montre n'a rien mesuré.
COEUR_JOURS = 45      # une séance plus vieille n'est plus regardée
COEUR_ATTENTE = 2     # jours : après, on garde ce qu'il y a, même incomplet (montre oubliée, pas synchronisée)


def _secondes_locales(iso):
    t = _date(iso).astimezone(TZ)
    return t.date(), t.hour * 3600 + t.minute * 60 + t.second


def coeur_de(s, types, types_lendemain=None, maintenant=None):
    """Le cœur de la montre pendant une séance (types = ceux du fichier du jour de son début, types_lendemain si elle passe minuit) -> le bloc
    "coeur", ou None si la montre n'a pas encore tout envoyé (on réessaiera)."""
    j0, d = _secondes_locales(s["debut"])
    j1, f = _secondes_locales(s["fin"])
    if j1 > j0:
        f += 86400
    moy = [(t, v) for t, v in sd._colonne(types, "heart-rate", "beatsPerMinuteAvg")]
    haut = [(t, v) for t, v in sd._colonne(types, "heart-rate", "beatsPerMinuteMax")]
    if j1 > j0:
        moy += [(t + 86400, v) for t, v in sd._colonne(types_lendemain, "heart-rate", "beatsPerMinuteAvg")]
        haut += [(t + 86400, v) for t, v in sd._colonne(types_lendemain, "heart-rate", "beatsPerMinuteMax")]
    pendant = sorted(sd._pendant(moy, d, f))
    complet = any(t >= f - 180 for t, _ in moy)  # la montre a envoyé au moins jusqu'à la fin de la séance (3 min de trou permises)
    vieux = maintenant is not None and (maintenant - _date(s["fin"])).total_seconds() > COEUR_ATTENTE * 86400
    if not complet and not vieux:
        return None
    if not pendant:
        return {}
    d0 = d - d % 60
    courbe = [None] * (max(0, (f - 1 - d0) // 60) + 1)
    for t, v in pendant:
        i = (t - d0) // 60
        if 0 <= i < len(courbe):
            courbe[i] = round(v)
    vus = [v for v in courbe if v]
    hauts = [v for _, v in sd._pendant(haut, d, f)]
    return {"moy": round(statistics.fmean(v for _, v in pendant)), "max": round(max(hauts or vus)), "courbe": courbe}


def a_completer(seances, maintenant):
    """Les séances des machines (sauf le rameur, qui lit le fichier du jour lui-même) qui attendent encore leur cœur."""
    out = []
    for s in seances:
        try:
            if "coeur" not in s and machine_de(s) != "rameur" and s.get("duree_s", 0) > 0 and (maintenant - _date(s["fin"])).days < COEUR_JOURS:
                out.append(s)
        except (KeyError, ValueError, TypeError, AttributeError):
            continue
    return out


def ajouter_coeurs(seances, lire_types, maintenant):
    """Ajoute le cœur aux séances qui l'attendent ; lire_types(date) -> les types du fichier du jour (ou None). -> {id: bloc coeur} des séances complétées."""
    faits = {}
    for s in a_completer(seances, maintenant):
        j0, _ = _secondes_locales(s["debut"])
        j1, _ = _secondes_locales(s["fin"])
        c = coeur_de(s, lire_types(j0), lire_types(j1) if j1 > j0 else None, maintenant)
        if c is not None:
            s["coeur"] = faits[(machine_de(s), s.get("id"))] = c
    return faits


# ---------- Les activités de vélo enchaînées (16/12, Kiki) ----------
# 20 min de Bulle, puis 30 min de YouTube : pour Poké Fit, une seule séance, si la suivante commence moins de 5 min après la fin de celle d'avant (Bulle,
# vidéo, NBA, Red Zone, dans n'importe quel ordre). Elle dure le temps pédalé, jamais les trous. Les fichiers gardent chaque activité à part (Menu
# perso, records). Fin d'une activité = "arret" (le moment de « ■ Fin », pauses comprises) quand le jeu l'envoie, sinon "fin".
ENCHAINE_S = 5 * 60
ENCHAINE_DEPUIS = dt.date(2026, 12, 16)  # les jours d'avant ne changent pas


def _fin_reelle(s):
    return max(_date(s["fin"]), _date(s.get("arret") or s["fin"]))


def _reunir(groupe):
    """Plusieurs activités de vélo qui se suivent -> une seule séance, au même format."""
    total = lambda cle: sum(s.get(cle) or 0 for s in groupe)  # noqa: E731
    duree, vraies = total("duree_s"), sum(_vraie_distance(s) or 0 for s in groupe)
    estimees = sum((s.get("estime") or {}).get("distance") or 0 for s in groupe if not _vraie_distance(s))
    coeurs = [(s["coeur"], s["duree_s"]) for s in groupe if (s.get("coeur") or {}).get("moy")]
    rythmes = [(s["cadence"], s["duree_s"]) for s in groupe if s.get("cadence")]
    moyenne = lambda l: sum(v * d for v, d in l) / sum(d for _, d in l)  # noqa: E731
    return {"id": "+".join(str(s.get("id")) for s in groupe), "machine": "velo", "debut": groupe[0]["debut"], "fin": max(groupe, key=lambda s: _date(s["fin"]))["fin"],
            "duree_s": duree, "actif_s": total("actif_s"), "coups": total("coups"), "cadence": round(moyenne(rythmes), 1) if rythmes else None,
            "par_min": {"w": [w for s in groupe for w in (s.get("par_min") or {}).get("w") or []]}, "saisi": {},
            "capteur": {"distance": vraies} if vraies else {}, "estime": {"distance": estimees} if estimees else {},
            **({"coeur": {"moy": round(moyenne([(c["moy"], d) for c, d in coeurs])), "max": max(c.get("max") or c["moy"] for c, _ in coeurs)}} if coeurs else {})}


def enchainer(seances):
    """Les séances, celles de vélo qui se suivent à moins de ENCHAINE_S réunies en une seule. Une séance illisible passe telle quelle."""
    velo, out = [], []
    for s in seances:
        try:
            ok = machine_de(s) == "velo" and s["duree_s"] > 0 and _fin_reelle(s) and _date(s["debut"]).astimezone(TZ).date() >= ENCHAINE_DEPUIS
        except (KeyError, ValueError, TypeError, AttributeError):
            ok = False
        (velo if ok else out).append(s)
    groupes = []
    for s in sorted(velo, key=lambda x: _date(x["debut"])):
        if groupes and (_date(s["debut"]) - max(map(_fin_reelle, groupes[-1]))).total_seconds() < ENCHAINE_S:
            groupes[-1].append(s)
        else:
            groupes.append([s])
    return out + [g[0] if len(g) == 1 else _reunir(g) for g in groupes]


def fusionner(resumes, fichier, autres=None):
    """Les résumés des jours, avec les séances des machines en plus (fichier = le rameur, autres = marcheur elliptique et vélo). Une copie : les
    résumés lus restent gardés tels quels en mémoire."""
    seances = ((fichier or {}).get("seances") or []) + enchainer((autres or {}).get("seances") or [])
    if not seances:
        return resumes
    out = dict(resumes)
    for s in seances:
        try:
            a0, a1 = _date(s["debut"]), _date(s["fin"])
            jour, duree = str(a0.astimezone(TZ).date()), s["duree_s"]
            if duree <= 0:
                continue
        except (KeyError, ValueError, TypeError, AttributeError):
            continue
        r = dict(out.get(jour) or {})
        garde, montre = [], None
        for p in r.get("exercise") or []:
            try:
                meme = _recouvre(a0, a1, *_intervalle(p))
            except (KeyError, ValueError, TypeError, AttributeError):
                meme = False
            if meme:
                montre = montre or p
            else:
                garde.append(p)
        r["exercise"] = garde + [point_de(s, montre)]
        out[jour] = r
    return out


def ranger(texte, lire, ecrire):
    """Ce que le téléphone ou le jeu a laissé (localStorage pkm_rameur) -> les fichiers du dépôt : le rameur dans FICHIER, les autres machines dans
    AUTRES, les records de « La Rivière » qui l'accompagnent dans RECORDS. Rejouable : une séance déjà rangée est simplement remplacée. -> réussi ?"""
    envois = json.loads(texte)
    attente = {(machine_de(a["seance"]), a["seance"]["id"]): a for a in envois}  # plusieurs copies d'une même séance : la dernière, écrite une seule fois
    if not _ranger_seances(attente, lire, ecrire):
        return False
    records = [(a.get("records"), a["seance"]["debut"][:10]) for a in envois if a.get("records")]
    return not records or garder_records(records, lire, ecrire)


# ---------- Les records de « La Rivière » (14/11, étape 2 du plan) : le meilleur tour, son fantôme et les records de segments, sur le serveur ----------
# Avant, ils n'étaient gardés que dans le navigateur de la machine. RECORDS (dans le dossier du joueur) = {"records": {clé: {"machine", "niveau",
# "tour": {"t", "jour", "pts"}, "segments": {nom: t}}}}. La clé = machine (sauf le rameur), circuit, vrais mètres du tour et une empreinte du tracé
# calculée par le jeu (jeu/records.js) : un circuit dont le tracé change repart de zéro. Le jeu n'envoie que ce qui bat ce que le serveur lui a donné,
# avec une séance enregistrée ; le serveur ne garde jamais un temps moins bon. pts = la trace du fantôme [temps, mètres, temps, mètres…], une par seconde.
RECORDS = "data/riviere/records.json"
BOITE = "data/riviere/a_ranger"  # Pathetico sur Cloudflare (29/11) : une séance par fichier, déposée par le petit serveur, rangée par montre.py (ranger_boite)
LIEN = "data/riviere/lien.json"  # le lien de la montre du joueur, déposé par l'appli pour Pathetico (qui n'a pas la clé du serveur)
_CLE_OK = set("abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789_-.")


def _temps(t):
    return isinstance(t, (int, float)) and not isinstance(t, bool) and 1 <= t <= 36000


def _trace(pts):
    ok = isinstance(pts, list) and 4 <= len(pts) <= 40000 and len(pts) % 2 == 0 and all(isinstance(v, (int, float)) and not isinstance(v, bool) for v in pts)
    return [round(v, 1) for v in pts] if ok else None


def garder_records(envois, lire, ecrire):
    """envois = [(records envoyés par le jeu, jour de la séance)] -> RECORDS, en gardant toujours le meilleur. Ce qui est mal formé est ignoré. -> réussi ?"""
    fichier = lire(RECORDS) or {}
    tous = dict(fichier.get("records") or {})
    change = False
    for recs, jour in envois:
        for cle, r in (recs or {}).items() if isinstance(recs, dict) else ():
            if not (isinstance(cle, str) and 0 < len(cle) <= 160 and set(cle) <= _CLE_OK and isinstance(r, dict)):
                continue
            ici = dict(tous.get(cle) or {})
            tour = r.get("tour") if isinstance(r.get("tour"), dict) else {}
            ancien = (ici.get("tour") or {}).get("t")
            if _temps(tour.get("t")) and (ancien is None or tour["t"] < ancien):
                voies = tour.get("v")  # les voies prises aux fourches pendant ce tour (étape 7 du plan) : le fantôme les reprend
                voies = [1 if v else 0 for v in voies] if isinstance(voies, list) and 0 < len(voies) <= 16 and _trace(tour.get("pts")) else None
                ici["tour"] = {"t": round(tour["t"], 1), "jour": jour, **({"pts": _trace(tour.get("pts"))} if _trace(tour.get("pts")) else {}),
                               **({"v": voies} if voies else {})}
                change = True
            segs = dict(ici.get("segments") or {})
            for nom, t in (r.get("segments") or {}).items() if isinstance(r.get("segments"), dict) else ():
                if isinstance(nom, str) and 0 < len(nom) <= 60 and _temps(t) and (nom not in segs or t < segs[nom]):
                    segs[nom] = round(t, 1)
                    change = True
            if segs:
                ici["segments"] = segs
            if ici:
                ici.update({k: str(r[k])[:60] for k in ("machine", "niveau") if isinstance(r.get(k), str)})
                tous[cle] = ici
    return not change or ecrire(RECORDS, {"records": dict(sorted(tous.items()))}, "riviere : records")


def ranger_boite(lister, lire_texte, lire, ecrire, effacer):
    """Les séances déposées par Pathetico (BOITE du joueur) -> rangées comme celles de l'appli (ranger), puis effacées de la boîte. Une séance qui
    ne se range pas reste dans la boîte (essai suivant) ; une séance illisible aussi (Claude la regardera). -> (rangées, restées)"""
    rangees = restees = 0
    for nom, sha in lister(BOITE):
        try:
            ok = ranger(lire_texte(f"{BOITE}/{nom}"), lire, ecrire)
        except (ValueError, KeyError, TypeError):
            ok = False
        if ok and effacer(f"{BOITE}/{nom}", sha):
            rangees += 1
        else:
            restees += 1
    return rangees, restees


def records_pour_le_jeu(fichier):
    """Ce que la page du jeu reçoit : tous les records du joueur (petits : une trace par circuit et par machine)."""
    return (fichier or {}).get("records") or {}


def _ranger_seances(attente, lire, ecrire):
    for chemin, rameur in ((FICHIER, True), (AUTRES, False)):
        les_siennes = [a for (m, _), a in attente.items() if (m == "rameur") == rameur]
        if not les_siennes:
            continue
        seances = (lire(chemin) or {}).get("seances") or []
        for a in les_siennes:
            s = a["seance"]
            _date(s["debut"])
            if a.get("brut") and not ecrire(BRUT.format(s["id"]), {"id": s["id"], "debut": s["debut"], "colonnes": ["x", "y", "z"], "unite": "cm/s²", "hz": 20, "lignes": a["brut"], "coups": a.get("coups") or []}, "rameur : capteurs"):
                return False
            seances = [x for x in seances if not (x.get("id") == s["id"] and machine_de(x) == machine_de(s))] + [s]
        if not ecrire(chemin, {"seances": sorted(seances, key=lambda x: x["debut"])}, "rameur : séance" if rameur else "machines : séance"):
            return False
    return True


# ---------- Apprendre le rameur : les chiffres entrés par Kiki servent à deviner ceux qu'il n'entre pas ----------
def _droite(xs, ys):
    """La droite y = a + b x la plus proche ; horizontale si les x ne varient pas ou si plus de vitesse donnait moins de distance."""
    mx, my = statistics.fmean(xs), statistics.fmean(ys)
    var = sum((x - mx) ** 2 for x in xs)
    b = sum((x - mx) * (y - my) for x, y in zip(xs, ys)) / var if var > 1e-9 else 0.0
    b = max(b, 0.0)
    return my - b * mx, b


def modele(seances):
    """Mètres par coup selon la vitesse du siège : {a, b, n, erreur (%, sur des séances mises de côté), k_watts, k_kcal}. None sans aucune distance entrée."""
    lignes = [s for s in seances if (s.get("saisi") or {}).get("distance") and s.get("coups", 0) >= MIN_COUPS_APPRENTISSAGE and s.get("vitesse")]
    if not lignes:
        return None
    xs, ys = [s["vitesse"] for s in lignes], [s["saisi"]["distance"] / s["coups"] for s in lignes]
    a, b = _droite(xs, ys) if len(lignes) >= 4 else (statistics.fmean(ys), 0.0)
    erreur = None
    if len(lignes) >= 3:  # chaque séance devinée sans elle : la vraie précision, pas celle d'un modèle qui se relit
        ecarts = []
        for i in range(len(lignes)):
            x2, y2 = xs[:i] + xs[i + 1:], ys[:i] + ys[i + 1:]
            a2, b2 = _droite(x2, y2) if len(x2) >= 4 else (statistics.fmean(y2), 0.0)
            ecarts.append(abs(a2 + b2 * xs[i] - ys[i]) / ys[i] * 100)
        erreur = round(statistics.fmean(ecarts), 1)
    watts, kcal = [], []
    for s in lignes:
        d = s["saisi"]
        t = d.get("temps_s") or s.get("duree_s")
        if d.get("watts") and t:
            watts.append(d["watts"] / (d["distance"] / t) ** 3)
        if d.get("kcal"):
            kcal.append(d["kcal"] / d["distance"])
    return {"a": round(a, 3), "b": round(b, 3), "n": len(lignes), "erreur": erreur,
            "k_watts": round(statistics.median(watts), 3) if watts else None, "k_kcal": round(statistics.median(kcal), 4) if kcal else None}


def chiffres_de(s, m):
    """Les chiffres d'une séance : ceux entrés, sinon ceux devinés (estime = True). {distance, watts, kcal, estime}."""
    d = s.get("saisi") or {}
    out = {"distance": d.get("distance"), "watts": d.get("watts"), "kcal": d.get("kcal"), "estime": set()}
    if m and not out["distance"] and s.get("coups", 0) >= MIN_COUPS_APPRENTISSAGE and s.get("vitesse"):
        out["distance"] = s["coups"] * (m["a"] + m["b"] * s["vitesse"])
        out["estime"].add("distance")
    if m and out["distance"]:
        t = d.get("temps_s") or s.get("duree_s")
        if not out["watts"] and m["k_watts"] and t:
            out["watts"] = m["k_watts"] * (out["distance"] / t) ** 3
            out["estime"].add("watts")
        if not out["kcal"] and m["k_kcal"]:
            out["kcal"] = m["k_kcal"] * out["distance"]
            out["estime"].add("kcal")
    return out


def pour_ecran(fichier, aujourd, lien_tablette=None):
    """Ce que l'onglet Muscu doit savoir : le modèle, pour proposer une estimation à la fin d'une séance, le temps ramé aujourd'hui, et le lien vers la tablette."""
    seances = (fichier or {}).get("seances") or []
    du_jour = [s for s in seances if s["debut"][:10] == str(aujourd)]
    return {"modele": modele(seances), "minutes": round(sum(s.get("duree_s", 0) for s in du_jour) / 60), "nb": len(seances), "lien": lien_tablette}


# ---------- L'écran de la tablette (Kiki, 07/11 : le jeu qui avance avec les coups, comme Zwift pour le vélo) ----------
def lien(secret, joueur):
    """Le nom sous lequel la tablette attend le téléphone (PeerJS) : le même des deux côtés pour un même joueur, impossible à deviner sans la clé
    du serveur, et qui ne dit rien de lui. None sans clé : pas de lien."""
    if not secret:
        return None
    import hashlib
    return hashlib.sha256(f"rameur|{secret}|{joueur or 'kiki'}".encode()).hexdigest()[:20]


# La progression du jeu de la tablette (Kiki, 07/11 : « il faut une vraie progression ») : tout se recalcule depuis les séances gardées sur le serveur,
# rien d'autre à enregistrer. Le compagnon gagne 1 point d'expérience par mètre ramé (entré, sinon deviné), plus 1 000 par objectif de la semaine réussi.
XP_OBJECTIF = 1000
CARNET_SEMAINE = 6  # Pokémon vus en mer dans la semaine


def xp_pour(niveau):
    """Mètres pour passer du niveau `niveau` au suivant : 500 au début, puis un peu plus à chaque niveau (niveau 20, l'évolution, vers 27 km)."""
    return 400 + 100 * niveau


def niveau_de(xp):
    """-> (niveau, expérience dans ce niveau, expérience pour le suivant)."""
    n = 1
    while n < 100 and xp >= xp_pour(n):
        xp -= xp_pour(n)
        n += 1
    return n, round(xp), xp_pour(n)


def metres_de(s, m):
    """La distance d'une séance pour le jeu : entrée, sinon devinée, sinon 230 m par minute (2:10 /500 m) pour ne jamais perdre une séance."""
    d = chiffres_de(s, m)["distance"]
    return d if d else (s.get("duree_s") or 0) / 60 * 230


def objectifs(seances, lundi, m):
    """Les 3 objectifs de la semaine qui commence `lundi` : une distance réglée sur les 4 semaines d'avant (+10 %, 3 km au moins), 3 jours avec
    10 min de rameur, 6 Pokémon différents vus en mer. Pas d'objectif de vitesse : on ne se compare qu'à soi, en course."""
    jour = lambda s: dt.date.fromisoformat(s["debut"][:10])  # noqa: E731
    sem = [s for s in seances if lundi <= jour(s) < lundi + dt.timedelta(days=7)]
    avant = [sum(metres_de(s, m) for s in seances if lundi - dt.timedelta(days=7 * k) <= jour(s) < lundi - dt.timedelta(days=7 * (k - 1))) for k in range(1, 5)]
    avant = [a for a in avant if a > 0]
    cible = max(3000, round(statistics.fmean(avant) * 1.1 / 500) * 500) if avant else 3000
    fait = sum(metres_de(s, m) for s in sem)
    jours = len({jour(s) for s in sem if (s.get("duree_s") or 0) >= 600})
    vus = {n for s in sem for n in ((s.get("jeu") or {}).get("vus") or [])}
    return [{"cle": "distance", "texte": f"Rame {cible / 1000:g} km".replace(".", ","), "valeur": round(fait), "cible": cible, "unite": "m"},
            {"cle": "jours", "texte": "3 jours avec 10 min de rameur", "valeur": jours, "cible": 3, "unite": "jours"},
            {"cle": "carnet", "texte": f"Vois {CARNET_SEMAINE} Pokémon différents en mer", "valeur": len(vus), "cible": CARNET_SEMAINE, "unite": "Pokémon"}]


def progression(seances, aujourd, m=None):
    """Le compagnon (expérience, niveau), les objectifs de la semaine, le carnet de bord et les records de chaque course, depuis les séances."""
    m = m if m is not None else modele(seances)
    xp = sum(metres_de(s, m) for s in seances)
    lundi = aujourd - dt.timedelta(days=aujourd.weekday())
    if seances:  # chaque semaine passée : ses objectifs réussis comptent pour toujours
        d = dt.date.fromisoformat(min(s["debut"][:10] for s in seances))
        semaine = d - dt.timedelta(days=d.weekday())
        while semaine < lundi:
            xp += XP_OBJECTIF * sum(o["valeur"] >= o["cible"] for o in objectifs(seances, semaine, m))
            semaine += dt.timedelta(days=7)
    cette = objectifs(seances, lundi, m)
    xp += XP_OBJECTIF * sum(o["valeur"] >= o["cible"] for o in cette)
    niveaux, vus = {}, set()
    for s in seances:
        j = s.get("jeu") or {}
        vus |= set(j.get("vus") or [])
        for c in j.get("courses") or []:
            n = niveaux.setdefault(c["cle"], {"etoiles": 0, "record_s": None, "fois": 0})
            n["etoiles"] = max(n["etoiles"], c.get("etoiles") or 0)
            n["fois"] += 1
            if c.get("fini") and c.get("temps_s") and (n["record_s"] is None or c["temps_s"] < n["record_s"]):
                n["record_s"] = c["temps_s"]
    de_la_semaine = [s for s in seances if dt.date.fromisoformat(s["debut"][:10]) >= lundi]
    return {"xp": round(xp), "metres": round(sum(metres_de(s, m) for s in seances)), "objectifs": cette, "niveaux": niveaux, "vus": sorted(vus), "nb": len(seances),
            "vus_semaine": sorted({n for s in de_la_semaine for n in ((s.get("jeu") or {}).get("vus") or [])}),
            "jour_fait": any(s["debut"][:10] == str(aujourd) and (s.get("duree_s") or 0) >= 600 for s in seances),
            "semaine_m": round(sum(metres_de(s, m) for s in seances if dt.date.fromisoformat(s["debut"][:10]) >= lundi))}


def arenes(voyage, scenes):
    """Les arènes de la région où le rameur compte (défi « eau » ou « force ») : leur séance spéciale sur la tablette. etat : « gagne » (à rejouer),
    « defi » (on y est : c'est le vrai défi), « a_venir ». La Ligue n'en a pas encore."""
    from pathlib import Path
    import unicodedata
    simple = lambda t: unicodedata.normalize("NFD", t).encode("ascii", "ignore").decode().lower()  # noqa: E731
    images = {p.stem.rsplit("-", 1)[1]: p.name for p in Path(__file__).with_name("scenes").glob("arene-*-*.webp") if not p.stem.endswith("-vide")}
    defi, out, num = voyage.get("defi") or {}, [], 0
    for lieu in voyage["lieux"]:
        a = lieu["arene"]
        if not a:
            continue
        num += 1
        ep = a["epreuves"][0]
        if len(a["epreuves"]) > 1 or ep.get("qui"):
            continue
        for k, v in enumerate(ep["voies"]):
            if v["defi"] in ("eau", "force"):
                etat = "gagne" if str(num) in voyage["badges"] else "defi" if defi.get("numero") == num and defi.get("arrive") else "a_venir"
                valeur = (defi.get("epreuves") or [[]])[0][k] if etat == "defi" and defi.get("epreuves") else 0
                img = images.get(simple(a["champion"]))
                out.append({"num": num, "champion": a["champion"], "type": a["type"], "badge": a["badge"], "lieu": lieu["nom"], "cible": v["cible"],
                            "texte": v["texte"], "etat": etat, "valeur": valeur, "pokemon": a.get("pokemon"), "image": scenes + img if img else None})
                break
    return out


def m_coup_montre(seances):
    """Mètres par coup des séances jouées avec la montre (« La Rivière ») où la distance du rameur a été entrée : distance totale / coups totaux des
    10 dernières (les longues comptent plus). None avant la première : le jeu prend 9 m (séances du téléphone, 9,0 à 9,1)."""
    r = [s for s in seances if (s.get("jeu") or {}).get("mode") == "riviere" and (s.get("saisi") or {}).get("distance") and s.get("coups", 0) >= MIN_COUPS_APPRENTISSAGE]
    r = sorted(r, key=lambda s: s["debut"])[-10:]
    return round(sum(s["saisi"]["distance"] for s in r) / sum(s["coups"] for s in r), 3) if r else None


def derniere(seances):
    """La dernière séance, pour le menu du jeu : le joueur voit que l'envoi a marché."""
    if not seances:
        return None
    s = max(seances, key=lambda x: x["debut"])
    d = _date(s["debut"]).astimezone(TZ)
    return {"quand": d.strftime("%d/%m à %H:%M"), "distance": _vraie_distance(s), "estime": (s.get("estime") or {}).get("distance"), "tours": (s.get("jeu") or {}).get("tours")}


def page_tablette(fichier, lien_tablette, images, sacha, aujourd=None, voyage=None, scenes="", dresseur=None, kiki=False, page_html="rameur_ecran.html", params=None, autres=None, records=None, jour=None):
    """La page du jeu, prête à afficher : rameur_ecran.html avec ses données (aucune donnée de santé : le modèle des mètres par coup, la progression
    du jeu du rameur, la région et les arènes de Poké Fit, les couleurs du dresseur)."""
    from pathlib import Path
    seances = (fichier or {}).get("seances") or []
    if page_html.startswith("riviere/"):  # le moteur 3D « La Rivière » (dossier riviere/) : un niveau = un fichier ; params = les options de l'adresse (machine, surface, banc…)
        from riviere import page as riviere_page
        autres_s = (autres or {}).get("seances") or []
        dernieres = {"rameur": derniere(seances), **{m: derniere([s for s in autres_s if machine_de(s) == m]) for m in MACHINES if m != "rameur"}}  # le menu : celle de SA machine
        return riviere_page.page({"lien": lien_tablette, "m_coup": m_coup_montre(seances), "derniere": dernieres["rameur"], "kiki": kiki, "params": params or {},
                                  "dernieres": {m: d for m, d in dernieres.items() if d}, "records": records_pour_le_jeu(records),
                                  "dresseur": {k: v for k, v in (dresseur or {}).items() if v}, **({"jour": jour} if jour else {})}, page_html.split("/", 1)[1])  # dresseur : les couleurs du cycliste
    aujourd = aujourd or dt.date.today()
    m = modele(seances)
    donnees = {"lien": lien_tablette, "modele": m, "images": images, "sacha": sacha, "progression": progression(seances, aujourd, m),
               "region": (voyage or {}).get("carte", {}).get("region") or "Kanto", "lieu": voyage["lieux"][voyage["ici"]]["nom"] if voyage else None,
               "arenes": arenes(voyage, scenes) if voyage else [], "dresseur": dresseur, "kiki": kiki, "jour": str(aujourd)}
    if page_html.startswith("rameur/"):  # le rameur en pseudo-3D (dossier rameur/, niveau « baie » : ?ecran=rameur&pseudo=1), assemblé en une seule page
        import rameur_page
        return rameur_page.page(donnees, page_html.split("/", 1)[1])
    page = Path(__file__).with_name(page_html).read_text(encoding="utf-8")  # rameur_circuit.html : le nouveau circuit, en construction (?ecran=rameur&circuit=1)
    return page.replace("__DONNEES__", json.dumps(donnees, ensure_ascii=False).replace("</", "<\\/"))


# ---------- La page Santé ----------
def de_la_periode(fichier, debut, fin):
    return sorted((s for s in (fichier or {}).get("seances") or [] if debut <= dt.date.fromisoformat(s["debut"][:10]) <= fin), key=lambda s: s["debut"])


def _metres(v, estime=False):
    return f"{'≈ ' if estime else ''}{round(v):,}".replace(",", " ") + " m"


def _approx(cle, c, unite):
    return f"{'≈ ' if cle in c['estime'] else ''}{round(c[cle])} {unite}"


def _total_distance(seances, m):
    cs = [chiffres_de(s, m) for s in seances]
    return sum(c["distance"] or 0 for c in cs), any("distance" in c["estime"] for c in cs)


def titre(seances, m=None):
    temps = sum(s["duree_s"] for s in seances)
    d, estime = _total_distance(seances, m)
    return f"Rameur · {sd._minutes(temps)}" + (f" · {_metres(d, estime)}" if d else "")


def _moyenne(seances, cle):
    """Moyenne pondérée par les coups (une séance de 2 min ne pèse pas autant qu'une de 40)."""
    lignes = [(s[cle], s.get("coups", 0)) for s in seances if s.get(cle) and s.get("coups")]
    total = sum(c for _, c in lignes)
    return sum(v * c for v, c in lignes) / total if total else None


def _coeur(s, types):
    d, f = sd._seconde(s["debut"]), sd._seconde(s["fin"])
    f = f if f > d else 86400
    coeur = sd._pendant(sd._colonne(types, "heart-rate", "beatsPerMinuteAvg"), d, f)
    haut = sd._pendant(sd._colonne(types, "heart-rate", "beatsPerMinuteMax"), d, f)
    return coeur, (round(statistics.fmean(v for _, v in coeur)) if coeur else None), (round(max(v for _, v in haut)) if haut else None)


def courbe(s, coeur):
    """La cadence minute par minute en barres, le cœur de la montre par-dessus."""
    L, H, g, b, h = 360, 170, 30, 20, 12
    cad = ((s.get("par_min") or {}).get("cad") or [])
    if not cad and not coeur:
        return ""
    d, f = sd._seconde(s["debut"]), sd._seconde(s["fin"])
    f = f if f > d else 86400
    larg = (L - g - 6)
    barres, trait, axe = "", "", ""
    if cad:
        plus = max(max(cad), 1)
        pas = larg / len(cad)
        barres = "".join(f'<rect x="{g + i * pas:.1f}" y="{H - b - c / plus * (H - h - b) * .8:.1f}" width="{max(pas - 1, 1):.1f}" height="{c / plus * (H - h - b) * .8:.1f}" fill="#D83830" fill-opacity=".25"/>' for i, c in enumerate(cad))
    if coeur:
        bas, haut = min(v for _, v in coeur) - 8, max(v for _, v in coeur) + 8
        x = lambda t: g + (min(max(t + 30, d), f) - d) / max(f - d, 1) * larg  # noqa: E731
        y = lambda v: H - b - (v - bas) / max(haut - bas, 1) * (H - h - b)  # noqa: E731
        trait = f'<polyline fill="none" stroke="#B02820" stroke-width="2.5" stroke-linejoin="round" points="{" ".join(f"{x(t):.1f},{y(v):.1f}" for t, v in coeur)}"/>'
        for v in (round(bas + 8), round(haut - 8)):
            axe += f'<text x="{g - 5}" y="{y(v) + 5:.1f}" text-anchor="end" class="dz-t">{v}</text>'
    temps = f'<text x="{g}" y="{H - 4}" class="dz-t">{sd._heure(s["debut"])}</text><text x="{L - 6}" y="{H - 4}" text-anchor="end" class="dz-t">{sd._heure(s["fin"])}</text>'
    return f'<svg class="dz-svg" viewBox="0 0 {L} {H}" role="img" aria-label="Cadence et cœur">{barres}{axe}{trait}{temps}</svg>'


def _carte(s, types, m, ouverte):
    c = chiffres_de(s, m)
    coeur, moyenne, haut = _coeur(s, types)
    tete = [sd.duree(s["duree_s"])]
    if c["distance"]:
        tete.append(_metres(c["distance"], "distance" in c["estime"]))
    if moyenne:
        tete.append(f"♥ {moyenne} bpm")
    infos = []
    if s.get("coups"):
        infos.append(f"{s['coups']} coups · {round(s.get('cadence') or 0)} coups/min")
    if s.get("course_cm"):
        infos.append(f"course ≈ {round(s['course_cm'])} cm")
    if c["watts"]:
        infos.append(_approx("watts", c, "W"))
    if c["kcal"]:
        infos.append(_approx("kcal", c, "kcal"))
    if haut:
        infos.append(f"cœur max {haut} bpm")
    manque = "" if coeur else '<p class="dz-note">Ton cœur s\'affichera ici quand ta montre aura synchronisé cette séance.</p>'
    corps = f'{courbe(s, coeur)}{manque}<p class="dz-note">{escape(" · ".join(infos))}</p>'
    return (f'<details class="dz-seance"{" open" if ouverte else ""}><summary><span class="dz-quand">{sd._heure(s["debut"])} → {sd._heure(s["fin"])}</span>'
            f'<span>{escape(" · ".join(tete))}</span></summary>{corps}</details>')


def _tuiles(seances, m):
    temps = sum(s["duree_s"] for s in seances)
    d, estime = _total_distance(seances, m)
    coups = sum(s.get("coups") or 0 for s in seances)
    cadence, course = _moyenne(seances, "cadence"), _moyenne(seances, "course_cm")
    cases = [sd._tuile("Temps ramé", sd.duree(temps), sd._pluriel(len(seances), "séance"))]
    if d:
        cases.append(sd._tuile("Distance", _metres(d, estime), "devinée d'après tes coups" if estime else "lue sur le rameur"))
    if coups:
        par_coup = f"{str(round(d / coups, 1)).replace('.', ',')} m par coup" if d else ""
        cases.append(sd._tuile("Coups", f"{coups:,}".replace(",", " "), par_coup))
    if cadence:
        cases.append(sd._tuile("Cadence", f"{round(cadence)} /min", f"course ≈ {round(course)} cm" if course else ""))
    return f'<div class="tiles">{"".join(cases)}</div>'


def _note_precision(m):
    if not m:
        return '<p class="dz-note">Entre la distance du rameur à la fin de tes séances : c\'est comme ça que l\'appli apprend.</p>'
    if m["erreur"] is None:
        return f'<p class="dz-note">L\'appli apprend ton rameur : {sd._pluriel(m["n"], "séance")} avec la distance. Sa précision s\'affichera dès 3 séances.</p>'
    fin = " Tu peux ne plus rien entrer." if m["erreur"] <= 3 and m["n"] >= 8 else ""
    return f'<p class="dz-note">L\'appli devine la distance à {str(m["erreur"]).replace(".", ",")} % près ({sd._pluriel(m["n"], "séance")}).{fin}</p>'


def html_jour(seances, types, m):
    corps = "".join(_carte(s, types, m, len(seances) == 1) for s in reversed(seances))
    return f'<div class="dz">{_tuiles(seances, m)}{corps}{_note_precision(m)}</div>'


def html_periode(seances, debut, fin, m):
    longue = (fin - debut).days > 62
    groupes = {}
    for s in seances:
        cle = s["debut"][:7] if longue else s["debut"][:10]
        groupes[cle] = groupes.get(cle, 0) + s["duree_s"]
    plus = max(groupes.values()) or 1
    lignes = "".join(
        f'<div class="dz-jour"><span class="dz-date">{f"{cle[5:7]}/{cle[:4]}" if longue else f"{cle[8:10]}/{cle[5:7]}"}</span>'
        f'<span class="dz-barre"><i style="width:{v / plus * 100:.0f}%"></i></span><span class="dz-val">{sd._minutes(v)}</span></div>'
        for cle, v in sorted(groupes.items()))
    return f'<div class="dz">{_tuiles(seances, m)}{lignes}{_note_precision(m)}</div>'


STYLE = sd.STYLE.replace("bloc_danse", "bloc_rameur")
