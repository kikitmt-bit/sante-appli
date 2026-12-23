/* (1/12, étape 2 du plan du vélo) « cable » : l'arrêt du pédalage en ~1 s, lu sur le câble du vélo, donné au jeu.
   Le Bluetooth du vélo répète sa dernière cadence 6-7 s quand on s'arrête ; dans la trame D1 du câble, le compteur de tours de pédale,
   lui, se fige au dernier tour (riviere/VELO-PLAN.md, « le système hybride »). Ce programme, lancé avec les droits d'administrateur
   par le lanceur de l'icône télé, regarde (ptrace, comme « observe ») ce qu'iConsole+ LIT sur le câble, sans rien lui prendre ni
   rien écrire, et sert chaque trame au jeu sur http://127.0.0.1:8781/flux (Server-Sent Events : Chrome sait les lire sans rien
   d'autre ; il demande une fois la permission « applis et services sur cet appareil »).
   Un seul à la fois : la porte 8781 déjà prise = un autre tourne, on s'en va. Il ne garde accroché que le fil d'iConsole+ qui lit
   le câble (les autres sont décrochés après 5 s : iConsole+ n'est pas ralenti), et se raccroche si ce fil disparaît ou si
   iConsole+ redémarre. Journal court : /data/local/tmp/cable.txt.
   Messages (une ligne JSON par événement) : {"k":"d1","s":secondes,"tours":n,"cad":tr/min,"coeur":bpm}, {"k":"d2","niv":n} (niveau
   en cours), {"k":"d8","niv":n} (niveau voulu), {"k":"e8","b":1|2} (bouton + / −), {"k":"etat","msg":"…"}. */
#define _GNU_SOURCE
#include <termios.h>
#include <stdio.h>
#include <stdlib.h>
#include <stdarg.h>
#include <sys/stat.h>
#include <string.h>
#include <unistd.h>
#include <fcntl.h>
#include <errno.h>
#include <signal.h>
#include <dirent.h>
#include <time.h>
#include <poll.h>
#include <sys/ptrace.h>
#include <sys/wait.h>
#include <sys/types.h>
#include <sys/socket.h>
#include <netinet/in.h>
#include <arpa/inet.h>

struct regs_arm { unsigned long uregs[18]; };
#ifndef PTRACE_GETREGS
#define PTRACE_GETREGS 12
#endif
#ifndef PTRACE_SEIZE
#define PTRACE_SEIZE 0x4206
#endif
#ifndef PTRACE_INTERRUPT
#define PTRACE_INTERRUPT 0x4207
#endif
#ifndef PTRACE_EVENT_STOP
#define PTRACE_EVENT_STOP 128
#endif
#define PORTE 8781
#define PAQUET "com.iconsole.tft"

static FILE *jr;
static void journal(const char *f, ...) __attribute__((format(printf, 1, 2)));
static long tdep;
static long maintenant(void) { struct timespec t; clock_gettime(CLOCK_MONOTONIC, &t); return t.tv_sec * 1000 + t.tv_nsec / 1000000; }
static void journal(const char *f, ...) {
    if (!jr) return;
    static int lignes = 0;
    if (++lignes > 3000) return;            /* jamais un journal sans fin */
    char h[32]; time_t x = time(NULL); strftime(h, sizeof h, "%d/%m %H:%M:%S", localtime(&x));
    fprintf(jr, "%s  ", h);
    va_list a; va_start(a, f); vfprintf(jr, f, a); va_end(a);
    fputc('\n', jr); fflush(jr);
}

/* ---------- le petit serveur (un processus à part ; il reçoit les lignes par un tuyau) ---------- */
/* La séance rapide iConsole+ configure déjà ttyS1. Une écriture ne doit ni reconfigurer ni lire le port. */
static int commandeVelo(unsigned char commande, int niveau) {
    unsigned char trame[] = {0xf0, commande, 1, (unsigned char)niveau, (unsigned char)(0xf0 + commande + 1 + niveau)};
    int fd = open("/dev/ttyS1", O_WRONLY | O_NOCTTY | O_NONBLOCK);
    if (fd < 0) return 0;
    ssize_t n;
    do { n = write(fd, trame, sizeof trame); } while (n < 0 && errno == EINTR);
    close(fd);
    return n == (ssize_t)sizeof trame;
}

