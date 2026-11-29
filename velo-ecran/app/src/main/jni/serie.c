/* Le port série du vélo : l'ouvrir à la bonne vitesse (38 400 bauds, octets bruts), lire, écrire, fermer.
   Java ne sait pas régler la vitesse d'un port série : ces quelques lignes de C le font (termios). */
#include <jni.h>
#include <termios.h>
#include <fcntl.h>
#include <unistd.h>
#include <errno.h>
#include <sys/ioctl.h>
#include <poll.h>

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
    t.c_cflag &= ~CRTSCTS;      /* (v6) pas de contrôle de flux matériel : l'envoi n'attend plus un signal « vas-y » du vélo */
    t.c_iflag &= ~(IXON | IXOFF | IXANY);
    t.c_cc[VMIN] = 0;
    t.c_cc[VTIME] = 1;          /* une lecture rend la main au bout de 0,1 s, même sans rien reçu */
    if (tcsetattr(fd, TCSANOW, &t) != 0) { close(fd); return -1001; }
    tcflush(fd, TCIOFLUSH);
    tcflow(fd, TCOON);          /* (v6) relance l'envoi s'il était suspendu */
    int m = TIOCM_RTS | TIOCM_DTR;
    ioctl(fd, TIOCMBIS, &m);    /* (v6) signaux « prêt » levés */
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

/* (v6) combien d'octets attendent encore de partir sur le câble (TIOCOUTQ), ou -errno */
JNIEXPORT jint JNICALL Java_fr_kiki_pathetico_velo_Serie_enAttente(JNIEnv *e, jclass c, jint fd) {
    int n = 0;
    return ioctl(fd, TIOCOUTQ, &n) == 0 ? n : -errno;
}

/* (v6) les signaux du câble (TIOCMGET) : bits TIOCM_CTS, TIOCM_DSR, TIOCM_CAR, TIOCM_RTS, TIOCM_DTR ; ou -errno */
JNIEXPORT jint JNICALL Java_fr_kiki_pathetico_velo_Serie_signaux(JNIEnv *e, jclass c, jint fd) {
    int m = 0;
    return ioctl(fd, TIOCMGET, &m) == 0 ? m : -errno;
}

/* (v6) vide ce qui attend de partir, et relance l'envoi */
JNIEXPORT void JNICALL Java_fr_kiki_pathetico_velo_Serie_debloquer(JNIEnv *e, jclass c, jint fd) {
    tcflush(fd, TCOFLUSH);
    tcflow(fd, TCOON);
}

/* (v7) l'espion : ouvrir le port SANS toucher à ses réglages (ceux qu'iConsole+ a mis), pour écouter pendant qu'iConsole+ parle au vélo */
JNIEXPORT jint JNICALL Java_fr_kiki_pathetico_velo_Serie_ouvrirEspion(JNIEnv *e, jclass c, jstring chemin) {
    const char *p = (*e)->GetStringUTFChars(e, chemin, 0);
    int fd = open(p, O_RDWR | O_NOCTTY | O_NONBLOCK);
    (*e)->ReleaseStringUTFChars(e, chemin, p);
    return fd < 0 ? -errno : fd;
}

/* (v7) attendre des octets au plus « ms » millisecondes, puis les lire : rend le nombre lu, 0 si rien, ou -errno */
JNIEXPORT jint JNICALL Java_fr_kiki_pathetico_velo_Serie_lireAttente(JNIEnv *e, jclass c, jint fd, jbyteArray buf, jint ms) {
    struct pollfd q = { fd, POLLIN, 0 };
    int r = poll(&q, 1, ms);
    if (r < 0) return -errno;
    if (r == 0) return 0;
    jsize n = (*e)->GetArrayLength(e, buf);
    jbyte *b = (*e)->GetByteArrayElements(e, buf, 0);
    r = read(fd, b, n);
    (*e)->ReleaseByteArrayElements(e, buf, b, 0);
    if (r < 0) return errno == EAGAIN ? 0 : -errno;
    return r;
}

/* (v7) les réglages actuels du port : [c_cflag, c_iflag, c_oflag, c_lflag, vitesse en sortie, VMIN, VTIME], ou null */
JNIEXPORT jintArray JNICALL Java_fr_kiki_pathetico_velo_Serie_reglages(JNIEnv *e, jclass c, jint fd) {
    struct termios t;
    if (tcgetattr(fd, &t) != 0) return 0;
    jint v[7] = { (jint) t.c_cflag, (jint) t.c_iflag, (jint) t.c_oflag, (jint) t.c_lflag, (jint) cfgetospeed(&t), t.c_cc[VMIN], t.c_cc[VTIME] };
    jintArray a = (*e)->NewIntArray(e, 7);
    (*e)->SetIntArrayRegion(e, a, 0, 7, v);
    return a;
}
