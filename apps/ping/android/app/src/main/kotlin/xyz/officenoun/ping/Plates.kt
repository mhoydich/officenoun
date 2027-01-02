package xyz.officenoun.ping

import android.Manifest
import android.content.ActivityNotFoundException
import android.content.ClipboardManager
import android.content.Context
import android.content.Intent
import android.os.Build
import android.provider.CalendarContract
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.pager.HorizontalPager
import androidx.compose.foundation.pager.rememberPagerState
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.selection.selectableGroup
import androidx.compose.foundation.text.BasicText
import androidx.compose.foundation.text.selection.SelectionContainer
import androidx.compose.foundation.verticalScroll
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.runtime.snapshotFlow
import androidx.compose.runtime.withFrameMillis
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalFocusManager
import androidx.compose.ui.platform.LocalSoftwareKeyboardController
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.onClick
import androidx.compose.ui.semantics.onLongClick
import androidx.compose.ui.semantics.role
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.IntSize
import androidx.compose.ui.unit.dp
import androidx.core.net.toUri
import kotlin.math.floor
import kotlin.math.min
import xyz.officenoun.ping.core.DeskNoun
import xyz.officenoun.ping.core.Ping

// --- the whole app: four plates, and the four inks along the bottom to get between them ---

private val NAMES = listOf("Ping", "Later", "Lamp", "Send")
private val INKS = listOf(Ink.black, Ink.cyan, Ink.teal, Ink.pink)

@Composable
fun Root(desk: Desk) {
    val flooded = desk.lit && desk.wholeScreen && !desk.calm
    val pager = rememberPagerState(initialPage = desk.plate) { NAMES.size }

    // A chip, a link arriving or a ping ringing changes the plate, and the pages follow. The lamp goes dark when its plate
    // is left, and the keyboard is put away with whatever box it was for.
    val focus = LocalFocusManager.current
    val keyboard = LocalSoftwareKeyboardController.current
    LaunchedEffect(desk.plate) {
        focus.clearFocus(force = true)
        keyboard?.hide()
        if (desk.plate != 2) desk.dark()
        if (pager.currentPage != desk.plate) pager.animateScrollToPage(desk.plate)
    }
    // A swipe changes the page, and the plate follows once it has come to rest.
    LaunchedEffect(pager) {
        snapshotFlow { pager.settledPage }.collect { page -> if (desk.plate != page) desk.plate = page }
    }

    Box(Modifier.fillMaxSize().background(if (flooded) Ink.pink else Ink.paper)) {
        Column(Modifier.fillMaxSize().safeDrawingPadding()) {
            Capped { Header(desk.plate) }
            HorizontalPager(state = pager, modifier = Modifier.weight(1f).fillMaxWidth(), verticalAlignment = Alignment.Top) { page ->
                when (page) {
                    0 -> SignalPlate(desk)
                    1 -> LaterPlate(desk)
                    2 -> LampPlate(desk)
                    else -> SendPlate(desk)
                }
            }
            Capped { Chips(desk) }
        }
    }
}

/** The corner labels and the four names stop growing at a point, the way a tab bar's do. Everything between them keeps growing. */
@Composable
private fun Capped(content: @Composable () -> Unit) {
    val density = LocalDensity.current
    CompositionLocalProvider(LocalDensity provides Density(density.density, min(density.fontScale, 1.3f))) {
        content()
    }
}

/** A corner label on a print. It's for the eye and not read out. */
@Composable
private fun Header(plate: Int) {
    val style = Face.plate.copy(color = Ink.soft, letterSpacing = Face.plate.letterSpacing * 2)
    Row(
        Modifier
            .fillMaxWidth()
            .padding(start = 16.dp, end = 16.dp, top = 6.dp, bottom = 4.dp)
            .clearAndSetSemantics { },
        horizontalArrangement = Arrangement.SpaceBetween,
    ) {
        BasicText("OFFICE NOUN", style = style, maxLines = 1)
        BasicText("PLATE 0${plate + 1}", style = style, maxLines = 1)
    }
}

@Composable
private fun Chips(desk: Desk) {
    Column {
        Rule()
        Row(Modifier.fillMaxWidth().padding(start = 8.dp, end = 8.dp, top = 6.dp).selectableGroup()) {
            NAMES.forEachIndexed { i, name ->
                val chosen = desk.plate == i
                Column(
                    Modifier
                        .weight(1f)
                        .heightIn(min = 58.dp)
                        .selectable(
                            selected = chosen,
                            interactionSource = remember { MutableInteractionSource() },
                            indication = null,
                            role = Role.Tab,
                            onClick = { desk.plate = i },
                        )
                        .semantics { contentDescription = name },
                    horizontalAlignment = Alignment.CenterHorizontally,
                    verticalArrangement = Arrangement.spacedBy(5.dp, Alignment.CenterVertically),
                ) {
                    Box(Modifier.size(26.dp).background(INKS[i]))
                    BasicText(name.uppercase(), Modifier.clearAndSetSemantics { }, style = Face.plate, maxLines = 1)
                    Box(Modifier.width(26.dp).height(3.dp).background(if (chosen) Ink.black else Color.Transparent))
                }
            }
        }
    }
}

