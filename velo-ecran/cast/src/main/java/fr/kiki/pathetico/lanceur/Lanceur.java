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
    // (9/12) Pathetico monde, à l'essai : « Le tour du bourg » du nouveau monde (branche pathetico-monde), publié à part sous /monde/ ; le vrai Pathetico ne change pas
    static final String MONDE = "https://pathetico.pages.dev/monde/?machine=velo&cable=1";

    private static final String CHROME = "com.android.chrome";
    private CustomTabsServiceConnection chromeConnection;
    TextView message;

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        if (b != null) { lecteur = b.getParcelable("lecteur"); exportId = b.getLong("export"); }
        LinearLayout tout = new LinearLayout(this);
        tout.setOrientation(LinearLayout.VERTICAL);
        tout.setBackgroundColor(0xff101a22);
        tout.setPadding(dp(20),dp(12),dp(20),dp(12));
        section(tout,"Ma console");
        LinearLayout jeux=rangee(tout);
        tuile(jeux,"Streamer le PC",0xff12615d,v->streamer());
        tuile(jeux,"Pathetico",0xff244c70,v->jeuPleinEcran());
        tuile(jeux,"Échappée Belle",0xffb8462f,v->{if(quitterModeVideo()) pleinEcran(ECHAPPEE+"&menu_perso=1");});
        tuile(jeux,"Tour du bourg (essai)",0xff3d6b3a,v->{if(quitterModeVideo()) pleinEcran(MONDE+"&menu_perso=1");});
        section(tout,"Vidéo + vélo");
        LinearLayout videos=rangee(tout);
        tuile(videos,"Red Zone NFL",0xff9a2a2a,v->redZone(null));
        tuile(videos,"Kodi",0xff255778,v->video("org.xbmc.kodi","Kodi"));
        tuile(videos,"YouTube Premium",0xff873746,v->video("org.smarttube.stable","SmartTube"));
        LinearLayout suite=rangee(tout);
        nba=tuile(suite,"Résumé NBA",0xff1d428a,v->resumeNba(null));
        nba.setEnabled(false); nba.setAlpha(.45f);
        tuile(suite,"Stremio",0xff534579,v->video("com.stremio.one","Stremio"));
        tuile(suite,"S0undTV",0xff654580,v->video("com.s0und.s0undtv","S0undTV"));
        section(tout,"Console");
        LinearLayout outils=rangee(tout);
        tuile(outils,"Historique",0xff34434f,v->historique());
        tuile(outils,"Autres applis",0xff34434f,v->choisirVideo());
        LinearLayout reglages=rangee(tout);
        tuile(reglages,"Tester le vélo",0xff34434f,v->{if(quitterModeVideo()) pleinEcran(PATHETICO+"&test_velo=1&menu_perso=1");});   // (9/12, Kiki) dans la fenêtre plein écran du jeu : plus un nouvel onglet de Chrome à chaque fois
        tuile(reglages,"Menu d’origine",0xff34434f,v->menuOrigine());
        if (!(this instanceof Accueil)) tuile(rangee(tout),"Retour",0xff34434f,v->finish());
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
        if (RedZone.actif) { message.setText("Termine d'abord la Red Zone : tuile Red Zone NFL, puis « ■ Fin »."); return; }
        if (NbaNuit.actif) { message.setText("Termine d'abord le résumé NBA : tuile Résumé NBA, puis « ■ Fin »."); return; }
        if (android.os.Build.VERSION.SDK_INT >= 23 && !android.provider.Settings.canDrawOverlays(this)) {
            lecteur = i;
            try { startActivityForResult(new Intent(android.provider.Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
                    Uri.parse("package:" + getPackageName())), 81); }
            catch (ActivityNotFoundException e) { message.setText("Autorise Menu perso à apparaître par-dessus les autres applications dans les réglages Android."); }
            return;
        }
        serieDemandee = android.os.SystemClock.elapsedRealtime();
        if (Serie.actif) { lancerSerie(null, null); lancerLecteur(i); return; }   // une séance en cours : on change seulement de lecteur
        final String[] cles = {"tranquille", "normal", "costaud", null};
        new android.app.AlertDialog.Builder(this).setTitle("Ta séance")
            .setItems(new String[]{"Tranquille", "Normal", "Costaud", "Juste regarder, sans pédaler"}, (dlg, n) -> {
                serieDemandee = android.os.SystemClock.elapsedRealtime();
                if (cles[n] != null) lancerSerie(cles[n], null); else RetourMenu.poser(this);   // sans séance : le petit « ⌂ Menu », pour ne jamais rester bloqué dans le lecteur
                lancerLecteur(i);
            }).show();
    }

    /* (9/12, Kiki) vélo + série : le bandeau du haut (Serie.java) ; l'effort est choisi une fois au lancement, la résistance suit toute seule.
       L'ancienne pastille (Bandeau.java, réglage à la main) n'est plus lancée ; ses séances restent dans l'historique. */
    private long serieDemandee;   // le menu repasse un instant devant après un lien : il ne recache pas ce qu'on vient de montrer
    private void lancerSerie(String effort, String essai) {
        stopService(new Intent(this, Bandeau.class));   // un seul pilote du câble à la fois
        stopService(new Intent(this, RetourMenu.class));   // le ■ prend sa place
        Intent s = new Intent(this, Serie.class).putExtra(Serie.ACTION, Serie.MONTRER);
        if (effort != null) s.putExtra(Serie.EFFORT, effort);
        if (essai != null) s.putExtra("adresse", essai);
        if (android.os.Build.VERSION.SDK_INT >= 26) startForegroundService(s); else startService(s);
    }
    private void lancerLecteur(Intent i) {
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

    /* (7/12, Kiki) le mode vélo : tant qu'on est dans le Menu perso, les applis du menu d'origine (et Play Store, l'assistant d'installation,
       le vieux navigateur) sont désactivées : ~200 Mo de mémoire rendus au jeu (l'écran n'a que 1,8 Go). « Menu d'origine » les rallume avant
       d'ouvrir iConsole+ ; elles sont recoupées au retour dans le Menu perso. Jamais effacées : « pm enable <paquet> » les remet.
       Spotify, Kodi, SmartTube, Stremio, S0undTV, Moonlight, Chrome et iConsole+ ne sont jamais touchés. */
    static final String[] COUPEES = {"com.android.vending", "com.google.android.setupwizard", "com.google.android.partnersetup", "com.android.browser",
        "com.netflix.mediaclient", "com.twitter.android", "com.kinomap.training.embedded", "com.boqun.appstore",
        "com.google.android.youtube", "com.instagram.android", "com.facebook.katana", "com.amazon.avod.thirdpartyclient",
        // (15/12) clavier Google (le vélo tape avec celui d'Android), voix de synthèse, bien-être numérique, restauration : jamais utilisés ici
        "com.google.android.inputmethod.latin", "com.google.android.tts", "com.google.android.apps.wellbeing", "com.google.android.apps.restore"};
    private static final java.util.concurrent.atomic.AtomicBoolean modeEnCours = new java.util.concurrent.atomic.AtomicBoolean();

    @Override protected void onResume() {
        super.onResume(); modeVelo(true, null); majNba();
        if (android.os.SystemClock.elapsedRealtime() - serieDemandee > 3000) stopService(new Intent(this, RetourMenu.class));   // revenu au menu : « ⌂ Menu » n'a plus rien à faire là
        if (Serie.actif && android.os.SystemClock.elapsedRealtime() - serieDemandee > 3000) startService(new Intent(this, Serie.class).putExtra(Serie.ACTION, Serie.CACHER));   // la séance continue
        if (RedZone.actif && android.os.SystemClock.elapsedRealtime() - redZoneDemandee > 15000) startService(new Intent(this, RedZone.class).putExtra(RedZone.ACTION, RedZone.CACHER));   // le menu devant : la Red Zone se cache (la séance continue)
    }

    /* (8/12, Kiki) le résumé de la nuit NBA (NbaNuit) : la tuile est grisée tant que Nocturne n'a pas fini d'analyser la vidéo de la nuit
       (« Résumé + », publié souvent en cours de matinée) ; elle s'allume dès qu'il est là, et dit « Reprendre » pendant une séance. */
    private Button nba;
    private String[] nuitNba;   // {vidéo, analysée, titre} de la nuit, lus sur le dépôt public de Nocturne
    private String cleNba;
    private long nbaLu;
    private void majNba() {
        if (NbaNuit.actif) { nba.setText("Reprendre le résumé NBA"); nba.setEnabled(true); nba.setAlpha(1f); return; }
        final String cle = NbaNuit.cleNuit();
        if (cle.equals(cleNba) && nuitNba != null && "1".equals(nuitNba[1])) { montrerNba(cle); return; }
        if (android.os.SystemClock.elapsedRealtime() - nbaLu < 60000 && cle.equals(cleNba)) { montrerNba(cle); return; }
        nbaLu = android.os.SystemClock.elapsedRealtime();
        new Thread(() -> { String[] n = NbaNuit.lireNuit(cle); runOnUiThread(() -> { cleNba = cle; nuitNba = n; montrerNba(cle); }); }, "nba-nuit").start();
    }
    private void montrerNba(String cle) {
        boolean pret = nuitNba != null && "1".equals(nuitNba[1]);
        nba.setText(pret ? "Résumé NBA · " + NbaNuit.titre(cle).replace("nuit du ", "") : "Résumé NBA · pas encore là");
        nba.setEnabled(pret); nba.setAlpha(pret ? 1f : .45f);
    }
    private void resumeNba(String essai) { resumeNba(essai, null); }
    private void resumeNba(String essai, String nuit) {
        Intent i = new Intent(this, NbaNuit.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        if (NbaNuit.actif) { startActivity(i); return; }   // la séance en cours repasse devant
        if (!quitterModeVideo()) return;   // aussi : un seul pilote du câble à la fois (le bandeau s'arrête)
        if (nuit != null) i.putExtra("nuit", nuit);
        else if (nuitNba != null) i.putExtra("nuit", cleNba).putExtra("video", nuitNba[0]);
        if (essai != null) i.putExtra("adresse", essai);
        startActivity(i);
    }

    /* (7/12, Kiki) la Red Zone à vélo : Kodi, et par-dessus la page Red Zone de Pathetico (RedZone.java). Une deuxième fois : elle se remontre. */
    private static long redZoneDemandee;   // (13/12 : gardé même si Android recrée le menu en passant en écran partagé) le menu repasse un instant devant après un lien : il ne recache pas ce qu'on vient de montrer
    private void redZone(String essai) {
        redZoneDemandee = android.os.SystemClock.elapsedRealtime();
        if (Bandeau.enSeance) { message.setText("Termine la séance vidéo depuis la pastille avant la Red Zone."); return; }
        if (Serie.actif) { message.setText(FIN_SERIE); return; }
        if (NbaNuit.actif) { message.setText("Termine d'abord le résumé NBA : tuile Résumé NBA, puis « ■ Fin »."); return; }
        if (android.os.Build.VERSION.SDK_INT >= 23 && !android.provider.Settings.canDrawOverlays(this)) {
            message.setText("Autorise d'abord Menu perso à apparaître par-dessus les autres applications.");
            try { startActivity(new Intent(android.provider.Settings.ACTION_MANAGE_OVERLAY_PERMISSION, Uri.parse("package:" + getPackageName()))); } catch (ActivityNotFoundException e) {}
            return;
        }
        Intent kodi = getPackageManager().getLaunchIntentForPackage("org.xbmc.kodi");
        if (kodi == null) kodi = getPackageManager().getLeanbackLaunchIntentForPackage("org.xbmc.kodi");
        if (kodi == null) { message.setText("Kodi est introuvable."); return; }
        stopService(new Intent(this, Bandeau.class));   // un seul pilote du câble à la fois
        Intent rz = new Intent(this, RedZone.class).putExtra(RedZone.ACTION, RedZone.MONTRER);
        if (essai != null) rz.putExtra("adresse", essai);
        if (android.os.Build.VERSION.SDK_INT >= 26) startForegroundService(rz); else startService(rz);
        // (13/12) Kodi n'est plus ouvert ici : RedZone le met en écran partagé et au centre (ranger)
    }

    void modeVelo(final boolean couper, final Runnable ensuite) {
        final java.util.ArrayList<String> a = new java.util.ArrayList<>();
        for (String p : COUPEES) {
            try {
                int e = getPackageManager().getApplicationEnabledSetting(p);
                boolean coupee = e == android.content.pm.PackageManager.COMPONENT_ENABLED_STATE_DISABLED_USER || e == android.content.pm.PackageManager.COMPONENT_ENABLED_STATE_DISABLED;
                if (coupee != couper) a.add(p);
            } catch (IllegalArgumentException pasInstallee) {}
        }
        if (a.isEmpty()) { if (ensuite != null) ensuite.run(); return; }
        if (!modeEnCours.compareAndSet(false, true)) { if (ensuite != null) message.postDelayed(() -> modeVelo(couper, ensuite), 1500); return; }   // un changement déjà en cours : on attend qu'il finisse
        if (!couper) message.setText("Je rallume les applis du menu d'origine…");
        new Thread(() -> {
            StringBuilder c = new StringBuilder();
            for (String p : a) c.append(couper ? "pm disable-user --user 0 " : "pm enable ").append(p).append(" >/dev/null 2>&1; ");
            String m;
            try { commandesRoot("sh", "-c", c.append("true").toString()); m = couper ? "Mode vélo : " + a.size() + " applis du menu d'origine en pause (mémoire libérée)." : ""; }
            catch (Exception e) { m = "Mode vélo indisponible : " + e.getMessage(); }
            modeEnCours.set(false);
            final String fin = m;
            runOnUiThread(() -> { if (fin.length() > 0) message.setText(fin); if (ensuite != null) ensuite.run(); });
        }, "mode-velo").start();
    }

    private void menuOrigine() {
        if (!quitterModeVideo()) return;
        modeVelo(false, this::ouvrirMenuOrigine);
    }

    private void ouvrirMenuOrigine() {
        Intent destination = new Intent(Intent.ACTION_MAIN)
                .setClassName("com.iconsole.tft", "com.iconsole.tft.bike.ui.main.BikeActivity");
        try {
            startActivity(destination.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
        } catch (ActivityNotFoundException e) {
            message.setText("Le menu iConsole+ est indisponible.");
        }
    }

    static final String FIN_SERIE = "Termine d'abord ta séance vélo + vidéo : le petit ■ en haut à droite de la vidéo.";
    private boolean quitterModeVideo() {
        if (Serie.actif) { message.setText(FIN_SERIE); return false; }
        if (Bandeau.enSeance) { message.setText("Termine la séance vidéo depuis la pastille avant de changer de mode."); return false; }
        if (NbaNuit.actif) { message.setText("Termine d'abord le résumé NBA : tuile Résumé NBA, puis « ■ Fin »."); return false; }
        if (RedZone.actif) { message.setText("Termine d'abord la Red Zone : tuile Red Zone NFL, puis « ■ Fin »."); return false; }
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
        if (u == null || !"pathetico-velo".equals(u.getScheme())) return;
        if ("video".equals(u.getHost())) { setIntent(new Intent()); videoPendantJeu(u.getQueryParameter("app")); return; }
        if ("redzone".equals(u.getHost())) {   // la tuile Red Zone NFL, ou un essai depuis le PC (?adresse=http://localhost:8780/redzone/?demo=1)
            setIntent(new Intent()); String essai = u.getQueryParameter("adresse");
            redZone(essai != null && essai.startsWith("http://localhost:") ? essai : null); return;
        }
        if ("serie".equals(u.getHost())) {   // essai depuis le PC : pathetico-velo://serie?effort=normal&app=org.xbmc.kodi&adresse=http://localhost:8780/serie/
            setIntent(new Intent()); String essai = u.getQueryParameter("adresse"), app = u.getQueryParameter("app");
            serieDemandee = android.os.SystemClock.elapsedRealtime();
            if (!Serie.actif) lancerSerie(u.getQueryParameter("effort") == null ? "normal" : u.getQueryParameter("effort"), essai != null && essai.startsWith("http://localhost:") ? essai : null);
            else lancerSerie(null, null);
            Intent lecteur = app == null ? null : getPackageManager().getLaunchIntentForPackage(app);
            if (lecteur == null && app != null) lecteur = getPackageManager().getLeanbackLaunchIntentForPackage(app);
            if (lecteur != null) lancerLecteur(lecteur);
            return;
        }
        if ("nba".equals(u.getHost())) {   // essai depuis le PC : pathetico-velo://nba?nuit=20261206&adresse=http://localhost:8780/nba/
            setIntent(new Intent()); String essai = u.getQueryParameter("adresse");
            resumeNba(essai != null && essai.startsWith("http://localhost:") ? essai : null, u.getQueryParameter("nuit")); return;
        }
        if ("menu".equals(u.getHost()) && (u.getPath() == null || u.getPath().isEmpty() || "/".equals(u.getPath()))) {
            setIntent(new Intent()); new Thread(Pip::fermerJeux, "fermer-jeu").start(); return;   // « ← Menu perso » du jeu : on le quitte, comme avant
        }
        if (!"menu".equals(u.getHost()) || !"/recu".equals(u.getPath())) return;
        try (Seances db = new Seances(this)) {
            if (!db.acquitter(u.getQueryParameter("lots"))) return;
        }
        setIntent(new Intent()); message.setText("Séances vidéo reçues par Pathetico.");
        if ("jeu".equals(u.getQueryParameter("suite"))) jeuPleinEcran();
    }
    /* (7/12, Kiki) la vidéo en petite fenêtre, demandée par le bouton 📺 du jeu : on ouvre l'appli, un bouton « Retour au jeu »
       flotte par-dessus (RetourJeu) ; il réduit la vidéo en haut et ramène le jeu, qui a attendu derrière. */
    private void videoPendantJeu(String app) {
        String paquet = "stremio".equals(app) ? "com.stremio.one" : "org.smarttube.stable";
        Intent i = getPackageManager().getLaunchIntentForPackage(paquet);
        if (i == null) i = getPackageManager().getLeanbackLaunchIntentForPackage(paquet);
        if (i == null) { message.setText("L'appli vidéo est introuvable sur l'écran du vélo."); return; }
        if (android.os.Build.VERSION.SDK_INT >= 23 && !android.provider.Settings.canDrawOverlays(this)) {
            message.setText("Autorise Menu perso à apparaître par-dessus les autres applications, puis réessaie."); return;
        }
        Intent bouton = new Intent(this, RetourJeu.class).putExtra(RetourJeu.PAQUET, paquet);
        if (android.os.Build.VERSION.SDK_INT >= 26) startForegroundService(bouton); else startService(bouton);
        startActivity(i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
    }
    private void jeuPleinEcran() {
        if (!quitterModeVideo()) return;
        if (chromeConnection != null || transmettreVideo(true)) return;
        // (7/12) le jeu vit dans sa propre tâche : la touche accueil le met de côté au lieu de le fermer ; « Pathetico » le ramène tel quel
        if ("pathetico".equals(getSharedPreferences("jeu", MODE_PRIVATE).getString("jeu", ""))) {
            new Thread(() -> {
                Pip.Tache t = Pip.premiere(Pip.JEU);
                if (t != null && Pip.devant(this, t)) return;
                runOnUiThread(() -> pleinEcran(PATHETICO + "&menu_perso=1"));
            }, "jeu-devant").start();
            return;
        }
        pleinEcran(PATHETICO + "&menu_perso=1");
    }
    /* une page en plein écran dans Chrome (activité web de confiance, mode immersif), sinon un onglet ordinaire ; (7/12) dans sa propre
       tâche (avant : dans celle du menu, et la touche accueil la fermait), après avoir fermé l'autre jeu resté derrière */
    private void pleinEcran(final String adresse) {
        if (chromeConnection != null) return;
        getSharedPreferences("jeu", MODE_PRIVATE).edit().putString("jeu", adresse.startsWith(PATHETICO) && !adresse.contains("test_velo") ? "pathetico" : "autre").apply();   // (le test du vélo n'est pas une partie : la tuile Pathetico ne le ramène pas)
        new Thread(() -> { Pip.fermerJeux(); runOnUiThread(() -> ouvrirPleinEcran(adresse)); }, "fermer-jeu").start();
    }
    private void ouvrirPleinEcran(final String adresse) {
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
                    androidx.browser.trusted.TrustedWebActivityIntent twa = new TrustedWebActivityIntentBuilder(Uri.parse(adresse))
                            .setDisplayMode(new TrustedWebActivityDisplayMode.ImmersiveMode(
                                    true, WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_DEFAULT))
                            .build(session);
                    twa.getIntent().addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    twa.launchTrustedWebActivity(Lanceur.this);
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

    private int dp(int n){return Math.round(n*getResources().getDisplayMetrics().density);}
    private LinearLayout rangee(LinearLayout parent){
        LinearLayout ligne=new LinearLayout(this); parent.addView(ligne); return ligne;
    }
    private void section(LinearLayout parent,String nom){
        TextView titre=new TextView(this); titre.setText(nom); titre.setTextSize(21);
        titre.setTextColor(Color.WHITE); titre.setPadding(dp(5),dp(7),0,dp(3)); parent.addView(titre);
    }
    private Button tuile(LinearLayout ligne,String nom,int couleur,View.OnClickListener action){
        Button b=new Button(this); b.setText(nom); b.setAllCaps(false); b.setTextSize(17); b.setTextColor(Color.WHITE);
        android.graphics.drawable.GradientDrawable fond=new android.graphics.drawable.GradientDrawable();
        fond.setColor(couleur); fond.setCornerRadius(dp(12));
        b.setBackground(new android.graphics.drawable.RippleDrawable(android.content.res.ColorStateList.valueOf(0x55ffffff),fond,null));
        LinearLayout.LayoutParams p=new LinearLayout.LayoutParams(0,-2,1); p.setMargins(dp(4),dp(3),dp(4),dp(3));
        b.setMinHeight(dp(52)); ligne.addView(b,p); b.setOnClickListener(action); return b;
    }
    private void video(String paquet,String nom){
        Intent i=getPackageManager().getLaunchIntentForPackage(paquet);
        if(i==null)i=getPackageManager().getLeanbackLaunchIntentForPackage(paquet);
        if(i==null)message.setText(nom+" est introuvable."); else ouvrirVideo(i);
    }
    private static final java.util.concurrent.atomic.AtomicBoolean connexionPC=new java.util.concurrent.atomic.AtomicBoolean();
    private void streamer(){
        Intent moon=getPackageManager().getLaunchIntentForPackage("com.limelight");
        if(moon==null){message.setText("Installe Moonlight pour afficher le PC.");return;}
        if(!quitterModeVideo() || !connexionPC.compareAndSet(false,true))return;
        message.setText("Ouverture du mode FTMS…");
        new Thread(()->{
            try {
                commandesRoot("am","start","-n","com.iconsole.tft/com.iconsole.tft.bike.ui.main.BikeActivity");
                org.w3c.dom.Element page=attendre("FTMS","mTvNo");
                if(!page.getAttribute("resource-id").endsWith("/mTvNo")) toucher(page);
                attendre(null,"mTvNo");
                org.w3c.dom.Element media=chercher(lireEcran(),null,"media");
                if(media==null){toucher(attendre(null,"mTvNo")); media=attendre(null,"media");}
                toucher(media);
                boolean arrive=false;
                for(int i=0;i<6 && !arrive;i++){
                    org.w3c.dom.NodeList nodes=lireEcran();
                    for(int j=0;j<nodes.getLength();j++)
                        if(getPackageName().equals(((org.w3c.dom.Element)nodes.item(j)).getAttribute("package"))){arrive=true;break;}
                }
                if(!arrive)throw new Exception("La tuile TV n’a pas ouvert le lanceur.");
                commandesRoot("am","start","-n",moon.getComponent().flattenToString());
            }catch(Exception e){
                runOnUiThread(()->android.widget.Toast.makeText(this,"Streaming : "+e.getMessage(),android.widget.Toast.LENGTH_LONG).show());
            }finally{connexionPC.set(false);}
        },"connexion-ftms").start();
    }
    private String commandesRoot(String... commande) throws Exception{
        java.util.ArrayList<String> args=new java.util.ArrayList<>();
        java.util.Collections.addAll(args,"su","0"); java.util.Collections.addAll(args,commande);
        Process p=new ProcessBuilder(args).redirectErrorStream(true).start();
        try(java.io.BufferedReader in=new java.io.BufferedReader(new java.io.InputStreamReader(p.getInputStream()))){
            StringBuilder out=new StringBuilder(); String ligne;
            while((ligne=in.readLine())!=null)out.append(ligne).append('\n');
            if(p.waitFor()!=0)throw new Exception("Commande console indisponible.");
            return out.toString();
        }finally{p.destroy();}
    }
    private org.w3c.dom.NodeList lireEcran() throws Exception{
        commandesRoot("uiautomator","dump","/data/local/tmp/menu-perso-ftms.xml");
        String dump=commandesRoot("cat","/data/local/tmp/menu-perso-ftms.xml");
        int a=dump.indexOf("<hierarchy"), b=dump.lastIndexOf("</hierarchy>");
        if(a<0 || b<a)return new org.w3c.dom.NodeList(){public int getLength(){return 0;} public org.w3c.dom.Node item(int i){return null;}};
        return javax.xml.parsers.DocumentBuilderFactory.newInstance().newDocumentBuilder().parse(
            new org.xml.sax.InputSource(new java.io.StringReader(dump.substring(a,b+12)))).getElementsByTagName("node");
    }
    private org.w3c.dom.Element chercher(org.w3c.dom.NodeList nodes,String texte,String id){
        for(int i=0;i<nodes.getLength();i++){
            org.w3c.dom.Element e=(org.w3c.dom.Element)nodes.item(i);
            if(!"com.iconsole.tft".equals(e.getAttribute("package")))continue;
            if(("com.iconsole.tft:id/"+id).equals(e.getAttribute("resource-id")) ||
                    (texte!=null && texte.equalsIgnoreCase(e.getAttribute("text"))))return e;
        }
        return null;
    }
    private org.w3c.dom.Element attendre(String texte,String id)throws Exception{
        for(int i=0;i<6;i++){org.w3c.dom.Element e=chercher(lireEcran(),texte,id); if(e!=null)return e;}
        throw new Exception("Commande iConsole+ introuvable : "+(texte==null?id:texte));
    }
    private void toucher(org.w3c.dom.Element e)throws Exception{
        java.util.regex.Matcher m=java.util.regex.Pattern.compile("[0-9]+").matcher(e.getAttribute("bounds"));
        int[] v=new int[4]; for(int i=0;i<4;i++){if(!m.find())throw new Exception("Bouton invisible.");v[i]=Integer.parseInt(m.group());}
        if(v[2]<=v[0] || v[3]<=v[1])throw new Exception("Bouton invisible.");
        commandesRoot("input","tap",String.valueOf((v[0]+v[2])/2),String.valueOf((v[1]+v[3])/2));
    }
}
