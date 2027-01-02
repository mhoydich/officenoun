package xyz.officenoun.ping

import android.annotation.SuppressLint
import android.content.Context
import android.os.Handler
import android.os.Looper
import android.os.SystemClock
import android.provider.Settings
import android.text.format.DateFormat
import androidx.core.content.edit
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import java.time.Instant
import java.time.LocalDate
import java.time.ZoneId
import java.time.ZonedDateTime
import java.util.Date
import xyz.officenoun.ping.core.DeskNoun
import xyz.officenoun.ping.core.Ping

/** Rings going out from the middle: when they started, and how many. */
class Pulse(val start: Long, val times: Int)

/** One mark on the lamp's tape, by its place in the run of Morse. */
data class TapeMark(val id: Int, val long: Boolean)

/** One letter on the tape: its marks in order, and whether a new word starts with it. */
data class TapeLetter(val id: Int, val marks: List<TapeMark>, val newWord: Boolean)

/**
 * Everything the app knows. There's one desk for as long as the app is running, and the screens read from it.
 * What it remembers between visits is today's count, the name last used, and the pings that were asked for.
 * All three stay on the phone.
 */
class Desk private constructor(private val app: Context) {
    private val memory = app.getSharedPreferences("ping", Context.MODE_PRIVATE)
    private val main = Handler(Looper.getMainLooper())
    private val tones = Tones()
    private val touch = Touch(app)
    private var lamp: Runnable? = null
    private var due: Runnable? = null

    /** Which plate is showing: 0 ping, 1 later, 2 lamp, 3 send. */
    var plate by mutableIntStateOf(0)

    /** Whether Ping is on the screen. A ping that's due rings on the poster then, and is a notification otherwise. */
    @Volatile
    var showing = false

    /** The phone is set to remove animations, so nothing travels and the whole screen is never lit. */
    var calm by mutableStateOf(false)
        private set

    private var tally by mutableStateOf<Ping.Tally?>(null)
    var said by mutableStateOf("")
        private set
    var pulse by mutableStateOf<Pulse?>(null)
        private set

    /** Who's at the desk: the Office Noun for the day. There's none for the office's first ten days. */
    var noun by mutableStateOf<DeskNoun.Noun?>(null)
        private set

    var pending by mutableStateOf<List<Later>>(emptyList())
        private set
    var laterSaid by mutableStateOf("")

    var lit by mutableStateOf(false)
        private set
    var lampRunning by mutableStateOf(false)
        private set
    var lampCode by mutableStateOf("")
        private set
    var tape by mutableStateOf<List<TapeLetter>>(emptyList())
        private set
    var tapeAt by mutableIntStateOf(-1)
        private set
    var wholeScreen by mutableStateOf(false)

    /** A ping somebody sent in a link, until it's put away. */
    var arrived by mutableStateOf<Ping.Arrived?>(null)

    private var name by mutableStateOf("")

    /** The name last used on the send plate. */
    var from: String
        get() = name
        set(value) {
            name = value
            memory.edit { putString("from", Ping.clean(value, Ping.MAX_FROM)) }
        }

    init {
        val n = memory.getInt("tally.n", 0)
        if (n > 0) tally = Ping.Tally(memory.getInt("tally.day", 0), n)
        name = Ping.clean(memory.getString("from", ""), Ping.MAX_FROM)
        look()
    }

    /** How many today. Yesterday's count doesn't carry over. */
    val today: Int
        get() = tally?.takeIf { it.day == Ping.dayOf(LocalDate.now()) }?.n ?: 0

    // --- pressing it ---

    fun ping(long: Boolean) {
        whoIsIn()
        val next = Ping.bump(tally, LocalDate.now())
        tally = next
        memory.edit {
            putInt("tally.day", next.day)
            putInt("tally.n", next.n)
        }
        said = if (long) "a long one. ${Ping.line(next.n)}" else Ping.line(next.n)
        ring(if (long) 2 else 1)
        if (long) {
            tones.long()
            touch.long()
        } else {
            tones.ping()
            touch.tap()
        }
    }

    /** Sends rings out from the middle, [times] of them. */
    private fun ring(times: Int) {
        val now = Pulse(SystemClock.uptimeMillis(), times)
        pulse = now
        main.postDelayed({ if (pulse === now) pulse = null }, RING_MS * times + 50)
    }

    // --- later ---

    /** Books a ping for the time on the button. Android's own question about notifications has been asked before this. */
    fun askLater(key: String, say: String) {
        if (pending.size >= Laters.MOST) {
            laterSaid = "That's twelve. Take one off first."
            return
        }
        val at = Ping.due(key, ZonedDateTime.now()) ?: return
        val later = Later(at.toInstant().toEpochMilli(), Ping.clean(say, Ping.MAX_SAY))
        Laters.add(app, later)
        refresh()
        laterSaid = "It's set for ${whenText(app, later.at)}, or a few minutes after. It rings with Ping shut."
    }

    fun refused() {
        laterSaid = "Ping isn't allowed to send notifications on this phone. You can change that in Settings."
    }

    /** From the shortcut on the icon: one in 20 minutes, if Android has already been asked about notifications. */
    fun shortcutLater() {
        plate = 1
        if (Laters.allowed(app)) {
            askLater("20", "")
        } else {
            laterSaid = "Ask for one here first, so Android can ask whether Ping may send notifications."
        }
    }

