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
    // (6/12) Échappée Belle, le nouveau jeu de vélo : la Promenade, publiée avec Pathetico (riviere/outils/pathetico.py), le câble écouté
    static final String ECHAPPEE = "https://pathetico.pages.dev/velo/promenade/?cable=1";
    static final String[][] APPLIS = {{"L'écran du PC", "com.limelight"}};

    private static final String CHROME = "com.android.chrome";
    private CustomTabsServiceConnection chromeConnection;
    TextView message;

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        if (b != null) { lecteur = b.getParcelable("lecteur"); exportId = b.getLong("export"); }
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
        bouton(tout, "Échappée Belle : la Promenade", v -> { if (quitterModeVideo()) pleinEcran(ECHAPPEE + "&menu_perso=1"); });
        bouton(tout, "Pathetico sur le vélo (Chrome)", new View.OnClickListener() { public void onClick(View v) { jeuPleinEcran(); } });
        bouton(tout, "Vélo + vidéo", v -> choisirVideo());
        bouton(tout, "Mes séances vidéo", v -> historique());
        // (1/12, étape 1 du plan) « Tester le vélo » : chiffres en direct, ordres à la main, journal (jeu/velo_test.js)
        bouton(tout, "Tester le vélo (Chrome)", v -> { if (quitterModeVideo()) chrome(PATHETICO + "&test_velo=1"); });
        bouton(tout, "Aller au menu d’origine", v -> menuOrigine());
        if (!(this instanceof Accueil)) bouton(tout, "Retour", v -> finish());

        message = new TextView(this);
        message.setTextSize(18);
        message.setTextColor(Color.rgb(0xF8, 0x9F, 0x90));
        message.setGravity(Gravity.CENTER);
        message.setPadding(0, 16, 0, 0);
        tout.addView(message);
        android.widget.ScrollView page = new android.widget.ScrollView(this);
        page.setFillViewport(true);
        page.addView(tout);
        setContentView(page);
        cable();
        retourVideo(getIntent());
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

    private Intent lecteur;
    private long exportId;

    private void choisirVideo() {
        new android.app.AlertDialog.Builder(this).setTitle("Vélo + vidéo")
            .setItems(new String[]{"Kodi", "Autre application installée"}, (dlg, i) -> {
                if (i == 0) {
                    Intent kodi = getPackageManager().getLaunchIntentForPackage("org.xbmc.kodi");
                    if (kodi == null) { message.setText("Installe Kodi sur la console pour le lancer."); return; }
                    ouvrirVideo(kodi);
                } else {
                    java.util.TreeMap<String, Intent> choix = new java.util.TreeMap<>(String.CASE_INSENSITIVE_ORDER);
                    for (String cat : new String[]{Intent.CATEGORY_LAUNCHER, Intent.CATEGORY_LEANBACK_LAUNCHER}) {
                        Intent recherche = new Intent(Intent.ACTION_MAIN).addCategory(cat);
                        for (android.content.pm.ResolveInfo app : getPackageManager().queryIntentActivities(recherche, 0)) {
                            String pkg = app.activityInfo.packageName;
                            if (!pkg.equals(getPackageName())) choix.put(app.loadLabel(getPackageManager()) + " · " + pkg,
                                new Intent(recherche).setClassName(pkg, app.activityInfo.name));
                        }
                    }
                    String[] noms = choix.keySet().toArray(new String[0]);
                    new android.app.AlertDialog.Builder(this).setTitle("Choisir un lecteur").setItems(noms,
                        (d, n) -> ouvrirVideo(choix.get(noms[n]))).show();
                }
            }).show();
    }

    private void ouvrirVideo(Intent i) {
        if (android.os.Build.VERSION.SDK_INT >= 23 && !android.provider.Settings.canDrawOverlays(this)) {
            lecteur = i;
            try { startActivityForResult(new Intent(android.provider.Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
                    Uri.parse("package:" + getPackageName())), 81); }
            catch (ActivityNotFoundException e) { message.setText("Autorise Menu perso à apparaître par-dessus les autres applications dans les réglages Android."); }
            return;
        }
        Intent bandeau = new Intent(this, Bandeau.class);
        if (android.os.Build.VERSION.SDK_INT >= 26) startForegroundService(bandeau); else startService(bandeau);
        try { startActivity(i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); }
        catch (ActivityNotFoundException e) { message.setText("Ce lecteur est indisponible."); }
    }

    private void historique() {
        try (Seances db = new Seances(this);
             android.database.Cursor c = db.getReadableDatabase().rawQuery("SELECT id,debut,duree,metres,fin,ticket,envoyee FROM sorties ORDER BY id DESC", null)) {
            java.util.ArrayList<String> noms = new java.util.ArrayList<>();
            java.util.ArrayList<Long> ids = new java.util.ArrayList<>();
            while (c.moveToNext()) {
                ids.add(c.getLong(0));
                noms.add(android.text.format.DateFormat.format("dd/MM HH:mm", c.getLong(1)) + "   " +
                    Seances.duree(c.getLong(2)) + String.format(java.util.Locale.FRANCE, "   %.2f km", c.getDouble(3)/1000) +
                    (c.isNull(4) ? " · en cours" : c.isNull(5) || c.getDouble(3)<=0 ? " · locale" : c.getInt(6)==1 ? " · envoyée" : " · à envoyer"));
            }
            android.app.AlertDialog.Builder d = new android.app.AlertDialog.Builder(this).setTitle("Séances vélo + vidéo");
            if (ids.isEmpty()) d.setMessage("Tes séances enregistrées apparaîtront ici.");
            else d.setItems(noms.toArray(new String[0]), (dlg, n) -> {
                exportId = ids.get(n);
                Intent fichier = new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
                    .setType("text/csv").putExtra(Intent.EXTRA_TITLE, "velo-video-" + exportId + ".csv");
                try { startActivityForResult(fichier, 82); }
                catch (ActivityNotFoundException e) { message.setText("Aucun sélecteur de fichiers disponible sur la console."); }
            });
            if (db.transfert(false)!=null) d.setNeutralButton("Envoyer à Pathetico",(dlg,n)->transmettreVideo(false));
            d.setNegativeButton("Fermer", null).show();
        }
    }

    @Override protected void onSaveInstanceState(Bundle b) {
        super.onSaveInstanceState(b); b.putParcelable("lecteur", lecteur); b.putLong("export", exportId);
    }

    @Override protected void onActivityResult(int req, int result, Intent data) {
        super.onActivityResult(req, result, data);
        if (req == 81 && lecteur != null) {
            Intent i = lecteur; lecteur = null;
            if (android.provider.Settings.canDrawOverlays(this)) ouvrirVideo(i);
            else message.setText("Le mode vidéo nécessite l’autorisation du bandeau.");
        }
        if (req == 82 && result == RESULT_OK && data != null && data.getData() != null) {
            try (Seances db = new Seances(this); java.io.OutputStream out = getContentResolver().openOutputStream(data.getData())) {
                db.exporter(exportId, out); message.setText("Séance exportée.");
            } catch (Exception e) { message.setText("Export impossible. La séance reste sur le vélo."); }
        }
    }

    void lancer(String paquet, String nom) {
        Intent i = getPackageManager().getLaunchIntentForPackage(paquet);
        if (i == null) { message.setText("« " + nom + " » n'est pas encore installé sur l'écran du vélo."); return; }
        startActivity(i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
    }

    private void menuOrigine() {
        if (!quitterModeVideo()) return;
        Intent destination = new Intent(Intent.ACTION_MAIN)
                .setClassName("com.iconsole.tft", "com.iconsole.tft.bike.ui.main.BikeActivity");
        try {
            startActivity(destination.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
        } catch (ActivityNotFoundException e) {
            message.setText("Le menu iConsole+ est indisponible.");
        }
    }

    private boolean quitterModeVideo() {
        if (Bandeau.enSeance) { message.setText("Termine la séance vidéo depuis la pastille avant de changer de mode."); return false; }
        stopService(new Intent(this, Bandeau.class)); return true;
    }

    private boolean transmettreVideo(boolean jouer) {
        try (Seances db = new Seances(this)) {
            Uri url = db.transfert(jouer);
            if (url == null) return false;
            chrome(url.toString()); return true;
        }
    }
    @Override protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent); setIntent(intent); retourVideo(intent);
    }
    private void retourVideo(Intent intent) {
        Uri u = intent == null ? null : intent.getData();
        if (u == null || !"pathetico-velo".equals(u.getScheme()) || !"menu".equals(u.getHost()) || !"/recu".equals(u.getPath())) return;
        try (Seances db = new Seances(this)) {
            if (!db.acquitter(u.getQueryParameter("lots"))) return;
        }
        setIntent(new Intent()); message.setText("Séances vidéo reçues par Pathetico.");
        if ("jeu".equals(u.getQueryParameter("suite"))) jeuPleinEcran();
    }
    private void jeuPleinEcran() {
        if (!quitterModeVideo()) return;
        if (chromeConnection != null || transmettreVideo(true)) return;
        pleinEcran(PATHETICO + "&menu_perso=1");
    }
    /* une page en plein écran dans Chrome (activité web de confiance, mode immersif), sinon un onglet ordinaire */
    private void pleinEcran(final String adresse) {
        if (chromeConnection != null) return;
        chromeConnection = new CustomTabsServiceConnection() {
            @Override
            public void onCustomTabsServiceConnected(ComponentName name, CustomTabsClient client) {
                try {
                    client.warmup(0);
                    CustomTabsSession session = client.newSession(null);
                    if (session == null) {
                        chrome(adresse);
                        return;
                    }
                    new TrustedWebActivityIntentBuilder(Uri.parse(adresse))
                            .setDisplayMode(new TrustedWebActivityDisplayMode.ImmersiveMode(
                                    true, WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_DEFAULT))
                            .build(session)
                            .launchTrustedWebActivity(Lanceur.this);
                } catch (ActivityNotFoundException e) {
                    chrome(adresse);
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
            chrome(adresse);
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
