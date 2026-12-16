package fr.kiki.pathetico.lanceur;

import android.os.SystemClock;
import android.view.InputDevice;
import android.view.InputEvent;
import android.view.KeyCharacterMap;
import android.view.KeyEvent;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.lang.reflect.Method;

/* (17/12) Le petit programme administrateur de la télécommande (Telecommande.java) : il appuie sur les touches d'une télécommande de télé à la
   place de Kiki. Lancé par « su 0 » avec app_process et gardé ouvert tant que la télécommande est affichée, car la commande « input keyevent »
   met 0,8 s par touche. Une ligne par geste : « +19 » = la touche 19 s'enfonce (tenue, elle se répète, comme sur une vraie télécommande),
   « -19 » = elle se relève, « pause » = la pause (voir plus bas). Fin de l'entrée (télécommande refermée, ou lanceur arrêté) : il relève ce qui
   est enfoncé et s'arrête. Rien d'autre n'est accepté. */
public final class Touches {
    private static Object gestion;
    private static Method injecter;
    private static int tenue;      // la touche enfoncée, 0 sinon
    private static long depuis;

    public static void main(String[] a) throws Exception {
        Class<?> c = Class.forName("android.hardware.input.InputManager");
        gestion = c.getMethod("getInstance").invoke(null);
        injecter = c.getMethod("injectInputEvent", InputEvent.class, int.class);
        BufferedReader in = new BufferedReader(new InputStreamReader(System.in));
        String l;
        while ((l = in.readLine()) != null) try {
            if (l.equals("pause")) { pause(); continue; }
            int t = Integer.parseInt(l.substring(1));
            if (t != KeyEvent.KEYCODE_BACK && (t < KeyEvent.KEYCODE_DPAD_UP || t > KeyEvent.KEYCODE_DPAD_CENTER)) continue;
            if (l.charAt(0) != '+') { relever(); continue; }
            enfoncer(t);
            for (int n = 1; n <= 100 && !attendre(in, n == 1 ? 500 : 100); n++) envoyer(KeyEvent.ACTION_DOWN, n);   // 10 s au plus, puis elle se relève
            if (!in.ready()) relever();
        } catch (Exception e) { android.util.Log.w("Touches", l + " : " + e); }
        relever();
        System.exit(0);
    }

    /* S0undTV ne connaît pas la touche « pause » d'une télécommande et n'a pas de pause en direct. Sur une rediffusion, la flèche du haut montre sa
       barre, le bouton pause déjà choisi, puis OK (pareil pour repartir) ; en direct, la même flèche ouvrirait la liste des chaînes et OK en
       changerait : on coupe le son à la place (et on le remet). Ailleurs (ses menus, une autre appli) : rien. Essayé sur le vélo le 17/12. */
    private static void pause() throws Exception {
        Object taches = Class.forName("android.app.ActivityTaskManager").getMethod("getService").invoke(null);
        java.util.List<?> l = (java.util.List<?>) Class.forName("android.app.IActivityTaskManager").getMethod("getTasks", int.class).invoke(taches, 1);
        android.content.ComponentName c = l.isEmpty() ? null : ((android.app.ActivityManager.RunningTaskInfo) l.get(0)).topActivity;
        String ecran = c == null ? "" : c.getClassName();
        if (ecran.endsWith(".VODPlayerActivity")) { appuyer(KeyEvent.KEYCODE_DPAD_UP); Thread.sleep(400); appuyer(KeyEvent.KEYCODE_DPAD_CENTER); }
        else if (ecran.endsWith(".PlayerActivity")) appuyer(KeyEvent.KEYCODE_VOLUME_MUTE);
    }

    /** Attend ce temps, ou moins si une ligne arrive (vrai : le doigt s'est levé). */
    private static boolean attendre(BufferedReader in, int ms) throws Exception {
        for (; ms > 0 && !in.ready(); ms -= 20) Thread.sleep(20);
        return in.ready();
    }

    private static void appuyer(int touche) throws Exception { enfoncer(touche); Thread.sleep(40); relever(); }
    private static void enfoncer(int touche) throws Exception { relever(); tenue = touche; depuis = SystemClock.uptimeMillis(); envoyer(KeyEvent.ACTION_DOWN, 0); }
    private static void relever() throws Exception { if (tenue != 0) { envoyer(KeyEvent.ACTION_UP, 0); tenue = 0; } }

    private static void envoyer(int action, int repetition) throws Exception {
        injecter.invoke(gestion, new KeyEvent(depuis, SystemClock.uptimeMillis(), action, tenue, repetition, 0, KeyCharacterMap.VIRTUAL_KEYBOARD, 0,
            repetition == 1 ? KeyEvent.FLAG_LONG_PRESS : 0, InputDevice.SOURCE_KEYBOARD), 0);   // 0 : sans attendre la réponse de l'appli
    }
}
