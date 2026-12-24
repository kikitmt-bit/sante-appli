"""Le fichier de la montre (data/pokemon/montre.json, branche data du dépôt privé) : barre d'effort et Poké Balls pas
encore ouvertes, avec leur Pokémon et son image. Calculé par GitHub (.github/workflows/montre.yml), que le script Google
déclenche après chaque récolte, avec exactement les règles de pokemon.py. La montre le lit par le script Google
(doGet ?quoi=montre), qui enlève au passage les Poké Balls ouvertes depuis (data/pokemon/ouvertes.json, liste partagée
par la montre et le téléphone).

    python3 montre.py DOSSIER_DATA [DOSSIER_SPRITES]   -> écrit DOSSIER_DATA/data/pokemon/montre.json (essais en local)
    SANTE_TOKEN=… python3 montre.py github              -> lit et écrit directement dans le dépôt privé (GitHub Actions)

Dépôt public : ce script n'affiche jamais de données dans le journal (les journaux de GitHub Actions sont publics).
"""
import base64
import datetime as dt
import json
import os
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import chiffres
import equipe
import missions
import pokemon
import pesees
import raid
import seances_danse
import seances_rameur
from pokedex import LEGENDAIRES, POKEMON

MONTRE = "data/pokemon/montre.json"
JOURS_OUVERTES = 14  # plus vieilles : comptées ouvertes (comme sur le téléphone)
DEPOT = "kikitmt-bit/sante"
POIDS_VELO = "data/riviere/poids.json"  # la dernière pesée, pour le jeu de vélo (ecrire_poids)
PRONOS = "kikitmt-bit/bada-bing-nfl"  # le concours de pronos NFL (pronos_data.json), pour la case du bas du cadran
JOUEUR = "Kiki"


