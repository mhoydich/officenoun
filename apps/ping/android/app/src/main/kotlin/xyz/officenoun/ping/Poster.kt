package xyz.officenoun.ping

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.BlendMode
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.CompositingStrategy
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.PathEffect
import androidx.compose.ui.graphics.PointMode
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.clipPath
import androidx.compose.ui.graphics.drawscope.scale
import androidx.compose.ui.graphics.drawscope.translate
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.semantics.clearAndSetSemantics
import kotlin.math.ceil
import kotlin.math.cos
import kotlin.math.roundToInt
import kotlin.math.sin
import kotlin.math.sqrt
import xyz.officenoun.ping.core.DeskNoun

/**
 * The poster: cream paper, a teal line screen in the middle and pink halftone rings going out from it.
 * Two inks, a little out of register, the way a cheap print comes back. Drawn on a sheet 1080 wide and 1350 tall,
 * with the same numbers as public/ping/draw.js.
 */
object Poster {
    const val WIDE = 1080f
    const val TALL = 1350f
    const val MID_X = 540f
    const val MID_Y = 640f
    const val CORE = 150f
    const val FAR = 510f
    const val PITCH = 15f
    private const val TILT = 0.26

    /** Where the three pink rings start and stop, and how heavy the dots are in each. */
    val bands: List<Triple<Float, Float, Float>> = listOf(Triple(214f, 268f, 1f), Triple(330f, 384f, 0.8f), Triple(446f, 500f, 0.6f))

    /** Every place a halftone dot can go, on a tilted grid round the middle, sorted from the middle out. */
    private val grid: List<Offset>
    private val reach: FloatArray

    init {
        val c = cos(TILT).toFloat()
        val s = sin(TILT).toFloat()
        val n = ceil(((FAR + 80f) / PITCH).toDouble()).toInt()
        val found = ArrayList<Pair<Float, Offset>>((2 * n + 1) * (2 * n + 1))
        for (i in -n..n) {
            for (j in -n..n) {
                val gx = i * PITCH
                val gy = j * PITCH
                val x = gx * c - gy * s
                val y = gx * s + gy * c
                found.add(sqrt(x * x + y * y) to Offset(MID_X + x, MID_Y + y))
            }
        }
        found.sortBy { it.first }
        grid = found.map { it.second }
        reach = FloatArray(found.size) { found[it].first }
    }

    /** How many places are nearer the middle than [far]. */
    private fun within(far: Float): Int {
        var low = 0
        var high = reach.size
        while (low < high) {
            val half = (low + high) ushr 1
            if (reach[half] < far) low = half + 1 else high = half
        }
        return low
    }

    /** The dots of one ring: the places between [near] and [far] from the middle. */
    fun dots(near: Float, far: Float): List<Offset> {
        val from = within(near)
        val to = within(far)
        return if (to > from) grid.subList(from, to) else emptyList()
    }

    /** The lines of the middle, leaning the way the print's do, before they're cut to a circle. */
    val lines: List<Pair<Offset, Offset>> = run {
        val c = cos(-0.6).toFloat()
        val s = sin(-0.6).toFloat()
        val out = ArrayList<Pair<Offset, Offset>>()
        val half = CORE + 10f
        var y = -half
        while (y <= half) {
            out.add(Offset(MID_X + (-half) * c - y * s, MID_Y + (-half) * s + y * c) to Offset(MID_X + half * c - y * s, MID_Y + half * s + y * c))
            y += 11f
        }
        out
    }

    val disc: Path = Path().apply { addOval(Rect(center = Offset(MID_X, MID_Y), radius = CORE)) }

    // --- letters drawn as one bent line each, on a box one wide and two tall ---

    private val glyphs: Map<Char, List<List<Offset>>> = run {
        val a = Offset(0f, 0f)
        val b = Offset(1f, 0f)
        val c = Offset(0f, 1f)
        val d = Offset(1f, 1f)
        val e = Offset(0f, 2f)
        val f = Offset(1f, 2f)
        val t = Offset(0.5f, 0f)
        mapOf(
            'P' to listOf(listOf(e, a, b, d, c)),
            'I' to listOf(listOf(a, e)),
            'N' to listOf(listOf(e, a, f, b)),
            'G' to listOf(listOf(b, a, e, f, d, Offset(0.5f, 1f))),
            '0' to listOf(listOf(t, b, f, e, a, t)),
            '1' to listOf(listOf(a, Offset(0.45f, 0f), Offset(0.45f, 2f))),
            '2' to listOf(listOf(a, b, d, c, e, f)),
            '3' to listOf(listOf(a, b, f, e), listOf(Offset(0.3f, 1f), d)),
            '4' to listOf(listOf(a, c, d), listOf(b, f)),
            '5' to listOf(listOf(b, a, c, d, f, e)),
            '6' to listOf(listOf(b, a, e, f, d, c)),
            '7' to listOf(listOf(a, b, f)),
            '8' to listOf(listOf(t, b, f, e, a, t), listOf(c, d)),
            '9' to listOf(listOf(d, c, a, b, f, e)),
        )
    }

