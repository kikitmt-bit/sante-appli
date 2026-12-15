package fr.kiki.pathetico.lanceur;

import android.content.Context;
import android.content.SharedPreferences;
import java.io.InputStream;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/* (15/12, Kiki : « des tuiles modifiables à distance ») ce que montre l'accueil : assets/menu.json. L'appli en porte une copie ; elle relit celle de
   la branche main au plus toutes les 10 min et garde la dernière bonne. Un fichier mal écrit est ignoré (on garde ce qu'on a). Il ne peut que
   ranger des tuiles et choisir parmi les actions connues ; une page est toujours à pathetico.pages.dev. Aucun secret : le dépôt est public. */
final class Disposition {
    static final String SOURCE = "https://raw.githubusercontent.com/kikitmt-bit/sante-appli/main/velo-ecran/cast/src/main/assets/menu.json";
    private static final List<String> ACTIONS = Arrays.asList("page", "pathetico", "nba", "redzone", "video", "pc", "applis", "anciennes", "origine");

    static final class Tuile { String id, nom, icone, action, adresse, paquet; int couleur; float poids, texte; }
    static final class Rangee { String titre; int haut; final List<Tuile> tuiles = new ArrayList<>(); }
    final List<Rangee> rangees = new ArrayList<>();
    final List<Tuile> reglages = new ArrayList<>();
    final Map<String, Tuile> tuiles = new LinkedHashMap<>();

    private Disposition(String texte) throws JSONException {
        JSONObject j = new JSONObject(texte), t = j.getJSONObject("tuiles");
        for (java.util.Iterator<String> k = t.keys(); k.hasNext(); ) {
            String id = k.next(); JSONObject o = t.getJSONObject(id); Tuile x = new Tuile();
            x.id = id; x.nom = o.getString("nom"); x.icone = o.optString("icone", ""); x.action = o.getString("action");
            x.adresse = o.optString("adresse", ""); x.paquet = o.optString("paquet", "");
            x.poids = (float) Math.max(.5, Math.min(4, o.optDouble("poids", 1))); x.texte = (float) Math.max(12, Math.min(34, o.optDouble("texte", 17)));
            try { x.couleur = android.graphics.Color.parseColor(o.optString("couleur", "#34434f")); } catch (IllegalArgumentException e) { throw new JSONException("couleur de " + id); }
            if (!ACTIONS.contains(x.action)) throw new JSONException("action inconnue : " + x.action);
            if ("page".equals(x.action) && !x.adresse.startsWith(Reseau.SITE)) throw new JSONException("adresse refusée : " + id);
            if ("video".equals(x.action) && !x.paquet.matches("[A-Za-z0-9_.]{3,100}")) throw new JSONException("paquet de " + id);
            tuiles.put(id, x);
        }
        JSONArray r = j.getJSONArray("rangees");
        for (int i = 0; i < r.length(); i++) {
            JSONObject o = r.getJSONObject(i); Rangee x = new Rangee(); x.titre = o.optString("titre", ""); x.haut = Math.max(44, Math.min(160, o.optInt("haut", 58)));
            JSONArray l = o.getJSONArray("tuiles"); for (int k = 0; k < l.length(); k++) x.tuiles.add(de(l.getString(k)));
            if (!x.tuiles.isEmpty()) rangees.add(x);
        }
        JSONArray g = j.getJSONArray("reglages"); for (int k = 0; k < g.length(); k++) reglages.add(de(g.getString(k)));
        if (rangees.isEmpty()) throw new JSONException("aucune tuile");
        boolean sortie = false; for (Tuile x : reglages) sortie |= "origine".equals(x.action);
        if (!sortie) throw new JSONException("le menu d'origine doit rester accessible");
    }
    private Tuile de(String id) throws JSONException { Tuile t = tuiles.get(id); if (t == null) throw new JSONException("tuile inconnue : " + id); return t; }

    private static SharedPreferences notes(Context c) { return c.getSharedPreferences("disposition", Context.MODE_PRIVATE); }

    static Disposition charger(Context c) {
        SharedPreferences n = notes(c);
        // après une mise à jour de l'appli, sa copie est plus récente que celle qu'on avait gardée
        if (n.getInt("appli", 0) == version(c)) try { return new Disposition(n.getString("texte", "")); } catch (JSONException e) { /* rien de gardé */ }
        try (InputStream in = c.getAssets().open("menu.json")) {
            byte[] b = new byte[in.available()]; int n2 = 0, k; while (n2 < b.length && (k = in.read(b, n2, b.length - n2)) > 0) n2 += k;
            return new Disposition(new String(b, 0, n2, java.nio.charset.StandardCharsets.UTF_8));
        } catch (Exception e) { throw new IllegalStateException(e); }
    }
    /** Hors du fil de l'écran. Vrai si la disposition a changé. */
    static boolean relire(Context c) {
        SharedPreferences n = notes(c); long ici = System.currentTimeMillis();
        if (Math.abs(ici - n.getLong("lu", 0)) < 600000) return false;
        try {
            String t = Reseau.lirePublic(SOURCE); new Disposition(t);
            boolean change = !t.equals(n.getString("texte", "")) || n.getInt("appli", 0) != version(c);
            n.edit().putString("texte", t).putInt("appli", version(c)).putLong("lu", ici).apply();
            return change;
        } catch (Exception e) { android.util.Log.w("MenuPerso", "menu.json : " + e.getMessage()); return false; }
    }
    private static int version(Context c) { try { return c.getPackageManager().getPackageInfo(c.getPackageName(), 0).versionCode; } catch (Exception e) { return 0; } }
}
