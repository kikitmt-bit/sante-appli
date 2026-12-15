"""Hoenn, la troisième région : des îles chaudes et tropicales, dominées par la mer (3 000 points depuis le 15/12, Kiki : 3 à 4 semaines par région au lieu de 3 ; la norme pour toutes les régions suivantes, peut-être 3 500 pour les trois dernières). Les règles du voyage sont dans region.py.
Lieux choisis par Claude le 05/11 sur la carte, dans l'ordre d'Émeraude (Kiki : « je me range à ton jugement »), branchés le 12/12 (Kiki : « je te fais entièrement confiance »).
Rayquaza : la Ligue ; Jirachi : le diplôme ; huit sanctuaires (les trois Regi, Latias, Latios, Kyogre, Groudon, Deoxys). Hoenn porte 117 Pokémon sauvages, dont 16 gardés de
Kanto ; 24 Pokémon de la génération 3 sont gardés pour Kalos, Alola et Galar (POUR_PLUS_TARD), là où les vrais jeux les mettent : Hoenn aurait été bien plus longue que les autres.
La nouveauté de Hoenn (feuille de route) : la vraie météo. Le téléphone note le temps qu'il fait chez le joueur ; un jour de pluie, les Pokémon Eau sortent trois fois plus souvent,
un jour de soleil les Pokémon Feu et Plante. Jamais de sommeil ni d'heure de coucher dans les défis.
Les champions (15/12, Kiki : ceux de Kanto et Johto trop mous, 7 sur 14 battus sans réussir leur défi) : deux manches chacun, une règle à eux, et 5 jours au lieu de 3 ou 4
avant qu'ils laissent passer."""
from pokedex import POKEMON
from region import arene as _arene, numeros, plan_b as _plan_b, Region, voie as _o

