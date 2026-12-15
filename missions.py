"""La mission du jour : une seule par jour, un Pokémon, un défi, 20 à 40 points d'effort selon la difficulté. Refaites le 03/11
avec Kiki : tirées parmi ce que la montre du joueur sait mesurer (pas la même avant 5 jours), sans changement possible,
sans sommeil ni horaires de bureau (amis infirmiers de nuit). Seuils testés sur 14 jours de vrais joueurs.
La roue cachée (audit du 03/11, `tirer`) : la mission vient de la famille de sport la moins travaillée ces 7 jours, jamais la même
famille de force deux jours de suite. C'est le programme « jambes le lundi, bras le mardi » de Kiki, sans que ça se voie.
Les 4 anciennes (`ancienne`) restent pour rejouer les jours d'avant NOUVELLES à l'identique.

Le choix est fait par le calcul de chaque heure (montre.py) et gardé dans data/pokemon/missions.json (branche data), avec
ce qu'il faut lire dans les fichiers du jour (que l'appli ne lit pas) : pas d'avant 13 h, pas d'après 20 h, meilleure heure, heures
à 1 000 pas ; il ne change plus ensuite. L'appli et pokemon.jouer lisent ce fichier pour savoir si la mission est réussie."""
import datetime as dt
import math
import random

import chiffres
import seances_rameur

FICHIER = "data/pokemon/missions.json"
DEPUIS = dt.date(2026, 10, 30)  # premier jour avec une mission
NOUVELLES = dt.date(2026, 11, 4)  # premier jour des missions d'aujourd'hui
RAMEUR_SPORT = dt.date(2026, 11, 18)  # premier jour où le rameur compte à la minute près (avec_coeur)
BONUS = 25                       # points d'effort d'une ancienne mission réussie
HISTOIRE = 14                    # jours de données qu'il faut pour le fantôme et Rattata (et jours regardés par l'ancien choix)
PAS_REVENIR = 5                  # une mission ne revient pas avant ce nombre de jours
PAS_FANTOME = 4000               # battre une journée à 800 pas ne serait pas un défi
# Le sport quand la montre ne donne pas les minutes officielles (Apple Santé…) : les relevés du cœur à ce seuil ou plus (testé sur
# 14 jours de Kiki : à 1 minute près du chiffre de Google ; un seuil unique car l'âge reste sur le téléphone). Un relevé vaut le temps
# qui le sépare du suivant, 5 min au plus. Moins de 60 relevés dans la journée, sans aucun haut : on ne sait pas.
COEUR_SPORT, COEUR_RELEVES, COEUR_MAX_MIN = 132, 60, 5
SOIR = 20                        # les pas à partir de cette heure : le défi de Koga (gardés avec ceux du matin)