    /** How wide each one is, as a share of the box. An I is only its own line. */
    private fun span(letter: Char, height: Float): Float =
        height * 0.5f * (if (letter == 'I') 0f else if (letter == '1') 0.45f else 1f)

    fun width(text: String, height: Float): Float {
        var total = 0f
        for (letter in text) total += span(letter, height) + height * 0.3f
        return total - height * 0.3f
    }

    /** The lines of a word, to be drawn with [pen]. */
    fun word(text: String, x: Float, y: Float, height: Float): Path {
        val box = height * 0.5f
        val path = Path()
        var left = x
        for (letter in text) {
            for (line in glyphs[letter].orEmpty()) {
                line.forEachIndexed { i, point ->
                    val px = left + point.x * box
                    val py = y + point.y * height * 0.5f
                    if (i == 0) path.moveTo(px, py) else path.lineTo(px, py)
                }
            }
            left += span(letter, height) + height * 0.3f
        }
        return path
    }

    /** The pen for a word that tall: square ends, and every bend rounded. */
    fun pen(height: Float): Stroke =
        Stroke(width = height * 0.13f, cap = StrokeCap.Butt, join = StrokeJoin.Round, pathEffect = PathEffect.cornerPathEffect(height * 0.1f))

    val wordmark: Path = word("PING", 96f, 84f, 92f)

    /** The four places for a register mark. */
    val corners: List<Offset> = listOf(Offset(46f, 46f), Offset(WIDE - 46f, 46f), Offset(46f, TALL - 46f), Offset(WIDE - 46f, TALL - 46f))
}

/** A small repeatable shuffle, so the paper has the same grain every time. */
private class Dice(private var state: UInt) {
    fun roll(): Float {
        state = state * 1_664_525u + 1_013_904_223u
        return (state.toDouble() / 4_294_967_296.0).toFloat()
    }
}

/** The middle: the lamp's pink when it's lit, the teal lines over it, and the cyan ring a little out of register. */
private fun DrawScope.middle(lit: Boolean, heavy: Boolean) {
    clipPath(Poster.disc) {
        if (lit) drawCircle(Ink.pink, radius = Poster.CORE, center = Offset(Poster.MID_X, Poster.MID_Y), blendMode = BlendMode.Multiply)
        for ((from, to) in Poster.lines) {
            drawLine(Ink.teal, from, to, strokeWidth = if (heavy) 7.5f else 5f, blendMode = BlendMode.Multiply)
        }
    }
    drawCircle(
        Ink.cyan,
        radius = Poster.CORE + 2f,
        center = Offset(Poster.MID_X + 7f, Poster.MID_Y - 5f),
        style = Stroke(width = 3f),
        blendMode = BlendMode.Multiply,
    )
}

private fun inks(named: Map<Char, String>): Map<Char, Color> = named.mapValues { Color(0xFF000000 or it.value.removePrefix("#").toLong(16)) }

/** The Noun at the desk is printed pale until a ping goes out. Then it's in black, with its noggles in the rings' pink. */
private val pale = inks(DeskNoun.PALE)
private val inked = inks(DeskNoun.INKED)

/**
 * The whole Noun, one square for each letter, at the foot of the sheet. Squares that touch along a row go down as one.
 * It's pixel art, so every edge is moved to the nearest whole pixel of the screen instead of being smoothed.
 * [unit] is how many pixels one unit of the sheet is.
 */
private fun DrawScope.nounAtDesk(rows: List<String>, colours: Map<Char, Color>, alpha: Float, unit: Float) {
    fun across(cell: Int): Float = ((DeskNoun.X + cell * DeskNoun.CELL) * unit).roundToInt().toFloat()
    fun down(cell: Int): Float = ((DeskNoun.Y + cell * DeskNoun.CELL) * unit).roundToInt().toFloat()
    rows.forEachIndexed { r, row ->
        var c = 0
        while (c < row.length) {
            var end = c + 1
            while (end < row.length && row[end] == row[c]) end++
            val colour = colours[row[c]]
            if (colour != null) {
                drawRect(colour, topLeft = Offset(across(c), down(r)), size = Size(across(end) - across(c), down(r + 1) - down(r)), alpha = alpha)
            }
            c = end
        }
    }
}

