# Le son de Bulle B (chantier 9, 24/12)

Demandé par Kiki : des bruits qui suivent le vélo qu'on a, le sol, l'eau, les oiseaux, le vent ; mais **légers** : « c'est pas forcément agréable d'entendre des fois son vieux vélo
racler le sol pendant 1 heure de balade ». Des bruitages, jamais de musique. **Pas encore écouté par Kiki, rien mesuré sur l'écran du vélo.**

## Comment ça marche
| Fichier | Rôle |
|---|---|
| `atelier/sons.py` | fabrique les 48 sons par le calcul (4 s) et les range dans `coureur/sons.bin` (1,2 Mo) ; aucun enregistrement, donc aucun droit à demander |
| `code/course/son.js` | dose les boucles huit fois par seconde ; rien ne se calcule en roulant |
| `code/course/sons_sols.js` | ce qu'il y a le long de chaque circuit : **une ligne par circuit** (`SONS_CIRCUITS`) |
| `code/course/sons_velo.js` | pneus, roues, roue libre, chaîne, vitesses, vieux vélo, trottinette électrique |
| `code/course/sons_nature.js` | oiseaux, ruisseau, feuilles, grillons, selon l'heure et l'endroit |
| `code/course/sons_klaxon.js` | la touche cloche (ou K), les six klaxons, l'ami qui l'entend, ceux qu'on croise qui répondent |
| `tests/sons.py` | les essais (25 s) ; `outils/ecoute/fabriquer.py dossier` : la page où l'on écoute tout sans pédaler |

Règles : le roulement s'efface en une vingtaine de secondes quand rien ne change (`LASSE`), et revient quand le sol ou l'allure change. Un vieux vélo couine une fois de temps en temps, jamais en boucle.
Le vent du jeu baisse quand le vrai ventilateur souffle. Une pièce ne change que l'image et le son, jamais l'effort.

Réglage (Options) : Tout, Discret, Nature seule, Coupé. Clé neuve `bulle_son_v1` ; `riviere_son` (coupé ou non) n'a pas changé.

## Ajouter
- **Un circuit (la voie verte)** : une ligne dans `SONS_CIRCUITS`, avec l'identifiant du circuit. Sans elle il roule déjà, sur un beau goudron avec des oiseaux. `?sol=bois` essaie un sol partout.
- **Un klaxon** : sa pièce (`coureur/accessoires.js`, lieu « guidon »), son bruit `k_nom` (`atelier/sons.py`), sa ligne dans `KLAXONS`, puis `python outils/vignettes.py klaxons`.
- **Rien à gagner pour l'instant** (Kiki, 24/12) : les six klaxons sont ouverts, il n'y a pas encore de système pour débloquer. Kiki choisira plus tard, pour tout le vestiaire, ce qui est là d'office et ce qui se débloque (`GAINS` de `rayons.js`, par exemple `"extras:trompe"`).

## À faire avant la mise en ligne
1. L'avis de Kiki sur les sons (page d'écoute).
2. Mesurer sur l'écran du vélo, avec deux cyclistes : `tour.py --libre avec=dist "sans=…"`, le même tour avec et sans le son.
3. La trottinette électrique et la mobilette, à écouter dans le jeu : `?rencontre=trottinette`, `?rencontre=mobilette`.
