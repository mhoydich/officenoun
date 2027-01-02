package xyz.officenoun.ping

import android.graphics.Typeface
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsFocusedAsState
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.selection.toggleable
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.text.BasicText
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.PathEffect
import androidx.compose.ui.graphics.RectangleShape
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.layout.Layout
import androidx.compose.ui.layout.onSizeChanged
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalFocusManager
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardCapitalization
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.constrainHeight
import androidx.compose.ui.unit.constrainWidth
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlin.math.max

/** The inks. Cream paper, black type, and pink, teal and cyan for the printing. The same values as the web page. */
object Ink {
    val paper = Color(0xFFF1E9D8)
    val card = Color(0xFFFBF6EA)
    val black = Color(0xFF25242A)
    val pink = Color(0xFFE8246F)
    val teal = Color(0xFF1F7A78)
    val cyan = Color(0xFF1596D6)
    val soft = Color(0xFF5B5548)
    val rule = Color(0xFFCFC5AE)
}

/** The lettering is the phone's own. Sizes are in sp, so they grow with the size people have chosen in Settings. */
object Face {
    val plate = TextStyle(color = Ink.black, fontSize = 11.sp, fontWeight = FontWeight.Bold, letterSpacing = 1.5.sp)
    val title = TextStyle(color = Ink.black, fontSize = 28.sp, lineHeight = 34.sp, fontWeight = FontWeight.Bold)
    val body = TextStyle(color = Ink.black, fontSize = 17.sp, lineHeight = 24.sp, fontWeight = FontWeight.Medium)
    val strong = TextStyle(color = Ink.black, fontSize = 17.sp, lineHeight = 24.sp, fontWeight = FontWeight.Bold)
    val small = TextStyle(color = Ink.black, fontSize = 15.sp, lineHeight = 21.sp, fontWeight = FontWeight.Medium)
    val soft = TextStyle(color = Ink.soft, fontSize = 15.sp, lineHeight = 21.sp, fontWeight = FontWeight.Medium)
    val field = TextStyle(color = Ink.black, fontSize = 20.sp, fontWeight = FontWeight.Bold)
    val code = TextStyle(color = Ink.black, fontSize = 20.sp, lineHeight = 28.sp, fontWeight = FontWeight.Bold, fontFamily = FontFamily.Monospace)

    /** The time on a ticket: narrow and heavy, with figures that all take the same room. */
    val time = TextStyle(
        color = Ink.black,
        fontSize = 40.sp,
        fontWeight = FontWeight.Bold,
        fontFamily = FontFamily(Typeface.create("sans-serif-condensed", Typeface.BOLD)),
        fontFeatureSettings = "tnum",
    )
}

/** A button with a black rule round it and square corners, like a box on a form. */
@Composable
fun BoxButton(text: String, modifier: Modifier = Modifier, filled: Boolean = false, onClick: () -> Unit) {
    val source = remember { MutableInteractionSource() }
    val pressed by source.collectIsPressedAsState()
    val focused by source.collectIsFocusedAsState()
    val ground = when {
        filled -> if (pressed) Ink.soft else Ink.black
        pressed -> Ink.rule
        else -> Color.Transparent
    }
    Box(
        modifier
            .fillMaxWidth()
            .heightIn(min = if (filled) 58.dp else 52.dp)
            .background(ground)
            .border(if (focused) 4.dp else 2.dp, if (focused) Ink.cyan else Ink.black)
            .clickable(interactionSource = source, indication = null, role = Role.Button, onClick = onClick)
            .padding(horizontal = 12.dp, vertical = 6.dp),
        contentAlignment = Alignment.Center,
    ) {
        BasicText(text, style = Face.strong.copy(color = if (filled) Ink.paper else Ink.black, textAlign = TextAlign.Center))
    }
}

/**
 * A plain underlined button for small things, like taking a ping off the list.
 * Where the same words are on the screen more than once, [says] is what a screen reader is given in their place,
 * so "Take it off" says which one.
 */
@Composable
fun PlainButton(text: String, modifier: Modifier = Modifier, says: String? = null, onClick: () -> Unit) {
    val source = remember { MutableInteractionSource() }
    val pressed by source.collectIsPressedAsState()
    val focused by source.collectIsFocusedAsState()
    Box(
        modifier
            .heightIn(min = 48.dp)
            .background(if (focused) Ink.rule else Color.Transparent)
            .clickable(interactionSource = source, indication = null, role = Role.Button, onClick = onClick)
            .then(if (says != null) Modifier.clearAndSetSemantics { contentDescription = says } else Modifier),
        contentAlignment = Alignment.CenterStart,
    ) {
        BasicText(text, style = Face.small.copy(color = if (pressed) Ink.teal else Ink.black, textDecoration = TextDecoration.Underline))
    }
}

