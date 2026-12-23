/* Essai de vent.h sans le vrai ventilateur : un faux sur 127.0.0.1, qui perd des réponses et, comme le vrai,
   rejoue l'ancienne réponse (sans rien faire) quand un numéro de message revient. Se compile comme cable.c (fabriquer.sh), se lance
   sur l'écran du vélo par ADB : /data/local/tmp/vent_pertes. Ne touche ni au câble ni au ventilateur. */
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <unistd.h>
#include <signal.h>
#include <time.h>
#include <fcntl.h>
#include <sys/socket.h>
#include <netinet/in.h>
#include <arpa/inet.h>
static long maintenant(void) { struct timespec t; clock_gettime(CLOCK_MONOTONIC, &t); return t.tv_sec * 1000 + t.tv_nsec / 1000000; }
#define VENT_MARQUE "/data/local/tmp/vent_pertes-souffle"
#include "vent.h"
static int f, bonjours, ordres, perdre, avaler, sourd, marche, vitesse, ids[8], tour; static char vieux[8][32];
static void faux(void) {   /* 32 octets = bonjour ; plus long = un ordre */
    uint8_t b[513], r[160]; struct sockaddr_in a; socklen_t l = sizeof a; ssize_t n;
    while ((n = recvfrom(f, b, sizeof b - 1, MSG_DONTWAIT, (struct sockaddr *) &a, &l)) > 0) {
        memset(r, 0, sizeof r);
        if (n == 32) { bonjours++; sendto(f, r, 32, 0, (struct sockaddr *) &a, l); continue; }
        ordres++;
        uint8_t prec[16], c[16]; memcpy(prec, vent.iv, 16);
        for (int o = 32; o < n; o += 16) { memcpy(c, b + o, 16); aesInverse(b + o); for (int k = 0; k < 16; k++) b[o + k] ^= prec[k]; memcpy(prec, c, 16); }
        b[n] = 0; const char *j = (char *) b + 32, *v; int id = atoi(strstr(j, "\"id\":") + 5), k = 0; char dit[32] = "\"ok\"";
        while (k < 8 && ids[k] != id) k++;
        if (k < 8) strcpy(dit, vieux[k]);
        else {
            if (strstr(j, "set_power")) { if (strstr(j, "\"off\"")) { if (sourd > 0) sourd--; else marche = 0; } else if (avaler > 0) avaler--; else marche = 1; }
            else if (strstr(j, "get_prop")) strcpy(dit, marche ? "\"on\"" : "\"off\"");
            else if ((v = strstr(j, "level\",\"params\":["))) vitesse = atoi(v + 17);
            ids[tour % 8] = id; strcpy(vieux[tour++ % 8], dit);
        }
        if (perdre > 0) { perdre--; continue; }
        int m = snprintf((char *) r + 32, 100, "{\"result\":[%s],\"id\":%d}", dit, id), plein = 16 - m % 16; memset(r + 32 + m, plein, plein); m += plein;
        memcpy(prec, vent.iv, 16);
        for (int o = 32; o < 32 + m; o += 16) { for (int q = 0; q < 16; q++) r[o + q] ^= prec[q]; aesBloc(r + o); memcpy(prec, r + o, 16); }
        sendto(f, r, 32 + m, 0, (struct sockaddr *) &a, l);
    }
}
static void tourner(long ms) { long t = maintenant(); while (maintenant() - t < ms) { if (vent.cible > 0) vent.tJeu = maintenant(); ventPas(); faux(); if (vent.mot[0]) { printf("        « %s »\n", vent.mot); vent.mot[0] = 0; } usleep(5000); } }
static int verdict(const char *quoi, int ok) { printf("%s : %s (bonjours %d, ordres %d ; le ventilateur : %s, %d %%)\n", ok ? "ok   " : "RATÉ ", quoi, bonjours, ordres, marche ? "en marche" : "éteint", vitesse); bonjours = ordres = 0; return !ok; }
int main(void) {
    int rates = 0; struct sockaddr_in a; memset(&a, 0, sizeof a); a.sin_family = AF_INET; a.sin_addr.s_addr = htonl(INADDR_LOOPBACK);
    f = socket(AF_INET, SOCK_DGRAM, 0); socklen_t l = sizeof a; if (bind(f, (void *) &a, sizeof a) || getsockname(f, (void *) &a, &l)) return 2;
    aesPrepare(vent.token); vent.adresse = a; if (!ventPrise()) return 2;
    ventDemander(20); tourner(600); rates += verdict("sans perte", marche && vitesse == 20);
    perdre = 3; ventDemander(30); tourner(4500); rates += verdict("3 réponses perdues", vitesse == 30 && bonjours < 10);
    perdre = 12; ventDemander(40); tourner(13000); rates += verdict("12 réponses perdues", vitesse == 40 && bonjours < 10);
    perdre = 1; ventDemander(0); tourner(300); ventDemander(25); tourner(3500); rates += verdict("pause puis reprise aussitôt : rallumé", marche && vitesse == 25);
    ventDemander(0); tourner(4500); rates += verdict("éteint", !marche && !vent.allume && !ventActif());
    /* (21/12) la panne de Kiki : le thermostat vient d'utiliser nos prochains numéros, « allume » est avalé */
    for (int k = 0; k < 8; k++) { ids[k] = vent.id + 1 + k; strcpy(vieux[k], "189"); }
    ventDemander(15); tourner(9000); rates += verdict("numéros déjà pris par le thermostat", marche && vitesse == 15);
    ventDemander(0); tourner(1500); avaler = 2; ventDemander(35); tourner(4000); rates += verdict("il dit oui sans démarrer, deux fois", marche && vitesse == 35);
    for (int k = 1; k <= 60; k++) { ventDemander(k); tourner(120); } tourner(1000); rates += verdict("la vitesse monte sans arrêt", marche && vitesse == 60);
    vent.tJeu = maintenant() - 7000; ventPas(); tourner(1500); rates += verdict("plus de nouvelles du jeu : éteint", !marche);
    /* (23/12) il dit « ok » à l'arrêt sans s'arrêter, trois fois ; puis 45 réponses perdues ; puis l'arrêt forcé */
    tourner(4500); ventDemander(30); tourner(1500); sourd = 3; ventDemander(0); tourner(9000); rates += verdict("il dit oui sans s'arrêter, trois fois", !marche && !ventActif());
    ventDemander(30); tourner(1500); perdre = 45; sourd = 45; ventDemander(0); tourner(29000); perdre = sourd = 0; tourner(16000); rates += verdict("45 réponses perdues à l'arrêt", !marche && !ventActif());
    marche = 1; ventForcer(); tourner(6000); rates += verdict("arrêt forcé alors qu'on le croyait éteint", !marche && access(VENT_MARQUE, F_OK));
    marche = 1; ventForcer(); tourner(2000); rates += verdict("allumé par un autre : pas touché", marche);
    return rates;
}
