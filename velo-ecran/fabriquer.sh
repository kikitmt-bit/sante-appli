#!/bin/sh
# Fabrique l'appli d'essai du vélo sur le PC de Kiki (sans GitHub) : velo-ecran/app/build/outputs/apk/essai/debug/app-essai-debug.apk
# Puis, vélo branché (velo-ecran/ADB.md) : adb install -r <apk>. Demande le SDK et le NDK dans C:\Users\kikit\Android.
set -e
cd "$(dirname "$0")"
A=/c/Users/kikit/Android
# numéro de version qui grandit toujours (au-dessus des versions de GitHub) : 100 000 + minutes depuis le 1/12/2026
export VERSION_CODE=$((100000 + ($(date +%s) - 1796083200) / 60)) VERSION_NAME="PC $(date +%d/%m\ %Hh%M)"
export JAVA_HOME='C:\Users\kikit\Android\jdk17' NDK_VERSION=26.3.11579264
[ -f local.properties ] || echo "sdk.dir=C:/Users/kikit/Android/sdk" > local.properties
mkdir -p app/src/main/jniLibs/armeabi-v7a
"$A/sdk/ndk/$NDK_VERSION/toolchains/llvm/prebuilt/windows-x86_64/bin/armv7a-linux-androideabi21-clang.cmd" -O2 -Wall \
  -o app/src/main/jniLibs/armeabi-v7a/libobserve.so app/src/main/jni/observe.c
# (1/12, étape 2) le câble pour le jeu : l'arrêt du pédalage en ~1 s (cable.c), lancé par le lanceur de l'icône télé
"$A/sdk/ndk/$NDK_VERSION/toolchains/llvm/prebuilt/windows-x86_64/bin/armv7a-linux-androideabi21-clang.cmd" -O2 -Wall   -o app/src/main/jniLibs/armeabi-v7a/libcable.so app/src/main/jni/cable.c
"$A/gradle-8.9/bin/gradle.bat" --no-daemon -q :app:assembleEssaiDebug :cast:assembleDebug "$@"
ls -la app/build/outputs/apk/essai/debug/*.apk cast/build/outputs/apk/debug/*.apk   # cast = le lanceur de l'icône télé (com.boqun.aircast)