# (nom, points depuis l'étape d'avant, x, y en pixels sur l'image de la carte (CARTE), Pokémon du lieu, arène ou None)
# Les badges : images n° 17 à 24 du dépôt PokeAPI/sprites (sprites/badges/N.png), dans l'ordre des arènes d'Émeraude.
LIEUX = [
    ("Bourg-en-Vol", 0, 295, 705, "", None),  # pas de sauvage : les starters sont plus loin (comme à Kanto et Johto)
    ("Rosyères", 50, 278, 600, "Medhyèna, Zigzaton, Chenipotte, Armulys, Blindalys, Nirondelle", None),
    ("Bois de Clémenti", 100, 190, 470, "Charmillon, Papinox, Balignon, Grainipiot, Pifeuil, Mystherbe, Arcko", None),
    ("Mérouville", 140, 110, 345, "Chuchmur, Tarsal, Azurill, Tarinor, Psykokwak",
     _arene("Roxanne", "Roche", "Badge Roche", 17, None, _plan_b(5), [
         ("Racaillou", [_o("pas_jour", 8000, "8 000 pas en une journée"), _o("etages", 35, "35 étages en une journée"), _o("seance", 30, "Une séance de 30 min")]),
         ("Tarinor", [_o("sport", 30, "30 min de sport, additionnées")])], pokemon="Tarinor")),
    ("Myokara", 180, 200, 845, "Goélise, Bekipan, Makuhita, Hariyama, Magicarpe",
     _arene("Bastien", "Combat", "Badge Poing", 18, None, _plan_b(5), [
         ("Makuhita", [_o("pompes", 50, "50 pompes"), _o("tractions", 20, "20 tractions"), _o("force", 20, "20 min de muscu ou de rameur en une journée")]),
         ("Hariyama", [_o("sport_jour", 20, "20 min de sport en une journée")])], pokemon="Hariyama")),
    ("Grotte Granite", 80, 105, 830, "Mysdibule, Galekid, Galegon, Ramboum, Abra", None),
    ("Poivressel", 190, 470, 660, "Nénupiot, Lombre, Wailmer, Carvanha, Stari, Poussifeu", None),
    ("Lavandia", 160, 515, 395, "Dynavolt, Élecsprint, Rosélia, Gloupti, Avaltout, Kadabra",
     _arene("Voltère", "Électrik", "Badge Dynamo", 19, None, _plan_b(5), [
         ("Voltorbe", [_o("sport_jour", 20, "20 min de sport en une journée")]),
         ("Élecsprint", [_o("seance", 45, "Une séance de 45 min"), _o("pas_jour", 10000, "10 000 pas en une journée")])], pokemon="Élecsprint", regle="Les deux manches en 2 jours de suite, sinon ses piles se rechargent.", fenetre=2)),
    ("Désert", 140, 545, 160, "Kraknoix, Vibraninf, Cacnea, Cacturne, Sabelette, Sablaireau, Lilia, Anorith", None),
    ("Mont Chimnée", 130, 375, 150, "Chamallot, Camérupt, Spoink, Groret, Méditikka", None),
    ("Vermilava", 110, 385, 262, "Chartor, Charmina, Ortide, Galifeu, Tylton",
     _arene("Adriane", "Feu", "Badge Chaleur", 20, None, _plan_b(5), [
         ("Camérupt", [_o("sport", 60, "60 min de sport, additionnées")]),
         ("Chartor", [_o("seance", 35, "Une séance de 35 min")])], pokemon="Chartor", regle="Le feu couve : les minutes de sport s'additionnent jour après jour.")),
    ("Clémenti-Ville", 190, 150, 555, "Parecool, Vigoroth, Monaflèmit, Linéon, Grahyèna",
     _arene("Norman", "Normal", "Badge Balance", 21, None, _plan_b(5), [
         ("Vigoroth", [_o("record", 10000, "Battre ton record de pas")]),
         ("Monaflèmit", [_o("sport_jour", 25, "25 min de sport en une journée")])], pokemon="Monaflèmit", regle="Son premier Pokémon te renvoie ton reflet : bats ta meilleure journée de pas des 14 jours d'avant ton arrivée.")),
    ("Route 119", 170, 690, 250, "Tropius, Barpau, Hélédelle, Ludicolo, Morphéo, Gobou, Flobio, Rafflesia", None),
    ("Cimetronelle", 130, 765, 140, "Altaria, Absol, Kirlia, Chapignon, Massko",
     _arene("Alizée", "Vol", "Badge Plume", 22, None, _plan_b(5), [
         ("Hélédelle", [_o("soir", 3000, "3 000 pas après 20 h"), _o("etages", 40, "40 étages en une journée")]),
         ("Altaria", [_o("km", 7, "7 km en une journée"), _o("seance", 45, "Une séance de 45 min")])], pokemon="Altaria")),
    ("Nénucrique", 210, 1020, 240, "Wailord, Sharpedo, Staross, Akwakwak, Rhinocorne", None),
    ("Mont Mémoria", 100, 962, 330, "Polichombr, Branette, Skelénox, Téraclope, Éoko", None),
    ("Algatia", 160, 1275, 345, "Séléroc, Solaroc, Terhal, Métang, Alakazam",
     _arene("Lévy et Tatia", "Psy", "Badge Esprit", 23, None, _plan_b(5), [
         ("Séléroc", [_o("sport_jour", 20, "20 min de sport en une journée"), _o("soir", 3000, "3 000 pas après 20 h")]),
         ("Solaroc", [_o("seance", 45, "Une séance de 45 min"), _o("pas_jour", 10000, "10 000 pas en une journée")])], pokemon="Solaroc", regle="Les jumeaux attaquent ensemble : les deux manches le même jour.", fenetre=1)),
    ("Fonds marins", 130, 1185, 455, "Barloche, Barbicha, Écrapince, Colhomard, Vacilys, Armaldo", None),
    ("Pacifiville", 140, 940, 635, "Léviator, Phogleur, Obalie, Laggron, Tengalice", None),
    ("Atalanopolis", 140, 1100, 490, "Milobellus, Kaimorse, Stalgamin, Oniglali, Rhinoféros",
     _arene("Juan", "Eau", "Badge Pluie", 24, None, _plan_b(5), [
         ("Lovdisc", [_o("sport", 30, "30 min de sport, additionnées")]),
         ("Barbicha", [_o("eau", 15, "15 min de rameur ou de natation"), _o("km", 7, "7 km en une journée")]),
         ("Kaimorse", [_o("seance", 40, "Une séance de 40 min")])], pokemon="Kaimorse", regle="Trois vagues au lieu de deux.")),
    ("Route Victoire", 190, 1325, 615, "Draby, Drackhaus, Galeking, Libégon, Gardevoir, Brouhabam", None),
    ("Plateau Éternara", 160, 1380, 545, "Jungko, Braségali, Drattak, Métalosse",
     _arene("Conseil 4", None, "Ligue Pokémon", None, None, _plan_b(5), [
         ("Damien", [_o("soir", 4000, "4 000 pas après 20 h")]),
         ("Spectra", [_o("seance", 45, "Une séance de 45 min")]),
         ("Glacia", [_o("eau", 30, "30 min de rameur ou de natation"), _o("km", 10, "10 km en une journée")]),
         ("Aragon", [_o("force", 30, "30 min de muscu ou de rameur en une journée"), _o("pompes", 80, "80 pompes"), _o("tractions", 30, "30 tractions")]),
         ("Marc", [_o("sport_jour", 40, "40 min de sport en une journée"), _o("pas_jour", 12000, "12 000 pas en une journée")])])),
]
# La carte : même style que Kanto et Johto (ChatGPT, 29/10), servie depuis ce dépôt public (dossier cartes/).
CARTE = {"region": "Hoenn", "image": "cartes/hoenn.webp?v=1", "largeur": 1448, "hauteur": 1086, "zoom": 2}
# Le chemin depuis l'étape d'avant suit les routes dessinées sur la carte : points de passage (pixels de l'image)
VIA = {
    "Rosyères": [(300, 650)],
    "Bois de Clémenti": [(205, 598), (150, 560), (120, 515), (125, 470)],
    "Mérouville": [(120, 420)],
    "Myokara": [(55, 430), (40, 640), (75, 770), (150, 880)],
    "Grotte Granite": [(150, 840)],
    "Poivressel": [(150, 905), (330, 790), (440, 745)],
    "Lavandia": [(445, 600), (445, 470), (490, 420)],
    "Désert": [(520, 330), (525, 245)],
    "Mont Chimnée": [(470, 120)],
    "Vermilava": [(370, 205)],
    "Route 119": [(450, 420), (610, 400), (690, 330)],
    "Cimetronelle": [(690, 165), (730, 140)],
    "Nénucrique": [(790, 215), (800, 250), (980, 255)],
    "Mont Mémoria": [(965, 290)],
    "Algatia": [(1100, 330), (1200, 380)],
    "Fonds marins": [(1240, 425)],
    "Pacifiville": [(1130, 560), (1000, 620)],
    "Atalanopolis": [(1055, 610), (1055, 560)],
    "Route Victoire": [(1200, 560), (1290, 620)],
    "Plateau Éternara": [(1350, 585)],
}
# Pour ne pas repasser par une route déjà faite : on vole, on surfe ; « grotte » = à pied sous la montagne ; même nombre de points, seul le dessin change
MODES = {"Myokara": "surf", "Grotte Granite": "grotte", "Poivressel": "surf", "Clémenti-Ville": "vol", "Route 119": "vol", "Algatia": "surf", "Fonds marins": "surf",
         "Pacifiville": "surf", "Atalanopolis": "surf", "Route Victoire": "surf"}
