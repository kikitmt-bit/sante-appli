/* Le port série du vélo : l'ouvrir à la bonne vitesse (38 400 bauds, octets bruts), lire, écrire, fermer.
   Java ne sait pas régler la vitesse d'un port série : ces quelques lignes de C le font (termios). */
#include <jni.h>
#include <termios.h>
#include <fcntl.h>
#include <unistd.h>
#include <errno.h>

static speed_t vitesse(int v) {
    switch (v) { case 9600: return B9600; case 19200: return B19200; case 57600: return B57600; case 115200: return B115200; default: return B38400; }
}

/* rend le numéro du port ouvert, ou un nombre négatif : -errno (open), -1000 (lire les réglages), -1001 (les écrire) */
JNIEXPORT jint JNICALL Java_fr_kiki_pathetico_velo_Serie_ouvrir(JNIEnv *e, jclass c, jstring chemin, jint v) {
    const char *p = (*e)->GetStringUTFChars(e, chemin, 0);
    int fd = open(p, O_RDWR | O_NOCTTY);
    (*e)->ReleaseStringUTFChars(e, chemin, p);
    if (fd < 0) return -errno;
    struct termios t;
    if (tcgetattr(fd, &t) != 0) { close(fd); return -1000; }
    cfmakeraw(&t);
    cfsetispeed(&t, vitesse(v));
    cfsetospeed(&t, vitesse(v));
    t.c_cflag |= (CLOCAL | CREAD);
    t.c_cc[VMIN] = 0;
    t.c_cc[VTIME] = 1;          /* une lecture rend la main au bout de 0,1 s, même sans rien reçu */
    if (tcsetattr(fd, TCSANOW, &t) != 0) { close(fd); return -1001; }
    tcflush(fd, TCIOFLUSH);
    return fd;
}

JNIEXPORT jint JNICALL Java_fr_kiki_pathetico_velo_Serie_lire(JNIEnv *e, jclass c, jint fd, jbyteArray buf) {
    jsize n = (*e)->GetArrayLength(e, buf);
    jbyte *b = (*e)->GetByteArrayElements(e, buf, 0);
    int r = read(fd, b, n);
    (*e)->ReleaseByteArrayElements(e, buf, b, 0);
    return r < 0 ? -errno : r;
}

JNIEXPORT jint JNICALL Java_fr_kiki_pathetico_velo_Serie_ecrire(JNIEnv *e, jclass c, jint fd, jbyteArray buf) {
    jsize n = (*e)->GetArrayLength(e, buf);
    jbyte *b = (*e)->GetByteArrayElements(e, buf, 0);
    int r = write(fd, b, n);
    (*e)->ReleaseByteArrayElements(e, buf, b, JNI_ABORT);
    return r < 0 ? -errno : r;
}

JNIEXPORT void JNICALL Java_fr_kiki_pathetico_velo_Serie_fermer(JNIEnv *e, jclass c, jint fd) {
    if (fd >= 0) close(fd);
}