def contenu(lire, maintenant):
    """Le contenu de montre.json."""
    aujourd = maintenant.date()
    captures, etat = pokemon.charger_jeu(lire, aujourd)
    captures = [c for c in captures if not c.get("rate")]  # la montre attend d'être à jour : les balls ratées restent sur le téléphone
    ouvertes = (lire([pokemon.OUVERTES])[pokemon.OUVERTES] or {}).get("ouvertes", {})
    limite = str(aujourd - dt.timedelta(days=JOURS_OUVERTES))
    a_ouvrir = [c for c in captures if c["id"] not in ouvertes and c["jour"] >= limite and c["ball"] != "evo"]  # l'évolution : sur le téléphone
    derniere = captures[-1:]  # la dernière capture, pour la revoir sur la montre (rien n'est enregistré)
    # Le Pokédex de la montre : espèces des Poké Balls ouvertes (ou de plus de 14 jours) et les 6 dernières ouvertes
    vues = [c for c in captures if c["id"] in ouvertes or c["jour"] < limite]
    recentes = vues[-6:][::-1]
    with ThreadPoolExecutor(8) as ex:
        cles = sorted({(c["num"], c["shiny"]) for c in a_ouvrir + derniere + recentes})
        images = dict(zip(cles, ex.map(lambda k: image(*k), cles)))
    m, ic_nom = etat["mesures"], etat["origine"]
    # La nuit qui finit ce matin (heures de coucher et de lever, pour l'afficher la première heure après le réveil)
    resume = (lire([f"data/resume/{aujourd.year}.json"])[f"data/resume/{aujourd.year}.json"] or {}).get(str(aujourd))
    s = chiffres.stats_jour(resume) if resume else {}
    hm = lambda x: f"{int(x) // 60 % 24:02d}:{int(x) % 60:02d}" if x == x and x is not None else None  # noqa: E731
    gagnee = lambda cle: any(c["jour"] == str(aujourd) and c["id"].split("#")[1].startswith(cle) for c in captures)  # noqa: E731
    R = pokemon.REGLAGES
    # (la Shiny Ball n'existe pas encore sur la montre : elle y passe pour une Master Ball)
    une = lambda c: {"id": c["id"], "jour": c["jour"], "ball": {"shiny": "master", "evo": "hyper"}.get(c["ball"], c["ball"]), "raison": c["raison"],  # noqa: E731
                     "num": c["num"], "nom": POKEMON[c["num"]]["nom"], "types": POKEMON[c["num"]]["types"],
                     "shiny": c["shiny"], "nouvelle": c["nouvelle"], "legendaire": c["num"] in LEGENDAIRES,
                     "image": images.get((c["num"], c["shiny"]), "")}
    return {
        "v": 1, "maj": maintenant.isoformat(timespec="minutes"), "jour": str(aujourd),
        "barre": {"points": round(etat["barre"], 1), "taille": pokemon.REGLAGES["barre"],
                  "origine": f"{ic_nom[0]} {ic_nom[1]}"},
        "aujourdhui": {"pas": round(m["pas"]), "zone": round(m["zone"]), "etages": round(m["etages"]), "velo": round(m["velo"]),
                       "sport": round(m["sport"]), "serie": etat["serie"]},
        "balls": [une(c) for c in a_ouvrir],
        "derniere": une(derniere[0]) if derniere else None,
        "objectifs": {"pas": round(m["pas"]), "zone": round(m["zone"]), "seance": round(m["seance_max"]),
                      "serie": etat["serie"], "serie_ok": etat["serie_ok"], "joker": False,  # plus de joker
                      "super": gagnee("super"), "hyper": gagnee("hyper"), "shiny": round(etat["shiny_bonus"], 2),
                      # serie = jours avec l'objectif sur les 30 derniers ; la montre affiche « série 18/25 »
                      "regles": {k: R[k] for k in ("objectif_pas", "objectif_zone", "exploit_pas", "exploit_zone",
                                                   "exploit_seance", "nuit", "pas_offerts", "zone_points", "velo_objectif")}
                                | {"serie_legendaire": R["master_jours"], "objectif_pas": etat["objectifs"]["pas"]}},
        "nuit": {"duree": round(m["sommeil"]), "coucher": hm(s.get("coucher")), "lever": hm(s.get("lever")),
                 "phases": {k: nombre(s.get(k)) for k in ("profond", "leger", "paradoxal", "eveil")}}
                if m.get("sommeil") else None,
        "sante": {k: nombre(s.get(k), 1 if k in ("km",) else 0) for k in
                  ("pas", "km", "kcal", "zone", "etages", "fc_repos", "vfc", "spo2", "min_sport", "seances")}
                 | {"sport": pokemon.sport_principal(m)[1] if m.get("sports") else None},
        "pokedex": {"especes": len({c["num"] for c in vues}), "total": len(POKEMON), "dernieres": [une(c) for c in recentes]},
        "coeur": coeur(lire, maintenant),
        "voyage": voyage(etat["voyage"]),
    }


def pronos(donnees, maintenant):
    """Les coups d'envoi (UTC, ISO) des matchs de la semaine que Kiki n'a pas encore pronostiqués et qu'il peut encore
    pronostiquer (pas commencés, cotes là) : la montre affiche « 🏈 3 pronos avant dim. 19:00 » à son heure locale."""
    if not donnees:
        return None
    semaine = donnees.get("current_week")
    faits = ((donnees.get("pronostics") or {}).get(semaine) or {}).get(JOUEUR) or {}
    manque = []
    for m in (donnees.get("matchs_par_semaine") or {}).get(semaine) or []:
        try:
            debut = dt.datetime.fromisoformat(m["date"].replace("Z", "+00:00"))
        except (KeyError, ValueError, AttributeError):
            continue
        if (str(m.get("id")) not in faits and debut > maintenant and m.get("status", "STATUS_SCHEDULED") == "STATUS_SCHEDULED"
                and m.get("cote_source", "default") != "default"):
            manque.append(debut.astimezone(dt.timezone.utc).strftime("%Y-%m-%dT%H:%MZ"))
    return {"semaine": semaine, "manque": sorted(manque)}


def voyage(v):
    """Le voyage dans Kanto, en bref (pas encore affiché par la montre)."""
    d = v["defi"]
    a = v["lieux"][d["lieu"]]["arene"] if d else None
    return {"lieu": v["lieux"][v["ici"]]["nom"], "badges": len([k for k in v["badges"] if int(k) <= 8]),
            "champion": 9 in v["badges"] or "9" in v["badges"],
            "defi": f"{a['champion']} : {a['texte']}" if a and d["arrive"] else None,
            "prochain": f"{v['lieux'][d['lieu']]['nom']} dans {d['reste']} pts" if d and not d["arrive"] else None}


