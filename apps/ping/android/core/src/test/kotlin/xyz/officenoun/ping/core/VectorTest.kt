package xyz.officenoun.ping.core

import java.io.File
import java.time.LocalDate
import java.time.ZoneId
import java.time.ZonedDateTime
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

/** Holds the Android app to public/ping/vectors.json, the same worked examples the web page and the iPhone app answer. */
@Suppress("UNCHECKED_CAST")
class VectorTest {
    private val all: Map<String, Any?> by lazy {
        val named = System.getProperty("ping.vectors")?.let { File(it) }
        var here: File? = File("").absoluteFile
        var found: File? = named?.takeIf { it.isFile }
        while (found == null && here != null) {
            val tried = File(here, "public/ping/vectors.json")
            if (tried.isFile) found = tried
            here = here.parentFile
        }
        MiniJson.read(checkNotNull(found) { "public/ping/vectors.json wasn't found" }.readText(Charsets.UTF_8)) as Map<String, Any?>
    }

    private fun rows(key: String): List<Map<String, Any?>> {
        val found = all[key] as List<Map<String, Any?>>
        assertTrue("$key has ${found.size} examples", found.size >= 6)
        return found
    }

    private fun Any?.int(): Int = (this as Long).toInt()

    private val losAngeles = ZoneId.of("America/Los_Angeles")

    private fun wall(parts: List<Any?>): ZonedDateTime {
        val n = parts.map { it.int() }
        return ZonedDateTime.of(n[0], n[1], n[2], n.getOrElse(3) { 0 }, n.getOrElse(4) { 0 }, n.getOrElse(5) { 0 }, 0, losAngeles)
    }

    @Test
    fun theNumbersEverybodySharesAreTheSame() {
        assertEquals(all["version"], Ping.VERSION)
        assertEquals(all["home"], Ping.HOME)
        val limits = all["limits"] as Map<String, Any?>
        assertEquals(limits["from"].int(), Ping.MAX_FROM)
        assertEquals(limits["say"].int(), Ping.MAX_SAY)
        assertEquals(limits["lamp"].int(), Ping.MAX_LAMP)
        assertEquals(limits["unitMs"].int(), Ping.UNIT_MS)
        assertEquals(all["lines"], Ping.LINES)
        val later = all["later"] as List<Map<String, Any?>>
        assertEquals(later.size, Ping.LATER.size)
        later.zip(Ping.LATER).forEach { (theirs, ours) ->
            assertEquals(theirs["key"], ours.key)
            assertEquals(theirs["label"], ours.label)
            assertEquals(theirs["minutes"].int(), ours.minutes)
        }
        assertTrue("slower than three flashes a second", 1000.0 / (2.0 * Ping.UNIT_MS) < 3)
    }

    @Test
    fun whatPeopleTypeIsTidiedTheSameWay() {
        for (row in rows("clean")) {
            val text = row["in"] as String
            val max = row["max"].int()
            assertEquals("clean($text, $max)", row["out"], Ping.clean(text, max))
        }
    }

    @Test
    fun theLampSendsTheSameMorse() {
        for (row in rows("lamp")) {
            val text = row["in"] as String
            assertEquals(text, row["text"], Ping.lampText(text))
            val run = (row["run"] as List<List<Any?>>).map { Ping.Mark(it[0].int() == 1, it[1].int()) }
            assertEquals(text, run, Ping.morse(text))
            assertEquals(text, row["units"].int(), Ping.units(Ping.morse(text)))
            assertEquals(text, row["dots"], Ping.dots(text))
        }
    }

    @Test
    fun aPingGoesIntoALinkTheSameWay() {
        for (row in rows("pack")) {
            val from = row["from"] as String
            val say = row["say"] as String
            assertEquals("$from, $say", row["packed"], Ping.pack(from, say))
            assertEquals(row["link"], Ping.link(from, say))
            val back = Ping.Arrived(Ping.clean(from, Ping.MAX_FROM), Ping.clean(say, Ping.MAX_SAY))
            assertEquals(back, Ping.unpack("#p=" + Ping.pack(from, say)))
            assertEquals("found in the middle of a message", back, Ping.find("look at this ${Ping.link(from, say)}\nand ring me"))
        }
        assertNull(Ping.find("no ping in here https://officenoun.xyz/ping/"))
        assertNull(Ping.find(null))
    }

