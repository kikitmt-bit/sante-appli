# Le serveur de Bulle B

Le vrai serveur est dans `main` (`riviere/cloudflare`), commun avec les autres jeux. Ici : la copie de ce dont Bulle B se sert.

| Fichier d'ici | Sa place dans `main` | Rôle |
|---|---|---|
| `salle.js` | `riviere/cloudflare/salle/salle.js` | rouler à deux ; une ligne de plus pour la boîte du partage |
| `partage.js` | `riviere/cloudflare/salle/partage.js` | la boîte : la dernière image de chacun, rien d'autre |
| `pages_partage.js` | `riviere/cloudflare/functions/api/partage.js` | `/api/partage` : le vélo dépose, le téléphone ouvre et partage |

## Ouvrir le partage (24/12, à faire une fois, par le compte du PC, avec l'accord de Kiki)
1. Copier les trois fichiers à leur place.
2. À la fin de `riviere/cloudflare/salle/wrangler.toml` :
```toml
[[durable_objects.bindings]]
name = "PARTAGE"
class_name = "Partage"

[[migrations]]
tag = "v2"
new_sqlite_classes = ["Partage"]
```
3. À la fin de `riviere/cloudflare/wrangler.toml` :
```toml
[[durable_objects.bindings]]
name = "PARTAGE"
class_name = "Partage"
script_name = "bulle-salle"
```
4. Publier comme d'habitude (`pathetico.yml` publie la salle, puis la page). Formule gratuite, aucun secret nouveau, rien dans GitHub.

Tant que ce n'est pas fait, le bouton « Partager » ne se montre pas (le jeu demande d'abord `/api/partage`) ; une fois fait, il apparaît tout seul, sans toucher au jeu.

Essayé le 24/12 avec ces étapes exactes dans le moteur de Cloudflare (workerd) sur une copie de `main` : dépôt, lecture, image remplacée, chacun la sienne, refus d'un inconnu, d'une autre page, d'un fichier trop gros ou qui n'est pas une image ;
la salle à deux répond comme avant. Pas essayé : la vraie porte d'entrée (Access) sur un téléphone, et le partage vers WhatsApp ou Messenger.