#include "vent.h"

#define MAXC 8
static void serveur(int ecoute, int tuyau) {
    int cl[MAXC]; for (int i = 0; i < MAXC; i++) cl[i] = -1;
    char dernier_etat[512] = "", lu[4096]; int nlu = 0;
    long dernier_envoi = maintenant(), dernier_ordre = 0;
    long derniere_d1 = 0, demande_seance = 0, tentative = 0;
    int seance_propre = 0;
    signal(SIGPIPE, SIG_IGN);
    ventForcer();   /* arrêté en plein vent la dernière fois : on l'éteint */
    for (;;) {
        struct pollfd p[3 + MAXC]; int n = 0;
        p[n].fd = ecoute; p[n++].events = POLLIN;
        p[n].fd = tuyau; p[n++].events = POLLIN;
        for (int i = 0; i < MAXC; i++) if (cl[i] >= 0) { p[n].fd = cl[i]; p[n++].events = POLLIN; }
        int nc = n; if (vent.fd >= 0) { p[n].fd = vent.fd; p[n++].events = POLLIN; }   /* les réponses du ventilateur */
        poll(p, n, ventActif() ? 200 : 1000);
        ventPas();
        if (vent.mot[0]) {   /* une nouvelle du ventilateur : elle finit dans le rapport de séance */
            char m[160]; int lm = snprintf(m, sizeof m, "data: {\"k\":\"etat\",\"msg\":\"%s\"}\n\n", vent.mot); vent.mot[0] = 0;
            for (int i = 0; i < MAXC; i++) if (cl[i] >= 0) send(cl[i], m, lm, MSG_NOSIGNAL | MSG_DONTWAIT);
        }
        if (dernier_ordre && maintenant() - dernier_ordre > 4500 && commandeVelo(0xb1, 1)) dernier_ordre = 0;
        if (seance_propre && maintenant() - demande_seance > 6000 && commandeVelo(0xb0, 0)) seance_propre = 0;
        if (p[1].revents & (POLLHUP | POLLERR)) { if (dernier_ordre) commandeVelo(0xb1, 1); if (seance_propre) commandeVelo(0xb0, 0); ventFin(); _exit(0); }   /* le programme principal est parti : on part aussi */
        /* une ligne du programme principal → à tous les abonnés */
        if (p[1].revents & POLLIN) {
            ssize_t r = read(tuyau, lu + nlu, sizeof lu - 1 - nlu);
            if (r <= 0) { if (dernier_ordre) commandeVelo(0xb1, 1); if (seance_propre) commandeVelo(0xb0, 0); ventFin(); _exit(0); }
            nlu += r;
            char *deb = lu, *fin;
            while ((fin = memchr(deb, '\n', lu + nlu - deb))) {
                *fin = 0;
                if (strstr(deb, "\"k\":\"d1\"")) derniere_d1 = maintenant();
                if (strstr(deb, "\"etat\"")) snprintf(dernier_etat, sizeof dernier_etat, "%s", deb);
                char m[600]; int lm = snprintf(m, sizeof m, "data: %s\n\n", deb);
                for (int i = 0; i < MAXC; i++) if (cl[i] >= 0 && send(cl[i], m, lm, MSG_NOSIGNAL | MSG_DONTWAIT) != lm) { close(cl[i]); cl[i] = -1; }
                dernier_envoi = maintenant();
                deb = fin + 1;
            }
            nlu = lu + nlu - deb; memmove(lu, deb, nlu);
        }
        /* un nouveau venu : on lit sa demande (courte), on répond */
        if (p[0].revents & POLLIN) {
            int c = accept(ecoute, NULL, NULL);
            if (c >= 0) {
                char q[2048]; int nq = 0; long t0 = maintenant();
                while (nq < (int) sizeof q - 1 && maintenant() - t0 < 500) {
                    struct pollfd pc = {c, POLLIN, 0};
                    if (poll(&pc, 1, 100) > 0) { ssize_t r = recv(c, q + nq, sizeof q - 1 - nq, 0); if (r <= 0) break; nq += r; q[nq] = 0; if (strstr(q, "\r\n\r\n")) break; }
                }
                q[nq] = 0;
                const char *ent = "Access-Control-Allow-Origin: *\r\nAccess-Control-Allow-Private-Network: true\r\nAccess-Control-Allow-Headers: *\r\n";
                char r[1024];
                if (strncmp(q, "OPTIONS", 7) == 0) {   /* la question préalable de Chrome (réseau local) */
                    int l = snprintf(r, sizeof r, "HTTP/1.1 204 No Content\r\n%sContent-Length: 0\r\nConnection: close\r\n\r\n", ent);
                    send(c, r, l, MSG_NOSIGNAL); close(c);
                } else if (strncmp(q, "POST /niveau/", 13) == 0 || strncmp(q, "POST /seance HTTP/1.", 20) == 0 || strncmp(q, "POST /vent/", 11) == 0) {
                    char *fin;
                    long niveau = strtol(q + 13, &fin, 10);
                    /* On ne consulte que les en-têtes reçus en entier. */
                    char *separation = strstr(q, "\r\n\r\n");
                    if (separation) separation[2] = 0;
                    int autorise = separation && strcasestr(q, "\r\nOrigin: https://pathetico.pages.dev\r\n");
                    const char *statut = "403 Forbidden";
                    if (autorise && strncmp(q, "POST /seance ", 13) == 0) {
                        demande_seance = maintenant();
                        statut = "204 No Content";
                        if ((!derniere_d1 || demande_seance - derniere_d1 > 3500) && (!tentative || demande_seance - tentative > 5000)) {
                            tentative = demande_seance;
                            if (commandeVelo(0xb0, 1)) seance_propre = 1;
                            else statut = "503 Service Unavailable";
                        }
                    } else if (autorise && strncmp(q, "POST /vent/", 11) == 0) {
                        long pct = strtol(q + 11, &fin, 10);
                        if (strncmp(q + 11, "arret HTTP/1.", 13) == 0) { ventForcer(); statut = "204 No Content"; }   /* le Menu perso est devant */
                        else statut = fin == q + 11 || strncmp(fin, " HTTP/1.", 8) != 0 || pct < 0 || pct > 100 ? "400 Bad Request"
                            : ventDemander((int) pct) ? "204 No Content" : "503 Service Unavailable";
                    } else if (autorise) {
                        statut = "400 Bad Request";
                        if (fin > q + 13 && strncmp(fin, " HTTP/1.", 8) == 0 && niveau >= 1 && niveau <= 32) {
                            int ok = commandeVelo(0xb1, (int)niveau);
                            if (ok) dernier_ordre = niveau == 1 ? 0 : maintenant();
                            statut = ok ? "204 No Content" : "503 Service Unavailable";
                        }
                    }
                    int l = snprintf(r, sizeof r, "HTTP/1.1 %s\r\n%sContent-Length: 0\r\nConnection: close\r\n\r\n", statut, ent);
                    send(c, r, l, MSG_NOSIGNAL); close(c);
                } else if (strncmp(q, "GET /flux", 9) == 0) {
                    int l = snprintf(r, sizeof r, "HTTP/1.1 200 OK\r\nContent-Type: text/event-stream\r\nCache-Control: no-cache\r\n%sConnection: keep-alive\r\n\r\nretry: 2000\n\ndata: {\"k\":\"pilote\",\"version\":2}\n\n", ent);
                    send(c, r, l, MSG_NOSIGNAL);
                    if (dernier_etat[0]) { char m[600]; int lm = snprintf(m, sizeof m, "data: %s\n\n", dernier_etat); send(c, m, lm, MSG_NOSIGNAL); }
                    int place = -1; for (int i = 0; i < MAXC; i++) if (cl[i] < 0) { place = i; break; }
                    if (place < 0) { close(cl[0]); place = 0; }   /* trop d'abonnés : le plus ancien laisse sa place */
                    cl[place] = c;
                } else {   /* GET / : de quoi vérifier à la main que ça tourne */
                    char corps[640]; int lc = snprintf(corps, sizeof corps, "cable du velo : en marche\n%s\n", dernier_etat);
                    int l = snprintf(r, sizeof r, "HTTP/1.1 200 OK\r\nContent-Type: text/plain; charset=utf-8\r\n%sContent-Length: %d\r\nConnection: close\r\n\r\n", ent, lc);
                    send(c, r, l, MSG_NOSIGNAL); send(c, corps, lc, MSG_NOSIGNAL); close(c);
                }
            }
        }
        /* un abonné qui parle ou qui s'en va */
        for (int k = 2; k < nc; k++) if (p[k].revents & (POLLIN | POLLHUP | POLLERR)) {
            char poub[512]; if (recv(p[k].fd, poub, sizeof poub, MSG_DONTWAIT) <= 0)
                for (int i = 0; i < MAXC; i++) if (cl[i] == p[k].fd) { close(cl[i]); cl[i] = -1; }
        }
        /* rien depuis 5 s : un petit signe de vie (et on découvre les abonnés partis) */
        if (maintenant() - dernier_envoi > 5000) {
            for (int i = 0; i < MAXC; i++) if (cl[i] >= 0 && send(cl[i], ": vie\n\n", 7, MSG_NOSIGNAL | MSG_DONTWAIT) != 7) { close(cl[i]); cl[i] = -1; }
            dernier_envoi = maintenant();
        }
    }
}

