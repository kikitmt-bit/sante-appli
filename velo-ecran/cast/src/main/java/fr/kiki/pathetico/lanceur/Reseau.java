package fr.kiki.pathetico.lanceur;

import android.content.Context;
import android.content.SharedPreferences;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;

/* (15/12) les petites lectures du Menu perso, sans navigateur (une page web coûterait des dizaines de Mo). Pathetico est derrière Cloudflare Access :
   les pages du lanceur (vidéo, Red Zone, NBA, Connexion) y sont connectées ; garderPorte note leur cookie, gardé dans l'appli seulement, et
   envoyé seulement à pathetico.pages.dev. Quand il a expiré, Access renvoie vers sa page de connexion : lirePathetico le dit (PORTE_FERMEE). */
final class Reseau {
    private Reseau() {}
    static final String SITE = "https://pathetico.pages.dev/";
    static final String PORTE_FERMEE = "porte fermée";
    private static SharedPreferences notes(Context c) { return c.getSharedPreferences("porte", Context.MODE_PRIVATE); }

    static void garderPorte(Context c) {
        try {
            String k = android.webkit.CookieManager.getInstance().getCookie(SITE);
            if (k != null && k.contains("CF_Authorization=")) notes(c).edit().putString("cookie", k).apply();
        } catch (RuntimeException e) { /* pas de WebView : tant pis */ }
    }
    static boolean porteConnue(Context c) { return notes(c).contains("cookie"); }

    static String lirePathetico(Context c, String chemin) throws Exception {
        String k = notes(c).getString("cookie", null);
        if (k == null) throw new Exception(PORTE_FERMEE);
        HttpURLConnection h = (HttpURLConnection) new URL(SITE + chemin).openConnection();
        h.setInstanceFollowRedirects(false);
        h.setRequestProperty("Cookie", k);
        return lire(h);
    }
    static String lirePublic(String adresse) throws Exception { return lire((HttpURLConnection) new URL(adresse).openConnection()); }

    private static String lire(HttpURLConnection h) throws Exception {
        try {
            h.setConnectTimeout(6000); h.setReadTimeout(12000); h.setUseCaches(false);
            int r = h.getResponseCode();
            if (r == 301 || r == 302 || r == 303 || r == 307 || r == 401 || r == 403) throw new Exception(PORTE_FERMEE);
            if (r != 200) throw new Exception("réponse " + r);
            try (InputStream in = h.getInputStream()) {
                ByteArrayOutputStream o = new ByteArrayOutputStream(); byte[] b = new byte[8192]; int n;
                while ((n = in.read(b)) > 0) { o.write(b, 0, n); if (o.size() > 2000000) throw new Exception("trop gros"); }
                return o.toString("UTF-8");
            }
        } finally { h.disconnect(); }
    }
}