    fun refresh() {
        pending = Laters.load(app)
        watch()
    }

    /** Called when Ping comes onto the screen. */
    fun look() {
        calm = Settings.Global.getFloat(app.contentResolver, Settings.Global.ANIMATOR_DURATION_SCALE, 1f) == 0f
        whoIsIn()
        refresh()
    }

    /** The office's day turns over at midnight in Los Angeles, and there's a different Noun at the desk each day. */
    private fun whoIsIn() {
        val day = DeskNoun.officeDay(System.currentTimeMillis())
        if (noun?.day != day) noun = DeskNoun.at(day)
    }

    /** While Ping is running it keeps time itself, so the next ping rings on the second. Android's alarms are for when it isn't. */
    private fun watch() {
        due?.let { main.removeCallbacks(it) }
        due = null
        val next = pending.firstOrNull() ?: return
        val ring = Runnable {
            due = null
            Laters.fire(app, next.at)
            refresh()
        }
        due = ring
        main.postDelayed(ring, (next.at - System.currentTimeMillis()).coerceAtLeast(0L))
    }

    fun takeOff(later: Later) {
        Laters.remove(app, later)
        refresh()
        laterSaid = "Taken off."
    }

    /** A ping that was asked for has arrived while the app is open. */
    fun rang(say: String) {
        said = if (say.isEmpty()) "ping. the one you asked for." else "ping: $say"
        plate = 0
        ring(3)
        tones.ping(0.0, 0.5, 1.0)
        touch.long()
        refresh()
    }

    // --- the lamp ---

    /** Flashes a word in Morse, as light, sound and touch together. The fastest it goes is about twice a second. */
    fun flash(word: String) {
        val text = Ping.lampText(word)
        if (text.isEmpty()) {
            tape = emptyList()
            lampCode = "Letters and numbers only. Try SOS."
            return
        }
        dark()
        val marks = Ping.morse(text)
        lampCode = "$text   ${Ping.dots(text)}"
        tape = letters(marks)
        tapeAt = -1
        lampRunning = true
        var place = 0
        val step = object : Runnable {
            override fun run() {
                if (!lampRunning) return
                if (place >= marks.size) {
                    tapeAt = marks.size
                    dark()
                    return
                }
                val mark = marks[place]
                val ms = mark.units * Ping.UNIT_MS
                lit = mark.on
                if (mark.on) {
                    tapeAt = place
                    tones.beep(ms / 1000.0)
                    touch.mark(mark.units > 1)
                }
                place++
                main.postDelayed(this, ms.toLong())
            }
        }
        lamp = step
        step.run()
    }

    fun dark() {
        lamp?.let { main.removeCallbacks(it) }
        lamp = null
        lampRunning = false
        lit = false
    }

    // --- one arriving ---

    /** Takes the end of one of Ping's links, "p=…" with or without the #. */
    fun open(hash: String?): Boolean {
        val got = Ping.unpack(hash) ?: return false
        arrived = got
        plate = 0
        return true
    }

    /** The same, from whatever was copied: the link is found in the middle of other words. */
    fun paste(text: String?): Boolean {
        val got = Ping.find(text) ?: return false
        arrived = got
        plate = 0
        return true
    }

    fun hear() {
        said = "it's for you."
        ring(2)
        tones.ping(0.0, 0.45)
        touch.long()
    }

    companion object {
        const val RING_MS = 720L

        /** How long the Noun at the desk takes to fade back to pale once the ring has gone. */
        const val FADE_MS = 480L

        // What it holds is the application's context, which lasts as long as the app does.
        @SuppressLint("StaticFieldLeak")
        @Volatile
        private var only: Desk? = null

        fun of(context: Context): Desk = only ?: synchronized(this) {
            only ?: Desk(context.applicationContext).also { only = it }
        }

        /** The desk, if Ping is running, for whoever hears a ping arrive. */
        fun ifOpen(): Desk? = only

        fun isToday(at: Long): Boolean =
            Instant.ofEpochMilli(at).atZone(ZoneId.systemDefault()).toLocalDate() == LocalDate.now()

        /** The time the way this phone writes it, as "3:50 PM", or "15:50" where that's how it's set. */
        fun clock(context: Context, at: Long): String = DateFormat.getTimeFormat(context).format(Date(at))

        fun whenText(context: Context, at: Long): String =
            if (isToday(at)) clock(context, at) else "tomorrow, ${clock(context, at)}"

        /** The run of Morse as letters for the tape. A gap of three units ends a letter, and a longer one ends a word. */
        fun letters(marks: List<Ping.Mark>): List<TapeLetter> {
            val found = ArrayList<TapeLetter>()
            var inLetter = false
            var newWord = false
            marks.forEachIndexed { place, mark ->
                if (mark.on) {
                    val next = TapeMark(place, mark.units > 1)
                    if (inLetter && found.isNotEmpty()) {
                        val last = found.removeAt(found.size - 1)
                        found.add(last.copy(marks = last.marks + next))
                    } else {
                        found.add(TapeLetter(place, listOf(next), newWord))
                        inLetter = true
                        newWord = false
                    }
                } else if (mark.units >= 3) {
                    inLetter = false
                    if (mark.units > 3) newWord = true
                }
            }
            return found
        }
    }
}
