package fr.kiki.pathetico.lanceur;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.temporal.TemporalAdjusters;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/* (15/12, Kiki) ses sorties à vélo, lues sur le petit serveur de Pathetico (GET /api/velo, statsVelo de riviere/cloudflare/logique.js), additionnées
   par semaine (lundi à dimanche), mois ou année. La route (Bulle, Pathetico) : temps, kilomètres, dénivelé ; l'écran : le temps seulement. */
final class Sorties {
    static final int SEMAINE = 0, MOIS = 1, ANNEE = 2;
    static final int ROUTE = 0, VIDEO = 1, NBA = 2, REDZONE = 3;
    static final String[] JOURS = {"lun", "mar", "mer", "jeu", "ven", "sam", "dim"},
        MOIS_NOMS = {"janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"};

    static final class Jour { LocalDate jour; final int[] s = new int[4]; int metres, montee, sansMontee; }
    static final class Sortie { LocalDate jour; int genre, secondes; String nom; int metres = -1, montee = -1; }
    final List<Jour> jours = new ArrayList<>();
    final List<Sortie> dernieres = new ArrayList<>();

    Sorties(String texte) throws JSONException {
        JSONObject o = new JSONObject(texte); JSONArray j = o.getJSONArray("jours"), d = o.getJSONArray("dernieres");
        for (int i = 0; i < j.length(); i++) {
            JSONArray l = j.getJSONArray(i); Jour x = new Jour(); x.jour = LocalDate.parse(l.getString(0));
            x.s[ROUTE] = l.getInt(1); x.metres = l.getInt(2); x.montee = l.getInt(3); x.sansMontee = l.getInt(4); x.s[VIDEO] = l.getInt(5); x.s[NBA] = l.getInt(6); x.s[REDZONE] = l.getInt(7);
            jours.add(x);
        }
        for (int i = 0; i < d.length(); i++) {
            JSONArray l = d.getJSONArray(i); Sortie x = new Sortie(); x.jour = LocalDate.parse(l.getString(0).substring(0, 10));
            String g = l.getString(1); x.genre = "route".equals(g) ? ROUTE : "nba".equals(g) ? NBA : "redzone".equals(g) ? REDZONE : VIDEO;
            x.nom = l.getString(2); x.secondes = l.getInt(3); if (!l.isNull(4)) x.metres = l.getInt(4); if (!l.isNull(5)) x.montee = l.getInt(5);
            dernieres.add(x);
        }
    }

    /** Une période : ses bornes, son nom, ses totaux et ses barres (en secondes, une ligne par barre : route, vidéo, NBA, Red Zone). */
    static final class Periode {
        LocalDate debut, fin; String titre; final int[] s = new int[4]; int metres, montee, sansMontee; String[] noms; int[][] barres; int ici = -1;
        int ecran() { return s[VIDEO] + s[NBA] + s[REDZONE]; }
        int total() { return s[ROUTE] + ecran(); }
    }
    static LocalDate debut(int sorte, int recul, LocalDate auj) {
        return sorte == SEMAINE ? auj.with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY)).minusWeeks(recul) : sorte == MOIS ? auj.withDayOfMonth(1).minusMonths(recul) : auj.withDayOfYear(1).minusYears(recul);
    }
    boolean avant(int sorte, int recul, LocalDate auj) { return !jours.isEmpty() && jours.get(0).jour.isBefore(debut(sorte, recul, auj)); }

    Periode periode(int sorte, int recul, LocalDate auj) {
        Periode p = new Periode(); p.debut = debut(sorte, recul, auj);
        p.fin = sorte == SEMAINE ? p.debut.plusDays(6) : sorte == MOIS ? p.debut.plusMonths(1).minusDays(1) : p.debut.plusYears(1).minusDays(1);
        if (sorte == SEMAINE) { p.titre = recul == 0 ? "Cette semaine" : recul == 1 ? "La semaine dernière" : entre(p.debut, p.fin); p.noms = JOURS; }
        else if (sorte == ANNEE) { p.titre = "" + p.debut.getYear(); p.noms = new String[]{"J", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"}; }
        else {   // le mois : une barre par semaine, coupée aux bords du mois
            String m = MOIS_NOMS[p.debut.getMonthValue() - 1]; p.titre = Character.toUpperCase(m.charAt(0)) + m.substring(1) + (p.debut.getYear() == auj.getYear() ? "" : " " + p.debut.getYear());
            List<String> l = new ArrayList<>(); int n = p.fin.getDayOfMonth();
            for (int a = 1; a <= n; ) { int b = Math.min(n, a + 7 - p.debut.withDayOfMonth(a).getDayOfWeek().getValue()); l.add(a == b ? "" + a : a + "-" + b); a = b + 1; }
            p.noms = l.toArray(new String[0]);
        }
        p.barres = new int[p.noms.length][4];
        if (recul == 0) p.ici = barre(sorte, p.debut, auj);
        for (Jour x : jours) {
            if (x.jour.isBefore(p.debut) || x.jour.isAfter(p.fin)) continue;
            int b = barre(sorte, p.debut, x.jour);
            for (int k = 0; k < 4; k++) { p.s[k] += x.s[k]; p.barres[b][k] += x.s[k]; }
            p.metres += x.metres; p.montee += x.montee; p.sansMontee += x.sansMontee;
        }
        return p;
    }
    private static int barre(int sorte, LocalDate debut, LocalDate j) {
        return sorte == SEMAINE ? j.getDayOfWeek().getValue() - 1 : sorte == ANNEE ? j.getMonthValue() - 1 : (j.getDayOfMonth() - 1 + debut.getDayOfWeek().getValue() - 1) / 7;
    }
    List<Sortie> sorties(Periode p) { List<Sortie> l = new ArrayList<>(); for (Sortie x : dernieres) if (!x.jour.isBefore(p.debut) && !x.jour.isAfter(p.fin)) l.add(x); return l; }

    /* ===== les mots ===== */
    static String duree(int s) { int m = Math.round(s / 60f); return m < 60 ? m + " min" : m / 60 + " h " + String.format(Locale.FRANCE, "%02d", m % 60); }
    static String km(int m) { return String.format(Locale.FRANCE, m < 99950 ? "%.1f km" : "%.0f km", m / 1000.0); }
    static String metres(int m) { return String.format(Locale.FRANCE, "%,d m", m); }
    static String entre(LocalDate a, LocalDate b) {
        return a.getDayOfMonth() + (a.getMonthValue() == b.getMonthValue() ? "" : " " + MOIS_NOMS[a.getMonthValue() - 1]) + " au " + b.getDayOfMonth() + " " + MOIS_NOMS[b.getMonthValue() - 1];
    }
    static String quand(LocalDate j, LocalDate auj) {
        long n = java.time.temporal.ChronoUnit.DAYS.between(j, auj);
        if (n == 0) return "aujourd'hui"; if (n == 1) return "hier";
        return n > 1 && n < 7 ? new String[]{"lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi", "dimanche"}[j.getDayOfWeek().getValue() - 1] : j.getDayOfMonth() + " " + MOIS_NOMS[j.getMonthValue() - 1];
    }
}
