package fr.kiki.pathetico.velo;

/** Le port série du vélo (la partie en C : jni/serie.c). */
final class Serie {
    static { System.loadLibrary("serie"); }
    static native int ouvrir(String chemin, int vitesse);
    static native int lire(int fd, byte[] tampon);
    static native int ecrire(int fd, byte[] octets);
    static native void fermer(int fd);
    static native int enAttente(int fd);
    static native int signaux(int fd);
    static native void debloquer(int fd);
    static native int ouvrirEspion(String chemin);
    static native int lireAttente(int fd, byte[] tampon, int ms);
    static native int[] reglages(int fd);
    private Serie() {}
}