def image(num, shiny):
    """La petite image d'un Pokémon (dépôt PokeAPI/sprites), sans ses bords vides, en base64 (PNG)."""
    import io

    import requests
    from PIL import Image
    try:
        r = requests.get(pokemon.image(num, shiny), timeout=30)
        r.raise_for_status()
        im = Image.open(io.BytesIO(r.content)).convert("RGBA")
        im = im.crop(im.getbbox() or (0, 0, *im.size))
        sortie = io.BytesIO()
        im.save(sortie, "PNG")
        return base64.b64encode(sortie.getvalue()).decode()
    except Exception:  # noqa: BLE001 - pas d'image plutôt que pas de fichier pour la montre
        return ""


def coeur(lire, maintenant):
    """L'écran Cœur de la montre : courbe des dernières 24 h (moyenne et mini / maxi par demi-heure, minute par minute
    de la montre), dernière mesure, FC au repos et VFC des 7 derniers jours, minutes du jour dans chaque zone."""
    import pandas as pd
    aujourd = maintenant.date()
    hier = aujourd - dt.timedelta(days=1)
    chemins = {j: f"data/jour/{j.year}/{j}.json" for j in (hier, aujourd)}
    f = lire(list(chemins.values()))
    morceaux = []
    for j, c in chemins.items():
        hr = ((f.get(c) or {}).get("types") or {}).get("heart-rate")
        df = chiffres.table(hr) if isinstance(hr, dict) else pd.DataFrame()
        if df.empty or "beatsPerMinuteAvg" not in df:
            continue
        df["t"] = pd.to_datetime(str(j) + " " + df["heure"].astype(str), errors="coerce")
        morceaux.append(df.dropna(subset=["t"]))
    serie, derniere = [], None
    if morceaux:
        df = pd.concat(morceaux).sort_values("t")
        debut = pd.Timestamp(maintenant.replace(tzinfo=None) - dt.timedelta(hours=24)).floor("30min")
        df = df[df["t"] >= debut]
        if not df.empty:
            last = df.iloc[-1]
            derniere = {"bpm": round(float(last["beatsPerMinuteAvg"])), "heure": last["t"].strftime("%H:%M")}
            g = df.groupby(((df["t"] - debut).dt.total_seconds() // 1800).astype(int))
            for k, d in g:
                serie.append([int(k), round(float(d["beatsPerMinuteAvg"].mean())), int(d["beatsPerMinuteMin"].min()),
                              int(d["beatsPerMinuteMax"].max())])
            debut_h = debut.strftime("%H:%M")
        else:
            debut_h = None
    else:
        debut_h = None
    # FC au repos et VFC des 7 derniers jours, zones du jour (résumés annuels)
    annees = sorted({(aujourd - dt.timedelta(days=i)).year for i in range(7)})
    resumes = {}
    for y in annees:
        resumes.update(lire([f"data/resume/{y}.json"])[f"data/resume/{y}.json"] or {})
    semaine = []
    for i in range(6, -1, -1):
        j = aujourd - dt.timedelta(days=i)
        st = chiffres.stats_jour(resumes.get(str(j))) if resumes.get(str(j)) else {}
        semaine.append({"jour": chiffres.JOURS[j.weekday()][:1].upper(), "repos": nombre(st.get("fc_repos")),
                        "vfc": nombre(st.get("vfc"))})
    r = resumes.get(str(aujourd)) or {}
    z = chiffres.premier(r.get("active-zone-minutes:jour"), "sumInFatBurnHeartZone")
    zones = None
    if z is not None:
        c = chiffres.contenu(r["active-zone-minutes:jour"][0])
        zones = {"graisses": nombre(c.get("sumInFatBurnHeartZone")), "cardio": nombre(c.get("sumInCardioHeartZone")),
                 "pic": nombre(c.get("sumInPeakHeartZone"))}
    st = chiffres.stats_jour(r) if r else {}
    return {"debut": debut_h, "serie": serie, "derniere": derniere, "semaine": semaine, "zones": zones,
            "max": nombre(st.get("fc_max")), "repos": nombre(st.get("fc_repos"))}


def nombre(x, chiffres_apres=0):
    """Un nombre propre pour le JSON (None si absent)."""
    try:
        return None if x is None or x != x else round(float(x), chiffres_apres) if chiffres_apres else round(float(x))
    except (TypeError, ValueError):
        return None


def lecteur_local(dossier, sprites=None):
    def un(chemin):
        if chemin.startswith("sprites:"):
            if not sprites:
                return None
            p = Path(sprites) / chemin.split(":", 1)[1]
        else:
            p = Path(dossier) / chemin
        return json.loads(p.read_text(encoding="utf-8")) if p.exists() else None
    return lambda chemins: {c: un(c) for c in chemins}


def _api(jeton):
    import requests
    s = requests.Session()
    s.headers.update({"Authorization": f"Bearer {jeton}", "Accept": "application/vnd.github+json"})
    return s


def lecteur_github(session):
    def un(chemin):
        branche, _, p = chemin.rpartition(":") if ":" in chemin.split("/")[0] else ("data", "", chemin)
        r = session.get(f"https://api.github.com/repos/{DEPOT}/contents/{p}", params={"ref": branche}, timeout=60,
                        headers={"Accept": "application/vnd.github.raw+json"})
        if r.status_code == 404:
            return None
        r.raise_for_status()
        return r.json()

    deja = {}

    def lire(chemins):
        manque = [c for c in chemins if c not in deja]
        with ThreadPoolExecutor(8) as ex:
            deja.update(zip(manque, ex.map(un, manque)))
        return {c: deja[c] for c in chemins}
    return lire


def sans_heure(texte):
    return {k: v for k, v in json.loads(texte).items() if k != "maj"} if texte else None


def ecrire_github(session, texte, chemin=MONTRE, pareil=lambda a, b: sans_heure(a) == sans_heure(b)):
    """Écrit un fichier (montre.json par défaut) dans la branche data, seulement s'il a changé (à part l'heure)."""
    url = f"https://api.github.com/repos/{DEPOT}/contents/{chemin}"
    for essai in range(3):  # 409 : la branche a bougé entre-temps (récolte du script Google), on réessaie
        r = session.get(url, params={"ref": "data"}, timeout=60)
        avant = r.json() if r.status_code == 200 else None
        if avant and pareil(base64.b64decode(avant["content"]).decode("utf-8"), texte):
            return "inchangé"
        corps = {"message": chemin.rsplit("/", 1)[-1].removesuffix(".json"), "branch": "data", "content": base64.b64encode(texte.encode()).decode()}
        if avant:
            corps["sha"] = avant["sha"]
        r = session.put(url, json=corps, timeout=60)
        if r.status_code in (200, 201):
            return "écrit"
        if r.status_code != 409:
            r.raise_for_status()
    raise RuntimeError("GitHub refuse l'écriture (409 trois fois)")


def calculer_missions(lire, aujourd, ami=None, materiel=None):
    """La mission de chaque jour (missions.py) : choisie une fois, puis gardée ; pas d'avant 13 h relus (fichiers du jour)."""
    annees = range(missions.DEPUIS.year - 1, aujourd.year + 1)
    f = lire([f"data/resume/{y}.json" for y in annees] + [missions.FICHIER, seances_rameur.FICHIER, seances_rameur.AUTRES, pesees.FICHIER])
    resumes = {}
    for y in annees:
        resumes.update(f.get(f"data/resume/{y}.json") or {})
    resumes = pesees.fusionner(seances_rameur.fusionner(resumes, f.get(seances_rameur.FICHIER), f.get(seances_rameur.AUTRES)), f.get(pesees.FICHIER))
    resumes = seances_danse.fusionner(resumes, lire, missions.DEPUIS, aujourd)
    cache = {}

    def stats(j):
        if j not in cache:
            cache[j] = chiffres.stats_jour(resumes.get(str(j))) if resumes.get(str(j)) else {}
        return cache[j]

    def lire_jour(jours):
        chemins = {j: f"data/jour/{j.year}/{j}.json" for j in jours}
        lu = lire(list(chemins.values()))
        return {j: lu[c] for j, c in chemins.items()}
    return missions.calculer(f.get(missions.FICHIER), aujourd, stats, lire_jour, ami, calculer_gestes(lire, aujourd, ami)["jours"], materiel, dt.datetime.now(chiffres.TZ).hour)


def calculer_gestes(lire, aujourd, ami=None):
    """Les pompes et tractions de chaque jour : la liste partagée ne garde que 20 jours, ce fichier garde tout (pokemon.gestes_du)."""
    f = lire([pokemon.GESTES, pokemon.OUVERTES])
    return {"jours": pokemon.gestes_du(f.get(pokemon.GESTES), (f.get(pokemon.OUVERTES) or {}).get("ouvertes", {}), ami, aujourd)}


def dernier_poids(lire, aujourd):
    """La dernière pesée du joueur, celle que Poké Fit affiche (balance ou notée à la main) : {"kg", "jour"}, ou None. Cherchée sur cette année et la précédente."""
    f = lire([f"data/resume/{aujourd.year - 1}.json", f"data/resume/{aujourd.year}.json", pesees.FICHIER])
    resumes = pesees.fusionner({**(f[f"data/resume/{aujourd.year - 1}.json"] or {}), **(f[f"data/resume/{aujourd.year}.json"] or {})}, f[pesees.FICHIER])
    for jour in sorted(resumes, reverse=True):
        r = resumes[jour]
        if jour <= str(aujourd) and isinstance(r, dict) and (r.get("weight") or r.get("weight:jour")):
            kg = chiffres.stats_jour(r)["poids"]
            if kg and pesees.KG_MIN <= kg <= pesees.KG_MAX:
                return {"kg": round(kg, 1), "jour": jour}
    return None


def ecrire_poids(session, lire, aujourd, prefixe=""):
    """(24/12, Kiki) Le poids du joueur pour le jeu de vélo (Bulle B : les côtes), dans son dossier privé : le petit serveur ne le donne qu'à lui.
    Un petit fichier à part : les résumés (4 à 9 Mo) sont trop lourds pour Cloudflare. Rien dans le journal (public), et un souci ici ne gêne pas la montre."""
    try:
        p = dernier_poids(lire, aujourd)
        if p:
            ecrire_github(session, json.dumps(p), prefixe + POIDS_VELO, lambda a, b: json.loads(a) == json.loads(b))
    except Exception as e:
        print(f"fichier du vélo : échec ({type(e).__name__})")


def calculer_amis(session, aujourd, points=None):
    """Pour chaque ami : sa mission du jour et ses captures figées, dans son dossier. Dépôt public : ni identifiant ni
    message d'erreur dans le journal ; un ami en panne ne gêne pas les autres. points : reçoit ses points d'effort de chaque jour (raid.py)."""
    pareil = lambda a, b: json.loads(a) == json.loads(b)  # noqa: E731
    registre = lecteur_github(session)([chiffres.JOUEURS])[chiffres.JOUEURS] or {}
    for n, (ami, info) in enumerate(sorted(registre.items()), 1):
        try:
            prefixe = chiffres.dossier_ami(ami)
            lire = chiffres.chez(lecteur_github(session), prefixe)
            dresseur = lecteur_github(session)([f"data/dresseurs/{ami}.json"])[f"data/dresseurs/{ami}.json"]  # hors de son dossier : le fichier public de sa carte
            texte = json.dumps(calculer_missions(lire, aujourd, ami, missions.materiel_de(dresseur, ami)), ensure_ascii=False, indent=0)
            ecrire_github(session, texte, prefixe + missions.FICHIER, pareil)
            ecrire_github(session, json.dumps(calculer_gestes(lire, aujourd, ami), ensure_ascii=False, indent=0), prefixe + pokemon.GESTES, pareil)
            ecrire_poids(session, lire, aujourd, prefixe)
            lire = chiffres.chez(lecteur_github(session), prefixe)  # relire (la mission vient d'être écrite)
            joueur = {"id": ami, "debut": dt.date.fromisoformat(info["debut"])}
            captures, etat = pokemon.charger_jeu(lire, aujourd, joueur)
            if points is not None:
                points[ami] = etat["points_jours"]
            figees = json.dumps({"captures": captures}, ensure_ascii=False, indent=0)
            print(f"ami n° {n} :", ecrire_github(session, figees, prefixe + pokemon.FIGEES, pareil))
        except Exception as e:
            print(f"ami n° {n} : échec ({type(e).__name__})")


def noter_raid(session, aujourd, points):
    """Les dégâts du raid (raid.py) : les points d'effort de chaque joueur, une fois toutes les parties calculées. Rien à écrire hors d'un raid."""
    try:
        raids, degats = raid.lire_tout(lecteur_github(session))
        neufs = raid.noter(raids, degats, points, aujourd)
        if neufs != degats:
            print("raid :", ecrire_github(session, json.dumps(neufs, ensure_ascii=False), raid.DEGATS, lambda a, b: json.loads(a) == json.loads(b)))
    except Exception as e:
        print(f"raid : échec ({type(e).__name__})")


def ranger_boites(session):
    """Les séances de Pathetico (le jeu sur Cloudflare) déposées dans la boîte de chaque joueur -> rangées comme celles de l'appli, avant tout le
    reste (elles comptent donc dès ce calcul). Lues sans cache : chaque séance rangée change les fichiers que la suivante relit."""
    import seances_rameur
    url = lambda p: f"https://api.github.com/repos/{DEPOT}/contents/{p}"  # noqa: E731

    def brut(p):
        r = session.get(url(p), params={"ref": "data"}, timeout=60, headers={"Accept": "application/vnd.github.raw+json"})
        if r.status_code == 404:
            return None
        r.raise_for_status()
        return r.text

    registre = lecteur_github(session)([chiffres.JOUEURS])[chiffres.JOUEURS] or {}
    for n, prefixe in enumerate([""] + [chiffres.dossier_ami(a) for a in sorted(registre)]):
        def lister(dossier):
            r = session.get(url(prefixe + dossier), params={"ref": "data"}, timeout=60)
            if r.status_code == 404:
                return []
            r.raise_for_status()
            return sorted((f["name"], f["sha"]) for f in r.json() if f.get("type") == "file" and f["name"].endswith(".json"))

        def effacer(p, sha):
            r = session.delete(url(prefixe + p), json={"message": "pathetico : séance rangée", "sha": sha, "branch": "data"}, timeout=60)
            return r.status_code == 200
        try:
            faites, restees = seances_rameur.ranger_boite(
                lister, lambda p: brut(prefixe + p), lambda p: json.loads(brut(prefixe + p) or "null"),
                lambda p, o, msg: ecrire_github(session, json.dumps(o, ensure_ascii=False), prefixe + p, lambda a, b: json.loads(a) == json.loads(b)), effacer)
            if faites or restees:
                print(f"séances de Pathetico (joueur n° {n}) : {faites} rangée(s), {restees} restée(s)")
        except Exception as e:
            print(f"séances de Pathetico (joueur n° {n}) : échec ({type(e).__name__})")


def ajouter_coeurs(session, maintenant):
    """Le cœur 24 h sur 24 de la montre recopié dans les séances des machines (vélo de Pathetico, de Bulle, de la Red Zone, marcheur elliptique)
    qui n'en ont pas, une fois que la montre a envoyé leurs minutes (seances_rameur.ajouter_coeurs). Écrit seulement si une séance a changé."""
    import seances_rameur
    registre = lecteur_github(session)([chiffres.JOUEURS])[chiffres.JOUEURS] or {}
    for n, prefixe in enumerate([""] + [chiffres.dossier_ami(a) for a in sorted(registre)]):
        try:
            lire = lecteur_github(session)
            chemin = prefixe + seances_rameur.AUTRES
            seances = (lire([chemin])[chemin] or {}).get("seances") or []
            if not seances_rameur.a_completer(seances, maintenant):
                continue

            def types(jour):
                c = f"{prefixe}data/jour/{jour.year}/{jour}.json"
                return (lire([c])[c] or {}).get("types")
            faits = seances_rameur.ajouter_coeurs(seances, types, maintenant)
            if not faits:
                continue
            frais = (lecteur_github(session)([chemin])[chemin] or {}).get("seances") or []  # relu juste avant d'écrire : une séance a pu arriver
            for s in frais:
                cle = (seances_rameur.machine_de(s), s.get("id"))
                if cle in faits and "coeur" not in s:
                    s["coeur"] = faits[cle]
            print(f"cœur des séances (joueur n° {n}) : {len(faits)} séance(s),",
                  ecrire_github(session, json.dumps({"seances": frais}, ensure_ascii=False), chemin, lambda a, b: json.loads(a) == json.loads(b)))
        except Exception as e:
            print(f"cœur des séances (joueur n° {n}) : échec ({type(e).__name__})")


def main(args):
    maintenant = dt.datetime.now(chiffres.TZ)
    if args[:1] == ["github"]:
        if not os.environ.get("SANTE_TOKEN"):
            return print("Secret SANTE_TOKEN pas encore créé : rien à faire.")
        session = _api(os.environ["SANTE_TOKEN"])
        ranger_boites(session)  # les séances de Pathetico (le jeu sur Cloudflare) d'abord : elles comptent dans ce calcul
        ajouter_coeurs(session, maintenant)  # puis le cœur de la montre dans les séances des machines qui l'attendent
        lire = lecteur_github(session)
        # La mission du jour d'abord : le jeu (montre.json, captures figées) en tient compte (bonus de points)
        mon_materiel = missions.materiel_de(lire(["data/dresseurs/kiki.json"])["data/dresseurs/kiki.json"])
        texte_m = json.dumps(calculer_missions(lire, maintenant.date(), None, mon_materiel), ensure_ascii=False, indent=0)
        print("missions :", ecrire_github(session, texte_m, missions.FICHIER, lambda a, b: json.loads(a) == json.loads(b)))
        texte_g = json.dumps(calculer_gestes(lire, maintenant.date()), ensure_ascii=False, indent=0)
        print("pompes et tractions :", ecrire_github(session, texte_g, pokemon.GESTES, lambda a, b: json.loads(a) == json.loads(b)))
        ecrire_poids(session, lire, maintenant.date())
        lire = lecteur_github(session)  # relire (la mission vient d'être écrite)
        d = contenu(lire, maintenant)
        # Les pronos NFL (autre dépôt privé : il faut que le jeton SANTE_TOKEN y ait accès en lecture)
        r = session.get(f"https://api.github.com/repos/{PRONOS}/contents/pronos_data.json", timeout=60,
                        headers={"Accept": "application/vnd.github.raw+json"})
        d["pronos"] = pronos(r.json(), maintenant) if r.status_code == 200 else None
        print("pronos NFL :", "lus" if r.status_code == 200 else f"pas d'accès ({r.status_code})")
        texte = json.dumps(d, ensure_ascii=False, separators=(",", ":"))
        print("montre.json :", ecrire_github(session, texte))
        # Toutes les captures figées, aujourd'hui compris : le tirage dépend des chiffres du jour (types de la barre,
        # balls gagnées plus tard), donc sans ça une ball déjà ouverte pouvait changer de Pokémon dans la journée
        captures, etat = pokemon.charger_jeu(lire, maintenant.date())
        figees = json.dumps({"captures": captures}, ensure_ascii=False, indent=0)
        print("captures figées :", ecrire_github(session, figees, pokemon.FIGEES,
                                                 lambda a, b: json.loads(a) == json.loads(b)))
        points = {equipe.KIKI: etat["points_jours"]}
        calculer_amis(session, maintenant.date(), points)
        noter_raid(session, maintenant.date(), points)
    elif args:
        chemin = Path(args[0]) / MONTRE
        chemin.parent.mkdir(parents=True, exist_ok=True)
        d = contenu(lecteur_local(args[0], args[1] if len(args) > 1 else None), maintenant)
        chemin.write_text(json.dumps(d, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
        print(chemin)
    else:
        sys.exit(__doc__)


if __name__ == "__main__":
    main(sys.argv[1:])