# Les sanctuaires, lieu -> Pokémon : un défi cumulé depuis qu'on l'a atteint, qui ne bloque jamais.
SANCTUAIRES = {"Grotte Granite": 378, "Désert": 377, "Mont Chimnée": 383, "Cimetronelle": 379, "Nénucrique": 381, "Algatia": 386, "Fonds marins": 382, "Pacifiville": 380}
# Les Pokémon rares (⭐) : 3 fois moins de chances que les autres Pokémon de leur lieu
_RARES = ("Arcko, Massko, Jungko, Poussifeu, Galifeu, Braségali, Gobou, Flobio, Laggron, Barpau, Milobellus, Draby, Drackhaus, Drattak, Terhal, Métang, Métalosse, "
          "Absol, Tropius, Morphéo, Lilia, Anorith, Vacilys, Armaldo, Galeking, Libégon, Gardevoir, Kirlia, Wailord, Éoko, Léviator, Chapignon")  # de Kanto, seul Léviator : il y était déjà rare (la liste des rares est commune à toutes les régions)

# Gardés pour plus tard (12/12), région -> Pokémon de la génération 3, chacun capturable (ou par évolution) dans les vrais jeux de cette région (relevé du cerveau,
# projets/sante/disponibilite-pokemon/) : Hoenn aurait eu 141 Pokémon, Kalos, Alola et Galar en avaient le moins. À placer en construisant leur région.
POUR_PLUS_TARD = {
    "Kalos": "Skitty, Delcatty, Posipi, Négapi, Muciole, Lumivole, Mangriff, Séviper, Kecleon, Coquiperl, Serpang, Rosabyss",
    "Alola": "Arakdo, Maskadra, Lovdisc, Relicanth, Spinda, Ténéfix",
    "Galar": "Ningale, Ninjask, Munja, Balbuto, Kaorine, Okéoké",
}
REPORTES = [n for noms in POUR_PLUS_TARD.values() for n in numeros(noms)]

# Les Pokémon de Kanto gardés pour ici (kanto.POUR_PLUS_TARD), placés là où les jeux de Hoenn les mettent : ils restent à découvrir après le prélude.
_DE_KANTO = numeros("Mystherbe, Ortide, Rafflesia, Abra, Kadabra, Alakazam, Magicarpe, Léviator, Sabelette, Sablaireau, Psykokwak, Akwakwak, Rhinocorne, Rhinoféros, Stari, Staross")

# La nouveauté de Hoenn (feuille de route) : la vraie météo. Un jour de pluie chez le joueur, les Pokémon Eau ; un jour de soleil, les Pokémon Feu et Plante.
_ICI = [*range(252, 377), *_DE_KANTO]
_DU_TYPE = lambda *types: ", ".join(POKEMON[n]["nom"] for n in _ICI if n not in REPORTES and set(types) & set(POKEMON[n]["types"]))  # noqa: E731
MOMENTS = {"pluie": _DU_TYPE("Eau"), "soleil": _DU_TYPE("Feu", "Plante")}

REGION = Region("Hoenn", [*range(252, 387), *_DE_KANTO], list(range(377, 387)), LIEUX, CARTE, VIA, MODES, SANCTUAIRES, _RARES, [252, 255, 258], 384, 385,
                ("seko", "🎁 Cadeau du Professeur Seko"), "diplome-hoenn", "🎓 Diplôme du Professeur Seko", MOMENTS, arene_max=5, reportes=REPORTES)
REGION.rival = {"Poivressel": "rival-h1-poivressel", "Désert": "rival-h2-desert", "Cimetronelle": "rival-h3-cimetronelle", "Route Victoire": "rival-h4-victoire"}
