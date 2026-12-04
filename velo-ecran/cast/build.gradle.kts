import java.time.Duration
import java.time.Instant

// Le lanceur de la « télé » de la page FTMS d'iConsole+ (29/11, idée de Kiki) : l'icône télé lance l'appli qui s'appelle
// com.boqun.aircast (BQ Cast screen), sans rien vérifier d'autre, et le FTMS reste allumé. Cette mini-appli porte ce nom (l'autre doit
// d'abord être désinstallée) et propose un petit menu : l'écran du PC (Moonlight) ou Pathetico dans Chrome.
plugins {
    id("com.android.application")
}

android {
    namespace = "fr.kiki.pathetico.lanceur"
    compileSdk = 34

    defaultConfig {
        applicationId = "com.boqun.aircast"
        minSdk = 21
        targetSdk = 34   // (1/12) à 28, Google Play Protect bloque l'installation sur l'écran du vélo (« conçue pour une version plus ancienne d'Android »)
        versionCode = System.getenv("VERSION_CODE")?.toInt()
            ?: (100_000 + Duration.between(
                Instant.parse("2026-12-01T00:00:00Z"), Instant.now()
            ).toMinutes().toInt()).coerceAtLeast(100_000)
        versionName = "lanceur " + (System.getenv("VERSION_NAME") ?: System.getenv("GITHUB_RUN_NUMBER") ?: "local")
    }
    signingConfigs {
        create("essai") {
            storeFile = file("../app/essai.jks"); storePassword = "pathetico"; keyAlias = "essai"; keyPassword = "pathetico"
        }
    }
    buildTypes {
        getByName("debug") { signingConfig = signingConfigs.getByName("essai") }
    }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_1_8
        targetCompatibility = JavaVersion.VERSION_1_8
    }
}

dependencies {
    implementation("androidx.browser:browser:1.8.0")
}
