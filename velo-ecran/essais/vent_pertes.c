/* Essai de vent.h sans le vrai ventilateur : un faux sur 127.0.0.1, qui perd des réponses. Se compile comme cable.c (fabriquer.sh), se lance
   sur l'écran du vélo par ADB : /data/local/tmp/vent_pertes. Ne touche ni au câble ni au ventilateur. */
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <unistd.h>
#include <signal.h>
#include <time.h>
#include <sys/socket.h>
#include <netinet/in.h>
#include <arpa/inet.h>
static long maintenant(void) { struct timespec t; clock_gettime(CLOCK_MONOTONIC, &t); return t.tv_sec * 1000 + t.tv_nsec / 1000000; }
#include "vent.h"
static int f, bonjours, ordres, perdre;
static void faux(void) {   /* 32 octets = bonjour ; plus long = un ordre */
    uint8_t b[512], r[48]; struct sockaddr_in a; socklen_t l = sizeof a; ssize_t n;
    while ((n = recvfrom(f, b, sizeof b, MSG_DONTWAIT, (struct sockaddr *) &a, &l)) > 0) {
        memset(r, 0, sizeof r); if (n == 32) bonjours++; else ordres++;
        if (n > 32 && perdre > 0) { perdre--; continue; }
        sendto(f, r, n == 32 ? 32 : 48, 0, (struct sockaddr *) &a, l);
    }
}
static void tourner(long ms) { long t = maintenant(); while (maintenant() - t < ms) { if (vent.cible > 0) vent.tJeu = maintenant(); ventPas(); faux(); usleep(5000); } }
static int verdict(const char *quoi, int ok) { printf("%s : %s (bonjours %d, ordres %d, allumé %d, vitesse %d)\n", ok ? "ok   " : "RATÉ ", quoi, bonjours, ordres, vent.allume, vent.vitesse); bonjours = ordres = 0; return !ok; }
int main(void) {
    int rates = 0; struct sockaddr_in a; memset(&a, 0, sizeof a); a.sin_family = AF_INET; a.sin_addr.s_addr = htonl(INADDR_LOOPBACK);
    f = socket(AF_INET, SOCK_DGRAM, 0); socklen_t l = sizeof a; if (bind(f, (void *) &a, sizeof a) || getsockname(f, (void *) &a, &l)) return 2;
    aesPrepare(vent.token); vent.fd = socket(AF_INET, SOCK_DGRAM | SOCK_NONBLOCK, 0); if (connect(vent.fd, (void *) &a, sizeof a)) return 2;
    ventDemander(20); tourner(600); rates += verdict("sans perte", vent.vitesse == 20);
    perdre = 3; ventDemander(30); tourner(4500); rates += verdict("3 réponses perdues", vent.vitesse == 30 && bonjours < 10);
    perdre = 7; ventDemander(40); tourner(8500); rates += verdict("7 réponses perdues", vent.vitesse == 40 && bonjours < 10);
    perdre = 1; ventDemander(0); tourner(300); ventDemander(25); tourner(2500); rates += verdict("pause puis reprise aussitôt : rallumé", vent.vitesse == 25 && vent.allume && ordres >= 3);
    ventDemander(0); tourner(1500); rates += verdict("éteint", !vent.allume && !ventActif());
    return rates;
}