/** The first [limit] characters, counted the way the rules count them. */
private fun cut(text: String, limit: Int): String {
    if (text.codePointCount(0, text.length) <= limit) return text
    return text.substring(0, text.offsetByCodePoints(0, limit))
}

/** A label over a box to type in. It stops at [limit] characters. */
@Composable
fun Field(
    label: String,
    value: String,
    limit: Int,
    modifier: Modifier = Modifier,
    hint: String = "",
    capitals: Boolean = false,
    onChange: (String) -> Unit,
) {
    val focus = LocalFocusManager.current
    Column(modifier, verticalArrangement = Arrangement.spacedBy(4.dp)) {
        // The words over the box are for the eye. The box carries the same words for TalkBack, so they're read once.
        BasicText(label, Modifier.clearAndSetSemantics { }, style = Face.strong)
        BasicTextField(
            value = value,
            onValueChange = { typed -> onChange(cut(typed.replace("\n", " "), limit)) },
            modifier = Modifier
                .fillMaxWidth()
                .semantics { contentDescription = label },
            textStyle = Face.field,
            singleLine = true,
            cursorBrush = SolidColor(Ink.pink),
            keyboardOptions = KeyboardOptions(
                capitalization = if (capitals) KeyboardCapitalization.Characters else KeyboardCapitalization.None,
                autoCorrectEnabled = !capitals,
                imeAction = ImeAction.Done,
            ),
            keyboardActions = KeyboardActions(onDone = { focus.clearFocus() }),
            decorationBox = { inner ->
                Box(
                    Modifier
                        .fillMaxWidth()
                        .heightIn(min = 52.dp)
                        .background(Ink.card)
                        .border(2.dp, Ink.black)
                        .padding(horizontal = 14.dp, vertical = 10.dp),
                    contentAlignment = Alignment.CenterStart,
                ) {
                    if (value.isEmpty() && hint.isNotEmpty()) {
                        BasicText(hint, Modifier.clearAndSetSemantics { }, style = Face.field.copy(color = Ink.soft.copy(alpha = 0.7f)))
                    }
                    inner()
                }
            },
        )
    }
}

/** One plate of the app: a black rule, a short cyan bar, a heading, and what's under it. */
@Composable
fun Plate(title: String, content: @Composable ColumnScope.() -> Unit) {
    Box(Modifier.fillMaxSize().verticalScroll(rememberScrollState()), contentAlignment = Alignment.TopCenter) {
        Column(
            Modifier
                .widthIn(max = 560.dp)
                .fillMaxWidth()
                .padding(start = 16.dp, end = 16.dp, top = 8.dp, bottom = 28.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp),
        ) {
            Column {
                Box(Modifier.fillMaxWidth().height(2.dp).background(Ink.black))
                Box(Modifier.width(64.dp).height(8.dp).background(Ink.cyan))
            }
            BasicText(title, Modifier.semantics { heading() }, style = Face.title)
            content()
        }
    }
}

/** A thin line across, between one part of a plate and the next. */
@Composable
fun Rule() {
    Box(Modifier.fillMaxWidth().height(1.dp).background(Ink.rule))
}

/** On or off, drawn as a box with a square that slides. The words beside it are its name. */
@Composable
fun Switch(label: String, on: Boolean, onChange: (Boolean) -> Unit) {
    val source = remember { MutableInteractionSource() }
    val focused by source.collectIsFocusedAsState()
    Row(
        Modifier
            .fillMaxWidth()
            .heightIn(min = 48.dp)
            .background(if (focused) Ink.rule else Color.Transparent)
            .toggleable(value = on, interactionSource = source, indication = null, role = Role.Switch, onValueChange = onChange),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        BasicText(label, Modifier.weight(1f), style = Face.body)
        Box(
            Modifier
                .size(width = 56.dp, height = 32.dp)
                .background(if (on) Ink.teal else Ink.card)
                .border(2.dp, Ink.black)
                .padding(6.dp),
            contentAlignment = if (on) Alignment.CenterEnd else Alignment.CenterStart,
        ) {
            Box(Modifier.size(20.dp).background(if (on) Ink.paper else Ink.black))
        }
    }
}

