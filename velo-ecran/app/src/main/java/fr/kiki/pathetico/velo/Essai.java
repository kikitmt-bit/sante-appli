package fr.kiki.pathetico.velo;

import android.app.Activity;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.graphics.Color;
import android.graphics.Typeface;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.view.Gravity;
import android.view.View;
import android.view.WindowManager;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;

import java.io.ByteArrayOutputStream;
import java.text.SimpleDateFormat;
import java.util.ArrayDeque;
import java.util.Date;
import java.util.Locale;

/**
 * Pathetico sur l'écran du vélo : l'essai (29/11). Une seule question : est-ce qu'on sait parler au vélo comme l'appli du fabricant ?
 * Le port série /dev/ttyS3 à 38 400 bauds ; une trame = F0, la commande, la longueur des données, les données, puis la somme de
 * tous les octets précédents. On lit la cadence (trame D1), on règle le niveau de résistance (B1, de 1 à 32), on voit tout passer.
 * L'appli du fabricant (iConsole+) doit être fermée : un seul programme à la fois doit parler au vélo.
 */
public class Essai extends Activity {
    static String PORT = "/dev/ttyS1";   // (v30) le câble que tient iConsole+ (avant : /dev/ttyS3)
    static final int BAUDS = 38400;
    static final int NIVEAU_MAX = 32;

    final Handler ui = new Handler(Looper.getMainLooper());
    final ArrayDeque<String> journal = new ArrayDeque<>();
    final ByteArrayOutputStream recu = new ByteArrayOutputStream();
    volatile int fd = -1;
    volatile boolean lecture = false;
    int niveau = 4, niveauVelo = -1, cadence = 0, tours = -1, coeur = 0, trames = 0;
    long derniereD1 = 0, octets = 0;
    final StringBuilder bruts = new StringBuilder();
    volatile boolean devant = false;
    String[] ports = {};
    int iPort = 0;
    TextView tBruts, tGuidon;
    int appuis = 0, reponses = 0, codeNiveau = 0xB1;
    Button bPort;
    TextView tEtat, tCadence, tTours, tCoeur, tNiveau, tJournal;

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        // (v17) en haut : le titre et les boutons utiles ; au milieu, tout le reste, qui défile ; en bas, le journal
        final LinearLayout racine = new LinearLayout(this);
        racine.setOrientation(LinearLayout.VERTICAL);
        racine.setBackgroundColor(Color.rgb(0x22, 0x31, 0x5A));
        racine.setPadding(24, 16, 24, 16);
        LinearLayout tout = new LinearLayout(this);
        tout.setOrientation(LinearLayout.VERTICAL);

        TextView titre = texte("Pathetico · essai du vélo", 22, Color.rgb(0xF8, 0xC8, 0x38));
        racine.addView(titre);
        // (v32, 1/12, étape 0 du plan : l'atelier) ADB par le Wi-Fi : Claude se branche à l'écran depuis le PC (adb connect <ip>:5555),
        // installe, lance, regarde lui-même. Toujours visible en haut ; « Fermer ADB » le coupe. Réseau de la maison seulement.
        LinearLayout adb = new LinearLayout(this);
        adb.setOrientation(LinearLayout.HORIZONTAL);
        bouton(adb, "Ouvrir ADB par le Wi-Fi", new View.OnClickListener() { public void onClick(View v) { adbWifi(true); } });
        bouton(adb, "Fermer ADB", new View.OnClickListener() { public void onClick(View v) { adbWifi(false); } });
        tAdb = texte("ADB : …", 20, Color.rgb(0x9F, 0xE8, 0xA8));
        adb.addView(tAdb, new LinearLayout.LayoutParams(0, -2, 2f));
        racine.addView(adb);
        majAdb();
        tEtat = texte("…", 18, Color.WHITE);
        tout.addView(tEtat);
        // (v24) l'observation du 30/11 : sur la page FTMS, iConsole+ n'écrit que E0 02 au vélo, puis c'est le boîtier qui reçoit la
        // pente en Bluetooth et change lui-même sa résistance (il l'annonce : D8 voulu, D2 en cours). Ces boutons le font sans iConsole+.
        LinearLayout ftms = new LinearLayout(this);
        ftms.setOrientation(LinearLayout.HORIZONTAL);
        bouton(ftms, "Mode Bluetooth du vélo (E0 02)", new View.OnClickListener() { public void onClick(View v) { modeVelo(2); } });
        bouton(ftms, "E0 01", new View.OnClickListener() { public void onClick(View v) { modeVelo(1); } });
        bouton(ftms, "E0 00", new View.OnClickListener() { public void onClick(View v) { modeVelo(0); } });
        bouton(ftms, "Essai sans iConsole+ (90 s)", new View.OnClickListener() { public void onClick(View v) { essaiSansIConsole(); } });
        bouton(ftms, "Rendre la main à iConsole+", new View.OnClickListener() { public void onClick(View v) { reveillerIConsole(); } });
        bouton(ftms, "Lire iConsole+ (diagnostic 4)", new View.OnClickListener() { public void onClick(View v) { diagnostic4(); } });
        // (v31) la télé de la page FTMS ouvre l'appli « com.boqun.aircast » (BQ Cast screen) : pour que notre lanceur s'installe à sa
        // place, il faut d'abord la retirer (Android refuse deux applis du même nom). Une copie est gardée pour la remettre.
        bouton(ftms, "Libérer la télé du FTMS", new View.OnClickListener() { public void onClick(View v) { libererTele(); } });
        bouton(ftms, "Remettre BQ Cast d'origine", new View.OnClickListener() { public void onClick(View v) { remettreTele(); } });
        tout.addView(ftms);
        rangees.add(ftms);
        tBruts = texte("Octets reçus du vélo : 0", 16, Color.rgb(0x9F, 0xE8, 0xA8));
        tBruts.setTypeface(Typeface.MONOSPACE);
        tout.addView(tBruts);
        tGuidon = texte("Guidon : aucun appui vu", 22, Color.rgb(0xF8, 0xC8, 0x38));
        tout.addView(tGuidon);
        tCable = texte("Câble : …", 16, Color.rgb(0xF8, 0x9F, 0x90));
        tCable.setTypeface(Typeface.MONOSPACE);
        tout.addView(tCable);

        LinearLayout chiffres = new LinearLayout(this);
        chiffres.setOrientation(LinearLayout.HORIZONTAL);
        tCadence = bloc(chiffres, "CADENCE (tr/min)");
        tTours = bloc(chiffres, "TOURS DE PÉDALE");
        tCoeur = bloc(chiffres, "CŒUR");
        tNiveau = bloc(chiffres, "NIVEAU (demandé · vélo)");
        tout.addView(chiffres);
        rangees.add(chiffres);

        LinearLayout boutons = new LinearLayout(this);
        boutons.setOrientation(LinearLayout.HORIZONTAL);
        bouton(boutons, "Démarrer", new View.OnClickListener() { public void onClick(View v) { demarrer(); } });
        bouton(boutons, "Niveau −", new View.OnClickListener() { public void onClick(View v) { changerNiveau(-1); } });
        bouton(boutons, "Niveau +", new View.OnClickListener() { public void onClick(View v) { changerNiveau(+1); } });
        bouton(boutons, "Arrêter", new View.OnClickListener() { public void onClick(View v) { envoyer(0xB0, 0); } });
        bouton(boutons, "Demander l'état", new View.OnClickListener() { public void onClick(View v) { questions(); } });
        final Button[] bCode = new Button[1];
        bCode[0] = bouton(boutons, "Code niveau : B1", new View.OnClickListener() { public void onClick(View v) {
            codeNiveau = codeNiveau == 0xB1 ? 0xB2 : 0xB1; bCode[0].setText("Code niveau : " + Integer.toHexString(codeNiveau).toUpperCase(Locale.ROOT)); } });
        bPort = bouton(boutons, "Port : " + PORT, new View.OnClickListener() { public void onClick(View v) { portSuivant(); } });
        bouton(boutons, "Débloquer l'envoi", new View.OnClickListener() { public void onClick(View v) { if (fd >= 0) { Serie.debloquer(fd); noter("· file d'envoi vidée, envoi relancé"); questions(); } } });
        bouton(boutons, "Lâcher le vélo", new View.OnClickListener() { public void onClick(View v) { fermer(); etat("Port fermé : iConsole+ peut le reprendre."); } });
        bouton(boutons, "Copier le journal", new View.OnClickListener() { public void onClick(View v) { copier(); } });
        tout.addView(boutons);
        rangees.add(boutons);

