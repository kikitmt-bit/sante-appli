/* (v22) observe <pid> <secondes> [motif] : motif = un bout du nom du fichier à suivre (par défaut « /dev/tty », le câble ;
   « temoin » pour l'essai sur notre propre appli). Dès son départ, il quitte le groupe de processus de l'appli (/acct) : sur cet
   Android 10, quand l'appli passée derrière iConsole+ est tuée faute de mémoire, Android tue tout son groupe, lui compris (29/11).
   (v16) « observe » : regarde, sans rien changer, ce qu'un programme (iConsole+) écrit et lit sur le câble du vélo (/dev/ttyS*).
   Lancé avec les droits d'administrateur par l'appli d'essai : observe <pid> <secondes>. Il s'accroche à tous les fils du programme
   (ptrace), note chaque write / read / ioctl sur le câble avec les octets, puis se décroche. S'il s'arrête en route, le noyau
   décroche tout seul le programme observé. Écrit pour Android en 32 bits (ARM), comme iConsole+. */
#define _GNU_SOURCE
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <unistd.h>
#include <fcntl.h>
#include <errno.h>
#include <signal.h>
#include <dirent.h>
#include <time.h>
#include <sys/ptrace.h>
#include <sys/wait.h>
#include <sys/types.h>
#include <sys/syscall.h>
#include <sys/ioctl.h>
#include <termios.h>

/* les registres d'un fil ARM 32 bits (struct pt_regs du noyau : r0…r15, cpsr, r0 d'origine) */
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
#ifndef PTRACE_O_TRACESYSGOOD
#define PTRACE_O_TRACESYSGOOD 1
#endif
#ifndef PTRACE_O_TRACECLONE
#define PTRACE_O_TRACECLONE 8
#endif

#define MAXF 512
static struct { int tid, dedans, nr; long a0, a1, a2; } fils[MAXF];
static int nfils = 0, pid, memfd = -1;
static const char *motif = "/dev/tty";
static struct timespec t0;
static int enfant = 0;
static long nfionread = 0, narrets = 0, nregs_rate = 0, ncable = 0, nautres = 0;

static int trouver(int tid, int creer) {
    for (int i = 0; i < nfils; i++) if (fils[i].tid == tid) return i;
    if (!creer || nfils >= MAXF) return -1;
    memset(&fils[nfils], 0, sizeof fils[0]); fils[nfils].tid = tid; return nfils++;
}

static long ms(void) { struct timespec t; clock_gettime(CLOCK_MONOTONIC, &t); return (t.tv_sec - t0.tv_sec) * 1000 + (t.tv_nsec - t0.tv_nsec) / 1000000; }

static char derniere[128] = "";
static long nsys = 0;
static int cibleDe(long fd, char *cible, int t) {
    char lien[64];
    snprintf(lien, sizeof lien, "/proc/%d/fd/%ld", pid, fd);
    ssize_t n = readlink(lien, cible, t - 1);
    if (n <= 0) return 0;
    cible[n] = 0;
    return 1;
}
/* un nom de fichier lu dans la mémoire du programme */
static void chaine(unsigned long adr, char *ch, int t) {
    ch[0] = 0;
    if (memfd < 0) return;
    ssize_t r = pread64(memfd, ch, t - 1, (off64_t) adr);
    if (r <= 0) { ch[0] = 0; return; }
    ch[r] = 0;
    ch[strnlen(ch, t - 1)] = 0;
}
static int fichierSysteme(const char *c) {
    if (strstr(c, "/sys/") || strstr(c, "bsk") || strstr(c, "blue") || strstr(c, "gpio")) return 1;
    if (strncmp(c, "/dev/", 5) == 0 && !strstr(c, "tty") && !strstr(c, "binder") && !strstr(c, "ashmem") && !strstr(c, "null")
        && !strstr(c, "random") && !strstr(c, "/ion") && !strstr(c, "mali") && !strstr(c, "__properties__") && !strstr(c, "pmsg")) return 1;
    return 0;
}
static int estCable(long fd) {
    char lien[64], cible[128];
    snprintf(lien, sizeof lien, "/proc/%d/fd/%ld", pid, fd);
    ssize_t n = readlink(lien, cible, sizeof cible - 1);
    if (n <= 0) return 0;
    cible[n] = 0;
    if (strstr(cible, motif) != NULL && strstr(cible, "ttyGS") == NULL) { strcpy(derniere, cible); return 1; }
    return 0;
}

