package fr.kiki.pathetico.lanceur;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ComponentName;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.view.Gravity;
import android.view.View;
import android.view.WindowManager;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.TextView;

import androidx.browser.customtabs.CustomTabsClient;
import androidx.browser.customtabs.CustomTabsServiceConnection;
import androidx.browser.customtabs.CustomTabsSession;
import androidx.browser.trusted.TrustedWebActivityDisplayMode;
import androidx.browser.trusted.TrustedWebActivityIntentBuilder;

/** Menu de la console du vélo. */
public class Lanceur extends Activity {
    static final String PATHETICO = "https://pathetico.pages.dev/?machine=velo&cable=1";   // (1/12, étape 2) cable=1 : le jeu écoute le câble (jeu/cable.js)
    static final String[][] APPLIS = {{"L'écran du PC", "com.limelight"}};

    private static final String CHROME = "com.android.chrome";
    private CustomTabsServiceConnection chromeConnection;
    TextView message;

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        LinearLayout tout = new LinearLayout(this);
        tout.setOrientation(LinearLayout.VERTICAL);
        tout.setGravity(Gravity.CENTER);
        tout.setBackgroundColor(Color.rgb(0x22, 0x31, 0x5A));
        tout.setPadding(48, 32, 48, 32);

        TextView titre = new TextView(this);
        titre.setText("Menu perso");
        titre.setTextSize(40);
        titre.setTextColor(Color.rgb(0xF8, 0xC8, 0x38));
        titre.setGravity(Gravity.CENTER);
        tout.addView(titre);

        TextView sous = new TextView(this);
        sous.setText("Que veux-tu ouvrir ?");
        sous.setTextSize(20);
        sous.setTextColor(Color.WHITE);
        sous.setGravity(Gravity.CENTER);
        sous.setPadding(0, 8, 0, 24);
        tout.addView(sous);

        for (final String[] a : APPLIS) bouton(tout, a[0], new View.OnClickListener() { public void onClick(View v) { lancer(a[1], a[0]); } });
        bouton(tout, "Pathetico sur le vélo (Chrome)", new View.OnClickListener() { public void onClick(View v) { jeuPleinEcran(); } });
        // (1/12, étape 1 du plan) « Tester le vélo » : chiffres en direct, ordres à la main, journal (jeu/velo_test.js)
        bouton(tout, "Tester le vélo (Chrome)", new View.OnClickListener() { public void onClick(View v) { chrome(PATHETICO + "&test_velo=1"); } });
        bouton(tout, "Aller au menu d’origine", v -> menuOrigine());
        if (!(this instanceof Accueil)) bouton(tout, "Retour", v -> finish());

        message = new TextView(this);
        message.setTextSize(18);
        message.setTextColor(Color.rgb(0xF8, 0x9F, 0x90));
        message.setGravity(Gravity.CENTER);
        message.setPadding(0, 16, 0, 0);
        tout.addView(message);
        setContentView(tout);
        cable();
    }

    /* (1/12, étape 2 du plan du vélo) le câble pour le jeu : le programme libcable.so de l'appli d'essai (fr.kiki.pathetico.velo), en
       administrateur ; il lit les tours de pédale qu'iConsole+ reçoit du vélo et les sert au jeu (http://127.0.0.1:8781/flux) : le jeu
       voit l'arrêt du pédalage en ~1 s au lieu de 4. Lancé à chaque ouverture ; s'il tourne déjà, il ne fait rien. */
    void cable() {
        new Thread(new Runnable() { public void run() {
            String r = "";
            try {
                Process q = Runtime.getRuntime().exec(new String[]{"su", "0", "sh", "-c",
                    "for f in /data/app/fr.kiki.pathetico.velo*/lib/arm/libcable.so /data/app/*/fr.kiki.pathetico.velo*/lib/arm/libcable.so; do "
                    + "[ -f \"$f\" ] && { chmod 755 \"$f\"; \"$f\"; exit; }; done; echo introuvable"});
                java.io.BufferedReader b = new java.io.BufferedReader(new java.io.InputStreamReader(q.getInputStream()));
                String x; while ((x = b.readLine()) != null) r += x;
                b.close(); q.waitFor();
            } catch (Exception e) { r = "impossible"; }
            final String m = r.contains("lancé") || r.contains("déjà") ? "Câble du vélo : prêt pour le jeu." : "Câble du vélo : " + r;
            runOnUiThread(new Runnable() { public void run() { if (message.getText().length() == 0) message.setText(m); } });
        } }, "cable").start();
    }

    void lancer(String paquet, String nom) {
        Intent i = getPackageManager().getLaunchIntentForPackage(paquet);
        if (i == null) { message.setText("« " + nom + " » n'est pas encore installé sur l'écran du vélo."); return; }
        startActivity(i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
    }

    private void menuOrigine() {
        Intent destination = new Intent(Intent.ACTION_MAIN)
                .setClassName("com.iconsole.tft", "com.iconsole.tft.bike.ui.main.BikeActivity");
        try {
            startActivity(destination.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
        } catch (ActivityNotFoundException e) {
            message.setText("Le menu iConsole+ est indisponible.");
        }
    }

    private void jeuPleinEcran() {
        if (chromeConnection != null) return;
        chromeConnection = new CustomTabsServiceConnection() {
            @Override
            public void onCustomTabsServiceConnected(ComponentName name, CustomTabsClient client) {
                try {
                    client.warmup(0);
                    CustomTabsSession session = client.newSession(null);
                    if (session == null) {
                        chrome(PATHETICO + "&menu_perso=1");
                        return;
                    }
                    new TrustedWebActivityIntentBuilder(Uri.parse(PATHETICO + "&menu_perso=1"))
                            .setDisplayMode(new TrustedWebActivityDisplayMode.ImmersiveMode(
                                    true, WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_DEFAULT))
                            .build(session)
                            .launchTrustedWebActivity(Lanceur.this);
                } catch (ActivityNotFoundException e) {
                    chrome(PATHETICO + "&menu_perso=1");
                } finally {
                    deconnecterChrome();
                }
            }

            @Override
            public void onServiceDisconnected(ComponentName name) {
                deconnecterChrome();
            }
        };
        if (!CustomTabsClient.bindCustomTabsService(this, CHROME, chromeConnection)) {
            chromeConnection = null;
            chrome(PATHETICO + "&menu_perso=1");
        }
    }

    private void deconnecterChrome() {
        if (chromeConnection == null) return;
        unbindService(chromeConnection);
        chromeConnection = null;
    }

    @Override
    protected void onDestroy() {
        deconnecterChrome();
        super.onDestroy();
    }

    void chrome(String adresse) {
        Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse(adresse)).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        try { startActivity(new Intent(i).setPackage("com.android.chrome")); }
        catch (Exception e) {
            try { startActivity(i); } catch (Exception e2) { message.setText("Pas de navigateur pour ouvrir Pathetico."); }
        }
    }

    void bouton(LinearLayout ou, String texte, View.OnClickListener l) {
        Button b = new Button(this);
        b.setText(texte);
        b.setTextSize(24);
        b.setAllCaps(false);
        b.setOnClickListener(l);
        LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(720, -2);
        p.setMargins(0, 10, 0, 10);
        ou.addView(b, p);
    }
}