        // (v9) la pente (commande EA 01 p, celle d'iConsole+ sur la page FTMS) : sur ce vélo en « contrôle manuel », c'est elle qui durcit
        LinearLayout pentes = new LinearLayout(this);
        pentes.setOrientation(LinearLayout.HORIZONTAL);
        bouton(pentes, "Pente −1", new View.OnClickListener() { public void onClick(View v) { changerPente(-1); } });
        bouton(pentes, "Pente +1", new View.OnClickListener() { public void onClick(View v) { changerPente(+1); } });
        bouton(pentes, "Pente +5", new View.OnClickListener() { public void onClick(View v) { changerPente(+5); } });
        bouton(pentes, "FTMS allumé (B0 03)", new View.OnClickListener() { public void onClick(View v) { envoyer(0xB0, 3); } });
        bouton(pentes, "FTMS éteint (B0 04)", new View.OnClickListener() { public void onClick(View v) { envoyer(0xB0, 4); } });
        bouton(pentes, "Pente 0", new View.OnClickListener() { public void onClick(View v) { changerPente(-pente); } });
        tPente = texte("PENTE : 0", 26, Color.rgb(0xF8, 0xC8, 0x38));
        tPente.setGravity(Gravity.CENTER);
        pentes.addView(tPente, new LinearLayout.LayoutParams(0, -2, 1.4f));
        tout.addView(pentes);
        rangees.add(pentes);

        // (v4) les vrais réglages d'Android, qu'iConsole+ cache : une appli peut les ouvrir elle-même
        LinearLayout reglages = new LinearLayout(this);
        reglages.setOrientation(LinearLayout.HORIZONTAL);
        bouton(reglages, "Espionner iConsole+ (2 min)", new View.OnClickListener() { public void onClick(View v) { espionner(); } });
        final Button[] bMode = new Button[1];
        bMode[0] = bouton(reglages, "Ouverture : " + MODES[mode], new View.OnClickListener() { public void onClick(View v) {
            fermer(); mode = (mode + 1) % MODES.length; bMode[0].setText("Ouverture : " + MODES[mode]); ouvrir(); } });
        bouton(reglages, "Diagnostic", new View.OnClickListener() { public void onClick(View v) { diagnostic(); } });
        bouton(reglages, "Compteurs du câble", new View.OnClickListener() { public void onClick(View v) { compteurs(); } });
        bouton(reglages, "Revoir l'espion", new View.OnClickListener() { public void onClick(View v) { revoirEspion(); } });
        bouton(reglages, "Réglages Android", new View.OnClickListener() { public void onClick(View v) { ouvrirReglage(android.provider.Settings.ACTION_SETTINGS, null); } });
        bouton(reglages, "Autoriser « par-dessus »", new View.OnClickListener() { public void onClick(View v) {
            ouvrirReglage("android.settings.action.MANAGE_OVERLAY_PERMISSION", android.net.Uri.parse("package:" + getPackageName())); } });
        bouton(reglages, "Options développeur", new View.OnClickListener() { public void onClick(View v) { ouvrirReglage("android.settings.APPLICATION_DEVELOPMENT_SETTINGS", null); } });
        bouton(reglages, "À propos de l'écran", new View.OnClickListener() { public void onClick(View v) { ouvrirReglage("android.settings.DEVICE_INFO_SETTINGS", null); } });
        tout.addView(reglages);
        rangees.add(reglages);

        // (v10) le journal : l'envoyer à Claude d'un toucher (par la page d'envoi de Pathetico, dans Chrome), ou l'afficher en grand
        LinearLayout jl = new LinearLayout(this);
        jl.setOrientation(LinearLayout.HORIZONTAL);
        bouton(jl, "Envoyer le journal à Claude", new View.OnClickListener() { public void onClick(View v) { envoyerJournal(); } });
        bouton(jl, "Prendre le câble", new View.OnClickListener() { public void onClick(View v) { ouvrir(); } });
        bouton(jl, "Essai de l'observation (15 s)", new View.OnClickListener() { public void onClick(View v) { essaiObservation(); } });
        bouton(jl, "Observer iConsole+ (3 min)", new View.OnClickListener() { public void onClick(View v) { observer(); } });
        bouton(jl, "Câble pour le jeu", new View.OnClickListener() { public void onClick(View v) { lancerCable(); } });
        final ScrollView haut = new ScrollView(this);
        haut.addView(tout);
        final Button[] bGrand = new Button[1];
        bGrand[0] = bouton(jl, "Journal en grand", new View.OnClickListener() { public void onClick(View v) {
            boolean grand = haut.getVisibility() == View.VISIBLE;
            haut.setVisibility(grand ? View.GONE : View.VISIBLE);
            bGrand[0].setText(grand ? "Revoir les boutons" : "Journal en grand"); } });
        racine.addView(jl);
        racine.addView(haut, new LinearLayout.LayoutParams(-1, 0, 1.2f));

