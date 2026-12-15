package fr.kiki.pokemontre

import android.content.Context
import androidx.wear.protolayout.ActionBuilders
import androidx.wear.protolayout.ColorBuilders.argb
import androidx.wear.protolayout.DimensionBuilders.dp
import androidx.wear.protolayout.DimensionBuilders.expand
import androidx.wear.protolayout.DimensionBuilders.sp
import androidx.wear.protolayout.DimensionBuilders.wrap
import androidx.wear.protolayout.LayoutElementBuilders.Box
import androidx.wear.protolayout.LayoutElementBuilders.Column
import androidx.wear.protolayout.LayoutElementBuilders.FontStyle
import androidx.wear.protolayout.LayoutElementBuilders.HORIZONTAL_ALIGN_START
import androidx.wear.protolayout.LayoutElementBuilders.Image
import androidx.wear.protolayout.LayoutElementBuilders.LayoutElement
import androidx.wear.protolayout.LayoutElementBuilders.Row
import androidx.wear.protolayout.LayoutElementBuilders.Spacer
import androidx.wear.protolayout.LayoutElementBuilders.Text
import androidx.wear.protolayout.LayoutElementBuilders.VERTICAL_ALIGN_CENTER
import androidx.wear.protolayout.ModifiersBuilders
import androidx.wear.protolayout.ResourceBuilders
import androidx.wear.protolayout.TimelineBuilders
import androidx.wear.tiles.EventBuilders
import androidx.wear.tiles.RequestBuilders
import androidx.wear.tiles.TileBuilders
import androidx.wear.tiles.TileService
import com.google.common.util.concurrent.Futures
import com.google.common.util.concurrent.ListenableFuture
import java.time.LocalDate
import kotlin.math.max

/**
 * La page Poké Fit, à côté du cadran (15/12, Kiki : le jeu sur le côté, le cadran sobre) : pas, vélo et sport du jour avec leur objectif,
 * Poké Balls à ouvrir (ou la barre d'effort), voyage. Elle ne coûte rien tant qu'on ne la regarde pas : aucune mise à jour d'elle-même,
 * tout se relit quand on arrive dessus (onTileEnterEvent).
 */
class TuilePokeFit : TileService() {
    private val blanc = 0xFFF2F2F2.toInt()
    private val gris = 0xFF9A9A9A.toInt()
    private val fond = 0xFF2E2E2E.toInt()
    private val jaune = 0xFFFFCB05.toInt()

    @Deprecated("remplacé par onRecentInteractionEventsAsync dans tiles 1.5")
    override fun onTileEnterEvent(requestParams: EventBuilders.TileEnterEvent) {
        val ctx = applicationContext
        Thread {
            redessiner(ctx)  // tout de suite : les pas en direct
            if (System.currentTimeMillis() - (Donnees.lire(ctx)?.recu ?: 0) > 5 * 60_000 && Donnees.telecharger(ctx)) {
                redessiner(ctx)
                BarreComplication.rafraichir(ctx)
            }
        }.start()
    }

    private fun redessiner(ctx: Context) = try { getUpdater(ctx).requestUpdate(TuilePokeFit::class.java) } catch (e: Exception) { }