/** Everything that doesn't move. It's drawn once and kept as a picture, so a ring going out doesn't redraw it. */
@Composable
fun PosterPaper(modifier: Modifier = Modifier) {
    Canvas(
        modifier
            .graphicsLayer { compositingStrategy = CompositingStrategy.Offscreen }
            .clearAndSetSemantics { },
    ) {
        scale(size.width / Poster.WIDE, pivot = Offset.Zero) {
            drawRect(Ink.paper, topLeft = Offset.Zero, size = Size(Poster.WIDE, Poster.TALL))

            val dice = Dice(2027u)
            val speck = Color(red = 60, green = 40, blue = 10, alpha = 13)
            val fleck = Color(red = 255, green = 255, blue = 255, alpha = 56)
            repeat(1600) {
                val dark = dice.roll() < 0.5f
                val x = dice.roll() * Poster.WIDE
                val y = dice.roll() * Poster.TALL
                val w = 1f + dice.roll() * 2.4f
                val h = 1f + dice.roll() * 1.4f
                drawRect(if (dark) speck else fleck, topLeft = Offset(x, y), size = Size(w, h))
            }

            // The three pink rings, printed a little off from the middle.
            translate(left = -5f, top = 4f) {
                for ((near, far, weight) in Poster.bands) {
                    drawPoints(
                        Poster.dots(near, far),
                        PointMode.Points,
                        Ink.pink,
                        strokeWidth = Poster.PITCH * 0.44f * weight * 2f,
                        cap = StrokeCap.Round,
                        blendMode = BlendMode.Multiply,
                    )
                }
            }

            for (corner in Poster.corners) {
                drawCircle(Ink.black, radius = 11f, center = corner, style = Stroke(width = 2f))
                drawLine(Ink.black, Offset(corner.x - 20f, corner.y), Offset(corner.x + 20f, corner.y), strokeWidth = 2f)
                drawLine(Ink.black, Offset(corner.x, corner.y - 20f), Offset(corner.x, corner.y + 20f), strokeWidth = 2f)
            }
            drawPath(Poster.wordmark, Ink.black, style = Poster.pen(92f))
            drawRect(Ink.black, topLeft = Offset(96f, 1204f), size = Size(Poster.WIDE - 192f, 2f))
            drawRect(Ink.cyan, topLeft = Offset(96f, 1218f), size = Size(190f, 12f))
            listOf(Ink.pink, Ink.teal, Ink.cyan, Ink.black).forEachIndexed { i, ink ->
                drawRect(ink, topLeft = Offset(Poster.WIDE - 96f - 26f - i * 34f, 1218f), size = Size(26f, 26f))
            }
        }
    }
}

/**
 * What changes: the travelling ring, the middle, today's count, and the Noun at the desk, which is inked as far
 * as [wet] says, from 0 to 1. They're read while drawing, so a change redraws this and nothing else.
 */
@Composable
fun PosterInk(pulse: () -> Float, lit: () -> Boolean, count: () -> Int, noun: () -> List<String>?, wet: () -> Float, modifier: Modifier = Modifier) {
    Canvas(modifier.clearAndSetSemantics { }) {
        val out = pulse()
        val moving = out >= 0f && out < 1f
        scale(size.width / Poster.WIDE, pivot = Offset.Zero) {
            val dot = Poster.PITCH * 0.5f * (1f - out)
            if (moving && dot > 0.2f) {
                val at = Poster.CORE + 30f + out * (Poster.FAR - Poster.CORE)
                translate(left = 4f, top = -3f) {
                    drawPoints(
                        Poster.dots(at - 30f, at + 30f),
                        PointMode.Points,
                        Ink.pink,
                        strokeWidth = dot * 2f,
                        cap = StrokeCap.Round,
                        blendMode = BlendMode.Multiply,
                    )
                }
            }

            middle(lit(), heavy = moving && out < 0.35f)

            val n = count()
            if (n > 0) {
                val digits = minOf(n, 999).toString()
                val across = Poster.width(digits, 58f)
                drawPath(Poster.word(digits, Poster.WIDE - 96f - across, 101f, 58f), Ink.pink, style = Poster.pen(58f))
            }
        }

        val rows = noun()
        if (rows != null) {
            val ink = wet().coerceIn(0f, 1f)
            val unit = size.width / Poster.WIDE
            if (ink < 1f) nounAtDesk(rows, pale, 1f, unit)
            if (ink > 0f) nounAtDesk(rows, inked, ink, unit)
        }
    }
}

/** The middle by itself, for the lamp. */
@Composable
fun LampDisc(lit: () -> Boolean, modifier: Modifier = Modifier) {
    Canvas(modifier.aspectRatio(1f).clearAndSetSemantics { }) {
        val on = lit()
        scale(size.width / (Poster.CORE * 2f + 40f), pivot = Offset.Zero) {
            translate(left = -(Poster.MID_X - Poster.CORE - 20f), top = -(Poster.MID_Y - Poster.CORE - 20f)) {
                middle(on, heavy = on)
            }
        }
    }
}
