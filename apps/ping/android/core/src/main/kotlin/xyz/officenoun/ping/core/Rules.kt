package xyz.officenoun.ping.core

import java.time.Instant
import java.time.LocalDate
import java.time.ZoneOffset
import java.time.ZonedDateTime
import java.time.format.DateTimeFormatter

/**
 * Ping's rules, with no screen in them. The web page (public/ping/core.js) and the iPhone app follow the same
 * ones, and public/ping/vectors.json is how all three are checked against each other.
 *
 * Nothing here leans on the platform for base64 or UTF-8. Both are written out below, so the answers are the
 * same on a phone as they are in the tests.
 */
object Ping {
    const val VERSION = "1"
    const val MAX_FROM = 14
    const val MAX_SAY = 24
    const val MAX_LAMP = 12
    const val UNIT_MS = 240
    const val HOME = "https://officenoun.xyz/ping/"

    private val CODE: Map<Char, String> = mapOf(
        'A' to ".-", 'B' to "-...", 'C' to "-.-.", 'D' to "-..", 'E' to ".", 'F' to "..-.", 'G' to "--.", 'H' to "....",
        'I' to "..", 'J' to ".---", 'K' to "-.-", 'L' to ".-..", 'M' to "--", 'N' to "-.", 'O' to "---", 'P' to ".--.",
        'Q' to "--.-", 'R' to ".-.", 'S' to "...", 'T' to "-", 'U' to "..-", 'V' to "...-", 'W' to ".--", 'X' to "-..-",
        'Y' to "-.--", 'Z' to "--..",
        '0' to "-----", '1' to ".----", '2' to "..---", '3' to "...--", '4' to "....-", '5' to ".....", '6' to "-....",
        '7' to "--...", '8' to "---..", '9' to "----.",
    )

    private val SPACES = Regex(" +")

    /** Control characters and angle brackets turn into spaces, runs of spaces into one, and it's cut at [max] code points. */
    fun clean(text: String?, max: Int): String {
        val swapped = buildString {
            for (ch in text.orEmpty()) append(if (ch.code <= 0x1f || ch.code == 0x7f || ch == '<' || ch == '>') ' ' else ch)
        }
        val flat = swapped.replace(SPACES, " ").removePrefix(" ").removeSuffix(" ")
        val cut = StringBuilder()
        var at = 0
        var taken = 0
        while (at < flat.length && taken < max) {
            val point = flat.codePointAt(at)
            cut.appendCodePoint(point)
            at += Character.charCount(point)
            taken++
        }
        return cut.toString().removeSuffix(" ")
    }

    // --- the lamp ---

    /** One stretch of the lamp being on or off, counted in units. */
    data class Mark(val on: Boolean, val units: Int)

    /** What the lamp can send: A to Z, 0 to 9 and spaces. Small letters go up, and the rest is left out. */
    fun lampText(text: String?): String {
        val out = StringBuilder()
        for (ch in clean(text, 64)) {
            val up = if (ch in 'a'..'z') ch.uppercaseChar() else ch
            if (up == ' ' || CODE.containsKey(up)) out.append(up)
        }
        return clean(out.toString(), MAX_LAMP)
    }

    private fun words(text: String?): List<String> = lampText(text).split(" ").filter { it.isNotEmpty() }

    /** Morse as a run of marks. A dot is one unit on, a dash three. One off inside a letter, three between letters, seven between words. */
    fun morse(text: String?): List<Mark> {
        val out = ArrayList<Mark>()
        words(text).forEachIndexed { w, word ->
            if (w > 0) out.add(Mark(false, 7))
            word.forEachIndexed { c, letter ->
                if (c > 0) out.add(Mark(false, 3))
                CODE.getValue(letter).forEachIndexed { m, mark ->
                    if (m > 0) out.add(Mark(false, 1))
                    out.add(Mark(true, if (mark == '.') 1 else 3))
                }
            }
        }
        return out
    }

    fun units(run: List<Mark>): Int = run.sumOf { it.units }

    /** The same word as dots and dashes, for reading. */
    fun dots(text: String?): String =
        words(text).joinToString(" / ") { word -> word.map { CODE.getValue(it) }.joinToString(" ") }

    // --- a ping that travels in a link ---

    /** Who a ping says it's from, and the few words with it. A name is only what somebody typed. */
    data class Arrived(val from: String, val say: String)

    private const val ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_"
    private val HASH = Regex("#?p=([0-9A-Za-z_.-]*)")

