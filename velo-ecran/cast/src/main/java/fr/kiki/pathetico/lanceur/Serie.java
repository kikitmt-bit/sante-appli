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

/* (9/12, Kiki) Pédaler en regardant une série, sur n'importe quel lecteur (Stremio, Kodi, SmartTube, S0undTV…) : un fin bandeau en haut de
   l'écran (en bas, il y a les sous-titres), la page https://pathetico.pages.dev/serie/ (riviere/serie/index.html) en transparence, qui ne
   prend aucun toucher. Pas de vitesses : toujours Normal au départ (15/12), + et − du guidon changent l'effort, la page règle la
   résistance toute seule par le câble. Le nom du lecteur part avec la séance (« YouTube », « Twitch »…). Un seul petit bouton « ■ » à droite du bandeau : il demande « Arrêter, garder la vidéo » ou « Arrêter et
   revenir au menu » (15/12) ; la sortie part dans Pathetico (donc Poké Fit), le bandeau s'en va, et si la vidéo reste, un petit « ⌂ Menu »
   prend la place du ■ (RetourMenu.java) : jamais un lecteur sans sortie. La première fois, Cloudflare Access peut demander de se connecter : la fenêtre devient
   pleine et touchable le temps de la connexion (comme la Red Zone). Le Menu perso cache le bandeau quand il revient devant (la séance
   continue) ; une tuile vidéo le remontre. */
public class Serie extends Service {
    static final String ADRESSE = "https://pathetico.pages.dev/serie/";
    static final String ACTION = "action", CACHER = "cacher", MONTRER = "montrer", EFFORT = "effort", LECTEUR = "lecteur";
    static final float HAUTEUR = .06f;   // la part de l'écran prise par le bandeau
    static volatile boolean actif;
    private final Handler ui = new Handler(Looper.getMainLooper());
    private WindowManager wm;
    private WebView page;
    private Button fin;
    private WindowManager.LayoutParams posPage, posFin;
    private boolean connexion, cachee, versMenu;   // versMenu : il a choisi de quitter aussi la vidéo
    private LinearLayout choix;   // la question de fin, ouverte par le ■
    private Telecommande tele;    // sur Twitch seulement (17/12)

    @Override public IBinder onBind(Intent i) { return null; }