TOUS_LES_JOURS = set(range(7))
FAMILLES = ("marche", "cardio", "pousser", "tirer", "jambes")
FORCE = ("pousser", "tirer", "jambes")  # jamais deux jours de suite sur les mêmes muscles
PART = {"marche": 2, "cardio": 1.5, "pousser": 1, "tirer": 1, "jambes": 1}  # la place de chaque famille dans la semaine
# On part de ce que le joueur a vraiment fait (Kiki, 04/11 : 30 pompes d'un coup après des années sans, c'est trop) : la mission demande le premier palier
# au-dessus de sa meilleure journée de ces 28 jours. Après une longue pause, on repart donc doucement. Tygnon n'arrive qu'une fois 20 pompes faites en un jour.
PALIERS = {"defi": ("pompes", (10, 15, 20)), "cuisses": ("squats", (20, 35, 50)), "pinces": ("tractions", (3, 5, 7)), "gainage": ("planche", (60, 90, 120))}  # tractions : 3 au moins (Kiki, 07/11 : 2, ce n'est pas assez, même pour commencer)
TYGNON_APRES = 20
PLANCHE_DOS = 60  # secondes de planche dans la journée : le dos de la semaine parfaite, pour qui n'a ni barre ni rameur
PALIER_BONUS = (20, 25, 30)      # les points de chaque palier (Kiki, 04/11) : la première reste bien payée, et progresser rapporte plus
NOUVELLES_2 = dt.date(2026, 12, 16)  # premier jour des six missions de plus et de la version costaude (Kiki, 15/12 : « il n'y a pas beaucoup de nouveautés »)
COLERE_APRES = 20                # la colère de Mackogneur (40 pompes) seulement après 20 pompes faites en un jour
WEEKEND_SPORT = 25               # Tyranocif (40 min de sport) seulement si une journée des 28 dernières en a compté 25
LANCEMENT = dt.date(2026, 11, 9)  # la remise à zéro : ce qui a été fait avant ne fixe plus le palier demandé
MEMOIRE = 28                     # jours regardés pour la meilleure journée
DISTANCE_FIABLE = .65            # mètres par pas (médiane) : en dessous, Lokhlass n'est pas proposé
SEANCES_VUES = 3                 # séances de 10 min sur 28 jours : en dessous, Tauros n'est pas proposé
# cle -> titre, texte, seuil, jours possibles (0 = lundi), unité ; num = son Pokémon, bonus = points, phrase = sa petite phrase,
# geste = ce que le téléphone compte lui-même (pompes, squats, series : boutons) ; famille = la roue (tirer) ; materiel = ce qu'il faut avoir (cases « Mon matériel » de la carte du dresseur, MATERIELS)
MISSIONS = {
    # Les anciennes (jusqu'au 03/11)
    "matinee": {"titre": "Matinée active", "texte": "2 000 pas avant 13 h", "seuil": 2000, "jours": {0, 1, 2, 3, 4},
                "unite": "pas", "lacune": "matinées actives", "ancienne": True},
    "coucher": {"titre": "Coucher à l'heure", "texte": "Ce soir, au lit avant 0 h 30", "seuil": 24 * 60 + 30,
                "jours": {6, 0, 1, 2, 3}, "unite": "heure", "lacune": "couchers avant 0 h 30", "ancienne": True},
    "zone": {"titre": "Fais monter ton cœur", "texte": "10 min de sport (zone jaune)", "seuil": 10,
             "jours": TOUS_LES_JOURS, "unite": "min", "lacune": "jours avec 10 min de sport", "ancienne": True},
    "seance": {"titre": "Petite séance", "texte": "10 min de sport (rameur, pompes…)", "seuil": 10,
               "jours": TOUS_LES_JOURS, "unite": "min", "lacune": "jours avec une séance", "ancienne": True},
    # Avec les pas
    "doduo": {"famille": "marche", "titre": "Doduo est pressé", "texte": "3 000 pas en 60 min d'affilée", "seuil": 3000, "jours": TOUS_LES_JOURS, "unite": "pas",
              "num": 84, "bonus": 30, "phrase": "Deux têtes, et aucune ne veut arriver la dernière."},
    "trio": {"famille": "marche", "titre": "Le trio de Triopikeur", "texte": "1 000 pas dans 3 heures différentes", "seuil": 3, "jours": TOUS_LES_JOURS, "unite": "heures",
             "num": 51, "bonus": 35, "phrase": "Une fois, deux fois, trois fois : il ressort toujours quelque part."},
    "ronde": {"famille": "marche", "titre": "La ronde de Nosferapti", "texte": "2 000 pas après 20 h", "seuil": 2000, "jours": TOUS_LES_JOURS, "unite": "pas",
              "num": 41, "bonus": 35, "phrase": "La nuit tombe : c'est l'heure de sortir."},
    "voyage": {"famille": "marche", "titre": "Le voyage de Lokhlass", "texte": "6 km dans la journée (marche, vélo, rameur… tout compte)", "seuil": 6, "jours": TOUS_LES_JOURS, "unite": "km",
               "num": 131, "bonus": 25, "phrase": "Il connaît toutes les routes, même celles sans eau."},
    "sortie": {"famille": "marche", "titre": "La grande sortie de Dodrio", "texte": "12 000 pas aujourd'hui", "seuil": 12000, "jours": {5, 6}, "unite": "pas",
               "num": 85, "bonus": 40, "phrase": "Trois têtes pour choisir la route : la plus longue a gagné."},
    "fantome": {"famille": "marche", "titre": "Le fantôme de Spectrum", "texte": "Bats ton toi d'il y a 7 jours : {seuil} pas", "seuil": PAS_FANTOME, "jours": TOUS_LES_JOURS, "unite": "pas",
                "num": 93, "bonus": 30, "phrase": "Ton toi de la semaine dernière te regarde en ricanant."},
    "course": {"famille": "marche", "titre": "La course de Rattata", "texte": "20 % de plus que ta moyenne : {seuil} pas", "seuil": PAS_FANTOME, "jours": TOUS_LES_JOURS, "unite": "pas",
               "num": 19, "bonus": 25, "phrase": "Petit, vif, et jamais satisfait de sa moyenne."},
    # Sans matériel, en un toucher, sur l'honneur
    "defi": {"famille": "pousser", "titre": "Le défi de Mackogneur", "texte": "{seuil} pompes dans la journée", "seuil": 20, "jours": TOUS_LES_JOURS, "unite": "pompes", "geste": "pompes",
             "num": 68, "bonus": 30, "phrase": "Il en fait autant avec chaque bras. Lui en a quatre."},
    "serie": {"famille": "pousser", "titre": "La série de Tygnon", "texte": "3 fois 10 pompes, à 30 min d'écart au moins", "seuil": 3, "jours": TOUS_LES_JOURS, "unite": "séries", "geste": "series",
              "num": 107, "bonus": 40, "phrase": "Une série, une pause, et on remet ça."},
    "cuisses": {"famille": "jambes", "titre": "Les cuisses de Kangourex", "texte": "{seuil} squats dans la journée", "seuil": 50, "jours": TOUS_LES_JOURS, "unite": "squats", "geste": "squats",
                "num": 115, "bonus": 30, "phrase": "Avec un petit dans la poche, en plus."},
    # Seulement si la montre mesure le sport
    "galop": {"famille": "cardio", "titre": "Le galop de Ponyta", "texte": "15 min de sport en zone jaune", "seuil": 15, "jours": TOUS_LES_JOURS, "unite": "min",
              "num": 77, "bonus": 40, "phrase": "Marcher vite ne suffira pas : la crinière doit s'enflammer."},
    "charge": {"famille": "cardio", "titre": "La charge de Tauros", "texte": "Une séance de 20 min", "seuil": 20, "jours": TOUS_LES_JOURS, "unite": "min",
               "num": 128, "bonus": 25, "phrase": "Tête baissée, et sans s'arrêter avant la fin."},
    # Avec le matériel de Kiki (audit du 03/11) : le dos, le rameur, le tapis de danse, le vélo
    "pinces": {"famille": "tirer", "materiel": "barre", "titre": "Les pinces de Scarabrute", "texte": "{seuil} tractions dans la journée", "seuil": 7, "jours": TOUS_LES_JOURS, "unite": "tractions", "geste": "tractions",
               "num": 127, "bonus": 30, "phrase": "Une fois agrippé, il ne lâche plus."},
    # la planche, de temps en temps (Kiki, 07/11 : « j'aime pas forcément, mais il faut varier ») ; sans matériel, c'est la mission du dos
    "gainage": {"famille": "tirer", "titre": "Le roc de Racaillou", "texte": "{seuil} secondes de planche dans la journée", "seuil": 120, "jours": TOUS_LES_JOURS, "unite": "secondes", "geste": "planche",
                "num": 74, "bonus": 30, "phrase": "Immobile comme un rocher, et pas plus pressé que ça."},
    "traversee": {"famille": "tirer", "materiel": "rameur", "titre": "La traversée d'Otaria", "texte": "10 min de rameur", "seuil": 10, "jours": TOUS_LES_JOURS, "unite": "min",
                  "num": 86, "bonus": 35, "phrase": "Il nage à contre-courant, et il adore ça."},
    "danse": {"famille": "cardio", "materiel": "tapis", "titre": "La danse de Mélofée", "texte": "10 min de tapis de danse", "seuil": 10, "jours": TOUS_LES_JOURS, "unite": "min",
              "num": 35, "bonus": 30, "phrase": "Elle danse sous la lune. Toi, dans le salon."},
    "tournee": {"famille": "jambes", "materiel": "velo", "titre": "La tournée de Roucoups", "texte": "20 min de vélo ou 6 km", "seuil": 20, "jours": TOUS_LES_JOURS, "unite": "min",
                "num": 17, "bonus": 20, "phrase": "Il connaît tous les raccourcis, vus d'en haut."},
    # Les six du 15/12 (Kiki) : plus de vélo et de rameur, ce qu'il fait vraiment
    "flamme": {"famille": "cardio", "materiel": "velo", "titre": "La flamme d'Arcanin", "texte": f"{{seuil}} min de vélo à {seances_rameur.WATTS_SPORT} watts ou plus (l'effort Costaud y va tout droit)", "seuil": 20, "jours": TOUS_LES_JOURS, "unite": "min",
               "num": 59, "bonus": 40, "depuis": NOUVELLES_2, "phrase": "Il avale la route. À toi d'avaler les watts."},
    "deux_tetes": {"famille": "cardio", "titre": "Les deux cerveaux de Girafarig", "texte": "{seuil} sports différents aujourd'hui (marche, cardio, bras, dos, jambes)", "seuil": 2, "jours": TOUS_LES_JOURS, "unite": "sports",
                   "num": 203, "bonus": 35, "depuis": NOUVELLES_2, "phrase": "Une tête devant, une tête derrière, et jamais d'accord sur le sport."},
    "riposte": {"famille": "marche", "titre": "La riposte de Qulbutoké", "texte": "Fais mieux qu'hier : {seuil} pas", "seuil": PAS_FANTOME, "jours": TOUS_LES_JOURS, "unite": "pas",
                "num": 202, "bonus": 30, "depuis": NOUVELLES_2, "phrase": "Il encaisse, il attend, et il rend le double."},
    "remous": {"famille": "tirer", "materiel": "rameur", "titre": "Les remous de Léviator", "texte": "{seuil} km de rameur", "seuil": 2, "jours": TOUS_LES_JOURS, "unite": "km",
               "num": 130, "bonus": 35, "depuis": NOUVELLES_2, "phrase": "Il fut un temps où il barbotait. Plus maintenant."},
    "colere": {"famille": "pousser", "titre": "La colère de Mackogneur", "texte": "{seuil} pompes dans la journée", "seuil": 40, "jours": TOUS_LES_JOURS, "unite": "pompes", "geste": "pompes",
               "num": 68, "bonus": 40, "depuis": NOUVELLES_2, "phrase": "On lui a dit que tu t'arrêtais à vingt. Il l'a mal pris."},
    "seisme": {"famille": "cardio", "titre": "Le séisme de Tyranocif", "texte": "{seuil} min de sport dans la journée", "seuil": 40, "jours": {5, 6}, "unite": "min",
               "num": 248, "bonus": 45, "depuis": NOUVELLES_2, "phrase": "Quand il bouge, les cartes sont à redessiner."},
}
# La version costaude (Kiki, 15/12) : la même mission en plus dur, une Super Ball en plus des points. Seuil fixe, ou le seuil du jour × COSTAUD_FOIS quand il change d'un jour à l'autre.
COSTAUD = {"doduo": 4500, "trio": 5, "ronde": 4000, "voyage": 9, "sortie": 15000, "serie": 5, "galop": 30, "charge": 45, "traversee": 20, "danse": 20, "tournee": 40,
           "flamme": 35, "deux_tetes": 3, "remous": 4, "colere": 60, "seisme": 60}
