"""Les 4 musiques de la danse au doigt (onglet Muscu, danse.js). Musiques et pas sont dans le dépôt PRIVÉ (branche « danse »), jamais dans ce dépôt public : ils sont
protégés. L'appli les lit avec son jeton et ne les sert qu'aux personnes connectées, par le lecteur audio de Streamlit (caché) : le téléphone prend l'adresse dans ce lecteur."""
from concurrent.futures import ThreadPoolExecutor

import requests
import streamlit as st

CHANSONS = ("skull", "colress", "zinnia", "red")  # du plus facile au plus dur
BRANCHE = "danse"


def _fichier(nom):
    s = st.secrets
    r = requests.get(f"https://api.github.com/repos/{s['GITHUB_REPO']}/contents/danse/{nom}", params={"ref": BRANCHE}, timeout=30,
                     headers={"Authorization": f"Bearer {s['GITHUB_TOKEN']}", "Accept": "application/vnd.github.raw+json"})
    r.raise_for_status()
    return r.content


def _tous(suffixe):
    with ThreadPoolExecutor(len(CHANSONS)) as ex:
        return dict(zip(CHANSONS, ex.map(lambda c: _fichier(c + suffixe), CHANSONS)))


@st.cache_resource(show_spinner=False)
def _pas():
    return {c: texte.decode("utf-8", "replace") for c, texte in _tous(".sm").items()}


@st.cache_resource(show_spinner=False)
def _musiques():
    return _tous(".mp3")


def charger():
    """[{cle, sm}] (les pas, légers : le jeu en a besoin pour s'afficher), ou [] si GitHub ne répond pas : la carte de la danse n'apparaît simplement pas (jamais gardé en cache : on réessaiera)."""
    try:
        lu = _pas()
    except (requests.RequestException, KeyError):
        return []
    return [{"cle": c, "sm": lu[c]} for c in CHANSONS]


def lecteurs(chansons):
    """Les lecteurs audio cachés : c'est eux qui donnent au téléphone l'adresse de chaque musique. Les 4 musiques pèsent 7,5 Mo : lues après l'affichage du jeu, jamais avant (27/12)."""
    if not chansons:
        return
    try:
        lu = _musiques()
    except (requests.RequestException, KeyError):
        return
    for c in chansons:
        st.audio(lu[c["cle"]], format="audio/mpeg")