/* ce qu'il écrit dans un réglage : souvent du texte (« 1 », « on ») ; on montre le texte et les octets */
static void texte(unsigned long adr, long n) {
    unsigned char b[64];
    if (n > (long) sizeof b) n = sizeof b;
    if (n <= 0 || memfd < 0) return;
    ssize_t r = pread64(memfd, b, n, (off64_t) adr);
    printf(" «");
    for (ssize_t i = 0; i < r; i++) putchar(b[i] >= 32 && b[i] < 127 ? b[i] : '.');
    printf("»");
    for (ssize_t i = 0; i < r; i++) printf(" %02X", b[i]);
}

static void octets(unsigned long adr, long n) {
    unsigned char b[256];
    if (n > (long) sizeof b) n = sizeof b;
    if (n <= 0 || memfd < 0) return;
    ssize_t r = pread64(memfd, b, n, (off64_t) adr);
    for (ssize_t i = 0; i < r; i++) printf(" %02X", b[i]);
}

static void accrocher(int tid) {
    if (trouver(tid, 0) >= 0) return;
    if (ptrace(PTRACE_SEIZE, tid, 0, (void *) (PTRACE_O_TRACESYSGOOD | PTRACE_O_TRACECLONE)) == 0) {
        trouver(tid, 1);
        ptrace(PTRACE_INTERRUPT, tid, 0, 0);
    } else printf("! accroche du fil %d refusée : %s\n", tid, strerror(errno));
}

static volatile sig_atomic_t sonne = 0;
static int duree_totale = 0, ecoule = 0;
static void reveil(int s) { (void) s; ecoule += 10; if (ecoule >= duree_totale) sonne++; else alarm(10); }

/* (v22) sortir du groupe de l'appli : y écrire notre numéro à la racine de chaque arbre de groupes, et ne plus être visé
   quand la mémoire manque */
static void ecrire(const char *f, const char *t) {
    int d = open(f, O_WRONLY);
    if (d < 0) { printf("· %s : %s\n", f, strerror(errno)); return; }
    ssize_t n = write(d, t, strlen(t));
    printf("· %s : %s\n", f, n > 0 ? "ok" : strerror(errno));
    close(d);
}
static void groupes(const char *quand) {
    FILE *g = fopen("/proc/self/cgroup", "r");
    char l[256];
    if (!g) return;
    while (fgets(l, sizeof l, g)) if (strstr(l, "uid_") || strstr(l, "pid_")) printf("· groupe %s : %s", quand, l);
    fclose(g);
}
static void sortirDuGroupe(void) {
    char moi[16];
    snprintf(moi, sizeof moi, "%d\n", getpid());
    groupes("avant");
    ecrire("/acct/cgroup.procs", moi);
    ecrire("/dev/cpuctl/cgroup.procs", moi);
    ecrire("/dev/stune/cgroup.procs", moi);
    ecrire("/proc/self/oom_score_adj", "-1000\n");
    groupes("après");
}

/* (v25) ce que le programme tient ouvert dans /dev, et pour chaque câble ses réglages : vitesse, cflag, mode RS485 (une ligne
   à deux sens qui demande de basculer une broche pour parler), signaux. On l'ouvre en lecture seule, sans rien changer. */