    /** UTF-8, the way a browser writes it: half of a surrogate pair by itself goes out as U+FFFD. */
    private fun bytesOf(text: String): ByteArray {
        val out = ArrayList<Byte>(text.length + 8)
        var at = 0
        while (at < text.length) {
            var point = text.codePointAt(at)
            at += Character.charCount(point)
            if (point in 0xD800..0xDFFF) point = 0xFFFD
            when {
                point < 0x80 -> out.add(point.toByte())
                point < 0x800 -> {
                    out.add((0xC0 or (point shr 6)).toByte())
                    out.add((0x80 or (point and 0x3F)).toByte())
                }
                point < 0x10000 -> {
                    out.add((0xE0 or (point shr 12)).toByte())
                    out.add((0x80 or ((point shr 6) and 0x3F)).toByte())
                    out.add((0x80 or (point and 0x3F)).toByte())
                }
                else -> {
                    out.add((0xF0 or (point shr 18)).toByte())
                    out.add((0x80 or ((point shr 12) and 0x3F)).toByte())
                    out.add((0x80 or ((point shr 6) and 0x3F)).toByte())
                    out.add((0x80 or (point and 0x3F)).toByte())
                }
            }
        }
        return out.toByteArray()
    }

    /** Bytes back into text, or null if they aren't well-formed UTF-8. Overlong forms, halves of pairs and cut-off ends all fail. */
    private fun textOf(bytes: ByteArray): String? {
        val out = StringBuilder()
        var at = 0
        while (at < bytes.size) {
            val first = bytes[at].toInt() and 0xFF
            if (first < 0x80) {
                out.append(first.toChar())
                at++
                continue
            }
            val more: Int
            var point: Int
            val low: Int
            val high: Int
            when {
                first in 0xC2..0xDF -> { more = 1; point = first and 0x1F; low = 0x80; high = 0xBF }
                first == 0xE0 -> { more = 2; point = first and 0x0F; low = 0xA0; high = 0xBF }
                first == 0xED -> { more = 2; point = first and 0x0F; low = 0x80; high = 0x9F }
                first in 0xE1..0xEF -> { more = 2; point = first and 0x0F; low = 0x80; high = 0xBF }
                first == 0xF0 -> { more = 3; point = first and 0x07; low = 0x90; high = 0xBF }
                first in 0xF1..0xF3 -> { more = 3; point = first and 0x07; low = 0x80; high = 0xBF }
                first == 0xF4 -> { more = 3; point = first and 0x07; low = 0x80; high = 0x8F }
                else -> return null
            }
            if (at + more >= bytes.size) return null
            for (k in 1..more) {
                val next = bytes[at + k].toInt() and 0xFF
                if (next < (if (k == 1) low else 0x80) || next > (if (k == 1) high else 0xBF)) return null
                point = (point shl 6) or (next and 0x3F)
            }
            out.appendCodePoint(point)
            at += more + 1
        }
        return out.toString()
    }

    /** Base64 for links, with no padding. */
    private fun enc(text: String): String {
        val bytes = bytesOf(text)
        val out = StringBuilder()
        var at = 0
        while (at < bytes.size) {
            val a = bytes[at].toInt() and 0xFF
            val b = if (at + 1 < bytes.size) bytes[at + 1].toInt() and 0xFF else -1
            val c = if (at + 2 < bytes.size) bytes[at + 2].toInt() and 0xFF else -1
            out.append(ALPHABET[a shr 2])
            out.append(ALPHABET[((a and 0x03) shl 4) or (if (b >= 0) b shr 4 else 0)])
            if (b >= 0) out.append(ALPHABET[((b and 0x0F) shl 2) or (if (c >= 0) c shr 6 else 0)])
            if (c >= 0) out.append(ALPHABET[c and 0x3F])
            at += 3
        }
        return out.toString()
    }

    /** The other way. Spare bits at the end are dropped, the way a browser drops them, and one leading byte-order mark goes too. */
    private fun dec(text: String): String? {
        if (text.length % 4 == 1) return null
        val out = ArrayList<Byte>(text.length)
        var bits = 0
        var have = 0
        for (ch in text) {
            val value = ALPHABET.indexOf(ch)
            if (value < 0) return null
            bits = ((bits shl 6) or value) and 0xFFFF
            have += 6
            if (have >= 8) {
                have -= 8
                out.add(((bits shr have) and 0xFF).toByte())
            }
        }
        return textOf(out.toByteArray())?.removePrefix("\uFEFF")
    }

    /** Who it's from and a few words, as the end of a link. Nothing is kept anywhere else. */
    fun pack(from: String?, say: String?): String = "$VERSION.${enc(clean(from, MAX_FROM))}.${enc(clean(say, MAX_SAY))}"

    fun link(from: String?, say: String?): String = "$HOME#p=${pack(from, say)}"

