/* (19/12, Kiki : « la sensation la plus réaliste possible au niveau du vent ») le ventilateur Xiaomi (zhimi.fan.v3), commandé en direct par le
   Wi-Fi (protocole miIO, d'après python-miio), sans Jeedom. Inclus par cable.c : le jeu dit la force du vent (POST /vent/0 à 100).
   Adresse et token : /data/local/tmp/ventilateur (« adresse token », posé par ADB, jamais dans ce dépôt public) ; sans ce fichier, rien.
   Rien ne bloque : ventPas() est appelé à chaque tour de la boucle du serveur, qui donne d'abord les tours de pédale au jeu.
   Sécurité : sans nouvelles du jeu pendant 6 s, il s'éteint ; un ventilateur que le jeu n'a pas allumé n'est jamais touché.
   (21/12, Kiki : « des fois il ne se lance pas ») Le ventilateur retient ses dernières réponses par NUMÉRO de message : un ordre qui porte un
   numéro déjà vu reçoit l'ancienne réponse et n'est pas exécuté. Le thermostat du PC (toutes les 30 s) tirait les siens dans la même plage que
   nous (heure % 9000) : « allume » était parfois avalé, et on le croyait allumé. D'où : nos numéros au-dessus du million, chaque réponse lue
   (son numéro, « ok »), et l'allumage vérifié en lui demandant s'il tourne.
   (23/12, Kiki : revenu au Menu perso, il soufflait encore) L'arrêt se contentait de « ok », et abandonnait après 28 s sans réponse. Maintenant
   l'arrêt aussi est vérifié (« off » lu deux fois, à 3 s d'écart), redemandé pendant 15 min s'il le faut ; et tant que le jeu a soufflé
   (VENT_MARQUE, un fichier : il survit à un redémarrage), le retour au Menu perso (POST /vent/arret) et le démarrage du programme forcent l'arrêt. */
#include <stdint.h>
#define VENT_FICHIER "/data/local/tmp/ventilateur"
#ifndef VENT_MARQUE
#define VENT_MARQUE "/data/local/tmp/ventilateur-souffle"   /* présent = le jeu l'a allumé, l'arrêt forcé n'a pas encore eu lieu */
#endif

