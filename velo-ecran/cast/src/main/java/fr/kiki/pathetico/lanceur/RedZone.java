package fr.kiki.pathetico.lanceur;

import android.annotation.SuppressLint;
import android.app.*;
import android.content.Intent;
import android.graphics.Color;
import android.graphics.PixelFormat;
import android.graphics.drawable.GradientDrawable;
import android.os.*;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.View;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.Toast;

/* (7/12, Kiki) La Red Zone à vélo : Kodi en plein écran (le multiplex NFL), et par-dessus, en transparence, la page Red Zone de Pathetico
   (riviere/redzone/index.html : le profil de la route en haut, tes chiffres de vélo, tes pronos et le classement). La page ne prend aucun
   toucher : Kodi reste commandé comme d'habitude. Seule une petite rangée de boutons, en bas à droite, se touche : décalage des scores (−10 s / +10 s,
   pour coller à l'image de la télé) et Fin (deux touchers : la sortie est enregistrée dans Pathetico, puis retour au Menu perso).
   La première fois, Cloudflare Access demande de se connecter (code par mail) : la page devient alors pleine et touchable le temps de la
   connexion (elle dure un mois). Le Menu perso cache la Red Zone quand il revient devant (la séance continue) ; la tuile la remontre. */
/* (13/12, Kiki) v2, à la façon du résumé NBA : Kodi n'est plus en plein écran sous la page. Il ne sait pas passer en petite fenêtre (il ne la
   déclare pas) ; le lanceur le met donc en écran partagé avec un fond noir (RedZoneFond), puis redimensionne sa moitié en 1200 × 675 centrée en
   haut (ranger) : la page, toujours posée par-dessus tout l'écran, laisse ce trou transparent et habille le reste (ta semaine, le classement,
   la bande d'effort, le multiplex). Les touchers dans le trou vont à Kodi. Boutons en bas de la colonne de gauche : −10 s / +10 s, Démo, Effort, Fin.
   À la fin, Kodi et le fond sont fermés. */
public class RedZone extends Service {
    static final String KODI = "org.xbmc.kodi";
    static final String[] FENETRE = {"360", "48", "1560", "723"};   // sous la barre d'état : sinon Kodi garde 48 px d'encart et son toucher tombe 48 px trop bas (13/12)
    private final java.util.concurrent.atomic.AtomicBoolean rangement = new java.util.concurrent.atomic.AtomicBoolean();
    static final String ADRESSE = "https://pathetico.pages.dev/redzone/";
    static final String ACTION = "action", CACHER = "cacher", MONTRER = "montrer";
    static volatile boolean actif;
    private final Handler ui = new Handler(Looper.getMainLooper());
    private WindowManager wm;
    private WebView page;
    private LinearLayout boutons;
    private Button reglage, caler;
    private boolean calage;   // (13/12, v5) un petit ⚙ en haut à droite (rien au-dessus de Kodi) : il montre les boutons 10 s
    private WindowManager.LayoutParams posReglage;
    private View doigt;   // (13/12, v4) posé sur le fil d'actu de la page : le glisser fait défiler le fil, un toucher le ramène en haut
    private WindowManager.LayoutParams posDoigt;
    private WindowManager.LayoutParams posPage, posBoutons;
    private boolean connexion, cachee;
    private Button fin;
    private long finDemandee;

    @Override public IBinder onBind(Intent i) { return null; }