    @SuppressLint({"SetJavaScriptEnabled", "AddJavascriptInterface"})
    @Override public void onCreate() {
        super.onCreate();
        actif = true;
        NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
        Notification.Builder n;
        if (Build.VERSION.SDK_INT >= 26) {
            nm.createNotificationChannel(new NotificationChannel("velo_serie", "Vélo + série", NotificationManager.IMPORTANCE_LOW));
            n = new Notification.Builder(this, "velo_serie");
        } else n = new Notification.Builder(this);
        startForeground(45, n.setSmallIcon(android.R.drawable.ic_media_play).setContentTitle("Vélo + série")
            .setContentText("Tes chiffres de vélo en haut de la vidéo.").setOngoing(true).build());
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
                android.webkit.CookieManager.getInstance().flush(); Reseau.garderPorte(Serie.this);   // la connexion d'Access, gardée pour la prochaine fois
                String hote = url == null ? "" : String.valueOf(android.net.Uri.parse(url).getHost());
                connexion(!(hote.equals("pathetico.pages.dev") || hote.equals("localhost") || hote.equals("127.0.0.1")));
            }
        });
        posPage = new WindowManager.LayoutParams(-1, bande(), type, 0, PixelFormat.TRANSLUCENT);
        posPage.gravity = Gravity.TOP | Gravity.LEFT;
        drapeauxPage(false);
        fin = new Button(this); fin.setText("■"); fin.setAllCaps(false); fin.setTextSize(13); fin.setTextColor(Color.WHITE);
        GradientDrawable f = new GradientDrawable(); f.setColor(Color.argb(120, 12, 18, 30)); f.setCornerRadius(dp(8)); fin.setBackground(f);
        fin.setPadding(dp(6), 0, dp(6), 0); fin.setMinWidth(dp(40)); fin.setMinimumWidth(dp(40)); fin.setMinHeight(0); fin.setMinimumHeight(0);
        fin.setAlpha(.7f); fin.setOnClickListener(v -> demanderFin());
        posFin = new WindowManager.LayoutParams(-2, hauteurBouton(this), type,
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE | WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL, PixelFormat.TRANSLUCENT);
        posFin.gravity = Gravity.RIGHT | Gravity.TOP; posFin.x = dp(8); posFin.y = dp(3);   // tout à droite du bandeau, loin des chiffres
        try { wm.addView(page, posPage); wm.addView(fin, posFin); }
        catch (RuntimeException e) {
            Toast.makeText(this, "Autorise Menu perso à apparaître par-dessus les autres applications.", Toast.LENGTH_LONG).show(); stopSelf(); return;
        }
    }

    @Override public int onStartCommand(Intent i, int flags, int startId) {
        String a = i == null ? null : i.getStringExtra(ACTION);
        String nom = i == null ? null : i.getStringExtra(LECTEUR);
        if (CACHER.equals(a)) { montrer(false); sansPedaler(); }
        else if (MONTRER.equals(a)) montrer(true);
        if (nom != null && Telecommande.pour(nom) != (tele != null) && fin != null && actif) {   // il peut changer de lecteur en route
            if (tele != null) { tele.retirer(); tele = null; }
            else tele = new Telecommande(this, wm, fin, posFin.type, this::fermerChoix, () -> RetourMenu.aller(this));
        }
        if (page != null && page.getUrl() == null) {   // le premier lancement : la page, avec l'effort choisi
            String effort = i == null ? null : i.getStringExtra(EFFORT);
            String essai = i == null ? null : i.getStringExtra("adresse");   // essais : la page du PC
            String base = essai != null ? essai : ADRESSE;
            page.loadUrl(base + (base.contains("?") ? "&" : "?") + "effort=" + (effort == null ? "normal" : effort) + (nom == null ? "" : "&lecteur=" + android.net.Uri.encode(nom)));
        } else if (page != null && nom != null) page.evaluateJavascript("window.SERIE && SERIE.lecteur && SERIE.lecteur(" + org.json.JSONObject.quote(nom) + ")", null);
        return START_NOT_STICKY;
    }

    /* (15/12) revenu au menu sans avoir pédalé : il regardait seulement. Le bandeau s'arrête sans rien enregistrer, sinon il bloquerait les jeux. */
    private void sansPedaler() {
        if (page != null) page.evaluateJavascript("typeof V === 'object' && V.lance === false", r -> { if ("true".equals(r) && cachee) { actif = false; stopSelf(); } });
    }
    private int bande() { return Math.max(dp(30), Math.round(getResources().getDisplayMetrics().heightPixels * HAUTEUR)); }
    static int hauteurBouton(android.content.Context c) {
        android.util.DisplayMetrics m = c.getResources().getDisplayMetrics();
        return Math.max(Math.round(30 * m.density), Math.round(m.heightPixels * HAUTEUR) - Math.round(6 * m.density));
    }

    private void drapeauxPage(boolean touchable) {
        posPage.flags = touchable ? WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN
            : WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE | WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE | WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN;
        posPage.softInputMode = WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE;
        posPage.height = touchable ? -1 : bande();
    }

    private void connexion(boolean oui) {
        if (oui == connexion || page == null) return;
        connexion = oui;
        drapeauxPage(oui);
        page.setBackgroundColor(oui ? 0xff101a22 : Color.TRANSPARENT);
        if (page.isAttachedToWindow()) wm.updateViewLayout(page, posPage);
        if (oui) Toast.makeText(this, "Connecte-toi une fois à Pathetico (code par mail) : le bandeau s'affiche ensuite par-dessus la vidéo.", Toast.LENGTH_LONG).show();
    }

    private void montrer(boolean oui) {
        if (page == null || cachee == !oui) return;
        cachee = !oui;
        fermerChoix();
        int v = oui ? View.VISIBLE : View.GONE;
        page.setVisibility(v); fin.setVisibility(v); if (tele != null) tele.montrer(oui);   // caché, la page continue de tourner : la séance continue
    }

    /* Le ■ : la question de fin, en gros boutons sous le bandeau. Sans réponse, elle se referme et la séance continue. */
    private void demanderFin() {
        if (choix != null) { fermerChoix(); return; }
        if (tele != null) tele.fermer();
        choix = new LinearLayout(this);
        choix.setPadding(dp(6), dp(6), dp(6), dp(6));
        GradientDrawable fond = new GradientDrawable(); fond.setColor(Color.argb(225, 20, 27, 35)); fond.setCornerRadius(dp(14)); choix.setBackground(fond);
        choix.addView(reponse("■  Arrêter, garder la vidéo", 0xffD83830, () -> finir(false)));
        choix.addView(reponse("⌂  Arrêter et revenir au menu", 0xffD83830, () -> finir(true)));
        choix.addView(reponse("Continuer à pédaler", 0xff34434f, this::fermerChoix));
        WindowManager.LayoutParams pos = new WindowManager.LayoutParams(-2, -2, posFin.type,
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE | WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL, PixelFormat.TRANSLUCENT);
        pos.gravity = Gravity.RIGHT | Gravity.TOP; pos.x = dp(8); pos.y = bande() + dp(4);
        try { wm.addView(choix, pos); } catch (RuntimeException e) { choix = null; return; }
        fin.setAlpha(1f);
        ui.postDelayed(fermerSeul, 10000);
    }
    private final Runnable fermerSeul = this::fermerChoix;
    private void fermerChoix() {
        ui.removeCallbacks(fermerSeul);
        if (choix == null) return;
        try { wm.removeView(choix); } catch (RuntimeException e) {}
        choix = null; fin.setAlpha(.7f);
    }
    private Button reponse(String texte, int couleur, Runnable action) {
        Button b = new Button(this); b.setText(texte); b.setAllCaps(false); b.setTextSize(17); b.setTextColor(Color.WHITE);
        GradientDrawable f = new GradientDrawable(); f.setColor(couleur); f.setCornerRadius(dp(10)); b.setBackground(f);
        b.setPadding(dp(14), 0, dp(14), 0);
        LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(-2, dp(54)); p.setMargins(dp(4), 0, dp(4), 0); b.setLayoutParams(p);
        b.setOnClickListener(v -> action.run());
        return b;
    }

    private void finir(boolean menu) {
        versMenu = menu;
        fermerChoix();
        fin.setEnabled(false); fin.setText("…");
        if (page != null) page.evaluateJavascript("window.SERIE && SERIE.finir()", null);
        ui.postDelayed(this::terminer, 15000);   // au cas où la page ne répond plus
    }

    /* La sortie est enregistrée : on laisse toujours une porte de sortie (le menu, ou « ⌂ Menu » sur la vidéo), aussi quand la page finit
       toute seule après 10 min sans pédaler. Le Menu perso déjà devant (bandeau caché) : rien à poser. */
    private void terminer() {
        if (!actif) return;
        actif = false;   // tout de suite : le menu qui revient ne doit plus voir de séance (sinon il relancerait ce service)
        if (versMenu) RetourMenu.aller(this);
        else if (!cachee) RetourMenu.poser(this, tele != null);
        stopSelf();
    }

    private int dp(int v) { return Math.round(v * getResources().getDisplayMetrics().density); }

    /** Ce que la page peut demander au lanceur. */
    final class Pont {
        @JavascriptInterface public void fini() { ui.post(Serie.this::terminer); }
    }

    @Override public void onDestroy() {
        actif = false;
        ui.removeCallbacksAndMessages(null);
        if (choix != null) fermerChoix();
        if (tele != null) { tele.retirer(); tele = null; }
        try { if (page != null) { wm.removeView(page); page.destroy(); } } catch (RuntimeException e) {}
        try { if (fin != null) wm.removeView(fin); } catch (RuntimeException e) {}
        page = null;
        super.onDestroy();
    }
}
