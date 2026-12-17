package fr.kiki.pokemontre

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.provider.Settings
import java.time.LocalDate
import java.time.LocalDateTime
import java.time.LocalTime
import java.time.ZoneId

/**
 * La nuit, l'écran ne s'allume plus en bougeant (17/12, Kiki : en se tournant dans le lit, la montre s'allumait et éclairait la pièce,
 * une dizaine de fois la nuit du 16 au 17/12). De DEBUT à FIN, « lever le poignet » et « toucher l'écran » ne réveillent plus la montre :
 * la couronne et le bouton, si. Le reste du temps, les deux reviennent.
 * Il faut la permission WRITE_SECURE_SETTINGS, donnée une fois par ADB (montre/ADB.md) ; sans elle, rien ne change.
 */
object Nuit {
    val DEBUT: LocalTime = LocalTime.of(23, 30)
    val FIN: LocalTime = LocalTime.of(7, 0)

    fun estLaNuit(h: LocalTime = LocalTime.now()) = h >= DEBUT || h < FIN

    /** Met les réglages qui vont avec l'heure qu'il est, puis programme le prochain changement. */
    fun appliquer(ctx: Context) {
        val reveil = if (estLaNuit()) 0 else 1
        try {
            val cr = ctx.contentResolver
            if (Settings.Global.getInt(cr, "ambient_tilt_to_wake", 1) != reveil) Settings.Global.putInt(cr, "ambient_tilt_to_wake", reveil)
            if (Settings.Global.getInt(cr, "ambient_touch_to_wake", 1) != reveil) Settings.Global.putInt(cr, "ambient_touch_to_wake", reveil)
        } catch (e: SecurityException) {
            return  // permission pas donnée : on ne programme rien
        }
        programmer(ctx)
    }

    private fun programmer(ctx: Context) {
        val maintenant = LocalDateTime.now()
        val prochain = listOf(DEBUT, FIN)
            .flatMap { listOf(LocalDate.now().atTime(it), LocalDate.now().plusDays(1).atTime(it)) }
            .filter { it.isAfter(maintenant) }
            .min()
        val quand = prochain.atZone(ZoneId.systemDefault()).toInstant().toEpochMilli()
        val pi = PendingIntent.getBroadcast(
            ctx, 0, Intent(ctx, NuitRecepteur::class.java),
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
        ctx.getSystemService(AlarmManager::class.java).setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, quand, pi)
    }
}

class NuitRecepteur : BroadcastReceiver() {
    override fun onReceive(ctx: Context, intent: Intent) = Nuit.appliquer(ctx)
}