/* ---------- l'écoute d'iConsole+ ---------- */
static int tuyau_w = -1;
static void envoyer(const char *f, ...) __attribute__((format(printf, 1, 2)));
static void envoyer(const char *f, ...) {
    char l[512]; va_list a; va_start(a, f); int n = vsnprintf(l, sizeof l - 1, f, a); va_end(a);
    if (n < 0) return; if (n > (int) sizeof l - 2) n = sizeof l - 2;
    l[n++] = '\n';
    if (write(tuyau_w, l, n) < 0 && errno == EPIPE) _exit(0);
}
static void etat(const char *m) { journal("%s", m); envoyer("{\"k\":\"etat\",\"msg\":\"%s\"}", m); }

#define MAXF 512
static struct { int tid, dedans, nr, cable; long a0, a1; } fils[MAXF];
static int nfils, pid, memfd = -1;
static long tAccroche, nTrames, tDerniereTrame;
static int decroches;   /* 1 = les fils qui ne lisent pas le câble ont été décrochés */

static int trouver(int tid, int creer) {
    for (int i = 0; i < nfils; i++) if (fils[i].tid == tid) return i;
    for (int i = 0; i < nfils; i++) if (!fils[i].tid && creer) { memset(&fils[i], 0, sizeof fils[0]); fils[i].tid = tid; return i; }
    if (!creer || nfils >= MAXF) return -1;
    memset(&fils[nfils], 0, sizeof fils[0]); fils[nfils].tid = tid; return nfils++;
}
static int vivants(void) { int n = 0; for (int i = 0; i < nfils; i++) if (fils[i].tid) n++; return n; }
static int estCable(long fd) {
    char lien[64], cible[128];
    snprintf(lien, sizeof lien, "/proc/%d/fd/%ld", pid, fd);
    ssize_t n = readlink(lien, cible, sizeof cible - 1);
    if (n <= 0) return 0;
    cible[n] = 0;
    return strncmp(cible, "/dev/ttyS", 9) == 0;
}
static void accrocher(int tid) {
    if (trouver(tid, 0) >= 0) return;
    if (ptrace(PTRACE_SEIZE, tid, 0, (void *) (long) (1 /* TRACESYSGOOD */ | 8 /* TRACECLONE */)) == 0) { trouver(tid, 1); ptrace(PTRACE_INTERRUPT, tid, 0, 0); }
}
static int chercherIconsole(void) {
    DIR *d = opendir("/proc"); if (!d) return 0;
    struct dirent *e; int trouve = 0;
    while ((e = readdir(d)) && !trouve) {
        int p = atoi(e->d_name); if (p <= 0) continue;
        char f[64], c[128]; snprintf(f, sizeof f, "/proc/%d/cmdline", p);
        int h = open(f, O_RDONLY); if (h < 0) continue;
        ssize_t n = read(h, c, sizeof c - 1); close(h);
        if (n > 0) { c[n] = 0; if (strcmp(c, PAQUET) == 0) trouve = p; }
    }
    closedir(d);
    return trouve;
}
static int toutAccrocher(void) {
    char chemin[64]; snprintf(chemin, sizeof chemin, "/proc/%d/task", pid);
    DIR *d = opendir(chemin); if (!d) return 0;
    struct dirent *e; while ((e = readdir(d))) if (e->d_name[0] != '.') accrocher(atoi(e->d_name));
    closedir(d);
    tAccroche = maintenant(); decroches = 0;
    return vivants();
}