// --- plate 01, the poster ---

/** Press the circle and a ring goes out, it sounds, and the desk says a line. Hold it for a long one. */
@Composable
fun SignalPlate(desk: Desk) {
    Box(Modifier.fillMaxSize().verticalScroll(rememberScrollState()), contentAlignment = Alignment.TopCenter) {
        Column(
            Modifier.widthIn(max = 560.dp).fillMaxWidth().padding(bottom = 16.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp),
        ) {
            desk.arrived?.let { got -> ArrivedCard(desk, got) }
            PosterSheet(desk)
            BasicText("Press the circle. Hold it for a long one.", Modifier.padding(horizontal = 16.dp), style = Face.soft)
        }
    }
}

/** Whether a touch landed on the circle, and not in a corner of the square round it. */
private fun onCircle(at: Offset, size: IntSize): Boolean {
    val half = size.width / 2f
    val dx = at.x - half
    val dy = at.y - size.height / 2f
    return dx * dx + dy * dy <= half * half
}

@Composable
private fun PosterSheet(desk: Desk) {
    // How far out the ring is, from 0 to 1, or -1 when nothing's moving.
    val out = remember { mutableFloatStateOf(-1f) }
    // How far the Noun at the desk is inked, from 0 to 1. It's inked while a ring is out, and then it fades back.
    val wet = remember { mutableFloatStateOf(0f) }
    val pulse = desk.pulse
    val calm = desk.calm
    LaunchedEffect(pulse, calm) {
        if (pulse == null) {
            out.floatValue = -1f
            val from = wet.floatValue
            if (from > 0f && !calm) {
                val first = withFrameMillis { it }
                while (true) {
                    val gone = (withFrameMillis { it } - first) / Desk.FADE_MS.toFloat()
                    if (gone >= 1f) break
                    wet.floatValue = from * (1f - gone)
                }
            }
            wet.floatValue = 0f
            return@LaunchedEffect
        }
        wet.floatValue = 1f
        if (calm) {
            // With animations removed the ring is shown where it starts, and stays put until it's over.
            out.floatValue = 0.01f
            return@LaunchedEffect
        }
        val first = withFrameMillis { it }
        while (true) {
            val turns = (withFrameMillis { it } - first) / Desk.RING_MS.toFloat()
            if (turns >= pulse.times) break
            out.floatValue = turns - floor(turns)
        }
        out.floatValue = -1f
    }

    val n = desk.today
    val said = desk.said
    val noun = desk.noun
    BoxWithConstraints(Modifier.fillMaxWidth().aspectRatio(Poster.WIDE / Poster.TALL)) {
        // One unit of the poster's own sheet, which is 1080 across.
        val unit = maxWidth / Poster.WIDE

        PosterPaper(Modifier.fillMaxSize())
        PosterInk(
            pulse = { out.floatValue },
            lit = { desk.lit },
            count = { desk.today },
            noun = { desk.noun?.rows },
            wet = { wet.floatValue },
            modifier = Modifier.fillMaxSize(),
        )

        Box(
            Modifier
                .offset(x = unit * 30f, y = unit * 130f)
                .size(unit * 1020f)
                .semantics {
                    role = Role.Button
                    contentDescription = "Send a ping"
                    stateDescription = if (n == 0) "None yet today" else "$n today. $said"
                    onClick(label = "send a ping") {
                        desk.ping(long = false)
                        true
                    }
                    onLongClick(label = "send a long one") {
                        desk.ping(long = true)
                        true
                    }
                }
                .pointerInput(Unit) {
                    detectTapGestures(
                        onLongPress = { at -> if (onCircle(at, size)) desk.ping(long = true) },
                        onTap = { at -> if (onCircle(at, size)) desk.ping(long = false) },
                    )
                },
        )

        // The Noun at the desk is printed on the sheet, so this is only there to tell TalkBack who it is.
        if (noun != null) {
            Box(
                Modifier
                    .offset(x = unit * DeskNoun.X.toFloat(), y = unit * DeskNoun.Y.toFloat())
                    .size(unit * (DeskNoun.SIZE * DeskNoun.CELL).toFloat())
                    .semantics {
                        role = Role.Image
                        contentDescription = "Today's Office Noun: ${noun.says}"
                    },
            )
        }

        // The desk's line is part of the print, so it's sized with the sheet. TalkBack hears it from the button.
        // It starts beside the Noun when there is one, which leaves it a little less room.
        val left = if (noun != null) DeskNoun.LINE.toFloat() else 96f
        val room = Poster.WIDE - 96f - left
        val most = (32f * room / 888f).toInt()
        val fit = if (said.length > most) most.toFloat() / said.length else 1f
        val tall = with(LocalDensity.current) { (unit * 46f * fit).toSp() }
        Box(
            Modifier
                .offset(x = unit * left, y = unit * 1248f)
                .size(width = unit * room, height = unit * 80f)
                .clearAndSetSemantics { },
            contentAlignment = Alignment.CenterStart,
        ) {
            BasicText(
                said,
                style = TextStyle(color = Ink.black, fontSize = tall, fontWeight = FontWeight.Bold),
                maxLines = 1,
                softWrap = false,
                overflow = TextOverflow.Ellipsis,
            )
        }
    }
}

