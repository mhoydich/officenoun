package xyz.officenoun.ping

import android.app.AlarmManager
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import androidx.core.content.edit
import androidx.core.net.toUri
import xyz.officenoun.ping.core.Ping

/** A ping that was asked for: when it's due, and the few words with it. */
data class Later(val at: Long, val say: String)

/**
 * The pings that were asked for. The phone keeps them, in the app's own settings, and Android's alarms ring them.
 *
 * Ping doesn't ask for the exact-alarm permission, which Google keeps for alarm clocks and calendars. So Android
 * picks the minute, inside a window it allows: never early, within ten minutes while the phone is in use, and
 * possibly longer once it has been lying still. While Ping is open it keeps time itself and rings on the second.
 */
object Laters {
    private const val STORE = "ping"
    private const val KEY = "later"
    const val CHANNEL = "pings"
    const val MOST = 12

    /** The window asked of Android. It widens this to the shortest it allows, which is ten minutes at most. */
    private const val WINDOW_MS = 60_000L

    fun load(context: Context): List<Later> {
        val saved = context.getSharedPreferences(STORE, Context.MODE_PRIVATE).getString(KEY, "").orEmpty()
        return saved.split('\n').mapNotNull { line ->
            val tab = line.indexOf('\t')
            val at = (if (tab < 0) line else line.substring(0, tab)).toLongOrNull() ?: return@mapNotNull null
            Later(at, if (tab < 0) "" else Ping.clean(line.substring(tab + 1), Ping.MAX_SAY))
        }.sortedBy { it.at }
    }

    private fun save(context: Context, all: List<Later>) {
        // The words have already been tidied, so there's no tab or new line in them to confuse this.
        val text = all.joinToString("\n") { "${it.at}\t${it.say}" }
        context.getSharedPreferences(STORE, Context.MODE_PRIVATE).edit { putString(KEY, text) }
    }

    fun add(context: Context, later: Later) {
        save(context, load(context).filter { it.at != later.at } + later)
        arm(context, later)
    }

    fun remove(context: Context, later: Later) {
        save(context, load(context).filter { it.at != later.at })
        val alarms = context.getSystemService(AlarmManager::class.java) ?: return
        alarms.cancel(ring(context, later, IN_USE))
        alarms.cancel(ring(context, later, RESTING))
    }

    /** Sets every waiting ping again. One whose time went by while the phone was off rings straight away. */
    fun armAll(context: Context) {
        load(context).forEach { arm(context, it) }
    }

    /**
     * Two alarms for the one ping, and whichever comes first rings it. The first keeps to a short window, but Android
     * holds it back while the phone is resting. The second is allowed through then, in a wider window.
     */
    private fun arm(context: Context, later: Later) {
        val alarms = context.getSystemService(AlarmManager::class.java) ?: return
        alarms.setWindow(AlarmManager.RTC_WAKEUP, later.at, WINDOW_MS, ring(context, later, IN_USE))
        alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, later.at, ring(context, later, RESTING))
    }

    private const val IN_USE = 0
    private const val RESTING = 1

    /** Each ping's alarms are told apart by its time, so one can be taken off without touching the rest. */
    private fun ring(context: Context, later: Later, which: Int): PendingIntent {
        val intent = Intent(context, Ringer::class.java)
            .setData("ping:${later.at}".toUri())
            .putExtra("at", later.at)
        return PendingIntent.getBroadcast(context, which, intent, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
    }

    /**
     * A ping's time has come. It's crossed off first, so its other alarm finds nothing left to ring.
     * With Ping on the screen the poster rings. Otherwise it's a notification.
     */
    fun fire(context: Context, at: Long) {
        val waiting = load(context).firstOrNull { it.at == at } ?: return
        remove(context, waiting)
        val desk = Desk.ifOpen()
        if (desk != null && desk.showing) {
            desk.rang(waiting.say)
        } else {
            show(context, waiting)
            desk?.refresh()
        }
    }

    fun channel(context: Context) {
        val made = NotificationChannel(CHANNEL, context.getString(R.string.channel_name), NotificationManager.IMPORTANCE_HIGH)
        made.description = context.getString(R.string.channel_about)
        context.getSystemService(NotificationManager::class.java)?.createNotificationChannel(made)
    }

    /** Whether Android will let a notification through at all. */
    fun allowed(context: Context): Boolean =
        context.getSystemService(NotificationManager::class.java)?.areNotificationsEnabled() == true

    private fun show(context: Context, later: Later) {
        channel(context)
        // A tap on it opens Ping, and the poster rings.
        val open = PendingIntent.getActivity(
            context, 0,
            Intent(context, MainActivity::class.java)
                .setAction(MainActivity.RANG)
                .setData("ping:${later.at}".toUri())
                .putExtra("say", later.say)
                .addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP or Intent.FLAG_ACTIVITY_CLEAR_TOP),
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
        )
        val note = Notification.Builder(context, CHANNEL)
            .setSmallIcon(R.drawable.ic_stat_ping)
            .setColor(context.getColor(R.color.pink))
            .setContentTitle("Ping")
            .setContentText(later.say.ifEmpty { "The one you asked for." })
            .setWhen(later.at)
            .setShowWhen(true)
            .setAutoCancel(true)
            .setCategory(Notification.CATEGORY_REMINDER)
            .setContentIntent(open)
            .build()
        context.getSystemService(NotificationManager::class.java)?.notify((later.at % Int.MAX_VALUE).toInt(), note)
    }
}

/** Hears the alarm for a ping that was asked for. */
class Ringer : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        Laters.fire(context, intent.getLongExtra("at", 0L))
    }
}

/** Sets the waiting pings again after the phone restarts or Ping is updated, because Android can forget its alarms then. */
class Rearm : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        if (intent.action == Intent.ACTION_BOOT_COMPLETED || intent.action == Intent.ACTION_MY_PACKAGE_REPLACED) Laters.armAll(context)
    }
}
