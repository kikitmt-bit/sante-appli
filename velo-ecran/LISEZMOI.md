# Pathetico sur l'écran du vélo (essai)

Une petite appli Android pour l'écran du vélo DKN (iConsole+) : elle parle au vélo par son port série, comme l'appli du fabricant
(`/dev/ttyS3`, 38 400 bauds ; trames décrites dans `riviere/CAPTEUR.md`, « Jouer sur l'écran du vélo »). Version d'essai : la cadence,
les tours de pédale, le cœur, le niveau de résistance (− / +), et le journal de tout ce qui passe.

- Fabriquée par GitHub à chaque changement de ce dossier (`.github/workflows/velo-ecran.yml`), en téléchargement à
  https://github.com/kikitmt-bit/sante-appli/releases/download/velo-essai/pathetico-velo-essai.apk
- Java simple (pas d'AndroidX), une petite partie en C pour régler le port (`app/src/main/jni/serie.c`).
- Clé de signature d'essai dans le dépôt (`app/essai.jks`, mot de passe « pathetico ») : chaque version s'installe par-dessus l'ancienne.
- Fermer iConsole+ avant : un seul programme à la fois doit parler au vélo. L'appli lâche le port dès qu'elle quitte l'écran.