    override fun onTileRequest(requestParams: RequestBuilders.TileRequest): ListenableFuture<TileBuilders.Tile> {
        val e = Donnees.lire(this)
        val o = e?.objectifs
        val duJour = e?.jour == LocalDate.now().toString()  // sinon les chiffres du site sont ceux d'hier
        val pas = max(Direct.lire(this)?.pas?.toInt() ?: 0, if (duJour) e!!.pas else 0)
        val balls = e?.balls?.size ?: 0
        val c = Column.Builder().setWidth(expand())
            .addContent(texte("Poké Fit", 13f, jaune)).addContent(vide(5f))
            .addContent(ligne("Pas", pas, o?.objPas ?: 5000, "", 0xFF6FB7FF.toInt(), 130f)).addContent(vide(5f))
            .addContent(ligne("Vélo", if (duJour) e!!.velo else 0, e?.objVelo ?: 30, " min", 0xFFFFB84D.toInt(), 146f)).addContent(vide(5f))
            .addContent(ligne("Sport", if (duJour) e!!.zone else 0, o?.objZone ?: 10, " min", 0xFF5FD38A.toInt(), 146f)).addContent(vide(8f))
            .addContent(Row.Builder().setVerticalAlignment(VERTICAL_ALIGN_CENTER)
                .addContent(Image.Builder().setResourceId("ball").setWidth(dp(26f)).setHeight(dp(26f)).build())
                .addContent(Spacer.Builder().setWidth(dp(6f)).build())
                .addContent(if (balls > 0) texte("$balls à ouvrir", 16f, jaune)
                            else texte("${e?.let { Direct.points(this, it).coerceAtMost(it.taille.toFloat()).toInt() } ?: 0} / ${e?.taille ?: 100}", 16f, blanc))
                .build())
        e?.voyage?.let { c.addContent(vide(4f)).addContent(texte(it, 12f, gris)) }
        val ecran = if (balls > 0) OuvrirActivity::class.java else PokemonActivity::class.java
        val clic = ModifiersBuilders.Clickable.Builder().setId("ouvrir").setOnClick(ActionBuilders.LaunchAction.Builder().setAndroidActivity(
            ActionBuilders.AndroidActivity.Builder().setPackageName(packageName).setClassName(ecran.name).build()).build()).build()
        val tout = Box.Builder().setWidth(expand()).setHeight(expand()).addContent(c.build())
            .setModifiers(ModifiersBuilders.Modifiers.Builder().setClickable(clic).build()).build()
        return Futures.immediateFuture(TileBuilders.Tile.Builder().setResourcesVersion("1")
            .setTileTimeline(TimelineBuilders.Timeline.fromLayoutElement(tout)).build())
    }

    override fun onTileResourcesRequest(requestParams: RequestBuilders.ResourcesRequest): ListenableFuture<ResourceBuilders.Resources> =
        Futures.immediateFuture(ResourceBuilders.Resources.Builder().setVersion("1").addIdToImageMapping("ball",
            ResourceBuilders.ImageResource.Builder().setAndroidResourceByResId(
                ResourceBuilders.AndroidImageResourceByResId.Builder().setResourceId(R.drawable.ball_tuile).build()).build()).build())

    private fun vide(h: Float) = Spacer.Builder().setHeight(dp(h)).build()

    private fun texte(s: String, taille: Float, couleur: Int) = Text.Builder().setText(s).setMaxLines(1)
        .setFontStyle(FontStyle.Builder().setSize(sp(taille)).setColor(argb(couleur)).build()).build()

    private fun trait(l: Float, couleur: Int) = Box.Builder().setWidth(dp(l)).setHeight(dp(4f)).setModifiers(ModifiersBuilders.Modifiers.Builder()
        .setBackground(ModifiersBuilders.Background.Builder().setColor(argb(couleur))
            .setCorner(ModifiersBuilders.Corner.Builder().setRadius(dp(2f)).build()).build()).build()).build()

    /** « Pas   3 200 / 5 000 » au-dessus de sa barre ; objectif atteint : le chiffre prend la couleur de la barre. */
    private fun ligne(nom: String, n: Int, objectif: Int, unite: String, couleur: Int, l: Float): LayoutElement {
        val fait = n >= objectif
        val part = (n.toFloat() / objectif).coerceIn(0f, 1f) * l
        val barre = Box.Builder().setWidth(dp(l)).setHeight(wrap()).setHorizontalAlignment(HORIZONTAL_ALIGN_START).addContent(trait(l, fond))
        if (part >= 4f) barre.addContent(trait(part, couleur))
        return Column.Builder()
            .addContent(Row.Builder().setWidth(dp(l))
                .addContent(texte(nom, 14f, gris)).addContent(Spacer.Builder().setWidth(expand()).build())
                .addContent(texte("${Jeu.nombre(n)} / ${Jeu.nombre(objectif)}$unite", 14f, if (fait) couleur else blanc)).build())
            .addContent(vide(2f)).addContent(barre.build()).build()
    }
}