COSTAUD_FOIS = {"fantome": 1.3, "course": 1.3, "riposte": 1.3, "defi": 1.5, "cuisses": 1.5, "pinces": 1.5, "gainage": 1.5}
TIRAGE = [c for c, m in MISSIONS.items() if not m.get("ancienne")]
MATERIELS = ("rameur", "tapis", "velo", "barre")
VELO_KM = 6  # 6 km de vélo valent les 20 min de la tournée : un trajet rapide compte autant qu'une balade (la montre ne donne pas toujours la distance : les minutes restent)


def materiel_de(dresseur, ami=None):
    """Ce que le joueur a coché (data/dresseurs/<id>.json). Rien de publié encore : tout pour Kiki, l'appli est faite avec son matériel ; rien pour un ami."""
    liste = (dresseur or {}).get("materiel")
    return set(MATERIELS) if liste is None and not ami else set(liste or ())


ZONE_SPORT = dt.date(2026, 11, 1)  # depuis : minutes de sport (zone jaune / rouge) au lieu des minutes en zone


def cle_zone(jour):
    """Le chiffre de la mission « zone » : minutes de sport depuis le 01/11 (avant : minutes en zone, inchangé)."""
    return "zone_sport" if jour >= ZONE_SPORT else "zone"


def pas_matin(jour_fichier, avant=13, apres=None):
    """Les pas d'avant 13 h (ou d'après une heure : apres) (heure locale) d'un fichier du jour, ou None s'il n'y en a pas."""
    t = chiffres.table((jour_fichier or {}).get("types", {}).get("steps"))
    if "countSum" not in t or "heure" not in t:
        return None
    h = t["heure"].astype(str).str[:2]
    import pandas as pd
    garde = h >= f"{apres:02d}" if apres is not None else h < f"{avant:02d}"
    return float(pd.to_numeric(t.loc[garde, "countSum"], errors="coerce").sum())


