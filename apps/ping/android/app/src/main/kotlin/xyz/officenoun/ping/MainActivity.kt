package xyz.officenoun.ping

import android.content.Intent
import android.graphics.Color
import android.media.AudioManager
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.SystemBarStyle
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import xyz.officenoun.ping.core.Ping

/** The one screen. It draws the four plates and passes on whatever opened it: a link, a shortcut or a ping that rang. */
class MainActivity : ComponentActivity() {
    private lateinit var desk: Desk

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        // The paper runs under the status bar and the bar at the bottom, and both keep dark marks, because the paper is always light.
        enableEdgeToEdge(
            statusBarStyle = SystemBarStyle.light(Color.TRANSPARENT, Color.TRANSPARENT),
            navigationBarStyle = SystemBarStyle.light(Color.TRANSPARENT, Color.TRANSPARENT),
        )
        // The volume keys turn Ping's own sounds up and down, whether or not one is playing.
        volumeControlStream = AudioManager.STREAM_MUSIC

        desk = Desk.of(this)
        Laters.channel(this)
        Laters.armAll(this)
        // Only a fresh start acts on what opened it. Coming back from the list of recent apps doesn't send the ping again.
        if (savedInstanceState == null && (intent.flags and Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY) == 0) take(intent)

        setContent { Root(desk) }
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        take(intent)
    }

    override fun onStart() {
        super.onStart()
        desk.showing = true
        desk.look()
    }

    override fun onStop() {
        desk.showing = false
        desk.dark()
        super.onStop()
    }

    private fun take(opened: Intent?) {
        val got = opened ?: return
        when (got.action) {
            // One of Ping's own links. The name and the words are in the part after the #.
            Intent.ACTION_VIEW -> desk.open(got.data?.encodedFragment?.let { "#$it" })
            PING -> {
                desk.plate = 0
                desk.ping(long = false)
            }
            LATER -> desk.shortcutLater()
            RANG -> desk.rang(Ping.clean(got.getStringExtra("say"), Ping.MAX_SAY))
            else -> Unit
        }
    }

    companion object {
        /** The two shortcuts that show when the icon is held, and a tap on a ping's notification. */
        const val PING = "xyz.officenoun.ping.PING"
        const val LATER = "xyz.officenoun.ping.LATER"
        const val RANG = "xyz.officenoun.ping.RANG"
    }
}