    @SuppressLint({"SetJavaScriptEnabled", "AddJavascriptInterface"})
    @Override public void onCreate() {
        super.onCreate();
        actif = true;
        NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
        Notification.Builder n;
        if (Build.VERSION.SDK_INT >= 26) {
            nm.createNotificationChannel(new NotificationChannel("red_zone", "Red Zone à vélo", NotificationManager.IMPORTANCE_LOW));
            n = new Notification.Builder(this, "red_zone");
        } else n = new Notification.Builder(this);
        startForeground(44, n.setSmallIcon(android.R.drawable.ic_media_play).setContentTitle("Red Zone à vélo")
            .setContentText("Tes chiffres et tes pronos par-dessus Kodi.").setOngoing(true).build());
        wm = (WindowManager) getSystemService(WINDOW_SERVICE);
        int type = Build.VERSION.SDK_INT >= 26 ? WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY : WindowManager.LayoutParams.TYPE_PHONE;
        page = new WebView(this);
        WebSettings r = page.getSettings();
        r.setJavaScriptEnabled(true); r.setDomStorageEnabled(true); r.setMediaPlaybackRequiresUserGesture(false);   // les petits sons (leader, points)
        r.setMixedContentMode(WebSettings.MIXED_CONTENT_ALWAYS_ALLOW);   // le câble du vélo : http://127.0.0.1:8781 depuis une page https
        page.setBackgroundColor(Color.TRANSPARENT);
        page.addJavascriptInterface(new Pont(), "Android");
        page.setWebViewClient(new WebViewClient() {
            @Override public void onPageFinished(WebView v, String url) {
                android.webkit.CookieManager.getInstance().flush(); Reseau.garderPorte(RedZone.this);   // la connexion d'Access, gardée pour la prochaine fois
                // la page de connexion d'Access (une autre adresse que la Red Zone) : pleine et touchable le temps de se connecter
                String hote = url == null ? "" : String.valueOf(android.net.Uri.parse(url).getHost());
                connexion(!(hote.equals("pathetico.pages.dev") || hote.equals("localhost") || hote.equals("127.0.0.1")));
            }
        });
        posPage = new WindowManager.LayoutParams(-1, -1, type, 0, PixelFormat.TRANSLUCENT);
        drapeauxPage(false);
        // (13/12, v3) les boutons : sur une ligne, dans la barre du haut de la page, au-dessus de Kodi (de 1000 à 1556 px, de 4 à 44 px)
        // (13/12, v5) deux rangées sous le ⚙ : le décalage et la démo, puis l'effort et la fin
        boutons = new LinearLayout(this); boutons.setOrientation(LinearLayout.VERTICAL);
        LinearLayout r1 = new LinearLayout(this), r2 = new LinearLayout(this);
        r1.addView(bouton("−5 s", 0xff34434f, () -> js("RZ.decaler(-5)")));
        r1.addView(bouton("+5 s", 0xff34434f, () -> js("RZ.decaler(5)")));
        Button demo = bouton("Démo", 0xff7a5a12, null); demo.setOnClickListener(v -> { prolonger(); jsTexte("RZ.demo()", t -> demo.setText("Démo".equals(t) ? "Direct" : "Démo")); });
        r1.addView(demo);
        Button effort = bouton("Normal", 0xff34434f, null); effort.setOnClickListener(v -> { prolonger(); jsTexte("RZ.effort()", t -> effort.setText(t)); });
        // (13/12) « ⏱ Caler » : la bande de calage au-dessus de Kodi ; le menu reste ouvert pendant le calage (2 min sans toucher au plus)
        caler = bouton("⏱ Caler", 0xff1f5a8a, null); caler.setOnClickListener(v -> { calage = !calage; js("RZ.caler(" + calage + ")"); caler.setText(calage ? "✓ Calé" : "⏱ Caler"); if (calage) prolonger(); else replier.run(); });
        r2.addView(caler);
        r2.addView(effort);
        fin = bouton("■ Fin", 0xffD83830, this::demanderFin); r2.addView(fin);
        LinearLayout.LayoutParams rp = new LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, 44); rp.setMargins(0, 2, 0, 2);
        boutons.addView(r1, rp); boutons.addView(r2, new LinearLayout.LayoutParams(rp));
        // (13/12, v5) les boutons ne sont plus au-dessus de Kodi : cachés, ils s'ouvrent sous le ⚙ (en haut du fil), 10 s
        boutons.setBackgroundColor(0xf0101425); boutons.setPadding(4, 4, 4, 4); boutons.setVisibility(View.GONE);
        posBoutons = new WindowManager.LayoutParams(344, 104, type,
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE | WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL | WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN, PixelFormat.TRANSLUCENT);
        posBoutons.gravity = Gravity.LEFT | Gravity.TOP; posBoutons.x = 1568; posBoutons.y = 50;
        reglage = bouton("⚙", 0xff222a40, this::basculerBoutons);
        posReglage = new WindowManager.LayoutParams(46, 40, type,
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE | WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL | WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN, PixelFormat.TRANSLUCENT);
        posReglage.gravity = Gravity.LEFT | Gravity.TOP; posReglage.x = 1870; posReglage.y = 4;   // (13/12) tout en haut à droite
        ui.postDelayed(() -> jsTexte("RZ.effort() && RZ.effort() && RZ.effort()", t -> effort.setText(t)), 2500);   // trois fois = un tour : le nom de l'effort gardé
        doigt = new View(this);
        doigt.setOnTouchListener(new View.OnTouchListener() {
            float y0, yd; boolean bouge;
            @Override public boolean onTouch(View v, android.view.MotionEvent e) {
                switch (e.getActionMasked()) {
                    case android.view.MotionEvent.ACTION_DOWN: y0 = yd = e.getRawY(); bouge = false; return true;
                    case android.view.MotionEvent.ACTION_MOVE: { float y = e.getRawY(); if (Math.abs(y - y0) > 12) bouge = true; if (bouge) { js("RZ.defiler(" + Math.round(y - yd) + ")"); yd = y; } return true; }
                    case android.view.MotionEvent.ACTION_UP: if (!bouge) js("RZ.filHaut()"); return true;
                }
                return true;
            }
        });
        posDoigt = new WindowManager.LayoutParams(340, 640, type,
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE | WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL | WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN, PixelFormat.TRANSLUCENT);
        posDoigt.gravity = Gravity.LEFT | Gravity.TOP; posDoigt.x = 1570; posDoigt.y = 80;
        try { wm.addView(page, posPage); wm.addView(doigt, posDoigt); wm.addView(boutons, posBoutons); wm.addView(reglage, posReglage); }
        catch (RuntimeException e) {
            Toast.makeText(this, "Autorise Menu perso à apparaître par-dessus les autres applications.", Toast.LENGTH_LONG).show(); stopSelf(); return;
        }
        page.loadUrl(ADRESSE);
    }

    @Override public int onStartCommand(Intent i, int flags, int startId) {
        String a = i == null ? null : i.getStringExtra(ACTION);
        if (CACHER.equals(a)) montrer(false);
        else if (MONTRER.equals(a)) { montrer(true); new Thread(this::ranger, "redzone-ranger").start(); }
        String essai = i == null ? null : i.getStringExtra("adresse");
        if (essai != null && page != null && !essai.equals(page.getUrl())) page.loadUrl(essai);   // essais : la page du PC
        return START_NOT_STICKY;
    }

    /** Kodi au centre en haut (1200 × 675) : écran partagé avec le fond noir, puis la moitié de Kodi redimensionnée. Hors du fil de l'écran. */
    private void ranger() {
        if (!rangement.compareAndSet(false, true)) return;
        try {
            String voulu = "[" + FENETRE[0] + "," + FENETRE[1] + "][" + FENETRE[2] + "," + FENETRE[3] + "]";
            Pip.Tache k = Pip.premiere(KODI + "/");
            if (k != null && k.bornes.startsWith(voulu)) return;   // déjà en place (la page remontrée)
            // Kodi choisit la taille de son image une fois, au démarrage, d'après sa fenêtre : redimensionné ensuite, il est étiré. Il faut donc
            // que sa place soit déjà à 1200 × 675 quand il démarre : un fond noir la prend d'abord (écran partagé, en haut), puis Kodi s'y ouvre.
            if (k != null) { Pip.racine("am", "force-stop", KODI); SystemClock.sleep(800); }
            Pip.racine("am", "start", "--windowingMode", "3", "-n", getPackageName() + "/" + RedZoneFond.class.getName());
            SystemClock.sleep(1200);
            Pip.racine("am", "start", "--windowingMode", "4", "-n", getPackageName() + "/" + RedZoneCote.class.getName());
            boolean place = false;
            for (int essai = 0; essai < 12 && !place; essai++) {
                SystemClock.sleep(500);
                Pip.Tache f = Pip.premiere(getPackageName() + "/" + RedZoneFond.class.getName());
                if (f == null) continue;
                if (f.bornes.startsWith(voulu)) { place = true; break; }
                try { Pip.racine("am", "stack", "resize", "" + f.pile, FENETRE[0], FENETRE[1], FENETRE[2], FENETRE[3]); } catch (Exception e) { android.util.Log.w("RedZone", "resize : " + e.getMessage()); }
            }
            Pip.racine("am", "start", "--windowingMode", "3", "-n", KODI + "/" + KODI + ".Main");
            int bons = 0;
            for (int essai = 0; essai < 16 && bons < 2; essai++) {   // au cas où Kodi ne serait pas allé dans la bonne pile : on le range quand même
                SystemClock.sleep(500);
                k = Pip.premiere(KODI + "/");
                if (k == null) continue;
                if (k.bornes.startsWith(voulu)) { bons++; continue; }
                bons = 0;
                try { Pip.racine("am", "stack", "resize", "" + k.pile, FENETRE[0], FENETRE[1], FENETRE[2], FENETRE[3]); } catch (Exception e) {}
            }
            if (bons < 2) ui.post(() -> Toast.makeText(this, "Kodi n'a pas pu se mettre au centre.", Toast.LENGTH_LONG).show());
        } catch (Exception e) {
            android.util.Log.w("RedZone", "ranger : " + e.getMessage());
            ui.post(() -> Toast.makeText(this, "Kodi n'a pas pu s'ouvrir au centre.", Toast.LENGTH_LONG).show());
        } finally { rangement.set(false); }
    }

    /** À la fin : le fond noir et Kodi fermés (l'écran partagé s'en va avec eux). */
    private static void defaire() {
        for (Pip.Tache t : Pip.taches()) if (t.haut.startsWith(KODI + "/") || (t.haut.contains("RedZoneFond") || t.haut.contains("RedZoneCote"))) try { Pip.racine("am", "stack", "remove", "" + t.pile); } catch (Exception e) {}
    }

    private void drapeauxPage(boolean touchable) {
        posPage.flags = touchable ? WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN
            : WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE | WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE | WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN;
        posPage.softInputMode = WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE;
    }

    private void connexion(boolean oui) {
        if (oui == connexion || page == null) return;
        connexion = oui;
        drapeauxPage(oui);
        page.setBackgroundColor(oui ? 0xff101a22 : Color.TRANSPARENT);
        if (page.isAttachedToWindow()) wm.updateViewLayout(page, posPage);
        if (oui) Toast.makeText(this, "Connecte-toi une fois à Pathetico (code par mail) : la Red Zone s'affiche ensuite par-dessus Kodi.", Toast.LENGTH_LONG).show();
    }

    private void montrer(boolean oui) {
        if (page == null || cachee == !oui) return;
        cachee = !oui;
        int v = oui ? View.VISIBLE : View.GONE;
        page.setVisibility(v); boutons.setVisibility(View.GONE); if (reglage != null) reglage.setVisibility(v); if (doigt != null) doigt.setVisibility(v);   // cachée, la page continue de tourner : la séance continue
    }

    private final Runnable replier = () -> {
        if (boutons != null) boutons.setVisibility(View.GONE);
        if (calage) { calage = false; js("RZ.caler(false)"); if (caler != null) caler.setText("⏱ Caler"); }
    };
    private void basculerBoutons() {
        ui.removeCallbacks(replier);
        boolean ouvrir = boutons.getVisibility() != View.VISIBLE;
        if (!ouvrir) { replier.run(); return; }
        boutons.setVisibility(View.VISIBLE);
        ui.postDelayed(replier, 10000);
    }
    private void prolonger() { ui.removeCallbacks(replier); ui.postDelayed(replier, calage ? 120000 : 10000); }

    private void demanderFin() {
        long ici = SystemClock.elapsedRealtime();
        if (ici - finDemandee > 3000) { finDemandee = ici; fin.setText("Sûr ? ■"); ui.postDelayed(() -> fin.setText("■ Fin"), 3000); return; }
        fin.setEnabled(false); fin.setText("…");
        js("RZ.finir()");
        ui.postDelayed(this::terminer, 15000);   // au cas où la page ne répond plus
    }

    private boolean termine;
    private void terminer() {
        if (termine) return;   // (13/12) une seule fois : la sécurité de 15 s fermait aussi la Red Zone relancée juste après
        termine = true; ui.removeCallbacksAndMessages(null);
        new Thread(RedZone::defaire, "redzone-defaire").start();
        stopSelf();
        startActivity(new Intent(this, Accueil.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP));
    }

    private void js(String code) { if (page != null) page.evaluateJavascript("window.RZ && " + code, null); }
    /** Pareil, avec ce que la page répond (un texte, sans ses guillemets ; RZ.demo répond une promesse : on relit après). */
    private void jsTexte(String code, java.util.function.Consumer<String> suite) {
        if (page == null) return;
        page.evaluateJavascript("(function(){var r = window.RZ && " + code + "; if (r && r.then) { r.then(function(x){ window.__rzRep = x; }); return '?'; } return r; })()", v -> {
            if ("\"?\"".equals(v)) { ui.postDelayed(() -> page.evaluateJavascript("window.__rzRep || ''", w -> suite.accept(sansGuillemets(w))), 2500); return; }
            suite.accept(sansGuillemets(v));
        });
    }
    private static String sansGuillemets(String v) { return v == null || v.equals("null") ? "" : v.replaceAll("^\"|\"$", ""); }

    private Button bouton(String texte, int couleur, Runnable action) {
        Button b = new Button(this); b.setText(texte); b.setAllCaps(false); b.setTextSize(TypedValue.COMPLEX_UNIT_PX, 20); b.setTextColor(Color.WHITE);
        GradientDrawable f = new GradientDrawable(); f.setColor(couleur); f.setCornerRadius(dp(9)); b.setBackground(f);
        b.setPadding(0, 0, 0, 0); b.setSingleLine(true); b.setMinWidth(0); b.setMinimumWidth(0); b.setMinHeight(0); b.setMinimumHeight(0);
        LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(0, 40, 1f); p.setMargins(3, 2, 3, 2); b.setLayoutParams(p);
        if (action != null) b.setOnClickListener(v -> { action.run(); if (b != reglage) prolonger(); });
        return b;
    }

    private int dp(int v) { return Math.round(v * getResources().getDisplayMetrics().density); }

    /** Ce que la page peut demander au lanceur. */
    final class Pont {
        @JavascriptInterface public void fini() { ui.post(RedZone.this::terminer); }
    }

    @Override public void onDestroy() {
        actif = false; ui.removeCallbacksAndMessages(null);
        try { if (page != null) { wm.removeView(page); page.destroy(); } } catch (RuntimeException e) {}
        try { if (boutons != null) wm.removeView(boutons); } catch (RuntimeException e) {}
        try { if (doigt != null) wm.removeView(doigt); } catch (RuntimeException e) {}
        try { if (reglage != null) wm.removeView(reglage); } catch (RuntimeException e) {}
        page = null;
        super.onDestroy();
    }
}
