package fr.kiki.pathetico.lanceur;

import android.annotation.SuppressLint;
import android.app.*;
import android.content.Intent;
import android.graphics.Color;
import android.graphics.PixelFormat;
import android.graphics.drawable.GradientDrawable;
import android.os.*;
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
public class RedZone extends Service {
    static final String ADRESSE = "https://pathetico.pages.dev/redzone/";
    static final String ACTION = "action", CACHER = "cacher", MONTRER = "montrer";
    static volatile boolean actif;
    private final Handler ui = new Handler(Looper.getMainLooper());
    private WindowManager wm;
    private WebView page;
    private LinearLayout boutons;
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
        r.setJavaScriptEnabled(true); r.setDomStorageEnabled(true);
        r.setMixedContentMode(WebSettings.MIXED_CONTENT_ALWAYS_ALLOW);   // le câble du vélo : http://127.0.0.1:8781 depuis une page https
        page.setBackgroundColor(Color.TRANSPARENT);
        page.addJavascriptInterface(new Pont(), "Android");
        page.setWebViewClient(new WebViewClient() {
            @Override public void onPageFinished(WebView v, String url) {
                android.webkit.CookieManager.getInstance().flush();   // la connexion d'Access, gardée pour la prochaine fois
                // la page de connexion d'Access (une autre adresse que la Red Zone) : pleine et touchable le temps de se connecter
                String hote = url == null ? "" : String.valueOf(android.net.Uri.parse(url).getHost());
                connexion(!(hote.equals("pathetico.pages.dev") || hote.equals("localhost") || hote.equals("127.0.0.1")));
            }
        });
        posPage = new WindowManager.LayoutParams(-1, -1, type, 0, PixelFormat.TRANSLUCENT);
        drapeauxPage(false);
        boutons = new LinearLayout(this); boutons.setOrientation(LinearLayout.HORIZONTAL);
        boutons.setPadding(dp(4), dp(4), dp(4), dp(4));
        GradientDrawable f = new GradientDrawable(); f.setColor(Color.argb(150, 20, 27, 35)); f.setCornerRadius(dp(12)); boutons.setBackground(f);
        boutons.addView(bouton("−10 s", 0xff34434f, () -> js("RZ.decaler(-10)")));
        boutons.addView(bouton("+10 s", 0xff34434f, () -> js("RZ.decaler(10)")));
        fin = bouton("■ Fin", 0xffD83830, this::demanderFin); boutons.addView(fin);
        posBoutons = new WindowManager.LayoutParams(-2, -2, type,
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE | WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL, PixelFormat.TRANSLUCENT);
        posBoutons.gravity = Gravity.RIGHT | Gravity.BOTTOM; posBoutons.x = dp(8); posBoutons.y = dp(8);   // en bas à droite, sous le classement
        try { wm.addView(page, posPage); wm.addView(boutons, posBoutons); }
        catch (RuntimeException e) {
            Toast.makeText(this, "Autorise Menu perso à apparaître par-dessus les autres applications.", Toast.LENGTH_LONG).show(); stopSelf(); return;
        }
        page.loadUrl(ADRESSE);
    }

    @Override public int onStartCommand(Intent i, int flags, int startId) {
        String a = i == null ? null : i.getStringExtra(ACTION);
        if (CACHER.equals(a)) montrer(false);
        else if (MONTRER.equals(a)) montrer(true);
        String essai = i == null ? null : i.getStringExtra("adresse");
        if (essai != null && page != null && !essai.equals(page.getUrl())) page.loadUrl(essai);   // essais : la page du PC
        return START_NOT_STICKY;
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
        page.setVisibility(v); boutons.setVisibility(v);   // cachée, la page continue de tourner : la séance continue
    }

    private void demanderFin() {
        long ici = SystemClock.elapsedRealtime();
        if (ici - finDemandee > 3000) { finDemandee = ici; fin.setText("Sûr ? ■"); ui.postDelayed(() -> fin.setText("■ Fin"), 3000); return; }
        fin.setEnabled(false); fin.setText("…");
        js("RZ.finir()");
        ui.postDelayed(this::terminer, 15000);   // au cas où la page ne répond plus
    }

    private void terminer() {
        stopSelf();
        startActivity(new Intent(this, Accueil.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP));
    }

    private void js(String code) { if (page != null) page.evaluateJavascript("window.RZ && " + code, null); }

    private Button bouton(String texte, int couleur, Runnable action) {
        Button b = new Button(this); b.setText(texte); b.setAllCaps(false); b.setTextSize(15); b.setTextColor(Color.WHITE);
        GradientDrawable f = new GradientDrawable(); f.setColor(couleur); f.setCornerRadius(dp(9)); b.setBackground(f);
        b.setPadding(dp(10), 0, dp(10), 0); b.setMinWidth(dp(76)); b.setMinimumWidth(dp(76));
        LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(-2, dp(40)); p.setMargins(dp(3), 0, dp(3), 0); b.setLayoutParams(p);
        b.setAlpha(.85f); b.setOnClickListener(v -> action.run());
        return b;
    }

    private int dp(int v) { return Math.round(v * getResources().getDisplayMetrics().density); }

    /** Ce que la page peut demander au lanceur. */
    final class Pont {
        @JavascriptInterface public void fini() { ui.post(RedZone.this::terminer); }
    }

    @Override public void onDestroy() {
        actif = false;
        try { if (page != null) { wm.removeView(page); page.destroy(); } } catch (RuntimeException e) {}
        try { if (boutons != null) wm.removeView(boutons); } catch (RuntimeException e) {}
        page = null;
        super.onDestroy();
    }
}