static void decrireCables(void) {
    char chemin[64], lien[96], cible[128];
    snprintf(chemin, sizeof chemin, "/proc/%d/fd", pid);
    DIR *d = opendir(chemin);
    if (!d) return;
    struct dirent *e;
    while ((e = readdir(d))) {
        if (e->d_name[0] == '.') continue;
        snprintf(lien, sizeof lien, "%s/%s", chemin, e->d_name);
        ssize_t n = readlink(lien, cible, sizeof cible - 1);
        if (n <= 0) continue;
        cible[n] = 0;
        if (strncmp(cible, "/dev/", 5) != 0) continue;
        if (strstr(cible, "binder") || strstr(cible, "ashmem") || strstr(cible, "null") || strstr(cible, "random") || strstr(cible, "/ion")
            || strstr(cible, "kgsl") || strstr(cible, "mali") || strstr(cible, "/dri") || strstr(cible, "pmsg") || strstr(cible, "__properties__")) continue;
        printf("· le programme tient fd %s = %s\n", e->d_name, cible);
        if (!strstr(cible, "tty")) continue;
        int f = open(cible, O_RDONLY | O_NOCTTY | O_NONBLOCK);
        if (f < 0) { printf("    (ouverture pour lire ses réglages : %s)\n", strerror(errno)); continue; }
        struct termios t;
        if (tcgetattr(f, &t) == 0) printf("    vitesse %u · cflag %x iflag %x oflag %x lflag %x · VMIN %d VTIME %d\n",
            (unsigned) cfgetospeed(&t), (unsigned) t.c_cflag, (unsigned) t.c_iflag, (unsigned) t.c_oflag, (unsigned) t.c_lflag, t.c_cc[VMIN], t.c_cc[VTIME]);
        unsigned int rs[8]; memset(rs, 0, sizeof rs);
        if (ioctl(f, 0x542E /* TIOCGRS485 */, rs) == 0) printf("    RS485 : drapeaux %x (allumé %s), délais %u / %u ms\n", rs[0], (rs[0] & 1) ? "OUI" : "non", rs[1], rs[2]);
        else printf("    RS485 : %s\n", strerror(errno));
        int m = 0;
        if (ioctl(f, TIOCMGET, &m) == 0) printf("    signaux %x (RTS %d DTR %d CTS %d DSR %d)\n", m, !!(m & TIOCM_RTS), !!(m & TIOCM_DTR), !!(m & TIOCM_CTS), !!(m & TIOCM_DSR));
        close(f);
    }
    closedir(d);
}

static int vivants(void) { int n = 0; for (int i = 0; i < nfils; i++) if (fils[i].tid) n++; return n; }

