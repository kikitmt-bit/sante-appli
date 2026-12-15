package fr.kiki.pathetico.lanceur;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.media.session.MediaController;
import android.media.session.MediaSessionManager;
import android.media.session.PlaybackState;
import android.net.Uri;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import android.view.View;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/* (8/12, Kiki) Le résumé de la nuit NBA à vélo. Cette activité montre en plein écran la page riviere/nba/index.html de Pathetico (le plan
   de la soirée, le match en cours, ses joueurs et ses tirs, la route et le déroulé, à la façon de Nocturne), puis ouvre la vidéo « NBA's
   Nightly Recap » de la nuit dans SmartTube et la réduit en petite fenêtre de 1200 × 675, centrée en haut, dans la place que la page lui laisse.
   La page sait où en est la vidéo : on lit la session multimédia de SmartTube (MediaSessionManager, permis par l'écouteur de notifications
   Ecoute que le lanceur s'autorise lui-même en administrateur ; sinon « dumpsys media_session ») et on la lui envoie deux fois par seconde
   (NB.temps). La page peut demander d'aller à un chapitre, pause, lecture et la fin (Pont). La touche retour ne fait rien. */
public class NbaNuit extends Activity {
    static final String ADRESSE = "https://pathetico.pages.dev/nba/";
    static final String PAQUET = "org.smarttube.stable";
    static final String[] FENETRE = {"360", "0", "1560", "675"};
    static final String JSON = "https://raw.githubusercontent.com/kikitmt-bit/bada-bing-nba/data/v2/nuit/";
    static volatile boolean actif;

    private final Handler ui = new Handler(Looper.getMainLooper());
    private WebView page;
    private String nuit, video;
    private volatile boolean pagePrete, videoLancee, placee, fini;
    private volatile MediaController lecteur;
    private long derniereSauvegarde;

    /** La nuit à regarder : la date de New York d'aujourd'hui moins un jour (AAAAMMJJ), comme sur Nocturne. */
    static String cleNuit() {
        return java.time.ZonedDateTime.now(java.time.ZoneId.of("America/New_York")).minusDays(1).toLocalDate().format(java.time.format.DateTimeFormatter.BASIC_ISO_DATE);   // (8/12) sans toLocalDate, le décalage horaire s'ajoutait (« 20261207-0500 ») : la tuile restait grisée
    }

    /** Ce que Nocturne sait de la nuit : {vidéo, analyse finie, titre}. Null sans réseau ou sans résumé. Hors du fil de l'écran. */
    static String[] lireNuit(String cle) {
        try {
            java.net.HttpURLConnection c = (java.net.HttpURLConnection) new java.net.URL(JSON + cle + ".json?t=" + (System.currentTimeMillis() / 60000)).openConnection();
            c.setConnectTimeout(6000); c.setReadTimeout(8000); c.setUseCaches(false);
            if (c.getResponseCode() != 200) return null;
            StringBuilder s = new StringBuilder();
            try (java.io.BufferedReader in = new java.io.BufferedReader(new java.io.InputStreamReader(c.getInputStream(), "UTF-8"))) { String l; while ((l = in.readLine()) != null) s.append(l); }
            org.json.JSONObject j = new org.json.JSONObject(s.toString());
            String v = j.optString("v", "");
            return v.isEmpty() ? null : new String[]{v, j.optBoolean("fait", false) ? "1" : "0", j.optString("t", "")};
        } catch (Exception e) { return null; }
    }

    /** « nuit du 6 au 7 décembre ». */
    static String titre(String cle) {
        java.time.LocalDate d = java.time.LocalDate.parse(cle, java.time.format.DateTimeFormatter.BASIC_ISO_DATE), e = d.plusDays(1);
        String[] mois = {"janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"};
        return "nuit du " + d.getDayOfMonth() + " au " + e.getDayOfMonth() + " " + mois[e.getMonthValue() - 1];
    }

