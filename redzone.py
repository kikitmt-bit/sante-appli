"""La Red Zone à vélo (7/12, Kiki) : ce que l'écran posé par-dessus Kodi doit savoir du concours de pronos NFL de la semaine.

Le concours (dépôt privé kikitmt-bit/bada-bing-nfl, pronos_data.json, ~3 Mo) est trop gros pour le petit serveur de Cloudflare (10 ms de
calcul) : on en tire ici un résumé de quelques Ko, écrit dans le dépôt privé (data/redzone.json), que Pathetico lit par /api/redzone.
Les scores en direct, eux, viennent d'ESPN dans la page même : le résumé ne change que quand quelqu'un pose un prono.

Règles reprises de bada-bing-nfl (score_week, compute_standings, app.py) : un prono gagné (match fini) ou en tête (match en cours) vaut sa
cote ; ×2 sur le Match of the Week ; ×2 sur la plus grosse cote JOUÉE de la semaine par le dernier du classement d'avant (« lanterne »),
seulement si elle gagne ; en play-offs tout ×2, ni Match of the Week ni lanterne. Le classement d'avant la semaine = les points de chaque
semaine passée (dernier relevé de evolution_scores, que le site écrit avec sa propre règle) + bonus + cartes Exotiques.

    python redzone.py github     (sur GitHub, secret SANTE_TOKEN : lit les pronos, écrit data/redzone.json si ça a changé)
    python redzone.py FICHIER    (essai : le résumé d'un pronos_data.json local, sur la sortie)
"""
import json
import os
import re
import sys

FICHIER = "data/redzone.json"
PRONOS = "kikitmt-bit/bada-bing-nfl"
JOUEUR = "Kiki"
MOTW_MULT, PLAYOFF_MULT, LANTERNE_MULT, COTE_DEFAUT = 2.0, 2.0, 2.0, 1.90


def _numero(nom):
    m = re.search(r"\d+", nom or "")
    return int(m.group()) if m else 0


def _playoffs(nom):
    bas = (nom or "").lower()
    return "play-offs" in bas or "playoffs" in bas


def _ordre(nom):
    n = _numero(nom)
    return (n if n > 18 else 18 + n) if _playoffs(nom) else n


def _prono(v):
    """(équipe, cote) ou None ; l'ancien format est le nom de l'équipe seul."""
    if isinstance(v, dict):
        if not v.get("equipe"):
            return None
        try:
            return v["equipe"], float(v.get("cote", COTE_DEFAUT))
        except (TypeError, ValueError):
            return v["equipe"], COTE_DEFAUT
    return (v, COTE_DEFAUT) if isinstance(v, str) and v else None


def _nombre(x):
    try:
        return float(x)
    except (TypeError, ValueError):
        return 0.0


def semaine(d):
    """Le résumé de la semaine en cours (aucune adresse, aucun code : des pseudos, des équipes, des cotes, des points)."""
    sem = d.get("current_week") or ""
    joueurs = list(d.get("players") or [])
    pronos = (d.get("pronostics") or {}).get(sem) or {}
    # les points de chaque semaine passée : le dernier relevé que le site a écrit pour elle
    par_semaine = {p: 0.0 for p in joueurs}
    for nom, releves in (d.get("evolution_scores") or {}).items():
        if _ordre(nom) >= _ordre(sem) or not releves:
            continue
        for p, v in (releves[-1].get("player_scores") or {}).items():
            if p in par_semaine:
                par_semaine[p] += _nombre(v)
    cartes = {}
    for e in d.get("card_points") or []:
        if isinstance(e, dict) and e.get("player") in par_semaine:
            cartes[e["player"]] = cartes.get(e["player"], 0.0) + _nombre(e.get("pts", 1))
    bonus = d.get("points_bonus") or {}
    avant = {p: round(par_semaine[p] + _nombre(bonus.get(p)) + cartes.get(p, 0.0), 2) for p in joueurs}
    # en course cette semaine : ceux qui ont posé au moins un prono (un joueur qui a abandonné n'en pose plus)
    en_course = [p for p in joueurs if pronos.get(p)] or joueurs
    lanterne = []
    if not _playoffs(sem):
        cumul = {p: par_semaine[p] for p in en_course}
        if cumul and max(cumul.values()) - min(cumul.values()) > 1e-9:
            bas = min(cumul.values())
            lanterne = [p for p, v in cumul.items() if v - bas < 1e-9]
    matchs = []
    for m in sorted((d.get("matchs_par_semaine") or {}).get(sem) or [], key=lambda m: m.get("date", "")):
        matchs.append({"id": str(m.get("id")), "date": m.get("date"), "dom": m.get("equipe_domicile"), "ext": m.get("equipe_exterieur"),
                       "adom": m.get("abbr_domicile"), "aext": m.get("abbr_exterieur")})
    choix = {}
    for p in en_course:
        une = {}
        for mid, v in (pronos.get(p) or {}).items():
            x = _prono(v)
            if x:
                une[str(mid)] = [x[0], round(x[1], 3)]
        choix[p] = une
    mult = MOTW_MULT
    try:
        mult = float((d.get("motw_multipliers") or {}).get(sem, MOTW_MULT))
    except (TypeError, ValueError):
        pass
    return {"version": 1, "semaine": sem, "playoffs": _playoffs(sem), "joueur": JOUEUR, "joueurs": en_course,
            "motw": None if _playoffs(sem) else (d.get("matchs_de_la_semaine") or {}).get(sem), "motw_mult": mult,
            "playoff_mult": PLAYOFF_MULT, "lanterne_mult": LANTERNE_MULT, "lanterne": lanterne,
            "avant": {p: avant[p] for p in en_course}, "matchs": matchs, "pronos": choix,
            # (13/12) pour le tableau live, comme sur le site : l'avatar et la couleur de chacun (des adresses d'images publiques, aucun secret)
            "avatars": {p: a for p, a in (d.get("avatars") or {}).items() if p in en_course and isinstance(a, str) and a.startswith("https://")},
            "couleurs": {p: c for p, c in (d.get("colors") or {}).items() if p in en_course and isinstance(c, str) and re.fullmatch(r"#[0-9a-fA-F]{6}", c)}}


