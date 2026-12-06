package fr.kiki.pathetico.lanceur;

import android.app.*;
import android.content.*;
import android.graphics.Color;
import android.graphics.PixelFormat;
import android.graphics.drawable.GradientDrawable;
import android.os.*;
import android.view.*;
import android.widget.*;
import org.json.JSONObject;
import java.io.*;
import java.net.*;
import java.util.Locale;
import java.util.concurrent.*;

/** Pastille commune aux lecteurs. Le service reste actif quand le panneau est replié. */
public class Bandeau extends Service {
    static volatile boolean enSeance;
    private static final double METRES_PAR_TOUR = 6.22;
    private final Handler ui = new Handler(Looper.getMainLooper());
    private final ScheduledExecutorService commandes = Executors.newSingleThreadScheduledExecutor();
    private volatile boolean ouvert;
    private volatile long id;
    private volatile int voulu = 1;
    private volatile boolean niveauManuel;
    private volatile long vu;
    private volatile String erreur = "";
    private WindowManager wm;
    private WindowManager.LayoutParams pos;
    private LinearLayout vue;
    private ImageView pastille;
    private TextView stats;
    private Seances db;
    private int format;
    private long pauseDepuis;
    private boolean confirmation;
    private boolean quitterApresChoix, reprendreSiAnnule;
    private long debut, dernierTour;
    private int tours = -1, cad, coeur, confirme;
    private double metres;
    private volatile HttpURLConnection flux;

