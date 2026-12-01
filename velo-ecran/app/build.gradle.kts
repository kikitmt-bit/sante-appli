// Pathetico sur l'écran du vélo DKN : l'appli d'essai (29/11). Elle parle au vélo par son port série (/dev/ttyS3, 38 400 bauds),
// comme l'appli du fabricant : voir riviere/CAPTEUR.md, « Jouer sur l'écran du vélo ». Fabriquée par GitHub (.github/workflows/velo-ecran.yml).
plugins {
    id("com.android.application")
}

android {
    namespace = "fr.kiki.pathetico.velo"
    compileSdk = 34
    ndkVersion = System.getenv("NDK_VERSION") ?: "26.3.11579264"

    defaultConfig {
        applicationId = "fr.kiki.pathetico.velo"
        minSdk = 21
        targetSdk = 28
        versionCode = (System.getenv("VERSION_CODE") ?: System.getenv("GITHUB_RUN_NUMBER") ?: "1").toInt()   // VERSION_CODE : fabriquer.sh (le PC)
        versionName = System.getenv("VERSION_NAME") ?: ("essai " + (System.getenv("GITHUB_RUN_NUMBER") ?: "local"))
        ndk { abiFilters += listOf("armeabi-v7a") }   // (v12) en 32 bits, comme iConsole+ : sa bibliothèque du câble se charge alors dans notre appli
    }
    // une clé fixe (dans le dépôt, sans valeur : c'est une appli d'essai) : chaque nouvelle version s'installe par-dessus l'ancienne
    signingConfigs {
        create("essai") {
            storeFile = file("essai.jks"); storePassword = "pathetico"; keyAlias = "essai"; keyPassword = "pathetico"
        }
    }
    buildTypes {
        getByName("debug") { signingConfig = signingConfigs.getByName("essai") }
    }
    // (29/11) deux versions de la même appli : l'essai, et le « faux Kinomap » qui porte le nom de l'appli Kinomap de l'écran : quand on
    // touche la tuile KINOMAP dans le menu Média d'iConsole+, iConsole+ lâche le câble du vélo et lance l'appli de ce nom (le vrai
    // Kinomap doit d'abord être désinstallé ; sa copie est sur le vélo, dans backups/apps)
    buildFeatures { resValues = true }
    flavorDimensions += "nom"
    productFlavors {
        create("essai") { dimension = "nom"; applicationId = "fr.kiki.pathetico.velo"; resValue("string", "nom_appli", "Pathetico vélo (essai)") }
        create("kino") { dimension = "nom"; applicationId = "com.kinomap.training.embedded"; resValue("string", "nom_appli", "Pathetico vélo (tuile Kinomap)") }
    }
    externalNativeBuild {
        ndkBuild { path = file("src/main/jni/Android.mk") }
    }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_1_8
        targetCompatibility = JavaVersion.VERSION_1_8
    }
}