/* ----- MD5 et AES-128-CBC ----- */
static void md5(const uint8_t *m, size_t n, uint8_t out[16]) {   /* n <= 440 */
    static const uint8_t dec[16] = {7, 12, 17, 22, 5, 9, 14, 20, 4, 11, 16, 23, 6, 10, 15, 21};
    static const uint32_t K[64] = {
        0xd76aa478, 0xe8c7b756, 0x242070db, 0xc1bdceee, 0xf57c0faf, 0x4787c62a, 0xa8304613, 0xfd469501, 0x698098d8, 0x8b44f7af, 0xffff5bb1, 0x895cd7be, 0x6b901122, 0xfd987193, 0xa679438e, 0x49b40821,
        0xf61e2562, 0xc040b340, 0x265e5a51, 0xe9b6c7aa, 0xd62f105d, 0x02441453, 0xd8a1e681, 0xe7d3fbc8, 0x21e1cde6, 0xc33707d6, 0xf4d50d87, 0x455a14ed, 0xa9e3e905, 0xfcefa3f8, 0x676f02d9, 0x8d2a4c8a,
        0xfffa3942, 0x8771f681, 0x6d9d6122, 0xfde5380c, 0xa4beea44, 0x4bdecfa9, 0xf6bb4b60, 0xbebfbc70, 0x289b7ec6, 0xeaa127fa, 0xd4ef3085, 0x04881d05, 0xd9d4d039, 0xe6db99e5, 0x1fa27cf8, 0xc4ac5665,
        0xf4292244, 0x432aff97, 0xab9423a7, 0xfc93a039, 0x655b59c3, 0x8f0ccc92, 0xffeff47d, 0x85845dd1, 0x6fa87e4f, 0xfe2ce6e0, 0xa3014314, 0x4e0811a1, 0xf7537e82, 0xbd3af235, 0x2ad7d2bb, 0xeb86d391};
    uint32_t h[4] = {0x67452301, 0xefcdab89, 0x98badcfe, 0x10325476};
    uint8_t b[512]; size_t l = (n + 8) / 64 * 64 + 64;
    memset(b, 0, l); memcpy(b, m, n); b[n] = 0x80;
    uint64_t bits = (uint64_t) n * 8; memcpy(b + l - 8, &bits, 8);   /* ARM petit-boutiste, comme MD5 */
    for (size_t o = 0; o < l; o += 64) {
        uint32_t w[16], a = h[0], c1 = h[1], c = h[2], d = h[3]; memcpy(w, b + o, 64);
        for (int i = 0; i < 64; i++) {
            uint32_t f; int g;
            if (i < 16) { f = (c1 & c) | (~c1 & d); g = i; }
            else if (i < 32) { f = (d & c1) | (~d & c); g = (5 * i + 1) & 15; }
            else if (i < 48) { f = c1 ^ c ^ d; g = (3 * i + 5) & 15; }
            else { f = c ^ (c1 | ~d); g = (7 * i) & 15; }
            f += a + K[i] + w[g]; a = d; d = c; c = c1;
            int r = dec[i / 16 * 4 + i % 4]; c1 += f << r | f >> (32 - r);
        }
        h[0] += a; h[1] += c1; h[2] += c; h[3] += d;
    }
    memcpy(out, h, 16);
}
static uint8_t aesS[256], aesI[256], aesCle[176];
static uint8_t fois2(uint8_t x) { return x << 1 ^ (x >> 7) * 0x1b; }
static void aesPrepare(const uint8_t cle[16]) {
    uint8_t p = 1, q = 1;   /* la table S, calculée : p parcourt le corps, q est son inverse */
    do {
        p ^= fois2(p);
        q ^= q << 1; q ^= q << 2; q ^= q << 4; if (q & 0x80) q ^= 0x09;
#define TOURNE(x, n) ((uint8_t) ((x) << (n) | (x) >> (8 - (n))))
        aesS[p] = q ^ TOURNE(q, 1) ^ TOURNE(q, 2) ^ TOURNE(q, 3) ^ TOURNE(q, 4) ^ 0x63;
    } while (p != 1);
    aesS[0] = 0x63;
    for (int i = 0; i < 256; i++) aesI[aesS[i]] = i;
    memcpy(aesCle, cle, 16); uint8_t rc = 1;
    for (int i = 16; i < 176; i += 4) {
        uint8_t t[4]; memcpy(t, aesCle + i - 4, 4);
        if (i % 16 == 0) { uint8_t t0 = t[0]; t[0] = aesS[t[1]] ^ rc; t[1] = aesS[t[2]]; t[2] = aesS[t[3]]; t[3] = aesS[t0]; rc = fois2(rc); }
        for (int k = 0; k < 4; k++) aesCle[i + k] = aesCle[i + k - 16] ^ t[k];
    }
}
static void aesBloc(uint8_t s[16]) {
    for (int k = 0; k < 16; k++) s[k] ^= aesCle[k];
    for (int tour = 1; tour <= 10; tour++) {
        uint8_t t[16];
        for (int k = 0; k < 16; k++) t[k] = aesS[s[(k + 4 * (k % 4)) % 16]];   /* substitution et décalage des rangées */
        if (tour < 10) for (int c = 0; c < 16; c += 4) {
            uint8_t *x = t + c, tout = x[0] ^ x[1] ^ x[2] ^ x[3], x0 = x[0];
            for (int k = 0; k < 4; k++) x[k] ^= tout ^ fois2(x[k] ^ (k < 3 ? x[k + 1] : x0));
        }
        for (int k = 0; k < 16; k++) s[k] = t[k] ^ aesCle[tour * 16 + k];
    }
}
static void aesInverse(uint8_t s[16]) {
    for (int k = 0; k < 16; k++) s[k] ^= aesCle[160 + k];
    for (int tour = 9; tour >= 0; tour--) {
        uint8_t t[16];
        for (int k = 0; k < 16; k++) t[(k + 4 * (k % 4)) % 16] = aesI[s[k]];
        for (int k = 0; k < 16; k++) s[k] = t[k] ^ aesCle[tour * 16 + k];
        if (tour) for (int c = 0; c < 16; c += 4) {   /* l'inverse du mélange = un petit pré-mélange, puis le mélange ordinaire */
            uint8_t *x = s + c, u = fois2(fois2(x[0] ^ x[2])), v = fois2(fois2(x[1] ^ x[3]));
            x[0] ^= u; x[2] ^= u; x[1] ^= v; x[3] ^= v;
            uint8_t tout = x[0] ^ x[1] ^ x[2] ^ x[3], x0 = x[0];
            for (int k = 0; k < 4; k++) x[k] ^= tout ^ fois2(x[k] ^ (k < 3 ? x[k + 1] : x0));
        }
    }
}

