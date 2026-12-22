# Bulle B : le jeu de vélo de Kiki

Un jeu à part entière (Kiki, 22/12/2026 : « totalement indépendant ») : home trainer, dessin de bande dessinée, **un seul circuit, le petit col**
(1 552 m de route, 1 660 m comptés au tour, +54 m). Kiki n'est pas développeur : répondre en français, simplement. **Dépôt public : jamais de donnée,
de jeton ni de mot de passe ici.** Bulle, le jeu géré par ChatGPT (branche `pathetico-monde`, page `/monde/`), est un autre jeu : ne jamais y toucher.

Cette branche (`bulle-b-jeu`) n'a pas d'histoire commune avec `main` : elle ne peut pas y être fusionnée par erreur, et ne doit jamais l'être.

## Se servir du dossier
- `python fabriquer.py [dossier]` : fabrique la page (par défaut `dist/`) ; `code/ordre.json` = l'ordre des fichiers.
- `python tests/page.py [bluetooth cable tacx duo faux_ami fantome] [--images dossier]` : le jeu entier dans Chrome sans fenêtre, avec de faux appareils (~85 s).
- `node tests/cable.cjs`, `coeur_vent.cjs`, `resistance.cjs`, `tacx.cjs`, `salle.mjs` : les règles seules, sans image.
- `outils/essai.py` : ouvrir le jeu dans un script ; `outils/salle_locale.mjs 8791 --ami` puis `?salle=8791` : rouler à deux sur ce PC.
- `python outils/velo/tour.py --libre nom=dossier [nom=dossier …] [--sec 40]` : la mesure sur l'écran du vélo (par ADB), deux cyclistes, câble et ventilateur coupés ; il referme tout.
  Seulement quand Kiki vient de dire que le vélo est libre.
- Adresse : `?leger=1` (réglages de l'écran du vélo), `?diag=1` (mesures : `__diag`), `?s=600` (partir du mètre 600), `?faux_trainer=200`, `?faux_cable=1`, `?faux_ami=1`.

## Ce qu'il y a dedans
| Dossier | Rôle |
|---|---|
| `code/monde` | l'image, la route, les matières, le ciel, la lecture du décor |
| `code/cycliste` | le vélo sur la route, la caméra, le vestiaire, les matières du cycliste ; `second.js` : l'autre cycliste (le fantôme ou l'ami), le même code pour les deux |
| `code/course` | départ, tours, records, fantôme, séance, film de fin, rouler à deux, l'écran de course |
| `code/appareils` | le vélo (câble, Bluetooth, Tacx), la résistance et les 16 rapports, le ventilateur, le cœur, le rapport de sortie, les faux appareils |
| `code/ecrans` | menu, options, salon, signaler, plein écran, veille |
| `coureur` | le cycliste et son vélo, fabriqués par le code (squelette, gestes, habits, pièces) |
| `niveau` | le décor **tout fait** : formes et couleurs (`monde.gz`), six images, la route (`route.bin`) |
| `menu` | images et polices |
| `atelier` | refaire `niveau/` |
| `serveur` | la salle « rouler à deux » |

**Le décor n'est plus construit au chargement** : il est lu. Pour le changer : l'ancienne version qui le construisait est gardée dans la branche
`bulle-b-atelier` (le petit col : `riviere/tilleuls19/col20.js`) ; on y modifie le décor, on fabrique sa page, puis `python atelier/decor.py <cette page>`
réécrit `niveau/` (contrôlé le 22/12 : le même décor revient au point près). `atelier/decor.py` dit les commandes.

## À ne jamais casser
- **Les clés gardées sur l'appareil** et leur format : records et fantôme (`riviere_velo_velo-col_1660m_1p3y3en_…`), réglages (`riviere_…`), vestiaire, sorties, séance en
  attente (`pkm_rameur`, lue par Poké Fit). `1p3y3en` est l'empreinte du tracé : toucher à `route.bin` remet les records à zéro. Une donnée nouvelle = une clé nouvelle.
- **La résistance, les 16 rapports, la vitesse d'après les watts** (`jambes.js`) : validés par Kiki (« sensations très bien »). Rien n'y change sans
  `resistance.cjs` et `tacx.cjs` ; changer alors la date `RESISTANCE`.
- **Le câble du vélo** : un ordre toutes les 500 ms au plus vite, jamais de pente à 0 % pile en Bluetooth (le vélo l'ignore), ventilateur 1 km/h = 1,5 %, éteint en pause.
- **La fluidité se mesure avec DEUX cyclistes à l'écran.** L'écran du vélo : 1920 × 1080, 30 images par seconde ; ce qui coûte, ce sont les points peints et les dessins.
- Ses goûts : net, sobre, rien qui clignote, pas de décoration inutile, jamais d'objet grossier, bruitages sans musique ; une pente douce se dit par un dégradé,
  jamais par une tache ; ombres d'arbres douces ; pas d'ombre dessinée du cycliste. Montrer chaque changement d'image par une page avant / après à trait déplaçable,
  et un croquis avant un nouvel écran. **Mettre en ligne seulement avec son accord.**
- **Le fantôme** = un vrai cycliste sur la vraie route, tout en blanc, avec les habits du jeu (`tenueFantome`, Kiki, 22/12) : jamais transparent, jamais dans l'herbe. À la ligne il revient à ta hauteur en roulant.
- **L'herbe est réunie en plages**, étalée loin de la route, jamais en bande le long du goudron (Kiki, 22/12) : `plage` et `sorteDe` de `col20.js`, dans l'atelier.
- L'écran du vélo : demander « vélo libre ? » avant d'y ouvrir quoi que ce soit, tout refermer ensuite.

## Ce qui reste commun avec les autres jeux (dans `main`)
Le petit serveur (`riviere/cloudflare/functions/api` : le joueur, les séances, les signalements), la connexion (Cloudflare Access), la salle à deux (`bulle-salle`),
la publication (`.github/workflows/pathetico.yml`, adresse `/bulle-b/`) et le programme posé sur l'écran du vélo (`velo-ecran/`). L'histoire des appareils : `riviere/CAPTEUR.md`
et `riviere/VELO-PLAN.md` de `main`. Three.js r128 est lu sur internet (cdnjs, sinon jsdelivr).

**Mettre en ligne** : envoyer cette branche, puis `gh workflow run pathetico.yml --ref main` (~2 min). Une fois envoyée, elle part aussi en ligne dès qu'un autre jeu est publié : ne jamais l'envoyer sans l'accord de Kiki. En cas d'ennui, l'ancienne Bulle B est toujours dans la branche `bulle-b`.

La suite : `PLAN.md`.
