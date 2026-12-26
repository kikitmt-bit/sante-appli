# Le son de Bulle B (chantier 9, 24/12)

Demandé par Kiki : des bruits qui suivent le vélo qu'on a, le sol, les oiseaux, le vent. Des bruitages, jamais de musique.

## La règle (Kiki, 24/12, après une première écoute : « trop bruyant »)
« Restons sobres » : un accompagnement **auquel on ne fait pas attention**, même sur un long circuit ; jamais une nuisance. Comme en voiture : on n'entend plus la route, et les bandes qui vibrent réveillent.
- **La route ne s'entend presque pas.** L'herbe, la terre et la neige non plus. Une chaîne en bon état et un petit ruisseau ne font **aucun** bruit.
- **Changer de vitesse** : un seul petit clac, à peine plus fort que la route (« même en vrai, ça ne fait pratiquement aucun bruit »).
- **C'est le changement qu'on remarque** : planches, terrasse, pavés, graviers (`marque` dans `SOLS`), nettement en entrant, puis de moins en moins.
- **Ce qui est rare dehors est rare ici** : un oiseau toutes les une à deux minutes, au loin ; les grillons quelques secondes, la nuit ou au couchant, dans les prés, une poignée de fois par heure ; un vieux vélo couine ou frotte deux secondes, puis plus rien pendant des minutes.
- **La force se règle d'après l'oreille**, pas à volume égal : l'oreille entend mal les graves, donc des planches (pondération A). Tout est dans `FORCE` (`son.js`), `SOLS`, `CHANTEURS`, `KLAXONS`.

| Force entendue sur un tour (dB A) | Le plus souvent | Au plus fort |
|---|---|---|
| Première version, « Tout » | −34 | −27 |
| Première version, « Discret » (Kiki : « c'est mieux ») | −41 | −33 |
| **Maintenant, « Normal »** | **−53** | **−43** |

En entrant sur des planches : −38, puis −42 après quinze secondes. `tests/sons.py` arrête tout si l'on repasse au-dessus. **Cette version n'a pas encore été écoutée par Kiki ; rien n'est mesuré sur l'écran du vélo.**

## Comment ça marche
| Fichier | Rôle |
|---|---|
| `atelier/sons.py` | fabrique les 47 sons par le calcul (4 s) et les range dans `coureur/sons.bin` (1,2 Mo) ; aucun enregistrement, donc aucun droit à demander |
| `code/course/son.js` | dose les boucles huit fois par seconde ; rien ne se calcule en roulant |
| `code/course/sons_sols.js` | ce qu'il y a le long de chaque circuit : **une ligne par circuit** (`SONS_CIRCUITS`) |
| `code/course/sons_velo.js` | pneus, roues, roue libre, vitesses, vieux vélo, trottinette électrique |
| `code/course/sons_nature.js` | oiseaux, feuilles, grillons, selon l'heure et l'endroit ; une eau vraiment bruyante (barrage, cascade), s'il y en a une un jour |
| `code/course/sons_klaxon.js` | la touche cloche (ou K), les six klaxons, l'ami qui l'entend, ceux qu'on croise qui répondent |
| `tests/sons.py` | les essais (50 s) ; `outils/ecoute/fabriquer.py dossier` : la page où l'on écoute tout sans pédaler |

Le roulement s'efface en une quinzaine de secondes quand rien ne change (`LASSE`). Le vent du jeu baisse quand le vrai ventilateur souffle. Une pièce ne change que l'image et le son, jamais l'effort.

Réglage (Options) : Normal, Discret, Nature seule, Coupé. Clé neuve `bulle_son_v1` ; `riviere_son` (coupé ou non) n'a pas changé.

## Ajouter
- **Un circuit** : une ligne dans `SONS_CIRCUITS`, avec l'identifiant du circuit. Sans elle il roule déjà, sur un beau goudron avec des oiseaux. `?sol=bois` essaie un sol partout.
- **Un klaxon** : sa pièce (`coureur/accessoires.js`, lieu « guidon »), son bruit `k_nom` (`atelier/sons.py`), sa ligne dans `KLAXONS`, puis `python outils/vignettes.py klaxons`.
- **Rien à gagner pour l'instant** (Kiki, 24/12) : les six klaxons sont ouverts, il n'y a pas encore de système pour débloquer. Kiki choisira plus tard, pour tout le vestiaire, ce qui est là d'office et ce qui se débloque (`GAINS` de `rayons.js`, par exemple `"extras:trompe"`).

## Où on en est
Mis en ligne le 24/12 avec l'accord de Kiki (page d'écoute entendue, puis tout baissé). La voie verte a ses sols dans `SONS_CIRCUITS` : si son tracé change, les mètres sont à revoir (`python tests/sons.py voie`).

## Reste à faire
1. **Fait le 26/12** : mesuré sur l'écran du vélo, petit col, 60 s, deux cyclistes (`tour.py --libre muet=dist "son=dist?son=1"`) : 29,1 images/s, calcul 11,0 ms et carte graphique 57 à 58 % avec comme sans le son. Il ne coûte rien.
2. La trottinette électrique et la mobilette, à écouter dans le jeu : `?rencontre=trottinette`, `?rencontre=mobilette`.
