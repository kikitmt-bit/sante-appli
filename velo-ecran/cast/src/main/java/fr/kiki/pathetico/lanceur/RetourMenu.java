package fr.kiki.pathetico.lanceur;

import android.app.*;
import android.content.Context;
import android.content.Intent;
import android.graphics.Color;
import android.graphics.PixelFormat;
import android.graphics.drawable.GradientDrawable;
import android.media.AudioManager;
import android.os.*;
import android.view.Gravity;
import android.view.WindowManager;
import android.widget.Button;

/* (15/12, Kiki : « une fois la séance arrêtée, le bouton disparaît et je reste bloqué dans Stremio ») la porte de sortie d'un lecteur vidéo
   quand aucune séance ne tourne : un petit « ⌂ Menu » à la place du ■, en haut à droite. Posé après une séance arrêtée en gardant la vidéo
   (Serie.java) et avec « Juste regarder, sans pédaler ». Un toucher : la vidéo se met en pause, le Menu perso revient, le bouton s'en va. */
public class RetourMenu extends Service {
    private WindowManager wm;
    private Button bouton;
    private Telecommande tele;   // sur Twitch, elle reste à côté

    @Override public IBinder onBind(Intent i) { return null; }

    static void poser(Context c, boolean telecommande) {
        Intent i = new Intent(c, RetourMenu.class).putExtra("telecommande", telecommande);
        if (Build.VERSION.SDK_INT >= 26) c.startForegroundService(i); else c.startService(i);
    }

    /** Quitter le lecteur : la vidéo se tait (elle reprendra là), puis le Menu perso devant. On prend la sortie son puis on la rend : les lecteurs
        se mettent en pause. Jamais la touche « pause » (KEYCODE_MEDIA_PAUSE) : sans vidéo en cours, elle bloque Stremio (« ne répond pas », 15/12). */
    static void aller(Context c) {
        AudioManager son = (AudioManager) c.getSystemService(AUDIO_SERVICE);
        AudioManager.OnAudioFocusChangeListener rien = x -> {};
        son.requestAudioFocus(rien, AudioManager.STREAM_MUSIC, AudioManager.AUDIOFOCUS_GAIN);
        son.abandonAudioFocus(rien);
        c.startActivity(new Intent(c, Accueil.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
    }

    @Override public int onStartCommand(Intent i, int flags, int startId) {
        NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
        Notification.Builder n;
        if (Build.VERSION.SDK_INT >= 26) {
            nm.createNotificationChannel(new NotificationChannel("retour_menu", "Retour au Menu perso", NotificationManager.IMPORTANCE_LOW));
            n = new Notification.Builder(this, "retour_menu");
        } else n = new Notification.Builder(this);
        startForeground(46, n.setSmallIcon(android.R.drawable.ic_menu_revert).setContentTitle("Retour au Menu perso")
            .setContentText("Le bouton « ⌂ Menu », en haut à droite de la vidéo.").setOngoing(true).build());
        if (bouton != null) return START_NOT_STICKY;
        wm = (WindowManager) getSystemService(WINDOW_SERVICE);
        bouton = new Button(this); bouton.setText("⌂ Menu"); bouton.setAllCaps(false); bouton.setTextSize(13); bouton.setTextColor(Color.WHITE);
        GradientDrawable f = new GradientDrawable(); f.setColor(Color.argb(120, 12, 18, 30)); f.setCornerRadius(dp(8)); bouton.setBackground(f);
        bouton.setPadding(dp(10), 0, dp(10), 0); bouton.setMinWidth(0); bouton.setMinimumWidth(0); bouton.setMinHeight(0); bouton.setMinimumHeight(0);
        bouton.setAlpha(.7f);
        bouton.setOnClickListener(v -> quitter());
        WindowManager.LayoutParams pos = new WindowManager.LayoutParams(-2, Serie.hauteurBouton(this), Build.VERSION.SDK_INT >= 26 ?
            WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY : WindowManager.LayoutParams.TYPE_PHONE,
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE | WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL, PixelFormat.TRANSLUCENT);
        pos.gravity = Gravity.RIGHT | Gravity.TOP; pos.x = dp(8); pos.y = dp(3);   // la place du ■
        try { wm.addView(bouton, pos); } catch (RuntimeException e) { bouton = null; stopSelf(); return START_NOT_STICKY; }
        if (i != null && i.getBooleanExtra("telecommande", false)) tele = new Telecommande(this, wm, bouton, pos.type, () -> {}, this::quitter);
        return START_NOT_STICKY;
    }

    private void quitter() { if (bouton != null) bouton.setEnabled(false); aller(this); stopSelf(); }

    @Override public void onDestroy() {
        if (tele != null) tele.retirer();
        tele = null;
        if (bouton != null) try { wm.removeView(bouton); } catch (RuntimeException e) {}
        bouton = null;
        super.onDestroy();
    }

    private int dp(int v) { return Math.round(v * getResources().getDisplayMetrics().density); }
}