    /** Takes "#p=…" or "p=…". Anything that isn't a ping comes back as null. */
    fun unpack(hash: String?): Arrived? {
        val found = HASH.matchEntire(hash.orEmpty()) ?: return null
        val parts = found.groupValues[1].split(".")
        if (parts.size != 3 || parts[0] != VERSION) return null
        val from = dec(parts[1]) ?: return null
        val say = dec(parts[2]) ?: return null
        return Arrived(clean(from, MAX_FROM), clean(say, MAX_SAY))
    }

    /** The ping inside whatever somebody pasted: a whole link, or a message with a link somewhere in the middle of it. */
    fun find(pasted: String?): Arrived? {
        for (piece in pasted.orEmpty().split(' ', '\n', '\t')) {
            val at = piece.indexOf("#p=")
            if (at < 0) continue
            unpack(piece.substring(at))?.let { return it }
        }
        return null
    }

    // --- later ---

    /** One of the four buttons on the later plate. */
    data class Choice(val key: String, val label: String, val minutes: Int)

    val LATER: List<Choice> = listOf(
        Choice("5", "in 5 minutes", 5),
        Choice("20", "in 20 minutes", 20),
        Choice("60", "in an hour", 60),
        Choice("9", "tomorrow at 9", 0),
    )

    /** When a ping asked for now is due. "9" is nine o'clock tomorrow morning, by the clock on the wall. */
    fun due(key: String, now: ZonedDateTime): ZonedDateTime? {
        val choice = LATER.firstOrNull { it.key == key } ?: return null
        if (key != "9") return now.plusMinutes(choice.minutes.toLong())
        return now.toLocalDate().plusDays(1).atTime(9, 0).atZone(now.zone)
    }

    // --- a calendar file ---

    private val STAMP: DateTimeFormatter = DateTimeFormatter.ofPattern("yyyyMMdd'T'HHmmss'Z'").withZone(ZoneOffset.UTC)

    private fun stamp(ms: Long): String = STAMP.format(Instant.ofEpochMilli(ms))

    private fun esc(text: String): String = text.replace("\\", "\\\\").replace(";", "\\;").replace(",", "\\,")

    private fun wide(point: Int): Int = if (point < 0x80) 1 else if (point < 0x800) 2 else if (point < 0x10000) 3 else 4

    /** Calendar lines are 75 bytes at most. A longer one carries on underneath, after a space. */
    fun fold(line: String): List<String> {
        val out = ArrayList<String>()
        var current = StringBuilder()
        var room = 75
        var at = 0
        while (at < line.length) {
            val point = line.codePointAt(at)
            val size = wide(point)
            if (size > room) {
                out.add(current.toString())
                current = StringBuilder(" ")
                room = 74
            }
            current.appendCodePoint(point)
            room -= size
            at += Character.charCount(point)
        }
        out.add(current.toString())
        return out
    }

    /** One event with an alarm at its own time. */
    fun ics(atMs: Long, say: String?, nowMs: Long): String {
        val label = clean(say, MAX_SAY)
        val name = if (label.isNotEmpty()) "Ping: ${esc(label)}" else "Ping"
        return listOf(
            "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Office Noun//Ping 1//EN", "CALSCALE:GREGORIAN", "BEGIN:VEVENT",
            "UID:ping-$atMs@officenoun.xyz", "DTSTAMP:${stamp(nowMs)}", "DTSTART:${stamp(atMs)}", "DTEND:${stamp(atMs + 60000)}",
            "SUMMARY:$name", "TRANSP:TRANSPARENT", "BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:$name", "TRIGGER:PT0S", "END:VALARM",
            "END:VEVENT", "END:VCALENDAR",
        ).flatMap { fold(it) }.joinToString("\r\n") + "\r\n"
    }

    // --- the operator ---

    val LINES: List<String> = listOf(
        "received.", "noted.", "it rang.", "copy that.", "the desk heard it.", "logged. nobody panic.", "that went out.",
        "somebody looked up.", "message is: ping.", "we'll circle back.",
    )

    /** What the desk says to the nth ping of the day. */
    fun line(n: Int): String = when {
        n <= 1 -> "that's one."
        n == 100 -> "that's a hundred. are you alright."
        else -> LINES[(n - 2) % LINES.size]
    }

    /** Today's count and the day it belongs to. */
    data class Tally(val day: Int, val n: Int)

    fun dayOf(date: LocalDate): Int = date.year * 10000 + date.monthValue * 100 + date.dayOfMonth

    /** Today's count, one higher. A new day starts at one. */
    fun bump(tally: Tally?, today: LocalDate): Tally {
        val day = dayOf(today)
        return if (tally != null && tally.day == day && tally.n > 0) Tally(day, tally.n + 1) else Tally(day, 1)
    }
}