        ScrollView defile = new ScrollView(this);
        tJournal = texte("", 14, Color.rgb(0xC8, 0xD0, 0xE0));
        tJournal.setTypeface(Typeface.MONOSPACE);
        defile.addView(tJournal);
        racine.addView(defile, new LinearLayout.LayoutParams(-1, 0, 1f));
        setContentView(racine);
        relireJournal();
        String version = "?";
        try { version = getPackageManager().getPackageInfo(getPackageName(), 0).versionName; } catch (Exception e) { }
        noter("· APPLI OUVERTE (v33, " + version + ", programme " + android.os.Process.myPid() + ")");
        majChiffres();
        ui.post(new Runnable() { public void run() { majChiffres(); majCable(); ui.postDelayed(this, 1000); } });
        chercherPorts();
        // (v33, 1/12, étape 1 du plan) lancée depuis le PC par ADB (« am start -S -n …/.Essai --ei observer 1200 ») : l'observation
        // d'iConsole+ part toute seule, pour la durée demandée en secondes ; Claude relit files/observe.txt par ADB
        int obs = getIntent().getIntExtra("observer", 0);
        if (obs > 0) { getIntent().removeExtra("observer"); observer(Math.min(obs, 3600)); }
        // (1/12, étape 2) « am start … --ez cable true » : le câble pour le jeu (libcable.so) part tout de suite
        if (getIntent().getBooleanExtra("cable", false)) { getIntent().removeExtra("cable"); lancerCable(); }
    }

    /* (1/12, étape 2 du plan du vélo) le câble pour le jeu : libcable.so (jni/cable.c), en administrateur, détaché de l'appli ; il lit
       ce qu'iConsole+ reçoit du vélo (tours de pédale) et le sert au jeu sur http://127.0.0.1:8781/flux. D'habitude c'est le lanceur de
       l'icône télé qui le lance ; un 2e lancement ne fait rien (il tourne déjà). Son journal : /data/local/tmp/cable.txt. */
    void lancerCable() {
        new Thread(new Runnable() { public void run() {
            String outil = getApplicationInfo().nativeLibraryDir + "/libcable.so";
            java.util.ArrayList<String> r = racine("chmod 755 " + outil + "; " + outil);
            noter("· câble pour le jeu : " + (r.isEmpty() ? "?" : android.text.TextUtils.join(" | ", r)));
        } }, "cable").start();
    }

    @Override
    protected void onResume() {
        super.onResume();
        devant = true;
        majAdb();
        // (v20) plus d'ouverture du câble toute seule : notre appli volait les réponses du vélo à iConsole+, dont la file d'ordres
        // restait bloquée jusqu'au redémarrage (29/11). Le câble ne s'ouvre plus qu'au bouton « Prendre le câble ».
        etat("Notre appli ne touche pas au câble : iConsole+ marche normalement. « Prendre le câble » seulement pour un essai.");
        new Thread(new Runnable() { public void run() { bilanObservation("observe.txt", "OBSERVATION D'ICONSOLE+", false); } }, "bilan").start();
        noter("· Android " + android.os.Build.VERSION.RELEASE + " (API " + android.os.Build.VERSION.SDK_INT + "), " + android.os.Build.MODEL
            + " · autorisation « par-dessus » : " + (parDessus() ? "oui" : "non"));
    }

    boolean parDessus() { return android.os.Build.VERSION.SDK_INT < 23 || android.provider.Settings.canDrawOverlays(this); }

    void ouvrirReglage(String action, android.net.Uri donnee) {
        try {
            android.content.Intent i = new android.content.Intent(action);
            if (donnee != null) i.setData(donnee);
            i.addFlags(android.content.Intent.FLAG_ACTIVITY_NEW_TASK);
            startActivity(i);
        } catch (Exception e) { noter("! ce réglage ne s'ouvre pas : " + e.getClass().getSimpleName()); }
    }

    @Override
    protected void onPause() {
        super.onPause();
        devant = false;
    }

    /* (29/11, « faux Kinomap ») l'appli ne garde plus le câble quand elle n'est plus à l'écran : iConsole+ le reprend sans être gêné
       (le 29/11, l'essai laissé ouvert derrière avait bloqué le FTMS jusqu'au redémarrage) */
    @Override
    protected void onStop() {
        super.onStop();
        fermer();
    }

    @Override
    protected void onDestroy() { fermer(); super.onDestroy(); }

    /* les ports série qui existent sur cet écran, et si l'appli a le droit d'y lire et d'y écrire */
    void chercherPorts() {
        java.util.ArrayList<String> l = new java.util.ArrayList<>();
        java.io.File[] f = new java.io.File("/dev").listFiles();
        StringBuilder sb = new StringBuilder();
        if (f != null) for (java.io.File x : f) {
            String n = x.getName();
            if (n.startsWith("ttyS") || n.startsWith("ttyUSB") || n.startsWith("ttyACM") || n.startsWith("ttyMT") || n.startsWith("ttyHS") || n.startsWith("ttyAMA") || n.startsWith("ttyFIQ") || n.startsWith("ttyGS")) {
                l.add(x.getPath());
                sb.append(n).append(x.canRead() && x.canWrite() ? "" : " (interdit)").append("  ");
            }
        }
        java.util.Collections.sort(l);
        if (!l.contains(PORT)) l.add(0, PORT);
        ports = l.toArray(new String[0]);
        iPort = l.indexOf(PORT);
        noter("· ports de l'écran : " + (sb.length() > 0 ? sb : "aucun visible"));
    }

    void portSuivant() {
        if (ports.length == 0) return;
        fermer();
        iPort = (iPort + 1) % ports.length;
        PORT = ports[iPort];
        bPort.setText("Port : " + PORT);
        octets = 0; bruts.setLength(0);
        ouvrir();
    }

    /* ---------------- le port ---------------- */
    void ouvrir() {
        if (fd >= 0 || espion) return;
        int r;
        if (mode == 1) r = Serie.ouvrirEspion(PORT);          // sans toucher aux réglages laissés par iConsole+
        else if (mode == 2) r = ouvrirCommeIConsole();        // avec la bibliothèque d'iConsole+
        else try { r = Serie.ouvrir(PORT, BAUDS); } catch (Throwable t) { etat("La partie en C ne se charge pas : " + t); return; }
        if (r < 0) {
            etat("Impossible d'ouvrir " + PORT + " (code " + r + (r == -13 ? " : permission refusée" : r == -2 ? " : port introuvable" : "") + ").");
            noter("! ouverture refusée, code " + r);
            return;
        }
        fd = r;
        noter("· OUVERTURE : " + MODES[mode]);
        etat("Port " + PORT + " ouvert à " + BAUDS + " bauds. Pédale : la cadence doit bouger. Sinon, touche « Démarrer ». Puis + et − du guidon.");
        noter("· port ouvert");
        lecture = true;
        new Thread(new Runnable() { public void run() { lire(); } }, "lecture du vélo").start();
        if (sansQuestions) { noter("· (sans nos 7 questions)"); return; }   // (v28)
        // comme l'appli du fabricant au démarrage : ce que le vélo sait faire, l'arrêt, le mode normal
        questions();
        // (v10) plus d'« arrêter » ni de « mode 0 » à l'ouverture : ils pouvaient couper la séance lancée par iConsole+ (le vélo ne parle qu'en séance)
        ui.postDelayed(new Runnable() { public void run() {
            String b = reponses > 0 ? "OUI : le vélo a répondu " + reponses + " fois à nos questions." : "NON : le vélo n'a répondu à aucune de nos 7 questions.";
            noter("· BILAN : " + b); etat("Port ouvert. " + b + " Pédale, « Démarrer », puis « Niveau + » : ça durcit ?");
        } }, 2500);
    }

    void fermer() {
        lecture = false;
        int f = fd;
        fd = -1;
        if (f >= 0) { Serie.fermer(f); noter("· port fermé"); }
        if (fdFly != null) { try { portFly.close(fdFly); } catch (Throwable t) { } fdFly = null; }
    }

    void lire() {
        byte[] tampon = new byte[256];
        while (lecture && fd >= 0) {
            int n = Serie.lireAttente(fd, tampon, 100);
            if (n < 0) { noter("! lecture : code " + n); try { Thread.sleep(300); } catch (InterruptedException e) { return; } continue; }
            if (n == 0) continue;
            octets += n;
            final StringBuilder h = new StringBuilder();
            for (int k = 0; k < n; k++) h.append(String.format(Locale.ROOT, "%02X ", tampon[k] & 0xFF));
            ui.post(new Runnable() { public void run() {
                bruts.append(h); if (bruts.length() > 150) bruts.delete(0, bruts.length() - 150);
                tBruts.setText("Octets reçus : " + octets + " · réponses du vélo (hors touches) : " + reponses + "   derniers : " + bruts);
            } });
            recu.write(tampon, 0, n);
            decouper();
        }
    }

    /* les trames : F0, commande, longueur, données, somme */
    void decouper() {   // (seul le fil de lecture remplit et vide « recu »)
        byte[] b = recu.toByteArray();
        int i = 0;
        while (i < b.length) {
            if ((b[i] & 0xFF) != 0xF0) { i++; continue; }
            if (i + 3 > b.length) break;
            int len = b[i + 2] & 0xFF, total = len + 4;
            if (len > 60) { i++; continue; }
            if (i + total > b.length) break;
            int somme = 0;
            for (int k = 0; k < total - 1; k++) somme += b[i + k];
            if ((somme & 0xFF) != (b[i + total - 1] & 0xFF)) { i++; continue; }
            byte[] t = new byte[total];
            System.arraycopy(b, i, t, 0, total);
            recue(t);
            i += total;
        }
        recu.reset();
        if (b.length - i < 512) recu.write(b, i, b.length - i);   // le début d'une trame pas encore arrivée en entier (au-delà : du bruit)
    }

    void recue(final byte[] t) {
        final int cmd = t[1] & 0xFF;
        ui.post(new Runnable() { public void run() {
            trames++;
            if (cmd == 0xD1 && t.length >= 12) {          // tours de pédale (3 octets), cadence (2), cœur (1)
                tours = u(t[5]) << 16 | u(t[6]) << 8 | u(t[7]);
                cadence = u(t[8]) << 8 | u(t[9]);
                coeur = u(t[10]);
                derniereD1 = System.currentTimeMillis();
                if (trames % 10 == 1) noter("← " + hex(t) + "  (tours " + tours + ", cadence " + cadence + ", cœur " + coeur + ")");
            } else {
                if (cmd == 0xD2 || cmd == 0xA5 || cmd == 0xD8) niveauVelo = u(t[3]);
                if (cmd == 0xE8 || cmd == 0xA5) {   // une touche du guidon (E8), ou le niveau changé par les boutons (A5)
                    appuis++;
                    tGuidon.setText("Guidon : " + appuis + " appui(s) · dernier : " + (cmd == 0xE8 ? "touche " + u(t[3]) : "niveau " + u(t[3]) + " (boutons)"));
                }
                if (cmd == 0xD7) { d7++; if (d7 == 1) noter("← " + hex(t) + "  (D7, envoyé tout seul chaque seconde : les suivants sont seulement comptés)"); }
                else if (cmd != 0xE8) { reponses++; noter("← " + hex(t) + "  " + nom(cmd, t)); }
                else if (appuis < 2) noter("← " + hex(t) + "  " + nom(cmd, t) + " (les suivantes sont seulement comptées)");
            }
            majChiffres();
        } });
    }

    /* ---------------- envoyer ---------------- */
    void envoyer(int cmd, int... donnees) {
        byte[] t = new byte[donnees.length + 4];
        t[0] = (byte) 0xF0; t[1] = (byte) cmd; t[2] = (byte) donnees.length;
        for (int k = 0; k < donnees.length; k++) t[3 + k] = (byte) donnees[k];
        int somme = 0;
        for (int k = 0; k < t.length - 1; k++) somme += t[k];
        t[t.length - 1] = (byte) somme;
        if (fd < 0) { noter("! pas envoyé (port fermé) : " + hex(t)); return; }
        long t0 = System.currentTimeMillis();
        int r = Serie.ecrire(fd, t);
        long duree = System.currentTimeMillis() - t0;
        noter("→ " + hex(t) + "  " + nomEnvoi(cmd, donnees) + (r < 0 ? "  ! écriture refusée, code " + r : "") + (duree > 100 ? "  ! bloqué " + duree + " ms" : ""));
    }

    /* (v24) passer le vélo dans un mode, comme la page FTMS d'iConsole+ (E0 02) : on prend le câble s'il ne l'est pas */
    void modeVelo(final int v) {
        if (fd < 0) ouvrir();
        if (fd < 0) return;
        noter("· MODE DU VÉLO " + v + (v == 2 ? " : ensuite, relie le téléphone (« Tester le vélo ») et change la pente : D8 et D2 doivent arriver ici, et ça doit durcir" : ""));
        ui.postDelayed(new Runnable() { public void run() { envoyer(0xE0, v); } }, 900);
    }

    /* (v28) l'essai qui tranche. Les observations du 30/11 : le Bluetooth FTMS est celui du boîtier du vélo (l'écran n'annonce rien),
       et la page FTMS d'iConsole+ ne fait qu'une chose en s'ouvrant : un B0 00 (ou un E0 02) sur le câble. Nous, le vélo ne nous a
       jamais répondu ; mais iConsole+ lit le câble en continu et prend les réponses avant nous. Donc : on GÈLE iConsole+ (kill -STOP,
       il ne lit plus, rien n'est perdu), on prend le câble sans nos 7 questions, B0 00 seul ; à 40 s E0 02 ; pendant ce temps la
       tablette cherche le vélo ; à 90 s on lâche le câble et iConsole+ repart (kill -CONT). */
    boolean sansQuestions = false;
    volatile String pidGele = null;
    void essaiSansIConsole() {
        if (pidGele != null) { noter("· l'essai tourne déjà"); return; }
        new Thread(new Runnable() { public void run() {
            java.util.ArrayList<String> p = racine("pidof com.iconsole.tft");
            final String pid = p.isEmpty() ? "" : p.get(0).trim().split("\\s+")[0];
            if (!pid.matches("\\d+")) { noter("! iConsole+ ne tourne pas"); return; }
            noter("· ESSAI SANS ICONSOLE+ : iConsole+ (pid " + pid + ") gelé, il ne lit plus le câble : " + android.text.TextUtils.join(" | ", racine("kill -STOP " + pid + "; echo gel $?; grep State /proc/" + pid + "/status")));
            pidGele = pid;
            etat("iConsole+ gelé. Cherche le vélo avec la tablette pendant 90 s (« Relier le vélo »), puis pédale et change la pente.");
            final int r0 = reponses;
            // (v30) le câble d'iConsole+ lui-même, /dev/ttyS1 (jusqu'ici nous ouvrions /dev/ttyS3, peut-être une autre ligne)
            noter("· les câbles : " + android.text.TextUtils.join(" | ", racine("ls -l /dev/ttyS*; ls -l /proc/" + pid + "/fd | grep tty")));
            ui.post(new Runnable() { public void run() {
                fermer(); sansQuestions = true; mode = 0; PORT = "/dev/ttyS1"; bPort.setText("Port : " + PORT); ouvrir(); sansQuestions = false;
                noter("· notre câble : " + android.text.TextUtils.join(" | ", racine("ls -l /proc/" + android.os.Process.myPid() + "/fd | grep tty")));
                ui.postDelayed(new Runnable() { public void run() { envoyer(0xB0, 0); } }, 500);
                ui.postDelayed(new Runnable() { public void run() {
                    noter("· après B0 00 sur /dev/ttyS1 : " + (reponses - r0) + " réponse(s) du vélo"); } }, 2500);
                ui.postDelayed(new Runnable() { public void run() {   // 30 s : avec la bibliothèque d'iConsole+, sur /dev/ttyS1
                    noter("· 30 s : on rouvre /dev/ttyS1 avec la bibliothèque d'iConsole+, puis B0 00");
                    fermer(); sansQuestions = true; mode = 2; ouvrir(); sansQuestions = false; mode = 0;
                    ui.postDelayed(new Runnable() { public void run() { envoyer(0xB0, 0); } }, 500);
                    ui.postDelayed(new Runnable() { public void run() {
                        noter("· après B0 00 (bibliothèque d'iConsole+) : " + (reponses - r0) + " réponse(s) du vélo en tout"); } }, 2500);
                } }, 30000);
                ui.postDelayed(new Runnable() { public void run() { noter("· 60 s : on essaie E0 02"); envoyer(0xE0, 2); } }, 60000);
                ui.postDelayed(new Runnable() { public void run() {
                    noter("· FIN DE L'ESSAI : " + (reponses - r0) + " réponse(s) du vélo en tout, " + trames + " trames, niveau du vélo " + niveauVelo);
                    reveillerIConsole(); } }, 90000);
            } });
        } }, "essai sans iConsole+").start();
    }

    void reveillerIConsole() {
        fermer();
        final String pid = pidGele;
        pidGele = null;
        new Thread(new Runnable() { public void run() {
            java.util.ArrayList<String> p = racine("for x in " + (pid != null ? pid : "") + " $(pidof com.iconsole.tft); do kill -CONT $x; done; echo réveil $?");
            noter("· iConsole+ réveillé, câble lâché : " + android.text.TextUtils.join(" | ", p));
            etat("Fini : iConsole+ a repris la main. Envoie le journal à Claude.");
        } }, "réveil").start();
    }

    void questions() {   // ce que l'appli du fabricant demande au démarrage (A1, A3, A7, A8, A9), puis l'état (A4) et le niveau (A5)
        final int[] q = {0xA1, 0xA3, 0xA7, 0xA8, 0xA9, 0xA4, 0xA5};
        for (int k = 0; k < q.length; k++) {
            final int c = q[k];
            ui.postDelayed(new Runnable() { public void run() { envoyer(c); } }, 80L * k);
        }
    }

    void demarrer() {
        envoyer(0xB0, 1);
        ui.postDelayed(new Runnable() { public void run() { envoyer(codeNiveau, niveau); } }, 150);
    }

    int pente = 0, d7 = 0;
    TextView tPente;
    void changerPente(int k) {
        pente = Math.max(-20, Math.min(50, pente + k));
        envoyer(0xEA, 1, pente & 0xFF);
        tPente.setText("PENTE : " + pente);
    }

    void changerNiveau(int k) {
        niveau = Math.max(1, Math.min(NIVEAU_MAX, niveau + k));
        envoyer(codeNiveau, niveau);
        majChiffres();
    }

    /* ---------------- l'écran ---------------- */
    void majChiffres() {
        boolean frais = System.currentTimeMillis() - derniereD1 < 3000;
        tCadence.setText(frais ? String.valueOf(cadence) : "—");
        tTours.setText(tours >= 0 ? String.valueOf(tours) : "—");
        tCoeur.setText(coeur > 0 ? String.valueOf(coeur) : "—");
        tNiveau.setText(niveau + " · " + (niveauVelo >= 0 ? niveauVelo : "?"));
    }

    /* ---------------- (v7) l'espion ----------------
       Notre appli lâche le câble, puis le rouvre sans toucher à ses réglages, et écoute pendant 2 minutes ce que le vélo dit,
       même quand elle n'est plus à l'écran : pendant ce temps, iConsole+ marche normalement (page FTMS, séance, boutons).
       On voit alors si le vélo répond à iConsole+, et l'état du signal CTS pendant qu'iConsole+ lui parle. */
    static volatile boolean espion = false;
    static volatile int fdEspion = -1;
    static volatile boolean ecrireFichier = false;

    void espionner() {
        if (espion) { noter("· l'espion tourne déjà"); return; }
        fermer();
        int r = Serie.ouvrirEspion(PORT);
        if (r < 0) { noter("! espion : ouverture refusée, code " + r); return; }
        fdEspion = r;
        espion = true;
        new java.io.File(getFilesDir(), "espion.txt").delete();
        ecrireFichier = true;
        int[] g = Serie.reglages(r);
        if (g != null) noter("· RÉGLAGES LAISSÉS PAR ICONSOLE+ : contrôle de flux CTS/RTS " + ((g[0] & 0x80000000) != 0 ? "OUI" : "non")
            + " · 2 bits de stop " + ((g[0] & 0x40) != 0 ? "oui" : "non") + " · parité " + ((g[0] & 0x100) != 0 ? "oui" : "non")
            + " · CLOCAL " + ((g[0] & 0x800) != 0 ? "oui" : "non") + " · XON " + ((g[1] & 0x400) != 0 ? "oui" : "non")
            + " · vitesse " + Integer.toHexString(g[4]) + " · VMIN " + g[5] + " VTIME " + g[6]
            + "  [cflag " + Integer.toHexString(g[0]) + " iflag " + Integer.toHexString(g[1]) + " lflag " + Integer.toHexString(g[3]) + "]");
        noter("· ESPION LANCÉ pour 2 min. Va dans iConsole+ (bouton accueil), lance une séance ou la page FTMS, pédale, touche + et − du guidon, puis reviens ici.");
        etat("Espion lancé : va dans iConsole+, pédale, touche + et −, puis reviens ici (dans les 2 minutes).");
        final long fin = System.currentTimeMillis() + 120000;
        new Thread(new Runnable() { public void run() {
            byte[] tampon = new byte[256];
            int ctsAvant = -1;
            long n0 = octets, tCts = 0, tTotal = 0;
            while (espion && System.currentTimeMillis() < fin) {
                int f = fdEspion;
                int n = Serie.lireAttente(f, tampon, 100);
                int m = Serie.signaux(f);
                int cts = m < 0 ? -1 : ((m & 0x020) != 0 ? 1 : 0);
                tTotal++; if (cts == 1) tCts++;
                if (cts != ctsAvant) { noter("· espion : CTS " + (cts == 1 ? "oui" : cts == 0 ? "NON" : "illisible")); ctsAvant = cts; }
                if (n < 0) { noter("! espion : lecture, code " + n); break; }
                if (n == 0) continue;
                octets += n;
                final StringBuilder h = new StringBuilder();
                for (int k = 0; k < n; k++) h.append(String.format(Locale.ROOT, "%02X ", tampon[k] & 0xFF));
                ui.post(new Runnable() { public void run() {
                    bruts.append(h); if (bruts.length() > 150) bruts.delete(0, bruts.length() - 150);
                    tBruts.setText("Octets reçus : " + octets + " · réponses du vélo (hors touches) : " + reponses + "   derniers : " + bruts);
                } });
                recu.write(tampon, 0, n);
                decouper();
            }
            int f = fdEspion;
            fdEspion = -1;
            espion = false;
            if (f >= 0) Serie.fermer(f);
            noter("· FIN DE L'ESPION : " + (octets - n0) + " octet(s) entendus, " + reponses + " réponse(s) du vélo, CTS oui " + (tTotal > 0 ? 100 * tCts / tTotal : 0) + " % du temps.");
            ecrireFichier = false;
            etat("Espion terminé. Prends une photo du journal.");
        } }, "espion").start();
    }

    void revoirEspion() {
        java.io.File f = new java.io.File(getFilesDir(), "espion.txt");
        if (!f.exists()) { etat("Aucun espion enregistré pour l'instant."); return; }
        java.util.ArrayList<String> l = new java.util.ArrayList<>();
        try {
            java.io.BufferedReader r = new java.io.BufferedReader(new java.io.FileReader(f));
            String x; while ((x = r.readLine()) != null) l.add(x);
            r.close();
        } catch (Exception e) { etat("Lecture impossible : " + e); return; }
        journal.clear();
        StringBuilder sb = new StringBuilder("— CE QU'A NOTÉ L'ESPION (" + l.size() + " lignes, de la première à la dernière) —\n");
        for (String x : l) sb.append(x).append('\n');
        tJournal.setText(sb);
        etat("Voici le journal de l'espion" + (espion ? " (il écoute encore)." : ". Prends-le en photo, en faisant défiler s'il est long."));
    }

    final java.util.ArrayList<View> rangees = new java.util.ArrayList<>();

    void envoyerJournal() {
        StringBuilder sb = new StringBuilder("JOURNAL DU VÉLO · " + new Date() + "\ncadence " + cadence + " · tours " + tours + " · cœur " + coeur
            + " · niveau demandé " + niveau + " / vélo " + niveauVelo + " · pente " + pente + " · trames " + trames + " · réponses " + reponses
            + " · appuis " + appuis + " · D7 " + d7 + " · octets " + octets + "\n\n— JOURNAL (du plus ancien au plus récent) —\n");
        java.util.ArrayList<String> l = new java.util.ArrayList<>(journal);
        java.util.Collections.reverse(l);
        for (String x : l) sb.append(x).append('\n');
        java.io.File fo = new java.io.File(getFilesDir(), "observe.txt");
        if (fo.exists()) {
            sb.append("\n— DERNIÈRE OBSERVATION D'ICONSOLE+ (" + new Date(fo.lastModified()) + ") —\n");
            try {   // (v18) le fichier est écrit par l'administrateur : on le lit par lui
                Process q = Runtime.getRuntime().exec(new String[]{"su", "0", "sh", "-c", "cat " + fo.getAbsolutePath() + "; chmod 644 " + fo.getAbsolutePath()});
                java.io.BufferedReader r = new java.io.BufferedReader(new java.io.InputStreamReader(q.getInputStream()));
                String x; int n = 0; while ((x = r.readLine()) != null && n++ < 1500) sb.append(x).append('\n');
                r.close(); q.waitFor();
                if (n == 0) sb.append("(vide)\n");
            } catch (Exception e) { sb.append("(illisible : " + e + ")\n"); }
        }
        java.io.File f = new java.io.File(getFilesDir(), "espion.txt");
        if (f.exists()) {
            sb.append("\n— DERNIER ESPION —\n");
            try {
                java.io.BufferedReader r = new java.io.BufferedReader(new java.io.FileReader(f));
                String x; int n = 0; while ((x = r.readLine()) != null && n++ < 600) sb.append(x).append('\n');
                r.close();
            } catch (Exception e) { sb.append("(illisible)\n"); }
        }
        String h = android.util.Base64.encodeToString(sb.toString().getBytes(java.nio.charset.StandardCharsets.UTF_8),
            android.util.Base64.URL_SAFE | android.util.Base64.NO_WRAP | android.util.Base64.NO_PADDING);
        android.content.Intent i = new android.content.Intent(android.content.Intent.ACTION_VIEW,
            android.net.Uri.parse("https://pathetico.pages.dev/api/envoyer#texte=" + h)).addFlags(android.content.Intent.FLAG_ACTIVITY_NEW_TASK);
        try { startActivity(new android.content.Intent(i).setPackage("com.android.chrome")); }
        catch (Exception e) { try { startActivity(i); } catch (Exception e2) { etat("Pas de navigateur pour envoyer le journal."); } }
    }

    /* ---------------- (v12) trois façons d'ouvrir le câble ----------------
       Le vélo n'entend pas nos ordres, alors qu'il entend ceux d'iConsole+ sur le même câble : on essaie de l'ouvrir comme lui. */
    static final String[] MODES = {"la nôtre", "brute (réglages d'iConsole+)", "bibliothèque d'iConsole+"};
    int mode = 0;
    fly.serialport.uart.SerialPort portFly;
    java.io.FileDescriptor fdFly;

    int ouvrirCommeIConsole() {
        try {
            String dossier = getPackageManager().getApplicationInfo("com.iconsole.tft", 0).nativeLibraryDir;
            java.io.File so = new java.io.File(dossier, "libFly_SerialPort2.so");
            noter("· bibliothèque d'iConsole+ : " + so + (so.canRead() ? "" : " (illisible)") + " · notre appli en " + (android.os.Process.is64Bit() ? "64" : "32") + " bits");
            try { System.load(so.getAbsolutePath()); }
            catch (Throwable t) {   // pas le droit de la charger d'où elle est : on la copie chez nous
                noter("· chargement direct refusé (" + t.getMessage() + "), copie chez nous");
                java.io.File copie = new java.io.File(getFilesDir(), "libFly_SerialPort2.so");
                java.io.InputStream in = new java.io.FileInputStream(so);
                java.io.OutputStream out = new java.io.FileOutputStream(copie);
                byte[] b = new byte[8192]; int n; while ((n = in.read(b)) > 0) out.write(b, 0, n);
                in.close(); out.close();
                System.load(copie.getAbsolutePath());
            }
            String paquet = getPackageName();
            byte[] h = java.security.MessageDigest.getInstance("MD5").digest((paquet + "speng2021").getBytes("UTF-8"));
            StringBuilder id = new StringBuilder();
            for (byte x : h) id.append(String.format(Locale.ROOT, "%02x", x & 0xFF));
            portFly = new fly.serialport.uart.SerialPort(new fly.serialport.uart.DeviceInfo(id.toString(), paquet));
            fdFly = portFly.open(PORT, BAUDS, 0);
            if (fdFly == null) { noter("! la bibliothèque refuse d'ouvrir le câble"); return -1002; }
            return android.os.ParcelFileDescriptor.dup(fdFly).detachFd();   // le même câble, vu comme un numéro : le reste de l'appli s'en sert
        } catch (Throwable t) {
            noter("! bibliothèque d'iConsole+ : " + t);
            return -1003;
        }
    }

    /* (v13) le diagnostic : des commandes qui ne font que LIRE, lancées avec les droits d'administrateur (su) si l'écran les donne,
       sinon sans : qui a le câble ouvert, ses droits, les compteurs du noyau, la sécurité d'Android. Tout part dans le journal. */
    static final String DIAG = "id; getenforce; ls -lZ /dev/ttyS3; ls -l /system/bin/su /system/xbin/su /sbin/su 2>&1; "
        + "grep -E 'tx:|rx:' /proc/tty/driver/serial 2>&1 | head -8; "
        + "for p in /proc/[0-9]*; do if ls -l $p/fd 2>/dev/null | grep -q ttyS3; then echo \"ttyS3 ouvert par $(cat $p/cmdline | tr '\\0' ' ') (pid ${p#/proc/})\"; fi; done; "
        + "dmesg 2>&1 | grep -iE 'ttyS3|serial|uart|rs485' | tail -8; getprop ro.build.fingerprint";

    /* (v14) on sait que « su 0 » marche sans rien demander (diagnostic du 29/11) : diagnostic poussé, toujours en lecture seule,
       sauf nos propres questions au vélo, envoyées entre deux relevés des compteurs pour voir si elles partent bien sur ttyS1 */
    /* (v15) troisième diagnostic (root, lecture seule) : le boîtier « BSK » de l'écran (réglages bsk_misc, dont « cmode » qu'un script
       règle au démarrage), les scripts et services du système qui parlent du câble, les programmes du fabricant, et ce qu'iConsole+
       a écrit dans le journal d'Android (ses réglages du vélo : contrôle manuel…). Le journal part tout seul à Claude à la fin. */
    static final String DIAG3 = "B=/sys/devices/platform/soc/soc:bsk_misc; for f in $B/*; do [ -f $f ] && echo \"$(basename $f) = $(cat $f 2>&1 | head -c 120)\"; done; "
        + "find /sys -iname '*cmode*' 2>/dev/null | head -5; for f in $(find /sys -iname '*cmode*' 2>/dev/null | head -3); do echo \"$f = $(cat $f 2>&1)\"; done; "
        + "P=$(find /system /vendor /product -name 'preinstall.sh' 2>/dev/null | head -1); echo \"script : $P\"; [ -n \"$P\" ] && grep -vE '^\\s*(#|$)' $P | head -40; "
        + "grep -rlsE 'ttyS|bsk|cmode' /system/etc/init /vendor/etc/init /init*.rc /vendor/etc/init/hw 2>/dev/null | head -8; "
        + "grep -rhsE 'ttyS|cmode|bsk_' /system/etc/init /vendor/etc/init /init*.rc 2>/dev/null | head -20; "
        + "pm list packages 2>/dev/null | grep -iE 'bsk|boqun|changyow|iconsole|ftms|mcu|fly' ; "
        + "ps -A 2>/dev/null | grep -iE 'bsk|boqun|changyow|iconsole|ftms|mcu|serial|uart' ; "
        + "logcat -d -v time 2>/dev/null | grep -iE 'BikeService|BoQun|ConfigInfo|ftms|serial' | tail -25";

    /* (v29) diagnostic 4, en lecture seule : ce qu'iConsole+ et sa bibliothèque du câble contiennent comme textes (fichiers, réglages,
       interrupteurs qu'ils touchent : le vélo l'entend, pas nous, avec les mêmes octets sur le même câble), et qui tient les autres câbles */
    static final String DIAG4 = "P=$(pm path com.iconsole.tft | head -1 | cut -d: -f2); D=$(dirname $P); echo \"appli : $D\"; ls $D $D/lib/arm $D/oat/arm 2>&1 | tr '\\n' ' '; echo; "
        + "for f in $D/lib/arm/*.so; do echo \"== $(basename $f) ($(wc -c < $f) octets)\"; strings -n 5 $f | grep -iE 'tty|/sys|/dev|/proc|gpio|ioctl|enable|power|uart|bsk|cmode|serial|speng|%s|%d' | sort -u | head -60; done; "
        + "V=$(ls $D/oat/arm/*.vdex 2>/dev/null | head -1); echo \"== code d'iConsole+ : $V\"; [ -n \"$V\" ] && strings -n 6 $V | grep -iE 'ttyS|/sys/|/dev/|gpio|uart|setSerial|SerialPort|bsk_|cmode|power_|_en$|enable|echo |persist\\.|sys\\.' | sort -u | head -170; "
        + "echo '== qui tient quel câble'; for p in /proc/[0-9]*; do l=$(ls -l $p/fd 2>/dev/null | grep -oE '/dev/(ttyS|ttyMT|ttyUSB|ttyACM|hidraw|ttyGS)[0-9]*' | sort -u | tr '\\n' ' '); [ -n \"$l\" ] && echo \"$l <- $(cat $p/cmdline | tr '\\0' ' ' | head -c 80) (${p#/proc/})\"; done; "
        + "echo '== réglages'; getprop | grep -iE 'serial|uart|bsk|fly|iconsole|kinomap|ftms|bike' | head -20; "
        + "B=/sys/devices/platform/soc/soc:bsk_misc; for f in $B/*; do [ -f $f ] && echo \"$(basename $f) = $(cat $f 2>&1 | head -c 80)\"; done";

    void diagnostic4() {
        noter("· DIAGNOSTIC 4 (lecture seule) : un instant…");
        etat("Diagnostic 4 en cours (lecture seule)… Le journal partira tout seul.");
        new Thread(new Runnable() { public void run() {
            lancer(new String[]{"su", "0", "sh", "-c", DIAG4 + " 2>&1"}, "4");
            noter("· FIN DU DIAGNOSTIC 4 : le journal part tout seul à Claude");
            ui.postDelayed(new Runnable() { public void run() { envoyerJournal(); } }, 800);
        } }, "diagnostic 4").start();
    }

    static final String COPIE_CAST = "/sdcard/Download/bq-cast-origine.apk";
    void libererTele() {
        noter("· LIBÉRER LA TÉLÉ DU FTMS : copie de BQ Cast, puis on la retire (rien n'est retiré si la copie échoue, ou si c'est une appli du système)");
        new Thread(new Runnable() { public void run() {
            lancer(new String[]{"su", "0", "sh", "-c",
                "P=$(pm path com.boqun.aircast | head -1 | cut -d: -f2); echo \"appli : $P\"; "
                + "[ -z \"$P\" ] && { echo 'BQ Cast n est pas (ou plus) installée : la télé est libre'; exit 0; }; "
                + "dumpsys package com.boqun.aircast | grep -E 'versionName|pkgFlags|codePath' | head -4; "
                + "cp \"$P\" " + COPIE_CAST + " && echo \"copie gardée : " + COPIE_CAST + " ($(wc -c < " + COPIE_CAST + ") octets)\" || { echo 'copie impossible : on ne retire rien'; exit 1; }; "
                + "case \"$P\" in /system/*|/vendor/*|/product/*) echo 'BQ Cast est une appli du système : impossible de la remplacer, on n y touche pas'; exit 1;; esac; "
                + "pm uninstall com.boqun.aircast; echo \"retirée : $?\" 2>&1"}, "télé");
            noter("· Installe maintenant pathetico-tele-ftms.apk : la télé du FTMS ouvrira notre lanceur");
            etat("La télé est libre : installe maintenant pathetico-tele-ftms.apk.");
        } }, "télé").start();
    }

    void remettreTele() {
        noter("· REMETTRE BQ CAST D'ORIGINE : on retire notre lanceur, puis on remet BQ Cast");
        new Thread(new Runnable() { public void run() {
            lancer(new String[]{"su", "0", "sh", "-c",
                "[ -f " + COPIE_CAST + " ] || { echo 'pas de copie de BQ Cast : rien à remettre'; exit 1; }; "
                + "pm uninstall com.boqun.aircast 2>&1; cp " + COPIE_CAST + " /data/local/tmp/bq.apk; pm install -r /data/local/tmp/bq.apk 2>&1; rm /data/local/tmp/bq.apk; "
                + "pm path com.boqun.aircast"}, "remettre la télé");
            etat("BQ Cast d'origine remise (si le journal dit « package: … »).");
        } }, "télé").start();
    }

    void diagnostic() {
        noter("· DIAGNOSTIC 3 : un instant…");
        new Thread(new Runnable() { public void run() {
            lancer(new String[]{"su", "0", "sh", "-c", DIAG3}, "root");
            noter("· FIN DU DIAGNOSTIC : le journal part tout seul à Claude");
            ui.postDelayed(new Runnable() { public void run() { envoyerJournal(); } }, 800);
        } }, "diagnostic").start();
    }

    /* (v22) observer iConsole+ : notre outil « observe » (dans l'appli, libobserve.so) regarde, avec les droits d'administrateur,
       chaque octet qu'iConsole+ écrit et lit sur le câble pendant 3 min ; notre appli lâche le câble avant, pour ne rien lui voler.
       L'outil part TOUT DE SUITE (v21 attendait 5 s dans l'appli : Android tuait l'appli passée derrière iConsole+ avant) et quitte
       le groupe de l'appli : il survit à sa mort. Rien ne part tout seul (ça ouvrait Chrome en pleine séance) : en revenant dans
       l'appli, son bilan s'écrit dans le journal, puis « Envoyer le journal à Claude ». */
    static final int DUREE_OBSERVATION = 180;   // (v23) 3 min : le temps de relier le téléphone à la page FTMS
    void observer() { observer(DUREE_OBSERVATION); }
    void observer(final int secondes) {
        fermer();
        etat("Observation lancée (" + (secondes / 60) + " min) : va dans iConsole+ (séance, ou page FTMS avec la pente changée par le téléphone). Reviens ici par ES Explorateur, puis « Envoyer le journal ».");
        noter("· OBSERVATION : notre appli a lâché le câble. Va dans iConsole+ (bouton accueil), ouvre la page Média une seconde (iConsole+ y "
            + "réécoute le câble), lance une séance (+ et − du guidon) ou la page FTMS (pente changée par le téléphone : « Tester le vélo »), pédale. Reviens ici par "
            + "ES Explorateur (pas par la tuile KINOMAP) et touche « Envoyer le journal à Claude ».");
        new Thread(new Runnable() { public void run() {
            java.util.ArrayList<String> ps = racine("pidof com.iconsole.tft; ps -A -o PID,NAME 2>/dev/null | grep -i iconsole");
            String p = ps.isEmpty() ? "" : ps.get(0).trim().split("\\s+")[0];
            noter("· pid d'iConsole+ : « " + p + " » (ps : " + android.text.TextUtils.join(" | ", ps) + ")");
            if (!p.matches("\\d+")) { noter("! iConsole+ ne tourne pas : ouvre-le une fois, puis recommence"); etat("iConsole+ ne tourne pas : ouvre-le une fois, puis recommence."); return; }
            lancerObserve(p, secondes, null, "observe.txt");
        } }, "observation").start();
    }

    /* (v22) lance l'outil et note chaque étape : la commande, son code de retour, ce qu'il a dit, les premières lignes du fichier */
    void lancerObserve(String pid, int secondes, String motif, String nom) {
        String outil = getApplicationInfo().nativeLibraryDir + "/libobserve.so";
        String sortie = new java.io.File(getFilesDir(), nom).getAbsolutePath();
        String cmd = "chmod 755 " + outil + " 2>/dev/null; " + outil + " " + pid + " " + secondes + (motif != null ? " " + motif : "")
            + " > " + sortie + " 2>&1; echo \"code $?\"; sleep 1; chmod 644 " + sortie;
        noter("· commande (root) : " + cmd);
        java.util.ArrayList<String> r = racine(cmd);
        noter("· l'outil a répondu : " + (r.isEmpty() ? "rien" : android.text.TextUtils.join(" | ", r)));
        try { Thread.sleep(1500); } catch (InterruptedException e) { }
        java.util.ArrayList<String> l = lireRoot(sortie);
        noter("· premières lignes de " + nom + " (" + l.size() + " en tout) :");
        for (int k = 0; k < Math.min(14, l.size()); k++) noter("    " + l.get(k));
    }

    /* (v32) ADB par le Wi-Fi, porte 5555 : allumé avec les droits d'administrateur, éteint par le même chemin */
    TextView tAdb;
    void adbWifi(final boolean ouvrir) {
        tAdb.setText(ouvrir ? "ADB : ouverture…" : "ADB : fermeture…");
        new Thread(new Runnable() { public void run() {
            String cmd = ouvrir
                ? "settings put global adb_enabled 1; setprop service.adb.tcp.port 5555; stop adbd; start adbd"
                : "setprop service.adb.tcp.port -1; stop adbd; start adbd";
            java.util.ArrayList<String> r = racine(cmd);
            noter("· ADB " + (ouvrir ? "OUVERT" : "FERMÉ") + " : " + (r.isEmpty() ? "ok" : android.text.TextUtils.join(" | ", r)));
            try { Thread.sleep(1500); } catch (InterruptedException e) { }
            majAdb();
        } }, "adb").start();
    }

    /* l'adresse de l'écran sur le Wi-Fi et l'état d'ADB, à lire par Kiki pour Claude */
    void majAdb() {
        new Thread(new Runnable() { public void run() {
            String ip = "pas de Wi-Fi";
            try {
                for (java.net.NetworkInterface n : java.util.Collections.list(java.net.NetworkInterface.getNetworkInterfaces())) {
                    if (!n.isUp() || n.isLoopback()) continue;
                    for (java.net.InetAddress a : java.util.Collections.list(n.getInetAddresses()))
                        if (a instanceof java.net.Inet4Address && !a.isLoopbackAddress()) ip = a.getHostAddress();
                }
            } catch (Exception e) {   // sans le droit « Internet », Android refuse cette liste (1/12) : on la lit par ip, en administrateur
                ip = "?";
                for (String l : racine("ip -4 addr show wlan0")) {
                    l = l.trim();
                    if (l.startsWith("inet ")) ip = l.substring(5).split("/")[0];
                }
            }
            java.util.ArrayList<String> p = racine("getprop service.adb.tcp.port; getprop init.svc.adbd");
            String port = p.size() > 0 ? p.get(0).trim() : "";
            String svc = p.size() > 1 ? p.get(1).trim() : "?";
            final String s = "5555".equals(port) && "running".equals(svc)
                ? "ADB OUVERT · adresse : " + ip + ":5555" : "ADB fermé · adresse : " + ip;
            ui.post(new Runnable() { public void run() { tAdb.setText(s); } });
        } }, "adb-etat").start();
    }

    /* une commande avec les droits d'administrateur, sa sortie (erreurs comprises) ligne par ligne */
    static java.util.ArrayList<String> racine(String cmd) {
        java.util.ArrayList<String> l = new java.util.ArrayList<>();
        try {
            Process q = Runtime.getRuntime().exec(new String[]{"su", "0", "sh", "-c", cmd + " 2>&1"});
            java.io.BufferedReader r = new java.io.BufferedReader(new java.io.InputStreamReader(q.getInputStream()));
            String x; while ((x = r.readLine()) != null) l.add(x);
            r.close(); q.waitFor();
        } catch (Exception e) { l.add("(impossible : " + e + ")"); }
        return l;
    }

    /* (v22) l'essai de l'outil, sans le vélo ni iConsole+ : un fil « témoin » de NOTRE appli écrit puis relit un petit fichier
       (temoin.txt) toutes les 0,3 s ; l'outil observe notre appli pendant 12 s en ne suivant que ce fichier. Il doit voir une
       quarantaine d'écritures et autant de lectures : alors on sait qu'il marche sur une appli Android comme iConsole+. */
    volatile boolean temoin = false;
    void essaiObservation() {
        if (temoin) { noter("· l'essai tourne déjà"); return; }
        temoin = true;
        etat("Essai de l'observation (15 s) : ne touche à rien, reste ici.");
        noter("· ESSAI DE L'OBSERVATION : notre appli écrit et relit temoin.txt, l'outil doit le voir (15 s, reste ici)");
        final java.io.File f = new java.io.File(getFilesDir(), "temoin.txt");
        final int[] faits = {0, 0};
        new Thread(new Runnable() { public void run() {
            long fin = System.currentTimeMillis() + 16000;
            byte[] b = new byte[16];
            while (temoin && System.currentTimeMillis() < fin) {
                try {
                    java.io.FileOutputStream o = new java.io.FileOutputStream(f); o.write(new byte[]{(byte) 0xF0, (byte) 0xB1, 0x01, 0x05, (byte) 0xA7}); o.close(); faits[0]++;
                    java.io.FileInputStream i = new java.io.FileInputStream(f); if (i.read(b) > 0) faits[1]++; i.close();
                    Thread.sleep(300);
                } catch (Exception e) { }
            }
        } }, "témoin").start();
        new Thread(new Runnable() { public void run() {
            try { Thread.sleep(1000); } catch (InterruptedException e) { }
            lancerObserve(String.valueOf(android.os.Process.myPid()), 12, "temoin", "observe-essai.txt");
            try { Thread.sleep(13000); } catch (InterruptedException e) { }
            temoin = false;
            noter("· le témoin a fait " + faits[0] + " écritures et " + faits[1] + " lectures");
            String b = bilanObservation("observe-essai.txt", "ESSAI DE L'OBSERVATION", true);
            boolean ok = b != null && b.contains("allée au bout") && !b.contains("PAS allée") && !b.contains(" 0 écritures") && !b.contains(" 0 lectures");
            noter("· VERDICT DE L'ESSAI : " + (ok ? "RÉUSSI, l'outil voit bien ce qu'une appli écrit et lit" : "RATÉ, l'outil ne voit pas tout"));
            etat(ok ? "Essai réussi : l'outil marche. Tu peux lancer « Observer iConsole+ »." : "Essai raté : envoie le journal à Claude.");
        } }, "essai de l'observation").start();
    }

    boolean lancer(String[] cmd, String comment) {
        try {
            Process p = Runtime.getRuntime().exec(cmd);
            java.io.BufferedReader r = new java.io.BufferedReader(new java.io.InputStreamReader(p.getInputStream()));
            java.io.BufferedReader er = new java.io.BufferedReader(new java.io.InputStreamReader(p.getErrorStream()));
            java.util.ArrayList<String> l = new java.util.ArrayList<>();
            String x; while ((x = r.readLine()) != null) l.add(x);
            while ((x = er.readLine()) != null) l.add("(err) " + x);
            int code = p.waitFor();
            if (l.isEmpty() || (code != 0 && l.size() < 2)) { noter("· diagnostic " + comment + " : refusé (code " + code + (l.isEmpty() ? "" : ", " + l.get(0)) + ")"); return false; }
            noter("· diagnostic " + comment + " :");
            for (String y : l) noter("    " + (y.length() > 300 ? y.substring(0, 300) + "…" : y));
            return true;
        } catch (Exception e) { noter("· diagnostic " + comment + " : impossible (" + e.getClass().getSimpleName() + ")"); return false; }
    }

    /* les compteurs du noyau pour chaque port série (octets envoyés « tx » et reçus « rx »), si Android nous laisse les lire */
    void compteurs() {
        try {
            java.io.BufferedReader r = new java.io.BufferedReader(new java.io.FileReader("/proc/tty/driver/serial"));
            String x; while ((x = r.readLine()) != null) if (x.contains("tx:") || x.contains("rx:")) noter("· compteurs " + x.trim());
            r.close();
        } catch (Exception e) { noter("· compteurs du câble illisibles (" + e.getClass().getSimpleName() + ")"); }
    }

    TextView tCable;
    void majCable() {
        if (tCable == null) return;
        int f = fd;
        if (espion) { tCable.setText("Câble : l'espion écoute (iConsole+ garde la main)"); return; }
        if (f < 0) { tCable.setText("Câble : fermé"); return; }
        int q = Serie.enAttente(f), m = Serie.signaux(f);
        tCable.setText("Câble : " + (q < 0 ? "file d'envoi illisible (" + q + ")" : q + " octet(s) coincés en attente d'envoi")
            + (m < 0 ? " · signaux illisibles (" + m + ")" : " · « vas-y » du vélo (CTS) : " + ((m & 0x020) != 0 ? "oui" : "NON")
            + " · DSR " + ((m & 0x100) != 0 ? "oui" : "non") + " · RTS " + ((m & 0x004) != 0 ? "oui" : "non") + " · DTR " + ((m & 0x002) != 0 ? "oui" : "non")));
    }

    void etat(final String s) { ui.post(new Runnable() { public void run() { tEtat.setText(s); } }); }

    void noter(final String s) {
        final String l = new SimpleDateFormat("HH:mm:ss", Locale.FRANCE).format(new Date()) + "  " + s;
        if (ecrireFichier) {
            try { java.io.FileWriter w = new java.io.FileWriter(new java.io.File(getFilesDir(), "espion.txt"), true); w.write(l + "\n"); w.close(); } catch (Exception e) { }
        }
        // (v22) le journal est aussi gardé dans un fichier : il survit quand Android tue l'appli passée derrière iConsole+
        synchronized (FICHIER_JOURNAL) {
            try {
                java.io.File f = new java.io.File(getFilesDir(), FICHIER_JOURNAL);
                java.io.FileWriter w = new java.io.FileWriter(f, true); w.write(l + "\n"); w.close();
                if (f.length() > 400000) {   // trop long : on garde les 1 500 dernières lignes
                    java.util.ArrayList<String> t = lignes(f);
                    java.io.FileWriter w2 = new java.io.FileWriter(f, false);
                    for (String x : t.subList(Math.max(0, t.size() - 1500), t.size())) w2.write(x + "\n");
                    w2.close();
                }
            } catch (Exception e) { }
        }
        ui.post(new Runnable() { public void run() {
            journal.addFirst(l);
            while (journal.size() > 600) journal.removeLast();
            StringBuilder sb = new StringBuilder();
            for (String x : journal) sb.append(x).append('\n');
            tJournal.setText(sb);
        } });
    }

    static final String FICHIER_JOURNAL = "journal.txt";

    static java.util.ArrayList<String> lignes(java.io.File f) {
        java.util.ArrayList<String> l = new java.util.ArrayList<>();
        try {
            java.io.BufferedReader r = new java.io.BufferedReader(new java.io.FileReader(f));
            String x; while ((x = r.readLine()) != null) l.add(x);
            r.close();
        } catch (Exception e) { }
        return l;
    }

    /* (v22) au démarrage : les 600 dernières lignes du journal gardé, avant tout le reste */
    void relireJournal() {
        java.util.ArrayList<String> l = lignes(new java.io.File(getFilesDir(), FICHIER_JOURNAL));
        journal.clear();
        for (String x : l.subList(Math.max(0, l.size() - 600), l.size())) journal.addFirst(x);
        StringBuilder sb = new StringBuilder();
        for (String x : journal) sb.append(x).append('\n');
        tJournal.setText(sb);
    }

    /* (v22) lit un fichier écrit par l'administrateur (l'outil d'observation) */
    static java.util.ArrayList<String> lireRoot(String chemin) {
        java.util.ArrayList<String> l = new java.util.ArrayList<>();
        try {
            Process q = Runtime.getRuntime().exec(new String[]{"su", "0", "cat", chemin});
            java.io.BufferedReader r = new java.io.BufferedReader(new java.io.InputStreamReader(q.getInputStream()));
            String x; while ((x = r.readLine()) != null) l.add(x);
            r.close(); q.waitFor();
        } catch (Exception e) { l.add("(illisible : " + e + ")"); }
        return l;
    }

    /* (v22) le bilan d'une observation dans le journal : combien d'écritures, de lectures, si elle est allée au bout ; une seule fois
       par fichier (sauf « toujours »), pour qu'en revenant dans l'appli on sache tout de suite si l'observation a marché */
    String bilanObservation(String nom, String titre, boolean toujours) {
        java.io.File f = new java.io.File(getFilesDir(), nom);
        java.util.ArrayList<String> l = lireRoot(f.getAbsolutePath());
        if (l.isEmpty()) return null;
        long quand = f.lastModified();
        android.content.SharedPreferences p = getSharedPreferences("observe", MODE_PRIVATE);
        if (!toujours && p.getLong(nom, 0) == quand) return null;
        p.edit().putLong(nom, quand).apply();
        int ecrit = 0, lu = 0, ioctl = 0, points = 0; boolean fin = false;
        for (String x : l) {
            if (x.contains("ÉCRIT")) ecrit++;
            else if (x.contains(" LU ")) lu++;
            else if (x.contains("IOCTL")) ioctl++;
            else if (x.startsWith("· ") && x.contains(" s : ")) points++;
            if (x.contains("fin de l'observation")) fin = true;
        }
        String b = titre + " (" + new Date(quand) + ") : " + l.size() + " lignes, " + ecrit + " écritures, " + lu + " lectures, "
            + ioctl + " ioctl, " + points + " points d'étape, " + (fin ? "allée au bout" : "PAS allée au bout (arrêtée en route, ou encore en cours)");
        noter("· BILAN " + b);
        for (int k = 0; k < Math.min(12, l.size()); k++) noter("    " + l.get(k));
        return b;
    }

    void copier() {
        StringBuilder sb = new StringBuilder("ESSAI DU VÉLO · " + new Date() + "\ncadence " + cadence + " · tours " + tours + " · cœur " + coeur
            + " · niveau " + niveau + " / vélo " + niveauVelo + " · trames reçues " + trames + "\n");
        for (String x : journal) sb.append(x).append('\n');
        ClipboardManager c = (ClipboardManager) getSystemService(CLIPBOARD_SERVICE);
        if (c != null) c.setPrimaryClip(ClipData.newPlainText("essai du vélo", sb));
        etat("Journal copié.");
    }

    static String nom(int cmd, byte[] t) {
        switch (cmd) {
            case 0xD0: case 0xA4: return "(état : " + u(t[3]) + ")";
            case 0xD2: return "(niveau du vélo : " + u(t[3]) + ")";
            case 0xA5: return "(niveau, boutons : " + u(t[3]) + ")";
            case 0xD8: return "(niveau demandé en Bluetooth : " + u(t[3]) + ")";
            case 0xD4: return "(inclinaison : " + u(t[3]) + ")";
            case 0xD5: return "(ventilateur : " + u(t[3]) + ")";
            case 0xD6: return "(mode confirmé)";
            case 0xE8: return "(touche : " + u(t[3]) + ")";
            case 0xE6: return "(mode du vélo confirmé : " + hex(t) + ")";
            case 0xD9: return "(D9 : " + hex(t) + ")";
            case 0xA3: return "(niveau max du vélo : " + u(t[3]) + ")";
            case 0xA7: return t.length > 9 ? "(CONTRÔLE MANUEL : " + (u(t[8]) == 1 ? "OUI, le vélo choisit lui-même sa résistance" : "non") + " · inclinaison " + (u(t[5]) == 1 ? "oui" : "non") + ")" : "(réglages)";
            case 0xA8: return "(FTMS : " + (u(t[3]) == 1 ? "oui" : "non") + ")";
            case 0xA9: return "(PENTE : " + (u(t[3]) == 1 ? "oui, le vélo suit une pente" : "non") + ")";
            case 0xA1: return "(identité du vélo)";
            default: return "";
        }
    }

    static String nomEnvoi(int cmd, int[] d) {
        switch (cmd) {
            case 0xB0: return d.length > 0 ? new String[]{"(arrêter)", "(démarrer)", "(pause)", "(Bluetooth allumé)", "(Bluetooth éteint)"}[Math.min(4, d[0])] : "";
            case 0xB1: case 0xB2: return "(niveau " + (d.length > 0 ? d[0] : "?") + ", code " + Integer.toHexString(cmd).toUpperCase(Locale.ROOT) + ")";
            case 0xB4: return "(mode " + (d.length > 0 ? d[0] : "?") + ")";
            case 0xEA: return "(pente " + (d.length > 1 ? (byte) d[1] : "?") + ")";
            case 0xE0: return "(mode du vélo " + (d.length > 0 ? d[0] : "?") + (d.length > 0 && d[0] == 2 ? " : Bluetooth FTMS, comme la page FTMS d'iConsole+" : "") + ")";
            default: return "(question)";
        }
    }

    static int u(byte x) { return x & 0xFF; }

    static String hex(byte[] t) {
        StringBuilder sb = new StringBuilder();
        for (byte x : t) sb.append(String.format(Locale.ROOT, "%02X ", x & 0xFF));
        return sb.toString().trim();
    }

    /* ---------------- petits outils d'écran ---------------- */
    TextView texte(String s, int taille, int couleur) {
        TextView t = new TextView(this);
        t.setText(s);
        t.setTextSize(taille);
        t.setTextColor(couleur);
        return t;
    }

    TextView bloc(LinearLayout ligne, String etiquette) {
        LinearLayout b = new LinearLayout(this);
        b.setOrientation(LinearLayout.VERTICAL);
        b.setGravity(Gravity.CENTER_HORIZONTAL);
        b.setPadding(8, 12, 8, 12);
        b.addView(texte(etiquette, 14, Color.rgb(0xF8, 0xC8, 0x38)));
        TextView v = texte("—", 54, Color.WHITE);
        v.setTypeface(Typeface.DEFAULT_BOLD);
        b.addView(v);
        ligne.addView(b, new LinearLayout.LayoutParams(0, -2, 1f));
        return v;
    }

    Button bouton(LinearLayout ligne, String s, View.OnClickListener l) {
        Button b = new Button(this);
        b.setText(s);
        b.setTextSize(15);
        b.setAllCaps(false);
        b.setOnClickListener(l);
        ligne.addView(b, new LinearLayout.LayoutParams(0, -2, 1f));
        return b;
    }
}