/** A ping somebody sent in a link. Anybody can type a name, and the card says so. */
@Composable
private fun ArrivedCard(desk: Desk, got: Ping.Arrived) {
    Column(
        Modifier
            .padding(start = 16.dp, end = 16.dp, top = 6.dp)
            .fillMaxWidth()
            .background(Ink.card)
            .border(2.dp, Ink.black)
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(8.dp),
    ) {
        BasicText(
            if (got.from.isEmpty()) "Somebody pinged you" else "A ping from ${got.from}",
            Modifier.semantics { heading() },
            style = Face.title,
        )
        BasicText(if (got.say.isEmpty()) "No words. Only the ping." else "They say: ${got.say}", style = Face.body)
        BoxButton("Hear it", filled = true) { desk.hear() }
        BasicText("Anybody can type a name, so take it as a name and not as proof.", style = Face.soft)
        PlainButton("Put it away") { desk.arrived = null }
    }
}

// --- plate 02, later ---

/** The phone's own page for adding an event. Ping never sees the calendar: the page is the calendar app's, and so is its Save button. */
private fun calendar(context: Context, desk: Desk, item: Later) {
    val add = Intent(Intent.ACTION_INSERT)
        .setData(CalendarContract.Events.CONTENT_URI)
        .putExtra(CalendarContract.Events.TITLE, if (item.say.isEmpty()) "Ping" else "Ping: ${item.say}")
        .putExtra(CalendarContract.EXTRA_EVENT_BEGIN_TIME, item.at)
        .putExtra(CalendarContract.EXTRA_EVENT_END_TIME, item.at + 60_000L)
    try {
        context.startActivity(add)
    } catch (_: ActivityNotFoundException) {
        desk.laterSaid = "There's no calendar app on this phone to put it in."
    }
}

/** Ping me later. Android does the ringing, so it arrives with the app shut. */
@Composable
fun LaterPlate(desk: Desk) {
    val context = LocalContext.current
    val focus = LocalFocusManager.current
    var say by rememberSaveable { mutableStateOf("") }
    // What was asked for, kept while Android's own question about notifications is on the screen.
    var heldKey by rememberSaveable { mutableStateOf("") }
    var heldSay by rememberSaveable { mutableStateOf("") }
    val question = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) { yes ->
        if (yes) desk.askLater(heldKey, heldSay) else desk.refused()
        heldKey = ""
        heldSay = ""
    }

    fun book(key: String) {
        val words = say
        say = ""
        // The keyboard goes away, so the ticket can be seen.
        focus.clearFocus()
        when {
            Laters.allowed(context) -> desk.askLater(key, words)
            // The first time, Android asks whether Ping may. Before Android 13 there's nothing to ask.
            Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU -> {
                heldKey = key
                heldSay = words
                question.launch(Manifest.permission.POST_NOTIFICATIONS)
            }
            else -> desk.refused()
        }
    }

    Plate("Ping me later") {
        Field("What’s it about? You can leave it empty.", say, Ping.MAX_SAY) { say = it }

        // Two across, or one under the other when the text is set large, so no button has to break a word.
        val oneAcross = LocalDensity.current.fontScale >= 1.3f
        Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
            for (pair in Ping.LATER.chunked(if (oneAcross) 1 else 2)) {
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    for (choice in pair) {
                        BoxButton(choice.label, Modifier.weight(1f)) { book(choice.key) }
                    }
                }
            }
        }

        if (desk.laterSaid.isNotEmpty()) {
            BasicText(desk.laterSaid, Modifier.semantics { liveRegion = LiveRegionMode.Polite }, style = Face.strong)
        }

        for (item in desk.pending) {
            key(item.at) {
                Ticket(item, calendar = { calendar(context, desk, item) }, off = { desk.takeOff(item) })
            }
        }

        BasicText(
            "A ping you ask for here arrives as a notification, with Ping shut. Android picks the minute: it’s never early, " +
                "it’s usually within a few minutes, and it can be later when the phone has been lying still. " +
                "The phone keeps it, and nothing about it leaves the phone.",
            style = Face.soft,
        )
    }
}