def rythme(jour_fichier):
    """(le plus de pas en 60 min d'affilée, le nombre d'heures à 1 000 pas ou plus) d'un fichier du jour, ou (None, None)."""
    t = chiffres.table((jour_fichier or {}).get("types", {}).get("steps"))
    if "countSum" not in t or "heure" not in t:
        return None, None
    import pandas as pd
    n, h = pd.to_numeric(t["countSum"], errors="coerce").fillna(0), t["heure"].astype(str)
    minutes = n.groupby([int(x[:2]) * 60 + int(x[3:5]) for x in h]).sum().reindex(range(1440), fill_value=0)
    return float(minutes.rolling(60, min_periods=1).sum().max()), int((n.groupby(h.str[:2]).sum() >= 1000).sum())


def sport_coeur(jour_fichier):
    """Les minutes de sport estimées d'après le cœur, d'un fichier du jour, ou None si on ne peut pas savoir."""
    c = chiffres.table((jour_fichier or {}).get("types", {}).get("heart-rate"))
    if "beatsPerMinuteAvg" not in c or "heure" not in c:
        return None
    import pandas as pd
    hauts = int((pd.to_numeric(c["beatsPerMinuteAvg"], errors="coerce") >= COEUR_SPORT).sum())
    if len(c) < COEUR_RELEVES and not hauts:
        return None
    minutes = pd.Series(sorted(int(x[:2]) * 60 + int(x[3:5]) for x in c["heure"].astype(str))).diff().dropna()
    ecart = float(minutes.median()) if len(minutes) else COEUR_MAX_MIN
    return float(hauts * min(max(ecart, 1), COEUR_MAX_MIN))