# (13/12, Kiki) « Alerte hit » du site : les versions rares tirées dans le jeu de cartes (Épiques, Légendaires, Exotiques, Shiny, signées…), comme
# cards_alerts_html de bada-bing-nfl. On annonce qui, quelle carte et ce qu'elle a de rare, jamais l'image de la carte (règle du site).
VERSIONS = {"shiny": "✦ Shiny", "signed": "✍️ Signée", "alt": "🎭 Alternative", "jp": "🇯🇵 Japonaise", "moy": "🏅 Man of the Year", "live": "🎬 Animée",
            "patch": "🧵 Patch", "hof": "🏛️ Hall of Fame", "ring": "💍 Bagues", "one": "🔢 1 sur 1"}


def hits(d, n=8):
    cartes = {c.get("id"): c for c in d.get("card_catalog") or [] if isinstance(c, dict)}
    l = []
    for qui, r in (d.get("card_collections") or {}).items():
        for e in (r or {}).get("log") or []:
            c = cartes.get(e.get("card")) if isinstance(e, dict) else None
            if not c:
                continue
            tags = [VERSIONS[k] for k in VERSIONS if e.get(k)]
            if c.get("rarity") in ("Épique", "Légendaire", "Exotique") or tags:
                l.append({"at": str(e.get("at", "")), "qui": qui, "carte": str(c.get("title", "")), "rarete": str(c.get("rarity", "")), "tags": tags,
                          "boost": bool(e.get("boost"))})
    l.sort(key=lambda x: x["at"], reverse=True)
    return l[:n]


def cle_presence(texte):
    """(13/12) La clé du mode caché « rz » du site (REDZONE_KEY de son app.py, dépôt privé) : la Red Zone ouvre en fond
    https://badabingnfl.streamlit.app/?embed=true&rz=1&cle=… pour te montrer « en ligne » et savoir qui l'est. Jamais dans ce dépôt public."""
    m = re.search(r'^REDZONE_KEY\s*=\s*"([A-Za-z0-9_\-]{16,128})"', texte or "", re.M)
    return m.group(1) if m else None


def jingle(session):
    """(13/12) Le jingle du site au changement de leader (un mp3 de 2 s, en base64 dans son app.py) : pour la Red Zone à vélo, jamais dans ce
    dépôt public ; il voyage dans data/redzone.json (dépôt privé), lu par Kiki seul."""
    r = session.get(f"https://api.github.com/repos/{PRONOS}/contents/app.py", timeout=60, headers={"Accept": "application/vnd.github.raw+json"})
    if r.status_code != 200:
        return None, None
    m = re.search(r'LEADER_JINGLE_B64 = "([A-Za-z0-9+/=]+)"', r.text)
    return (m.group(1) if m and len(m.group(1)) < 200000 else None), cle_presence(r.text)


def main(args):
    if args[:1] == ["github"]:
        jeton = os.environ.get("SANTE_TOKEN")
        if not jeton:
            return print("Secret SANTE_TOKEN pas encore créé : rien à faire.")
        import montre
        session = montre._api(jeton)
        r = session.get(f"https://api.github.com/repos/{PRONOS}/contents/pronos_data.json", timeout=60,
                        headers={"Accept": "application/vnd.github.raw+json"})
        if r.status_code != 200:
            return print(f"pronos NFL : pas d'accès ({r.status_code})")
        d = r.json()
        resume = semaine(d)
        try:
            resume["hits"] = hits(d)
        except Exception as e:
            print("alerte hit : rien (" + type(e).__name__ + ")")
        son, cle = jingle(session)
        if son:
            resume["jingle"] = son
        if cle:
            resume["rz_cle"] = cle
        texte = json.dumps(resume, ensure_ascii=False, separators=(",", ":"))
        print("Red Zone :", montre.ecrire_github(session, texte, FICHIER, lambda a, b: json.loads(a) == json.loads(b)))
    elif args:
        with open(args[0], encoding="utf-8") as f:
            print(json.dumps(semaine(json.load(f)), ensure_ascii=False, indent=1))
    else:
        sys.exit(__doc__)


if __name__ == "__main__":
    main(sys.argv[1:])
