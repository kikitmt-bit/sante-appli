package fr.kiki.pokemontre

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.hardware.Sensor
import android.hardware.SensorEvent
import android.hardware.SensorEventListener
import android.hardware.SensorManager
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.os.PowerManager
import android.util.Log
import com.google.firebase.FirebaseApp
import com.google.firebase.messaging.FirebaseMessaging
import com.google.firebase.messaging.FirebaseMessagingService
import com.google.firebase.messaging.RemoteMessage
import java.security.MessageDigest

/**
 * Le cœur à vélo, sans rien lancer sur la montre (14/12, Kiki) : quand une course commence dans le jeu de vélo (Bulle, Pathetico sur
 * Cloudflare), son petit serveur envoie un message Firebase (FCM, priorité haute) au sujet « coeur-<lien> ». Il réveille ReveilVelo, qui
 * lance CoeurVelo : le capteur cardiaque de la montre, envoyé toutes les 5 s au jeu par les relais MQTT (LienJeu « velo », comme l'appli
 * Capteurs) ; le jeu l'affiche dans la case CŒUR. « encore » toutes les 8 min, « fin » à la fin ; sans nouvelles depuis 15 min, il s'arrête seul.
 * Firebase : montre/secret.properties (FIREBASE_*) ; sans eux, rien de tout ça ne démarre.
 */
class ReveilVelo : FirebaseMessagingService() {
    override fun onMessageReceived(m: RemoteMessage) {
        val age = System.currentTimeMillis() - (m.data["t"]?.toLongOrNull() ?: System.currentTimeMillis())
        if (age > 3 * 60_000L) return  // un message resté en route trop longtemps : la course est sans doute finie
        when (m.data["a"]) {
            "debut", "encore" -> try {
                startForegroundService(Intent(this, CoeurVelo::class.java))
            } catch (e: Exception) { Log.w("coeur", "pas de service du cœur : $e") }
            "fin" -> if (CoeurVelo.enCours) stopService(Intent(this, CoeurVelo::class.java))
        }
    }

    override fun onNewToken(token: String) = CoeurVelo.abonner(this)
}

class CoeurVelo : Service(), SensorEventListener {
    companion object {
        @Volatile var enCours = false
        private const val DUREE = 15 * 60_000L

        private fun lien() = MessageDigest.getInstance("SHA-256")
            .digest("rameur|${BuildConfig.JEU_CLE}|kiki".toByteArray()).joinToString("") { "%02x".format(it) }.take(20)

        /** Au démarrage de l'appli (et à chaque nouveau jeton Firebase) : écouter le sujet du jeu de vélo. */
        fun abonner(ctx: Context) {
            try {
                if (BuildConfig.JEU_CLE.isNotEmpty() && FirebaseApp.getApps(ctx).isNotEmpty())
                    FirebaseMessaging.getInstance().subscribeToTopic("coeur-" + lien())
            } catch (e: Exception) { Log.w("coeur", "Firebase : $e") }
        }
    }

    private val ui = Handler(Looper.getMainLooper())
    private var jeu: LienJeu? = null
    private var verrou: PowerManager.WakeLock? = null
    private var jusqua = 0L
    private val garde = object : Runnable {
        override fun run() { if (System.currentTimeMillis() > jusqua) stopSelf() else ui.postDelayed(this, 30_000) }
    }

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        val nm = getSystemService(NotificationManager::class.java)
        nm.createNotificationChannel(NotificationChannel("coeur_velo", "Cœur envoyé au jeu de vélo", NotificationManager.IMPORTANCE_LOW))
        val n = Notification.Builder(this, "coeur_velo").setSmallIcon(R.drawable.ic_ball).setContentTitle("Vélo")
            .setContentText("Ton cœur part au jeu").setOngoing(true).build()
        try {
            if (android.os.Build.VERSION.SDK_INT >= 34) startForeground(13, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_HEALTH)
            else startForeground(13, n)
        } catch (e: Exception) {
            Log.w("coeur", "premier plan refusé : $e"); stopSelf(); return START_NOT_STICKY
        }
        jusqua = System.currentTimeMillis() + DUREE
        if (jeu == null) {
            enCours = true
            jeu = LienJeu("velo")
            verrou = getSystemService(PowerManager::class.java)
                .newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "pokemontre:coeurvelo").apply { acquire(3 * 3600_000L) }
            val sm = getSystemService(SensorManager::class.java)
            sm.getDefaultSensor(Sensor.TYPE_HEART_RATE)?.let { sm.registerListener(this, it, SensorManager.SENSOR_DELAY_NORMAL) }
            ui.postDelayed(garde, 30_000)
        }
        return START_NOT_STICKY
    }

    override fun onSensorChanged(e: SensorEvent) {
        if (e.sensor.type == Sensor.TYPE_HEART_RATE && e.values[0] > 25) jeu?.coeur = e.values[0].toInt()
    }

    override fun onAccuracyChanged(sensor: Sensor?, accuracy: Int) {}

    override fun onDestroy() {
        enCours = false
        ui.removeCallbacks(garde)
        try { getSystemService(SensorManager::class.java).unregisterListener(this) } catch (e: Exception) { }
        jeu?.fin(); jeu = null
        try { verrou?.release() } catch (e: Exception) { }
        super.onDestroy()
    }
}