/* les octets lus par iConsole+ : des trames F0, commande, longueur, données, somme */
static unsigned char tamp[512]; static int ntamp;
static void trame(const unsigned char *t, int n) {
    int cmd = t[1], l = t[2]; const unsigned char *d = t + 3;
    if (cmd == 0xD1 && l >= 8) {
        nTrames++; tDerniereTrame = maintenant();
        envoyer("{\"k\":\"d1\",\"s\":%d,\"tours\":%d,\"cad\":%d,\"coeur\":%d}", d[0] << 8 | d[1], d[2] << 16 | d[3] << 8 | d[4], d[5] << 8 | d[6], d[7]);
        if (nTrames == 1) journal("1re trame D1 : le jeu reçoit les tours de pédale");
    } else if (cmd == 0xD2 && l >= 1) envoyer("{\"k\":\"d2\",\"niv\":%d}", d[0]);
    else if (cmd == 0xD8 && l >= 1) envoyer("{\"k\":\"d8\",\"niv\":%d}", d[0]);
    else if (cmd == 0xE8 && l >= 1) {
        int bouton = l == 1 ? d[0] : d[1];
        if (bouton == 1 || bouton == 2) envoyer("{\"k\":\"e8\",\"b\":%d}", bouton);
    }
    (void) n;
}
static void octetsLus(const unsigned char *b, int n) {
    for (int i = 0; i < n; i++) {
        if (ntamp == 0 && b[i] != 0xF0) continue;          /* on attend un début de trame */
        if (ntamp < (int) sizeof tamp) tamp[ntamp++] = b[i]; else ntamp = 0;
        if (ntamp >= 3) {
            int total = 3 + tamp[2] + 1;
            if (tamp[2] > 64) { ntamp = 0; continue; }
            if (ntamp == total) {
                unsigned s = 0; for (int k = 0; k < total - 1; k++) s += tamp[k];
                if ((s & 255) == tamp[total - 1]) trame(tamp, total);
                ntamp = 0;
            }
        }
    }
}