    @Test
    fun aLinkComesOutTheSameOrNotAtAll() {
        for (row in rows("unpack")) {
            val hash = row["in"] as String
            val out = row["out"] as Map<String, Any?>?
            if (out == null) {
                assertNull(hash, Ping.unpack(hash))
            } else {
                assertEquals(hash, Ping.Arrived(out["from"] as String, out["say"] as String), Ping.unpack(hash))
            }
        }
    }

    @Test
    fun laterMeansWhatItSaysOnTheButton() {
        for (row in rows("due")) {
            val key = row["key"] as String
            val due = Ping.due(key, wall(row["now"] as List<Any?>))
            val out = row["out"] as List<Any?>?
            if (out == null) assertNull(key, due) else assertEquals("$key from ${row["now"]}", wall(out), due)
        }
    }

    @Test
    fun theCalendarFileIsTheSameToTheByte() {
        for (row in rows("ics")) {
            val say = row["say"] as String
            assertEquals(say, row["out"], Ping.ics(row["atMs"] as Long, say, row["nowMs"] as Long))
        }
        for (row in rows("fold")) {
            val line = row["in"] as String
            assertEquals(line, row["out"], Ping.fold(line))
            for (part in Ping.fold(line)) assertTrue(part, part.toByteArray(Charsets.UTF_8).size <= 75)
        }
    }

    @Test
    fun theDeskSaysTheSameThingAndStartsAgainEachMorning() {
        for (row in rows("line")) {
            val n = row["n"].int()
            assertEquals("$n", row["out"], Ping.line(n))
        }
        for (row in rows("bump")) {
            val now = (row["now"] as List<Any?>).map { it.int() }
            val given = (row["tally"] as Map<String, Any?>?)?.let { Ping.Tally(it["day"].int(), it["n"].int()) }
            val out = row["out"] as Map<String, Any?>
            assertEquals(Ping.Tally(out["day"].int(), out["n"].int()), Ping.bump(given, LocalDate.of(now[0], now[1], now[2])))
        }
    }

    @Test
    fun theOfficeKeepsTheSameDayAndPrintsTheNounInTheSameInks() {
        val desk = all["desk"] as Map<String, Any?>
        val office = desk["office"] as Map<String, Any?>
        assertEquals(office["start"], DeskNoun.START_TEXT)
        assertEquals(office["start"], DeskNoun.START.toString())
        assertEquals(office["zone"], DeskNoun.ZONE)
        val at = desk["at"] as Map<String, Any?>
        assertEquals(listOf(at["x"].int(), at["y"].int(), at["cell"].int(), at["line"].int()), listOf(DeskNoun.X, DeskNoun.Y, DeskNoun.CELL, DeskNoun.LINE))
        assertEquals(desk["pale"], DeskNoun.PALE.mapKeys { it.key.toString() })
        assertEquals(desk["inked"], DeskNoun.INKED.mapKeys { it.key.toString() })
        for (row in rows("officeDay")) {
            val ms = row["ms"] as Long
            assertEquals("the office's day at $ms", row["day"].int(), DeskNoun.officeDay(ms))
        }
    }

    @Test
    fun theSameDayDealsTheSameNoun() {
        var drawn = 0
        for (row in rows("noun")) {
            val day = row["day"].int()
            val out = row["out"] as Map<String, Any?>?
            val noun = DeskNoun.at(day)
            if (out == null) {
                assertNull("day $day was drawn by hand", noun)
                continue
            }
            drawn += 1
            assertEquals("day $day", day, noun!!.day)
            assertEquals("day $day", out["says"], noun.says)
            assertEquals("day $day", out["rows"], noun.rows)
            // It's the whole Noun, never a face or a pair of noggles alone.
            assertEquals(DeskNoun.SIZE, noun.rows.size)
            assertTrue("day $day has noggles", noun.rows.any { 'g' in it })
            assertTrue("day $day has a head", noun.rows.take(11).any { row -> row.any { it in '0'..'3' } })
            assertTrue("day $day has a body", noun.rows.last().any { it in '0'..'3' })
        }
        assertTrue("$drawn Nouns were checked", drawn >= 10)
        for (day in -3..10) assertNull(DeskNoun.at(day))
    }
}
