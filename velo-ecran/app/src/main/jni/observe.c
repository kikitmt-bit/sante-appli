/* (v16) « observe » : regarde, sans rien changer, ce qu'un programme (iConsole+) écrit et lit sur le câble du vélo (/dev/ttyS*).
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
static struct timespec t0;
static long nfionread = 0;

static int trouver(int tid, int creer) {
    for (int i = 0; i < nfils; i++) if (fils[i].tid == tid) return i;
    if (!creer || nfils >= MAXF) return -1;
    memset(&fils[nfils], 0, sizeof fils[0]); fils[nfils].tid = tid; return nfils++;
}

static long ms(void) { struct timespec t; clock_gettime(CLOCK_MONOTONIC, &t); return (t.tv_sec - t0.tv_sec) * 1000 + (t.tv_nsec - t0.tv_nsec) / 1000000; }

static int estCable(long fd) {
    char lien[64], cible[128];
    snprintf(lien, sizeof lien, "/proc/%d/fd/%ld", pid, fd);
    ssize_t n = readlink(lien, cible, sizeof cible - 1);
    if (n <= 0) return 0;
    cible[n] = 0;
    return strstr(cible, "/dev/tty") != NULL && strstr(cible, "ttyGS") == NULL;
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
static void reveil(int s) { (void) s; sonne++; }

static int vivants(void) { int n = 0; for (int i = 0; i < nfils; i++) if (fils[i].tid) n++; return n; }

int main(int argc, char **argv) {
    if (argc < 3) { printf("usage : observe <pid> <secondes>\n"); return 1; }
    pid = atoi(argv[1]);
    int duree = atoi(argv[2]);
    setvbuf(stdout, NULL, _IOLBF, 0);
    clock_gettime(CLOCK_MONOTONIC, &t0);
    struct sigaction sa; memset(&sa, 0, sizeof sa); sa.sa_handler = reveil;   /* sans SA_RESTART : l'alarme interrompt l'attente */
    sigaction(SIGALRM, &sa, NULL);
    char chemin[64];
    snprintf(chemin, sizeof chemin, "/proc/%d/mem", pid);
    memfd = open(chemin, O_RDONLY);
    snprintf(chemin, sizeof chemin, "/proc/%d/task", pid);
    DIR *d = opendir(chemin);
    if (!d) { printf("! programme %d introuvable\n", pid); return 1; }
    struct dirent *e;
    while ((e = readdir(d))) if (e->d_name[0] != '.') accrocher(atoi(e->d_name));
    closedir(d);
    printf("· observation de %d fils pendant %d s\n", nfils, duree);
    alarm(duree);
    int fini = 0;
    while (vivants() > 0) {
        if (sonne && !fini) {
            fini = 1;
            for (int i = 0; i < nfils; i++) if (fils[i].tid) ptrace(PTRACE_INTERRUPT, fils[i].tid, 0, 0);
            alarm(5);                                   /* au pire, dans 5 s on s'arrête : le noyau décroche le reste */
        } else if (sonne > 1) break;
        int st, tid = waitpid(-1, &st, __WALL);
        if (tid < 0) { if (errno == EINTR) continue; break; }
        int i = trouver(tid, 1);                        /* un fil né pendant l'observation s'ajoute ici */
        if (WIFEXITED(st) || WIFSIGNALED(st)) { if (i >= 0) fils[i].tid = 0; continue; }
        if (!WIFSTOPPED(st)) continue;
        if (i < 0) { ptrace(PTRACE_DETACH, tid, 0, 0); continue; }
        if (fini) { ptrace(PTRACE_DETACH, tid, 0, 0); fils[i].tid = 0; continue; }
        int sig = WSTOPSIG(st), ev = st >> 16;
        if (sig == (SIGTRAP | 0x80)) {
            struct regs_arm r;
            if (ptrace(PTRACE_GETREGS, tid, 0, &r) == 0) {
                if (!fils[i].dedans) {
                    fils[i].dedans = 1; fils[i].nr = r.uregs[7];
                    fils[i].a0 = r.uregs[0]; fils[i].a1 = r.uregs[1]; fils[i].a2 = r.uregs[2];
                    int nr = fils[i].nr;
                    if ((nr == 4 || nr == 54) && estCable(fils[i].a0)) {
                        if (nr == 4) { printf("%6ld ms  fil %d  ÉCRIT %ld octets :", ms(), tid, fils[i].a2); octets(fils[i].a1, fils[i].a2); printf("\n"); }
                        else if (fils[i].a1 == 0x541B) nfionread++;
                        else printf("%6ld ms  fil %d  IOCTL 0x%lx arg 0x%lx\n", ms(), tid, fils[i].a1, fils[i].a2);
                    }
                } else {
                    fils[i].dedans = 0;
                    long res = r.uregs[0];
                    if (fils[i].nr == 3 && res > 0 && estCable(fils[i].a0)) { printf("%6ld ms  fil %d  LU %ld octets :", ms(), tid, res); octets(fils[i].a1, res); printf("\n"); }
                    else if (fils[i].nr == 4 && res < 0 && estCable(fils[i].a0)) printf("%6ld ms  fil %d  écriture refusée : %ld\n", ms(), tid, res);
                }
            }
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