static volatile sig_atomic_t sonne;
static void reveil(int s) { (void) s; sonne = 1; alarm(2); }

int main(int argc, char **argv) {
    (void) argc; (void) argv;
    signal(SIGHUP, SIG_IGN); signal(SIGPIPE, SIG_IGN);
    /* un seul à la fois : la porte d'abord */
    int ecoute = socket(AF_INET, SOCK_STREAM, 0), oui = 1;
    setsockopt(ecoute, SOL_SOCKET, SO_REUSEADDR, &oui, sizeof oui);
    struct sockaddr_in a; memset(&a, 0, sizeof a); a.sin_family = AF_INET; a.sin_port = htons(PORTE); a.sin_addr.s_addr = htonl(INADDR_LOOPBACK);
    if (bind(ecoute, (struct sockaddr *) &a, sizeof a) < 0 || listen(ecoute, 8) < 0) { printf("déjà en marche (porte %d prise)\n", PORTE); return 0; }
    fflush(stdout);
    if (fork() > 0) { printf("lancé\n"); fflush(stdout); _exit(0); }        /* détaché de qui l'a lancé */
    setsid();
    int dn = open("/dev/null", O_RDWR); dup2(dn, 0); dup2(dn, 1); dup2(dn, 2);
    jr = fopen("/data/local/tmp/cable.txt", "w"); if (jr) chmod("/data/local/tmp/cable.txt", 0644);
    /* sortir du groupe de l'appli qui nous a lancés (Android tue tout le groupe quand il tue l'appli : « observe », 29/11) */
    char moi[16]; snprintf(moi, sizeof moi, "%d\n", getpid());
    const char *grp[] = {"/acct/cgroup.procs", "/dev/cpuctl/cgroup.procs", "/dev/stune/cgroup.procs"};
    for (int i = 0; i < 3; i++) { int g = open(grp[i], O_WRONLY); if (g >= 0) { if (write(g, moi, strlen(moi)) < 0) {} close(g); } }
    { int g = open("/proc/self/oom_score_adj", O_WRONLY); if (g >= 0) { if (write(g, "-1000\n", 6) < 0) {} close(g); } }
    journal("cable v1 lancé, porte %d", PORTE);
    int t[2]; if (pipe(t) < 0) return 1;
    if (fork() == 0) { close(t[1]); serveur(ecoute, t[0]); _exit(0); }
    close(t[0]); close(ecoute); tuyau_w = t[1];
    tdep = maintenant();

    struct sigaction sa; memset(&sa, 0, sizeof sa); sa.sa_handler = reveil; sigaction(SIGALRM, &sa, NULL);
    alarm(2);
    for (;;) {
        /* rien lu en 1 min puis tout lâché : on attend 20 s avant de réessayer */
        if (decroches == 2 && vivants() == 0) { sleep(20); decroches = 0; pid = 0; }
        /* trouver iConsole+ et s'accrocher à tous ses fils */
        if (!pid || vivants() == 0) {
            if (memfd >= 0) { close(memfd); memfd = -1; }
            nfils = 0; ntamp = 0;
            pid = chercherIconsole();
            if (!pid) {
                int fd = open("/dev/ttyS1", O_RDWR | O_NOCTTY | O_NONBLOCK);
                struct termios options;
                if (fd < 0 || tcgetattr(fd, &options) != 0) {
                    if (fd >= 0) close(fd);
                    etat("Port série du vélo indisponible"); sleep(2); continue;
                }
                cfmakeraw(&options);
                cfsetispeed(&options, B38400); cfsetospeed(&options, B38400);
                options.c_cflag |= CLOCAL | CREAD;
                if (tcsetattr(fd, TCSANOW, &options) != 0) { close(fd); sleep(2); continue; }
                etat("Câble direct prêt");
                long prochain_controle = maintenant() + 500;
                for (;;) {
                    struct pollfd port = {fd, POLLIN, 0};
                    if (poll(&port, 1, 500) > 0) {
                        if (port.revents & (POLLERR | POLLHUP | POLLNVAL)) break;
                        unsigned char octets[256];
                        ssize_t n = read(fd, octets, sizeof octets);
                        if (n > 0) octetsLus(octets, (int)n);
                        else if (n == 0 || (errno != EINTR && errno != EAGAIN)) break;
                    }
                    if (maintenant() >= prochain_controle) {
                        if (chercherIconsole()) break;
                        prochain_controle = maintenant() + 500;
                    }
                }
                close(fd); continue;
            }
            char ch[64]; snprintf(ch, sizeof ch, "/proc/%d/mem", pid); memfd = open(ch, O_RDONLY);
            int n = toutAccrocher();
            char m[128]; snprintf(m, sizeof m, "accroché à iConsole+ (programme %d, %d fils)", pid, n); etat(m);
            if (!n) { pid = 0; sleep(3); continue; }
        }
        if (sonne) {
            sonne = 0;
            long ici = maintenant();
            /* au bout de 5 s, on décroche tous les fils qui n'ont pas lu le câble (si l'un l'a lu) */
            if (!decroches && ici - tAccroche > 5000) {
                int lecteurs = 0; for (int i = 0; i < nfils; i++) if (fils[i].tid && fils[i].cable) lecteurs++;
                if (lecteurs) {
                    for (int i = 0; i < nfils; i++) if (fils[i].tid && !fils[i].cable) { ptrace(PTRACE_INTERRUPT, fils[i].tid, 0, 0); fils[i].cable = -1; }
                    decroches = 1;
                    char m[128]; snprintf(m, sizeof m, "%d fil(s) lisent le câble, les autres sont lâchés", lecteurs); etat(m);
                } else if (ici - tAccroche > 60000) {   /* rien lu en 1 min : iConsole+ ne lit pas le câble (pas de séance ni de page FTMS) */
                    for (int i = 0; i < nfils; i++) if (fils[i].tid) { ptrace(PTRACE_INTERRUPT, fils[i].tid, 0, 0); fils[i].cable = -1; }
                    decroches = 2;
                    etat("iConsole+ ne lit pas le câble (ouvre la page FTMS) : nouvel essai dans 20 s");
                }
            }
            /* le jeu sait que les trames ne viennent plus (un D1 par seconde d'habitude) */
            if (tDerniereTrame && ici - tDerniereTrame > 4000) { etat("plus de trame D1 depuis 4 s"); tDerniereTrame = 0; }
        }
        int st, tid = waitpid(-1, &st, __WALL);
        if (tid < 0) { if (errno == EINTR) continue; if (errno == ECHILD) { for (int i = 0; i < nfils; i++) fils[i].tid = 0; } continue; }
        int i = trouver(tid, 0);
        if (i < 0) {   /* un fil né pendant l'écoute (trace par clone) ou le serveur */
            if (WIFSTOPPED(st)) { if (decroches) ptrace(PTRACE_DETACH, tid, 0, 0); else { i = trouver(tid, 1); if (i >= 0) ptrace(PTRACE_SYSCALL, tid, 0, 0); else ptrace(PTRACE_DETACH, tid, 0, 0); } }
            continue;
        }
        if (WIFEXITED(st) || WIFSIGNALED(st)) {
            int lecteur = fils[i].cable == 1; fils[i].tid = 0;
            if (lecteur && decroches == 1) {   /* le fil du câble est parti : on se raccroche à tout */
                int reste = 0; for (int k = 0; k < nfils; k++) if (fils[k].tid && fils[k].cable == 1) reste++;
                if (!reste) { journal("le fil du câble a disparu : on se raccroche"); for (int k = 0; k < nfils; k++) fils[k].tid = 0; if (kill(pid, 0) == 0) toutAccrocher(); }
            }
            continue;
        }
        if (!WIFSTOPPED(st)) continue;
        if (fils[i].cable == -1) { ptrace(PTRACE_DETACH, tid, 0, 0); fils[i].tid = 0; continue; }   /* à lâcher : il est arrêté, on le lâche */
        int sig = WSTOPSIG(st), ev = st >> 16;
        if (sig == (SIGTRAP | 0x80)) {
            struct regs_arm r;
            if (ptrace(PTRACE_GETREGS, tid, 0, &r) == 0) {
                /* entrée ou sortie d'un appel ? on alterne, mais une sortie garde le 1er argument d'origine (uregs[17] = ORIG_r0) :
                   s'il ne correspond pas, c'était en fait une entrée (l'alternance s'était décalée) */
                if (fils[i].dedans && ((long) r.uregs[17] != fils[i].a0 || (int) r.uregs[7] != fils[i].nr)) fils[i].dedans = 0;
                if (!fils[i].dedans) { fils[i].dedans = 1; fils[i].nr = r.uregs[7]; fils[i].a0 = r.uregs[0]; fils[i].a1 = r.uregs[1]; }
                else {
                    fils[i].dedans = 0;
                    long res = r.uregs[0];
                    if ((fils[i].nr == 3 || fils[i].nr == 180) && res > 0 && estCable(fils[i].a0)) {
                        fils[i].cable = 1;
                        unsigned char b[512]; if (res > (long) sizeof b) res = sizeof b;
                        if (memfd >= 0) { ssize_t k = pread64(memfd, b, res, (off64_t) fils[i].a1); if (k > 0) octetsLus(b, k); }
                    }
                }
            }
            ptrace(PTRACE_SYSCALL, tid, 0, 0);
        } else if (ev == PTRACE_EVENT_STOP || ev == 3 /* clone */) {
            fils[i].dedans = 0;
            ptrace(PTRACE_SYSCALL, tid, 0, 0);
        } else ptrace(PTRACE_SYSCALL, tid, 0, (void *) (long) sig);
    }
}