    @SuppressLint({"SetJavaScriptEnabled", "AddJavascriptInterface"})
    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        actif = true;
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON | WindowManager.LayoutParams.FLAG_FULLSCREEN);
        nuit = getIntent().getStringExtra("nuit"); video = getIntent().getStringExtra("video");
        if (nuit == null) nuit = cleNuit();
        page = new WebView(this);
        WebSettings r = page.getSettings();
        r.setJavaScriptEnabled(true); r.setDomStorageEnabled(true); r.setMediaPlaybackRequiresUserGesture(false);
        r.setMixedContentMode(WebSettings.MIXED_CONTENT_ALWAYS_ALLOW);   // le câble du vélo : http://127.0.0.1:8781 depuis une page https
        page.setBackgroundColor(0xff05060c);
        page.addJavascriptInterface(new Pont(), "Android");
        page.setWebViewClient(new WebViewClient() {
            @Override public void onPageFinished(WebView v, String url) {
                android.webkit.CookieManager.getInstance().flush(); Reseau.garderPorte(NbaNuit.this);   // la connexion d'Access, gardée pour la prochaine fois
                String hote = url == null ? "" : String.valueOf(Uri.parse(url).getHost());
                boolean pathetico = hote.equals("pathetico.pages.dev") || hote.equals("localhost") || hote.equals("127.0.0.1");
                if (!pathetico) { Toast.makeText(NbaNuit.this, "Connecte-toi une fois à Pathetico (code par mail) : le résumé s'ouvre ensuite.", Toast.LENGTH_LONG).show(); return; }
                if (!pagePrete) { pagePrete = true; new Thread(NbaNuit.this::lancerVideo, "nba-video").start(); }   // jamais pendant la connexion : la vidéo la cacherait
            }
        });
        setContentView(page);
        immersif();
        String essai = getIntent().getStringExtra("adresse");   // essais : la page du PC (adb reverse)
        page.loadUrl((essai != null ? essai : ADRESSE) + (essai != null && essai.contains("?") ? "&" : "?") + "nuit=" + nuit);
        ui.postDelayed(this::suivre, 1000);
    }

    private void immersif() {
        getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN
            | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
    }

    /** SmartTube, la vidéo de la nuit (reprise où on l'avait laissée), réduite dans la place du milieu ; puis la page repasse devant. */
    private void lancerVideo() {
        if (video == null) { String[] n = lireNuit(nuit); video = n == null ? null : n[0]; }
        if (video == null) { ui.post(() -> Toast.makeText(this, "Pas de résumé pour la " + titre(nuit) + ".", Toast.LENGTH_LONG).show()); return; }
        try { Pip.racine("cmd", "notification", "allow_listener", getPackageName() + "/" + Ecoute.class.getName()); } catch (Exception e) {}
        long depuis = getSharedPreferences("nba", MODE_PRIVATE).getString("nuit", "").equals(nuit) ? getSharedPreferences("nba", MODE_PRIVATE).getLong("pos", 0) / 1000 : 0;
        Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse("https://www.youtube.com/watch?v=" + video + (depuis > 20 ? "&t=" + (depuis - 5) + "s" : "")))
            .setPackage(PAQUET).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        try { startActivity(i); } catch (Exception e) { ui.post(() -> Toast.makeText(this, "SmartTube est introuvable.", Toast.LENGTH_LONG).show()); return; }
        videoLancee = true;
        // la lecture d'abord (la petite fenêtre ne prend que l'écran de lecture), 25 s au plus
        for (int k = 0; k < 50 && !fini; k++) {
            SystemClock.sleep(500);
            Pip.Tache t = Pip.premiere(PAQUET + "/");
            if (t != null && t.haut.contains("PlaybackActivity") && (enLecture() || k > 16)) break;
        }
        if (fini) return;
        SystemClock.sleep(600);
        if (!Pip.reduire(PAQUET, FENETRE)) { ui.post(() -> Toast.makeText(this, "La vidéo n'a pas pu passer en petite fenêtre.", Toast.LENGTH_LONG).show()); return; }
        Pip.devant(this, Pip.premiere(getPackageName() + "/" + NbaNuit.class.getName()));
        Pip.placer(PAQUET, FENETRE);
        placee = true;
    }

    @Override protected void onResume() {
        super.onResume(); immersif();
        if (placee) new Thread(() -> Pip.placer(PAQUET, FENETRE), "nba-placer").start();   // Android la renvoie dans son coin quand on repasse devant
    }

    @Override public void onBackPressed() {}   // la touche retour ne fait rien : « ■ Fin » termine

    /* ===== où en est la vidéo ===== */

    private MediaController trouverLecteur() {
        MediaController m = lecteur;
        if (m != null) return m;
        try {
            MediaSessionManager msm = (MediaSessionManager) getSystemService(Context.MEDIA_SESSION_SERVICE);
            List<MediaController> l = msm.getActiveSessions(new ComponentName(this, Ecoute.class));
            for (MediaController c : l) if (PAQUET.equals(c.getPackageName())) return lecteur = c;
        } catch (SecurityException e) { /* l'écouteur pas encore permis : dumpsys */ }
        return null;
    }

    private boolean enLecture() {
        MediaController m = trouverLecteur();
        if (m != null) { PlaybackState s = m.getPlaybackState(); return s != null && s.getState() == PlaybackState.STATE_PLAYING; }
        long[] d = dumpsys(); return d != null && d[1] == 3;
    }

    private static final Pattern ETAT = Pattern.compile("state=PlaybackState \\{state=(\\d+), position=(-?\\d+), buffered position=\\d+, speed=([\\d.]+), updated=(\\d+)");

    /** Repli sans écouteur : {position en ms maintenant, état} de la session active de SmartTube dans « dumpsys media_session ». */
    private long[] dumpsys() {
        try {
            String out = Pip.racine("dumpsys", "media_session");
            int i = out.indexOf("package=" + PAQUET);
            if (i < 0) return null;
            Matcher m = ETAT.matcher(out.substring(i, Math.min(out.length(), i + 4000)));
            if (!m.find()) return null;
            long etat = Long.parseLong(m.group(1)), pos = Long.parseLong(m.group(2)), maj = Long.parseLong(m.group(4));
            float vitesse = Float.parseFloat(m.group(3));
            return new long[]{pos + (long) ((SystemClock.elapsedRealtime() - maj) * vitesse), etat};
        } catch (Exception e) { return null; }
    }

    private long dernierDumpsys;
    /** Deux fois par seconde : la position de la vidéo vers la page. */
    private void suivre() {
        if (fini || page == null) return;
        ui.postDelayed(this::suivre, 500);
        if (!videoLancee) return;
        MediaController m = trouverLecteur();
        if (m != null) {
            PlaybackState s = m.getPlaybackState();
            if (s == null) { lecteur = null; return; }
            long pos = s.getPosition() + (long) ((SystemClock.elapsedRealtime() - s.getLastPositionUpdateTime()) * s.getPlaybackSpeed());
            envoyer(pos, s.getState() == PlaybackState.STATE_PLAYING);
            return;
        }
        if (SystemClock.elapsedRealtime() - dernierDumpsys < 1000) return;   // le repli coûte un processus : une fois par seconde
        dernierDumpsys = SystemClock.elapsedRealtime();
        new Thread(() -> { long[] d = dumpsys(); if (d != null) ui.post(() -> envoyer(d[0], d[1] == 3)); }, "nba-dumpsys").start();
    }

    private void envoyer(long ms, boolean joue) {
        if (page == null || ms < 0) return;
        page.evaluateJavascript("window.NB && NB.temps(" + (ms / 1000.0) + "," + joue + ")", null);
        if (SystemClock.elapsedRealtime() - derniereSauvegarde > 5000) {   // pour reprendre où on en était
            derniereSauvegarde = SystemClock.elapsedRealtime();
            getSharedPreferences("nba", MODE_PRIVATE).edit().putString("nuit", nuit).putLong("pos", ms).apply();
        }
    }

    /* ===== la fin ===== */

    private void terminer() {
        if (fini) return;
        fini = true; actif = false;   // avant le retour du menu : sa tuile ne dit plus « Reprendre »
        new Thread(() -> {
            for (Pip.Tache t : Pip.taches()) if (t.haut.startsWith(PAQUET + "/")) try { Pip.racine("am", "stack", "remove", "" + t.pile); } catch (Exception e) {}
            ui.post(() -> {
                startActivity(new Intent(this, Accueil.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP));
                finish();
            });
        }, "nba-fin").start();
    }

    /** Ce que la page peut demander au lanceur. */
    final class Pont {
        @JavascriptInterface public void aller(double s) {
            ui.post(() -> {
                MediaController m = trouverLecteur();
                if (m != null) m.getTransportControls().seekTo((long) (s * 1000));
                else Toast.makeText(NbaNuit.this, "Je ne peux pas encore commander la vidéo.", Toast.LENGTH_SHORT).show();
            });
        }
        @JavascriptInterface public void lecture(boolean jouer) {
            ui.post(() -> {
                MediaController m = trouverLecteur();
                if (m != null) { if (jouer) m.getTransportControls().play(); else m.getTransportControls().pause(); }
                else new Thread(() -> { try { Pip.racine("input", "keyevent", jouer ? "126" : "127"); } catch (Exception e) {} }, "nba-touche").start();
            });
        }
        @JavascriptInterface public void fini() { ui.post(NbaNuit.this::terminer); }
    }

    @Override protected void onDestroy() {
        actif = false; fini = true;
        if (page != null) { page.destroy(); page = null; }
        super.onDestroy();
    }
}