/* ----- le ventilateur ----- */
static struct {
    int fd, cible, vitesse, allume, eteindre, muet, id, depuis; uint8_t token[16], iv[16], appareil[4]; struct sockaddr_in adresse;
    uint32_t heure; long tHeure, tJeu, tEnvoi, tDebut; int attend, rates, saluer, forcer, force; long tFin, tAttendre, tForcer;   /* attend = un ordre parti, pas encore confirmé (depuis : son premier numéro) */
    char mot[96];   /* une nouvelle pour le rapport de séance (cable.c l'envoie au jeu) */
} vent = {.fd = -1};   /* allume : 1 = il a dit oui, 2 = vérifié, il tourne */

static int ventPrise(void) {   /* une prise neuve : après une coupure du Wi-Fi, l'ancienne peut rester sourde */
    int fd = socket(AF_INET, SOCK_DGRAM | SOCK_NONBLOCK, 0); if (fd < 0) return 0;
    if (connect(fd, (struct sockaddr *) &vent.adresse, sizeof vent.adresse) < 0) { close(fd); return 0; }
    if (vent.fd >= 0) close(vent.fd);
    vent.fd = fd; return 1;
}

static int ventOuvrir(void) {   /* 1 = prêt */
    if (vent.fd >= 0) return 1;
    FILE *f = fopen(VENT_FICHIER, "r"); if (!f) return 0;
    char ip[32], hexa[40]; int ok = fscanf(f, "%31s %39s", ip, hexa) == 2 && strlen(hexa) == 32; fclose(f);
    if (!ok) return 0;
    for (int i = 0; i < 16; i++) { unsigned x; if (sscanf(hexa + 2 * i, "%2x", &x) != 1) return 0; vent.token[i] = x; }
    uint8_t cle[16], t[32]; md5(vent.token, 16, cle);
    memcpy(t, cle, 16); memcpy(t + 16, vent.token, 16); md5(t, 32, vent.iv); aesPrepare(cle);
    vent.adresse.sin_family = AF_INET; vent.adresse.sin_port = htons(54321);
    if (inet_pton(AF_INET, ip, &vent.adresse.sin_addr) != 1) return 0;
    vent.id = 1000000 + time(NULL) % 1000000 * 1000 + maintenant() % 500;   /* loin des numéros du thermostat, et jamais les mêmes après un redémarrage */
    return ventPrise();
}
static void ventEnvoyer(const char *methode, const char *param) {
    uint8_t p[256]; memset(p, 0, sizeof p); memcpy(p, "\x21\x31", 2);
    int n = snprintf((char *) p + 32, 180, "{\"id\":%d,\"method\":\"%s\",\"params\":[%s]}", ++vent.id, methode, param) + 1;   /* + le zéro final */
    int plein = 16 - n % 16; memset(p + 32 + n, plein, plein); n += plein;
    uint8_t prec[16]; memcpy(prec, vent.iv, 16);
    for (int o = 32; o < 32 + n; o += 16) { for (int k = 0; k < 16; k++) p[o + k] ^= prec[k]; aesBloc(p + o); memcpy(prec, p + o, 16); }
    p[3] = 32 + n; memcpy(p + 8, vent.appareil, 4);
    uint32_t h = htonl(vent.heure + (maintenant() - vent.tHeure) / 1000 + 1); memcpy(p + 12, &h, 4);
    uint8_t s[300], somme[16]; memcpy(s, p, 16); memcpy(s + 16, vent.token, 16); memcpy(s + 32, p + 32, n); md5(s, 32 + n, somme);
    memcpy(p + 16, somme, 16);
    send(vent.fd, p, 32 + n, 0);
}
/* la réponse à l'ordre en cours : 0 = une autre, illisible ou un refus ; 1 = « ok » ; 2 = il dit qu'il tourne ; 3 = qu'il est arrêté */
static int ventLire(uint8_t *r, int n) {
    uint8_t prec[16], c[16]; memcpy(prec, vent.iv, 16);
    for (int o = 32; o + 16 <= n; o += 16) { memcpy(c, r + o, 16); aesInverse(r + o); for (int k = 0; k < 16; k++) r[o + k] ^= prec[k]; memcpy(prec, c, 16); }
    r[n] = 0; const char *j = (const char *) r + 32, *i = strstr(j, "\"id\":");
    int id = i ? atoi(i + 5) : 0; if (id < vent.depuis || id > vent.id) return 0;
    if (strstr(j, "\"on\"")) return 2;
    if (strstr(j, "\"off\"")) return 3;
    return strstr(j, "\"ok\"") || vent.attend == 3 || vent.attend == 4;   /* le silence du bip n'est pas indispensable ; 4 = « off » */
}
static void ventEteindre(void) { vent.cible = 0; vent.eteindre = 2; vent.attend = vent.rates = 0; vent.tFin = maintenant(); vent.tAttendre = 0; }
/* arrêt forcé, quoi que le programme croie ; un ventilateur que le jeu n'a pas allumé depuis le dernier arrêt forcé n'est pas touché */
static void ventForcer(void) { if (access(VENT_MARQUE, F_OK) == 0) { vent.forcer = 1; vent.tForcer = 0; } }
static int ventActif(void) { return vent.cible > 0 || vent.eteindre > 0; }
/* le jeu demande : 0 = plus de vent (éteint), 1 à 100 */
static int ventDemander(int pct) {
    if (!ventOuvrir()) return 0;
    if (pct > 0) {
        vent.eteindre = vent.forcer = vent.force = 0; vent.tJeu = maintenant();
        if (!vent.cible) { vent.tDebut = vent.tJeu; vent.rates = 0; int m = open(VENT_MARQUE, O_CREAT | O_WRONLY, 0600); if (m >= 0) close(m); }
    } else if (vent.cible > 0) ventEteindre();
    if (pct != vent.cible) vent.attend = 0;
    vent.cible = pct; return 1;
}
static void ventPas(void) {
    long ici = maintenant();
    if (vent.forcer && ici >= vent.tForcer) {   /* au démarrage de l'écran, le Wi-Fi n'est pas encore là : on réessaie */
        vent.tForcer = ici + 5000;
        if (ventOuvrir()) { ventEteindre(); vent.forcer = 0; vent.force = 1; }
    }
    if (vent.fd < 0) return;
    uint8_t r[513]; ssize_t n;
    static int doutes;   /* (19/12) saluer : un seul bonjour après 3 réponses perdues ; avant, il saluait sans fin et l'ordre ne repartait plus */
    if (vent.cible > 0 && ici - vent.tJeu > 6000) ventDemander(0);
    while ((n = recv(vent.fd, r, sizeof r - 1, 0)) >= 32) {
        if (n == 32) { memcpy(vent.appareil, r + 8, 4); memcpy(&vent.heure, r + 12, 4); vent.heure = ntohl(vent.heure); vent.tHeure = ici; vent.tEnvoi = 0; vent.saluer = 0; }
        else {
            int dit = ventLire(r, n); if (!dit || !vent.attend) continue;
            vent.rates = 0;
            if (vent.attend == 3) vent.muet = 1; else if (vent.attend == 1) vent.allume = 1; else if (vent.attend >= 100) vent.vitesse = vent.attend - 100;
            else if (vent.attend == 4) {   /* pas en route : on rallume 0,7 s plus tard, six fois au plus */
                if (dit == 2 || ++doutes > 5) { vent.allume = 2; snprintf(vent.mot, sizeof vent.mot, "ventilateur en route en %.1f s%s", (ici - vent.tDebut) / 1000.0, doutes ? " (il a fallu insister)" : ""); doutes = 0; }
                else { vent.allume = vent.attend = 0; vent.tEnvoi = ici; continue; } }
            else if (vent.attend == 2) { vent.attend = 5; vent.tEnvoi = 0; vent.depuis = vent.id + 1; continue; }   /* il dit oui : l'est-il vraiment ? */
            else if (vent.attend == 5) {
                if (dit == 1) continue;
                if (dit == 2) vent.tAttendre = ici + 700;   /* il tourne encore : on redemande */
                else if (--vent.eteindre > 0) vent.tAttendre = ici + 3000;
                else {
                    vent.allume = vent.vitesse = vent.muet = 0;
                    snprintf(vent.mot, sizeof vent.mot, "ventilateur arrêté, vérifié en %.1f s", (ici - vent.tFin) / 1000.0);
                    if (vent.force) { unlink(VENT_MARQUE); vent.force = 0; }
                }
            }
            vent.tEnvoi = 0;
            vent.attend = 0;
        }
    }
    if (!ventActif() || (vent.cible > 0 && vent.allume == 2 && vent.vitesse == vent.cible)) return;
    if (vent.tEnvoi && ici - vent.tEnvoi < (!vent.cible && vent.rates > 40 ? 5000 : 700)) return;   /* une demande à la fois, redite si elle se perd */
    if (!vent.cible && ici < vent.tAttendre) return;
    if (vent.tEnvoi && ++vent.rates % 3 == 0) vent.saluer = 1;
    if (vent.tEnvoi && vent.rates && vent.rates % 9 == 0) { ventPrise(); snprintf(vent.mot, sizeof vent.mot, "ventilateur : %d demandes sans réponse", vent.rates); }
    if (!vent.cible && ici - vent.tFin > 900000) { vent.rates = vent.eteindre = vent.force = 0; return; }   /* 15 min : débranché ; le prochain retour au Menu perso réessaiera */
    vent.tEnvoi = ici; if (!vent.attend) vent.depuis = vent.id + 1;
    if (!vent.tHeure || ici - vent.tHeure > 60000 || vent.saluer) {   /* se présenter : il donne son numéro et son heure */
        uint8_t b[32]; memset(b, 0xff, 32); memcpy(b, "\x21\x31\x00\x20", 4); send(vent.fd, b, 32, 0); return;
    }
    if (!vent.cible && vent.attend == 5) ventEnvoyer("get_prop", "\"power\"");
    else if (!vent.cible) { vent.allume = vent.vitesse = 0; vent.attend = 2;   /* dès le premier ordre : une reprise aussitôt le rallume vraiment */
        ventEnvoyer("set_power", "\"off\""); }
    else if (!vent.muet) { vent.attend = 3; ventEnvoyer("set_buzzer", "\"off\""); }   /* (19/12, Kiki : « absolument horrible ») il bipe à chaque réglage : muet d'abord, à chaque course */
    else if (!vent.allume) { vent.attend = 1; ventEnvoyer("set_power", "\"on\""); }
    else if (vent.allume == 1) { vent.attend = 4; ventEnvoyer("get_prop", "\"power\""); }
    else { char v[8]; snprintf(v, sizeof v, "%d", vent.cible); vent.attend = 100 + vent.cible; ventEnvoyer("set_speed_level", v); }
}
/* le programme s'en va : éteindre, sans attendre de réponse */
static void ventFin(void) {
    if (vent.fd < 0 || !vent.tHeure || !(ventActif() || vent.allume)) return;
    for (int i = 0; i < 3; i++) { ventEnvoyer("set_power", "\"off\""); usleep(150000); }
}