def avec_coeur(s, e, jour):
    """Les chiffres d'un jour (chiffres.stats_jour), avec le sport estimé si la montre ne le donne pas. e = sa ligne de missions.json."""
    z, c = s.get("zone_sport"), (e or {}).get("sport_coeur")
    if jour >= NOUVELLES and (z is None or z != z) and c is not None:
        s["zone_sport"] = c
        s["sport_estime"] = True
    # Le rameur à la minute près (Kiki, 18/11, seances_rameur.minutes_sport) : ses minutes à 20 coups ou plus comptent toutes. Le cœur haut de la
    # journée s'y ajoute seulement pour ce qui dépasse la durée des séances (sinon il serait compté deux fois), et on ne perd jamais rien.
    ram = s.get("rame_sport") or 0
    if jour >= RAMEUR_SPORT and ram:
        z = s.get("zone_sport")
        z = 0 if z is None or z != z else z
        s["zone_sport"] = max(z, ram + max(0, z - (s.get("rame_duree") or 0)))
    return s


def valeur(cle, jour, stats, info, gestes=None):
    """Où en est le joueur sur une mission, ce jour-là (None : on ne sait pas). info(j) = sa ligne de missions.json, gestes =
    pokemon.gestes_du."""
    m, e, s = MISSIONS[cle], info(jour) or {}, stats(jour)
    if m.get("geste"):
        return ((gestes or {}).get(str(jour)) or {}).get(m["geste"], 0)
    v = {"doduo": e.get("max60"), "trio": e.get("h1000"), "ronde": e.get("pas_soir"), "voyage": s.get("km"), "sortie": s.get("pas"), "fantome": s.get("pas"),
         "course": s.get("pas"), "galop": s.get(cle_zone(jour)), "charge": s.get("seance_max"), "traversee": s.get("min_rameur"), "danse": s.get("min_danse"), "tournee": s.get("min_velo"),
         "flamme": s.get("velo_watts"), "riposte": s.get("pas"), "remous": s.get("km_rameur"), "seisme": s.get("zone_sport"),
         "deux_tetes": len(familles_du(s, (gestes or {}).get(str(jour)))) if cle == "deux_tetes" else None}[cle]
    if cle == "voyage" and s.get("km_rameur"):  # toutes les distances : celle de la montre (marche, course, vélo…) + les mètres du rameur
        v = (v if v is not None and v == v else 0) + s["km_rameur"]
    if cle == "tournee" and v is not None and v == v:  # le premier atteint des deux : 20 min ou 6 km, ramenés en minutes
        v = max(v, (s.get("km_velo") or 0) * m["seuil"] / VELO_KM)
    return None if v is None or v != v else v


def seuil_de(cle, e):
    """Le seuil du jour : le fantôme et Rattata ont le leur, calculé quand la mission est tirée et gardé avec elle."""
    return (e or {}).get("seuil") or MISSIONS[cle]["seuil"]


def costaud_de(cle, e):
    """Le seuil de la version costaude, gardé avec la mission quand elle est tirée (None : avant NOUVELLES_2)."""
    return (e or {}).get("costaud")


def _costaud(cle, seuil):
    if cle in COSTAUD:
        return COSTAUD[cle]
    s = seuil * COSTAUD_FOIS[cle]
    return int(round(s, -2)) if MISSIONS[cle]["unite"] == "pas" else math.ceil(s / 5) * 5 if seuil >= 10 else math.ceil(s)


def costaud_reussi(cle, jour, stats, info, gestes=None):
    """La version costaude est-elle réussie ce jour-là ?"""
    c = costaud_de(cle, info(jour))
    v = valeur(cle, jour, stats, info, gestes) if c else None
    return v is not None and v >= c


def bonus_de(cle, e):
    """Les points de la mission ce jour-là : avec des paliers, selon le palier demandé ; sinon, ceux de MISSIONS."""
    m, paliers = MISSIONS[cle], PALIERS.get(cle, (None, ()))[1]
    seuil = seuil_de(cle, e)
    return PALIER_BONUS[paliers.index(seuil)] if seuil in paliers else m.get("bonus", BONUS)


