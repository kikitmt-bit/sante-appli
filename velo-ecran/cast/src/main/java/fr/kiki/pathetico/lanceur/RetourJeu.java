package fr.kiki.pathetico.lanceur;

import android.app.*;
import android.content.Intent;
import android.graphics.Color;
import android.graphics.PixelFormat;
import android.graphics.drawable.GradientDrawable;
import android.os.*;
import android.view.Gravity;
import android.view.WindowManager;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.Toast;

/* (7/12, Kiki) pendant qu'il choisit sa vidéo, un bouton par-dessus l'appli vidéo : « Retour au jeu » réduit la vidéo en petite fenêtre, en haut au centre,
   (Pip.reduire) et ramène Pathetico devant ; « ✕ » ramène le jeu sans vidéo. Lancé par le lien pathetico-velo://video du jeu. */
public class RetourJeu extends Service {
    static final String PAQUET = "paquet";
    private final Handler ui = new Handler(Looper.getMainLooper());
    private WindowManager wm;
    private LinearLayout vue;
    private String paquet;
    private volatile boolean occupe;

    @Override public IBinder onBind(Intent i) { return null; }

    @Override public int onStartCommand(Intent i, int flags, int startId) {
        if (i != null && i.getStringExtra(PAQUET) != null) paquet = i.getStringExtra(PAQUET);
        if (vue == null) montrer();
        return START_NOT_STICKY;
    }

    private void montrer() {
        NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
        Notification.Builder n;
        if (Build.VERSION.SDK_INT >= 26) {
            nm.createNotificationChannel(new NotificationChannel("retour_jeu", "Vidéo pendant le jeu", NotificationManager.IMPORTANCE_LOW));
            n = new Notification.Builder(this, "retour_jeu");
        } else n = new Notification.Builder(this);
        startForeground(43, n.setSmallIcon(android.R.drawable.ic_media_play).setContentTitle("Vidéo pendant le jeu")
            .setContentText("Choisis ta vidéo, puis touche « Retour au jeu ».").setOngoing(true).build());
        wm = (WindowManager) getSystemService(WINDOW_SERVICE);
        WindowManager.LayoutParams pos = new WindowManager.LayoutParams(-2, -2, Build.VERSION.SDK_INT >= 26 ?
            WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY : WindowManager.LayoutParams.TYPE_PHONE,
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE | WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL, PixelFormat.TRANSLUCENT);
        pos.gravity = Gravity.TOP | Gravity.CENTER_HORIZONTAL; pos.y = dp(14);
        vue = new LinearLayout(this);
        vue.setPadding(dp(6), dp(6), dp(6), dp(6));
        GradientDrawable fond = new GradientDrawable(); fond.setColor(Color.argb(200, 20, 27, 35)); fond.setCornerRadius(dp(14)); vue.setBackground(fond);
        vue.addView(bouton("↩  Retour au jeu, la vidéo en haut", 0xffD83830, this::retourAvecVideo));
        vue.addView(bouton("✕", 0xff34434f, this::retourSansVideo));
        try { wm.addView(vue, pos); } catch (RuntimeException e) {
            Toast.makeText(this, "Autorise Menu perso à apparaître par-dessus les autres applications.", Toast.LENGTH_LONG).show(); vue = null; stopSelf();
        }
    }

    private Button bouton(String texte, int couleur, Runnable action) {
        Button b = new Button(this); b.setText(texte); b.setAllCaps(false); b.setTextSize(19); b.setTextColor(Color.WHITE);
        GradientDrawable f = new GradientDrawable(); f.setColor(couleur); f.setCornerRadius(dp(10)); b.setBackground(f);
        b.setPadding(dp(18), dp(8), dp(18), dp(8));
        LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(-2, dp(58)); p.setMargins(dp(4), 0, dp(4), 0); b.setLayoutParams(p);
        b.setOnClickListener(v -> action.run());
        return b;
    }

    private void retourAvecVideo() {
        if (occupe) return; occupe = true;
        new Thread(() -> {
            boolean reduite = paquet != null && Pip.reduire(paquet);
            if (!reduite) {
                ui.post(() -> Toast.makeText(this, "Lance d'abord ta vidéo, puis touche « Retour au jeu ».", Toast.LENGTH_LONG).show());
                occupe = false; return;
            }
            SystemClock.sleep(400);   // la petite fenêtre se pose, puis le jeu passe devant
            Pip.devant(this, Pip.jeu());
            Pip.placer(paquet);       // seulement maintenant : le retour du jeu la renvoyait en bas à droite
            revenir();
        }, "retour-jeu").start();
    }

    private void retourSansVideo() {
        if (occupe) return; occupe = true;
        new Thread(this::revenir, "retour-jeu").start();
    }

    private void revenir() {
        if (!Pip.devant(this, Pip.jeu()))
            ui.post(() -> startActivity(new Intent(this, Accueil.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)));
        ui.post(this::stopSelf);
    }

    @Override public void onDestroy() {
        if (vue != null) try { wm.removeView(vue); } catch (RuntimeException e) {}
        vue = null;
        super.onDestroy();
    }

    private int dp(int v) { return Math.round(v * getResources().getDisplayMetrics().density); }
}