int main(int argc, char **argv) {
    if (argc < 3) { printf("usage : observe <pid> <secondes> [motif]\n"); return 1; }
    pid = atoi(argv[1]);
    int duree = atoi(argv[2]);
    if (argc > 3) motif = argv[3];
    setvbuf(stdout, NULL, _IOLBF, 0);
    signal(SIGHUP, SIG_IGN);
    if (fork() > 0) _exit(0);          /* (v21) détaché de l'appli : Android peut l'arrêter sans arrêter l'observation */
    setsid();
    { time_t h = time(NULL); char t[64]; strftime(t, sizeof t, "%d/%m %H:%M:%S", localtime(&h));
      printf("· observe v27, lancé le %s, programme %d, %d s, fichiers suivis : « %s »\n", t, pid, duree, motif); }
    sortirDuGroupe();
    clock_gettime(CLOCK_MONOTONIC, &t0);
    struct sigaction sa; memset(&sa, 0, sizeof sa); sa.sa_handler = reveil;   /* sans SA_RESTART : l'alarme interrompt l'attente */
    sigaction(SIGALRM, &sa, NULL);
    char chemin[64];
    snprintf(chemin, sizeof chemin, "/proc/%d/mem", pid);
    memfd = open(chemin, O_RDONLY);
    decrireCables();
    snprintf(chemin, sizeof chemin, "/proc/%d/task", pid);
    DIR *d = opendir(chemin);
    if (!d) { printf("! programme %d introuvable\n", pid); return 1; }
    struct dirent *e;
    while ((e = readdir(d))) if (e->d_name[0] != '.') accrocher(atoi(e->d_name));
    closedir(d);
    printf("· observation de %d fils pendant %d s\n", nfils, duree);
    duree_totale = duree;
    alarm(10);
    int dernier_point = 0;
    while (vivants() > 0) {
        if (ecoule != dernier_point) {
            dernier_point = ecoule;
            printf("· %d s : %ld arrêts sur un appel système vus, %ld sur le câble, %ld registres illisibles, %d fils suivis\n",
                   ecoule, narrets, ncable, nregs_rate, vivants());
            /* (v26) à 30 s (la tablette est alors reliée) : le Bluetooth de l'écran, pour savoir qui fait le FTMS : Android
               (iConsole+) ou le boîtier du vélo */
            if (ecoule == 30 && enfant == 0) {
                fflush(stdout);
                enfant = fork();
                if (enfant == 0) {
                    execl("/system/bin/sh", "sh", "-c",
                        "echo '· BLUETOOTH DE L ÉCRAN (dumpsys bluetooth_manager, à 30 s) :'; "
                        "settings get global bluetooth_on | sed 's/^/BT> bluetooth_on = /'; "
                        "dumpsys bluetooth_manager 2>&1 | head -45 | sed 's/^/BT> /'; "
                        "dumpsys bluetooth_manager 2>&1 | grep -iE 'advertis|gatt|server|iconsole|connected|le scan|client|1826|ftms|app' | head -80 | sed 's/^/BT* /'; "
                        "echo '· fin du Bluetooth de l écran'", (char *) NULL);
                    _exit(1);
                }
            }
        }
        if (sonne) {   /* (v19) fini : on s'arrête tout net, le noyau décroche alors lui-même tous les fils du programme observé */
            printf("· fin de l'observation (%ld questions « combien d'octets à lire ? » non notées)\n", nfionread);
            fflush(stdout);
            _exit(0);
        }
        int st, tid = waitpid(-1, &st, __WALL);
        if (tid < 0) { if (errno == EINTR) continue; break; }
        if (tid == enfant) continue;                    /* (v26) notre petit relevé du Bluetooth, pas un fil d'iConsole+ */
        int i = trouver(tid, 1);                       /* un fil né pendant l'observation s'ajoute ici */
        if (WIFEXITED(st) || WIFSIGNALED(st)) { if (i >= 0) fils[i].tid = 0; continue; }
        if (!WIFSTOPPED(st)) continue;
        if (i < 0) { ptrace(PTRACE_DETACH, tid, 0, 0); continue; }
        int sig = WSTOPSIG(st), ev = st >> 16;
        if (sig == (SIGTRAP | 0x80)) {
            narrets++;
            struct regs_arm r;
            if (ptrace(PTRACE_GETREGS, tid, 0, &r) == 0) {
                if (!fils[i].dedans) {
                    fils[i].dedans = 1; fils[i].nr = r.uregs[7];
                    fils[i].a0 = r.uregs[0]; fils[i].a1 = r.uregs[1]; fils[i].a2 = r.uregs[2];
                    int nr = fils[i].nr;
                    if ((nr == 4 || nr == 54 || nr == 3) && estCable(fils[i].a0)) ncable++;
                    /* (v27) hors du câble : ce qu'iConsole+ ouvre et écrit dans les réglages du système (/sys, le boîtier
                       « bsk », /dev hors câble) : la page FTMS allume le Bluetooth sans rien dire sur le câble */
                    if ((nr == 5 || nr == 322) && nsys < 400) {
                        char ch[160]; chaine(nr == 5 ? fils[i].a0 : fils[i].a1, ch, sizeof ch);
                        if (fichierSysteme(ch)) { nsys++; printf("%6ld ms  fil %d  OUVRE %s\n", ms(), tid, ch); }
                    }
                    if (nr == 4 && nsys < 400 && !estCable(fils[i].a0)) {
                        char ch[160];
                        if (cibleDe(fils[i].a0, ch, sizeof ch) && fichierSysteme(ch)) {
                            nsys++;
                            printf("%6ld ms  fil %d  ÉCRIT DANS %s (%ld octets) :", ms(), tid, ch, fils[i].a2);
                            texte(fils[i].a1, fils[i].a2);
                            printf("\n");
                        }
                    }
                    if ((nr == 4 || nr == 54) && estCable(fils[i].a0)) {
                        if (nr == 4) { printf("%6ld ms  fil %d  ÉCRIT %ld octets :", ms(), tid, fils[i].a2); octets(fils[i].a1, fils[i].a2); printf("   [fd %ld = %s]\n", fils[i].a0, derniere); }
                        else if (fils[i].a1 == 0x541B) nfionread++;
                        else printf("%6ld ms  fil %d  IOCTL 0x%lx arg 0x%lx\n", ms(), tid, fils[i].a1, fils[i].a2);
                    }
                    /* (v25) tous les autres appels sur le câble : on ne notait que read, write et ioctl ; un ordre envoyé autrement
                       (writev, pwrite64…) passait inaperçu */
                    else if ((nr == 146 || nr == 181 || nr == 145 || nr == 180 || nr == 6 || nr == 55 || nr == 118 || nr == 148)
                             && nautres < 300 && estCable(fils[i].a0)) {
                        nautres++;
                        if (nr == 181) { printf("%6ld ms  fil %d  ÉCRIT (pwrite64) %ld octets :", ms(), tid, fils[i].a2); octets(fils[i].a1, fils[i].a2); printf("\n"); }
                        else if (nr == 146) {   /* writev : a1 = tableau de {adresse, longueur} (32 bits), a2 = combien */
                            printf("%6ld ms  fil %d  ÉCRIT (writev, %ld morceaux) :", ms(), tid, fils[i].a2);
                            for (long k = 0; k < fils[i].a2 && k < 8; k++) {
                                unsigned int iov[2];
                                if (pread64(memfd, iov, sizeof iov, (off64_t) (fils[i].a1 + 8 * k)) == sizeof iov) octets(iov[0], iov[1]);
                            }
                            printf("\n");
                        }
                        else printf("%6ld ms  fil %d  APPEL n° %d sur le câble (arg 0x%lx 0x%lx)\n", ms(), tid, nr, fils[i].a1, fils[i].a2);
                    }
                } else {
                    fils[i].dedans = 0;
                    long res = r.uregs[0];
                    if (fils[i].nr == 180 && res > 0 && estCable(fils[i].a0)) { printf("%6ld ms  fil %d  LU (pread64) %ld octets :", ms(), tid, res); octets(fils[i].a1, res); printf("\n"); }
                    else if (fils[i].nr == 3 && res > 0 && estCable(fils[i].a0)) { printf("%6ld ms  fil %d  LU %ld octets :", ms(), tid, res); octets(fils[i].a1, res); printf("   [fd %ld = %s]\n", fils[i].a0, derniere); }
                    else if (fils[i].nr == 4 && res < 0 && estCable(fils[i].a0)) printf("%6ld ms  fil %d  écriture refusée : %ld\n", ms(), tid, res);
                }
            }
            else nregs_rate++;
            ptrace(PTRACE_SYSCALL, tid, 0, 0);
        } else if (ev == PTRACE_EVENT_STOP || ev == 3 /* PTRACE_EVENT_CLONE */) {
            fils[i].dedans = 0;
            ptrace(PTRACE_SYSCALL, tid, 0, 0);
        } else {
            ptrace(PTRACE_SYSCALL, tid, 0, (void *) (long) sig);   /* un vrai signal : on le rend au programme */
        }
    }
    printf("· fin de l'observation (%ld questions « combien d'octets à lire ? » non notées)\n", nfionread);
    return 0;
}
