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
        versionCode = (System.getenv("GITHUB_RUN_NUMBER") ?: "1").toInt()
        versionName = "essai " + (System.getenv("GITHUB_RUN_NUMBER") ?: "local")
        ndk { abiFilters += listOf("armeabi-v7a", "arm64-v8a") }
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
    externalNativeBuild {
        ndkBuild { path = file("src/main/jni/Android.mk") }
    }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_1_8
        targetCompatibility = JavaVersion.VERSION_1_8
    }
}
