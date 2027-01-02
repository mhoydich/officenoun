package xyz.officenoun.ping.core

import java.time.Instant
import java.time.LocalDate
import java.time.ZoneId
import java.time.temporal.ChronoUnit

/**
 * Who's at the desk: the Office Noun for the day, the same one officenoun.xyz has on its front page.
 * These are the rules in public/ping/noun.js, and public/ping/vectors.json holds this file to them.
 */
object DeskNoun {
    /** Day one, and the clock the office keeps. The day turns over at midnight in Los Angeles. */
    val START: LocalDate = LocalDate.of(2026, 8, 24)
    const val START_TEXT = "2026-08-24"
    const val ZONE = "America/Los_Angeles"
    const val SIZE = NounParts.SIZE

    /** Where the Noun stands on the poster's 1080 by 1350 sheet, how big a square is, and where the desk's line starts beside it. */
    const val X = 81
    const val Y = 1234
    const val CELL = 3
    const val LINE = 184

    /** The ink for each letter while nothing's happening, and while a ping is out. */
    val PALE: Map<Char, String> = mapOf('0' to "#e9dfca", '1' to "#ddd3bd", '2' to "#cfc5ae", '3' to "#b9ae96", 'g' to "#efbcc4", 'w' to "#fbf6ea", 'k' to "#b9ae96")
    val INKED: Map<Char, String> = mapOf('0' to "#e2d8c3", '1' to "#b5ab95", '2' to "#5b5548", '3' to "#25242a", 'g' to "#e8246f", 'w' to "#fbf6ea", 'k' to "#25242a")

    /** One day's Noun: what it's wearing, for a screen reader, and 32 rows of 32 letters to print. */
    class Noun(val day: Int, val says: String, val rows: List<String>)

    /** Which day of the office it is at [nowMs]. Before day one it's still day one. */
    fun officeDay(nowMs: Long): Int {
        val today = Instant.ofEpochMilli(nowMs).atZone(ZoneId.of(ZONE)).toLocalDate()
        return maxOf(1L, ChronoUnit.DAYS.between(START, today) + 1L).toInt()
    }

    /** The same small shuffle the front page uses, so the same day deals the same Noun. */
    private class Dice(private var state: Int) {
        fun roll(): Long {
            state += 0x6d2b79f5
            var t = state
            t = (t xor (t ushr 15)) * (t or 1)
            t = t xor (t + (t xor (t ushr 7)) * (t or 61))
            return (t xor (t ushr 14)).toLong() and 0xffffffffL
        }

        fun pick(pool: List<NounParts.Part>): NounParts.Part = pool[((roll() * pool.size) ushr 32).toInt()]
    }

    /**
     * The Noun for an office day. It's always the whole Noun: body, then what it's wearing, then the head, then the noggles.
     * Days one to ten were drawn by hand and can't be printed this way, so they're null.
     */
    fun at(day: Int): Noun? {
        if (day <= NounParts.heads.size) return null
        val dice = Dice((day.toLong() * 2654435761L).toInt())
        val body = dice.pick(NounParts.bodies)
        val wearing = dice.pick(NounParts.accessories)
        val noggles = dice.pick(NounParts.glasses)
        val head = NounParts.heads[(day - 1) % NounParts.heads.size]

        val grid = Array(SIZE) { CharArray(SIZE) { '.' } }
        for (part in listOf(body, wearing, head, noggles)) {
            part.rows.forEachIndexed { r, row ->
                row.forEachIndexed { c, letter -> if (letter != '.') grid[part.top + r][part.left + c] = letter }
            }
        }
        val says = listOf(head.label, noggles.label, wearing.label).filter { it.isNotEmpty() }.joinToString(", ")
        return Noun(day, says, grid.map { String(it) })
    }
}