/** Lays things out left to right and starts a new line when the row is full, the way words do. */
@Composable
fun Flow(modifier: Modifier = Modifier, gap: Dp = 8.dp, line: Dp = 8.dp, content: @Composable () -> Unit) {
    Layout(content = content, modifier = modifier) { measurables, constraints ->
        val loose = constraints.copy(minWidth = 0, minHeight = 0)
        val placeables = measurables.map { it.measure(loose) }
        val gapPx = gap.roundToPx()
        val linePx = line.roundToPx()
        val across = if (constraints.hasBoundedWidth) constraints.maxWidth else Int.MAX_VALUE
        val spots = ArrayList<IntOffset>(placeables.size)
        var x = 0
        var y = 0
        var tall = 0
        var wide = 0
        for (placeable in placeables) {
            if (x > 0 && x + placeable.width > across) {
                x = 0
                y += tall + linePx
                tall = 0
            }
            spots.add(IntOffset(x, y))
            x += placeable.width + gapPx
            tall = max(tall, placeable.height)
            wide = max(wide, x - gapPx)
        }
        layout(constraints.constrainWidth(wide), constraints.constrainHeight(y + tall)) {
            placeables.forEachIndexed { i, placeable -> placeable.placeRelative(spots[i]) }
        }
    }
}

/**
 * The lamp's tape: every mark it is sending. What's gone is black, the one sounding is pink, and the rest wait.
 * It's for the eye. The same word is under it as text, for TalkBack.
 */
@Composable
fun Tape(letters: List<TapeLetter>, at: Int, running: Boolean) {
    Flow(
        Modifier
            .fillMaxWidth()
            .background(Ink.card)
            .border(2.dp, Ink.black)
            .padding(horizontal = 14.dp, vertical = 16.dp)
            .clearAndSetSemantics { },
        gap = 12.dp,
        line = 12.dp,
    ) {
        for (letter in letters) {
            Row(
                Modifier.padding(start = if (letter.newWord) 14.dp else 0.dp),
                horizontalArrangement = Arrangement.spacedBy(6.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                for (mark in letter.marks) {
                    val ink = if (running && mark.id == at) Ink.pink else if (mark.id <= at) Ink.black else Ink.rule
                    Box(
                        Modifier
                            .size(width = if (mark.long) 30.dp else 10.dp, height = 10.dp)
                            .background(ink, if (mark.long) RectangleShape else CircleShape),
                    )
                }
            }
        }
    }
}

/** A ping asked for later, as a ticket: the time, large, a tear line, then the words and what can be done with it. */
@Composable
fun Ticket(item: Later, calendar: () -> Unit, off: () -> Unit) {
    val context = LocalContext.current
    // "3:50" and "PM", or "15:50" and nothing, whichever way round the phone writes the time.
    val pieces = Desk.clock(context, item.at).map { if (it.isWhitespace()) ' ' else it }.joinToString("").split(" ").filter { it.isNotEmpty() }
    val big = pieces.firstOrNull { piece -> piece.any { it.isDigit() } } ?: pieces.joinToString(" ")
    val little = pieces.filter { it != big }.joinToString(" ")
    // What a screen reader says for the ticket, and after the name of each of its two buttons.
    val spoken = if (item.say.isEmpty()) Desk.whenText(context, item.at) else "${Desk.whenText(context, item.at)}, ${item.say}"
    var tear by remember { mutableIntStateOf(0) }

    Row(
        Modifier
            .fillMaxWidth()
            .background(Ink.card)
            .border(2.dp, Ink.black)
            .drawBehind {
                // The tear line runs the whole way down, wherever the time's side ends.
                val x = tear.toFloat()
                drawLine(
                    Ink.black,
                    Offset(x, 0f),
                    Offset(x, size.height),
                    strokeWidth = 2.dp.toPx(),
                    pathEffect = PathEffect.dashPathEffect(floatArrayOf(5.dp.toPx(), 4.dp.toPx())),
                )
            },
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Column(
            Modifier
                .onSizeChanged { tear = it.width }
                .widthIn(min = 84.dp)
                .padding(horizontal = 12.dp, vertical = 10.dp)
                .clearAndSetSemantics { },
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            BasicText(big, style = Face.time, maxLines = 1, overflow = TextOverflow.Clip)
            if (little.isNotEmpty()) BasicText(little.uppercase(), style = Face.plate)
        }
        Column(Modifier.weight(1f).padding(start = 12.dp, end = 12.dp, top = 8.dp)) {
            if (!Desk.isToday(item.at)) {
                BasicText("TOMORROW", Modifier.clearAndSetSemantics { }, style = Face.plate.copy(color = Ink.soft))
            }
            BasicText(
                if (item.say.isEmpty()) "a ping" else item.say,
                Modifier.semantics { contentDescription = spoken },
                style = Face.strong,
            )
            Flow(gap = 18.dp, line = 0.dp) {
                PlainButton("Put it in my calendar", says = "Put it in my calendar, $spoken", onClick = calendar)
                PlainButton("Take it off", says = "Take it off, $spoken", onClick = off)
            }
        }
    }
}
