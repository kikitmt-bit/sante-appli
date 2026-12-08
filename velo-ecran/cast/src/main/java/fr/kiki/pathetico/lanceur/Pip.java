package fr.kiki.pathetico.lanceur;

import android.app.ActivityManager;
import android.content.Context;

import java.util.ArrayList;
import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/* (7/12, Kiki) la vidéo en petite fenêtre pendant Pathetico. Les applis vidéo ne passent pas d'elles-mêmes en petite fenêtre sur
   l'écran du vélo (essai du 7/12 : SmartTube s'arrête à l'accueil) ; Android sait les y forcer (« am stack
   move-top-activity-to-pinned-stack »), avec les droits administrateur du lanceur : SmartTube et Stremio oui, S0undTV et Kodi non
   (ils ne déclarent pas la petite fenêtre, Android refuse). Les tâches se lisent dans « am stack list ». */
final class Pip {
    private Pip() {}

    /** Les jeux ouverts en plein écran par le lanceur (activité web de confiance de Chrome). */
    static final String JEU = "com.android.chrome/org.chromium.chrome.browser.customtabs.CustomTabActivity";
    /** Un onglet ordinaire de Chrome (essais depuis le PC). */
    static final String ONGLET = "com.android.chrome/org.chromium.chrome.browser.ChromeTabbedActivity";
    /** La petite fenêtre : centrée en haut, en 16:9 (640 × 360), dans la place que l'écran de course de Pathetico lui laisse entre le temps et la vitesse (7/12). */
    static final String[] COIN = {"640", "14", "1280", "374"};

    static final class Tache { int pile, id; String haut, bornes; boolean coin; }   // coin : dans la petite fenêtre (sa pile ne part pas de [0,0])

    static String racine(String... commande) throws Exception {
        List<String> args = new ArrayList<>();
        args.add("su"); args.add("0");
        for (String a : commande) args.add(a);
        Process p = new ProcessBuilder(args).redirectErrorStream(true).start();
        try (java.io.BufferedReader in = new java.io.BufferedReader(new java.io.InputStreamReader(p.getInputStream()))) {
            StringBuilder out = new StringBuilder(); String ligne;
            while ((ligne = in.readLine()) != null) out.append(ligne).append('\n');
            if (p.waitFor() != 0 || out.indexOf("Exception") >= 0) throw new Exception(out.toString().trim());
            return out.toString();
        } finally { p.destroy(); }
    }

    /** Les tâches, de la plus en avant à la plus en arrière. */
    static List<Tache> taches() {
        List<Tache> l = new ArrayList<>();
        Pattern pile = Pattern.compile("^Stack id=(\\d+) bounds=(\\S+)"), tache = Pattern.compile("^taskId=(\\d+): .*topActivity=ComponentInfo\\{([^}]+)\\}");
        int p = -1; boolean coin = false; String bornes = "";
        try {
            for (String x : racine("am", "stack", "list").split("\n")) {
                x = x.trim();
                Matcher m = pile.matcher(x);
                if (m.find()) { p = Integer.parseInt(m.group(1)); bornes = m.group(2); coin = !bornes.startsWith("[0,0]"); continue; }
                m = tache.matcher(x);
                if (m.find()) { Tache t = new Tache(); t.pile = p; t.coin = coin; t.bornes = bornes; t.id = Integer.parseInt(m.group(1)); t.haut = m.group(2); l.add(t); }
            }
        } catch (Exception e) { android.util.Log.w("Pip", "am stack list : " + e.getMessage()); }
        return l;
    }

    static Tache premiere(String debut) {
        for (Tache t : taches()) if (t.haut.startsWith(debut)) return t;
        return null;
    }

    /** Le jeu en cours : le plein écran du lanceur, sinon un onglet de Chrome. */
    static Tache jeu() {
        Tache t = premiere(JEU);
        return t != null ? t : premiere(ONGLET);
    }

    /** Ferme les jeux plein écran restés derrière (une seule page de jeu à la fois : l'écran n'a que 2 Go). */
    static void fermerJeux() {
        for (Tache t : taches()) if (t.haut.startsWith(JEU)) try { racine("am", "stack", "remove", "" + t.pile); } catch (Exception e) {}
    }

    /** Réduit l'appli vidéo dans un coin. Faux si elle ne peut pas (pas encore de vidéo lancée, ou appli qui refuse). */
    static boolean reduire(String paquet) { return reduire(paquet, COIN); }
    /** (8/12) Pareil, aux bornes données (le résumé NBA : 1200 × 675 centré en haut). */
    static boolean reduire(String paquet, String[] b) {
        Tache t = premiere(paquet + "/");
        if (t == null) return false;
        try {
            racine("am", "stack", "move-top-activity-to-pinned-stack", "" + t.pile, b[0], b[1], b[2], b[3]);
        } catch (Exception e) { return false; }
        return true;
    }

    /** Pose la petite fenêtre dans notre coin. Android la met d'abord en bas à droite, sur « Fin » et les vitesses du jeu, et l'y
        renvoie encore quand le jeu repasse devant (essais du 7/12 : elle annonce un instant nos bornes puis repart) : à appeler une fois
        le jeu devant ; on vérifie pendant ~3 s et on la replace si besoin. */
    static void placer(String paquet) { placer(paquet, COIN); }
    static void placer(String paquet, String[] COIN) {
        String voulu = "[" + COIN[0] + "," + COIN[1] + "]";
        int bons = 0;
        for (int essai = 0; essai < 8 && bons < 2; essai++) {
            android.os.SystemClock.sleep(400);
            for (Tache x : taches()) if (x.coin && x.haut.startsWith(paquet + "/")) {
                if (x.bornes.startsWith(voulu)) { bons++; continue; }
                bons = 0;
                try { racine("am", "stack", "resize", "" + x.pile, COIN[0], COIN[1], COIN[2], COIN[3]); } catch (Exception e) {}
            }
        }
    }

    /** Ramène une tâche devant (permission REORDER_TASKS). Android refuse tout changement d'appli pendant 5 s après la touche accueil
        (« Task to front request … stopped », essai du 7/12) : on réessaie toutes les 0,7 s, 8 s au plus. À appeler hors du fil de l'écran. */
    static boolean devant(Context c, Tache t) {
        android.util.Log.i("Pip", "devant " + (t == null ? "aucune tâche" : t.id + " pile " + t.pile));
        if (t == null) return false;
        ActivityManager am = (ActivityManager) c.getSystemService(Context.ACTIVITY_SERVICE);
        for (int essai = 0; essai < 12; essai++) {
            try { am.moveTaskToFront(t.id, 0); } catch (RuntimeException e) { return false; }
            android.os.SystemClock.sleep(700);
            List<Tache> l = taches();
            Tache haut = null;
            for (Tache x : l) if (!x.coin) { haut = x; break; }
            if (haut == null || haut.id == t.id) return true;
            if (premiereId(l, t.id) == null) return false;   // la tâche a disparu entre-temps
        }
        return false;
    }

    private static Tache premiereId(List<Tache> l, int id) {
        for (Tache t : l) if (t.id == id) return t;
        return null;
    }
}