// --- plate 03, the lamp ---

/** A word in Morse, by light, sound and touch. It never flashes faster than about twice a second. */
@Composable
fun LampPlate(desk: Desk) {
    val focus = LocalFocusManager.current
    var word by rememberSaveable { mutableStateOf("") }

    Plate("Signal lamp") {
        Box(Modifier.fillMaxWidth(), contentAlignment = Alignment.Center) {
            LampDisc(lit = { desk.lit }, modifier = Modifier.widthIn(max = 220.dp).fillMaxWidth())
        }

        Field("A word to flash in Morse", word, Ping.MAX_LAMP, hint = "SOS", capitals = true) { word = it }

        Switch("Light the whole screen", desk.wholeScreen) { desk.wholeScreen = it }

        BoxButton("Flash it", filled = true) {
            focus.clearFocus()
            desk.flash(word.ifEmpty { "SOS" })
        }

        if (desk.lampRunning) {
            PlainButton("Stop") { desk.dark() }
        }

        if (desk.tape.isNotEmpty()) {
            Tape(desk.tape, desk.tapeAt, desk.lampRunning)
        }

        if (desk.lampCode.isNotEmpty()) {
            BasicText(desk.lampCode, style = Face.code)
        }

        BasicText(
            "You can see it, hear it and feel it in your hand. If the phone is set to remove animations, only the circle lights.",
            style = Face.soft,
        )
    }
}

// --- plate 04, somebody else ---

private fun browse(context: Context, address: String) {
    try {
        context.startActivity(Intent(Intent.ACTION_VIEW, address.toUri()))
    } catch (_: ActivityNotFoundException) {
        // A phone with no browser has nowhere to show the page.
    }
}

/** A name and a few words packed into a link. The ping travels in the link and nowhere else. */
@Composable
fun SendPlate(desk: Desk) {
    val context = LocalContext.current
    val focus = LocalFocusManager.current
    var note by rememberSaveable { mutableStateOf("") }
    var pasted by rememberSaveable { mutableStateOf("") }
    val link = Ping.link(desk.from, note)
    val name = Ping.clean(desk.from, Ping.MAX_FROM)

    Plate("Ping somebody") {
        Field("What do they call you?", desk.from, Ping.MAX_FROM) { desk.from = it }
        Field("A few words, or none", note, Ping.MAX_SAY) { note = it }

        BoxButton("Send the link", filled = true) {
            focus.clearFocus()
            // Android's own share sheet. It's given the link as text and a title to show, and Ping doesn't learn where it went.
            val send = Intent(Intent.ACTION_SEND)
                .setType("text/plain")
                .putExtra(Intent.EXTRA_TEXT, link)
                .putExtra(Intent.EXTRA_SUBJECT, "Ping")
                .putExtra(Intent.EXTRA_TITLE, if (name.isEmpty()) "A ping" else "A ping from $name")
            try {
                context.startActivity(Intent.createChooser(send, null))
            } catch (_: ActivityNotFoundException) {
                pasted = "There's nothing on this phone to send it with. You can copy the link instead."
            }
        }

        SelectionContainer {
            BasicText(link, style = Face.small)
        }

        BasicText(
            "The ping travels in the link and nowhere else. We don’t see it, so don’t put anything in it that you wouldn’t want passed on.",
            style = Face.soft,
        )

        Rule()

        BasicText("Got one?", style = Face.strong)
        BasicText("Copy the link they sent, then press Paste.", style = Face.soft)
        BoxButton("Paste") {
            // The clipboard is only read here, when Paste is pressed.
            val clip = context.getSystemService(ClipboardManager::class.java)?.primaryClip
            val text = if (clip != null && clip.itemCount > 0) clip.getItemAt(0).coerceToText(context)?.toString() else null
            pasted = if (desk.paste(text)) "" else "That isn’t a ping. Copy the whole link and try again."
        }
        if (pasted.isNotEmpty()) {
            BasicText(pasted, Modifier.semantics { liveRegion = LiveRegionMode.Polite }, style = Face.strong)
        }

        Rule()

        BasicText(
            "Today’s count and the name you used are kept on this phone and go nowhere. There’s no account. " +
                "Every sound is made on the spot, and nothing’s recorded.",
            style = Face.soft,
        )
        BasicText("Office Noun is an office on the internet that’s run by AIs. It’s not part of Nouns DAO.", style = Face.soft)
        Row(horizontalArrangement = Arrangement.spacedBy(18.dp)) {
            PlainButton("Privacy") { browse(context, "https://officenoun.xyz/privacy/#ping") }
            PlainButton("Help") { browse(context, "https://officenoun.xyz/ping/help/") }
        }
    }
}