def reussite(cle, jour, stats, info, gestes=None):
    """True / False / None (on ne sait pas encore). stats(j) = chiffres.stats_jour du jour j (dict, peut être vide) ;
    info(j) = sa ligne de missions.json ou None. Le coucher d'un soir se lit dans la nuit qui finit le lendemain."""
    m = MISSIONS[cle]
    if not m.get("ancienne"):
        v = valeur(cle, jour, stats, info, gestes)
        return None if v is None else v >= seuil_de(cle, info(jour))
    if cle == "matinee":
        v = (info(jour) or {}).get("pas_matin")
        return None if v is None else v >= m["seuil"]
    if cle == "coucher":
        c = stats(jour + dt.timedelta(days=1)).get("coucher")
        return None if c is None or c != c else c <= m["seuil"]
    if cle == "zone":
        v = stats(jour).get(cle_zone(jour))
        return None if v is None or v != v else v >= m["seuil"]
    if cle == "seance":
        v = stats(jour).get("min_sport")
        return None if v is None or v != v else v >= m["seuil"]
    return None


def meilleure_journee(geste, jour, gestes):
    """Le plus de pompes (ou squats, tractions) faites en un jour, sur les MEMOIRE jours d'avant."""
    return max((((gestes or {}).get(str(jour - dt.timedelta(days=k))) or {}).get(geste, 0) for k in range(1, MEMOIRE + 1) if jour < LANCEMENT or jour - dt.timedelta(days=k) >= LANCEMENT), default=0)


