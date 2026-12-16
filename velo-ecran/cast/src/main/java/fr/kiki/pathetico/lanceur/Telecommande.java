package fr.kiki.pathetico.lanceur;

import android.annotation.SuppressLint;
import android.content.Context;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.Paint;
import android.graphics.PixelFormat;
import android.graphics.drawable.GradientDrawable;
import android.media.AudioManager;
import android.os.Handler;
import android.os.Looper;
import android.view.Gravity;
import android.view.KeyEvent;
import android.view.MotionEvent;
import android.view.View;
import android.view.WindowManager;
import android.widget.Button;
import android.widget.LinearLayout;

import java.io.OutputStream;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/* (17/12, Kiki : « dans Twitch, je n'arrive pas à revenir en arrière ») S0undTV, l'appli Twitch du vélo, est faite pour une télé : sans
   télécommande, pas de retour ni de pause. Un tout petit bouton discret (une croix) à gauche du ■ (Serie.java) ou du « ⌂ Menu »
   (RetourMenu.java) ouvre une télécommande transparente sous le bandeau : flèches, OK, Retour, Pause, Menu perso. Elle se referme en retouchant
   le bouton, ou seule après 15 s sans toucher. Twitch seulement : YouTube, Stremio et Kodi se pilotent déjà au doigt (Kiki). Ses fenêtres ne
   prennent jamais la main : les touches envoyées par Touches.java vont donc à l'appli qui est dessous. */
final class Telecommande {
    private static final int SEULE = 15000;   // ms sans toucher avant de se refermer
    private final Context c;
    private final WindowManager wm;
    private final Handler ui = new Handler(Looper.getMainLooper());
    private final int type;
    private final Runnable avant, menu, seule = this::fermer;
    private final GradientDrawable fondCroix = new GradientDrawable();
    private View croix;              // le petit bouton
    private LinearLayout panneau;    // la télécommande ouverte
    private ExecutorService file;    // ce qui parle à Touches.java, dans l'ordre et jamais sur le fil de l'écran
    private Process touches;         // utilisé seulement dans « file »

    /** Le nom donné par la tuile (« Twitch ») ou par « Autres applis » (« S0undTV »). */
    static boolean pour(String lecteur) { return lecteur != null && (lecteur.startsWith("Twitch") || lecteur.startsWith("S0undTV")); }

    /** voisin : le bouton à sa droite ; avant : à faire avant de s'ouvrir ; menu : ce que fait « Menu perso ». */
    Telecommande(Context c, WindowManager wm, View voisin, int type, Runnable avant, Runnable menu) {
        this.c = c; this.wm = wm; this.type = type; this.avant = avant; this.menu = menu;
        croix = new View(c) {
            private final Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
            @Override protected void onDraw(Canvas k) {   // une croix directionnelle, dessinée (aucun caractère sûr dans la police)
                float x = getWidth() / 2f, y = getHeight() / 2f, l = dp(7), e = dp(2) + .5f;
                p.setColor(Color.WHITE);
                k.drawRoundRect(x - l, y - e, x + l, y + e, dp(1), dp(1), p);
                k.drawRoundRect(x - e, y - l, x + e, y + l, dp(1), dp(1), p);
            }
        };
        fondCroix.setCornerRadius(dp(8)); croix.setBackground(fondCroix); repos();
        croix.setContentDescription("Télécommande");
        croix.setOnClickListener(v -> { if (panneau == null) ouvrir(); else fermer(); });
        voisin.measure(0, 0);
        WindowManager.LayoutParams pos = pose(dp(34), Serie.hauteurBouton(c));
        pos.x = dp(8) + voisin.getMeasuredWidth() + dp(6); pos.y = dp(3);
        try { wm.addView(croix, pos); } catch (RuntimeException e) { croix = null; }
    }

    private void repos() { fondCroix.setColor(Color.argb(120, 12, 18, 30)); croix.setAlpha(.6f); }

    /** En quittant Twitch, le son coupé par « Pause » sur un direct revient : les autres applis ne doivent jamais rester muettes. */
    private void rendreLeSon() {
        ((AudioManager) c.getSystemService(Context.AUDIO_SERVICE)).adjustStreamVolume(AudioManager.STREAM_MUSIC, AudioManager.ADJUST_UNMUTE, 0);
    }

    void montrer(boolean oui) { fermer(); if (!oui) rendreLeSon(); if (croix != null) croix.setVisibility(oui ? View.VISIBLE : View.GONE); }

    void retirer() {
        fermer(); rendreLeSon();
        if (croix != null) try { wm.removeView(croix); } catch (RuntimeException e) {}
        croix = null;
    }