    @Override public IBinder onBind(Intent i) { return null; }
    @Override public void onCreate() {
        super.onCreate();
        NotificationManager nm = (NotificationManager)getSystemService(NOTIFICATION_SERVICE);
        Notification.Builder n;
        if (Build.VERSION.SDK_INT >= 26) {
            nm.createNotificationChannel(new NotificationChannel("velo_video","Vélo + vidéo",NotificationManager.IMPORTANCE_LOW));
            n = new Notification.Builder(this,"velo_video");
        } else n = new Notification.Builder(this);
        startForeground(42,n.setSmallIcon(android.R.drawable.ic_media_play).setContentTitle("Vélo + vidéo")
            .setContentText("Touche la pastille pour gérer ta séance.").setOngoing(true).build());
        db = new Seances(this); db.recuperer();
        wm = (WindowManager)getSystemService(WINDOW_SERVICE);
        pos = new WindowManager.LayoutParams(-2,-2,Build.VERSION.SDK_INT >= 26 ?
            WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY : WindowManager.LayoutParams.TYPE_PHONE,
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE | WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL, PixelFormat.TRANSLUCENT);
        pos.gravity = Gravity.TOP | Gravity.LEFT; pos.x = dp(12); pos.y = dp(20);
        vue = new LinearLayout(this); vue.setOrientation(LinearLayout.VERTICAL);
        GradientDrawable fond = new GradientDrawable(); fond.setColor(Color.argb(186,20,27,35)); fond.setCornerRadius(dp(14)); vue.setBackground(fond);
        afficher();
        try { wm.addView(vue,pos); } catch (RuntimeException e) {
            Toast.makeText(this,"Autorisation du bandeau indisponible.",Toast.LENGTH_LONG).show(); stopSelf(); return;
        }
        ouvert = true;
        new Thread(this::lireFlux,"mesures-video").start();
        commandes.scheduleWithFixedDelay(this::piloter,0,1200,TimeUnit.MILLISECONDS);
        ui.post(horloge);
    }
    @Override public int onStartCommand(Intent i,int flags,int startId) { return ouvert ? START_STICKY : START_NOT_STICKY; }
    private int dp(int v) { return Math.round(v*getResources().getDisplayMetrics().density); }
    private TextView texte(String s) {
        TextView t = new TextView(this); t.setTextColor(Color.WHITE); t.setTextSize(16); t.setText(s);
        t.setPadding(dp(9),dp(6),dp(9),dp(6)); return t;
    }
    private void action(LinearLayout l,String label,Runnable r) {
        Button b = new Button(this); b.setAllCaps(false); b.setText(label); b.setOnClickListener(v->r.run()); l.addView(b);
    }
    private void creerPastille() {
        pastille = new ImageView(this);
        GradientDrawable carre = new GradientDrawable();
        carre.setColor(Color.argb(112,20,27,35)); carre.setCornerRadius(dp(6));
        pastille.setBackground(carre);
        pastille.setImageResource(R.drawable.menu_discret);
        pastille.setScaleType(ImageView.ScaleType.CENTER);
        vue.addView(pastille,new LinearLayout.LayoutParams(dp(44),dp(44)));
        pastille.setOnClickListener(v->{ if(confirmation)return; format=(format+1)%3; afficher(); borner(); });
        pastille.setOnTouchListener(new View.OnTouchListener() {
            float x,y; int px,py; boolean bouge;
            public boolean onTouch(View v,MotionEvent e) {
                switch(e.getActionMasked()) {
                    case MotionEvent.ACTION_DOWN: x=e.getRawX(); y=e.getRawY(); px=pos.x; py=pos.y; bouge=false; return true;
                    case MotionEvent.ACTION_MOVE:
                        int dx=(int)(e.getRawX()-x), dy=(int)(e.getRawY()-y);
                        if (Math.abs(dx)+Math.abs(dy)>dp(6)) bouge=true;
                        if (bouge) { pos.x=px+dx; pos.y=py+dy; borner(); } return true;
                    case MotionEvent.ACTION_UP: if (!bouge) v.performClick(); return true;
                    default: return true;
                }
            }
        });
    }
    private void afficher() {
        if (pastille==null) creerPastille();
        while (vue.getChildCount()>1) vue.removeViewAt(vue.getChildCount()-1);
        vue.setBackgroundColor(format>0 ? Color.argb(195,20,27,35) : Color.TRANSPARENT);
        pastille.setColorFilter(id == 0 ? 0xCFFFFFFF : id < 0 ? 0xFFFFCE73 : 0xFF80DE99);
        pastille.setContentDescription(id == 0 ? "Ouvrir le menu" : id < 0 ? "Essai en cours" : "Séance en cours");
        stats=null;
        pos.width=format==0 ? dp(44) : Math.min(getResources().getDisplayMetrics().widthPixels,dp(format==1?300:430));
        if (format==0) return;
        stats=texte(""); vue.addView(stats);
        LinearLayout commandesVue=new LinearLayout(this); vue.addView(commandesVue);
        if (id==0) {
            action(commandesVue,"Démarrer",()->demarrer(true));
        } else if (confirmation) {
            action(commandesVue,"Enregistrer",()->finir(true));
            action(commandesVue,"Ignorer",()->finir(false));
            action(commandesVue,"Annuler",()->{confirmation=false; quitterApresChoix=false; if(reprendreSiAnnule && pauseDepuis!=0)basculerPause(); afficher(); borner();});
        } else {
            action(commandesVue,pauseDepuis==0?"Pause":"Reprendre",this::basculerPause);
            action(commandesVue,"Terminer",()->{confirmerFin(false);});
            if(format==2){
                LinearLayout niveaux=new LinearLayout(this); vue.addView(niveaux);
                action(niveaux,"−",()->regler(-1)); action(niveaux,"+",()->regler(1));
            }
        }
        if(!confirmation) action(vue,"Quitter vers l’accueil",()->{
            if(id==0) ouvrirAccueil(); else confirmerFin(true);
        });
        actualiser();
    }
    private void confirmerFin(boolean quitter){
        quitterApresChoix=quitter;
        reprendreSiAnnule=pauseDepuis==0;
        if(reprendreSiAnnule) basculerPause();
        confirmation=true; format=2; afficher(); borner();
    }
    private void ouvrirAccueil(){
        try {
            startActivity(new Intent(this,Accueil.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP));
            stopSelf();
        } catch(RuntimeException e){
            Toast.makeText(this,"Impossible d’ouvrir le menu perso.",Toast.LENGTH_LONG).show();
        }
    }
    private long temps(){ return (pauseDepuis==0?SystemClock.elapsedRealtime():pauseDepuis)-debut; }
    private void basculerPause(){
        long maintenant=SystemClock.elapsedRealtime();
        if(pauseDepuis==0) pauseDepuis=maintenant;
        else { debut+=maintenant-pauseDepuis; pauseDepuis=0; tours=-1; }
        afficher(); borner();
    }
    private void finir(boolean garder){
        if(!garder){db.supprimer(id); id=0; enSeance=false; niveauManuel=false;}
        else terminer();
        confirmation=false; pauseDepuis=0; format=0; afficher(); borner();
        if(quitterApresChoix){quitterApresChoix=false; ouvrirAccueil();}
    }
    private void borner() {
        vue.measure(View.MeasureSpec.UNSPECIFIED,View.MeasureSpec.UNSPECIFIED);
        android.util.DisplayMetrics d=getResources().getDisplayMetrics();
        pos.x=Math.max(0,Math.min(pos.x,d.widthPixels-vue.getMeasuredWidth()));
        pos.y=Math.max(0,Math.min(pos.y,d.heightPixels-vue.getMeasuredHeight()));
        if(vue.isAttachedToWindow()) wm.updateViewLayout(vue,pos);
    }
    private void regler(int delta) {
        if(id==0 || !frais()) return;
        voulu=Math.min(32,Math.max(1,(niveauManuel ? voulu : Math.max(1,confirme))+delta)); niveauManuel=true; actualiser();
    }
    private boolean frais(){ return vu>0 && SystemClock.elapsedRealtime()-vu<3000; }
    private final Runnable horloge=new Runnable(){ public void run(){ if(ouvert){ actualiser(); ui.postDelayed(this,500); } } };
    private void actualiser(){
        if(stats==null) return;
        if(confirmation && quitterApresChoix){ stats.setText("Enregistrer la sortie avant de quitter ?"); return; }
        if(id==0){ stats.setText("Prêt pour une séance"); return; }
        if(format==1){stats.setText(Seances.duree(temps())+"   •   Niveau "+(confirme>0?String.valueOf(confirme):"—")+(pauseDepuis>0?"   •   Pause":"")); return;}
        String mesures=frais() ? String.format(Locale.FRANCE,"%d tr/min   %.1f km/h est.   %s",cad,cad*METRES_PAR_TOUR*.06,coeur>0?coeur+" bpm":"♥ —") : "En attente du câble…";
        stats.setText(Seances.duree(temps())+String.format(Locale.FRANCE,"   %.2f km est.\n",metres/1000)+mesures+
            "\nRésistance "+(confirme>0?Integer.toString(confirme):"—")+(niveauManuel?"   cible "+voulu:"")+(erreur.isEmpty()?"":"\n"+erreur));
    }
    private void demarrer(boolean reelle){
        id=reelle ? db.commencer() : -1; enSeance=true; debut=SystemClock.elapsedRealtime();
        metres=0; tours=-1; confirme=0; voulu=1; niveauManuel=false; erreur=""; vu=0; cad=0; coeur=0;
        afficher(); borner();
    }
    private void terminer(){
        if(id==0)return;
        if(id>0) db.terminer(id,temps(),metres); id=0; enSeance=false; niveauManuel=false;
    }
    private HttpURLConnection connexion(String chemin) throws IOException {
        HttpURLConnection c=(HttpURLConnection)new URL("http://127.0.0.1:8781/"+chemin).openConnection();
        c.setConnectTimeout(1200); c.setReadTimeout(1500); c.setInstanceFollowRedirects(false); return c;
    }
    private void post(String chemin) throws IOException {
        HttpURLConnection c=connexion(chemin);
        try {
            c.setRequestMethod("POST"); c.setRequestProperty("Origin","https://pathetico.pages.dev");
            c.setDoOutput(true); c.setFixedLengthStreamingMode(0); c.getOutputStream().close();
            if(c.getResponseCode()!=204) throw new IOException("Ordre refusé");
        } finally { c.disconnect(); }
    }
    private void piloter(){
        long session=id; if(!ouvert || session==0)return;
        try { post("seance"); if(id==session && frais() && niveauManuel)post("niveau/"+voulu); erreur=""; }
        catch(IOException e){ erreur="Commande câble indisponible"; }
    }
    private void lireFlux(){
        while(ouvert){
            try {
                HttpURLConnection c=connexion("flux"); flux=c;
                try {
                    c.setReadTimeout(8000);
                    try(BufferedReader r=new BufferedReader(new InputStreamReader(c.getInputStream(),"UTF-8"))){
                        String l;
                        while(ouvert && (l=r.readLine())!=null) if(l.startsWith("data:")){
                            JSONObject m=new JSONObject(l.substring(5)); long session=id, t=SystemClock.elapsedRealtime();
                            ui.post(()->{ if(ouvert && id!=0 && id==session) recevoir(m,t); });
                        }
                    }
                } finally { c.disconnect(); flux=null; }
            } catch(Exception e){ /* Le serveur peut encore être en train de démarrer. */ }
            ui.post(()->{ tours=-1; confirme=0; vu=0; });
            if(ouvert) SystemClock.sleep(900);
        }
    }
    private void recevoir(JSONObject m,long t){
        switch(m.optString("k")){
            case "d1":
                int n=m.optInt("tours",-1); if(n<0)return;
                int dn=tours<0 || t-vu>=3000 ? -1 : n-tours;
                int rpm=Math.max(0,m.optInt("cad"));
                if(pauseDepuis==0 && dn>0 && dn<=20) metres+=dn*METRES_PAR_TOUR;
                if(dn!=0) dernierTour=t;
                cad=dn==0 && (rpm==0 || t-dernierTour >= (rpm>=65?60000.0/rpm+50:Math.max(1200,90000.0/Math.max(1,rpm)))) ? 0:rpm;
                long actifMs=dn>=0 && dn<=20 && cad>0 ? Math.max(0,t-vu) : 0;
                tours=n; coeur=m.optInt("coeur"); vu=t;
                if(id>0 && pauseDepuis==0) db.mesure(id,Math.max(0,t-debut),tours,cad,coeur,confirme,metres,actifMs); break;
            case "d2":
                int niv=m.optInt("niv"); if(niv>=1 && niv<=32) confirme=niv; break;
            case "e8":
                int bouton=m.optInt("b"); if(bouton==1 || bouton==2)regler(bouton==1?1:-1); break;
            default: break;
        }
        actualiser();
    }
    @Override public void onDestroy(){
        ouvert=false; terminer(); ui.removeCallbacksAndMessages(null); commandes.shutdownNow();
        if(vue!=null && vue.isAttachedToWindow())wm.removeView(vue);
        db.close(); stopForeground(true); super.onDestroy();
    }
}