def possible(cle, jour, stats, gestes=None):
    """Cette mission peut-elle être tirée pour ce joueur, ce jour-là ? -> son seuil du jour (celui de MISSIONS le plus souvent), ou None."""
    m = MISSIONS[cle]
    if jour.weekday() not in m["jours"]:
        return None
    if cle in PALIERS:
        geste, paliers = PALIERS[cle]
        record = meilleure_journee(geste, jour, gestes)
        return next((p for p in paliers if p > record), paliers[-1])
    if m.get("depuis") and jour < m["depuis"]:
        return None
    if cle == "colere" and meilleure_journee("pompes", jour, gestes) < COLERE_APRES:
        return None
    if cle == "serie" and meilleure_journee("pompes", jour, gestes) < TYGNON_APRES:
        return None
    avant = [stats(jour - dt.timedelta(days=k)) for k in range(1, 29)]  # du plus récent au plus ancien
    pas = [s["pas"] for s in avant if s.get("pas") and s["pas"] == s["pas"]][:HISTOIRE]
    if cle in ("fantome", "course") and len(pas) < HISTOIRE:
        return None  # pas assez de données : elles apparaissent toutes seules quand il y en a
    if cle == "fantome":
        p = avant[6].get("pas")
        return None if not p or p != p else max(round(p) + 1, PAS_FANTOME)
    if cle == "riposte":  # hier + 1, entre 4 000 et 10 000 : ni une formalité, ni un marathon. Revu dans la matinée : la montre d'hier arrive parfois tard (calculer)
        p = avant[0].get("pas")
        return None if not p or p != p else min(max(round(p) + 1, PAS_FANTOME), 10000)
    if cle == "flamme":  # son vélo envoie ses watts ? (Pathetico, Bulle, la Red Zone…)
        return m["seuil"] if any((s.get("velo_watts") or 0) > 0 for s in avant) else None
    if cle == "seisme":
        return m["seuil"] if any((s.get("zone_sport") or 0) >= WEEKEND_SPORT for s in avant) else None
    if cle == "course":
        return max(round(sum(pas) / len(pas) * 1.2, -2), PAS_FANTOME)
    if cle == "voyage":  # distance fiable : au moins 65 cm par pas les jours de marche (certaines montres ne la donnent qu'en partie : 57 cm chez un ami, 76 cm chez ceux dont elle est juste)
        r = [s["km"] * 1000 / s["pas"] for s in avant[:HISTOIRE] if (s.get("pas") or 0) >= 3000 and s.get("km") and s["km"] == s["km"]]
        return m["seuil"] if r and sorted(r)[len(r) // 2] >= DISTANCE_FIABLE else None
    if cle == "galop":  # la montre donne les zones ?
        return m["seuil"] if any(s.get("zone_sport") is not None and s["zone_sport"] == s["zone_sport"] for s in avant[:HISTOIRE]) else None
    if cle == "charge":  # la montre enregistre vraiment les séances ? (une seule peut être un hasard)
        return m["seuil"] if sum((s.get("seance_max") or 0) >= 10 for s in avant) >= SEANCES_VUES else None
    return m["seuil"]


def familles_du(s, g=None, pas=5000, materiel=None):
    """Les familles de sport travaillées un jour : s = ses chiffres (chiffres.stats_jour), g = ses pompes, tractions et squats, pas = son objectif de pas du moment,
    materiel = ce qu'il a coché : sans barre ni rameur, la planche compte pour le dos (Kiki, 07/11).
    Écrit aussi pour le joueur dans « Ta semaine » (commentF de pokemon_ui.html) : à changer des deux côtés."""
    n = lambda k: (lambda v: 0 if v is None or v != v else v)(s.get(k))  # noqa: E731 : None ou NaN : rien ce jour-là
    g, f = g or {}, set()
    if n("pas") >= pas:
        f.add("marche")
    if n("zone_sport") >= 10 or n("min_danse") >= 10 or (n("seance_max") >= 20 and n("min_velo") < 20):
        f.add("cardio")
    if g.get("pompes", 0) >= 10:
        f.add("pousser")
    if g.get("tractions", 0) >= 3 or n("min_rameur") >= 10 or (materiel is not None and not {"barre", "rameur"} & set(materiel) and g.get("planche", 0) >= PLANCHE_DOS):
        f.add("tirer")
    if g.get("squats", 0) >= 20 or n("min_velo") >= 15:
        f.add("jambes")
    return f


def tirer(jour, stats, jours, ami=None, gestes=None, materiel=None):
    """La mission du jour : dans la famille la moins travaillée ces 7 jours (ce qui a vraiment été fait, plus un peu ce qui a déjà été proposé,
    pour que ça tourne même les jours où la mission est ratée), jamais la même famille de force que la veille ; pas une mission des 5 derniers
    jours ; chacun la sienne. -> sa ligne."""
    avant = [jour - dt.timedelta(days=k) for k in range(1, 8)]
    proposee = lambda j: MISSIONS.get((jours.get(str(j)) or {}).get("cle"), {}).get("famille")  # noqa: E731
    fait = lambda j: familles_du(stats(j), (gestes or {}).get(str(j)))  # noqa: E731
    recentes = {(jours.get(str(jour - dt.timedelta(days=k))) or {}).get("cle") for k in range(1, PAS_REVENIR + 1)}
    materiel = materiel_de(None, ami) if materiel is None else materiel
    # chez un ami, la montre doit aussi voir ses séances, sinon une mission de rameur ne se validerait jamais (Apple Santé n'en donne pas) ; Kiki : toujours, il peut corriger le type de sa séance après coup
    seances_vues = not ami or possible("charge", jour, stats, gestes) is not None
    # le rameur n'a plus besoin de la montre : le téléphone sur le siège enregistre la séance (06/11)
    faisable = lambda m: not m.get("materiel") or (m["materiel"] in materiel and (m.get("geste") or m["materiel"] == "rameur" or seances_vues))  # noqa: E731
    seuils = {c: s for c in TIRAGE if faisable(MISSIONS[c]) and (s := possible(c, jour, stats, gestes)) is not None}
    choix = [c for c in seuils if c not in recentes] or list(seuils)
    hier = fait(avant[0]) | {proposee(avant[0])}
    repos = [c for c in choix if not (MISSIONS[c]["famille"] in FORCE and MISSIONS[c]["famille"] in hier)]
    choix = repos or choix
    if all(proposee(j) in FORCE for j in avant[:2]):  # deux jours de force de suite : le corps respire (marche ou cardio)
        choix = [c for c in choix if MISSIONS[c]["famille"] not in FORCE] or choix
    familles = sorted({MISSIONS[c]["famille"] for c in choix})
    rng = random.Random(f"{jour}{ami or ''}")
    note = {f: (sum(f in fait(j) for j in avant) + sum(proposee(j) == f for j in avant) / 2) / PART[f] for f in familles}
    famille = min(familles, key=lambda f: (note[f], rng.random()))
    if jour >= NOUVELLES_2 and "cardio" in familles and random.Random(f"cardio{jour}{ami or ''}").random() < .25:
        famille = "cardio"  # un jour sur quatre, même s'il en fait déjà tous les jours : sinon les missions de vélo ne sortiraient jamais chez Kiki
    du_choix = [c for c in choix if MISSIONS[c]["famille"] == famille]
    if jour < NOUVELLES_2:
        cle = rng.choice(du_choix)
        return {"cle": cle, "seuil": seuils[cle], "raison": ""}
    # une mission ratée à chaque fois revient moins souvent (Kiki, 15/12 : jamais la danse ni les squats) : 1 chance de moins sur 2 à chaque raté de suite, jamais zéro
    info = lambda j: jours.get(str(j))  # noqa: E731

    def poids(c):
        rates = 0
        for k in range(1, 61):
            j = jour - dt.timedelta(days=k)
            if j < LANCEMENT:
                break
            if (info(j) or {}).get("cle") == c:
                if reussite(c, j, stats, info, gestes):
                    break
                rates += 1
        return max(.5 ** rates, .1) * (.4 if c == "deux_tetes" else 1)  # Girafarig est facile et toujours possible : sans ça, un jour sur cinq
    cle = rng.choices(du_choix, [poids(c) for c in du_choix])[0]
    return {"cle": cle, "seuil": seuils[cle], "raison": "", "costaud": _costaud(cle, seuils[cle])}


def choisir(jour, stats, pas_du_matin, hier=None):
    """Avant NOUVELLES : la moins réussie des 14 derniers jours parmi les anciennes (pas deux fois de suite si une autre est
    presque aussi faible). -> (cle, raison)."""
    graine = random.Random(str(jour))
    notes = []
    for cle, m in MISSIONS.items():
        if m.get("ancienne") is None or jour.weekday() not in m["jours"]:
            continue
        r = [reussite(cle, j, stats, lambda x: {"pas_matin": pas_du_matin(x)}) for j in (jour - dt.timedelta(days=k) for k in range(1, HISTOIRE + 1))
             if j.weekday() in m["jours"]]
        r = [x for x in r if x is not None]
        taux = sum(r) / len(r) if r else .5
        note = (1 - taux) - (.2 if cle == hier else 0) + graine.random() * .05
        notes.append((note, cle, sum(r), len(r)))
    note, cle, ok, n = max(notes)
    m = MISSIONS[cle]
    raison = f"Ces {HISTOIRE} derniers jours : {ok} {m['lacune']} sur {n}" if n else "Pour bien démarrer"
    return cle, raison


def calculer(ancien, aujourd, stats, lire_jour, ami=None, gestes=None, materiel=None, heure=None):
    """Le contenu de missions.json : {"jours": {jour: {cle, seuil, raison, pas_matin, pas_soir, max60, h1000}}}. Les missions déjà
    choisies ne changent plus ; les pas sont relus pour les 3 derniers jours (une montre peut arriver en retard ; le reste est gardé)."""
    jours = dict((ancien or {}).get("jours", {}))
    debut = DEPUIS - dt.timedelta(days=HISTOIRE)
    a_lire = [debut + dt.timedelta(days=k) for k in range((aujourd - debut).days + 1)]
    a_lire = [j for j in a_lire if str(j) not in jours or "pas_soir" not in jours[str(j)] or j >= aujourd - dt.timedelta(days=3)]
    fichiers = lire_jour(a_lire)
    for j in a_lire:
        jours.setdefault(str(j), {})["pas_matin"] = pas_matin(fichiers.get(j))
        jours[str(j)]["pas_soir"] = pas_matin(fichiers.get(j), apres=SOIR)
        jours[str(j)]["max60"], jours[str(j)]["h1000"] = rythme(fichiers.get(j))
        jours[str(j)]["sport_coeur"] = sport_coeur(fichiers.get(j))
    pm = lambda j: (jours.get(str(j)) or {}).get("pas_matin")  # noqa: E731
    j = DEPUIS
    while j <= aujourd:
        e = jours.setdefault(str(j), {})
        if e.get("cle") == "riposte" and j == aujourd and heure is not None and heure < 12:  # les pas d'hier ont pu arriver depuis
            s = possible("riposte", j, stats)
            if s and s > e["seuil"]:
                e["seuil"], e["costaud"] = s, _costaud("riposte", s)
        if "cle" not in e:
            if j >= NOUVELLES:
                e.update(tirer(j, lambda x: avec_coeur(dict(stats(x)), jours.get(str(x)), x), jours, ami, gestes, materiel))
            else:
                e["cle"], e["raison"] = choisir(j, stats, pm, (jours.get(str(j - dt.timedelta(days=1))) or {}).get("cle"))
        j += dt.timedelta(days=1)
    sortie = {"jours": dict(sorted(jours.items()))}
    if materiel is not None:
        sortie["materiel"] = sorted(materiel)  # relu par pokemon.charger_jeu (semaine parfaite) : le même pour l'appli et la montre
    return sortie


def semaine_parfaite(jours):
    """Un jour ne coche qu'un seul sport (Kiki, 07/11) : jours = [(jour, familles du jour)] de la semaine -> {famille: jour},
    le plus de sports possible sur des jours tous différents (appariement ; les premiers jours d'abord, à égalité)."""
    pris = {}  # jour -> famille

    def essai(f, vus):
        for j, fs in jours:
            if f in fs and j not in vus:
                vus.add(j)
                if j not in pris or essai(pris[j], vus):
                    pris[j] = f
                    return True
        return False
    for f in FAMILLES:
        essai(f, set())
    return {f: j for j, f in pris.items()}