    private void ouvrir() {
        avant.run();
        file = Executors.newSingleThreadExecutor();
        file.execute(() -> {
            try {
                touches = new ProcessBuilder("su", "0", "env", "CLASSPATH=" + c.getPackageCodePath(), "app_process", "/", Touches.class.getName())
                    .redirectErrorStream(true).redirectOutput(new java.io.File("/dev/null")).start();
            } catch (Exception e) { android.util.Log.w("Telecommande", "touches : " + e); }
        });
        panneau = new LinearLayout(c); panneau.setOrientation(LinearLayout.VERTICAL); panneau.setPadding(dp(8), dp(8), dp(8), dp(8));
        GradientDrawable f = new GradientDrawable(); f.setColor(Color.argb(150, 12, 18, 30)); f.setCornerRadius(dp(16)); panneau.setBackground(f);
        rangee(null, fleche("▲", KeyEvent.KEYCODE_DPAD_UP), null);
        rangee(fleche("◀", KeyEvent.KEYCODE_DPAD_LEFT), fleche("OK", KeyEvent.KEYCODE_DPAD_CENTER), fleche("▶", KeyEvent.KEYCODE_DPAD_RIGHT));
        rangee(null, fleche("▼", KeyEvent.KEYCODE_DPAD_DOWN), null);
        rangee(fleche("Retour", KeyEvent.KEYCODE_BACK), bouton("Pause", () -> envoyer("pause\n")));   // en direct : le son coupé (Touches.java)
        rangee(bouton("⌂ Menu perso", () -> { fermer(); menu.run(); }));
        WindowManager.LayoutParams pos = pose(dp(196), -2);
        pos.x = dp(8); pos.y = Serie.hauteurBouton(c) + dp(10);
        try { wm.addView(panneau, pos); } catch (RuntimeException e) { panneau = null; arreterTouches(); return; }
        fondCroix.setColor(0xff6441a5); croix.setAlpha(1f);
        rearmer();
    }

    void fermer() {
        ui.removeCallbacksAndMessages(null);
        if (panneau == null) return;
        try { wm.removeView(panneau); } catch (RuntimeException e) {}
        panneau = null; repos(); arreterTouches();
    }

    private void arreterTouches() {
        ExecutorService x = file; file = null;
        if (x == null) return;
        x.execute(() -> {   // l'entrée fermée, Touches.java relève la touche tenue et s'arrête tout seul
            if (touches != null) try { touches.getOutputStream().close(); } catch (Exception e) {}
            touches = null;
        });
        x.shutdown();
    }

    private void rearmer() { ui.removeCallbacks(seule); ui.postDelayed(seule, SEULE); }

    private void envoyer(String gestes) {
        if (file == null) return;
        file.execute(() -> {
            if (touches == null) return;
            try { OutputStream o = touches.getOutputStream(); o.write(gestes.getBytes("UTF-8")); o.flush(); }
            catch (Exception e) { android.util.Log.w("Telecommande", "touche perdue : " + e); }
        });
    }

    /* une touche de télécommande : enfoncée tant que le doigt reste dessus (tenue, une flèche défile) */
    @SuppressLint("ClickableViewAccessibility")
    private Button fleche(String texte, int touche) {
        Button b = bouton(texte, () -> {});
        b.setOnTouchListener((v, e) -> {
            int a = e.getActionMasked();
            if (a == MotionEvent.ACTION_DOWN) { ui.removeCallbacks(seule); envoyer("+" + touche + "\n"); }
            else if (a == MotionEvent.ACTION_UP || a == MotionEvent.ACTION_CANCEL) { rearmer(); envoyer("-" + touche + "\n"); }
            return false;   // le bouton garde son effet d'appui
        });
        return b;
    }

    private Button bouton(String texte, Runnable action) {
        Button b = new Button(c); b.setText(texte); b.setAllCaps(false); b.setTextSize(16); b.setTextColor(Color.WHITE); b.setSingleLine(true);
        GradientDrawable f = new GradientDrawable(); f.setColor(Color.argb(60, 255, 255, 255)); f.setCornerRadius(dp(10));
        b.setBackground(new android.graphics.drawable.RippleDrawable(android.content.res.ColorStateList.valueOf(0x88ffffff), f, null));
        b.setPadding(0, 0, 0, 0); b.setMinWidth(0); b.setMinimumWidth(0); b.setMinHeight(0); b.setMinimumHeight(0); b.setStateListAnimator(null);
        b.setOnClickListener(v -> { rearmer(); action.run(); });
        return b;
    }

    private void rangee(View... v) {
        LinearLayout l = new LinearLayout(c);
        for (View x : v) {
            LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(0, dp(50), 1); p.setMargins(dp(3), dp(3), dp(3), dp(3));
            l.addView(x == null ? new View(c) : x, p);
        }
        panneau.addView(l);
    }

    private WindowManager.LayoutParams pose(int large, int haut) {
        WindowManager.LayoutParams p = new WindowManager.LayoutParams(large, haut, type,
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE | WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL, PixelFormat.TRANSLUCENT);
        p.gravity = Gravity.RIGHT | Gravity.TOP;
        return p;
    }

    private int dp(int v) { return Math.round(v * c.getResources().getDisplayMetrics().density); }
}
