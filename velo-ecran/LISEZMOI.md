# Pathetico sur l'écran du vélo (essai)

Une petite appli Android pour l'écran du vélo DKN (iConsole+) : elle parle au vélo par son port série, comme l'appli du fabricant
(`/dev/ttyS3`, 38 400 bauds ; trames décrites dans `riviere/CAPTEUR.md`, « Jouer sur l'écran du vélo »). Version d'essai : la cadence,
les tours de pédale, le cœur, le niveau de résistance (− / +), et le journal de tout ce qui passe.

- **Depuis le 1/12 : fabriquée sur le PC (`fabriquer.sh`) et installée par Claude par ADB sur le Wi-Fi de la maison** (`ADB.md`).
  Le workflow GitHub (`.github/workflows/velo-ecran.yml`, qui la mettait en téléchargement) ne se lance plus qu'à la main.
- Java simple (pas d'AndroidX), une petite partie en C pour régler le port (`app/src/main/jni/serie.c`).
- Clé de signature d'essai dans le dépôt (`app/essai.jks`, mot de passe « pathetico ») : chaque version s'installe par-dessus l'ancienne.
- Fermer iConsole+ avant : un seul programme à la fois doit parler au vélo. L'appli lâche le port dès qu'elle quitte l'écran.
