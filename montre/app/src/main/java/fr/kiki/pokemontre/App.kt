package fr.kiki.pokemontre

import android.app.Application
import android.content.Context
import androidx.work.Constraints
import androidx.work.CoroutineWorker
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.NetworkType
import androidx.work.PeriodicWorkRequestBuilder
import androidx.work.WorkManager
import androidx.work.WorkerParameters
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.time.LocalTime
import java.util.concurrent.TimeUnit

/**
 * Au démarrage : la récolte toutes les heures (batterie d'abord, 15/12 : avant, 15 min, plus une à chaque mise à jour du cadran) ;
 * rien entre 1 h et 7 h. La page Poké Fit et l'appli relisent d'elles-mêmes quand on les ouvre.
 */
class App : Application() {
    override fun onCreate() {
        super.onCreate()
        val travail = PeriodicWorkRequestBuilder<Recolte>(1, TimeUnit.HOURS)
            .setConstraints(Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build())
            .build()
        WorkManager.getInstance(this).enqueueUniquePeriodicWork("recolte", ExistingPeriodicWorkPolicy.UPDATE, travail)
        Nuit.appliquer(this)  // la nuit, l'écran ne s'allume plus en bougeant
        Direct.demarrer(this)  // pas et étages en direct (si la permission est donnée)
        CoeurVelo.abonner(this)  // le jeu de vélo pourra réveiller la montre pour avoir son cœur (si Firebase est réglé)
    }
}

/** Va chercher la barre et les Poké Balls, puis met à jour la complication du cadran. */
class Recolte(ctx: Context, params: WorkerParameters) : CoroutineWorker(ctx, params) {
    override suspend fun doWork(): Result {
        if (LocalTime.now().hour in 1..6) return Result.success()  // la nuit, personne ne regarde
        val ok = withContext(Dispatchers.IO) { Donnees.telecharger(applicationContext) }
        BarreComplication.rafraichir(applicationContext)
        return if (ok) Result.success() else Result.retry()
    }
}
